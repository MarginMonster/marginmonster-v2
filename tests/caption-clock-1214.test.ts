import { test } from "node:test";
import assert from "node:assert/strict";

test("a caption keeps its clock time: \"11:58 pm\" is drawn 11:58, never 1158 — and drawtext is handed it escaped", async () => {
  const nc = await import("../app/lib/narrated-core.ts");
  assert.deepEqual(nc.saidUnits("At 11:58 pm: the bell rang."), ["At", "11:58", "pm,", "the", "bell", "rang."]);
  assert.equal(nc.drawableClock("3:30 left"), "3:30 left");
  assert.equal(nc.drawable("11:58"), "1158", "covers and posters keep their colon-free text");
  const f = nc.captionFilters([{ text: "AT 11:58 PM", t0: 0, t1: 1 }] as never, "bold", "C:/f.ttf", 720, 1280)[0];
  assert.ok(f.includes("text='AT 11\\:58 PM'"));
});
