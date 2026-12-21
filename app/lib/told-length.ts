/* A TOLD STORY IS AS LONG AS ITS WORDS (2026-12-12).
 *
 * A member chose 57 seconds — six scenes at the usual narrator's 9.5 s a scene (film-length.ts → SHOT_SECONDS) — and the
 * film ran 43.9. Its narration was 116 words: 19 a scene. The voice was not fast: 116 words in 42.3 s (the 0.8 s tail
 * off) is 2.74 words a second, the pace the 9.5 was measured at ("five-scene stories ran 47 to 50 seconds") — which is
 * 26 words a scene. The writer was asked for "about 25-35 words" and nothing counted what came back; the length a
 * member is quoted, and charged by, rode on a writer's sense of "about".
 *
 * A slow, performed narrator is quoted at its own pace (film-length.ts → NARRATOR_PACE: 12 to 14 s a scene) for the SAME
 * words, so one number holds for every voice and every length: 26 words a scene.
 *  · the writer is asked for 24 to 29 words a caption, and told why (TOLD_CAPTION_WORDS);
 *  · what comes back is COUNTED (toldOff): a story whose words are more than a tenth off its scenes × 26 has its short
 *    (or long) captions sent back ONCE (toldFitAsk), and a rewrite is taken only when it is nearer 26 and still a
 *    caption (takeToldFit). Any trouble and the captions stay as written.
 * A language written without spaces cannot be counted this way and is left alone (dialogue-fit.ts does the same).
 * Every other script is counted and cut as English is (2026-12-20, a tester writing in Urdu: his captions counted long,
 * were cut at a word, and his twist lost its "never"): a word keeps its vowel marks (toldWords), a sentence ends at its
 * own script's full stop (sentenceEnds), and a caption is never cut inside a sentence (cutToWords, trimToldLong).
 * Pure: shared by film-engine.server.ts and tests/told-length.test.ts. */

/** The words one told scene's caption has when the film runs what its Length said: 9.5 s a scene at 2.74 words a second. */
export const TOLD_SCENE_WORDS = 26;
/** A tenth either side — what a caption is asked to be within, and what a story's total is held to. */
export const TOLD_WORDS_LOW = 24;
export const TOLD_WORDS_HIGH = 29;
export const TOLD_OFF = 0.1;
/** What the writer is asked for, in the CAPTION's own bullet. */
/** …AND A ONE-SCENE STORY'S ONE CAPTION (film-length.ts → ONE_SCENE_SECONDS: 8 s, its 0.8 s tail off, at 2.74 words a second). */
export const ONE_SCENE_WORDS = 19;
export const ONE_WORDS_LOW = 16;
export const ONE_WORDS_HIGH = 22;
/** The words a story of so many scenes is asked for, a caption each: the one-scene story's own band, else the usual. */
export const toldBand = (scenes: number, secs?: number): { want: number; low: number; high: number } => {
  // (TO THE SECOND — the owner, 2026-12-15: the member picks the seconds; a scene's words are its share of them, at 2.74 words a second)
  const t = Number(secs);
  if (t > 0 && scenes > 0) {
    const want = Math.max(8, Math.round(scenes === 1 ? (t - 0.8) * 2.74 : (t / scenes) * 2.74));
    return { want, low: Math.max(6, Math.round(want * 0.9)), high: Math.round(want * 1.12) };
  }
  return scenes === 1 ? { want: ONE_SCENE_WORDS, low: ONE_WORDS_LOW, high: ONE_WORDS_HIGH } : { want: TOLD_SCENE_WORDS, low: TOLD_WORDS_LOW, high: TOLD_WORDS_HIGH };
};
/** What the writer is asked for, for a story of `scenes` scenes. */
export const toldCaptionWords = (scenes: number, secs?: number): string => Number(secs) > 0
  ? (({ low, high }) => `${scenes === 1 ? "1-2" : "2-3"} sentences of ${low} to ${high} words — COUNT them: the film is these words read aloud and runs ${Math.round(Number(secs))} seconds in all, so every caption keeps to its share`)(toldBand(scenes, secs))
  : scenes === 1
  ? `1-2 sentences of ${ONE_WORDS_LOW} to ${ONE_WORDS_HIGH} words — COUNT them: the film is these words read aloud, about eight seconds`
  : TOLD_CAPTION_WORDS;
