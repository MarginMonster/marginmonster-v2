import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, statSync } from "node:fs";
import { ELEMENT_CAST_IDS, ELEMENT_FIGURE_IDS, FIGURE_ELEMENT_FILES, TURN_ANGLES, elementPictureArgs, turnFrameAt, turnFrameName } from "../app/lib/take-elements.ts";
import { PREVIEW_STOCK_CHARACTERS, STOCK_CHARACTERS } from "../app/lib/stock-characters.ts";

/* 2026-12-14 — the owner: "get custom creatures and avatars on there". Every stock creature and legend has an element set:
 * its portrait and three frames of its turnaround (TEST — stock roster only). */
const at = (p: string) => new URL(`../${p}`, import.meta.url);

test("every stock creature and legend has its four element pictures on disk", () => {
  const roster = [...STOCK_CHARACTERS, ...PREVIEW_STOCK_CHARACTERS].filter((a) => a.kind !== "cartoon").map((a) => a.id);
  assert.deepEqual([...ELEMENT_FIGURE_IDS].sort(), [...roster].sort());
  for (const id of ELEMENT_FIGURE_IDS) {
    assert.ok(!ELEMENT_CAST_IDS.includes(id), `${id} is not an actor`);
    for (const f of FIGURE_ELEMENT_FILES) {
      const p = at(`public/cast-elements/${id}/${f}`);
      assert.ok(existsSync(p) && statSync(p).size > 20_000, `${id}/${f}`);
    }
  }
});

test("the three angles are the turnaround's three-quarter views and profile; the pictures are the actors' size", () => {
  assert.deepEqual(TURN_ANGLES.map(([, d]) => turnFrameAt(60, d)), [8, 53, 15]);
  assert.equal(turnFrameAt(0, 45), 0);
  assert.equal(turnFrameAt(60, 360), 0);
  assert.equal(turnFrameName(8), "s08.webp");
  const portrait = elementPictureArgs("in.jpg", "out.jpg", "portrait").join(" ");
  assert.ok(portrait.includes("scale=1024:1272:force_original_aspect_ratio=increase,crop=1024:1272"));
  const turn = elementPictureArgs("s08.webp", "out.jpg", "turn").join(" ");
  assert.ok(turn.includes("color=c=0x7f7f7f:s=1024x1272") && turn.includes("overlay=(W-w)/2:(H-h)/2"));
});
