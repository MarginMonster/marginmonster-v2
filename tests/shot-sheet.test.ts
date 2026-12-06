/* THE SHOT GATE · S1 — THE CONTINUITY SHEET v1 (app/lib/shot-sheet.ts). The twelfth film, "The Pillow's Secret" (2026-12-05;
 * tests/fixtures/twelfth-script.json is its script as the writer gave it): shot 12 opened on the board's room-nine picture, the
 * old patient lying in the bed VALENTINA had found EMPTY two shots before — nothing knew what each shot's picture may hold. The
 * sheet says it, from the engine's own readers: the places and their states, the figure gone (widened for the skeptic's recall
 * cases, never by changing acted-staging.ts), the people each shot's words place in it, what a shot hands on (stateAfter), and
 * moments compared by what they SHOW, never by state id. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { figureGoneSince, figureIn } from "../app/lib/acted-staging.ts";
import { GONE_WIDE, figureGoneWide, figureLeavesWide, lensSaid, momentAt, placeBaseOf, sameMoment, sheetLine, sheetOf, stateAfter, withBase, bedRuleOf, type SheetScene } from "../app/lib/shot-sheet.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const TWELFTH = JSON.parse(fs.readFileSync(path.join(here, "fixtures", "twelfth-script.json"), "utf8")) as SheetScene[];
const ELEVENTH = JSON.parse(fs.readFileSync(path.join(here, "fixtures", "eleventh-script.json"), "utf8")) as SheetScene[];
const PAIR = ["VALENTINA", "JAMAL"];
const FIG = "THE OLD PATIENT IN BED NINE";
const LOOK = "an elderly woman, thin and silver-haired, lying rigid in a hospital gown, her eyes never blinking as she stares at the dark corner of her room";
const CAST = ["VALENTINA, a glamorous Latina woman in her late twenties with voluminous dark waves", "JAMAL, a magnetic Black man in his early thirties", `${FIG}, ${LOOK}`];
const inView = (v: string): boolean => !!figureIn(v, { speakers: PAIR, cast: CAST, names: PAIR });
const sheet12 = () => sheetOf({ scenes: TWELFTH, figure: { who: FIG, look: LOOK }, names: PAIR, cast: CAST, restraint: true, photographed: true });
const ROOM = "a dim hospital patient room, bed nine against the wall, a da";
const HALL = "a quiet hospital ward corridor at night, dim fluorescent lig";
/** a place left with the patient in bed, a corridor, and a return — `line` is the second shot in the room (the return-state test's) */
const back = (line: string, wide = true) => (wide ? figureGoneWide : figureGoneSince)({
  visuals: ["Valentina and Jamal ease into room nine, where the old patient in bed nine lies rigid.", line, "Valentina and Jamal walk the corridor.", "Valentina and Jamal step back into room nine."],
  places: ["room nine", "room nine", "corridor", "room nine"], figure: FIG, from: 0, to: 3, names: PAIR, inView,
});
// the skeptic's eleven ordinary lines, the six "nor another" lines (tests/acted-round15-return-state.test.ts) and the judge's eight
// (scratchpad gate/judge/probe-gone-landed.mts) — the patient STAYS in bed in every one
const ORDINARY = [
  "Valentina steps to bed nine and checks the old patient's pulse.",
  "The old patient in bed nine slowly turns her head toward the door.",
  "The old patient in bed nine lies rigid, her eyes moving to follow Jamal.",
  "The old patient in bed nine lies rigid, staring into the empty corner.",
  "Valentina sets an empty water cup on the tray beside bed nine.",
  "Valentina calls softly to the old patient in bed nine, but nobody answers.",
  "Jamal sits on the end of the bed, his hands empty, watching the old patient.",
  "Jamal leans over bed nine to fix the old patient's drip.",
  "Valentina reaches toward the old patient in bed nine, then stops.",
  "The monitor beside bed nine has gone quiet; the old patient lies still.",
  "Jamal walks to the old patient's bed and adjusts the pillow under her head.",
  "Valentina glances at the empty chair by the window.",
  "Valentina glances at the empty bed next to the old patient's.",
  "The other bed is empty, but the old patient in bed nine lies rigid.",
  "The old patient watches Jamal leave the room.",
  "Jamal leaves the room while the old patient in bed nine sleeps.",
  "The old patient in bed nine lies still, her eyes gone glassy.",
  "The old patient in bed nine lies rigid, staring into the empty corner.",
  "Valentina calls softly to the old patient in bed nine, but nobody answers.",
];

