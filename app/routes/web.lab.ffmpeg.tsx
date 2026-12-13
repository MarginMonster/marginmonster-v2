/* THE FFMPEG PROBE — admin only (2026-12-13). A Creepy VHS take reached a member as the raw engine file: the tape's
 * dress had not rendered on the server, and the server's ffmpeg is not the one it was built against (Debian's, in the
 * Docker image). This asks the server itself — nothing paid, nothing saved, nothing shown to a customer:
 *
 *   GET /web/lab/ffmpeg                  → the ffmpeg version, and for every camera's look (and the tape's plain one)
 *                                          each filter its graph names that this ffmpeg does NOT have
 *   GET /web/lab/ffmpeg?run=<look>       → that look dressed for real onto a made-up 10 s test clip (colour bars and a
 *       [&plain=1] [&tall=1]               tone, 1080p): every try — version, ok, seconds, ffmpeg's last words
 *
 * Every other account gets a 404. */

import type { LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import fs from "node:fs";
import path from "node:path";
import { isAdminEmail } from "../lib/admin.server";
import { requireWebIdentity } from "../lib/web-auth.server";
import { cameraLookOf, dressFilter, filtersIn, type CameraLook } from "../lib/camera-dress";

/** THE PROBE'S OWN HARD CAP (2026-12-13 — a ?run=vhs on the first tape dress never answered, and its ffmpeg ran on,
 *  competing for the CPU): 30 s for the test clip, 60 s for the full look, 30 s for the plain one — two minutes at
 *  most — and its ffmpeg is killed the moment the request goes away. */
const LAB_CLIP_MS = 30_000, LAB_FULL_MS = 60_000, LAB_PLAIN_MS = 30_000;

const LOOKS: CameraLook[] = ["phone", "camcorder", "bare", "house", "bodycam", "vhs", "pov"];

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { account } = await requireWebIdentity(request);
  if (!isAdminEmail(account.email)) return json({ error: "Not found" }, { status: 404 });
  const { run, renders, stamp, dressTake } = await import("../lib/take.server");
  const { spawnSync } = await import("node:child_process");
  const url = new URL(request.url);
  const { ffmpegArgsFor } = await import("../lib/ffmpeg-threads");
  const version = (spawnSync("ffmpeg", ffmpegArgsFor("ffmpeg", ["-version"]), { encoding: "utf8" }).stdout || "").split("\n")[0] || "no ffmpeg";
  const listed = spawnSync("ffmpeg", ffmpegArgsFor("ffmpeg", ["-hide_banner", "-filters"]), { encoding: "utf8" }).stdout || "";
  const have = new Set(listed.split("\n").map((l) => /^\s*[A-Z.|]{2,4}\s+(\S+)\s/.exec(l)?.[1]).filter(Boolean) as string[]);
  const font = path.join(process.cwd(), "public", "fonts", "Poppins-Bold.ttf");
  const looks = [...LOOKS.map((look) => ({ look, plain: false })), { look: "vhs" as CameraLook, plain: true }].map(({ look, plain }) => {
    const d = dressFilter({ look, w: 1920, h: 1080, font, seconds: 10, ...(plain ? { plain } : {}) });
    const used = [...new Set([...filtersIn(d.filter), ...filtersIn(d.chrome || ""), ...filtersIn(d.audio || "")])];
    return { look: plain ? `${look} (plain)` : look, filters: used.length, missing: used.filter((f) => !have.has(f)) };
  });
  const want = cameraLookOf(url.searchParams.get("run"));
  if (!want) return json({ version, filterCount: have.size, looks });

  // the test clip: colour bars that move, and a tone — made here, dressed, and every file of it removed again
  const dir = renders(), id = stamp();
  const tall = url.searchParams.get("tall") === "1";
  const size = tall ? { w: 1080, h: 1920 } : { w: 1920, h: 1080 };
  const clip = path.join(dir, `probe-${id}.mp4`);
  const made = await run("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", `testsrc2=s=${size.w}x${size.h}:r=24:d=10`, "-f", "lavfi", "-i", "sine=f=330:d=10", "-shortest",
    "-c:v", "libx264", "-preset", "veryfast", "-pix_fmt", "yuv420p", "-c:a", "aac", clip], LAB_CLIP_MS, request.signal);
  if (made.code !== 0) { fs.rmSync(clip, { force: true }); return json({ version, looks, run: want, error: `the test clip: ${made.err.slice(-400)}` }); }
  const tries: Parameters<typeof dressTake>[2] = [];
  const t0 = Date.now();
  const out = await dressTake(clip, { look: want, w: size.w, h: size.h, seconds: 10, stamp: { date: "OCT 14 1991", time: "9:41 PM" }, ...(url.searchParams.get("plain") === "1" ? { plain: true } : {}) }, tries, { fullMs: LAB_FULL_MS, plainMs: LAB_PLAIN_MS, signal: request.signal });
  const seconds = Math.round((Date.now() - t0) / 100) / 10;
  for (const f of [clip, out]) if (f) fs.rmSync(f, { force: true });
  return json({ version, looks, run: want, ok: !!out, seconds, tries });
};
