/* THE FINISH, RUN (film-finish.ts says what each part is and why; this runs ffmpeg and checks what comes out).
 *
 *   finishFilm      after the join and the loudness, in the render (film-dialogue.server.ts → generateTestMovie) AND in
 *                   the editor's re-cut (film-edit.server.ts → finishCut): the picture pass (24p, splits, grade, titles,
 *                   end card — one encode), then the sound pass (beds, score, master — the picture copied). What it was
 *                   finished with is the film's meta.finish, so a trim or a re-roll is finished the same way.
 *   guardTakeCut    in the render's shot loop, after the trim and before the last frame is handed on: a take's own cut
 *                   within a second of either end is cut off (FILM_CUT_GUARD).
 *   pauseCutJumps   in collapseInteriorPause: true = do not make this pause cut, the picture would jump (FILM_CUT_GUARD).
 *   roomToneArgsFor the room tone the render lays under a shot: to its picture (FILM_TONE_FULL), or as before.
 *
 * NEVER A FAILED FILM: every pass is checked (picture and sound one length, the length expected — acted-staging.ts →
 * joinCheck) and a pass that fails or does not check out leaves the film exactly as it was; a grade that fails is tried
 * once more without it (not when the runner stopped it at its ten minutes); a .cube that cannot be written means no
 * grade. Nothing here throws to its caller.
 *
 * Its ffmpeg runner and probes are the app's own (ugc-ad-pipeline.server.ts → runFfmpeg: the one-encode-at-a-time turn,
 * the thread cap; film-join.server.ts → the picture's own length), loaded when first needed — or handed in (`deps`),
 * which is how tests/film-finish-run.test.ts runs every pass on a film of its own under node. */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { roomToneArgs } from "./acted-grammar.ts";
import { FILM_FPS, joinCheck, type SeamKind } from "./acted-staging.ts";
import { cutsAt, framesOf } from "./take.ts";
import {
  BED_LUFS, GRADES, JUMP_CUT_SCORE, LAYER_REF_LUFS, MASTER_GAIN_MAX, MASTER_SHORT, OPENING_TITLE, PICTURE_PASS_MAX_SECONDS, SCORE_LUFS,
  allAt24, blackoutAt, brightnessJumps, cubeName, cutGuardOn, endCard, finishActive, frameYArgs, guardCuts, integratedOf,
  loudnessArgs, masterArgs, nightCube, openingTitle, pictureSeconds, picturePassArgs, placeSpans, quietAfter, quietBefore,
  rateOf, revealAt, roomToneFor, seamLookArgs, seamScore, shapeOf, shotKind, soundMixArgs, speechIn, speechLevels, speechLift,
  speechMask, speechPcmArgs, splitPlan, splitSegments, straightCuts, takeCutTrim, takeLookArgs, takeTrimArgs, timedOut,
  toneFullOn, yOf,
  type EndCard, type FinishedFilm, type GradeLevel, type OpeningTitle, type SplitCut,
} from "./film-finish.ts";

export { filmFinishFor, finishOf, roomToneFor } from "./film-finish.ts";

/** What the finish needs from the outside world. */
export type FinishDeps = {
  run: (args: string[]) => Promise<{ status: number; stderr: string }>;
  /** a file's picture and sound lengths (s) — film-join.server.ts → streamSeconds */
  streams: (file: string) => { video: number | null; audio: number | null };
  /** a clip's length in frames at FILM_FPS, read off its picture — film-join.server.ts → pictureFrames */
  pictureFrames: (file: string) => number;
  /** a file's picture size */
  size: (file: string) => { width: number; height: number } | null;
  /** a clip's own frame rate (null: cannot be read) — 24p is made only when every clip was 24; none given, no 24p */
  rate?: (file: string) => number | null;
  /** a font file that can draw these words (throws when none can) — ugc-ad-pipeline.server.ts → resolveTextFont */
  font: (text: string) => Promise<string>;
  /** where the grade's .cube is kept */
  dir: string;
};

