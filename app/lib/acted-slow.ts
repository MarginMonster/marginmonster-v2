/* ROUND 15 · S6 — HORROR LINES WITH SILENCE IN THEM (ACTED_SLOW_LINES · ACTED_HUSHED_LINES; the breath between the sentences kept:
 * clip-trim.ts → slowPauseOn, ACTED_SLOW_PAUSE). Pure, so it is unit-tested (tests/acted-round15-slow.test.ts).
 *
 * The twelfth film, "The Pillow's Secret" (2026-12-05), said every line of a slow-burn horror film at 4.2–4.7 words a second, and
 * its shot 12 — written "barely a whisper, dread rising" — was spoken in full voice, as loud as the loudest line in the film. Every
 * spoken take was told "Speak CLEARLY and crisply … BEGIN speaking right away and keep a natural, connected pace"; the one slow
 * word, "unhurried", sat a thousand characters after the line, and "whisper" three hundred.
 *
 * What seven calibration takes settled (scratchpad r15/calib/PACE-TAKES.md, Kling 3.0 Omni pro): the engine's speed INSIDE a phrase
 * is fixed, about 4.5 words a second, whatever it is told — and more seconds alone are only dead air. What words DO move: the
 * silent breath between the sentences (0.4 → 1.7–2.2 s), the level (about 3 dB quieter for a whisper), and the START ("begins
 * right away": the first word at 1.5–2.6 s; without it 2.2–4.7 s, one take nearly cut off). So a horror line's pace is made of
 * SILENCE: the breath between its sentences (said here, sized here, kept by the trim), and the held look after it (round 14).
 *
 * In a horror film filmed on Kling 3 — never a drawn, cartoon or sung one, never a creature's line, a loud one, or a call said
 * alone that is not whispered — a spoken take is told to begin right away and speak LOW and SLOW with a silent breath between its
 * sentences (or to WHISPER it, where the writer's own tone says so), and is given the seconds that takes. A line too long to say so
 * in the longest take is said and sized as before. ACTED_SLOW_LINES=off: every word, take length and trim as before. */
import { CLIP_MAX_SECONDS, clipSecondsFor } from "./speech-meter.ts";
import { PAUSE_MIN, SLOW_PAUSE_KEEP, SLOW_PAUSE_MOST, TAIL_KEEP_HELD } from "./clip-trim.ts";
import { HEARD_FIRST_SECONDS, heardSeconds } from "./acted-staging.ts";

type Env = Record<string, string | undefined>;
const envOf = (env?: Env | null): Env => env ?? (typeof process !== "undefined" ? process.env : {});
const off = (v: unknown): boolean => String(v ?? "").trim().toLowerCase() === "off";
const one = (s: unknown): string => String(s ?? "").replace(/\s+/g, " ").trim();
const round2 = (n: number): number => Math.round(n * 100) / 100;

/** THE SWITCH: ACTED_SLOW_LINES=off — no horror line is said slowly or given the seconds for it: every prompt, take and trim as before. */
export const slowLinesOn = (env?: Env | null): boolean => !off(envOf(env).ACTED_SLOW_LINES);
/** …and the whispered register: ACTED_HUSHED_LINES=off — a line whose tone says "whisper" is said low and slow like the others. */
export const hushedLinesOn = (env?: Env | null): boolean => !off(envOf(env).ACTED_HUSHED_LINES);

/** A WHISPER, read off the WRITER's tone only ("barely a whisper, dread rising" — the twelfth film's shot 12). Bare "quiet", "soft"
 *  and "low" stay in the low register: a whisper inferred onto plot lines was a fault once (acted-grammar.ts, soloInward's note). */
export const HUSHED = /\b(?:whisper\w*|hush\w*|murmur\w*|under\s+(?:her|his|their)\s+breath|barely\s+audible)\b/i;
export type SlowRegister = "low" | "hushed";
export const slowRegister = (tone: unknown, env?: Env | null): SlowRegister => (hushedLinesOn(env) && HUSHED.test(one(tone)) ? "hushed" : "low");

/** THE SECONDS (PACE-TAKES.md, "THE RULE TO SHIP"): the first word comes about 2.6 s into the take even told "begins right away";
 *  the words then run at about 4.4 a second; each break between two sentences is a silent breath of about 2.0 s; and the look is
 *  held a second after the line (round 14's TAIL_KEEP_HELD). The longest take is CLIP_MAX_SECONDS (10). */
