/* THIN BLACK BARS ARE BARS TOO (ACTED_THIN_BARS) — the eleventh film, "The Woman Who Wouldn't Blink" (2026-12-05).
 *
 * Both of its place pictures (2,752 × 1,536) came back with pure black along the top and the bottom — 24 + 24 px on the station,
 * 22 + 22 on room nine, 1.4–1.6 % each — under what `letterboxCrop` takes (2 % each, 6 % together). Everything grown from them
 * carried a 14–16 px bar at 1080p and the other shots had none: the top edge popped at six cuts. The boxes below are ffmpeg's
 * own, measured on those two pictures with `cropdetect=limit=3` (pure black); with the engine's first pass (limit=24) the dark
 * room is eaten unevenly, which is why that pass is not loosened and a second, pure-black one is asked. Pure. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { THIN_BARS_LIMIT, THIN_BAR_MAX, THIN_BAR_MIN, letterboxCrop, thinBarsCrop, thinBarsOn } from "../app/lib/letterbox.ts";

const FRAME = { w: 2752, h: 1536 };

test("the switch: ACTED_THIN_BARS on unless off; the second pass counts only pure black", () => {
  assert.equal(thinBarsOn({}), true);
  assert.equal(thinBarsOn({ ACTED_THIN_BARS: "off" }), false);
  assert.equal(thinBarsOn({ ACTED_THIN_BARS: " OFF " }), false);
  assert.equal(THIN_BARS_LIMIT, 3);
  assert.equal(THIN_BAR_MIN, 0.004);
  assert.equal(THIN_BAR_MAX, 0.02);
});

test("the eleventh film's two place pictures: cut to the picture, the whole width kept", () => {
  // the station: crop=2752:1488:0:24 → 24 px on top, 24 underneath
  assert.deepEqual(thinBarsCrop(FRAME, { w: 2752, h: 1488, x: 0, y: 24 }), { w: 2752, x: 0, h: 1488, y: 24 });
  // room nine: crop=2752:1492:0:22 → 22 and 22
  assert.deepEqual(thinBarsCrop(FRAME, { w: 2752, h: 1492, x: 0, y: 22 }), { w: 2752, x: 0, h: 1492, y: 22 });
  // …which the old rule leaves alone (why they were in the film)
  assert.equal(letterboxCrop(FRAME, { w: 2752, h: 1488, x: 0, y: 24 }), null);
  assert.equal(letterboxCrop(FRAME, { w: 2752, h: 1492, x: 0, y: 22 }), null);
});

test("left alone: no bars, one dark edge, unequal edges, a rounding line, a box cut at a side, bars the old rule takes", () => {
  // room nine's first picture had none: crop=2752:1536:0:0
  assert.equal(thinBarsCrop(FRAME, { w: 2752, h: 1536, x: 0, y: 0 }), null);
  // a night sky: 24 px of pure black along the top only
  assert.equal(thinBarsCrop(FRAME, { w: 2752, h: 1512, x: 0, y: 24 }), null);
  // …or along the bottom only
  assert.equal(thinBarsCrop(FRAME, { w: 2752, h: 1512, x: 0, y: 0 }), null);
  // unequal: 24 on top, 60 underneath (a dark floor is no bar) — and 12 against 24
  assert.equal(thinBarsCrop(FRAME, { w: 2752, h: 1452, x: 0, y: 24 }), null);
  assert.equal(thinBarsCrop(FRAME, { w: 2752, h: 1500, x: 0, y: 12 }), null);
  // 4 px each (under 0.4 % of 1,536 = 6.1 px): a rounding line
  assert.equal(thinBarsCrop(FRAME, { w: 2752, h: 1528, x: 0, y: 4 }), null);
  // the same bars, but the pass also cut a side (a dark wall): no clean letterbox
  assert.equal(thinBarsCrop(FRAME, { w: 2702, h: 1488, x: 0, y: 24 }), null);
  assert.equal(thinBarsCrop(FRAME, { w: 2740, h: 1488, x: 12, y: 24 }), null);
  // 2 % and more each is the old rule's (40 + 40 of 1,536 = 5.2 % together is under ITS floor too, and stays as it is)
  assert.equal(thinBarsCrop(FRAME, { w: 2752, h: 1456, x: 0, y: 40 }), null);
  assert.equal(thinBarsCrop(FRAME, { w: 2752, h: 1352, x: 0, y: 92 }), null);
  assert.deepEqual(letterboxCrop(FRAME, { w: 2752, h: 1352, x: 0, y: 92 }), { w: 2752, x: 0, h: 1352, y: 92 });
  // a box that cannot be: negative bars, an empty frame
  assert.equal(thinBarsCrop(FRAME, { w: 2752, h: 1600, x: 0, y: 0 }), null);
  assert.equal(thinBarsCrop({ w: 0, h: 0 }, { w: 0, h: 0, x: 0, y: 0 }), null);
});

test("equal within 4 px or a quarter, at any size: a 1080p frame's 8 + 8 and 8 + 10; a 768-high master's 5 + 6", () => {
  assert.deepEqual(thinBarsCrop({ w: 1920, h: 1080 }, { w: 1920, h: 1064, x: 0, y: 8 }), { w: 1920, x: 0, h: 1064, y: 8 });
  assert.deepEqual(thinBarsCrop({ w: 1920, h: 1080 }, { w: 1920, h: 1062, x: 0, y: 8 }), { w: 1920, x: 0, h: 1062, y: 8 });
  assert.deepEqual(thinBarsCrop({ w: 1344, h: 768 }, { w: 1344, h: 757, x: 0, y: 5 }), { w: 1344, x: 0, h: 757, y: 5 });
  // 8 on top, 20 underneath at 1080p: not a pair
  assert.equal(thinBarsCrop({ w: 1920, h: 1080 }, { w: 1920, h: 1052, x: 0, y: 8 }), null);
});
