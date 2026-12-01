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
import { CAMERA_IS_DEALT, LINE_IN_EVERY_SHOT, LINE_IN_EVERY_SHOT_BUT_THE_LAST, TWO_ALWAYS, clipEvent, silentRules, wordless, type ClipNotes } from "./acted-staging.ts";
import { figureIn, storyIsLow } from "./acted-staging.ts";
import { fitClipPrompt, type ClipRules } from "./clip-prompt.ts";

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
export function fillBeats(secs: ReadonlyArray<number>, scenes: ReadonlyArray<BeatScene | null | undefined>, target?: number): number[] {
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
    return {
      ...plain, beat: kind,
      ...(who.length ? { who } : {}),
      ...(Number.isFinite(asked) && asked > 0 ? { secs: Math.max(lim.min, Math.min(lim.max, asked)) } : {}),
      ...(kind === "insert" ? { thing: noQuotes(one(s.thing)).slice(0, 90), ...(readsOf(s.reads) ? { reads: readsOf(s.reads) } : {}) } : {}),
      ...button,
    } as T;
  });
  return { scenes: out, notes };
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
export function insertRests(hand: boolean): string {
  return hand
    ? "The thing is IN that hand, held close to the camera — and the hand comes from a real arm at the edge of the frame; nothing floats."
    : "The thing is WHERE IT BELONGS in this place — fixed to, hanging against or lying on a real surface of the room of reference image 1 (a wall clock is mounted flat on the wall, its whole back against the wall; a note lies on the desk or the sheet; a phone lies on the table) — and this is a close shot OF THAT SURFACE with the thing on it: the wall, desk or bed it is on fills the frame behind and around it. It never floats in the air, never hangs in front of the room attached to nothing, and is never pasted over a wide view of the place.";
}
/** …and its look — one image, one question; the picture passes unless the answer is a plain NO (lookSaysYes). */
export const insertRestsAsk =
  "Look at the main object of this close-up. Is it attached to or resting on something real — mounted against a wall, lying or standing on a surface, or held in a hand? Answer NO if it floats in mid-air, hangs in front of the room attached to nothing, or looks pasted over a wide view of a room. Answer YES or NO and nothing else.";
/** THE PICTURE OF AN INSERT — an edit-from-reference on the story's picture model (image-generation → renderDrawnShot):
 *  reference 1 is the PLACE'S OWN PICTURE as it now is, so the light, the colours and the room are the film's; when the
 *  film has shown this thing before, reference 2 is that first picture of it, so it is the same object (and only what
 *  it reads may have changed). Nobody is in it — but for the one hand that holds it, when the words give it a hand. */
