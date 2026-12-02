/* THE HELD SCRIPT, REPAIRED (2026-12-01, the review of the parts-held writer — acted-parts-held.test.ts is what it reviewed).
 * Nine findings, each probed on the code as it was, and the ones that held fixed here:
 *   1 R4 read where the figure was first SEEN as where the threat lives — that early look is from far off, so its WHERE is the
 *     two's: a good ending in her room was sent back to the nurses' station (film-engine.server.ts: `const threat = named;`);
 *   2 the hotel the idea is SET in was read as the threat's place: a plan ending in the locked suite was moved to the LOBBY
 *     (threatPlacesIn: setting words only from the idea's trouble, and never when it names a room of its own; "suite" a room);
 *   3 an ANIMAL the idea fears was never the figure: every scene told "no creature", then R3 demanded the dog (figureEntryOf's
 *     `ending`/`idea`, ideaAnimalFeared);
 *   4 figureSeenIn read "the empty room", "the missing patient" and "where her bed used to be" as HER gone: good endings failed R3;
 *   5 a passer-by in shot 2 became a no-figure film's figure, and R3 asked the ending to show him (only the last two shots read);
 *   6 "in here" and "this door" — the speaker's own place — were held as pointing away (POINTS_AT);
 *   7 an R2 rewrite could delete the motif insert a later scene was written on (takeHeld keeps an insert before the ending);
 *   8 a dead-only figure shown in a MIDDLE scene was dropped (planFigureHeld reads every scene);
 *   9 "the nurses' station opposite room nine" counted as room nine (a label's own place, not what it is near).
 * Pure, and read off the source for the writer's wiring. Fixtures use the stock cast only. All of it rides ACTED_GRAMMAR. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  POINTS_AT, animalEntry, figureEntryOf, figureInScript, figureSeenIn, heldAsk, heldFaults, ideaAnimal, ideaAnimalFeared, planEndsAway, planFigureHeld,
  takeHeld, threatPlacesIn, threatWordsOf, type HeldScene,
} from "../app/lib/acted-grammar.ts";

const read = (p: string) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const writer = read("app/lib/film-engine.server.ts");

type Shot = HeldScene & { thing?: string; reads?: string };
const NURSE = "Two night-shift nurses on a quiet hospital ward: the old patient in bed nine never speaks, she only stares at the dark corner of her room. At 2:30 one nurse finds her bed empty, and a note under the pillow";
const HOUSE = "Two friends house-sitting a big old house for the weekend: the basement door they locked an hour ago is standing open, and the dog will not go near it";
const STATION = "the nurses' station on a dim hospital ward at night";
const NINE = "room nine, a dim single hospital room";
const FIGURE = "the old patient in bed nine";

/* ───────── 1 · where the threat lives is never where the figure was first seen from ───────── */

