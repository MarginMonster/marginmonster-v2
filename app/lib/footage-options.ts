/* THE OPTIONS, IN THE OPEN (2026-12-13 — the owner, of the side engines' landers: "Make settings not behind a tab, need
 * to be easily there and before the generate button", and "we can make use of these feature selections and have them
 * change the placeholder hero … to align with the selections they are making").
 *
 * Every choice a found-footage camera offers, what each one means, and which camera offers which — one place, read by
 * the page (its rows of chips and its live stage), the job (footage-film.ts → footageFilmJob, which never trusts the
 * page), the writer, the pictures and the dress. Pure: no imports but types and the length rule.
 *
 *   TIME OF DAY  Day | Evening | Night (the owner: "Night vision picker is obvious … Time of day picker easy to
 *                understand"): the place's light in the writer's words, the hour on the camera's clock, and — on the
 *                fixed cameras only (house, doorbell) — night vision at Night. Every camera.
 *   PHONE        Apple | Android (its stock camera app's own layout, in our own drawing — no maker's mark),
 *                Upright 9:16 | Horizontal 16:9, Phone display | Held in hand (+ the hand's skin tone).
 *   CAMCORDER    Wide 16:9 | Square 1:1 (no upright, no hand: the owner), 90s tape | Digital.
 *   LENGTH       8 | 10 | 12 s on the hand-held cameras (the engine takes any whole length from 3 to 15); the house
 *                camera 10 to 60 s across 1 to 4 named cameras (its own rule: "time adjustable up to 1 minute").
 *   NO TIME-LAPSE CONTROL, NO NIGHT-VISION CONTROL anywhere: a time-lapse is the writer's, when the idea's own words
 *   ask for one (the outline's `lapse`); night vision is the Time of day's. */
import type { CameraLook } from "./camera-dress";
import { FOOTAGE_ONE_TAKE_SECONDS, oneTakeSeconds } from "./footage-mode.ts";

/* ---- TIME OF DAY ---- */
export const TIMES_OF_DAY = ["day", "evening", "night"] as const;
export type TimeOfDay = (typeof TIMES_OF_DAY)[number];
export const TOD_NAMES: Record<TimeOfDay, string> = { day: "Day", evening: "Evening", night: "Night" };
/** A horror's own: night. */
export const TOD_DEFAULT: TimeOfDay = "night";
export const todOf = (v: unknown): TimeOfDay | undefined => {
  const k = String(v ?? "").trim().toLowerCase();
  return (TIMES_OF_DAY as readonly string[]).includes(k) ? (k as TimeOfDay) : undefined;
};
/** The hour the camera's clock shows for it, in seconds after midnight, when the member set no time themselves:
 *  Day 14:10, Evening 19:40, Night 02:14. */
export const TOD_CLOCK: Record<TimeOfDay, number> = { day: 14 * 3600 + 10 * 60, evening: 19 * 3600 + 40 * 60, night: 2 * 3600 + 14 * 60 };
/** The time of day an hour on the clock is (for a time the member typed, or one the idea's words named). */
/** the hour a time of day prints ("14:10") when the member typed none — the one-take makers, the house's included */
export const todClockTime = (tod: TimeOfDay): string => { const s = TOD_CLOCK[tod]; return `${String(Math.floor(s / 3600)).padStart(2, "0")}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}`; };

export function todAt(seconds: number): TimeOfDay {
  const h = ((Math.floor(Number(seconds) || 0) % 86400) + 86400) % 86400 / 3600;
  return h >= 6.5 && h < 17.5 ? "day" : h >= 17.5 && h < 21.5 ? "evening" : "night";
}
/** THE FIXED CAMERAS SEE IN THE DARK: night vision on the house camera and the doorbell at Night — never by day or in
 *  the evening (colour), and never on a camera somebody holds (its place's own lamps, or the phone's flat light). */
