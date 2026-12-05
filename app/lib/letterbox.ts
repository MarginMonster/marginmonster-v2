// Is a picture letterboxed? — pure, so it is unit-tested (tests/letterbox.test.ts).
//
// An image model asked for a "cinematic" frame sometimes hands back the picture with black bars baked
// in (seen 2026-11-17: a 1344×768 master with 66 px of black above and 68 px below). A film seeded from
// that frame carries the bars through every shot. ffmpeg's `cropdetect` says where the picture really
// is; this decides whether that is a letterbox worth cropping — and refuses to "fix" a frame that is
// merely dark along one edge (a night window, a doorway), which is not a bar.

export type CropBox = { w: number; h: number; x: number; y: number };

/** The last `crop=w:h:x:y` ffmpeg's cropdetect printed, and the frame size from the input stream line. */
export function parseCropdetect(stderr: string): { frame: { w: number; h: number }; crop: CropBox } | null {
  const size = /Stream #0:0[^\n]*?\b(\d{3,5})x(\d{3,5})\b/.exec(stderr || "");
  const all = [...(stderr || "").matchAll(/crop=(\d+):(\d+):(\d+):(\d+)/g)];
  const m = all[all.length - 1];
  if (!size || !m) return null;
  return { frame: { w: +size[1], h: +size[2] }, crop: { w: +m[1], h: +m[2], x: +m[3], y: +m[4] } };
}

/** The crop to apply, or null when the frame is not letterboxed / pillarboxed. Bars must be on BOTH
 *  sides of the picture, of about the same size, and together take 6–35 % of that dimension. */
export function letterboxCrop(frame: { w: number; h: number }, crop: CropBox): CropBox | null {
  const pair = (a: number, b: number, total: number) => {
    const sum = a + b;
    if (sum < total * 0.06 || sum > total * 0.35) return false;
    if (a < total * 0.02 || b < total * 0.02) return false; // one-sided darkness is not a bar
    return Math.abs(a - b) <= Math.max(8, 0.35 * Math.max(a, b));
  };
  const top = crop.y, bottom = frame.h - crop.h - crop.y;
  const left = crop.x, right = frame.w - crop.w - crop.x;
  if ([top, bottom, left, right].some((v) => v < 0)) return null;
  const letter = pair(top, bottom, frame.h);
  const pillar = pair(left, right, frame.w);
  if (!letter && !pillar) return null;
  // take off only the bars that qualified; leave the other dimension whole
  return {
    w: pillar ? crop.w : frame.w, x: pillar ? crop.x : 0,
    h: letter ? crop.h : frame.h, y: letter ? crop.y : 0,
  };
}

/* THIN BLACK BARS ARE BARS TOO (the eleventh film, "The Woman Who Wouldn't Blink", 2026-12-05). Both of its place pictures came
 * back with PURE black along the top and the bottom — 24 px of 1,536 on the station, 22 on room nine: 1.4–1.6 % each — and
 * `letterboxCrop` takes only bars of 2 % each and 6 % together (below that, a merely dark edge would be cut). Every picture grown
 * from those two carried a 14–16 px bar at 1080p and every other shot had none, so the top edge popped at six cuts.
 * A thin bar is told from a dark edge by being PURE black: the engine's first `cropdetect` runs at limit=24, where a dark room
 * is eaten unevenly (room nine: 24 px off the top, 80 off the bottom); a second pass at THIN_BARS_LIMIT sees only true black
 * (`crop=2752:1492:0:22` — 22 and 22). `thinBarsCrop` is asked of THAT pass's box. */

/** THE SWITCH: ACTED_THIN_BARS=off — only bars of 2 % and more are cut, as before. */
export const thinBarsOn = (env: Record<string, string | undefined> = typeof process !== "undefined" ? process.env : {}): boolean => String(env.ACTED_THIN_BARS || "").trim().toLowerCase() !== "off";
/** cropdetect's `limit` for the second pass: what counts as black (of 255) — pure black only */
export const THIN_BARS_LIMIT = 3;
/** a thin bar is at least this share of the height (under it, a rounding line), and under `letterboxCrop`'s own least */
export const THIN_BAR_MIN = 0.004;
export const THIN_BAR_MAX = 0.02;
/** The crop for THIN pure-black bars along the top and the bottom, or null. Asked of a `cropdetect` box made at THIN_BARS_LIMIT.
 *  Both bars there, each THIN_BAR_MIN–THIN_BAR_MAX of the height, about the same size (within 4 px or a quarter), and the whole
 *  WIDTH kept by that pass (a box cut at a side is no clean letterbox: a dark wall, a doorway). Sides are never cut here. */
export function thinBarsCrop(frame: { w: number; h: number }, crop: CropBox): CropBox | null {
  if (!(frame.w > 0) || !(frame.h > 0)) return null;
  const top = crop.y, bottom = frame.h - crop.h - crop.y;
  const left = crop.x, right = frame.w - crop.w - crop.x;
  if ([top, bottom, left, right].some((v) => !(v >= 0))) return null;
  if (left !== 0 || right !== 0) return null;
  const lo = frame.h * THIN_BAR_MIN, hi = frame.h * THIN_BAR_MAX;
  if (top < lo || bottom < lo || top >= hi || bottom >= hi) return null;
  if (Math.abs(top - bottom) > Math.max(4, 0.25 * Math.max(top, bottom))) return null;
  return { w: frame.w, x: 0, h: crop.h, y: crop.y };
}
