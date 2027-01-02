/* HOW LONG A FILM IS — said in ONE place, for the page that asks and for the two engines that make it.
 *
 * The owner, 2026-11-25, of the Length step (five buttons, "≈ 10s · 2 shots" to "≈ 30s · 6 shots"): "The how long
 * can be adjusted to a sexy slider allowing up to 5 minutes with estimated final pricing for generations".
 *
 * A film's length is a number of SHOTS (an acted film: one spoken line on camera each) or of SCENES (a told
 * story: one picture and two or three spoken sentences each) — up to five minutes of either. Everything a page
 * shows about that number comes from here: how long it runs, what it will cost, how long it takes to make. Both
 * engines hold a film to the very same numbers (film-engine.server.ts → filmShots), so the page can never offer
 * a length that is not made.
 *
 * …and a film that long is not written in one breath: the second half of this file says how its script is dealt
 * into PARTS, each written on its own under one plan (A LONG SCRIPT IS WRITTEN IN PARTS, below).
 *
 * Pure: no imports, safe in the browser. tests/film-length.test.ts. */

/** The two ways a story format is made: ACTED (the cast speak on camera — film-dialogue.server.ts) or NARRATED
 *  (a storyteller's voice over pictures — narrated-story.server.ts). */
export type FilmWay = "acted" | "narrated";
import { mvEngineOf, mvEngineRate } from "./mv-engine.ts";
import { DEFAULT_PRICE_ENGINE, FILM_ENGINE_COSTS, engineRate, priceEngineOf, storyEngineOf, storyEngineRate, toldFloor, type PriceEngineKey, type StoryEngineId } from "./film-engine-costs.ts";

/** The longest film either engine makes, in seconds: five minutes. */
export const MAX_FILM_SECONDS = 300;

/** WHAT ONE SHOT COMES TO IN THE FINISHED FILM, in seconds.
 *  ACTED — a written line is 15–18 words, two sentences: speech-meter.ts puts that at about 5.4 s said
 *  (16.5 words × 0.28 s, the 0.4 s onset, three small pauses); the trim leaves a breath at each end
 *  (clip-trim.ts: LEAD 0.12–0.2 s, TAIL_KEEP 0.45 s) and each dissolve takes a few frames back. The five-shot
 *  films made on the live site on the morning of 2026-11-25 ran 26 to 32 seconds: 5.8 a shot. (The Length card
 *  said 5 — speech-meter's TYPICAL_SHOT_SECONDS — and those films all ran longer than their card.)
 *  NARRATED — a scene is "2-3 sentences, about 25-35 words"; the five-scene stories of the same morning ran 47
 *  to 50 seconds with their 0.8 s tail: 9.5 a scene in an ordinary voice. A slow, performed narrator takes
 *  longer (the page's own figures: 12 to 14 s a scene for the creature voices) — every function below that
 *  turns shots into time takes that pace as its last argument, so a page can be honest about a slow voice. */
export const SHOT_SECONDS: Record<FilmWay, number> = { acted: 5.8, narrated: 9.5 };

/** ONE TAKE (2026-12-20 — the owner: "Do Max of 23 second film… Anything after that will need to be a continuation or series /
 *  next episode type deal"; then "First let's just try max of 20"). An acted film runs at most ACTED_MAX_SECONDS: Kling 4 films
 *  all of it as ONE take and makes every cut itself (lean-scenes.ts → oneTake). The acted slider stops at the stop that reaches
 *  it, and that stop says 0:20 (heldStops, heldSeconds). A music video keeps its song's length (the page asks these only for an
 *  acted story). */
/** (30 since 12-23 — the owner: "well thats even better then make 30 without cuts then": one take holds the place, the clothes and the faces; every join
 *  between takes was where Ali and Sara's film broke.) */
export const ACTED_CLIP_SECONDS = 30;
/** ONE MINUTE IS THREE TAKES (2026-12-20 — the owner: "we wire it in so that 1 minute works but it's 3 20 second Kling clips").
 *  An acted film runs at most ACTED_CLIPS takes of about ACTED_CLIP_SECONDS. Each take is one Kling 4 call that makes every cut
 *  inside it, and each starts on the last frame of the one before (lean-scenes.ts → chainOn, chainParts). A film of one take
 *  — 0:20, the "bangers" — is made exactly as before. */
export const ACTED_CLIPS = 2;
export const ACTED_MAX_SECONDS = ACTED_CLIP_SECONDS * ACTED_CLIPS;
/** The longest one take of a longer film may run, so its cut can fall where the next take starts cleanly (chainParts). */
export const ACTED_CALL_MAX_SECONDS = 30;
/** The acted slider's take stops: the fewest shots that reach the end of each take — 0:20, 0:40, 1:00. */
export const actedClipShots = (): number[] => Array.from({ length: ACTED_CLIPS }, (_, k) => Math.ceil(((k + 1) * ACTED_CLIP_SECONDS) / SHOT_SECONDS.acted));
/** The acted slider's last stop: the fewest shots that reach ACTED_MAX_SECONDS. */
export const actedTopShots = (): number => actedClipShots()[ACTED_CLIPS - 1];
/** An acted slider's stops: every stop under one take, then one stop for each take (0:20, 0:40, 1:00). */
export function heldStops(stops: ReadonlyArray<number>): number[] {
  const clips = actedClipShots();
  return [...stops.filter((n) => n < clips[0] && secondsFor("acted", n) < ACTED_CLIP_SECONDS - 3), ...clips]; // (never a 0:29 beside 0:30)
}
/** How long an acted film of so many shots runs: under one take, its own seconds; from one take on, whole takes — 20, 40 or
 *  60 seconds, never more than ACTED_MAX_SECONDS. */
export const heldSeconds = (n: number, per?: number): number => {
  const s = secondsFor("acted", n, per);
  return s < ACTED_CLIP_SECONDS ? s : Math.min(ACTED_MAX_SECONDS, ACTED_CLIP_SECONDS * Math.floor(s / ACTED_CLIP_SECONDS));
};
/** The held stop nearest a length in seconds — a written script's length on the slider (20 → 0:20, 23 → 0:20, 41 → 0:40). */
export function heldShotsFor(seconds: number, min?: number): number {
  const stops = heldStops(lengthStops("acted", { min }));
  const want = Number(seconds) || 0;
  let best = stops[0];
  for (const n of stops) if (Math.abs(heldSeconds(n) - want) < Math.abs(heldSeconds(best) - want)) best = n;
  return best;
}
/** How many takes an acted film of so many seconds is filmed in (one Kling call each). */
export const actedTakes = (seconds: number): number => Math.min(ACTED_CLIPS, Math.max(1, Math.ceil((Number(seconds) || 0) / ACTED_CALL_MAX_SECONDS)));
/** HOW LONG A ONE-TAKE FILM TAKES, in minutes: about seven a take — they are filmed one after another, each from the last
 *  frame of the one before — and three to finish (measured 12-20: one take, Generate to the Archive in about eight minutes). */
export const ONE_TAKE_CALL_MINUTES = 7;
export const ONE_TAKE_FINISH_MINUTES = 3;
export function oneTakeMinutes(seconds: number): [number, number] {
  const mid = ONE_TAKE_FINISH_MINUTES + actedTakes(seconds) * ONE_TAKE_CALL_MINUTES;
  return [mid - 2, mid + 2];
}

/* EIGHT SECONDS IS WHERE A STORY STARTS (the owner, 2026-12-15: "30 seconds being the defualt is no good. default needs to be
 * 8 Seconds as the default minimum"). A told story may be ONE scene — one picture, one or two sentences, one clip — and
 * then it runs 8 seconds at the usual narrator's pace (ONE_SCENE_SECONDS; a slower voice, in proportion), not a full
 * scene's 9.5. Two scenes and more are as ever. */
export const ONE_SCENE_SECONDS = 8;
const MIN_SHOTS: Record<FilmWay, number> = { acted: 1, narrated: 1 };
const pace = (way: FilmWay, per?: number): number => (Number(per) >= 2 ? Number(per) : SHOT_SECONDS[way]);

/** The fewest shots a film has: one acted line; one told scene (ONE_SCENE_SECONDS). A format
 *  may ask for more (a horror film is a line and then the scare: two) — every function below takes that floor. */
export const minShots = (way: FilmWay): number => MIN_SHOTS[way];

/** WHAT FIVE MINUTES IS IN SHOTS — the most either engine makes: 52 acted shots, 32 told scenes. `per` (seconds a
 *  shot, when the page knows better than the usual pace — a slow narrator) can only LOWER it: the engines'
 *  ceiling is the number with no `per`. */
export function maxShots(way: FilmWay, per?: number): number {
  const most = Math.ceil(MAX_FILM_SECONDS / SHOT_SECONDS[way]);
  return Math.max(MIN_SHOTS[way], Math.min(most, Math.ceil(MAX_FILM_SECONDS / pace(way, per))));
}

/** A shot count held to what is made: a whole number between the floor and five minutes. Nothing usable (no
 *  number, zero) → `fallback` (itself held), else the floor. `min` = the format's own floor, when it has one. */
export function clampShots(way: FilmWay, n: unknown, o: { min?: number; fallback?: number; per?: number } = {}): number {
  const most = maxShots(way, o.per);
  const least = Math.min(most, Math.max(MIN_SHOTS[way], Math.round(Number(o.min) || 0)));
  const want = Math.round(Number(n) || 0) || Math.round(Number(o.fallback) || 0) || least;
  return Math.max(least, Math.min(most, want));
}

/** How long a film of so many shots runs, in whole seconds — never said to be more than five minutes (the last
 *  stop is the fewest shots that REACH five minutes, a second or four over). */
