/* THE SONG BEFORE THE VIDEO — the owner, 2027-01-01: "maybe we do the beats first then add the lyrics then if they like they
 * make video", "describe your beat and we bring it to life", "maybe to generate the beat they need to upload the or generate
 * the lyrics first?" — and, of the picture of it (the words → describe your beat → hear the song → the video): "do it".
 *
 * The plain rules of that flow, with nothing in them that needs a server: how words the maker brought are laid over a video's
 * scenes, what the beat reads like on the page, and whether a song that was heard is still the song of this video. */
import { googleLines, googleSings } from "./mv-song.ts";

/** The most of their own words that are taken: three minutes of a fast rap is about 90 short lines. */
export const OWN_WORDS_MAX = 4000;
const LINE_MAX = 140;

/** Their words as lines to sing: blank lines, section names ("[Chorus]", "Verse 2:") and list marks are not sung. */
export function lyricLinesOf(text: string | null | undefined): string[] {
  return String(text || "").slice(0, OWN_WORDS_MAX).split(/\r?\n|\s\/\s/)
    .map((l) => l.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, "").replace(/\s+/g, " ").trim())
    .filter((l) => l && /[\p{L}\p{N}]/u.test(l) && !/^[[({].*[\])}]$/.test(l) && !/^(?:pre-?\s?)?(?:intro|verse|chorus|hook|bridge|outro|refrain)\s*\d*\s*:?$/i.test(l))
    .map((l) => l.slice(0, LINE_MAX));
}

/** One line broken at its breath: after a comma near its middle, else between the two middle words. */
function halves(line: string): [string, string] | null {
  const w = line.split(" ");
  if (w.length < 4) return null;
  const mid = w.length / 2;
  let at = Math.round(mid), best = Infinity;
  for (let i = 2; i <= w.length - 2; i++) { const d = Math.abs(i - mid) - (/[,;:.!?—]$/.test(w[i - 1]) ? 1.6 : 0); if (d < best) { best = d; at = i; } }
  return [w.slice(0, at).join(" "), w.slice(at).join(" ")];
}

/** THEIR WORDS OVER THE SCENES, in order and word for word: one caption a scene, its lines joined by " / ". Fewer lines than
 *  scenes: the longest are broken at a breath, and when there is nothing left to break the words come round again. */
export function spreadLines(lines: ReadonlyArray<string>, scenes: number): string[] {
  const n = Math.max(1, Math.floor(scenes));
  let parts = lines.filter(Boolean).slice();
  if (!parts.length) return Array.from({ length: n }, () => "");
  while (parts.length < n) {
    let at = -1, len = 0;
    parts.forEach((p, i) => { const l = p.split(" ").length; if (l > len && halves(p)) { len = l; at = i; } });
    if (at < 0) break;
    parts.splice(at, 1, ...halves(parts[at])!);
  }
  const round = parts.slice();
  while (parts.length < n) parts = parts.concat(round).slice(0, n);
  return Array.from({ length: n }, (_, i) => parts.slice(Math.floor((i * parts.length) / n), Math.floor(((i + 1) * parts.length) / n)).join(" / "));
}

/** About how many short lines a song of this length holds — for the line under the box. */
export function linesHeld(genre: string, seconds: number): number {
  if (seconds >= 60) return googleSings(genre) ? googleLines(seconds) : Math.max(4, Math.round(seconds / 4.2));
  // (the 30-second engine, measured on its own takes: rap 2.7 s a line, rock and R&B about 5)
  return Math.max(2, Math.round(seconds / (genre === "rap" ? 3.6 : 5)));
}
/** …and how theirs sit in it. "long" is the one that costs them words: the end of the song would not fit the video. */
export function wordsFit(genre: string, seconds: number, lines: number): "none" | "short" | "fits" | "long" {
  if (!lines) return "none";
  const held = linesHeld(genre, seconds);
  return lines > held * 1.3 + 1 ? "long" : lines < held * 0.6 ? "short" : "fits";
}

/** What the song is "about", for everything that asks, when all we have is their words: the first line. */
export const topicOfWords = (text: string): string => (lyricLinesOf(text)[0] || "").slice(0, 120);

/** The beat as the page says it and takes it back: without our own mark on it (mv-songcraft.ts HARD_MARK). */
export const beatShown = (mood: string | null | undefined): string => String(mood || "").replace(/^\s*hard-hitting\s*[:,.]?\s*/i, "").replace(/\s+/g, " ").trim();

