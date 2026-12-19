/* ROUND 5'S REPAIR (2026-12-02) — the review of round 5 (acted-writer-round5.test.ts) read its code as a viewer on GOOD scripts and
 * lines, and found it changing what was right. Each finding below is held on the probe's own words (scratchpad round5/review-misfire
 * and review-downstream). acted-grammar.ts, acted-staging.ts, film-engine.server.ts, film-length.ts, web.archive.tsx, web.film.tsx.
 *   1 · round 5 is the HORROR film's: a thriller, a comedy, a drama are not rewritten in code, nor told its new rules;
 *   2 · an hour is changed only where it is wrong NOW: never a time gone ("checked her at midnight"), one still to come ("next check
 *       is at three a.m.", "I'll take the three o'clock round"), "one tonight", or the bed's number outside its check;
 *   3 · an insert of a thing OF the figure ("the little girl's muddy footprints") stays an insert;
 *   4 · DENIES never fires on a thing a person takes out of their own ("his flashlight"), nor on a bare "There's nothing";
 *   5 · "the little girl calls Mei's name" shows her ("the patient call bell" still does not);
 *   6 · "turns to WATCH them sleep" is no watch to find;
 *   7 · a doll "seeming to watch the bed" is no clock;
 *   8 · a wordless shot 1 not marked "hold" IS the opening hold, in code — no paid ask;
 *   9 · "Who she was before all this, nobody here remembers." is no question;
 *  10 · the "baby monitor" is no baby: the woman is the figure;
 *  11 · somebody alone in a place is alone in the hold made of an insert there;
 *  12 · the renderer reads "the guest ledger" as a ledger, as the engine does (ROLE_AS_THING);
 *  13 · the hold made of the figure's insert keeps the insert's own words (the grey coat, the lit stairs);
 *  14 · a clock insert whose picture says another time is told one time;
 *  15 · the Archive counts a music video down from a music video's range;
 *  16 · the cast age check holds the two when the plan adds the figure as a third.
 * ACTED_SCRIPT_TRUTH=off (or ACTED_GRAMMAR=off): as before (the last test). */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  clockAtTurn, deniesPicture, figureSeenIn, heldFaults, ideaFigureWord, ideaObject, openingHold, personInserts, planFigureCast,
  questionsAsked, timesHeld, timesIn, turnOf,
} from "../app/lib/acted-grammar.ts";
import { ROLE_AS_THING, figureIn } from "../app/lib/acted-staging.ts";
import { renderMinutes, sungFilmMinutes } from "../app/lib/film-length.ts";

type Sc = { visual: string; caption?: string; where?: string; beat?: string; thing?: string; reads?: string; secs?: number; who?: string[] };
const root = process.cwd();
const read = (...p: string[]) => fs.readFileSync(path.join(root, ...p), "utf8").replace(/\r\n/g, "\n");
const engine = read("app", "lib", "film-engine.server.ts");
const withEnv = <T,>(k: string, v: string, f: () => T): T => { const was = process.env[k]; process.env[k] = v; try { return f(); } finally { if (was === undefined) delete process.env[k]; else process.env[k] = was; } };
const rules = (fs: ReadonlyArray<{ rule: string }>): string[] => fs.map((f) => f.rule);