let server: Promise<FinishDeps> | null = null;
function serverDeps(): Promise<FinishDeps> {
  if (!server) {
    server = (async () => {
      const ugc = await import("./ugc-ad-pipeline.server");
      const join = await import("./film-join.server");
      const { spawnSync } = await import("node:child_process");
      const probe = (file: string, entries: string): string => {
        try { return String(spawnSync(ugc.ffprobeBin(), ["-v", "error", "-select_streams", "v:0", "-show_entries", entries, "-of", "csv=p=0:s=x", file], { encoding: "utf8", timeout: 15_000 }).stdout || "").trim(); } catch { return ""; }
      };
      const size = (file: string) => {
        const [w, h] = probe(file, "stream=width,height").split("x").map(Number);
        return w > 0 && h > 0 ? { width: w, height: h } : null;
      };
      const rate = (file: string) => rateOf(probe(file, "stream=r_frame_rate"));
      return { run: ugc.runFfmpeg, streams: join.streamSeconds, pictureFrames: join.pictureFrames, size, rate, font: ugc.resolveTextFont, dir: path.join(process.cwd(), "data", "film-grade") };
    })().catch((e) => { server = null; throw e; });
  }
  return server;
}

const msg = (e: unknown): string => (e instanceof Error ? e.message : String(e)).slice(0, 160);
const scratch = (ext: string): string => path.join(os.tmpdir(), `finish-${Date.now()}-${crypto.randomBytes(5).toString("hex")}${ext}`);
/** A file beside `file` (one dot — /renders serves nothing else). */
const beside = (file: string, tag: string, ext = ".mp4"): string => `${file.replace(/\.[a-z0-9]+$/i, "")}-${tag}${ext}`;
const rm = (...files: string[]) => { for (const f of files) { try { fs.rmSync(f, { force: true }); } catch { /* best effort */ } } };
const s1 = (t: number) => t.toFixed(1);
const s2 = (t: number) => t.toFixed(2);

/* ───────────────────────── THE ROOM TONE ───────────────────────── */

/** THE ROOM TONE THE RENDER LAYS UNDER A SHOT (film-dialogue's room-tone loop): to the clip's picture (FILM_TONE_FULL),
 *  or exactly acted-grammar.ts → roomToneArgs — when the switch is off (then nothing is even probed) and when the
 *  clip's picture cannot be read (the shot still gets its tone, the old way). */
export async function roomToneArgsFor(o: { input: string; output: string }, deps?: FinishDeps): Promise<string[]> {
  if (!toneFullOn()) return roomToneArgs({ input: o.input, output: o.output });
  try {
    const d = deps || await serverDeps();
    return roomToneFor({ input: o.input, output: o.output, seconds: d.pictureFrames(o.input) / FILM_FPS });
  } catch { return roomToneArgs({ input: o.input, output: o.output }); }
}

/* ───────────────────────── THE CUT GUARD ───────────────────────── */

/** A TAKE THAT CUTS AWAY INSIDE ITSELF near either end is cut to the side that holds the shot (film-finish.ts →
 *  takeCutTrim) — only at a real change of angle (GUARD_CUT_SCORE); never through a word (the take's speech band read as
 *  loud as levelling will make it — speechLift — and a take whose words cannot be read is KEPT); never the LAST shot's
 *  tail (`last`: where a film's last scare is, and its blackout); never a drawn or a sung film's take (`skip`: the guard
 *  was measured on photographed, spoken takes). `onHeadCut` is told when the head was cut off: the take no longer opens
 *  on the frame it was seeded from (film-dialogue then joins a shot that continued the one before by a straight cut, not
 *  the invisible dissolve). Returns the new clip, or the same one (nothing to trim, the guard off, anything that went
 *  wrong). */
