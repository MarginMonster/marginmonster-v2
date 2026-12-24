/* A NARRATED story, the parts that are plain logic (no network, no disk) so the tests can hold them.
 *
 * The owner, 2026-11-17: "We also need to add routes for your stereotypical ai narrated story models
 * (cheaper and popular) either by toggle or by new cards and routes" — and, the same morning,
 * "Subtitle options / like captions need added".
 *
 * A narrated story is one voice telling a tale over a run of pictures: the narration is recorded first,
 * every picture is on screen for exactly as long as its part of the story takes to say, and the words can
 * ride along as captions. This file answers the three questions that makes:
 *
 *   WHEN does each picture show?   sceneWindows()  — from the narration's real word timings
 *   WHAT do the captions say, and when?   boldCards() / subtitleCards()
 *   HOW are they drawn?   captionFilters()  — ffmpeg drawtext, sized to the frame
 *
 * Captions are also used by the acted films (film-dialogue), which is why the styles live here. */

import { hasRtl, needsShaping } from "./content-lang.ts";
import type { ShapedFace } from "./caption-font.ts";
import type { StillCamera } from "./story-motion.ts";

/** `last` marks the final word of a scene (set by scriptWordTimes): a caption card never runs past it. */
/** (`score` is the listener's own word for how sure it is of a HEARD word, 0 to 1 — see sureWords.) */
export type WordT = { word: string; start: number; end: number; last?: boolean; score?: number };
export type Window = { t0: number; t1: number };
/** `words` = the card's own words, each with the time it is said and its piece of the card's text (the
 *  pieces join back into `text`). boldCards() sets them; the highlight style lights each one in turn. */
export type Card = { text: string; t0: number; t1: number; words?: Array<{ text: string; t0: number; t1: number }> };

/** How the words are put on screen.
 *   off        nothing
 *   bold       big upper-case words, a few at a time, in step with the voice (the social look)
 *   highlight  the same big words — and the one being said is lit, word by word (what every short-video
 *              tool leads with; drawn by the subtitle renderer, see highlightAss)
 *   subtitles  a clean line or two of sentence-case text at the bottom (the film look) */
export type CaptionStyle = "off" | "bold" | "highlight" | "subtitles";
export const CAPTION_STYLES: Array<{ key: CaptionStyle; label: string; blurb: string }> = [
  { key: "off", label: "Off", blurb: "No words on screen" },
  { key: "bold", label: "Bold", blurb: "Big words that pop in time with the voice" },
  { key: "highlight", label: "Highlight", blurb: "Big words — the one being said lights up" },
  { key: "subtitles", label: "Subtitles", blurb: "A clean line along the bottom, like a film" },
];
export const captionStyleOf = (v: unknown, fallback: CaptionStyle = "off"): CaptionStyle => (v === "off" || v === "bold" || v === "highlight" || v === "subtitles" ? v : fallback);

const countWords = (s: string): number => (s.trim().match(/\S+/g) || []).length;

/* ---- scripts written without spaces (Chinese, Japanese) ----
 * The first Chinese story (2026-11-23, a re-telling) showed what counting spaces does to one: a whole
 * scene is "one word", so every scene got the same share of the narration whatever it had to say, and
 * each scene's caption was a single line of forty glyphs running off both sides of the frame. Here a
 * line is cut into the words a dictionary finds in it, a glyph is measured as wide as it is drawn, and
 * the said length of a line is its glyphs. For every other script nothing below changes. */
const WIDE = /[぀-ヿ㐀-䶿一-鿿豈-﫿]/;
const WIDE_ALL = new RegExp(WIDE.source, "g");
const AFTER_WIDE = new RegExp(`(?<=${WIDE.source})`).source;
/** Is any of this text in a script written without spaces — square glyphs, each about 1.7 letters wide? */
export const hasWide = (s: string): boolean => WIDE.test(s);
/** A mark that sits ON the letter before it — a Hindi vowel sign above or below its consonant, an Urdu
 *  vowel mark — takes no room of its own (nor do the joiners). */
const NO_WIDTH = /[\p{Mn}\p{Me}‌‍]/u;
/** How wide a text draws, in Latin letters (what every line budget here is counted in). */
export function textWidth(s: string): number {
  let n = 0;
  for (const ch of s) n += WIDE.test(ch) ? 1.7 : NO_WIDTH.test(ch) ? 0 : 1;
  return n;
}
/** How long a unit takes to say, next to its neighbours: a word is one, a Chinese word is its glyphs. */
export const unitWeight = (u: string): number => Math.max(1, (u.match(WIDE_ALL) || []).length);

type WordSegmenter = { segment(s: string): Iterable<{ segment: string }> };
let segmenter: WordSegmenter | null | undefined;
/** A run of glyphs as the words a dictionary finds in it (glyph by glyph where there is no dictionary). */
function wordPieces(run: string): string[] {
  if (segmenter === undefined) {
    const Seg = (Intl as unknown as { Segmenter?: new (locale: string, o: { granularity: "word" }) => WordSegmenter }).Segmenter;
    try { segmenter = Seg ? new Seg("zh", { granularity: "word" }) : null; } catch { segmenter = null; }
  }
  return segmenter ? Array.from(segmenter.segment(run), (x) => x.segment) : Array.from(run);
}

/** A line as the units a voice says one after another, each as it will be drawn (see drawable): its
 *  words — and, in a script without spaces, the words found in each run of glyphs, so that a caption is
 *  never cut inside one. A mark stays on the unit before it: there, the marks are the only pauses. */
export function saidUnits(line: string): string[] {
  // (a colon, a semicolon or a dash between words is a pause, and cannot be drawn — the first two
  //  separate a filter's options: a comma stands for it, where it used to vanish and run "she heard
  //  it: a slow bell" together)
  if (!WIDE.test(line)) return drawableClock(line.replace(/[:;](?=\s|$)/g, ",").replace(/(?<=[\p{L}\p{N}])\s+[—–]+\s+/gu, ", ")).split(" ").filter(Boolean);
  // the full-width marks as the plain ones drawable() keeps; a dash between glyphs is a pause too
  const plain = line
    .replace(/[，、；：]/g, ",").replace(/[。．]/g, ".").replace(/！/g, "!").replace(/？/g, "?")
    .replace(new RegExp(`${AFTER_WIDE}\\s*[—–]+\\s*`, "g"), ", ")
    .replace(new RegExp(`${AFTER_WIDE}[;:]`, "g"), ",");
  const out: string[] = [];
  for (const run of drawable(plain).split(" ").filter(Boolean)) {
    if (!WIDE.test(run)) { out.push(run); continue; }
    let lead = "";
    for (const piece of wordPieces(run)) {
      if (/[\p{L}\p{N}]/u.test(piece)) { out.push(lead + piece); lead = ""; }
      else if (out.length) out[out.length - 1] += piece;
      else lead += piece;
    }
  }
  return out;
}

/** Units back into a line of text. Nothing goes between two glyphs of a script without spaces — and,
 *  the way Chinese subtitles are set, the comma or full stop after a glyph is not drawn: the space (or
 *  the end of the line) says it. Any other text is its words with a space between. */
export function joinUnits(units: string[]): string {
  let out = "";
  for (const u of units) {
    if (!u) continue;
    out += (!out || (WIDE.test(out[out.length - 1]) && WIDE.test(u[0])) ? "" : " ") + u;
  }
  return WIDE.test(out) ? out.replace(new RegExp(`${AFTER_WIDE}[.,]+(?= |$)`, "g"), "").trim() : out;
}

/* Where a Chinese line is better not cut. A word that leans on what FOLLOWS it (一 在 和 把 …) should not
 * end a card, and a particle that leans on what came BEFORE (的 了 着 过 …) should not start one: the
 * first real render had "人们都说这座老剧院一 / 到午夜就从未真正空过" and "GUS 和 ISLA 在 / 这里打扫多年",
 * which read as stumbles; "…老剧院 / 一到午夜…" and "GUS 和 ISLA / 在这里…" do not. This is not grammar —
 * only the commonest function words, each worth about two glyphs of unevenness. A word with a mark on
 * it is a pause, and a pause is always a fine place to cut. No effect on a script with spaces. */
const LEANS_FORWARD = new Set(Array.from("一在和与及就也都还又才把被对从向往为给跟比让使而但却那这每很太最更不没别是有将要"));
const LEANS_BACK = new Set(Array.from("的了着过吗呢吧啊们里上下中内外后前时地得般"));
/** What it costs, in letters of unevenness, to cut a line between these two units. */
export const cutCost = (prev: string, next: string): number =>
  (LEANS_FORWARD.has(prev) ? 3.4 : 0) + (LEANS_BACK.has(next.replace(/[.,!?…]+$/u, "")) ? 3.4 : 0);

/** What a scene has to say, as a length: its words — or, in a script without spaces, its glyphs. */
const saidLength = (line: string): number => (WIDE.test(line) ? saidUnits(line).reduce((n, u) => n + unitWeight(u), 0) : countWords(line));

/** No picture is up for less than this, however little its scene has to say. */
export const MIN_SCENE_S = 1.2;

/* ---- the script, laid over what was heard ----
 * The listener's words used to be matched to the script by COUNT alone: scene k started at the heard
 * word the same fraction of the way through, and inside a scene the j-th written word took the j-th
 * heard word's time. That holds while the listener hears every word. On 2026-11-23 a story told in a
 * performed character voice had its whole first sentence missed — ten words of 147 — and every caption
 * in the story came up late (1.9 s on average, 4.2 s at worst; every picture changed late too): ten
 * missing words move every count after them.
 *
 * So the SAME WORDS are found first. Where a written word and a heard word are the same word, in order
 * (the longest such chain), the written word is said exactly when that heard word is. The words in
 * between — a number read out, a name heard wrong, a sentence the listener missed — are laid between
 * the anchors on either side of them. Only when too few words are the same (a different text, a garbled
 * listen) is anything counted into place as before. */
/** How long an unheard word is given when nothing says otherwise: an ordinary speaking pace. */
export const SAY_PACE = 0.42;
/** (Urdu is typed with the Arabic forms of some of its letters as often as with its own — ك ي ه for ک ی ہ,
 *  ہ for ھ — and the listener writes either; Urdu, Arabic and Hindi digits are the digits. The same here.) */
const SAME_LETTER: Record<string, string> = { "ك": "ک", "ي": "ی", "ى": "ی", "ه": "ہ", "ە": "ہ", "ھ": "ہ" };
const digitOf = (c: string): string => { const p = c.codePointAt(0)!; return String(p >= 0x06F0 ? p - 0x06F0 : p - 0x0660); };
/** A word as it is compared: its letters and digits alone, lower-case, accents folded. */
const atomOf = (w: string): string => w.toLowerCase().normalize("NFKD").replace(/[^\p{L}\p{N}]/gu, "")
  .replace(/[كيىهەھ]/g, (c) => SAME_LETTER[c])
  .replace(/[٠-٩۰-۹]/g, digitOf)
  .replace(/[०-९]/g, (c) => String(c.codePointAt(0)! - 0x0966));
/** What is compared for one unit: the word itself — or, in a script without spaces, each of its glyphs
 *  (the listener hears such a script glyph by glyph). */
function unitAtoms(u: string): string[] {
  if (!WIDE.test(u)) return [atomOf(u)];
  const glyphs = u.match(WIDE_ALL);
  return glyphs && glyphs.length ? glyphs : [atomOf(u)];
}
/** The longest chain of pairs (written, heard) that are the same word, both in order. */
function sameWords(written: string[], heard: string[]): Array<[number, number]> {
  const M = written.length, H = heard.length;
  if (!M || !H || M * H > 4_000_000) return [];
  const d = new Uint16Array((M + 1) * (H + 1));
  const at = (i: number, j: number) => i * (H + 1) + j;
  for (let i = 1; i <= M; i++) for (let j = 1; j <= H; j++) {
    d[at(i, j)] = written[i - 1] && written[i - 1] === heard[j - 1] ? d[at(i - 1, j - 1)] + 1 : Math.max(d[at(i - 1, j)], d[at(i, j - 1)]);
  }
  const pairs: Array<[number, number]> = [];
  let i = M, j = H;
  while (i > 0 && j > 0) {
    if (written[i - 1] && written[i - 1] === heard[j - 1] && d[at(i, j)] === d[at(i - 1, j - 1)] + 1) { pairs.unshift([i - 1, j - 1]); i--; j--; }
    else if (d[at(i - 1, j)] >= d[at(i, j - 1)]) i--;
    else j--;
  }
  return pairs;
}
/** Enough of the words are the same for them to be anchors: at least half of whichever is fewer — the
 *  written words or the heard ones — and never fewer than `min`. (Half of the WRITTEN words would turn
 *  away the very case this is for: a listener that missed most of a scene and heard the rest exactly.) */
const anchored = (pairs: number, atoms: string[], heard: number, min: number): boolean =>
  pairs >= Math.max(min, Math.min(atoms.filter(Boolean).length, heard) * 0.5);

/* ---- where the voice is sounding ----
 * The words the listener did NOT hear still have to go somewhere. Laid "on from the last heard word at an
 * ordinary pace", a story's last line came up 1.7 seconds before it was spoken (2026-11-23, "The Keeper's
 * Tide", told in the Ghost voice): "…breathed against her ear:" — a long pause — and then, whispered,
 * "welcome home, daughter". The listener does not hear a whisper; the caption gave the ending away in
 * the pause and was gone before the whisper came.
 *
 * The voice track itself says where those words are: it is SOUNDING there, and quiet in the pause.
 * (The track is the narrator alone — the music is mixed in later — so sound is voice.) Unheard words are
 * laid over the stretches of their gap that have sound in them, and never across a pause.
 *
 * "Sound" is the track's LEVEL, frame by frame, against how loud this voice itself is — not ffmpeg's
 * silence detector, which goes by single samples: a performed voice rings on after a word (the Ghost
 * speaks "from another room"), and measured on a real take that echo kept every pause but one "not
 * silent". The level tells them apart: a whisper sits 5 to 15 dB under the voice's loud level, the echo
 * dying away 20 and more. Two readings are handed on — the CLEAR voice (within CLEAR_VOICE_DB of the
 * loud level) is tried first; if it cannot hold the words, anything within ANY_SOUND_DB; and if neither
 * can, the older rule. */
export type Span = [number, number];

/** How far under this voice's loud level the clear voice still is (a whisper is; an echo is not)… */
export const CLEAR_VOICE_DB = 15;
/** …and how far under it anything at all still counts as sound. */
export const ANY_SOUND_DB = 30;
/** A quiet shorter than this is the space between two words, not a pause. */
export const PAUSE_MIN_S = 0.3;
/** The least time a spoken word takes: less sound than this for each unheard word cannot be those words. */
export const MIN_SAY = 0.2;

/** The level of each short frame of a track, out of ffmpeg's print-out (
 *  `astats=metadata=1:reset=1,ametadata=print:key=lavfi.astats.Overall.RMS_level`): when the frame
 *  starts, and its level in dB (a frame of pure silence reads -inf, kept as -Infinity). */
export function levelFrames(printout: string): Array<{ t: number; db: number }> {
  const out: Array<{ t: number; db: number }> = [];
  let t: number | null = null;
  for (const line of (printout || "").split(/\r?\n/)) {
    const at = /pts_time:\s*(-?[\d.]+)/.exec(line);
    if (at) { t = Number(at[1]); continue; }
    const lv = /RMS_level=\s*(-?inf|-?[\d.]+)/i.exec(line);
    if (lv && t !== null && Number.isFinite(t)) {
      const db = /inf/i.test(lv[1]) ? -Infinity : Number(lv[1]);
      if (!Number.isNaN(db)) out.push({ t, db });
      t = null;
    }
  }
  return out;
}

