/* A HOUSE, SEEN BY ITS OWN CAMERAS — found footage from the cameras on the walls.
 *
 * The owner, 2026-11-24: "Found footage from house camera POVs also" — "Like this overlay" (a screenshot of a
 * home security camera) — "Need designated editing tools for found footage (like time lapse) hours go by on the
 * counter in seconds and the creepy hero stands over someone sleeping … if we put it as a scene setting it would
 * maximize easiness" — and: "Found footage would need to remember rooms even when panning to other cams in the
 * house". On the first cut built from this: "he needs to walk into the room no time lapse, then time lapse, it
 * appeared that he just spawned in instead of it being genuinely cinematic".
 *
 * So a HOUSE is kept, and it is made of ROOMS, one camera each:
 *   1. THE FIRST ROOM is drawn from words — an empty room, seen from a fixed camera high in its corner, at night
 *      in infrared.
 *   2. EVERY OTHER ROOM is drawn FROM the first ("another room of the same house": the same walls, floor, doors
 *      and the same kind of camera) — so cutting from one camera to the next is the same house.
 *   3. A SCENE in a room is drawn FROM that room's own empty picture with only what the scene adds (somebody
 *      asleep, the thing standing in it) — the room itself never changes between scenes.
 *   4. THE TAKE starts on the room as it is, and the direction arrives at the scene ("exactly as in" it): the
 *      camera never moves; the engine is given no word to speak (take.ts says why). The thing WALKS IN — the
 *      whole way, at real time: told only where it ends up, the engine made it appear from nowhere.
 *   5. THE CLOCK runs on across the cameras (cutClocks): a cut to another camera picks the time up where the
 *      last one left it, plus the moment it took to get to the next room — and across takes made days apart
 *      (houseNight): the house's night goes on until dawn, and the next take starts the next night.
 * A TIME-LAPSE is a scene SETTING (camera-dress.ts → TimeLapse), never something the prompt has to ask for:
 * each scare carries the window its stillness falls in, measured on a real take.
 *
 * Pure: the drawing, the rolling and the dressing are house-take.server.ts's (scratchpad t45/cam/ proved each
 * step on 2026-11-24: an empty living room, a bedroom drawn from it, a figure drawn into each — then the
 * walk-in, h-bed-walkin.txt, rolled at 15 seconds). */

import { camDate, clockAt, type HouseClock, type TimeLapse } from "./camera-dress.ts";
import { CHILD_SAFE, NO_FIGURE_FIELD, THING_PERSON, castBrief, childSafe, type FootageCast } from "./footage-cast.ts";
import { FEAR_TAKE, faceFillsFrame, jumpClock, jumpStyle, type Fear } from "./scare-dial.ts";
import { clauseCut } from "./clause-cut.ts";
import { MOUTH_DEPTH, OPEN_MOUTH_SIG, irSignature, mouthDepthOf, signatureFeatures } from "./figure-pose.ts";

/** What every house camera's picture is — said once, the same for every room. */
export const HOUSE_CAMERA = "A single frame from a home security camera's own recording: a fixed camera mounted high in the corner of a room, looking down across the whole room through a wide-angle lens, so the walls and the ceiling line bow slightly outward toward the edges. The picture fills the whole frame from edge to edge — no black circle, no round vignette, no black corners. It is night and the camera is in infrared night vision: black and white with a faint cold cast, soft, grainy, a little compressed; the middle of the room washed pale by the infrared, the far corners falling away into darkness. It is real footage of a real room — never CGI, never a 3D render, never an illustration.";
const NO_WRITING = "Nothing written anywhere in the picture: no date, no time, no text, no watermark.";

/** How long a house-camera take is, in seconds — the engine's longest (it takes 3 to 15): a walk in, a long
 *  stillness and one slow movement need all of it. */
export const HOUSE_TAKE_SECONDS = 15;

export type HouseRoom = {
  key: string;
  /** what the camera is called on screen, e.g. "CAM 1" */
  cam: string;
  /** the room's name, e.g. "Living room" */
  name: string;
  /** the room as it is with nobody in it — its furniture and its doors */
  empty: string;
  /** A PLACE WITH A CAMERA OF ITS OWN (the porch's doorbell): every sentence that says where the camera is and how it
   *  sees, in that place's own words. Unset: a room's camera, high in its corner — the words as they always were. */
  camera?: PlaceCamera;
};

/** THE WORDS OF A PLACE'S OWN CAMERA — read wherever a house camera is described (the picture, the scene, the take,
 *  the writers), so a place is never threaded through as an option: it carries its words with it. */
export type PlaceCamera = {
  /** what the camera is called on screen */
  camName: string;
  /** the dress it is finished in (camera-dress.ts → dressFilter) */
  look: "doorbell";
  /** the picture it records — HOUSE_CAMERA's sentence, for this place */
  shot: string;
  /** "the same room, the same camera high in the corner…", for this place */
  scene: string;
  /** the take's first sentence: where the camera is and what it records, in `light` */
  take: (light: string) => string;
  /** the camera as a film's writers are told it (footage-film.ts → CAMERA_WORDS) */
  words: string;
  /** the outline writer's "nobody is filming" line */
  outline: string;
  /** the direction writer's first sentence, for `n` moments */
  direction: (n: number) => string;
  /** the direction writer's two kinds of moment */
  kinds: string;
  /** the take writer's first line, and how the scares that work are built here */
  writer: string;
  build: string;
  /** the take writer's "door" field: where it comes from */
  door: string;
  /** a "door" answer that names a way in to this place */
  ways: RegExp;
  /** it comes the whole way, slowly (`the`: the thing; `from`: where it comes from) */
  comes: (the: string, from: string, pro: string, Pro: string) => string;
  /** …or the way somebody really would (a plain moment) */
  walks: (the: string, from: string, pro: string, Pro: string) => string;
  /** nobody comes */
  nobody: string;
};

/** The rooms a house can have a camera in. The first one in a house is the one the others are drawn from. */
export const HOUSE_ROOMS: ReadonlyArray<Omit<HouseRoom, "cam">> = [
  { key: "living", name: "Living room", empty: "An ordinary living room in an ordinary house: a sofa with a crumpled blanket on it, a low coffee table with a mug on it, a floor lamp that is switched off, a closed white panel door in the left wall, and an open doorway to a dark hallway in the far wall. Wooden floor, plain painted walls, white door frames and skirting." },
  { key: "bedroom", name: "Bedroom", empty: "A small bedroom: a double bed against the far wall with its head to the wall, its pale duvet turned back; a nightstand with an unlit lamp beside the bed; a closed wardrobe on the left; the bedroom door standing half open on the right, with black darkness beyond it." },
  { key: "hallway", name: "Hallway", empty: "A long narrow upstairs hallway: closed white doors along both sides, a runner rug down the middle of the wooden floor, the top of a staircase at the far end with its banister, and at the very end a dark window." },
  { key: "kitchen", name: "Kitchen", empty: "A small kitchen: counters along two walls, a sink under a dark window, a fridge humming in the corner, a small table with two chairs, and a doorway to a dark hall." },
  { key: "nursery", name: "Nursery", empty: "A child's bedroom: a small bed with a patterned quilt, a shelf of stuffed toys, a toy chest, a rocking chair in the corner, a closet door left a hand's width open, the bedroom door ajar onto darkness." },
];

/** THE PORCH (Phase B, 2026-12-12 — the owner's "Doorbell camera"): the front of the house, as the doorbell beside its
 *  door sees it. A PLACE, with its camera's own words — never one of the rooms a house film's writer is offered
 *  (HOUSE_ROOMS): a doorbell film is all porch, and a house film is all rooms. Not rolled yet: written from the
 *  walk-in's wording, which was. */
export const PORCH: Omit<HouseRoom, "cam"> & { camera: PlaceCamera } = {
  key: "porch",
  name: "Front porch",
  empty: "The front porch of an ordinary house: the porch boards and a doormat right below the camera, two wooden posts holding up the porch roof, three steps down to a short concrete path, the path running straight out across a dark front lawn to the pavement and a street lamp far off, a low hedge along the left.",
  camera: {
    camName: "FRONT DOOR",
    look: "doorbell",
    shot: "A single frame from a video doorbell's own recording: the camera is in the doorbell beside a front door at chest height, looking straight out across the porch through a very wide fisheye lens, so the porch posts and the edges of the picture bow strongly outward and the middle bulges toward the lens. The picture fills the whole frame from edge to edge — no black circle, no black corners. It is night and the doorbell is in infrared night vision: black and white, soft, grainy, heavily compressed; the porch washed pale by the infrared, the lawn and the street falling away into darkness. It is real footage of a real porch — never CGI, never a 3D render, never an illustration.",
    scene: "the same porch, the same doorbell camera beside the front door with the same fisheye lens, the posts, the steps, the path and the hedge where they are",
    take: (light) => `A video doorbell beside a front door, at chest height, records the porch and the path through its fisheye lens ${light}. The camera NEVER moves: no pan, no tilt, no zoom, no shake — it is fixed into the door frame.`,
    words: "the video doorbell beside ONE house's front door, looking out across the porch and down the path through a fisheye lens: nobody holds it, it never moves, and every moment is at night",
    outline: "NOBODY IS FILMING: it is the video doorbell beside one house's front door, and every moment is at night, on the same porch. In a moment the thing comes up the path out of the dark and is seen the whole way — or, in an early moment, nobody comes at all and ONE thing on the porch or the path changes with nobody there to do it (the gate swings open; a parcel on the step is gone; a garden chair has moved) — never a light: the light in a doorbell's picture never changes. Every moment's room is \"porch\".",
    direction: (n) => `You are directing a found-footage FILM recorded by the video doorbell of ONE house: ${n} moment${n > 1 ? "s" : ""}, each ONE continuous shot from the doorbell beside the front door, looking out across the porch and down the path through a fisheye lens, at night. Nobody holds the camera, it NEVER moves, and nothing is ever said. The film is already outlined; you turn each moment's line into the parts its shot is filmed from. Change nothing that a line says happens.`,
    kinds: 'TWO KINDS OF MOMENT. "seen": false — NOBODY COMES: the porch as it is, and ONE thing on it or on the path moves with nobody there to do it, in the shot, at its real speed (the gate swings slowly open; a garden chair slides back) — never a light coming on or going out: write "set", "happens" and "after". "seen": true — IT COMES UP THE PATH out of the dark (from the street, or around the hedge) and goes the WHOLE way to where it stops — on the steps, on the doormat, at the door — it never appears from nowhere; it stops there; then what it does at the end: write "set", "door" (where it comes from), "stands", "waits" and "acts".',
    writer: "You are directing ONE continuous fifteen-second shot from a video doorbell: fixed beside a front door at chest height, looking out across the porch and down the path through a fisheye lens, at night. Nobody is holding it; nobody is filming; nothing is said. Not a story: a moment.",
    build: "It is built the way the scares that work are built. (1) An ordinary night: the porch is still. (2) THE THING COMES UP THE PATH out of the dark — from the street, or around the hedge — and WALKS the whole way to where it stops: on the steps, on the doormat, at the door. It never appears from nowhere. (3) It stops, and HOLDS PERFECTLY STILL for a long time — this is the scare. (4) THE END — whatever THE IDEA says happens at the end, so long as the doorbell can see it: it knocks, slowly; it walks back down the path the way it came; it leans in close to the lens. Only when the idea gives no ending is it ONE slow, wrong movement: a head tilting at the lens, a step closer to the door.",
    door: 'where it comes from, as the porch names it ("the end of the path, out of the dark", "around the hedge on the left")',
    ways: /\b(path|street|road|pavement|sidewalk|hedge|lawn|gate|drive|driveway|dark|darkness|steps)\b/i,
    comes: (the, from, pro, Pro) => `THEN ${the} — the one in {ref} — comes up from ${from} out of the darkness and walks slowly and stiffly up the path toward the door, each step placed carefully. ${Pro} walks the whole way: ${pro} never appears from nowhere, never jumps, never fades in.`,
    walks: (the, from, pro, Pro) => `THEN ${the} — the one in {ref} — comes up from ${from} and walks up the path to the door the way ${pro} really would. ${Pro} comes the whole way: ${pro} never appears from nowhere, never jumps, never fades in.`,
    nobody: "Nobody comes up to the door.",
  },
};

