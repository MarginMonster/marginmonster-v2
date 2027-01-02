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

/** IS IT A VOICE ALONE? Asked for with no backing, the engine sends one about half the time (measured, 2027-01-02). A lone voice falls
 *  silent between its lines and has almost nothing under 90 Hz; a song does neither. */
export function aloneVoice(x: Float32Array, sr: number): { alone: boolean; quiet: number; low: number } {
  const HOP = 512, frames = Math.floor(x.length / HOP), e: number[] = [];
  const a = Math.exp(-2 * Math.PI * 90 / sr); let y = 0, lowE = 0, allE = 0;
  for (let f = 0; f < frames; f++) { let s = 0; for (let i = f * HOP; i < (f + 1) * HOP; i++) { const v = x[i]; s += v * v; y = (1 - a) * v + a * y; lowE += y * y; allE += v * v; } e.push(10 * Math.log10(1e-9 + s / HOP)); }
  e.sort((p, q) => p - q);
  const quiet = e[Math.floor(frames * 0.1)] ?? 0, low = allE ? lowE / allE : 1;
  // (measured on eight takes, 2027-01-02: voices alone sat at low .04-.06 and quiet -41 to -53 dB; takes with a backing at low .19-.55)
  return { alone: quiet <= -38 && low < 0.14, quiet: Math.round(quiet * 10) / 10, low: Math.round(low * 1000) / 1000 };
}

const NOTES = ["C", "C sharp", "D", "E flat", "E", "F", "F sharp", "G", "A flat", "A", "B flat", "B"];
const MAJOR = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88], MINOR = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
/** The key a recording is in, as a singer is told it ("A minor"), and how sure that is (0–1). Each note's strength across four octaves,
 *  matched to the shape of every major and minor key. Unsure (a beat of drums and little else) → "" and the singer is told no key. */
const SPREAD_MIN = 0.75; // (measured 2027-01-02: noise .55, real beats .93–1.92)
export function keyOf(x: Float32Array, sr: number): { key: string; sure: number; /** how far the strongest note stands over the weakest */ spread: number } {
  const chroma = new Array(12).fill(0), N = Math.min(x.length, sr * 30);
  for (let midi = 36; midi < 84; midi++) {
    const w = 2 * Math.PI * 440 * Math.pow(2, (midi - 69) / 12) / sr, c = 2 * Math.cos(w); let s1 = 0, s2 = 0, pow = 0;
    // (in two-second stretches, so a note held once does not outweigh the song)
    const B = sr * 2;
    for (let i = 0; i < N; i++) { const s0 = x[i] + c * s1 - s2; s2 = s1; s1 = s0; if ((i + 1) % B === 0) { pow += Math.sqrt(Math.max(0, s1 * s1 + s2 * s2 - c * s1 * s2)); s1 = 0; s2 = 0; } }
    chroma[midi % 12] += pow;
  }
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
export const beatLineSeconds = (bpm: number): number => { let bar = 240 / Math.min(220, Math.max(44, bpm)); while (bar < 2.3) bar *= 2; while (bar >= 4.6) bar /= 2; return bar; };
/** HOW MANY LINES A SONG OF THIS LENGTH HOLDS ON THAT BEAT — the words are written to the beat, so every one of them is sung. */
export const beatLines = (seconds: number, bpm: number): number => Math.max(2, Math.floor((Math.max(6, seconds) - 0.4) / beatLineSeconds(bpm)));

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

/** A beat shorter than the song is played round: cut to whole bars from its first beat, so the join falls on a downbeat. */
export function loopPlan(beat: Tempo, beatSeconds: number, songSeconds: number): { loop: boolean; from: number; length: number } {
  if (songSeconds <= beatSeconds - 0.5) return { loop: false, from: 0, length: beatSeconds };
  const bar = 4 * 60 / beat.bpm, bars = Math.max(1, Math.floor((beatSeconds - beat.phase - 0.05) / bar));
  return { loop: true, from: beat.phase, length: Math.round(bars * bar * 1000) / 1000 };
}

/** What the engine is asked: the voice alone, at the beat's tempo and in its key, the words once through. */
export function voiceAsk(o: { genreLabel: string; rap: boolean; singer: string; bpm: number; key: string; seconds: number; lyrics: string }): string {
  // (a slow pulse is said as its double with a half-time feel — how the engine held 75 exactly, measured; a tempo and its double are one pulse)
  const time = o.bpm < 80 ? `${Math.round(o.bpm * 2)} bpm, half-time feel (${Math.round(o.bpm)} bpm head-nod)` : `${Math.round(o.bpm)} bpm`;
  const does = o.rap ? "rapping, one line per bar. Rapped from start to finish, never sung" : `singing${o.key ? ` in the key of ${o.key}` : ""}, every note held in tune`;
  return `A cappella ${o.rap ? "rap" : `${o.genreLabel} vocal`}, about ${Math.round(o.seconds)} seconds. Only one voice: absolutely no instruments, no drums, no beat, no bass, no music, no backing vocals, no reverb. ${o.singer.trim().replace(/\.?$/, ".")} Close to the microphone, a dry studio vocal booth recording, in strict metronome time at exactly ${time}, ${does}. The voice starts in the first second.\n\nPerform exactly these lyrics, in this order, once through:\n\n${o.lyrics.trim()}`;
}
