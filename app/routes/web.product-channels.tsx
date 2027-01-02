/* Product Channels — the MARKETING-side autopilot. Point it at your store and it
 * rotates your catalogue, turning each product into a faceless selling video and
 * (if auto-post) publishing it on a cadence with a link back to the product.
 * Reuses the Channels engine (CreatorSeries sourceType "product" + tickDueSeries
 * + postCreatorDrop) and the product-aware faceless pipeline. No faceless
 * competitor can make a video about a specific SKU — this is the moat. */

import { json, redirect, type LoaderFunctionArgs, type ActionFunctionArgs } from "@remix-run/node";
import { Form, Link, useActionData, useLoaderData, useNavigation, useOutletContext } from "@remix-run/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { requireWebIdentity } from "../lib/web-auth.server";
import { db } from "../db.server";
import { tokensRemainingLive } from "../lib/tokens.server";
import { TOKEN_COST } from "../lib/plan-config";
import { xpForSpend } from "../lib/achievements";
import { CADENCE, cadenceOf, parsePlatforms } from "../lib/creator-series.server";
import { socialProviderEnabled, linkedFromCache } from "../lib/social-provider.server";
import { VIDEO_PLATFORMS, networkName } from "../lib/social-networks";
import { shopVoiceClones } from "../lib/voice-clone.server";
import { Ico } from "../lib/icons";
import { useT } from "../lib/ui-lang";
import { readUiLang, tr } from "../lib/ui-i18n";

export const meta = ({ matches }: { matches: Array<{ id: string; data: unknown }> }) => {
  const uiLang = (matches.find((m) => m.id === "root")?.data as { uiLang?: string } | null)?.uiLang;
  return [{ title: tr((uiLang || "en") as Parameters<typeof tr>[0], "Product Channels") + " · EasyMode" }];
};

// A product channel posts videos: every linked network that takes one (social-networks.ts is the one list).
const SOCIAL = VIDEO_PLATFORMS;
const PLAT_LABEL: Record<string, string> = Object.fromEntries(VIDEO_PLATFORMS.map((p) => [p, networkName(p)]));
const ANGLES: [string, string][] = [["spotlight", "Spotlight"], ["hype", "Hype"], ["story", "Storytime"], ["value", "Value"]];
// One-line example hook per angle so users aren't picking blind. {product} is a
// literal placeholder we show in the preview (the real pipeline fills the SKU).
const ANGLE_HOOK: Record<string, string> = {
  spotlight: "Meet the {product} everyone's talking about",
  hype: "This {product} is selling out — here's why",
  story: "How the {product} came to be…",
  value: "Why the {product} is worth every penny",
};
const VOICES: [string, string][] = [["f-warm", "Female · calm"], ["f-hype", "Female · hype"], ["m-warm", "Male · calm"], ["m-hype", "Male · hype"]];

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { account, shop } = await requireWebIdentity(request);

  let canUse = false;
  if (shop.activePlan) {
    try {
      const { assertCapability } = await import("../lib/capabilities.server");
      assertCapability(shop.activePlan, "video");
      canUse = true;
    } catch { canUse = false; }
  }

  const providerOn = socialProviderEnabled();
  const linked = providerOn ? linkedFromCache(shop.socialsJson).filter((p) => (SOCIAL as readonly string[]).includes(p)) : [];
  const [productCount, rows] = await Promise.all([
    db.catalogProduct.count({ where: { shopId: shop.id } }),
    db.creatorSeries.findMany({ where: { shopId: shop.id, sourceType: "product", status: { not: "ENDED" } }, orderBy: { createdAt: "desc" }, take: 24 }),
  ]);
  const series = rows.map((s) => ({
    id: s.id, name: s.name, format: s.format, voiceKey: s.voiceKey, cadence: s.cadence,
    perWeek: cadenceOf(s.cadence).perWeek, platforms: parsePlatforms(s.platformsJson), autoPost: s.autoPost,
    status: s.status, pauseReason: s.pauseReason, dropsMade: s.dropsMade, dropsPosted: s.dropsPosted,
    nextRunAt: s.status === "ACTIVE" && s.nextRunAt ? s.nextRunAt.toISOString() : null,
  }));

  return json({
    name: account.name?.trim()?.split(" ")[0] || account.email.split("@")[0],
    tokens: tokensRemainingLive(shop.activePlan),
    facelessCost: TOKEN_COST.faceless,
    canUse, providerOn, linked, productCount, series,
    cadences: Object.entries(CADENCE).map(([key, v]) => ({ key, label: v.label, perWeek: v.perWeek })),
    // the shop's own recorded voices — offered as narrators next to the stock four
    myVoices: (await shopVoiceClones(shop.id)).map((v) => ({ id: v.id, voiceId: v.voiceId, label: v.label })),
  });
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { shop } = await requireWebIdentity(request);
  const lang = readUiLang(request);
  const form = await request.formData();
  const intent = (form.get("intent") as string) || "";
  const mine = async (id: string) =>
    (await db.creatorSeries.findFirst({ where: { id, shopId: shop.id, sourceType: "product" }, select: { id: true } }))?.id;

  if (intent === "pause") {
    const id = await mine((form.get("id") as string) || "");
    if (id) await db.creatorSeries.update({ where: { id }, data: { status: "PAUSED", pauseReason: "user" } });
    return json({ ok: true });
  }
  if (intent === "resume") {
    const id = await mine((form.get("id") as string) || "");
    if (id) await db.creatorSeries.update({ where: { id }, data: { status: "ACTIVE", pauseReason: null, nextRunAt: new Date(Date.now() + 60_000) } });
    return json({ ok: true });
  }
  if (intent === "end") {
    const id = await mine((form.get("id") as string) || "");
    if (id) await db.creatorSeries.update({ where: { id }, data: { status: "ENDED", nextRunAt: null } });
    return json({ ok: true });
  }

  if (intent === "create") {
    let canUse = false;
    if (shop.activePlan) {
      try { const { assertCapability } = await import("../lib/capabilities.server"); assertCapability(shop.activePlan, "video"); canUse = true; } catch { canUse = false; }
    }
    // "Legend", not "Anthem": Anthem is only the tier's internal key — the plans page sells Starter, Studio and Legend.
    if (!canUse) return json({ error: tr(lang, "Product Channels need a plan with video — upgrade to Studio or Legend.") }, { status: 400 });

    const productCount = await db.catalogProduct.count({ where: { shopId: shop.id } });
    if (productCount === 0) return json({ error: tr(lang, "Import your store first — there are no products to feature yet.") }, { status: 400 });

    const name = ((form.get("name") as string) || "").trim().slice(0, 60);
    const angle = ((form.get("format") as string) || "spotlight").trim();
    const voiceKey = ((form.get("voiceKey") as string) || "f-warm").trim();
    const cadence = ((form.get("cadence") as string) || "3x_week").trim();
    const autoPost = (form.get("autoPost") as string) === "1";
    const platforms = ((form.get("platforms") as string) || "").split(",").map((s) => s.trim()).filter((p) => (SOCIAL as readonly string[]).includes(p));

    if (!CADENCE[cadence]) return json({ error: tr(lang, "Pick a posting cadence.") }, { status: 400 });
    if (!ANGLES.some(([k]) => k === angle)) return json({ error: tr(lang, "Pick an angle.") }, { status: 400 });
    if (autoPost) {
      const linked = socialProviderEnabled() ? linkedFromCache(shop.socialsJson).filter((p) => (SOCIAL as readonly string[]).includes(p)) : [];
      const targets = platforms.length ? platforms.filter((p) => linked.includes(p)) : linked;
      if (targets.length === 0) return json({ error: tr(lang, "Connect a social account first (or switch to “Let me approve each one”).") }, { status: 400 });
    }

    await db.creatorSeries.create({
      data: {
        shopId: shop.id,
        sourceType: "product",
        name: name || "My product channel",
        niche: "", // unused for product channels (catalogue is the source)
        format: angle,
        voiceKey, cadence,
        platformsJson: JSON.stringify(platforms),
        autoPost,
        status: "ACTIVE",
        nextRunAt: new Date(Date.now() + 60_000),
      },
    });
    try { const { unlockAchievement } = await import("../lib/xp.server"); await unlockAchievement(shop.id, "CHANNEL_FIRST"); } catch { /* non-fatal */ }
    return redirect("/web/product-channels");
  }
  return json({ error: tr(lang, "Unknown action.") }, { status: 400 });
};

