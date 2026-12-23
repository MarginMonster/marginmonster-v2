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

export type PriceEngineKey = "kling4" | "kling4flash" | "kling4720" | "seedance25" | "seedance25720" | "wan30" | "wan30720" | "kling3" | "veo" | "seedance15" | "pixverse6" | "wan26f" | "storymotion" | "stills";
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
/** WAN: each actor drawn once in the film's clothes, four cents a head — three of them over the shortest film, eight seconds. */
export const WAN_DRESS = 0.015;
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
/** …and its ACTION LINES (2026-12-14): one text call a story (ref-engines.ts → sceneActionsPrompt, claude-sonnet-4-6 at
 *  $3 / $15 a million tokens in / out AS REMEMBERED, not read off a page). Reckoned: about 450 tokens of rules + 300 a
 *  scene in, 90 a scene out — a three-scene, 29-second story about $0.008, a twelve-scene one about $0.026. A second
 *  of story: $0.0003 at most; carried here at $0.0005. Today's engine keeps its 3.5 tokens a second (34.5% kept). */
export const STORY_ACTIONS = 0.0005;

const r4 = (n: number): number => Math.round(n * 10000) / 10000;
const lean = (list: number): number => r4(list + LEAN_EXTRA);
const today = (list: number): number => r4(list * TAKE_PER_FILM_SECOND + TODAY_EXTRA);