const NURSE = "Two night-shift nurses on a quiet hospital ward: the old patient in bed nine never speaks, she only stares at the dark corner of her room. At 2:30 one nurse finds her bed empty, and a note under the pillow";
const GIRL = "Two friends house-sitting an old farmhouse: a little girl in a white nightdress keeps appearing at the end of the upstairs hall";
const HALL = "the upstairs hall of an old farmhouse at night";
/** a GOOD eight-shot horror film (the review's control): a wordless opening hold, two inserts, a wordless ending on its figure */
const good = (): Sc[] => [
  { where: HALL, beat: "hold", caption: "", secs: 7, visual: "Mei and Omar stand at the top of the stairs with their bags, the farmhouse silent around them." },
  { where: HALL, beat: "two", caption: "OMAR: Big place for one weekend. You take the room at the end.", visual: "Omar drops the bags by the banister and looks down the long dark hall." },
  { where: HALL, beat: "over", caption: "MEI: Fine, but you're checking every window before we sleep.", visual: "Mei pushes open the first bedroom door and peers into the dark room." },
  { where: HALL, beat: "insert", caption: "", thing: "the old brass key on the hall table", visual: "The old brass key lies on the hall table beside a vase of dead flowers." },
  { where: HALL, beat: "two", caption: "MEI: Did you hear that? Someone's walking at the far end.", visual: "Mei grips the banister, staring down the hall as a floorboard creaks." },
  { where: HALL, beat: "insert", caption: "", thing: "small muddy footprints on the hall runner", visual: "Small muddy footprints lead down the hall runner, still wet." },
  { where: HALL, beat: "over", caption: "OMAR: Stay behind me. Whoever it is, they're not getting past us.", visual: "Omar steps ahead of Mei toward the dark end of the hall." },
  { where: HALL, caption: "", visual: "At the far end of the hall the little girl stands barefoot in her white nightdress, small and still in the dark, as Mei and Omar freeze." },
];
const held = (scenes: Sc[], idea = GIRL, figure = "the little girl") => heldFaults({ scenes, figure, early: false, shows: true, threat: [], truth: { idea, turn: -1 } });
/** the live house film (writer lab, live-after/house-8.json): its figure written as an INSERT at shot 6 */
const STAIRS = "a hallway at the top of the basement stairs in a big old house, painted walls and a plain door";
const HOUSE: Sc[] = [
  { visual: "MEI and OMAR stand before the basement door, which they locked an hour ago, now standing wide open onto dark stairs.", where: STAIRS, beat: "hold" },
  { visual: "OMAR crouches, calling the big black dog, but it presses flat against the far wall, trembling, refusing to come.", caption: "OMAR: Come on, it's fine, nothing's down there, just come here to me.", where: STAIRS },
  { visual: "OMAR runs his hand over the lock plate on the open door, finding it undamaged, still turned to locked.", caption: "MEI: You said you turned that lock yourself, you checked it twice before we left it.", where: STAIRS },
  { visual: "MEI reaches toward the light switch inside the door frame, her fingers stopping at the edge of the dark.", caption: "MEI: It's still locked, Omar. So why is it just standing open like that.", where: STAIRS },
  { visual: "Mei flips the switch and the stairwell light comes on, both she and Omar look down into the stairs.", caption: "MEI: The light's on now, so just tell me there's nothing there.", where: STAIRS, beat: "two" },
  { visual: "Far down at the bottom of the lit stairs the thin figure stands motionless in the grey coat, facing up toward them.", where: STAIRS, beat: "insert", thing: "the thin figure standing motionless at the bottom of the stairs" },
  { visual: "The big black dog whines once, low and long, and backs further away behind Mei and Omar, claws scraping the floor.", caption: "OMAR: Nothing can be down there, Mei, I'm going to go look.", where: STAIRS, beat: "over" },
  { visual: "Mei grips Omar's arm hard, holding him back at the top step, both staring down at the thin figure, unmoving.", where: STAIRS },
];

/* ═════════ 1 · HORROR ONLY ═════════ */

test("1 · round 5 is the horror film's: the engine's truth pass and what the writer is told of it need the horror flag", () => {
  assert.ok(engine.includes("const truthOn = acted && grammar.beats && grammar.restraint && scriptTruthOn() && !asWritten;"));
  assert.ok(engine.includes("const truthSaid = (p: PartOf | null): string[] => (horrorFilm && grammar.beats && scriptTruthOn() ? [insertsOwned("));
  // (planFigureCast was already the horror film's)
  assert.ok(engine.includes("if (acted && tmpl.key === \"horror\" && grammar.restraint && grammar.beats && !actedThreat && scriptTruthOn()) {"));
  // …and the shipped thriller starter's plot — "Only one of them was told the meeting had been moved" — is never rewritten, even by
  // a horror film's rules: "They moved it to eleven o'clock" is no claim of the time now
  const starter = "A whistleblower meets a journalist in a parking garage at midnight. Only one of them was told the meeting had been moved.";
  const lines = [{ caption: "MEI: Where were you?" }, { caption: "OMAR: You're still here? They moved it to eleven o'clock, I got the text this morning." }, { caption: "OMAR: Then who was here at eleven o'clock waiting for me?" }];
  assert.deepEqual(timesHeld(lines, { idea: starter, turn: 0 }).changed, []);
});

/* ═════════ 2 · AN HOUR IS CHANGED ONLY WHERE IT IS WRONG NOW ═════════ */

