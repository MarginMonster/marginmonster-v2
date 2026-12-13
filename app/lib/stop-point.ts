/* WHERE THE IDEA SAYS THEY STOP, THEY STOP (2026-12-13 — a doorbell take: the idea said "stops at the bottom of the
 * porch steps"; she walked up onto the porch to the lens). When the member's idea names where someone stops or
 * stands, that place is their FINAL position: it is said in the take's last beat, word for word — "stops at the
 * bottom of the porch steps and does not come closer" — whatever the writer's beats said. General: any camera, any
 * place the idea names. */

/** the verbs that put somebody somewhere for good, and the place words that follow them */
const STOP = /\b(?:stops?|stopping|stopped|halts?|halted|stands?|standing|waits?|waiting|freezes?|frozen|stays?|staying|lingers?|remains?)\s+((?:right\s+|just\s+|still\s+)?(?:at|by|on|in|beside|near|next to|outside|inside|under|underneath|behind|in front of|across|across from|halfway|at the foot of|at the top of|at the bottom of)\b[^.,;:!?"]{2,80})/i;

/** The place the idea says somebody stops or stands — "at the bottom of the porch steps" — or null. */
export function stopPointOf(idea: unknown): string | null {
  const s = String(idea ?? "").replace(/\s+/g, " ").trim();
  if (!s) return null;
  const m = STOP.exec(s);
  if (!m) return null;
  // (the place ends where its clause does: "… and stares", "… while the family sleeps")
  const place = m[1].replace(/\s+(?:and|while|as|then|until|but|when|so)\b.*$/i, "").replace(/\s+$/, "");
  return place.split(" ").length >= 2 ? place : null;
}

/** The beats with the idea's stop-point said in the LAST one, word for word — unless the last beat already says it. */
export function withStopPoint(beats: readonly string[], idea: unknown, who = "the figure"): string[] {
  const place = stopPointOf(idea);
  if (!place || !beats.length) return [...beats];
  const last = beats[beats.length - 1];
  if (last.toLowerCase().includes(place.toLowerCase())) return [...beats];
  const said = `WHERE IT ENDS, as the idea says, above anything before it: ${who} stops ${place} and does not come closer, and is still there in the last frame.`;
  return [...beats.slice(0, -1), `${last.replace(/\s+$/, "")} ${said}`];
}
