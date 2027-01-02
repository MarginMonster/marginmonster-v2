// Lip-sync MUSIC VIDEO engine (Film tab · "Music Video" template).
//
// A real, full-length (~2-minute) genre music video where ONE consistent artist
// actually SINGS the song on camera — DaBaby / Oliver Tree style. Isolated from
// generateFilm (sung-over-stills) and generateTestMovie (spoken dialogue): its own
// engine so neither is touched.
//
// Pipeline:
//   1. SCRIPT  — previewFilmTreatment writes a FULL ~2-min song (lyric chunks, one
//                per scene) + N distinct performance settings, flavoured by GENRE.
//   2. SONG    — singToDisk (minimax) renders ONE coherent genre track; we measure
//                its real duration and split it into N contiguous segments.
//   3. ARTIST  — one reference portrait locks the look; every scene image is
//                conditioned on it so the artist never morphs.
//   4. PERFORM — OmniHuman lip-syncs the artist (in each setting) to that scene's
//                song SEGMENT. A failed scene falls back to a still-over-audio clip
//                so one bad beat never kills the whole (expensive) render.
//   5. ASSEMBLE— hard-cut concat KEEPING each clip's audio: the segments play back
//                in order, so the full song is reconstructed gaplessly with the
//                artist lip-synced throughout.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { db } from "../db.server";
import { renderCreativeSeed, editSubjectIntoScene, renderStyledSeedMulti } from "./image-generation.server";
import { anthropicVision } from "./anthropic.server";
import { grainArgs, grainFits, grainOn } from "./mv-grain";
import { filmMotion, filmStill } from "./mv-film";
import { camSaid, type Move } from "./mv-camera";
import { checkpointJob, download, ffprobeDuration, repPoll, runFfmpeg } from "./ugc-ad-pipeline.server";
import { createWhisperx, wordsFromWhisperx } from "./faceless-video.server";
import { falVideoSubmit, falVideoPoll, falLipSync, falEnabled } from "./fal-video.server";
import { mirrorRender } from "./object-storage.server";
import { bpmOf, handsPerform, handsShown, type Hit } from "./mv-hands";
import { trimTitle } from "./text-trim";
import { filmTemplate, previewFilmTreatment, GENRES, genreOrDefault, PROPS, type FilmTreatment } from "./film-engine.server";
import { singToDisk } from "./music-generation.server";
import { fullSongEngine, hardLine, shortSongEngine, singerLine, SOUND_MAX_FULL, soundLine } from "./mv-songcraft";
import { ensureVoiceModel, coverSongInVoice, matchLoudness, revoiceSongVocals } from "./singing-voice.server";
import { MV_ENGINES, mvEngineOf } from "./mv-engine";
import { MV_MAX_SECONDS, beatTimes, defaultRole, editPlan, mvEditJoinArgs, mvEditList, mvEditPartArgs, endFade, fadedGraph, mvEditParts, mvFallbackJoinArgs, mvFallbackPartArgs, mvFallbackParts, paceFor, sceneSecondsOf, shotSlot, shotTimes, type Cut, type Pace } from "./mv-pace";
import {
  CAST_PROMPT_MAX, MAX_COSTARS, SOLO_EDIT_MAX, handsLine,
  MOUTH_CHECK_PROMPT, LOGO_OFF_PROMPT, OTHERS_MOTION_LINE, QUIET_HANDS, STYLE_PROMPT_MAX, logoCheckPrompt, addOthersPrompt, clearAir, othersAsked, othersCheckPrompt, othersCount, othersPhrase, othersWrong, parseOthersCheck, castCheckPrompt, castFaults, castFix, castMotionLine, castStillPrompt, castStylePrompt, micFits, parseCastCheck, parseMouthCheck, pictureFile, sceneCast, singerOf, soloEditPrompt, soloStillPrompt,
  type CastCheck,
} from "./mv-cast";
import { gritFilter, gritLayer } from "./mv-feature";
import { FEATURE_VOCAL_TRIM_DB, voicedOnly, bestLag, featureMixFilter, featureMoves, featuredIn, lineSpan, octaveShiftFor, starOctaveShift, starOctaveStretches, snapStretches, STRETCH_STEP_SECONDS, pitchChangeOf, vocalGaps, voiceWindows, wordJoins, type Gap, type VoiceWindow } from "./mv-feature";
import { FILL_FRAME, RIDE_CAM, hasBars, momentLine, rideFrame, rideScene, senseMotion, senseStill } from "./mv-sense";
import { medianHz, trackF0 } from "./pitch";
import { STUDIO_LOOK, isStudioSession } from "./mv-set";
import { afterCuts, breakCutFilter, breakCuts, edgeLines, linesAtMidPace, linesThatFit, lyricBounds, paceOf, refitSheet, sheetLineCount } from "./mv-song";
import { REPEAT_MAX_DRIFT, joinDrift, phraseRuns, repeatBlock, repeatFilter } from "./mv-song";
import { faceLine, mannerOf } from "./mv-looks";
import { TEMPO_FIT_MAX, finishedAt, fitLyricLines, fitRatio, introCut, levelGain, resingAt, slowToEnd, songEngineFor, startedOver, sungEndOf, takeScore, tempoBy, tempoFit } from "./mv-song";
import { AVATAR_BY_ID } from "./avatars";
import { castRecordOf } from "./archive-stars";

const RENDERS = () => path.join(process.cwd(), "data", "renders");
const rid = () => crypto.randomBytes(6).toString("hex");
// Real, PREMIUM look — cinematic high-end music video, but real photography (not CGI/AI-looking).
const REALISM = "Photorealistic, like the finished frame of a real music video shot on location — no film crew or cameras in view, the plain light the place really has, true colors, ordinary skin and used real surfaces; no colored neon glow, no brands or logos unless the scene names one — clothes are plain too, with no patches, labels or badges sewn on; NOT plastic, waxy, cartoonish, CGI or obviously AI-generated. Keep it tasteful and genuinely cool — NOT cheesy, corny or over-the-top; NO fireworks, confetti, lasers, sparks, glitter or gimmicky effects.";
// There is exactly ONE artist. Wide / full-body shots otherwise sometimes composed or animated a
// SECOND copy of the same person standing beside them (the "two artists in the barn" glitch).
const ONE_PERSON = "There is exactly ONE artist in the shot — a single person; never a duplicate, twin, clone or second copy of them.";
// MOTION engine: silent image-to-video with real body + camera movement (fixes the static-background
// complaint). Kling 2.5-turbo-pro = fast + good motion. The mouth is driven SEPARATELY by the
// dedicated sync-lipsync model afterwards — OmniHuman did both at once and was "pitiful" at the mouth.
const I2V_MODEL = "fal-ai/kling-video/v2.5-turbo/pro/image-to-video";
// Backup motion engine — if the primary blips (a transient fal outage stilled a whole render once),
// each scene retries on this before falling back to a static still, so one provider hiccup can't
// turn the video into a slideshow.
const I2V_FALLBACK = "fal-ai/kling-video/v2.6/pro/image-to-video";
const CLIP_MAX = 10; // the i2v clip length cap (Kling 2.x); segments are sliced to match so the song stays continuous
// DIRECTOR'S SHOT LIST — a real music video is EDITED like a real music video: a FEW performance
// shots (artist to camera) intercut with lots of B-ROLL — dancing, the car/prop in action, lifestyle
// and narrative cutaways, establishing wides, detail shots. The artist is NOT singing to camera every
// scene (owner: "they're not just the singer singing in every scene — cut scenes come in with props,
// dancing, cars"). This reads premium AND hides the lip-sync: only the `perform` shots carry a synced
// mouth (now just ~1 in 3), and the b-roll rides the song over motion — fewer mouths = fewer sync
// mistakes. `propOk` marks shots where a big prop (a car, a tiger, chains) actually FITS and should be
// FEATURED — a performance medium/wide or the dedicated prop-hero cutaway. Tight face close-ups and
// distant atmospheric b-roll are propOk:false (a horse shoved into a face close-up just gets cropped).
// `short` = the same framing in a few words, for a shot that has CO-STARS in it: that prompt has to say
// who everyone is before it says anything else, and the picture model reads a limited length (mv-cast.ts).
// A `short` says how the shot is FRAMED, never what the people DO — that is the scene's own business
// (it used to say "all of them dancing" and "walking through the scene together", and a scene set in a
// car was drawn, and then animated, with the cast on their feet in it — mv-sense.ts).
// `kind` = what sort of shot it is in three or four words — all the VIDEO model is told of a cut scene's
// framing (its first frame already IS the framing; what happens in it is the scene's own words).
// The cut scenes' `frame`s no longer name an action or a thing of their own either: the dance shot said
// "DANCING … backup dancers", the lifestyle shot "walking, riding, arriving", and the hero shot gave
// examples — "the car rolling, the chains gleaming, the motorcycle revving" — to scenes that had no car.
const SHOTLIST: Array<{ role: "perform" | "broll"; kind: string; frame: string; short: string; cam: string; propOk?: boolean }> = [
  { role: "broll",   kind: "a wide establishing shot of the place", frame: "a WIDE ESTABLISHING shot of the whole location that sets the mood — the artist is small in the frame or walking through it, NOT facing camera", short: "Wide establishing shot of the whole place, the people small in it and not looking at the camera", cam: "a slow push in" },
  { role: "perform", kind: "a medium performance shot", frame: "a MEDIUM shot of the artist performing straight to camera, framed from the waist up", short: "Medium-wide shot, everyone visible from the knees up", cam: "a smooth handheld sway", propOk: true },
  { role: "broll",   kind: "an energetic shot, full of rhythm and movement", frame: "a dynamic, energetic B-ROLL shot full of rhythm and movement — the artist moving stylishly through the scene (dancing, where the scene is a dance), NOT facing camera and NOT singing", short: "Wide dynamic shot of all of them, full of rhythm and movement, nobody looking at the camera", cam: "a sweeping pan that follows the movement" },
  { role: "perform", kind: "a medium close-up performance shot", frame: "a MEDIUM CLOSE-UP of the artist performing to camera — head and shoulders in frame, NOT a tight face-filling extreme close-up, a natural relaxed expression, shallow depth of field", short: "Medium shot, everyone visible from the waist up", cam: "a slow subtle drift-in" },
  { role: "broll",   kind: "a hero shot", frame: "a HERO B-ROLL shot — the artist caught in the most striking moment of this scene (with the prop, when the scene has one), NOT singing to camera", short: "Hero shot of them in the place, not looking at the camera", cam: "a slow orbit showing it off", propOk: true },
  { role: "broll",   kind: "a lifestyle cutaway", frame: "a stylish LIFESTYLE / NARRATIVE cutaway that tells the story — the artist living the moment the scene describes, caught as it happens, NOT facing camera singing", short: "Lifestyle shot of them together in the moment, nobody looking at the camera", cam: "a smooth handheld follow" },
  { role: "perform", kind: "a wide performance shot", frame: "a cool, composed WIDE shot of the artist performing to camera, full body, confident and stylish", short: "Wide full-body shot", cam: "a slow orbit around the artist", propOk: true },
  { role: "broll",   kind: "an atmospheric detail shot", frame: "an atmospheric detail B-ROLL shot — striking textures or the scenery in motion — the artist a small part of the frame or absent", short: "Atmospheric wide shot, the people a small part of it", cam: "a slow tracking move" },
];

type Shot = (typeof SHOTLIST)[number] & { slot: number };

/** The shot for scene i of n: what the scene was written or set as (scene.kind), else the default for
 *  its place (mv-pace.ts defaultRole — a short video leads with the performance), framed by the shot-list
 *  slot of that kind (mv-pace.ts shotSlot — a flipped scene gets a real framing of its own kind, where it
 *  used to get one generic "medium shot" or "b-roll cutaway" however many were flipped). */
function shotFor(s: { kind?: "perform" | "broll" } | undefined, i: number, n: number, sceneSec: number = 10): Shot {
  const role = (s && s.kind) || defaultRole(i, n, sceneSec);
  const slot = shotSlot(role, i);
  return { ...SHOTLIST[slot], slot };
}

/** HOW a scene is framed, how the camera moves in it, and the plain-sense rule its picture is given:
 *  the shot list's — or, when the scene is people riding in a car, the inside-the-car framing a crew
 *  would use (mv-sense.ts). `cast` = there are co-stars in the shot. One function for the storyboard, a
 *  re-roll and the render, so all three film the scene the same way. */
function framingOf(shot: Shot, visual: string | null | undefined, costars: number): { frame: string; cam: string; sense: string; ride: boolean } {
  const ride = rideScene(visual);
  return {
    ride,
    frame: ride ? rideFrame({ costars, performing: shot.role === "perform" }) : costars > 0 ? shot.short : shot.frame,
    cam: ride ? RIDE_CAM : shot.cam,
    // (and the FILM it is shot on — mv-film.ts: a named stock, never just "cinematic")
    sense: [senseStill(visual), filmStill(visual)].filter(Boolean).join(" "),
  };
}

/** Did a still come back with BLACK BARS round the picture (mv-sense.ts hasBars)? Looked at small and in
 *  grey. False whenever it cannot be told — a check that fails never costs a picture. */
async function stillHasBars(img: string | null | undefined): Promise<boolean> {
  if (!img) return false;
  const file = path.join(RENDERS(), path.basename(img.split("?")[0]));
  const raw = path.join(RENDERS(), `bars-${Date.now()}-${rid()}.gray`);
  try {
    if (!fs.existsSync(file)) return false;
    const r = await runFfmpeg(["-y", "-i", file, "-frames:v", "1", "-vf", "scale=48:48,format=gray", "-f", "rawvideo", raw]);
    if (r.status !== 0 || !fs.existsSync(raw)) return false;
    return hasBars(fs.readFileSync(raw), 48, 48);
  } catch { return false; } finally { try { fs.rmSync(raw, { force: true }); } catch { /* temp file */ } }
}

/** WHICH SCENES GET A PROP. Props land only on shots where one fits (propOk — a performance medium or
 *  wide, the prop-hero cut scene), round-robin among the picks, one a scene at most: a recurring motif,
 *  not a herd. A performance in a CO-STAR's own verse is skipped — a prop is the artist's (its anchor
 *  picture is the artist with it), and that shot is the co-star's. One function for the storyboard and
 *  the render, so a prop the maker saw is the prop that is filmed. */
function placeProps(scenes: FilmTreatment["scenes"], propList: string[], sceneSec: number, castNames: string[]): Record<number, string> {
  const out: Record<number, string> = {};
  if (!propList.length) return out;
  const fits = scenes.map((_, i) => i).filter((i) => {
    const shot = shotFor(scenes[i], i, scenes.length, sceneSec);
    return !!shot.propOk && !(shot.role === "perform" && singerOf(scenes[i], castNames) >= 0);
  });
  fits.forEach((sceneI, k) => { out[sceneI] = propList[k % propList.length]; });
  return out;
}

/** Run async work over items with a bounded number in flight. */
async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T, i: number) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const i = next++;
      out[i] = await fn(items[i], i);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
  return out;
}

/** Persist a /renders file to the S3 mirror (non-fatal) and return its public URL. */
async function hostRender(base: string, absPath: string): Promise<string> {
  const name = path.basename(absPath);
  try { await mirrorRender(name, fs.readFileSync(absPath)); } catch { /* local /renders is enough for fal to fetch */ }
  return `${base}/renders/${name}`;
}

/** Slice [start,start+len] out of the song into its own /renders mp3. Re-encodes
 *  (not -c copy) so the cut lands on an exact sample, not a keyframe. */
async function sliceAudio(songPath: string, start: number, len: number): Promise<string> {
  const name = `mvseg-${Date.now()}-${rid()}.mp3`;
  const out = path.join(RENDERS(), name);
  await runFfmpeg(["-y", "-ss", start.toFixed(2), "-t", len.toFixed(2), "-i", songPath, "-c:a", "libmp3lame", "-b:a", "320k", out]);
  if (!fs.existsSync(out)) throw new Error("[musicvideo] segment slice failed");
  return out;
}

/** The lyric sheet for the FULL-LENGTH song engine (1:00+ videos): the scene lyrics with ARRANGEMENT TAGS.
 *  The tags are what make music-2.5 arrange a whole song — intro, verses, a returning chorus, outro —
 *  rather than rattle the lines off: tagged sheets came back at a steady ~4.6–5.5 s per line (15 lines →
 *  82 s, 22 → 104 s, 30 → 139 s), while the same kind of lyrics with no tags swung from 44 s to 108 s.
 *  A scene whose lines are mostly REPEATS of lines sung elsewhere is the chorus (the writer is told to
 *  write the chorus out every time it returns). */
function fullSongSheet(scenes: Array<{ caption?: string }>): string {
  const sceneLines = scenes.map((s) => (s.caption || "").split(/\s*\/\s*/).map((l) => l.trim()).filter(Boolean));
  const norm = (l: string) => l.toLowerCase().replace(/[^\p{L}\p{N} ]+/gu, "").replace(/\s+/g, " ").trim();
  const seen = new Map<string, number>();
  for (const ls of sceneLines) for (const l of ls) seen.set(norm(l), (seen.get(norm(l)) || 0) + 1);
  const out: string[] = ["[Intro]"];
  let prev = "";
  for (const ls of sceneLines) {
    if (!ls.length) continue;
    const repeats = ls.filter((l) => (seen.get(norm(l)) || 0) > 1).length;
    const part = repeats * 2 >= ls.length ? "[Chorus]" : "[Verse]";
    if (part !== prev) { out.push(part); prev = part; }
    out.push(...ls);
  }
  out.push("[Outro]");
  return out.join("\n");
}

/** CUT A LONG OPENING DOWN. The song engines often play ten to fifteen seconds of music before the first
 *  word (the full-length one always does), and a video's singer is on camera within the first few
 *  seconds — with nothing to sing. The words are heard (whisperx), and if the first one comes later than
 *  a few seconds the song is started a few seconds before it, with a quick fade in. Anything that goes
 *  wrong leaves the song as it was. */
