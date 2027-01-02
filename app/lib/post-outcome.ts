/* DID IT REALLY GO OUT? Reading the posting service's answers (docs.upload-post.com → Upload Video, Upload Status).
 *
 * An upload that takes more than 59 seconds is moved to the background: the answer is "success" with a
 * request_id and NO per-network results. Read as "posted", a piece that failed a minute later was shown as live;
 * read as "failed", a piece that went up was sent a second time. Neither is known yet: it is WAITING, and the
 * status page is asked until every network has a final answer. Pure, so it is tested without the service. */

export type Outcome =
  | { state: "posted"; url?: string }
  | { state: "failed"; error: string }
  | { state: "waiting" };

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => !!v && typeof v === "object" && !Array.isArray(v);
const text = (v: unknown): string => (typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "");
/** a link somebody can open ("Video sent to Inbox (No Public URL)" is not one) */
const link = (o: Obj): string | undefined => [o.url, o.post_url].map(text).find((u) => /^https?:\/\//.test(u));
/** the service's own reason, short enough for one line of the page */
const reason = (o: unknown): string => (isObj(o) ? [o.error, o.message, o.detail].map(text).find(Boolean) || "" : "").slice(0, 140);

function entryFor(results: unknown, platform: string): Obj | null {
  if (Array.isArray(results)) return results.filter(isObj).find((r) => text(r.platform).toLowerCase() === platform) || null;
  if (isObj(results)) { const hit = Object.entries(results).find(([k]) => k.toLowerCase() === platform); return hit && isObj(hit[1]) ? hit[1] : null; }
  return null;
}

/** The answer to the upload itself, for the one network it was sent to. `status` 0 = the connection was lost. */
export function readUpload(status: number, body: unknown, platform: string): Outcome {
  // the connection dropped, or the service fell over while it held the piece: it may well be going out
  if (status === 0 || status === 408 || status >= 500) return { state: "waiting" };
  const mine = entryFor(isObj(body) ? body.results : null, platform);
  if (mine && typeof mine.success === "boolean") return mine.success ? { state: "posted", url: link(mine) } : { state: "failed", error: reason(mine) || "refused" };
  if (status >= 200 && status < 300 && isObj(body) && body.success !== false) return { state: "waiting" };
  return { state: "failed", error: reason(body) || `post-${status}` };
}

/** The status page's answer. A network's own entry counts only once the whole request is final: while it is
 *  queued the service already says success:true, message "Queued". */
export function readStatus(body: unknown, platform: string): Outcome {
  if (!isObj(body)) return { state: "waiting" };
  const s = text(body.status).toLowerCase();
  const final = ["completed", "failed", "retryable", "cancelled", "rejected", "withdrawn", "expired"].includes(s);
  if (!final) return { state: "waiting" };
  const mine = entryFor(body.results, platform);
  if (mine?.success === true && mine.skipped !== true && !/^queued$/i.test(text(mine.message))) return { state: "posted", url: link(mine) };
  const again = mine && isObj(mine.retried_in) ? mine.retried_in : null;
  if (again?.success === true) return { state: "posted", url: link(again) };
  return { state: "failed", error: reason(mine) || reason(body) || s };
}

/** The networks that are linked AND can post: a login that has run out (reauth_required) is not linked until it is connected again. */
export function linkedOf(accounts: unknown): string[] {
  if (!isObj(accounts)) return [];
  return Object.entries(accounts)
    .filter(([, v]) => v && (!isObj(v) || (v.reauth_required !== true && Object.values(v).some(Boolean))))
    .map(([k]) => k.toLowerCase());
}
/** …and the ones that only need connecting again. */
export function expiredOf(accounts: unknown): string[] {
  if (!isObj(accounts)) return [];
  return Object.entries(accounts).filter(([, v]) => isObj(v) && v.reauth_required === true).map(([k]) => k.toLowerCase());
}