test("2 · every correct hour stays — a time gone, a time to come, 'one tonight', the bed's number outside its check — and the live faults are still fixed", () => {
  const lines: Array<[number, string]> = [
    [1, "JAMAL: She hasn't slept since nine o'clock, just stares at that corner."],
    [2, "VALENTINA: My shift ends at nine o'clock, then I sleep for a week."],
    [3, "JAMAL: Next check is at three a.m., then coffee, I promise."],
    [8, "VALENTINA: I checked her at midnight and she was fast asleep."],
    [9, "JAMAL: The midnight round was quiet, not a sound from her room."],
    [10, "JAMAL: Just the one tonight, and now she's gone."],
    [11, "VALENTINA: What a night."],
    [12, "JAMAL: Is that you?"],
  ];
  const scenes = Array.from({ length: 13 }, (_, i): Sc => ({ caption: "", visual: `shot ${i + 1}` }));
  for (const [at, c] of lines) scenes[at] = { caption: c, visual: `shot ${at + 1}` };
  assert.deepEqual(timesHeld(scenes, { idea: NURSE, turn: 5 }).changed, [], "the turn is shot 6: every one of these is right");
  assert.deepEqual(timesIn("Just the one tonight, and now she's gone."), [], "'one tonight' is no hour");
  assert.deepEqual(timesIn("Nine o'clock tonight we lock up.").map((x) => x.text), ["Nine o'clock"]);
  // a plan for later, before the turn, is no claim of the time now (the review's p7)
  const ahead = ["VALENTINA: Her next meds are due at four a.m., so wake me if I doze off.", "JAMAL: I'll take the three o'clock round, you sit down for once.", "JAMAL: The day shift won't be here till six in the morning."];
  assert.deepEqual(timesHeld([{ caption: "A: x" }, { caption: "B: y" }, ...ahead.map((caption) => ({ caption })), { caption: "A: x" }, { caption: "B: y" }, { caption: "A: z" }], { idea: NURSE, turn: 5 }).changed, []);
  // after the turn, only a claim of the time NOW is held: "It's only two o'clock" — never "I got here at eight o'clock"
  assert.equal(timesHeld([{ caption: "A: x" }, { caption: "JAMAL: It's only two o'clock, she can't have gone far." }], { idea: NURSE, turn: 0 }).scenes[1].caption, "JAMAL: It's only two-thirty, she can't have gone far.");
  assert.deepEqual(timesHeld([{ caption: "A: x" }, { caption: "JAMAL: I got here at one o'clock and she was asleep." }], { idea: NURSE, turn: 0 }).changed, []);
  // the live faults: "Almost nine o'clock check" just before the 2:30 turn (the bed's NINE), "three in the morning" and "Three a.m.
  // silence" before the 2:30 clock — fixed as round 5 fixed them
  const live = Array.from({ length: 13 }, (_, i): Sc => ({ caption: "", visual: `shot ${i + 1}` }));
  live[2] = { caption: "VALENTINA: Coffee doesn't judge me at three in the morning, your sandwich definitely would.", visual: "" };
  live[4] = { caption: "VALENTINA: Almost nine o'clock check, I'll go first, you finish that sandwich of yours.", visual: "" };
  live[5] = { caption: "VALENTINA: Okay, time for your two-thirty check, let's see how you're doing tonight.", visual: "" };
  const t = timesHeld(live, { idea: NURSE, turn: 5 });
  assert.deepEqual(t.changed.map((c) => c.at), [2, 4]);
  assert.equal(t.scenes[4].caption, "VALENTINA: Almost two-thirty check, I'll go first, you finish that sandwich of yours.");
  assert.equal(timesHeld([{ caption: "JAMAL: Three a.m. silence always makes me feel like the building's holding its breath." }, { caption: "x" }], { idea: NURSE, turn: 1 }).scenes[0].caption, "JAMAL: Two a.m. silence always makes me feel like the building's holding its breath.");
  // the bed's number said as an hour far from the check is left as it is ("since nine o'clock" is a time gone)
  const far = Array.from({ length: 8 }, (_, i): Sc => ({ caption: i === 1 ? "JAMAL: Nine o'clock check went fine, she just stared." : "", visual: "" }));
  assert.deepEqual(timesHeld(far, { idea: NURSE, turn: 6 }).changed, []);
});

/* ═════════ 3 · A THING OF THE FIGURE IS A THING ═════════ */

