/* A FOUND-FOOTAGE FILM, MADE — several moments from one camera, a card before each, start to Archive.
 *
 * What it is and why: footage-film.ts (the outline a member sees and edits, the build, the direction, the pictures'
 * wording, the clocks, the cards, the join). The owner, 2026-11-25: "Found footage needs redone … It currently
 * appears to pipeline singular events But needs to be more like \"Found Footage\" House cam, Body cam, phone or cam
 * recording, with describe events flow like the others - make it look banging and not limited". This file is the
 * making:
 *
 *   1. THE OUTLINE    the one the member approved (cleaned again: it is never trusted), else written now from their
 *                     idea. A writer that fails twice → ONE take of their idea, made the way one take always is
 *                     (take.server.ts / house-take.server.ts) — a job is never lost for want of an outline.
 *   2. THE DIRECTION  one writer call turns every line into its take's parts; each is checked by one take's own
 *                     rules, the moments that fail are asked for ONCE more, and one that still fails is left out. A
 *                     film needs two: fewer → the one take, as above.
 *   3. THE PICTURES   handheld and worn cameras: the first moment's scene from words; the thing's payoff FROM it;
 *                     every other scene from those; each moment's way in from its own scene — on the strongest
 *                     picture model at 2K, the everyday one behind it ("upgrade the best image possible"). A house
 *                     camera draws from the kept house, as its takes always have.
 *   4. THE TAKES      every moment is one continuous roll made by ONE take's own maker (makeTake / makeHouseTake:
 *                     the roll, the listening and the looking, the roll again, the cut cut off, the voice, the
 *                     camera). Handheld moments roll THREE at a time and are encoded one at a time (the server has
 *                     2 GB); a house camera's go one after another — its house is kept from each to the next. One
 *                     more roll for any moment at most, THREE for the whole film. A moment that will not roll is
 *                     LEFT OUT and the film goes on with what it has.
 *   5. THE CARDS      each moment's "when" on black, in the camera's mono face, at the film's own size and rate.
 *   6. THE JOIN       cards and moments, straight cuts, MEASURED — picture and sound the same length, and the length
 *                     they add up to — or the job fails here and no half-film is shipped. Then the level every film
 *                     plays at (a house camera's is not levelled: nobody speaks, and its room would be turned up
 *                     into hiss).
 *   7. THE PIECE      one VIDEO_AD, `kind: "take"` — so the Archive's footage family, its cover and its labels are
 *                     the ones a take has.
 *
 * RESUME. The job can stop at any point, and a resumed film NEVER pays twice for a roll or a picture it has: the
 * outline and the direction are kept as `ckFo` the moment they exist, and every moment keeps its own record —
 * `ckFm0`, `ckFm1`, … one JSON text each: its two pictures, its roll, what was heard and seen in it, its finished
 * file, or why it was left out — written the moment each exists, one write at a time. `resume` reads them back.
 *
 * NOT YET FILMED: written 2026-11-25 without a roll and without the writer (the local writer has no credit; a roll
 * costs money). What could be run locally was: the cards and the join, with real ffmpeg (tests/footage-film.test.ts). */

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { db } from "../db.server";
import { refundTokens } from "./tokens.server";
import { placeLightWords } from "./footage-cast";
import { castSignature, poseFrom } from "./figure-pose";
import { jumpClock } from "./scare-dial";
import { entranceOf } from "./figure-entrance";
import { AVATAR_BY_ID } from "./avatars";
import { holdThere, stopsHere } from "./stop-point";
import { anthropicText } from "./anthropic.server";
import { cameraLookOf, chosenClocks, footageCounters, handToneOf, straightClocks, type CameraLook, type HouseClock } from "./camera-dress";
import { ffmpegTurn } from "./ffmpeg-turn";
import { streamSeconds } from "./film-join.server";
import { levelFilm } from "./film-loudness.server";
import {
  FOOTAGE_DIRECTED_AT_ONCE, FOOTAGE_OUTLINE_UNREADABLE, FOOTAGE_PART_PIECES, FOOTAGE_REROLLS, FOOTAGE_ROLLS_AT_ONCE, houseChains,
  FOOTAGE_CARDS, FOOTAGE_LEAST_SECONDS, FOOTAGE_ONE_TAKE, oneTakeSeconds, footageOptsOf, shapeMoments, todTime, type FootageOpts, camStamp, cleanFootageOutline, footageCardArgs, footageClocks, footageDirectionBrief, footageDirectionSchema, footageFilmArgs, footageFps, footageFrom, footageIdea,
  footageJoinCheck, footageJoinGraph, footageJoinList, footageJoinParts, footagePartArgs, footageMomentBrief, footageMomentSchema, footageOpensPrompt, footageOutlineBrief, footageOutlineSchema, footageScenePlan,
  footageScenePrompt, momentCount, carriedState, FILMER_MOVES, filmerOut, filmerIsWoman, castOutline, codeDirection, shortChange, parseFootageDirection, parseFootageMoment, parseFootageOutline, undirected, withDirected, directionFaults,
  fallbackKeeps, nightTitle, onNight, porchFilm,
  type DirectedMoment, type FootageDirection, type FootageMoment, type FootageOutline,
} from "./footage-film";
import { HOUSE_LENGTHS, ONE_TAKE_MOST, todOf } from "./footage-options";
/** A house film's moments, a minute at most: a part past it is cut short, and none starts after it. */
const withinMinute = <M extends { seconds: number }>(ms: M[]): M[] => { const max = HOUSE_LENGTHS[HOUSE_LENGTHS.length - 1]; let used = 0; const out: M[] = []; for (const m of ms) { if (used >= max) break; const sec = Math.min(m.seconds, max - used); out.push({ ...m, seconds: sec }); used += sec; } return out; };
import { cleanPov, type HorrorPov } from "./horror-pov";
import { castCarried, castPictured, castRecord, cleanFootageCast, type CastCheck, type FootageCast } from "./footage-cast";
import { footageContinues, footageNightOf, footageNightRecord, footageSeriesFromPayload, footageSeriesOf, latestNight, seriesKeyOf, seriesMeta, type FootageSeries } from "./film-series";
import { houseRoom, isPorch, keptHouseOf, type KeptHouse } from "./house-cam";
import { generateHouseTake, houseTakePictures, keptHouseFor, makeHouseTake } from "./house-take.server";
import { mirrorRender } from "./object-storage.server";
import { overlayFonts } from "./overlay-fonts.server";
import type { VoiceRecord } from "./take.server";
import { ROOM_LEVEL, jumpLevel, TAKE_ROOM_LUFS, FILM_VOICE_MAN, FILM_VOICE_WOMAN, TAKE_REF, filmerShown, glimpseShortOn, isGlimpse, thereFromStart, sameWords, shapeFor, takeShape, type TakeLine } from "./take";
import { footageLastPrompt, lastFrameWanted, POV_TALL_LIGHT } from "./footage-film";
/** THE LAST FRAME OF A ONE TAKE (2026-12-13 — footage-film.ts → footageLastPrompt): on unless FOOTAGE_LAST_FRAME=off */
const lastFrameOn = (): boolean => String(process.env.FOOTAGE_LAST_FRAME || "").trim().toLowerCase() !== "off";
import { camToday, capLength, drawClothed, drawPicture, generateTake, imageRef, makeTake, renders, rerolls, run, stamp, type MadeTake, type TakeDress } from "./take.server";
import { dressedInWater } from "./story-picture";
import { checkpointJob, ffprobeBin, runFfmpeg } from "./ugc-ad-pipeline.server";

/** The writer of a film's outline and direction — the model the films' scripts are written on. */
const WRITER = "claude-sonnet-5";
/** Why a writer's page-facing call did not answer, in words the page can show (and translate). */
export const FOOTAGE_WRITER_BUSY = "The writer didn't answer — try again in a moment.";
export const FOOTAGE_NEEDS_IDEA = "Say what happens, in a few words.";

const short = (e: unknown, n = 160): string => (e instanceof Error ? e.message : String(e)).slice(0, n);
/** WHAT A REJECTED OUTLINE WAS MISSING — sizes only, never the words (the page shows it to the admin: 2026-12-12). */
const halfWritten = (raw: string): string => {
  try {
    const o = JSON.parse(raw || "null") as { place?: unknown; moments?: unknown } | null;
    if (!o || typeof o !== "object") return `no answer, ${raw.length} chars`;
    const m = Array.isArray(o.moments) ? o.moments : [];
    const shape = Object.entries(o as Record<string, unknown>).map(([k, v]) => `${k.slice(0, 16)}:${Array.isArray(v) ? "list" : typeof v}`).slice(0, 8).join(",");
    return `place ${String(o.place ?? "").length} chars, ${m.length} moments, keys ${shape || "none"}, ${raw.length} chars, lines ${m.map((x) => String((x as { line?: unknown } | null)?.line ?? "").length).join("/")}`;
  } catch { return `not JSON, ${raw.length} chars`; }
};

/* ---- THE WRITER, FOR THE PAGE: free, before anything is spent ---- */

/** WRITE THE MOMENTS — a free preview for the page ("describe events flow like the others"): the member's idea, a
 *  camera and how many moments → the outline they will read, edit and approve. `from`: the key of the ready-made
 *  take their words started from. Asked twice at most; throws in words the page can show. */
export async function writeFootageOutline(o: { idea: string; camera: CameraLook; aspect: "9:16" | "16:9"; count: number; from?: string; night?: FootageSeries | null; /** the doorbell's porch: its key ("porch", "porch-stoop" …) — true is the first */ porch?: boolean | string; pov?: HorrorPov; /** HORROR POV, nobody picked (footage-cast.ts → footageNobody) */ nobody?: boolean; cast?: FootageCast | null; /** THE OPTIONS (footage-options.ts): the light, the length, a house's cameras */ opts?: FootageOpts }): Promise<FootageOutline> {
  const idea = String(o.idea || "").replace(/\s+/g, " ").trim();
  // (a NEXT NIGHT starts from no card, and needs no words: the footage so far is its idea — S10c)
  const night = o.night || null;
  const card = night ? undefined : footageFrom(o.from, o.camera);
  if (idea.length < 8 && !card && !night) throw new Error(FOOTAGE_NEEDS_IDEA);
  // (ONE TAKE — footage-mode.ts: one moment asked for, no next night, is one shot; else a film of two or more)
  const n = FOOTAGE_ONE_TAKE && !night && momentCount(o.count) === 1 ? 1 : Math.max(2, momentCount(o.count));
  // (the doorbell's film is the porch's: footage-film.ts → porchFilm)
  const porch: boolean | string = o.camera === "house" && !!o.porch ? (typeof o.porch === "string" ? o.porch : true) : false;
  // (a HORROR POV's place and meter — Phase C — are its writer's to be told, and ride on the outline)
  const pov0 = o.camera === "pov" ? cleanPov(o.pov) : undefined;
  // (POV, NOBODY PICKED — footage-cast.ts → footageNobody: an empty walk; nothing is cast and no thing is written)
  const pov = pov0 && o.nobody ? { ...pov0, nobody: true as const } : pov0;
  const cast = pov?.nobody ? null : cleanFootageCast(o.cast);
  const brief = footageOutlineBrief(night && idea.length < 8 ? "" : idea, o.camera, n, card, night, porch, pov, cast, night ? {} : o.opts);
  // (the moments shaped to the options: one take at its length, or a house's parts in their cameras' rooms, named)
  const shaped = (x: FootageOutline): FootageOutline => (FOOTAGE_ONE_TAKE && !night && o.opts ? { ...x, moments: shapeMoments(x.moments, o.camera, o.opts, porch) } : x);
  // (WHY it failed rides on the error — the maker is the owner's own page while it is being built, and "didn't answer"
  //  three times running told him nothing: 2026-12-12)
  let why = "";
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const raw = await anthropicText(brief, { model: WRITER, maxTokens: 700 + 240 * n, jsonSchema: footageOutlineSchema(n, o.camera === "house", porch, o.opts?.parts?.map((p) => p.room)) });
      const outline = parseFootageOutline(raw, o.camera, shapeFor(o.camera, o.aspect), n, porch, pov);
      // (…and held to its series: the title, the kind, the place and the thing word for word, the cards going on)
      // (WHO'S IN IT: the one cast is THE THING, word for word — whatever the writer wrote)
      if (outline && pov?.nobody) return { ...shaped(outline), thing: "", pov };
      if (outline) return castOutline(night ? onNight(outline, night) : shaped(outline), cast);
      why = `the answer came back half written (${halfWritten(raw)})`;
      console.error(`[footage-film] the outline came back half written (attempt ${attempt + 1})`);
    } catch (e) { why = short(e); console.error(`[footage-film] the outline's writer did not answer (attempt ${attempt + 1}): ${short(e)}`); }
  }
  throw Object.assign(new Error(FOOTAGE_WRITER_BUSY), { why });
}

