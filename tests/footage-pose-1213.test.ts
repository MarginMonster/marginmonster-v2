// 2026-12-13, "The Corridor Turn" (POV, Crook): the idea's pose and manner win over the portrait's; the POV only walks;
// who is there never changes.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { figurePoseOf, poseLine, OUTLINE_READS, IDEA_WORDS_KEPT } from "../app/lib/figure-pose.ts";
import { castHeld, castThing, castLitFix, CAST_LIT_QUESTION, CAST_LIT_QUESTION_BACK, FIGURE_READS } from "../app/lib/footage-cast.ts";
import { takeStillPrompt, POV_WALK, SAME_ONE, oneTakePrompt, takeWriterBrief } from "../app/lib/take.ts";

const src = (p: string) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const IDEA = "She stands at the corridor's end, back to camera, facing the wall. At about 6 seconds she slowly turns her head.";

test("figurePoseOf: back views hide the face; sitting, lying, crouched, far, half-hidden are named; none → null", () => {
  const back = figurePoseOf(IDEA)!;
  assert.deepEqual(back.kinds, ["back", "standing"]);
  assert.equal(back.hidesFace, true);
  assert.match(back.words, /back to camera, facing the wall/);
  assert.deepEqual(figurePoseOf("A man sits on the edge of the bed")!.kinds, ["seated"]);
  assert.deepEqual(figurePoseOf("she is lying on the kitchen floor")!.kinds, ["lying"]);
  assert.deepEqual(figurePoseOf("a child crouched under the table")!.kinds, ["crouched"]);
  assert.deepEqual(figurePoseOf("a figure in the distance on the road")!.kinds, ["far"]);
  assert.deepEqual(figurePoseOf("she peeks out from behind the door")!.kinds, ["half"]);
  assert.equal(figurePoseOf("Something comes out from behind the door"), null);
  assert.equal(figurePoseOf("Something knocks twice"), null);
  assert.equal(figurePoseOf(undefined, ""), null);
});