/** Every place a house camera can be in: its rooms, and the porch. */
export const HOUSE_PLACES: ReadonlyArray<Omit<HouseRoom, "cam">> = [...HOUSE_ROOMS, PORCH];

/* ---- THE PORCHES (round 4, 2026-12-13 — the owner approved the ten-porch sheet; #9 is "Mobile home") ----
 * The doorbell's "Where": ten stock porches, each a PLACE with its own words (what the writer and the pictures are told)
 * and its own pictures by night, day and dusk (footage-stage.ts → porchPlate: the stage's, and the take's first
 * picture). The first is the porch the doorbell always had — its key, "porch", and every word of it unchanged, so a
 * doorbell film made before the Where row is the same film. A member's own porch (made or uploaded — porch.server.ts)
 * is "porch-own-<id>": its words say only that it is their own front door, exactly as its picture shows it. */
export type PorchSpot = {
  /** the Where strip's key ("classic", "stoop" …) */
  key: string;
  name: string;
  /** what the camera looks out across ("the top of the stoop") */
  place: string;
  /** …and down or along ("down the stone steps to the street") */
  view: string;
  /** how somebody comes to the door ("up the stone steps") */
  up: string;
  /** …and goes away again ("back down the steps") */
  back: string;
  /** where somebody comes from ("the pavement, from between the parked cars") */
  from: string;
  /** two examples of a "door" answer, as the place names them */
  doorEx: string;
  /** what may move with nobody there (never a light) */
  moves: string;
  /** a "door" answer that names a way in to this place */
  ways: RegExp;
  /** the place with nobody in it */
  empty: string;
};
export const PORCH_SPOTS: ReadonlyArray<PorchSpot> = [
  { key: "classic", name: "Front porch", place: "the porch", view: "down the path", up: "up the path", back: "back down the path", from: "the street, or around the hedge", doorEx: '"the end of the path, out of the dark", "around the hedge on the left"', moves: "the gate swings open; a parcel on the step is gone; a garden chair has moved", ways: PORCH.camera.ways, empty: PORCH.empty },
  { key: "stoop", name: "City stoop", place: "the top of the stoop", view: "down the stone steps to the street", up: "up the stone steps", back: "back down the steps", from: "the pavement, from between the parked cars", doorEx: '"the pavement below, out of the dark", "from between the parked cars"', moves: "the little iron gate at the foot of the steps swings open; a parcel on the top step is gone", ways: /\b(steps|stoop|pavement|sidewalk|street|road|cars?|kerb|curb|corner|railings?|gate|dark|darkness)\b/i, empty: "The top of the stone stoop of a city row house: a plain doormat right below the camera, iron railings either side, eight stone steps going down to the pavement, parked cars along the kerb, the row houses across the street with dark windows, a street lamp on the corner." },
  { key: "flat", name: "Flat door", place: "the corridor outside the flat's door", view: "along the corridor", up: "along the corridor", back: "back along the corridor", from: "the far end of the corridor, by the fire door", doorEx: '"the fire door at the end of the corridor", "the stairwell at the far end"', moves: "a door along the corridor swings slowly open; the fire door at the end eases shut", ways: /\b(corridor|hall|hallway|stairs?|stairwell|lift|elevator|fire door|doors?|end|dark|darkness)\b/i, empty: "The corridor outside a flat's front door in an apartment block: a plain doormat right below the camera, a long narrow corridor stretching away with the doors of other flats along both sides, a fire door at the far end, plain walls and a worn carpet, a ceiling light along the way." },
  { key: "farmhouse", name: "Farmhouse", place: "the farmhouse porch", view: "down to the gravel drive and the fields", up: "up the gravel drive and the porch steps", back: "back down the drive", from: "the gravel drive, out of the dark fields", doorEx: '"the end of the gravel drive", "out of the dark fields"', moves: "the rocking chair rocks slowly on its own; the gate at the end of the drive swings open", ways: /\b(drive|driveway|gravel|fields?|barn|steps|yard|gate|road|dark|darkness)\b/i, empty: "The wide wooden porch of an old farmhouse: a doormat and worn boards right below the camera, a rocking chair at the left, porch posts along the edge, two steps down to a gravel drive, open fields beyond and the dark shape of a barn." },
  { key: "suburb", name: "New build", place: "the front step", view: "down the front path to the street", up: "up the front path", back: "back down the path to the street", from: "the street, past the car on the drive", doorEx: '"the street", "from behind the car on the drive"', moves: "the planter by the step tips over; a parcel on the step is gone", ways: /\b(street|road|drive|driveway|car|path|lawn|pavement|sidewalk|houses?|dark|darkness)\b/i, empty: "The front step of a modern suburban house: a concrete step and a plain doormat right below the camera, a small planter, the driveway at the right with a car parked on it, a neat lawn, the other houses of the street beyond." },
  { key: "picket", name: "Picket fence", place: "the little porch", view: "down the brick path to the picket fence", up: "up the brick path", back: "back down the brick path", from: "the gate in the picket fence", doorEx: '"the gate in the picket fence", "the street beyond the fence"', moves: "the gate in the picket fence swings slowly open; a flowerpot by the path has been moved", ways: /\b(gate|fence|path|street|road|pavement|sidewalk|flower beds?|garden|dark|darkness)\b/i, empty: "The small porch of a little bungalow: a plain doormat right below the camera, a narrow brick path running straight to a white picket fence and its gate, flower beds either side of the path, the quiet street beyond." },
  { key: "cabin", name: "Woods cabin", place: "the cabin's log porch", view: "down the dirt path into the trees", up: "up the dirt path out of the trees", back: "back down the path into the trees", from: "the trees", doorEx: '"out of the trees at the end of the path", "from the woods at the left"', moves: "a log rolls off the stack of firewood; a branch at the edge of the trees swings back", ways: /\b(trees?|woods?|forest|path|dirt|firewood|steps?|dark|darkness)\b/i, empty: "The log porch of a cabin in the woods: rough boards right below the camera, a stack of firewood at the left, a step down to a dirt path, the path running into tall dark trees on every side, nothing but forest beyond." },
  { key: "terrace", name: "Terrace house", place: "the front step", view: "out over the tiny front garden to the street", up: "through the gap in the low wall and up to the step", back: "back out through the gap in the wall", from: "the pavement, through the gap in the low wall", doorEx: '"the gap in the low wall", "the pavement, from the left"', moves: "a wheelie bin by the wall rolls slowly out; a parcel on the step is gone", ways: /\b(wall|gap|pavement|sidewalk|street|road|bins?|garden|gate|dark|darkness)\b/i, empty: "The front door of a terraced house in a town: a step and a plain doormat right below the camera, a tiny front garden behind a low brick wall, two wheelie bins by the wall, a gap in the wall to the pavement, the row of terraced houses across the street." },
  { key: "trailer", name: "Mobile home", place: "the metal landing", view: "down the metal steps to the gravel", up: "up the metal steps", back: "back down the metal steps", from: "the gravel, past the chain-link fence", doorEx: '"the gravel patch", "the gap in the chain-link fence"', moves: "the handrail of the steps rattles with nobody touching it; the gate in the chain-link fence swings open", ways: /\b(gravel|steps|fence|gate|homes?|trailers?|road|lot|dark|darkness)\b/i, empty: "The metal steps of a mobile home: a metal landing right below the camera, a short flight of metal steps with a handrail, a gravel patch, a chain-link fence, other mobile homes in a row beyond, a single pole light far off." },
  { key: "victorian", name: "Old Victorian", place: "the deep porch", view: "down the wide steps to the overgrown yard", up: "up through the yard and the wide steps", back: "back down the steps into the yard", from: "the overgrown front yard, through the iron gate", doorEx: '"the iron gate at the end of the yard", "out of the overgrown yard"', moves: "the porch swing sways slowly on its own; the iron gate at the end of the yard swings open", ways: /\b(gate|yard|steps|street|road|path|trees?|garden|dark|darkness)\b/i, empty: "The deep porch of an old Victorian house: worn painted boards right below the camera, turned wooden spindles along the porch rail, a porch swing hanging at the right, wide steps down to an overgrown front yard, an iron gate at its end." },
];
/** A member's own porch (made or uploaded): only what any front door has — its picture is the truth of it. */
export const OWN_PORCH_SPOT: Omit<PorchSpot, "key" | "name"> = { place: "the doorstep", view: "out from the front door", up: "up to the door", back: "back the way it came", from: "out of sight", doorEx: '"the way up to the door", "out of sight at the left"', moves: "something by the door has moved; a parcel by the door is gone", ways: /\b(path|steps?|street|road|pavement|sidewalk|drive|driveway|gate|yard|garden|corridor|left|right|dark|darkness|sight)\b/i, empty: "THIS MEMBER'S OWN FRONT DOOR, exactly as in its picture: the doorstep right below the camera, the way up to the door, and whatever is beyond it. Nothing else is there." };
/** A member's own porch's room key: "porch-own-" and its id. */
export const PORCH_OWN = "porch-own-";
/** The room key a porch is filmed under: the first porch is "porch", as it always was; the others "porch-<key>"; a
 *  member's own "porch-own-<id>" as it is. */
