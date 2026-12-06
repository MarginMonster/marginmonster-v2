/* THE FINISH: what turns an acted film that was joined into one that looks and sounds like a film.
 *
 * Studied on the eighth film, "The Note Under Nine" (scratchpad finishing/PLAN.md and its three lens reports): every
 * straight cut fell into digital silence for 36–117 ms; a take that cut away inside itself left a 14-frame flash; a
 * pause cut joined two moments of a take 4.5 Y apart; the "night" read as warm office light; nothing framed it as a
 * film; and the score, the room and the 24 fps the engine made were all missing. Each fix here is a SWITCH, read on
 * every film, and each one OFF is today's film byte for byte (tests/film-finish.test.ts pins it):
 *
 *   ON unless set "off" — fixes, no taste involved:
 *     FILM_CUT_GUARD   a take's own cut within 1 s of either end is trimmed off; a pause cut across a brightness jump
 *                      is not made; a straight cut between two pictures of one set-up is logged for the review list
 *     FILM_TONE_FULL   the room tone under a shot runs the length of its PICTURE, so the join never pads with zeros
 *   OFF unless set — the owner's eye and ear first:
 *     FILM_GRADE       "normal" | "strong": the night look (a .cube made here, below) and a vignette; strong adds
 *                      halation (FILM_HALATION=off takes it away again)
 *     FILM_SCORE       a drone ducked under every line, swelling into the reveal, a hit on its cut, a lights-out clunk
 *     FILM_BED         one continuous stereo bed per place, each new room heard 0.4 s before its cut
 *     FILM_TITLES      the title over a silent opening hold, and an end card in the poster's type
 *     FILM_SPLIT       sound across a cut (J and L) where no face can give the offset away
 *     FILM_24P         the engine's own 24 frames a second, not one in five repeated
 *   FILM_FINISH=off  the emergency stop: no finish on any film, new or RE-CUT (the six above govern new films only)
 *   One set of words for every switch: on · 1 · true · yes, and off · 0 · false · no.
 *   The look-and-sound finish is a PHOTOGRAPHED, SPOKEN film's: a drawn film (kids cartoon, anime) or a sung one gets
 *   none of it (filmFinishFor), and the cut guard's trim leaves a drawn or sung film's takes alone (guardTakeCut, skip).
 *
 * A film is finished ONCE, after it is joined and levelled (film-finish.server.ts → finishFilm), by the render AND by
 * the editor's re-cut; what it was finished with is kept on it (meta.finish, and `place`/`beat` on each shot), so a
 * trim or a re-roll keeps its finish. A finish that cannot be made leaves the film as it was — never a failed film.
 *
 * Pure (no disk, no ffmpeg): the switches, the settings, the film's shape, and every ffmpeg argument list. The
 * passes are run by film-finish.server.ts. */
import { BUTTON_BLACK_SECONDS, BUTTON_DROP_SECONDS, roomToneArgs } from "./acted-grammar.ts";
import { FILM_FPS, openAirPlace, seamFades, type SeamKind } from "./acted-staging.ts";
import { posterLayout, posterLines, posterTitle } from "./story-poster.ts";
import { drawable, hasWide, textWidth } from "./narrated-core.ts";
import { needsShaping } from "./content-lang.ts";

/* ───────────────────────── THE SWITCHES ───────────────────────── */

type Env = Record<string, string | undefined>;
const word = (v: unknown): string => String(v ?? "").trim().toLowerCase();
/** ONE SET OF WORDS FOR EVERY SWITCH: on = on · 1 · true · yes; off = off · 0 · false · no. */
const said = (v: unknown): boolean => ["on", "1", "true", "yes"].includes(word(v));
const unsaid = (v: unknown): boolean => ["off", "0", "false", "no"].includes(word(v));

/** FILM_CUT_GUARD — on unless set off. */
export const cutGuardOn = (env: Env = process.env): boolean => !unsaid(env.FILM_CUT_GUARD);
/** FILM_TONE_FULL — on unless set off. */
export const toneFullOn = (env: Env = process.env): boolean => !unsaid(env.FILM_TONE_FULL);
/** FILM_FINISH — the one OFF for the whole look-and-sound finish, on unless set off: off, no film is finished — not a
 *  render, and not a RE-CUT of a film that was made with a finish (meta.finish is then not read: film-edit's finishCut
 *  cuts it as it always did). The emergency stop for a finish that misbehaves on films already made with it — the
 *  switches below govern new films only, since a re-cut keeps the finish its film was made with. The two fixes above
 *  are not part of it. */
export const finishOn = (env: Env = process.env): boolean => !unsaid(env.FILM_FINISH);

export type GradeLevel = "normal" | "strong";
export type FinishSwitches = { grade: GradeLevel | null; halation: boolean; score: boolean; bed: boolean; titles: boolean; split: boolean; fps24: boolean };
/** The switches that change how a film looks or sounds — every one off unless it is set. */
export function finishSwitches(env: Env = process.env): FinishSwitches {
  const g = word(env.FILM_GRADE);
  const grade: GradeLevel | null = g === "strong" ? "strong" : g === "normal" || said(g) ? "normal" : null;
  return {
    grade,
    halation: grade === "strong" && !unsaid(env.FILM_HALATION),
    score: said(env.FILM_SCORE),
    bed: said(env.FILM_BED),
    titles: said(env.FILM_TITLES),
    split: said(env.FILM_SPLIT),
    fps24: said(env.FILM_24P),
  };
}

/* ───────────────────────── THE ROOM TONE, TO THE PICTURE (FILM_TONE_FULL) ───────────────────────── */

/** The room tone (acted-grammar.ts → roomToneArgs) under a shot for the length of its PICTURE. roomToneArgs mixes with
 *  `duration=first`: the tone stops where the take's own sound stops, and the join (acted-staging.ts → joinGraph) pads
 *  every clip's sound to its picture with digital zeros — the eighth film fell silent for 36–117 ms before 10 of its
 *  10 straight cuts. Here the tone is made exactly `seconds` long (the clip's picture: pictureFrames / FILM_FPS) and
 *  the mix lasts as long as the LONGER of the two, so a take whose sound runs past its picture keeps it (the join cuts
 *  it there, as before). Same tone, same level, same encode; the picture copied.
 *  MADE FROM roomToneArgs' OWN arguments, with exactly two edits — the tone's source given its length, the mix
 *  `duration=longest` — so a change to the tone there (its colour, its filters, its encode) reaches this one too. Should
 *  either edit not find its place, the tone is laid exactly as roomToneArgs lays it. */
