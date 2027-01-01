// Standalone AI Music generator (Creator section) — "describe a track, get a
// song." Mirrors createImage(): validate → run the model → persist → write ONE
// Asset row (type AUDIO) → return its id. Billed at TOKEN_COST.music (10) at
// enqueue in the route; the queue refunds on terminal failure.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { db } from "../db.server";
import { repCreate, repPoll, ffprobeDuration } from "./ugc-ad-pipeline.server";
import { persistRemoteAudio } from "./image-generation.server";

// meta/musicgen is a VERSIONED community model — it 404s on the versionless
// /models/{owner}/{name}/predictions endpoint, so it MUST be run via the
// /predictions endpoint with a pinned version. (Verified live: the models
// endpoint returns 404.) Pin bumps are a one-line change.
const MUSICGEN_VERSION = "671ac645ce5e552cc63a54a2bbff63fcf798043055d2dac5fc9e36a837eedcfb";

/** Start a musicgen prediction by version. Returns the prediction id. Mirrors
 *  the rate-limit tolerance of the repo's other create helpers. */
async function createMusicgen(input: Record<string, unknown>): Promise<string> {
  const token = process.env.REPLICATE_API_TOKEN;
  if (!token) throw new Error("REPLICATE_API_TOKEN not set");
  for (let a = 0; a < 6; a++) {
    const res = await fetch("https://api.replicate.com/v1/predictions", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ version: MUSICGEN_VERSION, input }),
    });
    if (res.status === 429) { await new Promise((r) => setTimeout(r, 12_000)); continue; }
    if (!res.ok) throw new Error(`musicgen create ${res.status}: ${(await res.text()).slice(0, 180)}`);
    return ((await res.json()) as { id: string }).id;
  }
  throw new Error("musicgen: rate-limited too long");
}

/** Music models can hand back a bare url, an array, or an object keyed
 *  audio/audio_out/audio_url. repPoll already unwraps string|string[]; this
 *  catches the object shapes too. Returns a url or throws. */
function audioUrlOf(raw: unknown, stage: string): string {
  if (typeof raw === "string" && raw) return raw;
  if (Array.isArray(raw) && typeof raw[0] === "string") return raw[0];
  const o = raw as { audio_out?: string; audio?: string | { url?: string }; audio_url?: string } | null;
  const url = o?.audio_out || o?.audio_url || (typeof o?.audio === "string" ? o.audio : o?.audio?.url);
  if (url) return url;
  throw new Error(`[music:${stage}] no audio url in result`);
}

/** Generate a music track from a free-text prompt and persist it as an AUDIO
 *  asset. Returns the new asset id. Throws on total engine failure (→ refund). */
export async function generateMusic(opts: {
  shopId: string;
  prompt: string;
  title?: string;
}): Promise<string> {
  const prompt = (opts.prompt || "").trim();
  if (!prompt) throw new Error("Describe the music you want.");

  // meta/musicgen — text → instrumental track, prompt-native, no lyrics, cheap.
  // stereo-large is pure text-to-music (no melody conditioning); a second config
  // (plain large) covers a schema/capacity hiccup. Total failure → queue refund.
  const attempts: Record<string, unknown>[] = [
    { prompt, duration: 12, output_format: "mp3", normalization_strategy: "peak", model_version: "stereo-large" },
    { prompt, duration: 10, output_format: "mp3", model_version: "large" },
  ];
  const errors: string[] = [];
  let remoteUrl = "";
  for (const input of attempts) {
    try {
      const id = await createMusicgen(input);
      const raw = (await repPoll(id, 5 * 60_000, "music")) as unknown;
      remoteUrl = audioUrlOf(raw, "musicgen");
      break;
    } catch (e) {
      errors.push((e as Error).message.slice(0, 180));
    }
  }
  if (!remoteUrl) throw new Error(`[music] every engine failed: ${errors.join(" | ")}`);

  const audioUrl = await persistRemoteAudio(remoteUrl);
  const title = (opts.title || prompt).slice(0, 80);
  const asset = await db.asset.create({
    data: {
      shopId: opts.shopId,
      type: "AUDIO",
      status: "PENDING",
      title,
      bodyJson: JSON.stringify({ audioUrl, prompt, engine: "musicgen" }),
      metaJson: JSON.stringify({ kind: "song", section: "creator", engine: "musicgen" }),
    },
  });
  return asset.id;
}