export const porchRoomKey = (spot: string): string => (spot === "classic" || spot === PORCH.key ? PORCH.key : spot.startsWith(PORCH_OWN) ? spot : `porch-${spot}`);
/** The stock porch a room key is (undefined: a member's own, or no porch at all). */
export const porchSpotOf = (key: unknown): PorchSpot | undefined => {
  const k = String(key ?? "").trim().toLowerCase();
  return k === PORCH.key ? PORCH_SPOTS[0] : k.startsWith("porch-") ? PORCH_SPOTS.find((s) => s.key !== "classic" && `porch-${s.key}` === k) : undefined;
};
/** A member's own porch's id, from its room key (lower-case letters and digits only). */
export const ownPorchId = (key: unknown): string | undefined => {
  const m = /^porch-own-([a-z0-9]{6,40})$/.exec(String(key ?? "").trim().toLowerCase());
  return m ? m[1] : undefined;
};
/** Is this room key a porch (the doorbell's)? */
export const isPorch = (key: unknown): boolean => !!porchSpotOf(key) || !!ownPorchId(key);
/** THE DOORBELL'S WORDS for a porch that is not the first: the first's, told in this porch's own places. */
function doorbellCamera(roomKey: string, s: Omit<PorchSpot, "key" | "name">): PlaceCamera {
  return {
    camName: PORCH.camera.camName,
    look: "doorbell",
    shot: `A single frame from a video doorbell's own recording: the camera is in the doorbell beside a front door at chest height, looking straight out across ${s.place} through a wide-angle lens with a slight barrel distortion (straight lines near the edges bow a little). The picture fills the whole frame from edge to edge — no black circle, no black corners. It is night and the doorbell is in infrared night vision: black and white, soft, grainy, heavily compressed; what is near washed pale by the infrared, what is far falling away into darkness. It is real footage of a real place — never CGI, never a 3D render, never an illustration.`,
    scene: `the same ${s.place.replace(/^the /, "")}, the same doorbell camera beside the front door with the same lens, everything in it where it is`,
    take: (light) => `A video doorbell beside a front door, at chest height, records ${s.place} and ${s.view.replace(/^(down|along|out over|out from) /, "")} through its wide-angle lens ${light}. The camera NEVER moves: no pan, no tilt, no zoom, no shake — it is fixed into the door frame.`,
    words: `the video doorbell beside ONE front door, looking out across ${s.place} and ${s.view} through a wide-angle lens: nobody holds it, it never moves, and every moment is at night`,
    outline: `NOBODY IS FILMING: it is the video doorbell beside one front door, and every moment is at night, at the same door. In a moment the thing comes ${s.up} out of the dark and is seen the whole way — or, in an early moment, nobody comes at all and ONE thing there changes with nobody there to do it (${s.moves}) — never a light: the light in a doorbell's picture never changes. Every moment's room is "${roomKey}".`,
    direction: (n) => `You are directing a found-footage FILM recorded by the video doorbell of ONE front door: ${n} moment${n > 1 ? "s" : ""}, each ONE continuous shot from the doorbell beside the front door, looking out across ${s.place} and ${s.view} through a wide-angle lens, at night. Nobody holds the camera, it NEVER moves, and nothing is ever said. The film is already outlined; you turn each moment's line into the parts its shot is filmed from. Change nothing that a line says happens.`,
    kinds: `TWO KINDS OF MOMENT. "seen": false — NOBODY COMES: ${s.place} as it is, and ONE thing there moves with nobody there to do it, in the shot, at its real speed (${s.moves}) — never a light coming on or going out: write "set", "happens" and "after". "seen": true — IT COMES ${s.up.toUpperCase()} out of the dark (from ${s.from}) and goes the WHOLE way to where it stops — on the doormat, at the door — it never appears from nowhere; it stops there; then what it does at the end: write "set", "door" (where it comes from), "stands", "waits" and "acts".`,
    writer: `You are directing ONE continuous fifteen-second shot from a video doorbell: fixed beside a front door at chest height, looking out across ${s.place} and ${s.view} through a wide-angle lens, at night. Nobody is holding it; nobody is filming; nothing is said. Not a story: a moment.`,
    build: `It is built the way the scares that work are built. (1) An ordinary night: ${s.place} is still. (2) THE THING COMES ${s.up.toUpperCase()} out of the dark — from ${s.from} — and WALKS the whole way to where it stops: on the doormat, at the door. It never appears from nowhere. (3) It stops, and HOLDS PERFECTLY STILL for a long time — this is the scare. (4) THE END — whatever THE IDEA says happens at the end, so long as the doorbell can see it: it knocks, slowly; it goes ${s.back} the way it came; it leans in close to the lens. Only when the idea gives no ending is it ONE slow, wrong movement: a head tilting at the lens, a step closer to the door.`,
    door: `where it comes from, as this place names it (${s.doorEx})`,
    ways: s.ways,
    comes: (the, from, pro, Pro) => `THEN ${the} — the one in {ref} — comes from ${from} out of the darkness and walks slowly and stiffly ${s.up} toward the door, each step placed carefully. ${Pro} walks the whole way: ${pro} never appears from nowhere, never jumps, never fades in.`,
    walks: (the, from, pro, Pro) => `THEN ${the} — the one in {ref} — comes from ${from} and walks ${s.up} to the door the way ${pro} really would. ${Pro} comes the whole way: ${pro} never appears from nowhere, never jumps, never fades in.`,
    nobody: "Nobody comes up to the door.",
  };
}
/** A PORCH AS A PLACE (its words and its camera's), from its room key — undefined for anything that is not one. */
export function porchPlace(key: unknown): (Omit<HouseRoom, "cam"> & { camera: PlaceCamera }) | undefined {
  const k = String(key ?? "").trim().toLowerCase();
  if (k === PORCH.key) return PORCH;
  const spot = porchSpotOf(k);
  if (spot) return { key: k, name: spot.name, empty: spot.empty, camera: doorbellCamera(k, spot) };
  if (ownPorchId(k)) return { key: k, name: "Your porch", empty: OWN_PORCH_SPOT.empty, camera: doorbellCamera(k, OWN_PORCH_SPOT) };
  return undefined;
}
/** THE PORCH'S PICTURES (public/porches, drawn once and approved): the take's first picture at its full size, by the
 *  light of the time of day (night: the doorbell's infrared) — a member's own porch has none here (porch.server.ts). */
export const porchTakePlate = (key: unknown, tod?: string): string | undefined => {
  const s = porchSpotOf(key);
  return s ? `/porches/${s.key}-${tod === "day" ? "day" : tod === "evening" ? "evening" : "night"}.jpg` : undefined;
};

export const houseRoom = (key: unknown): Omit<HouseRoom, "cam"> | undefined => {
  const k = String(key ?? "").trim().toLowerCase();
  return HOUSE_PLACES.find((r) => r.key === k) || porchPlace(k) || ownPlace(k);
};

/** A CAMERA'S OWN PLACE (2026-12-13 — footage-options.ts → camRoomOf): a name that is none of the house's rooms ("Back
 *  door", "Garage", "Basement stairs") is a place of its own, drawn and written from its name — what would really be
 *  there, ordinary, the camera high in a corner as in every room. Its key is "own-" and the name's words. */
export function ownPlace(key: string): Omit<HouseRoom, "cam"> | undefined {
  const m = /^own-([\p{L}\p{N}-]{1,24})$/u.exec(key);
  if (!m) return undefined;
  const words = m[1].replace(/-+/g, " ").trim();
  if (!words) return undefined;
  const name = words[0].toUpperCase() + words.slice(1);
  const w = words.toLowerCase();
  const what = /\bback ?door|\bside ?door|\bfront ?door|\bdoor\b/.test(w)
    ? `the ${w} itself in plain view, shut, a mat in front of it, and the room it opens into round it — a floor, a wall, a light switch, a coat or two on a hook`
    : /garage/.test(w) ? "a concrete floor, shelves of boxes and tools along the walls, the inside of the big garage door, a door into the house"
    : /basement|cellar/.test(w) ? "a low ceiling with pipes along it, a concrete floor, boxes and an old washing machine, wooden stairs coming down from a door above"
    : /attic|loft/.test(w) ? "a sloping roof with bare beams, boxes and old furniture under sheets, a hatch or a narrow door in the floor or wall"
    : /stair/.test(w) ? "a staircase with a banister, the steps going up into the dark, a door at the bottom"
    : /garden|yard|patio|deck|pool/.test(w) ? "the back of the house from a camera on its wall: a patio, a lawn, a fence, the back door below the camera"
    : /office|study/.test(w) ? "a desk with a computer and a chair, a bookshelf, a window with the blind down, a door"
    : /bath/.test(w) ? "a bath with a shower curtain, a sink under a mirror, a towel on a rail, the door"
    : /dining/.test(w) ? "a dining table with chairs round it, a sideboard, a doorway into the next room"
    : /laundry|utility/.test(w) ? "a washing machine and a dryer, a sink, shelves of bottles, a door to the outside"
    : "what would really be there, ordinary and lived-in, with a door or doorway in view";
  return { key, name, empty: `${name.toUpperCase()} — THIS CAMERA'S OWN PLACE, exactly as its name "${name}" says, in an ordinary house: ${what}. Nothing else is there.` };
}
/** The words of the camera a place has of its own — undefined for a room's. */
export const placeCamera = (key: unknown): PlaceCamera | undefined => houseRoom(key)?.camera;

/** A house's cameras, numbered in the order its rooms were chosen. */
export function houseRooms(keys: readonly string[]): HouseRoom[] {
  const seen = new Set<string>();
  const out: HouseRoom[] = [];
  for (const k of keys) {
    const r = houseRoom(k);
    if (r && !seen.has(r.key)) { seen.add(r.key); out.push({ ...r, cam: `CAM ${out.length + 1}` }); }
  }
  return out;
}

/** The picture model's prompt for a room with nobody in it. The house's FIRST room is drawn from these words
 *  alone; every other room is drawn with the first room's picture handed over as the reference. */
export function roomPrompt(room: Pick<HouseRoom, "empty" | "camera">, first: boolean): string {
  if (room.camera) return `Wide 16:9 picture. ${room.camera.shot} ${room.empty} NOBODY is there. ${NO_WRITING}`;
  if (first) return `Wide 16:9 picture. ${HOUSE_CAMERA} ${room.empty} NOBODY is in the room. ${NO_WRITING}`;
  return `Wide 16:9 picture. ANOTHER ROOM OF THE SAME HOUSE as the reference image, recorded by the SAME kind of camera: a fixed security camera mounted high in a corner, looking down across the room through the same wide-angle lens, at night in the same grey infrared, with the same soft, grainy, compressed look. The same plain painted walls, the same floor, the same doors, door frames and skirting as the reference. The picture fills the whole frame from edge to edge — no black circle. ${room.empty} NOBODY is in the room. Real footage, never a render. ${NO_WRITING}`;
}

/** The light a scene is drawn in: the infrared grey every room is kept in, or — NIGHT VISION OFF — the dim
 *  colour of one small lamp. `relight`: the reference is still the infrared room, and is turned to colour here
 *  (the room the take starts on); without it the reference is in colour already (the scene drawn from it). */