export function secondsFor(way: FilmWay, shots: number, per?: number): number {
  const n = Math.max(0, Math.round(Number(shots) || 0));
  if (way === "narrated" && n === 1) return Math.round(ONE_SCENE_SECONDS * pace(way, per) / SHOT_SECONDS.narrated);
  return Math.min(MAX_FILM_SECONDS, Math.round(n * pace(way, per)));
}

/** A length as a clock reads it, to the nearest five seconds (an estimate is not said to the second):
 *  20 → "0:20", 87 → "1:25", 300 → "5:00". */
export function clockLabel(seconds: number): string {
  // (under a quarter minute, to the second: the one-scene story's "0:08" is not "0:10")
  const s = Math.max(0, Math.round(Number(seconds) || 0));
  const r = s < 15 ? s : Math.round(s / 5) * 5;
  return `${Math.floor(r / 60)}:${String(r % 60).padStart(2, "0")}`;
}

/** THE SLIDER'S POSITIONS, as shot counts: every shot up to a minute (where one more line is a real choice),
 *  then about every ten seconds up to two minutes, then about every half minute — and the last one is exactly
 *  five minutes. Increasing, no repeats; starts at the floor (`min`: the format's own, when it has one). */
export function lengthStops(way: FilmWay, o: { min?: number; per?: number } = {}): number[] {
  const per = pace(way, o.per);
  const most = maxShots(way, o.per);
  const least = clampShots(way, o.min, { min: o.min, per: o.per });
  const stops: number[] = [];
  let n = least;
  while (n < most) {
    const secs = n * per;
    const step = secs < 60 ? 1 : Math.max(1, Math.round((secs < 120 ? 10 : 30) / per));
    // (a stop that would sit right under the last one is left out: "4:55" beside "5:00" is no choice at all)
    if (most - n < step / 2 && stops.length) break;
    stops.push(n);
    n += step;
  }
  stops.push(most);
  return stops;
}

/* ---- THE LENGTH IS THE STORY'S SIZE (2026-12-01) ----
 * The owner: "If they select a 20 second film, the writer needs to optimize the story and punch line to fill and
 * finalize in that sequence of time." The writer was told only "Return EXACTLY n shots" — and wrote the first act of a
 * longer story into four of them. So an ACTED film's writer is told its length as a viewer has it (seconds, and shots),
 * and what a story of THAT size is: it begins, turns and LANDS ITS ENDING inside it. Worded by size — four shots or
 * fewer, five to eight, nine or more — and said to every acted genre (film-engine.server.ts; with ACTED_GRAMMAR=off, not
 * said). `long`: the film is written as a plan and then scene by scene — said to its PLAN. */
export function storySize(shots: number, o: { per?: number; long?: boolean; /** a film for small children: the same sizes, with no "scare" in their words (a toddler's cartoon is never told one of its endings is a scare) */ small?: boolean } = {}): string {
  return o.small ? sizeWords(shots, o).replace("the punch line, the scare, the answer", "the punch line, the surprise, the answer").replace("a joke and its punch line, one scare, one reveal", "a joke and its punch line, one happy surprise, one thing found") : sizeWords(shots, o);
}
function sizeWords(shots: number, o: { per?: number; long?: boolean } = {}): string {
  const n = Math.max(1, Math.round(Number(shots) || 0));
  const secs = secondsFor("acted", n, o.per);
  const lead = `THE LENGTH IS THE STORY'S SIZE — this film runs about ${secs} seconds: ${n} shot${n === 1 ? "" : "s"}, and not one more. Write a story that BEGINS, TURNS and LANDS ITS ENDING inside exactly that — the ending is in the LAST shot, and it is an ending: the punch line, the scare, the answer, the choice made.`;
  const size = n <= 4
    // (…but the brief's ALWAYS THE SAME TWO asks an idea with somebody alone to make plain why the second one is there: that
    //  one thing is said, in few words — the writer lab, round 1, 2026-12-01)
    ? ` At this length it is ONE situation, ONE turn and ONE landing — a joke and its punch line, one scare, one reveal. The first shot is already in the middle of it: nobody is introduced, nothing is explained — but for the few words that say why the second one is there, when the idea has somebody alone. Nothing is set up that is not paid off before the end, and it is never the first act of a longer story: when the idea is bigger than ${secs} seconds, tell the ONE moment of it that matters and finish that.`
    : n <= 8
    ? ` At this length it is ONE story in three steps: the trouble is plain by shot 2, something TURNS it near the middle (what one of them learns, finds or decides), and the last two shots land it. One place or two, one thing at stake — no second problem, and nothing set up that is not paid off.`
    : ` At this length there is room for more BEATS, not more talk: a beginning, a turn at about the middle that makes the second half another film than the first, and an ending the whole of it has been heading for. Every shot changes something — what one of them knows, wants or has; a shot that only says again what the last one said is cut. Everything set up is paid off, and the last shot is the ending — not a pause before more.`;
  return `${lead}${size}${o.long ? " The PLAN carries this: its last scene is the ending, and no scene before it settles what the story is about." : ""}`;
}
/* …AND TO EACH SCENE OF A LONG FILM (the writer lab, round 3, 2026-12-01). The plan was told the film's size, and not one of
 * its scenes: the scene that ENDS a 75-second film was never told that its last shot lands the punch line, nor how long the
 * film it ends is. Each scene is told the whole film's length, which of its shots it is — and, by where it stands, what that
 * part of a story of this size does: the first is already in the trouble, a middle one changes one thing and settles nothing,
 * the last LANDS the ending in its last shot. Said with the grammar, as storySize is (film-engine.server.ts). */
export function sceneSize(shots: number, o: { /** this scene, counted from 0 */ index: number; /** how many scenes the film has */ parts: number; /** how many shots come before this scene */ from: number; /** this scene's own shots */ size: number; per?: number; small?: boolean }): string {
  const n = Math.max(1, Math.round(Number(shots) || 0));
  const secs = secondsFor("acted", n, o.per);
  const k = Math.max(1, Math.round(Number(o.size) || 0));
  const a = Math.max(0, Math.round(Number(o.from) || 0)) + 1;
  const last = o.index >= o.parts - 1;
  const lead = `THE LENGTH IS THE STORY'S SIZE — the whole film runs about ${secs} seconds: ${n} shots, and not one more. This scene is ${k === 1 ? `shot ${a}` : `shots ${a} to ${a + k - 1}`} of them — about ${secondsFor("acted", k, o.per)} seconds.`;
  const what = last
    ? ` It ENDS the film: the story's ending — ${o.small ? "the punch line, the surprise, the answer" : "the punch line, the scare, the answer"} — LANDS in its LAST shot, and it is an ending, the strongest picture of the film. Everything the film set up is paid off in this scene; nothing new is set up, and nothing is left for after it.`
    : o.index === 0
    ? " It OPENS the film: the trouble is already under way — nobody is introduced, nothing is explained — and nothing in it is settled."
    : " It carries the film on: ONE thing changes here — what one of them learns, finds or decides — and nothing is settled for good.";
  return `${lead}${what}`;
}

/* ---- THE PRICE ----
 * THE PRICE IS ON (2026-12-09 — the owner, of real film pricing: "Do it"). Until then films were free while they were
 * finished and the page showed this figure beside "free"; now it is what a film is CHARGED, by filmQuote below — the one
 * function the page quotes with and the action charges with. FILM_PRICED=off (filmPricedFrom) puts films back to free,
 * with the free daily cap, at once.
 *
 * What a second of finished film costs us today, from the code's own engines and the providers' own pages:
 *  ACTED — the engine is Kling 4 at 1080p (lean-scenes.ts → LEAN_PER_SECOND): fal's $0.235 a second of output, one
 *   call per scene with the shots in it, so a second paid is a second of film. The writing, each place's picture and
 *   the room sound: about a cent a second more. ≈ $0.245 a second. (It was Kling 3 Omni pro at $0.14 a second of TAKE —
 *   ≈ $0.18 a film second — when 5 tokens a second was set; 5 × $0.0433 = $0.217 is BELOW Kling 4's cost.)
 *  NARRATED — every scene's picture moves: Seedance 1 Pro Fast at 1080p, $0.0486 a second, asked for in whole
 *   seconds (story-motion.ts): $0.051 a film second. A 2K picture a scene ($0.15, and one in three drawn twice)
 *   with the four looks at it: $0.026. The voice, the listen, the cast's portraits, the music bed: under half a
 *   cent. ≈ $0.08 a second. (A five-minute told story costs us about $24 — $15.50 of it the motion of its 32
 *   scenes — and a five-minute acted one about $74.)
 *  STILL — a told story over its STILL pictures, each with its slow move (story-motion.ts → THE LADDER, its first
 *   rung; the owner, 2026-11-25, of the Stories shelf that promised only moving pictures: "we also need the timeless
 *   pictures with narration as an extremely cheap base tier"). The same story with nothing spent on motion: the 2K
 *   picture a scene and its looks, $0.026; the voice, the listen, the cast's portraits, the music bed, under half a
 *   cent. ≈ $0.029 a second — a five-minute one is about $8.70. (The cut that moves the stills is our own ffmpeg.)
 * (Until 2026-12-14 the rates were typed here from his older rule — 20% at the Studio token, $0.0433: acted 7, told 2.5,
 * told over stills 1.)
 *
 * THE PRICE IS DERIVED (2026-12-14 — the owner: "30% needs to be the deal", and "Engine type will need to change the
 * specific token costs"). Nothing is typed here any more: film-engine-costs.ts holds ONE table — every engine a film can
 * be made on, what a film second on it costs us, its source — and the price of a second is that cost ÷ 0.70 ÷ the annual
 * token ($0.036), rounded UP to the next half token (tokensPerSecondFor). The rates below are the engines a film is made on
 * when nobody picks one: acted on Kling 4 ($0.245 → 10), told with moving pictures ($0.082 → 3.5), told over stills
 * ($0.031 → 1.5). A one-minute story: still 90 · moving 210 · acted 600. An acted film on ANOTHER engine is priced at
 * that engine's rate (filmQuote's `engine`).
 * A MUSIC VIDEO is priced at the ACTED rate, by the seconds it runs (filmQuote → mvSeconds). */