function relTime(iso: string | null, t: (s: string, p?: Record<string, string | number>) => string): string {
  if (!iso) return "";
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return t("any minute now");
  const m = Math.round(ms / 60000);
  if (m < 60) return t("in {m} min", { m });
  const h = Math.round(m / 60);
  if (h < 24) return t("in {h}h", { h });
  return t("in {d}d", { d: Math.round(h / 24) });
}

type Series = ReturnType<typeof useLoaderData<typeof loader>>["series"][number];

export default function ProductChannels() {
  const { tokens, facelessCost, canUse, linked, productCount, series, cadences, myVoices } = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>() as { error?: string } | undefined;
  const nav = useNavigation();
  const t = useT();
  const creating = nav.state !== "idle" && nav.formData?.get("intent") === "create";
  const [showForm, setShowForm] = useState(series.length === 0);
  // "Start my product channel" redirects the page to itself: no message, and the form stayed open with its
  // button live — so a second tap made a second channel on the same schedule (nothing checks for a
  // duplicate). When the list grows, the form closes, and what shows is the new card with its
  // "Making your first video…" line.
  const seriesCount = useRef(series.length);
  useEffect(() => {
    if (series.length > seriesCount.current) setShowForm(false);
    seriesCount.current = series.length;
  }, [series.length]);
  // "Import your store" is a tab of the AD MAKER, which shares /web/studio with Creator; the shell's mode
  // (web.tsx) says which of the two opens. The import links set it on the way, as the nav tabs do.
  const shell = useOutletContext<{ setMode: (m: "marketing" | "casual") => void } | null>();

  return (
    <div className="pc">
      <style dangerouslySetInnerHTML={{ __html: PC_CSS }} />
      <nav className="pc-srcswitch" aria-label={t("Channel source")}>
        <span className="pc-src sel" aria-current="page">{t("My products")}</span>
        <Link to="/web/channels" className="pc-src">{t("Trending topics")}</Link>
      </nav>
      <header className="pc-head">
        <div>
          <h1 className="pc-title">{t("Product Channels")}</h1>
          <p className="pc-sub">{t("Your store, on autopilot — we turn each product into a short video & post it on repeat.")} <span className="pc-accent">{t("Hands off.")}</span></p>
          {/* The section is "Auto-post" in the nav — "Social Marketing" is a name the app no longer uses —
              and each entry now carries the name of its page: this one is Product Channels (its own H1),
              and "Auto-posting" opened the page the hub calls Link your socials. */}
          <p style={{ fontSize: "12.5px", color: "#6A756E", margin: "10px 0 0", lineHeight: 1.6 }}>
            <b style={{ color: "#0C7A46" }}>{t("Auto-post")}</b>{t(" works three ways — ")}
            <Link to="/web/campaigns" style={{ color: "#0C7A46", fontWeight: 700 }}>{t("Campaigns")}</Link>{t(" (a one-month push)")}{" · "}
            <b style={{ color: "#14201A" }}>{t("Product Channels")}</b>{t(" (always-on)")}{" · "}
            <Link to="/web/connect" style={{ color: "#0C7A46", fontWeight: 700 }}>{t("Link your socials")}</Link>{t(" (connect accounts)")}
          </p>
        </div>
        {series.length > 0 && canUse && productCount > 0 && (
          <button className="pc-newbtn" onClick={() => setShowForm((v) => !v)}>{showForm ? t("Close") : <><span className="pc-plus" aria-hidden="true">+</span> {t("New channel")}</>}</button>
        )}
      </header>

      {!canUse && (
        <div className="pc-upsell">
          <div className="pc-upsell-ic"><Ico n="film" size={30} /></div>
          {/* "Legend" is what the plans page calls the top plan; "Anthem" is its internal key */}
          <div><b>{t("Product Channels run on video.")}</b><p>{t("That's on the Studio & Legend plans. Upgrade and your store can start posting today.")}</p></div>
          <Link to="/web#plans" className="pc-go sm">{t("See plans")}</Link>
        </div>
      )}

      {canUse && productCount === 0 && (
        <div className="pc-upsell">
          <div className="pc-upsell-ic"><Ico n="box" size={30} /></div>
          <div><b>{t("Import your store first.")}</b><p>{t("Product Channels feature your real products — bring your catalogue in and you're ready.")}</p></div>
          {/* This opened the maker on its default Video tab — and on Creator, which has no Import tab at all,
              if that was the maker last used. It now opens the Ad Maker ON "Import your store". */}
          <Link to="/web/ads?tab=import" className="pc-go sm" onClick={() => shell?.setMode("marketing")}>{t("Import store")}</Link>
        </div>
      )}

      {canUse && productCount > 0 && showForm && (
        <SetupForm linked={linked} tokens={tokens} facelessCost={facelessCost} productCount={productCount} cadences={cadences} myVoices={myVoices} existingNames={series.map((s) => s.name)} error={actionData?.error} creating={creating} onCancel={series.length ? () => setShowForm(false) : undefined} />
      )}

      {series.length > 0 && (
        <div className="pc-grid">{series.map((s) => <ChannelCard key={s.id} s={s} tokens={tokens} facelessCost={facelessCost} />)}</div>
      )}

      {canUse && productCount > 0 && series.length === 0 && !showForm && (
        <div className="pc-empty">{t("No product channels yet —")} <button className="pc-link" onClick={() => setShowForm(true)}>{t("start one")}</button>.</div>
      )}
    </div>
  );
}

