/* HOW MUCH SONG A MUSIC VIDEO NEEDS — and which engine sings it.
 *
 * The video is cut to exactly the length that was picked, and the song is fit to it: a song that is too
 * long is trimmed with a fade, a song that is too SHORT is repeated. The first live 30-second videos of
 * five-second scenes (2026-11-21) were given six lines and had sung them all by 15–17 seconds — the
 * second half of each video was the first half's words again, the lyrics on screen stopped, and a
 * co-star's featured verse was a repeat of the opening.
 *
 * So the lyric budget is no longer a guess at "a line every five seconds". The engines were measured
 * (2026-11-22: the same plain nine-word lines sung in each genre's own style, timed word by word):
 *
 *   SHORT engine (minimax/music-1.5 — 590 characters of lyrics at most): it sings the sheet ONCE at a
 *   pace set by the genre, then stops, plays on without words, or makes words up (the track itself came
 *   back anywhere from 26 seconds to over four minutes for the same kind of sheet — only the pace is
 *   steady). Rap 3.2 and 3.5 words a second; rock 3.25; pop 2.1, 2.2, 2.3; R&B 2.4; country 1.7 and
 *   2.2. It usually starts singing in the first second — but one country song and one R&B song opened
 *   with 10–12 seconds of music.
 *
 *   FULL-LENGTH engine (minimax/music-2.5 — 3,400 characters): takes a tagged sheet and arranges a whole
 *   song at a steady 4.4–5.5 seconds a line whatever the genre. It ALWAYS opens with about fifteen
 *   seconds of music, [Intro] tag or not (15.0 s without it, 16.8 s with) — so it is for videos of a
 *   minute and up only: a shorter video cannot spend half its length waiting for the first word.
 *
 * Either engine's opening is then cut down to a few seconds before the first word (the pipeline's
 * trimSongIntro), so the singing starts while the opening shot is still on screen.
 *
 * The writer (film-engine) and the render (music-video-pipeline) both ask HERE, so the song that is
 * written is the song the engine it is given to can sing. Pure and import-free. */

export type SongEngine = "short" | "full";

/** Words a second the SHORT engine sings, by genre (measured — see above).
 *  POP is set from the live videos, not the bench: three finished 30-second pop videos sang 59 words in
 *  29.0 s, 60 in 29.3 s and 55 in 28.8 s — 2.0 a second, where the long bench sheets gave 2.1-2.3. At 2.2
 *  each scene's words ran half a second late and the song's last line was cut by the end of the video. */
export const SING_RATE: Record<string, number> = {
  // Google's engine (googleSings), measured 2027-01-01 on its 30-second takes: rap 66 words in 27 s, rock 40 in 29 s, R&B 46 in
  // 29.5 s; pop from its one-minute take, 110 in 61 s. It keeps the length it is told: 10, 20 and 30 s sheets were done by 10, 17 and 27-30.
  rap: 2.45, rock: 1.45, pop: 1.8, rnb: 1.6, country: 2.0,
  // THE WORLD'S GENRES, measured the same day on one 30-second take each, in its own language: reggaeton 62 words, Afrobeats 71,
  // K-Pop 45 (Korean), Bollywood 63 (Hindi), reggae 83, Arabic 42, house 44
  latin: 2.1, afro: 2.35, kpop: 1.55, desi: 2.1, reggae: 2.6, arabic: 1.45, electronic: 1.55,
  // the engine before it, which still sings these where Google's does not (a sheet in another alphabet)
  "rap@old": 3.2, "rock@old": 3.2, "pop@old": 2.05, "rnb@old": 2.3,
};
/** The genres Google's engine sings (the owner's ears, 2027-01-01: "3 on all" for rap and rock, "rnb google is the best",
 *  pop "they are all good"). Country stays where he passed it. */
export const googleSings = (genre: string | null | undefined): boolean => ["rap", "rock", "pop", "rnb", "latin", "afro", "kpop", "desi", "reggae", "arabic", "electronic"].includes(genre || "");
/** THE LANGUAGES A SONG CAN BE IN (the owner, 2027-01-01: "Dont forget that we are global"): each one was sung by Google's engine
 *  and read back against its own sheet that day. `name` is what the writer is told, script and all; `native` is what the page shows. */
export const SONG_LANGS: Readonly<Record<string, { name: string; native: string }>> = {
  en: { name: "English", native: "English" },
  es: { name: "Spanish", native: "Español" },
  pt: { name: "Brazilian Portuguese", native: "Português" },
  fr: { name: "French", native: "Français" },
  de: { name: "German", native: "Deutsch" },
  hi: { name: "Hindi (everyday spoken Hindi, in Devanagari script)", native: "हिन्दी" },
  ur: { name: "Urdu (everyday spoken Urdu, in Urdu script)", native: "اردو" },
  pa: { name: "Punjabi (everyday spoken Punjabi, in Gurmukhi script)", native: "ਪੰਜਾਬੀ" },
  ar: { name: "Arabic (everyday spoken Arabic as pop songs use it, in Arabic script)", native: "العربية" },
  ko: { name: "Korean (in Hangul; a few English words in the hook are fine)", native: "한국어" },
  ja: { name: "Japanese", native: "日本語" },
  zh: { name: "Simplified Chinese (Mandarin)", native: "中文" },
};
export const songLangOf = (v: unknown): string => { const k = String(v ?? "").trim().toLowerCase().slice(0, 2); return SONG_LANGS[k] ? k : ""; };
/** What a genre is sung in where nobody has said: the language its own stars sing it in. */
const GENRE_LANG: Readonly<Record<string, string>> = { latin: "es", kpop: "ko", desi: "hi", arabic: "ar" };
/** The language this song is in: the one tapped, else the genre's own, else the account's. An Urdu account's Bollywood stays Urdu. */
export const songLangFor = (genre: string, picked: unknown, account: unknown): string => {
  const mine = songLangOf(account) || "en";
  return songLangOf(picked) || (genre === "desi" && ["ur", "pa"].includes(mine) ? mine : GENRE_LANG[genre]) || mine;
};
export const GOOGLE_LANGS: readonly string[] = Object.keys(SONG_LANGS);
/** The pace key of a genre in a language (SING_RATE): the old engine's where that is who will sing it. */
export const paceKey = (genre: string, lang: string): string => (googleSings(genre) && !GOOGLE_LANGS.includes(lang) ? `${genre}@old` : genre);
/** How many lines that engine is given for a video of a minute or more: about 4.6 s a line (12-14 lines in its 60-64 s takes). */
export const googleLines = (videoSecs: number): number => Math.max(4, Math.round(videoSecs / 4.6));
const DEFAULT_RATE = 2.2;

/** The most words the short engine's lyric limit holds (590 characters ≈ 6 a word with its space). */
export const SHORT_ENGINE_WORDS = 95;

/** Seconds a line takes on the full-length engine. A touch under what was measured (4.4–5.5), so the song
 *  comes out a little LONGER than the video and is trimmed, never repeated. */
export const FULL_LINE_SECONDS = 4.2;

/** A video of a minute or more is the full-length engine's; anything shorter is the short engine's. */
export const FULL_SONG_SECONDS = 60;

/** The most music a song may open with before its first word, and how much is left when it is cut down. */
export const INTRO_MAX_SECONDS = 5;
export const INTRO_KEEP_SECONDS = 3.5;

const rateOf = (genre: string | null | undefined): number => SING_RATE[genre || ""] || DEFAULT_RATE;

