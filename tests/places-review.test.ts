// THE PLACE RULE, AGAINST THE REVIEW OF 12-19 (places-1 to 13): every case the reviewers ran, with what a viewer needs —
// two rooms stay two pictures, one room in two wordings is one picture with everything either names, a night is filmed at
// night, and nothing that only happens later is in the room the film starts on.
import test from "node:test";
import assert from "node:assert/strict";
import { oneRoomOneName, placeNameOf } from "../app/lib/film-length.ts";

const run = (ws: string[], fixed?: ReadonlySet<string>): string[] => oneRoomOneName(ws.map((where) => ({ where })), {}, { byName: true, fixed }).scenes.map((s) => String(s.where));
/** the places as letters, A for the first place, B for the next… */
const shape = (ws: string[]): string => { const seen: string[] = []; return ws.map((w) => { if (!seen.includes(w)) seen.push(w); return String.fromCharCode(65 + seen.indexOf(w)); }).join(""); };

test("places-1: a room written 'a kitchen' or bare 'kitchen' is still a room — two rooms of one house stay two", () => {
  const pairs = [
    ["The house: a kitchen, a knife block on the counter, a back door with a glass pane", "The house: a long upstairs hallway, three shut doors, a window at the far end"],
    ["The house: kitchen, a knife block, a back door", "The house: upstairs hallway, three shut doors, a window"],
    ["Apartment: a small kitchen, a fridge, a stove, a sink under a window", "Apartment: a bedroom, a double bed, a lamp, a closet door"],
    ["Cabin: kitchen, a wood stove, a long table, a back door", "Cabin: bedroom, a narrow bed, a window, a quilt"],
    ["Cabin: the kitchen, a wood stove", "Cabin: the bedroom, a narrow bed"],
  ];
  for (const p of pairs) assert.deepEqual(run(p), p, p[0]);
});

test("places-2: a name with a room word in it ('Office', 'The gym', 'Town hall') can still hold two rooms", () => {
  const office = ["Office: the break room, a coffee machine, a small fridge, a round table", "Office: the break room, a coffee machine, a small fridge, a round table", "Office: the boss's office, a big desk, a leather chair, a window over the city"];
  assert.equal(shape(run(office)), "AAB");
  for (const p of [
    ["The gym: the locker room, metal lockers, a wooden bench", "The gym: the weight room, racks of dumbbells, a mirror wall"],
    ["Town hall: the council chamber, a long curved desk, rows of seats", "Town hall: the lobby, a marble floor, a notice board"],
    ["Parking garage: the stairwell, concrete steps, a red fire door", "Parking garage: the elevator, steel doors, a row of buttons"],
    ["The Hall house: the kitchen, a table, a fridge", "The Hall house: the attic, a slanted roof, old trunks"],
    ["Garden Grove High: the gym, a wooden floor, bleachers", "Garden Grove High: the cafeteria, long tables, a serving line"],
    ["Office building: the lobby, a front desk, glass doors", "Office building: the stairwell, concrete steps, a fire door"],
  ]) assert.equal(shape(run(p)), "AB", p[0]);
  // (…and a place that IS its name is one place, whatever its list names first)
  assert.equal(shape(run(["Garage: the garage door, a workbench, a car", "Garage: a workbench, a car, the garage door"])), "AA");
  assert.equal(shape(run(["Kitchen: the kitchen, a table", "Kitchen: a table, a fridge"])), "AA");
});

test("places-3: two rooms that share one thing ('a window') or one colour are two rooms", () => {
  for (const p of [
    ["Apartment: a white sofa, a small TV, a window", "Apartment: the bedroom, a white bed, a window"],
    ["Farmhouse: a wooden table, a wood stove, a door", "Farmhouse: the bedroom, a wooden bed, a door"],
    ["Roadside motel: the office, a small counter, a window onto the lot", "Roadside motel: a small double bed, a TV, a window onto the lot"],
    ["Hospital: the ER, rows of beds, curtains, heart monitors", "Hospital: the recovery ward, rows of beds, curtains, heart monitors, a window"],
  ]) assert.deepEqual(run(p), p, p[0]);
});

test("places-4: rooms are told apart by their own words — the dining hall is not the main hallway", () => {
  const school = ["School: the dining hall, long tables, plastic trays, a serving counter", "School: the dining hall, long tables, plastic trays, a serving counter", "School: the main hallway, metal lockers, a water fountain", "School: the main hallway, metal lockers, a water fountain"];
  assert.equal(shape(run(school)), "AABB");
  for (const p of [
    ["The ship: the mess hall, steel tables, a serving hatch", "The ship: the hallway outside the cabins, steel doors, a red light"],
    ["The house: the upstairs bathroom, a bathtub, a mirror cabinet", "The house: the downstairs bathroom, a toilet, a small sink"],
    ["Farmhouse: Mei's bedroom, a narrow bed, a lamp", "Farmhouse: Omar's bedroom, a double bed, a dresser"],
  ]) assert.equal(shape(run(p)), "AB", p[0]);
  // (…and one hallway in two wordings is one hallway)
  assert.equal(shape(run(["The house: the upstairs hallway, three shut doors", "The house: a long upstairs hallway, three shut doors, a runner rug"])), "AA");
});

