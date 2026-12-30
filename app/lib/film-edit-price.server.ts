/* The film editor's paid asks, taken and given back (film-edit-price.ts has the why and the sum). */
import { db } from "../db.server";
import { refundTokens, spendTokens } from "./tokens.server";
import { filmEditTokens } from "./film-edit-price.ts";

/** Queue a REGEN_SHOT ask THROUGH its price: the tokens are taken first (not enough: spendTokens throws InsufficientTokensError
 *  and nothing is queued), the ask is queued carrying what was charged (prePaid / chargedTokens / chargedFromExtra — the queue
 *  gives it back if the take fails), and an ask that throws or is `refused` (another fix of this film is already running)
 *  gives it back here. A film this account does not own, or an ask that is not a sale, is queued as it came. */
export async function paidFilmEdit<T>(shopId: string, payload: Record<string, unknown>, run: (payload: Record<string, unknown>) => Promise<T>, refused?: (r: T) => boolean): Promise<T> {
  let cost = 0;
  try {
    const a = await db.asset.findFirst({ where: { id: String(payload.assetId || ""), shopId }, select: { metaJson: true } });
    cost = a ? filmEditTokens(JSON.parse(a.metaJson || "{}"), payload) : 0;
  } catch { cost = 0; }
  if (!(cost > 0)) return run(payload);
  const paid = await spendTokens(shopId, cost);
  let kept = false;
  try {
    const r = await run({ ...payload, prePaid: true, chargedTokens: cost, chargedFromExtra: paid.fromExtra });
    kept = !(refused && refused(r));
    return r;
  } finally {
    if (!kept) { try { await refundTokens(shopId, cost, paid.fromExtra); } catch (e) { console.error(`[film-edit] ${cost} token(s) owed back to ${shopId}:`, e instanceof Error ? e.message : e); } }
  }
}
