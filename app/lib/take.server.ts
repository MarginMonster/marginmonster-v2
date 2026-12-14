/* A TAKE, MADE — one continuous twelve-second shot of found footage, start to Archive.
 *
 * What it is and why it is built the way it is: take.ts (the recipe) and camera-dress.ts (the camera it was
 * "shot on"). This file is the making:
 *
 *   1. THE TAKE'S PARTS  a ready-made scare, or the member's own idea written into the same parts — FROM the card
 *                        their words started from, when they changed a card's words (the police drama's by a drama
 *                        writer: the person on camera's lines, the officer's, the radio — inside the bounds). A
 *                        writer that fails or half-answers falls back to that card as it is, else to the first
 *                        ready-made one written for that camera — a take is never made from half a direction.
 *   2. THE SCENE         the picture the take ARRIVES at, drawn by the creature recipe.
 *   3. THE WAY IN        the take's first frame — the same place a moment earlier, off its subject — drawn
 *                        FROM the scene (the owner: "a 2 second off of subject at the beggining then pans
 *                        to the actual scene"). When it will not draw, the take starts on the scene itself.
 *   4. THE TAKE          Kling 3 Omni with its own sound, started on the way in and told to find the scene
 *                        "exactly as in" the reference picture — in one unbroken move. fal's pro tier first
 *                        (1080p, what the acted films render on), then its standard tier, then elsewhere.
 *   5. NO WORDS, NO CUT  the engine is given no words (it lip-syncs any line onto the only mouth it can see —
 *                        "bro the monster literally lipsynced every word"), and the take is LISTENED to and
 *                        LOOKED at: if the engine spoke anyway, or CUT ("the cut is far too obvious"), it is
 *                        rolled once more and the better roll kept; a cut still in its first seconds is cut
 *                        off — the take starts on the frame after it, and its lines come that much earlier.
 *   6. THE VOICE         what the one filming says is PERFORMED (ElevenLabs v3: scared, then terrified —
 *                        "he is in monotone - no fear"), the plain voice behind it, laid over the take with
 *                        the room lifted to a real level (take.ts → takeSound) — and, on a body cam, the
 *                        dispatcher's call over the radio, in a voice of its own. The picture is never touched.
 *   7. THE CAMERA        the take is dressed as a phone, a camcorder, nothing, or a body cam (camera-dress.ts),
 *                        at a capped bit-rate — grain is incompressible, and an uncapped camcorder take was 130 MB.
 *   8. THE PIECE         a VIDEO_AD in the Archive, named for what it is.
 *
 * Every step after the take itself degrades instead of failing: no way in → it starts on the scene; not
 * heard → kept unheard; a voice that will not speak → the take without it; a look that will not render → the
 * plain take is the piece. The seconds that cost money are never thrown away.
 *
 * Queued by the found-footage builder (routes/web.found-footage.tsx → job-queue, contentType "take"); a house
 * camera's take is house-take.server.ts, which makes its takes with the steps exported here.
 *
 * makeTake is steps 1–7 — everything but the database; generateTake writes the piece (step 8). A found-footage FILM
 * (footage-film.server.ts, 2026-11-25: several moments from one camera, a card before each) makes every handheld
 * moment with makeTake — three rolling at once, their encodes taking turns. One take is made exactly as it was. */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawn } from "node:child_process";
import { ffmpegArgsFor, withThreadCap } from "./ffmpeg-threads.ts";
import { capFile } from "./take-length";
import { db } from "../db.server";
import { anthropicText, anthropicVision } from "./anthropic.server";
import { camDate, cameraLookOf, chosenClocks, dressFilter, handToneOf, type CameraLook, type DressOptions } from "./camera-dress";
import { camStamp } from "./footage-film";
import { filmerLines, ideaGivesWords, type FilmerDropped } from "./filmer-words.ts";
import { stockLikeness } from "./footage-likeness.server";
import { withStopPoint } from "./stop-point";
import { edgeWedge, fillBox, readCropDetect, wedgeZoom } from "./still-fill";
import { castSignature, missingFix, mouthDepthOf, poseFrom, poseFirst, signatureFeatures, type FigurePose } from "./figure-pose";
import { VEILED_FACE } from "./timed-beat";
import { AVATAR_BY_ID } from "./avatars";
import { DOUBLED_FIX, castLitQuestion, settleLit, cropSignedQuestion, figureCrop, readCropSigned, castRollQuestion, readCastRoll, SEEN_COLS, SEEN_STEP, seenCrop, readSeenFrames, seenQuestion, seenSpan, MARKS_FIX, placeFix, placeQuestion, readPlaceLook } from "./footage-cast";
import { briefHold, entranceIn, entranceOf } from "./figure-entrance";
import { CAST_LIT_QUESTION, CAST_LIT_QUESTION_BACK, seenSmallFilter, LIKENESS_CUT, castCarried, castLitFix, castWords, stockPortrait, type CastCheck, type FootageCast, castPictured, castRecord, cleanFootageCast, figureSaid, placeLightWords, readCastLit, withFigure } from "./footage-cast";
import { createWhisperx, wordsFromWhisperx } from "./faceless-video.server";
import { falEnabled, falVideoPoll, falVideoSubmit } from "./fal-video.server";
import { levelFilm } from "./film-loudness.server";
import { persistRemote, repRun } from "./image-generation.server";
import { mirrorRender } from "./object-storage.server";
import { overlayFonts } from "./overlay-fonts.server";
import { figureClockFor, filmerShown, glimpseShortOn, isGlimpse, peopleHeard, TAKE_OPENS_SECONDS } from "./take";
import { ROOM_LEVEL, jumpLevel, TAKE_ROOM_LUFS, DRAMA_SCHEMA, TAKE_ACTED, TAKE_HISS, TAKE_IDEAS, TAKE_OFFICER_VOICE, TAKE_RADIO_VOICE, TAKE_REF, TAKE_SCHEMA, TAKE_SECONDS, TAKE_VOICE, TRIM_WITHIN, HAND_CAMS, betterRoll, takeShape, cutLookArgs, cutsAt, framesOf, moodVoice, rollFaulty, shiftLines, takeActing, castPick, castTake, dramaWriterBrief, parseTake, placeLines, shapeFor, takeIdea, takeLines, takeOpensPrompt, takePrompt, carriedPrompt, takeSound, takeStillPrompt, takeWriterBrief, type Carried, type FilmVoice, type Take, type TakeIdea, type TakeLine } from "./take";
import { checkpointJob, hasAudioStream, repCreate, repPoll, runFfmpeg } from "./ugc-ad-pipeline.server";
import { HEARD_MIN_SOUND_S, SPEECH_BAND_FILTER, heardPollMs, soundedSeconds } from "./clip-trim";
import { faceLooks, jumpFaceQuestion, jumpFaultOn, jumpGraph, jumpPostOn, readJumpFace, type JumpLook, type JumpRecord } from "./jump-rework";
import { JUMP_RUSH_S, RUSH_LOOK_S, STING_HEARD_LOW_DB, cutsBeforeRush, stingPlace, STING_LOW_FILTER, astatsOf, rushOnset, sceneScoresOf, stingMix, type Fear } from "./scare-dial";
// EVERYBODY IN EVERY PICTURE IS CLOTHED (2026-11-25 — clothed.server.ts → keepClothed)
import { CLOTHED_FIRST, dressedInWater } from "./story-picture";
import { clothedEditOn, keepClothed } from "./clothed.server";

// (the same model, three hosts. The two fal ids are its "reference" endpoint — a first frame AND a picture to
//  arrive at, fal-video-body.ts — at the two tiers the acted films use, in film-dialogue.server.ts's order.)
const FAL_OMNI_STD = "fal-ai/kling-video/o3/standard/reference-to-video";
const FAL_OMNI = "fal-ai/kling-video/o3/pro/reference-to-video";
/** A TAKE WITH AN END FRAME (2026-12-13, footage-film.server.ts → ckLast): Kling 3 Omni refuses reference pictures
 *  together with an end frame ("Cannot use reference images together with end_image", Replicate, read that day), so
 *  such a take goes to the O3 image-to-video endpoints — its first frame and its last, nothing else. */
const FAL_OMNI_ENDS = "fal-ai/kling-video/o3/pro/image-to-video";
const FAL_OMNI_ENDS_STD = "fal-ai/kling-video/o3/standard/image-to-video";
const REP_OMNI = "kwaivgi/kling-v3-omni-video";
const TAKE_POLL_MS = 20 * 60_000;
/** How many times a take is rolled again because the engine SPOKE or CUT (0 = never). Each one is a whole take
 *  paid for a second time — the owner's to turn off: TAKE_REROLLS=0. */
export const rerolls = (): number => { const n = Number(process.env.TAKE_REROLLS); return Number.isFinite(n) && n >= 0 ? Math.min(2, Math.floor(n)) : 1; };

export const renders = () => path.join(process.cwd(), "data", "renders");
export const stamp = () => `${Date.now()}-${crypto.randomBytes(6).toString("hex")}`;

export function run(cmd: string, args: string[], maxMs = 180_000, signal?: AbortSignal): Promise<{ code: number; err: string }> {
  return new Promise((resolve) => {
    if (signal?.aborted) { resolve({ code: 1, err: "aborted" }); return; }
    // capped like every ffmpeg run (ffmpeg-threads.ts: one decoding thread an input, two for the encoder; ffprobe untouched)
    const p = spawn(cmd, ffmpegArgsFor(cmd, args), { stdio: ["ignore", "ignore", "pipe"] });
    let err = "";
    p.stderr.on("data", (d) => { err = (err + String(d)).slice(-4000); });
    const kill = () => { try { p.kill("SIGKILL"); } catch { /* gone */ } };
    const timer = setTimeout(kill, maxMs);
    // (a caller that goes away takes its ffmpeg with it — never left running, competing for the CPU)
    signal?.addEventListener("abort", kill, { once: true });
    p.on("close", (code) => { clearTimeout(timer); signal?.removeEventListener("abort", kill); resolve({ code: code ?? 1, err }); });
    p.on("error", (e) => { clearTimeout(timer); signal?.removeEventListener("abort", kill); resolve({ code: 1, err: String(e) }); });
  });
}

/** True on a machine whose renders are NOT on the public site (RENDERS_INLINE=1 — a local run): the models
 *  cannot fetch a picture by its address there, so it is handed over inline, and a take cannot be listened to. */
const inline = () => process.env.RENDERS_INLINE === "1";

/** How a picture on the renders disk is handed to a model: its public address — or, on a local run, the
 *  picture itself. */
export function imageRef(base: string, rel: string): string {
  if (inline()) {
    const f = path.join(renders(), path.basename(rel.split("?")[0]));
    if (fs.existsSync(f)) return `data:image/${/\.png$/i.test(f) ? "png" : "jpeg"};base64,${fs.readFileSync(f).toString("base64")}`;
  }
  return `${base}${rel}`;
}

/** A PICTURE, DRAWN and on the renders disk (its /renders address). `best`: A FILM's pictures — the strongest picture
 *  model at 2K (the owner, 2026-11-25, of the pictures and the films: "upgrade the best image possible"), the
 *  everyday one behind it when that will not draw. One take draws on the everyday one, as it always has. */
export async function drawPicture(input: Record<string, unknown>, best = false): Promise<string> {
  if (best) {
    try { return await fillStill(await persistRemote(await repRun("google/nano-banana-pro", { ...input, resolution: "2K" }, 180_000), "jpg"), input.aspect_ratio); }
    catch (e) { console.error(`[take] the 2K picture did not come — drawn on the everyday model: ${e instanceof Error ? e.message.slice(0, 140) : e}`); }
  }
  return fillStill(await persistRemote(await repRun("google/nano-banana", input), "jpg"), input.aspect_ratio);
}

/** THE STILL CUT TO THE TAKE'S EXACT SHAPE (still-fill.ts): flat black bars off, then crop to fill from the middle — never a
 *  border. In place, under the same name, and mirrored again. Anything that fails leaves the picture as it was. */
export async function fillStill(rel: string, aspect: unknown): Promise<string> {
  try {
    const file = path.join(renders(), path.basename(rel.split("?")[0]));
    if (!fs.existsSync(file)) return rel;
    const { w, h } = await sizeOf(file);
    const probe = await run("ffmpeg", ["-hide_banner", "-i", file, "-vf", "cropdetect=limit=0.02:round=2:skip=0:reset=0", "-f", "null", "-"], 30_000);
    const box = fillBox(w, h, aspect, readCropDetect(probe.err));
    if (!box) return rel;
    const tmp = file.replace(/\.(jpe?g|png)$/i, ".fill.$1");
    const cut = await run("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", file, "-vf", `crop=${box.w}:${box.h}:${box.x}:${box.y}`, "-q:v", "2", tmp], 30_000);
    if (cut.code !== 0 || !fs.existsSync(tmp)) { fs.rmSync(tmp, { force: true }); return rel; }
    fs.renameSync(tmp, file);
    console.log(`[take] the still cut to ${String(aspect)}: ${w}×${h} → ${box.w}×${box.h} at ${box.x},${box.y}`);
    try { await mirrorRender(path.basename(file), fs.readFileSync(file)); } catch { /* the disk copy is what is used */ }
  } catch (e) { console.error(`[take] the still was left its own shape: ${e instanceof Error ? e.message.slice(0, 120) : e}`); }
  return rel;
}

/** A PICTURE SOMEBODY MAY BE IN, DRAWN CLOTHED (2026-11-25: three acted lake films drew the woman "standing waist-deep in
 *  the lake" bare, and a take is drawn by the same kind of model from the same kind of words). drawPicture, then the look
 *  (clothed.server.ts → keepClothed): a picture with somebody unclothed is drawn once more with the clothes said FIRST
 *  (CLOTHED_FIRST), then that one figure is dressed by an edit at the picture's own shape; still bare, the edited picture
 *  is used and the log says so. One vision question a picture; a redraw or an edit only on a fault; a look that cannot be
 *  made keeps the picture. The caller dresses the words (story-picture.ts → dressedInWater) and checkpoints what comes
 *  back — the picture that is used. For a take's scene and a film's moments (footage-film.server.ts), and a house
 *  camera's room as the take finds it and its scene (house-take.server.ts); never for a picture with nobody in it. */
