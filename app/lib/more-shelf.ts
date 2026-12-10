/* THE "MORE" SHELF AND THE STEP LINES — data, so a house can hand in its own (the owner, 2026-12-09: "Potentially we also
 * need a 'More Horror' for all of the special categories instead of just the caught on cam singular … a place where we
 * advertise other style things and pre prompts designed for certain effects. But we need it to not look too busy" — and
 * "If we get horror right we can use the 'concept' for the other hubs").
 *
 * A shelf is: its door's words (the hall's left hotspot), its heading, at most SIX tiles, and the one plain line under
 * each step of the studio. A tile is one of two things:
 *   prompt   a ready-made prompt for an effect: its words go into the idea box and its telling is picked — ready to Start
 *   cameras  the house's own cameras (Caught on camera): its tile opens them, each still its own link (found footage)
 * Every word is said through t(). Nothing here stores, sends or spends anything. */

export type MoreTile = {
  key: string;
  /** 2–4 words, and one short line — through t() */
  name: string;
  line: string;
  /** its picture (public/…) and, where there is one, a short silent clip that loops on it */
  still: string;
  clip?: string;
  go: { kind: "prompt"; idea: string; pick: string } | { kind: "cameras" };
};
export type StepLines = { idea: string; tells: string; cast: string; monster: string; length: string };
export type MoreShelf = {
  door: { title: string; line: string };
  heading: string;
  tiles: readonly MoreTile[];
  steps: StepLines;
};

/** The most tiles a shelf shows ("not too busy"). */
export const MORE_MAX = 6;

const L = "/landing/";
/** HORROR'S: its cameras, and five effects — each a prompt made for it, on the telling that shows it best. */
export const MORE_HORROR: MoreShelf = {
  door: { title: "More horror", line: "Real-looking footage, scares and more" },
  heading: "More horror",
  tiles: [
    { key: "cameras", name: "Caught on camera", line: "Real phone or security footage", still: `${L}ff-cam-house.jpg`, clip: `${L}ff-cam-house.mp4`, go: { kind: "cameras" } },
    { key: "jump", name: "The jump scare", line: "Quiet, quiet — then it's there", still: `${L}ff-scare-lookup.jpg`,
      go: { kind: "prompt", pick: "told", idea: "A babysitter checks on the sleeping baby; the hallway is silent and empty for a long moment, then something is suddenly standing right behind her." } },
    { key: "bed", name: "Under the bed", line: "Something is under there", still: `${L}ff-scare-bed.jpg`,
      go: { kind: "prompt", pick: "acted", idea: "A kid swears something lives under the bed; their dad kneels down to look with a flashlight, and something looks back." } },
    { key: "smile", name: "The smile", line: "Someone smiling who shouldn't be", still: `${L}ff-scare-smile.jpg`,
      go: { kind: "prompt", pick: "acted", idea: "Two roommates notice the neighbour across the street has been smiling at their window all night, without moving." } },
    { key: "stairs", name: "On the stairs", line: "Every photo, one step closer", still: `${L}ff-scare-stairs.jpg`,
      go: { kind: "prompt", pick: "still", idea: "A family's holiday photos: in each one, a figure at the bottom of the stairs stands one step closer to the camera." } },
    { key: "knock", name: "The 3 a.m. knock", line: "Don't open the door", still: `${L}ff-scare-welfare.jpg`,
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