test("the twelfth film's places, visits and states — room nine #1 for shots 1–5 (and 10, where she finds the bed empty), #2 gone from shot 11, #3 the reveal", () => {
  const s = sheet12();
  assert.equal(s.v, 1);
  assert.deepEqual(Object.keys(s.places), [ROOM, HALL]);
  const room = s.places[ROOM], hall = s.places[HALL];
  assert.deepEqual(room.visits, [[0, 4], [9, 12]]);
  assert.deepEqual(hall.visits, [[5, 8]]);
  assert.deepEqual(room.states.map((x) => ({ no: x.no, figure: x.figure, bed: x.bed, shots: x.shots.map((k) => k + 1) })), [
    { no: 1, figure: "in_bed", bed: "occupied", shots: [1, 2, 3, 4, 5, 10] },
    { no: 2, figure: "gone", bed: "empty", shots: [11, 12] },
    { no: 3, figure: "here", bed: "empty", shots: [13] },
  ]);
  assert.deepEqual(hall.states.map((x) => ({ figure: x.figure, bed: x.bed, shots: x.shots.map((k) => k + 1) })), [{ figure: null, bed: null, shots: [6, 7, 8, 9] }]);
  assert.equal(room.states[1].id, `${ROOM}#2`);
  // gone since shot 10's own words — counted from the shot after it (figureGoneSince's rule)
  assert.deepEqual(s.shots.filter((x) => x.gone).map((x) => [x.n, (x.goneAt ?? -1) + 1]), [[11, 10], [12, 10]]);
  assert.ok(room.bedAlone && room.hasBed);
  assert.ok(!hall.bedAlone, "a ward corridor is never one bed's");
  // the clock, the door: record only
  assert.match(hall.clock || "", /^ONE CLOCK IN THE PICTURE/);
  assert.equal(room.clock, null);
  assert.deepEqual(s.shots.map((x) => x.door), [null, "open", "open", "open", "open", null, null, null, null, null, null, null, null]);
  // the beats and the writer's plans, the speakers, the silent shots
  assert.deepEqual(s.shots.map((x) => x.beat || x.plan || "-"), ["hold", "two", "over", "single", "hold", "two", "single", "insert", "two", "single", "insert", "two", "-"]);
  assert.deepEqual(s.shots.map((x) => x.speaker || "-"), ["-", "VALENTINA", "JAMAL", "VALENTINA", "-", "JAMAL", "VALENTINA", "-", "VALENTINA", "VALENTINA", "-", "VALENTINA", "-"]);
  // nobody's words let them smile or look at the lens in this film
  assert.ok(s.shots.every((x) => !x.smiles && !x.lensSaid));
});

test("the people each shot's words place in it — the two by name, never the figure; 'the woman' said of the patient is no one new", () => {
  const s = sheet12();
  assert.deepEqual(s.shots.map((x) => x.named.length), [2, 2, 1, 1, 2, 2, 2, 0, 2, 1, 0, 2, 2]);
  assert.ok(s.shots.every((x) => x.others === 0), JSON.stringify(s.shots.map((x) => x.others)));
  assert.equal(s.shots[3].figureHere, true);
  // other people the words put in the picture count; a picture of one, or one of the two's own words, does not
  const t = sheetOf({ scenes: [
    { visual: "Valentina and Jamal stand at the desk while a doctor walks past behind them.", where: "a ward" },
    { visual: "Two orderlies wheel a trolley past Valentina and Jamal.", where: "a ward" },
    { visual: "Valentina holds up a photo of a smiling man for Jamal.", where: "a ward" },
    { visual: "Jamal glances at the nurses' station, where the man looks back at Valentina.", where: "a ward" },
  ], names: PAIR, cast: CAST, photographed: true });
  assert.deepEqual(t.shots.map((x) => x.others), [1, 2, 0, 0]);
});

