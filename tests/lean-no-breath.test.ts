import { test } from "node:test";
import assert from "node:assert/strict";
import { noBreath } from "../app/lib/lean-scenes.ts";

// the owner, 2026-12-18: "the breath looks too ai" — Kling is never told that breath fogs, in any spelling

test("a sentence where breath fogs is taken out — the hyphened spelling too (Room Nine, 12-20)", () => {
  assert.equal(
    noBreath("Close on the bathroom door. It slowly swings open by itself into total darkness. Cold breath-fog drifts out. The crying grows louder."),
    "Close on the bathroom door. It slowly swings open by itself into total darkness. The crying grows louder.",
  );
  assert.equal(noBreath("Cold breath-fog drifts out. MEI backs away."), "MEI backs away.");
  assert.equal(noBreath("DANIEL waits by the car, his breath comes out in white clouds. He looks up."), "DANIEL waits by the car. He looks up.");
  assert.equal(noBreath("A fog of breath hangs in the air. Nobody moves."), "Nobody moves.");
});

test("breath that does not fog is left alone", () => {
  for (const s of ["MEI holds her breath, eyes on the door.", "DANIEL takes a deep breath and knocks twice.", "Close on the wall. The room is silent.", "MEI whispers under her breath."]) assert.equal(noBreath(s), s);
});

test("the older spellings still go", () => {
  assert.doesNotMatch(noBreath("MEI stands by the door, her breath fogging in the cold air."), /breath/);
  assert.doesNotMatch(noBreath("DANIEL exhales, a cloud of white breath in the dark."), /breath/);
});
