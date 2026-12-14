import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { shapeFor, takeShape } from "../app/lib/take.ts";
import { oneChangeLine, VEILED_FACE } from "../app/lib/timed-beat.ts";
import { castSignature } from "../app/lib/figure-pose.ts";
import { PREVIEW_STOCK_CHARACTERS, STOCK_CHARACTERS } from "../app/lib/stock-characters.ts";

/* 2026-12-14 — TEST: roster figures only (The Neighbour, The Bent Woman / crook). */
const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const sig = (id: string, hidden = false) => castSignature([...STOCK_CHARACTERS, ...PREVIEW_STOCK_CHARACTERS].find((a) => a.id === id)!.continuity, hidden);

test("a phone held sideways films wide — the take, the film and the job alike ('The Wave', 1080 x 1920)", () => {
  assert.equal(takeShape("phone", "16:9"), "16:9");
  assert.equal(takeShape("phone", "9:16"), "9:16");
  assert.equal(takeShape("phone", undefined), "9:16");
  assert.equal(takeShape("pov", "16:9"), "9:16", "a POV is upright");
  assert.equal(shapeFor("phone", "16:9"), "9:16", "the old rule is kept for everything else");
  assert.ok(src("../app/lib/take.server.ts").includes('const aspect: "9:16" | "16:9" = takeShape(camera, opts.aspect);'), "makeTake no longer turns it upright");
  assert.ok(src("../app/lib/footage-film.server.ts").includes("const aspect = !night ? takeShape(camera, approved?.aspect || opts.aspect) : shapeFor(camera, night.last.aspect);"));
  assert.ok(src("../app/lib/take.ts").includes("takeCamera: camera, takeAspect: takeShape(camera, f.aspect),"));
});

const turn = { said: 5, at: 5, words: "she turns toward the camera" };
test("a scare's back-view turn is the HEAD alone unless the words turn the whole body", () => {
  assert.ok(oneChangeLine(turn, true, 10, true, null, { scare: true }).includes("ONLY THE HEAD turns"));
  assert.ok(!oneChangeLine(turn, true, 10, true, null, {}).includes("ONLY THE HEAD turns"), "a plain take is as before");
  assert.ok(!oneChangeLine({ ...turn, words: "she turns her whole body to face the camera" }, true, 10, true, null, { scare: true }).includes("ONLY THE HEAD"), "the words' whole turn wins");
  assert.ok(!oneChangeLine(turn, false, 10, true, null, { scare: true }).includes("ONLY THE HEAD"), "only from a back view");
});

test("a face hidden by what the figure IS stays hidden when it turns", () => {
  assert.ok(VEILED_FACE.test(sig("crook", true)), "Crook: hair over her face");
  for (const id of ["neighbour", "mary", "keeper", "lullaby"]) assert.ok(!VEILED_FACE.test(sig(id, true)), id);
  const l = oneChangeLine(turn, true, 10, true, null, { scare: true, veiled: true });
  assert.ok(l.includes("STILL BEHIND the hair hanging over it, one eye through it, never a clear face") && !l.includes("SEEN, and held"));
  const s = src("../app/lib/take.server.ts");
  assert.ok(s.includes("const veiled = faceHidden && VEILED_FACE.test(keeps);") && s.includes("...(veiled ? { veiled } : {})"));
});