export const TOLD_CAPTION_WORDS = `2-3 sentences of ${TOLD_WORDS_LOW} to ${TOLD_WORDS_HIGH} words — COUNT them: the film's length is these words read aloud, a caption under ${TOLD_WORDS_LOW} words leaves the film shorter than it was promised, and one over ${TOLD_WORDS_HIGH} makes it run over`;

const NO_SPACES = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\u0e00-\u0e7f]/;
/** The words of a caption as a voice says them. A word keeps its marks and joiners: Urdu's "اُس" (a letter, a vowel mark,
 *  a letter) is one word, not two, and so is Hindi's "खिड़की", whose vowel signs are marks too. */
export const toldWords = (caption: string | null | undefined): number => (String(caption || "").match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}\p{Join_Control}'’-]*/gu) || []).length;

/** WHICH CAPTIONS GO BACK — none when the story's words are within a tenth of its scenes × 26, or cannot be counted.
 *  A story that runs SHORT sends back its captions under 24 words; one that runs LONG, those over 29. */
export function toldOff(captions: ReadonlyArray<string | null | undefined>, secs?: number): { short: boolean; at: number[]; words: number; want: number } {
  const band = toldBand(captions.length, secs);
  const want = captions.length * band.want;
  const counts = captions.map((c) => toldWords(c));
  const words = counts.reduce((a, b) => a + b, 0);
  const none = { short: false, at: [] as number[], words, want };
  if (!captions.length || captions.some((c) => NO_SPACES.test(String(c || ""))) || counts.some((n) => !n)) return none;
  if (Math.abs(words - want) <= want * TOLD_OFF) return none;
  const short = words < want;
  return { short, at: counts.map((n, i) => ((short ? n < band.low : n > band.high) ? i : -1)).filter((i) => i >= 0), words, want };
}

/** The one request: every caption is shown, in order, so a rewrite keeps the thread; the ones to rewrite are marked.
 *  `keepEnd`: words the LAST caption must still end with (a show's sign-off). */
export function toldFitAsk(captions: ReadonlyArray<string | null | undefined>, at: ReadonlyArray<number>, o: { short: boolean; keepEnd?: string | null; secs?: number } = { short: true }): string {
  const mark = o.short ? "TOO SHORT" : "TOO LONG";
  const { low: TOLD_WORDS_LOW, high: TOLD_WORDS_HIGH } = toldBand(captions.length, o.secs);
  const sheet = captions.map((c, i) => `${i + 1}. ${at.includes(i) ? `[${mark} — ${toldWords(c)} words] ` : ""}${String(c || "").replace(/\s+/g, " ").trim()}`).join("\n");
  return (
    `These are the CAPTIONS of a narrated story, in order: the narrator's words, read aloud over one picture each. The film's length is these words, so each caption is to be ${TOLD_WORDS_LOW} to ${TOLD_WORDS_HIGH} words. The ones marked [${mark}] are not.\n\n` +
    `${sheet}\n\n` +
    `Rewrite EVERY marked caption to ${TOLD_WORDS_LOW}-${TOLD_WORDS_HIGH} words — count them. It tells the SAME moment: in the language it is written in, in the same person and tense, the same voice, with the same names and the same facts. ` +
    (o.short
      ? `Longer means MORE OF THAT MOMENT — what is seen, heard or felt in it, said plainly and concretely — never a new event, a new character, a new fact, or anything a later caption tells; no filler and no summing up. `
      : `Shorter means fewer words — cut, do not squeeze — and nothing the next caption needs is lost. `) +
    `Each still picks up where the caption before it left off.${o.keepEnd ? ` The last caption still ends with exactly these words: "${o.keepEnd}".` : ""}\n` +
    `Return "lines": exactly ${captions.length} entries, one for each caption above in the same order — a marked one rewritten, with no number and no mark; an unmarked one as an EMPTY string.`
  );
}

/** THE LAST WORD ON LENGTH (live 2026-12-14, the motel: the shortest Length, three scenes quoted 36 s at its narrator's
 *  12 s a scene, made 43.3 s — about 35 words a caption against 26). Whatever the re-ask and the later caption passes did,
 *  a story still more than a tenth LONG is cut here, in code, before a voice reads it: from each caption over
 *  ${TOLD_WORDS_HIGH} words — the longest first — its last sentence is dropped (the LAST caption's sentence before its last,
 *  so a story's ending and a show's sign-off stay), only while what is left is still ${TOLD_WORDS_LOW - 3} words or more
 *  and the story is still long. A caption of one sentence is left as it is. A short story is never padded here.
 *  (A sentence ends at . ! ? … or its own script's: Urdu's ۔ ؟, Hindi's । ॥, Chinese 。！？ — see sentenceEnds.) */
