/* A HOUSE CAMERA'S TAKE, MADE — one fifteen-second shot from a camera on the wall, start to Archive.
 *
 * What it is and why: house-cam.ts (the house, its rooms, its scares, its night) and take.ts (no words for the
 * engine). The steps that are the same as a handheld take's — the roll, the listening, the dressing — are
 * take.server.ts's own, used here. This file is what a house adds:
 *
 *   1. THE SCARE        a ready-made one, or the member's own written into the walk-in's shape — from the card
 *                       their words started from, when they changed a card's words (a writer that fails falls back
 *                       to that card as it is, else to the first ready-made one).
 *   2. THE ROOM         the shop's HOUSE is kept (the owner: "Found footage would need to remember rooms even
 *                       when panning to other cams in the house"): a room it has is used as it was drawn; a room
 *                       it has not is drawn now — the house's first from words, any other FROM the first — and
 *                       kept. Its camera's number is its place in the house.
 *   3. THE ROOM AS THE TAKE FINDS IT   drawn FROM the room: what the scare puts there before anything arrives
 *                       (somebody asleep) and, with the night vision off, the lamp. Nothing to add: the room.
 *   4. THE SCENE        drawn FROM that: the thing where it stops. A thing the house has seen before is drawn
 *                       from its first picture too, so the same one walks into every room.
 *   5. THE TAKE         started on the room as the take finds it, told to arrive at the scene ("exactly as in"),
 *                       the walk-in in full — listened to, rolled once more if the engine spoke.
 *   6. THE ROOM'S SOUND nobody is filming, so nobody speaks: the room lifted to a real level with the
 *                       microphone's hiss under it.
 *   7. THE CAMERA       the house look: the camera's name, its clock — the house's night, running on from the
 *                       last take — night vision, and the time-lapse over the stillness when the setting is on.
 *   8. THE PIECE        in the Archive — carrying the house as it now stands, which is where the next house take
 *                       finds it (keptHouseFor). No new table: a house is only ever as old as its footage, and a
 *                       Kept take keeps it for good.
 *
 * makeHouseTake is all of it but the database (a local run makes a take with it); generateHouseTake reads the
 * shop's house and writes the piece.
 *
 * A FILM's house moments (footage-film.server.ts, 2026-11-25) are made by makeHouseTake too, one after another: each
 * arrives written, with its own length, the clock its card says and the picture the film's thing was first drawn in
 * (HouseTakeOptions, below). One take asks for none of that, and is made exactly as it was. */

import fs from "node:fs";
import path from "node:path";
import { db } from "../db.server";
import { anthropicText } from "./anthropic.server";
import { camDate, timeLapseOf, type HouseClock, type TimeLapse } from "./camera-dress";
import { EMPTY_HOUSE, GHOSTLY, HOUSE_IR_SOLID, HOUSE_SCARES, HOUSE_TAKE_SECONDS, camOf, carriedHouseScare, carriedScenePrompt, carriedSetPrompt, houseExitLine, houseLightOf, houseNight, houseTimes, placeCamera, houseRoom, houseScare, houseScarePrompt, houseScenePrompt, houseSetPrompt, houseWriterBrief, isPorch, keptHouseOf, porchTakePlate, parseHouseScare, playedSeconds, roomImg, roomPrompt, roomToDraw, thingImg, withRoom, withThing, type HouseNight, type HouseScare, type KeptHouse } from "./house-cam";
import { houseTakeSeconds } from "./footage-options";
import { oneTakeClock } from "./footage-film";
import { mirrorRender } from "./object-storage.server";
import { ROOM_LEVEL, jumpLevel, TAKE_REF, TAKE_ROOM_LUFS, betterRoll, glimpseLine, glimpseShortOn, houseGlimpsePrompt, rollFaulty } from "./take";
import { levelFilm } from "./film-loudness.server";
import { AVATAR_BY_ID } from "./avatars";
import { dressedInWater } from "./story-picture";
import { capLength, reworkJump, castRollLook, castSeenSpan, cutsIn, rushAt, drawClothed, drawPicture, mustDress, type DressTry, type RollTry, heard, imageRef, inTheAir, keepRoll, renders, rerolls, rollTake, roomTake, secondsOf, sizeOf, stamp, wordsIn } from "./take.server";
import { checkpointJob } from "./ugc-ad-pipeline.server";
import { withStopPoint } from "./stop-point";
import { cutsBeforeRush, jumpClock, type Fear } from "./scare-dial";
import { jumpPostOn, type JumpRecord } from "./jump-rework";
import { castHeld, castPictured, castRecord, castWords, cleanFootageCast, figureSaid, placeLightWords, stockPortrait, withFigure, type CastCheck, type FootageCast } from "./footage-cast";
import { castSignature, irSignature, poseFrom, type FigurePose } from "./figure-pose";

/** What a house take's record carries its house under — and how the newest one is found. */
export const HOUSE_NEEDLE = '"house":{"v":1';

