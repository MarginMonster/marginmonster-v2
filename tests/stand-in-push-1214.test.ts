import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { STAND_IN_PUSH, STILL_PUSH, stillMoves } from "../app/lib/narrated-core.ts";
import { partGraph, sceneIn } from "../app/lib/story-join.ts";

/* 2026-12-14 "Bed Fourteen" (TEST): a still standing in for a dropped clip pushes twice as far — only in a story that has clips. */
const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("a stand-in still pushes to 1.20; every other still keeps the 1.10 it always had", () => {
  assert.equal(STILL_PUSH, 0.1);
  assert.equal(STAND_IN_PUSH, 0.2);
  assert.ok(stillMoves([{ move: "in", frames: 300 }]).includes("(1+0.1*"));
  assert.ok(stillMoves([{ move: "in", frames: 300, push: STAND_IN_PUSH }]).includes("(1+0.2*"));
  assert.ok(stillMoves([{ move: "in", frames: 300, push: 5 }]).includes("(1+0.1*"), "a push out of range is the usual one");
  assert.ok(src("../app/lib/narrated-story.server.ts").includes("const standIn = useClips && moves.some(Boolean);"));
});

test("a story cut in parts pushes the same: only with clips, only on a scene without one", () => {
  const s = { still: "a.jpg", clip: null, camera: null };
  assert.equal(sceneIn(0, s, 300, 720, 1280, { clips: true, moving: true, standIn: true }).push, STAND_IN_PUSH);
  assert.equal(sceneIn(0, s, 300, 720, 1280, { clips: true, moving: true }).push, undefined, "a story with no clips at all");
  assert.equal(sceneIn(0, s, 300, 720, 1280, { clips: false, moving: true, standIn: true }).push, undefined, "the stills rung");
  assert.ok(partGraph(["null"], [300], [], 0, ["in"], [STAND_IN_PUSH]).includes("(1+0.2*"));
  assert.ok(partGraph(["null"], [300], [], 0, ["in"]).includes("(1+0.1*"));
});