test("places-5: the places found before the head writer are the places filmed — merging again changes nothing", () => {
  const lounge = "Apartment: a sofa, a TV, a window", bed = "Apartment: the bedroom, a bed, a lamp, a window", lamp = "Apartment: a sofa, a TV, a window, a lamp";
  const once = run([lounge, lounge, bed, bed, lamp]);
  assert.equal(shape(once), "AABBA");
  assert.equal(once[0], "Apartment: a sofa, a TV, a window, a lamp");
  const settled = new Set(once);
  assert.deepEqual(run(once, settled), once);
  // (the three-thing bedroom shares two things with the lounge once the lamp is in it: kept apart all the same)
  const bed3 = "Apartment: the bedroom, a bed, a lamp";
  const o2 = run([lounge, bed3, lamp]);
  assert.equal(shape(o2), "ABA");
  assert.deepEqual(run(o2, new Set(o2)), o2);
  // (a WHERE the head writer changed afterwards still joins its place, and brings what it adds)
  const before = run(["Laundromat at night: a row of dryers", "Laundromat at night: a row of dryers"]);
  assert.deepEqual(run([before[0], "Laundromat at night: a row of dryers, a big front window"], new Set(before)), ["Laundromat at night: a row of dryers, a big front window", "Laundromat at night: a row of dryers, a big front window"]);
});

test("places-6: a wording goes to the place it shares the most with, then the one filmed nearest before it", () => {
  const a = run(["Apartment: a sofa, a TV, a window", "Apartment: the kitchen, a stove, a fridge", "Apartment: a stove, a fridge, a small table"]);
  assert.equal(shape(a), "ABB");
  assert.equal(a[2], "Apartment: the kitchen, a stove, a fridge, a small table");
  const day = "Cabin porch in the afternoon: wooden steps, a rocking chair, a front door, bright sun on the boards";
  const night = "Cabin porch at night: wooden steps, a rocking chair, a front door, one porch light";
  assert.equal(shape(run([day, day, night, night, night, "Cabin porch: wooden steps, a rocking chair, a front door, one porch light"])), "AABBBB");
});

test("places-7: the night a later wording names is the night the place is drawn in", () => {
  const l = run(["Laundromat: a row of dryers, a folding table", "Laundromat at night: a row of dryers, a folding table, a big front window", "Laundromat at night: a row of dryers, a folding table, a big front window"]);
  assert.deepEqual(new Set(l), new Set(["Laundromat at night: a row of dryers, a folding table, a big front window"]));
  assert.deepEqual(new Set(run(["Kitchen: a small table, two chairs, a fridge", "Kitchen at 3 a.m.: a small table, two chairs, a fridge, the window over the sink"])), new Set(["Kitchen at 3 a.m.: a small table, two chairs, a fridge, the window over the sink"]));
  assert.deepEqual(run(["Laundromat:", "Laundromat at night: a row of dryers, a folding table, a big front window"]), ["Laundromat at night: a row of dryers, a folding table, a big front window", "Laundromat at night: a row of dryers, a folding table, a big front window"]);
});

test("places-8: a later state of a thing already there adds nothing — the bulb out, the window boarded up", () => {
  const cases: Array<[string, string]> = [
    ["Basement: concrete floor, wooden stairs, one metal shelf, one bare bulb on a cord", "Basement: concrete floor, wooden stairs, one metal shelf, the bulb out"],
    ["Basement: concrete floor, wooden stairs, one metal shelf, one bare bulb on a cord", "Basement: concrete floor, wooden stairs, one metal shelf, the bulb blown"],
    ["Cabin: a wooden table, a wood stove, a window by the door", "Cabin: a wooden table, a wood stove, a window by the door, the window boarded up"],
    ["Living room: a sofa, a TV, a floor lamp, a front door", "Living room: a sofa, a TV, a floor lamp, a front door, the TV off, the lamp dark"],
    ["Upstairs hallway: three bedroom doors, a ceiling light, a runner rug", "Upstairs hallway: three bedroom doors, a ceiling light, a runner rug, the ceiling light switched off"],
    ["Gas station shop: shelves of snacks, a drinks fridge, glass doors", "Gas station shop: shelves of snacks, a drinks fridge, glass doors, the shelves emptied"],
    ["Living room: a sofa, a TV, a floor lamp, curtains on the window", "Living room: a sofa, a TV, a floor lamp, curtains on the window, the lights out, the curtains drawn"],
    ["Living room: a sofa, a TV, a front door", "Living room: a sofa, a TV, a front door, wet footprints across the carpet"],
  ];
  for (const [a, b] of cases) assert.deepEqual(run([a, b]), [a, a], b);
});

