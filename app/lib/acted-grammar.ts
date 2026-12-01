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

/** THE PICTURE OF AN INSERT — an edit-from-reference on the story's picture model (image-generation → renderDrawnShot):
 *  reference 1 is the PLACE'S OWN PICTURE as it now is, so the light, the colours and the room are the film's; when the
 *  film has shown this thing before, reference 2 is that first picture of it, so it is the same object (and only what
 *  it reads may have changed). Nobody is in it — but for the one hand that holds it, when the words give it a hand. */
export function insertPicture(o: { thing: string; where?: string | null; visual?: string | null; reads?: string | null; motif?: boolean; hand?: boolean; holder?: string | null }): string {
  const thing = noQuotes(one(o.thing)).replace(/[\s.]+$/, "");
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
    o.motif ? `Reference image 2 is this SAME thing as the film already showed it: the identical object — its shape, size, colour, material and every mark on it — seen again${reads ? "; only what it reads has changed" : ""}.` : "",
    moment ? `At this moment: ${moment.replace(/[\s.]+$/, "")}.` : "",
    reads ? `It reads exactly ${reads} — only those characters, nothing else written.` : `Nothing in the picture can be read: any handwriting or print on it is too small and too soft to make out.`,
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
export function reactPicture(o: { name: string; side?: "left" | "right" | "" | null; now?: string | null }): string {
  const n = one(o.name) || "the one who listens";
  const now = noQuotes(clipEvent(o.now, 140)).replace(/[\s.]+$/, "");
  return [
    `Reference image 1 is a frame of a film. Make ANOTHER SHOT OF THE SAME FILM in the SAME PLACE, the same light, the same colour grade, the same lens and grain: an EXTREME CLOSE-UP of ${n}'s face only — from the eyebrows to the mouth filling the frame, the eyes wide and fixed on something just past the camera, the lips pressed shut. What is behind the face is the SAME wall and the SAME light as reference image 1, out of focus — the same colours, never a different room or a tinted backdrop.`,
    `${o.side ? `${n} is the one on the ${o.side} side of reference image 1: the same skin and hair. ` : ""}Reference image 2 is ${n}'s own photo: the same face, exactly — with the face of this moment, not the photo's smile.`,
    now ? `At this moment: ${now}.` : "",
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
    b = b.replace(CAMERA_IS_DEALT, () => `${GRAMMAR_BEATS}\n${SEED_PLAN}\n${CAMERA_IS_DEALT}`);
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
