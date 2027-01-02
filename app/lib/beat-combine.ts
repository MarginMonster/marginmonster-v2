/* VOCALS OVER THE BEAT THEY MADE — the measuring (the owner, 2027-01-02: "I'm seeing make my song when it should really be combine
 * vocals and beat!" · of the first test, a rap laid over his own 75-bpm beat: "That rap over the beat sounds great").
 * No singing engine takes a recording to sing over (measured: the one that takes an "instrumental reference" re-makes a similar beat),
 * so the voice is asked for ALONE at the beat's own tempo and key, and laid over the recording itself. This file is the arithmetic:
 * a recording's tempo, where its beats fall, its key, and whether a take really is a voice alone. Pure: sound in, numbers out. */

/** loudness onsets, `fps` a second: where something new starts */
function onsetsOf(x: Float32Array, sr: number): { on: Float32Array; fps: number } {
  const HOP = 128, frames = Math.floor(x.length / HOP), env = new Float32Array(frames), on = new Float32Array(frames);
  // (the low band — kick and bass — carries a beat; the whole band carries a voice: both are counted)
  const a = Math.exp(-2 * Math.PI * 150 / sr); let y = 0;
  for (let f = 0; f < frames; f++) { let lo = 0, all = 0; for (let i = f * HOP; i < (f + 1) * HOP; i++) { y = (1 - a) * x[i] + a * y; lo += y * y; all += x[i] * x[i]; } env[f] = Math.sqrt(lo / HOP) * 2 + Math.sqrt(all / HOP); }
  for (let f = 1; f < frames; f++) on[f] = Math.max(0, env[f] - env[f - 1]);
  return { on, fps: sr / HOP };
}
/** how strongly a steady pulse of that tempo, starting there, lands on the onsets */
function comb(on: Float32Array, fps: number, bpm: number, phase: number): number {
  const period = 60 / bpm, end = on.length / fps; let s = 0;
  for (let t = phase; t < end; t += period) s += on[Math.round(t * fps)] || 0;
  return s;
}
const bestPhase = (on: Float32Array, fps: number, bpm: number): { phase: number; score: number } => {
  const period = 60 / bpm; let phase = 0, score = -1;
  for (let ph = 0; ph < period; ph += 0.004) { const s = comb(on, fps, bpm, ph); if (s > score) { score = s; phase = ph; } }
  return { phase, score };
};

export type Tempo = { /** beats a minute, 70–180 */ bpm: number; /** seconds from the start to a beat */ phase: number };
/** A recording's tempo, and where its beats fall. Found coarsely by how its onsets repeat, then to the hundredth by which steady pulse
 *  stays on them from the first second to the last (a tempo a little off slides off the beats by the end — measured on a 98-bpm beat
 *  first read as 99.5). `near` looks only around a tempo already known (a voice made to a beat's tempo). */
export function tempoOf(x: Float32Array, sr: number, near?: number): Tempo {
  const { on, fps } = onsetsOf(x, sr), frames = on.length;
  let coarse = near || 0;
  if (!coarse) {
    let best = -1;
    for (let bpm = 70; bpm <= 180; bpm += 0.5) {
      const lag = 60 / bpm * fps; let s = 0;
      for (const m of [1, 2, 4]) { const L = lag * m; for (let f = 0; f + L + 1 < frames; f++) { const j = f + L, j0 = Math.floor(j), w = j - j0; s += on[f] * (on[j0] * (1 - w) + on[j0 + 1] * w) / m; } }
      if (s > best) { best = s; coarse = bpm; }
    }
  }
  const span = near ? near * 0.04 : 3; let bpm = coarse, top = -1, phase = 0;
  for (let b = coarse - span; b <= coarse + span; b += 0.02) { const p = bestPhase(on, fps, b); if (p.score > top) { top = p.score; bpm = b; phase = p.phase; } }
  return { bpm: Math.round(bpm * 100) / 100, phase: Math.round(phase * 1000) / 1000 };
}