/** THE NEXT NIGHT OF A PIECE (S10c) — for the builder's ?next=<id> and its every post, read here from the piece's OWN
 *  ROW, never from the page: only this shop's own pieces; and the series always goes on from its LATEST finished piece,
 *  whichever one was named (a stale tab, an older night — a series never forks: film-series.ts → latestNight). Null when
 *  the piece is gone, another shop's, or not found footage that can go on. */
export async function footageNextFor(shopId: string, askedId: unknown): Promise<FootageSeries | null> {
  const id = String(askedId ?? "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 64);
  if (!id || !shopId) return null;
  const pick = { id: true, title: true, metaJson: true, bodyJson: true, status: true, createdAt: true } as const;
  const asked = await db.asset.findFirst({ where: { id, shopId, type: "VIDEO_AD", status: { not: "FAILED" } }, select: pick });
  if (!asked || !footageContinues(asked.metaJson)) return null;
  let from = asked;
  try {
    const others = await db.asset.findMany({
      where: { shopId, type: "VIDEO_AD", status: { not: "FAILED" }, id: { not: asked.id }, metaJson: { contains: `"id":"${seriesKeyOf(asked).replace(/[^A-Za-z0-9_-]/g, "")}"` } },
      orderBy: { createdAt: "desc" }, take: 12, select: pick,
    });
    // (NEWEST FIRST with the named piece IN ITS PLACE — latestNight takes the first finished one it meets. The series'
    //  other pieces are OLDER ones too: put after them all, the latest named — the Archive's own mark — went on from the
    //  night before it, and night 4 was filmed again as a second "episode 3" — review, 2026-11-25)
    from = latestNight(asked, [...others, asked].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()));
  } catch { /* goes on from the piece that was named */ }
  return footageSeriesOf(from);
}

/** ANOTHER TAKE ON THIS MOMENT — a free preview for the page: moment `index` of the outline the member is editing,
 *  written again (`note`: what they asked for). The outline is cleaned first, like anything the page sends. Throws in
 *  words the page can show. */
export async function rewriteFootageMoment(o: { outline: FootageOutline; index: number; note?: string; night?: FootageSeries | null }): Promise<FootageMoment> {
  const outline = cleanFootageOutline(o.outline);
  const i = Math.floor(Number(o.index));
  if (!outline || !(i >= 0 && i < outline.moments.length)) throw new Error(FOOTAGE_OUTLINE_UNREADABLE);
  // (a next night's: read by the action off the piece it goes on from — its first moment goes on from there, S10c)
  const brief = footageMomentBrief(outline, i, o.note, o.night);
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const m = parseFootageMoment(await anthropicText(brief, { model: WRITER, maxTokens: 500, jsonSchema: footageMomentSchema(outline.camera === "house", porchFilm(outline) && outline.moments[0].room) }), outline.camera, i, outline.moments[i]);
      if (m) return m;
    } catch (e) { console.error(`[footage-film] a moment's writer did not answer (attempt ${attempt + 1}): ${short(e)}`); }
  }
  throw new Error(FOOTAGE_WRITER_BUSY);
}

/** THE DIRECTION: the whole film asked for at once; the moments not answered well are asked for ONCE more.
 *  A film of more than FOOTAGE_DIRECTED_AT_ONCE moments is asked for in two halves, side by side — each call is shown
 *  the WHOLE outline and writes its own half — so that no one answer is long enough to run into the request's own
 *  time limit (http-retry.server.ts gives one attempt 120 seconds; eight moments' parts are some four thousand
 *  tokens). */
async function directFootage(outline: FootageOutline, faults?: string[]): Promise<FootageDirection> {
  const all = outline.moments.map((_, i) => i);
  const ask = async (only?: number[]): Promise<FootageDirection> => {
    const raw = await anthropicText(footageDirectionBrief(outline, only), { model: WRITER, maxTokens: 600 + 700 * (only?.length || all.length), jsonSchema: footageDirectionSchema(outline.camera) });
    const d = parseFootageDirection(raw, outline, only);
    // (a refused moment says WHY — the first live film lost all three of its moments with nothing in the log to say why)
    if ((only || all).some((i) => !d[i])) for (const why of directionFaults(raw, outline, only)) { console.error(`[footage-film] refused — ${why}`); faults?.push(why); }
    return d;
  };
  const asked = async (only: number[] | undefined, what: string): Promise<FootageDirection> => {
    try { return await ask(only); }
    catch (e) { console.error(`[footage-film] the direction's writer did not answer ${what}: ${short(e)}`); faults?.push(`the writer did not answer ${what} (${short(e, 80)})`); return all.map(() => null); }
  };
  const half = Math.ceil(all.length / 2);
  const parts: Array<number[] | undefined> = all.length > FOOTAGE_DIRECTED_AT_ONCE ? [all.slice(0, half), all.slice(half)] : [undefined];
  let direction = (await Promise.all(parts.map((only) => asked(only, "the first time")))).reduce(withDirected, all.map(() => null) as FootageDirection);
  const again = undirected(direction);
  if (again.length) {
    console.log(`[footage-film] moment${again.length > 1 ? "s" : ""} ${again.map((i) => i + 1).join(", ")} asked for once more`);
    direction = withDirected(direction, await asked(again, "the second time"));
  }
  return direction;
}

/* ---- THE MAKING ---- */

/** `work` for every item, `atOnce` of them at a time, each started as one before it ends. (`work` never throws:
 *  each moment catches its own failure and is left out.) */
async function inTurns<T>(items: readonly T[], atOnce: number, work: (item: T) => Promise<void>): Promise<void> {
  let next = 0;
  const hand = async () => { while (next < items.length) await work(items[next++]); };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(atOnce, items.length)) }, hand));
}

/** A moment the camera's look would not dress (take.server.ts → mustDress) fails the whole film at once, refunded — it
 *  is never left out and made again as one take (that would roll — and pay for — a new take the same dress then refuses). */
const DRESS_FAILED = /\[NO-RETRY\] the \w+ look would not render/;

/** A moment as it was made — what the piece records of it, and what a resumed job finds in its place. */
type MadeMoment = {
  /** the finished (dressed) file and the take as the engine made it, on the renders disk */
  out: string;
  raw: string;
  dressed: boolean;
  /** the tries at the camera's look, kept only when one did not render (take.server.ts → DressTry) */
  dress?: { variant: string; ok: boolean; ms: number; err?: string }[];
  /** the cast looks made for this moment — its picture's, and its finished clip's (admin record) */
  castCheck?: CastCheck[];
  /** seconds each step took (take.server.ts → MadeTake.steps) */
  steps?: Record<string, number>;
  /** every try at its roll — host, seconds, failed or not, why rolled again (take.server.ts → MadeTake.rollLog) */
  rollLog?: MadeTake["rollLog"];
  /** the zoom that pushed black wedges out of its roll (take.server.ts → wedgesIn) */
  widened?: number;
  /** a house camera's: the words its pictures were drawn from (house-take.server.ts → MadeHouseTake.prompts) */
  prompts?: { set?: string; scene?: string };
  host: string;
  rolls: number;
  cuts?: number[];
  trimmed?: number;
  still: string;
  opens: string | null;
  /** what the one filming says, in the moment's own seconds */
  lines: TakeLine[] | null;
  /** …with each line's voice and manner, and every line dropped and why (take.server.ts → VoiceRecord) */
  voice?: VoiceRecord;
  /** how the cast figure is in it: "there" from the first frame, "arrives", "leaves", or "none" */
  figure?: string;
  spoke: Array<{ at: number; text: string }> | null;
  direction: string;
  /** house camera: its camera's name and the room */
  cam?: string;
  room?: string;
};
/** A moment's own record (`ckFm<i>`): the checkpoints of the take it is made by, how many times it was rolled again,
 *  what it came to (`done`) — or why it was left out (`left`). */
type MomentRecord = Record<string, unknown> & { rerolls?: number; left?: string; done?: MadeMoment };

const readJson = (text: string | undefined): Record<string, unknown> | null => {
  try { const o = text ? JSON.parse(text) : null; return o && typeof o === "object" && !Array.isArray(o) ? o : null; } catch { return null; }
};
const text = (v: unknown): string | undefined => (typeof v === "string" && v ? v : undefined);
/** a whole number from words: the same film gets the same seconds on its clocks however often its job restarts */
const seedOf = (s: string): number => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % 1_000_000;

/** A file's picture: its size, its frame rate and its length in seconds (the PICTURE's own — never the container's,
 *  which is the longer of picture and sound: acted-staging.ts tells what that cost a film). */
