/* "MORE IN …" AND THE STEP LINES — data, so a house can hand in its own (the owner, 2026-12-09: "a 'More Horror' for all
 * of the special categories … a place where we advertise other style things and pre prompts designed for certain
 * effects. But we need it to not look too busy" — and of the first try: "we're selling too hard into horror … that
 * placement makes it appear like part of the flow, not additional categories within horror. We're going for premium").
 *
 * 2026-12-12 — SEVEN FORMATS, NOT SIX PROMPTS (the owner: "The more in horror design is unique, hard to achieve through
 * the main prompt outcomes. Like the found footage one"; the six prompt tiles were "weak"). The room holds only what the
 * idea box cannot make: four found-footage cameras and three formats of its own. Two of the old prompts live on in
 * Suggest a plot (surprise-pools.ts); the rest are gone.
 *
 * A card is one of:
 *   camera   a found-footage look: the found-footage maker, that look picked (its own page; an operator's until priced)
 *   format   a format of its own — `soon` while it is not built yet: shown, never tapped
 *   prompt   a ready-made starting point (words into the idea box, its telling picked) — kept for a house that has them
 *   cameras  the old "Caught on camera" door (a list of cameras) — kept for a house that has it
 * Every word is said through t(). Nothing here stores, sends or spends anything. */

/** A found-footage look a camera card opens the maker at (camera-dress.ts → CameraLook). */
export type MoreLook = "phone" | "camcorder" | "house";
/** A format of the room's own. */
export type MoreFormat = "doorbell" | "vhs" | "pov" | "exorcism";
export type MoreGo =
  | { kind: "prompt"; idea: string; pick: string }
  | { kind: "cameras" }
  | { kind: "camera"; look: MoreLook }
  | { kind: "format"; format: MoreFormat; href?: string };

export type MoreTile = {
  key: string;
  /** a short name, and ONE plain line that says what you get — through t() */
  name: string;
  line: string;
  /** which group of the room it stands in (MoreShelf.groups) */
  group?: string;
  /** its picture (public/…) and, where there is one, a short quiet clip that loops on it — none: a marked placeholder,
   *  never stand-in art */
  still?: string;
  clip?: string;
  /** not built yet: shown, marked "Coming soon", never tapped */
  soon?: boolean;
  /** 18+ — its own card says so, and its page asks */
  adult?: boolean;
  go: MoreGo;
};
export type StepLines = { idea: string; tells: string; cast: string; monster: string; length: string };
export type MoreShelf = {
  /** the switch's second word ("More in Horror") — also the heading of its view */
  label: string;
  /** one plain line under the heading */
  line: string;
  /** the room's groups, in order — a tile names its own; none: one group of everything */
  groups?: ReadonlyArray<{ key: string; name: string }>;
  tiles: readonly MoreTile[];
  /** what anybody who is not an operator sees instead, until the owner prices the formats (HorrorHallV2 → shelfFor) */
  memberShelf?: MoreShelf;
  steps: StepLines;
};

/** The most cards a view shows. */
export const MORE_MAX = 7;

/** A shelf's tiles, grouped as it says (a group with nothing in it is not shown); a shelf with no groups is one. */
export function moreGroups(shelf: MoreShelf, tiles: readonly MoreTile[] = shelf.tiles): Array<{ key: string; name: string; tiles: MoreTile[] }> {
  if (!shelf.groups?.length) return [{ key: "all", name: "", tiles: [...tiles] }];
  return shelf.groups.map((g) => ({ ...g, tiles: tiles.filter((x) => x.group === g.key) })).filter((g) => g.tiles.length > 0);
}

const L = "/landing/";
/** TODAY'S ROOM, KEPT FOR A MEMBER (the coordinator, 2026-12-12: "a non-admin keeps the room exactly as it is live today"
 *  — the old six tiles and their behaviour: the cameras where offered, five starting points, each a prompt made for it on
 *  the telling that shows it best) — until the owner prices the formats. */