function SetupForm({ linked, tokens, facelessCost, productCount, cadences, myVoices, existingNames, error, creating, onCancel }: {
  linked: string[]; tokens: number; facelessCost: number; productCount: number;
  cadences: { key: string; label: string; perWeek: number }[];
  myVoices: { id: string; voiceId: string; label: string }[];
  existingNames: string[];
  error?: string; creating: boolean; onCancel?: () => void;
}) {
  const t = useT();
  const [name, setName] = useState("");
  const [angle, setAngle] = useState("spotlight");
  const [voiceKey, setVoiceKey] = useState("f-warm");
  const [cadence, setCadence] = useState("3x_week");
  const [plats, setPlats] = useState<string[]>(linked);
  const [autoPost, setAutoPost] = useState(linked.length > 0);
  const perWeek = useMemo(() => cadences.find((c) => c.key === cadence)?.perWeek || 3, [cadence, cadences]);
  const weeklyTokens = perWeek * facelessCost;
  const canAfford = tokens >= facelessCost;
  const togglePlat = (p: string) => setPlats((cur) => (cur.includes(p) ? cur.filter((x) => x !== p) : [...cur, p]));
  const disabled = creating || (autoPost && plats.length === 0) || !canAfford;
  // When the user leaves the name blank we submit a default — but if a channel
  // already carries that default, suffix "2", "3"… so they don't all collide.
  const defaultName = useMemo(() => {
    const base = "My product channel";
    const taken = new Set(existingNames);
    if (!taken.has(base)) return base;
    let n = 2;
    while (taken.has(`${base} ${n}`)) n++;
    return `${base} ${n}`;
  }, [existingNames]);

  return (
    <Form method="post" className="pc-setup">
      <input type="hidden" name="intent" value="create" />
      <input type="hidden" name="format" value={angle} />
      <input type="hidden" name="voiceKey" value={voiceKey} />
      <input type="hidden" name="cadence" value={cadence} />
      <input type="hidden" name="platforms" value={plats.join(",")} />
      <input type="hidden" name="autoPost" value={autoPost ? "1" : "0"} />
      <input type="hidden" name="name" value={name.trim() || defaultName} />

      <div className="pc-setup-head"><span className="pc-spark"><Ico n="sparkle" size={18} /></span> {t("Start a product channel")} {onCancel && <button type="button" className="pc-x" onClick={onCancel} aria-label={t("Close")}><Ico n="x" size={16} /></button>}</div>

      <fieldset className="pc-setup-body" disabled={creating}>
      <div className="pc-feats">{t("Rotates all")} <b>{productCount}</b> {t("of your products — one video per drop, with the real product.")}</div>

      <label className="pc-lbl">{t("Channel name")} <span className="pc-opt">{t("(optional)")}</span> <span className="pc-count">{name.length}/60</span></label>
      <input className="pc-field" placeholder={defaultName} value={name} maxLength={60} onChange={(e) => setName(e.target.value)} />

      <div className="pc-row2">
        <div>
          <label className="pc-lbl">{t("Angle")}</label>
          <div className="pc-pills2">{ANGLES.map(([k, l]) => <button type="button" key={k} className={`pc-pill${angle === k ? " sel" : ""}`} onClick={() => setAngle(k)}>{t(l)}</button>)}</div>
          {/* (the example read "Meet the {product} everyone's talking about", braces and all — 12-30: it says "product") */}
          <div className="pc-hook">“{t(ANGLE_HOOK[angle], { product: t("product") })}”</div>
        </div>
        <div>
          <label className="pc-lbl">{t("Voice")}</label>
          <div className="pc-pills2">
            {VOICES.map(([k, l]) => <button type="button" key={k} className={`pc-pill${voiceKey === k ? " sel" : ""}`} onClick={() => setVoiceKey(k)}>{t(l)}</button>)}
            {/* the shop's own recorded voices ("own:<voiceId>" — re-checked when each video renders) */}
            {myVoices.map((v) => {
              const k = `own:${v.voiceId}`;
              return <button type="button" key={k} className={`pc-pill own${voiceKey === k ? " sel" : ""}`} onClick={() => setVoiceKey(k)} title={t("Your own voice")}><Ico n="mic" size={12} /> {v.label}</button>;
            })}
          </div>
        </div>
      </div>

      <label className="pc-lbl">{t("How often?")}</label>
      <div className="pc-cads">{cadences.map((c) => (
        <button type="button" key={c.key} className={`pc-cad${cadence === c.key ? " sel" : ""}`} onClick={() => setCadence(c.key)}><b>{t(c.label)}</b><span>{t("{n} videos/week", { n: c.perWeek })}</span></button>
      ))}</div>

      <label className="pc-lbl">{t("Where it posts")}</label>
      {linked.length > 0 ? (
        <div className="pc-chips">{linked.map((p) => <button type="button" key={p} className={`pc-chip${plats.includes(p) ? " on" : ""}`} onClick={() => togglePlat(p)}>{plats.includes(p) ? "✓ " : ""}{PLAT_LABEL[p]}</button>)}</div>
      ) : (
        <div className="pc-connect">{t("No socials linked yet —")} <Link to="/web/connect" className="pc-link">{t("connect your socials")}</Link> {t("to post automatically. You can still start in approve mode below.")}</div>
      )}

      <label className="pc-lbl">{t("Posting")}</label>
      <div className="pc-modes">
        <div className={`pc-mode-wrap${linked.length === 0 ? " off" : ""}`}>
          <button type="button" className={`pc-mode${autoPost ? " sel" : ""}`} disabled={linked.length === 0} onClick={() => setAutoPost(true)}><b><Ico n="sparkle" /> {t("Post automatically")}</b><span>{t("Each video posts to your socials with a link to the product.")}</span></button>
          {linked.length === 0 && <Link to="/web/connect" className="pc-mode-connect">{t("Connect to enable →")}</Link>}
        </div>
        <button type="button" className={`pc-mode${!autoPost ? " sel" : ""}`} onClick={() => setAutoPost(false)}><b><Ico n="eye" /> {t("Let me approve each one")}</b><span>{t("Videos wait in your Archive — you post with one tap.")}</span></button>
      </div>

      <div className="pc-summary"><span><b>{perWeek}</b> {t("videos/week")} · ~<b>{weeklyTokens}</b> {t("tokens / week")} · <b>+{xpForSpend(weeklyTokens)}</b> {t("XP / wk")}</span><span className="pc-bal">{t("{n} tokens in wallet", { n: tokens })}</span></div>

      {error && <div className="pc-err">{t(error)}</div>}
      {!canAfford && <div className="pc-err">{t("You need at least {n} tokens to run a channel —", { n: facelessCost })} <Link to="/web#plans" className="pc-link">{t("top up")}</Link>.</div>}
      {/* The button below is off while it is set to post by itself with nowhere ticked to post — and it
          did not say so. The sentence the server answers with for the same gap, shown before the tap. */}
      {autoPost && plats.length === 0 && <div className="pc-hint">{t("Connect a social account first (or switch to “Let me approve each one”).")}</div>}
      </fieldset>

      <button className="pc-go" type="submit" disabled={disabled}><span className="pc-go-flower" aria-hidden="true" />{creating ? t("Starting…") : t("Start my product channel")}</button>
    </Form>
  );
}