/** the words each take was heard to sing, by the file they are true of — for the break check (tightenBreaks) */
const takeWords = new Map<string, Array<{ start: number; end: number }>>();
/** …and every place its singing picks up after a breath (mv-song.ts breathStarts) — for the over-early repeat */
const takeBreaths = new Map<string, number[]>();
/** …and where a take had sung its whole sheet and started over (mv-song.ts startedOver) */
const takeOver = new Map<string, { end: number; next: number }>();
/** …and the words themselves, where its vocal track could be read — for an ending on a finished line (mv-song.ts finishedAt) */
const takeLyric = new Map<string, Array<{ word: string; start: number; end: number }>>();
/** A take that started over ends on its own last line instead: cut there, and played a touch slower so the line lands with the video. */
async function endOnLastLine(take: { path: string; sungEnd: number | null }, targetSec: number, at?: { end: number; next: number }): Promise<boolean> {
  const over = at || takeOver.get(take.path);
  const by = over ? slowToEnd(over.end, targetSec) : null;
  if (!over || by == null) return false;
  try {
    const cut = Math.max(over.end, Math.min(over.end + 0.4, over.next - 0.03)), fade = 0.25;
    const out = path.join(RENDERS(), `mvlast-${Date.now()}-${rid()}.mp3`);
    const r = await runFfmpeg(["-y", "-i", take.path, "-af", `atrim=0:${cut.toFixed(3)},afade=t=out:st=${Math.max(0, cut - fade).toFixed(3)}:d=${fade},atempo=${by.toFixed(3)},apad`, "-t", targetSec.toFixed(2), "-c:a", "libmp3lame", "-b:a", "320k", out]);
    if (r.status !== 0 || !fs.existsSync(out) || !(ffprobeDuration(out) > 5)) return false;
    console.log(at ? `[musicvideo] the song ran on to ${take.sungEnd == null ? "?" : take.sungEnd.toFixed(1)}s — it ends on the line finished at ${over.end.toFixed(1)}s, now ${(over.end / by).toFixed(1)}s of ${targetSec}s` : `[musicvideo] the song had sung everything by ${over.end.toFixed(1)}s and started over — it ends on its own last line, at ${(over.end / by).toFixed(1)}s of ${targetSec}s`);
    takeWords.set(out, (takeWords.get(take.path) || []).filter((w) => w.start < over.end).map((w) => ({ start: w.start / by, end: Math.min(w.end, over.end) / by })));
    takeBreaths.set(out, (takeBreaths.get(take.path) || []).filter((t) => t < over.end).map((t) => t / by));
    take.path = out; take.sungEnd = over.end / by;
    return true;
  } catch (e) { console.error(`[musicvideo] could not end the song on its last line — it is used as it came: ${e instanceof Error ? e.message.slice(0, 120) : e}`); }
  return false;
}
async function trimSongIntro(songPath: string, base: string, sheet?: string): Promise<{ path: string; sungEnd: number | null }> {
  let sungEnd: number | null = null;
  try {
    // WHERE THE SINGING IS is read off the song's own vocal track (vocal-track.server.ts — measured 2026-12-31: the
    // recognizer put a last word nine seconds early, and heard words all through a 13-second instrumental opening);
    // the recognizer is asked only when the vocal track cannot be had.
    const songUrl = await hostRender(base, songPath);
    let heard: Array<{ start: number; end: number }> = [];
    let breaths: number[] = [];
    // …and WHERE THE LYRIC IS (mv-song.ts lyricBounds): the sheet's first and last lines, looked for in the words
    // heard on the vocal track — a voice is not a line (a rap opened on ten seconds of "um, yeah").
    let bounds: ReturnType<typeof lyricBounds> | null = null;
    let over: ReturnType<typeof startedOver> = null;
    let lyric: Array<{ word: string; start: number; end: number }> = [];
    try {
      const vt = await (await import("./vocal-track.server")).vocalTrack(songUrl);
      try {
        heard = vt.phrases;
        breaths = vt.breaths;
        const edge = heard.length ? edgeLines(sheet || "") : null;
        if (edge) {
          try {
            const words = wordsFromWhisperx(await repPoll(await createWhisperx(`${base}/renders/${path.basename(vt.file)}`, null), 4 * 60_000, "song-lines"));
            const voiceStart = Math.min(...heard.map((p) => p.start)), voiceEnd = sungEndOf(heard) ?? 0;
            bounds = lyricBounds({ phrases: heard, words, firstLine: lineSpan(words, edge.first, voiceStart), lastLine: lineSpan(words, edge.last, voiceEnd) });
            over = startedOver(words, sheet || "");
            lyric = words.map((w) => ({ word: w.word, start: w.start, end: w.end }));
            if (bounds.adlib > 0 || bounds.tail > 0) console.log(`[musicvideo] the song's lines: the first is sung at ${bounds.first!.toFixed(1)}s (a voice from ${voiceStart.toFixed(1)}s), the last ends at ${bounds.end!.toFixed(1)}s (a voice until ${voiceEnd.toFixed(1)}s)`);
          } catch (e) { console.error(`[musicvideo] the song's lines could not be heard on its vocal track — the voice is measured instead: ${e instanceof Error ? e.message.slice(0, 120) : e}`); }
        }
      } finally { try { fs.unlinkSync(vt.file); } catch { /* nothing to clean */ } }
    } catch (e) { console.error(`[musicvideo] the vocal track could not be separated — the words are heard instead: ${e instanceof Error ? e.message.slice(0, 120) : e}`); }
    if (!heard.length) heard = wordsFromWhisperx(await repPoll(await createWhisperx(songUrl, null), 4 * 60_000, "song-intro"));
    const first = bounds?.first ?? (heard.length ? Math.min(...heard.map((w) => w.start)) : null);
    takeWords.set(songPath, heard.map((w) => ({ start: w.start, end: w.end })));
    takeBreaths.set(songPath, breaths);
    if (over) takeOver.set(songPath, over);
    takeLyric.set(songPath, lyric);
    const cut = introCut(first);
    sungEnd = bounds?.end ?? sungEndOf(heard);
    if (!(cut > 0.3)) return { path: songPath, sungEnd };
    const out = path.join(RENDERS(), `mvintro-${Date.now()}-${rid()}.mp3`);
    const r = await runFfmpeg(["-y", "-ss", cut.toFixed(2), "-i", songPath, "-af", "afade=t=in:st=0:d=0.35", "-c:a", "libmp3lame", "-b:a", "320k", out]);
    if (r.status === 0 && fs.existsSync(out) && ffprobeDuration(out) > 5) {
      console.log(`[musicvideo] the song opened on ${first!.toFixed(1)}s of music — started ${cut.toFixed(1)}s in, so the first word comes at ${(first! - cut).toFixed(1)}s`);
      takeWords.set(out, heard.filter((w) => w.end - cut > 0.2).map((w) => ({ start: Math.max(0, w.start - cut), end: w.end - cut })));
      takeBreaths.set(out, breaths.filter((t) => t - cut > 0.2).map((t) => t - cut));
      if (over) takeOver.set(out, { end: over.end - cut, next: over.next - cut });
      takeLyric.set(out, lyric.filter((w) => w.end - cut > 0.05).map((w) => ({ word: w.word, start: Math.max(0, w.start - cut), end: w.end - cut })));
      return { path: out, sungEnd: sungEnd == null ? null : Math.max(0, sungEnd - cut) };
    }
  } catch (e) { console.error(`[musicvideo] could not check the song's opening — it is used as it came: ${e instanceof Error ? e.message.slice(0, 120) : e}`); }
  return { path: songPath, sungEnd };
}

/** A LONG BREAK IS TAKEN IN (mv-song.ts, the net's part five): a stretch of music with nobody singing, between two
 *  sung lines, loses whole bars — cut on the song's own beat. The take is changed in place (its file and where its
 *  last word now falls). Anything that goes wrong leaves it as it was. */
async function tightenBreaks(take: { path: string; sungEnd: number | null }): Promise<void> {
  try {
    const words = takeWords.get(take.path);
    if (!words || words.length < 2) return;
    const cuts = breakCuts({ words, beats: await songBeats(take.path) });
    if (!cuts.length) return;
    const out = path.join(RENDERS(), `mvtight-${Date.now()}-${rid()}.mp3`);
    const r = await runFfmpeg(["-y", "-i", take.path, "-filter_complex", breakCutFilter(cuts), "-map", "[o]", "-c:a", "libmp3lame", "-b:a", "320k", out]);
    if (r.status !== 0 || !fs.existsSync(out) || !(ffprobeDuration(out) > 5)) return;
    const gone = cuts.reduce((n, c) => n + (c.to - c.from), 0);
    console.log(`[musicvideo] ${cuts.length === 1 ? "a long break" : `${cuts.length} long breaks`} with nobody singing taken in on the beat: ${cuts.map((c) => `${c.from.toFixed(1)}–${c.to.toFixed(1)}s`).join(", ")} (${gone.toFixed(1)}s of music out)`);
    takeWords.set(out, words.map((w) => ({ start: afterCuts(w.start, cuts), end: afterCuts(w.end, cuts) })));
    takeBreaths.set(out, (takeBreaths.get(take.path) || []).map((t) => afterCuts(t, cuts)));
    takeLyric.set(out, (takeLyric.get(take.path) || []).map((w) => ({ word: w.word, start: afterCuts(w.start, cuts), end: afterCuts(w.end, cuts) })));
    take.sungEnd = take.sungEnd == null ? null : afterCuts(take.sungEnd, cuts);
    take.path = out;
  } catch (e) { console.error(`[musicvideo] could not take a long break in — the song is used as it came: ${e instanceof Error ? e.message.slice(0, 120) : e}`); }
}

/** THE STAR'S OCTAVE, STRETCH BY STRETCH (mv-feature.ts starOctaveStretches): the song's vocal track is read in half-second
 *  slices; where the engine's singer leaps an octave out of the star's range, one more take of the song is made in the
 *  star's voice an octave off, and heard only there — cut at the breaths. `covered` is the star's take of the whole song,
 *  `hosted` the song it was made from. Anything that goes wrong leaves `covered` as it is. */
async function starStretches(covered: string, hosted: string, modelUrl: string, base: -12 | 0 | 12, gender: "m" | "f" | undefined, total: number): Promise<string> {
  let stem = "";
  const made: string[] = [];
  try {
    const vt = await (await import("./vocal-track.server")).vocalTrack(hosted);
    stem = vt.file;
    const hz = await sceneVoiceHz(stem, Math.ceil(total / STRETCH_STEP_SECONDS), STRETCH_STEP_SECONDS);
    const found = starOctaveStretches(hz, gender, base, STRETCH_STEP_SECONDS, total).filter((s) => Math.abs(base + s.shift) <= 12);
    if (!found.length) return covered;
    const stretches = snapStretches(found, vt.breaths, vt.phrases.map((p) => p.end));
    const shifts = [...new Set(stretches.map((s) => s.shift))];
    const args: string[] = ["-y", "-i", covered];
    for (const sh of shifts) {
      const take = await coverSongInVoice(hosted, modelUrl, { pitchChange: pitchChangeOf(base + sh) });
      made.push(take);
      args.push("-i", take);
    }
    const out = path.join(RENDERS(), `mvoct-${Date.now()}-${rid()}.mp3`);
    const filter = featureMixFilter(shifts.map((sh) => stretches.filter((s) => s.shift === sh)), total);
    const r = await runFfmpeg([...args, "-filter_complex", filter, "-map", "[a]", "-c:a", "libmp3lame", "-b:a", "320k", out]);
    if (r.status !== 0 || !fs.existsSync(out) || Math.abs(ffprobeDuration(out) - ffprobeDuration(covered)) > 0.6) throw new Error((r.stderr || "the mix came out the wrong length").slice(-160));
    console.log(`[musicvideo] the star's voice: ${stretches.map((s) => `${s.start.toFixed(1)}–${s.end.toFixed(1)}s an octave ${s.shift > 0 ? "up" : "down"}`).join(", ")} — the song's singer left the star's octave there`);
    return out;
  } catch (e) {
    console.error(`[musicvideo] the star's octave could not be fitted stretch by stretch — sung as it came: ${e instanceof Error ? e.message.slice(0, 160) : e}`);
    return covered;
  } finally {
    for (const f of [stem, ...made]) { if (f) { try { fs.unlinkSync(f); } catch { /* nothing to clear */ } } }
  }
}

/** THE SINGER'S GRIT, KEPT (mv-feature.ts gritLayer): the top of the ORIGINAL singer's vocal track is laid over a song
 *  that has been re-voiced as a cast member — everywhere (the star), or only inside `windows` (a featured singer).
 *  `sung` is the song before any cast voice went on it, the same length to the sample. Anything that goes wrong leaves
 *  the re-voiced song as it is. */
async function keepGrit(mix: string, sung: string, base: string, genre: string, windows?: ReadonlyArray<{ start: number; end: number }> | null): Promise<string> {
  let stem = "";
  try {
    const g = gritLayer(genre);
    stem = (await (await import("./vocal-track.server")).vocalTrack(await hostRender(base, sung))).file;
    const out = path.join(RENDERS(), `mvgrit-${Date.now()}-${rid()}.mp3`);
    const r = await runFfmpeg(["-y", "-i", mix, "-i", stem, "-filter_complex", gritFilter(g, windows), "-map", "[o]", "-c:a", "libmp3lame", "-b:a", "320k", out]);
    if (r.status === 0 && fs.existsSync(out) && ffprobeDuration(out) > 3) {
      console.log(`[musicvideo] the singer's own top end (above ${g.hz} Hz) is kept over the cast voice${windows && windows.length ? ` in ${windows.map((w) => `${w.start.toFixed(1)}–${w.end.toFixed(1)}s`).join(", ")}` : ""}`);
      return out;
    }
  } catch (e) { console.error(`[musicvideo] the singer's top end could not be kept — the cast voice is used as it came: ${e instanceof Error ? e.message.slice(0, 120) : e}`); }
  finally { if (stem) { try { fs.unlinkSync(stem); } catch { /* nothing to clear */ } } }
  return mix;
}

/** OVER EARLY (mv-song.ts, part seven): a take whose singing stops long before the video does — or whose whole file is
 *  shorter than the video, which the exact-length fit below would LOOP from the top — plays its last block of singing
 *  twice, joined on the beat. The join is measured on the result and the take is left alone if the beat slips. At most
 *  twice. Anything that goes wrong leaves the song as it came. */
async function repeatToFill(take: { path: string; sungEnd: number | null }, targetSec: number): Promise<void> {
  for (let pass = 0; pass < 2; pass++) {
    try {
      const sung = takeWords.get(take.path);
      const breaths = takeBreaths.get(take.path) || [];
      if (!sung || !sung.length || (sung.length < 2 && !breaths.length)) return;
      const phrases = phraseRuns(sung);
      const block = repeatBlock({ phrases, beats: await songBeats(take.path), sungEnd: take.sungEnd, total: ffprobeDuration(take.path), target: targetSec, breaths });
      if (!block) return;
      const out = path.join(RENDERS(), `mvagain-${Date.now()}-${rid()}.mp3`);
      const r = await runFfmpeg(["-y", "-i", take.path, "-filter_complex", repeatFilter(block), "-map", "[o]", "-c:a", "libmp3lame", "-b:a", "320k", out]);
      if (r.status !== 0 || !fs.existsSync(out) || !(ffprobeDuration(out) > 5)) return;
      const drift = joinDrift(await songBeats(out), block.to);
      if (!(drift <= REPEAT_MAX_DRIFT)) { console.log(`[musicvideo] the song is over early, but its last block does not join on the beat (off by ${Number.isFinite(drift) ? drift.toFixed(3) : "?"}s) — it is used as it came`); return; }
      const len = block.to - block.from;
      console.log(`[musicvideo] the singing was over at ${take.sungEnd!.toFixed(1)}s of a ${targetSec}s video — its last block (${block.from.toFixed(1)}–${block.to.toFixed(1)}s, ${block.beats} beats) is sung again on the beat: the singing now ends at ${(take.sungEnd! + len).toFixed(1)}s`);
      takeWords.set(out, [...phrases.filter((p) => p.start < block.to), ...phrases.filter((p) => p.end > block.from).map((p) => ({ start: Math.max(block.from, p.start) + len, end: p.end + len }))]);
      takeBreaths.set(out, [...breaths.filter((t) => t < block.to), ...breaths.filter((t) => t >= block.from).map((t) => t + len)]);
      take.sungEnd = take.sungEnd! + len;
      take.path = out;
    } catch (e) { console.error(`[musicvideo] could not sing the last block again — the song is used as it came: ${e instanceof Error ? e.message.slice(0, 120) : e}`); return; }
  }
}

/** THE ENDING (mv-song.ts tempoFit): a song whose last word would land after the video ends is played a
 *  little faster, pitch kept, so the ending is heard instead of cut. Anything that goes wrong leaves it. */
async function speedSongToFit(songPath: string, sungEnd: number | null, targetSec: number): Promise<string> {
  const by = tempoFit(sungEnd, targetSec);
  if (!(by > 1.004)) return songPath;
  try {
    const out = path.join(RENDERS(), `mvtempo-${Date.now()}-${rid()}.mp3`);
    const r = await runFfmpeg(["-y", "-i", songPath, "-af", `atempo=${by.toFixed(3)}`, "-c:a", "libmp3lame", "-b:a", "320k", out]);
    if (r.status === 0 && fs.existsSync(out) && ffprobeDuration(out) > 5) {
      console.log(`[musicvideo] the last word came at ${sungEnd!.toFixed(1)}s of a ${targetSec}s video — the song is played ${Math.round((by - 1) * 100)}% faster so its ending is heard`);
      return out;
    }
  } catch (e) { console.error(`[musicvideo] could not fit the song's ending — it is used as it came: ${e instanceof Error ? e.message.slice(0, 120) : e}`); }
  return songPath;
}

/** Force the song to EXACTLY `targetSec` seconds so the finished video lands on the length the merchant
 *  PICKED (and is billed for). minimax returns an unpredictable "full song" length, so without this the
 *  video came out however long the song happened to be — the tester's "I set 20s, got 40s" bug. Long song
 *  → trim to target with a soft tail fade; short song → loop it past the target, then trim + fade (covers
 *  the 2-minute tier when minimax sings short). Fails OPEN (returns the original path) so a fit hiccup
 *  never kills a render. */
async function fitSongToLength(songPath: string, targetSec: number): Promise<string> {
  try {
    const cur = ffprobeDuration(songPath);
    if (!(targetSec > 0) || !(cur > 0.5)) return songPath;
    if (Math.abs(cur - targetSec) < 0.25) return songPath; // already on target within a frame
    const out = path.join(RENDERS(), `mvfit-${Date.now()}-${rid()}.mp3`);
    const fade = Math.min(1.2, targetSec * 0.15);            // soft ending so the cut never clips mid-note
    const fadeStart = Math.max(0, targetSec - fade).toFixed(2);
    const afade = `afade=t=out:st=${fadeStart}:d=${fade.toFixed(2)}`;
    if (cur >= targetSec) {
      const r = await runFfmpeg(["-y", "-t", targetSec.toFixed(2), "-i", songPath,
        "-af", afade, "-c:a", "libmp3lame", "-b:a", "320k", out]);
      if (r.status === 0 && fs.existsSync(out) && ffprobeDuration(out) > 1) return out;
    } else {
      const loops = Math.ceil(targetSec / cur); // -stream_loop N repeats the input N extra times
      const r = await runFfmpeg(["-y", "-stream_loop", String(loops), "-i", songPath,
        "-t", targetSec.toFixed(2), "-af", afade, "-c:a", "libmp3lame", "-b:a", "320k", out]);
      if (r.status === 0 && fs.existsSync(out) && ffprobeDuration(out) > 1) return out;
    }
  } catch { /* fall through to the original song */ }
  return songPath;
}

/** Fallback clip when OmniHuman can't sing a scene: the still image held for the
 *  segment's length with the segment audio — so the song stays continuous and the
 *  render still completes (just a static shot for that beat). */
async function stillClip(imgPath: string, segAudioPath: string, dur: number, W: number, H: number): Promise<string> {
  const out = path.join(RENDERS(), `mv-still-${Date.now()}-${rid()}.mp4`);
  await runFfmpeg([
    "-y", "-loop", "1", "-i", imgPath, "-i", segAudioPath,
    "-t", dur.toFixed(2),
    "-vf", `scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},setsar=1,fps=30`,
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "256k", "-shortest", "-movflags", "+faststart", out,
  ]);
  if (!fs.existsSync(out)) throw new Error("[musicvideo] still-clip fallback failed");
  return out;
}

/** Assemble the clips into the finished music video. The MUSIC must never cut at a seam (the owner's
 *  "on the transition the music cuts" fix): each clip carried its OWN sliced segment, and cross-fading
 *  two adjacent slices left an audible break. So instead we (1) normalise every clip to EXACTLY D sec
 *  of SILENT video, (2) hard-join them on the beat (exact timeline = N×D), then (3) lay the ONE ORIGINAL
 *  continuous song over the whole thing. Continuous music carries across each cut so it reads smooth
 *  (how real music videos cut), and because every clip sits at its exact song position the lip-sync
 *  stays aligned. Falls back to a plain per-clip concat if anything here fails, so it never dies. */
/** The beats of the finished song, found by listening to it — so a paced edit can cut on them. Never
 *  fatal: no beats (a song with no steady pulse, a decode that fails) means the cuts stay on the grid. */
