/* THE CUT EDITOR's rules (web.cut.$id.tsx — the owner, 2026-12-26: "an actual video editor system… splits… so simple
 * that it's fun"). A video is a row of PIECES of itself: each piece is a stretch of the source [a, b), played at a
 * speed, heard or muted, and either cut straight to the next piece or BLENDED into it. Nothing here touches a file:
 * the page uses these to draw and to check, the worker (video-edit.server.ts → "cut") to plan its ffmpeg steps. */

export type CutPiece = { a: number; b: number; speed?: number; mute?: boolean; /** melts into the NEXT piece */ blend?: boolean };

export const CUT_MAX_PIECES = 60;
/** the shortest piece worth keeping: under this a split is a slip of the thumb */
export const CUT_MIN_S = 0.3;
/** how long two pieces overlap when they are blended */
export const BLEND_S = 0.3;
export const CUT_SPEEDS = [0.5, 1, 1.5, 2] as const;
/** the longest video the editor opens (its picture strip is one image) */
export const CUT_MAX_SOURCE_S = 300;

const r3 = (n: number) => Math.round(n * 1000) / 1000;
export const speedOf = (p: CutPiece): number => ((CUT_SPEEDS as readonly number[]).includes(Number(p.speed)) ? Number(p.speed) : 1);
/** a piece's length on screen (its stretch of the source, at its speed) */
export const pieceSeconds = (p: CutPiece): number => (p.b - p.a) / speedOf(p);
/** can this piece melt into the next? Both sides need room for the overlap and something left over. */
export function canBlend(p: CutPiece, next: CutPiece | undefined): boolean {
  return !!next && pieceSeconds(p) >= BLEND_S * 2 + 0.2 && pieceSeconds(next) >= BLEND_S * 2 + 0.2;
}
/** the finished cut's length: every piece, less the overlap of each blend */
export function cutSeconds(pieces: CutPiece[]): number {
  return r3(pieces.reduce((n, p, i) => n + pieceSeconds(p) - (p.blend && canBlend(p, pieces[i + 1]) ? BLEND_S : 0), 0));
}

/** What the page sent, made safe: numbers, inside the source, long enough, a known speed. An error is words for the maker. */
export function cleanEdl(raw: unknown, dur: number): CutPiece[] | { error: string } {
  let list: unknown = raw;
  if (typeof raw === "string") { try { list = JSON.parse(raw); } catch { return { error: "That cut could not be read. Try again." }; } }
  if (!Array.isArray(list) || !list.length) return { error: "Keep at least one piece." };
  if (list.length > CUT_MAX_PIECES) return { error: `That is more than ${CUT_MAX_PIECES} pieces. Delete a few.` };
  if (!(dur > 0)) return { error: "That video could not be measured." };
  const out: CutPiece[] = [];
  for (const x of list as Array<Record<string, unknown>>) {
    const a = Math.max(0, Number(x?.a)), b = Math.min(dur, Number(x?.b));
    if (!Number.isFinite(a) || !Number.isFinite(b)) return { error: "That cut could not be read. Try again." };
    if (b - a < CUT_MIN_S - 0.001) continue; // a sliver: dropped, never an error
    const p: CutPiece = { a: r3(a), b: r3(b) };
    const s = Number(x?.speed);
    if ((CUT_SPEEDS as readonly number[]).includes(s) && s !== 1) p.speed = s;
    if (x?.mute === true) p.mute = true;
    if (x?.blend === true) p.blend = true;
    out.push(p);
  }
  if (!out.length) return { error: "Keep at least one piece." };
  out.forEach((p, i) => { if (p.blend && !canBlend(p, out[i + 1])) delete p.blend; });
  return out;
}

/** Has anything been changed? One whole, plain piece is the video as it was: saving it would be a copy for nothing. */
export function isUntouched(pieces: CutPiece[], dur: number): boolean {
  let at = 0;
  for (const p of pieces) { if (Math.abs(p.a - at) > 0.05 || speedOf(p) !== 1 || p.mute || p.blend) return false; at = p.b; }
  return Math.abs(at - dur) <= 0.05;
}

/** The video's first pieces: its own cuts (scene changes), slivers folded into their neighbour. */
export function piecesFromCuts(cuts: number[], dur: number, min = 0.6): CutPiece[] {
  const marks = [0];
  for (const c of [...cuts].sort((x, y) => x - y)) if (c - marks[marks.length - 1] >= min && dur - c >= min) marks.push(r3(c));
  marks.push(r3(dur));
  const out: CutPiece[] = [];
  for (let i = 0; i < marks.length - 1 && out.length < CUT_MAX_PIECES; i++) out.push({ a: marks[i], b: marks[i + 1] });
  if (out.length) out[out.length - 1].b = r3(dur);
  return out;
}

