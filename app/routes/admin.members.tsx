/* Owner-only members view — shows every web account that has signed up: who
 * they are, when they joined, what plan they're on, and their token/level
 * standing. This page shows real people's emails, so it is NEVER reachable
 * without proof you're the owner. Two ways in, EITHER of which unlocks it:
 *
 *   1. Be logged in on easymodeapp.com with an email listed in ADMIN_EMAILS
 *      (comma-separated). This is the easy path — log in, visit /admin/members.
 *   2. Append ?key=<PURGE_KEY> — the same shared diagnostics secret that gates
 *      /art-status and /api/diag.
 *
 * With NEITHER env set the route 404s for everyone, so its very existence
 * stays hidden by default. Read-only.
 *
 * 2026-12-05 restyle (his ask: "see testers and users things in a stylish manner simply"): a card per
 * person instead of a 12-column table, each tagged User / Tester / You (rule in components/admin/admin-kit),
 * with a filter for the two groups and one button into everything they made. */

import type { LoaderFunctionArgs, SerializeFrom } from "@remix-run/node";
import { json } from "@remix-run/node";
import { Link, useLoaderData } from "@remix-run/react";
import { useState } from "react";
import { db } from "../db.server";
import { isOwner, isAdminEmail } from "../lib/admin.server";
import type { PlanType } from "@prisma/client";
import { ADMIN_CSS, AdminBar, WhoTag, hostOf, placeOfTz, type Who } from "../components/admin/admin-kit";

export const meta = () => [{ title: "Members · EasyMode" }];

/** "Oct 11, 2026" — formatted on the server so SSR and the client agree. */
function fmtDate(d: Date): string {
  return d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });
}

type Row = {
  email: string;
  name: string;
  joined: string;
  joinedAt: number; // epoch ms, for the "new this week" tally only
  plan: string;
  planActive: boolean;
  trialing: boolean;
  paid: boolean;
  tokensUsed: number | null;
  tokensIncluded: number | null;
  tokensExtra: number | null;
  level: number | null;
  lifetimeSpent: number | null;
  store: string | null;
  lang: string | null;
  tz: string | null;
  shopId: string | null;
  who: Who; // derived from the fields above — no extra reads
};

export const loader = async ({ request }: LoaderFunctionArgs) => {
  // Pure PII — reveal nothing (not even that the route exists) to non-owners.
  if (!(await isOwner(request))) throw new Response("Not Found", { status: 404 });

  // Every hub account, newest first, with its connections so we can find the
  // companion web Shop (Connection.externalId for kind "web" == Shop.id).
  const accounts = await db.account.findMany({
    orderBy: { createdAt: "desc" },
    include: { connections: true },
  });

  // Batch-load the shops (one query, not N) and their active plan.
  const shopIds = accounts
    .map((a) => a.connections.find((c) => c.kind === "web")?.externalId)
    .filter((x): x is string => !!x);
  const shops = await db.shop.findMany({
    where: { id: { in: shopIds } },
    include: { activePlan: true },
  });
  const shopById = new Map(shops.map((s) => [s.id, s]));

  const now = Date.now();
  const rows: Row[] = accounts.map((a) => {
    const shopId = a.connections.find((c) => c.kind === "web")?.externalId;
    const shop = shopId ? shopById.get(shopId) : undefined;
    const plan = shop?.activePlan ?? null;
    const trialing = !!(plan?.trialEndsAt && plan.trialEndsAt.getTime() > now);
    const planLabel = plan
      ? planName(plan.type) + (plan.active ? "" : " (inactive)")
      : "Free";
    // Tester = made at /admin/seed-beta: named "Beta Tester" there, and given an active Legend plan with
    // no Stripe subscription and no trial (a paying Legend member always has a subscription on file).
    const tester = a.name === "Beta Tester" || (!!plan && plan.type === "ANTHEM" && plan.active && !a.stripeSubId && !trialing);
    const who: Who = isAdminEmail(a.email) ? "you" : tester ? "tester" : "user";
    return {
      email: a.email,
      name: a.name || "—",
      joined: fmtDate(a.createdAt),
      joinedAt: a.createdAt.getTime(),
      plan: planLabel,
      planActive: !!plan?.active,
      trialing,
      paid: !!a.stripeSubId,
      tokensUsed: plan ? plan.tokensUsed : null,
      tokensIncluded: plan ? plan.tokensIncluded : null,
      tokensExtra: plan ? plan.tokensExtra : null,
      level: shop ? shop.level : null,
      lifetimeSpent: shop ? shop.tokensSpent : null,
      store: shop?.storeUrl ?? null,
      lang: shop?.contentLang ?? null,
      tz: shop?.timezone ?? null,
      shopId: shopId ?? null,
      who,
    };
  });

  const weekAgo = now - 7 * 24 * 60 * 60_000;
  const summary = {
    total: rows.length,
    paid: rows.filter((r) => r.paid).length,
    trialing: rows.filter((r) => r.trialing).length,
    newThisWeek: rows.filter((r) => r.joinedAt >= weekAgo).length,
    generatedAt: fmtDate(new Date(now)),
  };

  return json({ rows, summary });
};

