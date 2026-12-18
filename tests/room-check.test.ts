import { test } from "node:test";
import assert from "node:assert/strict";
import { roomCheckNote } from "../app/lib/head-writer.ts";

test("round 9's faults are caught: Valentina speaking from the stairs, and the cut back to the stairs", () => {
  const scenes = [
    { where: "the living room — tree, sofa", visual: "JAMAL and VALENTINA hang ornaments.", caption: "VALENTINA: Star's downstairs." },
    { where: "the basement stairs — bare wood", visual: "JAMAL goes down the stairs.", caption: "JAMAL: It's freezing." },
    { where: "the basement — concrete", visual: "JAMAL crouches by the bins.", caption: "VALENTINA: The taped one." },
    { where: "the basement stairs — bare wood", visual: "VALENTINA leans over the rail.", caption: "VALENTINA: Jamal?" },
    { where: "the basement — concrete", visual: "THE KEEPER charges JAMAL on VALENTINA's scream from the stairs.", caption: "" },
  ];
  const n = roomCheckNote(scenes, {});
  assert.match(n, /Shot 3: VALENTINA speaks but this shot does not show VALENTINA/);
  assert.match(n, /Shot 4: the film cuts BACK to "the basement stairs — bare wood"/);
  assert.match(n, /Shot 5: the film cuts BACK to "the basement — concrete"/);
  assert.doesNotMatch(n, /Shot 1:|Shot 2:/);
  assert.equal(roomCheckNote(scenes, { ACTED_ROOM_CHECK: "off" }), "");
  assert.equal(roomCheckNote(scenes.slice(0, 2), {}), "");
});

test("round 10's fault: the creature only ever 'a pale shape' — never named, never drawn", () => {
  const scenes = [
    { where: "the basement — concrete", visual: "DANIEL pulls the chain; in the far corner a pale shape shifts.", caption: "" },
    { where: "the basement — concrete", visual: "Two pale bare feet lurch at DANIEL.", caption: "" },
  ];
  assert.match(roomCheckNote(scenes, {}, ["Daniel", "Lullaby — a pale girl"]), /Lullaby is never NAMED/);
  assert.doesNotMatch(roomCheckNote(scenes, {}, ["Daniel", "Lullaby — a pale girl"]), /Daniel is never/);
  assert.equal(roomCheckNote([{ where: "the cellar — bare concrete", visual: "LULLABY, a pale shape, in the corner.", caption: "" }], {}, ["Lullaby"]), "");
  assert.match(roomCheckNote([{ where: "b", visual: "a lullaby hums", caption: "" }], {}, ["Lullaby"]), /never NAMED/);
});

import { nameTheUnnamed } from "../app/lib/head-writer.ts";
test("backstop: the unnamed creature gets its name in the shots that call it a shape", () => {
  const out = nameTheUnnamed([{ visual: "DANIEL by the bins." }, { visual: "In the corner a pale shape shifts." }, { visual: "Two pale bare feet lurch at him." }], ["Daniel", "Lullaby — a girl"], {});
  assert.equal(out[0].visual, "DANIEL by the bins.");
  assert.match(out[1].visual, /LULLABY \(a pale shape\)/);
  assert.match(out[2].visual, /LULLABY \(Two pale bare feet\)/);
  assert.equal(nameTheUnnamed([{ visual: "LULLABY waits. A pale shape." }], ["Lullaby"], {})[0].visual, "LULLABY waits. A pale shape.");
});

test("a bare WHERE is flagged (round 11's basement became a den)", () => {
  assert.match(roomCheckNote([{ where: "the basement", visual: "DANIEL looks.", caption: "" }], {}), /WHERE "the basement" is too bare/);
  assert.equal(roomCheckNote([{ where: "the unfinished basement — bare concrete, shelves", visual: "DANIEL looks.", caption: "" }], {}), "");
});

