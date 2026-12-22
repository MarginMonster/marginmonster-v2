/* A SHORT, MADE — one picture, one continuous Kling 3 Omni roll with its own sound, one piece in the Archive.
 *
 * What it is and why: film-shorts.ts. This file is the making, and it is a found-footage take's own steps with the found
 * footage left out (take.server.ts): no way in (the hook is on frame one), no voice laid over, no camera dressing.
 *
 *   1. THE FIRST FRAME  drawn the way a take's scene is — clothed, on the everyday picture model (drawClothed).
 *   2. THE ROLL         rollTake, started on that frame and told to keep it ("exactly as in"): fal's pro tier, its
 *                       standard tier, then Replicate. The roll is LISTENED to and LOOKED at: one the engine spoke or
 *                       cut in is rolled once more (TAKE_REROLLS) and the better kept — exactly a take's rule.
 *   3. THE LEVEL        a copy at the catalogue's level (film-loudness.server.ts); the roll itself is never touched.
 *   4. THE PIECE        a VIDEO_AD, `kind: "short"`.
 *
 * RESUME: the frame (ckShortStill), a roll still in the air (ckRoll), the kept roll and its host (ckRaw, ckHost) — a
 * restarted job never pays twice for a roll it has. Queued by the Movie Maker (web.film.tsx, intent "short"). */
import fs from "node:fs";
import path from "node:path";
import { db } from "../db.server";
import { levelFilm } from "./film-loudness.server";
import { mirrorRender } from "./object-storage.server";
import { QUICK_ROOM, isShortRoom, shortDirection, shortGrain, shortStillPrompt, type ShortAsk } from "./film-shorts";
import { repCreate, repPoll, runFfmpeg } from "./ugc-ad-pipeline.server";
import { QUICK_MODEL, quickAsk, quickPrompt } from "./quick-clip";
import { anthropicText } from "./anthropic.server";
import { betterRoll, rollFaulty, TAKE_REF } from "./take";
import { cutsIn, drawClothed, heard, imageRef, inTheAir, keepRoll, renders, rerolls, rollTake, stamp, wordsIn } from "./take.server";
import { checkpointJob } from "./ugc-ad-pipeline.server";
import { FILM_HEROES } from "./film-heroes";
import { roomKeyOf } from "./film-rooms";

