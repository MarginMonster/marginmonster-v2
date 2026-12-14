import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JUMP_MOVES, JUMP_TELL_S, jumpClock, jumpStyle } from "../app/lib/scare-dial.ts";

const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

// 2026-12-14, the owner: "Jump scares need to be extreme, not just them running at the camera. Extreme, fast, and appear as
// anomaly movement (like a real demon)" — Layer 2: the take itself is told a WRONG movement, never a run
test("the jump is never a run: an upright figure comes in jerks, head locked; a bent one at the top of the meter crawls", () => {
  assert.equal(jumpStyle("scary", "her neck bent hard to one side"), "jerk");
  assert.equal(jumpStyle("terrifying", "her neck bent hard to one side"), "crawl");
  assert.equal(jumpStyle("terrifying", "a faint waxy sheen, a wide fixed smile"), "jerk");
  assert.ok(JUMP_MOVES.jerk.startsWith("does NOT run: head dead level, locked on the lens") && JUMP_MOVES.jerk.includes("a beat late"));
  assert.ok(JUMP_MOVES.crawl.includes("all fours") && JUMP_MOVES.crawl.includes("spine arched backward") && JUMP_MOVES.crawl.includes("head twisted up"));
  const l = jumpClock(10, { camera: "phone", who: "The Neighbour", style: "jerk" }).line;
  assert.ok(l.startsWith(`THE JUMPSCARE at 7.5 seconds: The Neighbour ${JUMP_MOVES.jerk}, from where they are, in this same frame`), "action first");
  assert.ok(!/RUSHES|strides|run(?:s|ning)? at/i.test(l.replace("does NOT run", "")), "nothing tells it to run");
  assert.ok(l.length < 760, `short (${l.length})`);
  // (dead still, then one small wrong thing ~0.7 s before)
  assert.equal(JUMP_TELL_S, 0.7);
  assert.ok(l.includes("Before it: 0 to 6.8 seconds exactly as written, every action done plainly") && l.includes("at 6.8 seconds DEAD still, and the head snaps to the other side"));
  // (kids: at the camera only, and never the crawl; fixed cameras stay bolted)
  const k = jumpClock(10, { camera: "phone", who: "Crook", style: "crawl", kids: true }).line;
  assert.ok(k.includes(JUMP_MOVES.jerk) && !k.includes("all fours") && k.includes("Only at the camera — nobody else is touched."));
  assert.ok(jumpClock(20, { camera: "house", style: "crawl" }).line.includes("the camera stays bolted, the frame never moves"));
});

test("the style comes from the meter and the cast's own signature — the phone, POV and house prompts alike", () => {
  assert.ok(src("../app/lib/take.ts").includes("fear.jump ? jumpClock(secs, { camera, who, kids, style: jumpStyle(fear.level, keeps), ...(look ? { look } : {}) }).line"));
  assert.ok(src("../app/lib/house-cam.ts").includes("style: jumpStyle(o.fear.level, o.keeps || \"\"), "));
});