/** THE PULSE THEY ASKED FOR. A tempo and its double are one pulse, and which of the two a recording is read at depends on its drums:
 *  a FAST rock beat (heard: about 160) was read as 80 — its kicks — and the singer, told 80, sang it like a ballad: all three takes
 *  ran seconds past the end of a 20-second song and its last line, the hook, was never heard (the rock walk, 2027-01-02; the same
 *  words told 160 came back 18.9 s long). The beat was ASKED to be fast or slow (beat-maker.ts BEAT_SPEEDS), so its reading is
 *  taken at that pulse: a fast one is never told under 96, a slow one never from 140 up. Rap, reggae and R&B keep the reading —
 *  their own pulse is the slow one even over a quick beat (and a rapper is told a slow reading as its double, half-time: voiceAsk).
 *  Returns the bpm to look around; the same one = leave it. */
export const PACE_KEEPS = new Set(["rap", "reggae", "rnb"]);
export function pulseFor(bpm: number, speed: string, genre: string): number {
  if (PACE_KEEPS.has(genre) || !(bpm > 0)) return bpm;
  if (speed === "fast" && bpm < 96) return bpm * 2;
  if (speed === "slow" && bpm >= 140) return bpm / 2;
  return bpm;
}

/** IS IT A VOICE ALONE? Asked for with no backing, the engine sends one about half the time (measured, 2027-01-02). A lone voice falls
 *  silent between its lines and has almost nothing under 90 Hz; a song does neither. */
export function aloneVoice(x: Float32Array, sr: number): { alone: boolean; quiet: number; low: number } {
  const HOP = 512, frames = Math.floor(x.length / HOP), e: number[] = [];
  const a = Math.exp(-2 * Math.PI * 90 / sr); let y = 0, lowE = 0, allE = 0;
  for (let f = 0; f < frames; f++) { let s = 0; for (let i = f * HOP; i < (f + 1) * HOP; i++) { const v = x[i]; s += v * v; y = (1 - a) * v + a * y; lowE += y * y; allE += v * v; } e.push(10 * Math.log10(1e-9 + s / HOP)); }
  e.sort((p, q) => p - q);
  const quiet = e[Math.floor(frames * 0.1)] ?? 0, low = allE ? lowE / allE : 1;
  // THE BASS TELLS THEM APART, the silence does not (fourteen takes, 2027-01-02): voices alone sat at low .02-.06 and takes with a
  // backing at .19-.55, with nothing between — but a backing with rests in it read as quiet as -44 dB, and two clean voices with a
  // little room in them read -37.3 and -37.4, half a decibel short of the old line. Those two were thrown away and a take WITH a
  // backing was used in their place. The quiet floor now only rules out a bed of pads under the voice.
  return { alone: low < 0.12 && quiet <= -30, quiet: Math.round(quiet * 10) / 10, low: Math.round(low * 1000) / 1000 };
}

const NOTES = ["C", "C sharp", "D", "E flat", "E", "F", "F sharp", "G", "A flat", "A", "B flat", "B"];
const MAJOR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88], MINOR = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
/** The key a recording is in, as a singer is told it ("A minor"), and how sure that is (0–1). Each note's strength across four octaves,
 *  matched to the shape of every major and minor key. Unsure (a beat of drums and little else) → "" and the singer is told no key. */
const SPREAD_MIN = 0.75; // (measured 2027-01-02: noise .55, real beats .93–1.92)
/** Each of the twelve notes' strength in a recording, across four octaves (C first). */
export function chromaOf(x: Float32Array, sr: number): number[] {
  const chroma = new Array(12).fill(0), N = Math.min(x.length, sr * 30);
  for (let midi = 36; midi < 84; midi++) {
    const w = 2 * Math.PI * 440 * Math.pow(2, (midi - 69) / 12) / sr, c = 2 * Math.cos(w); let s1 = 0, s2 = 0, pow = 0;
    // (in two-second stretches, so a note held once does not outweigh the song)
    const B = sr * 2;
    for (let i = 0; i < N; i++) { const s0 = x[i] + c * s1 - s2; s2 = s1; s1 = s0; if ((i + 1) % B === 0) { pow += Math.sqrt(Math.max(0, s1 * s1 + s2 * s2 - c * s1 * s2)); s1 = 0; s2 = 0; } }
    chroma[midi % 12] += pow;
  }
  return chroma;
}
/** INTO THE BEAT'S KEY. Asked to sing in a key, the engine does not (asked for A minor: E flat major, then G major — 2027-01-02), and
 *  a tune in another key over a beat is the one thing nobody can un-hear. So the voice is moved, by the few semitones that sit its
 *  notes best on the beat's key — never more than `reach` (a voice moved further stops sounding like a person). `gain`: how much
 *  better it sits there than where it was sung. */
