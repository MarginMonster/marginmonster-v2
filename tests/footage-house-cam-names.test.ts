/* THE CAMERA'S NAME IS ITS ROOM (2026-12-13 — live, not rolled: two cameras typed "Back door" and "Kitchen", Night, The
 * Lodger, "A man lets himself in through the back door in the middle of the night, walks slowly through the dark
 * kitchen, and stops beside the table". The writer gave a hallway and a living room — the positions' defaults, the names
 * only labels — dropped the idea's own places, and had a door "ease open on its own" that the idea never had.)
 *
 * Held at the brief's level: the names in → each camera's place in the outline's brief and in its still's prompt; the
 * idea's action shared out across the cameras in order; nothing happens that the idea does not say; one camera with
 * its default name is as it always was. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { HOUSE_PARTS_RULE, footageDirectionBrief, footageFilmJob, footageOptsOf, footageOutlineBrief, footageOutlineSchema, cleanFootageOutline, type FootageOutline } from "../app/lib/footage-film.ts";
import { HOUSE_ROOMS, houseRoom, roomPrompt } from "../app/lib/house-cam.ts";
import { camRoomOf, houseCamsOf } from "../app/lib/footage-options.ts";

const IDEA = "TEST: A man lets himself in through the back door in the middle of the night, walks slowly through the dark kitchen, and stops beside the table, standing completely still.";
const FORM = { scare: "own", own: IDEA, camera: "house", tod: "night", seconds: "20", cams: JSON.stringify([{ room: "hallway", name: "Back door" }, { room: "living", name: "Kitchen" }]) };

test("a typed name IS the camera's room: the house's own room when it is one, else a place of its own drawn from the name", () => {
  const cams = houseCamsOf(FORM.cams, HOUSE_ROOMS, "living");
  assert.deepEqual(cams, [{ room: "own-back-door", name: "Back door" }, { room: "kitchen", name: "Kitchen" }], "never the positions' hallway and living room");
  for (const [name, room] of [["Kitchen", "kitchen"], ["lounge", "living"], ["Master bedroom", "bedroom"], ["Landing", "hallway"], ["Kids room", "nursery"], ["Garage", "own-garage"], ["Basement stairs", "own-basement-stairs"], ["", undefined]] as const) {
    assert.equal(camRoomOf(name, HOUSE_ROOMS), room, name);
  }
  // a place of its own is a real place, named, described from its name
  const back = houseRoom("own-back-door")!;
  assert.equal(back.name, "Back door");
  assert.match(back.empty, /^BACK DOOR — THIS CAMERA'S OWN PLACE, exactly as its name "Back door" says.*the back door itself in plain view/);
  assert.match(houseRoom("own-garage")!.empty, /concrete floor/);
  assert.equal(houseRoom("own-"), undefined);
  // one camera with its default name: as it always was
  assert.deepEqual(houseCamsOf(JSON.stringify([{ room: "living", name: "" }]), HOUSE_ROOMS, "living"), [{ room: "living", name: "Living room" }]);
});

test("THE OUTLINE'S BRIEF: each camera's place as its name says, the idea shared out in order, nothing invented — and the writer may answer only with those places", () => {
  const opts = footageOptsOf("house", FORM as never, false);
  assert.deepEqual(opts.parts!.map((p) => [p.room, p.name]), [["own-back-door", "Back door"], ["kitchen", "Kitchen"]]);
  const b = footageOutlineBrief(IDEA, "house", 2, undefined, null, false, undefined, null, opts);
  assert.ok(b.includes(`1. the camera called "Back door" — its place: ${houseRoom("own-back-door")!.empty} (its key "own-back-door")`));
  assert.ok(b.includes(`2. the camera called "Kitchen" — its place: ${houseRoom("kitchen")!.empty} (its key "kitchen")`));
  assert.ok(b.includes(HOUSE_PARTS_RULE) && /NOTHING HAPPENS THAT THE IDEA DOES NOT SAY: no door opens by itself/.test(HOUSE_PARTS_RULE));
  assert.ok(!b.includes('"hallway" — Hallway') && !b.includes('"living" — Living room'), "never the stock rooms to choose from");
  assert.ok(!b.includes("ONE thing in the room changes with nobody there"), "never an invitation to a door opening by itself");
  const enumOf = (s: ReturnType<typeof footageOutlineSchema>) => ((s.schema as any).properties.moments.items.properties.room.enum as string[]);
  assert.deepEqual(enumOf(footageOutlineSchema(2, true, false, opts.parts!.map((p) => p.room))), ["own-back-door", "kitchen"]);
  assert.deepEqual(enumOf(footageOutlineSchema(2, true)), HOUSE_ROOMS.map((r) => r.key));
  // ONE named camera is told its place too; one default camera is not
  const one = footageOptsOf("house", { ...FORM, seconds: "10", cams: JSON.stringify([{ room: "living", name: "Garage" }]) } as never, false);
  assert.ok(footageOutlineBrief(IDEA, "house", 1, undefined, null, false, undefined, null, one).includes('the camera called "Garage" — its place: GARAGE'));
  const plain = footageOptsOf("house", { ...FORM, seconds: "10", cams: JSON.stringify([{ room: "living", name: "" }]) } as never, false);
  const pb = footageOutlineBrief(IDEA, "house", 1, undefined, null, false, undefined, null, plain);
  assert.ok(!pb.includes("THE HOUSE'S CAMERAS") && pb.includes('"living" — Living room'), "a default camera: as it always was");
});

test("THE JOB, THE STILLS AND THE DIRECTION: each part in its camera's place, its still drawn from that place's words", () => {
  const outline = JSON.stringify({ v: 1, title: "TEST Lodger", camera: "house", aspect: "16:9", kind: "scare", place: "A TEST terraced house.", thing: "a TEST man in a dark coat", filmer: "", noticed: "",
    moments: [{ when: "2:14 AM", line: "TEST: the back door opens and he steps in.", seconds: 10, room: "hallway" }, { when: "2:14 AM", line: "TEST: he walks through the kitchen and stops by the table.", seconds: 10, room: "living" }] });
  const j = footageFilmJob({ ...FORM, outline });
  assert.ok(j.ok);
  if (!j.ok) return;
  const o = cleanFootageOutline(j.payload.takeOutline) as FootageOutline;
  assert.deepEqual(o.moments.map((m) => [m.room, m.cam]), [["own-back-door", "Back door"], ["kitchen", "Kitchen"]], "the parts are in the cameras' places, whatever the writer said");
  // each part's still: its place's own words
  assert.ok(roomPrompt(houseRoom(o.moments[0].room)!, true).includes("the back door itself in plain view"));
  assert.ok(roomPrompt(houseRoom(o.moments[1].room)!, true).includes("A small kitchen"));
  // the direction: shown the cameras' places, and the same rule
  const d = footageDirectionBrief(o);
  assert.ok(d.includes("THIS CAMERA'S OWN PLACE, exactly as its name \"Back door\" says") && d.includes(HOUSE_PARTS_RULE));
});
