// 2026-12-13, "The Hallway Light (2)" (phone, Lullaby): "stands at the far end" was drawn SITTING; the footage read narrower
// than the phone's screen; a room-only take finished at -16 LUFS (mean -18.0, peaks -0.8). And: how long each step took.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { figurePoseOf, poseFrom, poseQuestion, poseFirst } from "../app/lib/figure-pose.ts";
import { fillBox, readCropDetect, aspectOf } from "../app/lib/still-fill.ts";
import { takeSound, ROOM_LEVEL, TAKE_ROOM_LUFS, TAKE_HAND_PEAK, TAKE_HAND_LIFT_MAX_DB } from "../app/lib/take.ts";

const src = (p: string) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const IDEA = "A phone films down a dark hallway at night. Lullaby stands at the far end, a smile that is too wide, head tilted.";
const STILL = "A dim upstairs hallway lit by one ceiling light, a long runner rug; Lullaby at the far end of the hall.";

test("standing is a pose: said, and asked", () => {
  const p = figurePoseOf("She stands at the far end of the hall");
  assert.deepEqual(p?.kinds, ["standing", "far"]);
  assert.ok(poseFirst(p).startsWith("STANDING UPRIGHT ON THEIR OWN FEET AT FULL HEIGHT — legs straight, feet flat on the floor"));
  assert.match(poseFirst(p), /NOT sitting, NOT kneeling, NOT crouching, NOT lying, never down on the floor/);
  assert.match(poseQuestion(p!), /standing upright/);
  assert.match(poseQuestion(p!), /standing, sitting, lying or crouched — and which way they face; a different one is false/);
});

test("the body's more particular posture wins over plain standing; back wins over facing", () => {
  assert.deepEqual(figurePoseOf("A man kneeling upright by the bed")?.kinds, ["crouched"]);
  assert.deepEqual(figurePoseOf("a gaunt woman is standing at the far end, back to camera, facing the wall")?.kinds, ["back", "standing", "far"]);
  assert.deepEqual(figurePoseOf("She is facing the camera, standing in the doorway")?.kinds, ["standing", "facing"]);
});

test("poseFrom: the writer's 'far end' and the idea's 'stands' are BOTH kept", () => {
  assert.deepEqual(figurePoseOf(STILL)?.kinds, ["far"]);
  const p = poseFrom(STILL, "", IDEA);
  assert.deepEqual(p?.kinds, ["far", "standing"]);
  assert.match(p!.words, /Lullaby stands at the far end/);
  // a later body never overrides the first one's
  assert.deepEqual(poseFrom("She sits on the stairs", IDEA)?.kinds, ["seated"]);
  assert.equal(poseFrom("", null, "a quiet room"), null);
});

test("every pose source in the makers reads through poseFrom", () => {
  assert.match(src("app/lib/take.server.ts"), /poseFrom\(take\.still, take\.beats\[0\], opts\.carried\?\.line, opts\.idea\)/);
  assert.match(src("app/lib/footage-film.server.ts"), /poseFrom\(d\.take\.still, d\.take\.beats\[0\], film\.moments\[i\]\?\.line, opts\.idea\)/);
  assert.match(src("app/lib/house-take.server.ts"), /poseFrom\(scare\.scene, scare\.beats\[0\], o\.stopIdea \?\? o\.idea\)/);
});

test("every redraw says the pose FIRST when one is known — pasted or lost, not only a wrong pose", () => {
  const s = src("app/lib/take.server.ts");
  assert.match(s, /const said = look\.pose \? poseFirst\(look\.pose\) : "";/);
  assert.match(s, /const rest = \(said \? fixed\.replace\(said, ""\) : fixed\)/);
  // (pose FIRST, then the lost features — "Hallway Light (2)": the features opening had pushed the standing sentence back)
  assert.ok(s.includes("const redrawPrompt = said || lit2 || lost1 ? `${said ? `${said} ` : \"\"}${misposed ? \"THE LAST PICTURE HAD THE POSE WRONG. \" : \"\"}${lost1 ? `${lost1} ` : \"\"}${lit2}${rest.trim()}` : fixed;"));
});

test("fillBox: exact shape by crop, never a border", () => {
  assert.equal(aspectOf("9:16"), 0.5625);
  assert.equal(aspectOf("match_input_image"), null);
  // already the shape
  assert.equal(fillBox(1080, 1920, "9:16"), null);
  // nano-banana-pro 2K 9:16 comes back a hair narrow: cut top and bottom
  assert.deepEqual(fillBox(1536, 2752, "9:16"), { w: 1536, h: 2730, x: 0, y: 11 });
  // a square picture for an upright take: cut the sides
  assert.deepEqual(fillBox(1024, 1024, "9:16"), { w: 576, h: 1024, x: 224, y: 0 });
  // a landscape take from an upright picture
  assert.deepEqual(fillBox(1080, 1920, "16:9"), { w: 1080, h: 606, x: 0, y: 657 });
});