test("a cast entry with its description after a comma: only the NAME is used (round 12's caps-description bug)", () => {
  const cast = ["JAMAL, a magnetic Black man in his early thirties, wearing a dark green knit sweater", "The Keeper — a tall robed figure"];
  const scenes = [{ where: "the cellar — bare concrete", visual: "JAMAL digs; THE KEEPER waits in the corner.", caption: "" }];
  assert.equal(roomCheckNote(scenes, {}, cast), "");
  assert.deepEqual(nameTheUnnamed(scenes, cast, {}), scenes);
  assert.match(roomCheckNote([{ where: "the cellar — bare concrete", visual: "A figure in the corner.", caption: "" }], {}, cast), /^ROOM CHECK[\s\S]*JAMAL is never NAMED[\s\S]*"JAMAL"/);
});

import { presentOnlyLines } from "../app/lib/head-writer.ts";
test("no talking from another room: Valentina's lines down the stairs are dropped, Jamal's stay (round 12)", () => {
  const scenes = [
    { where: "the stairs — bare wood", visual: "JAMAL goes down while VALENTINA waits in the doorway.", caption: "VALENTINA: Grab it and come back." },
    { where: "the basement — concrete", visual: "JAMAL stands rigid among the bins.", caption: "VALENTINA: Why? Jamal, why?" },
    { where: "the basement — concrete", visual: "JAMAL backs away, VALENTINA's voice from the stairs.", caption: "JAMAL: Val — stay up there." },
    { where: "the basement — concrete", visual: "THE KEEPER in the corner.", caption: "VALENTINA: Jamal?!" },
  ];
  const r = presentOnlyLines(scenes, {});
  assert.equal(r.scenes[0].caption, "VALENTINA: Grab it and come back.");
  assert.equal(r.scenes[1].caption, "");
  assert.equal(r.scenes[2].caption, "JAMAL: Val — stay up there.");
  assert.equal(r.scenes[3].caption, "");
  assert.deepEqual(r.dropped, ["shot 2: VALENTINA", "shot 4: VALENTINA"]);
  assert.equal(presentOnlyLines(scenes, { ACTED_PRESENT_LINES: "off" }).scenes[1].caption, "VALENTINA: Why? Jamal, why?");
});

test("someone placed ELSEWHERE in a shot's words is not in its room (round 16: Valentina 'at the top of the stairs' drawn in the basement)", () => {
  const scenes = [
    { where: "the basement — concrete", visual: "JAMAL lifts his head toward the small lit doorway at the top of the stairs where VALENTINA stands.", caption: "VALENTINA: Drop what? I haven't moved." },
    { where: "the basement — concrete", visual: "JAMAL backs away.", caption: "JAMAL: Val. Come to the door." },
  ];
  const r = presentOnlyLines(scenes, {});
  assert.equal(r.scenes[0].caption, "");
  assert.equal(r.scenes[1].caption, "JAMAL: Val. Come to the door.");
  const stairs = presentOnlyLines([{ where: "the stairs — wood", visual: "VALENTINA waits at the top of the stairs.", caption: "VALENTINA: Two minutes." }], {});
  assert.equal(stairs.scenes[0].caption, "VALENTINA: Two minutes.");
});

test("a voice called down the stairwell does not put her in the basement picture (round 27)", async () => {
  const { soloPlaces } = await import("../app/lib/acted-grammar.ts");
  const { seenOnly } = await import("../app/lib/lean-scenes.ts");
  const places = ["the living room", "the basement", "the basement", "the basement"];
  const visuals = [
    "JAMAL and VALENTINA hang ornaments by the tree.",
    "JAMAL digs through a box of decorations.",
    "JAMAL stands frozen, head tipped up toward the lit stairwell where VALENTINA calls down.",
    "JAMAL backs into the shelves.",
  ];
  const leads = ["VALENTINA", "JAMAL", "VALENTINA", "JAMAL"];
  const without = soloPlaces({ pair: ["JAMAL", "VALENTINA"], places, leads, visuals });
  const withSeen = soloPlaces({ seen: (v, w) => seenOnly(v, w), pair: ["JAMAL", "VALENTINA"], places, leads, visuals });
  assert.equal(without["the basement"], undefined);
  assert.equal(withSeen["the basement"], "JAMAL");
});
