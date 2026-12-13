/* EVERY STILL FILLS THE TAKE'S OWN SHAPE (2026-12-13, "The Hallway Light (2)": the footage sat narrower than the phone's
 * upright screen). A drawn picture is cut to the take's exact shape — crop to fill, from the middle, never a border added —
 * on the first draw and every redraw, every camera; flat black bars a picture model drew into it are cut off first.
 * The plain geometry is here, where it is tested; take.server.ts → fillStill runs it. */

export type Box = { w: number; h: number; x: number; y: number };

/** "9:16" → 0.5625 (w / h); null for anything else */
export function aspectOf(aspect: unknown): number | null {
  const m = /^(\d+(?:\.\d+)?):(\d+(?:\.\d+)?)$/.exec(String(aspect ?? "").trim());
  if (!m) return null;
  const r = Number(m[1]) / Number(m[2]);
  return Number.isFinite(r) && r > 0 ? r : null;
}

/** bars are cut only when they are real: at least 2% of that side in all, alike on both edges */
export const STILL_BAR_MIN = 0.02;
/** …and at most 40% of it: more than that is a dark picture the detector ate into, not bars */
export const STILL_BAR_MAX = 0.4;
/** a picture this close to the shape is left as it is (a pixel or two of rounding) */
export const STILL_SHAPE_SLACK = 0.004;

const even = (n: number) => Math.max(2, Math.floor(n / 2) * 2);

/** The box to cut a w×h picture to: inside `bars` (what cropdetect found holding the picture, if it found flat bars),
 *  then the largest box of exactly `aspect` centred in that. null: nothing to cut. */
export function fillBox(w: number, h: number, aspect: unknown, bars?: Box | null): Box | null {
  const r = aspectOf(aspect);
  if (!r || !(w > 0) || !(h > 0)) return null;
  // inside the bars only when they are real bars on the edges (not a dark corner the detector nibbled)
  let area: Box = { w, h, x: 0, y: 0 };
  if (bars && bars.w > 0 && bars.h > 0) {
    // (bars are a PAIR, both sides alike — a picture's own dark floor or one dark wall is not: the 2K corridor stills of
    //  2026-12-13 read "black" along one edge only, and were left whole)
    const pair = (a: number, b: number, side: number) => Math.min(a, b) >= side * STILL_BAR_MIN / 2 && Math.min(a, b) >= Math.max(a, b) * 0.5;
    const sides = pair(bars.x, w - bars.x - bars.w, w), ends = pair(bars.y, h - bars.y - bars.h, h);
    const cutW = sides ? (w - bars.w) / w : 0, cutH = ends ? (h - bars.h) / h : 0;
    if ((cutW >= STILL_BAR_MIN || cutH >= STILL_BAR_MIN) && cutW <= STILL_BAR_MAX && cutH <= STILL_BAR_MAX) {
      area = { w: cutW >= STILL_BAR_MIN ? bars.w : w, h: cutH >= STILL_BAR_MIN ? bars.h : h, x: cutW >= STILL_BAR_MIN ? bars.x : 0, y: cutH >= STILL_BAR_MIN ? bars.y : 0 };
    }
  }
  const now = area.w / area.h;
  let cw = area.w, ch = area.h;
  if (now > r * (1 + STILL_SHAPE_SLACK)) cw = area.h * r;
  else if (now < r * (1 - STILL_SHAPE_SLACK)) ch = area.w / r;
  const box = { w: even(cw), h: even(ch), x: 0, y: 0 };
  box.x = Math.max(0, Math.round(area.x + (area.w - box.w) / 2));
  box.y = Math.max(0, Math.round(area.y + (area.h - box.h) / 2));
  if (box.w >= w - 1 && box.h >= h - 1) return null;
  return box;
}

/** cropdetect's last "crop=w:h:x:y" in ffmpeg's words; null if none */
export function readCropDetect(err: string): Box | null {
  const all = [...String(err || "").matchAll(/crop=(\d+):(\d+):(\d+):(\d+)/g)];
  const m = all[all.length - 1];
  return m ? { w: Number(m[1]), h: Number(m[2]), x: Number(m[3]), y: Number(m[4]) } : null;
}