/** THE SHOP'S HOUSE, as its newest house take left it — null when it has none yet. (The three newest are read,
 *  in case the newest was cut short before it could say.) */
export async function keptHouseFor(shopId: string): Promise<KeptHouse | null> {
  const rows = await db.asset.findMany({ where: { shopId, type: "VIDEO_AD", metaJson: { contains: HOUSE_NEEDLE } }, orderBy: { createdAt: "desc" }, take: 3, select: { metaJson: true } });
  for (const r of rows) {
    let house: KeptHouse | null = null;
    try { house = keptHouseOf((JSON.parse(r.metaJson || "{}") as { house?: unknown }).house); } catch { house = null; }
    if (house) return house;
  }
  return null;
}

export type HouseTakeOptions = {
  shopId: string;
  /** a ready-made house scare (house-cam.ts → HOUSE_SCARES)… */
  scareKey?: string;
  /** …or the member's own idea, in a line, and the room it happens in */
  idea?: string;
  /** the member's idea as they typed it, read only for where it says somebody stops (stop-point.ts) — a film's moment has its scare written already */
  stopIdea?: string;
  /** false: this moment does not end at the idea's stop-point (a film's moment whose own line does not name it, or has
   *  the figure leave — stop-point.ts → stopsHere). Unset: it does, as one take always has. */
  stopHere?: boolean;
  room?: string;
  /** the card the member's words started from (they changed its words in the builder's box) — its direction is
   *  where the writer starts */
  from?: string;
  /** THE TITLE THE MEMBER REVIEWED (a film that fell back to one take): the piece keeps it, not the writer's own */
  title?: string;
  /** ONE TAKE: the finished file is never longer than this many seconds (footage-options.ts → ONE_TAKE_MOST) —
   *  measured after it is dressed, and cut to it */
  most?: number;
  /** the time-lapse setting (unset: the scare's own) */
  lapse?: boolean;
  /** night vision (unset: on) */
  ir?: boolean;
  /** ONE TAKE: the date ("YYYY-MM-DD") and time ("HH:MM") the camera prints, as the member picked them */
  date?: string;
  time?: string;
  section?: string;
  jobId?: string;
  resume?: { ckScare?: string; ckHouse?: string; ckSet?: string; ckScene?: string; ckRoll?: string; ckRaw?: string; ckHost?: string; ckSpoke?: string; ckCut?: string; ckCarried?: string };
  /* ---- A FILM'S MOMENT (footage-film.server.ts) asks for these; one take leaves every one of them unset ---- */
  /** the moment's scare, already written (house-cam.ts → parseHouseScare / parseHouseTrace with a film's shape) */
  scare?: HouseScare & { title: string };
  /** how long the moment is, 5–15 (unset: HOUSE_TAKE_SECONDS) — a house film's part (footage-options.ts → houseParts) */
  seconds?: number;
  /** THE TIME OF DAY (footage-options.ts): by day and at dusk the room in colour by its own light; unset: night */
  tod?: string;
  /** the camera's own name on screen, as the member typed it (unset: the house's CAM n) */
  camName?: string;
  /** THE CLOCK ITS CARD SAYS ("NIGHT 2 · 3:07 AM" → the second night, 03:07 — footage-film.ts → footageClocks),
   *  printed instead of the house's own night going on; the house's night stays where it was */
  clock?: HouseClock;
  /** the picture the film's thing was first drawn in: the same one walks into every moment */
  thingPic?: string;
  /** A MOMENT THAT GOES ON FROM THE LAST (FOOTAGE_CARRY): the last frame of the clip before it, in the same room with
   *  the thing in it — its first frame is drawn from that, a few seconds later, and nothing walks in again */
  carry?: string;
  /** WHO'S IN IT (2026-12-12): the one cast as the thing, as the job carries it (footage-cast.ts → castJob) — one take:
   *  the scare is written around them and their portrait is the thing's picture (a film's moment comes with both) */
  cast?: unknown;
  /** draw on the strongest picture model at 2K, the everyday one behind it */
  best?: boolean;
  /** A FILM'S ONE CAST (footage-cast.ts → castPictured), its scare already written around them: when their portrait is
   *  the thing's picture, the scene is looked at for them (light, likeness, pose, signature) and so is the finished
   *  clip — recorded per moment as a handheld film's are (2026-12-13, "Home Late": a house film's moments had none) */
  castFig?: FootageCast | null;
  /** THE SCARY METER AND THE JUMPSCARE (scare-dial.ts): told to the take; the jump also stings the sound */
  fear?: Fear;
  /** ITS ENCODES IN TURN (a film's moments roll side by side since 2026-12-13): the room's sound, the camera's look, the
   *  level — each waits for every other job's (ffmpeg-turn.ts; the server has 2 GB). Unset: at once, as one take always has. */
  turn?: <T>(run: () => Promise<T>) => Promise<T>;
  /** how many more rolls this moment may have (unset: TAKE_REROLLS), and a word when one is spent */
  rerolls?: () => number;
  onReroll?: () => void;
};

