/* WHAT EVERY FILM ENGINE COSTS US, AND WHAT A SECOND ON IT IS SOLD FOR (2026-12-14).
 *
 * The owner, of film prices: "30% needs to be the deal" — and: "Engine type will need to change the specific token costs".
 * So there is ONE table here: every engine a film can be made on today, what a second of FINISHED FILM on it costs us, where
 * that figure comes from and whether it was read off the provider's own page. The price is never typed: it is
 *
 *     tokens a second = cost a film second ÷ (1 − PROFIT_SHARE) ÷ TOKEN_VALUE_ANNUAL, rounded UP to the next half token
 *
 * (plan-config.ts: 30% and the annual token, $0.036 — the cheapest token we sell, so the 30% holds on every plan). The page's
 * quote and the action's charge both come from here through film-length.ts → filmQuote, by the engine the film's JOB carries
 * (priceEngineOfJob); and a film that was made on a cheaper engine than it was quoted on is given the difference back
 * (engineRefundOwed, paid by job-queue.server.ts → settleFilmEngine). A film is never charged more than it was quoted.
 *
 * AN ENGINE WHOSE COST IS NOT VERIFIED is priced from the HIGHER plausible figure and is offered to operators only
 * (engineOfferedTo), whatever FILM_ENGINE_CHOICE says.
 *
 * A LEAF: it imports only plan-config.ts, so film-length.ts can read it. The providers' list prices are ALSO written where
 * each engine lives (lean-scenes.ts → LEAN_ENGINES, fal-video-body.ts → TRIAL_DIALOGUE_ENGINES, story-motion.ts →
 * MOTION_USD_PER_SECOND); tests/film-engine-costs.test.ts holds the two copies equal. Kling 3's and Veo's have no other home:
 * film-engine-choice.ts reads them from here.
 *
 * WHAT A FILM SECOND COSTS, engine by engine:
 *  THE LEAN PATH (Kling 4, Kling 4 Flash — lean-scenes.server.ts): one call a scene with its shots in it, so a second paid
 *   is a second of film: the list price, plus about a cent for the writing, each place's picture and the room sound
 *   (film-length.ts's own note of 2026-12-09: "≈ $0.245 a second" on Kling 4).
 *  TODAY'S ENGINE (Kling 3 Omni pro, Veo, and the three cheaper engines — film-dialogue.server.ts): a take for every shot,
 *   and more of each take is paid for than is kept. Two records disagree about what that comes to on Kling 3:
 *     · film-length.ts (2026-12-09): "$0.14 a second of TAKE — ≈ $0.18 a film second";
 *     · HANDOFF/LAUNCH-PLAN.md: acted films "cost us $17–20 each", "~$17–20 a finished minute" — $0.28 to $0.33 a second,
 *       with the stills, the cut-ins, the redraws, the voice conversion and the shot gate's reads and retakes in it.
 *   THE HIGHER ONE IS USED: $20 a finished minute. The other engines of that path are counted the same way: their own
 *   list price for the seconds of take a film second needs ($0.18 ÷ $0.14 of them), plus what the rest of that path
 *   costs on Kling 3 ($20 ÷ 60 − $0.18 a second). That share is an inference, not a measurement.
 *  A TOLD STORY WHOSE PICTURES MOVE (Seedance 1 Pro Fast, 1080p — story-motion.ts): the motion asked for in whole seconds
 *   ($0.051 a film second), a 2K picture a scene with its looks ($0.026), and the voice, the listen, the cast's portraits
 *   and the music bed ("under half a cent": counted as the half cent).
 *  A TOLD STORY OVER ITS STILL PICTURES: the same with nothing spent on motion (the cut that moves the stills is our own). */
import { PROFIT_SHARE, TOKEN_VALUE_ANNUAL } from "./plan-config.ts";

export type PriceEngineKey = "kling4" | "kling4flash" | "kling3" | "veo" | "seedance15" | "pixverse6" | "wan26f" | "storymotion" | "stills";
/** The three ways a film is priced (film-length.ts → PriceWay). */
export type EngineTelling = "acted" | "narrated" | "still";
export type EngineCost = {
  key: PriceEngineKey;
  name: string;
  /** the telling it makes */
  telling: EngineTelling;
  /** the provider's list price for a second of output ($); 0 where nothing is bought by the second */
  list: number;
  /** what a second of FINISHED FILM on it costs us ($) */
  film: number;
  source: string;
  /** the list price was read off the provider's own page */
  verified: boolean;
};