/* THE TEMPO DECIDES THE COUNT, AND THE RENDER CHECKS IT (measured 2026-12-31, the owner: "Needs to be able
 * to write the song and lyrics around the time sent"). Once the song's own production brief — with its
 * tempo — is what the singer is given, the engine keeps that tempo and sings a line in whole bars: TWO bars
 * at 80 bpm and up (an 84 bpm country sheet 4.8-5.8 s a line on five takes — both engines, tagged or not,
 * "a short song" asked for or not; 124 bpm pop 4.05 s; 142 bpm drill 3.3 s), ONE bar under 80 (a 65 bpm
 * slow jam 3.6 s). A one-minute video was being given 14 lines whatever the tempo: the country song needed
 * 80 s to sing them and lost its last hook to the cut, the drill song had sung everything by 46 s.
 * So (1) the writer picks the tempo and takes its count from here, (2) a count that is still off moves the
 * tempo to the lines, and (3) the render hears where the singing really ends and, when it misses badly,
 * has the song sung once more at a corrected tempo — then nudges the last second or two. The model in (1)
 * is rough (one sample a tempo; 74-86 bpm can go either way), which is why (3) exists. */

/** The first word, once the opening is cut down, and the breath left after the last one. */
export const SONG_LEAD_SECONDS = 5;
/** Under this tempo the singer takes one bar a line; from it up, two. */
export const TWO_BAR_TEMPO = 80;
/** Seconds one sung line takes at a tempo. */
export const lineSecondsAt = (bpm: number): number => { const b = Math.min(220, Math.max(44, bpm)); return b < TWO_BAR_TEMPO ? 240 / b : 460 / b; };
/** The tempo a production brief asks for, as it is FELT: "84 bpm" is 84, "140 bpm half-time" about 98. */
export function tempoOf(mood: string | null | undefined): number | null {
  const m = /(\d{2,3})\s*-?\s*bpm/i.exec(mood || "");
  if (!m) return null;
  const n = Number(m[1]);
  if (!(n >= 50 && n <= 220)) return null;
  return Math.round(/half[- ]?time/i.test(mood || "") ? n * 0.7 : n);
}
/** How many lines a video of this length holds at a tempo — the song ends as the video does. */
export const songLinesAt = (videoSecs: number, bpm: number): number => Math.max(2, Math.round((Math.max(8, videoSecs) - SONG_LEAD_SECONDS) / lineSecondsAt(bpm)));
/** The count at each tempo, as the writer is told it. */
export function tempoTable(videoSecs: number): string {
  return [64, 72, 84, 96, 108, 120, 132, 144].map((b) => `${b} bpm → ${songLinesAt(videoSecs, b)} lines`).join(" · ");
}
/** A written song against its own tempo: how many lines it has, how many that tempo holds. A part of four
 *  words or fewer is half a line (a short hook line, or a long line broken across two scenes). */
export function lineFit(captions: ReadonlyArray<string | null | undefined>, mood: string | null | undefined, videoSecs: number): { lines: number; want: number | null; bpm: number | null; off: number } {
  const lines = Math.round(captions.reduce((n: number, c) => n + (c || "").split(/\s*\/\s*/).filter((l) => l.trim()).reduce((k, l) => k + (lyricWords(l) <= 4 ? 0.5 : 1), 0), 0));
  const bpm = tempoOf(mood);
  const want = bpm ? songLinesAt(videoSecs, bpm) : null;
  return { lines, want, bpm, off: want == null ? 0 : lines - want };
}
/** A brief's tempo, multiplied — never across the one-bar/two-bar line (a slower 100 bpm must not become a
 *  one-bar 75 that is sung FASTER). No tempo in the brief: it is asked for in words. */
export function tempoBy(mood: string | null | undefined, by: number): string {
  const text = (mood || "").trim();
  if (!(by > 0) || Math.abs(by - 1) < 0.02) return text;
  const m = /(\d{2,3})(\s*-?\s*bpm)/i.exec(text);
  const felt = tempoOf(text);
  if (!m || !felt) return `${text}${text && !/[.!?]$/.test(text) ? "." : ""} ${by > 1 ? "A noticeably faster tempo." : "A noticeably slower tempo."}`.trim();
  const written = Number(m[1]);
  const scale = felt / written;
  const lo = felt < TWO_BAR_TEMPO ? 50 : TWO_BAR_TEMPO + 2, hi = felt < TWO_BAR_TEMPO ? TWO_BAR_TEMPO - 1 : 200;
  const to = Math.round(Math.min(hi, Math.max(lo, felt * by)) / scale);
  return to === written ? text : text.slice(0, m.index) + String(to) + text.slice(m.index + m[1].length);
}
/** THE NET, part one — the count is off by two lines or more: the TEMPO is moved to the lines (never by more
 *  than 18%), so the words that were written are the words that fit. The brief, or as it was. */
export function tempoForLines(mood: string | null | undefined, lines: number, videoSecs: number): string {
  const text = mood || "";
  const felt = tempoOf(text);
  if (!felt || !(lines > 1)) return text;
  const want = songLinesAt(videoSecs, felt);
  if (Math.abs(lines - want) < 2) return text;
  return tempoBy(text, Math.min(1.18, Math.max(0.82, lines / want)));
}
/** THE NET, part two — the song is sung. How far its last word lands from the end of the video: 1 is on
 *  it, 1.3 means it needs 30% more time than there is, 0.75 means it is over a quarter early. */
export function fitRatio(sungEnd: number | null | undefined, targetSecs: number): number | null {
  return Number(sungEnd) > 0 && targetSecs > 0 ? (Number(sungEnd) + 1.2) / targetSecs : null;
}
/** …a miss this big is sung again at a corrected tempo (once); anything nearer is left or nudged. */
export const RESING_OVER = 1.12;
export const RESING_UNDER = 0.8;
export const resingAt = (ratio: number | null): number | null => (ratio == null || (ratio <= RESING_OVER && ratio >= RESING_UNDER) ? null : Math.min(1.35, Math.max(0.75, ratio)));
/** Which of two takes to keep: the nearer to ending with the video — and running over is worse than ending early. */
export const takeScore = (ratio: number | null): number => (ratio == null ? 1 : ratio > TEMPO_FIT_MAX ? 0.13 + (ratio - TEMPO_FIT_MAX) * 3 : Math.abs(ratio - 0.97));
/** THE NET, part three — the last word still lands after the video ends: the song is played a little
 *  faster (pitch kept, never more than 10%) rather than losing its ending to the cut. */
export const TEMPO_FIT_MAX = 1.1;
export function tempoFit(sungEnd: number | null | undefined, targetSecs: number): number {
  const need = fitRatio(sungEnd, targetSecs);
  return need == null || need <= 1.005 ? 1 : Math.min(TEMPO_FIT_MAX, Math.round(need * 1000) / 1000);
}
/** Where the singing ends, from the words that were heard: a stray word or two long after the rest (the
 *  listener writes "Thank you." over an outro) is not the song. */
export function sungEndOf(words: ReadonlyArray<{ start: number; end: number }>): number | null {
  const w = words.filter((x) => Number.isFinite(x.start) && Number.isFinite(x.end)).slice().sort((a, b) => a.start - b.start);
  if (!w.length) return null;
  let last = w.length - 1;
  if (w.length >= 12) for (let i = w.length - 1; i > 0 && w.length - i <= 3; i--) if (w[i].start - w[i - 1].end > 6) last = i - 1;
  return w[last].end;
}

