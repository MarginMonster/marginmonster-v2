/* THE ONE THING THAT CHANGES (2026-12-13, POV "The Corridor": the line said "at about 6 seconds she slowly turns her head
 * to look at it, and the shot ends holding on her turned face" — the first frame was right, a true back view, and she
 * stood with her back to us for all ten seconds: the turn sat in the last third of the direction, behind "stays where they
 * stand", "to the last frame" and a stop-point said "above anything before it"). When the words time an action — "at about
 * N seconds she …" — it is lifted out and said right after the opening as the ONE thing that changes, started early enough
 * to be finished on screen (the engine lets a late beat go), and the beats keep the action without their own clock.
 * General: any camera, any action the words time. */

/** a timed action in the words: "at about 6 seconds she slowly turns her head …" */
const TIMED = /\b(?:at|around|after|by) (?:about |around |roughly )?(\d+(?:\.\d+)?) seconds?,?\s+([^.;!?]+)/i;
/** …its clock alone */
const CLOCK = /\b(?:at|around|after|by) (?:about |around |roughly )?\d+(?:\.\d+)? seconds?,?(?:\s+|$)/gi;
/** turning to the camera — after a back view, the face is SEEN by the end */
const TURNS_TO_US = /\b(?:turns?|turning|twists?|looks?|glances?|snaps?)\b[^.;]*\b(?:head|face|round|around|over (?:her|his|its|their) shoulder|toward|towards|at (?:it|us|the camera|the lens|me))\b/i;

/** a turn of the HEAD (or a look over the shoulder) — and a turn of the whole body */
const HEAD_TURN = /\b(?:head|over (?:her|his|its|their) shoulder|glances?|looks? (?:back|round|around))\b/i;
const WHOLE_TURN = /\b(?:turns? (?:all the way |fully )?(?:round|around)|turns? (?:her|his|its|their) (?:whole )?body|body turns?|spins?|whirls?|to face (?:the camera|us|it))\b/i;

export type TimedBeat = { /** when the words say */ said: number; /** when it is asked for */ at: number; words: string };

/** the latest a timed action is asked to START, as a share of the take — so it is done on screen */
export const TIMED_START_SHARE = 0.4;
/** …and when it is DONE, as a share of the take: the rest holds what it came to (2026-12-13, POV "Corridor at 2 AM": the
 *  engine spent 0-8 s on the walk, the turn began at ~9 s and never finished — told only when to start) */
export const TIMED_DONE_SHARE = 0.7;

/** The timed action in `texts` (the first found), and the second it is asked to start at. null: none. */
export function timedBeatOf(texts: ReadonlyArray<unknown>, seconds: number): TimedBeat | null {
  for (const t of texts) {
    const m = TIMED.exec(String(t ?? "").replace(/\s+/g, " "));
    if (!m) continue;
    const said = Number(m[1]);
    const words = m[2].trim().replace(/[,\s]+$/, "");
    if (!Number.isFinite(said) || words.length < 8) continue;
    const latest = Math.max(2, Math.round(seconds * TIMED_START_SHARE));
    return { said, at: Math.min(said, latest), words };
  }
  return null;
}

/** The direction's line for it — right after the opening, before any rule that holds things as they are. `faceHidden`:
 *  the first frame hides the face on purpose (a back view): a turn toward us ends with the face seen. */
/*  …and a beat the idea keeps BRIEF ("for a second" — figure-entrance.ts → briefHold) is that long on the clock, never
 *  stretched to the 70% mark (2026-12-13, "Behind the Cake": "for a second" was written 4 → 8 s). */
/** A FACE KEPT BEHIND SOMETHING by what the figure IS (a stock figure's signature — figure-pose.ts → castSignature: Crook's
 *  "long tangled dark hair over her face"): turned to us, it is still behind it. */
export const VEILED_FACE = /\b(?:hair|veil|cloth|sack|bag|mask)\b[^.;]{0,40}\bover (?:her|his|its|their|the) (?:whole )?face\b|\bface (?:is )?(?:hidden|covered|veiled)\b/i;
/*  …`o.scare`: a frightening take — a turn from a back view is the HEAD alone unless the words turn the whole body (the
 *  wrong-jointed head is the scare: POV "The Bent Woman (2)", 2026-12-14 — "she turns" and she turned all of her). `o.veiled`:
 *  the face stays behind what hides it (same take: Crook turned to show an ordinary young woman's clear face). */
export function oneChangeLine(b: TimedBeat, faceHidden = false, seconds = 10, walks = false, hold?: number | null, o: { scare?: boolean; veiled?: boolean } = {}): string {
  // (AS A CLOCK OF SECOND RANGES that add up to the take: what leads up to it, bounded; the action; what it comes to, held)
  const start = Math.max(2, Math.min(b.at, Math.round(seconds * TIMED_START_SHARE)));
  const done = hold ? Math.min(seconds - 1, Math.round((start + Math.max(1, hold)) * 2) / 2) : Math.max(start + 2, Math.min(seconds - 1, Math.round(seconds * TIMED_DONE_SHARE)));
  const turns = TURNS_TO_US.test(b.words);
  const before = walks ? `the view walks closer, and by ${start} seconds it has STOPPED, a few steps away` : "everything is as the first frame has it";
  const after = faceHidden && turns ? (o.veiled ? "the face is turned to the camera and held — STILL BEHIND the hair hanging over it, one eye through it, never a clear face" : "the face is turned to the camera, SEEN, and held") : "it is done, and what it came to is held";
  // (THE HEAD, NOT THE BODY — 2026-12-13, POV "The Turn in the Corridor": "she slowly turns her head" from a back view,
  //  and she turned her whole body round; a head or a look over the shoulder is the head alone)
  const headOnly = faceHidden && turns && (HEAD_TURN.test(b.words) || !!o.scare) && !WHOLE_TURN.test(b.words) ? " — ONLY THE HEAD turns, slowly, over the shoulder; the body keeps facing the way it faced, never turning round" : "";
  return `THE ONE THING THAT CHANGES, plainly, on screen, on this clock: 0 to ${start} seconds, ${before}; ${start} to ${done} seconds, ${b.words}${headOnly}; ${done} to ${seconds} seconds, ${after}. The starting pose is the FIRST FRAME only — nothing below stops this.`;
}

/** The beats without the timed action — clock and words; the line above has it, once. A beat left empty says so. */
export function beatsUnclocked<T extends readonly string[]>(beats: T, b?: TimedBeat | null): T {
  return beats.map((x) => {
    let s = String(x ?? "");
    if (b) { const i = s.indexOf(b.words); if (i >= 0) s = (s.slice(0, i) + s.slice(i + b.words.length)).replace(/[,\s]*$/, "").replace(/^[,\s]+/, ""); }
    s = s.replace(CLOCK, "").replace(/\s{2,}/g, " ").trim().replace(/^[.,;]\s*/, "");
    return s || "the one thing above goes on.";
  }) as unknown as T;
}