async function songBeats(songPath: string): Promise<number[]> {
  const raw = path.join(RENDERS(), `beats-${Date.now()}-${rid()}.f32`);
  try {
    const r = await runFfmpeg(["-y", "-i", songPath, "-ac", "1", "-ar", "11025", "-f", "f32le", raw]);
    if (r.status !== 0 || !fs.existsSync(raw)) return [];
    const buf = fs.readFileSync(raw);
    const pcm = new Float32Array(buf.byteLength >> 2);
    for (let i = 0; i < pcm.length; i++) pcm[i] = buf.readFloatLE(i * 4);
    const beats = beatTimes(pcm, 11025);
    if (beats.length > 2) console.log(`[musicvideo] the song's beat: about ${Math.round(60 / ((beats[beats.length - 1] - beats[0]) / (beats.length - 1)))} a minute (${beats.length} beats)`);
    return beats;
  } catch (e) {
    console.error(`[musicvideo] could not find the song's beat — cuts stay on the grid: ${e instanceof Error ? e.message.slice(0, 120) : e}`);
    return [];
  } finally { try { fs.unlinkSync(raw); } catch { /* nothing to clean */ } }
}

/** How far to turn the finished song up or down (dB) — measured, never guessed: its integrated loudness
 *  and its highest peak, read by ffmpeg, into mv-song.ts levelGain. 0 when it cannot be measured (the
 *  song then plays at the level it came at, as every video did before). */
async function songLevelGain(songPath: string): Promise<number> {
  try {
    const r = await runFfmpeg(["-hide_banner", "-nostats", "-i", songPath, "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"]);
    // (the filter also logs a running reading ten times a second: only its closing Summary is read)
    const err = r.stderr || "";
    const at = err.lastIndexOf("Summary:");
    if (at < 0) return 0;
    const tail = err.slice(at);
    const i = /I:\s*(-?[\d.]+)\s*LUFS/.exec(tail);
    const p = /Peak:\s*(-?[\d.]+)\s*dBFS/.exec(tail);
    const gain = levelGain(i ? parseFloat(i[1]) : null, p ? parseFloat(p[1]) : null);
    if (i && p) console.log(`[musicvideo] the song is at ${i[1]} LUFS, peak ${p[1]} dBFS → ${gain ? `${gain > 0 ? "+" : ""}${gain} dB` : "left as it is"}`);
    return gain;
  } catch { return 0; }
}

async function assembleMusicVideo(clips: string[], songPath: string, D: number, outPath: string, W: number, H: number, cuts?: Cut[]): Promise<void> {
  const N = clips.length;
  if (!N) throw new Error("[musicvideo] no clips to assemble");
  // a cut list that is just "every clip whole, in order" is the plain join below
  const edit = cuts && cuts.length > N && cuts.every((c) => c.src >= 0 && c.src < N && c.start >= 0 && c.dur > 0 && c.start + c.dur <= D + 1e-6) ? cuts : null;

  try {
    // 1) each clip → EXACTLY D sec, silent, uniform WxH/fps (tpad clones the last frame if a clip came
    //    back short, then -t trims to D — so the video lands exactly on the song's segment grid).
    const norm: string[] = [];
    for (let i = 0; i < N; i++) {
      const o = path.join(RENDERS(), `mvn-${Date.now()}-${i}-${rid()}.mp4`);
      const r = await runFfmpeg(["-y", "-i", clips[i], "-an",
        "-vf", `scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},setsar=1,fps=30,tpad=stop_mode=clone:stop_duration=2`,
        "-t", D.toFixed(2), "-c:v", "libx264", "-preset", "veryfast", "-crf", "21", "-pix_fmt", "yuv420p", o]);
      if (r.status === 0 && fs.existsSync(o) && ffprobeDuration(o) > 0.5) norm.push(o);
      else throw new Error(`[musicvideo] clip ${i} normalise failed`);
    }
    // 2) hard-join the uniform clips (exact timeline, no overlap) — or, at a faster PACE, cut them to the
    //    edit: the same footage, more scene changes, every performance shot still at its own place in the
    //    song (see mv-pace.ts). If that edit cannot be made the plain join below still makes the video.
    const silent = path.join(RENDERS(), `mvcat-${Date.now()}-${rid()}.mp4`);
    let joined = false;
    // (how long the finished video is — the fade to black ends where it does: mv-pace.ts endFade)
    const songLen = ffprobeDuration(songPath);
    const grid = N * D;
    const total = songLen > 1 ? (songLen >= grid - 0.5 ? grid : Math.min(grid, songLen)) : grid;
    if (edit) {
      // THE PACED EDIT IN PARTS OF SIX CUTS (mv-pace.ts → mvEditParts): in one ffmpeg, a fast edit of two minutes of
      // ten-second scenes climbed to 1,610 MB (measured 2026-11-25, one decoding thread a clip) — the frames of a clip
      // lent ahead of its own place wait in the graph. Each part opens one input a cut, nothing split, nothing waits.
      // (three cuts a part in full HD: each frame is more than twice the memory)
      const plan = mvEditParts(edit, 30, W * H > 1_500_000 ? 3 : undefined);
      const partFiles = plan.parts.map((_, p) => `${silent}.part${p + 1}.mp4`);
      const partList = `${silent}.parts.txt`;
      let why = "";
      try {
        for (let p = 0; p < plan.parts.length && !why; p++) {
          const part = plan.parts[p];
          const graph = p === plan.parts.length - 1 ? fadedGraph(part.graph, endFade(total, (plan.frames - part.frames) / 30)) : part.graph;
          const re = await runFfmpeg(mvEditPartArgs(part.files.map((i) => norm[i]), graph, plan.parts.length === 1 ? silent : partFiles[p]));
          if (re.status !== 0) why = `part ${p + 1} of ${plan.parts.length}: ${(re.stderr || "").slice(-200)}`;
        }
        if (!why && plan.parts.length > 1) {
          fs.writeFileSync(partList, mvEditList(partFiles, plan.parts.map((x) => x.frames), 30), "utf8");
          const re = await runFfmpeg(mvEditJoinArgs(partList, silent));
          if (re.status !== 0) why = `the parts put together: ${(re.stderr || "").slice(-200)}`;
        }
      } finally {
        for (const f of [...partFiles, partList]) { try { fs.rmSync(f, { force: true }); } catch { /* best effort */ } }
      }
      joined = !why && fs.existsSync(silent) && Math.abs(ffprobeDuration(silent) - N * D) < 0.5;
      if (!joined) console.error(`[musicvideo] the paced edit (${edit.length} cuts in ${plan.parts.length} parts) could not be made — joining the clips whole: ${why || "its length is not the video's"}`);
    }
    if (!joined) {
      const listPath = path.join(RENDERS(), `mvlist-${Date.now()}-${rid()}.txt`);
      fs.writeFileSync(listPath, norm.map((p) => `file '${p.replace(/'/g, "'\\''")}'`).join("\n"));
      const rc = await runFfmpeg(["-y", "-f", "concat", "-safe", "0", "-i", listPath,
        "-vf", endFade(total), "-c:v", "libx264", "-preset", "veryfast", "-crf", "21", "-pix_fmt", "yuv420p", "-an", silent]);
      if (rc.status !== 0 || !fs.existsSync(silent)) throw new Error("[musicvideo] concat failed");
    }
    // 3) lay the ORIGINAL continuous song over the whole cut (no seam, no per-slice crossfade). End on
    //    the music (trim to the shorter of the video grid and the real song) so there's no dead air.
    //    The song was FIT to the grid upstream; a re-encoded or re-voiced track can land a few ms short of
    //    it, so pad those with silence (apad) and cut on the grid — the file is EXACTLY the picked length.
    //    Only a genuinely short song (a fit that failed open) still ends the video early.
    // THE LEVEL: one plain gain to where the platforms play (mv-song.ts levelGain) — the song engine's
    // own level swings ten decibels from song to song, and a hot one peaked over full scale.
    const gain = await songLevelGain(songPath);
    const under = gain ? `volume=${gain.toFixed(1)}dB,apad` : "apad";
    // FILM GRAIN over the whole cut (mv-grain.ts). A pass that fails leaves the video as it was: the picture copied, below.
    if (grainOn() && grainFits(W, H, total)) {
      const t0 = Date.now(), rg = await runFfmpeg(grainArgs({ video: silent, song: songPath, audio: under, seconds: total, W, H, output: outPath }));
      if (rg.status === 0 && fs.existsSync(outPath) && Math.abs(ffprobeDuration(outPath) - total) < 0.5) { console.log(`[musicvideo] film grain over ${total.toFixed(0)}s in ${Math.round((Date.now() - t0) / 1000)}s`); return; }
      console.error(`[musicvideo] the grain could not be put on, the video goes out without it: ${(rg.stderr || "").slice(-200)}`);
    }
    const ra = await runFfmpeg(["-y", "-i", silent, "-i", songPath,
      "-map", "0:v", "-map", "1:a", "-af", under, "-t", total.toFixed(2),
      "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", outPath]);
    if (ra.status === 0 && fs.existsSync(outPath) && ffprobeDuration(outPath) > 1) return;
  } catch { /* fall through to the per-clip concat */ }

  // FALLBACK: plain hard-cut concat keeping each clip's audio — SIX CLIPS AT MOST IN ONE ffmpeg (mv-pace.ts → THE
  // FALLBACK JOIN: twenty-four Full-HD clips in one were 1,163 MB, measured): each part by the graph the fallback
  // always had, then the parts end to end, the picture copied, the sound encoded once.
  const parts = mvFallbackParts(N);
  const partFiles = parts.map((_, p) => `${outPath}.part${p + 1}.mov`);
  const partList = `${outPath}.parts.txt`;
  try {
    let made = true;
    for (let p = 0; p < parts.length && made; p++) {
      const r = await runFfmpeg(mvFallbackPartArgs(clips.slice(parts[p].from, parts[p].to), W, H, partFiles[p]));
      made = r.status === 0 && fs.existsSync(partFiles[p]);
    }
    if (made) {
      fs.writeFileSync(partList, partFiles.map((f) => `file '${f.replace(/\\/g, "/").replace(/'/g, "'\\''")}'`).join("\n"), "utf8");
      const r = await runFfmpeg(mvFallbackJoinArgs(partList, outPath));
      if (r.status === 0 && fs.existsSync(outPath)) return;
    }
  } finally {
    for (const f of [...partFiles, partList]) { try { fs.rmSync(f, { force: true }); } catch { /* best effort */ } }
  }
  fs.copyFileSync(clips[0], outPath);
}

/** Vision gate for props: is the picked prop (a tiger, a horse…) actually visible in this scene
 *  image? Country treatments keep writing their OWN animals (a "loyal dog") that crowd the prop out,
 *  and an edit occasionally just drops it — this catches both so we can re-roll. Fails OPEN (accept)
 *  on a vision outage so a QA hiccup never blocks a render. sonnet-4-6 (not haiku): the strict reader,
 *  same model as the cartoon product-in-hand gate. */
async function sceneShowsProp(imgUrl: string, noun: string): Promise<boolean> {
  try {
    const ans = await anthropicVision(
      `Look at this music-video frame. Is a real, recognizable ${noun} clearly visible in it? Reply with ONE word, YES or NO.\nYES = a ${noun} is clearly present in the shot.\nNO = there is no ${noun} — only people, or a different animal such as a dog, or no animal at all.`,
      [imgUrl], { maxTokens: 8, model: "claude-sonnet-4-6" }
    );
    return /\byes\b/i.test(ans);
  } catch { return true; }
}

/** What the checker sees in a cast still: how many people, WHICH of the cast (it is shown their
 *  reference pictures after the frame), whether anyone is in it twice or blended, who holds a
 *  microphone, whether the prop is there. Null when it cannot be read — a vision outage never blocks a
 *  render. sonnet-4-6, the strict reader (the same model as the prop gate above). */
// (ROOM TO THINK: asked for "ONLY this JSON", the reader still sometimes writes a paragraph of what it
//  sees first — and is the more right for it. At 450 tokens one answer in three about a re-dressed scene
//  ran out before its JSON and could not be read, 2026-11-22; a picture nobody could read is let through.)
const CAST_CHECK_TOKENS = 1000;
async function readCast(imgUrl: string, castRefs: string[], prop?: string): Promise<CastCheck | null> {
  const refs = castRefs.slice(0, 3);
  // An answer that cannot be read is asked for once more before the picture is let through unlooked-at —
  // and it is SAID when that happens: a re-rolled performance came back with a microphone its scene
  // ruled out and no flag on it (2026-11-22), and nothing recorded whether the check had seen it. Room
  // for a sentence before the JSON, too: the reply is found wherever it sits in the answer.
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      // (room for the garments it is asked to write down before it answers — three people's worth)
      const raw = await anthropicVision(castCheckPrompt({ refs: refs.length, prop }), [imgUrl, ...refs], { maxTokens: CAST_CHECK_TOKENS, model: "claude-sonnet-4-6" });
      const read = parseCastCheck(raw);
      if (read) return read;
      console.error(`[musicvideo] the cast check's answer could not be read${attempt ? " — the picture is taken as it is" : " — asking again"}: ${String(raw).replace(/\s+/g, " ").slice(0, 160)}`);
    } catch (e) {
      console.error(`[musicvideo] the cast check could not be made${attempt ? " — the picture is taken as it is" : " — trying again"}: ${e instanceof Error ? e.message.slice(0, 140) : e}`);
    }
  }
  return null;
}

/** THE CAST CHECK, ASKED BY HAND — the admin's diagnostic (web.film.tsx `readCastStill`): the same reader,
 *  the same pictures and, unless another question is given to try, the same question the storyboard asks
 *  about a cast still. It returns the reader's own words beside what was read from them, so a flag can be
 *  explained and a change to the question tried on real stills before it ships. (A change to the clothes
 *  question was first tried on a different reader with the pictures pasted side by side — close, not
 *  the same; 2026-11-22.) */
export async function readCastStillByHand(o: { img: string; refs: string[]; prop?: string; question?: string }): Promise<{ question: string; raw: string; reading: CastCheck | null }> {
  const base = (process.env.SHOPIFY_APP_URL || "").replace(/\/$/, "");
  const abs = (u: string): string => (u.startsWith("http") ? u : `${base}${u}`);
  const refs = o.refs.slice(0, 3).map(abs);
  const question = (o.question || "").trim().slice(0, 4000) || castCheckPrompt({ refs: refs.length, prop: o.prop });
  const raw = String(await anthropicVision(question, [abs(o.img), ...refs], { maxTokens: CAST_CHECK_TOKENS, model: "claude-sonnet-4-6" }));
  return { question, raw, reading: parseCastCheck(raw) };
}

/** A cast still and how it fared when it was looked at: `faults` 0 = right, more = what was still wrong
 *  with the best of the tries (the storyboard flags that scene for a re-roll); null = it could not be
 *  checked. `reading` = what the check saw in the picture that was kept (who, a microphone, anything
 *  impossible, black bars) — null when it was not looked at; it rides back with the storyboard so a flag
 *  can be explained, and a picture that was let through unlooked-at can be told from one that passed. */
type StillReading = (Partial<CastCheck> & { bars?: boolean }) | null;
type CheckedStill = { img: string | null; faults: number | null; reading?: StillReading };

/** ONE still with more than one of the cast in it. A tester picked a star and two back characters and
 *  got one back character, holding the microphone (2026-11-21) — so this picture is no longer taken on
 *  trust. The prompt says who is who before anything else (mv-cast.ts), and the result is LOOKED AT: the
 *  right number of people, a microphone only where one belongs and only in the singer's hand, the prop
 *  if the scene has one. A wrong picture is made again (twice at most) with the fault named; the best of
 *  the tries is kept, so a check that keeps failing still never costs the scene. */
async function castStill(o: {
  /** the genre's label ("Rap / Hip-Hop") */
  genre: string;
  shot: Shot;
  visual: string;
  /** who leads the shot — front and centre, and the one singing in a performance — then everyone else */
  leadRef: string;
  otherRefs: string[];
  asp: string;
  prop?: { noun: string; phrase: string; ref?: string | null; animal?: boolean };
  abs: (u: string | null | undefined) => string | null;
  tag?: string;
}): Promise<CheckedStill> {
  const others = o.otherRefs.filter((r) => r && r !== o.leadRef).slice(0, MAX_COSTARS);
  const k = others.length;
  const performing = o.shot.role === "perform";
  const micOk = micFits(o.visual);
  // how it is framed: the shot list's way — or from inside the car, when the scene is a ride in one
  const fr = framingOf(o.shot, o.visual, k);
  // three reference pictures at most: the cast first, the prop when there is room for it
  const people = [o.leadRef, ...others];
  const refs = people.slice();
  const propRefIn = !!(o.prop && o.prop.ref && refs.length < 3);
  if (propRefIn) refs.push(o.prop!.ref!);
  const propLine = !o.prop ? "" : `Also in the shot: ${propRefIn ? `the ${o.prop.noun} from the 3rd reference image` : o.prop.phrase} — exactly one${o.prop.animal ? ", and no other animal" : ""}`;
  // the establishing wide and the atmosphere shot have the people small in the frame: nobody to count
  // (inside a car they are close whatever the slot)
  const expect = !fr.ride && (o.shot.slot === 0 || o.shot.slot === 7) ? null : k + 1;
  let best: { img: string; faults: number; reading: StillReading } | null = null;
  let fix = "";
  for (let attempt = 0; attempt < 3; attempt++) {
    const prompt = castStillPrompt({ genre: o.genre, role: o.shot.role, frame: fr.frame, visual: o.visual, costars: k, micOk, extra: [propLine, fr.sense.replace(/[.\s]+$/, ""), fix].filter(Boolean).join(". ") });
    let img: string | null = null;
    try { img = await renderStyledSeedMulti(prompt, refs, o.asp, undefined, CAST_PROMPT_MAX); } catch { img = null; }
    if (!img) continue;
    // looked at two ways: WHO is in it and what they are doing (the vision check), and whether the
    // picture fills its frame (a wide composition asked for upright sometimes comes back with black bars)
    const [seen, bars] = await Promise.all([readCast(o.abs(img) || img, people.map((r) => o.abs(r) || r), o.prop?.noun), stillHasBars(img)]);
    if (!seen && !bars) return { img, faults: null, reading: null }; // the checker is out: the picture is taken as it is
    const faults = (seen ? castFaults(seen, expect, micOk, performing, !!o.prop, othersCount(o.visual) || othersAsked(o.visual)) : 0) + (bars ? 2 : 0);
    if (!best || faults < best.faults) best = { img, faults, reading: { ...(seen || {}), bars } };
    if (!faults) break;
    fix = [seen ? castFix(seen, expect, micOk, performing, o.prop?.noun, othersCount(o.visual) || othersAsked(o.visual)) : "", bars ? FILL_FRAME : ""].filter(Boolean).join(". ");
    console.log(`[musicvideo] ${o.tag || "cast shot"}: try ${attempt + 1} had ${seen ? `${seen.people} of ${expect ?? "any"} people, seen=${JSON.stringify(seen.seen || null)}, twin=${seen.twin ?? "?"}, dressed=${JSON.stringify(seen.dressed || null)}, odd=${seen.odd ?? "?"}, mic=${seen.mic}${o.prop ? `, prop=${seen.prop}` : ""}` : "no reading"}${bars ? ", black bars round the picture" : ""}${attempt < 2 ? " — making it again" : " — keeping the best of three"}`);
  }
  return best || { img: null, faults: null };
}

/** AS MANY PEOPLE AS WAS ASKED FOR (the owner, 2027-01-01: "someone wants a clip with 6 girls in baclavas" · "They think it, we can make
 *  it type of deal"): a scene that says how many others are in it is counted, and a picture that came back short has exactly the
 *  missing ones added — once, and kept only when a second look says there are more. Anything that goes wrong: the picture as it was. */
