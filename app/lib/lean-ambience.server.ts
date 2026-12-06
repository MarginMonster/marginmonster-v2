/* The room's own sound under each lean clip — the server half of lean-ambience.ts (why, and every number, there).
 * One bed per PLACE (calls in one place share it), made once per film and kept on disk beside its clips, so a restart
 * reuses it. Never throws: a clip whose bed cannot be made or laid stays exactly as it was. */

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { AMBIENCE_NEGATIVE, AMBIENCE_SECONDS, AMBIENCE_VERSION, ambienceGainDb, ambienceMixArgs, ambienceOn, ambiencePrompt } from "./lean-ambience";

const RENDERS = () => path.join(process.cwd(), "data", "renders");
const why = (e: unknown): string => (e instanceof Error ? e.message : String(e)).slice(0, 200);
const WAIT_MS = 4 * 60_000;

async function meanDb(file: string): Promise<number | null> {
  const { runFfmpeg } = await import("./ugc-ad-pipeline.server");
  const r = await runFfmpeg(["-hide_banner", "-i", file, "-vn", "-af", "volumedetect", "-f", "null", "-"]);
  const m = /mean_volume:\s*(-?[\d.]+) dB/.exec(r.stderr || "");
  return m ? Number(m[1]) : null;
}

/** The place's bed, made from its words (Replicate, Stable Audio Open) — or "" when it cannot be. */
async function bedFor(where: string, file: string): Promise<string> {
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
  while (p.status && !["succeeded", "failed", "canceled"].includes(p.status) && p.urls?.get && Date.now() - t0 < WAIT_MS) {
    await new Promise((r) => setTimeout(r, 3000));
    p = (await (await fetch(p.urls.get, { headers: H })).json()) as typeof p;
  }
  if (p.status !== "succeeded") throw new Error(`the ambience model ${p.status || "gave no answer"}: ${String(p.error || "").slice(0, 120)}`);
  const url = String(Array.isArray(p.output) ? p.output[0] : p.output || "");
  if (!/^https:\/\//.test(url)) throw new Error("the ambience model gave no file");
  fs.writeFileSync(file, Buffer.from(await (await fetch(url)).arrayBuffer()));
  return file;
}

/** Each clip with its place's bed under it, in order — a clip that could not have one is returned as it was. */
export async function withAmbience(o: { clips: string[]; calls: ReadonlyArray<{ where: string; placeKey: string }>; jobId?: string; log?: (s: string) => void }): Promise<string[]> {
  const log = o.log || ((s: string) => console.log(s));
  if (!ambienceOn()) return o.clips;
  const { runFfmpeg, ffprobeDuration } = await import("./ugc-ad-pipeline.server");
  const tag = String(o.jobId || "film").replace(/[^\w-]/g, "").slice(0, 40);
  const beds = new Map<string, Promise<string>>();
  const out = [...o.clips];
  let laid = 0;
  for (let i = 0; i < o.clips.length; i++) {
    const c = o.calls[i];
    if (!c) continue;
    try {
      const key = crypto.createHash("sha1").update(c.placeKey || c.where || String(i)).digest("hex").slice(0, 10);
      if (!beds.has(key)) beds.set(key, bedFor(c.where, path.join(RENDERS(), `amb-${tag}-${key}.wav`)).catch((e) => { log(`[lean] no room sound for "${c.where.slice(0, 60)}": ${why(e)}`); return ""; }));
      const bed = await beds.get(key)!;
      if (!bed) continue;
      const clip = o.clips[i];
      const gain = ambienceGainDb(await meanDb(clip), await meanDb(bed));
      if (gain == null) { log(`[lean] room sound skipped on clip ${i + 1} (no level to set it by)`); continue; }
      const seconds = ffprobeDuration(clip);
      const dest = clip.replace(/\.mp4$/i, "-amb.mp4");
      const r = await runFfmpeg(ambienceMixArgs({ clip, bed, seconds, gainDb: gain, out: dest }));
      if (r.status === 0 && fs.existsSync(dest) && Math.abs(ffprobeDuration(dest) - seconds) < 0.15) { out[i] = dest; laid++; }
      else log(`[lean] room sound not laid on clip ${i + 1}: ${(r.stderr || "").slice(-160)}`);
    } catch (e) { log(`[lean] room sound not laid on clip ${i + 1}: ${why(e)}`); }
  }
  log(`[lean] room sound under ${laid} of ${o.clips.length} clip(s)`);
  return out;
}