/** how much further a redraw's face may be (Facenet distance) and still replace a first drawn pasted-in or lost */
export const LIGHT_OVER_LIKENESS = 0.1;
export async function drawClothed(input: Record<string, unknown> & { prompt: string; aspect_ratio: string }, best = false, label = "[take]", look: { castIn?: boolean; /** who is cast in it: the guard (footage-cast.ts → castCarried) and, for a stock actor, the likeness look */ cast?: FootageCast | null; record?: (c: CastCheck) => void; /** the camera it will be seen through (the small copy the look asks of: footage-cast.ts → seenSmallFilter) */ seen?: { look?: string; ir?: boolean }; /** the words show them from behind on purpose (figure-pose.ts): the outline is looked for, never a face */ backView?: boolean; /** the pose the words give: asked of the look, and a wrong one is the redraw */ pose?: FigurePose | null; /** the camera's own light, said again right after the pose in any redraw (2026-12-13, POV "The Corridor": the kept redraw's beam shrank to a small oval) */ light?: string; /** a stock figure's signature (figure-pose.ts → castSignature): asked of the look, a missing one is the redraw, said after the pose */ signature?: string; /** ask whether a camera's display (date, time, REC…) is drawn into it — one is the redraw (2026-12-13, "Behind the Cake") */ marks?: boolean; /** (nobody cast in it) where a figure will come from: asked to be there, visible and empty — missing is the redraw */ entrance?: string | null } = {}): Promise<string> {
  const base = (process.env.SHOPIFY_APP_URL || "").replace(/\/$/, "");
  // (THE CAST MUST CARRY: their portrait among the references, or their own words in the prompt — else no picture at all)
  if (look.castIn && look.cast) castCarried(look.cast, { prompt: input.prompt, refs: Array.isArray(input.image_input) ? (input.image_input as string[]) : [], where: label });
  // (somebody cast in it: looked at ONCE — is the figure lit by its portrait instead of the place (2026-12-13, "pasted in"),
  //  and is a STOCK actor's face theirs (the likeness look, Facenet ≤ LIKENESS_CUT) — and drawn again ONCE: the closer face
  //  of the two is kept, a redraw for the light alone is kept. Never looked at again, never a loop)
  // (THE OPEN MOUTH HAS DEPTH in every still of an open-mouthed figure — figure-pose.ts → mouthDepthOf)
  const depth = look.castIn ? mouthDepthOf(look.signature) : "";
  if (depth && !input.prompt.includes(depth)) input = { ...input, prompt: `${input.prompt} ${depth}` };
  let drawn = await drawPicture(input, best);
  if (look.castIn) {
    // (a face hidden ON PURPOSE — a back view, figure-pose.ts: only the outline is asked for, and no face is matched)
    const back = !!(look.backView || look.pose?.hidesFace);
    const stock = back ? null : stockPortrait(look.cast);
    // (a STOCK figure's own colouring, so the light question never takes it for light: footage-cast.ts → ownColouring)
    const colouring = stockPortrait(look.cast) && look.cast ? look.cast.look : "";
    const url = imageRef(base, drawn);
    const [lit, dist] = await Promise.all([castLitLook(url, await seenSmall(drawn, look.seen), back, look.pose, look.signature, !!look.marks, colouring), stock ? stockLikeness(url, stock) : Promise.resolve(null)]);
    const lost = lit ? !lit.visible : false;
    const misposed = !!look.pose && lit ? !lit.posed : false;
    const unsigned = !!look.signature && lit ? !lit.signed : false;
    // (the look at the picture KEPT — its face's place goes on the record: FACE_AT_QUESTION)
    let keptLit: typeof lit = lit;
    // (WHICH features it lacked — each judged on its own; unnamed: all of them — figure-pose.ts → signatureFeatures)
    const features = look.signature ? signatureFeatures(look.signature) : [];
    const lackingOf = (l: { missing: number[] } | null): string[] => (l ? l.missing.map((n) => features[n - 1]).filter(Boolean) : []);
    const lacking = unsigned ? (lackingOf(lit).length ? lackingOf(lit) : features) : [];
    const unlike = dist !== null && dist > LIKENESS_CUT;
    // (a camera's display drawn into the picture — FIVE: the same single redraw, said after the pose)
    const stamped = !!look.marks && !!lit?.marked;
    // (the figure TWICE in it — outside and inside, a "reflection": footage-cast.ts → DOUBLED_QUESTION)
    const doubled = !!look.signature && !!lit?.doubled;
    // (every still prompt is kept on the record — admin-only, ?timing — never rebuilt again: 2026-12-13)
    const check: CastCheck = { what: label, prompts: { first: input.prompt }, ...(stock ? { distance: dist } : {}), ...(lit ? { pasted: lit.pasted, ...(lost ? { lost: true } : {}), ...(look.pose ? { pose: lit.posed } : {}), ...(look.signature ? { signed: lit.signed } : {}), ...(lacking.length ? { lacking } : {}), ...(look.marks ? { marked: lit.marked } : {}), ...(lit.why ? { why: lit.why } : {}) } : {}), kept: "first" };
    if (doubled) check.doubled = true;
    if (lit?.pasted || lost || misposed || unsigned || unlike || stamped || doubled) {
      if (doubled) console.log(`${label} the figure is in the picture twice — drawn again, told to draw them once`);
      if (stamped) console.log(`${label} a camera's display is drawn into the picture — drawn again, told to keep it clean`);
      if (unsigned) console.log(`${label} the figure does not show ${lacking.join(", ") || "their signature"} — drawn again, those FIRST, in the body`);
      if (misposed) console.log(`${label} the figure is not posed as the words say ("${look.pose?.words.slice(0, 80)}") — drawn again, the pose first`);
      console.log(`${label} ${lit?.pasted || lost ? `the figure ${[lit?.pasted ? "looked pasted in" : "", lost ? "was lost in the dark" : ""].filter(Boolean).join(" and ")} (${lit?.why || "no reason given"})` : ""}${(lit?.pasted || lost) && unlike ? " and " : ""}${unlike ? `the face is not theirs (${dist} > ${LIKENESS_CUT})` : ""} — drawn once more`);
      try {
        // (the pose wrong: said FIRST in the redraw, the portrait only who — 2026-12-13, "Corridor, Back Turned")
        const fixed = lit && (lit.pasted || lost) ? `${input.prompt} ${castLitFix(lit.why, lost, lit.pasted, back)}` : input.prompt;
        // (every redraw says the pose FIRST when one is known — "The Hallway Light (2)" redrew for a pasted look and came
        //  back SITTING where the words said "stands": said once, so the copy inside the prompt is taken out)
        const said = look.pose ? poseFirst(look.pose) : "";
        // (…and the camera's own light right after it: said early, and once)
        const lit2 = `${doubled ? `${DOUBLED_FIX} ` : ""}${unsigned && look.signature ? `THE LAST PICTURE MADE THEM ORDINARY: ${look.signature} ` : ""}${stamped ? `${MARKS_FIX} ` : ""}${look.light ? `${look.light} ` : ""}`;
        const rest = (said ? fixed.replace(said, "") : fixed).replace(look.light || "\u0000", "").replace(unsigned && look.signature ? look.signature : "\u0000", "").replace(/ {2,}/g, " ");
        // (…and a lost FEATURE opens it, in physical terms — "the head tipped hard over to one side, about 40 degrees" — before
        //  the pose: 2026-12-13, "The Hallway Light (4)")
        const lost1 = unsigned ? missingFix(lacking) : "";
        //  (…but the POSE still leads, then the lost features — "Hallway Light (2)": the features opening pushed "STANDING
        //  UPRIGHT … NOT sitting" back and all three draws sat her on a chair)
        const redrawPrompt = said || lit2 || lost1 ? `${said ? `${said} ` : ""}${misposed ? "THE LAST PICTURE HAD THE POSE WRONG. " : ""}${lost1 ? `${lost1} ` : ""}${lit2}${rest.trim()}` : fixed;
        check.prompts = { ...check.prompts, again: redrawPrompt };
        const again = await drawPicture({ ...input, prompt: redrawPrompt }, best);
        const d2 = unlike && stock ? await stockLikeness(imageRef(base, again), stock) : null;
        if (unlike) check.again = d2;
        // (the first picture is named in the record when the redraw is kept — so it can be looked at after: 2026-12-13)
        // (THE LIGHT OUTRANKS A SMALL LIKENESS DIFFERENCE — 2026-12-13, "Behind the Hallway Door (2)" kept a PASTED first
        //  because the redraw's face was a hair further: a first redrawn for its light or for being lost is replaced unless
        //  the redraw's face is more than LIGHT_OVER_LIKENESS further off)
        const forLight = !!(lit?.pasted || lost);
        if (!unlike || (d2 !== null && (d2 <= (dist as number) || (forLight && d2 - (dist as number) <= LIGHT_OVER_LIKENESS)))) { check.first = drawn; drawn = again; check.kept = "again"; keptLit = null; }
        // (THE KEPT REDRAW'S POSE IS LOOKED AT TOO — 2026-12-13, "Hallway Light": both draws sat where the words said she
        //  stands, and the second shipped unremarked. Its pose is recorded on the kept picture; a POSE still wrong — the
        //  member's own words — is drawn ONE more time (pasted/lost/likeness stay at one): three stills a take at most)
        if ((look.pose || look.signature || look.marks) && check.kept === "again") {
          const lit3 = await castLitLook(imageRef(base, drawn), await seenSmall(drawn, look.seen), back, look.pose, look.signature, !!look.marks, colouring);
          if (lit3) { check.pose = lit3.posed; if (look.signature) { check.signed = lit3.signed; const lk = lit3.signed ? [] : lackingOf(lit3).length ? lackingOf(lit3) : features; if (lk.length) check.lackingKept = lk; } if (look.marks) check.marked = lit3.marked; }
          if (lit3) { check.pastedKept = lit3.pasted; keptLit = lit3; }
          if (lit3 && look.pose && !lit3.posed) {
            console.log(`${label} the redraw is not posed as the words say either (${lit3.why || "no reason given"}) — drawn a third and last time, the pose first`);
            const thirdPrompt = `${said} THE LAST TWO PICTURES HAD THE POSE WRONG (${(lit3.why || "").slice(0, 120)}). ${redrawPrompt.replace(said, "").replace("THE LAST PICTURE HAD THE POSE WRONG. ", "").trim()}`;
            check.prompts = { ...check.prompts, third: thirdPrompt };
            try {
              const third = await drawPicture({ ...input, prompt: thirdPrompt }, best);
              const lit4 = await castLitLook(imageRef(base, third), await seenSmall(third, look.seen), back, look.pose, look.signature, !!look.marks, colouring);
              // (THE KEPT ONE IS RANKED — "Hallway Light (2)" kept a seated third where the FIRST stood: posed first, then
              //  the fewest features lacking, then the latest drawn)
              const lk = (l: typeof lit4): number => (look.signature && l && !l.signed ? Math.max(1, lackingOf(l).length) : 0);
              const ranked = [{ pic: check.first || "", l: lit, k: "first" as const }, { pic: drawn, l: lit3, k: "again" as const }, { pic: third, l: lit4, k: "third" as const }]
                .map((c, i) => ({ ...c, i, score: (c.l?.posed ? 0 : 100) + lk(c.l) * 10 - i }))
                .filter((c) => c.pic)
                .sort((a, b) => a.score - b.score);
              const top = ranked[0];
              check.second = drawn;
              if (top.k === "third") { drawn = third; check.kept = "third"; }
              else if (top.k === "first") { check.second = drawn; drawn = top.pic; check.kept = "first"; check.third = third; }
              else { check.third = third; check.kept = "again"; }
              check.pose = !!top.l?.posed;
              keptLit = top.l ?? null;
              if (look.signature && top.l) { check.signed = top.l.signed; const k2 = top.l.signed ? [] : lackingOf(top.l).length ? lackingOf(top.l) : features; if (k2.length) check.lackingKept = k2; else delete check.lackingKept; }
              if (look.marks && top.l) check.marked = top.l.marked;
              console.log(`${label} of three draws the ${top.k} is kept (pose ${check.pose ? "right" : "still wrong"})`);
            } catch (e) { console.error(`${label} the third draw did not come — the redraw is kept, pose:false: ${e instanceof Error ? e.message.slice(0, 120) : e}`); }
          }
        }
      } catch (e) { console.error(`${label} the redraw did not come — the first is kept: ${e instanceof Error ? e.message.slice(0, 120) : e}`); }
    }
    if (keptLit?.faceAt) check.faceAt = keptLit.faceAt;
    look.record?.(check);
  } else if (look.marks || look.entrance) {
    // (NOBODY CAST IN IT — 2026-12-13, "Behind the Cake": the first frame of a figure that comes in was never looked at;
    //  it had no doorway for her and a drawn "DEC 24 1978" in it. Looked at once: a drawn display, and where the figure
    //  will come from — and drawn again ONCE, the faults said first. The one with fewer faults is kept, the redraw on a tie)
    const faults = (p: { marked: boolean; entrance: boolean }): number => (p.marked ? 1 : 0) + (look.entrance && !p.entrance ? 1 : 0);
    const pl = await placeLook(imageRef(base, drawn), look.entrance);
    if (pl) {
      const check: CastCheck = { what: label, prompts: { first: input.prompt }, marked: pl.marked, ...(look.entrance ? { entrance: pl.entrance, ...(pl.entrance && pl.where ? { entranceAt: pl.where } : {}) } : {}), ...(pl.why ? { why: pl.why } : {}), kept: "first" };
      if (faults(pl)) {
        console.log(`${label} ${[pl.marked ? "a camera's display is drawn into it" : "", look.entrance && !pl.entrance ? `${look.entrance} is not in it` : ""].filter(Boolean).join(" and ")} (${pl.why || "no reason given"}) — drawn once more`);
        const again = `${placeFix(pl, look.entrance)} ${input.prompt}`;
        check.prompts = { ...check.prompts, again };
        try {
          const d2 = await drawPicture({ ...input, prompt: again }, best);
          const pl2 = await placeLook(imageRef(base, d2), look.entrance);
          if (!pl2 || faults(pl2) <= faults(pl)) { check.first = drawn; drawn = d2; check.kept = "again"; if (pl2) { check.marked = pl2.marked; if (look.entrance) { check.entrance = pl2.entrance; if (pl2.entrance && pl2.where) check.entranceAt = pl2.where; else delete check.entranceAt; } } }
        } catch (e) { console.error(`${label} the redraw did not come — the first is kept: ${e instanceof Error ? e.message.slice(0, 120) : e}`); }
        // (STILL NO WAY IN — "Behind the Cake (2)" kept a redraw with entrance:false and she came up among the family: a
        //  third and last draw for the way in alone, said FIRST, as the pose's is; kept only if it has it)
        if (look.entrance && check.entrance === false) {
          const third = `THE WAY IN, FIRST: ${entranceIn(look.entrance)} ${input.prompt}`;
          check.prompts = { ...check.prompts, third };
          try {
            const d3 = await drawPicture({ ...input, prompt: third }, best);
            const pl3 = await placeLook(imageRef(base, d3), look.entrance);
            if (pl3?.entrance && !pl3.marked) { check.second = drawn; drawn = d3; check.kept = "third"; check.entrance = true; if (pl3.where) check.entranceAt = pl3.where; }
            else console.log(`${label} the third draw has no way in either (${pl3?.why || "no reason given"}) — the last is kept; the take names it in words`);
          } catch (e) { console.error(`${label} the third draw did not come: ${e instanceof Error ? e.message.slice(0, 120) : e}`); }
        }
      }
      look.record?.(check);
    }
  }
  const kept = (await keepClothed({
    url: drawn, ref: (u) => imageRef(base, u),
    redraw: () => drawPicture({ ...input, prompt: `${CLOTHED_FIRST} ${input.prompt}` }, best),
    edit: (u, who) => clothedEditOn(u, who, input.aspect_ratio),
    log: (l) => console.log(`${label} ${l}`),
  })) || drawn;
  // (an edit comes back at its own shape: cut to the take's too)
  return kept === drawn ? kept : fillStill(kept, input.aspect_ratio);
}

