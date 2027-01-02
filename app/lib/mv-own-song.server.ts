/* THE SONG BEFORE THE VIDEO, the server's half (mv-own-song.ts says what it is): a song that was made and heard is kept here,
 * on the account it was made for, and handed to the video as its finished song — so the film is made of the very take the maker
 * said yes to, and is never sung again behind their back. */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { db } from "../db.server";
import { anthropicText } from "./anthropic.server";
import { beatShown, cleanSongId, readSongSetup, songStillFits, type SongSetup } from "./mv-own-song";

export type KeptSong = {
  id: string; shopId: string; at: number; /** the finished song, a file name in /renders */ file: string;
  captions: string[]; sceneSeconds: number; genre: string;
  /** whose picture stars, when it is sung in their own voice */ star: string; voiced: boolean;
  /** the features whose verse is in it, by name */ featured: string[];
  /** what was ASKED of its voices: the star's own voice, and whose verses (an ask that could not be met is not asked again) */ askedVoice: boolean; askedFeatures: string[];
  title?: string; seconds?: number; /** the whole song as it was written, and what the room was set to: opened again from the Archive */ treatment?: unknown; setup?: SongSetup | null;
  /** the scenes whose lines are sung, when the singer had no time for them all */ kept?: number[];
};
// (ON THE DISK THAT STAYS — data/renders is the mounted one; "data/mv-songs" was wiped by every release, and with it every song's way
//  to its video: found on the live site, 2027-01-01. A folder of its own: the cleanup looks at files only, and /renders/<file> serves none of it.)
const DIR = () => path.join(process.cwd(), "data", "renders", "mv-songs");
const RENDERS = () => path.join(process.cwd(), "data", "renders");
const fileOf = (id: string) => path.join(DIR(), `${id}.json`);

/** How many songs an account may have made in a day: a song costs us about 10 cents, and hearing one is free. */
export const SONGS_A_DAY = 12;

export function keepSong(s: Omit<KeptSong, "id" | "at">): KeptSong {
  const rec: KeptSong = { ...s, id: crypto.randomBytes(8).toString("hex"), at: Date.now() };
  fs.mkdirSync(DIR(), { recursive: true });
  fs.writeFileSync(fileOf(rec.id), JSON.stringify(rec));
  return rec;
}
/** A kept song — for the account it was made for, and only while its file is still there. */
export function songOf(shopId: string, id: unknown): (KeptSong & { path: string }) | null {
  const clean = cleanSongId(id);
  if (!clean) return null;
  try {
    const rec = JSON.parse(fs.readFileSync(fileOf(clean), "utf8")) as KeptSong;
    const file = path.join(RENDERS(), path.basename(rec.file || ""));
    return rec.shopId === shopId && !!rec.file && fs.existsSync(file) ? { ...rec, path: file } : null;
  } catch { return null; }
}
/** EVERY SONG HAS ITS SPOT IN THE ARCHIVE (the owner, 2027-01-01: "every song needs a spot in archive for customers homie"): on the
 *  Music shelf, with its words — kept the moment it is made, so a page closed on the way loses nothing. Never fails a song. */
