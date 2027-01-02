/* REPAIR A SONG INSTEAD OF MAKING IT AGAIN (the owner, 2027-01-01: "they get a song and it's really close but they want to change it …
 * could a prompt be sent for a repair instead of total reroll").
 *
 * Two engines of the same house on fal (their own pages, read that day):
 *   fix a part   mureka/api/song/edit — sings new words over one stretch of the song (3 seconds or longer) and leaves the rest. $0.10
 *   new beat     mureka/v9.5/song/remix — the same words over music described afresh. $0.50
 * Either takes the song by an id from their upload ($0.01, 10 MB at most, good only for the purpose it was uploaded for).
 * A PART is a customer's, in "Change the words" (he heard it, 2027-01-02: "cant even tell"): repairLines, below. A new beat is not — it came
 * back 1:44 long with a 19-second opening for a song of 30 — and stays on the operator's bench (api.lab-song-repair.tsx). */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import type { LineRun } from "./mv-own-song";

const EDIT = "mureka/api/song/edit", REMIX = "mureka/v9.5/song/remix", UPLOAD = "mureka/api/files/upload";
export const MIN_REPAIR_MS = 3000;

type Obj = Record<string, unknown>;
const auth = () => ({ Authorization: `Key ${process.env.FAL_KEY}`, "content-type": "application/json" });

/** One call on fal's queue, followed to its end. A lost status read is asked again; a deadline is a failure, never an answer. */
async function run(model: string, input: Obj, maxMs: number): Promise<Obj> {
  if (!process.env.FAL_KEY) throw new Error("FAL_KEY not set");
  const sent = await fetch(`https://queue.fal.run/${model}`, { method: "POST", headers: auth(), body: JSON.stringify(input) });
  if (!sent.ok) throw new Error(`${model} ${sent.status}: ${(await sent.text()).slice(0, 240)}`);
  const q = (await sent.json()) as { status_url?: string; response_url?: string };
  if (!q.status_url || !q.response_url) throw new Error(`${model}: no queue address`);
  const until = Date.now() + maxMs;
  while (Date.now() < until) {
    await new Promise((r) => setTimeout(r, 2500));
    const st = await fetch(q.status_url, { headers: auth() }).then((r) => (r.ok ? (r.json() as Promise<{ status?: string }>) : null)).catch(() => null);
    if (st?.status !== "COMPLETED") continue;
    const res = await fetch(q.response_url, { headers: auth() });
    if (!res.ok) throw new Error(`${model} ${res.status}: ${(await res.text()).slice(0, 240)}`);
    return (await res.json()) as Obj;
  }
  throw new Error(`${model}: no answer in ${Math.round(maxMs / 1000)} s`);
}

