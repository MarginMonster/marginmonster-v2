import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { poseFrom, poseFirst, poseQuestion } from "../app/lib/figure-pose.ts";
import { POV_HALT, POV_WALK } from "../app/lib/take.ts";
import { castLitQuestion, readCastLit, figureBoxOf, figureCrop, cropSignedQuestion, readCropSigned, FIGURE_BOX_QUESTION, FIGURE_SMALL_H } from "../app/lib/footage-cast.ts";

const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const LINE = "She is standing bent at the far end with her back to the camera; at about 4 seconds, as he gets closer, she slowly turns her head round to face him, and the beam holds steady on her twisted, staring profile.";

// 2026-12-13, POV "The Bent Woman": the line said BACK to the camera, then the turn — the still drew her facing, nothing to turn
test("a back to the camera in the figure's line is the still's pose: the back of the head, shoulder blades, heels — asked as such", () => {
  const p = poseFrom("A long abandoned hospital corridor at night", LINE)!;
  assert.ok(p.kinds.includes("back") && p.hidesFace);
  assert.ok(poseFirst(p).includes("seen FROM BEHIND: the back of the head, the shoulder blades and the heels toward the camera, the face NOT visible"));
  assert.ok(poseQuestion(p).includes("seen from behind — the back of the head, the shoulder blades, the heels; a face turned toward the camera is false"));
  // (the turn is LATER — never the first frame's)
  assert.ok(!p.words.includes("turns"));
});

// …the walk ended on her torso, the head cut off by the top of the frame, the dress blown white
test("the POV walk halts two steps short: head and shoulders in frame, the light on the face, never blown", () => {
  assert.equal(POV_HALT, "It stops two steps short: head and shoulders in frame to the end, the light on the face, never blown white.");
  const t = src("../app/lib/take.ts");
  assert.equal(t.split("camera === \"pov\" ? `${POV_WALK} ${POV_HALT}`").length - 1, 2);
  assert.ok(POV_WALK.endsWith("the view halts on the clock below."));
});

// …and the still's features "lacking" at a few dozen pixels (limbs, neck, hair) — the take showed them
test("a small figure's signature is judged again on an enlarged crop of its box — one more look, never a draw", () => {
  const q = castLitQuestion({ signature: "ALWAYS, EVERY FRAME, whatever they do: her neck bent hard; her hair over her face — never straightened.", backView: true });
  assert.ok(q.includes(FIGURE_BOX_QUESTION) && q.includes("\"figureBox\": [left, top, right, bottom],"));
  assert.ok(!castLitQuestion({ marks: true }).includes(FIGURE_BOX_QUESTION));
  assert.deepEqual(readCastLit(JSON.stringify({ pasted: false, visible: true, figureBox: [0.4, 0.42, 0.6, 0.62] }))!.figureBox, [0.4, 0.42, 0.6, 0.62]);
  assert.equal(figureBoxOf([0.6, 0.4, 0.5, 0.7]), null);
  assert.equal(figureBoxOf([0.1, 0.1, 1.2, 0.5]), null);
  assert.deepEqual(figureCrop([0.4, 0.4, 0.6, 0.6]), { x: 0.35, y: 0.35, w: 0.3, h: 0.3 });
  assert.deepEqual(figureCrop([0, 0.9, 0.2, 1]), { x: 0, y: 0.875, w: 0.25, h: 0.125 });
  assert.ok(FIGURE_SMALL_H > 0.2 && FIGURE_SMALL_H <= 0.5);
  const c = cropSignedQuestion("ALWAYS, EVERY FRAME, whatever they do: her neck bent hard; her hair over her face — never straightened.", true);
  assert.ok(c.startsWith("This is an ENLARGED CROP of one figure from a picture: judge only what is in it. A face that looks unreal") && c.includes("judge EACH of these features") && c.endsWith("Answer with JSON only: {\"signed\": true or false, \"missing\": [numbers]}"));
  assert.deepEqual(readCropSigned("{\"signed\": true, \"missing\": []}"), { signed: true, missing: [] });
  assert.deepEqual(readCropSigned("{\"signed\": true, \"missing\": [2]}"), { signed: false, missing: [2] });
  assert.equal(readCropSigned("no"), null);
  const t = src("../app/lib/take.server.ts");
  assert.ok(t.includes("if (!l || !signature || l.signed || !b) return l;"));
  assert.ok(t.includes("return { ...l, signed: again.signed, missing: again.missing, cropJudged: true };"));
});

// …and no body-cam or head-cam marks on a POV picture: by design since Phase C (2026-12-12)
test("Horror POV wears no device and no marks — the walk, a dark rim, a little grain", () => {
  assert.ok(src("../app/lib/camera-dress.ts").includes("// HORROR POV (Phase C, 2026-12-12): no device and no marks"));
});