export const FILM_TOKENS_PER_SECOND: Record<PriceWay, number> = {
  acted: engineRate(DEFAULT_PRICE_ENGINE.acted), narrated: engineRate(DEFAULT_PRICE_ENGINE.narrated), still: engineRate(DEFAULT_PRICE_ENGINE.still),
};

/** WHAT A FILM IS PRICED AS — the two ways a film is made, and the cheapest rung of a told one: told over its
 *  STILL pictures ("narrated" is a told story whose pictures move). */
export type PriceWay = FilmWay | "still";
/** The rung a film is priced at: a told story over still pictures is "still", anything else its way. */
export const priceWay = (way: FilmWay, still?: boolean): PriceWay => (way === "narrated" && still ? "still" : way);

/** So many seconds at so many tokens a second — rounded UP to a five. */
export function tokensAt(rate: number, seconds: number): number {
  const s = Number(seconds) || 0;
  return s > 0 && rate > 0 ? Math.ceil((s * rate) / 5 - 1e-9) * 5 : 0;
}
/** What a film of this many seconds is estimated at, in tokens, on the engine its telling is made on when nobody picks one. */
export function tokensFor(way: PriceWay, seconds: number): number {
  return tokensAt(FILM_TOKENS_PER_SECOND[way], seconds);
}
/** What a second of this rung is sold for: an ACTED film's own engine when one is named (film-engine-costs.ts), else the
 *  rung's usual one. An engine that is not an acted one never prices an acted film. */
export function rateFor(rung: PriceWay, engine?: unknown): { rate: number; engine: PriceEngineKey | StoryEngineId } {
  // (a told story MOVED on a reference engine is priced by that engine — film-engine-costs.ts → storyEngineOf; over its
  //  stills it is a still story whatever engine its job names)
  const story = rung === "narrated" ? storyEngineOf(engine) : null;
  if (story) return { rate: storyEngineRate(story), engine: story.id };
  const k = rung === "acted" ? priceEngineOf(engine) : "";
  const key = k && FILM_ENGINE_COSTS[k].telling === "acted" ? k : DEFAULT_PRICE_ENGINE[rung];
  return { rate: engineRate(key), engine: key };
}

/** A told story's pace when its narrator is a slow, performed voice: seconds a scene (the first live story, told
 *  by the Hollow voice, ran 83 s for six scenes). Every other voice tells at the usual pace (SHOT_SECONDS). Here
 *  (2026-12-09; it was the Film page's own) so the Film page and the Archive's "tell it again" quote one pace. */
export const NARRATOR_PACE: Readonly<Record<string, number>> = { "char:keeper": 14, "char:mary": 13, "char:coco": 12, "char:howl": 12 };

/** THE SWITCH (FILM_PRICED in the environment): films are priced unless it says "off" — then they are free, as they
 *  were, with the free daily cap. Pure: the caller passes process.env.FILM_PRICED (the server reads it; the page is
 *  told by its loader). */
export const filmPricedFrom = (env: string | undefined | null): boolean => String(env ?? "").trim().toLowerCase() !== "off";

/** WHAT A FILM IS QUOTED AND CHARGED (2026-12-09). The ONE function the Film page's Generate, its Length slider and the
 *  rooms' figures quote with AND the action charges with, so the number a member sees is the number taken:
 *   · a story (acted, or told) — its seconds as the Length slider says them (secondsFor, at the narrator's pace `per`)
 *     at its rung's rate (priceWay; FILM_TOKENS_PER_SECOND) — an ACTED film at the rate of the ENGINE it is made on
 *     (`engine`: film-engine-costs.ts → priceEngineOfJob; none named: Kling 4);
 *   · a MUSIC VIDEO — `mvSeconds`, the seconds it runs (its scenes × each scene's seconds), at the ACTED rate.
 *  Rounded UP to a five (tokensAt). `scenes` = shots of an acted film, scenes of a told one. It answers the rate and the
 *  engine it priced by, so the page says them and the job keeps them. */
export function filmQuote(o: { way: FilmWay; still?: boolean; scenes: number; per?: number; mvSeconds?: number; /** the engine a music video's scenes are filmed on (mv-engine.ts) */ mvEngine?: unknown; /** an acted film whose lean script is written: the seconds that script really runs (lean-scenes.ts → leanRunSeconds) */ runSeconds?: number; /** the engine an ACTED film is made on (a key of film-engine-costs.ts) */ engine?: unknown }): { tokens: number; seconds: number; rung: PriceWay; rate: number; engine: PriceEngineKey | StoryEngineId } {
  const mv = Number(o.mvSeconds);
  if (o.mvSeconds !== undefined && mv > 0) {
    const seconds = Math.round(mv);
    // (…on the engine picked for it: its scenes, the lip-sync and the stills are another sum than an acted film's — mv-engine.ts)
    const key = mvEngineOf(o.mvEngine);
    const at = key ? { rate: mvEngineRate(key), engine: key as PriceEngineKey } : rateFor("acted");
    return { tokens: tokensAt(at.rate, seconds), seconds, rung: "acted", ...at };
  }
  // (A WRITTEN ACTED SCRIPT IS PRICED BY WHAT IT RUNS — 2026-12-09, the first priced test: the room said ≈120 tokens for
  //  17 s, then the written script's five shots were counted at the old engine's 5.8 s a shot — "29 seconds of film: 205
  //  tokens" — while the same page said "Runs about 18 s". A lean shot is its line and a breath.)
  const run = Number(o.runSeconds);
  if (o.way === "acted" && o.runSeconds !== undefined && run > 0) {
    const seconds = Math.round(run);
    const at = rateFor("acted", o.engine);
    return { tokens: tokensAt(at.rate, seconds), seconds, rung: "acted", ...at };
  }
  const rung = priceWay(o.way, o.still);
  const seconds = secondsFor(o.way, o.scenes, o.way === "narrated" ? o.per : undefined);
  const at = rateFor(rung, o.engine);
  // (A TOLD STORY'S FLOOR — film-engine-costs.ts → toldFloor: never under its seconds' cost and one place sheet, ÷ 0.70.
  //  Nothing for an acted film, and nothing for a told story whose rate already covers it.)
  const floor = o.way === "narrated" ? toldFloor(at.engine, seconds) : 0;
  return { tokens: Math.max(tokensAt(at.rate, seconds), floor > 0 ? tokensAt(1, floor) : 0), seconds, rung, ...at };
}

/* ---- HOW LONG IT TAKES TO MAKE ----
 * A range in minutes, from how each engine really works — read off the code, with the times that were measured
 * on the live site. Nothing here could be timed where it was written (no paid render, no writer): the two
 * figures marked MEASURED are the lead's and the page's own; the rest is the code's structure.
 *
 * ACTED (film-dialogue.server.ts): the shots are rendered ONE AFTER ANOTHER — each is seeded from the last frame
 * of the one before, so no two can be made at once. MEASURED on the films of 2026-11-25: 2.5 to 3 minutes a shot,
 * all told (its picture or fresh seed, the take, the download, the listen, the trim; and its share of the join,
 * which grows with the film as the shots do). A long film adds nothing of another kind — its join is made in
 * parts, each the size of a short film's — but a provider that stumbles once in fifty shots does so here, so the
 * top of the range is wider: 2 + 2.5 a shot, to 4 + 3.2 a shot.
 * …MEASURED AGAIN on today's engine (2026-12-02): thirteen-shot acted films took 49 minutes (the seventh film, Dec 1) to
 * 70–80 (the ones before it) — the cut-ins, the calm faces, the inserts, the holds, the voice conversion and the redraws
 * each add their own pass — while this page said 37–46 for thirteen shots, under every one of them. It is now 3 + 3.5 a
 * shot to 8 + 6.2 a shot (thirteen shots: 49–89 minutes; four: 17–33). …RAISED FOR THE SHOT GATE (2026-12-05, the twelfth film,
 * "The Pillow's Secret" — shot-gate.server.ts: every still, end frame and take read, a repair or a retake where one fails; typically
 * +12 to 20 minutes a thirteen-shot film, at worst the gate's own time guard, n × 150 s): 3 + 4.0 a shot to 8 + 8.7 a shot
 * (thirteen shots: 55–121 minutes, its lane 182; four: 19–43). laneMinutes stays half again the top, so a lane
 * is never given back while a film is still being made.
 *
 * NARRATED (narrated-story.server.ts): the voice and the listen once; the pictures FOUR at a time; the clips that
 * move them THREE at a time, each then brought to the story's size one at a time; one cut (past twelve scenes, six
 * scenes at a time and then put together — story-join.ts: the same encoding, and a few seconds more for the sound
 * and the last pass, which copies the picture). MEASURED 2026-11-23
 * (story-motion.ts → storyTypicalSeconds, the sum the page and the Archive already count down from): 60 s + 12 s
 * a scene, and when the pictures move 20 s + 30 s a wave of three + 4 s a scene. That was at 720p. Since
 * 2026-11-25 the story is cut in Full HD at a finer setting, which is not yet timed: the cut is taken as 0.4 to
 * 1 second of work for every second of film, on top. */