test("3 · an insert of the figure's trace stays an insert; the figure itself in one is still a hold", () => {
  const film = (thing: string, visual: string): Sc[] => good().map((s, i) => (i === 5 ? { ...s, thing, visual } : s));
  const traces: Array<[string, string, string]> = [
    ["the little girl", "the little girl's muddy footprints on the hall runner", "Small muddy footprints lead down the hall runner, still wet."],
    ["the little girl", "the little girl's red shoe lying on the top stair", "A child's red shoe lies on its side on the top stair."],
    ["the little girl", "the little girl's handprint on the fogged mirror", "A small handprint slowly appears on the fogged mirror."],
    ["THE GUEST", "the guest's handwriting in the old ledger", "Shaky handwriting fills the last page of the old ledger."],
    ["THE GOAT", "the goat's hoofprints in the mud below the window", "Fresh hoofprints sink into the mud below the kitchen window."],
  ];
  for (const [fig, thing, visual] of traces) assert.deepEqual(personInserts(film(thing, visual), { figure: fig, people: ["MEI", "OMAR"] }).changed, [], thing);
  assert.deepEqual(personInserts(film("the little girl standing at the end of the hall", "The little girl stands at the end of the hall."), { figure: "the little girl", people: ["MEI", "OMAR"] }).changed, [5]);
  // (…the figure doing something, with or without the film's own figure named — and what of her IS her, seen close)
  assert.deepEqual(personInserts(film("a little girl waving from the train window", "A little girl waves from the train window."), { figure: "the little girl", people: ["MEI", "OMAR"] }).changed, [5]);
  assert.deepEqual(personInserts(film("a little girl waving from the train window", "A little girl waves from the train window."), { people: ["MEI", "OMAR"] }).changed, [5]);
  assert.deepEqual(personInserts(film("the little girl's pale face at the window", "The little girl's pale face presses to the window."), { figure: "the little girl", people: ["MEI", "OMAR"] }).changed, [5]);
  assert.deepEqual(personInserts(HOUSE, { figure: "the thin figure", people: ["MEI", "OMAR"] }).changed, [5]);
  assert.deepEqual(personInserts(HOUSE, { people: ["MEI", "OMAR"] }).changed, [5], "read off its words alone too");
});

/* ═════════ 4 · DENIES ═════════ */

test("4 · DENIES never fires on a thing a person takes out of their own, nor on a bare 'There's nothing' — the live note still does", () => {
  assert.equal(deniesPicture("OMAR: There's nothing there, Mei. It's the house settling.", "Omar takes out his flashlight and sweeps the dark end of the hall."), "");
  assert.equal(deniesPicture("JAMAL: There's nothing. No signal at all up here.", "Jamal pulls out his phone, its screen lighting his face."), "");
  assert.equal(deniesPicture("MEI: There's nothing in here, Omar, just old coats.", "Mei takes out her flashlight and sweeps the closet."), "");
  assert.equal(deniesPicture("VALENTINA: There's nothing in her file about this.", "Valentina picks up the chart from the bed rail and flips through it."), "");
  assert.equal(deniesPicture("MEI: There's nothing in here, Omar, just old coats.", "Mei takes out a flashlight and sweeps the closet."), "", "nothing in the picture is IN anything");
  // the live case, and a thing found where the line says nothing is
  assert.equal(deniesPicture("VALENTINA: There's nothing under here, there shouldn't be anything under here at all.", "Valentina's hand slides under the pillow and pulls out a folded note, her fingers trembling as she opens it."), "a folded note");
  assert.equal(deniesPicture("VALENTINA: There's nothing in the drawer, I already looked.", "Valentina slides out a small photo from the back of the drawer."), "a small photo");
  assert.equal(deniesPicture("JAMAL: There's no note, she took it with her.", "Jamal pulls out a folded note from under the pillow."), "a folded note");
  const s = good(); s[6] = { ...s[6], caption: "OMAR: There's nothing there, Mei. It's the house settling.", visual: "Omar takes out his flashlight and sweeps the dark end of the hall." };
  assert.deepEqual(rules(held(s)), [], "the clean film: nothing asked");
});

/* ═════════ 5 · "THE GIRL CALLS" SHOWS HER ═════════ */

test("5 · 'the little girl calls Mei's name' shows the girl — and 'the patient call bell' is still no patient", () => {
  const v = "At the far end of the hall the little girl calls Mei's name, barefoot in the dark.";
  assert.equal(figureSeenIn(v, "the little girl"), true);
  const s = good(); s[7] = { ...s[7], visual: v };
  assert.deepEqual(rules(held(s)), []);
  assert.equal(figureSeenIn("Jamal presses the patient call bell twice, its light blinking.", "THE PATIENT"), false);
  assert.equal(figureSeenIn("Jamal drags the heavy guest ledger across the counter.", "THE GUEST"), false);
});

