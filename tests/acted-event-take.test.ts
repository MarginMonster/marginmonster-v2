import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { actedEventTakeOn, creatureActsIn, eventCastOf } from "../app/lib/acted-event-take.ts";

test("the horror ending is filmed from the cast's own pictures, the creature marked", () => {
  const cast = eventCastOf([
    { name: "Daniel", faceUrl: "/renders/cav-abc_0.jpg" },
    { name: "MEI", faceUrl: "/avatars/mei_0.jpg?v=3" },
    { name: "Grey", faceUrl: "/avatars/grey_0.jpg?v=3", kind: "monster" },
    { name: "", faceUrl: "/avatars/raj_0.jpg" },
  ], "https://example.test");
  assert.equal(cast.length, 3);
  assert.deepEqual(cast[0], { name: "Daniel", imgs: ["https://example.test/renders/cav-abc_0.jpg"] });
  assert.ok(cast[1].imgs[0].includes("/cast-elements/mei/front.jpg") && !cast[1].creature);
  assert.ok(cast[2].creature && cast[2].imgs[0].includes("/cast-elements/grey/front.jpg"));
});

test("it can be switched off, and the render falls back to the old clip on any failure", () => {
  assert.equal(actedEventTakeOn({}), true);
  assert.equal(actedEventTakeOn({ ACTED_HORROR_EVENT_TAKE: "off" }), false);
  const src = readFileSync(new URL("../app/lib/film-dialogue.server.ts", import.meta.url), "utf8");
  assert.ok(src.includes("const clipUrl = eventUrl || await dialogueClip(beatEngine, seedAbs, prompt, `testmovie-${i}`, clipSecs, aspect, undefined, alive, endImage);"));
  assert.ok(src.includes("horror && silent && (i === treatment.scenes.length - 1 || creatureActsIn(scene.visual, castActors))"));
});

test("every shot the creature acts in is a creature moment, not only the last (12-17)", () => {
  const actors = [{ name: "Daniel", faceUrl: "/x.jpg" }, { name: "Grey", faceUrl: "/avatars/grey_0.jpg", kind: "monster" }];
  assert.equal(creatureActsIn("Grey lurches out from behind the boxes toward Mei", actors), true);
  assert.equal(creatureActsIn("Daniel grabs the torch from the shelf", actors), false);
  assert.equal(creatureActsIn("Grey is a dark shape far behind them", actors), false);
});