test("…in any film, not only a hospital's: the waitress, the bartender, their neighbor, Mei's mom (the S1 review: uncounted, COUNT read 3 > 2 on a correct picture and spent the film's retakes)", () => {
  const lines: Array<[string, number]> = [
    ["Omar and Mei sit at a diner booth as a waitress pours their coffee.", 1],
    ["Omar and Mei sit at the bar while the bartender polishes a glass behind them.", 1],
    ["A barista slides two cups across the counter to Omar and Mei.", 1],
    ["Omar and Mei wave to their neighbor across the street.", 1],
    ["Omar and Mei stand at the reception desk while the receptionist types.", 1],
    ["Omar and Mei share a cab as the driver hums along to the radio.", 1],
    ["Omar and Mei sit in the classroom while the teacher writes on the board.", 1],
    ["Omar and Mei dodge a waiter carrying a tray of drinks.", 1],
    ["Omar and Mei sit on the couch as Mei's mom brings in cookies.", 1],
    ["Omar and Mei stand in line behind a man with a stroller.", 1],
    // (plural: at least two; one of them: one)
    ["Omar and Mei weave between the guests.", 2],
    ["One of the nurses waves at Omar and Mei.", 1],
    // (nobody: a thing named after people, one of the two named right after the noun, a picture of one)
    ["Omar and Mei sit in a diner.", 0],
    ["Omar slides into the passenger seat while Mei drives.", 0],
    ["Omar and Mei carry the bags into the guest room.", 0],
    ["Mei hugs her husband Omar at the door.", 0],
    ["Omar and Mei stare at a photo of her mother.", 0],
  ];
  const s = sheetOf({ scenes: lines.map(([visual]) => ({ visual, caption: "OMAR: Fine.", where: "a diner" })), names: ["OMAR", "MEI"], cast: ["OMAR, a lanky man in his thirties in a denim jacket", "MEI, a sharp-eyed woman in her late twenties in a red blazer"], photographed: true });
  lines.forEach(([line, n], i) => assert.equal(s.shots[i].others, n, line));
});

test("the eleventh film: room nine is drawn with its bed already empty — the bed is empty from its first shot; the patient seen through the corridor's open door", () => {
  const s = sheetOf({ scenes: ELEVENTH, figure: { who: FIG, look: LOOK }, names: PAIR, cast: CAST, restraint: true, photographed: true });
  const keys = Object.keys(s.places);
  assert.equal(keys.length, 2);
  const [hall, room] = keys.map((k) => s.places[k]);
  assert.deepEqual(hall.states.map((x) => [x.figure, x.bed, x.shots.map((k) => k + 1)]), [[null, null, [1, 2]], ["in_bed", "occupied", [3, 4, 5]]]);
  assert.deepEqual(room.states.map((x) => [x.figure, x.bed, x.shots.map((k) => k + 1)]), [[null, "empty", [6, 7]], ["gone", "empty", [8, 9, 10, 11, 12]], ["here", "empty", [13]]]);
  // what a picture SHOWS: the bed empty and nobody in it, before and after "gone" — the same moment
  assert.equal(sameMoment(momentAt(s, 5), momentAt(s, 8)), true);
});

