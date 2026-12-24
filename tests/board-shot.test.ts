import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs";
import { boardShotAsk, boardShotLook, boardShotVerdict, mapOf, shotIn } from "../app/lib/board-shot.ts";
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
  const s = fs.readFileSync("app/lib/film-dialogue.server.ts", "utf8"); assert.ok(s.indexOf("const shot = had ? null : await boardShotOf(i, k)") > s.indexOf("THE BOARD'S SEED JOB ENDS HERE"));
});

test("the shot is read whole from the writer's prompt, on lines or in one paragraph, without its talk (12-24)", () => {
  const one = "A film. FIXED: Night. Market at SCREEN RIGHT. There is one OMAR. OMAR: a man, navy blazer. The KEEPER: a tall figure. Shot 1 [0-4s]: Wide, side on. OMAR walks. OMAR says, warm: \"Ten minutes.\" Hard cut. Shot 2 [4-8s]: OMAR runs in. The KEEPER is at the dark left edge of frame. Hard cut. Shot 10 [8-9s]: End.";
  assert.equal(mapOf(one), "Night. Market at SCREEN RIGHT. There is one OMAR.");
  assert.equal(shotIn(one, 1), "Wide, side on. OMAR walks."); assert.equal(shotIn(one, 2), "OMAR runs in. The KEEPER is at the dark left edge of frame."); assert.equal(shotIn(one, 3), "");
});

test("walking across the road the shot has them walk along is drawn again, and says how (12-24)", () => {
  const v = boardShotVerdict('{"bars":false,"way":true,"sides":true,"count":true,"far":true,"along":false,"why":""}')!; assert.equal(v.ok, false); assert.match(v.why, /road runs left to right/);
});

test("one jacket on the rack is one jacket (12-24)", () => {
  const v = boardShotVerdict('{"bars":false,"way":true,"sides":true,"count":true,"far":true,"along":true,"things":false,"why":""}')!; assert.equal(v.ok, false); assert.match(v.why, /draw only that one/);
});
