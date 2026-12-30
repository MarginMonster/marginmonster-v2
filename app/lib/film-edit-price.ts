/* WHAT RE-FILMING COSTS IN THE FILM EDITOR (2026-12-29 — the owner, on the things still free: "you know the cost margins,
 * implement it"). A New take, a Redo from a part, an actor swap and a Regenerated shot each ask the video engine for film
 * again, and until now each was free to everyone, as often as it was pressed (a duplicate take of a one-minute scene is about
 * $14 of fal). They are sold as the film itself is: THE SECONDS FILMED AGAIN AT THE FILM'S OWN RATE (film-engine-costs.ts →
 * engineRate: cost ÷ 0.70 ÷ the annual token — the 30% rule), never under TAKE_MIN_TOKENS. The page shows the number on the
 * button before it is pressed; the action takes it as the ask is queued; an ask that cannot be queued, and a take that
 * fails, give it back (job-queue.server.ts → REFUND_BY_TYPE, chargedTokens). An operator's engine test is not a sale. */
import { FILM_ENGINE_COSTS, VEO_LIST_HIGHER, engineRate, ranEngineOf, tokensPerSecondFor, type PriceEngineKey } from "./film-engine-costs.ts";
import { recastTargets, type SavedCall } from "./film-recast.ts";

export const TAKE_MIN_TOKENS = 10;
/** a call whose record does not say how long it runs (films from before lengths were kept): priced as a ten-second take */
export const TAKE_UNKNOWN_SECONDS = 10;
const rec = (v: unknown): Record<string, unknown> => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});

/** Tokens a second of this film: its own engine's rate; a film that does not say which made it: Kling 4's. */
export function takeRate(meta: unknown): number {
  const k = ranEngineOf(meta);
  return k && Object.prototype.hasOwnProperty.call(FILM_ENGINE_COSTS, k) ? engineRate(k as PriceEngineKey) : engineRate("kling4");
}
export const takeTokens = (rate: number, seconds: number): number => (rate > 0 && seconds > 0 ? Math.max(TAKE_MIN_TOKENS, Math.ceil(rate * seconds - 1e-9)) : 0);

/** The seconds an ask films again — the very calls recastFilm films (film-recast.server.ts): a new take is its scene from
 *  the asked part to its end; a swap is every scene that person is in (or the one asked). */
export function takeSeconds(calls: ReadonlyArray<SavedCall>, ask: { name?: string; scene?: number; fromCall?: number }): number {
  const retake = !ask.name && typeof ask.scene === "number";
  const fromPart = retake && typeof ask.fromCall === "number" && calls[ask.fromCall]?.scene === ask.scene ? calls[ask.fromCall].part : 0;
  const idx = retake ? calls.map((c, i) => (c.scene === ask.scene && c.part >= fromPart ? i : -1)).filter((i) => i >= 0) : recastTargets(calls, String(ask.name || ""), ask.scene);
  return idx.reduce((n, i) => n + (Number(calls[i]?.seconds) > 0 ? Number(calls[i].seconds) : TAKE_UNKNOWN_SECONDS), 0);
}

/** ONE SHOT OF AN OLDER FILM (today's engine), made again: one take of about eight seconds at the engine's list price —
 *  Kling 3, or Veo at the higher of the two prices on record (its cost was never verified, so the dearer one is sold). */
export const REGEN_SHOT_SECONDS = 8;
export const regenShotTokens = (meta: unknown): number =>
  Math.ceil(tokensPerSecondFor(rec(meta).engine === "kling3" ? FILM_ENGINE_COSTS.kling3.list : VEO_LIST_HIGHER) * REGEN_SHOT_SECONDS - 1e-9);

/** WHAT A REGEN_SHOT ASK COSTS, from the film's record and the job's payload — 0: not a sale (an operator's engine test). */
export function filmEditTokens(meta: unknown, payload: Record<string, unknown>): number {
  if (payload.abHost) return 0;
  const rc = payload.recast && typeof payload.recast === "object" ? rec(payload.recast) : null;
  if (!rc) return regenShotTokens(meta);
  const calls = Array.isArray(rec(rec(meta).lean).calls) ? (rec(rec(meta).lean).calls as SavedCall[]) : [];
  return takeTokens(takeRate(meta), takeSeconds(calls, { name: String(rc.name || ""), ...(typeof rc.scene === "number" ? { scene: rc.scene } : {}), ...(typeof rc.fromCall === "number" ? { fromCall: rc.fromCall } : {}) }));
}