export async function guardTakeCut(clip: string, o: { shot?: number; keepHead?: boolean; keepTail?: boolean; last?: boolean; skip?: boolean; onHeadCut?: () => void } = {}, deps?: FinishDeps): Promise<string> {
  if (!cutGuardOn() || o.skip) return clip;
  const log = scratch(".txt"), pcm = scratch(".pcm");
  let out = "";
  try {
    const d = deps || await serverDeps();
    const look = await d.run(takeLookArgs(clip, log));
    if (look.status !== 0 || !fs.existsSync(log)) return clip;
    const secs = d.streams(clip).video || 0;
    const frames = framesOf(fs.readFileSync(log, "utf8"));
    const plan = takeCutTrim({ cuts: guardCuts(cutsAt(frames), frames), seconds: secs, keepHead: o.keepHead, keepTail: o.keepTail || o.last });
    if (!plan) return clip;
    const tag = `[finish] shot ${o.shot ?? "?"}:`;
    const at = [plan.head, plan.tail].filter((t) => t != null).map((t) => `${s2(t!)} s`).join(" and ");
    // (NEVER THROUGH A WORD: what cannot be heard is taken for words — the take is kept)
    const lift = speechLift(integratedOf((await d.run(loudnessArgs(clip))).stderr));
    const read = lift != null && (await d.run(speechPcmArgs(clip, pcm))).status === 0 && fs.existsSync(pcm);
    if (lift == null || !read) { console.log(`${tag} the take cuts away inside itself at ${at} — KEPT: its words could not be read`); return clip; }
    const heard = speechMask(speechLevels(fs.readFileSync(pcm)), lift);
    const head = plan.head != null && !speechIn(heard, 0, plan.start) ? plan.head : null;
    const tail = plan.tail != null && !speechIn(heard, plan.end, secs) ? plan.tail : null;
    if (head == null && tail == null) { console.log(`${tag} the take cuts away inside itself at ${at} — KEPT: words are said across it`); return clip; }
    const start = head != null ? plan.start : 0, end = tail != null ? plan.end : secs;
    out = beside(clip, "cg");
    const r = await d.run(takeTrimArgs({ input: clip, output: out, start, end }));
    const got = fs.existsSync(out) ? d.streams(out) : { video: null, audio: null };
    if (r.status !== 0 || !got.video || Math.abs(got.video - (end - start)) > 0.1) { rm(out); return clip; }
    console.log(`${tag} the take cut away inside itself ${[head != null ? `${s2(head)} s from its start` : "", tail != null ? `${s2(secs - tail)} s before its end` : ""].filter(Boolean).join(" and ")} — trimmed to ${s2(start)}–${s2(end)} s`);
    if (head != null) { try { o.onHeadCut?.(); } catch { /* the caller's own bookkeeping */ } }
    return out;
  } catch (e) {
    if (out) rm(out);
    console.error(`[finish] the take was not looked at for its own cuts — kept as it is: ${msg(e)}`);
    return clip;
  } finally { rm(log, pcm); }
}

/** SHOULD THIS PAUSE CUT BE LEFT UNMADE? (collapseInteriorPause: `keep1` = the end of what is kept before the pause,
 *  `start2` = where the take picks up again.) True when the picture would jump more than PAUSE_JUMP_Y across it. False
 *  when the guard is off or the brightness cannot be read — the cut is made, as before. */
export async function pauseCutJumps(clip: string, keep1: number, start2: number, deps?: FinishDeps): Promise<boolean> {
  if (!cutGuardOn()) return false;
  try {
    const d = deps || await serverDeps();
    // (the last frame kept: 0.045 s before the cut is the frame before it at 24 and at 30 frames a second)
    const before = yOf((await d.run(frameYArgs(clip, Math.max(0, keep1 - 0.045)))).stderr);
    const after = yOf((await d.run(frameYArgs(clip, start2))).stderr);
    const jumps = brightnessJumps(before, after);
    if (jumps) console.log(`[finish] a pause cut (${s2(keep1)} → ${s2(start2)} s) NOT made: the picture would jump ${before!.toFixed(1)} → ${after!.toFixed(1)} Y`);
    return jumps;
  } catch { return false; }
}

