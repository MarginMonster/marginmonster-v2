/* Creator "upload a video, edit it" — the ffmpeg half.
 *
 * A merchant uploads a clip (web studio / Creator) which lands on the
 * persistent disk at data/renders/uploads/<name> and is served at
 * ${base}/uploads/<name>. editVideo takes that public URL plus one edit op
 * (trim / caption / speed), runs a single re-encode, and STORES THE RESULT THE
 * SAME WAY every finished video does — data/renders/<name>, mirrored to object
 * storage, returned as a /renders/<name> URL — so the job worker can drop it
 * straight onto Asset.videoUrl with no special-casing.
 *
 * Deliberately NOT a pipeline: no provider calls, no token spend, no vertical
 * canvas. We keep the source's own dimensions and orientation (a landscape clip
 * stays landscape) and lean entirely on the shared ffmpeg plumbing in
 * ugc-ad-pipeline.server.ts — runFfmpeg (async spawn + 10-min wedge timeout),
 * ffprobeDuration/probeVideoDims (ffprobe), resolveTextFont (the same
 * Poppins/Noto font the UGC captions use) and assertPlayableVideo (output QA).
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import {
  runFfmpeg,
  ffprobeDuration,
  probeVideoDims,
  resolveCaptionFont,
  resolveTextFont,
  assertPlayableVideo,
  download,
} from "./ugc-ad-pipeline.server";
import { mirrorRender, storageEnabled } from "./object-storage.server";
import { needsShaping } from "./content-lang";
import { captionGraph } from "./caption-burn.server";
import { subtitleCards, subtitleChars } from "./narrated-core";
import { readEdit } from "./edit-reader.server";
import { altOk, altPath, fixWantsText, fixBig, editPlanFallback, editHeard, type EditHeard, cleanEdl, cutPlan, cutSpans, edlParts, partAudioFilter, partVideoFilter, BLEND_S, CUT_MIN_S, FIX_ENGINES, fixEngineOf, fixWindow, fixWords, fixAsk, type CutPart } from "./cut-edit";
import { falEnabled, falVideoPoll } from "./fal-video.server";

export type VideoEditOp = "trim" | "caption" | "speed" | "cut" | "fix";

export interface EditVideoParams {
  sourceVideoUrl: string; // uploaded source video public URL (or /uploads/<name>)
  op: VideoEditOp;
  startSec?: number; // trim start
  endSec?: number; // trim end
  captionText?: string; // caption to burn in
  speed?: number; // playback multiplier (0.5 = slower, 2 = faster)
  edl?: unknown; // op "cut": the pieces of the source to keep, in order (cut-edit.ts → CutPiece[])
}

const rendersDir = () => path.join(process.cwd(), "data", "renders");

/** The uploaded source's name iff the URL points at our own /uploads/<name>.
 *  Those files live on this instance's disk at data/renders/uploads/<name>, so
 *  reading them directly avoids a pointless network round-trip to ourselves
 *  (same trick api.buddy.tsx uses for attached photos). Name-allowlisted so a
 *  crafted URL can never walk out of the uploads directory. */
