/* A FIGURE THAT COMES AND GOES (2026-12-13, the camcorder birthday "Behind the Cake"): the idea and the line said "leans
 * her head out past the hallway door frame … pulls back" "for a second". The first frame had NO doorway in it; at ~1 s
 * The Neighbour simply stood full-body in the room behind grandma, stayed ~7 s, and was gone by 8 s with no pull-back —
 * lit flat and grey by her portrait while the family was warm candle-light. Nothing looked at it: for a figure that
 * arrives no still with them in it is drawn. Here, in plain words, everything about the coming and going:
 *   - WHERE they come from, named from the words (entranceOf) — drawn into the first frame, and looked for;
 *   - HOW LONG a brief beat lasts when the idea says "for a second" (briefHold) — never stretched to fill the take;
 *   - THE CLOCK of it (figureClock): out by N s, held, back behind the edge, the place empty to the end — and the
 *     second the finished clip is looked at (its middle, where they are surely in);
 *   - THE LIGHT on them (arriverLit): the people's, never the portrait's.
 * General: any camera, any figure, any edge they come from. */

/** the things a figure comes from behind, out of or through */
const PLACE_NOUN = "(?:door ?frames?|doorways?|doors?|hallways?|corridors?|windows?|curtains?|corners?|wardrobes?|closets?|cupboards?|pantry|stair(?:s|case|well)|banisters?|landing|archways?|arch|fridge|refrigerator|hedges?|bushes|trees?|sheds?|garage|gates?|fences?|counters?|sofa|couch|bed|shower curtain)";
const NOT_A_WORD = "(?!(?:and|or|then|to|of|in|with|while|as|at|on|for|she|he|it|they|her|his|its)(?![\\p{L}]))";
const ENTRANCE = new RegExp(`(?<![\\p{L}])(?:out from behind|from behind|out of|out from|past|round|around|through|from|behind|at|in)\\s+((?:the|a|an|her|his|their)\\s+(?:${NOT_A_WORD}[\\p{L}'’-]+\\s+){0,3}${PLACE_NOUN})(?![\\p{L}])`, "iu");

/** WHERE A FIGURE COMES FROM, as the words name it ("the hallway door frame", "the kitchen door") — the first of `texts`
 *  that names one; null when none does. */
export function entranceOf(...texts: ReadonlyArray<unknown>): string | null {
  for (const t of texts) {
    const m = ENTRANCE.exec(String(t ?? "").replace(/\s+/g, " "));
    if (m) return m[1].replace(/^(?:a|an|her|his|their)\s+/i, "the ").replace(/^the\s+/i, "the ").toLowerCase();
  }
  return null;
}

/** a beat the words keep BRIEF */
const BRIEF_SAID = /(?<![\p{L}])(?:for (?:a|one) (?:second|split second|moment|beat|heartbeat|instant)|for an instant|(?:just|only) a (?:second|moment)|momentarily|briefly|a quick (?:peek|glance|look)|a split second)(?![\p{L}])/iu;
/** …how long it is held on the clock, in seconds */
export const BRIEF_HOLD_S = 1.5;
/** …and a beat the words do NOT keep brief */
export const PLAIN_HOLD_S = 2.5;
/** The hold the words ask for: BRIEF_HOLD_S when any of `texts` keeps the beat brief ("for a second", "a moment",
 *  "briefly"), else null. */
export function briefHold(...texts: ReadonlyArray<unknown>): number | null {
  return texts.some((t) => BRIEF_SAID.test(String(t ?? ""))) ? BRIEF_HOLD_S : null;
}

/** the latest a figure is OUT, as a share of the take — the rest is the hold, the way back and the empty place */
export const FIGURE_OUT_SHARE = 0.4;
const half = (n: number): number => Math.round(n * 2) / 2;

/** the OPENING a door frame makes ("the hallway door frame" → "the hallway doorway") — what is empty or not */
export const openingOf = (entrance: string): string => entrance.replace(/\bdoor ?frames?$/i, "doorway");