async function wholeGroup(img: string, visual: string, cast: number, asp: "9:16" | "16:9" | "1:1", abs: (u: string | null | undefined) => string | null, tag: string): Promise<{ img: string; wrong: number }> {
  const want = othersCount(visual), who = othersPhrase(visual);
  if (!want || !who) return { img, wrong: 0 };
  // (the cast beside the artist are not "others": they are taken off the count, never off the match)
  const look = async (u: string) => {
    const r = parseOthersCheck(String(await anthropicVision(othersCheckPrompt(who), [abs(u) || u], { maxTokens: 900, model: "claude-sonnet-4-6" })));
    return r ? { others: Math.max(r.match, r.others - (cast - 1)), match: r.match } : null;
  };
  let best = img, left = 0;
  try {
    let seen = await look(img);
    if (!seen) return { img, wrong: 0 };
    left = othersWrong(seen, want);
    for (let attempt = 0; attempt < 2 && left > 0; attempt++) {
      const more = await editSubjectIntoScene(abs(best) || best, addOthersPrompt(visual, seen.others, want, cast, seen.others - seen.match), SOLO_EDIT_MAX, asp);
      const after = more ? await look(more) : null;
      console.log(`[musicvideo] ${tag}: ${seen.match} of the ${want} asked for (${who.slice(0, 60)}), ${seen.others} others in all; mended: ${after ? `${after.match} of ${after.others}` : "not read"}`);
      if (!more || !after || othersWrong(after, want) >= left) break;
      best = more; seen = after; left = othersWrong(after, want);
    }
  } catch (e) { console.error(`[musicvideo] ${tag}: the group was not checked: ${e instanceof Error ? e.message.slice(0, 120) : e}`); }
  return { img: best, wrong: left };
}

/** Build the per-scene SEED stills (the storyboard): the hero portrait → a locked single-animal
 *  reference + an artist-anchor per prop → one edited, vision-gated still per scene. SHARED by
 *  generateMusicVideo and the FREE pre-seed PREVIEW, so what the owner approves in the storyboard is
 *  EXACTLY what the video renders from — no surprise after a long render. Returns absolute scene-image
 *  URLs (a null for a scene that totally failed; the caller falls back on the hero). */
async function buildMusicVideoSeeds(p: {
  genre: string;
  props?: string[];
  /** The merchant's OWN props — AI-made or an uploaded photo. Each carries its image, which IS the
   *  prop reference (no "generate a tiger" guesswork — the render uses the exact thing they chose). */
  customProps?: Array<{ key: string; label: string; img: string }>;
  scenes: FilmTreatment["scenes"];
  propForScene: Record<number, string>;
  artistBible: string;
  /** The merchant PICKED one of their avatars to BE the artist — lock THAT face for the whole video. */
  heroUrl?: string;
  /** Extra named cast beyond the lead (co-stars, dancers) — each face is styled into the genre then
   *  composed INTO perform scenes alongside the artist (identity-locked, never blended). */
  castExtra?: Array<{ img: string; name: string }>;
  /** Per-scene cast (owner edit): scene index → the cast IMAGES to feature in THAT scene (the artist's
   *  hero img and/or co-star imgs). Lets each scene differ — star-only here, star+co-star there, or a
   *  set-only b-roll. When unset for a scene, falls back to "all cast in every perform scene" (legacy). */
  castForScene?: Record<number, string[]>;
  /** Wardrobe (owner edit): cast member IMG → an outfit description ("a sharp black suit"). Applied when
   *  that member is styled into the genre, so they wear it for the whole video. */
  outfits?: Record<string, string>;
  /** …and the PICTURE of that outfit the maker approved in the wardrobe row (cast member IMG → the
   *  picture of them wearing it). When it is there, they are styled FROM it, so what was approved is
   *  what is worn. */
  outfitImgs?: Record<string, string>;
  /** how the artist ("" = not named) and each co-star carry themselves in this song (mv-looks.ts) */
  looks?: unknown;
  artistName?: string;
  /** Output shape — "9:16" (default), "16:9" or "1:1". Drives the seed render aspect (clips follow). */
  aspect?: string;
  /** How long each scene is (5 or 10) — a short video leads with the performance (mv-pace.ts defaultRole). */
  sceneSeconds?: number;
  jobId?: string;
  resume?: Record<string, string | undefined>;
  base: string;
}): Promise<{ artistRef: string | null; sceneImgs: (string | null)[]; sceneFaults: (number | null)[]; sceneChecks: StillReading[]; castRefs: string[] }> {
  // (a STUDIO SESSION — mv-set.ts — is finished in a studio's plain phone look, not the genre's "premium music video" one)
  const g0 = GENRES[genreOrDefault(p.genre)];
  const g = isStudioSession(p.scenes.map((s) => s.visual)) ? { ...g0, look: STUDIO_LOOK } : g0;
  const custom = p.customProps || [];
  const customOf = (k: string) => custom.find((c) => c.key === k);
  const propList = (p.props || []).filter((k) => PROPS[k] || customOf(k));
  const propNoun = (k: string): string => { const c = customOf(k); return (c ? c.label : (PROPS[k]?.label || k)).replace(/^[^\p{L}]+/u, "").trim().toLowerCase() || k; };
  const propPhrase = (k: string): string => { const c = customOf(k); return c ? `the ${c.label}` : (PROPS[k]?.phrase || `a ${propNoun(k)}`); };
  // The "only animal, no dog" guard was tuned for the ANIMAL catalog props; a custom skateboard
  // isn't an animal, so only apply it to catalog props (custom props seed from their own photo).
  const animalGuard = (k: string, noun: string): string => (customOf(k) ? "" : ` The ONLY animal in frame is this one ${noun}: do NOT add a dog or any other animal.`);
  const resume = p.resume || {};
  const ckpt = async (patch: Record<string, unknown>) => { if (p.jobId) await checkpointJob(p.jobId, patch); };
  const abs = (u: string | null | undefined): string | null => (u ? (u.startsWith("http") ? u : `${p.base}${u}`) : null);
  const scenes = p.scenes;
  const propForScene = p.propForScene;
  const asp = (p.aspect === "16:9" || p.aspect === "1:1") ? p.aspect : "9:16";
  // THE WARDROBE IS LOCKED (mv-cast.ts castStylePrompt): a cast member is styled into the genre from the
  // picture that shows what they WEAR — the approved picture of the outfit the maker picked, else their
  // own picture ("Own look") — and the styling keeps those clothes. The scenes inherit the styled
  // picture's wardrobe, so that is what they wear for the whole video. (It used to re-dress everyone
  // for the genre: a navy suit became a sequin bomber in one video and a black blazer in the next.)
  const wardrobeOf = (img: string | null | undefined): { src: string | null; outfit: string; pictured: boolean } => {
    const outfit = img && p.outfits ? (p.outfits[img] || "").trim() : "";
    const pic = outfit && img && p.outfitImgs ? abs((p.outfitImgs[img] || "").trim() || null) : null;
    return { src: pic || abs(img), outfit, pictured: !!pic };
  };
  /** One cast member styled into the genre, wearing what was picked. `own` is their own picture. An
   *  approved outfit picture that can no longer be read is not kept as their reference: they are then
   *  dressed from the outfit's words, from their own picture, as before the lock. */
  const styleMember = async (ownImg: string | null | undefined, perform?: string, manner = ""): Promise<{ styled: string | null; own: string | null }> => {
    const own = abs(ownImg);
    if (!own) return { styled: null, own: null };
    const w = wardrobeOf(ownImg);
    let styled = await editSubjectIntoScene(w.src || own, castStylePrompt({ genreLabel: g.label, look: g.look, perform, outfit: w.outfit, outfitPictured: w.pictured, manner, realism: REALISM }), STYLE_PROMPT_MAX);
    if (!styled && w.pictured) styled = await editSubjectIntoScene(own, castStylePrompt({ genreLabel: g.label, look: g.look, perform, outfit: w.outfit, outfitPictured: false, manner, realism: REALISM }), STYLE_PROMPT_MAX);
    // no maker's mark nobody asked for: every scene is drawn from this picture (mv-cast.ts logoCheckPrompt). Their own clothes are left alone.
    if (styled && w.outfit && !w.pictured) try {
      const marked = /^\W*yes\b/i.test(String(await anthropicVision(logoCheckPrompt(w.outfit), [abs(styled) || styled], { maxTokens: 10, model: "claude-sonnet-4-6" })));
      const bare = marked ? await editSubjectIntoScene(abs(styled) || styled, LOGO_OFF_PROMPT, STYLE_PROMPT_MAX) : null;
      console.log(`[musicvideo] the outfit: ${!marked ? "no maker's mark" : bare ? "a maker's mark was taken off" : "a maker's mark is still on it"}`);
      if (bare) styled = bare;
    } catch (e) { console.error(`[musicvideo] the outfit was not checked for logos: ${e instanceof Error ? e.message.slice(0, 120) : e}`); }
    return { styled, own };
  };

  // ARTIST hero — ONE realistic portrait that locks the look (face + wardrobe) for the WHOLE video.
  // If the merchant PICKED one of their avatars, lock THAT face as the artist — style it into the genre
  // (keep the exact identity) so the person they chose is who performs every scene. Otherwise generate
  // a fresh artist that fits the genre.
  const styleArtist = async (): Promise<string | null> => {
    const cached = abs(resume.ckArtist);
    if (cached) return cached;
    const picked = abs(p.heroUrl);
    let ref: string | null = null;
    if (picked) {
      const { styled } = await styleMember(p.heroUrl, g.perform, mannerOf(p.looks, p.artistName || ""));
      ref = styled || picked;
    } else {
      ref = await renderCreativeSeed(`A realistic ${g.label} music-video shot of the artist, who ${g.perform}, to camera: ${p.artistBible}. ${g.look}. Clear sharp face with a natural, genuine expression that fits the song's emotion — NOT angry, snarling or aggressive. ${REALISM}`, "9:16");
    }
    if (ref) await ckpt({ ckArtist: ref });
    return abs(ref);
  };

  // EXTRA CAST — style each picked co-star into the genre like the lead (identity locked), so they can
  // be composed INTO perform scenes alongside the artist. Cached per member so a restart doesn't redo it.
  const castExtra = (p.castExtra || []).filter((m) => m && m.img).slice(0, MAX_COSTARS); // 1 star + up to 2 co-stars = 3-ref compositing max (more faces break the render)
  const styleCostar = async (m: { img: string; name: string }, ci: number): Promise<string | null> => {
    const cached = abs(resume[`ckCast_${ci}`]);
    if (cached) return cached;
    const { styled, own: src } = await styleMember(m.img, undefined, mannerOf(p.looks, (m.name || "").trim()));
    if (!src) return null;
    const cref = abs(styled) || src;
    await ckpt({ [`ckCast_${ci}`]: cref });
    return cref;
  };
  // The star and the co-stars are dressed AT THE SAME TIME: one after another they were most of the wait
  // for a storyboard (the first live one with two co-stars: about a minute and a half before a single
  // scene was drawn, of two and a half in all).
  const [artistStyled, ...costarStyled] = await Promise.all([styleArtist(), ...castExtra.map((m, ci) => styleCostar(m, ci).catch(() => abs(m.img)))]);
  const artistRef: string | null = artistStyled;
  // index-aligned with castExtra (a co-star whose styling failed keeps their own picture)
  const castRefs: string[] = castExtra.map((m, ci) => costarStyled[ci] || abs(m.img) || "");
  const castNameList = castExtra.map((m) => (m.name || "").trim());
  const sceneSec = sceneSecondsOf(p.sceneSeconds);
  // WHO a cast picture is: -1 = the artist, k = co-star k (a per-scene cast list stores source pictures).
  const heroAbs = abs(p.heroUrl);
  const whoOfImg = (img: string): number | null => {
    const a = abs(img);
    if (!a) return null;
    if (heroAbs && a === heroAbs) return -1;
    const k = castExtra.findIndex((m) => abs(m.img) === a);
    return k >= 0 ? k : null;
  };
  const refOf = (w: number): string | null => (w < 0 ? artistRef : castRefs[w] || null);

  // PROP references + artist-anchors — the robust "props must actually show" path (single locked
  // animal per prop + an artist+prop anchor; every prompt says this is the ONLY animal, no dog).
  const propRefs: Record<string, string> = {};
  const propAnchors: Record<string, string> = {};
  if (artistRef) {
    for (const k of propList) {
      const noun = propNoun(k);
      const c = customOf(k);
      // Custom prop: its OWN photo IS the reference. Catalog prop: render one locked single-subject shot.
      let pr = abs(resume[`ckPropRef_${k}`]) || (c ? abs(c.img) : null);
      if (!pr) { const r = await renderCreativeSeed(`A single real ${noun} — exactly ONE ${noun}, full body, photorealistic, plain neutral background. The only subject is this one ${noun}. ${REALISM}`, "9:16"); pr = abs(r); }
      if (pr) { propRefs[k] = pr; if (!resume[`ckPropRef_${k}`]) await ckpt({ [`ckPropRef_${k}`]: pr }); }
      const cached = abs(resume[`ckProp_${k}`]);
      if (cached) { propAnchors[k] = cached; continue; }
      const a = await editSubjectIntoScene(artistRef, `Keep this EXACT person identical. Place them together with exactly ONE ${propPhrase(k)} — a SINGLE ${noun}, only one.${animalGuard(k, noun)} Full body, neutral studio backdrop. ${REALISM}`);
      propAnchors[k] = a ? (abs(a) || artistRef) : artistRef;
      await ckpt({ [`ckProp_${k}`]: propAnchors[k] });
    }
  }

  // PER-SCENE stills — edit the hero (or the artist+prop anchor) into each setting; VISION-GATE props
  // (if the picked prop didn't survive the edit, force it in with a hard-locked [artist, prop] compose).
  const made = await mapLimit(scenes, 3, async (s, i): Promise<CheckedStill> => {
    const shot = shotFor(s, i, scenes.length, sceneSec);
    // WHO is in this scene (mv-cast.ts sceneCast): who LEADS it and who is beside them. The artist leads
    // every scene but a performance in a co-star's own verse, which that co-star leads — it is their
    // voice there, so their mouth. Beside the lead: the maker's per-scene pick (castForScene stores
    // source pictures), else the shared default — every co-star in the artist's performance, the ones a
    // cut scene names (all of them in the dance scene), nobody in a co-star's own performance.
    const picked = p.castForScene ? p.castForScene[i] : undefined;
    const cast = sceneCast({ scene: s, role: shot.role, slot: shot.slot, names: castNameList, listed: picked ? picked.map(whoOfImg).filter((w): w is number => w != null) : undefined });
    const featLead = cast.lead >= 0 && !!refOf(cast.lead);
    const leadRef = (featLead ? refOf(cast.lead) : artistRef) || artistRef;
    const otherRefs = Array.from(new Set(cast.others.map(refOf).filter((r): r is string => !!r && r !== leadRef))).slice(0, MAX_COSTARS);
    // (a prop is the ARTIST's — its anchor picture is the artist with it — so a co-star's own shot has none)
    const propKey = featLead ? undefined : propForScene[i];
    const noun = propKey ? propNoun(propKey) : "";
    const srcRef = featLead ? leadRef : ((propKey && propAnchors[propKey]) || artistRef);
    const micOk = micFits(s.visual);
    const propClause = propKey ? ` Keep the SAME single ${noun} from the reference in the shot — exactly one ${noun}, no duplicates.${animalGuard(propKey, noun)}` : "";
    const manner = mannerOf(p.looks, featLead ? castNameList[cast.lead] || "" : p.artistName || "");
    const performNote = shot.role === "perform" ? ` The artist ${g.perform}, ${faceLine(manner)}.` : manner ? ` The artist's manner: ${manner}.` : "";
    // Compose the scene still, three ways (the prompts are built in mv-cast.ts — who is in the shot and
    // the microphone rule come FIRST there, because each picture call reads a limited length):
    //   · the lead WITH others  → composed from everyone's reference, then checked by eye (castStill);
    //   · the lead alone, wide or square → composed from their reference at that shape;
    //   · the lead alone, upright → their own picture edited into the scene (the proven path).
    const multiCast = otherRefs.length > 0 && !!leadRef; // the scene's cast in ANY scene (barn band, truck riders), not just a performance
    // how the lead ALONE is framed here (a shot with co-stars works its own out, in castStill): the shot
    // list's framing — or from inside the car, when the scene is a ride in one — and the plain-sense rule
    const fr = framingOf(shot, s.visual, 0);
    const senseNote = fr.sense ? ` ${fr.sense}` : "";
    let faults: number | null = null;
    let reading: StillReading | undefined;
    const genPrimary = async (fill = false): Promise<string | null> => {
      if (multiCast && leadRef) {
        const r = await castStill({ genre: g.label, shot, visual: s.visual, leadRef, otherRefs, asp, abs, tag: `scene ${i + 1}`,
          prop: propKey ? { noun, phrase: propPhrase(propKey), ref: propRefs[propKey], animal: !customOf(propKey) } : undefined });
        faults = r.faults;
        reading = r.reading;
        return r.img;
      }
      const fillNote = fill ? ` ${FILL_FRAME}.` : "";
      if (srcRef && asp !== "9:16") return renderStyledSeedMulti(soloStillPrompt({ genre: g.label, role: shot.role, frame: fr.frame, visual: s.visual, micOk, extra: `${propClause}${senseNote}${fillNote}` }), [srcRef], asp, undefined, CAST_PROMPT_MAX);
      if (srcRef) return editSubjectIntoScene(srcRef, soloEditPrompt({ role: shot.role, frame: fr.frame, visual: s.visual, micOk, extra: `${propClause}${performNote}${senseNote}${fillNote}` }), SOLO_EDIT_MAX, asp);
      return renderCreativeSeed(`${fr.frame}. ${s.visual}. ${g.look}. ${REALISM}`, asp);
    };
    // RETRY before giving up — a transient gen blip otherwise fell back to the raw artist portrait, which
    // came out IDENTICAL across failed scenes AND in the portrait's 9:16 (ignoring the chosen shape).
    let img: string | null = null;
    for (let attempt = 0; attempt < 2 && !img; attempt++) {
      if (attempt) await new Promise((r) => setTimeout(r, 1500));
      try { img = await genPrimary(); } catch { img = null; }
    }
    // BLACK BARS round the picture (a cast still checks its own): made once more, told to fill the frame;
    // if that does not cure it the scene is flagged for the maker to re-roll
    if (img && !multiCast && (await stillHasBars(img))) {
      let again: string | null = null;
      try { again = await genPrimary(true); } catch { again = null; }
      if (again && !(await stillHasBars(again))) img = again;
      else { faults = 2; reading = { bars: true }; console.log(`[musicvideo] scene ${i + 1}: the still has black bars round it, and so did a second try`); }
    }
    if (img) { const g6 = await wholeGroup(img, s.visual, multiCast ? otherRefs.length + 1 : 1, asp, abs, `scene ${i + 1}`); img = g6.img; if (g6.wrong > 0) faults = Math.max(faults || 0, g6.wrong); }
    // Last resort = a scene-only render at the CHOSEN aspect (distinct per scene, correct shape) — NEVER
    // the portrait fallback that produced the duplicate 9:16 stills.
    if (!img) { try { img = await renderCreativeSeed(`A ${g.label} music-video shot: ${shot.frame}, ${s.visual}. ${g.look}. ${REALISM} ${filmStill(s.visual)}`, asp); } catch { /* keep null */ } }
    // (a shot with co-stars has already had its prop checked, in castStill — and the forced compose
    //  below is the artist and the prop ONLY, which would throw the co-stars out of their own scene)
    if (propKey && artistRef && propRefs[propKey] && !multiCast) {
      const cur = img ? abs(img) : null;
      if (!cur || !(await sceneShowsProp(cur, noun))) {
        // (what must be in the picture is said first — it used to come after the setting, past where the
        //  picture call stops reading)
        const forced = await renderStyledSeedMulti(`The artist (the person in the 1st reference image) with exactly ONE ${noun} beside them (the ${noun} in the 2nd reference image) — a single ${noun}, no duplicates.${animalGuard(propKey, noun)} ${ONE_PERSON} Composed as ${shot.frame}, in this setting: ${s.visual}`, [artistRef, propRefs[propKey]], asp, undefined, CAST_PROMPT_MAX);
        if (forced) img = forced;
      }
    }
    return { img: img ? abs(img) : srcRef, faults, reading };
  });

  return { artistRef, sceneImgs: made.map((m) => m.img), sceneFaults: made.map((m) => m.faults), sceneChecks: made.map((m) => m.reading ?? null), castRefs };
}

