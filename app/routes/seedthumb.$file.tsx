/* THE SCENE BOARD'S PICTURES, AT THE SIZE A SHEET SHOWS THEM (2026-12-02, FILM_BOARD_SEEDS).
 *
 * The board shows each place's real opening picture — the very still the film is shot from. Those are 2K JPEGs (the
 * place picture model's own size), and a phone shows each in a slot about 200×360 points: six of them at full size is
 * megabytes a board for nothing (the review of the seeds plan, finding 13). So the sheet loads THIS: the same picture,
 * its shorter side 540 px, made once with ffmpeg the first time it is asked for, cached beside the thumbnails of the
 * Archive's videos (vthumb.$file.tsx — the same recipe: written beside, then moved into place, so a request that
 * arrives mid-write never serves half a picture for a year), and served immutably. The full picture is opened only in
 * the page's big view, from /renders as it always was.
 *
 * It serves nothing /renders does not: only a plain render filename that is ALREADY on the renders disk — no slash, no
 * "..". Its name is the picture's own (unguessable, as every render's is), so it is exactly as private as the picture.
 * A web request runs its ffmpeg at once (ffmpeg-turn.ts: only a job waits its turn), and one still is a moment's work —
 * but never more than THUMBS_AT_ONCE of them together (below). */

import type { LoaderFunctionArgs } from "@remix-run/node";
import fs from "node:fs";
import path from "node:path";
import { runFfmpeg } from "../lib/ugc-ad-pipeline.server";

// Only a plain render filename — letters/digits/._- ending in a picture extension.
const SAFE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,180}\.(jpe?g|png|webp)$/i;
/** The shorter side of a board picture, in pixels (a 9:16 seed comes out 540×960, a 16:9 one 960×540). */
const SEED_THUMB_PX = 540;
/** AT MOST THIS MANY made at once (the review of 2026-12-02): a web request's ffmpeg never waits its turn, so a burst of
 *  asks for N new pictures ran N ffmpegs together beside a film's encode on a 2 GB server. Past it the sheet is answered
 *  "busy" and loads the full picture instead (SceneBoard.tsx → SeedPic). A picture bigger than any seed (an upload) is never
 *  made small here at all. */
const THUMBS_AT_ONCE = 2;
const THUMB_SOURCE_MAX = 8 * 1024 * 1024;
let making = 0;

export const loader = async ({ params }: LoaderFunctionArgs) => {
  const name = params.file || "";
  if (!SAFE.test(name) || name.includes("..")) return new Response("Not found", { status: 404 });

  const rendersDir = path.join(process.cwd(), "data", "renders");
  const picture = path.join(rendersDir, name);
  if (!fs.existsSync(picture)) return new Response("Not found", { status: 404 });

  const thumbsDir = path.join(rendersDir, "thumbs");
  const thumb = path.join(thumbsDir, `${name}.${SEED_THUMB_PX}.jpg`);

  if (!fs.existsSync(thumb)) {
    let big = true;
    try { big = fs.statSync(picture).size > THUMB_SOURCE_MAX; } catch { /* unreadable: not made */ }
    if (big) return new Response("Not found", { status: 404 });
    if (making >= THUMBS_AT_ONCE) return new Response("Busy", { status: 503, headers: { "Cache-Control": "no-store", "Retry-After": "2" } });
    making++;
    try {
      fs.mkdirSync(thumbsDir, { recursive: true });
      const part = `${thumb}.${process.pid}-${Date.now()}-${Math.round(Math.random() * 1e6)}.part`;
      const made = await runFfmpeg(["-y", "-i", picture, "-frames:v", "1", "-vf", `scale=${SEED_THUMB_PX}:${SEED_THUMB_PX}:force_original_aspect_ratio=increase:force_divisible_by=2`, "-q:v", "4", "-f", "mjpeg", part]);
      if (made.status === 0 && fs.existsSync(part) && fs.statSync(part).size > 0) fs.renameSync(part, thumb);
      else { try { fs.unlinkSync(part); } catch { /* never written */ } }
    } catch { /* fall through to the 404 below — the sheet then loads the full picture */ }
    finally { making--; }
  }
  if (!fs.existsSync(thumb)) return new Response("Not found", { status: 404 });

  return new Response(new Uint8Array(fs.readFileSync(thumb)), {
    headers: {
      "Content-Type": "image/jpeg",
      // a render's name is never reused, so its picture never changes
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
};
