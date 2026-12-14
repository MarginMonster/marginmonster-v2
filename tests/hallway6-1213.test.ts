import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { figurePoseOf, poseQuestion, NOT_STANDING_WHY, FACE_FEATURE } from "../app/lib/figure-pose.ts";
import { castLitQuestion, readCastLit, settleLit, FACE_AT_QUESTION } from "../app/lib/footage-cast.ts";
import { astatsOf, STING_HEARD_LOW_DB } from "../app/lib/scare-dial.ts";
import { dressFilter } from "../app/lib/camera-dress.ts";

const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const SIG = "ALWAYS, EVERY FRAME, whatever they do: her solid black eyes; her too-wide smile; her head tilted hard to one side — never straightened.";
const lit = (o: Record<string, unknown>) => readCastLit(JSON.stringify({ pasted: false, visible: true, posed: true, signed: true, missing: [], why: "", ...o }));

// 2026-12-13, phone "The Hallway Light (6)": she sat on the floor for 6 s where the line said "already stands"; the look's
// own why said "sits facing the camera" and posed came back true
test("standing is asked as standing — on the floor is NO — and a why that says she sits is never posed", () => {
  const pose = figurePoseOf("She already stands under the far light, her head tilted hard to one side, dead still")!;
  assert.ok(pose.kinds.includes("standing"));
  assert.ok(poseQuestion(pose).includes("Are they STANDING upright on their feet, full height, legs straight? Sitting, kneeling, crouching or down on the floor is NO — false."));
  assert.equal(settleLit(lit({ why: "She sits facing the camera at the far end" }), { pose })!.posed, false);
  assert.equal(settleLit(lit({ why: "kneeling on the floor under the light" }), { pose })!.posed, false);
  assert.equal(settleLit(lit({ why: "She is not sitting; she stands at full height" }), { pose })!.posed, true);
  assert.ok(!NOT_STANDING_WHY.test("never sitting, she stands"));
  // (a seated figure's why is never held against it)
  const seated = figurePoseOf("She sits on the edge of the bed")!;
  assert.equal(settleLit(lit({ why: "She sits on the bed" }), { pose: seated })!.posed, true);
  // (the carried line is read for the still's pose)
  assert.ok(src("../app/lib/take.server.ts").includes("poseFrom(take.still, take.beats[0], opts.carried?.line, opts.idea) : null;"));
});

// …and the kept still had all three features "lacking" — her face ~20 px: the check could not see them
test("a face too small to see never counts its face features missing; the body's still do", () => {
  const q = castLitQuestion({ signature: SIG });
  assert.ok(q.includes("\"faceSmall\" is true when the face is so small in the picture (under about 40 pixels tall)") && q.includes("\"faceSmall\": true or false,"));
  assert.ok(FACE_FEATURE.test("her solid black eyes") && FACE_FEATURE.test("her too-wide smile") && !FACE_FEATURE.test("her head tilted hard to one side"));
  const a = settleLit(lit({ signed: false, missing: [1, 2], faceSmall: true }), { signature: SIG })!;
  assert.deepEqual([a.signed, a.missing], [true, []]);
  const b = settleLit(lit({ signed: false, missing: [1, 2, 3], faceSmall: true }), { signature: SIG })!;
  assert.deepEqual([b.signed, b.missing], [false, [3]]);
  // (unnamed — "all" — on a small face: the body's only)
  const c = settleLit(lit({ signed: false, missing: [], faceSmall: true }), { signature: SIG })!;
  assert.deepEqual([c.signed, c.missing], [false, [3]]);
  // (a face that can be seen: as it was)
  const d = settleLit(lit({ signed: false, missing: [1] }), { signature: SIG })!;
  assert.deepEqual([d.signed, d.missing], [false, [1]]);
  assert.ok(src("../app/lib/take.server.ts").includes("const l = settleLit(readCastLit(await anthropicVision(castLitQuestion("));
});

// …the delivered file had NO sting: its 52 Hz hit absent (low band -66 dB where a mixed one reads -18) — measured, mixed again
test("the sting is measured in the finished file and mixed in again when it is not there; a voiced jump keeps its hit", () => {
  const lost = astatsOf(readFileSync(new URL("./fixtures/sting-lost-hl6.txt", import.meta.url), "utf8"))!;
  const mixed = astatsOf(readFileSync(new URL("./fixtures/sting-mixed-hl6.txt", import.meta.url), "utf8"))!;
  assert.ok(lost.rms < STING_HEARD_LOW_DB && mixed.rms > STING_HEARD_LOW_DB, `${lost.rms} ${mixed.rms}`);
  assert.equal(astatsOf("nothing"), null);
  const t = src("../app/lib/take.server.ts");
  assert.ok(t.includes("if (stingAt != null && outName !== rawName) { const s = await stingHeard(outPath, stingAt);"));
  assert.ok(t.includes("if (voiced) await levelFilm(outPath, -16, stingAt != null ? { peak: jumpLevel(stingAt).peak, measureTo: jumpLevel(stingAt).measureTo } : {});"));
  assert.ok(src("../app/lib/footage-film.server.ts").includes("await levelFilm(path.join(dir, j.name), -16, joinedSting != null ? { peak: jumpLevel(joinedSting - 1).peak, measureTo: jumpLevel(joinedSting - 1).measureTo } : {});"));
});

// …and the yellow focus square sat on empty wall above her head
test("the phone's focus square goes on the face the still's look found; unset it stays where it was", () => {
  const base = { look: "phone" as const, w: 720, h: 1280, font: "f", fontThin: "f", fontMono: "f" };
  const box = (o: object) => /drawbox=x=(\d+):y=(\d+):w=116:h=116:color=0xFFD60A@0\.85/.exec(dressFilter({ ...base, ...o }).filter)!.slice(1).map(Number);
  assert.deepEqual(box({}), [302, 474]);
  const [x, y] = box({ focusAt: { x: 0.5, y: 0.55 } });
  assert.ok(x === 302 && y > 474, `${x} ${y}`);
  const [ex, ey] = box({ focusAt: { x: 0.99, y: 0.01 } });
  assert.ok(ex + 116 <= 720 && ey > 0);
  assert.deepEqual(box({ focusAt: { x: 2, y: -1 } }), [302, 474]);
  assert.ok(castLitQuestion({ marks: true }).includes(FACE_AT_QUESTION) && !castLitQuestion({ marks: true, backView: true }).includes(FACE_AT_QUESTION));
  assert.deepEqual(lit({ faceAt: [0.5, 0.47] })!.faceAt, [0.5, 0.47]);
  assert.equal(lit({ faceAt: [1.5, 0.4] })!.faceAt, undefined);
  const t = src("../app/lib/take.server.ts");
  assert.ok(t.includes("const faceAt = camera === \"phone\" && firstFrame === still ? castCheck.find((c) => c.what === \"[take] the scene:\" && c.faceAt)?.faceAt : undefined;"));
  assert.ok(t.includes("if (keptLit?.faceAt) check.faceAt = keptLit.faceAt;"));
});