export function keyShift(voice: number[], beatKey: string, reach = 3): { by: number; gain: number } {
  const scale = scaleOf(beatKey), all = voice.reduce((p, q) => p + q, 0); if (!scale || voice.length !== 12 || !(all > 0)) return { by: 0, gain: 0 };
  // HOW MUCH OF WHAT IS SUNG LANDS ON THE BEAT'S SEVEN NOTES once it is moved n semitones (measured on real takes: in key about .8,
  // out of key .3-.6). The seven notes, not the key's "shape": by shape a tune in A major scored well over an A minor beat — the
  // one clash everybody hears.
  const on = (n: number) => { let s = 0; for (let i = 0; i < 12; i++) if (scale.has((((i + n) % 12) + 12) % 12)) s += voice[i]; return s / all; };
  const at0 = on(0); let by = 0, top = at0;
  for (let n = 1; n <= reach; n++) for (const s of [n, -n]) { const f = on(s); if (f > top + 0.02) { top = f; by = s; } }
  return top >= 0.7 ? { by, gain: Math.round((top - at0) * 100) / 100 } : { by: 0, gain: 0 };
}
/** the seven notes of a key (a minor key's are its natural ones: the same seven as its relative major) */
const scaleOf = (key: string): Set<number> | null => { const m = /^(.+) (major|minor)$/.exec(key), k = m ? NOTES.indexOf(m[1]) : -1; return !m || k < 0 ? null : new Set((m[2] === "major" ? [0, 2, 4, 5, 7, 9, 11] : [0, 2, 3, 5, 7, 8, 10]).map((s) => (k + s) % 12)); };
/** …and only when it sits clearly better there: a voice already in key, or one with no clear tune, is left as it was sung */
export const KEY_GAIN = 0.12;
export function keyOf(x: Float32Array, sr: number): { key: string; sure: number; /** how far the strongest note stands over the weakest */ spread: number } {
  const chroma = chromaOf(x, sr);
  const corr = (p: number[], shift: number) => { let sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0; for (let i = 0; i < 12; i++) { const a = chroma[(i + shift) % 12], b = p[i]; sx += a; sy += b; sxx += a * a; syy += b * b; sxy += a * b; } return (sxy - sx * sy / 12) / Math.sqrt((sxx - sx * sx / 12) * (syy - sy * sy / 12) + 1e-12); };
  const all: Array<[string, number]> = [];
  for (let k = 0; k < 12; k++) { all.push([`${NOTES[k]} major`, corr(MAJOR, k)]); all.push([`${NOTES[k]} minor`, corr(MINOR, k)]); }
  all.sort((p, q) => q[1] - p[1]);
  const sure = Math.max(0, Math.min(1, (all[0][1] - all[2][1]) * 4 + (all[0][1] > 0.6 ? 0.3 : 0)));
  // (drums and noise spread evenly over the twelve notes: with no note standing out there is no key to tell)
  const mean = chroma.reduce((p, q) => p + q, 0) / 12, spread = mean ? (Math.max(...chroma) - Math.min(...chroma)) / mean : 0, flat = spread < SPREAD_MIN;
  const key = !flat && all[0][1] > 0.45 ? all[0][0] : "";
  return { key, sure: key ? Math.round(sure * 100) / 100 : 0, spread: Math.round(spread * 100) / 100 };
}

/** HOW THE VOICE IS LAID ON THE BEAT: stretched by `ratio` so its tempo is the beat's (a tempo and its double are one pulse; a voice
 *  more than 6% off is left as it was sung rather than warped), then slid by `shift` seconds so its beats fall on the beat's. */
