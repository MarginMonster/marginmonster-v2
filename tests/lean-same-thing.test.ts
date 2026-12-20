// THE SAME THING LOOKS THE SAME (2026-12-20 — the Room Nine rerun: the bathroom door changed between its two closes in one take).
import { test } from "node:test";
import assert from "node:assert/strict";
import { closeThingOf, sameThingNotes } from "../app/lib/lean-scenes.ts";

test("the thing a close is on", () => {
  assert.equal(closeThingOf("Close on the bathroom door in the back corner. A thin line of black shows underneath."), "the bathroom door");
  assert.equal(closeThingOf("Close on the bathroom door. It slowly swings open by itself into total darkness."), "the bathroom door");
  assert.equal(closeThingOf("Close on the thin wall beside the bed."), "the thin wall");
  assert.equal(closeThingOf("Close on @Element1's hand yanking the chain on the front door."), "");
  assert.equal(closeThingOf("Medium: @Element1 grips @Element2's arm."), "");
});

test("a second close on the same thing in a take says it is the same one, with the seconds of the first", () => {
  const texts = [
    "Close on the bathroom door in the back corner. A thin line of black shows underneath. Nobody speaks.",
    "Medium: @Element1 grips @Element2's arm.",
    "Close on the bathroom door. It slowly swings open by itself into total darkness. Nobody speaks.",
  ];
  const out = sameThingNotes(texts, [[6, 9], [9, 12], [12, 17]], {});
  assert.equal(out[0], texts[0]);
  assert.equal(out[1], texts[1]);
  assert.equal(out[2], "Close on the bathroom door. It is the same bathroom door as at 6\u20139 s, and looks exactly the same. It slowly swings open by itself into total darkness. Nobody speaks.");
});

test("a different thing, a shot that already says so, and the switch leave the words alone", () => {
  const texts = ["Close on the bathroom door.", "Close on the front door. The chain is latched.", "Close on the bathroom door, the same one as before."];
  assert.deepEqual(sameThingNotes(texts, [[0, 3], [3, 6], [6, 9]], {}), texts);
  const two = ["Close on the bathroom door.", "Close on the bathroom door. It opens."];
  assert.deepEqual(sameThingNotes(two, [[0, 3], [3, 6]], { LEAN_SAME_THING: "off" }), two);
});