test("THE FIGURE GONE, READ WIDER — the skeptic's recall cases: climbs out, gets up and leaves, slips out, is gone from the bed, the bed is empty", () => {
  for (const line of [
    "The old patient in bed nine climbs out and walks out the door.",
    "The old patient in bed nine gets up and leaves.",
    "The old patient in bed nine slips out of the room.",
    "The old patient in bed nine is gone from the bed.",
    "Valentina turns round: the bed is empty.",
  ]) {
    const g = back(line);
    assert.ok(g, line);
    assert.equal(g!.at, 1, line);
    assert.equal(g!.bed, true, line);
  }
  // the first three the landed reader misses (the judge's probe) — widened HERE only
  for (const line of ["The old patient in bed nine climbs out and walks out the door.", "The old patient in bed nine gets up and leaves.", "The old patient in bed nine slips out of the room."]) assert.equal(back(line, false), null, line);
  // …and more of the same kind
  for (const line of ["The old patient in bed nine wanders off into the dark.", "The old patient in bed nine has left.", "The old patient in bed nine is no longer there.", "Suddenly the old patient in bed nine shuffles out of the room."]) assert.ok(back(line), line);
  // an out-verb with where it goes is a leaving — the clause's end, "and …", out of sight, into the corridor, out the window, out
  // through the door; the first place it goes need not be the first out-verb ("climbs out from under the covers and walks out")
  for (const line of [
    "The old patient in bed nine climbs out from under the covers and walks out the door.",
    "The old patient in bed nine slips out of sight.",
    "The old patient in bed nine slips out quietly.",
    "The old patient in bed nine creeps out into the corridor.",
    "The old patient in bed nine walks out through the door.",
    "The old patient in bed nine climbs out the window.",
  ]) assert.ok(back(line), line);
});

test("…and never when she APPEARS, or reaches — out from under the bed, out of the shadows, out a thin hand (the S1 review: read as gone, R-BED drew her out of the bed she still lay in)", () => {
  for (const line of [
    "The old patient in bed nine crawls out from under the bed.",
    "The old patient in bed nine steps out of the shadows toward them.",
    "The old patient in bed nine creeps out of the dark corner.",
    "The old patient in bed nine shuffles out from behind the curtain.",
    "The old patient in bed nine walks out of the dark.",
    "The old patient in bed nine slips out a thin hand from under the blanket.",
    "The old patient in bed nine crawls out slowly from under the bed.",
    "The old patient in bed nine slides out from beneath the blanket.",
    // (a bare "steps out" in a sentence that says where she comes out from)
    "From the shadows, the old patient in bed nine steps out.",
    "The old patient in bed nine steps out, from behind the curtain.",
    "Out of the darkness the old patient in bed nine crawls out and stares.",
  ]) {
    assert.equal(back(line), null, line);
    assert.equal(back(line, false), null, line);
    assert.equal(figureLeavesWide(line, FIG, PAIR), false, line);
  }
  assert.ok(!GONE_WIDE.test("slips out a thin hand") && !GONE_WIDE.test("crawls out from under the bed") && GONE_WIDE.test("slips out of the room"));
});

test("…and never on an ordinary line: the patient stays in bed in every one of the skeptic's, the return-state test's and the judge's lines", () => {
  for (const line of ORDINARY) {
    assert.equal(back(line), null, line);
    assert.equal(back(line, false), null, line);
  }
  // the wider verbs are the figure's only — never one of the two's, never denied, never watched
  for (const line of [
    "The old patient watches her leave.",
    "The old patient never leaves.",
    "The old patient in bed nine tries to climb out.",
    "Valentina checks bed nine and walks out.",
    "Valentina pulls back the blanket of bed nine and walks out.",
    "The old patient in bed nine stares as Valentina walks out.",
    "The old patient's daughter walks out.",
    "The old patient in bed nine lets Jamal step out.",
    "Jamal sees the old patient in bed nine and steps out.",
  ]) assert.equal(figureLeavesWide(line, FIG, PAIR), false, line);
  assert.ok(GONE_WIDE.test("climbs out") && GONE_WIDE.test("gets up and leaves") && !GONE_WIDE.test("has gone quiet") && !GONE_WIDE.test("steps to the bed"));
});

