/* A BEAT TO HEAR, made from what was tapped (beat-maker.ts): thirty seconds. Google's engine first — it is quick (10–20 s, measured
 * 2027-01-02) — and the other engine's instrumental mode when that one will not make it (it refused some slow love-song beats).
 * And THE SAME BEAT, CHANGED: the recording being heard is what is changed, never a new one asked for (beatEditToDisk). */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { repCreate, repPoll, runFfmpeg, ffprobeDuration } from "./ugc-ad-pipeline.server";
import { beatFileOk, opsFilter, type BeatOp } from "./beat-maker";

export const BEATS_A_DAY = 60;
export const BEAT_SECONDS = 30;
const RENDERS = () => path.join(process.cwd(), "data", "renders");
const newId = () => `${Date.now()}-${crypto.randomBytes(6).toString("hex")}`;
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
  const o = raw as { audio?: string | { url?: string }; audio_url?: string; audio_file?: { url?: string } } | null;
  const url = o?.audio_url || (typeof o?.audio === "string" ? o.audio : o?.audio?.url) || o?.audio_file?.url;
  if (url) return url;
  throw new Error("[beat] no audio in the answer");
};
const fetched = async (url: string, to: string): Promise<void> => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`fetch ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 2_000) throw new Error("came back empty");
  fs.writeFileSync(to, buf);
};

/** Makes the beat and keeps it in data/renders. Returns the file's name. Throws when no engine made one. */
export async function beatToDisk(prompt: string): Promise<string> {
  fs.mkdirSync(RENDERS(), { recursive: true });
  const tries: Array<{ model: string; input: Record<string, unknown>; ms: number }> = [
    { model: "google/lyria-3", input: { prompt }, ms: 3 * 60_000 },
    { model: "google/lyria-3", input: { prompt }, ms: 3 * 60_000 },
    { model: "minimax/music-2.6", input: { prompt: prompt.slice(0, 1900), is_instrumental: true }, ms: 6 * 60_000 },
  ];
  const errors: string[] = [];
  for (const a of tries) {
    try {
      const id = newId(), raw = path.join(RENDERS(), `beatraw-${id}.mp3`), out = path.join(RENDERS(), `beat-${id}.mp3`);
      await fetched(urlOf(await repPoll(await repCreate(a.model, a.input), a.ms, "beat")), raw);
      // (one length whatever the engine gave, and a soft end rather than a cut)
      const cut = await runFfmpeg(["-y", "-i", raw, "-t", String(BEAT_SECONDS), "-af", `afade=t=out:st=${BEAT_SECONDS - 1.5}:d=1.5`, "-c:a", "libmp3lame", "-b:a", "192k", out]).catch(() => ({ status: 1, stderr: "" }));
      if (cut.status === 0 && fs.existsSync(out) && fs.statSync(out).size > 2_000) { try { fs.unlinkSync(raw); } catch { /* left for the cleaner */ } }
      else fs.renameSync(raw, out);
      return path.basename(out);
    } catch (e) { errors.push(`${a.model}: ${e instanceof Error ? e.message.slice(0, 140) : e}`); console.error(`[beat] ${a.model} did not make it: ${e instanceof Error ? e.message.slice(0, 140) : e}`); }
  }
  throw new Error(`[beat] no engine made it: ${errors.join(" | ")}`);
}

const REDRAW = "fal-ai/stable-audio-25/audio-to-audio";
/** One call on fal's queue, followed to its end. */
async function fal(model: string, input: Record<string, unknown>, maxMs: number): Promise<unknown> {
  const key = process.env.FAL_KEY;
  if (!key) throw new Error("FAL_KEY not set");
  const auth = { Authorization: `Key ${key}`, "content-type": "application/json" };
  const sent = await fetch(`https://queue.fal.run/${model}`, { method: "POST", headers: auth, body: JSON.stringify(input) });
  if (!sent.ok) throw new Error(`${model} ${sent.status}: ${(await sent.text()).slice(0, 240)}`);
  const q = (await sent.json()) as { status_url?: string; response_url?: string };
  if (!q.status_url || !q.response_url) throw new Error(`${model}: no queue address`);
  const until = Date.now() + maxMs;
  while (Date.now() < until) {
    await new Promise((r) => setTimeout(r, 2000));
    const st = await fetch(q.status_url, { headers: auth }).then((r) => (r.ok ? (r.json() as Promise<{ status?: string }>) : null)).catch(() => null);
    if (st?.status !== "COMPLETED") continue;
    const res = await fetch(q.response_url, { headers: auth });
    if (!res.ok) throw new Error(`${model} ${res.status}: ${(await res.text()).slice(0, 240)}`);
    return res.json();
  }
  throw new Error(`${model}: no answer in ${Math.round(maxMs / 1000)} s`);
}