/* ═════════ 6 · "TO WATCH" IS NO WATCH ═════════ */

test("6 · an idea where something turns to WATCH them has no watch to find — one with a watch still does", () => {
  for (const idea of [
    "Two sisters in their grandmother's old house: every night the porcelain doll on the shelf turns to watch them sleep",
    "Two night guards at a closed mall: every night the mannequins turn to watch the two of them on the cameras",
    "Two nurses on a night ward: the eyes of the old portrait in the hall seem to watch them",
  ]) assert.equal(ideaObject(idea), "", idea);
  assert.equal(ideaObject("Two brothers clearing their late father's house: his old watch starts ticking again in the locked study"), "watch");
  assert.equal(ideaObject(NURSE), "note");
  const idea = "Two sisters in their grandmother's old house: every night the porcelain doll on the shelf turns to watch them sleep";
  const s = good().map((x) => ({ ...x, where: "a child's bedroom in an old house at night" }));
  s[1] = { ...s[1], caption: "MEI: Grandma kept every one of these dolls. Every single one.", visual: "The two sisters watch the shelf of dolls from their beds, blankets pulled up." };
  s[7] = { ...s[7], visual: "On the shelf the porcelain doll has turned its head, facing the two beds, still in the dark, as Mei and Valentina freeze." };
  assert.ok(!rules(held(s, idea, "the porcelain doll")).includes("FOUND"));
});

/* ═════════ 7 · A DOLL IS NO CLOCK ═════════ */

test("7 · a clock insert is one whose own key word is a clock or a watch — never a doll 'seeming to watch the bed'", () => {
  const idea = "Two night-shift nurses on a quiet hospital ward: the old patient in bed nine never speaks. At 2:30 one nurse finds her bed empty";
  const s: Sc[] = [
    { caption: "", visual: "a", beat: "hold" },
    { caption: "JAMAL: Quiet night.", visual: "b" },
    { caption: "", beat: "insert", thing: "the porcelain doll on the sill, its glass eyes seeming to watch the bed", visual: "The porcelain doll on the sill seems to watch the bed." },
    { caption: "VALENTINA: Two-thirty check, then.", visual: "Valentina walks into room nine." },
  ];
  assert.deepEqual(clockAtTurn(s, { idea, turn: 3 }).changed, []);
  for (const thing of ["a round wall clock above the nurses station", "the red-digit clock on the station wall", "Valentina's wristwatch", "the old clock's face"]) {
    const c = clockAtTurn([{ caption: "", visual: "a", beat: "hold" }, { caption: "", beat: "insert", thing, visual: "x" }, { caption: "B: y", visual: "z" }], { idea, turn: 2 });
    assert.equal(c.scenes[1].reads, "2:30", thing);
  }
});

/* ═════════ 8 · THE OPENING HOLD, IN CODE ═════════ */

test("8 · a wordless shot 1 not marked 'hold' is made the opening hold in code — R8 is asked only of a spoken one", () => {
  for (const beat of ["two", ""]) {
    const s = good(); s[0] = { ...s[0], beat, secs: undefined };
    assert.deepEqual(rules(held(s)), [], "no paid ask: a viewer sees the same wordless opening");
    const o = openingHold(s);
    assert.equal(o.changed, true);
    assert.equal(o.scenes[0].beat, "hold");
    assert.equal(o.scenes[0].secs, 7);
    assert.equal(o.scenes[0].visual, s[0].visual);
    assert.deepEqual(rules(held(o.scenes)), [], "nothing asked");
  }
  // a spoken opener, a hold already, an insert, or a film too short: as it came
  const spoken = good(); spoken[0] = { ...spoken[0], beat: "two", caption: "OMAR: Big place." };
  assert.equal(openingHold(spoken).changed, false);
  assert.ok(rules(held(spoken)).includes("R8"), "a spoken shot 1 is still asked");
  assert.equal(openingHold(good()).changed, false);
  const ins = good(); ins[0] = { ...ins[0], beat: "insert", thing: "the old brass key" };
  assert.equal(openingHold(ins).changed, false);
  assert.ok(rules(held(ins)).includes("R8"), "…and an insert of a thing");
  assert.equal(openingHold(good().slice(3)).changed, false, "five shots: no opening hold is owed");
  assert.ok(engine.includes("const h = openingHold(l);"));
});

/* ═════════ 9 · A CLAUSE, THEN A STATEMENT, IS NO QUESTION ═════════ */