export function insertPicture(o: { thing: string; where?: string | null; visual?: string | null; reads?: string | null; motif?: boolean; hand?: boolean; holder?: string | null; /** a clock or a watch that reads a TIME is drawn as a digital one (digitalRead) — unset: the thing exactly as written */ digital?: boolean }): string {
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
    `Photoreal, a real photographed film frame; nothing glows that is not a light. No caption, no subtitle, no watermark.`,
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
  const hand = o.hand ? " The hand that holds it stays where it is, and only trembles a little; no more of the person comes into view." : "";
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
export function reactRules<T extends ClipNotes>(base: T, o: { name: string; feeling?: string | null }): T {
  const quiet = silentRules(base);
  const n = noQuotes(one(o.name)) || "The one in the picture";
  const felt = noQuotes(clipEvent(o.feeling, 170)).replace(/[\s.]+$/, "");
  // (the take a test proved, 2026-12-01 — 5 s with sound: the eyes widen, she swallows, the breath catches, a very slow
  //  push toward the eyes. Her lips parted a little near the end, with no voice: so the closed mouth is said twice.)
  const keep = `An extreme close-up held on ${n}'s face. Keep ${n} EXACTLY as in the starting image — the same face, hair and skin, the same light; never morphing, ageing or redrawn. ONE person only: nobody else comes into the frame.`;
  const face = ` ${n}'s mouth stays CLOSED the whole time — the lips pressed together from the first frame to the last, never parting: no words, no voice.${felt ? ` What we watch: ${felt}.` : ""} The eyes widen a little; a swallow; the breath catches. Nothing else moves.`;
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

/** The four beats, said to the writer of a photographed acted film (after what a CAPTION is). */
export const GRAMMAR_BEATS =
  "THE FILM'S GRAMMAR — a real film is not only two people talking, and a shot with NO line (its CAPTION \"\") may be one of four special BEATS. Give such a shot a fifth field, \"beat\", and write its VISUAL as that one thing:\n" +
  "  · \"beat\": \"insert\" — a close shot of ONE THING with NOBODY in the frame: a clock on the wall, a note in a hand, an empty bed, a phone lying face-up, a door handle. Also give \"thing\": the object in at most 12 words, said in the SAME words every time the film shows it (it is then filmed as the very same object) — and, only for a TIME or a short NUMBER on a clock or a phone screen that matters to the story, \"reads\": the digits it shows (\"2:30\"). That is the ONLY writing this film can show: a note or a letter is handwriting nobody can read — what it says is said by one of the two, in a line. About three seconds. Never a wound, blood or a body; a weapon is only ever seen lying there or carried — never used on anybody.\n" +
  "  · \"beat\": \"react\" — a silent close-up of ONE of the two: \"who\": [\"NAME\"]. They do not speak; its VISUAL says what crosses their face as they take in what was just said or seen.\n" +
  "  · \"beat\": \"hold\" — the two in the place, held: nobody speaks, and ONE slow thing is done (one of them turns and walks to the door; she sits down on the edge of the bed). Give \"secs\": 6 to 12. A hold MAY be the FIRST shot of the film — a quiet opening before anybody says a word.\n" +
  "  · \"beat\": \"move\" — ONE of the two (\"who\": [\"NAME\"]) walks, or runs, away from us through the place (a corridor, a path, a street), seen from behind. One in a film at most, and it ENDS its place: the shot after it has a new WHERE.\n" +
  "Use them the way a film does: two to four in a film of eight shots or more, one or none in a film of four; never two of the same kind in a row; never the last shot; an insert comes straight after the line or the look that makes us want to see the thing. THE FILM'S LENGTH IS FIXED: a long hold is paid for by inserts — each insert buys a hold about three more seconds — so a film with one hold and no insert holds for five. A shot with no \"beat\" is filmed as every shot always was.";

/** A HORROR film's rule for lines, in place of "EVERY shot has a line": the quiet shots are its beats. */
export const horrorLines = (ends: boolean): string =>
  `Most shots have a line — and in a horror film the quiet ones carry the dread. A shot has NO line (CAPTION "") only when it is one of the special BEATS (THE FILM'S GRAMMAR, below)${ends ? " — and the LAST shot of this film has none either (THE LAST SHOT, below)" : ""}. Every other CAPTION has a line.`;

/** RESTRAINT (a horror film). The reference never shows its threat at all; ours still ends on what is SEEN (the owner's
 *  rule, and a cast monster is there to be seen) — but ONCE, and late. */
export const FELT_BEFORE_SEEN =
  "THE THREAT IS FELT BEFORE IT IS SEEN — this film gives ONE clear look at the thing, and it comes LATE: its last shot (THE LAST SHOT). Everything before that is what the thing leaves behind and what it does to the two: a sound from out of sight, a stare held too long, an empty bed, a door that was shut and now is not, a clock, a note. When the IDEA has its people see it earlier (WHEN THEY SEE IT, WE SEE IT), that is ONE glimpse — far off, small, half in the dark — in ONE shot; no other VISUAL before the last shows it, and nobody describes its face before then. A weapon, if the story has one, is carried or lies there — it is never used on anybody — and nothing in this film is gory: no wound, no blood.";

/** …AND THE PICTURE IS TRUE TO THE IDEA'S OWN FACTS (a horror film; 2026-12-01 — a customer's film that night: the story
 *  said "her bed is empty", a patient was drawn in a second bed, and the ending's figure simply stood beside the cast). */
export const TRUE_TO_THE_IDEA =
  "THE PICTURE KEEPS THE IDEA'S OWN FACTS — what the idea says is empty, gone, shut, dark or alone is exactly that in EVERY VISUAL: an empty bed is empty and there is no second bed with somebody in it, a patient who is gone is in no picture, a room that is empty has nobody in it. No VISUAL adds anybody beyond this film's own cast — the two (or each place's two) and the thing; when the idea has somebody ALONE, the second of the two is the one the rule about this film's two, above, brings in — somebody who belongs there — and nobody else. And at the end the thing is never simply standing beside the two like one of the cast: it is where THE LAST SHOT puts it, barely seen, and the two are afraid of it.";

/** THE SEED OF A SPOKEN SHOT, planned by the writer (shotPlanOf) — said right after the silent beats. */
export const SEED_PLAN =
  "YOU PLAN EVERY SHOT'S PICTURE — a shot WITH a line also has \"beat\": what its line is filmed from. \"two\": both of the place's two in the frame (what happens between them, anything handed, shown or done together). \"single\": the SPEAKER alone, close, for a line that is theirs — a confession, a decision, a fear. \"over\": over the listener's shoulder, the speaker's face to us, for a line said straight AT the other. The FIRST shot in a place is \"two\" (or a hold): we see where we are and who is there before we cut in. Never three singles in a row — come back to the two. Cut the way a film is cut: on the line that turns the scene, go closer.";

/** THE REFERENCE'S RHYTHM, said to a horror film's writer (2026-12-01 — the owner: "the writer will be intelligent enough
 *  to make it look non ai and cinematic like the reference"). The reference: a held wordless wide to open, long silences,
 *  inserts of a clock that returns changed, an empty pillow and a note, one run down a corridor, the ward left and come
 *  back to — and the lights going out on the last second. */
export const HORROR_RHYTHM =
  "THE RHYTHM OF THIS FILM — it is cut like a real horror short, not like a conversation. It OPENS on a \"hold\": the place, the people in it, nobody speaking, one slow thing done. About ONE SHOT IN THREE has no line — a hold, a silent close-up, an insert — and never two spoken shots of the same kind back to back for long: after two or three lines, cut to something silent. A film of EIGHT shots or more has at least TWO inserts, and one of them is a MOTIF that comes back CHANGED: the same \"thing\" in the same words, with what it shows moved on (a clock that read 2:30 reads 2:31; the bed that was slept in is empty). When the story has somebody GO somewhere, that going is ONE \"move\" shot — and the film MAY come back to a place it has left when the story does (the ward, the corridor, the ward again): give it the same WHERE, letter for letter, and it is the same place, in the same light, with the same two. A film of six or seven shots keeps the same shape, smaller: the opening hold, ONE insert, and every other shot but the last has a line — never fewer than THREE spoken shots, and BOTH of the two speak.";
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
export function grammarBrief(written: string, o: { horror?: boolean; ends?: boolean; beats?: boolean; restraint?: boolean; button?: boolean; people?: ReadonlyArray<string>; /** how many shots the WHOLE film has (not one scene of a long one) */ shots?: number }): string {
  let b = written;
  if (!b.includes(CAMERA_IS_DEALT)) return b; // not an acted film's brief
  // (the horror film's RHYTHM — the opening hold, a shot in three silent — only in a film long enough: HORROR_RHYTHM_SHOTS)
  const rhythm = !!o.horror && !!o.beats && (o.shots ?? 0) >= HORROR_RHYTHM_SHOTS;
  if (o.beats) {
    if (rhythm) b = b.replace(LINE_IN_EVERY_SHOT_BUT_THE_LAST, () => horrorLines(true)).replace(LINE_IN_EVERY_SHOT, () => horrorLines(false));
    // (the writer plans every shot's seed: the silent beats, then the spoken shots' — said before THE CAMERA IS NOT YOURS,
    //  which still holds for everything else: lens, distance, how the two are staged in a place)
    // (…and, said just before them: a shot with no line has no TALKING in it — SILENT_IS_SILENT, the lips of the first
    //  film's wordless opening hold)
    b = b.replace(CAMERA_IS_DEALT, () => `${SILENT_IS_SILENT}\n${GRAMMAR_BEATS}\n${SEED_PLAN}\n${CAMERA_IS_DEALT}`);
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
  const end = b.endsWith("\n") ? "" : "\n";
  if (o.restraint && o.horror) b += `${end}${FELT_BEFORE_SEEN}\n${TRUE_TO_THE_IDEA}\n`;
  // (THE REFERENCE'S RHYTHM, for a horror film with beats — and its ending is the button, not an offer of one)
  if (rhythm) b += `${b.endsWith("\n") ? "" : "\n"}${HORROR_RHYTHM}\n`;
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
const TALK = /\b(?:says?|said|tells?|told|asks?|asked|whispers?|whispering|murmurs?|murmuring|mutters?|muttering|talks?|talking|speaks?|speaking|calls? out|calling out|answers?|answering|repl(?:y|ies)|replying|chats?|chatting|explains?|explaining|argu(?:es|ing)|shouts?|shouting|yells?|yelling|greets?|greeting|laughs?|laughing|sings?|singing|hums?|humming|mid-sentence|mid-conversation|in conversation)\b/i;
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
export const SILENT_IS_SILENT =
  "A SHOT WITH NO LINE HAS NO TALKING IN IT — the VISUAL of a hold, a move or any wordless shot never has anybody say, whisper, murmur, call, laugh or talk: what they do is silent (one listens at a door, one sets the chart down, both look down the corridor).";

const SPOKEN_SOUND = "The ONLY audio is the spoken voice and faint room tone — no music or sound effects.";
const WORDLESS_SOUND = "The only sound is the place itself and what happens in it. No voice at all. No music.";
/** THE SOUND LINE OF A CLIP — ONE sentence in the place of the one every clip already had (clip-prompt.ts → steady;
 *  acted-staging.ts → SILENT_SOUND): what MAY be heard (the place's own steady room sound, what is done in the shot, the
 *  voice of its line) and what nobody wrote (the first film had a phone ringing near its start). Whatever the story's
 *  own words name — a phone, a monitor, an alarm — is not ruled out. A shot that opens on a sound, a sung one and a
 *  cartoon keep the line they had (theirs is not found, and nothing is changed). */
export function soundRule(steady: string, o: { silent?: boolean; words?: ReadonlyArray<string | null | undefined> } = {}): string {
  const said = (o.words || []).map((w) => one(w)).join(" . ");
  // (SAID ONCE, IN FEWER WORDS — item E, 2026-12-01: the line was 200 characters where the one it replaced was 84, and with
  //  the day's other sentences it pushed the look-note out of every staged shot's prompt. ONE "no" over the whole list.)
  const not = [
    /\b(?:phones?|ring(?:s|ing)?|call(?:s|ing)?)\b/i.test(said) ? "" : "phone",
    /\b(?:alarm|siren)\b/i.test(said) ? "" : "alarm",
    /\b(?:monitor|beep\w*|machine|ventilator|microwave|timer)\b/i.test(said) ? "" : "beeping",
    "music", "announcement", "other voices", "crowd",
  ].filter(Boolean);
  const no = `no ${not.slice(0, -1).join(", ")} or ${not[not.length - 1]}`;
  if (o.silent) return steady.includes(WORDLESS_SOUND) ? steady.replace(WORDLESS_SOUND, `Heard: only the room's own steady sound and what is done in the shot. No voice — ${no}.`) : steady;
  return steady.includes(SPOKEN_SOUND) ? steady.replace(SPOKEN_SOUND, `Heard: only the one voice, faint room sound and what is done in the shot — ${no}.`) : steady;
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
export const listenerAlive = (listener: unknown, speaker?: unknown): string =>
  // (in fewer words — item E: the talking directions already say the listener is silent, "listening and reacting")
  `${noQuotes(one(listener)) || "Whoever is not speaking"} listens ALIVE — breathing, a shift of weight, eyes on ${noQuotes(one(speaker)) || "the one who speaks"} — never frozen.`;
const KEEP_ALL = /Keep (?:EVERYONE|everyone) and the setting EXACTLY as in the starting image —/;
/** A CLIP'S LOOK-NOTES, WITH THE LISTENER ALIVE. The note every clip opens on — "Keep EVERYONE and the setting EXACTLY as
 *  in the starting image … Nobody moves except to talk" (clip-prompt.ts → clipRules) — is about who people ARE, and an
 *  engine reads it as "do not move": it is said of the faces, hair, clothes and place only, the "nobody moves except to
 *  talk" tail goes, and ONE short sentence says the listener lives. The fullest and the tighter note carry the whole
 *  sentence; the shortest, a few words of it. Run AFTER the staging's own rules (acted-staging.ts → stagedRules reads the
 *  note's old wording to find where its hold begins). */
export function aliveRules<T extends ClipNotes>(rules: T, o: { listener?: unknown; speaker?: unknown }): T {
  // (item E: it read "Keep everyone's FACE, hair and clothes, and the place, as in the starting image — identical faces,
  //  hair, skin tone, clothing…" — the same list twice. The note's own list follows; the lead only says what it is held to.)
  const ident = (s: string): string => s.replace(KEEP_ALL, "As in the starting image —").replace(/[;.]?\s*[Nn]obody moves except to talk\.?/, ".").replace(/\s+/g, " ").trim();
  const alive = listenerAlive(o.listener, o.speaker);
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
  const age = VOICE_AGE.exec(d)?.[1]?.toLowerCase() || (/\b(?:elderly|old|aged|grey-haired|gray-haired|white-haired)\b/i.test(d) ? "seventies" : "");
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
export const deliverLine = (tone: unknown): string => { const t = noQuotes(one(tone)).replace(/[\s.]+$/, ""); return t ? `Deliver it ${t} — that emotion in the VOICE, never flat or monotone.` : ""; };

/* ---- 12 · NAMES ARE HEARD WRONG ---- */

/** Said to the writer of every acted film ("Tunde" came out "Tuned"; "Valentina" was garbled in each line that had it). */
export const NAMES_SPOKEN =
  "NAMES ARE RARELY SPOKEN — people who know each other almost never say each other's names. In the LINES of this film a name is spoken AT MOST ONCE in the whole film (the first time one of them addresses the other), never as the LAST word of a line, and a name of three or more syllables is spoken in its everyday short form (Valentina is called \"Val\", Alexander \"Alex\"). This is about the words that are SPOKEN only: the NAME before the colon of every CAPTION, \"cast\", \"who\" and every VISUAL keep the full name exactly as it is.";

/** A NAME IS SPOKEN ONCE — HELD IN CODE. The writer is told (NAMES_SPOKEN) and the first script written after the rule
 *  still had "Jamal! Jamal, get in here, please, right now!"; and a spoken name is where the voice engine garbles (one
 *  film heard "Tundushi", "Tundit" and "Tunday"). In the LINES only (what follows "NAME:" in a CAPTION): after each
 *  name's FIRST spoken use in the film, a later use that only ADDRESSES somebody — set off from the sentence by a comma,
 *  an exclamation mark or a full stop ("Jamal, read it", "Read it, Jamal.", "Jamal!") — is taken out, with its
 *  punctuation; a name that is PART of the sentence ("Jamal already left") stays, and so does every speaker label.
 *  A line that would be left with no words keeps its name (a shout of a name is the line). */
export function namesOnce<T extends { caption?: string | null }>(scenes: ReadonlyArray<T>, names: ReadonlyArray<string | null | undefined>): { scenes: T[]; cut: number } {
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
      const word = new RegExp(`(?<![\\p{L}\\p{N}])${esc(n)}(?![\\p{L}\\p{N}'’])`, "giu");
      if (!word.test(line)) continue;
      // a vocative: at the head ("Jamal, …" / "Jamal! …"), in the middle (", Jamal, …") or at the tail ("…, Jamal.")
      const head = new RegExp(`^(\\s*)${esc(n)}\\s*[,!.…—-]+\\s*`, "iu");
      const mid = new RegExp(`\\s*,\\s*${esc(n)}\\s*(?=[,.!?…]|$)`, "giu");
      const alone = new RegExp(`(?<=[.!?…]\\s)${esc(n)}\\s*[,!.…]+\\s*`, "giu");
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

/* ═══════════════════ ITEMS 2–6 OF THE SAME REVIEW ═══════════════════
 * The single for an annoyed line was a big grin; the man was drawn into a room the script had her enter alone; the
 * analog clock read 2:13 for 2:28; an invented zombie man stood in the lit corridor; and the patient the idea is about
 * was never shown once. */

/* ---- 2 · THE FEELING OF A LINE, UNDERPLAYED ---- */

const MAY_SMILE = /\b(?:jok\w*|laugh\w*|amused|playful\w*|teasing\w*|grin\w*|smil\w*|delighted|happ(?:y|ily)|cheerful\w*|warm\w*|fond\w*|tender\w*|affectionate\w*|flirt\w*|relieved|proud\w*)\b/i;
/** WHAT THE ONE WE LOOK AT FEELS IN A SHOT, in a few plain words: the writer's own "feel" for the shot when it gave one,
 *  else its TONE (how the line is said — written for the voice, and until today read by the voice only). `smile`: only a
 *  feeling that is warm or a joke may smile. Never a quotation mark (it goes into pictures and clips). */
export function feelingOf(o: { feel?: unknown; tone?: unknown }): { feel: string; smile: boolean; /** the line itself is a JOKE said aloud (its feel or tone says so): the one case a smile may show teeth — smileCap */ joke: boolean; from: "feel" | "tone" | "" } {
  const tidy = (v: unknown): string => noQuotes(one(v)).replace(/[\s.;,]+$/, "").slice(0, 70);
  const feel = tidy(o.feel), tone = tidy(o.tone);
  const joke = SAID_AS_A_JOKE.test(`${feel} ${tone}`);
  if (feel) return { feel, smile: MAY_SMILE.test(`${feel} ${tone}`), joke, from: "feel" };
  if (tone) return { feel: `as somebody speaking ${tone}`, smile: MAY_SMILE.test(tone), joke, from: "tone" };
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
export function heldClip(name: unknown, f: { feel: string; smile: boolean; joke?: boolean }, o: { noSmileSaid?: boolean } = {}): string {
  const n = noQuotes(one(name)) || "The speaker";
  const cap = !f.smile && o.noSmileSaid ? "" : `${smileCap(f, true)}, `;
  return feelsFear(f)
    ? `${n}'s face is UNDERPLAYED${f.feel ? ` (${f.feel})` : ""}: the eyes a little wider — ${cap}never a gaping mouth, a gasp or a scream face.`
    : `${n}'s face is UNDERPLAYED${f.feel ? ` (${f.feel})` : ""}: in the eyes and the set of the mouth — ${cap}never blank.`;
}
/* ---- J · FEAR, UNDERPLAYED (the fifth film's review, 2026-12-01) ----
 * MEI's shot for "There's someone standing there, in the corner, facing the wall" (feel "frozen, breath caught") was a
 * wide-eyed, open-mouthed grimace — as much too much as the grins were. Fear is capped in words the way the smile is. */
const AFRAID = /\b(?:afraid|scared|fear\w*|frighten\w*|terrif\w*|terror|horrif\w*|dread\w*|panic\w*|trembl\w*|shak(?:y|ing|en)|petrified|aghast|frozen|freez\w*|spooked|alarmed|shock(?:ed)?|stunned|breath (?:caught|catches|catching|held|holds|stops|stopped))\b/i;
/** Is the feeling of this shot FEAR (its "feel", else its tone)? */
export const feelsFear = (f: { feel?: string | null }): boolean => AFRAID.test(one(f.feel));
/** …what the PICTURE of such a shot is told (heldFace): the face of a frightened person in a real film. */
export const FEAR_HELD = "Fear is held in: the eyes widen only a little, the breath stops, the mouth stays nearly closed — never an open-mouthed gasp, a scream face or bulging eyes.";
/** What the WRITER is told: one more field on every shot we look at somebody in. */
export const FEEL_FIELD =
  "THE FEELING OF EVERY SHOT — each shot WITH a line, and each \"react\", also has \"feel\": two to five plain words for what the one we are looking at FEELS at that moment, the way a film actor is told it (\"annoyed, too tired to argue\"; \"afraid and hiding it\"; \"relieved\"). It fits the line and its TONE — the film draws that face before a word is said. Real people underplay: write the SMALL true feeling, never \"terrified, screaming\"; and a smile only where the line is a joke or is warm.";

/* ---- 3 · WHOSE FIGURE IT IS, AND WHERE IT STANDS ---- */

/** Said to a HORROR film's writer when the maker picked NO monster (a film written in one answer). */
export const OWN_FIGURE =
  "WHOSE FIGURE IT IS — nobody chose a creature for this film, so what the two fear is THE IDEA'S OWN and nothing else. Return one more field beside \"title\": \"figure\".\n" +
  "  · When the idea HAS somebody or something to fear (the old patient in bed nine; the neighbour who never leaves his window; the woman in the lake): \"figure\" is its name exactly as the idea calls it, and it has a \"cast\" entry after the two that STARTS with that same name — its look taken from the IDEA and nothing added to it: how old, the hair, the build, what it WEARS (a patient wears a hospital gown) and at most one thing that is off about it. A PERSON the idea names is a person — never a monster, a zombie or a corpse. Every VISUAL that shows it calls it by that name.\n" +
  "  · When the idea has NOBODY and NOTHING to fear in it — only a place, a sound, a thing that is found — \"figure\" is \"none\": this film shows NO figure in any shot. Its LAST shot is then not a thing in the dark: it is the two, where they are, stopped dead by what they have FOUND or SEEN (the empty chair, the open door, the note), and the shot BEFORE it is an \"insert\" of that very thing. Never invent a creature, a ghost or a stranger the idea did not have.";
/** …the same, to a long film's PLAN (it chooses the cast every scene is handed). */
export const FIGURE_PLAN = "WHOSE FIGURE IT IS — nobody chose a creature for this film, so what the two fear is THE IDEA'S OWN and nothing else. When the idea HAS somebody or something to fear (the old patient in bed nine; the woman in the lake), \"cast\" has a THIRD entry after the two: its name exactly as the idea calls it, then its look taken from the IDEA and nothing added — how old, the hair, the build, what it WEARS, at most one thing that is off about it; a PERSON the idea names is a person, never a monster, a zombie or a corpse. When the idea has nobody and nothing to fear in it, \"cast\" is the two and NOBODY else, and the last scene ends on what the two FIND or SEE — never on a creature, a ghost or a stranger the idea did not have. And whenever the film's ENDING SHOWS somebody or something besides the two (a figure standing in the corner), that one IS the third \"cast\" entry — it is REQUIRED, and the last scene's \"what\" names it by that entry's name.";
/** …and, to every horror film with the grammar: where its figure is seen. Said late, as THE LAST SHOT's correction. */
export const FIGURE_FAR_AND_DARK =
  "WHERE THE FIGURE IS SEEN — a figure the idea SHOWS from the start (a patient in her bed, staring at the corner) is SEEN that way, plainly, in one of the first shots: that is not the scare, it is the fact the film is about; the scare is what CHANGES. Write that early shot — in the FIRST THIRD of the film, never shot 1 — as the two SEEING it from where they stand: its VISUAL names the two AND the figure by its \"cast\" name, far from them (through the open door, across the ward); a \"hold\" or a shot with a line, never an \"insert\" (nobody is in an insert) and never \"solo\". And ONE correction to THE LAST SHOT: when the figure stands in the open at the end it is FAR from the two and in the DARK part of the place — at the far end of the corridor, in the unlit corner, beyond the doorway — small in the frame and still; never in the light, never beside, between or right behind them. The two fit it: either they have not seen it and are still, or they see it and are afraid — nobody smiles.";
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
  "  · EVERY FACT THE IDEA GIVES IS SEEN, in a shot of its own, in the FIRST THIRD of the film: who it is about, where, and what is wrong (the idea says a patient only stares at the dark corner of her room, so an early shot SHOWS her in her bed, staring at that corner). A fact that is only talked about was never in the film.\n" +
  "  · A LINE NEVER SAYS WHAT ITS OWN PICTURE CONTRADICTS: write the VISUAL so that it shows what the line says (a line about flat sheets is said over a bed whose VISUAL says the sheets lie flat and empty; a line about an empty bed, over an empty bed).\n" +
  // (…and they have ARRIVED there, and what the place's later shots turn on is in it — items H and I of the fifth film's
  //  review: the basement was drawn from "Omar steps down first", so "Nobody's down here, it's just boxes and that old
  //  furnace" was said on the stairs; and the hallway was drawn from a shot with no dog in it, so MEI talked to nothing)
  "  · THE FIRST SHOT IN EVERY PLACE shows where we are and who is there — the two have ARRIVED: its VISUAL has them IN the place its WHERE names (down on the basement floor among the boxes), never still on the way there. Going from one place to another is a WHERE of its own (the cellar stairs; then the basement). And whatever a later shot in that place turns on that is already there — the dog pressed flat by the far wall, the boxes, the old furnace — is named in that FIRST shot's VISUAL too: the place's picture is drawn from that one shot, and what it does not name is not in it.\n" +
  "  · AN OBJECT THE STORY TURNS ON IS SEEN BEING FOUND — in a hand, in a shot of its own, before anybody speaks of it.";
/** …to ONE SCENE of a long film (written scene by scene): the same, without what only a whole film can be asked. */
export const SOUND_OFF_PART = SOUND_OFF.split("\n").filter((l) => !l.includes("EVERY FACT THE IDEA GIVES IS SEEN")).join("\n");
/** …and to a long film's PLAN. */
export const PLAN_SEEN = "EVERY FACT THE IDEA GIVES IS SEEN EARLY — who it is about, where, and what is wrong are SHOWN in scene 1 or 2 (their \"what\" says what we SEE there), never only talked about; and an object the story turns on is SEEN being found, in the scene where it is found. Each scene's \"where\" is the place the two are IN for that scene (the basement, among the boxes) — never the way between two places (the stairs down to it), unless the whole scene happens on it.";
// (2026-12-01, item A of the fourth film's review: it said "that place is a ONE-PERSON place … never the film's last" —
//  and the natural story, ALONE FIRST AND THE OTHER THEN COMES IN, could not be written: the writer marked shots 6–9
//  "solo" and had the other arrive in the same room at shot 10, and the room was drawn with both from its first shot.
//  It now allows exactly that — soloRun, below, films it — and keeps the place of one's own: soloPlaces.)
export const SOLO_PLACE_RULE =
  "ONE OF THE TWO MAY BE ALONE FOR A STRETCH — the one exception to ALWAYS THE SAME TWO. When the story has ONE of them by themselves (she goes into room nine alone; he goes down to the cellar), give EVERY shot of that stretch one more field, \"solo\": \"NAME\" — the one who is there. In those shots the other is NOT in the picture: no VISUAL names them as being there, they are not drawn, and they do not speak — every line is said by the one who is there (to themselves, to whoever the story has in that room, or CALLED OUT to the other, who is out of sight), or the shot has no line; a shot there is never \"over\" a shoulder. Two shapes, and only these:\n" +
  "  · ALONE, THEN THE OTHER COMES IN — the stretch is in a place the two are then BOTH in (she goes into room nine alone; he comes when she calls). The FIRST shot after the stretch has the same WHERE and no \"solo\", its \"beat\" is \"two\", and its VISUAL SHOWS THE OTHER ARRIVE — coming in through the door to the one who was alone — before anything else happens: the arrival is SEEN, never skipped.\n" +
  "  · A PLACE OF THEIR OWN — every shot in that WHERE is \"solo\", and the two are together in other places before it and after it.\n" +
  "At most ONE such stretch in the film, its shots one after another; never the film's FIRST shot and never its LAST — the two are together before it and together again after it. If the story never has one of them alone, no shot has \"solo\".";
export const SOLO_PLAN = "ONE SCENE MAY HAVE ONE OF THE TWO ALONE — when the story has one of them go somewhere by themselves (she goes into room nine; he goes down to the cellar), that is a scene of its own in a place of its own, and its \"what\" BEGINS with the words \"NAME ALONE:\" (the name of the one who goes). At most ONE such scene, never the first and never the last: the two are together before it and together again after it. Every other scene has both of them.";
/** Which of the two a plan's scene has ALONE (its "what" begins "NAME ALONE:") — "" for a scene of both. */
export function soloSceneOf(what: unknown, names: ReadonlyArray<string | null | undefined>): string {
  const m = /^\s*([\p{L}][\p{L}'’ .-]{0,30}?)\s+ALONE\s*[:—–-]/u.exec(one(what));
  return m ? names.map((x) => one(x)).find((x) => !!x && nameKey(x) === nameKey(m[1])) || "" : "";
}
/** …and what that scene's writer is told. */
export const soloScene = (name: string, other?: string | null): string =>
  `THIS SCENE IS ${name} ALONE — the one exception to "these same two in every shot": ${one(other) || "the other one"} is somewhere else. EVERY shot of this scene has one more field, "solo": "${name}"; no VISUAL here names or shows ${one(other) || "the other one"}; and every line is ${name}'s — said to themselves, or to whoever the story has in this room — or the shot has no line.`;
const ALONE_SAID = /\b(?:alone|by (?:her|him|them)sel(?:f|ves)|on (?:her|his|their) own)\b/i;
const namedIn = (name: string, text: string): boolean => { const k = nameKey(name); if (!k) return false; try { return new RegExp(`(?<![\\p{L}\\p{N}])${k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`, "iu").test(text); } catch { return false; } };
/** WHICH PLACE HAS ONE OF THE TWO ALONE — by place key, the one who is there. A place is a one-person place when every
 *  line said there is by the SAME one of the two, and either every shot there is marked "solo" with that name (the
 *  writer's own word), or no shot there is marked, no VISUAL there names the other and one of them says that one is alone.
 *  Never the film's first place nor its last (the two are together before and after), and one such place a film at most
 *  (the first that qualifies). A film whose writer never does it: {} — every place is the two's, exactly as before. */
export function soloPlaces(o: { pair: ReadonlyArray<string | null | undefined>; places: ReadonlyArray<string>; leads: ReadonlyArray<string | null | undefined>; solos?: ReadonlyArray<unknown>; visuals?: ReadonlyArray<string | null | undefined>; /** shots with NOBODY in them (an insert): whether such a shot carries the writer's "solo" does not count — a writer who marks the two lines said in room nine and not the insert of its empty bed between them still has her alone there (review, 2026-12-01) */ empty?: ReadonlyArray<boolean | null | undefined> }): Record<string, string> {
  const pair = o.pair.map((n) => one(n)).filter(Boolean);
  const n = o.places.length;
  if (pair.length !== 2 || n < 3) return {};
  const first = o.places[0], last = o.places[n - 1];
  const order: string[] = [];
  for (const p of o.places) if (!order.includes(p)) order.push(p);
  for (const place of order) {
    if (place === first || place === last) continue;
    const at = o.places.map((p, i) => (p === place ? i : -1)).filter((i) => i >= 0);
    const speakers = at.map((i) => one(o.leads[i])).filter(Boolean).map((l) => nameKey(l));
    const marks = at.map((i) => nameKey(o.solos?.[i]));
    // (the marks that count: those of the shots somebody is IN — an unmarked insert there is nobody's)
    const held = at.map((i, k) => (o.empty?.[i] && !marks[k] ? null : marks[k])).filter((m): m is string => m !== null);
    const words = at.map((i) => one(o.visuals?.[i]));
    for (const who of pair) {
      const other = pair.find((p) => nameKey(p) !== nameKey(who)) || "";
      if (speakers.some((s) => s !== nameKey(who))) continue;
      const marked = held.length > 0 && held.every((m) => m === nameKey(who));
      const said = !marks.some(Boolean) && !words.some((w) => namedIn(other, w)) && words.some((w) => namedIn(who, w) && ALONE_SAID.test(w));
      if (marked || said) return { [place]: who };
    }
  }
  return {};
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
    o.faceRef ? `Reference image 1 is ${n}'s own photo: the same face, hair and build, exactly — with the face of this moment, not the photo's smile.${look ? ` (${n}: ${look}.)` : ""}` : look ? `${n} is ${look}.` : "",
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
  const where = (/\b(?:on|above|over|beside|by|at|in)\s+the\s+[\p{L} -]{2,40}$/iu.exec(t)?.[0] || "").trim();
  // (a WATCH stays a watch, on the wrist or in the hand its words give it — a wall clock is nothing a hand holds)
  if (WORN.test(t) && !/\bclock\b/i.test(t)) {
    const worn = (/\b(?:on|in|around)\s+(?:the|her|his|their|[\p{L}'’]+['’]s)\s+[\p{L} -]{2,30}$/iu.exec(t)?.[0] || "").trim();
    return { thing: `a DIGITAL wristwatch${worn ? ` ${worn}` : ""}, its small lit screen showing digits — a digital display, never a watch face with hands`, says: `Its lit digits read exactly ${r} — only those digits${r.includes(":") ? " and a colon" : ""}, nothing else written.` };
  }
  return { thing: `a DIGITAL clock with large red LED digits${where ? ` ${where}` : ""} — a digital display, never a clock face with hands`, says: `Its red digits read exactly ${r} — only those digits${r.includes(":") ? " and a colon" : ""}, nothing else written.` };
}
export const READ_ON_DIGITAL =
  "WHAT IS READ IS ON A DIGITAL DISPLAY — a time or a number the viewer must READ (an insert's \"reads\") is on something that shows digits: a red-digit clock, a phone's lock screen, a monitor. Never a clock with hands: hands cannot be read to the minute. A thing that comes back CHANGED (2:28, then 2:30) is the SAME object in the same \"thing\" words.";

/** THE ENDING PAYS OFF THE SETUP WHERE THE SETUP LIVES (item 18, 2026-12-01 — the owner on the third film: "still doesn't
 *  feel like banger at the end … she says 'she stared into the corner right behind you', but they are back in the lobby —
 *  not the room where the woman was looking"). Said last to a horror film with the grammar; ENDS_PLAN to a long film's plan. */
export const ENDS_WHERE_IT_LIVES =
  "THE ENDING PAYS OFF THE SETUP WHERE THE SETUP LIVES — AND IT IS THE STRONGEST PICTURE OF THE FILM. The film asks ONE question (what is she staring at, in the corner of her room?) and its LAST shot ANSWERS it, in one simple, clear, frightening picture.\n" +
  "· THE LAST TWO SHOTS ARE WHERE THE STORY'S OWN THREAT LIVES — the room, the corner, the door the idea names (the idea says a patient stares at the dark corner of HER room: the film ends IN that room, at THAT corner) — with BOTH of the two there. Never back where the film began, unless the idea puts the threat there. (One of them MAY have gone in there alone earlier — then the other has come in, and been SEEN coming in, before these two shots: nobody is alone in them.)\n" +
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
 *  SCENE of a long film; `also` = what else a scene or a plan is told. "" when there is nothing to say. */
export function reviewBrief(o: { size?: string; beats?: boolean; solo?: boolean; horror?: boolean; ownFigure?: boolean; ends?: boolean; names?: boolean; part?: boolean; also?: ReadonlyArray<string> }): string {
  return [
    one(o.size) ? String(o.size).trim() : "",
    ...(o.also || []).map((s) => String(s || "").trim()),
    o.beats ? (o.part ? SOUND_OFF_PART : SOUND_OFF) : "",
    o.beats && o.solo ? SOLO_PLACE_RULE : "",
    o.beats ? FEEL_FIELD : "",
    o.beats ? READ_ON_DIGITAL : "",
    o.names ? NAMES_SPOKEN : "",
    o.horror && o.ownFigure ? OWN_FIGURE : "",
    o.horror && o.beats && o.ends !== false ? FIGURE_FAR_AND_DARK : "",
    o.horror && o.beats && o.ends !== false ? ENDS_WHERE_IT_LIVES : "",
  ].filter(Boolean).map((s) => `${s}\n`).join("");
}
/** …and where it goes in a finished brief: before the line every brief ends its asks on. A brief without that line gets
 *  it at its end. */
export function withReview(written: string, block: string): string {
  if (!block) return written;
  const mark = "Also give musicMood";
  return written.includes(mark) ? written.replace(mark, () => `${block}${mark}`) : `${written}${written.endsWith("\n") ? "" : "\n"}${block}`;
}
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
 *  marked shot; or every shot the place has is the stretch (that is soloPlaces' case, or nothing). */
export function soloRunOf(o: { pair: ReadonlyArray<string | null | undefined>; places: ReadonlyArray<string>; leads: ReadonlyArray<string | null | undefined>; solos?: ReadonlyArray<unknown>; empty?: ReadonlyArray<boolean | null | undefined>; whole?: Record<string, string> | null }): { run: SoloRun | null; note: string } {
  const pair = o.pair.map((p) => one(p)).filter(Boolean);
  const n = o.places.length;
  const none = (note = ""): { run: null; note: string } => ({ run: null, note });
  if (pair.length !== 2 || n < 3) return none();
  const mark = (i: number): string => { const k = nameKey(o.solos?.[i]); return k ? pair.find((p) => nameKey(p) === k) || "" : ""; };
  if (!o.places.some((_, i) => !!mark(i))) return none();
  if (o.whole && Object.keys(o.whole).length) return none("the film already has a place one of them is alone in — one solo stretch a film");
  let from = -1;
  for (let i = 1; i <= n - 2; i++) if (mark(i)) { from = i; break; }
  if (from < 0) return none("only the film's first or last shot is marked solo — the two are together there");
  const who = mark(from);
  const other = pair.find((p) => nameKey(p) !== nameKey(who)) || "";
  const place = o.places[from];
  const lead = (i: number): string => nameKey(o.leads[i]);
  if (lead(from) && lead(from) !== nameKey(who)) return none(`shot ${from + 1} is marked solo for ${who}, and ${other} speaks in it`);
  let to = from;
  for (let j = from + 1; j <= n - 2; j++) {
    if (o.places[j] !== place) break;
    const m = mark(j);
    if ((m && m !== who) || (!m && !o.empty?.[j]) || (lead(j) && lead(j) !== nameKey(who))) break;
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
 *  NOT yet proven by a test draw: its words are the insert's ("another shot of the same film…") and the single's. */
export function soloRunPicture(o: { name: string; absent: string; side?: "left" | "right" | "" | null; moment?: string | null; faceRef?: boolean; face?: string | null; notes?: string | null }): string {
  const n = one(o.name) || "the one who is here", x = one(o.absent) || "the other one";
  const moment = noQuotes(clipEvent(o.moment, 170)).replace(/[\s.!?;,]+$/, "");
  return [
    `Reference image 1 is a frame of a film, with two people in it. Make THIS EXACT PICTURE again — the same room, its furniture and things in the same places, the same light, colour grade, lens and framing — with ONE change: ${x} is NOT in it. The room where ${x} stood is simply the room: the wall, the floor and the furniture that were behind ${x}, carried on naturally — no figure, no shadow, no outline and no blur where ${x} was.`,
    `ONLY ${n} is here${o.side ? ` — the one on the ${o.side} side of reference image 1` : ""}: the same person, in exactly the same clothes and hair, in the same part of the room, the face clearly seen${moment ? `. At this moment: ${moment}` : ""}.`,
    o.faceRef ? `Reference image 2 is ${n}'s own photo: the same face, exactly — with the face of this moment.` : "",
    one(o.face),
    `ONE person in the picture and nobody else: no second person anywhere, nobody in the doorway or the background, no shoulder, arm or hand of anybody at the edge. Nothing else in the room is added, removed or moved.`,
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
/** …said to the picture and the clip of a shot whose place or words are a staircase; "" anywhere else, and where the
 *  story's own words have somebody crouch or hunch (acted-staging.ts → storyIsLow: the story said so). */
export function stairsNote(...words: ReadonlyArray<string | null | undefined>): string {
  return STAIRS.test(words.map((w) => one(w)).join(" . ")) && !storyIsLow(...words) ? STAIRS_UPRIGHT : "";
}
