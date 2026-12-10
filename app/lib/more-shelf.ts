/* "MORE IN …" AND THE STEP LINES — data, so a house can hand in its own (the owner, 2026-12-09: "a 'More Horror' for all
 * of the special categories … a place where we advertise other style things and pre prompts designed for certain
 * effects. But we need it to not look too busy" — and of the first try: "we're selling too hard into horror … that
 * placement makes it appear like part of the flow, not additional categories within horror. We're going for premium").
 *
 * So: OUT OF THE FLOW. The top of the house has a two-way switch — "Make a film | More in Horror" — and "More in …" is a
 * calm grid of categories (a poster, a name, one plain line), at most SIX. A category is one of two things:
 *   prompt   a ready-made starting point: its words go into the idea box and its telling is picked — back in "Make a film"
 *   cameras  the house's own cameras (Caught on camera), where they are offered: its own page, each camera a link
 * And the one plain line under each step of the studio. Every word is said through t(). Nothing here stores, sends or
 * spends anything. */

export type MoreTile = {
  key: string;
  /** a short name, and one short neutral line — through t() */
  name: string;
  line: string;
  /** its picture (public/…) and, where there is one, a short quiet clip that loops on it */
  still: string;
  clip?: string;
  go: { kind: "prompt"; idea: string; pick: string } | { kind: "cameras" };
};
export type StepLines = { idea: string; tells: string; cast: string; monster: string; length: string };
export type MoreShelf = {
  /** the switch's second word ("More in Horror") — also the heading of its view */
  label: string;
  /** one plain line under the heading */
  line: string;
  tiles: readonly MoreTile[];
  steps: StepLines;
};

/** The most categories a view shows ("not too busy"). */
export const MORE_MAX = 6;

const L = "/landing/";
/** HORROR'S: its cameras, and five starting points — each a prompt made for it, on the telling that shows it best. */
export const MORE_HORROR: MoreShelf = {
  label: "More in Horror",
  line: "Ready-made starting points. Tap one to begin.",
  tiles: [
    { key: "cameras", name: "Caught on camera", line: "Phone and security-camera style", still: `${L}ff-cam-house.jpg`, clip: `${L}ff-cam-house.mp4`, go: { kind: "cameras" } },
    { key: "jump", name: "The jump scare", line: "A quiet build, one sharp moment", still: `${L}ff-scare-lookup.jpg`,
      go: { kind: "prompt", pick: "told", idea: "A babysitter checks on the sleeping baby; the hallway is silent and empty for a long moment, then something is suddenly standing right behind her." } },
    { key: "bed", name: "Under the bed", line: "A classic bedtime fear", still: `${L}ff-scare-bed.jpg`,
      go: { kind: "prompt", pick: "acted", idea: "A kid swears something lives under the bed; their dad kneels down to look with a flashlight, and something looks back." } },
    { key: "smile", name: "The smile", line: "Something not quite right", still: `${L}ff-scare-smile.jpg`,
      go: { kind: "prompt", pick: "acted", idea: "Two roommates notice the neighbour across the street has been smiling at their window all night, without moving." } },
    { key: "stairs", name: "On the stairs", line: "Told in still photographs", still: `${L}ff-scare-stairs.jpg`,
      go: { kind: "prompt", pick: "still", idea: "A family's holiday photos: in each one, a figure at the bottom of the stairs stands one step closer to the camera." } },
    { key: "knock", name: "The 3 a.m. knock", line: "A late-night visitor", still: `${L}ff-scare-welfare.jpg`,
      go: { kind: "prompt", pick: "told", idea: "At 3 a.m. someone knocks and says it is the police doing a welfare check, but the voice sounds exactly like her husband, who is asleep beside her." } },
  ],
  steps: {
    idea: "Type what happens, or tap an idea below",
    tells: "Pick how your film looks — tap a card",
    cast: "These are your actors — tap one to swap them, or add someone.",
    monster: "Pick the monster, or we’ll make one for you",
    length: "Drag to choose how long",
  },
};
