// THINGS MOVE ONLY BY HANDS in narrated clips (2026-12-20 — the hairenergy tester's door story: the blanket rose by itself).
import test from "node:test";
import assert from "node:assert/strict";
import { sceneActionsPrompt } from "../app/lib/ref-engines.ts";

test("both narrated motion briefs say things move only by a named person's hands, unless the narration says otherwise", () => {
  for (const filmed of [true, false]) {
    const p = sceneActionsPrompt([{ visual: "They hide under a blanket.", seconds: 6 }], { filmed });
    assert.match(p, /THINGS MOVE ONLY BY HANDS: a blanket, door, curtain or anything else moves only when a named person's hands move it/);
    assert.match(p, /unless the NARRATION says it does/);
  }
});
