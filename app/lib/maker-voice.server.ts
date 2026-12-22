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
import { db } from "../db.server";
import { mirrorRender } from "./object-storage.server";
import { falCreateVoice } from "./take-elements.server";
import { repCreate, repPoll } from "./ugc-ad-pipeline.server";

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

/** The member deleted the voice: our key to Kling's copy goes with it. */
export async function forgetMakerVoice(voiceId: string): Promise<void> {
  making.delete(voiceId);
  await db.setting.deleteMany({ where: { key: keyOf(voiceId) } });
}