/** Where the track is sounding: the stretches whose level is within `under` dB of the voice's loud level
 *  (the level its loudest tenth of frames reaches). A quiet shorter than PAUSE_MIN_S does not split a
 *  stretch; a blip shorter than 0.08 s is not one. */
export function soundSpans(frames: Array<{ t: number; db: number }>, total: number, under: number): Span[] {
  const real = frames.filter((f) => Number.isFinite(f.db)).map((f) => f.db).sort((a, b) => a - b);
  if (!real.length || !(total > 0)) return [];
  const loud = real[Math.min(real.length - 1, Math.floor(real.length * 0.9))];
  const floor = loud - under;
  // how long one frame lasts: the commonest step between two of them
  const steps = frames.slice(1).map((f, i) => f.t - frames[i].t).filter((d) => d > 0).sort((a, b) => a - b);
  const step = steps.length ? steps[Math.floor(steps.length / 2)] : 0.05;
  const spans: Span[] = [];
  for (const f of frames) {
    if (!(f.db >= floor)) continue;
    const a = Math.max(0, f.t), b = Math.min(total, f.t + step);
    const last = spans[spans.length - 1];
    if (last && a - last[1] < PAUSE_MIN_S) last[1] = Math.max(last[1], b);
    else spans.push([a, b]);
  }
  return spans.filter(([a, b]) => b - a >= 0.08);
}

/** Both readings of a track, the clear voice first — what scriptWordTimes takes as `speech`. */
export function soundLevels(frames: Array<{ t: number; db: number }>, total: number): Span[][] {
  // always in this order — the clear voice is [0] even when it found nothing (stillBeingSaid reads [0])
  const clear = soundSpans(frames, total, CLEAR_VOICE_DB), any = soundSpans(frames, total, ANY_SOUND_DB);
  return clear.length || any.length ? [clear, any] : [];
}
/** The stretches of the gap [g0, g1] that have the voice in them, for `run` unheard words — or null when
 *  they cannot hold that many words (MIN_SAY each).
 *  Sound right against a heard word, with quiet between it and the rest, is that word ringing on (or the
 *  next heard word drawing breath): the unheard words are in the rest — when the rest can hold them. What
 *  a listener misses is a quiet PHRASE, set apart by a pause; a word in the same breath as one it heard,
 *  it hears. */
function voicedIn(speech: Span[], g0: number, g1: number, run: number, leftHeard: boolean, rightHeard: boolean): Span[] | null {
  if (!(g1 - g0 > 0.05)) return null;
  let ps = speech.map(([s, e]): Span => [Math.max(s, g0), Math.min(e, g1)]).filter(([s, e]) => e - s >= 0.05);
  const holds = (list: Span[]) => list.reduce((sum, [s, e]) => sum + (e - s), 0) >= run * MIN_SAY;
  if (ps.length > 1 && leftHeard && ps[0][0] - g0 < 0.03 && holds(ps.slice(1))) ps = ps.slice(1);
  if (ps.length > 1 && rightHeard && g1 - ps[ps.length - 1][1] < 0.03 && holds(ps.slice(0, -1))) ps = ps.slice(0, -1);
  return ps.length && holds(ps) ? ps : null;
}

/** `pieces` with every stretch of `cut` taken out of them (a sliver under 0.05 s that is left is dropped). */
function without(pieces: Span[], cut: Span[]): Span[] {
  let out = pieces;
  for (const [c0, c1] of cut) {
    const next: Span[] = [];
    for (const [s, e] of out) {
      if (c1 <= s || c0 >= e) { next.push([s, e]); continue; }
      if (c0 - s >= 0.05) next.push([s, c0]);
      if (e - c1 >= 0.05) next.push([c1, e]);
    }
    out = next;
  }
  return out;
}

/** `run` words shared out over the stretches by how long each is, in WHOLE words — so no word is drawn
 *  across a silence — and spread evenly inside each. Returns each word's start and end, in order. */
export function layOver(pieces: Span[], run: number): Array<{ s: number; e: number }> {
  const voiced = pieces.reduce((sum, [s, e]) => sum + (e - s), 0);
  const out: Array<{ s: number; e: number }> = [];
  if (!(voiced > 0) || run <= 0) return out;
  const ideal = pieces.map(([s, e]) => (run * (e - s)) / voiced);
  const given = ideal.map((x) => Math.floor(x + 1e-9));
  let left = run - given.reduce((a, b) => a + b, 0);
  // what is left over goes to the stretches the rounding cut shortest (the earlier, on a tie)
  const order = ideal.map((x, k) => ({ k, frac: x - given[k] })).sort((a, b) => b.frac - a.frac || a.k - b.k);
  for (let n = 0; left > 0 && order.length; n++, left--) given[order[n % order.length].k]++;
  pieces.forEach(([s, e], k) => {
    const per = given[k] ? (e - s) / given[k] : 0;
    for (let q = 0; q < given[k]; q++) out.push({ s: s + q * per, e: s + (q + 1) * per });
  });
  return out;
}

/** How much of the script the listener heard as itself: 1 = every word, 0 = none of them. */
export function heardShare(lines: string[], words: WordT[]): number {
  const atoms: string[] = [];
  for (const l of lines) for (const u of saidUnits(l)) atoms.push(...unitAtoms(u));
  const real = atoms.filter(Boolean).length;
  if (!real || !words.length) return 0;
  return sameWords(atoms, words.map((w) => atomOf(w.word))).length / real;
}
/** A first listen that heard less of the script than this is worth a second, softer one. (A performed
 *  character voice's quiet opening sentence was not taken for speech at all on 2026-11-23 — 137 words of
 *  147; the same recording heard with the voice detector set softer gave all 147.) */
export const LISTEN_AGAIN_UNDER = 0.97;

/* ---- words the listener was not sure of ----
 * The listener gives every word a time AND says how sure it is of it. On 2026-11-23 a story told in the
 * Ghost voice had one line — "yet still they came" — drawn in the pause BEFORE it was spoken (four words
 * in 0.7 s, straight after "door,") and nothing on screen while it was said: the listener had fitted the
 * words into the swell that leads that voice in, and left the line itself without a word. The same film
 * listened to again came out right every time — nothing could be seen of it afterwards.
 *
 * What a listener does with words it has fitted where they are not: it scores them near nothing. Measured
 * that day over 2,041 words of 19 real listens (six voices; clean tracks and finished films): 44 words
 * scored under 0.2 — "a", "the", "and", a name spelt another way — and EVERY one of them stood alone
 * between two words the listener was sure of; not once were two such words side by side. So one unsure
 * word is where it says it is (its neighbours hold it there), and two or more in a row are not believed:
 * they are taken out of what was heard, and the script's words for them are placed like any others nobody
 * heard — where the voice is sounding, and first of all anywhere but where the listener squeezed them. */
/** A heard word the listener itself scored under this… */
export const DOUBT_SCORE = 0.2;
/** …with this many of them in a row, is not believed. */
export const DOUBT_RUN = 2;
/** …unless the listener is unsure of most of what it heard — the MIDDLE score of the whole listen is
 *  under this: then its scores tell nothing apart in this voice, and every word is taken at its word as
 *  it always was. (Measured the same day, the middle score of whole listens: 0.69–0.73 in the Ghost's
 *  English, 0.76–0.82 in Spanish, French and German, 0.95 in Chinese, 0.52–0.65 for sung lyrics; a
 *  Spanish voice listened to as English — the one listen on hand with runs — 0.57.) */
export const DOUBT_OFF_MIDDLE = 0.4;
/** …and unless the run has NO ROOM to be anywhere else: less than this much free time between the sure
 *  words on either side of it, beyond the time the run itself was given. Such a run is held where it
 *  is by its neighbours exactly as one unsure word alone is. (The first Spanish story made with the
 *  rule live, 2026-11-23: "notita [clara y] pequeña" — "clara y" scored 0.00 and 0.00, squeezed into
 *  0.14 s of the 0.20 s between two sure words. Not believing them moved nothing — there was nowhere
 *  to move them — and cost the story a second listen. The line this rule is for had 2.45 s of room
 *  beside it: that is where it was really said.) */
export const DOUBT_ROOM_S = 0.5;

/** The listener's answer as words: each with its time and — when the listener said — how sure it was. */
export function listenedWords(raw: unknown): WordT[] {
  const r = raw as { segments?: Array<{ words?: Array<{ word?: unknown; start?: unknown; end?: unknown; score?: unknown }> }> } | null;
  const out: WordT[] = [];
  for (const seg of r?.segments || []) {
    for (const w of seg?.words || []) {
      if (typeof w.word === "string" && typeof w.start === "number" && typeof w.end === "number" && w.end > w.start) {
        out.push({ word: w.word, start: w.start, end: w.end, ...(typeof w.score === "number" && Number.isFinite(w.score) ? { score: w.score } : {}) });
      }
    }
  }
  return out;
}

/** What was heard, without the words the listener was not sure of (DOUBT_RUN or more in a row, each
 *  under DOUBT_SCORE, with DOUBT_ROOM_S or more of free time beside them): `sure` is what is left,
 *  `squeezed` is where each such run had been put, `doubted` how many words that was. A word with no
 *  score is taken at its word. */
export function sureWords(words: WordT[]): { sure: WordT[]; squeezed: Span[]; doubted: number } {
  const sure: WordT[] = [], squeezed: Span[] = [];
  let doubted = 0;
  const unsure = (w: WordT) => typeof w.score === "number" && w.score < DOUBT_SCORE;
  const scores = words.map((w) => w.score).filter((x): x is number => typeof x === "number").sort((a, b) => a - b);
  if (scores.length && scores[Math.floor(scores.length / 2)] < DOUBT_OFF_MIDDLE) return { sure: words, squeezed: [], doubted: 0 };
  for (let i = 0; i < words.length; ) {
    let j = i;
    while (j < words.length && unsure(words[j])) j++;
    // the free time beside the run: from the sure word before it to the sure word after it (to the end of
    // what was heard, when it is the last thing heard — nothing holds it there), less its own
    const span = j > i ? Math.max(0, words[j - 1].end - words[i].start) : 0;
    const from = i > 0 ? words[i - 1].end : 0;
    const room = j > i ? (j < words.length ? words[j].start - from - span : Infinity) : 0;
    if (j - i >= DOUBT_RUN && room >= DOUBT_ROOM_S) {
      squeezed.push([words[i].start, Math.max(words[j - 1].end, words[i].start)]);
      doubted += j - i;
      i = j;
    } else if (j > i) {
      // one unsure word alone — or a run with no room to be anywhere else: held where it is by its neighbours
      for (let q = i; q < j; q++) sure.push(words[q]);
      i = j;
    } else {
      sure.push(words[i]);
      i++;
    }
  }
  return { sure, squeezed, doubted };
}

/** How good a listen is: how much of the script it heard AND was sure of, and how many words it was not. */
export function listenQuality(lines: string[], words: WordT[]): { share: number; doubted: number } {
  const { sure, doubted } = sureWords(words);
  return { share: heardShare(lines, sure), doubted };
}
/** A listen that missed part of the script — or fitted words where it was not sure of them — is worth
 *  another, softer one. */
export const listenAgain = (q: { share: number; doubted: number }): boolean => q.share < LISTEN_AGAIN_UNDER || q.doubted > 0;

/** When each scene's first word is said, where the scenes' own words say so — null for a scene whose
 *  opening (and the close of the scene before it) the listener did not hear; null altogether when the
 *  heard words are not the script's. */
function sceneStarts(lines: string[], words: WordT[]): Array<number | null> | null {
  const atoms: string[] = [];
  const first: number[] = [];
  for (const l of lines) { first.push(atoms.length); for (const u of saidUnits(l)) atoms.push(...unitAtoms(u)); }
  const pairs = sameWords(atoms, words.map((w) => atomOf(w.word)));
  if (!anchored(pairs.length, atoms, words.length, 3)) return null;
  const heardAt = new Map(pairs);
  return lines.map((_, k) => {
    if (!k) return 0;
    const end = k + 1 < lines.length ? first[k + 1] : atoms.length;
    // the close of the scene before, as it was heard (one of its last three words)
    let closed: number | null = null;
    for (let i = first[k] - 1; i >= Math.max(first[k - 1], first[k] - 3) && closed === null; i--) {
      const h = heardAt.get(i);
      if (h !== undefined) closed = words[h].end + (first[k] - 1 - i) * SAY_PACE;
    }
    // its own first word as it was heard — or counted back from the first of its opening words that was
    for (let j = first[k]; j < Math.min(end, first[k] + 4); j++) {
      const h = heardAt.get(j);
      if (h !== undefined) return Math.max(words[h].start - (j - first[k]) * SAY_PACE, closed ?? 0);
    }
    return closed;
  });
}

/** When each scene's part of the narration is spoken: one window per line, tiling [0, total] exactly
 *  (a picture stays up until the first word of the next scene).
 *
 *  A scene starts when its first word is heard (sceneStarts). Where that cannot be told — the heard
 *  words are not the script's, or that stretch was not heard — it starts at the heard word that sits
 *  the same fraction of the way through as its first word does in the script. With no heard words at
 *  all, the scenes share the track by how much each has to say. */
export function sceneWindows(lines: string[], words: WordT[], total: number): Window[] {
  const n = lines.length;
  if (!n) return [];
  const T = Math.max(total, n * MIN_SCENE_S);
  const counts = lines.map((l) => Math.max(1, saidLength(l)));
  const sum = counts.reduce((a, b) => a + b, 0);
  const heardStart = words.length ? sceneStarts(lines, words) : null;
  const starts: number[] = [0];
  let said = counts[0];
  for (let k = 1; k < n; k++) {
    const frac = said / sum;
    const known = heardStart ? heardStart[k] : null;
    let at = known !== null && known !== undefined ? known : words.length ? words[Math.min(words.length - 1, Math.round(frac * words.length))].start : frac * T;
    // in order, each scene given at least its minimum, and room left for the ones still to come
    at = Math.max(starts[k - 1] + MIN_SCENE_S, Math.min(at, T - (n - k) * MIN_SCENE_S));
    starts.push(at);
    said += counts[k];
  }
  return starts.map((t0, k) => ({ t0, t1: k + 1 < n ? starts[k + 1] : T }));
}

/** The scenes a narrated story is told in: the ones that have something to say, at most `max` of them —
 *  each kept WITH the picture the maker approved for it, so dropping an empty scene never slides every
 *  later picture onto the wrong scene. `approved` is index-aligned with `scenes` as they came in. */
export function keepToldScenes<S extends { caption?: string }>(scenes: S[], approved: (string | null | undefined)[], max: number): { scenes: S[]; approved: (string | null)[] } {
  const kept = (scenes || []).map((s, i) => ({ s, img: (approved || [])[i] || null })).filter((x) => !!x.s && !!(x.s.caption || "").trim()).slice(0, Math.max(1, max));
  return { scenes: kept.map((x) => x.s), approved: kept.map((x) => x.img) };
}

/** Where the talking stops inside each window, read from ffmpeg's `silencedetect` report of the film's
 *  sound: a window that ENDS in quiet is cut back to where that quiet begins (plus a breath). Windows
 *  that do not end in quiet are returned as they are. */
