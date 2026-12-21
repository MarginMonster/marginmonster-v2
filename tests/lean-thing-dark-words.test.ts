/* A PLACE NAMED BY ITS DARKNESS IS DARK (2026-12-20, "Humming at the Door"). "Close on the hallway darkness. LULLABY stands just
 * inside it" was told she stood "really there in this place, in its light, with this room behind" her — the darkness reader knew
 * "in the dark", "a dark hallway" and "the lights are out", not "the hallway darkness". A dark coat or dark hair is still no dark place. */
import test from "node:test";
import assert from "node:assert/strict";
import { darkPlaceSaid, leanCalls, guidePrompt } from "../app/lib/lean-scenes.ts";

test("a place named by its darkness, its shadows or its gloom is dark", () => {
  assert.ok(darkPlaceSaid("Close on the hallway darkness. LULLABY stands just inside it, head tilted, black eyes open, humming."));
  assert.ok(darkPlaceSaid("The basement's shadows hide the bottom step."));
  assert.ok(darkPlaceSaid("She waits in the gloom at the top of the stairs."));
  assert.ok(darkPlaceSaid("Close on the darkness at the end of the corridor."));
});

test("a dark coat, dark hair or a bright hall is still no dark place", () => {
  assert.ok(!darkPlaceSaid("A man in a dark coat waits by the car."));
  assert.ok(!darkPlaceSaid("MEI with dark hair turns to the window."));
  assert.ok(!darkPlaceSaid("The hallway is bright; family photos line the wall."));
  assert.ok(!darkPlaceSaid("Close on the hallway. LULLABY stands beside the family photos."));
});

test("the creature in the hallway darkness is told it stands in the dark, not in the room's light", () => {
  const WHERE = "Old house: a living room with a TV and a couch, a front door, a dark hallway with family photos";
  const people = [
    { name: "Daniel", id: "daniel", look: "trucker cap, beard, plaid flannel shirt" },
    { name: "MEI", id: "mei", look: "grey hoodie" },
    { name: "Lullaby", id: "lullaby", look: "a pale girl in a brown dress", creature: true },
  ];
  const scenes = [
    { visual: "Medium: MEI on the couch under a blanket, DANIEL on the ottoman, both facing the TV.", where: WHERE, caption: "MEI: You hear that?", tone: "low" },
    { visual: "Close on the hallway darkness. LULLABY stands just inside it, head tilted, black eyes open, humming, beside the family photos.", where: WHERE, secs: 3 },
  ];
  const text = leanCalls({ scenes, people, genre: "horror", targetSeconds: 8 } as Parameters<typeof leanCalls>[0]).map((c) => guidePrompt(c, "horror")).join("\n");
  const line = text.split("\n").find((l) => /hallway darkness/.test(l)) || "";
  assert.ok(line, "the hallway shot is sent");
  assert.match(line, /is really there in this place, in the dark: only a little light from the room reaches/);
  assert.doesNotMatch(line, /in its light, with this room behind/);
});