/** The lean path: about a cent a film second beside the engine (the writing, each place's picture, the room sound). */
export const LEAN_EXTRA = 0.01;
/** Today's engine on Kling 3 Omni pro: its list price, the film second film-length.ts counted from it, and the dearer record. */
const KLING3_LIST = 0.14;
const KLING3_TAKES_A_FILM_SECOND = 0.18;
export const TODAY_PER_FINISHED_MINUTE = 20;
/** …seconds of take paid for a second of film, and what the rest of today's path costs a film second. */
export const TAKE_PER_FILM_SECOND = KLING3_TAKES_A_FILM_SECOND / KLING3_LIST;
export const TODAY_EXTRA = TODAY_PER_FINISHED_MINUTE / 60 - KLING3_TAKES_A_FILM_SECOND;
/** Veo 3.1 with sound: $0.40 a second is fal's list price AS REMEMBERED (never read off its page), and its fallback is
 *  Replicate's google/veo-3, which listed $0.75 a second with sound. Unverified — so the higher one. */
export const VEO_LIST_REMEMBERED = 0.4;
export const VEO_LIST_HIGHER = 0.75;
/** A told story: its motion (whole seconds of Seedance 1 Pro Fast at 1080p), its pictures, and the rest. */
const STORY_MOTION_LIST = 0.0486;
const STORY_MOTION_FILM = 0.051;
const STORY_PICTURES = 0.026;
const STORY_REST = 0.005;

const r4 = (n: number): number => Math.round(n * 10000) / 10000;
const lean = (list: number): number => r4(list + LEAN_EXTRA);
const today = (list: number): number => r4(list * TAKE_PER_FILM_SECOND + TODAY_EXTRA);

/** THE TABLE — every engine a film can be made on today. */
export const FILM_ENGINE_COSTS: Readonly<Record<PriceEngineKey, EngineCost>> = {
  kling4: { key: "kling4", name: "Kling 4", telling: "acted", list: 0.235, film: lean(0.235), source: "fal's Kling 4 page, 1080p, read 2026-12-06 (lean-scenes.ts → LEAN_PER_SECOND); + a cent (film-length.ts, 2026-12-09)", verified: true },
  kling4flash: { key: "kling4flash", name: "Kling 4 Flash", telling: "acted", list: 0.094, film: lean(0.094), source: "fal's Kling 4 Flash page, 720p, read 2026-12-06 (lean-scenes.ts → LEAN_ENGINES); + a cent", verified: true },
  kling3: { key: "kling3", name: "Kling 3", telling: "acted", list: KLING3_LIST, film: today(KLING3_LIST), source: "fal's Kling 3 Omni pro page, read 2026-11-18 (film-dialogue.server.ts); a film second from HANDOFF/LAUNCH-PLAN.md's $17–20 a finished minute — the higher of two records", verified: true },
  veo: { key: "veo", name: "Veo 3", telling: "acted", list: VEO_LIST_HIGHER, film: today(VEO_LIST_HIGHER), source: "NOT read off any page: fal's $0.40 as remembered, Replicate's google/veo-3 $0.75 — the higher is used", verified: false },
  seedance15: { key: "seedance15", name: "Seedance 1.5 Pro", telling: "acted", list: 0.052, film: today(0.052), source: "fal's page, 720p, read 2026-11-30 (fal-video-body.ts → TRIAL_DIALOGUE_ENGINES); the rest of today's path as on Kling 3", verified: true },
  pixverse6: { key: "pixverse6", name: "PixVerse v6", telling: "acted", list: 0.06, film: today(0.06), source: "fal's page, 720p with sound, read 2026-11-30 (fal-video-body.ts); the rest of today's path as on Kling 3", verified: true },
  wan26f: { key: "wan26f", name: "Wan 2.6 Flash", telling: "acted", list: 0.05, film: today(0.05), source: "fal's page, 720p, read 2026-11-30 (fal-video-body.ts); the rest of today's path as on Kling 3", verified: true },
  storymotion: { key: "storymotion", name: "Seedance 1 Pro Fast", telling: "narrated", list: STORY_MOTION_LIST, film: r4(STORY_MOTION_FILM + STORY_PICTURES + STORY_REST), source: "fal's price page, read 2026-11-23, at 1080p (story-motion.ts → MOTION_USD_PER_SECOND); pictures and voice from film-length.ts's note", verified: true },
  stills: { key: "stills", name: "Still pictures", telling: "still", list: 0, film: r4(STORY_PICTURES + STORY_REST), source: "film-length.ts's note (2026-11-25): a 2K picture a scene with its looks, the voice, the listen, the portraits, the music bed", verified: true },
};
export const PRICE_ENGINE_KEYS = Object.keys(FILM_ENGINE_COSTS) as PriceEngineKey[];