export type MadeHouseTake = {
  /** the scene's cast looks — light, likeness (admin record) */
  castCheck?: CastCheck[];
  /** seconds each step took: pictures, roll, sound, dress (admin record — as take.server.ts → MadeTake.steps) */
  steps?: Record<string, number>;
  /** every try at its roll: host, seconds, failed or not (take.server.ts → RollTry) */
  rollLog?: Array<RollTry & { again?: string; jump?: JumpRecord }>;
  /** how the figure is in it: "there" (it goes on from the last), "arrives", and ", leaves" when the words walk it out */
  figure?: string;
  /** the words its pictures were drawn from (the room as the take finds it, and the scene) — admin record */
  prompts?: { set?: string; scene?: string };
  /** the finished file on the renders disk, and the take as the engine made it */
  outName: string;
  rawName: string;
  dressed: boolean;
  /** every try at the camera's look (take.server.ts → DressTry; meta.dress) */
  dressTries: DressTry[];
  scare: HouseScare & { title: string };
  /** the house as it stands after this take — the next take starts from it */
  house: KeptHouse;
  cam: string;
  clock: HouseClock;
  lapse: TimeLapse | null;
  ir: boolean;
  /** how long it plays */
  seconds: number;
  set: string;
  scene: string;
  host: string;
  rolls: number;
  spoke: Array<{ at: number; text: string }> | null;
  direction: string;
};

/** THE PICTURES OF A HOUSE TAKE — its scare, its room (drawn now if the house has not got it), the room as the
 *  take finds it, and the scene it arrives at — with the house as it stands after them. Steps 1–4 of a take;
 *  nothing here is the take itself. */
