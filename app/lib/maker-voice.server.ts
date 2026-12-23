/* A VOICE THE MAKER CHOSE, ON THE FAST ENGINE.
 *
 * The owner, 2026-12-21, of a 40-second film at "~58 min": "We have to do something about video speeds". It was on today's
 * shot-by-shot engine for one reason: his cast speak in their own recorded voices, and the one-take path (lean-scenes.server.ts)
 * had no way to use one. Asked how, he said: "just have the polished version of the voice we already make sent with the video".
 *
 * So: the CLONE (never the recording) reads one line of about ten seconds — Kling wants 5 to 30, and the picker's preview is
 * four — and Kling's create-voice makes its own voice id from that, once a voice. The id is kept in the Setting table; it is
 * forgotten when the member deletes the voice (forgetMakerVoice). "" when it cannot be made: the film goes to today's engine. */
import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { db } from "../db.server";
import { mirrorRender } from "./object-storage.server";
import { falCreateVoice } from "./take-elements.server";
import { repCreate, repPoll, runFfmpeg } from "./ugc-ad-pipeline.server";

const LINE = "Okay, so here is what happened. I walked in, I put my keys down, and the whole house was quiet. Then I heard it again, right behind me. I'm telling you, I have never moved that fast in my life.";
const keyOf = (voiceId: string) => `kling-voice:maker:${voiceId}`;
const making = new Map<string, Promise<string>>();

export function makerKlingVoice(voiceId: string): Promise<string> {
  const now = making.get(voiceId);
  if (now) return now;
  const p = (async () => {
    try {
      const kept = (await db.setting.findUnique({ where: { key: keyOf(voiceId) } }))?.value || "";
      if (/^\d{6,30}$/.test(kept)) return kept;
      const base = (process.env.SHOPIFY_APP_URL || "").replace(/\/$/, "");
      if (!base) return "";
      const url = await repPoll(await repCreate("minimax/speech-02-hd", { text: LINE, voice_id: voiceId }), 3 * 60_000, "maker-voice");
      const res = await fetch(url);
      if (!res.ok) throw new Error(`the spoken line could not be fetched: ${res.status}`);
      const file = `makervoice-${Date.now()}-${Math.random().toString(36).slice(2, 10)}.mp3`;
      const at = path.join(process.cwd(), "data", "renders", file);
      fs.writeFileSync(at, Buffer.from(await res.arrayBuffer()));
      try { await mirrorRender(file, fs.readFileSync(at)); } catch { /* the disk copy is what is read */ }
      const id = await falCreateVoice(`${base}/renders/${file}`);
      if (!/^\d{6,30}$/.test(id)) throw new Error("create-voice gave no voice id");
      await db.setting.upsert({ where: { key: keyOf(voiceId) }, create: { key: keyOf(voiceId), value: id }, update: { value: id } });
      fs.rmSync(at, { force: true });
      console.log("[maker-voice] a maker's voice is ready for the fast engine");
      return id;
    } catch (e) {
      making.delete(voiceId); // (the next film asks again)
      console.error(`[maker-voice] could not be made: ${e instanceof Error ? e.message.slice(0, 200) : e}`);
      return "";
    }
  })();
  making.set(voiceId, p);
  return p;
}

/** THE SAME VOICE FOR WAN: a sample under five seconds (three of them fit its fifteen), spoken by the CLONE — never the recording.
 *  Kept on our disk under a name nobody can guess, made once a voice, gone when the member deletes the voice. */
const SHORT_LINE = "Okay, so here is what happened. I walked in, and the whole house was quiet.";
const sampleKeyOf = (voiceId: string) => `wan-voice:maker:${voiceId}`;
export async function makerVoiceSample(voiceId: string): Promise<string> {
  const base = (process.env.SHOPIFY_APP_URL || "").replace(/\/$/, "");
  if (!base) return "";
  const dir = path.join(process.cwd(), "data", "renders");
  try {
    const kept = (await db.setting.findUnique({ where: { key: sampleKeyOf(voiceId) } }))?.value || "";
    if (/^wanvoice-[a-z0-9-]+\.mp3$/.test(kept) && fs.existsSync(path.join(dir, kept))) return `${base}/renders/${kept}`;
    const url = await repPoll(await repCreate("minimax/speech-02-hd", { text: SHORT_LINE, voice_id: voiceId }), 3 * 60_000, "maker-voice");
    const res = await fetch(url);
    if (!res.ok) throw new Error(`the spoken line could not be fetched: ${res.status}`);
    const name = `wanvoice-${randomUUID()}.mp3`, raw = path.join(dir, `raw-${name}`), out = path.join(dir, name);
    fs.writeFileSync(raw, Buffer.from(await res.arrayBuffer()));
    const cut = await runFfmpeg(["-y", "-i", raw, "-t", "4.8", "-ac", "1", "-ar", "24000", "-b:a", "64k", out]);
    fs.rmSync(raw, { force: true });
    if (cut.status !== 0 || !fs.existsSync(out) || fs.statSync(out).size < 3000) throw new Error("the sample could not be cut");
    await db.setting.upsert({ where: { key: sampleKeyOf(voiceId) }, create: { key: sampleKeyOf(voiceId), value: name }, update: { value: name } });
    console.log("[maker-voice] a maker's voice is ready for Wan");
    return `${base}/renders/${name}`;
  } catch (e) {
    console.error(`[maker-voice] no sample for Wan: ${e instanceof Error ? e.message.slice(0, 200) : e}`);
    return "";
  }
}

/** The member deleted the voice: our key to Kling's copy goes with it, and Wan's sample. */
export async function forgetMakerVoice(voiceId: string): Promise<void> {
  making.delete(voiceId);
  const sample = (await db.setting.findUnique({ where: { key: sampleKeyOf(voiceId) } }))?.value || "";
  if (/^wanvoice-[a-z0-9-]+\.mp3$/.test(sample)) fs.rmSync(path.join(process.cwd(), "data", "renders", sample), { force: true });
  await db.setting.deleteMany({ where: { key: { in: [keyOf(voiceId), sampleKeyOf(voiceId)] } } });
}