export function layPlan(beat: Tempo, voice: Tempo): { ratio: number; shift: number } {
  let ratio = beat.bpm / voice.bpm; while (ratio > 1.42) ratio /= 2; while (ratio < 0.71) ratio *= 2;
  if (Math.abs(ratio - 1) > 0.06) ratio = 1; if (Math.abs(ratio - 1) < 0.004) ratio = 1;
  const period = 60 / beat.bpm, at = voice.phase / ratio;
  let shift = ((beat.phase - at) % period + period) % period; if (shift > period / 2) shift -= period;
  return { ratio: Math.round(ratio * 10000) / 10000, shift: Math.round(shift * 1000) / 1000 };
}

/** SECONDS ONE LINE TAKES, sung alone to a beat (measured 2027-01-02: at 140 bpm two bars a line, 3.4 s, whatever length was asked
 *  for — "all done by 14 seconds", "one bar a line" and "about 20 seconds" all came back 27 s for eight lines; at 75 bpm one bar, 3.2 s).
 *  The singer settles on whole bars of about three seconds: the bar, doubled or halved into 2.3–4.6 s. */
export const beatLineSeconds = (bpm: number): number => { let bar = 240 / Math.min(220, Math.max(44, bpm)); while (bar < 3.2) bar *= 2; while (bar >= 6.4) bar /= 2; return bar; };
/** HOW FAST A VOICE ALONE GETS THROUGH WORDS, measured over whole takes (five of them, rap at 140 bpm and pop at 118, 2027-01-02):
 *  1.6 to 1.8 syllables a second, breaths and all, whatever the tempo and whatever pace it is asked for. A real rapper does three
 *  times that; this singer does not, and a line it has no time for is a line nobody hears. */
export const ALONE_SYLLABLES_A_SECOND = 1.7;
/** …so a line may be this long and no longer: what the singer gets through in one line's time on that beat. The second live song
 *  showed what happens otherwise — a thirteen-syllable line took two lines' time, and the hook at the end was never sung. */
export const beatLineSyllables = (bpm: number): number => Math.max(5, Math.min(10, Math.round(1.75 * beatLineSeconds(bpm))));
/** HOW MANY LINES A SONG OF THIS LENGTH HOLDS ON THAT BEAT — the words are written to the beat, so every one of them is sung:
 *  as many lines as the beat has room for, and never more syllables than the singer has breath for. */
/** …AND A SUNG LINE TAKES ITS BARS WHATEVER ITS LENGTH (twelve pop takes over a 128 bpm beat, 2027-01-02: lines of five syllables
 *  and lines of eight both came every three bars — two bars sung, one of rest, 5.6 s — and a slow take held the longer ones over
 *  three). So a sung song is counted in LINES: a line's time is the fewest whole bars that make 4.5 s; with its rests tightened
 *  (tightenRests gives back half a bar a line) a song holds `most` lines, and those are written short — six syllables — so none
 *  spills into a third bar. One line a scene when that many fit: the captions ARE the lines the singer is given. */
export const SUNG_LINE_SYLLABLES = 8, SUNG_TIGHT_SYLLABLES = 6;
/** seconds the singing engine takes a line, sung alone, rests and all (measured: see beatPlan) */
/** THE SONG GOES OUT FROM WHERE THE VOICE STOPS (every walk, 2027-01-02: the listening model said "abrupt end" of a song whose
 *  voice was done at 18.3 s of 20 — the beat played on alone and was cut in 1.2 s). The fade of the whole song starts a quarter
 *  of a second before the voice stops and is never shorter than it was, nor longer than the reach a stopping breath is looked for in. */
export const outroFade = (total: number, stopAt: number): number => Math.min(BREAK_REACH, Math.max(1.2, Math.round((total - stopAt + 0.25) * 100) / 100));
export const SUNG_LINE_CYCLE = 6.1;
/** THE SINGER IS HANDED AS MANY LINES AS THE SONG HOLDS. The captions are a line a scene, so a song of three lines over four scenes
 *  arrives as four — and sung as four it runs past the end. The two neighbours that are shortest together are one line again
 *  (never a line of more than `SUNG_JOIN_MAX` syllables; a sheet far longer than the song holds — their own whole lyric — is left
 *  as it is: its end is cut, as it always was). Every word stays, in its order. */