export async function houseTakePictures(o: HouseTakeOptions & { house: KeptHouse | null }, ckpt: (patch: Record<string, unknown>) => Promise<void>): Promise<{ scare: HouseScare & { title: string }; house: KeptHouse; cam: string; set: string; scene: string; carried: boolean; castCheck: CastCheck[]; prompts: { set?: string; scene?: string } }> {
  const base = (process.env.SHOPIFY_APP_URL || "").replace(/\/$/, "");
  const resume = o.resume || {};
  const ir = o.ir !== false;
  fs.mkdirSync(renders(), { recursive: true });
  // (one take draws on the everyday picture model, as it always has; A FILM draws on the strongest at 2K with that
  //  one behind it — take.server.ts → drawPicture; the owner, 2026-11-25: "upgrade the best image possible")
  const draw = async (prompt: string, refs: string[]): Promise<string> =>
    drawPicture({ prompt, ...(refs.length ? { image_input: refs.map((r) => imageRef(base, r)) } : {}), aspect_ratio: "16:9", output_format: "jpg" }, !!o.best);
  // (…and a picture somebody is in — the room as the take finds it, somebody asleep in it; the scene, the thing where it
  //  stops — is drawn CLOTHED, 2026-11-25: its words dressed where they put somebody in water, the picture looked at,
  //  drawn again clothes first, dressed by one edit — take.server.ts → drawClothed. The empty room needs nothing.)
  const castChecks: CastCheck[] = [];
  const prompts: { set?: string; scene?: string } = {};
  const drawDressed = async (prompt: string, refs: string[], what: string, castIn = false, cast: FootageCast | null = null, backView = false, pose: FigurePose | null = null, signature = ""): Promise<string> =>
    // (somebody CAST in it: drawn on the strongest model, and looked at once for a figure that is lit by its portrait rather
    //  than the room — 2026-12-13, "they read as pasted in")
    drawClothed({ prompt: dressedInWater(prompt), ...(refs.length ? { image_input: refs.map((r) => imageRef(base, r)) } : {}), aspect_ratio: "16:9", output_format: "jpg" }, !!o.best || castIn, `[house-take] ${what}:`, { castIn, cast, record: (c) => castChecks.push(c), seen: { look: "house", ir }, ...(backView ? { backView: true } : {}), ...(pose ? { pose } : {}), ...(signature ? { signature } : {}) });

  // 1) the scare
  let scare: HouseScare & { title: string; /** a random cast the writer found no figure for */ uncast?: true };
  const cast = o.scare ? null : cleanFootageCast(o.cast);
  // (somebody cast: a ready-made scare is where the writer starts, around them)
  // (THE MEMBER'S OWN WORDS BEAT A CARD KEY, 2026-12-13 — the bedroom clip: typed words, filmed as "Over the bed")
  const typed = !!String(o.idea || "").trim();
  const ready = cast || typed ? undefined : houseScare(o.scareKey);
  if (resume.ckScare) scare = JSON.parse(resume.ckScare);
  // (a film's moment arrives written)
  else if (o.scare) scare = o.scare;
  else if (ready) scare = { ...ready, title: ready.name };
  else {
    // (the card their words started from — a written scare's starting point, and what a failed writer falls back to)
    const from = houseScare(o.from || (cast && !typed ? o.scareKey : undefined));
    const room = houseRoom(o.room) || (from ? houseRoom(from.room) : undefined) || houseRoom("living");
    let written: (HouseScare & { title: string; uncast?: true }) | null = null;
    // (their own words: asked TWICE — and never a card filmed in their place)
    for (let ask = 0; ask < (typed ? 2 : 1) && !written; ask++) try {
      if (room) {
        const said = await anthropicText(houseWriterBrief(o.idea || (cast && from ? from.premise : ""), room, from, cast, o.tod), {
          maxTokens: 1200,
          jsonSchema: (cast?.surprise ? withFigure : <S,>(s: S): S => s)({ name: "house_take", schema: { type: "object", additionalProperties: false, required: ["title", "who", "thing", "set", "door", "stands", "waits", "acts", "sound"], properties: { title: { type: "string" }, who: { type: "string", enum: ["he", "she", "it"] }, thing: { type: "string" }, set: { type: "string" }, door: { type: "string" }, stands: { type: "string" }, waits: { type: "string" }, acts: { type: "string" }, sound: { type: "string" } } } }),
        });
        written = parseHouseScare(said, room.key);
        // (SURPRISE ME: the idea has no figure — nobody is cast)
        if (written && cast?.surprise && !figureSaid(said)) written = { ...written, uncast: true };
      }
    } catch (e) { console.error(`[house-take] the writer did not answer — a ready-made scare is used: ${e instanceof Error ? e.message.slice(0, 140) : e}`); }
    if (!written && typed && !from) throw new Error("[house-take] the writer would not write the member's own idea, twice — no card is filmed in its place");
    const fallback = from || HOUSE_SCARES[0];
    scare = written || { ...fallback, title: fallback.name };
    // (the one cast: drawn from their portrait — "the second reference image" — and never kept as the house's own)
    if (castPictured(cast) && !scare.uncast) scare = { ...scare, thing: { key: "", first: scare.thing.first, again: `${scare.thing.first.replace(/^(a|an)\s+/i, "the ")} from the second reference image` } };
  }
  await ckpt({ ckScare: JSON.stringify(scare) });

  // 2) the room: kept, or drawn now and kept (the house's first from words; any other FROM the first)
  let house: KeptHouse = (resume.ckHouse ? keptHouseOf(resume.ckHouse) : null) || o.house || EMPTY_HOUSE;
  // THE PORCH'S OWN PICTURE (round 4, 2026-12-13 — the doorbell's Where): a stock porch is its approved picture, by this
  // light (house-cam.ts → porchTakePlate); a member's own is THEIR picture, read off THIS shop's porches
  // (porch.server.ts) — never drawn from words, never kept as the house's room
  const ownPic = isPorch(scare.room) && !porchTakePlate(scare.room) ? (await import("./porch.server")).ownPorchPic(o.shopId, scare.room) : undefined;
  const porchPic = porchTakePlate(scare.room, o.tod) || ownPic;
  const plan = porchPic ? null : roomToDraw(house, scare.room);
  const room = houseRoom(scare.room);
  if (plan && room) {
    house = withRoom(house, room.key, await draw(roomPrompt(room, plan.first), plan.from ? [plan.from] : []));
    await ckpt({ ckHouse: JSON.stringify(house) });
  }
  const roomPic = porchPic || roomImg(house, scare.room);
  if (!roomPic) throw new Error("[house-take] the room could not be drawn");
  const cam = o.camName || placeCamera(scare.room)?.camName || camOf(house, scare.room);

  // 3) the room as the take finds it — or, A MOMENT THAT GOES ON FROM THE LAST, the last frame of the clip before it a
  //    few seconds later (the thing has not moved back); a carry that will not draw is the room as it always is
  let set = resume.ckSet || "";
  let carried = !!set && resume.ckCarried === "1";
  if (!set && o.carry && o.thingPic) {
    try {
      prompts.set = carriedSetPrompt({ room: scare.room }, { ir, tod: o.tod });
      set = await drawDressed(prompts.set, [o.carry], "the moment it goes on from");
      carried = true;
      await ckpt({ ckSet: set, ckCarried: "1" });
    } catch (e) { console.error(`[house-take] the moment could not go on from the last — its room is drawn as it is: ${e instanceof Error ? e.message.slice(0, 140) : e}`); }
  }
  if (!set) {
    // (a stock porch's picture is already in this light; a member's photo is turned to the doorbell's)
    const p = houseSetPrompt(scare, { ir, tod: o.tod, ...(porchPic ? { plate: ownPic ? "photo" as const : "lit" as const } : {}) });
    if (p) prompts.set = p;
    // (only the room's lamp, with nothing added to it, has nobody to look at)
    set = p ? (scare.set.trim() ? await drawDressed(p, [roomPic], "the room as the take finds it") : await draw(p, [roomPic])) : roomPic;
    await ckpt({ ckSet: set });
  }

  // 4) the scene it arrives at — with the thing the house has already seen, when it has (a film's thing is the
  //    film's own: the picture it was first drawn in is handed in, and the house does not keep it)
  const castPic = o.scare || scare.uncast ? "" : castPictured(cleanFootageCast(o.cast))?.pic || "";
  const known = o.thingPic || castPic || thingImg(house, scare.thing.key);
  let scene = resume.ckScene || "";
  if (!scene) {
    // (WHO'S IN IT: the one cast is held to their own portrait — never made more monstrous)
    // (…and a CHILD cast is never drawn from a photo: their own words, word for word — footage-cast.ts → castWords)
    const castNow = o.scare || scare.uncast ? null : cleanFootageCast(o.cast);
    // (HOW THEY STAND OR FACE: the scene's own words — figure-pose.ts — never the portrait's pose)
    // (A FILM'S ONE CAST — their portrait is the thing's picture: held to it, and looked at, as a one take's is)
    const figCast = !castNow && o.castFig && known && known === o.castFig.pic ? o.castFig : null;
    const theirs = !!known && (known === castPic || !!figCast);
    const pose = theirs ? poseFrom(scare.scene, scare.beats[0], o.stopIdea ?? o.idea) : null;
    const held = theirs ? ` ${castHeld("the second reference image", placeLightWords({ camera: "house", tod: o.tod, ir }), pose)}` : castNow && !castPictured(castNow) ? ` WHO IT IS — exactly this, word for word: ${castWords(castNow)}.` : "";
    const sig = figCast ? castSignature(AVATAR_BY_ID[figCast.id]?.continuity, !!pose?.hidesFace) : "";
    // (IN INFRARED NOBODY GLOWS unless the idea asks for a ghost — house-cam.ts → HOUSE_IR_SOLID)
    const solid = houseLightOf({ ir, tod: o.tod }) === "ir" && !GHOSTLY.test(String(o.stopIdea ?? o.idea ?? "")) ? ` ${HOUSE_IR_SOLID}` : "";
    prompts.scene = (carried && known ? carriedScenePrompt(scare, { ir, tod: o.tod }) : houseScenePrompt(scare, { kept: !!known, ir, tod: o.tod })) + held + (sig ? ` ${sig}` : "") + solid;
    // (in infrared the still is LOOKED at only for what black-and-white can show — figure-pose.ts → irSignature)
    scene = await drawDressed(prompts.scene, known ? [set, known] : [set], "the scene", !!castNow || !!figCast, castNow || figCast, !!pose?.hidesFace, pose, houseLightOf({ ir, tod: o.tod }) === "ir" ? irSignature(sig) : sig);
    await ckpt({ ckScene: scene });
  }
  if (!known && scare.thing.key) {
    house = withThing(house, scare.thing.key, scene);
    await ckpt({ ckHouse: JSON.stringify(house) });
  }
  return { scare, house, cam, set, scene, carried, castCheck: castChecks, prompts };
}