function localUploadName(url: string): string | null {
  const m = url.match(/\/uploads\/([A-Za-z0-9._-]+)(?:[?#]|$)/);
  if (!m) return null;
  const name = m[1];
  // no "..", no slashes (the regex already excludes slashes); defang any dot-dot
  if (name.includes("..")) return null;
  return name;
}

/** Put the source clip on local disk and hand back its path. Prefers the
 *  on-disk upload (data/renders/uploads/<name>); falls back to streaming a
 *  remote URL into the temp dir via the shared, timeout-guarded `download`
 *  helper. Throws a clear Error if neither yields readable bytes. */
export async function materializeSource(url: string, tmpDir: string): Promise<string> {
  if (!url || typeof url !== "string") throw new Error("[video-edit] sourceVideoUrl is required");
  // one of OUR finished videos (/renders/<name>, with or without our own host in front): read it where it lies
  const mine = url.match(/\/renders\/([A-Za-z0-9_-]+\.mp4)(?:[?#]|$)/);
  if (mine) {
    const onDisk = path.join(rendersDir(), mine[1]);
    try { const st = fs.statSync(onDisk); if (st.isFile() && st.size > 0) return onDisk; } catch { /* not on this disk: fetched below */ }
    if (!/^https?:\/\//i.test(url)) { const base = (process.env.SHOPIFY_APP_URL || "").replace(/\/$/, ""); if (base) url = `${base}/renders/${mine[1]}`; }
  }

  const name = localUploadName(url);
  if (name) {
    const onDisk = path.join(rendersDir(), "uploads", name);
    try {
      const st = fs.statSync(onDisk);
      if (st.isFile() && st.size > 0) return onDisk; // read in place — no copy needed
    } catch {
      /* not on this instance's disk (multi-instance, or a remote /uploads host) — fall through to fetch */
    }
  }

  if (!/^https?:\/\//i.test(url)) {
    // A /uploads path we couldn't find locally and can't fetch (no origin) is unrecoverable.
    throw new Error(`[video-edit] source not found on disk and not a fetchable URL: ${url.slice(0, 120)}`);
  }
  const ext = (path.extname(new URL(url).pathname) || ".mp4").slice(0, 5) || ".mp4";
  const dl = path.join(tmpDir, `src-${crypto.randomBytes(6).toString("hex")}${ext}`);
  await download(url, dl); // streams to disk, 10-min timeout, throws on non-2xx
  const st = fs.statSync(dl);
  if (!st.size) throw new Error("[video-edit] downloaded source is empty");
  return dl;
}

/** Store a finished edit EXACTLY like every other finished video: a unique
 *  vid-<ts>-<hex>.mp4 on the persistent disk under data/renders, mirrored to
 *  object storage when it's enabled, served via the /renders/:file route.
 *  Returns the absolute public URL (so the worker can save Asset.videoUrl) when
 *  SHOPIFY_APP_URL is set, otherwise the relative /renders/<name> path — the
 *  same shape persistRemoteVideo returns in video-generation.server.ts. */
async function storeResult(filePath: string, fileName: string): Promise<string> {
  // Mirror to durable storage so a missing local file can be rehydrated by
  // /renders/:file on another instance — best-effort, the disk copy is enough.
  if (storageEnabled()) {
    try {
      await mirrorRender(fileName, fs.readFileSync(filePath));
    } catch (e) {
      console.warn(`[video-edit] mirror failed (keeping disk copy): ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  const base = (process.env.SHOPIFY_APP_URL || "").replace(/\/$/, "");
  return base ? `${base}/renders/${fileName}` : `/renders/${fileName}`;
}

/** atempo only accepts 0.5–2.0 per filter, so a speed outside that range is
 *  expressed as a CHAIN (e.g. 4x → atempo=2.0,atempo=2.0; 0.25x →
 *  atempo=0.5,atempo=0.5). Video side uses setpts=PTS/<speed> directly, which
 *  has no such limit. Returns the comma-joined atempo chain. */
function atempoChain(speed: number): string {
  const factors: number[] = [];
  let remaining = speed;
  while (remaining > 2.0 + 1e-9) {
    factors.push(2.0);
    remaining /= 2.0;
  }
  while (remaining < 0.5 - 1e-9) {
    factors.push(0.5);
    remaining /= 0.5;
  }
  factors.push(Number(remaining.toFixed(6)));
  return factors.map((f) => `atempo=${f}`).join(",");
}

/** drawtext-safe caption text. Mirrors ugc-ad-pipeline's captionSafe (which
 *  isn't exported): bold UGC caps, the straight apostrophe folded to a curly
 *  U+2019 (a straight ' closes drawtext's text='...' quote early), and
 *  everything else the filter parser chokes on stripped. Unicode-aware so
 *  accents/umlauts/CJK survive for resolveTextFont to pick the right font. */
function captionSafe(s: string): string {
  return s
    .toUpperCase()
    .replace(/[']/g, "’")
    .replace(/[^\p{L}\p{N} .,!?$%’-]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Shared x264 output tail: frame-accurate re-encode, 2 threads (x264 memory
 *  scales with thread count and containers report the HOST's core count —
 *  uncapped it can blow a small instance), faststart for progressive playback. */
function encodeTail(outPath: string): string[] {
  return [
    "-threads", "2",
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "128k",
    "-movflags", "+faststart",
    outPath,
  ];
}

/**
 * Edit an uploaded video with a single op and return the stored public URL.
 *
 *  - trim    — `-ss <start> -to <end>` with a frame-accurate re-encode. Validates
 *              0 <= startSec < endSec and clamps endSec to the probed duration.
 *  - caption — burns captionText near the bottom, large + readable (white fill,
 *              thick black outline), using the same bundled font as the UGC
 *              captions. Re-encode.
 *  - speed   — video setpts=PTS/<speed>, audio atempo chain. Re-encode.
 *
 *  Keeps the source's native dimensions/orientation (never forces vertical).
 *  Throws a clear Error on bad params or an unplayable result; cleans up temp
 *  files in all cases.
 */
export async function editVideo(params: EditVideoParams): Promise<string> {
  const { op } = params;
  if (op === "cut") return cutVideo(params);
  if (op === "fix") return fixClip(params);
  if (op !== "trim" && op !== "caption" && op !== "speed") {
    throw new Error(`[video-edit] unknown op: ${String(op)}`);
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "vedit-"));
  // The result lands on the PERSISTENT disk (data/renders), not the temp dir —
  // only the source download + any work files are transient.
  fs.mkdirSync(rendersDir(), { recursive: true });
  const fileName = `vid-${Date.now()}-${crypto.randomBytes(9).toString("hex")}.mp4`;
  const outPath = path.join(rendersDir(), fileName);
  let captionCleanup = () => {};

  try {
    const srcPath = await materializeSource(params.sourceVideoUrl, tmpDir);

    let args: string[];

    if (op === "trim") {
      const start = Number(params.startSec);
      let end = Number(params.endSec);
      if (!Number.isFinite(start) || start < 0) throw new Error("[video-edit] trim needs startSec >= 0");
      if (!Number.isFinite(end) || end <= start) throw new Error("[video-edit] trim needs endSec > startSec");
      // Clamp the end to the real duration so an over-long request doesn't ask
      // ffmpeg to seek past EOF (which yields an empty/near-empty output).
      const dur = ffprobeDuration(srcPath);
      if (end > dur) end = dur;
      if (end - start < 0.1) throw new Error(`[video-edit] trim window too small after clamping to ${dur.toFixed(2)}s`);
      // -ss/-to as OUTPUT options (after -i) for frame-accurate, re-encoded cuts.
      args = ["-y", "-i", srcPath, "-ss", start.toFixed(3), "-to", end.toFixed(3), ...encodeTail(outPath)];
    } else if (op === "caption" && needsShaping(params.captionText)) {
      // HINDI, URDU (content-lang.ts → needsShaping): drawtext cannot shape them — the caption is drawn by
      // the subtitle renderer, the way a story's subtitles are (caption-burn.server.ts), in a line or two
      // along the bottom for the whole clip, in the face that has the script
      const dims = probeVideoDims(srcPath);
      const W = dims?.w && dims.w > 0 ? dims.w : 720, H = dims?.h && dims.h > 0 ? dims.h : 1280;
      const text = (params.captionText || "").replace(/\s+/g, " ").trim();
      const cards = subtitleCards([text], [{ t0: 0, t1: (ffprobeDuration(srcPath) || 1) + 1 }], subtitleChars(W, H));
      if (!cards.length) throw new Error("[video-edit] caption needs non-empty captionText");
      const cap = captionGraph(cards, "subtitles", await resolveCaptionFont(text), W, H);
      captionCleanup = cap.cleanup;
      if (!cap.plain.length) throw new Error("[video-edit] no font here draws these words");
      args = ["-y", "-i", srcPath, "-vf", cap.plain.join(","), ...encodeTail(outPath)];
    } else if (op === "caption") {
      const safe = captionSafe(params.captionText || "");
      if (!safe) throw new Error("[video-edit] caption needs non-empty captionText");
      // Scale caption size to the source WIDTH (not a fixed 720 canvas) so it
      // reads on any orientation; keep every line inside ~92% of the frame.
      const dims = probeVideoDims(srcPath);
      const w = dims?.w && dims.w > 0 ? dims.w : 720;
      // Latin caps run ~0.62x fontsize wide; clamp to a sane 28–64px band.
      const size = Math.max(28, Math.min(64, Math.floor((w * 0.92) / Math.max(1, safe.length * 0.62))));
      const fontFile = await resolveTextFont(safe); // Poppins (Latin) or fetched Noto (CJK)
      // fontfile path: forward slashes + escaped colon for the filter parser.
      const font = fontFile.replace(/\\/g, "/").replace(/:/g, "\\:");
      // Thick black outline + a semi-opaque black box behind the line = readable
      // over any footage; anchored near the bottom with a small margin.
      const drawtext =
        `drawtext=expansion=none:fontfile='${font}':text='${safe}':fontsize=${size}:fontcolor=white:` +
        `borderw=7:bordercolor=black:box=1:boxcolor=black@0.45:boxborderw=18:` +
        `x=(w-text_w)/2:y=h-text_h-80`;
      args = ["-y", "-i", srcPath, "-vf", drawtext, ...encodeTail(outPath)];
    } else {
      // speed
      const speed = Number(params.speed);
      if (!Number.isFinite(speed) || speed <= 0) throw new Error("[video-edit] speed must be a positive multiplier");
      if (speed < 0.1 || speed > 10) throw new Error("[video-edit] speed must be between 0.1x and 10x");
      const vpts = `setpts=PTS/${speed.toFixed(6)}`;
      const atempo = atempoChain(speed);
      // -map 0:a? — a source with no audio track still re-times its video
      // instead of ffmpeg erroring on a missing stream.
      args = [
        "-y", "-i", srcPath,
        "-filter_complex", `[0:v]${vpts}[v];[0:a]${atempo}[a]`,
        "-map", "[v]", "-map", "[a]",
        ...encodeTail(outPath),
      ];
      // If the source is silent, the [0:a] filter errors; retry video-only.
      const run = await runFfmpeg(args);
      if (run.status !== 0 || !fs.existsSync(outPath)) {
        const silentArgs = ["-y", "-i", srcPath, "-filter:v", vpts, "-an", ...encodeTail(outPath)];
        const retry = await runFfmpeg(silentArgs);
        if (retry.status !== 0 || !fs.existsSync(outPath)) {
          throw new Error(`[video-edit] speed re-encode failed: ${(run.stderr || retry.stderr || "").slice(-400)}`);
        }
      }
      assertPlayableVideo(outPath); // throws on a missing/zero-duration/unprobeable result
      return await storeResult(outPath, fileName);
    }

    const run = await runFfmpeg(args);
    if (run.status !== 0 || !fs.existsSync(outPath)) {
      throw new Error(`[video-edit] ${op} re-encode failed: ${(run.stderr || "").slice(-400)}`);
    }
    assertPlayableVideo(outPath); // throws on a missing/zero-duration/unprobeable result
    return await storeResult(outPath, fileName);
  } catch (e) {
    // Don't leave a half-written output behind on failure.
    try { fs.rmSync(outPath, { force: true }); } catch { /* nothing to remove */ }
    throw e instanceof Error ? e : new Error(`[video-edit] ${String(e)}`);
  } finally {
    captionCleanup();
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch { /* best-effort */ }
  }
}

/** THE CUT EDITOR's render (web.cut.$id.tsx; the rules are cut-edit.ts). The kept pieces are each cut from the source
 *  on their own, ONE small ffmpeg run at a time (one decoder open, never the whole row at once: a twelve-scene cut
 *  with every input open is what ran the server out of memory on 11-25), a blend is the end of one piece melted with
 *  the start of the next, and the row is then joined in order and encoded once like every other finished video. */
async function cutVideo(params: EditVideoParams): Promise<string> {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "vcut-"));
  fs.mkdirSync(rendersDir(), { recursive: true });
  const fileName = `vid-${Date.now()}-${crypto.randomBytes(9).toString("hex")}.mp4`;
  const outPath = path.join(rendersDir(), fileName);
  try {
    const src = await materializeSource(params.sourceVideoUrl, tmpDir);
    const pieces = cleanEdl(params.edl, ffprobeDuration(src));
    if (!Array.isArray(pieces)) throw new Error(`[video-edit] cut: ${pieces.error}`);
    const info = String((await runFfmpeg(["-hide_banner", "-i", src])).stderr || "");
    const mainAudio = /Stream #\d+:\d+.*Audio:/.test(info);
    const dims = probeVideoDims(src), W = Math.max(2, Math.round((dims?.w || 720) / 2) * 2), H = Math.max(2, Math.round((dims?.h || 1280) / 2) * 2);
    // (a REMADE stretch is its own file: found once, asked once whether it has sound, fitted to this video's frame)
    const alts = new Map<string, { file: string; audio: boolean }>();
    const altOf = async (u: string) => { let a = alts.get(u); if (!a) { const file = await materializeSource(u, tmpDir); a = { file, audio: /Stream #\d+:\d+.*Audio:/.test(String((await runFfmpeg(["-hide_banner", "-i", file])).stderr || "")) }; alts.set(u, a); } return a; };
    const fps = Math.max(12, Math.min(60, Math.round(Number((info.match(/(\d+(?:\.\d+)?) fps/) || [])[1]) || 30)));
    const enc = (out: string) => ["-threads", "2", "-c:v", "libx264", "-preset", "veryfast", "-crf", "16", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-ar", "44100", "-ac", "2", out];
    const must = async (args: string[], out: string, what: string) => {
      const run = await runFfmpeg(args);
      if (run.status !== 0 || !fs.existsSync(out) || !fs.statSync(out).size) throw new Error(`[video-edit] cut: ${what} failed: ${String(run.stderr || "").slice(-300)}`);
    };
    let n = 0;
    const cutPart = async (p: CutPart): Promise<string> => {
      const out = path.join(tmpDir, `p${n++}.mp4`), d = p.b - p.a;
      const alt = p.src ? await altOf(p.src) : null, hasAudio = alt ? alt.audio : mainAudio;
      const args = ["-y", "-ss", p.a.toFixed(3), "-t", d.toFixed(3), "-i", alt ? alt.file : src];
      if (!hasAudio) args.push("-f", "lavfi", "-t", (d / p.speed).toFixed(3), "-i", "anullsrc=r=44100:cl=stereo");
      args.push("-vf", (alt ? `scale=${W}:${H}:force_original_aspect_ratio=decrease,pad=${W}:${H}:(ow-iw)/2:(oh-ih)/2,` : "") + partVideoFilter(p, fps));
      if (hasAudio) args.push("-af", partAudioFilter(p)); else args.push("-map", "0:v:0", "-map", "1:a:0", "-shortest");
      await must([...args, ...enc(out)], out, "a piece");
      return out;
    };
    const row: string[] = [];
    for (const step of cutPlan(pieces)) {
      if (step.kind === "part") { if (step.part.b - step.part.a >= 0.05) row.push(await cutPart(step.part)); continue; }
      const tail = await cutPart(step.tail), head = await cutPart(step.head), out = path.join(tmpDir, `b${n++}.mp4`);
      // (the melt is a touch shorter than the overlap: a piece cut to whole frames can come out a frame short)
      const d = (BLEND_S - 0.06).toFixed(2);
      await must(["-y", "-i", tail, "-i", head, "-filter_complex", `[0:v][1:v]xfade=transition=fade:duration=${d}:offset=0[v];[0:a][1:a]acrossfade=d=${d}[a]`, "-map", "[v]", "-map", "[a]", "-shortest", ...enc(out)], out, "a blend");
      row.push(out);
    }
    if (!row.length) throw new Error("[video-edit] cut: nothing left to keep");
    const list = path.join(tmpDir, "row.txt");
    fs.writeFileSync(list, row.map((p) => `file '${p.replace(/\\/g, "/")}'`).join("\n"));
    await must(["-y", "-f", "concat", "-safe", "0", "-i", list, ...encodeTail(outPath)], outPath, "the join");
    assertPlayableVideo(outPath, 0.2);
    // THE WORDS ON SCREEN (the owner 12-30: the Creator's Captions, inside the editor): each piece's caption over its own stretch of
    // the finished cut, timed to the voice where one is heard. It can never cost the cut: anything wrong leaves the video without them.
    if (pieces.some((p) => p.cap)) {
      try {
        const { captionFilm } = await import("./film-captions.server");
        const { caps, lang } = edlParts(params.edl);
        const drawn = await captionFilm({ filmPath: outPath, lines: pieces.map((p) => p.cap || ""), clipDurs: cutSpans(pieces), style: caps, lang, listenMs: 90_000, hold: true });
        if (drawn === "off") console.error("[video-edit] cut: the captions were not drawn; the cut is saved without them");
        else assertPlayableVideo(outPath, 0.2);
      } catch (e) { console.error(`[video-edit] cut: captions failed, saved without them: ${e instanceof Error ? e.message.slice(0, 200) : e}`); }
    }
    return await storeResult(outPath, fileName);
  } catch (e) {
    try { fs.rmSync(outPath, { force: true }); } catch { /* nothing to remove */ }
    throw e instanceof Error ? e : new Error(`[video-edit] ${String(e)}`);
  } finally {
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch { /* best-effort */ }
  }
}

/** DESCRIBE AN EDIT (cut-edit.ts → fixWindow, fixAsk): one stretch of a video, sent to the video editor engine (Kling 4
 *  edit on fal: it reads 3 to 30 seconds, keeps the sound that was filmed) with the maker's words, and brought back as
 *  a clip exactly as long as the stretch. The engine's request id is written down BEFORE the wait, so a worker that
 *  restarts picks the same request up again and never buys the edit twice. */
/** each edit engine on fal, and what it is asked: both keep the filmed sound; Wan at 1080p still costs less than Kling at 720p */
export const FIX_ENDPOINTS = { wan: "fal-ai/wan/v2.7/edit-video", kling: "kling/v4/video-to-video/edit" } as const;
async function fixClip(params: EditVideoParams): Promise<string> {
  if (!falEnabled()) throw new Error("[video-edit] fix: the video editor engine is not set up here");
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "vfix-"));
  fs.mkdirSync(rendersDir(), { recursive: true });
  const fileName = `vid-${Date.now()}-${crypto.randomBytes(9).toString("hex")}.mp4`;
  const outPath = path.join(rendersDir(), fileName);
  try {
    const src = await materializeSource(params.sourceVideoUrl, tmpDir), dur = ffprobeDuration(src);
    let o: { a?: unknown; b?: unknown; prompt?: unknown; engine?: unknown; from?: unknown; big?: unknown } = {};
    try { o = JSON.parse(String(params.edl || "{}")); } catch { /* said below */ }
    const a = Number(o.a), b = Math.min(dur, Number(o.b)), words = fixWords(o.prompt), big = fixBig(o.big);
    const engine = fixEngineOf(o.engine), FIX_ENGINE = FIX_ENDPOINTS[engine];
    if (!(a >= 0) || !(b - a >= CUT_MIN_S) || b - a > FIX_ENGINES[engine].max + 0.01 || words.length < 3) throw new Error("[video-edit] fix: needs a stretch the engine can read and the words for the edit");
    // AN EDIT OF A TAKE starts from that take, not from the film (the owner 12-26: "edited the take 2, and it used take one as the
    // reference clip instead of the selected take 2"). A take is the stretch itself on its own clock, so it is sent whole; one too
    // short for the engine to read is given FILLER (its last picture held, silence under it) and cut back to its length after.
    // His rule, 12-26: "No exception… Any scene selected, gets edited." It never falls back to another clip.
    const from = altOk(altPath(o.from)) ? altPath(o.from) : "";
    const pad = from ? Math.max(0, Math.round((FIX_ENGINES[engine].min - (b - a)) * 1000) / 1000) : 0;
    const w = from ? { a: 0, b: Math.round((b - a + pad) * 1000) / 1000, lead: 0 } : fixWindow(a, b, dur, engine);
    const cutFrom = from ? await materializeSource(from, tmpDir) : src;
    const key = crypto.createHash("sha1").update(`${params.sourceVideoUrl.replace(/^https?:\/\/[^/]+/i, "")}|${a}|${b}|${words}|${engine}|${from}${big ? "|big" : ""}`).digest("hex").slice(0, 20);
    const mark = path.join(rendersDir(), `cutfix-${key}.json`), sendName = `cutsend-${key}.mp4`, sendPath = path.join(rendersDir(), sendName);
    let requestId = "";
    try { requestId = String(JSON.parse(fs.readFileSync(mark, "utf8")).requestId || ""); } catch { /* not asked yet */ }
    if (!requestId) {
      const base = (process.env.SHOPIFY_APP_URL || "").replace(/\/$/, "");
      if (!base) throw new Error("[video-edit] fix: no public address to hand the clip to the engine");
      // the stretch as its own clip the engine can fetch (it wants each side 700 px or more)
      const dims = probeVideoDims(cutFrom), small = Math.min(dims?.w || 720, dims?.h || 1280);
      const vf = [small < 704 ? `scale=iw*${(704 / small).toFixed(4)}:ih*${(704 / small).toFixed(4)}:flags=lanczos,scale=trunc(iw/2)*2:trunc(ih/2)*2` : "", pad > 0 ? `tpad=stop_mode=clone:stop_duration=${pad.toFixed(3)}` : ""].filter(Boolean);
      const send = await runFfmpeg(["-y", "-ss", w.a.toFixed(3), ...(pad > 0 ? [] : ["-t", (w.b - w.a).toFixed(3)]), "-i", cutFrom, ...(vf.length ? ["-vf", vf.join(",")] : []), ...(pad > 0 ? ["-af", `apad=pad_dur=${pad.toFixed(3)}`, "-t", (w.b - w.a).toFixed(3)] : []), "-threads", "2", "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", sendPath]);
      if (send.status !== 0 || !fs.existsSync(sendPath)) throw new Error(`[video-edit] fix: could not cut the stretch: ${String(send.stderr || "").slice(-200)}`);
      // WRITING: the picture model draws one frame of the stretch with the words spelled as asked, and Wan is handed it as the look to
      // reach. Anything going wrong here is not a reason to fail the edit: it goes on without the picture.
      // THE EDIT IS READ FIRST (the owner 12-26: "it should accurately understand request"): small fix or big change, whether the
      // sound or any writing changes, and the request made literal — from the words and a frame of the scene. No toggle.
      let plan = editPlanFallback(words, big);
      try {
        const lookName = `cutlook-${key}.jpg`;
        const fr = await runFfmpeg(["-y", "-ss", ((w.b - w.a) / 2).toFixed(3), "-i", sendPath, "-frames:v", "1", "-vf", "scale='min(1024,iw)':-2", "-q:v", "4", path.join(rendersDir(), lookName)]);
        // WHAT IS SAID AROUND IT (the owner 12-26: "writer should be able to identify what customer wants"): the film is listened to
        // from twelve seconds before the scene to five after, so "asking her about what she said" has something to mean.
        let heard: EditHeard | null = null;
        try {
          if (process.env.REPLICATE_API_TOKEN) {
            const c0 = Math.max(0, a - 12), c1 = Math.min(dur, b + 5), ctxName = `cutctx-${key}.mp3`, ctxPath = path.join(rendersDir(), ctxName);
            const cut = await runFfmpeg(["-y", "-ss", c0.toFixed(3), "-t", (c1 - c0).toFixed(3), "-i", src, "-vn", "-ac", "1", "-ar", "16000", "-c:a", "libmp3lame", "-b:a", "64k", ctxPath]);
            if (cut.status === 0 && fs.existsSync(ctxPath)) {
              const { createWhisperx, wordsFromWhisperx } = await import("./faceless-video.server");
              const { repPoll } = await import("./ugc-ad-pipeline.server");
              heard = editHeard(wordsFromWhisperx(await repPoll(await createWhisperx(`${base}/renders/${ctxName}`, null), 45_000, "edit-context")), a - c0, b - c0);
              console.log(`[video-edit] fix heard: before "${heard.before.slice(-120)}" · in "${heard.during.slice(0, 120)}" · after "${heard.after.slice(0, 80)}"`);
            }
            try { fs.rmSync(ctxPath, { force: true }); } catch { /* best-effort */ }
          }
        } catch (e) { console.warn(`[video-edit] fix: the scene was not listened to (${e instanceof Error ? e.message.slice(0, 120) : e})`); }
        plan = await readEdit(words, b - a, fr.status === 0 ? `${base}/renders/${lookName}` : "", plan, heard);
        try { fs.rmSync(path.join(rendersDir(), lookName), { force: true }); } catch { /* best-effort */ }
      } catch (e) { console.warn(`[video-edit] fix: the edit was not read (${e instanceof Error ? e.message.slice(0, 120) : e})`); }
      console.log(`[video-edit] fix read (${plan.read ? "writer" : "rules"}): ${plan.big ? "BIG" : "small"}${plan.sound ? " +sound" : ""}${plan.text ? " +writing" : ""} · "${plan.change.slice(0, 200)}"`);
      let refUrl = "";
      if (engine === "wan" && plan.text) {
        try {
          const refIn = `cutref-${key}-in.jpg`;
          const fr = await runFfmpeg(["-y", "-ss", ((w.b - w.a) / 2).toFixed(3), "-i", sendPath, "-frames:v", "1", "-q:v", "2", path.join(rendersDir(), refIn)]);
          if (fr.status === 0) {
            const r = await fetch("https://fal.run/fal-ai/nano-banana-pro/edit", { method: "POST", headers: { Authorization: `Key ${process.env.FAL_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify({ prompt: `${words}. Change only that. Any writing must be spelled exactly as asked and easy to read. Keep everything else in the picture exactly as it is: the same people, place, light and framing.`, image_urls: [`${base}/renders/${refIn}`], num_images: 1 }) });
            const u = r.ok ? String(((await r.json()) as { images?: Array<{ url?: string }> }).images?.[0]?.url || "") : "";
            if (u) { const refOut = `cutref-${key}.${/\.(png|webp)(\?|$)/i.exec(u)?.[1]?.toLowerCase() || "jpg"}`; await download(u, path.join(rendersDir(), refOut)); refUrl = `${base}/renders/${refOut}`; }
            console.log(`[video-edit] fix: the writing was ${refUrl ? "drawn first" : `not drawn (${r.status})`}`);
          }
        } catch (e) { console.warn(`[video-edit] fix: the writing could not be drawn first: ${e instanceof Error ? e.message.slice(0, 160) : e}`); }
      }
      const res = await fetch(`https://queue.fal.run/${FIX_ENGINE}`, { method: "POST", headers: { Authorization: `Key ${process.env.FAL_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify(engine === "kling" ? { video_url: `${base}/renders/${sendName}`, prompt: fixAsk(plan.change, engine, plan.big), keep_audio: !plan.sound, resolution: "720p" } : { video_url: `${base}/renders/${sendName}`, prompt: fixAsk(plan.change, engine, plan.big) + (refUrl ? " The reference image shows exactly how it must look; keep its writing spelled the same." : ""), audio_setting: plan.sound ? "auto" : "origin", resolution: "1080p", ...(refUrl ? { reference_image_url: refUrl } : {}) }) });
      if (!res.ok) throw new Error(`[video-edit] fix: the engine refused (${res.status}): ${(await res.text()).slice(0, 200)}`);
      requestId = String(((await res.json()) as { request_id?: string }).request_id || "");
      if (!requestId) throw new Error("[video-edit] fix: the engine gave no request id");
      fs.writeFileSync(mark, JSON.stringify({ requestId, at: Date.now() }));
      console.log(`[video-edit] fix asked (${engine}${from ? ", from a take" : ""}): ${requestId} · ${(w.b - w.a).toFixed(1)}s · "${words.slice(0, 80)}"`);
    }
    let url = "";
    try { url = await falVideoPoll(FIX_ENGINE, requestId, 15 * 60_000); }
    catch (e) { try { fs.rmSync(mark, { force: true }); } catch { /* gone */ } throw e; }
    const got = path.join(tmpDir, "got.mp4");
    await download(url, got);
    // back to the stretch itself, on the clock the cut expects
    const fit = await runFfmpeg(["-y", "-ss", w.lead.toFixed(3), "-t", (b - a).toFixed(3), "-i", got, ...encodeTail(outPath)]);
    if (fit.status !== 0 || !fs.existsSync(outPath)) throw new Error(`[video-edit] fix: could not fit the answer: ${String(fit.stderr || "").slice(-200)}`);
    assertPlayableVideo(outPath, 0.2);
    try { fs.rmSync(sendPath, { force: true }); fs.rmSync(mark, { force: true }); } catch { /* best-effort */ }
    return await storeResult(outPath, fileName);
  } catch (e) {
    try { fs.rmSync(outPath, { force: true }); } catch { /* nothing to remove */ }
    throw e instanceof Error ? e : new Error(`[video-edit] ${String(e)}`);
  } finally {
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch { /* best-effort */ }
  }
}