/** The words of a script as a job carries it — the JSON the page sent — one a scene. Anything else has none. */
export function captionsOfScript(raw: unknown): string[] {
  try {
    const o = (typeof raw === "string" ? JSON.parse(raw) : raw) as { scenes?: Array<{ caption?: unknown } | null> } | null;
    return Array.isArray(o?.scenes) ? o.scenes.map((s) => (typeof s?.caption === "string" ? s.caption : "")) : [];
  } catch { return []; }
}

const plain = (s: string | null | undefined): string => String(s || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
/** IS THE SONG THEY HEARD STILL THIS VIDEO'S? The same words in the same scenes, the same length — or it is sung again. */
export function songStillFits(song: { captions: string[]; sceneSeconds: number; genre?: string }, now: { captions: string[]; sceneSeconds: number; genre?: string }): boolean {
  return song.sceneSeconds === now.sceneSeconds && (!now.genre || !song.genre || song.genre === now.genre) && song.captions.length === now.captions.length && song.captions.every((c, i) => plain(c) === plain(now.captions[i]));
}
/** The lines that are really SUNG: a song sung again from fewer scenes to fit its length leaves the others' lines out (`kept`). */
export function sungCaptions(captions: string[], kept?: number[] | null): string[] {
  const sung = kept?.length ? captions.filter((_, i) => kept.includes(i)) : captions;
  return sung.some((c) => c.trim()) ? sung : captions;
}

/** EVERYTHING THE ROOM WAS SET TO when the song was made — kept with it, so that "Make the video" in the Archive opens the
 *  builder exactly there. What comes back is only ever the shapes the builder expects. */
export type SongSetup = {
  topic: string; genre: string; pace: string; seconds: number; aspect: "9:16" | "16:9" | "1:1"; lyrics: string;
  artist: string; artistGender: "m" | "f"; singVoice: boolean; customArtists: Array<{ img: string; name: string }>; cast: Array<{ img: string; name: string }>; feat: string[];
  style: string; /** the language it is sung in (mv-song.ts → SONG_LANGS); "" on a song kept before it could be picked */ lang: string; sound: string; set: string; own: string; /** what was asked of the voices, as the page compares it */ ask: string;
};
export function readSongSetup(raw: unknown): SongSetup | null {
  let o: Record<string, unknown>;
  try { const v: unknown = typeof raw === "string" ? JSON.parse(raw.slice(0, 60_000)) : raw; if (!v || typeof v !== "object" || Array.isArray(v)) return null; o = v as Record<string, unknown>; } catch { return null; }
  const s = (k: string, max: number): string => (typeof o[k] === "string" ? (o[k] as string).slice(0, max) : "");
  const people = (k: string): Array<{ img: string; name: string }> => (Array.isArray(o[k]) ? (o[k] as Array<{ img?: unknown; name?: unknown }>) : []).filter((x) => x && typeof x.img === "string" && x.img).slice(0, 12).map((x) => ({ img: String(x.img).slice(0, 2000), name: typeof x.name === "string" ? x.name.slice(0, 60) : "" }));
  const seconds = Number(o.seconds);
  if (!s("genre", 20) || !(seconds >= 5 && seconds <= 600)) return null;
  const aspect = s("aspect", 5);
  return {
    topic: s("topic", 600), genre: s("genre", 20), pace: s("pace", 12), seconds, aspect: aspect === "16:9" || aspect === "1:1" ? aspect : "9:16", lyrics: s("lyrics", 20),
    artist: s("artist", 2000), artistGender: o.artistGender === "f" ? "f" : "m", singVoice: o.singVoice === true, customArtists: people("customArtists"), cast: people("cast"),
    feat: (Array.isArray(o.feat) ? o.feat : []).filter((x): x is string => typeof x === "string").slice(0, 6).map((x) => x.slice(0, 2000)),
    style: s("style", 30), lang: s("lang", 5), sound: s("sound", 300), set: s("set", 220), own: s("own", OWN_WORDS_MAX), ask: s("ask", 4000),
  };
}
/** A song's own id: 16 hex characters and nothing else (it becomes a file name). */
export const cleanSongId = (id: unknown): string => (/^[a-f0-9]{16}$/.test(String(id || "")) ? String(id) : "");
