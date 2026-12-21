// The narrated short picture prompt keeps two rules (2026-12-21, his yes on the before/after draw): outside stays outside,
// a cast creature mostly hidden. LEAN_HIDE=off takes them out.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
test("the short picture prompt carries the inside/outside and mostly-hidden sentences", () => {
  const src = fs.readFileSync("app/lib/narrated-story.server.ts", "utf8");
  assert.ok(src.includes("whoever is outside is seen through the glass or the gap, never in the room."));
  assert.ok(src.includes("is mostly hidden — in darkness, far off, or behind something — never lit by anyone's light, never within arm's reach of anyone."));
  assert.ok(src.includes('process.env.LEAN_HIDE === "off"'));
});