test("9 · 'Who she was before all this, nobody here remembers.' stays a statement — the round's questions are still asked", () => {
  for (const same of ["VALENTINA: Who she was before all this, nobody here remembers.", "JAMAL: Why she stares at that corner, nobody knows.", "JAMAL: Should anything happen, buzz me at the desk.", "OMAR: What happened here, I honestly can't tell you.", "OMAR: Would you look at that.", "MEI: What a night.", "MEI: When I got there, she was gone."])
    assert.equal(questionsAsked(same), same, same);
  for (const [was, now] of [
    ["MEI: It's still locked, Omar. So why is it just standing open like that.", "MEI: It's still locked, Omar. So why is it just standing open like that?"],
    ["OMAR: Who was it, Omar.", "OMAR: Who was it, Omar?"], ["MEI: Why is it open, you think.", "MEI: Why is it open, you think?"],
    ["OMAR: Where did she go.", "OMAR: Where did she go?"], ["MEI: She's gone, right.", "MEI: She's gone, right?"],
  ]) assert.equal(questionsAsked(was), now, was);
});

/* ═════════ 10 · THE BABY MONITOR ═════════ */

test("10 · 'the baby monitor' is a thing: the idea's figure is the woman it picks up", () => {
  const idea = "Two sisters babysitting overnight: the baby monitor keeps picking up a woman humming in the empty nursery";
  assert.equal(ideaFigureWord(idea), "woman");
  const plan = { cast: ["MEI, a young woman", "VALENTINA, a young woman"], parts: [
    { where: "a dim nursery at night", what: "MEI and VALENTINA settle the baby and set up the monitor." },
    { where: "a dim nursery at night", what: "The monitor hums with a woman's voice. They creep into the nursery: the baby is asleep in the crib, and a woman in grey stands over it in the dark, humming." }] };
  assert.ok(planFigureCast(plan, { chosen: ["MEI", "VALENTINA"], idea }).added.startsWith("THE WOMAN"));
  assert.equal(ideaFigureWord("Two night clerks at an old hotel: a guest keeps calling the front desk from a suite that has been locked for years"), "guest");
  assert.equal(ideaFigureWord("Two friends: an old woman's house at the end of the lane has its lights on again"), "woman", "a role's own thing ('woman's house') still names her");
});

/* ═════════ 11 · ALONE IS ALONE ═════════ */

test("11 · an insert of the figure in a stretch where one of them is alone is a hold of that one only", () => {
  const ST = "the nurses' station at night", RM = "room nine, a single bed by a dark corner";
  const s: Sc[] = [
    { where: ST, beat: "hold", caption: "", visual: "Jamal and Valentina sit at the station." },
    { where: ST, beat: "two", caption: "JAMAL: Your round. I'll hold the fort.", visual: "Jamal waves her off." },
    { where: RM, beat: "single", caption: "VALENTINA: Time for your check, love.", visual: "Valentina, alone, pushes open the door of room nine." },
    { where: RM, beat: "insert", caption: "", thing: "the old patient standing in the dark corner", visual: "The old patient stands in the dark corner, facing the wall." },
    { where: RM, beat: "single", caption: "VALENTINA: Mrs Hale? You should be in bed.", visual: "Valentina takes one step toward the corner, alone." },
    { where: RM, caption: "", visual: "Valentina backs to the door." },
    { where: RM, caption: "", visual: "In the dark corner the old patient stands still." },
  ];
  const p = personInserts(s, { figure: "the old patient", people: ["JAMAL", "VALENTINA"] });
  assert.deepEqual(p.changed, [3]);
  assert.equal(p.scenes[3].visual, "Valentina stands still, looking toward the dark corner: the old patient stands in the dark corner, facing the wall, small and still.");
  assert.ok(!/Jamal/i.test(p.scenes[3].visual));
});

/* ═════════ 12 · THE RENDERER READS A ROLE'S THING AS A THING ═════════ */