test("figureGoneWide equals figureGoneSince wherever the landed reader decides — both fixtures, every shot, from every place's first shot", () => {
  for (const scenes of [TWELFTH, ELEVENTH]) {
    const places = scenes.map((x) => String(x.where));
    for (let to = 1; to < scenes.length; to++) {
      const from = places.indexOf(places[to]);
      const o = { visuals: scenes.map((x) => x.visual), places, figure: FIG, from, to, names: PAIR, inView };
      assert.deepEqual(figureGoneWide(o), figureGoneSince(o), `to ${to}`);
    }
  }
});

test("stateAfter — what a shot HANDS ON is its start with its own change applied: the frame where the bed was just found empty is an empty bed (the skeptic's stamp fault)", () => {
  const s = sheet12();
  // shot 10 (i 9) finds the bed empty: it STARTS in room nine #1, and hands on the bed empty — the start of shot 11
  assert.deepEqual(momentAt(s, 9), { place: ROOM, who: "in_bed", bed: "occupied" });
  assert.deepEqual(stateAfter(s, 9), { place: ROOM, who: "none", bed: "empty" });
  assert.equal(sameMoment(stateAfter(s, 9), momentAt(s, 10)), true);
  assert.equal(sameMoment(momentAt(s, 9), momentAt(s, 10)), false, "stamped with its START, the next shot's chained seed would be faulted");
  // the last shot in a place before another: its own state (nothing changed in it)
  assert.deepEqual(stateAfter(s, 4), momentAt(s, 4));
  // a chained shot right after a bed-emptying shot: its seed (that shot's hand-on, stamped stateAfter) is the moment it wants
  const chain = sheetOf({ scenes: [
    { visual: "Valentina and Jamal ease into room nine, where the old patient in bed nine lies rigid.", where: "room nine" },
    { visual: "Valentina pulls back the blanket: the bed is empty.", caption: "VALENTINA: She's gone.", where: "room nine" },
    { visual: "Valentina stares at the bare sheets as Jamal backs away.", caption: "JAMAL: Where did she go?", where: "room nine" },
  ], figure: { who: FIG, look: LOOK }, names: PAIR, cast: CAST, photographed: true, restraint: true });
  assert.equal(sameMoment(stateAfter(chain, 1), momentAt(chain, 2)), true);
});

test("moments are compared by what they SHOW, never by state id — gone, then back in her bed: the third state is the first again", () => {
  const s = sheetOf({ scenes: [
    { visual: "Valentina and Jamal ease into room nine, where the old patient in bed nine lies rigid.", where: "room nine" },
    { visual: "Valentina finds bed nine empty, the sheets thrown back.", caption: "VALENTINA: She's not here.", where: "room nine" },
    { visual: "Valentina and Jamal stare at the empty bed.", caption: "JAMAL: She can't have walked.", where: "room nine" },
    { visual: "The old patient in bed nine lies in her bed again, staring at Valentina.", where: "room nine" },
  ], figure: { who: FIG, look: LOOK }, names: PAIR, cast: CAST, photographed: true, restraint: true });
  const ids = s.shots.map((x) => x.state);
  assert.equal(new Set(ids).size, 3);
  assert.deepEqual(s.places["room nine"].states.map((x) => x.figure), ["in_bed", "gone", "in_bed"]);
  assert.notEqual(ids[0], ids[3]);
  assert.equal(sameMoment(momentAt(s, 0), momentAt(s, 3)), true);
  assert.equal(sameMoment(momentAt(s, 0), momentAt(s, 2)), false);
  // another place, or nothing to compare: no verdict
  assert.equal(sameMoment(momentAt(s, 0), { place: "corridor", who: "none", bed: null }), null);
  assert.equal(sameMoment(null, momentAt(s, 0)), null);
  assert.equal(sameMoment({ place: "room nine", who: "in_bed", bed: null }, momentAt(s, 0)), true);
});