test("places-9: a fixture written with a word like 'stained', 'open' or 'cracked' in front of it comes in", () => {
  assert.equal(run(["Diner: a long counter, chrome stools, a coffee pot", "Diner: cracked red vinyl booths, a swinging door to the kitchen, a long counter"])[0], "Diner: a long counter, chrome stools, a coffee pot, cracked red vinyl booths, a swinging door to the kitchen");
  assert.equal(run(["Basement: concrete floor, one metal shelf, a water heater", "Basement: open wooden stairs up to the hall, concrete floor, a water heater"])[0], "Basement: concrete floor, one metal shelf, a water heater, open wooden stairs up to the hall");
  assert.equal(run(["Kitchen: a small table, a fridge, a window over the sink", "Kitchen: a small table, a fridge, a window over the sink, a back door standing open"])[0], "Kitchen: a small table, a fridge, a window over the sink, a back door");
  assert.equal(run(["Saint Anne's church: wooden pews, an altar, rows of candles", "Saint Anne's church: wooden pews, an altar, rows of candles, tall stained glass windows"])[0], "Saint Anne's church: wooden pews, an altar, rows of candles, tall stained glass windows");
  assert.equal(run(["Loft apartment: a grey sofa, a TV, tall windows", "Loft apartment: a grey sofa, a dead plant on the sill, an open-plan kitchen behind the sofa, a closed laptop on the coffee table"])[0], "Loft apartment: a grey sofa, a TV, tall windows, a dead plant on the sill, an open-plan kitchen behind the sofa, a closed laptop on the coffee table");
});

test("places-10: a thing is what it IS, not how it stands — a van is not a sedan, a kitchen door is not the garage door, one bike is one bike", () => {
  assert.equal(run(["Driveway: a grey sedan parked by the garage, a mailbox, a porch light", "Driveway: a white van parked across the street, a mailbox, a porch light"])[0], "Driveway: a grey sedan parked by the garage, a mailbox, a porch light, a white van parked across the street");
  assert.equal(run(["Basement: a bare bulb hanging from a cord, concrete floor, wooden stairs", "Basement: an old raincoat hanging on a hook, concrete floor, wooden stairs"])[0], "Basement: a bare bulb hanging from a cord, concrete floor, wooden stairs, an old raincoat hanging on a hook");
  assert.equal(run(["Garage: a workbench, a garage door, a chest freezer", "Garage: a kitchen door at the top of two steps, a workbench, a chest freezer"])[0], "Garage: a workbench, a garage door, a chest freezer, a kitchen door at the top of two steps");
  assert.equal(run(["Garage: a workbench, a bike leaning against the wall, one strip light", "Garage: a workbench, a red bike, one strip light"])[0], "Garage: a workbench, a bike leaning against the wall, one strip light");
});

test("places-11: a time with minutes is no colon of the name, and a WHERE with no colon is the place of its name", () => {
  assert.equal(placeNameOf("Diner at 2:15 a.m.: a long counter")?.name, "diner");
  assert.equal(placeNameOf("Gas station, 3:15 a.m.: two old pumps")?.name, "gas station");
  assert.equal(placeNameOf("Motel parking lot, 11:45 p.m.: a row of doors")?.name, "motel parking lot");
  assert.equal(shape(run(["Diner at 2:15 a.m.: a long counter, red stools, a coffee pot", "Diner at night: a long counter, red stools, a coffee pot"])), "AA");
  assert.equal(shape(run(["Motel parking lot, 11:45 p.m.: a row of doors, an ice machine", "Motel parking lot at night: a row of doors, an ice machine, a pickup truck"])), "AA");
  const l = "Laundromat at night: a long row of white dryers, a folding table, a big front window";
  assert.deepEqual(run([l, "Laundromat", l]), [l, l, l]);
});

test("places-13: a night table or a night-light is furniture, not the night", () => {
  assert.equal(shape(run(["Bedroom: a double bed, a night table with a lamp, a window", "Bedroom in the morning: a double bed, a lamp, a window"])), "AA");
  assert.equal(shape(run(["Nursery: a white crib, a rocking chair, a night-light", "Nursery in the afternoon: a white crib, a rocking chair, a window"])), "AA");
});

test("one room in the same words is left exactly as written, and no merge happens outside a lean script", () => {
  const w = "Laundromat at night: a long row of white dryers, a folding table, a big front window";
  assert.deepEqual(run([w, w, w]), [w, w, w]);
  assert.equal(oneRoomOneName([{ where: w }, { where: w }], {}, { byName: true }).merged.length, 0);
  assert.equal(oneRoomOneName([{ where: "A: x" }, { where: "A: y" }], { FILM_PLACE_BY_NAME: "off" }, { byName: true }).merged.length, 0);
});