export function renderMinutes(way: FilmWay, shots: number, o: { /** a told story's pictures move (the default) */ moves?: boolean; per?: number } = {}): [number, number] {
  const n = Math.max(1, Math.round(Number(shots) || 0));
  if (way === "acted") return [Math.round(3 + n * 4.0), Math.round(8 + n * 8.7)];
  const moves = o.moves !== false;
  const made = 60 + n * 12 + (moves ? 20 + Math.ceil(n / 3) * 30 + n * 4 : 0);
  const film = n * pace(way, o.per);
  const lo = Math.max(moves ? 3 : 2, Math.round((made * 0.8 + film * 0.4) / 60));
  return [lo, Math.max(lo + 1, Math.round((made * 1.35 + film) / 60))];
}

/** HOW LONG A SUNG FILM TAKES, in minutes — the Film page's own ranges (web.film.tsx → filmEta), kept here so the Archive counts
 *  a music video down from them, never from an acted film's (round 5's repair, 2026-12-02: a six-scene music video measured at
 *  11 min 46 s was counted down from 35 minutes once the acted range grew). A LIP-SYNCED music video: its scenes filmed three at a
 *  time — MEASURED 2026-11-21: six five-second scenes took 11 min 46 s (about four minutes a wave of three, plus the song, the
 *  segments and the cut); ten-second scenes about nine minutes a wave (a 2:00 video ≈ 40 min). Any other sung film: its scenes
 *  at once. */
export function sungFilmMinutes(scenes: number, o: { /** a lip-synced music video */ lipSync?: boolean; /** its scenes' seconds */ sceneSec?: number } = {}): [number, number] {
  const n = Math.max(1, Math.round(Number(scenes) || 0));
  if (o.lipSync) {
    const waves = Math.ceil(n / 3);
    const half = o.sceneSec === 5;
    // MEASURED AGAIN on the engines of 2027-01 (seven videos, 2027-01-02): two to four five-second scenes landed in 3.0 to 6.5
    // minutes on Wan 3.0, Kling 4 and Seedance 2.5 alike, where this said 7–15. Longer videos keep the older, slower measure
    // until they are timed again.
    if (half && n <= 4) return [3, 7];
    // (ONE ten-second scene is one clip as well: 6.4 minutes on Kling 4 where this said 12–18 — the country walk, 2027-01-02)
    if (!half && n <= 1) return [3, 7];
    return [Math.round((half ? 4 : 5) + waves * (half ? 3 : 7)), Math.round((half ? 6 : 8) + waves * (half ? 4.5 : 10))];
  }
  return [Math.round(4 + n * 1.2), Math.round(7 + n * 2)];
}

/** HOW LONG A FILM MAY HOLD ITS LANE, in minutes (job-queue.server.ts → processNextJob). The worker renders one film
 *  at a time — two at once is the memory spike that restarted the server — and frees the lane after 70 minutes in
 *  case a render never settles: "the ceiling must sit ABOVE the longest legitimate render". A five-minute acted film
 *  is three to five and a half hours of honest work (measured 2026-12-02: renderMinutes), and a thirteen-shot one up to
 *  an hour and a half — past the 70 minutes — so a film's own ceiling is half again the top of its own range. */
export const laneMinutes = (way: FilmWay, shots: number, o: { moves?: boolean; per?: number } = {}): number =>
  Math.ceil(renderMinutes(way, shots, o)[1] * 1.5);

/* ---- A LONG SCRIPT IS WRITTEN IN PARTS ----
 * Until 2026-11-25 a film was at most six acted shots or twelve told scenes, and its writer wrote all of it in
 * one answer. Five minutes is fifty-two shots, and one answer cannot be that:
 *  · the writer's answer has to arrive inside two minutes (http-retry.server.ts gives a request 120 s and then
 *    asks again from the start) — fifty-two shots is about six thousand tokens, more than has ever been asked
 *    for in one go here (a music video's twenty-four scenes, 4,400);
 *  · it cannot count: told "EXACTLY 4", it is right; told "EXACTLY 52", nobody has seen what comes back;
 *  · and a short script gets its shape for free — a long one, written in one breath, is the first minute's
 *    situation said five times over.
 * So a long film is PLANNED first (one small answer: the title, the cast, its places, and what happens in each
 * part — with a turn in the middle and the ending where the ending belongs), and then each part is written on
 * its own by the brief every short film is already written by, told the whole plan, the lines the part before it
 * ended on, and whether it opens the film, carries it on or ends it.
 *  ACTED — a part is ONE SCENE: one conversation in one place, six shots at most. That is exactly what the acted
 *   brief was tuned on, it is how the film is made (one picture per place, each clip grown out of the one before),
 *   and its seams are the film's own straight cuts.
 *  NARRATED — a part is up to eight scenes of the telling; the storyteller carries on mid-story from one part to
 *   the next.
 * A film short enough for one answer is written exactly as it was. */

/** The most shots ONE answer writes: an acted scene of six (a whole film, until now), a told story of twelve. */
export const WRITE_AT_ONCE: Record<FilmWay, number> = { acted: 6, narrated: 12 };
/** …and once a story is too long for one answer, the most a part of it has. */
const PART_MOST: Record<FilmWay, number> = { acted: 4, narrated: 8 }; // (12-17: acted 6 → 4 — a minute is four scenes, not two long talks)

/** HOW A SCRIPT OF SO MANY SHOTS IS DEALT INTO PARTS: their sizes, in order — one part (the script as it always
 *  was) up to WRITE_AT_ONCE, else as few parts as hold it, as even as they come (the longer ones first). */
export function scriptParts(way: FilmWay, shots: number): number[] {
  const n = Math.max(1, Math.round(Number(shots) || 0));
  if (n <= WRITE_AT_ONCE[way]) return [n];
  const k = Math.ceil(n / PART_MOST[way]);
  return Array.from({ length: k }, (_, i) => Math.floor(n / k) + (i < n % k ? 1 : 0));
}

/** How many PLACES an acted film of `scenes` scenes is set in: a place a scene up to two; from three on it comes
 *  BACK to places it has been — about half as many places as scenes, five at most. (A new room every thirty
 *  seconds is nine rooms in five minutes: nobody knows where they are, and every one is a picture to draw.) */
export const filmPlaces = (scenes: number): number => {
  const k = Math.max(1, Math.round(Number(scenes) || 0));
  // (12-17: every scene may be a place of its own — going down to the basement is a door, the stairs, the basement)
  return Math.min(6, k);
};

/** Which part is THE TURN (counted from 1): the one that ends the first half — none in a film of two parts. */
export const turnPart = (parts: number): number => (parts >= 3 ? Math.ceil(parts / 2) : 0);

/** A long film's plan, as the writer returns it and takePlan checks it. */
export type FilmPlan = {
  title: string;
  musicMood: string;
  /** the film's people, each "Name, look" — written once, here, and handed to every part */
  cast: string[];
  /** ACTED: the labels of the places it is set in. NARRATED: the places it keeps coming back to, each "name: look". */
  places: string[];
  /** one entry a part: what happens in it — and, in an acted film, the one place it is set in */
  parts: Array<{ where: string; what: string }>;
};

/** The shape the plan is asked for in (a forced tool call's schema). */
export function planSchema(way: FilmWay): Record<string, unknown> {
  const part = way === "acted"
    ? { type: "object", properties: { where: { type: "string" }, what: { type: "string" } }, required: ["where", "what"] }
    : { type: "object", properties: { what: { type: "string" } }, required: ["what"] };
  return {
    type: "object",
    properties: { title: { type: "string" }, musicMood: { type: "string" }, cast: { type: "array", items: { type: "string" } }, places: { type: "array", items: { type: "string" } }, parts: { type: "array", items: part } },
    required: ["title", "musicMood", "cast", "places", "parts"],
  };
}

const oneLine = (v: unknown): string => String(typeof v === "string" ? v : "").replace(/\s+/g, " ").trim();
const sameWords = (a: string, b: string): boolean => a.toLowerCase() === b.toLowerCase();

/** A PLACE'S WORDS, CUT WHOLE (round 6c, E1 — 2026-12-02: a WHERE was cut at its 120th letter, mid-word — "…against the dark
 *  skyline, c", "…tall windows letting in bright aft", "…shiny blue be"). Longer than `max`, it is cut at the last comma before
 *  `max` (when that is within 25 letters of it), else at the last space — never inside a word — and what is left hanging at the
 *  end ("and", "with", "the", "between", a comma) goes. At most `max` characters, and the same words always come back the same: a WHERE is
 *  its place's key, and the plan, the script, the board and the editor all cut with this. Pure, no imports (the page reads this
 *  file too). ACTED_WHERE_WORDS=off: `.slice(0, max)`, as before. */
export function whereCut(v: string, max = 120, env?: Record<string, string | undefined>): string {
  const e = env || (typeof process !== "undefined" ? process.env : {});
  if (String(e.ACTED_WHERE_WORDS || "").trim().toLowerCase() === "off") return v.slice(0, max);
  if (v.length <= max) return v;
  const tidy = (x: string): string => {
    let t = x.replace(/[\s,;:—–-]+$/, "");
    for (let k = 0; k < 4; k++) { const u = t.replace(/\s+(?:and|or|but|with|without|the|a|an|of|in|on|at|to|by|for|from|its|her|his|their|our|into|onto|as|while|where|which|that|under|over|through|letting|between|beside|toward|towards|against|among|beneath|across|along|like|than|until|is|are|was|were)$/i, "").replace(/[\s,;:—–-]+$/, ""); if (u === t) break; t = u; }
    return t;
  };
  const head = v.slice(0, max);
  if (/[\s,;]/.test(v[max])) return tidy(head) || head;
  const comma = Math.max(head.lastIndexOf(","), head.lastIndexOf(";"));
  const space = head.lastIndexOf(" ");
  // (the repair of round 6c: the comma only when it is near the end — at most 25 letters before `max`; an earlier one dropped up
  //  to half the place, "…, a little wooden bridge painted a shiny blue" with it — else the last space)
  const at = comma >= max - 25 ? comma : space > 0 ? space : max;
  return tidy(v.slice(0, at)) || head;
}