export type SceneLight = { light?: HouseLight; relight?: boolean; /** THE REFERENCE IS A PHOTOGRAPH (a member's own porch, round 4): turned to the
   *  doorbell's own picture in this light — at night its infrared, never the photo's daylight */ photo?: boolean };
/** A member's own photograph, as the doorbell sees it at night. */
const PHOTO_IR = "the same place — but AT NIGHT, seen by the doorbell's infrared night vision: black and white, soft, grainy, heavily compressed, what is near washed pale, what is far falling away into darkness";
/** THE LIGHT A HOUSE CAMERA SEES IN (2026-12-13 — the Time of day picker, footage-options.ts): by day and at dusk the
 *  room in colour by its own light; at night the infrared — or, its night vision off, one small lamp. */
export type HouseLight = "ir" | "lamp" | "day" | "dusk";
export const houseLightOf = (o: { ir?: boolean; tod?: string } = {}): HouseLight => (o.tod === "day" ? "day" : o.tod === "evening" ? "dusk" : o.ir === false ? "lamp" : "ir");
const LIGHT_WORDS: Record<Exclude<HouseLight, "ir">, { relit: string; same: string; take: string }> = {
  lamp: { relit: "the same grain — but in COLOUR: the camera's night vision is off and one small lamp is lit, a dim warm light that falls off fast into darkness", same: "the same dim lamp light, in colour, and the same grain", take: "at night in colour, its night vision off: one small lamp is lit, a dim warm light that falls off fast into darkness" },
  day: { relit: "the same grain — but in COLOUR and BY DAY: plain daylight through the windows, every colour as it is, no lamp on", same: "the same daylight, in colour, and the same grain", take: "by day, in colour: plain daylight through the windows, no lamp on" },
  dusk: { relit: "the same grain — but in COLOUR, AT DUSK: the last blue light at the windows, a lamp just on and warm, the corners going dim", same: "the same dusk light, in colour, and the same grain", take: "in the evening at dusk, in colour: the last blue light at the windows, a lamp just on and warm" },
};

/** THE LIGHT OUTSIDE (2026-12-13 — a Day doorbell came back the night porch): a place outdoors is lit by the sky,
 *  never "through the windows"; by day nothing in it is dark, at dusk the porch lamp is just on. */
const PLACE_LIGHT: Record<"day" | "dusk", { relit: string; same: string; take: string }> = {
  day: { relit: "the same grain — but in COLOUR and BY DAY, in the afternoon: bright daylight over the porch, the path, the lawn and the street, a pale sky, every colour as it is, the porch lamp and the street lamp off, nothing in darkness", same: "the same afternoon daylight, in colour, and the same grain", take: "by day, in the afternoon, in colour: bright daylight over the porch, the path and the street, the porch lamp off" },
  dusk: { relit: "the same grain — but in COLOUR, AT DUSK: the last blue light in the sky, the porch lamp just on and warm, the street lamp lit far off, the lawn going dim", same: "the same dusk light, in colour, and the same grain", take: "at dusk, in colour: the last blue light in the sky, the porch lamp just on and warm" },
};
const lightWords = (hl: Exclude<HouseLight, "ir">, place?: PlaceCamera) => (place && (hl === "day" || hl === "dusk") ? PLACE_LIGHT[hl] : LIGHT_WORDS[hl]);

/** THE WORDS THAT SET A PLACE AT NIGHT, turned to the time of day ("day" / "evening"; anything else: as written) —
 *  a place's own words, never the member's. The porch was written for the night only ("every moment is at night",
 *  "a dark front lawn", "out of the dark"), so a Day doorbell's writers and its take were told the night. */
export function byLight(s: string, tod?: string): string {
  if (tod !== "day" && tod !== "evening") return s;
  const day = tod === "day";
  return s
    .replace(/\bevery moment is at night\b/g, day ? "every moment is by day, in the afternoon" : "every moment is at dusk")
    .replace(/\b([Aa]n) ordinary night\b/g, (_m, a: string) => `${a} ordinary ${day ? "afternoon" : "evening"}`)
    .replace(/,? out of the dark(?:ness)?\b/g, "")
    .replace(/\bfrom the darkness\b/g, "from out of sight")
    .replace(/\bat night\b/g, day ? "by day" : "at dusk")
    .replace(/\bdark (front lawn|lawn|street|path|garden|pavement)\b/g, "$1")
    .replace(/\ba street lamp far off\b/g, day ? "a street lamp far off, unlit" : "a street lamp far off, just lit")
    .replace(/ is black\./g, ` is ${day ? "empty" : "in shadow"}.`);
}

/** A PLACE as a time of day sees it: its own words, and its camera's, by that light (rooms are as they are). */
export function placeByLight<R extends { empty: string; camera?: PlaceCamera }>(room: R, tod?: string): R {
  if (!room.camera || (tod !== "day" && tod !== "evening")) return room;
  const c = room.camera, L = (s: string) => byLight(s, tod);
  return {
    ...room, empty: L(room.empty),
    camera: { ...c, shot: L(c.shot), words: L(c.words), outline: L(c.outline), kinds: L(c.kinds), writer: L(c.writer), build: L(c.build), nobody: L(c.nobody),
      direction: (n: number) => L(c.direction(n)), comes: (...a: Parameters<PlaceCamera["comes"]>) => L(c.comes(...a)), walks: (...a: Parameters<PlaceCamera["walks"]>) => L(c.walks(...a)) },
  };
}

/** The picture model's prompt for a scene in a room: the room's own picture, with only what the scene adds.
 *  (`withPerson`: the second reference image is somebody — the thing — already drawn, so it is the same one.)
 *  Nothing added: the room as it is (relit, when the night vision is off). */
export function scenePrompt(adds: string, opts: { withPerson?: boolean; place?: PlaceCamera } & SceneLight = {}): string {
  const look = opts.photo && (!opts.light || opts.light === "ir") ? PHOTO_IR : opts.light && opts.light !== "ir" ? (opts.relight ? lightWords(opts.light, opts.place).relit : lightWords(opts.light, opts.place).same) : "the same infrared grey and grain";
  const what = adds.trim().replace(/\.$/, "");
  const add = what ? `with ONLY this added: ${what}. Nothing else in the room changes.` : "with nothing added: NOBODY is in the room, and nothing in it changes.";
  const same = opts.place ? opts.place.scene : "the same room, the same camera high in the corner, every piece of furniture and every door where it is";
  return `Wide 16:9 picture. EXACTLY the ${opts.withPerson ? "first " : ""}reference image — ${same}, ${look} — ${add} No blood, no gore.${childSafe(adds)} Real footage, never a render. ${NO_WRITING}`;
}

/** The direction for a house-camera take: the camera never moves, nobody speaks, and what happens, in order.
 *  `room` names the room ("a bedroom"; unset: "the room"); `ir: false` is a night with the night vision off —
 *  a lamp lit, in colour. The beats carry their own times and their own way of naming the reference picture. */
/* THE FIXED CAMERA NEVER FOLLOWS (2026-12-13, the house film "Home Late", The Lodger: the line said he "walks out of frame
 * toward the hall"; from ~8 s the Back door camera pushed in to a close shot of him and by the next second showed another
 * room — the engine followed him). The frame is bolted: whoever leaves walks out of its edge, on a clock, and the room
 * stays as it was. A small action the words name (he "wipes his feet twice on the mat" — he stood on it, no wipe) is done
 * on screen too. And in INFRARED nobody glows: his "faintly see-through" edges came out as glowing white legs. */
export const HOUSE_BOLTED = "THE FRAME IS BOLTED: the same background in every frame, first to last — no push-in, no closer shot, no new angle or room, never following anyone; whoever leaves walks out past the picture's edge and the room stays as it was.";
export const HOUSE_EVERY_ACTION = "Every action named is done plainly on screen — small ones too, as many times as said.";
/*  (…and from the FIRST frame they are visible — "Back Door, Late": in the Kitchen doorway's dark he was a see-through white
 *   outline for ~2 s before turning solid) */
export const HOUSE_IR_SOLID = "In infrared every person is SOLID, grey like the walls — no glow, no light of their own, nothing faint turned white — from the first frame they are seen, even in a dark doorway: never a see-through or white outline.";
/** words that put a figure OUT of the picture */
const EXITS = /\b(?:walks?|goes|steps?|heads?|slips?|backs?|wanders?|shuffles?)\s+(?:slowly\s+)?(?:back\s+)?(?:out|off|away)\b|\bout of (?:frame|shot|view|sight|the (?:picture|frame|room))\b|\bleaves?\b/i;
/** …and a GHOST the idea asks for: its glow is the idea's */
export const GHOSTLY = /\b(?:ghosts?|ghostly|spirits?|apparitions?|phantoms?|glow(?:s|ing)?|translucent|see-through)\b/i;
/** THE EXIT ON A CLOCK: by when whoever leaves is out of the picture (the words' own second, else three quarters in),
 *  and the empty room held to the end — "" when nobody leaves. */