test("castHeld with a pose: the words' phrase, the portrait is WHO only, and a back view asks for the outline", () => {
  const p = figurePoseOf(IDEA);
  const h = castHeld("the reference image", "", p);
  assert.match(h, /back to camera, facing the wall/);
  assert.match(h, /the pose and the way it faces are the words', whatever it shows/);
  assert.ok(h.includes(OUTLINE_READS) && !h.includes(FIGURE_READS));
  assert.ok(castHeld("the reference image", "", figurePoseOf("a man sits on the bed")).includes(FIGURE_READS));
  assert.equal(castHeld("the reference image", ""), castHeld("the reference image", "", null));
  assert.match(poseLine(p), /gives WHO they are ONLY/);
  assert.match(takeStillPrompt({ still: IDEA, genre: "scare" } as never, "9:16", true, "", p), /seen FROM BEHIND/);
});

test("the look after the draw never 'fixes' a deliberate back view; the likeness look is skipped for it", () => {
  assert.notEqual(CAST_LIT_QUESTION_BACK, CAST_LIT_QUESTION);
  assert.match(CAST_LIT_QUESTION_BACK, /a hidden face is NOT a fault/);
  assert.match(castLitFix("dark", true, false, true), /still seen from behind, the face never turned round/);
  assert.match(castLitFix("dark", true, false), /face and outline read/);
  const s = src("app/lib/take.server.ts");
  assert.match(s, /const back = !!\(look\.backView \|\| look\.pose\?\.hidesFace\);\n    const stock = back \? null : stockPortrait\(look\.cast\)/);
  assert.match(s, /castLitQuestion\(\{ backView, pose, \.\.\.\(signature \? \{ signature \} : \{\}\), \.\.\.\(marks \? \{ marks \} : \{\}\), \.\.\.\(colouring \? \{ colouring \} : \{\}\) \}\)/);
  assert.ok(castLitQuestion({ backView: true }).startsWith(CAST_LIT_QUESTION_BACK.slice(0, 60)) && castLitQuestion({ backView: true }) === CAST_LIT_QUESTION_BACK);
  assert.match(s, /poseFrom\(take\.still, take\.beats\[0\], opts\.carried\?\.line, opts\.idea\)/);
  assert.match(src("app/lib/house-take.server.ts"), /poseFrom\(scare\.scene, /);
  assert.match(src("app/lib/footage-film.ts"), /castHeld\(castWhich, cast\.light \|\| "", pose\)/);
});

test("the idea's manner wins over the figure's own way of moving", () => {
  const t = castThing({ id: "crook", name: "Crook", look: "a gaunt woman", pic: "/avatars/crook_0.jpg", moves: "jerks and snaps between poses" });
  assert.match(t, /Only where the idea does not say how it moves, it moves like this: jerks and snaps between poses/);
  assert.match(t, /the idea's own words for how \(slowly, suddenly…\) always win/);
  assert.ok(takeWriterBrief(IDEA, "pov").includes(IDEA_WORDS_KEPT));
  assert.match(src("app/lib/footage-film.ts"), /\[ONE_TAKE_SHOT, IDEA_WORDS_KEPT\]/);
});

test("a POV one take only walks, and who is there stays who they are", () => {
  const take = { title: "t", who: "she", still: IDEA, opens: "", first: "the corridor", finds: "finds her", stops: "", beats: ["she stands, back to camera", "she slowly turns her head", "she stays"], sound: "hum", genre: "scare", seconds: 10 } as never;
  const p = oneTakePrompt(take, "pov", "the first frame", { opening: true, there: true, seen: true } as never);
  assert.ok(p.includes(POV_WALK), "pov walk");
  assert.ok(p.includes(SAME_ONE), "same one");
  assert.ok(p.length <= 2500);
  const phone = oneTakePrompt(take, "phone", "the first frame", { opening: true, there: true, seen: true } as never);
  assert.ok(!phone.includes(POV_WALK) && phone.includes(SAME_ONE));
});

// ---- "The Hallway Light" (phone, Lullaby) ----
import { holdThere, ideaPlacesThem } from "../app/lib/stop-point.ts";
import { castSignature, heldSignature } from "../app/lib/figure-pose.ts";
import { castRollQuestion, readCastRoll } from "../app/lib/footage-cast.ts";
import { takeSound, TAKE_HAND_ROOM_DB, HAND_SOUND } from "../app/lib/take.ts";
import { PREVIEW_STOCK_CHARACTERS, STOCK_CHARACTERS } from "../app/lib/stock-characters.ts";

const HALL = "A woman with black eyes and a smile that is too wide stands at the far end under the hallway light, facing the camera. She does not move.";
test("holdThere: an idea that puts them there with no way in — there:true, the invented empty start taken out", () => {
  assert.equal(ideaPlacesThem(HALL), true);
  assert.equal(ideaPlacesThem("A woman steps out of the bathroom and stands there"), false);
  assert.equal(ideaPlacesThem("Something knocks twice"), false);
  const { take, cut } = holdThere({ still: "The hallway stretches empty under its lone light; at about 4 seconds the woman is already there.", beats: ["The hallway is empty. At about 2 seconds she appears at the far end.", "She smiles.", "She stays."] }, HALL);
  assert.equal(take.there, true);
  assert.equal(cut.length, 4);
  for (const w of [take.still, take.beats[0]]) assert.doesNotMatch(w, /empty|appears|already there/i);
  assert.match(take.still, /stands at the far end under the hallway light, facing the camera/);
  assert.deepEqual(take.beats.slice(1), ["She smiles.", "She stays."]);
  // (an empty wheelchair is not an emptied place)
  assert.equal(holdThere({ still: "She stands beside an empty wheelchair.", beats: ["a", "b", "c"] }, HALL).cut.length, 0);
  assert.match(src("app/lib/footage-film.server.ts"), /const held = holdThere\(d0\.take, opts\.idea\)/);
});

test("a stock figure's signature is held on the take's clock (2026-12-13: a constant at the end drifted)", () => {
  const lul = [...STOCK_CHARACTERS, ...PREVIEW_STOCK_CHARACTERS].find((a) => a.id === "lullaby")!;
  const k = castSignature(lul.continuity);
  assert.match(k, /smile, which is far too wide/);
  assert.match(k, /the tilted head/);
  assert.equal(castSignature(""), "");
  const take = { title: "t", who: "she", still: HALL, opens: "", first: "the carpet", finds: "", stops: "", beats: [HALL, HALL, HALL], sound: "hum", genre: "scare", seconds: 10 } as never;
  const p = oneTakePrompt(take, "phone", "the first frame", { opening: true, there: true, seen: true, asIs: HALL, keeps: k } as never);
  assert.ok(p.includes(heldSignature(k, 10)) && p.length <= 2400);
  assert.match(p, /never silence\. No voice, no music\.$/);
  assert.match(src("app/lib/take.server.ts"), /castSignature\(AVATAR_BY_ID\[signed\.id\]\?\.continuity, faceHidden\)/);
});

test("the finished clip is looked at for who and their signature, and recorded (never rolled again)", () => {
  assert.match(castRollQuestion("her too-wide smile; the tilted head"), /her too-wide smile; the tilted head/);
  assert.deepEqual(readCastRoll('{"seen":true,"same":false,"missing":["tilted head","wide smile"],"why":"upright"}'), { seen: true, same: false, missing: ["tilted head", "wide smile"], why: "upright" });
  assert.equal(readCastRoll("no"), null);
  const s = src("app/lib/take.server.ts");
  assert.match(s, /castRollLook\(path\.join\(dir, rawName\)/);
  assert.match(s, /kept: "recorded"/);
  const a = src("app/routes/web.archive.tsx");
  assert.match(a, /castCheck = m\.castCheck \?\? null/);
  assert.match(a, /castCheck: x\.castCheck \?\? null/);
});

test("a hand-held take keeps its room: -30 dB target, a room-tone floor, and the direction asks for the sound", () => {
  assert.equal(TAKE_HAND_ROOM_DB, -30);
  assert.match(takeSound({ lines: [], roomDb: -86, hasSound: true, hand: true }), /volume=0\.0dB\[amb\].*volume=5dB\[hiss\]/);
  assert.match(takeSound({ lines: [], roomDb: -62, hasSound: true, hand: true }), /volume=20\.0dB\[amb\].*volume=-17dB\[hiss\]/);
  assert.match(takeSound({ lines: [], roomDb: -40, hasSound: true, hand: true }), /volume=10\.0dB\[amb\]/);
  assert.match(takeSound({ lines: [], roomDb: -86, hasSound: true }), /volume=-17dB\[hiss\]/);
  assert.match(takeSound({ lines: [], roomDb: -40, hasSound: true }), /volume=6\.0dB\[amb\]/);
  assert.match(src("app/lib/take.server.ts"), /const roomed = !voiced && handHeld \? await roomTake\(rawName, true\) : null;/);
  assert.ok(HAND_SOUND.includes("never silence"));
});

// ---- "Corridor, Back Turned" (POV, Crook, on fa196f9a) ----
import { poseFirst } from "../app/lib/figure-pose.ts";
import { castLitQuestion, readCastLit } from "../app/lib/footage-cast.ts";
import { clauseCut } from "../app/lib/clause-cut.ts";
import { FOOTAGE_LIMITS, FOOTAGE_LINE_AIM, footageScenePrompt } from "../app/lib/footage-film.ts";
import { TAKE_HAND_PEAK } from "../app/lib/take.ts";

const CORRIDOR = "I walk down the old hospital corridor with my flashlight; a gaunt woman is standing at the far end, back to camera, facing the wall, and at about 6 seconds she slowly turns her head to look at me.";
test("the pose is the first frame's — the later turn is not part of it, and the words are said once", () => {
  const p = figurePoseOf(CORRIDOR)!;
  assert.equal(p.words, "a gaunt woman is standing at the far end, back to camera, facing the wall");
  assert.equal(p.hidesFace, true);
  assert.equal(figurePoseOf("A man sits on the edge of the bed, then stands up and walks out")!.words, "A man sits on the edge of the bed");
});

test("the film's still says the pose FIRST — from the line when the writer's still lost it", () => {
  const film = { kind: "scare", camera: "pov", aspect: "9:16", place: "A TEST corridor.", thing: "a TEST gaunt woman", filmer: "" } as never;
  const still = "The beam runs down the TEST corridor to its far end, where a gaunt woman stands motionless.";
  const withPose = footageScenePrompt(film, { still, seen: true, pose: figurePoseOf(CORRIDOR) }, 0, { on: true, only: true, light: "" });
  assert.ok(withPose.startsWith(`${poseFirst(figurePoseOf(CORRIDOR))} Vertical 9:16 picture filling the whole upright frame edge to edge`));
  assert.ok(!footageScenePrompt(film, { still: "The beam runs down the TEST corridor.", seen: true, pose: null }, 0, { on: true, only: true, light: "" }).includes("FIRST, HOW THEY ARE"));
  assert.match(src("app/lib/footage-film.server.ts"), /poseFrom\(d\.take\.still, d\.take\.beats\[0\], film\.moments\[i\]\?\.line, opts\.idea\)/);
});

test("the after-still look asks the pose; a wrong pose is the ONE redraw, pose first; recorded", () => {
  const p = figurePoseOf(CORRIDOR)!;
  const q = castLitQuestion({ backView: true, pose: p });
  assert.match(q, /THREE: is the figure posed as these words say/);
  assert.match(q, /"posed": true or false/);
  assert.ok(!castLitQuestion({}).includes("THREE"));
  assert.equal(readCastLit('{"pasted":false,"visible":true,"posed":false,"why":"she faces the lens"}')!.posed, false);
  assert.equal(readCastLit('{"pasted":false,"visible":true,"why":"ok"}')!.posed, true);
  const s = src("app/lib/take.server.ts");
  const fn = s.slice(s.indexOf("export async function drawClothed("), s.indexOf("export async function castRollLook("));
  assert.match(fn, /if \(lit\?\.pasted \|\| lost \|\| misposed \|\| unsigned \|\| unlike \|\| stamped \|\| doubled\) \{/);
  assert.ok(fn.includes("${said ? `${said} ` : \"\"}${misposed ? \"THE LAST PICTURE HAD THE POSE WRONG. \" : \"\"}"));
  assert.match(fn, /const said = look\.pose \? poseFirst\(look\.pose\) : "";/);
  assert.equal(fn.slice(0, fn.indexOf("} else if (look.marks || look.entrance)")).split("await drawPicture(").length - 1, 3, "three stills at most — the third for a pose alone");
  assert.match(fn, /\.\.\.\(look\.pose \? \{ pose: lit\.posed \} : \{\}\)/);
});

test("the line: up to 400, the writer aims under it, and nothing is ever cut mid-word", () => {
  assert.equal(FOOTAGE_LIMITS.line, 400);
  assert.ok(FOOTAGE_LINE_AIM < FOOTAGE_LIMITS.line);
  assert.equal(clauseCut(CORRIDOR, 180), "I walk down the old hospital corridor with my flashlight; a gaunt woman is standing at the far end, back to camera, facing the wall");
  assert.equal(clauseCut("abc defghij klmnop", 12), "abc defghij");
  assert.equal(clauseCut(CORRIDOR, 400), CORRIDOR);
  const ff = src("app/lib/footage-film.ts");
  assert.match(ff, /const line = words\(m\.line, FOOTAGE_LIMITS\.line\);/);
  assert.match(ff, /const words = \(s: unknown, max: number\): string => clauseCut\(/);
  assert.match(ff, /about \$\{FOOTAGE_LINE_AIM\} characters, never more than \$\{FOOTAGE_LIMITS\.line\}/);
  assert.match(src("app/routes/web.found-footage.tsx"), /className="ff-vf-line" value=\{m\.line\} maxLength=\{FOOTAGE_LIMITS\.line\}/);
  assert.match(src("app/lib/take.ts"), /const one = \(s: unknown, max: number\) => clauseCut\(/);
});

test("the moment's own looks reach the piece's record; a loud hand-held room comes down to -30", () => {
  const s = src("app/lib/footage-film.server.ts");
  assert.match(s, /\.\.\.\(done\.castCheck\?\.length \? \{ castCheck: done\.castCheck \} : \{\}\)/);
  assert.match(s, /made\.flatMap\(\(x\) => \(x\.m\.castCheck \|\| \[\]\)/);
  assert.match(takeSound({ lines: [], roomDb: -19.4, hasSound: true, hand: true }), /volume=-10\.6dB\[amb\]/);
  assert.match(takeSound({ lines: [], roomDb: -19.4, hasSound: true, hand: true }), new RegExp(`limit=${TAKE_HAND_PEAK}\\[a\\]`));
  assert.match(takeSound({ lines: [], roomDb: -19.4, hasSound: true }), /volume=0\.0dB\[amb\].*limit=0\.9\[a\]/);
});