export const SUNG_JOIN_MAX = 13;
const syllablesOf = (line: string): number => (line.toLowerCase().match(/[aeiouy]+/g) || []).length;
export function sheetFor(lyrics: string, holds: number): string {
  const lines = lyrics.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (holds < 1 || lines.length <= holds || lines.length > holds + 2) return lines.join("\n");
  while (lines.length > holds) {
    let at = -1, least = Infinity;
    for (let i = 0; i + 1 < lines.length; i++) { const n = syllablesOf(lines[i]) + syllablesOf(lines[i + 1]); if (n < least) { least = n; at = i; } }
    if (at < 0 || least > SUNG_JOIN_MAX) break;
    // (a half that ends on a comma keeps it; one that ends a sentence keeps its stop; a bare one runs on)
    lines.splice(at, 2, `${lines[at].replace(/[;:]+$/, ",")} ${lines[at + 1]}`);
  }
  return lines.join("\n");
}
export const sungLineSeconds = (bpm: number): number => { const bar = 240 / Math.min(220, Math.max(44, bpm)); return bar * Math.ceil(4.5 / bar); };
export const beatPlan = (seconds: number, bpm: number, rap = true, /** the scenes the words are spread over (sung: a line a scene, when that many fit) */ scenes = 0): { lines: number; /** the longest a line may be */ syllables: number; /** the most lines it holds, its rests tightened */ most: number } => {
  const s = Math.max(6, seconds);
  if (!rap) {
    // THE ENGINE SINGS A LINE ABOUT EVERY SIX SECONDS, WHATEVER THE TEMPO AND WHATEVER IT IS ASKED (the rock walk, 2027-01-02: four
    // lines came back 18.9 to 26.2 s long told 80, 120, 128 and 160 bpm — thirteen takes, four of them inside 20 s, and the live
    // song lost its last line, the hook; three lines came back 18.0 and 19.8 s; two were spread over 17.8 s; ONE short line was
    // sung once, inside the first six). So a song holds its seconds ÷ 6.1 lines, and not one more because there is a scene for it
    // (`scenes` no longer adds any): 20 s is three lines, 10 s is one hook. A scene with no line of its own takes half a
    // neighbour's (the writer's brief), and the singer is handed the halves joined (sheetFor). `most`: one line more still fits,
    // joined to its neighbour — past that the end of the song is cut.
    void scenes;
    const lines = Math.max(1, Math.floor((s + 1.5) / SUNG_LINE_CYCLE));
    return { lines, syllables: SUNG_LINE_SYLLABLES, most: lines + 1 };
  }
  const cap = beatLineSyllables(bpm), breath = ALONE_SYLLABLES_A_SECOND * (s - 0.8);
  const lines = Math.max(2, Math.min(Math.floor((s - 0.4) / beatLineSeconds(bpm)), Math.floor(breath / cap)));
  // (a song never has fewer than two lines; on a slow beat in a ten-second cut those two are then shorter ones)
  return { lines, syllables: Math.max(4, Math.min(cap, Math.floor(breath / lines))), most: lines };
};
export const beatLines = (seconds: number, bpm: number, rap = true, scenes = 0): number => beatPlan(seconds, bpm, rap, scenes).lines;

/** WHEN A TAKE FIRST MAKES A SOUND, in seconds: the first sixty-thousandths within 30 dB of its loudest. 0 when it never does. */
export function firstSound(x: Float32Array, sr: number): number {
  const HOP = Math.max(1, Math.round(sr * 0.02)), e: number[] = []; let peak = 0;
  for (let f = 0; f + HOP <= x.length; f += HOP) { let s = 0; for (let i = f; i < f + HOP; i++) s += x[i] * x[i]; e.push(s / HOP); if (s / HOP > peak) peak = s / HOP; }
  const floor = peak * 1e-3;
  for (let f = 0; f + 2 < e.length; f++) if (e[f] > floor && e[f + 1] > floor && e[f + 2] > floor) return Math.round((f * HOP / sr) * 1000) / 1000;
  return 0;
}
/** THE FIRST WORD COMES IN WITHIN THE FIRST BAR. A take can open with seconds of nothing (the fourth live song: its first word
 *  landed 3.7 s in, on a 20-second song whose voice then ran to the very end). Whole bars of that silence are taken off — whole
 *  bars, so every word stays on the beat it was sung to; half bars on a slow beat, whose bar is longer than a wait should be.
 *  `land`: where the first sound would fall in the song. Returns the seconds to bring the voice forward by. */
