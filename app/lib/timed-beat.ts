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

export type TimedBeat = { /** when the words say */ said: number; /** when it is asked for */ at: number; words: string };

/** the latest a timed action is asked to START, as a share of the take — so it is done on screen */
export const TIMED_START_SHARE = 0.4;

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
export function oneChangeLine(b: TimedBeat, faceHidden = false): string {
  const face = faceHidden && TURNS_TO_US.test(b.words) ? " — by the end the face is turned to the camera and SEEN" : "";
  return `THE ONE THING THAT CHANGES, plainly, on screen: at about ${b.at} second${b.at === 1 ? "" : "s"} ${b.words}${face}; done well before the last frame. The starting pose is the FIRST FRAME only — nothing below stops this.`;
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