export const SLOW_PACE = { lead: 2.6, wordsPerSecond: 4.4, breath: 2.0, held: TAIL_KEEP_HELD, most: CLIP_MAX_SECONDS } as const;
// (a line with no spaces between its words — Chinese, Japanese, Korean — cannot be counted in words: it is said and sized as before.
//  The same class as acted-grammar.ts → UNCOUNTED: the two must match.)
const UNCOUNTED = /[぀-ヿ㐀-鿿가-힯]/;
/** The words of a line. */
export const slowWords = (line: unknown): number => (one(line).match(/\S+/g) || []).length;
/** The breaks between its sentences — a sentence's end with more of the line after it. */
export const slowBreaths = (line: unknown): number => (one(line).match(/[.!?…]+["')\]]*\s+(?=\S)/g) || []).length;
/** How long the line needs, from the top of the take to its last word: the lead-in, the words, the breaths — and, in a shot that
 *  opens on a sound, the sound first (acted-staging.ts → HEARD_FIRST_SECONDS). */
export function slowNeedSeconds(line: unknown, o: { heard?: boolean } = {}): number {
  return round2((o.heard ? HEARD_FIRST_SECONDS : 0) + SLOW_PACE.lead + slowWords(line) / SLOW_PACE.wordsPerSecond + SLOW_PACE.breath * slowBreaths(line));
}
/** Does it fit the longest take with the held second after it? A line that does not is NOT slowed — said and sized as today. */
export const slowFits = (line: unknown, o: { heard?: boolean } = {}): boolean =>
  slowWords(line) > 0 && !UNCOUNTED.test(one(line)) && slowNeedSeconds(line, o) <= SLOW_PACE.most - SLOW_PACE.held;
/** The take a slow line is given: what it needs and the held second, whole seconds, never under the meter's and never over the
 *  longest take. A line that does not fit: the meter's (speech-meter.ts → clipSecondsFor), exactly. */
export const slowTakeSeconds = (line: string): number =>
  slowFits(line) ? Math.min(SLOW_PACE.most, Math.max(clipSecondsFor(line), Math.ceil(slowNeedSeconds(line) + SLOW_PACE.held))) : clipSecondsFor(line);
/** …and in a shot that opens on a sound: the sound first, never under acted-staging.ts → heardSeconds. */
export const slowHeardSeconds = (line: string): number =>
  slowFits(line, { heard: true }) ? Math.min(SLOW_PACE.most, Math.max(heardSeconds(line), Math.ceil(slowNeedSeconds(line, { heard: true }) + SLOW_PACE.held))) : heardSeconds(line);

/** THE GATE — which spoken shot is said slowly (the plan's, exactly): a horror film (the engine checks grammar.restraint and the
 *  switch before this is asked), filmed on Kling 3 (never Veo or a trial engine), not drawn, cartoon or sung, a shot with a line and
 *  a speaker, not a creature's line (its designed voice), not a loud one (acted-grammar.ts → saidLoud), and not a call said alone
 *  unless its tone whispers it (the call's own words carry it: "the voice raised just enough to carry"). */
export function slowAsk(o: { engine: string; drawn?: boolean; cartoon?: boolean; sing?: boolean; silent?: boolean; speaker?: string | null; line?: string | null; tone?: string | null; loud?: boolean; creature?: boolean; callAlone?: boolean; env?: Env | null }): boolean {
  if (o.engine !== "kling3" || o.drawn || o.cartoon || o.sing || o.silent) return false;
  if (!one(o.speaker) || !one(o.line) || o.creature || o.loud) return false;
  return !(o.callAlone && slowRegister(o.tone, o.env) !== "hushed");
}

/** THE WORDS EVERY TALKING BUILDER SAYS NOW (acted-staging.ts → soloTalk, drawnTalk, heardTalk; the engine's own exchange, plain
 *  two-shot and nameless fallback) — the anchors slowTalk swaps. tests/acted-round15-slow.test.ts checks each is still in its
 *  builder's output, so a later edit to a builder cannot silently stop the swap. */
export const SLOW_ANCHORS = {
  /** soloTalk's rush sentence */
  soloRush: "Speak CLEARLY and crisply — every word fully articulated and intelligible — BEGIN speaking right away and keep a natural, connected pace, in accurate lip-sync.",
  /** the plain two-shot's (film-dialogue.server.ts, inline) */
  twoRush: "Speak CLEARLY and crisply — every word fully articulated and intelligible, no mumbling, slurring or trailing off — BEGIN speaking right away and keep a natural, connected pace, in accurate lip-sync.",
  /** drawnTalk's */
  drawnRush: "Clear and articulate, beginning right away, in accurate lip-sync:",
  /** heardTalk's, one speaker */
  heardRush: "Every word clear and crisp — no mumbling, and no word repeated, echoed or added;",
  /** heardTalk's, two speakers */
  heardTwo: "Then a short back-and-forth, ONE person at a time, in accurate lip-sync:",
  /** heardTalk's, no name */
  heardNameless: "Then ONE voice says this line, ONCE, word for word, clearly and in accurate lip-sync: \"",
  /** the exchange of two lines (film-dialogue.server.ts, inline) */
  exchangeRush: ", clearly and articulately, beginning right away with no long pauses, so the two lines fill the whole shot back-to-back.",
  /** the nameless fallback (film-dialogue.server.ts, inline) */
  fallbackRush: "clearly and expressively (never monotone), every word articulate, no mumbling, beginning right away: \"",
  /** beside the line — a whisper only: soloTalk's and the plain two-shot's… */
  soloBeside: " says exactly this one line and nothing else: \"",
  /** …drawnTalk's… */
  drawnBeside: ", once, word for word, and nothing else: \"",
  /** …heardTalk's */
  heardBeside: ", ONCE, word for word, in accurate lip-sync, and nothing else: \"",
  /** the tone sentence's tail — a whisper only (acted-grammar.ts → deliverLine)… */
  deliverTail: " — that emotion in the VOICE, never flat or monotone.",
  /** …and the engine's own, where the beats are off */
  deliverTailOld: " — put that exact emotion and energy into the voice, expressively, NEVER flat or monotone.",
} as const;

/** THE CALIBRATED SENTENCE (PACE-TAKES.md, "THE RULE TO SHIP"), word for word — in place of every builder's rush sentence. */
export function slowClause(name: unknown, register: SlowRegister): string {
  const n = one(name) || "The one speaking";
  return register === "hushed"
    ? `${n} begins right away and WHISPERS it, slow and close — a real whisper, every word still heard, a silent breath between the sentences — in accurate lip-sync.`
    : `${n} begins right away and speaks it low and slow — every word still heard, a silent breath between the sentences — in accurate lip-sync.`;
}
/** (in a shot that OPENS ON A SOUND the start is said from the sound — "ONLY AFTER IT does anybody speak" (acted-staging.ts →
 *  HEARD_THEN) stands; "right away" would start the line over the knock) */
const afterSound = (n: string, register: SlowRegister, two = false): string => {
  const how = register === "hushed" ? `WHISPERS it, slow and close — a real whisper, every word still heard` : `speaks it low and slow — every word still heard`;
  return two
    ? `${n} begins right after the sound, and each ${how}, a silent breath between the sentences and between the two lines —`
    : `${n} begins right after the sound and ${how}, a silent breath between the sentences —`;
};

/** A SPOKEN TAKE'S TALKING DIRECTIONS, SAID SLOW (or WHISPERED). Every exact anchor above is swapped where it is found; one that is
 *  not found leaves its part as it came, so a builder whose words differ is never broken and the swap is idempotent. The line
 *  itself, the voice sentence, the face words and everything else stay as they are. Low: the rush sentence only (drawnTalk's words
 *  beside the line are left as they are — the skeptic's room for the spoken sighting). Hushed: also "in a low whisper" beside the
 *  line, and the tone sentence's "never flat or monotone" — which fights a whisper — becomes "in a whispered VOICE".
 *  `tight` — where the prompt has no room for all of it (slowFitPick): the calibrated sentence is said whole all the same, and a
 *  whisper's two extras give way first — nothing beside the line, and the tone sentence ends "in a whispered VOICE." (the twelfth
 *  film's shot 12, a two-shot told to whisper, came to 2,538 of the engine's 2,500 characters with both). */
export function slowTalk(talk: string, o: { name: unknown; tone: unknown; env?: Env | null; tight?: boolean }): string {
  const r = slowRegister(o.tone, o.env);
  const n = one(o.name) || "The one speaking";
  const A = SLOW_ANCHORS;
  const clause = slowClause(n, r);
  const swap = (s: string, from: string, to: string): string => (s.includes(from) ? s.split(from).join(to) : s);
  let t = String(talk ?? "");
  // (the rush sentence, in each builder's form)
  t = swap(t, A.soloRush, clause);
  t = swap(t, A.twoRush, clause);
  t = swap(t, A.drawnRush, `${clause.slice(0, -1)}:`);
  t = swap(t, A.heardRush, `${afterSound(n, r)} no word repeated, echoed or added;`);
  t = swap(t, A.heardTwo, `Then a short back-and-forth, ONE person at a time — ${afterSound(n, r, true)} in accurate lip-sync:`);
  t = swap(t, A.heardNameless, r === "hushed"
    ? "Then ONE voice WHISPERS this line, ONCE, word for word, right after the sound, slow and close — a real whisper, every word still heard, a silent breath between the sentences — in accurate lip-sync: \""
    : "Then ONE voice says this line, ONCE, word for word, right after the sound, low and slow — every word still heard, a silent breath between the sentences — in accurate lip-sync: \"");
  t = swap(t, A.exchangeRush, r === "hushed"
    ? `. ${n} begins right away, and each WHISPERS it, slow and close — a real whisper, every word still heard, a silent breath between the sentences and between the two lines — in accurate lip-sync.`
    : `. ${n} begins right away, and each speaks it low and slow — every word still heard, a silent breath between the sentences and between the two lines — in accurate lip-sync.`);
  t = swap(t, A.fallbackRush, r === "hushed"
    ? "beginning right away, WHISPERED slow and close — a real whisper, every word still heard, a silent breath between the sentences — in accurate lip-sync: \""
    : "beginning right away, low and slow — every word still heard, a silent breath between the sentences — in accurate lip-sync: \"");
  if (r === "hushed") {
    // (beside the line — where the register used to be said 300 characters after it; not where there is no room for it)
    if (!o.tight) {
      t = swap(t, A.soloBeside, " says exactly this one line, in a low whisper, and nothing else: \"");
      t = swap(t, A.drawnBeside, ", once, word for word, in a low whisper, and nothing else: \"");
      t = swap(t, A.heardBeside, ", ONCE, word for word, in a low whisper, in accurate lip-sync, and nothing else: \"");
    }
    // (the tone sentence: a whisper is never told "never flat or monotone")
    const tail = o.tight ? " — that emotion in a whispered VOICE." : " — that emotion in a whispered VOICE, every word still heard.";
    t = swap(t, A.deliverTail, tail);
    t = swap(t, A.deliverTailOld, tail);
  }
  return t;
}

// (what the prompt fitter gives up, least first — acted-grammar.ts → GAVE_UP, which is not exported: the two must match)
const GAVE_UP_ORDER = ["", "the look-note's extra wording", "most of the look-note", "most of the look-note, the style tag", "most of the look-note, the style tag, the voice timbre"];
const gaveUpRank = (g: string): number => { const k = GAVE_UP_ORDER.indexOf(g); return k < 0 ? GAVE_UP_ORDER.length : k; };
/** WHICH FIT OF A SLOW LINE IS SENT: the full words (slowTalk) — unless they made the prompt fitter give something up and the tight
 *  words (slowTalk `tight`) give up less. The calibrated sentence is in both. */
export function slowFitPick<T extends { gaveUp: string }>(full: T, tight: T | null | undefined): T {
  return full.gaveUp && tight && gaveUpRank(tight.gaveUp) < gaveUpRank(full.gaveUp) ? tight : full;
}

/** WHAT THE GATE DECIDED, for the shot's one line and its look record (lookNote "slow"). */
export function slowSaid(o: { here: boolean; register: SlowRegister; asked: number; meter: number; line: string; heard?: boolean }): string {
  if (o.here) return `said ${o.register === "hushed" ? "in a low whisper" : "low and slow"} - ${o.asked} s asked (the meter's ${o.meter} s), begun right away, a silent breath between its sentences`;
  return `too long to say slowly in the longest take (${slowWords(o.line)} words, ${slowNeedSeconds(o.line, { heard: !!o.heard })} s needed of ${round2(SLOW_PACE.most - SLOW_PACE.held)}) - said and sized at the usual pace`;
}

/** WHAT THE TRIM HEARD OF A SLOW LINE (clip-trim.ts → paceOf, set on `talked` by the trim) — for the shot's one line and its look
 *  record (lookNote "pace"); "" when nothing was measured. `pauseOn` — ACTED_SLOW_PAUSE: its longest pause kept up to
 *  SLOW_PAUSE_MOST, a longer one cut to SLOW_PAUSE_KEEP; off: cut as before. */
export function slowPaceSaid(pace: unknown, o: { pauseOn: boolean }): string {
  if (!pace || typeof pace !== "object") return "";
  const p = pace as { words?: unknown; span?: unknown; rate?: unknown; gap?: unknown };
  const words = Number(p.words), span = Number(p.span), rate = Number(p.rate), gap = Number(p.gap);
  if (!(words > 1) || !(span > 0) || !Number.isFinite(rate) || !Number.isFinite(gap)) return "";
  const kept = !o.pauseOn ? "the trim cuts it as before" : gap <= PAUSE_MIN ? "no pause to cut" : gap <= SLOW_PAUSE_MOST ? "kept whole" : `cut to ${SLOW_PAUSE_KEEP} s where the cut is clean`;
  return `${words} words in ${span.toFixed(2)} s (${rate.toFixed(2)} w/s), its longest pause ${gap.toFixed(2)} s (${kept})`;
}
