/* A BEAT TO HEAR, made from what was tapped (beat-maker.ts): thirty seconds, no voice. Google's engine first — it is quick (10–20 s,
 * measured 2027-01-02) — and the other engine's instrumental mode when that one will not make it (it refused some slow love-song beats). */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { repCreate, repPoll, runFfmpeg } from "./ugc-ad-pipeline.server";

export const BEATS_A_DAY = 40;
export const BEAT_SECONDS = 30;
const asked = new Map<string, number[]>();
/** So many beats a day for an account; an ask that is let through is counted. */
export function mayMakeBeat(shopId: string, now = Date.now()): boolean {
  const day = (asked.get(shopId) || []).filter((t) => now - t < 86_400_000);
  if (day.length >= BEATS_A_DAY) { asked.set(shopId, day); return false; }
  asked.set(shopId, [...day, now]);
  return true;
}

const urlOf = (raw: unknown): string => {
  if (typeof raw === "string" && raw) return raw;
  if (Array.isArray(raw) && typeof raw[0] === "string") return raw[0];
  const o = raw as { audio?: string | { url?: string }; audio_url?: string } | null;
  const url = o?.audio_url || (typeof o?.audio === "string" ? o.audio : o?.audio?.url);
  if (url) return url;
  throw new Error("[beat] no audio in the answer");
};

/** Makes the beat and keeps it in data/renders. Returns the file's name. Throws when no engine made one. */
export async function beatToDisk(prompt: string): Promise<string> {
  const dir = path.join(process.cwd(), "data", "renders");
  fs.mkdirSync(dir, { recursive: true });
  const tries: Array<{ model: string; input: Record<string, unknown>; ms: number }> = [
    { model: "google/lyria-3", input: { prompt }, ms: 3 * 60_000 },
    { model: "google/lyria-3", input: { prompt }, ms: 3 * 60_000 },
    { model: "minimax/music-2.6", input: { prompt: prompt.slice(0, 1900), is_instrumental: true }, ms: 6 * 60_000 },
  ];
  const errors: string[] = [];
  for (const a of tries) {
    try {
      const res = await fetch(urlOf(await repPoll(await repCreate(a.model, a.input), a.ms, "beat")));
      if (!res.ok) throw new Error(`fetch ${res.status}`);
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 2_000) throw new Error("came back empty");
      const id = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}`;
      const raw = path.join(dir, `beatraw-${id}.mp3`), out = path.join(dir, `beat-${id}.mp3`);
      fs.writeFileSync(raw, buf);
      // (one length whatever the engine gave, and a soft end rather than a cut)
      const cut = await runFfmpeg(["-y", "-i", raw, "-t", String(BEAT_SECONDS), "-af", `afade=t=out:st=${BEAT_SECONDS - 1.5}:d=1.5`, "-c:a", "libmp3lame", "-b:a", "160k", out]).catch(() => ({ status: 1, stderr: "" }));
      if (cut.status === 0 && fs.existsSync(out) && fs.statSync(out).size > 2_000) { try { fs.unlinkSync(raw); } catch { /* left for the cleaner */ } }
      else fs.renameSync(raw, out);
      return path.basename(out);
    } catch (e) { errors.push(`${a.model}: ${e instanceof Error ? e.message.slice(0, 140) : e}`); console.error(`[beat] ${a.model} did not make it: ${e instanceof Error ? e.message.slice(0, 140) : e}`); }
  }
  throw new Error(`[beat] no engine made it: ${errors.join(" | ")}`);
}