test("1 · an idea that names no place: R4 is not held — the early look's WHERE is the two's, never the threat's", () => {
  const IDEA = "Two night-shift nurses notice that the old patient never sleeps and never blinks";
  const ROOM = "the old patient's room, dark but for the corridor light";
  const good: Shot[] = [
    { where: STATION, beat: "hold", caption: "", visual: "VALENTINA and JAMAL sit at the nurses' station under one desk lamp." },
    { where: STATION, beat: "two", caption: "VALENTINA: She has not slept once since the night she came in.", visual: "VALENTINA and JAMAL look down the ward: far off, through her open door, the old patient sits upright in her bed, eyes wide open." },
    { where: STATION, beat: "single", caption: "JAMAL: I watched her for an hour and she never blinked once.", visual: "JAMAL rubs his eyes at the desk." },
    { where: STATION, beat: "insert", caption: "", thing: "a red-digit clock on the station wall", reads: "2:10", visual: "A red-digit clock on the station wall reads 2:10." },
    { where: STATION, beat: "react", caption: "", visual: "VALENTINA stares down the dark ward." },
    { where: STATION, beat: "two", caption: "VALENTINA: I will check her drip, you stay by the phone.", visual: "VALENTINA takes a torch from the desk while JAMAL nods." },
    { where: ROOM, beat: "hold", caption: "", visual: "VALENTINA steps into the room, the torch beam on the bed." },
    { where: ROOM, beat: "single", caption: "VALENTINA: Jamal, come here, her bed is cold.", visual: "VALENTINA holds her hand over the flat sheets." },
    { where: ROOM, beat: "two", caption: "JAMAL: She cannot walk, she has not stood up in a year.", visual: "JAMAL arrives in the doorway beside VALENTINA." },
    { where: ROOM, beat: "insert", caption: "", thing: "a red-digit clock on the station wall", reads: "2:31", visual: "A red-digit clock on the station wall reads 2:31." },
    { where: ROOM, beat: "react", caption: "", visual: "VALENTINA turns slowly toward the far corner." },
    { where: ROOM, beat: "two", caption: "JAMAL: Her eyes are open, and she is looking right at us.", visual: "VALENTINA and JAMAL in the doorway, the torch beam shaking." },
    { where: ROOM, beat: "", caption: "", visual: "In the dark corner of the old patient's room, far from VALENTINA and JAMAL, the old patient stands still, staring at them without blinking." },
  ];
  const named = threatPlacesIn(good.map((s) => s.where), IDEA);
  assert.deepEqual(named, [], "the idea names no room, number, spot or setting");
  const held = (threat: string[]) => heldFaults({ scenes: good, figure: "the old patient", early: true, shows: true, threat, region: 5 });
  assert.deepEqual(held(named), [], "a good ending in her room: nothing asked");
  // the fault: the place of the early look (shot 2, at the station) taken as the threat's — the ending sent BACK to the station
  const old = held([STATION]);
  assert.deepEqual(old.map((f) => f.rule), ["R4"]);
  // the writer: the threat is what the WHEREs name, and nothing else
  // (round 6c: a film that is not horror has no threat's places — horror's R4/R5 are horror's alone)
  assert.ok(writer.includes("const named = horrorHeld ? threatPlacesIn(wheres, topic) : [];\n    const threat = named;"));
  assert.ok(!writer.includes("figAt"), "no fallback to where the figure was first seen");
  assert.ok(writer.includes("(nothing says where the threat lives: its place is not checked)"), "said in the log");
});

/* ───────── 2 · the place the idea is SET in is not where its threat lives ───────── */

test("2 · the hotel in the idea's setup is never the threat's place — the locked suite is; radio and mall read as before", () => {
  const HOTEL = "Two night clerks at an old hotel: a guest keeps calling the front desk from a suite that has been locked for years";
  const LOBBY = "the hotel lobby at night, the front desk under one lamp";
  const SUITE = "the locked suite on the fourth floor";
  assert.deepEqual(threatWordsOf(HOTEL).rooms, ["suite"]);
  assert.deepEqual(threatPlacesIn([LOBBY, SUITE], HOTEL), [SUITE]);
  // a plan that rightly ends in the suite: not asked again, not moved to the lobby
  assert.equal(planEndsAway({ parts: [{ where: LOBBY }, { where: SUITE }] }, HOTEL), null);
  // one that ends in the lobby: held to the suite
  assert.equal(planEndsAway({ parts: [{ where: SUITE }, { where: LOBBY }] }, HOTEL)?.threat, SUITE);
  // a plan with no suite: no place is the threat's — never the lobby — and the plan is asked for the idea's own room
  assert.deepEqual(threatPlacesIn([LOBBY, "the fourth-floor corridor"], HOTEL), []);
  const never = planEndsAway({ parts: [{ where: LOBBY }, { where: "the fourth-floor corridor" }] }, HOTEL);
  assert.ok(never && never.threat === "" && never.words.includes("a suite"));
  // the same idea without its colon: the suite is still the idea's own room, never the hotel's lobby
  const HOTEL_ONE = "Two night clerks at an old hotel keep getting calls to the front desk from a suite that has been locked for years";
  assert.deepEqual(threatPlacesIn([LOBBY, "the fourth-floor corridor"], HOTEL_ONE), []);
  // a hotel the TROUBLE names, the setup does not: as before
  assert.deepEqual(threatPlacesIn(["the staff kitchen", LOBBY], "Two cooks on the night shift: every night at 3 the empty hotel rings for room service"), [LOBBY]);
  // the round-2 cases, as they were: an idea set in one place and naming no room
  const RADIO = "A late-night radio host keeps getting calls from a listener who describes, exactly, what the host is doing right now";
  const MALL = "A security guard on his last night shift at an empty shopping mall sees the mannequins have moved";
  const studio = "a cramped late-night radio studio, one red ON AIR light", breakRoom = "the station's dim break room at night";
  assert.deepEqual(threatPlacesIn([studio, breakRoom], RADIO), [studio]);
  assert.deepEqual(threatPlacesIn([breakRoom, studio], RADIO), [studio]);
  assert.deepEqual(threatPlacesIn(["the empty mall concourse at night", "the security office at night"], MALL), ["the empty mall concourse at night"]);
  // the script, held: a good ending in the suite asks nothing
  const s: Shot[] = [
    { where: LOBBY, beat: "hold", caption: "", visual: "VALENTINA and JAMAL at the front desk." },
    { where: LOBBY, beat: "two", caption: "VALENTINA: The phone again, from the suite nobody has opened in years.", visual: "VALENTINA lifts the ringing phone while JAMAL watches." },
    { where: SUITE, beat: "two", caption: "JAMAL: The lock has not been touched, the dust is still on it.", visual: "VALENTINA and JAMAL at the suite's door." },
    { where: SUITE, beat: "", caption: "", visual: "In the dark suite, far from VALENTINA and JAMAL, the old phone's receiver lies off its hook." },
  ];
  assert.deepEqual(heldFaults({ scenes: s, figure: "", shows: true, threat: threatPlacesIn(s.map((x) => x.where), HOTEL) }), []);
});

