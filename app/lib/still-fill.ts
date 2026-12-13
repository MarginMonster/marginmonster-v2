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

/* ---- BLACK WEDGES AT A TAKE'S SIDES (2026-12-13, phone "The Hallway Light (3)": thin black wedges at the left and right
 * edges, every frame after ~1 s, both widening toward the bottom — not the dress's hand drift (its 35 px margin covers its
 * 25 px of travel; rendered over white it never shows an edge): the roll itself came back with them). Read off small grey
 * frames: a side's black run, row by row, that grows or shrinks steadily from nothing — a straight slanted edge, never a
 * dark wall's ragged shadow — is a wedge; the take is then enlarged just enough to push it out of the frame. ---- */
/** luma at or under this is the black a wedge is filled with (limited-range black is 16) */
export const WEDGE_BLACK = 24;
/** the most a take is enlarged to hide its wedges */
export const WEDGE_ZOOM_MAX = 1.1;
/** the widest a wedge is, as a share of the frame's width */
export const WEDGE_MOST = 0.08;
/** how far (pixels, RMS) its rows may stray from one straight line */
export const WEDGE_STRAIGHT = 1.2;
/** One grey frame (`w`×`h`, a byte a pixel): the widest wedge at its left or right side, in pixels — 0 when none. */
export function edgeWedge(px: Uint8Array, w: number, h: number): number {
  let best = 0;
  for (const side of [0, 1]) {
    const runs: number[] = [];
    for (let y = 0; y < h; y++) {
      let n = 0;
      while (n < w / 4 && px[y * w + (side ? w - 1 - n : n)] <= WEDGE_BLACK) n++;
      runs.push(n);
    }
    const top = runs.slice(0, Math.ceil(h * 0.1)), bot = runs.slice(-Math.ceil(h * 0.1));
    const most = Math.max(...runs);
    // (a wedge is NARROW — a few hundredths of the width; a dark wall or a vignette's corner is wider)
    if (most < 3 || most > w * WEDGE_MOST) continue;
    // (from nothing at one end; steady: rows that step back against the slope are few and small)
    const grows = Math.min(...top) <= 1 && Math.max(...bot) === most, shrinks = Math.min(...bot) <= 1 && Math.max(...top) === most;
    if (!grows && !shrinks) continue;
    let against = 0;
    for (let y = 1; y < h; y++) { const d = runs[y] - runs[y - 1]; if ((grows ? -d : d) > 1) against++; }
    if (against > h * 0.05) continue;
    // (…and STRAIGHT: the rows it is in lie on one line, as a rotated edge does — never a curved shadow)
    const ys = runs.map((r, y) => [y, r] as const).filter(([, r]) => r > 0);
    const mx = ys.reduce((s, [y]) => s + y, 0) / ys.length, my = ys.reduce((s, [, r]) => s + r, 0) / ys.length;
    const sxy = ys.reduce((s, [y, r]) => s + (y - mx) * (r - my), 0), sxx = ys.reduce((s, [y]) => s + (y - mx) ** 2, 0) || 1;
    const k = sxy / sxx, rms = Math.sqrt(ys.reduce((s, [y, r]) => s + (r - (my + k * (y - mx))) ** 2, 0) / ys.length);
    if (rms <= WEDGE_STRAIGHT) best = Math.max(best, most);
  }
  return best;
}
/** The zoom that hides the wedges found (widest, in pixels of a frame `w` wide) — 1 when fewer than two frames had one. */
export function wedgeZoom(widths: ReadonlyArray<number>, w: number): number {
  const hit = widths.filter((x) => x > 0);
  if (hit.length < 2) return 1;
  return Math.min(WEDGE_ZOOM_MAX, Math.round((1 + (2 * (Math.max(...hit) + 1)) / w + 0.01) * 1000) / 1000);
}