/** Human labels for the PlanType enum. */
function planName(t: PlanType): string {
  switch (t) {
    case "STARTER": return "Starter";
    case "STUDIO": return "Studio";
    case "ANTHEM": return "Legend";
    case "CREATOR": return "Creator";
    // Legacy ladder values still carried by some live rows.
    case "GROWTH": return "Growth (legacy)";
    case "PRO": return "Pro (legacy)";
    case "SCALE": return "Scale (legacy)";
    default: return String(t);
  }
}

type Show = "all" | "user" | "tester";

export default function AdminMembers() {
  const { rows, summary } = useLoaderData<typeof loader>();
  const [show, setShow] = useState<Show>("all");
  const [q, setQ] = useState("");

  const users = rows.filter((r) => r.who === "user").length;
  const testers = rows.filter((r) => r.who === "tester").length;
  // Paying = a subscription on a plan that is still on, and past its trial.
  const paying = rows.filter((r) => r.paid && r.planActive && !r.trialing).length;
  const needle = q.trim().toLowerCase();
  const list = rows.filter((r) =>
    (show === "all" || r.who === show) &&
    (!needle || r.email.toLowerCase().includes(needle) || r.name.toLowerCase().includes(needle)));

  const tabs: { key: Show; label: string; n: number }[] = [
    { key: "all", label: "Everyone", n: rows.length },
    { key: "user", label: "Users", n: users },
    { key: "tester", label: "Testers", n: testers },
  ];

  return (
    <div className="adm">
      <style dangerouslySetInnerHTML={{ __html: ADMIN_CSS + CSS }} />
      <div className="adm-in">
        <AdminBar here="members" />
        <header>
          <h1 className="adm-h1">Members</h1>
          <p className="adm-sub">Everyone who has signed up, newest first · as of {summary.generatedAt}</p>
        </header>

        <div className="adm-stats">
          <div className="adm-stat adm-stat-green"><b>{users}</b><span>Real users</span></div>
          <div className="adm-stat adm-stat-gold"><b>{testers}</b><span>Testers</span></div>
          <div className="adm-stat"><b>{paying}</b><span>Paying</span></div>
          <div className="adm-stat"><b>{summary.trialing}</b><span>On a free trial</span></div>
          <div className="adm-stat"><b>{summary.newThisWeek}</b><span>Joined this week</span></div>
        </div>

        {rows.length === 0 ? (
          <p className="adm-empty">No members yet.</p>
        ) : (
          <>
            <div className="am-tools">
              <div className="am-tabs" role="tablist" aria-label="Show">
                {tabs.map((t) => (
                  <button key={t.key} type="button" role="tab" aria-selected={show === t.key}
                    className={"am-tab am-tab-" + t.key} onClick={() => setShow(t.key)}>
                    {t.label} <span className="am-tab-n">{t.n}</span>
                  </button>
                ))}
              </div>
              <input className="am-search" type="search" value={q} onChange={(e) => setQ(e.target.value)}
                placeholder="Find by name or email" aria-label="Find a member by name or email" />
            </div>

            {list.length === 0 ? (
              <p className="adm-empty">Nobody here matches.</p>
            ) : (
              <div className="am-list">
                {list.map((r) => <MemberCard key={r.email} r={r} />)}
              </div>
            )}
          </>
        )}
        <p className="adm-note">Testers are the logins made on the beta-tester page (a Legend plan given free, no card). “You” is your own admin login.</p>
      </div>
    </div>
  );
}

type RowView = SerializeFrom<typeof loader>["rows"][number];