/* ───────── 3 · an animal the idea fears IS the figure ───────── */

test("3 · the same huge black dog watching them is the figure when the ending shows it; the dog that will not go near the door is a witness", () => {
  const DOG = "Two hikers keep seeing the same huge black dog watching them from the treeline, and tonight it is sitting outside the cabin door";
  const ENTRY = "the black dog, a huge shaggy black dog with pale eyes";
  const cast = ["MEI, a hiker", "OMAR, a hiker", ENTRY];
  const ending = "At the cabin, MEI and OMAR open the door: the black dog sits on the dark porch, staring at them.";
  assert.equal(ideaAnimalFeared(DOG), "dog");
  assert.equal(ideaAnimalFeared(HOUSE), "", "it will not go near it: a witness");
  assert.equal(ideaAnimalFeared(NURSE), "");
  assert.equal(ideaAnimalFeared("Two sisters: their black cat sits on the porch every night and stares in at them"), "their black cat");
  assert.equal(ideaAnimalFeared("Two campers: their cat is gone, and something scratches the tent"), "", "gone: no animal");
  assert.equal(ideaAnimal(HOUSE), "the dog", "the witness is still the idea's own animal (ownAnimal)");
  assert.ok(animalEntry(ENTRY) && animalEntry("Biscuit, a nervous golden retriever") && !animalEntry("the old patient in bed nine, a frail woman"));
  // the figure: the dog, when the idea fears it and the ending shows it
  assert.equal(figureEntryOf(cast, ["MEI", "OMAR"], { ending, idea: DOG }), ENTRY);
  assert.equal(figureEntryOf(cast, ["MEI", "OMAR"], { ending: "MEI and OMAR stand frozen at the open door, the porch empty, huge paw prints in the snow.", idea: DOG }), "", "an ending that does not show it: no figure");
  assert.equal(figureEntryOf(cast, ["MEI", "OMAR"]), "", "nothing said of the idea or the ending: never an animal, as before");
  // the witness stays a witness, even shown at the end
  const house = ["MEI, x", "OMAR, y", "the dog, a nervous golden retriever"];
  assert.equal(figureEntryOf(house, ["MEI", "OMAR"], { ending: "MEI and OMAR at the top of the basement stairs; the dog whimpers behind them.", idea: HOUSE }), "");
  // somebody who is not an animal still comes first
  assert.equal(figureEntryOf([...cast, "the woman in the treeline, a pale woman in a torn coat"], ["MEI", "OMAR"], { ending, idea: DOG }), "the woman in the treeline, a pale woman in a torn coat");
  // the plan keeps it (it is not somebody dead)
  const plan = { cast, parts: [{ where: "a forest trail at dusk", what: "a." }, { where: "the cabin at night", what: ending }] };
  assert.equal(planFigureHeld(plan, { chosen: ["MEI", "OMAR"], idea: DOG }).dropped, "");
  // the writer: one rule for the plan's figure wherever its scenes are told it or held to it
  assert.ok(writer.includes("const planFigureEntry = (plan: FilmPlan): string => figureEntryOf(plan.cast, castChosen.map((c) => c.name), { ending: plan.parts[plan.parts.length - 1]?.what, idea: topic });"));
  for (const use of [
    "!actedThreat && !planFigureEntry(p.plan);", "one!.plan.cast.length > 2 ? planFigureEntry(one!.plan) : \"\";",
    "const figureEntry = horrorFilm && grammar.beats && ownFigure ? planFigureEntry(part.plan) : \"\";", "entryName(planFigureEntry(planned))",
    "figureEntryOf(castSaid, castChosen.map((c) => c.name), { ending: acts?.[acts.length - 1]?.what, idea: topic })",
    "figureEntryOf(cast || [], castChosen.map((c) => c.name), { ending: list[list.length - 1]?.visual, idea: topic })",
  ]) assert.ok(writer.includes(use), use);
  assert.equal(writer.split("figureEntryOf(").length - 1, 3, "the helper, the hold, the treatment's figure — no other reading");
  // …and an animal that IS the figure is not told it is "never a cast entry"
  assert.ok(writer.includes("const animalSaid = figureEntry && animalEntry(figureEntry) ? \"\" : animal;"));
  // (…then THE CLOCK and UNSEEN_VOICE — the sixth review's W2 and W3, tests/acted-writer-words.test.ts)
  // (round 5 adds ...truthSaid(null) — acted-grammar.ts → insertsOwned, hoursAgree, LINE_NEVER_DENIES)
  assert.ok(writer.includes("also: [horrorFilm && ownFigure && ideaAnimalFeared(topic) ? \"\" : animal, clock(null), unseenVoice, ...truthSaid(null)]"));
});