/** MAKE ONE — everything but the database: the house comes in (null: a shop with none yet) and goes out as it
 *  now stands; every step is checkpointed through `ckpt`, so a stopped job resumes where it was. */
export async function makeHouseTake(o: HouseTakeOptions & { house: KeptHouse | null }, ckpt: (patch: Record<string, unknown>) => Promise<void>): Promise<MadeHouseTake> {
  const base = (process.env.SHOPIFY_APP_URL || "").replace(/\/$/, "");
  const resume = o.resume || {};
  const ir = o.ir !== false;
  const dir = renders();
  const turn = o.turn || (<T>(run: () => Promise<T>): Promise<T> => run());
  // (THE CLOCK — each step's seconds, as a handheld take's: take.server.ts → MadeTake.steps)
  const steps: Record<string, number> = {};
  let lap = Date.now();
  const clock = (step: string) => { const now = Date.now(); steps[step] = Math.round((now - lap) / 100) / 10; lap = now; };
  const rollLog: Array<RollTry & { again?: string; jump?: JumpRecord }> = [];
  const pictures = await houseTakePictures(o, ckpt);
  clock("pictures");
  const { cam, set, scene } = pictures;
  // (a moment that goes on from the last is directed from where the thing already is: nothing walks in again)
  const scare = pictures.carried ? carriedHouseScare(pictures.scare) : pictures.scare;
  let house = pictures.house;

  // 5) the take — and no words: listened to, rolled once more if the engine spoke
  let rawName = resume.ckRaw && fs.existsSync(path.join(dir, resume.ckRaw)) ? resume.ckRaw : "";
  // (the host a kept roll came from is kept with it — ckHost — so a take resumed after its roll still says where)
  let host = (rawName && resume.ckHost) || "";
  let rolls = 0;
  // (where the idea says the figure stops is where it ends — stop-point.ts)
  // (…its exit ON A CLOCK, and nobody glowing in the infrared unless the idea asks for a ghost — house-cam.ts)
  const ghost = GHOSTLY.test(String(o.stopIdea ?? o.idea ?? ""));
  // (THE SHORT GLIMPSE — take.ts → houseGlimpsePrompt: a figure that leans out and is gone, never a jumpscare, is rolled on a
  //  short direction that ENDS on the empty room it starts on, carried in its own words — no picture rides with an end frame)
  const houseGlimpse = !pictures.carried && !o.fear?.jump && glimpseShortOn() && glimpseLine(o.stopIdea ?? o.idea, ...scare.beats);
  const glimpseLooks = o.castFig ? castWords(o.castFig) : scare.thing.first;
  const glimpseDirection = () => houseGlimpsePrompt(scare, { ir, ...(o.tod ? { tod: o.tod } : {}), looks: glimpseLooks, seconds: houseTakeSeconds(o, HOUSE_TAKE_SECONDS), solid: houseLightOf({ ir, tod: o.tod }) === "ir" && !ghost });
  // (WHO THEY ARE, said in the take too — the cast figure's signature, as a hand-held take says it: "The Back Door")
  const houseKeeps = o.castFig ? castSignature(AVATAR_BY_ID[o.castFig.id]?.continuity) : "";
  const direction = (ref: string) => houseGlimpse ? glimpseDirection() : houseScarePrompt({ ...scare, beats: o.stopHere === false ? scare.beats : withStopPoint(scare.beats, o.stopIdea ?? o.idea) }, ref, { ir, tod: o.tod, seconds: houseTakeSeconds(o, HOUSE_TAKE_SECONDS), ...(ghost ? { ghost } : {}), ...(o.fear ? { fear: o.fear } : {}), ...(houseKeeps ? { keeps: houseKeeps } : {}) });
  // (fifteen seconds — the walk-in's own length; a film's moment may ask for fewer, never under ten)
  // (a film's part may be as short as HOUSE_PART_MIN — four cameras sharing twenty seconds: footage-options.ts)
  // (ONE TAKE — `most`: never longer than the one take's rule, whatever the walk-in's own length; 2026-12-13)
  const seconds = houseTakeSeconds(o, HOUSE_TAKE_SECONDS);
  // (a roll this job asked for before it was stopped is waited for, not asked for again — take.server.ts → rollTake)
  const flying = inTheAir(rawName ? undefined : resume.ckRoll, ckpt);
  const roll = async (): Promise<string> => {
    const rolled = await rollTake({ ...flying(), onTry: (t) => { rollLog.push(t); }, first: imageRef(base, set), scene: imageRef(base, scene), direction, aspect: "16:9", seconds, ...(houseGlimpse ? { last: imageRef(base, set) } : {}) });
    host = rolled.host; rolls++;
    return keepRoll(rolled.url);
  };
  // (how many more rolls: TAKE_REROLLS — or what a film allows this moment, from the few it has for all of them)
  const more = o.rerolls ?? rerolls;
  let spoke: Array<{ at: number; text: string }> | null = resume.ckSpoke ? JSON.parse(resume.ckSpoke) : null;
  // (and A CUT — a camera screwed to the wall never cuts: a roll that does is rolled again in the same one extra roll,
  //  the better kept — take.ts → betterRoll. Never trimmed: the house's clock runs from the take's first frame)
  const said = (s: typeof spoke) => (s === null ? null : wordsIn(s));
  let cuts: number[] = [];
  if (!rawName) {
    rawName = await roll();
    await ckpt({ ckRaw: rawName, ckHost: host });
    spoke = await heard(base, rawName);
    // (a jumpscare's own rush is never a cut — scare-dial.ts → cutsBeforeRush)
    const rushFree = (c: number[]) => cutsBeforeRush(c, houseTakeSeconds(o, HOUSE_TAKE_SECONDS), { jump: !!o.fear?.jump, camera: "house" });
    cuts = rushFree(await cutsIn(path.join(dir, rawName)));
    for (let again = 0; again < more() && rollFaulty({ cuts: cuts.length, words: said(spoke) }, true); again++) {
      console.log(`[house-take] ${cuts.length ? `the take cuts (at ${cuts.join("s, ")}s)` : `the engine spoke (${wordsIn(spoke)} words)`} — rolled again`);
      // (WHY it rolled again, on the record — the house had none: 2026-12-13, "Back Door, 1:12 AM" rolled twice, both ok)
      { const l = rollLog[rollLog.length - 1]; if (l) l.again = cuts.length ? `it cut at ${cuts.join("s, ")}s` : `the engine spoke ${wordsIn(spoke)} words: ${(spoke || []).map((s) => s.text).join(" / ").slice(0, 120)}`; }
      o.onReroll?.();
      try {
        const next = await roll();
        const nextSpoke = await heard(base, next);
        const nextCuts = rushFree(await cutsIn(path.join(dir, next)));
        if (betterRoll({ cuts: nextCuts.length, words: said(nextSpoke) }, { cuts: cuts.length, words: said(spoke) }, true)) { rawName = next; spoke = nextSpoke; cuts = nextCuts; await ckpt({ ckRaw: rawName }); }
      } catch (e) { console.error(`[house-take] the second roll failed — the first is kept: ${e instanceof Error ? e.message.slice(0, 140) : e}`); break; }
    }
    await ckpt({ ckSpoke: JSON.stringify(spoke) });
  }
  clock("roll");

  // 6) the room's own sound
  const roomed = await turn(() => roomTake(rawName));
  const soundName = roomed || rawName;
  clock("sound");

  // 7) the camera: its clock — the house's night, running on — night vision, and the time-lapse when it is on
  const soundPath = path.join(dir, soundName);
  const rawSeconds = (await secondsOf(soundPath)) || seconds;
  const lapse = (o.lapse ?? scare.lapseOn) ? timeLapseOf(scare.lapse, rawSeconds) : null;
  let cut: { clock: HouseClock; night: HouseNight | null };
  if (resume.ckCut) cut = JSON.parse(resume.ckCut);
  // (A FILM'S MOMENT prints the clock its card says, and the house's own night stays where it was — the film's
  //  nights are the film's, and the next take of the house picks its own night up again)
  else if (o.clock) cut = { clock: o.clock, night: house.night };
  else {
    const now = new Date();
    cut = houseNight({ prev: house.night, seconds: rawSeconds, lapse, today: camDate(now.getUTCFullYear(), now.getUTCMonth() + 1, now.getUTCDate()), seed: parseInt(stamp().slice(-6), 16) });
    await ckpt({ ckCut: JSON.stringify(cut) });
  }
  // (one take: the date and time the member picked print instead — a film's moment arrives with its own clock)
  // (…and THE TIME OF DAY's hour when no time was typed — footage-film.ts → oneTakeClock)
  cut = { ...cut, clock: oneTakeClock(cut.clock, o) };
  house = { ...house, night: cut.night };
  const size = await sizeOf(soundPath);
  // (never shipped undressed: mustDress fails the job — and gives the tokens back — when the look will not render)
  const dressTries: DressTry[] = [];
  // (the sting where the clip's own rush starts — take.server.ts → rushAt; the clock's second when none is clear)
  const stingAt = o.fear?.jump ? await rushAt(soundPath, jumpClock(houseTakeSeconds(o, HOUSE_TAKE_SECONDS), { camera: "house" }).at) : null;
  // (THE JUMPSCARE REWORKED before the dress — the camera's clock keeps running over the held face: jump-rework.ts)
  const jumpRe = stingAt != null && jumpPostOn(process.env.JUMP_POST) ? await turn(() => reworkJump(soundPath, { rushFrom: stingAt, clockAt: jumpClock(houseTakeSeconds(o, HOUSE_TAKE_SECONDS), { camera: "house" }).at, look: "house" })) : null;
  if (jumpRe) { const l = rollLog[rollLog.length - 1]; if (l) l.jump = jumpRe.record; }
  const dressed = await turn(() => mustDress(jumpRe?.path || soundPath, { look: placeCamera(scare.room)?.look || "house", w: size.w || 1280, h: size.h || 720, clock: cut.clock, timelapse: lapse, seconds: rawSeconds, camName: cam, ir, ...(stingAt != null ? { sting: stingAt } : {}) }, dressTries, { onTry: (t) => ckpt({ ckDress: JSON.stringify(t) }) }));
  const finished = path.basename(dressed || soundPath);
  const outName = o.most ? await turn(() => capLength(finished, o.most as number)) : finished;
  const outPath = path.join(dir, outName);
  if (outName !== rawName) { try { await mirrorRender(outName, fs.readFileSync(outPath)); } catch { /* non-fatal */ } }
  if (dressed && roomed) fs.rmSync(path.join(dir, roomed), { force: true });
  if (dressed && jumpRe && dressed !== jumpRe.path) fs.rmSync(jumpRe.path, { force: true });
  // (THE ROOM ALONE, levelled as a handheld take with nobody speaking is — TAKE_ROOM_LUFS, its peaks held under the
  //  limiter: 2026-12-13, "Home Late" peaked at -1.3 dB. A film's join is levelled again — footage-film.server.ts)
  //  (levelFilm's own runner takes its turn — it is never wrapped in one: ffmpeg-turn.ts)
  if (outName !== rawName) { try { await levelFilm(outPath, TAKE_ROOM_LUFS, stingAt != null ? jumpLevel(Math.min(stingAt, jumpClock(houseTakeSeconds(o, HOUSE_TAKE_SECONDS), { camera: "house" }).at)) : ROOM_LEVEL); await mirrorRender(outName, fs.readFileSync(outPath)); } catch { /* left as it was */ } }
  clock("dress");
  // (THE FINISHED CLIP, looked at once for the one cast — likeness, signature, lit by the room: recorded, never rolled
  //  again. Where they stand: the arrival's second and one more; a moment that goes on from the last, its middle)
  const castCheck = [...pictures.castCheck];
  const fig = o.castFig && o.thingPic && o.thingPic === o.castFig.pic ? o.castFig : null;
  if (fig && stockPortrait(fig)) {
    const t = houseTimes(seconds);
    const c = await castRollLook(path.join(dir, rawName), stockPortrait(fig) as string, castSignature(AVATAR_BY_ID[fig.id]?.continuity) || fig.look, base, { at: pictures.carried ? seconds / 2 : t.arrive + 1, lit: true, ...(houseLightOf({ ir, tod: o.tod }) === "ir" ? { ir: true } : {}) });
    if (c) castCheck.push(c);
    // (a short glimpse sampled across the clip: how long they are seen — take.server.ts → castSeenSpan)
    if (houseGlimpse) { const s = await castSeenSpan(path.join(dir, rawName), stockPortrait(fig) as string, castSignature(AVATAR_BY_ID[fig.id]?.continuity) || fig.look, base); if (s && !s.seenS && c?.same) s.seenContradicts = true; if (s) castCheck.push(s); }
    clock("look");
  }
  const exits = !!houseExitLine(scare.beats, seconds);
  const figure = houseGlimpse ? "arrives, leaves" : `${pictures.carried ? "there" : "arrives"}${exits ? ", leaves" : ""}`;

  return {
    outName, rawName, dressed: !!dressed, dressTries, scare, house, cam, clock: cut.clock, lapse, ir,
    seconds: Math.round(playedSeconds(rawSeconds, lapse) * 100) / 100,
    set, scene, host, rolls, spoke, ...(cuts.length ? { cuts } : {}), direction: direction(TAKE_REF.replicate), castCheck,
    steps, ...(rollLog.length ? { rollLog } : {}), figure, prompts: pictures.prompts,
  };
}