/** WHAT THE PLANNER IS ASKED FOR — the part of its brief that is about a LONG film (the idea, the cast and the
 *  format's own rules are said around it by film-engine.server.ts, in the words every film is written from).
 *  `sizes` = scriptParts(); `ending` = how this format's last part ends, when it has a way of its own ("" = as its
 *  kind of story ends); `placesAsk` (told) = the engine's own words for what a story's places are. */
/** …unless the idea keeps the two in ONE place (the overfit audit, §4.4: a long elevator comedy stays in its elevator). */
export const ONE_PLACE_KEPT = "All of that unless the IDEA keeps the two in ONE place — then every scene is set there.";
export function planBrief(way: FilmWay, o: { sizes: ReadonlyArray<number>; per?: number; ending?: string; placesAsk?: string; /** an ACTED film's example place — a new genre's own (film-genres.ts → backdropsOf); unsaid: the night diner every acted film had (review of item 5, 2026-11-26: a long Comedy was still primed with it) */ placeExample?: string }): string {
  const k = o.sizes.length;
  const shots = o.sizes.reduce((a, b) => a + b, 0);
  const clock = clockLabel(secondsFor(way, shots, o.per));
  const turn = turnPart(k);
  const ending = oneLine(o.ending);
  const last = `The LAST ${way === "acted" ? "scene" : "part"} ends ${way === "acted" ? "the film" : "the story"}${ending ? ` ${ending}` : " the way its kind of story ends"} — and nothing before it does: no earlier ${way === "acted" ? "scene" : "part"} settles what the story is about.`;
  if (way === "acted") {
    const P = filmPlaces(k);
    // (THE OVERFIT AUDIT, 2026-12-06 — §4.4, the owner: "millions of films made with all realms of generations and requests": a long
    //  film's plan was told "the 3 PLACES" and "two scenes in a row are never in the same place" — a long elevator comedy could not
    //  stay in its elevator. AT MOST that many, and the idea that keeps the two in ONE place keeps them there.)
    return (
      `\nTHIS IS THE PLAN OF A LONGER FILM — about ${clock}, in ${k} SCENES. A scene is ONE stretch of the story in ONE place (a talk, a search, a walk somewhere, a scare), ${Math.min(...o.sizes) === Math.max(...o.sizes) ? `${o.sizes[0]}` : `${Math.min(...o.sizes)} or ${Math.max(...o.sizes)}`} spoken lines long. You do not write the lines now: you say what each scene IS, and the lines are written from it. Return:\n` +
      `• "places" — at most ${P} PLACE${P === 1 ? "" : "S"} this film is set in, each a short vivid label a set could be built from (e.g. "${oneLine(o.placeExample) || "a dim old diner at night, rain on the windows"}"). They are the IDEA's own: a film the idea sets in one house has its places IN that house — its kitchen, its stairs, its porch — never somewhere the idea does not go.\n` +
      `• "parts" — EXACTLY ${k} entries, the scenes in order. Each has "where": ONE of the places, copied letter for letter; and "what": two or three plain sentences — what each of the two wants here, the ONE thing that is said, found or done that changes it, and how the scene ends. A scene's last sentence is what the next scene starts from.\n` +
      `HOW A FILM THIS LONG HOLDS: scene 1 opens with the trouble already under way — nobody is introduced, nobody explains what both already know. Every scene changes something: what one of them knows, wants or has. ` +
      (turn ? `Scene ${turn} is THE TURN — what the two believed is shown to be wrong, or what one of them wants changes — so the second half is not more of the first. ` : "") +
      // (…the two sentences kept word for word — acted-grammar.ts → planEndsHere lays a horror plan's ending over them — and the
      //  idea's ONE place said after them)
      (k > 1 ? `Follow the IDEA's own path through its places: when someone goes somewhere, the way there is its own scene (the basement door and the stairs down, the walk up the drive), and ONE room keeps ONE WHERE, word for word, in every shot set in it — the WHERE names the room, never a corner of it or a moment in it ("the basement", never "the basement corner" or "the basement after the bulb blows"): every new WHERE is drawn as a new room. ${ONE_PLACE_KEPT} ` : "") +
      `The people the idea names carry the film, but only who is really THERE is in a scene: when the idea sends one of them somewhere alone, that scene is theirs alone — the other is only heard, calling from elsewhere, or not at all. Every beat the idea names happens on screen, in its order. ${last}\n`
    );
  }
  return (
    `\nTHIS IS THE PLAN OF A LONGER STORY — about ${clock} of telling, ${shots} pictures, in ${k} PARTS. You do not write the storyteller's words now: you say what each part TELLS, and the words are written from it. Return:\n` +
    (o.placesAsk ? `• "places" — ${oneLine(o.placesAsk)}\n` : "") +
    `• "parts" — EXACTLY ${k} entries, in order, each with "what": three or four plain sentences of what is told in that part — what happens, to whom, and where — ending on what the next part starts from.\n` +
    `HOW A STORY THIS LONG HOLDS: part 1 opens on the hook and has the trouble under way by its end. Every part changes something. ` +
    (turn ? `Part ${turn} is THE TURN — what seemed true is not, or what somebody wants changes — so the second half is not more of the first. ` : "") +
    `The same few characters carry all of it: whoever matters at the end is met in part 1. It keeps coming BACK to its places rather than wandering to a new one every picture. ${last}\n`
  );
}

/** The planner's answer, checked — or null when it cannot be worked from (the caller asks again). EXACTLY `parts`
 *  parts are kept (a longer answer is cut; a shorter one is not a plan). An acted part's place is one of the
 *  listed places, in the list's own words when it differs only in its letters' case; a place a part names that
 *  was not listed is listed. A cast must be there: every part is written for it. */
export function takePlan(raw: unknown, o: { way: FilmWay; parts: number }): FilmPlan | null {
  const a = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : null;
  if (!a) return null;
  const list = (v: unknown): string[] => (Array.isArray(v) ? v : []).map(oneLine).filter(Boolean);
  const cast = list(a.cast).map((c) => c.slice(0, 400)).slice(0, 5);
  const places = list(a.places).map((p) => (o.way === "acted" ? whereCut(p) : p.slice(0, 400))).filter((p, k, all) => all.findIndex((x) => sameWords(x, p)) === k);
  const said = (Array.isArray(a.parts) ? a.parts : []).map((p) => {
    const e = p && typeof p === "object" ? (p as Record<string, unknown>) : {};
    return { where: whereCut(oneLine(e.where)), what: oneLine(e.what).slice(0, 600) };
  }).filter((p) => p.what.length > 12);
  if (!cast.length || said.length < o.parts) return null;
  const parts = said.slice(0, o.parts);
  if (o.way === "acted") {
    for (const p of parts) {
      if (!p.where) return null;
      const listed = places.find((x) => sameWords(x, p.where));
      if (listed) p.where = listed; else places.push(p.where);
    }
  } else for (const p of parts) p.where = "";
  return { title: oneLine(a.title).slice(0, 120), musicMood: oneLine(a.musicMood).slice(0, 200), cast, places: o.way === "acted" ? places.filter((x) => parts.some((p) => p.where === x)) : places, parts };
}

/** WHERE A PART STANDS — what its writer is told before the brief every film is written by: the idea is the whole
 *  film's, the plan is quoted, this is part `index` (from 0) of it, and everything the parts before it said.
 *  `said` = the lines already written, part by part, in their own words — ALL of them, not a summary: a writer
 *  that has only the plan repeats what a scene already established, and contradicts what it cannot see (the plan
 *  says what a scene is, never the name somebody gave the dog); `seenAs` (acted) = the VISUAL this part's place
 *  was first drawn from, when the film has been there before. */