/** Which engine sings a video of this length. */
export const songEngineFor = (videoSecs: number): SongEngine => (videoSecs >= FULL_SONG_SECONDS ? "full" : "short");

/** How many words of lyric a video of this length needs on the SHORT engine: its seconds at the genre's
 *  pace and a little over (the last line is better faded out than the song found a few words short) —
 *  but never more than the engine takes. (Rap and rock fill that limit at about half a minute: a longer
 *  short-engine video in those genres ends on music, or on the hook again.) */
export function songWordsFor(genre: string | null | undefined, videoSecs: number): number {
  return Math.min(SHORT_ENGINE_WORDS, Math.max(8, Math.round(Math.max(5, videoSecs) * rateOf(genre) * (googleSings(genre) ? 0.95 : 1.08))));
}

/** How many lines the full-length engine is given for a video of this length. */
export const fullSongLines = (videoSecs: number): number => Math.max(4, Math.round(videoSecs / FULL_LINE_SECONDS));

/** About how many words of lyric fall in ONE scene, on the short engine. */
export function sceneWordsFor(genre: string | null | undefined, sceneSec: number, videoSecs?: number): number {
  const even = Math.round(sceneSec * rateOf(genre));
  // where the engine's limit caps the song, a scene's share is its share of what fits
  const capped = videoSecs && videoSecs > 0 ? Math.round((songWordsFor(genre, videoSecs) * sceneSec) / videoSecs) : even;
  return Math.max(4, Math.min(even, capped));
}

/** A scene's lyric as a RANGE of words, and as lines — how the writer is told it.
 *
 *  Told "about 11 words — 1–2 short lines" the writer gave 13–14 a scene (the song ran a scene late and
 *  its last lines were never sung). Told that AND "never more than 13" it gave 7–9 — fifty words for a
 *  song that needs about seventy, which would have run out at 23 seconds of a 30-second video. A range
 *  with both ends, said as lines of so-many words, is what it can count to. */
export function sceneWordRange(genre: string | null | undefined, sceneSec: number, videoSecs?: number): { lo: number; hi: number } {
  const w = sceneWordsFor(genre, sceneSec, videoSecs);
  return { lo: Math.max(4, w - 1), hi: w + 1 };
}

const NUMBER_WORD = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight"];
/** "two lines of 5–6 words": a scene's words as lines of about seven words or fewer. */
export function wordsAsLineCount(words: number): string {
  const lines = Math.max(1, Math.round(words / 7));
  const lo = Math.floor(words / lines), hi = Math.ceil(words / lines);
  return `${NUMBER_WORD[lines] || lines} line${lines === 1 ? "" : "s"} of ${lo === hi ? lo : `${lo}–${hi}`} words`;
}