export async function archiveSong(o: { shopId: string; file: string; title: string; captions: string[]; mood?: string; genre: string; seconds: number; songId?: string }): Promise<string> {
  try {
    const lyrics = o.captions.flatMap((c) => c.split(/\s*\/\s*/)).map((l) => l.trim()).filter(Boolean).join("\n");
    const a = await db.asset.create({ data: {
      shopId: o.shopId, type: "AUDIO", status: "PENDING", title: (o.title || "Your song").slice(0, 80),
      bodyJson: JSON.stringify({ audioUrl: `/renders/${path.basename(o.file)}`, lyrics, prompt: beatShown(o.mood).slice(0, 500), ...(o.songId ? { songId: o.songId } : {}) }),
      metaJson: JSON.stringify({ kind: "song", section: "creator", engine: "musicvideo", genre: o.genre, seconds: o.seconds }),
    } });
    return a.id;
  } catch (e) { console.error(`[mv-song] the song could not be put in the Archive: ${e instanceof Error ? e.message.slice(0, 160) : e}`); return ""; }
}
/** A song a video sang for itself (its words were changed after it was heard, or it was never heard): it gets its spot too. */
export async function archiveVideosSong(o: Parameters<typeof archiveSong>[0]): Promise<void> {
  const there = await db.asset.findFirst({ where: { shopId: o.shopId, type: "AUDIO", bodyJson: { contains: path.basename(o.file) } }, select: { id: true } }).catch(() => null);
  if (!there) await archiveSong(o);
}
/** "MAKE THE VIDEO" on a song in the Archive: the builder is handed the song, its words and what the room was set to. */
export async function songToOpen(shopId: string, assetId: string): Promise<{ song: { id: string; url: string; seconds: number; voiced: boolean; kept?: number[] }; treatment: unknown; setup: SongSetup; captions: string[] } | null> {
  const a = await db.asset.findFirst({ where: { id: assetId, shopId, type: "AUDIO" }, select: { bodyJson: true } });
  let id = "";
  try { id = cleanSongId((JSON.parse(a?.bodyJson || "{}") as { songId?: unknown }).songId); } catch { /* not one of these */ }
  const s = songOf(shopId, id);
  const setup = s ? readSongSetup(s.setup) : null;
  return s && setup && s.treatment ? { song: { id: s.id, url: `/renders/${path.basename(s.file)}`, seconds: s.seconds || 0, voiced: s.voiced, ...(s.kept?.length ? { kept: s.kept } : {}) }, treatment: s.treatment, setup, captions: s.captions } : null;
}

const asked = new Map<string, number[]>();
/** One more song for this account today? (Counted when it is ASKED for: a failed one cost us too.) */
export function mayMakeSong(shopId: string, now = Date.now()): boolean {
  const day = (asked.get(shopId) || []).filter((t) => now - t < 86_400_000);
  if (day.length >= SONGS_A_DAY) { asked.set(shopId, day); return false; }
  asked.set(shopId, [...day, now]);
  return true;
}

/** WHAT A VIDEO'S JOB CARRIES SO THAT IT USES THE SONG THEY HEARD: the pipeline's own "already sung" marks
 *  (music-video-pipeline.server.ts → resume). {} when the song is not this video's any more — other words, another length,
 *  another star's voice — and the job sings it itself, as every video did before. */
export function songForJob(shopId: string, id: unknown, now: { captions: string[]; sceneSeconds: number; genre: string; star: string; voice: boolean; features: string[] }): Record<string, unknown> {
  const s = songOf(shopId, id);
  const names = (a: string[]) => a.map((n) => n.trim().toLowerCase()).sort().join("|");
  if (!s || !songStillFits(s, now) || (s.askedVoice && s.star !== now.star) || s.askedVoice !== now.voice || names(s.askedFeatures) !== names(now.features)) return {};
  return {
    ckSong: s.path, ckSongFit: s.path,
    // (sung as it was HEARD: a voice that could not be put on it then is not put on it now)
    ...(s.voiced ? { ckSongVoice: s.path } : { filmSingVoice: false }),
    ...(s.featured.length ? { ckSongFeat: s.path, ckFeatNames: s.featured.join("|") } : { filmFeatureVoices: [] }),
    ...(s.kept?.length ? { ckSongKept: s.kept.join(",") } : {}),
  };
}

/** CHANGE THE BEAT, in their own words: the beat there is, and what they want of it → the beat to sing it on. */
export async function changeBeat(beat: string, want: string, genreLabel: string): Promise<string> {
  const raw = await anthropicText(
    `You are a working record producer. This is the beat of a ${genreLabel} song:\n"${beat.slice(0, 500)}"\n\nThe artist wants it changed: "${want.slice(0, 600)}"\n\n` +
    `Write the beat to play now, in 18 to 35 words: a tempo in bpm, what the drums play, and the real, nameable instruments with what they play. Do what the artist asked, fully and first — if they describe a whole new beat, it is that one; if they ask for one change, keep the rest. Nothing about the voice, no sound effects, no gimmicks they did not ask for, no artist or song names.`,
    { model: "claude-sonnet-5", maxTokens: 300, jsonSchema: { name: "beat", schema: { type: "object", properties: { beat: { type: "string" } }, required: ["beat"], additionalProperties: false } } },
  );
  const next = String((JSON.parse(raw) as { beat?: unknown }).beat || "").replace(/\s+/g, " ").trim().slice(0, 500);
  return next || want.slice(0, 300);
}