test("12 · the renderer never draws THE GUEST into the lobby for 'the heavy guest ledger' — it still finds him where he stands", () => {
  const cast = ["OMAR, a warm Middle Eastern man", "JAMAL, a magnetic Black man", "THE GUEST, an elderly man in a buttoned nightshirt"];
  const o = { speakers: ["OMAR", "JAMAL"], cast };
  assert.equal(figureIn("Jamal drags the heavy guest ledger across the counter and flips it open, his grin fading as he scans the page.", o), null);
  assert.equal(figureIn("Omar slides the old guest ledger across the counter while Jamal leans on the desk, both bored.", o), null);
  assert.equal(figureIn("At the far end of the dark hallway THE GUEST stands perfectly still in his buttoned nightshirt.", o)?.who, "THE GUEST");
  assert.equal(figureIn("Far from them, the guest waits by the lift.", o)?.who, "THE GUEST");
  // the same words, read by both: one list (acted-staging.ts → ROLE_AS_THING), so the engine and the renderer cannot drift
  assert.ok(new RegExp(`guest${ROLE_AS_THING}`, "i").test("the guest waits") && !new RegExp(`guest${ROLE_AS_THING}`, "i").test("the guest ledger"));
  assert.ok(!new RegExp(`patient${ROLE_AS_THING}`, "i").test("the patient call bell") && new RegExp(`girl${ROLE_AS_THING}`, "i").test("the girl calls his name"));
  assert.ok(read("app", "lib", "acted-grammar.ts").includes("(?:${ROLE_AS_THING_WORDS})"));
  // switched off: as before
  assert.equal(withEnv("ACTED_SCRIPT_TRUTH", "off", () => figureIn("Jamal drags the heavy guest ledger across the counter.", o))?.who, "THE GUEST");
  assert.equal(withEnv("ACTED_GRAMMAR", "off", () => figureIn("Jamal drags the heavy guest ledger across the counter.", o))?.who, "THE GUEST");
});

/* ═════════ 13 · THE FIGURE'S INSERT KEEPS ITS OWN WORDS ═════════ */

test("13 · the house film's figure insert becomes a hold that keeps its words — the grey coat, the lit stairs; a react only for a figure with its own cast line", () => {
  const p = personInserts(HOUSE, { figure: "the thin figure", people: ["MEI", "OMAR"] });
  assert.equal(p.scenes[5].beat, "hold");
  assert.equal(p.scenes[5].visual, "Omar and Mei stand still where they are, looking toward the bottom of the stairs: far down at the bottom of the lit stairs the thin figure stands motionless in the grey coat, facing up toward them, small and still.");
  assert.equal(figureSeenIn(p.scenes[5].visual, "the thin figure"), true);
  assert.ok(!/in the dark there/.test(p.scenes[5].visual), "never 'in the dark' on the stairs shot 5 lit");
  // a close shot's words are no far look: the sentence the engine writes
  const close = HOUSE.map((s, i) => (i === 5 ? { ...s, visual: "Close on the thin figure's grey face at the bottom of the stairs." } : s));
  assert.equal(personInserts(close, { figure: "the thin figure", people: ["MEI", "OMAR"] }).scenes[5].visual, "Omar and Mei stand still where they are, looking toward the bottom of the stairs: far from them, in the dark there, the thin figure stands small and still.");
  // beside a hold: the figure with no cast line of its own keeps its one look (a hold); one with its own cast line, a react
  const besideHold = HOUSE.map((s, i) => (i === 4 ? { ...s, caption: "", beat: "hold" } : s));
  assert.equal(personInserts(besideHold, { figure: "the thin figure", people: ["MEI", "OMAR"] }).scenes[5].beat, "hold");
  const r = personInserts(besideHold, { figure: "the thin figure", people: ["MEI", "OMAR"], cast: ["MEI, a woman", "OMAR, a man", "THE THIN FIGURE, a gaunt man in a grey coat"] }).scenes[5];
  assert.equal(r.beat, "react");
  assert.deepEqual(r.who, ["Omar"]);
  assert.ok(engine.includes("cast: parsed && Array.isArray(parsed.cast) ? parsed.cast : []"));
});

/* ═════════ 14 · ONE TIME TOLD TO A CLOCK'S PICTURE ═════════ */