/* ───────── 4 · the figure in view, read by what the clause says of HER ───────── */

test("4 · 'the empty room', 'the missing patient', 'where her bed used to be' do not hide her — the empty bed of the missing patient is not her", () => {
  for (const v of [
    "VALENTINA and JAMAL freeze: the old patient stands in the dark corner of the empty room, staring at them",
    "In the dark corner of the empty room, the missing patient stands with her back to them",
    "The old patient stands in the far dark corner where her bed used to be, facing the wall",
    "VALENTINA and JAMAL look through the door: the old patient sits alone in the empty side room, staring at the corner",
    "In the dark corner of room nine, beyond the empty bed, the old patient in bed nine stands.",
  ]) assert.equal(figureSeenIn(v, FIGURE), true, v);
  for (const v of [
    "VALENTINA and JAMAL stare at the empty bed of the missing patient",
    "VALENTINA stares at the old patient's empty bed",
    "VALENTINA looks at the old patient's bed, the sheets flat and empty.",
    "JAMAL searches the corridor for the missing patient",
    "JAMAL searches the ward for the old patient",
    "Where the old patient lay, the sheets are cold.",
    "JAMAL holds a photo of the old patient.",
    "The old patient is gone, her bed empty.",
    "The old patient no longer lies in her bed.",
  ]) assert.equal(figureSeenIn(v, FIGURE), false, v);
  // a good six-shot ending in those words: nothing asked (it was R3, and a paid rewrite of a correct last shot)
  const s: Shot[] = [
    { where: STATION, beat: "hold", caption: "", visual: "VALENTINA and JAMAL sit at the nurses' station under one lamp." },
    { where: STATION, beat: "two", caption: "VALENTINA: She has stared at that same spot all night.", visual: "VALENTINA and JAMAL look down the ward: far off, through room nine's open door, the old patient in bed nine sits upright, staring at the dark corner." },
    { where: STATION, beat: "insert", caption: "", thing: "a red-digit clock on the station wall", reads: "2:30", visual: "A red-digit clock on the station wall reads 2:30." },
    { where: NINE, beat: "two", caption: "VALENTINA: Her bed is empty, and somebody left a note under the pillow.", visual: "VALENTINA and JAMAL stand by the empty bed in room nine, a folded note in VALENTINA's hand." },
    { where: NINE, beat: "single", caption: "JAMAL: Do not turn around, she is standing in that corner.", visual: "JAMAL stares past VALENTINA at the dark corner." },
    { where: NINE, beat: "", caption: "", visual: "VALENTINA and JAMAL freeze: the old patient stands in the dark corner of the empty room, staring at them" },
  ];
  assert.deepEqual(heldFaults({ scenes: s, figure: FIGURE, early: true, shows: true, threat: threatPlacesIn(s.map((x) => x.where), NURSE), region: 3 }), []);
});