/** FREE pre-seed PREVIEW: generate the storyboard stills (one per scene, props placed) WITHOUT
 *  rendering the ~40-minute video, so the owner can check accuracy + confirm the prop is in each
 *  scene BEFORE committing (the "limit the surprise" ask). The approved stills ride back into
 *  generateMusicVideo as `approvedSceneImgs` so it renders EXACTLY what was previewed. */
export async function previewMusicVideoScenes(opts: {
  shopId: string; topic?: string; genre?: string; sceneCount?: number; props?: string[]; customProps?: Array<{ key: string; label: string; img: string }>; treatment?: FilmTreatment; heroUrl?: string; castExtra?: Array<{ img: string; name: string }>; castForScene?: Record<number, string[]>; outfits?: Record<string, string>; outfitImgs?: Record<string, string>; aspect?: string; artistName?: string; castNames?: string[]; artistGender?: "m" | "f"; castGenders?: Array<{ name: string; gender: "m" | "f" }>;
  /** How long each scene is — 5 or 10 seconds (the pace decides; unset = 10, as every video was before). */
  sceneSeconds?: number;
  /** A FEATURED VERSE: the names of the co-stars who sing a verse of their own (mv-feature.ts). */
  featureNames?: string[];
  /** A SONG THE MAKER BROUGHT (its /renders address): listened to, so the scenes are written for the voices on it. */
  songUrl?: string;
  /** THE SONG'S SET-UP (mv-songcraft.ts): the subgenre picked under the beat, and the maker's words about the sound. */
  songStyle?: string;
  songNote?: string;
}): Promise<{ treatment: FilmTreatment; sceneImgs: (string | null)[]; sceneFaults: (number | null)[]; sceneChecks: StillReading[]; propForScene: Record<number, string>; artistRef: string | null; castRefs: string[] }> {
  const tmpl = filmTemplate("musicvideo");
  const genre = genreOrDefault(opts.genre);
  const g = GENRES[genre];
  const D = sceneSecondsOf(opts.sceneSeconds);
  const N = Math.max(tmpl.minScenes, Math.min(tmpl.maxScenes, Math.floor(MV_MAX_SECONDS / D), opts.sceneCount ?? tmpl.defaultScenes));
  const base = (process.env.SHOPIFY_APP_URL || "").replace(/\/$/, "");
  const propList = (opts.props || []).filter((k) => PROPS[k] || (opts.customProps || []).some((c) => c.key === k));

  let treatment: FilmTreatment = opts.treatment && opts.treatment.scenes?.length
    ? opts.treatment
    : await previewFilmTreatment({ shopId: opts.shopId, template: "musicvideo", topic: opts.topic, sceneCount: N, sceneSeconds: D, genre, artistName: opts.artistName, castNames: opts.castNames, artistGender: opts.artistGender, castGenders: opts.castGenders, featureNames: opts.featureNames, songEffort: "low", songStyle: opts.songStyle, songNote: opts.songNote, ...(opts.songUrl ? { songHz: await sceneVoiceHz(path.join(RENDERS(), path.basename(opts.songUrl.split("?")[0])), N, D) } : {}) });
  treatment.scenes = treatment.scenes.slice(0, N);
  const scenes = treatment.scenes;

  const propForScene = placeProps(scenes, propList, D, (opts.castExtra || []).map((m) => (m?.name || "").trim()));
  const artistBible = (treatment.cast && treatment.cast[0]) || `a charismatic ${g.label} artist`;

  const { sceneImgs, sceneFaults, sceneChecks, artistRef, castRefs } = await buildMusicVideoSeeds({ genre, props: opts.props, customProps: opts.customProps, scenes, propForScene, artistBible, heroUrl: opts.heroUrl, castExtra: opts.castExtra, castForScene: opts.castForScene, outfits: opts.outfits, outfitImgs: opts.outfitImgs, looks: treatment.looks, artistName: opts.artistName, aspect: opts.aspect, sceneSeconds: D, resume: {}, base });
  // Archive every scene still the owner generates here, so their scene generations are saved (not just
  // ephemeral preview frames). Best-effort + parallel — never block or fail the preview on it.
  try {
    const title = (treatment.title || opts.topic || g.label).slice(0, 48);
    await Promise.all(sceneImgs.map((u, i) => (u
      ? db.asset.create({ data: {
          shopId: opts.shopId, type: "IMAGE_AD", status: "PENDING",
          title: `Scene ${i + 1} — ${title}`,
          bodyJson: JSON.stringify({ imageUrl: u, url: u, style: "MUSICVIDEO_SCENE", scene: i + 1 }),
          metaJson: JSON.stringify({ kind: "musicvideo-scene", section: "creator", genre, scene: i + 1 }),
        } }).catch(() => null)
      : Promise.resolve(null))));
  } catch { /* archive is best-effort */ }
  return { treatment, sceneImgs, sceneFaults, sceneChecks, propForScene, artistRef, castRefs };
}

/** Re-roll ONE storyboard scene — regenerate just that still, reusing the SAME artist hero so the
 *  person stays consistent, for when a scene comes back wrong (the prop missing, or an uninvited
 *  character — "the tiger scene was an old lady"). Fast (one scene) vs re-rolling the whole batch.
 *  Mirrors buildMusicVideoSeeds' per-scene path (edit the hero/anchor into the setting + vision-gate
 *  the prop) — keep the prompts in sync with that function. */
export async function rerollMusicVideoScene(opts: {
  artistRef: string; sceneVisual: string; sceneIndex: number; propKey?: string; genre?: string;
  /** The scene's co-star styled refs (per-scene cast edit) — composed alongside the artist. */
  castRefs?: string[]; aspect?: string;
  /** The merchant's OWN props (AI-made / uploaded) — so a per-scene custom prop re-rolls from its photo. */
  customProps?: Array<{ key: string; label: string; img: string }>;
  /** The scene's CURRENT Performance/Cut-scene setting + the video's scene count, so a re-roll frames the
   *  shot for what the scene IS now. (It used to re-roll from the default cadence only — flip scene 1 to
   *  Performance, re-roll, and you got another establishing wide.) */
  kind?: "perform" | "broll";
  sceneCount?: number;
  /** How long each scene of this video is (5 or 10) — with the count, it sets the scene's default kind. */
  sceneSeconds?: number;
  /** A FEATURED VERSE: the styled reference of the co-star who LEADS this scene — a performance in their
   *  own verse, sung in their voice (mv-feature.ts). Then `castRefs` is whoever is beside THEM (it may
   *  hold the artist). Unset = the artist leads, as in every scene before. */
  leadRef?: string;
  /** how whoever leads the scene carries themselves in this song (mv-looks.ts) */
  manner?: string;
}): Promise<CheckedStill> {
  const g = GENRES[genreOrDefault(opts.genre)];
  const base = (process.env.SHOPIFY_APP_URL || "").replace(/\/$/, "");
  const abs = (u: string | null | undefined): string | null => (u ? (u.startsWith("http") ? u : `${base}${u}`) : null);
  const asp = (opts.aspect === "16:9" || opts.aspect === "1:1") ? opts.aspect : "9:16";
  const propNoun = (k: string): string => (PROPS[k]?.label || k).replace(/^[^\p{L}]+/u, "").trim().toLowerCase() || k;
  const artistRef = abs(opts.artistRef);
  if (!artistRef) return { img: null, faults: null };
  const shot = shotFor({ kind: opts.kind }, opts.sceneIndex, opts.sceneCount && opts.sceneCount > 0 ? opts.sceneCount : SHOTLIST.length, sceneSecondsOf(opts.sceneSeconds));
  const micOk = micFits(opts.sceneVisual);
  // who leads: a co-star in their own performance, else the artist
  const featRef = shot.role === "perform" ? abs(opts.leadRef) : null;
  const leadRef = featRef || artistRef;
  // Accept a CATALOG prop OR one of the merchant's OWN custom props (which seed from their photo).
  // (a prop is the artist's: a co-star's own shot has none)
  const custom = (opts.customProps || []).find((c) => c.key === opts.propKey && c.img);
  const propKey = !featRef && opts.propKey && (PROPS[opts.propKey] || custom) ? opts.propKey : undefined;
  const noun = !propKey ? "" : (custom ? ((custom.label || "").replace(/^[^\p{L}]+/u, "").trim().toLowerCase() || "prop") : propNoun(propKey));
  const propPhrase = !propKey ? "" : (custom ? `the ${custom.label}` : (PROPS[propKey].phrase || `a ${noun}`));
  const animalG = (custom || !propKey) ? "" : ` The ONLY animal in the image is this one ${noun}: do NOT include a dog or any other animal.`;
  const costarRefs = Array.from(new Set((opts.castRefs || []).map((r) => abs(r)).filter((r): r is string => !!r && r !== leadRef))).slice(0, MAX_COSTARS);
  const multiCast = costarRefs.length > 0; // the scene's cast in ANY scene type, not just a performance

  // For a prop scene, rebuild its locked single-subject ref so the one prop lands (a custom prop IS its
  // own photo; a catalog prop renders one locked single-subject shot) — and, for a shot of the artist
  // alone, the artist-with-prop anchor the scene is edited from.
  let srcRef: string | null = leadRef;
  let propRef: string | null = null;
  if (propKey) {
    propRef = custom ? abs(custom.img) : abs(await renderCreativeSeed(`A single real ${noun} — exactly ONE ${noun}, full body, photorealistic, plain neutral background. The only subject is this one ${noun}. ${REALISM}`, "9:16"));
    if (!multiCast) {
      const a = await editSubjectIntoScene(artistRef, `Keep this EXACT person identical. Place them together with exactly ONE ${propPhrase} — a SINGLE ${noun}, only one.${animalG} Full body, neutral studio backdrop. ${REALISM}`);
      srcRef = a ? (abs(a) || artistRef) : artistRef;
    }
  }
  const animalNote = custom || !propKey ? "" : ` The ONLY animal in frame is this one ${noun}; do NOT add a dog or any other animal.`;
  const propClause = propKey ? ` Keep the SAME single ${noun} from the reference in the shot — exactly one ${noun}, no duplicates.${animalNote}` : "";
  const performNote = shot.role === "perform" ? ` The artist ${g.perform}, ${faceLine(opts.manner || "")}.` : opts.manner ? ` The artist's manner: ${opts.manner}.` : "";
  // The same three ways a scene still is made in buildMusicVideoSeeds — and the same prompts (mv-cast.ts),
  // framed the same way (framingOf: a ride in a car is filmed from inside it).
  const fr = framingOf(shot, opts.sceneVisual, 0);
  const senseNote = fr.sense ? ` ${fr.sense}` : "";
  let img: string | null;
  let faults: number | null = null;
  let reading: StillReading | undefined;
  const solo = async (fill = false): Promise<string | null> => {
    const fillNote = fill ? ` ${FILL_FRAME}.` : "";
    if (asp !== "9:16") return renderStyledSeedMulti(soloStillPrompt({ genre: g.label, role: shot.role, frame: fr.frame, visual: opts.sceneVisual, micOk, extra: `${propClause}${senseNote}${fillNote}` }), [srcRef || leadRef], asp, undefined, CAST_PROMPT_MAX);
    return srcRef ? editSubjectIntoScene(srcRef, soloEditPrompt({ role: shot.role, frame: fr.frame, visual: opts.sceneVisual, micOk, extra: `${propClause}${performNote}${senseNote}${fillNote}` }), SOLO_EDIT_MAX, asp) : null;
  };
  if (multiCast) {
    const r = await castStill({ genre: g.label, shot, visual: opts.sceneVisual, leadRef, otherRefs: costarRefs, asp, abs, tag: `scene ${opts.sceneIndex + 1} (again)`,
      prop: propKey ? { noun, phrase: propPhrase, ref: propRef, animal: !custom } : undefined });
    img = r.img; faults = r.faults; reading = r.reading;
  } else {
    img = await solo();
    // black bars round the picture: once more, told to fill the frame (as in the storyboard)
    if (img && (await stillHasBars(img))) {
      const again = await solo(true).catch(() => null);
      if (again && !(await stillHasBars(again))) img = again;
      else { faults = 2; reading = { bars: true }; }
    }
  }
  if (img) { const g6 = await wholeGroup(img, opts.sceneVisual, multiCast ? costarRefs.length + 1 : 1, asp, abs, `scene ${opts.sceneIndex + 1} (again)`); img = g6.img; if (g6.wrong > 0) faults = Math.max(faults || 0, g6.wrong); }
  if (propKey && propRef && !multiCast) {
    const cur = img ? abs(img) : null;
    if (!cur || !(await sceneShowsProp(cur, noun))) {
      const forced = await renderStyledSeedMulti(`The artist (the person in the 1st reference image) with exactly ONE ${noun} beside them (the ${noun} in the 2nd reference image) — a single ${noun}, no duplicates.${animalNote} ${ONE_PERSON} Composed as ${shot.frame}, in this setting: ${opts.sceneVisual}`, [artistRef, propRef], asp, undefined, CAST_PROMPT_MAX);
      if (forced) img = forced;
    }
  }
  return { img: img ? abs(img) : null, faults, reading };
}

/** A song (or a take of one) as mono samples at `sr` Hz — the first `seconds` of it. Null if it cannot
 *  be read. */
async function monoSamples(file: string, sr: number, seconds: number): Promise<Float32Array | null> {
  const raw = path.join(RENDERS(), `lag-${Date.now()}-${rid()}.f32`);
  try {
    const r = await runFfmpeg(["-y", "-t", String(seconds), "-i", file, "-ac", "1", "-ar", String(sr), "-f", "f32le", raw]);
    if (r.status !== 0 || !fs.existsSync(raw)) return null;
    const buf = fs.readFileSync(raw);
    const pcm = new Float32Array(buf.byteLength >> 2);
    for (let i = 0; i < pcm.length; i++) pcm[i] = buf.readFloatLE(i * 4);
    return pcm;
  } catch { return null; } finally { try { fs.unlinkSync(raw); } catch { /* nothing to clean */ } }
}

/** Line a re-voiced take up with the song it was made from. The re-voice hands back the same song, but
 *  re-encoded, and an encoder may add a few hundredths of a second at the front — enough to hear as a
 *  flutter in the music while two takes are faded across each other. Measured (mv-feature.ts bestLag) and
 *  taken out; anything that goes wrong leaves the take as it was. */
async function alignTake(songPath: string, takePath: string): Promise<string> {
  try {
    const SR = 2000;
    const [a, b] = await Promise.all([monoSamples(songPath, SR, 20), monoSamples(takePath, SR, 20)]);
    if (!a || !b) return takePath;
    const lag = bestLag(a, b, SR, 0.25);
    if (Math.abs(lag) < 0.004) return takePath;
    const out = path.join(RENDERS(), `vcovera-${Date.now()}-${rid()}.mp3`);
    // the take runs LATE → drop its first `lag` seconds; EARLY → put that much silence in front
    const r = lag > 0
      ? await runFfmpeg(["-y", "-ss", lag.toFixed(3), "-i", takePath, "-c:a", "libmp3lame", "-b:a", "320k", out])
      : await runFfmpeg(["-y", "-i", takePath, "-af", `adelay=${Math.round(-lag * 1000)}:all=1`, "-c:a", "libmp3lame", "-b:a", "320k", out]);
    if (r.status === 0 && fs.existsSync(out) && fs.statSync(out).size > 2_000) {
      console.log(`[musicvideo] featured take lined up with the song (it ran ${Math.round(Math.abs(lag) * 1000)} ms ${lag > 0 ? "late" : "early"})`);
      return out;
    }
  } catch { /* keep the take as it came */ }
  return takePath;
}

/** WHERE THE LEAD VOCAL SITS (median Hz) in these stretches of a song — read off the finished mix, with
 *  no separation: the mix is cut to the band a sung voice lives in and pitch-tracked. Measured against
 *  the separated vocal of a real song it agreed to 1 Hz (261 vs 262), window by window. Null when there
 *  is too little singing to tell. Works through the song in slices, yielding between them (the worker
 *  shares its event loop with every request). */
async function songVocalPitch(songPath: string, windows: Array<{ start: number; end: number }>): Promise<number | null> {
  const raw = path.join(RENDERS(), `vp-${Date.now()}-${rid()}.raw`);
  try {
    const r = await runFfmpeg(["-y", "-i", songPath, "-vn", "-af", "highpass=f=180,lowpass=f=1200", "-ac", "1", "-ar", "16000", "-f", "s16le", raw]);
    if (r.status !== 0 || !fs.existsSync(raw)) return null;
    const b = fs.readFileSync(raw);
    const n = b.length >> 1;
    const f0s: number[] = [];
    const SLICE = 16000 * 2;
    for (const w of windows) {
      const to = Math.min(n, Math.round(w.end * 16000));
      for (let at = Math.max(0, Math.round(w.start * 16000)); at < to; at += SLICE) {
        const len = Math.min(SLICE, to - at);
        if (len < 4000) break;
        const x = new Float32Array(len);
        for (let i = 0; i < len; i++) x[i] = b.readInt16LE((at + i) * 2) / 32768;
        for (const f of trackF0(x, 16000)) f0s.push(f);
        await new Promise<void>((res) => setImmediate(res));
      }
    }
    return medianHz(f0s);
  } catch { return null; } finally { try { fs.rmSync(raw, { force: true }); } catch { /* temp file */ } }
}

/** A BROUGHT SONG, SCENE BY SCENE: where its lead vocal sits in each scene's stretch of it (median Hz; null where too
 *  little is sung to tell — voicedOnly) — what mv-feature.ts → heardPlan reads to place a feature the maker picked. The
 *  song is decoded once (the band a sung voice lives in, as songVocalPitch) and only as far as the video runs. Never
 *  throws: no answer is "could not tell", and the artist sings it all. */
export async function sceneVoiceHz(songPath: string, n: number, D: number): Promise<Array<number | null>> {
  const none = Array.from({ length: Math.max(0, n) }, () => null as number | null);
  const raw = path.join(RENDERS(), `vh-${Date.now()}-${rid()}.raw`);
  try {
    if (!(n > 0) || !(D > 0) || !fs.existsSync(songPath)) return none;
    const r = await runFfmpeg(["-y", "-t", String(n * D), "-i", songPath, "-vn", "-af", "highpass=f=180,lowpass=f=1200", "-ac", "1", "-ar", "16000", "-f", "s16le", raw]);
    if (r.status !== 0 || !fs.existsSync(raw)) return none;
    const b = fs.readFileSync(raw);
    const total = b.length >> 1;
    const SLICE = 16000 * 2;
    const out: Array<number | null> = [];
    const counts: number[] = [];
    for (let k = 0; k < n; k++) {
      const f0s: number[] = [];
      const to = Math.min(total, Math.round((k + 1) * D * 16000));
      for (let at = Math.round(k * D * 16000); at < to; at += SLICE) {
        const len = Math.min(SLICE, to - at);
        if (len < 4000) break;
        const x = new Float32Array(len);
        for (let i = 0; i < len; i++) x[i] = b.readInt16LE((at + i) * 2) / 32768;
        for (const f of trackF0(x, 16000)) f0s.push(f);
        await new Promise<void>((res) => setImmediate(res));
      }
      out.push(medianHz(f0s));
      counts.push(f0s.length);
    }
    return voicedOnly(out, counts);
  } catch { return none; } finally { try { fs.rmSync(raw, { force: true }); } catch { /* temp file */ } }
}