function pictureOf(file: string): { w: number; h: number; fps: number; seconds: number } {
  let v: Record<string, unknown> = {};
  try { v = (JSON.parse(spawnSync(ffprobeBin(), ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height,duration,nb_frames,avg_frame_rate,r_frame_rate", "-of", "json", file], { encoding: "utf8", timeout: 20_000 }).stdout || "{}").streams || [])[0] || {}; } catch { v = {}; }
  const rate = (r: unknown) => { const [a, b] = String(r ?? "").split("/").map(Number); return a > 0 && b > 0 ? a / b : 0; };
  const fps = rate(v.avg_frame_rate) || rate(v.r_frame_rate);
  let seconds = parseFloat(String(v.duration ?? ""));
  if (!(seconds > 0) && fps > 0 && Number(v.nb_frames) > 0) seconds = Number(v.nb_frames) / fps;
  return { w: Number(v.width) || 0, h: Number(v.height) || 0, fps, seconds: seconds > 0 ? seconds : 0 };
}

/** What a moment's dressing prints, from its clock: a body camera prints the clock itself; a camcorder burns the
 *  date and the hour into its corner; a phone and the bare hand print nothing. */
const lookFor = (camera: CameraLook, clock: HouseClock | undefined, counter = 0): Pick<TakeDress, "clock" | "stamp" | "counter"> | undefined => {
  const printed = !clock ? undefined : camera === "bodycam" ? { clock } : camera === "camcorder" ? { stamp: camStamp(clock) } : undefined;
  return counter > 0 ? { ...printed, counter } : printed;
};

/** How a joined film is encoded: the dressed takes' own rate control (take.server.ts → dressTake: grain is
 *  incompressible, so it is capped), a little finer — it is their second encode. Two threads: the server has 2 GB. */
const filmPicture = (hd: boolean): string[] => ["-threads", "2", "-filter_complex_threads", "2", "-c:v", "libx264", "-preset", "fast", "-crf", "20", "-maxrate", hd ? "10M" : "7M", "-bufsize", hd ? "20M" : "14M", "-pix_fmt", "yuv420p"];
/** …and its sound — encoded once, whole: in the one join, or in the last pass of a film joined in parts. */
const FILM_SOUND = ["-c:a", "aac", "-b:a", "192k"];
const filmEncode = (hd: boolean): string[] => [...filmPicture(hd), ...FILM_SOUND, "-movflags", "+faststart"];

/** A FILM OF MORE THAN SIX PIECES, JOINED IN PARTS (footage-film.ts → footageJoinParts): each part a few pieces, joined
 *  by the film's own graph and MEASURED like the film — picture and sound the same length, the length its pieces add
 *  up to; then the parts end to end, their picture copied, the sound encoded once — and the film measured against the
 *  sum of them. The parts' files are gone when it returns. Whether it came out whole, and why not. */
async function joinInParts(o: { files: string[]; frames: number[]; silent: boolean[]; fps: number; w: number; h: number; hd: boolean; outPath: string; label: string }): Promise<{ ok: boolean; why: string }> {
  const plan = footageJoinParts({ frames: o.frames, fps: o.fps, w: o.w, h: o.h, silent: o.silent });
  const files = plan.parts.map((_, p) => `${o.outPath}.part${p + 1}.mov`);
  const list = `${o.outPath}.parts.txt`;
  try {
    for (let p = 0; p < plan.parts.length; p++) {
      const part = plan.parts[p];
      const run = await runFfmpeg(footagePartArgs(o.files.slice(part.from, part.to), part.graph, filmPicture(o.hd), files[p]));
      const whole = run.status === 0 && fs.existsSync(files[p])
        ? footageJoinCheck({ ...streamSeconds(files[p]), frames: part.frames, fps: o.fps })
        : { ok: false, why: `ffmpeg stopped: ${(run.stderr || "").slice(-200)}` };
      if (!whole.ok) return { ok: false, why: `part ${p + 1} of ${plan.parts.length} (pieces ${part.from + 1} to ${part.to}): ${whole.why}` };
    }
    fs.writeFileSync(list, footageJoinList(files, plan.parts.map((x) => x.frames), o.fps), "utf8");
    const run = await runFfmpeg(footageFilmArgs(list, FILM_SOUND, o.outPath));
    const whole = run.status === 0 && fs.existsSync(o.outPath)
      ? footageJoinCheck({ ...streamSeconds(o.outPath), frames: plan.frames, fps: o.fps })
      : { ok: false, why: `the parts put end to end: ffmpeg stopped: ${(run.stderr || "").slice(-200)}` };
    if (whole.ok) console.log(`${o.label} ${o.files.length} pieces joined in ${plan.parts.length} parts (${plan.parts.map((x) => x.to - x.from).join(", ")} pieces), ${(plan.frames / o.fps).toFixed(1)} s`);
    return whole;
  } finally {
    for (const f of [...files, list]) { try { fs.rmSync(f, { force: true }); } catch { /* best effort */ } }
  }
}

/** CARDS AND MOMENTS, JOINED AND MEASURED. `moments`: the finished moments' files, in order, each with its card's
 *  words. Returns the film's file name, its size and rate, its length, and where each moment starts in it — or throws
 *  (a film whose picture and sound do not match, or that is missing a piece, is never shipped). A card that will not
 *  draw is left out, never the film. */
export async function joinFootage(moments: ReadonlyArray<{ file: string; when: string }>, o: { label?: string } = {}): Promise<{ name: string; w: number; h: number; fps: number; seconds: number; starts: number[]; cards: boolean }> {
  const dir = renders(), label = o.label || "[footage-film]";
  const shots = moments.map((m) => ({ ...m, ...pictureOf(m.file) }));
  const lost = shots.findIndex((s) => !(s.seconds > 0) || !(s.w > 0));
  if (lost >= 0) throw new Error(`${label} moment ${lost + 1}'s picture could not be measured (${moments[lost].file})`);
  // ONE SIZE — the takes' own, and the largest of them (a roll that came back at 1080p is never shrunk) — and ONE
  // RATE: the takes' own when they agree (a phone's 24, a house camera's 15: nothing is re-timed), else 30
  const big = shots.reduce((a, b) => (b.w * b.h > a.w * a.h ? b : a));
  const rates = [...new Set(shots.map((s) => Math.round(s.fps)))];
  const fps = rates.length === 1 ? footageFps(rates[0]) : 30;
  const fonts = await overlayFonts(8_000);
  const made: string[] = [];
  const pieces: Array<{ file: string; moment: boolean }> = [];
  try {
    for (const s of shots) {
      // THE CARD before it — in the camera's mono face; the app's own face when that will not draw; no card rather than no film
      let card = "";
      for (const font of FOOTAGE_CARDS ? [...new Set([fonts.mono, fonts.font])] : []) {
        const out = path.join(dir, `footcard-${stamp()}.mp4`);
        const r = await ffmpegTurn(() => run("ffmpeg", footageCardArgs({ when: s.when, w: big.w, h: big.h, fps, font, out }), 60_000));
        if (r.code === 0 && fs.existsSync(out) && fs.statSync(out).size > 1_000) { card = out; made.push(out); break; }
        fs.rmSync(out, { force: true });
        console.error(`${label} a card would not draw in ${path.basename(font)}: ${r.err.slice(-160)}`);
      }
      if (card) pieces.push({ file: card, moment: false });
      pieces.push({ file: s.file, moment: true });
    }
    const frames = pieces.map((p) => Math.max(1, Math.round(pictureOf(p.file).seconds * fps)));
    const silent = pieces.map((p) => streamSeconds(p.file).audio === null);
    const plan = footageJoinGraph({ frames, fps, w: big.w, h: big.h, silent });
    const name = `footage-${stamp()}.mp4`, outPath = path.join(dir, name);
    let whole: { ok: boolean; why: string };
    if (pieces.length > FOOTAGE_PART_PIECES) {
      // A FILM OF MORE THAN SIX PIECES IS JOINED IN PARTS (footage-film.ts): sixteen Full-HD inputs in one ffmpeg —
      // eight moments and their cards — is the shape of the cut that ran the server out of memory on 2026-11-25
      whole = await joinInParts({ files: pieces.map((p) => p.file), frames, silent, fps, w: big.w, h: big.h, hd: big.w * big.h > 1_500_000, outPath, label });
    } else {
      // (one decoding thread for each piece: six 1080p decoders at the machine's own thread count is memory the
      //  server does not have)
      const joined = await runFfmpeg(["-y", ...pieces.flatMap((p) => ["-threads", "1", "-i", p.file]), "-filter_complex", plan.graph, "-map", "[vc]", "-map", "[ac]", ...filmEncode(big.w * big.h > 1_500_000), outPath]);
      whole = joined.status === 0 && fs.existsSync(outPath)
        ? footageJoinCheck({ ...streamSeconds(outPath), frames: plan.frames, fps })
        : { ok: false, why: `ffmpeg stopped: ${(joined.stderr || "").slice(-200)}` };
    }
    // NEVER SHIPPED: the job fails here, and a film missing a moment's picture (or its sound) never reaches anybody
    if (!whole.ok) { fs.rmSync(outPath, { force: true }); throw new Error(`${label} the film could not be joined whole — ${whole.why}`); }
    const starts: number[] = [];
    let at = 0;
    pieces.forEach((p, k) => { if (p.moment) starts.push(Math.round((at / fps) * 100) / 100); at += frames[k]; });
    return { name, w: big.w, h: big.h, fps, seconds: Math.round((plan.frames / fps) * 100) / 100, starts, cards: made.length === shots.length };
  } finally {
    for (const f of made) fs.rmSync(f, { force: true });
  }
}

export type FootageFilmOptions = {
  shopId: string;
  /** WHAT THE MEMBER PAID for the film (the job's prePaid chargedTokens) — a film that falls back to one take gives back
   *  the difference (footage-film.ts → shortChange). `refunded`: already given back on an earlier run of the job. */
  charged?: { tokens: number; fromExtra: number; refunded?: boolean };
  /** the outline the member approved… */
  outline?: FootageOutline;
  /** …or their idea (and the ready-made take it started from), and how many moments to write */
  idea?: string;
  from?: string;
  camera?: string;
  aspect?: string;
  moments?: number;
  /** house camera: the time-lapse setting (it plays on a fifteen-second moment where the thing stands still) and
   *  night vision (unset: on) */
  lapse?: boolean;
  ir?: boolean;
  /** the phone, seen in a hand: the hand's skin tone (camera-dress.ts → HAND_TONES); unset: the screen fills the frame */
  hand?: string;
  /** WHO'S IN IT (2026-12-12): the one cast as the thing, as the job carries it (footage-cast.ts) — its look is THE
   *  THING's words, its portrait the thing's reference picture; unset: the writer invents, as always */
  cast?: unknown;
  /** THE OPTIONS (footage-options.ts), as the job carries them — cleaned again here (footage-film.ts → footageOptsOf) */
  tod?: string;
  phone?: string;
  shape?: string;
  camLook?: string;
  /** the VHS tape's year */
  tapeYear?: number;
  /** THE SCARY METER AND THE JUMPSCARE (scare-dial.ts) — cleaned again here */
  fear?: string;
  jump?: boolean;
  seconds?: number;
  cams?: string;
  /** WHERE (round 4): a hand-held camera's place picked — porches.ts → whereOf; unset: Anywhere */
  where?: string;
  /** the date ("YYYY-MM-DD") and time ("HH:MM") the camera prints, as the member picked them — the first moment's */
  date?: string;
  time?: string;
  section?: string;
  jobId?: string;
  /** A NEXT NIGHT (S10c): the series it goes on — as the builder's action read it off the piece it continues
   *  (footageNextFor), carried in the payload as `takeNight`; checked again here. Unset: read off the payload through
   *  `resume` (it is one of the payload's strings), so the queue needs no line of its own for it. */
  night?: unknown;
  /** a getter over the job's payload: what this film — or the one take it fell back to — checkpointed before */
  resume: (key: string) => string | undefined;
};

/** Make one found-footage film. Returns the new piece's id. */
export async function generateFootageFilm(opts: FootageFilmOptions): Promise<string> {
  const base = (process.env.SHOPIFY_APP_URL || "").replace(/\/$/, "");
  const resume = opts.resume || (() => undefined);
  const dir = renders();
  fs.mkdirSync(dir, { recursive: true });
  // ONE WRITE AT A TIME: three moments checkpoint at once, and a checkpoint that loses its race is a roll paid for
  // again on a resume (ugc-ad-pipeline.server.ts → checkpointJob merges onto what is there, four tries)
  let writing: Promise<void> = Promise.resolve();
  const ckpt = (patch: Record<string, unknown>): Promise<void> => {
    writing = writing.then(async () => { if (opts.jobId) await checkpointJob(opts.jobId, patch); }).catch(() => undefined);
    return writing;
  };

  // (the piece is written already: the job stopped between its last two steps)
  const written = resume("ckFa");
  if (written && (await db.asset.findUnique({ where: { id: written }, select: { id: true } }))) return written;

  // THE NEXT NIGHT (S10c): the series this footage goes on — read by the builder's action off the piece it continues,
  // carried by the queue, checked again here (film-series.ts → footageSeriesFromPayload). Its camera is the series'.
  const night = footageSeriesFromPayload(opts.night ?? resume("takeNight"));
  const approved = cleanFootageOutline(opts.outline);
  const camera: CameraLook = approved?.camera || night?.last.camera || cameraLookOf(opts.camera) || "phone";
  // (a phone HELD SIDEWAYS films wide — footage-options.ts → orientAspect; every other phone is upright)
  const aspect = !night ? takeShape(camera, approved?.aspect || opts.aspect) : shapeFor(camera, night.last.aspect);
  // …AND THE PICTURES IT CARRIES: the place's first still ("refs 1": the same place) and the thing's ("refs 2": the same
  // one) — while they are still on our disk; one that is not is drawn from words, as a first night is
  const onDisk = (p: string | undefined): string => (p && fs.existsSync(path.join(dir, path.basename(p))) ? p : "");
  const carriedPlace = night && camera !== "house" ? onDisk(night.last.placePic) : "";
  // (WHO'S IN IT: somebody cast is the thing — their portrait is its picture, ahead of a carried one)
  const cast = cleanFootageCast(opts.cast);
  // (a child picked is in the film in words, as themselves — their portrait is never handed over as the thing's)
  const pictured = castPictured(cast);
  const castChecks: CastCheck[] = [];
  const carriedThing = night ? onDisk(night.last.thingPic) : "";
  if (night) console.log(`[footage-film] night ${night.night} of "${night.title}" — goes on from ${night.from}${carriedPlace ? "; the same place" : ""}${carriedThing ? "; the same thing" : ""}`);

  // ONE TAKE IN A FILM'S PLACE KEEPS WHAT ITS NEXT NIGHT NEEDS — the record, read off the take it is (film-series.ts →
  // footageNightOf) with the outline's words and the series' pictures — and, on a next night, it stays in its series
  // under the night's own title. Best effort: the take is made either way.
  // …AND WHY IT IS ONE TAKE (2026-12-12): the reason rides on the piece (meta.oneTakeWhy) — the Archive shows it to an
  // admin, small, on the piece; nobody else ever sees it. Until then it was only in a log nobody could read.
  const keepNightOn = async (id: string, outline?: FootageOutline | null, why?: string): Promise<string> => {
    try {
      const row = await db.asset.findUnique({ where: { id }, select: { metaJson: true, bodyJson: true } });
      const meta = readJson(row?.metaJson || undefined);
      const took = row && meta ? footageNightOf(meta, row.bodyJson) : null;
      const single = why ? { oneTakeWhy: why.slice(0, 600) } : {};
      if (meta && !took && why) await db.asset.update({ where: { id }, data: { metaJson: JSON.stringify({ ...meta, ...single }) } });
      if (!meta || !took) return id;
      const payoff = outline?.moments[outline.moments.length - 1];
      const record = footageNightRecord({
        camera: took.camera, aspect: took.aspect, kind: outline?.kind || night?.last.kind || took.kind, place: outline?.place, thing: outline?.thing,
        moments: [{ when: payoff?.when || "", line: payoff?.line || took.line, room: payoff?.room || took.rooms[0] }],
        placePic: carriedPlace || took.placePic, thingPic: carriedThing || took.thingPic, night: night?.night, before: night?.last,
      });
      await db.asset.update({
        where: { id },
        data: {
          ...(night ? { title: `Found Footage — ${nightTitle(night.title, night.night)}` } : {}),
          metaJson: JSON.stringify({ ...meta, ...single, ...(night ? { series: seriesMeta(night) } : {}), ...(record ? { nextNight: record } : {}) }),
        },
      });
    } catch (e) { console.error(`[footage-film] the one take's next night could not be kept: ${short(e)}`); }
    return id;
  };

  // A FILM PAID FOR AS A FILM AND DELIVERED AS ONE TAKE (2026-12-13 — live: 190 tokens for a 20 s, two-camera film, and a
  // 12 s take came back): the difference goes back, once (claimed in the job before the credit, as every mid-job refund
  // here is — job-queue.server.ts), and the piece says so. Never throws: a refund that fails never fails a delivered piece.
  const settle = async (id: string): Promise<string> => {
    const paid = opts.charged;
    if (!paid || !(paid.tokens > 0) || paid.refunded || !opts.jobId) return id;
    try {
      const row = await db.asset.findUnique({ where: { id }, select: { metaJson: true } });
      const meta = readJson(row?.metaJson || undefined) || {};
      const back = shortChange(paid.tokens, Number(meta.seconds) || 0, camera);
      if (back <= 0) return id;
      await ckpt({ ckShortRefunded: true });
      paid.refunded = true;
      await refundTokens(opts.shopId, back, Math.min(back, Math.max(0, paid.fromExtra || 0)));
      await ckpt({ ckShortRefundedAmount: back });
      await db.asset.update({ where: { id }, data: { metaJson: JSON.stringify({ ...meta, shortRefund: back }) } });
      console.log(`[footage-film] the film came back as one take — ${back} of ${paid.tokens} tokens given back`);
    } catch (e) { console.error(`[footage-film] the one take's difference could not be given back: ${short(e)}`); }
    return id;
  };

  // ONE TAKE, THE WAY ONE TAKE IS ALWAYS MADE — what a film falls back to, so that a job is never lost for want of a
  // writer. Remembered (ckFo), so a resumed job goes straight back to its take and its own checkpoints.
  const oneTake = async (why: string, outline?: FootageOutline | null): Promise<string> => {
    console.error(`[footage-film] ${why} — ONE take is made instead`);
    await ckpt({ ckFo: JSON.stringify({ v: 1, single: why, ...(outline ? { outline } : {}) }) });
    const card = night ? undefined : footageFrom(opts.from, camera);
    // (WHAT THE MEMBER REVIEWED IS WHAT RENDERS, 2026-12-13: a reviewed outline's own words, title, time of day and
    //  length go into the take it falls back to — the doorbell's fell back with none of them: a new title, a 15 s file,
    //  the house's night on its clock and in its picture)
    const idea = (outline ? footageIdea(outline) : "") || String(opts.idea || "").trim();
    const kept1 = fallbackKeeps(fOpts, outline, FOOTAGE_ONE_TAKE && !night);
    // (a card whose own words are the idea is that card, exactly as it is; anything else is written, from the card)
    const ready = card && (!idea || sameWords(idea, card.premise)) ? card.key : undefined;
    // (a next night with no outline and no words of its own: one take of where the last night stopped)
    const said = idea || (night ? night.last.line : "");
    const keep = (id: string) => keepNightOn(id, outline, why).then(settle);
    if (camera === "house") {
      // (a reviewed outline's LAST moment, directed in code — its room, its camera's name, the cast's own words — never a
      //  stock scare in another room under "CAM 4": footage-film.ts → codeDirection)
      const lastI = outline ? outline.moments.length - 1 : -1;
      const own = outline && lastI >= 0 && !ready ? codeDirection(castOutline(outline, cast), [lastI])[lastI] : null;
      const ownScare = own && own.cam === "house" ? own.scare : undefined;
      const camName = outline && lastI >= 0 ? outline.moments[lastI].cam : undefined;
      return generateHouseTake({
        ...(ownScare ? { scare: ownScare, ...(pictured?.pic ? { thingPic: pictured.pic } : {}) } : {}), ...(camName ? { camName } : {}),
        shopId: opts.shopId, ...(ready ? { scareKey: ready } : { idea: said, from: card?.key, room: outline?.moments[outline.moments.length - 1]?.room || night?.last.rooms[night.last.rooms.length - 1] }),
        lapse: opts.lapse, ir: opts.ir, date: opts.date, time: opts.time, cast: opts.cast, section: opts.section, jobId: opts.jobId, ...kept1,
        resume: { ckScare: resume("ckScare"), ckHouse: resume("ckHouse"), ckSet: resume("ckSet"), ckScene: resume("ckScene"), ckRoll: resume("ckRoll"), ckRaw: resume("ckRaw"), ckHost: resume("ckHost"), ckSpoke: resume("ckSpoke"), ckCut: resume("ckCut") },
      }).then(keep);
    }
    return generateTake({
      shopId: opts.shopId, ...(ready ? { ideaKey: ready } : { idea: said, from: card?.key }), camera, aspect, hand: opts.hand, date: opts.date, time: opts.time, cast: opts.cast, section: opts.section, jobId: opts.jobId,
      resume: { ckTake: resume("ckTake"), ckStill: resume("ckStill"), ckOpens: resume("ckOpens"), ckRoll: resume("ckRoll"), ckRaw: resume("ckRaw"), ckHost: resume("ckHost"), ckSpoke: resume("ckSpoke"), ckCuts: resume("ckCuts"), ckTrim: resume("ckTrim"), ckWide: resume("ckWide") },
    }).then(keep);
  };

  // THE OPTIONS (footage-options.ts): read again off the job — never the page's
  const fOpts = footageOptsOf(camera, { tod: opts.tod, phone: opts.phone, shape: opts.shape, look: opts.camLook, year: opts.tapeYear, seconds: opts.seconds, cams: opts.cams, where: opts.where, fear: opts.fear, jump: opts.jump, room: approved?.moments[0]?.room }, !!approved && camera === "house" && approved.moments.length > 0 && approved.moments.every((m) => isPorch(m.room)), approved?.moments[0]?.room);
  // 1) THE OUTLINE and 2) THE DIRECTION — kept as ckFo the moment each exists
  const kept = readJson(resume("ckFo"));
  if (kept && typeof kept.single === "string") return oneTake(kept.single, cleanFootageOutline(kept.outline));
  let outline = approved || cleanFootageOutline(kept?.outline);
  if (!outline) {
    if (!String(opts.idea || "").trim() && !footageFrom(opts.from, camera) && !night) throw new Error("[footage-film] nothing to film: no outline, and no idea to write one from");
    try { outline = await writeFootageOutline({ idea: opts.idea || "", camera, aspect, count: FOOTAGE_ONE_TAKE && !night ? (fOpts.parts && fOpts.parts.length > 1 ? fOpts.parts.length : 1) : momentCount(opts.moments ?? 3), from: opts.from, night, cast, ...(FOOTAGE_ONE_TAKE && !night ? { opts: fOpts } : {}) }); }
    catch (e) { return oneTake(`the outline could not be written (${short(e, 80)})`); }
  }
  // (ONE TAKE — FOOTAGE_ONE_TAKE: one moment IS the film, made held on its scene below; with moments, one is a fallback)
  if (outline.moments.length < (FOOTAGE_ONE_TAKE ? 1 : 2)) return oneTake("the outline has one moment", outline);
  const enough = Math.min(2, outline.moments.length);
  // (the day the footage is "found" and the seed its clocks' seconds are picked by: kept, so a film resumed after
  //  midnight prints the dates it began with)
  const today = text(kept?.today) || camToday();
  const seed = kept?.seed != null && Number.isFinite(Number(kept?.seed)) ? Number(kept?.seed) : seedOf(`${opts.jobId || stamp()}${outline.title}`);
  let direction: FootageDirection = Array.isArray(kept?.direction) && kept.direction.length === outline.moments.length ? (kept.direction as FootageDirection) : [];
  // (the moments directed in code, from the outline itself — kept, so the piece can say so)
  let coded: number[] = Array.isArray(kept?.coded) ? (kept.coded as unknown[]).map(Number).filter((n) => Number.isInteger(n)) : [];
  if (!direction.length) {
    await ckpt({ ckFo: JSON.stringify({ v: 1, outline, today, seed }) });
    const faults: string[] = [];
    direction = await directFootage(outline, faults);
    // A FALLBACK IS THE LAST RESORT (2026-12-12): a direction that came back short is asked for once more, whole,
    // before the film is given up for one take — and the reason it gives says what the writer's answers were missing
    if (direction.filter(Boolean).length < enough) {
      console.log(`[footage-film] the direction came back with ${direction.filter(Boolean).length} moment(s) — asked for once more, whole`);
      direction = withDirected(direction, await directFootage(outline, faults));
    }
    // THE DIRECTION BUILT IN CODE (2026-12-13 — live: the writer answered {"moments": "{\"value\": \"placeholder\"}"} twice, and a
    // two-camera house film of 20 s became ONE stock take of a bedroom, "CAM 4", 12 s, the wrong figure): what the writer would
    // not direct, asked twice, is directed from the REVIEWED outline itself — its lines, rooms, camera names, seconds, the
    // cast's own words and the time of day — through the same rules a written direction meets (footage-film.ts → codeDirection)
    const missing = undirected(direction);
    if (missing.length) {
      const built = codeDirection(castOutline(outline, cast), missing);
      coded = missing.filter((i) => !!built[i]);
      if (coded.length) {
        console.error(`[footage-film] moment${coded.length > 1 ? "s" : ""} ${coded.map((i) => i + 1).join(", ")} directed from the outline itself — the writer would not${faults.length ? ` (${[...new Set(faults)].join("; ").slice(0, 300)})` : ""}`);
        direction = withDirected(direction, built);
      }
    }
    if (direction.filter(Boolean).length < enough) return oneTake(`the direction came back with fewer than ${enough === 1 ? "its one moment" : "two moments"}${faults.length ? ` — ${[...new Set(faults)].join("; ")}` : ""}`, outline);
    await ckpt({ ckFo: JSON.stringify({ v: 1, outline, today, seed, direction, ...(coded.length ? { coded } : {}) }) });
  }
  // (WHO'S IN IT: the approved outline's thing is the cast's own words — the page is never trusted with them)
  // (THE LENGTH RULE — footage-mode.ts: a piece of one shot is 8 to 12 seconds, whatever the outline or an old draft says)
  const cast1 = castOutline(outline, cast);
  //  …and a house film is a minute at most (footage-options.ts — the house camera's own rule)
  // (…and a porch film of one moment is ONE TAKE too: the doorbell's length chips are the one take's 8–12)
  const film = FOOTAGE_ONE_TAKE && !night && (camera !== "house" || porchFilm(cast1)) && cast1.moments.length === 1 ? { ...cast1, moments: [{ ...cast1.moments[0], seconds: oneTakeSeconds(cast1.moments[0].seconds) }] }
    : FOOTAGE_ONE_TAKE && !night && camera === "house" ? { ...cast1, moments: withinMinute(cast1.moments) } : cast1;
  const oneShot = film.moments.length === 1 && FOOTAGE_ONE_TAKE && !night;
  // (THE IDEA PUTS THEM THERE — stop-point.ts → holdThere: a one take whose idea stands somebody somewhere with no way in
  //  starts with them in place; a clause the writer emptied the place with, or made them appear by, is taken out)
  if (oneShot && opts.idea && (direction[0] as DirectedMoment | null)?.cam === "hand") {
    const d0 = direction[0] as Extract<DirectedMoment, { cam: "hand" }>;
    const held = holdThere(d0.take, opts.idea);
    if (held.take.there && (!d0.take.there || held.cut.length)) {
      if (held.cut.length) console.log(`[footage-film] the idea puts them there — taken out of the take: ${held.cut.map((c) => `"${c.slice(0, 90)}"`).join("; ")}`);
      direction = direction.map((x, i) => (i === 0 ? { ...d0, take: held.take } : x)) as FootageDirection;
    }
  }
  // (THE DRESS's options: the phone's kind, the camcorder's digital display and its square)
  const dressOpts = { ...(fOpts.phone ? { phone: fOpts.phone } : {}), ...(fOpts.digital ? { digital: true } : {}), ...(fOpts.square ? { square: true } : {}), ...(fOpts.tape ? { tape: fOpts.tape } : {}) };
  // (the date and time the member picked: the first moment's; the later ones keep their distance from it — and each
  //  moment's counter starts where the moments before it stopped, so one film reads as one recording)
  // (THE TIME OF DAY sets the hour the camera shows, when the member typed no time of their own — footage-options.ts)
  const tod = film.tod || todOf(opts.tod);
  const picked = chosenClocks(footageClocks(film.moments.map((m) => m.when), today, seed), opts.date, opts.time || (tod && FOOTAGE_ONE_TAKE && !night ? todTime(tod) : undefined));
  // (a house's time-lapse: the WRITER's, when the idea's own words asked for one — or an old job's switch)
  const lapseOn = camera === "house" && (opts.lapse === true || film.lapse === true);
  // (ONE RECORDING, ONE CLOCK — 2026-12-13: a moment on the same night goes on from the one before by its own seconds;
  //  a house camera's time-lapse races its own hours, and keeps them)
  const clocks = lapseOn ? picked : straightClocks(picked, film.moments.map((m) => m.seconds));
  const counters = footageCounters(film.moments.map((m) => m.seconds));

  // every moment's own record, and its one writer
  const records: MomentRecord[] = film.moments.map((_, i) => (readJson(resume(`ckFm${i}`)) as MomentRecord | null) || {});
  // (ckTake / ckScare are the moment's direction, which ckFo already holds: not kept twice)
  const save = (i: number, patch: Record<string, unknown>): Promise<void> => {
    const { ckTake: _take, ckScare: _scare, ...own } = patch;
    if (!Object.keys(own).length) return writing;
    Object.assign(records[i], own);
    return ckpt({ [`ckFm${i}`]: JSON.stringify(records[i]) });
  };
  const leave = (i: number, why: string): Promise<void> => {
    console.error(`[footage-film] moment ${i + 1} is left out: ${why}`);
    return save(i, { left: why.slice(0, 160) });
  };
  const live = (): number[] => direction.map((d, i) => (d && !records[i].left ? i : -1)).filter((i) => i >= 0);
  direction.forEach((d, i) => { if (!d && !records[i].left) records[i].left = "its direction could not be written"; });
  const finished = (i: number): MadeMoment | null => { const d = records[i].done; return d && d.out && fs.existsSync(path.join(dir, d.out)) ? d : null; };

  // A ROLL AGAIN: one for any moment, FOOTAGE_REROLLS for the whole film (and none at all when TAKE_REROLLS=0)
  let again = Math.max(0, FOOTAGE_REROLLS - records.reduce((n, r) => n + (Number(r.rerolls) || 0), 0));
  const mayRoll = (i: number) => () => (rerolls() > 0 && again > 0 && !(Number(records[i].rerolls) > 0) ? 1 : 0);
  const rolledAgain = (i: number) => () => { again--; void save(i, { rerolls: (Number(records[i].rerolls) || 0) + 1 }); };
  // (how many times a moment was rolled, for its record: what its maker counted — or, when the job was resumed after
  //  its roll and the maker rolled nothing, the one it has and any it was rolled again)
  const rolled = (i: number, counted: number) => counted || 1 + (Number(records[i].rerolls) || 0);

  // THE JOB IS ALIVE while its rolls are in the air: a roll can take twenty minutes, and the queue's reaper reads a
  // row untouched for five as abandoned (twenty-five until 2026-11-25; the worker now beats every job it runs as well
  // — job-beat.ts — and this beat, inside the five, stays as a second voice)
  const alive = setInterval(() => { void ckpt({ ckFbeat: Date.now() }); }, 4 * 60_000);
  if (typeof alive.unref === "function") alive.unref();
  let house: KeptHouse | null = null;
  // THE LAST FRAME A MOMENT GOES ON FROM (FOOTAGE_CARRY, on unless "off" — 2026-12-13: EVERY camera, the owner having
  // chosen one recording over speed): the clip just before it — made; for a house camera, in the same room (another
  // room is another of the house's cameras) — its very last frame, on the renders disk and kept (ckFrom) for a resume.
  // Anything else, or a frame that cannot be taken: "" — the moment opens as it always has.
  const carrying = process.env.FOOTAGE_CARRY !== "off";
  // (the hand-held moments that open on the frame before — their takes hold that shot)
  const carriedOn = new Map<number, "on" | "open">();
  const carriedAt = (i: number): boolean => carriedOn.has(i);
  // (a held film's first moment: more than one moment to hold, and the thing not in it)
  // (ONE TAKE: the one moment is held on its own scene too — the thing, when it is in it, comes in BY MOVING, later)
  const heldOpening = (i: number, d: DirectedMoment): boolean => carrying && i === live()[0] && d.cam === "hand" && (live().length > 1 ? !(d.seen && !!film.thing) : FOOTAGE_ONE_TAKE);
  const lastFrame = async (i: number): Promise<string> => {
    if (!carrying || i < 1) return "";
    const before = direction[i - 1], made = finished(i - 1);
    if (!before || !made) return "";
    const d = direction[i];
    if ((before.cam === "house") !== (d?.cam === "house")) return "";
    if (d?.cam === "house" && made.room !== d.scare.room) return "";
    try {
      const name = `carry-${stamp()}.jpg`, out = path.join(dir, name);
      const r = await run("ffmpeg", ["-v", "error", "-y", "-sseof", "-0.3", "-i", path.join(dir, made.raw), "-frames:v", "1", "-q:v", "2", out], 60_000);
      if (r.code !== 0 || !fs.existsSync(out) || fs.statSync(out).size < 5_000) throw new Error(r.err.slice(-160) || "no frame");
      try { await mirrorRender(name, fs.readFileSync(out)); } catch { /* the disk copy is what is used */ }
      const frame = `/renders/${name}`;
      console.log(`[footage-film] moment ${i + 1} goes on from moment ${i}'s last frame (${frame})`);
      await save(i, { ckFrom: frame });
      return frame;
    } catch (e) { console.error(`[footage-film] moment ${i}'s last frame could not be taken — moment ${i + 1} opens as it always has: ${short(e, 120)}`); return ""; }
  };
  // (what this footage's NEXT night is drawn from — the place's first still and the thing's: kept on the piece, S10c)
  let placeShot = "", filmThing = "";
  try {
    if (camera === "house") {
      // 3+4) A HOUSE CAMERA: its pictures one moment after another — the house (its rooms, drawn once) is kept from each
      //      to the next, and the picture the thing was first drawn in is the second reference of every later moment —
      //      then its rolls side by side (below)
      //      (on a next night, the one the series' thing was drawn in: the same one walks in again — S10c)
      house = keptHouseOf(resume("ckFh")) || (await keptHouseFor(opts.shopId));
      let thingPic = resume("ckFt") || pictured?.pic || carriedThing;
      // TWO PASSES (2026-12-13, "Home Late": two cameras, 734 s — every moment drawn AND rolled before the next began).
      // (a) THE PICTURES, one moment after another — the house's rooms are drawn from its first, and the thing's
      //     first picture is every later moment's — the only things a later moment takes from an earlier one;
      // (b) THE ROLLS, FOOTAGE_ROLLS_AT_ONCE at a time. Only a moment that GOES ON FROM THE ONE BEFORE (FOOTAGE_CARRY:
      //     the same room, the one just before it) waits — its first picture is that clip's last frame — so it is
      //     drawn and rolled after it, in the same chain.
      const optsOf = (i: number, carry = "") => {
        const d = direction[i] as Extract<DirectedMoment, { cam: "house" }>;
        return {
          shopId: opts.shopId, scare: d.scare, room: d.scare.room, seconds: film.moments[i].seconds, ...(opts.idea ? { stopIdea: opts.idea } : {}),
          // (the idea's stop-point ends only the moment whose own line is there — stop-point.ts → stopsHere)
          ...(film.moments.length > 1 && !stopsHere(opts.idea, film.moments[i].line) ? { stopHere: false } : {}),
          lapse: lapseOn && d.lapse, ir: opts.ir, clock: clocks[i], best: true,
          // (THE METER on every moment; THE JUMPSCARE on the last one only — scare-dial.ts)
          ...(fOpts.fear ? { fear: { ...fOpts.fear, jump: fOpts.fear.jump && i === film.moments.length - 1 } } : {}),
          ...(tod ? { tod } : {}), ...(film.moments[i].cam ? { camName: film.moments[i].cam } : {}),
          ...(d.seen && thingPic ? { thingPic } : {}),
          ...(carry ? { carry } : {}),
          // (the one cast: looked at in the scene and the finished clip, recorded per moment — house-take.server.ts)
          ...(pictured ? { castFig: pictured } : {}),
          // (…its encodes in turn with every other job's: its rolls now go side by side)
          turn: ffmpegTurn,
          rerolls: mayRoll(i), onReroll: rolledAgain(i),
          resume: { ckHouse: text(records[i].ckHouse), ckSet: text(records[i].ckSet), ckCarried: text(records[i].ckCarried), ckScene: text(records[i].ckScene), ckRoll: text(records[i].ckRoll), ckRaw: text(records[i].ckRaw), ckHost: text(records[i].ckHost), ckSpoke: text(records[i].ckSpoke) },
          house,
        };
      };
      const chains = houseChains(live().filter((i) => !finished(i)), (i) => (direction[i] as Extract<DirectedMoment, { cam: "house" }>).scare.room, carrying);
      // (a) the pictures of every chain's first moment, in order (a resumed one's are on its record, and kept)
      for (const chain of chains) {
        const i = chain[0];
        const d = direction[i] as Extract<DirectedMoment, { cam: "house" }>;
        try {
          const carry = text(records[i].ckFrom) || (await lastFrame(i));
          const t0 = Date.now();
          const p = await houseTakePictures({ ...optsOf(i, carry), house }, (patch) => save(i, patch));
          house = p.house;
          if (!text(records[i].ckStillS)) await save(i, { ckStillS: Math.round((Date.now() - t0) / 100) / 10 });
          if (d.seen && !thingPic) { thingPic = p.scene; await ckpt({ ckFt: thingPic }); }
          await ckpt({ ckFh: JSON.stringify(house) });
        } catch (e) { if (DRESS_FAILED.test(String((e as Error)?.message ?? e))) throw e; await leave(i, `its pictures would not draw (${short(e, 100)})`); }
      }
      // (b) the rolls — each chain one moment after another, the chains side by side
      const rollHouse = async (i: number): Promise<void> => {
        const d = direction[i] as Extract<DirectedMoment, { cam: "house" }>;
        if (records[i].left) return;
        try {
          // ONE EVENT, NO JUMPS BACK (2026-12-12): a moment in the same room as the one just before it, the thing in
          // both, opens on that clip's own last frame a few seconds later — not on the empty room, walked in again
          const carry = text(records[i].ckFrom) || (await lastFrame(i));
          const m = await makeHouseTake(optsOf(i, carry), (patch) => save(i, patch));
          // (a thing first drawn in this moment is kept; the house's rooms were all drawn in the first pass)
          house = { ...house!, things: [...house!.things, ...m.house.things.filter((t) => !house!.things.some((h) => h.key === t.key))] };
          if (d.seen && !thingPic) { thingPic = m.scene; await ckpt({ ckFt: thingPic }); }
          await ckpt({ ckFh: JSON.stringify(house) });
          const done: MadeMoment = { out: m.outName, raw: m.rawName, dressed: m.dressed, ...(m.dressTries.length ? { dress: m.dressTries } : {}), ...(m.castCheck?.length ? { castCheck: m.castCheck.map((c) => ({ ...c, what: `moment ${i + 1} — ${c.what}` })) } : {}), steps: { ...(Number(records[i].ckStillS) ? { still: Number(records[i].ckStillS) } : {}), ...(m.steps || {}) }, ...(m.rollLog?.length ? { rollLog: m.rollLog } : {}), ...(m.figure ? { figure: m.figure } : {}), ...(m.prompts ? { prompts: m.prompts } : {}), host: m.host, rolls: rolled(i, m.rolls), still: m.scene, opens: m.set, lines: null, spoke: m.spoke, direction: m.direction.slice(0, 2400), cam: m.cam, room: d.scare.room };
          await save(i, { done });
        } catch (e) { if (DRESS_FAILED.test(String((e as Error)?.message ?? e))) throw e; await leave(i, `it would not roll (${short(e, 100)})`); }
      };
      await inTurns(chains, FOOTAGE_ROLLS_AT_ONCE, async (chain) => { for (const i of chain) await rollHouse(i); });
      filmThing = thingPic;
    } else {
      // 3) THE PICTURES — on the strongest picture model at 2K. The place first (from words), then the thing's payoff
      //    (from the place), then the rest three at a time (from both); a scene that will not draw leaves its moment out
      // (…EVERYBODY IN IT CLOTHED, 2026-11-25: each moment's words dressed where they put somebody in water, its picture
      //  looked at, drawn again clothes first, dressed by one edit — take.server.ts → drawClothed — and the picture that
      //  is used is the one its record keeps; the ways in, drawn from these with nobody in them, need nothing)
      const drawScene = async (i: number, refs: string[], carried = false, as: { key: "ckStill" | "ckOpens"; seen: boolean } | null = null): Promise<void> => {
        const d = direction[i] as Extract<DirectedMoment, { cam: "hand" }>;
        // (somebody cast and handed over ALONE — the film's first picture, the thing in it: it is who, never the place)
        const only = !!pictured && refs.length === 1 && refs[0] === pictured.pic;
        // (HOW THEY ARE: the still's own words, else the first beat's, else the reviewed line's, else the idea's — the live
        //  "Corridor, Back Turned" still had no pose in its words and came out frontal, its portrait winning)
        const pose = pictured && !as && d.seen ? poseFrom(d.take.still, d.take.beats[0], film.moments[i]?.line, opts.idea) : null;
        // (A FIGURE THAT COMES IN — the first frame drawn without them: where they come from is IN it, named from the
        //  words, visible and empty, and looked for — 2026-12-13, "Behind the Cake" had no doorway for her at all)
        const entrance = as && !as.seen && d.seen && !!film.thing ? entranceOf(film.moments[i]?.line, ...d.take.beats, opts.idea) : null;
        const tod = film.tod || todOf(opts.tod);
        const scene = footageScenePrompt(film, { still: dressedInWater(d.take.still), seen: as ? as.seen : d.seen, who: d.take.who, pose, ...(entrance ? { entrance } : {}) }, (only ? 0 : refs.length) as 0 | 1 | 2, { on: !!pictured && !as, only, carried, light: placeLightWords({ camera, tod, ir: opts.ir }), ...(tod ? { tod } : {}), ...(filmerShown(opts.idea) ? { filmerSeen: true } : {}) });
        // (WHAT MAKES THEM THEM, in the still too — and from behind, what the body shows from any side: figure-pose.ts →
        //  castSignature. 2026-12-13, POV "The Corridor": seen from behind, Crook's neck was upright, her arms ordinary)
        const sig = pictured && !as && d.seen ? castSignature(AVATAR_BY_ID[pictured.id]?.continuity, !!pose?.hidesFace) : "";
        const prompt = sig ? `${scene} ${sig}` : scene;
        // (somebody cast in it: looked at once for a figure lit by the portrait, not the place — footage-cast.ts → castLit)
        const castIn = !!pictured && !as && d.seen && refs.includes(pictured.pic);
        // (THE CAST MUST CARRY: a moment they are in, drawn from words alone, has their own words — else the job fails)
        if (pictured && !as && d.seen && !refs.length) castCarried(pictured, { prompt, refs, where: `[footage-film] moment ${i + 1}'s scene` });
        // (THE CLOCK: a moment's pictures are drawn here, before its take — their seconds kept with them, for its steps)
        const t0 = Date.now();
        try { await save(i, { [as?.key || "ckStill"]: await drawClothed({ prompt, ...(refs.length ? { image_input: refs.map((r) => imageRef(base, r)) } : {}), aspect_ratio: aspect, output_format: "jpg" }, true, `[footage-film] moment ${i + 1}'s scene:`, { castIn, cast: pictured, record: (c) => { castChecks.push({ ...c, what: `moment ${i + 1}` }); if (c.entranceAt) void save(i, { ckEntranceAt: c.entranceAt }); }, seen: { look: camera, ir: opts.ir }, marks: true, ...(entrance ? { entrance } : {}), ...(castIn && pose?.hidesFace ? { backView: true } : {}), ...(castIn && pose ? { pose } : {}), ...(camera === "pov" && aspect === "9:16" ? { light: POV_TALL_LIGHT } : {}), ...(castIn && sig ? { signature: sig } : {}) }) }); await save(i, { [`${as?.key || "ckStill"}S`]: Math.round((Date.now() - t0) / 100) / 10 }); }
        catch (e) { await leave(i, `its picture would not draw (${short(e, 100)})`); }
      };
      // (the thing is drawn up close once and then handed on — only when there IS one thing that recurs: a scare whose
      //  writer named none has a different something in each moment it is seen in, each drawn from the place alone)
      // (A NEXT NIGHT, S10c: its first still is drawn FROM the carried place — "refs 1", the same place — and any moment
      //  the thing is in FROM the carried thing too — "refs 2", the same one. Nothing carried: as a first night is drawn.)
      const thingIn = (i: number): boolean => !!film.thing && !!(direction[i] as DirectedMoment | null)?.seen;
      // (the thing's picture handed in: somebody cast — their portrait — else a next night's carried one)
      const givenThing = pictured?.pic || carriedThing;
      // (A HELD OPENING WITH THE THING IN IT — one take: its first frame is the place with everyone in it and the thing
      //  NOT there; the take's reference is the thing's own portrait, and it comes in by moving — never drawn in place)
      // (THERE FROM THE START, 2026-12-13: a thing its take puts in the first frame is drawn IN it, its portrait the take's
      //  second reference — only a thing that ARRIVES is drawn out of the first frame and comes in)
      const present = (i: number): boolean => { const d = direction[i] as DirectedMoment | null; return !!d && d.cam === "hand" && !!d.seen && !!film.thing && thereFromStart(d.take, film.moments[i]?.line); };
      const parted = (i: number): boolean => carriedOn.get(i) === "open" && !!(direction[i] as DirectedMoment | null)?.seen && !!film.thing && !!givenThing && !present(i);
      // ONE RECORDING (FOOTAGE_CARRY — 2026-12-13, the owner: "These are all intended to be singular short videos … that
      // reads as several videos jumbled together"): the first moment is drawn as it always was; every later one is drawn
      // FROM the last frame of the one before (the same people, things and light, seconds later) and its roll OPENS on
      // that frame — so each moment is made after the one before it is finished
      if (carrying) {
        let thingPic = carriedThing || "";
        let first = true;
        carriedOn.clear();
        for (const i of live()) {
          const d = direction[i] as Extract<DirectedMoment, { cam: "hand" }>;
          if (finished(i)) { first = false; if (d.seen && !thingPic) thingPic = text(records[i].ckStill) || ""; continue; }
          const from = first ? "" : text(records[i].ckFrom) || (await lastFrame(i));
          if (from) carriedOn.set(i, "on");
          else if (heldOpening(i, d)) carriedOn.set(i, "open");
          const thing = d.seen && !!film.thing ? givenThing || thingPic : "";
          if (!text(records[i].ckStill)) {
            // HELD, NOT REDRAWN ("Birthday Candles", 2026-12-13: the engine steers to its reference picture — a redrawn
            // scene relit the blown-out candles, and stood a man in the empty doorway): the take's reference is the
            // thing's own portrait when it is in this moment (who it is, never where — so nobody already stands there
            // and is faded in), else the very frame it goes on from
            if (from) await save(i, { ckStill: (d.seen && !!film.thing && givenThing) || from });
            else if (parted(i)) {
              if (!text(records[i].ckOpens)) await drawScene(i, carriedPlace ? [carriedPlace] : [], false, { key: "ckOpens", seen: false });
              if (text(records[i].ckOpens)) await save(i, { ckStill: givenThing });
            }
            else if (first) await drawScene(i, carriedPlace ? [carriedPlace, ...(thing ? [thing] : [])] : pictured && d.seen && !!film.thing ? [pictured.pic] : []);
            else await drawScene(i, placeShot ? (thing ? [placeShot, thing] : [placeShot]) : []);
          }
          if (records[i].left) continue;
          if (first) placeShot = (parted(i) ? text(records[i].ckOpens) : "") || text(records[i].ckStill) || "";
          if (d.seen && !thingPic) thingPic = text(records[i].ckStill) || "";
          // (its way in: the last frame it goes on from — else, the first moment, drawn from its own scene)
          if (!text(records[i].ckOpens)) {
            let opens = from || "-";
            // (the first moment of a held film starts ON its own wide scene, people in place — no way in off it;
            //  one where the thing is seen keeps its way in, so the thing is not there from the first frame)
            if (!from && heldOpening(i, d)) opens = "-";
            else if (!from) {
              try { opens = await drawPicture({ prompt: footageOpensPrompt(film, d.take), image_input: [imageRef(base, text(records[i].ckStill) as string)], aspect_ratio: aspect, output_format: "jpg" }, true); }
              catch (e) { console.error(`[footage-film] moment ${i + 1}'s way in would not draw — it starts on its scene: ${short(e, 100)}`); }
            }
            await save(i, { ckOpens: opens });
          }
          // THE LAST FRAME (one take): drawn from its first, only what the take's own last frame says changed
          if (lastFrameOn() && !text(records[i].ckLast)) {
            let lastPic = "-";
            if (lastFrameWanted({ oneShot, first, last: d.take.last, seen: d.seen && !!film.thing, glimpse: isGlimpse(d.take, film.moments[i]?.line) && !glimpseShortOn() })) {
              const opened = text(records[i].ckOpens);
              const fromPic = opened && opened !== "-" ? opened : text(records[i].ckStill);
              try { if (fromPic) lastPic = await drawPicture({ prompt: footageLastPrompt(film, d.take.last || "", false), image_input: [imageRef(base, fromPic)], aspect_ratio: aspect, output_format: "jpg" }, true); }
              catch (e) { console.error(`[footage-film] moment ${i + 1}'s last frame would not draw — it rolls without one: ${short(e, 100)}`); }
            }
            await save(i, { ckLast: lastPic });
          }
          await rollHand(i);
          first = false;
        }
        filmThing = carriedThing || thingPic;
      } else for (;;) {
        const plan = footageScenePlan(direction.map((d, i) => (d && d.cam === "hand" && !records[i].left ? d.seen && !!film.thing : null)));
        if (!plan) break;
        if (!text(records[plan.place].ckStill)) { await drawScene(plan.place, carriedPlace ? [carriedPlace, ...(givenThing && thingIn(plan.place) ? [givenThing] : [])] : pictured && thingIn(plan.place) ? [pictured.pic] : []); continue; }
        const placePic = text(records[plan.place].ckStill) as string;
        placeShot = placePic;
        if (plan.thing !== null && plan.thing !== plan.place && !text(records[plan.thing].ckStill)) { await drawScene(plan.thing, givenThing ? [placePic, givenThing] : [placePic]); continue; }
        const thingPic = carriedThing || (plan.thing !== null && plan.thing !== plan.place ? text(records[plan.thing].ckStill) : undefined);
        filmThing = carriedThing || (plan.thing !== null ? text(records[plan.thing].ckStill) || "" : "");
        await inTurns(plan.rest.filter((i) => !text(records[i].ckStill)), FOOTAGE_ROLLS_AT_ONCE, (i) => drawScene(i, (direction[i] as DirectedMoment).seen && thingPic ? [placePic, thingPic] : [placePic]));
        break;
      }
      // …and each moment's WAY IN, from its own scene ("-": it would not draw, and the moment starts on its scene)
      if (!carrying) await inTurns(live().filter((i) => !text(records[i].ckOpens)), FOOTAGE_ROLLS_AT_ONCE, async (i) => {
        const d = direction[i] as Extract<DirectedMoment, { cam: "hand" }>;
        let opens = "-";
        try { opens = await drawPicture({ prompt: footageOpensPrompt(film, d.take), image_input: [imageRef(base, text(records[i].ckStill) as string)], aspect_ratio: aspect, output_format: "jpg" }, true); }
        catch (e) { console.error(`[footage-film] moment ${i + 1}'s way in would not draw — it starts on its scene: ${short(e, 100)}`); }
        await save(i, { ckOpens: opens });
      });

      // 4) THE TAKES — three rolling at once (one after another when carrying: above), their encodes taking turns with
      //    every other job's (ffmpeg-turn.ts)
      if (!carrying) await inTurns(live().filter((i) => !finished(i)), FOOTAGE_ROLLS_AT_ONCE, rollHand);
      function hasLast(i: number): boolean { const l = text(records[i].ckLast); return !!l && l !== "-"; }
      async function rollHand(i: number): Promise<void> {
        const d = direction[i] as Extract<DirectedMoment, { cam: "hand" }>;
        const r = records[i];
        try {
          const m = await makeTake({
            shopId: opts.shopId, camera, aspect, ...(tod ? { tod } : {}), ...(opts.idea ? { stopIdea: opts.idea } : {}), ...(film.moments.length > 1 && !stopsHere(opts.idea, film.moments[i].line) ? { stopHere: false } : {}),
            // (its parts and its two pictures arrive made: makeTake writes and draws nothing for a film)
            resume: { ckTake: JSON.stringify(d.take), ckStill: text(r.ckStill), ckOpens: text(r.ckOpens), ckLast: text(r.ckLast), ckRoll: text(r.ckRoll), ckRaw: text(r.ckRaw), ckHost: text(r.ckHost), ckSpoke: text(r.ckSpoke), ckCuts: text(r.ckCuts), ckTrim: text(r.ckTrim), ckWide: text(r.ckWide) },
            rerolls: mayRoll(i), onReroll: rolledAgain(i),
            // (its early cut is cut off only when the rule's eight seconds are left)
            ...(oneShot ? { least: FOOTAGE_LEAST_SECONDS } : {}),
            turn: ffmpegTurn,
            look: { ...lookFor(camera, clocks[i], counters[i]), ...dressOpts, ...(fOpts.fear?.jump && i === film.moments.length - 1 ? { sting: jumpClock(film.moments[i].seconds || fOpts.seconds, { camera }).at } : {}) },
            ...(fOpts.fear ? { fear: { ...fOpts.fear, jump: fOpts.fear.jump && i === film.moments.length - 1 } } : {}),
            hand: opts.hand,
            ...(givenThing ? { who: givenThing } : {}),
            // (a moment that opens on the last frame of the one before HOLDS that shot — footage-film.ts → carriedState)
            ...(carriedAt(i) ? { carried: carriedOn.get(i) === "open"
              ? { asIs: filmerOut(d.take.still, film.filmer), moves: FILMER_MOVES.test(film.moments[i]?.line || ""), seen: parted(i) || present(i), opening: true, noticed: film.noticed, line: film.moments[i]?.line || "", ...(text(records[i].ckEntranceAt) ? { entranceAt: text(records[i].ckEntranceAt) } : {}),
                  ...(present(i) ? { there: true, ...(givenThing && !hasLast(i) ? { two: true } : {}) } : {}),
                  // (with an END frame the thing's portrait cannot go too: who it is, in words — the cast's own look)
                  ...(hasLast(i) ? { ends: true, looks: pictured?.look || film.thing || undefined } : {}) }
              : { ...carriedState(direction[i - 1], film.moments[i]?.line, film.filmer), seen: d.seen && !!film.thing, noticed: film.noticed, line: film.moments[i]?.line || "" } } : {}),
            // (ONE voice for the one filming, the whole film through: theirs — a woman's for a woman)
            voice: filmerIsWoman(film.filmer) ? FILM_VOICE_WOMAN : FILM_VOICE_MAN,
            // (the one filming speaks only when the member's words give them words — filmer-words.ts)
            spokenIdea: opts.idea || "",
            // (the guard at the roll: who must carry in, and whether its still was drawn with them or their film's thing)
            ...(pictured && d.seen ? { guardCast: pictured, castDrawn: true } : {}),
          }, (patch) => save(i, patch));
          const done: MadeMoment = {
            out: m.outName, raw: m.rawName, dressed: !!m.dressed, ...(m.dressTries.length ? { dress: m.dressTries } : {}), host: m.host, rolls: rolled(i, m.rolls), ...(m.cuts.length ? { cuts: m.cuts } : {}), ...(m.trimmed ? { trimmed: m.trimmed } : {}),
            still: m.still, opens: m.firstFrame === m.still ? null : m.opens, lines: m.voiced?.lines || null, voice: m.said, figure: m.figure, ...(m.castCheck.length ? { castCheck: m.castCheck } : {}), ...(m.rollLog?.length ? { rollLog: m.rollLog } : {}), ...(m.widened ? { widened: m.widened } : {}), ...(m.steps ? { steps: { ...(Number(records[i].ckStillS) ? { still: Number(records[i].ckStillS) } : {}), ...(Number(records[i].ckOpensS) ? { opens: Number(records[i].ckOpensS) } : {}), ...m.steps } } : {}), spoke: m.spoke, direction: m.direction(TAKE_REF.replicate).slice(0, 2400),
          };
          await save(i, { done });
        } catch (e) { if (DRESS_FAILED.test(String((e as Error)?.message ?? e))) throw e; await leave(i, `it would not roll (${short(e, 100)})`); }
      }
    }
  } finally { clearInterval(alive); }
  await writing;

  // what was made, in order
  const made = film.moments.map((_, i) => ({ i, m: finished(i) })).filter((x): x is { i: number; m: MadeMoment } => !!x.m);
  // (nothing at all: the one take is tried, the way it is always made — and if that cannot be made either, the job fails)
  if (!made.length) return oneTake("no moment of the film could be made", film);

  // 5+6) THE CARDS AND THE JOIN — measured, or the job fails here. ONE moment left is the piece as it is: one take.
  let outName = made[0].m.out, seconds = film.moments[made[0].i].seconds, starts = [0], cards = false;
  if (made.length > 1) {
    const kept = text(resume("ckFj")), joined = kept ? readJson(kept) : null;
    const reuse = joined && typeof joined.name === "string" && fs.existsSync(path.join(dir, joined.name)) && Array.isArray(joined.starts) && joined.starts.length === made.length;
    const j = reuse
      ? (joined as unknown as Awaited<ReturnType<typeof joinFootage>>)
      : await joinFootage(made.map((x) => ({ file: path.join(dir, x.m.out), when: film.moments[x.i].when })));
    if (!reuse) {
      // THE LEVEL every film plays at — where somebody speaks.
      //  (…and a film where nobody speaks is the room alone: TAKE_ROOM_LUFS, never into its hiss — 2026-12-13)
      //  (…a house camera's film too, 2026-12-13 — "Home Late" peaked at -1.3 dB: the room alone, its peaks held)
      //  (…and a JUMPSCARE's film is measured up to its hit: where the last moment starts in the join, plus its sting —
      //   less a second: the sting goes where the clip's own rush is, at most a second before the clock's — rushAt)
      const lastAt = made.findIndex((x) => x.i === film.moments.length - 1);
      const joinedSting = fOpts.fear?.jump && lastAt >= 0 && typeof j.starts[lastAt] === "number" ? j.starts[lastAt] + jumpClock(film.moments[film.moments.length - 1].seconds || fOpts.seconds, { camera }).at : null;
      try { if (camera !== "house" && made.some((x) => x.m.lines?.length)) await levelFilm(path.join(dir, j.name), -16, joinedSting != null ? { peak: jumpLevel(joinedSting - 1).peak, measureTo: jumpLevel(joinedSting - 1).measureTo } : {}); else await levelFilm(path.join(dir, j.name), TAKE_ROOM_LUFS, joinedSting != null ? jumpLevel(joinedSting - 1) : ROOM_LEVEL); } catch { /* left as it was */ }
      try { await mirrorRender(j.name, fs.readFileSync(path.join(dir, j.name))); } catch { /* the disk copy is what is used */ }
      await ckpt({ ckFj: JSON.stringify(j) });
      await writing;
    }
    outName = j.name; seconds = j.seconds; starts = j.starts; cards = j.cards;
  } else {
    // (ONE TAKE: the finished file measured and cut to its rule — never kept longer than ONE_TAKE_MOST)
    if (oneShot) outName = await capLength(outName, ONE_TAKE_MOST);
    seconds = Math.round((pictureOf(path.join(dir, outName)).seconds || seconds) * 100) / 100;
  }

  // 7) THE PIECE
  const at = (k: number, t: number) => Math.round((starts[k] + t) * 100) / 100;
  const lines = made.flatMap((x, k) => (x.m.lines || []).map((l) => ({ ...l, at: at(k, l.at) })));
  // (the voice's record for the whole film, in the FILM's seconds — ?timing shows it)
  const voice = { lines: made.flatMap((x, k) => (x.m.voice?.lines || []).map((l) => ({ ...l, at: at(k, l.at), moment: x.i + 1 }))), dropped: made.flatMap((x) => (x.m.voice?.dropped || []).map((d) => ({ ...d, moment: x.i + 1 }))), ...(camera === "house" ? { fixed: true } : {}) };
  const heardAny = made.some((x) => x.m.spoke !== null);
  const spoke = heardAny ? made.flatMap((x, k) => (x.m.spoke || []).map((l) => ({ ...l, at: at(k, l.at) }))) : null;
  const madeAt = new Map(made.map((x) => [x.i, x.m]));
  // WHAT ITS NEXT NIGHT NEEDS (S10c — film-series.ts → footageNightRecord): the moments as they were made, after the
  // footage before them; the series' own pictures first (every night is drawn from the same place and the same one as
  // the first), else this footage's — its place's first still and its thing's
  const nextNight = footageNightRecord({
    camera, aspect, kind: film.kind, place: film.place, thing: film.thing,
    moments: made.map((x) => film.moments[x.i]),
    placePic: carriedPlace || placeShot, thingPic: carriedThing || filmThing, night: night?.night, before: night?.last,
  });
  const asset = await db.asset.create({
    data: {
      shopId: opts.shopId,
      type: "VIDEO_AD",
      status: "PENDING",
      title: `Found Footage — ${String(film.title || "a film").slice(0, 60)}`,
      bodyJson: JSON.stringify({ style: "TAKE", videoUrl: `/renders/${outName}`, prompt: opts.idea || film.title || "", script: lines.map((l) => l.text).join(" … ") }),
      metaJson: JSON.stringify({
        // (`kind` stays "take": the Archive's footage family, its cover and its labels are a take's)
        kind: "take", template: "foundfootage", section: opts.section || "creator", aspect: fOpts.square ? "1:1" : aspect, seconds,
        // the job that made it (what waits for "my piece" asks for exactly this)
        ...(opts.jobId ? { jobId: opts.jobId } : {}),
        voice,
        // (the stills' cast looks — light, likeness — admin only)
        // (…and every moment's own — the house scene's, the finished clip's — so ONE list says it all)
        ...((): { castCheck?: CastCheck[] } => { const all = [...castChecks, ...made.flatMap((x) => (x.m.castCheck || []).map((c) => ({ ...c, what: `moment ${x.i + 1}: ${c.what}` })))]; return all.length ? { castCheck: all } : {}; })(),
        // (an admin sees, small, which moments were directed in code because the writer would not — never a member)
        ...(coded.length ? { directedInCode: coded.map((i) => i + 1) } : {}),
        // EVERY TRY AT THE CAMERA'S LOOK, every moment's (2026-12-13: a VHS one take — made here, as a film of one
        //  moment — fell back to the plain tape and its record still read "dress": null; ?timing reads this)
        dress: made.flatMap((x) => (x.m.dress || []).map((t) => ({ moment: x.i + 1, ...t }))),
        // what it was made on, in one line each — as a take's record has it (the moments' own are under `footage`)
        take: {
          ...(opts.from && footageFrom(opts.from, camera) ? { from: opts.from } : {}), camera, film: made.length > 1, moments: made.length,
          dressed: made.every((x) => x.m.dressed), host: [...new Set(made.map((x) => x.m.host).filter(Boolean))].join(" + "), rolls: made.reduce((n, x) => n + x.m.rolls, 0),
          still: made[0].m.still, raw: `/renders/${made[0].m.raw}`,
          ...(camera === "house" ? { ir: opts.ir !== false } : {}),
          // (the phone, seen in a hand: the tone it was asked for)
          ...(camera === "phone" && handToneOf(opts.hand) ? { hand: handToneOf(opts.hand) } : {}),
          // (WHO'S IN IT: who was cast as the thing)
          ...castRecord(opts.cast),
        },
        // THE FILM: what was outlined, and what became of every moment — its files, where it starts, or why it was left out
        footage: {
          v: 1, kind: film.kind, place: film.place, thing: film.thing,
          moments: film.moments.map((m, i) => {
            const done = madeAt.get(i), k = made.findIndex((x) => x.i === i);
            return {
              when: m.when, line: m.line, seconds: m.seconds, ...(m.room ? { room: m.room, roomName: houseRoom(m.room)?.name } : {}),
              ...(done
                ? { at: starts[k], raw: `/renders/${done.raw}`, out: `/renders/${done.out}`, still: done.still, opens: done.opens, host: done.host, rolls: done.rolls, ...(done.cuts?.length ? { cuts: done.cuts } : {}), ...(done.trimmed ? { trimmed: done.trimmed } : {}), ...(done.cam ? { cam: done.cam } : {}), clock: clocks[i], direction: done.direction, ...(done.figure ? { figure: done.figure } : {}), ...(done.voice ? { voice: done.voice } : {}), ...(done.castCheck?.length ? { castCheck: done.castCheck } : {}), ...(done.steps ? { steps: done.steps } : {}), ...(done.rollLog?.length ? { rollLog: done.rollLog } : {}), ...(done.widened ? { widened: done.widened } : {}), ...(done.prompts ? { prompts: done.prompts } : {}) }
                : { left: String(records[i].left || "it was not made") }),
            };
          }),
          cards,
        },
        // THE HOUSE as it now stands (a house camera's film): the next house take starts here
        ...(camera === "house" && house ? { house } : {}),
        // A NEXT NIGHT is an episode of its series — grouped and numbered in the Archive as a film series is (S10c)
        ...(night ? { series: seriesMeta(night) } : {}),
        // …and every piece says what ITS next night needs
        ...(nextNight ? { nextNight } : {}),
        // what the one filming says, and when in the FILM — laid on afterwards (null: nobody speaks in it)
        lines: lines.length ? lines : null,
        // what the listening model heard in the takes AS THE ENGINE MADE THEM — it is given no words, so this
        // should be empty (null = none of them could be heard)
        spoke,
      }),
    },
  });
  await ckpt({ ckFa: asset.id });
  await writing;
  return asset.id;
}