/** Generate a short musicgen track and return its ABSOLUTE disk path — a raw
 *  background-music bed for pipelines (faceless video), NOT a gallery asset. */
export async function musicBedToDisk(prompt: string): Promise<string> {
  const id = await createMusicgen({ prompt, duration: 12, output_format: "mp3", model_version: "stereo-large" });
  const raw = (await repPoll(id, 5 * 60_000, "music-bed")) as unknown;
  const url = audioUrlOf(raw, "music-bed");
  const res = await fetch(url);
  if (!res.ok) throw new Error(`music-bed fetch ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 2_000) throw new Error("music-bed came back empty");
  const dir = path.join(process.cwd(), "data", "renders");
  fs.mkdirSync(dir, { recursive: true });
  const fileName = `mbed-${Date.now()}-${crypto.randomBytes(6).toString("hex")}.mp3`;
  const filePath = path.join(dir, fileName);
  fs.writeFileSync(filePath, buf);
  return filePath;
}

const LYRIA = "google/lyria-3-pro";
/** Google's engines take one field: the length, the sound, then the words. Told where the words must be over, they are (10, 20
 *  and 30 s sheets were done by 10, 17 and 27-30 s); left to themselves they once chopped a line into a stutter ("the a one skips"). */
export const lyriaPrompt = (lyrics: string, style: string, seconds?: number): string => {
  const s = Math.round(seconds || 60);
  const open = s < 30 ? `The words start in the first second and are all done by ${s} seconds; after them only the beat plays.` : `A song about ${s} seconds long.`;
  return `${open} ${style} Vocals start ${s <= 30 ? "in the first second" : "within the first few seconds"}. One steady beat from the first second to the last: no stutter edits, no chopped or glitched vocals, no tape stops, no beat drop-outs.\n\nPerform exactly these lyrics, in this order, once through:\n\n${lyrics}`;
};

/** Generate a SUNG song (vocals + music) from lyrics via minimax/music-1.5 — the
 *  SAME engine the Anthem uses to sing — and return its ABSOLUTE disk path. For
 *  the Film engine's musical templates (music video, kids cartoon): a real sung
 *  track, not an instrumental bed. Falls back to music-01. Throws on total
 *  failure so the caller can fall back to musicBedToDisk. */
export async function singToDisk(lyrics: string, stylePrompt: string, opts: { fullLength?: boolean; minSeconds?: number; /** mv-songcraft.ts fullSongEngine */ fullModel?: string; /** how long the video is */ seconds?: number; /** mv-songcraft.ts shortSongEngine */ shortModel?: string; /** the style as the old short engine takes it */ oldStyle?: string } = {}): Promise<string> {
  // music-1.5 HARD-CAPS lyrics at 600 characters (E006) — longer input is rejected
  // outright, so trim here. `prompt` is REQUIRED on every attempt (422 without).
  // MEASURED 2026-11-16 (music-1.5, rap style): it sings the lyrics ONCE, starting
  // immediately, at roughly one line every 5 seconds, and stops when they run out —
  // 2 lines → 11s, 4 → 20s, 6 → 26s, 8 → 34s. It does NOT pad to a "full-length
  // track", so a 590-char sheet tops out around one minute; callers that need an
  // exact length fit the result (see fitSongToLength in the music-video pipeline).
  const raw = (lyrics || "").trim();
  const clean = raw.slice(0, 590);
  if (!clean) throw new Error("[sing] no lyrics");
  const style = stylePrompt || "catchy upbeat song with clear vocals";
  const old = opts.oldStyle && !opts.fullLength ? opts.oldStyle : style;
  const v15 = { model: "minimax/music-1.5", input: { lyrics: clean, prompt: old } as Record<string, unknown> };
  // FULL-LENGTH songs (the 1:00+ music-video lengths): music-2.5 takes 3,500 characters of lyrics and
  // sang a 30-line sheet as ONE 2:22 track (measured 2026-11-16), where 1.5 runs out at about a minute
  // and the video had to repeat the song. The owner heard that track and approved the sound. If 2.5 is
  // down, 1.5 still answers and the caller loops it to length exactly as before.
  const v25 = { model: "minimax/music-2.5", input: { lyrics: raw.slice(0, 3400), prompt: style } as Record<string, unknown> };
  // a genre whose singer was picked on another engine is sung there, and by 2.5 if that one fails
  // (Google's takes everything in one prompt and holds the length it is told: 60 → 62–70 s, 120 → 124 s, measured 2027-01-01. It was
  //  heard in English only, so a sheet in another alphabet goes to the usual engine.)
  const google = opts.fullModel === LYRIA;
  const otherAlphabet = /[^\p{Script=Latin}\p{Script=Hangul}\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Devanagari}\p{Script=Gurmukhi}\p{Script=Arabic}\p{Lm}\p{M}\P{L}]/u.test(raw);
  const first = !opts.fullModel || (google && otherAlphabet) ? v25
    : google ? { model: LYRIA, input: { prompt: lyriaPrompt(raw.slice(0, 3400), style, opts.seconds) } as Record<string, unknown> }
    : { ...v25, model: opts.fullModel };
  let full = first;
  const dir = path.join(process.cwd(), "data", "renders");
  fs.mkdirSync(dir, { recursive: true });
  const save = async (url: string): Promise<string> => {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`[sing] fetch ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 2_000) throw new Error("[sing] came back empty");
    const filePath = path.join(dir, `sing-${Date.now()}-${crypto.randomBytes(6).toString("hex")}.mp3`);
    fs.writeFileSync(filePath, buf);
    return filePath;
  };
  const errors: string[] = [];
  if (opts.fullLength) {
    // Up to TWO takes, keeping the longer. This engine picks its own tempo, so the same kind of sheet
    // comes back at different lengths (measured, tagged sheets: 15 lines → 82 s, 22 → 104 s, 30 → 139 s;
    // UNTAGGED sheets swung from 44 s to 108 s) — and a song that runs short of the video has to be
    // repeated to fill it. A 2-minute track takes ~2 minutes to generate, hence the longer leash.
    let best: { file: string; seconds: number } | null = null;
    let refused = 0;
    for (let take = 0; take < 2 + refused; take++) {
      try {
        const file = await save(audioUrlOf(await repPoll(await repCreate(full.model, full.input), 10 * 60_000, "sing"), full.model));
        let seconds = 0;
        try { seconds = ffprobeDuration(file); } catch { seconds = 0; }
        if (!best || seconds > best.seconds) best = { file, seconds };
        // (an engine that is told the length is not asked again for landing on it)
        if (!opts.minSeconds || seconds >= (full.model === LYRIA ? (opts.seconds || 60) - 4 : opts.minSeconds)) break;
      } catch (e) { errors.push((e as Error).message.slice(0, 160)); console.error(`[sing] ${full.model} did not sing it: ${(e as Error).message.slice(0, 120)}`); if (full.model !== v25.model) refused = 1; full = v25; }
    }
    if (best) return best.file;
  }
  const quick = opts.shortModel && !opts.fullLength && !otherAlphabet ? [{ model: opts.shortModel, input: { prompt: lyriaPrompt(raw.slice(0, 1200), style, opts.seconds || 30) } as Record<string, unknown> }] : [];
  for (const a of [...quick, v15, v15, { model: "minimax/music-01", input: { lyrics: clean, prompt: old } as Record<string, unknown> }]) {
    try { return await save(audioUrlOf(await repPoll(await repCreate(a.model, a.input), 5 * 60_000, "sing"), a.model)); }
    catch (e) { errors.push((e as Error).message.slice(0, 160)); }
  }
  throw new Error(`[sing] every engine failed: ${errors.join(" | ")}`);
}