export const FIXED_CAMS: readonly CameraLook[] = ["house"];
export const todIr = (camera: CameraLook, tod: TimeOfDay): boolean => FIXED_CAMS.includes(camera) && tod === "night";
/** The place's light, as the writer and the pictures are told it. */
export function todLight(tod: TimeOfDay, camera: CameraLook): string {
  if (tod === "day") return "IT IS DAYTIME: the place in plain daylight — sun or an overcast sky through the windows, every colour as it is; no lamp needed.";
  if (tod === "evening") return "IT IS EVENING, AT DUSK: the last blue light at the windows, the lamps just on and warm, the corners going dim.";
  return FIXED_CAMS.includes(camera)
    ? "IT IS NIGHT: the place dark, seen by the camera's own infrared — grey, grainy, eyes that catch the light."
    : "IT IS NIGHT: the place dark but for its own lamps, or only what the camera's light reaches.";
}

/* ---- THE PHONE ---- */
export const PHONE_KINDS = ["apple", "android"] as const;
export type PhoneKind = (typeof PHONE_KINDS)[number];
export const PHONE_KIND_NAMES: Record<PhoneKind, string> = { apple: "Apple", android: "Android" };
export const phoneKindOf = (v: unknown): PhoneKind => (String(v ?? "").trim().toLowerCase() === "android" ? "android" : "apple");
export const ORIENTS = ["upright", "horizontal"] as const;
export type Orient = (typeof ORIENTS)[number];
export const orientOf = (v: unknown): Orient => (String(v ?? "").trim().toLowerCase() === "horizontal" ? "horizontal" : "upright");
export const orientAspect = (o: Orient): "9:16" | "16:9" => (o === "horizontal" ? "16:9" : "9:16");

/* ---- THE CAMCORDER ---- */
export const CAM_SHAPES = ["wide", "square"] as const;
export type CamShape = (typeof CAM_SHAPES)[number];
export const camShapeOf = (v: unknown): CamShape => (String(v ?? "").trim().toLowerCase() === "square" ? "square" : "wide");
export const CAM_LOOKS = ["tape", "digital"] as const;
export type CamcorderLook = (typeof CAM_LOOKS)[number];
export const CAM_LOOK_NAMES: Record<CamcorderLook, string> = { tape: "90s tape", digital: "Digital" };
export const camcorderLookOf = (v: unknown): CamcorderLook => (String(v ?? "").trim().toLowerCase() === "digital" ? "digital" : "tape");

/* ---- THE LENGTH ---- */
/** The hand-held cameras' three lengths (the length rule's own ends and its middle). */
export const TAKE_LENGTHS = [8, 10, 12] as const;
/** THE FINISHED FILE of one take is never longer than this (2026-12-13: a doorbell take chosen at 10 s came out
 *  15.07 s — the house maker's own fifteen — and nothing measured the file before it was kept) */
export const ONE_TAKE_MOST: number = TAKE_LENGTHS[TAKE_LENGTHS.length - 1];
/** A HOUSE TAKE'S SECONDS: what it was asked for, HOUSE_PART_MIN at least, never over the walk-in's own length
 *  (`walk`: house-cam.ts → HOUSE_TAKE_SECONDS) — and, as ONE TAKE (`most`), never over the one take's rule */
export const houseTakeSeconds = (o: { seconds?: number; most?: number }, walk: number): number =>
  Math.max(HOUSE_PART_MIN, Math.min(o.most ?? walk, walk, Math.round(o.seconds ?? o.most ?? walk)));
