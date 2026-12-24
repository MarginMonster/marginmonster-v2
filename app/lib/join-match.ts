/* TWO TAKES THAT ARE ONE SHOT (2026-12-24 — the owner, of his one-minute film "Rule Nine Is Open": "I did notice the 30 second transition in that though …
 * It wasn't really noticeable but it's definitely a little bit"). Measured there: the second take came back 3 levels brighter than the frame it goes
 * on from, and its room 10 dB quieter. The take is matched to the one before it, in light, colour and room sound, and let go of slowly. */
export type Yuv = { y: number; u: number; v: number };
export const JOIN_EASE_SECONDS = 3;
const mean = (xs: ReadonlyArray<number>): number => xs.reduce((a, b) => a + b, 0) / (xs.length || 1);

/** signalstats' averages, one per frame */
export function yuvIn(stderr: string): Yuv[] {
  const of = (k: string): number[] => [...String(stderr || "").matchAll(new RegExp(`signalstats\\.${k}=([\\d.]+)`, "g"))].map((m) => Number(m[1]));
  const y = of("YAVG"), u = of("UAVG"), v = of("VAVG");
  return y.map((q, i) => ({ y: q, u: u[i] ?? 128, v: v[i] ?? 128 }));
}
/** how far the new take is from the frames it goes on from; null: nothing to put right, or so far that it is another picture */
export function lightGap(before: ReadonlyArray<Yuv>, after: ReadonlyArray<Yuv>): Yuv | null {
  if (!before.length || !after.length) return null;
  const d = { y: mean(before.map((f) => f.y)) - mean(after.map((f) => f.y)), u: mean(before.map((f) => f.u)) - mean(after.map((f) => f.u)), v: mean(before.map((f) => f.v)) - mean(after.map((f) => f.v)) };
  if (Math.abs(d.y) > 14 || Math.abs(d.u) > 8 || Math.abs(d.v) > 8) return null;
  return Math.abs(d.y) < 0.5 && Math.abs(d.u) < 0.4 && Math.abs(d.v) < 0.4 ? null : d;
}
/** the matched picture first, then slowly the take's own */
export function lightFilter(d: Yuv, fps: number): string {
  const n = (x: number): string => `${x < 0 ? "-" : "+"}${Math.abs(x).toFixed(2)}`;
  return `[0:v]fps=${fps},settb=AVTB,format=yuv420p,split[a][b];[a]lutyuv=y='clip(val${n(d.y)},0,255)':u='clip(val${n(d.u)},0,255)':v='clip(val${n(d.v)},0,255)'[c];[c][b]xfade=transition=fade:duration=${JOIN_EASE_SECONDS}:offset=0[v]`;
}
/** the room: the quiet parts of a stretch of sound, in dB (tenth-of-a-second pieces, the quietest fifth of them) */
export function roomLevel(pcm: Float32Array, rate: number): number {
  const n = Math.max(1, Math.round(rate / 10)), db: number[] = [];
  for (let i = 0; i + n <= pcm.length; i += n) { let s = 0; for (let k = 0; k < n; k++) s += pcm[i + k] * pcm[i + k]; db.push(10 * Math.log10(s / n + 1e-10)); }
  db.sort((a, b) => a - b);
  return db.length ? mean(db.slice(0, Math.max(1, Math.round(db.length / 5)))) : -100;
}
/** where the quietest second of it begins */
export function quietAt(pcm: Float32Array, rate: number, secs: number): number {
  const w = Math.round(rate * secs), step = Math.round(rate / 20); let best = 0, low = Infinity;
  for (let i = 0; i + w <= pcm.length; i += step) { let s = 0; for (let k = 0; k < w; k += 4) s += pcm[i + k] * pcm[i + k]; if (s < low) { low = s; best = i; } }
  return best / rate;
}
/** the room before carried on under the new take, only when the new one is plainly quieter, and gone after eight seconds */
export const roomFilter = (at: number, secs: number): string =>
  `[1:a]atrim=${at.toFixed(2)}:${(at + secs).toFixed(2)},asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=stereo,asplit[r1][r2];[r2]areverse[r3];[r1][r3]concat=n=2:v=0:a=1,aloop=loop=20:size=${Math.round(secs * 2 * 48000)},atrim=0:8,afade=t=out:st=2:d=6[room];[0:a]aresample=48000,aformat=channel_layouts=stereo[own];[own][room]amix=inputs=2:duration=first:normalize=0[a]`;
