// 2026-12-20 — the review of the Room Nine rerun: dead-still close inserts, and every 5th frame repeated (24 fps takes at 30).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { leanCalls, guidePrompt, creepIn, CREEP_IN } from "../app/lib/lean-scenes.ts";
import { allAt24, rateOf } from "../app/lib/film-finish.ts";

const J = JSON.parse(fs.readFileSync(new URL("./fixtures/room-nine-script.json", import.meta.url), "utf8"));
// (what each shot is told, by its index in the script: the SHOTS lines of the words sent)
const sentWith = (env: Record<string, string | undefined>) => {
  const was = process.env.LEAN_CREEP_IN;
  if (env.LEAN_CREEP_IN === undefined) delete process.env.LEAN_CREEP_IN; else process.env.LEAN_CREEP_IN = env.LEAN_CREEP_IN;
  try {
    const out = new Map<number, string>();
    for (const c of leanCalls({ scenes: J.scenes, people: J.people, genre: "horror", targetSeconds: 60 } as never)) {
      const lines = guidePrompt(c, "horror").split("\n").filter((l) => /^\d+\u2013\d+ s: /.test(l));
      c.shots.forEach((s, k) => out.set(s.index + 1, lines[k] || ""));
    }
    return out;
  } finally { if (was === undefined) delete process.env.LEAN_CREEP_IN; else process.env.LEAN_CREEP_IN = was; }
};

test("a silent close, a silent medium of nobody, and the creature standing alone creep in; a spoken shot and a jump scare do not", () => {
  const at = sentWith({ LEAN_CREEP_IN: undefined });
  // (11: Mary standing alone in the doorway; 15: her jump scare, inches from the lens — the camera stays with her move)
  for (const n of [3, 5, 8, 10, 11, 13]) assert.ok(String(at.get(n)).endsWith(CREEP_IN), `shot ${n}: ${at.get(n)}`);
  for (const n of [1, 2, 4, 9, 12, 15, 16, 17]) assert.ok(!String(at.get(n)).includes(CREEP_IN), `shot ${n}: ${at.get(n)}`);
  assert.ok(![...sentWith({ LEAN_CREEP_IN: "off" }).values()].some((l) => l.includes(CREEP_IN)));
  // (never in the shot's own words: the engine reads "creeps" as somebody moving)
  assert.ok(!leanCalls({ scenes: J.scenes, people: J.people, genre: "horror", targetSeconds: 60 } as never).some((c) => c.shots.some((s) => String(s.plain ?? s.prompt).includes(CREEP_IN))));
});

test("a wide of nobody, and a shot the writer keeps Still, keep their stillness", () => {
  const call = { elements: [], shots: [{ index: 0, kind: "silent", frame: "own", turns: [], seconds: 3, prompt: "", shows: [] }, { index: 1, kind: "silent", frame: "own", turns: [], seconds: 3, prompt: "", shows: [] }] } as never;
  assert.deepEqual(creepIn(call, ["Wide: the empty dark sidewalk. Nobody on it. Still. Nobody speaks.", "Close on the door. Still. Nobody speaks."], {}), ["Wide: the empty dark sidewalk. Nobody on it. Still. Nobody speaks.", "Close on the door. Still. Nobody speaks."]);
});
test("24p only when every take was made at 24", () => {
  assert.equal(allAt24([rateOf("24/1"), rateOf("24/1"), rateOf("24/1")]), true);
  assert.equal(allAt24([rateOf("24/1"), rateOf("30/1")]), false);
  assert.equal(allAt24([rateOf("24/1"), null]), false);
});

test("the lean finish drops the repeated frame in the grain's own encode, and alone when there is no grain", () => {
  const src = fs.readFileSync(new URL("../app/lib/lean-scenes.server.ts", import.meta.url), "utf8");
  assert.match(src, /process\.env\.LEAN_24P !== "off"/);
  assert.match(src, /\$\{at24 \? "decimate=cycle=5," : ""\}noise=alls=\$\{amount\}:allf=t/);
  assert.match(src, /if \(at24 && process\.env\.LEAN_GRAIN === "off"\)/);
});