export const MORE_HORROR_CLASSIC: MoreShelf = {
  label: "More in Horror",
  line: "Ready-made starting points. Tap one to begin.",
  tiles: [
    { key: "cameras", name: "Caught on camera", line: "Phone and CCTV style", still: `${L}ff-cam-house.jpg`, clip: `${L}ff-cam-house.mp4`, go: { kind: "cameras" } },
    { key: "jump", name: "The jump scare", line: "Quiet build, one shock", still: `${L}ff-scare-lookup.jpg`,
      go: { kind: "prompt", pick: "told", idea: "A babysitter checks on the sleeping baby; the hallway is silent and empty for a long moment, then something is suddenly standing right behind her." } },
    { key: "bed", name: "Under the bed", line: "A classic bedtime fear", still: `${L}ff-scare-bed.jpg`,
      go: { kind: "prompt", pick: "acted", idea: "A kid swears something lives under the bed; their dad kneels down to look with a flashlight, and something looks back." } },
    { key: "smile", name: "The smile", line: "Something is off", still: `${L}ff-scare-smile.jpg`,
      go: { kind: "prompt", pick: "acted", idea: "Two roommates notice the neighbour across the street has been smiling at their window all night, without moving." } },
    { key: "stairs", name: "On the stairs", line: "Told in still photos", still: `${L}ff-scare-stairs.jpg`,
      go: { kind: "prompt", pick: "still", idea: "A family's holiday photos: in each one, a figure at the bottom of the stairs stands one step closer to the camera." } },
    { key: "knock", name: "The 3 a.m. knock", line: "A late-night visitor", still: `${L}ff-scare-welfare.jpg`,
      go: { kind: "prompt", pick: "told", idea: "At 3 a.m. someone knocks and says it is the police doing a welfare check, but the voice sounds exactly like her husband, who is asleep beside her." } },
  ],
  steps: {
    idea: "Type what happens.",
    tells: "Tap one",
    cast: "Tap an actor to swap them, or add cast.",
    monster: "Pick the anomaly, or go without one",
    length: "Drag to choose how long",
  },
};

/** HORROR'S: four found-footage cameras, and three formats only this room makes. */
export const MORE_HORROR: MoreShelf = {
  label: "More in Horror",
  line: "Formats you can only make here.",
  groups: [{ key: "footage", name: "Found footage" }, { key: "only", name: "Only here" }],
  memberShelf: MORE_HORROR_CLASSIC,
  tiles: [
    // (the cameras' pictures are real takes of each look: the phone's recording screen, the camcorder's tape, the house
    //  camera's corner — /landing/ff-way-*.mp4 and ff-cam-house.mp4)
    { key: "phone", group: "footage", name: "iPhone recording", line: "Shaky phone footage, filmed as it happens", still: `${L}ff-way-phone.jpg`, clip: `${L}ff-way-phone.mp4`, go: { kind: "camera", look: "phone" } },
    { key: "camcorder", group: "footage", name: "Camcorder", line: "Home-video tape with a date stamp", still: `${L}ff-way-camcorder.jpg`, clip: `${L}ff-way-camcorder.mp4`, go: { kind: "camera", look: "camcorder" } },
    { key: "house", group: "footage", name: "House camera", line: "A fixed camera in the corner of a room", still: `${L}ff-cam-house.jpg`, clip: `${L}ff-cam-house.mp4`, go: { kind: "camera", look: "house" } },
    { key: "doorbell", group: "footage", name: "Doorbell camera", line: "Porch camera at night, and a knock", still: `${L}ff-cam-doorbell.jpg?v=3`, clip: `${L}ff-cam-doorbell.mp4?v=3`, go: { kind: "format", format: "doorbell", href: "/web/found-footage?camera=doorbell" } },
    // (its picture: a real take dressed in the tape's own look, by local ffmpeg — camera-dress.ts → "vhs")
    { key: "vhs", group: "only", name: "Creepy VHS", line: "A tape someone shouldn't have", still: `${L}ff-cam-vhs.jpg?v=3`, clip: `${L}ff-cam-vhs.mp4?v=3`, go: { kind: "format", format: "vhs", href: "/web/found-footage?camera=vhs" } },
    { key: "pov", group: "only", name: "Horror POV", line: "Walk through it. You set how scary", still: `${L}ff-cam-pov.jpg?v=3`, clip: `${L}ff-cam-pov.mp4?v=3`, go: { kind: "format", format: "pov", href: "/web/found-footage?camera=pov" } },
    { key: "exorcism", group: "only", name: "Exorcism", line: "A cinematic rite. 18+", soon: true, adult: true, go: { kind: "format", format: "exorcism" } },
  ],
  steps: {
    idea: "Type what happens.",
    tells: "Tap one",
    cast: "Tap an actor to swap them, or add cast.",
    monster: "Pick the anomaly, or go without one",
    length: "Drag to choose how long",
  },
};
