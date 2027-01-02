/* THE HANDS SAY THE WORDS, the half that hears and asks (mv-hands.ts says why). Two or three cents and under a minute a video, beside its
 * other first steps. Never costs a video anything else: whatever goes wrong here, its shots are filmed as they always were. */
import fs from "node:fs";
import { anthropicText } from "./anthropic.server";
import { HANDS_SCHEMA, handsAsk, readHits, shotWords, type HandShot, type Hit, type SungWord } from "./mv-hands";

export const handsOn = (): boolean => (process.env.MV_HANDS || "").trim().toLowerCase() !== "off";

/** Every word of the finished song with its time: the lyric as it was written where it was heard, else the words as they were heard. */
async function wordsOfSong(songPath: string, songUrl: string, lines: string[], jobId?: string): Promise<SungWord[]> {
  const { hearSong } = await import("./film-captions.server");
  const { lyricWordTimes } = await import("./lyric-sync");
  let file = songPath, stem = "";
  // (heard on the voice alone: under a full beat a recognizer puts words seconds out)
  try { stem = (await (await import("./vocal-track.server")).vocalTrack(songUrl)).file; file = stem; }
  catch (e) { console.error(`[mv-hands] the voice could not be taken out of the song, it is heard whole: ${e instanceof Error ? e.message.slice(0, 120) : e}`); }
  try {
    const heard = await hearSong({ songPath: file, lyricLines: lines, jobId });
    const t = lyricWordTimes(lines, heard);
    return (t.total && t.matched >= t.total * 0.5 ? t.timed : heard).map((w) => ({ word: w.word, start: w.start, end: w.end }));
  } finally { if (stem) try { fs.unlinkSync(stem); } catch { /* nothing to clean */ } }
}

export async function handsFor(o: { songPath: string; songUrl: string; captions: string[]; shots: Array<{ n: number; visual: string }>; D: number; genre: string; genreLabel: string; jobId?: string }): Promise<Record<number, Hit[]>> {
  if (!handsOn() || !o.shots.length) return {};
  try {
    const lines = o.captions.flatMap((c) => c.split(/\s*\/\s*/)).map((l) => l.trim()).filter(Boolean);
    const words = await wordsOfSong(o.songPath, o.songUrl, lines, o.jobId);
    const shots: HandShot[] = o.shots.map((s) => ({ ...s, words: shotWords(words, s.n, o.D) })).filter((s) => s.words.length > 1);
    if (!shots.length) return {};
    const ask = async (these: HandShot[]): Promise<Record<number, Hit[]>> => {
      const raw = await anthropicText(handsAsk({ genre: o.genre, genreLabel: o.genreLabel, shots: these, D: o.D }), { model: "claude-sonnet-5", maxTokens: 900 + these.length * 420, jsonSchema: { name: "hands", schema: HANDS_SCHEMA as unknown as Record<string, unknown>, strict: true } });
      let got: Record<number, Hit[]> = {};
      try { got = readHits(JSON.parse(raw), these, o.D); } catch { /* not an answer: said below */ }
      if (!Object.keys(got).length) console.error(`[mv-hands] nothing could be taken of the answer: ${raw.replace(/\s+/g, " ").slice(0, 240)}`);
      return got;
    };
    const hits = await ask(shots);
    // ASKED AGAIN for a shot that got none (2027-01-02: one answer in three was empty, and a paid video was filmed without them)
    for (let again = 0; again < 2; again++) {
      const left = shots.filter((s) => !hits[s.n]);
      if (!left.length) break;
      try { Object.assign(hits, await ask(left)); } catch (e) { console.error(`[mv-hands] asked again, no answer: ${e instanceof Error ? e.message.slice(0, 120) : e}`); }
    }
    console.log(`[mv-hands] ${Object.keys(hits).length} of ${o.shots.length} singing shots have their gestures (${Object.values(hits).reduce((n, h) => n + h.length, 0)} words)`);
    return hits;
  } catch (e) { console.error(`[mv-hands] filmed without them: ${e instanceof Error ? e.message.slice(0, 160) : e}`); return {}; }
}