/* ───────── 5 · a passer-by is no figure ───────── */

test("5 · a no-figure film is held to a figure read off its ENDING only — never a passer-by in shot 2", () => {
  const KITCHEN = "the kitchen of a big old house at night", BASEMENT = "the bottom of the basement stairs, among the boxes";
  const s: Shot[] = [
    { where: KITCHEN, beat: "hold", caption: "", visual: "MEI and OMAR at the kitchen table, rain on the window." },
    { where: KITCHEN, beat: "two", caption: "MEI: Did you hear that, it came from under the floor.", visual: "Outside, an old man walks a dog past the house in the rain while MEI watches from the window." },
    { where: KITCHEN, beat: "single", caption: "OMAR: I locked that basement an hour ago, I have the key.", visual: "OMAR holds up a brass key." },
    { where: KITCHEN, beat: "insert", caption: "", thing: "the basement door standing open on the dark", visual: "The basement door stands open on the dark." },
    { where: BASEMENT, beat: "two", caption: "MEI: Somebody has moved every one of these boxes.", visual: "MEI and OMAR at the bottom of the basement stairs among the boxes." },
    { where: BASEMENT, beat: "react", caption: "", visual: "OMAR turns toward the furnace." },
    { where: BASEMENT, beat: "single", caption: "OMAR: The key is gone from my pocket.", visual: "OMAR pats his pockets, MEI beside him." },
    { where: BASEMENT, beat: "", caption: "", visual: "MEI and OMAR stand frozen among the boxes, staring at the brass key hanging from a nail on the far wall." },
  ];
  const people = ["MEI", "OMAR"], cast = ["MEI, x", "OMAR, y"];
  assert.equal(figureInScript({ visuals: s.map((x) => x.visual), people, cast })?.who, "an old man", "read off the whole script: the passer-by");
  assert.equal(figureInScript({ visuals: s.slice(-2).map((x) => x.visual), people, cast }), null, "read off its ending: nobody");
  const threat = threatPlacesIn(s.map((x) => x.where), HOUSE);
  assert.deepEqual(heldFaults({ scenes: s, figure: "", shows: true, threat }), [], "no figure: the last shot is only held to have no line");
  assert.deepEqual(heldFaults({ scenes: s, figure: "an old man", shows: true, threat }).map((f) => f.rule), ["R3"], "the fault: the ending asked to show the stranger");
  // a figure the ENDING shows, though the plan cast nobody, is still held
  const shown = s.map((x, i) => (i === 7 ? { ...x, visual: "Far off in the dark corner, beyond MEI and OMAR, a tall woman in a torn housecoat stands facing the wall." } : x));
  assert.ok(figureInScript({ visuals: shown.slice(-2).map((x) => x.visual), people, cast }));
  assert.ok(writer.includes("figureInScript({ visuals: list.slice(-2).map((s) => s.visual), people: [...chosenPeople, ...castSaid.slice(0, 2).map((e) => entryName(e))], cast: castSaid })"));
});

/* ───────── 6 · "in here" and "this door" are the speaker's own place ───────── */

test("6 · a line about the speaker's own place does not point away — 'that corner', 'behind you', 'that door' still do", () => {
  for (const l of ["It's freezing in here, did you leave the back window open", "Did you lock this door before we went to bed"]) assert.equal(POINTS_AT.test(l), false, l);
  for (const l of ["That's her corner, the one she never stopped looking at", "Don't turn around, it's behind you", "Who opened that door", "Nobody's down here", "Look at that corner"]) assert.equal(POINTS_AT.test(l), true, l);
  const KITCHEN = "the kitchen of a big old house at night", BASEMENT = "the bottom of the basement stairs, among the boxes";
  const s: Shot[] = [
    { where: KITCHEN, beat: "hold", caption: "", visual: "MEI and OMAR in the dark kitchen." },
    { where: KITCHEN, beat: "two", caption: "OMAR: It's freezing in here, did you leave the back window open?", visual: "OMAR rubs his arms, MEI beside him." },
    { where: KITCHEN, beat: "two", caption: "MEI: Did you lock this door before we went to bed?", visual: "MEI stands at the back door, OMAR behind her." },
    { where: BASEMENT, beat: "two", caption: "OMAR: The boxes have been moved.", visual: "MEI and OMAR among the boxes." },
    { where: BASEMENT, beat: "", caption: "", visual: "MEI and OMAR stand frozen at the foot of the stairs." },
  ];
  assert.deepEqual(heldFaults({ scenes: s, figure: "", shows: true, threat: threatPlacesIn(s.map((x) => x.where), HOUSE) }), []);
});

