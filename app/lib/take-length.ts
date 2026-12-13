/* ONE TAKE'S LENGTH, MADE REAL (2026-12-13). A doorbell take chosen at 10 s came out 15.07 s: the house maker rolled
 * its own fifteen, and nothing measured the FINISHED file before it was kept. Now the file is measured after it is
 * dressed, and one longer than its rule is cut to it — picture and sound, at a frame, re-encoded — or refused: a piece
 * is never kept longer than its rule. take.server.ts → capLength (the renders disk and its mirror) wraps this. */
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { withThreadCap } from "./ffmpeg-threads.ts";

/** a file's length in seconds, as its container says (0: unknown) */
export function fileSeconds(file: string): number {
  const p = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file], { encoding: "utf8", timeout: 20_000 });
  return Number(String(p.stdout || "").trim()) || 0;
}

/** how far over its rule a file may be and still be kept as it is (a frame and a bit) */
export const LENGTH_SLACK = 0.15;

/** Cut `name` in `dir` to `most` seconds when it is longer: the new file's name, or `name` itself when it already
 *  fits. Throws when it is over and cannot be cut. */
export function capFile(dir: string, name: string, most: number, outName: string): { name: string; was: number; now: number } {
  const file = path.join(dir, name);
  const was = fileSeconds(file);
  if (!(was > most + LENGTH_SLACK)) return { name, was, now: was };
  const out = path.join(dir, outName);
  const p = spawnSync("ffmpeg", withThreadCap(["-v", "error", "-y", "-i", file, "-t", String(most), "-map", "0:v:0", "-map", "0:a?", "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out]), { encoding: "utf8", timeout: 180_000 });
  const now = fs.existsSync(out) ? fileSeconds(out) : 0;
  if (!(now > 0 && now <= most + LENGTH_SLACK)) throw new Error(`[take] the finished file is ${was.toFixed(2)} s, over its ${most} s, and could not be cut (${String(p.stderr || "").slice(-160)})`);
  return { name: outName, was, now };
}