export const LENGTH_CAMS: readonly CameraLook[] = ["phone", "camcorder", "vhs", "pov"];
/** The house camera's: up to a minute. */
export const HOUSE_LENGTHS = [10, 20, 30, 45, 60] as const;
export const HOUSE_MAX_CAMS = 4;
/** No camera's part is shorter than this, nor one take longer than HOUSE_PART_MAX (the engine's own fifteen). */
export const HOUSE_PART_MIN = 5;
export const HOUSE_PART_MAX = 15;
/** A house camera's length: one of HOUSE_LENGTHS (the nearest), ten unless said. */
export function houseSecondsOf(v: unknown): number {
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0) return HOUSE_LENGTHS[0];
  return HOUSE_LENGTHS.reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) ? b : a), HOUSE_LENGTHS[0]);
}
/** A take's length on this camera, as the rule allows it. */
export const takeSecondsFor = (camera: CameraLook, v: unknown): number =>
  camera === "house" ? houseSecondsOf(v) : LENGTH_CAMS.includes(camera) ? oneTakeSeconds(v ?? FOOTAGE_ONE_TAKE_SECONDS) : FOOTAGE_ONE_TAKE_SECONDS;
/** How many cameras a house film of these seconds can have: each at least HOUSE_PART_MIN. */
export const houseCamsMax = (seconds: number): number => Math.max(1, Math.min(HOUSE_MAX_CAMS, Math.floor(houseSecondsOf(seconds) / HOUSE_PART_MIN)));

/* ---- THE HOUSE'S CAMERAS ---- */
export type HouseCam = { room: string; name: string };
/** A camera's name as it is shown on the footage: plain letters, numbers, spaces and a few marks; 18 at most; upper case
 *  as a camera prints it. */