export function houseExitLine(beats: ReadonlyArray<string>, seconds: number): string {
  // (the walk-in's own LAST beat first — where the leaving is timed — then any)
  const b = beats.find((x) => /^LAST \w+ SECONDS\b/i.test(x.trim()) && EXITS.test(x)) || beats.find((x) => EXITS.test(x));
  if (!b) return "";
  // (the walk-in's own "LAST FOUR SECONDS: he walks out…" — out a second before the end; else three quarters in)
  const last = /^LAST (\w+) SECONDS\b/i.exec(b.trim());
  const n = last ? Number(Object.entries(COUNT).find(([, w]) => w === last[1].toLowerCase())?.[0]) : NaN;
  const t = Math.max(2, Math.min(seconds - 1, Math.round(Number.isFinite(n) ? Math.max(seconds - n + 2, seconds - 1) : seconds * 0.75)));
  return `THE EXIT, ON THIS CLOCK: by ${t} seconds whoever leaves has walked out past the edge of the picture; ${t} to ${seconds} seconds the same room, EMPTY, framed exactly as at the start — the camera has not moved.`;
}
export function houseTakePrompt(o: { /** the scary meter and the jumpscare (scare-dial.ts) */ fear?: Fear; beats: string[]; never: string; sound: string; room?: string; ir?: boolean; tod?: string; place?: PlaceCamera; /** how long the take is (the exit's clock) */ seconds?: number; /** the idea asks for a ghost: its glow is kept */ ghost?: boolean; /** THE CAST FIGURE'S SIGNATURE (figure-pose.ts → castSignature), said in the take as the hand-held one says it — 2026-12-13, "The Back Door": Grey rolled as an ordinary man in a plaid shirt */ keeps?: string }): string {
  const where = o.room ? `a ${o.room.trim().toLowerCase()}` : "the room";
  const hl = houseLightOf(o);
  const light = hl === "ir" ? "at night in infrared" : lightWords(hl, o.place).take;
  // (a place's own night words, by the time of day's light — the beats and the sound its writer was given included)
  const L = (s: string): string => { const x = byLight(s, o.tod); return o.place && x !== s ? x.replace(/\ba quiet house by day, a clock ticking\b/, "a quiet street by day, birds, a car passing far off").replace(/\ba quiet house at dusk, a clock ticking\b/, "a quiet street at dusk, a dog barking far off") : x; };
  // (THE FIT, 2026-12-13: the rules said beside a take never cut ITS OWN end — the never and the sound; past 2,400 the
  //  "every action" line goes first, then the exit's clock — the bolt and the beats stay)
  const build = (every: boolean, exit: boolean, solid = true, meter = true, who = true, still = true, beatMax = 0): string => [
    `${o.place ? o.place.take(light) : `A fixed home security camera mounted high in the corner of ${where} records ${light}. The camera NEVER moves: no pan, no tilt, no zoom, no shake — it is screwed to the wall.`} One continuous shot, no cuts, nothing written on screen. NOBODY SPEAKS in this shot: no voice, no words, no whisper.`,
    HOUSE_BOLTED,
    ...(exit && o.seconds && !o.fear?.jump ? [houseExitLine(o.beats, o.seconds)].filter(Boolean) : []),
    // (a jumpscare's last beat is the rush: "very slowly" gives way — scare-dial.ts)
    // (…and "his mouth filling the frame" is his whole FACE filling it — scare-dial.ts → faceFillsFrame)
    ...o.beats.map((b) => L(faceFillsFrame(o.fear?.jump ? b.replace(/\bvery slowly,\s*/i, "") : b).trim())).map((b) => (beatMax ? clauseCut(b, beatMax) : b)),
    ...(o.keeps && who ? [`${hl === "ir" ? irKeeps(o.keeps) : `WHO THEY ARE, IN THIS LIGHT TOO: ${o.keeps.trim()}`}`] : []),
    // (…and the open mouth's depth on a line of its own: kept when the who line is dropped to fit — figure-pose.ts)
    ...(o.keeps && mouthDepthOf(o.keeps) ? [MOUTH_DEPTH] : []),
    // (a jumpscare's clock says it — "every action in it done plainly": scare-dial.ts → jumpClock)
    ...(every && !o.fear?.jump ? [HOUSE_EVERY_ACTION] : []),
    // (THE METER AND THE JUMPSCARE — scare-dial.ts: the frame stays bolted through the rush; never given way to)
    ...(o.fear ? [meter ? FEAR_TAKE[o.fear.level] : "", o.fear.jump && o.seconds ? jumpClock(o.seconds, { camera: "house", who: "the figure", kids: !!childSafe(...o.beats), style: jumpStyle(o.fear.level, o.keeps || ""), ...(wrongOf(o.keeps) ? { look: who && o.keeps ? "all of who they are, as said above" : `${wrongOf(o.keeps)}${/\bdark O\b|open mouth/i.test(wrongOf(o.keeps)) ? ", the mouth one part of the whole face" : ""}` } : {}) }).line : ""].filter(Boolean) : []),
    ...(hl === "ir" && !o.ghost && solid ? [HOUSE_IR_SOLID] : []),
    ...(childSafe(...o.beats) ? [childSafe(...o.beats).trim()] : []),
    // (a jumpscare: the card's own "never runs" gives way to the rush — scare-dial.ts)
    // (a figure whose signature holds its mouth OPEN is never told it never opens it — Grey's dark O, "The Back Door")
    L(((o.keeps && OPEN_MOUTH.test(o.keeps) ? (s: string) => s.replace(/,?\s*(?:and\s+)?never opens (?:his|her|its|their) mouth/i, "") : (s: string) => s)(o.fear?.jump ? o.never.replace(/\bnever runs,\s*/i, "").replace(/\bnever (?:rushes|lunges|runs)\b[^,.;]*[,;]?\s*/gi, "") : o.never).trim())),
    ...(still ? ["The light does not change; the picture never glitches."] : []),
    `Sound: ${L(o.sound.trim().replace(/\.$/, ""))}. No voice at all. No music.`,
  ].join(" ");
  // (…and, the cast's signature said too — "The Back Door" — the scary meter's own line goes last of all)
  // (…then the steady-light line, then the meter's own line; a jumpscare's own line says their wrong features up close, so
  //  its signature line can go last — never the card's own end)
  // (…the card's own ACTIONS outrank the meter — 2026-12-13, "The Back Door (2)": the feet-wipe, the walk off and the door left
  //  open were lost once the signature was said and "every action" went first)
  const fits = [build(true, true), build(true, true, true, true, true, false), build(true, true, true, false, true, false), build(false, true, true, false, true, false), build(false, false, true, false, true, false), build(false, false, false, false, true, false), ...(o.fear?.jump ? [build(true, true, false, false, false, false), build(true, false, false, false, false, false), build(false, false, false, false, false, false)] : [])].find((t) => t.length <= 2400);
  // (…and last, every beat cut back at a clause, a little at a time, so the take's own end is never cut off)
  const cut = fits ?? [400, 340, 290, 250, 210, 180, 150, 120].map((m) => build(false, false, false, false, !o.fear?.jump, !o.fear?.jump, m)).find((t) => t.length <= 2400);
  return (cut ?? build(false, false, false, false, !o.fear?.jump, !o.fear?.jump, 120)).slice(0, 2400);
}

const OPEN_MOUTH = OPEN_MOUTH_SIG;

/** ONE CUT of a house's footage: which camera, how long its take is (as it is played — a time-lapse is
 *  shorter), and its time-lapse, if it is one. */
export type HouseCut = { cam: string; seconds: number; lapse?: TimeLapse | null };

/** THE CLOCK ACROSS THE CAMERAS. The first cut starts at `start`; each later one picks the time up where the
 *  cut before it ended (its clock as it stood on its last frame, a time-lapse's hours included) plus `gap`
 *  seconds — the moment it took to get to the next room. Returns each cut's clock. */
export function cutClocks(cuts: readonly HouseCut[], start: HouseClock, gap = 20): HouseClock[] {
  const out: HouseClock[] = [];
  let at = start.start;
  for (const c of cuts) {
    const clock = { date: start.date, start: at };
    out.push(clock);
    at = Math.round(clockAt(clock, c.lapse ?? null, Math.max(0, c.seconds)) + gap);
  }
  return out;
}

/* ---- READY-MADE HOUSE SCARES ----
 * Each one is built the way the walk-in take that worked is built (h-bed-walkin.txt, rolled at 15 s on
 * 2026-11-24 — "he walks the whole way" is the line that stopped him appearing from nowhere): an ordinary
 * room; the thing comes in through one of its doors and walks the WHOLE way; it stops, exactly as in the scene
 * picture; it holds perfectly still for a long time (the time-lapse window, when the setting is on); and then
 * ONE slow movement. Its beats carry their times, so the engine puts the walk first and the stillness in the
 * window. The engine is given no word to speak; nobody is filming, so nobody speaks afterwards either. */

/** Who the thing is. The house keeps the first picture it was drawn in, so the same one walks into every room:
 *  `first` names it the first time (drawn from words), `again` once its picture is the second reference. */
export type HouseThing = { key: string; first: string; again: string };

export type HouseScare = {
  key: string;
  name: string;
  /** a line for its card */
  line: string;
  /** THE CARD'S WORDS: what happens in it, as a member can change it — put in the builder's box when the card is
   *  tapped (take.ts → FootageScare.premise). "" for a scare the writer wrote. */
  premise: string;
  /** the room it happens in (HOUSE_ROOMS) */
  room: string;
  thing: HouseThing;
  /** what the room holds BEFORE the thing arrives, drawn into the room's own picture ("" = the room as it is) */
  set: string;
  /** THE SCENE the take arrives at, as a picture — `{thing}` where the thing is named */
  scene: string;
  /** the direction, beat by beat, each with its time — `{ref}` where the scene picture is named */
  beats: string[];
  /** what it never does */
  never: string;
  /** the sound of the room and of it */
  sound: string;
  /** THE TIME-LAPSE WINDOW: the stretch of the take its stillness falls in (seconds of the take as rolled) */
  lapse: TimeLapse & { from: number };
  /** whether the time-lapse setting starts ON for this scare */
  lapseOn: boolean;
};

/** The one who walks into both rooms of the ready-made house (the figure of h-living-figure.txt). */
const TALL_MAN: HouseThing = {
  key: "tallman",
  first: "a very tall, very thin man in a dark old suit that is too short at the wrists",
  again: "the very tall, very thin man in the dark old suit from the second reference image",
};

