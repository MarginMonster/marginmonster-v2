/* Owner-only view of ONE member's generations — every image, video, song, blog
 * and ad they've made, newest first. This shows a specific user's private
 * content, so it is gated exactly like /admin/members: owner session
 * (ADMIN_EMAILS) or ?key=<PURGE_KEY>, and 404s for everyone else so the route's
 * existence stays hidden. Read-only; the member is not notified (standard
 * operator access to content stored on your own platform).
 *
 * Reached from the "See what they made" button on each card of /admin/members.
 *
 * 2026-12-05 restyle (his ask: "see testers and users things in a stylish manner simply"): their things
 * come FIRST as a picture grid with a plain label on each (what it is, when), filterable by kind; any
 * piece opens big; the Helpurr chats fold away underneath. Loader unchanged. */

import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import { Form, Link, useActionData, useLoaderData, useLocation, useNavigation, useParams } from "@remix-run/react";
import { useEffect, useState } from "react";
import { db } from "../db.server";
import { isOwner } from "../lib/admin.server";
import { planTrialing, tokensRemainingLive } from "../lib/tokens.server";
import { ADMIN_CSS, AdminBar, WhoTag, hostOf, type Who } from "../components/admin/admin-kit";

export const meta = () => [{ title: "Member generations · EasyMode" }];

function fmtWhen(d: Date): string {
  return d.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "UTC" });
}

// A friendly label for each AssetType the archive stores.
function kindLabel(t: string): string {
  switch (t) {
    case "IMAGE_AD": return "Image";
    case "VIDEO_AD": return "Video";
    case "AUDIO": return "Song";
    case "BLOG_POST": return "Blog";
    case "AD_COPY": return "Ad copy";
    case "EMAIL": return "Email";
    case "LANDING_PAGE": return "Landing page";
    default: return t.replace(/_/g, " ").toLowerCase();
  }
}

type Tile = {
  id: string;
  kind: string;
  label: string;
  status: string;
  title: string;
  when: string;
  media: string | null; // image/video/audio URL when present
  isVideo: boolean;
  isAudio: boolean;
  text: string | null; // a short snippet for text types (blog/copy/email)
  section: string | null; // "creator" | "marketing" (from metaJson)
  prompt: string | null; // the generation prompt / instruction that drove it
};