function MemberCard({ r }: { r: RowView }) {
  // A real name if they gave one; a tester's "Beta Tester" says nothing, so their email is the name.
  const named = r.name !== "—" && r.name !== "Beta Tester";
  const title = named ? r.name : r.email;
  const initial = (title.trim()[0] || "?").toUpperCase();
  const planText = r.plan === "Free" ? "Free" : r.plan.replace(" (inactive)", "") + (r.planActive ? " plan" : " · stopped");
  const pct = r.tokensIncluded ? Math.min(100, Math.round(((r.tokensUsed || 0) / r.tokensIncluded) * 100)) : 0;
  return (
    <article className={"am-card am-card-" + r.who}>
      <div className="am-top">
        <span className={"am-ava am-ava-" + r.who} aria-hidden="true">{initial}</span>
        <div className="am-id">
          <div className="am-name" title={title}>{title}</div>
          {named && <div className="am-mail" title={r.email}>{r.email}</div>}
        </div>
        <WhoTag who={r.who} />
      </div>

      <div className="am-chips">
        <span className="adm-chip">{planText}</span>
        {r.trialing ? <span className="adm-chip adm-chip-trial">On trial</span>
          : r.paid && r.planActive ? <span className="adm-chip adm-chip-paid">Paying</span> : null}
        <span className="adm-chip">Joined {r.joined}</span>
      </div>

      <div className="am-facts">
        <div><b>{r.level ?? "—"}</b><span>Level</span></div>
        <div><b>{r.lifetimeSpent == null ? "—" : r.lifetimeSpent.toLocaleString("en-US")}</b><span>Tokens spent</span></div>
        <div>
          <b>{r.tokensIncluded == null ? "—" : `${(r.tokensUsed || 0).toLocaleString("en-US")} / ${r.tokensIncluded.toLocaleString("en-US")}`}</b>
          <span>Plan tokens used{r.tokensExtra ? <em> +{r.tokensExtra.toLocaleString("en-US")} extra</em> : null}</span>
          {r.tokensIncluded != null && <i className="am-meter" aria-hidden="true"><i style={{ width: pct + "%" }} /></i>}
        </div>
      </div>

      <div className="am-foot">
        <div className="am-small">
          {r.store && <a href={r.store} target="_blank" rel="noreferrer" className="am-store">{hostOf(r.store)} ↗</a>}
          {r.lang && <span title="The language the AI writes in for them">Writes in {r.lang.toUpperCase()}</span>}
          {r.tz && <span title={r.tz}>{placeOfTz(r.tz)} time</span>}
        </div>
        {r.shopId
          ? <Link to={`/admin/member/${r.shopId}`} state={{ who: r.who }} className="adm-btn am-go">See what they made →</Link>
          : <span className="am-nostudio">No studio yet</span>}
      </div>
    </article>
  );
}

const CSS = `
.am-tools{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin:0 0 14px}
.am-tabs{display:flex;gap:4px;background:rgba(255,253,247,.05);border:1px solid var(--line);border-radius:999px;padding:3px;flex:1 1 auto;max-width:420px}
.am-tab{flex:1;min-height:40px;border:0;border-radius:999px;background:none;color:var(--tx2);font:600 13.5px Poppins,system-ui,sans-serif;cursor:pointer;white-space:nowrap;padding:0 10px}
.am-tab:hover{color:var(--tx)}
.am-tab[aria-selected=true]{background:var(--cream);color:var(--ink)}
.am-tab-tester[aria-selected=true]{background:var(--gold)}
.am-tab-user[aria-selected=true]{background:var(--green);color:#fff}
.am-tab-n{opacity:.7;font-weight:500;margin-left:2px}
.am-search{flex:1 1 220px;min-height:44px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--tx);font:400 15px Inter,system-ui,sans-serif;padding:0 14px}
.am-search::placeholder{color:var(--tx3)}
.am-search:focus{outline:none;border-color:var(--green2);box-shadow:0 0 0 3px rgba(31,164,99,.2)}
.am-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:12px}
.am-card{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:16px;display:flex;flex-direction:column;gap:12px;position:relative;overflow:hidden}
.am-card::before{content:"";position:absolute;left:0;top:0;bottom:0;width:4px;background:var(--green2)}
.am-card-tester::before{background:var(--gold)}
.am-card-you::before{background:var(--cream);opacity:.6}
.am-top{display:flex;align-items:center;gap:12px;min-width:0}
.am-ava{width:42px;height:42px;border-radius:50%;flex:none;display:grid;place-items:center;font:700 17px Poppins,system-ui,sans-serif;background:var(--green);color:#fff}
.am-ava-tester{background:var(--gold);color:var(--ink)}
.am-ava-you{background:var(--cream);color:var(--ink)}
.am-id{min-width:0;flex:1}
.am-name{font:700 15.5px Poppins,system-ui,sans-serif;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.am-mail{font-size:12.5px;color:var(--tx2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.am-chips{display:flex;flex-wrap:wrap;gap:6px}
.am-facts{display:grid;grid-template-columns:auto auto 1fr;gap:6px 18px;padding:12px 0 0;border-top:1px solid var(--line)}
.am-facts b{display:block;font:700 16px Poppins,system-ui,sans-serif;font-variant-numeric:tabular-nums;white-space:nowrap}
.am-facts span{display:block;font-size:11.5px;color:var(--tx3);margin-top:1px}
.am-facts em{font-style:normal;color:var(--mint);font-weight:600}
.am-meter{display:block;height:5px;border-radius:99px;background:rgba(255,253,247,.1);margin-top:6px;overflow:hidden}
.am-meter i{display:block;height:100%;background:linear-gradient(90deg,var(--green2),var(--mint));border-radius:99px}
.am-foot{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-top:auto}
.am-small{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12px;color:var(--tx3);min-width:0}
.am-store{color:var(--mint);text-decoration:none;font-weight:600}
.am-store:hover{text-decoration:underline}
.am-go{flex:1 0 auto;max-width:100%}
.am-nostudio{font-size:12.5px;color:var(--tx3)}
@media (max-width:420px){.am-list{grid-template-columns:1fr}.am-tabs{max-width:none;flex-basis:100%}.am-go{width:100%}.am-facts{gap:6px 14px}}
`;