/** THE SAME BEAT, CHANGED. `from` is the recording being heard. The five plain changes are done to its sound — the notes and the rhythm
 *  cannot move. A change in their own words re-draws that recording, keeping this much of it (`keep`, 0–1): the engine hears the beat and
 *  is told the one thing to change. Returns the new file's name; the one it came from is left, so a change can be undone. */
export async function beatEditToDisk(o: { from: string; ops: BeatOp[]; say: string; prompt: string; keep?: number }): Promise<string> {
  const name = path.basename(o.from.split("?")[0]);
  const src = path.join(RENDERS(), name);
  if (!beatFileOk(name) || !fs.existsSync(src)) throw new Error("[beat] that beat is no longer here");
  const id = newId(), out = path.join(RENDERS(), `beat-${id}.mp3`);
  let work = src, drawn = "";
  if (o.say) {
    const base = (process.env.SHOPIFY_APP_URL || "").replace(/\/$/, "");
    if (!base) throw new Error("[beat] no public address to hand the beat over by");
    // (strength = how much is made anew: 0 is the recording untouched, 1 is a new one)
    const strength = Math.min(0.75, Math.max(0.2, 1 - (o.keep ?? 0.55)));
    const seconds = Math.min(47, Math.max(5, Math.round(ffprobeDuration(src) || BEAT_SECONDS)));
    const got = await fal(REDRAW, { prompt: o.prompt.slice(0, 1800), audio_url: `${base}/renders/${name}`, strength, total_seconds: seconds, num_inference_steps: 8, guidance_scale: 3 }, 4 * 60_000);
    drawn = path.join(RENDERS(), `beatraw-${id}.wav`);
    await fetched(urlOf(got), drawn);
    work = drawn;
    console.log(`[beat] re-drawn from ${name} keeping ${Math.round((1 - strength) * 100)}%: ${o.say.slice(0, 80)}`);
  }
  const done = await runFfmpeg(["-y", "-i", work, "-af", opsFilter(o.ops), "-c:a", "libmp3lame", "-b:a", "192k", out]);
  if (drawn) try { fs.unlinkSync(drawn); } catch { /* left for the cleaner */ }
  if (done.status !== 0 || !fs.existsSync(out) || fs.statSync(out).size < 2_000) throw new Error(`[beat] the change could not be made: ${(done.stderr || "").slice(-160)}`);
  return path.basename(out);
}

/** NAMED AND SAVED (the owner, 2027-01-02: "We need a Name and Save for the beats so they go into the Archive Organized"): the beat
 *  being heard gets its spot on the Archive's Music shelf, under its name. Saved twice, it is one entry with the newer name. */
export async function saveBeat(o: { shopId: string; file: string; name: string; note: string; genre: string }): Promise<string> {
  const name = path.basename(o.file.split("?")[0]);
  const file = path.join(RENDERS(), name);
  if (!beatFileOk(name) || !fs.existsSync(file)) throw new Error("[beat] that beat is no longer here");
  const { db } = await import("../db.server");
  const title = o.name.slice(0, 80) || "My beat";
  const there = await db.asset.findFirst({ where: { shopId: o.shopId, type: "AUDIO", bodyJson: { contains: name } }, select: { id: true } });
  if (there) { await db.asset.update({ where: { id: there.id }, data: { title } }); return there.id; }
  const a = await db.asset.create({ data: {
    shopId: o.shopId, type: "AUDIO", status: "PENDING", title,
    bodyJson: JSON.stringify({ audioUrl: `/renders/${name}`, lyrics: "", prompt: o.note.slice(0, 500) }),
    metaJson: JSON.stringify({ kind: "beat", section: "creator", engine: "beatmaker", genre: o.genre, seconds: Math.round(ffprobeDuration(file) || BEAT_SECONDS) }),
  } });
  return a.id;
}
