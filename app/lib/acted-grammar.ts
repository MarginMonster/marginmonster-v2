/* THE FILM'S GRAMMAR — what an acted film can be CUT from, beyond two people talking (2026-12-01).
 *
 * The owner sent a two-minute horror short made on another tool ("The Thursday Night Nurse") — "easily the best AI
 * movie I have ever seen. We need to top this". Looked at frame by frame, what it has that our acted films did not is
 * not a better picture model. It is COVERAGE and RESTRAINT:
 *   · it OPENS on a held wide in which nobody speaks for a long time;
 *   · it cuts to THINGS with nobody in the frame — a clock reading 2:30, an empty pillow, a note in a hand — and the
 *     clock is the same clock every time;
 *   · it holds on a FACE that says nothing while the camera creeps in;
 *   · somebody RUNS down a corridor with the camera behind her;
 *   · the thing it is about is never shown: a sound, a stare, an empty bed;
 *   · and at the last second THE LIGHTS GO OUT.
 * Our engine made one kind of shot — the two of them, one speaking — plus a single and an over-the-shoulder, both of
 * which needed a line. A horror film had a line in every shot but the last.
 *
 * So a scene of a treatment may now be a BEAT (all of it optional and additive: a treatment written before today has
 * none of these fields and is filmed exactly as it was, and so is any film with ACTED_GRAMMAR=off):
 *   beat "insert"  a thing, nobody in frame, ~3 s, drawn from its place's own picture; a `thing` named twice is drawn
 *                  from its first picture, so it stays the same object (the motif);
 *   beat "react"   a silent close-up of one of the two, a slow push-in, the mouth closed;
 *   beat "hold"    the two in the place, nobody speaks, one slow action, up to 12 s — it may open the film;
 *   beat "move"    one of the two walks or runs away through the place, the camera following behind;
 *   button "blackout" (on the LAST scene; a horror film's or a thriller's only) — the lights go out on the last second.
 * …and the writer is told that a horror film's threat is FELT before it is seen, and — with more than two people
 * chosen — that each PLACE has its own two.
 *
 * Everything here is pure (tests/acted-grammar.test.ts). film-dialogue.server.ts films it; film-engine.server.ts
 * tells the writer. Never a kids' format (grammarFor), never a cartoon or a drawn film (their pictures are not
 * photographed, and none of this was drawn in their styles). */
import { CAMERA_IS_DEALT, LINE_IN_EVERY_SHOT, LINE_IN_EVERY_SHOT_BUT_THE_LAST, SEEN_AT_THE_END, SOME_SHOTS_SILENT, TWO_ALWAYS, clipEvent, silentRules, wordless, type ClipNotes } from "./acted-staging.ts";
import { figureIn, storyIsLow } from "./acted-staging.ts";
import { fitClipPrompt, type ClipRules } from "./clip-prompt.ts";
// (the sixth film's length — a spoken shot is as long as its line, as the engine sizes it: lengthFitOn, filmSeconds)
import { SILENT_SHOT_SECONDS } from "./acted-staging.ts";
// (…and a shot that OPENS ON A SOUND runs that much longer: acted-staging.ts → heardIn, HEARD_FIRST_SECONDS — heardShots)
import { HEARD_FIRST_SECONDS, heardIn, sceneEvent } from "./acted-staging.ts";
// (round 5's repair: a role's word said as a thing's — "the guest ledger" — one list, read the same by the engine and the renderer)
import { ROLE_AS_THING_WORDS } from "./acted-staging.ts";
// (round 6's repair: whose words restyle whose hair, clause by clause — the figure named by two of its name's words)
import { figureNamedIn } from "./acted-staging.ts";
// (round 12: the sighting's own pose — acted-staging.ts → sightPose; sightAsk, below)
import { sightPose, type SightPose } from "./acted-staging.ts";
import { estimateSpeakSeconds } from "./speech-meter.ts";

/** THE ONE SWITCH. ACTED_GRAMMAR=off: every acted film is written and made exactly as it was on 2026-11-30. */
export const grammarOn = (env: Record<string, string | undefined> = process.env): boolean => (env.ACTED_GRAMMAR || "").trim().toLowerCase() !== "off";

/** The genres whose films may end on a BUTTON — never a comedy, a romance, a moral tale or anything for children. */
export const BUTTON_GENRES: readonly string[] = ["horror", "thriller"];

/** WHICH PIECES A FORMAT GETS. `beats`: the insert, the silent close-up, the long hold and the move — photographed
 *  acted films only. `button`: BUTTON_GENRES. `restraint`: the horror film's threat is felt before it is seen.
 *  `pairs`: more than two people may be chosen, two to a place. A kids' format, a sung one and a film that is not
 *  acted get NONE of them, whatever the switch says. */
export function grammarFor(tmpl: { key?: string | null; dialogue?: boolean; childSafe?: boolean; cartoon?: boolean; drawn?: boolean; sing?: boolean; sung?: boolean } | null | undefined, env: Record<string, string | undefined> = process.env): { on: boolean; beats: boolean; button: boolean; restraint: boolean; pairs: boolean } {
  const on = grammarOn(env) && !!tmpl && !!tmpl.dialogue && !tmpl.childSafe && !tmpl.sing && !tmpl.sung;
  const key = String(tmpl?.key || "");
  // (beats are filmed only in a STAGED film — film-dialogue.server.ts → beatsOn — so with ACTED_STAGING=off the writer
  //  is not asked for them either)
  return { on, beats: on && !tmpl!.cartoon && !tmpl!.drawn && (env.ACTED_STAGING || "").trim().toLowerCase() !== "off", button: on && BUTTON_GENRES.includes(key), restraint: on && key === "horror", pairs: on };
}

/* ───────────────────────── THE BEATS ───────────────────────── */

export type Beat = "insert" | "react" | "hold" | "move";
export const BEATS: readonly Beat[] = ["insert", "react", "hold", "move"];
/** What a scene may carry (film-engine.server.ts → FilmScene has the same optional fields). */
export type BeatScene = { visual?: string | null; caption?: string | null; where?: string | null; beat?: string | null; who?: ReadonlyArray<string | null | undefined> | null; secs?: number | null; thing?: string | null; reads?: string | null; button?: string | null };

const one = (s: unknown): string => (typeof s === "string" ? s : "").replace(/\s+/g, " ").trim();
/** (no quotation mark of any kind: this engine SPEAKS any quoted text it is handed — acted-staging.ts → NOBODY_SPEAKS) */
const noQuotes = (s: string): string => s.replace(/["“”«»„‟‹›‘‚‛`´]/g, "").replace(/(?<![\p{L}\p{N}])['’]|['’](?![\p{L}\p{N}])/gu, "");
const nameKey = (n: unknown): string => { const w = one(n).toLowerCase().replace(/[^\p{L}\p{N} ]/gu, " ").split(/\s+/).filter(Boolean); return w.find((x) => x !== "the") || w[0] || ""; };

/** NEVER GORY, AND A WEAPON IS NEVER USED ON A PERSON: an insert of a wound, of blood or of a body is not filmed. */
const NOT_SHOWN = /\b(?:blood(?:y|ied|stained)?|bleed(?:s|ing)?|wound(?:s|ed)?|gore|gory|guts|entrails|corpse|cadaver|dead body|severed|dismembered|mutilat\w*|stab(?:s|bed|bing)?|slit|slash(?:es|ed|ing)?|impal\w*|decapitat\w*|bullet hole|gunshot)\b/i;
export const insertSafe = (thing: unknown): boolean => !NOT_SHOWN.test(one(thing));

/** What an insert's object may READ: a TIME or a short NUMBER, as a clock or a phone shows it ("2:30") — the only
 *  writing a film shows. (A test draw, 2026-12-01, got a red LED clock's 2:30 exact; words and handwriting are not
 *  proven, so a note is "handwriting that cannot be read".) */
export function readsOf(v: unknown): string {
  // (a clock time written "2:30 AM" is the time 2:30 — the am/pm goes, the digits stay; thrown away whole, the film's
  //  motif clock was drawn with nothing legible on it)
  const r = noQuotes(one(v)).replace(/\s*[ap]\.?m\.?$/i, "").replace(/\s+/g, "");
  return /^\d[\d:.\-/]{0,5}$/.test(r) ? r : "";
}

/** IS THIS SCENE A BEAT — and which? Only a scene NOBODY SPEAKS IN can be one (a caption with words in it is a spoken
 *  shot, whatever else it carries: a maker who types a line into a beat gets a line), an insert needs its thing, and a
 *  thing that may not be shown is no insert. null: an ordinary shot, filmed as it always was. */
export function beatOf(scene: BeatScene | null | undefined): Beat | null {
  const b = one(scene?.beat).toLowerCase() as Beat;
  if (!scene || !BEATS.includes(b) || !wordless(scene.caption)) return null;
  if (b === "insert" && (!one(scene.thing) || !insertSafe(scene.thing) || !insertSafe(scene.visual))) return null;
  return b;
}

/** THE WRITER SCHEDULES EVERY SHOT'S SEED (the owner, 2026-12-01: "Writer should schedule the proper scene seeds"). A
 *  SPOKEN shot's `beat` says what picture its line is filmed from: "two" (both of the place's two in frame), "single"
 *  (the speaker alone, close) or "over" (over the listener's shoulder, the speaker's face to us). The engine draws
 *  exactly that; with no plan on the scene (every script written before today) or one that cannot be drawn there, it
 *  deals the cut by its own rule, as it always did. */
export type ShotPlan = "two" | "single" | "over";
export const SHOT_PLANS: readonly ShotPlan[] = ["two", "single", "over"];
export function shotPlanOf(scene: BeatScene | null | undefined): ShotPlan | null {
  const b = one(scene?.beat).toLowerCase() as ShotPlan;
  return !!scene && SHOT_PLANS.includes(b) && !wordless(scene.caption) ? b : null;
}

/** A beat's length in seconds: the least, the most, and what it is when the scene does not say. */
export const BEAT_SECONDS: Record<Beat, { min: number; max: number; usual: number }> = {
  insert: { min: 3, max: 4, usual: 3 },
  react: { min: 4, max: 8, usual: 5 },
  hold: { min: 5, max: 12, usual: 8 },
  move: { min: 5, max: 8, usual: 5 },
};
/** What the Length card counts every acted shot as (film-length.ts → SHOT_SECONDS.acted) — said again here so this file
 *  stays free of the page's bundle; tests/acted-grammar.test.ts holds the two to each other. */
export const BEAT_SHOT_SECONDS = 5.8;

/** HOW LONG EACH BEAT RUNS — AND THE FILM IS NEVER LONGER THAN ITS SLIDER SAID. The member chose a length; the card
 *  and the price count every shot as BEAT_SHOT_SECONDS. So all the beats of a film together may run no longer than
 *  that many shots would: a 3-second insert leaves 2.8 seconds on the table, and a hold may spend them. When the beats
 *  as written ask for more, the longest one that can still give gives a second, until they fit — every beat's least
 *  length is under a shot's, so they always do. Returns seconds by scene (0 for a scene that is no beat). */
export function beatSeconds(scenes: ReadonlyArray<BeatScene | null | undefined>, per = BEAT_SHOT_SECONDS): number[] {
  const kinds = scenes.map((s) => beatOf(s));
  const secs = scenes.map((s, i) => {
    const k = kinds[i];
    if (!k) return 0;
    const lim = BEAT_SECONDS[k];
    const asked = Math.round(Number(s?.secs));
    return Number.isFinite(asked) && asked > 0 ? Math.max(lim.min, Math.min(lim.max, asked)) : lim.usual;
  });
  const budget = Math.floor(kinds.filter(Boolean).length * per);
  for (;;) {
    const sum = secs.reduce((a, b) => a + b, 0);
    if (sum <= budget) break;
    let at = -1;
    for (let i = 0; i < secs.length; i++) { const k = kinds[i]; if (k && secs[i] > BEAT_SECONDS[k].min && (at < 0 || secs[i] > secs[at])) at = i; }
    if (at < 0) break;
    secs[at]--;
  }
  return secs;
}

/** A spoken shot, as it comes out of the cutting room: its take is trimmed to the line (measured on the first film made
 *  this way, 2026-12-01: seven spoken shots and a reveal in 39.5 s). */
export const SPOKEN_SHOT_SECONDS = 5;
/** THE FILM LANDS ON THE LENGTH ITS SLIDER SAID. beatSeconds keeps the beats UNDER their share; but spoken shots are
 *  trimmed to their lines, so that film ran 63.5 s of 75. What the spoken shots leave is given to the beats, a second
 *  at a time, the hold first, then the close-ups, then the inserts — each to its own most (BEAT_SECONDS) and no further;
 *  a film with no beats, or already long enough, is left as it is. `target` = shots × BEAT_SHOT_SECONDS. */
export function fillBeats(secs: ReadonlyArray<number>, scenes: ReadonlyArray<BeatScene | null | undefined>, target?: number, o: { /** ACTED_LENGTH_FIT (lengthFitOn — the default): every other shot is counted as long as it is cut (shotSeconds), and beats that would run the film long give their seconds back — fitBeats. false: as before */ fit?: boolean } = {}): number[] {
  if (o.fit ?? lengthFitOn()) return fitBeats(secs, scenes, target);
  const out = secs.slice();
  const kinds = scenes.map((s) => beatOf(s));
  const want = Math.floor(target && target > 0 ? target : scenes.length * BEAT_SHOT_SECONDS);
  let left = want - out.reduce((a, b, i) => a + (kinds[i] ? b : SPOKEN_SHOT_SECONDS), 0);
  const order: Beat[] = ["hold", "react", "move", "insert"];
  while (left > 0) {
    let gave = false;
    for (const k of order) for (let i = 0; i < out.length && left > 0; i++) if (kinds[i] === k && out[i] > 0 && out[i] < BEAT_SECONDS[k].max) { out[i]++; left--; gave = true; }
    if (!gave) break;
  }
  return out;
}

/* ---- THE SIXTH FILM'S LENGTH — THE FILM RUNS WHAT ITS SLIDER SAID, COUNTED AS IT IS CUT (2026-12-01) ----
 * "The Quiet of Bed Nine" was made at "13 shots ≈ 1:15" and ran 83.1 s: 10% long. fillBeats counted every spoken shot as
 * SPOKEN_SHOT_SECONDS (5 s — measured on the first film, whose lines were short) and gave the beats whatever that left, so its
 * hold, close-ups and inserts went to their most — while its spoken shots ran longer than 5 s. Measured on the sixth film
 * itself (its sound transcribed and its quiet found — scratchpad picture-round/writer-words): its lines 2 to 5 ran 18.5 s of
 * film (from the breath after line 1 to the breath after line 5) against 17.7 s of estimateSpeakSeconds — 0.2 s a shot more;
 * its lines 6 to 9, with the note's 4-second insert between them, about 25.2 s against 18.9 + 4 — 0.57 a shot more. A spoken
 * shot is its line's estimate and about 0.4 s (the 0.45 s breath the trim keeps after the last word, the lead-in a continuing
 * take keeps, less a dissolve's frames) — which is also film-length.ts's own 5.8 s for a line of 16.5 words. So, with
 * ACTED_LENGTH_FIT on (the default — off: fillBeats exactly as before):
 *   · every shot is counted the way it is cut: a beat its seconds, a spoken shot spokenShotSeconds, a shot with no line that
 *     is no beat SILENT_SHOT_SECONDS;
 *   · what that leaves under the slider's length goes to the beats as before, and what it runs OVER is taken back from them,
 *     a second at a time, the hold first, down to each beat's least (fitBeats);
 *   · the page's estimate of a script, the writer's check of it and the engine's beats are that ONE sum (filmSeconds);
 *   · the writer is told the clock — what each kind of shot runs, and the total to land within 5% (lengthFitBrief) — and a
 *     script still more than 8% long once its beats are at their least goes back ONCE for shorter lines (shorterPick,
 *     shorterAsk, takeShorter — film-engine.server.ts). */
/** THE SWITCH. Read where it is safe to (a page in the browser has no `process`). */
export const lengthFitOn = (env: Record<string, string | undefined> = typeof process !== "undefined" ? process.env : {}): boolean => (env.ACTED_LENGTH_FIT || "").trim().toLowerCase() !== "off";
/** What a spoken shot keeps beyond its line's own estimate (speech-meter.ts → estimateSpeakSeconds): measured, 0.2 to 0.57. */
export const SPOKEN_EXTRA_SECONDS = 0.4;
/** The most a spoken shot can run: the longest take (speech-meter.ts → CLIP_MAX_SECONDS). */
const SPOKEN_MOST = 10;
// (a line with no spaces between its words — Chinese, Japanese, Korean — cannot be counted in words: the shot is counted as before)
const UNCOUNTED = /[぀-ヿ㐀-鿿가-힯]/;
/** HOW LONG A SHOT WITH A LINE RUNS IN THE CUT — its line's estimate and SPOKEN_EXTRA_SECONDS, ten at most; a caption with no
 *  line, SILENT_SHOT_SECONDS; a line that cannot be counted in words, SPOKEN_SHOT_SECONDS. */
export function spokenShotSeconds(caption: unknown): number {
  const c = one(caption);
  if (wordless(c)) return SILENT_SHOT_SECONDS;
  const m = /^[^:]{1,40}:\s*([\s\S]*)$/.exec(c);
  const line = (m ? m[1] : c).trim();
  if (UNCOUNTED.test(line)) return SPOKEN_SHOT_SECONDS;
  return Math.round(Math.min(SPOKEN_MOST, estimateSpeakSeconds(line) + SPOKEN_EXTRA_SECONDS) * 100) / 100;
}
/** THE SPOKEN SHOTS THAT OPEN ON A SOUND (the repair of the sixth review's length, 2026-12-02 — the live radio script's "A low,
 *  even voice fills the speaker" and "The phone rings twice": film-dialogue.server.ts makes such a take heardSeconds long, the
 *  sound and then the line, and keeps its head — so on film it runs HEARD_FIRST_SECONDS more than its line, and the sum ran
 *  about 11% under what was cut). By scene: a shot with a line whose own words are a sound (acted-staging.ts → heardIn, with
 *  the script's own people: its speakers and every `who`; its words as the engine reads them — sceneEvent) and that the writer
 *  did not plan as a "single" (a single's take is told no sound first). */
export function heardShots(scenes: ReadonlyArray<BeatScene | null | undefined>): boolean[] {
  const names = new Set<string>();
  for (const s of scenes) {
    const m = /^([^:]{1,40}):/.exec(one(s?.caption));
    if (m && one(m[1])) names.add(one(m[1]));
    for (const w of Array.isArray(s?.who) ? s!.who! : []) if (one(w)) names.add(one(w));
  }
  let at = "";
  const places = scenes.map((s) => (at = one(s?.where).toLowerCase().slice(0, 60) || at));
  const visuals = scenes.map((s) => s?.visual), wheres = scenes.map((s) => s?.where);
  return scenes.map((s, i) => !!s && !wordless(s.caption) && shotPlanOf(s) !== "single" && !!heardIn(sceneEvent(visuals, places, wheres, i), [...names]));
}
/** EVERY SHOT THAT IS NOT A BEAT, AS IT IS CUT — spokenShotSeconds, and a shot that opens on a sound HEARD_FIRST_SECONDS more
 *  (heardShots), ten at most. By scene (a beat's entry is unused: its seconds are the beat's). */
export function cutShotSeconds(scenes: ReadonlyArray<BeatScene | null | undefined>): number[] {
  const heard = heardShots(scenes);
  return scenes.map((s, i) => { const t = spokenShotSeconds(s?.caption); return heard[i] ? Math.round(Math.min(SPOKEN_MOST, t + HEARD_FIRST_SECONDS) * 100) / 100 : t; });
}
/** fillBeats with ACTED_LENGTH_FIT: the beats as `secs` has them, and every other shot as it is cut; under the length, the
 *  beats take the rest (the hold first, each to its most); OVER it, they give seconds back (the hold first, each to its least).
 *  Within half a second of the length: as they are. */
export function fitBeats(secs: ReadonlyArray<number>, scenes: ReadonlyArray<BeatScene | null | undefined>, target?: number): number[] {
  const out = secs.slice();
  const kinds = scenes.map((s) => beatOf(s));
  // (ROUND 12 — THE OPENING HOLD IS NEVER PADDED — openHoldOn, below: shot 1's hold runs what it was written, OPEN_HOLD_MOST at
  //  most, and the fill passes it by)
  // (…THE REPAIR: nor is any other hold — the review found the freed seconds moved into the next hold: 13f's last hold before the
  //  reveal went 9 → 12 s, 13c's wordless sighting hold 8 → 10. The slack goes to the close-ups, moves and inserts, or the film
  //  runs short.)
  const opening = kinds[0] === "hold" && openHoldOn();
  if (opening && out[0] > OPEN_HOLD_MOST) out[0] = OPEN_HOLD_MOST;
  const want = Math.floor(target && target > 0 ? target : scenes.length * BEAT_SHOT_SECONDS);
  const cut = cutShotSeconds(scenes);
  let left = want - scenes.reduce((a, _s, i) => a + (kinds[i] ? out[i] || 0 : cut[i]), 0);
  const order: Beat[] = ["hold", "react", "move", "insert"];
  while (left >= 0.5) {
    let gave = false;
    for (const k of order) for (let i = 0; i < out.length && left >= 0.5; i++) if (kinds[i] === k && !(opening && k === "hold") && out[i] > 0 && out[i] < BEAT_SECONDS[k].max) { out[i]++; left--; gave = true; }
    if (!gave) break;
  }
  while (left <= -0.5) {
    let took = false;
    for (const k of order) for (let i = 0; i < out.length && left <= -0.5; i++) if (kinds[i] === k && out[i] > BEAT_SECONDS[k].min) { out[i]--; left++; took = true; }
    if (!took) break;
  }
  return out;
}
/** THE ONE SUM — how long each shot of a script runs in the cut, and the whole (to a tenth), against the length its slider
 *  said (`target`: shots × BEAT_SHOT_SECONDS, as fillBeats). The page's estimate, the writer's check and the engine's beats. */
export function filmSeconds(scenes: ReadonlyArray<BeatScene | null | undefined>, o: { target?: number } = {}): { shots: number[]; total: number; target: number } {
  const kinds = scenes.map((s) => beatOf(s));
  const beats = fitBeats(beatSeconds(scenes), scenes, o.target);
  const cut = cutShotSeconds(scenes);
  const shots = scenes.map((_s, i) => (kinds[i] ? beats[i] : cut[i]));
  return { shots, total: Math.round(shots.reduce((a, b) => a + b, 0) * 10) / 10, target: Math.floor(o.target && o.target > 0 ? o.target : scenes.length * BEAT_SHOT_SECONDS) };
}
/** …and the script as WRITTEN — its beats at their own seconds (beatSeconds), nothing fitted: what the writer handed in. */
export function writtenSeconds(scenes: ReadonlyArray<BeatScene | null | undefined>): number {
  const kinds = scenes.map((s) => beatOf(s));
  const beats = beatSeconds(scenes);
  const cut = cutShotSeconds(scenes);
  return Math.round(scenes.reduce((a, _s, i) => a + (kinds[i] ? beats[i] : cut[i]), 0) * 10) / 10;
}
/** THE BEATS' SECONDS, WRITTEN INTO THE SCRIPT as they will be filmed (fitBeats) — so the storyboard shows what is made.
 *  `changed`: the shots whose "secs" moved. */
export function fitBeatSecs<T extends BeatScene>(scenes: ReadonlyArray<T>, o: { target?: number } = {}): { scenes: T[]; changed: number[] } {
  const kinds = scenes.map((s) => beatOf(s));
  // (…written in AGAIN until fitting them once more moves nothing: beatSeconds' budget trims the longest beat first and fitBeats
  //  gives back in film order, so one write could land on seconds the engine — fitting the written script again — films
  //  otherwise: the board said 7/6/6 and the film was cut 6/7/6. Three rounds were the most any of 3,911 scripts needed.)
  let now: T[] = scenes.slice();
  for (let round = 0; round < 6; round++) {
    const beats = fitBeats(beatSeconds(now), now, o.target);
    let moved = false;
    now = now.map((s, i) => { if (!kinds[i] || Number(s.secs) === beats[i]) return s; moved = true; return { ...s, secs: beats[i] } as T; });
    if (!moved) break;
  }
  const changed = scenes.map((s, i) => (kinds[i] && Number(s.secs) !== Number(now[i].secs) ? i : -1)).filter((i) => i >= 0);
  return { scenes: scenes.map((s, i) => (changed.includes(i) ? now[i] : s)), changed };
}
/** What a line of so many words runs in the cut — a line as the writer writes one (a pause every six words, a full stop). */
export const lineSeconds = (words: number): number => spokenShotSeconds(`A: ${Array.from({ length: Math.max(1, Math.round(words)) }, (_, j) => (j % 6 === 5 ? "word," : "word")).join(" ").replace(/,$/, "")}.`);
/** THE CLOCK, said to the writer of an acted film with the beats (ACTED_LENGTH_FIT): the real seconds of each kind of shot, and
 *  the total to land within 5% — the whole film's, or (`size` shots from shot `from` + 1) one scene's share of it. */
export function lengthFitBrief(o: { shots: number; from?: number; size?: number }): string {
  const n = Math.max(1, Math.round(Number(o.shots) || 0));
  const all = Math.floor(n * BEAT_SHOT_SECONDS);
  const win = (x: number): string => `${Math.round(x * 0.95)} to ${Math.round(x * 1.05)}`;
  const k = Math.round(Number(o.size) || 0);
  const scene = k > 0 && k < n;
  const a = Math.max(0, Math.round(Number(o.from) || 0)) + 1;
  const mine = Math.round(k * BEAT_SHOT_SECONDS);
  const lead = scene
    ? `THE CLOCK — this film is timed shot by shot exactly as it will be cut: all of it comes to about ${all} seconds, and THIS scene (${k === 1 ? `shot ${a}` : `shots ${a} to ${a + k - 1}`}) to about ${mine} of them (${win(mine)}).`
    : `THE CLOCK — this film is timed shot by shot exactly as it will be cut, and all of it comes to about ${all} seconds (${win(all)}).`;
  return `${lead} A shot with a line runs as long as the line takes to say, plus a breath: 12 words ≈ ${lineSeconds(12).toFixed(1)} seconds, 15 words ≈ ${lineSeconds(15).toFixed(1)}, 18 words ≈ ${lineSeconds(18).toFixed(1)}. A "hold" runs its "secs" (${BEAT_SECONDS.hold.min} to ${BEAT_SECONDS.hold.max}), a silent close-up ("react") ${BEAT_SECONDS.react.min} to ${BEAT_SECONDS.react.max}, a "move" ${BEAT_SECONDS.move.min} to ${BEAT_SECONDS.move.max}, an "insert" ${BEAT_SECONDS.insert.min} to ${BEAT_SECONDS.insert.max}, and any other shot with no line ${SILENT_SHOT_SECONDS}. Add ${scene ? "this scene's" : "your"} shots up before you answer and land inside that window: when it comes out long, take words out of the longest lines first, then seconds off the holds — never a shot; when it comes out short, a hold may run longer.`;
}
/** The three lengths a line that must be shorter is asked for, in spoken words. */
export const SHORTER_VERSIONS: readonly [number, number, number] = [10, 12, 14];
const saidOf = (caption: unknown): { name: string; said: string } => { const c = one(caption); const m = /^([^:]{1,40}):\s*([\s\S]*)$/.exec(c); return m ? { name: m[1].trim(), said: m[2].trim() } : { name: "", said: c }; };
const wordsIn = (s: string): number => (s.match(/\S+/g) || []).length;
/** WHICH LINES GO BACK SHORTER — the longest spoken ones first, until what they could give (each down to the shortest version
 *  asked for) covers `over` seconds. A line already that short, or one that cannot be counted, never goes. In film order. */
export function shorterPick(captions: ReadonlyArray<string | null | undefined>, over: number): number[] {
  if (!(over > 0)) return [];
  const floor = lineSeconds(SHORTER_VERSIONS[0]);
  const rows = captions.map((c, i) => ({ i, said: saidOf(c).said, secs: wordless(c) ? 0 : spokenShotSeconds(c) }))
    .filter((r) => r.secs > 0 && !UNCOUNTED.test(r.said) && wordsIn(r.said) > SHORTER_VERSIONS[0])
    .sort((x, y) => y.secs - x.secs || x.i - y.i);
  const out: number[] = [];
  let could = 0;
  for (const r of rows) { if (could >= over) break; out.push(r.i); could += Math.max(0, r.secs - floor); }
  return out.sort((x, y) => x - y);
}
/** THE ONE ASK for shorter lines: every line shown in order (a rewrite keeps the thread), the picked ones marked, each asked for
 *  at THREE lengths (the way a line too long is: dialogue-fit.ts — the code picks). */
export function shorterAsk(captions: ReadonlyArray<string | null | undefined>, pick: ReadonlyArray<number>, o: { total: number; target: number }): string {
  const [a, b, c] = SHORTER_VERSIONS;
  const sheet = captions.map((l, i) => `${i + 1}. ${pick.includes(i) ? `[SHORTER — ${wordsIn(saidOf(l).said)} words] ` : ""}${one(l) || "(no line)"}`).join("\n");
  return (
    `These are the lines of a short acted film, in order, one speaker per line, each written as "NAME: what they say" ("(no line)" is a shot nobody speaks in). ` +
    `The film is timed by its lines and runs about ${Math.round(o.total)} seconds; it must come to ${Math.round(o.target)}. The lines marked [SHORTER] are to be cut down.\n\n` +
    `${sheet}\n\n` +
    `For EVERY marked line write THREE shorter versions of it — the SAME speaker, the same meaning, facts and feeling, in the language the line is written in, at about ${a}, ${b} and ${c} spoken words. Whatever the next line answers or reacts to must still be said in each. Cut words — never squeeze them, never add a name.\n` +
    `Return "lines": exactly ${captions.length} entries, one for each line above in the same order. The entry for a marked line is the list of its three versions, shortest first, each as "NAME: what they say" and nothing else (no numbers, no marks). The entry for any other line is an EMPTY list.`
  );
}
/** …AND WHAT COMES BACK, TAKEN: of each picked line's versions, only the SAME speaker's, still a line (8 words or more) and
 *  shorter than it was. Each picked line takes its LONGEST such version; then, while the film is still `over` seconds long by
 *  what they gave, the line now longest steps down to its next. A wrong number of entries, or a line with no usable version:
 *  as it was. `took`: the lines changed. */
export function takeShorter(captions: ReadonlyArray<string | null | undefined>, pick: ReadonlyArray<number>, back: unknown, o: { over: number }): { captions: string[]; took: number[] } {
  const base = captions.map((x) => x || "");
  if (!Array.isArray(back) || back.length !== captions.length) return { captions: base, took: [] };
  const options = new Map<number, string[]>();
  for (const i of pick) {
    if (i < 0 || i >= base.length) continue;
    const was = saidOf(base[i]);
    const had = wordsIn(was.said);
    const r = back[i];
    const vs = (Array.isArray(r) ? r : [r])
      .filter((v): v is string => typeof v === "string")
      .map((v) => saidOf(v.replace(/^\s*\d+\.\s*/, "").replace(/^\s*\[[^\]]*\]\s*/, "")))
      .filter((v) => v.name.toLowerCase() === was.name.toLowerCase() && wordsIn(v.said) >= 8 && wordsIn(v.said) < had)
      .sort((x, y) => wordsIn(y.said) - wordsIn(x.said))
      .map((v) => (was.name ? `${was.name}: ${v.said}` : v.said));
    if (vs.length) options.set(i, vs);
  }
  const at = new Map<number, number>();
  let saved = 0;
  for (const [i, vs] of options) { at.set(i, 0); saved += spokenShotSeconds(base[i]) - spokenShotSeconds(vs[0]); }
  while (saved < o.over) {
    let best = -1;
    let most = -1;
    for (const [i, vs] of options) { const k = at.get(i) || 0; const s = spokenShotSeconds(vs[k]); if (k + 1 < vs.length && s > most) { best = i; most = s; } }
    if (best < 0) break;
    const vs = options.get(best)!;
    const k = at.get(best) || 0;
    saved += spokenShotSeconds(vs[k]) - spokenShotSeconds(vs[k + 1]);
    at.set(best, k + 1);
  }
  const out = base.slice();
  const took: number[] = [];
  for (const [i, vs] of options) { out[i] = vs[at.get(i) || 0]; took.push(i); }
  return { captions: out, took: took.sort((x, y) => x - y) };
}

/** THE ROOM TONE under a shot (ffmpeg's arguments): a faint low bed of air — brown noise, 50–500 Hz, about −40 dB —
 *  mixed under the clip's own sound, the picture untouched and the clip not a frame longer. An engine sometimes hands
 *  back a silent shot with no sound at all, and digital silence between two shots with room sound is a hole in the
 *  film; the same bed under every shot is also what makes a cut from one take to the next not jump in the ear. */
export const ROOM_TONE_AMPLITUDE = 0.05;
export function roomToneArgs(o: { input: string; output: string }): string[] {
  return ["-y", "-i", o.input, "-filter_complex", `anoisesrc=color=brown:amplitude=${ROOM_TONE_AMPLITUDE}:sample_rate=48000,lowpass=f=500,highpass=f=50[n];[0:a][n]amix=inputs=2:duration=first:normalize=0[a]`, "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", o.output];
}

/** THE WRITER'S BEATS, HELD TO WHAT IS FILMED — run over a script the moment it comes back (film-engine.server.ts), so
 *  what the storyboard shows is what the film makes. A format that gets no beats loses every beat field. Otherwise:
 *  a beat with a spoken line is a spoken shot (its beat fields go); an insert without a thing, or of something never
 *  shown, is no insert; `who` is held to the film's own names (three at most); `secs` to the beat's limits; the first
 *  shot may only be a hold; the last shot is never a beat (it is the film's ending); a second move becomes a hold; and
 *  only the LAST scene may carry the button, in a genre that has one. `notes` says what was changed, for the log. */
export function tidyBeats<T extends BeatScene>(scenes: ReadonlyArray<T>, o: { beats: boolean; button: boolean; names?: ReadonlyArray<string | null | undefined> }): { scenes: T[]; notes: string[] } {
  const notes: string[] = [];
  const names = (o.names || []).map((n) => one(n)).filter(Boolean);
  let moved = false;
  const out = scenes.map((s, i): T => {
    const { beat: _b, who: _w, secs: _s, thing: _t, reads: _r, button: _u, ...rest } = s as BeatScene;
    const plain = rest as T;
    const last = i === scenes.length - 1;
    const button = o.button && last && one(s.button).toLowerCase() === "blackout" ? { button: "blackout" } : {};
    if (one(s.button) && !("button" in button)) notes.push(`shot ${i + 1}: no button here`);
    // (a SPOKEN shot's planned seed — the two, a single, over the shoulder — is kept as the writer planned it)
    const plan = o.beats ? shotPlanOf(s) : null;
    if (plan) return { ...plain, beat: plan, ...button } as T;
    let kind = o.beats ? beatOf(s) : null;
    if (one(s.beat) && !kind) notes.push(`shot ${i + 1}: "${one(s.beat).slice(0, 12)}" is not filmed as a beat${!o.beats ? " in this format" : !wordless(s.caption) ? " (it has a line)" : ""}`);
    if (kind && last) { notes.push(`shot ${i + 1}: the last shot is never a beat`); kind = null; }
    if (kind && i === 0 && kind !== "hold") { notes.push(`shot 1: a film opens on its people — the ${kind} is an ordinary shot`); kind = null; }
    if (kind === "move" && moved) { notes.push(`shot ${i + 1}: one move a film — this one is a hold`); kind = "hold"; }
    if (!kind) return { ...plain, ...button } as T;
    if (kind === "move") moved = true;
    const who = (Array.isArray(s.who) ? s.who : []).map((n) => names.find((k) => nameKey(k) === nameKey(n)) || "").filter((n, k, a) => !!n && a.indexOf(n) === k).slice(0, 3);
    const asked = Math.round(Number(s.secs));
    const lim = BEAT_SECONDS[kind];
    // (an insert has NOBODY in it, and its words are what its picture and clip are told: they name nobody — insertWords)
    const words = kind === "insert" ? insertWords(s.visual, names) : one(s.visual);
    if (kind === "insert" && words !== one(s.visual)) notes.push(`shot ${i + 1}: the insert's words named somebody — nobody is in an insert`);
    return {
      ...plain, beat: kind,
      ...(kind === "insert" && words !== one(s.visual) ? { visual: words || noQuotes(one(s.thing)) } : {}),
      ...(who.length ? { who } : {}),
      ...(Number.isFinite(asked) && asked > 0 ? { secs: Math.max(lim.min, Math.min(lim.max, asked)) } : {}),
      ...(kind === "insert" ? { thing: noQuotes(one(s.thing)).slice(0, 90), ...(readsOf(s.reads) ? { reads: readsOf(s.reads) } : {}) } : {}),
      ...button,
    } as T;
  });
  return { scenes: out, notes };
}

/** AN INSERT'S WORDS NAME NOBODY (the writer lab, round 2 — the live radio film's insert: "Close on the studio phone system
 *  screen, JAMAL's finger tapping it"): an insert's VISUAL is told to its picture and its clip, and a name there can draw the
 *  person in. One of the film's people (a one-word name: "JAMAL", never "the old patient in bed nine") said with a hand —
 *  "JAMAL's finger" — becomes "a finger" (ONE hand may hold or touch the thing: insertHasHand); with another thing of theirs,
 *  "the" thing; and any clause that still names them goes (withoutAbsent). Words that name nobody come back as they came. */
const PERSON_WORD = /^\p{Lu}[\p{L}'’-]*$/u;
const HAND_PART = "hands?|fingers?|fingertips?|palms?|fists?|thumbs?|wrists?";
export function insertWords(visual: unknown, names: ReadonlyArray<string | null | undefined>): string {
  const was = one(visual);
  let v = was;
  for (const n of names.map((x) => one(x)).filter((x) => x.length >= 2 && PERSON_WORD.test(x))) {
    if (!namedIn(n, v)) continue;
    v = v.replace(new RegExp(`(?<![\\p{L}\\p{N}])${escRe(n)}['’]s\\s+(${HAND_PART})(?![\\p{L}])`, "giu"), "a $1")
      .replace(new RegExp(`(?<![\\p{L}\\p{N}])${escRe(n)}['’]s\\s+(?=\\p{L})`, "giu"), "the ");
    v = withoutAbsent(v, n);
  }
  return v === was ? was : v.charAt(0).toUpperCase() + v.slice(1);
}

/** The same thing, named the same way, is the same object: what a motif is kept by. */
export const thingKey = (thing: unknown): string => one(thing).toLowerCase().replace(/^(?:the|a|an|her|his|their)\s+/, "").replace(/[^\p{L}\p{N} ]/gu, "").replace(/\s+/g, " ").trim().slice(0, 60);

/* ───────────────────────── THE INSERT ───────────────────────── */

const HAND = /\b(?:hands?|fingers?|fist|palm|held|holding|holds|grip(?:s|ped|ping)?|clutch\w*)\b/i;
/** Does the insert's thing have a hand on it ("a crumpled note in her hand")? Then that one hand may be in the frame. */
export const insertHasHand = (thing: unknown, visual?: unknown): boolean => HAND.test(`${one(thing)} ${one(visual)}`);

/** AN INSERT'S THING IS WHERE IT BELONGS (item 15 of the review, 2026-12-01 — "floating clocks": the third film's clock
 *  insert was a clock face hanging in mid-air in front of a wide view of the nurses' station, attached to nothing). Said
 *  in every insert's picture; looked at after the draw (insertRestsAsk). */
// (THE OVERFIT AUDIT's review, 2026-12-06 — §4.3. The owner: "a patient back in bed is extremely specific yo, we plan to have
//  millions of films made with all realms of generations and requests". Every genre's insert picture was shown the nurse film's
//  note "on the desk or the sheet" and "the wall, desk or bed it is on": a table, which any place has.)
export function insertRests(hand: boolean): string {
  return hand
    ? "The thing is IN that hand, held close to the camera — and the hand comes from a real arm at the edge of the frame; nothing floats."
    : "The thing is WHERE IT BELONGS in this place — fixed to, hanging against or lying on a real surface of the room of reference image 1 (a wall clock is mounted flat on the wall, its whole back against the wall; a note lies on the desk or the table; a phone lies on the table) — and this is a close shot OF THAT SURFACE with the thing on it: the wall, desk or table it is on fills the frame behind and around it. It never floats in the air, never hangs in front of the room attached to nothing, and is never pasted over a wide view of the place.";
}
/** …and its look — one image, one question; the picture passes unless the answer is a plain NO (lookSaysYes). */
export const insertRestsAsk =
  "Look at the main object of this close-up. Is it attached to or resting on something real — mounted against a wall, lying or standing on a surface, or held in a hand? Answer NO if it floats in mid-air, hangs in front of the room attached to nothing, or looks pasted over a wide view of a room. Answer YES or NO and nothing else.";
/** THE PICTURE OF AN INSERT — an edit-from-reference on the story's picture model (image-generation → renderDrawnShot):
 *  reference 1 is the PLACE'S OWN PICTURE as it now is, so the light, the colours and the room are the film's; when the
 *  film has shown this thing before, reference 2 is that first picture of it, so it is the same object (and only what
 *  it reads may have changed). Nobody is in it — but for the one hand that holds it, when the words give it a hand. */
export function insertPicture(o: { thing: string; where?: string | null; visual?: string | null; reads?: string | null; motif?: boolean; hand?: boolean; holder?: string | null; /** a clock or a watch that reads a TIME is drawn as a digital one (digitalRead) — unset: the thing exactly as written */ digital?: boolean; /** (the overfit audit's review, 2026-12-06 — §4.5; the owner: "millions of films … all realms") a Fantasy or Sci-Fi insert whose words name a glow — a glowing amulet, a rune, a hologram (acted-staging.ts → glowAllowed): "nothing glows that is not a light" is not said. Unset: as before */ glow?: boolean }): string {
  // (WHAT IS READ IS ON A DIGITAL DISPLAY — digitalRead, below: asked to, a clock with hands that reads a time is drawn as a red-digit one)
  const dig = o.digital ? digitalRead(o.thing, o.reads) : null;
  const thing = dig ? dig.thing : noQuotes(one(o.thing)).replace(/[\s.]+$/, "");
  const where = one(o.where);
  const reads = readsOf(o.reads);
  const holder = one(o.holder);
  const moment = noQuotes(clipEvent(o.visual, 150));
  // (THE WORDS A TEST DRAW PROVED, 2026-12-01 — on a real frame of a film made that night, the place's own frame the only
  //  reference: an empty bed with loose monitor leads; a red LED clock reading exactly 2:30; a hand and wrist in a blue
  //  scrub sleeve holding a crumpled scrap of paper, the skin and sleeve matched from the frame alone. The second
  //  reference — the motif — is NOT yet proven by a draw.)
  return [
    `Reference image 1 is a frame of a film: it shows the film's place. Make ANOTHER SHOT OF THE SAME FILM in the SAME PLACE, the same light, the same colour grade, the same lens and grain — a tight INSERT close-up with NOBODY in it: no person, no face, ${o.hand ? `no more of anybody than the ONE hand and wrist that holds the thing${holder ? ` (${holder}'s — only the hand and wrist, the same skin and sleeve as in reference image 1)` : " (only the hand and wrist, the same skin and sleeve as in reference image 1)"}` : "no hand"}, no silhouette.`,
    `Shallow focus, the background of the same room soft behind.`,
    insertRests(!!o.hand),
    o.motif ? `Reference image 2 is this SAME thing as the film already showed it: the identical object — its shape, size, colour, material and every mark on it — seen again${reads ? "; only what it reads has changed" : ""}.` : "",
    moment ? `At this moment: ${moment.replace(/[\s.]+$/, "")}.` : "",
    reads ? (dig ? dig.says : `It reads exactly ${reads} — only those characters, nothing else written.`) : `Nothing in the picture can be read: any handwriting or print on it is too small and too soft to make out.`,
    `Photoreal, a real photographed film frame${o.glow ? "" : "; nothing glows that is not a light"}. No caption, no subtitle, no watermark.`,
    `The insert: ${thing}${where ? `, in ${where}` : ""}.`,
  ].filter(Boolean).join(" ");
}

/** IS ANYBODY IN IT? — the look every insert is given (one image, one question, as every gate of this engine; the
 *  inverse of the single's "exactly one face"). The picture passes on NO. */
export const nobodySeenAsk = (hand: boolean): string =>
  `Is any person's FACE or HEAD seen in this image — or a whole human figure, even small or in the background? ${hand ? "A single hand or forearm holding something does NOT count. " : ""}Answer YES or NO and nothing else.`;
/** …and what its answer means: only a clear YES sends the picture back (a look that cannot be made never costs a shot). */
export const nobodySeen = (answer: unknown): boolean => !/^\s*yes\b/i.test(String(answer || ""));

/** THE CLIP OF AN INSERT. Wordless (the prompt opens on NOBODY SPEAKS — film-dialogue.server.ts), the camera locked,
 *  the place's own sound and no voice (acted-staging.ts → silentRules gives the style, sound and no-text rules of a
 *  shot nobody speaks in); the look-note is the insert's own: the thing stays the thing, nobody comes in, and what is
 *  written on it does not change. No quotation mark anywhere — what it reads is in the picture, not in these words. */
export function insertRules<T extends ClipNotes>(base: T, o: { thing: string; reads?: string | null; hand?: boolean }): T {
  const quiet = silentRules(base);
  const thing = noQuotes(one(o.thing)).replace(/[\s.]+$/, "") || "the thing in the picture";
  // (THE OVERFIT AUDIT, 2026-12-06 — §4.2, the owner: "millions of films … all realms of generations and requests": a hand that
  //  "only trembles a little" is a frightened one — the nurse film's — on every insert of a ring, a cup or a letter in any genre)
  const hand = o.hand ? " The hand that holds it stays where it is, steady; no more of the person comes into view." : "";
  const written = readsOf(o.reads) ? " What is written or shown on it stays EXACTLY as it is in the starting image from the first frame to the last: no character changes, appears or disappears." : "";
  const keep = `Keep the picture EXACTLY as in the starting image — the same thing, the same place and light; nothing morphs, melts or is redrawn. This is a close shot of ONE thing: ${thing}.`;
  const empty = ` NOBODY comes into the frame: no face, no figure, no shadow of anybody crossing it.${hand}`;
  return {
    ...quiet,
    look: `${keep}${empty}${written} Only the smallest natural movement — the light wavers faintly, dust drifts, a cloth settles. Nothing new enters and no new object appears.`,
    lookTight: `${keep}${empty}${written} Only the smallest natural movement. Nothing new enters.`,
    lookShort: `${keep}${empty}${written}`,
    noText: readsOf(o.reads) ? "NO subtitles, captions or titles are added; keep the bottom edge clean." : quiet.noText,
  };
}

/* ───────────────────────── THE SILENT CLOSE-UP ───────────────────────── */

/** THE PICTURE OF A SILENT CLOSE-UP — an EXTREME close-up, in the words a test draw proved (2026-12-01): eyebrows to
 *  mouth, eyes fixed past the camera, lips shut. Reference 1 is the frame it is cut from; reference 2 is their own
 *  portrait — from the frame alone the face drifted a little, so the portrait always rides along. */
export function reactPicture(o: { name: string; side?: "left" | "right" | "" | null; now?: string | null; /** the feeling of this moment, small (feelingPicture): said, the eyes are no longer asked to be WIDE — the first film's close-up was a cartoon wide-eyed stare */ feeling?: string | null }): string {
  const n = one(o.name) || "the one who listens";
  const now = noQuotes(clipEvent(o.now, 140)).replace(/[\s.]+$/, "");
  const felt = one(o.feeling);
  return [
    `Reference image 1 is a frame of a film. Make ANOTHER SHOT OF THE SAME FILM in the SAME PLACE, the same light, the same colour grade, the same lens and grain: an EXTREME CLOSE-UP of ${n}'s face only — from the eyebrows to the mouth filling the frame, ${felt ? "the eyes fixed on something just past the camera, the lips closed" : "the eyes wide and fixed on something just past the camera, the lips pressed shut"}. What is behind the face is the SAME wall and the SAME light as reference image 1, out of focus — the same colours, never a different room or a tinted backdrop.`,
    `${o.side ? `${n} is the one on the ${o.side} side of reference image 1: the same skin and hair. ` : ""}Reference image 2 is ${n}'s own photo: the same face, exactly — with the face of this moment, not the photo's smile.`,
    now ? `At this moment: ${now}.` : "",
    felt,
    `Nobody else is in the frame. Photoreal, a real photographed film frame. No caption, no subtitle, no watermark.`,
  ].filter(Boolean).join(" ");
}

/** WHO a silent close-up or a move is of: the scene's own `who` when it is one of the place's two; else — a close-up
 *  is the LISTENER's — whoever of the two did not speak the line before it; else the first of the two. */
export function beatWho(o: { who?: ReadonlyArray<string | null | undefined> | null; pair: ReadonlyArray<string | null | undefined>; lastSpeaker?: string | null }): string {
  const pair = o.pair.map((n) => one(n)).filter(Boolean);
  for (const w of o.who || []) { const hit = pair.find((p) => nameKey(p) === nameKey(w)); if (hit) return hit; }
  const spoke = nameKey(o.lastSpeaker);
  return (spoke && pair.find((p) => nameKey(p) !== spoke)) || pair[0] || "";
}

/** THE CLIP OF A SILENT CLOSE-UP: one face, the mouth closed, what crosses it in the scene's own words (unquoted), and
 *  ONE slow push-in (acted-staging.ts → FILM_PUSH_IN, the push a staged shot already makes). */
/*  (THE OVERFIT AUDIT, 2026-12-06 — §4.2. The owner: "There can be grins in horror movies homie" / "we plan to have millions of
 *   films made with all realms of generations and requests". "The eyes widen a little; a swallow; the breath catches" is a
 *   STARTLE — the nurse film's — and every silent close-up in every genre got it: a romance's soft look, a comedy's slow burn.
 *   `afraid` (the shot's feeling is fear): the startle, as before; false: what the scene's words say crosses the face, and only
 *   that — REACT_ONLY_THAT; unset: as before.) */
export const REACT_ONLY_THAT = "Only that crosses the face — small and true.";
export function reactRules<T extends ClipNotes>(base: T, o: { name: string; feeling?: string | null; /** (§4.2) is the shot's feeling fear? false: no startle. Unset: as before */ afraid?: boolean }): T {
  const quiet = silentRules(base);
  const n = noQuotes(one(o.name)) || "The one in the picture";
  const felt = noQuotes(clipEvent(o.feeling, 170)).replace(/[\s.]+$/, "");
  // (the take a test proved, 2026-12-01 — 5 s with sound: the eyes widen, she swallows, the breath catches, a very slow
  //  push toward the eyes. Her lips parted a little near the end, with no voice: so the closed mouth is said twice.)
  const keep = `An extreme close-up held on ${n}'s face. Keep ${n} EXACTLY as in the starting image — the same face, hair and skin, the same light; never morphing, ageing or redrawn. ONE person only: nobody else comes into the frame.`;
  const startle = o.afraid === false && felt ? REACT_ONLY_THAT : "The eyes widen a little; a swallow; the breath catches.";
  const face = ` ${n}'s mouth stays CLOSED the whole time — the lips pressed together from the first frame to the last, never parting: no words, no voice.${felt ? ` What we watch: ${felt}.` : ""} ${startle} Nothing else moves.`;
  return {
    ...quiet,
    look: `${keep}${face} Nothing new enters and no new object appears.`,
    lookTight: `${keep}${face}`,
    lookShort: `${keep}${face}`,
    steady: quiet.steady.replace(/The camera stays LOCKED and level[^.]*\./, "The camera pushes in very slowly toward the eyes — level, no rotation, tilt or flip.").replace(/\s*$/, " The lips never part."),
  };
}

/* ───────────────────────── THE MOVE ───────────────────────── */

const RUNS = /\b(?:run(?:s|ning)?|sprint(?:s|ing)?|bolt(?:s|ing)?|rac(?:e|es|ing)|dash(?:es|ing)?|flee(?:s|ing)?|hurr(?:y|ies|ying))\b/i;
/** Does the scene have them RUN (else they walk)? */
export const moveRuns = (visual: unknown): boolean => RUNS.test(one(visual));

/** THE PICTURE A MOVE STARTS FROM: the one who goes, ALONE, seen from behind and a little way off, mid-stride, the way
 *  ahead of them open — cut from the place's own picture, so the place, the light and their clothes are the film's.
 *  From BEHIND on purpose: nothing in such a frame can drift off a face. */
export function movePicture(o: { name: string; where?: string | null; side?: "left" | "right" | "" | null; run?: boolean; /** the other of the place's two — said to be OUT of the shot */ other?: string | null }): string {
  const n = one(o.name) || "the one who goes";
  const where = one(o.where);
  const other = one(o.other);
  // (the words a test draw proved, 2026-12-01: alone, from behind, at the near end of the way, mid-stride as she starts)
  return [
    `Reference image 1 is a frame of a film. Make ANOTHER SHOT OF THE SAME FILM, the same light, the same colour grade, the same lens and grain: ${n} ALONE, seen from BEHIND at the near end of ${where ? `the way through ${where}` : "a long way through this same place"}, the whole figure in the frame from head to feet, mid-stride as they start to ${o.run ? "run" : "walk"} away from the camera.`,
    `${o.side ? `${n} is the one on the ${o.side} side of reference image 1: ` : ""}the same clothes and hair, seen from the back.`,
    `The way ahead of ${n} runs deep into the picture, open and empty. ${other ? `${other} is NOT in this shot. ` : ""}NOBODY ELSE is in the frame — no second person, near or far.`,
    `Nothing in the picture can be read. Photoreal, a real photographed film frame. No caption, no subtitle, no watermark.`,
  ].join(" ");
}
/** …and the look it is given: exactly one person in it (their back is enough). The picture passes on YES. */
export const oneFigureAsk = "Is exactly ONE person in this image — a single human figure, seen from any side, even from behind? Answer NO if there are two or more people, or nobody. Answer YES or NO and nothing else.";

/** THE CLIP OF A MOVE: wordless; they go on, away from us, and the camera FOLLOWS at their pace. The scene's own words
 *  say what the going is (unquoted). */
export function moveRules<T extends ClipNotes>(base: T, o: { name: string; run?: boolean; event?: string | null }): T {
  const quiet = silentRules(base);
  const n = noQuotes(one(o.name)) || "The one in the picture";
  const what = noQuotes(clipEvent(o.event, 150)).replace(/[\s.]+$/, "");
  const keep = `Keep ${n} and the place EXACTLY as in the starting image — the same hair, clothes and build, the same light; never morphing or redrawn. ONE person only: nobody else comes into the frame.`;
  const goes = ` ${n} ${o.run ? "RUNS" : "walks"} away from the camera, on through the place — real steps on the ground, arms and hair moving with them — and stays whole inside the frame the whole shot.${what ? ` This is the shot: ${what}.` : ""} ${n} does not speak. We hear the footsteps and the breath.`;
  // (the HONEST camera — in the test take she ran the whole corridor and the camera stayed put: a tracking camera is not promised)
  const follow = `The camera HOLDS where it is, steady and level, and ${n} goes away from it — no rotation, tilt or flip.`;
  return {
    ...quiet,
    look: `${keep}${goes} The place stays as it is; no new object appears.`,
    lookTight: `${keep}${goes}`,
    lookShort: `${keep}${goes}`,
    steady: quiet.steady.replace(/The camera stays LOCKED and level[^.]*\./, follow),
  };
}

/* ───────────────────────── THE BUTTON ───────────────────────── */

/** Does this film end on a button? Only when its treatment asks (`button: "blackout"` on the treatment or on its LAST
 *  scene), and only when its format may (grammarFor → button). */
export function buttonOf(treatment: { button?: string | null; scenes?: ReadonlyArray<BeatScene | null | undefined> | null } | null | undefined, allowed: boolean, /** a HORROR film ends on it whether or not its writer marked it (the first one made did not, and ended on a held frame) — unless the treatment says "none" */ always = false): "blackout" | null {
  if (!allowed || !treatment) return null;
  const scenes = treatment.scenes || [];
  const asked = (one(treatment.button) || one(scenes[scenes.length - 1]?.button)).toLowerCase();
  if (always && asked !== "none") return "blackout";
  return asked === "blackout" ? "blackout" : null;
}

/** How long the black is, how fast the lights go (two frames at the film's 30), and how fast the sound is cut. */
export const BUTTON_BLACK_SECONDS = 0.9;
export const BUTTON_DROP_SECONDS = 2 / 30;
export const BUTTON_SOUND_SECONDS = 0.04;

/** THE BLACKOUT, as ffmpeg is told it — on the film's LAST CLIP, before the join. The picture drops to black over two
 *  frames and stays black to the end; the sound is cut with it (a 40 ms fade, so it does not click). THE CLIP IS NOT A
 *  FRAME LONGER OR SHORTER: the black is the clip's own last BUTTON_BLACK_SECONDS, so the film is the length it was,
 *  and the join's own measure (joinCheck) is as true as before. A clip too short to give up its end (under 2.5 s) gets
 *  none (null). */
export function buttonArgs(o: { input: string; output: string; seconds: number; encode: ReadonlyArray<string> }): string[] | null {
  const dur = Number(o.seconds);
  if (!(dur >= 2.5) || !o.input || !o.output) return null;
  const at = Math.max(0, dur - BUTTON_BLACK_SECONDS);
  return [
    "-y", "-i", o.input,
    "-vf", `fade=t=out:st=${at.toFixed(3)}:d=${BUTTON_DROP_SECONDS.toFixed(3)}:color=black`,
    "-af", `afade=t=out:st=${at.toFixed(3)}:d=${BUTTON_SOUND_SECONDS.toFixed(3)}`,
    ...o.encode, o.output,
  ];
}

/* ───────────────────────── FOUR PEOPLE, TWO TO A PLACE ───────────────────────── */

/** As many PEOPLE as a film is written for — plus one monster (the film's thing). A frame is still never asked to hold
 *  more than two faces and the thing: that is what the picture model composes (image-generation → the master's 4 refs). */
export const MAX_FILM_PEOPLE = 4;

/** THE CAP, SAID OUT LOUD. The chosen cast as a film can use it: the first MAX_FILM_PEOPLE people, and a monster beside
 *  them (any monster among the first four picks stays, as it always did — a comedy may star two; past four, ONE more
 *  pick is kept when it is a monster). Whoever is left out is NAMED (`dropped`) — logged and kept on the treatment,
 *  never silently lost (the writer's list used to be cut at four entries of any kind, so a fifth pick — the monster,
 *  as often as not — vanished). Four picks or fewer: everybody, exactly as before. */
export function capCast<T extends { name?: string | null; kind?: string | null; role?: string | null }>(cast: ReadonlyArray<T | null | undefined> | null | undefined, max = MAX_FILM_PEOPLE): { kept: T[]; dropped: string[] }  {
  const kept: T[] = [];
  const dropped: string[] = [];
  let people = 0, monsters = 0;
  for (const c of cast || []) {
    const name = one(c?.name);
    if (!c || !name) continue;
    const monster = c.kind === "monster" || c.role === "threat";
    const keep = monster ? monsters < 1 || kept.length < max : people < max;
    if (monster) monsters++; else people++;
    if (keep) kept.push(c); else dropped.push(name);
  }
  return { kept, dropped };
}

/** WHO THE TWO ARE IN EACH PLACE. The engine shows two people to a place (one picture of the two, each line found by
 *  its side of it); a film of three or four people is therefore two to a place, and DIFFERENT twos in different places.
 *  For each place, in the order the film first comes to it:
 *    · its first two speakers are its two (exactly what the script check holds a place to — dialogue-cast.ts);
 *    · with only one speaker there, the other is a chosen person its VISUALs name; else whoever was that speaker's
 *      other in an earlier place; else the chosen person who is in no place's two yet and never speaks; else one of
 *      the two of the place before; else the film's first other speaker;
 *    · with no speaker there at all, the two people its VISUALs name; else the two of the place before.
 *  Each pair is given in the order the two first speak in the FILM — so a film of two people has the same pair, in the
 *  same order, in every place (the regression this is tested by).
 *  `extra`: a line by a THIRD person in a place — they are not in its picture (reported, never silently mis-mouthed).
 *  `unplaced`: a chosen person who is one of no place's two. */
export function pairsByPlace(o: { leads: ReadonlyArray<string | null | undefined>; places: ReadonlyArray<string>; visuals?: ReadonlyArray<string | null | undefined>; names?: ReadonlyArray<string | null | undefined> }): { pairs: Record<string, [string, string]>; order: string[]; extra: Array<{ index: number; name: string; place: string }>; unplaced: string[] } {
  const leads = o.leads.map((l) => one(l));
  const filmOrder: string[] = [];
  for (const l of leads) if (l && !filmOrder.some((n) => nameKey(n) === nameKey(l))) filmOrder.push(l);
  const names = (o.names || []).map((n) => one(n)).filter(Boolean);
  const rank = (n: string): number => { const at = filmOrder.findIndex((f) => nameKey(f) === nameKey(n)); return at < 0 ? filmOrder.length + Math.max(0, names.findIndex((x) => nameKey(x) === nameKey(n))) : at; };
  const order: string[] = [];
  for (const p of o.places) if (!order.includes(p)) order.push(p);
  const pairs: Record<string, [string, string]> = {};
  const extra: Array<{ index: number; name: string; place: string }> = [];
  let before: [string, string] | null = null;
  for (const place of order) {
    const at = o.places.map((p, i) => (p === place ? i : -1)).filter((i) => i >= 0);
    const speakers: string[] = [];
    for (const i of at) { const l = leads[i]; if (l && !speakers.some((n) => nameKey(n) === nameKey(l))) speakers.push(l); }
    const words = at.map((i) => one(o.visuals?.[i])).join(" . ").toLowerCase();
    const named = names.filter((n) => { const k = nameKey(n); return !!k && new RegExp(`(?<![\\p{L}\\p{N}])${k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`, "u").test(words); })
      .sort((a, b) => words.indexOf(nameKey(a)) - words.indexOf(nameKey(b)));
    const two: string[] = speakers.slice(0, 2);
    const add = (n: string | undefined | null) => { if (n && two.length < 2 && !two.some((t) => nameKey(t) === nameKey(n))) two.push(n); };
    for (const n of named) add(n);
    if (two.length === 1) {
      const me = nameKey(two[0]);
      for (const k of order) { const p = pairs[k]; if (p && p.some((n) => nameKey(n) === me)) add(p.find((n) => nameKey(n) !== me)); }
      // (…and a lone speaker who has been in NO place's two yet is given the chosen person nobody has placed and nobody
      //  has heard — the writer was told every one of the people is one of the two somewhere, so that is who stands
      //  beside them; taking the two of the place before drew somebody in who was in another room, and left a picked
      //  person out of the film. Review, 2026-12-01.)
      const inAPair = (n: string): boolean => Object.values(pairs).flat().some((p) => nameKey(p) === nameKey(n));
      add(names.find((n) => !inAPair(n) && nameKey(n) !== me && !filmOrder.some((f) => nameKey(f) === nameKey(n))));
    }
    if (two.length < 2 && before) for (const n of before) add(n);
    for (const n of [...filmOrder, ...names]) add(n);
    if (two.length < 2) continue;
    two.sort((a, b) => rank(a) - rank(b));
    pairs[place] = [two[0], two[1]];
    before = pairs[place];
    for (const i of at) { const l = leads[i]; if (l && !two.some((t) => nameKey(t) === nameKey(l))) extra.push({ index: i, name: l, place }); }
  }
  const placed = new Set(Object.values(pairs).flat().map((n) => nameKey(n)));
  const unplaced = names.filter((n, i, a) => !placed.has(nameKey(n)) && a.findIndex((x) => nameKey(x) === nameKey(n)) === i);
  return { pairs, order, extra, unplaced };
}

/* ───────────────────────── WHAT THE WRITER IS TOLD ───────────────────────── */

/** The hold's last sentence in GRAMMAR_BEATS — the one a SHORT horror film is not told (GRAMMAR_BEATS_SHORT_HORROR). */
export const HOLD_MAY_OPEN = " A hold MAY be the FIRST shot of the film — a quiet opening before anybody says a word.";
/** The four beats, said to the writer of a photographed acted film (after what a CAPTION is). */
/*  (THE OVERFIT AUDIT, 2026-12-06 — §4.3. The owner: "a patient back in bed is extremely specific yo, we plan to have millions of
 *   films made with all realms of generations and requests". Every genre's writer was shown the nurse film's own things — an empty
 *   bed, a phone face-up, "she sits down on the edge of the bed" — and new films drifted toward hospitals and beds. The examples
 *   are now things any story has: keys, a cold cup, a coat on a chair, a cup set down. HOLD_EXAMPLE_WALKS changes with it.)
 *  (…and its review: the "reads" example was ("2:30") — the nurse film's own time, sent to every genre — now ("7:45").) */
export const GRAMMAR_BEATS =
  "THE FILM'S GRAMMAR — a real film is not only two people talking, and a shot with NO line (its CAPTION \"\") may be one of four special BEATS. Give such a shot a fifth field, \"beat\", and write its VISUAL as that one thing:\n" +
  "  · \"beat\": \"insert\" — a close shot of ONE THING with NOBODY in the frame: a digital clock on the wall, a set of keys on a table, a cup gone cold, a note in a hand, a door handle, a coat left on a chair. Also give \"thing\": the object in at most 12 words, said in the SAME words every time the film shows it (it is then filmed as the very same object) — and, only for a TIME or a short NUMBER on a clock or a phone screen that matters to the story, \"reads\": the digits it shows (\"7:45\"). That is the ONLY writing this film can show: a note or a letter is handwriting nobody can read — what it says is said by one of the two, in a line. About three seconds. Never a wound, blood or a body; a weapon is only ever seen lying there or carried — never used on anybody.\n" +
  "  · \"beat\": \"react\" — a silent close-up of ONE of the two: \"who\": [\"NAME\"]. They do not speak; its VISUAL says what crosses their face as they take in what was just said or seen.\n" +
  "  · \"beat\": \"hold\" — the two in the place, held: nobody speaks, and ONE slow thing is done (one of them turns and walks to the door; she sets her cup down on the table). Give \"secs\": 6 to 12." + HOLD_MAY_OPEN + "\n" +
  "  · \"beat\": \"move\" — ONE of the two (\"who\": [\"NAME\"]) walks, or runs, away from us through the place (a corridor, a path, a street), seen from behind. One in a film at most, and it ENDS its place: the shot after it has a new WHERE.\n" +
  "Use them the way a film does: two to four in a film of eight shots or more, one or none in a film of four; never two of the same kind in a row; never the last shot; an insert comes straight after the line or the look that makes us want to see the thing. THE FILM'S LENGTH IS FIXED: a long hold is paid for by inserts — each insert buys a hold about three more seconds — so a film with one hold and no insert holds for five. A shot with no \"beat\" is filmed as every shot always was.";
/** …said to a HORROR film shorter than HORROR_RHYTHM_SHOTS, which keeps a line in every shot but the last (its CAPTION rule,
 *  LINE_IN_EVERY_SHOT_BUT_THE_LAST): "one or none in a film of four" beside "No other CAPTION is ever left empty" was two
 *  rules the writer could only half keep (the writer lab, round 1, 2026-12-01). It is told: none — and what a beat is,
 *  for the spoken shots' "beat" below it. */
// (…and the writer lab, round 2: "NONE of them" stood beside "AN OBJECT THE STORY TURNS ON IS SEEN BEING FOUND — in a hand, in a
//  shot of its own" — the note under the pillow could not be found in a four-shot film, and three lines of 15–18 words made
//  twenty seconds all talk. It is told ONE insert at most, and that both of the two still speak: what the round-1 rule was
//  there to keep — a two-hander, whose place is drawn from a shot with both of them.)
// (…and the writer lab, round 3: the hold's own "A hold MAY be the FIRST shot of the film" stood in the same brief as "ONE of them at
//  most: ONE insert", "Every other shot but the last has a line" and the size's "The first shot is already in the middle of it" — a
//  quiet opening would spend a quarter of a 23-second film before the trouble starts. A film this short is not told it.)
// (THE OVERFIT AUDIT's review, 2026-12-06 — §4.3. The owner: "a patient back in bed is extremely specific yo, we plan to have
//  millions of films made with all realms of generations and requests". Every short horror film was shown "the empty bed" — the
//  nurse film's own find — beside the note and the door: now a chair moved from where it was left.)
export const GRAMMAR_BEATS_SHORT_HORROR = GRAMMAR_BEATS.replace(
  "Use them the way a film does: two to four in a film of eight shots or more, one or none in a film of four;",
  "A HORROR film this short has ONE of them at most: ONE \"insert\" of the thing its moment turns on (the note in a hand, a chair moved from where it was left, the door standing open), straight after the line that makes us want to see it — never the first shot, never the last, and never the shot before the last (that one has the film's last line). Every other shot but the last has a line (its CAPTION rule, above), and BOTH of the two speak. In a longer film they are used the way a film does:",
).replace(HOLD_MAY_OPEN, "");
/** …and that film's CAPTION rule, in the place of LINE_IN_EVERY_SHOT_BUT_THE_LAST: the one insert it may have is said there too. */
export const LINE_SHORT_HORROR = "EVERY shot has a line, with ONE exception: the LAST shot of this film has none (THE LAST SHOT, below) — and the film MAY have ONE silent \"insert\" (THE FILM'S GRAMMAR, below). No other CAPTION is ever left empty.";

/** A VOICE ON A LINE IS REPORTED (the writer lab, round 2 — the live radio film, build 659aad3e). The CAPTION rule says anyone
 *  else "is never heard; one of the two reports it" — and a caller is the whole of that idea, so the host SPOKE the caller's
 *  words: "VALENTINA: Now you're lifting your right hand to your headphones, touching the left ear cup, just like that", over
 *  "a low, even voice fills the speaker". She narrated her own move in the second person; with the sound on or off, nobody can
 *  tell what is going on. The engine has no third voice (film-genres.ts: "a voice on the phone is never heard"), so the
 *  writer is told how such a voice is carried: in the hearer's own words, as themselves. Said after the CAPTION rule's own
 *  sentence about reporting (REPORTS_IT), with the grammar. */
export const REPORTS_IT = "one of the two reports it (\"He says he can't thank us enough!\").";
export const VOICE_ON_A_LINE = " A VOICE ON A PHONE, A RADIO OR A SPEAKER is never heard either: whoever hears it says what it said in their OWN words, as themselves (\"He says I just took my glasses off. I did.\") — never its words as if they were their own (\"Now you're lifting your hand to your headphones\" is the caller's sentence, never the host's) — and no VISUAL has a voice coming out of anything.";
/** THE SOUND RULE'S EXAMPLES (acted-staging.ts → HEARD_BEFORE_SAID, HEARD_BEFORE_SAID_PLAIN, word for word), without "a voice" (the
 *  writer lab, round 3): the same brief said "no VISUAL has a voice coming out of anything" and listed "a voice" as a sound whose
 *  VISUAL begins with "what is heard … and where it comes from" — the live radio film's "A low, even voice fills the speaker". */
export const SOUND_NOT_A_CALL: ReadonlyArray<[string, string]> = [
  ["(a knock, footsteps, a voice, a bang, a scrape)", "(a knock, footsteps, a bang, a scrape — never a voice on a phone, a radio or a speaker: that is never heard, A VOICE ON A PHONE above)"],
  ["(a knock at the door, footsteps, a voice, a crash, a phone ringing)", "(a knock at the door, footsteps, a crash, a phone ringing — never a voice on a phone, a radio or a speaker: that is never heard, A VOICE ON A PHONE above)"],
];

/* ---- A VOICE NOBODY SEES IS NEVER IN A CAST MEMBER'S MOUTH (the sixth review's W3, 2026-12-01) ----
 * VOICE_ON_A_LINE is said, and the live radio script still had the caller's sentence — "Now you're lifting your right hand to
 * your headphones, touching the left ear cup, just like that" — as VALENTINA's line, over "A low, even voice fills the speaker
 * as Valentina slowly lifts her hand toward her headphones": the host narrating herself in the second person. The engine voices
 * only the cast. So, with ACTED_UNSEEN_VOICE on (the default; off — none of it):
 *   · the writer is told the two ways such words are carried (UNSEEN_VOICE): one of the two REPEATS a fragment, as reported
 *     speech in their own voice ("He says I'm touching my headphones. Right now."), or the shot has no line — the two listen;
 *   · and a horror script is checked for the plain cases (unseenVoiceShots): a line that narrates its OWN speaker's action in
 *     the second person ("you're lifting…" over a VISUAL in which the speaker lifts) with a phone, a radio or a call in the
 *     picture; or a spoken shot whose VISUAL has a voice or a caller speaking. Those shots go back in the ONE held rewrite
 *     (heldFaults → "VOICE", heldAsk, takeHeld) — never an ask of their own. */
/** THE SWITCH. */
export const unseenVoiceOn = (env: Record<string, string | undefined> = typeof process !== "undefined" ? process.env : {}): boolean => (env.ACTED_UNSEEN_VOICE || "").trim().toLowerCase() !== "off";
/** …said to the writer of an acted film with the beats. */
export const UNSEEN_VOICE =
  "A VOICE NOBODY SEES IS NEVER IN A CAST MEMBER'S MOUTH — a caller, a voice on a phone, a radio, an intercom or a speaker, a voice in the dark: only the cast are ever heard, so those words are never written as a line of theirs, and never as if they were the speaker's own (the host saying \"Now you're lifting your right hand to your headphones\" is the host narrating herself). Carry them ONE of two ways: the one who hears it REPEATS a fragment of it as reported speech, in their own voice, as themselves (\"He says I'm touching my headphones. Right now.\"); or the shot has NO line — a \"react\" or a \"hold\" in which the two LISTEN and we see what the words do to them, the voice only implied. No VISUAL has a voice or a caller speaking.";
/** a phone, a radio, a call — what an unseen voice comes through */
const CALL_THING = /\b(?:phones?|telephones?|cellphones?|radios?|callers?|calls?|line|speakers?|intercoms?|headphones?|headsets?|earpieces?|receivers?|handsets?|walkie-talkies?|walkies?|voicemail|answering machine|broadcast|microphones?|mics?|on (?:the )?air)\b/i;
/** a VISUAL in which a voice, or the caller, SPEAKS (never "her voice", "Valentina's voice": the speaker's own — and never "in a
 *  low voice", "with a calm voice": how somebody speaks, as acted-staging.ts → heardIn reads it; the repair, 2026-12-02) */
const VOICE_SPEAKS: readonly RegExp[] = [
  /(?<!\b(?:in|with)\s+)\b(?:a|an|the|that|same|one)\s+(?:[\p{L}-]+,?\s+){0,3}voice(?!['’]s)\b[^.;:!?]{0,80}?\b(?:fills|filling|comes|coming|says|saying|speaks|speaking|whispers|whispering|crackles|crackling|answers|answering|asks|asking|describes|describing|tells|telling|murmurs|murmuring|calls|calling|hisses|hissing|repeats|repeating|counts|counting|rasps|rasping|echoes|echoing|reads|reading|narrates|narrating|laughs|laughing|sings|singing|names|naming)\b/iu,
  /(?<!\b(?:in|with)\s+)\b(?:a|an|the)\s+(?:[\p{L}-]+,?\s+){0,3}voice\s+(?:on|from|over|through|in|out of)\s+(?:the|a|an|her|his|their)\s+(?:[\p{L}-]+\s+){0,2}(?:phone|telephone|radio|speakers?|line|intercom|receiver|handset|headphones|headset|earpiece|dark|darkness|monitor|walkie|static)\b/iu,
  /\bthe caller\b[^.;:!?]{0,60}?\b(?:says|speaks|whispers|describes|tells|asks|answers|repeats|counts|narrates|laughs)\b/iu,
];
/** "you're lifting" — a line telling its listener what they are doing right now (the -ing word is caught) */
const YOU_DOING = /(?<![\p{L}])(?:(says|said|saying|tells|told|telling|asks|asked|thinks|thought|knows|knew|sees|saw|swears|swore)\s+(?:that\s+)?)?you(?:['’]re| are)\s+(?:(?:now|just|slowly|still|already|really)\s+)?(\p{L}{4,}ing)\b/giu;
/** the bare verb of an -ing word, to find it in a VISUAL: "lifting" → "lift", "sitting" → "sit", "staring" → "star" */
const stemOf = (ing: string): string => { const s = ing.toLowerCase().replace(/ing$/, ""); return /([bdgmnprt])\1$/.test(s) ? s.slice(0, -1) : s; };
/** THE SHOTS WHERE AN UNSEEN VOICE SPEAKS THROUGH ONE OF THE CAST — by shot (0-based), with why, in plain words. Only a shot
 *  with a line: (a) the line tells its own SPEAKER what they are doing ("you're lifting…", not reported — "he says you're…"
 *  is a report) and the VISUAL has the speaker doing just that with a phone, a radio or a call in it; (b) its VISUAL has a
 *  voice or the caller speaking. */
export function unseenVoiceShots(scenes: ReadonlyArray<{ visual?: string | null; caption?: string | null } | null | undefined>): Array<{ at: number; why: string }> {
  const out: Array<{ at: number; why: string }> = [];
  scenes.forEach((s, i) => {
    const cap = one(s?.caption);
    if (!cap || wordless(cap)) return;
    const m = /^([^:]{1,40}):\s*([\s\S]*)$/.exec(cap);
    if (!m) return;
    const who = one(m[1]);
    const line = m[2];
    const visual = one(s?.visual);
    const speaks = VOICE_SPEAKS.map((re) => re.exec(visual)?.[0] || "").find(Boolean) || "";
    let self = "";
    if (CALL_THING.test(visual) && who) {
      const name = new RegExp(`(?<![\\p{L}])${escRe(who)}(?![\\p{L}])`, "iu").exec(visual);
      if (name) {
        const after = visual.slice(name.index + name[0].length).split(/[.;]|,\s*(?:as|while|and)\s/)[0].split(/\s+/).slice(0, 8).join(" ");
        YOU_DOING.lastIndex = 0;
        for (let y = YOU_DOING.exec(line); y; y = YOU_DOING.exec(line)) {
          const stem = stemOf(y[2]);
          // (…and it is the voice telling its listener's OWN BODY what it does — "you're lifting YOUR right hand": "your" within
          //  three words of the -ing word. "You're listening to Night Line", "You're shaking." and "You're scaring me" are said
          //  to somebody, and were all sent back — the repair, 2026-12-02)
          const yours = /^\s+(?:\S+\s+){0,2}your\b/iu.test(line.slice(y.index + y[0].length));
          if (!y[1] && yours && stem.length >= 3 && new RegExp(`(?<![\\p{L}])${escRe(stem)}\\p{L}*`, "iu").test(after)) { self = y[0]; break; }
        }
      }
    }
    if (!self && !speaks) return;
    out.push({ at: i, why: self ? `${who} says "${noQuotes(self).slice(0, 60)}…" of what ${who} is doing — an unseen voice's words in ${who}'s own mouth` : `its VISUAL has a voice speaking ("${noQuotes(speaks).slice(0, 60)}") while ${who} has the line` });
  });
  return out;
}

/** A film that is not horror, with the beats: its wordless shots ARE the beats — in place of SOME_SHOTS_SILENT (the overfit
 *  audit, §4.4). */
export const SILENT_BY_BEATS = "Most shots have a line — but a real film is not all talk: a shot MAY have NO line (its CAPTION \"\") when it is one of the special BEATS (THE FILM'S GRAMMAR, below), which say how many there are and where they go. Every other CAPTION has a line.";
/** A HORROR film's rule for lines, in place of "EVERY shot has a line": the quiet shots are its beats. */
export const horrorLines = (ends: boolean): string =>
  `Most shots have a line — and in a horror film the quiet ones carry the dread. A shot has NO line (CAPTION "") only when it is one of the special BEATS (THE FILM'S GRAMMAR, below)${ends ? " — and the LAST shot of this film has none either (THE LAST SHOT, below)" : ""}. Every other CAPTION has a line.`;

/** RESTRAINT (a horror film). The reference never shows its threat at all; ours still ends on what is SEEN (the owner's
 *  rule, and a cast monster is there to be seen) — but ONCE, and late. */
// (THE OVERFIT AUDIT, 2026-12-06 — §4.3, the owner: "a patient back in bed is extremely specific yo": "an empty bed … a clock, a
//  note" was the nurse film's own list, sent to every horror film. Now what any haunting leaves: a thing moved, a door, a light, a
//  mark. FELT_NONE says the same list.)
export const FELT_BEFORE_SEEN =
  "THE THREAT IS FELT BEFORE IT IS SEEN — this film gives ONE clear look at the thing, and it comes LATE: its last shot (THE LAST SHOT). Everything before that is what the thing leaves behind and what it does to the two: a sound from out of sight, a stare held too long, something moved from where it was left, a door that was shut and now is not, a light that has gone out, a mark that was not there before. When the IDEA has its people see it earlier (WHEN THEY SEE IT, WE SEE IT), that is ONE glimpse — far off, small, half in the dark — in ONE shot; no other VISUAL before the last shows it, and nobody describes its face before then. A weapon, if the story has one, is carried or lies there — it is never used on anybody — and nothing in this film is gory: no wound, no blood.";

/** …AND THE PICTURE IS TRUE TO THE IDEA'S OWN FACTS (a horror film; 2026-12-01 — a customer's film that night: the story
 *  said "her bed is empty", a patient was drawn in a second bed, and the ending's figure simply stood beside the cast). */
// (the writer lab, round 2: its example said "a patient who is gone is in no picture" — and the nurse film's own figure IS the
//  patient whose bed is found empty, so the same brief told the writer to show her in the last shot and in no picture: the
//  reported film never showed her. Somebody gone is gone from where they were; a figure who is gone is seen where the figure
//  is seen.)
// (THE OVERFIT AUDIT, 2026-12-06 — §4.3, the owner: "a patient back in bed is extremely specific yo, we plan to have millions of
//  films made with all realms of generations and requests": its examples were bed nine's — "no second bed", "a patient whose bed
//  is found empty". Now any empty room, seat or bed, and somebody missing from wherever they belong.)
export const TRUE_TO_THE_IDEA =
  "THE PICTURE KEEPS THE IDEA'S OWN FACTS — what the idea says is empty, gone, shut, dark or alone is exactly that in EVERY VISUAL: an empty room, seat or bed has nobody in it, somebody who is gone is never back where they were. No VISUAL adds anybody beyond this film's own cast — the two (or each place's two) and the thing; when the idea has somebody ALONE, the second of the two is the one the rule about this film's two, above, brings in — somebody who belongs there — and nobody else. And at the end the thing is never simply standing beside the two like one of the cast: it is where THE LAST SHOT puts it, barely seen, and the two are afraid of it — and when the one the idea says is GONE is this film's own figure (somebody missing from their room, their seat or their post), that is exactly where they are seen: gone from their place, and there, at the end.";

/** THE SEED OF A SPOKEN SHOT, planned by the writer (shotPlanOf) — said right after the silent beats. */
export const SEED_PLAN =
  "YOU PLAN EVERY SHOT'S PICTURE — a shot WITH a line also has \"beat\": what its line is filmed from. \"two\": both of the place's two in the frame (what happens between them, anything handed, shown or done together). \"single\": the SPEAKER alone, close, for a line that is theirs — a confession, a decision, a fear. \"over\": over the listener's shoulder, the speaker's face to us, for a line said straight AT the other. The FIRST shot in a place is \"two\" (or a hold): we see where we are and who is there before we cut in. Never three singles in a row — come back to the two. Cut the way a film is cut: on the line that turns the scene, go closer.";

/** THE REFERENCE'S RHYTHM, said to a horror film's writer (2026-12-01 — the owner: "the writer will be intelligent enough
 *  to make it look non ai and cinematic like the reference"). The reference: a held wordless wide to open, long silences,
 *  inserts of a clock that returns changed, an empty pillow and a note, one run down a corridor, the ward left and come
 *  back to — and the lights going out on the last second. */
// (THE OVERFIT AUDIT, 2026-12-06 — §4.3, the owner: "millions of films made with all realms of generations and requests": "2:30
//  reads 2:31; the bed is empty; the ward, the corridor, the ward again" was the nurse film's own motif and route, told to every
//  horror film. Now a door, a chair, a kitchen and a hallway. horrorRhythmScene's MOTIF says the same.)
export const HORROR_RHYTHM =
  "THE RHYTHM OF THIS FILM — it is cut like a real horror short, not like a conversation. It OPENS on a \"hold\": the place, the people in it, nobody speaking, one slow thing done. About ONE SHOT IN THREE has no line — a hold, a silent close-up, an insert — and never two spoken shots of the same kind back to back for long: after two or three lines, cut to something silent. A film of EIGHT shots or more has at least TWO inserts, and one of them is a MOTIF that comes back CHANGED: the same \"thing\" in the same words, with what it shows moved on (a door that stood ajar is shut; the chair now faces the room). When the story has somebody GO somewhere, that going is ONE \"move\" shot — and the film MAY come back to a place it has left when the story does (the kitchen, the hallway, the kitchen again): give it the same WHERE, letter for letter, and it is the same place, in the same light, with the same two. A film of six or seven shots keeps the same shape, smaller: the opening hold, ONE insert, and every other shot but the last has a line — never fewer than THREE spoken shots, and BOTH of the two speak.";
/** …said only to a film long enough to carry it. A horror film of fewer shots keeps "EVERY shot has a line": told to open
 *  on a hold and cut to an insert, a film of four came back hold / insert / ONE line / the wordless last shot — one
 *  speaker, so no two-hander: no picture of its place, no staging, no beats, no reveal (review, 2026-12-01). */
export const HORROR_RHYTHM_SHOTS = 6;

/** …and a HORROR film's ending IS the button (a thriller is offered it: BUTTON_RULE). */
export const BUTTON_ENDS =
  "THE BUTTON — this film ENDS the way a horror short does: on the last second of its last shot the lights go out and the sound is cut. Give the LAST shot one more field, \"button\": \"blackout\". No other shot has one.";

/** THE BUTTON, offered to the writer of the film's ENDING in a genre that may have one. */
export const BUTTON_RULE =
  "THE BUTTON — this film MAY end the way a horror short does: on the last second of its last shot the lights go out and the sound is cut. Ask for it only when the ending earns it, by giving the LAST shot one more field, \"button\": \"blackout\". No other shot has one.";

/** THE ACTED BRIEF, WITH THE GRAMMAR IN IT — the "shots" block of an acted film's brief (film-engine.server.ts →
 *  captionLine) as it was written, and what the grammar changes in it. The brief itself is not touched in its source —
 *  every line of it was written failure by failure, and tests hold it word for word — so the changes are made HERE, on
 *  the finished text, and a format with no grammar gets its text back exactly as it came:
 *    · beats: the four beats, said before THE CAMERA IS NOT YOURS; in a horror film "EVERY shot has a line" becomes
 *      "…only as a beat" (horrorLines);
 *    · restraint (horror): FELT_BEFORE_SEEN, after how the film ends;
 *    · button: offered to the writing that ENDS the film;
 *    · people (more than two chosen): "ALWAYS THE SAME TWO" becomes two to a place, and the two sentences that keep a
 *      film in one place and forbid it to come back are taken out. */
export function grammarBrief(written: string, o: { horror?: boolean; ends?: boolean; beats?: boolean; restraint?: boolean; button?: boolean; people?: ReadonlyArray<string>; /** how many shots the WHOLE film has (not one scene of a long one) */ shots?: number; /** ONE SCENE of a long film (2026-12-01): whether it opens the film or ends it, and its own shots — its rhythm is the scene's (horrorRhythmScene), and a scene that does not end the film is not pointed at a LAST SHOT it is not told of (FELT_BEFORE_SEEN_PART). `none` (the writer lab, round 1): the scene that ENDS it has NO figure — its plan cast nobody to fear — and is told THE LAST SHOT and the restraint without one (NONE_AT_THE_END, FELT_NONE). Unset: the whole film's words, exactly as before. */ part?: { opens: boolean; ends: boolean; shots: number; none?: boolean } | null }): string {
  let b = written;
  if (!b.includes(CAMERA_IS_DEALT)) return b; // not an acted film's brief
  // (the horror film's RHYTHM — the opening hold, a shot in three silent — only in a film long enough: HORROR_RHYTHM_SHOTS)
  const rhythm = !!o.horror && !!o.beats && (o.shots ?? 0) >= HORROR_RHYTHM_SHOTS;
  if (o.beats) {
    if (rhythm) b = b.replace(LINE_IN_EVERY_SHOT_BUT_THE_LAST, () => horrorLines(true)).replace(LINE_IN_EVERY_SHOT, () => horrorLines(false));
    // (a SHORT horror film may have ONE insert — its CAPTION rule says so too: GRAMMAR_BEATS_SHORT_HORROR, the writer lab, round 2)
    else if (o.horror) b = b.replace(LINE_IN_EVERY_SHOT_BUT_THE_LAST, () => LINE_SHORT_HORROR);
    // (THE OVERFIT AUDIT, 2026-12-06 — §4.4, the owner: "millions of films made with all realms of generations and requests":
    //  every photographed genre that is not horror was told SOME_SHOTS_SILENT — "with both still in the picture … never the first
    //  shot" — beside the beats' "NOBODY in the frame" and "A hold MAY be the FIRST shot": two rules it could only half keep. With
    //  the beats it is pointed at them instead: SILENT_BY_BEATS.)
    else b = b.replace(SOME_SHOTS_SILENT, () => SILENT_BY_BEATS);
    // (the writer plans every shot's seed: the silent beats, then the spoken shots' — said before THE CAMERA IS NOT YOURS,
    //  which still holds for everything else: lens, distance, how the two are staged in a place)
    // (…and, said just before them: a shot with no line has no TALKING in it — SILENT_IS_SILENT, the lips of the first
    //  film's wordless opening hold)
    // (…and a SHORT horror film keeps a line in every shot but the last — so its beats are none, said so: "one or none in a
    //  film of four" stood beside "No other CAPTION is ever left empty" — the writer lab, round 1)
    b = b.replace(CAMERA_IS_DEALT, () => `${SILENT_IS_SILENT}\n${o.horror && !rhythm ? GRAMMAR_BEATS_SHORT_HORROR : GRAMMAR_BEATS}\n${SEED_PLAN}\n${CAMERA_IS_DEALT}`);
    // (a horror film goes back to the ward when its story does — HORROR_RHYTHM says so; the picture of a place is still
    //  drawn once, and coming back to it shows the same picture)
    if (rhythm) b = b.replace(" For the same reason the film never comes BACK to a place it has left.", "");
  }
  const people = (o.people || []).map((n) => one(n)).filter(Boolean);
  if (people.length > 2) {
    b = b.replace(TWO_ALWAYS, () => twoPerPlace(people))
      .replace(" For the same reason the film never comes BACK to a place it has left.", "")
      .replace(/Keep the WHOLE conversation in ONE location[^\n]*\n/, "");
  }
  // (the ending of a long film with NO figure: THE LAST SHOT is the thing found, never "a tall shape in the dark")
  const none = !!o.horror && !!o.part?.ends && !!o.part.none && !!NONE_AT_THE_END;
  if (none) b = b.replace(SEEN_AT_THE_END, () => NONE_AT_THE_END);
  // (…and with a figure, THE LAST SHOT puts it where THE FIGURE IN THE LAST SHOT does — far, dark, its own shape — and lets it
  //  keep its "cast" entry: SEEN_AT_THE_END_FAR, the writer lab, round 2)
  else if (o.horror && o.beats) b = b.replace(SEEN_AT_THE_END, () => SEEN_AT_THE_END_FAR);
  // (a voice on a phone is reported, never spoken as the speaker's own — VOICE_ON_A_LINE, the writer lab, round 2)
  b = b.replace(REPORTS_IT, () => `${REPORTS_IT}${VOICE_ON_A_LINE}`);
  // (…and the sound rule no longer lists "a voice" as a SOUND whose VISUAL begins with it, where it comes from — beside "no VISUAL has
  //  a voice coming out of anything", that was a caller's voice filling the speaker: the writer lab, round 3)
  if (b.includes(VOICE_ON_A_LINE)) for (const [was, now] of SOUND_NOT_A_CALL) b = b.replace(was, () => now);
  const end = b.endsWith("\n") ? "" : "\n";
  // (the scene that OPENS a long film may give the early look — it is told the one clear look is not that: FELT_BEFORE_SEEN_OPENING)
  if (o.restraint && o.horror) b += `${end}${none ? FELT_NONE : o.part && !o.part.ends ? (o.part.opens ? FELT_BEFORE_SEEN_OPENING : FELT_BEFORE_SEEN_PART) : FELT_BEFORE_SEEN}\n${none ? TRUE_TO_THE_IDEA_NONE : TRUE_TO_THE_IDEA}\n`;
  // (THE REFERENCE'S RHYTHM, for a horror film with beats — and its ending is the button, not an offer of one)
  // (…and ONE SCENE of a long film is told the rhythm of a scene: the whole film's counts — "opens on a hold", "at least TWO
  //  inserts", "never fewer than THREE spoken shots" — told to a three-shot last scene are a film it cannot be)
  if (rhythm) b += `${b.endsWith("\n") ? "" : "\n"}${o.part ? horrorRhythmScene(o.part) : HORROR_RHYTHM}\n`;
  if (o.button && o.ends) b += `${b.endsWith("\n") ? "" : "\n"}${o.horror ? BUTTON_ENDS : BUTTON_RULE}\n`;
  return b;
}

/** …and A LONG FILM (written as a plan, then scene by scene — film-length.ts) with more than two people chosen.
 *  Its PLAN is told two to a place, and to say which two each scene has. */
export const pairsPlan = (written: string, people: ReadonlyArray<string>): string =>
  people.length > 2 ? `${written}\n${twoPerPlace(people)} In every scene's "what", NAME the two of them that scene has — a scene is one conversation between THOSE two.` : written;
/** …and each SCENE of it, whose brief said "THE TWO who carry the whole film are already chosen — (all four)": that one
 *  line is said again as what it now is. `entries` = the plan's cast; whoever of it is not one of the chosen people (a
 *  figure, a threat) is said apart, as it always was. A brief without that line comes back as it was. */
export function pairsPart(written: string, o: { people: ReadonlyArray<string>; entries: ReadonlyArray<string>; tail?: string }): string {
  if (o.people.length <= 2) return written;
  const keys = o.people.map((n) => nameKey(n));
  const isPerson = (e: string): boolean => keys.includes(nameKey((e.split(/[,:—–(]/)[0] || "")));
  const people = o.entries.filter(isPerson), others = o.entries.filter((e) => !isPerson(e));
  const line = `\nTHE PEOPLE of the whole film are already chosen — ${people.join("; ")}. Return them as "cast" exactly as they are here.${others.length ? ` After them "cast" has, also exactly as here: ${others.join("; ")} — not one of the people: they never speak, and are in a VISUAL only where the rules below put them.` : ""} THIS SCENE is set in ONE place and has exactly TWO of the people in it — the two its line of the plan is about. Every shot's VISUAL has THOSE two in it, called by these exact names — their looks are said HERE, once, and never repeated in a VISUAL.${o.tail || ""}`;
  return written.replace(/\nTHE TWO who carry the whole film are already chosen — [^\n]*/, () => line);
}

/** TWO TO A PLACE — said in place of "ALWAYS THE SAME TWO" when the maker chose more than two people. */
export const TWO_PER_PLACE_LEAD = "TWO IN EVERY PLACE";
export function twoPerPlace(names: ReadonlyArray<string>): string {
  const n = names.length;
  return `${TWO_PER_PLACE_LEAD} — this film has ${n} people (${names.join(", ")}), and it shows exactly TWO of them in any one place: every WHERE has its own two — the ONLY people who speak there, and the only ones a VISUAL there names — and EVERY one of the ${n} is one of the two in at least one place. So the film moves between at least ${Math.max(2, Math.ceil(n / 2))} places, and it MAY come back to a place it has left (the same WHERE, letter for letter: the same picture, with the same two). Whoever is not one of a place's two is somewhere else at that time and is only talked about there. Nobody changes place in the middle of a line, and the LAST shot is in the same place as the shot before it. If the idea has somebody ALONE, they are still one of their place's two: the second one BELONGS there, and the first lines make plain why.`;
}

/* ───────── THREE SMALL PIECES OF THE SAME REVIEW (2026-12-01, "Nine, She Never Sleeps") ─────────
 * Beside the block below: the LOOK at a place's picture for somebody on the floor (acted-staging.ts → NOBODY SITS ON
 * NOTHING deals the staging; this asks the picture), the lips of a shot nobody speaks in (the owner: a man's lips moved
 * "as if talking with no words coming out" in the wordless opening hold), and the sound line of every clip (a phone
 * rang near the start that is in nobody's script). Pure; ACTED_GRAMMAR=off: none of it is used.
 * (THE DIVISION, AGREED IN THIS FILE: this writer builds and wires items 1, 8 and 9 — here, in acted-staging.ts → NOBODY
 *  SITS ON NOTHING, and three small places of film-dialogue.server.ts; the writer of the block below builds and wires
 *  2–6 and 10–12. acted-staging.ts → revealPicture's `far` option and reactPicture's `feeling` are theirs to use or drop.) */

/** IS ANYBODY ON THE FLOOR? — asked of every place's picture when the story's own words put nobody low (acted-staging.ts
 *  → storyIsLow; the dealing itself: stagingsFor → upright). One image, one question, as every gate of this engine. */
export const floorPoseAsk = "Is anybody in this image squatting, crouching or kneeling — or sitting on the floor or the ground with nothing under them? Somebody who stands or walks does NOT count, and neither does somebody seated on a chair, a bench, a bed, a step or any other real seat. Answer YES or NO and nothing else.";
/** …and what its answer means: only a clear YES sends the picture back (a look that cannot be made never costs a picture). */
export const floorPoseSeen = (answer: unknown): boolean => /^\s*yes\b/i.test(String(answer || ""));

/** Said right after NOBODY SPEAKS in every wordless shot with people in it (a hold, a wordless shot of the two, a move):
 *  in the first film's opening hold a man's lips moved "as if talking with no words coming out". The people are given
 *  something SILENT to do. No quotation mark. */
export const STILL_LIPS = "Lips stay TOGETHER the whole shot — nobody talks, mouths words, whispers, murmurs or lip-syncs. What they do is silent: they listen, look, breathe, and their hands do what the moment says.";
/*  (THE OVERFIT AUDIT, 2026-12-06 — §4.2. The owner: "There can be grins in horror movies homie" / "we plan to have millions of
 *   films made with all realms of generations and requests". "Lips stay TOGETHER" blocked what a wordless shot's own words have
 *   a mouth DO — a laugh, a sip, a bite, a kiss — and a laugh was taken out of a wordless shot's words as if it were talk. A
 *   laugh is no talk now (TALK), and a shot whose words have a mouth busy is not told STILL_LIPS (mouthBusy —
 *   film-dialogue.server.ts → stillLips).) */
// (…but biting a LIP is a held face, never a mouth at work — the review of §4.2: "MEI bites her lip and stares at the door", a
//  common horror fear, lost STILL_LIPS, the first film's fix for lips moving as if talking)
const MOUTH_BUSY = /\b(?:laugh\w*|chuckl\w*|giggl\w*|sips?|sipping|sipped|bites?(?!\s+(?:her|his|their|my|a|one)\s+(?:lower\s+|bottom\s+)?lips?\b)|biting(?!\s+(?:her|his|their|my|a|one)\s+(?:lower\s+|bottom\s+)?lips?\b)|bit into|chews?(?!\s+(?:her|his|their|my)\s+(?:lower\s+|bottom\s+)?lips?\b)|chewing(?!\s+(?:her|his|their|my)\s+(?:lower\s+|bottom\s+)?lips?\b)|kiss\w*)\b/i;
/** Do a wordless shot's words have a mouth DO something — a laugh, a sip, a bite, a kiss? (§4.2: then no STILL_LIPS) */
export const mouthBusy = (words: unknown): boolean => MOUTH_BUSY.test(one(words));
const TALK = /\b(?:says?|said|tells?|told|asks?|asked|whispers?|whispering|murmurs?|murmuring|mutters?|muttering|talks?|talking|speaks?|speaking|calls? out|calling out|answers?|answering|repl(?:y|ies)|replying|chats?|chatting|explains?|explaining|argu(?:es|ing)|shouts?|shouting|yells?|yelling|greets?|greeting|sings?|singing|hums?|humming|mid-sentence|mid-conversation|in conversation)\b/i;
/** A WORDLESS SHOT'S WORDS, WITH NO TALKING IN THEM: a clause that has somebody say, whisper, call or talk is taken out
 *  (told "TUNDE leans in and tells her something", the engine moves his lips). All of it talk → "" (a held, quiet beat). */
export function unspoken(words: unknown): string {
  const w = one(words);
  if (!w || !TALK.test(w)) return w;
  const parts = w.split(/(?<=[.!?;])\s+|,\s+|\s+(?:and|while|as|then)\s+/i).map((c) => c.trim()).filter(Boolean);
  // (a bare name left over from "NAME and NAME talk quietly" goes with the talk it was the subject of)
  const bareName = (c: string): boolean => /^\p{Lu}[\p{L}'’-]*$/u.test(c);
  const kept = parts.filter((c, k) => !TALK.test(c) && !(bareName(c) && k + 1 < parts.length && TALK.test(parts[k + 1])));
  const out = kept.join(", ").replace(/[\s,;]+$/, "");
  return out ? (/[.!?]$/.test(out) ? out : `${out}.`) : "";
}
/** Said to the writer with the beats. */
// (THE OVERFIT AUDIT, 2026-12-06 — §4.3, the owner: "millions of films made with all realms of generations and requests": its
//  example was the ward — "sets the chart down … down the corridor"; now a cup and a window, which any place has.)
export const SILENT_IS_SILENT =
  "A SHOT WITH NO LINE HAS NO TALKING IN IT — the VISUAL of a hold, a move or any wordless shot never has anybody say, whisper, murmur, call, laugh or talk: what they do is silent (one listens at a door, one sets a cup down, both look toward the window).";

const SPOKEN_SOUND = "The ONLY audio is the spoken voice and faint room tone — no music or sound effects.";
const WORDLESS_SOUND = "The only sound is the place itself and what happens in it. No voice at all. No music.";
/** THE SOUND LINE OF A CLIP — ONE sentence in the place of the one every clip already had (clip-prompt.ts → steady;
 *  acted-staging.ts → SILENT_SOUND): what MAY be heard (the place's own steady room sound, what is done in the shot, the
 *  voice of its line) and what nobody wrote (the first film had a phone ringing near its start). Whatever the story's
 *  own words name — a phone, a monitor, an alarm — is not ruled out. A shot that opens on a sound, a sung one and a
 *  cartoon keep the line they had (theirs is not found, and nothing is changed). */
/** (a place or a moment whose own words have other people's voices in it — the overfit audit, §4.5) */
// (…the review of §4.5: "café" never matched — é is no word letter to `\b`, so "a corner café" still banned its voices — and a
//  busy, bustling diner was not read as a crowd; the owner: "millions of films … all realms")
const CROWD_SAID = /\b(?:crowds?|crowded|guests?|party|parties|wedding|reception|pub|club|nightclub|restaurant|diners?|busy|bustling|market|stadium|concert|audience|spectators|cheer(?:s|ing|ed)?|applause|(?:a|the)\s+(?:[a-z'-]+\s+){0,2}bar)\b|\bcaf(?:e|é)s?(?![A-Za-zÀ-ÿ])/i;
export function soundRule(steady: string, o: { silent?: boolean; words?: ReadonlyArray<string | null | undefined> } = {}): string {
  const said = (o.words || []).map((w) => one(w)).join(" . ");
  // (SAID ONCE, IN FEWER WORDS — item E, 2026-12-01: the line was 200 characters where the one it replaced was 84, and with
  //  the day's other sentences it pushed the look-note out of every staged shot's prompt. ONE "no" over the whole list.)
  const not = [
    /\b(?:phones?|ring(?:s|ing)?|call(?:s|ing)?)\b/i.test(said) ? "" : "phone",
    /\b(?:alarm|siren)\b/i.test(said) ? "" : "alarm",
    /\b(?:monitor|beep\w*|machine|ventilator|microwave|timer)\b/i.test(said) ? "" : "beeping",
    // (THE OVERFIT AUDIT, 2026-12-06 — §4.5, the owner: "millions of films made with all realms of generations and requests":
    //  music, a crowd and an announcement were ruled out even at a wedding, a bar or a station — the quiet ward's sound line.
    //  Like the phone and the alarm, each is now ruled out only where the story's own words do not name it.)
    /\b(?:music\w*|songs?|singing|sings?|jukebox|playlist|melody|dance\s+floor|dancing|(?:plays?|playing)\s+(?:the\s+|a\s+)?(?:piano|guitar|violin|drums|saxophone|cello|record))\b/i.test(said) ? "" : "music",
    /\b(?:announc\w*|tannoy|pa system|loudspeaker|intercom|over the speakers?)\b/i.test(said) ? "" : "announcement",
    CROWD_SAID.test(said) ? "" : "other voices",
    CROWD_SAID.test(said) ? "" : "crowd",
  ].filter(Boolean);
  // (…and when the story names every one of them, nothing is ruled out — never "no  or undefined")
  const no = not.length > 1 ? `no ${not.slice(0, -1).join(", ")} or ${not[not.length - 1]}` : not.length ? `no ${not[0]}` : "";
  if (o.silent) return steady.includes(WORDLESS_SOUND) ? steady.replace(WORDLESS_SOUND, `Heard: only the room's own steady sound and what is done in the shot. No voice${no ? ` — ${no}` : ""}.`) : steady;
  return steady.includes(SPOKEN_SOUND) ? steady.replace(SPOKEN_SOUND, `Heard: only the one voice, faint room sound and what is done in the shot${no ? ` — ${no}` : ""}.`) : steady;
}

/* ═══════════════════ …AND THREE MORE OF THE OWNER'S NOTES ON THAT FILM (items 10–12, 2026-12-01) ═══════════════════
 * (TWO WRITERS WERE GIVEN THIS FILM'S REVIEW IN THIS CHECKOUT AND EACH YIELDED TO THE OTHER ONCE. As it now stands:
 *  the block ABOVE — posture's look (1), still lips (8), the sound line (9) — is the other writer's, with acted-staging's
 *  NOBODY SITS ON NOTHING; everything from HERE DOWN is this writer's: items 10–12 first, then 2–6 — the feeling, whose
 *  figure, the solo place, what is read, the story's size (film-length.ts → storySize). This writer wires 2–6 and 10–12
 *  into film-dialogue.server.ts and film-engine.server.ts; the other wires 1, 8 and 9.)
 * "From about 35 seconds to 40 seconds Tunde stands frozen like a picture" · "she is of Hispanic descent, one of the
 * lines she has a strong Hispanic accent, the beginning she does not" · "Tunde came out Tuned … Valentina name also
 * keeps getting garbled". All pure; all ride ACTED_GRAMMAR. */

/* ---- 10 · NOBODY IN FRAME IS A STATUE ---- */

/** The one sentence a spoken two-shot's clip is told about whoever is NOT speaking. No quotation mark. */
export const listenerAlive = (listener: unknown, speaker?: unknown, /** the shot's words have the listener's hands at work (listenerBusy) */ busy?: boolean): string =>
  // (in fewer words — item E: the talking directions already say the listener is silent, "listening and reacting")
  // (…and THE OVERFIT AUDIT, 2026-12-06 — §4.5, the owner: "millions of films made with all realms of generations and requests":
  //  "eyes on the one who speaks" pinned every listener's eyes, the one cooking, packing or driving too. Where the shot's words put
  //  the listener's hands to work, the eyes are on that work — said in place of the speaker's name, so no prompt grows by more
  //  than a few words: every staged shot is fitted to Kling's 2,500 characters.)
  `${noQuotes(one(listener)) || "Whoever is not speaking"} listens ALIVE — breathing, a shift of weight, eyes on ${busy ? "what their hands are doing" : noQuotes(one(speaker)) || "the one who speaks"} — never frozen.`;
/** DO THE SHOT'S WORDS PUT THE LISTENER'S HANDS TO WORK? — the listener named, and a verb of hand work within the six words after
 *  the name, in one clause ("OMAR keeps chopping onions as MEI talks"). The overfit audit, §4.5. */
const HAND_WORK = /\b(?:cooks?|cooking|chops?|chopping|stirs?|stirring|kneads?|kneading|packs?|packing|folds?|folding|types?|typing|writes?|writing|drives?|driving|sews?|sewing|knits?|knitting|cleans?|cleaning|wipes?|wiping|scrubs?|scrubbing|sorts?|sorting|fixes|fixing|mends?|mending|repairs?|repairing|paints?|painting|washes|washing|peels?|peeling|slices?|slicing|pours?|pouring|polishes|polishing|sweeps?|sweeping|unpacks?|unpacking|loads?|loading|tunes?|tuning|deals?|dealing|sketches|sketching|rummages?|rummaging|digs?|digging|hammers?|hammering|works?\s+on|working\s+on|busy\s+with)\b/i;
export function listenerBusy(words: unknown, listener: unknown): boolean {
  const w = one(words), n = nameKey(listener);
  if (!w || !n) return false;
  for (const clause of w.split(/[.;!?]|\s+(?:while|as|whereas|but)\s/i)) {
    const m = new RegExp(`(?<![\\p{L}])${n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}])`, "iu").exec(clause);
    if (m && HAND_WORK.test(clause.slice(m.index + m[0].length).split(/\s+/).slice(0, 7).join(" "))) return true;
  }
  return false;
}
const KEEP_ALL = /Keep (?:EVERYONE|everyone) and the setting EXACTLY as in the starting image —/;
/** A CLIP'S LOOK-NOTES, WITH THE LISTENER ALIVE. The note every clip opens on — "Keep EVERYONE and the setting EXACTLY as
 *  in the starting image … Nobody moves except to talk" (clip-prompt.ts → clipRules) — is about who people ARE, and an
 *  engine reads it as "do not move": it is said of the faces, hair, clothes and place only, the "nobody moves except to
 *  talk" tail goes, and ONE short sentence says the listener lives. The fullest and the tighter note carry the whole
 *  sentence; the shortest, a few words of it. Run AFTER the staging's own rules (acted-staging.ts → stagedRules reads the
 *  note's old wording to find where its hold begins). */
export function aliveRules<T extends ClipNotes>(rules: T, o: { listener?: unknown; speaker?: unknown; /** the listener's hands at work in the shot's words (listenerBusy — the overfit audit, §4.5). Unset: as before */ busy?: boolean }): T {
  // (item E: it read "Keep everyone's FACE, hair and clothes, and the place, as in the starting image — identical faces,
  //  hair, skin tone, clothing…" — the same list twice. The note's own list follows; the lead only says what it is held to.)
  const ident = (s: string): string => s.replace(KEEP_ALL, "As in the starting image —").replace(/[;.]?\s*[Nn]obody moves except to talk\.?/, ".").replace(/\s+/g, " ").trim();
  const alive = listenerAlive(o.listener, o.speaker, o.busy);
  const short = `${noQuotes(one(o.listener)) || "The listener"} listens alive, never frozen.`;
  return { ...rules, look: `${ident(rules.look)} ${alive}`, lookTight: `${ident(rules.lookTight)} ${alive}`, lookShort: `${ident(rules.lookShort)} ${short}` };
}
/** A PHOTOGRAPHED single's look-note. (It was told SOLO_LOOK — "They ACT the way an anime character does while speaking:
 *  the feeling shows plainly in eyes, brows and mouth" — a drawn film's words, said to real faces: the film's singles
 *  were a grin and a wide-eyed pout.) */
export const FILM_SOLO_LOOK = "Keep the person's face, hair and clothes, and the place and its light, EXACTLY as in the starting image — never morphing, ageing or redrawn. ONE person only: nobody else ever comes into the frame. They act the way a film actor does in a close shot — small and true: the eyes, a breath, a slight turn of the head; never a mugging face, never frozen. The background stays gently alive. Add NO new object.";
export const FILM_SOLO_LOOK_TIGHT = "Keep the person's face, hair and clothes, and the place, EXACTLY as in the starting image — never morphing. ONE person only, nobody else enters. Acted small and true, never mugging, never frozen. Add NO new object.";

/* ---- 11 · ONE VOICE PER PERSON FOR THE WHOLE FILM ---- */

/** THE ACCENT, read ONLY off the person's own description words — never a name, never a skin tone. Nothing said → "". */
const ACCENTS: ReadonlyArray<[RegExp, string]> = [
  [/\b(?:latin[ao]s?|latinx|hispanic|mexican|colombian|puerto rican|cuban|dominican|venezuelan|argentin(?:e|ian)|peruvian|chilean|salvadoran|guatemalan)\b/i, "a light, natural Latin American accent"],
  [/\b(?:british|londoner)\b/i, "a light, natural British accent"],
  [/\b(?:scottish|scots(?:man|woman)?)\b/i, "a light, natural Scottish accent"],
  [/\b(?:irish(?:man|woman)?)\b/i, "a light, natural Irish accent"],
  [/\b(?:australian|aussie)\b/i, "a light, natural Australian accent"],
  [/\b(?:french(?:man|woman)?|parisian)\b/i, "a light, natural French accent"],
  [/\bitalian\b/i, "a light, natural Italian accent"],
  [/\bgerman\b/i, "a light, natural German accent"],
  [/\b(?:nigerian|ghanaian|west african)\b/i, "a light, natural West African accent"],
  [/\b(?:jamaican|caribbean)\b/i, "a light, natural Caribbean accent"],
];
export function accentOf(desc: unknown): string {
  // ("a Mexican-American man" grew up speaking American English: nothing is read off a heritage hyphenated with American)
  const d = one(desc).replace(/\b[\p{L}]+[- ]American\b/giu, " ");
  return ACCENTS.find(([re]) => re.test(d))?.[1] || "";
}
const VOICE_AGE = /\bin (?:her|his|their) ((?:(?:early|mid|late)[- ]?)?(?:teens|twenties|thirties|forties|fifties|sixties|seventies|eighties))\b/i;
/* (THE OVERFIT AUDIT, 2026-12-06 — §4.5, the owner: "millions of films made with all realms of generations and requests": "a
 *  25-year-old in an old denim jacket" was given a voice in its seventies — any "old" in the words made the speaker old. An age in
 *  years is read first ("25-year-old", "aged 25", "25 years old"); "young" keeps a voice young; and "old" is the PERSON's only
 *  when it is not a thing's — an old jacket, an old car, an old friend.) */
const VOICE_YEARS = /\b(\d{1,2})(?:[- ]years?[- ]old\b|\s*yo\b)|\baged\s+(\d{1,2})\b/i;
const VOICE_DECADES = ["twenties", "thirties", "forties", "fifties", "sixties", "seventies", "eighties"];
const VOICE_YOUNG = /\b(?:young|younger|youthful|teen\w*|twenty-something|student|kid|boy|girl)\b/i;
const VOICE_OLD = /\b(?:elderly|aged(?!\s+\d)|grey-haired|gray-haired|white-haired|silver-haired)\b|(?<![-\w])old(?!\s+(?:[\w-]+\s+)?(?:jackets?|coats?|jeans|denim|shirts?|t-shirts?|sweaters?|jumpers?|hoodies?|dress(?:es)?|hats?|caps?|boots|shoes|sneakers|trainers|scarf|scarves|bags?|backpacks?|cars?|trucks?|vans?|bikes?|house|home|friends?|flames?|school|times?|clothes|uniforms?|bands?|guitars?|books?|photos?|watch|rings?|necklaces?|town|neighbou?rhood|job))\b/i;
const voiceAgeOf = (d: string): string => {
  const said = VOICE_AGE.exec(d)?.[1]?.toLowerCase();
  if (said) return said;
  const y = VOICE_YEARS.exec(d);
  const yrs = y ? Number(y[1] || y[2]) : NaN;
  if (yrs >= 13 && yrs < 20) return "teens";
  if (yrs >= 20 && yrs < 90) return VOICE_DECADES[Math.floor(yrs / 10) - 2];
  return !VOICE_YOUNG.test(d) && VOICE_OLD.test(d) ? "seventies" : "";
};
/** THE ONE SENTENCE about a speaker's voice — built ONCE per film per person and said, word for word, in every shot they
 *  speak in. The video engine acts every line in a voice of its own, and a voice was described to it only for an actor
 *  whose voice id is in the small catalog (avatar-voice-catalog.ts) or a character's: every stock actor on a designed
 *  "ttv-…" voice got NO description, so the engine made a new voice in each clip — VALENTINA's accent came and went.
 *  From what is known of them: `desc` (the avatar's own words — "a glamorous Latina woman in her late twenties…" — else
 *  the writer's cast line), `gender`, and `timbre` (the catalog voice's own blurb, when they have one). `english` false:
 *  the film is not in English, so no accent of English is named. "" for no name. No quotation mark. */
export function voiceSentence(o: { name: unknown; gender?: "f" | "m" | null; desc?: unknown; timbre?: unknown; english?: boolean }): string {
  const n = noQuotes(one(o.name));
  if (!n) return "";
  const d = one(o.desc);
  const g = o.gender === "f" || o.gender === "m" ? o.gender : /\b(?:woman|girl|lady|she|her|mother|grandmother|sister|aunt|wife|daughter|latina)\b/i.test(d) ? "f" : /\b(?:man|boy|guy|he|his|father|grandfather|brother|uncle|husband|son|latino)\b/i.test(d) ? "m" : null;
  const age = voiceAgeOf(d); // (the overfit audit, §4.5 — an age in years first; an old jacket is no old voice)
  const older = /fifties|sixties|seventies|eighties/.test(age);
  const who = `${g === "f" ? "a woman" : g === "m" ? "a man" : "an adult"}${age ? ` in ${g === "f" ? "her" : g === "m" ? "his" : "their"} ${age}` : ""}`;
  const timbre = noQuotes(one(o.timbre)).replace(/[\s.]+$/, "").toLowerCase();
  const pitch = timbre || (g === "f" ? (older ? "a lower, steady voice" : "a clear, mid-pitched voice") : g === "m" ? (older ? "a deep, slightly rough voice" : "a low, even voice") : "an even, mid-pitched voice");
  const warmth = /\b(?:calm|quiet|stoic|serious|stern|reserved|soft-spoken)\b/i.test(d) ? "calm and level" : /\b(?:bold|glam\w*|lively|bright|confident|energetic)\b/i.test(d) ? "bright and sure of itself" : "warm";
  const accent = accentOf(d);
  // (item E, 2026-12-01 — said once, shorter: "the SAME in every shot" already says every line, and the talking
  //  directions' own "Keep X's voice the SAME as in every other shot" is taken out where this sentence rides: talkOnce)
  const speaks = o.english === false ? "" : accent
    ? `; American English with ${accent}, never stronger, never gone`
    : "; a neutral American accent";
  return ` ${n}'s voice, the SAME in every shot: ${who}, ${pitch}, ${warmth}, unhurried${speaks}.`;
}
/** THE TALKING DIRECTIONS, WITH THE VOICE SAID ONCE (item E). Every talking direction ends "Keep X's voice the SAME as in
 *  every other shot." — and a film with voiceSentence says "X's voice, the SAME in every shot: …" right after it. Where
 *  that sentence rides, the directions' own is taken out (55 characters a shot). Anything else: as it came. */
export function talkOnce(talk: string, voiceDesc: unknown): string {
  return /voice, the SAME in every shot:/.test(String(voiceDesc || "")) ? talk.replace(/\s*Keep [^.]{1,60}?'s voice the SAME as in every other shot\./, "") : talk;
}
/** HOW THE LINE IS SAID, in a film whose faces are told separately (heldClip): the emotion is asked of the VOICE, once.
 *  (The sentence it stands in for — "put that exact emotion and energy into the voice, expressively, NEVER flat or
 *  monotone" — is 55 characters longer and asks for energy the face is then told to hold in.) "" with no tone. */
// (THE OVERFIT AUDIT, 2026-12-06 — §4.5, the owner: "millions of films made with all realms of generations and requests": a comedy's
//  "deadpan" was told "never flat or monotone" in the same sentence. A tone that IS flat keeps its own word, and only that.)
const FLAT_TONE = /\b(?:deadpan\w*|flat(?:ly)?|monoton\w*|expressionless|emotionless|toneless|blank(?:ly)?|robotic\w*)\b/i;
export const deliverLine = (tone: unknown): string => { const t = noQuotes(one(tone)).replace(/[\s.]+$/, ""); return t ? `Deliver it ${t} — that emotion in the VOICE${FLAT_TONE.test(t) ? "" : ", never flat or monotone"}.` : ""; };

/* ---- 12 · NAMES ARE HEARD WRONG ---- */

/** Said to the writer of every acted film ("Tunde" came out "Tuned"; "Valentina" was garbled in each line that had it). */
export const NAMES_SPOKEN =
  "NAMES ARE RARELY SPOKEN — people who know each other almost never say each other's names. In the LINES of this film a name is spoken AT MOST ONCE in the whole film (the first time one of them addresses the other), never as the LAST word of a line, and a name of three or more syllables is spoken in its everyday short form (Valentina is called \"Val\", Alexander \"Alex\"). This is about the words that are SPOKEN only: the NAME before the colon of every CAPTION, \"cast\", \"who\" and every VISUAL keep the full name exactly as it is.";

/** HOW A NAME MAY BE SPOKEN: itself, and — a one-word name of three syllables or more (NAMES_SPOKEN: "Valentina is called
 *  Val") — each of its own first letters, three or more ("Valentin" … "Val"). Longest first. A name of more than one word, or
 *  of fewer syllables ("Jamal", "Omar"), is only itself. */
export function spokenForms(name: string): string[] {
  const n = one(name);
  if (!/^\p{L}+$/u.test(n) || (n.toLowerCase().match(/[aeiouy]+/g) || []).length < 3) return n ? [n] : [];
  return [n, ...Array.from({ length: Math.max(0, n.length - 3) }, (_, k) => n.slice(0, n.length - 1 - k))];
}

/** A NAME IS SPOKEN ONCE — HELD IN CODE. The writer is told (NAMES_SPOKEN) and the first script written after the rule
 *  still had "Jamal! Jamal, get in here, please, right now!"; and a spoken name is where the voice engine garbles (one
 *  film heard "Tundushi", "Tundit" and "Tunday"). In the LINES only (what follows "NAME:" in a CAPTION): after each
 *  name's FIRST spoken use in the film, a later use that only ADDRESSES somebody — set off from the sentence by a comma,
 *  an exclamation mark or a full stop ("Jamal, read it", "Read it, Jamal.", "Jamal!") — is taken out, with its
 *  punctuation; a name that is PART of the sentence ("Jamal already left") stays, and so does every speaker label.
 *  A line that would be left with no words keeps its name (a shout of a name is the line).
 *  …AND ITS SHORT FORM IS THE SAME NAME (the writer lab, round 2): NAMES_SPOKEN tells the writer to say "Val" for Valentina, and
 *  the hold knew only "Valentina" — the live radio film said "Val" in two lines and none was taken out. A name of three syllables
 *  or more is also heard as any of its own first three letters or more (spokenForms); each is that person's one use. */
export function namesOnce<T extends { caption?: string | null }>(scenes: ReadonlyArray<T>, names: ReadonlyArray<string | null | undefined>, o: NamesHeldOptions = {}): { scenes: T[]; cut: number; swapped?: number } {
  // (the sixth film, 2026-12-01 — ACTED_NAME_FORMS: a long name is never an address, a nickname is never said: namesHeld, below)
  if (o.forms) return namesHeld(scenes, names, o);
  const own = Array.from(new Set(names.map((x) => one(x)).filter((x) => x.length >= 2)));
  if (!own.length) return { scenes: scenes.slice(), cut: 0 };
  const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const said = new Set<string>();
  let cut = 0;
  const out = scenes.map((s) => {
    const cap = typeof s.caption === "string" ? s.caption : "";
    const m = /^(\s*[^:]{1,40}:\s*)([\s\S]*)$/.exec(cap);
    if (!m || !m[2].trim()) return s;
    let line = m[2];
    for (const n of own) {
      const key = n.toLowerCase();
      // (namesHeld's call only: a name in a list of the cast is the sentence's own use — kept, and counted as said)
      if (o.listAmong && inNameList(m[2], n, o.listAmong)) { said.add(key); continue; }
      // (the name, or its short form — longest first, so "Valentina" is never read as "Val" and the rest)
      const as = `(?:${spokenForms(n).map(esc).join("|")})`;
      const word = new RegExp(`(?<![\\p{L}\\p{N}])${as}(?![\\p{L}\\p{N}'’])`, "giu");
      if (!word.test(line)) continue;
      // a vocative: at the head ("Jamal, …" / "Jamal! …"), in the middle (", Jamal, …") or at the tail ("…, Jamal.")
      const head = new RegExp(`^(\\s*)${as}\\s*[,!.…—-]+\\s*`, "iu");
      const mid = new RegExp(`\\s*,\\s*${as}\\s*(?=[,.!?…]|$)`, "giu");
      const alone = new RegExp(`(?<=[.!?…]\\s)${as}\\s*[,!.…]+\\s*`, "giu");
      let next = line;
      let took = 0;
      const take = (re: RegExp, keepFirst: boolean) => {
        let first = keepFirst;
        next = next.replace(re, (hit, ...rest) => { if (first) { first = false; return hit; } took++; return typeof rest[0] === "string" && re === head ? rest[0] : ""; });
      };
      const fresh = !said.has(key);
      // (the first use of the film is kept wherever it is; every address after it goes)
      let kept = !fresh;
      for (const re of [head, alone, mid]) { const before = next; take(re, !kept); if (!kept && re.test(before)) kept = true; re.lastIndex = 0; }
      said.add(key);
      next = next.replace(/\s{2,}/g, " ").replace(/\s+([,.!?…])/g, "$1").replace(/([,])\s*([.!?…])/g, "$2").replace(/^[\s,]+/, "").trim();
      if (!/[\p{L}]/u.test(next)) continue;
      cut += took;
      // (what now opens the line, or a sentence of it, opens on a capital)
      line = (next.charAt(0).toUpperCase() + next.slice(1)).replace(/([.!?…]\s+)(\p{Ll})/gu, (_h, gap: string, ch: string) => `${gap}${ch.toUpperCase()}`);
    }
    return line === m[2] ? s : ({ ...s, caption: `${m[1]}${line}` } as T);
  });
  return { scenes: out, cut };
}

/* ---- 12b · A LONG NAME IS NEVER AN ADDRESS, AND NOBODY GETS A NICKNAME (the sixth film, 2026-12-01) ----
 * "The Quiet of Bed Nine": the engine's voice said "Domitina" for "You keep checking that same screen, Valentina" — the
 * owner: Valentina's name "keeps getting garbled". NAMES_SPOKEN told the writer to say a long name in its short form, so the
 * live radio script said "Val" twice — a nickname the cast never had, and still the name's own first sound. Now
 * (ACTED_NAME_FORMS=off: NAMES_SPOKEN and namesOnce exactly as before):
 *   · the writer is told a name is said WHOLE, never shortened, and a long one (three syllables or more) is never said TO
 *     the person — only where a sentence is ABOUT them, and once (NAMES_SPOKEN_WHOLE);
 *   · and in code (namesHeld): a long name used as an ADDRESS ("Valentina, …", "…, Valentina.", "Hey Valentina, …",
 *     "Valentina?") is taken out every time, the first time too; its first use that the sentence NEEDS (subject, object)
 *     stays, and a later one becomes "she"/"her" (or "he"/"him") where that is plainly safe — at the head of a sentence, or
 *     straight after a preposition or a verb — else it stays; a SHORT FORM that is a strict prefix of a longer cast name
 *     ("Val", "Jam") is taken out wherever it is an address — never a name somebody in the cast really has ("Mei", "Raj",
 *     "Jun"), and never a word people call each other ("Man", "Doc"); a name of fewer syllables keeps namesOnce's rule. */
/** THE SWITCH for 12b. */
export const nameFormsOn = (env: Record<string, string | undefined> = typeof process !== "undefined" ? process.env : {}): boolean => (env.ACTED_NAME_FORMS || "").trim().toLowerCase() !== "off";
/** Said in the place of NAMES_SPOKEN with ACTED_NAME_FORMS on (reviewBrief's `nameForms`). */
// (THE OVERFIT AUDIT, 2026-12-06 — §4.4, the owner: "millions of films made with all realms of generations and requests": a long
//  name could never be said to its owner, not even once — a romance's one "Alexander." at the door, a mother calling her
//  daughter. It may be, once, and never as the line's last word; namesHeld drops only the repeats.)
export const NAMES_SPOKEN_WHOLE =
  "NAMES ARE RARELY SPOKEN — people who know each other almost never say each other's names. In the LINES of this film a name is spoken AT MOST ONCE in the whole film, and never as the LAST word of a line. A name is always said WHOLE: never shortened and never a nickname (Valentina is never \"Val\", Alexander never \"Alex\"). A long name (three or more syllables) may be said TO the person once, never as the last word of a line (\"Valentina, …\" — never \"…, Valentina.\"). This is about the words that are SPOKEN only: the NAME before the colon of every CAPTION, \"cast\", \"who\" and every VISUAL keep the full name exactly as it is.";
export type NamesHeldOptions = { /** ACTED_NAME_FORMS (nameFormsOn): the sixth film's rules — namesHeld */ forms?: boolean; /** who is a woman ("f") or a man ("m"), by name: the pronoun a long name's later use becomes (unknown: it stays) */ genders?: Readonly<Record<string, "f" | "m" | null | undefined>> | null; /** (namesHeld's own call of namesOnce) the WHOLE cast: a name a comma joins to another of these is a LIST, never an address — inNameList */ listAmong?: ReadonlyArray<string | null | undefined> | null };
/** A NAME IN A LIST OF THE CAST — "It was the three of us that night: me, Omar, Valentina.", "Omar, Valentina and me": the
 *  comma beside the name joins it to ANOTHER cast name, so it is the list's comma, never an address's. Such a name is never
 *  cut and never made "she"/"her" (the repair's own find, 2026-12-02: that line came out "…: me."). */
export function inNameList(line: string, name: unknown, all: ReadonlyArray<string | null | undefined>): boolean {
  const n = one(name);
  const others = Array.from(new Set(all.map((x) => one(x)).filter((x) => x.length >= 2 && x.toLowerCase() !== n.toLowerCase())));
  if (!n || !others.length) return false;
  const me = escRe(n), them = `(?:${others.map(escRe).join("|")})`;
  const A = "(?<![\\p{L}\\p{N}])", B = "(?![\\p{L}\\p{N}'’])", J = "\\s*,\\s*(?:(?:and|or)\\s+)?";
  return new RegExp(`${A}${them}${B}${J}${me}${B}|${A}${me}${B}${J}${them}${B}`, "iu").test(line);
}
/** A LONG NAME: one word of three syllables or more (spokenForms' own rule) — "Valentina"; never "Jamal", "Omar" or "Mei". */
export const longName = (name: unknown): boolean => { const n = one(name); return /^\p{L}+$/u.test(n) && (n.toLowerCase().match(/[aeiouy]+/g) || []).length >= 3; };
// (words people call each other, or say to anybody — never taken for a nickname, whatever name they begin)
const CALLED_ANYBODY = new Set(["man", "mom", "mum", "mam", "dad", "son", "sis", "bro", "kid", "hon", "honey", "doc", "sir", "pal", "mate", "dude", "babe", "baby", "boss", "god", "lord", "yes", "yeah", "now", "wait", "look", "come", "stop", "hey", "okay", "please", "well", "right", "sure", "fine", "good", "great", "love", "dear", "bud", "buddy", "guys", "girl", "boy", "nan", "nana", "gran", "aunt", "uncle", "chief", "nurse", "miss", "mister", "mama", "papa", "mommy", "daddy", "darling", "friend", "brother", "sister", "kiddo", "sweetie", "listen", "hold", "run", "help", "stay", "quiet", "enough", "sorry", "thanks", "again", "here", "there", "what", "who", "why", "how", "see", "hello", "oma", "opa",
  // (…and the everyday words a stock name begins with — ANDRE "And? What did the caller say?", THEO "The— the door", DIEGO, HASAN,
  //  MAYA, POPPY, CARLOS, SUNNY, KEEPER, PETE: never cut as a nickname — the repair, 2026-12-02)
  "and", "the", "but", "die", "her", "his", "has", "can", "did", "was", "may", "pop", "car", "sun", "keep", "pet"]);
/** A CAST NAME'S INVENTED SHORT FORMS — its strict first letters, three or more ("Val" … "Valentin" for VALENTINA, "Jam" and
 *  "Jama" for JAMAL), never one that is the whole name of somebody in `all` (a cast with MEI and MEIRA: "Mei" is MEI) and
 *  never a word people call each other ("Man" for MANUEL). One-word names only. */
export function shortFormsOf(name: unknown, all: ReadonlyArray<string | null | undefined> = []): string[] {
  const n = one(name);
  if (!/^\p{L}+$/u.test(n) || n.length < 4) return [];
  const whole = new Set(all.map((x) => one(x).toLowerCase()).filter(Boolean));
  const out: string[] = [];
  for (let k = n.length - 1; k >= 3; k--) {
    const f = n.slice(0, k);
    const low = f.toLowerCase();
    if (!whole.has(low) && !CALLED_ANYBODY.has(low)) out.push(f);
  }
  return out;
}
// (what may stand before a name said as an address — "Hey Valentina, …" keeps its "Hey")
const ADDRESS_LEAD = "(?:hey|oh|look|listen|okay|ok|come on|please|wait|no|yes|god|right|honey)";
// (what may stand before a name that is the OBJECT of the sentence — "I told Valentina", "with Valentina": a pronoun reads there)
// (never a word that can open a clause — "before Valentina gets back", "like Valentina said", "I knew Valentina would": a pronoun
//  there is "her gets back")
const OBJECT_BEFORE = "(?:to|with|for|at|about|from|of|on|behind|near|without|beside|told|tell|tells|ask|asked|asks|call|called|calls|heard|hear|hears|saw|see|sees|seen|let|help|helped|need|needs|needed|want|wants|wanted|trust|trusted|found|find|finds|leave|left|meet|met|warn|warned|show|showed|give|gave|wake|woke|follow|followed|watch|watched|keep|kept|take|took|bring|brought)";
// (…and never when the name is the SUBJECT of a clause that verb opens — "I heard Valentina is leaving", "I saw Valentina was
//  crying", "We found Valentina had locked the door", "I heard Valentina left": a verb of its own, or a word that only stands
//  before one, comes next. The name then stays — the repair, 2026-12-02)
const CLAUSE_AFTER = "(?:and|or|is|was|were|has|had|have|would|will|could|can|did|does|do|should|might|must|may|isn['’]t|wasn['’]t|weren['’]t|hasn['’]t|hadn['’]t|haven['’]t|didn['’]t|doesn['’]t|don['’]t|won['’]t|can['’]t|wouldn['’]t|couldn['’]t|shouldn['’]t|never|always|already|just|still|also|even|only|really|left|went|came|said|told|knew|got|ran|fell|felt|kept|made|took|thought|lost|gave|sat|stood|slept|woke|saw|heard|found|\\p{L}+ed)";
/** A NAME (or a short form) SAID AS AN ADDRESS, taken out of one line — at its head or a sentence's ("Valentina, …",
 *  "Valentina? …", "Hey Valentina, …" — the "Hey" stays), or after a comma ("…, Valentina." / "…, Valentina, …"). A name
 *  with no comma or stop beside it is part of the sentence and stays. `took`: how many went. */
export function dropAddress(line: string, form: string): { line: string; took: number } {
  const f = escRe(one(form));
  if (!f) return { line, took: 0 };
  let out = line;
  let took = 0;
  const head = new RegExp(`(^\\s*|[.!?…]\\s+)(${ADDRESS_LEAD},?\\s+)?${f}(?![\\p{L}\\p{N}'’])\\s*([,!.?…—–-]+)\\s*`, "iu");
  const mid = new RegExp(`\\s*,\\s*${f}(?![\\p{L}\\p{N}'’])\\s*(?=[,.!?…]|$)`, "iu");
  for (let k = 0; k < 6; k++) {
    // (the word before the name keeps the stop the name had: "Oh, Valentina." is "Oh.", "Yes, Valentina?" is "Yes?" — never "Oh,"
    //  with the question lost; a comma after the name is a comma — "Hey Valentina, the line's lit" is "Hey, the line's lit")
    const a = out.replace(head, (_hit, lead: string, intj: string | undefined, stop: string) => `${lead}${intj ? `${intj.replace(/[,\s]+$/, "")}${/[.!?…]/.test(stop) ? stop.replace(/[,—–-]+/g, "") : ","} ` : ""}`);
    const b = a.replace(mid, "");
    if (b === out) break;
    took += (a !== out ? 1 : 0) + (b !== a ? 1 : 0);
    out = b;
  }
  return { line: out, took };
}
/** …and the line tidied after it: no doubled space, no space before a stop, no ", ." — and a capital where a sentence opens. */
const tidyLine = (s: string): string => {
  const t = s.replace(/\s{2,}/g, " ").replace(/\s+([,.!?…])/g, "$1").replace(/([,])\s*([.!?…])/g, "$2").replace(/^[\s,]+/, "").trim();
  return (t.charAt(0).toUpperCase() + t.slice(1)).replace(/([.!?…]\s+)(\p{Ll})/gu, (_h, gap: string, ch: string) => `${gap}${ch.toUpperCase()}`);
};
/** namesOnce with ACTED_NAME_FORMS on — see 12b above. In the LINES only; a speaker label is never touched, and a line that
 *  would be left with no words keeps what it had (a shout of a name is the line). `cut`: addresses taken out; `swapped`: later
 *  uses of a long name said as "she"/"her" instead. */
export function namesHeld<T extends { caption?: string | null }>(scenes: ReadonlyArray<T>, names: ReadonlyArray<string | null | undefined>, o: NamesHeldOptions = {}): { scenes: T[]; cut: number; swapped: number } {
  const own = Array.from(new Set(names.map((x) => one(x)).filter((x) => x.length >= 2)));
  if (!own.length) return { scenes: scenes.slice(), cut: 0, swapped: 0 };
  const genderOf = (n: string): "f" | "m" | null => {
    const g = o.genders ? Object.entries(o.genders).find(([k]) => one(k).toLowerCase() === n.toLowerCase())?.[1] : null;
    return g === "f" || g === "m" ? g : null;
  };
  // (the name as a line writes it: "Valentina", "VALENTINA" or "valentina" — a sentence's own capital is read off the line)
  const anyCase = (n: string): string => `(?:${Array.from(new Set([n.charAt(0).toUpperCase() + n.slice(1).toLowerCase(), n.toUpperCase(), n.toLowerCase()])).map(escRe).join("|")})`;
  const said = new Set<string>();
  let cut = 0;
  let swapped = 0;
  const out = scenes.map((s) => {
    const cap = typeof s.caption === "string" ? s.caption : "";
    const m = /^(\s*[^:]{1,40}:\s*)([\s\S]*)$/.exec(cap);
    if (!m || !m[2].trim()) return s;
    const speaker = one(m[1].replace(/:\s*$/, "")).toLowerCase();
    let line = m[2];
    const take = (r: { line: string; took: number }): void => { if (r.took && /[\p{L}]/u.test(r.line)) { line = tidyLine(r.line); cut += r.took; } };
    for (const n of own) {
      // 1) an invented short form said as an address goes, every time — of ANY cast name ("Val", "Jam")
      for (const f of shortFormsOf(n, own)) take(dropAddress(line, f));
      // (a name in a LIST of the cast — "me, Omar, Valentina" — is the sentence's own use: never cut, never "she"; it counts
      //  as said — inNameList)
      if (inNameList(m[2], n, own)) { said.add(n.toLowerCase()); continue; }
      if (!longName(n)) {
        // (…and a shorter name said to somebody as the LAST word of a line — NAMES_SPOKEN's "never as the LAST word", where the
        //  sixth film's voice said "Domitina" — goes, its first use too: "…over there, Jamal." is "…over there.")
        // (a ONE-word name only: a cast entry of several words — the figure, "the old patient in bed nine" — said at a line's end
        //  is the words that say who "her" is, and its first use stays, as namesOnce keeps it — the repair, 2026-12-02)
        const tail = new RegExp(`\\s*,\\s*${escRe(n)}(?![\\p{L}\\p{N}'’])\\s*(?=[.!?…]*\\s*$)`, "iu");
        if (!/\s/.test(n) && tail.test(line)) take({ line: line.replace(tail, ""), took: 1 });
        continue;
      }
      const key = n.toLowerCase();
      // 2) a LONG name said as an address goes — the first time too (never her own name in her own mouth: "Valentina. Night
      //    Line, you're on the air." is a host saying who she is, not an address — the repair, 2026-12-02)
      // (THE OVERFIT AUDIT, 2026-12-06 — §4.4, the owner: "millions of films made with all realms of generations and requests":
      //  the FIRST address now stays, as NAMES_SPOKEN_WHOLE says — unless it is the line's last word; a REPEAT goes, as before)
      if (speaker !== key && (said.has(key) || new RegExp(`(?<![\\p{L}\\p{N}])${escRe(n)}(?![\\p{L}\\p{N}'’])[\\s.!?…,"”'’]*$`, "iu").test(line))) take(dropAddress(line, n));
      if (!new RegExp(`(?<![\\p{L}\\p{N}])${escRe(n)}(?![\\p{L}\\p{N}])`, "iu").test(line)) continue;
      // 3) …what is left is the sentence's own use: the first in the film stays; a later one is "she"/"her" where that is
      //    plainly safe (the head of a sentence before a lower-case word; straight after a preposition or a verb) — else it stays
      if (!said.has(key)) { said.add(key); continue; }
      const g = genderOf(n);
      if (!g || speaker === key) continue;
      const subj = g === "f" ? "She" : "He", obj = g === "f" ? "her" : "him";
      let next = line.replace(new RegExp(`(^\\s*|[.!?…]\\s+)${anyCase(n)}(?![\\p{L}\\p{N}'’])(?=\\s+(?!and\\b|or\\b)\\p{Ll})`, "gu"), (_h, lead: string) => `${lead}${subj}`);
      next = next.replace(new RegExp(`(?<![\\p{L}\\p{N}])(${OBJECT_BEFORE})\\s+${anyCase(n)}(?![\\p{L}\\p{N}'’])(?!\\s+${CLAUSE_AFTER}(?![\\p{L}\\p{N}'’]))`, "giu"), (_h, before: string) => `${before} ${obj}`);
      if (next !== line) { swapped++; line = next; }
    }
    return line === m[2] ? s : ({ ...s, caption: `${m[1]}${line}` } as T);
  });
  // 4) a name of fewer syllables ("Jamal", "Mei"): namesOnce's own rule, word for word — its first use stays wherever it is,
  //    a later address goes
  const shorter = namesOnce(out, own.filter((n) => !longName(n)), { listAmong: own });
  return { scenes: shorter.scenes, cut: cut + shorter.cut, swapped };
}

/* ═══════════════════ ITEMS 2–6 OF THE SAME REVIEW ═══════════════════
 * The single for an annoyed line was a big grin; the man was drawn into a room the script had her enter alone; the
 * analog clock read 2:13 for 2:28; an invented zombie man stood in the lit corridor; and the patient the idea is about
 * was never shown once. */

/* ---- 2 · THE FEELING OF A LINE, UNDERPLAYED ---- */

/*  (THE OVERFIT AUDIT, 2026-12-06 — §4.2. The owner: "There can be grins in horror movies homie" / "we plan to have millions of
 *   films made with all realms of generations and requests". The feelings allowed to smile were a short list from the nurse
 *   films: "excited", "joyful", "in love", "giddy", "triumphant", "smug", "grateful" and "hopeful" were all told "No smile and no
 *   grin." The list now has the other genres' smiling feelings too ("joyless" is no joy).) */
const MAY_SMILE = /\b(?:jok\w*|laugh\w*|amused|playful\w*|teasing\w*|grin\w*|smil\w*|delighted|happ(?:y|ily)|cheerful\w*|warm\w*|fond\w*|tender\w*|affectionate\w*|flirt\w*|relieved|proud\w*)\b/i;
/*  (…the audit's added words are their OWN list — the review of §4.2: "terrified but hopeful", "scared, loving", "afraid, grateful
 *   he came" became smile-allowed through them, and a frightened horror line lost its held face, its "no grin" and its held fear.
 *   They let a feeling smile only where it names no fear (AFRAID): excited, joyful and in love still smile in every genre.) */
const MAY_SMILE_MORE = /\b(?:excit\w*|ecstatic|elat\w*|overjoy\w*|giddy|glee\w*|joy(?!less)\w*|thrill\w*|glad|triumph\w*|smug\w*|cocky|mischiev\w*|grateful|lov(?:e|ing)|adoring|smitten|silly|goof\w*|charm\w*|beam\w*|sheepish|hopeful|celebrat\w*)\b/i;
/** (may these words smile? MAY_SMILE, or the audit's added words where no fear is named) */
const maySmile = (x: string): boolean => MAY_SMILE.test(x) || (MAY_SMILE_MORE.test(x) && !AFRAID.test(x));
/** WHAT THE ONE WE LOOK AT FEELS IN A SHOT, in a few plain words: the writer's own "feel" for the shot when it gave one,
 *  else its TONE (how the line is said — written for the voice, and until today read by the voice only). `smile`: only a
 *  feeling that is warm or a joke may smile. Never a quotation mark (it goes into pictures and clips). */
export function feelingOf(o: { feel?: unknown; tone?: unknown }): { feel: string; smile: boolean; /** the line itself is a JOKE said aloud (its feel or tone says so): the one case a smile may show teeth — smileCap */ joke: boolean; from: "feel" | "tone" | "" } {
  const tidy = (v: unknown): string => noQuotes(one(v)).replace(/[\s.;,]+$/, "").slice(0, 70);
  const feel = tidy(o.feel), tone = tidy(o.tone);
  const joke = SAID_AS_A_JOKE.test(`${feel} ${tone}`);
  if (feel) return { feel, smile: maySmile(`${feel} ${tone}`), joke, from: "feel" };
  if (tone) return { feel: `as somebody speaking ${tone}`, smile: maySmile(tone), joke, from: "tone" };
  return { feel: "", smile: false, joke: false, from: "" };
}
// ("playful, masking his own unease" is NOT a joke said aloud — it allowed "a small smile", and the fourth film's single
//  for it was a wide open-mouthed laugh: the stock portrait's own grin, let through by those words. Item C, 2026-12-01.)
const SAID_AS_A_JOKE = /\b(?:jok(?:e|es|ing|ingly)|kidding|teas(?:e|es|ing|ingly)|laugh(?:s|ing|ingly)?|wisecrack\w*|quip\w*|deadpan)\b/i;
/** THE SMILE, CAPPED IN WORDS (item C). No smile allowed: none. A smile allowed: a closed-mouth half-smile at most — no
 *  teeth, no laugh — unless the line itself is a joke said aloud, which keeps the small real smile it had. */
export function smileCap(f: { smile: boolean; joke?: boolean }, short = false): string {
  if (!f.smile) return short ? "no grin" : "No smile and no grin.";
  if (f.joke) return short ? "a small smile at most" : "At most a small, real smile — never a wide grin.";
  return short ? "a closed-mouth half-smile at most, no teeth, no laugh" : "At most a closed-mouth half-smile: the lips together, no teeth showing, no laugh — never a grin.";
}
/** …said to the PICTURE a spoken shot is filmed from (the single, the over-the-shoulder, a one-person place): the seed
 *  sets the face and the clip then plays it — the film's single for "I just want to get through rounds tonight" was a
 *  wide bright grin. */
export function heldFace(name: unknown, f: { feel: string; smile: boolean; joke?: boolean }): string {
  const n = noQuotes(one(name)) || "The one we see";
  return `THE FACE — what ${n} feels in this shot: ${f.feel || "what this moment is, quietly"}. It is UNDERPLAYED, the way a film actor plays it: held in, showing only in the eyes and the set of the mouth. ${smileCap(f)} ${feelsFear(f) ? `${FEAR_HELD} ` : ""}Never bulging or wide-staring eyes, never a pout, never a mugging or posed face — and never a blank one.`;
}
/** …and to the CLIP, short (it rides with the talking directions, which the prompt builder never drops). `noSmileSaid`:
 *  the sentence before it already says this one does not smile (acted-staging.ts → faceNote, a horror film) — "no grin"
 *  is then not said twice (item E). A feeling of FEAR is capped as the smile is (item J): the eyes a little wider, and
 *  never the open-mouthed grimace the fifth film's MEI gave for "There's someone standing there". */
export function heldClip(name: unknown, f: { feel: string; smile: boolean; joke?: boolean }, o: { noSmileSaid?: boolean; /** ROUND 12 — ALONE, ACTED INWARD (soloInward; ACTED_SOLO_INWARD): no bad face named — Kling O3 has no negative prompt, so "a gaping mouth, a gasp" beside the line is a word for one; the positive sentence after it says the mouth. Unset: as before */ inward?: boolean } = {}): string {
  const n = noQuotes(one(name)) || "The speaker";
  if (o.inward) {
    // (…and a feeling's own smiling words are not said beside it either: "unnerved, half-amused disbelief" is "unnerved")
    const feel = f.feel.split(/\s*,\s*/).filter((p) => p && !maySmile(p)).join(", ");
    // (the repair: "the breath held" beside a spoken line is the cue for the very gasp this was for — nobody speaks holding it)
    return `${n}'s face is UNDERPLAYED${feel ? ` (${feel})` : ""}: ${feelsFear(f) ? "the eyes a little wider, the voice kept quiet and even" : "in the eyes and the set of the mouth"} — never blank.`;
  }
  const cap = !f.smile && o.noSmileSaid ? "" : `${smileCap(f, true)}, `;
  return feelsFear(f)
    ? `${n}'s face is UNDERPLAYED${f.feel ? ` (${f.feel})` : ""}: the eyes a little wider — ${cap}never a gaping mouth, a gasp or a scream face.`
    : `${n}'s face is UNDERPLAYED${f.feel ? ` (${f.feel})` : ""}: in the eyes and the set of the mouth — ${cap}never blank.`;
}
/* ---- J · FEAR, UNDERPLAYED (the fifth film's review, 2026-12-01) ----
 * MEI's shot for "There's someone standing there, in the corner, facing the wall" (feel "frozen, breath caught") was a
 * wide-eyed, open-mouthed grimace — as much too much as the grins were. Fear is capped in words the way the smile is. */
/*  (THE OVERFIT AUDIT, 2026-12-06 — §4.2. The owner: "There can be grins in horror movies homie" / "millions of films … all realms
 *   of generations and requests". "Stunned" and "shocked" counted as FEAR — a romance stunned at a proposal, a comedy's shocked
 *   double-take were capped as a frightened face. They are out of AFRAID; and a LOUD line (saidLoud — a scream, a shout) is never
 *   capped as fear: "never a scream face" beside a screamed line fought the line itself — feelsFear `loud`.) */
const AFRAID = /\b(?:afraid|scared|fear\w*|frighten\w*|terrif\w*|terror|horrif\w*|dread\w*|panic\w*|trembl\w*|shak(?:y|ing|en)|petrified|aghast|frozen|freez\w*|spooked|alarmed|breath (?:caught|catches|catching|held|holds|stops|stopped))\b/i;
/** Is the feeling of this shot FEAR (its "feel", else its tone)? `loud` (§4.2): a loud line — never. */
export const feelsFear = (f: { feel?: string | null; loud?: boolean }): boolean => !f.loud && AFRAID.test(one(f.feel));
/** …what the PICTURE of such a shot is told (heldFace): the face of a frightened person in a real film. */
export const FEAR_HELD = "Fear is held in: the eyes widen only a little, the breath stops, the mouth stays nearly closed — never an open-mouthed gasp, a scream face or bulging eyes.";
/** What the WRITER is told: one more field on every shot we look at somebody in. */
/*  (THE OVERFIT AUDIT, 2026-12-06 — §4.2, the owner: "There can be grins in horror movies homie" / "millions of films … all realms
 *   of generations and requests": "a smile only where the line is a joke or is warm" left a win, a flirt, relief and pride
 *   straight-faced in every genre. A smile wherever the moment has one.) */
export const FEEL_FIELD =
  "THE FEELING OF EVERY SHOT — each shot WITH a line, and each \"react\", also has \"feel\": two to five plain words for what the one we are looking at FEELS at that moment, the way a film actor is told it (\"annoyed, too tired to argue\"; \"afraid and hiding it\"; \"relieved\"). It fits the line and its TONE — the film draws that face before a word is said. Real people underplay: write the SMALL true feeling, never \"terrified, screaming\"; and a smile wherever the moment has one — a joke, warmth, relief, pride, a win, flirting.";

/* ---- 3 · WHOSE FIGURE IT IS, AND WHERE IT STANDS ---- */

/** Said to a HORROR film's writer when the maker picked NO monster (a film written in one answer). */
export const OWN_FIGURE =
  "WHOSE FIGURE IT IS — nobody chose a creature for this film, so what the two fear is THE IDEA'S OWN and nothing else. Return one more field beside \"title\": \"figure\".\n" +
  // (THE OVERFIT AUDIT, 2026-12-06 — §4.3, the owner: "a patient back in bed is extremely specific yo": the first figure every
  //  horror writer was shown was bed nine's patient in her gown. Now a lighthouse keeper and a night watchman.)
  "  · When the idea HAS somebody or something to fear (the man who never leaves the lighthouse; the neighbour who never leaves his window; the woman in the lake): \"figure\" is its name exactly as the idea calls it, and it has a \"cast\" entry after the two that STARTS with that same name — its look taken from the IDEA and nothing added to it: how old, the hair, the build, what it WEARS (a night watchman wears his uniform) and at most one thing that is off about it. A PERSON the idea names is a person — never a monster, a zombie or a corpse. Every VISUAL that shows it calls it by that name.\n" +
  // (…and its ending is said ONE way, the way THE LAST SHOT says it — the film's last line in the shot before the last.
  //  "The shot BEFORE it is an insert" stood here, beside "the last words of the film are the line of the shot BEFORE it":
  //  no shot can be both. And THE LAST SHOT's "a tall shape in the dark" is this film's found thing, never somebody —
  //  the writer lab, round 1, 2026-12-01)
  "  · When the idea has NOBODY and NOTHING to fear in it — only a place, a sound, a thing that is found — \"figure\" is \"none\": this film shows NO figure in any shot. Its LAST shot is then not a thing in the dark: it is the two, where they are, stopped dead by what they have FOUND or SEEN — that very thing IN the picture with them (the empty chair, the open door, the note in a hand) — and the film's last line is the shot before it, as THE LAST SHOT says. In such a film, wherever THE LAST SHOT and the rules after it speak of \"the thing\", a shape in the dark or a figure at the end, that is THIS thing found — never somebody. Never invent a creature, a ghost or a stranger the idea did not have.";
/** …the same, to a long film's PLAN (it chooses the cast every scene is handed). */
// (the overfit audit, §4.3 — the same swap as OWN_FIGURE's: "the old patient in bed nine" → the lighthouse)
export const FIGURE_PLAN = "WHOSE FIGURE IT IS — nobody chose a creature for this film, so what the two fear is THE IDEA'S OWN and nothing else. When the idea HAS somebody or something to fear (the man who never leaves the lighthouse; the woman in the lake), \"cast\" has a THIRD entry after the two: its name exactly as the idea calls it, then its look taken from the IDEA and nothing added — how old, the hair, the build, what it WEARS, at most one thing that is off about it; a PERSON the idea names is a person, never a monster, a zombie or a corpse. When the idea has nobody and nothing to fear in it, \"cast\" is the two and NOBODY else, and the last scene ends on what the two FIND or SEE — never on a creature, a ghost or a stranger the idea did not have. And whenever the film's ENDING SHOWS somebody or something besides the two (a figure standing in the corner), that one IS the third \"cast\" entry — it is REQUIRED, and the last scene's \"what\" names it by that entry's name.";
/** …and, to every horror film with the grammar: where its figure is seen. Said late, as THE LAST SHOT's correction. */
/*  (THE OVERFIT AUDIT, 2026-12-06 — §4.1. The owner: "There can be grins in horror movies homie". "— nobody smiles." covered the
 *   FIGURE too: the woman in the lake whose smile is far too wide was told not to. It is the two who do not smile now.) */
export const FIGURE_FAR_AND_DARK =
  // (…and the overfit audit, §4.3, the owner: "a patient back in bed is extremely specific yo" — its example figure was bed
  //  nine's patient staring at her corner; now a woman on a pier. figureEarlyScene and PLAN_FIGURE_SEEN say the same.)
  "WHERE THE FIGURE IS SEEN — a figure the idea SHOWS from the start (a woman at the end of the pier, staring at the water; a neighbour at his window, watching) is SEEN that way, plainly, in one of the first shots: that is not the scare, it is the fact the film is about; the scare is what CHANGES. (A figure the idea has only HEARD — a voice, a caller — or dead is not one: it gets its ONE look at the end.) Write that early shot — in the FIRST THIRD of the film, never shot 1 — as the two SEEING it from where they stand: its VISUAL names the two AND the figure by its \"cast\" name, far from them (through an open door, across the room or the street); a \"hold\" or a shot with a line, never an \"insert\" (nobody is in an insert) and never \"solo\". And ONE correction to THE LAST SHOT: when the figure stands in the open at the end it is FAR from the two and in the DARK part of the place — at the far end of the corridor, in the unlit corner, beyond the doorway — small in the frame and still; never in the light, never beside, between or right behind them. The two fit it: either they have not seen it and are still, or they see it and are afraid — neither of the two smiles (the figure itself may).";
/** Does the treatment say this film has NO figure ("figure": "none")? */
export const noFigure = (figure: unknown): boolean => /^(?:none|nobody|nothing|no one|no figure)\.?$/i.test(one(figure));
/** THE STORY'S OWN FIGURE, as its writer named it: the "cast" line (not one of the two who talk) whose name is the
 *  treatment's "figure". Null: not named, named "none", or no such cast line (the film then reads its script as it did). */
export function namedFigure(o: { figure?: unknown; cast?: ReadonlyArray<string | null | undefined> | null; speakers?: ReadonlyArray<string | null | undefined> }): { entry: string; name: string; creature: boolean } | null {
  const want = one(o.figure).toLowerCase().replace(/^(?:the|a|an)\s+/, "").replace(/[\s.]+$/, "");
  if (!want || noFigure(o.figure)) return null;
  const two = (o.speakers || []).map((s) => nameKey(s)).filter(Boolean);
  const head = (e: string): string => (e.split(/[,:—–(]/)[0] || "").trim();
  const bare = (e: string): string => head(e).toLowerCase().replace(/^(?:the|a|an)\s+/, "");
  const lines = (o.cast || []).map((e) => one(e)).filter((e) => !!e && !two.includes(nameKey(head(e))));
  const hit = lines.find((e) => bare(e) === want) || lines.find((e) => { const b = bare(e); return !!b && (b.includes(want) || want.includes(b)); });
  if (!hit) return null;
  return { entry: hit, name: head(hit), creature: /\b(?:ghost|creature|monster|demon|beast|thing|shadow|spirit|wraith)\b/i.test(head(hit)) };
}
/* (WHERE A REVEAL'S FIGURE STANDS, under the grammar — far, dark, small, and nobody smiles — is ONE build, in the reveal's
 *  own prompt builder: acted-staging.ts → revealPicture({ far: true }), REVEAL_FAR_WHERE, REVEAL_FAR_FACES. The
 *  farReveal that stood here rewrote one clause of the finished prompt and left "the light has dimmed … around them" and
 *  "both have frozen, faces drained" beside it, past the length both editors read: removed in the review, 2026-12-01.) */

/* ---- 4 · YOU CAN FOLLOW IT: SEEN, NOT ONLY SAID — AND ONE OF THE TWO MAY BE ALONE ---- */

export const SOUND_OFF =
  "WATCHED WITH THE SOUND OFF, THE FILM IS STILL FOLLOWED — a picture is drawn from its VISUAL and from nothing else, so:\n" +
  // (its examples are of more than one story — every idea was sent the nurse film's own, and its corner and stare could
  //  leak into a film that has none: the writer lab, round 1)
  // (…and THE OVERFIT AUDIT, 2026-12-06 — §4.3, the owner: "a patient back in bed is extremely specific yo, we plan to have
  //  millions of films made with all realms of generations and requests": its examples were STILL the nurse film's — the patient
  //  staring at her corner, flat sheets over an empty bed — and "every fact … in the first third" showed an idea's twist early.
  //  Now a man hiding a dog and a burnt cake, and the setup only: never the turn, the twist or the ending.)
  "  · EVERY FACT THE IDEA GIVES IS SEEN, in a shot of its own, in the FIRST THIRD of the film: who it is about, where, and what is wrong, the way the idea has it (a man hiding a dog from his landlord: an early shot SHOWS him with the dog, hushing it; a door they locked that now stands open: an early shot SHOWS it standing open) — the idea's SETUP, never its turn, its twist or its ending, which come when the story reaches them. Somebody the idea has only HEARD, or dead, is not shown for it: what is seen is what they leave (the blinking phone line, the empty chair). A fact that is only talked about was never in the film.\n" +
  "  · A LINE NEVER SAYS WHAT ITS OWN PICTURE CONTRADICTS: write the VISUAL so that it shows what the line says (a line about a burnt cake is said over a shot whose VISUAL shows the cake, black and smoking; a line about an empty chair, over an empty chair).\n" +
  // (…and they have ARRIVED there, and what the place's later shots turn on is in it — items H and I of the fifth film's
  //  review: the basement was drawn from "Omar steps down first", so "Nobody's down here, it's just boxes and that old
  //  furnace" was said on the stairs; and the hallway was drawn from a shot with no dog in it, so MEI talked to nothing)
  "  · THE FIRST SHOT IN EVERY PLACE shows where we are and who is there — the two have ARRIVED: its VISUAL has them IN the place its WHERE names (down on the basement floor among the boxes), never still on the way there. Going from one place to another is a WHERE of its own (the cellar stairs; then the basement). And whatever a later shot in that place turns on that is already there — the dog pressed flat by the far wall, the boxes, the old furnace — is named in that FIRST shot's VISUAL too: the place's picture is drawn from that one shot, and what it does not name is not in it.\n" +
  "  · AN OBJECT THE STORY TURNS ON IS SEEN BEING FOUND — in a hand, in a shot of its own, before anybody speaks of it.";
/** …to ONE SCENE of a long film (written scene by scene): the same, without what only a whole film can be asked. */
export const SOUND_OFF_PART = SOUND_OFF.split("\n").filter((l) => !l.includes("EVERY FACT THE IDEA GIVES IS SEEN")).join("\n");
/** …and to a SHORT film (fewer than FIGURE_EARLY_SHOTS: four shots are about 23 seconds). "Every fact the idea gives, in a
 *  shot of its own, in the first third" is shots 1 and 2 — while its size says "tell the ONE moment of it that matters"
 *  (film-length.ts → storySize): the nurse idea's four facts cannot all be in two shots, and nothing held which rule broke
 *  (the writer lab, round 1, 2026-12-01). A short film SHOWS its one moment, and leaves the rest of the idea out. */
// (…and its found object, in the shots a film this short has — the writer lab, round 2: "in a shot of its own" was a beat the
//  film was told it had none of; it now has ONE insert at most — GRAMMAR_BEATS_SHORT_HORROR)
// (THE OVERFIT AUDIT's review, 2026-12-06 — §4.3. The owner: "a patient back in bed is extremely specific yo, we plan to have
//  millions of films made with all realms of generations and requests". SOUND_OFF and its opening copy were swapped, this short
//  copy was not: every short film with the beats, comedy and romance too, was shown the nurse film's "empty bed".)
export const SOUND_OFF_SHORT = SOUND_OFF.split("\n").map((l) => (l.includes("EVERY FACT THE IDEA GIVES IS SEEN")
  ? "  · WHAT IS WRONG IS SEEN — a film this short tells ONE moment of the idea, and that moment is SEEN, not only said: what the two are facing (the door standing open, the note in a hand, the cake on the floor) is in a VISUAL before anybody speaks of it. Only what that one moment needs is shown; the rest of the idea is left out, never crammed in."
  : l.includes("AN OBJECT THE STORY TURNS ON IS SEEN BEING FOUND")
  ? "  · AN OBJECT THE STORY TURNS ON IS SEEN BEING FOUND — in a hand: in the film's ONE insert, or in the VISUAL of the very shot whose line first speaks of it — never only talked about."
  : l)).join("\n");
/** …and to a long film's PLAN. */
export const PLAN_SEEN = "EVERY FACT THE IDEA GIVES IS SEEN EARLY — who it is about, where, and what is wrong are SHOWN in scene 1 or 2 (their \"what\" says what we SEE there), never only talked about; and an object the story turns on is SEEN being found, in the scene where it is found. Each scene's \"where\" is the place the two are IN for that scene (the basement, among the boxes) — never the way between two places (the stairs down to it), unless the whole scene happens on it.";
// (2026-12-01, item A of the fourth film's review: it said "that place is a ONE-PERSON place … never the film's last" —
//  and the natural story, ALONE FIRST AND THE OTHER THEN COMES IN, could not be written: the writer marked shots 6–9
//  "solo" and had the other arrive in the same room at shot 10, and the room was drawn with both from its first shot.
//  It now allows exactly that — soloRun, below, films it — and keeps the place of one's own: soloPlaces.)
// (THE OVERFIT AUDIT, 2026-12-06 — §4.3, the owner: "millions of films made with all realms of generations and requests": room
//  nine, the cellar and "finds the bed empty" were the nurse film's; now a café table, a roof, and somebody who comes in late —
//  here and in SOLO_PLAN.)
export const SOLO_PLACE_RULE =
  "ONE OF THE TWO MAY BE ALONE FOR A STRETCH — the one exception to ALWAYS THE SAME TWO. When the story has ONE of them by themselves (she waits at the café table alone; he goes up to the roof), give EVERY shot of that stretch one more field, \"solo\": \"NAME\" — the one who is there. In those shots the other is NOT in the picture: no VISUAL names them as being there, they are not drawn, and they do not speak — every line is said by the one who is there (to themselves, to whoever the story has in that room, or CALLED OUT to the other, who is out of sight), or the shot has no line; a shot there is never \"over\" a shoulder. Two shapes, and only these:\n" +
  "  · ALONE, THEN THE OTHER COMES IN — the stretch is in a place the two are then BOTH in (she waits at the café table alone; he comes in late). The FIRST shot after the stretch has the same WHERE and no \"solo\", its \"beat\" is \"two\", and its VISUAL SHOWS THE OTHER ARRIVE — coming in through the door to the one who was alone — before anything else happens: the arrival is SEEN, never skipped.\n" +
  "  · A PLACE OF THEIR OWN — every shot in that WHERE is \"solo\", and the two are together in other places before it and after it.\n" +
  "At most ONE such stretch in the film, its shots one after another; never the film's FIRST shot and never its LAST — the two are together before it and together again after it. If the story never has one of them alone, no shot has \"solo\".";
// (…and the writer lab, round 3: "a scene of its own in a place of its own" could not hold beside THE LAST SCENE IS WHERE THE
//  THREAT LIVES when the one who goes alone goes INTO that place — one nurse finds the bed in room nine empty, and the film ends in
//  room nine: three scenes in two places left the planner a rule to break. The engine films both shapes — a place of one's own, and
//  ALONE, THEN THE OTHER COMES IN (soloRunOf) — and the plan is now told both.)
export const SOLO_PLAN = "ONE SCENE MAY HAVE ONE OF THE TWO ALONE — when the story has one of them go somewhere by themselves (she waits at the café table; he goes up to the roof), that is a scene of its own, and its \"what\" BEGINS with the words \"NAME ALONE:\" (the name of the one who goes). Its place is EITHER a place of its own, OR the place the NEXT scene is set in too: the other comes in after them, and the next scene OPENS on that arrival, seen (she waits at the café table alone; he comes in late) — the one time two scenes in a row may share a place. At most ONE such scene, never the first and never the last: the two are together before it and together again after it. Every other scene has both of them.";
/** …and the scene AFTER it, when it is set in the same place: the other comes in, seen, in its first shot (SOLO_PLACE_RULE's
 *  "ALONE, THEN THE OTHER COMES IN"; the engine films the two scenes as one stretch and its end — soloRunOf). */
export const otherComesIn = (alone: string, other?: string | null): string => {
  const a = noQuotes(one(alone)) || "the one who was alone", b = noQuotes(one(other)) || "the other one";
  return `THE OTHER COMES IN — in the scene before this one ${a} was here ALONE. This scene's FIRST shot has no "solo": its "beat" is "two", and its VISUAL SHOWS ${b} ARRIVE — coming in to ${a}, who is already here — before anything else happens: the arrival is SEEN, never skipped. From then on both of them are here, and nobody is "solo".`;
};
/** Which of the two a plan's scene has ALONE (its "what" begins "NAME ALONE:") — "" for a scene of both. */
export function soloSceneOf(what: unknown, names: ReadonlyArray<string | null | undefined>): string {
  const m = /^\s*([\p{L}][\p{L}'’ .-]{0,30}?)\s+ALONE\s*[:—–-]/u.exec(one(what));
  return m ? names.map((x) => one(x)).find((x) => !!x && nameKey(x) === nameKey(m[1])) || "" : "";
}
/** …and what that scene's writer is told. */
export const soloScene = (name: string, other?: string | null): string =>
  `THIS SCENE IS ${name} ALONE — the one exception to "these same two in every shot": ${one(other) || "the other one"} is somewhere else. EVERY shot of this scene has one more field, "solo": "${name}"; no VISUAL here names or shows ${one(other) || "the other one"}; and every line is ${name}'s — said to themselves, or to whoever the story has in this room — or ${one(other) || "the other one"}'s VOICE heard from somewhere else (calling down the stairs, through a door), never seen — or the shot has no line.`;
const ALONE_SAID = /\b(?:alone|by (?:her|him|them)sel(?:f|ves)|on (?:her|his|their) own)\b/i;
const namedIn = (name: string, text: string): boolean => { const k = nameKey(name); if (!k) return false; try { return new RegExp(`(?<![\\p{L}\\p{N}])${k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`, "iu").test(text); } catch { return false; } };
/** WHICH PLACE HAS ONE OF THE TWO ALONE — by place key, the one who is there. A place is a one-person place when every
 *  line said there is by the SAME one of the two, and either every shot there is marked "solo" with that name (the
 *  writer's own word), or no shot there is marked, no VISUAL there names the other and one of them says that one is alone.
 *  Never the film's first place nor its last (the two are together before and after), and one such place a film at most
 *  (the first that qualifies). A film whose writer never does it: {} — every place is the two's, exactly as before. */
export function soloPlaces(o: { /** who a VISUAL shows (lean-scenes.ts → seenOnly), given its place */ seen?: (visual: string, where: string) => string; pair: ReadonlyArray<string | null | undefined>; places: ReadonlyArray<string>; leads: ReadonlyArray<string | null | undefined>; solos?: ReadonlyArray<unknown>; visuals?: ReadonlyArray<string | null | undefined>; /** shots with NOBODY in them (an insert): whether such a shot carries the writer's "solo" does not count — a writer who marks the two lines said in room nine and not the insert of its empty bed between them still has her alone there (review, 2026-12-01) */ empty?: ReadonlyArray<boolean | null | undefined> }): Record<string, string> {
  const pair = o.pair.map((n) => one(n)).filter(Boolean);
  const n = o.places.length;
  if (pair.length !== 2 || n < 3) return {};
  const first = o.places[0], last = o.places[n - 1];
  const order: string[] = [];
  for (const p of o.places) if (!order.includes(p)) order.push(p);
  const out: Record<string, string> = {};
  for (const place of order) {
    // (12-17: the LAST place may be one person's too — the one who went down to the basement alone)
    if (place === first) continue;
    void last;
    const at = o.places.map((p, i) => (p === place ? i : -1)).filter((i) => i >= 0);
    const speakers = at.map((i) => one(o.leads[i])).filter(Boolean).map((l) => nameKey(l));
    const marks = at.map((i) => nameKey(o.solos?.[i]));
    // (the marks that count: those of the shots somebody is IN — an unmarked insert there is nobody's)
    const held = at.map((i, k) => (o.empty?.[i] && !marks[k] ? null : marks[k])).filter((m): m is string => m !== null);
    const words = at.map((i) => one(o.visuals?.[i]));
    for (const who of pair) {
      const other = pair.find((p) => nameKey(p) !== nameKey(who)) || "";
      const marked = held.length > 0 && held.every((m) => m === nameKey(who));
      // (the other may be HEARD there — calling down the stairs — but never SEEN: no VISUAL there names them)
      // (…and "on VALENTINA's scream from the stairs" is her VOICE, not her — round 9's last shot)
      const heardOnly = (w: string): string => w.replace(new RegExp(`${other.replace(/[.*+?^${}()|[\]\\]/g, "\\      const otherSeen = words.some((w) => namedIn(other, w));")}['’]s\\s+(?:voice|scream|screams|shout|shouts|cry|cries|call|calls|whisper|whispers|laugh|footsteps|sob|sobs|gasp)`, "gi"), "");
      // (12-18, round 27: "stairwell where VALENTINA calls down" counted as her being SEEN in the basement — so the basement
      //  was drawn with her in it and the film sent her picture. `seen`: the film engine's own who-is-in-the-picture reader.)
      const otherSeen = words.some((w) => namedIn(other, o.seen ? o.seen(heardOnly(w), place) : heardOnly(w)));
      const otherSpeaks = speakers.some((x) => x !== nameKey(who));
      const said = !otherSpeaks && !marks.some(Boolean) && !otherSeen && words.some((w) => namedIn(who, w) && ALONE_SAID.test(w));
      // (12-17: "mei is in that basement shot and shouldn't be" — a place where only THIS one is named, the other never in a
      //  VISUAL, is theirs alone, marked or not; the other's voice from upstairs does not put her in the picture — the owner:
      //  "make sure that mei voices is the right voice because casted from the upstairs")
      // (12-17, round 9: the writer marked only shots 9–12 of the basement "solo" and left the rest unmarked — VALENTINA never came
      //  down, but the room was drawn with her AND the creature in plain view. No shot there marked for the OTHER is enough.)
      const unseen = !marks.some((m) => m && m !== nameKey(who)) && !otherSeen && words.some((w) => namedIn(who, w));
      // (12-17: EVERY place one of them is alone in — the stairs AND the basement corner — not only the first)
      if ((marked && !otherSeen) || said || unseen) { out[place] = who; break; }
    }
  }
  return out;
}
/** THE PICTURE OF A ONE-PERSON PLACE — its master: the one who is there, alone in it, drawn from the first shot set
 *  there. Reference image 1 is their own photo; `clothes` says which reference is a frame of this film they are in (so
 *  they wear what they wore a shot ago); `thing` binds the story's own figure when that first shot has it in view.
 *  NOT yet proven by a test draw — its words are the proven ones of the single and the move, put together. */
export function soloPlacePicture(o: { name: string; look?: string | null; setting: string; moment?: string | null; faceRef?: boolean; clothes?: { refNo: number; side?: "left" | "right" | "" } | null; thing?: { refNo: number; name: string; look?: string | null } | null; face?: string | null; genreLook?: string | null; comp?: string | null; stands?: boolean; notes?: string | null }): string {
  const n = one(o.name) || "the one who is here";
  const look = one(o.look);
  const moment = noQuotes(one(o.moment)).replace(/[\s.!?;,]+$/, "");
  const thing = o.thing && one(o.thing.name) ? `THE ONE THEY FEAR: reference image ${o.thing.refNo} is ${one(o.thing.name)} and ONLY ${one(o.thing.name)}${one(o.thing.look) ? ` (${one(o.thing.look).slice(0, 200)})` : ""} — drawn exactly as in that picture, where this moment has them: away from ${n}, never in the light beside ${n}.` : "";
  return [
    `A single photorealistic frame from a live-action film: ${n} ALONE in ${one(o.setting) || "this place"} — ONE person in the picture, a MEDIUM-WIDE shot with the place seen around them, ${n} seen from about the knees up, a little to one side of the frame, the face three-quarters toward the camera, sharp and clearly seen; ${n} looks at what they are doing or at what is in the room, never into the lens.`,
    o.faceRef ? `Reference image 1 is ${n}'s own photo: the same face, hair and build, exactly${o.clothes ? "" : ", in EXACTLY the clothes of that photo — every garment, and any hat or cap on their head, kept on"} — with the face of this moment, not the photo's smile: its FIRST instant, before what happens in it — nobody is already shouting or screaming at a thing they have not yet seen.${look ? ` (${n}: ${look}.)` : ""}` : look ? `${n} is ${look}.` : "",
    o.clothes ? `Reference image ${o.clothes.refNo} is a frame of this same film${o.clothes.side ? `: ${n} is the one on its ${o.clothes.side} side` : ""} — ${n} wears EXACTLY those clothes here, the same garments in the same colours; nothing else of that picture comes into this one: not its place, and NOT the other person.` : "",
    moment ? `THE MOMENT this frame is taken at: ${moment} — everything it names is IN the picture, seen the way the moment says it is seen (what it says is empty is empty; what it says lies flat lies flat). Draw the instant it BEGINS: ONE picture of ONE instant.` : "",
    thing,
    `${thing ? "Nobody else" : "NOBODY ELSE"} is in the frame — no second person, no figure in the background, no shoulder or hand of anybody at the edge.`,
    o.stands === false ? "" : `${n} is on their feet, upright — never squatting, crouching or kneeling on the floor.`,
    one(o.face),
    one(o.notes),
    `${one(o.genreLook) ? `THE LOOK, in its light and colour only: ${one(o.genreLook)} — ` : "Cinematic filmic lighting, "}${n} in sharp focus${one(o.comp) ? `, ${one(o.comp)}` : ""}, no on-screen text, no watermark.`,
  ].filter(Boolean).join(" ");
}

/* ---- 5 · THINGS THAT ARE READ ---- */

// (a CLOCK, or a watch — never "the fire alarm panel", which reads a number and is no clock: review, 2026-12-01)
const CLOCKLIKE = /\b(?:clock|wristwatch|pocket watch|watch|timepiece)\b/i;
const WORN = /\b(?:wristwatch|watch)\b/i;
const ALREADY_DIGITAL = /\b(?:digital|digits?|led|lcd|screen|display|phone|monitor|readout|microwave|oven|dashboard|radio)\b/i;
/** A TIME OR A NUMBER THAT MUST BE READ IS ON A DIGITAL DISPLAY. The film's insert asked for "a wall clock … reads 2:28"
 *  and got an analog face showing about 2:13: hands cannot be held to a minute. A clock that reads a time and is not
 *  already a digital one is drawn as one — the thing a test draw got exact (a red LED clock, 2:30). Null: nothing to
 *  change (nothing is read, or the thing is already a display). The same words every time, so a motif that comes back
 *  changed (2:28, then 2:30) is the same object. */
export function digitalRead(thing: unknown, reads: unknown): { thing: string; says: string } | null {
  const r = readsOf(reads);
  const t = noQuotes(one(thing)).replace(/[\s.]+$/, "");
  if (!r || !t || ALREADY_DIGITAL.test(t) || !CLOCKLIKE.test(t)) return null;
  // (THE OVERFIT AUDIT, 2026-12-06 — §3.5, the owner: "millions of films … all realms of generations and requests": one nurse film's
  //  wall clock was drawn at the wrong time, and since then a period drama's grandfather clock, a mystery's stopped antique clock
  //  or a pocket watch came out as red LEDs. A clock whose own words make it an old or a grand one is drawn as written.)
  if (/\b(?:grandfather|pendulum|tower|cuckoo|mantel|antique|brass|pocket\s+watch|church|carriage|heirloom)\b/i.test(t)) return null;
  const where = (/\b(?:on|above|over|beside|by|at|in)\s+the\s+[\p{L} -]{2,40}$/iu.exec(t)?.[0] || "").trim();
  // (a WATCH stays a watch, on the wrist or in the hand its words give it — a wall clock is nothing a hand holds)
  if (WORN.test(t) && !/\bclock\b/i.test(t)) {
    const worn = (/\b(?:on|in|around)\s+(?:the|her|his|their|[\p{L}'’]+['’]s)\s+[\p{L} -]{2,30}$/iu.exec(t)?.[0] || "").trim();
    return { thing: `a DIGITAL wristwatch${worn ? ` ${worn}` : ""}, its small lit screen showing digits — a digital display, never a watch face with hands`, says: `Its lit digits read exactly ${r} — only those digits${r.includes(":") ? " and a colon" : ""}, nothing else written.` };
  }
  return { thing: `a DIGITAL clock with large red LED digits${where ? ` ${where}` : ""} — a digital display, never a clock face with hands`, says: `Its red digits read exactly ${r} — only those digits${r.includes(":") ? " and a colon" : ""}, nothing else written.` };
}
// (THE OVERFIT AUDIT's review, 2026-12-06 — §4.3. The owner: "millions of films … all realms". Horror-only now (§3.5), but every
//  horror film was still pushed toward the nurse film's 2:30: its example is another hour.)
export const READ_ON_DIGITAL =
  "WHAT IS READ IS ON A DIGITAL DISPLAY — a time or a number the viewer must READ (an insert's \"reads\") is on something that shows digits: a red-digit clock, a phone's lock screen, a monitor. Never a clock with hands: hands cannot be read to the minute. A thing that comes back CHANGED (11:58, then 12:04) is the SAME object in the same \"thing\" words.";

/** THE ENDING PAYS OFF THE SETUP WHERE THE SETUP LIVES (item 18, 2026-12-01 — the owner on the third film: "still doesn't
 *  feel like banger at the end … she says 'she stared into the corner right behind you', but they are back in the lobby —
 *  not the room where the woman was looking"). Said last to a horror film with the grammar; ENDS_PLAN to a long film's plan. */
export const ENDS_WHERE_IT_LIVES =
  // (its examples are of more than one story: the nurse film's own were sent to every idea — the writer lab, round 1)
  // (…and THE OVERFIT AUDIT, 2026-12-06 — §4.3, the owner: "a patient back in bed is extremely specific yo": its second example
  //  was STILL the nurse film's patient staring at her corner. Now a back door that keeps opening.)
  "THE ENDING PAYS OFF THE SETUP WHERE THE SETUP LIVES — AND IT IS THE STRONGEST PICTURE OF THE FILM. The film asks ONE question — the idea's own (what is making the sound in the attic? who keeps opening the back door?) — and its LAST shot ANSWERS it, in one simple, clear, frightening picture.\n" +
  "· THE LAST TWO SHOTS ARE WHERE THE STORY'S OWN THREAT LIVES — the room, the corner, the door the idea names (an idea about a sound in the attic ends IN the attic; one about a back door that keeps opening ends AT that door) — with BOTH of the two there. Never back where the film began, unless the idea puts the threat there. (One of them MAY have gone in there alone earlier — then the other has come in, and been SEEN coming in, before these two shots: nobody is alone in them.)\n" +
  "· A LINE NEVER POINTS AT WHAT IS NOT IN THE PICTURE: \"behind you\", \"that corner\", \"this door\" are said only in the place where that very corner or door IS, and its VISUAL shows it. What a line says about the place the two stand in is literally true of that place.\n" +
  "· The last line (the shot before the last) does not explain the ending: it sets it. Then the last shot is the picture itself — the answer, seen, held — and the film goes dark. Nothing after it, and no line over it.";
export const ENDS_PLAN =
  "THE LAST SCENE IS WHERE THE THREAT LIVES — the plan's last scene is set in the place the idea's own threat belongs to (the room, the corner, the door it names), with BOTH of the two in it; never back where the film began, unless the idea puts the threat there. Its \"what\" says the ONE picture the film ends on: the answer to the film's question, seen. No scene's \"what\" has a line pointing at a corner, a door or a thing that is in another scene's place.";

/* ---- THE BRIEF, AFTER THE REVIEW (items 2–6 and 12) ---- */

/** WHAT THE REVIEW ADDS TO AN ACTED FILM'S BRIEF — one block, put into the finished brief by film-engine.server.ts
 *  (before its "Also give musicMood" line: the brief's own source, and grammarBrief's, stay word for word). `size` =
 *  film-length.ts → storySize (said to every acted film); `beats` = the film has the grammar's beats (photographed,
 *  staged): the sound-off rules, the feel field, what is read; `solo` = it may send one of its two off alone (exactly two
 *  people, written in one answer); `horror` + `ownFigure` = nobody picked a monster; `names` = NAMES_SPOKEN; `part` = ONE
 *  SCENE of a long film; `also` = what else a scene or a plan is told; `shots` = how many shots a film written in ONE answer
 *  has (unsaid: as before); `none` = the scene that ends a long film whose plan cast nobody to fear. "" when there is
 *  nothing to say. */
export function reviewBrief(o: { size?: string; beats?: boolean; solo?: boolean; horror?: boolean; ownFigure?: boolean; ends?: boolean; names?: boolean; part?: boolean; /** ONE SCENE of a long film that OPENS it (its first): it holds the film's first third, so it is told what a whole film is told of it — SOUND_OFF_OPENING (2026-12-01, the thirteen-shot nurse film) */ opens?: boolean; also?: ReadonlyArray<string>; /** (the writer lab, round 1) a film written in one answer this many shots long: below FIGURE_EARLY_SHOTS it is told SOUND_OFF_SHORT and the last-shot half of FIGURE_FAR_AND_DARK — the early look is nothing a film of four can carry, and nothing holds it there (heldFaults: R2 from six shots) */ shots?: number; /** (the writer lab, round 1) the ending of a long film whose plan cast NOBODY to fear: no "THE FIGURE IN THE LAST SHOT" — endsScene says its ending */ none?: boolean; /** (the sixth film — ACTED_NAME_FORMS, nameFormsOn) `names` is said as NAMES_SPOKEN_WHOLE: whole names only, a long one never an address. Unset: NAMES_SPOKEN, as before */ nameForms?: boolean }): string {
  const short = !o.part && Number(o.shots) > 0 && Number(o.shots) < FIGURE_EARLY_SHOTS;
  return [
    one(o.size) ? String(o.size).trim() : "",
    ...(o.also || []).map((s) => String(s || "").trim()),
    o.beats ? (o.part ? (o.opens ? SOUND_OFF_OPENING : SOUND_OFF_PART) : short ? SOUND_OFF_SHORT : SOUND_OFF) : "",
    o.beats && o.solo ? SOLO_PLACE_RULE : "",
    o.beats ? FEEL_FIELD : "",
    // (THE OVERFIT AUDIT, 2026-12-06 — §3.5: "numbers on phone screens and monitors" is a horror film's only — the owner, "millions
    //  of films … all realms of generations and requests"; a period drama or a fantasy is never told to put its time on a display)
    o.beats && o.horror ? READ_ON_DIGITAL : "",
    o.names ? (o.nameForms ? NAMES_SPOKEN_WHOLE : NAMES_SPOKEN) : "",
    o.horror && o.ownFigure ? OWN_FIGURE : "",
    // (the scene that ENDS a long film is told the last-shot half only: the early look was its first scene's to give —
    //  figureEarlyScene — and "in the FIRST THIRD of the film" is nothing a last scene can act on; nor a SHORT film, which
    //  gives its figure one look, at the end; and an ending with NO figure is told of none)
    o.horror && o.beats && o.ends !== false && !(o.part && o.none) ? (o.part || short ? FIGURE_AT_LAST : FIGURE_FAR_AND_DARK) : "",
    o.horror && o.beats && o.ends !== false ? ENDS_WHERE_IT_LIVES : "",
  ].filter(Boolean).map((s) => `${s}\n`).join("");
}
/** …and where it goes in a finished brief: before the line every brief ends its asks on. A brief without that line gets
 *  it at its end. */
export function withReview(written: string, block: string): string {
  if (!block) return written;
  const mark = "Also give musicMood";
  // (…and where the block says NAMES ARE RARELY SPOKEN, the CAPTION rule's own "use the cast's names" goes: the two stood in one
  //  brief, and the live radio film said "Val" twice and "Jamal" once — the writer lab, round 2)
  const w = block.includes(NAMES_SPOKEN) || block.includes(NAMES_SPOKEN_WHOLE) ? written.replace(CAPTION_USES_NAMES, () => "; make each line") : written;
  return w.includes(mark) ? w.replace(mark, () => `${block}${mark}`) : `${w}${w.endsWith("\n") ? "" : "\n"}${block}`;
}
/** The CAPTION rule's words that told every acted film to say the cast's names (film-engine.server.ts). */
export const CAPTION_USES_NAMES = "; use the cast's names, and make each line";
/** A scene's "solo" and "feel", held to what is filmed: "solo" is one of the film's own names (else it goes); "feel" a
 *  few plain words with no quotation mark. Run after tidyBeats. */
export function tidyReview<T extends { solo?: unknown; feel?: unknown }>(scenes: ReadonlyArray<T>, names: ReadonlyArray<string | null | undefined>): T[] {
  const own = names.map((x) => one(x)).filter(Boolean);
  return scenes.map((s) => {
    const { solo: _s, feel: _f, ...rest } = s as { solo?: unknown; feel?: unknown };
    const solo = nameKey(s.solo) ? own.find((k) => nameKey(k) === nameKey(s.solo)) || "" : "";
    const feel = noQuotes(one(s.feel)).replace(/[\s.;,]+$/, "").slice(0, 70);
    return { ...(rest as T), ...(solo ? { solo } : {}), ...(feel ? { feel } : {}) } as T;
  });
}
/* ═══════════════════ ITEMS 13, 14 — THE SAME CLOTHES IN A CUT-IN, THE SAME HAIR IN EVERY PLACE (2026-12-01) ═══════════════════
 * "The Stare in Bed Nine": in every wide he wore pale green scrubs, and in both of his singles a navy top — a cut-in is
 * drawn from the place's picture AND the actor's own photo, and the photo's clothes won. And she had loose dark waves at
 * the nurses' station, a tight ponytail (and an older face) in room nine: a later place's picture was told her look in
 * the same words as the first, and nothing compared the two pictures.
 *  · wearsExactly — what a cut-in's picture is told its person wears, as a fixed sentence (the film's own wardrobe line)
 *  · sameTopAsk   — the look after the draw: image 1 the cut-in, image 2 the place's picture — the same top?
 *  · hairHeld     — what every place's picture is told of each person's hair (read off the photo, once per film)
 *  · sameHairAsk  — the look at a LATER place's picture: image 1 it, image 2 the film's first place — the same hair, the same people?
 *  · storyRestyles — the story's own words tie hair back, cut it or cover it: then nothing above is said or looked at */
/** A stock actor's portrait, by its address (public/avatars/<id>_<n>.jpg) — the only portraits whose framing is known. */
export const STOCK_PORTRAIT = /\/avatars\/[a-z0-9-]{1,40}_\d+\.(?:jpe?g|png|webp)(?:[?#].*)?$/i;
/** THE HEAD OF A STOCK PORTRAIT (ffmpeg's crop): the top 58% of the picture, its middle 76% — hair, face, beard, a
 *  collar's edge at most; the chest and its garment are below the cut. (Stock portraits are 1152 × 1481, head and
 *  chest, the face in the upper middle.) */
export const HEAD_CROP = "crop=iw*0.76:ih*0.58:iw*0.12:0";
/** What {name} wears in a cut-in (a single, over a shoulder, a silent close-up): reference image 1 is the frame it is cut
 *  from, reference image 2 the actor's own photo — whose clothes are never the film's. `worn` "": the frame alone says it. */
export function wearsExactly(name: string, worn?: string | null): string {
  const n = one(name) || "the speaker";
  const w = noQuotes(one(worn)).replace(/[\s.;,]+$/, "").slice(0, 140);
  return `${n} is wearing exactly ${w ? `this: ${w} — the same garments, in the same colour, as ${n} wears in reference image 1` : `what ${n} wears in reference image 1: the same garments in the same colour`}; never a different top, never another colour. Reference image 2 gives ${n}'s FACE only — never its clothes.`;
}
/** …and of the one whose shoulder an over-the-shoulder shot looks past. */
export function shoulderWears(name: string, worn?: string | null): string {
  const n = one(name) || "the other one";
  const w = noQuotes(one(worn)).replace(/[\s.;,]+$/, "").slice(0, 100);
  return `${n}'s shoulder is in ${w ? `${w}, ` : ""}the same top, the same colour, as ${n} wears in reference image 1.`;
}
/** THE LOOK AFTER THE DRAW — two images: the cut-in, then the place's picture it was cut from. */
export function sameTopAsk(o: { name?: string | null; side?: "left" | "right" | "" | null }): string {
  const side = o.side === "left" || o.side === "right" ? ` — the one on the ${o.side.toUpperCase()} of image 2` : "";
  return `Image 1 is a close shot of one person from a film. Image 2 is a wider frame of the same scene, and the same person is in it${side}. Look at the TOP that person wears (shirt, scrubs, jacket, dress — what covers the chest and shoulders) in each image. Is it the same COLOUR and the same KIND of garment in both? Ignore the light, shadow, framing and how much of it is seen; answer NO only when it is plainly another colour (navy instead of pale green) or another kind of garment (a T-shirt instead of a scrub top). If no clothing is seen in image 1 at all, answer YES. Answer YES or NO and nothing else.`;
}
/** yes unless the look plainly said no (a look that cannot be made never costs a shot) */
export const lookSaysYes = (answer: string | null | undefined): boolean => !/^\s*no\b/i.test(String(answer || ""));
/** What every place's picture is told of the hair of its people — `hair` as read off each one's photo. "" when none was read. */
export function hairHeld(people: ReadonlyArray<{ name: string; hair?: string | null }>): string {
  const said = people.map((p) => ({ n: one(p.name), h: noQuotes(one(p.hair)).replace(/[\s.;,]+$/, "").slice(0, 150) })).filter((p) => p.n && p.h);
  if (!said.length) return "";
  return `THE SAME HAIR AND FACE IN EVERY PLACE OF THIS FILM — ${said.map((p) => `${p.n}'s hair and face are exactly as in ${p.n}'s photo: ${p.h}`).join("; ")}. Worn the same way here as there: hair that is loose and down in the photo is loose and down — never tied back, never in a ponytail or a bun, never cut, never covered; a beard AND a moustache in the photo are both there, glasses are on, a mark is where it is — nothing shaved off, nothing added — and each is the same age as in the photo, not older.`;
}
/** FACE DETAILS HOLD (item 17 — "his mustache is gone in one scene"): what a CUT-IN that draws one person's face is told
 *  of it, from the same words read off the photo. "" when nothing was read. */
export function faceHeld(name: string, seen?: string | null): string {
  const n = one(name), h = noQuotes(one(seen)).replace(/[\s.;,]+$/, "").slice(0, 150);
  return n && h ? `${n}'s hair and face exactly as in ${n}'s photo: ${h} — the beard and moustache, the glasses and any mark of the photo all there, nothing shaved off, nothing added.` : "";
}
/** A PLACE IS THE SAME ROOM FROM EVERY ANGLE (item 16 — the nurses' station had a desk, a lamp, monitors and a door in its
 *  wide, and another counter, other doors and other things on it in its singles and over-the-shoulders). Said to every
 *  cut-in drawn from the place's picture. */
export const SAME_ROOM =
  "The room behind is the SAME room as reference image 1: its own desk, counters, doors, windows, lamps and screens — the same ones, in the same places and colours, seen from this camera and out of focus; nothing replaced, added, moved or invented. A part of the room reference image 1 does not show is plainly more of that same room — the same walls, the same light, the same kind of doors and fittings — never another room, never a new background.";
/** What is read off a photo for hairHeld / faceHeld — one question, at most 30 words back. */
export const FACE_IN_WORDS_ASK =
  "Describe ONLY this person's hair and face details, in at most 30 words: the hair's length, whether it is straight, wavy or curly, its colour, and whether it is worn loose or tied; any beard AND any moustache (say clean-shaven if there is neither); any glasses; and any mark plainly seen on the face (a mole, a scar, freckles, a piercing). No other words.";
/** The story's own words restyle or cover somebody's hair: then the picture is the story's, and nothing is held or looked at. */
export function storyRestyles(...words: ReadonlyArray<string | null | undefined>): boolean {
  return /(?<![\p{L}\p{N}])(?:pony\s?tails?|buns?|braid(?:s|ed)?|plaits?|pigtails?|(?:tie[sd]?|tying|pull(?:s|ed)?|pin(?:s|ned)?|put(?:s)?|scrap(?:es|ed))\s+(?:(?:her|his|their|the)\s+)?hair|hair\s+(?:tied|pulled|pinned|scraped|up\b|cut|shorn|shaved)|tied[- ]back|haircut|cuts?\s+(?:off\s+)?(?:her|his|their)\s+hair|shave[sd]?\s+(?:her|his|their)\s+head|wigs?|hood(?:s|ed|ie)?|hats?|caps?|helmets?|beanies?|veils?|headscar(?:f|ves)|hijabs?|turbans?|hairnets?|balaclavas?)(?![\p{L}\p{N}])/iu.test(words.map((w) => one(w)).join(" "));
}
/** THE LOOK AT A LATER PLACE'S PICTURE — two images: it, then the picture of the film's first place. */
export function sameHairAsk(names: ReadonlyArray<string | null | undefined>): string {
  const who = names.map((x) => one(x)).filter(Boolean);
  return `Both images are frames of the SAME film, and the same two people${who.length === 2 ? ` (${who[0]} and ${who[1]})` : ""} are in both. For EACH of the two, compare image 1 with image 2: is the hair the same length and colour and WORN THE SAME WAY (loose and down in both, or tied back in both), and does the face read as the same person at the same age? Ignore the place, light, pose, clothes and expression. Answer NO if either one's hair is worn differently (loose in one, a ponytail or a bun in the other), is plainly longer or shorter, if a beard, a moustache or glasses that one has in image 2 are gone in image 1 (or have appeared), or if either looks like a different or a clearly older or younger person. Answer YES or NO and nothing else.`;
}

/* ═══════════════════ THE FOURTH FILM'S REVIEW — A TO F (2026-12-01, "The Pillow's Last Word") ═══════════════════
 * Looked at frame by frame: (A) JAMAL stands by the bed while she says "She was right here an hour ago" and shouts for
 * him to come in — the writer had her ALONE in room nine and him arrive, and the engine's one-person place is a whole
 * place and never the film's last; (B) the last single of VALENTINA is another woman; (C) JAMAL's single for a "playful"
 * line is the stock portrait's wide laugh; (D) a frame at 55 s shows the over-the-shoulder and the wide ghosted over
 * each other; (E) four shots' prompts gave up "most of the look-note"; (F) the patient the film is about is never seen
 * before the last shot. Everything here is pure (tests/acted-fourth-review.test.ts) and rides ACTED_GRAMMAR. */

/* ---- A · ALONE IN A ROOM THE OTHER THEN WALKS INTO ---- */

/** A STRETCH OF SHOTS ONE OF THE TWO IS ALONE IN, inside a place that is the two's. `from`…`to`: the shots (0-based);
 *  `master`: the shot the place's picture OF THE TWO is drawn from (the first shot there, outside the stretch, that
 *  somebody is in) — -1: from its WHERE alone (the only such shot is the film's last, whose words are its ending's). */
export type SoloRun = { from: number; to: number; who: string; other: string; place: string; master: number };
/** WHICH SHOTS ONE OF THE TWO IS ALONE IN — per SHOT, where soloPlaces is per place. The writer's own "solo" marks, read
 *  as a film reads them: the first marked shot that is neither the film's first nor its last opens the stretch; it runs
 *  on through the shots of the SAME place that carry the same name (an unmarked INSERT between them is nobody's and
 *  stays in it; one after the last marked shot does not), and ends at the first shot marked for the other, spoken by the
 *  other, unmarked with somebody in it, or set somewhere else. The place keeps ONE picture of the two (`master`), so the
 *  room is the same room when the other has come in. null — and why, for the log — when: no shot is marked; the film
 *  already has a place of one's own (`whole`: soloPlaces — ONE solo stretch a film); the other speaks in the first
 *  marked shot; or every shot the place has is the stretch (that is soloPlaces' case, or nothing).
 *  (ROUND 6 — `visuals`, with soloOwnOn: the stretch also ends BEFORE the first shot whose own words have the other ARRIVE —
 *  arrivesIn. The eighth film's shot 9, "Jamal enters behind Valentina", was marked solo and filmed with one person: "she
 *  turns toward him" with nobody there, and a grin. The arrival is seen: that shot is the straight cut to the two. When the
 *  other arrives in the FIRST marked shot there is no stretch. No `visuals`, or ACTED_SOLO_OWN=off: as before.) */
export function soloRunOf(o: { pair: ReadonlyArray<string | null | undefined>; places: ReadonlyArray<string>; leads: ReadonlyArray<string | null | undefined>; solos?: ReadonlyArray<unknown>; empty?: ReadonlyArray<boolean | null | undefined>; whole?: Record<string, string> | null; visuals?: ReadonlyArray<unknown>; env?: Record<string, string | undefined> }): { run: SoloRun | null; note: string } {
  const pair = o.pair.map((p) => one(p)).filter(Boolean);
  const n = o.places.length;
  const none = (note = ""): { run: null; note: string } => ({ run: null, note });
  if (pair.length !== 2 || n < 3) return none();
  // (12-17 — the Christmas basement: the stairs and the corner were Daniel's own places, so the shelves, where Mei comes down LATER,
  //  were drawn with her from the start. A place of one's own is not a stretch; any OTHER place can still hold one.)
  const ownPlace = (i: number): boolean => !!o.whole && Object.prototype.hasOwnProperty.call(o.whole, o.places[i]);
  const mark = (i: number): string => { if (ownPlace(i)) return ""; const k = nameKey(o.solos?.[i]); return k ? pair.find((p) => nameKey(p) === k) || "" : ""; };
  if (!o.places.some((_, i) => !!mark(i))) return none();
  let from = -1;
  for (let i = 1; i <= n - 2; i++) if (mark(i)) { from = i; break; }
  if (from < 0) return none("only the film's first or last shot is marked solo — the two are together there");
  const who = mark(from);
  const other = pair.find((p) => nameKey(p) !== nameKey(who)) || "";
  const place = o.places[from];
  const lead = (i: number): string => nameKey(o.leads[i]);
  if (lead(from) && lead(from) !== nameKey(who)) return none(`shot ${from + 1} is marked solo for ${who}, and ${other} speaks in it`);
  // (round 6: a shot whose own words have the other come in is not the stretch's — soloOwnOn)
  const arrives = (j: number): boolean => !!o.visuals && soloOwnOn(o.env) && arrivesIn(o.visuals[j], other);
  if (arrives(from)) return none(`shot ${from + 1} is marked solo for ${who}, and ${other} arrives in it — the arrival is seen, with the two`);
  let to = from;
  for (let j = from + 1; j <= n - 2; j++) {
    if (o.places[j] !== place) break;
    const m = mark(j);
    if ((m && m !== who) || (!m && !o.empty?.[j]) || (lead(j) && lead(j) !== nameKey(who))) break;
    if (arrives(j)) break;
    to = j;
  }
  while (to > from && !mark(to)) to--;
  const two = o.places.findIndex((p, j) => p === place && (j < from || j > to) && !o.empty?.[j]);
  if (two < 0) return none(`every shot set in "${place.slice(0, 40)}" is ${who} alone — a place of one's own, not a stretch`);
  return { run: { from, to, who, other, place, master: two === n - 1 ? -1 : two }, note: "" };
}
/** THE PICTURE A SOLO STRETCH IS FILMED FROM — an EDIT of the place's own picture of the two (reference image 1), the
 *  absent one taken out: the same room, light and framing, so the cut to the two — when the other has come in — is a cut
 *  inside one room. Reference image 2, when there is one, is the calm head of the one who stays. Drawn once per stretch.
 *  NOT yet proven by a test draw: its words are the insert's ("another shot of the same film…") and the single's.
 *  (ROUND 6 — the stretch's OWN first moment, soloRunOwn: `stands` — on their feet, just come in, never "in the same part of
 *  the room" the picture of the two has them in; `gone` — the hands empty, the thing nowhere in the picture, not found yet. The
 *  eighth film's stretch was drawn from shot 10's picture — "holding the note out", seated — and opened, in shot 6, on her
 *  sitting with the note that is found in shot 8. Neither given: the words as before, byte for byte.) */
export function soloRunPicture(o: { name: string; absent: string; side?: "left" | "right" | "" | null; moment?: string | null; faceRef?: boolean; face?: string | null; notes?: string | null; gone?: ReadonlyArray<string> | null; stands?: boolean; /** ROUND 12 — WHAT THE FIRST MOMENT HAS THEM LOOK AT (inwardLook; ACTED_SOLO_FACES), with `stands`: they stand at its side, turned toward it — never facing the camera with it behind them (the ninth film's stretch stood her facing us, the empty bed at her back). Unset: as before */ faces?: string | null }): string {
  const n = one(o.name) || "the one who is here", x = one(o.absent) || "the other one";
  const faces = noQuotes(one(o.faces)).replace(/[\s.!?;,]+$/, "");
  // (ROUND 12's repair: standing at the side of what they look at, the picture is never told the arrival — "steps into room nine
  //  and stops short" beside it drew a startled freeze, the first frame of the take: arrivalOut)
  const moment = noQuotes(clipEvent(faces && o.stands ? arrivalOut(o.moment) : o.moment, 170)).replace(/[\s.!?;,]+$/, "");
  const gone = (o.gone || []).map((g) => noQuotes(one(g))).filter(Boolean);
  const changed = !!o.stands || gone.length > 0;
  const list = gone.length > 1 ? `${gone.slice(0, -1).join(", ")} or ${gone[gone.length - 1]}` : gone[0] || "";
  return [
    `Reference image 1 is a frame of a film, with two people in it. Make THIS EXACT PICTURE again — the same room, its furniture and things in the same places, the same light, colour grade, lens and framing — with ONE change: ${x} is NOT in it. The room where ${x} stood is simply the room: the wall, the floor and the furniture that were behind ${x}, carried on naturally — no figure, no shadow, no outline and no blur where ${x} was.`,
    o.stands
      ? `ONLY ${n} is here${o.side ? ` — the one on the ${o.side} side of reference image 1` : ""}: the same person, in exactly the same clothes and hair, the face clearly seen — but ${n} has JUST WALKED IN: STANDING upright on both feet, ${faces ? `at the side of ${faces}, turned toward it, three-quarters to us, the eyes on it — never facing the camera with it behind; never` : "a step inside the room, never"} sitting, crouching or leaning; any chair in the room stands empty${moment ? `. At this moment: ${moment}` : ""}.`
      : `ONLY ${n} is here${o.side ? ` — the one on the ${o.side} side of reference image 1` : ""}: the same person, in exactly the same clothes and hair, in the same part of the room, the face clearly seen${moment ? `. At this moment: ${moment}` : ""}.`,
    // (THE OVERFIT AUDIT's review, 2026-12-06 — §4.3, the owner: "a patient back in bed is extremely specific yo": every genre's
    //  alone picture was told "on the bed" — the nurse film's note under the pillow; "on any surface" already says it)
    gone.length ? `${n}'s hands are EMPTY, and there is NO ${list.replace(/^the /, "").replace(/, the /g, ", ").replace(/ or the /, " or ")} anywhere in this picture — not in a hand, on a lap or on any surface: at this moment it has not been found yet.` : "",
    o.faceRef ? `Reference image 2 is ${n}'s own photo: the same face, exactly — with the face of this moment.` : "",
    one(o.face),
    `ONE person in the picture and nobody else: no second person anywhere, nobody in the doorway or the background, no shoulder, arm or hand of anybody at the edge. ${changed ? "Apart from that, nothing" : "Nothing"} else in the room is added, removed or moved.`,
    one(o.notes),
    `Photoreal, a real photographed film frame. No caption, no subtitle, no watermark.`,
  ].filter(Boolean).join(" ");
}
/** …and the look at it beside the picture it was made from — two images: it, then the place's picture of the two. */
export const sameRoomAsk =
  "Image 1 and image 2 are two frames of a film. Is image 1 the SAME ROOM as image 2, seen from about the same camera — the same walls, the same main furniture in the same places, the same light? Ignore the people: one of them may be missing from image 1, and whoever is there may stand a little differently. Answer NO only when image 1 is plainly another room, another camera position or another layout. Answer YES or NO and nothing else.";
/** What the first shot AFTER the stretch is: a straight cut to the place's own picture of the two. Said in the log. */
export const soloRunLine = (r: SoloRun): string =>
  `shots ${r.from + 1}–${r.to + 1}: ${r.who} ALONE in "${r.place.slice(0, 40)}" (${r.other} is not in them); the room's ONE picture is the two's${r.master >= 0 ? `, drawn from shot ${r.master + 1}` : ", drawn from its WHERE"}; shot ${r.to + 2} cuts straight to it — ${r.other} has come in`;

/* ---- B · A CUT-IN IS THAT ACTOR ---- */

/** WHAT BECOMES OF A CUT-IN (a single, an over-the-shoulder) after it is looked at against the actor's own photo: the
 *  first picture when it is them; else ONE more is drawn, kept when that one is them; else NONE — the shot is made
 *  without the cut-in, as when its picture does not come (the fourth film's last single was another woman, and was
 *  used). `second` undefined: not drawn yet; null: it did not come. */
export function cutInVerdict(first: boolean, second?: boolean | null): { keep: "first" | "second" | "none"; again: boolean } {
  if (first) return { keep: "first", again: false };
  if (second === undefined) return { keep: "none", again: true };
  return { keep: second ? "second" : "none", again: false };
}
export function cutInLine(what: string, who: string, first: boolean, second?: boolean | null): string {
  const v = cutInVerdict(first, second);
  return v.keep === "first" ? `the ${what} IS ${who} (looked at against their photo)`
    : v.again ? `the ${what} is NOT clearly ${who} (looked at against their photo) — drawn again`
    : v.keep === "second" ? `the ${what}, drawn again — now it is ${who}`
    : `the ${what}, drawn again — ${second === null ? "did not come" : `STILL not ${who}`}: NOT KEPT, the shot is made without this cut-in`;
}

/* ---- C · THE PORTRAIT'S GRIN ---- */

/** A CALM-FACE REFERENCE — an edit of the head of a stock portrait (HEAD_CROP), made once per actor per film and shown
 *  to every cut-in in the place of the grinning head: every stock portrait is a big toothy smile, and a cut-in's second
 *  reference is that head. NOT yet proven by a test draw. */
export function calmFacePicture(name: unknown): string {
  const n = noQuotes(one(name)) || "this person";
  return `Reference image 1 is a photo of ${n}. Make this same photo of this same person exactly: the same face, skin, hair and beard, the same age, the same light, framing and background — with a relaxed, neutral face: the mouth closed, the lips together, no smile, no teeth showing, the eyes open and at rest. Nothing else changes: the same hairline and hair, the same beard and moustache, the same glasses and marks, the same head turned the same way. Photoreal, a real photograph. No text, no watermark.`;
}
/** …its look (one image; passes unless the answer is a plain NO): is the mouth shut and the grin gone? */
export const calmFaceAsk = "Look at this person's face. Is the mouth CLOSED — the lips together, no teeth showing — and the face calm, with no smile or only a faint one? Answer NO if the person is grinning, laughing or showing teeth. Answer YES or NO and nothing else.";
/** …and its second look — two images: the calm face, then the head it was edited from (repair, 2026-12-01). The look
 *  against the portrait (characterIsIn) calls two pictures the same person when the hair colour, the skin tone and the
 *  apparent age agree: a beard is written down there but never has to match — so an edit that took JAMAL's moustache
 *  off passed, and would have been shown to EVERY cut-in of the film (the owner: "his mustache is gone in one scene").
 *  Passes unless the answer is a plain NO (lookSaysYes). */
export const calmSameAsk = "Image 2 is a photo of one person and image 1 is an edit of that same photo. Is the hair the same length, colour and style in both, and are a beard, a moustache, stubble and glasses each present in both or absent in both? Ignore the mouth and the expression. Answer YES or NO and nothing else.";

/* ---- THE SIXTH FILM ("The Quiet of Bed Nine", 2026-12-01) — WHO THEY ARE IS READ, ONE PICTURE AT A TIME ----
 * calmSameAsk, above — two images, "is the hair the same … each present in both or absent in both?" — said NO to a
 * faithful calm edit of JAMAL four times out of four: the same man, the same hair, beard and moustache, the mouth shut.
 * So the calm face was never used and the portraits' grins came back. And nothing ever put the FIRST picture of a place
 * beside the portrait: VALENTINA (long loose waves in her photo) wore a ponytail at the nurses' station.
 * A question about TWO pictures is a judgement; a question about ONE picture is a fact. So each picture is asked, by
 * itself, a few short questions with fixed answers — moustache, beard, glasses, hair length, hair worn loose or tied,
 * hair colour — and the ANSWERS are compared in code (identityDiffs). The portrait is read once (twice, and only what
 * both reads agree on is held: agreedRead); a picture that cannot be read is compared on nothing and passes, as every
 * look here passes when it cannot be made. `ACTED_IDENTITY_READS=off` (or the grammar's own switch): none of it — the
 * two-image questions, exactly as before. */
/** THE SWITCH for everything below. */
export const identityReadsOn = (env: Record<string, string | undefined> = process.env): boolean => (env.ACTED_IDENTITY_READS || "").trim().toLowerCase() !== "off";
export type IdentityRead = {
  moustache?: "none" | "stubble" | "full";
  beard?: "none" | "stubble" | "full";
  glasses?: "yes" | "no";
  length?: "short" | "medium" | "long";
  worn?: "loose" | "tied" | "short";
  colour?: "dark" | "light" | "grey";
  /** how much of the TOP a cut-in shows (asked of a cut-in only — identityAsk({ top: true })) */
  top?: "none" | "collar" | "chest";
};
const READ_LINES: ReadonlyArray<readonly [label: string, words: string]> = [
  ["MOUSTACHE", "NONE, STUBBLE or FULL (hair on the upper lip)"],
  ["BEARD", "NONE, STUBBLE or FULL (hair on the chin, the jaw and the cheeks)"],
  ["GLASSES", "YES or NO (glasses worn on the face)"],
  ["HAIR LENGTH", "SHORT (above the chin), MEDIUM (from the chin to the shoulders) or LONG (past the shoulders)"],
  ["HAIR WORN", "LOOSE (hanging free, down), TIED (pulled back or up: a ponytail, a bun, a braid) or SHORT (too short to tie)"],
  ["HAIR COLOUR", "DARK (black or dark brown), LIGHT (blonde, red or light brown) or GREY (grey or white)"],
];
const TOP_LINE = ["TOP SEEN", "NONE (no clothing in the picture), COLLAR (only a neckline, a collar or a sliver of the garment at the bottom edge) or CHEST (the chest and shoulders of the garment are plainly seen)"] as const;
const READ_RULES = "Judge only what is SEEN, never the expression, the pose or the light. Long hair pulled back behind the head is TIED, even when the tie itself is hidden. Stubble is a short shadow of hair; a beard or a moustache that is plainly grown is FULL.";
/** THE READ OF ONE PERSON — a portrait, a calm edit, a cut-in, a one-person place. `who`: whom to look at, when the
 *  picture may hold more ("the woman"); `top`: also how much of their top is seen (a cut-in). */
export function identityAsk(o: { who?: string | null; top?: boolean } = {}): string {
  const lines = o.top ? [...READ_LINES, TOP_LINE] : READ_LINES;
  const who = noQuotes(one(o.who));
  return `Look at ${who ? `${who} in this picture` : "the ONE person in this picture"}. Answer in EXACTLY ${lines.length} lines, each one the label below, a colon and ONE of the words offered for it — nothing else, no other words:\n${lines.map(([l, w]) => `${l}: ${w}`).join("\n")}\n${READ_RULES}`;
}
/** WHOM an over-the-shoulder's read looks at: the one turned to us, never the shoulder in front. */
export const OVER_WHO = "the person who FACES the camera (not the one seen from behind at the edge of the frame)";
/** …and of the TWO people of a place's picture, in one look: six lines for the one on the LEFT, six for the one on the
 *  RIGHT. Which side is whom is not asked — identityPairDiffs tries both ways round. */
export function identityPairAsk(): string {
  return `Two people are the main subject of this picture: one on the LEFT of the frame and one on the RIGHT. Answer for EACH of them, in EXACTLY ${READ_LINES.length * 2} lines — first the ${READ_LINES.length} lines for the person on the LEFT, each line starting with the word LEFT, then the same ${READ_LINES.length} for the person on the RIGHT, each starting with RIGHT — each line the label, a colon and ONE of the words offered for it, nothing else:\n${READ_LINES.map(([l, w]) => `LEFT ${l}: ${w}`).join("\n")}\n${READ_LINES.map(([l]) => `RIGHT ${l}: (the same words)`).join("\n")}\n${READ_RULES}`;
}
const READ_VALUES: Record<string, Record<string, string>> = {
  moustache: { NONE: "none", NO: "none", CLEAN: "none", STUBBLE: "stubble", SHADOW: "stubble", LIGHT: "stubble", FULL: "full", YES: "full", THICK: "full" },
  beard: { NONE: "none", NO: "none", CLEAN: "none", STUBBLE: "stubble", SHADOW: "stubble", LIGHT: "stubble", FULL: "full", YES: "full", THICK: "full", TRIMMED: "full", GOATEE: "full" },
  glasses: { YES: "yes", NO: "no", NONE: "no" },
  length: { SHORT: "short", MEDIUM: "medium", LONG: "long" },
  worn: { LOOSE: "loose", DOWN: "loose", FREE: "loose", TIED: "tied", PONYTAIL: "tied", BUN: "tied", BRAID: "tied", BRAIDED: "tied", UP: "tied", BACK: "tied", SHORT: "short" },
  colour: { DARK: "dark", BLACK: "dark", BROWN: "dark", LIGHT: "light", BLONDE: "light", BLOND: "light", RED: "light", AUBURN: "light", GREY: "grey", GRAY: "grey", WHITE: "grey", SILVER: "grey" },
  top: { NONE: "none", COLLAR: "collar", SLIVER: "collar", NECKLINE: "collar", CHEST: "chest", SHOULDERS: "chest" },
};
const READ_KEYS: Record<string, keyof IdentityRead> = { MOUSTACHE: "moustache", MUSTACHE: "moustache", BEARD: "beard", GLASSES: "glasses", "HAIR LENGTH": "length", "HAIR WORN": "worn", "HAIR COLOUR": "colour", "HAIR COLOR": "colour", "TOP SEEN": "top" };
/** WHAT A READ SAID — line by line, forgiving of markdown, case and spelling ("MUSTACHE", "HAIR COLOR"), never of an
 *  answer that is not one of the words: that field is simply not known. `side` "LEFT"/"RIGHT": that person's lines of a
 *  pair read. null when nothing at all could be read (the read is compared on nothing). */
export function parseIdentityRead(text: unknown, side: "LEFT" | "RIGHT" | "" = ""): IdentityRead | null {
  const out: IdentityRead = {};
  for (const raw of String(text ?? "").split(/\r?\n/)) {
    const m = /^(?:(LEFT|RIGHT)\s+)?(MOUSTACHE|MUSTACHE|BEARD|GLASSES|HAIR\s+LENGTH|HAIR\s+WORN|HAIR\s+COLOU?R|TOP\s+SEEN)\s*[:=–—-]\s*([A-Z]+)/.exec(raw.replace(/[*_`#>]+/g, " ").replace(/^[\s\-•\d.)]+/, "").toUpperCase());
    if (!m || (m[1] || "") !== side) continue;
    const key = READ_KEYS[m[2].replace(/\s+/g, " ")];
    const v = key ? READ_VALUES[key]?.[m[3]] : undefined;
    if (key && v && !(key in out)) (out as Record<string, string>)[key] = v;
  }
  return Object.keys(out).length ? out : null;
}
/** A PORTRAIT IS READ TWICE and only what both reads agree on is held: one stray answer about a stock face must not be
 *  held against every picture of them. One read that came back: that one. */
export function agreedRead(a: IdentityRead | null, b: IdentityRead | null): IdentityRead | null {
  if (!a || !b) return a || b || null;
  const out: IdentityRead = {};
  for (const k of Object.keys(a) as Array<keyof IdentityRead>) if (a[k] && a[k] === b[k]) (out as Record<string, string>)[k] = a[k] as string;
  return Object.keys(out).length ? out : null;
}
/** WHAT IS NOT THE SAME — the portrait's facts (`held`) beside a picture's (`seen`); [] when nothing differs or nothing can
 *  be compared. Tolerant where a reader wavers: a beard or moustache differs only FULL against NONE (stubble sits
 *  between, either way); hair length only SHORT against LONG; long hair read "too short to tie" is hair cut or pinned
 *  up; loose against tied only when both are long enough to be either. `hair` false: the story restyles it — hair is
 *  not compared (storyRestyles). `colour`: compared only when asked (the same light — a calm edit); dark against light,
 *  never grey (salt and pepper reads either way). `close`: two pictures of the same head in the same framing (a calm
 *  edit beside the head it was edited from) — a beard or moustache differs when one has it and the other has NONE,
 *  stubble included (the stock JAMAL's moustache reads as STUBBLE: an edit that shaved it off must not pass). Tried on
 *  the real reader (Replicate's Claude Sonnet 4.6), 2026-12-01: the same JAMAL reads moustache STUBBLE in his photo and
 *  NONE in a wide frame, so a WIDE picture is never held to the close rule. */
export function identityDiffs(held: IdentityRead | null | undefined, seen: IdentityRead | null | undefined, o: { hair?: boolean; colour?: boolean; close?: boolean } = {}): string[] {
  if (!held || !seen) return [];
  const out: string[] = [];
  const far = (x?: string, y?: string, a = "none", b = "full") => (x === a && y === b) || (x === b && y === a);
  const facial = (x?: string, y?: string) => (o.close ? !!x && !!y && (x === "none") !== (y === "none") : far(x, y));
  if (facial(held.moustache, seen.moustache)) out.push("moustache");
  if (facial(held.beard, seen.beard)) out.push("beard");
  if (held.glasses && seen.glasses && held.glasses !== seen.glasses) out.push("glasses");
  if (o.hair !== false) {
    if (far(held.length, seen.length, "short", "long") || (held.length === "long" && seen.worn === "short")) out.push("hair length");
    if ((held.worn === "loose" || held.worn === "tied") && (seen.worn === "loose" || seen.worn === "tied") && held.worn !== seen.worn) out.push("hair worn");
    if (o.colour && far(held.colour, seen.colour, "dark", "light")) out.push("hair colour");
  }
  return out;
}
/** THE TWO OF A PLACE'S PICTURE beside their two portraits: both ways round (left = a, or left = b), and the way with
 *  FEWER differences is taken — a wrong guess at the sides can only hide a difference, never invent one. `sure` false:
 *  both ways differ alike (two people who read the same), so the differences cannot be pinned on one — both are named.
 *  Asked only with BOTH portraits read: with one missing, "fewer differences" would simply pick the other person. */
export function identityPairDiffs(left: IdentityRead | null | undefined, right: IdentityRead | null | undefined, a: IdentityRead | null | undefined, b: IdentityRead | null | undefined, o: { hair?: boolean } = {}): { a: string[]; b: string[]; sure: boolean } {
  const one1 = { a: identityDiffs(a, left, o), b: identityDiffs(b, right, o) };
  const two = { a: identityDiffs(a, right, o), b: identityDiffs(b, left, o) };
  const n1 = one1.a.length + one1.b.length, n2 = two.a.length + two.b.length;
  if (n1 === n2 && n1 > 0 && (one1.a.join() !== two.a.join() || one1.b.join() !== two.b.join())) return { a: [...new Set([...one1.a, ...two.a])], b: [...new Set([...one1.b, ...two.b])], sure: false };
  return { ...(n2 < n1 ? two : one1), sure: true };
}
/** A read in a few words, for the log: "moustache full · beard full · glasses no · hair short, short, dark". */
export function identityLine(r: IdentityRead | null | undefined): string {
  if (!r) return "(could not be read)";
  return [r.moustache && `moustache ${r.moustache}`, r.beard && `beard ${r.beard}`, r.glasses && `glasses ${r.glasses}`, (r.length || r.worn || r.colour) && `hair ${[r.length, r.worn, r.colour].filter(Boolean).join(", ")}`, r.top && `top seen: ${r.top}`].filter(Boolean).join(" · ");
}
/** THE PORTRAIT'S FACTS SPELLED OUT — what a place's picture drawn again is told of {name} (only the facts that `what`
 *  names, when given). "" when nothing is known. */
export function identityWords(name: string, held: IdentityRead | null | undefined, what?: ReadonlyArray<string>): string {
  const n = one(name) || "this person";
  if (!held) return "";
  const on = (k: string) => !what || what.includes(k);
  const said: string[] = [];
  const colour = held.colour === "dark" ? "dark " : held.colour === "light" ? "light " : held.colour === "grey" ? "grey " : "";
  if (on("hair worn") || on("hair length") || on("hair colour")) {
    if (held.length === "long" || held.length === "medium") {
      // (a MEDIUM read gives no length word: VALENTINA's waves read MEDIUM in her photo and LONG in every frame of her —
      //  "shoulder-length" could cut them)
      const len = held.length === "long" ? "long " : "";
      said.push(held.worn === "tied" ? `${n}'s ${len}${colour}hair is tied back, as in ${n}'s photo` : held.worn === "loose" ? `${n}'s ${len}${colour}hair is worn LOOSE and down${held.length === "long" ? " over the shoulders" : ""}, exactly as in ${n}'s photo — NOT tied back: no ponytail, no bun, no braid` : `${n}'s ${len}${colour}hair is exactly as in ${n}'s photo, the same length`);
    } else if (held.length === "short") said.push(`${n}'s ${colour}hair is SHORT, as in ${n}'s photo`);
  }
  const facial = [held.beard === "full" ? "a full beard" : held.beard === "stubble" ? "stubble" : "", held.moustache === "full" ? "a moustache" : held.moustache === "stubble" ? "a thin moustache" : ""].filter(Boolean);
  if ((on("beard") || on("moustache")) && facial.length) said.push(`${n} has ${facial.join(" AND ")}, exactly as in ${n}'s photo — never shaved off`);
  else if ((on("beard") || on("moustache")) && held.beard === "none" && held.moustache === "none" && what) said.push(`${n}'s face is clean-shaven, as in ${n}'s photo — no beard, no moustache`);
  if (on("glasses") && held.glasses === "yes") said.push(`${n} wears glasses, as in ${n}'s photo`);
  else if (on("glasses") && held.glasses === "no" && what) said.push(`${n} wears NO glasses`);
  return said.length ? `${said.join("; ")}.` : "";
}

/* ---- D · NO DISSOLVE BETWEEN TWO ANGLES ---- */

/** HOW A SHOT IS JOINED TO THE ONE BEFORE IT. In a film with the grammar a dissolve is only ever between two pictures
 *  that are the SAME picture: a shot seeded from the real last frame of the shot before it (`continues`) keeps the small
 *  5-frame dissolve; EVERY other seam — into or out of a single, an over-the-shoulder, an insert, a silent close-up, a
 *  move, the solo picture, a new angle, a re-anchor, a new place, the reveal — is a STRAIGHT cut. (The fourth film
 *  cross-dissolved from an over-the-shoulder to the wide: one frame held both.) Without the grammar: as it always was —
 *  `hard` straight, `reframe` 10 frames, else 5. */
export function seamOf(o: { grammar: boolean; continues: boolean; hard?: boolean; reframe?: boolean }): "soft" | "reframe" | "hard" {
  if (o.hard) return "hard";
  if (o.grammar) return o.continues ? "soft" : "hard";
  return o.reframe ? "reframe" : "soft";
}

/* ---- F · THE STORY'S OWN FIGURE IS SEEN EARLY ---- */

/** A horror film this long (the rhythm's own floor) that names its own figure SHOWS it in its first third. */
export const FIGURE_EARLY_SHOTS = HORROR_RHYTHM_SHOTS;
const FIGURE_GONE = /\b(?:empty|gone|missing|vanished|nowhere|no sign|not there|absent|no longer)\b/i;
/** The one word a figure is known by in a VISUAL: "the old patient in bed nine" → patient; "the woman in the lake" → woman. */
export function figureHead(figure: unknown): string {
  const bare = one(figure).toLowerCase().replace(/^(?:the|a|an)\s+/, "").replace(/[^\p{L}\p{N}' -]/gu, " ");
  const lead = bare.split(/\s+(?:in|at|of|on|from|with|who|that|by|behind|under|inside|next)\b/)[0].trim().split(/\s+/).filter(Boolean);
  const head = (lead[lead.length - 1] || "").replace(/['’]s$/, "");
  return head.length >= 3 ? head : bare.trim();
}
/** IS THE FIGURE SHOWN IN THE FIRST THIRD? `third`: how many shots that is (two at least); `at`: the first of them whose
 *  VISUAL has the figure in view — named, in a sentence that does not say it is gone or its bed empty, in a shot that is
 *  not an insert (nobody is in one) — or -1. Only VISUALs count: a figure that is only talked about was never in the film. */
export function figureShownEarly(o: { visuals: ReadonlyArray<string | null | undefined>; figure: unknown; beats?: ReadonlyArray<string | null | undefined> }): { third: number; at: number } {
  const n = o.visuals.length;
  const third = Math.min(n, Math.max(2, Math.ceil(n / 3)));
  const head = figureHead(o.figure);
  if (!head || noFigure(o.figure)) return { third, at: -1 };
  const esc = head.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const named = new RegExp(`(?<![\\p{L}\\p{N}])${esc}(?:['’]s|s)?(?![\\p{L}\\p{N}])`, "iu");
  // ("the old patient's bed", "her chart": a thing of hers is not her)
  const hers = new RegExp(`(?<![\\p{L}\\p{N}])${esc}['’]s\\s+(?:bed|room|door|chair|chart|name|file|pillow|window|house|note|things)(?![\\p{L}\\p{N}])`, "giu");
  const at = o.visuals.slice(0, third).findIndex((v, i) => one(o.beats?.[i]).toLowerCase() !== "insert"
    && one(v).split(/(?<=[.!?;])\s+/).some((c) => { const w = c.replace(hers, " "); return named.test(w) && !FIGURE_GONE.test(w); }));
  return { third, at };
}
/** THE ONE ASK that sends the first third back to its writer (film-engine.server.ts, the way a line too long is sent
 *  back once — dialogue-fit.ts → fitAsk): same shots, same places, same speakers, same ending — and ONE of them shows
 *  the figure, written so that the ENGINE films it as a sighting (acted-staging.ts → sightingOf: the two are named, the
 *  figure is named by its cast name, far off — its own portrait is then drawn into the place's picture, the same woman
 *  the last shot reveals). Never an insert (nobody is in one), never a solo shot, never shot 1 (the place's own picture
 *  is drawn from it, and she would be in every shot there). */
export function figureEarlyAsk(o: { idea: unknown; figure: unknown; entry?: unknown; two: ReadonlyArray<string>; scenes: ReadonlyArray<{ visual?: string | null; caption?: string | null; where?: string | null; beat?: string | null }>; third: number }): string {
  const fig = noQuotes(one(o.figure));
  const [a, b] = [one(o.two[0]) || "the first of the two", one(o.two[1]) || "the second"];
  const sheet = o.scenes.slice(0, o.third).map((s, i) => `${i + 1}. WHERE: ${one(s.where) || "(the same place)"} | BEAT: ${one(s.beat) || "-"} | CAPTION: ${one(s.caption) || "(no line)"} | VISUAL: ${one(s.visual)}`).join("\n");
  const next = o.scenes[o.third];
  return `These are the first ${o.third} shots of a ${o.scenes.length}-shot horror short film. Its idea: ${noQuotes(one(o.idea)).slice(0, 400)}\n${sheet}\n` +
    `The film's own figure is ${fig}${one(o.entry) ? ` (${noQuotes(one(o.entry)).slice(0, 220)})` : ""}. As written, ${fig} is never SEEN before the film's last shot: these shots only talk ABOUT ${fig}. A fact that is only talked about was never in the film.\n` +
    `REWRITE these ${o.third} shots so that exactly ONE of them — never shot 1 — SHOWS ${fig} the way the idea has ${fig} at the start, doing the very thing the idea says, SEEN BY THE TWO from where they stand. That shot's VISUAL names ${a} and ${b} AND ${fig} — by exactly that name — and says where ${fig} is seen: far from the two, through the open door or across the room, small in the frame. It keeps the WHERE it has (the two do not go in), has no \"solo\", and is either a \"hold\" (CAPTION \"\", \"secs\" 6 to 9) or a shot with a line; it is never an \"insert\" and never a \"react\". It is the ONE early look the film gives: no other of these shots shows ${fig}.\n` +
    `KEEP everything else: exactly ${o.third} shots, in the same order, each with the WHERE it has; every line keeps its speaker and stays about as long as it is; the story is the same. Change another shot's words only where the new shot makes it necessary. What comes after is not yours to change${next ? ` — shot ${o.third + 1} is: ${noQuotes(one(next.visual)).slice(0, 160)}` : ""}. No VISUAL has a quotation mark or anybody talking in a shot with no line.\n` +
    `Return \"scenes\": exactly ${o.third} objects, each with \"visual\", \"caption\" (\"NAME: the line\", or \"\" for no line) and \"beat\" (\"hold\", \"insert\", \"react\", \"move\", \"two\", \"single\" or \"over\"), and — where the shot has them — \"secs\", \"thing\", \"reads\", \"who\", \"feel\", \"tone\".`;
}
/** …AND WHAT COMES BACK, HELD: exactly `third` shots; each keeps its own WHERE and "solo" (and anything else the answer
 *  did not give); every line still has one of the film's own speakers before its colon; the figure is now shown in one of
 *  them (figureShownEarly), in a shot nobody is alone in. Anything else: the script stays as written, and `why` says so. */
export function takeFigureEarly<T extends { visual?: string | null; caption?: string | null; where?: string | null; beat?: string | null; solo?: unknown }>(scenes: ReadonlyArray<T>, back: unknown, o: { third: number; figure: unknown; speakers: ReadonlyArray<string | null | undefined> }): { scenes: T[]; took: boolean; at: number; why: string } {
  const keep = (why: string) => ({ scenes: scenes.slice(), took: false, at: -1, why });
  if (!Array.isArray(back) || back.length !== o.third) return keep(`it came back with ${Array.isArray(back) ? back.length : "no"} shots for ${o.third}`);
  const own = o.speakers.map((s) => nameKey(s)).filter(Boolean);
  const str = (v: unknown): string | undefined => (typeof v === "string" ? v.replace(/\s+/g, " ").trim() : undefined);
  const merged: T[] = [];
  for (let i = 0; i < o.third; i++) {
    const r = back[i] as Record<string, unknown> | null;
    const visual = str(r?.visual);
    if (!r || typeof r !== "object" || !visual) return keep(`shot ${i + 1} came back without a VISUAL`);
    const caption = str(r.caption) ?? "";
    if (!wordless(caption)) {
      const who = nameKey((/^\s*([^:]{1,40}):/.exec(caption) || [])[1]);
      if (!who || (own.length && !own.includes(who))) return keep(`shot ${i + 1}'s line is not one of the two's`);
    }
    const { beat: _b, secs: _s, thing: _t, reads: _r, who: _w, ...rest } = scenes[i] as Record<string, unknown>;
    merged.push({
      ...rest, visual, caption: wordless(caption) ? "" : caption,
      ...(str(r.beat) ? { beat: str(r.beat) } : {}), ...(Number(r.secs) > 0 ? { secs: Number(r.secs) } : {}),
      ...(str(r.thing) ? { thing: str(r.thing) } : {}), ...(str(r.reads) ? { reads: str(r.reads) } : {}), ...(Array.isArray(r.who) ? { who: r.who } : {}),
      ...(str(r.feel) ? { feel: str(r.feel) } : {}), ...(str(r.tone) ? { tone: str(r.tone) } : {}),
    } as unknown as T);
  }
  const all = [...merged, ...scenes.slice(o.third)];
  const seen = figureShownEarly({ visuals: all.map((s) => s.visual), figure: o.figure, beats: all.map((s) => s.beat) });
  if (seen.at < 0) return keep("the rewrite still does not show the figure in a VISUAL of the first third");
  // (never shot 1, and never the FIRST shot of a place: the place's picture is drawn from that shot, with the figure bound
  //  into it — she would stand in every shot there. The ask says "never shot 1"; the answer is held to it. Review, 2026-12-01.)
  const wh: string[] = [];
  all.forEach((s, i) => { wh[i] = one(s.where).toLowerCase() || (i ? wh[i - 1] : ""); });
  if (seen.at === 0 || wh.indexOf(wh[seen.at]) === seen.at) return keep(`the rewrite shows the figure in shot ${seen.at + 1}, the FIRST shot of its place — the place's picture is drawn from it, and the figure would stand in every shot there`);
  if (nameKey(all[seen.at].solo)) return keep(`the rewrite shows the figure in shot ${seen.at + 1}, which is a shot one of the two is alone in`);
  return { scenes: all, took: true, at: seen.at, why: "" };
}

/** WHO "THE TWO" ARE in the ask that sends the first third back: the first third's own two speakers when it has two
 *  (they are its place's two); else — only one of them speaks there, and the ask said "VALENTINA and the second" — the
 *  people the maker chose, then the film's later speakers. `speakers`: everybody whose line may come back (the chosen
 *  people and every speaker), so a line by one of the film's own people is never refused. A name is given as the
 *  captions write it, where they do. */
export function figureTwo(o: { chosen: ReadonlyArray<string | null | undefined>; captions: ReadonlyArray<string | null | undefined>; third: number }): { two: string[]; speakers: string[] } {
  const said = (from: number, to?: number): string[] => o.captions.slice(from, to).filter((c) => !wordless(c)).map((c) => (/^\s*([^:]{1,40}):/.exec(one(c)) || [])[1]?.trim() || "").filter(Boolean);
  const early = said(0, Math.max(0, o.third)), later = said(Math.max(0, o.third));
  const asWritten = (n: string): string => [...early, ...later].find((s) => nameKey(s) === nameKey(n)) || n;
  const chosen = o.chosen.map((c) => one(c)).filter(Boolean).map(asWritten);
  const unique = (xs: string[]): string[] => xs.filter((x, k) => !!nameKey(x) && xs.findIndex((y) => nameKey(y) === nameKey(x)) === k);
  const own = unique(early);
  return { two: (own.length >= 2 ? own : unique([...own, ...chosen, ...later])).slice(0, 2), speakers: unique([...chosen, ...early, ...later]) };
}

/* ═══════════════════ A–F, REPAIRED — AND THE FIFTH FILM'S REVIEW, G TO K (2026-12-01) ═══════════════════
 * The fifth film made through the customer door (MEI + OMAR, house-sitting; eight shots written in TWO PARTS): the figure
 * in the corner — its whole ending — was never shown (G); the dog MEI talks to is in no picture (H); "Nobody's down here,
 * it's just boxes and that old furnace" is said on the stairs (I); MEI's fear is an open-mouthed grimace (J — heldFace,
 * heldClip, above); both go down the stairs hunched like stalking animals (K). And a review of A–F: the absent one still
 * named in a solo shot's words; the prompt still over for a film that is not horror; the voice sentence lost on the
 * fitter's last step. All pure (tests/acted-fifth-review.test.ts); all ride ACTED_GRAMMAR. */

/* ---- A, repaired · the absent one is not named ---- */

/** A SHOT ONE OF THE TWO IS ALONE IN NEVER NAMES THE OTHER. Its own words go to its clip ("As the line is spoken:
 *  Valentina spins to the doorway and shouts down the corridor for Jamal" — the solo rule lets a line be CALLED OUT to the
 *  other) and to its picture; a clip or a picture told a name can draw that person in. Every clause naming the absent one
 *  (their name's first word; split as `unspoken` splits) is taken out, with a bare name left over from "NAME and NAME …";
 *  "" when nothing is left. Words that do not name them come back as they came. */
export function withoutAbsent(words: unknown, absent: unknown): string {
  const w = one(words), x = one(absent);
  if (!w || !nameKey(x) || !namedIn(x, w)) return w;
  const parts = w.split(/(?<=[.!?;])\s+|,\s+|\s+(?:and|while|as|then)\s+/i).map((c) => c.trim()).filter(Boolean);
  const bareName = (c: string): boolean => /^\p{Lu}[\p{L}'’-]*$/u.test(c);
  const kept = parts.filter((c, k) => !namedIn(x, c) && !(bareName(c) && k + 1 < parts.length && namedIn(x, parts[k + 1])));
  const out = kept.join(", ").replace(/[\s,;.!?]+$/, "");
  return out ? `${out}.` : "";
}
/** THE CUT OF A SHOT MARKED "solo" THAT IS FILMED WITH THE TWO (its stretch's picture did not come): never over the absent
 *  one's shoulder — the fourth film's exact frame, "Jamal, get in here" over JAMAL's shoulder. A planned "over" is a
 *  single (the speaker alone, the other out of the picture); "two", "single" and no plan stay as they are (the engine
 *  deals such a shot no over-the-shoulder of its own). */
export const soloMarkedPlan = (plan: ShotPlan | null, marked: boolean): ShotPlan | null => (marked && plan === "over" ? "single" : plan);
/** WHAT A FILM PICKED UP AFTER A RESTART KNOWS OF ITS SOLO STRETCH'S PICTURE (ckSoloRun): "picture" — drawn and kept;
 *  "failed" — it would not come, and that was kept (an empty url) so a restart does not try again (up to two tries on two
 *  editors each, every restart); "" — nothing kept for THIS stretch: draw it. */
export function soloRunKept(record: unknown, run: { from: number; who: string } | null | undefined, onDisk: (url: string) => boolean): { state: "picture" | "failed" | ""; url: string } {
  const r = record as { url?: unknown; who?: unknown; from?: unknown } | null;
  if (!run || !r || typeof r !== "object" || r.from !== run.from || nameKey(r.who) !== nameKey(run.who) || typeof r.url !== "string") return { state: "", url: "" };
  if (!r.url) return { state: "failed", url: "" };
  return onDisk(r.url) ? { state: "picture", url: r.url } : { state: "", url: "" };
}

/* ---- E, repaired · a film that is not horror keeps its look-note too ---- */

/** WHAT IS SAID IS DONE — in fewer words. A spoken two-shot of a film that is not horror was told "Nobody does the
 *  opposite of what is being said: whoever says they will stay stays, whoever is seated stays seated unless the scene has
 *  them rise. Both stay in the picture until the line is finished: nobody leaves the frame while it is being said." — 252
 *  characters; with the shot's opening on what is done (actLead) and the slow push-in, a 16-word line in every thriller,
 *  drama or comedy two-shot gave up most of the look-note for it. A STAGED shot already says both stay in frame (its
 *  staging's own clip), so it is told the first half only. ACTED_GRAMMAR=off: the old sentence. */
export const SAID_IS_DONE = "Nobody does the opposite of what is said.";
export const SAID_IS_DONE_FRAME = "Nobody does the opposite of what is said; both stay in frame until the line ends.";
/** THE FACE NOTE BESIDE heldClip. acted-staging.ts → faceNote was written before each line had its own feeling: it says
 *  the tone a third time ("Both faces fit this moment, which is annoyed, too tired to argue: nobody wears an expression
 *  that fights it" — deliverLine and heldClip have said it) and, in a frightened shot, orders the fear SHOWN ("both faces
 *  show fear" — item J: the fifth film's MEI gave an open-mouthed grimace). Beside heldClip it keeps only what it adds:
 *  who does not smile, and that the faces fit. Anything else comes back as it came. */
export function faceBeside(said: unknown): string {
  return String(said || "")
    .replace(/^(Both faces fit|The face fits) this moment, which is [^:]*: nobody wears an expression that fights it\./, "$1 this moment.")
    .replace(/^Neither .{1,60}? nor .{1,60}? smiles at any moment: both faces show fear\./, "Nobody smiles at any moment.")
    .replace(/ does not smile at any moment: the face shows fear\./, " does not smile at any moment.")
    .replace(/^Nobody smiles at any moment: every face shows fear\./, "Nobody smiles at any moment.");
}
const GAVE_UP = ["", "the look-note's extra wording", "most of the look-note", "most of the look-note, the style tag", "most of the look-note, the style tag, the voice timbre"];
const gaveUpRank = (g: string): number => { const k = GAVE_UP.indexOf(g); return k < 0 ? GAVE_UP.length : k; };
/** A SPOKEN SHOT'S CLIP PROMPT, FITTED (clip-prompt.ts → fitClipPrompt) — what the engine sends:
 *  · the voice is said ONCE (talkOnce, item E); but where that still gave the voice sentence up (the fitter's last step),
 *    it is fitted again with the talking directions whole, so "Keep X's voice the SAME as in every other shot." is still
 *    said — before, nothing in such a prompt said the voice stays the same (`refit`);
 *  · `spare`: a sentence the talking directions can do without (SAID_IS_DONE, where the shot opens on what is done and
 *    the listener is told to be alive): when the prompt still gives something up, it is fitted again without it, and that
 *    is kept when it gives up less (`spared`).
 *  `lead` opens the prompt (acted-staging.ts → actLead). */
export function fitSpoken(p: { lead?: string; talk: string; voiceDesc: string; spare?: string } & ClipRules): { prompt: string; gaveUp: string; refit: boolean; spared: boolean } {
  const { lead = "", talk, voiceDesc, spare = "", ...rules } = p;
  const fit = (t: string): { prompt: string; gaveUp: string; refit: boolean } => {
    const once = talkOnce(t, voiceDesc);
    const a = fitClipPrompt({ ...rules, voice: `${lead}${once}`, voiceDesc });
    if (once === t || !a.gaveUp.includes("the voice timbre")) return { ...a, refit: false };
    const b = fitClipPrompt({ ...rules, voice: `${lead}${t}`, voiceDesc });
    return gaveUpRank(b.gaveUp) <= gaveUpRank(a.gaveUp) ? { ...b, refit: true } : { ...a, refit: false };
  };
  const first = fit(talk);
  if (!first.gaveUp || !spare || !talk.includes(` ${spare}`)) return { ...first, spared: false };
  const second = fit(talk.replace(` ${spare}`, ""));
  return gaveUpRank(second.gaveUp) < gaveUpRank(first.gaveUp) ? { ...second, spared: true } : { ...first, spared: false };
}

/* ---- G · THE ENDING IS NOT LOST ---- */

/** WHO A FILM SHOWS BESIDE ITS PEOPLE, read off its VISUALs — the LAST shot's first, then the others in order: the first
 *  figure one of them puts in view (acted-staging.ts → figureIn: a figure word with somebody there, or a cast line's own
 *  name; never one of the people, never a sound from out of sight, never one that is gone). The fifth film was written in
 *  two parts and its plan named no third cast entry, so it was given the figure "none" — and the engine filmed an UNSEEN
 *  ending under a last VISUAL of "A tall figure in a stained, torn housecoat stands facing the corner". null: nobody. */
export function figureInScript(o: { visuals: ReadonlyArray<string | null | undefined>; people: ReadonlyArray<string | null | undefined>; cast?: ReadonlyArray<string | null | undefined> | null }): { at: number; who: string } | null {
  const n = o.visuals.length;
  const people = o.people.map((p) => one(p)).filter(Boolean);
  for (const i of n ? [n - 1, ...Array.from({ length: n - 1 }, (_, k) => k)] : []) {
    const f = figureIn(o.visuals[i], { speakers: people, cast: o.cast || [], names: people });
    if (f) return { at: i, who: f.who };
  }
  return null;
}
/** …and what such a film's figure is: its plan's third cast entry when it named one; else "" — READ OFF THE SCRIPT, as a
 *  film written in one answer that names none has it — when a VISUAL shows somebody (figureInScript); else "none". */
export const partsFigure = (third: unknown, shown: { at: number; who: string } | null): string => one(third) || (shown ? "" : "none");

/* ---- H · WHAT A PLACE'S SHOTS TURN ON IS IN ITS PICTURE ---- */

const ANIMALS = "dogs?|pupp(?:y|ies)|hounds?|cats?|kittens?|birds?|parrots?|horses?|pon(?:y|ies)|goats?|rabbits?|chickens?|hens?";
const ANIMAL = new RegExp(`(?<![\\p{L}])(?:${ANIMALS})(?![\\p{L}'’])`, "iu");
const ANIMAL_NP = new RegExp(`(?:(?<![\\p{L}])(?:the|a|an|their|his|her|our)\\s+(?:[\\p{L}-]+\\s+){0,2}?)?(?<![\\p{L}])(?:${ANIMALS})(?![\\p{L}'’])`, "iu");
const ANIMAL_GONE = /\b(?:gone|vanished|missing|nowhere|no longer|dead|body|carcass|empty|no sign)\b/i;
const NEAR = /\b(?:by|at|in|on|under|against|beside|near|behind|beneath|below|across|inside|outside)\s+(?:the|a|an|his|her|their)\s+[\p{L}' -]{2,30}$/iu;
/** THE ANIMAL A PLACE'S LATER SHOTS HAVE IN IT, said to the place's picture — which is drawn from ONE shot (the engine's
 *  masterSceneAt) and holds only what that shot's words name. The fifth film's MEI crouches in the hallway, talking to
 *  "the dog presses flat" by the far wall — and there was no dog: the hallway was drawn from shot 1, whose words had
 *  none, and nothing can be talked to that is not in the picture. Every ANIMAL a later shot in the same place shows there
 *  (never one that is gone or dead, never "the dog's bowl") is named, where it is. At most two; a person named in its
 *  clause is left out of it. "" when there is none, or the picture's own shot already names it. (Objects are NOT added:
 *  the note found under a pillow and the clock that reads 2:30 later are the film's inserts, and must not be in the room
 *  from the start; the writer is told to name what a place turns on in its FIRST shot — SOUND_OFF.) */
export function alsoInPlace(o: { visuals: ReadonlyArray<string | null | undefined>; places: ReadonlyArray<string>; at: number; names?: ReadonlyArray<string | null | undefined> }): string {
  if (o.at < 0 || o.at >= o.places.length) return "";
  const names = (o.names || []).map((x) => one(x)).filter(Boolean);
  const own = one(o.visuals[o.at]);
  const kinds: string[] = [];
  const said: string[] = [];
  for (let j = 0; j < o.visuals.length && said.length < 2; j++) {
    if (j === o.at || o.places[j] !== o.places[o.at]) continue;
    for (const sentence of one(o.visuals[j]).split(/(?<=[.!?;])\s+/)) {
      const bits = sentence.split(/(,\s+|\s+(?:where|while|as|and|then|when)\s+)/i);
      for (let k = 0; k < bits.length && said.length < 2; k += 2) {
        const clause = bits[k].trim();
        const np = ANIMAL_NP.exec(clause);
        if (!np || ANIMAL_GONE.test(clause)) continue;
        const kind = (ANIMAL.exec(np[0])?.[0] || "").toLowerCase().replace(/(?:ies|s)$/, "");
        if (!kind || kinds.includes(kind) || new RegExp(`(?<![\\p{L}])${kind}`, "iu").test(own)) continue;
        const after = clause.slice(np.index + np[0].length).replace(/[\s,.;:!?]+$/, "");
        const rest = after && after.length <= 60 && !names.some((n) => namedIn(n, after)) ? after : "";
        const near = (bits[k - 1] || "").trim().toLowerCase() === "where" ? (NEAR.exec((bits[k - 2] || "").trim())?.[0] || "") : "";
        const phrase = noQuotes(`${np[0]}${rest}${near && !rest.includes(near) ? ` ${near}` : ""}`).replace(/\s+/g, " ").trim();
        kinds.push(kind);
        said.push(phrase.charAt(0).toLowerCase() + phrase.slice(1));
      }
    }
  }
  return said.length ? `Also in this place, in this very picture: ${said.join("; ")}.` : "";
}

/* ---- THE IDEA'S OWN ANIMAL (the writer lab, round 2) ----
 * "…and the dog will not go near it" is a fact of the idea (the lab's R11 looks for it) — and the cast rule says "no dogs, cats",
 * and nothing gave the dog a look: the writer may drop it, or a different dog may be drawn in every shot. The rule against
 * animals is about animals nobody asked for; the idea's own is IN the film, the same animal every time, and never a "cast"
 * entry (a third entry is the film's figure — figureEntryOf leaves animals out, and the engine reads it as the thing feared). */
/** The idea's own animal, in its words ("the dog") — "" when it has none. */
export function ideaAnimal(idea: unknown): string {
  for (const clause of one(idea).split(/[.;:!?,—–]+/)) {
    const m = ANIMAL_NP.exec(clause);
    if (m && !ANIMAL_GONE.test(clause) && !/\bhot\s+dogs?\b/i.test(m[0])) return noQuotes(m[0]).replace(/\s+/g, " ").trim();
  }
  return "";
}
/** …and what the writer of a photographed acted film is told of it. */
export const ownAnimal = (animal: string): string => {
  const a = noQuotes(one(animal));
  return a ? `THE IDEA'S OWN ANIMAL — the idea has ${a}: it IS in this film (the rule against animals is about animals nobody asked for), a real animal doing what the idea says. It is the SAME animal every time: every VISUAL that shows it calls it by the SAME few words — the idea's own word and ONE plain look, said the first time and kept ("the big black dog") — and the FIRST shot of a place it is in names it there. It is never given a name the idea did not give it, never a "cast" entry, and it never speaks.` : "";
};

/* ---- I · A PLACE'S PICTURE IS THE PLACE ITS WHERE NAMES ---- */

const STAIR_PLACE = /\b(?:stairs?|staircase|stairway|stairwell|ladder|cellar|basement|attic|loft)\b/i;
const ON_THE_WAY = /\b(?:descend\w*|ascend\w*)\b|\b(?:steps?|stepping|creeps?|creeping|edges?|edging|heads?|heading|goes|going|comes|coming|walks?|walking|runs?|running|hurr(?:y|ies|ying)|rush(?:es|ing)?|climbs?|climbing|starts?|starting|inch(?:es|ing)?|follows?|following|makes? (?:his|her|their) way|leads? the way|leading the way)\s+(?:[\p{L}-]+\s+){0,2}?(?:down|up)\b|\bon the (?:stairs|steps|staircase|stairway|stairwell|landing)\b|\bhalfway (?:down|up)\b/iu;
/** Are the two still ON THE WAY in this shot — going down the stairs to the cellar — and not yet in the place its WHERE
 *  names? Only where the place or the words are a stair, a cellar, a basement, a loft or an attic: "they walk down the
 *  corridor" is the corridor. */
export const onTheWay = (visual: unknown, where?: unknown): boolean => ON_THE_WAY.test(one(visual)) && STAIR_PLACE.test(`${one(where)} ${one(visual)}`);
/** WHICH SHOT A PLACE'S PICTURE IS DRAWN FROM: the one it would be (`at` — the place's first shot, or its first that is
 *  not an insert) — unless the two are still ON THE WAY there in it (onTheWay) and a later shot in the same place has
 *  them arrived: then that one, the first such. The place's picture is the place its WHERE names, and every shot there
 *  is cut from it: the fifth film's "the bottom of a basement stair" was drawn from "Omar steps down first", and "Nobody's
 *  down here, it's just boxes and that old furnace" was said on the stairs. `usable(j)`: may shot j be the place's
 *  picture (the engine's — not an insert, not the film's last shot, no figure in view, nobody alone in it). */
export function placeShotOf(o: { at: number; visuals: ReadonlyArray<string | null | undefined>; wheres: ReadonlyArray<string | null | undefined>; places: ReadonlyArray<string>; usable?: (j: number) => boolean }): number {
  if (o.at < 0 || !onTheWay(o.visuals[o.at], o.wheres[o.at])) return o.at;
  for (let j = o.at + 1; j < o.places.length; j++) if (o.places[j] === o.places[o.at] && (!o.usable || o.usable(j)) && !onTheWay(o.visuals[j], o.wheres[j])) return j;
  return o.at;
}

/* ---- K · DOWN THE STAIRS, UPRIGHT ---- */

const STAIRS = /\b(?:stairs?|staircase|stairway|stairwell)\b/i;
/** How a person goes down stairs in the dark — the fifth film's two went down its basement stairs hunched forward like
 *  stalking animals. */
export const STAIRS_UPRIGHT = "Whoever is on the stairs is UPRIGHT, a hand on the rail, stepping carefully — never hunched or crouched forward.";
/*  (THE OVERFIT AUDIT, 2026-12-06 — §3.7. The owner: "we plan to have millions of films made with all realms of generations and
 *   requests". Careful steps with a hand on the rail were told to an action chase down a stairwell, a comedy tumble and two people
 *   sitting on the stairs talking. Words that have somebody SIT, RUN, RACE, RUSH, FALL, TUMBLE, SLIDE or JUMP there ask for no
 *   careful step — after the things that "run" or "fall" without being a person are taken out: "moonlight falls across the
 *   stairs", "the staircase runs up to the attic".) */
// (…and a horror CHASE — the review of §3.7: somebody who flees, bolts, dashes, hurries or scrambles down the stairs, or chases
//  somebody down them, is not stepping carefully either; the same person test below)
const STAIRS_NOT_STEPPED = /\b(?:sits?|sitting|seated|sat|runs?|running|ran|races?|racing|raced|rush(?:es|ing|ed)?|sprint(?:s|ing|ed)?|falls?|falling|fell|tumbl(?:e|es|ing|ed)|slid(?:e|es|ing)?|jump(?:s|ing|ed)?|leap(?:s|ing|t|ed)?|chas(?:e|es|ing|ed)|fle(?:e|es|eing|d)|bolt(?:s|ing|ed)?|dash(?:es|ing|ed)?|hurr(?:y|ies|ying|ied)|scrambl(?:e|es|ing|ed))\b/i;
const STAIRS_THING_MOVES = /\b(?:light|moonlight|sunlight|lamplight|torchlight|shadows?|silence|darkness|dust|water|rain|snow|crack|rail|railing|banister|handrail|carpet|runner|stairs|staircase|stairway|stairwell|steps|corridor|hallway|hall|path|pipe|wire|cable|blood|tears?|sweat)\s+(?:runs?|running|ran|falls?|falling|fell|slid(?:e|es|ing)?)\b/gi;
/*  (…and only when a PERSON does it — the review of §3.7, 2026-12-06; the owner: "millions of films … all realms". "MEI and OMAR
 *   creep down the basement stairs, hearts racing", "…a chill running down his back", "…as her torch beam falls across the dusty
 *   steps", "the old house sits silent as…" all lost the rail note, and with it the fifth film's fix for two going down the
 *   basement stairs hunched like stalking animals. The one the verb is said of — the last words before it in its own clause —
 *   must be a NAME, a pronoun or a person's word; after "and" or "then" it is the clause's own subject ("Omar trips and
 *   tumbles"); a verb that opens its sentence ("Racing down the stairs, MEI…") is read with the rest of the sentence. "MEI jumps
 *   as the door slams" is a startle, never a jump down the stairs.) */
const STAIRS_BY_PERSON = /^(?:she|he|they|both|two|pair|we|i|you|who|somebody|someone|everyone|everybody|m[ae]n|wom[ae]n|boys?|girls?|child(?:ren)?|kids?|people|friends|couple|brothers?|sisters?|mother|father|mom|dad|nurses?|doctors?|guards?|officers?|soldiers?|thief|thieves|bride|groom|figure)$/i;
const STAIRS_CLAUSE_CUT = /[,:()—–]|\b(?:as|while|when|whose|until|where|because|though|although)\b/i;
const STAIRS_FILLER = /^(?:\p{L}+ly|both|all|too|also|just|still|now|together|again|instantly|is|are|was|were|be|been|being|keeps?|kept|starts?|started|begins?|began|comes?|came|goes|go|went)$/iu;
const STAIRS_ARTICLE = /^(?:the|a|an|her|his|their|its|my|our|your|this|that|some|old|young)$/i;
const STAIRS_STARTLE = /^\s+(?:as|at|when|back|in\s+(?:fright|alarm|shock|surprise))\b/i;
const stairsPersonWord = (tok: string, prev: string): boolean => {
  const t = tok.replace(/[’']s$/, "");
  if (STAIRS_BY_PERSON.test(t)) return true;
  if (/^\p{Lu}{2,}$/u.test(t)) return true;
  return /^\p{Lu}\p{Ll}+$/u.test(t) && !STAIRS_ARTICLE.test(prev);
};
const stairsSubjectPerson = (clause: string): boolean => {
  const w = clause.split(/[\s,:()—–"“”]+/).filter(Boolean);
  let i = 0;
  while (i < w.length - 1 && STAIRS_ARTICLE.test(w[i])) i++;
  return i < w.length && stairsPersonWord(w[i], i > 0 ? w[i - 1] : "");
};
function stairsSteppedByPerson(said: string): boolean {
  for (const m of said.matchAll(new RegExp(STAIRS_NOT_STEPPED.source, "gi"))) {
    const at = m.index ?? 0;
    if (/^jump/i.test(m[0]) && STAIRS_STARTLE.test(said.slice(at + m[0].length))) continue;
    const sentence = said.slice(0, at).split(/[.;!?]/).pop() || "";
    if (!sentence.trim()) {
      const rest = (said.slice(at + m[0].length).split(/[.;!?]/)[0] || "").split(/[\s,]+/).filter(Boolean);
      if (rest.some((t, k) => stairsPersonWord(t, k > 0 ? rest[k - 1] : "the"))) return true;
      continue;
    }
    const clause = sentence.split(STAIRS_CLAUSE_CUT).pop() || "";
    const w = clause.trim().split(/\s+/).filter(Boolean);
    while (w.length && STAIRS_FILLER.test(w[w.length - 1])) w.pop();
    if (!w.length) { if (stairsSubjectPerson(sentence)) return true; continue; }
    const last = w[w.length - 1];
    if (/^(?:and|then|&)$/i.test(last)) { if (stairsSubjectPerson(clause)) return true; continue; }
    if (stairsPersonWord(last, w.length > 1 ? w[w.length - 2] : "")) return true;
  }
  return false;
}
/** …said to the picture and the clip of a shot whose place or words are a staircase; "" anywhere else, where the story's own
 *  words have somebody crouch or hunch (acted-staging.ts → storyIsLow: the story said so), and where they have somebody sit,
 *  run, rush, fall, tumble, slide or jump (STAIRS_NOT_STEPPED — the overfit audit, §3.7 — said of a PERSON: stairsSteppedByPerson). */
export function stairsNote(...words: ReadonlyArray<string | null | undefined>): string {
  const said = words.map((w) => one(w)).join(" . ");
  return STAIRS.test(said) && !storyIsLow(...words) && !stairsSteppedByPerson(said.replace(STAIRS_THING_MOVES, " ")) ? STAIRS_UPRIGHT : "";
}

/* ═══════════════════ A FILM WRITTEN IN PARTS IS TOLD — AND HELD — AS ONE (2026-12-01, the thirteen-shot nurse film) ═══════════════════
 * "Two night-shift nurses on a quiet hospital ward: the old patient in bed nine never speaks, she only stares at the dark
 * corner of her room. At 2:30 one nurse finds her bed empty, and a note under the pillow" — thirteen shots, VALENTINA and
 * JAMAL, written in three parts. The patient was never shown, only talked about, and the last shot was a SPOKEN line at the
 * nurses' station — "That's her corner, the one she never stopped looking at" — the owner's "back in the lobby" again. Every
 * film of seven shots or more (every one-minute film) is written in parts, and what a film written in one answer is told
 * and held to did not all reach one:
 *   · its PLAN's own rules sent the last scene back where the film began (three scenes in two places, never two in a row in
 *     one place: A, B, A) — planEndsHere says where the film comes back to, planEndsAway holds the plan to it;
 *   · its first scene was never told to show the figure (figureEarlyScene, SOUND_OFF_OPENING), and its last scene was told
 *     an ending in rules but never, in plain words, where the threat lives and what was set up (endsScene, setUpOf);
 *   · a scene was handed the LINES of the scenes before it and nothing they SHOWED — the clock, the note (shotAsSaid);
 *   · every scene was told the whole film's rhythm (horrorRhythmScene) and pointed at a LAST SHOT it was never told of
 *     (FELT_BEFORE_SEEN_PART);
 *   · its figure was handed to every scene as one of "the two" (figureEntryOf);
 *   · and nothing CHECKED an ending, in either kind of film. heldFaults checks the whole script however it was written — R2
 *     the figure seen early (never shot 1), R3 the last shot wordless and showing it, R4 the last two shots where the threat
 *     lives (threatPlacesIn), R5 no "that corner / behind you / down here" said anywhere else — the writer lab's own rules;
 *     the shots that must change go back ONCE (heldAsk), and come in only when they then pass and break nothing else
 *     (takeHeld).
 * Pure (tests/acted-parts-held.test.ts); all of it rides ACTED_GRAMMAR. */

/* ---- what each scene of a long film owns ---- */

const LAST_SHOT_TURN = " And ONE correction to THE LAST SHOT: ";
const LAST_HALF = FIGURE_FAR_AND_DARK.slice(FIGURE_FAR_AND_DARK.indexOf(LAST_SHOT_TURN) + LAST_SHOT_TURN.length);
/** FIGURE_FAR_AND_DARK, HALVED — a film written in one answer is told it whole, word for word as before. Its first half (the
 *  figure seen early, in the first third)… */
export const FIGURE_SEEN_EARLY = FIGURE_FAR_AND_DARK.slice(0, FIGURE_FAR_AND_DARK.indexOf(LAST_SHOT_TURN));
/** …and its second (where the figure stands at the end), said on its own to the scene that ENDS a long film. */
export const FIGURE_AT_LAST = `THE FIGURE IN THE LAST SHOT — ${LAST_HALF.charAt(0).toUpperCase()}${LAST_HALF.slice(1)}`;

/** THE FIRST SCENE OF A LONG FILM OWNS THE EARLY LOOK: it holds the film's first third (a first scene is four to six shots;
 *  the first third of a film of seven shots or more is three or more). `name`: the figure as its "cast" entry names it;
 *  `upTo`: the last of this scene's shots still in the film's first third. */
export function figureEarlyScene(o: { name: string; upTo: number }): string {
  const n = noQuotes(one(o.name)) || "the film's figure";
  const k = Math.max(2, Math.round(Number(o.upTo) || 2));
  // (the overfit audit, 2026-12-06 — §4.3, as FIGURE_FAR_AND_DARK: "a patient back in bed is extremely specific yo")
  return `WHERE THE FIGURE IS SEEN — THIS SCENE OPENS THE FILM, and ${n} is SEEN in it the way the idea has ${n} at the start (as a woman at the end of the pier, staring at the water, or a neighbour at his window, would be): plainly — that is not the scare, it is the fact the film is about; the scare is what CHANGES. Write ${k === 2 ? "shot 2 of this scene" : `ONE of this scene's shots 2 to ${k}`} — never its first shot (the place's picture is drawn from that one) — as the two SEEING ${n} from where they stand: its VISUAL names the two AND ${n} by the "cast" name, far from them (through an open door, across the room or the street), doing what the idea says; a "hold" or a shot with a line, never an "insert" (nobody is in an insert) and never "solo". It is the ONE early look the film gives: no other shot of this scene shows ${n}.`;
}
/* ---- WHO IS SEEN FROM THE START (the writer lab, round 1, 2026-12-01) ----
 * The early look (figureEarlyScene, said to a long film's first scene; heldFaults R2, held on every script) is for "a figure
 * the idea SHOWS from the start" — FIGURE_FAR_AND_DARK and PLAN_FIGURE_SEEN say so — and the code that gave it and held it
 * had no such condition: a radio host's caller ("a listener who describes, exactly, what the host is doing right now") was
 * to be SEEN in shots 2 to 3, and a held rewrite sent them back for it; a late grandmother would have been shown "doing what
 * the idea says". */
const UNSEEN_IN_IDEA = /(?<![\p{L}])(?:call(?:s|ed|ing|er|ers)?|phon(?:e|es|ed|ing)|voices?|heard|hears?|hearing|messages?|texts?|letters?|whisper(?:s|ed|ing)?|unseen|invisible|hidden|never (?:been )?seen)(?![\p{L}])/iu;
const GONE_BEFORE = "(?:late|dead|deceased|departed|drowned|murdered|missing|vanished|lost|buried)";
const DEAD_IN_IDEA = /(?<![\p{L}])(?:died|dies|dead|death|grave|funeral|buried|ghost of|missing|vanished|disappeared)(?![\p{L}])/iu;
/** DOES THE IDEA SHOW ITS FIGURE FROM THE START — so that the film shows it early, the way the idea has it? Yes when the idea
 *  NAMES it (`figure`'s one word, figureHead — the plan and the treatment are told to call it as the idea does) in a clause
 *  that does not have it only HEARD (a call, a voice, a message) or gone (late, dead, missing). No when the idea never names
 *  it (it is the writer's own) — its one look is the last shot's. `entry`: its "cast" line, read when its name is one the
 *  idea does not use ("MRS. HALE, the old patient in bed nine, …" — the idea's "patient" is in it). */
export function figureFromStart(idea: unknown, figure: unknown, entry?: unknown): boolean {
  if (!figureHead(figure) || noFigure(figure)) return false;
  const text = one(idea);
  const clauses = text.split(/[.;:!?,—–]+/).map((c) => c.trim()).filter(Boolean);
  for (const said of [one(figure), ...one(entry).split(/[,;:—–(]/).slice(1)]) {
    const head = figureHead(said);
    if (!head || head.length < 3) continue;
    const named = new RegExp(`(?<![\\p{L}\\p{N}])${escRe(head)}(?:s|es)?(?:['’]s)?(?![\\p{L}\\p{N}])`, "iu");
    // (the FIRST clause that names it is how the idea has it at the start: "…stares at the corner. At 2:30 she is missing")
    const first = clauses.find((c) => named.test(c));
    if (!first) continue;
    const gone = new RegExp(`(?<![\\p{L}])${GONE_BEFORE}\\s+(?:[\\p{L}'’-]+\\s+){0,2}?${escRe(head)}`, "iu");
    return !gone.test(first) && !UNSEEN_IN_IDEA.test(first) && !DEAD_IN_IDEA.test(first);
  }
  return false;
}
/* ---- SOMEBODY THE IDEA HAS ONLY AS DEAD IS NOT THE FIGURE (the writer lab, round 3, 2026-12-01) ----
 * A long film's figure is the plan's cast entry after the two (figureEntryOf) — and the planner of "two sisters clearing out
 * their LATE grandmother's house find a door … wallpapered over" listed THE GRANDMOTHER there. The engine then made her the
 * figure, and the held ending (R3) demanded she be SHOWN in the last shot, "far from the two, small and still": a ghost-grandmother
 * ending the idea never had, against FIGURE_PLAN's "when the idea has nobody … to fear, cast is the two". Somebody the idea names
 * ONLY as dead — "late", "dead", "buried", never as seen, heard, walking or haunting — whom the plan's own LAST scene does not show
 * either, is no figure: the entry goes, and the film ends on what is found. A plan whose ending shows them keeps them (FIGURE_PLAN:
 * "whenever the film's ENDING SHOWS somebody … that one IS the third cast entry"). */
const HAUNTS = /(?<![\p{L}])(?:ghosts?|haunt\w*|spirits?|appear\w*|return\w*|comes? back|came back|walk\w*|seen|sees?|saw|watch\w*|stand\w*|wait\w*|whisper\w*|voices?|calls?|calling|knock\w*|moves?|moved|alive)(?![\p{L}])/iu;
/** Does the idea name this figure ONLY as somebody dead or gone before it begins ("their late grandmother's house")? */
export function deadOnlyInIdea(idea: unknown, figure: unknown): boolean {
  const head = figureHead(figure);
  if (!head || head.length < 3 || noFigure(figure)) return false;
  const named = new RegExp(`(?<![\\p{L}\\p{N}])${escRe(head)}(?:s|es)?(?:['’]s)?(?![\\p{L}\\p{N}])`, "iu");
  const said = one(idea).split(/[.;:!?,—–]+/).map((c) => c.trim()).filter((c) => named.test(c));
  if (!said.length) return false;
  const gone = new RegExp(`(?<![\\p{L}])${GONE_BEFORE}\\s+(?:[\\p{L}'’-]+\\s+){0,2}?${escRe(head)}`, "iu");
  return said.every((c) => (gone.test(c) || DEAD_IN_IDEA.test(c)) && !HAUNTS.test(c));
}
/** A long film's PLAN, its figure held: the cast entry after the two is dropped when the idea has that one only as dead and no
 *  scene of the plan shows them (figureSeenIn). `dropped`: the entry that went ("" — the plan as it came). */
export function planFigureHeld<P extends { cast: string[]; parts: ReadonlyArray<{ where?: string; what?: string }> }>(plan: P, o: { chosen: ReadonlyArray<string | null | undefined>; idea: unknown }): { plan: P; dropped: string } {
  const entry = figureEntryOf(plan.cast, o.chosen, { ending: plan.parts[plan.parts.length - 1]?.what, idea: o.idea });
  if (!entry) return { plan, dropped: "" };
  const name = entryName(entry);
  // (…kept when ANY scene of the plan shows them — the repair pass, 2026-12-01: a middle scene's "in the dark, the grandmother
  //  stands at the far wall, watching her" was handed on after her entry was dropped, with no portrait, while the last scene was
  //  told "THIS FILM HAS NO FIGURE")
  if (!deadOnlyInIdea(o.idea, name) || plan.parts.some((p) => figureSeenIn(p?.what, name))) return { plan, dropped: "" };
  return { plan: { ...plan, cast: plan.cast.filter((e) => one(e) !== entry) }, dropped: entry };
}
/** SOUND_OFF for the scene that OPENS a long film: what the idea gives is seen in IT — it is the film's first third. */
// (…what of it is HERE — the writer lab, round 3: "every fact … in THIS scene" stood beside "IT IS SET IN 'the kitchen' … nobody
//  leaves", while its plan was told the facts are seen "in scene 1 or 2" and the threat's place may first be reached in scene 2.
//  A kitchen scene had to show the basement door standing open, and a station scene the patient staring at her corner, from
//  another room — which is where "that corner" and "that door" get said away from them. What this scene cannot see is the scene
//  the plan takes the two to it.)
// (…and the overfit audit, 2026-12-06 — §4.3, as SOUND_OFF: the owner's "a patient back in bed is extremely specific yo" — the
//  man hiding a dog in place of the patient staring at her corner, and the setup only, never the twist.)
export const SOUND_OFF_OPENING = SOUND_OFF.split("\n").map((l) => (l.includes("EVERY FACT THE IDEA GIVES IS SEEN")
  ? "  · EVERY FACT THE IDEA GIVES IS SEEN, in a shot of its own, AS SOON AS THE FILM IS WHERE IT IS — and this scene opens the film: what the idea gives that is HERE (in this scene's place, or in plain view from it: through an open door, across the room) is SEEN in this scene — who it is about, where, and what is wrong, the way the idea has it (a man hiding a dog from his landlord: a shot SHOWS him with the dog, hushing it; a door they locked that now stands open: a shot SHOWS it standing open) — the idea's SETUP, never its turn, its twist or its ending. What the idea puts in a place this scene cannot see is seen in the scene the plan takes the two there — never shown from here, and never pointed at from here as if it were in view. Somebody the idea has only HEARD, or dead, is not shown for it: what is seen is what they leave (the blinking phone line, the empty chair). A fact that is only talked about was never in the film."
  : l)).join("\n");
/** FELT_BEFORE_SEEN for a scene that does NOT end the film: the one clear look is the last scene's (this one is told of no
 *  LAST SHOT to point at). */
export const FELT_BEFORE_SEEN_PART = FELT_BEFORE_SEEN.replace("its last shot (THE LAST SHOT)", "the film's last shot, in its LAST scene — never in this one");
/** …and for the scene that OPENS a long film (the writer lab, round 2): it may be the scene that gives the EARLY look
 *  (figureEarlyScene — "the old patient in bed nine is SEEN in it … Write ONE of this scene's shots 2 to 5 as the two SEEING
 *  her"), and "never in this one" told it the opposite in the same brief. The one clear look is still the last scene's; the
 *  early look is not that look — it is the fact the film is about, once, far off. */
export const FELT_BEFORE_SEEN_OPENING = FELT_BEFORE_SEEN
  .replace("its last shot (THE LAST SHOT)", "the film's last shot, in its LAST scene — not in this one")
  .replace("When the IDEA has its people see it earlier (WHEN THEY SEE IT, WE SEE IT), that is ONE glimpse — far off, small, half in the dark — in ONE shot;", "When the idea SHOWS its figure from the start, or has its people see it earlier (WHEN THEY SEE IT, WE SEE IT), that is NOT that look: it is ONE early look — far off and small — in ONE shot of this scene (WHERE THE FIGURE IS SEEN, below, when this film has one);");
/* ---- THE ENDING OF A FILM WITH NO FIGURE (the writer lab, round 1, 2026-12-01) ----
 * The scene that ends a long film whose plan cast nobody to fear was told, in one brief: "THIS FILM HAS NO FIGURE … the shot
 * before it is an insert" (endsScene), "the last words of the film are the line of the shot BEFORE it" and "a tall shape
 * standing in the dark with only its face in the light" (THE LAST SHOT), "ONE clear look at the thing … its last shot"
 * (FELT_BEFORE_SEEN) and "THE FIGURE IN THE LAST SHOT" (FIGURE_AT_LAST). A figure invented at the end breaks "never invent
 * a creature". Such a scene is told its ending ONE way: the last line in the shot before the last, the last shot the thing
 * FOUND, with the two — and nobody. */
const NONE_TURN = ": the thing is found where the two already are";
/** THE LAST SHOT, for that scene: its first half as written (no line, the same place), then what it shows — what was found. */
// (the overfit audit, 2026-12-06 — §4.3, the owner: "a patient back in bed is extremely specific yo": "the empty bed" was the
//  nurse film's ending; now a thing moved and a mark, as FELT_BEFORE_SEEN.)
export const NONE_AT_THE_END = SEEN_AT_THE_END.includes(NONE_TURN)
  ? `${SEEN_AT_THE_END.slice(0, SEEN_AT_THE_END.indexOf(NONE_TURN))}. THIS FILM HAS NO FIGURE: what the last shot shows is what the two have FOUND or SEEN — the open door on the dark, something moved from where it was left, a mark that was not there before — IN the picture with the two of them, who are stopped dead by it, still and afraid; neither of them smiles. Nobody and nothing else is in it: no shape in the dark, no face, no creature, no ghost, no stranger.`
  : "";
/* ---- THE LAST SHOT, AS THE FIGURE IN THE LAST SHOT HAS IT (the writer lab, round 2) ----
 * One brief said where the ending's figure stands three ways: THE LAST SHOT (acted-staging.ts → SEEN_AT_THE_END) "right behind
 * one of them in the dark", "a tall shape … with only its face in the light", and "When it is not one of the two, it has no
 * "cast" entry"; THE FIGURE IN THE LAST SHOT, later, "never in the light, never beside, between or right behind them"; and
 * WHOSE FIGURE IT IS / the plan / each scene's cast, that it HAS a "cast" entry. "A tall shape" is no frail old woman, and no
 * mannequin; the live radio film ended on "a tall flat shadow … pressed to the glass, faceless", no cast entry, no figure — nobody
 * can say who it is. With the grammar's beats a horror film's THE LAST SHOT says it ONE way: far, in the dark, its own shape,
 * called by its "cast" name when it has one. (SEEN_AT_THE_END itself is untouched: a drawn film and ACTED_GRAMMAR=off keep it.) */
const FAR_TURNS: ReadonlyArray<[string, string]> = [
  [", or right behind one of them in the dark — never in another room;", ", or far from the two in the DARK part of the place — never in another room;"],
  ["and a tall shape in the gap with only its face in the light;", "and it in the gap — the shape its own look gives it — its face only just caught at the edge of the light;"],
  ["anywhere else, a tall shape standing in the dark with only its face in the light — never a hand, an arm or a body reaching out into the light — never at the edge of the picture.",
    "anywhere else, it stands FAR from the two in the DARK part of the place (the unlit corner, the far end of the corridor, beyond the doorway), small in the frame and still, in the shape its own look gives it (a small old woman is small; a mannequin is a mannequin — never a tall shape it is not) — never in the light, never beside, between or right behind them, never a hand, an arm or a body reaching out — never at the edge of the picture."],
  ["When it is not one of the two, it has no \"cast\" entry: say what it is, and the one or two things that are wrong with it, in that VISUAL (which may run to 40 words).",
    "When it is not one of the two, say what it is, and the one or two things that are wrong with it, in that VISUAL (which may run to 40 words) — and when it has a \"cast\" entry, call it by that entry's name."],
];
export const SEEN_AT_THE_END_FAR = FAR_TURNS.reduce((s, [a, b]) => s.replace(a, b), SEEN_AT_THE_END);

/** THE THREAT IS FELT — and, in that film, never seen. */
// (the overfit audit, 2026-12-06 — §4.3: the same list as FELT_BEFORE_SEEN, nurse film's bed and clock swapped out)
export const FELT_NONE = `THE THREAT IS FELT, NEVER SEEN — this film has NO figure: no shot shows anybody or anything to fear. Everything in it is what the trouble leaves behind and what it does to the two: a sound from out of sight, a stare held too long, something moved from where it was left, a door that was shut and now is not, a light that has gone out, a mark that was not there before — and its last shot is the thing that matters most of these, FOUND (THE LAST SHOT). ${FELT_BEFORE_SEEN.slice(FELT_BEFORE_SEEN.indexOf("A weapon, if the story has one"))}`;
/** TRUE_TO_THE_IDEA without its last sentence (where the thing stands at the end — there is none). */
export const TRUE_TO_THE_IDEA_NONE = TRUE_TO_THE_IDEA.replace(/ And at the end the thing is never simply standing[\s\S]*$/, "");
/** THE RHYTHM OF ONE SCENE of a long horror film, in the place of HORROR_RHYTHM (whose counts are a whole film's). */
export function horrorRhythmScene(o: { opens: boolean; ends: boolean; shots: number }): string {
  const n = Math.max(1, Math.round(Number(o.shots) || 0));
  return "THE RHYTHM OF THIS SCENE — the film is cut like a real horror short, not like a conversation, and this scene is one stretch of it. " +
    (o.opens ? "It OPENS the film on a \"hold\": the place, the two in it, nobody speaking, one slow thing done. " : "It does NOT open on a hold (the film opened on one): it cuts straight in, the two already there. ") +
    "About ONE SHOT IN THREE has no line — a hold, a silent close-up, an insert — and after two or three lines, cut to something silent. " +
    (n >= 4 ? "It has ONE \"insert\" at least. " : "") +
    // (the overfit audit, 2026-12-06 — §4.3, as HORROR_RHYTHM: the nurse film's clock and empty bed swapped for a door and a chair)
    "THE MOTIF: the film's one returning thing (a door, a chair, a note) is shown in the SAME \"thing\" words every time, CHANGED each time it comes back (a door that stood ajar is shut; the chair now faces the room) — when a scene before this one showed it (WHAT HAS BEEN SAID AND SHOWN, above), show it in ITS words. " +
    "One \"move\" in the whole film at most. Most shots have a line, and BOTH of the two speak in this scene — unless it is the scene one of them is alone in." +
    (o.ends ? " Its LAST shot is the film's: THE LAST SHOT, below." : "");
}

/** The name a "cast" entry starts with ("the old patient in bed nine, a frail woman…" → "the old patient in bed nine"). */
export const entryName = (e: unknown): string => (one(e).split(/[,:—–(]/)[0] || "").trim();
const ANIMAL_WORD = "dog|pupp(?:y|ies)|cat|kitten|hound|retriever|terrier|labrador|spaniel|collie|beagle|bird|parrot|horse|pony|goat|rabbit|animal|pet";
const ANIMAL_NAME = new RegExp(`(?<![\\p{L}])(?:${ANIMAL_WORD})s?(?![\\p{L}])`, "iu");
const ANIMAL_LOOK = new RegExp(`^[\\s,:—–(-]*(?:(?:an?|the|their|his|her)\\s+)?(?:[\\p{L}'’-]+\\s+){0,3}?(?:${ANIMAL_WORD})s?(?![\\p{L}])`, "iu");
/** Is this "cast" entry an ANIMAL (by its name, or the look after it: "Biscuit, a nervous golden retriever")? */
export const animalEntry = (e: unknown): boolean => { const x = one(e); const n = entryName(x); return !!n && (ANIMAL_NAME.test(n) || ANIMAL_LOOK.test(x.slice(n.length))); };
/** What an animal does in the idea that makes it a WITNESS to the trouble, not the trouble ("the dog will not go near it"). */
const ANIMAL_REACTS = /^\s*(?:[\p{L}'’-]+\s+){0,2}?(?:will not|won['’]?t|refuses?|refused|barks?|barking|barked|growls?|growling|growled|whines?|whining|whined|whimpers?|whimpering|whimpered|hiss(?:es|ing|ed)?|hides?|hiding|hid|cowers?|cowering|cowered|(?:is|was|gets?) (?:afraid|scared|terrified|spooked|nervous)|backs? away|backed away|runs? off|ran off|bolts?|bolted|flees|fled|bristles?|bristling)(?![\p{L}])/iu;
/** THE IDEA'S OWN ANIMAL WHEN IT IS WHAT THE TWO FEAR — "the same huge black dog watching them from the treeline", "a black cat
 *  that sits on the porch every night" — in the idea's words; "" when the idea has no animal, or has it only REACTING to the
 *  trouble (the dog that will not go near the basement door is a witness). */
export function ideaAnimalFeared(idea: unknown): string {
  for (const clause of one(idea).split(/[.;:!?,—–]+/)) {
    const m = ANIMAL_NP.exec(clause);
    if (!m || ANIMAL_GONE.test(clause) || /\bhot\s+dogs?\b/i.test(m[0])) continue;
    return ANIMAL_REACTS.test(clause.slice(m.index + m[0].length)) ? "" : noQuotes(m[0]).replace(/\s+/g, " ").trim();
  }
  return "";
}
/** THE FIGURE'S ENTRY in a cast as a plan or a script returned it — the rule the treatment's own figure is read by: the first
 *  entry after the two (two people chosen, or fewer), else the first that is none of the people chosen — and never an ANIMAL
 *  (the dog that will not go near the basement door is a witness, not what they fear)… "" when there is none. */
// (…unless the idea FEARS that animal and the film's ENDING SHOWS it — FIGURE_PLAN: "whenever the film's ENDING SHOWS somebody or
//  something besides the two, that one IS the third cast entry". The repair pass, 2026-12-01: "Two hikers keep seeing the same huge
//  black dog watching them from the treeline…" had its plan cast the dog third, as told — and every scene was then told "NO
//  FIGURE … no creature", while the held ending read the dog off the script and demanded it in the last shot. `ending`: the plan's
//  last scene's "what", or the script's last VISUAL; `idea`: the maker's idea. Without them: never an animal, as before.)
export function figureEntryOf(cast: ReadonlyArray<unknown> | null | undefined, chosen: ReadonlyArray<string | null | undefined>, o?: { ending?: unknown; idea?: unknown }): string {
  const first = (n: string): string => n.trim().toLowerCase().split(/\s+/)[0] || "";
  const keys = chosen.map((c) => first(one(c))).filter(Boolean);
  const list = (Array.isArray(cast) ? cast : []).map((e) => one(e)).filter(Boolean);
  const after = list.filter((e, k) => (keys.length > 2 || k >= 2) && !keys.includes(first(entryName(e))));
  const feared = !!o && !!ideaAnimalFeared(o.idea);
  return after.find((e) => !animalEntry(e)) || (feared ? after.find((e) => animalEntry(e) && figureSeenIn(o?.ending, entryName(e))) : "") || "";
}

/* ---- WHERE THE THREAT LIVES ---- */

// ("suite": a hotel's locked suite is the threat's own place — the repair pass, 2026-12-01: with no word for it, "Two night clerks at
//  an old hotel … calling the front desk from a suite that has been locked for years" was read by its setting, the hotel LOBBY)
const THREAT_ROOMS = ["basement", "cellar", "attic", "loft", "closet", "wardrobe", "cupboard", "nursery", "bathroom", "bedroom", "kitchen", "pantry", "laundry", "storeroom", "garage", "barn", "shed", "boathouse", "greenhouse", "chapel", "church", "morgue", "elevator", "lift", "stairwell", "crawlspace", "tunnel", "bunker", "cave", "mine", "well", "lake", "pond", "river", "woods", "forest", "field", "yard", "garden", "porch", "cemetery", "graveyard", "pool", "pier", "dock", "beach", "lighthouse", "cabin", "tent", "car", "van", "bus", "train", "office", "classroom", "library", "mirror", "suite"];
const THREAT_SPOTS = ["room", "corner", "door", "doorway", "bed", "window", "wall", "hallway", "hall", "corridor", "stairs", "staircase", "landing", "ward", "floor", "ceiling"];
/** (one word for one place: a plan's "cellar" is the idea's "basement") */
const SAME_ROOM_WORD: Record<string, string[]> = { basement: ["cellar"], cellar: ["basement"], attic: ["loft"], loft: ["attic"], woods: ["forest"], forest: ["woods"], lift: ["elevator"], elevator: ["lift"], graveyard: ["cemetery"], cemetery: ["graveyard"], closet: ["wardrobe", "cupboard"], wardrobe: ["closet"], cupboard: ["closet"] };
const NUMBER_WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"];
const escRe = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const wordIn = (text: string, w: string): boolean => new RegExp(`(?<![\\p{L}\\p{N}])${escRe(w)}(?:s|es)?(?![\\p{L}\\p{N}])`, "iu").test(text);
/** WHAT THE IDEA'S TROUBLE NAMES AS ITS PLACE — read off what the idea says AFTER its setup (the words before its first colon:
 *  "on a quiet hospital ward" is where the two are, not where the threat is): `rooms` a place of its own (the basement, the
 *  lake), `ids` a numbered one ("bed nine" → nine, 9), `spots` a part of one said as somebody's or the one ("her room", "the
 *  dark corner"), and `said` the idea's own words for them. */
export function threatWordsOf(idea: unknown): { rooms: string[]; ids: string[]; spots: string[]; said: string[] } {
  const text = one(idea);
  const colon = text.indexOf(":");
  const setup = colon > 0 ? text.slice(0, colon) : "";
  const rest = colon > 0 ? text.slice(colon + 1) : text;
  const rooms: string[] = [], ids: string[] = [], spots: string[] = [], said: string[] = [];
  const tied = (w: string): RegExpExecArray | null => new RegExp(`(?<![\\p{L}])(?:the|a|an|her|his|their|its|my|our|this|that)\\s+(?:[\\p{L}'’-]+\\s+){0,2}?${escRe(w)}s?(?![\\p{L}])`, "iu").exec(rest);
  for (const [list, into] of [[THREAT_ROOMS, rooms], [THREAT_SPOTS, spots]] as const) {
    for (const w of list) {
      const m = tied(w);
      if (!m || wordIn(setup, w)) continue;
      into.push(w);
      if (list === THREAT_ROOMS) said.push(m[0].trim());
    }
  }
  for (const m of rest.matchAll(/\b(bed|room|ward|floor|cabin|apartment|flat|unit|cell|stall|locker|door|car|carriage|seat|row|suite)\s+(?:number\s+|no\.?\s*)?(\d{1,3}|[a-z]+)\b/gi)) {
    const id = m[2].toLowerCase();
    const k = NUMBER_WORDS.indexOf(id);
    if (/^\d+$/.test(id)) ids.push(id, ...(NUMBER_WORDS[Number(id)] ? [NUMBER_WORDS[Number(id)]] : []));
    else if (k >= 0) ids.push(id, String(k));
    else continue;
    said.push(m[0].trim());
  }
  return { rooms, ids: Array.from(new Set(ids)), spots, said: Array.from(new Set(said)) };
}
/** WHICH OF A FILM'S PLACES (its WHEREs, or a plan's places) THE THREAT LIVES IN — read off each label's head (its words before
 *  the first comma: "the nurses' station, the corridor to room nine beyond" is the nurses' station). A label naming the
 *  idea's own place (the basement) or its number (room NINE) is one; failing any, the labels naming most of the idea's
 *  spots (her ROOM, the CORNER). Several may be: the hallway by the basement door and the basement both are. [] when none. */
export function threatPlacesIn(labels: ReadonlyArray<string | null | undefined>, idea: unknown): string[] {
  const w = threatWordsOf(idea);
  const distinct: string[] = [];
  for (const l of labels) { const x = one(l); if (x && !distinct.some((d) => d.toLowerCase() === x.toLowerCase())) distinct.push(x); }
  const head = (l: string): string => (l.split(/[,;]|\s[—–-]\s/)[0] || "").trim();
  const roomWords = w.rooms.flatMap((r) => [r, ...(SAME_ROOM_WORD[r] || [])]);
  // (A ROOM OR A NUMBER IS MATCHED ON THE LABEL'S OWN PLACE — the repair pass, 2026-12-01: "the nurses' station opposite room
  //  nine" named room nine, so a plan that ended back at the station — the reported fault — was read as ending where the threat
  //  lives, and was never held; "the corridor outside room nine" is not her room either. What the label says it is NEAR goes —
  //  except the threat room's own way in: "the upstairs hallway by the basement door" IS at the door the idea's threat is.)
  const own = (l: string): string => {
    const h = head(l);
    const m = /\s+(?:opposite|outside|beside|across from|next to|near|facing|by|behind)\s([\s\S]*)$/i.exec(h);
    if (!m) return h;
    return roomWords.some((x) => wordIn(m[1], x)) && /(?<![\p{L}])(?:door|doorway|stairs?|steps|staircase|stairway|hatch|trapdoor|entrance)(?![\p{L}])/iu.test(m[1]) ? h : h.slice(0, m.index);
  };
  const strongWords = [...roomWords, ...w.ids];
  const strong = distinct.filter((l) => strongWords.some((x) => wordIn(own(l), x)));
  if (strong.length) return strong;
  const count = (l: string): number => w.spots.filter((x) => wordIn(head(l), x)).length;
  const best = Math.max(0, ...distinct.map(count));
  if (best) return distinct.filter((l) => count(l) === best);
  // (…and failing those, THE PLACE THE IDEA IS SET IN, by its own word — the writer lab, round 2: "a late-night radio host keeps
  //  getting calls…" and "an empty shopping mall" name no room, number or spot, so their films' last scenes were told no "THE
  //  THREAT LIVES HERE" and R4 was not held: the studio, the mall's concourse)
  // (…read off the idea's TROUBLE, never its setup, and only for an idea whose trouble names no room or number of its own — the
  //  repair pass, 2026-12-01: "Two night clerks at an old hotel: a guest keeps calling the front desk from a suite that has been
  //  locked for years" had its HOTEL read as the threat's place, so a plan that ended in the locked suite was moved to the hotel
  //  LOBBY in code, and R4 sent a good ending there: the owner's "back in the lobby", made by the check. threatWordsOf leaves the
  //  setup out the same way.)
  if (w.rooms.length || w.ids.length) return [];
  const text = one(idea);
  const colon = text.indexOf(":");
  const setup = colon > 0 ? text.slice(0, colon) : "";
  const rest = colon > 0 ? text.slice(colon + 1) : text;
  const set = Object.keys(SETTING_WORDS).filter((k) => wordIn(rest, k) && !wordIn(setup, k)).flatMap((k) => SETTING_WORDS[k]);
  return set.length ? distinct.filter((l) => set.some((x) => wordIn(head(l), x))) : [];
}
/** A place an idea may be SET in that no room of THREAT_ROOMS is — and the words its places are labelled by. */
const SETTING_WORDS: Record<string, string[]> = {
  radio: ["radio", "studio", "booth", "on air"], studio: ["studio", "booth"], mall: ["mall", "concourse", "atrium", "food court"],
  store: ["store", "shop", "aisle"], supermarket: ["supermarket", "aisle", "store"], warehouse: ["warehouse"], hotel: ["hotel", "lobby"], motel: ["motel"],
  museum: ["museum", "gallery", "exhibit"], factory: ["factory"], school: ["school", "classroom"], theatre: ["theatre", "theater", "stage", "auditorium"],
  theater: ["theater", "theatre", "stage", "auditorium"], cinema: ["cinema", "auditorium"], gym: ["gym"], ship: ["ship", "deck"], subway: ["subway", "platform"],
};
const samePlace = (a: unknown, b: unknown): boolean => !!one(a) && one(a).toLowerCase() === one(b).toLowerCase();
/** A place's label as the WRITER is shown it — to be copied letter for letter, so only a double quote goes (the apostrophe
 *  of "the nurses' station" stays: these words reach no picture or clip). */
const dq = (s: unknown): string => one(s).replace(/["“”]/g, "'");

/* ---- THE PLAN ENDS WHERE THE THREAT LIVES ---- */

/** THE PLAN'S OWN RULES, said so that its LAST scene can be where the threat lives. As planBrief words them a film of three
 *  scenes in two places "comes BACK to a place it has been" and is "never in the same place two scenes in a row" — so its
 *  last scene could only be where it began: the nurses' station, again. Said on the finished plan brief (film-length.ts →
 *  planBrief stays word for word) of an acted film with the grammar's beats: a scene is so many SHOTS, not "spoken lines" (it
 *  has silent beats, and a horror film's last shot has no line) — and, a horror film's (`threat`, the default), where it ends.
 *  `scenes`/`places`: the plan's counts. */
export function planEndsHere(written: string, o: { scenes: number; places: number; threat?: boolean; /** the plan is told ONE SCENE MAY HAVE ONE OF THE TWO ALONE (SOLO_PLAN): its "two scenes in a row are never in the same place" says the one exception (the writer lab, round 3) */ solo?: boolean } | null | undefined): string {
  if (!o) return written;
  if (o.solo) return soloMayShare(planEndsHere(written, { ...o, solo: false }));
  const back = "The film comes BACK to a place it has been at least once (people go home; they return to where it happened) — and two scenes in a row are never in the same place.";
  const own = "Each scene is in a place of its own.";
  const aba = o.scenes === 3 && o.places === 2;
  // (…and ONE PLACE IS ENOUGH for an idea that happens in one — the writer lab, round 2: a radio host's calls happen in one studio,
  //  and "Each scene is in a place of its own" sent half of a 46-second film to a break room; the live film relabelled the same
  //  studio "now lit only by the blinking console lights" to make it a second place, and its light jumped mid-call)
  const shots = written
    .replace(/(\d+(?: or \d+)?) spoken lines long\./, (_m, k: string) => `${k} shots long — most of them a spoken line, some silent.`)
    .replace(PLACES_IDEAS_OWN, () => `${PLACES_IDEAS_OWN} ${ONE_PLACE_ENOUGH}`);
  if (o.threat === false) return shots;
  // (three scenes in two places: the threat's place holds two of them — scenes 1 and 3 when the idea has the two there from the
  //  start, scenes 2 and 3 when they only come to it. "Scenes 1 and 3" alone, as it was, made a house whose basement door
  //  stands open either open IN the basement — before its own event — or never go down: the writer lab, round 1)
  return shots
    .replace(back, () => `The film comes BACK to a place it has been — and the place it comes back to at the END is WHERE THE IDEA'S THREAT LIVES (the room, the corner, the door the idea names): the LAST scene is set there.${aba ? " With three scenes in two places that place holds TWO of them: scenes 1 and 3 when the idea has the two there from the start (the film opens where the threat lives, goes away from it in scene 2, and comes back to it); scenes 2 and 3 when the idea has them COME to it (they reach it in scene 2 and are still there at the end — the one time two scenes in a row share a place). Otherwise" : ""} ${aba ? "two" : "Two"} scenes in a row are never in the same place.`)
    .replace(own, () => "Each scene is in a place of its own — and the LAST scene's place is WHERE THE IDEA'S THREAT LIVES (the room, the corner, the door the idea names).")
    // (12-17: the plan now follows the idea's own path — its threat's place still ends it)
    .replace("Follow the IDEA's own path through its places:", () => "The LAST scene is set WHERE THE IDEA'S THREAT LIVES (the room, the corner, the door the idea names). Follow the IDEA's own path through its places:");
}
/** "Two scenes in a row are never in the same place" — with the one exception SOLO_PLAN makes. */
export const SOLO_MAY_SHARE = " — but for the scene one of them is ALONE in, which may share its place with the scene right after it (ONE SCENE MAY HAVE ONE OF THE TWO ALONE, below).";
const soloMayShare = (s: string): string => s.replace(/([Tt]wo scenes in a row are never in the same place)\./, (_m, said: string) => `${said}${SOLO_MAY_SHARE}`);
/** The words of planBrief's "places" that ONE_PLACE_ENOUGH is said after (film-length.ts, word for word). */
const PLACES_IDEAS_OWN = "never somewhere the idea does not go.";
export const ONE_PLACE_ENOUGH = "ONE PLACE IS ENOUGH: when the WHOLE idea happens in one place (a radio studio, one car, a stuck lift), \"places\" has that ONE place and EVERY scene's \"where\" is it, letter for letter — never the same place again under another label, never a room the idea does not go to. The number of places above, and what is said below about going from place to place, are for an idea that moves.";
/** …said to a horror film's plan with the grammar's beats: the figure the idea shows from the start is seen in scene 1. */
// (the overfit audit, 2026-12-06 — §4.3, as FIGURE_FAR_AND_DARK: "a patient back in bed is extremely specific yo")
export const PLAN_FIGURE_SEEN = "THE FIGURE IS SEEN IN SCENE 1 — when the idea shows its figure from the start (a woman at the end of the pier, staring at the water; a neighbour at his window), and not only as a voice or as somebody dead, scene 1's \"what\" says the two SEE it there — by its \"cast\" name, from far off, after the scene's first moment — doing what the idea says: it is the fact the film is about, not the scare. And the LAST scene's \"what\" says where it is seen at the end.";
/** DOES THE PLAN END AWAY FROM THE THREAT? null when it ends where the threat lives, or when nothing says where that is.
 *  `threat`: the place of the plan's own it should end in (the one the film was in last before its ending, where it set it
 *  up); "" when no place of the plan is that place but the idea names one (`words`, the idea's own). */
export function planEndsAway(plan: { parts?: ReadonlyArray<{ where?: string | null } | null> | null } | null | undefined, idea: unknown): { last: string; threat: string; words: string[] } | null {
  const wheres = (plan?.parts || []).map((p) => one(p?.where));
  if (wheres.length < 2 || !wheres[wheres.length - 1]) return null;
  const last = wheres[wheres.length - 1];
  const threat = threatPlacesIn(wheres, idea);
  if (threat.some((t) => samePlace(t, last))) return null;
  if (threat.length) return { last, threat: [...wheres.slice(0, -1)].reverse().find((x) => threat.some((t) => samePlace(t, x))) || threat[0], words: [] };
  const w = threatWordsOf(idea);
  return w.rooms.length || w.ids.length ? { last, threat: "", words: w.said.slice(0, 3) } : null;
}
/** …the one line the plan is asked again with. */
export function planEndsAsk(away: { last: string; threat: string; words: ReadonlyArray<string> }, o: { scenes: number; places: number }): string {
  const aba = o.scenes === 3 && o.places === 2;
  return away.threat
    ? `\nIMPORTANT — your last plan ended in "${dq(away.last)}", but the idea's threat lives in "${dq(away.threat)}". Write the plan again: the LAST scene's "where" is "${dq(away.threat)}", copied letter for letter${aba ? " — and so is scene 1's or scene 2's (three scenes, two places)" : ""} — with BOTH of the two there, and the film's last picture there.`
    : `\nIMPORTANT — no scene of your last plan is set where the idea's threat lives (${away.words.map((x) => dq(x)).join("; ")}). Write the plan again: one of "places" IS that place, in the idea's own words, and the LAST scene is set there, with BOTH of the two.`;
}
/** …and when the plan still ends away: its last scene is set where the threat lives, in code (two scenes in a row in one place
 *  is a film that stays there; a film that ends in the wrong room is the fault itself). Its "what" was written for the place it
 *  had — "Back at the station they realise what she was staring at" handed to a scene set in room nine is the "back in the
 *  lobby" fault written into the brief (the writer lab, round 1) — so it is said first, in the line itself, that all of it
 *  happens HERE: the scene's writer is told "write it as its line of the plan says". */
export function endsMoved<P extends { places: string[]; parts: Array<{ where: string; what: string }> }>(plan: P, threat: string): P {
  const k = plan.parts.length;
  const place = plan.places.find((p) => samePlace(p, threat)) || one(threat);
  const was = one(plan.parts[k - 1]?.where);
  // (…and the line's own words that set it in the place it had — "Back at the station they realise…" — are said HERE: told "ALL
  //  of it happens HERE" and then "Back at the station", the scene was in room nine and at the station at once — the writer lab,
  //  round 2: placeSaidHere)
  const what = (p: { what: string }): string => (was && !samePlace(was, place) ? `NOT in "${dq(was)}" — ALL of it happens HERE, where the threat lives, with BOTH of the two here from the scene's first shot; whatever the rest of this line sets anywhere else happens here instead: ${placeSaidHere(p.what, was, place)}` : p.what);
  return { ...plan, places: plan.places.some((p) => samePlace(p, place)) ? plan.places : [...plan.places, place], parts: plan.parts.map((p, i) => (i === k - 1 ? { ...p, where: place, what: what(p) } : p)) };
}

/** THE WORD A PLACE IS CALLED BY IN A SENTENCE — the last noun of its label's head, before any "on / in / at …" ("the nurses'
 *  station on a dim hospital ward at night" → station; "the kitchen of a big old house" → kitchen). "" for none. */
const LABEL_FILLER = new Set(["the", "a", "an", "dim", "dark", "old", "big", "small", "quiet", "empty", "cramped", "little", "night", "late", "same"]);
export function placeWord(label: unknown): string {
  const head = (one(label).split(/[,;]|\s[—–-]\s/)[0] || "").replace(/\s+(?:on|in|at|of|by|near|with|under|beside|behind|inside|outside|off|from|beyond|above|below|where)\s[\s\S]*$/i, "");
  const words = head.split(/\s+/).map((w) => w.replace(/[^\p{L}]/gu, "").toLowerCase()).filter((w) => w.length >= 3 && !LABEL_FILLER.has(w));
  return words[words.length - 1] || "";
}
/** A PLAN'S LINE, MOVED: what set it in the place it had ("Back at the station they realise…", "they run to the kitchen") is said
 *  HERE ("Here they realise…"). A line that does not say that place comes back as it came. */
// (…and `now`, the place it is moved TO — the writer lab, round 3: "they … look toward room nine" was handed, as it was, to a scene
//  set IN room nine; a line written from the station looks at room nine from outside it. Said from inside: "around them, here".)
export function placeSaidHere(what: unknown, was: unknown, now?: unknown): string {
  const w = one(what), word = placeWord(was);
  if (!w || !word) return w;
  const at = new RegExp(`(?<![\\p{L}])(?:back\\s+)?(?:at|in|inside|into|to)\\s+(?:the|a|an|her|his|their)\\s+(?:[\\p{L}'’-]+\\s+){0,3}?${escRe(word)}(?:s|es)?(?![\\p{L}])`, "giu");
  let out = w.replace(at, "here");
  const there = placeWord(now);
  if (there && there !== word) {
    const toward = new RegExp(`(?<![\\p{L}])(?:toward|towards|over at|across at)\\s+(?:(?:the|a|an|her|his|their)\\s+)?(?:[\\p{L}'’-]+\\s+){0,3}?${escRe(there)}(?:s|es)?(?![\\p{L}'’])`, "giu");
    const into = new RegExp(`(?<![\\p{L}])(?:back\\s+)?(?:at|in|inside|into|to|through)\\s+(?:(?:the|a|an|her|his|their)\\s+)?(?:[\\p{L}'’-]+\\s+){0,3}?${escRe(there)}(?:s|es)?(?![\\p{L}'’])`, "giu");
    out = out.replace(toward, "around them, here").replace(into, "here");
  }
  return out.replace(/(^|[.!?]\s+)here\b/g, (_m, gap: string) => `${gap}Here`);
}

/* ---- WHAT THE SCENES BEFORE SHOWED ---- */

/** THE FIGURE IN VIEW in a VISUAL: named, in a clause that does not say it is gone, its bed empty, where it lay, a photo of it
 *  or a thing of hers ("the old patient's bed"). Clauses, not sentences: "In the dark corner of room nine, beyond the empty
 *  bed, the old patient stands" shows her. */
export function figureSeenIn(visual: unknown, figure: unknown): boolean {
  const head = figureHead(figure);
  if (!head || noFigure(figure)) return false;
  const esc = escRe(head);
  const named = new RegExp(`(?<![\\p{L}\\p{N}])${esc}(?:['’]s|s)?(?![\\p{L}\\p{N}])`, "iu");
  // (…a thing of hers with a word or two before it is hers too: "the old patient's EMPTY bed")
  const hers = new RegExp(`(?<![\\p{L}\\p{N}])${esc}['’]s\\s+(?:[\\p{L}'’-]+\\s+){0,2}?(?:bed|room|door|chair|chart|name|file|pillow|window|house|note|things|corner|belongings|slippers|photo|bag|blanket|sheets|wristband|tray|cup|locker|curtain|side|place)(?![\\p{L}\\p{N}])`, "giu");
  // WHAT SAYS SHE IS NOT THERE, whatever else the clause says: a photo of her, talk of her, a search for her, where SHE lay.
  // (…the "where" one only when it is about HER — the repair pass, 2026-12-01: "the old patient stands in the far dark corner where
  //  her bed used to be" was read as her gone, and a good last shot went back for a rewrite)
  const away = new RegExp(`\\b(?:no sign|not there|last seen|photo(?:graph)?s? of|pictures? of|talk(?:s|ing)? about|remember(?:s|ing)?|imagin(?:e|es|ing))\\b|\\bwhere\\b[^,.;]{0,40}${esc}[^,.;]{0,30}\\b(?:was|lay|lies|sat|stood|had been|used to)\\b|\\b(?:search\\w*|look\\w*|hunt\\w*|call\\w*|ask\\w*)\\s+(?:[\\p{L}'’-]+\\s+){0,3}?(?:for|about)\\s+(?:[\\p{L}'’-]+\\s+){0,3}?${esc}`, "iu");
  // WHAT SAYS SHE IS GONE — unless the same clause has HER there, doing something (standing, sitting, staring): "the old patient
  // stands in the dark corner of the EMPTY room" and "the MISSING patient stands with her back to them" show her; "the empty bed of
  // the missing patient" does not. (An idea about an empty bed and a missing patient is written in these very words: each of those
  // endings was read as not showing her, and R3 sent a correct last shot back — the repair pass, 2026-12-01.)
  const gone = /\b(?:empty|gone|missing|vanished|nowhere|absent|no longer|vacant)\b/i;
  const there = new RegExp(`(?<![\\p{L}\\p{N}])${esc}(?:['’]s)?\\s+(?:(?!(?:no|not|never|longer)\\b)[\\p{L}'’-]+\\s+){0,3}?(?:stands?|standing|sits?|sitting|lies|lying|crouch(?:es|ing)?|waits?|waiting|watch(?:es|ing)?|stares?|staring|turns?|turning|tilts?|tilting|faces?|facing|looms?|hovers?|leans?|leaning|peers?|peering|appears?|is there)(?![\\p{L}])`, "iu");
  // (ROUND 5 — a role's word as a thing's: "the heavy GUEST LEDGER", "the patient monitor", "the caller line" are none of them the
  //  figure. The hotel replay: its plan cast THE GUEST, and "Jamal drags the heavy guest ledger" was read as the guest SEEN in shot 3.
  //  ACTED_SCRIPT_TRUTH=off: as before)
  //  (…round 5's repair: one list with the renderer's — acted-staging.ts → ROLE_AS_THING_WORDS — and "call" only as a call BUTTON,
  //  BELL or LIGHT: "the little girl CALLS Mei's name" shows her, and R3 sent a correct ending back)
  const compound = scriptTruthOn() ? new RegExp(`(?<![\\p{L}\\p{N}])${esc}\\s+(?:${ROLE_AS_THING_WORDS})(?![\\p{L}])`, "giu") : null;
  return one(visual).split(/(?<=[.!?;])\s+|,\s+|\s+[—–]\s+/).some((c) => { const w = compound ? c.replace(hers, " ").replace(compound, " ") : c.replace(hers, " "); return named.test(w) && !away.test(w) && (!gone.test(w) || there.test(w)); });
}
const lineOfCaption = (caption: unknown): string => { const c = one(caption); if (wordless(c)) return ""; const m = /^[^:]{1,40}:\s*([\s\S]*)$/.exec(c); return (m ? m[1] : c).trim(); };
/** ONE EARLIER SHOT, as a later scene of a long film is handed it: its line — or, with no line, what it SHOWS ("(no line —
 *  insert: a red-digit clock on the station wall, reading 2:29)") — and, when its VISUAL shows the figure, that it does. */
export function shotAsSaid(s: { caption?: string | null; beat?: string | null; thing?: string | null; reads?: string | null; visual?: string | null } | null | undefined, figure?: string | null): string {
  if (!s) return "";
  const seen = figure && figureSeenIn(s.visual, figure) ? ` [SEEN: ${noQuotes(clipEvent(s.visual, 160)).replace(/[\s.]+$/, "")}]` : "";
  if (!wordless(s.caption)) return `${one(s.caption)}${seen}`;
  const b = one(s.beat).toLowerCase();
  const what = b === "insert" && one(s.thing) ? `${noQuotes(one(s.thing))}${readsOf(s.reads) ? `, reading ${readsOf(s.reads)}` : ""}` : noQuotes(clipEvent(s.visual, 160)).replace(/[\s.]+$/, "");
  return what ? `(no line — ${BEATS.includes(b as Beat) ? b : "silent"}: ${what})${seen}` : "";
}
/** WHAT THE FILM SET UP, for the scene that pays it off: where the figure was SEEN, and each thing an insert showed (a motif
 *  once, with what it read last). Four at most. */
export function setUpOf(scenes: ReadonlyArray<{ visual?: string | null; beat?: string | null; thing?: string | null; reads?: string | null } | null | undefined>, figure?: string | null): string[] {
  const out: string[] = [];
  const fig = noFigure(figure) ? "" : one(figure);
  const at = fig ? scenes.findIndex((s) => !!s && one(s.beat).toLowerCase() !== "insert" && figureSeenIn(s.visual, fig)) : -1;
  if (at >= 0) out.push(`${noQuotes(fig)} was SEEN in shot ${at + 1}: ${noQuotes(clipEvent(scenes[at]?.visual, 150)).replace(/[\s.]+$/, "")}`);
  const things = new Map<string, string>();
  scenes.forEach((s, i) => {
    if (!s || one(s.beat).toLowerCase() !== "insert" || !one(s.thing)) return;
    const key = thingKey(s.thing);
    const was = things.get(key);
    things.set(key, `${was ? `${was.split(" (shot")[0]}` : noQuotes(one(s.thing))} (shot ${i + 1}${readsOf(s.reads) ? `, reading ${readsOf(s.reads)}` : ""})`);
  });
  for (const t of things.values()) out.push(`the insert of ${t}`);
  return out.slice(0, 4);
}
/** THE SCENE THAT ENDS A LONG FILM, TOLD IN PLAIN WORDS where the threat lives, what its last two shots are, and what the
 *  film set up for it to pay off. `threat`: the place the threat lives in, when this scene is set there (the plan is held
 *  to it: planEndsAway); `figure`: the figure's name ("" with none); `none`: the plan cast nobody to fear (OWN_FIGURE's
 *  "none" ending — it used to be told SEEN_AT_THE_END, "the thing this story has been circling", instead). */
export function endsScene(o: { threat?: string | null; here?: string | null; figure?: string | null; none?: boolean; setUp?: ReadonlyArray<string> }): string {
  const here = dq(o.here);
  const threat = dq(o.threat);
  const fig = noFigure(o.figure) ? "" : dq(o.figure);
  const Fig = fig.charAt(0).toUpperCase() + fig.slice(1);
  const set = (o.setUp || []).map((s) => one(s)).filter(Boolean);
  return [
    "THIS SCENE ENDS THE FILM — IN PLAIN WORDS:",
    threat && samePlace(threat, here)
      ? `· THE THREAT LIVES HERE, in "${threat}": this scene is set where the film's question lives. Its LAST TWO shots are here, with BOTH of the two in them.`
      : `· Its LAST TWO shots are in "${here}", with BOTH of the two in them.`,
    // (the repair of round 6c, W3 — ACTED_PLACE_SHORT: by the place's NAME, "IN \"room nine\"" — its whole line came back pasted
    //  into the ending's VISUALs)
    `· Every line in this scene that POINTS — "that corner", "behind you", "this door", "in here" — points at something IN "${placeShortOn() && here ? placeNamed(here).name || here : here}", and its VISUAL shows it.`,
    fig
      ? `· THE LAST SHOT has NO line: its VISUAL SHOWS ${fig}, by that name — the answer to the film's question, seen — far from the two, in the dark part of this place, small and still; the two are there, afraid of it. The shot before it has the film's last line: it sets the ending and does not explain it. ${Fig} keeps the "cast" entry given above.`
      : o.none
      // (the film's last line is the shot before the last — THE LAST SHOT, ENDS_WHERE_IT_LIVES; "the shot before it is an
      //  insert" stood here too, and no shot is both: the writer lab, round 1)
      // (THE OVERFIT AUDIT's review, 2026-12-06 — §4.3. The owner: "a patient back in bed is extremely specific yo, we plan to
      //  have millions of films made with all realms of generations and requests". Its twin NONE_AT_THE_END was swapped, this one
      //  was not: every long horror film with no figure was shown the nurse film's "empty bed" — NONE_AT_THE_END's words now.)
      ? "· THIS FILM HAS NO FIGURE — nobody and nothing is shown that the idea did not have. Its LAST shot has NO line: the two, where they are, stopped dead by what they have FOUND or SEEN — that very thing IN the picture with them (the open door, something moved from where it was left, a mark that was not there before). The shot before it has the film's last line: it sets the ending and does not explain it. Where that thing is first found, it is SEEN in an \"insert\" of its own — never only talked about."
      : "· THE LAST SHOT has NO line: it is the answer to the film's question, seen.",
    set.length ? `· WHAT THE FILM SET UP — this scene pays it off: ${set.join("; ")}.` : "",
  ].filter(Boolean).join("\n");
}

/* ---- WHAT EVERY OTHER SCENE OF A LONG FILM IS TOLD (the writer lab, round 3, 2026-12-01) ----
 * The scene that ENDS a long horror film was the only one told that a line points only at what is in its own place
 * (ENDS_WHERE_IT_LIVES, endsScene) — and the reported nurse film's "That's her corner, the one she never stopped looking at" was
 * said at the nurses' station, in a scene that was told nothing of it. Nor was any scene told THE IDEA IS THE STORY: the plan
 * was, and each scene had the idea only as a quotation. */

/** A LINE POINTS ONLY AT WHAT IS HERE — said to a scene of a long horror film that does not end it. `away`: the place the idea's
 *  threat lives, when this scene is set somewhere else; "" — the rule in general words (this scene is there, or nothing says
 *  where that is). Held in code on the joined script (heldFaults → R5, POINTS_AT). */
export function pointsOnlyHere(away?: string | null): string {
  const there = dq(away);
  return there
    ? `A LINE POINTS ONLY AT WHAT IS HERE — this scene is NOT set where the idea's threat lives ("${there}"). So no line in it says "that corner", "this door" or "that door", "behind you", "in here", "down here" or "that's her corner": what is in another place is called by its name (the room, the bed, the door it is), never pointed at as if it were in view.`
    : "A LINE POINTS ONLY AT WHAT IS HERE — \"behind you\", \"that corner\", \"this door\", \"in here\" are said only in the place where that very corner or door IS, and that shot's VISUAL shows it; what is in another place is called by its name, never pointed at as if it were in view.";
}
/** THE IDEA IS THE STORY, for ONE SCENE of a long film (premise-rules.ts → PREMISE_WINS is its plan's): its events are real, in
 *  order, in the scene the plan gives them; its threat stays what it named. `plain`: a genre that is not a frightening one (no
 *  "threat" in its words — premise-rules.ts → frightens). */
// (THE OVERFIT AUDIT, 2026-12-06 — §4.3, the owner: "a patient back in bed is extremely specific yo, we plan to have millions of
//  films made with all realms of generations and requests": every long film was told "a bed found empty", and a comedy's events
//  "never as a figure of speech". A genre that is not frightening gets its own examples and "never only talked about"; a
//  frightening one keeps its words, a room found empty in place of the bed.)
export const ideaInThisScene = (plain?: boolean): string =>
  `THE IDEA IS THE STORY — in this scene too. Every event the idea names happens FOR REAL, in the idea's order, in the scene the plan gives it — ${plain ? "never only talked about" : "never as a figure of speech"}, never left out, never swapped for another — and when this scene's line of the plan has one of them, it is SEEN happening here (${plain ? "the cake that falls; the call that finally comes; a thing found where the idea puts it" : "the time the idea names, on a clock; a room found empty; a door found standing open; a thing found where the idea puts it"}). ${plain ? "Whatever the idea says the trouble is, it is exactly that" : "Whatever the idea says the threat is, it is exactly that — never anything it did not name"}, and nothing the idea says is made untrue (what it says is empty stays empty; somebody it sends away stays away).`;

/* ---- THE WHOLE SCRIPT, HELD (R2–R5) ---- */

export type HeldRule = "R2" | "R3" | "R4" | "R5" | /** an unseen voice's words in a cast member's mouth (heldFaults' `voices` — unseenVoiceShots) */ "VOICE"
  | /** (heldFaults' `truth` — scriptTruthOn, round 5) a horror film of HORROR_RHYTHM_SHOTS or more that does not open on a wordless hold */ "R8"
  | /** (`truth`) the idea's time never on a clock insert at the turn */ "CLOCK" | /** (`truth`) the idea's findable thing never in an insert */ "FOUND"
  | /** (`truth`) a horror film of INSERTS_FROM_SHOTS or more with fewer than two inserts */ "INSERTS" | /** (`truth`) a line that says the opposite of its own picture */ "DENIES"
  | /** (heldFaults' `once` — arriveOnceOn, round 6) somebody comes into the same place twice with no exit between (arrivesTwice) */ "ARRIVE"
  | /** (`once`) two lines next to each other say the same words (saidTwice) */ "AGAIN"
  | /** (`truth`, with placeWordsOn — round 6b) a shot whose words put them at another place's own things, set where they are not (placeFaults) */ "PLACE"
  | /** (`truth`, with clockStoryOn — round 6b) a clock reads the idea's time and a line after it says the time is still coming (hoursFaults) */ "HOURS"
  | /** (heldFaults' `every` — round 6c, every acted genre) a thing changes with nobody changing it (propFaults) */ "PROPS"
  | /** (`every`) somebody is somewhere else in the room with no step taken (positionFaults) */ "POSITIONS"
  | /** (`every`) the other one leaves the room unseen before a stretch alone there (exitFaults) */ "EXIT"
  | /** (`every`) a shot of a stretch alone has the other one in it (absentFaults) */ "ABSENT"
  | /** (`every`) the film has fewer shots than were asked for — the missing ones are ADDED (countFaults) */ "COUNT"
  | /** (`every` — round 11, W10) a note, a letter, a message the film finds is never read: no line says what it says (noteFaults) */ "NOTE"
  | /** (`every` — round 11, W11) a line says the one it is said to called, shouted or texted, and nobody did (calledFaults) */ "CALLED"
  // (the shot gate's writer rules — heldFaults' `every.simple`, simpleFaults; the twelfth film, "The Pillow's Secret", 2026-12-05)
  | /** (ACTED_STILL_HOLDS) a hold moves somebody in, out of or across the place */ "HOLD_MOVES"
  | /** (ACTED_PLACED) a carried thing or a device no shot of that visit had before */ "PLACED"
  | /** (ACTED_ON_A_CUT) somebody is seen to come in or go out */ "WALK"
  | /** (ACTED_REVEAL_SET) the reveal's spot is never seen empty before */ "REVEAL_SET"
  | /** (ACTED_NEWS_SAID) a screen, a monitor, a radio or a phone carries the news */ "NEWS_SAID";
/** `ask`: (round 5) what the one rewrite is told of it, in full — said as it is by heldAsk. `add`: (round 6c, COUNT only) where the
 *  missing shots go — after shot `after` (0-based), `k` of them */
export type HeldFault = { rule: HeldRule; shots: number[]; why: string; ask?: string; add?: Array<{ after: number; k: number }> };
export type HeldScene = { visual?: string | null; caption?: string | null; where?: string | null; beat?: string | null; solo?: unknown; thing?: string | null; tone?: string | null; /** (round 5: what a clock insert reads — truthFaults' CLOCK) */ reads?: string | null };
/** A line that POINTS at a corner, a door, "here" — said only where that very corner or door is (ENDS_WHERE_IT_LIVES). */
// ("in here" and "this door" are not in it — the repair pass, 2026-12-01: they always mean the speaker's OWN place, so "It's
//  freezing in here" and "Did you lock this door" said in the kitchen about the kitchen were held as pointing away, and two good
//  lines went back for a paid rewrite)
export const POINTS_AT = /\b(?:this|that) corner\b|\bbehind you\b|\bthat door\b|\bdown here\b|\b(?:that|this)(?:['’]s| is)\s+(?:her|his|their|the)\s+(?:corner|door|room|bed)\b/i;
/** Every shot's place, a WHERE left blank being the place before it (the engine reads it so). */
const placesOf = (scenes: ReadonlyArray<HeldScene | null | undefined>): string[] => {
  const out: string[] = [];
  scenes.forEach((s, i) => { out[i] = one(s?.where).toLowerCase() || (i ? out[i - 1] : ""); });
  return out;
};
const shots = (from: number, to: number): number[] => Array.from({ length: Math.max(0, to - from) }, (_, k) => from + k);
/** WHAT IS STILL WRONG WITH A HORROR SCRIPT, as it will be watched — whichever way it was written:
 *   R2 (`early`: the story's own figure the idea SHOWS from the start — figureFromStart — a film of FIGURE_EARLY_SHOTS or more) — the figure is SEEN, in a shot that is not an
 *      insert, nobody's alone and not the first of its place, in the first third; and NOT in shot 1. Rewritten: the first
 *      `region` shots (the first third, or the first scene of a long film when that is shorter);
 *   R3 — the last shot has no line; with a figure (`shows`), its VISUAL shows it. Rewritten: the last two;
 *   R4 (`threat`: the places the threat lives in) — the last two shots are there. Rewritten: the last two;
 *   R5 — no line that points ("that corner", "behind you", "down here") outside the threat's places. Rewritten: those.
 *  R4 and R5 are not checked when nothing says where the threat lives, or the film has one place. [] when all hold. */
export function heldFaults(o: { scenes: ReadonlyArray<HeldScene | null | undefined>; figure?: string | null; early?: boolean; shows?: boolean; threat?: ReadonlyArray<string | null | undefined>; region?: number; /** (ACTED_UNSEEN_VOICE — unseenVoiceOn) VOICE: a shot where an unseen voice speaks through one of the cast (unseenVoiceShots). Rewritten: those. Unset: not checked, as before */ voices?: boolean; /** (ACTED_SCRIPT_TRUTH — scriptTruthOn, round 5) the maker's idea, and the shot its time comes in (turnOf): R5 lets a line point at what its own picture shows through a door; R8, CLOCK, FOUND, INSERTS and DENIES are held (truthFaults). Unset: as before */ truth?: { idea: unknown; turn?: number } | null; /** (ACTED_ARRIVE_ONCE — arriveOnceOn, round 6) ARRIVE: one of `people` comes into the same place twice with no exit between (arrivesTwice); AGAIN: two lines next to each other say the same words (saidTwice). Rewritten: the LATER shot only. Unset: not checked, as before */ once?: { people: ReadonlyArray<string | null | undefined> } | null; /** (round 6c — ACTED_EVERY_GENRE) a film that is not a horror one: R3 is not held (its ending may be a line) — and it is given no figure, no early look and no threat's places, so R2, R4 and R5 are not either. Unset: as before */ plain?: boolean; /** (round 6c) the checks that are no genre's own (everyFaults): PLACE and HOURS when `truth` has not held them, PROPS, POSITIONS, EXIT, ABSENT, COUNT — `people` the film's, `idea`/`turn` for HOURS, `want`/`at` the shots asked for and where a short part ends. Unset: not checked, as before */ every?: { people: ReadonlyArray<string | null | undefined>; idea?: unknown; /** (THE OVERFIT AUDIT, 2026-12-06 — §3.11) false: PROPS never asks after a thing that is GONE (a mystery, a thriller, fantasy, sci-fi — the vanishing is the plot or the magic). Unset: as before */ gone?: boolean; turn?: number; want?: number | null; at?: ReadonlyArray<{ after: number; k: number }> | null; /** (the shot gate's writer rules — simpleRules, simpleFaults) HOLD_MOVES, PLACED, WALK, REVEAL_SET, NEWS_SAID, and EXIT and POSITIONS asked for the cut. Unset: not checked, as before */ simple?: SimpleRules | null } | null }): HeldFault[] {
  const s = o.scenes;
  const n = s.length;
  const out: HeldFault[] = [];
  if (!n) return out;
  const fig = noFigure(o.figure) ? "" : one(o.figure);
  const wh = placesOf(s);
  const beat = (i: number): string => one(s[i]?.beat).toLowerCase();
  if (o.early && fig && n >= FIGURE_EARLY_SHOTS) {
    const third = Math.min(n, Math.max(2, Math.ceil(n / 3)));
    const region = Math.max(2, Math.min(third, Math.round(Number(o.region) || third)));
    const shown = (i: number): boolean => beat(i) !== "insert" && figureSeenIn(s[i]?.visual, fig);
    const ok = shots(1, third).some((i) => shown(i) && wh.indexOf(wh[i]) !== i && !nameKey(s[i]?.solo));
    if (shown(0) || !ok) out.push({ rule: "R2", shots: shots(0, region), why: shown(0) ? `${fig} is in shot 1 — the place's picture is drawn from it, and the figure would stand in every shot there` : `${fig} is not SEEN in ${third === 2 ? "shot 2" : `any of shots 2 to ${third}`} — only talked about` });
  }
  const last = n - 1;
  const spoken = lineOfCaption(s[last]?.caption);
  const unseen = !!fig && o.shows !== false && !figureSeenIn(s[last]?.visual, fig);
  if ((spoken || unseen) && !o.plain) out.push({ rule: "R3", shots: shots(Math.max(0, n - 2), n), why: [spoken ? `the last shot has a spoken line ("${noQuotes(spoken).slice(0, 80)}")` : "", unseen ? `the last shot does not show ${fig}` : ""].filter(Boolean).join("; and ") });
  const threat = (o.threat || []).map((t) => one(t).toLowerCase()).filter(Boolean);
  if (threat.length && new Set(wh.filter(Boolean)).size > 1) {
    const end = shots(Math.max(0, n - 2), n);
    const away = end.filter((i) => !threat.includes(wh[i]));
    if (away.length) out.push({ rule: "R4", shots: end, why: `shot${away.length > 1 ? "s" : ""} ${away.map((i) => i + 1).join(" and ")} ${away.length > 1 ? "are" : "is"} in "${one(s[away[0]]?.where) || wh[away[0]]}"${wh[away[away.length - 1]] === wh[0] ? " — back where the film began" : ""}, not where the threat lives` });
    // (a pointing line in the last two shots of an ending in the wrong place is R4's: those shots move to where it points)
    // (…unless that very shot's VISUAL shows what it points at from where they are — "through the open door … staring into the
    //  dark corner": round 5, item 6 — pointsInView; `truth` only)
    const pointing = shots(0, n).filter((i) => POINTS_AT.test(lineOfCaption(s[i]?.caption)) && !threat.includes(wh[i]) && !(away.length && end.includes(i)) && !(o.truth && pointsInView(lineOfCaption(s[i]?.caption), s[i]?.visual)));
    if (pointing.length) out.push({ rule: "R5", shots: pointing, why: pointing.map((i) => `shot ${i + 1} says "${(POINTS_AT.exec(lineOfCaption(s[i]?.caption)) || [""])[0]}" in "${one(s[i]?.where) || wh[i]}"`).join("; ") });
  }
  if (o.voices) {
    const v = unseenVoiceShots(s);
    if (v.length) out.push({ rule: "VOICE", shots: v.map((x) => x.at), why: v.map((x) => `shot ${x.at + 1}: ${x.why}`).join("; ") });
  }
  if (o.truth) out.push(...truthFaults(s, { idea: o.truth.idea, turn: o.truth.turn, figure: fig }));
  if (o.once) out.push(...onceFaults(s, o.once.people));
  // (round 6b — with `truth`: a shot set where its words do not put them, and a clock a line after it contradicts. Each behind its
  //  own switch: ACTED_PLACE_WORDS=off, ACTED_CLOCK_STORY=off — not checked, as before)
  if (o.truth && placeWordsOn()) out.push(...placeFaults(s));
  if (o.truth && clockStoryOn()) out.push(...hoursFaults(s, { idea: o.truth.idea, turn: o.truth.turn }));
  // (round 6c — every acted genre: the checks that are no genre's own, each behind its own switch — everyFaults)
  //  (PLACE and HOURS: a horror film's through `truth` alone, as round 6b made them — ACTED_SCRIPT_TRUTH=off holds neither, as before)
  if (o.every) out.push(...everyFaults(s, { ...o.every, people: o.every.people || [], plain: !!o.plain, truth: !!o.truth || !o.plain }));
  // (the shot gate's writer rules — a script the models can film: the twelfth film, "The Pillow's Secret", 2026-12-05. Each behind
  //  its own switch — simpleRules; unset: not checked, as before)
  if (o.every?.simple) out.push(...simpleFaults(s, { ...o.every.simple, people: o.every.people || [], figure: fig, plain: !!o.plain }));
  return out;
}
/** Which of the threat's places the ending is moved to: the one the film was in last before its last two shots (where it set
 *  the ending up), else the first. "" when there is none. */
export function threatPlaceFor(scenes: ReadonlyArray<HeldScene | null | undefined>, threat: ReadonlyArray<string | null | undefined>): string {
  const own = threat.map((t) => one(t)).filter(Boolean);
  for (let i = scenes.length - 3; i >= 0; i--) { const hit = own.find((t) => samePlace(t, scenes[i]?.where)); if (hit) return one(scenes[i]?.where); }
  return own[0] || "";
}
/** THE ONE ASK that sends the shots that must change back to the writer — the whole script shown, what is wrong said
 *  plainly, ONLY those shots rewritten (the way a line too long is sent back once: dialogue-fit.ts). `place`: the threat's
 *  WHERE, letter for letter, for an ending in the wrong place. `shots`: the shots asked for (0-based). */
export function heldAsk(o: { idea: unknown; figure?: string | null; entry?: string | null; two: ReadonlyArray<string>; scenes: ReadonlyArray<HeldScene & { thing?: string | null; reads?: string | null }>; faults: ReadonlyArray<HeldFault>; place?: string | null; none?: boolean; /** the places the threat lives in (heldFaults' `threat`): the early shots rewritten for R2 are told a line points only there (the writer lab, round 3) */ threat?: ReadonlyArray<string | null | undefined>; /** (round 6c) the film's genre in a word ("comedy", "drama"; "" a short film) — unset: "horror", as before */ genre?: string | null }): { ask: string; shots: number[] } {
  const n = o.scenes.length;
  const fig = noFigure(o.figure) ? "" : dq(o.figure);
  const [a, b] = [one(o.two[0]) || "the first of the two", one(o.two[1]) || "the second"];
  const place = dq(o.place);
  const asked = Array.from(new Set(o.faults.flatMap((f) => f.shots))).filter((i) => i >= 0 && i < n).sort((x, y) => x - y);
  const list = asked.map((i) => i + 1).join(", ");
  const sheet = o.scenes.map((s, i) => `${i + 1}. WHERE: ${one(s.where) || "(the same place)"} | BEAT: ${one(s.beat) || "-"}${one(s.thing) ? ` | THING: ${one(s.thing)}${readsOf(s.reads) ? ` (reads ${readsOf(s.reads)})` : ""}` : ""} | CAPTION: ${one(s.caption) || "(no line)"} | VISUAL: ${one(s.visual)}`).join("\n");
  const where = (i: number): string => dq(o.scenes[i]?.where) || "the same place";
  const r4 = o.faults.find((f) => f.rule === "R4");
  // (the repair of round 6c, W3 — ACTED_PLACE_SHORT: R3 says the ending's place by its NAME — "in the DARK part of \"room nine\"" —
  //  never its whole line, which the writer pasted into the last shots' VISUALs; R4's "WHERE becomes exactly" keeps the full label)
  const endLabel = r4 && place ? place : where(n - 1);
  const endPlace = `"${placeShortOn() && one(r4 && place ? place : o.scenes[n - 1]?.where) ? placeNamed(endLabel).name || endLabel : endLabel}"`;
  const said: string[] = [];
  for (const f of o.faults) {
    if (f.rule === "R2") {
      const r = f.shots.length;
      // (…and what those shots may point at: the rewrite meant to show the patient from the nurses' station was told nothing of
      //  R5, so a station line about "her corner" could come back in it — and the region, failing R5, was dropped with the
      //  patient still unseen. The writer lab, round 3.)
      const threatAt = (o.threat || []).map((t) => one(t)).filter(Boolean);
      const wh = placesOf(o.scenes);
      const away = threatAt.length ? f.shots.filter((i) => !threatAt.some((t) => t.toLowerCase() === wh[i])) : f.shots;
      const points = away.length
        ? ` And no line in ${away.length === f.shots.length ? `shots 1 to ${r}` : `shot${away.length > 1 ? "s" : ""} ${away.map((i) => i + 1).join(", ")}`} POINTS — "that corner", "behind you", "that door", "in here", "down here", "that's her corner"${threatAt.length ? `: ${away.length > 1 ? "they are" : "it is"} not set where the threat lives ("${dq(threatAt[0])}")` : " — at what is not in its own picture"}; from there ${fig} and what is in another place are called by name, never pointed at.`
        : "";
      // (…and its inserts stay: the scenes after them were written on them — takeHeld keeps them whatever comes back)
      const inserts = f.shots.filter((i) => one(o.scenes[i]?.beat).toLowerCase() === "insert" && !!one(o.scenes[i]?.thing));
      const keepInserts = inserts.length ? ` Every "insert" in these shots (shot${inserts.length > 1 ? "s" : ""} ${inserts.map((i) => i + 1).join(", ")}) stays exactly as it is — the same THING, the same reading: the film comes back to it later.` : "";
      said.push(`· THE FIGURE IS NEVER SEEN EARLY — ${f.why}. A fact only talked about was never in the film. REWRITE shots 1 to ${r} so that exactly ONE of them — never shot 1, never the first shot in its WHERE — SHOWS ${fig} the way the idea has ${fig} at the start, doing what the idea says, SEEN BY THE TWO from where they stand: that VISUAL names ${a} and ${b} AND ${fig}, by exactly that name, far from the two (through the open door, across the room), small in the frame. It keeps its WHERE, has no "solo", and is a "hold" (CAPTION "", "secs" 6 to 9) or a shot with a line — never an "insert" or a "react". No other of shots 1 to ${r} shows ${fig}.${keepInserts}${points}`);
    } else if (f.rule === "R3") {
      // (THE OVERFIT AUDIT, 2026-12-06 — §4.1. The owner: "There can be grins in horror movies homie" / "a patient back in bed is
      //  extremely specific yo, we plan to have millions of films made with all realms of generations and requests". This ask
      //  hard-coded the bed-nine ending — "small and still; ONE slow thing (an eye turns…) … afraid — nobody smiles". The figure
      //  now does what ITS idea has it do.)
      // (…and the two are still AFRAID of it — the review of §4.1: the audit dropped the bed-nine pose and the figure's "nobody
      //  smiles", never the two's fear at the reveal; FIGURE_FAR_AND_DARK, sent to the same writer, says the same: "neither of
      //  the two smiles (the figure itself may)".)
      said.push(fig
        ? `· THE ENDING IS NOT SEEN — ${f.why}. A horror film ends on what is SEEN. Shot ${n} has NO line (CAPTION "", no "tone"): its VISUAL is the answer to the film's question, seen — ${fig}, by that name, in the DARK part of ${endPlace}, FAR from the two, doing the ONE thing the idea has it do; ${a} and ${b} are there, afraid of it — neither of the two smiles (the figure itself may). Shot ${n - 1} has the film's LAST line: it sets the ending, never explains it, and points only at what is in ${endPlace}.`
        : o.none
        ? `· THE ENDING IS SAID, NOT SEEN — ${f.why}. Shot ${n} has NO line (CAPTION "", no "tone"): ${a} and ${b}, where they are, stopped dead by what they have FOUND or SEEN — and the film's last words are shot ${n - 1}'s.`
        : `· THE ENDING IS SAID, NOT SEEN — ${f.why}. Shot ${n} has NO line (CAPTION "", no "tone"): its VISUAL is what the two SEE at the end. The film's last words are shot ${n - 1}'s.`);
    } else if (f.rule === "R4") {
      said.push(`· THE ENDING IS IN THE WRONG PLACE — ${f.why}: the threat lives in "${place}". Set shots ${n - 1} and ${n} THERE — their WHERE becomes exactly "${place}" — with ${a} AND ${b} there in both: shot ${n - 1}'s VISUAL has them already there, at the very thing the film has circled (the corner, the bed, the door), the same place the film showed before.`);
    } else if (f.rule !== "R5" && f.rule !== "VOICE" && f.ask) {
      // (round 5 — R8, CLOCK, FOUND, INSERTS, DENIES: each fault says its own instruction — truthFaults)
      said.push(f.ask);
    } else if (f.rule === "VOICE") {
      // (the sixth review's W3 — UNSEEN_VOICE: only the cast are ever heard)
      said.push(`· A VOICE NOBODY SEES SPEAKS THROUGH ONE OF THE TWO — ${f.why}. Only ${a} and ${b} are ever heard: a caller, a voice on a phone, a radio or an intercom, a voice in the dark make no sound in this film, and their words are never a line of ${a}'s or ${b}'s as if they were their own. Rewrite ${f.shots.length > 1 ? "each such shot" : "that shot"} ONE of two ways: (a) the one who hears it REPEATS a fragment of it as reported speech, in their own voice, as themselves ("He says I'm touching my headphones. Right now.") — the same speaker; or (b) it has NO line (CAPTION "", no "tone"): "beat" "react" with "who" the one listening, or "hold" ("secs" 5 or 6) — the two LISTEN, and we see what the words do to them. Its VISUAL keeps its WHERE and has no voice or caller speaking: the phone, the radio, the speaker is simply there.`);
    } else {
      said.push(`· A LINE POINTS AT WHAT IS NOT THERE — ${f.why}: rewrite ${f.shots.length > 1 ? "each such line" : "that line"} so that what it points at is in the place it is said and in its picture — or so it points at nothing. Its shot keeps its WHERE.`);
    }
  }
  // (round 6c: a film of another genre is called what it is — and COUNT's new shots are ADDED, in "added")
  const kind = o.genre === undefined || o.genre === null ? "horror " : one(o.genre) ? `${one(o.genre)} ` : "";
  const adds = o.faults.filter((f) => f.rule === "COUNT").flatMap((f) => f.add || []);
  const addN = adds.reduce((t, x) => t + x.k, 0);
  const added = addN ? `"added": exactly ${addN} NEW shot${addN > 1 ? "s" : ""}, each with "after" (the number of the shot it comes right after, as told above), "visual", "caption" ("NAME: the line", or "" for no line) and "beat" — and, where it has them, "secs", "thing", "reads", "who", "feel", "tone".` : "";
  const ask = `This is a ${n}-shot ${kind}short film, shot by shot. Its idea: ${noQuotes(one(o.idea)).slice(0, 400)}\n${sheet}\n` +
    `${fig && one(o.entry) ? `The film's figure is ${fig} (${noQuotes(one(o.entry)).slice(0, 220)}).\n` : ""}` +
    `WHAT IS WRONG, and what to do:\n${said.join("\n")}\n` +
    `${asked.length ? `REWRITE ONLY shots ${list}.` : "REWRITE NO SHOT — only ADD the new ones told above."} KEEP everything else: the same story, in the same order; every line keeps its speaker (${a} or ${b}) and stays about as long${o.faults.some((f) => f.rule === "R8" || f.rule === "CLOCK" || f.rule === "FOUND" || f.rule === "INSERTS") ? " (or has no line, or carries another shot's words, where that is told above)" : o.faults.some((f) => f.rule === "VOICE") ? " (or has no line, where that is told above)" : ""}; a rewritten shot keeps its WHERE unless it is told otherwise above. Nobody new, nothing new set up. No VISUAL has a quotation mark, and nobody talks in a shot with no line.\n` +
    (asked.length
      ? `Return "scenes": exactly ${asked.length} objects, one for each of shots ${list}, in that order, each with "shot" (its number), "visual", "caption" ("NAME: the line", or "" for no line) and "beat" ("hold", "insert", "react", "move", "two", "single" or "over"; "" for the last shot) — and, where the shot has them, "secs", "thing", "reads", "who", "feel", "tone".${added ? ` And ${added}` : ""}`
      : `Return "scenes": [] (no shot is rewritten), and ${added}`);
  return { ask, shots: asked };
}
/** …AND WHAT COMES BACK, HELD — region by region: the first third (R2), the ending (R3, R4: the last two shots), the lines
 *  that pointed away (R5). A region comes in only when its own rules then pass and nothing that passed before now fails
 *  (`check` = heldFaults with the film's own options); the ending first. Each answered shot keeps whatever the answer did not
 *  give, keeps its WHERE (the ending's shots move to `place` when the ending was in the wrong place), has a line by one of
 *  the film's own `speakers` or none; the ending's shots are nobody's alone. Anything else: the script as written, and
 *  `still` says what is still wrong. */
export function takeHeld<T extends HeldScene>(scenes: ReadonlyArray<T>, back: unknown, o: { faults: ReadonlyArray<HeldFault>; speakers: ReadonlyArray<string | null | undefined>; place?: string | null; check: (s: T[]) => HeldFault[]; /** (round 6c, COUNT) the answer's "added" shots */ added?: unknown }): { scenes: T[]; fixed: HeldRule[]; still: HeldRule[]; why: string; /** (round 6c) the shots COUNT put in: after shot `after` of the script as it was (0-based), `k` of them */ inserted?: Array<{ after: number; k: number }> } {
  // (ROUND 6c — COUNT: the regions are taken as before, without it; then the shots it asked to ADD go in, each after the shot it
  //  was told, with that shot's WHERE — all of them, as many as were asked at each place, a line only by the film's own people —
  //  when the script then has its count and nothing that held before now fails. Else the script as the regions left it.)
  const count = o.faults.find((f) => f.rule === "COUNT");
  if (count) return takeCounted(scenes, back, { ...o, count });
  const n = scenes.length;
  const rules = Array.from(new Set(o.faults.map((f) => f.rule)));
  const keep = (why: string) => ({ scenes: scenes.slice(), fixed: [] as HeldRule[], still: rules, why });
  const asked = Array.from(new Set(o.faults.flatMap((f) => f.shots))).filter((i) => i >= 0 && i < n).sort((x, y) => x - y);
  if (!Array.isArray(back)) return keep("no shots came back");
  const got = new Map<number, Record<string, unknown>>();
  for (const r of back) { const x = r as Record<string, unknown> | null; const i = Math.round(Number(x?.shot)) - 1; if (x && typeof x === "object" && asked.includes(i) && !got.has(i)) got.set(i, x); }
  if (got.size < asked.length && back.length === asked.length) asked.forEach((i, k) => { const x = back[k] as Record<string, unknown> | null; if (x && typeof x === "object") got.set(i, x); });
  if (asked.some((i) => !got.has(i))) return keep(`it came back with ${got.size} of the ${asked.length} shots asked for`);
  const own = o.speakers.map((s) => nameKey(s)).filter(Boolean);
  const str = (v: unknown): string | undefined => (typeof v === "string" ? v.replace(/\s+/g, " ").trim() : undefined);
  const r4 = o.faults.find((f) => f.rule === "R4");
  const ending = new Set(o.faults.filter((f) => f.rule === "R3" || f.rule === "R4").flatMap((f) => f.shots));
  const made = new Map<number, T>();
  for (const i of asked) {
    const r = got.get(i)!;
    // (AN INSERT BEFORE THE ENDING STAYS AS IT WAS — the repair pass, 2026-12-01: an R2 answer turned a thirteen-shot film's shot 4,
    //  "a red-digit clock on the station wall" reading 2:29, into the early look, and it was taken — the later scene that showed
    //  the same clock at 2:31, handed that setup, was left paying off nothing. Taken only as the same insert: its thing, its reading.)
    const was = scenes[i] as HeldScene & { reads?: string | null };
    if (!ending.has(i) && one(was.beat).toLowerCase() === "insert" && one(was.thing)
      && !(one(str(r.beat)).toLowerCase() === "insert" && thingKey(r.thing) === thingKey(was.thing) && readsOf(r.reads) === readsOf(was.reads))) {
      made.set(i, scenes[i]);
      continue;
    }
    const visual = str(r.visual);
    if (!visual) return keep(`shot ${i + 1} came back without a VISUAL`);
    const caption = str(r.caption) ?? "";
    const silent = wordless(caption);
    if (!silent) {
      const who = nameKey((/^\s*([^:]{1,40}):/.exec(caption) || [])[1]);
      if (!who || (own.length && !own.includes(who))) return keep(`shot ${i + 1}'s line is not one of the film's own people's`);
    }
    const { beat: _b, secs: _s, thing: _t, reads: _r, who: _w, ...rest } = scenes[i] as Record<string, unknown>;
    const out: Record<string, unknown> = {
      ...rest, visual, caption: silent ? "" : caption,
      ...(str(r.beat) ? { beat: str(r.beat) } : {}), ...(Number(r.secs) > 0 ? { secs: Number(r.secs) } : {}),
      ...(str(r.thing) ? { thing: str(r.thing) } : {}), ...(str(r.reads) ? { reads: str(r.reads) } : {}), ...(Array.isArray(r.who) ? { who: r.who } : {}),
      ...(str(r.feel) ? { feel: str(r.feel) } : {}), ...(str(r.tone) ? { tone: str(r.tone) } : {}),
    };
    if (silent) delete out.tone;
    if (ending.has(i)) delete out.solo;
    if (r4 && r4.shots.includes(i) && one(o.place)) out.where = one(o.place);
    made.set(i, out as unknown as T);
  }
  const regions: Array<{ rules: HeldRule[]; at: number[] }> = [
    { rules: rules.filter((r) => r === "R3" || r === "R4"), at: asked.filter((i) => ending.has(i)) },
    { rules: rules.filter((r) => r === "R2"), at: o.faults.filter((f) => f.rule === "R2").flatMap((f) => f.shots).filter((i) => !ending.has(i)) },
    { rules: rules.filter((r) => r === "R5"), at: o.faults.filter((f) => f.rule === "R5").flatMap((f) => f.shots).filter((i) => !ending.has(i)) },
    // (an unseen voice's shots — the sixth review's W3: their own region, last; a shot of the ending too, taken on top of it)
    { rules: rules.filter((r) => r === "VOICE"), at: o.faults.filter((f) => f.rule === "VOICE").flatMap((f) => f.shots) },
    // (round 5 — each of truthFaults' own, never a shot of the ending: the opening hold, the clock, the found thing, the inserts, a
    //  line that denies its picture)
    ...(["R8", "CLOCK", "FOUND", "INSERTS", "DENIES"] as const).map((r) => ({ rules: rules.filter((x) => x === r), at: o.faults.filter((f) => f.rule === r).flatMap((f) => f.shots).filter((i) => !ending.has(i)) })),
    // (round 6 — an arrival made twice, the same words said twice: each its own region, last; a shot of the ending too, taken on
    //  top of it — onceFaults)
    ...(["ARRIVE", "AGAIN"] as const).map((r) => ({ rules: rules.filter((x) => x === r), at: o.faults.filter((f) => f.rule === r).flatMap((f) => f.shots) })),
    // (round 6b — a shot set where its words do not put them, a line that says the time is still coming after a clock has shown
    //  it: each its own region, never a shot of the ending — placeFaults, hoursFaults)
    ...(["PLACE", "HOURS"] as const).map((r) => ({ rules: rules.filter((x) => x === r), at: o.faults.filter((f) => f.rule === r).flatMap((f) => f.shots).filter((i) => !ending.has(i)) })),
    // (round 6c — a thing that changed by itself, somebody somewhere else with no step taken, an exit nobody saw, the absent one in
    //  the picture: each its own region, never a shot of the ending)
    ...(["PROPS", "POSITIONS", "EXIT", "ABSENT"] as const).map((r) => ({ rules: rules.filter((x) => x === r), at: o.faults.filter((f) => f.rule === r).flatMap((f) => f.shots).filter((i) => !ending.has(i)) })),
    // (round 11 — a note never read, a call nobody made: each its own region, last; a line, so a shot of the ending too, taken on
    //  top of it — the one answer for that shot either way, as ARRIVE and AGAIN)
    ...(["NOTE", "CALLED"] as const).map((r) => ({ rules: rules.filter((x) => x === r), at: o.faults.filter((f) => f.rule === r).flatMap((f) => f.shots) })),
    // (the shot gate's writer rules — a hold that walks, a thing from nowhere, a walk in or out, the reveal's spot never seen empty,
    //  news on a screen: each its own region, last; a shot of the ending too, taken on top of it — simpleFaults; the twelfth film)
    ...SIMPLE_RULES.map((r) => ({ rules: rules.filter((x) => x === r), at: o.faults.filter((f) => f.rule === r).flatMap((f) => f.shots) })),
  ].filter((g) => g.rules.length && g.at.length);
  const apply = (at: ReadonlySet<number>): T[] => scenes.map((s, i) => (at.has(i) ? made.get(i)! : s));
  const fails = (s: T[]): Set<HeldRule> => new Set(o.check(s).map((f) => f.rule));
  const before = new Set(rules);
  // (…a NEW ARRIVE or AGAIN never refuses a region — the repair of round 6: a good rewrite of the ending was thrown away over a
  //  false "arrival" it brought in, and the film kept its spoken last line. They are still held inside their own regions)
  // (…nor, round 6c, a new PROPS, POSITIONS, EXIT or ABSENT: readings of words, as ARRIVE is — held inside their own regions)
  const holds = (s: T[], want: ReadonlyArray<HeldRule>): boolean => { const after = fails(s); return want.every((r) => !after.has(r)) && [...after].every((r) => before.has(r) || SOFT_RULES.includes(r)); };
  // (all of it, when it all holds)
  const whole = apply(new Set(asked));
  if (holds(whole, rules)) return { scenes: whole, fixed: rules, still: [...fails(whole)], why: "" };
  // (else region by region — the ending first; a region comes in only on top of what already came in, and holds with it)
  const took = new Set<number>();
  const fixed: HeldRule[] = [];
  const notes: string[] = [];
  for (const g of regions) {
    const at = new Set([...took, ...g.at]);
    if (holds(apply(at), [...fixed, ...g.rules])) { g.at.forEach((i) => took.add(i)); fixed.push(...g.rules); }
    else notes.push(`${g.rules.join("/")}: ${[...fails(apply(new Set(g.at)))].filter((r) => g.rules.includes(r)).join(", ") || "it broke what held"} still wrong in the rewrite`);
  }
  if (!took.size) return keep(notes.join("; ") || "the rewrite does not hold");
  const now = apply(took);
  return { scenes: now, fixed, still: [...fails(now)], why: notes.join("; ") };
}
/** The rules a region's rewrite may bring in NEW and still be taken: readings of words (round 6's ARRIVE and AGAIN; round 6c's
 *  PROPS, POSITIONS, EXIT and ABSENT; round 11's NOTE and CALLED) — each still held inside its own region. */
const SOFT_RULES: readonly HeldRule[] = ["ARRIVE", "AGAIN", "PROPS", "POSITIONS", "EXIT", "ABSENT", "NOTE", "CALLED"];
/** THE SHOT GATE'S WRITER RULES (simpleFaults — the twelfth film, "The Pillow's Secret", 2026-12-05), in the order heldFaults says
 *  them: readings of words too, so each is SOFT — a region that brings one in NEW is still taken; each is held inside its own
 *  region. (Joined to SOFT_RULES here, its own line left word for word; a rule that is switched off never fires, so nothing is
 *  different with them all off.) */
export const SIMPLE_RULES: readonly HeldRule[] = ["HOLD_MOVES", "PLACED", "WALK", "REVEAL_SET", "NEWS_SAID"];
(SOFT_RULES as HeldRule[]).push(...SIMPLE_RULES);
/** (takeHeld, with COUNT — round 6c) the regions as takeHeld takes them, without COUNT; then the ADDED shots. */
function takeCounted<T extends HeldScene>(scenes: ReadonlyArray<T>, back: unknown, o: { faults: ReadonlyArray<HeldFault>; speakers: ReadonlyArray<string | null | undefined>; place?: string | null; check: (s: T[]) => HeldFault[]; added?: unknown; count: HeldFault }): { scenes: T[]; fixed: HeldRule[]; still: HeldRule[]; why: string; inserted?: Array<{ after: number; k: number }> } {
  const rest = o.faults.filter((f) => f.rule !== "COUNT");
  const noCount = (s: T[]): HeldFault[] => o.check(s).filter((f) => f.rule !== "COUNT");
  const base = rest.length ? takeHeld(scenes, back, { faults: rest, speakers: o.speakers, place: o.place, check: noCount }) : { scenes: scenes.slice(), fixed: [] as HeldRule[], still: [] as HeldRule[], why: "" };
  const fails = (s: T[]): Set<HeldRule> => new Set(o.check(s).map((f) => f.rule));
  const stays = (why: string) => ({ scenes: base.scenes, fixed: base.fixed, still: [...new Set([...base.still, "COUNT" as HeldRule])], why: [base.why, `COUNT: ${why}`].filter(Boolean).join("; ") });
  const want = (o.count.add || []).filter((a) => a.k > 0 && a.after >= 0 && a.after < scenes.length);
  if (!want.length) return stays("nowhere to add the shots");
  if (!Array.isArray(o.added)) return stays("no shots were added");
  const items = (o.added as unknown[]).filter((x): x is Record<string, unknown> => !!x && typeof x === "object");
  const by = new Map<number, Array<Record<string, unknown>>>();
  for (const x of items) { const after = Math.round(Number(x.after)) - 1; by.set(after, [...(by.get(after) || []), x]); }
  // (one place told, as many as were asked, and their "after" numbers off: taken there, in order)
  if (want.length === 1 && (by.get(want[0].after) || []).length !== want[0].k && items.length === want[0].k) { by.clear(); by.set(want[0].after, items); }
  for (const a of want) if ((by.get(a.after) || []).length !== a.k) return stays(`${(by.get(a.after) || []).length} added after shot ${a.after + 1}, ${a.k} asked for`);
  const own = o.speakers.map((x) => nameKey(x)).filter(Boolean);
  const str = (v: unknown): string | undefined => (typeof v === "string" ? v.replace(/\s+/g, " ").trim() : undefined);
  const out = base.scenes.slice();
  for (const a of [...want].sort((x, y) => y.after - x.after)) {
    const tpl = base.scenes[a.after] as Record<string, unknown>;
    const next = base.scenes[a.after + 1] as HeldScene | undefined;
    const { beat: _b, secs: _s, thing: _t, reads: _r, who: _w, caption: _c, tone: _o, feel: _f, solo, button: _u, visual: _v, ...keep } = tpl;
    const made: T[] = [];
    for (const r of by.get(a.after)!) {
      const visual = str(r.visual);
      if (!visual) return stays(`a shot added after shot ${a.after + 1} came back without a VISUAL`);
      const caption = str(r.caption) ?? "";
      const silent = wordless(caption);
      const w = silent ? "" : nameKey((/^\s*([^:]{1,40}):/.exec(caption) || [])[1]);
      if (!silent && (!w || (own.length && !own.includes(w)))) return stays(`a line added after shot ${a.after + 1} is not one of the film's own people's`);
      // (inside a stretch alone — the shot before it marked for one of them, and the shot after marked for the same one, or nobody
      //  else in the new shot's words or line — an added shot is that one's too: the stretch never breaks around it)
      const alone = nameKey(solo);
      const others = o.speakers.map((x) => one(x)).filter((x) => !!nameKey(x) && nameKey(x) !== alone);
      const stretch = alone && (alone === nameKey(next?.solo) || ((!w || w === alone) && !others.some((x) => namedIn(x, visual)))) ? { solo } : {};
      made.push({
        ...keep, ...stretch, visual, caption: silent ? "" : caption,
        ...(str(r.beat) ? { beat: str(r.beat) } : {}), ...(Number(r.secs) > 0 ? { secs: Number(r.secs) } : {}),
        ...(str(r.thing) ? { thing: str(r.thing) } : {}), ...(str(r.reads) ? { reads: str(r.reads) } : {}), ...(Array.isArray(r.who) ? { who: r.who } : {}),
        ...(str(r.feel) ? { feel: str(r.feel) } : {}), ...(!silent && str(r.tone) ? { tone: str(r.tone) } : {}),
      } as unknown as T);
    }
    out.splice(a.after + 1, 0, ...made);
  }
  const was = fails(base.scenes);
  const now = fails(out);
  if (now.has("COUNT")) return stays("the script is still short");
  const broke = [...now].filter((r) => !was.has(r) && !SOFT_RULES.includes(r));
  if (broke.length) return stays(`the added shots would break ${broke.join(", ")}`);
  return { scenes: out, fixed: [...base.fixed, "COUNT"], still: [...now], why: base.why, inserted: want.map((a) => ({ after: a.after, k: a.k })) };
}

/* ═══════════════════ THE SIXTH FILM, ITEMS 4 AND 5 — THE FILM REMEMBERS WHERE IT IS, AND WHAT IT SHOWED (2026-12-01) ═══════════════════
 * "The Quiet of Bed Nine", watched. (4) Its last shot jumped back to the two SEATED at the nurses' station with their
 * coffee cups, VALENTINA smiling — the shot before had them standing, frightened, the cups gone: the reveal is an edit
 * of the place's FIRST picture (its master — "drawn into the place's own picture"), and only a change or a sighting
 * drawn there (shownAt) ever moved that picture on. (5) The note under the pillow was a small, pale-yellow folded note in
 * its insert; when it was held again it was a BLUE card, then a big yellow sheet: no later picture was ever shown the
 * insert's own picture of it (only a second insert of the SAME words was — the motif).
 * So (4) the film keeps, for each place, the LATEST still it has of the two there (the last frame a shot of the two
 * ended on — never a cut-in's, never a frame that lost one of them), and a fresh picture drawn later in that same visit —
 * the reveal, a sighting, an insert's place, the stretch alone, a re-anchor that would not come — starts from it, not from
 * the master; the reveal is told it is the very next instant, and the faces are held. (5) A thing an insert showed is
 * known by its KEY WORD (the note), and every later picture whose words name it — a single, an over-the-shoulder, a
 * silent close-up, a move, a deed, a second insert — is handed the insert's own picture with "the same note as in the
 * reference picture — the same colour, size and writing". A photographed, staged film with the grammar's beats;
 * `ACTED_CONTINUITY=off`: none of it, every picture exactly as before. */
/** THE SWITCH for both. */
export const continuityOn = (env: Record<string, string | undefined> = process.env): boolean => (env.ACTED_CONTINUITY || "").trim().toLowerCase() !== "off";

/* ---- 4 · THE REVEAL STARTS FROM THE MOMENT BEFORE IT ---- */

/** The latest still of the two in a place: its address, and the shot whose take ended on it. */
export type PlaceStill = { url: string; at: number };
/** WHICH STILL A FRESH PICTURE OF SHOT `i` STARTS FROM — the place's latest still, when it is of THIS visit to the place
 *  (taken at or after `arrived`, the shot the film came there), before this shot, and newer than the latest change or
 *  sighting DRAWN there (`drawnAt`, -1 none — that drawn picture is what the place became, and is kept as it was). ""
 *  when there is none: the caller starts from the drawn picture, else the master, as before. (A film that comes BACK to a
 *  place starts its visit from the place's own picture, as a visit always has — place-state.ts counts since arrival too.) */
export function placeStillAt(still: PlaceStill | null | undefined, o: { i: number; arrived: number; drawnAt: number }): string {
  if (!still || typeof still.url !== "string" || !still.url || !Number.isFinite(still.at)) return "";
  return still.at >= o.arrived && still.at < o.i && still.at > o.drawnAt ? still.url : "";
}
/** …read back off the job after a restart (`ckPlaceLast`): only a still of a shot that is still FINISHED (`before`: the
 *  shots kept) and still on disk. Anything else is not kept — the place then starts from its picture, as before. */
export function placeStillsKept(raw: unknown, o: { before: number; onDisk: (u: string) => boolean }): Record<string, PlaceStill> {
  const out: Record<string, PlaceStill> = {};
  let r: unknown = raw;
  if (typeof r === "string") { try { r = JSON.parse(r); } catch { return out; } }
  if (!r || typeof r !== "object") return out;
  for (const [k, v] of Object.entries(r as Record<string, unknown>)) {
    const s = v as { url?: unknown; at?: unknown } | null;
    if (s && typeof s.url === "string" && typeof s.at === "number" && Number.isInteger(s.at) && s.at >= 0 && s.at < o.before && o.onDisk(s.url)) out[k] = { url: s.url, at: s.at };
  }
  return out;
}
/** WHAT THE REVEAL IS TOLD when it is drawn into the latest still: it is the very next instant — nobody has moved, and
 *  what was put down stays put down (said right after "both people exactly as they are … the same faces, hair and
 *  clothes", which every reveal and a genre's figure begin with — acted-staging.ts → KEEP_FRAME, KEEP_FRAME_PLAIN)… */
export const REVEAL_FROM_NOW = "This photo is the film's moment just before this one, and this is the very next instant: nobody has moved since — whoever stands still stands and whoever sits still sits, each in the same spot on the same side of the frame, every hand holding what it holds; every cup, paper, chair and light stays exactly where it is in this photo, and nothing is put back the way the place first looked.";
export const REVEAL_FROM_NOW_SHORT = "This is the very next instant after this photo: nobody has moved, sat down or stood up, every hand holds what it holds, and every cup, paper and chair stays where it is.";
/** …and, in a horror film, the faces (the sixth film's last shot had her SMILING over her coffee): the fear of the film so
 *  far, held in — FEAR_HELD, the words every frightened picture of the grammar is given. */
export const REVEAL_NOW_FACES = `Nobody smiles — no grin, no teeth. ${FEAR_HELD}`;
const KEPT_AS_THEY_ARE = "with the same faces, hair and clothes.";
/** THE REVEAL'S ASK, DRAWN INTO THE LATEST STILL: the words above put right after the place's keep-the-frame sentence
 *  (at the head, when an ask has none), inside what both editors read (`max` — acted-staging.ts → REVEAL_PICTURE_MAX):
 *  the whole of it; else the short sentence and "nobody smiles"; else the short sentence alone; else the ask as it was
 *  (`said` ""), whose picture is still the right one. `afraid`: a horror film's reveal (never a genre's figure, which may
 *  come in to a smile). "" stays "" — the ending nobody sees asks for no picture. */
export function revealFromNow(ask: string, o: { afraid?: boolean; max: number }): { prompt: string; said: "full" | "short" | "" } {
  if (!ask) return { prompt: ask, said: "" };
  const at = ask.indexOf(KEPT_AS_THEY_ARE);
  const put = (words: string): string => (at >= 0 ? `${ask.slice(0, at + KEPT_AS_THEY_ARE.length)} ${words}${ask.slice(at + KEPT_AS_THEY_ARE.length)}` : `${words} ${ask}`);
  const tries: Array<[string, "full" | "short"]> = [
    [o.afraid ? `${REVEAL_FROM_NOW} ${REVEAL_NOW_FACES}` : REVEAL_FROM_NOW, "full"],
    [o.afraid ? `${REVEAL_FROM_NOW_SHORT} Nobody smiles.` : REVEAL_FROM_NOW_SHORT, "short"],
    [REVEAL_FROM_NOW_SHORT, "short"],
  ];
  for (const [words, said] of tries) { const p = put(words); if (p.length <= o.max) return { prompt: p, said }; }
  return { prompt: ask, said: "" };
}

/* ---- 5 · THE SAME THING, EVERY TIME IT IS SEEN ---- */

/** (what an insert's thing is never carried as: a place's fixtures, a body, the light — a later shot that names "the bed"
 *  is not shown the insert's close-up of the pillow as a reference) */
const NOT_A_PROP = new Set(["thing", "things", "object", "objects", "item", "items", "bed", "beds", "bedside", "door", "doors", "doorway", "window", "windows", "wall", "walls", "floor", "floors", "ceiling", "corridor", "corridors", "hallway", "hallways", "hall", "room", "rooms", "stairs", "staircase", "stairway", "step", "steps", "curtain", "curtains", "blinds", "desk", "desks", "table", "tables", "counter", "chair", "chairs", "sofa", "couch", "sink", "mirror", "light", "lights", "lamp", "shadow", "shadows", "sound", "silence", "dark", "darkness", "hand", "hands", "finger", "fingers", "face", "faces", "eye", "eyes", "ward", "station", "place", "space", "view", "air", "corner", "end", "side", "top", "bottom", "edge", "front", "back", "close", "closeup", "close-up", "shot", "insert"]);
/** the words that lead an insert's thing, before the thing itself: "a", "her", "the old patient's" */
const THING_LEADS = new Set(["the", "a", "an", "her", "his", "their", "its", "my", "your", "our", "this", "that", "these", "those", "one", "some", "two", "three", "same"]);
/** …and the words that come AFTER the thing: where it is, what it reads, what holds it */
const THING_ENDS = new Set(["in", "on", "under", "underneath", "beneath", "below", "above", "over", "at", "by", "beside", "near", "next", "with", "without", "from", "of", "inside", "into", "onto", "against", "behind", "between", "across", "along", "through", "to", "for", "that", "which", "who", "where", "while", "as", "and", "or", "tucked", "lying", "left", "resting", "sitting", "standing", "hanging", "held", "holding", "taped", "pinned", "stuck", "wedged", "placed", "propped", "clipped", "slipped", "lodged", "jammed", "reading", "reads", "showing", "shows", "saying", "says", "scrawled", "marked", "labelled", "labeled", "half", "mounted"]);
/** (how much of a thing — "a scrap of paper", "a set of keys": the thing is what comes after "of") */
const THING_MEASURES = new Set(["set", "pair", "piece", "scrap", "slip", "sheet", "stack", "bundle", "bunch", "pile", "handful", "strip", "roll", "lock"]);
/** (a COLOUR, or a light or a sound the thing gives, said straight AFTER it — "the phone line blinking red on the console", "a
 *  clock glowing green": the key word is the word before them. Only at the END of the thing's words, so "a small blinking light"
 *  is still a light — the repair, 2026-12-02: the live writer's console insert was known as "red", and "the red glow" of a
 *  later close-up was handed that insert's picture) */
const THING_COLOURS = new Set(["red", "green", "blue", "yellow", "white", "black", "orange", "purple", "pink", "grey", "gray", "amber", "silver", "gold", "golden", "brown"]);
const THING_GIVES = new Set(["blinking", "glowing", "flashing", "flickering", "pulsing", "buzzing", "ringing", "vibrating", "humming", "beeping", "ticking", "dangling", "swinging", "lit"]);
/** (…and what is never a thing: "the hospital bed, blanket still shaped like a body, nobody in it" is not a "nobody") */
const NOT_A_THING = new Set([...THING_COLOURS, "nobody", "noone", "nothing", "someone", "somebody", "something", "anyone", "anybody", "anything", "everyone", "everybody", "everything"]);
const thingWords = (s: string): string[] => s.toLowerCase().replace(/[^\p{L}\p{N}\s'’-]/gu, " ").split(/\s+/).map((w) => w.replace(/^['’-]+|['’-]+$/g, "")).filter(Boolean);
const headOfWords = (words: string[]): string => {
  let s = 0, end = words.length;
  for (let round = 0; round < 3; round++) {
    while (s < words.length - 1 && THING_LEADS.has(words[s])) s++;
    end = words.length;
    for (let k = s + 1; k < words.length; k++) if (THING_ENDS.has(words[k])) { end = k; break; }
    if (!(THING_MEASURES.has(words[end - 1] || "") && words[end] === "of" && end + 1 < words.length)) break;
    s = end + 1;
  }
  while (end - 1 > s && (THING_COLOURS.has(words[end - 1]) || THING_GIVES.has(words[end - 1]))) end--;
  const head = (words[end - 1] || "").replace(/['’]s$/, "");
  return head.length >= 3 && !/^\d/.test(head) && !NOT_A_PROP.has(head) && !THING_LEADS.has(head) && !NOT_A_THING.has(head) ? head : "";
};
/** THE THING'S KEY WORD — the noun an insert's thing is: "a small folded note tucked under the pillow" → "note"; "wall
 *  clock reading 2:30" → "clock"; "the bed nine chart clipped to the rail" → "chart"; "a scrap of paper" → "paper". Only
 *  the words before the first comma, colon or dash ("an empty bed, nobody in the frame") — unless they are ONE word, when
 *  the comma may be between two words that describe the thing ("the smooth, undisturbed bedsheet" is a bedsheet): the whole.
 *  "" when it is a fixture of the place or nothing a hand could be shown again (NOT_A_PROP), a colour or a "nobody". */
export function thingHead(thing: unknown): string {
  const parts = noQuotes(one(thing)).split(/[,;:—–(]/);
  const first = thingWords(parts[0]);
  const bare = first.findIndex((w) => !THING_LEADS.has(w));
  return parts.length > 1 && bare >= 0 && first.length - bare === 1 ? headOfWords(thingWords(parts.join(" "))) : headOfWords(first);
}
/** (the noun and its plural: "note" / "notes", "box" / "boxes", "diary" / "diaries") */
const nounWords = (head: string): string => {
  const stem = /(?:x|ch|sh|ss)es$/.test(head) ? head.slice(0, -2) : /ies$/.test(head) ? `${head.slice(0, -3)}y` : /[^s]s$/.test(head) ? head.slice(0, -1) : head;
  return /[^aeiou]y$/.test(stem) ? `${escRe(stem.slice(0, -1))}(?:y|ies)` : `${escRe(stem)}(?:s|es)?`;
};
/** DO THESE WORDS NAME THAT THING? As a thing — "the note", "her crumpled yellow note", "a nurse's note" — never as a
 *  verb ("she notes the time", "JAMAL watches"). */
export function namesThing(words: unknown, head: string): boolean {
  const h = one(head).toLowerCase();
  if (!h) return false;
  return new RegExp(`(?<![\\p{L}\\p{N}])(?:${[...THING_LEADS].join("|")})\\s+(?:[\\p{L}\\p{N}'’-]+\\s+){0,3}${nounWords(h)}(?![\\p{L}\\p{N}])`, "iu").test(one(words));
}
/** The thing an earlier insert showed, as the engine keeps it: the insert's words (thingKey), its key word, its first picture. */
export type ShownThing = { key: string; head: string; url: string };
/** EACH INSERT'S KEY WORD, READ OFF ITS OWN WORDS — by its thingKey. A key has lost its commas, so read off the key "the
 *  hospital bed, blanket still shaped like a body, nobody in it" was a "nobody" (the repair, 2026-12-02): the engine reads the
 *  script's own words once and hands this to thingSeenAgain and motifOf. */
export function insertHeads(scenes: ReadonlyArray<BeatScene | null | undefined>): Record<string, string> {
  const out: Record<string, string> = {};
  for (const s of scenes) { const key = beatOf(s) === "insert" ? thingKey(s?.thing) : ""; if (key && !(key in out)) out[key] = thingHead(s?.thing); }
  return out;
}
/** (a key's key word: the one read off its insert's own words, else off the key itself) */
const headOfKey = (key: string, heads?: Readonly<Record<string, string>> | null): string => (heads && Object.prototype.hasOwnProperty.call(heads, key) ? heads[key] : thingHead(key));
/** THE THING THESE WORDS SHOW AGAIN — of the things the film's inserts have shown so far (`shown`: thingKey → its first
 *  picture, in the order they were drawn), the first whose key word the words name. null: none. `heads`: insertHeads. */
export function thingSeenAgain(shown: Readonly<Record<string, string>>, words: unknown, heads?: Readonly<Record<string, string>> | null): ShownThing | null {
  for (const [key, url] of Object.entries(shown || {})) {
    const head = headOfKey(key, heads);
    if (url && head && namesThing(words, head)) return { key, head, url };
  }
  return null;
}
/** THE SECOND INSERT OF A THING IS DRAWN FROM THE FIRST — by its words (the motif: thingKey), else by its key word: the
 *  insert of "a small folded note tucked under the pillow" is the first picture of "the crumpled note in a hand". */
export function motifOf(shown: Readonly<Record<string, string>>, thing: unknown, heads?: Readonly<Record<string, string>> | null): ShownThing | null {
  const key = thingKey(thing);
  const head = thingHead(thing);
  if (key && shown?.[key]) return { key, head, url: shown[key] };
  if (!head) return null;
  for (const [k, url] of Object.entries(shown || {})) if (url && headOfKey(k, heads) === head) return { key: k, head, url };
  return null;
}
/** HOW MANY PICTURES A DRAWN SHOT IS HANDED (image-generation.server.ts → renderDrawnShot keeps the scene and the first two
 *  after it: `.slice(0, 3)`) — tests/acted-continuity.test.ts holds the two together. */
export const DRAWN_SHOT_REFS = 3;
/** WHERE THE THING'S PICTURE GOES among a drawn shot's pictures: after the ones it already has (the scene is picture 1;
 *  a picture that is not there is not counted — renderDrawnShot drops it), and its number there; `n` 0 and the list as
 *  it was when there is no room — a face is never pushed out for a thing. */
export function withThingRef(designUrls: ReadonlyArray<string | null | undefined>, thingUrl: string | null | undefined, most = DRAWN_SHOT_REFS): { designUrls: Array<string | null | undefined>; n: number } {
  const have = designUrls.filter((u) => !!u).length;
  if (!thingUrl || 1 + have + 1 > most) return { designUrls: [...designUrls], n: 0 };
  return { designUrls: [...designUrls, thingUrl], n: 1 + have + 1 };
}
/** …and what the picture is told of it (`where`: "reference image 3", "the SECOND image"): where it shows, it is THAT one
 *  — the same colour, size and writing (a thing that reads a time keeps its look; what it reads may differ) — and nothing
 *  else of that picture (the pillow, the bed) comes in. Never a quotation mark. */
export function sameThingNote(head: string, where: string, o: { reads?: boolean } = {}): string {
  const h = noQuotes(one(head)).toLowerCase();
  const w = noQuotes(one(where));
  if (!h || !w) return "";
  return `Where the ${h} shows in this picture, it is the same ${h} as in ${w} — the same colour, size and ${o.reads ? "shape; only what it reads may differ" : "writing"} — never a different one; nothing else of ${w} comes into this picture.`;
}

/* ═══════════════════ THE LIVE LAB, READ AS A VIEWER — ROUND 5 (2026-12-02) ═══════════════════
 * Five scripts the LIVE writer wrote on build e7bdad7f through the customer's Horror room (the writer lab's live-after/: the
 * nurse idea at 13 shots twice — the second rendered as the seventh film — and at 4; the house idea at 8; the hotel idea at 8).
 * The engine's hold asked nothing of four of them. Read as a viewer, they still had:
 *   1 · the hotel plan's LAST act shows "a GUEST, an elderly man in a buttoned nightshirt" — and its cast was only the two, so the
 *       film had no figure and ended on a phone off the hook: the entry is made from the plan's own words (planFigureCast);
 *   2 · an eight-shot horror film that opens on a spoken line (heldFaults R8);
 *   3 · one insert in thirteen shots, the idea's 2:30 never on a clock, its note never shown close (clockAtTurn; CLOCK, FOUND and
 *       INSERTS; insertsOwned, told to each scene);
 *   4 · the figure written as an INSERT (personInserts: a hold, the figure far and dark);
 *   5 · "Almost nine o'clock check" (bed NINE taken for the hour), "Three a.m. silence" before a 2:30 clock (timesHeld);
 *   6 · "watching that corner" held as pointing away when its own picture looks through the open door at it (pointsInView);
 *   7 · "So why is it just standing open like that." (questionsAsked);
 *   8 · "There's nothing under here" over a hand pulling a note out from under the pillow (deniesPicture; DENIES).
 * All pure (tests/acted-writer-round5.test.ts). ACTED_SCRIPT_TRUTH=off (scriptTruthOn) — or ACTED_GRAMMAR=off — none of it. */

/** THE SWITCH for all of round 5. */
export const scriptTruthOn = (env: Record<string, string | undefined> = typeof process !== "undefined" ? process.env : {}): boolean => (env.ACTED_SCRIPT_TRUTH || "").trim().toLowerCase() !== "off";

/* ---- 1 · THE IDEA'S OWN FIGURE, BY ITS ROLE ---- */

/** The roles an idea's own figure goes by — somebody (or a doll, a mannequin) who is not one of the two. */
const ROLE_FIGURES = ["guest", "caller", "listener", "tenant", "lodger", "visitor", "passenger", "hitchhiker", "neighbour", "neighbor", "stranger", "intruder", "child", "kid", "girl", "boy", "baby", "doll", "mannequin", "patient", "woman", "man", "lady", "figure", "nun", "priest", "clown", "scarecrow", "twin"];
/** (things that come in a set: "the mannequins have moved") */
const SET_FIGURES = new Set(["doll", "mannequin", "clown", "scarecrow"]);
/** (a role said with a count is the cast's: "two nurses", "one guest of the two") */
const COUNTED_BEFORE = /(?<![\p{L}])(?:two|one|both|each|other|three|four|pair of)\s+(?:[\p{L}'’-]+\s+){0,2}$/iu;
/** THE IDEA'S OWN FIGURE, by the role it names it with — the first of ROLE_FIGURES said in its trouble (after its setup), never
 *  one the setup has (the two's own role) or one said with a count. "a guest keeps calling the front desk…" → "guest". "" none. */
export function ideaFigureWord(idea: unknown): string {
  const text = one(idea);
  const colon = text.indexOf(":");
  const setup = colon > 0 ? text.slice(0, colon) : "";
  const rest = colon > 0 ? text.slice(colon + 1) : text;
  let at = Infinity, word = "";
  for (const w of ROLE_FIGURES) {
    if (wordIn(setup, w)) continue;
    const re = new RegExp(`(?<![\\p{L}\\p{N}])${escRe(w)}${SET_FIGURES.has(w) ? "s?" : ""}(?:['’]s)?(?![\\p{L}\\p{N}])`, "giu");
    for (let m = re.exec(rest); m; m = re.exec(rest)) {
      if (COUNTED_BEFORE.test(rest.slice(Math.max(0, m.index - 30), m.index))) continue;
      // (…nor a role's word said as a thing's — "the BABY MONITOR keeps picking up a woman humming": the woman is the figure, and the
      //  baby was cast as it. "the woman's house" is still hers. Round 5's repair — acted-staging.ts → ROLE_AS_THING_WORDS)
      if (!/['’]s$/.test(m[0]) && ROLE_THING_NEXT.test(rest.slice(m.index + m[0].length))) continue;
      if (m.index < at) { at = m.index; word = w; }
      break;
    }
  }
  return word;
}
const ROLE_THING_NEXT = new RegExp(`^\\s+(?:${ROLE_AS_THING_WORDS})(?![\\p{L}])`, "iu");
/** THE LOOK a plan's words give a figure: what is said of it straight after it ("a GUEST, an elderly man in a buttoned
 *  nightshirt, standing…" → "an elderly man in a buttoned nightshirt"), else the words before it ("a thin, upright figure"). */
export function figureLookIn(words: unknown, word: string): string {
  const w = one(words);
  const m = new RegExp(`(?<![\\p{L}])(?:an?|the|that|this|one)\\s+((?:[\\p{L}'’-]+,?\\s+){0,3}?)${escRe(word)}s?(?![\\p{L}])`, "iu").exec(w);
  if (!m) return "";
  const appo = /^\s*[,—–]\s*((?:an?|the)\s+[^,.;:!?—–]{3,120})/iu.exec(w.slice(m.index + m[0].length));
  if (appo) return noQuotes(appo[1]).replace(/\s+(?:who|that|which|standing|sitting|stands|sits|waiting|watching|staring)\b[\s\S]*$/i, "").trim();
  const mods = one(m[1]).replace(/,\s*$/, "");
  return mods ? noQuotes(`${/^[aeiou]/i.test(mods) ? "an" : "a"} ${mods} ${word}`) : "";
}
/** A LONG FILM'S PLAN THAT SHOWS THE IDEA'S OWN FIGURE AT ITS END AND CASTS ONLY THE TWO (the hotel plan: "they turn to see a
 *  GUEST, an elderly man in a buttoned nightshirt, standing perfectly still at the far end of the hallway" — and "cast" the two):
 *  FIGURE_PLAN's "whenever the film's ENDING SHOWS somebody … that one IS the third cast entry", kept in code with no extra ask —
 *  the entry is made from the plan's OWN words: the idea's role as its name ("THE GUEST"), and the look its last act gives it.
 *  Every scene is then told it, and figureEntryOf, partsFigure and the treatment's `figure` and `cast` read it as the figure.
 *  `added`: the entry ("" — the plan as it came: it has a figure, or its last act shows none of the idea's). */
export function planFigureCast<P extends { cast: string[]; parts: ReadonlyArray<{ where?: string; what?: string }> }>(plan: P, o: { chosen: ReadonlyArray<string | null | undefined>; idea: unknown }): { plan: P; added: string } {
  const parts = Array.isArray(plan.parts) ? plan.parts : [];
  const ending = one(parts[parts.length - 1]?.what);
  if (!ending || !Array.isArray(plan.cast) || plan.cast.length < 2 || figureEntryOf(plan.cast, o.chosen, { ending, idea: o.idea })) return { plan, added: "" };
  const word = ideaFigureWord(o.idea);
  if (!word || !figureSeenIn(ending, word)) return { plan, added: "" };
  const look = figureLookIn(ending, word).slice(0, 160).replace(/[\s,;]+$/, "");
  const entry = `THE ${word.toUpperCase()}${look ? `, ${look}` : ""}`;
  return { plan: { ...plan, cast: [...plan.cast, entry] }, added: entry };
}

/* ---- 5 · EVERY HOUR AGREES ---- */

/** A time as a line or an idea says it — where, and what it is (`h` 0–23 as said, `half` its am/pm when said). */
export type SaidTime = { at: number; end: number; text: string; h: number; m: number; half: "am" | "pm" | ""; form: "digits" | "words" | "oclock" | "ampm" | "part" | "past" | "named"; hour: string; suffix: string };
const HOUR_TOKEN = "(\\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)";
const hourOf = (w: string): number => { const x = w.toLowerCase(); return /^\d+$/.test(x) ? Number(x) : NUMBER_WORDS.indexOf(x); };
const MINUTE_OF: Record<string, number> = { "oh five": 5, ten: 10, fifteen: 15, twenty: 20, "twenty five": 25, thirty: 30, "thirty five": 35, forty: 40, "forty five": 45, fifty: 50, "fifty five": 55 };
const MINUTE_SAID: Record<number, string> = { 5: "oh-five", 10: "ten", 15: "fifteen", 20: "twenty", 25: "twenty-five", 30: "thirty", 35: "thirty-five", 40: "forty", 45: "forty-five", 50: "fifty", 55: "fifty-five" };
/** (a number that counts something is no hour: "nine thirty-year-olds", "two fifteen minutes later") */
const NOT_AN_HOUR_AFTER = /^\s+(?:minutes?|mins?|seconds?|secs?|hours?|days?|nights?|weeks?|months?|years?|times|percent|feet|foot|metres?|meters?|miles?|people|of|more|and|or)\b/i;
/** EVERY TIME SAID IN THESE WORDS — "2:30", "two-thirty", "nine o'clock", "Three a.m.", "three in the morning", "half past two",
 *  "midnight" — in order. Nothing else: "bed nine", "nine years", "two of us" are not times. */
export function timesIn(text: unknown): SaidTime[] {
  const t = one(text);
  const out: SaidTime[] = [];
  const take = (re: RegExp, make: (m: RegExpExecArray) => Omit<SaidTime, "at" | "end" | "text"> | null): void => {
    for (let m = re.exec(t); m; m = re.exec(t)) {
      const at = m.index, end = m.index + m[0].length;
      if (out.some((x) => at < x.end && end > x.at)) continue;
      const got = make(m);
      if (got && got.h >= 0 && got.h <= 24 && got.m >= 0 && got.m < 60) out.push({ at, end, text: m[0], ...got });
    }
  };
  // three in the morning · nine o'clock at night
  // (never "tonight": "Just the ONE TONIGHT, and now she's gone" counts patients — round 5's repair; "nine o'clock tonight" is still
  //  nine o'clock, below)
  take(new RegExp(`(?<![\\p{L}\\d])${HOUR_TOKEN}((?:\\s+o['’]?\\s?clock)?\\s+(in the morning|at night|in the evening|in the afternoon))(?![\\p{L}])`, "giu"),
    (m) => { const h = hourOf(m[1]); const p = m[3].toLowerCase(); return { h, m: 0, half: p === "in the morning" || (p === "at night" && h < 6) ? "am" : "pm", form: "part", hour: m[1], suffix: m[2] }; });
  // Three a.m. · 2:30 am
  take(new RegExp(`(?<![\\p{L}\\d:])${HOUR_TOKEN}(?::(\\d{2}))?(\\s*([ap])\\.?\\s?m(?![\\p{L}])\\.?)`, "giu"),
    (m) => ({ h: hourOf(m[1]), m: m[2] ? Number(m[2]) : 0, half: m[4].toLowerCase() === "a" ? "am" : "pm", form: "ampm", hour: m[1], suffix: m[3] }));
  // nine o'clock
  take(new RegExp(`(?<![\\p{L}\\d])${HOUR_TOKEN}(\\s+o['’]?\\s?clock)(?![\\p{L}])`, "giu"), (m) => ({ h: hourOf(m[1]), m: 0, half: "", form: "oclock", hour: m[1], suffix: m[2] }));
  // half past two · quarter to three · ten past nine
  take(new RegExp(`(?<![\\p{L}])(half|quarter|twenty|ten|five|twenty-five)\\s+(past|after|to|till)\\s+${HOUR_TOKEN}(?![\\p{L}\\d])`, "giu"), (m) => {
    const k = m[1].toLowerCase(); const mins = k === "half" ? 30 : k === "quarter" ? 15 : k === "twenty-five" ? 25 : k === "twenty" ? 20 : k === "ten" ? 10 : 5;
    const h = hourOf(m[3]); const to = /^(?:to|till)$/i.test(m[2]);
    return { h: to ? (h + 11) % 12 || 12 : h, m: to ? 60 - mins : mins, half: "", form: "past", hour: m[3], suffix: "" };
  });
  // 2:30
  take(/(?<![\d:])(\d{1,2}):(\d{2})(?!\d)/g, (m) => ({ h: Number(m[1]), m: Number(m[2]), half: "", form: "digits", hour: m[1], suffix: "" }));
  // two-thirty · nine fifteen
  take(/(?<![\p{L}\d-])(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)[- ](oh[- ]five|ten|fifteen|twenty(?:[- ]five)?|thirty(?:[- ]five)?|forty(?:[- ]five)?|fifty(?:[- ]five)?)(?![\p{L}\d-])/giu, (m) => {
    if (NOT_AN_HOUR_AFTER.test(t.slice(m.index + m[0].length))) return null;
    return { h: hourOf(m[1]), m: MINUTE_OF[m[2].toLowerCase().replace(/-/g, " ")] ?? -1, half: "", form: "words", hour: m[1], suffix: "" };
  });
  take(/(?<![\p{L}])(midnight|noon|midday)(?![\p{L}])/giu, (m) => (m[1].toLowerCase() === "midnight" ? { h: 0, m: 0, half: "", form: "named", hour: "", suffix: "" } : { h: 12, m: 0, half: "pm", form: "named", hour: "", suffix: "" }));
  return out.sort((a, b) => a.at - b.at);
}
/** WHERE A TIME FALLS IN A NIGHT, in minutes from midnight: an hour said with no am/pm from six to eleven is the evening before
 *  (nine o'clock comes before 2:30), one to five the small hours; "midnight" is 0. */
export const nightKey = (x: { h: number; m: number; half?: string }): number => {
  let h = x.h % 12;
  if (x.half === "pm") h += 12;
  const k = x.half ? (h >= 12 ? h - 24 : h) : (h >= 6 ? h - 12 : h);
  return k * 60 + x.m;
};
/** WHERE A TIME FALLS AROUND THE IDEA'S OWN TIME — what every clock and line is held to (THE OVERFIT AUDIT, 2026-12-06 — §4.4, the
 *  owner: "millions of films made with all realms of generations and requests"). nightKey reads every hour as a NIGHT's: "dinner at
 *  six" put a 5:45 clock AFTER six (five is the small hours), so it was "mended" to 5:59 and "It's almost six" after it was sent
 *  back as a fault. An idea whose time IS in the small hours (midnight to six) keeps nightKey exactly; any other time is read on
 *  the clock face around it — up to six hours before it is before it, the rest after (with a.m./p.m. on both, around the day) —
 *  and keeps nightKey's own number for the idea's time itself, so every offset from it (clockAtTurn's `by`) is unchanged. */
export const storyKey = (x: { h: number; m: number; half?: string }, t: { h: number; m: number; half?: string } | null | undefined): number => {
  if (!t) return nightKey(x);
  const kt = nightKey(t);
  if (kt >= 0 && kt < 360) return nightKey(x);
  const day = !!x.half && !!t.half;
  const span = day ? 1440 : 720;
  const at = (y: { h: number; m: number; half?: string }): number => ((y.h % 12) + (day && y.half === "pm" ? 12 : 0)) * 60 + y.m;
  return kt + (((((at(x) - at(t)) % span) + span + span / 2) % span) - span / 2);
};
/** THE IDEA'S TIME ("At 2:30 one nurse finds…" → 2:30) — null when it names none. */
export function ideaTime(idea: unknown): SaidTime | null {
  return timesIn(idea)[0] || null;
}
/** …as a clock shows it: "2:30". */
export const clockReads = (x: { h: number; m: number }): string => `${x.h % 12 || 12}:${String(x.m).padStart(2, "0")}`;
/** …and as a line says it: "two-thirty", "nine o'clock". */
export function timeSpoken(x: { h: number; m: number }): string {
  const h = x.h % 12 || 12;
  return x.m === 0 ? `${NUMBER_WORDS[h]} o'clock` : MINUTE_SAID[x.m] ? `${NUMBER_WORDS[h]}-${MINUTE_SAID[x.m]}` : clockReads(x);
}
/** (words that have a time only coming — "ticking toward 2:30", "almost two-thirty": the time has not happened there yet) */
const NEARING = /(?:toward|towards|until|till|before|nearly|almost|near|approaching|close to|by)\s+(?:the\s+|her\s+|his\s+|their\s+)?$/i;
// (…read around the idea's own time — storyKey, the overfit audit §4.4)
const happensIn = (text: string, t: SaidTime): boolean => timesIn(text).some((x) => storyKey(x, t) === nightKey(t) && !NEARING.test(text.slice(Math.max(0, x.at - 22), x.at)));
/** THE TURN — the shot the idea's time HAPPENS in: the first shot of the plan's part whose "what" has it happen ("she goes in at
 *  2:30", "for her 2:30 check" — never "the clock ticking toward 2:30"), else the first shot whose line says it. -1: the idea
 *  names no time, or nothing says where it comes. `acts`: a long film's parts, with how many shots each came back with. */
export function turnOf(scenes: ReadonlyArray<{ caption?: string | null } | null | undefined>, o: { idea: unknown; acts?: ReadonlyArray<{ what?: string | null; scenes?: number | null } | null | undefined> | null }): number {
  const t = ideaTime(o.idea);
  if (!t || !scenes.length) return -1;
  let from = 0;
  for (const a of o.acts || []) {
    if (happensIn(one(a?.what), t)) return Math.min(from, scenes.length - 1);
    from += Math.max(0, Math.round(Number(a?.scenes) || 0));
  }
  return scenes.findIndex((s) => happensIn(lineOfCaption(s?.caption), t));
}
/** A time said AS another one: in its own form ("Three a.m." → "Two a.m."; "three in the morning" → "two in the morning"). */
function timeSaidAs(x: SaidTime, to: { h: number; m: number }): string {
  const h = to.h % 12 || 12;
  const hourWord = /^\d+$/.test(x.hour) ? String(h) : NUMBER_WORDS[h];
  let s: string;
  if (x.form === "ampm") s = `${hourWord}${to.m ? `:${String(to.m).padStart(2, "0")}` : ""}${x.suffix}`;
  else if (x.form === "part") s = `${to.m ? timeSpoken(to) : hourWord}${x.suffix.replace(/^\s+o['’]?\s?clock/i, "")}`;
  else if (x.form === "oclock" && !to.m) s = `${hourWord}${x.suffix}`;
  else if (x.form === "digits") s = clockReads(to);
  else s = timeSpoken(to);
  return /^\p{Lu}/u.test(x.text) ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}
/** (round 5's repair — a time still to come: what its clause says before it — "NEXT check is at three a.m.", "I'LL take", "DUE at") */
const TIME_AHEAD = /\b(?:next|will|won['’]t|gonna|going to|due|later|tomorrow|planned|scheduled)\b|['’]ll\b/i;
/** (…or what the time is FOR, said straight after it: "the three o'clock ROUND", "four a.m. MEDS") */
const TIME_FOR = /^\s+(?:rounds?|checks?|meds|medication|medicine|dose|doses|shift|appointment|visit|feeds?|feeding|bus|train|meeting|alarm)\b/i;
/** (…and a claim of the time NOW, said straight before it: "It's only two o'clock", "it is already", "now") */
const TIME_NOW = /(?:it['’]s|it is|now|already)\s+(?:only\s+|just\s+|almost\s+)?$/i;
/** EVERY HOUR A LINE SAYS AGREES WITH THE IDEA'S TIME AND THE STORY'S ORDER — in code, the words around it kept:
 *   · a number the idea gives a room or a bed said as an hour ("Almost nine o'clock check" in a film of bed nine and 2:30) is
 *     the idea's time ("Almost two-thirty check");
 *   · before the turn (turnOf), an hour later than the idea's ("Three a.m. silence" before 2:30) is the hour before it ("Two a.m.
 *     silence"); after the turn, an hour earlier than it is the idea's — never "until three" (a time to come), and after the turn
 *     never "since midnight" (a time gone).
 *  Nothing else changes; an idea with no time: nothing. `changed`: what was, and what is now, by shot (0-based).
 *  ROUND 5'S REPAIR (2026-12-02 — the review read it on correct lines): an hour is changed only where it is wrong NOW. The room's
 *  number only in the shot before the turn and the turn's own ("Almost nine o'clock check" — never "since nine o'clock", "my shift
 *  ends at nine o'clock" hours earlier); before the turn never a time still to come ("NEXT check is at three a.m.", "I'LL take the
 *  three o'clock ROUND", "meds DUE at four"); after it only a claim of the time now ("It's only two o'clock" — never "I checked her
 *  at midnight", "the midnight round"). */
export function timesHeld<T extends { caption?: string | null }>(scenes: ReadonlyArray<T>, o: { idea: unknown; turn?: number }): { scenes: T[]; changed: Array<{ at: number; was: string; now: string }> } {
  const t = ideaTime(o.idea);
  const changed: Array<{ at: number; was: string; now: string }> = [];
  if (!t) return { scenes: scenes.slice(), changed };
  const ids = threatWordsOf(o.idea).ids;
  const kt = nightKey(t);
  // (the story's order is a NIGHT's — an idea set by day, "at 3 p.m.", is held only to its room's number never being the hour)
  const night = !t.half || (t.half === "pm" && t.h % 12 >= 6) || (t.half === "am" && t.h % 12 < 6);
  const turnSaid = Number.isFinite(Number(o.turn)) ? Math.round(Number(o.turn)) : -1;
  const turn = night ? turnSaid : -1;
  const out = scenes.map((s, i) => {
    const cap = one(s?.caption);
    if (!cap || wordless(cap)) return s;
    const m = /^([^:]{1,40}:\s*)([\s\S]*)$/.exec(cap);
    const head = m ? m[1] : "";
    const line = m ? m[2] : cap;
    let now = line;
    for (const x of timesIn(line).reverse()) {
      const before = line.slice(Math.max(0, x.at - 14), x.at);
      // (round 5's repair: the clause the time is said in, up to it — and the words straight after it)
      const clause = line.slice(0, x.at).split(/[,.;:!?—–]/).pop() || "";
      const after = line.slice(x.end);
      const k = storyKey(x, t); // (around the idea's own time — the overfit audit, §4.4)
      let to: { h: number; m: number } | null = null;
      // (an hour of another day is no hour of this night: "nine o'clock tomorrow", "at three last night")
      if (/^\s*,?\s*(?:tomorrow|yesterday|last\b|next\b|the next|the other|ago\b|on (?:mon|tues|wednes|thurs|fri|satur|sun)day)/i.test(line.slice(x.end, x.end + 20))) continue;
      const roomHour = x.form !== "named" && x.form !== "past" && x.h % 12 !== t.h % 12 && (ids.includes(String(x.h)) || ids.includes(NUMBER_WORDS[x.h] || "-"));
      if (roomHour && turnSaid >= 0 && i >= turnSaid - 1 && i <= turnSaid && !/(?:since|until|till|from)\s+$/i.test(before) && !TIME_AHEAD.test(clause)) to = t;
      else if (/(?:until|till|by|before|after)\s+$/i.test(before)) to = null;
      else if (turn >= 0 && i < turn && k > kt) to = TIME_AHEAD.test(clause) || TIME_FOR.test(after) ? null : t.m > 0 ? { h: t.h, m: Math.min(x.m, t.m) } : { h: (t.h + 11) % 12 || 12, m: x.m };
      else if (turn >= 0 && i > turn && k < kt && TIME_NOW.test(line.slice(Math.max(0, x.at - 24), x.at))) to = t;
      if (!to) continue;
      const said = to === t && (x.form === "oclock" || x.form === "words" || x.form === "named" || x.form === "part") ? (() => { const w = timeSpoken(t); return /^\p{Lu}/u.test(x.text) ? w.charAt(0).toUpperCase() + w.slice(1) : w; })() : timeSaidAs(x, to);
      now = `${now.slice(0, x.at)}${said}${now.slice(x.end)}`;
    }
    if (now === line) return s;
    changed.push({ at: i, was: line, now });
    return { ...s, caption: `${head}${now}` };
  });
  return { scenes: out, changed };
}
/** (round 5's repair — a CLOCK insert's own key word is a clock or a watch, or a part of one: "the clock's face", "the station clock's
 *  red digits". Never a thing that only has the word: "the porcelain doll on the sill, its glass eyes seeming to WATCH the bed" was set
 *  to read 2:30, and its picture drawn with a time on it.) */
const CLOCK_HEAD = /^(?:clocks?|watch(?:es)?|wristwatch(?:es)?|timepieces?|faces?|hands?|dials?|digits?|numbers?|numerals?|displays?|readouts?|screens?)$/;
const clockThing = (thing: unknown): boolean => { const t = one(thing); if (!CLOCKLIKE.test(t)) return false; const h = thingHead(t); return !h || CLOCK_HEAD.test(h); };
/** THE CLOCK AT THE TURN READS THE IDEA'S TIME (the seventh film's station clock had no "reads", and was drawn at 2:28): the last
 *  clock insert at or before the turn, three shots back at most, reads it exactly; a clock insert before the turn that reads
 *  later is a minute before it, one after the turn that reads earlier a minute after it. `changed`: by shot (0-based).
 *  (ROUND 6b — ACTED_CLOCK_STORY, clockStoryOn: the clock agrees with the story. "The Pillow's Cold Note" showed the same station
 *  clock at 2:30 in shot 4 — BEFORE the turn — and again in shot 7, "its red digits changed since last shown", with "It's almost
 *  half past" said between them. When a clock comes just AFTER the turn (the shot after it, or — round 6b's repair — the one after
 *  that) and one came before it, and a line between them says the time is still coming, or it is the same clock (the same place)
 *  reading the idea's time again and no line between them says it IS that time, the LATER one is the
 *  turn's: it reads the idea's time, and the one before reads earlier — what a line after it says the time is ("It's 2:15"), else
 *  five minutes before when a line says it is nearly come ("almost half past" → 2:25), else a quarter of an hour before. Any
 *  clock before the turn's that reads the idea's time or later reads earlier the same way; a clock shown again after it reads
 *  later than the one before it. Off: exactly as round 5 left it.) */
export function clockAtTurn<T extends { beat?: string | null; thing?: string | null; reads?: string | null; visual?: string | null }>(scenes: ReadonlyArray<T>, o: { idea: unknown; turn: number; env?: Record<string, string | undefined> }): { scenes: T[]; changed: number[] } {
  const t = ideaTime(o.idea);
  const out = scenes.slice();
  const changed: number[] = [];
  if (!t || !(o.turn >= 0)) return { scenes: out, changed };
  const kt = nightKey(t);
  const isClock = (s: T | undefined): boolean => !!s && one(s.beat).toLowerCase() === "insert" && clockThing(s.thing);
  // (…and its VISUAL says what it now reads — "A red-digit clock … reads 2:29" beside a reading of 2:30 is two times told to one picture)
  // (round 5's repair: …also when it had no reading, or the right one, and its VISUAL says another time — "reads 2:28" was told to the
  //  picture beside "It reads exactly 2:30")
  const set = (i: number, reads: string): void => {
    const was = readsOf(out[i]?.reads);
    const visual = one(out[i]?.visual);
    // (the picture's own time by what it reads: "its hands at half past two" IS 2:30, and stays as it is)
    const shown = timesIn(visual)[0];
    const said = was && visual.includes(was) ? was : shown && clockReads(shown) !== reads ? shown.text : "";
    const redraw = !!said && said !== reads;
    if (was === reads && !redraw) return;
    out[i] = { ...out[i], reads, ...(redraw ? { visual: visual.split(said).join(reads) } : {}) };
    changed.push(i);
  };
  let at = -1;
  for (let i = Math.min(o.turn, out.length - 1); i >= Math.max(0, o.turn - 3); i--) if (isClock(out[i])) { at = i; break; }
  // (round 6b: the clock just after the turn is the turn's, when the story says the one before came too early — clockStoryOn)
  const story = clockStoryOn(o.env);
  let before = -1;
  // (the repair of round 6b: the first clock one OR two shots after the turn — "almost half past", the turn, her walk in, room
  //  nine's clock at 2:30 — truthFaults' CLOCK takes it there too, with the switch on)
  const post = story ? ([o.turn + 1, o.turn + 2].find((i) => i < out.length && isClock(out[i])) ?? -1) : -1;
  if (story && at >= 0 && post >= 0 && clockTooEarly(out, { idea: o.idea, pre: at, post })) { before = at; at = post; }
  if (at >= 0) set(at, clockReads(t));
  const by = (d: number): { h: number; m: number } => { const k = (((kt + d) % 720) + 720) % 720; return { h: Math.floor(k / 60) || 12, m: k % 60 }; };
  if (story) {
    clockStory(out, { idea: o.idea, turn: o.turn, at, before, set: (i, x) => set(i, clockReads(x)), by });
    return { scenes: out, changed };
  }
  out.forEach((s, i) => {
    if (i === at || !isClock(s)) return;
    const r = timesIn(readsOf(s.reads))[0];
    if (!r) return;
    if (i < o.turn && storyKey(r, t) > kt) set(i, clockReads(by(-1)));
    else if (i > o.turn && storyKey(r, t) < kt) set(i, clockReads(by(1)));
  });
  return { scenes: out, changed };
}

/* ---- 3 · THE INSERTS THE IDEA IS OWED ---- */

/** A horror film this long has at least two inserts (HORROR_RHYTHM: "A film of EIGHT shots or more has at least TWO inserts"). */
export const INSERTS_FROM_SHOTS = 8;
/** What an idea may have the two FIND — a thing a hand can hold up to the camera. */
const FINDABLE = ["note", "letter", "envelope", "photo", "photograph", "polaroid", "key", "phone", "diary", "journal", "locket", "ring", "necklace", "tape", "cassette", "card", "drawing", "map", "book", "toy", "shoe", "glove", "watch", "badge", "wristband"];
/** (a thing the film calls by another word is the same thing: the idea's note is the letter in her hand) */
const FOUND_SAME: Record<string, string[]> = {
  note: ["note", "letter", "paper", "page", "slip", "message"], letter: ["letter", "note", "envelope", "paper"], envelope: ["envelope", "letter"],
  photo: ["photo", "photograph", "picture", "polaroid"], photograph: ["photograph", "photo", "picture", "polaroid"], polaroid: ["polaroid", "photo", "photograph"],
  phone: ["phone", "receiver", "handset", "cellphone", "mobile"], diary: ["diary", "journal", "notebook"], journal: ["journal", "diary", "notebook"], tape: ["tape", "cassette"], cassette: ["cassette", "tape"],
};
/** THE THING THE IDEA HAS FOUND ("…and a note under the pillow" → "note") — said as a thing, in its trouble. "" none. */
export function ideaObject(idea: unknown): string {
  const text = one(idea);
  const colon = text.indexOf(":");
  const rest = colon > 0 ? text.slice(colon + 1) : text;
  let at = Infinity, word = "";
  for (const w of FINDABLE) {
    const k = thingNamedAt(rest, w);
    if (k >= 0 && k < at) { at = k; word = w; }
  }
  return word;
}
/** WHERE THESE WORDS FIRST NAME THAT THING AS A THING — its own key word (thingHead), never a verb: "the shelf turns to WATCH them"
 *  is no watch (the shelf's words end at "to"); "his old watch", "a folded note" are. -1 none. (Round 5's repair: three ideas where
 *  something turns to watch the two asked the film to show "The two sisters watch" close, with nobody in the frame.) */
function thingNamedAt(words: unknown, w: string): number {
  const text = one(words);
  const re = new RegExp(`(?<![\\p{L}\\p{N}])(?:${[...THING_LEADS].join("|")})\\s+(?:[\\p{L}\\p{N}'’-]+\\s+){0,3}?${nounWords(w)}(?![\\p{L}\\p{N}])`, "giu");
  const own = new RegExp(`^${nounWords(w)}$`, "iu");
  for (let m = re.exec(text); m; m = re.exec(text)) {
    if (own.test(thingHead(m[0]))) return m.index;
    re.lastIndex = m.index + 1;
  }
  return -1;
}
/** a VISUAL in which somebody comes in */
const ARRIVES = /\b(?:steps?|stepping|comes?|coming|walks?|walking|hurries|hurrying|rushes|rushing|bursts?|bursting|runs?|running)\s+(?:back\s+)?(?:in|into|through the door)\b|\b(?:arrives?|arriving|enters?|entering|joins?|joining)\b/i;
/** the words a shot's VISUAL has the two handle or find a thing with — what an insert of it may show */
const HANDLED = /\b(?:(?:finds?|found|finding|holds?|holding|held|lifts?|lifting|lifted|picks?\s+up|picking\s+up|pulls?|pulling|pulled|unfolds?|unfolding|unfolded|opens?|opening|flips?|flipping|touch(?:es|ing)?|taps?|tapping|drags?|dragging|checks?|checking|scans?|scanning|reads?|reading|reach(?:es|ing)?\s+(?:for|toward|towards)|sets?\s+down|setting\s+down|catches|catching|lands?\s+on)\s+(?:out\s+|up\s+|open\s+)?|(?:runs?|running|ran|slides?|sliding|slid|presses?|pressing|pressed|rests?|resting|sweeps?|sweeping|shines?|shining|points?|pointing)\s+(?:his|her|their|a|the)\s+(?:hand|hands|fingers?|palm|flashlight|torch|light|beam)\s+(?:over|along|across|on|onto|against|to|at|under)\s+)((?:a|an|the|her|his|their)\s+[^,.;:!?]{2,60})/iu;
/** what a VISUAL handles, as an insert's "thing" might say it ("the lock plate on the open door") — "" none */
const handledIn = (visual: unknown): string => {
  const m = HANDLED.exec(one(visual));
  return m ? noQuotes(m[1]).replace(/\s+(?:and|as|while|then|but|before|until|so|with)\s[\s\S]*$/i, "").split(/\s+/).slice(0, 10).join(" ") : "";
};
/** THE INSERTS, THE OPENING HOLD AND A LINE TRUE TO ITS PICTURE — what heldFaults holds with `truth` (round 5), each with what the
 *  one rewrite is told (`ask`). The shots asked are never the last two (the ending's), never shot 1 for an insert, never one that
 *  shows the figure, never beside an insert (no two in a row):
 *   R8 (HORROR_RHYTHM_SHOTS or more) — shot 1 is a wordless "hold"; its line, if it had one, goes to the next spoken shot;
 *   CLOCK (INSERTS_FROM_SHOTS or more; the idea names a time; the turn is known) — a clock insert reads it, at the turn;
 *   FOUND (the same; the idea names a thing that is found, and a VISUAL finds it) — an insert of it;
 *   INSERTS (the same) — at least two inserts, counting those CLOCK and FOUND ask for;
 *   DENIES — no line says the opposite of its own picture (deniesPicture). */
function truthFaults(s: ReadonlyArray<HeldScene | null | undefined>, o: { idea: unknown; turn?: number; figure?: string }): HeldFault[] {
  const n = s.length;
  const out: HeldFault[] = [];
  if (!n) return out;
  const beat = (i: number): string => one(s[i]?.beat).toLowerCase();
  const spoken = (i: number): boolean => !!lineOfCaption(s[i]?.caption);
  const insert = (i: number): boolean => i >= 0 && i < n && beat(i) === "insert" && !!one(s[i]?.thing);
  const fig = noFigure(o.figure) ? "" : one(o.figure);
  const lastTwo = (i: number): boolean => i >= n - 2;
  const free = (i: number): boolean => i > 0 && i < n && !lastTwo(i) && !insert(i) && !(fig && figureSeenIn(s[i]?.visual, fig));
  const planned: number[] = [];
  // (…and never a shot in which somebody ARRIVES — the other coming in after a stretch alone is SEEN: SOLO_PLACE_RULE)
  const canInsert = (i: number): boolean => free(i) && !ARRIVES.test(one(s[i]?.visual)) && !insert(i - 1) && !insert(i + 1) && !planned.some((k) => Math.abs(k - i) <= 1);
  const used = new Set<number>();
  /** the spoken shot beside `k` that carries its line: after it, else before it */
  const carrier = (k: number): number => [k + 1, k - 1].find((j) => free(j) && spoken(j) && !used.has(j) && !planned.includes(j)) ?? -1;
  const becomes = (k: number, what: string): { shots: number[]; said: string } => {
    const j = spoken(k) ? carrier(k) : -1;
    planned.push(k); used.add(k); if (j >= 0) used.add(j);
    return {
      shots: j >= 0 ? [k, j].sort((a, b) => a - b) : [k],
      said: `Shot ${k + 1} becomes an "insert" (CAPTION "", "beat" "insert"): ${what}, close, with NOBODY in the frame (one hand may hold it). ${j >= 0 ? `Shot ${j + 1} keeps what happens in it and, if the story needs it, also says what shot ${k + 1}'s line said — the same speaker or the other, still one line of about the same length.` : spoken(k) ? `What shot ${k + 1}'s line said is left out, or said in the line nearest it.` : ""}`.trim(),
    };
  };
  // R8 — the opening hold
  // (round 5's repair: a wordless shot 1 is the opening hold — openingHold marks it in code, with no paid ask — so only a SPOKEN
  //  shot 1, or one that is an insert of a thing, is asked)
  if (n >= HORROR_RHYTHM_SHOTS && (spoken(0) || beat(0) === "insert")) {
    const said = lineOfCaption(s[0]?.caption);
    const j = said ? [1, 2].find((i) => i < n && !lastTwo(i) && spoken(i) && !insert(i)) : undefined;
    const why = said ? `shot 1 has a spoken line ("${noQuotes(said).slice(0, 70)}")` : `shot 1 is ${beat(0) ? `a "${beat(0)}"` : "an ordinary shot"}, not a wordless hold`;
    used.add(0); if (j !== undefined) used.add(j);
    out.push({ rule: "R8", shots: j !== undefined ? [0, j] : [0], why, ask: `· THE FILM DOES NOT OPEN ON A HOLD — ${why}. A horror short opens on a wordless "hold": REWRITE shot 1 as one — CAPTION "", "beat" "hold", "secs" 6 to 9: the two in this place, nobody speaking, lips together, ONE slow thing done (what its VISUAL already has them doing).${j !== undefined ? ` What its line said, if the story needs it, is said in shot ${j + 1}'s line instead — the same speaker or the other, still one line of about the same length; shot ${j + 1} keeps what happens in it.` : ""}` });
  }
  const turn = Number.isFinite(Number(o.turn)) ? Math.round(Number(o.turn)) : -1;
  const t = ideaTime(o.idea);
  let owed = 0;
  // CLOCK — the idea's time, on a clock, at the turn
  if (n >= INSERTS_FROM_SHOTS && t && turn >= 0 && turn < n) {
    const want = clockReads(t);
    const isClock = (i: number): boolean => insert(i) && clockThing(s[i]?.thing);
    // (round 6b's repair: with ACTED_CLOCK_STORY on, clockAtTurn may make the clock two shots after the turn the turn's — it shows it)
    const ok = s.some((_, i) => isClock(i) && i <= turn + (clockStoryOn() ? 2 : 1) && (readsOf(s[i]?.reads) === want || (!readsOf(s[i]?.reads) && i >= turn - 3 && i <= turn)));
    if (!ok) {
      const tries = [turn - 1, turn - 2, turn].filter((i) => canInsert(i) && !used.has(i));
      const k = tries.find((i) => !spoken(i)) ?? tries[0];
      if (k !== undefined) {
        const named = s.map((x) => /\b(?:a|an|the)\s+((?:[\p{L}'’-]+\s+){0,2})clock\b/iu.exec(one(x?.visual))).find(Boolean);
        const clock = named ? `the ${one(named[1])} clock`.replace(/\s+/g, " ") : "the clock on the wall";
        const b = becomes(k, `${clock}, its hands (or its digits) at ${want} — "thing": "${clock}", "reads": "${want}"`);
        const why = `the idea's time, ${want}, is never on a clock — its turn (shot ${turn + 1}) comes with no clock showing it`;
        out.push({ rule: "CLOCK", shots: b.shots, why, ask: `· THE IDEA'S TIME IS NEVER SEEN — ${why}. ${b.said}` });
        owed++;
      }
    }
  }
  // FOUND — the thing the idea has found, close
  const obj = ideaObject(o.idea);
  if (n >= INSERTS_FROM_SHOTS && obj) {
    const same = FOUND_SAME[obj] || [obj];
    // (…as a thing: "The two sisters WATCH the shelf" finds no watch — round 5's repair, thingNamedAt)
    const names = (w: unknown): boolean => same.some((x) => thingNamedAt(w, x) >= 0);
    const has = s.some((x, i) => insert(i) && (names(x?.thing) || same.includes(thingHead(x?.thing))));
    const find = s.findIndex((x, i) => !insert(i) && names(x?.visual));
    if (!has && find >= 0) {
      const tries = [find + 1, find, find + 2].filter((i) => canInsert(i) && !used.has(i));
      const k = tries.find((i) => !spoken(i)) ?? tries[0];
      if (k !== undefined) {
        const np = new RegExp(`(?<![\\p{L}])(?:a|an|the|her|his|their)\\s+(?:[\\p{L}'’-]+\\s+){0,3}?(?:${same.map(nounWords).join("|")})(?![\\p{L}])`, "iu").exec(one(s[find]?.visual));
        const thing = noQuotes(np ? np[0] : `the ${obj}`).replace(/^(?:her|his|their)\s/i, "the ");
        const b = becomes(k, `${thing}${insertHasHand("", s[find]?.visual) ? " in a hand" : ""} — "thing": "${thing}"`);
        const why = `the ${obj} the idea names is found in shot ${find + 1} but never shown close`;
        out.push({ rule: "FOUND", shots: b.shots, why, ask: `· WHAT IS FOUND IS NEVER SEEN CLOSE — ${why}. ${b.said}` });
        owed++;
      }
    }
  }
  // INSERTS — two at least
  if (n >= INSERTS_FROM_SHOTS) {
    const have = s.filter((_, i) => insert(i)).length;
    const need = 2 - have - owed;
    if (need > 0) {
      const asks: string[] = [], shotsAsked: number[] = [];
      for (let k = 0; k < need; k++) {
        const pick = Array.from({ length: n }, (_, i) => i).filter((i) => canInsert(i) && !used.has(i) && (!spoken(i) ? beat(i) === "react" || beat(i) === "hold" : !!handledIn(s[i]?.visual)))
          .sort((a, b) => Number(spoken(a)) - Number(spoken(b)) || b - a)[0];
        if (pick === undefined) break;
        const thing = handledIn(s[pick]?.visual);
        const b = becomes(pick, thing ? `${thing} — "thing" in at most 12 words, the same words each time it is shown` : `the thing this moment turns on (what the shot before it makes us want to see) — and "thing"`);
        asks.push(b.said); shotsAsked.push(...b.shots);
      }
      if (shotsAsked.length) {
        const why = `${have} insert${have === 1 ? "" : "s"} in a ${n}-shot horror film — it has at least two`;
        out.push({ rule: "INSERTS", shots: Array.from(new Set(shotsAsked)).sort((a, b) => a - b), why, ask: `· TOO FEW INSERTS — ${why}. ${asks.join(" ")}` });
      }
    }
  }
  // DENIES — a line says the opposite of its own picture
  const denied = s.map((_, i) => i).filter((i) => !used.has(i) && deniesPicture(s[i]?.caption, s[i]?.visual));
  if (denied.length) {
    const why = denied.map((i) => `shot ${i + 1}'s VISUAL has ${deniesPicture(s[i]?.caption, s[i]?.visual)}, and its line says "${noQuotes(lineOfCaption(s[i]?.caption)).slice(0, 60)}"`).join("; ");
    out.push({ rule: "DENIES", shots: denied, why, ask: `· A LINE SAYS THE OPPOSITE OF ITS PICTURE — ${why}. A line never says the opposite of what its own picture shows: rewrite ${denied.length > 1 ? "each such line" : "that line"} so it fits the picture — the same speaker, about as long. Its VISUAL stays as it is.` });
  }
  return out;
}

/* ---- 4 · NOBODY IS IN AN INSERT ---- */

/** AN INSERT OF SOMEBODY IS NO INSERT (the house film's shot 6: "insert", thing "the thin figure standing motionless at the
 *  bottom of the stairs" — an insert is a close shot of a THING, nobody in the frame, and the figure stays far and dark): such a
 *  shot — its thing the film's figure, or a person by a figure word (acted-staging.ts → figureIn) — becomes a "hold" of the two,
 *  still, looking toward where it is, the figure far from them in the dark there; a "react" of the first of them when a hold is
 *  beside it. Never the last shot (the ending's own). `people`: the film's people, read as each place's two by who speaks there.
 *  (ROUND 6b — ACTED_PLACE_WORDS, placeWordsOn: FIRST, every shot is set where its own words put them — placeByWords: after a shot
 *  that takes them in at a place's own door, the shots whose words have them at that place's own things are set there, and one
 *  of the two alone follows them in. It runs here because this is the first of the script's free fixes film-engine.server.ts
 *  calls — before the held check and again before the beats are tidied — so it needs no wiring of its own. `placed`: the shots
 *  it moved (0-based), not counted in `changed`. Off: the script's places as written.) */
export function personInserts<T extends HeldScene & { secs?: number | null; who?: ReadonlyArray<string | null | undefined> | null; reads?: string | null }>(given: ReadonlyArray<T>, o: { figure?: string | null; people: ReadonlyArray<string | null | undefined>; /** (round 5's repair) the film's cast lines: a figure with one of its own is described there, so beside a hold its insert may be a react; with none, its insert's words are its only look, and it stays a hold */ cast?: ReadonlyArray<string | null | undefined> | null; env?: Record<string, string | undefined> }): { scenes: T[]; changed: number[]; placed?: number[] } {
  const placedBy = placeWordsOn(o.env) ? placeByWords(given, { people: o.people, env: o.env }) : null;
  const scenes: ReadonlyArray<T> = placedBy ? placedBy.scenes : given;
  const out = scenes.slice();
  const changed: number[] = [];
  const fig = noFigure(o.figure) ? "" : one(o.figure);
  const people = o.people.map((p) => one(p)).filter(Boolean);
  const wh = placesOf(scenes);
  const title = (n: string): string => (/^\p{Lu}+$/u.test(n) ? n.charAt(0) + n.slice(1).toLowerCase() : n);
  const speakerOf = (s: T | null | undefined): string => (/^\s*([^:]{1,40}):/.exec(one(s?.caption)) || [])[1]?.trim() || "";
  const uniq = (xs: string[]): string[] => xs.filter((x, k, a) => !!x && a.findIndex((y) => nameKey(y) === nameKey(x)) === k);
  // WHO IS THERE (round 5's repair — Valentina alone in room nine, and the hold had "Valentina and Jamal" standing there): the
  // place's own run of shots up to this one — who speaks in it, then who its pictures name. Nobody yet: who speaks in the rest of
  // the run; else, as before, who speaks in that place anywhere and the film's people.
  const twoAt = (i: number): string[] => {
    let a = i, b = i;
    while (a > 0 && wh[a - 1] === wh[i]) a--;
    while (b < scenes.length - 1 && wh[b + 1] === wh[i]) b++;
    const upTo = scenes.slice(a, i);
    const here = uniq([...upTo.map(speakerOf), ...upTo.flatMap((s) => people.filter((p) => namedIn(p, one(s?.visual))))]);
    const later = uniq(scenes.slice(i + 1, b + 1).map(speakerOf));
    const names = here.length ? here : later.length ? later : uniq([...scenes.map((s, k) => (wh[k] === wh[i] ? speakerOf(s) : "")), ...people]);
    return names.slice(0, 2).map(title);
  };
  scenes.forEach((s, i) => {
    if (i === scenes.length - 1 || one(s?.beat).toLowerCase() !== "insert") return;
    const thing = one(s?.thing) || one(s?.visual);
    // (a figure word that is a thing — "a small wooden figure on the shelf", "a figure carved into the door" — stays an insert)
    const madeThing = /\b(?:carved|drawn|painted|sketched|scratched|etched|wooden|porcelain|plastic|ceramic|toy|figurine|statue|statuette|photo|photograph|picture|drawing|painting|portrait|poster|reflection|outline|shape of)\b/i.test(thing);
    const person = fig && figureSeenIn(thing, fig) ? fig : madeThing ? "" : figureIn(thing, { speakers: people })?.who || "";
    if (!person) return;
    // (…and a thing OF the figure is a thing — round 5's repair: "the little girl's muddy footprints on the hall runner", "the
    //  guest's handwriting in the old ledger" were made holds with the figure standing in them, a sighting the script never had.
    //  When the figure is said only as whose the thing is, the insert stays — unless what is hers is part of HER: "the little
    //  girl's face at the window", "the goat's yellow eye" are the figure seen close.)
    if (person === fig) {
      const poss = new RegExp(`(?<![\\p{L}\\p{N}])${escRe(figureHead(fig))}['’]s\\s+`, "iu");
      const p = poss.exec(thing);
      if (p && !figureSeenIn(thing.replace(new RegExp(poss.source, "giu"), " "), fig)) {
        const after = thing.slice(p.index + p[0].length);
        const part = after.split(/\s+/).slice(0, 3).some((w) => FIGURE_PART.test(w.replace(/[^\p{L}]/gu, "")));
        if (!part && thingHead(after)) return;
      }
    }
    const two = twoAt(i);
    const at = /\b(?:at|in|on|by|beyond|behind|down|across|near|inside|under|against|outside)\s+(the\s+[^,.;:!?]{2,60})/i.exec(thing.slice(Math.max(0, thing.toLowerCase().indexOf(figureHead(person) || "\u0000"))));
    const place = at ? noQuotes(at[1]).replace(/\s+(?:and|as|while|facing|staring|watching|unmoving)\b[\s\S]*$/i, "").trim() : "";
    const who = person.replace(/^(?:a|an)\s+/i, "the ");
    const { thing: _t, reads: _r, who: _w, secs: _s, beat: _b, ...rest } = s as Record<string, unknown>;
    const holdBeside = [i - 1, i + 1].some((k) => one(scenes[k]?.beat).toLowerCase() === "hold");
    // (round 5's repair: a react drops the figure from the shot — only for a figure its own cast line describes; the house film's
    //  figure had none, and its insert was the one place it was said to wear a grey coat)
    const described = (o.cast || []).some((e) => { const n = entryName(e); return !!n && !people.some((p) => nameKey(p) === nameKey(n)) && (nameKey(n) === nameKey(person) || figureHead(n) === figureHead(person)); });
    // (…and the hold keeps the insert's OWN words when they show the figure from afar — "far down at the bottom of the LIT stairs the
    //  thin figure stands motionless in the GREY COAT" — never "in the dark there" on stairs just lit; a close shot's words are no far
    //  look, and the sentence below stands in)
    const own = one(s?.visual).replace(/[.\s]+$/, "");
    // (…the figure ITSELF in them: "the goat's yellow eye presses to the glass" is a part of it, seen close)
    const shows = !!own && !/\b(?:close|close-up|closeup|extreme|macro|fills? the frame)\b/i.test(own) && (person === fig ? figureSeenIn(own.replace(new RegExp(`(?<![\\p{L}\\p{N}])${escRe(figureHead(fig))}['’]s\\s+`, "giu"), " "), fig) : !!figureIn(own, { speakers: people }));
    const far = shows ? `${/^(?:the|a|an|far|down|at|in|on|beyond|across|through|behind|near|below|above|out|somewhere|just|deep|high|from|there|inside|outside|under|past|still|half)\b/i.test(own) ? own.charAt(0).toLowerCase() + own.slice(1) : own}, small and still` : `far from them, in the dark there, ${who} stands small and still`;
    const stand = two.length >= 2 ? `${two[0]} and ${two[1]} stand still where they are` : two[0] ? `${two[0]} stands still` : "They stand still where they are";
    out[i] = (holdBeside && two[0] && described
      ? { ...rest, caption: "", beat: "react", who: [two[0]], visual: `${two[0]} stares toward ${place || "the dark"}, frozen, breath held.` }
      : { ...rest, caption: "", beat: "hold", secs: 6, visual: `${stand}, looking toward ${place || "the dark"}: ${far}.` }) as unknown as T;
    changed.push(i);
  });
  return placedBy && placedBy.moved.length ? { scenes: out, changed, placed: placedBy.moved.map((m) => m.at) } : { scenes: out, changed };
}
/** (what of the figure IS the figure, seen close: "the girl's FACE", "the goat's yellow EYE" — never her footprints or her shoe) */
const FIGURE_PART = /^(?:face|faces|eye|eyes|hand|hands|head|feet|foot|leg|legs|arm|arms|finger|fingers|mouth|smile|teeth|lips|hair|skin|neck|back|shoulder|shoulders|silhouette|shadow|outline|breath)$/i;

/* ---- 2 · THE OPENING HOLD, IN CODE (round 5's repair) ---- */

/** A HORROR FILM'S WORDLESS FIRST SHOT IS ITS OPENING HOLD (round 5's repair, 2026-12-02 — a clean film whose shot 1 had no line but
 *  was marked "two", or nothing, spent a paid rewrite on R8, "not a wordless hold"; a viewer sees the same wordless opening either
 *  way). A film of HORROR_RHYTHM_SHOTS or more whose shot 1 has no line and is no insert is marked "hold" (7 seconds) — no ask. A
 *  spoken shot 1, or an insert, is still R8's; a film already opening on a hold comes back as it came. */
export function openingHold<T extends HeldScene & { secs?: number | null }>(scenes: ReadonlyArray<T>): { scenes: T[]; changed: boolean } {
  const out = scenes.slice();
  const s = out[0];
  const beat = one(s?.beat).toLowerCase();
  if (out.length < HORROR_RHYTHM_SHOTS || !s || lineOfCaption(s.caption) || beat === "hold" || beat === "insert") return { scenes: out, changed: false };
  out[0] = { ...s, beat: "hold", secs: 7 };
  return { scenes: out, changed: true };
}

/* ---- 6 · A LINE MAY POINT AT WHAT ITS OWN PICTURE SHOWS ---- */

/** a VISUAL that looks from where the two are into another place — through a door, a window, down a corridor */
const VIEW_THROUGH = /\b(?:through|past|beyond|across|down|into|from)\s+(?:the|an?|her|his|its|their)\s+(?:[\p{L}'’-]+\s+){0,2}?(?:door(?:way)?|window|glass|gap|hall(?:way)?|corridor|threshold|curtain|crack)s?\b/iu;
/** DOES THIS SHOT'S PICTURE SHOW WHAT ITS LINE POINTS AT, from where the two are? "that corner" over "…look down the corridor
 *  where, through the open door, Patient In Bed Nine sits upright, staring into the dark corner" does (the seventh film's shot 3:
 *  held as R5, its rewrite kept it, and it was right). "behind you" and "down here" never point that far; a line whose picture
 *  shows no way through to it ("That's her corner" at the station, over "JAMAL looks down the dark ward") does not. */
export function pointsInView(line: unknown, visual: unknown): boolean {
  const m = POINTS_AT.exec(one(line));
  const noun = m ? (/(corner|door|room|bed)/i.exec(m[0]) || [])[1]?.toLowerCase() : "";
  if (!noun) return false;
  const named = new RegExp(`(?<![\\p{L}])${noun}s?(?![\\p{L}])`, "iu");
  return one(visual).split(/(?<=[.!?;])\s+/).some((sentence) => {
    const v = VIEW_THROUGH.exec(sentence);
    return !!v && named.test(noun === "door" ? sentence.slice(v.index) : sentence.slice(v.index + v[0].length));
  });
}

/* ---- 8 · A LINE NEVER DENIES ITS OWN PICTURE ---- */

/** a VISUAL that has a thing FOUND, pulled out, picked up or held up — and what */
const FOUND_IN_PICTURE = /\b(?:finds?|found|finding|discovers?|discovered|uncovers?|uncovered|unfolds?|unfolded|unfolding|(?:pulls?|pulled|pulling|draws?|drew|drawing|takes?|took|taking|lifts?|lifted|lifting|slides?|slid|sliding)\s+out|(?:picks?|picked|picking|holds?|held|holding)\s+up)\s+((?:a|an|the|her|his|their)\s+[^,.;:!?]{3,60})/iu;
/** a line that says nothing is THERE ("There's nothing under here", "nothing in here") — or that one thing is not ("there's no note") */
const NOTHING_THERE = /(?<![\p{L}])(?:there(?:['’]s| is| was)\s+nothing(?=\s*(?:[,.!?;—–]|$|\s+(?:under|in|inside|here|there|behind|at all|left)\b))|nothing(?:['’]s| is| was)?\s+(?:under|in|inside|behind)\s+(?:here|there|it|the)\b)/iu;
const NO_THING = /(?<![\p{L}])there(?:['’]s| is| was)\s+no\s+(\p{L}{3,})/iu;
/** (round 5's repair — NOTHING_THERE only where the line says WHERE nothing is, and the picture finds its thing THERE: "nothing UNDER
 *  here" over a hand sliding UNDER the pillow; "nothing IN the drawer" over a photo slid out of the DRAWER. A bare "There's nothing."
 *  — "No signal at all up here", "It's the house settling" — or "nothing in her FILE" over a chart picked up, is about something else.) */
const NOTHING_AT = /(?<![\p{L}])nothing(?:['’]s| is| was)?\s+(?:(?:at all|left|else)\s+)?(under|underneath|beneath|in|inside|behind)\s+(here|there|it|(?:the|this|that|her|his|their|my|your|its)(?:\s+[\p{L}'’-]+){1,2})(?![\p{L}])/iu;
const NOT_A_PLACE_WORD = /^(?:about|for|from|with|this|that|now|anymore|either|yet|and|but|at|all)$/i;
function nothingWhereFound(line: string, visual: unknown): boolean {
  if (!NOTHING_THERE.test(line)) return false;
  const m = NOTHING_AT.exec(line);
  if (!m) return false;
  const v = one(visual);
  const obj = m[2].toLowerCase();
  // ("nothing in THE DRAWER": the picture has that drawer)
  if (!/^(?:here|there|it)$/.test(obj)) return obj.split(/\s+/).slice(1).some((w) => w.length >= 3 && !NOT_A_PLACE_WORD.test(w) && wordIn(v, w));
  // ("nothing UNDER HERE": the picture's hand is under something too)
  const prep = m[1].toLowerCase();
  const group = /^(?:under|underneath|beneath)$/.test(prep) ? "under|underneath|beneath" : /^(?:in|inside)$/.test(prep) ? "in|inside|into" : "behind";
  return new RegExp(`(?<![\\p{L}])(?:${group})(?![\\p{L}])`, "iu").test(v);
}
/** DOES THIS LINE SAY THE OPPOSITE OF ITS OWN PICTURE? The seventh film's shot 8: "Valentina's hand slides under the pillow and
 *  pulls out a folded note" — "There's nothing under here, there shouldn't be anything under here at all." Only the plain case is
 *  held: the picture has a thing found (pulled out, picked up, held up, unfolded), and the line says nothing is there, or that
 *  that very thing is not. Returns what the picture has ("a folded note"), "" when the line and its picture agree. */
export function deniesPicture(caption: unknown, visual: unknown): string {
  const line = lineOfCaption(caption);
  if (!line) return "";
  const f = FOUND_IN_PICTURE.exec(one(visual));
  // (the thing's own key word — "a folded note, her fingers trembling" → note: thingHead, which is "" for a fixture or a nobody)
  const head = f ? thingHead(f[1]) : "";
  if (!head) return "";
  // (round 5's repair: what a speaker takes out or picks up of their OWN — "Omar takes out HIS flashlight", "pulls out HER phone" —
  //  is never something found: "There's nothing there, Mei" over it is true, and a clean film was sent back for a paid rewrite)
  if (/^(?:his|her|their)\s/i.test(f![1])) return "";
  const words = noQuotes(f![1]).split(/\s+/);
  const what = words.slice(0, Math.max(1, words.findIndex((w) => w.toLowerCase().replace(/[^\p{L}'’-]/gu, "").replace(/['’]s$/, "") === head) + 1)).join(" ");
  if (nothingWhereFound(line, visual)) return what;
  const no = NO_THING.exec(line);
  const sing = (w: string): string => w.toLowerCase().replace(/s$/, "");
  return no && (FOUND_SAME[head] || [head]).map(sing).includes(sing(no[1])) ? what : "";
}
/** …said to the writer (prompt; DENIES holds the plain case in code). */
// (THE OVERFIT AUDIT, 2026-12-06 — §4.3, the owner: "a patient back in bed is extremely specific yo": its example was the note
//  under bed nine's pillow; now a thing in a hand, and a drawer.)
export const LINE_NEVER_DENIES = "A LINE NEVER SAYS THE OPPOSITE OF ITS OWN PICTURE — what a shot's VISUAL shows (a thing in a hand, a door standing open, somebody there) is never what its line says is not there: \"There's nothing in here\" is never said over a hand lifting something out of the drawer.";

/* ---- 7 · A QUESTION IS ASKED ---- */

const ASK_AUX = "is|are|was|were|am|do|does|did|can|could|will|would|should|shall|has|had|may|might|isn['’]t|aren['’]t|wasn['’]t|weren['’]t|doesn['’]t|didn['’]t|can['’]t|couldn['’]t|won['’]t|wouldn['’]t|shouldn['’]t|haven['’]t|hasn['’]t|hadn['’]t";
const ASK_SUBJECT = "i|you|we|they|he|she|it|there|that|this|these|those|the|a|an|your|my|our|her|his|their|its|anyone|anybody|someone|somebody|nobody|no one|everyone|everything|anything|something|nothing";
/** (what a line may start with before its question: "So why…", "Okay, where…", "Omar, why…") */
const ASK_LEAD = /^(?:(?:so|and|but|then|okay|ok|well|now|wait|oh|hey|look|listen|honestly|seriously|come on|god|alright|right|sorry|please|just|still)\s*,?\s+)+|^\p{Lu}[\p{L}'’-]+,\s+/iu;
/** IS THIS SENTENCE A QUESTION? Opening with "why", "who", "whose" or "whom"; with "where", "when", "what" or "how" and a verb
 *  that asks ("where did", "what is", "how long", "what happened", "where's"); or with a verb that asks and who it asks of ("is
 *  it", "did you", "can anyone"). Never "What a night", "How strange", "When I got there, she was gone", "Do it now", "Don't
 *  move", "Have a look", "What's done is done"; and a tag ("…, right", "…, isn't it") asks too. */
export function asksQuestion(sentence: unknown): boolean {
  const raw = one(sentence).replace(/[.\s]+$/, "");
  let s = raw;
  for (let k = 0; k < 3; k++) { const m = ASK_LEAD.exec(s); if (!m) break; s = s.slice(m[0].length); }
  const low = s.toLowerCase();
  if (/,\s*(?:right|okay|ok|isn['’]t (?:it|she|he|there|that)|aren['’]t (?:they|you|we)|wasn['’]t (?:it|she|he)|didn['’]t (?:you|she|he|they|it|we)|don['’]t (?:you|they|we)|doesn['’]t (?:it|she|he)|won['’]t (?:you|she|he|it|they)|can['’]t (?:you|we|she|he|it))$/i.test(raw)) return true;
  if (/^what\s+(?:a|an)\b/.test(low) || /^what['’]s\s+\S+\s+(?:is|was)\b/.test(low)) return false;
  // (round 5's repair — a clause that only NAMES a question, then a plain statement, is a statement: "Who she was before all this,
  //  nobody here remembers", "Why she stares at that corner, nobody knows", "What happened here, I honestly can't tell you", "Should
  //  anything happen, buzz me at the desk". A wh-word with its verb straight after it still asks: "Why is it open, you think". And
  //  "Would you look at that" is no question.)
  if (/^would you (?:look at|believe|listen to|get a load of) (?:that|this|him|her|them|it)$/.test(low)) return false;
  if (/^[^,]+,\s+(?:nobody|no one|i|we|you|they|he|she|it|buzz|call|come|tell|let)(?![\p{L}])/u.test(low)
    && (new RegExp(`^(?:why|who|whose|whom|what|where|when|how)\\s+(?!(?:${ASK_AUX}|long|many|much|far|often|old|come|about|else)\\b)`).test(low) || /^(?:should|had|were)\s/.test(low))) return false;
  if (/^(?:why|who|whose|whom)\b/.test(low)) return true;
  if (/^(?:where|when|what|how|who)['’](?:s|re|d|ll)\b/.test(low)) return true;
  if (new RegExp(`^(?:where|when|which)\\s+(?:${ASK_AUX})\\b`, "i").test(low)) return true;
  if (new RegExp(`^what\\s+(?:${ASK_AUX}|happened|happens|now|else|if|about|kind|time|room|bed|door)\\b`, "i").test(low)) return true;
  if (new RegExp(`^how\\s+(?:${ASK_AUX}|long|many|much|far|often|old|come|else|about)\\b`, "i").test(low)) return true;
  if (/^do\s+(?:it|that|this|not|something|nothing|as)\b/.test(low) || /^(?:have|has|had)\s+(?:a|an|the|some)\b/.test(low)) return false;
  const aux = new RegExp(`^(?:${ASK_AUX}|have)\\s+`, "i").exec(s);
  if (!aux) return false;
  const next = s.slice(aux[0].length);
  // (…of whom: a subject — "is it", "did you", "can anyone" — or somebody by name, "Is Jamal here" — the name by its capital)
  return new RegExp(`^(?:${ASK_SUBJECT})(?![\\p{L}'’])`, "iu").test(next) || /^\p{Lu}[\p{L}'’-]+/u.test(next);
}
/** A QUESTION SAID FLAT ENDS IN "?" (the house film: "So why is it just standing open like that."): each sentence of a line that
 *  asks (asksQuestion) and ends in one ".", ends in "?" — nothing else of the line changes. A caption with no line comes back as
 *  it came. */
export function questionsAsked(caption: unknown): string {
  const c = one(caption);
  if (!c || wordless(c)) return typeof caption === "string" ? caption : "";
  const m = /^([^:]{1,40}:\s*)([\s\S]*)$/.exec(c);
  const head = m ? m[1] : "";
  const line = m ? m[2] : c;
  const now = line.split(/(?<=[.!?…])\s+/).map((p) => (/[^.]\.$/.test(p) && asksQuestion(p) ? `${p.slice(0, -1)}?` : p)).join(" ");
  return now === line ? (typeof caption === "string" ? caption : c) : `${head}${now}`;
}

/* ---- WHAT THE WRITER IS TOLD OF IT ---- */

/** (round 14) THE THINGS THE SCENES BEFORE THIS ONE SHOWED IN AN INSERT, read off the lines a scene is handed — shotAsSaid's "(no
 *  line — insert: a folded note, now unfolded in a hand)", its reading and its "[SEEN: …]" left off */
const insertsHanded = (said: ReadonlyArray<ReadonlyArray<string | null | undefined> | null | undefined> | null | undefined): string[] =>
  (said || []).flatMap((lines) => (lines || []).map((l) => (/^\(no line — insert: ([\s\S]*?)(?:, reading [\d:.\-\/]+)?\)(?: \[SEEN: [\s\S]*\])?$/u.exec(one(l)) || [])[1] || "")).filter(Boolean);
/** THE INSERTS A SCENE OWNS (a long horror film's scene — `what` its line of the plan — or a whole film written in one answer):
 *  the idea's time on a clock just before it happens, when it happens there; the idea's found thing close, the shot after it is
 *  found, when it is found there. "" when neither is this scene's — or the film is shorter than INSERTS_FROM_SHOTS. */
export function insertsOwned(o: { idea: unknown; shots: number; what?: unknown; part?: boolean; /** (round 14 — ACTED_NOTE_TOLD) ONE SCENE of a long film: the lines it is handed from the scenes before it, scene by scene (shotAsSaid) — a note one of them already shows in an insert is not "found in this scene" again */ said?: ReadonlyArray<ReadonlyArray<string | null | undefined> | null | undefined> | null; env?: Record<string, string | undefined> }): string {
  if (!(Number(o.shots) >= INSERTS_FROM_SHOTS)) return "";
  const t = ideaTime(o.idea), obj = ideaObject(o.idea);
  const w = one(o.what);
  const timeHere = !!t && (!o.part || happensIn(w, t));
  const objHere = !!obj && (!o.part || (FOUND_SAME[obj] || [obj]).some((x) => wordIn(w, x)));
  // (ROUND 14 — the eleventh film, "The Woman Who Wouldn't Blink", 2026-12-05: its third scene's line of the plan only NAMED the
  //  note, and so that scene was told "the note the idea names is found in this scene" — one scene after its insert, and against
  //  noteStillUnread's "the scenes before this one found a note". A note, a letter or an envelope a handed line already shows in an
  //  insert — read as the held check reads an insert of it: FOUND — is not found again. ACTED_NOTE_TOLD=off, or no lines handed:
  //  as before. The review of it: the handed insert is a note only as noteUnread's own note-insert test reads one — a thing that
  //  SAYS something (noteSaying), or one whose key word is note, letter, postcard or message — never by the idea's looser words
  //  for it (FOUND_SAME: paper, page, slip): "a paper cup of coffee gone cold", "a sheet of paper on the desk" and "the open page
  //  of the patient chart" had each counted as the note already shown, and the scene that FINDS it lost its insert.)
  const shown = !!obj && !!o.part && !!noteNamed(`the ${obj}`) && noteToldOn(o.env) && insertsHanded(o.said).some((thing) => !!noteSaying(thing) || ["note", "letter", "postcard", "message"].includes(thingHead(thing)));
  const said: string[] = [];
  if (t && timeHere) said.push(`the idea's time, ${clockReads(t)}, comes in ${o.part ? "this scene" : "this film"}: just before it happens — or as it does — an "insert" of the clock shows it ("thing": the clock, "reads": "${clockReads(t)}")`);
  if (obj && objHere && !shown) said.push(`the ${obj} the idea names is found ${o.part ? "in this scene" : "in this film"}: the shot right after it is found is an "insert" of it — the ${obj} itself, close (one hand may hold it), never anybody's face`);
  return said.length ? `THE INSERTS ${o.part ? "THIS SCENE OWES" : "THIS FILM OWES"} THE IDEA — ${said.join("; and ")}.` : "";
}
/** EVERY HOUR AGREES — said when the idea gives a time, or a number to a room or a bed. "" otherwise. */
export function hoursAgree(idea: unknown): string {
  const t = ideaTime(idea);
  const ids = threatWordsOf(idea).ids.filter((x) => /^[a-z]+$/i.test(x));
  if (!t && !ids.length) return "";
  const time = t ? ` the idea's time is ${clockReads(t)}: no line and no clock says an hour that is not it or that runs against the story's order — before it happens it is not yet ${clockReads(t)}, after it, it is later (never "three a.m." before a clock that reads ${clockReads(t)})` : "";
  // (THE OVERFIT AUDIT, 2026-12-06 — §4.3, the owner: "a patient back in bed is extremely specific yo": the example said "bed
  //  nine" for ANY number — a cabin six was told "bed six". It now says the idea's own words for it: "room nine", "cabin six".)
  const own = ids.length ? threatWordsOf(idea).said.find((s) => new RegExp(`(?<![\\p{L}\\p{N}])${ids[0]}$`, "iu").test(s)) : undefined;
  const room = ids.length ? `${t ? ";" : ""} a number the idea gives a room, a bed or a seat is that one's own, never an hour ("${(own || `number ${ids[0]}`).toLowerCase()}", never "${ids[0]} o'clock")` : "";
  return `EVERY HOUR AGREES —${time}${room}.`;
}

/* ═══════════════════ THE EIGHTH FILM — ROUND 6, THE WRITER'S HALF (2026-12-02, "The Note Under Nine") ═══════════════════
 * Watched frame by frame (scratchpad eighth/VERDICT.md), five of its faults come from words, and are mended here — pure, each
 * behind its own switch (=off: as before, byte for byte), all of them tested on the eighth film's own script
 * (tests/acted-round6-writer.test.ts). film-dialogue.server.ts calls them (the picture builder's half); film-engine.server.ts
 * holds the script with the last; web.film.tsx reads the figure the script names.
 *   2 · the silent close-up "Jamal's smile fades as he looks past Valentina" was of VALENTINA: the names the words held were
 *       taken in speaking order, not as the sentence has them (subjectFirst, ACTED_REACT_SUBJECT);
 *   4 · VALENTINA's hair was tied back in every shot: the PATIENT's cast line, "thin white hair pinned back", switched the
 *       same-hair hold off for the two (heldOwnWords, ACTED_RESTYLE_SCOPE);
 *   6 · the stretch alone opened on her SEATED with the note found two shots later, and shot 9 — "Jamal enters behind
 *       Valentina", marked solo — was filmed with nobody coming in, and a grin (soloRunOwn, arrivesIn; soloRunOf's `visuals`,
 *       soloRunPicture's `gone`/`stands`; ACTED_SOLO_OWN);
 *   7 · the page posted the patient as a faceless TALKING row with a voice, and the engine then found no figure of the
 *       script's own (namedFigureOn, ACTED_NAMED_FIGURE=old);
 *  10 · JAMAL came into room nine twice (shots 9 and 10), and "read it with me" was said twice (arrivesTwice, saidTwice →
 *       heldFaults' ARRIVE and AGAIN, inside the one rewrite; ACTED_ARRIVE_ONCE). */

const envOf = (env?: Record<string, string | undefined>): Record<string, string | undefined> => env || (typeof process !== "undefined" ? process.env : {});
const switchOff = (v: unknown): boolean => one(v).toLowerCase() === "off";

/* ---- 2 · WHOSE CLOSE-UP IT IS ---- */

/** THE SWITCH: ACTED_REACT_SUBJECT=off — a close-up's names in speaking order, as before. */
export const reactSubjectOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_REACT_SUBJECT);
/** (a name right after these is somebody looked at, passed or spoken to — never the one the sentence is about) */
const BEFORE_OBJECT = /(?<![\p{L}\p{N}])(?:past|at|toward|towards|to|with|beside|behind|from|over|near|by|for|on|of|into|around|than|like|watching|watches|sees|see)\s+$/iu;
/** WHICH OF THE PAIR THESE WORDS ARE ABOUT, SUBJECT FIRST — the pair's members the words name (by first name, as the engine's
 *  close-up reads them), the sentence's SUBJECT first: the first mention that does not follow a preposition ("Jamal's smile
 *  fades as he looks past Valentina" → JAMAL, VALENTINA). Then the rest, in the order the words first name them. [] none. */
export function subjectFirst(visual: unknown, pair: ReadonlyArray<string | null | undefined>): string[] {
  const v = one(visual);
  // (…and never a name inside a clause put FIRST, up to its comma — the repair of round 6: "Hearing Jamal's footsteps behind
  //  her, Valentina freezes", "As Jamal unfolds the note, Valentina's face drains of colour" are VALENTINA's)
  const fronted = [...v.matchAll(/(?:^|[.;!?]\s+)(?:as|while|when|whenever|after|before|once|until|hearing|seeing|feeling|sensing|noticing|watching)\b[^,.;!?]*,/giu)].map((m) => [m.index ?? 0, (m.index ?? 0) + m[0].length]);
  const hits: Array<{ n: string; first: number; subj: number }> = [];
  for (const n of pair) {
    const head = one(n).split(/\s+/)[0];
    if (!head || hits.some((h) => one(h.n) === one(n))) continue;
    const re = new RegExp(`(?<![\\p{L}\\p{N}])${escRe(head)}(?![\\p{L}\\p{N}])`, "giu");
    let first = -1, subj = -1;
    for (const m of v.matchAll(re)) {
      const at = m.index ?? 0;
      if (first < 0) first = at;
      if (subj < 0 && !BEFORE_OBJECT.test(v.slice(0, at)) && !fronted.some(([a, b]) => at >= a && at < b)) subj = at;
    }
    if (first >= 0) hits.push({ n: n as string, first, subj });
  }
  return hits.sort((a, b) => (a.subj < 0 ? 1e9 : a.subj) - (b.subj < 0 ? 1e9 : b.subj) || a.first - b.first).map((h) => h.n);
}

/* ---- 4 · WHOSE WORDS RESTYLE WHOSE HAIR ---- */

/** THE SWITCH: ACTED_RESTYLE_SCOPE=off — every word of the script asks storyRestyles, as before. */
export const restyleScopeOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_RESTYLE_SCOPE);
/** THE HELD CAST'S OWN WORDS — what storyRestyles is asked of: each held person's OWN cast line; and every sentence of the idea
 *  and of the scenes' visuals that names one of them — or names nobody of the cast at all (a "she ties her hair back" line is
 *  anybody's, so it counts). Another's cast line (the patient, the figure), a sentence that names only another, and the
 *  places' WHERE are not theirs. A held person who IS the script's figure is not held here. Off: every word, exactly the
 *  words the engine asked before (the idea, each scene's "visual where", every cast line). */
export function heldOwnWords(o: { held: ReadonlyArray<string | null | undefined>; topic?: string | null; cast?: ReadonlyArray<string | null | undefined> | null; scenes: ReadonlyArray<{ visual?: string | null; where?: string | null }>; figure?: string | null; env?: Record<string, string | undefined> }): string[] {
  if (!restyleScopeOn(o.env)) return [o.topic ?? "", ...o.scenes.map((s) => `${s.visual || ""} ${s.where || ""}`), ...(o.cast || []).map((c) => c ?? "")];
  const lineKey = (line: unknown): string => nameKey(one(line).split(/[,:—–(]/)[0]);
  // (the figure by the word its name goes by, past a leading "the old …" — the repair of round 6: "the old patient in bed nine"
  //  was keyed "old", and "…as the old clock ticks" became hers)
  const figRaw = noFigure(o.figure) ? "" : nameKey(o.figure);
  const fig = figRaw ? nameKey(one(o.figure).replace(FIGURE_LEAD_ADJ, "")) || figRaw : "";
  const held = new Set(o.held.map(nameKey).filter((k) => k && k !== fig && k !== figRaw));
  const others = new Set((o.cast || []).map(lineKey).map((k) => (k === figRaw ? fig : k)).filter((k) => k && !held.has(k)));
  if (fig && !held.has(fig)) others.add(fig);
  const names = (s: string, keys: Set<string>): boolean => [...keys].some((k) => new RegExp(`(?<![\\p{L}\\p{N}])${escRe(k)}(?![\\p{L}\\p{N}])`, "iu").test(s));
  const sentences = (s: unknown): string[] => one(s).split(/(?<=[.!?;])\s+/).filter(Boolean);
  // CLAUSE BY CLAUSE (the repair of round 6): a sentence that names a held one was kept WHOLE — "…THE PATIENT IN BED NINE stands
  // facing the wall, her thin white hair pinned back, as Valentina and Jamal freeze" lent the patient's hair to the two; and one
  // that names the figure only by description ("the old woman in bed nine…, her white hair pinned back") counted for everyone.
  // Inside each sentence, a clause naming only another (or the figure — two of its name's words, as the clip reads it:
  // figureNamedIn) is not theirs, nor a clause naming nobody that follows it (its "her" is that other's). Nothing dropped: the
  // sentence as it is.
  const otherIn = (c: string): boolean => names(c, others) || (!!fig && figureNamedIn(c, o.figure));
  const own = (sentence: string): string => {
    const parts = sentence.split(/\s*[,;:]\s*|\s+(?=(?:as|while|when|where|whose|and)\s)/);
    let carry: "" | "held" | "other" = "";
    const kept: string[] = [];
    for (const c of parts) {
      const h = names(c, held), x = otherIn(c);
      if (h || x) carry = h && !x ? "held" : "other";
      if (h || carry !== "other") kept.push(c);
    }
    return kept.length === parts.length ? sentence : kept.filter(Boolean).join(", ");
  };
  return [
    ...sentences(o.topic).map(own),
    ...o.scenes.flatMap((s) => sentences(s.visual)).map(own),
    ...(o.cast || []).map(one).filter((c) => held.has(lineKey(c))),
  ].filter(Boolean);
}
/** (a figure's leading words that are no name: "the old patient in bed nine" goes by "patient") */
const FIGURE_LEAD_ADJ = /^(?:the|a|an)\s+(?:(?:old|young|little|thin|pale|tall|small|dark|grey|gray|white|black|frail)\s+)+/i;

/* ---- 6 · THE STRETCH ALONE, FROM ITS OWN FIRST MOMENT ---- */

/** THE SWITCH: ACTED_SOLO_OWN=off — the stretch and its picture as before. */
export const soloOwnOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_SOLO_OWN);
const SOLO_STOP = "out|up|over|open|forward|with|to|toward|towards|and|as|while|in|on|at|for|from|beneath|under|underneath|tucked|free|close|tight|tightly|against|between|into|onto|before|after|then|so|but";
const SOLO_NP = `((?:the|a|an|her|his|their)\\s+(?:(?!(?:${SOLO_STOP})\\b)[\\p{L}'’-]+\\s+){0,2}?(?!(?:${SOLO_STOP})\\b)([\\p{L}'’-]+))(?=\\s+(?:${SOLO_STOP})\\b|\\s*[,.;:!?]|\\s*$)`;
/** what somebody HOLDS in the words (the place's picture shows it held) */
const SOLO_HELD = new RegExp(`\\b(?:holding|holds|held|clutching|clutches|clutched|gripping|grips|gripped|clasping|clasps|clasped|carrying|carries|carried|waving|waves|offering|offers|reading|reads|unfolding|unfolds|lowering|lowers|raising|raises)\\s+(?:(?:out|up|over|open|forward)\\s+)?${SOLO_NP}`, "giu");
/** what a LATER shot of the stretch FINDS (it is not there to be seen before) */
const SOLO_FOUND = new RegExp(`\\b(?:finds?|found|finding|discovers?|discovering|uncovers?|uncovering|pulls?\\s+out|pulling\\s+out|picks?\\s+up|picking\\s+up|spots?|spotting|notices?|noticing)\\s+${SOLO_NP}`, "giu");
/** never taken out of a room: its furniture and the body */
const SOLO_FIXTURE = /^(?:bed|beds|pillow|pillows|sheet|sheets|blanket|blankets|covers|mattress|chair|chairs|door|doorway|curtain|curtains|lamp|light|wall|walls|floor|window|table|desk|rail|handle|counter|station|corner|room|hall|corridor|hand|hands|arm|arms|wrist|breath|gaze|eyes|head|face|shoulder|watch)$/i;
/** somebody arrives or stands — the moment has them ON THEIR FEET */
const SOLO_ON_FEET = /\b(?:steps?|stepping|walks?|walking|comes?|coming|hurries|hurrying|rushes|rushing|bursts?|bursting|edges?|edging|creeps?|creeping|slips?|slipping|pushes|pushing)\s+(?:back\s+|quickly\s+|slowly\s+)?(?:in|inside|into|through)\b|\b(?:enters?|entering|arrives?|arriving|stands?|standing|stops? short|stopping short|paces?|pacing)\b/i;
const SOLO_SEATED = /\b(?:sits?|sitting|seated|sat|lies|lying|kneel\w*|knelt|crouch\w*|squat\w*)\b/i;
const soloHeads = (re: RegExp, text: string): string[] => [...one(text).matchAll(re)].map((m) => m[2].toLowerCase());
const soloSaid = (words: string, head: string): boolean => new RegExp(`(?<![\\p{L}])${escRe(head)}s?(?![\\p{L}])`, "iu").test(words);
/** (what the picture of the two HELD that the picture alone loses — the overfit audit, §4.5: never what the one who stays holds) */
const SOLO_NOT_A_NAME = /^(?:the|a|an|her|his|their|she|he|they|close|through|in|on|at|as|and|with|while|when|then|both|behind|beside|inside|outside)$/i;
const soloHeldGone = (words: string, moment: string, absent: unknown): string[] => {
  const out: string[] = [];
  for (const m of words.matchAll(SOLO_HELD)) {
    const before = words.slice(0, m.index ?? 0).split(/[.;!?]/).pop() || "";
    const names = [...before.matchAll(/(?<![\p{L}\p{N}'’])\p{Lu}[\p{L}'’-]+/gu)].map((x) => x[0]).filter((w) => !SOLO_NOT_A_NAME.test(w));
    const who = names.length ? names[names.length - 1] : "";
    const stays = !!who && nameKey(who) !== nameKey(one(absent)) && namedIn(who, moment);
    if (!stays) out.push(m[2].toLowerCase());
  }
  return out;
};
/** WHAT THE STRETCH'S PICTURE CHANGES from the place's picture of the two, besides the absent one (soloRunPicture's `gone` and
 *  `stands`): `gone` — a thing the picture of the two has HELD (`masterWords`, the words it was drawn from) or a later shot of
 *  the stretch FINDS (`later`), that the stretch's first `moment` does not name (a room's furniture and the body never count),
 *  three at most; `stands` — the first moment has the one alone arriving or standing (never sitting, kneeling or crouching).
 *  The eighth film: shot 10's "holding the note out", shot 8's "finds a folded note", shot 6's "steps inside room nine" →
 *  { gone: ["the note"], stands: true }. ACTED_SOLO_OWN=off: { gone: [], stands: false } — the picture as before. */
export function soloRunOwn(o: { masterWords: unknown; moment: unknown; later?: ReadonlyArray<unknown> | null; absent?: unknown; env?: Record<string, string | undefined> }): { gone: string[]; stands: boolean } {
  if (!soloOwnOn(o.env)) return { gone: [], stands: false };
  const moment = one(o.moment);
  // (THE OVERFIT AUDIT, 2026-12-06 — §4.5, the owner: "millions of films made with all realms of generations and requests":
  //  everything the picture of the two had HELD was taken out of the picture alone — the cup in HER own hand too, when she is the
  //  one who stays. A held thing goes now only when its holder — the last name before the verb, in its own sentence — is the
  //  absent one, or is not the one this first moment names; what a later shot FINDS still goes.)
  const found = [...soloHeldGone(one(o.masterWords), moment, o.absent), ...(o.later || []).flatMap((w) => soloHeads(SOLO_FOUND, one(w)))];
  const gone: string[] = [];
  for (const head of found) if (!SOLO_FIXTURE.test(head) && !soloSaid(moment, head) && !gone.includes(`the ${head}`)) gone.push(`the ${head}`);
  return { gone: gone.slice(0, 3), stands: SOLO_ON_FEET.test(moment) && !SOLO_SEATED.test(moment) };
}
// (the repair of round 6 — never ordinary movement inside the place: "steps in closer", "walks in a slow circle", "enters the
//  vitals into the computer", "slips into the chair", "comes into view", "steps into the lamp's weak light", "walks through the
//  dark ward"; "through" only a door. Still read as one: "steps into the corridor", which may be a way OUT — not told apart)
const ARRIVE_VERB = "(?:(?:enters?|entering)(?!\\s+(?:the\\s+|her\\s+|his\\s+|their\\s+)?(?:[\\p{L}-]+\\s+)?(?:code|vitals|numbers?|data|dose|time|password|readings?|notes?|details)\\b)|arrives?|arriving|(?:steps?|stepping|comes?|coming|walks?|walking|hurries|hurrying|rushes|rushing|bursts?|bursting|slips?|slipping)\\s+(?:back\\s+|quickly\\s+|slowly\\s+)?(?:in(?!\\s+(?:close|closer|a|an)\\b)|inside|into(?!\\s+(?:view|(?:the|her|his|their)\\s+(?:[\\p{L}'’-]+\\s+){0,2}(?:light|beam|glow|shadows?|chair|seat|pocket)\\b))|through\\s+the\\s+door(?:way)?)|appears?\\s+(?:in|at)\\s+the\\s+door(?:way)?)";
// (…and going to fetch somebody is leaving — the repair of round 6: "Jamal goes to get the doctor" then "hurries back in" was read
//  as one arrival made twice)
const EXIT_VERB = "(?:leaves|leaving|exits?|exiting|(?:goes|going|walks?|walking|steps?|stepping|slips?|slipping|hurries|hurrying|rushes|rushing|runs?|running|backs?|backing|heads?|heading)\\s+(?:back\\s+|quickly\\s+|slowly\\s+)?(?:out|away|off)|(?:goes|going|runs?|running|hurries|hurrying|rushes|rushing|heads?|heading|dashes|dashing)\\s+(?:off\\s+|out\\s+)?(?:to\\s+(?:get|fetch|find|call|wake)|for\\s+help)|is\\s+gone)";
/** (between a name and its verb: a turn to another clause — "Valentina looks up as Jamal steps into room nine" is Jamal's
 *  arrival, never hers — or another capitalised word, somebody else's name) */
const CLAUSE_TURN = /\b(?:as|while|when|whenever|where|until|before|after|because|who|whom|which|that|then|but|so|once)\b/i;
const ANOTHER_NAME = /(?<![\p{L}\p{N}'’])\p{Lu}[\p{L}'’-]*/u;
const doneBy = (verb: string) => (visual: unknown, name: string): boolean => {
  const k = nameKey(name);
  if (!k) return false;
  for (const m of one(visual).matchAll(new RegExp(`(?<![\\p{L}])${escRe(k)}(?![\\p{L}])([^,.;!?]{0,40}?)\\b${verb}\\b`, "giu"))) {
    // (…and never their POSSESSIVE — the repair of round 6: "Valentina freezes as Jamal's voice comes through the intercom" is his
    //  voice, not him; "Valentina's hand slips into her pocket" is her hand)
    if (!/^['’]s(?![\p{L}])/u.test(m[1]) && !CLAUSE_TURN.test(m[1]) && !ANOTHER_NAME.test(m[1])) return true;
  }
  return false;
};
/** DO THESE WORDS HAVE `name` COME IN — enter, arrive, step / walk / hurry in, appear in the doorway ("Jamal enters behind
 *  Valentina"; "Jamal steps quickly in beside the bed") — in the same clause as their name, with nobody else named between.
 *  "Jamal steps beside the empty bed" is no arrival; "Valentina looks up as Jamal steps into room nine" is none of hers. */
export const arrivesIn: (visual: unknown, name: string) => boolean = doneBy(ARRIVE_VERB);
/** (the repair of round 6c — ACTED_EXIT_SEEN, exitSeenOn: the ways a comedy, a thriller, a drama leaves — "storms out", "marches off
 *  down the corridor", "stomps off", "heads for the chapel doors", "makes for the door", "sprints for the exit". Off: EXIT_VERB) */
const OFF_VERBS = "storms?|storming|stomps?|stomping|march(?:es|ing)|strides?|striding|stalks?|stalking|sweeps?|sweeping|flounces?|flouncing|trudges?|trudging|shuffles?|shuffling|bolts?|bolting|dash(?:es|ing)|darts?|darting|wanders?|wandering|sprints?|sprinting|races?|racing|scurries|scurrying|scrambles?|scrambling";
const EXIT_VERB_SEEN = `(?:${EXIT_VERB}|(?:${OFF_VERBS})\\s+(?:back\\s+|quickly\\s+|slowly\\s+)?(?:out|away|off)|(?:heads?|heading|makes?|making|bolts?|bolting|dash(?:es|ing)|sprints?|sprinting|races?|racing|runs?|running|hurries|hurrying|rushes|rushing)\\s+(?:a\\s+(?:run|dash|break|beeline)\\s+)?for\\s+(?:the|a)\\s+(?:[\\p{L}'’-]+\\s+){0,2}?(?:doors?|doorway|exit|stairs|stairwell|lifts?|elevators?|street|car|corridor|hallway|chapel)|(?:is|was)\\s+gone\\s+(?:through|out|down|off))`;
/** …and do they LEAVE (leaves, exits, steps / walks / backs out, is gone)? */
const leavesOld = doneBy(EXIT_VERB);
const leavesSeen = doneBy(EXIT_VERB_SEEN);
const leavesIn = (visual: unknown, name: string): boolean => (exitSeenOn() ? leavesSeen(visual, name) : leavesOld(visual, name));

/* ---- 7 · THE FIGURE THE SCRIPT NAMES IS ITS FIGURE ---- */

/** THE SWITCH: ACTED_NAMED_FIGURE=old (or off) — the page finds a script's figure as before (storyThreat / threatFromWords
 *  only), and the engine reads it off the cast as posted. On: the figure the script NAMES ("figure" and its own cast line —
 *  namedFigure) is the film's thing first; the page never posts it as a talking row with a voice. */
export const namedFigureOn = (env?: Record<string, string | undefined>): boolean => !/^(?:old|off)$/.test(one(envOf(env).ACTED_NAMED_FIGURE).toLowerCase());

/* ---- 10 · NOBODY ARRIVES TWICE, NOTHING IS SAID TWICE ---- */

/** THE SWITCH: ACTED_ARRIVE_ONCE=off — heldFaults is never given `once`: no ARRIVE, no AGAIN, as before. */
export const arriveOnceOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_ARRIVE_ONCE);
/** SOMEBODY COMES INTO THE SAME PLACE TWICE with no exit between — per person of `pair`: an arrival (arrivesIn) in a shot, and
 *  another in a later shot of the same visit to that place (no shot set elsewhere between, no shot that has them leave, no
 *  shot marked "solo" for somebody else between). The eighth film: JAMAL in shot 9 ("Jamal enters behind Valentina") and
 *  shot 10 ("Jamal steps quickly in beside the empty hospital bed") → [{ who: "JAMAL", first: 8, again: 9 }]. `places`: each
 *  shot's place (a blank WHERE is the place before it, as the engine reads it). 0-based. */
export function arrivesTwice(scenes: ReadonlyArray<{ visual?: unknown; where?: unknown; solo?: unknown } | null | undefined>, pair: ReadonlyArray<string | null | undefined>, places?: ReadonlyArray<string | null | undefined> | null): Array<{ who: string; first: number; again: number }> {
  const wh = places ? scenes.map((_, i) => one(places[i]).toLowerCase()) : placesOf(scenes as ReadonlyArray<HeldScene | null | undefined>);
  const people: string[] = [];
  for (const p of pair) if (one(p) && !people.some((q) => nameKey(q) === nameKey(p))) people.push(one(p));
  const out: Array<{ who: string; first: number; again: number }> = [];
  for (const who of people) {
    let at = -1;
    scenes.forEach((s, i) => {
      if (at >= 0 && wh[i] !== wh[at]) at = -1;
      const mark = nameKey(s?.solo);
      if (mark && mark !== nameKey(who)) at = -1;
      if (arrivesIn(s?.visual, who)) {
        if (at >= 0) out.push({ who, first: at, again: i });
        at = i;
      } else if (at >= 0 && leavesIn(s?.visual, who)) at = -1;
    });
  }
  return out.sort((a, b) => a.again - b.again || a.first - b.first);
}
/** (the words a line is made of — no capitals, no punctuation, "don't" one word) */
const lineWords = (line: unknown): string[] => one(line).toLowerCase().replace(/[‘’`´]/g, "'").match(/[\p{L}\p{N}]+(?:'[\p{L}\p{N}]+)*/gu) || [];
/** (words that carry nothing of their own) */
const SAY_STOP = new Set(("a an the and but or so if of to in on at by for with from up out as is it its it's i i'm i've i'll i'd me my mine you you're you've your yours we we're our us he he's him his she she's her hers they they're them their this that that's these those there there's here be been being was were are am do does did don't doesn't didn't can can't could will won't would just not no yes all any what who how why when where have has had " +
  "one now then too very oh okay ok well right like get got go going gonna let let's know think need want see look come").split(" "));
/** TWO LINES NEXT TO EACH OTHER SAY THE SAME WORDS — each spoken line beside the line before it (a shot with no line between them
 *  does not part them): they share a run of four or more words in a row, one of them a word of its own ("read it with me"), or
 *  four or more words of their own. The eighth film: shot 9 "…I think you need to read it with me." and shot 10 "Read it with
 *  me, I can't make my eyes stay on the words long enough." → [{ first: 8, again: 9, words: "read it with me" }]. 0-based. */
export function saidTwice(scenes: ReadonlyArray<{ caption?: unknown } | null | undefined>): Array<{ first: number; again: number; words: string }> {
  // (…said by the SAME speaker — the repair of round 6: the other's echo is an answer, "She's not in her bed." / "What do you
  //  mean, not in her bed?"; the eighth film's "read it with me" was VALENTINA's twice)
  const lines = scenes.map((s, i) => ({ i, w: lineWords(lineOfCaption(s?.caption)), who: nameKey((/^\s*([^:]{1,40}):/.exec(one(s?.caption)) || [])[1]) })).filter((x) => x.w.length);
  const out: Array<{ first: number; again: number; words: string }> = [];
  for (let k = 1; k < lines.length; k++) {
    if (lines[k - 1].who !== lines[k].who) continue;
    const a = lines[k - 1].w, b = lines[k].w;
    // (the longest run of words both lines have, in a row)
    let best: string[] = [];
    for (let x = 0; x < a.length; x++) for (let y = 0; y < b.length; y++) {
      let r = 0;
      while (x + r < a.length && y + r < b.length && a[x + r] === b[y + r]) r++;
      if (r > best.length) best = a.slice(x, x + r);
    }
    const own = (w: string): boolean => w.length > 2 && !SAY_STOP.has(w);
    const shared = [...new Set(a.filter(own))].filter((w) => b.includes(w));
    if (best.length >= 4 && best.some(own)) out.push({ first: lines[k - 1].i, again: lines[k].i, words: best.join(" ") });
    else if (shared.length >= 4) out.push({ first: lines[k - 1].i, again: lines[k].i, words: shared.join(", ") });
  }
  return out;
}
/** ARRIVE and AGAIN — what heldFaults holds with `once`, each with what the one rewrite is told (`ask`). Only the LATER shot is
 *  asked: the first arrival is the one the film shows (the stretch alone ends before it — soloRunOf), and the first line is the
 *  one said. Its ask is said so that it holds whatever else the rewrite makes of that shot (round 5's FOUND may make it an
 *  insert, its line carried to the next shot). */
function onceFaults(s: ReadonlyArray<HeldScene | null | undefined>, people: ReadonlyArray<string | null | undefined>): HeldFault[] {
  const out: HeldFault[] = [];
  const wh = placesOf(s);
  for (const a of arrivesTwice(s, people, wh)) {
    // (the place by its name — its WHERE up to the first comma: "room nine")
    const where = noQuotes(one(s[a.again]?.where) || one(s[a.first]?.where) || wh[a.again]).split(/[,;—–]/)[0].trim().slice(0, 60) || "the same place";
    const why = `${a.who} comes into "${where}" in shot ${a.first + 1} and AGAIN in shot ${a.again + 1}, never having left`;
    out.push({ rule: "ARRIVE", shots: [a.again], why, ask: `· ${a.who} ARRIVES TWICE — ${why}. Somebody comes in ONCE: shot ${a.first + 1} keeps ${a.who}'s arrival, exactly as it is. REWRITE shot ${a.again + 1} so that nobody comes in again in it: from shot ${a.first + 1} on, ${a.who} is ALREADY THERE. Its VISUAL never has ${a.who} enter, step in, walk in, hurry in or arrive; where it shows them, ${a.who} is simply there beside the other, in that same place, doing the next thing the story needs. It keeps its WHERE.` });
  }
  for (const d of saidTwice(s)) {
    // (never the LAST shot: its line is R3's — the ending is seen, not said — and one ask must not say both "no line" and
    //  "rewrite its line": the repair of round 6)
    if (d.again === s.length - 1) continue;
    const why = `shot ${d.first + 1}'s line and shot ${d.again + 1}'s line, one after the other, say the same words ("${noQuotes(d.words).slice(0, 60)}")`;
    out.push({ rule: "AGAIN", shots: [d.again], why, ask: `· THE SAME WORDS TWICE — ${why}: the second line says nothing new. REWRITE shot ${d.again + 1}'s line — the same speaker, about as long (wherever this rewrite puts it) — so that it moves the moment on, in words of its own: what is said next, never "${noQuotes(d.words).slice(0, 60)}" again and nothing else shot ${d.first + 1}'s line already said.` });
  }
  return out;
}

/* ═══════════════════ ROUND 6b — WHERE ITS WORDS PUT THEM, AND A CLOCK THAT AGREES WITH THE STORY (2026-12-02) ═══════════════════
 * "The Pillow's Cold Note" — the live writer's script on build 6a782d57, written through the customer's Horror room (the writer
 * lab's live-after2/nurse-13e.json). The engine's hold asked nothing of it and the lab's grader passed it; watched as a viewer, it
 * has two faults the film would show:
 *   F1 · THE WRONG PLACE — its scene "VALENTINA ALONE: … she steps into room nine to find the bed empty, the blanket flat and cold
 *        … She lifts the pillow" was set in the CORRIDOR. Shot 6 pushes open the door marked nine; shot 8, "Valentina stands in the
 *        doorway staring at the flat, cold blanket", and shot 9's insert, "lifts the pillow and pulls out a folded note", would be
 *        drawn in the corridor, and shot 10 jumps to "beside the empty bed in room nine". So, in code with no ask (placeByWords —
 *        run inside personInserts, the first of the script's free fixes film-engine.server.ts already calls): after a shot that
 *        takes them in at a place's own door, the shots whose words have them at that place's OWN things — its bed, the bed's
 *        pillow and blanket — are set there. The shot at the door stays where it is, and so does every look in from outside
 *        ("through the open door they see…" is the sighting) and a thing of the place they left (the station's clock). The one of
 *        the two alone there is alone THERE: the "solo" marks left behind go, so the stretch the engine films alone (soloRunOf —
 *        its first marked shot opens it, and it never crosses a place) is the one in that room, the other arriving after it,
 *        never standing in it before he comes in. A shot whose words still put them at another place's things, with no way in
 *        before it, goes back in the ONE rewrite (heldFaults' PLACE).
 *   F2 · THE CLOCK DISAGREES WITH THE STORY — the idea's time is 2:30; shot 4's station clock read 2:30 BEFORE the turn, then "it's
 *        almost time to round" and "It's almost half past" were said, and shot 7 showed the same clock, "its red digits changed
 *        since last shown" — at 2:30 again. clockAtTurn now makes the later clock the turn's (2:30) and the earlier one read what
 *        the story says (2:25: "almost half past"); a clock shown again reads later than before. A clock that reads the time while
 *        a line after it still says it is coming, with no later clock to take the time, goes back in the ONE rewrite (HOURS).
 * Pure (tests/acted-writer-round6b.test.ts). ACTED_PLACE_WORDS=off and ACTED_CLOCK_STORY=off: as before, byte for byte. */

/** THE SWITCH for F1: ACTED_PLACE_WORDS=off — no shot is moved (placeByWords) and heldFaults holds no PLACE. */
export const placeWordsOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_PLACE_WORDS);
/** THE SWITCH for F2: ACTED_CLOCK_STORY=off — clockAtTurn as round 5 left it, and heldFaults holds no HOURS. */
export const clockStoryOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_CLOCK_STORY);

/* ---- F1 · THE PLACE ITS WORDS PUT THEM IN ---- */

/** What belongs to a room and stays in it — never a door, a wall, a floor, a window or a light: every place has those. Singular. */
const PLACE_FIXTURE = /^(?:bed|cot|crib|cradle|gurney|stretcher|wheelchair|corner|closet|wardrobe|cupboard|cabinet|shelf|shelve|desk|counter|station|chair|armchair|sofa|couch|bench|table|sink|bathtub|bath|tub|shower|toilet|mirror|fireplace|hearth|furnace|boiler|staircase|stairwell|stair|banister|altar|pew|nightstand|dresser|bookcase|bunk|console|switchboard|monitor|machine|pillow|blanket|sheet|bedsheet|mattress|cover|duvet|quilt|bedclothe|bedrail|headboard|bedside|bedframe|linen)$/;
/** …and the bed's own: a hand at the pillow is where the bed is */
export const BED_OWN: readonly string[] = ["pillow", "blanket", "sheet", "bedsheet", "mattress", "cover", "duvet", "quilt", "bedclothe", "bedrail", "headboard", "bedside", "bedframe", "linen"];
/** (the words that open a thing's name, and those that end it) */
const NP_OPEN = new Set(["the", "a", "an", "her", "his", "their", "its", "one", "that", "this", "each", "every"]);
const NP_CLOSE = new Set([...THING_ENDS, "of", "and", "or", "but", "where", "when", "is", "are", "was", "were", "has", "have", "had", "who", "which"]);
const singularOf = (w: string): string => (/(?:ch|sh|x|ss)es$/.test(w) ? w.slice(0, -2) : /ss$/.test(w) ? w : /s$/.test(w) ? w.slice(0, -1) : w);
/** THE FIXTURES THESE WORDS NAME AS THINGS — "the flat, cold blanket", "the nurses' station", "her dark corner" — never a word with
 *  no "the" or "her" before it ("The Old Patient In Bed Nine" is her name; "covers her mouth" is a deed). Singular, in order. */
export function fixturesNamed(text: unknown): string[] {
  const toks = one(text).toLowerCase().match(/[\p{L}\p{N}'’-]+|[.;:!?]/gu) || [];
  const out: string[] = [];
  for (let i = 0; i < toks.length; i++) {
    if (!NP_OPEN.has(toks[i])) continue;
    for (let k = i + 1; k <= i + 4 && k < toks.length; k++) {
      const w = toks[k];
      if (/^[.;:!?]$/.test(w) || NP_OPEN.has(w) || NP_CLOSE.has(w)) break;
      const s = singularOf(w.replace(/['’]s?$/, ""));
      if (PLACE_FIXTURE.test(s) && !out.includes(s)) out.push(s);
    }
  }
  return out;
}
/** A PLACE AS ITS WHERE NAMES IT — "room nine, a dim hospital room with one bed, …" → its name "room nine" (the words before the
 *  first comma, past "the inside of", up to where they say where it is: "the corridor OUTSIDE room nine" is a corridor), its noun
 *  "room", its number "nine"; and the fixtures the whole WHERE names (bed, corner). */
export type PlaceNamed = { label: string; name: string; noun: string; id: string; fixtures: string[] };
export function placeNamed(label: unknown): PlaceNamed {
  const l = noQuotes(one(label));
  const head = (l.split(/[,;:—–(]/)[0] || "").trim().toLowerCase()
    .replace(/^(?:the\s+)?(?:inside|interior)\s+of\s+/, "")
    .replace(/\s+(?:at|in|on|of|outside|inside|by|near|beside|behind|under|above|below|with|beyond|off|along|from|down|up|across|over|past|where|that|which)\s[\s\S]*$/, "")
    .replace(/^(?:(?:the|a|an|this|that|same|one)\s+)+/, "").trim();
  const words = head.split(/\s+/).filter(Boolean);
  const last = words[words.length - 1] || "";
  const id = words.length > 1 && (/^\d{1,3}$/.test(last) || NUMBER_WORDS.includes(last)) ? last : "";
  const noun = id ? words[words.length - 2] : singularOf(last.replace(/['’]s?$/, ""));
  return { label: one(label), name: id ? `${noun} ${id}` : head, noun, id, fixtures: fixturesNamed(l) };
}
/** (a number said as a word or as digits: "nine" or "9") */
const idSaid = (id: string): string => { const k = NUMBER_WORDS.indexOf(id); return /^\d+$/.test(id) ? (NUMBER_WORDS[Number(id)] ? `${id}|${NUMBER_WORDS[Number(id)]}` : id) : k >= 0 ? `${escRe(id)}|${k}` : escRe(id); };
/** the place by its name, as words say it: "room nine" ("room 9", "room number nine"); one with no number, "the basement" */
const placeNameRe = (p: PlaceNamed): string => (p.id
  ? `(?:the\\s+)?${escRe(p.noun)}\\s+(?:number\\s+)?(?:${idSaid(p.id)})(?![\\p{L}\\p{N}])`
  : `(?:the|a|an|her|his|their)\\s+(?:[\\p{L}'’-]+\\s+){0,2}?${escRe(p.noun)}(?:s|es)?(?![\\p{L}\\p{N}])`);
/** (…said as an owner it is not where they are: "waits in room nine's doorway" is at its threshold, in the corridor — the repair
 *  of round 6b) */
const NOT_POSSESSIVE = "(?![’']s(?![\\p{L}]))";
/** …and its own door: "the door marked nine", "the door of room nine", "room nine's door", "the basement door" */
const placeDoorRe = (p: PlaceNamed): string => (p.id
  ? `(?:(?:the|a|its)\\s+(?:[\\p{L}'’-]+\\s+){0,2}?door\\s+(?:(?:marked|numbered|labell?ed|of|to|for|into)\\s+)?(?:${escRe(p.noun)}\\s+)?(?:number\\s+)?(?:${idSaid(p.id)})|(?:the\\s+)?${escRe(p.noun)}\\s+(?:${idSaid(p.id)})['’]s\\s+(?:[\\p{L}'’-]+\\s+)?door)(?![\\p{L}\\p{N}])`
  : `(?:(?:the|a|its)\\s+(?:[\\p{L}'’-]+\\s+)?${escRe(p.noun)}\\s+door|(?:the|a)\\s+door\\s+(?:of|to|into)\\s+(?:the\\s+)?(?:[\\p{L}'’-]+\\s+){0,2}?${escRe(p.noun)})(?![\\p{L}\\p{N}])`);
const GOES = "(?:steps?|stepping|stepped|walks?|walking|walked|goes|going|went|slips?|slipping|slipped|heads?|heading|headed|moves?|moving|moved|creeps?|creeping|crept|edges?|edging|edged|comes?|coming|came|hurries|hurrying|hurried|rushes|rushing|rushed|runs?|running|ran|ducks?|ducking|ducked|tiptoes?|tiptoeing|tiptoed|ventures?|venturing|ventured|strides?|striding|strode|pushes|pushing|pushed)\\s+(?:(?:back|alone|quickly|slowly|cautiously|carefully|inside)\\s+){0,2}";
const OPENS = "(?:push(?:es|ing|ed)?|eas(?:es|ing|ed|e)|open(?:s|ing|ed)?|swing(?:s|ing)?|swung|nudg(?:es|ing|ed|e)|shoulder(?:s|ing|ed)?|unlock(?:s|ing|ed)?|crack(?:s|ing|ed)?)\\s+(?:open\\s+)?";
/** DO THESE WORDS TAKE SOMEBODY IN — at that place's own door, or by its name? "pushing open the door marked nine", "steps into
 *  room nine", "enters the basement": the way in. That shot is at the threshold, and stays where it is set. */
export function goesInto(visual: unknown, p: PlaceNamed): boolean {
  const v = one(visual);
  if (!v || !p.noun) return false;
  return new RegExp(`(?<![\\p{L}])(?:${GOES}(?:in|into|inside)\\s+|(?:enters?|entering|entered)\\s+)${placeNameRe(p)}`, "iu").test(v)
    || new RegExp(`(?<![\\p{L}])(?:${OPENS}|${GOES}through\\s+)${placeDoorRe(p)}`, "iu").test(v);
}
/** A LOOK IN FROM WHERE THEY STAND — never them inside it: "through the open door they see…", "toward room nine", "from the
 *  doorway", "down the corridor", "peers in". */
const LOOKS_IN = /(?<![\p{L}])(?:through\s+(?:[\p{L}'’-]+\s+){0,3}?(?:door|doorway|window|glass|gap|crack|opening|pane|curtain)s?|(?:from|across|down|along)\s+(?:the|her|his|their)\s+(?:[\p{L}'’-]+\s+){0,2}?(?:doorway|threshold|corridor|hall|hallway|ward|landing)|toward|towards|(?:peers?|peering|peeks?|peeking|looks?|looking|glances?|glancing|gazes?|gazing)\s+(?:in|into|inside|through))(?![\p{L}])/iu;
/** (once they are inside, no look keeps a shot outside — the repair of round 6b: "Hearing Jamal's call FROM THE CORRIDOR, she
 *  turns TOWARD the door" is a shot in the room; only the place they left's own things, the other's shot, or a step out do) */
/** somebody steps back out — what comes after is not inside */
const STEPS_OUT_OLD = /(?<![\p{L}])(?:(?:steps?|stepping|backs?|backing|walks?|walking|hurries|hurrying|rushes|rushing|stumbles?|stumbling|comes?|coming|goes|going|runs?|running|retreats?|retreating)\s+(?:back\s+)?out|leaves|leaving|exits?|exiting)(?![\p{L}])/iu;
// (…and, the repair of round 6c — ACTED_EXIT_SEEN — "storms out", "marches out", "bolts out", as EXIT reads them)
const STEPS_OUT_SEEN = new RegExp(`(?<![\\p{L}])(?:(?:steps?|stepping|backs?|backing|walks?|walking|hurries|hurrying|rushes|rushing|stumbles?|stumbling|comes?|coming|goes|going|runs?|running|retreats?|retreating|${OFF_VERBS})\\s+(?:back\\s+)?out|leaves|leaving|exits?|exiting)(?![\\p{L}])`, "iu");
const STEPS_OUT = { test: (v: string): boolean => (exitSeenOn() ? STEPS_OUT_SEEN : STEPS_OUT_OLD).test(v) };
/** (a name only CALLED for is not there: "she calls out for Jamal" — nor one only HEARD, the repair of round 6b: "Hearing Jamal's
 *  distant call from the corridor", "Jamal's voice") */
const calledFor = (visual: string, name: string): boolean => new RegExp(`(?:calls?|calling|called|shouts?|shouting|yells?|yelling|cries|crying|hears?|hearing|heard)\\b[^.;]{0,25}${escRe(name)}|${escRe(name)}['’]s\\s+(?:[\\p{L}-]+\\s+){0,2}?(?:call|calls|voice|shout|shouts|cry|cries|footsteps)(?![\\p{L}])`, "iu").test(visual);
export type PlaceMove = { at: number; to: string; from: string; door: number; why: string };
/** A SHOT IS SET WHERE ITS WORDS PUT THEM. For each place the film goes to next (B, straight after a run of shots set in A): when a
 *  shot of that run takes somebody in at B's own door or by B's name (goesInto — "pushing open the door marked nine"), the shots
 *  after it whose own words (the VISUAL, and an insert's THING) have them at B's OWN things — what B's WHERE and B's own shots
 *  name and A's WHERE does not (its bed, its corner), and the bed's own pillow, blanket and sheet — or "in room nine", are set in
 *  B, from the first of them on; so is a shot after that first one that names none of A's own things, when it is known who went in
 *  alone (the "solo" marks of the shots with B's things; with none, the one the way in names, or its speaker). Never moved: the shot
 *  at the door (unless its own words already have them at B's things); a look in from where they stand before the first (the
 *  sighting); a shot whose words name A's own things (the station's clock); anything from a shot that has somebody step back out;
 *  a shot of the other's. When the one alone is back at A's own things in a shot of their own with no step out ("hurries back to
 *  the nurses' station"), nothing of that run moves (PLACE asks). When a shot of the one alone, marked "solo", went in, that one's
 *  marks on the shots left in A go (`unsolo`): the stretch the engine films alone (soloRunOf — its FIRST marked shot opens it, and
 *  it never crosses a place) is then the one in B, where the other arrives after it. `moved`: each shot moved, where from and to,
 *  the shot at the door, and the thing that put it there ("" — nothing of A's, after one that did). (Round 6b's repair: the rules
 *  after "Never moved" as they now stand.) ACTED_PLACE_WORDS=off: the script as it came. */
export function placeByWords<T extends HeldScene>(scenes: ReadonlyArray<T>, o: { people?: ReadonlyArray<string | null | undefined> | null; env?: Record<string, string | undefined> } = {}): { scenes: T[]; moved: PlaceMove[]; unsolo: number[] } {
  const out = scenes.slice();
  const moved: PlaceMove[] = [];
  const unsolo: number[] = [];
  const n = scenes.length;
  if (!placeWordsOn(o.env) || n < 3) return { scenes: out, moved, unsolo };
  const wh = placesOf(scenes);
  const runs: Array<{ from: number; to: number; key: string }> = [];
  wh.forEach((k, i) => { const r = runs[runs.length - 1]; if (r && r.key === k) r.to = i; else runs.push({ from: i, to: i, key: k }); });
  const label = (k: string): string => one(scenes[wh.indexOf(k)]?.where);
  const visual = (i: number): string => one(scenes[i]?.visual);
  const words = (i: number): string => `${visual(i)} ${one(scenes[i]?.thing)}`;
  const speaker = (i: number): string => nameKey((/^\s*([^:]{1,40}):/.exec(one(scenes[i]?.caption)) || [])[1]);
  const people = [...(o.people || []).map((p) => one(p)), ...scenes.map((s) => (/^\s*([^:]{1,40}):/.exec(one(s?.caption)) || [])[1] || "")].filter((p, x, a) => !!nameKey(p) && a.findIndex((q) => nameKey(q) === nameKey(p)) === x);
  for (let r = 0; r + 1 < runs.length; r++) {
    const A = runs[r], B = runs[r + 1];
    if (!A.key || !B.key) continue;
    const pa = placeNamed(label(A.key)), pb = placeNamed(label(B.key));
    if (!pb.noun || (pa.noun === pb.noun && pa.id === pb.id)) continue;
    // (the way in: the last shot of the run that takes them in at B's door — what comes after a shot that has them step back out
    //  is not inside, below)
    let door = -1;
    for (let i = A.from; i <= A.to; i++) if (goesInto(visual(i), pb)) door = i;
    if (door < 0 || door >= A.to) continue;
    // (B's own things: its WHERE's and what its own shots name — never a look from them — less what A's WHERE has too)
    const aLabel = new Set(fixturesNamed(pa.label));
    const bOwn = new Set([...pb.fixtures, ...shots(0, n).filter((i) => wh[i] === B.key && !LOOKS_IN.test(visual(i))).flatMap((i) => fixturesNamed(words(i)))]);
    const bThings = [...bOwn].filter((x) => !aLabel.has(x));
    if (bThings.includes("bed")) bThings.push(...BED_OWN.filter((x) => !aLabel.has(x) && !bThings.includes(x)));
    // (A's own things: its WHERE's, and what its shots up to the door name, that are not B's)
    const aThings = [...new Set([...aLabel, ...shots(A.from, door + 1).flatMap((i) => fixturesNamed(words(i)))])].filter((x) => !bOwn.has(x) && !(bThings.includes("bed") && BED_OWN.includes(x)));
    const named = (i: number, things: ReadonlyArray<string>): string => fixturesNamed(words(i)).find((x) => things.includes(x)) || "";
    const ofA = (i: number): boolean => !!named(i, aThings) || (!!pa.noun && new RegExp(`(?<![\\p{L}])(?:the|this|that)\\s+(?:[\\p{L}'’-]+\\s+){0,2}?${escRe(pa.noun)}(?:s|es)?(?![\\p{L}])`, "iu").test(words(i)));
    const inB = (i: number): string => (LOOKS_IN.test(visual(i)) || ofA(i) ? "" : named(i, bThings) || (new RegExp(`(?<![\\p{L}])(?:in|inside)\\s+${placeNameRe(pb)}${NOT_POSSESSIVE}`, "iu").test(words(i)) ? pb.name : ""));
    let first = -1;
    // (the repair of round 6b: a way in whose own words already have them at B's things — "steps into room nine and finds bed nine
    //  empty, its sheets flat" — is inside, and goes in with the rest)
    for (let i = inB(door) ? door : door + 1; i <= A.to && !STEPS_OUT.test(visual(i)); i++) if (inB(i)) { first = i; break; }
    if (first < 0) continue;
    // (whose stretch it is: the one the shots with B's things are marked "solo" for — and then a shot of the other's stays. The
    //  repair: nothing marked — the one the way in takes in, when its words name one, else the one who speaks in it)
    const marks = new Set(shots(first, A.to + 1).filter((i) => !!inB(i)).map((i) => nameKey(scenes[i]?.solo)).filter(Boolean));
    const inDoor = people.filter((p) => namedIn(p, visual(door)) && !calledFor(visual(door), p));
    const alone = marks.size === 1 ? [...marks][0] : marks.size ? "" : inDoor.length === 1 ? nameKey(inDoor[0]) : !inDoor.length ? speaker(door) : "";
    const otherHere = (i: number): boolean => !!alone && ((!!speaker(i) && speaker(i) !== alone) || people.some((p) => nameKey(p) !== alone && namedIn(p, visual(i)) && !calledFor(visual(i), p)));
    const insertAt = (i: number): boolean => one(scenes[i]?.beat).toLowerCase() === "insert";
    // (the repair: once inside, a shot goes in unless it names the place they left's own THINGS, is the other's, or has a step
    //  out — "from the corridor", "toward the corridor" is where they hear or look FROM; with nobody known to be alone, only a shot
    //  whose own words have them at B's things goes. And the one alone back at A's own things in a shot of their own, with no
    //  step "out" — "hurries back to the nurses' station" — makes nothing certain: nothing of this run moves, PLACE asks)
    const go: number[] = [];
    let back = false;
    for (let i = first; i <= A.to && !STEPS_OUT.test(visual(i)); i++) {
      if (!!alone && !insertAt(i) && !!named(i, aThings) && !otherHere(i)) { back = true; break; }
      if (inB(i) || (!!alone && !named(i, aThings) && !otherHere(i))) go.push(i);
    }
    if (back) continue;
    for (const i of go) {
      out[i] = { ...out[i], where: label(B.key) };
      moved.push({ at: i, to: label(B.key), from: label(A.key), door, why: inB(i) });
    }
    // (the repair: the marks left behind go only when a shot of the one alone, with them in it — not an insert — went in: else the
    //  stretch there would be an insert, or nothing, and the walk to the door would be filmed with the two)
    if (alone && go.some((i) => !insertAt(i) && nameKey(scenes[i]?.solo) === alone)) for (let i = A.from; i <= A.to; i++) {
      if (go.includes(i) || nameKey(out[i]?.solo) !== alone) continue;
      const { solo: _solo, ...rest } = out[i] as T & { solo?: unknown };
      out[i] = rest as unknown as T;
      unsolo.push(i);
    }
  }
  return { scenes: out, moved, unsolo };
}
/** a hand or a body AT a thing — never a look */
const TOUCHES = "(?:lift(?:s|ing|ed)?|pull(?:s|ing|ed)?(?:\\s+(?:out|back|up|aside))?|touch(?:es|ing|ed)?|smooth(?:s|ing|ed)?|press(?:es|ing|ed)?|grip(?:s|ping|ped)?|pat(?:s|ting|ted)?|straighten(?:s|ing|ed)?|tuck(?:s|ing|ed)?|strip(?:s|ping|ped)?|fold(?:s|ing|ed)?\\s+back|turn(?:s|ing|ed)?\\s+down|feel(?:s|ing)?|felt|(?:reach(?:es|ing|ed)?|slid(?:es|ing|e)?\\s+(?:her|his|their|a)\\s+hand)\\s+(?:under|beneath|into|across|over|for)|(?:sits?|sitting|sat|lies|lying|lay|kneels?|kneeling|knelt|crouch(?:es|ing|ed)?|perch(?:es|ing|ed)?|leans?|leaning|leaned|bends?|bending|bent|stands?|standing|stood|climbs?|climbing|climbed)\\s+(?:down\\s+)?(?:on|onto|beside|by|at|over|next\\s+to|against|in))";
/** (somebody IN a place by its name: "stands alone in room nine") */
const STAYS_IN = "(?:stands?|standing|stood|waits?|waiting|sits?|sitting|sat|kneels?|kneeling|knelt|freezes?|freezing|froze|stops?|stopping|stopped|is|are|alone|already|still)\\s+(?:(?:alone|already|still|now|back)\\s+)?(?:in|inside)\\s+";
/** THE THING OF ANOTHER PLACE THESE WORDS HAVE SOMEBODY AT — "lifts the pillow", "kneels beside the bed" — its word; "" none. */
function touchesThing(words: string, things: ReadonlyArray<string>): string {
  if (!things.length) return "";
  const m = new RegExp(`(?<![\\p{L}])${TOUCHES}\\s+(?:the|a|an|her|his|their|its)\\s+(?:[\\p{L}\\p{N}'’-]+,?\\s+){0,3}?(${things.map((x) => `${escRe(x)}(?:s|es)?`).join("|")})(?![\\p{L}])`, "iu").exec(words);
  return m ? singularOf(m[1].toLowerCase()) : "";
}
/** PLACE — what heldFaults holds with `truth` (placeWordsOn): once placeByWords has set what it can where it belongs, a shot — never
 *  one of the last two (R4 holds where the ending is), never an insert — set in one place whose own words have somebody AT another place's own
 *  things (its bed, when that place's WHERE names one and this one's does not, and the bed's own: "lifts the pillow", "kneels beside
 *  the bed") or IN it by name ("stands alone in room nine" — never "in room nine's doorway"); never a look in from where they stand,
 *  nor the shot at its door. Its ask: make what it shows
 *  happen where it is set — the one rewrite keeps every WHERE. */
export function placeFaults(s: ReadonlyArray<HeldScene | null | undefined>, o: { env?: Record<string, string | undefined> } = {}): HeldFault[] {
  const n = s.length;
  if (!placeWordsOn(o.env) || n < 3) return [];
  const fixed = placeByWords(s.map((x) => x || {}), { env: o.env }).scenes;
  const wh = placesOf(fixed);
  const keys = wh.filter((k, i) => !!k && wh.indexOf(k) === i);
  if (keys.length < 2) return [];
  const said = new Map(keys.map((k) => [k, placeNamed(fixed[wh.indexOf(k)]?.where)] as const));
  const hits: Array<{ i: number; a: PlaceNamed; b: PlaceNamed; at: string }> = [];
  for (let i = 0; i < n - 2; i++) {
    const a = said.get(wh[i]);
    const v = one(fixed[i]?.visual), w = `${v} ${one(fixed[i]?.thing)}`;
    // (never an insert: nobody is in it, and the one rewrite can neither move it nor change its thing — takeHeld keeps an insert
    //  before the ending as it was unless the answer is the same insert)
    if (!a || LOOKS_IN.test(v) || one(fixed[i]?.beat).toLowerCase() === "insert") continue;
    for (const k of keys) {
      const b = said.get(k)!;
      if (k === wh[i] || !b.noun || (a.noun === b.noun && a.id === b.id) || goesInto(v, b)) continue;
      // (the repair of round 6b: only the other place's BED and the bed's own things — never a corner, a chair, shelves: every
      //  place has those, and "Jamal leans in the corner by the supply cart" in the corridor went back for a paid rewrite)
      const things = b.fixtures.includes("bed") && !a.fixtures.includes("bed") ? ["bed", ...BED_OWN.filter((x) => !a.fixtures.includes(x))] : [];
      const at = touchesThing(w, things) || (new RegExp(`(?<![\\p{L}])${STAYS_IN}${placeNameRe(b)}${NOT_POSSESSIVE}`, "iu").test(w) ? b.name : "");
      if (at) { hits.push({ i, a, b, at }); break; }
    }
  }
  // (round 6c, W8 — ACTED_PLAN_PLACE: a room's bed brought into another place — "stands by an empty bed wheeled into the hallway"
  //  — the writer contorting a scene to the place it was given: bedsBrought)
  // (THE OVERFIT AUDIT, 2026-12-06 — §2.3. The owner: "a patient back in bed is extremely specific yo, we plan to have millions
  //  of films made with all realms of generations and requests". "A room's bed never leaves it" existed only for the bed-nine
  //  plans; in a hospital drama, a moving-day comedy or a horror scare ("the empty bed rolls out into the corridor by itself") a
  //  bed that moves is normal, and it spent the film's one paid rewrite. It is no longer a fault: nothing is brought. The
  //  harmless half — the plan's acts placed where their words put them, planPlaceByWords — stays on ACTED_PLAN_PLACE.)
  const brought: ReturnType<typeof bedsBrought> = [];
  if (brought.length) { hits.push(...brought); hits.sort((x, y) => x.i - y.i); }
  if (!hits.length) return [];
  const why = hits.map((h) => (brought.includes(h) ? `shot ${h.i + 1} is set in "${h.a.name}", and its words bring the bed of "${h.b.name}" into it — a room's bed never leaves it` : `shot ${h.i + 1} is set in "${h.a.name}", and its words have them ${h.at === h.b.name ? `in "${h.b.name}"` : `at the ${h.at} of "${h.b.name}"`}`)).join("; ");
  return [{ rule: "PLACE", shots: hits.map((h) => h.i), why, ask: `· A SHOT IS NOT WHERE ITS WORDS PUT THEM — ${why}. A shot's picture is drawn in the place it is SET in: REWRITE ${hits.length > 1 ? "each such shot" : "that shot"} so that what it shows happens there — from where they stand, what belongs to another place is only SEEN, through its open door, far off, never touched, sat on or lifted; or the shot shows something of its own place instead. It keeps its WHERE and its speaker, and its line stays about as long.` }];
}

/* ---- F2 · THE CLOCK AGREES WITH THE STORY ---- */

type ClockScene = { beat?: string | null; thing?: string | null; reads?: string | null; visual?: string | null };
const captionOf = (s: unknown): string => lineOfCaption((s as { caption?: unknown } | null | undefined)?.caption);
/** (the time is still coming: "almost", "nearly", "not yet" — before the time itself) */
const NOT_YET = /(?<![\p{L}])(?:almost|nearly|not yet|just before|close to|coming up on|nearing|approaching|getting on for)\s+/giu;
/** DOES THIS LINE SAY THE IDEA'S TIME IS STILL COMING — "It's almost half past" (an idea at half past), "nearly two-thirty", "not
 *  yet 2:30"; `loose`, also "it's almost time". */
export function timeNotYet(line: unknown, idea: unknown, o: { loose?: boolean } = {}): boolean {
  const t = ideaTime(idea);
  const l = one(line);
  if (!t || !l) return false;
  for (const m of l.matchAll(NOT_YET)) {
    const after = l.slice((m.index ?? 0) + m[0].length).replace(/^(?:it['’]?s\s+|the\s+)/i, "");
    const x = timesIn(after)[0];
    // (a whole time said there is that time alone — the repair of round 6b: "almost half past THREE" is no 2:30 still coming)
    if (x && x.at === 0) { if (storyKey(x, t) === nightKey(t)) return true; continue; }
    if (t.m === 30 && /^half\s+past(?![\p{L}])/iu.test(after)) return true;
    if (t.m === 15 && /^(?:a\s+)?quarter\s+past(?![\p{L}])/iu.test(after)) return true;
    if (t.m === 45 && /^(?:a\s+)?quarter\s+(?:to|till)(?![\p{L}])/iu.test(after)) return true;
    if (o.loose && /^time(?![\p{L}])/iu.test(after)) return true;
  }
  return false;
}
/** (the same clock, shown again: the same words, or the same key word — "the station clock", "a digital wall clock behind it" — IN
 *  THE SAME PLACE: the repair of round 6b — the station clock and room nine's wall clock are both "clock", and two clocks) */
const sameClock = (s: ReadonlyArray<ClockScene | null | undefined>, i: number, j: number): boolean => {
  const a = s[i]?.thing, b = s[j]?.thing;
  const ka = thingKey(a); if (ka && ka === thingKey(b)) return true;
  const ha = thingHead(a); if (!ha || ha !== thingHead(b)) return false;
  const wh = placesOf(s as ReadonlyArray<HeldScene | null | undefined>);
  return !wh[i] || !wh[j] || wh[i] === wh[j];
};
/** (a clock whose own words say it STOPPED is never read later when shown again — "still frozen at 2:30, not one digit changed") */
const CLOCK_STOPPED = /(?<![\p{L}])(?:stopp(?:ed|s)|frozen|freez(?:es|ing)|stuck|dead|still\s+(?:reads?|at|on|shows?|says?)|hasn['’]?t\s+moved|not\s+(?:one|a)\s+(?:digit|second|minute))(?![\p{L}])/iu;
const clockStopped = (x: ClockScene | null | undefined): boolean => CLOCK_STOPPED.test(`${one(x?.visual)} ${one(x?.thing)}`);
/** (a line that says it IS the idea's time now — "Half past two, right on time", "It's 2:30" — never "almost": the repair of round 6b) */
function saysTimeNow(line: string, idea: unknown): boolean {
  const t = ideaTime(idea);
  if (!t || !line) return false;
  return timesIn(line).some((x) => storyKey(x, t) === nightKey(t) && (x.at === 0 || TIME_NOW.test(line.slice(Math.max(0, x.at - 24), x.at))) && !/(?:almost|nearly)\s+$/i.test(line.slice(Math.max(0, x.at - 12), x.at)));
}
/** (clockAtTurn) IS THE CLOCK BEFORE THE TURN TOO EARLY TO BE THE TURN'S, with another clock just after it (`post`)? When a line
 *  between them says the time is still coming ("It's almost half past", "it's almost time"), or the later one is the SAME clock
 *  and already reads the idea's time — the writer put the time on it: the same thing shown twice reads differently, later. Never
 *  when a line between them says it IS the idea's time ("Half past two, right on time"): then the one before was right. */
function clockTooEarly(s: ReadonlyArray<ClockScene | null | undefined>, o: { idea: unknown; pre: number; post: number }): boolean {
  const t = ideaTime(o.idea);
  if (!t) return false;
  for (let j = o.pre + 1; j < o.post; j++) if (timeNotYet(captionOf(s[j]), o.idea, { loose: true })) return true;
  for (let j = o.pre + 1; j < o.post; j++) if (saysTimeNow(captionOf(s[j]), o.idea)) return false;
  const r = timesIn(readsOf(s[o.post]?.reads))[0];
  return !!r && storyKey(r, t) === nightKey(t) && sameClock(s, o.pre, o.post);
}
/** (clockStory) WHAT A CLOCK BEFORE THE TURN READS, in minutes of the night: the time a line after it (before `until`) says it is
 *  NOW, when that is before the idea's ("It's 2:15"); else five minutes before the idea's when a line there says it is nearly come
 *  ("It's almost half past", "it's almost time"); else a quarter of an hour before. After `floor` (an earlier clock's reading),
 *  and before the idea's time. */
function earlierKey(s: ReadonlyArray<ClockScene | null | undefined>, o: { idea: unknown; i: number; until: number; floor: number | null }): number {
  const t = ideaTime(o.idea)!;
  const kt = nightKey(t);
  let said: number | null = null, near = false;
  for (let j = o.i + 1; j < Math.min(o.until, s.length); j++) {
    const l = captionOf(s[j]);
    // (…read around the idea's own time — storyKey, the overfit audit §4.4)
    const x = timesIn(l).find((y) => storyKey(y, t) < kt && TIME_NOW.test(l.slice(Math.max(0, y.at - 24), y.at)));
    // (the repair of round 6b: "It's ALMOST 2:20" is not 2:20 yet — the clock reads a couple of minutes before it)
    if (x && said === null) said = storyKey(x, t) - (/(?:almost|nearly)\s+$/i.test(l.slice(Math.max(0, x.at - 12), x.at)) ? 2 : 0);
    if (timeNotYet(l, o.idea, { loose: true })) near = true;
  }
  let k = said !== null ? said : near ? kt - 5 : kt - 15;
  if (o.floor !== null && k <= o.floor) k = o.floor + 1;
  return Math.min(k, kt - 1);
}
/** (clockAtTurn, with clockStoryOn) EVERY OTHER CLOCK, IN THE STORY'S ORDER — `at`: the turn's clock, which reads the idea's time
 *  (-1: none); `before`: the clock it was taken from. Before the turn's clock (with none, up to the turn): one that reads the
 *  idea's time or later — or `before`, reading nothing earlier — reads what the story says (earlierKey); one shown again reads
 *  later than before it. After it: one that reads earlier than the idea's time reads a minute after it (round 5), and one shown
 *  again reads later than the one before it — a minute. */
function clockStory(s: ReadonlyArray<ClockScene | null | undefined>, o: { idea: unknown; turn: number; at: number; before: number; set: (i: number, x: { h: number; m: number }) => void; by: (d: number) => { h: number; m: number } }): void {
  const t = ideaTime(o.idea);
  if (!t) return;
  const kt = nightKey(t);
  const isClock = (i: number): boolean => one(s[i]?.beat).toLowerCase() === "insert" && clockThing(s[i]?.thing);
  const readKey = (i: number): number | null => { const r = timesIn(readsOf(s[i]?.reads))[0]; return r ? storyKey(r, t) : null; };
  const edge = o.at >= 0 ? o.at : o.turn + 0.5;
  let prev: { key: number; i: number } | null = null;
  for (let i = 0; i < s.length; i++) {
    if (!isClock(i)) continue;
    const k = readKey(i);
    // (…a clock the story has STOPPED is not "shown again, later" — the repair of round 6b)
    const again = !!prev && sameClock(s, prev.i, i) && !clockStopped(s[i]);
    if (i !== o.at && i < edge) {
      if ((k !== null && k >= kt) || (i === o.before && k === null)) o.set(i, o.by(earlierKey(s, { idea: o.idea, i, until: o.at >= 0 ? o.at : o.turn + 1, floor: prev ? prev.key : null }) - kt));
      else if (k !== null && again && prev && k <= prev.key && prev.key + 1 < kt) o.set(i, o.by(prev.key + 1 - kt));
    } else if (i !== o.at && k !== null) {
      let to: number | null = k < kt ? kt + 1 : null;
      if (again && prev && (to ?? k) <= prev.key) to = prev.key + 1;
      if (to !== null) o.set(i, o.by(to - kt));
    }
    const now = readKey(i);
    if (now !== null) prev = { key: now, i };
  }
}
/** HOURS — what heldFaults holds with `truth` (clockStoryOn): a clock insert that reads the idea's time or later, and a line after it
 *  — up to the shot after the turn, before the next clock, never one of the last two shots — that still says the time is coming
 *  ("It's almost half past", "nearly two-thirty"). clockAtTurn reads such a clock earlier when a clock just after the turn can show
 *  the time instead; this is the case it could not mend: the line is rewritten to agree. */
export function hoursFaults(s: ReadonlyArray<HeldScene | null | undefined>, o: { idea: unknown; turn?: number; env?: Record<string, string | undefined> }): HeldFault[] {
  const t = ideaTime(o.idea);
  const turn = Number.isFinite(Number(o.turn)) ? Math.round(Number(o.turn)) : -1;
  const n = s.length;
  if (!clockStoryOn(o.env) || !t || turn < 0) return [];
  const kt = nightKey(t);
  const isClock = (i: number): boolean => i >= 0 && i < n && one(s[i]?.beat).toLowerCase() === "insert" && clockThing(s[i]?.thing);
  const asked: number[] = [], said: string[] = [];
  for (let i = 0; i < n; i++) {
    const r = isClock(i) ? timesIn(readsOf(s[i]?.reads))[0] : undefined;
    // (THE OVERFIT AUDIT, 2026-12-06 — §4.4: "dinner at six" with a 5:45 clock was read as six already — every hour was a
    //  night's. It is read around the idea's own time now: storyKey.)
    if (!r || storyKey(r, t) < kt) continue;
    for (let j = i + 1; j <= Math.min(turn + 1, n - 3) && !isClock(j); j++) {
      const l = lineOfCaption(s[j]?.caption);
      if (l && timeNotYet(l, o.idea) && !asked.includes(j)) { asked.push(j); said.push(`shot ${i + 1}'s clock reads ${clockReads(r)}, and shot ${j + 1}'s line says it is not that time yet ("${noQuotes(l).slice(0, 60)}")`); }
    }
  }
  if (!asked.length) return [];
  const why = said.join("; ");
  return [{ rule: "HOURS", shots: asked, why, ask: `· THE CLOCK AND THE LINES DISAGREE — ${why}. Once a clock has shown the time, no line says it is still coming: REWRITE ${asked.length > 1 ? "each such line" : "that line"} so it agrees with the clock — by then it IS ${clockReads(t)} — the same speaker, about as long. Its VISUAL stays as it is.` }];
}
/** THE CLOCK INSERTS OF A SCRIPT — an "insert" whose thing is a clock or a watch (round 5's clockThing). 0-based. */
export function clockInserts(scenes: ReadonlyArray<ClockScene | null | undefined>): number[] {
  return scenes.map((s, i) => (one(s?.beat).toLowerCase() === "insert" && clockThing(s?.thing) ? i : -1)).filter((i) => i >= 0);
}

/* ═══════════════════ ROUND 6c — EVERY GENRE HELD; WHAT A SHOT SHOWED STAYS TRUE (2026-12-02) ═══════════════════
 * The live writer on build 6a782d57, through the customer's own rooms (the writer lab's live-after2/, its FOLLOWUPS.md):
 *   W5 · THE HELD CHECKS WERE HORROR'S ONLY (film-engine.server.ts held them under `grammar.restraint`): the Comedy room's "Four
 *        Minutes to Walk" had the best man's friend ARRIVE twice (shot 9 "hurries back in", shot 10 "hurries in") and her exit
 *        before his stretch alone never shown; the Drama room asked for 13 shots and got 11. The checks that are no genre's own —
 *        ARRIVE, AGAIN, PLACE, HOURS, the unseen VOICE, and this round's PROPS, POSITIONS, EXIT, ABSENT and COUNT — now hold every
 *        acted genre, in the same ONE rewrite; the horror film's own (R2 the figure early, R3 the ending seen, R4/R5 where the
 *        threat lives) stay horror's, and nothing of horror is asked of a drama (everyGenreOn — ACTED_EVERY_GENRE).
 *   W1 · PROPS — "The Figures Don't Lie" (live-after2/thriller-13a): the leather folder is closed in shot 4 and open in shot 7 with
 *        nobody opening it; on the desk in shot 9 and "only bare desk where it sat" in shot 11 with nobody taking it (propFaults —
 *        ACTED_PROPS_HELD).
 *   W2 · POSITIONS — the same film: Cordelia crosses to the door (5) and rests her hand beside the lamp (7); Radek stays seated (5)
 *        and grips the door handle (6) — nobody is seen moving (positionFaults — ACTED_POSITIONS_HELD).
 *   EXIT · somebody in the room just before the other's stretch alone THERE leaves unseen (exitFaults — ACTED_EXIT_SEEN).
 *   W4 · ABSENT — a shot of the stretch alone whose words have the other one THERE; a call heard from off is no presence: then it
 *        is an unseen voice, and VOICE holds what it says (absentFaults — ACTED_ABSENT_UNNAMED).
 *   W6 · COUNT — a film shorter than the slider asked for: the missing shots are ADDED in that same rewrite (countFaults —
 *        ACTED_COUNT_HELD).
 *   W3 · the whole place line pasted into a VISUAL ("both of them reading it in room nine, a quiet patient room with one dark
 *        corner the light never reaches") is said by its name, in code (placeLineShort — ACTED_PLACE_SHORT).
 *   W8 · an act whose own words put the two at another place's bed is set in that place BEFORE its scene is written
 *        (planPlaceByWords), and a shot that brings a room's bed into another place is a PLACE fault (ACTED_PLAN_PLACE).
 *        (THE OVERFIT AUDIT, 2026-12-06 — §2.3: the bed half is gone — "a patient back in bed is extremely specific yo": a bed
 *        that moves is no fault in any film now; planPlaceByWords stays.)
 *   W7 · (film-dialogue.server.ts) a sighting whose take's last frame lost somebody is taken ONCE more, with no end frame, and
 *        the better take is kept (sightRetakePick — ACTED_SIGHT_RETAKE).
 * Pure (tests/acted-writer-round6c.test.ts). Each switch =off: as before, byte for byte. */

/** THE SWITCH for W5: ACTED_EVERY_GENRE=off — the held checks run for horror only, as before. */
export const everyGenreOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_EVERY_GENRE);
/** THE SWITCH for W6: ACTED_COUNT_HELD=off — a film shorter than was asked stays that short, as before. */
export const countHeldOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_COUNT_HELD);
/** THE SWITCH for W1: ACTED_PROPS_HELD=off — no PROPS. */
export const propsHeldOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_PROPS_HELD);
/** THE SWITCH for W2: ACTED_POSITIONS_HELD=off — no POSITIONS. */
export const positionsHeldOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_POSITIONS_HELD);
/** THE SWITCH for the exit before a stretch alone: ACTED_EXIT_SEEN=off — no EXIT. */
export const exitSeenOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_EXIT_SEEN);
/** THE SWITCH for W4: ACTED_ABSENT_UNNAMED=off — no ABSENT. */
export const absentUnnamedOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_ABSENT_UNNAMED);
/** THE SWITCH for W3: ACTED_PLACE_SHORT=off — a VISUAL keeps whatever of its place's line it has. */
export const placeShortOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_PLACE_SHORT);
/** THE SWITCH for W8: ACTED_PLAN_PLACE=off — the plan's acts keep the place the planner gave them, and a bed wheeled into another
 *  place is no PLACE fault, as before. */
export const planPlaceOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_PLAN_PLACE);
/** THE SWITCH for W7: ACTED_SIGHT_RETAKE=off — a sighting's take that lost somebody is not taken again, as before. */
export const sightRetakeOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_SIGHT_RETAKE);

/* ---- W3 · A PLACE IS SAID BY ITS NAME ---- */

/** THE PLACE'S WHOLE LINE, PASTED INTO A VISUAL, IS SAID BY ITS NAME — "Jamal leans close as Valentina unfolds the note, both of
 *  them reading it in room nine, a quiet patient room with one dark corner the light never reaches" → "…reading it in room nine".
 *  For each WHERE of the film that has a comma (or a dash) after its name: its name followed by the rest of its line, word for
 *  word, in a VISUAL, keeps only its name (as the VISUAL wrote it). A WHERE cut mid-word at 120 characters (before E1) also takes
 *  the rest of that word, and a few plain words after it that end at a comma or a stop. Never a VISUAL that only describes its
 *  place in its own words, and never a word of the VISUAL's own after the place's line.
 *  (Where the live writer took it from could not be seen — no trace of that write was kept: the scene and the rewrite are both
 *  handed the WHERE in full, the ending's scene as "points at something IN \"room nine, a quiet …\"" — endsScene, heldAsk.)
 *  `changed`: the shots whose VISUAL changed (0-based). ACTED_PLACE_SHORT=off: as they came. */
export function placeLineShort<T extends { visual?: string | null; where?: string | null }>(scenes: ReadonlyArray<T>, o: { env?: Record<string, string | undefined> } = {}): { scenes: T[]; changed: number[] } {
  const out = scenes.slice();
  const changed: number[] = [];
  if (!placeShortOn(o.env)) return { scenes: out, changed };
  const labels = [...new Set(scenes.map((s) => one(s?.where)).filter(Boolean))];
  const words = (x: string): string => x.split(/\s+/).filter(Boolean).map((w) => escRe(w)).join("\\s+");
  const cuts: RegExp[] = [];
  for (const l of labels) {
    const k = l.search(/[,;]|\s[—–]\s/);
    if (k <= 0) continue;
    const head = l.slice(0, k).trim();
    const tail = l.slice(k).replace(/^[\s,;—–]+/, "").trim();
    if (!head || tail.split(/\s+/).length < 3) continue;
    // (a WHERE cut at 120 may stop inside a word the VISUAL has whole: "…against the dark skyline, c" — "city lights below". The
    //  repair of round 6c: only THAT cut — 120 letters ending inside a word, as before E1 — takes the rest of its word, and the
    //  rest of the place's words only when they are a few plain ones that end at a comma or a stop ("…city lights far below.");
    //  else the VISUAL stays as written. A WHERE cut whole ends where its last word ends: never a word more — "…against the dark
    //  skyline while Radek waits by the door" keeps "while Radek waits by the door")
    const more = l.length === 120 && /[\p{L}\p{N}]$/u.test(l) ? "[\\p{L}\\p{N}'’-]*(?:\\s+[\\p{Ll}\\p{N}'’-]+){0,6}?(?=\\s*[,.;:!?]|\\s*$)" : "(?![\\p{L}\\p{N}])";
    cuts.push(new RegExp(`(?<![\\p{L}\\p{N}])(${words(head)})\\s*(?:[,;]|\\s[—–])\\s*${words(tail)}${more}`, "giu"));
  }
  if (!cuts.length) return { scenes: out, changed };
  scenes.forEach((s, i) => {
    const v = typeof s?.visual === "string" ? s.visual : "";
    if (!v) return;
    let now = v;
    for (const re of cuts) now = now.replace(re, "$1");
    if (now !== v) { out[i] = { ...s, visual: now.replace(/\s+([,.;])/g, "$1") }; changed.push(i); }
  });
  return { scenes: out, changed };
}

/** THE SWITCH for a bed said twice (the eleventh film, "The Woman Who Wouldn't Blink", 2026-12-05): ACTED_BED_ONCE=off — every
 *  VISUAL as it came. */
export const bedOnceOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_BED_ONCE);
/** (a bed's number, read WHOLE — "9", "nine", "twenty-one" — never the head of a longer one: "twenty one", "9-B", "9.5", "nine
 *  hundred" are left as written, never cut open) */
const BED_UNITS = NUMBER_WORDS.slice(1, 10).join("|");
const BED_NO = `(?:\\d{1,3}|(?:twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?:-(?:${BED_UNITS}))?(?!\\s+(?:${BED_UNITS})(?![\\p{L}]))|${NUMBER_WORDS.slice(0, 20).join("|")})`;
/** (round 14's review — nor a number that is the hour of a time or the first of several, each cut open before: "the bed in bed
 *  9:30" → "the bed:30", "bed 9/10" → "the bed/10" (a ":" or a "/" straight after it — BED_IN_BED's own), "bed nine o'clock" →
 *  "the bed o'clock" (either apostrophe), "bed 9, 10 and 11" → "the bed, 10 and 11", and so "bed 9 and 10", "bed nine or ten",
 *  "bed 9–11", "bed 9 / 10". After a comma, "and" or "or" a FIGURE always is a second number; a number WORD only when it is
 *  itself an item of the list — ", ten and eleven", never the prose of a VISUAL: ", one hand on the pillow", "and two nurses
 *  beside it"; a dash only before a figure — "bed nine — its sheets flat" is prose) */
const BED_NO_ALONE = `(?!\\s+o['’]?clock(?![\\p{L}]))(?!\\s*\\/)(?!\\s*[–—]\\s*\\d)(?!(?:\\s*,\\s*(?:(?:and|or)\\s+)?|\\s+(?:and|or)\\s+)(?:\\d|(?:${NUMBER_WORDS.join("|")}|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?:-(?:${BED_UNITS}))?(?![\\p{L}\\p{N}'’-])(?=\\s*,|\\s+(?:and|or)(?![\\p{L}])|\\s*[.;:!?]|\\s*$)))`;
/** (" in bed <number>" said straight after a bed's own noun phrase: "the empty bed in bed nine", "her narrow, unmade bed in bed
 *  number nine" — never bare "bed nine", "the empty bed in room nine", an owner "bed nine's bay", "a bunk bed in bedroom nine") */
const BED_IN_BED = new RegExp(`(?<![\\p{L}\\p{N}])((?:the|a|an|her|his|their|that|this)\\s+(?:[\\p{L}'’-]+,?\\s+){0,3}?bed)\\s+in\\s+bed\\s+(?:number\\s+)?${BED_NO}(?![\\p{L}\\p{N}'’:/-])(?!\\.\\d)(?!\\s+(?:hundred|thousand)(?![\\p{L}]))${BED_NO_ALONE}`, "giu");
/** A BED IS SAID ONCE — the eleventh film ("The Woman Who Wouldn't Blink", 2026-12-05) had "the empty bed in bed nine" in seven
 *  VISUALs, shots 6 to 12: the writer's own wording — no brief, no ask and no step of this file makes it — the bed glued to the
 *  figure's name, "the old patient in bed nine"; written in scene 2 and handed on, word for word, as the picture scene 3's place
 *  was drawn from (film-length.ts → partBrief's `seenAs`). In code, with no ask: " in bed <number>" straight after a bed's own
 *  noun phrase is taken out of a shot's VISUAL — "…steps up to the bed in bed nine, its sheets thrown back" → "…steps up to the
 *  bed, its sheets thrown back"; "the empty bed in bed nine" → "the empty bed" (never "bed nine", which still reads as the
 *  figure's name, nor "her empty bed", which reads as the nurse's). Only a VISUAL: never a line, a WHERE, an insert's "thing" or
 *  "reads", a cast entry — and the figure's own name has no bed before it. NOTHING at all in a film one of whose places is itself
 *  NAMED "bed nine, …": there " in bed nine" is the place's name, and placeByWords reads it (`places`: the plan's places, for a
 *  scene whose shots have no WHERE of their own yet). `changed`: the shots whose VISUAL changed (0-based). ACTED_BED_ONCE=off: as
 *  they came, the same objects. */
export function bedSaidOnce<T extends { visual?: string | null; where?: string | null }>(scenes: ReadonlyArray<T>, o: { places?: ReadonlyArray<string | null | undefined>; env?: Record<string, string | undefined> } = {}): { scenes: T[]; changed: number[] } {
  const out = scenes.slice();
  const changed: number[] = [];
  if (!bedOnceOn(o.env)) return { scenes: out, changed };
  if ([...(o.places || []), ...scenes.map((s) => s?.where)].some((w) => placeNamed(w).noun === "bed")) return { scenes: out, changed };
  scenes.forEach((s, i) => {
    const v = typeof s?.visual === "string" ? s.visual : "";
    if (!v) return;
    const now = v.replace(BED_IN_BED, "$1");
    if (now !== v) { out[i] = { ...s, visual: now }; changed.push(i); }
  });
  return { scenes: out, changed };
}

/* ---- the people of a script, and who a clause is about ---- */

/** the speaker of a shot, as its caption names them */
const speakerOf = (s: { caption?: unknown } | null | undefined): string => (wordless(s?.caption) ? "" : (/^\s*([^:]{1,40}):/.exec(one(s?.caption)) || [])[1]?.trim() || "");
/** the film's people: those given, then every speaker — each once */
const peopleOf = (scenes: ReadonlyArray<{ caption?: unknown } | null | undefined>, given?: ReadonlyArray<string | null | undefined> | null): string[] =>
  [...(given || []).map((p) => one(p)), ...scenes.map((s) => speakerOf(s))].filter((p, k, a) => !!nameKey(p) && a.findIndex((q) => nameKey(q) === nameKey(p)) === k);
/** a shot nobody is in */
const insertShot = (s: { beat?: unknown } | null | undefined): boolean => one(s?.beat).toLowerCase() === "insert";
/** (the clauses of a VISUAL, each with whom it is about: the people named in its first five words — never as an owner but at its
 *  very start ("Radek's hand grips…" is Radek's) — or, a clause that opens on a verb ("…, nodding toward her", "and crosses to the
 *  door"), the clause before it's) */
function clausesOf(visual: unknown, people: ReadonlyArray<string>): Array<{ text: string; who: string[] }> {
  const parts = one(visual).split(/(?<=[.!?;])\s+|\s+[—–]\s+|,\s+|\s+(?:as|while|whereas|until|before|after|when|then|but)\s+/i).map((c) => c.trim()).filter(Boolean);
  const out: Array<{ text: string; who: string[] }> = [];
  let last: string[] = [];
  for (const c of parts) {
    // (the repair of round 6c: a clause that opens on its verb — "…, then turns back to Mei", "nodding toward Goldie, who…" — is the
    //  clause before it's, and a name in it is who it is done to)
    const first = (/^(?:(?:and|then|and\s+then|but|so)\s+)?([\p{L}'’-]+)/iu.exec(c) || [])[1] || "";
    if (/^\p{Ll}/u.test(first) && !NOT_A_VERB.test(first)) { out.push({ text: c, who: last }); continue; }
    const lead = c.split(/\s+/).slice(0, 5).join(" ");
    const who = people.filter((p) => {
      const m = new RegExp(`(?<![\\p{L}\\p{N}])${escRe(nameKey(p))}(?![\\p{L}\\p{N}])(['’]s)?`, "iu").exec(lead);
      return !!m && (!m[1] || m.index === 0) && !afterVerb(lead.slice(0, m.index), people);
    });
    if (who.length) last = who;
    // (…and, the repair of round 6c, a clause that is the same one's hand: "…, his hand trembling against the open folder")
    else if (!/^(?:and\s+)?\p{Ll}+ing\b|^and\s+\p{Ll}+s\b|^(?:his|her|their)\s+(?:[\p{L}-]+\s+)?(?:hand|hands|palm|palms|fingers?|fingertips?)(?![\p{L}])/u.test(c)) last = [];
    out.push({ text: c, who: who.length ? who : last });
  }
  return out;
}

/** (a clause's first word that is no verb: an article, a pronoun, a preposition, a word of quantity or place) */
const NOT_A_VERB = /^(?:the|a|an|his|her|hers|their|its|my|your|our|this|that|these|those|one|two|three|some|any|another|in|on|at|by|with|without|from|to|into|onto|across|under|over|behind|beside|near|through|outside|inside|around|beyond|past|along|both|each|every|no|all|only|just|still|now|there|here|where|who|whom|whose|which|what|when|while|as|if|out|up|down|off|for|of|after|before|until|nobody|everyone|someone|something|nothing|everything|somebody|everybody|she|he|they|we|i|it|you|him|them|me|us|neither|either|not|never|again|once|later|soon|then|suddenly)$/i;
/** (the repair of round 6c) the words before a name already have a subject and its verb — "Mei watches Omar…", "She lets Omar…",
 *  "Cordelia's eyes follow Radek…": that name is what is done to, never who does it. "Mei and Omar sit…" are both who do it. */
function afterVerb(pre: string, people: ReadonlyArray<string>): boolean {
  let subject = false;
  for (const w of pre.split(/\s+/).filter(Boolean)) {
    const bare = w.replace(/[^\p{L}'’-]/gu, "");
    const key = nameKey(bare.replace(/['’]s$/i, ""));
    if (/^(?:she|he|they|we|i)$/i.test(bare) || (!!key && people.some((p) => nameKey(p) === key))) { subject = true; continue; }
    if (subject && /^\p{Ll}/u.test(bare) && !/^(?:and|or|nor|both|then|also|still|now|just|only|together)$/i.test(bare) && !/ly$/i.test(bare)) return true;
  }
  return false;
}
/** (the repair of round 6c) what somebody else is SEEN to do is theirs, not the watcher's: "Mei watches Omar walk to the back door"
 *  — the walk is Omar's. The other one (or him/her/them) and a bare verb of going, to the clause's end, is taken out of `p`'s words. */
function othersOut(text: string, p: string, people: ReadonlyArray<string>): string {
  const others = people.filter((q) => nameKey(q) && nameKey(q) !== nameKey(p)).map((q) => escRe(nameKey(q)));
  return text.replace(new RegExp(`(?<![\\p{L}])(?:${[...others, "him", "her", "them"].join("|")})\\s+(?:walk|go|cross|leave|head|step|move|come|run|hurry|rush|stride|rise|stand|sit|get|back|edge|creep|wander|pace|disappear|slip|climb|storm|march|stomp|dart|bolt|make|turn|return|drift|limp|stumble|retreat|duck|vanish)(?![\\p{L}])[\\s\\S]*$`, "iu"), "");
}

/* ---- W1 · A THING STAYS AS THE FILM LAST SHOWED IT ---- */

/** what is opened and shut, and handled — never a door, a window or a curtain (a door is opened off screen as people come and go) */
const PROP_OPENS = "folders?|ledgers?|books?|notebooks?|files?|binders?|briefcases?|suitcases?|laptops?|diary|diaries|journals?|drawers?|lockets?|chests?|trunks?|wallets?|purses?|tins?|jars?|envelopes?|albums?|portfolios?|box|boxes|safes?|lunchbox|lunchboxes";
/** …and what can be TAKEN: a thing a hand carries */
const PROP_TAKEN = `${PROP_OPENS}|notes?|letters?|keys?|phones?|photos?|photographs?|rings?|knife|knives|guns?|pistols?|revolvers?|bottles?|cups?|mugs?|pens?|cards?|documents?|contracts?|maps?|watch|necklaces?|cameras?|tapes?|flashlights?|torches|torch|lanterns?|badges?|tickets?|parcels?|packages?|vials?|syringes?|clipboards?|tablets?|remotes?|ledger|cheques?|checks?|envelopes?|pages?`;
const PROP_LEAD = "(?:the|a|an|her|his|their|its|my|your|our|that|this|one)\\s+";
const PROP_MODS = "(?:[\\p{L}\\p{N}'’-]+\\s+){0,3}?";
const propSingular = (w: string): string => { const x = w.toLowerCase(); return x === "diaries" ? "diary" : x === "knives" ? "knife" : x === "torches" ? "torch" : /(?:box|ch|sh)es$/.test(x) ? x.slice(0, -2) : /[^s]s$/.test(x) ? x.slice(0, -1) : x; };
/** the noun and its plural, as a pattern */
const propNoun = (h: string): string => (h === "diary" ? "diar(?:y|ies)" : h === "knife" ? "kni(?:fe|ves)" : /(?:x|ch|sh)$/.test(h) ? `${escRe(h)}(?:es)?` : `${escRe(h)}s?`);
/** the props these words name as things ("the leather folder", "an open ledger"), singular, in order */
function propsNamed(words: unknown, list: string): string[] {
  const out: string[] = [];
  for (const m of one(words).matchAll(new RegExp(`(?<![\\p{L}])${PROP_LEAD}(?:[\\p{L}\\p{N}'’-]+,?\\s+){0,3}?(${list})(?![\\p{L}])`, "giu"))) { const h = propSingular(m[1]); if (!out.includes(h)) out.push(h); }
  return out;
}
/** (the repair of round 6c) every mention of the thing in these words is ANOTHER one — "an open book left on the next table", "the
 *  dresser, its bottom drawer standing open": led by a/an/one/its, never the/her/his */
function propsOther(words: unknown, h: string): boolean {
  const lead = PROP_LEAD.replace(/\\s\+$/, "");
  // (each mention by its OWN lead word: never across a comma or another lead — "the corner, its bottom drawer" is "its")
  const leads = [...one(words).matchAll(new RegExp(`(?<![\\p{L}])(${lead})\\s+(?:(?!${lead}\\s)[\\p{L}\\p{N}'’-]+\\s+){0,3}?(?:${propNoun(h)})(?![\\p{L}])`, "giu"))].map((m) => m[1].toLowerCase());
  return leads.length > 0 && leads.every((l) => l === "a" || l === "an" || l === "one" || l === "its");
}
/** (the repair of round 6c) the words say time has passed — a new visit, even to the same place: "that evening", "the next
 *  morning", "hours later", a shot that opens "Later," */
const TIME_PASSED = /^\s*later\b|(?<![\p{L}])(?:that\s+(?:evening|night|afternoon)|the\s+(?:next|following)\s+(?:day|morning|evening|night|afternoon)|next\s+(?:morning|day)|(?:hours|days|weeks|months|years)\s+later|an?\s+(?:hour|day|week|month|year)\s+later|the\s+morning\s+after|by\s+(?:nightfall|dawn))(?![\p{L}])/iu;
/** what these words do to a thing that opens: "open"/"shut" — a CHANGE they show (a verb: opens it, snaps it shut), or a STATE
 *  they say it is in ("the open folder", "the ledger lies closed") — or nothing. A change wins; the later of two changes. */
function openState(words: string, h: string): { change: "open" | "shut" | ""; state: "open" | "shut" | "" } {
  const x = propNoun(h);
  const L = PROP_LEAD, M = PROP_MODS;
  const at = (re: RegExp): number => { const m = re.exec(words); return m ? m.index : -1; };
  // (the repair of round 6c: "reopens the folder", "lifts the cover of the folder", "peels the folder back open" — a fix the held
  //  ask asks for, read as the change it is)
  const opens = Math.max(
    at(new RegExp(`(?<![\\p{L}])(?:(?:re)?opens?|(?:re)?opening|(?:re)?opened|unzips?|unzipping|unzipped|unlatch(?:es|ing|ed)?|unclasps?|unclasping|unclasped|unlocks?|unlocking|unlocked|(?:lifts?|lifting|lifted|raises?|raising|raised|flips?|flipping|flipped)\\s+(?:the|its)\\s+(?:cover|lid|flap)\\s+of)\\s+(?:up\\s+)?${L}${M}${x}(?![\\p{L}])`, "iu")),
    at(new RegExp(`(?<![\\p{L}])(?:flips?|flipping|flipped|pulls?|pulling|pulled|pries|prying|pried|cracks?|cracking|cracked|eases?|easing|eased|pushes|pushing|pushed|swings?|swung|throws?|threw|peels?|peeling|peeled|folds?|folding|folded|lays?|laying|laid)\\s+${L}${M}${x}\\s+(?:back\\s+)?open(?![\\p{L}])`, "iu")),
    at(new RegExp(`(?<![\\p{L}])${x}\\s+(?:[\\p{L}-]+\\s+)?(?:falls?|fell|swings?|swung|springs?|sprang|pops?|popped|flips?|flipped|creaks?|creaked)\\s+open(?![\\p{L}])`, "iu")));
  const shuts = Math.max(
    at(new RegExp(`(?<![\\p{L}])(?:(?:re)?closes?|(?:re)?closing|(?:re)?closed|shuts?|shutting|(?:re)?seals?|(?:re)?sealing|(?:re)?sealed|latch(?:es|ing|ed)?|zips?\\s+up|zipping\\s+up|zipped\\s+up)\\s+${L}${M}${x}(?![\\p{L}])`, "iu")),
    at(new RegExp(`(?<![\\p{L}])(?:snaps?|snapping|snapped|slams?|slamming|slammed|pushes|pushing|pushed|presses|pressing|pressed|claps?|clapping|clapped|folds?|folding|folded|eases?|easing|eased|swings?|swung|kicks?|kicked|bumps?|bumped)\\s+${L}${M}${x}\\s+(?:shut|closed)(?![\\p{L}])`, "iu")),
    at(new RegExp(`(?<![\\p{L}])${x}\\s+(?:[\\p{L}-]+\\s+)?(?:snaps?|snapped|slams?|slammed|clicks?|clicked|falls?|fell|swings?|swung|thuds?|thudded|claps?|clapped)\\s+shut(?![\\p{L}])`, "iu")));
  if (opens >= 0 || shuts >= 0) return { change: opens > shuts ? "open" : "shut", state: "" };
  const isOpen = new RegExp(`(?<![\\p{L}])${L}(?:[\\p{L}-]+\\s+)?open\\s+(?:[\\p{L}\\p{N}'’-]+\\s+){0,2}?${x}(?![\\p{L}])|(?<![\\p{L}])${x}\\s+(?:(?:lies|lying|lay|sits|sitting|sat|rests|resting|stays|staying|stands|standing|hangs|hanging|is|was|now|still|left|wide|already|propped|spread)\\s+){1,2}open(?![\\p{L}])|(?<![\\p{L}])${x}\\s+open\\s+(?:on|in|across|before|beside|between|under|at|to)\\b`, "iu").test(words);
  const isShut = new RegExp(`(?<![\\p{L}])${L}(?:[\\p{L}-]+\\s+)?(?:closed|shut|sealed)\\s+(?:[\\p{L}\\p{N}'’-]+\\s+){0,2}?${x}(?![\\p{L}])|(?<![\\p{L}])${x}\\s+(?:(?:lies|lying|lay|sits|sitting|sat|rests|resting|stays|staying|is|was|now|still|left|kept|remains)\\s+){1,2}(?:closed|shut|sealed)(?![\\p{L}])|(?<![\\p{L}])${x}\\s+(?:closed|shut)\\s+(?:on|in|under|beneath|beside|between|at)\\b`, "iu").test(words);
  return { change: "", state: isOpen && !isShut ? "open" : isShut && !isOpen ? "shut" : "" };
}
/** a thing is GONE in these words: "finds only bare desk where it sat", "the note is gone", "nowhere" — in the same clause as it.
 *  (The repair of round 6c: never what is still there — "finds no signal" on a phone in her hand, "finds nothing inside" the
 *  envelope she has just torn open, "her cup gone cold": "finds only / nothing / no" only with "where" after it — where the thing
 *  was — and "gone" never as a state of the thing itself, cold, quiet or still) */
const GONE_SAID = /(?<![\p{L}])(?:gone(?!\s+(?:cold|quiet|still|silent|dark|dead|stale|flat|soft|pale|stiff|limp|slack|numb|white|grey|gray|red|hard|dry|sour|bad|off)(?![\p{L}]))|missing|vanished|disappeared|nowhere|no longer there|not there|only (?:bare|empty)|finds? (?:only|nothing|no)(?![\p{L}])(?=[^.;,]{0,30}(?<![\p{L}])where(?![\p{L}]))|found (?:only|nothing)(?![\p{L}])(?=[^.;,]{0,30}(?<![\p{L}])where(?![\p{L}]))|where (?:it|they|the [\p{L}-]+) (?:sat|lay|lies|was|were|had been|stood|rested)|empty space)(?![\p{L}])/iu;
/** …and taken: by a hand that keeps it (takes, pockets, hands over…), or moved AWAY (slides it into a drawer, draws it out of reach)
 *  — the thing by its name, or, in a shot that names it, as "it" ("finds it gone — Cordelia has slid it into her drawer") */
const takenRe = (h: string, it = false): RegExp => {
  const obj = `(?:${PROP_LEAD}${PROP_MODS}${propNoun(h)}${it ? "|it|them" : ""})`;
  // (the repair of round 6c: the twist's own ways of taking a thing — "Mei palms the key", "slides the letter up her sleeve")
  return new RegExp(`(?<![\\p{L}])(?:takes?|took|taking|picks?\\s+up|picked\\s+up|picking\\s+up|snatch(?:es|ed|ing)?|grabs?|grabbed|grabbing|pockets?|pocketed|pocketing|removes?|removed|removing|hides?|hid|hiding|confiscat\\w*|seiz\\w*|whisks?|whisked|whisking|sweeps?|swept|sweeping|gathers?|gathered|gathering|carries|carried|carrying|hands?|handed|handing|gives?|gave|giving|passes|passed|passing|stuffs?|stuffed|scoops?|scooped|claims?|claimed|collects?|collected|lifts?|lifted|lifting|tucks?|tucked|tucking|slips?|slipped|slipping|steals?|stole|keeps?|kept|holds?|holding|clutch(?:es|ed|ing)?|palms?|palmed|palming|swipes?|swiped|swiping|pinch(?:es|ed|ing)|nicks?|nicked|nicking|filch\\w*|pilfer\\w*)\\s+(?:up\\s+)?${obj}(?![\\p{L}])` +
    `|(?<![\\p{L}])(?:slides?|slid|sliding|draws?|drew|drawing|pulls?|pulled|pulling|drags?|dragged|dragging|moves?|moved|moving|puts?|putting|places?|placed|placing|drops?|dropped|dropping|pushes|pushed|pushing|shoves?|shoved|locks?|locked|sets?|setting|slips?|slipped|slipping|tucks?|tucked|tucking)\\s+${obj}\\s+(?:[\\p{L}'’-]+\\s+){0,3}?(?:away|off|aside|into|inside|under|beneath|behind|out|back\\s+into|up\\s+(?:her|his|their)\\s+(?:sleeve|coat|jacket|shirt|cardigan)|toward\\s+(?:her|him|them)sel(?:f|ves)|to\\s+(?:her|his|their)\\s+(?:own\\s+)?side)(?![\\p{L}])` +
    // (…and SEEN with it: "Cordelia has it tucked under her arm")
    `|(?<![\\p{L}])(?:has|had|having|with)\\s+${obj}\\s+(?:tucked|clutched|pressed|held|hidden|pocketed|gripped|folded|safe|in\\s+(?:her|his|their)\\s+(?:hands?|lap|arms|pocket|bag|fist))(?![\\p{L}])`, "iu");
};
/** PROPS — what heldFaults holds with `every` (propsHeldOn): a thing the film has shown changes with nobody changing it —
 *   · OPEN / SHUT: a thing that opens (a folder, a ledger, a box — never a door) said to be open in a shot after a shot left it
 *     shut, or shut after open, with no shot between that opens or shuts it ("Cordelia closes the folder" in shot 4, "slides the
 *     open folder" in shot 7). The shot that says it is asked;
 *   · GONE (`plain` — a film that is not a horror one: in a horror film a thing may go by itself, and that is the fright): a thing
 *     in view in one shot is gone in a later one — "reaches for his leather folder … and finds only bare desk where it sat" — and
 *     no shot from the one it was last seen in to that one shows anybody take it or move it away. The shot it is gone in is asked:
 *     whoever took it is SEEN with it — or it is still there.
 *  An insert's words and its THING count as the shot's. 0-based; [] when all hold. */
export function propFaults(s: ReadonlyArray<HeldScene | null | undefined>, o: { plain?: boolean; /** (THE OVERFIT AUDIT, 2026-12-06 — §3.11) false: GONE is not held (a mystery, a thriller, fantasy, sci-fi). Unset: as before */ gone?: boolean; env?: Record<string, string | undefined> } = {}): HeldFault[] {
  if (!propsHeldOn(o.env) || s.length < 2) return [];
  const hits = propsRead(s, o).hits;
  if (!hits.length) return [];
  const at = [...new Set(hits.map((h) => h.i))].sort((a, b) => a - b);
  const why = hits.map((h) => h.why).join("; ");
  return [{ rule: "PROPS", shots: at, why, ask: `· A THING CHANGES WITH NOBODY CHANGING IT — ${why}. A thing stays as the film last showed it until a shot SHOWS it change: REWRITE ${at.length > 1 ? "each such shot" : "that shot"} so that it agrees with what came before — the thing as it was left — or so that its own VISUAL shows the change happen (somebody opens it, shuts it; whoever took it is SEEN with it, or putting it away, as the other reaches for it). It keeps its WHERE and its speaker, and its line stays about as long.` }];
}
/** WHAT propFaults JUDGED — `judged`: a thing's state was read against an earlier one (open/shut), or a thing was said to be gone
 *  after it was seen (`plain`); `hits`: where it did not hold. (The writer lab's grader: R16 is N/A when nothing was judged.) */
export function propsRead(s: ReadonlyArray<HeldScene | null | undefined>, o: { plain?: boolean; gone?: boolean } = {}): { judged: boolean; hits: Array<{ i: number; head: string; why: string }> } {
  let judged = false;
  const words = (i: number): string => `${one(s[i]?.visual)}${one(s[i]?.thing) ? `. ${one(s[i]?.thing)}` : ""}`;
  const hits: Array<{ i: number; head: string; why: string }> = [];
  // (the repair of round 6c — a new visit starts again: another WHERE, or the words say time has passed ("that evening", "the next
  //  morning", "hours later") — the laptop snapped shut at the office is open at home that night. Never at an act's start alone:
  //  "The Figures Don't Lie" is one night in one office across its three acts, and its folder opened itself across one)
  const wh = placesOf(s);
  const anew = (i: number): boolean => i > 0 && (wh[i] !== wh[i - 1] || TIME_PASSED.test(one(s[i]?.visual)));
  // OPEN / SHUT — (the repair of round 6c) a film that is not horror's only: in a horror film a thing that opens by itself is the
  // fright (FELT_BEFORE_SEEN — "a door that was shut and now is not"), as a thing that goes by itself is, below
  const opens = o.plain ? [...new Set(s.flatMap((_, i) => propsNamed(words(i), PROP_OPENS)))] : [];
  for (const h of opens) {
    let known: { state: "open" | "shut"; at: number; by: string } | null = null;
    for (let i = 0; i < s.length; i++) {
      if (anew(i)) known = null;
      if (!propsNamed(words(i), propNoun(h)).length) continue;
      const r = openState(words(i), h);
      // (the repair of round 6c: a thing said only as "an open book left on the next table", "its bottom drawer" — another of that
      //  kind, or somebody else's — is a NEW thing: the film knows it as these words leave it, and never holds it to the last one)
      if (propsOther(words(i), h)) { const now = r.change || r.state; known = now ? { state: now, at: i, by: r.change ? "change" : "state" } : null; continue; }
      if (r.change) { if (known) judged = true; known = { state: r.change, at: i, by: "change" }; continue; }
      if (!r.state) continue;
      if (known) judged = true;
      if (known && known.state !== r.state) hits.push({ i, head: h, why: `the ${h} is ${known.state === "open" ? "open" : "shut"} in shot ${known.at + 1}${known.by === "change" ? ` (${known.state === "open" ? "opened" : "shut"} there)` : ""} and ${r.state} in shot ${i + 1}, and no shot ${r.state === "open" ? "opens" : "shuts"} it` });
      known = { state: r.state, at: i, by: "state" };
    }
  }
  // GONE
  // (THE OVERFIT AUDIT, 2026-12-06 — §3.11, the owner: "millions of films … all realms of generations and requests": a key, a ring,
  //  a letter that vanishes IS a mystery's or a thriller's plot, and fantasy's or sci-fi's magic — `gone` false, none of it is
  //  asked; and a taking shown LATER — the thief revealed — counts: every shot after the one it was last seen in is looked at,
  //  never only those up to where it is missed)
  if (o.plain && o.gone !== false) {
    const taken = [...new Set(s.flatMap((_, i) => propsNamed(words(i), PROP_TAKEN)))];
    for (const h of taken) {
      const x = new RegExp(`(?<![\\p{L}])${propNoun(h)}(?![\\p{L}])`, "iu");
      const clauses = (i: number): string[] => words(i).split(/(?<=[.!?;])\s+|,\s+|\s+[—–]\s+|\s+but\s+/i).filter((c) => propsNamed(c, propNoun(h)).length || (x.test(c) && /\b(?:his|her|their|the)\b/i.test(c)));
      let seen = -1;
      for (let i = 0; i < s.length; i++) {
        if (anew(i)) seen = -1;
        const cs = clauses(i);
        if (!cs.length) continue;
        const gone = cs.filter((c) => GONE_SAID.test(c));
        if (gone.length && gone.length === cs.length) {
          if (seen >= 0) judged = true;
          if (seen >= 0 && !shots(seen, s.length).some((k) => takenRe(h, propsNamed(words(k), propNoun(h)).length > 0).test(words(k)))) hits.push({ i, head: h, why: `the ${h} is there in shot ${seen + 1} and gone in shot ${i + 1} ("${noQuotes(gone[0]).slice(0, 70)}"), and no shot shows anybody take it` });
          seen = -1;
          continue;
        }
        if (!gone.length) seen = i;
      }
    }
  }
  return { judged, hits };
}

/* ---- W2 · A PERSON STAYS WHERE THE FILM LAST SHOWED THEM ---- */

const SPOT_LEAD = "(?:the|a|an|her|his|their|its|that|this)\\s+(?:[\\p{L}\\p{N}'’-]+\\s+){0,2}?";
const DOOR_SPOT = "(?:door(?:way|frame|s)?|threshold|exit|doorknob|door\\s+handle)";
const WINDOW_SPOT = "(?:windows?|windowsill)";
const INSIDE_SPOT = "(?:desk|table|lamp|counter|bed|chair|armchair|sofa|couch|bench|bar|station|stove|sink|fireplace|hearth|bookcase|shelf|shelves|cot|crib|cradle|piano|altar|pew|console|cart|trolley)";
/** somebody MOVES in these words — gets up, crosses, walks, comes back, sits down */
// (the repair of round 6c — the held ask's own answers: "gets to his feet", "pushes away from the desk", "is up and at the door",
//  "bolts for the door", "storms over")
const MOVES = /(?<![\p{L}])(?:rises?|rising|rose|stands?\s+up|standing\s+up|gets?\s+up|getting\s+up|got\s+up|(?:gets?|getting|got|scrambles?|scrambling|lurches?|lurching|staggers?|staggering)\s+to\s+(?:her|his|their)\s+feet|(?:is|was|are|were)\s+(?:already\s+)?up\s+and|(?:pushes|pushing|pushed|shoves?|shoving|shoved)\s+(?:(?:her|his|their)\s+chair\s+)?(?:away|back|off)\s+from|storms?|storming|stomps?|stomping|march(?:es|ing)|sprints?|sprinting|dash(?:es|ing)|crosses|crossing|crossed|walks?|walking|walked|steps?|stepping|stepped|moves?|moving|moved|goes|going|went|heads?|heading|headed|hurries|hurrying|hurried|rushes|rushing|rushed|runs?|running|ran|strides?|striding|strode|backs?\s+(?:away|up|off|toward|towards|out|into)|backing|retreats?|retreating|returns?|returning|returned|comes?\s+(?:back|over|around|in|up|closer)|coming\s+(?:back|over|around|in|up|closer)|approaches|approaching|approached|paces?|pacing|wanders?|wandering|circles?|circling|edges?|edging|creeps?|creeping|lunges?|lunging|darts?|darting|follows?|following|joins?|joining|enters?|entering|leaves|leaving|bolts?|stumbles?|stumbling|staggers?|staggering|scrambles?|scrambling|springs?\s+(?:up|to)|jumps?\s+(?:up|to)|leaps?\s+(?:up|to)|pushes\s+back|shoves?\s+back|spins?\s+(?:away|around)|turns?\s+(?:away|back)\s+(?:from|to|toward)|sits?\s+(?:down|back\s+down)|sinks?\s+(?:into|back|down)|drops?\s+(?:into|back\s+into|down\s+into)|settles?\s+(?:into|back)|wheels?|wheeling|pushes\s+(?:the|a|her|his)\s+[\p{L}-]+\s+(?:in|into|inside|toward|towards|to)|slides?\s+(?:off|out\s+of)\s+(?:her|his|the)\s+(?:chair|seat|stool))(?![\p{L}])/iu;
/** (every move in the words, in order — spotIn takes the first that is no look) */
const MOVES_ALL = new RegExp(MOVES.source, "giu");
/** (…a look: the eyes, the gaze or a glance do it — "Raj's eyes dart to the door", "her gaze follows him to the window") */
const LOOK_BEFORE = /(?<![\p{L}])(?:eyes|eye|gaze|glance|glances|look|looks|stare|attention|eyeline|focus)\s+(?:[\p{L}-]+ly\s+)?$/iu;
/** (…or what is moved is a look: "follows his gaze to the window", "darts a glance at the door") */
const LOOK_AFTER = /^\s+(?:(?:his|her|their|its|the|a|an|one|[\p{L}-]+['’]s)\s+)?(?:[\p{L}-]+\s+)?(?:gaze|eyes|eyeline|look|glance|stare|line\s+of\s+sight)(?![\p{L}])/iu;
/** (a hand on, against or over a thing at the desk or table — "his hand trembling against the open folder") */
const HAND_ON = new RegExp(`(?<![\\p{L}])(?:hand|hands|palm|palms|fingers?|fingertips?)\\s+(?:[\\p{L}-]+\\s+){0,2}?(?:on|against|over|across|upon)\\s+(?:the|her|his|their|its|that|this)\\s+(?:[\\p{L}\\p{N}'’-]+\\s+){0,2}?(${INSIDE_SPOT}|folders?|ledgers?|pages?|papers|files?|keyboard)(?![\\p{L}])`, "iu");
// (never a thing that sits — "finds only bare desk where it sat", "the folder sits on the desk")
const SEATED = /(?<![\p{L}])(?<!(?:it|they|where|which|that|folder|book|ledger|note|phone|box|cup|mug|lamp)\s)(?:sits?|sitting|sat|seated|perched|slumped|slumps)(?![\p{L}])/iu;
const AT_SPOT = (spot: string): RegExp => new RegExp(`(?<![\\p{L}])(?:stands?|standing|stood|waits?|waiting|lingers?|lingering|hovers?|hovering|pauses?|pausing|stops?|stopping|freezes?|freezing|froze|halts?|remains?|stays?|leans?|leaning|is|still|already)\\s+(?:[\\p{L}-]+\\s+){0,2}?(?:at|by|in|against|near|beside|inside|under)\\s+${SPOT_LEAD}${spot}(?![\\p{L}])`, "iu");
const DOOR_HAND = new RegExp(`(?<![\\p{L}])(?:grips?|gripping|gripped|tries|trying|tried|rattles?|rattling|rattled|twists?|twisting|twisted|turns?|turning|turned|tugs?|tugging|tugged|yanks?|yanking|yanked|pulls?\\s+at|pulling\\s+at|shoves?|shoving|shoved|pounds?\\s+on|pounding\\s+on|bangs?\\s+on|banging\\s+on|tests?|testing|tested|jiggles?|jiggling|jiggled|grabs?|grabbing|grabbed|reaches?\\s+for|locks?|locking|unlocks?|unlocking|opens?|opening|eases?\\s+open|easing\\s+open|pushes\\s+open|pushing\\s+open|pulls?\\s+open|closes?|closing|shuts?|shutting|holds?\\s+open|holding\\s+open|leans?\\s+(?:on|against)|pushes|pushing|pushed|nudges?|nudging|nudged)\\s+(?:on\\s+|at\\s+)?(?:the|a|her|his|their)\\s+(?:[\\p{L}'’-]+\\s+){0,2}?(?:door(?:\\s+handle)?|doors|doorknob|knob|handle|lock|doorframe)(?![\\p{L}])`, "iu");
// (…and never across a door: "pushes the door wider on the turned-down bed" is at the door)
const INSIDE_HAND = new RegExp(`(?<![\\p{L}])(?:rests?|resting|presses|pressing|lays?|laying|plants?|planting|places?|placing|sets?|setting|slaps?|slapping|drums?|drumming|taps?|tapping|leans?|leaning|slides?|sliding|pushes|pushing|drags?|dragging|spreads?|spreading|signs?|signing|writes?|writing|bends?|bending|kneels?|kneeling|grips?\\s+the\\s+edge\\s+of)\\b(?:(?!door)[^.;]){0,50}?(?:on|onto|beside|by|against|across|over|under|at|behind)\\s+${SPOT_LEAD}(${INSIDE_SPOT})(?![\\p{L}])`, "iu");
/** WHERE THESE WORDS PUT SOMEBODY in the room, by kind — at its door, at its window, or in it (seated, at the desk, the lamp, the
 *  bed) — and whether they MOVE: { moved, at: kind or "", word } */
function spotIn(text: string): { moved: boolean; at: "door" | "window" | "inside" | ""; word: string } {
  // (the repair of round 6c: a LOOK moves nobody — "Raj's eyes dart to the door", "Valentina follows his gaze to the window",
  //  "darts a glance at the door")
  const mv = [...text.matchAll(MOVES_ALL)].find((m) => !LOOK_BEFORE.test(text.slice(0, m.index)) && !LOOK_AFTER.test(text.slice((m.index || 0) + m[0].length))) || null;
  const after = mv ? text.slice(mv.index) : text;
  const door = new RegExp(`(?<![\\p{L}])(?:to|toward|towards|at|by|in|into|through|against|for)\\s+${SPOT_LEAD}(${DOOR_SPOT})(?![\\p{L}])`, "iu").exec(after);
  const win = new RegExp(`(?<![\\p{L}])(?:to|toward|towards|at|by|against)\\s+${SPOT_LEAD}(${WINDOW_SPOT})(?![\\p{L}])`, "iu").exec(after);
  const inside = new RegExp(`(?<![\\p{L}])(?:to|toward|towards|at|by|beside|onto|on|into|behind)\\s+${SPOT_LEAD}(${INSIDE_SPOT})(?![\\p{L}])`, "iu").exec(after);
  if (mv) {
    const first = [door && { at: "door" as const, k: door.index, w: door[1] }, win && { at: "window" as const, k: win.index, w: win[1] }, inside && { at: "inside" as const, k: inside.index, w: inside[1] }].filter(Boolean).sort((a, b) => a!.k - b!.k)[0];
    return { moved: true, at: first ? first.at : /(?:sits?\s+(?:down|back)|sinks?|drops?\s+(?:into|back|down)|settles?)/i.test(mv[0]) ? "inside" : "", word: first ? first.w.toLowerCase() : "" };
  }
  const d = DOOR_HAND.exec(text) || AT_SPOT(DOOR_SPOT).exec(text);
  if (d) return { moved: false, at: "door", word: /handle|knob/i.test(d[0]) ? "door handle" : "door" };
  const w = AT_SPOT(WINDOW_SPOT).exec(text);
  if (w) return { moved: false, at: "window", word: "window" };
  const h = INSIDE_HAND.exec(text);
  if (h) return { moved: false, at: "inside", word: h[1].toLowerCase() };
  // (the repair of round 6c: a hand on what lies on the desk is at the desk — "his hand trembling against the open folder")
  const on = HAND_ON.exec(text);
  if (on) return { moved: false, at: "inside", word: /^(?:folders?|ledgers?|pages?|papers|files?|keyboard)$/i.test(on[1]) ? "desk" : on[1].toLowerCase() };
  if (SEATED.test(text) && !/(?<![\p{L}])(?:who|which|that)\s+(?:sits?|sitting|sat)/iu.test(text)) return { moved: false, at: "inside", word: "seated" };
  return { moved: false, at: "", word: "" };
}
const spotSaid = (at: string, word: string): string => (word === "seated" ? "seated" : at === "inside" ? `at the ${word}` : `at the ${word || at}`);
/** POSITIONS — what heldFaults holds with `every` (positionsHeldOn): in one visit to a place, somebody the film put AT ITS DOOR
 *  (crossed to it, stands in it, grips its handle) is next shown IN the room — seated, a hand on the desk, beside the lamp — or
 *  the other way round, or at its window, with no shot between that has them move (get up, cross, walk back) and no move in that
 *  shot itself. "Cordelia rises and crosses to the door" (5) → "Cordelia rests her hand flat beside the lamp" (7); "Radek stays
 *  seated" (5) → "Radek grips the door handle" (6). Read clause by clause, for each of `people` the clause is about; a look
 *  ("glances toward the door") puts nobody anywhere; a new WHERE starts again. The later shot is asked: it SHOWS them get there,
 *  or keeps them where they were. 0-based; [] when all hold. */
export function positionFaults(s: ReadonlyArray<HeldScene | null | undefined>, o: { people?: ReadonlyArray<string | null | undefined> | null; env?: Record<string, string | undefined>; /** (the shot gate — ACTED_ON_A_CUT) the ask keeps them where they were: nobody is walked across a place */ cut?: boolean } = {}): HeldFault[] {
  if (!positionsHeldOn(o.env) || s.length < 2) return [];
  const hits = positionsRead(s, o).hits;
  if (!hits.length) return [];
  const at = [...new Set(hits.map((h) => h.i))].sort((a, b) => a - b);
  const why = hits.map((h) => h.why).join("; ");
  // (ON A CUT — the twelfth film, 2026-12-05: Kling did 1 of the 20 moves its script asked for inside a take. A step is never asked for:
  //  they are kept where they were)
  if (o.cut) return [{ rule: "POSITIONS", shots: at, why, ask: `· SOMEBODY IS SOMEWHERE ELSE WITH NO STEP TAKEN — ${why}. A person stays where the film last showed them, and nobody is ever seen walking across a place: REWRITE ${at.length > 1 ? "each such shot" : "that shot"} so that it keeps them where they were and has them do what the shot needs from there. It keeps its WHERE and its speaker, and its line stays about as long.` }];
  return [{ rule: "POSITIONS", shots: at, why, ask: `· SOMEBODY IS SOMEWHERE ELSE WITH NO STEP TAKEN — ${why}. A person stays where the film last showed them until a shot SHOWS them move: REWRITE ${at.length > 1 ? "each such shot" : "that shot"} so that its VISUAL shows them get there first (they cross back to it, get up and go to it) — or keeps them where they were and has them do what the shot needs from there. It keeps its WHERE and its speaker, and its line stays about as long.` }];
}
/** WHAT positionFaults JUDGED — `judged`: somebody was put somewhere in a shot after the film had already put them somewhere in that
 *  visit; `hits`: where they were somewhere else with no step taken. (The writer lab's grader: R17 is N/A when nothing was judged.) */
export function positionsRead(s: ReadonlyArray<HeldScene | null | undefined>, o: { people?: ReadonlyArray<string | null | undefined> | null } = {}): { judged: boolean; hits: Array<{ i: number; why: string }> } {
  let judged = false;
  const people = peopleOf(s, o.people);
  const wh = placesOf(s);
  const hits: Array<{ i: number; why: string }> = [];
  const known = new Map<string, { at: string; word: string; i: number } | null>();
  for (let i = 0; i < s.length; i++) {
    // (…and, the repair of round 6c, the words say time has passed: "that evening", "the next morning")
    if (i && (wh[i] !== wh[i - 1] || TIME_PASSED.test(one(s[i]?.visual)))) known.clear();
    if (insertShot(s[i])) continue;
    const clauses = clausesOf(s[i]?.visual, people);
    for (const p of people) {
      const k = nameKey(p);
      const mine = clauses.filter((c) => c.who.some((w) => nameKey(w) === k)).map((c) => spotIn(othersOut(c.text, p, people)));
      if (!mine.length) continue;
      // (…a shot with a move leaves them where its clauses, in order, last put them — the repair of round 6c: "Radek rises, crosses to
      //  the door, grips the handle" is at the door, not nowhere because "Radek rises" names no spot; "tries the glass door, then
      //  turns back to Mei" has moved on from it, to nowhere said)
      let moved: ReturnType<typeof spotIn> | null = null;
      if (mine.some((m) => m.moved)) for (const m of mine) { if (m.at) moved = m; else if (m.moved) moved = { moved: true, at: "", word: "" }; }
      const was = known.get(k);
      // (judged: somebody goes from one kind of spot to another in one visit — on screen, or not)
      if (moved) { if (was && moved.at && was.at !== moved.at) judged = true; known.set(k, moved.at ? { at: moved.at, word: moved.word, i } : null); continue; }
      const here = mine.find((m) => !!m.at);
      if (!here) continue;
      if (was && was.at !== here.at) judged = true;
      if (was && was.at !== here.at) hits.push({ i, why: `${p} is ${spotSaid(was.at, was.word)} in shot ${was.i + 1} and ${spotSaid(here.at, here.word)} in shot ${i + 1}, and no shot has ${p} move` });
      known.set(k, { at: here.at, word: here.word, i });
    }
  }
  return { judged, hits };
}

/* ---- EXIT and W4 · THE STRETCH ALONE: the other is seen to go, and is not there ---- */

/** the engine's stretch alone, as it films it (soloRunOf with the VISUALs — round 6), and its place of one's own (soloPlaces) */
function aloneOf(s: ReadonlyArray<HeldScene | null | undefined>, people: ReadonlyArray<string>): { run: SoloRun | null; whole: Record<string, string>; wh: string[] } {
  const pair = people.slice(0, 2);
  const wh = placesOf(s);
  const leads = s.map((x) => speakerOf(x));
  const solos = s.map((x) => x?.solo);
  const visuals = s.map((x) => one(x?.visual));
  const empty = s.map((x) => insertShot(x));
  const whole = soloPlaces({ pair, places: wh, leads, solos, visuals, empty });
  return { run: soloRunOf({ pair, places: wh, leads, solos, empty, whole, visuals }).run, whole, wh };
}
/** NAMED AS THERE — `name` in these words other than as somebody called for ("calls out for Jamal", "waits for Jamal"), a voice on
 *  a phone, a speaker or a screen ("Mei puts Omar on speaker"), a photo or a letter of theirs ("a photo of Omar"), or a thing of
 *  theirs ("Jamal's cold coffee") — their hand or face is them. HEARD ("Hearing Jamal's distant call", "Jamal's voice") only when
 *  `heard`: the film's sound has them — a line of theirs in that shot, or the one alone saying what they say (the repair of round
 *  6c, W4: "only an unseen voice that is HEARD may name them" — live-after2/nurse-13d's shot 9 hears a call nobody makes). */
function namedThere(words: unknown, name: string, o: { heard?: boolean } = {}): boolean {
  const k = nameKey(name);
  if (!k) return false;
  const n = escRe(k);
  const hears = o.heard ? "|hears?|hearing|heard" : "";
  const sounds = "call|calls|voice|shout|shouts|cry|cries|footsteps";
  const rest = one(words)
    // (a phone, a speaker, a screen: the clause their name is in carries them — never them)
    .split(/(?<=[.!?;])\s+|,\s+|\s+[—–]\s+/).map((c) => (ON_A_DEVICE.test(c) ? c.replace(new RegExp(`(?<![\\p{L}\\p{N}])${n}(?![\\p{L}\\p{N}])`, "giu"), " ") : c)).join(", ")
    .replace(new RegExp(`(?<![\\p{L}])(?:photos?|photographs?|pictures?|portraits?|snapshots?|texts?|messages?|letters?|notes?|drawings?|sketch(?:es)?|postcards?|voicemails?)\\s+(?:of|from)\\s+(?:[\\p{L}'’-]+\\s+)?${n}(?![\\p{L}])`, "giu"), " ")
    .replace(new RegExp(`(?<![\\p{L}])(?:calls?|calling|called|shouts?|shouting|yells?|yelling|cries|crying${hears}|listens?\\s+for|listening\\s+for|waits?\\s+for|waiting\\s+for|looks?\\s+for|looking\\s+for|searches?\\s+for|for|without|no\\s+sign\\s+of|missing)\\b[^.;]{0,25}?(?<![\\p{L}])${n}(?![\\p{L}])(?:['’]s\\s+(?:[\\p{L}-]+\\s+){0,2}?(?:${o.heard ? `${sounds}|` : ""}name))?`, "giu"), " ")
    .replace(new RegExp(`(?<![\\p{L}])${n}['’]s\\s+(?:[\\p{L}-]+\\s+){0,2}?(?:${o.heard ? `${sounds}|` : ""}name|text|message|number|phone)(?![\\p{L}])`, "giu"), " ")
    .replace(new RegExp(`(?<![\\p{L}])${n}['’]s\\s+(?!(?:[\\p{L}-]+\\s+){0,2}?(?:hand|hands|face|arm|arms|shoulder|head|eyes|silhouette|shadow|figure|body|fingers|back|${sounds})(?![\\p{L}]))`, "giu"), " ");
  return new RegExp(`(?<![\\p{L}\\p{N}])${n}(?![\\p{L}\\p{N}])`, "iu").test(rest);
}
/** (a voice that comes through a thing: a phone, a speaker, a screen, a radio — the one on it is not in the room) */
const ON_A_DEVICE = /(?<![\p{L}])(?:phones?|telephones?|cellphones?|speakers?|speakerphone|intercoms?|radios?|walkie-talkies?|walkies?|headsets?|earpieces?|receivers?|handsets?|voicemails?|answering\s+machine|video\s+call|screen|the\s+line|on\s+the\s+line|monitor|laptop|tablet)(?![\p{L}])/iu;
/** (a line that says what somebody NOT in the picture says — "He says the supply room door just closed behind him") */
const REPORTS = /(?<![\p{L}])(?:he|she|they)\s+(?:says?|said|asks?|asked|wants?|is\s+(?:asking|saying|calling|telling)|tells?|told|keeps?\s+saying|swears?|whispers?)(?![\p{L}])/iu;
/** a LINE that says the two part — "I'll go stall the organist", "wait here", "be right back", "I'll take the round myself" */
const PARTING = /(?<![\p{L}])(?:i['’]ll|i will|i['’]m gonna|i am going to|let me|you)\s+(?:just\s+)?(?:go|run|get|fetch|find|stall|check|call|grab|handle|take|keep|distract|head|be\s+(?:right\s+)?back)\b|(?<![\p{L}])(?:wait|stay)\s+(?:here|right here|put|with)\b|\bbe right back\b|\bback in (?:a|one|two|five|ten)\b|\bdon['’]t move\b|(?<![\p{L}])go(?:,| on| now|!| get| find| stall| check| call)\b|\b(?:myself|on my own|by myself|alone)\b/iu;
/** somebody named goes OUT, away, toward the door — or both do */
// (the repair of round 6c: "storms out of the kitchen", "marches off down the corridor", "stomps off", "dashes off to stall the
//  organist", "heads for the chapel doors", "sprints for the chapel", "makes for the door", "is gone through the chapel doors" — never
//  a look: "her eyes dart toward the door")
const GOES_OFF = new RegExp(`(?<![\\p{L}])(?:(?:steps?|stepping|walks?|walking|heads?|heading|moves?|moving|goes|going|hurries|hurrying|rushes|rushing|runs?|running|slips?|slipping|ducks?|ducking|backs?|backing|disappears?|disappearing|vanish(?:es|ing)|${OFF_VERBS})\\s+(?:[\\p{L}'’-]+\\s+){0,3}?(?:out|off|away|toward|towards|through|into|down)|(?:heads?|heading|hurries|hurrying|rushes|rushing|runs?|running|${OFF_VERBS})\\s+(?:back\\s+|straight\\s+)?for|makes?\\s+(?:a\\s+(?:run|dash|break|beeline)\\s+)?for|(?:is|was)\\s+gone\\s+(?:through|out|down|off|into))(?![\\p{L}])`, "giu");
const goesOff = (words: string, name: string): boolean => namedIn(name, words) && [...words.matchAll(GOES_OFF)].some((m) => !LOOK_BEFORE.test(words.slice(0, m.index)));
/** EXIT — what heldFaults holds with `every` (exitSeenOn): the engine's stretch alone (soloRunOf, as it films it) goes on in the
 *  SAME visit to a place the other one was just in — and nothing from the last shot they were in to the stretch's first shows them
 *  go (leaves, steps out, hurries off toward the door), the one alone come back in, or a line say they part ("I'll go stall the
 *  organist", "wait here"). A stretch alone that opens a NEW place is a cut: the one left behind stays where they were — never
 *  held. The comedy's best man alone at the vending machine (shots 6–9), his friend there with him in shot 5 and then not. The
 *  last shot the other was in is asked: at its end, they LEAVE, seen. 0-based; [] when it holds. */
export function exitFaults(s: ReadonlyArray<HeldScene | null | undefined>, o: { people?: ReadonlyArray<string | null | undefined> | null; env?: Record<string, string | undefined>; /** (the shot gate — ACTED_ON_A_CUT) the going is SAID in a line and is a cut, never walked: exitCut */ cut?: boolean } = {}): HeldFault[] {
  if (!exitSeenOn(o.env) || s.length < 3) return [];
  const r = exitRead(s, o);
  if (!r.unseen) return [];
  const { last, from, who, other, place } = r.unseen;
  const why = `${other} is in "${place}" in shot ${last + 1}, and from shot ${from + 1} ${who} is there ALONE — nobody sees ${other} go`;
  // (ON A CUT — the twelfth film, 2026-12-05: its fifth shot walked the two out, and froze 3.8 s with nobody leaving. A going is said)
  if (o.cut) return exitCut(s, { last, from, other, why });
  // (THE OVERFIT AUDIT's review, 2026-12-06 — §4.3, the owner: "millions of films … all realms": "off down the corridor" was the
  //  ward's way out, said to every genre's rewrite — "off down the street" is any story's)
  return [{ rule: "EXIT", shots: [last], why, ask: `· ${other} LEAVES UNSEEN — ${why}. Somebody leaves only when it is SEEN: REWRITE shot ${last + 1} so that, at its end, ${other} LEAVES — its VISUAL shows ${other} go out (through the door, off down the street, hurrying off to do what the story sends ${other} to do), and ${who} stays. It keeps its WHERE and its speaker, and its line stays about as long.` }];
}
/** WHAT exitFaults JUDGED — `judged`: a stretch alone goes on in the visit the other one was just in (an exit there is owed);
 *  `unseen`: it was never seen or said. (The writer lab's grader: R18 is N/A when nothing was judged and nobody arrives twice.) */
export function exitRead(s: ReadonlyArray<HeldScene | null | undefined>, o: { people?: ReadonlyArray<string | null | undefined> | null } = {}): { judged: boolean; unseen: { last: number; from: number; who: string; other: string; place: string } | null } {
  const none = { judged: false, unseen: null };
  const people = peopleOf(s, o.people);
  if (people.length < 2 || s.length < 3) return none;
  const { run, wh } = aloneOf(s, people);
  if (!run || run.from < 1 || wh[run.from - 1] !== wh[run.from]) return none;
  const { from, who, other } = run;
  let v = from;
  while (v > 0 && wh[v - 1] === wh[from]) v--;
  const visual = (i: number): string => one(s[i]?.visual);
  const here = (i: number): boolean => !insertShot(s[i]) && (nameKey(speakerOf(s[i])) === nameKey(other) || namedThere(visual(i), other, { heard: true }));
  let last = -1;
  for (let i = from - 1; i >= v; i--) if (here(i)) { last = i; break; }
  if (last < 0) return none;
  // (parted: the other seen to go, the one alone seen to come back in — or to walk off ALONE, away from the other, down a corridor
  //  that is one WHERE — or a line says they part)
  const walksOff = (v: string): boolean => namedIn(who, v) && /(?<![\p{L}])(?:walks?|walking|heads?|heading|goes|going|slips?|slipping|hurries|hurrying|moves?|moving|steps?|stepping)\s+(?:[\p{L}'’-]+\s+){0,2}?alone\b|(?<![\p{L}])alone\s+(?:down|along|through|into|toward|towards|to)\b/iu.test(v);
  for (let i = last; i <= from; i++) {
    if (leavesIn(visual(i), other) || arrivesIn(visual(i), who) || goesOff(visual(i), other) || goesOff(visual(i), who) || walksOff(visual(i)) || (namedIn(other, visual(i)) && STEPS_OUT.test(visual(i))) || PARTING.test(lineOfCaption(s[i]?.caption))) return { judged: true, unseen: null };
  }
  return { judged: true, unseen: { last, from, who, other, place: placeNamed(s[from]?.where || wh[from]).name || "the same place" } };
}
/** ABSENT — what heldFaults holds with `every` (absentUnnamedOn): a shot of the stretch one of the two is alone in (soloRunOf, as
 *  the engine films it — a shot whose words have the other ARRIVE is already the two's) or of a place of one's own, not an insert,
 *  whose VISUAL has the other one THERE. Named only as somebody called for, on a phone or a screen, or in a photo, they are not
 *  there; HEARD ("Hearing Jamal's distant call from the corridor") only when the film's sound has them — their own line in that
 *  shot (an unseen voice, VOICE holds what it says: unseenVoiceShots) or the one alone saying what they say. (The repair of round
 *  6c: live-after2/nurse-13d's shot 9 hears a call that is in no line — it is asked.) Those shots are asked: only the one alone is
 *  in them. 0-based; [] when it holds. */
export function absentFaults(s: ReadonlyArray<HeldScene | null | undefined>, o: { people?: ReadonlyArray<string | null | undefined> | null; env?: Record<string, string | undefined> } = {}): HeldFault[] {
  if (!absentUnnamedOn(o.env) || s.length < 3) return [];
  const people = peopleOf(s, o.people);
  if (people.length < 2) return [];
  const { run, whole, wh } = aloneOf(s, people);
  const alone: Array<{ i: number; who: string; other: string }> = [];
  if (run) for (let i = run.from; i <= run.to; i++) alone.push({ i, who: run.who, other: run.other });
  for (const [place, who] of Object.entries(whole)) {
    const other = people.slice(0, 2).find((p) => nameKey(p) !== nameKey(who)) || "";
    wh.forEach((k, i) => { if (k === place && !alone.some((a) => a.i === i)) alone.push({ i, who, other }); });
  }
  // (…HEARD only when the film's sound has them: their own line in that shot, or the one alone saying what they say)
  const heard = (i: number, other: string): boolean => nameKey(speakerOf(s[i])) === nameKey(other) || REPORTS.test(lineOfCaption(s[i]?.caption));
  const hits = alone.filter((a) => !!a.other && !insertShot(s[a.i]) && namedThere(s[a.i]?.visual, a.other, { heard: heard(a.i, a.other) })).sort((a, b) => a.i - b.i);
  if (!hits.length) return [];
  const why = hits.map((h) => `shot ${h.i + 1} is ${h.who} ALONE, and its VISUAL has ${h.other} there ("${noQuotes(one(s[h.i]?.visual)).slice(0, 70)}")`).join("; ");
  const h0 = hits[0];
  // (the repair of round 6c: never "heard from off" — a call the film's sound never has is a call nobody made)
  return [{ rule: "ABSENT", shots: hits.map((h) => h.i), why, ask: `· SOMEBODY WHO IS NOT THERE IS IN THE PICTURE — ${why}. In a stretch one of the two is alone in, the other is NOT in the picture: REWRITE ${hits.length > 1 ? "each such shot's" : "that shot's"} VISUAL so that only ${h0.who} is in it — ${h0.other} not seen, and not named. It keeps its WHERE, its line and its speaker.` }];
}

/* ---- W6 · THE FILM IS AS LONG AS THE SLIDER SAID ---- */

/** COUNT — what heldFaults holds with `every` (countHeldOn): a film of fewer shots than the maker asked for (`want`). `at`: where
 *  the missing ones go — after the last shot of a part that came back short (0-based), so many there; with none given, all of
 *  them before the film's last shot. Its ask ADDS them in the one rewrite (heldAsk: "added"; takeHeld puts them in). [] when the
 *  film has its shots. */
export function countFaults(s: ReadonlyArray<HeldScene | null | undefined>, o: { want?: number | null; at?: ReadonlyArray<{ after: number; k: number }> | null; /** (the repair of round 6c) false: a HORROR film — its last two shots are its held ending (R3: the last line, then the seen ending), and the missing shots go before them, never between */ plain?: boolean; env?: Record<string, string | undefined> } = {}): HeldFault[] {
  const n = s.length;
  const want = Math.round(Number(o.want) || 0);
  if (!countHeldOn(o.env) || !n || want <= n) return [];
  const missing = want - n;
  const given = (o.at || []).filter((a) => Number.isInteger(a.after) && a.after >= 0 && a.after < n && a.k > 0).map((a) => ({ after: a.after, k: Math.round(a.k) }));
  const add = given.length && given.reduce((t, a) => t + a.k, 0) === missing ? given.slice().sort((a, b) => a.after - b.after) : [{ after: Math.max(0, n - (o.plain === false ? 3 : 2)), k: missing }];
  const placeOf = (i: number): string => { for (let j = i; j >= 0; j--) if (one(s[j]?.where)) return one(s[j]?.where); return ""; };
  const told = add.map((a) => `${a.k} NEW shot${a.k > 1 ? "s" : ""} right after shot ${a.after + 1}${placeOf(a.after) ? ` (WHERE: ${dq(placeOf(a.after))})` : ""}`).join("; ");
  const why = `the film has ${n} shots, and the maker asked for ${want}`;
  return [{ rule: "COUNT", shots: [], add, why, ask: `· THE FILM IS SHORT — ${why}: the length they picked is the film's length. ADD ${told}. Each new shot carries the story on from the shot before it into the shot after it: a moment of its own that changes something — what one of them sees, finds, decides or says next — never a line said before, nobody new, nothing new set up. It has the WHERE of the shot before it, and follows every rule the film is written by.` }];
}

/** THE GENRE-FREE CHECKS, in the order heldFaults says them — what any acted film is held to: PLACE and HOURS (round 6b's — for a
 *  film that is not horror; a horror film holds them through its own `truth`: `truth` here says they are held there), PROPS,
 *  POSITIONS, EXIT, ABSENT and COUNT. */
function everyFaults(s: ReadonlyArray<HeldScene | null | undefined>, o: { people: ReadonlyArray<string | null | undefined>; idea?: unknown; /** (§3.11) false: no GONE */ gone?: boolean; turn?: number; want?: number | null; at?: ReadonlyArray<{ after: number; k: number }> | null; plain: boolean; truth: boolean; /** (the shot gate — ACTED_ON_A_CUT: `cut`) POSITIONS and EXIT ask for the cut, never the walk */ simple?: SimpleRules | null }): HeldFault[] {
  const out: HeldFault[] = [];
  if (!o.truth && placeWordsOn()) out.push(...placeFaults(s));
  if (!o.truth && clockStoryOn() && one(o.idea)) out.push(...hoursFaults(s, { idea: o.idea, turn: o.turn }));
  // (THE OVERFIT AUDIT, 2026-12-06 — §3.11: `gone` false — a mystery, a thriller, fantasy, sci-fi — no GONE; unset: as before)
  out.push(...propFaults(s, { plain: o.plain, ...(o.gone === false ? { gone: false } : {}) }));
  out.push(...positionFaults(s, { people: o.people, ...(o.simple?.cut ? { cut: true } : {}) }));
  out.push(...exitFaults(s, { people: o.people, ...(o.simple?.cut ? { cut: true } : {}) }));
  out.push(...absentFaults(s, { people: o.people }));
  // (round 11 — a found note never read, a call nobody made: each behind its own switch, ACTED_NOTE_READ / ACTED_CALL_HEARD)
  out.push(...noteFaults(s, { people: o.people, plain: o.plain }));
  out.push(...calledFaults(s, { people: o.people, plain: o.plain }));
  out.push(...countFaults(s, { want: o.want, at: o.at, plain: o.plain }));
  return out;
}

/* ---- W8 · THE PLAN'S PLACE ---- */

/** (a bed the words number — "bed nine", "bed 9" — its number as the place's id reads it) */
const BED_NUMBERED = new RegExp(`(?<![\\p{L}])beds?\\s+(?:number\\s+)?(\\d{1,3}|${NUMBER_WORDS.join("|")})(?![\\p{L}\\p{N}])`, "giu");
const bedIds = (text: string): string[] => [...one(text).matchAll(BED_NUMBERED)].map((m) => { const x = m[1].toLowerCase(); return /^\d+$/.test(x) ? NUMBER_WORDS[Number(x)] || x : x; });
/** DOES A PLACE OWN A BED — its WHERE names one, or its number is the number of a bed the words say ("bed nine" is room nine's) */
const ownsBed = (p: PlaceNamed, ids: ReadonlyArray<string>): boolean => p.fixtures.includes("bed") || (!!p.id && ids.includes(/^\d+$/.test(p.id) ? NUMBER_WORDS[Number(p.id)] || p.id : p.id));
/** an act's words have them AT a bed — find it empty, check it, lift its pillow, the sheets under a hand — never only looking in */
const AT_BED = /(?<![\p{L}])(?:(?:checks?|checking|finds?|finding|found|reach(?:es|ing)?|strips?|stripping|makes?|making|straightens?|straightening|smooths?|smoothing|sits?\s+on|kneels?\s+(?:by|beside)|stands?\s+(?:by|beside|over|at))\s+(?:on\s+)?(?:the\s+|her\s+|his\s+|their\s+)?(?:empty\s+|own\s+)?(?:beds?(?![\p{L}])|pillow)|under\s+(?:the|her|his)\s+pillow|(?:lifts?|lifting|lifted)\s+(?:the|her|his)\s+pillow|(?:the|her|his)\s+(?:sheets|blanket|mattress)\s+(?:are\s+|is\s+)?(?:undisturbed|flat|cold|smooth|untouched|still\s+warm))/iu;
/** …from where they stand, looking in — what is in another place is only SEEN */
// (…and, the repair of round 6c, from far off: on a monitor, a screen, a camera's feed, a phone)
const LOOKS_FROM = /(?<![\p{L}])(?:through\s+(?:the\s+)?(?:open\s+)?(?:door|doorway|window|glass)|toward|towards|across\s+the\s+(?:hall|corridor|ward)|from\s+the\s+(?:station|desk|corridor|hallway|doorway)|they\s+see|see\s+(?:her|him|them)|glance\s+in|look\s+in|peer\s+in|on\s+(?:the|a|her|his|their)\s+(?:[\p{L}-]+\s+)?(?:monitors?|screens?|cameras?|feed|intercom|phone|radio|tablet|laptop|cctv))(?![\p{L}])/iu;
/** (the repair of round 6c) the bed is only SAID — said, told, promised, meant to be done later, or reported by somebody else:
 *  "says she will check bed nine herself at 2:30", "tells Jamal she found the bed empty", "the maid calls down that she finds the
 *  bed in 214…" — read on the words before the bed */
const BED_SAID = /(?<![\p{L}])(?:says?|said|saying|tells?|told|telling|admits?|admitted|promises?|promised|asks?|asked|warns?|warned|explains?|explained|insists?|insisted|whispers?|whispered|reports?|reported|radios?|radioed|texts?|texted|will|would|['’]ll|going\s+to|plans?\s+to|planning\s+to|decides?\s+to|wants?\s+to|offers?\s+to|means?\s+to|(?:calls?|called|calling|phones?|phoned)\s+(?:down|up|in|back|over)?\s*(?:to\s+say\s+)?that)(?![\p{L}])[^.;]*$/iu;
/** AN ACT IS SET WHERE ITS OWN WORDS PUT THE TWO (W8 — the writer lab's live-after2/nurse-13f, "The Corner Keeps Her": act 2 was set
 *  in the hallway while its "what" said "she walks the hallway to check bed nine and finds the bed empty… Under the pillow she finds
 *  a folded note", so its scene CONTORTED itself to the hallway — "an empty bed wheeled into the hallway", the pillow on it). Before
 *  any scene is written: an act set in a place that owns no bed, whose own sentence (never one that only looks in — "through the
 *  open door they see…") has the two AT a bed — check it, find it empty, lift its pillow, its sheets undisturbed — is set in the ONE
 *  place of the plan that owns a bed (its WHERE names one, or its number is the bed's: "bed nine" is room nine's — the idea's words
 *  and the plan's count), the place it names by number first. Two such places and no number to choose by: nothing moves. Its
 *  "what" is kept as written: the walk to the room is the scene's way in. `moved`: each act moved, from and to. ACTED_PLAN_PLACE=off:
 *  the plan as it came. */
export function planPlaceByWords<P extends { places: string[]; parts: Array<{ where: string; what: string }> }>(plan: P, o: { idea?: unknown; env?: Record<string, string | undefined> } = {}): { plan: P; moved: Array<{ part: number; from: string; to: string; why: string }> } {
  const moved: Array<{ part: number; from: string; to: string; why: string }> = [];
  if (!planPlaceOn(o.env) || !plan || !Array.isArray(plan.parts) || plan.parts.length < 2) return { plan, moved };
  const labels = [...new Set(plan.parts.map((p) => one(p.where)).filter(Boolean))];
  if (labels.length < 2) return { plan, moved };
  const ids = [...new Set([one(o.idea), ...plan.parts.map((p) => one(p.what))].flatMap(bedIds))];
  const named = new Map(labels.map((l) => [l, placeNamed(l)] as const));
  const owners = labels.filter((l) => ownsBed(named.get(l)!, ids));
  if (!owners.length) return { plan, moved };
  const parts = plan.parts.map((p) => ({ ...p }));
  parts.forEach((p, j) => {
    const here = named.get(one(p.where));
    if (!here || ownsBed(here, ids)) return;
    // (the repair of round 6c: never a bed only SAID — told, promised, reported — nor one in a sentence that has them AT the act's own
    //  place: "Back at the station, she tells Jamal she found the bed empty", "Mei makes her bed, then comes down to the kitchen")
    const ownAt = here.noun ? new RegExp(`(?<![\\p{L}])(?:at|in|into|inside|to|toward|towards)\\s+(?:the\\s+)?(?:[\\p{L}'’-]+\\s+){0,2}?${escRe(here.noun)}(?:s|es)?(?![\\p{L}])`, "iu") : null;
    const said = one(p.what).split(/(?<=[.!?;])\s+/).filter((c) => { const m = AT_BED.exec(c); return !!m && !LOOKS_FROM.test(c) && !BED_SAID.test(c.slice(0, m.index)) && !(ownAt && ownAt.test(c)); });
    if (!said.length) return;
    const num = bedIds(said.join(" "));
    const byNum = owners.filter((l) => !!named.get(l)!.id && num.includes(/^\d+$/.test(named.get(l)!.id) ? NUMBER_WORDS[Number(named.get(l)!.id)] || named.get(l)!.id : named.get(l)!.id));
    const to = byNum.length === 1 ? byNum[0] : owners.length === 1 ? owners[0] : "";
    if (!to) return;
    moved.push({ part: j, from: p.where, to, why: noQuotes(said[0]).slice(0, 120) });
    p.where = to;
  });
  if (!moved.length) return { plan, moved };
  return { plan: { ...plan, parts, places: plan.places.filter((x) => parts.some((p) => p.where === x)).concat(parts.map((p) => p.where).filter((w, k, a) => a.indexOf(w) === k && !plan.places.includes(w))) }, moved };
}
/** (a room's OWN bed brought into another place — "an empty bed wheeled into the hallway", "bed nine rolled out into the corridor";
 *  the repair of round 6c: never a corridor's spare bed "left in the hallway", never a mattress carried down the stairs on moving day) */
const BED_BROUGHT = new RegExp(`(?<![\\p{L}])(?:(?:empty|her|his|their|the\\s+patient['’]s|the\\s+old\\s+(?:woman|man)['’]s)\\s+(?:[\\p{L}-]+\\s+)?bed|beds?\\s+(?:number\\s+)?(?:\\d{1,3}|${NUMBER_WORDS.join("|")}))(?![\\p{L}\\p{N}])\\s+(?:[\\p{L}'’-]+\\s+){0,2}?(?:wheeled|rolled|pushed|dragged|moved|brought|carried|hauled|shoved)\\s+(?:out\\s+)?(?:in|into|to|onto|out\\s+into|down|along|in\\s+the\\s+middle\\s+of)\\s+(?:the|this|that)\\s+(?:[\\p{L}'’-]+\\s+){0,2}?([\\p{L}'’-]+)`, "iu");
/** W8's scene half — with placeFaults: a shot set in a place that owns no bed, whose words bring ANOTHER place's bed into it ("stands
 *  by an empty bed wheeled into the hallway"), when a place of the film owns one (its WHERE names a bed, or its number is the number
 *  of a bed the script says). Never an insert (nobody is in it — and the one rewrite cannot change its thing), never one of the last
 *  two shots (R4's). [{ i, from: the place it is set in, to: the place whose bed it is }]. */
function bedsBrought(s: ReadonlyArray<HeldScene | null | undefined>, wh: ReadonlyArray<string>, said: ReadonlyMap<string, PlaceNamed>): Array<{ i: number; a: PlaceNamed; b: PlaceNamed; at: string }> {
  const ids = [...new Set(s.flatMap((x) => [...bedIds(one(x?.visual)), ...bedIds(one(x?.caption)), ...bedIds(one(x?.thing))]))];
  const owners = [...said.entries()].filter(([, p]) => ownsBed(p, ids));
  const out: Array<{ i: number; a: PlaceNamed; b: PlaceNamed; at: string }> = [];
  for (let i = 0; i < s.length - 2; i++) {
    const a = said.get(wh[i]);
    if (!a || insertShot(s[i]) || ownsBed(a, ids)) continue;
    const m = BED_BROUGHT.exec(one(s[i]?.visual));
    if (!m) continue;
    const b = owners.find(([k]) => k !== wh[i]);
    if (b) out.push({ i, a, b: b[1], at: "bed" });
  }
  return out;
}

/* ---- W7 · A SIGHTING THAT LOST SOMEBODY IS TAKEN ONCE MORE ---- */

/** A READ OF A TAKE'S LAST FRAME (whoSeen): both of the two in it, and the sighted one held there — null, not read. */
export type FrameRead = { both?: boolean | null; figure?: boolean | null } | null | undefined;
/** (how much of what it should have the frame has: both of the two, 2; the sighted one held, 1 more; a frame not read, -1) */
const frameScore = (r: FrameRead, holding: boolean): number => (!r || (r.both !== true && r.both !== false) ? -1 : (r.both ? 2 : 0) + (holding && r.figure === true ? 1 : 0));
/** WHICH OF A SIGHTING'S TWO TAKES IS KEPT (W7 — the owner, 2026-12-02: "Fix all"): the one whose last frame has everyone it
 *  should — both of the two, and the sighted one when it is held there; the retake only when its frame has MORE of them than the
 *  first's (a retake not read, or no better, keeps the first). */
export function sightRetakePick(first: FrameRead, second: FrameRead, holding: boolean): "first" | "second" {
  return frameScore(second, holding) > frameScore(first, holding) ? "second" : "first";
}

/* ---- ONE NAME FOR THE IDEA'S OWN FIGURE (2026-12-02 — the live nurse films of 14:00Z and 14:10Z, build b0aafe07) ----
 * The same idea and the same plan brief as round 6 — but the shop had by then rendered two nurse films whose third "cast" entry
 * was "THE PATIENT IN BED NINE", so the plan was told "Never one of these, which this maker's stories have already used …: THE
 * PATIENT IN BED NINE" (story-variety.ts → freshBrief, fed by usedBefore) beside FIGURE_PLAN's "its name exactly as the idea
 * calls it" and the chosen cast's "The idea's own names for those roles are never used". It glued them: "THE PATIENT IN BED
 * NINE's role, named here as CORDELIA, a frail woman…" and "THE PATIENT IN BED NINE's own patient (as the idea names her: the
 * old patient in bed nine)". Everything before an entry's first comma is the figure's NAME (entryName), so that whole head went
 * to every scene, to the held ending ("by exactly that name"), to the treatment's figure and the Cast card — and VISUALs that
 * called her Cordelia were "not SEEN": R2 and R3 spent the film's one held ask on a fault that was not there.
 *   · the idea's own words never go on the never-list (story-variety.ts → namesToAvoid; film-engine.server.ts);
 *   · the plan is told, straight after FIGURE_PLAN, that the figure's name is said ONE way (FIGURE_ONE_NAME);
 *   · and a glued entry the writer sends anyway is made ONE name in code, with no ask (castFigureNamed, figureUnglued): the name
 *     its own scenes use — the second name when they use it, else the idea's role — its look kept.
 * Pure (tests/acted-figure-name.test.ts). ACTED_FIGURE_NAME=off: all three as before, byte for byte. */

/** THE SWITCH: ACTED_FIGURE_NAME=off — the never-list as it was, no FIGURE_ONE_NAME, and a glued figure entry left as it came. */
export const figureNameOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_FIGURE_NAME);
/** …said to a long film's PLAN, straight after FIGURE_PLAN (film-engine.server.ts → promptFor "plan"). */
// (THE OVERFIT AUDIT, 2026-12-06 — §4.3, the owner: "a patient back in bed is extremely specific yo": its one example was bed
//  nine's patient; it now says how, not whom.)
export const FIGURE_ONE_NAME = "THE FIGURE'S NAME — the idea's own figure is the role left over once the two have theirs, and its \"cast\" entry STARTS with the idea's own words for it, exactly as the idea says them, said once, with nothing joined to them: no second name, no possessive. The NAMES hand and the names never to be used again are for the people YOU invent — never for this one.";
/** (a role said as somebody's: "X's role", "X's part") */
const GLUED_ROLE = /^(.*?\S)\s*['’]s\s+(?:role|part)$/iu;
/** (…or as somebody's own SAME thing: "THE PATIENT IN BED NINE's own patient" — "the farmer's own son" is somebody else) */
const GLUED_OWN = /^(.*?\S)\s*['’]s\s+own\s+([\p{L}'’-]+(?:\s+[\p{L}'’-]+){0,2})$/iu;
/** (a second name given "here": "named here as CORDELIA", "called here Cordelia", "known here as Cordelia") */
const GLUED_GIVEN = /[\s,;—–-]*\b(?:named|called|known)\s+here\s+(?:as\s+)?(\p{Lu}[\p{L}'’-]*(?:\s+\p{Lu}[\p{L}'’-]*){0,2})/u;
/** (the idea's words said about it, in brackets: "(as the idea names her: the old patient in bed nine)") */
const GLUED_IDEA = /\s*\(\s*(?:(?:named|called|known)\s+)?as the idea (?:names|calls)(?:\s+(?:her|him|it|them))?\s*[:,—–-]?\s*([^)]*)\)/iu;
/** (…or without them: ", named as the idea names it,") */
const GLUED_IDEA_BARE = /[\s,;—–-]*\b(?:(?:named|called|known)\s+)?as the idea (?:names|calls)(?:\s+(?:her|him|it|them))?(?=[\s,;.)—–-]|$)/iu;
/** (a first name standing alone straight after a glued head: "X's role — CORDELIA — a frail woman") */
const BARE_NAME = /^\p{Lu}[\p{L}'’-]*(?:\s+\p{Lu}[\p{L}'’-]*){0,2}$/u;
/** Are these words said in `text`, whole, in any case? */
const saysWords = (text: string, words: string): boolean => {
  const w = one(words);
  return !!w && new RegExp(`(?<![\\p{L}\\p{N}])${escRe(w).replace(/['’]/g, "['’]").replace(/\s+/g, "\\s+")}(?![\\p{L}\\p{N}])`, "iu").test(text);
};
/** A FIGURE'S "cast" ENTRY (or its "figure"), made ONE name when the writer glued two. `seen`: the words its film calls it by —
 *  the plan's scenes ("what"), or the script's VISUALs. The name is the first of [the second name given, the head without its
 *  "'s role", the idea's words] those words say whole, else the first whose one word (figureHead) they say, else the first; a
 *  first name keeps the idea's role beside it ("CORDELIA, the patient in bed nine, a frail woman…"); the look is kept as written.
 *  `head`: the glued head as written (the words to say `name` in place of); `was`: the entry as it came — "" (and `entry`
 *  unchanged) when nothing in it is glued. */
export function figureUnglued(entry: unknown, o: { seen?: ReadonlyArray<unknown> } = {}): { entry: string; name: string; head: string; was: string } {
  const e = one(entry);
  const head = entryName(e);
  const role = GLUED_ROLE.exec(head);
  const own = role ? null : GLUED_OWN.exec(head);
  const glued = role ? role[1] : own && figureHead(own[1]) === figureHead(own[2]) ? own[1] : "";
  let rest = e.slice(head.length);
  const given = GLUED_GIVEN.exec(rest);
  const said = GLUED_IDEA.exec(rest);
  const bare = !said && GLUED_IDEA_BARE.test(rest);
  // (a name standing alone after a glued head: the segment straight after it — never "a …"/"the …", which is the look)
  const next = glued && !given ? one(rest.replace(/^[\s,:—–(-]+/, "").split(/[,:—–()]/)[0]) : "";
  const alone = next && BARE_NAME.test(next) && !/^(?:the|a|an)\s/i.test(next) ? next : "";
  if (!glued && !given && !said && !bare) return { entry: e, name: head, head, was: "" };
  if (given) rest = rest.replace(GLUED_GIVEN, "");
  if (said) rest = rest.replace(GLUED_IDEA, "");
  if (bare) rest = rest.replace(GLUED_IDEA_BARE, "");
  if (alone) rest = rest.replace(/^[\s,:—–(-]+/, "").slice(alone.length);
  const look = rest.replace(/^[\s,;:—–(-]+/, "").replace(/[\s,;:—–(-]+$/, "").replace(/\s+/g, " ").trim();
  const base = one(glued || head);
  const idea = said ? one(said[1]).replace(/[.,;:—–-]+$/, "").trim() : "";
  const cands = [one(given ? given[1] : alone), base, idea].filter(Boolean);
  const seen = (o.seen || []).map((s) => one(s)).join(" \n ");
  const name = cands.find((c) => saysWords(seen, c)) || cands.find((c) => saysWords(seen, figureHead(c))) || cands[0] || head;
  // (a first name keeps the idea's role beside it, the way the good live entries had it: "GOLDIE, the old patient in bed nine, …")
  const roleWords = [idea, base].find((c) => c && figureHead(c) !== figureHead(name)) || "";
  const roleSaid = roleWords && !/\p{Ll}/u.test(roleWords) ? roleWords.toLowerCase() : roleWords;
  const out = [name, roleSaid, look].filter(Boolean).join(", ");
  return out === e ? { entry: e, name: head, head, was: "" } : { entry: out, name, head, was: e };
}
/** A CAST WITH ITS FIGURE'S ENTRY MADE ONE NAME (figureUnglued) — the entry figureEntryOf reads as the figure, and nothing else.
 *  `name`: the figure's name as it now stands ("" — no figure entry); `was`: the entry as it came ("" — nothing was glued). */
export function castFigureNamed(cast: ReadonlyArray<string> | null | undefined, o: { chosen: ReadonlyArray<string | null | undefined>; idea?: unknown; seen?: ReadonlyArray<unknown>; ending?: unknown }): { cast: string[]; name: string; head: string; was: string } {
  const list = Array.isArray(cast) ? [...cast] : [];
  const entry = figureEntryOf(list, o.chosen, { ending: o.ending, idea: o.idea });
  if (!entry) return { cast: list, name: "", head: "", was: "" };
  const f = figureUnglued(entry, { seen: o.seen });
  const at = list.findIndex((e) => one(e) === entry);
  if (!f.was || at < 0) return { cast: list, name: entryName(entry), head: entryName(entry), was: "" };
  return { cast: list.map((e, i) => (i === at ? f.entry : e)), name: f.name, head: f.head, was: f.was };
}
/** `text` with a glued figure head said as its one name ("…they see THE PATIENT IN BED NINE's role in her bed" → "…they see
 *  CORDELIA in her bed"). Unchanged when there is nothing to change. */
export function figureRenamed(text: unknown, from: unknown, to: unknown): string {
  const t = typeof text === "string" ? text : "";
  const f = one(from), n = one(to);
  if (!t || !f || !n || f.toLowerCase() === n.toLowerCase()) return t;
  return t.replace(new RegExp(`(?<![\\p{L}\\p{N}])${escRe(f).replace(/['’]/g, "['’]").replace(/\s+/g, "\\s+")}(?![\\p{L}\\p{N}])`, "giu"), n);
}

/* ═══════════════════ ROUND 11 — A FOUND NOTE IS READ; A CALL NOBODY MADE; THE PLACE'S CLOCK; A HORROR POSTER THAT DOES NOT BEAM (2026-12-02) ═══════════════════
 * The live film of 14:00Z on build b0aafe07, "The Corner's Own Note" (FOLLOWUPS.md W10, W11), and the 12-02 board:
 *   W10 · THE NOTE IS NEVER READ — its insert said "its handwriting unreadable scrawl", and no line ever said what the note says (the
 *         plan's act 3 had it: "simply reads 'She let…'"). A note, a letter, an envelope, a message the film FINDS — an insert of it,
 *         or a shot whose hands find, lift, unfold or read it — is READ from then on: a line says what it says ("It says…", "She wrote
 *         my name"), or an insert of it reads what the film can show (a time, a number — readsOf: words on paper are never drawn
 *         legible, insertPicture). Never: NOTE, in the one held rewrite — the first line after it is shown says it (noteFaults —
 *         ACTED_NOTE_READ).
 *   W11 · A CALL NOBODY MADE — shot 10, "You called my name like something was wrong": nobody had called (shot 9's line was to the
 *         empty room). A line that says the one it is said TO called, shouted or texted — said by somebody the film showed before,
 *         who has just come in or was away while the other was alone, or "just" — needs that call earlier in the film: a line that
 *         calls (their name, "come here", "in here", "help"), or a picture with a call, a voice, a shout, a phone. Never: CALLED, in
 *         the same rewrite — that line speaks only of what the film has shown (calledFaults — ACTED_CALL_HEARD).
 *   CLOCK · THE PLACE'S CLOCK IS ITS INSERT'S CLOCK — the board drew the station with a round analog wall clock at about 3:40 while
 *         the script's insert is "a digital clock mounted above the nurses station" reading 2:30: a place with a clock insert has its
 *         picture told that clock, in the insert's own words (as the insert is drawn: digitalRead) and its reading, and that it is
 *         the place's ONLY clock (placeClockNote — ACTED_CLOCK_SAME; film-dialogue.server.ts tells every picture of the place).
 *   POSTER · THE HORROR SHELF POSTER BEAMS — a horror or a thriller film's poster billed its cast's stock portraits, every one a big
 *         toothy smile: its faces are the film's own CALM heads (film-dialogue.server.ts → calmFaceFor), the cover drawn exactly as
 *         before — style A, story-poster.server.ts (posterCalmFor, posterCalmCast — ACTED_POSTER_CALM: the review found the calm
 *         HEAD crops put the title across the faces, so it was left off; round 13 frames each head as a portrait first —
 *         story-poster.ts → posterHeadFrame — and it is ON unless set =off; see posterCalmOn).
 * Pure (tests/acted-round11.test.ts). Each switch =off: as before, byte for byte. */

/** THE SWITCH for W10: ACTED_NOTE_READ=off — no NOTE. */
export const noteReadOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_NOTE_READ);
/** THE SWITCH for a note read LATE (the eleventh film, 2026-12-04): ACTED_NOTE_SOON=off — a note any later line reads counts as read,
 *  as before. On: the line that says what it says is the find's own or one of the first NOTE_SOON spoken shots after it is shown. */
export const noteSoonOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_NOTE_SOON);
/** How many spoken shots after a found note is shown its reading may wait (the ninth film read its note in the second: "Read it with
 *  me." / "It says stop checking the corner."). */
export const NOTE_SOON = 2;
/** THE SWITCH for a note left unread ACROSS TWO SCENES (round 14 — the eleventh film, "The Woman Who Wouldn't Blink", 2026-12-05:
 *  thirteen shots written as three scenes, its note shown close in the LAST shot of scene 2, and scene 3 — another answer, told
 *  nothing of it — read it in its third line): ACTED_NOTE_TOLD=off — the scene that begins with a note still unread is told
 *  nothing, and insertsOwned says what it said, as before, byte for byte. Told only while the rule is HELD (noteReadOn, noteSoonOn):
 *  noteUnread, noteStillUnread. */
export const noteToldOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_NOTE_TOLD) && noteReadOn(env) && noteSoonOn(env);
/** THE SWITCH for W11: ACTED_CALL_HEARD=off — no CALLED. */
export const callHeardOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_CALL_HEARD);
/** THE SWITCH for the place's clock: ACTED_CLOCK_SAME=off — a place's picture is told nothing of its clock, as before. */
export const clockSameOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_CLOCK_SAME);
/** THE SWITCH for the poster: ACTED_POSTER_CALM=off — every poster billed with the cast's portraits, as before.
 *  (The review of round 11: a calm head is an edit of the measured HEAD crop, roughly square, and the poster scales each picture to
 *  its panel's full height — the band, the names and the title landed across the eyes, noses and mouths, so it was left OFF.
 *  ROUND 13 (2026-12-02): each calm head is framed as a portrait first — story-poster.ts → posterHeadFrame, its chin at 550 of the
 *  1000, above the highest the words ever reach (610), at every share; posters drawn locally from JAMAL's real calm head and a
 *  stand-in for VALENTINA's cut from a film frame, and LOOKED at (tests/poster-calm.test.ts) — so ON unless set =off.) */
export const posterCalmOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_POSTER_CALM);

/* ---- W10 · A FOUND NOTE IS READ ---- */

/** the things a film may FIND that say something, one of each (never "notes" — a nurse's notes on a chart) */
const NOTE_NOUN = "note|letter|envelope|postcard|text\\s+message|message";
/** …named AS A THING: "the note", "a folded handwritten note", "the patient's letter" — never "the message light", "a note of panic" */
const NOTE_THING = new RegExp(`(?<![\\p{L}\\p{N}])(?:the|a|an|her|his|their|its|my|your|our|this|that|one|same|[\\p{L}]+['’]s)\\s+((?:[\\p{L}\\p{N}'’-]+\\s+){0,3}?)(${NOTE_NOUN})(?![\\p{L}\\p{N}'’-])(?!\\s+(?:of|lights?|pads?|boards?|books?|cards?|machines?|buttons?|tones?|icons?|bars?|stands?|holders?|alerts?|banks?|centers?|centres?|systems?)(?![\\p{L}]))`, "giu");
/** (a note that is a SOUND: "a high note", "the final note") */
const NOTE_SOUNDED = /(?:^|\s)(?:high|low|sour|single|sustained|long|final|last|wrong|false|flat|sharp|piano|musical|deep|soft|shrill|bass|top|grace|clear|bright)\s*$/i;
/** THE NOTE-LIKE THING THESE WORDS NAME AS A THING — "note", "letter", "envelope", "postcard", "message"; "" none. */
export function noteNamed(words: unknown): string {
  for (const m of one(words).matchAll(NOTE_THING)) {
    const noun = m[2].toLowerCase().replace(/\s+/g, " ");
    if (noun === "note" && NOTE_SOUNDED.test(m[1])) continue;
    return noun === "text message" ? "message" : noun;
  }
  return "";
}
/** a VISUAL whose hands FIND it — find, lift, pull out, unfold, open, read, pick up, hold up, spot, peel, clutch */
const FINDS_IT = /(?<![\p{L}])(?:finds?|found|finding|discovers?|discovered|discovering|lifts?|lifting|lifted|pulls?|pulling|pulled|unfolds?|unfolding|unfolded|opens?|opening|opened|reads?|reading|picks?\s+up|picking\s+up|picked\s+up|holds?\s+(?:up|out)|holding\s+(?:up|out)|takes?\s+out|taking\s+out|slides?\s+out|tugs?|tugging|tugged|spots?|spotting|spotted|notices?|noticing|noticed|peels?|peeling|peeled|unrolls?|unseals?|tears?\s+open|rips?\s+open|stares?\s+(?:down\s+)?at|staring\s+(?:down\s+)?at|scans?|scanning|traces?|tracing|clutch(?:es|ing|ed)?)(?![\p{L}])/iu;
/** (the repair of round 11 — the review's false finds) …and the find said AFTER the thing: "the note unfolded in her hand" */
const FOUND_AFTER = /^\s+(?:[\p{L}'’-]+\s+)?(?:unfolded|opened|found|discovered|clutched|lifted|pulled|spread|held|in\s+(?:her|his|their|[\p{L}]+['’]s)\s+(?:hand|hands|fingers|grip|lap))(?![\p{L}])/iu;
/** (a note being WRITTEN — "jots a quick note", "leaves a note" — is none the film finds: said right before the thing) */
const NOTE_WRITTEN = /(?<![\p{L}])(?:jots?|jotting|jotted|scribbles?|scribbling|scribbled|writes?|writing|wrote|makes?|making|made|adds?|adding|added|pens?|penning|penned|types?|typing|typed|composes?|composing|composed|drafts?|drafting|drafted|leaves?|leaving|left)\s*$/iu;
/** (a letter that is a MARK — "the letter carved into the cellar door", "a capital letter" — is never read out) */
const LETTER_MARK = /^\s+(?:[\p{L}'’-]+\s+)?(?:carved|etched|scratched|painted|engraved|stamped|burned|burnt|chiseled|chiselled|gouged|scored|stitched|sewn|embroidered|chalked|daubed|smeared|scrawled|written)\s+(?:in|into|on|onto|across|over|along|above|below)(?![\p{L}])/iu;
const LETTER_SHAPE = /(?:^|\s)(?:capital|single|block|initial|lowercase|uppercase|upper-case|giant|huge|bold|carved)\s*$/i;
/** (an envelope says something only when the words have writing on it or a written thing in it — never "opens the envelope and
 *  spreads the photographs") */
const WRITTEN_WORDS = /(?<![\p{L}])(?:written|writing|handwrit\p{L}*|addressed|scrawl\p{L}*|inscribed|signed|letter|note|card|words?|names?|postmark\p{L}*)(?![\p{L}])/iu;
/** THE NOTE-LIKE THING THESE WORDS NAME as one that SAYS something (noteNamed's, held to the round-11 repair): never a note being
 *  written, a letter that is a mark, or an envelope with nothing written on or in it. `found`: only one a FINDS_IT verb governs — the
 *  verb at most three words before it ("pulls out a folded note", "lifts the pillow, revealing a note"), or said right after it ("the
 *  note unfolded in her hand"). "" none. */
function noteSaying(words: unknown, o: { found?: boolean } = {}): string {
  const t = one(words);
  for (const m of t.matchAll(NOTE_THING)) {
    const raw = m[2].toLowerCase().replace(/\s+/g, " ");
    if (raw === "note" && NOTE_SOUNDED.test(m[1])) continue;
    const noun = raw === "text message" ? "message" : raw;
    const at = m.index ?? 0;
    const before = t.slice(0, at);
    const after = t.slice(at + m[0].length);
    if (NOTE_WRITTEN.test(before)) continue;
    if (noun === "letter" && (LETTER_MARK.test(after) || LETTER_SHAPE.test(m[1]))) continue;
    if (noun === "envelope" && !WRITTEN_WORDS.test(`${before} ${m[1]} ${after}`)) continue;
    if (o.found && !FINDS_IT.test(before.split(/\s+/).filter(Boolean).slice(-4).join(" ")) && !FOUND_AFTER.test(after)) continue;
    return noun;
  }
  return "";
}
/** A LINE THAT SAYS WHAT IT SAYS — "It says the corner was never empty", "The note says…", "She wrote my name", "It's addressed to
 *  me", "Dear Jamal" — never "tell me what it says", "it says nothing", "she wrote this" */
const SAYS_WHAT = new RegExp([
  `(?<![\\p{L}])(?<!\\bwhat\\s+(?:[\\p{L}]+\\s+)?)(?:it|this|that|this\\s+one|the\\s+(?:${NOTE_NOUN}|card|paper|page|writing|handwriting|words?|text|line))\\s+(?:only\\s+|just\\s+|simply\\s+|actually\\s+|really\\s+|still\\s+|even\\s+)?(?:says|said|reads|goes|spells(?:\\s+out)?)(?![\\p{L}])(?!\\s*(?:nothing|anything)(?![\\p{L}]))`,
  `(?<![\\p{L}])(?:she|he|they|somebody|someone|whoever)\\s+(?:wrote|writes|has\\s+written|had\\s+written|signed)\\s+(?!(?:this|it|that|these|those|them|something|anything)(?![\\p{L}]))[\\p{L}\\p{N}]`,
  `(?<![\\p{L}])(?:it|this)(?:['’]s|\\s+is)\\s+(?:just\\s+|only\\s+)?(?:addressed\\s+to|signed\\s+[\\p{L}]|(?:my|your|our|her|his|their)\\s+name)`,
  `(?<![\\p{L}])(?:dear\\s+[\\p{L}]|to\\s+whoever\\s+finds)`,
  // (the repair of round 11: read with its subject dropped — "Says she was never alone in this room" — or told as what it asks —
  //  "She wants us to stop checking the corner", "He's warning us")
  `^[\\s"“‘'—–-]*says\\s+(?!who(?![\\p{L}]))[\\p{L}\\p{N}"“‘']`,
  `(?<![\\p{L}])(?:she|he|they|it|whoever)\\s+(?:wants|wanted)\\s+(?:us|me|you|him|her|them)\\s+to(?![\\p{L}])`,
  `(?<![\\p{L}])(?:she|he|they|it|whoever)(?:['’]s|\\s+is|\\s+was|\\s+were|['’]re|\\s+are)\\s+(?:telling|warning|asking|begging)\\s+(?:us|me|you)(?![\\p{L}])`,
].join("|"), "iu");
/** …or quotes its words: "…'She let me go.'" */
const QUOTES_IT = /(?:^|[\s:,(—–-])["“‘'](?=[\p{L}\p{N}])[^"“”‘’]{3,}?["”’'](?=$|[\s.,!?;:—–)])/u;
/** Does this LINE say what a note says? */
export const saysWhatItSays = (line: unknown): boolean => { const l = lineOfCaption(line); return !!l && (SAYS_WHAT.test(l) || QUOTES_IT.test(l)); };
/** …and a film that takes it AWAY unread — pocketed, hidden, burned, torn up, slid up a sleeve, "the letter is gone" — means it never
 *  to be read: that is its story (round 6c's good twist, "the letter slid up her sleeve"), and NOTE never asks it */
const NOTE_TAKEN = new RegExp(`(?<![\\p{L}])(?:(?:pockets?|pocketing|pocketed|hides?|hiding|hid|burns?|burning|burned|burnt|shreds?|shredding|shredded|snatch(?:es|ing|ed)?|steals?|stealing|stole|swipes?|swiping|swiped|crumples?|crumpling|crumpled|(?:tears?|tearing|tore|rips?|ripping|ripped)\\s+up)\\s+(?:up\\s+)?(?:the|that|her|his|their|a)\\s+(?:[\\p{L}'’-]+\\s+){0,2}?(?:${NOTE_NOUN})|(?:slides?|sliding|slid|slips?|slipping|slipped|tucks?|tucking|tucked|stuffs?|stuffing|stuffed)\\s+(?:the|that|her|his|their|a)\\s+(?:[\\p{L}'’-]+\\s+){0,2}?(?:${NOTE_NOUN})\\s+(?:up|into|in|under|inside)\\s+(?:her|his|their|a|the)\\s+(?:sleeve|pocket|coat|jacket|bag|purse|drawer|boot)|(?:the|that|her|his|their)\\s+(?:[\\p{L}'’-]+\\s+){0,2}?(?:${NOTE_NOUN})\\s+(?:is|was|['’]s)\\s+(?:gone|missing|nowhere))(?![\\p{L}])`, "iu");
/** (the repair of round 11) …said with "it" — "folds it and pockets it", "slips it inside his jacket", "holds it to the lamp's flame
 *  until it burns": read only in a VISUAL that names the note itself */
const NOTE_TAKEN_IT = /(?<![\p{L}])(?:(?:pockets?|pocketing|pocketed|hides?|hiding|hid|burns?|burning|burned|burnt|shreds?|shredding|shredded|crumples?|crumpling|crumpled|(?:tears?|tearing|tore|rips?|ripping|ripped)\s+up)\s+it|(?:slides?|sliding|slid|slips?|slipping|slipped|tucks?|tucking|tucked|stuffs?|stuffing|stuffed|puts?|putting)\s+it\s+(?:away|(?:up|into|in|under|inside)\s+(?:her|his|their|a|the)\s+(?:sleeve|pocket|coat|jacket|bag|purse|drawer|boot))|(?:holds?|holding|held|puts?|putting|touches?|touching|touched)\s+it\s+to\s+(?:the|a|her|his|their)\s+(?:[\p{L}'’]+\s+){0,2}?(?:flame|fire|candle|lighter|match)|sets?\s+it\s+(?:alight|on\s+fire|ablaze)|until\s+it\s+burns)(?![\p{L}])/iu;
/** NOTE — what heldFaults holds with `every` (noteReadOn): a note, a letter, an envelope, a postcard or a message the film FINDS (an
 *  insert of it, or a VISUAL that has it as a thing and hands that find it — never in the last shot, which is the ending's) is READ
 *  from that shot on — a line says what it says (saysWhatItSays), or an insert of it reads what the film can show (readsOf). Never:
 *  the first spoken shot after the one that shows it close (else after the find; else the find's own line) BY SOMEBODY WHO HAS IT
 *  (the round-11 repair: named with it, or its finder) is asked to say it — never a horror film's last shot (`plain` false: its
 *  ending has no line), never a shot CALLED or ARRIVE asks. [] when it is read, when the film takes it away unread (NOTE_TAKEN,
 *  NOTE_TAKEN_IT), or there is no such shot. */
export function noteFaults(s: ReadonlyArray<HeldScene | null | undefined>, o: { people?: ReadonlyArray<string | null | undefined>; plain?: boolean; env?: Record<string, string | undefined> } = {}): HeldFault[] {
  const n = s.length;
  if (!noteReadOn(o.env) || n < 2) return [];
  const isInsert = (i: number): boolean => insertShot(s[i]) && !!one(s[i]?.thing);
  // (the repair of round 11: an insert's note is one that says something — noteSaying; a VISUAL's, one its hands FIND — the verb
  //  governs the note, never anywhere in the shot)
  const noteInsert = (i: number): string => (isInsert(i) ? noteSaying(s[i]?.thing) || (["note", "letter", "postcard", "message"].includes(thingHead(s[i]?.thing)) ? thingHead(s[i]?.thing) : "") : "");
  const noteFound = (i: number): string => (isInsert(i) ? "" : noteSaying(s[i]?.visual, { found: true }));
  let at = -1, noun = "";
  for (let i = 0; i < n - 1 && at < 0; i++) { const w = noteInsert(i) || noteFound(i); if (w) { at = i; noun = w; } }
  if (at < 0) return [];
  const spoken = (i: number): boolean => !!lineOfCaption(s[i]?.caption);
  // (READ, BUT LATE — noteSoonOn: the first line that says what it says is kept here and judged below; off: any such line is "read")
  let saidAt = -1;
  for (let i = at; i < n; i++) {
    if (noteInsert(i) && readsOf(s[i]?.reads)) return [];
    // (THE OVERFIT AUDIT, 2026-12-06 — §3.3, the owner: "millions of films … all realms of generations and requests": "read within
    //  two lines" came from one horror film whose late reading confused; a mystery's anonymous letter read at the twist, a love
    //  letter read at the climax, is exactly what it destroyed. A film that is not horror (`plain`): read at any point is read.)
    if (spoken(i) && saysWhatItSays(s[i]?.caption)) { if (!noteSoonOn(o.env) || o.plain) return []; saidAt = i; break; }
    // (taken away unread: the film means it so — NOTE_TAKEN; …and said with "it", in a VISUAL that names the note — the find's own
    //  shot too: "Omar reads the letter, folds it and pockets it")
    if (i > at && (NOTE_TAKEN.test(one(s[i]?.visual)) || NOTE_TAKEN.test(lineOfCaption(s[i]?.caption)))) return [];
    if (NOTE_TAKEN_IT.test(one(s[i]?.visual)) && noteNamed(s[i]?.visual)) return [];
  }
  const close = (() => { for (let i = at; i < n; i++) if (noteInsert(i)) return i; return -1; })();
  // (the repair of round 11: the line asked is one whose speaker HAS the note — named in the find's VISUAL, its solo or its line, or
  //  the close-up's solo; from then on anybody a VISUAL that has the note names: handed it, reading it over a shoulder — never
  //  somebody who has only just come in; and never a shot CALLED or ARRIVE is asking too: one shot, one rewrite)
  const people = peopleOf(s, o.people);
  const has = new Set<string>();
  const hold = (who: unknown): void => { const k = nameKey(who); if (k) has.add(k); };
  const holders = (i: number): void => { for (const p of people) if (namedIn(p, one(s[i]?.visual))) hold(p); };
  holders(at); hold(s[at]?.solo); hold(speakerOf(s[at]));
  if (close >= 0) hold(s[close]?.solo);
  // (a note first seen in an INSERT — no hands, no names — is the one the shot before it is looking at)
  if (isInsert(at) && at > 0) { holders(at - 1); hold(s[at - 1]?.solo); hold(speakerOf(s[at - 1])); }
  const busy = new Set<number>([...calledFaults(s, { people: o.people, plain: o.plain, env: o.env }).flatMap((f) => f.shots), ...arrivesTwice(s, people, placesOf(s)).map((a) => a.again)]);
  const may = (i: number): boolean => i >= 0 && i < n && spoken(i) && !isInsert(i) && !(o.plain === false && i === n - 1) && !busy.has(i);
  const from = close >= 0 ? close : at;
  let j = -1;
  for (let i = at + 1; i < n && j < 0; i++) {
    if (noteNamed(s[i]?.visual)) holders(i);
    if (i > from && may(i) && has.has(nameKey(speakerOf(s[i])))) j = i;
  }
  if (j < 0 && close < 0 && may(at)) j = at;
  if (j < 0) return [];
  const who = speakerOf(s[j]);
  if (saidAt >= 0) {
    // READ, BUT LATE (the eleventh film, 2026-12-04 — "The Woman Who Wouldn't Blink": the note shown close in shot 9, then "Maybe she
    // only wandered off…" and "There's nothing in that corner…" said over it, and only shot 12 — "The note said we only stopped
    // looking, so why does the light not want to stay on" — told what it says, in a line nobody could follow). It is read IN TIME when
    // the line that says it is the find's own, or one of the first NOTE_SOON spoken shots after it is shown; else the first line of
    // somebody who has it is asked to read it out — never a call for the one who is away (that line has its own work).
    const after: number[] = [];
    for (let i = from + 1; i < n; i++) if (spoken(i) && !isInsert(i)) after.push(i);
    const nth = after.indexOf(saidAt);
    if (saidAt <= from || nth < NOTE_SOON || j >= saidAt || callsOut(lineOfCaption(s[j]?.caption), people)) return [];
    const late = `the ${noun} found in shot ${at + 1}${close >= 0 && close !== at ? ` (shown close in shot ${close + 1})` : ""} is read too late — only shot ${saidAt + 1}'s line says what it says, ${nth} spoken shots after it is shown`;
    return [{ rule: "NOTE", shots: [j, saidAt], why: late, ask: `· THE ${noun.toUpperCase()} IS READ TOO LATE — ${late}. What the film finds, the viewer must hear AT ONCE: REWRITE shot ${j + 1}'s line${who ? ` (${who}'s)` : ""} — the same speaker, about as long — so that it SAYS WHAT THE ${noun.toUpperCase()} SAYS, read out in a few plain words of the ${noun}'s own ("It says …"): one whole thought a viewer follows with nothing else told. Shot ${saidAt + 1}'s line then no longer reads it out — REWRITE it too, the same speaker, about as long, as what that moment is. What it says comes from the idea and the story so far and sets up what follows — nobody new, no new threat. Their VISUALS stay as they are, and so does every insert.` }];
  }
  const why = `the ${noun} found in shot ${at + 1}${close >= 0 && close !== at ? ` (shown close in shot ${close + 1})` : ""} is never read — no line says what it says${close >= 0 && one(s[close]?.reads) ? ", and its insert's words are never drawn legible" : ""}`;
  return [{ rule: "NOTE", shots: [j], why, ask: `· THE ${noun.toUpperCase()} IS NEVER READ — ${why}. What the film finds, the viewer must hear: REWRITE shot ${j + 1}'s line${who ? ` (${who}'s)` : ""} — the same speaker, about as long — so that it SAYS WHAT THE ${noun.toUpperCase()} SAYS, read out in a few plain words of the ${noun}'s own ("It says …"), the line's own moment kept around it. What it says comes from the idea and the story so far and sets up what follows — nobody new, no new threat. Its VISUAL stays as it is, and so does every insert.` }];
}

/** A NOTE THE SHOTS SO FAR FOUND AND NO LINE HAS YET READ OUT (round 14 — the eleventh film, "The Woman Who Wouldn't Blink",
 *  2026-12-05: its note was shown close in shot 9, the LAST shot of its second scene, and the third scene — a separate answer,
 *  handed "(no line — insert: a folded note, now unfolded in a hand)" and not a word that it was still unread — read it in its
 *  third line). For the scene of a long film that BEGINS with it open. noteFaults' own reading of the script — the first insert of
 *  a note, or a VISUAL whose hands find one; read by a line that says what it says, by an insert that reads, or taken away unread —
 *  over EVERY shot given (a scene's last shot is not the film's), and crediting the line of the shot right before a note first seen
 *  in an insert. `who`: the one who HAS it, taken as noteFaults takes it — the close-up's "solo", else the find's (a note first seen
 *  in an insert: the shot before it), else the ONE of the film's people the find's VISUAL names; "" when that is nobody, or more
 *  than one — never the find shot's speaker ("Omar pulls a folded note out of the drawer." / "MEI: What is that?" is Omar's) —
 *  and "" too once a later VISUAL that names the note names ANOTHER of them: it may have changed hands ("Mei takes the note").
 *  null: none found, read, taken away, or already NOTE_SOON spoken shots late (the held check's, then). ACTED_NOTE_TOLD=off: null. */
export type NoteOpen = { noun: string; at: number; close: number; who: string; waited: number };
export function noteUnread(s: ReadonlyArray<HeldScene | null | undefined>, o: { people?: ReadonlyArray<string | null | undefined>; env?: Record<string, string | undefined> } = {}): NoteOpen | null {
  const n = s.length;
  if (!noteToldOn(o.env) || !n) return null;
  const isInsert = (i: number): boolean => insertShot(s[i]) && !!one(s[i]?.thing);
  const noteInsert = (i: number): string => (isInsert(i) ? noteSaying(s[i]?.thing) || (["note", "letter", "postcard", "message"].includes(thingHead(s[i]?.thing)) ? thingHead(s[i]?.thing) : "") : "");
  const noteFound = (i: number): string => (isInsert(i) ? "" : noteSaying(s[i]?.visual, { found: true }));
  let at = -1, noun = "";
  for (let i = 0; i < n && at < 0; i++) { const w = noteInsert(i) || noteFound(i); if (w) { at = i; noun = w; } }
  if (at < 0) return null;
  const spoken = (i: number): boolean => !!lineOfCaption(s[i]?.caption);
  // (a note first seen in an insert: the line of the shot right before it may already have read it — said over the hands that
  //  open it)
  if (isInsert(at) && at > 0 && spoken(at - 1) && saysWhatItSays(s[at - 1]?.caption)) return null;
  for (let i = at; i < n; i++) {
    if (noteInsert(i) && readsOf(s[i]?.reads)) return null;
    if (spoken(i) && saysWhatItSays(s[i]?.caption)) return null;
    if (i > at && (NOTE_TAKEN.test(one(s[i]?.visual)) || NOTE_TAKEN.test(lineOfCaption(s[i]?.caption)))) return null;
    if (NOTE_TAKEN_IT.test(one(s[i]?.visual)) && noteNamed(s[i]?.visual)) return null;
  }
  const close = (() => { for (let i = at; i < n; i++) if (noteInsert(i)) return i; return -1; })();
  const from = close >= 0 ? close : at;
  let waited = 0;
  for (let i = from + 1; i < n; i++) if (spoken(i) && !isInsert(i)) waited++;
  if (waited >= NOTE_SOON) return null;
  // (who has it: a "solo" that is one of the film's own names, in the film's spelling — else the one name the find's words have)
  const people = peopleOf(s, o.people);
  const person = (v: unknown): string => people.find((p) => nameKey(p) === nameKey(v)) || "";
  const find = isInsert(at) ? at - 1 : at;
  const named = find >= 0 ? people.filter((p) => namedIn(p, one(s[find]?.visual))) : [];
  const had = (close >= 0 ? person(s[close]?.solo) : "") || person(s[at]?.solo) || (find >= 0 ? person(s[find]?.solo) : "") || (named.length === 1 ? named[0] : "");
  // (round 14's review — found by one and then TAKEN by the other: "Omar pulls a folded note out of the drawer." / "Mei takes the
  //  note from his hand and unfolds it under the lamp." named OMAR, who no longer has it. A later VISUAL that names the note and
  //  another of the film's people — taking it, handed it, come in beside it — and nobody is named: the sentence is told with no name)
  const passed = !!had && s.some((x, i) => i > at && !!noteNamed(x?.visual) && people.some((p) => nameKey(p) !== nameKey(had) && namedIn(p, one(x?.visual))));
  const who = passed ? "" : had;
  return { noun, at, close, who, waited };
}
/** (round 14's review) a READING of it in a scene's line of the plan — "reads the note", "reads him the letter", "reads the one line
 *  over her shoulder"; and, counted only in a line that names the note itself (m[1]), "reads it", "reads the single shaky line" */
const NOTE_READ_BY = new RegExp(`(?<![\\p{L}])(?:reads?|reading)\\s+(?:(?:[\\p{L}'’-]+\\s+)?(?:the|that|this|her|his|their|a|an|[\\p{L}]+['’]s)\\s+(?:[\\p{L}\\p{N}'’-]+\\s+){0,2}?(?:${NOTE_NOUN})|(?:[\\p{L}\\p{N}'’-]+\\s+){0,6}?over\\s+(?:her|his|their|[\\p{L}]+['’]s)\\s+shoulders?|(it|(?:the|that|this|her|his|their|a|an|[\\p{L}]+['’]s)\\s+(?:[\\p{L}\\p{N}'’-]+\\s+){0,2}?(?:card|paper|page|writing|handwriting|words?|text|lines?)))(?![\\p{L}\\p{N}'’-])`, "giu");
/** …and is it ANOTHER of the film's people who reads it there, not the one who has it? Two recorded plans of the nurse idea have
 *  the one who comes in read it — "Jamal reaches Valentina in room nine and reads the note over her shoulder, …" (round 6b's
 *  PILLOW), "JAMAL reads the note over VALENTINA's shoulder: it says the corner was never empty …" (round 6c's CORNER) — and that
 *  scene was told both "as its line of the plan says" and "This scene's FIRST line — VALENTINA's, who has it — SAYS WHAT THE NOTE
 *  SAYS". The reader: the name said straight before the verb ("VALENTINA reads", "asks VALENTINA to read"); else the first of the
 *  film's people the verb's own clause names — never as an owner ("VALENTINA's hands shake as JAMAL leans in and reads") — else the
 *  clause before's ("JAMAL comes in, reading"); and whoever reads "over VALENTINA's shoulder" is not VALENTINA. A reader these
 *  words do not name (a bare "she reads it") is nobody else: the sentence stands as it was. */
function noteReadByOther(what: unknown, holder: unknown, people: ReadonlyArray<string | null | undefined> | null | undefined): boolean {
  const w = one(what), h = nameKey(holder);
  if (!w || !h) return false;
  if (new RegExp(`(?<![\\p{L}])(?:reads?|reading)\\s+(?:[\\p{L}\\p{N}'’-]+\\s+){0,6}?over\\s+${escRe(h)}['’]s\\s+shoulders?(?![\\p{L}])`, "iu").test(w)) return true;
  const keys = [h, ...(people || []).map((p) => nameKey(p))].filter((k, i, a) => !!k && a.indexOf(k) === i);
  if (keys.length < 2) return false;
  // (which of them these words name first — never as an owner; and which is said last, straight before the verb)
  const first = (text: string): string => keys.map((k) => ({ k, at: new RegExp(`(?<![\\p{L}\\p{N}])${escRe(k)}(?![\\p{L}\\p{N}]|['’]s(?![\\p{L}]))`, "iu").exec(text)?.index ?? -1 })).filter((x) => x.at >= 0).sort((a, b) => a.at - b.at)[0]?.k || "";
  const straight = (lead: string): string => keys.map((k) => ({ k, at: new RegExp(`(?<![\\p{L}\\p{N}])${escRe(k)}\\s+(?:(?:to|then|now|also|[\\p{L}]+ly)\\s+){0,2}$`, "iu").exec(lead)?.index ?? -1 })).filter((x) => x.at >= 0).sort((a, b) => b.at - a.at)[0]?.k || "";
  const named = !!noteNamed(w);
  for (const m of w.matchAll(NOTE_READ_BY)) {
    if (m[1] && !named) continue;
    const lead = w.slice(0, m.index ?? 0).split(/[.!?;:](?=\s)/).pop() || "";
    let reader = straight(lead);
    for (const clause of lead.split(",").reverse()) { if (reader) break; reader = first(clause); }
    if (reader && reader !== h) return true;
  }
  return false;
}
/** …and what the scene that begins with it open is told — said LAST of its rules (withReview). `next`: the coming scene — its line
 *  of the plan (`what`), the film's people, and `many` when more than two were chosen (a scene then has two OF them). NOTHING is
 *  told when the plan takes the note away in the coming scene (NOTE_TAKEN, NOTE_TAKEN_IT — pocketed, hidden, burned: that is its
 *  story), nor when the coming scene is the OTHER one's alone scene ("JAMAL ALONE: …" while VALENTINA has it: every line there is
 *  JAMAL's). The one who has it is named only when known — and, with more than two people, only when the coming scene's line of
 *  the plan names them; and never when that line has ANOTHER of the film's people read it ("JAMAL reads the note over VALENTINA's
 *  shoulder" — noteReadByOther): else the sentence is told with no name. "" none. No quotation mark but its own example's. */
export function noteStillUnread(u: NoteOpen | null | undefined, next: { what?: unknown; people?: ReadonlyArray<string | null | undefined>; many?: boolean } = {}): string {
  if (!u) return "";
  const w = one(next.what);
  if (NOTE_TAKEN.test(w) || (NOTE_TAKEN_IT.test(w) && !!noteNamed(w))) return "";
  const alone = soloSceneOf(w, [...(next.people || []), u.who]);
  if (alone && nameKey(alone) !== nameKey(u.who)) return "";
  const who = u.who && (!next.many || namedIn(u.who, w)) && !noteReadByOther(w, u.who, next.people) ? noQuotes(u.who) : "";
  const N = u.noun.toUpperCase();
  const a = /^[aeiou]/i.test(u.noun) ? "an" : "a";
  return `THE ${N} IS STILL UNREAD — the scenes before this one found ${a} ${u.noun} (${u.close >= 0 ? `shown close in shot ${u.close + 1}` : `found in shot ${u.at + 1}`}) and no line has said what it says. This scene's FIRST line${who ? ` — ${who}'s, who has it —` : ""} SAYS WHAT THE ${N} SAYS: a few plain words of the ${u.noun}'s own, said as "It says …", inside a line of the usual length. Whatever else this scene opens on (somebody coming in) is in that shot's VISUAL; nothing else is said first, and no later line is the first to tell it. Its words are the plan's own, when the plan gives them in quotation marks; else they come from the idea and the story so far — nobody new, no new threat.`;
}

/* ---- W11 · A CALL NOBODY MADE ---- */

/** a line that says the one it is said TO called, shouted or texted the speaker. `now`: the words themselves say it just happened
 *  ("Why did you scream?", "I heard you call", "Was that you shouting?"); the others ("You called my name", "Got your text") only
 *  when the speaker has just come in — read with the shots around them (calledFaults). Never "you called it" (a guess come true),
 *  never "you called me a liar". */
const YOU_CALLED: ReadonlyArray<{ re: RegExp; now: boolean }> = [
  { re: /(?<![\p{L}])you\s+(?:just\s+)?(?:called|shouted|yelled|screamed|hollered|cried\s+out)\s+(?:out\s+)?(?:my\s+name|for\s+(?:me|help|us)|to\s+(?:me|us))(?![\p{L}])/iu, now: false },
  { re: /(?<![\p{L}])you\s+(?:just\s+)?(?:called|shouted|yelled|screamed|hollered|cried\s+out)(?:\s+(?:out|me|us))?\s*(?:[,.!?;:—–]|$)/iu, now: false },
  { re: /(?<![\p{L}])you\s+(?:just\s+)?(?:called|paged|texted|messaged|buzzed|rang)\s+(?:me|us)(?![\p{L}])(?!\s+(?:a|an|the|by|names?)(?![\p{L}]))/iu, now: false },
  { re: /(?<![\p{L}])(?:got|get|saw|read)\s+your\s+(?:text|message|page|call|voicemail)(?![\p{L}])|(?<![\p{L}])your\s+(?:text|message|page|call|shout|scream|voicemail)\s+(?:said|says|sounded)(?![\p{L}])/iu, now: false },
  // (…and the answer to a call said without the word: "I came as fast as I could" — the writer lab's live-after/nurse-13, shot 10,
  //  Jamal hurrying in to a Valentina who had called nobody)
  { re: /(?<![\p{L}])(?:i|we)\s+(?:came|got\s+here|ran|rushed|hurried)\s+as\s+(?:fast|quick|quickly|soon)\s+as\s+(?:i|we)\s+could(?![\p{L}])/iu, now: false },
  { re: /(?<![\p{L}])you\s+were\s+(?:calling|shouting|yelling|screaming)(?![\p{L}])/iu, now: true },
  { re: /(?<![\p{L}])(?:i|we)\s+(?:just\s+)?heard\s+you\s+(?:call|calling|shout|shouting|yell|yelling|scream|screaming|cry\s+out|crying\s+out|say\s+my\s+name|saying\s+my\s+name)(?![\p{L}])/iu, now: true },
  { re: /(?<![\p{L}])why\s+(?:did|were)\s+you\s+(?:call|calling|shout|shouting|yell|yelling|scream|screaming|text|texting|page|paging)(?![\p{L}])/iu, now: true },
  { re: /(?<![\p{L}])(?:was|is)\s+(?:that|it)\s+you\s+(?:calling|shouting|yelling|screaming)(?![\p{L}])/iu, now: true },
];
/** "you JUST called", "a second ago" — said as having just happened */
const JUST_NOW = /(?<![\p{L}])(?:just|just\s+now|a\s+(?:second|minute|moment)\s+ago)(?![\p{L}])/iu;
/** somebody comes in — ARRIVES, and the ways a writer says it that it does not: "reaches", "comes running", "hurries over" */
const CAME_IN = /(?<![\p{L}])(?:reaches|appears\s+(?:in|at)|comes\s+running|runs\s+up|hurries\s+(?:up|over|down)|rushes\s+(?:up|over))(?![\p{L}])/iu;
/** a PICTURE with a call in it — somebody calls out or for somebody, a cry, a shout, a scream, a voice, a phone that rings or buzzes */
const CALL_SEEN = /(?<![\p{L}])(?:(?:calls?|calling|called)\s+(?:out|for|to|after|down|up|across|back|his|her|their|[\p{L}]+['’]s\s+name)|cr(?:y|ies|ied|ying)\s+out|shouts?|shouting|shouted|yells?|yelling|yelled|screams?|screaming|screamed|shrieks?|shrieking|hollers?|hollering|a\s+(?:voice|cry|shout|scream|call)(?![\p{L}])|(?:call|cry|shout|scream|voice)\s+(?:from|of|in|down|across)(?![\p{L}])|(?:phone|pager|cellphone|mobile|radio|intercom)\s+(?:buzz|ring|vibrat|chim|light|beep|ping|crackl)\p{L}*|texts?\s+(?:arrives?|comes?\s+in|from)|call\s+(?:button|light|bell))/iu;
/** (the repair of round 11 — calls the review found the film SHOWED and CALL_SEEN missed) a number dialled, a text typed or sent, a
 *  phone that buzzes, rings or lights up a few words on, a phone pressed to an ear, an alarm that blares, a crash */
const CALL_SHOWN = /(?<![\p{L}])(?:dial(?:s|ed|led|ing|ling)?|(?:types?|typing|typed|sends?|sending|sent|fires?\s+off|firing\s+off|fired\s+off|thumbs?\s+out)\s+(?:a|the|her|his|their|one|another)\s+(?:[\p{L}-]+\s+)?(?:text|message|page)|(?:hits?|hitting|presses?|pressing|pressed|taps?|tapping|tapped)\s+send|(?:cell|cellphone|phone|mobile|pager)(?:\s+[\p{L}'’]+){0,3}?\s+(?:(?:buzz|ring|rang|vibrat|chim|beep|ping)\p{L}*|light(?:s|ed)?\s+up|lit\s+up|flash(?:es|ed|ing)?(?!light))|(?:presses?|pressing|pressed|holds?|holding|held|lifts?|lifting|lifted|raises?|raising|raised|jams?|jamming|jammed)\s+(?:the|a|her|his|their)\s+(?:phone|receiver|cell|mobile|radio|walkie)\s+to\s+(?:her|his|their)\s+ear|alarms?\s+(?:blares?|blaring|blared|sounds?|sounding|sounded|goes\s+off|going\s+off|went\s+off|shrieks?|shrieking|shrieked|wails?|wailing|wailed|rings?|ringing|rang|beeps?|beeping|beeped|screams?|screaming)|(?:a|the)\s+(?:loud\s+|sudden\s+|distant\s+)?(?:crash|bang|smash)(?![\p{L}])|crash(?:es|ed|ing)\s+(?:to|onto|into|down|over)|monitors?\s+(?:alarm|shriek|scream|wail|flatlin)\p{L}*)(?![\p{L}])/iu;
/** (…and somebody called, texted, phoned or paged BY NAME — "texts Mei", "phones her" — when it is the one who answers) */
const contactedIn = (who: string, text: string): boolean => {
  const k = nameKey(who);
  if (!k) return false;
  try { return new RegExp(`(?<![\\p{L}])(?:phones?|phoned|phoning|calls?|called|calling|dials?|dialed|dialled|dialing|dialling|texts?|texted|texting|messages?|messaged|messaging|pages?|paged|paging|rings?|rang|buzz(?:es|ed)?|radios?|radioed|wakes?|woke)\\s+(?:up\\s+)?(?:${k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}|him|her|them)(?![\\p{L}\\p{N}])`, "iu").test(text); } catch { return false; }
};
/** a LINE that calls — "come here", "in here", "help", "hello?", "where are you" — or says it will */
const CALL_SAID = /(?<![\p{L}])(?:come\s+(?:here|quick|quickly|look|in|back|see|now)|get\s+(?:in|over|out)\s+here|over\s+here|in\s+here|help|hello|anybody|anyone\s+there|are\s+you\s+there|where\s+are\s+you|can\s+you\s+come|i\s+need\s+you|hurry|(?:text|texting|message|messaging|page|paging|call|calling)\s+(?:you|him|her|them))(?![\p{L}])/iu;
/** CALLED — what heldFaults holds with `every` (callHeardOn): a line by somebody the film showed before, saying the one it is said to
 *  called, shouted or texted them (YOU_CALLED) — when its own words say it just happened, or its speaker has just come in (this shot's
 *  VISUAL or the one before has them arrive), or was away while the other was alone (the shot before is a stretch alone of another) —
 *  with no call anywhere before it: no line by somebody else that calls (CALL_SAID, or the speaker's own name), and no picture with a
 *  call in it, its own included (CALL_SEEN). Asked: that line, to speak only of what the film has shown — never a horror film's last
 *  shot (R3's: its ending has no line). [] when every such call was made. */
export function calledFaults(s: ReadonlyArray<HeldScene | null | undefined>, o: { people?: ReadonlyArray<string | null | undefined>; plain?: boolean; env?: Record<string, string | undefined> } = {}): HeldFault[] {
  const n = s.length;
  if (!callHeardOn(o.env) || n < 2) return [];
  const people = peopleOf(s, o.people);
  const out: HeldFault[] = [];
  for (let j = 1; j < n; j++) {
    if (o.plain === false && j === n - 1) continue;
    const line = lineOfCaption(s[j]?.caption);
    const who = speakerOf(s[j]);
    if (!line || !who) continue;
    const hit = YOU_CALLED.find((x) => x.re.test(line));
    if (!hit) continue;
    const said = (hit.re.exec(line) || [""])[0].replace(/[\s,.!?;:—–]+$/, "");
    const me = people.find((p) => nameKey(p) === nameKey(who)) || who;
    // (somebody the film showed before — a call before the film began is no call it owes)
    const before = Array.from({ length: j }, (_, k) => k).some((k) => namedIn(me, one(s[k]?.visual)) || nameKey(speakerOf(s[k])) === nameKey(me));
    if (!before) continue;
    const arrived = [j, j - 1].some((k) => (ARRIVES.test(one(s[k]?.visual)) || CAME_IN.test(one(s[k]?.visual))) && namedIn(me, one(s[k]?.visual)));
    const away = !!nameKey(s[j - 1]?.solo) && nameKey(s[j - 1]?.solo) !== nameKey(me);
    if (!hit.now && !arrived && !away && !JUST_NOW.test(line)) continue;
    // (the round-11 repair: …or a call the film SHOWED — dialled, texted, a phone that buzzes, an alarm — CALL_SHOWN, contactedIn)
    const shown = (k: number): boolean => { const v = one(s[k]?.visual); return CALL_SEEN.test(v) || CALL_SHOWN.test(v) || contactedIn(me, v); };
    const heard = shown(j) || Array.from({ length: j }, (_, k) => k).some((k) => {
      if (shown(k)) return true;
      const l = lineOfCaption(s[k]?.caption);
      return !!l && nameKey(speakerOf(s[k])) !== nameKey(me) && (CALL_SAID.test(l) || namedIn(me, l));
    });
    if (heard) continue;
    const why = `shot ${j + 1}'s line says "${noQuotes(said).slice(0, 60)}", and nobody did — no line before it calls ${me}, and no picture has a call, a voice or a phone in it`;
    out.push({ rule: "CALLED", shots: [j], why, ask: `· A CALL NOBODY MADE — ${why}. A line speaks only of what the film has shown: REWRITE shot ${j + 1}'s line — the same speaker, about as long — so that it never says anybody called, shouted, texted or sent for ${me}: ${me} came on their own, for what they saw or felt (the time, the silence, the open door), and the line says THAT, or what they see now. Its VISUAL stays as it is.` });
  }
  return out;
}

/* ---- CLOCK · THE PLACE'S CLOCK IS ITS INSERT'S CLOCK ---- */

/** WHAT A PLACE'S PICTURE IS TOLD OF ITS CLOCK (clockSameOn): the first clock this place OWNS — a clock is the place's where its first
 *  insert is set (`places`: each shot's place, `at`: this one) — a clock, never a watch on a wrist — in the insert's own words, as the
 *  insert is drawn (a clock that reads a time and is not already a display is drawn as a red-digit one: digitalRead), with its
 *  reading when every insert of it agrees; and, said FIRST, that it is the picture's ONLY clock. "" — no clock of this place's, or the
 *  switch off. Short: it is said in a place picture's first 560 characters (acted-picture.ts → placeMoment). */
/*  (THE OVERFIT AUDIT's review, 2026-12-06 — §3.5, the PLACE half. The owner: "we plan to have millions of films made with all realms
 *   of generations and requests". A world of its own (Fantasy) has its insert drawn as written — no red-LED clock — but its place
 *   picture was still told "a DIGITAL clock with large red LED digits above the hearth": an LED clock in the tavern, and no longer
 *   the insert's clock. `digital: false` — the place's clock is said in the insert's own words, as its insert is drawn
 *   (film-dialogue.server.ts → clockOf passes `digital: !tmpl.ownWorld`); unset: as before.) */
export function placeClockNote(scenes: ReadonlyArray<BeatScene | null | undefined>, o: { places: ReadonlyArray<string | null | undefined>; at: string; env?: Record<string, string | undefined>; digital?: boolean }): string {
  if (!clockSameOn(o.env) || !one(o.at)) return "";
  const here = one(o.at);
  const clocks = scenes.map((_, i) => i).filter((i) => beatOf(scenes[i]) === "insert" && clockThing(scenes[i]?.thing) && /\bclock\b/i.test(one(scenes[i]?.thing)));
  // (the round-11 repair: a clock belongs to the place of its FIRST insert — "the digital wall clock behind the nurses station"
  //  shown again inside the stretch in room nine is still the station's, and room nine's picture is never told it)
  const ownerOf = (i: number): string => { const key = thingKey(scenes[i]?.thing); return one(o.places[clocks.find((c) => thingKey(scenes[c]?.thing) === key) ?? i]); };
  const mine = clocks.filter((i) => ownerOf(i) === here);
  if (!mine.length) return "";
  const s = scenes[mine[0]]!;
  const dig = o.digital === false ? null : digitalRead(s.thing, s.reads);
  const thing = (dig ? dig.thing.split(" — ")[0] : noQuotes(one(s.thing))).replace(/[\s.,;:]+$/, "").slice(0, 120);
  // (…and its reading only when EVERY insert of it, and every clock insert set here, reads that same time — the picture is drawn
  //  once and every shot there is drawn from it: 2:25 and then 2:30 is no reading at all, its digits too small to read)
  const times = new Set(clocks.filter((i) => mine.includes(i) || one(o.places[i]) === here).map((i) => readsOf(scenes[i]?.reads)).filter(Boolean));
  const reads = times.size === 1 ? readsOf(s.reads) : "";
  const digital = !!dig || ALREADY_DIGITAL.test(one(s.thing));
  // (the forbidding words FIRST and short: a place picture's head cuts a long note at its last whole clause — the review: on a
  //  redraw "no other clock" was what was cut)
  return `ONE CLOCK IN THE PICTURE${digital ? ", never a round one with hands" : ""}: ${thing}${reads ? `, reading ${reads}` : digital && times.size > 1 ? ", its digits too small to read from here" : ""}.`;
}

/* ---- POSTER · A HORROR OR THRILLER POSTER DOES NOT BEAM ---- */

/** the genres whose poster is billed with the film's calm heads */
export const POSTER_CALM_GENRES: readonly string[] = ["horror", "thriller"];
/** Is this film's poster billed with its calm heads? (posterCalmOn, and a genre of POSTER_CALM_GENRES) */
export const posterCalmFor = (genre: unknown, env?: Record<string, string | undefined>): boolean => posterCalmOn(env) && POSTER_CALM_GENRES.includes(one(genre).toLowerCase());
/** THE CAST A POSTER BILLS — each one's face the film's CALM head where it has one (`calm`: their name as cast → that picture's
 *  address), else their own portrait, as before; names, order and everything else as they came. */
export function posterCalmCast<T extends { name?: string | null; faceUrl?: string | null }>(cast: ReadonlyArray<T> | null | undefined, calm: Readonly<Record<string, string>>): T[] {
  return (cast || []).map((c) => {
    const u = c && Object.prototype.hasOwnProperty.call(calm, one(c.name)) ? one(calm[one(c.name)]) : "";
    return u ? { ...c, faceUrl: u } : c;
  });
}

/* ═══════════════════ ROUND 12 — THE NINTH FILM ("The Corner Before Nine", live 0fc95fcf, 2026-12-02) ═══════════════════
 * Made through the app as a customer; the best film yet, and four faults a viewer feels (scratchpad ninth-film/diag/PLAN.md):
 *   1 · THE SIGHTING — the patient STOOD facing the lens through the door ("She hasn't moved an inch…"), and the two looked at
 *       each other, a door built between their heads: ACTED_SIGHT_POSE, ACTED_SIGHT_EYES (acted-staging.ts → sightPose,
 *       sightEyes, sightingBehindPicture; sightAsk below).
 *   2 · THE GRIN AND THE GASP — alone in room nine she gasped open-mouthed and grinned "What is this?" to the lens:
 *       ACTED_SOLO_INWARD (soloInward, heldClip `inward`, arrivalOut) and ACTED_SOLO_FACES (soloRunPicture `faces`).
 *   3 · THE POSTURE JUMP — the stretch stood her up; the room's picture of the two sat her in a chair, and the arrival cut to
 *       it: ACTED_RUN_POSTURE (runStands, RUN_STANDS). (ACTED_ARRIVAL_CARRY — seeding the arrival from the stretch's last frame
 *       — is NOT built: the plan marks it unproven, for a later round.)
 *   4 · THE OPENING HOLD — 12 s of two people staring, nothing done, nothing heard, afraid before anything happened:
 *       ACTED_OPEN_HOLD (fitBeats — OPEN_HOLD_MOST; openHoldNotes) and ACTED_OPEN_CALM (its clip's calm face and one thing done).
 * Every switch =off: every word, picture and length as before (tests/horror-golden.json unchanged with them off). */

/** THE SWITCHES. ACTED_SIGHT_POSE=off — the sighting's figure as before (no pose, its whole portrait); ACTED_SIGHT_EYES: "on" (the
 *  default), "behind" (a wordless sighting from behind the two), "off" (SIGHT_TURN, as before). */
export const sightPoseOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_SIGHT_POSE);
export const sightEyesMode = (env?: Record<string, string | undefined>): "on" | "behind" | "off" => {
  const v = one(envOf(env).ACTED_SIGHT_EYES).toLowerCase();
  return v === "off" ? "off" : v === "behind" ? "behind" : "on";
};
/** THE REPAIR'S SWITCH — CAN SHE BE SEEN (acted-picture.ts → sightSeenAsk): a sighting drawn with its own pose is read once, drawn
 *  once more on a NO, and not used on a second NO (its clip never told of the one it would have shown). Only with ACTED_SIGHT_POSE
 *  (no pose, nothing to read). ACTED_SIGHT_SEEN=off: no read — the picture as it came. */
export const sightSeenOn = (env?: Record<string, string | undefined>): boolean => sightPoseOn(env) && !switchOff(envOf(env).ACTED_SIGHT_SEEN);
/** ROUND 14'S SWITCH — THE DOOR STRAIGHT AHEAD OF THE TWO (the eleventh film, "The Woman Who Wouldn't Blink", 2026-12-05 — its shot 3:
 *  the door was read MIDDLE, the still was told "both turn their heads to look back at it" AND "the same faces", and both heads came
 *  back twisted round to the lens; its line was played to us). A sighting through a door read MIDDLE is drawn with the two TURNED to
 *  it, seen from behind and a little to the side — the SPEAKER in profile — is read once for that, and its clip says what the kept
 *  still shows (acted-staging.ts → sightEyes `ahead`, sightAheadFor; acted-picture.ts → sightAheadAsk). Only with ACTED_SIGHT_EYES
 *  "on" and ACTED_SIGHT_GAZE on. ACTED_SIGHT_AHEAD=off: round 12's middle sentence, no read, the clip's "behind them" — as before. */
export const sightAheadOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_SIGHT_AHEAD);
/** Its picture's HEAD AND SHOULDERS — the top 30% of a full-length portrait (an ffmpeg crop, no model): a bust cannot be pasted
 *  in standing. Only of a portrait this film DREW of its figure (head to feet), never a cast photo or a creature. */
export const FIGURE_BUST_CROP = "crop=iw:ih*0.3:0:0";
/** WHAT A SIGHTING IS ASKED WITH (the engine and the probes the same way): the options sightingPicture is given (`opts` — spread
 *  beside keepPlace), its pose, whether its second picture is the bust (`bust`: a lying or seated pose, a figure's drawn portrait),
 *  and whether it is drawn from behind the two (`behind`: ACTED_SIGHT_EYES=behind on a WORDLESS sighting only — a spoken one keeps
 *  "on": its speaker's mouth must be seen). Both switches off: {} — the ask as before. */
/*  (ROUND 14 — `ahead`, ACTED_SIGHT_AHEAD: the door read MIDDLE, with the eyes "on" and the gaze on. `speaker` is the shot's ONE
 *   speaker as the still names the two — the one drawn in PROFILE; a wordless shot has none (the backs of both heads). A SPOKEN shot
 *   with no speaker named — two speak in it, or its speaker is not one of the two — is never an ahead one: a mouth that speaks must
 *   be seen, so it keeps round 12's words. `aheadWith`: her / his for each of the two by name (`pr`; unset: neither is said), and
 *   whether the speaker's own calm head rides along as one more picture (`face`).) */
export function sightAsk(o: { words: unknown; who: unknown; entry?: unknown; spoken?: boolean; refKind?: "creature" | "figure" | "scene" | null; /** the figure's portrait was DRAWN by this film AND cut to the figure (the figure-box read worked — film-dialogue.server.ts → Threat `cut`): only then is its top the head and shoulders */ drawnPortrait?: boolean; doorSide?: "left" | "right" | "middle" | "" | null; /** ROUND 14 — ACTED_SIGHT_AHEAD: the shot's ONE speaker, as the still names the two ("" or unset: nobody named) */ speaker?: unknown; /** …her / his by name, and whether the speaker's calm head rides along (acted-staging.ts → sightEyes `ahead`) */ aheadWith?: { pr?: Readonly<Record<string, "her" | "his" | "their">> | null; face?: boolean } | null; env?: Record<string, string | undefined> }): { opts: { pose?: SightPose; eyes?: "on"; doorSide?: "left" | "right" | "middle" | ""; /** ROUND 13 — ACTED_SIGHT_GAZE: the eyes said as what they land on (acted-staging.ts → sightEyes `gaze`) */ gaze?: true; /** ROUND 14 — ACTED_SIGHT_AHEAD: the door straight ahead of the two — both turned to it, the speaker in profile (acted-staging.ts → sightEyes `ahead`) */ ahead?: { speaker: string; pr?: Readonly<Record<string, "her" | "his" | "their">>; face?: true } }; pose: SightPose | null; bust: boolean; behind: boolean; eyes: "on" | "behind" | "off" } {
  const pose = sightPoseOn(o.env) ? sightPose(one(o.words), one(o.who), one(o.entry)) : null;
  const mode = sightEyesMode(o.env);
  const behind = mode === "behind" && !o.spoken;
  const eyes = mode === "off" ? "off" : behind ? "behind" : "on";
  const side = o.doorSide === "left" || o.doorSide === "right" || o.doorSide === "middle" ? o.doorSide : "";
  // (ROUND 14 — the door straight AHEAD: only with the eyes "on", the gaze on and the door read MIDDLE; a spoken shot only when its
  //  one speaker is named — the eleventh film's shot 3, VALENTINA. ACTED_SIGHT_AHEAD=off: no `ahead`, every option as before)
  const speaker = o.spoken ? one(o.speaker) : "";
  const ahead = eyes === "on" && side === "middle" && sightGazeOn(o.env) && sightAheadOn(o.env) && (!o.spoken || !!speaker)
    ? { speaker, ...(o.aheadWith?.pr ? { pr: o.aheadWith.pr } : {}), ...(o.aheadWith?.face && speaker ? { face: true as const } : {}) }
    : null;
  const opts: { pose?: SightPose; eyes?: "on"; doorSide?: "left" | "right" | "middle" | ""; gaze?: true; ahead?: { speaker: string; pr?: Readonly<Record<string, "her" | "his" | "their">>; face?: true } } = {
    ...(pose ? { pose } : {}),
    ...(eyes === "on" ? { eyes: "on" as const, ...(side ? { doorSide: side } : {}), ...(sightGazeOn(o.env) ? { gaze: true as const } : {}) } : {}),
    ...(ahead ? { ahead } : {}),
  };
  return { opts, pose, bust: !!pose && o.refKind === "figure" && !!o.drawnPortrait, behind, eyes };
}

/* ---- 2 · ALONE, SHE ACTS INWARD ---- */

/** THE SWITCHES. ACTED_SOLO_INWARD=off — a line said alone is told its face as before (NO_GRIN, heldClip's fear clause, the shot's
 *  whole words); ACTED_SOLO_FACES=off — the stretch's picture as before. */
export const soloInwardOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_SOLO_INWARD);
export const soloFacesOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_SOLO_FACES);
/** IS THIS LINE CALLED TO SOMEBODY — round 11's CALL_SAID ("come in here", "hello", "hurry"), or a name said first, as somebody
 *  is called ("Jamal, you need to come in here", "Etta? It's just me"): `names` — who may be called (the absent one, the figure). */
export function callsOut(line: unknown, names?: ReadonlyArray<unknown> | null): boolean {
  const l = one(line);
  if (!l) return false;
  if (CALL_SAID.test(l) || SOLO_CALLED.test(l)) return true;
  const head = /^[\s"“'‘]*([\p{L}'’-]+)\s*[,?!—–]/u.exec(l);
  if (!head) return false;
  const h = head[1].toLowerCase();
  return (names || []).some((n) => { const w = one(n); return !!w && [w.split(/\s+/)[0], ...spokenForms(w.split(/\s+/)[0])].some((f) => f.toLowerCase() === h); });
}
/** (…and — the repair — what is said OUT to somebody unseen or to the thing itself: "Somebody, open this door", "Who's there?", "Get
 *  away from me", "Stay back", "Leave me alone", "Let me out") */
const SOLO_CALLED = /(?<![\p{L}])(?:(?:somebody|someone)\s*[,!?]|(?:who['’]?s\s+there|who\s+is\s+there|get\s+away|stay\s+(?:back|away)|leave\s+me|let\s+me\s+(?:out|go|in))(?![\p{L}]))/iu;
/** (…and a line said LOUD — its tone, or a "!" — is never told "quiet": the repair, "Get away from me! GET AWAY!" was told to be
 *  said to nobody beside "Deliver it terrified, shouting") */
const SOLO_LOUD = /\b(?:shout\w*|scream\w*|yell\w*|frantic\w*|hysteric\w*|panick?\w*|bellow\w*|roar\w*|cries\s+out|crying\s+out|loud\w*)\b/i;
/** (a line said into a phone, a radio or an intercom is said TO somebody) */
const ON_A_LINE = /\b(?:phone|cellphone|radio|walkie(?:-talkie)?|intercom|receiver|headset|pager)\b/i;
/** WHAT THE ONE ALONE LOOKS AT in these words — "staring at bed nine's sheets thrown back and empty" → "bed nine's sheets thrown
 *  back and empty"; "" none. */
const INWARD_LOOK = /\b(?:star(?:e|es|ing)|look(?:s|ing)?|gaz(?:e|es|ing)|peer(?:s|ing)?|glanc(?:e|es|ing))(?:\s+(?:down|up|over|back|again|blankly|hard|fixedly|fixed|still))?\s+(?:at|into|toward|towards|over)\s+([^,.;:!?]{3,90})/iu;
export function inwardLook(words: unknown): string {
  const w = one(words);
  const m = INWARD_LOOK.exec(w);
  if (!m) return "";
  const np = m[1].split(/\s+(?=(?:as|while|when|before|until|then|so|but)\s)/i)[0].split(/\s+/).slice(0, 8).join(" ").replace(/^(?:a|an)\s+/i, "the ").replace(/[\s'’]+$/, "");
  return inwardThing(noQuotes(np).trim(), w.slice(m.index));
}
/** (THE REPAIR — the review of round 12: "staring at the flat, cold blanket" gave "the eyes on the flat", and "finds the bed flat and
 *  empty" "the eyes on the bed flat". A phrase of two words at most that ends on such a word is no place for the eyes: the room's
 *  own thing those words go on to name ("the blanket", "the bed"), else the phrase as it was.) */
const INWARD_ADJ = /\b(?:flat|cold|empty|bare|dark|still|open|neat|smooth|rumpled|unmade|stripped|tidy|white|pale|grey|gray|damp|wet|crumpled|cool|warm|quiet|untouched|undisturbed|made|thrown)$/i;
const INWARD_THING = /\b(bed|cot|crib|blanket|sheets?|pillow|mattress|window|door|desk|table|mirror|wardrobe|closet|cabinet|sink|fireplace|crate|cradle|coffin|chair|note|letter|envelope|photograph|photo|floor|corner|wall)\b/i;
function inwardThing(np: string, rest: string): string {
  const bare = np.replace(/^the\s+/i, "");
  if (!bare || bare.split(/\s+/).length > 2 || !INWARD_ADJ.test(bare)) return np;
  const t = INWARD_THING.exec(rest);
  return t ? `the ${t[1].toLowerCase()}` : np;
}
/** …what the stretch's PICTURE is told they stand beside: the room's own thing ("the bed"), else those words. (The repair: a
 *  bed's own blanket, sheet, pillow or mattress is the bed.) */
export function inwardFixture(words: unknown): string {
  const look = inwardLook(words);
  if (!look) return "";
  const f = /\b(bed|cot|crib|window|door|desk|table|mirror|wardrobe|closet|cabinet|sink|fireplace|crate|cradle|coffin)\b/i.exec(look);
  if (!f && /\b(?:blankets?|sheets?|pillows?|mattress)\b/i.test(look)) return "the bed";
  // (THE OVERFIT AUDIT, 2026-12-06 — §4.5, the owner: "millions of films made with all realms of generations and requests": "stares
  //  at her phone" drew her STANDING "at the side of her phone". A thing held in a hand is nothing to stand beside: no fixture.)
  if (!f && INWARD_IN_HAND.test(look)) return "";
  return f ? `the ${f[1].toLowerCase()}` : look.slice(0, 60);
}
/** (what is held in a hand, never stood beside — inwardFixture) */
const INWARD_IN_HAND = /\b(?:phones?|cellphones?|screens?|notes?|letters?|envelopes?|photos?|photographs?|pictures?|cards?|keys?|watch(?:es)?|wristwatch(?:es)?|maps?|books?|pages?|tablets?|laptops?|cups?|mugs?|glass(?:es)?|rings?|necklaces?|lockets?|hands?|fingers?|palms?|wrists?)\b/i;
/** (what a hand takes up in these words — "lifts the pillow") */
const INWARD_TAKES = new RegExp(`\\b(?:lifts?|lifting|pulls?|pulling|takes?|taking|touches|touching|smooths?|smoothing|turns?\\s+over|turning\\s+over)\\s+${SOLO_NP}`, "giu");
/** (…and what is found with no article — "finds bed nine empty") */
const INWARD_FINDS = /\b(?:finds?|found|discovers?|sees?)\s+([^,.;:!?]{3,60})/iu;
/* ---- ROUND 14 · S3 · ALONE, THE EYES GO WHERE THE FEET GO (ACTED_SOLO_STEPS) ----
 * The eleventh film, "The Woman Who Wouldn't Blink", 2026-12-05 — shot 6: VALENTINA alone, "Valentina pushes the door wider and
 * steps up to the bed in bed nine, its sheets thrown back and empty." Its clip was told "the head turned toward something in the
 * room, the eyes on it" — and she strolled toward the camera, palm out, smiling. inwardEyes read a look, a find, a thing held
 * or taken up, never a MOVE to a thing: where nothing else is found, the thing somebody steps up to, walks (over) to, crosses
 * to, stops at / before / beside, stands over / before, kneels by or bends over is where the eyes are — "the bed". Never a
 * way through (a door, a doorway, a hall, a corridor: they are walked THROUGH or INTO, and a move toward one is the way out —
 * soloLeaves), never a person. ACTED_SOLO_STEPS=off: "" for such words, as before. */
export const soloStepsOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_SOLO_STEPS);
/** (a move TO a thing, the thing named with its article: "steps up to the bed", "stops before the bed", "kneels by the crib") */
const STEPS_TO = new RegExp(`\\b(?:(?:steps?|stepping)\\s+(?:up\\s+|over\\s+|closer\\s+)?to|(?:walks?|walking)\\s+(?:over\\s+|up\\s+)?to|(?:crosses|crossing)\\s+(?:over\\s+)?to|(?:stops?|stopping)\\s+(?:short\\s+)?(?:at|before|beside|in\\s+front\\s+of)|(?:stands?|standing)\\s+(?:over|before|in\\s+front\\s+of)|(?:kneels?|kneeling)\\s+(?:down\\s+)?(?:by|beside|before)|(?:bends?|bending)\\s+(?:down\\s+)?over)\\s+${SOLO_NP}`, "giu");
/** (never where the eyes go for a step: a way through or out, the place itself, or a person) */
const STEPS_NOT_TO = /^(?:doors?|doorways?|halls?|hallways?|corridors?|exits?|thresholds?|stairs?|stairwells?|staircases?|rooms?|wards?|man|woman|men|women|girl|boy|child|children|kid|baby|nurse|doctor|patient|stranger|figure|shape|person|people|mother|father|sister|brother|husband|wife|son|daughter|friend|guard|officer|visitor|others?)$/i;
/** (…nor a side, a direction or a sound — ROUND 14 · S4, below) */
const STEPS_NOT_MORE = /^(?:sides?|left|right|front|back|sounds?|noises?|voices?)$/i;
/** (ROUND 14 · THE REPAIR — a word that GOES ON from the thing a phrase names: where it is, whose it is, what it does — "a sound
 *  BEHIND her", "the noise OUTSIDE", "a voice CALLING") */
const STEPS_GOES_ON = /^(?:behind|of|outside|inside|beyond|near|nearby|nearest|above|below|beside|by|across|down|along|through|around|about|off|past|within|upstairs|downstairs|overhead|ahead|away|again|somewhere|there|here|that|which|who|she|he|they|it|her|him|them|itself|too|just|once|more|so|very|quite|then|now|still|almost|barely|[\p{L}'’-]{2,}ing|[\p{L}'’-]{3,}ly)$/iu;
/** (…the HEAD of a phrase, from its words after the article: the last of them, or the one before the first word that goes on from it) */
function stepsHead(after: ReadonlyArray<string>): string {
  const on = after.findIndex((x, k) => k > 0 && STEPS_GOES_ON.test(x));
  return after[on < 0 ? after.length - 1 : on - 1] || "";
}
/** THE THING SOMEBODY MOVES UP TO in these words — "Valentina pushes the door wider and steps up to the bed, its sheets thrown back
 *  and empty." → "the bed"; "" when they move to nothing, to a way through, or to a person. (The switch is its caller's.) */
/*  (ROUND 14 · S4 — the review of S3: a direction or a sound was taken for a thing — "steps to the side" → "the side", "stops at a
 *   sound behind her" → "the sound" — and a door with a qualifier slipped past, its last word not being "door": "stops at the door
 *   marked nine" → "the door marked nine". Never a side, a direction or a sound (STEPS_NOT_MORE), and EVERY word of the phrase
 *   after its article is asked, not only its last. All of it behind ACTED_SOLO_STEPS, as this whole reading is.) */
/*  (ROUND 14 · THE REPAIR — that rule threw away too much: with ANY word asked for a direction or a sound, a thing only NAMED by one
 *   was no thing — "walks over to the front desk", "crosses to the back wall", "stops beside the side table" gave nothing. A way
 *   through and a person still stop the phrase wherever they stand in it (STEPS_NOT_TO); a side, a direction or a sound
 *   (STEPS_NOT_MORE) only where it is what the phrase NAMES — its head: the last word ("the side", "the far side"), or the word
 *   that a where-word or a doing-word goes on from ("a sound BEHIND her", "the noise OUTSIDE", "a voice CALLING" — stepsHead).
 *   "the front desk" → "the front desk"; "the side" → ""; "a sound behind her" → ""; "the door marked nine" → "".) */
export function steppedTo(words: unknown): string {
  const w = one(words);
  for (const m of w.matchAll(STEPS_TO)) {
    if (STEPS_NOT_TO.test(m[2] || "")) continue;
    const after = noQuotes(m[1]).replace(/^(?:the|a|an|her|his|their)\s+/i, "").split(/\s+/).filter(Boolean);
    if (after.some((x) => STEPS_NOT_TO.test(x)) || STEPS_NOT_MORE.test(stepsHead(after))) continue;
    return inwardThing(noQuotes(m[1]).replace(/^(?:a|an|her|his|their)\s+/i, "the ").trim(), w.slice(m.index ?? 0));
  }
  return "";
}
/* (ROUND 14 · THE REPAIR — A THING TAKEN UP **OFF** SOMETHING, behind ACTED_SOLO_STEPS as this whole reading is. The eleventh film's
 *  shot 8, alone: "Valentina lifts the pillow off the empty bed in bed nine and a folded note slides into view beneath it." —
 *  INWARD_TAKES reads "lifts the pillow and…" but its thing must be followed by a word that ends a phrase, and "off" is none:
 *  the clip was told "the head turned toward something in the room", the very sentence shot 6 was cured of, and she walked off
 *  toward the camera to another bed, speaking before she had looked. Lifts, pulls or takes a thing OFF: that thing ("the
 *  pillow"), never a part of the body ("takes her hand off the rail"). "" — no such words.) */
const INWARD_TAKES_OFF = new RegExp(`\\b(?:lifts?|lifting|pulls?|pulling|takes?|taking)\\s+((?:the|a|an|her|his|their)\\s+(?:(?!(?:${SOLO_STOP})\\b)[\\p{L}'’-]+\\s+){0,2}?(?!(?:${SOLO_STOP})\\b)([\\p{L}'’-]+))(?=\\s+off\\b)`, "giu");
/** (never "taken off" something as a thing: a part of the body) */
const NOT_TAKEN_OFF = /^(?:hands?|arms?|fingers?|palms?|eyes?|gaze|foot|feet|head|weight|elbows?|wrists?)$/i;
export function takenOff(words: unknown): string {
  const w = one(words);
  for (const m of w.matchAll(INWARD_TAKES_OFF)) {
    if (NOT_TAKEN_OFF.test(m[2] || "")) continue;
    return inwardThing(noQuotes(m[1]).replace(/^(?:a|an|her|his|their)\s+/i, "the ").trim(), w.slice(m.index ?? 0));
  }
  return "";
}
/** (where the eyes are, and whether it is a thing they MOVE to — `stepped`: such a thing is looked at, never in the hands) */
function inwardEyesOf(words: unknown, steps: boolean): { eyes: string; stepped: boolean } {
  const look = inwardLook(words);
  if (look) return { eyes: look, stepped: false };
  const w = one(words);
  const m = [...w.matchAll(SOLO_FOUND)][0] || [...w.matchAll(SOLO_HELD)][0] || [...w.matchAll(INWARD_TAKES)][0];
  if (m) return { eyes: inwardThing(noQuotes(m[1]).replace(/^(?:a|an|her|his|their)\s+/i, "the ").trim(), w.slice(m.index ?? 0)), stepped: false };
  const f = INWARD_FINDS.exec(w);
  if (f) return { eyes: inwardThing(noQuotes(f[1].split(/\s+(?=(?:as|while|when|before|until|then|and)\s)/i)[0]).trim(), w.slice(f.index)), stepped: false };
  // (ROUND 14 · THE REPAIR — ACTED_SOLO_STEPS: …or a thing taken up OFF something — takenOff, above: it is in the hands, as any
  //  thing taken up is, so it is said before a thing only stepped up to)
  const off = steps ? takenOff(w) : "";
  if (off) return { eyes: off, stepped: false };
  // (ROUND 14 — ACTED_SOLO_STEPS: nothing looked at, found, held or taken up — the thing they step up to)
  const to = steps ? steppedTo(w) : "";
  return { eyes: to, stepped: !!to };
}
/** …and where the eyes are while the line is said: what they look at, else what they find, hold or take up, else "" */
/*  (ROUND 14 — …else, with ACTED_SOLO_STEPS on, the thing they step up to: steppedTo, above. `env`: the switches; unset, the process's.) */
export function inwardEyes(words: unknown, env?: Record<string, string | undefined>): string {
  return inwardEyesOf(words, soloStepsOn(env)).eyes;
}
/** ALONE, SHE ACTS INWARD (the ninth film, 2026-12-02 — shots 6 and 8: alone in room nine, finding the empty bed and the note,
 *  VALENTINA gasped open-mouthed at 31.2 s and grinned "What is this?" with an open palm to the lens at 42.4 s, though she was
 *  told "No smirk and no nervous laugh" and "never a gaping mouth, a gasp or a scream face". Kling O3 has no negative prompt: every
 *  bad face named is a word beside the line, and a woman alone saying a question aloud plays it OUTWARD, to somebody who is not
 *  there). A spoken shot with ONE person in it — a solo stretch or a one-person place — in a horror film or wherever the face may
 *  not smile, and never a line called to somebody (callsOut) or said into a phone: ONE positive sentence that names no bad face —
 *  said to nobody, low and inward, the eyes on what the words give her, the mouth level. "" — not this shot (or the switch off). */
/*  (THE REPAIR, 2026-12-02 — the two reviews of round 12: (1) it reached every genre — a drama's "furious" line and a comedy's
 *   "exasperated" one, alone, were told "low and inward": a HORROR film's only, as the ninth film's fault was; (2) a LOUD line —
 *   its tone shouting or screaming, or a "!" — and a line called out ("Who's there?", "Get away from me", "Somebody, open this
 *   door") keep the words before; (3) "low and inward … to nobody" pulls a plot line toward a whisper: said aloud, quiet but clear;
 *   (4) "the lips close between the words" and a mouth fixed "the whole shot" invite a staccato, masked delivery: between the
 *   SENTENCES, a blink, a swallow; (5) "what is in front of them", said of one woman: "something in the room".) */
export function soloInward(o: { name: unknown; words: unknown; line: unknown; callers?: ReadonlyArray<unknown> | null; horror?: boolean; smile?: boolean; /** the scene's own words have them smile (acted-staging.ts → smilesIn): the face is left to them */ smiles?: boolean; /** how the line is said (its tone): a loud one is left as before */ tone?: unknown; env?: Record<string, string | undefined> }): string {
  if (!soloInwardOn(o.env)) return "";
  const n = noQuotes(one(o.name));
  // (THE OVERFIT AUDIT, 2026-12-06 — §4.1. The owner: "There can be grins in horror movies homie". Alone in horror, a line the
  //  writer let SMILE (feelingOf `smile`) was still played inward, the mouth level — the smile tag ignored. It keeps its smile now.)
  if (!n || o.smiles || o.smile || !o.horror) return "";
  if (callsOut(o.line, o.callers) || ON_A_LINE.test(one(o.words))) return "";
  if (SOLO_LOUD.test(one(o.tone)) || /!/.test(one(o.line))) return "";
  // (ROUND 14 — ACTED_SOLO_STEPS: where nothing is looked at, found or taken up, the thing they step up to — inwardEyesOf; a
  //  thing stepped up to is LOOKED at, never in the hands: "the head turned toward the bed, the eyes on it". Off: as before.)
  const { eyes, stepped } = inwardEyesOf(o.words, soloStepsOn(o.env));
  // (ROUND 13 — ACTED_SOLO_HANDS: where the head and the hands ARE, in place of the gesture named — soloHands, below)
  // (…and eyes the words FIX on something — "clutching the note, eyes fixed on the dark corner" — are there, never on the thing in
  //  the hand: soloHands `look`)
  const fixedOn = soloHandsOn(o.env) ? eyesFixedOn(o.words) : "";
  if (soloHandsOn(o.env)) return `${n} is alone, thinking aloud — quiet but clear, every word heard — ${soloHands(o.words, fixedOn || eyes, !!fixedOn || stepped)}. The brows stay drawn together, the lips close between the sentences — a blink, a swallow — and the corners of the mouth stay level.${soloLeaves(o.words) ? ` ${n} stays in the frame to the end of the shot.` : ""}`;
  return `${n} is alone and says it aloud to nobody — quiet but clear, every word heard — the eyes on ${eyes || "something in the room"}, never to the camera, no hand held out to anybody. The brows stay drawn together, the lips close between the sentences — a blink, a swallow — and the corners of the mouth stay level.`;
}
/** THE STRETCH'S FIRST SHOT, ITS PICTURE ALREADY STANDING INSIDE (soloRunOwn `stands`): its words without the arrival — "steps into
 *  room nine and stops short, staring at…" was acted again mid-line as a startle (the 31.2 s gasp). "Valentina steps into room nine
 *  and stops short, staring at bed nine's sheets" → "Valentina, staring at bed nine's sheets"; "" when nothing but the arrival is
 *  left. Words with no arrival: as they are. */
/* (THE REPAIR — the review of round 12: the arrival's span ran on over what the hand holds — "walks into the room holding the
 *  flashlight high and sweeps it over the empty bed" left "Valentina sweeps it over the empty bed", nothing for "it" to mean — and
 *  "enters, her flashlight shaking, and sees…" left a dangling "and". The span stops before a "holding …" or "with …" clause, which
 *  is kept between commas; the first ", and" after a cut is said as a comma.) */
// (THE OVERFIT AUDIT, 2026-12-06 — §4.5, the owner: "millions of films made with all realms of generations and requests": "bursts
//  into laughter" was cut out as if it were an arrival — a comedy's laugh, a drama's tears. Going INTO a feeling, a song or a
//  fit of something is no coming in.)
const ARRIVAL_SAID = /\b(?:(?:steps?|stepping|walks?|walking|comes?|coming|hurries|hurrying|rushes|rushing|bursts?|bursting|edges?|edging|creeps?|creeping|slips?|slipping|pushes|pushing)\s+(?:back\s+|quickly\s+|slowly\s+|alone\s+)?(?:in|inside|into(?!\s+(?:(?:a|an)\s+)?(?:fits?\s+of\s+)?(?:laughter|laugh\w*|tears|giggl\w*|sobs?|sobbing|song|singing|smiles?|grins?|applause|action|flames|a\s+run|a\s+sprint)\b)|through)|enters?|entering|arrives?|arriving)\b[^,.;!?]*?(?=\s+and\s|\s+(?:holding|carrying|clutching|gripping|with)\s|\s*[,.;!?]|$)/giu;
export function arrivalOut(words: unknown): string {
  const w = one(words);
  if (!w) return "";
  const out = w
    .replace(ARRIVAL_SAID, "\u0000")
    // ("Valentina [walks into the room] holding the flashlight high and sweeps it…" → "Valentina, holding the flashlight high, sweeps it…")
    .replace(/\u0000\s+((?:holding|carrying|clutching|gripping|with)\s[^,.;!?]*?)\s+and\s+/gu, ", $1, ")
    // ("Valentina [enters], her flashlight shaking, and sees…" → "Valentina, her flashlight shaking, sees…")
    .replace(/\u0000(\s*,[^,.;!?]*),\s+and\s+/gu, "$1, ")
    // (what followed the arrival goes on from the name: "Valentina [steps into room nine] and finds…" → "Valentina finds…")
    .replace(/\u0000\s+and\s+/gu, " ")
    .replace(/\u0000/gu, " ")
    .replace(/\b(?:and\s+)?(?:stops?|stopping)\s+short\b/giu, " ")
    .replace(/\s+and\s*(?=[,.;!?]|$)/giu, "")
    .replace(/\s+([,.;!?])/g, "$1")
    .replace(/([,;])\s*([,;.!?])/g, "$2")
    .replace(/^\s*[,;]\s*/, "")
    .replace(/\s+/g, " ")
    .trim();
  if (out === w) return w;
  // (only a name left — "Valentina." — is no moment)
  return /^[\p{L}'’-]+[\s.,;!?]*$/u.test(out) ? "" : out;
}

/* ---- 3 · THE TWO'S PICTURE STANDS WHERE THE STRETCH STANDS ---- */

/** THE SWITCH: ACTED_RUN_POSTURE=off — the room's picture of the two is told its posture as before. */
export const runPostureOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_RUN_POSTURE);
/** DOES THE ROOM'S PICTURE OF THE TWO STAND? (the ninth film's cut at 49.60 s: the stretch stood VALENTINA up — soloRunOwn `stands`
 *  — and the room's picture of the two, drawn before it with "Whoever is lower sits on a real seat that belongs here", sat her in
 *  the chair; the arrival cuts straight to that picture.) True when the stretch's first shot has the one alone on their feet
 *  (soloRunOwn's own reading), no later shot of the stretch seats them, and the words the two's picture is drawn from seat nobody. */
export function runStands(o: { run: SoloRun | null | undefined; visuals: ReadonlyArray<unknown>; empty?: ReadonlyArray<boolean | null | undefined> | null; env?: Record<string, string | undefined> }): boolean {
  const run = o.run;
  if (!run || !runPostureOn(o.env) || !soloOwnOn(o.env)) return false;
  const first = one(o.visuals[run.from]);
  const seats = (w: string): boolean => SOLO_SEATED.test(w) || RUN_SEATS.test(w);
  if (!SOLO_ON_FEET.test(first) || seats(first)) return false;
  const later = o.visuals.slice(run.from + 1, run.to + 1).filter((_, k) => !o.empty?.[run.from + 1 + k]).map(one);
  return !later.some(seats) && !(run.master >= 0 && seats(one(o.visuals[run.master])));
}
/** (…and somebody who TAKES a seat — "sinks into the chair", "perches on the edge of the bed", "takes a seat") */
const RUN_SEATS = /\b(?:perch(?:es|ed|ing)?|slump(?:s|ed|ing)?|takes?\s+a\s+seat|took\s+a\s+seat|(?:sinks?|sinking|sank|drops?|dropping|dropped|settles?|settled|settling|collapses?|collapsed|collapsing|lowers?\s+(?:her|him|them)sel(?:f|ves)|lowering\s+(?:her|him|them)sel(?:f|ves))\s+(?:down\s+|back\s+)?(?:into|onto|on|in)\s+(?:a|the|her|his|their)\s+(?:[\p{L}'’-]+\s+){0,2}?(?:chair|seat|armchair|wheelchair|stool|bench|sofa|couch|bed|edge|floor))\b/iu;
/** …what that picture is told in place of the seated sentence (STANDS_SHORT only forbids the FLOOR: a hospital room has a chair). */
export const RUN_STANDS = "Both stand upright — nobody sits: any chair here stands empty.";

/* ---- ROUND 14 · S4 · THE STRETCH ALONE IS TOLD ITS CLOTHES (ACTED_SOLO_WEAR) ----
 * The eleventh film, "The Woman Who Wouldn't Blink", 2026-12-05 — shots 6 and 8: VALENTINA alone in room nine in her lilac
 * scrubs, the dark cardigan gone (the room's own picture, shot 10, has it on). The stretch's picture is an edit of the room's
 * picture of the two with the other one taken out; its ask said her clothes only as "in exactly the same clothes and hair",
 * and its three looks — one person, it is them, the same room — never asked about them. Its notes now carry the film's
 * wardrobe line for the one alone, in the sentence a cut-in gets (wearsExactly — reference image 1 is the room's picture
 * here too), and the picture is then looked at as a cut-in is (film-dialogue.server.ts → topHeld), drawn ONCE more on a NO;
 * the stretch is never lost over its clothes. ACTED_SOLO_WEAR=off: not said, not looked at — as before. */
export const soloWearOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_SOLO_WEAR);
/** What the stretch's picture is told its one person wears: the cut-in's own sentence — without its last one ("Reference image
 *  2 gives N's FACE only…") where no calm head rides along (`faceRef` false: there is no reference image 2 to speak of). */
export function soloWears(name: unknown, worn?: unknown, faceRef = true): string {
  const said = wearsExactly(one(name), one(worn));
  return faceRef ? said : said.replace(/\s+Reference image 2 gives .*$/, "");
}
/** …and what the shot's record says of the look at it (film-dialogue.server.ts → lookNote, `wear`). `again`: the picture drawn
 *  once more — undefined: none was asked for (the look said the top is the room's); null or "": it did not come, or was not
 *  this one, alone; else `secondKept`: whether that second picture is the one kept. The FIRST stays in every other case. */
/*  (ROUND 14 · THE REPAIR — `roomLost`: the second picture CAME, alone and as them, but in a room that is not the place's, and the
 *   stretch's own look did not keep it (film-dialogue.server.ts → drawSoloRun: the clothes' redraw never trades the room away).
 *   The record says that, never "did not come". Unset: every answer as before.) */
export function soloWearSaid(again: string | null | undefined, secondKept?: boolean, roomLost?: boolean): string {
  if (roomLost === true && again !== undefined && !secondKept) return "NO - drawn once more: not in the place's room, not taken - the first is kept";
  if (again === undefined) return "YES";
  if (!again) return "NO - the second picture did not come (or was not this one, alone): the first is kept";
  return secondKept ? "NO - drawn once more: YES" : "NO - drawn once more: NO - the first is kept";
}

/* ---- 4 · THE OPENING HOLD ---- */

/** THE SWITCHES. ACTED_OPEN_HOLD=off — the opening hold is padded to its most, as before (fitBeats), and its clip told as before;
 *  ACTED_OPEN_CALM=off — only its clip as before (its length still fitted). */
export const openHoldOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_OPEN_HOLD);
export const openCalmOn = (env?: Record<string, string | undefined>): boolean => openHoldOn(env) && !switchOff(envOf(env).ACTED_OPEN_CALM);
/** The most an OPENING hold runs (openingHold writes 7; R8's ask says 6 to 9): the ninth film's ran 12 s — fitBeats gave it the
 *  film's slack "the hold first, each to its most", whatever the writer wrote. */
export const OPEN_HOLD_MOST = 8;
/** (something is DONE or HEARD in these words: a hand's deed, a look, a move, a sound — "Jamal slowly stamps a chart", "fluorescent
 *  light buzzing as a distant monitor beeps once") */
const OPEN_DOING = /\b(?:tap(?:s|ped|ping)?|stamp(?:s|ed|ing)?|rub(?:s|bed|bing)?|stretch(?:es|ed|ing)?|yawn\w*|sip(?:s|ped|ping)?|drink(?:s|ing)?|writ(?:e|es|ing)|scribbl\w*|typ(?:es|ing)|flip(?:s|ped|ping)?|turn(?:s|ed|ing)|sets?\s+(?:down|aside)|setting\s+(?:down|aside)|lays?\s+(?:down|aside)|puts?\s+(?:down|away)|picks?\s+up|lift(?:s|ed|ing)|push(?:es|ed|ing)|pull(?:s|ed|ing)|opens|closes|shuts|hum(?:s|ming)|buzz(?:es|ed|ing)|beep(?:s|ed|ing)|tick(?:s|ed|ing)|flicker(?:s|ed|ing)|click(?:s|ed|ing)|creak(?:s|ed|ing)|drip(?:s|ped|ping)|rattl\w*|ring(?:s|ing)|glanc(?:e|es|ed|ing)|look(?:s|ed|ing)\s+(?:up|down|over|toward|towards|at)|nod(?:s|ded|ding)|shift(?:s|ed|ing)|wheel(?:s|ed|ing)|walk(?:s|ed|ing)|steps?\s+(?:into|inside|forward|aside|toward|towards)|stepped|stepping|eas(?:es|ed|ing)|wipe(?:s|d)?|wiping|fold(?:s|ed|ing)|sort(?:s|ed|ing)|check(?:s|ed|ing)|pour(?:s|ed|ing)|stir(?:s|red|ring)|scroll(?:s|ed|ing)|sigh(?:s|ed|ing)|lean(?:s|ed|ing)|reach(?:es|ed|ing)|slid(?:e|es|ing)|drop(?:s|ped|ping)|toss(?:es|ed|ing)|shuffl\w*|blow(?:s|ing)|whistl\w*|rain(?:s|ing)?|wind\s+(?:moans|howls|rattles|whistles))\b/i;
/** Is something done or heard in an opening hold's words? */
export const openHoldDone = (words: unknown): boolean => OPEN_DOING.test(one(words));
/** (the place's own small sound, when its words name what makes it — never one the sound line rules out: a monitor's beep only
 *  where a monitor is named, which is what lets it be heard) */
const PLACE_SOUNDS: ReadonlyArray<[RegExp, string]> = [
  [/\b(?:fluorescent|strip[- ]lights?|ceiling lights?|overhead lights?|tube lights?)\b/i, "the faint hum of the lights overhead"],
  [/\bmonitors?\b/i, "a monitor's soft beep, far off"],
  [/\bclock\b/i, "the soft tick of the clock"],
  [/\brain\b/i, "rain against the window"],
  [/\b(?:wind|storm|gale)\b/i, "the wind outside"],
  [/\b(?:fridge|refrigerator|freezer|vending machine)\b/i, "a low electric hum"],
  [/\b(?:camp ?fire|bonfire|fireplace|hearth)\b/i, "the soft crackle of the fire"],
  [/\b(?:waves?|surf|shore)\b/i, "the waves, far off"],
  [/\bcrickets?\b/i, "crickets outside"],
];
/** THE CALM BEFORE (the face): a horror film's wordless face note — "both faces show fear" — said of a hold before anything has
 *  happened is "nothing has happened yet". A note with none of those words comes back as it came. */
export function calmBefore(face: unknown, /** the place or the moment is at night (a night shift is tired) */ night = false): string {
  const calm = night ? "calm, quiet and tired" : "calm and quiet";
  return one(face)
    .replace(/: both faces show fear\.$/, `: nothing has happened yet — both are ${calm}.`)
    .replace(/: the face shows fear\.$/, `: nothing has happened yet — ${calm}.`)
    .replace(/: every face shows fear\.$/, `: nothing has happened yet — every face is ${calm}.`);
}
/** (night, in the place's or the moment's own words) */
const OPEN_NIGHT = /\b(?:night|nighttime|midnight|night[- ]shift|after dark|[1-4]\s?(?::\d\d\s?)?a\.?m\.?|small hours)\b/i;
/** THE OPENING HOLD'S CLIP (the ninth film: 12 s, both seated, both staring screen-right at nothing, no sound but the room tone,
 *  "both faces show fear" before the story gave a reason): `face` — the calm before (calmBefore), unless the hold's own words or
 *  feel are afraid; `done` — where its words have nothing done or heard (openHoldDone), ONE small ordinary thing done, and the
 *  place's own small sound when its words name what makes it. Both "" with ACTED_OPEN_CALM off (or ACTED_OPEN_HOLD). */
/* (THE REPAIR — the review of round 12: the deed reached every genre's opening hold — a romance's "dance slowly on the sand", a
 *  drama's "sit in silence, holding hands", an action's "sprint down the alley" — and a horror hold that hides ("hide under the
 *  stairs, holding their breath") was told "calm and quiet" and "lets out a slow breath". Now: hiding, huddling, crouching, a
 *  held breath, listening, running are afraid; the deed is added only where the fear face WAS turned calm (a horror film's) and
 *  the words are a plain sit, stand or wait; and the glance has somewhere to go — "along the place" let it go to the lens.) */
const OPEN_AFRAID = /\b(?:hid(?:e|es|ing|den)|huddl\w*|crouch\w*|cower\w*|cringe\w*|hold(?:s|ing)?\s+(?:their|her|his|its)\s+breath|flee\w*|fled|run(?:s|ning)?|ran|sprint\w*|scrambl\w*)\b/i;
const OPEN_PLAIN = /\b(?:sit|sits|sat|sitting|seated|stand|stands|stood|standing|wait|waits|waited|waiting)\b/i;
/** (…and listening is something done — heard — though not afraid: nothing added to it) */
const OPEN_LISTEN = /\blisten\w*/i;
export function openHoldNotes(o: { words: unknown; where?: unknown; a: unknown; b: unknown; feel?: unknown; face?: unknown; env?: Record<string, string | undefined> }): { face: string; done: string } {
  if (!openCalmOn(o.env)) return { face: "", done: "" };
  const words = one(o.words), a = noQuotes(one(o.a)), b = noQuotes(one(o.b));
  const afraid = feelsFear({ feel: `${one(o.feel)} ${words}` }) || OPEN_AFRAID.test(words);
  const night = OPEN_NIGHT.test(`${one(o.where)} . ${words}`);
  const was = one(o.face);
  const face = afraid || !was ? "" : calmBefore(was, night) !== was ? calmBefore(was, night) : "";
  if (!face || !OPEN_PLAIN.test(words) || openHoldDone(words) || OPEN_LISTEN.test(words) || !a) return { face, done: "" };
  const heard = PLACE_SOUNDS.find(([re]) => re.test(`${one(o.where)} . ${words}`));
  // (THE OVERFIT AUDIT, 2026-12-06 — §4.3, the owner: "a patient back in bed is extremely specific yo": every night horror film
  //  opened on the night-shift nurse's tired neck rub. Now one shifts their weight and breathes out slowly — anybody, anywhere.)
  const along = /\b(?:corridor|hall(?:way)?|ward|passage|aisle)\b/i.test(`${one(o.where)} . ${words}`) ? "down the corridor" : "off to one side";
  const deed = b
    ? `${a} shifts their weight and breathes out slowly; ${b} glances once ${along}, then back`
    : `${a} shifts their weight and breathes out slowly, then glances once ${along}`;
  return { face, done: `One small, ordinary thing is done${night ? ", as on any quiet night" : ""}: ${deed}.${heard ? ` Under it, the place's own small sound: ${heard[1]}.` : ""}` };
}

/* ═══════════════════ ROUND 13 — THE TENTH FILM ("The Last Round at Nine", live af48be1a, 2026-12-02) ═══════════════════
 * Made through the app as a customer (scratchpad tenth-film/VERDICT.md; diag/PLAN.md, grin.md, alone.md, eyes.md, stray.md):
 *   1 · JAMAL GRINS — he beamed through "I swear she hasn't blinked once…", grinned through "Hold the fort…", and pulled a comic
 *       raised-brow "uh-oh" reading the note: a line the writer tagged light ("light, joking to break tension") was told to smile
 *       ("Deliver it light, joking…", "a small smile at most") and never told not to; a frightened one was told "the eyes a little
 *       wider … the corners of the mouth stay down" — the "uh-oh" itself. ACTED_HORROR_FACE (horrorFace, horrorTone, faceEyes).
 *   2 · ALONE, OUTWARD — both palms held out (told "no hand held out to anybody"), a call shouted with a pleading look past the
 *       lens, and the room left empty as she backed out of frame: ACTED_SOLO_HANDS (soloInward → soloHands), ACTED_SOLO_CALL
 *       (soloCall).
 *   3 · THE SIGHTING'S EYES on a wall — the still said a head angle and a side of the picture, never what the eyes land on:
 *       ACTED_SIGHT_GAZE (sightGazeOn, sightAsk `gaze`; acted-staging.ts → sightEyes / sightEyesTalk `gaze`, drawnTalk `listen`;
 *       acted-picture.ts → sightGazeAsk).
 *   4 · A STRAY "What?" in her own voice after her line: ACTED_STRAY_VOICE (acted-picture.ts → voiceAfterLine).
 * Every switch =off: every word and step as before (tests/horror-golden.json unchanged with them off). */

/* ---- 1 · A HORROR LINE, ONE POSITIVE FACE ---- */

/** THE SWITCH: ACTED_HORROR_FACE=off — a horror film's spoken faces as before: heldClip + NO_GRIN in the clip, the tone as written
 *  in the delivery, "a small, real smile" allowed in a joking line's still. */
export const horrorFaceOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_HORROR_FACE);
/** (a part of a tone or a feel that lets the face smile, or makes the line a joke — feelingOf's own words) */
const smilingPart = (p: string): boolean => maySmile(p) || SAID_AS_A_JOKE.test(p);
/** HOW A LIGHT LINE IN A HORROR FILM IS SAID — its tone with its smiling parts out (said to deliverLine): "light, joking to break
 *  tension" → "light"; "gently teasing, masking his own unease" → "masking his own unease"; nothing left → "dry and tired". */
export function horrorTone(tone: unknown): string {
  return noQuotes(one(tone)).replace(/[\s.]+$/, "").split(/\s*,\s*/).filter((p) => p && !smilingPart(p)).join(", ") || "dry and tired";
}
/** (THE REPAIR — the viewer's review of round 13: "You're okay. I've got you, you're safe now." (tender, relieved) was said "dry and
 *  tired" with serious eyes, and a fond opening line lost its warmth. The tenth film's fault was a LIGHT line — a joke, teasing,
 *  amused, playful, wry; a warm, tender, fond or relieved line keeps the words before.) */
const LIGHT_LINE = /\b(?:jok\w*|kidding|teas\w*|laugh\w*|amus\w*|playful\w*|grin\w*|smirk\w*|wisecrack\w*|quip\w*|deadpan|light|lightly|light-hearted|lighthearted|wry|wryly|humou?r\w*|banter\w*|cheek\w*|sarcas\w*)\b/i;
/** IS THIS HORROR LINE LIGHT — let smile by its writer (feelingOf `smile`) because it jokes, teases or is amused, never because it is
 *  warm? Only such a line is said dry and tired (horrorFace), its tone without its smiling parts (horrorTone), its still capped
 *  (horrorStill). */
/*  (THE OVERFIT AUDIT, 2026-12-06 — §2.2. The owner: "There can be grins in horror movies homie", and "we plan to have millions
 *   of films made with all realms of generations and requests". "Dry and tired" came from ONE tenth-film take where JAMAL laughed
 *   during a scare — it is the night-shift nurses' voice, and it flattened every horror-comedy beat and every joke that breaks the
 *   tension in every horror film. So the rule has its own switch, ACTED_HORROR_LIGHT, and is OFF unless it says "on": a joking
 *   horror line keeps the writer's tone in its voice (film-dialogue.server.ts → deliverLine), keeps its own start picture (no
 *   horrorStill) and gets the ordinary "a small smile at most" face (horrorFace says nothing of it). Frightened and serious lines
 *   keep their held face either way. ACTED_HORROR_LIGHT=on: round 13's dry and tired, as before.) */
export const horrorLightOn = (env?: Record<string, string | undefined>): boolean => one(envOf(env).ACTED_HORROR_LIGHT).toLowerCase() === "on";
export const horrorLight = (f: { feel: string; smile: boolean }, tone?: unknown, env?: Record<string, string | undefined>): boolean => horrorLightOn(env) && !!f.smile && LIGHT_LINE.test(`${one(f.feel)} ${one(tone)}`);
/** ROUND 14 · S3 — A LIGHT HORROR LINE'S STILL IS LEVEL, AS ITS CLIP IS (ACTED_STILL_LEVEL). The eleventh film, "The Woman Who
 *  Wouldn't Blink", 2026-12-05 — shot 4, "Maybe she sees something we don't…" (tone "trying to joke, voice not quite steady"): its
 *  still was told "At most a closed-mouth half-smile" (the cap below) while its clip — held, as every line is where the scene's
 *  face note says nobody smiles — was told the level mouth. The still smirked (eleventh-film/seeds/seed04.jpg) and the take
 *  opened the smirk into a toothy grin. The still and the clip now agree: the still's feeling may not smile, so heldFace caps
 *  nothing and says the held face ("No smile and no grin." — a still's ask, an image editor's, may say so).
 *  ACTED_STILL_LEVEL=off: round 13's half-smile, as before. */
export const stillLevelOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_STILL_LEVEL);
/** …a light line's STILL (a single, an over-the-shoulder): capped at a closed-mouth half-smile, its feeling's smiling words out —
 *  never "what JAMAL feels: amused" beside the cap (the viewer's review). */
/*  (ROUND 14 — ACTED_STILL_LEVEL, above: with the switch on the still may not smile at all — `smile` false; off: the cap, as it was.) */
export const horrorStill = (f: { feel: string; smile: boolean; joke?: boolean }, env?: Record<string, string | undefined>): { feel: string; smile: boolean; joke: boolean } => ({ feel: one(f.feel).split(/\s*,\s*/).filter((p) => p && !smilingPart(p)).join(", "), smile: stillLevelOn(env) ? false : f.smile, joke: false });
/* ---- ROUND 14 · S3 · A HORROR FILM'S VOICE SENTENCE SAYS THE VOICE, NOT A MOOD (ACTED_VOICE_PLAIN) ----
 * The eleventh film, "The Woman Who Wouldn't Blink", 2026-12-05 — its real prompts (scratchpad eleventh-film/real-prompts.md):
 * every take was told "VALENTINA's voice, the SAME in every shot: a woman in her late twenties, soft and soothing, bright and sure
 * of itself, unhurried; …" and "JAMAL's voice, the SAME in every shot: a man in his early thirties, warm and steady, warm,
 * unhurried; …" — a catalog voice's ad blurb and voiceSentence's own "warmth", said beside every frightened line; shot 12 was
 * played bright, and JAMAL grinned. In a horror film the sentence keeps what a voice IS — who, the pitch, the pace, the accent:
 * "soft", "low", "steady", "unhurried" — and leaves out what is a mood or a smile: any part feelingOf's own MAY_SMILE reads
 * (warm, cheerful, playful…), bright, sunny, upbeat, friendly, or one that says "sure of itself", "confident", "soothing". A
 * word said twice is said once; nothing but the age left: "steady, unhurried". Said to the CLIP only (film-dialogue.server.ts →
 * voiceDescFor) — the cast's stored voice and the film's one sentence are never changed. ACTED_VOICE_PLAIN=off: as it was. */
export const voicePlainOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_VOICE_PLAIN);
/** (a part of a voice's description that is a mood or a smile, never a voice) */
const VOICE_MOOD = /\b(?:bright\w*|sunny|upbeat|friendly|approachable|bubbly|perky|chipper|sure\s+of\s+(?:itself|herself|himself|themselves)|self-assured|confident\w*|sooth\w*|reassur\w*)\b/i;
/** THE VOICE SENTENCE, PLAIN (voiceSentence's own — " NAME's voice, the SAME in every shot: who, pitch, warmth, unhurried; accent."):
 *  between who they are and the accent, each part without its mood words — "soft and soothing" → "soft", "warm and steady" →
 *  "steady", "bright and sure of itself" → nothing — a word said once, and "steady, unhurried" when only the pace is left.
 *  Anything that is not that sentence (a creature's designed voice, ""): as it came. */
export function voicePlain(sentence: unknown): string {
  const s = String(sentence ?? "");
  const mark = "voice, the SAME in every shot: ";
  const at = s.indexOf(mark);
  if (at < 0) return s;
  const head = s.slice(0, at + mark.length), rest = s.slice(at + mark.length);
  const semi = rest.indexOf(";");
  const body = semi >= 0 ? rest.slice(0, semi) : rest.replace(/[\s.]+$/, "");
  const tail = rest.slice(body.length);
  const [who, ...parts] = body.split(/\s*,\s*/).filter(Boolean);
  if (!who) return s;
  const said = new Set<string>();
  const kept: string[] = [];
  for (const part of parts) {
    const words = part.split(/\s+and\s+/i).map((x) => x.trim()).filter((x) => x && !maySmile(x) && !VOICE_MOOD.test(x) && !said.has(x.toLowerCase()));
    for (const x of words) said.add(x.toLowerCase());
    if (words.length) kept.push(words.join(" and "));
  }
  const pace = kept.filter((p) => /^unhurried$/i.test(p));
  const voice = kept.filter((p) => !/^unhurried$/i.test(p));
  return `${head}${[who, ...(voice.length ? voice : ["steady"]), ...(pace.length ? pace : ["unhurried"])].join(", ")}${tail}`;
}
/** Is the line said LOUD — its tone shouting or screaming, or a "!" in it (soloInward's and horrorFace's own test)? */
export const saidLoud = (tone: unknown, line: unknown): boolean => SOLO_LOUD.test(one(tone)) || /!/.test(one(line));
/** (a look that passes somebody or something on the way — "stares past Valentina toward the room's dark corner", "glancing once
 *  toward room nine's open door" — which inwardLook, a look verb straight before at / toward, does not read) */
const LOOK_ON_THE_WAY = /\b(?:star(?:e|es|ing)|look(?:s|ing)?|gaz(?:e|es|ing)|peer(?:s|ing)?|glanc(?:e|es|ing))\s+(?:[\p{L}'’-]+\s+){1,3}?(?:at|into|toward|towards)\s+([^,.;:!?]{3,90})/iu;
/** (…a head, a face or the eyes turned or lifted toward something — "turns her head slowly toward the dark corner by the window",
 *  "her eyes lifting toward the corner"; what it names starts with an article, a possessive or a name) */
const HEAD_TOWARD = /\b(?:head|face|eyes|gaze)\s+(?:[\p{L}'’-]+\s+){0,2}?(?:to|toward|towards|at|on)\s+((?:the|a|an|her|his|their|its|\p{Lu})[^,.;:!?]{2,90})/u;
/** (…and words that say where somebody looks, read or not) */
const LOOK_SAID = /\b(?:look\w*|star(?:e|es|ed|ing)|gaz(?:e|es|ed|ing)|glanc\w*|peer\w*|watch\w*|eyes?)\b/i;
/** (what the eyes are on, without the way a hand moves it: "the note fully" → "the note", "the cardigan straight" → "the cardigan") */
const eyesOn = (np: string): string => np.replace(/(\S)\s+(?:fully|slowly|carefully|gently|tightly|tight|again|straight|loosely|closely|intently|steadily)$/i, "$1").trim();
/* (THE REPAIR — the two reviews of round 13: faceEyes read ANY look in the words as the speaker's — the writer lab's JAMAL was given
 *  VALENTINA's glance at room nine's door and Goldie's "eyes fixed on the corner"; VALENTINA's turn "to face the dark corner" before
 *  the reveal lost to the note she held, and JAMAL's "just breathe" went to the note he took from her. Now: a look is the speaker's
 *  only when its clause is theirs — their name heads it, alone or with the other's ("Valentina and Jamal turn…", "both"), never
 *  another name or a "who"; a turn of the head or the body counts as a look; a thing held is where the eyes are only when it is READ
 *  ("unfolds the note", "both of them reading it"); in doubt, "" — the eyes left to them. A SINGLE never names the one off-frame.) */
/** (a turn of the head or the whole body TO something — "turns her whole body to face the dark corner", "turn together toward the
 *  corner it now lights") */
const TURN_TO = /\b[Tt]urn(?:s|ed|ing)?\b(?:\s+[\p{L}'’-]+){0,4}?\s+(?:to\s+face|toward|towards|to)\s+((?:the|a|an|her|his|their|its|\p{Lu})[^,.;:!?]{2,90})/gu;
/** ("keeps her eyes on room nine's open door") */
const KEEPS_EYES = /\b(?:keeps?|keeping|kept|holds?|holding|fixes|fixing)\s+(?:her|his|their)\s+eyes\s+(?:fixed\s+|locked\s+|trained\s+)?(?:on|upon)\s+([^,.;:!?]{3,90})/giu;
/** ("Jamal watching her") */
const WATCHES = /\b[Ww]atch(?:es|ing|ed)?\s+((?:the|a|an|her|him|them|his|their|its|\p{Lu})[^,.;:!?]{0,90})/gu;
/** (a thing READ — "unfolds the note", "check her watch"; its head word must be a thing one reads) */
const READ_NP = new RegExp(`\\b(?:read(?:s|ing)?|scan(?:s|ning)?|stud(?:ies|ying)|unfold(?:s|ing)?|check(?:s|ing)?)\\s+(?:(?:over|through)\\s+)?${SOLO_NP}`, "giu");
/** (…or "reading it": the thing read is the last such thing named before it) */
const READ_IT = /\b(?:read(?:s|ing)?|scan(?:s|ning)?|stud(?:ies|ying)|unfold(?:s|ing)?)\s+it\b/giu;
const READABLE = /^(?:note|notes|letter|chart|charts|page|pages|card|paper|papers|file|folder|clipboard|screen|phone|message|text|photo|photograph|picture|book|diary|journal|list|label|sign|map|watch|clock|monitor|monitors|report|form|record|records|log|notebook|envelope|newspaper|tablet|display|readout|words|writing)$/i;
const READABLE_NP = /\b(?:the|a|an|her|his|their)\s+(?:[\p{L}'’-]+\s+){0,2}?(note|letter|chart|page|card|paper|file|folder|clipboard|screen|phone|message|photo|photograph|picture|book|diary|journal|list|label|map|report|form|notebook|envelope|newspaper|tablet)\b/giu;
/** (a capital word that is no one's name — the start of a sentence, a place) */
const NOT_A_NAME = /^(?:the|a|an|her|his|their|its|it|this|that|these|those|there|here|through|as|when|while|in|on|at|with|hearing|seeing|both|then|now|behind|beside|outside|inside|above|below|under|over|down|up|from|after|before|every|one|someone|something|somebody|nobody|no|only|still|across|beyond|near|by|for|of|to|into|out|and|but|so|yet|just|even|all|each|neither|none|everyone|everything|somewhere|far|close|again|once|later|meanwhile|room|bed|ward|station|hall|nine|ten|eight|seven|six|five|four|three|two)$/i;
/** (a name straight after one of these is who the deed is done TO, never who looks) */
const OBJECT_OF = /^(?:to|at|toward|towards|past|with|beside|behind|from|for|after|of|on|by|into|onto|near|around|over|under|reaches|reaching|joins|joining|meets|meeting|follows|following|watching|watches|watched|nodding|nods|helps|helping|hands|handing|grabs|grabbing|holds|holding|pulls|pulling|tells|telling|asks|asking|shows|showing|calls|calling)$/i;
/** WHOSE IS THE LOOK that starts at `at` in these words: the speaker's (their name heads its clause, alone or with another, or
 *  "both"), another's (another name heads it, or a "who" after another name), or "?" (a he / she / they, or no subject at all). */
function lookOwner(w: string, at: number, speaker: string): "speaker" | "other" | "?" {
  const me = nameKey(speaker);
  const toks = (w.slice(0, at).split(/[.!?;]\s+/).pop() || "").match(/[\p{L}'’-]+|,/gu) || [];
  const key = (t: string): string => t.replace(/['’]s$/i, "").toLowerCase();
  const isName = (k: number): boolean => { const t = String(toks[k] || ""); return k >= 0 && /^\p{Lu}/u.test(t) && !NOT_A_NAME.test(key(t)) && !(k === 0 && /ly$/i.test(t)); };
  for (let k = toks.length - 1; k >= 0; k--) {
    const t = toks[k];
    if (/^(?:who|whose)$/i.test(t)) { let j = k - 1; if (toks[j] === ",") j--; return isName(j) ? (key(toks[j]) === me ? "speaker" : "other") : "?"; }
    if (/^both$/i.test(t)) return "speaker";
    if (/^(?:he|she|they)$/i.test(t)) return "?";
    if (!isName(k)) continue;
    if (k > 0 && OBJECT_OF.test(toks[k - 1])) continue;
    const who = [key(t)];
    for (let j = k - 1; j >= 1 && /^(?:and|,)$/i.test(toks[j]) && isName(j - 1); j -= 2) who.push(key(toks[j - 1]));
    return who.includes(me) ? "speaker" : "other";
  }
  return "?";
}
/* ---- ROUND 14 · S4 · A WATCH ON A WRIST IS NO LOOK (ACTED_WATCH_NOUN) ----
 * The eleventh film, "The Woman Who Wouldn't Blink", 2026-12-05 — shot 5, a single of JAMAL: "Jamal lifts his wrist to check his
 * watch as the hum of the fluorescent lights above him catches and stutters." WATCHES read the NOUN as the verb — "watch" +
 * "a…" (the "as" after it) — and his real take was told "the eyes steady on as the hum of the fluorescent lights above". A
 * "watch" straight after his / her / their / the / a / my is a wristwatch: never a look, never where the eyes are while the line
 * is said (READ_NP's "check his watch"), never a word that says a look (LOOK_SAID). So for that sentence the eyes are on the
 * one spoken to, and in a single they are left to the speaker. And what somebody WATCHES starts with a whole word (WATCHED_WHOLE):
 * the same loose "a" read "keeps watch at the door" as watching "at the door". faceEyes is round 13's, so this has its own
 * switch: ACTED_WATCH_NOUN=off — every "watch" read as before. */
export const watchNounOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_WATCH_NOUN);
/** (…the article or possessive a wristwatch stands straight after — tested on the words BEFORE a "watch") */
const WATCH_OWNED = /(?<![\p{L}'’-])(?:his|her|their|the|a|my)\s+$/iu;
/** (the same, found whole in a sentence: "his watch" — never "watches", "watching", "watched") */
const WATCH_NOUN = /(?<![\p{L}'’-])(his|her|their|the|a|my)\s+watch(?![\p{L}'’-])/giu;
/** (…and what somebody WATCHES starts with a whole word — an article, a pronoun, a name: WATCHES' own list has no word's end, so
 *  the "a" of "as", "at" and "against" passed for one — "keeps watch at the door" gave the eyes "at the door"; "another" and
 *  "these", which that list let through by their first letters, are things watched and stay) */
const WATCHED_WHOLE = /^(?:(?:the|a|an|another|these|her|him|them|his|their|its)(?![\p{L}'’-])|\p{Lu})/u;
/** WHERE THE SPEAKER'S EYES ARE while a horror line of the two is said (horrorFace): the first look, or turn, of the speaker's own
 *  in the shot's words (lookOwner); else a thing the speaker READS; else — where the words say nothing of where anybody looks — the
 *  one they speak to (`other`); "" where the words say a look that is not the speaker's or cannot be read (it is left to them:
 *  "not looking away from room nine's open door" is never told "on JAMAL"). `speaker` unset: every look is taken as theirs. `single`:
 *  one person in the frame — never the other's name, never "her" / "him" for them, and no fall-back to them (the render review:
 *  a single's prompt says "ONE person only"). A sighting's eyes are never read here: they are the sighted one's
 *  (film-dialogue.server.ts — the plan's correction B). */
export function faceEyes(words: unknown, other?: unknown, speaker?: unknown, single?: boolean, /** the switches (ROUND 14 · S4 — ACTED_WATCH_NOUN); unset: the process's */ env?: Record<string, string | undefined>): string {
  const w = one(words);
  const sp = noQuotes(one(speaker)), ot = noQuotes(one(other));
  // (ROUND 14 · S4 — ACTED_WATCH_NOUN: is the "watch" that starts at `at` a wristwatch — the bare word, straight after his / her /
  //  their / the / a / my? Off: never — every "watch" read as before.)
  const nounOn = watchNounOn(env);
  const wristwatch = (at: number): boolean => nounOn && /^watch(?![\p{L}'’-])/iu.test(w.slice(at)) && WATCH_OWNED.test(w.slice(0, at));
  const mine = (at: number): boolean => !sp || lookOwner(w, at, sp) === "speaker";
  const named = (s: string, n: string): boolean => { const k = nameKey(n); return !!k && new RegExp(`(?<![\\p{L}])${k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}])`, "iu").test(s); };
  // (each look, by where it starts: the first of the speaker's own wins)
  const looks: Array<{ at: number; np: string }> = [];
  for (const re of [new RegExp(INWARD_LOOK.source, "giu"), TURN_TO, new RegExp(LOOK_ON_THE_WAY.source, "giu"), new RegExp(HEAD_TOWARD.source, "gu"), new RegExp(EYES_HELD.source, "giu"), KEEPS_EYES, WATCHES]) {
    re.lastIndex = 0;
    // (…"check his watch as the hum of the lights…" is no look: the noun, and the "a" of "as" — ACTED_WATCH_NOUN)
    for (const m of w.matchAll(re)) if (m[1] && !(re === WATCHES && nounOn && (wristwatch(m.index ?? 0) || !WATCHED_WHOLE.test(m[1])))) looks.push({ at: m.index ?? 0, np: m[1] });
  }
  looks.sort((a, b) => a.at - b.at);
  let doubt = looks.length > 0;
  for (const l of looks) {
    if (!mine(l.at)) continue;
    const way = noQuotes(l.np.split(/\s+(?=(?:as|while|when|before|until|then|so|but|and)\s)/i)[0].split(/\s+/).slice(0, 8).join(" ")).replace(/^(?:a|an)\s+/i, "the ").replace(/[\s'’]+$/, "").trim();
    // ("staring past Valentina at the bed's flat, undisturbed sheets" → "the bed", as inwardLook says it — inwardThing)
    const at = eyesOn(inwardThing(way, w.slice(l.at)));
    if (!at || (sp && named(at, sp))) continue;
    // ("watching her": the one spoken to — never in a single)
    if (/^(?:her|him|them)$/i.test(at)) { if (ot && !single) return ot; continue; }
    if (single && ot && named(at, ot)) { doubt = true; continue; }
    return at;
  }
  // (…a thing the speaker reads)
  for (const m of w.matchAll(READ_NP)) {
    if (!READABLE.test(m[2] || "") || !mine(m.index ?? 0)) continue;
    // (ROUND 14 · S4 — a wristwatch checked is a glance down before the line, never where the eyes are while it is said)
    if (nounOn && /^watch$/i.test(m[2] || "")) continue;
    return eyesOn(noQuotes(m[1]).replace(/^(?:a|an|her|his|their)\s+/i, "the ").trim());
  }
  for (const m of w.matchAll(READ_IT)) {
    if (!mine(m.index ?? 0)) continue;
    const before = [...w.slice(0, m.index ?? 0).matchAll(READABLE_NP)].pop();
    if (before) return `the ${before[1].toLowerCase()}`;
  }
  // (ROUND 14 · S4 — …nor is a wristwatch a word that says where somebody looks: "his watch" is said as "his wristwatch" to the test)
  if (doubt || LOOK_SAID.test(nounOn ? w.replace(WATCH_NOUN, "$1 wristwatch") : w) || single) return "";
  return ot;
}
/** (THE OVERFIT AUDIT, 2026-12-06 — §4.1) the words of a TENSE horror line that is not frightened outright: horrorFace holds it too
 *  (the audit's list, and "unsettled", "apprehensive", "jumpy", "jittery", "rattled" and "trying to stay calm/composed" beside it) */
// (…and "shocked" / "stunned" — the review of §4.2: the audit took them out of AFRAID for a romance stunned at a proposal; in a
//  HORROR film, "stunned, staring" is still a frightened face, and this list is horror's only. The owner: "millions of films … all
//  realms" — every other genre keeps them out.)
const HORROR_TENSE = /\b(?:nervous\w*|uneas\w*|anxious\w*|wary|tense\w*|unnerv\w*|worried|on edge|hiding|forcing|unsettl\w*|apprehensi\w*|jumpy|jittery|rattled|shock\w*|stunned|trying to (?:stay|keep|sound|seem|look) (?:calm|composed|steady|normal))\b/i;
/** A HORROR LINE'S FACE, IN ONE POSITIVE SENTENCE (ACTED_HORROR_FACE). Round 12's lesson alone (soloInward — Kling O3 has no
 *  negative prompt: a bad face named is a word for one), said of every spoken line of a horror film's people: no "smile", "joke",
 *  "grin", "laugh" or "smirk" asked or forbidden, no "the eyes a little wider", no "corners … stay down". A line the writer let
 *  smile (feelingOf `smile`) is said dry and tired, the face not light — at most a faint half-smile at one corner, gone by the
 *  last word; any other is held — the brows drawn, the eyes steady, a blink, a swallow, the mouth level (soloInward's own shipped
 *  words). `eyes`: where they look (faceEyes, or the sighted one). "" — the switch off, no name, or a LOUD line (its tone shouting
 *  or screaming, or a "!" in it — soloInward's own "loud"): the words before. */
/*  (THE REPAIR — the two reviews of round 13: (1) a WARM line the writer let smile — tender, fond, relieved — keeps the words before
 *   (only a light one is said dry and tired: horrorLight); (2) `held`: a light line in a SIGHTING (he beamed there) or where the scene's
 *   own face note says nobody smiles is held, never offered a half-smile; (3) a frightened held line keeps its fear in the eyes and
 *   "never blank" — heldClip's own words, without the "a little wider" of the comic "uh-oh"; (4) "gone again by the last word"
 *   follows the half-smile, never the eyes' target.) */
export function horrorFace(o: { name: unknown; feel: { feel: string; smile: boolean }; eyes?: unknown; tone?: unknown; line?: unknown; /** hold the face even on a light line: a sighting, or the scene's face note says nobody smiles */ held?: boolean; env?: Record<string, string | undefined> }): string {
  if (!horrorFaceOn(o.env)) return "";
  const n = noQuotes(one(o.name));
  if (!n || SOLO_LOUD.test(one(o.tone)) || /!/.test(one(o.line))) return "";
  // (THE OVERFIT AUDIT, 2026-12-06 — §2.2: a light line is "light" only with ACTED_HORROR_LIGHT=on — horrorLight; off, the default,
  //  a line the writer let smile gets no horror face here, and its smile is the ordinary "a small smile at most")
  if (o.feel.smile && !horrorLight(o.feel, o.tone, o.env)) return "";
  // (THE OVERFIT AUDIT, 2026-12-06 — §4.1. The owner: "There can be grins in horror movies homie". The held face — brows drawn,
  //  the mouth level — went on EVERY horror line that was not loud: a fond line, a grieving one, a plain "pass me the torch".
  //  Horror reads the room too: only a frightened or tense line is held (HORROR_TENSE); any other keeps the ordinary face.)
  if (!o.feel.smile && !(feelsFear(o.feel) || HORROR_TENSE.test(`${o.feel.feel} ${one(o.tone)}`))) return "";
  const feel = one(o.feel.feel).split(/\s*,\s*/).filter((p) => p && !smilingPart(p)).join(", ");
  const eyes = noQuotes(one(o.eyes));
  const lead = `${n}'s face is UNDERPLAYED${feel ? ` (${feel})` : ""}.`;
  return o.feel.smile && !o.held
    ? `${lead} ${n} says it dry and tired — the words are light, the face is not: at most a faint half-smile at one corner of the mouth, gone again by the last word; the lips together, the eyes serious${eyes ? ` and on ${eyes}` : ""}.`
    : `${lead} The brows stay drawn together, the eyes steady${eyes ? ` on ${eyes}` : ""}${feelsFear(o.feel) ? ", the fear held in them" : ""}, never blank; the lips close between the sentences — a blink, a swallow — and the corners of the mouth stay level.`;
}

/* ---- ROUND 14 · S3 · THE FIRM FACE — a held horror line's SECOND take (ACTED_TAKE_LOOK; acted-picture.ts → takeLookFor) ----
 * The eleventh film, "The Woman Who Wouldn't Blink", 2026-12-05 — shot 11, a single of JAMAL: "There's nothing in that corner, there
 * never was, I'll prove it to you right now." From a serious still he grinned wide, teeth bared, at 2.75–3.05 s. His clip had
 * been told all of round 13 — "Nobody smiles at any moment. JAMAL's face is UNDERPLAYED (scared but refusing to show it). The
 * brows stay drawn together…" and "Deliver it forcing steadiness into his voice": a man HIDING fear, and nothing of what the
 * hiding looks like — the engine played the usual mask, laughing it off. Words only change the odds, so the take itself is
 * looked at (the sheet of its frames, one word back), and a single that grins is taken ONCE more with these words: the fear
 * said plainly, no mask named, no feel in brackets, no smile word asked or forbidden (a clip says what IS wanted), and the
 * mouth given its whole job — it opens for the words and closes after the last. Used only on that second take. */
/** (a part of a tone that says the feeling is HIDDEN — the mask the engine plays as a grin: "forcing steadiness into his voice",
 *  "trying to stay calm", "refusing to show it", "keeping a straight face". Never a bare "masked", "hiding", "not letting" or
 *  "putting on": "afraid of the masked figure" and "hiding behind the door, terrified" hide nothing.) */
const HIDES_IT = /\b(?:refus\w+\s+to\s+show|trying\s+not\s+to\s+show|not\s+showing\s+it|brush\w*\s+it\s+off|shrug\w*\s+it\s+off|laugh\w*\s+it\s+off|brave\s+face|bravado|pretend\w*|forc(?:e|es|ed|ing)\s+(?:(?:a|an|some|his|her|their)\s+)?(?:calm\w*|stead\w*|compos\w*|humou?r|cheer\w*|lightness|casual\w*|smile)|trying\s+to\s+(?:sound|seem|stay|keep|look|appear|be|act)\s+(?:calm|steady|unbothered|composed|casual|normal|brave|light|relaxed|fine)|straight\s+face|covering\s+it|mask(?:s|ing)\s+(?:it|his|her|their)\b)/i;
/** what the firm take is told when nothing of the writer's tone is left */
export const FIRM_TONE = "low and tight, afraid";
/** (ROUND 14 · THE REPAIR — …and when the line's feeling is NOT fear: the same voice without the fear word, beside the firm face's
 *  "is serious" — firmTone `afraid`) */
export const FIRM_TONE_SERIOUS = "low and tight";
/** (a part of a tone that says nothing but that the voice is flat — "flat", "even", "level", "monotone", "flat and even") */
const FLAT_ONLY = /^(?:flat|even|level|monotone)(?:\s+(?:and\s+)?(?:flat|even|level|monotone))*$/i;
/** HOW THE SECOND TAKE IS SAID — the writer's tone with its hiding parts out (and its smiling ones, as horrorTone leaves them
 *  out): "forcing steadiness into his voice" → "low and tight, afraid" (nothing left); "hushed, trying to stay calm" → "hushed";
 *  "frightened but refusing to show it" → "frightened"; a tone that hides nothing: as it was written. Said to deliverLine. */
/*  (ROUND 14 · THE REPAIR — `afraid`: is the line's feeling fear (firmAfraid)? "low and tight, afraid" was what a line with nothing
 *   left was told whatever it feels, and the firm face beside it said "is serious and the face shows only that" of a line that is
 *   not afraid — a voice told to be afraid, a face told it is not: this film's own shot 2, "flat, trying to sound unbothered" /
 *   "uneasy, masking it with routine". false: nothing left is "low and tight" (FIRM_TONE_SERIOUS); true, or not said: as before.
 *   What IS left of the writer's tone is never touched by it.) */
export function firmTone(tone: unknown, afraid?: boolean): string {
  const nothingLeft = afraid === false ? FIRM_TONE_SERIOUS : FIRM_TONE;
  const parts = noQuotes(one(tone)).replace(/[\s.]+$/, "").split(/\s*,\s*/).filter((p) => p && !smilingPart(p));
  const kept = parts.map((p) => (HIDES_IT.test(p) ? p.split(/\s+(?:but|yet|and|while)\s+/i).filter((x) => x && !HIDES_IT.test(x)).join(" and ") : p)).filter(Boolean);
  // (ROUND 14 · S4 — the review of S3: a leftover that says only that the voice is FLAT is nothing left. The eleventh film's shot 2,
  //  "flat, trying to sound unbothered", would have been told "Deliver it flat — that emotion in the VOICE, never flat or
  //  monotone": deliverLine's own last words against its first.)
  if (kept.length > 0 && kept.every((p) => FLAT_ONLY.test(p))) return nothingLeft;
  return kept.join(", ") || nothingLeft;
}
/** IS THE LINE'S FEELING FEAR — its feel (feelsFear), or a fear word in its tone? What the firm face opens with (horrorFaceFirm
 *  `afraid`): "is frightened" was said of every held line — an angry one, a grieving one, a merely stern one too (the review of S3). */
export const firmAfraid = (feel: { feel?: string | null } | null | undefined, tone?: unknown): boolean => feelsFear(feel || {}) || AFRAID.test(one(tone));
/** THE FIRM FACE, in one positive sentence: "<NAME> is frightened and the face shows only that: the brows drawn together, the
 *  eyes fixed[ on <eyes>]; the mouth opens only as far as the words need and closes after the last word — its corners level
 *  throughout." `eyes`: where they look (faceEyes — a single names nobody off-frame). "" for no name. */
/*  (ROUND 14 · S4 — the review of S3: "is frightened" was said whatever the line feels. `afraid` — is the line's feeling fear
 *   (firmAfraid: its feel, or a fear word in its tone)? false: "<NAME> is serious and the face shows only that", the rest of the
 *   sentence as it is; true, or not said: "is frightened", as before.) */
export function horrorFaceFirm(o: { name: unknown; eyes?: unknown; afraid?: boolean }): string {
  const n = noQuotes(one(o.name));
  if (!n) return "";
  const eyes = noQuotes(one(o.eyes));
  return `${n} is ${o.afraid === false ? "serious" : "frightened"} and the face shows only that: the brows drawn together, the eyes fixed${eyes ? ` on ${eyes}` : ""}; the mouth opens only as far as the words need and closes after the last word — its corners level throughout.`;
}
/** …and the delivery it rides in, as a single's talking directions take it (soloTalk `deliver`): how it is said, then the face. */
export function firmDeliver(o: { name: unknown; tone?: unknown; eyes?: unknown; /** ROUND 14 · S4 — is the line's feeling fear (firmAfraid)? Unset: "frightened", as before */ afraid?: boolean }): string {
  // (ROUND 14 · THE REPAIR — the voice is told what the face is: a line that is not afraid is never delivered "afraid" — firmTone `afraid`)
  return [deliverLine(firmTone(o.tone, o.afraid)), horrorFaceFirm(o)].filter(Boolean).join(" ");
}

/* ---- 2 · ALONE: WHERE THE HANDS ARE, AND A CALL ---- */

/** THE SWITCHES. ACTED_SOLO_HANDS=off — the inward sentence as round 12 said it ("…never to the camera, no hand held out to
 *  anybody"); ACTED_SOLO_CALL=off — a line called out alone is told its face as before (heldClip's fear clause, NO_GRIN). */
export const soloHandsOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_SOLO_HANDS);
export const soloCallOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_SOLO_CALL);
/** (a hand that DOES something in these words — lifts, pulls, holds, opens…) */
const HAND_DEED = /\b(?:lift(?:s|ing|ed)?|pull(?:s|ing|ed)?|push(?:es|ing|ed)?|tak(?:e|es|ing)|took|grab(?:s|bing|bed)?|hold(?:s|ing)?|held|touch(?:es|ing|ed)?|reach(?:es|ing|ed)?|pick(?:s|ing|ed)?\s+up|tuck(?:s|ing|ed)?|smooth(?:s|ing|ed)?|unfold(?:s|ing|ed)?|fold(?:s|ing|ed)?|wav(?:e|es|ing|ed)|press(?:es|ing|ed)?|clutch(?:es|ing|ed)?|grip(?:s|ping|ped)?|clasp(?:s|ing|ed)?|carr(?:y|ies|ying|ied)|rais(?:e|es|ing|ed)|lower(?:s|ing|ed)?|open(?:s|ing|ed)|clos(?:es|ing)|shut(?:s|ting)?|turn(?:s|ing|ed)?\s+over|uncover(?:s|ing|ed)?|tug(?:s|ging|ged)?|yank(?:s|ing|ed)?)\b/i;
/** (what a hand is never on: a step, a breath, a look) */
const NOT_IN_HAND = /\b(?:step|steps|breath|breaths|look|looks|glance|moment|seat|pause|beat|sip|turn)$/i;
/** WHERE THE HEAD AND THE HANDS ARE, alone (ACTED_SOLO_HANDS — the tenth film's shot 8: told "no hand held out to anybody", she held
 *  both palms out at 36.8 s, and the pillow rose by itself after the line). Positive words, so the deed's hands ride in the talking
 *  directions the prompt builder never cuts. A thing taken up (the words give a hand something to do, and the eyes found a thing,
 *  not a look): "the head bent toward the pillow, both hands on it, the eyes on it"; else "the head turned toward …, the eyes on
 *  it" — with "both hands low and still" only where the words give the hands nothing to do. */
/* (THE REPAIR — the viewer's review of round 13: "both hands on it" fought the deed's own hand — "lifts the pillow and pulls a folded
 *  note out from under it, her hand shaking" — so the hands are not counted where the words give ONE hand; and a light held up
 *  "toward the dark corner" took the eyes — the eyes go where it points.) */
/** (one hand in the words: "her hand shaking", "one hand") */
const ONE_HAND = /\b(?:her|his|their|one)\s+(?:free\s+|left\s+|right\s+)?hand\b(?!s)/i;
/** (a light held up — the eyes go where it shines) */
const LIGHT_HELD = /\b(?:flashlight|torch|lantern|candle|lamp|phone)$/i;
const LIGHT_AT = /\b(?:toward|towards|at|into|across|over|on)\s+((?:the|a|an|her|his|their)\s+[^,.;:!?]{2,60})/i;
export function soloHands(words: unknown, eyes?: unknown, /** `eyes` is a LOOK the words say (soloInward — "eyes fixed on…"), never a thing taken up */ look?: boolean): string {
  const w = one(words);
  const e = eyesOn(noQuotes(one(eyes)));
  const deed = HAND_DEED.test(w);
  // ("holds the flashlight up toward the dark corner" → the head turned toward the dark corner, the light held on it)
  if (e && LIGHT_HELD.test(e)) {
    const from = w.toLowerCase().indexOf(e.replace(/^the\s+/i, "").toLowerCase());
    const shone = from >= 0 ? LIGHT_AT.exec(w.slice(from)) : null;
    const at = shone ? eyesOn(noQuotes(shone[1].split(/\s+(?=(?:as|while|when|before|until|then|so|but|and)\s)/i)[0]).replace(/^(?:a|an)\s+/i, "the ").replace(/[\s'’]+$/, "").trim()) : "";
    if (at) return `the head turned toward ${at}, ${e.replace(/^the\s+/i, "the ")} held up on it, the eyes on it`;
  }
  if (e && deed && !look && !inwardLook(w) && !NOT_IN_HAND.test(e)) return `the head bent toward ${e}, ${ONE_HAND.test(w) ? "a hand" : "both hands"} on it, the eyes on it`;
  return `the head turned toward ${e || "something in the room"}, the eyes on it${deed ? "" : ", both hands low and still"}`;
}
/** (…and a move toward the way out in the words — "backs toward the doorway", "heads for the door": the tenth film's shot 9 played
 *  it as an exit, the room empty 43.75–44.65 s) */
const EXIT_MOVE = /\b(?:back(?:s|ing|ed)?|step(?:s|ping|ped)?|walk(?:s|ing|ed)?|mov(?:e|es|ing|ed)|edg(?:e|es|ing|ed)|retreat(?:s|ing|ed)?|head(?:s|ing|ed)|hurr(?:y|ies|ying|ied)|rush(?:es|ing|ed)?|run(?:s|ning)?|ran)\b[^.;!?]{0,40}?\b(?:toward|towards|to|into|out|through|for)\b[^.;!?]{0,25}?\b(?:door|doorway|hall|hallway|corridor|exit)\b/i;
/** (…unless the words themselves take them OUT — "runs out through the door into the corridor", "walks into the hallway": a written
 *  exit is the script's, never held back — the viewer's review of round 13) */
const EXIT_WRITTEN = /\b(?:out\s+(?:of|through|into|the)\b|leav(?:e|es|ing)\b|exit(?:s|ing)?\b|disappear\w*|vanish\w*|through\s+the\s+(?:door|doorway)\b|into\s+the\s+(?:hall|hallway|corridor)\b)/i;
/** Do the words of a shot alone move the one alone toward the way out? (soloInward then keeps them in the frame — ACTED_SOLO_HANDS) */
export const soloLeaves = (words: unknown): boolean => EXIT_MOVE.test(one(words)) && !EXIT_WRITTEN.test(one(words));
/** (the words of a way out — a door, a doorway, a hall, a corridor: the call goes toward the doorway) */
const CALL_WAY = /\b(?:doors?|doorways?|halls?|hallways?|corridors?)\b/i;
/** ("eyes fixed on the dark corner behind the empty bed" — where the eyes are held, which inwardLook does not read) */
const EYES_HELD = /\beyes\s+(?:fixed|locked|glued|riveted|set|trained|still|kept|held)\s+(?:on|upon)\s+([^,.;:!?]{3,90})/iu;
/** …what those eyes are fixed on, as it is said to the clip ("the dark corner behind the empty bed"); "" where the words fix them on nothing */
function eyesFixedOn(words: unknown): string {
  const held = EYES_HELD.exec(one(words));
  return held ? eyesOn(noQuotes(held[1].split(/\s+(?=(?:as|while|when|before|until|then|so|but|and)\s)/i)[0].split(/\s+/).slice(0, 8).join(" ")).replace(/[\s'’]+$/, "").trim()) : "";
}
/** (a place that is no room — a corridor, a street, a wood: "stays right there", never "inside the room") */
const NO_ROOM = /\b(?:hall|hallway|corridor|street|road|alley|lane|woods?|forest|field|yard|garden|beach|shore|lake|park|parking|stairs?|stairwell|staircase|car|tent|outside|outdoors|porch|roof)\b/i;
/** A CALL, ALONE (ACTED_SOLO_CALL — the tenth film's shot 9, "I need you in here right now…": a call, so round 12's inward words
 *  were skipped by design, and the old ones named "a gaping mouth, a gasp or a scream face"; nothing said where the call goes, so
 *  she pleaded up past the lens; and "backs toward the doorway" became an exit that left the room empty for 0.9 s). A horror line
 *  the one alone CALLS (callsOut), never into a phone, never one the scene's own words have them smile through: the face held —
 *  the eyes a little wider when afraid, the voice raised just enough to carry, no bad face named — the call said TOWARD the way
 *  out (the doorway, when the words name a door, doorway, hall or corridor; else the side of the room), the eyes going back to
 *  what the words hold them on between the words, the mouth open only as far as the words need, and the one alone kept IN the
 *  frame to the end. Said in place of heldClip and NO_GRIN, BEFORE horrorFace ("the lips close between the sentences" is no call).
 *  null — not this shot, or the switch off. `toward`: where the call goes, for the log. */
/*  (THE REPAIR — the two reviews of round 13: (1) a LOUD call — its tone shouting or screaming, or a "!" — keeps the words before, as
 *   soloInward and horrorFace do ("Jamal! JAMAL, get in here, now!" was told "raised just enough to carry"); (2) a call is one FOR the
 *   one who is away — their name in it, or CALL_FOR ("I need you in here", "come here", "where are you") — never a line said to the
 *   thing itself ("Who's there?", "Stay back" was aimed at the doorway, the face turned off the figure) nor a sentence that only holds
 *   callsOut's "in here", "help" or "call him" ("It's so cold in here", "I couldn't help her"): those keep the words before; (3) a
 *   whispered call is never told the voice is raised; (4) the place is read by its head ("room nine, … the hall light" is a room),
 *   and in a corridor the call goes down it; (5) fear is held in the eyes, never "a little wider" — the comic "uh-oh".) */
/** (a call FOR somebody to come — never "in here" or "help" inside a sentence about something else) */
const CALL_FOR = /(?<![\p{L}])(?:come\s+(?:here|quick|quickly|look|in|back|see|now)|get\s+(?:in|over|out)\s+here|over\s+here|need\s+you|can\s+you\s+come|are\s+you\s+(?:there|out\s+there)|where\s+are\s+you|hurry)(?![\p{L}])/iu;
/** (a voice kept down: "whispering", "hushed", "under her breath") */
const CALL_QUIET = /\b(?:whisper\w*|hush\w*|murmur\w*|under\s+(?:her|his|their)\s+breath|barely\s+audible|low|quiet\w*|soft\w*)\b/i;
export function soloCall(o: { name: unknown; words: unknown; line: unknown; callers?: ReadonlyArray<unknown> | null; horror?: boolean; /** the scene's own words have them smile (acted-staging.ts → smilesIn) */ smiles?: boolean; feel: { feel: string; smile: boolean }; /** the shot's place ("room nine, a dim hospital room") */ where?: unknown; /** how the line is said (its tone): a loud call keeps the words before */ tone?: unknown; /** the one who is away (the call is FOR them) */ absent?: unknown; env?: Record<string, string | undefined> }): { face: string; toward: string } | null {
  if (!soloCallOn(o.env)) return null;
  const n = noQuotes(one(o.name));
  if (!n || o.smiles || !o.horror) return null;
  const w = one(o.words);
  if (!callsOut(o.line, o.callers) || ON_A_LINE.test(w)) return null;
  if (saidLoud(o.tone, o.line)) return null;
  const line = one(o.line);
  const away = one(o.absent).split(/\s+/)[0];
  const forThem = !!away && [away, ...spokenForms(away)].some((f) => { try { return new RegExp(`(?<![\\p{L}])${f.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}])`, "iu").test(line); } catch { return false; } });
  if (!forThem && !CALL_FOR.test(line)) return null;
  const head = one(o.where).split(/[,;(—–]/)[0];
  const inRoom = !NO_ROOM.test(head);
  const hall = /\b(hallway|hall|corridor)\b/i.exec(head);
  const toward = CALL_WAY.test(`${w} ${line}`) && !hall ? "toward the doorway" : hall ? `down the ${hall[1].toLowerCase()}` : inRoom ? "toward the side of the room" : "to one side";
  const held = EYES_HELD.exec(w);
  // (ROUND 14 — ACTED_SOLO_STEPS is soloInward's alone in its first version: a call's eyes go back to what they LOOK at, find or
  //  hold, as before — never yet to a thing only stepped up to: inwardEyesOf, `steps` false)
  const back = eyesOn(held ? noQuotes(held[1].split(/\s+(?=(?:as|while|when|before|until|then|so|but|and)\s)/i)[0].split(/\s+/).slice(0, 8).join(" ")).replace(/[\s'’]+$/, "").trim() : inwardLook(w) || inwardEyesOf(w, false).eyes);
  const feel = one(o.feel.feel).split(/\s*,\s*/).filter((p) => p && !smilingPart(p)).join(", ");
  const voice = CALL_QUIET.test(one(o.tone)) ? "the voice low, every word heard" : "the voice raised just enough to carry";
  const face = `${n}'s face is UNDERPLAYED${feel ? ` (${feel})` : ""}: ${feelsFear(o.feel) ? "the fear held in the eyes" : "in the eyes and the set of the mouth"}, ${voice} — never blank. ${n} calls it out ${toward} — the head turned to it${back ? `, the eyes going back to ${back} between the words` : ""}; the brows drawn together, the mouth open only as far as the words need. ${n} stays ${inRoom ? "inside the room" : "right there"}, in the frame, to the end of the shot.`;
  return { face, toward };
}

/* ---- 3 · THE SIGHTING'S EYES LAND ON HER ---- */

/** THE SWITCH: ACTED_SIGHT_GAZE=off — a sighting's eyes said as round 12 said them (a head angle and a side of the picture), its
 *  still never read for where the two look, its clip's eyes and its listener as before. Only with ACTED_SIGHT_EYES "on" (sightAsk). */
export const sightGazeOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_SIGHT_GAZE);

/* ---- 1b · A HORROR SCRIPT'S STOCK ACTOR IS NOT WRITTEN AS THE JOKER (ACTED_CAST_PLAIN) ---- */

/** THE SWITCH: ACTED_CAST_PLAIN=off — every chosen actor's look told to a horror film's writer exactly as the roster has it. */
export const castPlainOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_CAST_PLAIN);
/** (a smile, a grin, a laugh in a look — "with a big joyful laugh", "laugh lines", "laughing eyes") */
const CAST_SMILE = /\b(?:smil\w*|grin\w*|laugh\w*|smirk\w*|beam\w*|chuckl\w*|giggl\w*)\b/i;
/** A STOCK ACTOR'S LOOK, TOLD TO A HORROR FILM'S WRITER, WITHOUT ITS SMILE (the tenth film: JAMAL's roster line is "a magnetic Black man
 *  in his early thirties with a big joyful laugh" — an ad persona's — and the writer made him the joker: 8 of his 33 lines in the
 *  writer lab's nurse scripts were tagged to smile, against 3 of VALENTINA's 54 — round 13's ACTED_HORROR_FACE is the cure, this the
 *  cause). Only the words the WRITER is handed (film-engine.server.ts → "THE CAST IS ALREADY CHOSEN"), never the portrait; only a
 *  horror film; only a look that holds a stock roster line (`stock` — avatars.ts → AVATARS' descs): from each "with …" clause, the
 *  parts that smile ("with short hair and a confident grin" → "with short hair"; "with a big joyful laugh" → gone). Anything else:
 *  exactly as it came. */
export function castPlain(desc: unknown, o: { horror?: boolean; stock?: ReadonlyArray<unknown> | null; env?: Record<string, string | undefined> } = {}): string {
  const d = typeof desc === "string" ? desc : "";
  if (!castPlainOn(o.env) || !o.horror || !CAST_SMILE.test(d)) return d;
  const low = d.toLowerCase();
  if (!(o.stock || []).some((s) => { const t = one(s).toLowerCase(); return t.length > 12 && low.includes(t); })) return d;
  const out = d.replace(/\bwith\s+([^,;.()—–]+)/gi, (all: string, body: string) => {
    const parts = body.trim().split(/\s*,\s*|\s+and\s+/).filter(Boolean);
    // (the repair — both reviews: a look detail tied to the smile is kept — "a sunny freckled smile" keeps "freckles", "laugh lines"
    //  are an age mark, "fine lines at the eyes")
    const told = parts.map((p) => (!CAST_SMILE.test(p) ? p : /\blaugh\s+lines\b/i.test(p) ? "fine lines at the eyes" : /\bfreckl/i.test(p) ? "freckles" : ""));
    if (told.every((p, i) => p === parts[i])) return all;
    const kept = told.filter(Boolean);
    return kept.length ? `with ${kept.length > 1 ? `${kept.slice(0, -1).join(", ")} and ${kept[kept.length - 1]}` : kept[0]} ` : " ";
  });
  return out.replace(/\s+([,.;])/g, "$1").replace(/\s{2,}/g, " ").replace(/[\s,]+$/, "").trim();
}

/* ═══════════════════ THE SHOT GATE'S WRITER RULES — A SCRIPT THE MODELS CAN FILM (2026-12-05) ═══════════════════
 * The twelfth film, "The Pillow's Secret" (2026-12-05), watched against its script (REVIEWS-twelfth.md): of the 20 physical events
 * its script asked for inside a take, Kling did 1 in full and 2 in part. Its opening hold had the two ease the door open and step in
 * — shot 2 then began back at the door, time running backwards; shot 5's hold had the door swing shut behind them, and froze 3.8 s
 * with nobody leaving; a monitor (shots 2 and 3) and a radio (shot 9) came from nowhere, and the radio carried the news; Jamal
 * "hurries in" (12) and was simply there; and the corner the old patient stood in at the end was never once seen empty before.
 * So — the shot gate's prevention (SHOT-GATE-DESIGN.md, section 10) — in the ONE held rewrite (heldFaults' `every.simple`, heldAsk,
 * takeHeld; never a second round), each behind its own switch, each a reading of words (SOFT_RULES):
 *   HOLD_MOVES (ACTED_STILL_HOLDS) — a hold whose VISUAL moves somebody in, out of or across the place;
 *   PLACED     (ACTED_PLACED)      — a carried thing or a device a later shot of a visit names that the visit's first shot (its
 *                                    VISUAL, its WHERE) or an insert there never had: that shot is rewritten without it;
 *   WALK       (ACTED_ON_A_CUT)    — anybody seen to come in or go out, or a door swinging shut behind them: an arrival is a cut to
 *                                    them already there, a going is said — and EXIT and POSITIONS ask for the cut, never the walk;
 *   REVEAL_SET (ACTED_REVEAL_SET)  — a horror film's reveal: its spot (the corner, the doorway) is seen EMPTY in an earlier shot of
 *                                    its place;
 *   NEWS_SAID  (ACTED_NEWS_SAID)   — no screen, monitor, radio or phone carries the news: it is heard, and said.
 * And what the writer is told (simpleBrief): a hold's example never walks anybody (ACTED_STILL_HOLDS — GRAMMAR_BEATS and
 * GRAMMAR_BEATS_SHORT_HORROR stay as they are; the example is swapped where the brief is finished), and a horror line is two short
 * sentences (ACTED_TWO_SENTENCES — round 15's pace takes: Kling says a phrase at its own fixed speed, and the silent breath comes
 * only at a full stop). The board's place pictures get a closed background (ACTED_CLOSED_BACK — the sentence lives here, the
 * engine says it: film-dialogue.server.ts). Pure (tests/acted-simple-script.test.ts). Each switch =off: as before, byte for byte. */

/** THE SWITCH for HOLD_MOVES and the hold's example (simpleBrief): ACTED_STILL_HOLDS=off — a hold may walk, and is told it may. */
export const stillHoldsOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_STILL_HOLDS);
/** THE SWITCH for PLACED: ACTED_PLACED=off — a thing may come from nowhere, as before. */
export const placedOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_PLACED);
/** THE SWITCH for WALK and the cut asks of EXIT and POSITIONS: ACTED_ON_A_CUT=off — arrivals and goings are walked, and asked for. */
export const onACutOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_ON_A_CUT);
/** THE SWITCH for REVEAL_SET: ACTED_REVEAL_SET=off — the reveal's spot need not be seen empty first. */
export const revealSetOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_REVEAL_SET);
/** THE SWITCH for NEWS_SAID: ACTED_NEWS_SAID=off — a screen or a radio may carry the news, as before. */
export const newsSaidOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_NEWS_SAID);
/** THE SWITCH for TWO_SENTENCES: ACTED_TWO_SENTENCES=off — a horror film's brief as before. */
export const twoSentencesOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_TWO_SENTENCES);
/** THE SWITCH for CLOSED_BACK: ACTED_CLOSED_BACK=off — a place's picture is told nothing of what is behind the two (closedBackFor ""). */
export const closedBackOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_CLOSED_BACK);

/** WHICH OF THE RULES HOLD A SCRIPT (heldFaults' `every.simple`): `cut` (ACTED_ON_A_CUT) is WALK, and EXIT and POSITIONS asked
 *  for the cut. */
export type SimpleRules = { stillHolds?: boolean; placed?: boolean; cut?: boolean; revealSet?: boolean; newsSaid?: boolean };
/** …read off the switches; REVEAL_SET for a horror film only. null when every one is off — heldFaults is then called exactly as
 *  before (film-engine.server.ts gives `every` no `simple`). */
/*  (THE OVERFIT AUDIT, 2026-12-06 — §3.1. The owner: "we plan to have millions of films made with all realms of generations and
 *   requests". PLACED, WALK and NEWS_SAID came from the twelfth nurse film and reached every genre: a romance lost "she walks in
 *   and he looks up", a thriller "her phone buzzes with a text", a café romance "he hands her a mug" — each spending the film's
 *   one paid rewrite. Now, like REVEAL_SET, they hold a horror film only. HOLD_MOVES stays in every genre: Kling cannot walk
 *   inside a hold.) */
export function simpleRules(o: { horror?: boolean; env?: Record<string, string | undefined> } = {}): SimpleRules | null {
  const r: SimpleRules = { stillHolds: stillHoldsOn(o.env), placed: !!o.horror && placedOn(o.env), cut: !!o.horror && onACutOn(o.env), revealSet: !!o.horror && revealSetOn(o.env), newsSaid: !!o.horror && newsSaidOn(o.env) };
  return Object.values(r).some(Boolean) ? r : null;
}

/* ---- what the writer is told ---- */

/** THE HOLD'S EXAMPLE, as GRAMMAR_BEATS (and GRAMMAR_BEATS_SHORT_HORROR) says it — somebody walks to the door, sits down. The
 *  twelfth film's opening hold walked the two in, and its fifth walked them out. */
// (THE OVERFIT AUDIT, 2026-12-06 — §4.3, the owner: "millions of films made with all realms of generations and requests": the
//  edge of the bed and the bed rail were the nurse film's; a cup set down and a hand on what it holds are any story's. Both
//  changed together with GRAMMAR_BEATS, which must say HOLD_EXAMPLE_WALKS word for word for simpleBrief's swap.)
export const HOLD_EXAMPLE_WALKS = "(one of them turns and walks to the door; she sets her cup down on the table)";
/** …and the example a hold is given instead (ACTED_STILL_HOLDS): one small thing, where they stand. */
export const HOLD_EXAMPLE_STILL = "(a hand tightens on what it holds; he lifts his eyes to the light; she turns her head toward the door) — a hold never moves anybody in, out of or across the place: they stay where the shot before left them";
/** A HORROR LINE IS TWO SHORT SENTENCES (ACTED_TWO_SENTENCES). Round 15's pace takes (PACE-TAKES.md, 7 takes on Kling Omni): Kling
 *  says a phrase at its own speed, about 4.5 words a second, whatever it is told; the silent breath a slow line is made of (0.4 s →
 *  1.6–2.2 s) comes only between two sentences. The twelfth film's lines were one sentence strung on commas — no breath to take. */
// (THE OVERFIT AUDIT, 2026-12-06 — §4.3, the owner: "a patient back in bed is extremely specific yo": its example line was the
//  nurse film's warm sheets; now a back door — fifteen words, two sentences, as before.)
export const TWO_SENTENCES = "TWO SHORT SENTENCES — every line of this film is TWO short sentences with a full stop between them, about 6 to 9 words each and the 15 to 18 words the line has in all (\"I locked all the doors an hour ago. Now the back door is standing open.\") — never one long sentence strung together with commas: a voice takes its breath only at a full stop, and that silence between the two sentences is where the dread is. A line too short to split (a short question, a word called out) stays one.";
/** THE CAPTION BLOCK OF AN ACTED BRIEF (grammarBrief's finished words — film-engine.server.ts → captionLine), with the shot gate's
 *  writer rules said in it: `stillHolds` — the hold's example swapped for HOLD_EXAMPLE_STILL (GRAMMAR_BEATS and
 *  GRAMMAR_BEATS_SHORT_HORROR are never touched: the example is swapped in the finished words); `twoSentences` with `horror` —
 *  TWO_SENTENCES, said last. A brief that is not an acted film's, or both off: exactly as it came. */
export function simpleBrief(written: string, o: { stillHolds?: boolean; twoSentences?: boolean; horror?: boolean } = {}): string {
  const two = !!o.twoSentences && !!o.horror;
  if (!written.includes(CAMERA_IS_DEALT) || (!o.stillHolds && !two)) return written;
  let b = written;
  if (o.stillHolds) b = b.split(HOLD_EXAMPLE_WALKS).join(HOLD_EXAMPLE_STILL);
  if (two) b += `${b.endsWith("\n") ? "" : "\n"}${TWO_SENTENCES}\n`;
  return b;
}

/** THE BOARD'S PLACE PICTURE HAS A CLOSED BACKGROUND (ACTED_CLOSED_BACK — said with the place's notes by film-dialogue.server.ts,
 *  which owns that line). The twelfth film: all four of its strangers (the walker behind shot 6, the face over her shoulder in 9,
 *  the far figure of 7) stood in a corridor or a doorway running away behind the two; none of its 17 shots framed against a wall
 *  had one. */
export const CLOSED_BACK = "Behind the two is a near wall, a window, a curtain or a shut door to one side — never a corridor or an open doorway running away behind them, and nobody else anywhere in the picture.";
/** …and a place that IS a corridor. */
export const CLOSED_BACK_CORRIDOR = "They stand against one wall, framed across the corridor, not down it — and nobody else anywhere in the picture.";
/** (a place that is a corridor, by its words) */
const CORRIDOR_PLACE = /(?<![\p{L}])(?:corridors?|hallways?|passages?|passageways?)(?![\p{L}])/iu;
/** …THE SAME, WITHOUT "NOBODY ELSE" — for a place whose picture HAS somebody else in it (the review of S4, 2026-12-05). The
 *  twelfth film's room nine is drawn with the old patient lying in bed nine (its picture is told "Who else is in it, as the story
 *  describes them: THE OLD PATIENT IN BED NINE…"), and shots 1 to 5 and the gate's bed reads need her there; a crowded bar, a
 *  wedding, a dog by the fire are the story's too. Said, too, where the place's words were not given: "nobody else" is said only
 *  of a picture whose words were read and name nobody. */
export const CLOSED_BACK_BEHIND = "Behind the two is a near wall, a window, a curtain or a shut door to one side — never a corridor or an open doorway running away behind them.";
/** …and a corridor's. */
export const CLOSED_BACK_CORRIDOR_ACROSS = "They stand against one wall, framed across the corridor, not down it.";
/** …A HORROR PLACE DEALT "WALK" (the overfit audit's review, 2026-12-06 — §3.2. The owner: "millions of films … all realms". A
 *  walk's own staging has the way they came stretch away behind them, so the wall / corridor-across half is never said there —
 *  but the twelfth film's walker behind shot 6 stood in exactly that picture, so a horror walk keeps "nobody else" wherever
 *  closedBackFor would have said it: closedBackWalk. Any other genre is told none of this.) */
export const CLOSED_BACK_WALK = "Nobody else is anywhere in the picture — the way behind them is empty.";
/** (what a horror place dealt "walk" is told, from what closedBackFor said of it: "nobody else" only — "" when it named somebody) */
export const closedBackWalk = (back: string): string => (back === CLOSED_BACK || back === CLOSED_BACK_CORRIDOR ? CLOSED_BACK_WALK : "");
/** (a place in the open air or in a car — a forest clearing, a lake dock, a city street, a hospital parking lot: there is no near
 *  wall, window or shut door to stand the two against, and nothing is said. Read against A_ROOM by inTheOpen: "a cabin at the
 *  lake" is a cabin, "a narrow seaside hotel hallway" a hallway, "the porch outside the cabin" a porch.) */
const OPEN_AIR = /(?<![\p{L}])(?:outside|outdoors?|open\s+air|forests?|woods|woodlands?|clearings?|jungles?|fields?|meadows?|farms?|farmland|\p{L}*yards?|gardens?|parks?|parking|car\s+parks?|(?:empty|vacant)\s+lots?|streets?|roads?|roadsides?|highways?|motorways?|alleys?|alleyways?|lanes?|sidewalks?|pavements?|bridges?|rooftops?|roofs?|beach(?:es)?|shores?|shoreline|lakes?|lakeside|lakeshore|rivers?|riverbanks?|riverside|creeks?|ponds?|seas?|seaside|oceans?|docks?|piers?|jett(?:y|ies)|harbou?rs?|marinas?|boats?|canoes?|porch(?:es)?|patios?|campsites?|campgrounds?|campfires?|deserts?|mountains?|mountainside|hills?|hillsides?|cliffs?|cemeter(?:y|ies)|trails?|swamps?|marsh(?:es)?|bayous?|islands?|cars?|trucks?|vans?|taxis?|jeeps?|bus|buses)(?![\p{L}])/iu;
/** (a place that is a room, a building, a corridor — by its words) */
const A_ROOM = /(?<![\p{L}])(?:rooms?|bedrooms?|bathrooms?|kitchens?|cabins?|cottages?|houses?|homes?|apartments?|offices?|lobb(?:y|ies)|halls?|hallways?|corridors?|passages?|passageways?|stairwells?|staircases?|wards?|clinics?|labs?|laborator(?:y|ies)|librar(?:y|ies)|classrooms?|church(?:es)?|chapels?|attics?|basements?|cellars?|garages?|barns?|sheds?|stores?|shops?|bars?|pubs?|diners?|restaurants?|caf[eé]s?|motels?|hotels?|studios?|gyms?|theat(?:er|re)s?|cinemas?|elevators?|closets?|cells?|tents?|morgues?)(?![\p{L}])/iu;
/** (where a place's first phrase ends — "the corridor | outside room nine", "a cabin | at the lake", "room nine | , a dim…") */
const PLACE_HEAD_END = /[,;:(—–]|\s-\s|\s(?:at|in|on|by|near|beside|behind|below|beneath|above|under|outside|inside|over|of|with|off|along|across|beyond|facing|overlooking|next|from|to|where|that|which|for|during|after|before)(?=\s)/i;
/** (is a place in the open air? Its first phrase's LAST place-word decides — "a hospital parking lot", "the lake house" — and a
 *  phrase that leads with "outside"; a first phrase with none: the first place-word in all its words) */
function inTheOpen(where: string): boolean {
  const head = where.split(PLACE_HEAD_END)[0];
  if (/^\s*(?:(?:just|right)\s+)?(?:outside|outdoors|out\s+of\s+doors)(?![\p{L}])/iu.test(head)) return true;
  const last = (re: RegExp): number => { let at = -1; for (const m of head.matchAll(new RegExp(re.source, "giu"))) at = m.index ?? at; return at; };
  const o = last(OPEN_AIR), r = last(A_ROOM);
  if (o >= 0 || r >= 0) return o > r;
  const open = OPEN_AIR.exec(where), room = A_ROOM.exec(where);
  return !!open && (!room || open.index < room.index);
}
/** (somebody else in a place's words: withLooks' "Who else is in it…", alsoInPlace's animal, a person's word, a busy place) */
const OTHERS_SAID = /Who else is in it|Also in this place/i;
const BUSY_PLACE = /(?<![\p{L}])(?:crowds?|crowded|busy|bustling|packed|thronged|teeming|full\s+of|part(?:y|ies)|weddings?|receptions?|concerts?|festivals?|funerals?|ceremon(?:y|ies))(?![\p{L}])/iu;
const PERSON_SAID = /(?<![\p{L}])(?:m[ae]n|wom[ae]n|boys?|girls?|child|children|kids?|bab(?:y|ies)|toddlers?|teens?|teenagers?|persons?|people|strangers?|figures?|someone|somebody|everyone|everybody|others|crowds?|patients?|nurses?|doctors?|surgeons?|orderl(?:y|ies)|guards?|officers?|cops?|police(?:m[ae]n|wom[ae]n)?|soldiers?|priests?|nuns?|waiters?|waitress(?:es)?|bartenders?|clerks?|cashiers?|drivers?|teachers?|students?|workers?|staff|guests?|customers?|patrons?|diners?|passengers?|visitors?|tourists?|audiences?|congregations?|mourners?|dancers?|brides?|grooms?|mothers?|fathers?|moms?|mums?|dads?|grand(?:mother|father|ma|pa)s?|grann(?:y|ies)|sisters?|brothers?|sons?|daughters?|husbands?|wi(?:fe|ves)|aunts?|uncles?|cousins?|friends?|neighbou?rs?|colleagues?|coworkers?|managers?|owners?|landlords?|landlad(?:y|ies)|bosse?s?|receptionists?|janitors?|maids?|butlers?|chefs?|hosts?|hostess(?:es)?|creatures?|monsters?|ghosts?|demons?|zombies?|werewol(?:f|ves)|vampires?|witch(?:es)?)(?![\p{L}-])/giu;
/** ("the two nurses", "both nurses" — the two themselves) */
const THE_TWO_BEFORE = /(?<![\p{L}])(?:two|both|pair\s+of)\s+(?:[\p{L}'’-]+\s+){0,2}$/iu;
/** ("the nurses' station", "a patient room", "a children's bedroom" — a thing of theirs, never them; "the old patient's eyes" is
 *  her) */
const THEIRS_AFTER = /^(?:['’]s?\s+(?!(?:eyes?|face|faces|hands?|arms?|legs?|feet|foot|head|heads|body|bodies|mouth|lips|hair|shoulders?|fingers?|gaze|stare|wrists?|chest|back|voice|breath|breathing|figure|silhouette|shadow|gown)(?![\p{L}]))|\s+(?:rooms?|stations?|desks?|charts?|call|lounge|area|quarters|entrance|wing|bay|records?|files?|gowns?|uniforms?|badges?|cart|trolley|rails?|lists?)(?![\p{L}]))/iu;
/** (does a place's words put anybody but the two in its picture?) */
function othersInPlace(words: string): boolean {
  if (OTHERS_SAID.test(words) || BUSY_PLACE.test(words) || ANIMAL.test(words)) return true;
  for (const m of words.matchAll(PERSON_SAID)) {
    if (THE_TWO_BEFORE.test(words.slice(0, m.index)) || THEIRS_AFTER.test(words.slice((m.index ?? 0) + m[0].length))) continue;
    return true;
  }
  return false;
}
/** WHICH OF THEM a place's picture is told, by its WHERE — "" with ACTED_CLOSED_BACK=off, and "" for a place in the open air or
 *  in a car. `scene`: the words its picture is drawn from (film-dialogue.server.ts's `action` where `airSaid` is set — withLooks'
 *  "Who else is in it" with it; "" for a place drawn from its WHERE alone). "…and nobody else anywhere in the picture" is said only
 *  when those words were given and they, and the WHERE, name nobody but the two; else CLOSED_BACK_BEHIND (CLOSED_BACK_CORRIDOR_ACROSS).
 *  `others`: anybody the caller knows is in the picture besides (sceneParts.whoElse, the thing drawn in it: thingHere) — "" or
 *  false is nobody. */
export const closedBackFor = (where: unknown, env?: Record<string, string | undefined>, o: { scene?: unknown; others?: unknown } = {}): string => {
  if (!closedBackOn(env)) return "";
  const w = one(where);
  if (inTheOpen(w)) return "";
  const told = o.others === true || !!one(o.others);
  const alone = typeof o.scene === "string" && !told && !othersInPlace(`${w} ${one(o.scene)}`);
  return CORRIDOR_PLACE.test(w) ? (alone ? CLOSED_BACK_CORRIDOR : CLOSED_BACK_CORRIDOR_ACROSS) : alone ? CLOSED_BACK : CLOSED_BACK_BEHIND;
};

/* ---- what the script is held to: the readings ---- */

/** (a hold, a move — the beat the writer gave it) */
const holdShot = (s: { beat?: unknown } | null | undefined): boolean => one(s?.beat).toLowerCase() === "hold";
const moveShot = (s: { beat?: unknown } | null | undefined): boolean => one(s?.beat).toLowerCase() === "move";
/** (no person going anywhere, just before the verb — the eyes, a hand, the light, a sound: "her eyes move to the door", "the lights
 *  went out", "a chill runs down") */
const NOT_A_BODY = /(?<![\p{L}])(?:eyes?|gaze|glances?|looks?|stare|attention|eyeline|focus|hands?|fingers?|fingertips?|arms?|head|light|lights|lamp|bulbs?|tube|candle|flame|fire|power|signal|shadows?|beam|glow|camera|chill|cold|dread|fear|sound|sounds|noise|voice|hum|alarm|wind|draft|draught|breeze|air|silence|smoke|mist|fog|tears?|water|time|clock|hour|minutes?|note|page|paper|curtain|doors?|cart|trolley|wheelchair|thought|words?|news|call|monitor|radio|phone|screen|feed|static|line)\s+(?:[\p{L}-]+ly\s+|then\s+)?$/iu;
/** (the first match of `re` — a global one — that is somebody going somewhere: never a look, a hand, the light) */
const bodyGoes = (re: RegExp, text: string): string => {
  for (const m of text.matchAll(re)) if (!NOT_A_BODY.test(text.slice(0, m.index))) return m[0];
  return "";
};
/** (somebody LEAVES a place — never "leaves the note on the tray") */
const LEAVES_PLACE = String.raw`(?:leaves|leaving)(?=\s+(?:the\s+(?:[\p{L}'’-]+\s+)?(?:room|ward|station|corridor|hall|hallway|house|kitchen|office|building|place|cabin|chapel|apartment|flat|bedroom|basement|attic|garage|lobby|bar|cafe|shop|store)(?![\p{L}])|(?:through|out|for|without|together|alone|quietly|first)(?![\p{L}]))|\s*[.,;!?]|\s*$)`;
/** (…where to: "step quietly toward", "moves across", "comes back in") */
const TRAVEL_TO = String.raw`(?:(?:[\p{L}-]+ly|back|forward|alone|together|inside|outside)\s+){0,2}(?:in|into|inside|out|outside|toward|towards|to|forward|back|closer|away|up\s+to|over|through|across|along|down|past|around|off)(?![\p{L}])`;
/** SOMEBODY GOES SOMEWHERE in these words — walks, steps toward, crosses to, comes in, leaves — never a turn of the head, never a
 *  hand that moves */
const TRAVEL = new RegExp(String.raw`(?<![\p{L}])(?:walks?|walking|walked|cross(?:es|ing|ed)?\s+(?:to|toward|towards|over|back|into|the\s+(?!arms(?![\p{L}])))|(?:steps?|stepping|stepped|moves?|moving|moved|goes|going|went|heads?|heading|headed|comes?|coming|came|runs?|running|ran|edges?|edging|edged|backs?|backing|backed)\s+${TRAVEL_TO}|hurries|hurrying|hurried|rush(?:es|ing|ed)|approach(?:es|ing|ed)?|paces|pacing|paced|wanders?|wandering|wandered|retreats?|retreating|retreated|creeps?|creeping|crept|tiptoeing|tiptoed|strides?|striding|strode|march(?:es|ing|ed)|arrives?|arriving|arrived|exits|exiting|exited|enters?(?!\s+(?:(?:the|her|his|their)\s+)?(?:[\p{L}-]+\s+)?(?:code|vitals|numbers?|data|dose|time|password|readings?|notes?|details)(?![\p{L}]))|entering|entered|${LEAVES_PLACE}|(?:makes?|making|made)\s+(?:her|his|their)\s+way)(?![\p{L}-])`, "giu");
/** SOMEBODY COMES IN — enters, arrives, steps / walks / hurries in (arrivesIn's own verbs, ARRIVE_VERB, said of anybody), and with a
 *  word or two of how between: "steps fully into the room" (the writer lab's nurse-13g, shot 10) */
const WALK_IN = new RegExp(String.raw`(?<![\p{L}])(?:${ARRIVE_VERB}|(?:steps?|stepping|stepped|comes?|coming|came|walks?|walking|walked|hurries|hurrying|hurried|rushes|rushing|rushed|bursts?|bursting|slips?|slipping|slipped)\s+(?:[\p{L}-]+ly\s+){1,2}(?:in(?![\p{L}])(?!\s+(?:close|closer|a|an)(?![\p{L}]))|inside|into(?!\s+(?:view|(?:the|her|his|their)\s+(?:[\p{L}'’-]+\s+){0,2}(?:light|beam|glow|shadows?|chair|seat|pocket)(?![\p{L}])))))(?![\p{L}])`, "giu");
/** …or opens the door and steps in: "ease the door open and step quietly toward bed nine" — the twelfth film's shot 1; "ease open the
 *  door of room nine, Jamal wheeling the medication cart slowly inside" — the writer lab's "The Corner Keeps Her", shot 1 */
const DOOR_IN = new RegExp(String.raw`(?<![\p{L}])(?:eas(?:e|es|ing|ed)|push(?:es|ing|ed)?|open(?:s|ing|ed)?|swing(?:s|ing)?|swung|nudg(?:e|es|ing|ed)|shoulder(?:s|ing|ed)?)\s+(?:open\s+(?:the|a|her|his|their)\s+(?:[\p{L}'’-]+\s+){0,2}?doors?(?![\p{L}])|(?:(?:the|a|her|his|their)\s+)?(?:[\p{L}'’-]+\s+){0,2}?doors?\s+(?:open|wider|wide)(?![\p{L}]))[^.;!?]{0,80}?(?:(?<![\p{L}])(?:and|then|to|as)\s+(?:(?:they|she|he|both|together)\s+)?(?:[\p{L}-]+ly\s+)?(?:steps?|stepping|walks?|walking|moves?|moving|slips?|slipping|edges?|edging|creeps?|creeping|comes?|coming|goes|going|tiptoes?|tiptoeing|heads?|heading|enters?|entering|hurries|hurrying)(?![\p{L}])|(?<![\p{L}])(?:wheel(?:s|ing|ed)?|push(?:es|ing|ed)?|roll(?:s|ing|ed)?|carr(?:y|ies|ying|ied))\s+(?:[\p{L}'’-]+\s+){0,4}?(?:in|inside|into)(?![\p{L}])|(?<![\p{L}])(?<!(?:look|looks|looking|peer|peers|peering|peek|peeks|peeking|glance|glances|glancing|see|sees|stare|stares|staring)\s+)(?:inside|in)(?=\s*[.,;!?]|\s*$))`, "giu");
/** SOMEBODY GOES OUT — leaves, walks / hurries / slips out, away or off, heads for the door, steps toward the door (never "steps
 *  away from the bed") */
const WALK_OUT = new RegExp(String.raw`(?<![\p{L}])(?:${LEAVES_PLACE}|exits|exiting|exited|(?:steps?|stepping|stepped|walks?|walking|walked|moves?|moving|moved|heads?|heading|headed|goes|going|went|edges?|edging|edged|backs?|backing|backed|cross(?:es|ing|ed)?)\s+(?:(?:[\p{L}-]+ly|together|back|alone)\s+){0,2}(?:toward|towards|to)\s+(?:the|a)\s+(?:[\p{L}'’-]+\s+){0,2}?(?:doors?|doorway|exit)(?![\p{L}])|(?:goes|going|went|walks?|walking|walked|steps?|stepping|stepped|slips?|slipping|slipped|hurries|hurrying|hurried|rushes|rushing|rushed|runs?|running|ran|backs?|backing|backed|heads?|heading|headed|${OFF_VERBS})\s+(?:back\s+|quickly\s+|slowly\s+|quietly\s+)?(?:out|away|off)(?![\p{L}])(?!\s+from\s+(?:the|her|his|their)\s+(?:[\p{L}'’-]+\s+)?(?:bed|desk|table|window|counter|chair|door|wall|monitor|corner|note|body|edge|light|rail|sink|stove|glass|screen|cot|crib)(?![\p{L}]))|(?:heads?|heading|headed|makes?|making|made|bolts?|bolting|dash(?:es|ing)|sprints?|sprinting|races?|racing|runs?|running|hurries|hurrying|rushes|rushing)\s+(?:a\s+(?:run|dash|break|beeline)\s+)?for\s+(?:the|a)\s+(?:[\p{L}'’-]+\s+){0,2}?(?:doors?|doorway|exit|stairs|stairwell|lifts?|elevators?|street|car|corridor|hallway)(?![\p{L}])|(?:is|was|are|were)\s+gone\s+(?:through|out|down|off)(?![\p{L}]))`, "giu");
/** …or a door swings shut behind them: "The door swings shut behind Valentina and Jamal" — the twelfth film's shot 5 */
const DOOR_BEHIND = new RegExp(String.raw`(?<![\p{L}])doors?\s+(?:[\p{L}'’-]+\s+){0,3}?(?:swings?|swung|swinging|clicks?|clicking|clicked|closes?|closing|closed|shuts?|shutting|slams?|slamming|slammed|falls?|fell|thuds?|eases?|eased|sighs?|sighed|bangs?|banged|drifts?|drifted|thumps?)\s+(?:[\p{L}'’-]+\s+){0,2}?behind\s+(?!(?:the|a|an)(?![\p{L}]))|(?<![\p{L}])(?:pulls?|pulling|pulled|shuts?|shutting|closes?|closing|closed|eases?|easing|eased|slams?|slamming|slammed|draws?|drawing|drew|swings?|swung)\s+(?:the|a)\s+(?:[\p{L}'’-]+\s+)?doors?\s+(?:[\p{L}'’-]+\s+){0,2}?behind\s+(?!(?:the|a|an)(?![\p{L}]))`, "giu");
/** IS SOMEBODY SEEN TO COME IN OR GO OUT in these words — and the words that say it. null: nobody. */
export function walkSeen(visual: unknown): { way: "in" | "out"; said: string } | null {
  const v = one(visual);
  if (!v) return null;
  const behind = bodyGoes(DOOR_BEHIND, v);
  if (behind) return { way: "out", said: behind };
  const door = bodyGoes(DOOR_IN, v);
  if (door) return { way: "in", said: door };
  const inn = bodyGoes(WALK_IN, v);
  if (inn) return { way: "in", said: inn };
  const out = bodyGoes(WALK_OUT, v);
  return out ? { way: "out", said: out } : null;
}
/** HOLD_MOVES — the holds whose VISUAL moves somebody (a walk in or out, a step, a crossing): the twelfth film's shots 1 and 5. 0-based. */
export function holdMovesRead(s: ReadonlyArray<HeldScene | null | undefined>): Array<{ i: number; said: string }> {
  const out: Array<{ i: number; said: string }> = [];
  s.forEach((x, i) => {
    if (!holdShot(x)) return;
    const v = one(x?.visual);
    const said = walkSeen(v)?.said || bodyGoes(TRAVEL, v);
    if (said) out.push({ i, said });
  });
  return out;
}
/** WALK — the shots in which somebody is seen to come in or go out: never an insert (nobody is in it), a "move" (it IS a walk away,
 *  and ends its place), or a horror film's last shot (its ending is R3's). The twelfth film's shots 1, 5 and 12. 0-based. */
export function walkRead(s: ReadonlyArray<HeldScene | null | undefined>, o: { plain?: boolean } = {}): Array<{ i: number; way: "in" | "out"; said: string }> {
  const n = s.length;
  const out: Array<{ i: number; way: "in" | "out"; said: string }> = [];
  s.forEach((x, i) => {
    if (insertShot(x) || moveShot(x) || (!o.plain && i === n - 1)) return;
    const w = walkSeen(x?.visual);
    if (w) out.push({ i, ...w });
  });
  return out;
}

/** THE THINGS PLACED holds — carried things and devices (SHOT-GATE-DESIGN.md, W2), as their words say them */
const PLACED_WORDS = String.raw`monitors?|screens?|radios?|walkie-talkies?|walkies?|phones?|cellphones?|telephones?|receivers?|handsets?|clocks?|watch(?:es)?|wristwatch(?:es)?|notes?|letters?|papers?|cloths?|towels?|charts?|clipboards?|folders?|tablets?|lamps?|torch(?:es)?|flashlights?|keys?|cups?|mugs?|trays?`;
const PLACED_THING = new RegExp(String.raw`(?<![\p{L}-])(?:${PLACED_WORDS})(?![\p{L}-])`, "giu");
/** (one name for a thing however it is said: "walkie-talkies" → "walkie", "a mug" → "cup", "the flashlight" → "torch", the receiver
 *  → "phone"; a note, a letter, a paper are one sheet of paper — "Valentina reads the note again … the paper shakes", the writer
 *  lab's nurse-13, shot 9) */
const placedKey = (w: string): string => {
  const x = w.toLowerCase();
  if (x.startsWith("walkie")) return "walkie";
  if (/phones?$|^receivers?$|^handsets?$/.test(x)) return "phone";
  if (/^(?:notes?|letters?|papers?)$/.test(x)) return "paper";
  if (/^(?:torch|flashlight)/.test(x)) return "torch";
  if (/^(?:cup|mug)/.test(x)) return "cup";
  if (x.includes("watch")) return "watch";
  return x.endsWith("s") ? x.slice(0, -1) : x;
};
/** (every thing these words have, however said — what a place's first shot, its WHERE and its inserts bring) */
const thingsAny = (text: unknown): string[] => [...one(text).matchAll(PLACED_THING)].map((m) => placedKey(m[0]));
/** (the word before a thing that makes it one: "the", "her", somebody's) */
const THING_LEAD = /^(?:the|a|an|her|his|their|its|this|that|these|those|one|another|my|your|our|some|each|every|no)$/i;
/** (…and the words that end the run of words before it — a verb's subject, a joining word) */
const NOT_A_MODIFIER = /^(?:and|or|but|nor|while|as|then|than|when|where|who|whom|which|that|with|without|to|of|on|in|at|by|for|from|into|onto|beside|behind|under|over|near|past|is|are|was|were|be|been|being|has|have|had|does|do|did|it|she|he|they|them|him|we|you|i|not|never)$/i;
/** THE CARRIED THINGS THESE WORDS NAME AS THINGS — "the monitor", "her radio", "Jamal's watch", "a folded note" — never a verb ("Jamal
 *  notes the numbers", "she watches him"): a lead word ("the", "her", somebody's) with at most three plain words between. */
function thingsNamed(text: unknown): Array<{ key: string; word: string; at: number }> {
  const t = one(text);
  const out: Array<{ key: string; word: string; at: number }> = [];
  for (const m of t.matchAll(PLACED_THING)) {
    const before = t.slice(0, m.index).split(/\s+/).filter(Boolean);
    let ok = false;
    for (let k = before.length - 1, used = 0; k >= 0 && used <= 3; k--, used++) {
      const w = before[k];
      if (/[^\p{L}'’-]$/u.test(w)) break;
      const bare = w.replace(/^[^\p{L}]+/u, "");
      if (THING_LEAD.test(bare) || /^[\p{L}-]+['’]s$/u.test(bare)) { ok = true; break; }
      if (NOT_A_MODIFIER.test(bare) || /^\p{Lu}/u.test(bare)) break;
    }
    if (ok) out.push({ key: placedKey(m[0]), word: m[0].toLowerCase(), at: m.index ?? 0 });
  }
  return out;
}
/** (a thing FOUND in its own sentence is the story's, never from nowhere: "a folded note slides into view beneath it" — the eleventh
 *  film's shot 8, the find the film turns on) */
const FOUND_SAID = /(?<![\p{L}])(?:finds?|finding|found|discover(?:s|ed|ing)?|uncover(?:s|ed|ing)?|reveal(?:s|ed|ing)?|into\s+view|from\s+under|out\s+from|beneath|underneath|under\s+(?:the|her|his|its)\s+(?:pillow|mattress|sheets?|blanket|bed|door|chair)|tucked|hidden|turns?\s+up|pulls?\s+(?:out|free)|draws?\s+out|slips?\s+out)(?![\p{L}])/iu;
const sentenceAt = (text: string, at: number): string => {
  const a = Math.max(text.lastIndexOf(".", at), text.lastIndexOf(";", at), text.lastIndexOf("!", at), text.lastIndexOf("?", at));
  const ends = [".", ";", "!", "?"].map((c) => text.indexOf(c, at)).filter((k) => k >= 0);
  return text.slice(a + 1, ends.length ? Math.min(...ends) : text.length);
};
/** PLACED — in each visit to a place (a run of shots with one WHERE), a shot after its first that names a carried thing or a device
 *  (PLACED_WORDS) its first shot's VISUAL, its WHERE, or an insert there before it never had. Never an insert itself: it SHOWS its
 *  thing. The twelfth film: the monitor (2, 3), the radio (9). 0-based: `first` is the visit's first shot. */
export function placedRead(s: ReadonlyArray<HeldScene | null | undefined>): Array<{ i: number; word: string; first: number }> {
  const wh = placesOf(s);
  const hits: Array<{ i: number; word: string; first: number }> = [];
  let v = 0;
  let known = new Set<string>();
  for (let i = 0; i < s.length; i++) {
    if (i === 0 || wh[i] !== wh[i - 1]) { v = i; known = new Set(thingsAny(`${one(s[i]?.visual)} . ${one(s[i]?.thing)} . ${wh[i]}`)); continue; }
    if (insertShot(s[i])) { for (const k of thingsAny(`${one(s[i]?.visual)} . ${one(s[i]?.thing)}`)) known.add(k); continue; }
    const said = new Set<string>();
    const words = one(s[i]?.visual);
    for (const t of thingsNamed(words)) {
      if (known.has(t.key) || said.has(t.key)) continue;
      if (FOUND_SAID.test(sentenceAt(words, t.at))) { known.add(t.key); continue; }
      said.add(t.key);
      hits.push({ i, word: t.word, first: v });
    }
  }
  return hits;
}

/** (a device that could carry the news, what it does, and what news is) */
const NEWS_DEVICE = String.raw`(?:radios?|walkie-talkies?|walkies?|phones?|cellphones?|telephones?|pagers?|intercoms?|monitors?|screens?|feeds?|tablets?|laptops?|televisions?|tvs?|cctv|speakers?|texts?|messages?)`;
const NEWS_CARRY = String.raw`(?:crackl(?:es|ing|ed)|buzz(?:es|ing|ed)|beep(?:s|ing|ed)|flash(?:es|ing|ed)|show(?:s|ing|ed)|display(?:s|ing|ed)|reads|reading|lights?\s+up|lit\s+up|rings?|ringing|says|saying|said|reports?|reporting|announc(?:es|ing|ed)|blar(?:es|ing|ed)|chim(?:es|ing|ed)|pings?|pinging|pinged|vibrat(?:es|ing|ed)|carr(?:ies|ying|ied)|comes?\s+(?:through|over|in)|pops?\s+up|goes\s+off)`;
const NEWS_WHAT = String.raw`(?:alerts?|alarms?|news|messages?|texts?|calls?|warnings?|codes?|emergenc(?:y|ies)|pages?|reports?|empty|missing|gone|nobody|no\s+one|vanished|moving|movement|figure|shape|flat\s*lines?|flatlin(?:es|ing|ed))`;
/** A SCREEN, A MONITOR, A RADIO OR A PHONE CARRIES THE NEWS — "her radio … crackles with a bed-nine alert", "the monitor feed is showing
 *  the bed completely empty", "an alert flashes on the monitor" (never the numbers read off a monitor) */
const NEWS_ON: readonly RegExp[] = [
  new RegExp(String.raw`(?<![\p{L}])${NEWS_DEVICE}(?![\p{L}])[^.;!?]{0,60}?(?<![\p{L}])${NEWS_CARRY}(?![\p{L}])[^.;!?]{0,60}?(?<![\p{L}])${NEWS_WHAT}(?![\p{L}])`, "iu"),
  new RegExp(String.raw`(?<![\p{L}])${NEWS_WHAT}(?![\p{L}])[^.;!?]{0,40}?(?<![\p{L}])${NEWS_CARRY}(?![\p{L}])[^.;!?]{0,25}?(?<![\p{L}])(?:on|over|through|from|across|in)\s+(?:the|a|an|her|his|their)\s+(?:[\p{L}'’-]+\s+)?${NEWS_DEVICE}(?![\p{L}])`, "iu"),
];
/** NEWS_SAID — the shots (never an insert) whose VISUAL or line has a device carry the news: the twelfth film's shot 9. 0-based. */
export function newsRead(s: ReadonlyArray<HeldScene | null | undefined>): Array<{ i: number; said: string }> {
  const out: Array<{ i: number; said: string }> = [];
  s.forEach((x, i) => {
    if (insertShot(x)) return;
    for (const text of [one(x?.visual), lineOfCaption(x?.caption)]) {
      const m = NEWS_ON.map((re) => re.exec(text)?.[0] || "").find(Boolean);
      if (m) { out.push({ i, said: m }); return; }
    }
  });
  return out;
}

/** THE REVEAL'S SPOT, in the order it is looked for in the reveal's VISUAL */
const REVEAL_SPOTS: ReadonlyArray<[string, string]> = [
  ["corner", String.raw`corners?`],
  ["doorway", String.raw`doorways?|thresholds?`],
  ["window", String.raw`windows?`],
  ["end of the corridor", String.raw`end\s+of\s+the\s+(?:[\p{L}'’-]+\s+)?(?:corridor|hall|hallway|ward|passage|passageway)`],
  ["stairs", String.raw`stairs|stairwell|staircase|landing`],
  ["closet", String.raw`closets?|wardrobes?|cupboards?`],
  ["curtain", String.raw`curtains?`],
  ["door", String.raw`doors?`],
];
const EMPTY_WORD = String.raw`(?:empty|bare|vacant|deserted|unoccupied)`;
/** IS THE SPOT SEEN EMPTY in these words — "the empty corner", "the dark corner stands empty", "the corner opposite — empty", "nothing
 *  in the corner", "the corner holds nothing" (never "the empty bed … the dark corner": the empty thing must be the spot) */
function spotEmpty(text: unknown, spot: string): boolean {
  const t = one(text);
  if (!t) return false;
  const S = `(?:${spot})`;
  return [
    String.raw`(?<![\p{L}])${EMPTY_WORD}\s+(?:[\p{L}'’-]+\s+){0,2}?${S}(?![\p{L}])`,
    String.raw`(?<![\p{L}])${S}\s+(?:[\p{L}'’-]+\s+){0,4}?(?:is|stands?|standing|lies|lying|sits?|sitting|remains?|stays?|looks?|seems?|left|still)\s+(?:still\s+|completely\s+|quite\s+|utterly\s+|perfectly\s+)?${EMPTY_WORD}(?![\p{L}])`,
    String.raw`(?<![\p{L}])${S}(?:\s+[\p{L}'’-]+){0,3}\s*(?:,|—|–)\s*(?:still\s+|completely\s+|quite\s+)?${EMPTY_WORD}(?![\p{L}])`,
    String.raw`(?<![\p{L}])(?:nothing|nobody|no\s+one|no-one)\s+(?:is\s+|stands?\s+|there\s+|at\s+all\s+)?(?:in|at|by|inside)\s+(?:the|that|this|its|her|his|their)\s+(?:[\p{L}'’-]+\s+){0,2}?${S}(?![\p{L}])`,
    String.raw`(?<![\p{L}])${S}\s+(?:[\p{L}'’-]+\s+){0,3}?(?:holds?|has|shows?)\s+(?:nothing|nobody|no\s+one)(?![\p{L}])`,
  ].some((r) => new RegExp(r, "iu").test(t));
}
/** REVEAL_SET — a horror film's reveal (its last shot: "beat" "reveal", or a VISUAL that shows its figure), the spot it puts the
 *  figure in (REVEAL_SPOTS), and whether an earlier shot of the same place shows that spot EMPTY (`set`, else -1). `target`: the shot
 *  the one rewrite is asked to show it in — the place's latest hold before the reveal, else its latest shot that is no insert (-1:
 *  none). The twelfth film: the reveal is shot 13, in "the dark corner"; no shot of room nine shows it empty; its shot 5 is asked.
 *  null: no reveal, or no spot named. 0-based. */
export function revealSetRead(s: ReadonlyArray<HeldScene | null | undefined>, o: { figure?: unknown } = {}): { reveal: number; spot: string; set: number; target: number } | null {
  const n = s.length;
  if (n < 3) return null;
  const last = n - 1;
  const v = one(s[last]?.visual);
  const fig = noFigure(o.figure) ? "" : one(o.figure);
  if (one(s[last]?.beat).toLowerCase() !== "reveal" && !(fig && figureSeenIn(v, fig))) return null;
  const spot = REVEAL_SPOTS.find(([, re]) => new RegExp(String.raw`(?<![\p{L}])(?:${re})(?![\p{L}])`, "iu").test(v));
  if (!spot) return null;
  const wh = placesOf(s);
  const here = shots(0, last).filter((j) => wh[j] === wh[last]);
  if (!here.length) return null;
  const set = here.find((j) => spotEmpty(`${one(s[j]?.visual)} . ${one(s[j]?.thing)}`, spot[1])) ?? -1;
  const holds = here.filter((j) => holdShot(s[j]));
  const others = here.filter((j) => !insertShot(s[j]));
  const target = holds.length ? holds[holds.length - 1] : others.length ? others[others.length - 1] : -1;
  return { reveal: last, spot: spot[0], set, target };
}

/** (a line that says where somebody is going — "I'll check the supply room", "I'm going to get help", "Go find the doctor") */
const GOING_SAID = /(?<![\p{L}])(?:(?:i['’]m|i\s+am|we['’]re|we\s+are|she['’]s|he['’]s)\s+(?:just\s+)?(?:going|heading|off|popping|running|stepping|nipping)\s+(?:to|back|down|up|out|over|for|outside|across|after)(?![\p{L}])|(?:i['’]ll|i\s+will|we['’]ll|let\s+me)\s+(?:just\s+)?(?:go|head|run|check|look|see|get|fetch|find|call|grab|stall|be\s+(?:right\s+)?back)(?![\p{L}])|go\s+(?:and\s+)?(?:check|get|find|fetch|call|see|look)(?![\p{L}]))/iu;
/** EXIT, ON A CUT (exitFaults with `cut` — ACTED_ON_A_CUT): the going is SAID, never walked — a line from the other's last shot to the
 *  stretch's first that says where they are going holds it; else the last shot there with a line (that shot, when it has one) is
 *  asked to say it, and the other is not seen leaving. */
function exitCut(s: ReadonlyArray<HeldScene | null | undefined>, o: { last: number; from: number; other: string; why: string }): HeldFault[] {
  if (shots(o.last, o.from + 1).some((i) => GOING_SAID.test(lineOfCaption(s[i]?.caption)))) return [];
  const wh = placesOf(s);
  let v = o.last;
  while (v > 0 && wh[v - 1] === wh[o.last]) v--;
  const spoken = shots(v, o.last + 1).filter((i) => !!lineOfCaption(s[i]?.caption));
  const t = lineOfCaption(s[o.last]?.caption) ? o.last : spoken.length ? spoken[spoken.length - 1] : o.last;
  return [{ rule: "EXIT", shots: [t], why: o.why, ask: `· ${o.other} LEAVES UNSEEN — ${o.why}. Nobody is ever seen walking out: a going is SAID, and then it is a cut. REWRITE shot ${t + 1} so that its line says where ${o.other} is going, in a few plain words — ${o.other}'s own when the line is ${o.other}'s ("I'll be right back."), else said to ${o.other} ("Go get the others.") — and ${o.other} is not seen leaving: its VISUAL keeps ${o.other} where the shot before left them, and the shots after it are without ${o.other}. It keeps its WHERE and its speaker, and its line stays about as long.` }];
}

/** THE SHOT GATE'S WRITER RULES, held (heldFaults' `every.simple`) — each with what the one rewrite is told (`ask`), in SIMPLE_RULES'
 *  order. `figure`: the film's own (REVEAL_SET); `plain`: a film that is not horror (no REVEAL_SET; its last shot is held to WALK).
 *  0-based; [] when all hold. */
export function simpleFaults(s: ReadonlyArray<HeldScene | null | undefined>, o: SimpleRules & { people?: ReadonlyArray<string | null | undefined> | null; figure?: unknown; plain?: boolean } = {}): HeldFault[] {
  const out: HeldFault[] = [];
  if (s.length < 2) return out;
  const q = (x: string): string => noQuotes(one(x)).slice(0, 70);
  const each = (at: number[], one1: string, many: string): string => (at.length > 1 ? many : one1);
  if (o.stillHolds) {
    const h = holdMovesRead(s);
    if (h.length) {
      const at = h.map((x) => x.i);
      const why = h.map((x) => `shot ${x.i + 1} is a hold, and in it "${q(x.said)}"`).join("; ");
      const example = HOLD_EXAMPLE_STILL.slice(0, HOLD_EXAMPLE_STILL.indexOf(")") + 1);
      out.push({ rule: "HOLD_MOVES", shots: at, why, ask: `· A HOLD MOVES SOMEBODY — ${why}. A hold never moves anybody in, out of or across the place — the video engine cannot walk them there: the shot freezes, or the next one starts back where this one began. REWRITE ${each(at, "that hold", "each such hold")} so that they stay where the shot before left them (in the film's first shot: where they are in the next) and ONE small thing is done where they stand ${example}. It stays a "hold" with no line, and keeps its WHERE and its "secs".` });
    }
  }
  if (o.placed) {
    const p = placedRead(s);
    if (p.length) {
      const at = [...new Set(p.map((x) => x.i))];
      const why = p.map((x) => `shot ${x.i + 1} brings in the ${x.word} — shot ${x.first + 1}, the first in "${placeNamed(s[x.first]?.where || "").name || "that place"}", never had it`).join("; ");
      out.push({ rule: "PLACED", shots: at, why, ask: `· A THING COMES FROM NOWHERE — ${why}. The engine draws each place ONCE, from its first shot, so a thing that shot never had appears out of nowhere: REWRITE ${each(at, "that shot", "each such shot")} WITHOUT it — its VISUAL does what the shot needs with what is already there (the two, the place, what its first shot or an insert there showed). It keeps its WHERE and its speaker, and its line stays about as long.` });
    }
  }
  if (o.cut) {
    const w = walkRead(s, { plain: o.plain });
    if (w.length) {
      const at = w.map((x) => x.i);
      const why = w.map((x) => `shot ${x.i + 1}: "${q(x.said)}" (${x.way === "in" ? "a way in" : "a way out"})`).join("; ");
      out.push({ rule: "WALK", shots: at, why, ask: `· SOMEBODY IS SEEN TO COME IN OR GO OUT — ${why}. Nobody is ever seen walking into or out of a place, and no door swings shut behind anybody: an arrival is a CUT to them already there, and a going is SAID in a line — the shots after it are without them. REWRITE ${each(at, "that shot", "each such shot")} so that its VISUAL has everybody already where they are from its first moment, doing what the shot needs from there. It keeps its WHERE and its speaker, and its line stays about as long.` });
    }
  }
  if (o.revealSet && !o.plain) {
    const r = revealSetRead(s, { figure: o.figure });
    if (r && r.set < 0 && r.target >= 0) {
      const fig = noFigure(o.figure) ? "" : one(o.figure);
      const why = `shot ${r.reveal + 1} shows ${fig || "the figure"} at the ${r.spot}, and no earlier shot of "${placeNamed(s[r.reveal]?.where || "").name || "that place"}" shows the ${r.spot} empty`;
      out.push({ rule: "REVEAL_SET", shots: [r.target], why, ask: `· THE ${r.spot.toUpperCase()} IS NEVER SEEN EMPTY — ${why}. A reveal frightens only when we have already looked at that very spot and seen nothing there: REWRITE shot ${r.target + 1} so that its VISUAL also shows the ${r.spot} — EMPTY, nothing and nobody in it — taken in by the two, or by the picture itself. It keeps its WHERE, its beat, its speaker and its line.` });
    }
  }
  if (o.newsSaid) {
    const nw = newsRead(s);
    if (nw.length) {
      const at = nw.map((x) => x.i);
      const why = nw.map((x) => `shot ${x.i + 1}: "${q(x.said)}"`).join("; ");
      out.push({ rule: "NEWS_SAID", shots: at, why, ask: `· THE NEWS COMES THROUGH A SCREEN OR A RADIO — ${why}. In this film no screen, monitor, radio, phone or walkie-talkie carries what happens: REWRITE ${each(at, "that shot", "each such shot")} so that the news is HEARD — an alarm, a sound from out of sight — and SAID by one of the two in their own words; its VISUAL has them hear it and turn to it, with no screen, monitor, radio or phone in it. It keeps its WHERE and its speaker, and its line stays about as long.` });
    }
  }
  return out;
}

/* THE ROOM AFTER ITS LIGHT GOES OUT (2026-12-17 — the owner's Christmas-basement film: "the lightbulb breaks" was written, and
 * every shot after it was filmed from the place's LIT picture — the bulb shone on). The shot whose own words break or kill the
 * light films the moment itself, from the lit picture; every LATER shot set in the same place, until a shot's words bring the
 * light back, starts from that picture darkened (lightsOutGrade — film-dialogue.server.ts). Read from the shots' VISUALS, any
 * place, any film. ACTED_LIGHTS_OUT=off: as before. */
// (round 32: "the bare bulb hanging on its cord from a ceiling joist above the foot of the basement stairs, bursting in sparks" —
//  the bulb named with WHAT HOLDS IT, as the writer is now told, sits 80 letters from its verb, and "bursting" was no word here)
const LIGHT_DIES = /\b(?:bulb|light|lights|lamp|lamps|fluorescent|tube|power)\b[^.;!?]{0,120}\b(?:bursting|popping|shattering|exploding|breaking|blowing out|dying|flickering out|going dark|bursts?|burst|pops?|popped|blows?|blew|blown|shatters?|shattered|explodes?|exploded|breaks?|broke|broken|dies|died|goes out|went out|cuts? out|cut out|fails?|failed|flickers? out|snaps? off|goes dark|went dark)\b|\b(?:blackout|plunged into (?:darkness|dark|black)|pitch[- ]black|the room goes dark|everything goes dark|darkness swallows)\b/i;
const LIGHT_BACK = /\b(?:(?:the )?(?:lights?|lamps?|bulb) (?:come|comes|came|flicker|flickers|flickered|blink|blinks) (?:back )?on|power (?:comes|came) back|(?:pulls|tugs|yanks|pulled|tugged|yanked) (?:on )?(?:the|a) (?:pull-?)?(?:chain|cord|string)|(?:flips|flicks|hits|flipped|flicked) (?:the|a) (?:wall )?switch|(?:switches|flips|turns|switched|flipped|turned) (?:on )?(?:the|a) (?:light|lamp)(?: on)?)\b/i; // (a flashlight or a phone torch is a light in the dark, not the room lit again)
// a shot that says it is still dark — after the light has died somewhere in the film, whatever the writer called the place
const STILL_DARK = /\b(?:in the dark left by|blown bulb|dead bulb|near-black|near black|pitch[- ](?:black|dark)|unlit|in the darkness|in the dark\b)/i;
/** Does this VISUAL say the light dies here? (round 28: the bulb broke in the film's LAST shot, which no later shot marked) */
export const lightDies = (v: string): boolean => LIGHT_DIES.test(String(v || ""));
export function lightsOutShots(o: { visuals: ReadonlyArray<string | null | undefined>; places: ReadonlyArray<string>; env?: Record<string, string | undefined> }): Set<number> {
  const out = new Set<number>();
  if ((o.env ?? process.env).ACTED_LIGHTS_OUT === "off") return out;
  let dark = "";
  let died = false;
  for (let i = 0; i < o.places.length; i++) {
    const v = String(o.visuals[i] || "");
    if (dark && o.places[i] !== dark) dark = "";
    if (!dark && died && STILL_DARK.test(v) && !LIGHT_BACK.test(v)) dark = o.places[i];
    if (dark && LIGHT_BACK.test(v)) dark = "";
    if (dark) out.add(i);
    if (!dark && LIGHT_DIES.test(v)) { dark = o.places[i]; died = true; }
  }
  return out;
}
/** ffmpeg's picture of the same room with its own light gone: much darker, colder, the brightest spots pulled down hardest — a
 *  room lit only by what spills in from elsewhere. */
export const LIGHTS_OUT_GRADE = "eq=gamma=0.62:brightness=-0.10:saturation=0.70,colorbalance=bs=0.06:bm=0.04:rh=-0.04,curves=all='0/0 0.5/0.2 1/0.34',vignette=PI/4"; // (12-18: highlights clamped — a ceiling fixture still glowed in the darkened picture and Kling lit the room from it)
