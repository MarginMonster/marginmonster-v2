import { test } from "node:test";
import assert from "node:assert/strict";
import { lightsOutShots } from "../app/lib/acted-grammar.ts";

test("after a shot breaks the light, the later shots in that place start dark — until the light comes back or the place changes", () => {
  const places = ["living room", "basement", "basement", "basement", "basement", "stairs"];
  const visuals = [
    "Daniel hangs an ornament.",
    "Daniel searches the bins under the bare bulb.",
    "The bulb bursts with a pop and sparks rain down.",
    "In the dark, Lullaby lurches toward Daniel.",
    "Daniel stumbles back against the shelves.",
    "Daniel scrambles up the stairs.",
  ];
  assert.deepEqual([...lightsOutShots({ visuals, places, env: {} })], [3, 4]);
  const back = [...visuals]; back[4] = "Daniel's phone flashlight clicks on.";
  assert.deepEqual([...lightsOutShots({ visuals: back, places, env: {} })], [3]);
  assert.deepEqual([...lightsOutShots({ visuals, places, env: { ACTED_LIGHTS_OUT: "off" } })], []);
  assert.deepEqual([...lightsOutShots({ visuals: ["Mei turns on the light.", "Mei reads."], places: ["a", "a"], env: {} })], []);
});