/* ───────── 7 · an R2 rewrite keeps the inserts later scenes were written on ───────── */

test("7 · the early look may not be made out of the motif insert: shot 4's clock stays, and the ending still comes in", () => {
  const CORRIDOR = "the corridor outside room nine";
  const fault: Shot[] = [
    { where: STATION, beat: "hold", caption: "", visual: "VALENTINA and JAMAL sit at the nurses' station under one desk lamp." },
    { where: STATION, beat: "two", caption: "VALENTINA: Bed nine hasn't made a sound all night, she just keeps staring at that corner.", visual: "VALENTINA glances down the dark ward toward room nine while JAMAL listens." },
    { where: STATION, beat: "single", caption: "JAMAL: She has stared at the same spot since the day they admitted her.", visual: "JAMAL sets down the chart and looks toward the corridor." },
    { where: STATION, beat: "insert", caption: "", thing: "a red-digit clock on the station wall", reads: "2:29", visual: "A red-digit clock on the station wall reads 2:29." },
    { where: STATION, beat: "react", caption: "", visual: "VALENTINA's face tightens as she listens to the silence of the ward." },
    { where: CORRIDOR, beat: "two", caption: "VALENTINA: I will check on her, the night round is mine anyway.", visual: "VALENTINA walks down the dim corridor toward room nine while JAMAL watches." },
    { where: NINE, beat: "hold", caption: "", visual: "VALENTINA and JAMAL stand beside bed nine, the sheets flat and empty." },
    { where: NINE, beat: "insert", caption: "", thing: "a folded note under the pillow", visual: "A folded note lies half under the pillow of the empty bed." },
    { where: NINE, beat: "single", caption: "VALENTINA: Her bed is empty, and somebody left a note under her pillow!", visual: "VALENTINA holds up the folded note beside the empty bed, JAMAL beside her." },
    { where: NINE, beat: "two", caption: "JAMAL: Nobody walked past the station, I would have seen her leave.", visual: "JAMAL stands in the doorway of room nine." },
    { where: STATION, beat: "two", caption: "VALENTINA: The note says she was never alone in that room.", visual: "VALENTINA and JAMAL back at the nurses' station, the note on the desk between them." },
    { where: STATION, beat: "insert", caption: "", thing: "a red-digit clock on the station wall", reads: "2:31", visual: "A red-digit clock on the station wall reads 2:31." },
    { where: STATION, beat: "single", caption: "JAMAL: That's her corner, the one she never stopped looking at.", visual: "JAMAL stares down the dark ward toward room nine." },
  ];
  const check = (x: Shot[]) => heldFaults({ scenes: x, figure: FIGURE, early: true, shows: true, threat: threatPlacesIn(x.map((y) => y.where), NURSE), region: 5 });
  const faults = check(fault);
  assert.deepEqual(faults.map((f) => f.rule), ["R2", "R3", "R4", "R5"]);
  const look = { visual: "VALENTINA and JAMAL look down the ward: far off, through room nine's open door, the old patient in bed nine sits upright in her bed, staring at the dark corner.", caption: "", beat: "hold" };
  const two = { caption: "VALENTINA: Bed nine hasn't made a sound all night, she only sits there in the dark.", beat: "two" };
  const twelve = { caption: "VALENTINA: Turn off the light, I want to see what she was looking at all along.", beat: "single", visual: "VALENTINA reaches for the light switch by the door of room nine while JAMAL stares at the corner." };
  const end = { visual: "In the unlit corner of room nine, far from VALENTINA and JAMAL, the old patient in bed nine stands still facing them.", caption: "", beat: "" };
  const answer = (over: Record<number, Record<string, unknown>>) => [1, 2, 3, 4, 5, 12, 13].map((n) => ({ shot: n, visual: fault[n - 1].visual, caption: fault[n - 1].caption, beat: fault[n - 1].beat, ...(fault[n - 1].thing ? { thing: fault[n - 1].thing, reads: fault[n - 1].reads } : {}), ...(over[n] || {}) }));
  const o = { faults, speakers: ["VALENTINA", "JAMAL"], place: NINE, check };
  // the fault: shot 4 — the clock at 2:29 — turned into the early look. The insert stays; the early look is still wanted (R2);
  // the ending and the pointing line come in
  const ate = takeHeld(fault, answer({ 2: two, 4: look, 12: twelve, 13: end }), o);
  assert.deepEqual(ate.scenes[3], fault[3], "the clock reading 2:29 is still shot 4");
  assert.deepEqual(ate.fixed, ["R3", "R4", "R5"]);
  assert.deepEqual(ate.still, ["R2"]);
  assert.equal(ate.scenes[12].caption, "");
  // the early look given in another shot, the insert kept as it was: all of it comes in
  const kept = takeHeld(fault, answer({ 2: { ...two, ...look, caption: two.caption, beat: "two" }, 12: twelve, 13: end }), o);
  assert.deepEqual(kept.fixed, ["R2", "R3", "R4", "R5"]);
  assert.deepEqual(kept.scenes[3], fault[3]);
  // the same insert sent back with another reading is not taken either
  assert.deepEqual(takeHeld(fault, answer({ 2: { ...two, ...look, caption: two.caption, beat: "two" }, 4: { reads: "2:30" }, 12: twelve, 13: end }), o).scenes[3], fault[3]);
  // the ask says so
  const ask = heldAsk({ idea: NURSE, figure: FIGURE, two: ["VALENTINA", "JAMAL"], scenes: fault, faults, place: NINE }).ask;
  assert.ok(ask.includes("Every \"insert\" in these shots (shot 4) stays exactly as it is — the same THING, the same reading"));
});