/** THE FEATURED VERSE, as sound (mv-feature.ts has the rules): find the breaths in the song, decide
 *  when each co-star's voice is heard, make each one's take of the whole song (their voice model, then
 *  the re-voice — moved an octave only when that brings it into their own range), and cross-fade the
 *  takes into one track of exactly the song's length. Null when no co-star has a stretch to sing; throws
 *  when the takes could not be made (the caller keeps the song as it was). */
async function mixFeaturedVoices(o: {
  songPath: string; base: string; singers: number[]; roles: Array<"perform" | "broll">; D: number;
  /** when each scene's own clip is really on screen in the finished edit (mv-pace.ts shotTimes) */
  shots?: Array<{ start: number; end: number } | null>;
  /** `gender` decides which octave their verse is sung in (with where the song sits); `speechPitch` =
   *  the speaking signature their voice is cast at, which their voice model is learned at */
  featured: Array<{ who: number; name: string; voiceId: string; gender?: "m" | "f"; speechPitch?: number }>;
}): Promise<{ path: string; names: string[]; windows: VoiceWindow[]; whole: boolean } | null> {
  const total = o.singers.length * o.D;
  const songUrl = await hostRender(o.base, o.songPath);
  // 1) the words as they are sung, for the breaths between them: the voice changes on the cut into and
  //    out of the co-star's own shot, nudged to a breath when one is close by (mv-feature.ts
  //    voiceWindows). Not hearing them is no failure: the voice then changes exactly on the cut.
  //    (Where the co-star's WRITTEN lines fell used to steer this too. It no longer does: a song that
  //    ran behind its scenes pulled her voice out over eleven seconds of the artist's face.)
  let gaps: Gap[] = [], joins: Gap[] = [];
  try {
    const heard = wordsFromWhisperx(await repPoll(await createWhisperx(songUrl, null), 4 * 60_000, "feature-words"));
    gaps = vocalGaps(heard);
    joins = wordJoins(heard);
  } catch (e) { console.error(`[musicvideo] could not hear the words for the featured verse — the voice changes on the cut: ${e instanceof Error ? e.message.slice(0, 120) : e}`); }
  const windows = voiceWindows({ singers: o.singers, roles: o.roles, D: o.D, gaps, joins, shots: o.shots });
  console.log(`[musicvideo] featured voice: ${windows.map((w) => `co-star ${w.who + 1} ${w.start.toFixed(2)}–${w.end.toFixed(2)} s`).join(", ") || "nobody is seen singing a verse"}`);
  const singing = o.featured.filter((f) => windows.some((w) => w.who === f.who));
  if (!singing.length) return null;
  // 2) each co-star's take of the whole song, side by side (a voice is learned once, then kept)
  const takes = (await Promise.all(singing.map(async (f) => {
    try {
      // which octave: where the song's vocal sits in THEIR stretches (the whole song if that cannot be
      // read), against where their own voice sits
      const mine = windows.filter((w) => w.who === f.who);
      const leadHz = (await songVocalPitch(o.songPath, mine)) ?? (await songVocalPitch(o.songPath, [{ start: 0, end: total }]));
      const shift = octaveShiftFor(leadHz, f.gender);
      console.log(`[musicvideo] ${f.name}'s verse: the song's vocal sits at ${leadHz ? `${Math.round(leadHz)} Hz` : "an unknown pitch"} → ${shift ? `sung an octave ${shift > 0 ? "up" : "down"}` : "sung where it is"}`);
      const model = await ensureVoiceModel(f.voiceId, o.base, { pitch: f.speechPitch });
      // THE WHOLE VOCAL in their voice (singing-voice revoiceSongVocals). The cover model converts only
      // what it takes for the lead and leaves "backing" vocals in the song's own voice: on a real take
      // that was a second inside the co-star's own shot — she mouthed the artist's line in HIS voice.
      // The cover stays as the way back when separating or converting fails.
      let covered = "";
      let whole = true;
      try {
        covered = await revoiceSongVocals(songUrl, model.url, { semitones: shift, seconds: total });
      } catch (e) {
        whole = false;
        console.error(`[musicvideo] ${f.name}'s whole-vocal take could not be made — the cover is used instead (its backing vocals stay in the song's voice): ${e instanceof Error ? e.message.slice(0, 160) : e}`);
        // (asked for with the vocal a little lower: the cover pushes it forward — FEATURE_VOCAL_TRIM_DB)
        covered = await coverSongInVoice(songUrl, model.url, { pitchChange: pitchChangeOf(shift), vocalsDb: FEATURE_VOCAL_TRIM_DB });
      }
      const level = await matchLoudness(covered, o.songPath);
      return { ...f, file: await alignTake(o.songPath, level), trained: model.trained, whole };
    } catch (e) {
      console.error(`[musicvideo] ${f.name}'s take of the song could not be made: ${e instanceof Error ? e.message.slice(0, 160) : e}`);
      return null;
    }
  }))).filter((t): t is NonNullable<typeof t> => !!t);
  if (!takes.length) throw new Error("[musicvideo] no featured take could be made");
  // 3) one track: the co-stars' takes during their stretches, the lead's everywhere else
  const out = path.join(RENDERS(), `mvfeat-${Date.now()}-${rid()}.mp3`);
  const args: string[] = ["-y", "-i", o.songPath];
  takes.forEach((t) => args.push("-i", t.file));
  const filter = featureMixFilter(takes.map((t) => windows.filter((w) => w.who === t.who)), total);
  const r = await runFfmpeg([...args, "-filter_complex", filter, "-map", "[a]", "-t", total.toFixed(2), "-c:a", "libmp3lame", "-b:a", "320k", out]);
  if (r.status !== 0 || !fs.existsSync(out) || Math.abs(ffprobeDuration(out) - total) > 0.6) throw new Error(`[musicvideo] the featured mix failed: ${(r.stderr || "").slice(-200)}`);
  return { path: out, names: takes.map((t) => t.name), windows: windows.filter((w) => takes.some((t) => t.who === w.who)), whole: takes.every((t) => t.whole) };
}