export function leadTrim(land: number, bpm: number): number {
  let unit = 240 / Math.min(220, Math.max(44, bpm)); if (unit > 2.4) unit /= 2;
  const n = Math.floor((land - 0.1) / unit);
  return n > 0 ? Math.round(n * unit * 1000) / 1000 : 0;
}

/** THE STRETCHES OF A TAKE THAT ARE SUNG: [start, end] in seconds, where it is within 30 dB of its loudest; a pause shorter than
 *  `gap` is part of the line around it. */
export function phrasesOf(x: Float32Array, sr: number, gap = 0.28): Array<[number, number]> {
  const HOP = Math.max(1, Math.round(sr * 0.02)), e: number[] = []; let peak = 0;
  for (let f = 0; f + HOP <= x.length; f += HOP) { let s = 0; for (let i = f; i < f + HOP; i++) s += x[i] * x[i]; e.push(s / HOP); if (s / HOP > peak) peak = s / HOP; }
  const floor = peak * 1e-3, out: Array<[number, number]> = []; let from = -1, last = -1;
  for (let f = 0; f < e.length; f++) {
    if (e[f] > floor) { if (from < 0) from = f; last = f; }
    else if (from >= 0 && (f - last) * HOP / sr >= gap) { out.push([from * HOP / sr, (last + 1) * HOP / sr]); from = -1; }
  }
  if (from >= 0) out.push([from * HOP / sr, (last + 1) * HOP / sr]);
  // (a click or a breath is not a line)
  return out.filter(([a, b]) => b - a >= 0.12).map(([a, b]) => [Math.round(a * 1000) / 1000, Math.round(b * 1000) / 1000]);
}
/** THE RESTS ARE TIGHTENED WHEN THE LAST LINE WOULD NOT FIT. Sung alone the singer rests between lines — on the pop walk a bar and
 *  and a half after every line, so four lines took 19.4 s and the last three words of a 20-second song were never heard. Half bars
 *  (two beats: `bar` here) are taken out of the longest rests, one at a time, until the last word is inside the song — two beats at
 *  a time, so every line still starts on a strong beat (those rests were shorter than a whole bar: nothing could have been taken);
 *  a breath (`breath` s) is always left; and nothing is touched when the take already fits.
 *  `bar`, `endBy` and the phrases are all in the take's own seconds. Returns the stretches to keep, in order ([] = leave it). */
export function tightenRests(phrases: Array<[number, number]>, bar: number, endBy: number, length: number, breath = 0.22): { keep: Array<[number, number]>; saved: number } {
  const none = { keep: [] as Array<[number, number]>, saved: 0 };
  if (phrases.length < 2 || !(bar > 0.4)) return none;
  // (what ends after the song does not count as its last line unless it starts inside it)
  const inside = phrases.filter(([a]) => a < endBy + bar * 8);
  let over = inside[inside.length - 1][1] - endBy;
  if (over <= 0) return none;
  const rest = inside.slice(0, -1).map(([, b], i) => inside[i + 1][0] - b), cutBars = rest.map(() => 0);
  while (over > 0) {
    let best = -1, room = 0;
    for (let i = 0; i < rest.length; i++) { const left = rest[i] - cutBars[i] * bar; if (left - bar >= breath && left > room) { room = left; best = i; } }
    if (best < 0) break;
    cutBars[best]++; over -= bar;
  }
  const saved = cutBars.reduce((p, q) => p + q, 0) * bar;
  if (!saved) return none;
  const keep: Array<[number, number]> = []; let from = 0;
  for (let i = 0; i < rest.length; i++) {
    if (!cutBars[i]) continue;
    const gone = cutBars[i] * bar, at = inside[i][1] + (rest[i] - gone) / 2;
    keep.push([Math.round(from * 1000) / 1000, Math.round(at * 1000) / 1000]); from = at + gone;
  }
  keep.push([Math.round(from * 1000) / 1000, Math.round(length * 1000) / 1000]);
  return { keep, saved: Math.round(saved * 1000) / 1000 };
}

