/* A SONG IN THE MAKING IS NEVER LOST — the owner, 2027-01-01, having left the page while a song was sung: "nothing in archive shows
 * loading, then trying to navigate back to check on it, the music video hub is reset and gives the vibe all progress was lost". The Music
 * room keeps, in this browser, where its song had got to and everything it was set to; it opens there again. */
import { readSongSetup, type SongSetup } from "./mv-own-song.ts";

export const ROOM_SONG_KEY = "mm-mv-room-song";
/** as long as the server keeps a finished job's answer */
export const ROOM_SONG_MS = 24 * 60 * 60 * 1000;
/** writing: the words are on their way · written: they are here, nothing is sung · singing: its ticket is `job` · ready: here it is */
export type RoomSongAt = "writing" | "written" | "singing" | "ready";
export type RoomSong<S = unknown, T = unknown> = {
  at: number; state: RoomSongAt; /** the room's address, and so its type */ where: string; setup: SongSetup;
  ask?: string; job?: string; treatment?: T; song?: S; captions?: string[]; /** they said yes to it: the steps after it are open */ yes?: boolean;
};
const ROOM = /^\/web\/film\?room=music(&way=[a-z]{3,20})?$/;

export function packRoomSong(r: Omit<RoomSong, "at">, now: number): string {
  const s = JSON.stringify({ ...r, at: now });
  return s.length <= 400_000 ? s : "";
}
export function readRoomSong<S, T>(raw: string | null | undefined, now: number): RoomSong<S, T> | null {
  try {
    const o = JSON.parse(raw || "null") as (RoomSong<S, T> & { treatment?: { scenes?: unknown } }) | null;
    if (!o || !(now - Number(o.at || 0) < ROOM_SONG_MS) || !ROOM.test(String(o.where || ""))) return null;
    const setup = readSongSetup(o.setup);
    if (!setup) return null;
    const words = Array.isArray(o.treatment?.scenes) && o.treatment!.scenes.length > 0;
    if (o.state === "writing") return { at: o.at, state: o.state, where: o.where, setup };
    if (!words) return null;
    const base = { at: o.at, where: o.where, setup, treatment: o.treatment, ask: typeof o.ask === "string" ? o.ask : "" };
    const url = String((o.song as { url?: unknown } | undefined)?.url || "");
    const had = url.startsWith("/renders/") && Array.isArray(o.captions) ? { song: o.song, captions: o.captions.map(String) } : null;
    // (a song being CHANGED is still there as it was, should the change not work out)
    if (o.state === "singing" && /^[a-f0-9]{24}$/.test(String(o.job || ""))) return { ...base, state: "singing", job: o.job, ...(had || {}) };
    if (o.state === "ready" && had) return { ...base, state: "ready", ...had, yes: o.yes === true };
    return { ...base, state: "written" };
  } catch { return null; }
}
