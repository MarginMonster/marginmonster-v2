/* The room's own sound under each lean clip — the server half of lean-ambience.ts (why, and every number, there).
 * One bed per PLACE (calls in one place share it), made once per film and kept on disk beside its clips, so a restart
 * reuses it. Never throws: a clip whose bed cannot be made or laid stays exactly as it was. */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { AMBIENCE_NEGATIVE, AMBIENCE_SECONDS, AMBIENCE_VERSION, ambienceGainDb, ambienceMixArgs, ambienceOn, ambiencePrompt } from "./lean-ambience";

const RENDERS = () => path.join(process.cwd(), "data", "renders");
const why = (e: unknown): string => (e instanceof Error ? e.message : String(e)).slice(0, 200);
// (12-18, the owner: "the fuck is taking so long?" — a slow sound model held a finished film for up to 4 minutes PER PLACE, one
//  place after another: 12 minutes on a three-place film. Now 75 seconds, every place at once, and a room's bed is kept and
//  reused by later films. A place that gets none plays with the clip's own sound, as it always could.)
const WAIT_MS = 75_000;
// (THE BED IS ASKED FOR AT THE START — 12-19: "Top Floor, Late" and "Pump Four" got none, "the ambience model starting" — it was
//  asked for only at assembly, and the model was still booting after 75 s. warmAmbience asks for every place's bed when the
//  film's takes are known: it has the whole render to boot and be made, and assembly waits at most FINAL_WAIT_MS more for it.
//  A bed that is made is kept on disk, so a later film finds it there at once. LEAN_AMBIENCE_EARLY=off: asked for at assembly.)
const EARLY_WAIT_MS = 9 * 60_000;
const FINAL_WAIT_MS = 45_000;
const early = new Map<string, Promise<string>>();
/** a bed belongs to the KIND of room — its label, the words before the first comma — so the next film in a basement has it already */
const bedKey = (c: { where: string; placeKey: string }, i: number): string => crypto.createHash("sha1").update(String(c.where || c.placeKey || i).toLowerCase().split(/[,:—]/)[0].trim() || String(i)).digest("hex").slice(0, 10);

async function meanDb(file: string): Promise<number | null> {
  const { runFfmpeg } = await import("./ugc-ad-pipeline.server");
  const r = await runFfmpeg(["-hide_banner", "-i", file, "-vn", "-af", "volumedetect", "-f", "null", "-"]);
  const m = /mean_volume:\s*(-?[\d.]+) dB/.exec(r.stderr || "");
  return m ? Number(m[1]) : null;
}