export function partBrief(way: FilmWay, o: { plan: FilmPlan; index: number; shots: number; idea?: string; said?: ReadonlyArray<ReadonlyArray<string>>; seenAs?: string; /** (an ACTED film with the grammar's beats, 2026-12-01) `said` holds EVERY shot of the scenes before — its line, or what a shot with no line SHOWS (acted-grammar.ts → shotAsSaid): a scene handed the lines alone never knew the clock read 2:29 or that the patient had been seen */ shown?: boolean }): string {
  const k = o.plan.parts.length;
  const j = Math.max(0, Math.min(k - 1, o.index));
  const unit = way === "acted" ? "SCENE" : "PART";
  const idea = oneLine(o.idea).replace(/"/g, "'");
  const sheet = o.plan.parts.map((p, i) => `  ${i + 1}. ${way === "acted" ? `[${p.where}] ` : ""}${p.what}`).join("\n");
  const said = (o.said || []).slice(0, j).map((lines) => (lines || []).map((l) => oneLine(l).slice(0, 320)).filter(Boolean));
  const shown = way === "acted" && !!o.shown;
  const before = said.some((lines) => lines.length)
    ? (shown
      ? "WHAT HAS BEEN SAID AND SHOWN — every shot of the scenes before this one, as written: its line, or — for a shot with no line — what it shows. They ARE the film so far: carry on from them, contradict none of them, say none of them again, and when a thing they showed comes back, call it by the same words.\n"
      : `WHAT HAS BEEN ${way === "acted" ? "SAID" : "TOLD"} — ${way === "acted" ? "every line of the scenes" : "the storyteller's words for the parts"} before this one, as written. They ARE the ${way === "acted" ? "film" : "story"} so far: carry on from them, contradict none of them, and say none of them again.\n`) +
      said.map((lines, i) => (way === "acted" ? `  scene ${i + 1}:\n${lines.map((l) => `    ${l}`).join("\n")}` : `  part ${i + 1}: ${lines.join(" ")}`)).join("\n") +
      `\nThis ${unit.toLowerCase()} begins AFTER the last of that.\n`
    : "";
  const here = o.plan.parts[j];
  return (
    `THIS IS ${unit} ${j + 1} OF ${k} of one longer ${way === "acted" ? "film" : "story"}${idea ? `, made from this idea: "${idea}"` : ""}. Its plan — what each ${unit.toLowerCase()} is:\n${sheet}\n` +
    `Write ONLY ${unit.toLowerCase()} ${j + 1}, as its line of the plan says: everything before it has happened, and nothing after it happens yet.\n` +
    (way === "acted" ? `IT IS SET IN "${here.where}" — every one of its shots has exactly these words as its WHERE, and nobody leaves.${o.seenAs ? ` The film has been here before: this place's picture was drawn from "${oneLine(o.seenAs).replace(/"/g, "'").slice(0, 240)}" — it is that same place, and only what that put in view is handled.` : ""}\n` : "") +
    before +
    (j < k - 1
      ? `IT DOES NOT END THE ${way === "acted" ? "FILM" : "STORY"}: nothing is settled for good, nobody says goodbye, no lesson is drawn — its last ${way === "acted" ? "line" : "sentence"} leaves open what ${unit.toLowerCase()} ${j + 2} picks up.\n`
      : `IT ENDS THE ${way === "acted" ? "FILM" : "STORY"}: what the plan has been heading for happens here, in its last ${way === "acted" ? "shots" : "scenes"}.\n`)
  );
}

/* ---- A TOLD STORY TO THE SECOND (the owner, 2026-12-15: "The how long meter goes into intervals of 8 on changing, but should be
 * to the second… Do it, get it done") ----
 * The slider of a told story counts SECONDS, not scenes. The seconds decide the scenes (toldScenesFor: one scene up to 15 s,
 * then about one every ten seconds) and each scene's share of the time (toldPerFor) — a `per` every function above already
 * takes, so the quote, the render time and the price follow the seconds picked. (One scene is quoted by ONE_SCENE_SECONDS
 * scaled by its pace — secondsFor — so its `per` is the one that makes that come to the seconds picked.) The writer is told
 * the seconds too (told-length.ts → toldBand: its words a scene, from the seconds a scene). */
export const TOLD_MIN_SECONDS = 8;
export const toldSecondsHeld = (s: unknown): number => Math.max(TOLD_MIN_SECONDS, Math.min(MAX_FILM_SECONDS, Math.round(Number(s) || TOLD_MIN_SECONDS)));
/** (PICTURES ARE PUNCHY — the owner, 2026-12-17: "1 pic every 4 seconds keep it punchy": a told story of still pictures gets one
 *  picture about every four seconds; a moving one keeps one scene up to 15 s, then about one every ten.) */
export const STILL_SECONDS_EACH = 4;
/** QUICK FORMATS (Facts, Top 5, Motivation) cut about every five seconds, not ten — "Facts about the deep sea", 2026-12-23: three pictures
 *  in thirty seconds; the owner: "Yes do that". The price is by the second, so it does not move. */
export const QUICK_SECONDS_EACH = 5;
export const toldScenesFor = (secs: number, still = false, quick = false): number => { const s = toldSecondsHeld(secs); return still ? Math.max(1, Math.round(s / STILL_SECONDS_EACH)) : quick ? Math.max(2, Math.round(s / QUICK_SECONDS_EACH)) : s <= 15 ? 1 : Math.max(2, Math.round(s / 10)); };
export const toldPerFor = (secs: number, scenes = toldScenesFor(secs)): number => {
  const s = toldSecondsHeld(secs);
  return scenes === 1 ? (s * SHOT_SECONDS.narrated) / ONE_SCENE_SECONDS : s / scenes;
};
/** The slider's positions: every second to a minute, every five to two minutes, every ten to five. */
export function toldSecondStops(): number[] {
  const out: number[] = [];
  for (let s = TOLD_MIN_SECONDS; s <= MAX_FILM_SECONDS; s += s < 60 ? 1 : s < 120 ? 5 : 10) out.push(s);
  if (out[out.length - 1] !== MAX_FILM_SECONDS) out.push(MAX_FILM_SECONDS);
  return out;
}

/* ONE ROOM, ONE NAME (2026-12-17 — the owner's Christmas basement, rounds 8 and 9: the writer set shots in "the basement among
 * the boxes" and "the basement corner by the shelves", and every new WHERE is drawn as a new room — the corner came out a
 * den). The room a WHERE names, its corners, ends and "by the…" left off: "the basement corner by the shelves" and "the
 * basement among the boxes" are both "the basement"; "the basement stairs" stays its own place. Two or more WHEREs naming the
 * same room become the first of them, word for word. Pure; FILM_ONE_ROOM=off: as written. */
const ROOM_TAIL = /\s*(?:,|—|–|-|\b(?:by|beside|among|amid|near|next to|under|underneath|behind|at|in front of|against|with|where|after|before|during|while|as)\b).*$/i;
const ROOM_PART = /\b(?:far |back |dark |shadowy |deep )?(?:corner|end|side|back|middle|centre|center|area|part|edge|wall)s?\b/gi;
export function roomOf(where: string): string {
  let s = String(where || "").toLowerCase().trim();
  s = s.replace(ROOM_TAIL, "");
  s = s.replace(ROOM_PART, "").replace(/\b(?:of|the)\s*$/i, "").replace(/\s+/g, " ").trim();
  return s.replace(/^(?:the|a|an)\s+/, "");
}
/** A PLACE BY ITS NAME (12-19 — a script written on the lean page: its WHERE is "Name: the few things in it"). roomOf above
 *  guesses the room out of prose and cuts at the first "at", "by", "with"…: "The house at night: the kitchen" and "The house at
 *  night: the upstairs hallway" were both "house", and the hallway's shots were rewritten into the kitchen; "Basement: concrete,
 *  stairs" and "Basement: concrete floor, the stairs, a shelf" stayed two places, each drawn as its own room. The name before
 *  the colon is the place (the time of day is not part of it), and two WHEREs of one name are ONE place — unless what
 *  follows names DIFFERENT ROOMS ("the kitchen", "the upstairs hallway"): then the name was the building. Sharing a word
 *  ("a window", "a table") never makes two rooms one. No colon: roomOf, as before. */
const ROOM_NOUN = /\b(kitchen|hall(?:way)?|corridor|landing|bed ?room|bath ?room|living ?room|dining ?room|basement|cellar|attic|garage|porch|yard|garden|drive ?way|office|study|den|nursery|closet|pantry|laundry(?: room)?|lobby|stair(?:s|well|case)?|roof|balcony|shed|barn|foyer|entry(?:way)?|waiting room|break ?room|store ?room|rest ?room|toilet|classroom|gym|cafeteria|elevator|parking (?:lot|garage))\b/gi;
const roomsIn = (things: string): string[] => [...new Set((String(things || "").toLowerCase().match(ROOM_NOUN) || []).map((x) => x.replace(/\s+/g, "").replace(/^stair.*$/, "stairs").replace(/^hall(?:way)?$/, "hall")))];
/** the longest a place's own words may be (film-engine.server.ts cuts a lean WHERE here too) */
export const PLACE_WORDS_MAX = 220;
// (…and "at midnight", "around 3 a.m." — the review, 12-19: "Laundromat at midnight" was the place "laundromat at", drawn twice)
const TIME_WORDS = /\b(?:late |early )?(?:(?:at|after|around|past|before|near|by)\s+(?:midnight|night|dawn|dusk|noon|sunset|sunrise|twilight|nightfall|daybreak|\d{1,2}(?::\d{2})?\s*[ap]\.?m\.?)|at night|by day|after dark|in the (?:morning|evening|afternoon|dark|night)|night|nighttime|evening|morning|afternoon|midnight|daytime|\d{1,2}(?::\d{2})?\s*[ap]\.?m\.?)(?![\p{L}])/giu;
/** The place's NAME as a key: its time of day left off ("The Laundromat at night" → "laundromat"). */
const nameKeyOf = (raw: string): string => String(raw || "").toLowerCase().replace(TIME_WORDS, " ").replace(/[^\p{L}\p{N}]+/gu, " ").replace(/^(?:the|a|an)\s+/, "").replace(/\s+/g, " ").trim().replace(/\s+(?:at|in|on|by|after|around|past|before)$/, "");
// (…and the colon that ends the NAME is never a time's own — the review, 12-19: "Diner at 2:15 a.m.: a long counter" was the
//  place "diner at 2", drawn apart from "Diner at night")
function splitPlace(where: string): { name: string; things: string; raw: string } | null {
  const w = String(where || "").trim();
  const c = /:(?!\d)/.exec(w);
  const i = c ? c.index : -1;
  if (i < 1 || i > 60) return null;
  const raw = w.slice(0, i).trim();
  const name = nameKeyOf(raw);
  return name ? { name, things: w.slice(i + 1).trim(), raw } : null;
}
export function placeNameOf(where: string): { name: string; things: string } | null {
  const p = splitPlace(where);
  return p ? { name: p.name, things: p.things } : null;
}
/** Day or night, as a place's words say it (the rule of film-series.ts → lightOf, kept here so this file stays light) — never
 *  from furniture: "a night table", "a nightstand", "a night-light" (the review, 12-19, places-13). */
export const lightIn = (w: string): "night" | "day" | "" => {
  const t = String(w || "").replace(/\s+/g, " ").replace(/\bnight[\s-]?(?:tables?|stands?|lights?|lamps?|shirts?|gowns?|caps?)\b/gi, " ");
  const night = /\b(?:night|nighttime|midnight|after dark|moonlit|moonlight|[0-4](?::\d{2})?\s?a\.?m|(?:9|10|11)(?::\d{2})?\s?p\.?m)\b/i.test(t);
  const day = /\b(?:morning|dawn|sunrise|noon|midday|afternoon|daylight|daytime|sunlit|sunny|(?:[5-9]|1[01])(?::\d{2})?\s?a\.?m|(?:12|[1-5])(?::\d{2})?\s?p\.?m)\b/i.test(t);
  return night && !day ? "night" : day && !night ? "day" : "";
};
/** The words a NAME says its time with, to give a place drawn from a wording that names none ("Laundromat" + "…at night"). */
const timePhraseOf = (raw: string, light: string): string => {
  const m = String(raw || "").match(TIME_WORDS);
  const t = (m && m[0] ? m[0] : "").replace(/\s+/g, " ").trim().toLowerCase();
  if (!t) return "";
  if (/^(?:at|after|around|past|before|near|by|in|late|early)\b/.test(t)) return t;
  if (/\d/.test(t) || /^(?:midnight|noon|dawn|dusk)$/.test(t)) return `at ${t}`;
  if (/^(?:morning|afternoon|evening)$/.test(t)) return `in the ${t}`;
  return light === "night" ? "at night" : light === "day" ? "by day" : "";
};
const PREP_TAIL = /\s+(?:of|in|on|at|by|with|along|across|over|under|near|beside|behind|against|from|to|into|onto|through|between|above|below|outside|inside|around|beneath|underneath|next|facing|toward|towards|where|that|which)\b.*$/i;
const ROW_OF = /^(?:(?:a|an|the|one|two|three|some|several|few|long|short|tall|neat|messy)\s+)*(?:row|line|pile|stack|pair|set|couple|bunch|heap|bank|rack|shel(?:f|ves)|string|box|crate|tangle)s?\s+of\s+/i;
/** A LATER STATE written after the thing — "the bulb out", "the window boarded up", "a back door standing open", "the TV off"
 *  (the review, 12-19, places-8). Only at the very end of the item when it is a direction word ("the shutters down"); never
 *  "open wooden stairs up to the hall". */
const STATE_PRE = "(?:(?:is|are|now|left|still|hanging|standing|swinging|lying|wide|half|all)\\s+)*";
const STATE_CORE = "(?:open(?:ed)?|ajar|shut|closed|dark|dim|unlit|dead|blown(?:\\s+out)?|boarded(?:\\s+up)?|emptied|empty|drawn|broken|shattered|smashed(?:\\s+in)?|overturned|toppled|tipped(?:\\s+over)?|knocked(?:\\s+over)?|fallen|torn(?:\\s+down)?|ripped|spilled|spilt|scattered|gone|missing|moved|unplugged|switched\\s+(?:off|on)|turned\\s+(?:off|on|over))";
const STATE_MID = new RegExp(`\\s+${STATE_PRE}${STATE_CORE}$`, "i");
const STATE_END = new RegExp(`\\s+${STATE_PRE}(?:${STATE_CORE}|out|off|on|down|up|lit)$`, "i");
/** What only happened LATER, whatever it is written after: "wet footprints across the carpet", "broken glass", "a puddle". */
const EVENT_THING = /\b(?:(?:foot|hand|paw|boot|shoe)\s?prints?|blood\w*|bod(?:y|ies)|corpses?|puddles?|stains?|smears?|claw\s+marks?|scratch(?:es|\s+marks?)?|scuff\s+marks?|debris|shards?|wreckage|mess(?!\s+hall)|trails?\s+of)\b/i;
const EVENT_ADJ = /\b(?:shattered|smashed|broken|overturned|toppled|upturned|knocked[- ]over|tipped[- ]over|spilled|spilt|scattered|torn|ripped|bloody|bloodied|blood[- ]?stained|wet|muddy|soaked|burnt|burned|charred|kicked[- ]in|slashed|dented|ransacked)\b/i;
/** A word in -ing that is a THING ("a ceiling", "a railing"), never how something stands ("a van parked", "a coat hanging"). */
const ING_NOUNS = new Set(["ceiling", "railing", "painting", "building", "landing", "awning", "wiring", "piping", "lighting", "flooring", "siding", "swing", "ring", "string", "wing", "spring", "sling", "clothing", "bedding", "stocking", "molding", "moulding", "opening", "lining", "carpeting", "padding", "plumbing", "shelving", "seating", "fencing", "paneling", "panelling", "tiling", "matting", "netting", "stuffing", "drawing", "thing", "something", "nothing", "everything", "evening", "morning", "ending", "pudding", "earring", "offering", "sapling", "casing", "housing", "decking", "trimming", "scaffolding", "bunting", "frosting", "topping", "filling", "dressing", "wedding", "icing", "king"]);
/** A room or a side in front of a thing that makes it ANOTHER thing: a kitchen door is not the garage door (places-10). */
const MOD_WORDS = new Set(["kitchen", "garage", "bedroom", "bathroom", "basement", "cellar", "attic", "closet", "pantry", "hall", "hallway", "porch", "patio", "deck", "yard", "garden", "office", "front", "back", "rear", "side", "main", "upstairs", "downstairs", "top", "bottom", "left", "right", "screen", "storm", "sliding", "french", "trap", "barn", "shed", "car", "truck", "van", "elevator", "fire", "emergency", "service", "stage", "shop", "store", "toilet", "shower", "oven", "fridge", "freezer", "refrigerator", "cabinet", "bedside", "living", "dining", "laundry", "cupboard", "wardrobe", "balcony", "exit", "entrance"]);
const VES = new Map([["shelves", "shelf"], ["leaves", "leaf"], ["knives", "knife"], ["halves", "half"], ["loaves", "loaf"], ["wolves", "wolf"], ["calves", "calf"], ["scarves", "scarf"], ["hooves", "hoof"], ["thieves", "thief"], ["wives", "wife"], ["lives", "life"]]);
/** One of a word: "shelves" → shelf, "boxes" → box, "benches" → bench, "bodies" → body, "dryers" → dryer, "stoves" → stove. */
const sing = (x: string): string => VES.get(x) || x.replace(/ies$/, "y").replace(/(?<=(?:ss|x|z|ch|sh))es$/, "").replace(/(?<![su])s$/, "");
const SMALL = new Set(["the", "a", "an", "and", "of", "in", "on", "at", "with", "to", "by", "one", "two", "its", "his", "her", "their", "old", "big", "small", "few", "some"]);
// (a TV and a PC are things too — the review, 12-19: a two-letter thing could never be told apart or added)
const contentWords = (t: string): string[] => [...new Set(String(t || "").toLowerCase().split(/[^\p{L}\p{N}]+/u).filter((x) => (x.length > 2 || x === "tv" || x === "pc") && !SMALL.has(x)).map(sing))];
type Thing = { head: string; mod: string; state: boolean; event: boolean; plain: string };
/** One thing of a place's list: what it IS (its last word before "in", "by", "along"… and before how it stands — "a white van
 *  parked across the street" → van; "a row of dryers along the wall" → dryer), the room or side word in front of it ("kitchen"
 *  door), whether the list gives a later STATE of it, and the thing without that state ("a back door standing open" → "a back
 *  door"). */
function thingIn(item: string): Thing {
  const raw = String(item || "").replace(/\s+/g, " ").trim().replace(/[.;:]+$/, "");
  const lower = raw.toLowerCase();
  const noRow = lower.replace(ROW_OF, "");
  const pre = lower.length - noRow.length;
  const core = noRow.replace(PREP_TAIL, "");
  const st = STATE_END.exec(noRow) || STATE_MID.exec(core);
  const phrase = st ? noRow.slice(0, st.index) : core;
  let words = phrase.replace(PREP_TAIL, "").replace(/\s+(?:up|down|out|off|back|over|away|aside|apart)$/, "").split(/[^\p{L}\p{N}'’]+/u).filter(Boolean);
  const content = (ws: string[]) => ws.filter((x) => (x.length > 2 || x === "tv" || x === "pc") && !SMALL.has(x));
  while (words.length > 1 && /^[a-z]{3,}(?:ing|ed)$/.test(words[words.length - 1]) && !ING_NOUNS.has(words[words.length - 1]) && content(words.slice(0, -1)).length) words = words.slice(0, -1);
  const head = sing(words[words.length - 1] || "");
  const prev = words.length > 1 ? words[words.length - 2] : "";
  return { head, mod: MOD_WORDS.has(prev) ? prev : "", state: !!st, event: EVENT_THING.test(phrase) || EVENT_ADJ.test(phrase), plain: st ? raw.slice(0, pre + st.index).replace(/[\s,;:]+$/, "") : raw };
}
const sameThing = (a: Thing, b: Thing): boolean => !!a.head && a.head === b.head && (!a.mod || !b.mod || a.mod === b.mod);
const itemsOf = (things: string): string[] => String(things || "").split(/[,;]+/).map((x) => x.replace(/\s+/g, " ").trim().replace(/\.$/, "")).filter(Boolean);
/** How many of the smaller list's things the other has too (by what each thing IS — words like "white" or "onto" are no
 *  thing: the review, 12-19, places-3). */
const shared = (a: ReadonlyArray<Thing>, b: ReadonlyArray<Thing>): { n: number; frac: number } => {
  const A = a.filter((t) => t.head), B = b.filter((t) => t.head);
  if (!A.length || !B.length) return { n: 0, frac: 0 };
  const n = B.filter((x) => A.some((y) => y.head === x.head)).length;
  return { n, frac: n / Math.min(A.length, B.length) };
};
const ROOM_END = new RegExp(`(?:^|\\s)(?:${ROOM_NOUN.source})$`, "i");
const LEAD_NOT = new Set(["stair", "stairs", "steps", "staircase", "stairway", "closet", "pantry", "toilet", "shed", "landing"]);
const EXTRA_ROOMS = /^(?:bridge|cockpit|cabin|airlock|morgue|vault|lab|laboratory|chapel|library|studio|kitchenette|sauna|crypt|tomb|loft|cellblock|er|icu|nave|sanctuary|lounge|parlou?r|auditorium|theat(?:er|re)|ballroom|gymnasium|canteen|dormitory|dorm|showroom|warehouse|reception)$/;
const ROOM_TAILWORD = /^(?:room|bay|deck|ward|cell|suite|chamber|quarters|wing)$/;
/** THE ROOM A WORDING LEADS WITH: its first thing, when that thing IS a room — "the kitchen", "a small kitchen", "kitchen",
 *  "the upstairs hallway", "Mei's bedroom", "the break room", "the ER" — in its own words, so "the dining hall" is not "the
 *  main hallway" and Mei's bedroom is not Omar's (the review, 12-19, places-1, 2, 4). Never the place's own name ("Kitchen:
 *  the kitchen…", "Parking garage: the garage"), and never what a room's list names first as a thing in it: the stairs, a
 *  closet, a pantry, a shed. */
const leadRoomOf = (name: string, things: string): string => {
  const first = (String(things || "").split(/[,;]/)[0] || "").toLowerCase().replace(/\s+/g, " ").trim().replace(/[.:]+$/, "");
  const det = /^(?:the|a|an|one|this|that|our|my|his|her|their|its)\s+/.exec(first);
  const art = det ? det[0].trim() : "";
  const words = first.slice(det ? det[0].length : 0).replace(PREP_TAIL, "").trim().split(/\s+/).filter(Boolean);
  if (!words.length || words.length > 4) return "";
  const one = words[words.length - 1], two = words.slice(-2).join(" ");
  if (LEAD_NOT.has(one)) return "";
  // (…the room word is what the thing IS — "the garage door" is a door)
  const listed = ROOM_END.test(two) || ROOM_END.test(one) || (/room$/.test(one) && one.length > 4);
  const named = (art === "" || art === "the" || /['’]s$/.test(words[0])) && (EXTRA_ROOMS.test(one) || (words.length > 1 && ROOM_TAILWORD.test(one)));
  if (!listed && !named) return "";
  const nameWords = new Set(String(name || "").split(" "));
  if (words.every((x) => nameWords.has(x))) return "";
  return words.join(" ");
};
/** One room in two wordings of it: "the upstairs hallway" and "a long upstairs hallway" — one's words are all the other's. */
const sameLead = (a: string, b: string): boolean => { const A = a.split(" "), B = b.split(" "); return A.every((x) => B.includes(x)) || B.every((x) => A.includes(x)); };
export function oneRoomOneName<S extends { where?: string }>(scenes: ReadonlyArray<S>, env: Record<string, string | undefined> = process.env, o: { /** a script written on the lean page: a place is its NAME before the colon */ byName?: boolean; /** WHEREs an earlier pass already settled (film-engine.server.ts — before the head writer): each is a place of its own, never joined to another, so the places read are the places filmed (the review, 12-19, places-5) */ fixed?: ReadonlySet<string> } = {}): { scenes: S[]; merged: string[] } {
  if (env.FILM_ONE_ROOM === "off") return { scenes: scenes.slice(), merged: [] };
  const first = new Map<string, string>();
  const merged: string[] = [];
  // (BY NAME: the places first — one group a name, and a later wording's NEW things join the first wording, so the one WHERE
  //  the place is drawn from has everything the script ever says is in it: "…a folding table" + "…a big front window". The
  //  window the story needs is in the room's picture.)
  // (…and what tells two places of one name apart — the review, 12-19, places-1 to 11: never day with night; two rooms a
  //  building leads with are two places, by the rooms' own words; a wording that leads with a room joins one that names none
  //  only when they share two things and more than half; a wording goes to the place of its name it shares the MOST things
  //  with, then the one filmed nearest before it; the time a joining wording names is carried into the WHERE drawn; and only
  //  a THING joins — a new one, by what it is — never what happened later: the bulb out, the footprints, the window boarded
  //  up. A WHERE with no colon joins the place of its name.)
  type Group = { first: string; name: string; things: Thing[]; words: string[]; items: string[]; lead: string; light: string; phrase: string; last: number; fixed: boolean };
  const byName = !!o.byName && env.FILM_PLACE_BY_NAME !== "off";
  const fixed = o.fixed ? new Set([...o.fixed].map((x) => String(x || "").trim())) : null;
  const groups: Group[] = [];
  const groupOf: Array<Group | null> = scenes.map(() => null);
  if (byName) scenes.forEach((s, i) => {
    const w = String(s.where || "").trim();
    const p = splitPlace(w);
    if (!p) return;
    const mine = itemsOf(p.things).map(thingIn);
    const lead = leadRoomOf(p.name, p.things);
    const light = lightIn(w);
    const isFixed = !!fixed && fixed.has(w);
    let g: Group | undefined;
    if (isFixed) g = groups.find((x) => x.fixed && x.first === w);
    else {
      let score = -1;
      for (const x of groups) {
        if (x.name !== p.name || (x.light && light && x.light !== light)) continue;
        const sh = shared(x.things, mine);
        const ok = x.lead && lead ? sameLead(x.lead, lead) : x.lead || lead ? sh.n >= 2 && sh.frac > 0.5 : true;
        if (!ok) continue;
        const sc = sh.n * 100000 + x.last;
        if (sc > score) { score = sc; g = x; }
      }
    }
    if (!g) { groups.push({ first: w, name: p.name, things: mine.filter((t) => !!t.head), words: contentWords(p.things), items: [], lead, light, phrase: light ? timePhraseOf(p.raw, light) : "", last: i, fixed: isFixed }); groupOf[i] = groups[groups.length - 1]; return; }
    groupOf[i] = g;
    g.last = i;
    if (!g.light && light) { g.light = light; g.phrase = timePhraseOf(p.raw, light); }
    if (w === g.first) return;
    for (const item of itemsOf(p.things)) {
      const t = thingIn(item);
      if (!t.head || t.event || g.things.some((x) => sameThing(x, t))) continue;
      const text = t.state ? t.plain : item;
      const cw = contentWords(text);
      // (a light written dark or out is the light's state, not a thing: "the lights out" adds nothing)
      if (!cw.length || !cw.some((y) => !g!.words.includes(y)) || (t.state && cw.length === 1 && /^(?:light|lamp|bulb)$/.test(cw[0]))) continue;
      if (`${g.first}, ${[...g.items, text].join(", ")}`.length > PLACE_WORDS_MAX) continue;
      g.items.push(text); g.things.push(t); g.words.push(...cw);
    }
  });
  // (a WHERE with no colon — "Laundromat" — is the place of that name, the one filmed nearest before it: places-11)
  if (byName) scenes.forEach((s, i) => {
    const w = String(s.where || "").trim();
    if (groupOf[i] || !w || splitPlace(w)) return;
    const name = nameKeyOf(w), light = lightIn(w);
    const cands = groups.filter((x) => x.name === name && !(x.light && light && x.light !== light));
    if (!cands.length) return;
    const lastBefore = (x: Group) => { for (let j = i - 1; j >= 0; j--) if (groupOf[j] === x) return j; return -1; };
    groupOf[i] = cands.slice().sort((a, b) => lastBefore(b) - lastBefore(a))[0];
  });
  const wholeOf = (g: Group): string => {
    const p = splitPlace(g.first);
    if (!p) return g.first;
    const lit = !!g.phrase && !lightIn(g.first);
    if (!g.items.length && !lit) return g.first;
    const own = p.things.replace(/[\s.,;:]+$/, "");
    const items = g.items.slice();
    const make = () => `${lit ? `${p.raw} ${g.phrase}` : p.raw}: ${[own, ...items].filter(Boolean).join(", ")}`;
    let whole = make();
    while (whole.length > PLACE_WORDS_MAX && items.length) { items.pop(); whole = make(); }
    return whole;
  };
  const wholes = new Map(groups.map((g) => [g, wholeOf(g)] as const));
  const out = scenes.map((s, i) => {
    const w = String(s.where || "").trim();
    const g = groupOf[i];
    if (g) {
      const whole = wholes.get(g) || g.first;
      if (whole === w) return s;
      if (!merged.includes(`"${w}" → "${whole}"`)) merged.push(`"${w}" → "${whole}"`);
      return { ...s, where: whole };
    }
    const room = roomOf(w);
    if (!w || !room) return s;
    const name = first.get(room);
    if (!name) { first.set(room, w); return s; }
    if (name === w) return s;
    if (!merged.includes(`"${w}" → "${name}"`)) merged.push(`"${w}" → "${name}"`);
    return { ...s, where: name };
  });
  return { scenes: out, merged };
}