test("a place opened without naming the figure: 'unknown', never 'gone' — no verdict against her in her bed; the bed the words empty still tells", () => {
  const s = sheetOf({ scenes: [
    { visual: "Valentina and Jamal ease the door open and step quietly into the dim room.", where: "room nine" },
    { visual: "Valentina sets her clipboard on the tray table while Jamal checks the drip stand.", caption: "VALENTINA: Nobody has been in here for hours.", where: "room nine" },
    { visual: "Jamal glances at the old patient in bed nine, who lies rigid, staring at the corner.", caption: "JAMAL: Let her rest.", where: "room nine" },
    { visual: "Valentina pulls back the blanket: the bed is empty.", caption: "VALENTINA: She's gone.", where: "room nine" },
    { visual: "Jamal backs away from the empty bed.", caption: "JAMAL: Where did she go?", where: "room nine" },
  ], figure: { who: FIG, look: LOOK }, names: PAIR, cast: CAST, photographed: true, restraint: true });
  assert.deepEqual(s.shots.map((x) => momentAt(s, x.i)!.who), ["unknown", "unknown", "in_bed", "in_bed", "none"]);
  assert.deepEqual(stateAfter(s, 1), { place: "room nine", who: "unknown", bed: null });
  // the sheet's states keep the words' own figure (null: never named here yet)
  assert.deepEqual(s.places["room nine"].states.map((x) => x.figure), [null, "in_bed", "gone"]);
  for (const k of [2, 3, 4]) assert.equal(sameMoment(momentAt(s, 0), momentAt(s, k)), null, `shot ${k + 1}`);
  assert.equal(sameMoment(stateAfter(s, 1), momentAt(s, 2)), null);
  assert.equal(sameMoment({ place: "room nine", who: "unknown", bed: "occupied" }, momentAt(s, 4)), false, "two beds the words set, and differ");
  assert.equal(sameMoment({ place: "room nine", who: "unknown", bed: null }, { place: "room nine", who: "unknown", bed: null }), null);
  // the eleventh film's room nine, its bed empty by its own words: "none" from its first shot — the same picture as "gone"
  const eleventh = sheetOf({ scenes: ELEVENTH, figure: { who: FIG, look: LOOK }, names: PAIR, cast: CAST, restraint: true, photographed: true });
  assert.deepEqual([momentAt(eleventh, 0)!.who, momentAt(eleventh, 5)!.who, momentAt(eleventh, 8)!.who], ["unknown", "none", "none"]);
});

test("placeBaseOf — a busy ward's approved extras are allowed; IN BED only where the one lying in a bed is the figure", () => {
  // room nine's picture: the two and the patient in her bed
  assert.deepEqual(placeBaseOf(3, true, true), { count: 3, bed: true, figureSeen: true, extras: 0, bedRule: true });
  // the corridor: the two, no bed, no figure
  assert.deepEqual(placeBaseOf(2, false, false), { count: 2, bed: false, figureSeen: false, extras: 0, bedRule: true });
  // a ward: two other patients in beds, no figure — nobody's bed may be asked about
  assert.deepEqual(placeBaseOf(4, true, false), { count: 4, bed: true, figureSeen: false, extras: 2, bedRule: false });
  // the figure in bed AND another person beside a bed: someone else may lie in one — not asked
  assert.equal(placeBaseOf(4, true, true).bedRule, false);
  assert.equal(placeBaseOf(4, true, true).extras, 1);
  // the figure is not this place's: not seen here
  assert.deepEqual(placeBaseOf(3, true, true, false), { count: 3, bed: true, figureSeen: false, extras: 1, bedRule: false });
  // reads that could not be made: no rule from them (the words decide), no extras
  assert.deepEqual(placeBaseOf(null, null, null), { count: null, bed: null, figureSeen: null, extras: 0, bedRule: null });
  assert.deepEqual(placeBaseOf(Number.NaN, true, undefined), { count: null, bed: true, figureSeen: null, extras: 0, bedRule: null });
  // hung on the sheet: the base rule wins over the words'; unread, the words' (one bed, never a ward)
  const s = sheet12();
  assert.equal(bedRuleOf(s.places[ROOM]), true);
  const ward = withBase(s, ROOM, placeBaseOf(4, true, false));
  assert.equal(bedRuleOf(ward.places[ROOM]), false);
  assert.equal(s.places[ROOM].base, undefined, "the old sheet is untouched");
  assert.equal(bedRuleOf(withBase(s, ROOM, placeBaseOf(null, null, null)).places[ROOM]), true);
});

