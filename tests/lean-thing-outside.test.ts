/* A CREATURE SEEN THROUGH A WINDOW IS OUTSIDE (2026-12-20, "Humming at the Door"). "Through the side window: LULLABY stands
 * on the porch" — a creature alone in its shot — was told "really there in this place, in its light, with this room behind
 * Lullaby", the room the story keeps her out of until its end. A creature-alone shot that outsideSightOf reads as outside a
 * window is now told it is outside, on the other side of the glass. Inside shots keep their room or their dark.
 * LEAN_THING_OUTSIDE=off: as before. */
import test from "node:test";
import assert from "node:assert/strict";
import { leanCalls, guidePrompt } from "../app/lib/lean-scenes.ts";

const WHERE = "Living room: couch, TV, coffee table with mugs, family photos on shelf, front door with side window, dark hallway";
const people = [
  { name: "Daniel", id: "daniel", look: "trucker cap, beard, plaid flannel shirt" },
  { name: "MEI", id: "mei", look: "cream sweater" },
  { name: "Lullaby", id: "lullaby", look: "pale woman in a brown dress", creature: true },
];
const scenes = [
  { visual: "Medium: DANIEL stands at the side window by the front door, MEI on the couch behind him.", where: WHERE, caption: "DANIEL: Who is that?", tone: "low" },
  { visual: "Through the side window: LULLABY stands on the porch in her brown dress, pale, head tilted, humming softly.", where: WHERE, caption: "", tone: "" },
  { visual: "Close on the hallway darkness. LULLABY stands just inside it, head tilted, humming, beside the family photos.", where: WHERE, caption: "", tone: "" },
];
const textOf = (env: Record<string, string | undefined>) => {
  const keep = process.env.LEAN_THING_OUTSIDE;
  if (env.LEAN_THING_OUTSIDE === undefined) delete process.env.LEAN_THING_OUTSIDE; else process.env.LEAN_THING_OUTSIDE = env.LEAN_THING_OUTSIDE;
  try {
    return leanCalls({ scenes, people, genre: "horror", targetSeconds: 12 } as Parameters<typeof leanCalls>[0]).map((c) => guidePrompt(c, "horror")).join("\n");
  } finally {
    if (keep === undefined) delete process.env.LEAN_THING_OUTSIDE; else process.env.LEAN_THING_OUTSIDE = keep;
  }
};

test("the creature seen through the side window is told it is outside, never with this room behind it", () => {
  const t = textOf({});
  const porch = t.split("\n").find((l) => /Through the side window/.test(l)) || "";
  assert.ok(porch, "the porch shot is sent");
  assert.match(porch, /is really there outside, on the other side of the glass — never in front of a plain studio wall like in its photos\./);
  assert.doesNotMatch(porch, /with this room behind/);
});

test("the creature inside the house keeps its place: the hallway shot is never told it is outside", () => {
  const t = textOf({});
  const hall = t.split("\n").find((l) => /Close on the hallway darkness/.test(l)) || "";
  assert.ok(hall, "the hallway shot is sent");
  assert.doesNotMatch(hall, /outside, on the other side of the glass/);
  assert.match(hall, /is really there in this place/);
});

test("LEAN_THING_OUTSIDE=off: the porch shot is told as before", () => {
  const t = textOf({ LEAN_THING_OUTSIDE: "off" });
  const porch = t.split("\n").find((l) => /Through the side window/.test(l)) || "";
  assert.doesNotMatch(porch, /outside, on the other side of the glass/);
  assert.match(porch, /is really there in this place/);
});