/* ───────── 8 · a dead-only figure shown in ANY scene keeps its entry ───────── */

test("8 · the late grandmother seen in a MIDDLE scene keeps her entry — no scene shows somebody with no portrait", () => {
  const SISTERS = "Two sisters clearing out their late grandmother's house find a door in the hallway that has been wallpapered over";
  const GRAN = "the grandmother, a small woman in her eighties in a grey cardigan";
  const plan = (middle: string) => ({ title: "t", musicMood: "m", cast: ["VALENTINA, x", "MEI, y", GRAN], places: ["the kitchen", "the upstairs hallway"], parts: [{ where: "the kitchen", what: "They find the door." }, { where: "the upstairs hallway", what: middle }, { where: "the upstairs hallway", what: "They tear the paper away; the door opens on a dark narrow room." }] });
  assert.equal(planFigureHeld(plan("MEI ALONE: she peels the paper; in the dark, the grandmother stands at the far wall, watching her."), { chosen: ["VALENTINA", "MEI"], idea: SISTERS }).dropped, "");
  assert.equal(planFigureHeld(plan("MEI ALONE: she peels the paper and finds the grandmother's photo behind it."), { chosen: ["VALENTINA", "MEI"], idea: SISTERS }).dropped, GRAN, "her photo is not her: dropped as before");
});

/* ───────── 9 · a label is the place it names, not the place it is near ───────── */

test("9 · 'the nurses' station opposite room nine' is the station — the reported ending there is held; the hallway by the basement door still counts", () => {
  const OPP = "the nurses' station opposite room nine";
  assert.deepEqual(threatPlacesIn([OPP, NINE], NURSE), [NINE]);
  assert.deepEqual(planEndsAway({ parts: [{ where: OPP }, { where: NINE }, { where: OPP }] }, NURSE), { last: OPP, threat: NINE, words: [] });
  assert.deepEqual(threatPlacesIn(["the corridor outside room nine", NINE], NURSE), [NINE]);
  // the threat room's own way in is where the threat is: the open basement door
  assert.deepEqual(threatPlacesIn(["the kitchen of a big old house at night", "the upstairs hallway by the basement door"], HOUSE), ["the upstairs hallway by the basement door"]);
  assert.deepEqual(threatPlacesIn(["the kitchen next to the basement", "the bottom of the basement stairs"], HOUSE), ["the bottom of the basement stairs"]);
});
