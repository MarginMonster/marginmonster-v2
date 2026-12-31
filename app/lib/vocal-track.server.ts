/* THE VOCAL TRACK of a song — separated from the music, so WHERE THE SINGING IS can be measured (mv-song.ts →
 * sungPhrases) instead of guessed from speech recognition, which misses sung lines and hears words in an intro.
 *
 * ryan5453/demucs (htdemucs) on Replicate, a COMMUNITY model: version-pinned through /predictions with the version
 * resolved at runtime, like the singing-voice models. Measured 2026-12-31 on three one-minute songs: about three
 * seconds of GPU each. Everything here THROWS on failure — the caller falls back to the recognizer. */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { download, runFfmpeg } from "./ugc-ad-pipeline.server";
import { SUNG_STEP_SECONDS, breathStarts, realSinging, sungPhrases } from "./mv-song";

const MODEL = "ryan5453/demucs";
const RENDERS = () => path.join(process.cwd(), "data", "renders");
const MAX_MS = 4 * 60_000;
let version = "";
/** What the model hands back for the vocal track: an address, or the audio itself as a base64 data URI. */
export const VOCAL_ANSWER = /^(https:\/\/|data:audio\/[a-z0-9.+-]+;base64,)/i;
/** Put that answer on disk. */
export async function saveVocal(answer: string, file: string): Promise<void> {
  if (/^data:/i.test(answer)) fs.writeFileSync(file, Buffer.from(answer.slice(answer.indexOf(",") + 1), "base64"));
  else await download(answer, file);
}

const token = (): string => { const t = process.env.REPLICATE_API_TOKEN; if (!t) throw new Error("REPLICATE_API_TOKEN not set"); return t; };

async function separate(songUrl: string): Promise<string> {
  const H = { Authorization: `Bearer ${token()}`, "Content-Type": "application/json" };
  if (!version) {
    const res = await fetch(`https://api.replicate.com/v1/models/${MODEL}`, { headers: H });
    if (!res.ok) throw new Error(`${MODEL} lookup ${res.status}`);
    version = ((await res.json()) as { latest_version?: { id?: string } }).latest_version?.id || "";
    if (!version) throw new Error(`${MODEL} has no published version`);
  }
  let id = "";
  for (let a = 0; a < 6 && !id; a++) {
    const res = await fetch("https://api.replicate.com/v1/predictions", { method: "POST", headers: H, body: JSON.stringify({ version, input: { audio: songUrl, isolate_stem: "vocals", format: "mp3", shifts: 0 } }) });
    if (res.status === 429) { await new Promise((r) => setTimeout(r, 12_000)); continue; }
    if (!res.ok) throw new Error(`${MODEL} create ${res.status}: ${(await res.text()).slice(0, 160)}`);
    id = ((await res.json()) as { id: string }).id;
  }
  if (!id) throw new Error(`${MODEL}: rate-limited too long`);
  const t0 = Date.now();
  while (Date.now() - t0 < MAX_MS) {
    await new Promise((r) => setTimeout(r, 3000));
    const res = await fetch(`https://api.replicate.com/v1/predictions/${id}`, { headers: H }).catch(() => null);
    if (!res || !res.ok) continue;
    const p = (await res.json().catch(() => null)) as { status?: string; output?: unknown; error?: string } | null;
    if (!p) continue;
    if (p.status === "failed" || p.status === "canceled") throw new Error(`${MODEL} ${p.status}: ${String(p.error || "").slice(0, 160)}`);
    if (p.status === "succeeded") {
      const o = p.output as { vocals?: string } | string | null;
      const url = typeof o === "string" ? o : o?.vocals;
      // (seen live 2026-12-31: the track comes back INLINE — "data:audio/mpeg;base64,…" — not as an address;
      //  the first build accepted only an address and so never read one)
      if (!url || !VOCAL_ANSWER.test(url)) throw new Error(`${MODEL}: no vocal track in the answer`);
      return url;
    }
  }
  throw new Error(`${MODEL}: timed out`);
}

/** Where the singing is in a song (seconds, in order), and the vocal track itself — a file in /renders the CALLER
 *  removes when done with it (the words on it can be heard far better than on the full mix). `songUrl` is the
 *  song's public address. */
export async function vocalTrack(songUrl: string): Promise<{ phrases: Array<{ start: number; end: number }>; file: string; breaths: number[] }> {
  const stem = path.join(RENDERS(), `vocal-${Date.now()}-${crypto.randomBytes(5).toString("hex")}.mp3`);
  const raw = `${stem}.f32`;
  let ok = false;
  try {
    await saveVocal(await separate(songUrl), stem);
    if (!fs.existsSync(stem) || fs.statSync(stem).size < 2000) throw new Error("the vocal track came back empty");
    const sr = 8000;
    const r = await runFfmpeg(["-y", "-i", stem, "-ac", "1", "-ar", String(sr), "-f", "f32le", raw]);
    if (r.status !== 0 || !fs.existsSync(raw)) throw new Error("the vocal track could not be read");
    const buf = fs.readFileSync(raw);
    const n = buf.byteLength >> 2, win = Math.round(sr * SUNG_STEP_SECONDS);
    const rms: number[] = [];
    for (let i = 0; i + win <= n; i += win) { let s = 0; for (let k = 0; k < win; k++) { const v = buf.readFloatLE((i + k) * 4); s += v * v; } rms.push(Math.sqrt(s / win)); }
    ok = true;
    return { phrases: realSinging(sungPhrases(rms)), file: stem, breaths: breathStarts(rms) };
  } finally {
    for (const f of ok ? [raw] : [stem, raw]) { try { fs.unlinkSync(f); } catch { /* nothing to clean */ } }
  }
}