/** How many words are in a lyric (its " / " line breaks and punctuation are not words). */
export const lyricWords = (caption: string | null | undefined): number => (caption || "").replace(/[^\p{L}\p{N}' ]+/gu, " ").split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

/** What a scene's lyric is told about its own length when the sheet is rewritten: how many words it has,
 *  and how many to add or lose. (The writer cannot count to a number it is given — asked for 10–12 words
 *  a scene it wrote 13–14, then 7–9, then 6–8 — but it can add "3 to 5 more words" to a line it is shown.) */
export function lyricAsk(words: number, lo: number, hi: number): string {
  if (words < lo) return `${words} words — needs ${lo - words} to ${hi - words} MORE`;
  if (words > hi) return `${words} words — needs ${words - hi} to ${words - lo} FEWER`;
  return `${words} words — the right length, leave it as it is`;
}

/** Of several versions of ONE scene's lyric, the one nearest the length the scene needs (`want` words).
 *  The first version given wins a tie — pass the lyric the scene has now first, and it is only replaced
 *  by one that fits better. Empty versions are skipped; "" when there is none. */
export function pickLyric(versions: Array<string | null | undefined>, want: number): string {
  let best = "", bestOff = Infinity;
  for (const v of versions) {
    const t = (v || "").trim();
    if (!t) continue;
    const off = Math.abs(lyricWords(t) - want);
    if (off < bestOff) { best = t; bestOff = off; }
  }
  return best;
}

/** DOES A SHEET FIT ITS VIDEO (short engine)? `captions` = each scene's lyric. `total` words against the
 *  `want` the scenes add up to; `off` = how far it is from fitting (0 = fits): words short of nine-tenths
 *  of what is wanted, words over a tenth more, and every word a scene runs past its own ceiling. */
export function lyricFit(captions: Array<string | null | undefined>, genre: string | null | undefined, sceneSec: number, videoSecs?: number): { total: number; want: number; lo: number; hi: number; off: number } {
  const { lo, hi } = sceneWordRange(genre, sceneSec, videoSecs);
  const counts = captions.map(lyricWords);
  const total = counts.reduce((a, b) => a + b, 0);
  const want = captions.length * sceneWordsFor(genre, sceneSec, videoSecs);
  const short = Math.max(0, Math.ceil(want * 0.9) - total);
  const long = Math.max(0, total - Math.floor(want * 1.1));
  const over = counts.reduce((a, c) => a + Math.max(0, c - (hi + 1)), 0);
  return { total, want, lo, hi, off: short + long + over };
}

/** A count of words as the writer is told it: "3–5 short lines". */
export function wordsAsLines(words: number): string {
  const lo = Math.max(1, Math.floor(words / 10)), hi = Math.max(1, Math.ceil(words / 7));
  return lo === hi ? `${lo} short line${lo === 1 ? "" : "s"}` : `${lo}–${hi} short lines`;
}

/** A lyric sheet cut to at most `max` characters by dropping whole LINES from the end (never half a
 *  word): what the short engine is sent when the writer ran over its limit. A single line longer than
 *  the limit is cut at a word. */
export function fitLyricLines(sheet: string, max: number): string {
  const lines = (sheet || "").split("\n").map((l) => l.trim()).filter(Boolean);
  while (lines.length > 1 && lines.join("\n").length > max) lines.pop();
  const out = lines.join("\n");
  if (out.length <= max) return out;
  const cut = out.slice(0, max + 1);
  const at = cut.lastIndexOf(" ");
  return (at > max * 0.5 ? cut.slice(0, at) : out.slice(0, max)).trim();
}

/** HOW LOUD THE FINISHED VIDEO IS. The song engine hands back whatever level it likes, and a re-voiced
 *  take is level-matched to that: the four live test videos measured -16.2, -11.3, -12.3 and -10.2 LUFS,
 *  two of them with peaks 1.6-1.7 dB OVER full scale (which a phone simply clips). One plain gain — never
 *  a compressor, so the song's own dynamics are untouched — brings the track to the level the platforms
 *  play at (about -14 LUFS) or as near as its peaks allow, and always leaves the peaks room for the
 *  final encode. `loudness` = the track's integrated loudness (LUFS), `peak` its highest peak (dBFS).
 *  Returns the gain in dB (0 = leave it: it is already there, or it could not be measured). */
export const TARGET_LUFS = -14;
export const PEAK_CEILING_DB = -1.5;
export function levelGain(loudness: number | null | undefined, peak: number | null | undefined): number {
  if (loudness == null || peak == null || !Number.isFinite(loudness) || !Number.isFinite(peak) || loudness < -60) return 0;
  const g = Math.max(-12, Math.min(6, Math.min(TARGET_LUFS - loudness, PEAK_CEILING_DB - peak)));
  return Math.abs(g) < 0.5 ? 0 : Math.round(g * 10) / 10;
}

/** WHERE TO START a song whose first word comes late: `firstWord` seconds in (null = no words were
 *  heard). Returns how many seconds to cut off the front — 0 when the song already starts soon enough. */
export function introCut(firstWord: number | null | undefined): number {
  if (firstWord == null || !Number.isFinite(firstWord) || firstWord <= INTRO_MAX_SECONDS) return 0;
  return Math.max(0, firstWord - INTRO_KEEP_SECONDS);
}

/* A STAGE NOTE IS NOT A LYRIC. Read on the first song the owner's bench wrote (2026-12-31, a 1:00 rap): two cut scenes
 * came back with the caption "No chorus here — dance scene." — a note to us, in the field that is SUNG. Every caption is
 * part of the song (the song plays on through a cut scene), so a note would be sung as a line of it. */
export function isStageNote(caption: string | null | undefined): boolean {
  const c = (caption || "").trim();
  if (!c) return false;
  if (/^[\[(].*[\])]$/.test(c)) return true; // a whole caption in brackets: "(instrumental)", "[dance break]"
  return /\b(?:no (?:chorus|lyrics?|vocals?|singing|words)\b[^/]*\bhere|instrumental(?: break| only)?|dance (?:scene|break)|cut scene|b-?roll|music only)\b/i.test(c) && lyricWords(c) <= 9;
}
/** The captions with every stage note replaced by the song's HOOK — the line the song itself repeats most (so the cut
 *  scene carries the chorus, as a real video's does) — or by "" when the song repeats nothing. `fixed` = which were. */
export function withoutStageNotes(captions: Array<string | null | undefined>): { captions: string[]; fixed: number[] } {
  const norm = (l: string) => l.toLowerCase().replace(/[^\p{L}\p{N} ]+/gu, "").replace(/\s+/g, " ").trim();
  const clean = captions.map((c) => (c || "").trim());
  const seen = new Map<string, { n: number; line: string }>();
  for (const c of clean) if (c && !isStageNote(c)) { const k = norm(c); if (k) seen.set(k, { n: (seen.get(k)?.n || 0) + 1, line: seen.get(k)?.line || c }); }
  let hook = "";
  let best = 1;
  for (const v of seen.values()) if (v.n > best) { best = v.n; hook = v.line; }
  const fixed: number[] = [];
  return { captions: clean.map((c, i) => { if (!isStageNote(c)) return c; fixed.push(i); return hook; }), fixed };
}

/* THE NET, part four — THE SHEET IS REFITTED TO THE SINGER (measured on the bench, 2026-12-31, after part one shipped):
 * the engine does not hold a pace per line. An R&B duet at 96 bpm took about NINE seconds a line (twelve lines, last
 * word at 112 s of a 60 s video — and sung again 35% faster it still ended at 94 s); a rock song briefed at 132 bpm
 * came back at 95; a trap verse ran twice as fast as its sheet and was done by the middle of the video. Tempo cannot
 * close gaps like those. So the first take is MEASURED — how long this singer, in this style, really takes over a
 * line — and when it misses badly the second take is sung from a sheet that fits that pace:
 *   · too slow → only the lines there is time for (the opening, every featured singer's line, the hook, the
 *     closing line — the middle of the verses goes first);
 *   · too fast → the hook comes round again after each chorus and once more at the end, as a song's does.
 * The scenes keep their pictures either way; what is on screen as lyrics is what was sung. */
export const REFIT_SLOW = 2;
export const REFIT_FAST = 3;
/** the first word of a song as it is used: the opening is cut down to this (introCut) */
export const SUNG_FROM_SECONDS = 3.5;
/** How many lines this singer gets through in the video, by the pace of the take just heard (null: not measurable). */
export function linesThatFit(o: { sungEnd: number | null | undefined; lines: number; targetSecs: number; firstWord?: number }): { per: number; fit: number } | null {
  const end = Number(o.sungEnd), first = Math.max(0, o.firstWord ?? SUNG_FROM_SECONDS);
  if (!(end > first + 2) || !(o.lines >= 2) || !(o.targetSecs > first + 6)) return null;
  const per = (end - first) / o.lines;
  return { per, fit: Math.max(1, Math.floor((o.targetSecs - first - 1.5) / per)) };
}
const sheetLines = (caption: string): string[] => String(caption || "").split(/\s*\/\s*/).map((l) => l.trim()).filter(Boolean);
const sheetNorm = (l: string): string => l.toLowerCase().replace(/[^\p{L}\p{N} ]+/gu, "").replace(/\s+/g, " ").trim();
/** the scenes whose lines are the song's hook: mostly lines that are sung somewhere else too */
export function chorusScenes(captions: ReadonlyArray<string>): number[] {
  const seen = new Map<string, number>();
  for (const c of captions) for (const l of sheetLines(c)) seen.set(sheetNorm(l), (seen.get(sheetNorm(l)) || 0) + 1);
  return captions.map((c, i) => { const ls = sheetLines(c); return ls.length && ls.filter((l) => (seen.get(sheetNorm(l)) || 0) > 1).length * 2 >= ls.length ? i : -1; }).filter((i) => i >= 0);
}
/** TOO SLOW: which scenes' lines stay, for `keep` lines — the opening and the closing line, a line for every featured
 *  singer, the hook once (where it last comes round), then the rest spread as evenly as the song allows. */
export function keepLines(o: { captions: ReadonlyArray<string>; singers?: ReadonlyArray<number>; keep: number }): number[] {
  const units = o.captions.map((c) => sheetLines(c).length);
  const have = units.map((u, i) => (u > 0 ? i : -1)).filter((i) => i >= 0);
  const total = have.reduce((n, i) => n + units[i], 0);
  if (!have.length || total <= o.keep) return have;
  const first = have[0], last = have[have.length - 1];
  const order: number[] = [first, last];
  const whos = [...new Set((o.singers || []).filter((w) => w >= 0))];
  for (const w of whos) { const i = have.find((k) => (o.singers || [])[k] === w); if (i != null) order.push(i); }
  const hooks = chorusScenes(o.captions).filter((i) => i !== last);
  if (hooks.length) order.push(hooks[hooks.length - 1]);
  for (const i of have) if ((o.singers || [])[i] >= 0) order.push(i);
  // the rest: each time, the scene farthest from everything already kept (so no long stretch of the song goes missing)
  const rest = have.filter((i) => !order.includes(i));
  while (rest.length) {
    const chosen = [...new Set(order)];
    let best = 0, far = -1;
    rest.forEach((i, k) => { const d = Math.min(...chosen.map((c) => Math.abs(c - i))); if (d > far) { far = d; best = k; } });
    order.push(rest.splice(best, 1)[0]);
  }
  const kept: number[] = [];
  let n = 0;
  for (const i of [...new Set(order)]) { if (n + units[i] > Math.max(o.keep, 2) && kept.length >= 2) continue; kept.push(i); n += units[i]; }
  return kept.sort((a, b) => a - b);
}
/** THE SECOND TAKE'S SHEET, in the order it is sung: `kept` says which scenes' lines are still in it (null: all of them). */
export function refitSheet(o: { captions: ReadonlyArray<string>; singers?: ReadonlyArray<number>; fit: number }): { captions: string[]; kept: number[] | null; added: number } | null {
  const units = o.captions.map((c) => sheetLines(c).length);
  const total = units.reduce((a, b) => a + b, 0);
  if (total < 2) return null;
  if (o.fit <= total - REFIT_SLOW) {
    const kept = keepLines({ captions: o.captions, singers: o.singers, keep: Math.max(4, o.fit) });
    return kept.length < units.filter((u) => u > 0).length ? { captions: kept.map((i) => o.captions[i]), kept, added: 0 } : null;
  }
  if (o.fit >= total + REFIT_FAST) {
    // (at most as much again: a hook heard four times running is not a song)
    let need = Math.min(o.fit - total, total);
    const ch = chorusScenes(o.captions);
    const sung = o.captions.map((_, i) => i).filter((i) => units[i] > 0);
    // a song with no line sung twice: its closing two lines are what comes round
    const hook = ch.length ? ch : sung.slice(-2);
    const isHook = (i: number) => hook.includes(i);
    const out: string[] = [];
    let added = 0, block: number[] = [];
    for (const i of sung) {
      out.push(o.captions[i]);
      if (isHook(i)) block.push(i);
      const ends = block.length && !isHook(sung[sung.indexOf(i) + 1] ?? -1);
      if (ends) {
        const n = block.reduce((a, k) => a + units[k], 0);
        if (need >= n && i !== sung[sung.length - 1]) { for (const k of block) out.push(o.captions[k]); need -= n; added += n; }
        block = [];
      }
    }
    const lastBlock = hook.filter((i) => units[i] > 0).slice(-2);
    const n = lastBlock.reduce((a, k) => a + units[k], 0);
    if (n && need >= n) { for (const k of lastBlock) out.push(o.captions[k]); need -= n; added += n; }
    return added ? { captions: out, kept: null, added } : null;
  }
  return null;
}

/* THE NET, part five — A LONG BREAK IS TAKEN IN (heard on the bench, 2026-12-31): the engine sometimes plays a long
 * stretch of music with nobody singing in the middle of the song — a rock take stopped after its second line and
 * played nineteen seconds before the third; a rap finished its verse, played eight, and came back for the hook.
 * In a video that is a singer on camera with nothing to sing, and it is what pushed the ending past the cut.
 * The song's own beats are found, and whole stretches of EIGHT beats (two bars; one bar if the beat was heard
 * double, four if half — always whole bars) are cut out of the middle of the break, on the beat, leaving a moment
 * for the last note to ring and a bar of pick-up before the next line. Measured on both takes: the beat runs on
 * across the join within 15 ms. A break is only what lies BETWEEN two sung lines: never the opening (introCut)
 * and never the ending. */
export const BREAK_MAX_SECONDS = 6.5;
export const BREAK_RING_SECONDS = 0.5;
export const BREAK_BEATS = 8;
export const BREAK_PICKUP_BEATS = 4;
/** …or half a bar of it, when a whole bar leaves no room for the cut: at 95 beats a minute an eight-second break could
 *  not lose two bars AND keep one, so nothing was cut and a rapper stood eight seconds with nothing to say (2026-12-31).
 *  Whole bars still go, so the line still lands on the beat it was written on. */
export const BREAK_PICKUP_MIN_BEATS = 2;
export const BREAK_CUTS_MAX = 3;
/** The stretches to take out of the song ([from, to), seconds — each starts and ends just before a beat). */
export function breakCuts(o: { words: ReadonlyArray<{ start: number; end: number }>; beats: ReadonlyArray<number> }): Array<{ from: number; to: number }> {
  const w = o.words.filter((x) => Number.isFinite(x.start) && Number.isFinite(x.end)).slice().sort((a, b) => a.start - b.start);
  const beats = o.beats;
  // (two is enough: what is heard may be whole PHRASES off the vocal track — sungPhrases — not single words)
  if (w.length < 2 || beats.length < BREAK_BEATS + BREAK_PICKUP_BEATS + 2) return [];
  // (a word or two heard far out over the outro is not a line the break leads to — sungEndOf's own rule)
  const endAt = sungEndOf(w);
  const cuts: Array<{ from: number; to: number; len: number }> = [];
  for (let k = 0; k + 1 < w.length; k++) {
    const a = w[k].end, b = w[k + 1].start;
    if (endAt != null && w[k + 1].end > endAt + 0.01) break;
    if (!(b - a > BREAK_MAX_SECONDS)) continue;
    const i = beats.findIndex((t) => t >= a + BREAK_RING_SECONDS);
    if (i < 0) continue;
    let j = -1;
    for (const pick of [BREAK_PICKUP_BEATS, BREAK_PICKUP_MIN_BEATS]) {
      for (let n = 1; i + BREAK_BEATS * n + pick < beats.length; n++) { if (beats[i + BREAK_BEATS * n + pick] <= b) j = i + BREAK_BEATS * n; else break; }
      if (j >= 0) break;
    }
    if (j < 0) continue;
    // (15 ms before the beat at both ends: the drum that starts the kept part lands where the cut one stood)
    cuts.push({ from: Math.max(0, beats[i] - 0.015), to: beats[j] - 0.015, len: beats[j] - beats[i] });
  }
  // the longest breaks first when there are more than a song should lose
  return cuts.sort((x, y) => y.len - x.len).slice(0, BREAK_CUTS_MAX).sort((x, y) => x.from - y.from).map(({ from, to }) => ({ from: Math.round(from * 1000) / 1000, to: Math.round(to * 1000) / 1000 }));
}
/** a time in the song once those stretches are out of it */
export function afterCuts(t: number, cuts: ReadonlyArray<{ from: number; to: number }>): number {
  let out = t;
  for (const c of cuts) { if (t >= c.to) out -= c.to - c.from; else if (t > c.from) out -= t - c.from; }
  return out;
}
/** the ffmpeg filter that plays the song without them (each join a 20 ms cross-fade) */
export function breakCutFilter(cuts: ReadonlyArray<{ from: number; to: number }>): string {
  const parts: string[] = [];
  let at = 0;
  cuts.forEach((c, k) => { parts.push(`[0:a]atrim=start=${at.toFixed(3)}:end=${c.from.toFixed(3)},asetpts=N/SR/TB[p${k}]`); at = c.to; });
  parts.push(`[0:a]atrim=start=${at.toFixed(3)},asetpts=N/SR/TB[p${cuts.length}]`);
  let last = "p0";
  for (let k = 1; k <= cuts.length; k++) { const out = k === cuts.length ? "o" : `x${k}`; parts.push(`[${last}][p${k}]acrossfade=d=0.02:c1=tri:c2=tri[${out}]`); last = out; }
  return parts.join(";");
}

/* THE NET, part six — A THIRD TAKE WHEN THE SECOND OVER-CORRECTS (seen live the day part four shipped, 2026-12-31): the
 * engine does not sing at the same pace from take to take either — a rock song measured 5.0 s a line and ran to 83 s;
 * its refitted second take sang 2.9 s a line and was over at 32 s of a 60 s video. One measurement is not the singer's
 * pace. When the second take is still a bad miss, the two measured paces are averaged (their geometric mean) and the
 * sheet is refitted once more; the best of the three takes is kept. Never a fourth. */
export const sheetLineCount = (captions: ReadonlyArray<string>): number => captions.reduce((n, c) => n + sheetLines(c).length, 0);
/** seconds a line, as a take was heard to sing its sheet (null: not measurable) */
export function paceOf(sungEnd: number | null | undefined, lines: number, firstWord = SUNG_FROM_SECONDS): number | null {
  const end = Number(sungEnd);
  return end > firstWord + 2 && lines >= 2 ? (end - firstWord) / lines : null;
}
/** how many lines fit the video at the pace between two measured ones */
export function linesAtMidPace(a: number, b: number, targetSecs: number, firstWord = SUNG_FROM_SECONDS): number {
  return Math.max(1, Math.floor((targetSecs - firstWord - 1.5) / Math.sqrt(a * b)));
}

/* WHERE THE SINGING IS — read off the VOCAL TRACK, not guessed from speech recognition (measured 2026-12-31 on three
 * finished songs, the vocal separated from the music): the recognizer had put an R&B song's last word at 51 s when the
 * singing ran to the very end of the video and was cut; it "heard" words all through a rap's 13-second instrumental
 * opening, so the opening was never trimmed and the star stood there with nothing to sing. Loudness of the separated
 * vocal does not have those failures: a stretch is singing when it is clearly louder than the track's quiet.
 * `rms`: the vocal's loudness, one value every `step` seconds. */
export const SUNG_STEP_SECONDS = 0.25;
export function sungPhrases(rms: ArrayLike<number>, step = SUNG_STEP_SECONDS): Array<{ start: number; end: number }> {
  const n = rms.length;
  if (n < 8) return [];
  const sorted = Array.from(rms).sort((a, b) => a - b);
  const loud = sorted[Math.floor(n * 0.9)];
  if (!(loud > 1e-4)) return [];
  const thr = loud * 0.12;
  const bridge = Math.round(0.75 / step);
  const runs: Array<{ start: number; end: number }> = [];
  let a = -1, gap = 0;
  for (let i = 0; i < n; i++) {
    if (rms[i] > thr) { if (a < 0) a = i; gap = 0; }
    else if (a >= 0 && ++gap > bridge) { runs.push({ start: a * step, end: (i - gap + 1) * step }); a = -1; gap = 0; }
  }
  if (a >= 0) runs.push({ start: a * step, end: (n - gap) * step });
  return runs.filter((r) => r.end - r.start >= 0.75);
}
/** EVERY PLACE THE SINGING PICKS UP AGAIN after a breath — any quiet step at all, where sungPhrases only parts a phrase
 *  at three quarters of a second. A singer who runs four lines together is one "phrase" fifteen seconds long, and
 *  these are the starts of its lines (part seven uses them when no whole phrase fits). */
export function breathStarts(rms: ArrayLike<number>, step = SUNG_STEP_SECONDS): number[] {
  const n = rms.length;
  if (n < 8) return [];
  const sorted = Array.from(rms).sort((a, b) => a - b);
  const loud = sorted[Math.floor(n * 0.9)];
  if (!(loud > 1e-4)) return [];
  const thr = loud * 0.12;
  const out: number[] = [];
  for (let i = 0; i < n; i++) if (rms[i] > thr && (i === 0 || !(rms[i - 1] > thr)) && i + 1 < n && rms[i + 1] > thr) out.push(i * step);
  return out;
}
/** …without the stray sounds at either end: a short "ooh" or a breath well before the first line (or well after the
 *  last) is not where the song's words start or stop. */
export function realSinging(phrases: ReadonlyArray<{ start: number; end: number }>): Array<{ start: number; end: number }> {
  const p = phrases.slice();
  // (…or a longer shout with a long wait after it: a rap opened on 1.8 s of ad-lib, then seven seconds of music before line one — 2026-12-31)
  while (p.length > 1 && ((p[0].end - p[0].start < 1.6 && p[1].start - p[0].end > 2.5) || (p[0].end - p[0].start < 2.5 && p[1].start - p[0].end > 4))) p.shift();
  while (p.length > 1 && p[p.length - 1].end - p[p.length - 1].start < 1.2 && p[p.length - 1].start - p[p.length - 2].end > 4) p.pop();
  return p;
}

/* WHERE THE LYRIC IS — not just where there is a voice. Heard on the bench 2026-12-31 (vocal tracks of two finished
 * one-minute songs): a rap opened on ten seconds of "um… yeah… um" before its first line, and the opening had been
 * "trimmed" to the first "um"; a voice is not a line. Two things are true of ad-libs and not of a line, and BOTH must
 * hold before any of the opening is treated as one (cutting a real first line is the worse mistake):
 *   · they are SPARSE — six words in eleven seconds there; a sung or rapped line packs five words into four seconds
 *     (denseStart: the first word that has four more starting within four seconds of it);
 *   · the sheet's own opening lines are heard starting where the words turn dense (mv-feature.ts lineSpan on the
 *     vocal track's words — names are misheard, so two lines are matched and half their words is enough).
 * The same at the far end: a voice riffing on well after the last line is not the song's words. Where either test
 * fails, the voice itself (the loudness phrases) is the answer, as before. */
export const LYRIC_OPEN_MATCH = 0.5;
export const LYRIC_CLOSE_MATCH = 0.6;
/** The start of the first word that has FOUR more words starting within four seconds of it (measured: the rap's
 *  ad-libs ran "yeah 5.9 · um 6.6 · yeah 9.0 · um 9.8" — four in four seconds — and its first line began at 12.0). */
export function denseStart(words: ReadonlyArray<{ start: number }>): number | null {
  const t = words.map((w) => w.start).filter((x) => Number.isFinite(x)).sort((a, b) => a - b);
  for (let i = 0; i + 4 < t.length; i++) if (t[i + 4] - t[i] <= 4) return t[i];
  return null;
}
export function lyricBounds(o: {
  phrases: ReadonlyArray<{ start: number; end: number }>;
  words?: ReadonlyArray<{ start: number; end: number }>;
  firstLine?: { start: number; end: number; score: number } | null;
  lastLine?: { start: number; end: number; score: number } | null;
}): { first: number | null; end: number | null; adlib: number; tail: number } {
  const voiceEnd = sungEndOf(o.phrases);
  if (!o.phrases.length || voiceEnd == null) return { first: null, end: null, adlib: 0, tail: 0 };
  const voiceStart = Math.min(...o.phrases.map((p) => p.start));
  const span = Math.max(1, voiceEnd - voiceStart);
  const words = o.words || [];
  let first = voiceStart, end = voiceEnd;
  const f = o.firstLine, l = o.lastLine;
  const dense = denseStart(words);
  if (dense != null && f && f.score >= LYRIC_OPEN_MATCH && dense > voiceStart + 2.5 && dense <= voiceStart + span / 3 && Math.abs(f.start - dense) <= 5) { // (5, was 3: "Let's go!" run into the first line's own echo is four and a half seconds of shouting — 2027-01-01)
    const lead = words.filter((w) => w.start < dense - 0.05).length / Math.max(1, dense - voiceStart);
    if (lead < 1) first = Math.min(dense, f.start);
  }
  if (l && l.score >= LYRIC_CLOSE_MATCH && l.end < voiceEnd - 3 && l.end >= voiceStart + span * 0.6 && l.end > first) {
    const after = words.filter((w) => w.start > l.end + 0.05).length / Math.max(1, voiceEnd - l.end);
    if (after < 1) end = l.end + 1;
  }
  return { first, end, adlib: first - voiceStart, tail: voiceEnd - end };
}
/** what singers let go at the end of a song: never a sign that it began again */
const AD_LIB = /^(?:y+e+a+h*|ya+|uh+|huh|oh+|ooh+|o+|a+h+|ay+|ayy*e*|hey+|woo+|whoa+|mm+|hm+|la+|na+|let'?s|go|come|on|what|no+|right|baby|skrt|brr+)$/i;
/** THE SONG STARTED OVER (2027-01-01: a 30-second rap had sung its whole sheet by 0:26, went back into its second verse and
 *  was cut off in the middle of a line). The sheet is matched, in order, to the words heard; when it has been sung to its
 *  last words and what follows is an EARLIER line — one the sheet sings only once: a hook sung again is a song ending the
 *  way songs do — `end` is where the sheet was done and `next` where the wandering begins. null = it did not. */
/** (a recognizer writes "11" where the sheet says "Eleven") */
const AS_DIGITS: Readonly<Record<string, string>> = { one: "1", two: "2", three: "3", four: "4", five: "5", six: "6", seven: "7", eight: "8", nine: "9", ten: "10", eleven: "11", twelve: "12", twenty: "20", thirty: "30", forty: "40", fifty: "50", hundred: "100" };
export function startedOver(words: ReadonlyArray<{ word: string; start: number; end: number }>, sheet: string): { end: number; next: number } | null {
  const toks = (x: string): string[] => x.toLowerCase().replace(/[^\p{L}\p{N}' ]+/gu, " ").split(/\s+/).filter(Boolean).map((w) => AS_DIGITS[w] || w);
  const lines = (sheet || "").split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !/^\[[^\]]*\]$/.test(l)).map(toks).filter((l) => l.length);
  const want = lines.flat();
  const got = words.filter((w) => Number.isFinite(w.start) && Number.isFinite(w.end)).map((w) => ({ t: toks(w.word).join(""), start: w.start, end: w.end })).filter((w) => w.t);
  if (lines.length < 4 || got.length < 12) return null;
  const grid = (a: string[], b: string[]): number[][] => {
    const d = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = a[i - 1] === b[j - 1] ? d[i - 1][j - 1] + 1 : Math.max(d[i - 1][j], d[i][j - 1]);
    return d;
  };
  // …AND BEGAN AGAIN WITHOUT ITS LAST LINE (2027-01-02, "Proof at Four": the last hook's second line never came, and in the last second
  // the song opened again, "Eleven years—"): its final two to six words are the sheet's very first ones, a line it sings only once.
  const firstLine = lines[0], lastLine = lines[lines.length - 1];
  if (lines.filter((l) => l.join(" ") === firstLine.join(" ")).length === 1) for (let n = Math.min(6, firstLine.length); n >= 2; n--) {
    const at = got.length - n, tail = got.slice(at);
    if (at < want.length * 0.6 || tail[0].start < got[got.length - 1].end * 0.8 || !tail.every((w, i) => w.t === firstLine[i])) continue;
    if (firstLine.slice(0, n).join(" ") === lastLine.slice(-n).join(" ")) break; // (a song that ends on the words it opened with)
    return { end: got[at - 1].end, next: tail[0].start };
  }
  const d = grid(got.map((w) => w.t), want);
  const all = d[got.length][want.length];
  if (all < want.length * 0.6) return null;
  const done = d.findIndex((row) => row[want.length] === all); // the earliest point by which everything that is heard of the sheet has been
  // …and the sheet's own last words were among it
  if (done < 1 || d[done][want.length] === d[done][Math.max(0, want.length - 2)]) return null;
  const rest = got.slice(done);
  const key = (l: string[]) => l.join(" ");
  // …AND IT HAD ONLY JUST STARTED OVER (2027-01-01, "Key Mine Now": "Three a.m., Halsted—" in the last second, heard as "3 a.m. Housted").
  // Two or three words are too few to match, so they are known by what they are not: the hook or the last line sung again, or an ad-lib.
  if (rest.length < 4) {
    const ending = new Set([...lines.filter((l) => lines.filter((o) => key(o) === key(l)).length > 1).flat(), ...lines[lines.length - 1]]);
    const loose = rest.filter((w) => !ending.has(w.t) && !AD_LIB.test(w.t));
    return rest.length >= 2 && loose.length === rest.length && rest[0].start >= got[done - 1].end - 0.05 ? { end: got[done - 1].end, next: rest[0].start } : null;
  }
  const once = lines.filter((l) => lines.filter((o) => key(o) === key(l)).length === 1).flat();
  if (grid(rest.map((w) => w.t), once)[rest.length][once.length] < rest.length * 0.5) return null;
  return { end: got[done - 1].end, next: rest[0].start };
}
/** How such a take is made to end on its own last line: played this much slower (pitch kept), so the line lands just before
 *  the video does. null when it would take more than a tenth — the song is left as it came. */
export const LAST_LINE_ROOM = 0.7;
export function slowToEnd(end: number, targetSecs: number): number | null {
  const by = end / (targetSecs - LAST_LINE_ROOM);
  return by >= 0.9 && by <= TEMPO_FIT_MAX ? Math.round(by * 1000) / 1000 : null;
}

/* A SONG THAT RUNS LONG ENDS ON A FINISHED LINE (2027-01-01, "Bass on the Lazy Susan": a 20-second rap). The short engine
 * plays about thirty seconds whatever it is given: eight lines ran to 27.8 s, the same song sung again from FOUR of them ran
 * to 27.3 s — half the words, no shorter — and the video cut its last line in the middle. So the take that sings at its own
 * pace is kept, and the song ends where a line does: the end of a scene's words where one lands near the video's end, else
 * the end of any line. `scenes` = the scenes heard by then; null = nothing ends near enough (slowToEnd: a tenth either way). */
export function finishedAt(o: { words: ReadonlyArray<{ word: string; start: number; end: number }>; captions: ReadonlyArray<string>; target: number }): { end: number; next: number; scenes: number[]; lines: number } | null {
  const toks = (x: string): string[] => x.toLowerCase().replace(/[^\p{L}\p{N}' ]+/gu, " ").split(/\s+/).filter(Boolean);
  const lines = o.captions.flatMap((c, scene) => { const l = sheetLines(c); return l.map((x, k) => ({ t: toks(x), scene, closes: k === l.length - 1 })); }).filter((l) => l.t.length);
  const got = o.words.filter((w) => Number.isFinite(w.start) && Number.isFinite(w.end)).map((w) => ({ t: toks(w.word).join(""), start: w.start, end: w.end })).filter((w) => w.t).sort((a, b) => a.start - b.start);
  const want = lines.flatMap((l, line) => l.t.map((t) => ({ t, line })));
  if (lines.length < 2 || got.length < 6) return null;
  // the sheet laid along what was heard, in order
  const d = Array.from({ length: got.length + 1 }, () => new Array<number>(want.length + 1).fill(0));
  for (let i = got.length - 1; i >= 0; i--) for (let j = want.length - 1; j >= 0; j--) d[i][j] = got[i].t === want[j].t ? d[i + 1][j + 1] + 1 : Math.max(d[i + 1][j], d[i][j + 1]);
  if (d[0][0] < want.length * 0.5) return null;
  const hit = lines.map(() => [] as number[]);
  for (let i = 0, j = 0; i < got.length && j < want.length;) { if (got[i].t === want[j].t) { hit[want[j].line].push(i); i++; j++; } else if (d[i + 1][j] >= d[i][j + 1]) i++; else j++; }
  // a line is known to be over when half of it was heard and the next one is heard to start: it ends with the last word before that
  const ends = lines.map((l, k) => {
    const after = hit.slice(k + 1).find((h) => h.length);
    // (the song's own last line: nothing of the sheet follows it, so it is over with its last word — the whole song, hook and all)
    if (k === lines.length - 1) { const z = hit[k][hit[k].length - 1]; return hit[k].length >= Math.max(2, l.t.length * 0.6) ? { end: got[z].end, next: got[z + 1]?.start ?? got[z].end + 1, k, closes: true } : null; }
    if (hit[k].length < Math.max(1, l.t.length * 0.5) || !after || !hit[k + 1]?.length || got[after[0]].start < got[hit[k][hit[k].length - 1]].end - 0.05) return null;
    return { end: got[after[0] - 1].end, next: got[after[0]].start, k, closes: l.closes };
  }).filter((e): e is { end: number; next: number; k: number; closes: boolean } => !!e && slowToEnd(e.end, o.target) != null);
  const near = (a: { end: number }, b: { end: number }) => Math.abs(a.end - o.target) - Math.abs(b.end - o.target);
  const best = ends.filter((e) => e.closes).sort(near)[0] || ends.sort(near)[0];
  return best ? { end: best.end, next: best.next, scenes: [...new Set(lines.slice(0, best.k + 1).map((l) => l.scene))], lines: best.k + 1 } : null;
}

/** The opening and closing LINES of a song sheet as it is sent to the singer (section tags are not lines): the first
 *  two lines together — one line with a street name in it is too easily misheard — and the last line (with its
 *  neighbour when it is too short to be told from any other: "I lied"). */
export function edgeLines(sheet: string): { first: string; last: string } | null {
  const lines = (sheet || "").split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !/^\[[^\]]*\]$/.test(l));
  if (lines.length < 3) return null;
  const words = (x: string) => x.split(/\s+/).filter(Boolean).length;
  const n = lines.length;
  return { first: `${lines[0]} ${lines[1]}`, last: words(lines[n - 1]) >= 4 ? lines[n - 1] : `${lines[n - 2]} ${lines[n - 1]}` };
}

/* THE NET, part seven — A SONG THAT IS OVER EARLY SINGS ITS LAST BLOCK AGAIN (measured 2026-12-31, the day the owner said
 * "Needs to be able to write the song and lyrics around the time sent"). Every earlier part of the net deals with a song
 * that runs LONG. The other miss was left to chance: a country song's best take was over at 37 s of a 60 s video and the
 * whole file was 44 s long — so the old fit LOOPED it: ten seconds of music with nobody singing, then the first verse
 * again from the top, cut off in the middle of a word. Real songs do not restart; they sing the chorus again.
 *
 * So the last BLOCK of singing — a whole number of bars, from the start of one sung phrase to the end of the last — is
 * played twice, joined on the beat (the same 20 ms cross-fade as part five). Tried on that song: 32 beats repeated,
 * the largest beat-interval error at the join 0.016 s, and the singing ends at 57 s instead of 37 s.
 * It is done when the file is shorter than the video (the loop is the alternative), or when the singing would stop
 * REPEAT_MIN_ROOM seconds or more before the video does. Never when the block would run past the video. */
export const REPEAT_MIN_ROOM = 8;
/** sung spans closer than `gap` are one phrase (heard WORDS are run together into the phrases they make) */
export function phraseRuns(spans: ReadonlyArray<{ start: number; end: number }>, gap = 0.75): Array<{ start: number; end: number }> {
  const s = spans.filter((x) => Number.isFinite(x.start) && Number.isFinite(x.end) && x.end > x.start).slice().sort((a, b) => a.start - b.start);
  const out: Array<{ start: number; end: number }> = [];
  for (const x of s) { const last = out[out.length - 1]; if (last && x.start - last.end < gap) last.end = Math.max(last.end, x.end); else out.push({ start: x.start, end: x.end }); }
  return out;
}
/** the block to play twice — { from, to } in seconds of the song, or null when there is nothing safe to repeat */
export function repeatBlock(o: { phrases: ReadonlyArray<{ start: number; end: number }>; beats: ReadonlyArray<number>; sungEnd: number | null; total: number; target: number; /** where the singing picks up after a breath (breathStarts) — tried when no whole phrase fits */ breaths?: ReadonlyArray<number> }): { from: number; to: number; beats: number } | null {
  const { beats, sungEnd, total, target } = o;
  if (sungEnd == null || !(total > 5) || !(target > 5) || beats.length < 16) return null;
  const P = phraseRuns(o.phrases);
  // (a rap delivered in one unbroken run is ONE phrase — 3.5–49.5 s of a 60 s song, 2026-12-31 — and is entered at a breath)
  if (!P.length || (P.length < 2 && !(o.breaths && o.breaths.length))) return null;
  const short = total < target - 1;
  const room = target - 0.5 - sungEnd;             // the copy must be over before the video is
  if (room < 4 || (!short && room < REPEAT_MIN_ROOM)) return null;
  const need = Math.max(0, target - total);
  const want = Math.min(room, Math.max(need + 1.5, room - 3));
  const at = (t: number): number => { let k = 0; for (let i = 0; i < beats.length; i++) if (beats[i] <= t + 0.12) k = i; return k; };  // the beat a phrase starts on
  let after = beats.findIndex((b) => b >= P[P.length - 1].end + 0.15);
  if (after < 0) after = beats.length - 1;
  type Block = { from: number; to: number; beats: number; score: number };
  const found: Block[] = [];   // (the best so far, held in a list: a closure cannot narrow a `let`)
  // The block always runs from the start of a sung PHRASE (never from inside a word) to the END of the singing — the
  // part worth hearing twice — and is rounded up to whole bars with the beats of music that follow the last word, so
  // the downbeat stays where it was. (A block from the middle of the song would say a verse twice in a row.)
  const tryFrom = (times: ReadonlyArray<number>): void => {
    for (const i of [...new Set(times.map((t) => at(t)))]) {
      const j = after + ((4 - ((after - i) % 4)) % 4);
      if (j <= i || j >= beats.length) continue;
      const len = beats[j] - beats[i], nb = j - i;
      if (len < 4 || len > room) continue;
      const score = Math.abs(len - want) + (nb % 8 ? 0.4 : 0);
      if (!found.length || score < found[0].score) found[0] = { from: Math.max(0, beats[i] - 0.015), to: beats[j] - 0.015, beats: nb, score };
    }
  };
  tryFrom(P.map((p) => p.start));
  // (a last phrase longer than the room left — four lines run together — is entered at one of its own breaths)
  if (!found.length && o.breaths && o.breaths.length) tryFrom(o.breaths.filter((t) => Number.isFinite(t) && t > P[0].start && t < P[P.length - 1].end));
  return found.length ? { from: found[0].from, to: found[0].to, beats: found[0].beats } : null;
}
/** the ffmpeg filter that plays [from, to] twice */
export function repeatFilter(b: { from: number; to: number }): string {
  return `[0:a]atrim=start=0:end=${b.to.toFixed(3)},asetpts=N/SR/TB[x];[0:a]atrim=start=${b.from.toFixed(3)},asetpts=N/SR/TB[y];[x][y]acrossfade=d=0.02:c1=tri:c2=tri[o]`;
}
/** where a time in the song falls once the block is repeated (everything from `to` on is later by the block's length) */
export function afterRepeat(t: number, b: { from: number; to: number }): number { return t >= b.to ? t + (b.to - b.from) : t; }
/** how far the beat is off at a join: the largest beat-interval error within 4 s of it, in seconds (0 = seamless) */
export function joinDrift(beats: ReadonlyArray<number>, at: number): number {
  const g = beats.slice(1).map((t, i) => t - beats[i]);
  if (g.length < 8) return Infinity;
  const med = g.slice().sort((a, b) => a - b)[g.length >> 1];
  let worst = 0;
  beats.forEach((t, k) => { if (k < g.length && Math.abs(t - at) < 4) worst = Math.max(worst, Math.abs(g[k] - med)); });
  return worst;
}
export const REPEAT_MAX_DRIFT = 0.08;