export function trimToSound(windows: Window[], silenceReport: string): Window[] {
  const starts = [...(silenceReport || "").matchAll(/silence_start:\s*(-?[\d.]+)/g)].map((m) => Number(m[1]));
  const ends = [...(silenceReport || "").matchAll(/silence_end:\s*(-?[\d.]+)/g)].map((m) => Number(m[1]));
  const quiet = starts.map((s0, i) => ({ s: Math.max(0, s0), e: i < ends.length ? ends[i] : Infinity }));
  return windows.map((w) => {
    const q = quiet.find((x) => x.s > w.t0 + 1 && x.s < w.t1 - 0.4 && x.e >= w.t1 - 0.3);
    return q ? { t0: w.t0, t1: Math.min(w.t1, q.s + 0.5) } : w;
  });
}

/** Letters, digits and the punctuation that can be drawn without quoting trouble. An apostrophe becomes
 *  the typographic one: a straight one would end the text inside the filter. A dash between words
 *  becomes a space, so "door—open" does not close up into one word.
 *  (Hindi and Urdu — scripts that are SHAPED — keep their marks: see shapedDrawable.) */
export const drawable = (s: string): string => (needsShaping(s) ? shapedDrawable(s) : s.replace(/[']/g, "’").replace(/[—–]/g, " ").replace(/[^\p{L}\p{N} .,!?$%’…-]/gu, "").replace(/\s+/g, " ").trim());
/** A CAPTION KEEPS ITS CLOCK TIME (2026-12-14: "11:58 pm" was drawn "1158 PM" — drawable() drops every colon, as the
 *  covers and posters need). The caption cards alone keep the colon BETWEEN DIGITS; captionFilters hands it to drawtext as
 *  "\\:", which draws a colon (checked with the local ffmpeg); the highlight renderer (.ass) draws it as it is. */
const CLOCK_MARK = "QXCLOCKQX";
export const drawableClock = (s: string): string => drawable(String(s || "").replace(/(\d):(?=\d\d)/g, `$1${CLOCK_MARK}`)).split(CLOCK_MARK).join(":");
/** …and drawn by drawtext, whose options a bare colon would split. */
export const drawtextClock = (s: string): string => s.replace(/:/g, "\\:");

/* ---- scripts that are SHAPED (Hindi, Urdu — content-lang.ts → needsShaping) ----
 * Their marks are half of every word: a Hindi vowel sign (ा ि ी ु े ो ं ्…) is a mark, not a letter, and
 * the old allow-list dropped every one — "पुरानी हवेली" came out "परन हवल". So the marks stay, and so do
 * the joiners Urdu uses inside a word. Their own sentence marks — the Urdu full stop ۔, comma ، and
 * question mark ؟, the Hindi danda । — are read here as ours, so every rule below (a card ends with its
 * sentence, a pause is where a line turns) works the same; they are drawn as the script's own again
 * (nativeMarks). The text is put in its composed form first, as it is drawn. */
const AS_OURS: Record<string, string> = { "۔": ".", "؟": "?", "،": ",", "؛": ",", "।": ".", "॥": ".", "٪": "%" };
function shapedDrawable(s: string): string {
  return s.normalize("NFC").replace(/[']/g, "’").replace(/[—–]/g, " ").replace(/[۔؟،؛।॥٪]/g, (m) => AS_OURS[m])
    .replace(/[^\p{L}\p{M}\p{N}‌‍ .,!?$%’…-]/gu, "").replace(/\s+/g, " ").trim();
}
const ARABIC_LETTER = "\\u0600-\\u06FF\\u0750-\\u077F\\u08A0-\\u08FF\\uFB50-\\uFDFF\\uFE70-\\uFEFF";
const URDU_MARK_AFTER = new RegExp(`(?<=[${ARABIC_LETTER}]\\p{M}*)[.,?]`, "gu");
const URDU_MARK: Record<string, string> = { ".": "۔", ",": "،", "?": "؟" };
const DANDA_AFTER = /(?<=[ऀ-ॿ])\./g;
/** The marks drawable() read as ours, drawn as the script's own again — after an Urdu word the Urdu full
 *  stop, comma and question mark, after a Hindi one the danda. Anything else is left as it is ("3.5"). */
export function nativeMarks(s: string): string {
  return s.replace(URDU_MARK_AFTER, (m) => URDU_MARK[m]).replace(DANDA_AFTER, "।");
}

/** The SCRIPT's own words, each given the time it is said — so the captions say exactly what was written
 *  (a name spelt right, "1981" as written, nothing a transcriber misheard) and still move in step with
 *  the voice. Inside a scene's window a written word takes the time of the heard word that IS that word;
 *  the words between two such anchors are laid between them, and words before the first or after the
 *  last run up to it or on from it at an ordinary pace (see "the script, laid over what was heard").
 *  When too few words are the same, the written and the heard words are matched by position instead;
 *  a scene in which nothing was heard spreads its words evenly.
 *  The words are returned as they will be drawn (see drawable), in order, scene after scene.
 *  With `sparse`, a window in which fewer than minHeard of the line's words were heard is not timed by
 *  them: its words run from the first heard word (or `lead` after the window opens) to `tail` before
 *  it closes.
 *  With `speech` (where the voice track has sound, the clear voice first — soundLevels), words nobody
 *  heard are laid over the sound in their gap, never across a silence ("where the voice is sounding").
 *  With `squeezed` (where the listener had put words it was not sure of — sureWords, which also takes
 *  them out of `words`), the words nobody is sure of go anywhere in their gap but there, when the rest of
 *  it can hold them. */
export function scriptWordTimes(lines: string[], words: WordT[], windows: Window[], sparse?: { minHeard: number; lead: number; tail: number }, speech?: Span[][], squeezed?: Span[]): WordT[] {
  const room = (list: Span[]) => list.reduce((sum, [s, e]) => sum + (e - s), 0);
  const out: WordT[] = [];
  lines.forEach((line, k) => {
    const win = windows[k];
    const toks = saidUnits(line);
    if (!win || !toks.length) return;
    const last = k === lines.length - 1;
    const heard = words.filter((w) => w.start >= win.t0 - 1e-6 && (last || w.start < win.t1 - 1e-6));
    const M = toks.length;
    // where each unit sits in the line, by how long it takes to say: a word is one — so for a script
    // with spaces this is simply its place in the line — and a Chinese word is its glyphs (the aligner
    // hears Chinese glyph by glyph)
    const at: number[] = [0];
    for (const tk of toks) at.push(at[at.length - 1] + unitWeight(tk));
    const S = at[M];
    // `sparse` (acted films): a voice the aligner could barely follow — a snarling creature, a whisper —
    // gives a few early words and then nothing, and timing the whole line by those would take it off
    // screen while it is still being said. Heard too little of it? The line starts at the first heard
    // word (or just after the cut) and runs to the end of its window.
    const thin = !!sparse && heard.length < sparse.minHeard * S;
    if (thin) {
      // just after the cut — unless the first word that WAS heard comes well into the shot (a late entrance)
      const late = heard.length && heard[0].start - win.t0 > 1.5 ? heard[0].start - 0.2 : win.t0 + sparse!.lead;
      const t0 = Math.min(Math.max(win.t0, late), win.t1 - 0.5);
      const t1 = Math.max(t0 + 0.4, win.t1 - sparse!.tail);
      const per = (t1 - t0) / S;
      toks.forEach((word, j) => out.push({ word, start: t0 + at[j] * per, end: t0 + at[j + 1] * per, ...(j === M - 1 ? { last: true } : {}) }));
      return;
    }
    const Hn = heard.length;
    // THE SAME WORDS, WHERE THEY WERE HEARD
    const atoms: string[] = [];
    const firstAtom: number[] = [];
    for (const tk of toks) { firstAtom.push(atoms.length); atoms.push(...unitAtoms(tk)); }
    firstAtom.push(atoms.length);
    const pairs = Hn ? sameWords(atoms, heard.map((w) => atomOf(w.word))) : [];
    if (anchored(pairs.length, atoms, Hn, 2)) {
      const A = atoms.length;
      const when: Array<{ s: number; e: number } | null> = atoms.map(() => null);
      for (const [i, h] of pairs) when[i] = { s: heard[h].start, e: heard[h].end };
      const firstHeard = pairs[0][1], lastHeard = pairs[pairs.length - 1][1];
      for (let i = 0; i < A; ) {
        if (when[i]) { i++; continue; }
        let j = i;
        while (j < A && !when[j]) j++;
        const run = j - i;
        const left = i > 0 ? when[i - 1]!.e : null, right = j < A ? when[j]!.s : null;
        // WHERE THE VOICE IS SOUNDING in this gap, when the track has been read: the unheard words are
        // there — after the pause, if there is one — and not "on from the last heard word".
        let laid: Array<{ s: number; e: number }> | null = null;
        for (const level of speech || []) {
          const g0 = left !== null ? left : win.t0;
          const pieces = voicedIn(level, g0, right !== null ? Math.max(right, g0) : win.t1, run, left !== null, right !== null);
          if (!pieces) continue;
          // …and first of all anywhere but where the listener squeezed words it was not sure of
          const elsewhere = squeezed && squeezed.length ? without(pieces, squeezed) : pieces;
          const over = layOver(room(elsewhere) >= run * MIN_SAY ? elsewhere : pieces, run);
          if (over.length === run) { laid = over; break; }
        }
        if (laid) {
          for (let q = i; q < j; q++) when[q] = laid[q - i];
          i = j;
          continue;
        }
        // (the track was not read, or has no sound here that could be these words — the older rule.)
        // Not where the listener squeezed them: a squeeze that opens the stretch is stepped past, when
        // what is left of the stretch can still hold the words.
        const past = (from: number, to: number): number => {
          for (const [q0, q1] of squeezed || []) if (q0 < from + 0.3 && q1 > from && to - q1 >= run * MIN_SAY) return q1;
          return from;
        };
        let a: number, b: number;
        if (left !== null && right !== null) { a = past(left, right); b = Math.max(a, right); }
        // before the first anchor: from where the listener started hearing something else — when that
        // leaves time for these words to be said in — or at an ordinary pace up to the anchor (not before
        // the scene opens)
        else if (right !== null) {
          b = right;
          const from = firstHeard > 0 ? Math.min(heard[0].start, b) : NaN;
          a = Math.max(win.t0, b - from >= run * MIN_SAY ? from : b - run * SAY_PACE);
        }
        // after the last anchor: as far as the listener went on hearing — when that is long enough for
        // these words to have been said in (a stray sound heard just after the anchor must not have a
        // whole line squeezed into it) — or at an ordinary pace
        else {
          a = past(left!, win.t1);
          const on = lastHeard < Hn - 1 ? heard[Hn - 1].end : NaN;
          b = Math.max(a, on - a >= run * MIN_SAY ? on : Math.min(win.t1, a + run * SAY_PACE));
        }
        const per = (b - a) / run;
        for (let q = i; q < j; q++) when[q] = { s: a + (q - i) * per, e: a + (q - i + 1) * per };
        i = j;
      }
      toks.forEach((word, j) => {
        const a = when[firstAtom[j]]!, b = when[firstAtom[j + 1] - 1]!;
        out.push({ word, start: a.s, end: Math.max(b.e, a.s + 0.05), ...(j === M - 1 ? { last: true } : {}) });
      });
      return;
    }
    toks.forEach((word, j) => {
      const fin = j === M - 1 ? { last: true } : {};
      if (Hn) {
        const a = Math.min(Hn - 1, Math.floor((at[j] * Hn) / S));
        const b = Math.min(Hn - 1, Math.max(a, Math.ceil((at[j + 1] * Hn) / S) - 1));
        out.push({ word, start: heard[a].start, end: Math.max(heard[b].end, heard[a].start + 0.05), ...fin });
      } else {
        const per = (win.t1 - win.t0) / S;
        out.push({ word, start: win.t0 + at[j] * per, end: win.t0 + at[j + 1] * per, ...fin });
      }
    });
  });
  return speech && speech.length ? stillBeingSaid(out, speech[0]) : out;
}

/** A CAPTION GOES WITH THE PICTURE ITS WORDS WERE SAID IN (12-24: "DE CHIEN" was still up on the husband's face). A film made in one take
 *  has cuts only its picture knows: a card whose last word had time to be said before a cut ends on it. A word that starts right at the
 *  cut goes on over it. */
export const cardsOffCuts = (cards: Card[], cuts: ReadonlyArray<number>, said = 0.35): Card[] => cards.map((c) => {
  const last = c.words?.length ? c.words[c.words.length - 1].t0 : c.t0, cut = cuts.find((x) => x > c.t0 + said && x > last + said && x < c.t1 - 0.02);
  if (!cut) return c;
  const t1 = cut - 0.02;
  return { ...c, t1, ...(c.words ? { words: c.words.map((w) => ({ ...w, t1: Math.min(w.t1, t1) })) } : {}) };
});

/** NOBODY SAYS ONE WORD FOR FOUR SECONDS (12-24). With music under a scene the listener runs the last word before a quiet stretch on to
 *  the next voice ("Póntelo" 2.6 s, "上" 3.9 s), and its caption sat over the cut and the next character. A spoken word keeps its start
 *  and ends when it could have been said, slowly. Speech only: a sung note is held (hearSong does not use this). */
export const spokenWords = (words: WordT[]): WordT[] => words.map((w) => {
  const n = [...w.word.replace(/[^\p{L}\p{M}\p{N}]/gu, "")].length, most = WIDE.test(w.word) ? 0.3 + 0.35 * n : Math.min(1.4, 0.5 + 0.1 * n);
  return w.end - w.start > most ? { ...w, end: w.start + most } : w;
});

/** A WORD IS STILL BEING SAID WHILE THE VOICE GOES ON SOUNDING. The listener ends a whispered or
 *  drawn-out word early: on a re-telling of the same story (2026-11-23) it gave "welcome" 0.4 s, then
 *  nothing for over half a second while the whisper went straight on, then "home" — so the caption went
 *  blank in the middle of three words, and the cut fell between "welcome" and "home" as if a pause were
 *  there. Where the clear voice sounds all the way from the end of one word to the start of the next, the
 *  first word's time runs on to the second's. Never across the end of a scene, and never across a real
 *  pause: quiet is quiet. */
export const STILL_SAID_MAX_S = 1.5;
export function stillBeingSaid(timed: WordT[], clearVoice: Span[]): WordT[] {
  if (!clearVoice.length) return timed;
  const sounding = (a: number, b: number) => clearVoice.reduce((sum, [s, e]) => sum + Math.max(0, Math.min(e, b) - Math.max(s, a)), 0);
  return timed.map((w, i) => {
    const next = timed[i + 1];
    if (!next || w.last) return w;
    const gap = next.start - w.end;
    if (!(gap > 0.05) || gap > STILL_SAID_MAX_S) return w;
    return sounding(w.end, next.start) >= gap * 0.85 ? { ...w, end: next.start } : w;
  });
}

/* ---- what the timing was made from ----
 * Nobody can read the server's log. When a story's captions came up wrong there (2026-11-23, "words the
 * listener was not sure of"), nothing said what the listener had heard — and the same film listened to
 * again on a desk came out right, every time. So a piece that is timed to its narration keeps what the
 * timing was made from: its lines, every word the listener heard with its time and how sure it was,
 * where the voice track was sounding, how long the track ran. A few thousand characters — and with them
 * the timing can be worked out again anywhere, word for word (readTiming → sceneWindows →
 * scriptWordTimes). It is shown to the operator alone (the Archive's loader). */
export type TimingRecord = {
  v: 1;
  /** how long the voice track ran */
  seconds: number;
  lines: string[];
  /** every word the listener heard — the word, when it starts and ends, how sure (−1: it did not say) */
  heard: Array<[string, number, number, number]>;
  /** where the voice was sounding, as start,end,start,end… — the clear voice, and any sound at all */
  clear: number[];
  any: number[];
  /** why the voice track was not read, when it was not */
  unread?: string;
  /** what each picked person wore — the writer's outfit, then each scene's picture (narrated-story.server.ts → wardrobeTrace) */
  wardrobe?: Array<{ name: string; wrote: string; scenes: Array<{ worn: string; from: string } | null> }>;
  /** where each scene was set, and whether its place had a design sheet — narrated-story.server.ts → placeTrace */
  places?: { listed: string[]; main?: string; scenes: Array<{ place: string; sheeted: boolean; sheet: boolean }>; passed?: Array<boolean | null> };
  /** the story's one key object as the writer gave it — "" when it gave none (natural-lines.ts → TOLD_KEY_OBJECT) */
  key?: string;
  /** how many goes each scene's picture took, and why each was drawn again (null: not drawn in the job) */
  goes?: Array<{ goes: number; why: string[]; kept?: number; fault?: number; /** what the cast check said it saw on the last go — who, and what is here */ read?: string; /** what was decided after the last faulted go */ then?: string; /** the last-resort logo edit: kept | still marked | failed | off */ edited?: string } | null>;
  /** how much of the script was heard and sure (0 to 1); what the FIRST listen had heard when a softer
   *  second one was made; and whether the softer one was the one kept */
  share: number;
  first?: number;
  soft?: boolean;
  /** how many heard words were not believed, and how many of the script's words the voice track placed */
  doubted: number;
  placed: number;
};
/** No more heard words than this are kept (a story is a few hundred at most). */
export const TIMING_WORDS_MAX = 900;
const to2 = (x: number) => Math.round(x * 100) / 100;
const to3 = (x: number) => Math.round(x * 1000) / 1000;

/** The record of one timing. `listened` is everything the listener heard (unsure words too); `timed` is
 *  what scriptWordTimes made of it and `plain` the same without the voice track — the words that differ
 *  are the ones the track placed. */
export function timingRecord(o: {
  lines: string[]; listened: WordT[]; speech: Span[][]; seconds: number;
  timed?: WordT[]; plain?: WordT[]; first?: number; soft?: boolean; unread?: string;
}): TimingRecord {
  const flat = (spans?: Span[]) => (spans || []).flatMap(([s, e]) => [to2(s), to2(e)]);
  const q = listenQuality(o.lines, o.listened);
  const placed = o.timed && o.plain && o.timed.length === o.plain.length
    ? o.timed.filter((w, i) => Math.abs(w.start - o.plain![i].start) > 0.05).length : 0;
  return {
    v: 1,
    seconds: to3(o.seconds),
    lines: o.lines,
    heard: o.listened.slice(0, TIMING_WORDS_MAX).map((w): [string, number, number, number] => [w.word, to3(w.start), to3(w.end), typeof w.score === "number" ? to3(w.score) : -1]),
    clear: flat(o.speech[0]),
    any: flat(o.speech[1]),
    ...(o.unread ? { unread: o.unread.slice(0, 200) } : {}),
    share: to3(q.share),
    ...(typeof o.first === "number" ? { first: to3(o.first) } : {}),
    ...(o.soft ? { soft: true } : {}),
    doubted: q.doubted,
    placed,
  };
}

/** A record read back into what the timing is made from — null when it is not one. */
export function readTiming(rec: unknown): { lines: string[]; listened: WordT[]; speech: Span[][]; seconds: number } | null {
  const r = rec as Partial<TimingRecord> | null;
  if (!r || typeof r !== "object" || r.v !== 1 || !Array.isArray(r.lines) || !Array.isArray(r.heard)) return null;
  const pairs = (flat: unknown): Span[] => {
    const out: Span[] = [];
    if (Array.isArray(flat)) for (let i = 0; i + 1 < flat.length; i += 2) if (typeof flat[i] === "number" && typeof flat[i + 1] === "number") out.push([flat[i], flat[i + 1]]);
    return out;
  };
  const listened: WordT[] = [];
  for (const h of r.heard) {
    if (Array.isArray(h) && typeof h[0] === "string" && typeof h[1] === "number" && typeof h[2] === "number") {
      listened.push({ word: h[0], start: h[1], end: h[2], ...(typeof h[3] === "number" && h[3] >= 0 ? { score: h[3] } : {}) });
    }
  }
  const clear = pairs(r.clear), any = pairs(r.any);
  return { lines: r.lines.map(String), listened, speech: clear.length || any.length ? [clear, any] : [], seconds: Number(r.seconds) || 0 };
}

/** The record in one line, for the operator. */
export function timingLine(rec: unknown): string | null {
  const r = rec as Partial<TimingRecord> | null;
  const t = readTiming(rec);
  if (!r || !t) return null;
  const said = t.lines.reduce((n, l) => n + saidUnits(l).length, 0);
  const pct = (x: unknown) => `${Math.round((typeof x === "number" ? x : 0) * 100)}%`;
  const listen = `heard ${t.listened.length} words for ${said} written (${pct(r.share)} sure)`
    + (typeof r.first === "number" ? ` — ${r.soft ? "softer second listen kept" : "softer second listen no better"}, the first had ${pct(r.first)}` : "");
  const track = t.speech.length ? `voice track read: ${t.speech[0].length} clear / ${t.speech[1].length} any` : `voice track NOT read${r.unread ? ` (${r.unread})` : ""}`;
  return `timing: ${listen} · ${track} · ${r.doubted || 0} not believed · ${r.placed || 0} placed by the track`;
}

/** The longest BOLD card, in characters: one line of big words at one size. */
export const BOLD_LINE = 18;

/* Words that lean on what FOLLOWS them — articles, joining words, the commonest prepositions, "his" and
 * "her", the little pronouns French and Spanish hang on a verb. A card that ends on one reads as a
 * stumble: a faceless video made on 2026-11-23 showed "KEEPER HEARD A", "FLATTENED, AND HE" and
 * "STOPPED, AND THE". By language, because the same letters are a different word in another one ("die"
 * is an article in German and a verb in English). "is" and "was" are not here: "HER NAME WAS" / "WREN
 * OAKHOLLOW" is a reveal, not a stumble. A word with a mark on it is a pause, and is not looked up. */
const LEAN: Record<string, Set<string>> = {
  en: new Set("a an the and or but nor so of to in on at for with from by as into onto over under near than that who which when while if because his her their my your our its this these those no not".split(" ")),
  es: new Set("el la los las un una unos unas y e o u pero de del en a al con por para sin sobre que cuando si porque su sus mi mis tu tus no se me te lo le nos".split(" ")),
  fr: new Set("le la les un une des et ou mais de du en à au aux avec pour par sans sur dans que qui quand si car son sa ses mon ma mes ton ta tes ne se me te je tu il elle on nous vous ils elles".split(" ")),
  de: new Set("der die das den dem des ein eine einen einem einer und oder aber von zu zum zur in im an am auf mit für aus bei nach über unter dass wenn weil sein seine ihr ihre mein meine kein keine nicht".split(" ")),
  // (Hindi and Urdu: the joining words, "a", "this" / "that", the possessives, "not")
  hi: new Set("और या लेकिन मगर बल्कि कि जो जब अगर क्योंकि जैसे एक यह वह ये वो इस उस इन उन मेरा मेरी मेरे तेरा तेरी तेरे उसका उसकी उसके इसका इसकी इसके उनका उनकी उनके हमारा हमारी हमारे तुम्हारा तुम्हारी तुम्हारे आपका आपकी आपके अपना अपनी अपने कोई कुछ हर बहुत न नहीं मत".split(" ")),
  ur: new Set("اور یا لیکن مگر بلکہ کہ جو جب اگر کیونکہ جیسے ایک یہ وہ اس ان میرا میری میرے تیرا تیری تیرے اپنا اپنی اپنے ہمارا ہماری ہمارے تمہارا تمہاری تمہارے کوئی کچھ ہر بہت نہ نہیں مت".split(" ")),
};
/* …and in Hindi and Urdu, words that lean on what came BEFORE them: the postpositions — "of", "to", "in",
 * "from" come AFTER their noun (का की के को में से ने तक) — "also" and "only", and the helping verbs that
 * follow a verb (था, गया, रहा). A card that STARTS with one reads as a stumble: "उस रात गाँव / की पुरानी
 * हवेली" for "उस रात / गाँव की पुरानी हवेली". (Urdu میں is "in" and also "I": "I" opens its sentence,
 * where no card is cut, so it costs nothing there.) */
const LEAN_BACK: Record<string, Set<string>> = {
  hi: new Set("का की के को में से ने तक भी ही वाला वाली वाले लिए है हैं था थी थे हूँ गया गई गए रहा रही रहे".split(" ")),
  ur: new Set("کا کی کے کو میں سے نے تک بھی ہی والا والی والے لیے لئے ہے ہیں تھا تھی تھے ہوں گیا گئی گئے رہا رہی رہے".split(" ")),
};
const NONE: ReadonlySet<string> = new Set();

/** One phrase in cards of up to three words on one line — the cut that reads best, not the first that
 *  fits: a card is not left ending on a word that leans on the next one (nor starting on one that leans
 *  on the last), a word is not left on a card by itself (unless it is a clause by itself), and where the
 *  sentence breathes — a comma — is where a card ends, not somewhere in the middle of one. */
function phraseCards(ph: WordT[], lean: ReadonlySet<string>, back: ReadonlySet<string> = NONE): WordT[][] {
  const n = ph.length;
  const fits = (i: number, j: number): boolean => j - i === 1 || textWidth(ph.slice(i, j).map((w) => w.word).join(" ")) <= BOLD_LINE;
  const best: number[] = new Array(n + 1).fill(Infinity);
  const from: number[] = new Array(n + 1).fill(-1);
  best[0] = 0;
  for (let j = 1; j <= n; j++) {
    for (let len = 1; len <= 3; len++) { // of two cuts as good as each other, the EARLIER card is the fuller one ("HIS NAME WAS" / "HOWL, ONCE")
      const i = j - len;
      if (i < 0 || best[i] === Infinity || !fits(i, j)) continue;
      const last = ph[j - 1].word;
      const breathes = /,$/.test(last);
      let cost = best[i] + 1; // a card
      if (j < n && lean.has(last.toLowerCase())) cost += 3; // it ends leaning on the next card
      if (i > 0 && back.has(ph[i].word.replace(/[.,!?…]+$/u, ""))) cost += 3; // …or starts leaning on the last one
      if (len === 1 && n > 1) cost += j === n ? 3 : 2; // a word by itself — worst of all as the phrase's last card
      if (j < n && breathes) cost -= 1.5; // it ends where the sentence breathes
      for (let k = i; k < j - 1; k++) if (/,$/.test(ph[k].word)) cost += 2; // …and does not breathe in the middle
      if (cost < best[j] - 1e-9) { best[j] = cost; from[j] = i; }
    }
  }
  const cuts: number[] = [];
  for (let j = n; j > 0; j = from[j]) cuts.unshift(j);
  let at = 0;
  return cuts.map((j) => ph.slice(at, (at = j)));
}

/** BOLD: the words, a few at a time (up to three words, one line), each card up exactly while it is
 *  being said. Give it scriptWordTimes() for the script's own spelling, and the language the words are
 *  in (en, es, fr, de, hi, ur — anything else is cut as English).
 *
 *  A card never holds the end of one sentence and the start of the next ("HOWL, ONCE. A" — seen in the
 *  first real render), never runs past the end of its scene, and does not draw the comma or full stop it
 *  ends on: big words carry their own weight. */
export function boldCards(words: WordT[], lang?: string | null): Card[] {
  // 1) phrases: a card never crosses the end of a sentence, the end of a scene, or a real pause
  const phrases: WordT[][] = [];
  let cur: WordT[] = [];
  for (const w of words) {
    if (cur.length && w.start - cur[cur.length - 1].end > 0.6) { phrases.push(cur); cur = []; }
    cur.push(w);
    // (in a script without spaces a comma ends the phrase too: there, a clause is what a card holds)
    if (w.last || /[.!?…]$/u.test(w.word) || (WIDE.test(w.word) && /,$/.test(w.word))) { phrases.push(cur); cur = []; }
  }
  if (cur.length) phrases.push(cur);
  const width = (ws: WordT[]) => textWidth(joinUnits(ws.map((x) => x.word)));
  const cards: Card[] = [];
  for (const ph of phrases) {
    let chunks: WordT[][] = [];
    if (ph.some((w) => WIDE.test(w.word))) {
      // 2) a script without spaces: the clause is the card when it fits the line; a longer one is cut
      //    into as few even parts as fit — between words, never inside one
      const units = ph.map((w) => w.word);
      const fits = (g: string[]) => textWidth(joinUnits(g)) <= BOLD_LINE;
      let parts = Math.max(1, Math.ceil(width(ph) / BOLD_LINE));
      let split = evenParts(units, parts);
      while (!split.every(fits) && parts < units.length) split = evenParts(units, ++parts);
      let from = 0;
      chunks = split.map((g) => ph.slice(from, (from += g.length)));
    } else {
      // 2) each phrase in cards of up to three words on one line, cut where it reads best (phraseCards)
      const code = (lang || "en").toLowerCase().slice(0, 2);
      chunks = phraseCards(ph, LEAN[code] || LEAN.en, LEAN_BACK[code]);
    }
    for (const ch of chunks) {
      const upTo = (k: number): string => drawableClock(joinUnits(ch.slice(0, k + 1).map((w) => w.word))).toUpperCase().replace(/[.,…]+$/u, "").trim();
      const text = upTo(ch.length - 1);
      if (!text) continue;
      // each word's own piece of the card (they join back into it), so one can be lit while it is said
      const pieces: Array<{ text: string; t0: number; t1: number }> = [];
      let before = "";
      let whole = true;
      ch.forEach((w, k) => {
        const now = upTo(k);
        if (!now.startsWith(before) || now.length === before.length) whole = false;
        pieces.push({ text: now.slice(before.length), t0: w.start, t1: w.end });
        before = now;
      });
      cards.push({ text, t0: ch[0].start, t1: ch[ch.length - 1].end, ...(whole ? { words: pieces } : {}) });
    }
  }
  // no gaps a word can fall into: a card holds until the next one starts (but not across a long pause)
  for (let i = 0; i + 1 < cards.length; i++) if (cards[i + 1].t0 - cards[i].t1 < 0.6) cards[i].t1 = cards[i + 1].t0;
  return cards;
}

/* A CAPTION NEVER SITS OVER THE CUT (2026-12-14). A card is up "while it is being said", in seconds; the picture changes on
 * a whole FRAME — the frame nearest the next scene's first word (assembleNarrated: Math.round(t0 × fps)). The last card
 * of a scene is held until the next card starts, which is that same first word: so when the cut's frame fell at or just
 * before it, the old scene's last words ("QUITE SAT RIGHT") were drawn on the first frame of the new picture. Each card
 * is kept inside its OWN scene's frames: it ends half a frame before the frame its scene is cut away on, and does not
 * start before the frame its scene is cut to. A card is its scene's by when it STARTS. Nothing else about it moves. */
export function cardsInsideCuts(cards: Card[], windows: Window[], fps = 30): Card[] {
  if (!cards.length || windows.length < 2 || !(fps > 0)) return cards;
  const cutAt = (k: number): number => Math.round(windows[k].t0 * fps) / fps; // the first frame of scene k
  return cards.map((c) => {
    let k = 0;
    for (let i = 1; i < windows.length; i++) if (c.t0 >= windows[i].t0 - 1e-6) k = i;
    const from = k > 0 ? Math.max(c.t0, cutAt(k)) : c.t0;
    const until = k + 1 < windows.length ? Math.min(c.t1, cutAt(k + 1) - 0.5 / fps) : c.t1;
    if (from === c.t0 && until === c.t1) return c;
    if (!(until > from)) return c; // (a card with no frame of its own scene left is not made worse)
    return { ...c, t0: from, t1: until, ...(c.words ? { words: c.words.map((w) => ({ ...w, t0: Math.min(Math.max(w.t0, from), until), t1: Math.min(Math.max(w.t1, from), until) })) } : {}) };
  });
}

/** Break a text into lines of at most `max` characters, at spaces (a single word longer than a line
 *  stands alone). */
export function wrapLines(text: string, max: number): string[] {
  return wrapUnits(text.split(" ").filter(Boolean), max);
}

/** wrapLines for a line already cut into its units (saidUnits): as wide as it is drawn, joined as it is drawn. */
export function wrapUnits(units: string[], max: number): string[] {
  const lines: string[] = [];
  let cur: string[] = [];
  for (const u of units) {
    if (cur.length && textWidth(joinUnits([...cur, u])) > max) { lines.push(joinUnits(cur)); cur = [u]; }
    else cur.push(u);
  }
  if (cur.length) lines.push(joinUnits(cur));
  return lines;
}

/** Like wrapLines, but a text that takes two lines is broken where the two come out most alike. */
export function wrapEven(text: string, max: number): string[] {
  return wrapEvenUnits(text.split(" ").filter(Boolean), max);
}

/** wrapEven for a line already cut into its units. */
export function wrapEvenUnits(units: string[], max: number): string[] {
  const greedy = wrapUnits(units, max);
  if (greedy.length !== 2) return greedy;
  let best = greedy;
  let gap = Math.abs(textWidth(greedy[0]) - textWidth(greedy[1]));
  // in a script without spaces the line turns at a pause when there is one to turn at ("…寒气袭来 / 可那里
  // …", not "…寒气袭 / 来 可那里…"): the evenest of those, and only otherwise the evenest of all — and
  // not where a word would be left leaning over the turn (cutCost)
  const wide = units.some((u) => WIDE.test(u));
  if (wide) {
    const k = units.findIndex((_, i) => i > 0 && joinUnits(units.slice(0, i)) === greedy[0]);
    if (k > 0) gap += cutCost(units[k - 1], units[k]);
  }
  let atPause = false;
  for (let i = 1; i < units.length; i++) {
    const a = joinUnits(units.slice(0, i)), b = joinUnits(units.slice(i));
    if (textWidth(a) > max || textWidth(b) > max) continue;
    const even = Math.abs(textWidth(a) - textWidth(b));
    const g = even + (wide ? cutCost(units[i - 1], units[i]) : 0);
    // a pause is always where a script without spaces turns; one with spaces turns there when the pause
    // is near the middle ("He never shared a single one, / terrified winter would…" — not "…a single
    // one, terrified / winter would…"), and evenly otherwise
    const pause = /[.,!?…]$/u.test(units[i - 1]) && (wide || even <= 2 * PAUSE_PULL);
    if (pause ? !atPause || g < gap - 1e-6 : !atPause && g < gap - 1e-6) { gap = g; best = [a, b]; atPause = atPause || pause; }
  }
  return best;
}

/** How far from the even point a pause may be and still be where the cut falls, in letters. */
export const PAUSE_PULL = 12;

/** Cut a run of words into `parts` runs of about the same length as drawn (each at least a word).
 *  With `atPauses`, a cut is drawn to a pause — a comma — that is near the even point: "…with barely a
 *  handful left himself, / offered Russo acorns…" rather than "…a handful left / himself, offered…"
 *  (the first real wide story, 2026-11-23). */
export function evenParts(words: string[], parts: number, atPauses = false): string[][] {
  const n = Math.max(1, Math.min(parts, words.length));
  const ends: number[] = [];
  let pos = 0;
  words.forEach((w, i) => { pos += textWidth(w) + (i && !(WIDE.test(words[i - 1].slice(-1)) && WIDE.test(w[0] || "")) ? 1 : 0); ends.push(pos); });
  const out: string[][] = [];
  let from = 0;
  for (let j = 1; j < n; j++) {
    const target = (j * pos) / n;
    // how far a cut after word i is from an even one — plus what it costs to cut there at all (cutCost:
    // nothing, in a script with spaces)
    const off = (i: number): number => Math.abs(ends[i] - target) + (i + 1 < words.length ? cutCost(words[i], words[i + 1]) : 0) - (atPauses && /[,…]$/u.test(words[i]) ? PAUSE_PULL : 0);
    let best = from;
    // (a later cut has to be really better, not better by the rounding of 1.7 + 1.7 + …: of two cuts
    //  as good as each other, the earlier one is taken — as it always was)
    for (let i = from; i < words.length - (n - j); i++) if (off(i) < off(best) - 1e-6) best = i;
    out.push(words.slice(from, best + 1));
    from = best + 1;
  }
  out.push(words.slice(from));
  return out.filter((g) => g.length);
}

/** SUBTITLES: each scene's words as written, at most two lines at a time. Reading them in order is
 *  reading the story. `maxChars` = the longest line that fits the frame. A scene with nothing to say
 *  shows nothing.
 *
 *  A card is whole sentences: as many as fit on two lines together, and a sentence too long for two
 *  lines is shown two lines at a time (the first real render broke "…and ran / away to the top…" across
 *  two cards because the first sentence had left room).
 *
 *  With `timed` (scriptWordTimes() of the same lines) every card comes up as its first word is spoken
 *  and stays until the next card's first word — or, at the end of a scene, a moment after its own last
 *  word. Without it, a scene's cards share its window by how much each says. */
export function subtitleCards(lines: string[], windows: Window[], maxChars: number, timed?: WordT[]): Card[] {
  const cards: Card[] = [];
  let at = 0; // where this scene's words start in `timed`
  const fits = (ws: string[]) => wrapUnits(ws, maxChars).length <= 2;
  lines.forEach((line, k) => {
    const win = windows[k];
    const toks = saidUnits(line);
    const n = toks.length;
    const mine = timed && timed.length >= at + n ? timed.slice(at, at + n) : null;
    at += n;
    if (!win || !n) return;
    const sentences: string[][] = [];
    let cur: string[] = [];
    for (const tk of toks) { cur.push(tk); if (/[.!?…]$/u.test(tk)) { sentences.push(cur); cur = []; } }
    if (cur.length) sentences.push(cur);
    const groups: string[][] = []; // the words of each card
    let acc: string[] = [];
    for (const sen of sentences) {
      if (acc.length && fits([...acc, ...sen])) { acc = [...acc, ...sen]; continue; }
      if (acc.length) { groups.push(acc); acc = []; }
      if (fits(sen)) { acc = sen; continue; }
      // too long for one card: as few cards as it needs, each with an even share of the sentence
      // (two full lines and then "in circles." on a card of its own reads like a mistake)
      let parts = Math.ceil(wrapUnits(sen, maxChars).length / 2);
      // (cut at a pause near the even point when that still fits; else evenly; else in more cards)
      let split = evenParts(sen, parts, true);
      if (!split.every(fits)) split = evenParts(sen, parts);
      while (!split.every(fits) && parts < sen.length) split = evenParts(sen, ++parts);
      groups.push(...split);
    }
    if (acc.length) groups.push(acc);
    const first = cards.length;
    let w0 = 0;
    groups.forEach((g, gi) => {
      const w1 = Math.min(n, w0 + g.length);
      const text = wrapEvenUnits(g, maxChars).join("\n");
      if (mine) cards.push({ text, t0: mine[w0].start, t1: Math.min(win.t1, mine[w1 - 1].end + 0.6) });
      else cards.push({ text, t0: win.t0 + ((win.t1 - win.t0) * w0) / n, t1: gi === groups.length - 1 ? win.t1 : win.t0 + ((win.t1 - win.t0) * w1) / n });
      w0 = w1;
    });
    if (mine) for (let i = first; i + 1 < cards.length; i++) cards[i].t1 = cards[i + 1].t0;
  });
  return cards;
}

/** The longest subtitle line a frame of this shape holds. */
export const subtitleChars = (W: number, H: number): number => (W > H ? 52 : W === H ? 36 : 30);

/** ffmpeg drawtext filters for a list of cards — one filter per LINE of each card, so nothing has to be
 *  escaped across a line break. `font` is a font file path; W×H the frame. Returns [] for "off". */
export function captionFilters(cards: Card[], style: CaptionStyle, font: string, W: number, H: number): string[] {
  if (style === "off" || !cards.length) return [];
  const f = font.replace(/\\/g, "/").replace(/:/g, "\\:");
  const u = Math.min(W, H) / 720; // one design unit: sizes were drawn on a 720-wide phone frame
  const out: string[] = [];
  for (const c of cards) {
    const lines = c.text.split("\n").map(drawableClock).filter(Boolean);
    const when = `enable='gte(t,${c.t0.toFixed(2)})*lt(t,${c.t1.toFixed(2)})'`;
    lines.forEach((ln, li) => {
      const fromBottom = lines.length - 1 - li;
      if (style === "bold" || style === "highlight") {
        // ONE size for every card (a card is at most BOLD_LINE characters); only a single giant word shrinks
        const size = Math.round(Math.max(30, Math.min(54, Math.floor((720 * 0.9) / (Math.max(BOLD_LINE, textWidth(ln)) * 0.62)))) * u);
        const y = W > H ? `h-${Math.round(150 * u)}-${fromBottom * Math.round(size * 1.25)}` : `h-${Math.round(H * 0.28)}-${fromBottom * Math.round(size * 1.25)}`;
        out.push(`drawtext=expansion=none:fontfile='${f}':text='${drawtextClock(ln)}':fontsize=${size}:fontcolor=white:borderw=${Math.max(4, Math.round(8 * u))}:bordercolor=black:x=(w-text_w)/2:y=${y}:${when}`);
      } else {
        const size = Math.round(34 * u);
        // a wide frame keeps them low, like a film; a tall or square one lifts them clear of the strip
        // where a phone feed draws its own caption and buttons (about the bottom fifth)
        const base = W > H ? Math.round(70 * u) : W === H ? Math.round(H * 0.12) : Math.round(H * 0.2);
        const y = `h-${base}-${fromBottom * Math.round(size * 1.42)}`;
        // a soft dark backing behind each line: readable over a bright cartoon and a dark cellar alike
        out.push(`drawtext=expansion=none:fontfile='${f}':text='${drawtextClock(ln)}':fontsize=${size}:fontcolor=white:borderw=${Math.max(1, Math.round(1.5 * u))}:bordercolor=black@0.85:box=1:boxcolor=black@0.45:boxborderw=${Math.max(6, Math.round(9 * u))}:x=(w-text_w)/2:y=${y}:${when}`);
      }
    });
  }
  return out;
}

/* ---- the HIGHLIGHT style: the Bold cards, with the word being said lit ----
 * drawtext draws a whole string in one colour, so this one is handed to the subtitle renderer (libass)
 * as an .ass file: for every word of a card, one line that is on screen while that word is said — the
 * card's text with that word in the highlight colour. Sized and placed to sit exactly where the Bold
 * card sits (measured side by side, 2026-11-23: with Poppins, the renderer's font size is the letter
 * height × 1.74, and the line's foot is 1.31 letter heights under where drawtext puts its top).
 * A card with no word times (or a script without spaces, not yet measured) is shown unlit. */
export const HIGHLIGHT_RGB = "FFD84A";
export const ASS_EM = 1.74;
export const ASS_FOOT = 1.31;
const assTime = (t: number): string => {
  const cs = Math.max(0, Math.round(t * 100));
  return `${Math.floor(cs / 360000)}:${String(Math.floor((cs % 360000) / 6000)).padStart(2, "0")}:${String(Math.floor((cs % 6000) / 100)).padStart(2, "0")}.${String(cs % 100).padStart(2, "0")}`;
};
/** RRGGBB → the renderer's &H00BBGGRR& */
const assColour = (rgb: string): string => `&H00${rgb.slice(4, 6)}${rgb.slice(2, 4)}${rgb.slice(0, 2)}&`;
/** what may stand in a line of the file: drawable() text has no braces or backslashes, but nothing is taken on trust */
const assText = (t: string): string => t.replace(/[{}\\\r\n]/g, " ");

/** The .ass file for the highlight style — "" when there is nothing to draw. `fontFamily` is the family
 *  name of the font the cards are drawn in (the renderer finds it in the fonts folder it is given). */
export function highlightAss(cards: Card[], fontFamily: string, W: number, H: number): string {
  const shown = cards.filter((c) => c.text && c.t1 > c.t0);
  if (!shown.length) return "";
  const u = Math.min(W, H) / 720;
  const outline = Math.max(4, Math.round(8 * u));
  const white = assColour("FFFFFF"), lit = assColour(HIGHLIGHT_RGB);
  const head = [
    "[Script Info]", "ScriptType: v4.00+", `PlayResX: ${W}`, `PlayResY: ${H}`, "WrapStyle: 2", "ScaledBorderAndShadow: yes", "",
    "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
    `Style: Cap,${fontFamily.replace(/[,\r\n]/g, " ")},54,${white},${white},&H00000000&,&H00000000&,-1,0,0,0,100,100,0,0,1,${outline},0,2,20,20,0,1`, "",
    "[Events]", "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
  ];
  const lines: string[] = [];
  for (const c of shown) {
    // the same size and the same place as the Bold card (captionFilters)
    const em = Math.round(Math.max(30, Math.min(54, Math.floor((720 * 0.9) / (Math.max(BOLD_LINE, textWidth(c.text)) * 0.62)))) * u);
    const top = W > H ? H - Math.round(150 * u) : H - Math.round(H * 0.28);
    const marginV = Math.max(0, H - top - Math.round(em * ASS_FOOT));
    const open = `{\\fs${Math.round(em * ASS_EM)}}`;
    const say = (a: number, b: number, text: string) => { if (b - a > 0.005) lines.push(`Dialogue: 0,${assTime(a)},${assTime(b)},Cap,,0,0,${marginV},,${open}${text}`); };
    const ws = c.words && c.words.length && !hasWide(c.text) ? c.words : null;
    if (!ws) { say(c.t0, c.t1, assText(c.text)); continue; }
    ws.forEach((w, k) => {
      const a = k === 0 ? c.t0 : Math.max(c.t0, Math.min(w.t0, c.t1));
      const b = k + 1 < ws.length ? Math.max(a, Math.min(ws[k + 1].t0, c.t1)) : c.t1;
      // (the word's own letters are lit — not the space or comma that joins it to the one before)
      const lead = /^[\s,]*/.exec(w.text)![0];
      const before = ws.slice(0, k).map((x) => x.text).join("") + lead;
      const after = ws.slice(k + 1).map((x) => x.text).join("");
      say(a, b, `${assText(before)}{\\c${lit}}${assText(w.text.slice(lead.length))}{\\c${white}}${assText(after)}`);
    });
  }
  return lines.length ? [...head, ...lines, ""].join("\n") : "";
}

/* ---- captions in a script that is SHAPED: Hindi, Urdu ----
 * drawtext cannot draw them (content-lang.ts → needsShaping), so EVERY look — Bold, Highlight, Subtitles —
 * is an .ass file for the subtitle renderer, which shapes them: the same cards, in the same place on the
 * frame and at the same size as the Latin look, in the face that has the script (caption-font.ts).
 *   · Urdu runs right to left. The renderer lays every line out left to right unless the file asks it to
 *     find each line's own direction (Encoding -1), and an Urdu line that opens on a brand name would then
 *     start at the wrong end — so the file asks, and every Urdu line opens with a right-to-left mark.
 *   · every line stands on its own baseline (\pos), not on the renderer's own spacing: Nastaliq's box is
 *     three and a third ems tall, and the renderer would push two subtitle lines apart by all of it.
 *   · the full stops and commas drawable() read as ours are drawn as the script's own (nativeMarks).
 *   · Bold and Highlight sit where the Latin card sits: its baseline is 0.683 of its letter height under
 *     the top drawtext gives it (ASS_FOOT less Poppins' foot); a shaped card stands on that same line. */
export function shapedAss(cards: Card[], look: "bold" | "highlight" | "subtitles", face: ShapedFace, W: number, H: number): string {
  const shown = cards.filter((c) => c.text && c.t1 > c.t0);
  if (!shown.length) return "";
  const u = Math.min(W, H) / 720;
  const white = assColour("FFFFFF"), lit = assColour(HIGHLIGHT_RGB);
  const fam = face.family.replace(/[,\r\n]/g, " ");
  const boxed = face.boxed;
  const head = [
    "[Script Info]", "ScriptType: v4.00+", `PlayResX: ${W}`, `PlayResY: ${H}`, "WrapStyle: 2", "ScaledBorderAndShadow: yes", "",
    "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
    // Bold and Highlight: white, a heavy black outline — the Latin card's look
    `Style: Cap,${fam},${Math.round(54 * u * face.box)},${white},${white},&H00000000&,&H00000000&,-1,0,0,0,100,100,0,0,1,${Math.max(4, Math.round(8 * u))},0,2,0,0,0,-1`,
    // Subtitles: on a soft dark box (black at 45%, the Latin line's) — or outlined, with a soft shadow
    `Style: Sub,${fam},${Math.round(34 * u * face.box)},${white},${white},${boxed ? "&H8C000000&" : "&H26000000&"},${boxed ? "&H8C000000&" : "&H80000000&"},-1,0,0,0,100,100,0,0,${boxed ? 3 : 1},${boxed ? Math.max(4, Math.round(6 * u)) : Math.max(2, Math.round(2.5 * u))},${boxed ? 0 : Math.max(1, Math.round(2 * u))},2,0,0,0,-1`, "",
    "[Events]", "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
  ];
  const rtl = (t: string) => (hasRtl(t) ? "‏" : "");
  const show = (t: string) => assText(nativeMarks(t));
  const lines: string[] = [];
  // a line standing on `baseline`: the renderer's \an2 point is the foot of the font's box under it
  const at = (baseline: number, em: number) => {
    const foot = Math.min(Math.round(baseline + face.bottom * em), H - Math.round(4 * u));
    return `{\\an2\\pos(${Math.round(W / 2)},${foot})\\fs${Math.round(em * face.box)}}`;
  };
  const say = (style: "Cap" | "Sub", a: number, b: number, place: string, text: string) => {
    if (b - a > 0.005) lines.push(`Dialogue: 0,${assTime(a)},${assTime(b)},${style},,0,0,0,,${place}${text}`);
  };
  for (const c of shown) {
    const rows = c.text.split("\n").map((r) => r.trim()).filter(Boolean);
    if (!rows.length) continue;
    if (look === "subtitles") {
      const emLat = Math.round(34 * u);
      const base = W > H ? Math.round(70 * u) : W === H ? Math.round(H * 0.12) : Math.round(H * 0.2);
      // as big as the look asks — smaller only when a line would not fit the frame
      const widest = Math.max(1, ...rows.map((r) => textWidth(r)));
      const em = Math.max(Math.round(18 * u), Math.min(emLat * face.scale, (W * 0.92) / (widest * face.glyph)));
      const bottom = H - base + Math.round(0.72 * emLat);
      rows.forEach((r, li) => say("Sub", c.t0, c.t1, at(bottom - (rows.length - 1 - li) * face.lineGap * em, em), rtl(r) + show(r)));
      continue;
    }
    // BOLD / HIGHLIGHT: the Latin card's size for this many letters — and no wider than the frame holds
    const w = textWidth(rows.join(" "));
    const emLat = Math.round(Math.max(30, Math.min(54, Math.floor((720 * 0.9) / (Math.max(BOLD_LINE, w) * 0.62)))) * u);
    const em = Math.max(Math.round(24 * u), Math.min(emLat * face.scale, (720 * 0.9 * u) / (Math.max(1, w) * face.glyph)));
    const top = W > H ? H - Math.round(150 * u) : H - Math.round(H * 0.28);
    const base = top + Math.round(0.683 * emLat);
    if (rows.length > 1 || look === "bold" || !c.words || !c.words.length) {
      rows.forEach((r, li) => say("Cap", c.t0, c.t1, at(base - (rows.length - 1 - li) * face.lineGap * em, em), rtl(r) + show(r)));
      continue;
    }
    // HIGHLIGHT: one line for every word, while it is said — the card, with that word lit
    const ws = c.words;
    const place = at(base, em);
    ws.forEach((wd, k) => {
      const a = k === 0 ? c.t0 : Math.max(c.t0, Math.min(wd.t0, c.t1));
      const b = k + 1 < ws.length ? Math.max(a, Math.min(ws[k + 1].t0, c.t1)) : c.t1;
      const lead = /^[\s,]*/.exec(wd.text)![0];
      const before = ws.slice(0, k).map((x) => x.text).join("") + lead;
      const after = ws.slice(k + 1).map((x) => x.text).join("");
      say("Cap", a, b, place, `${rtl(c.text)}${show(before)}{\\c${lit}}${show(wd.text.slice(lead.length))}{\\c${white}}${show(after)}`);
    });
  }
  return lines.length ? [...head, ...lines, ""].join("\n") : "";
}

/* ---- who is IN a scene's picture ----
 * The first real render drew the werewolf into every scene — including "the empty counter at dawn" —
 * because every picture was told about the whole cast. A character is in a picture when the scene's
 * VISUAL names them (the writer is told to name everyone who is in it, and nobody who is not). */

const NAME_SKIP = /^(the|a|an|mr|mrs|ms|miss|dr|sir|lady|lord|old|little|big|young|captain|king|queen|uncle|aunt|grandma|grandpa)$/i;
/* A NAME THAT ONLY DESCRIBES IS CALLED BY ITS HEAD WORD (2026-11-26, live): a horror story's creature was named "the
 * claw machine ghost", and every scene that showed "the claw machine" — the machine, its glass still empty — counted
 * the ghost as in it. The picture checks said "cast not in it", and the redraws drew the ghost's hands into a scene
 * whose words had none and a pale figure into the last one: five redraws in a four-scene story, its reveal given away
 * two scenes early. A proper name is called by any of its own words ("Mourning Mary" → Mary). A name that only
 * describes — more than one word, none of them written with a capital: "the claw machine ghost", "the woman in grey",
 * "the keeper's daughter" — is called by its HEAD word only: the ghost, the woman, the daughter. (A script with no
 * capitals at all — Urdu, Chinese — keeps every word, as before.) */
const ABOUT_HEAD = /\s+(?:in|with|of|from|who|that|on|at|under|behind|beside|by|near|wearing|holding|inside)\s+/i;
/* …AND THE SMALL WORDS OF A NAME ARE NEVER A NAME ON THEIR OWN (2026-11-26, read off a day of live told stories): "The
 * woman in the lake" was called by "in", so EVERY scene with an "in" in it — "eyes wide open in the dark tent" — put her
 * in its picture, and "the figure in Room 14" was "in a dim corridor" with the nurse: three redraws in a row, each told
 * to draw the figure EXACTLY as in its portrait, beside the woman in the hallway. And "Room" — the place it is IN — made
 * that name look like a proper one, so the head word did not hold: the capital is read in the name's HEAD phrase only,
 * the words before "in / with / of / who…". */
const NAME_GLUE = /^(?:in|on|at|of|by|to|and|or|with|from|for|into|onto|over|under|near|behind|beside|inside|outside|who|that|de|del|della|di|da|du|des|la|le|les|van|von|der|den|el|al)$/i;
const nameSplit = (s: string): string[] => (s || "").split(/[^\p{L}\p{N}'’-]+/u).filter((w) => w.length >= 2 && !NAME_SKIP.test(w) && !NAME_GLUE.test(w));
/** The words of a name a scene might call the character by: "Mourning Mary" → Mourning, Mary; "The Ganve" → Ganve;
 *  "the claw machine ghost" → ghost; "the figure in Room 14" → figure. */
export function nameWords(name: string): string[] {
  const words = nameSplit(name);
  const head = nameSplit((name || "").split(ABOUT_HEAD)[0]);
  const describing = head.length > 0 && !head.some((w) => /^\p{Lu}/u.test(w)) && head.some((w) => /\p{Ll}/u.test(w)) && (head.length > 1 || head.length < words.length);
  const out = describing ? [head[head.length - 1]] : words;
  // (A STOCK ACTOR'S NAME IS SHOUTED — "COLE", "JAMAL" — and the writer writes "Cole": the same name in ordinary case is
  //  the same person. 2026-12-16, live: neither man was found in "Cole freezes… held by Jamal", so neither portrait was
  //  sent and the picture invented two strangers. An all-capitals word is also matched as Cole/cole.)
  const more = out.filter((w) => w.length > 1 && w === w.toUpperCase() && w !== w.toLowerCase()).map((w) => w[0] + w.slice(1).toLowerCase());
  return [...out, ...more.filter((w) => !out.includes(w))];
}
/** Is this character named in the text? The whole name in any case, or one of its own words exactly as
 *  written — as a word of its own, so "Dot" is not in "dotted", and "Howl" is not "a distant howl". */
export function namedIn(name: string, text: string): boolean {
  const t = text || "";
  const full = (name || "").trim();
  if (!full) return false;
  // a name of several words is unmistakable in any case; a single word must be written as the name is
  if (/\s/.test(full) && t.toLowerCase().includes(full.toLowerCase())) return true;
  return nameWords(full).some((w) => new RegExp(`(^|[^\\p{L}\\p{N}])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`, "u").test(t));
}
/** The name a cast-list entry starts with: "Marla, a tired night clerk…" → "Marla". */
export const entryName = (entry: string): string => ((entry || "").split(/[,:—–(]/)[0] || "").trim();

/* NAMED AS THE OWNER OF SOMETHING IS NOT BEING THERE. The second episode of a story (live, 2026-11-24) is about
 * a woman who has NOT come: three of its pictures are at "Edda's cottage" — "the wooden bench beside Edda's
 * round green door". Each of them named Edda, so each was drawn from her portrait: she stood in her own
 * doorway in two of them, and the one picture that rightly left her out was flagged "Edda is missing".
 * A character is IN a picture when its words name them as somebody — not only as whose a place or a thing
 * is. "Edda's hand on the rail" is Edda; "Edda's cottage" is a cottage. */
/* (…and a VOICE is heard, never drawn — 2026-11-26, live: "CLOSE: Teodor's face … as Philomena's voice drifts over him"
 *  put the grandmother in her grandson's close-up; the look said "not in it" three times, two redraws paid to push her
 *  face into a shot planned to show only his. The acted films' rule already: "A woman's voice calls…" is never drawn.) */
// (…and a GLARE, a stare, a frown is their FACE — 2026-11-26, live: "OVER THE SHOULDER: behind Dragan's dark shoulder, Signe's
//  glare fixed on him" left Signe out of her own scene: no portrait was sent, a dark-haired stranger was drawn glaring, and
//  the look never asked about her. A fist, a wrist, a leg is them too, by a part that shows no face — NO_FACE_PART.)
const OF_THEIR_OWN = /^(?:hands?|face|eyes?|arms?|shoulders?|hair|back|fingers?|feet|foot|head|coat|cloak|dress|gown|scarf|hat|cap|side|lap|knees?|cheeks?|mouth|lips|chest|neck|sleeves?|apron|jacket|boots|shoes|grip|grasp|gaze|smile|expression|shell|tail|paws?|fur|wings?|beak|ears?|nose|whiskers|claws|breath|shadow|body|figure|silhouette|reflection|glare|stares?|glances?|look|frown|scowl|grin|tears|brow|jaw|chin|profile|posture|stance|fists?|wrists?|elbows?|legs?|toes|knuckles|palms?)$/i;
const GONE_AFTER = /^\s*(?:is|was|has|had)?\s*(?:no longer\b|not (?:there|here)\b|nowhere\b|gone\b(?!\s+(?:still|quiet|silent|pale|white|cold|rigid|grey|gray|slack))|vanished\b|disappeared\b|missing\b)/i;
/* ONLY SPOKEN OF, NOT THERE (live 2026-12-14, the Romance: "CLOSE: MEI, behind the tiled counter, holds up the red umbrella…" —
 * MEI alone — named Daniel by his umbrella, and his portrait was asked for three goes and a likeness go). A thing of theirs
 * that is not a part of them ("the umbrella Daniel keeps leaving", "left by Daniel") puts nobody in the picture. */
const MENTION_BEFORE = /\b(?:belonging to|left (?:behind )?by|forgotten by|brought by|lent by|given by|a gift from)\s+$/i;
const THING_BEFORE = /\b(?:the|a|an|that|this)\s+(?:[\p{L}-]+\s+){0,2}[\p{L}-]+\s+$/iu;
const DEED_AFTER = /^\s+(?:left|forgot|had (?:left|forgotten)|has (?:left|forgotten)|keeps (?:leaving|forgetting)|always (?:leaves|forgets))\b/i;
const GONE_BEFORE = /\b(?:no sign of|no trace of|without|instead of|(?:search(?:es|ing|ed)?|look(?:s|ing|ed)?|call(?:s|ing|ed)?|wait(?:s|ing|ed)?) for)\s+$/i;
/** Is this character IN the picture these words describe? Named, and at least once as somebody: not as the
 *  owner of something ("Edda's cottage"), unless what is theirs is part of them ("Edda's hand", "her" coat
 *  is not asked — only what follows the name, four words on). */
export function presentIn(name: string, text: string): boolean {
  return presence(name, text) !== null;
}
/* SEEN ONLY BY A PART THAT SHOWS NO FACE (2026-11-26): "her eyes locked on something just past the camera's edge — the
 * skater's bare feet, not skates, skimming silent above the floor" puts the skater in the picture by her FEET. Asked "is
 * the skater in it?" against her portrait, the look could not tell — a hard fault, and a redraw told to draw her EXACTLY
 * as in her portrait. A hand, fingers, feet, a lap, a grip, claws, paws, a shadow, a silhouette or a breath shows no face
 * to compare: the character is drawn from their portrait as ever, and not asked about. A face named after them in the
 * same sentence ("…her face lit by phone light") makes them whole again. */
const NO_FACE_PART = /^(?:hands?|fingers?|feet|foot|knees?|lap|grip|grasp|claws|paws?|shadow|silhouette|breath|fists?|wrists?|elbows?|legs?|toes|knuckles|palms?)$/i;
const FACE_AFTER = /^[^.!?;]*\b(?:her|his|their|its)\s+(?:own\s+)?(?:face|eyes|gaze|expression|smile|mouth|lips|head)\b/i;
/** Is this character in these words only by a part that shows no face — "the skater's bare feet", "Edda's hand on the
 *  rail"? (Then the look does not ask whether they are in the picture.) */
export function partOnlyIn(name: string, text: string): boolean {
  return presence(name, text) === "part";
}
/** How a character is in these words: as somebody ("whole"), only by a part that shows no face ("part"), or not (null). */
function presence(name: string, text: string): "whole" | "part" | null {
  const t = text || "";
  const full = (name || "").trim();
  if (!full || !namedIn(full, t)) return null;
  let part = false;
  const asWritten = nameWords(full).map((w) => new RegExp(`(^|[^\\p{L}\\p{N}])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`, "gu"));
  // (a name of several words is unmistakable in any case — as in namedIn)
  const whole = /\s/.test(full) ? [new RegExp(full.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "giu")] : [];
  for (const re of [...whole, ...asWritten]) {
    for (const m of t.matchAll(re)) {
      const after = t.slice((m.index || 0) + m[0].length);
      const owns = /^['’]s?(?![\p{L}\p{N}])/u.exec(after);
      // NAMED AS SOMEBODY WHO IS NOT THERE ("…and Marla is no longer standing there", "no sign of Edda",
      // "where Finn had stood"): the last picture of a story said exactly that, so the woman's portrait went
      // to the picture model, she was asked for, and the right picture — without her — was the one refused.
      const lead = t.slice(Math.max(0, (m.index || 0) - 30), (m.index || 0) + (m[1] ? m[1].length : 0));
      // (…unless the words go straight on to what they are doing: "waits for Finn, who walks toward her")
      const goesOn = /^\s*,?\s*(?:who|as (?:he|she|they|it))\b/i.test(after);
      if (!owns && (GONE_AFTER.test(after) || (GONE_BEFORE.test(lead) && !goesOn) || (/\bwhere\s+$/i.test(lead) && /^\s*(?:was|stood|sat|lay|had been|had stood|used to)\b/i.test(after)))) continue;
      if (!owns && (MENTION_BEFORE.test(lead) || (THING_BEFORE.test(lead) && DEED_AFTER.test(after)))) continue; // only spoken of
      if (!owns) return "whole"; // named as somebody
      const next = after.slice(owns[0].length).split(/[^\p{L}\p{N}'’-]+/u).filter(Boolean).slice(0, 4);
      const theirs = next.filter((w) => OF_THEIR_OWN.test(w));
      if (!theirs.length) continue;
      // their hand, their coat: they are there — whole, unless all of them that is named shows no face
      if (theirs.some((w) => !NO_FACE_PART.test(w)) || FACE_AFTER.test(after.slice(owns[0].length))) return "whole";
      part = true;
    }
  }
  return part ? "part" : null;
}
/** Who is in this scene's picture: which of the PICKED cast (by index) and which of the story's other
 *  cast-list entries. */
/** THE CREATURE A SCENE CALLS "A HOODED SHAPE" (2026-12-14, live 784e8199: scene 2 said "a hooded shape" far down the corridor,
 *  never "The Keeper" — so sceneCast found nobody, no portrait was passed and no signature said, and it drew as a plain dark
 *  silhouette). With ONE creature in the picked cast and none named in the scene, words that can only be a creature — a shape,
 *  a silhouette, a creature, a presence, a hooded / cloaked / robed figure — are it. Returns those words, or "". */
const STAND_IN = /\b(?:a|an|the|that|this)\s+(?:[a-z-]+,?\s+){0,3}?(?:shape|silhouette|creature|presence)\b(?!\s+of\b)|\b(?:a|an|the|that|this)\s+(?:[a-z-]+,?\s+){0,3}?(?:hooded|cloaked|robed)\s+(?:figure|form|thing)\b/i;
export function creatureStandIn(visual: string, creatures: string[], named: string[]): string {
  if (creatures.length !== 1 || named.some((n) => creatures.includes(n))) return "";
  return STAND_IN.exec(String(visual || ""))?.[0] || "";
}

export function sceneCast(visual: string, pickedNames: string[], others: string[]): { picked: number[]; others: string[] } {
  return {
    picked: pickedNames.map((n, i) => (presentIn(n, visual) ? i : -1)).filter((i) => i >= 0),
    others: others.filter((e) => presentIn(entryName(e), visual)),
  };
}

/** Does a picture have black bars baked into it — a wide composition letterboxed inside a tall frame
 *  (or a tall one pillarboxed inside a wide frame)? Read from ffmpeg's own report of the picture's size
 *  and of the box its non-black content sits in (`cropdetect`). Only a matching PAIR of bars counts:
 *  a night sky is dark at the top of a picture, not at the top and the bottom alike. */
export function barsIn(ffmpegReport: string): boolean { return !!barBox(ffmpegReport); }
/** The box the picture's real content sits in when it has such bars (else null) — for cropping them off. */
export function barBox(ffmpegReport: string): { w: number; h: number; x: number; y: number } | null {
  const size = /Video:[^\n]*?\b(\d{3,5})x(\d{3,5})\b/.exec(ffmpegReport || "");
  const crops = [...(ffmpegReport || "").matchAll(/crop=(\d+):(\d+):(\d+):(\d+)/g)];
  if (!size || !crops.length) return null;
  const W = Number(size[1]), H = Number(size[2]);
  const [w, h, x, y] = crops[crops.length - 1].slice(1).map(Number);
  // a live still had bars of 3.7% — thin, but a black band top and bottom all the same
  const pair = (a: number, b: number, full: number) => a > full * 0.025 && b > full * 0.025 && Math.abs(a - b) < full * 0.025;
  if (pair(y, H - h - y, H)) return { w: W, h, x: 0, y };
  if (pair(x, W - w - x, W)) return { w, h: H, x, y: 0 };
  return null;
}
/** …AND A WHITE FRAME ("Six Hours in Rome", 2026-12-22: a picture drawn inside a thin white border left a bright sliver at the
 *  film's edge). Read off cropdetect run on the picture's NEGATIVE, so white is what it finds. A frame is on facing sides — both
 *  sides, or top and bottom — thin (a tenth at most: a wider one is a picture on a page, and is drawn again), and is cut off with a
 *  hair more, so nothing of its soft edge is left. A bright sky or a white wall touches one side of a pair, and is left alone. */
export function whiteFrame(ffmpegReport: string): { w: number; h: number; x: number; y: number } | null {
  const size = /Video:[^\n]*?\b(\d{3,5})x(\d{3,5})\b/.exec(ffmpegReport || "");
  const crops = [...(ffmpegReport || "").matchAll(/crop=(\d+):(\d+):(\d+):(\d+)/g)];
  if (!size || !crops.length) return null;
  const W = Number(size[1]), H = Number(size[2]);
  const [w, h, x, y] = crops[crops.length - 1].slice(1).map(Number);
  const side = (a: number, full: number): boolean => a >= 4 && a <= full * 0.1;
  const l = x, r = W - w - x, t = y, b = H - h - y;
  const wide = side(l, W) && side(r, W), tall = side(t, H) && side(b, H);
  if (!wide && !tall) return null;
  const more = Math.ceil(Math.min(W, H) * 0.004);
  const cut = (a: number): number => (a > 0 ? a + more : 0);
  const X = wide ? cut(l) : 0, Y = tall ? cut(t) : 0;
  const w2 = W - X - (wide ? cut(r) : 0), h2 = H - Y - (tall ? cut(b) : 0);
  return { w: w2 - (w2 % 2), h: h2 - (h2 % 2), x: X, y: Y };
}
/** HOW MUCH FASTER A READING IS PLAYED to run what was asked (2026-12-22: asked for 30 s, a slow storyteller over eight quick pictures
 *  ran 38 — and every second over is a second of video we pay for and nobody bought). 1: as it was read. Within a twentieth it is
 *  left alone; never past 1.16, where a voice starts to sound hurried. */
export const readingTempo = (voice: number, asked: number, tail: number): number => {
  const want = Number(asked) - tail;
  if (!(voice > 0) || !(want > 3)) return 1;
  const f = voice / want;
  return f <= 1.05 ? 1 : Math.round(Math.min(1.16, f) * 1000) / 1000;
};
/** What a picture model is told about the frame it is filling. */
export const frameWords = (aspect: string): string =>
  `${aspect === "16:9" ? "A wide landscape" : aspect === "1:1" ? "A square" : "A tall vertical"} picture that fills the whole frame from edge to edge — no borders, no black bars, no letterboxing.`;

/* A STILL PICTURE'S SLOW MOVE (2026-11-25).
 * A told story over its STILL pictures is the Movie Maker's cheapest rung (film-length.ts: 1 token a second) — the
 * owner: "we also need the timeless pictures with narration as an extremely cheap base tier" — and the base tier must
 * still look MADE, not broken (the tester of 2026-11-23, of stories over stills: "they only stop screen on one image
 * and play voice"). Until that day every still did one of two things — a push in on one picture, a pull back on the
 * next — by zoompan over the picture scaled to twice the frame, and measured on a TEST picture (one soft dot, its
 * centre found to a hundredth of a pixel in every frame) that move STAIR-STEPPED: zoompan puts its window on WHOLE
 * pixels of its source, so in a slow drift 124 of 284 frames did not move at all and the next one jumped half a pixel,
 * and in a push-in the picture shivered 0.3 px a frame where it should have crept 0.03. So now:
 *  · FOUR MOVES, in turn — a slow push in, a slow drift right, a slow pull back, a slow drift left — so no two scenes
 *    side by side move alike, and a story opens pushing in, as it always did;
 *  · drawn by `perspective`, which sets the picture's window to a fraction of a pixel (bicubic) in every frame: the
 *    same TEST dot moves 0.304 px a frame ± 0.011 in the drift and 0.034 ± 0.006 in the push-in — never a frame that
 *    stands still, never a shiver;
 *  · ONCE for the whole cut, over the joined picture: each scene's picture is held for its frames (stillHeld) and the
 *    one `perspective` after the join moves each scene by its own move over its own frames (stillMoves). A
 *    `perspective` per scene was measured first: every one keeps a table the size of the frame, and six of them took
 *    the six-scene cut from 590 MB (the zoompan move) to 735 — over the 572 of the same story cut from moving clips.
 *    One for the cut is one table. MEASURED (peak private memory of the ffmpeg, Windows' own counter, -cpucount 16,
 *    2K TEST pictures, ffmpeg 8.1): six scenes in one cut 590 MB → 509 (moving clips: 572); twelve in parts of six
 *    525 → 454 a part (moving: 532); every part exactly its frames. Time: 63 → 75 s for the six;
 *  · a scene's move is its place in the story, nothing else: told again (another language, an edit) it moves the same;
 *  · on the picture at the frame's own size (a pass at 1.1× and then down was measured just as sharp: 23.4 against
 *    23.4, mean |Laplacian| over small print at the push's closest frame — the zoompan over twice the frame kept a
 *    little more, 28.1, and shivered);
 *  · the window always inside the picture: no black edge, ever.
 * NO DISSOLVE between two stills (considered the same day, and left): a dissolve needs both scenes' MOVED pictures at
 * once — a move a scene again, which is the 735 MB above — and a long story's parts are put together by stream copy
 * (story-join.ts), so the scene that opens a part could never dissolve from the one before it: every sixth cut would
 * be hard, and a story would change its look mid-way. The moving rung cuts straight too.
 * Free — our own ffmpeg, nothing drawn.
 *
 * THE CAMERA OF A STILL STORY (2026-11-26). The owner, of this tier: "Image still story line needs optional selects
 * for the image similar to other providers (shake, slight motion, etch etch)". So its maker may say how the pictures
 * move (story-motion.ts → StillCamera: the whole story in the Length step, and one picture at a time on the
 * storyboard), and every choice is a move of the SAME one `perspective` pass (stillMoves) — never a second filter,
 * never one that holds frames (the 735 MB above):
 *  · Gentle — the four moves in turn, above: what a still story does when its maker says nothing;
 *  · Zoom in / Zoom out — every picture pushes in / pulls back (the push above); Pan — every picture drifts across,
 *    right then left in turn (the drift above);
 *  · Handheld — a camera in a hand: the window sways a little and slowly, and tilts a fraction of a degree — each a
 *    sum of slow sines at unrelated frequencies, so it never settles into a loop the eye can learn (STILL_HANDS);
 *  · Shake — a nervous hand, for scares and action: a slow sway under a quicker jitter that swells and settles. Small
 *    enough that a face stays a face: at its very worst a frame moves a few pixels of a Full-HD frame;
 *  · No move — the picture held, no pass over it at all.
 * A HAND KEEPS THE STORY'S CLOCK: its sway is a function of the frame number counted from the story's first frame
 * (a long story's part says where it starts — story-join.ts → partGraph), so it carries on across a cut as a hand
 * would, across a part's edge too, and a story cut in parts is frame for frame the story cut once.
 * THE WINDOW NEVER LEAVES THE PICTURE (`perspective` does not draw black past it: it smears the picture's last row
 * across the gap — worse). A hand needs room to move in, so its window is cropped in: 1/1.07 of the picture each way
 * (3.3% off every side) — and with every wave at its peak and the tilt at its most AT ONCE (which never quite
 * happens), each corner still stays inside the picture: by 11 px of a 1080 × 1920 frame for Handheld, 15 for Shake
 * (stillHandMargin, said for every frame shape; tests/story-still-camera.test.ts evaluates the very expressions ffmpeg
 * is given at every frame of five minutes, and has ffmpeg cut the frames where each comes closest to an edge).
 * MEASURED over five minutes at 1080 × 1920: a handheld window wanders ±18 px and moves at most 1.3 px a frame; a
 * shaking one ±13 px, at most 7 px a frame and 2 on average — a jitter, never a lurch. */
export type StillMove = "in" | "right" | "out" | "left" | "sway" | "shake";
/** The four slow moves, in the turn Gentle takes them. */
export const STILL_MOVES: ReadonlyArray<StillMove> = ["in", "right", "out", "left"];
/** Scene `i`'s move (`i` counted through the whole story): the four in turn, from a push in. */
export const stillMove = (i: number): StillMove => STILL_MOVES[(((Math.round(Number(i)) || 0) % 4) + 4) % 4];
/** Scene `i`'s move under a story's CAMERA (story-motion.ts → StillCamera; none = Gentle, as it always was), or null
 *  for a picture that does not move at all. Pan crosses right on the story's first scene, then left, in turn. */
export function cameraMove(camera: StillCamera | null | undefined, i: number): StillMove | null {
  const k = Math.round(Number(i)) || 0;
  switch (camera) {
    case "zoomin": return "in";
    case "zoomout": return "out";
    case "pan": return ((k % 2) + 2) % 2 === 0 ? "right" : "left";
    case "handheld": return "sway";
    case "shake": return "shake";
    case "still": return null;
    default: return stillMove(k);
  }
}

/* THE HAND (Handheld and Shake). Each axis is a sum of sines, [hertz, weight, phase]: the weights of an axis add up to
 * 1, so it never goes past ±1 — times `reach` (a share of the frame's SHORT side, so a hand moves as far on a tall
 * frame as on a wide one) for the sway, times `tilt` (radians) for the turn. A shaking hand's quick waves (`nerves`)
 * are scaled by a slow `swell` that runs between a quarter and all of them: bursts, then a breath. */
type Wave = readonly [hz: number, weight: number, phase: number];
type HandAxis = { calm: ReadonlyArray<Wave>; nerves?: ReadonlyArray<Wave> };
export type StillHand = { z: number; reach: number; tilt: number; x: HandAxis; y: HandAxis; a: HandAxis; swell?: Wave };
export const STILL_HANDS: Readonly<Record<"sway" | "shake", StillHand>> = {
  // a camera in a hand: a breath's sway (one every eight seconds or so), a slower turn, a faint tremor on top
  sway: {
    z: 1.07, reach: 0.018, tilt: (0.3 * Math.PI) / 180,
    x: { calm: [[0.13, 0.5, 0.9], [0.31, 0.35, 2.1], [0.83, 0.15, 3.3]] },
    y: { calm: [[0.11, 0.5, 4.0], [0.27, 0.35, 0.4], [0.71, 0.15, 5.2]] },
    a: { calm: [[0.09, 0.7, 1.3], [0.23, 0.3, 5.0]] },
  },
  // a nervous hand: a slow sway under a jitter of two to seven a second, swelling and settling every four seconds
  shake: {
    z: 1.07, reach: 0.013, tilt: (0.4 * Math.PI) / 180,
    x: { calm: [[0.21, 0.3, 0.6]], nerves: [[1.9, 0.3, 1.7], [3.1, 0.25, 4.4], [4.7, 0.15, 2.8]] },
    y: { calm: [[0.17, 0.3, 3.1]], nerves: [[2.4, 0.3, 0.2], [3.7, 0.25, 5.5], [5.3, 0.15, 1.1]] },
    a: { calm: [[0.19, 0.6, 2.2]], nerves: [[2.7, 0.4, 0.9]] },
    swell: [0.23, 0.375, 0.7],
  },
};
const isHand = (m: StillMove | null | undefined): m is "sway" | "shake" => m === "sway" || m === "shake";
/** The swell of a shaking hand at `t` seconds: between a quarter and the whole of its quick waves (1 for a calm hand). */
const swellAt = (h: StillHand, t: number): number => (h.swell ? 1 - h.swell[1] + h.swell[1] * Math.sin(2 * Math.PI * h.swell[0] * t + h.swell[2]) : 1);
const axisAt = (h: StillHand, ax: HandAxis, t: number): number => {
  const sum = (ws: ReadonlyArray<Wave>) => ws.reduce((s, [hz, w, ph]) => s + w * Math.sin(2 * Math.PI * hz * t + ph), 0);
  return sum(ax.calm) + (ax.nerves ? swellAt(h, t) * sum(ax.nerves) : 0);
};

/** WHERE THE WINDOW'S FOUR CORNERS ARE in a W×H frame, in pixels — top-left, top-right, bottom-left, bottom-right, as
 *  `perspective` takes them — at frame `k` of a scene of `n` frames that starts at frame `T - k` of the story: the
 *  slow moves by where they are in their scene (stillWindow), a hand by the story's own clock (`T`, frames at 30 a
 *  second). The twin, in plain numbers, of what stillMoves tells ffmpeg. */
export function stillCorners(move: StillMove, k: number, n: number, T: number, W: number, H: number): Array<[number, number]> {
  if (!isHand(move)) {
    const w = stillWindow(move, k / Math.max(1, n - 1));
    const x0 = W * (w.cx - 0.5 / w.z), x1 = W * (w.cx + 0.5 / w.z), y0 = H * (w.cy - 0.5 / w.z), y1 = H * (w.cy + 0.5 / w.z);
    return [[x0, y0], [x1, y0], [x0, y1], [x1, y1]];
  }
  const h = STILL_HANDS[move], t = T / 30, S = Math.min(W, H);
  const cx = W / 2 + h.reach * S * axisAt(h, h.x, t), cy = H / 2 + h.reach * S * axisAt(h, h.y, t);
  const th = h.tilt * axisAt(h, h.a, t), c = Math.cos(th), s = Math.sin(th);
  const hw = W / (2 * h.z), hh = H / (2 * h.z);
  return ([[-1, -1], [1, -1], [-1, 1], [1, 1]] as const).map(([sx, sy]) => [cx + sx * hw * c - sy * hh * s, cy + sx * hw * s + sy * hh * c] as [number, number]);
}
/** HOW CLOSE A HAND EVER COMES TO THE PICTURE'S EDGE in a W×H frame, in pixels: every wave at its peak and the tilt at
 *  its most, all at once (which never quite happens) — the least room a corner of its window is ever left. */
export function stillHandMargin(move: "sway" | "shake", W: number, H: number): number {
  const h = STILL_HANDS[move], S = Math.min(W, H);
  const reach = h.reach * S, c = Math.cos(h.tilt), s = Math.sin(h.tilt);
  return Math.min(W / 2 - reach - (W * c + H * s) / (2 * h.z), H / 2 - reach - (W * s + H * c) / (2 * h.z));
}
/** How far a push goes (1 → 1.10, the reach it always had: ten seconds of it is a slow creep, not a lurch) and how
 *  close a drift sits (1.08: it crosses 7.4% of the picture — about 80 px of a phone frame in a scene). */
export const STILL_PUSH = 0.1;
/** …and how far a still pushes when it STANDS IN for a moving clip (2026-12-14, "Bed Fourteen": its first scene's clip
 *  drifted and was dropped, and the 10% creep over eleven seconds read as a dead still in a story where every other scene
 *  moves): twice as far, 1 → 1.20 — still a creep, never a lurch. Only in a story that HAS moving clips, only on a scene
 *  without one; a story told over stills alone moves as it always did. */
export const STAND_IN_PUSH = 0.2;
export const STILL_DRIFT_ZOOM = 1.08;

/** WHERE THE WINDOW IS at `p` (0 at the scene's first frame, 1 at its last): its zoom (1 = the whole picture) and its
 *  centre, as fractions of the picture. The window is 1/z of the picture each way, and always inside it. */
export function stillWindow(move: StillMove, p: number): { z: number; cx: number; cy: number } {
  const t = Math.max(0, Math.min(1, Number(p) || 0));
  // (a hand is not a move from here to there: its window at rest — where it is is stillCorners', by the story's clock)
  if (isHand(move)) return { z: STILL_HANDS[move].z, cx: 0.5, cy: 0.5 };
  if (move === "in" || move === "out") return { z: 1 + STILL_PUSH * (move === "in" ? t : 1 - t), cx: 0.5, cy: 0.5 };
  const f = 1 / STILL_DRIFT_ZOOM;
  return { z: STILL_DRIFT_ZOOM, cx: f / 2 + (1 - f) * (move === "right" ? t : 1 - t), cy: 0.5 };
}

const num = (v: number): string => String(Math.round(v * 1e6) / 1e6);

/** A STILL PICTURE HELD for exactly `frames` frames at 30 a second, filling W×H: brought to the frame ONCE and repeated
 *  (`loop` — not decoded again for every frame), its frames numbered evenly from 0. stillMoves lays the move over it. */
export function stillHeld(frames: number, W: number, H: number): string {
  const n = Math.max(2, Math.round(Number(frames) || 0));
  return `scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},setsar=1,loop=loop=${n - 1}:size=1:start=0,settb=1/30,setpts=N,fps=30,format=yuv420p`;
}

/** THE MOVES OF A RUN OF SCENES, laid over their joined picture in ONE pass: scene k (in order; `frames` long) moves by
 *  its `move` over its own frames, and a scene with none (a moving clip) is passed through untouched. "" when nothing
 *  moves. `perspective` numbers the frames it is given from 1 (`on`), and every frame of the run is given to it — the
 *  untouched ones too, so the numbering stays the run's own (they are only not redrawn: `enable`).
 *  `from`: the frame of the STORY the run starts on (a long story's part — story-join.ts → partGraph): a hand keeps the
 *  story's clock (THE CAMERA OF A STILL STORY, above); the slow moves are each their own scene's and never need it. */
export function stillMoves(scenes: ReadonlyArray<{ move: StillMove | null; frames: number; push?: number }>, from = 0): string {
  const runs: Array<{ move: StillMove | null; at: number; n: number; push: number }> = [];
  let at = 0;
  for (const s of scenes) { const n = Math.max(1, Math.round(Number(s.frames) || 0)); runs.push({ move: s.move, at, n, push: s.push && s.push > 0 && s.push <= 0.3 ? s.push : STILL_PUSH }); at += n; }
  if (!runs.some((r) => r.move)) return "";
  const f = 1 / STILL_DRIFT_ZOOM;
  // each scene's four edges as expressions of the frame number (stillWindow, said for ffmpeg); untouched: the whole frame
  // (a hand's scene too: its own formula is laid over the run below, and this is never reached on its frames)
  const edges = runs.map((r) => {
    if (!r.move || isHand(r.move)) return { x0: "0", x1: "W", y0: "0", y1: "H" };
    const p = `(on-${r.at + 1})/${Math.max(1, r.n - 1)}`;
    const q = r.move === "in" || r.move === "right" ? p : `(1-${p})`;
    const push = r.move === "in" || r.move === "out";
    const z = push ? `(1+${num(r.push)}*${q})` : num(STILL_DRIFT_ZOOM);
    const cx = push ? "0.5" : `(${num(f / 2)}+${num(1 - f)}*${q})`;
    return { x0: `W*(${cx}-0.5/${z})`, x1: `W*(${cx}+0.5/${z})`, y0: `H*(0.5-0.5/${z})`, y1: `H*(0.5+0.5/${z})` };
  });
  // …one expression a corner for the whole run: the scene whose frames `on` is in (a slow move's window is upright: its
  // top corners share the top edge, its left corners the left edge)
  const edgeOf = (k: Corner): "x0" | "x1" | "y0" | "y1" => (k === "x0" || k === "x2" ? "x0" : k === "x1" || k === "x3" ? "x1" : k === "y0" || k === "y1" ? "y0" : "y1");
  const pick = (k: Corner): string =>
    runs.slice(0, -1).reduceRight((rest, r, j) => `if(lt(on,${r.at + r.n + 1}),${edges[j][edgeOf(k)]},${rest})`, edges[runs.length - 1][edgeOf(k)]);
  // THE HANDS, over the scenes that are held in one: ONE formula a hand (it keeps the story's clock, so every scene it
  // holds is the same formula — written once, however many scenes it holds), chosen by the frames it holds
  const T = from > 0 ? `on+${Math.round(from) - 1}` : "on-1";
  const corner = (k: Corner): string => {
    let e = pick(k);
    for (const kind of ["sway", "shake"] as const) {
      const held = runs.filter((r) => r.move === kind);
      if (!held.length) continue;
      const formula = handCorner(STILL_HANDS[kind], k, T);
      if (held.length === runs.length) return formula;
      const spans: Array<[number, number]> = [];
      for (const r of held) { const last = spans[spans.length - 1]; if (last && last[1] === r.at) last[1] = r.at + r.n; else spans.push([r.at, r.at + r.n]); }
      e = `if(${spans.map(([a, b]) => `between(on,${a + 1},${b})`).join("+")},${formula},${e})`;
    }
    return e;
  };
  const still = runs.filter((r) => r.move);
  const enable = still.length === runs.length ? "" : `:enable='${still.map((r) => `between(n,${r.at},${r.at + r.n - 1})`).join("+")}'`;
  return `perspective=${CORNERS.map((k) => `${k}='${corner(k)}'`).join(":")}:interpolation=cubic:eval=frame${enable}`;
}

/** `perspective`'s eight numbers, in the order it takes them: the window's top-left, top-right, bottom-left, bottom-right. */
type Corner = "x0" | "y0" | "x1" | "y1" | "x2" | "y2" | "x3" | "y3";
const CORNERS: ReadonlyArray<Corner> = ["x0", "y0", "x1", "y1", "x2", "y2", "x3", "y3"];
/** One corner of a HAND's window, said for ffmpeg — stillCorners' twin: register 0 holds the story's frame (`T`), 2 the
 *  swell, 1 the tilt; the window's centre sways by `reach` of the short side, and the window turns about it. */
function handCorner(h: StillHand, k: Corner, T: string): string {
  const w = (hz: number) => num((2 * Math.PI * hz) / 30);
  const sum = (ws: ReadonlyArray<Wave>) => ws.map(([hz, wt, ph]) => `${num(wt)}*sin(${w(hz)}*ld(0)+${num(ph)})`).join("+");
  const axis = (ax: HandAxis) => (ax.nerves?.length ? `${sum(ax.calm)}+${h.swell ? "ld(2)*" : ""}(${sum(ax.nerves)})` : sum(ax.calm));
  const right = k === "x1" || k === "x3" || k === "y1" || k === "y3";
  const bottom = k === "x2" || k === "x3" || k === "y2" || k === "y3";
  const z2 = num(2 * h.z);
  const pre = `st(0,${T});${h.swell ? `st(2,${num(1 - h.swell[1])}+${num(h.swell[1])}*sin(${w(h.swell[0])}*ld(0)+${num(h.swell[2])}));` : ""}st(1,${num(h.tilt)}*(${axis(h.a)}));`;
  // x = centre ± half the width turned (cos) ∓ half the height turned (sin); y = centre ± half the width (sin) ± half the height (cos)
  return k[0] === "x"
    ? `${pre}W*(0.5+${num(h.reach)}*min(W,H)/W*(${axis(h.x)}))${right ? "+" : "-"}W/${z2}*cos(ld(1))${bottom ? "-" : "+"}H/${z2}*sin(ld(1))`
    : `${pre}H*(0.5+${num(h.reach)}*min(W,H)/H*(${axis(h.y)}))${right ? "+" : "-"}W/${z2}*sin(ld(1))${bottom ? "+" : "-"}H/${z2}*cos(ld(1))`;
}

/** ONE STILL PICTURE, MOVING — scene `i`'s move (stillMove), exactly `frames` long, to W×H: the picture held and moved,
 *  as a run of one. (What a cut does for each of its still scenes, said for one scene alone.) */
export function kenBurns(i: number, frames: number, W: number, H: number): string {
  return `${stillHeld(frames, W, H)},${stillMoves([{ move: stillMove(i), frames }])}`;
}

/** The frame a story is drawn on — full HD (it was 720p until the owner, 2026-11-25, of the stories' "rough"
 *  look: "yes obviously upgrade the best image possible"; the pictures are 2K and their clips 1080p). */
export const storyFrame = (aspect: string | null | undefined): { aspect: "9:16" | "16:9" | "1:1"; W: number; H: number } =>
  aspect === "16:9" ? { aspect: "16:9", W: 1920, H: 1080 } : aspect === "1:1" ? { aspect: "1:1", W: 1080, H: 1080 } : { aspect: "9:16", W: 1080, H: 1920 };

/* ---- how loud a finished film is ----
 * An acted film's sound is whatever the video model performed; the first two came out at about -24 dB
 * beside narrated stories at -18. A film is measured once and moved to the target with ONE gain for the
 * whole film (no moment-to-moment riding, which pumps the room tone up between lines). */

/** ffmpeg's loudnorm measurement (`print_format=json`) → integrated loudness and true peak, or null. */
export function parseLoudness(report: string): { i: number; tp: number } | null {
  const i = /"input_i"\s*:\s*"(-?[\d.]+|-inf)"/.exec(report || "");
  const tp = /"input_tp"\s*:\s*"(-?[\d.]+|-inf)"/.exec(report || "");
  if (!i || !tp || i[1] === "-inf") return null;
  const iv = Number(i[1]), tv = tp[1] === "-inf" ? -99 : Number(tp[1]);
  return Number.isFinite(iv) && Number.isFinite(tv) ? { i: iv, tp: tv } : null;
}
/** The gain (dB) that takes a film from where it measures to `target` LUFS: never more than `maxBoost`
 *  up or 12 down, and 0 when it is already within a decibel (nothing to gain from re-encoding). */
/** a true peak (dB) over a limiter's linear ceiling by more than a whisker — such a file goes through the limiter even
 *  when its level needs no gain (film-loudness.server.ts; 2026-12-13, "Home Late" peaked at -1.3 dB). No ceiling: never. */
export const peakOver = (tp: number, peak?: number): boolean => peak != null && peak > 0 && Number.isFinite(tp) && tp > 20 * Math.log10(peak) + 0.3;
export function levelGain(measured: { i: number; tp: number }, target = -16, maxBoost = 12): number {
  const g = Math.max(-12, Math.min(maxBoost, target - measured.i));
  return Math.abs(g) < 1 ? 0 : Math.round(g * 10) / 10;
}