/** THE STILL AS A VIEWER MEETS IT (2026-12-13): 480 pixels wide, through the camera's look — a data URL, made here and
 *  its file removed; null when it cannot be made (the question is then asked of the still itself). */
/** THE FIGURE, ENLARGED (footage-cast.ts → figureCrop): its box and a quarter more, 768 px tall — a data URL, or null */
export async function figureCropOf(rel: string, box: [number, number, number, number]): Promise<string | null> {
  const src = path.join(renders(), path.basename(rel.split("?")[0]));
  if (!fs.existsSync(src)) return null;
  const c = figureCrop(box);
  const out = path.join(renders(), `crop-${stamp()}.jpg`);
  try {
    const r = await run("ffmpeg", ["-v", "error", "-y", "-i", src, "-vf", `crop=iw*${c.w}:ih*${c.h}:iw*${c.x}:ih*${c.y},scale=-2:768:flags=lanczos`, "-frames:v", "1", "-q:v", "3", out], 30_000);
    return r.code === 0 && fs.existsSync(out) ? `data:image/jpeg;base64,${fs.readFileSync(out).toString("base64")}` : null;
  } catch { return null; } finally { fs.rmSync(out, { force: true }); }
}

export async function seenSmall(rel: string, seen?: { look?: string; ir?: boolean }): Promise<string | null> {
  const src = path.join(renders(), path.basename(rel.split("?")[0]));
  if (!fs.existsSync(src)) return null;
  const out = path.join(renders(), `small-${stamp()}.jpg`);
  try {
    const r = await run("ffmpeg", ["-v", "error", "-y", "-i", src, "-vf", seenSmallFilter(seen?.look, seen?.ir), "-frames:v", "1", "-q:v", "3", out], 30_000);
    return r.code === 0 && fs.existsSync(out) ? `data:image/jpeg;base64,${fs.readFileSync(out).toString("base64")}` : null;
  } catch { return null; } finally { fs.rmSync(out, { force: true }); }
}

/** THE LOOK FOR A FIGURE PASTED IN (2026-12-13): the vision reader's one question about a still somebody cast is in — null
 *  when it cannot be asked or read (the picture is then taken as it is). */
/** THE LOOK AT A FINISHED CLIP (footage-cast.ts → castRollQuestion): a frame three quarters in — where a figure that
 *  arrives is in by then — beside the portrait. null when it cannot be made (nothing is held up by it). */
/*  …A FIGURE THAT COMES AND GOES is looked at at the MIDDLE OF ITS HOLD (`o.at`, figure-entrance.ts → figureClock) — at
 *  three quarters in it may be gone — and asked, too, whether it is lit like the people or pasted in, seen at a glance,
 *  and (a glimpse) seen WHOLE where only a head and shoulder were asked (2026-12-13, "Behind the Cake"). Recorded only. */
export async function castRollLook(file: string, portrait: string, signature: string, base: string, o: { at?: number | null; lit?: boolean; glimpse?: boolean; ir?: boolean } = {}): Promise<CastCheck | null> {
  try {
    const total = (await secondsOf(file)) || TAKE_SECONDS;
    const at = o.at != null && o.at > 0 && o.at < total ? Math.round(o.at * 10) / 10 : Math.round(total * 0.75 * 10) / 10;
    const out = path.join(renders(), `rolllook-${stamp()}.jpg`);
    const r = await run("ffmpeg", ["-v", "error", "-y", "-ss", String(at), "-i", file, "-frames:v", "1", "-vf", "scale=720:-2", "-q:v", "4", out], 30_000);
    if (r.code !== 0 || !fs.existsSync(out)) return null;
    const frame = `data:image/jpeg;base64,${fs.readFileSync(out).toString("base64")}`;
    try { fs.unlinkSync(out); } catch { /* a scratch frame */ }
    const seen = readCastRoll(await anthropicVision(castRollQuestion(signature, { lit: !!o.lit, glimpse: !!o.glimpse, ...(o.ir ? { ir: true } : {}) }), [imageRef(base, portrait), frame], { maxTokens: 300, model: "claude-sonnet-4-6" }));
    if (!seen) return null;
    console.log(`[take] the finished clip at ${at}s: ${!seen.seen ? "nobody in it" : seen.same ? "it is them" : "NOT them"}${seen.missing.length ? ` — missing: ${seen.missing.join(", ")}` : ""} (${seen.why || "no reason given"})`);
    // (clothes alone never pass: half or more of their signature features missing is NOT them — "The Back Door", Grey as an
    //  ordinary man in a plaid shirt, "shows none of the zombie makeup", was recorded same:true)
    const feats = signatureFeatures(signature);
    const unlike = feats.length > 0 && seen.missing.length >= Math.ceil(feats.length / 2);
    return { what: "[take] the finished clip", same: seen.seen && seen.same && !unlike, missing: seen.missing, ...(o.lit && seen.seen && typeof seen.pasted === "boolean" ? { pasted: seen.pasted } : {}), ...(o.lit && seen.seen && seen.visible === false ? { lost: true } : {}), ...(o.glimpse && seen.seen && typeof seen.whole === "boolean" ? { whole: seen.whole } : {}), ...(seen.why ? { why: seen.why } : {}), at, kept: "recorded" };
  } catch (e) { console.error(`[take] the finished clip could not be looked at: ${e instanceof Error ? e.message.slice(0, 120) : e}`); return null; }
}

/** THE STING AS THE FINISHED FILE HAS IT (scare-dial.ts → STING_HEARD_LOW_DB): where it lands, its hit's low band, the
 *  peak of its first second — and whether it had to be mixed in again (lost on the way: "The Hallway Light (6)"). */
export type StingHeard = { at: number; lowDb: number | null; peakDb: number | null; remixed?: boolean };
async function stingRead(file: string, at: number): Promise<{ low: number | null; peak: number | null }> {
  const [lo, pk] = await Promise.all([
    runFfmpeg(["-hide_banner", "-ss", String(at), "-t", "0.5", "-i", file, "-vn", "-af", STING_LOW_FILTER, "-f", "null", "-"]),
    runFfmpeg(["-hide_banner", "-ss", String(at), "-t", "1", "-i", file, "-vn", "-af", "astats=metadata=0", "-f", "null", "-"]),
  ]);
  return { low: astatsOf(lo.stderr)?.rms ?? null, peak: astatsOf(pk.stderr)?.peak ?? null };
}
export async function stingHeard(file: string, at: number): Promise<StingHeard | null> {
  try {
    const r = await stingRead(file, at);
    if (r.low == null || r.low >= STING_HEARD_LOW_DB || !hasAudioStream(file)) return { at, lowDb: r.low, peakDb: r.peak };
    console.error(`[take] the sting is not in the finished file (its hit at ${r.low} dB) — mixed in again at ${at} s`);
    const tmp = file.replace(/\.mp4$/, "") + ".sting.mp4";
    const m = await runFfmpeg(["-y", "-i", file, "-filter_complex", `[0:a]anull[st0];${stingMix("st0", at, "ast")}`, "-map", "0:v", "-map", "[ast]", "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", tmp]);
    if (m.status !== 0 || !fs.existsSync(tmp) || fs.statSync(tmp).size < 50_000) { fs.rmSync(tmp, { force: true }); return { at, lowDb: r.low, peakDb: r.peak }; }
    fs.renameSync(tmp, file);
    const again = await stingRead(file, at);
    return { at, lowDb: again.low, peakDb: again.peak, remixed: true };
  } catch (e) { console.error(`[take] the sting could not be read: ${e instanceof Error ? e.message.slice(0, 120) : e}`); return null; }
}

/** a clip's frame rate (24 when it cannot be read) */
async function fpsOf(file: string): Promise<number> {
  return new Promise((resolve) => {
    const p = spawn("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=r_frame_rate", "-of", "csv=p=0", file], { stdio: ["ignore", "pipe", "ignore"] });
    let out = "";
    p.stdout.on("data", (d) => { out += String(d); });
    p.on("close", () => { const [n, d] = out.trim().split("/").map(Number); const f = n && d ? n / d : n; resolve(f && Number.isFinite(f) && f >= 8 && f <= 60 ? Math.round(f) : 24); });
    p.on("error", () => resolve(24));
  });
}

/** WHICH FRAME IS THE WHOLE FACE (jump-rework.ts → jumpFaceQuestion): the frames from where the face arrives to the end,
 *  side by side, looked at once — the sharpest whole one; null when none is whole or it cannot be asked */
export async function jumpFaceAt(file: string, land: number, total: number): Promise<number | null> {
  const looks = faceLooks(land, total);
  const out = path.join(renders(), `jface-${stamp()}.jpg`);
  try {
    const ins = looks.flatMap((t) => ["-ss", String(t), "-i", file]);
    const tiles = looks.map((_, i) => `[${i}:v]scale=-2:320,setsar=1[t${i}]`).join(";");
    const graph = looks.length > 1 ? `${tiles};${looks.map((_, i) => `[t${i}]`).join("")}hstack=inputs=${looks.length}[o]` : "[0:v]scale=-2:320[o]";
    const r = await run("ffmpeg", ["-v", "error", "-y", ...ins, "-filter_complex", graph, "-map", "[o]", "-frames:v", "1", "-q:v", "3", out], 60_000);
    if (r.code !== 0 || !fs.existsSync(out)) return null;
    const url = `data:image/jpeg;base64,${fs.readFileSync(out).toString("base64")}`;
    return readJumpFace(await anthropicVision(jumpFaceQuestion(looks.length), [url], { maxTokens: 120, model: "claude-sonnet-4-6" }), looks);
  } catch { return null; } finally { fs.rmSync(out, { force: true }); }
}

/** THE JUMPSCARE REWORKED (jump-rework.ts), before the camera is dressed — a new file beside it, or null (the take goes on
 *  as it was). The run from the sting's second to the face; the face the reader picked, or half a second after it arrives. */
export async function reworkJump(file: string, o: { rushFrom: number; clockAt: number; look: JumpLook }): Promise<{ path: string; record: JumpRecord } | null> {
  try {
    const total = await secondsOf(file);
    if (!total || o.rushFrom >= total - 1) return null;
    const { w, h } = await sizeOf(file);
    if (!w || !h) return null;
    const fps = await fpsOf(file);
    const land = Math.min(total - 0.3, Math.max(o.rushFrom + 0.6, o.clockAt + JUMP_RUSH_S));
    const read = await jumpFaceAt(file, land, total);
    const faceAt = read ?? Math.min(total - 0.2, land + 0.5);
    const audio = hasAudioStream(file);
    const { graph, plan } = jumpGraph({ rushFrom: o.rushFrom, land, faceAt, seconds: Math.round(total * 1000) / 1000, fps, w, h, look: o.look, fault: jumpFaultOn(process.env.JUMP_FAULT) }, audio);
    const gfile = path.join(renders(), `jump-${stamp()}.txt`);
    const out = path.join(path.dirname(file), `jump-${stamp()}.mp4`);
    fs.writeFileSync(gfile, graph);
    try {
      const r = await run("ffmpeg", ["-v", "error", "-y", "-i", file, "-filter_complex_script", gfile, "-map", "[v]", ...(audio ? ["-map", "[a]", "-c:a", "aac", "-b:a", "160k"] : []), "-c:v", "libx264", "-crf", "18", "-preset", "veryfast", "-pix_fmt", "yuv420p", "-r", String(fps), "-movflags", "+faststart", out], 180_000);
      if (r.code !== 0 || !fs.existsSync(out)) { console.error(`[take] the jumpscare could not be reworked: ${r.err.slice(-200)}`); fs.rmSync(out, { force: true }); return null; }
    } finally { fs.rmSync(gfile, { force: true }); }
    const record: JumpRecord = { ...plan.record, faceRead: read != null };
    console.log(`[take] the jumpscare reworked: ${JSON.stringify(record)}`);
    return { path: out, record };
  } catch (e) { console.error(`[take] the jumpscare could not be reworked: ${e instanceof Error ? e.message.slice(0, 120) : e}`); return null; }
}

/** THE STING WHERE THE RUSH IS (scare-dial.ts → rushOnset): the clip's last RUSH_LOOK_S seconds read for the frame its big
 *  change starts — the clock's second when nothing clear is found. Never earlier than those last seconds, never past the end. */
export async function rushAt(file: string, clockAt: number): Promise<number> {
  try {
    const total = await secondsOf(file);
    if (!total) return clockAt;
    const from = Math.max(0, Math.round((total - RUSH_LOOK_S) * 100) / 100);
    const out = path.join(renders(), `rush-${stamp()}.txt`);
    const esc = out.replace(/\\/g, "/").replace(/:/g, "\\:");
    const r = await run("ffmpeg", ["-v", "error", "-y", "-ss", String(from), "-i", file, "-an", "-vf", `scale=160:-2,select='gte(scene,0)',metadata=print:file=${esc}`, "-f", "null", "-"], 60_000);
    const text = r.code === 0 && fs.existsSync(out) ? fs.readFileSync(out, "utf8") : "";
    try { fs.unlinkSync(out); } catch { /* a scratch file */ }
    const at = rushOnset(sceneScoresOf(text, from));
    if (at == null) return clockAt;
    // (a change after the clock is the face arriving, not the run starting — scare-dial.ts → stingPlace)
    const placed = Math.min(Math.max(stingPlace(at, clockAt), from), Math.max(from, total - 0.3));
    console.log(`[take] the rush starts at ${placed} s (the clock said ${clockAt} s) — the sting goes there`);
    return placed;
  } catch { return clockAt; }
}

