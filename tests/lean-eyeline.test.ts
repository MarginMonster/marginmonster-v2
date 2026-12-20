// 2026-12-20 — Chain Still On: a face close that named no look had MEI stare into the lens for two seconds.
import { test } from "node:test";
import assert from "node:assert/strict";
import { eyelineNotes } from "../app/lib/lean-scenes.ts";

test("a face close that names no look is told the eyes go off to the side; one that names a look, and other shots, are not", () => {
  const out = eyelineNotes([
    "Close on @Element1's face as she flinches on the bed, hearing soft wet crying from the closed bathroom door. Nobody speaks. The camera creeps slowly in.",
    "Close on @Element2's face, sitting on the bed, her brush stopping as she turns her head toward the wall.",
    "Close on @Element1's face, staring at the bathroom door.",
    "Close on @Element1's hand resting flat on the wall.",
    "Medium: @Element1 screams and clutches @Element2's arm.",
    "Close on @Element2's face, terrified",
  ], {});
  assert.equal(out[0], "Close on @Element1's face as she flinches on the bed, hearing soft wet crying from the closed bathroom door. @Element1 looks off to the side, not into the camera. Nobody speaks. The camera creeps slowly in.");
  assert.equal(out[1], "Close on @Element2's face, sitting on the bed, her brush stopping as she turns her head toward the wall.");
  assert.equal(out[2], "Close on @Element1's face, staring at the bathroom door.");
  assert.equal(out[3], "Close on @Element1's hand resting flat on the wall.");
  assert.equal(out[4], "Medium: @Element1 screams and clutches @Element2's arm.");
  assert.equal(out[5], "Close on @Element2's face, terrified. @Element2 looks off to the side, not into the camera.");
  assert.deepEqual(eyelineNotes(["Close on @Element1's face."], { LEAN_EYELINE: "off" }), ["Close on @Element1's face."]);
});