/** HOW A TAKE IS LAID ON THE BEAT, all of it read off the two recordings: its tempo, how far it is slid to sit on the beat, the
 *  bars of opening silence taken off, the rests tightened — and `over`: how many seconds past the end of the song its last line
 *  would still run (0 = every word is in). The takes of one lyric differ by seconds (the pop walk: four lines in 20.7 s, then the
 *  same four in 26), so the takes are compared by it and the one that fits is the one used. */
export function fitPlan(vx: Float32Array, sr: number, beat: Tempo, total: number, loops: boolean): { vt: Tempo; ratio: number; slid: number; lead: number; shift: number; keep: Array<[number, number]>; saved: number; over: number } {
  const vt = tempoOf(vx, sr, beat.bpm), lay = layPlan(beat, vt), slid = loops ? layPlan({ bpm: beat.bpm, phase: 0 }, vt).shift : lay.shift;
  const lead = leadTrim(firstSound(vx, sr) / lay.ratio + slid, beat.bpm), shift = Math.round((slid - lead) * 1000) / 1000;
  const unit = (120 / beat.bpm) * lay.ratio, endBy = (total - 0.45 - shift) * lay.ratio, ph = phrasesOf(vx, sr);
  const tight = tightenRests(ph, unit, endBy, vx.length / sr);
  const inside = ph.filter(([a]) => a < endBy + unit * 8), last = inside.length ? inside[inside.length - 1][1] : 0;
  return { vt, ratio: lay.ratio, slid, lead, shift, keep: tight.keep, saved: tight.saved, over: Math.max(0, Math.round(((last - tight.saved - endBy) / lay.ratio) * 100) / 100) };
}

/** WHERE THE VOICE STOPS WHEN IT WOULD RUN PAST THE END: after its last finished line before `by` seconds — the last breath (a
 *  quiet tenth of a second) before it. null: the voice is already over by then, nothing is cut. */
export function lastBreak(x: Float32Array, sr: number, by: number): number | null {
  const HOP = 256, frames = Math.floor(x.length / HOP), db: number[] = []; let peak = -120;
  for (let f = 0; f < frames; f++) { let s = 0; for (let i = f * HOP; i < (f + 1) * HOP; i++) s += x[i] * x[i]; const v = 10 * Math.log10(1e-9 + s / HOP); db.push(v); if (v > peak) peak = v; }
  const quiet = (f: number) => db[f] < peak - 26, at = Math.min(frames - 1, Math.floor((by * sr) / HOP));
  let after = false; for (let f = at; f < frames; f++) if (!quiet(f)) { after = true; break; }
  if (!after) return null;
  const need = Math.ceil((0.1 * sr) / HOP); let run = 0;
  for (let f = at; f >= 0; f--) { run = quiet(f) ? run + 1 : 0; if (run >= need) return Math.round(((f + run / 2) * HOP / sr) * 1000) / 1000; }
  return by;
}
/** …and a break that lies seconds before the end is not taken: a song that loses its last six seconds of voice to end on a breath is
 *  worse than one whose last line goes out with the fade (heard on the second live one: cut at 13.9 s of 20). */
export const BREAK_REACH = 2.6;
/** …AND A LAST LINE THAT IS NEARLY ALL IN IS HEARD OUT. When the line that is being sung as the song ends runs only a little past
 *  it (its held last note) and most of it lies inside, stopping at the breath before it throws the whole line away — on the rock
 *  walk the hook, the very line the customer had just asked for. It stays, and goes out under the song's own fade.
 *  `a`, `b`: where that line starts and ends, in the song's seconds; `end`: where the song does. */
export const RIDE_OUT_TAIL = 1.6, RIDE_OUT_SHARE = 0.6;
export const ridesOut = (a: number, b: number, end: number): boolean => b > end && b - end <= RIDE_OUT_TAIL && b > a && (end - a) / (b - a) >= RIDE_OUT_SHARE;

