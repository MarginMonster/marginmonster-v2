// WHAT OPENED STAYS OPEN (2026-12-20 — the Room Nine rerun: the bathroom door that shot 10 opened was shut again in shot 12).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { leanCalls } from "../app/lib/lean-scenes.ts";

const J = JSON.parse(fs.readFileSync(new URL("./fixtures/room-nine-script.json", import.meta.url), "utf8"));
const words = (env: Record<string, string | undefined>) => {
  const was = { ...process.env };
  Object.assign(process.env, env);
  for (const k of Object.keys(env)) if (env[k] === undefined) delete process.env[k];
  try {
    const shots = leanCalls({ scenes: J.scenes, people: J.people, genre: "horror", targetSeconds: 60 } as never).flatMap((c) => c.shots);
    return (n: number) => shots.filter((s) => s.index === n - 1).map((s) => String(s.plain ?? s.prompt)).join(" ");
  } finally {
    for (const k of Object.keys(process.env)) if (!(k in was)) delete process.env[k];
    Object.assign(process.env, was);
  }
};

test("a door that opened stands open in the later wide and medium shots of that place, and nowhere else", () => {
  const at = words({ LEAN_STATE_CARRY: undefined });
  assert.match(at(12), /The bathroom door stands open\./, "the medium shot after the reveal");
  assert.doesNotMatch(at(9), /stands open/, "before it opens");
  assert.doesNotMatch(at(10), /stands open/, "the shot that opens it");
  assert.doesNotMatch(at(11), /The bathroom door stands open/, "a shot that already names the doorway");
  for (const n of [13, 15, 16]) assert.doesNotMatch(at(n), /stands open/, `close shot ${n}`);
});

test("the switch", () => {
  assert.doesNotMatch(words({ LEAN_STATE_CARRY: "off" })(12), /stands open/);
});
