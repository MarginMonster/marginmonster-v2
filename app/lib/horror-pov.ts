/* HORROR POV (Phase C, 2026-12-12 — the owner's "horror POV with a scary meter").
 *
 * A found-footage camera of its own: no device, no screen, no overlay — the picture is what the one walking SEES, and it
 * moves with every step (camera-dress.ts → the "pov" look, the body cam's walk without its marks). In the maker it is
 * three things, simple enough for a child: PICK A PLACE, SLIDE THE METER, WRITE.
 *
 *   the place   one of a few real places, each said in words a picture model draws the same every time
 *   the meter   1–5: low is only WRONG DETAILS (a door open that was shut, somebody standing too still far off); high is
 *               JUMP SCARES (somebody suddenly right there). Every level holds the realism rule: anything frightening
 *               is a PERSON who is wrong — never a monster, never anything that looks made by a computer.
 *
 * Both ride on the film's outline (footage-film.ts → FootageOutline.pov) and are told to every writer of it: the
 * outline's, another take's and the direction's. Pure: no calls. Admin-only, like the whole maker, until it is priced. */

export type PovPlace = { key: string; name: string; words: string };

/** The places a POV can walk through — each a real, ordinary place, said once and drawn the same in every moment. */
export const POV_PLACES: readonly PovPlace[] = [
  { key: "house", name: "Dark house", words: "an ordinary family house at night with every light off: a narrow hallway with a runner rug, doors along it, a staircase going up into darkness" },
  { key: "basement", name: "Basement", words: "an unfinished basement at night: bare concrete floor, a single bulb on a cord, shelves of old paint tins and boxes, a furnace in the far corner" },
  { key: "woods", name: "Woods", words: "a path through dense woods at night: tall bare trunks close on both sides, dead leaves underfoot, the path bending out of sight ahead" },
  { key: "hospital", name: "Old hospital", words: "a long hospital corridor at night, closed for years: pale green walls, a row of doors with small windows, an empty wheelchair, half the ceiling lights dead" },
  { key: "school", name: "Empty school", words: "a school corridor at night after everyone has gone home: rows of metal lockers, classroom doors with dark windows, a fire exit sign glowing at the far end" },
  { key: "garage", name: "Parking garage", words: "a concrete multi-storey parking garage at night: low ceiling, painted pillars, a few parked cars, flickering strip lights, the ramp going down into darkness" },
];

export const POV_SCARY_MIN = 1;
export const POV_SCARY_MAX = 5;
/** What the meter says under the slider, in a word or two. */
export const POV_SCARY_NAMES: readonly string[] = ["Just wrong", "Uneasy", "Creepy", "Scary", "Jump scares"];

/** What each level means, as the writers are told it. */
const SCARY_RULES: readonly string[] = [
  "HOW SCARY: 1 of 5 — ONLY WRONG DETAILS. Nothing jumps, nothing rushes, nobody comes close. Small things that are wrong: a door open that was shut, a chair turned to face the wall, somebody standing perfectly still far off who is gone the next time. The viewer should feel it, not be shown it.",
  "HOW SCARY: 2 of 5 — UNEASY. Wrong details, and once or twice a person seen far off, standing too still, too long. Nothing jumps; nobody comes close.",
  "HOW SCARY: 3 of 5 — CREEPY. The person is closer every moment and never seen moving — only nearer each time the view comes back. At most one sudden sound. No jump scare.",
  "HOW SCARY: 4 of 5 — SCARY. It builds as at 3, and the payoff is ONE jump scare: the person is suddenly right there, close to the eyes, when the view turns.",
  "HOW SCARY: 5 of 5 — JUMP SCARES. Fast and frightening: the person is suddenly there in more than one moment, and at the payoff steps or lunges straight at the eyes. Still no blood, nobody hurt.",
];

/** THE REALISM RULE, at every level. */
export const POV_REAL = "Anything frightening is a PERSON who is wrong — standing too still, a smile far too wide, too tall, a face that does not blink — real, in real clothes, in a real place. Never a monster, a creature, a ghost effect, glowing eyes, or anything that looks made by a computer.";

