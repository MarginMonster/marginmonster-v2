/* THE CUT EDITOR's captions (web.cut.$id.tsx — the owner, 2026-12-30: "add captions to this section", the Creator's
 * Trim / Captions / Speed box folded into the editor). Two halves:
 *
 *   cutHeard    — what is SAID in the video, word by word with its time, heard once and kept beside the picture strip;
 *                 the page lays those words over the scenes so each scene's caption is already written
 *   (the burn is film-captions.server.ts → captionFilm, called by the cut's own render in video-edit.server.ts)
 *
 * Nothing here can cost a cut: a video that could not be heard answers with no words, and the maker types their own. */

import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { repPoll, runFfmpeg } from "./ugc-ad-pipeline.server";
import { createWhisperx, wordsFromWhisperx } from "./faceless-video.server";
import { mirrorRender } from "./object-storage.server";
import { materializeSource } from "./video-edit.server";
import { spokenWords, type WordT } from "./narrated-core";

export type HeardWord = { word: string; start: number; end: number };
const rendersDir = () => path.join(process.cwd(), "data", "renders");
const keyOf = (url: string, lang: string) => crypto.createHash("sha1").update(`${url.replace(/^https?:\/\/[^/]+/i, "")}|${lang}`).digest("hex").slice(0, 20);
const going = new Map<string, Promise<HeardWord[]>>();

/** The words heard in a video, in the language named. Kept on disk once heard; asked twice at once, listened to once. */
export async function cutHeard(videoUrl: string, lang: string): Promise<HeardWord[]> {
  const key = keyOf(videoUrl, lang), kept = path.join(rendersDir(), `cutheard-${key}.json`);
  try { const v = JSON.parse(fs.readFileSync(kept, "utf8")); if (Array.isArray(v)) return v as HeardWord[]; } catch { /* not heard yet */ }
  const running = going.get(key);
  if (running) return running;
  const job = (async (): Promise<HeardWord[]> => {
    const base = (process.env.SHOPIFY_APP_URL || "").replace(/\/$/, "");
    if (!base || !process.env.REPLICATE_API_TOKEN) return [];
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "cuthear-")), name = `cuthear-${key}.mp3`, audio = path.join(rendersDir(), name);
    try {
      fs.mkdirSync(rendersDir(), { recursive: true });
      const src = await materializeSource(videoUrl, tmp);
      const info = String((await runFfmpeg(["-hide_banner", "-i", src])).stderr || "");
      // (a video with no sound has nothing said in it: remembered, never sent to be heard)
      if (!/Stream #\d+:\d+.*Audio:/.test(info)) { fs.writeFileSync(kept, "[]"); return []; }
      const ex = await runFfmpeg(["-y", "-i", src, "-vn", "-ac", "1", "-ar", "16000", "-b:a", "64k", audio]);
      if (ex.status !== 0 || !fs.existsSync(audio)) return [];
      try { await mirrorRender(name, fs.readFileSync(audio)); } catch { /* the disk copy is served */ }
      const words = (spokenWords(wordsFromWhisperx(await repPoll(await createWhisperx(`${base}/renders/${name}`, lang || "en"), 120_000, "cut-captions"))) as WordT[])
        .map((w) => ({ word: String(w.word || "").trim(), start: Math.round(w.start * 100) / 100, end: Math.round(w.end * 100) / 100 }))
        .filter((w) => w.word && Number.isFinite(w.start) && Number.isFinite(w.end));
      fs.writeFileSync(kept, JSON.stringify(words));
      return words;
    } finally {
      try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* best-effort */ }
      try { fs.rmSync(audio, { force: true }); } catch { /* best-effort */ }
    }
  })();
  going.set(key, job);
  try { return await job; } finally { going.delete(key); }
}