function ChannelCard({ s, tokens, facelessCost }: { s: Series; tokens: number; facelessCost: number }) {
  const t = useT();
  // for the "import store" link below — it has to open the Ad Maker, where the Import tab is (see ProductChannels)
  const shell = useOutletContext<{ setMode: (m: "marketing" | "casual") => void } | null>();
  const paused = s.status === "PAUSED";
  const angleLabel = ANGLES.find(([k]) => k === s.format)?.[1] || s.format;
  const reasonText: Record<string, string> = { "out-of-tokens": t("Out of tokens"), "no-accounts": t("No socials linked"), "post-failed": t("The last post didn't go through"), "no-products": t("No products imported"), "needs-plan": t("Plan changed"), user: t("Paused by you") };
  // Brand-new channel that hasn't produced anything yet — reassure that the
  // first video is on its way instead of showing an empty "0 made" card.
  const firstVideo = s.status === "ACTIVE" && s.dropsMade === 0;
  // "Next drop" is a live countdown — re-render active cards every 30s so it
  // doesn't read a stale "in 3 min" long after that minute has passed.
  const [, setTick] = useState(0);
  useEffect(() => {
    if (s.status !== "ACTIVE") return;
    const id = setInterval(() => setTick((n) => n + 1), 30_000);
    return () => clearInterval(id);
  }, [s.status]);
  // Arm-to-confirm end (matches the app's delete pattern): first tap arms,
  // a second within 4s submits. Replaces the native confirm().
  const [armEnd, setArmEnd] = useState(false);
  return (
    <div className={`pc-card${paused ? " paused" : ""}`}>
      <div className="pc-card-top">
        <div><div className="pc-card-name">{s.name}</div><div className="pc-card-niche">{t(angleLabel)} · {t("your store")}</div></div>
        <span className={`pc-badge ${s.status === "ACTIVE" ? "live" : "off"}`}>{s.status === "ACTIVE" ? <><span className="pc-run-dot" aria-hidden="true" /> {t("Running")}</> : <><span className="pc-pause-bars" aria-hidden="true" /> {t("Paused")}</>}</span>
      </div>
      <div className="pc-card-meta">
        <span><b>{s.perWeek}</b> {t("videos/week")}</span>
        <span>{s.autoPost ? t("auto-post") : t("approve")}</span>
        {s.platforms.length > 0 && <span>{s.platforms.map((p) => PLAT_LABEL[p]).join(" · ")}</span>}
      </div>
      {firstVideo
        ? <div className="pc-next"><span className="pc-next-dot" /> {t("Making your first video…")}</div>
        : s.status === "ACTIVE" && <div className="pc-next"><span className="pc-next-dot" /> {t("Next drop")} {relTime(s.nextRunAt, t) || t("soon")}</div>}
      {paused && s.pauseReason && (
        <div className="pc-paused-note">{reasonText[s.pauseReason] || t("Paused")}
          {s.pauseReason === "out-of-tokens" && <> — <Link to="/web#plans" className="pc-link">{t("top up")}</Link></>}
          {(s.pauseReason === "no-accounts" || s.pauseReason === "post-failed") && <> — <Link to="/web/connect" className="pc-link">{t("connect")}</Link></>}
          {s.pauseReason === "no-products" && <> — <Link to="/web/ads?tab=import" className="pc-link" onClick={() => shell?.setMode("marketing")}>{t("import store")}</Link></>}
        </div>
      )}
      {/* Resume (below) is off whenever the wallet cannot pay for one video — but the reason was said only
          when the engine itself had paused the channel for it. Paused by hand, or for a social, on a low
          wallet, the button was simply dead. */}
      {paused && tokens < facelessCost && s.pauseReason !== "out-of-tokens" && (
        <div className="pc-paused-note">{t("Out of tokens")} — <Link to="/web#plans" className="pc-link">{t("top up")}</Link></div>
      )}
      <div className="pc-card-stats"><div><b>{s.dropsMade}</b><span>{t("made")}</span></div><div><b>{s.dropsPosted}</b><span>{t("posted")}</span></div><Link to={`/web/archive?section=marketing&series=${s.id}`} className="pc-card-gal">{t("Archive")} →</Link></div>
      <div className="pc-card-acts">
        {paused
          ? <Form method="post"><input type="hidden" name="intent" value="resume" /><input type="hidden" name="id" value={s.id} /><button className="pc-act primary" disabled={tokens < facelessCost}>{t("Resume")}</button></Form>
          : <Form method="post"><input type="hidden" name="intent" value="pause" /><input type="hidden" name="id" value={s.id} /><button className="pc-act">{t("Pause")}</button></Form>}
        {armEnd ? (
          <Form method="post" onSubmit={() => setArmEnd(false)}>
            <input type="hidden" name="intent" value="end" /><input type="hidden" name="id" value={s.id} />
            <button className="pc-act ghost armed" title={t("Tap again to end — your Archive keeps everything")}>{t("End channel?")}</button>
          </Form>
        ) : (
          <button type="button" className="pc-act ghost" onClick={() => { setArmEnd(true); setTimeout(() => setArmEnd(false), 4000); }}>{t("End")}</button>
        )}
      </div>
    </div>
  );
}