export const HOUSE_SCARES: ReadonlyArray<HouseScare> = [
  {
    key: "overbed", name: "Over the bed", line: "He walks in. He stands over her. For hours.",
    premise: "A very tall, thin man in an old dark suit walks into the bedroom and stands bent over a woman asleep in the bed — for hours. She never wakes. At the end, his head turns slowly up to the camera.",
    room: "bedroom", thing: TALL_MAN,
    set: "a woman asleep in the bed on her side under the pale duvet, her face turned toward the camera, her dark hair on the pillow",
    scene: "{thing} stands at the side of the bed nearest the camera, bent forward stiffly at the waist over the sleeping woman, his pale face a hand's width above her sleeping face, looking down at her; his long pale hands hang at his sides. He is perfectly still. She does not wake. Nearly human and slightly wrong: too tall, too thin, waxy bloodless skin. Fully clothed",
    // (the wording of h-bed-walkin.txt, word for word: rolled at 15 s, it put him in the doorway at 0–1 s, out
    //  of it by 3, across the room under the camera by 6, at the bedside by 8, bent over her and still to the
    //  end, his head coming round to the lens at the last)
    beats: [
      "FIRST TWO SECONDS: an ordinary night. The woman sleeps. The half-open bedroom door on the right is black.",
      "THEN the very tall, very thin man in the dark suit of {ref} steps in through that doorway from the darkness, ducking his head under the top of the door frame, and walks slowly and stiffly across the wooden floor to the side of the bed nearest the camera, each step placed carefully, his long arms hanging loose. He walks the whole way: he never appears from nowhere, never jumps, never fades in.",
      "BY THE SIXTH SECOND he stands beside the bed exactly as in {ref}, bent stiffly at the waist over the sleeping woman, his pale face a hand's width above her face.",
      "THEN, FOR A LONG TIME, HE DOES NOT MOVE AT ALL: perfectly still, bent over her, for five whole seconds. She turns over once in her sleep and back. He stays exactly where he is. He does not blink.",
      "LAST FOUR SECONDS: very slowly, his head turns up from her face toward the camera in the corner, until he is looking straight into the lens. His body does not move. The woman never wakes.",
    ],
    never: "He never runs, never flinches, never speaks, never opens his mouth.",
    sound: "a quiet bedroom at night, the woman's slow breathing, a clock ticking, slow creaking footsteps on the wooden floor as he crosses the room",
    // (the window that played right on that take: 8.5 s at real time, 3.5 s played in one, three at real time —
    //  the clock read 01:12:48 → racing → 03:42:48 → 03:42:50)
    lapse: { from: 8.5, fast: 3.5, speed: 3.5, hours: 2.5 },
    lapseOn: true,
  },
  {
    key: "lookup", name: "Looking up", line: "It walks in, stops, and stares up at the camera.",
    premise: "A very tall, thin man in an old dark suit walks into the living room, stops, and stares up at the camera. Then he walks slowly closer until he is right under it, his face filling the frame.",
    room: "living", thing: TALL_MAN,
    set: "",
    scene: "{thing} stands in the middle of the floor between the coffee table and the camera, facing the camera, his long pale hands hanging at his sides, his head tipped back so that his pale face is turned straight UP at the camera in the corner; two small white points where his eyes catch the light. He is perfectly still. What frightens is how nearly human he is: too tall, too thin, the skin waxy and bloodless, nothing about him standing the way a person would. He is fully clothed",
    // (the approach is h-living-take.txt's, which rolled well with him already in the room; the way in is the
    //  bedroom's walk-in, so he is never simply there)
    beats: [
      "FIRST TWO SECONDS: an ordinary night. The living room is empty and still. The open doorway to the dark hallway in the far wall is black.",
      "THEN the very tall, very thin man in the dark suit of {ref} steps out of that dark doorway, ducking his head under the top of the door frame, and walks slowly and stiffly into the middle of the room, each step placed carefully, his long arms hanging loose. He walks the whole way: he never appears from nowhere, never jumps, never fades in.",
      "BY THE SIXTH SECOND he stands in the middle of the floor between the coffee table and the camera exactly as in {ref}, his head tipped back, his pale face turned straight up at the camera in the corner.",
      "THEN, FOR A LONG TIME, HE DOES NOT MOVE AT ALL: perfectly still, staring up at the camera, for four whole seconds. He does not blink. His mouth stays closed.",
      "LAST FIVE SECONDS: slowly, he walks toward the camera — stiff, smooth, unhurried, each step placed carefully, his face never leaving the lens — until he stands directly beneath the camera, so close that his upturned face fills the bottom of the frame, looking straight up into the lens. He stays there, perfectly still.",
    ],
    never: "He never runs, never flinches, never looks away, never speaks, never opens his mouth. Nothing else in the room moves.",
    sound: "a quiet house at night, a clock ticking somewhere, slow footsteps creaking on a wooden floor",
    // (his stillness, by the direction's own times: from about the seventh second to the tenth — NOT yet
    //  measured on a rolled take; the setting starts off)
    lapse: { from: 7.5, fast: 2.5, speed: 2.5, hours: 2 },
    lapseOn: false,
  },
];

export const houseScare = (key: unknown): HouseScare | undefined => HOUSE_SCARES.find((s) => s.key === String(key ?? "").trim().toLowerCase());

/** The picture a house take ARRIVES at, as the picture model is asked for it (drawn from the room as the take
 *  finds it — `kept`: the thing is already in the house, its picture the second reference). */
export function houseScenePrompt(s: Pick<HouseScare, "scene" | "thing"> & { room?: string }, opts: { kept?: boolean; ir?: boolean; tod?: string } = {}): string {
  const adds = s.scene.replace(/\{thing\}/g, opts.kept ? s.thing.again : s.thing.first);
  return scenePrompt(adds, { withPerson: !!opts.kept, light: houseLightOf(opts), place: placeCamera(s.room) });
}

/** The room as the take FINDS it (what the scare puts there before the thing arrives, and the lamp when the
 *  night vision is off) — or null when it is the room's own kept picture, unchanged. */
export function houseSetPrompt(s: Pick<HouseScare, "set"> & { room?: string }, opts: { ir?: boolean; tod?: string; /** THE PORCH'S OWN PICTURE (round 4): "lit" — a
  stock porch's, already in this light; "photo" — a member's own photograph, turned to the doorbell's light */ plate?: "lit" | "photo" } = {}): string | null {
  const hl = houseLightOf(opts);
  if (!s.set.trim() && (hl === "ir" || opts.plate === "lit") && opts.plate !== "photo") return null;
  return scenePrompt(s.set, { light: hl, relight: opts.plate === "lit" ? false : hl !== "ir" || opts.plate === "photo", place: placeCamera(s.room), ...(opts.plate === "photo" ? { photo: true } : {}) });
}

/** The direction for a house scare: its beats with the reference named the way this host names it. */
export function houseScarePrompt(s: HouseScare, ref: string, opts: { keeps?: string; ir?: boolean; tod?: string; seconds?: number; ghost?: boolean; fear?: Fear } = {}): string {
  const room = houseRoom(s.room)?.name || "room";
  return houseTakePrompt({ room, ir: opts.ir, tod: opts.tod, place: placeCamera(s.room), beats: s.beats.map((b) => b.replace(/\{ref\}/g, ref)), never: s.never, sound: s.sound, ...(opts.seconds ? { seconds: opts.seconds } : {}), ...(opts.ghost ? { ghost: true } : {}), ...(opts.fear ? { fear: opts.fear } : {}), ...(opts.keeps ? { keeps: opts.keeps } : {}) });
}
/** the wrong part of a signature ("ALWAYS, EVERY FRAME, whatever they do: <wrong>; the <kept>…") */
/** WHO THEY ARE IN INFRARED (2026-12-13, house "Back Door, 1:12 AM": both cameras "an ordinary person" — he faced the lens
 *  4 s as a normal man; only a close-up ever carried Grey). Black-and-white shows SHAPES: they are said first, as what he
 *  keeps DOING the whole time he moves — never a portrait — and the colours after. */
export function irKeeps(keeps: string): string {
  const all = signatureFeatures(keeps), shapes = signatureFeatures(irSignature(keeps));
  if (!all.length || !shapes.length) return `WHO THEY ARE, IN THIS LIGHT TOO: ${keeps.trim()}`;
  const rest = all.flatMap((f) => f.split(/,\s*(?:and\s+)?/)).filter((c) => !shapes.some((s) => s.includes(c.trim())));
  return `SEEN IN INFRARED, THEY KEEP THIS UP THE WHOLE TIME THEY MOVE — never relaxing into an ordinary person: ${shapes.join("; ")}.${rest.length ? ` Also: ${rest.join(", ")}.` : ""}`;
}
export const wrongOf = (keeps?: string): string => /:\s*([^;—]+?)\s*(?:;|—)/.exec(keeps || "")?.[1]?.trim() || "";

/* ---- A HOUSE SCARE OF THE MEMBER'S OWN ----
 * The writer fills in the parts; the app puts them in the shape that worked (the walk-in, the stillness — the
 * time-lapse window — and the end), with the times. A scare written from a card (the member changed its words in
 * the builder's box) starts from that card's own direction. THE END is the member's — it walks back out, the
 * sleeper wakes and sees it — so long as a camera that never moves can see it in the same shot; only words that give
 * no ending end with one slow movement toward the camera. */

/** The window a written scare's stillness falls in — the shape is the walk-in's, so it is the walk-in's window. */
export const OWN_SCARE_LAPSE: TimeLapse & { from: number } = { from: 8.5, fast: 3.5, speed: 3.5, hours: 2.5 };