export async function generateMusicVideo(opts: {
  shopId: string;
  topic?: string;
  genre?: string;
  sceneCount?: number;
  section?: string;
  jobId?: string;
  treatment?: FilmTreatment;
  /** BYO-song: a merchant-uploaded audio track to use INSTEAD of generating one with minimax. */
  songUrl?: string;
  /** PROPS (keys from film-engine PROPS) to weave into the scenes — tiger, luxury car, chains… */
  props?: string[];
  /** The merchant's OWN props (AI-made or uploaded photos) — each carries its image to seed from. */
  customProps?: Array<{ key: string; label: string; img: string }>;
  /** The merchant PICKED one of their avatars to BE the artist — lock THAT face for the whole video. */
  heroUrl?: string;
  /** Extra named cast beyond the lead — composed into perform scenes alongside the artist. */
  castExtra?: Array<{ img: string; name: string }>;
  /** Per-scene cast (owner edit): scene index → the cast IMAGES to feature in that scene. */
  castForScene?: Record<number, string[]>;
  /** Wardrobe (owner edit): cast member IMG → an outfit description, applied when they're styled. */
  outfits?: Record<string, string>;
  /** …and the approved PICTURE of each picked outfit (cast member IMG → picture): they are styled from it. */
  outfitImgs?: Record<string, string>;
  /** The picked avatar's name + co-star names — the writer uses THESE, not invented "AI slop" names. */
  artistName?: string;
  castNames?: string[];
  /** The lead's gender (drives the SUNG voice) + known co-star genders (drive casting). */
  artistGender?: "m" | "f";
  castGenders?: Array<{ name: string; gender: "m" | "f" }>;
  /** Avatar-voice singing (opt-in beta): re-timbre the song to the picked avatar's OWN voice via seed-vc.
   *  `artistVoiceId` is that avatar's MiniMax voice id (custom avatars only). Guarded — falls back to the
   *  normal sung voice on any failure. */
  singVoice?: boolean;
  artistVoiceId?: string;
  /** false = the star's vocal is left in the octave the song came in (the bench's A/B switch). */
  starOctave?: boolean;
  /** A FEATURED VERSE: the voice of each co-star who sings one (by name — the scenes they sing are
   *  marked in the treatment, `scene.singer`). Their gender decides whether the vocal moves an octave.
   *  A featured co-star with no voice here is not heard: the artist sings their scenes. */
  featureVoices?: Array<{ name: string; voiceId: string; /** the speaking pitch the voice is cast at */ pitch?: number; gender?: "m" | "f" }>;
  /** Output shape — "9:16" (default), "16:9" or "1:1". */
  aspect?: string;
  /** THE ENGINE its scenes are filmed on (mv-engine.ts). Unset = Kling 2.5 Turbo, what every video before 2027-01-01 was made on. */
  engine?: string;
  /** How fast the video is CUT — "slow" | "medium" | "fast". Unset = the genre's own pace (rap is cut
   *  fast, country slow). It changes the edit, not what is generated: see mv-pace.ts. */
  pace?: string;
  /** How long each scene is — 5 or 10 seconds. The length is picked in seconds and the pace decides this
   *  (a slow video is ten-second scenes, a medium or fast one five — mv-pace.ts). Unset = 10, which is
   *  what every video queued before 2026-11-21 was made of. */
  sceneSeconds?: number;
  /** Owner PREVIEWED + approved these exact per-scene stills — render them, don't re-seed (no surprise).
   *  Index-aligned with scenes; a null entry means that scene fell back and should seed fresh. */
  approvedSceneImgs?: (string | null)[];
  /** LYRICS ON SCREEN — "bold" (big words in time) | "subtitles" (each line along the bottom) | "off". */
  captions?: "off" | "bold" | "subtitles";
  /** JUST THE SONG (an operator's bench — api.lab-mv-song.tsx): stop once the song is finished — written, sung, fit to
   *  length, in the artist's own voice and with the featured verses where those were asked for — before any picture or
   *  clip is made. Resolves to JSON { songPath, voiceMatched, featuredNames, featuredWhole, seconds } instead of an asset id. */
  songOnly?: boolean;
  /** THE BEAT THEY MADE (a beat file of ours): the song is sung over that very recording — beat-combine.server.ts */
  beatFile?: string;
  resume?: { ckTreatment?: string; ckSong?: string; ckArtist?: string; [k: string]: string | undefined };
}): Promise<string> {
  const tmpl = filmTemplate("musicvideo");
  const genre = genreOrDefault(opts.genre);
  const g = GENRES[genre];
  // Props the merchant picked. The "several tigers" fix = treat each prop like the movie pipeline
  // treats its cast: establish it ONCE as a single locked reference entity, then SEED the scenes
  // that feature it from THAT reference — instead of re-describing "a tiger" in text every scene,
  // which spawned a different (and sometimes multiplied) tiger each time. `propNoun` gives a short
  // singular noun ("tiger", "luxury car") so we can say "the SAME single X, exactly one" everywhere.
  const customOf = (k: string) => (opts.customProps || []).find((c) => c.key === k);
  const propList = (opts.props || []).filter((k) => PROPS[k] || customOf(k));
  const propNoun = (k: string): string => { const c = customOf(k); return (c ? c.label : (PROPS[k]?.label || k)).replace(/^[^\p{L}]+/u, "").trim().toLowerCase() || k; };
  // Output dimensions follow the CHOSEN shape — this is what the final mux crops/scales every clip to.
  // It was hardcoded 720×1280, so a 16:9 pick still rendered a 9:16 video (the wide scene got cropped).
  const vidAspect = (opts.aspect === "16:9" || opts.aspect === "1:1") ? opts.aspect : "9:16";
  const mvEng = mvEngineOf(opts.engine);
  const picked = mvEng ? MV_ENGINES[mvEng] : null;
  const [W, H] = vidAspect === "1:1" ? [1080, 1080] : picked?.resolution === "1080p" ? (vidAspect === "16:9" ? [1920, 1080] : [1080, 1920]) : vidAspect === "16:9" ? [1280, 720] : [720, 1280];
  // Every scene is ONE clip from the video model, which makes clips of 5 or 10 seconds. The video is
  // N × D seconds exactly (two minutes at most), and the song is fit to that.
  const D = sceneSecondsOf(opts.sceneSeconds);
  const N = Math.max(tmpl.minScenes, Math.min(tmpl.maxScenes, Math.floor(MV_MAX_SECONDS / D), opts.sceneCount ?? tmpl.defaultScenes));
  const jobId = opts.jobId;
  const resume = opts.resume || {};
  const ckpt = async (patch: Record<string, unknown>) => { if (jobId) await checkpointJob(jobId, patch); };
  const base = (process.env.SHOPIFY_APP_URL || "").replace(/\/$/, "");
  const abs = (u: string | null | undefined): string | null => (u ? (u.startsWith("http") ? u : `${base}${u}`) : null);

  if (!falEnabled()) throw new Error("[musicvideo] FAL_KEY not set — i2v + lip-sync unavailable");

  // 1) SCRIPT — full ~2-min genre song (lyric chunk per scene) + N settings.
  let treatment: FilmTreatment;
  if (resume.ckTreatment) treatment = JSON.parse(resume.ckTreatment);
  else if (opts.treatment && opts.treatment.scenes?.length) treatment = opts.treatment;
  else treatment = await previewFilmTreatment({ shopId: opts.shopId, template: "musicvideo", topic: opts.topic, sceneCount: N, sceneSeconds: D, genre, artistName: opts.artistName, castNames: opts.castNames, artistGender: opts.artistGender, castGenders: opts.castGenders });
  treatment.scenes = treatment.scenes.slice(0, N);
  await ckpt({ ckTreatment: JSON.stringify(treatment) });
  const scenes = treatment.scenes;
  // THE CAST beside the artist (two at most), and WHO SINGS each scene: the artist (-1) unless the scene
  // is part of a co-star's featured verse (mv-feature.ts).
  const extras = (opts.castExtra || []).filter((m) => m && m.img).slice(0, MAX_COSTARS);
  const extraNames = extras.map((m) => (m.name || "").trim());
  let singers = scenes.map((s) => singerOf(s, extraNames));
  // Prop PLACEMENT (placeProps): props land only on shots where one fits, round-robin among the picks,
  // one a scene at most — a recurring motif, not a herd.
  let propForScene = placeProps(scenes, propList, D, extraNames);
  const artistBible = (treatment.cast && treatment.cast[0]) || `a charismatic ${g.label} artist`;
  const lyrics = scenes.map((s) => (s.caption || "").replace(/\s*\/\s*/g, "\n")).filter(Boolean).join("\n");
  if (!lyrics.trim()) throw new Error("[musicvideo] no lyrics");

  // 2) SONG — one coherent genre track; measure its REAL length (the 2-min target
  //    is only as long as minimax gives) and split into N contiguous segments.
  let songPath = resume.ckSong && fs.existsSync(resume.ckSong) ? resume.ckSong : "";
  let overBeat = false;
  // (THE LINES THAT ARE SUNG, when the second take was sung from a shorter sheet — mv-song.ts, the net's part four: the
  //  scenes themselves, so a featured scene that changes places later is still the same scene; null = every line)
  let sungOnly: Set<object> | null = resume.ckSongKept ? new Set(resume.ckSongKept.split(",").map((i) => scenes[Number(i)]).filter(Boolean)) : null;
  let songRefit = "";
  if (!songPath && opts.songUrl) {
    // BYO-song: the merchant uploaded their OWN track — use it instead of generating one. The
    // upload endpoint wrote it to this server's /renders, so it's usually already local.
    const local = path.join(RENDERS(), path.basename(opts.songUrl.split("?")[0]));
    if (fs.existsSync(local)) songPath = local;
    else { const dl = path.join(RENDERS(), `mvsong-dl-${rid()}.mp3`); await download(opts.songUrl, dl); songPath = dl; }
    await ckpt({ ckSong: songPath });
  }
  if (!songPath) {
    // Lead the style with the singer's gender so the VOICE matches the avatar (tester: a female
    // character was singing in a male voice). Empty when unknown → minimax picks as before.
    const voiceSex = opts.artistGender === "f" ? "female vocals, a woman singing lead. " : opts.artistGender === "m" ? "male vocals, a man singing lead. " : "";
    // WHICH ENGINE (mv-song.ts — the same answer the writer was given, so the song was written for it):
    // 1:00 and longer → the full-length song engine: one real track sized to the video, sent as a tagged
    // sheet, instead of a one-minute song repeated to fill the time.
    const fullLength = songEngineFor(N * D) === "full";
    const fullModel = fullSongEngine(genre), shortModel = shortSongEngine(genre);
    // the short engine usually starts singing at once, but not always (measured: a country and an R&B
    // song opened on 10–12 s of music) — asked not to, and trimmed below if it does anyway
    const noIntro = fullLength ? "" : " Vocals start right away — no instrumental intro.";
    // the short engine takes 590 characters and no more: a sheet over that loses whole LINES from the
    // end here, not half a word wherever the limit happens to fall
    const shortSheet = fitLyricLines(lyrics, 585);
    const sheet = fullLength ? fullSongSheet(scenes) : shortSheet;
    // what the engine is told: the whole brief where it has room for it, the old short engine's 300 characters where it may end up there
    const soundFor = (mood: string | null | undefined, roomy: boolean) => soundLine({ voiceSex, genreLabel: g.label, fixed: g.song, mood, noIntro: roomy ? "" : noIntro, singer: hardLine(genre, opts.artistGender, mood, !roomy) || singerLine(genre, opts.artistGender, !roomy), ...(roomy ? { max: SOUND_MAX_FULL } : {}) });
    const soundOf = (mood: string | null | undefined) => soundFor(mood, fullLength || !!shortModel);
    const oldStyle = soundFor(treatment.musicMood, fullLength);
    // THEIR OWN BEAT UNDER THE VOICE (the owner, 2027-01-02: "it should really be combine vocals and beat!" · of the first one, a rap
    // over his own beat: "sounds great"): the voice is made alone at the beat's tempo and key and laid on the recording itself. When
    // that cannot be done the song is sung the usual way, so a song is always made.
    const theirBeat = opts.beatFile ? (await import("./beat-combine.server")).beatToSingOver(opts.beatFile) : "";
    if (theirBeat) {
      try { songPath = await (await import("./beat-combine.server")).singOverBeat({ beatFile: theirBeat, lyrics: sheet, genre, genreLabel: g.label, sex: opts.artistGender, seconds: N * D }); overBeat = true; }
      catch (e) { console.error(`[mv] sung the usual way, not over their beat: ${e instanceof Error ? e.message.slice(0, 160) : e}`); }
    }
    if (!overBeat) songPath = await singToDisk(sheet, soundOf(treatment.musicMood), { fullLength, fullModel, seconds: N * D, shortModel, oldStyle, minSeconds: N * D + (fullLength ? 12 : 0) });
    // THE OPENING: the full-length engine always plays about fifteen seconds of music before the first
    // word, and the short one sometimes ten — and a singer on camera in those seconds has nothing to
    // sing. Cut the opening down to a few seconds of pick-up (mv-song.ts introCut).
    fit: {
    // (a song laid over their own beat is already the length that was picked, on the beat as they made it: none of the fitting
    //  below — a cut opening, a second take, a changed speed — may touch it)
    if (overBeat) { await ckpt({ ckSong: songPath }); break fit; }
    let opened = await trimSongIntro(songPath, base, sheet);
    // (part five: a long music-only break between two lines is taken in first — it is measured with the rest)
    await tightenBreaks(opened);
    // THE LENGTH, CHECKED (mv-song.ts): where the singing really ends is heard. A song that would run well
    // past the video, or be over long before it, is sung ONCE more at a corrected tempo, and the take
    // that ends nearer the video's end is kept; then the last second or two is nudged, never cut.
    const off = fitRatio(opened.sungEnd, N * D);
    // ENDED ON A FINISHED LINE (mv-song.ts finishedAt): a song the short engine ran long is the right song at the right pace —
    // it ends where a scene's words do, and is not sung again from half of them. (Every featured singer must have been heard.)
    const sheetCaps = scenes.map((s) => s.caption || "");
    const endAt = async (caps: string[]): Promise<boolean> => {
      const r = fitRatio(opened.sungEnd, N * D);
      if (r == null || r <= TEMPO_FIT_MAX || takeOver.get(opened.path)) return false;
      const fin = finishedAt({ words: takeLyric.get(opened.path) || [], captions: caps, target: N * D });
      if (!fin) return false;
      // (a scene is known by its words: a refitted sheet may leave scenes out, or sing the hook twice)
      const words = new Set(fin.scenes.map((k) => caps[k]));
      const inSong = scenes.filter((s) => (s.caption || "").trim() && (!sungOnly || sungOnly.has(s)));
      const left = inSong.filter((s) => words.has(s.caption || ""));
      if (inSong.some((s) => singerOf(s, extraNames) >= 0 && !left.some((x) => singerOf(x, extraNames) === singerOf(s, extraNames)))) return false;
      if (!(await endOnLastLine(opened, N * D, fin))) return false;
      songRefit = `${songRefit ? `${songRefit}, ` : ""}ended on line ${fin.lines}`;
      if (left.length < inSong.length) { sungOnly = new Set(left); await ckpt({ ckSongKept: left.map((s) => scenes.indexOf(s)).join(",") }); }
      return true;
    };
    const ended = !fullLength && (await endAt(sheetCaps));
    const by = ended ? null : resingAt(off);
    let caps = sheetCaps; // (the words of the take that is kept)
    // PART FOUR — a bad miss is first REFITTED to the pace just measured (this singer's seconds a line): fewer lines
    // when there is no time for them all, the hook again when the song would be over long before the video.
    const sungLines = scenes.reduce((n, s) => n + (s.caption || "").split(/\s*\/\s*/).filter((l) => l.trim()).length, 0);
    const pace = by != null ? linesThatFit({ sungEnd: opened.sungEnd, lines: sungLines, targetSecs: N * D }) : null;
    const refit = pace ? refitSheet({ captions: scenes.map((s) => s.caption || ""), singers: scenes.map((s) => singerOf(s, extraNames)), fit: pace.fit }) : null;
    if (refit && pace) {
      try {
        const sheet2 = fullLength ? fullSongSheet(refit.captions.map((caption) => ({ caption }))) : fitLyricLines(refit.captions.map((c) => c.replace(/\s*\/\s*/g, "\n")).join("\n"), 585);
        const again = await trimSongIntro(await singToDisk(sheet2, soundOf(treatment.musicMood), { fullLength, fullModel, seconds: N * D, shortModel, oldStyle }), base, sheet2);
        await tightenBreaks(again);
        const off2 = fitRatio(again.sungEnd, N * D);
        const keep = takeScore(off2) < takeScore(off);
        const how = refit.kept ? `from ${refit.kept.length} of its ${scenes.filter((s) => (s.caption || "").trim()).length} scenes' lines` : `with the hook round again (${refit.added} more lines)`;
        console.log(`[musicvideo] the song's last word came at ${opened.sungEnd!.toFixed(1)}s of a ${N * D}s video — about ${pace.per.toFixed(1)}s a line, time for ${pace.fit} of ${sungLines} — sung again ${how}: last word at ${again.sungEnd == null ? "?" : again.sungEnd.toFixed(1)}s — the ${keep ? "second" : "first"} take is kept`);
        if (keep) {
          opened = again;
          songRefit = refit.kept ? `kept ${refit.kept.length} scenes' lines` : `hook again, ${refit.added} more lines`;
          caps = refit.captions;
          if (refit.kept) { sungOnly = new Set(refit.kept.map((i) => scenes[i])); await ckpt({ ckSongKept: refit.kept.join(",") }); }
        }
        // PART SIX — the second take is still a bad miss (the singer's pace changed between the two): the sheet is
        // refitted once more to the pace BETWEEN the two measured, and the best of the three takes is kept.
        const lines2 = sheetLineCount(refit.captions);
        const per2 = paceOf(again.sungEnd, lines2);
        const offNow = keep ? off2 : off;
        if (per2 != null && resingAt(offNow) != null) {
          const refit3 = refitSheet({ captions: sheetCaps, singers: scenes.map((s) => singerOf(s, extraNames)), fit: linesAtMidPace(pace.per, per2, N * D) });
          const lines3 = refit3 ? sheetLineCount(refit3.captions) : sungLines;
          if (lines3 !== lines2) {
            const sheet3 = !refit3 ? sheet : fullLength ? fullSongSheet(refit3.captions.map((caption) => ({ caption }))) : fitLyricLines(refit3.captions.map((c) => c.replace(/\s*\/\s*/g, "\n")).join("\n"), 585);
            const third = await trimSongIntro(await singToDisk(sheet3, soundOf(treatment.musicMood), { fullLength, fullModel, seconds: N * D, shortModel, oldStyle }), base, sheet3);
            await tightenBreaks(third);
            const off3 = fitRatio(third.sungEnd, N * D);
            const keep3 = takeScore(off3) < takeScore(offNow);
            console.log(`[musicvideo] the second take sang about ${per2.toFixed(1)}s a line (the first ${pace.per.toFixed(1)}s) — sung a third time from ${lines3} of ${sungLines} lines: last word at ${third.sungEnd == null ? "?" : third.sungEnd.toFixed(1)}s — ${keep3 ? "the third take is kept" : "the earlier take is kept"}`);
            if (keep3) {
              opened = third;
              caps = refit3 ? refit3.captions : sheetCaps;
              songRefit = !refit3 ? "third take, every line" : refit3.kept ? `third take, kept ${refit3.kept.length} scenes' lines` : `third take, hook again, ${refit3.added} more lines`;
              sungOnly = refit3?.kept ? new Set(refit3.kept.map((i) => scenes[i])) : null;
              await ckpt({ ckSongKept: refit3?.kept ? refit3.kept.join(",") : "" });
            }
          }
        }
      } catch (e) { console.error(`[musicvideo] the song could not be sung again from a refitted sheet — the take in hand is used: ${e instanceof Error ? e.message.slice(0, 120) : e}`); }
    } else if (by != null) {
      try {
        const again = await trimSongIntro(await singToDisk(sheet, soundOf(tempoBy(treatment.musicMood, by)), { fullLength, fullModel, seconds: N * D, shortModel, oldStyle }), base, sheet);
        await tightenBreaks(again);
        const off2 = fitRatio(again.sungEnd, N * D);
        const keep = takeScore(off2) < takeScore(off);
        console.log(`[musicvideo] the song's last word came at ${opened.sungEnd!.toFixed(1)}s of a ${N * D}s video — sung again at ${Math.round(by * 100)}% of the tempo: last word at ${again.sungEnd == null ? "?" : again.sungEnd.toFixed(1)}s — the ${keep ? "second" : "first"} take is kept`);
        if (keep) opened = again;
      } catch (e) { console.error(`[musicvideo] the song could not be sung again to fit — the first take is used: ${e instanceof Error ? e.message.slice(0, 120) : e}`); }
    }
    // (part seven: a take that is over early sings its last block again — never a loop from the top)
    await endOnLastLine(opened, N * D);
    // …and whatever take was kept, a song still too long is never cut off inside a line
    if (!ended) await endAt(caps);
    await repeatToFill(opened, N * D);
    songPath = await speedSongToFit(opened.path, opened.sungEnd, N * D);
    await ckpt({ ckSong: songPath });
    }
  }
  // EXACT LENGTH — the finished video must be the length the merchant PICKED (and was billed for), not
  // whatever minimax happened to sing (the "set 20s, got 40s" bug). Every scene is one Kling clip of D
  // seconds (it only makes 5 or 10), so the target is N×D; fit the song to exactly that grid (trim-long /
  // loop-short), cached so a resume doesn't re-fit. BYO songs are fit too, so an uploaded track also
  // honours the picked length.
  const targetLen = N * D;
  if (resume.ckSongFit && fs.existsSync(resume.ckSongFit)) songPath = resume.ckSongFit;
  else { songPath = await fitSongToLength(songPath, targetLen); await ckpt({ ckSongFit: songPath }); }
  // AVATAR VOICE (opt-in beta) — make the avatar actually SING in their OWN voice: keep the song, re-voice
  // its lead vocal with an RVC model trained on the avatar's voice (trained once per voice, then reused —
  // see singing-voice.server.ts). Runs on the already length-fit song, so it converts only what's used.
  // Fully guarded — any hiccup keeps the normal sung track, so a render never fails over this. Cached so a
  // resume doesn't redo it.
  let voiceMatched = false;
  // (the song as the engine's own singer sang it — what the cast voices are laid over, and where their grit comes from)
  const sungPath = songPath;
  if (opts.singVoice && opts.artistVoiceId) {
    if (resume.ckSongVoice && fs.existsSync(resume.ckSongVoice)) { songPath = resume.ckSongVoice; voiceMatched = true; }
    else {
      try {
        const t0 = Date.now();
        const model = await ensureVoiceModel(opts.artistVoiceId, base);
        // …in THEIR octave (mv-feature.ts starOctaveShift): a man left singing at 300 Hz does not sound like himself
        const leadHz = opts.starOctave === false ? null : await songVocalPitch(songPath, [{ start: 0, end: targetLen }]);
        const starShift = starOctaveShift(leadHz, opts.artistGender);
        if (leadHz) console.log(`[musicvideo] the star's voice: the song's vocal sits at ${Math.round(leadHz)} Hz → ${starShift ? `sung an octave ${starShift > 0 ? "up" : "down"}` : "sung where it is"}`);
        const hosted = await hostRender(base, songPath);
        let covered = await coverSongInVoice(hosted, model.url, { pitchChange: pitchChangeOf(starShift) });
        // …and stretch by stretch (starOctaveStretches): a chorus the engine's singer took up an octave is sung in the star's
        if (opts.starOctave !== false) covered = await starStretches(covered, hosted, model.url, starShift, opts.artistGender, targetLen);
        songPath = await keepGrit(await matchLoudness(covered, songPath), sungPath, base, genre);
        voiceMatched = true;
        await ckpt({ ckSongVoice: songPath });
        console.log(`[musicvideo] avatar voice applied in ${Math.round((Date.now() - t0) / 1000)}s (${model.trained ? "trained a new voice model" : "reused the saved voice model"})`);
      } catch (e) {
        console.error(`[musicvideo] avatar-voice conversion failed, keeping the normal sung voice: ${e instanceof Error ? e.message.slice(0, 160) : e}`);
      }
    }
  }
  // WHERE EACH FEATURED LINE IS REALLY SUNG (mv-feature.ts featureMoves, 2026-12-31): the song is sung and fit
  // by now, and it does not keep to the scenes it was written on — the engine adds a break, or runs a
  // scene late. A featured singer's voice goes with her PICTURE, so her picture is moved to her LINE: her
  // performance changes places with the artist's scene that is on screen while her line is sung (the
  // approved still and the maker's cast picks for the two scenes go with them). Not for a song the maker
  // brought (heardPlan dealt that), and not again on a resume that already has the featured take.
  let approvedImgs = opts.approvedSceneImgs && opts.approvedSceneImgs.length === N ? opts.approvedSceneImgs.slice() : null;
  let castForScene = opts.castForScene ? { ...opts.castForScene } : undefined;
  let featuredMoves: Array<{ name: string; from: number; to: number; at: number }> = [];
  if (featuredIn(singers).length && !opts.songUrl && !(resume.ckSongFeat && fs.existsSync(resume.ckSongFeat))) {
    try {
      const heardNow = wordsFromWhisperx(await repPoll(await createWhisperx(await hostRender(base, songPath), null), 4 * 60_000, "feature-lines"));
      const rolesNow = scenes.map((s, i) => shotFor(s, i, scenes.length, D).role);
      const moves = featureMoves({ captions: scenes.map((s) => s.caption || ""), singers, roles: rolesNow, D, heard: heardNow });
      if (moves.length) {
        // (a scene keeps its kind where it goes: without one written on it, a scene's kind is its place's)
        scenes.forEach((s, i) => { s.kind = rolesNow[i]; });
        for (const m of moves) {
          [scenes[m.from], scenes[m.to]] = [scenes[m.to], scenes[m.from]];
          if (approvedImgs) [approvedImgs[m.from], approvedImgs[m.to]] = [approvedImgs[m.to], approvedImgs[m.from]];
          if (castForScene) { const a = castForScene[m.from], b = castForScene[m.to]; if (b) castForScene[m.from] = b; else delete castForScene[m.from]; if (a) castForScene[m.to] = a; else delete castForScene[m.to]; }
        }
        featuredMoves = moves.map((m) => ({ name: extraNames[m.who] || "", from: m.from + 1, to: m.to + 1, at: m.at }));
        singers = scenes.map((s) => singerOf(s, extraNames));
        propForScene = placeProps(scenes, propList, D, extraNames);
        await ckpt({ ckTreatment: JSON.stringify(treatment) });
        console.log(`[musicvideo] featured lines found in the song: ${featuredMoves.map((m) => `${m.name}'s scene ${m.from} → ${m.to} (the line is sung at ${m.at}s)`).join(", ")}`);
      } else console.log("[musicvideo] featured lines are sung in the scenes they were written on (or could not be found for sure) — nothing moved");
    } catch (e) { console.error(`[musicvideo] could not look for the featured lines in the song — the scenes stay as written: ${e instanceof Error ? e.message.slice(0, 120) : e}`); }
  }
  // A FEATURED VERSE (mv-feature.ts) — a co-star sings part of the song in THEIR voice, "like real
  // music". The song stays one track; a second take of it is re-voiced as the co-star, and the two are
  // cross-faded so the co-star's take is heard for their verse. Runs on the finished lead track (fit to
  // length, the artist's own voice already on it if that was asked for), so both takes are the same song
  // to the sample. Guarded like the artist's voice above: if it cannot be made the song keeps one singer
  // and the video still renders. Cached, so a resume does not train or convert again.
  const roles = scenes.map((s, i) => shotFor(s, i, scenes.length, D).role);
  const featuredWho = featuredIn(singers);
  let featuredNames: string[] = [];
  /** how the featured take was made: the whole vocal converted (true), or the cover fallback (false) */
  let featuredWhole: boolean | null = null;
  // THE PACE, and the song's beats — found once, here, on the finished lead track, and used twice: for the
  // edit made after the clips are rendered, and (first) to know WHEN each performance will really be on
  // screen. A paced edit moves its cuts onto the beat, so a shot dealt 15–20 s may run 15.0–19.75, and a
  // featured co-star's voice goes with the picture, not the grid. (A re-voiced take is the same music:
  // the same beats.)
  const pace: Pace = paceFor(genre, opts.pace);
  const beats: number[] = pace !== "slow" ? await songBeats(songPath) : [];
  // (A SONG THE MAKER BROUGHT IS NEVER RE-VOICED — 2026-12-31: its voices are its own. Who is seen singing each part was read
  //  off it when the scenes were written — mv-feature.ts → heardPlan — and the lip-sync follows the song as it is.)
  if (featuredWho.length && !opts.songUrl) {
    if (resume.ckSongFeat && fs.existsSync(resume.ckSongFeat)) { songPath = resume.ckSongFeat; featuredNames = (resume.ckFeatNames || "").split("|").filter(Boolean); }
    else {
      const voiceFor = (name: string) => (opts.featureVoices || []).find((v) => v && v.voiceId && singerOf({ singer: v.name }, [name]) === 0);
      const genderFor = (name: string): "m" | "f" | undefined => voiceFor(name)?.gender || (opts.castGenders || []).find((c) => c && singerOf({ singer: c.name }, [name]) === 0)?.gender;
      const cast = featuredWho.map((who) => ({ who, name: extraNames[who], voiceId: voiceFor(extraNames[who])?.voiceId || "", speechPitch: voiceFor(extraNames[who])?.pitch || 0, gender: genderFor(extraNames[who]) })).filter((f) => f.voiceId);
      if (!cast.length) console.error(`[musicvideo] a featured verse was written for ${featuredWho.map((w) => extraNames[w]).join(", ")} but no voice came with them — the artist sings it`);
      for (let attempt = 0; attempt < 2 && cast.length && !featuredNames.length; attempt++) {
        try {
          const t0 = Date.now();
          const mixed = await mixFeaturedVoices({ songPath, base, singers, roles, D, featured: cast, shots: shotTimes(editPlan(roles, D, pace, beats), roles.length) });
          if (!mixed) break; // nothing of theirs to hear (their scenes were removed)
          // (a featured take is re-voiced from the whole song, so its stretches lose the grit again: it goes back on them)
          songPath = await keepGrit(mixed.path, sungPath, base, genre, mixed.windows);
          featuredNames = mixed.names;
          featuredWhole = mixed.whole;
          await ckpt({ ckSongFeat: songPath, ckFeatNames: mixed.names.join("|") });
          console.log(`[musicvideo] featured verse: ${mixed.names.join(", ")} sing${mixed.names.length === 1 ? "s" : ""} ${mixed.windows.map((w) => `${w.start.toFixed(1)}–${w.end.toFixed(1)}s`).join(", ")} (made in ${Math.round((Date.now() - t0) / 1000)}s)`);
        } catch (e) {
          console.error(`[musicvideo] featured verse could not be made${attempt ? " — the artist sings the whole song" : ", trying once more"}: ${e instanceof Error ? e.message.slice(0, 200) : e}`);
        }
      }
    }
  }
  const songDur = ffprobeDuration(songPath);
  if (!(songDur > 3)) throw new Error("[musicvideo] song came back too short");
  // (EVERY SONG HAS ITS SPOT IN THE ARCHIVE — mv-own-song.server.ts; not one they brought, which they have)
  if (!opts.songOnly && !opts.songUrl && !resume.ckArtist) await (await import("./mv-own-song.server")).archiveVideosSong({ shopId: opts.shopId, file: songPath, title: treatment.title || "", captions: scenes.map((s) => s.caption || ""), mood: treatment.musicMood, genre, seconds: Math.round(songDur) });
  if (opts.songOnly) return JSON.stringify({ songPath, overBeat, voiceMatched, featuredNames, featuredWhole, featuredMoves, songRefit, kept: sungOnly ? scenes.map((s, i) => (sungOnly!.has(s) ? i : -1)).filter((i) => i >= 0) : null, seconds: Math.round(songDur * 10) / 10 });

  // WHAT THE HANDS DO ON WHICH WORD (mv-hands.ts — the owner, 2027-01-02): heard and written while the pictures are made ready
  const bpm = bpmOf(beats);
  const handsReady: Promise<Record<number, Hit[]>> = (async () => {
    if (resume.ckHands) { try { return JSON.parse(resume.ckHands) as Record<number, Hit[]>; } catch { /* asked again */ } }
    const shots = scenes.map((s, n) => ({ n, visual: s.visual, shot: shotFor(s, n, scenes.length, D) })).filter((x) => x.shot.role === "perform" && handsShown(framingOf(x.shot, x.visual, 0).frame, framingOf(x.shot, x.visual, 0).ride)).map(({ n, visual }) => ({ n, visual }));
    if (!shots.length) return {};
    const made = await (await import("./mv-hands.server")).handsFor({ songPath, songUrl: await hostRender(base, songPath), captions: scenes.map((s) => s.caption || ""), shots, D, genre, genreLabel: g.label, jobId });
    if (Object.keys(made).length) await ckpt({ ckHands: JSON.stringify(made) });
    return made;
  })().catch((e) => { console.error(`[mv-hands] filmed without them: ${e instanceof Error ? e.message.slice(0, 160) : e}`); return {}; });

  // HOW THE CAMERA MOVES IN EACH SHOT (mv-camera.ts — the owner's handoff, 2027-01-02: "every camera move is a feeling"): chosen from
  // the words sung in it, while the pictures are made ready. A studio session is a friend's phone: it moves as it did.
  const movesReady: Promise<Record<number, Move>> = (async () => {
    if (resume.ckMoves) { try { return JSON.parse(resume.ckMoves) as Record<number, Move>; } catch { /* asked again */ } }
    if (isStudioSession(scenes.map((s) => s.visual))) return {};
    const made = await (await import("./mv-camera.server")).movesFor({ genreLabel: g.label, shots: scenes.map((s, n) => ({ n, singing: shotFor(s, n, scenes.length, D).role === "perform", lyric: s.caption || "", visual: s.visual || "" })) });
    if (Object.keys(made).length) await ckpt({ ckMoves: JSON.stringify(made) });
    return made;
  })().catch((e) => { console.error(`[mv-camera] filmed with the shot list's moves: ${e instanceof Error ? e.message.slice(0, 160) : e}`); return {}; });

  // 3+4) SCENE SEEDS — the storyboard stills. If the owner PREVIEWED + approved them, render those
  //      EXACT stills (what you saw IS what renders — no surprise); otherwise build them now via the
  //      SHARED seed path the preview uses (hero + prop anchors + vision-gated per-scene edits).
  const sceneImgs = approvedImgs
    ? approvedImgs.map((u) => abs(u))
    : (await buildMusicVideoSeeds({ genre, props: opts.props, customProps: opts.customProps, scenes, propForScene, artistBible, heroUrl: opts.heroUrl, castExtra: opts.castExtra, castForScene, outfits: opts.outfits, outfitImgs: opts.outfitImgs, looks: treatment.looks, artistName: opts.artistName, aspect: opts.aspect, sceneSeconds: D, jobId, resume, base })).sceneImgs;

  // WHO is in each scene's picture beside whoever leads it (mv-cast.ts sceneCast — the same answer the
  // storyboard was drawn from): the video model is told how many people there are and that only the one
  // at the front sings.
  const extraUrls = extras.map((m) => abs(m.img));
  const heroAbs = abs(opts.heroUrl);
  const whoOfImg = (img: string): number | null => {
    const a = abs(img);
    if (!a) return null;
    if (heroAbs && a === heroAbs) return -1;
    const k = extraUrls.indexOf(a);
    return k >= 0 ? k : null;
  };
  const besideIn = (i: number): number => {
    if (!extras.length) return 0;
    const shot = shotFor(scenes[i], i, scenes.length, D);
    const picked = castForScene ? castForScene[i] : undefined;
    return sceneCast({ scene: scenes[i], role: shot.role, slot: shot.slot, names: extraNames, listed: picked ? picked.map(whoOfImg).filter((w): w is number => w != null) : undefined }).others.length;
  };

  // WHOSE MOUTH the lip-sync model may drive (mv-cast.ts MOUTH_CHECK_PROMPT). A person's, always. A
  // CHARACTER'S — a cartoon or a monster, as the app itself knows them (cast-kinds.server.ts) — only when a
  // look at its picture says the mouth is a human one. Looked at once per character, alongside the first
  // clips; anything that goes wrong here leaves things as they were (the lip-sync model is run).
  const characterFiles = await (async () => {
    try { return await (await import("./cast-kinds.server")).characterPictureFiles(opts.shopId); } catch { return new Set<string>(); }
  })();
  const mouthLooks = new Map<string, Promise<boolean>>();
  const lipSyncFits = (i: number): Promise<boolean> => {
    const k = singers[i];
    const img = k >= 0 ? extraUrls[k] : heroAbs;
    if (!img || !characterFiles.has(pictureFile(img))) return Promise.resolve(true);
    let look = mouthLooks.get(img);
    if (!look) {
      look = (async () => {
        try {
          const said = parseMouthCheck(String(await anthropicVision(MOUTH_CHECK_PROMPT, [img], { maxTokens: 60, model: "claude-sonnet-4-6" })));
          console.log(`[musicvideo] ${pictureFile(img)} is a character — its mouth reads as ${said || "unclear"}${said === "other" ? ": the lip-sync model is not run on it, the motion clip's own singing is kept" : ""}`);
          return said !== "other";
        } catch (e) {
          console.error(`[musicvideo] could not look at a character's mouth, lip-sync runs as usual: ${e instanceof Error ? e.message.slice(0, 120) : e}`);
          return true;
        }
      })();
      mouthLooks.set(img, look);
    }
    return look;
  };

  // 5) song SEGMENTS (local mp3 + hosted url for the lip-sync model to drive the mouth to).
  const segs: Array<{ localPath: string; url: string }> = [];
  for (let i = 0; i < N; i++) {
    const p = await sliceAudio(songPath, i * D, D);
    segs.push({ localPath: p, url: await hostRender(base, p) });
  }

  // 6) PERFORM — TWO engines so each does one job well (OmniHuman did both and the mouth was
  //    "pitiful"): (a) MOTION — a SILENT i2v clip where the artist + camera actually move (fixes
  //    the static-background note); (b) MOUTH — the dedicated sync-lipsync model re-drives the lips
  //    on that footage to the song segment. Retry; fall back to a still-over-audio clip.
  /** the scenes the picked engine did not make: their difference in price goes back (job-queue → settleFilmEngine) */
  const backup = new Set<number>();
  const clips = await mapLimit(scenes, 3, async (_s, i) => {
    const imgAbs = sceneImgs[i];
    const seg = segs[i];
    const shot = shotFor(_s, i, scenes.length, D);
    if (!imgAbs) return null;
    const imgLocal = path.join(RENDERS(), path.basename(imgAbs));
    const pKey = propForScene[i];
    // Reference the prop already baked into the seed image — never "add a tiger" (which spawns new
    // ones); just hold the single one in frame and forbid duplicates as the clip animates.
    const keepProp = pKey ? ` The single ${propNoun(pKey)} already in the shot stays in frame — exactly one; do NOT add or duplicate any ${propNoun(pKey)}, a dog, or any other animal.` : "";
    // The PEOPLE in the picture. Alone, the artist is told to stay one person (wide shots grew a twin).
    // With co-stars in the still, the model is told how many there are, that they all stay, and that only
    // the artist sings — it used to be told "exactly ONE artist … a single person" over a picture of three.
    const k = besideIn(i);
    // (people the scene itself asks for — six women in balaclavas — stay in it: mv-cast.ts → othersAsked)
    const others = othersAsked(_s.visual);
    const who = k ? castMotionLine(k, shot.role === "perform", others) : others ? OTHERS_MOTION_LINE : ` ${ONE_PERSON}`;
    // framed as its still was (framingOf — a ride in a car is filmed from inside it)
    const fr = framingOf(shot, _s.visual, k);
    // the move the words of this shot asked for (mv-camera.ts); inside a car the camera stays in its seat
    if (!fr.ride) fr.cam = camSaid((await movesReady)[i], shot.role === "perform", fr.frame) || fr.cam;
    // the film its still was shot on, held to the last frame (mv-film.ts)
    const film = filmMotion(_s.visual);
    // WHAT THEY WEAR STAYS ON (the rap walk, 2027-01-02: his beanie was on in the first frame of the rooftop scene and gone a second
    // later — the engine turned a hat into a haircut as he turned his head; three other scenes of the same video kept it). Said of
    // the first frame, so it holds whatever the outfit is.
    const same = `${k ? "Keep the SAME people identical" : "Keep the SAME person identical"}, wearing exactly what they wear in the first frame from hat to shoes — nothing taken off, put on or swapped. No sign, banner, logo or writing appears that is not in the first frame`;
    const closeupSteady = !k && !fr.ride && /close-?up/i.test(shot.frame) ? " This is a TIGHT CLOSE-UP on the face: keep the head and camera almost perfectly still — only subtle, natural micro-motion — so the mouth stays crisp and the lip-sync reads cleanly; NO fast head turns or large moves." : "";
    // WHAT MOVES. A performance is the singer performing — the same in every scene. A CUT SCENE is told
    // what is happening in IT, in the scene's own words (momentLine), and the plain-sense rule for the
    // place (senseMotion). It used to be told only the shot list's framing, which carried an action of
    // its own: over a still of three people in a convertible the video model read "them walking through
    // the scene together" and walked them on the spot (the owner: "walking in place in car").
    // MICROPHONES: the still decides (a mic is in it only where one belongs — mv-cast.ts micFits); the
    // video model must neither hand the singer one nor take theirs away. (It used to be told flatly
    // "there is NO microphone", which fought a stage scene whose still showed one.)
    const sungBy = shot.role === "perform" ? singerOf(_s, extraNames) : -1;
    const manner = mannerOf(treatment.looks, sungBy >= 0 ? extraNames[sungBy] : opts.artistName || "");
    const hits = shot.role === "perform" ? (await handsReady)[i] || [] : [];
    const motionPrompt = shot.role === "perform" && hits.length
      ? `A real ${g.label} music video. ${fr.frame}. The camera does ${fr.cam}. ${handsPerform({ genre, genreLabel: g.label, perform: g.perform, hits, bpm })}, ${manner ? `their face ${manner}; no snarling or shouting` : "and no angry or snarling faces"}. Keep the artist's head mostly steady and facing camera so the singing reads clearly and the lips stay in sync with the vocals.${keepProp}${handsLine(_s.visual, true)} ${same}; photoreal, real speed and real weight, true colors.${clearAir(_s.visual)}${who}${film}`
      : shot.role === "perform"
      ? `A real ${g.label} music video. ${fr.frame}. The camera does ${fr.cam}. The artist ${g.perform}. Keep the movement NATURAL and VARIED — do NOT repeat the same gesture over and over, no exaggerated or aggressive motions, ${manner ? `their face ${manner}; no snarling or shouting` : "and no angry or snarling faces"}. Keep the artist's head mostly steady and facing camera so the singing reads clearly and the lips stay in sync with the vocals.${closeupSteady}${fr.ride ? senseMotion(_s.visual) : ""}${keepProp}${handsLine(_s.visual, true)} ${same}; photoreal, real speed and real weight, true colors.${clearAir(_s.visual)}${who}${film}`
      : `A real ${g.label} music video — B-ROLL: ${fr.ride ? "a close shot from inside the car" : shot.kind}.${momentLine(_s.visual)} The camera does ${fr.cam}.${senseMotion(_s.visual)} The motion is natural and flowing — nothing repeated, nothing jittery. Nobody sings, talks or mouths words: every mouth stays closed${manner ? `; the artist: ${manner}` : " or in a quiet smile"}.${keepProp}${QUIET_HANDS}${handsLine(_s.visual, false)} ${same}; photoreal, real speed and real weight, true colors.${clearAir(_s.visual)}${who}${film}`;
    // A CUT SCENE'S FACES DO NOT TALK. The video model moves any mouth it can see: a co-star turned to
    // camera and talked through the opening shot, and the artist's mouth worked away on a parked car while
    // the co-star's verse was playing (the owner: "the male singing some of the female lines"). Saying so
    // in the prompt was not enough; the model's NEGATIVE prompt is where it listens — the cartoon ads keep
    // their presenters quiet the same way. A performance is left alone: its mouth is re-driven to the song.
    const quietFaces = shot.role === "perform" ? "" : "talking, speaking, singing, lip sync, lips moving, mouth opening, open mouth, rapping to the camera, gesturing at the camera, talking with the hands, object disappearing, flickering, morphing, distortion, extra fingers, deformed hands, text, watermark";
    // (the picked engine first, and asked twice; then the two these videos were always made on)
    for (const i2vModel of [...(picked ? [picked.model, picked.model] : []), I2V_MODEL, I2V_FALLBACK, I2V_MODEL, I2V_FALLBACK]) { // TWO passes — a transient i2v/mux blip shouldn't drop a whole scene to a static still (owner: "first cutscene is a still not video")
      try {
        // silent motion clip — primary engine, then the backup if it blips (so a provider outage
        // can't still a whole scene the way it once stilled an entire render)
        const reqId = await falVideoSubmit(i2vModel, { startImage: imgAbs, prompt: motionPrompt, durationSec: D, generateAudio: false, ...(picked && i2vModel === picked.model ? { resolution: picked.resolution } : {}), ...(quietFaces ? { negativePrompt: quietFaces } : {}) });
        const motionUrl = await falVideoPoll(i2vModel, reqId, 12 * 60_000);
        const out = path.join(RENDERS(), `mv-${Date.now()}-${i}-${rid()}.mp4`);
        if (shot.role === "perform" && await lipSyncFits(i)) {
          // PERFORMANCE: dedicated lip-sync drives the mouth to this song segment. RETRY it — a single
          // transient fal hiccup used to drop the whole clip to "motion-only", where the mouth keeps the
          // i2v's generic singing motion that matches NOTHING (owner: "moving lips but not with the words
          // whatsoever"). Three tries with backoff turns an intermittent failure into a synced mouth.
          let finalUrl = motionUrl, synced = false;
          for (let att = 0; att < 3 && !synced; att++) {
            try { finalUrl = await falLipSync(motionUrl, seg.url); synced = true; }
            catch (e) {
              if (att === 2) console.error(`[musicvideo] scene ${i + 1} lipsync FAILED after 3 tries, motion-only (mouth won't match): ${e instanceof Error ? e.message.slice(0, 140) : e}`);
              else await new Promise((r) => setTimeout(r, 2500));
            }
          }
          await download(finalUrl, out);
        } else {
          // B-ROLL: lay the song segment over the silent motion clip (no mouth to sync). If the mux
          // fails, `out` stays invalid and the still fallback (which has audio) takes over.
          // (…and a PERFORMANCE by a character whose mouth the lip-sync model cannot drive — lipSyncFits:
          //  its motion clip was made with the singing prompt, so the jaw already works with the song.)
          const vtmp = path.join(RENDERS(), `mvv-${Date.now()}-${i}-${rid()}.mp4`);
          await download(motionUrl, vtmp);
          await runFfmpeg(["-y", "-i", vtmp, "-i", seg.localPath, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-shortest", "-movflags", "+faststart", out]);
        }
        if (fs.existsSync(out) && ffprobeDuration(out) > 1) {
          if (picked && i2vModel !== picked.model) { backup.add(i); console.warn(`[musicvideo] scene ${i + 1} was not made on ${mvEng} — made on ${i2vModel}`); }
          await ckpt({ [`ckClip${i}`]: out });
          return out;
        }
      } catch (e) {
        console.error(`[musicvideo] scene ${i + 1} (${shot.role}) i2v ${i2vModel} failed: ${e instanceof Error ? e.message.slice(0, 160) : e}`);
        await new Promise((r) => setTimeout(r, 2000)); // brief backoff before the next attempt
      }
    }
    // Fallback: still image held over the segment audio (keeps the song continuous).
    try {
      if (fs.existsSync(imgLocal)) { if (picked) backup.add(i); return await stillClip(imgLocal, seg.localPath, D, W, H); }
    } catch (e) { console.error(`[musicvideo] scene ${i + 1} still fallback failed: ${e instanceof Error ? e.message.slice(0, 120) : e}`); }
    return null;
  });
  const good = clips.filter((c): c is string => !!c);
  // PACE — cut what was rendered to the genre's pace (or the maker's pick). Roles are read off the scenes
  // that actually made it, in order, so the list always describes the clips being joined.
  const keptRoles = clips.map((c, i) => (c ? shotFor(scenes[i], i, scenes.length, D).role : null)).filter((r): r is "perform" | "broll" => !!r);
  // only when nothing was dropped: with a scene missing, later performance clips no longer sit at their
  // own place in the song, and an edit built on "its own place" would be built on sand
  // …and a paced edit cuts ON the song's beat (slow keeps every clip whole, so there is nothing to move)
  // (the beats found before the featured verse was mixed: the edit is the one that mix was timed to)
  const onBeat = good.length === scenes.length && pace !== "slow" ? beats : [];
  const cuts = good.length === scenes.length ? editPlan(keptRoles, D, pace, onBeat) : undefined;
  if (!good.length) {
    const nullImgs = sceneImgs.filter((x) => !x).length;
    throw new Error(`[musicvideo] every scene failed to render (nullSceneImgs=${nullImgs}/${N}, approved=${opts.approvedSceneImgs ? "yes" : "no"}, fal=${falEnabled() ? "on" : "off"})`);
  }

  // 7) ASSEMBLE — hard-cut concat keeping audio → the full song under the performance.
  const outName = `mv-${Date.now()}-${rid()}.mp4`;
  const outPath = path.join(RENDERS(), outName);
  await assembleMusicVideo(good, songPath, D, outPath, W, H, cuts);
  // 7a) LYRICS ON SCREEN (the maker's choice): the lyric lines, timed to the singing as it was actually
  //     sung — the song engine decides when each line comes, so the scenes can't say. Never costs the video.
  let captions: string = "off";
  if (opts.captions && opts.captions !== "off") {
    const { captionLyrics } = await import("./film-captions.server");
    const { lyricLinesOf } = await import("./lyric-sync");
    captions = await captionLyrics({ filmPath: outPath, lyricLines: opts.songUrl ? [] : lyricLinesOf(sungOnly ? scenes.filter((s) => sungOnly!.has(s)) : scenes), style: opts.captions, jobId });
  }
  const finalDur = ffprobeDuration(outPath);
  try { await mirrorRender(outName, fs.readFileSync(outPath)); } catch { /* non-fatal */ }
  const storedUrl = `/renders/${outName}`;

  const asset = await db.asset.create({
    data: {
      shopId: opts.shopId,
      type: "VIDEO_AD",
      status: "PENDING",
      title: `Music Video — ${trimTitle(treatment.title || opts.topic || g.label, 60)}`,
      bodyJson: JSON.stringify({ style: "MUSICVIDEO", videoUrl: storedUrl, prompt: opts.topic || "", genre, treatment }),
      metaJson: JSON.stringify({
        kind: "musicvideo", template: "musicvideo", section: opts.section || "creator", ...(jobId ? { jobId } : {}),
        genre, genreLabel: g.label, scenes: good.length, lipSynced: good.length, aspect: (opts.aspect === "16:9" || opts.aspect === "1:1") ? opts.aspect : "9:16",
        targetSeconds: targetLen, sceneSeconds: D, songSeconds: Math.round(songDur), seconds: Math.round(finalDur), voiceMatched, engine: mvEng ? `${mvEng}+synclipsync` : "kling2.5+synclipsync", ...(mvEng ? { mvEngine: mvEng, backupSeconds: backup.size * D } : {}),
        pace, cuts: cuts ? Math.max(0, cuts.length - 1) : Math.max(0, good.length - 1), cutOnBeat: onBeat.length > 2,
        captions,
        // who sang a verse of their own, in their own voice (empty = one singer, as before)
        ...(featuredNames.length ? { featured: featuredNames, ...(featuredWhole != null ? { featuredTake: featuredWhole ? "whole-vocal" : "cover" } : {}) } : {}),
        // WHO WAS CAST — the artist and the co-stars — for the Archive's "Starring" row only (archive-stars.ts → castRecordOf)
        ...((): { starring?: ReturnType<typeof castRecordOf> } => { const s = castRecordOf([{ img: opts.heroUrl, name: opts.artistName }, ...(opts.castExtra || [])], AVATAR_BY_ID); return s.length ? { starring: s } : {}; })(),
      }),
    },
  });
  return asset.id;
}
