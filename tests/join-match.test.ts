import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs";
import { lightFilter, lightGap, quietAt, roomFilter, roomLevel, yuvIn } from "../app/lib/join-match.ts";
import { stretchToLength } from "../app/lib/lean-scenes.ts";
const f = (y: number, u = 126, v = 130) => ({ y, u, v });
test("the second take starts in the first one's light, and only when it is the same picture (12-24, \"Rule Nine Is Open\")", () => {
  assert.equal(lightGap([f(64)], [f(64.2)]), null); assert.equal(lightGap([f(64)], [f(110)]), null, "another picture: left alone");
  assert.equal(Math.round(lightGap([f(64), f(64)], [f(67), f(67)])!.y), -3);
  const g = lightFilter({ y: -3, u: 0, v: 0.5 }, 30); assert.match(g, /val-3\.00/); assert.match(g, /offset=0\[v\]/, "in step with its own sound");
  assert.deepEqual(yuvIn("lavfi.signalstats.YAVG=64.5\nlavfi.signalstats.UAVG=126\nlavfi.signalstats.VAVG=130"), [{ y: 64.5, u: 126, v: 130 }]);
});
test("its room is measured in the quiet, not the talk, and carried on", () => {
  const rate = 1000, a = new Float32Array(5000).fill(0.01); a.fill(0.5, 0, 2500); assert.ok(Math.abs(roomLevel(a, rate) + 40) < 1); assert.ok(quietAt(a, rate, 0.6) >= 2.4); assert.match(roomFilter(1, 0.6), /asplit.*areverse.*afade=t=out/);
  const s = fs.readFileSync("app/lib/lean-scenes.server.ts", "utf8"); assert.ok(s.includes("run: runFfmpeg, before: clips[i - 1]") && s.indexOf("matchJoin({") < s.indexOf("const frames = await assembleTestMovie"));
});
test("a minute asked is a minute, in quiet looks; half a minute is as it was (12-24)", () => {
  const sum = (x: number[]) => x.reduce((p, q) => p + q, 0), none = (n: number) => Array(n).fill(false);
  assert.equal(sum(stretchToLength([3, 4, 4, 3, 3, 4, 4, 3, 3, 3, 4, 4], none(12), 60)), 60); assert.equal(sum(stretchToLength([3, 4, 4, 3, 3], none(5), 30)), 22);
});