const one = (s: unknown, max: number) => String(s ?? "").replace(/["“”]/g, "").replace(/\s+/g, " ").trim().slice(0, max);
const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
const stop = (s: string) => (s && !/[.!?]$/.test(s) ? `${s}.` : s);

/** A ready-made house scare's own direction, as the writer is shown it to start from. */
function houseDirectionLines(s: HouseScare): string {
  const named = (t: string) => t.replace(/\{thing\}/g, s.thing.first).replace(/\{ref\}/g, "the scene picture");
  return [
    `- the room: ${houseRoom(s.room)?.name || s.room}`,
    `- who comes in: ${s.thing.first}`,
    `- in the room before it comes: ${s.set || "nobody"}`,
    `- the scene it arrives at: ${named(s.scene)}`,
    ...s.beats.map((b) => `- ${named(b)}`),
    `- what it never does: ${s.never}`,
    `- the sound: ${s.sound}`,
  ].join("\n");
}

/** WRITE ME ONE — the brief for the writer when a member describes a house-camera scare of their own. `from`: the
 *  card their words started from (its own direction is where the writer starts). The answer is JSON:
 *  { title, who, thing, set, door, stands, waits, acts, sound }. */
export function houseWriterBrief(idea: string, place: Pick<HouseRoom, "name" | "empty" | "camera">, from?: HouseScare, cast?: FootageCast | null, tod?: string): string {
  const room = placeByLight(place, tod);
  const own = room.camera;
  const brief = [
    own ? own.writer : "You are directing ONE continuous fifteen-second shot from a home security camera: fixed high in the corner of a room, at night. Nobody is holding it; nobody is filming; nothing is said. Not a story: a moment.",
    `THE IDEA: ${one(idea, 400) || "something that should not be in the house"}`,
    `${own ? "THE PLACE" : "THE ROOM"}: ${room.name}. ${room.empty}`,
    ...(from ? [
      `IT STARTS FROM A READY-MADE TAKE, "${from.name}". Its own words were: ${from.premise}`,
      "The member changed those words into THE IDEA above. This is that take's direction — it was filmed, and it works:",
      houseDirectionLines(from),
      "Start from that direction and change it to fit THE IDEA: keep everything the idea keeps (and every detail it does not mention), and change everything it changes — who or what comes in, who else is in the room, where it stops, what it does, how it ends. Where the idea says the same as the card, keep the card's own words. It happens in THE ROOM above.",
    ] : []),
    own ? own.build : "It is built the way the scares that work are built. (1) An ordinary night: the room is still. (2) THE THING COMES IN through one of the room's own doors or doorways and WALKS the whole way to where it stops — it never appears from nowhere. (3) It stops, and HOLDS PERFECTLY STILL for a long time — this is the scare. (4) THE END — whatever THE IDEA says happens at the end, so long as the camera on the wall can see it: it walks back out the way it came; the sleeper wakes and sees it; it lies down beside them; it looks up at the camera. Only when the idea gives no ending is it ONE slow, wrong movement: a head turning up to the camera, a step toward the lens.",
    "All of it is ONE continuous fifteen-second shot: the camera NEVER moves and the light never changes; no cut, no jump in time — whatever happens, happens in front of it.",
    "What frightens is slowness and stillness. It NEVER runs, flinches, screams or speaks; nothing flashes or glitches. ITS MOUTH NEVER MOVES.",
    // (no cast at all is the last resort — an empty roster: footage-cast.ts → THING_PERSON)
    cast ? `${castBrief(cast, NO_FIGURE_FIELD)} "thing" starts with "a" or "an". No blood, no gore, no wounds, nobody hurt. Fully clothed.` : `THE THING is ${THING_PERSON} No blood, no gore, no wounds, nobody hurt. Fully clothed.`,
    CHILD_SAFE,
    'Answer with JSON only, in English whatever language the idea is in: {"title": a short name for it (2–5 words), "who": "he", "she" or "it", "thing": what it is and looks like, one phrase starting with "a" or "an" ("a very tall woman in a long grey nightgown, her wet hair hanging over her face"), "set": what is in the room before it arrives, as one short sentence (somebody asleep, a dog in its basket), or "" for nothing, "door": the door or doorway of THIS room it comes in through, as the room names it ("the half-open door on the right"), "stands": where it stops and how it stands there, present tense, without the subject ("stands at the foot of the bed, facing the sleeper, her head bowed"), "waits": what else moves while it stands perfectly still, one short sentence, or "" ("The man turns over in his sleep."), "acts": what it does at THE END — what the idea says happens at the end, else its one slow movement — present tense, without the subject ("turns her head up toward the camera until she is looking straight into the lens", "backs slowly out through the door it came in by"), "sound": the sound of the room and of it, in a few words}',
  ];
  if (!own) return brief.join("\n");
  // (a place with its own camera: its "door" is where it comes from, and the room is that place)
  return brief.join("\n")
    .replace('"door": the door or doorway of THIS room it comes in through, as the room names it ("the half-open door on the right")', `"door": ${own.door}`)
    .replace("It happens in THE ROOM above.", "It happens in THE PLACE above.");
}

/* ---- A FILM'S MOMENT ON A HOUSE CAMERA (footage-film.ts) ----
 * The owner, 2026-11-25: found footage "needs to be more like \"Found Footage\" House cam, Body cam, phone or cam
 * recording … make it look banging and not limited". A film is several moments from the house's cameras, and they
 * are not all the fifteen-second walk-in:
 *   `seconds`  a moment can be shorter (10–15): the walk-in's own times move with it (houseTimes) — at fifteen they
 *              are the times that were rolled, word for word.
 *   `plain`    not a scare at all (a dog caught opening the fridge on the kitchen camera): whoever comes in comes the
 *              whole way, as the walk-in does — that is what stops it appearing from nowhere — but nothing is made
 *              slow, stiff or still, and there is no creature in its picture.
 * …and a moment NOTHING comes into (parseHouseTrace): the first step of a haunting is a door that was shut, open.
 * NOT YET ROLLED: written 2026-11-25 from the walk-in's wording, which was. */
export type HouseShape = { seconds?: number; plain?: boolean };

/** The walk-in's times for a take of `seconds` (10–15): the second it has arrived by, how long it then holds still,
 *  how long the end is. Fifteen: by the sixth, five whole seconds, the last four — the take that was rolled. */
export function houseTimes(seconds: number = HOUSE_TAKE_SECONDS): { seconds: number; arrive: number; still: number; last: number } {
  const s = Math.max(10, Math.min(HOUSE_TAKE_SECONDS, Math.round(Number(seconds) || HOUSE_TAKE_SECONDS)));
  const last = s >= 12 ? 4 : 3, arrive = s >= 14 ? 6 : 5;
  return { seconds: s, arrive, still: s - arrive - last, last };
}
const NTH: Record<number, string> = { 5: "FIFTH", 6: "SIXTH" };
const COUNT: Record<number, string> = { 2: "two", 3: "three", 4: "four", 5: "five" };

const readAnswer = (raw: unknown): Record<string, unknown> | null => {
  try {
    const s = typeof raw === "string" ? raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1) : "";
    return typeof raw === "object" && raw ? (raw as Record<string, unknown>) : s ? JSON.parse(s) : null;
  } catch { return null; }
};
/** nothing in a house take speaks — a writer who has anything say a word is not followed */
const SPEAKS = /\b(speaks?|says?|whispers?|screams?|shouts?|laughs?|mouths?)\b/i;

/** A MOMENT NOTHING COMES INTO: the room as it is, and ONE thing in it that changes with nobody there to do it — a
 *  door that swings open, a chair that is somewhere else, a light that comes on in the hall. The writer's answer
 *  ({ set, happens, after, sound }), checked and put in a house take's shape — or null. Its scene picture is the room
 *  AFTER (drawn from the room as the take finds it, with that one change), and nobody is in it. */
export function parseHouseTrace(raw: unknown, roomKey: string, shape: HouseShape = {}): (HouseScare & { title: string }) | null {
  const o = readAnswer(raw);
  const room = houseRoom(roomKey);
  if (!o || !room) return null;
  const set = one(o.set, 200).replace(/\.$/, ""), happens = one(o.happens, 260).replace(/\.$/, ""), after = one(o.after, 200).replace(/\.$/, "");
  if (happens.length < 12 || after.length < 8 || SPEAKS.test(`${happens} ${after}`)) return null;
  const t = houseTimes(shape.seconds);
  const title = one(o.title, 60) || "House camera";
  return {
    title, key: "own", name: title, line: "", premise: "", room: room.key,
    // (nobody comes in: there is no thing to name, to draw or to keep)
    thing: { key: "", first: "", again: "" },
    set,
    scene: `this one change — ${after}. NOBODY is in the room who was not there before`,
    beats: [
      `FIRST THREE SECONDS: an ordinary night. ${set ? stop(cap(set)) : `The ${room.name.toLowerCase()} is empty and still.`} Nothing moves.`,
      `THEN, with nobody there to do it: ${stop(happens)} It happens once, at its real speed, and by the end the room is exactly as in {ref}.`,
      `LAST ${COUNT[t.last].toUpperCase()} SECONDS: nothing else moves. ${room.camera ? room.camera.nobody : "Nobody comes into the room."}`,
    ],
    never: room.camera ? `${room.camera.nobody} Nothing else moves.` : shape.plain ? "Nobody comes into the room. Nothing else in it moves." : "Nobody comes into the room, and nothing is seen doing it. Nothing else in the room moves.",
    sound: one(o.sound, 90) || "a quiet house at night, a clock ticking",
    lapse: OWN_SCARE_LAPSE,
    lapseOn: false,
  };
}

/** The writer's answer, checked and put in the shape that works — or null (the caller falls back to a
 *  ready-made scare rather than film half a direction). `shape`: a film's moment (HouseShape) — unset, the
 *  fifteen-second scare exactly as it always was. */
export function parseHouseScare(raw: unknown, roomKey: string, shape: HouseShape = {}): (HouseScare & { title: string }) | null {
  let o: Record<string, unknown> | null = null;
  try {
    const s = typeof raw === "string" ? raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1) : "";
    o = typeof raw === "object" && raw ? (raw as Record<string, unknown>) : s ? JSON.parse(s) : null;
  } catch { o = null; }
  const room = houseRoom(roomKey);
  if (!o || !room) return null;
  const who = one(o.who, 8).toLowerCase();
  const pro = who === "she" ? "she" : who === "he" ? "he" : who === "it" ? "it" : "";
  const thing = one(o.thing, 220).replace(/\.$/, ""), set = one(o.set, 200).replace(/\.$/, ""), door = one(o.door, 90).replace(/\.$/, "");
  const stands = one(o.stands, 260).replace(/\.$/, ""), waits = one(o.waits, 180), acts = one(o.acts, 260).replace(/\.$/, "");
  if (!pro || !/^(a|an)\s/i.test(thing) || thing.length < 12 || stands.length < 12 || acts.length < 12) return null;
  if (!(room.camera ? room.camera.ways : /\b(door|doorway|hall|hallway|stairs|window)\b/i).test(door)) return null;
  // it never speaks: a writer who has it say anything is not followed (nothing in a house take is ever quoted
  // either — every field has its quotation marks taken out)
  if (/\b(speaks?|says?|whispers?|screams?|shouts?|laughs?|mouths?)\b/i.test(`${thing} ${stands} ${acts}`)) return null;
  const Pro = cap(pro), poss = pro === "she" ? "her" : pro === "he" ? "his" : "its";
  const the = thing.replace(/^(a|an)\s+/i, "the ");
  const doorThe = door.replace(/^(a|an)\s+/i, "the ");
  // (the walk-in's times: at fifteen seconds, the ones that were rolled — the sixth second, five whole seconds, the last four)
  const t = houseTimes(shape.seconds);
  const first = `FIRST TWO SECONDS: an ordinary night. ${set ? stop(cap(set)) : `The ${room.name.toLowerCase()} is empty and still.`} ${cap(doorThe)} is black.`;
  const common = {
    title: one(o.title, 60) || "House camera",
    key: "own", name: one(o.title, 60) || "House camera", line: "", premise: "", room: room.key,
    // (a thing of the member's own is not kept in the house: nothing says the next one is the same)
    thing: { key: "", first: thing, again: thing },
    set,
    sound: one(o.sound, 90) || "a quiet house at night, a clock ticking",
    lapse: OWN_SCARE_LAPSE,
    lapseOn: false,
  };
  // NOT A SCARE (a film's plain moment): it comes the whole way, as the walk-in does, and does what it does at its
  // real speed — nothing is slow, stiff or still, and nothing about it is wrong
  if (shape.plain) {
    return {
      ...common,
      scene: `{thing} ${stands}. Real and ordinary; anybody in the picture is fully clothed`,
      beats: [
        first,
        room.camera ? room.camera.walks(the, doorThe, pro, Pro) : `THEN ${the} — the one in {ref} — comes in through ${doorThe} and crosses the room the way ${pro} really would. ${Pro} comes the whole way: ${pro} never appears from nowhere, never jumps, never fades in.`,
        // (the reference is WHO it is and how it stands — never glued onto what it does: "…walks out of frame toward the
        //  hall exactly as in <<<image_1>>>", 2026-12-13)
        `BY THE ${NTH[t.arrive]} SECOND ${pro}, exactly as ${pro} looks in {ref}, ${stands}.`,
        // (…and what it does once there ON A CLOCK of its own — "wipes his feet twice on the mat" was never done, 2026-12-13)
        // (…as its own plain movement, facing so it can be seen — "Back Door, Late": he stood on the mat facing the door, no wipe)
        ...(waits ? [`FROM ${t.arrive} TO ${t.seconds - t.last} SECONDS, as its own plain movement the camera clearly sees: ${stop(cap(waits))}`] : []),
        `LAST ${COUNT[t.last].toUpperCase()} SECONDS: ${pro} ${acts}.`,
      ],
      never: "Nobody speaks. Nothing in it is staged or slowed down; nobody is hurt.",
    };
  }
  return {
    ...common,
    scene: `{thing} ${stands}. ${Pro} is perfectly still. Nearly human and slightly wrong. Fully clothed`,
    beats: [
      first,
      room.camera ? room.camera.comes(the, doorThe, pro, Pro) : `THEN ${the} — the one in {ref} — comes in through ${doorThe} from the darkness and walks slowly and stiffly across the room, each step placed carefully. ${Pro} walks the whole way: ${pro} never appears from nowhere, never jumps, never fades in.`,
      `BY THE ${NTH[t.arrive]} SECOND ${pro}, exactly as ${pro} looks in {ref}, ${stands}.`,
      `THEN, FOR A LONG TIME, ${pro.toUpperCase()} DOES NOT MOVE AT ALL: perfectly still for ${COUNT[t.still]} whole seconds.${waits ? ` ${stop(cap(waits))}` : ""} ${Pro} stays exactly where ${pro} is. ${Pro} does not blink.`,
      `LAST ${COUNT[t.last].toUpperCase()} SECONDS: very slowly, ${pro} ${acts}.`,
    ],
    never: `${Pro} never runs, never flinches, never speaks, never opens ${poss} mouth.`,
  };
}

