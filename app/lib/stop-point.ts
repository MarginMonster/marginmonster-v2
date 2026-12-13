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

/** words that take the figure OUT of the picture — a stop-point is never said over them */
export const LEAVES = /\b(?:walks?|goes|going|steps?|heads?|slips?|backs?|wanders?|shuffles?|moves? on)\b[^.;]*?\bout\b|\bout of (?:frame|shot|view|sight|the (?:picture|frame|room|shot))\b|\b(?:leaves|leaving)\b(?! (?:on|of|in|fall|rustl))|\bis gone\b/i;

/** ONLY WHERE IT IS (2026-12-13, the house film "Home Late": the idea's "stops beside the kitchen table" was said at the end of
 *  EVERY moment — on the Back door camera too, which has no kitchen table, right after "walks out of frame"): does a FILM'S
 *  moment, by its own line, end at the idea's stop-point? Only a moment whose line names that place (its last two words),
 *  and never one whose line has the figure leaving the picture. (A one take is its idea's own: not asked.) */
export function stopsHere(idea: unknown, line: unknown): boolean {
  const place = stopPointOf(idea);
  const l = String(line ?? "").replace(/\s+/g, " ").toLowerCase();
  if (!place || !l || LEAVES.test(l)) return false;
  const tail = place.toLowerCase().replace(/^(?:right|just|still)\s+/, "").split(" ").filter((w) => !/^(?:the|a|an|of|at|by|on|in|to)$/.test(w)).slice(-2).join(" ");
  return !!tail && l.includes(tail);
}

/** The beats with the idea's stop-point said in the LAST one, word for word — unless the last beat already says it, or
 *  takes the figure out of the picture (then there is nowhere for it to stop). */
export function withStopPoint(beats: readonly string[], idea: unknown, who = "the figure"): string[] {
  const place = stopPointOf(idea);
  if (!place || !beats.length) return [...beats];
  const last = beats[beats.length - 1];
  if (last.toLowerCase().includes(place.toLowerCase()) || LEAVES.test(last)) return [...beats];
  // (it limits WHERE only — never what they do there: "above anything before it" froze a timed head turn, 2026-12-13)
  const said = `WHERE IT ENDS, as the idea says: ${who} stops ${place} and does not come closer, and is still there in the last frame — doing there whatever the words have ${who} do.`;
  return [...beats.slice(0, -1), `${last.replace(/\s+$/, "")} ${said}`];
}

/* THE IDEA PUTS THEM THERE, SO THEY ARE THERE (2026-12-13, "The Hallway Light": the idea — "A woman … stands at the far end
 * under the hallway light, facing the camera … She does not move" — was written "The hallway stretches empty under its
 * lone light…; at about 4 seconds the woman is already there", and in the clip she slid out from behind the door frame at
 * ~2 s. The mirror of NO ENTRANCE THE IDEA DOES NOT HAVE: an EMPTY BEAT the idea does not have.) When the idea says somebody
 * stands, sits, waits or is somewhere and gives no way in, they are THERE from the first frame: the take says so, and
 * any clause that empties the place or makes them appear is taken out. Code, not a second ask — the writer has had its go. */

/** somebody put in a place by the idea's words */
const PLACED = /\b(?:stands?|standing|sits?|sitting|seated|waits?|waiting|lies|lying|crouch(?:es|ing)?|kneels?|kneeling|is (?:there|already there|in|at|on|under|by|behind|beside|near))\b/i;
/** …and a way in, in the idea's words (then the empty start is the idea's own) */
const ENTRANCE = /\b(?:comes?|walks?|steps?|creeps?|crawls?|runs?|slips?|wanders?|shuffles?|climbs?) (?:in|into|out|through|up|down|round|around|from|toward|towards|onto)\b|\b(?:appears?|enters?|emerges?|arrives?|materiali[sz]es?)\b|\bout of (?:the )?(?:dark|shadows?|nowhere)\b|\binto (?:view|frame|the light|the picture)\b|\bfrom behind\b|\bthen (?:she|he|it|someone|something) is\b/i;
/** what an invented empty start says */
const EMPTIED = /\b(?:is|are|stretches|lies|sits|stands|looks|seems|remains)\s+(?:\w+\s+)?empty\b|\bempty (?:of (?:people|anyone)|hallway|corridor|room|doorway|porch|street|road|path|landing|stairs?|kitchen|garage|yard|lawn)\b|\bnobody (?:is )?(?:there|in it)\b|\b(?:appears?|appearing|materiali[sz]es?|suddenly)\b|\balready there\b|\bat (?:about |around )?\d+(?:\.\d+)? seconds?,? (?:the \w+|she|he|it|someone|something) (?:is|stands|appears)\b/i;

/** Does the idea put somebody in place, with no way in? */
export const ideaPlacesThem = (idea: unknown): boolean => { const s = String(idea ?? ""); return PLACED.test(s) && !ENTRANCE.test(s); };

const clauses = (s: string): string[] => s.split(/(?<=[.;!?])\s+|;\s*/).map((c) => c.trim()).filter(Boolean);
/** the words without any clause that empties the place or makes them appear — `fill` when nothing is left */
function unemptied(s: string, fill: string): { s: string; cut: string[] } {
  const all = clauses(String(s ?? ""));
  const cut = all.filter((c) => EMPTIED.test(c));
  if (!cut.length) return { s: String(s ?? ""), cut };
  const kept = all.filter((c) => !EMPTIED.test(c)).join(" ").trim();
  return { s: kept ? `${fill} ${kept}` : fill, cut };
}

/** The take held to an idea that puts them there: there:true, and its still, first two seconds and first beat without
 *  an invented empty start (the idea's placing sentence put in where one was taken out). `cut`: what was taken out. */
export function holdThere<T extends { still: string; first?: string; beats: readonly string[]; there?: boolean }>(t: T, idea: unknown): { take: T; cut: string[] } {
  if (!ideaPlacesThem(idea)) return { take: t, cut: [] };
  const placing = (clauses(String(idea)).find((c) => PLACED.test(c)) || "").replace(/[.;!?]+$/, "") + ".";
  const still = unemptied(t.still, placing), b1 = unemptied(t.beats[0] ?? "", placing);
  const first = typeof t.first === "string" ? unemptied(t.first, placing) : null;
  const cut = [...still.cut, ...(first?.cut || []), ...b1.cut];
  return { take: { ...t, there: true, still: still.s, ...(first ? { first: first.s } : {}), beats: [b1.s, ...t.beats.slice(1)] as unknown as T["beats"] }, cut };
}