async function upload(songUrl: string, purpose: "audio" | "remix"): Promise<string> {
  const id = (await run(UPLOAD, { file_url: songUrl, purpose }, 3 * 60_000)).id;
  if (typeof id !== "string" || !id) throw new Error("the song could not be handed over");
  return id;
}
const audioOf = (out: Obj): string => {
  const a = out.audio as { url?: unknown } | undefined;
  if (typeof a?.url !== "string" || !/^https:\/\//.test(a.url)) throw new Error("no song came back");
  return a.url;
};

/** New words over one stretch of the song; everything before and after is left as it was sung. */
export async function repairPart(o: { songUrl: string; startMs: number; endMs: number; words: string }): Promise<string> {
  const a = Math.max(0, Math.round(o.startMs)), b = Math.round(o.endMs);
  if (!(b - a >= MIN_REPAIR_MS)) throw new Error("a part has to be three seconds or longer");
  if (!o.words.trim()) throw new Error("no words to sing");
  return audioOf(await run(EDIT, { upload_audio_id: await upload(o.songUrl, "audio"), edit_start: a, edit_end: b, lyrics: o.words.trim() }, 8 * 60_000));
}
/** The same words over another beat. */
export async function remixBeat(o: { songUrl: string; beat: string; words: string }): Promise<string> {
  return audioOf(await run(REMIX, { upload_audio_id: await upload(o.songUrl, "remix"), prompt: o.beat.trim().slice(0, 1024), lyrics: o.words.trim().slice(0, 5000), num_outputs: 1 }, 10 * 60_000));
}

/** THE LINES THAT CHANGED, SUNG AGAIN IN THEIR PLACE, and the rest of the song as it was. It is heard where each line is sung, those
 *  seconds are given their new words, and the new words are listened for before anyone is handed it. Returns the new file's path;
 *  throws when it could not be done well, and the song they have is untouched. */
export async function repairLines(o: { songPath: string; was: string[]; now: string[]; runs: LineRun[] }): Promise<string> {
  const { repairSpan } = await import("./mv-own-song");
  const { publicWebUrl } = await import("./public-url");
  const { download, ffprobeDuration, runFfmpeg } = await import("./ugc-ad-pipeline.server");
  const { mirrorRender } = await import("./object-storage.server");
  const { lyricWordTimes, sceneLineTimes } = await import("./lyric-sync");
  const { hearSong } = await import("./film-captions.server");
  const { vocalTrack } = await import("./vocal-track.server");
  const urlOf = (file: string) => `${publicWebUrl()}/renders/${path.basename(file)}`;
  const hear = async (file: string, lines: string[]) => {
    const vt = await vocalTrack(urlOf(file));
    try { return await hearSong({ songPath: vt.file, lyricLines: lines }); } finally { try { fs.unlinkSync(vt.file); } catch { /* nothing to clean */ } }
  };
  const seconds = ffprobeDuration(o.songPath);
  const times: Array<{ start: number; end: number } | null> = o.was.map(() => null);
  for (const t of sceneLineTimes(o.was.map((caption) => ({ caption })), await hear(o.songPath, o.was))) times[t.scene] = { start: t.start, end: t.end };
  const spans: Array<LineRun & { start: number; end: number }> = [];
  for (const r of o.runs) {
    const last = spans[spans.length - 1];
    if (last && r.from <= last.to + 1) { // (two changes so close that the first stretch, grown, reaches the second)
      const both = repairSpan(times, { from: last.from, to: Math.max(last.to, r.to) }, seconds);
      if (!both) throw new Error("the changed lines could not be found in the song");
      spans[spans.length - 1] = both;
      continue;
    }
    const s = repairSpan(times, r, seconds);
    if (!s) throw new Error("the changed lines could not be found in the song");
    spans.push(s);
  }
  const ours: string[] = [];
  let file = o.songPath, done = "";
  try {
    for (const s of spans) {
      const words = o.now.slice(s.from, s.to + 1);
      let good = "";
      for (let go = 0; go < 2 && !good; go++) {
        const stem = path.join(path.dirname(o.songPath), `mvline-${Date.now()}-${crypto.randomBytes(6).toString("hex")}`), raw = `${stem}.raw.mp3`, out = `${stem}.mp3`;
        try {
          await download(await repairPart({ songUrl: urlOf(file), startMs: s.start * 1000, endMs: s.end * 1000, words: words.join("\n") }), raw);
          const came = ffprobeDuration(raw);
          if (Math.abs(came - seconds) > 0.6) throw new Error(`it came back ${came.toFixed(1)} s long, not ${seconds.toFixed(1)}`);
          const r = await runFfmpeg(["-y", "-i", raw, "-af", "apad", "-t", seconds.toFixed(3), "-c:a", "libmp3lame", "-b:a", "320k", out]);
          if (r.status !== 0 || !fs.existsSync(out)) throw new Error("it could not be saved");
        } finally { try { fs.unlinkSync(raw); } catch { /* nothing to clean */ } }
        ours.push(out);
        try { await mirrorRender(path.basename(out), fs.readFileSync(out)); } catch { /* the disk copy is served */ }
        let part = 1;
        try {
          const t = lyricWordTimes(words, (await hear(out, words)).filter((w) => w.end > s.start - 0.3 && w.start < s.end + 0.3));
          part = t.total ? t.matched / t.total : 1;
        } catch (e) { console.error(`[song-repair] the new words could not be listened for: ${e instanceof Error ? e.message.slice(0, 120) : e}`); }
        console.log(`[song-repair] ${s.start.toFixed(1)}–${s.end.toFixed(1)} s sung again, ${Math.round(part * 100)}% of its new words heard`);
        if (part >= 0.4) good = out;
      }
      if (!good) throw new Error("the new words were not sung");
      file = good;
    }
    done = file;
    return file;
  } finally { for (const f of ours) if (f !== done) { try { fs.unlinkSync(f); } catch { /* nothing to clean */ } } }
}