/* ---- THE HOUSE, KEPT ----
 * What a shop's house is, once it has one: each room's EMPTY picture in the order the rooms were drawn (the first
 * is the one every other was drawn from, and the order is the cameras' numbers), the first picture each thing
 * was drawn in, and the night its cameras are recording. It rides on every house take's own record
 * (house-take.server.ts), so the next take finds it there. */

export type HouseNight = { date: string; end: number };
export type KeptHouse = {
  v: 1;
  rooms: Array<{ key: string; img: string }>;
  things: Array<{ key: string; img: string }>;
  night: HouseNight | null;
};
export const EMPTY_HOUSE: KeptHouse = { v: 1, rooms: [], things: [], night: null };

/** a picture on our own renders disk — nothing else is ever handed back to a model as a room */
const RENDER_PIC = /^\/renders\/[\w.-]+\.(?:jpe?g|png|webp)$/i;
const CAM_DATE = /^\d{4}-\d{2}-\d{2} (SUN|MON|TUE|WED|THU|FRI|SAT)$/;

/** A kept house as it was stored, checked — or null. Unknown rooms, foreign pictures and a second copy of a room
 *  are dropped; what is left keeps its order. */
export function keptHouseOf(raw: unknown): KeptHouse | null {
  let o: Record<string, unknown> | null = null;
  try { o = typeof raw === "string" ? JSON.parse(raw) : raw && typeof raw === "object" ? (raw as Record<string, unknown>) : null; } catch { o = null; }
  if (!o || o.v !== 1 || !Array.isArray(o.rooms)) return null;
  const pics = (list: unknown, ok: (k: string) => boolean) => {
    const seen = new Set<string>();
    const out: Array<{ key: string; img: string }> = [];
    for (const x of Array.isArray(list) ? list : []) {
      const key = String((x as { key?: unknown })?.key ?? "").trim().toLowerCase(), img = String((x as { img?: unknown })?.img ?? "");
      if (!ok(key) || seen.has(key) || !RENDER_PIC.test(img)) continue;
      seen.add(key); out.push({ key, img });
    }
    return out;
  };
  const rooms = pics(o.rooms, (k) => !!houseRoom(k)).slice(0, HOUSE_PLACES.length + 8);
  const things = pics(o.things, (k) => /^[a-z0-9-]{2,24}$/.test(k)).slice(0, 12);
  const n = o.night as { date?: unknown; end?: unknown } | null | undefined;
  const night = n && CAM_DATE.test(String(n.date ?? "")) && Number.isFinite(Number(n.end)) && Number(n.end) >= 0 && Number(n.end) < 86400
    ? { date: String(n.date), end: Math.round(Number(n.end)) } : null;
  if (!rooms.length) return null;
  return { v: 1, rooms, things, night };
}

/** The picture a room is kept as, or null when the house has never seen it. */
export const roomImg = (h: KeptHouse | null, key: string): string | null => h?.rooms.find((r) => r.key === key)?.img || null;
/** The first picture a thing was drawn in, in this house. */
export const thingImg = (h: KeptHouse | null, key: string): string | null => (key ? h?.things.find((t) => t.key === key)?.img || null : null);
/** A room's camera, as it is named on screen: its place among the house's rooms (a room not yet drawn gets the next
 *  number). */
export function camOf(h: KeptHouse | null, key: string): string {
  const i = (h?.rooms || []).findIndex((r) => r.key === key);
  return `CAM ${(i >= 0 ? i : (h?.rooms.length || 0)) + 1}`;
}
/** How a room the house does not have yet is drawn: from words when it is the house's first, else FROM the first
 *  room's picture. Null when the room is kept already. */
export function roomToDraw(h: KeptHouse | null, key: string): { first: boolean; from: string | null } | null {
  if (roomImg(h, key)) return null;
  // (a place with its own camera is drawn from its own words — and is never what a room is drawn from)
  if (placeCamera(key)) return { first: true, from: null };
  const first = h?.rooms.find((r) => !placeCamera(r.key))?.img || null;
  return { first: !first, from: first };
}
export const withRoom = (h: KeptHouse | null, key: string, img: string): KeptHouse => {
  const base = h || EMPTY_HOUSE;
  return roomImg(base, key) ? base : { ...base, rooms: [...base.rooms, { key, img }] };
};
export const withThing = (h: KeptHouse, key: string, img: string): KeptHouse =>
  !key || thingImg(h, key) ? h : { ...h, things: [...h.things, { key, img }] };

/* ---- A BELIEVABLE NIGHT ----
 * The clock a house take is dressed with. A house's night runs on from one take to the next, the way it runs on
 * from one camera to the next (cutClocks) — until it would reach dawn; then the next take is the next night. A
 * night is between twenty past midnight and twenty to six. */

export const NIGHT = { from: 20 * 60, lastStart: 3 * 3600 + 30 * 60, dawn: 5 * 3600 + 40 * 60, gapMin: 20, gapMax: 90 } as const;

/** How long a take lasts once it is dressed: a time-lapse plays its window fast. */
export const playedSeconds = (seconds: number, lapse: TimeLapse | null): number =>
  lapse ? Math.max(0, seconds - lapse.fast + lapse.fast / lapse.speed) : seconds;

/** The night after this one, as the camera prints it. */
export function nextNightDate(date: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(date);
  if (!m) return date;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + 1));
  return camDate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
}

/** This take's clock, and the house's night once it has been played. `today`: the date a new house's first
 *  night is (as the camera prints it); `seed`: any whole number — the gap between takes and the hour a new night
 *  starts at are picked by it, so two houses do not keep the same hours. */
export function houseNight(o: { prev: HouseNight | null; seconds: number; lapse: TimeLapse | null; today: string; seed: number }): { clock: HouseClock; night: HouseNight } {
  const played = playedSeconds(o.seconds, o.lapse);
  const endOf = (start: number) => clockAt({ date: "", start }, o.lapse, played);
  const seed = Math.abs(Math.floor(Number(o.seed) || 0));
  if (o.prev) {
    const start = Math.round(o.prev.end + NIGHT.gapMin + (seed % (NIGHT.gapMax - NIGHT.gapMin + 1)));
    if (start >= NIGHT.from && endOf(start) <= NIGHT.dawn) return { clock: { date: o.prev.date, start }, night: { date: o.prev.date, end: Math.round(endOf(start)) } };
  }
  const date = o.prev ? nextNightDate(o.prev.date) : o.today;
  const latest = Math.max(NIGHT.from, Math.min(NIGHT.lastStart, NIGHT.dawn - Math.ceil(endOf(0))));
  const start = NIGHT.from + (latest > NIGHT.from ? seed % (latest - NIGHT.from + 1) : 0);
  return { clock: { date, start }, night: { date, end: Math.round(endOf(start)) } };
}

/* ---- A MOMENT THAT GOES ON FROM THE LAST (2026-12-12, footage-film.server.ts → FOOTAGE_CARRY) ----
 * A film is ONE event: when the moment before ended with the thing close, in the same room, the next one does not
 * open on the room empty again and walk it in a second time. Its first frame is drawn FROM the last frame of the clip
 * before ("the same frame, moments later"), its end from that, and its direction starts where it already is. */

/** The direction of a moment that goes on: the ordinary night and the walk-in (the first two beats of every house
 *  scare — parseHouseScare) become ONE beat — it is already there, and nothing moves back. A scare of another shape is
 *  left as it is. */
export function carriedHouseScare<T extends Pick<HouseScare, "beats" | "thing">>(s: T): T {
  if (s.beats.length < 3 || !/^FIRST TWO SECONDS:/.test(s.beats[0] || "")) return s;
  const the = s.thing.first.replace(/^(a|an)\s+/i, "the ");
  return {
    ...s,
    beats: [
      `FROM THE VERY FIRST FRAME ${the} — the one in {ref} — is ALREADY HERE, exactly where the first frame shows: the same moment the last clip ended on, a few seconds later. Nothing moves back: never back out of the room, never in through the door again, never gone and then there again.`,
      ...s.beats.slice(2),
    ],
  };
}

const lookOf = (o: { ir?: boolean; tod?: string }, room?: string) => { const hl = houseLightOf(o); return hl === "ir" ? "the same infrared grey and grain" : lightWords(hl, placeCamera(room)).same; };
const sameOf = (room?: string) => placeCamera(room)?.scene || "the same room, the same camera high in the corner, every piece of furniture and every door where it is";

/** The FIRST FRAME of a moment that goes on: the last frame of the clip before (the reference), a few seconds later —
 *  nobody in it has moved back. */
export function carriedSetPrompt(s: { room?: string }, opts: { ir?: boolean; tod?: string } = {}): string {
  return `Wide 16:9 picture. EXACTLY the reference image — the same frame, a few seconds later, with exactly its framing: not one inch wider, closer or turned: ${sameOf(s.room)}, ${lookOf(opts, s.room)}. Whoever or whatever is in it is still there, exactly where the reference image shows them, the same pose, the same face, the same clothes: it has NOT moved back, not one step back the way it came. Nothing is added and nothing is taken away. No blood, no gore. Real footage, never a render. ${NO_WRITING}`;
}

/** The END of a moment that goes on: from its first frame (the first reference, the thing already in it) and the
 *  picture the thing was first drawn in (the second) — the same one moved on, never a second one. */
export function carriedScenePrompt(s: Pick<HouseScare, "scene" | "thing"> & { room?: string }, opts: { ir?: boolean; tod?: string } = {}): string {
  const now = s.scene.replace(/\{thing\}/g, s.thing.again).trim().replace(/\.$/, "");
  return `Wide 16:9 picture. EXACTLY the first reference image — ${sameOf(s.room)}, ${lookOf(opts, s.room)} — a few seconds later. NOW: ${now}. There is only ONE of it in the picture: the one already in the first reference image (the same face, body and clothes as in the second reference image), moved on to where it now is — never a second one, and never further away than it was. Nothing else in the picture changes. No blood, no gore. Real footage, never a render. ${NO_WRITING}`;
}