/* ───────────────────────── THE GRADE'S FILE ───────────────────────── */

/** The .cube files this process has READ BACK and found to be exactly nightCube's (a stale or broken file of the same
 *  name is never trusted — it is written again). */
const cubesChecked = new Set<string>();
/** The night look's .cube on disk — written from film-finish.ts → nightCube the first time it is wanted, then kept. null
 *  when it cannot be had: no grade, never a failed film. */
export function gradeCube(level: GradeLevel, dir: string): string | null {
  const name = cubeName(level);
  let want: string | null = null;
  for (const d of [dir, path.join(os.tmpdir(), "film-grade")]) {
    try {
      const f = path.join(d, name);
      if (cubesChecked.has(f) && fs.existsSync(f)) return f;
      want = want ?? nightCube(GRADES[level].tint, GRADES[level].curve);
      const same = () => fs.existsSync(f) && fs.readFileSync(f, "utf8") === want;
      if (!same()) {
        fs.mkdirSync(d, { recursive: true });
        const tmp = `${f}.${crypto.randomBytes(4).toString("hex")}`;
        fs.writeFileSync(tmp, want, "utf8");
        fs.renameSync(tmp, f);
      }
      if (same()) { cubesChecked.add(f); return f; }
    } catch { /* the next place, or none */ }
  }
  return null;
}
/** A .cube a graded pass failed with is not trusted again: forgotten and removed — the next film writes it anew. */
export function forgetCube(file: string): void {
  cubesChecked.delete(file);
  rm(file);
}

/* ───────────────────────── THE FINISH ───────────────────────── */

export type FinishCut = {
  /** the clips the film was joined from, in order (the last one carries the button's blackout when its name ends -btn) */
  clips: ReadonlyArray<string>;
  /** which seams were dissolves of a new angle (reframe) and which straight cuts — as the join was told them */
  soft?: ReadonlySet<number>;
  hard?: ReadonlySet<number>;
  /** the film's length in frames as the join returned it (read off the film when not given) */
  frames?: number;
  /** the film is captioned after this, its cards timed by the shots' lengths — so no splits */
  captions?: boolean;
  /** log the jump cuts for the review list (the render; not a re-cut) */
  review?: boolean;
  /** the job's heartbeat (film-dialogue's `alive`): beaten before and after each pass — a picture pass can hold the one
   *  encode turn for minutes, and a job that writes nothing for 25 is handed back by the reaper (job-stall.ts) */
  beat?: () => unknown;
};

/** FINISH A JOINED, LEVELLED FILM in place. Returns its length in frames at FILM_FPS afterwards (an end card makes it
 *  longer, a split shorter) — the caller's own last measure of the film is made against it.
 *  `finished.finish` IS BROUGHT DOWN TO WHAT WAS APPLIED (each part on only when its pass came out whole; a film too
 *  long for one encode keeps no look) — what the render then keeps on the film as its meta.finish. */