export async function generateShort(o: ShortAsk & { shopId: string; section?: string; jobId?: string; resume?: { ckShortStill?: string; ckRoll?: string; ckRaw?: string; ckHost?: string } }): Promise<string> {
  const base = (process.env.SHOPIFY_APP_URL || "").replace(/\/$/, "");
  const ckpt = async (patch: Record<string, unknown>) => { if (o.jobId) await checkpointJob(o.jobId, patch); };
  const resume = o.resume || {};
  const dir = renders();
  fs.mkdirSync(dir, { recursive: true });
  if (!isShortRoom(o.room)) throw new Error(`[short] no Short for "${o.room}"`);

  // 1) the first frame
  // (A QUICK CLIP is told, not drawn: no first frame, one roll on Kling 4 from plain words — quick-clip.ts)
  const quick = o.room === QUICK_ROOM;
  let quickSaid = "";
  let still = resume.ckShortStill || "";
  if (!still && !quick) {
    still = await drawClothed({ prompt: shortStillPrompt(o), aspect_ratio: o.aspect, output_format: "jpg" }, false, "[short] the first frame:");
    await ckpt({ ckShortStill: still });
  }

  // 2) the roll — listened to and looked at, rolled once more when the engine spoke or cut
  const direction = (ref: string) => shortDirection(o, ref);
  let rawName = resume.ckRaw && fs.existsSync(path.join(dir, resume.ckRaw)) ? resume.ckRaw : "";
  let host = (rawName && resume.ckHost) || "";
  let rolls = 0;
  let spoke: Array<{ at: number; text: string }> | null = null;
  let cuts: number[] = [];
  const flying = inTheAir(rawName ? undefined : resume.ckRoll, ckpt);
  const roll = async (): Promise<string> => {
    if (quick) {
      const air = flying();
      let id = air.pending?.startsWith("quick|") ? air.pending.split("|")[2] : "";
      if (!id) {
        const shot = await anthropicText(quickAsk(o.idea, o.seconds), { maxTokens: 400 }).catch((e) => { console.error(`[quick] the shot could not be written, their own sentence is filmed: ${e instanceof Error ? e.message.slice(0, 140) : e}`); return ""; });
        quickSaid = quickPrompt(shot, o.idea);
        console.log(`[quick] ${quickSaid}`);
        id = await repCreate(QUICK_MODEL, { prompt: quickSaid, duration: o.seconds, aspect_ratio: o.aspect, resolution: "1080p" });
        await air.onSubmit(`quick|${QUICK_MODEL}|${id}`);
      }
      const url = await repPoll(id, 12 * 60_000, "quick");
      host = "replicate kling 4"; rolls++;
      return keepRoll(url);
    }
    const rolled = await rollTake({ ...flying(), first: imageRef(base, still), scene: imageRef(base, still), direction, aspect: o.aspect, seconds: o.seconds });
    host = rolled.host; rolls++;
    return keepRoll(rolled.url);
  };
  if (!rawName) {
    rawName = await roll();
    await ckpt({ ckRaw: rawName, ckHost: host });
    spoke = await heard(base, rawName);
    cuts = await cutsIn(path.join(dir, rawName));
    const said = (s: typeof spoke) => (s === null ? null : wordsIn(s));
    for (let again = 0; !quick && again < rerolls() && rollFaulty({ cuts: cuts.length, words: said(spoke) }, true); again++) {
      console.log(`[short] ${cuts.length ? `the roll cuts (at ${cuts.join("s, ")}s)` : `the engine spoke (${wordsIn(spoke)} words)`} — rolled again`);
      try {
        const next = await roll();
        const nextSpoke = await heard(base, next);
        const nextCuts = await cutsIn(path.join(dir, next));
        if (betterRoll({ cuts: nextCuts.length, words: said(nextSpoke) }, { cuts: cuts.length, words: said(spoke) }, true)) { rawName = next; spoke = nextSpoke; cuts = nextCuts; await ckpt({ ckRaw: rawName, ckHost: host }); }
      } catch (e) { console.error(`[short] the second roll failed — the first is kept: ${e instanceof Error ? e.message.slice(0, 140) : e}`); break; }
    }
  }

  // 3) the level, on a copy (a copy that will not level plays as rolled)
  const outName = `short-${stamp()}.mp4`;
  const outPath = path.join(dir, outName);
  // (a horror Short gets its grain and distortion here — film-shorts.ts → shortGrain; a pass that fails keeps the clean copy)
  const grain = shortGrain(o.room, o.idea);
  let grained = false;
  if (grain) {
    try {
      const r = await runFfmpeg(["-y", "-i", path.join(dir, rawName), "-vf", grain, "-c:v", "libx264", "-preset", "veryfast", "-crf", "26", "-maxrate", "6M", "-bufsize", "12M", "-pix_fmt", "yuv420p", "-c:a", "copy", "-movflags", "+faststart", outPath]);
      grained = r.status === 0 && fs.existsSync(outPath) && fs.statSync(outPath).size > 1000;
      console.log(`[short] grain — ${grained ? "laid over" : "did not take, the clean roll is kept"}`);
    } catch { grained = false; }
  }
  if (!grained) fs.copyFileSync(path.join(dir, rawName), outPath);
  try { await levelFilm(outPath); } catch { /* left as rolled */ }
  try { await mirrorRender(outName, fs.readFileSync(outPath)); } catch { /* the disk copy is what is used */ }

  // 4) the piece
  const tmpl = FILM_HEROES.find((h) => h.told === "narrated" && roomKeyOf(h.card) === o.room)?.tmpl || FILM_HEROES.find((h) => h.told === "acted" && roomKeyOf(h.card) === o.room)?.tmpl || o.room;
  const asset = await db.asset.create({
    data: {
      shopId: o.shopId,
      type: "VIDEO_AD",
      status: "PENDING",
      title: `${quick ? "Quick Clip" : "Short"} — ${o.idea.slice(0, 60)}`,
      bodyJson: JSON.stringify({ style: "SHORT", videoUrl: `/renders/${outName}`, prompt: o.idea }),
      metaJson: JSON.stringify({
        kind: "short", template: tmpl, section: o.section || "creator", aspect: o.aspect, seconds: o.seconds,
        ...(o.jobId ? { jobId: o.jobId } : {}),
        short: { room: o.room, still, raw: `/renders/${rawName}`, host, rolls, ...(cuts.length ? { cuts } : {}), direction: (quick ? quickSaid : direction(TAKE_REF.replicate)).slice(0, 2400) },
        // what the listening model heard — the engine is given no words, so this should be empty (null = not heard)
        spoke,
      }),
    },
  });
  return asset.id;
}
