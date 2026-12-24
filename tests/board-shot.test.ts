import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs";
import { boardShotAsk, boardShotLook, boardShotVerdict, mapOf, shotIn, wearIn, lightIn } from "../app/lib/board-shot.ts";
const story = "A chase.\n\nFIXED: Night. The market is at SCREEN RIGHT, the dark road at SCREEN LEFT.\nOMAR: a man.\n\nShot 1 [0-4s]: Wide.";
test("the board draws the writer's shot, with the film's map and the people's own clothes (12-23)", () => {
  assert.equal(mapOf(story), "Night. The market is at SCREEN RIGHT, the dark road at SCREEN LEFT."); assert.equal(mapOf("no map here"), "");
  const ask = boardShotAsk({ visual: "Wide, side view: OMAR walks toward the lights at screen right.", where: "Road: dark", map: mapOf(story), people: [{ name: "OMAR", wear: "a navy blazer" }], before: true, fix: "turn him round" });
  assert.match(ask, /side view: OMAR walks toward the lights at screen right/); assert.match(ask, /wearing a navy blazer/); assert.match(ask, /SCREEN RIGHT/); assert.match(ask, /turn him round/); assert.match(ask, /last reference image is the place they come from/);
  assert.doesNotMatch(ask, /two-shot|faces turned/i); assert.match(boardShotLook({ visual: "x", map: "", names: ["OMAR"] }), /OMAR are there once/);
});
test("a wrong picture says what to put right; one that cannot be read is kept", () => {
  assert.deepEqual(boardShotVerdict('{"bars":false,"way":true,"sides":true,"count":true,"why":""}'), { ok: true, faults: 0, why: "" });
  const v = boardShotVerdict('{"bars":true,"way":false,"sides":true,"count":true,"why":"lights are behind them"}')!; assert.equal(v.faults, 2); assert.match(v.why, /no black strips.*lights are behind them/); assert.equal(boardShotVerdict("sorry"), null);
  assert.equal(boardShotVerdict('{"bars":false,"way":true,"sides":true,"count":true,"far":false,"why":"the market is beside them"}')!.ok, false);
});
test("only the board's own job draws it, before the old two-shot", () => {
  const s = fs.readFileSync("app/lib/film-dialogue.server.ts", "utf8"); assert.ok(s.indexOf("const shot = had ? null : await boardShotOf(i, k, locOrder[0])") > s.indexOf("THE BOARD'S SEED JOB ENDS HERE"));
});

test("the shot is read whole from the writer's prompt, on lines or in one paragraph, without its talk (12-24)", () => {
  const one = "A film. FIXED: Night. Market at SCREEN RIGHT. There is one OMAR. OMAR: a man, navy blazer. The KEEPER: a tall figure. Shot 1 [0-4s]: Wide, side on. OMAR walks. OMAR says, warm: \"Ten minutes.\" Hard cut. Shot 2 [4-8s]: OMAR runs in. The KEEPER is at the dark left edge of frame. Hard cut. Shot 10 [8-9s]: End.";
  assert.equal(mapOf(one), "Night. Market at SCREEN RIGHT. There is one OMAR.");
  assert.equal(shotIn(one, 1), "Wide, side on. OMAR walks."); assert.equal(shotIn(one, 2), "OMAR runs in. The KEEPER is at the dark left edge of frame."); assert.equal(shotIn(one, 3), "");
});
test("four questions, two draws (12-24)", () => {
  const look = boardShotLook({ visual: "x", map: "", names: ["A"] }); assert.equal((look.match(/true\|false/g) || []).length, 4); assert.ok(fs.readFileSync("app/lib/film-dialogue.server.ts", "utf8").includes("n < 2; n++"));
});

test("the board wears the script's clothes, whoever plays it, and has the room's own things in it (12-24: black T-shirts, and a film about counting chairs with none)", () => {
  const cast = ["OMAR, a man in his thirties, wearing a rust-orange flannel shirt and jeans", "OMARA, a woman, wearing a red dress", "MEI, a woman with black hair"];
  assert.equal(wearIn(cast, "Omar"), "a rust-orange flannel shirt and jeans"); assert.equal(wearIn(cast, "MEI"), ""); assert.equal(wearIn(undefined, "X"), "");
  assert.match(boardShotAsk({ visual: "Wide.", where: "Cabin: two wooden chairs", map: "", people: [] }), /with every one of these things in view, as many as it says: Cabin: two wooden chairs/);
});

test("the hour and the light come first in what the artist is told (12-24: a night cabin drawn by day)", () => {
  const map = "One room, night. Clean rented cabin, pine walls. Centre: a round table under one warm hanging lamp, the only light. Screen right: stone fireplace.";
  assert.equal(lightIn(map), "One room, night. Centre: a round table under one warm hanging lamp, the only light."); assert.equal(lightIn("A room. A table."), "");
  const ask = boardShotAsk({ visual: "Wide.", where: "Cabin", map, people: [] }); assert.ok(ask.indexOf("THE HOUR AND THE LIGHT") < ask.indexOf("THE SHOT, exactly"));
});

test("the map is found however the writer marks it: \"FIXED:\", \"FIXED.\", \"FIXED —\" (12-24: a full stop hid the whole room and the night from the artist)", () => {
  for (const mark of ["FIXED:", "FIXED.", "FIXED —", "FIXED\n", "FIXED, one place:"]) assert.match(mapOf(`A cabin film.\n\n${mark} One room, night. Screen left: front door.\nOMAR: a man.\n\nShot 1 [0-3s]: Wide.`), /One room, night\. Screen left: front door\.$/, mark);
  assert.equal(mapOf("The lock is fixed. OMAR waits. Shot 1 [0-3s]: Wide."), "", "a word in the story is no mark");
});