/** HOW LONG THEY ARE SEEN in a finished clip (footage-cast.ts → seenQuestion): every SEEN_STEP s, one grid, one question —
 *  null when it cannot be made or read. Recorded only. */
export async function castSeenSpan(file: string, portrait: string, signature: string, base: string, at?: string | null): Promise<CastCheck | null> {
  try {
    const total = (await secondsOf(file)) || TAKE_SECONDS;
    const n = Math.max(1, Math.min(30, Math.floor(total / SEEN_STEP)));
    const rows = Math.ceil(n / SEEN_COLS);
    const out = path.join(renders(), `seenspan-${stamp()}.jpg`);
    const r = await run("ffmpeg", ["-v", "error", "-y", "-i", file, "-vf", `fps=${1 / SEEN_STEP},crop=iw*${seenCrop(at).w}:ih:iw*${seenCrop(at).x}:0,scale=360:-2,tile=${SEEN_COLS}x${rows}:padding=4`, "-frames:v", "1", "-q:v", "4", out], 60_000);
    if (r.code !== 0 || !fs.existsSync(out)) return null;
    const grid = `data:image/jpeg;base64,${fs.readFileSync(out).toString("base64")}`;
    try { fs.unlinkSync(out); } catch { /* a scratch picture */ }
    const frames = readSeenFrames(await anthropicVision(seenQuestion(n, signature), [imageRef(base, portrait), grid], { maxTokens: 200, model: "claude-sonnet-4-6" }), n);
    if (!frames) return null;
    const span = seenSpan(frames);
    console.log(`[take] seen across the clip: ${span ? `${span.seenS} s (${span.seenFrom}–${span.seenTo} s)` : "not at all"}`);
    return { what: "[take] seen across the clip", kept: "recorded", ...(span || { seenS: 0 }) };
  } catch (e) { console.error(`[take] the clip could not be sampled: ${e instanceof Error ? e.message.slice(0, 120) : e}`); return null; }
}

/** THE LOOK AT A STILL NOBODY CAST IS IN (footage-cast.ts → placeQuestion): a camera's display drawn in, and where a figure
 *  will come from — null when it cannot be asked or read (the picture is then taken as it is). */
export async function placeLook(url: string, entrance?: string | null): Promise<{ marked: boolean; entrance: boolean; why: string; where?: "left" | "centre" | "right" } | null> {
  try { return readPlaceLook(await anthropicVision(placeQuestion(entrance), [url], { maxTokens: 160, model: "claude-sonnet-4-6" })); }
  catch (e) { console.error(`[take] the place look could not be made — the picture is taken as it is: ${e instanceof Error ? e.message.slice(0, 120) : e}`); return null; }
}
/** THE TAKE'S SIDES, read (still-fill.ts → edgeWedge, wedgeZoom): small grey frames, two a second — the zoom that hides
 *  any black wedges, 1 when there are none or it cannot be read. */
export async function wedgesIn(file: string): Promise<number> {
  const W = 270, H = 480, out = path.join(renders(), `wedge-${stamp()}.gray`);
  try {
    const r = await run("ffmpeg", ["-v", "error", "-y", "-i", file, "-vf", `fps=2,scale=${W}:${H}:flags=area,format=gray`, "-f", "rawvideo", out], 60_000);
    if (r.code !== 0 || !fs.existsSync(out)) return 1;
    const buf = fs.readFileSync(out), n = Math.floor(buf.length / (W * H));
    const widths: number[] = [];
    for (let i = 0; i < n; i++) widths.push(edgeWedge(buf.subarray(i * W * H, (i + 1) * W * H), W, H));
    return wedgeZoom(widths, W);
  } catch { return 1; } finally { fs.rmSync(out, { force: true }); }
}
export async function castLitLook(url: string, small?: string | null, backView = false, pose: FigurePose | null = null, signature = "", marks = false, colouring = ""): Promise<{ pasted: boolean; visible: boolean; posed: boolean; signed: boolean; marked: boolean; why: string; missing: number[]; doubled?: boolean; faceSmall?: boolean; faceAt?: [number, number]; figureBox?: [number, number, number, number]; cropJudged?: boolean } | null> {
  try {
    const l = settleLit(readCastLit(await anthropicVision(castLitQuestion({ backView, pose, ...(signature ? { signature } : {}), ...(marks ? { marks } : {}), ...(colouring ? { colouring } : {}) }), [url, small || url], { maxTokens: 300, model: "claude-sonnet-4-6" })), { pose, signature });
    // (A SMALL FIGURE'S SIGNATURE, JUDGED AGAIN UP CLOSE — footage-cast.ts → FIGURE_BOX_QUESTION: one more look, never a draw)
    const b = l?.figureBox;
    // (…and ANY figure whose features read as lacking, before a redraw is spent — 2026-12-14, "End of the Hallway": at 45% of
    //  the height all four were "lacking", her face read as "a white mask", the kept still plainly had them)
    if (!l || !signature || l.signed || !b) return l;
    const crop = await figureCropOf(url, b);
    if (!crop) return l;
    const again = readCropSigned(await anthropicVision(cropSignedQuestion(signature, backView), [crop], { maxTokens: 120, model: "claude-sonnet-4-6" }));
    if (!again) return l;
    console.log(`[take] a small figure (${Math.round((b[3] - b[1]) * 100)}% of the height) judged again up close: ${again.signed ? "signed" : `missing ${again.missing.join(", ") || "some"}`} (was missing ${l.missing.join(", ") || "all"})`);
    return { ...l, signed: again.signed, missing: again.missing, cropJudged: true };
  }
  catch (e) { console.error(`[take] the light look could not be made — the picture is taken as it is: ${e instanceof Error ? e.message.slice(0, 120) : e}`); return null; }
}

/** The take itself, started on `first` and told to arrive at `scene`: fal's standard tier, then the same
 *  model elsewhere. A refused or failed render is not billed, so falling through never pays twice. `seconds`:
 *  a handheld take is TAKE_SECONDS; a house take is longer.
 *  A ROLL IS PAID FOR FROM THE MOMENT IT IS ASKED FOR, minutes before it exists — and a found-footage film has three
 *  in the air at once (2026-11-25). So the asking is said (`onSubmit`: its host, model and id, kept as ckRoll), and a
 *  job that stopped with a roll in the air WAITS FOR THAT ROLL (`pending`) instead of asking — and paying — again.
 *  When it cannot be had (it failed; its host has forgotten it), the take is rolled afresh. */
/** ONE TRY AT A ROLL, for the record (2026-12-13, "Behind the Cake": the roll step took 512 s where a POV's took ~240 s,
 *  and nothing said whether a host failed first) — the host, its seconds, and why it failed when it did */
export type RollTry = { host: string; s: number; ok: boolean; why?: string; /** the references handed in: the scene, and the portrait as a second */ refs?: number; /** a roll left in the air by a stopped job, waited for */ resumed?: boolean };
export async function rollTake(o: { first: string; scene: string; direction: (ref: string) => string; aspect: "9:16" | "16:9"; seconds?: number; /** the frame it must END on (no reference picture then) */ last?: string; /** WHO the thing is — its portrait, the SECOND reference beside the scene (never with an end frame) */ who?: string; pending?: string; onSubmit?: (handle: string) => Promise<void> | void; /** every try, as it ends */ onTry?: (t: RollTry) => void }): Promise<{ url: string; host: string }> {
  const t0 = Date.now();
  const refs = o.last ? 0 : o.who ? 2 : 1;
  const tried = (host: string, ok: boolean, why?: string, resumed?: boolean): void => { try { o.onTry?.({ host, s: Math.round((Date.now() - t0) / 100) / 10, ok, ...(why ? { why: why.slice(0, 160) } : {}), refs, ...(resumed ? { resumed } : {}) }); } catch { /* the record only */ } };
  const secs = Math.max(3, Math.min(15, Math.round(o.seconds ?? TAKE_SECONDS)));
  if (o.pending) {
    const [host, model, id] = o.pending.split("|");
    if (host && model && id) {
      try { const url = host.startsWith("fal") ? await falVideoPoll(model, id, TAKE_POLL_MS) : await repPoll(id, TAKE_POLL_MS, "take"); tried(host, true, undefined, true); return { url, host }; }
      catch (e) { console.error(`[take] the roll left in the air could not be had — rolled afresh: ${e instanceof Error ? e.message.slice(0, 160) : e}`); tried(host, false, e instanceof Error ? e.message : String(e), true); }
    }
  }
  const asked = async (host: string, model: string, id: string): Promise<string> => { try { await o.onSubmit?.(`${host}|${model}|${id}`); } catch { /* the roll is what matters */ } return id; };
  const viaFal = (host: string, model: string) => async () => falVideoPoll(model, await asked(host, model, await falVideoSubmit(model, { startImage: o.first, ...(o.last ? { endImage: o.last } : { referenceImages: o.who ? [o.scene, o.who] : [o.scene] }), prompt: o.direction(TAKE_REF.fal), generateAudio: true, durationSec: secs, aspect: o.aspect })), TAKE_POLL_MS);
  // (the pro tier — 1080p — first: the owner, of the picture, 2026-11-24: "upgrade the best image possible")
  const order: Array<{ host: string; fal: boolean; go: () => Promise<string> }> = [
    { host: "fal kling 3 omni", fal: true, go: viaFal("fal kling 3 omni", o.last ? FAL_OMNI_ENDS : FAL_OMNI) },
    { host: "fal kling 3 omni standard", fal: true, go: viaFal("fal kling 3 omni standard", o.last ? FAL_OMNI_ENDS_STD : FAL_OMNI_STD) },
    { host: "replicate kling 3 omni", fal: false, go: async () => repPoll(await asked("replicate kling 3 omni", REP_OMNI, await repCreate(REP_OMNI, { prompt: o.direction(TAKE_REF.replicate), start_image: o.first, ...(o.last ? { end_image: o.last } : { reference_images: o.who ? [o.scene, o.who] : [o.scene] }), generate_audio: true, duration: secs, mode: "pro" })), TAKE_POLL_MS, "take") },
  ];
  let last = "no host";
  for (const h of order) {
    if (h.fal && !falEnabled()) continue;
    if (!h.fal && !process.env.REPLICATE_API_TOKEN) continue;
    const h0 = Date.now();
    try { const url = await h.go(); tried(h.host, true); return { url, host: h.host }; }
    catch (e) { last = `${h.host}: ${e instanceof Error ? e.message.slice(0, 160) : e}`; console.error(`[take] ${last} (after ${Math.round((Date.now() - h0) / 1000)} s)`); tried(h.host, false, e instanceof Error ? e.message : String(e)); }
  }
  throw new Error(`[take] the take could not be rolled — ${last}`);
}

/** WHAT A MAKER HANDS rollTake ABOUT ROLLS IN THE AIR: the one a stopped job left there (`left`: its ckRoll — handed
 *  over ONCE, for the take's first roll; a roll asked for after that is a new one), and the word, kept as ckRoll,
 *  that one has been asked for. */
export function inTheAir(left: string | undefined, ckpt: (patch: Record<string, unknown>) => Promise<void>): () => { pending?: string; onSubmit: (handle: string) => Promise<void> } {
  let pending = left;
  return () => { const p = pending; pending = undefined; return { ...(p ? { pending: p } : {}), onSubmit: (handle: string) => ckpt({ ckRoll: handle }) }; };
}

/** A rolled take, fetched and on the disk the moment it exists. */
export async function keepRoll(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`[take] the take could not be fetched: ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 100_000) throw new Error("[take] the take came back empty");
  const name = `takeraw-${stamp()}.mp4`;
  fs.writeFileSync(path.join(renders(), name), buf);
  try { await mirrorRender(name, buf); } catch { /* the disk copy is what is used */ }
  return name;
}

/** What is said in a take, as lines with their times — or null when it could not be heard. (No alignment:
 *  a take with nothing said in it is the usual case, and the aligner fails on one.) */
export async function heard(base: string, fileName: string): Promise<Array<{ at: number; text: string }> | null> {
  if (!base || !process.env.REPLICATE_API_TOKEN || inline()) return null;
  // (nothing in the voice band → nothing said, never sent to be heard; a short take is waited on 30 s at most —
  //  clip-trim.ts → soundedSeconds, heardPollMs)
  const file = path.join(renders(), path.basename(fileName));
  const seconds = await secondsOf(file).catch(() => 0);
  try {
    if (!(await hasAudioStream(file))) return [];
    if (seconds > 0) {
      const band = await runFfmpeg(["-hide_banner", "-i", file, "-vn", "-af", SPEECH_BAND_FILTER, "-f", "null", "-"]);
      const sounded = soundedSeconds(band.stderr, seconds);
      if (sounded < HEARD_MIN_SOUND_S) { console.log(`[take] nothing in the voice band (${sounded}s of ${seconds}s) — not sent to be heard`); return []; }
    }
  } catch { /* the look failed: listen as before */ }
  try {
    const words = wordsFromWhisperx(await repPoll(await createWhisperx(`${base}/renders/${fileName}`, "en"), heardPollMs(seconds), "take-words")) as Array<{ start: number; end: number; word?: string; text?: string }>;
    const lines: Array<{ at: number; text: string }> = [];
    let prevEnd = -9;
    for (const w of words) {
      const t = String(w.word ?? w.text ?? "").trim();
      if (!t) continue;
      if (lines.length && w.start - prevEnd < 0.7) lines[lines.length - 1].text += ` ${t}`;
      else lines.push({ at: Math.round(w.start * 10) / 10, text: t });
      prevEnd = w.end;
    }
    return lines.slice(0, 12);
  } catch (e) {
    console.error(`[take] not heard: ${e instanceof Error ? e.message.slice(0, 140) : e}`);
    return null;
  }
}
export const wordsIn = (said: Array<{ text: string }> | null): number => (said || []).reduce((n, l) => n + l.text.split(/\s+/).filter(Boolean).length, 0);

/** How long a sound or a film is, in seconds (0 when it cannot be read). */
export async function secondsOf(file: string): Promise<number> {
  return new Promise((resolve) => {
    const p = spawn("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file], { stdio: ["ignore", "pipe", "ignore"] });
    let out = "";
    p.stdout.on("data", (d) => { out += String(d); });
    p.on("close", () => resolve(Number(out.trim()) || 0));
    p.on("error", () => resolve(0));
  });
}

/** A film's picture size (0×0 when it cannot be read). */
export async function sizeOf(file: string): Promise<{ w: number; h: number }> {
  return new Promise((resolve) => {
    const p = spawn("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", file], { stdio: ["ignore", "pipe", "ignore"] });
    let out = "";
    p.stdout.on("data", (d) => { out += String(d); });
    p.on("close", () => { const [w, h] = out.trim().split(",").map(Number); resolve({ w: w || 0, h: h || 0 }); });
    p.on("error", () => resolve({ w: 0, h: 0 }));
  });
}

/** One line in a voice → a sound file on the disk (its name), or "" when the voice would not speak. The better
 *  voice model first, the quick one if it blips. */
async function sayLine(text: string, voice: { id: string; emotion: string; speed: number }): Promise<string> {
  for (const model of ["minimax/speech-02-hd", "minimax/speech-02-turbo"]) {
    try {
      const url = await repPoll(await repCreate(model, { text, voice_id: voice.id, emotion: voice.emotion, speed: voice.speed }), 3 * 60_000, "take-voice");
      const res = await fetch(String(url));
      if (!res.ok) throw new Error(`fetch ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 2_000) throw new Error("empty");
      const name = `takesay-${stamp()}.mp3`;
      fs.writeFileSync(path.join(renders(), name), buf);
      return name;
    } catch (e) { console.error(`[take] ${model} would not speak: ${e instanceof Error ? e.message.slice(0, 120) : e}`); }
  }
  return "";
}