test("14 · a clock insert with no reading whose picture says 2:28 reads 2:30 in its words too", () => {
  const s: Sc[] = [
    { caption: "", visual: "a", beat: "hold" },
    { caption: "", beat: "insert", thing: "the red-digit clock above the nurses' station", visual: "The red-digit clock above the nurses' station reads 2:28, its numbers glowing in the dim corridor." },
    { caption: "B: y", visual: "z" },
  ];
  const c = clockAtTurn(s, { idea: NURSE, turn: 2 });
  assert.deepEqual(c.changed, [1]);
  assert.equal(c.scenes[1].reads, "2:30");
  assert.equal(c.scenes[1].visual, "The red-digit clock above the nurses' station reads 2:30, its numbers glowing in the dim corridor.");
  // …and one that reads 2:30 already while its picture says 2:28
  const r = clockAtTurn(s.map((x, i) => (i === 1 ? { ...x, reads: "2:30" } : x)), { idea: NURSE, turn: 2 });
  assert.equal(r.scenes[1].visual, "The red-digit clock above the nurses' station reads 2:30, its numbers glowing in the dim corridor.");
  // a picture that names no time is left as it is — and one that already says it, in its own words
  const plain = s.map((x, i) => (i === 1 ? { ...x, visual: "The wall clock above the station ticks forward." } : x));
  assert.equal(clockAtTurn(plain, { idea: NURSE, turn: 2 }).scenes[1].visual, "The wall clock above the station ticks forward.");
  const half = clockAtTurn(s.map((x, i) => (i === 1 ? { ...x, reads: "2:30", visual: "The wall clock above the nurses' station, its hands at half past two." } : x)), { idea: NURSE, turn: 2 });
  assert.deepEqual(half.changed, []);
  assert.equal(half.scenes[1].visual, "The wall clock above the nurses' station, its hands at half past two.");
});

/* ═════════ 15 · THE ARCHIVE'S MUSIC VIDEO ═════════ */

test("15 · the Archive counts a music video down from a music video's range — an acted film from the acted one", () => {
  // the Film page's own ranges (filmEta): six five-second scenes ~10–15 min (measured 11 min 46 s), the sung ones at once
  assert.deepEqual(sungFilmMinutes(6, { lipSync: true, sceneSec: 5 }), [10, 15]);
  assert.deepEqual(sungFilmMinutes(6, { lipSync: true, sceneSec: 10 }), [19, 28]);
  assert.deepEqual(sungFilmMinutes(8), [14, 23]);
  const page = read("app", "routes", "web.film.tsx");
  assert.ok(page.includes("[lo, hi] = sungFilmMinutes(n, { lipSync: true, sceneSec: opts.sceneSec });"), "the page and the Archive read one range");
  assert.ok(page.includes("[lo, hi] = sungFilmMinutes(n);"));
  const archive = read("app", "routes", "web.archive.tsx");
  assert.ok(archive.includes("if (t.dialogue && !t.sung && !t.lipSyncSinger) return actedTypicalSec(n);"), "the lane rule's own test (job-queue.server.ts)");
  assert.ok(archive.includes("? Math.max(600, filmTypicalSec(p as Record<string, unknown>))"));
  assert.ok(read("app", "lib", "job-queue.server.ts").includes("if (t.dialogue && !t.sung && !t.lipSyncSinger) hold(laneMinutes(\"acted\", p.filmScenes) * 60_000);"));
  // the page's comment says the acted minutes it now uses
  assert.ok(page.includes("as measured 2026-12-02 (film-length.ts → renderMinutes"));
  // (RAISED ON PURPOSE — the shot gate, 2026-12-05: a gated film reads every still and take, and retakes what fails —
  //  film-length.ts → renderMinutes. It was [49, 89].)
  assert.deepEqual(renderMinutes("acted", 13), [55, 121]);
});

/* ═════════ 16 · THE AGE CHECK HOLDS THE TWO ═════════ */

test("16 · with nobody picked, the cast age check runs on the two when the plan has added the figure as a third", () => {
  assert.ok(engine.includes("if (storyFormat && !castPicked.length && cast && (cast.length === 2 || (truthOn && cast.length > 2))) {"));
  assert.ok(engine.includes("const two = cast.slice(0, 2);"));
  assert.ok(engine.includes("for (let i = 0; i < two.length; i++) cast[i] = now[i];"));
});

/* ═════════ THE SWITCH ═════════ */

test("ACTED_SCRIPT_TRUTH=off: as before — 'calls' is read as round 5 found it, and no opening hold is made", () => {
  withEnv("ACTED_SCRIPT_TRUTH", "off", () => {
    assert.equal(figureSeenIn("At the far end of the hall the little girl calls Mei's name, barefoot in the dark.", "the little girl"), true);
    assert.equal(figureSeenIn("Jamal drags the heavy guest ledger across the counter.", "THE GUEST"), true);
  });
  // the engine: every pass here sits behind truthOn (the horror flag and the switch) — the age check too
  assert.ok(engine.includes("if (truthOn) list = truthFixed(list, heldAs);"));
  assert.ok(engine.includes("if (truthOn) list = truthFixed(list, heldFigure);"));
  assert.ok(turnOf([{ caption: "A: x" }], { idea: GIRL }) === -1);
});