export function roomToneToPictureArgs(o: { input: string; output: string; seconds: number }): string[] {
  const secs = Math.max(0.1, Number(o.seconds) || 0).toFixed(6);
  const base = roomToneArgs({ input: o.input, output: o.output });
  const k = base.indexOf("-filter_complex") + 1;
  const was = k > 0 ? base[k] : "";
  const src = /anoisesrc=([^,;[]*)/.exec(was);
  if (!src || /(?:^|:)d(?:uration)?=/.test(src[1]) || !/:duration=first(?=[:\[;]|$)/.test(was)) return base;
  const graph = was.replace(src[0], `anoisesrc=${src[1]}:duration=${secs}`).replace(/:duration=first(?=[:\[;]|$)/, ":duration=longest");
  return base.map((x, i) => (i === k ? graph : x));
}
/** THE ROOM TONE AS THE RENDER LAYS IT: to the picture (FILM_TONE_FULL, on), or exactly as before (off, or no picture
 *  length to go by). */
export function roomToneFor(o: { input: string; output: string; seconds?: number }, env: Env = process.env): string[] {
  return toneFullOn(env) && Number(o.seconds) > 0 ? roomToneToPictureArgs({ input: o.input, output: o.output, seconds: Number(o.seconds) }) : roomToneArgs({ input: o.input, output: o.output });
}

/* ───────────────────────── THE CUT GUARD (FILM_CUT_GUARD) ───────────────────────── */

/** A take's own cut this close to either end is cut OFF (the eighth film's sighting cut away 0.47 s in: a 14-frame
 *  flash of a shot nobody planned). Further in, the take is left as it is: too much of it would go. */
export const GUARD_WITHIN = 1.0;
/** …and never so much that less than this is left (seconds, and share of the take). */
export const GUARD_KEEP_SECONDS = 1.5;
export const GUARD_KEEP_SHARE = 0.6;
/** …and only a REAL CHANGE OF ANGLE: a cut take.ts → cutsAt finds (one unlike frame, steady light, calm frames either
 *  side — its CUT_SCORE of 0.08 was set on found-footage rolls) whose scene score is at least this. The eighth film's
 *  take cut away at 0.450, and its eight real changes of angle or place scored 0.23–0.45; its two cuts between two
 *  pictures of one set-up 0.107 and 0.110, and take.ts measured a lamp going out at 0.11–0.16. A figure popping in or a
 *  door slammed in a shot's last second changes part of the picture, not all of it: it stays in the film. */
export const GUARD_CUT_SCORE = 0.2;
/** The cuts the guard may trim at: cutsAt's `cuts` (to the hundredth of a second) whose own frame scored GUARD_CUT_SCORE
 *  or more. `frames` = take.ts → framesOf. */
export function guardCuts(cuts: ReadonlyArray<number>, frames: ReadonlyArray<{ t: number; s: number }>): number[] {
  return cuts.filter((c) => frames.some((f) => Math.round(f.t * 100) / 100 === c && f.s >= GUARD_CUT_SCORE));
}
const CUT_ROUNDING = 0.006;
/** Where a take is cut to keep the side that holds the shot: start after a cut near its head, end before one near its
 *  tail. `cuts` = take.ts → cutsAt. A shot that opens on a sound keeps its head; one that ends on a change of its place
 *  keeps its tail. null = nothing to trim. */
export function takeCutTrim(o: { cuts: ReadonlyArray<number>; seconds: number; keepHead?: boolean; keepTail?: boolean }): { start: number; end: number; head: number | null; tail: number | null } | null {
  const d = Number(o.seconds) || 0;
  if (!(d > 0)) return null;
  const cuts = [...o.cuts].map(Number).filter((t) => t > 0 && t < d).sort((a, b) => a - b);
  const head = o.keepHead ? undefined : [...cuts].reverse().find((t) => t > 0.1 && t <= GUARD_WITHIN);
  const tail = o.keepTail ? undefined : cuts.find((t) => t >= d - GUARD_WITHIN && t < d - 0.1);
  if (head == null && tail == null) return null;
  // (cutsAt gives the new picture's first frame to the hundredth of a second: a hair before it keeps that frame and
  //  nothing of the one before — take.server.ts starts a trimmed take the same way)
  const start = head != null ? Math.max(0, head - CUT_ROUNDING) : 0, end = tail != null ? tail - CUT_ROUNDING : d;
  if (end - start < Math.max(GUARD_KEEP_SECONDS, d * GUARD_KEEP_SHARE)) return null;
  return { start, end, head: head ?? null, tail: tail ?? null };
}
/** The trimmed take: picture and sound cut at the same two points, frame for frame. A fine encode (CRF 12): it is
 *  joined and encoded again. */
export function takeTrimArgs(o: { input: string; output: string; start: number; end: number }): string[] {
  const s = o.start.toFixed(4), e = o.end.toFixed(4);
  return ["-y", "-i", o.input, "-filter_complex", `[0:v]trim=start=${s}:end=${e},setpts=PTS-STARTPTS[v];[0:a]atrim=start=${s}:end=${e},asetpts=PTS-STARTPTS[a]`,
    "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-preset", "veryfast", "-crf", "12", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", o.output];
}
/** How a take is looked at for its own cuts (take.ts → cutLookArgs), every frame's brightness and scene score written to
 *  `log` — a whole take's log is longer than a runner keeps of ffmpeg's own (take.ts → framesOf reads it). */
export function takeLookArgs(file: string, log: string): string[] {
  return ["-v", "error", "-nostats", "-y", "-i", file, "-an", "-vf", `scale=320:-2,signalstats,select='gte(scene,0)',metadata=print:file='${ffPath(log)}'`, "-f", "null", "-"];
}

/** A PAUSE CUT ACROSS A BRIGHTNESS JUMP is not made (the eighth film, 68.30 s: the pause between "…has to be empty." and
 *  "It's always been empty." was cut out of a take whose exposure had drifted, and the picture jumped 64.6 → 69.1 Y in
 *  one frame, the framing with it). Brightness on both sides of the cut, 0–255. */
export const PAUSE_JUMP_Y = 3;
/** …and a share of the brightness itself (THE OVERFIT AUDIT, 2026-12-06 — §4.5, the owner: "millions of films made with all realms
 *  of generations and requests": 3 Y was measured in the dark ward, about 4.5% of 65 Y; in a bright kitchen or a beach at 180 Y
 *  the picture breathes more than that between two frames, and the pause was never cut. The jump is now the larger of 3 Y and
 *  4% of the two frames' brightness — the same 3 Y in the dark, the eighth film's 64.6 → 69.1 still a jump.) */
export const PAUSE_JUMP_SHARE = 0.04;
export const brightnessJumps = (before: number | null, after: number | null): boolean =>
  before != null && after != null && Number.isFinite(before) && Number.isFinite(after) && Math.abs(after - before) > Math.max(PAUSE_JUMP_Y, PAUSE_JUMP_SHARE * ((before + after) / 2));
/** One frame's brightness (signalstats YAVG) — the frame at or just after `at`. */
export function frameYArgs(file: string, at: number): string[] {
  return ["-v", "info", "-nostats", "-ss", Math.max(0, at).toFixed(3), "-i", file, "-frames:v", "1", "-an", "-vf", "signalstats,metadata=print:key=lavfi.signalstats.YAVG", "-f", "null", "-"];
}
export function yOf(log: string): number | null {
  const m = /lavfi\.signalstats\.YAVG=([\d.]+)/.exec(String(log || ""));
  return m ? Number(m[1]) : null;
}

/** A STRAIGHT CUT BETWEEN TWO PICTURES OF ONE SET-UP (a jump cut): ffmpeg's scene score at the seam under this. The
 *  eighth film's two scored 0.110 and 0.107; its eight real changes of angle or place 0.23–0.45. Logged for the review
 *  list — the fix belongs to the staging, not the finish. */
export const JUMP_CUT_SCORE = 0.15;
/** A few frames either side of a seam at `at` (s), each with its scene score. */
export function seamLookArgs(file: string, at: number): string[] {
  return ["-v", "info", "-nostats", "-ss", Math.max(0, at - 0.2).toFixed(3), "-t", "0.4", "-i", file, "-an", "-vf", "scale=320:-2,signalstats,select='gte(scene,0)',metadata=print", "-f", "null", "-"];
}
/** The seam's scene score, from what seamLookArgs logged (take.ts → framesOf has read it): the highest within a frame
 *  and a half of the seam. */
export function seamScore(frames: ReadonlyArray<{ t: number; s: number }>, at: number): number {
  const off = at - Math.max(0, at - 0.2);
  return frames.filter((f) => Math.abs(f.t - off) <= 1.5 / FILM_FPS).reduce((m, f) => Math.max(m, f.s), 0);
}

/* ───────────────────────── SPEECH (where a cut may not take a word with it) ───────────────────────── */

/** The speech band, read as 16 kHz mono 16-bit PCM in 20 ms windows: a window above SPEECH_DB is speech. Calibrated on
 *  the eighth film: its room sits at −42…−45 dB in this band, its lines at −15…−30; three windows in a row make a word. */
export const SPEECH_RATE = 16000;
export const SPEECH_WINDOW = 0.02;
export const SPEECH_DB = -32;
export function speechPcmArgs(input: string, output: string): string[] {
  return ["-v", "error", "-y", "-i", input, "-vn", "-af", "highpass=f=300,lowpass=f=3400", "-ac", "1", "-ar", String(SPEECH_RATE), "-f", "s16le", output];
}
/** Each 20 ms window's level (dB) of a PCM buffer. */
export function speechLevels(pcm: Uint8Array): number[] {
  const view = new DataView(pcm.buffer, pcm.byteOffset, pcm.byteLength);
  const n = Math.round(SPEECH_RATE * SPEECH_WINDOW);
  const total = Math.floor(pcm.byteLength / 2);
  const out: number[] = [];
  for (let i = 0; i + n <= total; i += n) {
    let s = 0;
    for (let k = 0; k < n; k++) { const v = view.getInt16((i + k) * 2, true) / 32768; s += v * v; }
    out.push(10 * Math.log10(s / n + 1e-12));
  }
  return out;
}
/** SPEECH_DB was set on the LEVELLED film (its loudness: this). A take in the render's shot loop has not been levelled
 *  yet — levelFilm lifted the eighth film's +9.4 dB (sound.md) — and read at SPEECH_DB as it is, it showed 8.8 s of the
 *  film's 18.5 s of speech, and 35 of its 87 runs of words not at all (finishing/repair/speech-raw.mjs). So a take is
 *  read as loud as levelling would make it: lifted by how far its own loudness is under this, never more than levelFilm
 *  ever lifts a film (narrated-core.ts → levelGain: 12 dB), never pulled down — and a dB more, on the side of hearing a
 *  word (the eighth film's takes, 9.4 dB down: with it 0 of 87 runs missed and 0.6 s of 75 s read as speech that was
 *  not; without it 1 run missed). */
export const SPEECH_REF_LUFS = -16.1;
export const SPEECH_LIFT_MAX = 12;
export const SPEECH_LIFT_MARGIN = 1;
/** The lift (dB) a take's speech band is read with, from its integrated loudness — null when that could not be read. */
export function speechLift(takeLufs: number | null | undefined): number | null {
  const l = Number(takeLufs);
  return takeLufs == null || !Number.isFinite(l) ? null : Math.min(SPEECH_LIFT_MAX, Math.max(0, SPEECH_REF_LUFS - l)) + SPEECH_LIFT_MARGIN;
}
/** The windows that are speech: above SPEECH_DB (read `liftDb` louder: speechLift), three or more in a row. */
export function speechMask(levels: ReadonlyArray<number>, liftDb = 0): boolean[] {
  const loud = levels.map((d) => d + liftDb > SPEECH_DB);
  const mask = loud.map(() => false);
  for (let i = 0; i < loud.length;) {
    if (!loud[i]) { i++; continue; }
    let j = i; while (j < loud.length && loud[j]) j++;
    if (j - i >= 3) for (let k = i; k < j; k++) mask[k] = true;
    i = j;
  }
  return mask;
}
/** Is anything said between `from` and `to` (s)? */
export const speechIn = (mask: ReadonlyArray<boolean>, from: number, to: number): boolean => {
  for (let i = Math.max(0, Math.floor(from / SPEECH_WINDOW)); i < Math.min(mask.length, Math.ceil(to / SPEECH_WINDOW)); i++) if (mask[i]) return true;
  return false;
};
/** How long nothing is said BEFORE `at` (s), up to `max`. */
export function quietBefore(mask: ReadonlyArray<boolean>, at: number, max = 1): number {
  const i0 = Math.floor(at / SPEECH_WINDOW);
  for (let i = i0 - 1; i >= 0 && (i0 - i) * SPEECH_WINDOW <= max; i--) if (mask[i]) return Math.max(0, at - (i + 1) * SPEECH_WINDOW);
  return max;
}
/** How long nothing is said AFTER `at` (s), up to `max`. */
export function quietAfter(mask: ReadonlyArray<boolean>, at: number, max = 1): number {
  const i0 = Math.ceil(at / SPEECH_WINDOW);
  for (let i = i0; i < mask.length && (i - i0) * SPEECH_WINDOW <= max; i++) if (mask[i]) return Math.max(0, i * SPEECH_WINDOW - at);
  return max;
}

/* ───────────────────────── WHAT A FILM WAS FINISHED WITH (meta.finish) ───────────────────────── */

/** What a place sounds like: a big interior (corridor, ward, station — air and a fluorescent ballast), a room (darker
 *  air, a lamp's hum), or out of doors (wind in the open, no hum). */
export type PlaceKind = "hall" | "room" | "outdoor";
const HALL = /\b(?:hall|halls|hallway|corridor|corridors|ward|wards|station|lobby|foyer|atrium|warehouse|factory|gym|gymnasium|church|chapel|cathedral|school|hospital|clinic|terminal|airport|subway|platform|mall|store|shop|supermarket|office|offices|cafeteria|canteen|restaurant|diner|bar|library|museum|garage|barn|hangar|auditorium|theater|theatre|stairwell|staircase|basement|cellar|tunnel|lab|laboratory)\b/i;
const ROOM = /\b(?:room|rooms|bedroom|bathroom|kitchen|closet|cabin|attic|apartment|flat|study|nursery|tent|car|van|truck|cell|cubicle|booth|elevator|lift|motel|bunk)\b/i;
/** The kind of place a `where` names — whichever kind its words name FIRST ("room nine of the ward" is a room; "the
 *  ward outside room nine" a hall), out of doors as acted-staging.ts → openAirPlace reads it. */
export function placeKind(where: string | null | undefined): PlaceKind {
  const w = String(where || "");
  if (openAirPlace(w)) return "outdoor";
  const h = w.search(HALL), r = w.search(ROOM);
  return h >= 0 && (r < 0 || h < r) ? "hall" : "room";
}

/** THE FINISH A FILM WAS MADE WITH, kept on it as meta.finish — a re-cut in the editor finishes it the same way. What
 *  is kept is what was APPLIED, not what was asked (film-finish.server.ts → finishFilm brings it down to that): a look
 *  whose pass failed, or a film too long for one encode, is kept as no look — so a later trim never puts on a film a
 *  finish it never had. */
export type FilmFinish = {
  v: 1;
  /** the look (FILM_GRADE): the night look, normal or strong; null = none (the switch was off, or the genre has none) */
  grade: GradeLevel | null;
  /** halation round the practicals (strong only) */
  halation: boolean;
  /** the score (FILM_SCORE): horror and thriller with a button only — never a comedy, never a kids' format */
  score: boolean;
  /** the room bed (FILM_BED): a film with the grammar's beats, whose shots already have the room tone */
  bed: boolean;
  /** the title over the opening hold and the end card (FILM_TITLES) */
  titles: boolean;
  /** J and L cuts (FILM_SPLIT) */
  split: boolean;
  /** 24 frames a second (FILM_24P) */
  fps24: boolean;
  /** each place the film visits, in the order it first does: what its room sounds like */
  places: PlaceKind[];
  /** the film's own title, as the poster bills it */
  title: string;
  /** who the end card bills: the names the poster bills (the cast the maker picked, with their portraits) — never the
   *  maker's own name */
  billing: string[];
};
/** Each shot's part in the finish, kept ON THE SHOT (meta.shots[i]) so a trim, a re-roll or a delete keeps it with its
 *  shot: the place it is in (an index into FilmFinish.places), its beat, and whether nobody speaks in it. */
export type ShotFinish = { place: number; beat?: string; wordless?: true };
export type FinishedFilm = { finish: FilmFinish; shots: ShotFinish[] };

/** Does this finish change anything? */
export const finishActive = (f: FilmFinish | null | undefined): boolean => !!f && (!!f.grade || f.score || f.bed || f.titles || f.split || f.fps24);

/** THE FINISH FOR A FILM BEING MADE — null when no finishing switch is on, or nothing they ask for applies to this film
 *  (then nothing is written on the film, and nothing is done to it). `genre` = the template's key; `beats` / `button`
 *  = its grammar (acted-grammar.ts → grammarFor); `shots[i]` = shot i's place (its key) and `where`, its beat, whether it
 *  is wordless; `cast` = the cast the maker picked (the poster bills the ones with a portrait).
 *  A DRAWN film (a kids cartoon, an anime: `drawn`) or a SUNG one (`sing`) gets none of it: every part was studied and
 *  measured on a photographed, spoken film — a split is an audible skip in a song, 24p's decimate assumes the engine's
 *  24 frames, and a title or a look on a kids' format is the owner's call, not a switch's. FILM_FINISH=off: none at all. */
export function filmFinishFor(o: {
  genre: string; beats?: boolean; button?: boolean; title?: string | null;
  drawn?: boolean; sing?: boolean;
  cast?: ReadonlyArray<{ name?: string | null; faceUrl?: string | null } | null | undefined> | null;
  shots: ReadonlyArray<{ place: string; where?: string | null; beat?: string | null; wordless?: boolean }>;
}, env: Env = process.env): FinishedFilm | null {
  if (!finishOn(env) || o.drawn || o.sing) return null;
  const sw = finishSwitches(env);
  const night = o.genre === "horror" || o.genre === "thriller";
  const keys: string[] = [];
  const places: PlaceKind[] = [];
  const shots: ShotFinish[] = o.shots.map((s) => {
    let k = keys.indexOf(s.place);
    if (k < 0) { k = keys.length; keys.push(s.place); places.push(placeKind(s.where || s.place)); }
    return { place: k, ...(s.beat ? { beat: String(s.beat) } : {}), ...(s.wordless ? { wordless: true as const } : {}) };
  });
  const title = String(o.title || "").replace(/\s+/g, " ").trim();
  const billing = (o.cast || []).filter((c) => !!c && !!String(c.name || "").trim() && !!c.faceUrl).map((c) => String(c!.name).trim());
  const finish: FilmFinish = {
    v: 1,
    grade: night ? sw.grade : null,
    halation: night && sw.halation,
    score: sw.score && night && !!o.button,
    bed: sw.bed && !!o.beats,
    titles: sw.titles && !!title && titleDrawable(title),
    split: sw.split,
    fps24: sw.fps24,
    places, title, billing,
  };
  return finishActive(finish) && shots.length ? { finish, shots } : null;
}

/** THE FINISH OF A FILM BEING CUT AGAIN (film-edit.server.ts → finishCut): what it was made with (meta.finish), and its
 *  shots as they are now — each carries its own place and beat. null = a film made without a finish (or before there was
 *  one): it is cut as it always was — and so is EVERY film while FILM_FINISH=off. */
export function finishOf(meta: unknown, shots: ReadonlyArray<unknown>, env: Env = process.env): FinishedFilm | null {
  if (!finishOn(env)) return null;
  const f = (meta && typeof meta === "object" ? (meta as Record<string, unknown>).finish : null) as Partial<FilmFinish> | null;
  if (!f || typeof f !== "object" || f.v !== 1) return null;
  const kinds: PlaceKind[] = Array.isArray(f.places) ? f.places.map((k) => (k === "hall" || k === "outdoor" ? k : "room")) : [];
  const finish: FilmFinish = {
    v: 1,
    grade: f.grade === "normal" || f.grade === "strong" ? f.grade : null,
    halation: f.halation === true,
    score: f.score === true, bed: f.bed === true, titles: f.titles === true, split: f.split === true, fps24: f.fps24 === true,
    places: kinds,
    title: typeof f.title === "string" ? f.title : "",
    billing: Array.isArray(f.billing) ? f.billing.filter((n): n is string => typeof n === "string") : [],
  };
  if (!finishActive(finish)) return null;
  const list = shots.map((s) => {
    const r = (s && typeof s === "object" ? s : {}) as Record<string, unknown>;
    const place = Number.isInteger(r.place) && (r.place as number) >= 0 && (r.place as number) < Math.max(1, kinds.length) ? (r.place as number) : 0;
    return { place, ...(typeof r.beat === "string" && r.beat ? { beat: r.beat } : {}), ...(r.wordless === true ? { wordless: true as const } : {}) };
  });
  return list.length ? { finish, shots: list } : null;
}

/* ───────────────────────── THE FILM'S SHAPE ───────────────────────── */

/** Where each shot begins in the joined film, how it is joined to the one before, and how it ends. */
export type FilmShape = { seconds: number; starts: number[]; seams: SeamKind[]; blackout: boolean; shots: ShotFinish[] };
/** THE SHAPE OF A JOINED FILM from its clips' picture lengths (frames at FILM_FPS) and seams, the way the join made it
 *  (acted-staging.ts → seamFades) — or, when the film's own length says it was joined the plain way (joinWhole's
 *  second try: every seam a straight join), that way. `blackout` = its last clip carries the button's blackout. */
export function shapeOf(o: { frames: ReadonlyArray<number>; seams: ReadonlyArray<SeamKind>; filmFrames: number; blackout: boolean; shots: ReadonlyArray<ShotFinish> }): FilmShape {
  const n = o.frames.map((f) => Math.max(1, Math.round(Number(f) || 0)));
  const fadesWith = seamFades(n, o.seams, true);
  const withLen = n.reduce((s, f) => s + f, 0) - fadesWith.reduce((s, f) => s + f, 0);
  const plainLen = n.reduce((s, f) => s + f, 0);
  const plain = Math.abs(o.filmFrames - plainLen) < Math.abs(o.filmFrames - withLen);
  const fades = plain ? n.map(() => 0) : fadesWith;
  const starts: number[] = [];
  let len = 0;
  n.forEach((f, i) => { const at = len - fades[i]; starts.push(Math.max(0, at) / FILM_FPS); len = at + f; });
  return { seconds: o.filmFrames / FILM_FPS, starts, seams: n.map((_, i) => (o.seams[i] || "soft") as SeamKind), blackout: o.blackout, shots: n.map((_, i) => o.shots[i] || { place: 0 }) };
}
/** The straight cuts (into shot i), with their seconds. */
export const straightCuts = (s: FilmShape): Array<{ i: number; at: number }> => s.starts.map((at, i) => ({ i, at })).filter(({ i }) => i > 0 && s.seams[i] === "hard");
/** The moment the lights go out (the button's two-frame drop, at its middle), or null. */
export const blackoutAt = (s: FilmShape): number | null => (s.blackout && s.seconds > BUTTON_BLACK_SECONDS + 1 ? s.seconds - BUTTON_BLACK_SECONDS + BUTTON_DROP_SECONDS / 2 : null);
/** THE REVEAL: the cut into the last shot, when it is a straight cut into a shot nobody speaks in (a horror film's last
 *  shot drawn into its place's own picture is joined straight — film-dialogue.server.ts → hardSeams). */
export function revealAt(s: FilmShape): number | null {
  const last = s.starts.length - 1;
  if (last < 1 || s.seams[last] !== "hard" || !s.shots[last]?.wordless) return null;
  const at = s.starts[last];
  return s.seconds - at <= 12 ? at : null;
}
/** The film's places as spans of time: a span runs from the first shot of a visit to the first shot of the next. */
export function placeSpans(s: FilmShape, kinds: ReadonlyArray<PlaceKind>): Array<{ from: number; to: number; kind: PlaceKind }> {
  const out: Array<{ from: number; to: number; kind: PlaceKind; place: number }> = [];
  s.starts.forEach((at, i) => {
    const p = s.shots[i]?.place ?? 0;
    if (!out.length || out[out.length - 1].place !== p) {
      if (out.length) out[out.length - 1].to = at;
      out.push({ from: at, to: s.seconds, kind: kinds[p] || "room", place: p });
    }
  });
  return out.map(({ from, to, kind }) => ({ from, to, kind }));
}

/* ───────────────────────── THE GRADE (FILM_GRADE) ───────────────────────── */

/** The night look, two strengths (measured on the eighth film's shot 3, finishing/PLAN.md #1): `tint` = the teal-green
 *  in shadows and mids and the desaturation of mids (skin kept), `curve` = how much darker the mids go; then a light
 *  vignette; strong adds halation round the practicals. Never a lifted or crushed black (a black frame stays Y 16),
 *  never a squashed lamp (0.9 → 0.906). */
export const GRADES: Readonly<Record<GradeLevel, { tint: number; curve: number; vignette: string; halation: number }>> = {
  normal: { tint: 1, curve: 0.5, vignette: "PI/11", halation: 0 },
  strong: { tint: 1.5, curve: 1.2, vignette: "PI/8", halation: 0.28 },
};
export const CUBE_SIZE = 33;
/** The grade's file name (one dot: the renders route serves nothing else). */
export const cubeName = (level: GradeLevel): string => `night-v2-${String(GRADES[level].tint).replace(".", "_")}-${String(GRADES[level].curve).replace(".", "_")}.cube`;
/** THE NIGHT LOOK as a 33-point .cube — made here, not shipped: finishing/ab/work/make-lut2.mjs, line for line, so the
 *  file is byte for byte the one the study measured (tests/film-finish.test.ts). */
export function nightCube(tint: number, curve: number = tint): string {
  const S = Number(tint), SC = Number(curve), N = CUBE_SIZE;
  const clamp = (x: number) => Math.min(1, Math.max(0, x));
  const smooth = (e0: number, e1: number, x: number) => { const t = clamp((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
  const curveOf = (x: number) => {
    const toe = Math.pow(x, 1 + 0.14 * SC);
    const lift = 0.05 * Math.max(SC, 0.6) * smooth(0.6, 0.95, x) * (1 - x) * 4;
    return clamp(toe + lift);
  };
  const lum = (R: number, G: number, B: number) => 0.2126 * R + 0.7152 * G + 0.0722 * B;
  const lines = [`TITLE "night-v2-${S}"`, `LUT_3D_SIZE ${N}`, "DOMAIN_MIN 0 0 0", "DOMAIN_MAX 1 1 1"];
  for (let b = 0; b < N; b++) for (let g = 0; g < N; g++) for (let r = 0; r < N; r++) {
    let R = r / (N - 1), G = g / (N - 1), B = b / (N - 1);
    const mx = Math.max(R, G, B), mn = Math.min(R, G, B), sat = mx > 0 ? (mx - mn) / mx : 0;
    const skin = (R >= G && G >= B && sat > 0.1 && sat < 0.75 && mx > 0.08) ? smooth(0.1, 0.22, sat) : 0;
    const L0 = lum(R, G, B);
    if (L0 > 1e-4) { const q = curveOf(L0) / L0; R *= q; G *= q; B *= q; } else { R = G = B = 0; }
    const L = lum(R, G, B);
    const ds = 1 - S * 0.12 * (1 - skin) * clamp(1 - Math.abs(L - 0.45) * 1.8);
    R = L + (R - L) * ds; G = L + (G - L) * ds; B = L + (B - L) * ds;
    const ws = smooth(0.0, 0.10, L) * (1 - smooth(0.30, 0.60, L)) * (1 - 0.75 * skin);
    R += S * -0.034 * ws;
    G += S * +0.012 * ws;
    B += S * +0.020 * ws;
    lines.push([R, G, B].map((v) => clamp(v).toFixed(6)).join(" "));
  }
  return lines.join("\n") + "\n";
}
/** A path as an ffmpeg filter option takes it inside single quotes: forward slashes, every colon escaped once. */
export const ffPath = (p: string): string => String(p || "").replace(/\\/g, "/").replace(/:/g, "\\:");
/** THE GRADE as a filter graph from [inL] to [outL]: into RGB by the BT.709 matrix (the round trip is matched, so the
 *  file can say BT.709), the .cube, halation (strong), the vignette, and back. */
export function gradeGraph(inL: string, outL: string, o: { cube: string; level: GradeLevel; halation: boolean; width: number; height: number }): string {
  const g = GRADES[o.level];
  const into = `scale=in_color_matrix=bt709:in_range=tv,format=gbrp,lut3d=file='${ffPath(o.cube)}'`;
  const back = `vignette=angle=${g.vignette},scale=out_color_matrix=bt709:out_range=tv,format=yuv420p`;
  if (!(o.halation && g.halation > 0)) return `[${inL}]${into},${back}[${outL}]`;
  // HALATION: a half-size key of what is near white, blurred, tinted red-orange, screened back over the picture
  const key = `scale=iw/2:ih/2,lutrgb=r='clip((val-178)*3,0,255)':g='clip((val-178)*3,0,255)':b='clip((val-178)*3,0,255)',gblur=sigma=9,colorchannelmixer=rr=1:gg=0.55:bb=0.30,scale=${o.width}:${o.height}`;
  return `[${inL}]${into},split[${outL}m][${outL}k];[${outL}k]${key}[${outL}h];[${outL}m][${outL}h]blend=all_mode=screen:all_opacity=${g.halation},${back}[${outL}]`;
}
/** What a finished file says it is (no player has to guess). */
export const COLOR_TAGS: readonly string[] = ["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv"];
export const COLOR_FRAMES = "setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709";
/** The film's encode, as the join encodes it (film-dialogue.server.ts → assembleTestMovie). */
export const FINISH_VIDEO: readonly string[] = ["-c:v", "libx264", "-preset", "fast", "-tune", "film", "-crf", "18", "-pix_fmt", "yuv420p"];

/* ───────────────────────── THE TITLES (FILM_TITLES) ───────────────────────── */

/** The poster's gold (story-poster.ts). */
export const FINISH_GOLD = "0xE7C879";
/** Can drawtext draw it? Never a shaped script (Hindi, Urdu: drawtext cannot shape them) — and never words `drawable`
 *  empties. (CJK is drawn: resolveTextFont gives the font for it.) */
export const titleDrawable = (title: string): boolean => !needsShaping(title) && !!drawable(title);
/** The title OVER THE OPENING HOLD: in from 1.0 s, out by 4.8 s (the reference has its title over its first 4 s), only
 *  when the first shot is a wordless hold of 5 s or more. */
export const OPENING_TITLE = { from: 1.0, rise: 0.6, hold: 4.2, to: 4.8, minShot: 5 } as const;
export type OpeningTitle = { text: string; size: number };
/** Letters spaced, capitals: "T H E    N O T E" — a script written without spaces is drawn as it is. */
export function openingTitle(title: string, width: number, height: number): OpeningTitle | null {
  const t = drawable(title);
  if (!t) return null;
  const wide = hasWide(t);
  const spaced = wide ? t : t.toUpperCase().split(" ").map((w) => Array.from(w).join(" ")).join("    ");
  const s = Math.min(width, height) / 1080;
  const room = width * 0.86;
  for (const text of wide ? [t] : [spaced, t.toUpperCase()]) {
    const size = Math.floor(Math.min(44 * s, room / (textWidth(text) * 0.62)));
    if (size >= 26 * s) return { text, size };
  }
  return null;
}
const drawText = (s: string): string => String(s || "").replace(/\\/g, "").replace(/'/g, "’").replace(/:/g, "\\:");
export function openingTitleFilter(t: OpeningTitle, font: string): string {
  const { from, rise, hold, to } = OPENING_TITLE;
  const alpha = `if(lt(t,${from}),0,if(lt(t,${from + rise}),(t-${from})/${rise},if(lt(t,${hold}),1,if(lt(t,${to}),(${to}-t)/${(to - hold).toFixed(1)},0))))`;
  return `drawtext=expansion=none:fontfile='${ffPath(font)}':text='${drawText(t.text)}':fontsize=${t.size}:fontcolor=white:shadowcolor=black@0.6:shadowx=0:shadowy=2:x=(w-text_w)/2:y=(h-text_h)/2:alpha='${alpha}'`;
}
/** THE END CARD: black, the gold rule, the billing in gold, the title in white — the poster's own type and words
 *  (story-poster.ts → posterLayout), faded in after the blackout and out at the end. 3.5 s; 2.5 s for a film of 30 s or
 *  less. A whole number of frames at 30 and at 24. */
export type EndCard = { seconds: number; lines: string[]; size: number; cast: string; castSize: number; episode?: string; fadeIn: number; fadeOut: number };
export function endCard(o: { title: string; billing: ReadonlyArray<string>; width: number; height: number; filmSeconds: number }): EndCard | null {
  const layout = posterLayout({ title: o.title, cast: o.billing });
  if (!layout || !layout.lines.length) return null;
  const s = Math.min(o.width, o.height) / 1080;
  const room = o.width * 0.86;
  // (the poster's words, broken for the CARD's width — the poster breaks them for 800 px, and a 16:9 card set "The Note"
  //  over "Under Nine" with room for both on one line; an episode's own line, as the poster bills it, in gold beneath)
  const lines = posterLines(posterTitle(o.title).title, Math.max(8, Math.floor(room / (72 * s * 0.62))));
  const title = lines.length ? lines : layout.lines;
  const widest = Math.max(...title.map((l) => textWidth(l)), 1);
  const size = Math.floor(Math.min(72 * s, room / (widest * 0.62)));
  const castSize = Math.floor(Math.min(30 * s, room / (Math.max(1, textWidth(layout.cast)) * 0.62)));
  const seconds = o.filmSeconds <= 30 ? 2.5 : 3.5;
  return { seconds, lines: title, size, cast: layout.cast, castSize, ...(layout.episode ? { episode: [layout.episode, layout.episode2 || ""].filter(Boolean).join(" ") } : {}), fadeIn: 0.6, fadeOut: seconds - 0.6 };
}
/** The end card as a filter source (outputs [outL]): `fps` = the film's frame rate. */
export function endCardGraph(c: EndCard, o: { font: string; width: number; height: number; fps: number; outL: string }): string {
  const W = o.width, H = o.height, s = Math.min(W, H) / 1080;
  const ruleW = Math.round(72 * s), ruleH = Math.max(2, Math.round(5 * s));
  const lineH = Math.round(c.size * 1.15);
  const block = ruleH + Math.round(21 * s) + (c.cast ? c.castSize + Math.round(22 * s) : 0) + lineH * c.lines.length + (c.episode ? Math.round(14 * s) + c.castSize : 0);
  let y = Math.round((H - block) / 2);
  const f = ffPath(o.font);
  const parts = [`color=c=black:s=${W}x${H}:r=${o.fps}:d=${c.seconds}`, "format=yuv420p", `drawbox=x=${Math.round((W - ruleW) / 2)}:y=${y}:w=${ruleW}:h=${ruleH}:color=${FINISH_GOLD}@1:t=fill`];
  y += ruleH + Math.round(21 * s);
  const text = (str: string, size: number, color: string, at: number) => `drawtext=expansion=none:fontfile='${f}':text='${drawText(str)}':fontsize=${size}:fontcolor=${color}:x=(w-text_w)/2:y=${at}`;
  if (c.cast) { parts.push(text(c.cast, c.castSize, FINISH_GOLD, y)); y += c.castSize + Math.round(22 * s); }
  c.lines.forEach((ln, i) => parts.push(text(ln, c.size, "white", y + i * lineH)));
  if (c.episode) parts.push(text(c.episode, c.castSize, FINISH_GOLD, y + c.lines.length * lineH + Math.round(14 * s)));
  parts.push(`fade=t=in:st=${c.fadeIn}:d=0.5`, `fade=t=out:st=${c.fadeOut}:d=0.5`);
  return `${parts.join(",")}[${o.outL}]`;
}

/* ───────────────────────── SPLIT EDITS (FILM_SPLIT) ───────────────────────── */

/** A split at a straight cut `at` (s): `frames` > 0 is a J-cut (the outgoing sound loses its last frames, the incoming
 *  picture its first — its sound is heard before it is seen); < 0 an L-cut (the outgoing picture loses its last frames,
 *  the incoming sound its first — the outgoing sound runs on over it). Lips stay in sync; picture and sound each lose
 *  the same frames, so they stay one length. */
export type SplitCut = { at: number; frames: number };
/** At most half a second, in steps of five frames (a whole number of frames at 30 and at 24). */
export const SPLIT_MAX = 15;
export const SPLIT_STEP = 5;
const stepDown = (frames: number): number => Math.min(SPLIT_MAX, Math.floor(Math.max(0, frames) / SPLIT_STEP) * SPLIT_STEP);
/** WHERE SOUND MAY CROSS A CUT — only where no face can give the offset away (the eighth film: 0 of its 10 cuts did):
 *  an L-cut into an insert or into the reveal (nobody's lips there), a J-cut out of an insert into a spoken shot. Never
 *  more than the quiet allows: a J takes the outgoing shot's last frames of sound, which must say nothing; an L the
 *  incoming shot's first. (J into a spoken shot from one where that speaker is not seen needs who each shot shows —
 *  film-dialogue's own knowledge — and is not made here.) */
export function splitPlan(cuts: ReadonlyArray<{ at: number; out: ShotKind; into: ShotKind; quietBefore: number; quietAfter: number }>): SplitCut[] {
  const out: SplitCut[] = [];
  for (const c of cuts) {
    if (c.into === "insert" || c.into === "reveal") {
      const m = stepDown((c.quietAfter - 0.1) * FILM_FPS);
      if (m >= SPLIT_STEP) out.push({ at: c.at, frames: -m });
    } else if (c.out === "insert" && c.into === "spoken") {
      const j = stepDown((c.quietBefore - 0.1) * FILM_FPS);
      if (j >= SPLIT_STEP) out.push({ at: c.at, frames: j });
    }
  }
  return out;
}
export type ShotKind = "insert" | "reveal" | "spoken" | "wordless";
export function shotKind(s: FilmShape, i: number): ShotKind {
  const sh = s.shots[i] || { place: 0 };
  if (sh.beat === "insert") return "insert";
  if (i === s.starts.length - 1 && revealAt(s) != null) return "reveal";
  return sh.wordless ? "wordless" : "spoken";
}
/** The film after its splits: which spans of its picture and of its sound are kept (s), how much was taken, and where a
 *  moment of the picture lands now (`moved`: a cut lands where its new picture begins). Every edge on the picture's own
 *  frame grid (`fps`: a cut at 39.9 s is no frame of a 24 fps picture — each span would round on its own, and the
 *  picture drift from the sound by a frame a span); a split is a whole number of frames at 30 and at 24. */
export function splitSegments(seconds: number, splits: ReadonlyArray<SplitCut>, fps: number = FILM_FPS): { video: Array<[number, number]>; audio: Array<[number, number]>; removed: number; moved: (t: number) => number } {
  const cuts = [...splits].filter((c) => c.frames !== 0).map((c) => ({ at: Math.round(c.at * fps) / fps, frames: c.frames })).sort((a, b) => a.at - b.at);
  const video: Array<[number, number]> = [], audio: Array<[number, number]> = [];
  let v0 = 0, a0 = 0, removed = 0;
  for (const c of cuts) {
    const x = Math.abs(c.frames) / FILM_FPS;
    if (c.frames > 0) { video.push([v0, c.at]); v0 = c.at + x; audio.push([a0, c.at - x]); a0 = c.at; }
    else { video.push([v0, c.at - x]); v0 = c.at; audio.push([a0, c.at]); a0 = c.at + x; }
    removed += x;
  }
  video.push([v0, seconds]); audio.push([a0, seconds]);
  const moved = (t: number): number => {
    let off = 0;
    for (const [a, b] of video) { if (t < a) return off; if (t < b) return off + (t - a); off += b - a; }
    return off;
  };
  return { video, audio, removed, moved };
}

/* ───────────────────────── THE PICTURE PASS (one encode) ───────────────────────── */

/** EVERYTHING THE FINISH DOES TO THE PICTURE, in one encode: 24p (the engine's own frames: `decimate` drops the one in
 *  five that fps=30 repeated — never interpolation), the splits, the grade, the opening title, the end card. The sound
 *  is cut with the picture where it must be (splits; the card's silence), else copied. Never grain, burns, letterbox
 *  or sharpening. */
export function picturePassArgs(o: {
  input: string; output: string; seconds: number; width: number; height: number;
  fps24?: boolean; splits?: ReadonlyArray<SplitCut>;
  grade?: { cube: string; level: GradeLevel; halation: boolean } | null;
  opening?: OpeningTitle | null; card?: EndCard | null; font?: string;
}): string[] {
  const fps = o.fps24 ? 24 : FILM_FPS;
  const seg = splitSegments(o.seconds, o.splits || [], fps);
  const cutting = seg.video.length > 1;
  const g: string[] = [];
  let v = "0:v";
  if (o.fps24) { g.push(`[${v}]decimate=cycle=5[d24]`); v = "d24"; }
  if (cutting) {
    g.push(`[${v}]split=${seg.video.length}${seg.video.map((_, k) => `[vs${k}]`).join("")}`);
    seg.video.forEach(([a, b], k) => g.push(`[vs${k}]trim=start=${a.toFixed(6)}:end=${b.toFixed(6)},setpts=PTS-STARTPTS[vp${k}]`));
    g.push(`${seg.video.map((_, k) => `[vp${k}]`).join("")}concat=n=${seg.video.length}:v=1:a=0[vcut]`);
    v = "vcut";
  }
  if (o.grade) { g.push(gradeGraph(v, "vg", { ...o.grade, width: o.width, height: o.height })); v = "vg"; }
  if (o.opening && o.font) { g.push(`[${v}]${openingTitleFilter(o.opening, o.font)}[vt]`); v = "vt"; }
  if (o.card && o.font) {
    g.push(endCardGraph(o.card, { font: o.font, width: o.width, height: o.height, fps, outL: "vcard" }));
    g.push(`[${v}]format=yuv420p,setsar=1[vf]`, `[vf][vcard]concat=n=2:v=1:a=0[vc]`); v = "vc";
  }
  // (a graded film SAYS BT.709 — on its frames too: ffmpeg 8 writes the frames' own tags over the encoder's options)
  g.push(`[${v}]format=yuv420p${o.grade ? `,${COLOR_FRAMES}` : ""}[v]`);
  const sound = cutting || !!(o.card && o.font);
  if (sound) {
    let a = "0:a";
    if (cutting) {
      g.push(`[${a}]asplit=${seg.audio.length}${seg.audio.map((_, k) => `[as${k}]`).join("")}`);
      seg.audio.forEach(([x, y], k) => {
        const fades = [k > 0 ? "afade=t=in:d=0.012" : "", k < seg.audio.length - 1 ? `afade=t=out:st=${(y - x - 0.012).toFixed(6)}:d=0.012` : ""].filter(Boolean);
        g.push(`[as${k}]atrim=start=${x.toFixed(6)}:end=${y.toFixed(6)},asetpts=PTS-STARTPTS${fades.length ? `,${fades.join(",")}` : ""}[ap${k}]`);
      });
      g.push(`${seg.audio.map((_, k) => `[ap${k}]`).join("")}concat=n=${seg.audio.length}:v=0:a=1[acut]`);
      a = "acut";
    }
    if (o.card && o.font) {
      g.push(`[${a}]aresample=44100,aformat=sample_rates=44100:channel_layouts=stereo[af]`, `anullsrc=r=44100:cl=stereo,atrim=end=${o.card.seconds}[asil]`, `[af][asil]concat=n=2:v=0:a=1[acard]`);
      a = "acard";
    }
    g.push(`[${a}]anull[a]`);
  }
  return ["-y", "-i", o.input, "-filter_complex", g.join(";"), "-map", "[v]", ...(sound ? ["-map", "[a]"] : ["-map", "0:a?"]),
    "-threads", "2", ...FINISH_VIDEO, ...(o.grade ? COLOR_TAGS : []),
    ...(sound ? ["-c:a", "aac", "-b:a", "192k"] : ["-c:a", "copy"]), "-movflags", "+faststart", o.output];
}
/** The longest film whose picture is finished in one encode (s). The runner stops any encode at ten minutes
 *  (ugc-ad-pipeline.server.ts → runFfmpeg) — why a long film is joined in parts; the eighth film's 75 s took 80 s to
 *  encode again on a quiet machine (edit-titles.md) and about four minutes on a busy one. A longer film keeps its
 *  picture as joined (its sound is still finished). */
export const PICTURE_PASS_MAX_SECONDS = 120;
/** A pass the runner STOPPED at its ten minutes (ugc-ad-pipeline.server.ts → runFfmpeg: status −1, "killed after") is
 *  not run again without the look: a second ten minutes would come out no faster. */
export const timedOut = (r: { status: number; stderr?: string }): boolean => r.status === -1 && /killed after/i.test(String(r.stderr || ""));
/** 24p KEEPS THE ENGINE'S OWN FRAMES (decimate=cycle=5 drops the one in five that the join's fps=30 repeated) — only
 *  true when every clip WAS 24 frames a second. A clip made at 25 or 30 (another engine, an avatar shot) would lose a
 *  real frame in five, so then the film stays at 30. `rates` = each clip's own frame rate (null: could not be read). */
export const allAt24 = (rates: ReadonlyArray<number | null | undefined>): boolean =>
  rates.length > 0 && rates.every((r) => r != null && Number.isFinite(r) && Math.abs(r - 24) < 0.05);
/** A frame rate as ffprobe says it ("24/1", "24000/1001"). */
export function rateOf(s: string | null | undefined): number | null {
  const [n, d] = String(s || "").trim().split("/").map(Number);
  const r = d ? n / d : n;
  return Number.isFinite(r) && r > 0 ? r : null;
}
/** How long the film is after the picture pass (s). */
export const pictureSeconds = (seconds: number, splits: ReadonlyArray<SplitCut>, card: EndCard | null | undefined): number =>
  seconds - splitSegments(seconds, splits).removed + (card ? card.seconds : 0);

/* ───────────────────────── THE SOUND PASS (FILM_BED, FILM_SCORE) ───────────────────────── */

/** The layers' levels were set (finishing/proto/mix.sh) against the eighth film's own loudness: every layer is moved by
 *  the film's own difference from it, so the bed and the score sit at a FIXED distance under the dialogue however loud
 *  the video model spoke (today's per-shot tone gets about +9.4 dB of levelling, sound.md). */
export const LAYER_REF_LUFS = -16.1;
/** The master: a score → −14 LUFS (never louder: it crushes the silences that make the dread); a bed alone → the
 *  catalogue's −16 (film-loudness.server.ts). Both through a −2.5 dBFS sample limiter, so the delivered AAC is under the
 *  −1.5 dBTP the code asks for (the eighth film measured −1.0; at the study's −2 dBFS the all-together film came out at
 *  −1.4 dBTP after its AAC encode). */
export const SCORE_LUFS = -14;
export const BED_LUFS = -16;
export const MASTER_LIMIT = 0.75;
/** A master this far under its target is made once more with the shortfall added (the limiter took it). */
export const MASTER_SHORT = 0.3;
/** The most the master ever lifts a mix (dB) — levelFilm's own most (narrated-core.ts → levelGain): a quiet film is not
 *  dragged to the target through its noise floor and the limiter; it is left under it. */
export const MASTER_GAIN_MAX = 12;
export const SOUND_RATE = 44100;
const BED_LEAD = 0.4;
/** The bed of one place, as a filter chain from nothing to [outL]: decorrelated stereo pink air shaped to the kind of
 *  place, its hum, in `lead` s before its cut and out `lead` s after the next (finishing/proto/layers.sh, steps 1–2). */
/*  (THE OVERFIT AUDIT, 2026-12-06 — §3.12. The owner: "we plan to have millions of films made with all realms of generations and
 *   requests". The 120 Hz light hum is the hospital ward's — wrong for a candlelit fantasy hall, a car or a sunny kitchen. `hum`:
 *   only then is it laid under the air; soundMixArgs passes the SCORE's flag — a horror or thriller film that ends on its button.) */
function bedChain(o: { kind: PlaceKind; from: number; to: number; last: boolean; end: number; total: number; nth: number; offsetDb: number; outL: string; hum?: boolean }): string {
  const R = SOUND_RATE;
  const start = o.from > 0 ? Math.max(0, o.from - BED_LEAD) : 0;
  const stop = o.last ? o.end : Math.min(o.total, o.to + BED_LEAD + 0.2);
  const d = Math.max(0.1, stop - start).toFixed(3);
  const seeds = { hall: [11, 29], room: [41, 53], outdoor: [61, 67] }[o.kind].map((s) => s + 100 * o.nth);
  const air = o.kind === "hall"
    ? `highpass=f=80,lowpass=f=6000,equalizer=f=300:t=q:w=1:g=-4,volume=${(-13 + o.offsetDb).toFixed(2)}dB`
    : o.kind === "room"
      ? `highpass=f=70,lowpass=f=2500,volume=${(-14.5 + o.offsetDb).toFixed(2)}dB`
      : `highpass=f=120,lowpass=f=3500,tremolo=f=0.11:d=0.35,volume=${(-15 + o.offsetDb).toFixed(2)}dB`;
  const hum = !o.hum ? "" : o.kind === "hall"
    ? `aevalsrc=exprs='0.020*sin(2*PI*120*t)+0.011*sin(2*PI*240*t)+0.008*sin(2*PI*360*t)+0.005*sin(2*PI*480*t)+0.003*sin(2*PI*600*t)+0.002*sin(2*PI*840*t)|0.014*sin(2*PI*120*t)+0.008*sin(2*PI*240*t)+0.006*sin(2*PI*360*t)+0.004*sin(2*PI*480*t)+0.002*sin(2*PI*600*t)+0.0015*sin(2*PI*840*t)':s=${R}:d=${d},volume=${(-13 + o.offsetDb).toFixed(2)}dB`
    : o.kind === "room"
      ? `aevalsrc=exprs='0.010*sin(2*PI*120*t)+0.004*sin(2*PI*240*t)|0.010*sin(2*PI*120*t)+0.004*sin(2*PI*240*t)':s=${R}:d=${d},volume=${(-14.5 + o.offsetDb).toFixed(2)}dB`
      : "";
  const L = o.outL;
  const fades = [
    start > 0 ? `afade=t=in:d=${BED_LEAD}` : "",
    o.last ? `afade=t=out:st=${Math.max(0, stop - start - (o.end < o.total ? 0.005 : 0.3)).toFixed(3)}:d=${o.end < o.total ? 0.005 : 0.3}` : `afade=t=out:st=${(o.to - start).toFixed(3)}:d=${BED_LEAD}`,
    start > 0 ? `adelay=${Math.round(start * 1000)}:all=1` : "",
    `apad=whole_dur=${o.total.toFixed(3)}`,
  ].filter(Boolean).join(",");
  const parts = [
    `anoisesrc=c=pink:r=${R}:a=0.25:seed=${seeds[0]}:d=${d}[${L}l]`,
    `anoisesrc=c=pink:r=${R}:a=0.25:seed=${seeds[1]}:d=${d}[${L}r]`,
    `[${L}l][${L}r]join=inputs=2:channel_layout=stereo,${air}[${L}air]`,
  ];
  if (hum) parts.push(`${hum}[${L}hum]`, `[${L}air][${L}hum]amix=inputs=2:normalize=0,${fades}[${L}]`);
  else parts.push(`[${L}air]${fades}[${L}]`);
  return parts.join(";");
}
/** THE SCORE's layers (finishing/proto/layers.sh, steps 3–5): the drone (two beating low A's, a fifth, a slow minor
 *  second a phone can play), flat until the reveal, then rising 10 dB into the blackout, where it is cut dead; a hit on
 *  the reveal cut; a breaker's clunk as the lights go out. One hit — never a sting on every cut. At the levels of the
 *  layers the study MEASURED and the owner is shown (proto/*.wav: drone −14 dB, hit −4 dB, clunk −3 dB — not mix.sh's
 *  defaults of −10 / −1, which play 3–4 dB hotter). */
export const SCORE_DB = { drone: -14, hit: -4, clunk: -3 } as const;
function scoreChains(o: { end: number; total: number; revealAt: number | null; blackout: boolean; offsetDb: number }): { chains: string[]; labels: string[]; drone: string } {
  const R = SOUND_RATE, D = o.end.toFixed(3);
  const swell = o.revealAt != null && o.revealAt < o.end ? `,volume='if(lt(t,${o.revealAt.toFixed(3)}),1,1+2.16*(t-${o.revealAt.toFixed(3)})/(${D}-${o.revealAt.toFixed(3)}))':eval=frame` : "";
  const cut = o.blackout ? `afade=t=out:st=${(o.end - 0.005).toFixed(3)}:d=0.005` : `afade=t=out:st=${Math.max(0, o.end - 1).toFixed(3)}:d=1`;
  const chains = [
    `aevalsrc=exprs='0.05*sin(2*PI*55*t)+0.05*sin(2*PI*55.35*t)+0.02*sin(2*PI*82.4*t)+0.010*sin(2*PI*233.08*t)*(0.6+0.4*sin(2*PI*0.13*t))+0.007*sin(2*PI*246.94*t)*(0.6+0.4*sin(2*PI*0.09*t+1))|0.05*sin(2*PI*55*t+0.7)+0.05*sin(2*PI*55.2*t)+0.02*sin(2*PI*82.4*t+1.3)+0.010*sin(2*PI*233.08*t+0.4)*(0.6+0.4*sin(2*PI*0.11*t+2))+0.007*sin(2*PI*246.94*t)*(0.6+0.4*sin(2*PI*0.07*t))':s=${R}:d=${D}[dt]`,
    `anoisesrc=c=white:r=${R}:a=0.05:seed=7:d=${D},bandpass=f=900:width_type=q:w=1.2,tremolo=f=0.17:d=0.6,aformat=channel_layouts=stereo[db]`,
    `[dt][db]amix=inputs=2:normalize=0,volume=${(SCORE_DB.drone + o.offsetDb).toFixed(2)}dB${swell},afade=t=in:d=3,${cut},apad=whole_dur=${o.total.toFixed(3)}[drone]`,
  ];
  const labels: string[] = [];
  if (o.revealAt != null) {
    chains.push(
      `aevalsrc=exprs='0.55*exp(-2.2*t)*sin(2*PI*(40+35*exp(-7*t))*t)+0.05*exp(-1.6*t)*(sin(2*PI*466.2*t)+sin(2*PI*493.9*t)+sin(2*PI*523.3*t))':s=${R}:d=3,aformat=channel_layouts=stereo[hh]`,
      `anoisesrc=c=brown:r=${R}:a=0.6:seed=3:d=0.12,lowpass=f=900,afade=t=out:d=0.12,aformat=channel_layouts=stereo[hn]`,
      `[hh][hn]amix=inputs=2:normalize=0,volume=${(SCORE_DB.hit + o.offsetDb).toFixed(2)}dB,adelay=${Math.round(o.revealAt * 1000)}:all=1,apad=whole_dur=${o.total.toFixed(3)}[hit]`,
    );
    labels.push("hit");
  }
  if (o.blackout) {
    chains.push(`aevalsrc=exprs='0.5*exp(-38*t)*sin(2*PI*95*t)+0.25*exp(-90*t)*sin(2*PI*1700*t)':s=${R}:d=0.35,aformat=channel_layouts=stereo,volume=${(SCORE_DB.clunk + o.offsetDb).toFixed(2)}dB,adelay=${Math.round(o.end * 1000)}:all=1,apad=whole_dur=${o.total.toFixed(3)}[clunk]`);
    labels.push("clunk");
  }
  return { chains, labels, drone: "drone" };
}
/** The dialogue's own gentle compressor (with the score: the eighth film's line spread 5.8 → 2.9 LU) and the drone's
 *  duck, keyed off the film's own sound above 700 Hz so its low room tone never trips it (finishing/proto/mix.sh). */
export const DIALOGUE_COMP = "acompressor=threshold=-17dB:ratio=2.5:attack=10:release=220:knee=4";
export const DRONE_DUCK = "sidechaincompress=threshold=0.02:ratio=10:attack=15:release=650:knee=3";
/** THE SOUND PASS, mixed to a WAV (`output`) for the master to measure: the film's own sound with the beds (FILM_BED)
 *  and the score (FILM_SCORE) under it. `seconds` = the film's length; `end` = where the beds and the score stop (the
 *  blackout, or the end of the picture before an end card); `offsetDb` = the film's loudness less LAYER_REF_LUFS. */
export function soundMixArgs(o: {
  input: string; output: string; seconds: number; end: number; offsetDb: number;
  bed: boolean; spans: ReadonlyArray<{ from: number; to: number; kind: PlaceKind }>;
  score: boolean; revealAt: number | null; blackout: boolean;
}): string[] {
  const g: string[] = [];
  const mix: string[] = ["film"];
  if (o.score) g.push(`[0:a]aresample=${SOUND_RATE},asplit=2[f0][k]`, `[f0]${DIALOGUE_COMP}[film]`, `[k]highpass=f=700,highpass=f=700,volume=6dB[key]`);
  else g.push(`[0:a]aresample=${SOUND_RATE}[film]`);
  if (o.bed) {
    const nth: Record<PlaceKind, number> = { hall: 0, room: 0, outdoor: 0 };
    const spans = o.spans.filter((s) => s.from < o.end);
    spans.forEach((s, k) => {
      // (§3.12 — the light hum only under a score: a horror or thriller film with its button; every other bed is the air alone)
      g.push(bedChain({ kind: s.kind, from: s.from, to: Math.min(s.to, o.end), last: k === spans.length - 1, end: o.end, total: o.seconds, nth: nth[s.kind]++, offsetDb: o.offsetDb, outL: `bed${k}`, hum: o.score }));
      mix.push(`bed${k}`);
    });
  }
  if (o.score) {
    const sc = scoreChains({ end: o.end, total: o.seconds, revealAt: o.revealAt, blackout: o.blackout, offsetDb: o.offsetDb });
    g.push(...sc.chains, `[drone][key]${DRONE_DUCK}[ducked]`);
    mix.push("ducked", ...sc.labels);
  }
  g.push(`${mix.map((l) => `[${l}]`).join("")}amix=inputs=${mix.length}:normalize=0:duration=first[mix]`);
  return ["-y", "-i", o.input, "-filter_complex", g.join(";"), "-map", "[mix]", "-c:a", "pcm_s24le", o.output];
}
/** A file's integrated loudness (ebur128's summary), measured. */
export const loudnessArgs = (file: string): string[] => ["-nostats", "-i", file, "-vn", "-af", "ebur128=peak=true", "-f", "null", "-"];
export function integratedOf(log: string): number | null {
  const all = [...String(log || "").matchAll(/^\s*I:\s*(-?[\d.]+)\s*LUFS/gm)];
  const v = all.length ? Number(all[all.length - 1][1]) : NaN;
  return Number.isFinite(v) ? v : null;
}
/** THE MASTER: one gain for the whole mix, the −2.5 dBFS limiter, the picture copied as it is. */
export function masterArgs(o: { video: string; mix: string; output: string; gainDb: number }): string[] {
  return ["-y", "-i", o.video, "-i", o.mix, "-map", "0:v", "-map", "1:a", "-c:v", "copy",
    "-af", `volume=${o.gainDb.toFixed(2)}dB,alimiter=limit=${MASTER_LIMIT}:attack=1:release=60:level=disabled,aresample=${SOUND_RATE}`,
    "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", o.output];
}
