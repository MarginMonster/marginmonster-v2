import { test } from "node:test";
import assert from "node:assert/strict";
import { leanCalls, type LeanScriptShot } from "../app/lib/lean-scenes.ts";

test("round 9: a line called down the stairs by someone the shot never shows is heard, not seen", () => {
  const where = "the basement";
  const people = [{ name: "JAMAL", id: "tunde" }, { name: "VALENTINA", id: "valentina" }];
  const scenes: LeanScriptShot[] = [
    { visual: "JAMAL crouches by the bins, breath fogging.", caption: "JAMAL: Which one?", where },
    { visual: "JAMAL freezes in the dark.", caption: "VALENTINA: Jamal? I can't see a thing.", where },
  ];
  const [c] = leanCalls({ scenes, people, genre: "horror" });
  const second = c.shots[1].prompt;
  assert.match(second, /NOT in this picture — only heard, from off screen/);
  assert.doesNotMatch(c.shots[0].prompt, /only heard/);
});