/* ── SOUND: `levels` is the video's loudness, one number 0..1 for every LEVEL_STEP seconds ── */
export const LEVEL_STEP = 0.1;
/** under this a moment counts as quiet (nobody talking) */
export const QUIET = 0.16;
export const levelAt = (levels: number[], t: number): number => levels[Math.max(0, Math.min(levels.length - 1, Math.round(t / LEVEL_STEP)))] || 0;
/** The CLEAN PLACES TO CUT: the middle of every quiet stretch of at least `min` seconds. */
export function cleanSpots(levels: number[], min = 0.4): number[] {
  const out: number[] = [];
  let from = -1;
  for (let i = 0; i <= levels.length; i++) {
    const quiet = i < levels.length && levels[i] < QUIET;
    if (quiet && from < 0) from = i;
    if (!quiet && from >= 0) {
      const a = from * LEVEL_STEP, b = i * LEVEL_STEP;
      if (b - a >= min && from > 0 && i < levels.length) out.push(r3((a + b) / 2));
      from = -1;
    }
  }
  return out;
}
export type JoinKind = "smooth" | "bumpy" | "blend";
/** WHY a join is bumpy, as a key the page puts into words */
export type JoinWhy = "" | "jump" | "talk";
/** How two neighbouring pieces meet. Bumpy = something was taken out between them (the picture jumps), or the cut
 *  lands while somebody is talking. Blended is the maker's own fix. With no sound to read, a plain cut is smooth. */
export function joinOf(p: CutPiece, next: CutPiece, levels: number[]): { kind: JoinKind; why: JoinWhy } {
  if (p.blend && canBlend(p, next)) return { kind: "blend", why: "" };
  if (Math.abs(p.b - next.a) > 0.05) return { kind: "bumpy", why: "jump" };
  if (levels.length && !p.mute && !next.mute && levelAt(levels, p.b - LEVEL_STEP) >= QUIET * 1.6 && levelAt(levels, p.b + LEVEL_STEP) >= QUIET * 1.6) return { kind: "bumpy", why: "talk" };
  return { kind: "smooth", why: "" };
}

/* ── THE WORKER'S PLAN: the cut as steps one ffmpeg run each can do, in order ── */
export type CutPart = { a: number; b: number; speed: number; mute: boolean };
export type CutStep = { kind: "part"; part: CutPart } | { kind: "blend"; tail: CutPart; head: CutPart };
/** Each piece becomes a PART; a blend becomes the end of one piece melted with the start of the next, and those
 *  two stretches come off the parts on either side, so no moment is shown twice. */
export function cutPlan(pieces: CutPiece[]): CutStep[] {
  const steps: CutStep[] = [];
  pieces.forEach((p, i) => {
    const s = speedOf(p), mute = !!p.mute;
    const blendIn = i > 0 && !!pieces[i - 1].blend && canBlend(pieces[i - 1], p);
    const blendOut = !!p.blend && canBlend(p, pieces[i + 1]);
    const a = r3(p.a + (blendIn ? BLEND_S * s : 0)), b = r3(p.b - (blendOut ? BLEND_S * s : 0));
    steps.push({ kind: "part", part: { a, b, speed: s, mute } });
    if (blendOut) {
      const n = pieces[i + 1], ns = speedOf(n);
      steps.push({ kind: "blend", tail: { a: b, b: r3(p.b), speed: s, mute }, head: { a: r3(n.a), b: r3(n.a + BLEND_S * ns), speed: ns, mute: !!n.mute } });
    }
  });
  return steps;
}
/** atempo takes 0.5–2 a filter; our speeds sit inside that, so one is enough */
export const partAudioFilter = (p: CutPart): string => [p.speed !== 1 ? `atempo=${p.speed}` : "", p.mute ? "volume=0" : "", "aresample=44100", "aformat=channel_layouts=stereo"].filter(Boolean).join(",");
export const partVideoFilter = (p: CutPart, fps: number): string => [p.speed !== 1 ? `setpts=PTS/${p.speed}` : "", `fps=${fps}`, "format=yuv420p", "setsar=1"].filter(Boolean).join(",");
