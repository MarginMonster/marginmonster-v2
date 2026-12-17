import { test } from "node:test";
import assert from "node:assert/strict";
import { roomCheckNote } from "../app/lib/head-writer.ts";

test("round 9's faults are caught: Valentina speaking from the stairs, and the cut back to the stairs", () => {
  const scenes = [
    { where: "the living room", visual: "JAMAL and VALENTINA hang ornaments.", caption: "VALENTINA: Star's downstairs." },
    { where: "the basement stairs", visual: "JAMAL goes down the stairs.", caption: "JAMAL: It's freezing." },
    { where: "the basement", visual: "JAMAL crouches by the bins.", caption: "VALENTINA: The taped one." },
    { where: "the basement stairs", visual: "VALENTINA leans over the rail.", caption: "VALENTINA: Jamal?" },
    { where: "the basement", visual: "THE KEEPER charges JAMAL on VALENTINA's scream from the stairs.", caption: "" },
  ];
  const n = roomCheckNote(scenes, {});
  assert.match(n, /Shot 3: VALENTINA speaks but this shot does not show VALENTINA/);
  assert.match(n, /Shot 4: the film cuts BACK to "the basement stairs"/);
  assert.match(n, /Shot 5: the film cuts BACK to "the basement"/);
  assert.doesNotMatch(n, /Shot 1:|Shot 2:/);
  assert.equal(roomCheckNote(scenes, { ACTED_ROOM_CHECK: "off" }), "");
  assert.equal(roomCheckNote(scenes.slice(0, 2), {}), "");
});
