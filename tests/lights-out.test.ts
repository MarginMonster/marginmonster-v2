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
  const back = [...visuals]; back[4] = "The bulb flickers back on.";
  assert.deepEqual([...lightsOutShots({ visuals: back, places, env: {} })], [3]);
  assert.deepEqual([...lightsOutShots({ visuals, places, env: { ACTED_LIGHTS_OUT: "off" } })], []);
  assert.deepEqual([...lightsOutShots({ visuals: ["Mei turns on the light.", "Mei reads."], places: ["a", "a"], env: {} })], []);
});

test("round 8's script: the dark carries into the writer's other name for the basement, and a flashlight does not light the room", () => {
  const places = ["corner", "corner", "rows", "rows", "rows"];
  const visuals = [
    "Daniel squints into the dark.",
    "The bare bulb above Daniel pops with a sharp crack and everything drops to near-black.",
    "In the dark left by the blown bulb, Mei comes down with a flashlight, swinging the beam toward the crash.",
    "Daniel points into the unlit floor in front of him.",
    "Mei's flashlight beam swings past the water heater and far back in the unlit dark stands Lullaby.",
  ];
  assert.deepEqual([...lightsOutShots({ visuals, places, env: {} })], [2, 3, 4]);
});

import { soloPlaces } from "../app/lib/acted-grammar.ts";
test("round 9: a room the other is never seen in is the one person's, even when the writer marked only some shots there", () => {
  const places = ["living", "living", "stairs", "basement", "basement", "basement", "basement"];
  const leads = ["VALENTINA", "JAMAL", "JAMAL", "JAMAL", "JAMAL", "JAMAL", "VALENTINA"];
  const solos = ["", "", "", "JAMAL", "JAMAL", "", ""];
  const visuals = ["JAMAL and VALENTINA hang ornaments.", "JAMAL wipes his hands.", "JAMAL starts down while VALENTINA holds the door.", "JAMAL crouches by the bins.", "An ornament rolls to JAMAL's boot.", "THE KEEPER stands in the corner; JAMAL freezes.", "The bulb bursts; JAMAL stands frozen in the spill of light."];
  assert.equal(soloPlaces({ pair: ["JAMAL", "VALENTINA"], places, leads, solos, visuals }).basement, "JAMAL");
});

test("round 9's last shot: 'cuts to black on VALENTINA's scream from the stairs' is her voice, not her", () => {
  const places = ["living", "living", "stairs", "basement", "basement", "basement"];
  const leads = ["VALENTINA", "JAMAL", "JAMAL", "JAMAL", "JAMAL", null];
  const solos = ["", "", "", "JAMAL", "", ""];
  const visuals = ["JAMAL and VALENTINA hang ornaments.", "JAMAL wipes his hands.", "JAMAL starts down while VALENTINA holds the door.", "JAMAL crouches by the bins.", "THE KEEPER stands in the corner; JAMAL freezes.", "THE KEEPER charges JAMAL and the picture cuts to black on VALENTINA's scream from the stairs."];
  assert.equal(soloPlaces({ pair: ["JAMAL", "VALENTINA"], places, leads, solos, visuals }).basement, "JAMAL");
});