/** The place's bed, made from its words (Replicate, Stable Audio Open) — or "" when it cannot be. */
async function bedFor(where: string, file: string, waitMs: number = WAIT_MS): Promise<string> {
  if (fs.existsSync(file) && fs.statSync(file).size > 10_000) return file;
  const token = process.env.REPLICATE_API_TOKEN;
  if (!token) return "";
  const H = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
  const res = await fetch("https://api.replicate.com/v1/predictions", {
    method: "POST", headers: H,
    body: JSON.stringify({ version: AMBIENCE_VERSION, input: { prompt: ambiencePrompt(where), negative_prompt: AMBIENCE_NEGATIVE, seconds_total: AMBIENCE_SECONDS, steps: 100, cfg_scale: 6 } }),
  });
  let p = (await res.json()) as { status?: string; output?: unknown; error?: unknown; urls?: { get?: string } };
  const t0 = Date.now();
  while (p.status && !["succeeded", "failed", "canceled"].includes(p.status) && p.urls?.get && Date.now() - t0 < waitMs) {
    await new Promise((r) => setTimeout(r, 3000));
    p = (await (await fetch(p.urls.get, { headers: H })).json()) as typeof p;
  }
  if (p.status !== "succeeded") throw new Error(`the ambience model ${p.status || "gave no answer"}: ${String(p.error || "").slice(0, 120)}`);
  const url = String(Array.isArray(p.output) ? p.output[0] : p.output || "");
  if (!/^https:\/\//.test(url)) throw new Error("the ambience model gave no file");
  const raw = file.replace(/\.wav$/i, "-raw.wav");
  fs.writeFileSync(raw, Buffer.from(await (await fetch(url)).arrayBuffer()));
  // A STEADY BED (2026-12-07 — the owner, of "Half of Nothing Left": "some scenes where the background ambience
  // disappears"). A park's sound from the model comes and goes — wind, a bird, then almost nothing — and laid 16 dB
  // under the voices its quiet stretches fell to -45…-47 dB between lines: silence. So the bed is made steady once, here:
  // laid with itself REVERSED (its quiet patches rarely line up), over a faint room tone (pink noise under 1.8 kHz) so it
  // is never silent, then evened out (dynaudnorm). Measured on that film's sound: every second -31…-24 dB, where it
  // dipped to -48. Should that fail, the bed is used as the model made it.
  const { runFfmpeg } = await import("./ugc-ad-pipeline.server");
  const steady = `[0:a]aresample=48000,atrim=0:${AMBIENCE_SECONDS},asetpts=PTS-STARTPTS,asplit[a][b];[b]areverse[r];[a][r]amix=inputs=2:normalize=0,volume=-3dB[m];` +
    `anoisesrc=d=${AMBIENCE_SECONDS}:c=pink:a=0.02:r=48000,lowpass=f=1800[n];[m][n]amix=inputs=2:normalize=0:duration=first,dynaudnorm=f=200:g=5:m=20:p=0.7,` +
    // (its first and last second and a half are quiet — the evening-out warming up, the reversed copy's ends — and the loop
    //  laid those two quiet edges together: "Level Four, Probably" fell to -66 dB for its last 10 s. The steady middle is
    //  kept and looped back to the full length, so every part of the bed is the steady part.)
    `atrim=1.5:${AMBIENCE_SECONDS - 1.5},asetpts=PTS-STARTPTS,aloop=loop=1:size=${(AMBIENCE_SECONDS - 3) * 48000},atrim=0:${AMBIENCE_SECONDS},asetpts=PTS-STARTPTS`;
  const r = await runFfmpeg(["-y", "-hide_banner", "-i", raw, "-filter_complex", steady, file]);
  if (r.status !== 0 || !fs.existsSync(file)) fs.copyFileSync(raw, file);
  // (the raw file is only ever read here, to make the bed — 12-20, the renders disk filled: 119 of them, 1 GB, never cleared)
  try { fs.rmSync(raw, { force: true }); } catch { /* best effort */ }
  return file;
}

/** Every place's bed asked for now, while the film's clips are still being made (never throws, never waited on here). */
export function warmAmbience(o: { calls: ReadonlyArray<{ where: string; placeKey: string }>; log?: (s: string) => void }): void {
  const log = o.log || ((s: string) => console.log(s));
  if (!ambienceOn() || process.env.LEAN_AMBIENCE_EARLY === "off" || !process.env.REPLICATE_API_TOKEN) return;
  o.calls.forEach((c, i) => {
    if (!c) return;
    const key = bedKey(c, i);
    if (early.has(key)) return;
    const p = bedFor(c.where, path.join(RENDERS(), `amb-room-${key}.wav`), EARLY_WAIT_MS)
      .catch((e) => { log(`[lean] no room sound for "${c.where.slice(0, 60)}" (asked early): ${why(e)}`); return ""; })
      .then((v) => { early.delete(key); return v; });
    early.set(key, p);
    log(`[lean] room sound for "${c.where.slice(0, 40)}" asked for now, while the clips are made`);
  });
}

/** Each clip with its place's bed under it, in order — a clip that could not have one is returned as it was. */
export async function withAmbience(o: { clips: string[]; calls: ReadonlyArray<{ where: string; placeKey: string }>; jobId?: string; log?: (s: string) => void; /** each take that goes on from the one before (ONE MINUTE IN TAKES): its bed runs on, no fade-in */ continues?: ReadonlyArray<boolean> }): Promise<string[]> {
  const log = o.log || ((s: string) => console.log(s));
  if (!ambienceOn()) return o.clips;
  const { runFfmpeg, ffprobeDuration } = await import("./ugc-ad-pipeline.server");
  const tag = String(o.jobId || "film").replace(/[^\w-]/g, "").slice(0, 40);
  const beds = new Map<string, Promise<string>>();
  const out = [...o.clips];
  let laid = 0;
  // (a bed belongs to the KIND of room — its label, the words before the first comma — so the next film in a basement has it already)
  const keyOf = bedKey;
  // (a bed asked for at the start of the film and still being made: waited on at most FINAL_WAIT_MS more, never holding the film
  //  long. One already made is on disk — bedFor finds it there at once.)
  const picked = (key: string, where: string): Promise<string> | null => {
    const p = early.get(key);
    if (!p) return null;
    return Promise.race([p, new Promise<string>((r) => setTimeout(() => r("\u0000late"), FINAL_WAIT_MS))]).then((v) => {
      if (v === "\u0000late") { log(`[lean] room sound for "${where.slice(0, 60)}" still being made — this film goes without it; the next film in this kind of place has it`); return ""; }
      return v;
    });
  };
  const start = (c: { where: string; placeKey: string }, i: number) => { const key = keyOf(c, i); if (!beds.has(key)) beds.set(key, picked(key, c.where) || bedFor(c.where, path.join(RENDERS(), `amb-room-${key}.wav`)).catch((e) => { log(`[lean] no room sound for "${c.where.slice(0, 60)}": ${why(e)}`); return ""; })); return key; };
  // (every place asked for at once, before any is waited on)
  o.calls.forEach((c, i) => { if (c && o.clips[i]) start(c, i); });
  void tag;
  for (let i = 0; i < o.clips.length; i++) {
    const c = o.calls[i];
    if (!c) continue;
    try {
      const key = start(c, i);
      if (!beds.has(key)) beds.set(key, bedFor(c.where, path.join(RENDERS(), `amb-room-${key}.wav`)).catch((e) => { log(`[lean] no room sound for "${c.where.slice(0, 60)}": ${why(e)}`); return ""; }));
      const bed = await beds.get(key)!;
      if (!bed) continue;
      const clip = o.clips[i];
      const gain = ambienceGainDb(await meanDb(clip), await meanDb(bed));
      if (gain == null) { log(`[lean] room sound skipped on clip ${i + 1} (no level to set it by)`); continue; }
      const seconds = ffprobeDuration(clip);
      const dest = clip.replace(/\.mp4$/i, "-amb.mp4");
      const r = await runFfmpeg(ambienceMixArgs({ clip, bed, seconds, gainDb: gain, out: dest, ...(o.continues?.[i] ? { fadeIn: false } : {}) }));
      if (r.status === 0 && fs.existsSync(dest) && Math.abs(ffprobeDuration(dest) - seconds) < 0.15) { out[i] = dest; laid++; }
      else log(`[lean] room sound not laid on clip ${i + 1}: ${(r.stderr || "").slice(-160)}`);
    } catch (e) { log(`[lean] room sound not laid on clip ${i + 1}: ${why(e)}`); }
  }
  log(`[lean] room sound under ${laid} of ${o.clips.length} clip(s)`);
  return out;
}
