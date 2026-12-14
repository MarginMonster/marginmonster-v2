import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { GLIMPSE_LINE, RUSH_LINE, glimpseLine, isGlimpse, thereFromStart } from "../app/lib/take.ts";
import { entranceOf, openingOf } from "../app/lib/figure-entrance.ts";

/* SHE STOOD THERE ALL TEN SECONDS (2026-12-13, camcorder "Behind the Hallway Door (2)", The Neighbour): the line said she
 * leans out at about 4 s and pulls back by about 5.5 s; the record said figure:"there" (the writer's there:true), the still
 * drew her whole in the doorway and the clip held her there to the end. A glimpse is read off the line's own verbs and
 * clock, and that outranks "there" and where she is named. */
const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const IDEA = "A TEST birthday: the family stand round the lit cake singing, the dark hallway doorway open behind them.";
const LINES = [
  "Mum, the birthday boy in his paper crown, and grandma stand round the lit cake singing as dad films; at about 4 seconds, in the hallway doorway behind them, a woman leans her head out past the frame, wide fixed smile, unblinking, and by about 5.5 seconds pulls back out of sight. Nobody turns; the boy blows out the candles, smoke rising, as the doorway stays empty to the last frame.",
  "The family sing round the cake, the dark hallway doorway open behind them; at about 4 seconds the woman leans her head out past the frame, smile fixed, and by about 5.5 seconds pulls it back out of sight; the candles go out.",
  "The family sing round the cake in the kitchen, the hallway door open behind them; at about 4 seconds a woman leans her head out past the door frame into the light, still and smiling, then at about 5.5 seconds pulls back into the dark.",
];

test("all three birthday lines are a glimpse — arrives AND leaves — even when the writer said there:true", () => {
  for (const line of LINES) {
    assert.ok(glimpseLine(line), line.slice(0, 50));
    assert.equal(thereFromStart({ who: "the woman", beats: ["The family sing.", "", ""], there: true }, line), false, line.slice(0, 50));
    assert.ok(isGlimpse({ beats: ["The family sing.", "", ""] }, line));
  }
});

test("…and each one's way in is the hallway doorway", () => {
  for (const line of LINES) assert.equal(openingOf(entranceOf(line, IDEA) || ""), "the hallway doorway", line.slice(0, 50));
});

test("the verbs and the clock that make a glimpse; a figure that simply stands is still there", () => {
  for (const w of ["she peers round the corner", "he peeks out from the wardrobe", "she steps back behind the curtain", "and then she is gone", "for a moment a face", "briefly at the window"]) assert.ok(GLIMPSE_LINE.test(w), w);
  for (const w of ["she stands at the end of the hall, smiling", "he sits on the bed facing the wall", "at about 4 seconds she turns her head", "at about 3 seconds she looks in and by about 5 seconds she has turned away"]) assert.ok(!GLIMPSE_LINE.test(w), w);
  assert.equal(thereFromStart({ who: "the woman", beats: ["The woman stands at the end of the hall, smiling.", "", ""] }, "she stands at the end of the hall, smiling, and does not move"), true);
  // the film asks with the moment's own line
  assert.ok(src("../app/lib/footage-film.server.ts").includes("thereFromStart(d.take, film.moments[i]?.line)"));
});

test("the light outranks a small likeness difference: a pasted or lost first is replaced unless the redraw's face is > 0.1 further", () => {
  const t = src("../app/lib/take.server.ts");
  assert.ok(t.includes("export const LIGHT_OVER_LIKENESS = 0.1;"));
  assert.ok(t.includes("(d2 <= (dist as number) || (forLight && d2 - (dist as number) <= LIGHT_OVER_LIKENESS))"));
});

/* A RUSH IS THERE (2026-12-13, phone + Lullaby + Jumpscare, "The Hallway Light (5)"): this line was recorded figure:"leaves",
 * entrance:true, the still drawn as an empty hall, and she peeked round a corner before the rush. A clock pair alone is not a
 * glimpse; "already stands", "is still", "rushes forward" are a figure that is THERE. */
const RUSH = "The phone films down the dark hallway; at the far end under the ceiling light the woman already stands facing the camera, head tilted hard to one side, her too-wide smile fixed; at about 4 seconds she is still, unmoving, and by about 7 seconds she rushes forward at an inhuman speed";

test("the Lullaby rush line is THERE from the start — not a glimpse, no way in", () => {
  assert.equal(glimpseLine(RUSH), false);
  assert.equal(isGlimpse({ beats: ["She stands at the far end.", "She is still.", "She rushes forward."] }, RUSH), false);
  assert.equal(thereFromStart({ who: "the woman", beats: ["The woman stands at the far end, facing the camera.", "", ""] }, RUSH), true);
  assert.equal(thereFromStart({ who: "the woman", beats: ["The phone films the hall.", "", ""], there: true }, RUSH), true);
  // the take only looks for a way in when the figure is not there (take.server.ts)
  assert.ok(src("../app/lib/take.server.ts").includes("const entrance = opts.carried && !opts.carried.there ? entranceOf("));
});

test("a rush is never 'leaves', even with a peek in it; a leave verb is still a glimpse", () => {
  for (const w of ["she lunges at the camera", "he charges straight down the hall", "her face fills the frame", "she runs toward the lens"]) assert.ok(RUSH_LINE.test(w), w);
  assert.equal(glimpseLine("she peeks round the corner, then rushes forward"), false);
  assert.equal(glimpseLine("she peeks round the corner and pulls back out of sight"), true);
  // the end frame is chosen with the moment's own line too
  assert.ok(src("../app/lib/footage-film.server.ts").includes("glimpse: isGlimpse(d.take, film.moments[i]?.line)"));
});