/** THE TABLE — every engine a film can be made on today. */
export const FILM_ENGINE_COSTS: Readonly<Record<PriceEngineKey, EngineCost>> = {
  kling4: { key: "kling4", name: "Kling 4", telling: "acted", list: 0.235, film: lean(0.235), source: "fal's Kling 4 page, 1080p, read 2026-12-06 (lean-scenes.ts → LEAN_PER_SECOND); + a cent (film-length.ts, 2026-12-09)", verified: true },
  kling4flash: { key: "kling4flash", name: "Kling 4 Flash", telling: "acted", list: 0.094, film: lean(0.094), source: "fal's Kling 4 Flash page, 720p, read 2026-12-06 (lean-scenes.ts → LEAN_ENGINES); + a cent", verified: true },
  kling4720: { key: "kling4720", name: "Kling 4 · 720p", telling: "acted", list: 0.157, film: lean(0.157), source: "fal's Kling 4 reference-to-video, 720p (REF_ENGINES.kling4, read 2026-12-14); + a cent", verified: true },
  seedance25: { key: "seedance25", name: "Seedance 2.5", telling: "acted", list: 1.164, film: lean(1.164), source: "fal's Seedance 2.5 reference-to-video, 1080p, read 2026-12-20 (no video references); + a cent", verified: true },
  seedance25720: { key: "seedance25720", name: "Seedance 2.5 · 720p", telling: "acted", list: 0.473, film: lean(0.473), source: "fal's Seedance 2.5 reference-to-video, 720p, read 2026-12-20 (no video references); + a cent", verified: true },
  wan30: { key: "wan30", name: "Wan 3.0", telling: "acted", list: 0.2, film: lean(0.2) + WAN_DRESS, source: "fal's Wan 3.0 reference-to-video, 1080p, read 2026-12-22; + a cent, + the cast drawn in the film's clothes", verified: true },
  wan30720: { key: "wan30720", name: "Wan 3.0 · 720p", telling: "acted", list: 0.1, film: lean(0.1) + WAN_DRESS, source: "fal's Wan 3.0 reference-to-video, 720p, read 2026-12-22 and billed that day ($1.00 for ten seconds); + a cent", verified: true },
  kling3: { key: "kling3", name: "Kling 3", telling: "acted", list: KLING3_LIST, film: today(KLING3_LIST), source: "fal's Kling 3 Omni pro page, read 2026-11-18 (film-dialogue.server.ts); a film second from HANDOFF/LAUNCH-PLAN.md's $17–20 a finished minute — the higher of two records", verified: true },
  veo: { key: "veo", name: "Veo 3", telling: "acted", list: VEO_LIST_HIGHER, film: today(VEO_LIST_HIGHER), source: "NOT read off any page: fal's $0.40 as remembered, Replicate's google/veo-3 $0.75 — the higher is used", verified: false },
  seedance15: { key: "seedance15", name: "Seedance 1.5 Pro", telling: "acted", list: 0.052, film: today(0.052), source: "fal's page, 720p, read 2026-11-30 (fal-video-body.ts → TRIAL_DIALOGUE_ENGINES); the rest of today's path as on Kling 3", verified: true },
  pixverse6: { key: "pixverse6", name: "PixVerse v6", telling: "acted", list: 0.06, film: today(0.06), source: "fal's page, 720p with sound, read 2026-11-30 (fal-video-body.ts); the rest of today's path as on Kling 3", verified: true },
  wan26f: { key: "wan26f", name: "Wan 2.6 Flash", telling: "acted", list: 0.05, film: today(0.05), source: "fal's page, 720p, read 2026-11-30 (fal-video-body.ts); the rest of today's path as on Kling 3", verified: true },
  storymotion: { key: "storymotion", name: "Seedance 1 Pro Fast", telling: "narrated", list: STORY_MOTION_LIST, film: r4(STORY_MOTION_FILM + STORY_PICTURES + STORY_REST + STORY_ACTIONS), source: "fal's price page, read 2026-11-23, at 1080p (story-motion.ts → MOTION_USD_PER_SECOND); pictures and voice from film-length.ts's note", verified: true },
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

/** TAKEN OFF (the owner, 2026-12-14: "remove veo."): offered to nobody, an operator included. Its line of the table and
 *  its path stay — a film already queued on it is still made and still priced. (Seedance 1.5 Pro is here for another
 *  reason: its provider removed it — REMOVED_ENGINE_RUNS_ON, below.) */
export const RETIRED_ENGINES: readonly PriceEngineKey[] = ["veo", "seedance15"];
/** GONE AT THE PROVIDER (fal removed Seedance 1.5 Pro on 2026-11-11 — fal-video-body.ts → REMOVED_ENDPOINTS): a job that
 *  still names one — stored before, or posted by hand — is made on the engine named here (film-dialogue.server.ts: a key
 *  that is no trial engine is today's Kling 3), so that is the engine it is priced on. Its own line of the table stays for
 *  the films already made on it. */
export const REMOVED_ENGINE_RUNS_ON: Readonly<Partial<Record<PriceEngineKey, PriceEngineKey>>> = { seedance15: "kling3" };
/** Its cost is known, but no whole film on it has been watched yet: operators only until one has. (WAN stood here for a day: the third
 *  whole film on it held its clothes, its night and every line, and the owner said "Looks good to me" — everyone's since 2026-12-22.) */
export const TRIAL_ENGINES: readonly PriceEngineKey[] = [];
/** Is this engine offered to this account? One whose cost is not verified: operators only. One taken off: nobody. */
export const engineOfferedTo = (key: unknown, admin: boolean): boolean => {
  const k = priceEngineOf(key);
  return !!k && !RETIRED_ENGINES.includes(k) && ((FILM_ENGINE_COSTS[k].verified && !TRIAL_ENGINES.includes(k)) || admin);
};

/** THE ENGINE A FILM'S JOB IS PRICED ON — from the fields the job carries (web.film.tsx's action builds them from picks it
 *  has already checked; the page calls this with the same fields, so the quote is the charge):
 *   a told story — its pictures' engine (moving, or still); an acted film — the engine
 *   on trial (`filmTrialEngine`), else the one picked in the Engine step (`filmEngine`), else Veo when the camera is
 *   Veo, else Kling 4. */
export function priceEngineOfJob(o: { narrated: boolean; still?: boolean; filmEngine?: unknown; dialogueEngine?: unknown; filmTrialEngine?: unknown; /** a told story moved on a reference engine (storyEngineOf) */ filmStoryEngine?: unknown }): PriceEngineKey | StoryEngineId {
  if (o.narrated) return o.still ? "stills" : storyEngineOf(o.filmStoryEngine)?.id || "storymotion";
  const acted = (raw: unknown): PriceEngineKey | "" => { const k = priceEngineOf(raw); return k && FILM_ENGINE_COSTS[k].telling === "acted" ? REMOVED_ENGINE_RUNS_ON[k] || k : ""; };
  // (an engine on trial is what today's path films on whatever else is said: film-dialogue.server.ts → trialKey)
  return acted(o.filmTrialEngine) || acted(o.filmEngine) || (o.dialogueEngine === "veo" ? "veo" : DEFAULT_PRICE_ENGINE.acted);
}

/** THE ENGINE A FINISHED FILM WAS REALLY MADE ON, read off its piece's record ("" — it does not say):
 *   a lean film says so (`lean.engine`); today's engine writes `engine`: "kling3", "veo" or "trial:<key>";
 *   a told story is "storymotion" when at least one of its scenes moved, else "stills". */
export function ranEngineOf(meta: unknown): PriceEngineKey | StoryEngineId | "" {
  const m = (meta && typeof meta === "object" ? meta : {}) as Record<string, unknown>;
  const leanRec = (m.lean && typeof m.lean === "object" ? m.lean : null) as Record<string, unknown> | null;
  if (leanRec) return priceEngineOf(leanRec.engine);
  if (m.kind === "testmovie") {
    const e = typeof m.engine === "string" ? m.engine : "";
    return priceEngineOf(e.startsWith("trial:") ? e.slice(6) : e);
  }
  if (m.kind === "narrated" || m.kind === "story") {
    const motion = (m.motion && typeof m.motion === "object" ? m.motion : null) as Record<string, unknown> | null;
    // (…moved on a reference engine: its record names it — "story:seedance25@720p")
    return motion && Number(motion.scenes) > 0 ? storyEngineOf(motion.engine)?.id || "storymotion" : "stills";
  }
  return "";
}

/** The seconds a finished piece really runs, when its record says so (a told story's `ranSeconds`); 0 — it does not. */
export const ranSecondsOf = (meta: unknown): number => {
  const n = Number(meta && typeof meta === "object" ? (meta as Record<string, unknown>).ranSeconds : 0);
  return Number.isFinite(n) && n > 0 ? n : 0;
};
/** WHAT GOES BACK when a film was made on another engine than it was quoted on: the film's own seconds at the engine that
 *  ran, against what was charged — only ever DOWN. Made on a dearer engine (a lean film that fell back to today's engine):
 *  nothing more is charged, the quote stands. `tokens` is the caller's rounding (film-length.ts → tokensFor's). */
/*  …AND WHEN IT CAME OUT SHORTER THAN IT WAS QUOTED (2026-12-14): a told story is quoted by the length its slider says
 *  (its scenes at the usual pace) and runs as long as its narration does — "The Bed That Waits" was quoted at 29 seconds
 *  and ran 24.4. `delivered` = the seconds the finished piece really runs, when its record says (ranSecondsOf): the film
 *  is then worth those seconds — at the rate of the engine that ran, never above the quote's — and the rest goes back.
 *  A film that ran LONGER than its quote: nothing more is charged. */
/*  …AND WHEN ONLY SOME OF IT MOVED (2026-12-14): a story made on a reference engine whose third scene stayed a picture
 *  was charged the engine's rate for all of its seconds. `moved` = the seconds of the scenes that got a clip (the piece's
 *  record: motion.movedSeconds → movedSecondsOnRecord): those are worth the engine's rate, the rest the rate of a story told
 *  over still pictures. Only for a story engine (operators today); a story with no clip at all already settles as stills. */
export const movedSecondsOnRecord = (meta: unknown): number => {
  const mo = meta && typeof meta === "object" ? (meta as Record<string, unknown>).motion : null;
  const n = Number(mo && typeof mo === "object" ? (mo as Record<string, unknown>).movedSeconds : 0);
  return Number.isFinite(n) && n > 0 ? n : 0;
};
export function engineRefundOwed(o: { charged: number; seconds: number; quoted: unknown; ran: unknown; delivered?: number; moved?: number }, tokens: (rate: number, seconds: number) => number): number {
  const quoted = anyEngineOf(o.quoted), ran = anyEngineOf(o.ran);
  const charged = Math.max(0, Math.floor(Number(o.charged) || 0));
  const seconds = Number(o.seconds);
  if (!quoted || !ran || !(charged > 0) || !(seconds > 0)) return 0;
  const got = Math.round(Number(o.delivered));
  const ranFor = got > 0 && got < seconds ? got : seconds;
  const cheaper = anyEngineRate(ran) < anyEngineRate(quoted);
  const rate = cheaper ? anyEngineRate(ran) : anyEngineRate(quoted);
  const mv = Math.round(Number(o.moved));
  const part = storyEngineOf(o.ran) && mv > 0 && mv < ranFor ? mv : 0;
  if (!cheaper && ranFor === seconds && !part) return 0;
  const still = Math.min(rate, engineRate("stills"));
  const byRate = part ? tokens((rate * part + still * (ranFor - part)) / ranFor, ranFor) : tokens(rate, ranFor);
  // (…never worth less than a told story's FLOOR — toldFloor, below: its seconds' cost and what one story costs whatever
  //  its length, ÷ 0.70. A story quoted at 29 s that ran 20 was being refunded down to under 30%.)
  const by = cheaper ? ran : quoted;
  const told = toldEngine(quoted) && toldEngine(ran); // (a told story, quoted and made as one)
  const floor = !told ? 0 : part ? toldFloorOf(anyEngineCost(by) * part + anyEngineCost("stills") * (ranFor - part)) : toldFloor(by, ranFor);
  const worth = Math.max(byRate, floor > 0 ? tokens(1, floor) : 0);
  return Math.max(0, charged - Math.min(charged, worth));
}

/* A TOLD STORY'S FLOOR (2026-12-14). Every rate above is a cost a SECOND; a told story also has a cost that does not grow
 * with its length: ONE place design sheet, drawn for every story whose maker picked a place (story-picture.ts →
 * mainPlaceOf; one 2K picture on nano-banana-pro, $0.15 — film-length.ts's own figure for a 2K picture). On a long story
 * the half-token rounding of its rate covers it; on a short one it does not: 20 seconds on today's engine is $1.80 of
 * cost against 70 tokens ($2.52 — 28.6% kept). The owner's rule is 30% on everything, so a told story is never sold — or
 * settled — for less than (its seconds' cost + STORY_FIXED) ÷ 0.70 ÷ the annual token. A FLOOR, not a surcharge: a story
 * whose rate already covers it pays exactly what it did. Told stories only; an acted film has no such sheet here.
 * (Charged to every told story, picked place or not: the quote does not know the place, and the figure is cents.) */
export const STORY_FIXED = 0.15;
/** What a film second on any engine COSTS us (0 — not an engine). */
export const anyEngineCost = (raw: unknown): number => {
  const k = priceEngineOf(raw);
  if (k) return FILM_ENGINE_COSTS[k].film;
  const s = storyEngineOf(raw);
  return s ? refEngineCost(s.key, "narrated", s.resolution) : 0;
};
/** Is this an engine a TOLD story is priced by (its moving pictures, its stills, a story engine)? */
export const toldEngine = (raw: unknown): boolean => { const k = priceEngineOf(raw); return k ? FILM_ENGINE_COSTS[k].telling !== "acted" : !!storyEngineOf(raw); };
/** The floor for so many dollars of per-second cost, in tokens (not rounded: the caller rounds as it rounds a price). */
export const toldFloorOf = (secondsCost: number, told = true): number => (told && secondsCost > 0 ? (secondsCost + STORY_FIXED) / (1 - PROFIT_SHARE) / TOKEN_VALUE_ANNUAL : 0);
/** …for a told story of so many seconds on this engine (0 — not a told engine, or no seconds). */
export const toldFloor = (engine: unknown, seconds: number): number => toldFloorOf(anyEngineCost(engine) * Math.max(0, Number(seconds) || 0), toldEngine(engine));

/* ---- THE REFERENCE ENGINES (2026-12-14) ---------------------------------------------------------------------------------
 * The owner: "get custom creatures and avatars on there. all systems available. we need the main 3-4 ai providers that can
 * do things like this applicable to all systems also" — and: "seedance being popular needs to be there, they do well with
 * story telling it seems". These are the engines that can HOLD A CAST FROM REFERENCE PICTURES, with sound: what each can do
 * (its flags), what a second costs by resolution, and where that was read. Every maker reads THIS list and offers only the
 * engines that can do its job (refEnginesFor); the price is the same 30% function as every film's (refEngineRate).
 *
 * WHICH ARE OFFERED — the owner, 2026-12-14: "no wan only seedance high qualities + veo", and then: "remove veo." So: Kling 4
 * (the engine films are made on today) and Seedance 2.5 at 720p and 1080p. Every other row — Veo, Wan, the cheaper Seedance
 * tiers, Kling 4 Flash, the 480p sizes — is RECORDED and not offered: the bench may still run one for comparison.
 *
 * Read off fal's own model pages on 2026-12-14 (REF_READ). `offered: false` rows were read too and are kept for the
 * record: they are not offered to any maker. `realFace` — may a reference picture show a real person's face (a custom
 * avatar of the member themself)? No page says; third-party guides say Seedance refuses one. "unknown" until the bench
 * (routes/web.lab.engines.tsx) has settled it with a real portrait — and an engine that is not "yes" is never offered for a
 * real person's avatar outside the bench. */
export const REF_READ = "2026-12-14";
export type RefResolution = "480p" | "720p" | "768p" | "1080p" | "4k";
export type RefEngineKey =
  | "kling4" | "kling4flash" | "seedance25flash" | "seedance20mini" | "wan30" | "veo31ref"
  | "seedance25" | "seedance20fast" | "happywan" | "wan30prime" | "omniflash12" | "pixversec1" | "minimaxh3";
export type RefEngine = {
  key: RefEngineKey;
  name: string;
  /** the fal endpoint */
  endpoint: string;
  /** offered to makers (and the bench's first list); false: read, recorded, not offered */
  offered: boolean;
  /** $ a second of output WITH sound and no video input, by resolution */
  prices: Partial<Record<RefResolution, number>>;
  /** $ a second WITHOUT sound, where the engine charges less for it (a told story's scene: only the storyteller speaks) */
  silent?: Partial<Record<RefResolution, number>>;
  /** the resolution a maker asks for when it names none */
  resolution: RefResolution;
  /** the resolutions offered to makers (its own, when it names none): the rest are priced and recorded only */
  sold?: readonly RefResolution[];
  source: string;
  /** every price above was read off the provider's page (or is plain arithmetic on a figure that was) */
  verified: boolean;
  caps: {
    /** reference pictures one call takes */
    refImages: number;
    /** a start picture pinned as the FIRST FRAME (else a start still is only one more reference) */
    startFrame: boolean;
    /** voices that can be bound to a character */
    boundVoices: number;
    /** makes its own sound and speech */
    audio: boolean;
    minSeconds: number;
    maxSeconds: number;
    /** per-shot prompts in one call */
    multiShot: boolean;
    aspects: readonly string[];
    realFace: "unknown" | "yes" | "no";
  };
  /** where its realFace answer came from, when it is not "unknown" */
  realFaceSource?: string;
  /** the price line of the table this engine already has (an acted film's), when it has one */
  priceKey?: PriceEngineKey;
  note?: string;
};
const ASPECTS_6 = ["16:9", "9:16", "1:1", "4:3", "3:4", "21:9"] as const;
const ASPECTS_5 = ["16:9", "9:16", "1:1", "4:3", "3:4"] as const;
/** A token-priced engine's $ a second: (height × width × 24 fps ÷ 1024) tokens a second at $ per thousand tokens. */
export const tokenPricedSecond = (width: number, height: number, usdPerThousand: number): number => r4(((width * height * 24) / 1024 / 1000) * usdPerThousand);

export const REF_ENGINES: Readonly<Record<RefEngineKey, RefEngine>> = {
  kling4: {
    key: "kling4", name: "Kling 4", endpoint: "kling/v4/reference-to-video", offered: true, priceKey: "kling4",
    prices: { "720p": 0.157, "1080p": 0.235, "4k": 0.549 }, resolution: "1080p", sold: ["720p", "1080p"], verified: true,
    source: "fal.ai/models/kling/v4/reference-to-video",
    caps: { refImages: 10, startFrame: true, boundVoices: 3, audio: true, minSeconds: 3, maxSeconds: 30, multiShot: true, aspects: ASPECTS_6, realFace: "yes" },
    realFaceSource: "bench take 2026-12-14, one take",
    note: "7 elements (3 with a voice) beside the 10 pictures; the only one with bound voices and per-shot prompts",
  },
  kling4flash: {
    key: "kling4flash", name: "Kling 4 Flash", endpoint: "kling/v4/flash/reference-to-video", offered: false, priceKey: "kling4flash",
    prices: { "720p": 0.094 }, resolution: "720p", verified: true,
    source: "fal.ai/models/kling/v4/flash/reference-to-video",
    caps: { refImages: 10, startFrame: true, boundVoices: 0, audio: true, minSeconds: 3, maxSeconds: 20, multiShot: false, aspects: ASPECTS_6, realFace: "unknown" },
  },
  seedance25flash: {
    key: "seedance25flash", name: "Seedance 2.5 Flash", endpoint: "bytedance/seedance-2.5/flash/reference-to-video", offered: false,
    prices: { "480p": 0.1345, "720p": 0.3024 }, resolution: "720p", verified: true,
    source: "fal.ai/models/bytedance/seedance-2.5/flash/reference-to-video",
    caps: { refImages: 10, startFrame: false, boundVoices: 0, audio: true, minSeconds: 4, maxSeconds: 30, multiShot: false, aspects: ASPECTS_6, realFace: "unknown" },
    note: "third-party guides: the Seedance 2.x series refuses reference pictures with a real human face — not on fal's page",
  },
  seedance20mini: {
    key: "seedance20mini", name: "Seedance 2.0 Mini", endpoint: "bytedance/seedance-2.0/mini/reference-to-video", offered: false,
    prices: { "480p": tokenPricedSecond(854, 480, 0.007), "720p": tokenPricedSecond(1280, 720, 0.007) }, resolution: "720p", verified: true,
    source: "fal.ai/models/bytedance/seedance-2.0/mini/reference-to-video ($0.007 per 1,000 video tokens; the per-second figure is arithmetic on it)",
    caps: { refImages: 9, startFrame: false, boundVoices: 0, audio: true, minSeconds: 4, maxSeconds: 15, multiShot: false, aspects: ASPECTS_6, realFace: "unknown" },
    note: "Seedance's cheap tier; the same real-face reports as 2.5",
  },
  wan30: {
    key: "wan30", name: "Wan 3.0", endpoint: "alibaba/wan-3.0/reference-to-video", offered: false,
    prices: { "480p": 0.05, "720p": 0.1, "1080p": 0.2 }, resolution: "1080p", verified: true,
    source: "fal.ai/models/alibaba/wan-3.0/reference-to-video",
    caps: { refImages: 10, startFrame: false, boundVoices: 0, audio: true, minSeconds: 2, maxSeconds: 30, multiShot: false, aspects: ASPECTS_5, realFace: "unknown" },
  },
  veo31ref: {
    key: "veo31ref", name: "Veo 3.1", endpoint: "fal-ai/veo3.1/reference-to-video", offered: false,
    prices: { "720p": 0.4, "1080p": 0.4, "4k": 0.6 }, silent: { "720p": 0.2, "1080p": 0.2, "4k": 0.4 }, resolution: "1080p", verified: true,
    source: "fal.ai/models/fal-ai/veo3.1/reference-to-video (with audio; half without)",
    // (the page gives no count for its reference pictures and no length but "8s": three and eight are what it shows)
    caps: { refImages: 3, startFrame: false, boundVoices: 0, audio: true, minSeconds: 8, maxSeconds: 8, multiShot: false, aspects: ["16:9", "9:16"], realFace: "unknown" },
    note: "eight seconds, two shapes — a premium beat, not a scene",
  },
  seedance25: {
    key: "seedance25", name: "Seedance 2.5", endpoint: "bytedance/seedance-2.5/reference-to-video", offered: true,
    prices: { "480p": 0.2205, "720p": 0.473, "1080p": 1.164, "4k": 1.84 }, resolution: "720p", sold: ["720p", "1080p"], verified: true,
    source: "fal.ai/models/bytedance/seedance-2.5/reference-to-video",
    caps: { refImages: 30, startFrame: false, boundVoices: 0, audio: true, minSeconds: 4, maxSeconds: 30, multiShot: false, aspects: ASPECTS_6, realFace: "yes" },
    realFaceSource: "bench take 2026-12-14, one take (720p)",
    note: "the owner's pick with Veo (2026-12-14); five times Kling 4 at 1080p. Third-party guides: the Seedance 2.x series refuses reference pictures with a real human face — the bench's one take of the owner's own avatar was made",
  },
  seedance20fast: {
    key: "seedance20fast", name: "Seedance 2.0 Fast", endpoint: "bytedance/seedance-2.0/fast/reference-to-video", offered: false,
    prices: { "720p": 0.2419 }, resolution: "720p", verified: true,
    source: "fal.ai/models/bytedance/seedance-2.0/fast/reference-to-video",
    caps: { refImages: 9, startFrame: false, boundVoices: 0, audio: true, minSeconds: 4, maxSeconds: 15, multiShot: false, aspects: ASPECTS_6, realFace: "unknown" },
  },
  happywan: {
    key: "happywan", name: "Happy Wan", endpoint: "alibaba/happy-wan/reference-to-video", offered: false,
    prices: { "480p": 0.05, "720p": 0.1, "1080p": 0.2 }, resolution: "1080p", verified: true,
    source: "fal.ai/models/alibaba/happy-wan/reference-to-video (list price; half price until 2027-01-14 is not counted)",
    caps: { refImages: 50, startFrame: false, boundVoices: 0, audio: true, minSeconds: 2, maxSeconds: 45, multiShot: false, aspects: ASPECTS_6, realFace: "unknown" },
  },
  wan30prime: {
    key: "wan30prime", name: "Wan 3.0 Prime", endpoint: "alibaba/wan-3.0-prime/reference-to-video", offered: false,
    prices: { "480p": 0.068, "720p": 0.14, "1080p": 0.28 }, resolution: "1080p", verified: true,
    source: "fal.ai/models/alibaba/wan-3.0-prime/reference-to-video",
    caps: { refImages: 10, startFrame: false, boundVoices: 0, audio: true, minSeconds: 2, maxSeconds: 30, multiShot: false, aspects: ASPECTS_5, realFace: "unknown" },
  },
  omniflash12: {
    key: "omniflash12", name: "Gemini Omni Flash 1.2", endpoint: "google/gemini-omni-flash/v1.2/reference-to-video", offered: false,
    prices: { "720p": 0.0819, "1080p": 0.1229, "4k": 0.2457 }, resolution: "1080p", verified: false,
    source: "fal.ai/models/google/gemini-omni-flash/v1.2/reference-to-video — PLUS input and text tokens the page does not price",
    caps: { refImages: 10, startFrame: false, boundVoices: 0, audio: true, minSeconds: 3, maxSeconds: 15, multiShot: false, aspects: ["16:9", "9:16"], realFace: "unknown" },
  },
  pixversec1: {
    key: "pixversec1", name: "PixVerse C1", endpoint: "fal-ai/pixverse/c1/reference-to-video", offered: false,
    prices: { "720p": 0.065, "1080p": 0.12 }, resolution: "1080p", verified: true,
    source: "fal.ai/models/fal-ai/pixverse/c1/reference-to-video (with audio)",
    // (the page states no cap on its named subjects: one is all that is counted on)
    caps: { refImages: 1, startFrame: false, boundVoices: 0, audio: true, minSeconds: 1, maxSeconds: 15, multiShot: false, aspects: ASPECTS_6, realFace: "unknown" },
  },
  minimaxh3: {
    key: "minimaxh3", name: "MiniMax H3", endpoint: "minimax/h3/reference-to-video", offered: false,
    prices: { "480p": 0.05, "768p": 0.06 }, resolution: "768p", verified: true,
    source: "fal.ai/models/minimax/h3/reference-to-video (its page does not say it makes speech)",
    caps: { refImages: 9, startFrame: false, boundVoices: 0, audio: false, minSeconds: 5, maxSeconds: 15, multiShot: false, aspects: ASPECTS_6, realFace: "unknown" },
  },
};
export const REF_ENGINE_KEYS = Object.keys(REF_ENGINES) as RefEngineKey[];
/** A key of the reference engines, or "". */
export const refEngineOf = (raw: unknown): RefEngineKey | "" =>
  typeof raw === "string" && Object.prototype.hasOwnProperty.call(REF_ENGINES, raw) ? (raw as RefEngineKey) : "";
/** The resolution an engine is asked for: the one named when it has a price for it, else its own. */
export const refResolution = (key: RefEngineKey, asked?: unknown): RefResolution => {
  const e = REF_ENGINES[key];
  return typeof asked === "string" && Object.prototype.hasOwnProperty.call(e.prices, asked) ? (asked as RefResolution) : e.resolution;
};
/** What a second of the engine's own output costs ($) at a resolution — with sound, or without where that is cheaper. */
export const refListPrice = (key: RefEngineKey, resolution?: unknown, audio = true): number => {
  const e = REF_ENGINES[key], r = refResolution(key, resolution);
  return (!audio && e.silent?.[r]) || e.prices[r] || 0;
};
/** The resolutions an engine is offered at. */
export const refSold = (key: RefEngineKey): readonly RefResolution[] => REF_ENGINES[key].sold || [REF_ENGINES[key].resolution];

/** WHAT A MAKER USES AN ENGINE FOR — and so what a FILM second on it costs beside the engine's own second:
 *   "acted"    a scene in one call (the lean path, a one-take maker): the engine's second, and about a cent;
 *   "narrated" a told story's scene moved from its still: asked for in whole seconds (the same share over the film second
 *              as today's motion), its 2K picture and looks, and the voice, the listen, the portraits and the music bed. */
export type RefUse = "acted" | "narrated";
const WHOLE_SECONDS = STORY_MOTION_FILM / STORY_MOTION_LIST;
/** A told film second on an engine whose own second lists at this — today's arithmetic for any image-to-video engine
 *  (told-candidates.ts reads it for the bench's estimates): whole seconds asked, the picture, the rest, the action lines. */
export const toldCostOfList = (list: number): number => (list > 0 ? r4(list * WHOLE_SECONDS + STORY_PICTURES + STORY_REST + STORY_ACTIONS) : 0);
/** An engine that makes ONE length (Veo: eight seconds) is paid that length for a scene told in less: priced as if every
 *  scene of the story were this short (a told scene is about 9.5 s; the quickest tellings are near seven). */
export const FIXED_LENGTH_SCENE = 7;
/** A clip shorter than its scene is slowed by at most this (story-motion.ts → MOTION_STRETCH_MAX, held equal by a test). */
export const STORY_STRETCH = 1.25;
export function refEngineCost(key: RefEngineKey, use: RefUse, resolution?: unknown): number {
  if (use === "narrated") {
    // (a told story's scene is asked for WITHOUT sound: only the storyteller speaks)
    const list = refListPrice(key, resolution, false);
    if (!(list > 0)) return 0;
    const c = REF_ENGINES[key].caps;
    const share = c.minSeconds === c.maxSeconds ? Math.max(WHOLE_SECONDS, c.maxSeconds / FIXED_LENGTH_SCENE) : WHOLE_SECONDS;
    return r4(list * share + STORY_PICTURES + STORY_REST + STORY_ACTIONS);
  }
  const list = refListPrice(key, resolution);
  return list > 0 ? r4(list + LEAN_EXTRA) : 0;
}
/** What a film second on it is SOLD for, in tokens: the same 30% function as every film's price. */
export const refEngineRate = (key: RefEngineKey, use: RefUse, resolution?: unknown): number => tokensPerSecondFor(refEngineCost(key, use, resolution));
/** Is this engine offered to this account — at this resolution, when one is named? Not offered, its cost not verified, or
 *  a size it is not sold at: operators only. */
export const refEngineOfferedTo = (key: unknown, admin: boolean, resolution?: unknown): boolean => {
  const k = refEngineOf(key);
  if (!k) return false;
  if (admin) return true;
  return REF_ENGINES[k].offered && REF_ENGINES[k].verified && (resolution === undefined || refSold(k).includes(refResolution(k, resolution)));
};

/** WHAT A MAKER NEEDS of an engine — every field optional; what is not named is not asked. */
export type RefNeed = {
  /** reference pictures in one call (a start still that is not pinned counts as one) */
  refs?: number;
  audio?: boolean;
  /** the longest single call the maker makes, in seconds */
  seconds?: number;
  /** the shortest */
  minSeconds?: number;
  aspect?: string;
  /** its start picture must be the first frame, not just a reference */
  startFrame?: boolean;
  boundVoices?: number;
  multiShot?: boolean;
  /** a reference shows a real person's face (a custom avatar of the member themself) */
  realFace?: boolean;
};
/** Why this engine cannot do the job ("" — it can). */
export function refEngineLacks(key: RefEngineKey, need: RefNeed): string {
  const c = REF_ENGINES[key].caps;
  if (need.refs !== undefined && need.refs > c.refImages) return `takes ${c.refImages} reference pictures, ${need.refs} asked`;
  if (need.audio && !c.audio) return "makes no sound";
  if (need.seconds !== undefined && need.seconds > c.maxSeconds) return `${c.maxSeconds} seconds at most`;
  if (need.minSeconds !== undefined && need.minSeconds < c.minSeconds) return `${c.minSeconds} seconds at least`;
  if (need.aspect && !c.aspects.includes(need.aspect)) return `no ${need.aspect}`;
  if (need.startFrame && !c.startFrame) return "cannot pin a first frame";
  if (need.boundVoices !== undefined && need.boundVoices > c.boundVoices) return `binds ${c.boundVoices} voices, ${need.boundVoices} asked`;
  if (need.multiShot && !c.multiShot) return "one prompt a call";
  if (need.realFace && c.realFace !== "yes") return c.realFace === "no" ? "refuses a real person's face" : "a real person's face is not settled on it";
  return "";
}
/** THE ENGINES A MAKER MAY OFFER this account for a job: offered to it, and able to do it — in the table's order. */
export const refEnginesFor = (need: RefNeed, admin: boolean): RefEngineKey[] =>
  REF_ENGINE_KEYS.filter((k) => REF_ENGINES[k].offered && refEngineOfferedTo(k, admin) && !refEngineLacks(k, need));
/** What each maker asks (the three that exist today). A one-take maker's and the lean path's are the other builder's to read. */
export const MAKER_NEEDS: Readonly<Record<"narrated" | "actedScene" | "oneTake" | "houseCamera", RefNeed>> = {
  // a told story's scene: its still and the cast's portraits as references, no speech on screen. (No length is asked here:
  // a clip shorter than its scene is slowed a little to fit — storyEngineFits says which stories an engine can tell.)
  narrated: { refs: 2 },
  // an acted scene in one call: the place picture first, the cast, their speech
  // (a pinned first frame is Kling's alone: on the others the place picture is one more reference — named, not required)
  actedScene: { refs: 3, audio: true, seconds: 15 },
  // a found-footage take: 8–12 s, one take, sound
  oneTake: { refs: 2, audio: true, seconds: 12, minSeconds: 8 },
  houseCamera: { refs: 2, audio: true, seconds: 30 },
};

/* ---- A TOLD STORY MOVED ON A REFERENCE ENGINE (2026-12-14) -----------------------------------------------------------
 * Today a told story's pictures move one at a time from the still alone (story-motion.ts: Seedance 1 Pro Fast), and what
 * fails is the MOTION: a face that drifts as it moves, an action the engine invents. A reference engine is handed the
 * scene's still to begin on, each cast member's portrait to hold, and the scene's own action. Which engine a story is
 * moved on is written on its job as ONE word — "story:<engine>@<resolution>" — and that word is what it is quoted by,
 * charged by, made on and recorded as.
 * EVERY TOLD STORY'S ENGINE IS KLING 4 (the owner, 2026-12-14, told that fal marks Seedance 1 Pro Fast deprecated: "just use
 * the other default Kling 4 with the toggle"): storyEngineFor answers Kling 4 for every account, Seedance 2.5 is the
 * premium pick, and "today" — Seedance 1 Pro Fast, from the still alone — is left for a story already queued without the
 * word and for STORY_ENGINE=today, the switch back that needs no deploy. */
export type StoryEngineId = `story:${string}`;
export type StoryEngine = { id: StoryEngineId; key: RefEngineKey; resolution: RefResolution };
/** The engines a told story can be moved on: Kling 4 — the default — first, then the premium pick. */
export const STORY_ENGINE_ORDER: readonly RefEngineKey[] = ["kling4", "seedance25"];
/** A story engine as an operator names it on the switch — "seedance25", "seedance25@1080p", or the whole word — or null:
 *  only an OFFERED engine that can do a told scene, at a resolution it is sold at. */
export function storyEnginePick(raw: unknown): StoryEngine | null {
  if (typeof raw !== "string") return null;
  const [name, res = ""] = raw.trim().replace(/^story:/, "").split("@");
  const key = refEngineOf(name);
  if (!key || !REF_ENGINES[key].offered || !REF_ENGINES[key].verified || refEngineLacks(key, MAKER_NEEDS.narrated)) return null;
  const resolution = res ? refResolution(key, res) : REF_ENGINES[key].resolution;
  if ((res && resolution !== res) || !refSold(key).includes(resolution)) return null;
  return { id: `story:${key}@${resolution}`, key, resolution };
}
/** …and as it is WRITTEN on a job and a record: the whole word, "story:<engine>@<resolution>", and nothing else — an acted
 *  engine's own name ("kling4") on a job is never read as a story engine. */
export const storyEngineOf = (raw: unknown): StoryEngine | null => {
  const e = typeof raw === "string" && raw.startsWith("story:") ? storyEnginePick(raw) : null;
  return e && e.id === raw ? e : null;
};
/** Every story engine there is, for the operator's switch. */
export const STORY_ENGINES: readonly StoryEngine[] = STORY_ENGINE_ORDER.flatMap((k) => refSold(k).map((r) => storyEnginePick(`${k}@${r}`))).filter((e): e is StoryEngine => !!e);
/** CAN THIS ENGINE TELL A STORY WHOSE SCENES RUN `per` SECONDS? Its longest clip, slowed as far as a clip may be, must
 *  cover a scene (an engine that makes eight seconds tells a story of up to ten a scene). A scene is never split in two clips: the second would begin from nothing the first ended on. */
export const storyEngineFits = (key: RefEngineKey, per: number): boolean => !(Number(per) > 0) || Number(per) <= REF_ENGINES[key].caps.maxSeconds * STORY_STRETCH + 1e-9;
/** THE ENGINE EVERY TOLD STORY MOVES ON WHEN NOBODY PICKS ONE: Kling 4, at the size it is sold at — or null, "as today"
 *  (Seedance 1 Pro Fast), when the server says STORY_ENGINE=today: the way back without a deploy. */
export const STORY_ENGINE_DEFAULT_KEY: RefEngineKey = "kling4";
export const storyEngineDefault = (env: Record<string, string | undefined> = {}): StoryEngine | null =>
  String(env.STORY_ENGINE ?? "").trim().toLowerCase() === "today" ? null : storyEnginePick(STORY_ENGINE_DEFAULT_KEY);
/** WHO MAY PICK another engine for their story (the toggle): STORY_ENGINE_TOGGLE — "on" every member, "off" nobody,
 *  anything else (unset included) operators only: a member's story is simply on the default until the owner has seen the
 *  control. */
export type StoryToggleMode = "admin" | "on" | "off";
export function storyEngineToggleMode(env: Record<string, string | undefined> = {}): StoryToggleMode {
  const v = String(env.STORY_ENGINE_TOGGLE ?? "").trim().toLowerCase();
  // (2026-12-21: unset = every member — the owner: "should be for everyone"; "admin" keeps it to operators)
  return v === "admin" ? "admin" : v === "off" ? "off" : "on";
}
export const storyEngineToggleOffered = (env: Record<string, string | undefined> = {}, admin = false): boolean => { const m = storyEngineToggleMode(env); return m === "on" || (m === "admin" && !!admin); };
/** THE SWITCH: the engine THIS story is moved on, or null — as today (Seedance 1 Pro Fast, from the still alone).
 *   · an account the toggle is offered to: the engine picked for the film;
 *   · an operator: also "today" for one film, and the server's own STORY_MOTION_ENGINE when the film names none;
 *   · everybody else, and anything that is not a pick: the default — Kling 4, or null under STORY_ENGINE=today.
 *  Only an engine that can tell a story at this pace; one that cannot gives way to the default. */
export function storyEngineFor(o: { picked?: unknown; admin: boolean; env?: Record<string, string | undefined>; per?: number }): StoryEngine | null {
  const env = o.env || {};
  const fits = (e: StoryEngine | null): StoryEngine | null => (e && storyEngineFits(e.key, Number(o.per) || 0) ? e : null);
  const pick = typeof o.picked === "string" ? o.picked.trim() : "";
  // (an operator's film that says "today" is moved as today whatever the server's own switches say)
  if (o.admin && pick === "today") return null;
  const chosen = storyEngineToggleOffered(env, o.admin) ? fits(storyEnginePick(pick)) : null;
  const own = o.admin ? fits(storyEnginePick(env.STORY_MOTION_ENGINE)) : null;
  return chosen || own || fits(storyEngineDefault(env));
}
/** THE TOGGLE'S TWO CHIPS (the owner, 2026-12-14: "Kling 4" the default | "Seedance 2.5 · premium" at 720p — Seedance 1080p
 *  stays for the bench and an operator's switch, never on the step). Shown only where the toggle is offered and a default
 *  engine is on (STORY_ENGINE=today: none). */
// (the owner, 2026-12-15: "Seedance needs to be the 1080 option… Needs the Kling 4 720 and Seedance 2.5 720 also": four)
export const STORY_TOGGLE_PICKS: readonly string[] = ["kling4@1080p", "kling4@720p", "seedance25@1080p", "seedance25@720p"];
export function storyToggleEngines(env: Record<string, string | undefined> = {}, admin = false): StoryEngine[] {
  if (!storyEngineToggleOffered(env, admin) || !storyEngineDefault(env)) return [];
  const list = STORY_TOGGLE_PICKS.map((p) => storyEnginePick(p)).filter((e): e is StoryEngine => !!e);
  return list.length > 1 ? list : [];
}
/** What a film second of a story moved on it is sold for, in tokens. */
export const storyEngineRate = (e: Pick<StoryEngine, "key" | "resolution">): number => refEngineRate(e.key, "narrated", e.resolution);
/** Any engine a film is priced by — a line of the first table, or a story engine — as its one word ("" — neither). */
export const anyEngineOf = (raw: unknown): PriceEngineKey | StoryEngineId | "" => priceEngineOf(raw) || storyEngineOf(raw)?.id || "";
/** …and what a film second on it is sold for (0 — not an engine). */
export const anyEngineRate = (raw: unknown): number => {
  const k = priceEngineOf(raw);
  if (k) return engineRate(k);
  const s = storyEngineOf(raw);
  return s ? storyEngineRate(s) : 0;
};
