import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { HELD_LIKE_A_PHOTO, NOT_MOVING, STANDING_SAYS, heldSignature, poseQuestion, type FigurePose } from "../app/lib/figure-pose.ts";

/* SHE SAT ON A CHAIR, THEN SHE MOVED (2026-12-13, phone "Hallway Light (2)", Lullaby: "already stands facing the camera, head
 * tilted hard to one side, her smile too wide; she does not move at all"). Three draws, the kept third SEATED on a chair the
 * redraw had added — passed pose:true; the lost-features opening had pushed the standing sentence back; the first draw
 * (standing) was thrown away for the last. Then in the clip the tilt held 0–2 s and she straightened, a hand to her chest. */
const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const STANDS: FigurePose = { words: "already stands facing the camera", kinds: ["standing", "facing"] } as FigurePose;

test("the pose look asks standing-or-sitting outright: anything under them is SITTING", () => {
  assert.match(poseQuestion(STANDS), /If ANY chair, stool, bench or seat is under them, or their knees are bent over a seat, they are SITTING — false\.$/);
  assert.ok(!poseQuestion({ words: "sits on the bed", kinds: ["seated"] } as FigurePose).includes("SITTING — false"));
  assert.match(STANDING_SAYS, /no chair, no stool, no seat, nothing to sit on anywhere near them$/);
});

test("every redraw leads with the pose, THEN the lost features; three draws are ranked — posed first, fewest lacking", () => {
  const t = src("../app/lib/take.server.ts");
  assert.ok(t.includes('const redrawPrompt = said || lit2 || lost1 ? `${said ? `${said} ` : ""}${misposed ? "THE LAST PICTURE HAD THE POSE WRONG. " : ""}${lost1 ? `${lost1} ` : ""}${lit2}${rest.trim()}` : fixed;'));
  assert.ok(t.includes("score: (c.l?.posed ? 0 : 100) + lk(c.l) * 10 - i"));
  assert.ok(t.includes('else if (top.k === "first") { check.second = drawn; drawn = top.pic; check.kept = "first"; check.third = third; }'));
});

test("a figure whose words keep it still holds the first frame like a photograph — with or without a signature", () => {
  for (const w of ["she does not move at all", "he doesn't move", "stands perfectly still", "motionless at the end of the hall", "never moves"]) assert.ok(NOT_MOVING.test(w), w);
  for (const w of ["she moves closer", "still standing there, she turns", "slowly walks"]) assert.ok(!NOT_MOVING.test(w), w);
  const sig = "ALWAYS, EVERY FRAME: the tilted head; her smile, which is far too wide";
  assert.ok(heldSignature(sig, 10, "she does not move at all").endsWith(HELD_LIKE_A_PHOTO));
  assert.ok(!heldSignature(sig, 10, "she turns her head").includes(HELD_LIKE_A_PHOTO));
  assert.equal(heldSignature("", 10, "she does not move at all"), HELD_LIKE_A_PHOTO);
  assert.match(HELD_LIKE_A_PHOTO, /like a photograph; only breathing\.$/);
  const take = src("../app/lib/take.ts");
  assert.ok(take.includes("heldSignature(c.keeps, secs, [c.line, ...t.beats].join(\" \"))"));
});