export type FigureClock = { /** the direction's line */ line: string; /** when they are out (fully in view) */ out: number; /** when they are gone again (a glimpse) — null: they stay */ back: number | null; /** the second to look at the finished clip: the middle of the hold */ mid: number };

/** THE CLOCK OF A FIGURE THAT COMES (and, a glimpse, GOES): second ranges that add up to the take. `at`: when the words
 *  time it (else FIGURE_OUT_SHARE of the take); `hold`: how long a glimpse holds (briefHold, else PLAIN_HOLD_S). */
export function figureClock(o: { seconds: number; glimpse: boolean; at?: number | null; hold?: number | null; entrance?: string | null; pron: string; her: string; obj: string }): FigureClock {
  const total = o.seconds;
  const out = Math.max(2, Math.min(half(o.at ?? total * FIGURE_OUT_SHARE), half(total * FIGURE_OUT_SHARE)));
  const edge = o.entrance || `the doorway or edge ${o.pron} comes from`;
  const place = o.entrance ? openingOf(o.entrance) : edge;
  // (said whole ONCE; after that, short — the direction has 2,500 characters for everything)
  const again = o.entrance ? place : "that place";
  if (o.glimpse) {
    const hold = Math.max(1, Math.min(o.hold ?? PLAIN_HOLD_S, 3));
    // (2026-12-13, "Behind the Hallway Door": clocked out 3–4 s, held to 5.5, back by 6.5 — in the clip she was in sight from
    //  ~2 s to ~6.5 s and half her body showed. The empty doorway is a HELD state; the lean and the pull back half a second
    //  each; no more of her than the head and one shoulder, ever; and how long she is in sight, said in words)
    const lean = Math.max(1, half(out - 0.5));
    const held = half(out + hold), back = Math.min(total - 1, half(held + 0.5));
    const seen = Math.round((back - lean) * 10) / 10;
    const line = `HOW ${o.pron.toUpperCase()} COMES AND GOES, on this clock: 0 to ${lean} seconds, ${place} stays EMPTY — held; ${lean} to ${out} seconds, ONLY ${o.her.toUpperCase()} HEAD AND ONE SHOULDER lean out from ${o.entrance ? `behind ${edge}` : "it"}, never more — ${o.her} body and legs hidden by the wall throughout; ${out} to ${held} seconds, held still${o.hold != null && o.hold <= BRIEF_HOLD_S ? ", only a moment" : ""}; ${held} to ${back} seconds, ${o.pron} pulls back and is gone; ${back} to ${total} seconds, ${again} is EMPTY to the end — in sight about ${seen} seconds in all.`;
    return { line, out, back, mid: Math.round((out + (held - out) / 2) * 10) / 10 };
  }
  const start = Math.max(1, out - 2);
  const line = `HOW ${o.pron.toUpperCase()} COMES, on this clock: 0 to ${start} seconds, ${place} is plainly EMPTY; ${start} to ${out} seconds, ${o.pron} comes out of ${o.entrance ? again : "it"} by moving, a real body movement, and stops; ${out} to ${total} seconds, ${o.pron} stays where ${o.pron} stopped, still, to the last frame.`;
  return { line, out, back: null, mid: Math.min(total - 0.5, Math.round((out + 1.5) * 10) / 10) };
}

/** THE LIGHT ON A FIGURE THAT COMES IN (the portrait rides as the take's reference and brought its grey studio light in
 *  with it): the people's light — never brighter than them. */
export const arriverLit = (pron: string): string => `${pron.charAt(0).toUpperCase() + pron.slice(1)} is lit ONLY by the people's light — as dim and warm as they are, never brighter, never a portrait's grey light.`;

/** THE STILL A FIGURE WILL COME INTO: where they come from is in it, named, visible and empty. */
export const entranceIn = (entrance: string): string => `WHERE SOMEBODY WILL COME FROM IS IN THE PICTURE: ${openingOf(entrance)}${/door|frame|arch/i.test(entrance) ? ", OPEN" : ""} — plainly visible behind or beside the people, inside the frame, its edge and frame clearly seen, dim and EMPTY beyond: nobody in it, no figure, no face.`;