/** One line of the one filming, PERFORMED (take.ts → TAKE_ACTED): ElevenLabs v3 told how to say it — "" when it would
 *  not speak (the caller falls back to sayLine). */
async function actLine(text: string, acting: string, v?: FilmVoice): Promise<string> {
  try {
    const a = v || TAKE_ACTED;
    const input = { prompt: `${acting ? `${acting} ` : ""}${text}`, voice: a.voice, stability: a.stability, style: a.style, speed: a.speed, similarity_boost: 0.75, language_code: "en" };
    const url = await repPoll(await repCreate("elevenlabs/v3", input), 3 * 60_000, "take-voice");
    const res = await fetch(String(url));
    if (!res.ok) throw new Error(`fetch ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 2_000) throw new Error("empty");
    const name = `takesay-${stamp()}.mp3`;
    fs.writeFileSync(path.join(renders(), name), buf);
    return name;
  } catch (e) { console.error(`[take] the acted voice would not speak — the plain one says it: ${e instanceof Error ? e.message.slice(0, 120) : e}`); return ""; }
}

/** THE SECONDS A TAKE CUTS AT (take.ts → cutsAt — the owner: "the cut is far too obvious"): every frame's brightness
 *  and scene score, read from ffmpeg as it goes (a whole take's log is far longer than `run` keeps). [] when it
 *  cannot be read — a take that cannot be looked at is kept as it is. */
export function cutsIn(file: string, maxMs = 120_000): Promise<number[]> {
  return new Promise((resolve) => {
    const p = spawn("ffmpeg", withThreadCap(cutLookArgs(file)), { stdio: ["ignore", "ignore", "pipe"] }); // one decoding thread (ffmpeg-threads.ts)
    let kept = "", rest = "";
    const keep = (text: string) => { for (const l of text.split("\n")) if (/pts_time:|YAVG=|scene_score=/.test(l)) kept += `${l}\n`; };
    p.stderr.on("data", (d) => { rest += String(d); const i = rest.lastIndexOf("\n"); if (i >= 0) { keep(rest.slice(0, i)); rest = rest.slice(i + 1); } });
    const timer = setTimeout(() => { try { p.kill("SIGKILL"); } catch { /* gone */ } }, maxMs);
    p.on("close", (code) => { clearTimeout(timer); keep(rest); resolve(code === 0 ? cutsAt(framesOf(kept)) : []); });
    p.on("error", () => { clearTimeout(timer); resolve([]); });
  });
}

/** How loud a take's own room is, and whether it has a sound at all. */
async function roomOf(file: string): Promise<{ hasSound: boolean; roomDb: number | null }> {
  const probe = await run("ffmpeg", ["-v", "info", "-i", file, "-vn", "-af", "volumedetect", "-f", "null", "-"], 60_000);
  const mean = /mean_volume:\s*(-?[\d.]+) dB/.exec(probe.err);
  return { hasSound: /Audio:/.test(probe.err), roomDb: mean ? Number(mean[1]) : null };
}

/** THE VOICE BEHIND THE CAMERA, laid over the take's own room (take.ts → takeSound). Returns the voiced
 *  take's file name and the lines as they were placed — or null when nothing could be laid on (the caller
 *  keeps the take as it is). The picture is copied, never re-encoded. */
async function voiceTake(rawName: string, take: Take, trimmed = 0, filmVoice?: FilmVoice, words: { idea?: string; hand?: boolean } = {}, rec: VoiceRecord = { lines: [], dropped: [] }): Promise<{ name: string; lines: Array<{ at: number; text: string; radio?: true }> } | null> {
  const dir = renders();
  const said: string[] = [];
  try {
    // (a take that starts after its cut: every line that much earlier)
    // THE ONE FILMING IS SILENT unless the idea gives them words; then ONE line, checked — filmer-words.ts (2026-12-13).
    // A drama's officer is a part written for the card, and the radio is the dispatcher's: they pass as they are.
    const all = shiftLines(takeLines(take), trimmed);
    const gate = take.genre === "drama" ? { kept: all, dropped: [] } : filmerLines(all, { allowed: ideaGivesWords(words.idea), foundAt: TAKE_OPENS_SECONDS - trimmed });
    rec.dropped.push(...gate.dropped);
    for (const d of gate.dropped) console.log(`[take] the one filming's line "${d.text}" is dropped — ${d.reason}`);
    const asked = gate.kept;
    if (!asked.length) return null;
    const spoken: Array<{ at: number; text: string; radio?: true; file: string; seconds: number }> = [];
    const own = asked.filter((l) => !l.radio);
    for (const l of asked) {
      // (the one filming in a scare: PERFORMED — scared and whispered, then terrified (take.ts → TAKE_ACTED); the plain
      //  fearful voice only when that will not speak. An officer in a drama, firm; the dispatcher in a radio's own)
      const voice = l.radio ? TAKE_RADIO_VOICE : take.genre === "drama" ? TAKE_OFFICER_VOICE : TAKE_VOICE;
      // (a FILM's line carries the mood its writer picked — take.ts → TAKE_MOODS: somebody annoyed at a noise is not
      //  whispering in terror — and the plain voice behind it is asked for the same; one take's lines carry none)
      const manner = take.genre !== "drama" && !l.radio ? takeActing(own.indexOf(l), own.length, l.mood, words.idea) : "";
      const acted = !l.radio && take.genre !== "drama" ? await actLine(l.text, manner, filmVoice) : "";
      const plain = moodVoice(filmVoice && !l.radio ? { ...voice, id: filmVoice.plainId } : voice, l.mood);
      const file = acted || await sayLine(l.text, plain);
      if (!file) continue;
      rec.lines.push({ at: l.at, text: l.text, voice: acted ? `elevenlabs/v3 ${(filmVoice || TAKE_ACTED).voice}` : `minimax ${plain.id}`, manner: acted ? manner : plain.emotion, ...(l.radio ? { radio: true as const } : {}) });
      said.push(file);
      spoken.push({ ...l, file, seconds: await secondsOf(path.join(dir, file)) });
    }
    const rawPath = path.join(dir, rawName);
    const total = (await secondsOf(rawPath)) || TAKE_SECONDS;
    const placed = placeLines(spoken, total);
    if (!placed.length) return null;
    // how loud the take's own room is, and whether it has a sound at all
    const { hasSound, roomDb } = await roomOf(rawPath);
    const out = `takevoiced-${stamp()}.mp4`;
    const args = ["-v", "error", "-y", "-i", rawPath];
    for (const l of placed) args.push("-i", path.join(dir, l.file));
    args.push("-f", "lavfi", "-t", String(total), "-i", TAKE_HISS,
      "-filter_complex", takeSound({ lines: placed, roomDb, hasSound, hand: !!words.hand }),
      "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-t", String(total), "-movflags", "+faststart", path.join(dir, out));
    const r = await run("ffmpeg", args, 120_000);
    if (r.code !== 0 || !fs.existsSync(path.join(dir, out)) || fs.statSync(path.join(dir, out)).size < 50_000) throw new Error(r.err.slice(-240) || "no file");
    return { name: out, lines: placed.map((l) => ({ at: l.at, text: l.text, ...(l.radio ? { radio: true as const } : {}) })) };
  } catch (e) {
    console.error(`[take] the voice could not be laid on — the take ships without it: ${e instanceof Error ? e.message.slice(0, 200) : e}`);
    return null;
  } finally {
    for (const f of said) fs.rmSync(path.join(dir, f), { force: true });
  }
}

/** THE ROOM ON ITS OWN — a take nobody speaks over (a house camera's): its room lifted to a real level with the
 *  microphone's low hiss under it (takeSound with no lines). The file's name, or null (the take is kept as it
 *  is). The picture is copied, never re-encoded. */
/** ONE TAKE'S LENGTH, MADE REAL (take-length.ts): the finished file measured, and one over `most` seconds cut to it — a
 *  new file on the renders disk and its mirror. Throws when it cannot be cut. */
export async function capLength(name: string, most: number): Promise<string> {
  const c = capFile(renders(), name, most, `capped-${stamp()}.mp4`);
  if (c.name === name) return name;
  console.log(`[take] the finished file was ${c.was.toFixed(2)} s — cut to ${c.now.toFixed(2)} s (its rule: ${most} s at most)`);
  try { await mirrorRender(c.name, fs.readFileSync(path.join(renders(), c.name))); } catch { /* the disk copy is what is used */ }
  return c.name;
}

export async function roomTake(rawName: string, hand = false): Promise<string | null> {
  const dir = renders(), rawPath = path.join(dir, rawName);
  try {
    const total = (await secondsOf(rawPath)) || TAKE_SECONDS;
    const { hasSound, roomDb } = await roomOf(rawPath);
    const out = `takeroom-${stamp()}.mp4`;
    const r = await run("ffmpeg", ["-v", "error", "-y", "-i", rawPath, "-f", "lavfi", "-t", String(total), "-i", TAKE_HISS,
      "-filter_complex", takeSound({ lines: [], roomDb, hasSound, hand }),
      "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-t", String(total), "-movflags", "+faststart", path.join(dir, out)], 120_000);
    if (r.code !== 0 || !fs.existsSync(path.join(dir, out)) || fs.statSync(path.join(dir, out)).size < 50_000) throw new Error(r.err.slice(-240) || "no file");
    return out;
  } catch (e) {
    console.error(`[take] the room could not be lifted — the take keeps its own sound: ${e instanceof Error ? e.message.slice(0, 200) : e}`);
    return null;
  }
}

/** What a take is dressed with — everything camera-dress.ts takes but the fonts, which are found here. */
export type TakeDress = Omit<DressOptions, "font" | "fontThin" | "fontMono" | "held"> & {
  /** THE JUMPSCARE'S STING (scare-dial.ts): the second the rush lands — a hard hit mixed into the sound there */
  sting?: number;
  /** THE PHONE, SEEN IN A HAND (the owner, 2026-12-12: "Maybe it can be a toggle … Hand would need to match skin color
   *  of who is recording"): the hand's skin tone, as the member picked it — its picture is found here. */
  hand?: string;
};

/** The picture of a hand in that tone holding the phone — when the phone is held, the hand is asked for, the picture
 *  is there and PHONE_HELD is not "off" (the kill switch). Else undefined: the screen fills the frame. */
export function heldHand(look: TakeDress, env: string | undefined = process.env.PHONE_HELD): string | undefined {
  const tone = look.look === "phone" ? handToneOf(look.hand) : undefined;
  if (!tone || env === "off") return undefined;
  const file = path.join(process.cwd(), "public", "overlays", `phone-hand-${tone}.png`);
  return fs.existsSync(file) ? file : undefined;
}

/** One try at dressing a take, as the piece's record keeps it (meta.dress — the archive's ?timing shows it): which
 *  version of the look, whether it rendered, how long it took, and — when it did not — the tail of ffmpeg's own words.
 *  (2026-12-13: a Creepy VHS take was delivered as the RAW engine file — clean HD, no tape, no sound treatment — and
 *   nothing anywhere said the dress had failed. Never again silently.) */
export type DressTry = { look: string; variant: "full" | "plain" | "unheld"; ok: boolean; ms: number; err?: string; timedOut?: boolean };

/** HOW LONG A DRESS MAY RUN (2026-12-13, the second live lesson: the first tape dress crawled for minutes on the
 *  server's shared CPU, and the 600 s it was allowed only made the member wait): the full look DRESS_FULL_MS, then the
 *  plain one DRESS_PLAIN_MS, then the job fails and is refunded. Each is stopped — its ffmpeg killed — at its limit. */
export const DRESS_FULL_MS = 150_000;
export const DRESS_PLAIN_MS = 90_000;
/** …but the OTHER looks were never made cheap (measured 2026-12-13, one thread, a 10 s take: camcorder 48 s, house
 *  49 s, phone held 36 s, POV 33 s, doorbell 25 s, phone 11 s — the tape now 4 s): 150 s would fail a camcorder or a
 *  house take on the server outright. They keep the 300 s they had before the 600 s, until they are made cheap too. */
export const DRESS_OTHER_FULL_MS = 300_000;
export const dressFullMs = (look: string): number => (look === "vhs" ? DRESS_FULL_MS : DRESS_OTHER_FULL_MS);
export type DressLimits = {
  fullMs?: number; plainMs?: number;
  /** stops the dress (its ffmpeg killed) — the lab probe's request, gone */
  signal?: AbortSignal;
  /** told of every try as it ends (the job's checkpoint: a running or falling-back job shows them before any piece exists) */
  onTry?: (tries: DressTry[]) => void | Promise<void>;
};

/** One dress, one try. */
async function dressOnce(inPath: string, look: TakeDress, variant: DressTry["variant"], tries: DressTry[], maxMs: number, lim: DressLimits): Promise<string | null> {
  const t0 = Date.now();
  try {
    const fonts = await overlayFonts(8_000);
    // (the owner, 2026-12-12, of the first phone seen in a hand: "looks like a fake hand. Just go back to the old
    //  method" — then: "Maybe it can be a toggle". The member's own switch: off, the screen fills the frame)
    const { hand: _tone, sting, ...worn } = look;
    const d = dressFilter({ ...worn, ...(variant === "plain" ? { plain: true } : {}), held: variant === "unheld" ? undefined : heldHand(look), font: fonts.font, fontThin: fonts.thin, fontMono: fonts.mono });
    const dir = renders(), id = stamp();
    const inputs = ["-i", inPath];
    if (d.chrome) {
      const cs = path.join(dir, `take-${id}-chrome.txt`), png = path.join(dir, `take-${id}-chrome.png`);
      fs.writeFileSync(cs, d.chrome);
      const c = await run("ffmpeg", ["-v", "error", "-y", "-filter_complex_script", cs, "-map", "[c]", "-frames:v", "1", png], 60_000, lim.signal);
      fs.rmSync(cs, { force: true });
      if (c.code !== 0) throw new Error(`chrome: ${c.err.slice(-600)}`);
      inputs.push("-i", png);
    }
    for (const p of d.extra || []) inputs.push("-i", p);
    const script = path.join(dir, `take-${id}-graph.txt`), out = path.join(dir, `take-${id}.mp4`);
    // (THE JUMPSCARE'S STING — scare-dial.ts: mixed in at the rush, under the peak ceiling; a take with no sound gets none)
    const stung = typeof sting === "number" && Number.isFinite(sting) && hasAudioStream(inPath);
    const graph = stung ? `${d.filter};${d.audioInGraph ? "[a]anull[st0]" : `[0:a]${d.audio || "anull"}[st0]`};${stingMix("st0", sting as number, "ast")}` : d.filter;
    fs.writeFileSync(script, graph);
    // (a time-lapse re-times the sound with the picture, inside the graph: [a] is its sound then)
    const sound = stung ? ["-map", "[ast]"] : d.audioInGraph ? ["-map", "[a]"] : ["-map", "0:a?", ...(d.audio ? ["-af", d.audio] : [])];
    // (1080p has twice the pixels of 720p: a little more room for its grain — the size the graph WRITES decides it)
    const size = d.size || { w: look.w, h: look.h };
    const hd = size.w * size.h > 1_500_000;
    const left = Math.max(1_000, maxMs - (Date.now() - t0));
    const r = await run("ffmpeg", ["-v", "error", "-y", ...inputs, "-filter_complex_script", script, "-map", "[v]", ...sound,
      "-c:v", "libx264", "-preset", d.preset || "medium", "-crf", "22", "-maxrate", hd ? "10M" : "7M", "-bufsize", hd ? "20M" : "14M", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", out], left, lim.signal);
    fs.rmSync(script, { force: true });
    for (const f of fs.readdirSync(dir)) if (f.startsWith(`take-${id}-chrome`)) fs.rmSync(path.join(dir, f), { force: true });
    const ms = Date.now() - t0;
    if (r.code !== 0 || !fs.existsSync(out) || fs.statSync(out).size < 50_000) {
      fs.rmSync(out, { force: true });
      const timedOut = ms >= maxMs - 1_000;
      throw Object.assign(new Error((timedOut ? `stopped at its limit, ${Math.round(ms / 1000)} s — ` : lim.signal?.aborted ? "stopped: the request went away — " : `ffmpeg exit ${r.code} — `) + (r.err.slice(-600).trim() || "no file")), { timedOut });
    }
    tries.push({ look: look.look, variant, ok: true, ms });
    console.log(`[take] the ${look.look} look (${variant}) dressed in ${(ms / 1000).toFixed(1)} s`);
    return out;
  } catch (e) {
    const err = (e instanceof Error ? e.message : String(e)).slice(-600);
    tries.push({ look: look.look, variant, ok: false, ms: Date.now() - t0, err, ...((e as { timedOut?: boolean })?.timedOut ? { timedOut: true } : {}) });
    console.error(`[take] the ${look.look} look (${variant}) did not render after ${((Date.now() - t0) / 1000).toFixed(1)} s: ${err}`);
    return null;
  } finally {
    try { await lim.onTry?.(tries.slice()); } catch { /* the record is not worth failing a dress for */ }
  }
}

/** The take dressed as its camera. When the full look will not render it is tried again in a simpler form — the VHS
 *  tape's plain dress (camera-dress.ts → vhsPlainDress), a held phone without its hand — and every try is written into
 *  `tries` (the piece's meta.dress). Null when nothing rendered: the caller must NOT ship the raw take (mustDress). */
export async function dressTake(inPath: string, look: TakeDress, tries: DressTry[] = [], lim: DressLimits = {}): Promise<string | null> {
  const full = await dressOnce(inPath, look, "full", tries, lim.fullMs ?? dressFullMs(look.look), lim);
  if (full || lim.signal?.aborted) return full;
  if (look.look === "vhs") return dressOnce(inPath, look, "plain", tries, lim.plainMs ?? DRESS_PLAIN_MS, lim);
  if (look.look === "phone" && heldHand(look)) return dressOnce(inPath, look, "unheld", tries, lim.plainMs ?? DRESS_PLAIN_MS, lim);
  return null;
}

/** THE GUARD: a take the camera's look would not dress is never delivered as finished — the job fails at once
 *  ([NO-RETRY]: job-queue.server.ts fails it and gives the tokens back) with ffmpeg's last words in its error. */
export async function mustDress(inPath: string, look: TakeDress, tries: DressTry[] = [], lim: DressLimits = {}): Promise<string> {
  const out = await dressTake(inPath, look, tries, lim);
  if (out) return out;
  const last = tries[tries.length - 1];
  throw new Error(`[NO-RETRY] the ${look.look} look would not render (${tries.length} tr${tries.length === 1 ? "y" : "ies"}) — ${last?.err?.slice(-300) || "no file"}`);
}

/** Today as a camera prints its date (YYYY-MM-DD). */
export const camToday = (): string => new Date().toISOString().slice(0, 10);

/** The first ready-made scare written for a camera — what a writer that fails falls back to. */
const fallbackFor = (camera: CameraLook): TakeIdea => TAKE_IDEAS.find((i) => (i.cams || HAND_CAMS).includes(camera)) || TAKE_IDEAS[0];

export type TakeOptions = {
  shopId: string;
  /** a ready-made scare (take.ts → TAKE_IDEAS)… */
  ideaKey?: string;
  /** …or the member's own idea, in a line */
  idea?: string;
  /** the member's idea as they typed it, read only for where it says somebody stops (stop-point.ts) */
  stopIdea?: string;
  /** false: this moment does not end at the idea's stop-point (a film's moment whose own line does not name it, or has
   *  the figure leave — stop-point.ts → stopsHere). Unset: it does. */
  stopHere?: boolean;
  /** the member's words the one filming's voice is judged by (filmer-words.ts → ideaGivesWords) — a film's moment
   *  passes the film's; else `idea` */
  spokenIdea?: string;
  /** the card that idea started from (they changed its words in the builder's box) — its direction is where the
   *  writer starts, and what a writer that fails falls back to */
  from?: string;
  camera?: string;
  aspect?: string;
  /** the time of day the member picked ("day" | "evening" | "night"): the direction's camera line says it */
  tod?: string;
  section?: string;
  jobId?: string;
  resume?: { ckTake?: string; ckStill?: string; ckOpens?: string; /** the END frame drawn for a one take ("-": none) */ ckLast?: string; ckRoll?: string; ckRaw?: string; ckHost?: string; ckSpoke?: string; ckCuts?: string; ckTrim?: string; /** the zoom that pushed black wedges out of the roll ("1": none) */ ckWide?: string };
  /* ---- A FILM'S MOMENT (footage-film.server.ts) asks for these; one take leaves every one of them unset ---- */
  /** how many more rolls this take may have (unset: TAKE_REROLLS) — a film allows a moment one, from the three it
   *  has for all of them — and a word when one is spent */
  rerolls?: () => number;
  /** the least the finished take may be, in seconds: a cut in its first seconds is cut off only when this much is left
   *  (found footage's length rule — footage-mode.ts) */
  least?: number;
  onReroll?: () => void;
  /** THE ENCODES OF A FILM'S MOMENTS TAKE TURNS (the server has 2 GB, and the moments roll three at a time): the cut
   *  cut off and the dressing are run through this. Unset: at once, as one take always has. */
  turn?: <T>(run: () => Promise<T>) => Promise<T>;
  /** what its dressing prints instead of today: the clock its card says (a body cam's), the date and the hour a
   *  camcorder burns into its corner */
  look?: Pick<TakeDress, "clock" | "stamp" | "counter" | "phone" | "digital" | "square" | "tape" | "sting">;
  /** the phone, seen in a hand: the hand's skin tone (unset: the screen fills the frame) */
  hand?: string;
  /** A CARRIED MOMENT of a film (FOOTAGE_CARRY): its direction holds the shot it opens on — take.ts → carriedPrompt */
  carried?: Carried;
  /** THE SCARY METER AND THE JUMPSCARE (scare-dial.ts): told to the take's direction */
  fear?: Fear;
  /** THE THING'S PORTRAIT (a film's cast): sent as the second reference when the carried take says so (Carried.two) */
  who?: string;
  /** A FILM'S CAST, for the guard at the roll (makeTake draws nothing for a film): who must carry into it, and whether the
   *  still it starts from was drawn with them */
  guardCast?: FootageCast | null;
  castDrawn?: boolean;
  /** A FILM's one voice for the one filming (take.ts → FilmVoice) — every moment the same person */
  voice?: FilmVoice;
  /** ONE TAKE: the date ("YYYY-MM-DD") and time ("HH:MM") its camera prints, as the member picked them (a film's moment
   *  arrives with its clock in `look` instead) */
  date?: string;
  time?: string;
  /** WHO'S IN IT (2026-12-12): the one cast as the thing — as the job carries it (footage-cast.ts → castJob), checked
   *  again here. Its look is the thing's words; its portrait the reference its scene is drawn from. A ready-made card
   *  with somebody cast is written FROM the card, around them. Unset: the writer invents, as always. */
  cast?: unknown;
};

/** A take, made — everything generateTake's piece is written from (and a film's moment is joined from). */
export type MadeTake = {
  take: Take & { title: string; key?: string };
  /** the card the member's words started from, when this camera can film it */
  from?: TakeIdea;
  camera: CameraLook;
  aspect: "9:16" | "16:9";
  /** the seconds the engine was asked for */
  seconds: number;
  /** the scene picture, the way in ("-": it would not draw) and the frame the take started on */
  still: string;
  opens: string;
  firstFrame: string;
  /** the take as the engine made it (after its cut was cut off, when it had one), and the finished file */
  rawName: string;
  outName: string;
  /** the dressed file's path (a take that would not dress is never made: mustDress) */
  dressed: string | null;
  /** every try at dressing it (meta.dress) */
  dressTries: DressTry[];
  host: string;
  rolls: number;
  cuts: number[];
  trimmed: number;
  /** the voice as it was laid on — null: the take has none */
  voiced: { name: string; lines: TakeLine[] } | null;
  spoke: Array<{ at: number; text: string }> | null;
  direction: (ref: string) => string;
  /** what the one filming said, and what was dropped (filmer-words.ts) */
  said: VoiceRecord;
  /** the still's cast looks — light, likeness — and what came of them (admin record) */
  castCheck: CastCheck[];
  /** how long each step took in THIS run, in seconds (2026-12-13: "454 s vs 288 s — which step?"); a step resumed from a
   *  checkpoint is not in it */
  steps?: Record<string, number>;
  /** HOW THE FIGURE IS IN IT (2026-12-13, for the record): "there" from the first frame, "arrives", "leaves" (a
   *  glimpse, or the camera leaves it), or "none" */
  figure: "there" | "arrives" | "leaves" | "none";
  /** EVERY TRY AT THE ROLL (rollTake → RollTry): host, seconds, failed or not, and why it was rolled again */
  rollLog?: Array<RollTry & { again?: string; listen?: number; /** the sting as the finished file has it — stingHeard */ sting?: StingHeard; /** the jumpscare as reworked — jump-rework.ts */ jump?: JumpRecord }>;
  /** the zoom that pushed black wedges out of the roll's sides (wedgesIn) — unset: none were found */
  widened?: number;
};
/** THE VOICE'S RECORD — each line said (words, start, voice, manner) and each one dropped with why (2026-12-13). */
export type VoiceRecord = { lines: Array<{ at: number; text: string; voice: string; manner: string; radio?: true }>; dropped: FilmerDropped[] };

/** MAKE ONE — everything but the database (as house-take.server.ts → makeHouseTake is): every step is checkpointed
 *  through `ckpt`, so a stopped job resumes where it was. generateTake writes the piece from it; a found-footage
 *  FILM (footage-film.server.ts) makes each of its moments with it — handed the moment's parts and its two pictures
 *  as checkpoints already made (`resume`), so nothing here draws or writes for a film. */
export async function makeTake(opts: TakeOptions, ckpt: (patch: Record<string, unknown>) => Promise<void>): Promise<MadeTake> {
  const base = (process.env.SHOPIFY_APP_URL || "").replace(/\/$/, "");
  const camera: CameraLook = cameraLookOf(opts.camera) || "phone";
  const aspect: "9:16" | "16:9" = takeShape(camera, opts.aspect);
  const resume = opts.resume || {};
  const turn = opts.turn || (<T>(run: () => Promise<T>): Promise<T> => run());
  const dir = renders();
  fs.mkdirSync(dir, { recursive: true });
  // (THE CLOCK: seconds a step, from the end of the one before)
  const steps: Record<string, number> = {};
  let lap = Date.now();
  const clock = (step: string) => { const now = Date.now(); steps[step] = Math.round((now - lap) / 100) / 10; lap = now; };

  // 1) the take's parts
  let take: Take & { title: string; key?: string; /** a random cast the writer found no figure for */ uncast?: true };
  const cast = cleanFootageCast(opts.cast);
  // (THE MEMBER'S OWN WORDS BEAT A CARD KEY, 2026-12-13: a typed idea is never filmed as the card the page had selected)
  const typed = !!String(opts.idea || "").trim();
  const ready = cast || typed ? undefined : takeIdea(opts.ideaKey);
  // (the card the member's words started from — only ever one this camera can film; with somebody cast, a ready card
  //  is where the writer starts, around them)
  const card = ready ? undefined : takeIdea(opts.from || (cast && !typed ? opts.ideaKey : undefined));
  const from = card && (card.cams || HAND_CAMS).includes(camera) ? card : undefined;
  const seed = parseInt(stamp().slice(-6), 16);
  if (resume.ckTake) take = JSON.parse(resume.ckTake);
  // (a drama's somebody is picked for this take, from its cast — and kept with the take, so a resumed job keeps them)
  else if (ready) take = { ...castTake(ready, seed), title: ready.name };
  else {
    // THE POLICE DRAMA, its words changed, is written by the drama writer — the person on camera's lines, the officer's,
    // the radio — and filmed exactly as the ready-made one is (genre, speaks, script, fifteen seconds); anything else
    // by the scare writer, starting from the card when there is one
    const drama = from?.genre === "drama";
    let written: (Take & { title: string; uncast?: true }) | null = null;
    // (their own words: asked TWICE before anything else — and never a card filmed in their place)
    for (let ask = 0; ask < (typed ? 2 : 1) && !written; ask++) try {
      const said = await anthropicText(drama && from ? dramaWriterBrief(opts.idea || "", from, castPick(from, seed)) : takeWriterBrief(opts.idea || (cast && from ? from.premise : ""), camera, from, cast), {
        maxTokens: drama ? 2400 : 1600,
        jsonSchema: drama ? DRAMA_SCHEMA : cast?.surprise ? withFigure(TAKE_SCHEMA) : TAKE_SCHEMA,
      });
      written = parseTake(said, drama ? "drama" : undefined);
      // (SURPRISE ME: the idea has no figure — a meteor, the dog at the fridge — so nobody is cast)
      if (written && cast?.surprise && !drama && !figureSaid(said)) written = { ...written, uncast: true };
    } catch (e) { console.error(`[take] the writer did not answer — a ready-made scare is used: ${e instanceof Error ? e.message.slice(0, 140) : e}`); }
    // (a body cam's radio call is kept only on a body cam)
    if (written && camera !== "bodycam") delete written.radio;
    // (a writer that fails twice on the member's OWN words: the job fails and refunds — never a card they did not pick;
    //  the bedroom clip of 2026-12-13 filmed "Over the bed" under words of their own)
    if (!written && typed && !from) throw new Error("[take] the writer would not write the member's own idea, twice — no card is filmed in its place");
    // (a writer that fails: the card their words started from, as it is — else the first one written for this camera)
    const fallback = from ? castTake(from, seed) : fallbackFor(camera);
    take = written || { ...fallback, title: fallback.name };
  }
  await ckpt({ ckTake: JSON.stringify(take) });
  // (who is in it, as written: the random cast is dropped where the writer found no figure)
  const pictured = (take as { uncast?: true }).uncast ? null : castPictured(cast);
  // (WHO IS CAST IN IT — a child is never drawn from a photo, so theirs rides in their own words: footage-cast.ts → castWords)
  const castFig = (take as { uncast?: true }).uncast ? null : cast;
  const castWordsLine = castFig && !pictured ? ` WHO IT IS — exactly this, word for word: ${castWords(castFig)}.` : "";
  const castCheck: CastCheck[] = [];

  // 2) the scene the take arrives at
  //    — EVERYBODY IN IT CLOTHED (2026-11-25): its words dressed where they put somebody in water (dressedInWater), the
  //    picture looked at, drawn again clothes first, dressed by one edit (drawClothed); the picture used is the one kept.
  //    The way in is drawn FROM it with nobody in it, and needs nothing.
  let still = resume.ckStill || "";
  if (!still) {
    // (somebody cast: their portrait is the reference — the scene is drawn with THEM in it — footage-cast.ts → castHeld)
    // (…lit by THE PLACE, never the portrait — and with somebody cast, on the strongest model and looked at once: 2026-12-13)
    // (HOW THEY STAND, SIT OR FACE — the still's own words, else the first beat's, else the idea's: never the portrait's pose)
    // (…and the carried line's — "already stands under the far light" lives there: 2026-12-13, "The Hallway Light (6)")
    const pose: FigurePose | null = pictured ? poseFrom(take.still, take.beats[0], opts.carried?.line, opts.idea) : null;
    still = await drawClothed({ prompt: takeStillPrompt({ ...take, still: dressedInWater(take.still), ...(opts.tod ? { tod: opts.tod } : {}), ...(filmerShown(opts.stopIdea ?? opts.idea) ? { filmerSeen: true } : {}) }, aspect, !!pictured, pictured ? placeLightWords({ camera }) : "", pose) + castWordsLine + (castFig && pictured ? ` ${castSignature(AVATAR_BY_ID[castFig.id]?.continuity, !!pose?.hidesFace)}`.trimEnd() : ""), ...(pictured ? { image_input: [imageRef(base, pictured.pic)] } : {}), aspect_ratio: aspect, output_format: "jpg" }, !!pictured, "[take] the scene:", { castIn: !!castFig, cast: castFig, record: (c) => castCheck.push(c), seen: { look: camera }, marks: true, ...(pose?.hidesFace ? { backView: true } : {}), ...(pose ? { pose } : {}), ...(castFig && pictured && AVATAR_BY_ID[castFig.id]?.continuity ? { signature: castSignature(AVATAR_BY_ID[castFig.id]?.continuity, !!pose?.hidesFace) } : {}) });
    await ckpt({ ckStill: still });
  }

  clock("words+still");
  // 3) the way in: the same place a moment earlier, drawn FROM the scene. ("-" = it would not draw, and the
  //    take starts on the scene itself — remembered, so a resumed take does not try again.)
  let opens = resume.ckOpens || "";
  if (!opens) {
    try { opens = await persistRemote(await repRun("google/nano-banana", { prompt: takeOpensPrompt(take, aspect), image_input: [imageRef(base, still)], aspect_ratio: aspect, output_format: "jpg" }), "jpg"); }
    catch (e) { opens = "-"; console.error(`[take] the way in would not draw — the take starts on its scene: ${e instanceof Error ? e.message.slice(0, 140) : e}`); }
    await ckpt({ ckOpens: opens });
  }
  const firstFrame = opens && opens !== "-" ? opens : still;
  clock("opens");

  // 4) the take (the seconds that cost money: on the disk the moment they exist) — and 5) no words: it is
  //    listened to, and rolled once more if the engine spoke
  let rawName = resume.ckRaw && fs.existsSync(path.join(dir, resume.ckRaw)) ? resume.ckRaw : "";
  // (the host a kept roll came from is kept with it — ckHost — so a take resumed after its roll still says where it was
  //  rolled; a job that hands none back says "", as it always did)
  let host = (rawName && resume.ckHost) || "";
  let rolls = 0;
  // (…said at the time of day the member picked — take.ts → heldFor)
  // (where the idea says somebody stops is where they end — stop-point.ts, 2026-12-13)
  const stopped: typeof take = { ...take, beats: (opts.stopHere === false ? take.beats : withStopPoint(take.beats, opts.stopIdea ?? opts.idea)) as typeof take.beats };
  const lit: typeof take = opts.tod ? { ...stopped, tod: opts.tod } : stopped;
  // (WHAT MAKES THEM THEM — a stock figure's own signature, a constant in the direction: figure-pose.ts → castSignature)
  //  (…and a back view at the start: the face is hidden on purpose, the body's signature still shows — and a timed turn
  //   toward us ends on the face: timed-beat.ts)
  const signed = opts.guardCast || castFig;
  const faceHidden = !!opts.carried?.there && !!poseFrom(take.still, take.beats[0], opts.carried?.line, opts.idea)?.hidesFace;
  const keeps = signed ? castSignature(AVATAR_BY_ID[signed.id]?.continuity, faceHidden) : "";
  const veiled = faceHidden && VEILED_FACE.test(keeps);
  // (A FIGURE THAT COMES IN: where from, named from the words, and how long a glimpse holds when the idea keeps it brief —
  //  figure-entrance.ts; the take's clock is built from them: take.ts → figureClockFor)
  const ideaWords = opts.stopIdea ?? opts.idea;
  const entrance = opts.carried && !opts.carried.there ? entranceOf(opts.carried.line, ...take.beats, ideaWords) : null;
  const hold = opts.carried ? briefHold(ideaWords, opts.carried.line, ...take.beats) : null;
  // (…and WHERE IN THE FRAME the way in is, as the kept still was read — said in the clock: "Behind the Cake (2)")
  const entranceAt = opts.carried?.entranceAt || [...castCheck].reverse().find((c) => c.entranceAt)?.entranceAt;
  const carried = opts.carried ? { ...opts.carried, ...(opts.fear ? { fear: opts.fear } : {}), ...(faceHidden ? { faceHidden } : {}), ...(veiled ? { veiled } : {}), ...(entrance ? { entrance } : {}), ...(hold ? { hold } : {}), ...(entranceAt ? { entranceAt } : {}) } : null;
  // (THE SHORT GLIMPSE — take.ts → glimpsePrompt: a figure that comes AND goes is rolled on a short direction that ends on
  //  its own first frame, the way in empty again, and is carried in its own words — no picture can ride with an end frame)
  const glimpseShort = !!carried && !carried.there && carried.seen !== false && !opts.fear?.jump && glimpseShortOn() && isGlimpse(lit, carried.line);
  if (carried && glimpseShort) { carried.short = true; if (signed) carried.looks = castWords(signed); }
  const direction = (ref: string) => (carried ? carriedPrompt(lit, camera, ref, keeps && carried.seen !== false ? { ...carried, keeps } : carried) : takePrompt(lit, camera, ref));
  const seconds = take.seconds || TAKE_SECONDS;
  // (a roll this job asked for before it was stopped is waited for, not asked for again — rollTake)
  const flying = inTheAir(rawName ? undefined : resume.ckRoll, ckpt);
  // (EVERY TRY AT THE ROLL, for the record: which host, how long, why it failed — and why it was rolled again)
  const rollLog: NonNullable<MadeTake["rollLog"]> = [];
  const roll = async (): Promise<string> => {
    const ends = glimpseShort ? imageRef(base, firstFrame) : resume.ckLast && resume.ckLast !== "-" ? imageRef(base, resume.ckLast) : undefined;
    // (THE CAST MUST CARRY into the take too: the still it starts from was drawn with them — or, ending on a frame where no
    //  portrait can ride, their own words are in the direction, word for word; else no roll at all)
    const g = opts.guardCast || castFig;
    if (g && (!opts.carried || opts.carried.seen !== false)) castCarried(g, { prompt: direction(TAKE_REF.replicate), refs: !ends && opts.who && opts.carried?.two ? [opts.who] : [], drawnWith: !ends && (opts.castDrawn ?? !!castFig), where: "[take] the roll" });
    const rolled = await rollTake({ ...flying(), onTry: (t) => { rollLog.push(t); }, first: imageRef(base, firstFrame), scene: imageRef(base, still), direction, aspect, seconds, ...(ends ? { last: ends } : opts.who && opts.carried?.two ? { who: imageRef(base, opts.who) } : {}) });
    host = rolled.host; rolls++;
    return keepRoll(rolled.url);
  };
  // (a DRAMA's driver is meant to speak — only a scare that spoke is rolled again)
  // (…and a take whose people are heard — singing, a party, talking: take.ts → peopleHeard — is not rolled again for words)
  const silent = take.genre !== "drama" && !peopleHeard(take.still, ...take.beats, opts.carried?.line, opts.stopIdea ?? opts.idea);
  let spoke: Array<{ at: number; text: string }> | null = resume.ckSpoke ? JSON.parse(resume.ckSpoke) : null;
  // (and A CUT — take.ts → cutsAt — the owner: "the cut is far too obvious": a roll that cuts is rolled again too, in
  //  the same one roll more, and the roll with fewer cuts kept)
  let cuts: number[] = resume.ckCuts ? JSON.parse(resume.ckCuts) : [];
  const said = (s: typeof spoke) => (s === null ? null : wordsIn(s));
  // (how many more rolls: TAKE_REROLLS — or what a film allows this moment, from the few it has for all of them)
  const more = opts.rerolls ?? rerolls;
  // (the seconds spent listening to a roll and finding its cuts — on the last try's record)
  const listened = async <T,>(f: () => Promise<T>): Promise<T> => { const t0 = Date.now(); try { return await f(); } finally { const l = rollLog[rollLog.length - 1]; if (l) l.listen = Math.round(((l.listen || 0) * 1000 + Date.now() - t0) / 100) / 10; } };
  if (!rawName) {
    rawName = await roll();
    await ckpt({ ckRaw: rawName });
    await ckpt({ ckHost: host });
    spoke = await listened(() => heard(base, rawName));
    // (a jumpscare's own rush is never a cut — scare-dial.ts → cutsBeforeRush)
    const rushFree = (c: number[]) => cutsBeforeRush(c, seconds, { jump: !!opts.fear?.jump, camera });
    cuts = rushFree(await listened(() => cutsIn(path.join(dir, rawName))));
    for (let again = 0; again < more() && rollFaulty({ cuts: cuts.length, words: said(spoke) }, silent); again++) {
      console.log(`[take] ${cuts.length ? `the take cuts (at ${cuts.join("s, ")}s)` : `the engine spoke (${wordsIn(spoke)} words)`} — rolled again`);
      const l = rollLog[rollLog.length - 1];
      if (l) l.again = cuts.length ? `it cut at ${cuts.join("s, ")}s` : `the engine spoke ${wordsIn(spoke)} words: ${(spoke || []).map((s) => s.text).join(" / ").slice(0, 120)}`;
      opts.onReroll?.();
      try {
        const next = await roll();
        const nextSpoke = await listened(() => heard(base, next));
        const nextCuts = rushFree(await listened(() => cutsIn(path.join(dir, next))));
        if (betterRoll({ cuts: nextCuts.length, words: said(nextSpoke) }, { cuts: cuts.length, words: said(spoke) }, silent)) { rawName = next; spoke = nextSpoke; cuts = nextCuts; await ckpt({ ckRaw: rawName }); }
      } catch (e) { console.error(`[take] the second roll failed — the first is kept: ${e instanceof Error ? e.message.slice(0, 140) : e}`); break; }
    }
    await ckpt({ ckSpoke: JSON.stringify(spoke), ckCuts: JSON.stringify(cuts) });
  }

  // 5½) A CUT IN ITS FIRST SECONDS IS CUT OFF: the take starts on the frame after it (a later one stays — too much of the
  //     take would go). Once: a take already started after its cut is not trimmed again.
  let trimmed = Number(resume.ckTrim) || 0;
  const early = cuts.find((t) => t > 0.3 && t < TRIM_WITHIN);
  if (!trimmed && early != null && !rawName.startsWith("takecut-") && !(opts.least && seconds - early < opts.least)) {
    const cutName = `takecut-${stamp()}.mp4`;
    const r = await turn(() => run("ffmpeg", ["-v", "error", "-y", "-ss", Math.max(0, early - 0.005).toFixed(3), "-i", path.join(dir, rawName), "-c:v", "libx264", "-preset", "fast", "-tune", "film", "-crf", "18", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", path.join(dir, cutName)], 180_000));
    if (r.code === 0 && fs.existsSync(path.join(dir, cutName)) && (await secondsOf(path.join(dir, cutName))) > 4) {
      console.log(`[take] a cut at ${early}s in a one-shot take — it starts after it`);
      rawName = cutName;
      trimmed = early;
      await ckpt({ ckRaw: rawName, ckTrim: String(early) });
    }
  }

  // 5¾) BLACK WEDGES AT ITS SIDES (still-fill.ts → edgeWedge): the roll came back with them — enlarged just enough to push
  //     them out, once (a take already enlarged is never looked at again: "takewide-"); the zoom is on the record
  let widened = Number(resume.ckWide) || 0;
  if (!widened && !rawName.startsWith("takewide-")) {
    const z = await wedgesIn(path.join(dir, rawName));
    widened = z;
    if (z > 1) {
      const wideName = `takewide-${stamp()}.mp4`;
      const r = await turn(() => run("ffmpeg", ["-v", "error", "-y", "-i", path.join(dir, rawName), "-vf", `scale=trunc(iw*${z}/2)*2:trunc(ih*${z}/2)*2:flags=bicubic,crop=trunc(iw/${z}/2)*2:trunc(ih/${z}/2)*2`, "-c:v", "libx264", "-preset", "fast", "-tune", "film", "-crf", "18", "-pix_fmt", "yuv420p", "-c:a", "copy", "-movflags", "+faststart", path.join(dir, wideName)], 180_000));
      if (r.code === 0 && fs.existsSync(path.join(dir, wideName))) { console.log(`[take] black wedges at the roll's sides — enlarged ${z}x to push them out`); rawName = wideName; }
      else widened = 1;
    }
    await ckpt({ ckRaw: rawName, ckWide: String(widened || 1) });
  }

  clock("roll");
  // 6) the voice behind the camera (and a body cam's radio)
  // (what the one filming said — every line's words, time, voice and manner, and every line dropped and why: the
  //  piece's record, so a take can be read without being heard — meta.voice, ?timing)
  const voiceRec: VoiceRecord = { lines: [], dropped: [] };
  // (THE FINISHED CLIP, looked at once: is it them, with their signature — recorded, never rolled again: castRollLook)
  //  (…a figure that comes in — and goes — at the middle of its hold, asked too whether it is lit like the people:
  //   2026-12-13, "Behind the Cake" — at 7.5 s she may be gone, and no still with her in it was ever looked at)
  if (signed && stockPortrait(signed) && !(opts.carried && opts.carried.seen === false)) {
    const fc = carried ? figureClockFor(lit, carried, seconds) : null;
    const c = await castRollLook(path.join(dir, rawName), stockPortrait(signed) as string, keeps || signed.look, base, fc ? { at: fc.clock.mid - trimmed, lit: true, glimpse: fc.clock.back != null } : {});
    if (c) castCheck.push(c);
    // (…a JUMPSCARE looked at again where its face fills the frame — at the end, less a third of a second: 2026-12-13, "The
    //  Hallway Light (5)" was looked at only at 5.3 s, before the rush, and her ordinary eyes at 8.5–10 s went unrecorded)
    if (typeof opts.look?.sting === "number") { const j = await castRollLook(path.join(dir, rawName), stockPortrait(signed) as string, keeps || signed.look, base, { at: seconds - trimmed - 0.3, lit: true }); if (j) castCheck.push({ ...j, what: "[take] the finished clip, the jumpscare's end" }); }
    // (…and a SHORT GLIMPSE sampled across the clip: how long they are seen, first to last — take.ts → glimpsePrompt)
    //  (…on the side of the picture the way in is on, enlarged — and a clip never seen across while one frame of it was them
    //   is a contradiction, logged: 2026-12-13, "Behind the Hallway Door (4)" seenS 0, same:true, she was in sight 5 s)
    if (glimpseShort) {
      const s = await castSeenSpan(path.join(dir, rawName), stockPortrait(signed) as string, keeps || signed.look, base, carried?.entranceAt);
      if (s && !s.seenS && c?.same) { s.seenContradicts = true; console.error(`[take] seen across the clip: never — yet the finished clip at ${c.at ?? "?"} s was them: one reader is wrong`); }
      if (s) castCheck.push(s);
    }
  }
  const handHeld = HAND_CAMS.includes(camera);
  const voiced = await voiceTake(rawName, take, trimmed, opts.voice, { idea: opts.spokenIdea ?? opts.idea ?? "", hand: handHeld }, voiceRec);
  if (voiced) voiceRec.lines = voiceRec.lines.map((l) => ({ ...l, at: voiced.lines.find((p) => p.text === l.text)?.at ?? l.at }));
  // (A SILENT HAND-HELD TAKE STILL HAS ITS ROOM — 2026-12-13, "The Hallway Light" went out on the engine's own near-silent
  //  track: the room is lifted to TAKE_HAND_ROOM_DB, with a room-tone floor — take.ts → takeSound)
  const roomed = !voiced && handHeld ? await roomTake(rawName, true) : null;
  const soundName = voiced?.name || roomed || rawName;
  clock("look+sound");

  // 7) the camera (a body cam prints the night it was worn: today, a little before midnight) — at the size it was
  //    rolled at: a 1080p roll (the pro tier) is dressed at 1080p
  const rolledAt = await sizeOf(path.join(dir, soundName));
  const hd = Math.max(rolledAt.w, rolledAt.h) >= 1800;
  const size = aspect === "16:9" ? (hd ? { w: 1920, h: 1080 } : { w: 1280, h: 720 }) : (hd ? { w: 1080, h: 1920 } : { w: 720, h: 1280 });
  // (the date and time the member picked, when they did: the body cam's clock, the camcorder's stamp)
  const night = chosenClocks([{ date: camToday(), start: (camera === "camcorder" ? 23 * 3600 + 47 * 60 : 23 * 3600 + 5 * 60) + (parseInt(stamp().slice(-4), 16) % (camera === "camcorder" ? 59 : 2900)) }], opts.date, opts.time)[0];
  const picked = !!(opts.date || opts.time);
  // (the VHS tape prints the take's day and hour in the tape's own year, and rolls at its scare beat: it needs the length)
  const worn = camera === "bodycam" ? { clock: night } : camera === "camcorder" && picked ? { stamp: camStamp(night) } : camera === "vhs" ? { stamp: camStamp(night), seconds } : {};
  // (a film's moment prints what its card says — opts.look — in place of today)
  const dressTries: DressTry[] = [];
  // (a JUMPSCARE's sting where the clip's own rush starts, not where the clock said — scare-dial.ts → rushOnset)
  const stung = typeof opts.look?.sting === "number" ? { ...opts.look, sting: await rushAt(path.join(dir, soundName), opts.look.sting) } : opts.look;
  // (THE PHONE'S FOCUS SQUARE ON THEIR FACE when the take opens on them — the still's own look said where: FACE_AT_QUESTION)
  const faceAt = camera === "phone" && firstFrame === still ? castCheck.find((c) => c.what === "[take] the scene:" && c.faceAt)?.faceAt : undefined;
  // (THE JUMPSCARE REWORKED before the dress — the phone's timer keeps counting over the held face: jump-rework.ts;
  //  JUMP_POST=off leaves the take as the engine gave it)
  const jumpRe = typeof stung?.sting === "number" && typeof opts.look?.sting === "number" && jumpPostOn(process.env.JUMP_POST)
    ? await turn(() => reworkJump(path.join(dir, soundName), { rushFrom: stung.sting as number, clockAt: opts.look?.sting as number, look: camera as JumpLook }))
    : null;
  if (jumpRe) { const l = rollLog[rollLog.length - 1]; if (l) l.jump = jumpRe.record; }
  const dressIn = jumpRe?.path || path.join(dir, soundName);
  const dressed = await turn(() => mustDress(dressIn, { look: camera, w: size.w, h: size.h, ...worn, ...(stung || {}), ...(opts.hand ? { hand: opts.hand } : {}), ...(faceAt ? { focusAt: { x: faceAt[0], y: faceAt[1] } } : {}) }, dressTries, { onTry: (t) => ckpt({ ckDress: JSON.stringify(t) }) }));
  const outPath = dressed || dressIn;
  if (jumpRe && dressed && dressed !== jumpRe.path) fs.rmSync(jumpRe.path, { force: true });
  const outName = path.basename(outPath);
  clock("dress");
  // 7½) THE LEVEL every film and story plays at (film-loudness.server.ts: one gain for the whole take, a limiter for its
  //     peaks — the picture is copied). A take came out at −28 LUFS with its voice at −30, where the rest of the
  //     catalogue is −16: on a phone the one filming was barely there (2026-11-25). Never the roll itself.
  //     …and a take with NOBODY SPEAKING is the room alone: levelled to TAKE_ROOM_LUFS, never turned up into its hiss
  //     (2026-12-13: two room-only takes finished at -16 LUFS, peaks -0.3 dB)
  //     (…and a JUMPSCARE's room is measured before its hit, the hit kept loud — take.ts → jumpLevel)
  const stingAt = typeof stung?.sting === "number" ? stung.sting : null;
  //     (…a VOICED jumpscare too: its voice measured before the hit, the hit kept loud — never the whole clip, sting and all)
  //     (…the room measured only before the RUN starts — the clock's second or the sting's, whichever is first: 2026-12-14,
  //      "End of the Hallway" was measured to 9.05 s, its own loud run down the hall in it — -30 LUFS with the room at -48 —
  //      and the whole take, sting and all, went down 10 dB: the hit finished at -11.4)
  const roomTo = stingAt != null ? Math.min(stingAt, typeof opts.look?.sting === "number" ? opts.look.sting : stingAt) : null;
  if (outName !== rawName) { try { if (voiced) await levelFilm(outPath, -16, roomTo != null ? { peak: jumpLevel(roomTo).peak, measureTo: jumpLevel(roomTo).measureTo } : {}); else await levelFilm(outPath, TAKE_ROOM_LUFS, roomTo != null ? jumpLevel(roomTo) : ROOM_LEVEL); } catch { /* left as it was */ } }
  // (…and the sting MEASURED in the finished file, mixed in again when it is not there — on the record: rollLog.sting)
  if (stingAt != null && outName !== rawName) { const s = await stingHeard(outPath, stingAt); const l = rollLog[rollLog.length - 1]; if (s && l) l.sting = s; }
  if (outName !== rawName) { try { await mirrorRender(outName, fs.readFileSync(outPath)); } catch { /* non-fatal */ } }
  if (dressed && voiced) fs.rmSync(path.join(dir, voiced.name), { force: true });
  clock("level");

  const figure: MadeTake["figure"] = opts.carried && opts.carried.seen === false ? "none" : opts.carried?.there ? "there" : isGlimpse(take, opts.carried?.line) ? "leaves" : "arrives";
  return { take, from, camera, aspect, seconds, still, opens, firstFrame, rawName, outName, dressed, dressTries, host, rolls, cuts, trimmed, voiced, spoke, direction, said: voiceRec, figure, castCheck, steps, ...(rollLog.length ? { rollLog } : {}), ...(widened > 1 ? { widened } : {}) };
}

/** Make one take. Returns the new piece's id. */
export async function generateTake(opts: TakeOptions): Promise<string> {
  const ckpt = async (patch: Record<string, unknown>) => { if (opts.jobId) await checkpointJob(opts.jobId, patch); };
  const { take, from, camera, aspect, seconds, still, opens, firstFrame, rawName, outName, dressed, dressTries, host, rolls, cuts, trimmed, voiced, spoke, direction, said, figure, castCheck, steps, rollLog, widened } = await makeTake(opts, ckpt);

  // 8) the piece
  const asset = await db.asset.create({
    data: {
      shopId: opts.shopId,
      type: "VIDEO_AD",
      status: "PENDING",
      title: `Found Footage — ${String(take.title || "a take").slice(0, 60)}`,
      bodyJson: JSON.stringify({ style: "TAKE", videoUrl: `/renders/${outName}`, prompt: opts.idea || take.title || "", script: (voiced?.lines || []).map((l) => l.text).join(" … ") }),
      metaJson: JSON.stringify({
        kind: "take", template: "foundfootage", section: opts.section || "creator", aspect, seconds,
        // the job that made it (what waits for "my piece" asks for exactly this)
        ...(opts.jobId ? { jobId: opts.jobId } : {}),
        // what it was made from, so a take can be looked into (and rolled again) later
        // (`cuts`: where the kept roll cut, in its own seconds; `trimmed`: the seconds cut off its start, a cut with them)
        take: { ...(take.key ? { idea: take.key } : {}), ...(from && opts.idea ? { from: from.key } : {}), ...(take.genre ? { genre: take.genre } : {}), ...(take.ends ? { ends: take.ends } : {}), camera, ...(camera === "phone" && handToneOf(opts.hand) ? { hand: handToneOf(opts.hand) } : {}), ...castRecord((take as { uncast?: true }).uncast ? null : opts.cast), dressed: !!dressed, host, rolls, ...(cuts.length ? { cuts } : {}), ...(trimmed ? { trimmed } : {}), still, opens: firstFrame === still ? null : opens, raw: `/renders/${rawName}`, direction: direction(TAKE_REF.replicate).slice(0, 2400) },
        // what the one filming says, and when — laid on afterwards (null: the take has no voice on it)
        lines: voiced?.lines || null,
        // (every line's words, start, voice and manner, and every line dropped and why — ?timing shows it)
        voice: said,
        // (how the figure is in it: there / arrives / leaves / none)
        figure,
        // (the still's cast looks: was the figure pasted in, was a stock actor's face theirs — Facenet distance — redrawn?)
        ...(castCheck.length ? { castCheck } : {}),
        // (how long each step took, and every try at the roll — host, seconds, failed or not, why rolled again)
        ...(steps ? { steps } : {}),
        ...(rollLog?.length ? { rollLog } : {}),
        ...(widened ? { widened } : {}),
        // (every try at the camera's look — which version rendered, how long, and ffmpeg's words when one did not)
        dress: dressTries,
        // what the listening model heard in the take AS THE ENGINE MADE IT — it is given no words, so this
        // should be empty (null = it could not be heard)
        spoke,
      }),
    },
  });
  return asset.id;
}