const PC_CSS = `
.pc{--l:#E7E2D2;--ink:#14201A;--ink2:#5B6B61;--ink3:#8A968E;--g:#0C7A46;--g2:#12A85E;
  --sh-sm:0 1px 2px rgba(20,32,26,.05);--sh-md:0 2px 6px rgba(20,32,26,.05),0 14px 34px -14px rgba(20,32,26,.16);
  max-width:none;margin:0 auto;padding:14px 16px 64px;font-family:Poppins,sans-serif;color:var(--ink);}
.pc-srcswitch{display:inline-flex;gap:4px;background:#fff;border:1px solid #E2DCC8;border-radius:999px;padding:4px;margin:0 0 16px;}
.pc-src{min-height:44px;display:inline-flex;align-items:center;padding:0 16px;border-radius:999px;font:inherit;font-weight:700;font-size:13px;color:#5B6B61;text-decoration:none;cursor:pointer;border:0;background:none;}
.pc-src.sel{background:linear-gradient(165deg,#12A85E,#0B6B3E);color:#fff;}
.pc-src:not(.sel):hover{color:#0C7A46;}
.pc-head{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;margin-bottom:20px;}
.pc-title{font-size:30px;font-weight:800;letter-spacing:-.02em;margin:0;}
.pc-sub{margin:4px 0 0;color:var(--ink2);font-size:14px;font-weight:500;max-width:56ch;}
.pc-accent{background:linear-gradient(120deg,var(--g2),var(--g));-webkit-background-clip:text;background-clip:text;color:transparent;font-weight:700;}
.pc-newbtn{flex:0 0 auto;font:inherit;font-weight:700;font-size:13px;color:var(--g);background:#fff;border:1px solid var(--l);border-radius:999px;padding:9px 16px;cursor:pointer;box-shadow:var(--sh-sm);transition:all .12s;}
.pc-newbtn:hover{transform:translateY(-1px);box-shadow:var(--sh-md);}
.pc-plus{font-weight:800;font-size:15px;line-height:1;color:var(--g);}
.pc-upsell{display:flex;align-items:center;gap:16px;background:#fff;border:1px solid var(--l);border-radius:18px;padding:18px 20px;box-shadow:var(--sh-sm);margin-bottom:22px;}
.pc-upsell-ic{font-size:30px;}.pc-upsell b{font-size:15px;}.pc-upsell p{margin:2px 0 0;color:var(--ink2);font-size:13px;}
.pc-setup{position:relative;background:#fff;border:1px solid var(--l);border-radius:22px;padding:22px;box-shadow:var(--sh-md),inset 0 0 0 1px rgba(231,200,121,.22);margin-bottom:26px;}
.pc-setup-head{display:flex;align-items:center;gap:8px;font-weight:800;font-size:16px;margin-bottom:12px;}
.pc-spark{color:#C79A2E;display:inline-flex;align-items:center;}.pc-x{margin-left:auto;border:0;background:transparent;color:var(--ink3);font-size:15px;cursor:pointer;line-height:1;}
.pc-feats{background:#F7FBF8;border:1px solid #D9EDE2;border-radius:12px;padding:10px 14px;font-size:13px;color:var(--ink2);margin-bottom:4px;}
.pc-feats b{color:var(--ink);}
.pc-lbl{display:block;font-weight:700;font-size:12px;letter-spacing:.02em;text-transform:uppercase;color:var(--ink2);margin:16px 0 8px;}
.pc-opt{text-transform:none;letter-spacing:0;color:var(--ink3);font-weight:500;}
.pc-count{float:right;text-transform:none;letter-spacing:0;color:var(--ink3);font-weight:600;font-variant-numeric:tabular-nums;}
.pc-setup-body{border:0;padding:0;margin:0;min-width:0;transition:opacity .15s;}
.pc-setup-body:disabled{opacity:.55;}
.pc-hook{margin-top:8px;font-size:12.5px;font-style:italic;color:var(--ink2);}
.pc-field{width:100%;box-sizing:border-box;background:#FBFAF4;border:1px solid #E2DCC8;border-radius:14px;padding:13px 15px;font:inherit;font-size:14.5px;color:var(--ink);box-shadow:inset 0 1px 3px rgba(20,32,26,.055);transition:all .15s;}
.pc-field:focus{outline:none;border-color:#9CCBB1;box-shadow:inset 0 1px 3px rgba(20,32,26,.045),0 0 0 3px rgba(12,122,70,.14);}
.pc-field::placeholder{color:#A9B2AA;}
.pc-row2{display:grid;grid-template-columns:1fr 1fr;gap:18px;}
.pc-pills2{display:grid;grid-template-columns:1fr 1fr;gap:8px;}
.pc-pill{font:inherit;font-weight:700;font-size:12.5px;color:var(--ink2);background:#fff;border:1px solid var(--l);border-radius:12px;padding:10px 8px;cursor:pointer;text-align:center;transition:all .12s;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.pc-pill:hover{border-color:#9CCBB1;transform:translateY(-1px);box-shadow:var(--sh-sm);}
.pc-pill.sel{background:#EAF6EF;border-color:var(--g);color:var(--ink);box-shadow:0 0 0 3px rgba(12,122,70,.12);}
.pc-pill.own svg{vertical-align:-2px;margin-right:2px;}
.pc-cads{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;}
.pc-cad{font:inherit;display:flex;flex-direction:column;gap:3px;align-items:center;background:#fff;border:1px solid var(--l);border-radius:14px;padding:13px 8px;cursor:pointer;transition:all .12s;}
.pc-cad b{font-size:14px;color:var(--ink);}.pc-cad span{font-size:11.5px;color:var(--ink3);font-weight:600;}
.pc-cad:hover{border-color:#9CCBB1;transform:translateY(-1px);box-shadow:var(--sh-sm);}
.pc-cad.sel{background:#EAF6EF;border-color:var(--g);box-shadow:0 0 0 3px rgba(12,122,70,.12);}
.pc-chips{display:flex;flex-wrap:wrap;gap:8px;}
.pc-chip{font:inherit;font-weight:600;font-size:12.5px;color:var(--ink2);background:#fff;border:1px solid var(--l);border-radius:999px;padding:7px 13px;cursor:pointer;transition:all .12s;}
.pc-chip:hover{border-color:#9CCBB1;color:var(--ink);}.pc-chip.on{background:#EAF6EF;border-color:var(--g);color:var(--ink);box-shadow:0 0 0 3px rgba(12,122,70,.12);}
.pc-connect{background:#FBF7EA;border:1px dashed #E2DCC8;border-radius:12px;padding:11px 14px;font-size:12.5px;color:var(--ink2);}
.pc-modes{display:grid;grid-template-columns:1fr 1fr;gap:10px;}
.pc-mode{font:inherit;text-align:left;display:flex;flex-direction:column;gap:3px;background:#fff;border:1px solid var(--l);border-radius:14px;padding:13px 14px;cursor:pointer;transition:all .12s;}
.pc-mode b{font-size:13.5px;color:var(--ink);}.pc-mode span{font-size:11.5px;color:var(--ink3);font-weight:500;line-height:1.35;}
.pc-mode:hover:not(:disabled){border-color:#9CCBB1;}.pc-mode.sel{background:#EAF6EF;border-color:var(--g);box-shadow:0 0 0 3px rgba(12,122,70,.12);}
.pc-mode:disabled{opacity:.45;cursor:not-allowed;}
.pc-mode-wrap{display:flex;flex-direction:column;}
.pc-mode-wrap.off .pc-mode{border-bottom-left-radius:0;border-bottom-right-radius:0;}
.pc-mode-connect{display:block;text-align:center;font-weight:700;font-size:11.5px;color:var(--g);text-decoration:none;background:#EAF6EF;border:1px solid var(--g);border-top:0;border-radius:0 0 14px 14px;padding:8px 10px;min-height:36px;box-sizing:border-box;}
.pc-mode-connect:hover{background:#DEF0E6;}
.pc-summary{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:18px 0 4px;font-size:13px;color:var(--ink2);}
.pc-summary b{color:var(--ink);}.pc-bal{color:var(--ink3);font-size:12px;}
.pc-err{background:#FDECEC;border:1px solid #F3C9C9;color:#A4342E;border-radius:12px;padding:10px 14px;font-size:12.5px;margin-top:12px;}
/* why the Start button is off — the same quiet line the Channels page uses (.ch-hint) */
.pc-hint{margin-top:8px;font-size:12px;color:#8A7A3A;font-weight:600;}
.pc-go{position:relative;isolation:isolate;overflow:hidden;width:100%;margin-top:14px;display:inline-flex;align-items:center;justify-content:center;gap:8px;border:0;cursor:pointer;font:inherit;font-weight:800;font-size:15px;color:#fff;padding:15px 22px;border-radius:15px;transition:all .1s;background:linear-gradient(100deg,#12A85E 38%,#0A6A3D 78%,#075530);box-shadow:0 4px 14px rgba(12,122,70,.32),inset 0 0 0 1px rgba(231,200,121,.34);}
.pc-go::before{content:"";position:absolute;inset:4px;border:1px solid rgba(255,210,74,.42);border-radius:11px;pointer-events:none;}
.pc-go.sm{width:auto;padding:11px 18px;font-size:13.5px;margin:0;text-decoration:none;flex:0 0 auto;}
.pc-go-flower{position:absolute;z-index:-1;right:-26px;top:-26px;width:120px;height:120px;background:#FFD24A;-webkit-mask:url(/gstyle-rosette.svg) center/contain no-repeat;mask:url(/gstyle-rosette.svg) center/contain no-repeat;opacity:.5;animation:wbDrift 60s linear infinite;}
.pc-go:hover:not(:disabled){transform:translateY(-1px);box-shadow:0 8px 20px rgba(12,122,70,.36),inset 0 0 0 1px rgba(231,200,121,.34);filter:brightness(1.04);}
.pc-go:disabled{opacity:.42;cursor:not-allowed;box-shadow:none;}
.pc-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:16px;}
.pc-card{background:#fff;border:1px solid var(--l);border-radius:18px;padding:18px;box-shadow:var(--sh-sm);transition:all .14s;}
.pc-card:hover{transform:translateY(-2px);box-shadow:var(--sh-md);}.pc-card.paused{opacity:.92;background:#FCFBF6;}
.pc-card-top{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;}
.pc-card-name{font-weight:800;font-size:16px;letter-spacing:-.01em;}
.pc-card-niche{color:var(--ink3);font-size:12px;font-weight:500;margin-top:2px;}
.pc-badge{flex:0 0 auto;display:inline-flex;align-items:center;gap:5px;font-size:11px;font-weight:700;padding:4px 10px;border-radius:999px;}
.pc-badge.live{color:var(--g);background:#EAF6EF;}.pc-badge.off{color:#8A7A3A;background:#F6F0DE;}
.pc-run-dot{width:7px;height:7px;border-radius:50%;background:var(--g2);box-shadow:0 0 0 0 rgba(18,168,94,.5);animation:pcRun 1.8s ease-out infinite;}
@keyframes pcRun{0%{box-shadow:0 0 0 0 rgba(18,168,94,.5)}70%{box-shadow:0 0 0 5px rgba(18,168,94,0)}100%{box-shadow:0 0 0 0 rgba(18,168,94,0)}}
.pc-pause-bars{width:8px;height:9px;flex:0 0 auto;background:linear-gradient(to right,currentColor 0 36%,transparent 36% 64%,currentColor 64% 100%);border-radius:1px;}
.pc-card-meta{display:flex;flex-wrap:wrap;gap:6px 14px;margin:12px 0;font-size:12px;color:var(--ink2);font-weight:600;}.pc-card-meta b{color:var(--ink);}
.pc-next{display:flex;align-items:center;gap:7px;font-size:12.5px;color:var(--g);font-weight:700;}
.pc-next-dot{width:7px;height:7px;border-radius:50%;background:var(--g2);box-shadow:0 0 0 3px rgba(18,168,94,.18);animation:pcPulse 1.8s ease-in-out infinite;}
@keyframes pcPulse{0%,100%{box-shadow:0 0 0 2px rgba(18,168,94,.22);}50%{box-shadow:0 0 0 6px rgba(18,168,94,.05);}}
.pc-paused-note{font-size:12.5px;color:#8A7A3A;font-weight:600;}
.pc-card-stats{display:flex;align-items:center;gap:20px;margin:14px 0;padding:12px 0;border-top:1px solid #F0ECDE;border-bottom:1px solid #F0ECDE;}
.pc-card-stats>div{display:flex;flex-direction:column;}
.pc-card-stats b{font-size:18px;font-weight:800;line-height:1;}.pc-card-stats span{font-size:11px;color:var(--ink3);font-weight:600;margin-top:3px;}
.pc-card-gal{margin-left:auto;font-size:12px;font-weight:700;color:var(--g);text-decoration:none;}
.pc-card-acts{display:flex;gap:8px;}.pc-card-acts form,.pc-card-acts>button{flex:1;}
.pc-act{width:100%;font:inherit;font-weight:700;font-size:12.5px;padding:9px;border-radius:11px;border:1px solid var(--l);background:#fff;color:var(--ink);cursor:pointer;transition:all .12s;}
.pc-act:hover:not(:disabled){border-color:#9CCBB1;background:#F7FBF8;}.pc-act:disabled{opacity:.4;cursor:not-allowed;}
.pc-act.primary{background:#EAF6EF;border-color:var(--g);color:var(--g);}
.pc-act.ghost{color:var(--ink3);}.pc-act.ghost:hover{color:#A4342E;border-color:#E6B9B6;background:#FDF3F2;}
.pc-act.ghost.armed{color:#A4342E;border-color:#E6B9B6;background:#FDF3F2;}
.pc-empty{margin-top:10px;padding:22px;border-radius:16px;background:#fff;border:1px dashed var(--l);font-size:14px;color:var(--ink2);text-align:center;}
.pc-link{color:var(--g);font-weight:700;background:none;border:0;cursor:pointer;font:inherit;text-decoration:underline;padding:0;}
@media(max-width:560px){.pc-row2{grid-template-columns:1fr;}.pc-modes{grid-template-columns:1fr;}.pc-title{font-size:25px;}}
/* ── 44px tap-target floor (mobile touch). Appended so source order wins. ── */
.pc-act{min-height:44px;box-sizing:border-box}
.pc-newbtn{min-height:44px;box-sizing:border-box}
.pc-go.sm{min-height:44px;box-sizing:border-box}
@media(max-width:560px){
  .pc-x{min-width:44px;min-height:44px;display:inline-flex;align-items:center;justify-content:center}
  .pc-card-gal{min-height:44px;display:inline-flex;align-items:center}
  .pc-chip{min-height:44px;box-sizing:border-box}
  .pc-pill{min-height:44px;box-sizing:border-box}
}
/* ── respect reduced-motion: kill the 60s looping rosette + pulsing dot. ── */
@media(prefers-reduced-motion:reduce){
  .pc-go-flower{animation:none;}
  .pc-next-dot,.pc-run-dot{animation:none;}
  .pc-setup-body,.pc-card{transition:none;}
}
`;
