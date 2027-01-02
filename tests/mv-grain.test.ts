/* Film grain on a music video, and a shot that is not sung not looking sung (the owner, 2027-01-02). */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { GRAIN, grainArgs, grainFits, grainGraph, grainOn } from "../app/lib/mv-grain.ts";
import { QUIET_HANDS } from "../app/lib/mv-cast.ts";

const pipe = fs.readFileSync("app/lib/music-video-pipeline.server.ts", "utf8");
test("the strength they picked, on the light only, new every frame, at any shape", () => {
  assert.equal(GRAIN, 20);
  const g = grainGraph(720, 1280);
  assert.ok(g.includes("s=540x960") && g.includes("noise=alls=20:allf=t+u") && g.includes("c1_mode=normal:c2_mode=normal") && g.includes("scale=720:1280"));
  assert.ok(grainGraph(1280, 720).includes("d=1.50") && g.includes("loop=loop=-1:size=45") && grainGraph(1080, 1080).includes("s=810x810"));
  assert.ok(grainFits(720, 1280, 180) && grainFits(1080, 1920, 60) && !grainFits(1080, 1920, 180));
  assert.ok(grainOn({}) && !grainOn({ MV_GRAIN: "off" }));
  const a = grainArgs({ video: "v", song: "s", audio: "apad", seconds: 30, W: 720, H: 1280, output: "o" });
  assert.ok(a.join(" ").includes("-map [grained] -map 1:a -af apad -t 30.00"));
});
test("one pass, and a failed one never costs the video", () => {
  const at = pipe.indexOf("if (grainOn() && grainFits(W, H, total)) {"), copy = pipe.indexOf('"-c:v", "copy", "-c:a", "aac", "-b:a", "256k"', at);
  assert.ok(at > 0 && copy > at, "the plain last step is still there behind it");
});
test("a cut scene is told the hands are quiet too; a performance is not", () => {
  assert.match(QUIET_HANDS, /NOT a performance/);
  // ("dance with the others" put two strangers dancing behind him in an empty bakery: the re-film of 2027-01-02)
  assert.doesNotMatch(QUIET_HANDS, /with the others/); assert.match(QUIET_HANDS, /Nobody new comes into the shot/);
  assert.equal(pipe.split("${QUIET_HANDS}").length, 2);
  const broll = pipe.indexOf("music video — B-ROLL:");
  assert.ok(pipe.indexOf("${QUIET_HANDS}") > broll);
  assert.ok(pipe.includes("gesturing at the camera, talking with the hands"));
});

test("an empty hand moves with the rhythm only where the artist performs", async () => {
  const { handsLine } = await import("../app/lib/mv-cast.ts");
  assert.match(handsLine("a bakery kitchen", true), /moves with the rhythm/); assert.doesNotMatch(handsLine("a bakery kitchen", false), /rhythm/);
});

test("A THING HELD OR PLAYED STAYS HELD OR PLAYED (the rock walk: a no-singing shot told 'their hands rest' took the guitar out of a player's hands), and no writing appears that was not there", async () => {
  const cast = await import("../app/lib/mv-cast.ts");
  assert.match(cast.QUIET_HANDS, /A hand that holds or plays something in the first frame \(an instrument, a case, a wheel, a cup\) goes on holding or playing it to the last frame: it is never put down and never disappears\. EMPTY hands rest/);
  assert.doesNotMatch(cast.QUIET_HANDS, /\. Their hands rest/);
  assert.match(cast.HANDS_LINE_QUIET, /they keep hold of it to the last frame/);
  assert.match(cast.HANDS_LINE, /what a hand holds it keeps hold of/);
  const pipe = fs.readFileSync("app/lib/music-video-pipeline.server.ts", "utf8");
  assert.ok(pipe.includes("nothing taken off, put on or swapped. No sign, banner, logo or writing appears that is not in the first frame`;"), "in every shot: it rides on the line that keeps the clothes");
});