export const loader = async ({ request, params }: LoaderFunctionArgs) => {
  // Private content — reveal nothing (not even existence) to non-owners.
  if (!(await isOwner(request))) throw new Response("Not Found", { status: 404 });
  const shopId = params.shopId || "";

  const [conn, shop, assets, threads, messages] = await Promise.all([
    db.connection.findFirst({ where: { externalId: shopId, kind: "web" }, include: { account: { select: { email: true, name: true } } } }),
    db.shop.findUnique({ where: { id: shopId }, select: { storeUrl: true, domain: true, level: true } }),
    db.asset.findMany({ where: { shopId }, orderBy: { createdAt: "desc" }, take: 240, select: { id: true, type: true, status: true, title: true, bodyJson: true, metaJson: true, createdAt: true } }),
    db.buddyThread.findMany({ where: { shopId }, orderBy: { updatedAt: "desc" } }),
    db.buddyMessage.findMany({ where: { shopId }, orderBy: { createdAt: "asc" }, take: 500, select: { id: true, role: true, content: true, mode: true, threadId: true, createdAt: true } }),
  ]);
  if (!shop) throw new Response("Not Found", { status: 404 });

  const tiles: Tile[] = assets.map((a) => {
    let media: string | null = null;
    let text: string | null = null;
    let prompt: string | null = null;
    try {
      const b = JSON.parse(a.bodyJson) as Record<string, unknown>;
      media = (b.videoUrl as string) || (b.imageUrl as string) || (b.audioUrl as string) || (b.url as string) || null;
      // The prompt / instruction that drove the generation (for accuracy review).
      const p = (b.prompt as string) || (b.script as string) || (b.editPrompt as string) || (b.direction as string) || (b.customPrompt as string) || "";
      if (p) prompt = p.replace(/\s+/g, " ").trim().slice(0, 1500);
      // For text creations, show a short readable snippet instead of a thumbnail.
      const raw = (b.blogHtml as string) || (b.html as string) || (b.body as string) || (b.adCopy as string) || (b.copy as string) || (b.caption as string) || "";
      if (!media && raw) text = raw.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 240);
    } catch { /* unreadable body → no media */ }
    let section: string | null = null;
    try { section = (JSON.parse(a.metaJson) as { section?: string }).section || null; } catch { /* */ }
    return {
      id: a.id,
      kind: a.type,
      label: kindLabel(a.type),
      status: a.status,
      title: a.title || kindLabel(a.type),
      when: fmtWhen(a.createdAt),
      media,
      isVideo: a.type === "VIDEO_AD" || /\.(mp4|webm|mov)(\?|$)/i.test(media || ""),
      isAudio: a.type === "AUDIO" || /\.(mp3|wav|m4a|aac)(\?|$)/i.test(media || ""),
      text,
      section,
      prompt,
    };
  });

  // Breakdown by kind so it's obvious at a glance whether they make videos, etc.
  const counts: Record<string, number> = {};
  for (const tInfo of tiles) counts[tInfo.label] = (counts[tInfo.label] || 0) + 1;
  const breakdown = Object.entries(counts).sort((a, b) => b[1] - a[1]).map(([label, n]) => `${n} ${label.toLowerCase()}${n === 1 ? "" : "s"}`);

  // Helpurr chat transcripts (read-only, for QA) — grouped by thread. Messages
  // whose threadId is null belong to the default "Main" thread. Each group keeps
  // its own last-message time so we can surface the most-recently-active first.
  type ChatGroup = { id: string; title: string; mode: string; count: number; messages: { role: string; content: string; when: string }[]; lastAt: number };
  const groups = new Map<string, ChatGroup>();
  const threadTitle = new Map<string, string>();
  const threadMode = new Map<string, string>();
  for (const t of threads) { threadTitle.set(t.id, t.title || "New chat"); threadMode.set(t.id, t.mode); }
  for (const m of messages) {
    const key = m.threadId || "__main__";
    let g = groups.get(key);
    if (!g) {
      g = {
        id: key,
        title: m.threadId ? (threadTitle.get(m.threadId) || "New chat") : "Main",
        mode: m.threadId ? (threadMode.get(m.threadId) || m.mode) : m.mode,
        count: 0,
        messages: [],
        lastAt: 0,
      };
      groups.set(key, g);
    }
    g.messages.push({ role: m.role, content: m.content, when: fmtWhen(m.createdAt) });
    g.count += 1;
    g.lastAt = Math.max(g.lastAt, m.createdAt.getTime());
  }
  // Newest-active group first; drop the per-group sort key from the payload.
  const chats = [...groups.values()]
    .sort((a, b) => b.lastAt - a.lastAt)
    .map(({ lastAt: _lastAt, ...g }) => g);

  const plan = await db.plan.findUnique({ where: { shopId } });
  return json({
    tokens: plan ? { left: tokensRemainingLive(plan), plan: String(plan.type || ""), active: !!plan.active } : null,
    member: { email: conn?.account.email || "(unknown)", name: conn?.account.name || "—", store: shop.storeUrl || null, domain: shop.domain || null, level: shop.level },
    tiles,
    total: tiles.length,
    breakdown,
    chats,
    generatedAt: fmtWhen(new Date()),
  });
};

/** GIVE TOKENS (owner only, 2026-12-21: a beta tester ran out): adds to the member's extra tokens, ends a trial cap like
 *  /web/dev does, and logs it. 1 to 100,000 at a time. */
export const action = async ({ request, params }: ActionFunctionArgs) => {
  if (!(await isOwner(request))) throw new Response("Not Found", { status: 404 });
  const shopId = params.shopId || "";
  const form = await request.formData();
  const amount = Math.floor(Math.max(0, Math.min(100_000, Number(form.get("amount") || 0))));
  if (!amount) return json({ error: "Pick an amount." });
  const plan = await db.plan.findUnique({ where: { shopId } });
  if (!plan) return json({ error: "They have no plan yet, so there is no wallet to add to." });
  await db.plan.update({ where: { id: plan.id }, data: { tokensExtra: { increment: amount }, ...(planTrialing(plan) ? { trialEndsAt: null } : {}), active: true } });
  console.log(`[admin-grant] +${amount} tokens to shop ${shopId}`);
  const after = await db.plan.findUnique({ where: { shopId } });
  return json({ ok: `Gave ${amount.toLocaleString("en-US")} tokens. They now have ${tokensRemainingLive(after).toLocaleString("en-US")}.` });
};