export async function finishFilm(outPath: string, finished: FinishedFilm | null, cut: FinishCut, deps?: FinishDeps): Promise<number> {
  let frames = Math.round(Number(cut.frames) || 0);
  const review = !!cut.review && cutGuardOn();
  const active = !!finished && finishActive(finished.finish);
  if (!review && !active) return frames;
  const temps: string[] = [];
  const applied = { grade: null as GradeLevel | null, halation: false, titles: false, split: false, fps24: false, bed: false, score: false };
  const beat = async () => { try { await cut.beat?.(); } catch { /* a beat that fails is skipped */ } };
  try {
    const d = deps || await serverDeps();
    if (!(frames > 0)) frames = d.pictureFrames(outPath);
    const clipFrames = cut.clips.map((c) => d.pictureFrames(c));
    const seams: SeamKind[] = cut.clips.map((_, i) => (cut.hard?.has(i) ? "hard" : cut.soft?.has(i) ? "reframe" : "soft"));
    const lastClip = cut.clips[cut.clips.length - 1] || "";
    // (THE OVERFIT AUDIT, 2026-12-06 — §3.12. The owner: "we plan to have millions of films made with all realms of generations and
    //  requests". A dark LAST FRAME was read as the button's blackout in any film — a night-time scene of any genre that simply
    //  ends dark. Guessed from the picture only where the finish has a SCORE: a horror or thriller film with its button; a take
    //  named -btn is the blackout, as before.)
    const blackout = /-btn\.mp4$/i.test(lastClip) || (!!finished?.finish.score && (yOf((await d.run(frameYArgs(outPath, Math.max(0, frames / FILM_FPS - 0.3)))).stderr) ?? 99) <= 16.5);
    const shape = shapeOf({ frames: clipFrames, seams, filmFrames: frames, blackout, shots: finished?.shots || [] });

    // THE REVIEW LIST: a straight cut between two pictures of one set-up
    if (review) {
      for (const { i, at } of straightCuts(shape)) {
        const r = await d.run(seamLookArgs(outPath, at));
        const score = r.status === 0 ? seamScore(framesOf(r.stderr), at) : NaN;
        if (score < JUMP_CUT_SCORE) console.log(`[finish] a JUMP CUT at ${s2(at)} s (into shot ${i + 1}): scene ${score.toFixed(3)} — the two shots are one set-up; for the review list`);
      }
    }
    if (!active || !finished) return frames;
    const f = finished.finish;
    const size = d.size(outPath);
    if (!size) return frames;
    const { width, height } = size;

    // ── what the picture pass will do ── (nothing, for a film too long to encode again in one ffmpeg: the runner stops an
    //    encode at ten minutes, which is why a long film is joined in parts — its sound is still finished below)
    const picture = shape.seconds <= PICTURE_PASS_MAX_SECONDS;
    if (!picture && (f.grade || f.titles || f.fps24 || f.split)) console.log(`[finish] picture — left as joined: ${s1(shape.seconds)} s is longer than one encode is given (${PICTURE_PASS_MAX_SECONDS} s of film)`);
    // (24p keeps the engine's own frames — only when every clip WAS made at 24: film-finish.ts → allAt24)
    let fps24 = f.fps24 && picture;
    if (fps24) {
      const rates = cut.clips.map((c) => { try { return d.rate ? d.rate(c) : null; } catch { return null; } });
      if (!allAt24(rates)) { fps24 = false; console.log(`[finish] 24 fps — none: not every shot was made at 24 (${rates.map((r) => (r == null ? "?" : r.toFixed(2))).join(", ")}) — the film stays at ${FILM_FPS}`); }
    }
    let splits: SplitCut[] = [];
    let splitLooked = false;
    if (!picture) { /* no picture pass */ }
    else if (f.split && cut.captions) console.log("[finish] split — none: the film is captioned, and its cards are timed by the shots");
    else if (f.split) {
      const pcm = scratch(".pcm"); temps.push(pcm);
      const heard = (await d.run(speechPcmArgs(outPath, pcm))).status === 0 && fs.existsSync(pcm) ? speechMask(speechLevels(fs.readFileSync(pcm))) : null;
      if (heard) { splits = splitPlan(straightCuts(shape).map(({ i, at }) => ({ at, out: shotKind(shape, i - 1), into: shotKind(shape, i), quietBefore: quietBefore(heard, at), quietAfter: quietAfter(heard, at) }))); splitLooked = true; }
    }
    let opening: OpeningTitle | null = null, card: EndCard | null = null, font = "";
    if (f.titles && picture) {
      const firstLen = (shape.starts[1] ?? shape.seconds) - shape.starts[0];
      opening = shape.shots[0]?.wordless && firstLen >= OPENING_TITLE.minShot ? openingTitle(f.title, width, height) : null;
      card = endCard({ title: f.title, billing: f.billing, width, height, filmSeconds: shape.seconds });
      try { font = await d.font([f.title, ...f.billing].join(" ")); } catch (e) { console.log(`[finish] titles — none: ${msg(e)}`); opening = null; card = null; }
    }
    const cube = f.grade && picture ? gradeCube(f.grade, d.dir) : null;
    if (f.grade && picture && !cube) console.error("[finish] look — none: its .cube could not be written");

    // ── THE PICTURE PASS ──
    let moved = (t: number) => t;
    let endsAt = shape.seconds;
    if (cube || opening || card || fps24 || splits.length) {
      const out = beside(outPath, "finp"); temps.push(out);
      const expect = pictureSeconds(shape.seconds, splits, card);
      let stopped = false;
      const pass = async (grade: boolean): Promise<boolean> => {
        rm(out);
        await beat();
        const r = await d.run(picturePassArgs({ input: outPath, output: out, seconds: shape.seconds, width, height, fps24, splits, grade: grade && cube ? { cube, level: f.grade!, halation: f.halation } : null, opening, card, font }));
        await beat();
        stopped = timedOut(r);
        const whole = r.status === 0 && fs.existsSync(out) ? joinCheck({ ...d.streams(out), frames: Math.round(expect * FILM_FPS) }) : { ok: false, why: `ffmpeg stopped: ${(r.stderr || "").slice(-200)}` };
        if (!whole.ok) console.error(`[finish] the picture pass${grade && cube ? " with the look" : ""} did not come out whole: ${whole.why}`);
        return whole.ok;
      };
      let graded = !!cube;
      let ok = await pass(graded);
      if (!ok && graded) {
        forgetCube(cube!);
        graded = false;
        // (once more without the look — unless the runner stopped the first at its ten minutes: a second would not be faster)
        if (stopped) console.error("[finish] the picture pass was stopped at the runner's ten minutes — not tried again");
        ok = !stopped && (opening || card || fps24 || splits.length) ? await pass(false) : false;
      }
      if (ok) {
        fs.renameSync(out, outPath);
        const seg = splitSegments(shape.seconds, splits, fps24 ? 24 : FILM_FPS);
        moved = seg.moved;
        endsAt = shape.seconds - seg.removed;
        frames = Math.round(expect * FILM_FPS);
        applied.grade = graded ? f.grade : null;
        applied.halation = graded && f.halation;
        applied.fps24 = fps24;
        applied.titles = !!(opening || card);
        applied.split = splitLooked;
        if (graded) console.log(`[finish] look — night (${f.grade}${f.halation ? ", halation" : ""}) on ${shape.starts.length} shots`);
        if (fps24) console.log("[finish] 24 fps — the engine's own frames (one in five that fps=30 repeated, dropped)");
        if (splits.length) console.log(`[finish] split — ${splits.map((c) => `${c.frames > 0 ? "J" : "L"} ${Math.abs(c.frames)} frames at ${s2(c.at)} s`).join(", ")}`);
        if (opening) console.log(`[finish] titles — "${opening.text}" over the opening hold (${OPENING_TITLE.from}–${OPENING_TITLE.to} s)`);
        if (card) console.log(`[finish] end card — ${card.seconds} s${card.cast ? ` (${card.cast})` : ""}`);
      } else {
        rm(out);
        splits = [];
        console.error("[finish] the picture is left as it was joined");
      }
    } else applied.split = splitLooked;  // (looked for, and no cut had the quiet for one: the film keeps the setting)

    // ── THE SOUND PASS ──
    if (f.bed || f.score) {
      await beat();
      const total = frames / FILM_FPS;
      const black = blackoutAt(shape);
      const end = black != null ? moved(black) : endsAt;
      const reveal = revealAt(shape);
      const spans = placeSpans(shape, f.places).map((s) => ({ from: moved(s.from), to: moved(s.to), kind: s.kind }));
      const own = integratedOf((await d.run(loudnessArgs(outPath))).stderr);
      if (own == null) throw new Error("the film's loudness could not be read");
      const wav = beside(outPath, "mix", ".wav"), out = beside(outPath, "fins"), again = beside(outPath, "fins2"); temps.push(wav, out, again);
      const mixed = await d.run(soundMixArgs({ input: outPath, output: wav, seconds: total, end, offsetDb: own - LAYER_REF_LUFS, bed: f.bed, spans, score: f.score, revealAt: reveal != null ? moved(reveal) : null, blackout: black != null }));
      const mixI = mixed.status === 0 && fs.existsSync(wav) ? integratedOf((await d.run(loudnessArgs(wav))).stderr) : null;
      if (mixI == null) throw new Error(`the sound could not be mixed: ${(mixed.stderr || "").slice(-200)}`);
      const target = f.score ? SCORE_LUFS : BED_LUFS;
      // (never more than MASTER_GAIN_MAX: a quiet film stays under its target rather than its noise floor being dragged up)
      let gain = Math.min(MASTER_GAIN_MAX, target - mixI);
      if (gain < target - mixI) console.log(`[finish] master — the mix is ${(target - mixI).toFixed(1)} dB under its target: lifted the most a film ever is, ${MASTER_GAIN_MAX} dB`);
      const master = async (file: string, g: number) => {
        const m = await d.run(masterArgs({ video: outPath, mix: wav, output: file, gainDb: g }));
        const made = m.status === 0 && fs.existsSync(file);
        const whole = made ? joinCheck({ ...d.streams(file), frames }) : { ok: false, why: `ffmpeg stopped: ${(m.stderr || "").slice(-200)}` };
        return { whole, got: whole.ok ? integratedOf((await d.run(loudnessArgs(file))).stderr) : null };
      };
      let best = out;
      let m = await master(out, gain);
      // (the limiter takes a little of the loudness back where the gain is large — the eighth film's score came out at
      //  −14.7 — so once more with what it took, at most 2 dB, never past the target nor the cap: into a file of its
      //  own, the first kept if the second does not come out whole)
      if (m.whole.ok && m.got != null && target - m.got > MASTER_SHORT && gain < MASTER_GAIN_MAX) {
        const g2 = Math.min(MASTER_GAIN_MAX, gain + Math.min(2, target - m.got));
        const m2 = await master(again, g2);
        if (m2.whole.ok) { best = again; gain = g2; m = m2; }
        else console.error(`[finish] master — the second try did not come out whole (${m2.whole.why}): the first is kept`);
      }
      if (!m.whole.ok) throw new Error(`the mastered sound did not come out whole: ${m.whole.why}`);
      fs.renameSync(best, outPath);
      applied.bed = f.bed;
      applied.score = f.score;
      await beat();
      if (f.bed) console.log(`[finish] bed — ${spans.filter((s) => s.from < end).map((s, k) => `${s.kind} ${s1(k ? Math.max(0, s.from - 0.4) : s.from)}–${s1(Math.min(end, s.to))} s`).join(", ")}`);
      if (f.score) console.log(`[finish] score — ducked under every line${reveal != null ? `, swell from ${s1(moved(reveal))} s, hit` : ""}${black != null ? `, lights-out at ${s1(end)} s` : ""}`);
      console.log(`[finish] master — ${own.toFixed(1)} LUFS film, mixed ${mixI.toFixed(1)}, ${gain >= 0 ? "+" : ""}${gain.toFixed(1)} dB → ${m.got != null ? m.got.toFixed(1) : "?"} LUFS (aimed at ${target}), −2.5 dBFS limiter`);
    }
    return frames;
  } catch (e) {
    console.error(`[finish] stopped — the film is left as it was at that point: ${msg(e)}`);
    return frames;
  } finally {
    rm(...temps);
    // (what the film keeps as its meta.finish: what was applied — never a part whose pass failed or was not run)
    if (finished && active) Object.assign(finished.finish, applied);
  }
}
