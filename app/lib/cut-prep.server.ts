/* THE CUT EDITOR's first look at a video (web.cut.$id.tsx): its length, ONE picture of it second by second (the
 * strip the maker slides), where its own cuts fall, and how loud it is every tenth of a second (the sound lane, the
 * meter, the clean places to cut). Three small ffmpeg reads, made once a video and kept beside the renders. */
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { runFfmpeg, ffprobeDuration, probeVideoDims } from "./ugc-ad-pipeline.server";
import { materializeSource } from "./video-edit.server";
import { LEVEL_STEP } from "./cut-edit";

export type CutPrep = { dur: number; w: number; h: number; strip: string; tiles: number; /** seconds a tile */ per: number; tileW: number; tileH: number; cuts: number[]; levels: number[] };
export const STRIP_H = 108;
export const STRIP_MAX_TILES = 300;
const rendersDir = () => path.join(process.cwd(), "data", "renders");
const keyOf = (url: string) => crypto.createHash("sha1").update(url.replace(/^https?:\/\/[^/]+/i, "")).digest("hex").slice(0, 20);
const going = new Map<string, Promise<CutPrep>>();

/* THE EDITING COPY (the owner 12-26: "why it keeps lagging… specifically when hitting play button"). A finished film is 1080p
 * with a keyframe only where a scene starts — measured on his: gaps up to 8.3 s. To show any moment the player must decode
 * from the keyframe before it, so every press of play, every slide of the strip and every return from a remade take decoded
 * seconds of 1080p first. The editor plays a COPY made for editing instead: 720 on its short side, a keyframe every half
 * second, the same clock frame for frame. Saving a cut still reads the film itself. Made once, in the background; until it
 * is there the editor plays the film as before. */
export const PROXY_GOP = 15;
const proxying = new Set<string>();
export const proxyName = (videoUrl: string) => `cutproxy-${keyOf(videoUrl)}.mp4`;
export function proxyOf(videoUrl: string): string { try { const p = path.join(rendersDir(), proxyName(videoUrl)); return fs.statSync(p).size > 1000 ? `/renders/${proxyName(videoUrl)}` : ""; } catch { return ""; } }
export function ensureProxy(videoUrl: string): void {
  const key = keyOf(videoUrl);
  if (proxying.has(key) || proxyOf(videoUrl)) return;
  proxying.add(key);
  void (async () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "cutproxy-"));
    try {
      const src = await materializeSource(videoUrl, tmp), out = path.join(tmp, "p.mp4");
      const run = await runFfmpeg(["-y", "-threads", "2", "-i", src, "-vf", "scale='if(gt(iw,ih),-2,720)':'if(gt(iw,ih),720,-2)':flags=bilinear", "-c:v", "libx264", "-preset", "veryfast", "-crf", "25", "-g", String(PROXY_GOP), "-keyint_min", String(PROXY_GOP), "-sc_threshold", "0", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", out]);
      if (run.status !== 0 || !fs.existsSync(out)) throw new Error(String(run.stderr || "").slice(-200));
      fs.copyFileSync(out, path.join(rendersDir(), proxyName(videoUrl)));
      console.log(`[cut-prep] editing copy made: ${proxyName(videoUrl)}`);
    } catch (e) { console.warn(`[cut-prep] no editing copy (the film itself is played): ${e instanceof Error ? e.message.slice(0, 160) : e}`); }
    finally { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* best-effort */ } proxying.delete(key); }
  })();
}

/** loudness 0..1 a step, from raw 8 kHz mono samples: the root-mean-square of each step, against the loudest, square-rooted so quiet talk still shows */
export function levelsOf(pcm: Buffer, rate = 8000): number[] {
  const n = Math.round(rate * LEVEL_STEP), raw: number[] = [];
  let top = 0;
  for (let i = 0; i + n * 2 <= pcm.length; i += n * 2) {
    let sum = 0;
    for (let k = 0; k < n; k++) { const x = pcm.readInt16LE(i + k * 2) / 32768; sum += x * x; }
    const rms = Math.sqrt(sum / n); raw.push(rms); if (rms > top) top = rms;
  }
  return top > 0.001 ? raw.map((r) => Math.round(Math.sqrt(r / top) * 100) / 100) : [];
}

export async function cutPrep(videoUrl: string): Promise<CutPrep> {
  const key = keyOf(videoUrl), file = path.join(rendersDir(), `cutprep-${key}.json`);
  try { const had = JSON.parse(fs.readFileSync(file, "utf8")) as CutPrep; if (had?.dur > 0 && fs.existsSync(path.join(rendersDir(), `cutstrip-${key}.jpg`))) return had; } catch { /* not made yet */ }
  const running = going.get(key);
  if (running) return running;
  const job = (async (): Promise<CutPrep> => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "cutprep-"));
    try {
      fs.mkdirSync(rendersDir(), { recursive: true });
      const src = await materializeSource(videoUrl, tmp);
      const dur = ffprobeDuration(src);
      if (!(dur > 0.5)) throw new Error("[cut-prep] the video has no length");
      const dims = probeVideoDims(src), w = dims?.w || 720, h = dims?.h || 1280;
      const tiles = Math.max(1, Math.min(STRIP_MAX_TILES, Math.ceil(dur))), per = dur / tiles;
      const tileW = Math.max(2, Math.round((STRIP_H * w) / h / 2) * 2);
      const stripName = `cutstrip-${key}.jpg`, stripPath = path.join(rendersDir(), stripName);
      // ONE read of the video for all three: the strip, where its cuts fall (read off a small copy), and its sound
      const raw = path.join(tmp, "a.raw");
      const graph = `[0:v]split=2[s0][c0];[s0]fps=${(1 / per).toFixed(5)},scale=${tileW}:${STRIP_H},tile=${tiles}x1[strip];[c0]scale=320:-2,select='gt(scene,0.2)',showinfo[cut]`;
      let run = await runFfmpeg(["-y", "-threads", "2", "-i", src, "-filter_complex", graph, "-map", "[strip]", "-frames:v", "1", "-q:v", "5", stripPath, "-map", "[cut]", "-f", "null", "-", "-map", "0:a:0", "-ac", "1", "-ar", "8000", "-f", "s16le", raw]);
      // (a video with no sound has no "0:a:0" to map: the same read without it)
      if (run.status !== 0 || !fs.existsSync(stripPath)) run = await runFfmpeg(["-y", "-threads", "2", "-i", src, "-filter_complex", graph, "-map", "[strip]", "-frames:v", "1", "-q:v", "5", stripPath, "-map", "[cut]", "-f", "null", "-"]);
      if (run.status !== 0 || !fs.existsSync(stripPath)) throw new Error(`[cut-prep] could not read the video: ${String(run.stderr || "").slice(-200)}`);
      const cuts = [...String(run.stderr || "").matchAll(/pts_time:([0-9.]+)/g)].map((m) => Number(m[1])).filter((t) => t > 0 && t < dur);
      let levels: number[] = [];
      try { if (fs.existsSync(raw)) levels = levelsOf(fs.readFileSync(raw)); } catch { /* a silent video: no sound lane */ }
      const prep: CutPrep = { dur: Math.round(dur * 1000) / 1000, w, h, strip: `/renders/${stripName}`, tiles, per, tileW, tileH: STRIP_H, cuts, levels };
      fs.writeFileSync(file, JSON.stringify(prep));
      return prep;
    } finally {
      try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* best-effort */ }
      going.delete(key);
    }
  })();
  going.set(key, job);
  return job;
}