test("fillBox: flat black bars are cut off first; a dark picture the detector ate into is not", () => {
  // pillarboxed 600-wide picture inside 864×1536 (bars 132 a side)
  const box = fillBox(864, 1536, "9:16", { w: 600, h: 1012, x: 132, y: 288 });
  assert.ok(box && box.x >= 132 && box.x + box.w <= 732, JSON.stringify(box));
  assert.ok(Math.abs(box!.w / box!.h - 0.5625) < 0.005);
  // a detector that found over 40% of a side "black" is ignored (only the shape is cut)
  assert.equal(fillBox(1080, 1920, "9:16", { w: 400, h: 1920, x: 340, y: 0 }), null);
  assert.deepEqual(readCropDetect("[Parsed_cropdetect_0] x1:0 crop=600:1012:132:288\n crop=598:1010:134:290"), { w: 598, h: 1010, x: 134, y: 290 });
  assert.equal(readCropDetect("nothing"), null);
});

test("every drawn picture is cut to the take's shape: first draw, redraw, edit", () => {
  const s = src("app/lib/take.server.ts");
  assert.match(s, /return await fillStill\(await persistRemote\(await repRun\("google\/nano-banana-pro"/);
  assert.match(s, /return fillStill\(await persistRemote\(await repRun\("google\/nano-banana", input\), "jpg"\), input\.aspect_ratio\);/);
  assert.match(s, /return kept === drawn \? kept : fillStill\(kept, input\.aspect_ratio\);/);
  assert.match(s, /cropdetect=limit=0\.02:round=2:skip=0:reset=0/);
});

test("a room-only take plays at about -30 LUFS, peaks under -6 dB, never turned up into hiss", () => {
  assert.equal(TAKE_ROOM_LUFS, -30);
  assert.deepEqual({ ...ROOM_LEVEL }, { maxBoost: 20, peak: 0.5, quietUnder: -50 });
  assert.equal(TAKE_HAND_PEAK, 0.5);
  assert.equal(TAKE_HAND_LIFT_MAX_DB, 20);
  // a near-silent room (-55.8) is lifted by 20 dB at most, never 40
  assert.match(takeSound({ lines: [], roomDb: -55.8, hasSound: true, hand: true }), /volume=20\.0dB\[amb\]/);
  assert.match(takeSound({ lines: [], roomDb: -19.4, hasSound: true, hand: true }), /alimiter=limit=0\.5\[a\]/);
  assert.match(src("app/lib/take.server.ts"), /if \(voiced\) await levelFilm\(outPath, -16, stingAt != null \? \{ peak: jumpLevel\(stingAt\)\.peak, measureTo: jumpLevel\(stingAt\)\.measureTo \} : \{\}\); else await levelFilm\(outPath, TAKE_ROOM_LUFS, stingAt != null \? jumpLevel\(stingAt\) : ROOM_LEVEL\);/);
  assert.match(src("app/lib/footage-film.server.ts"), /made\.some\(\(x\) => x\.m\.lines\?\.length\)\) await levelFilm\(path\.join\(dir, j\.name\), -16, joinedSting != null \? \{ peak: jumpLevel\(joinedSting - 1\)\.peak, measureTo: jumpLevel\(joinedSting - 1\)\.measureTo \} : \{\}\); else await levelFilm\(path\.join\(dir, j\.name\), TAKE_ROOM_LUFS, joinedSting != null \? jumpLevel\(joinedSting - 1\) : ROOM_LEVEL\)/);
  const lv = src("app/lib/film-loudness.server.ts");
  assert.match(lv, /o\.quietUnder != null && m\.i < o\.quietUnder \? Math\.min\(0, levelGain\(m, target, o\.maxBoost\)\)/);
  assert.match(lv, /alimiter=limit=\$\{o\.peak \?\? 0\.89\}/);
});

test("each step's seconds land in the take and in every moment's record", () => {
  const s = src("app/lib/take.server.ts");
  for (const k of ["words+still", "opens", "roll", "look+sound", "dress", "level"]) assert.ok(s.includes(`clock("${k}")`), k);
  assert.match(s, /castCheck, steps, \.\.\.\(rollLog\.length \? \{ rollLog \} : \{\}\), \.\.\.\(widened > 1 \? \{ widened \} : \{\}\) \}/);
  const f = src("app/lib/footage-film.server.ts");
  assert.match(f, /\.\.\.\(done\.steps \? \{ steps: done\.steps \} : \{\}\), \.\.\.\(done\.rollLog\?\.length \? \{ rollLog: done\.rollLog \} : \{\}\), \.\.\.\(done\.widened \? \{ widened: done\.widened \} : \{\}\), \.\.\.\(done\.prompts \? \{ prompts: done\.prompts \} : \{\}\) \}/);
});

test("fillBox: one dark edge is the picture's own, not a bar (the real 2K corridor stills)", () => {
  // cropdetect on the two 2K stills of the corridor A/B: a dark floor, a dark right wall — left whole but for the shape
  assert.deepEqual(fillBox(1536, 2752, "9:16", { w: 1536, h: 2504, x: 0, y: 0 }), { w: 1536, h: 2730, x: 0, y: 11 });
  assert.deepEqual(fillBox(1536, 2752, "9:16", { w: 1424, h: 2482, x: 0, y: 0 }), { w: 1536, h: 2730, x: 0, y: 11 });
});

test("a kept redraw names the first picture in the record", () => {
  assert.match(src("app/lib/take.server.ts"), /\{ check\.first = drawn; drawn = again; check\.kept = "again"; keptLit = null; \}/);
  assert.match(src("app/lib/footage-cast.ts"), /first\?: string;/);
});