test("the words that ask for a look into the lens; a smile the words allow", () => {
  for (const t of ["She turns and looks straight at the camera.", "He speaks into the lens.", "Valentina stares toward us, unblinking.", "Jamal breaks the fourth wall"]) assert.equal(lensSaid(t), true, t);
  for (const t of ["She looks at Jamal.", "He glances past the camera at the door.", "The old patient stares at the dark corner."]) assert.equal(lensSaid(t), false, t);
  const s = sheetOf({ scenes: [
    { visual: "Jamal grins at Valentina across the desk.", caption: "JAMAL: Gotcha.", where: "a desk" },
    { visual: "Valentina looks up.", caption: "VALENTINA: Very funny.", where: "a desk", feel: "amused despite herself" },
    { visual: "Valentina looks up.", caption: "VALENTINA: Stop it.", where: "a desk", feel: "tense, annoyed" },
  ], names: PAIR, photographed: true, restraint: true });
  assert.deepEqual(s.shots.map((x) => x.smiles), [true, true, false]);
});

test("a film with no figure, three speakers in one place, and an empty script", () => {
  const three = sheetOf({ scenes: [
    { visual: "Omar, Mei and Lena stand around the kitchen table.", caption: "OMAR: We should call someone.", where: "a farmhouse kitchen" },
    { visual: "Mei leans in while Lena and Omar watch the window.", caption: "MEI: Nobody would come out here.", where: "a farmhouse kitchen" },
  ], names: ["OMAR", "MEI", "LENA"], photographed: true, restraint: true, twoHander: false });
  assert.equal(three.twoHander, false);
  assert.deepEqual(three.shots.map((x) => x.named), [["OMAR", "MEI", "LENA"], ["OMAR", "MEI", "LENA"]]);
  assert.equal(three.figure, null);
  assert.ok(three.shots.every((x) => !x.gone && !x.figureHere));
  const empty = sheetOf({ scenes: [] });
  assert.deepEqual([empty.shots.length, Object.keys(empty.places).length], [0, 0]);
  assert.equal(sheetLine(empty, 0), "SHEET -");
  // the sheet is deterministic: the same script, the same print; another script, another
  assert.equal(sheet12().hash, sheet12().hash);
  assert.notEqual(sheet12().hash, three.hash);
});

test("sheetLine — one short line a shot, at most 200 characters", () => {
  const s = sheet12();
  assert.equal(sheetLine(s, 10), `SHEET ${ROOM.slice(0, 32)} #2 (gone since 10)`);
  assert.equal(sheetLine(s, 0), `SHEET ${ROOM.slice(0, 32)} #1 (in bed)`);
  assert.equal(sheetLine(s, 12), `SHEET ${ROOM.slice(0, 32)} #3 (in view)`);
  assert.equal(sheetLine(s, 10, { maxPeople: 2, ask: { smile: true, lens: true, count: true, bed: true }, decide: { smile: true, lens: true, count: false, bed: true } }), `SHEET ${ROOM.slice(0, 32)} #2 (gone since 10) max 2 asks SMILE LENS count BED`);
  for (let i = 0; i < s.shots.length; i++) assert.ok(sheetLine(s, i, { maxPeople: 3, ask: { a: true }, decide: { a: true } }).length <= 200);
  const long = sheetOf({ scenes: [{ visual: "x".repeat(500), where: "y".repeat(500) }] });
  assert.ok(sheetLine(long, 0, { maxPeople: 9, ask: Object.fromEntries(Array.from({ length: 80 }, (_, k) => [`question${k}`, true])), decide: {} }).length <= 200);
});