export function trimToldLong(captions: ReadonlyArray<string | null | undefined>, secs?: number): string[] {
  const out = captions.map((c) => String(c || "").replace(/\s+/g, " ").trim());
  const off = toldOff(out, secs);
  if (off.short || !off.at.length) return out;
  const { low: TOLD_WORDS_LOW, high: TOLD_WORDS_HIGH } = toldBand(out.length, secs);
  const total = () => out.reduce((a, c) => a + toldWords(c), 0);
  const most = off.want * (1 + TOLD_OFF);
  const order = out.map((c, i) => i).sort((a, b) => toldWords(out[b]) - toldWords(out[a]));
  for (let pass = 0; pass < 3 && total() > most; pass++)
    for (const i of order) {
      if (total() <= most || toldWords(out[i]) <= TOLD_WORDS_HIGH) continue;
      const parts = out[i].split(/(?<=[.!?…۔؟।॥。！？]["'”’)]?)\s+(?=\S)/u);
      if (parts.length < 2) continue;
      const cut = i === out.length - 1 ? [...parts.slice(0, -2), parts[parts.length - 1]] : parts.slice(0, -1);
      const next = cut.join(" ");
      if (toldWords(next) >= TOLD_WORDS_LOW - 3) out[i] = next;
    }
  return out;
}
/** The captions with the rewrites that can be taken: only for a marked one, only a caption nearer ${TOLD_SCENE_WORDS}
 *  words than it was and no more than a few words outside the range, and (the last, with `keepEnd`) still ending on it. */
export function takeToldFit(captions: ReadonlyArray<string | null | undefined>, at: ReadonlyArray<number>, answer: unknown, o: { keepEnd?: string | null; secs?: number } = {}): string[] {
  const lines = Array.isArray(answer) ? answer : [];
  const flat = (s: unknown): string => String(s || "").replace(/\s+/g, " ").trim();
  const { want: TOLD_SCENE_WORDS, low: TOLD_WORDS_LOW, high: TOLD_WORDS_HIGH } = toldBand(captions.length, o.secs);
  return captions.map((c, i) => {
    const was = String(c || "");
    if (!at.includes(i) || typeof lines[i] !== "string") return was;
    const now = flat(lines[i]).replace(/^\d+[.)]\s+/, "").replace(/^\[[^\]]*\]\s*/, "");
    const n = toldWords(now);
    if (!now || n < TOLD_WORDS_LOW - 3 || n > TOLD_WORDS_HIGH + 3) return was;
    if (Math.abs(n - TOLD_SCENE_WORDS) >= Math.abs(toldWords(was) - TOLD_SCENE_WORDS)) return was;
    if (o.keepEnd && i === captions.length - 1 && flat(was).toLowerCase().endsWith(flat(o.keepEnd).toLowerCase()) && !now.toLowerCase().endsWith(flat(o.keepEnd).toLowerCase())) return was;
    return now;
  });
}

/** THE ONE-SCENE STORY (the owner, 2026-12-15 — eight seconds, the shortest length): told to its writer. A whole tiny story in
 *  ONE picture and ONE caption: who and where is plain at once, something turns, and the last words land it. */
export const ONE_SCENE_STORY = "ONE SCENE — this whole story is ONE moment, in ONE picture, about eight seconds long: no build-up and no second beat. Its VISUAL is the single picture that holds the whole of it — who, where, and the thing that happens. Its CAPTION sets the moment up in its first words and lands the turn (the punch line, the scare, the surprise) in its last; it is a complete story on its own, never the opening of a longer one.";

/** WHERE A CAPTION'S SENTENCES END, in any script: the index just after each one (the last is the caption's end). A sentence
 *  ends at . ! ? — or Urdu's ۔ ؟, Hindi's । ॥, Chinese 。！？ — and any closing quote or bracket after it. A . ! ? ends one
 *  only where a space or the caption's end follows ("3.5" is one number); the others end one where they stand, as their
 *  scripts put no space after them. Marks with no word before them ("... and then") end no sentence, and nor do dots
 *  standing alone after a space ("and then . . . nothing"). An ellipsis "…" ends one as "." does (as trimToldLong). Pure. */
export function sentenceEnds(text: string): number[] {
  const ends: number[] = [];
  const from = () => (ends.length ? ends[ends.length - 1] : 0);
  for (const m of text.matchAll(/[.!?…۔؟।॥。！？]+["'\p{Pe}\p{Pf}\p{Pi}]*(?=\s|$)|[۔؟।॥。！？]+["'\p{Pe}\p{Pf}\p{Pi}]*/gu)) {
    if (/^[.…]/u.test(m[0]) && /\s/u.test(text[m.index - 1] || "")) continue;
    const end = m.index + m[0].length;
    if (toldWords(text.slice(from(), end))) ends.push(end);
  }
  if (toldWords(text.slice(from()))) ends.push(text.length);
  return ends;
}

/** A CAPTION HELD TO ITS LENGTH (2026-12-16, live: 10 seconds picked, a 62-word caption written, its rewrite refused — the
 *  film ran 22.4 s). When asking once has not brought a caption near its length, it is CUT — and never inside a sentence
 *  (2026-12-20, a tester writing in Urdu: cut at a word, a line said "Mother just." and his twist lost its "never").
 *  Whole sentences while they fit. A first sentence that is itself too long loses whole clauses from its end — at a comma,
 *  semicolon or dash, in its own script too (، ؛ 、 ，), never the comma inside "2,500" — when what is left keeps 60% of
 *  the length, and is ended with the caption's own full stop; else it stays whole while it is a little long (at most
 *  half again its length). A run-on first sentence longer than that (an English "and … and …", an Urdu اور chain — no
 *  commas) would run the film two or three times what was paid for (the 12-16 bug again): it ends at its longest clause
 *  that fits if that keeps a third of the length, else at the last whole word that fits, with the full stop. Pure. */
export function cutToWords(caption: string, max: number): string {
  const text = String(caption || "").replace(/\s+/g, " ").trim();
  if (!text || max <= 0 || toldWords(text) <= max) return text;
  const ends = sentenceEnds(text);
  let out = "";
  for (const end of ends) { const next = text.slice(0, end).trim(); if (toldWords(next) > max) break; out = next; }
  if (out) return out;
  const first = text.slice(0, ends[0]).trim();
  let clause = "";
  for (const m of first.matchAll(/[,;،؛](?=["'\p{Pe}\p{Pf}]*\s)|[、，；]| [—–]/gu)) { const next = first.slice(0, m.index); if (toldWords(next) > max) break; clause = next; }
  const close = (s: string) => s.replace(/[\s,;:،؛、，；—–-]+$/u, "") + fullStop(first);
  if (toldWords(clause) >= Math.round(max * 0.6)) return close(clause);
  if (toldWords(first) <= Math.ceil(max * 1.5)) return first;
  if (toldWords(clause) >= Math.ceil(max / 3)) return close(clause);
  const words = [...first.matchAll(WORD)];
  const last = words[Math.min(max, words.length) - 1];
  return close(first.slice(0, last.index + last[0].length));
}
const WORD = /[\p{L}\p{N}][\p{L}\p{M}\p{N}\p{Join_Control}'’-]*/gu;
/** The full stop a cut caption ends with: its first sentence's MAIN script's — the script with the most letters in it —
 *  never the first ۔ । 。 found anywhere (an English line quoting "नमस्ते।" keeps its "."; an Urdu line whose only stop is
 *  ؟ gets ۔, not "."). The Arabic script takes Urdu's ۔ only when the sentence is Urdu (a ۔ or ؟, or Urdu's own letters
 *  ے ٹ ڈ ڑ ں ہ); Arabic and Persian end with ".". */
function fullStop(sentence: string): string {
  const n = (re: RegExp) => (sentence.match(re) || []).length;
  const urdu = /[۔؟ےٹڈڑںہ]/u.test(sentence) ? "۔" : ".";
  const by: Array<[number, string]> = [[n(/\p{Script=Latin}|\p{Script=Cyrillic}|\p{Script=Greek}/gu), "."], [n(/\p{Script=Arabic}/gu), urdu], [n(/\p{Script=Devanagari}/gu), "।"], [n(/\p{Script=Han}/gu), "。"]];
  by.sort((a, b) => b[0] - a[0]);
  return by[0][0] ? by[0][1] : ".";
}