/** A beat shorter than the song is played round: cut to whole bars from its first beat, so the join falls on a downbeat. */
export function loopPlan(beat: Tempo, beatSeconds: number, songSeconds: number): { loop: boolean; from: number; length: number } {
  if (songSeconds <= beatSeconds - 0.5) return { loop: false, from: 0, length: beatSeconds };
  const bar = 4 * 60 / beat.bpm, bars = Math.max(1, Math.floor((beatSeconds - beat.phase - 0.05) / bar));
  return { loop: true, from: beat.phase, length: Math.round(bars * bar * 1000) / 1000 };
}

/** WHO IS HEARD, AND NOTHING ELSE. The song's usual description names its band ("heavy distorted 808s, a knocking kick and a
 *  cracking snare…") — asked for with that, every live take came back with a backing (four of four, 2027-01-02), and a voice lifted off
 *  a backing keeps the backing's pace, not the beat's. So the voice alone is described as a voice alone: its sex, its colour, how it
 *  delivers. No instrument is named here, ever. */
const ALONE_VOICES: Record<string, (who: string) => string> = {
  rap: (w) => `A ${w}rapper with a deep, gritty voice: confident, loud, hard consonants, a tight rhythmic flow`,
  pop: (w) => `A ${w}pop singer with a bright, clear voice: catchy, sure of every note`,
  rock: (w) => `A ${w}rock singer with a raw, raspy voice, belting at full power`,
  rnb: (w) => `A ${w}R&B singer with a smooth, soulful voice: warm, close, with easy runs at the ends of lines`,
  country: (w) => `A ${w}country singer with a real Southern drawl: full chest voice, sung out strong, natural vibrato at the ends of lines, no autotune`,
  latin: (w) => `A ${w}reggaeton singer with a relaxed, melodic flow, half sung and half spoken in rhythm`,
  afro: (w) => `A ${w}Afropop singer from Lagos with a warm, melodic, laid-back voice`,
  kpop: (w) => `A ${w}K-Pop singer with a bright, polished voice: precise and full of energy`,
  desi: (w) => `A ${w}Bollywood playback singer with a strong, ornamented voice`,
  reggae: (w) => `A ${w}reggae singer with a relaxed, sunny voice, every phrase a touch late and easy`,
  arabic: (w) => `A ${w}Arabic pop singer with a passionate voice and long ornamented notes`,
  electronic: (w) => `A ${w}dance-pop singer with a clear, airy voice`,
};
export const aloneSinger = (genre: string, sex: "m" | "f" | null | undefined): string => (ALONE_VOICES[genre] || ALONE_VOICES.pop)(sex === "f" ? "female " : sex === "m" ? "male " : "");

/** What the engine is asked: the voice alone, at the beat's tempo and in its key, the words once through. */
export function voiceAsk(o: { genreLabel: string; rap: boolean; singer: string; bpm: number; key: string; seconds: number; lyrics: string }): string {
  // (a slow pulse is said as its double with a half-time feel — how the engine held 75 exactly, measured; a tempo and its double are one pulse)
  const time = o.bpm < 80 ? `${Math.round(o.bpm * 2)} bpm, half-time feel (${Math.round(o.bpm)} bpm head-nod)` : `${Math.round(o.bpm)} bpm`;
  const does = o.rap ? "rapping, one line per bar. Rapped from start to finish, never sung" : `singing${o.key ? ` in the key of ${o.key}` : ""}, every note held in tune`;
  return `A cappella ${o.rap ? "rap" : `${o.genreLabel} vocal`}, about ${Math.round(o.seconds)} seconds. Only one voice: absolutely no instruments, no drums, no beat, no bass, no music, no backing vocals, no reverb. ${o.singer.trim().replace(/\.?$/, ".")} Close to the microphone, a dry studio vocal booth recording, in strict metronome time at exactly ${time}, ${does}. The voice starts in the first second. The lyrics are performed ONCE: after the last line the voice stops and there is only silence to the end. No repeats, no ad-libs, no humming, no extra words.\n\nPerform exactly these lyrics, in this order, once through:\n\n${o.lyrics.trim()}`;
}