/** `nobody` (2026-12-14, the owner: "the cast selection needs optional (could potentially just be ominous walking through
 *  eerie setting)"): the member left WHO'S IN IT empty — nobody is in the film, and nothing is cast. */
export type HorrorPov = { place: string; scary: number; nobody?: boolean };
/** …AN EMPTY WALK: what its writer is told in place of the meter's figure and the realism rule (both are about a person). */
export const POV_EMPTY = "NOBODY IS THERE: this is a walk through an EMPTY place, and nobody and nothing is ever seen in it — no person, no figure, no face, no shape, no creature, not even far off or in a doorway. The dread comes from the place itself: a door ajar that was shut, a light that goes out behind, something that has been moved, a sound from a room ahead, a corridor longer than it should be. The meter sets how much of that happens: at 1 one small wrong thing, at 5 several, close together, ending on the worst.";
/** …and its THE THING, for the writer: nothing recurs, because nothing is there. */
export const POV_NOBODY_THING = 'THE THING: "" — nobody and nothing is ever seen in this film (NOBODY IS THERE, below).';

/** THE IDEA'S OWN PLACE (2026-12-13): the writer put the walk somewhere none of the chips is — no chip is lit, and every
 *  writer is told the place is the one the idea's words name. */
export const POV_OWN = "own";
/** Which chip a written place is (its words, the writer's), else POV_OWN. The narrower places are asked first: a
 *  house's basement is the basement. */
const PLACE_WORDS: ReadonlyArray<[string, RegExp]> = [
  ["basement", /\b(?:basement|cellar)\b/i],
  ["garage", /\b(?:parking|car park|multi-?storey|garage)\b/i],
  ["hospital", /\b(?:hospital|ward|asylum|sanatorium|clinic)\b/i],
  ["school", /\b(?:school|classroom|lockers?)\b/i],
  ["woods", /\b(?:woods?|forest|trees|trail)\b/i],
  ["house", /\b(?:house|home|hallway|landing|staircase|bedroom|living room|kitchen)\b/i],
];
export const povPlaceOf = (words: unknown): string => PLACE_WORDS.find(([, re]) => re.test(String(words ?? "")))?.[0] ?? POV_OWN;
export const povPlace = (key: unknown): PovPlace | undefined => POV_PLACES.find((p) => p.key === String(key ?? "").trim().toLowerCase());
/** The meter, held to 1–5 (anything unreadable is the middle). */
export const povScary = (v: unknown): number => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.max(POV_SCARY_MIN, Math.min(POV_SCARY_MAX, n)) : 3;
};
/** A POV's choices as a page or a record sent them, checked — a place the app has, the meter in range — or undefined. */
export function cleanPov(raw: unknown): HorrorPov | undefined {
  const o = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : null;
  const nobody = o?.nobody === true || o?.nobody === "1" || o?.nobody === "true" ? { nobody: true as const } : {};
  if (String(o?.place ?? "").trim().toLowerCase() === POV_OWN) return { place: POV_OWN, scary: povScary(o?.scary), ...nobody };
  const place = povPlace(o?.place);
  return place ? { place: place.key, scary: povScary(o?.scary), ...nobody } : undefined;
}

/** WHAT EVERY WRITER OF A POV FILM IS TOLD: whose eyes these are, the place, the meter, the realism rule. */
export function povLines(p: HorrorPov): string[] {
  const own = p.place === POV_OWN, place = povPlace(p.place) || POV_PLACES[0];
  return [
    "IT IS A POINT OF VIEW: the picture is exactly what the one walking sees, through their own eyes — it is not a phone or a camera recording: no screen, nothing written. They are never seen; the view moves with every step and every turn of the head.",
    own ? "THE PLACE: the one THE IDEA's own words name — every moment is in it." : `THE PLACE (the member picked it — every moment is in it): ${place.words}.`,
    ...(p.nobody ? [POV_EMPTY] : [SCARY_RULES[povScary(p.scary) - 1], POV_REAL]),
  ];
}
