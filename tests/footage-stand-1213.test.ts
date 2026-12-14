// 2026-12-13, phone "Hallway Light" (Lullaby, 83e965f3): "the woman already stands facing the camera" was drawn SITTING on
// the carpet in the first draw and the redraw. Her portrait STANDS — and every prompt told the model the pose was "never as
// in it" / "NOT drawn as they stand in it". Now: the portrait is never something to differ from; standing is said first,
// concrete and with its negatives; the kept redraw is looked at for its pose, a pose still wrong gets ONE more draw; every
// still prompt is on the record.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { figurePoseOf, poseFirst, poseLine, STANDING_SAYS } from "../app/lib/figure-pose.ts";
import { castHeld } from "../app/lib/footage-cast.ts";
import { footageScenePrompt } from "../app/lib/footage-film.ts";
import { takeStillPrompt } from "../app/lib/take.ts";

const src = (p: string) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const LINE = "where the woman already stands facing the camera, unmoving";

test("the portrait is never something to differ FROM", () => {
  const p = figurePoseOf(LINE)!;
  for (const s of [poseFirst(p), poseLine(p), castHeld("the reference image", "", p)]) {
    assert.ok(!/NOT drawn as they stand in it|never posed, turned or framed as in it|never its pose or the way it faces/.test(s), s.slice(0, 120));
  }
  assert.match(poseFirst(p), /their pose is the words', whatever that picture shows\.$/);
});

test("standing is the FIRST sentence of the still prompts, concrete and with its negatives, said once there", () => {
  const p = figurePoseOf(LINE)!;
  assert.match(STANDING_SAYS, /^STANDING UPRIGHT ON THEIR OWN FEET AT FULL HEIGHT — legs straight, feet flat on the floor, the head as high as a standing adult's, well above a door handle; NOT sitting, NOT kneeling, NOT crouching, NOT lying, never down on the floor; no chair, no stool, no seat, nothing to sit on anywhere near them$/);
  const film = { kind: "scare", camera: "phone", aspect: "9:16", place: "A TEST hallway.", thing: "a TEST pale woman", filmer: "" } as never;
  const f = footageScenePrompt(film, { still: `The TEST hallway, ${LINE}.`, seen: true, pose: p }, 0, { on: true, only: true, light: "" });
  assert.ok(f.startsWith(STANDING_SAYS));
  assert.equal(poseFirst(p).split(STANDING_SAYS).length - 1, 1);
  assert.ok(takeStillPrompt({ still: `The TEST hallway, ${LINE}.`, genre: "scare" } as never, "9:16", true, "", p).startsWith(STANDING_SAYS));
  // no pose: as before, the shape first
  assert.ok(footageScenePrompt(film, { still: "The TEST hallway.", seen: true, pose: null }, 0, { on: true, only: true, light: "" }).startsWith("Vertical 9:16 picture"));
});

test("the kept redraw is looked at for its pose; a pose still wrong is drawn ONE more time; three stills at most; recorded", () => {
  const s = src("app/lib/take.server.ts");
  const fn = s.slice(s.indexOf("export async function drawClothed("), s.indexOf("export async function castRollLook("));
  assert.match(fn, /if \(\(look\.pose \|\| look\.signature \|\| look\.marks\) && check\.kept === "again"\) \{/);
  assert.match(fn, /if \(lit3\) \{ check\.pose = lit3\.posed;/);
  assert.ok(fn.includes('if (top.k === "third") { drawn = third; check.kept = "third"; }'), "three draws ranked: posed first (pose-seated-1213.test.ts)");
  assert.ok(fn.includes("check.pose = !!top.l?.posed;"));
  assert.equal(fn.slice(0, fn.indexOf("} else if (look.marks || look.entrance)")).split("await drawPicture(").length - 1, 3);
  // every still prompt, word for word, on the record
  assert.match(fn, /prompts: \{ first: input\.prompt \}/);
  assert.match(fn, /check\.prompts = \{ \.\.\.check\.prompts, again: redrawPrompt \};/);
  assert.match(fn, /check\.prompts = \{ \.\.\.check\.prompts, third: thirdPrompt \};/);
  const fc = src("app/lib/footage-cast.ts");
  assert.match(fc, /kept: "first" \| "again" \| "third" \| "recorded";/);
  assert.match(fc, /prompts\?: \{ first\?: string; again\?: string; third\?: string \};/);
});

// 2026-12-13, POV "Corridor at 2 AM" (fbe8e38f): the signature missing from a first draw that passed; the beam a low
// pool on the floor with the top of the tall frame black; the stills' own seconds missing from the steps.
import { castLitQuestion, readCastLit, signatureQuestion } from "../app/lib/footage-cast.ts";
import { castSignature as sigOf } from "../app/lib/figure-pose.ts";
import { POV_TALL_LIGHT } from "../app/lib/footage-film.ts";
import { PREVIEW_STOCK_CHARACTERS } from "../app/lib/stock-characters.ts";

test("the after-still look asks a stock figure's signature — the body only for a back view — and a missing one is the redraw", () => {
  const crook = PREVIEW_STOCK_CHARACTERS.find((c) => c.id === "crook")!;
  const sig = sigOf(crook.continuity, true);
  const q = signatureQuestion(sig, true);
  // (each feature on its own since "The Hallway Light (4)": tests/signature-features-1213.test.ts)
  assert.match(q, /^FOUR: judge EACH of these features of who they are ON ITS OWN \(seen from behind: judge the body and outline only — a hidden face is not a fault\) — \(1\) her limbs, which are far too long; \(2\) her neck, bent hard to one side/);
  assert.ok(!q.includes("ALWAYS, EVERY FRAME") && !q.includes("never straightened"));
  const asked = castLitQuestion({ backView: true, pose: figurePoseOf("she stands with her back to the camera"), signature: sig });
  assert.ok(asked.indexOf("THREE:") < asked.indexOf("FOUR:"));
  assert.match(asked, /"posed": true or false, "signed": true or false,/);
  assert.equal(readCastLit('{"pasted":false,"visible":true,"signed":false,"why":"neck straight"}')!.signed, false);
  assert.equal(readCastLit('{"pasted":false,"visible":true,"why":"ok"}')!.signed, true);
  const s = src("app/lib/take.server.ts");
  const fn = s.slice(s.indexOf("export async function drawClothed("), s.indexOf("export async function castRollLook("));
  assert.match(fn, /const unsigned = !!look\.signature && lit \? !lit\.signed : false;/);
  assert.match(fn, /THE LAST PICTURE MADE THEM ORDINARY: \$\{look\.signature\} /);
  assert.equal(fn.slice(0, fn.indexOf("} else if (look.marks || look.entrance)")).split("await drawPicture(").length - 1, 3, "still three stills at most");
  assert.match(src("app/lib/footage-film.server.ts"), /\.\.\.\(castIn && sig \? \{ signature: sig \} : \{\}\)/);
});

test("the POV beam is aimed at the one ahead, head to foot, from frame one", () => {
  assert.match(POV_TALL_LIGHT, /^Where a flashlight lights it, its beam is AIMED AT WHO OR WHAT THE CAMERA IS LOOKING AT and lights them head to foot, even at the far end/);
  assert.match(POV_TALL_LIGHT, /never a low pool on the floor in front of the camera/);
  assert.match(src("app/lib/take.ts"), /pov: "Seen through the eyes of the one walking at night, a small flashlight in hand AIMED AT whoever is ahead, lighting them head to foot from the first frame/);
});

test("a moment's pictures are timed where they are drawn, and join its steps", () => {
  const f = src("app/lib/footage-film.server.ts");
  assert.match(f, /await save\(i, \{ \[`\$\{as\?\.key \|\| "ckStill"\}S`\]: Math\.round\(\(Date\.now\(\) - t0\) \/ 100\) \/ 10 \}\);/);
  assert.equal(f.split("...(Number(records[i].ckStillS) ? { still: Number(records[i].ckStillS) } : {})").length - 1, 2);
});