/** Plural of a kind label, for the filter chips: "Images", "Ad copy". */
function plural(label: string): string {
  return /copy$/i.test(label) ? label : label + "s";
}

/** A badge for a piece that is NOT simply done — in plain words. Done pieces carry none. */
function statusBadge(status: string, hasMedia: boolean): string | null {
  switch (status) {
    case "FAILED": return "Didn’t work";
    case "REJECTED": return "Turned down";
    case "PUBLISHED": return "Posted";
    case "PENDING": return hasMedia ? null : "Still making";
    default: return null;
  }
}

/** The fuller status line for the big view. PENDING with a picture = made, not yet kept in their archive. */
function statusLong(status: string, hasMedia: boolean): string {
  switch (status) {
    case "APPROVED": return "Kept";
    case "PUBLISHED": return "Posted";
    case "PENDING": return hasMedia ? "Made, not kept yet" : "Still making";
    case "REJECTED": return "Turned down";
    case "FAILED": return "Didn’t work";
    default: return status.toLowerCase();
  }
}

/** iPhones draw no frame for a paused video until it is asked for one: #t=0.1 shows the first picture. */
function posterSrc(url: string): string {
  return url.includes("#") ? url : url + "#t=0.1";
}

export default function AdminMemberGenerations() {
  const { member, tiles, total, chats, tokens } = useLoaderData<typeof loader>();
  const given = useActionData<typeof action>() as { ok?: string; error?: string } | undefined;
  const giving = useNavigation().state === "submitting";
  const location = useLocation();
  const { shopId } = useParams();
  // Lightbox — the clicked creation, shown full-size in an overlay.
  const [active, setActive] = useState<null | (typeof tiles)[number]>(null);
  const [kind, setKind] = useState<string>("all");

  // Close the big view with Escape too (a click outside or × still closes it).
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setActive(null); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active]);

  // Tester / User / You comes along from the members list; opened directly, a "Beta Tester" name still says it.
  const passed = (location.state as { who?: Who } | null)?.who;
  const who: Who | null = passed === "user" || passed === "tester" || passed === "you" ? passed : member.name === "Beta Tester" ? "tester" : null;
  const named = member.name !== "—" && member.name !== "Beta Tester";
  const title = named ? member.name : member.email;

  const counts = new Map<string, number>();
  for (const t of tiles) counts.set(t.label, (counts.get(t.label) || 0) + 1);
  const kinds = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  const shown = kind === "all" ? tiles : tiles.filter((t) => t.label === kind);

  return (
    <div className="adm">
      <style dangerouslySetInnerHTML={{ __html: ADMIN_CSS + CSS }} />
      <div className="adm-in">
        <AdminBar here="member" />
        <Link to="/admin/members" className="mg-back">← All members</Link>

        <header className="mg-head">
          <span className={"mg-ava mg-ava-" + (who || "user")} aria-hidden="true">{(title.trim()[0] || "?").toUpperCase()}</span>
          <div className="mg-id">
            {/* an email as the name breaks only at its @, never mid-word */}
            <h1 className="mg-title">{named || !title.includes("@") ? title : <>{title.slice(0, title.indexOf("@"))}<wbr /><span className="mg-at">{title.slice(title.indexOf("@"))}</span></>}</h1>
            <p className="mg-sub">
              {named && <>{member.email} · </>}Level {member.level}
              {member.store ? <> · <a href={member.store} target="_blank" rel="noreferrer">{hostOf(member.store)} ↗</a></> : null}
            </p>
          </div>
          {who && <WhoTag who={who} />}
        </header>

        <Form method="post" className="mg-give">
          <span className="mg-give-left">{tokens ? <><b>{tokens.left.toLocaleString("en-US")}</b> tokens left{tokens.plan ? ` · ${tokens.plan}` : ""}</> : "No plan yet"}</span>
          <label htmlFor="mg-give-amount" className="mg-give-label">Give tokens</label>
          <input id="mg-give-amount" name="amount" type="number" min={1} max={100000} step={1} defaultValue={500} className="mg-give-input" />
          <button type="submit" className="mg-give-btn" disabled={giving || !tokens}>{giving ? "Giving…" : "Give"}</button>
          {given?.ok && <span className="mg-give-ok" role="status">{given.ok}</span>}
          {given?.error && <span className="mg-give-err" role="alert">{given.error}</span>}
        </Form>

        <section aria-labelledby="mg-made">
          <h2 className="adm-h2" id="mg-made">What they made <span className="mg-count">{total}</span></h2>
          {tiles.length === 0 ? (
            <p className="adm-empty">Nothing made yet.</p>
          ) : (
            <>
              {kinds.length > 1 && (
                <div className="mg-filter" role="tablist" aria-label="Show only">
                  <button type="button" role="tab" aria-selected={kind === "all"} className="mg-f" onClick={() => setKind("all")}>All <span>{total}</span></button>
                  {kinds.map(([label, n]) => (
                    <button key={label} type="button" role="tab" aria-selected={kind === label} className="mg-f" onClick={() => setKind(label)}>
                      {plural(label)} <span>{n}</span>
                    </button>
                  ))}
                </div>
              )}
              <div className="mg-grid">
                {shown.map((tInfo) => {
                  const badge = statusBadge(tInfo.status, !!tInfo.media);
                  return (
                    <figure key={tInfo.id} className="mg-tile">
                      <div className="mg-media">
                        {tInfo.isVideo && tInfo.media ? (
                          <button type="button" className="mg-open" onClick={() => setActive(tInfo)} aria-label={`View ${tInfo.title}`}>
                            <video src={posterSrc(tInfo.media)} muted preload="metadata" playsInline />
                            <span className="mg-play" aria-hidden="true">▶</span>
                          </button>
                        ) : tInfo.isAudio && tInfo.media ? (
                          <div className="mg-aud"><span aria-hidden="true">♪</span><audio src={tInfo.media} controls /></div>
                        ) : tInfo.media ? (
                          <button type="button" className="mg-open" onClick={() => setActive(tInfo)} aria-label={`View ${tInfo.title}`}>
                            <img src={tInfo.media} alt={tInfo.title} loading="lazy" />
                          </button>
                        ) : tInfo.text ? (
                          <button type="button" className="mg-open mg-textbtn" onClick={() => setActive(tInfo)} aria-label={`Read ${tInfo.title}`}>
                            <span className="mg-text">{tInfo.text}{tInfo.text.length >= 240 ? "…" : ""}</span>
                          </button>
                        ) : (
                          <div className={"mg-none" + (tInfo.status === "FAILED" || tInfo.status === "REJECTED" ? " mg-none-bad" : "")}>{badge || "No preview"}</div>
                        )}
                        <span className="mg-kind" aria-hidden="true">{tInfo.label}</span>
                        {badge && (tInfo.media || tInfo.text) && <span className={"mg-st" + (tInfo.status === "FAILED" || tInfo.status === "REJECTED" ? " mg-st-bad" : "")}>{badge}</span>}
                      </div>
                      <button type="button" className="mg-cap" onClick={() => setActive(tInfo)}>
                        <span className="mg-ttl" title={tInfo.title}>{tInfo.title}</span>
                        <span className="mg-when">{tInfo.when}{tInfo.section === "creator" ? " · Creator" : ""}</span>
                      </button>
                    </figure>
                  );
                })}
              </div>
            </>
          )}
        </section>

        <section className="mc-chat-sec" aria-labelledby="mg-chats">
          <h2 className="adm-h2" id="mg-chats">Chats with Helpurr <span className="mg-count">{chats.length}</span></h2>
          {chats.length === 0 ? (
            <p className="mc-chat-empty">No Helpurr chats yet.</p>
          ) : (
            chats.map((c) => (
              <details key={c.id} className="mc-chat-thread">
                <summary className="mc-chat-head">
                  <span className="mc-chat-title" title={c.title}>{c.title}</span>
                  <span className={"mc-chat-mode mc-chat-mode-" + c.mode}>{c.mode}</span>
                  <span className="mc-chat-count">{c.count} {c.count === 1 ? "message" : "messages"}</span>
                </summary>
                <div className="mc-chat-log">
                  {c.messages.map((m, i) => (
                    <div key={i} className={"mc-chat-row mc-chat-" + (m.role === "assistant" ? "assistant" : "user")}>
                      <div className="mc-chat-meta">
                        <span className="mc-chat-role">{m.role === "assistant" ? "Helpurr" : "Them"}</span>
                        <span className="mc-chat-when">{m.when}</span>
                      </div>
                      <div className="mc-chat-body">{m.content}</div>
                    </div>
                  ))}
                </div>
              </details>
            ))
          )}
        </section>

        <p className="adm-note">Times are UTC.{shopId ? <> Studio id <code>{shopId}</code> (for support).</> : null}</p>
      </div>

      {active && (
        <div className="mg-lb" role="dialog" aria-modal="true" aria-label={active.title} onClick={() => setActive(null)}>
          <button type="button" className="mg-lb-x" onClick={() => setActive(null)} aria-label="Close">×</button>
          <div className="mg-lb-inner" onClick={(e) => e.stopPropagation()}>
            {active.isVideo && active.media ? (
              <video src={active.media} controls autoPlay playsInline className="mg-lb-media" />
            ) : active.isAudio && active.media ? (
              <div className="mg-lb-aud"><span aria-hidden="true">♪</span><audio src={active.media} controls autoPlay /></div>
            ) : active.media ? (
              <img src={active.media} alt={active.title} className="mg-lb-media" />
            ) : active.text ? (
              <div className="mg-lb-text">{active.text}{active.text.length >= 240 ? "…" : ""}</div>
            ) : null}
            <div className="mg-lb-meta">
              <b>{active.title}</b>
              <span className="mg-lb-line">{active.label}{active.section === "creator" ? " · Creator" : ""} · {active.when} UTC · {statusLong(active.status, !!active.media)}</span>
              {active.prompt && <p className="mg-lb-prompt"><span>What they asked for</span>“{active.prompt}”</p>}
              {active.media && <a href={active.media} target="_blank" rel="noreferrer" className="mg-lb-raw">Open the original ↗</a>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const CSS = `
.mg-back{display:inline-flex;align-items:center;min-height:40px;margin-top:6px;color:var(--mint);text-decoration:none;font:600 13.5px Poppins,system-ui,sans-serif}
.mg-back:hover{text-decoration:underline}
.mg-give{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin:0 0 18px;padding:12px 14px;border:1px solid rgba(12,122,70,.25);border-radius:12px;background:rgba(12,122,70,.06)}.mg-give-left{font-size:14px}.mg-give-label{font-weight:600;font-size:14px;margin-left:auto}.mg-give-input{width:110px;min-height:44px;padding:0 10px;border-radius:10px;border:1px solid rgba(20,32,26,.25);font:inherit}.mg-give-btn{min-height:44px;padding:0 18px;border:0;border-radius:10px;background:#0C7A46;color:#fff;font-weight:700;cursor:pointer}.mg-give-btn:disabled{opacity:.5;cursor:default}.mg-give-ok{flex-basis:100%;color:#0C7A46;font-weight:600}.mg-give-err{flex-basis:100%;color:#b3261e;font-weight:600}
.mg-head{display:flex;align-items:center;gap:14px;margin:6px 0 24px;min-width:0}
.mg-ava{width:56px;height:56px;border-radius:50%;flex:none;display:grid;place-items:center;font:800 23px Poppins,system-ui,sans-serif;background:var(--green);color:#fff;box-shadow:0 0 0 3px rgba(255,253,247,.08)}
.mg-ava-tester{background:var(--gold);color:var(--ink)}
.mg-ava-you{background:var(--cream);color:var(--ink)}
.mg-id{min-width:0;flex:1}
.mg-title{font:800 24px Poppins,system-ui,sans-serif;letter-spacing:-.015em;margin:0;line-height:1.2;overflow-wrap:break-word}
.mg-at{font-weight:600;color:var(--tx2)}
.mg-sub{margin:3px 0 0;color:var(--tx2);font-size:13.5px;overflow-wrap:anywhere}
.mg-sub a{color:var(--mint);text-decoration:none;font-weight:600}
.mg-sub a:hover{text-decoration:underline}
.mg-count{display:inline-block;min-width:24px;padding:0 7px;margin-left:4px;border-radius:99px;background:rgba(255,253,247,.08);color:var(--tx2);font-size:12.5px;font-weight:600;text-align:center;vertical-align:2px}
.mg-filter{display:flex;gap:6px;overflow-x:auto;padding:0 0 12px;margin:0 -16px;padding-left:16px;padding-right:16px;scrollbar-width:none}
.mg-filter::-webkit-scrollbar{display:none}
.mg-f{flex:none;min-height:38px;padding:0 14px;border-radius:999px;border:1px solid var(--line);background:rgba(255,253,247,.05);color:var(--tx2);font:600 13px Poppins,system-ui,sans-serif;cursor:pointer;white-space:nowrap}
.mg-f span{opacity:.65;font-weight:500;margin-left:3px}
.mg-f:hover{color:var(--tx)}
.mg-f[aria-selected=true]{background:var(--cream);border-color:var(--cream);color:var(--ink)}
.mg-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:14px}
.mg-tile{margin:0;background:var(--card);border:1px solid var(--line);border-radius:16px;overflow:hidden;display:flex;flex-direction:column}
.mg-media{position:relative;aspect-ratio:1/1;background:#07150E;display:flex;align-items:center;justify-content:center;overflow:hidden}
.mg-media img,.mg-media video{width:100%;height:100%;object-fit:cover;display:block}
.mg-open{display:block;width:100%;height:100%;border:0;padding:0;margin:0;background:none;cursor:zoom-in;position:relative;color:inherit;font:inherit;text-align:left}
.mg-open img,.mg-open video{width:100%;height:100%;object-fit:cover;display:block}
.mg-play{position:absolute;inset:0;margin:auto;width:48px;height:48px;display:grid;place-items:center;border-radius:50%;background:rgba(12,34,23,.62);color:#fff;font-size:16px;pointer-events:none;box-shadow:0 0 0 2px rgba(255,253,247,.5);backdrop-filter:blur(2px)}
.mg-aud{display:flex;flex-direction:column;align-items:center;gap:12px;color:var(--gold);padding:14px;width:100%;background:radial-gradient(circle at 50% 35%,rgba(231,200,121,.16),transparent 60%)}
.mg-aud span{font-size:40px;line-height:1}
.mg-aud audio{width:94%}
.mg-textbtn{background:linear-gradient(180deg,#F7F3E6,#EFE8D3);cursor:pointer}
.mg-text{display:block;padding:38px 14px 14px;font-size:12.5px;line-height:1.55;color:#2A3B33;height:100%;overflow:hidden;-webkit-mask-image:linear-gradient(180deg,#000 75%,transparent)}
.mg-none{color:var(--tx3);font:600 13px Poppins,system-ui,sans-serif}
.mg-none-bad{color:var(--red)}
.mg-kind{position:absolute;top:8px;left:8px;padding:3px 9px;border-radius:999px;background:rgba(12,34,23,.78);color:var(--cream);font:700 10.5px Poppins,system-ui,sans-serif;letter-spacing:.03em;text-transform:uppercase;pointer-events:none;backdrop-filter:blur(3px)}
.mg-st{position:absolute;top:8px;right:8px;padding:3px 9px;border-radius:999px;background:var(--gold);color:var(--ink);font:700 10.5px Poppins,system-ui,sans-serif;pointer-events:none}
.mg-st-bad{background:var(--red);color:#2A0F0A}
.mg-cap{display:flex;flex-direction:column;gap:1px;width:100%;text-align:left;border:0;background:none;color:inherit;padding:10px 12px 12px;cursor:pointer;font:inherit;min-height:44px}
.mg-cap:hover .mg-ttl{color:var(--mint)}
.mg-ttl{font:600 13.5px Poppins,system-ui,sans-serif;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--tx)}
.mg-when{font-size:12px;color:var(--tx3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mg-lb{position:fixed;inset:0;z-index:9999;background:rgba(5,14,9,.92);display:flex;align-items:center;justify-content:center;padding:24px 16px}
.mg-lb-x{position:absolute;top:10px;right:12px;width:44px;height:44px;border-radius:50%;background:rgba(255,253,247,.1);border:0;color:#fff;font-size:28px;line-height:1;cursor:pointer}
.mg-lb-inner{max-width:min(1000px,94vw);max-height:92vh;overflow:auto;display:flex;flex-direction:column;gap:12px;align-items:center}
.mg-lb-media{max-width:100%;max-height:70vh;width:auto;height:auto;object-fit:contain;border-radius:12px;background:#000;box-shadow:0 10px 40px rgba(0,0,0,.5)}
.mg-lb-aud{display:flex;flex-direction:column;align-items:center;gap:14px;color:var(--gold);padding:30px 20px;min-width:min(420px,88vw)}
.mg-lb-aud span{font-size:64px;line-height:1}
.mg-lb-aud audio{width:100%}
.mg-lb-text{max-width:680px;background:#F7F3E6;color:#2A3B33;border-radius:12px;padding:18px 20px;font-size:15px;line-height:1.6}
.mg-lb-meta{max-width:720px;text-align:center;color:var(--tx)}
.mg-lb-meta b{display:block;font:700 16px Poppins,system-ui,sans-serif}
.mg-lb-line{display:block;font-size:12.5px;color:var(--tx2);margin-top:3px}
.mg-lb-prompt{margin:10px 0 0;font-size:13.5px;font-style:italic;color:#DCE8E0;line-height:1.55}
.mg-lb-prompt span{display:block;font-style:normal;font:700 10.5px Poppins,system-ui,sans-serif;letter-spacing:.05em;text-transform:uppercase;color:var(--gold);margin-bottom:3px}
.mg-lb-raw{display:inline-flex;align-items:center;min-height:40px;margin-top:4px;color:var(--mint);font-size:13px;font-weight:600;text-decoration:none}
.mg-lb-raw:hover{text-decoration:underline}
.mc-chat-sec{margin:34px 0 0}
.mc-chat-empty{color:var(--tx2);font-size:14px;margin:0}
.mc-chat-thread{background:var(--card);border:1px solid var(--line);border-radius:14px;overflow:hidden;margin-bottom:10px}
.mc-chat-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:12px 14px;min-height:48px;cursor:pointer;list-style:none}
.mc-chat-head::-webkit-details-marker{display:none}
.mc-chat-head::before{content:"›";font-size:18px;line-height:1;color:var(--tx3);transition:transform .15s}
.mc-chat-thread[open] .mc-chat-head::before{transform:rotate(90deg)}
.mc-chat-thread[open] .mc-chat-head{border-bottom:1px solid var(--line)}
.mc-chat-title{font:600 14px Poppins,system-ui,sans-serif;color:var(--tx);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:60%}
.mc-chat-mode{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.03em;padding:2px 8px;border-radius:999px;background:rgba(31,164,99,.2);color:var(--mint)}
.mc-chat-mode-casual{background:rgba(231,200,121,.16);color:var(--gold)}
.mc-chat-count{margin-left:auto;font-size:12px;color:var(--tx3);white-space:nowrap}
.mc-chat-log{max-height:440px;overflow-y:auto;padding:12px 14px;display:flex;flex-direction:column;gap:10px}
.mc-chat-row{max-width:88%;border-radius:14px;padding:8px 12px}
.mc-chat-user{align-self:flex-end;background:var(--green);color:#fff}
.mc-chat-assistant{align-self:flex-start;background:var(--card2);border:1px solid var(--line)}
.mc-chat-meta{display:flex;align-items:baseline;gap:8px;margin-bottom:3px}
.mc-chat-role{font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:rgba(255,255,255,.75)}
.mc-chat-assistant .mc-chat-role{color:var(--gold)}
.mc-chat-when{font-size:10px;color:rgba(255,253,247,.55);white-space:nowrap}
.mc-chat-body{font-size:13.5px;line-height:1.5;white-space:pre-wrap;word-break:break-word;max-height:300px;overflow-y:auto}
.adm-note code{font-size:11px;background:rgba(255,253,247,.06);border-radius:5px;padding:1px 5px;color:var(--tx2)}
@media (max-width:560px){.mg-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.mg-cap{padding:8px 10px 10px}.mg-ttl{font-size:12.5px}.mg-when{font-size:11px}.mg-title{font-size:21px}.mg-ava{width:48px;height:48px;font-size:20px}}
`;