export const CAM_NAME_MAX = 18;
export const camNameOf = (v: unknown): string =>
  String(v ?? "").normalize("NFKC").replace(/[^\p{L}\p{N} .#&/-]+/gu, "").replace(/\s+/g, " ").trim().slice(0, CAM_NAME_MAX);
/** THE CAMERA'S NAME IS ITS ROOM (2026-12-13 — live, two cameras typed "Back door" and "Kitchen" were written as the
 *  hallway and the living room, their positions' defaults, and the names were only labels on the footage). A name that
 *  is a house's own room ("Kitchen", "Kids room", "Lounge") is that room; any other name is A PLACE OF ITS OWN, its key
 *  "own-" and the name's words (house-cam.ts → houseRoom draws it from the name). Undefined: no name typed. */
const ROOM_WORDS: ReadonlyArray<[string, RegExp]> = [
  ["kitchen", /^(?:the |my |our )?(?:kitchen|kitchenette)$/i],
  ["living", /^(?:the |my |our )?(?:living ?room|lounge|front room|sitting room|family room|den|tv room)$/i],
  ["bedroom", /^(?:the |my |our )?(?:(?:master |main |spare |guest |my |mum'?s |mom'?s |dad'?s )?bed ?room|master|bed)$/i],
  ["hallway", /^(?:the |my |our )?(?:hall|hallway|landing|upstairs hall|corridor)$/i],
  ["nursery", /^(?:the |my |our )?(?:nursery|baby'?s? ?room|kids'? ?room|kid'?s ?room|children'?s room)$/i],
];
export const OWN_ROOM = "own-";
export function camRoomOf(name: unknown, rooms: ReadonlyArray<{ key: string; name: string }>): string | undefined {
  const n = camNameOf(name);
  if (!n) return undefined;
  const same = rooms.find((r) => r.name.toLowerCase() === n.toLowerCase());
  if (same) return same.key;
  const hit = ROOM_WORDS.find(([key, re]) => rooms.some((r) => r.key === key) && re.test(n));
  if (hit) return hit[0];
  const slug = n.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-+|-+$/g, "").slice(0, 24);
  return slug ? `${OWN_ROOM}${slug}` : undefined;
}
/** THE ROOM A HOUSE TAKE OF THE MEMBER'S OWN WORDS IS IN, when no room was picked (2026-12-13 — the coordinator's rule,
 *  on 144c6566): the FIRST camera's name as typed is its room (camRoomOf) — never the room of a card they tapped and
 *  then wrote over. A camera with no name, or only the default "CAM n", says nothing: undefined (the caller's "living"). */
export function namedCamRoom(v: unknown, rooms: ReadonlyArray<{ key: string; name: string }>): string | undefined {
  let list: unknown = v;
  if (typeof v === "string") { try { list = JSON.parse(v); } catch { list = null; } }
  if (!Array.isArray(list) || !list.length) return undefined;
  const name = camNameOf((list[0] as { name?: unknown })?.name);
  if (!name || /^cam\s*\d+$/i.test(name)) return undefined;
  return camRoomOf(name, rooms);
}
/** The cameras posted (JSON or an array), cleaned: 1…HOUSE_MAX_CAMS, each a room and a name — THE NAME TYPED IS THE
 *  ROOM (camRoomOf); a camera with no name keeps the room posted and is called by it; none posted → the one room given. */
export function houseCamsOf(v: unknown, rooms: ReadonlyArray<{ key: string; name: string }>, fallback: string): HouseCam[] {
  let list: unknown = v;
  if (typeof v === "string") { try { list = JSON.parse(v); } catch { list = null; } }
  const roomOf = (k: unknown) => rooms.find((r) => r.key === String(k ?? "")) || null;
  const out: HouseCam[] = [];
  if (Array.isArray(list)) {
    for (const c of list.slice(0, HOUSE_MAX_CAMS)) {
      const r = roomOf((c as { room?: unknown })?.room);
      const name = camNameOf((c as { name?: unknown })?.name);
      const own = camRoomOf(name, rooms);
      if (!r && !own) continue;
      out.push({ room: own || (r as { key: string }).key, name: name || (r as { name: string }).name });
    }
  }
  if (!out.length) { const r = roomOf(fallback) || rooms[0]; out.push({ room: r.key, name: r.name }); }
  return out;
}
/** THE HOUSE FILM'S PARTS: the length shared out between its cameras, in camera order; a camera's share longer than one
 *  take is several takes on that same fixed camera (carried frame to frame, the clock running straight on). */
export function houseParts(seconds: number, cams: readonly HouseCam[]): Array<{ cam: number; room: string; name: string; seconds: number }> {
  const total = houseSecondsOf(seconds);
  const n = Math.max(1, Math.min(cams.length, houseCamsMax(total)));
  const parts: Array<{ cam: number; room: string; name: string; seconds: number }> = [];
  let left = total;
  for (let c = 0; c < n; c++) {
    const share = c === n - 1 ? left : Math.round(total / n);
    left -= share;
    const k = Math.max(1, Math.ceil(share / HOUSE_PART_MAX));
    let rest = share;
    for (let j = 0; j < k; j++) {
      const s = j === k - 1 ? rest : Math.round(share / k);
      rest -= s;
      parts.push({ cam: c, room: cams[c].room, name: cams[c].name, seconds: s });
    }
  }
  return parts;
}

/** WHICH ROWS EACH CAMERA SHOWS, in order (the doorbell is the house camera on its porch). */
export type OptionRow = "fear" | "porch" | "where" | "tod" | "length" | "phoneKind" | "orient" | "view" | "shape" | "camLook" | "houseLength" | "houseCams" | "date" | "pov" | "tapeYear" | "tapeWear";
export function optionRows(camera: CameraLook, doorbell = false): OptionRow[] {
  // (WHERE, round 4: the doorbell's porches first — its place is what it is; a hand-held camera's place before its light)
  // (THE SCARY METER AND THE JUMPSCARE — scare-dial.ts: ONE row, the same on all six, last — right above REC)
  if (camera === "house") return doorbell ? ["porch", "tod", "date", "fear"] : ["tod", "houseLength", "houseCams", "date", "fear"];
  if (camera === "phone") return ["phoneKind", "orient", "view", "where", "tod", "length", "fear"];
  if (camera === "camcorder") return ["shape", "camLook", "where", "tod", "length", "date", "fear"];
  if (camera === "pov") return ["pov", "tod", "length", "fear"];
  // (THE TAPE, round 3: the year it was recorded and how worn it is — in the open, before the time and the length)
  if (camera === "vhs") return ["tapeYear", "tapeWear", "where", "tod", "length", "fear"];
  return ["tod"];
}