/** A key of the table, or "" when it is none of ours. */
export const priceEngineOf = (raw: unknown): PriceEngineKey | "" =>
  typeof raw === "string" && Object.prototype.hasOwnProperty.call(FILM_ENGINE_COSTS, raw) ? (raw as PriceEngineKey) : "";

/** THE PRICE OF A COST: tokens a second that leave PROFIT_SHARE at the annual token — rounded UP to the next half token. */
export function tokensPerSecondFor(costPerSecond: number): number {
  const c = Number(costPerSecond);
  if (!(c > 0)) return 0;
  return Math.ceil((c / (1 - PROFIT_SHARE) / TOKEN_VALUE_ANNUAL) * 2 - 1e-9) / 2;
}
/** What a second of film on this engine is sold for, in tokens. */
export const engineRate = (key: PriceEngineKey): number => tokensPerSecondFor(FILM_ENGINE_COSTS[key].film);

/** The engine each telling is made on when nobody picks one. */
export const DEFAULT_PRICE_ENGINE: Readonly<Record<EngineTelling, PriceEngineKey>> = { acted: "kling4", narrated: "storymotion", still: "stills" };

/** Is this engine offered to this account? One whose cost is not verified: operators only. */
export const engineOfferedTo = (key: unknown, admin: boolean): boolean => {
  const k = priceEngineOf(key);
  return !!k && (FILM_ENGINE_COSTS[k].verified || admin);
};

/** THE ENGINE A FILM'S JOB IS PRICED ON — from the fields the job carries (web.film.tsx's action builds them from picks it
 *  has already checked; the page calls this with the same fields, so the quote is the charge):
 *   a told story — its pictures' engine (moving, or still); an acted film — the engine
 *   on trial (`filmTrialEngine`), else the one picked in the Engine step (`filmEngine`), else Veo when the camera is
 *   Veo, else Kling 4. */
export function priceEngineOfJob(o: { narrated: boolean; still?: boolean; filmEngine?: unknown; dialogueEngine?: unknown; filmTrialEngine?: unknown }): PriceEngineKey {
  if (o.narrated) return o.still ? "stills" : "storymotion";
  const acted = (raw: unknown): PriceEngineKey | "" => { const k = priceEngineOf(raw); return k && FILM_ENGINE_COSTS[k].telling === "acted" ? k : ""; };
  // (an engine on trial is what today's path films on whatever else is said: film-dialogue.server.ts → trialKey)
  return acted(o.filmTrialEngine) || acted(o.filmEngine) || (o.dialogueEngine === "veo" ? "veo" : DEFAULT_PRICE_ENGINE.acted);
}

/** THE ENGINE A FINISHED FILM WAS REALLY MADE ON, read off its piece's record ("" — it does not say):
 *   a lean film says so (`lean.engine`); today's engine writes `engine`: "kling3", "veo" or "trial:<key>";
 *   a told story is "storymotion" when at least one of its scenes moved, else "stills". */
export function ranEngineOf(meta: unknown): PriceEngineKey | "" {
  const m = (meta && typeof meta === "object" ? meta : {}) as Record<string, unknown>;
  const leanRec = (m.lean && typeof m.lean === "object" ? m.lean : null) as Record<string, unknown> | null;
  if (leanRec) return priceEngineOf(leanRec.engine);
  if (m.kind === "testmovie") {
    const e = typeof m.engine === "string" ? m.engine : "";
    return priceEngineOf(e.startsWith("trial:") ? e.slice(6) : e);
  }
  if (m.kind === "narrated" || m.kind === "story") {
    const motion = (m.motion && typeof m.motion === "object" ? m.motion : null) as Record<string, unknown> | null;
    return motion && Number(motion.scenes) > 0 ? "storymotion" : "stills";
  }
  return "";
}

/** WHAT GOES BACK when a film was made on another engine than it was quoted on: the film's own seconds at the engine that
 *  ran, against what was charged — only ever DOWN. Made on a dearer engine (a lean film that fell back to today's engine):
 *  nothing more is charged, the quote stands. `tokens` is the caller's rounding (film-length.ts → tokensFor's). */
export function engineRefundOwed(o: { charged: number; seconds: number; quoted: unknown; ran: unknown }, tokens: (rate: number, seconds: number) => number): number {
  const quoted = priceEngineOf(o.quoted), ran = priceEngineOf(o.ran);
  const charged = Math.max(0, Math.floor(Number(o.charged) || 0));
  if (!quoted || !ran || quoted === ran || !(charged > 0) || !(Number(o.seconds) > 0)) return 0;
  if (engineRate(ran) >= engineRate(quoted)) return 0;
  return Math.max(0, charged - Math.min(charged, tokens(engineRate(ran), Number(o.seconds))));
}