/** Make one house-camera take for a shop. Returns the new piece's id. */
export async function generateHouseTake(opts: HouseTakeOptions): Promise<string> {
  const ckpt = async (patch: Record<string, unknown>) => { if (opts.jobId) await checkpointJob(opts.jobId, patch); };
  const m = await makeHouseTake({ ...opts, house: await keptHouseFor(opts.shopId) }, ckpt);
  const roomName = houseRoom(m.scare.room)?.name || "Room";
  const asset = await db.asset.create({
    data: {
      shopId: opts.shopId,
      type: "VIDEO_AD",
      status: "PENDING",
      title: `Found Footage — ${String(opts.title || m.scare.title || "House camera").slice(0, 44)} · ${m.cam}`,
      bodyJson: JSON.stringify({ style: "TAKE", videoUrl: `/renders/${m.outName}`, prompt: opts.idea || m.scare.title || "", script: "" }),
      metaJson: JSON.stringify({
        kind: "take", template: "foundfootage", section: opts.section || "creator", aspect: "16:9", seconds: m.seconds,
        // the job that made it (what waits for "my piece" asks for exactly this)
        ...(opts.jobId ? { jobId: opts.jobId } : {}),
        // what it was made from, so a take can be looked into (and rolled again) later
        take: { ...(m.scare.key !== "own" ? { idea: m.scare.key } : {}), ...(opts.from && opts.idea ? { from: opts.from } : {}), camera: "house", dressed: m.dressed, host: m.host, rolls: m.rolls, room: m.scare.room, roomName, ...castRecord((m.scare as { uncast?: true }).uncast ? null : opts.cast), cam: m.cam, set: m.set, still: m.scene, raw: `/renders/${m.rawName}`, ir: m.ir, lapse: m.lapse, clock: m.clock, direction: m.direction.slice(0, 2400) },
        // (every try at the camera's look — take.server.ts → DressTry)
        dress: m.dressTries,
        // THE HOUSE as it now stands — its rooms, the things seen in it, its night: the next house take starts here
        house: m.house,
        // nobody is filming: nothing is laid on
        lines: null,
        voice: { lines: [], dropped: [], fixed: true },
        // (the scene's cast looks — light, likeness — admin only)
        ...(m.castCheck?.length ? { castCheck: m.castCheck } : {}),
        // (…and its steps' seconds, every try at its roll, how the figure is in it, and its pictures' words — admin only)
        ...(m.steps ? { steps: m.steps } : {}), ...(m.rollLog?.length ? { rollLog: m.rollLog } : {}), ...(m.figure ? { figure: m.figure } : {}), ...(m.prompts ? { prompts: m.prompts } : {}),
        // what the listening model heard in the take AS THE ENGINE MADE IT — it is given no words, so this
        // should be empty (null = it could not be heard)
        spoke: m.spoke,
      }),
    },
  });
  return asset.id;
}
