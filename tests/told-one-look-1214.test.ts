import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { abedIn, faceHeld, storyWardrobe, wordsAbout, wornLine } from "../app/lib/story-wardrobe.ts";
import { driftEnforced } from "../app/lib/story-motion.ts";
import { TOLD_FOLLOWS } from "../app/lib/natural-lines.ts";

const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

// 2026-12-14, the launch blocker — Horror "The Sheets Are Warm" (told, 30 s, Daniel + The Keeper): scene 1 a bald man in a
// navy porter uniform, scene 2 a man in a grey long-sleeved top and dark trousers (the NIGHTCLOTHES, word for word), scene 3
// the uniform again; a grin kept in a dread scene; an ending nobody could follow
const SHEETS = [
  { words: "DANIEL, in his navy porter uniform, walks the dim corridor at night.", in: true, night: true },
  { words: "DANIEL stops at the open door of room 14. THE KEEPER lies under the sheets of the bed.", in: true, night: true },
  { words: "DANIEL steps closer to the bed, his torch shaking.", in: true, night: true },
];

test("somebody ELSE in the bed never puts him in nightclothes: one outfit, the whole story", () => {
  // (the cause: abedIn read the whole scene — THE KEEPER "under the sheets" was taken for him)
  assert.equal(abedIn(SHEETS[1].words, true), true, "the scene's words alone would say so");
  assert.equal(abedIn(SHEETS[1].words, true, "DANIEL", ["THE KEEPER"]), false);
  assert.equal(wordsAbout(SHEETS[1].words, "DANIEL", ["THE KEEPER"]), "DANIEL stops at the open door of room 14.");
  const worn = storyWardrobe({ name: "DANIEL", others: ["THE KEEPER"], scenes: SHEETS });
  assert.deepEqual(worn.map((w) => w?.worn), ["his navy porter uniform", "his navy porter uniform", "his navy porter uniform"]);
  // (…his OWN bed still is his)
  assert.equal(abedIn("DANIEL lies awake under the covers in his own bed.", true, "DANIEL", ["THE KEEPER"]), true);
  assert.equal(abedIn("Something is under the sheets beside the bed.", true, "DANIEL", []), false);
});

test("the head stays theirs: the portrait's cap or hat is not clothes the story's outfit replaces — and never bald", () => {
  const l = wornLine("DANIEL", { worn: "a navy porter uniform with an ID badge", from: "story" }, 1);
  assert.ok(l.includes("gives DANIEL's face, hair, beard and cap or hat (or none): its other clothes are replaced"));
  assert.ok(!l.includes("face, hair and beard only"));
  assert.ok(faceHeld("DANIEL", 1).includes("the same cap or hat (or none)") && faceHeld("DANIEL", 1).includes("never older, younger, balder"));
});

test("a clip that drifted from its picture is DROPPED by default — the scene keeps its still; MOTION_DRIFT=record only writes it down", () => {
  assert.equal(driftEnforced({}), true);
  assert.equal(driftEnforced({ MOTION_DRIFT: "enforce" }), true);
  assert.equal(driftEnforced({ MOTION_DRIFT: "record" }), false);
});

test("the told writer is told a first-time viewer must follow it: one threat early, cause then effect, a concrete ending, a self-check", () => {
  assert.ok(TOLD_FOLLOWS.includes("ONE threat or problem, named in plain words by the second caption"));
  assert.ok(TOLD_FOLLOWS.includes("never a riddle, a hint or a metaphor") && TOLD_FOLLOWS.includes("BEFORE ANSWERING"));
  assert.ok(src("../app/lib/film-engine.server.ts").includes("whole story and lands the ending.\\n${TOLD_FOLLOWS}\\n${TOLD_WARDROBE}\\n${VISUAL_STANDS_ALONE}\\n`"));
});
