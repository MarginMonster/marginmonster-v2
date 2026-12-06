/* A FILM WRITTEN IN PARTS IS TOLD — AND HELD — AS ONE (2026-12-01, the thirteen-shot nurse film).
 * "Two night-shift nurses on a quiet hospital ward: the old patient in bed nine never speaks, she only stares at the dark
 * corner of her room. At 2:30 one nurse finds her bed empty, and a note under the pillow" — thirteen shots, VALENTINA and
 * JAMAL, written in three parts: the patient never shown, the last shot a SPOKEN line back at the nurses' station ("That's
 * her corner, the one she never stopped looking at"). Here: what each scene of a long film is told (the first: the figure
 * seen early; the last: the ending in plain words), the plan held to end where the threat lives, and R2–R5 held on the
 * whole script, whichever way it was written. Fixtures use the stock cast only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  ENDS_WHERE_IT_LIVES, FELT_BEFORE_SEEN, FELT_BEFORE_SEEN_OPENING, FELT_BEFORE_SEEN_PART, FIGURE_AT_LAST, FIGURE_FAR_AND_DARK, FIGURE_SEEN_EARLY, HORROR_RHYTHM, PLAN_FIGURE_SEEN,
  SOUND_OFF, SOUND_OFF_OPENING, SOUND_OFF_PART, endsMoved, endsScene, entryName, figureEarlyScene, figureEntryOf, figureSeenIn, grammarBrief, grammarFor,
  heldAsk, heldFaults, horrorRhythmScene, planEndsAsk, planEndsAway, planEndsHere, reviewBrief, setUpOf, shotAsSaid, takeHeld, threatPlaceFor,
  threatPlacesIn, threatWordsOf, type HeldScene,
} from "../app/lib/acted-grammar.ts";
import { CAMERA_IS_DEALT, LINE_IN_EVERY_SHOT, LINE_IN_EVERY_SHOT_BUT_THE_LAST, ONE_TAKE, TWO_ALWAYS } from "../app/lib/acted-staging.ts";
import { filmPlaces, partBrief, planBrief, scriptParts, type FilmPlan } from "../app/lib/film-length.ts";

const read = (p: string) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const writer = read("app/lib/film-engine.server.ts");

const NURSE = "Two night-shift nurses on a quiet hospital ward: the old patient in bed nine never speaks, she only stares at the dark corner of her room. At 2:30 one nurse finds her bed empty, and a note under the pillow";
const HOUSE = "Two friends house-sitting a big old house for the weekend: the basement door they locked an hour ago is standing open, and the dog will not go near it";
const STATION = "the nurses' station on a dim hospital ward at night";
const CORRIDOR = "the corridor outside room nine";
const NINE = "room nine, a dim single hospital room";
const FIGURE = "the old patient in bed nine";
const ENTRY = "the old patient in bed nine, a frail woman in her eighties with thin white hair, in a pale hospital gown";

/** The reported film, as it came back (the writer lab's fixture of it): never shows her; ends on a line at the station. */
const fault = (): Array<HeldScene & { thing?: string; reads?: string; feel?: string; who?: string[] }> => [
  { where: STATION, beat: "hold", caption: "", visual: "VALENTINA and JAMAL sit at the nurses' station under one desk lamp, JAMAL slowly turning a page of a chart." },
  { where: STATION, beat: "two", caption: "VALENTINA: Bed nine hasn't made a sound all night, she just keeps staring at that corner.", visual: "VALENTINA glances down the dark ward toward room nine while JAMAL listens." },
  { where: STATION, beat: "single", caption: "JAMAL: She has stared at the same spot since the day they admitted her, never blinking.", visual: "JAMAL sets down the chart and looks toward the corridor." },
  { where: STATION, beat: "insert", caption: "", thing: "a red-digit clock on the station wall", reads: "2:29", visual: "A red-digit clock on the station wall reads 2:29." },
  { where: STATION, beat: "react", caption: "", visual: "VALENTINA's face tightens as she listens to the silence of the ward." },
  { where: CORRIDOR, beat: "two", caption: "VALENTINA: I will check on her, the night round is mine anyway.", visual: "VALENTINA walks down the dim corridor toward the door of room nine while JAMAL watches." },
  { where: NINE, beat: "hold", caption: "", solo: "VALENTINA", visual: "VALENTINA stands beside bed nine, the sheets flat and empty." },
  { where: NINE, beat: "insert", caption: "", thing: "a folded note under the pillow", visual: "A folded note lies half under the pillow of the empty bed." },
  { where: NINE, beat: "single", caption: "VALENTINA: Her bed is empty, and somebody left a note under her pillow!", solo: "VALENTINA", visual: "VALENTINA holds up the folded note beside the empty bed." },
  { where: NINE, beat: "two", caption: "JAMAL: Nobody walked past the station, I would have seen her leave this room.", visual: "JAMAL stands in the doorway of room nine, looking at the empty bed." },
  { where: STATION, beat: "two", caption: "VALENTINA: The note just says she was never alone in that room, not once.", visual: "VALENTINA and JAMAL back at the nurses' station, the note on the desk between them." },
  { where: STATION, beat: "insert", caption: "", thing: "a red-digit clock on the station wall", reads: "2:31", visual: "A red-digit clock on the station wall reads 2:31." },
  { where: STATION, beat: "single", caption: "JAMAL: That's her corner, the one she never stopped looking at.", tone: "a whisper", visual: "JAMAL stares down the dark ward toward room nine." },
];
const held = (s: ReadonlyArray<HeldScene>, region = 5) => heldFaults({ scenes: s, figure: FIGURE, early: true, shows: true, threat: threatPlacesIn(s.map((x) => x.where), NURSE), region });

/* ───────── what each scene of a long film owns ───────── */

test("FIGURE_FAR_AND_DARK, halved: a film written in one answer is told it whole as before; a long film's last scene the last-shot half", () => {
  assert.equal(`${FIGURE_SEEN_EARLY} And ONE correction to THE LAST SHOT: ${FIGURE_AT_LAST.replace("THE FIGURE IN THE LAST SHOT — W", "w")}`, FIGURE_FAR_AND_DARK);
  assert.ok(FIGURE_SEEN_EARLY.includes("FIRST THIRD") && !FIGURE_SEEN_EARLY.includes("LAST SHOT"));
  assert.ok(FIGURE_AT_LAST.startsWith("THE FIGURE IN THE LAST SHOT — When the figure stands in the open at the end it is FAR from the two") && !FIGURE_AT_LAST.includes("FIRST THIRD"));
  // the one-answer brief: as before
  const whole = reviewBrief({ beats: true, horror: true, ownFigure: true, names: true });
  assert.ok(whole.includes(FIGURE_FAR_AND_DARK) && whole.includes(SOUND_OFF) && whole.includes(ENDS_WHERE_IT_LIVES));
  // the scene that ends a long film: the last-shot half and the ending, no early half it cannot act on
  const last = reviewBrief({ beats: true, horror: true, part: true, ends: true, names: true });
  assert.ok(last.includes(FIGURE_AT_LAST) && !last.includes(FIGURE_FAR_AND_DARK) && !last.includes("FIRST THIRD") && last.includes(ENDS_WHERE_IT_LIVES) && last.includes(SOUND_OFF_PART));
  // the scene that opens it: the facts the idea gives are seen in IT
  const first = reviewBrief({ beats: true, horror: true, part: true, opens: true, ends: false, names: true });
  assert.ok(first.includes(SOUND_OFF_OPENING) && !first.includes(SOUND_OFF_PART) && !first.includes(FIGURE_AT_LAST) && !first.includes(ENDS_WHERE_IT_LIVES));
  // (…what of it is HERE, or in plain view from here — the writer lab, round 3: the rest is seen where the plan takes the two)
  assert.ok(SOUND_OFF_OPENING.includes("EVERY FACT THE IDEA GIVES IS SEEN, in a shot of its own, AS SOON AS THE FILM IS WHERE IT IS — and this scene opens the film:") && !SOUND_OFF_OPENING.includes("FIRST THIRD"));
  // a scene in the middle: as before
  assert.equal(reviewBrief({ beats: true, horror: true, part: true, ends: false, names: true }), reviewBrief({ beats: true, horror: true, part: true, opens: false, ends: false, names: true }));
});

test("the FIRST scene owns the early look: one of its shots 2 to the end of the film's first third, never its first, by the cast name", () => {
  const s = figureEarlyScene({ name: FIGURE, upTo: 5 });
  for (const must of ["THIS SCENE OPENS THE FILM", "ONE of this scene's shots 2 to 5", "never its first shot", "SEEING the old patient in bed nine from where they stand", "far from them", "never an \"insert\"", "never \"solo\"", "ONE early look"]) assert.ok(s.includes(must), must);
  assert.ok(figureEarlyScene({ name: FIGURE, upTo: 2 }).includes("Write shot 2 of this scene"));
  assert.ok(!/["“”]/.test(figureEarlyScene({ name: "the \"woman\" in the lake", upTo: 3 }).split("by the \"cast\" name")[0].replace(/"insert"|"solo"|"cast"/g, "")), "the name carries no quotation mark");
});

test("a scene of a long film is told a SCENE's rhythm, and a scene that does not end the film is not pointed at a LAST SHOT", () => {
  const brief = (line: string) => `Write it.\n• CAPTION — a line. ${line}\n${CAMERA_IS_DEALT}\n${ONE_TAKE}\n${TWO_ALWAYS}\n`;
  const o = { horror: true, beats: true, restraint: true, button: true, shots: 13 };
  // a whole film: exactly as before
  const whole = grammarBrief(brief(LINE_IN_EVERY_SHOT_BUT_THE_LAST), { ...o, ends: true });
  assert.ok(whole.includes(HORROR_RHYTHM) && whole.includes(FELT_BEFORE_SEEN));
  assert.equal(grammarBrief(brief(LINE_IN_EVERY_SHOT_BUT_THE_LAST), { ...o, ends: true, part: null }), whole);
  // the first scene of three: its own rhythm (it opens on a hold), the threat felt — its look is the LAST scene's
  const first = grammarBrief(brief(LINE_IN_EVERY_SHOT), { ...o, ends: false, part: { opens: true, ends: false, shots: 5 } });
  assert.ok(first.includes(horrorRhythmScene({ opens: true, ends: false, shots: 5 })) && !first.includes(HORROR_RHYTHM));
  // (…and, the writer lab, round 2: the scene that OPENS it may give the early look, so it is not told "never in this one" —
  //  FELT_BEFORE_SEEN_OPENING; a scene in the middle still is)
  assert.ok(first.includes(FELT_BEFORE_SEEN_OPENING) && !first.includes(FELT_BEFORE_SEEN_PART) && !first.includes(FELT_BEFORE_SEEN) && !first.includes("(THE LAST SHOT)"));
  assert.ok(FELT_BEFORE_SEEN_PART.includes("comes LATE: the film's last shot, in its LAST scene — never in this one"));
  const middle = grammarBrief(brief(LINE_IN_EVERY_SHOT), { ...o, ends: false, part: { opens: false, ends: false, shots: 4 } });
  assert.ok(middle.includes(FELT_BEFORE_SEEN_PART) && !middle.includes(FELT_BEFORE_SEEN_OPENING));
  // the last scene: it does not open on a hold, and keeps THE LAST SHOT
  const last = grammarBrief(brief(LINE_IN_EVERY_SHOT_BUT_THE_LAST), { ...o, ends: true, part: { opens: false, ends: true, shots: 4 } });
  assert.ok(last.includes(horrorRhythmScene({ opens: false, ends: true, shots: 4 })) && last.includes(FELT_BEFORE_SEEN));
  const r = horrorRhythmScene({ opens: false, ends: true, shots: 3 });
  assert.ok(r.includes("It does NOT open on a hold") && !r.includes("ONE \"insert\" at least") && r.includes("THE MOTIF") && r.includes("Its LAST shot is the film's"));
  assert.ok(!r.includes("at least TWO inserts") && !r.includes("THREE spoken shots"), "no whole film's counts");
});

test("the scenes after the first are handed EVERY shot before them — what a shot with no line SHOWS, and where the figure was seen", () => {
  const s = fault();
  assert.equal(shotAsSaid(s[1]), s[1].caption);
  assert.equal(shotAsSaid(s[3]), "(no line — insert: a red-digit clock on the station wall, reading 2:29)");
  assert.equal(shotAsSaid(s[0]), "(no line — hold: VALENTINA and JAMAL sit at the nurses station under one desk lamp, JAMAL slowly turning a page of a chart)");
  const seen = { caption: "JAMAL: She has not moved once since the night shift started.", visual: "VALENTINA and JAMAL look across the ward: far off, the old patient in bed nine sits upright, staring at the dark corner." };
  assert.ok(shotAsSaid(seen, FIGURE).startsWith(`${seen.caption} [SEEN: `));
  assert.equal(shotAsSaid(s[1], FIGURE), s[1].caption, "talked about is not seen");
  // partBrief says so — and, without it, says what it always said
  const plan: FilmPlan = { title: "t", musicMood: "m", cast: ["VALENTINA, a nurse", "JAMAL, a nurse", ENTRY], places: [STATION, NINE], parts: [{ where: STATION, what: "a" }, { where: NINE, what: "b" }, { where: NINE, what: "c" }] };
  const said = [s.slice(0, 5).map((x) => shotAsSaid(x))];
  const shown = partBrief("acted", { plan, index: 1, shots: 4, said, shown: true });
  assert.ok(shown.includes("WHAT HAS BEEN SAID AND SHOWN — every shot of the scenes before this one") && shown.includes("(no line — insert: a red-digit clock on the station wall, reading 2:29)"));
  assert.ok(partBrief("acted", { plan, index: 1, shots: 4, said }).includes("WHAT HAS BEEN SAID — every line of the scenes before this one"));
  assert.equal(partBrief("narrated", { plan: { ...plan, places: [] }, index: 1, shots: 4, said: [["Told."]], shown: true }).includes("SAID AND SHOWN"), false, "a told story: as it was");
});

test("the LAST scene is told its ending in plain words: where the threat lives, the wordless last shot showing the figure, what was set up", () => {
  const setUp = setUpOf([{ beat: "two", visual: "VALENTINA and JAMAL look down the ward: far off the old patient in bed nine sits upright in her bed." }, ...fault().slice(1)], FIGURE);
  assert.ok(setUp[0].startsWith("the old patient in bed nine was SEEN in shot 1:"));
  assert.ok(setUp.some((x) => x === "the insert of a red-digit clock on the station wall (shot 12, reading 2:31)"), "a motif once, with what it read last");
  assert.ok(setUp.some((x) => x.startsWith("the insert of a folded note under the pillow (shot 8")) && setUp.length <= 4);
  const e = endsScene({ threat: NINE, here: NINE, figure: FIGURE, setUp });
  // (round 6c's repair, W3 — ACTED_PLACE_SHORT: a line points at something IN the place by its NAME, "room nine" — its whole line
  //  came back pasted into the ending's VISUALs; where the threat lives keeps its WHERE whole)
  for (const must of [`THE THREAT LIVES HERE, in "${NINE}"`, "Its LAST TWO shots are here, with BOTH of the two", `points at something IN "room nine"`, "THE LAST SHOT has NO line: its VISUAL SHOWS the old patient in bed nine", "The old patient in bed nine keeps the \"cast\" entry", "WHAT THE FILM SET UP — this scene pays it off:"]) assert.ok(e.includes(must), must);
  // a plan that cast nobody to fear: OWN_FIGURE's "none" ending, never "the thing this story has been circling"
  const none = endsScene({ threat: NINE, here: NINE, none: true });
  assert.ok(none.includes("THIS FILM HAS NO FIGURE") && none.includes("that very thing IN the picture with them") && !none.includes("VISUAL SHOWS"));
  // (its ending said ONE way — the last line in the shot before the last, as THE LAST SHOT says — never "the shot before it is
  //  an insert" beside it: the writer lab, round 1)
  assert.ok(none.includes("The shot before it has the film's last line") && !none.includes("the shot before it is an \"insert\""));
  // nothing says where the threat lives: no claim made about it
  assert.ok(!endsScene({ here: STATION, figure: FIGURE }).includes("THE THREAT LIVES HERE"));
});

test("the figure is said APART from the two — by the rule the treatment's figure is read by, never an animal", () => {
  const cast = ["VALENTINA, a nurse in her late twenties", "JAMAL, a nurse in his early thirties", ENTRY];
  assert.equal(figureEntryOf(cast, ["VALENTINA", "JAMAL"]), ENTRY);
  assert.equal(figureEntryOf(cast, []), ENTRY, "a cast the writer invented: the entry after the two");
  assert.equal(figureEntryOf(cast.slice(0, 2), ["VALENTINA", "JAMAL"]), "");
  assert.equal(figureEntryOf(["MEI, x", "OMAR, y", "Biscuit, a nervous golden retriever"], ["MEI", "OMAR"]), "", "the dog is a witness");
  assert.equal(figureEntryOf(["MEI, x", "OMAR, y", "the dog, a golden retriever", "the woman in the cellar, a pale woman in a nightgown"], ["MEI", "OMAR"]), "the woman in the cellar, a pale woman in a nightgown");
  assert.equal(figureEntryOf(["RAJ, a doctor", "MEI, x", "OMAR, y", ENTRY], ["RAJ", "MEI", "OMAR"]), ENTRY, "three chosen: the first entry none of them");
  assert.equal(entryName(ENTRY), FIGURE);
  // (storyThreat, which handed out the scene's cast before, knows a threat only by a figure word — "patient" is none)
  assert.ok(writer.includes("const ownThing = !narrated && tmpl.key === \"horror\" && grammar.restraint && !actedThreat && one!.plan.cast.length > 2 ? planFigureEntry(one!.plan) : \"\";"));
  assert.ok(writer.includes("const planFigureEntry = (plan: FilmPlan): string => figureEntryOf(plan.cast, castChosen.map((c) => c.name), { ending: plan.parts[plan.parts.length - 1]?.what, idea: topic });"));
});

/* ───────── where the threat lives ───────── */

test("where the threat lives is read off the idea's TROUBLE (not its setup) and each place's head", () => {
  const n = threatWordsOf(NURSE);
  assert.deepEqual(n.ids, ["nine", "9"]);
  assert.ok(n.spots.includes("corner") && n.spots.includes("room") && !n.spots.includes("ward"), "the ward is the setup's — where the two are");
  assert.deepEqual(threatWordsOf(HOUSE).rooms, ["basement"]);
  assert.deepEqual(threatPlacesIn([STATION, NINE], NURSE), [NINE]);
  // (the corridor OUTSIDE room nine is not her room — a label's own place, not what it is near: the repair pass, 2026-12-01)
  assert.deepEqual(threatPlacesIn([STATION, CORRIDOR, NINE], NURSE), [NINE]);
  assert.deepEqual(threatPlacesIn(["the nurses' station, the corridor to room nine beyond", "the break room"], NURSE), ["the break room"], "a label's head, not its tail (and the loose tier only when nothing names it)");
  assert.deepEqual(threatPlacesIn(["the kitchen of a big old house at night", "the upstairs hallway by the basement door", "the bottom of the basement stairs, among the boxes"], HOUSE), ["the upstairs hallway by the basement door", "the bottom of the basement stairs, among the boxes"]);
  assert.deepEqual(threatPlacesIn(["the kitchen", "the cellar, among the boxes"], HOUSE), ["the cellar, among the boxes"], "a cellar is the basement");
  assert.deepEqual(threatPlacesIn([STATION, "the patient's room, dark"], "Two nurses on a ward: the old patient only stares at the corner of her room."), ["the patient's room, dark"]);
  assert.deepEqual(threatPlacesIn(["a kitchen", "a porch"], "Two sisters argue about money."), []);
});

test("THE PLAN ENDS WHERE THE THREAT LIVES: told so in its own rules (no more A, B, A back to the start), held, and moved", () => {
  const sizes = scriptParts("acted", 13);
  assert.deepEqual(sizes, [5, 4, 4]);
  const brief = planBrief("acted", { sizes, ending: "on what the two SEE" });
  const told = planEndsHere(brief, { scenes: 3, places: filmPlaces(3) });
  assert.ok(brief.includes("The film comes BACK to a place it has been at least once (people go home; they return to where it happened) — and two scenes in a row are never in the same place."), "the words this is laid over");
  assert.ok(told.includes("the place it comes back to at the END is WHERE THE IDEA'S THREAT LIVES") && !told.includes("people go home"));
  // (three scenes in two places: the threat's place holds scenes 1 and 3 — OR 2 and 3, when the two only come to it; "scenes
  //  1 and 3" alone made a house idea open in its basement before its own event: the writer lab, round 1)
  assert.ok(told.includes("scenes 1 and 3 when the idea has the two there from the start") && told.includes("scenes 2 and 3 when the idea has them COME to it") && told.includes("Otherwise two scenes in a row are never in the same place."));
  assert.ok(told.includes("5 or 4 shots long — most of them a spoken line, some silent.") || told.includes("4 or 5 shots long — most of them a spoken line, some silent."));
  assert.equal(planEndsHere(brief, null), brief, "any other plan, word for word");
  // another acted genre with the beats: its scenes are SHOTS, and where it ends is its own
  const comedy = planEndsHere(brief, { scenes: 3, places: 2, threat: false });
  assert.ok(comedy.includes("shots long — most of them a spoken line, some silent.") && !comedy.includes("THREAT") && comedy.includes("people go home"));
  const two = planEndsHere(planBrief("acted", { sizes: scriptParts("acted", 8) }), { scenes: 2, places: filmPlaces(2) });
  assert.ok(two.includes("Each scene is in a place of its own — and the LAST scene's place is WHERE THE IDEA'S THREAT LIVES"));
  const four = planEndsHere(planBrief("acted", { sizes: scriptParts("acted", 24) }), { scenes: 4, places: filmPlaces(4) });
  assert.ok(four.includes("WHERE THE IDEA'S THREAT LIVES") && !four.includes("scenes 1 and 3"));
  assert.ok(PLAN_FIGURE_SEEN.includes("scene 1's \"what\" says the two SEE it there"));
  // the plan of the reported film: A, B, A — back to the station
  const plan: FilmPlan = { title: "t", musicMood: "m", cast: ["VALENTINA, a nurse", "JAMAL, a nurse", ENTRY], places: [STATION, NINE], parts: [{ where: STATION, what: "a" }, { where: NINE, what: "b" }, { where: STATION, what: "c" }] };
  const away = planEndsAway(plan, NURSE);
  assert.deepEqual(away, { last: STATION, threat: NINE, words: [] });
  const ask = planEndsAsk(away!, { scenes: 3, places: 2 });
  assert.ok(ask.includes(`your last plan ended in "${STATION}"`) && ask.includes(`the LAST scene's "where" is "${NINE}", copied letter for letter — and so is scene 1's`));
  const moved = endsMoved(plan, NINE);
  assert.deepEqual(moved.parts.map((p) => p.where), [STATION, NINE, NINE]);
  assert.equal(planEndsAway(moved, NURSE), null);
  assert.equal(planEndsAway({ parts: [{ where: NINE }, { where: STATION }, { where: NINE }] }, NURSE), null, "A, B, A with A where the threat lives");
  // a plan that never goes where the idea's threat lives: asked again in the idea's own words; no place to move to
  const never = planEndsAway({ parts: [{ where: "the kitchen" }, { where: "the upstairs hallway" }] }, HOUSE);
  assert.ok(never && never.threat === "" && never.words.includes("the basement"));
  assert.ok(planEndsAsk(never!, { scenes: 2, places: 2 }).includes("no scene of your last plan is set where the idea's threat lives (the basement)"));
  assert.equal(planEndsAway({ parts: [{ where: "a kitchen" }, { where: "a porch" }] }, "Two sisters argue about money."), null, "nothing says where: nothing held");
});

/* ───────── the whole script, held: R2–R5 ───────── */

test("the reported film fails R2, R3, R4 and R5 — and a film built to the rules fails none", () => {
  const f = held(fault());
  assert.deepEqual(f.map((x) => x.rule), ["R2", "R3", "R4", "R5"]);
  assert.deepEqual(f[0].shots, [0, 1, 2, 3, 4], "the first scene (the first third)");
  assert.deepEqual(f[1].shots, [11, 12]);
  assert.ok(f[1].why.includes("spoken line") && f[1].why.includes("does not show the old patient in bed nine"));
  assert.ok(f[2].why.includes("back where the film began"));
  assert.deepEqual(f[3].shots, [1], "shot 2's \"that corner\" at the station — shot 13's is R4's: those shots move");
  const good = fault().map((s) => ({ ...s }));
  good[1] = { ...good[1], caption: "VALENTINA: Bed nine hasn't made a sound all night, she only sits there staring.", visual: "VALENTINA and JAMAL look down the ward: far off, through room nine's open door, the old patient in bed nine sits upright, staring at the dark corner." };
  good[10] = { ...good[10], where: NINE };
  good[11] = { ...good[11], where: NINE, caption: "VALENTINA: Turn off the light, I want to see what she was looking at.", beat: "single", thing: undefined };
  good[12] = { where: NINE, beat: "", caption: "", visual: "In the unlit corner of room nine, far from VALENTINA and JAMAL, the old patient in bed nine stands still, facing them." };
  assert.deepEqual(held(good), []);
  // not seen in shot 1 — the place's picture is drawn from it
  const first = good.map((s, i) => (i === 0 ? { ...s, visual: "VALENTINA and JAMAL at the station; far off the old patient in bed nine sits up in her bed." } : s));
  assert.ok(held(first)[0]?.why.includes("is in shot 1"));
  // not in the first shot of ANOTHER place, nor in a shot one of the two is alone in, nor an insert
  const firstOfPlace = good.map((s, i) => (i === 1 ? fault()[1] : i === 4 ? { ...s, where: CORRIDOR, visual: "VALENTINA and JAMAL stop; far off the old patient in bed nine sits upright." } : s));
  assert.equal(held(firstOfPlace)[0]?.rule, "R2", "the first shot of the corridor");
  const alone = good.map((s, i) => (i === 1 ? { ...s, solo: "VALENTINA" } : s));
  assert.equal(held(alone)[0]?.rule, "R2", "a shot one of the two is alone in");
  const insert = good.map((s, i) => (i === 1 ? { ...s, beat: "insert", caption: "" } : s));
  assert.equal(held(insert)[0]?.rule, "R2", "nobody is in an insert");
});

test("what is held, and when: R2 only the story's own figure in a film of six shots or more; R3 every horror film; R4 and R5 only where the threat's place is known", () => {
  const short = fault().slice(8);
  assert.ok(!held(short).some((f) => f.rule === "R2"), "five shots: no early look is asked");
  assert.ok(!heldFaults({ scenes: fault(), figure: FIGURE, early: false, threat: [] }).some((f) => f.rule === "R2"), "a figure the script did not name as the story's own");
  // a creature the maker picked: the engine puts it in the last shot's words itself — only the line is held
  const picked = heldFaults({ scenes: fault(), figure: "", shows: false, threat: [] });
  assert.deepEqual(picked.map((f) => f.rule), ["R3"]);
  assert.ok(picked[0].why.includes("spoken line") && !picked[0].why.includes("show"));
  // nothing says where the threat lives, or a film in one place: R4 and R5 are not held
  assert.ok(!heldFaults({ scenes: fault(), figure: FIGURE, threat: [] }).some((f) => f.rule === "R4" || f.rule === "R5"));
  const onePlace = fault().map((s) => ({ ...s, where: STATION }));
  assert.ok(!heldFaults({ scenes: onePlace, figure: FIGURE, threat: [STATION] }).some((f) => f.rule === "R4" || f.rule === "R5"));
  // a WHERE left blank is the place before it
  const blank = fault().map((s, i) => (i >= 11 ? { ...s, where: "" } : s));
  assert.ok(held(blank).some((f) => f.rule === "R4"));
  // the figure in view — clauses, not sentences; gone, empty, a thing of hers or a photo of her is not her
  assert.equal(figureSeenIn("In the dark corner of room nine, beyond the empty bed, the old patient in bed nine stands.", FIGURE), true);
  assert.equal(figureSeenIn("VALENTINA looks at the old patient's bed, the sheets flat and empty.", FIGURE), false);
  assert.equal(figureSeenIn("JAMAL holds a photo of the old patient.", FIGURE), false);
  assert.equal(figureSeenIn("Where the old patient lay, the sheets are cold.", FIGURE), false);
});

test("the ONE ask: the whole script shown, what is wrong said plainly, only the shots that must change — the ending moved letter for letter", () => {
  const s = fault();
  const faults = held(s);
  const place = threatPlaceFor(s, threatPlacesIn(s.map((x) => x.where), NURSE));
  assert.equal(place, NINE, "the threat's place the film was in last before its ending");
  const { ask, shots } = heldAsk({ idea: NURSE, figure: FIGURE, entry: ENTRY, two: ["VALENTINA", "JAMAL"], scenes: s, faults, place });
  assert.deepEqual(shots, [0, 1, 2, 3, 4, 11, 12]);
  for (const must of [
    "13. WHERE: the nurses' station on a dim hospital ward at night", "THING: a red-digit clock on the station wall (reads 2:29)",
    "THE FIGURE IS NEVER SEEN EARLY", "never shot 1, never the first shot in its WHERE", "names VALENTINA and JAMAL AND the old patient in bed nine",
    // (round 6c's repair, W3: R3 says the ending's place by its NAME; R4's "WHERE becomes exactly" keeps the full label, below)
    "THE ENDING IS NOT SEEN", "Shot 13 has NO line (CAPTION \"\", no \"tone\")", `in the DARK part of "room nine"`, "Shot 12 has the film's LAST line",
    // (the overfit audit §4.1 and its review, the owner, 2026-12-06: 'There can be grins in horror movies homie' — the figure does
    //  the ONE thing its idea has it do, and the two are still afraid of it; the figure itself may smile)
    "doing the ONE thing the idea has it do; VALENTINA and JAMAL are there, afraid of it — neither of the two smiles (the figure itself may).",
    "THE ENDING IS IN THE WRONG PLACE", `their WHERE becomes exactly "${NINE}"`, "A LINE POINTS AT WHAT IS NOT THERE",
    "REWRITE ONLY shots 1, 2, 3, 4, 5, 12, 13.", "every line keeps its speaker (VALENTINA or JAMAL)", "Return \"scenes\": exactly 7 objects",
  ]) assert.ok(ask.includes(must), must);
  // a film that cast nobody to fear: its ending is the two stopped dead — no figure asked for
  const none = heldAsk({ idea: HOUSE, two: ["MEI", "OMAR"], scenes: s, faults: [{ rule: "R3", shots: [11, 12], why: "the last shot has a spoken line" }], none: true });
  assert.ok(none.ask.includes("MEI and OMAR, where they are, stopped dead by what they have FOUND or SEEN") && !none.ask.includes("THE FIGURE"));
});

test("what comes back is HELD: taken whole when it all holds; region by region when it does not; never a stranger's line or a short answer", () => {
  const s = fault();
  const faults = held(s);
  const place = NINE;
  const check = (x: typeof s) => held(x);
  const answer = (over: Record<number, Record<string, unknown>> = {}) => [1, 2, 3, 4, 5, 12, 13].map((n) => ({ shot: n, visual: s[n - 1].visual, caption: s[n - 1].caption, beat: s[n - 1].beat, ...(s[n - 1].thing ? { thing: s[n - 1].thing, reads: s[n - 1].reads } : {}), ...(over[n] || {}) }));
  const seen = { visual: "VALENTINA and JAMAL look down the ward: far off, through room nine's open door, the old patient in bed nine sits upright in her bed, staring at the dark corner.", caption: "VALENTINA: Bed nine hasn't made a sound all night, she only sits there staring into the dark." };
  const end = { visual: "In the unlit corner of room nine, far from VALENTINA and JAMAL, the old patient in bed nine stands still facing them; slowly her head tilts.", caption: "", beat: "" };
  const twelve = { caption: "VALENTINA: Turn off the light, I want to see what she was looking at all along.", beat: "single", visual: "VALENTINA reaches for the light switch by the door of room nine while JAMAL stares at the corner.", thing: undefined };
  // all of it
  const all = takeHeld(s, answer({ 2: seen, 12: twelve, 13: end }), { faults, speakers: ["VALENTINA", "JAMAL"], place, check });
  assert.deepEqual(all.fixed, ["R2", "R3", "R4", "R5"]);
  assert.deepEqual(all.still, []);
  assert.equal(all.scenes.length, 13);
  assert.equal(all.scenes[11].where, NINE);
  assert.equal(all.scenes[12].where, NINE);
  assert.equal(all.scenes[12].caption, "");
  assert.ok(!("tone" in all.scenes[12]), "no tone on a shot with no line");
  assert.deepEqual(all.scenes.slice(5, 11), s.slice(5, 11), "nothing else is touched");
  assert.equal(all.scenes[1].where, STATION, "a rewritten early shot keeps its WHERE");
  assert.deepEqual(held(all.scenes), []);
  // the early look still not given — the ending still comes in; R2 is said to be still wrong
  const part = takeHeld(s, answer({ 2: { caption: seen.caption }, 12: twelve, 13: end }), { faults, speakers: ["VALENTINA", "JAMAL"], place, check });
  assert.deepEqual(part.fixed, ["R3", "R4", "R5"]);
  assert.deepEqual(part.still, ["R2"]);
  assert.equal(part.scenes[12].caption, "");
  assert.ok(part.why.includes("R2"));
  // a line by somebody who is not in the film; an answer with shots missing; nothing at all: the script as written
  for (const back of [answer({ 12: { ...twelve, caption: "RAJ: Turn off the light." }, 13: end }), answer().slice(0, 4), "nonsense", null]) {
    const k = takeHeld(s, back, { faults, speakers: ["VALENTINA", "JAMAL"], place, check });
    assert.deepEqual(k.scenes, s);
    assert.deepEqual(k.fixed, []);
    assert.deepEqual(k.still, ["R2", "R3", "R4", "R5"]);
  }
  // a last shot that still speaks: the ending does not come in
  const spoke = takeHeld(s, answer({ 2: seen, 12: twelve, 13: { ...end, caption: "JAMAL: She is right there." } }), { faults, speakers: ["VALENTINA", "JAMAL"], place, check });
  assert.ok(spoke.still.includes("R3") && spoke.scenes[12].caption === s[12].caption);
  // answers matched by their shot number, in any order
  const shuffled = answer({ 2: seen, 12: twelve, 13: end }).reverse();
  assert.deepEqual(takeHeld(s, shuffled, { faults, speakers: ["VALENTINA", "JAMAL"], place, check }).fixed, ["R2", "R3", "R4", "R5"]);
});

/* ───────── the writer, read off its source ───────── */

test("the writer: the whole script is held whichever way it was written, once, before the beats are tidied, and only with the grammar", () => {
  // (round 6c: every acted genre is held there, horror's own rules horror's alone — tests/acted-writer-round6c.test.ts)
  const at = writer.indexOf("if (acted && grammar.beats && list.length >= 2 && (horrorHeld || everyHeld)) {");
  assert.ok(at > 0 && at < writer.indexOf("const held = tidyBeats(list,"), "before the beats are tidied, so the answer is tidied with the rest");
  assert.ok(at < writer.indexOf("const checkPart = async"), "…and before the lines are fitted, so a rewritten line is fitted too");
  assert.ok(!writer.slice(at, at + 9000).includes("!inParts &&"), "a film written in parts is held too");
  assert.ok(writer.includes("const fig = actedThreat || !horrorHeld ? \"\" : saidFigure || entryName(planEntry);"), "a long film's figure: its plan's entry after the two");
  // (where the threat lives is what the script's WHEREs name as the idea does — never where the figure was first seen from far
  //  off, the TWO's place: the repair pass, 2026-12-01)
  assert.ok(writer.includes("const named = horrorHeld ? threatPlacesIn(wheres, topic) : [];\n    const threat = named;") && !writer.includes("figAt"));
  assert.ok(writer.includes("const early = !!fig && figureFromStart(topic, fig, ") && writer.includes("early, shows: !actedThreat, threat, region: inParts ? partSizes[0] : undefined"));
  assert.ok(writer.includes("jsonSchema: { name: \"held_rewrite\","));
  assert.ok(writer.includes("const took = takeHeld(list, answer.scenes, { faults, speakers: lineBy, place, check, ...(counted ? { added: answer.added } : {}) });"));
  // the plan, held: horror with the grammar's beats, asked again ONCE, else moved in code
  const p = writer.indexOf("const away = planEndsAway(plan, topic);");
  assert.ok(p > writer.indexOf("if (!plan) throw new Error(") && p < writer.indexOf("const planned: FilmPlan = plan;"));
  assert.ok(writer.slice(p - 400, p).includes("if (!narrated && tmpl.key === \"horror\" && grammar.beats) {"));
  assert.ok(writer.includes("plan = endsMoved(plan, still.threat);"));
  // (THE OVERFIT AUDIT, 2026-12-06 — §2.4, the owner: 'millions of films … all realms of generations and requests': the threat's
  //  room is guessed by a word-matcher grown on the nurse, hotel and radio stories — by default it is RECORD ONLY, the mismatch
  //  logged and the plan neither asked again nor moved; ACTED_PLAN_ENDS_HELD=on holds it as before)
  assert.ok(writer.slice(p, p + 200).includes("if (away && (process.env.ACTED_PLAN_ENDS_HELD || \"\").trim().toLowerCase() === \"on\") {"));
  assert.ok(writer.includes("} else if (away) console.log(`[film] record only — plan ends in \"${away.last.slice(0, 60)}\", threat read as \"${(away.threat || away.words.join(\"; \")).slice(0, 60)}\"`);"));
  // at most two asks beyond the script, each said in the log
  assert.ok(writer.includes("let heldAsks = 0;") && writer.split("heldAsks++;").length - 1 === 2 && writer.includes("else if (heldAsks >= 2)"));
  assert.ok(writer.split("[film] held — ").length - 1 >= 8);
  // what each scene is told: the plan's rules, the first scene's early look, the last scene's ending — only with the grammar
  // (…and, the writer lab, round 3: the plan told its alone scene may share the next scene's place — `solo`; every scene told its
  //  size and the idea's rule, a horror scene not ending the film where a line may point, the scene after the alone one that the
  //  other comes in)
  assert.ok(writer.includes("planEndsHere(planBrief(way, { sizes: partSizes, ending, placesAsk: narrated ? PLACES_ARE : undefined, ...(lookWords ? { placeExample: whereEx } : {}) }), !narrated && grammar.beats ? { scenes: partSizes.length, places: filmPlaces(partSizes.length), threat: tmpl.key === \"horror\", solo: grammarPeople.length <= 2 && !actedThreat && !picked.some((c) => c.kind === \"monster\" || c.kind === \"cartoon\") } : null)"));
  assert.ok(writer.includes("horrorFilm && grammar.beats && ownFigure ? PLAN_FIGURE_SEEN : \"\""));
  // (…the names said whole, THE CLOCK and UNSEEN_VOICE — the sixth review, tests/acted-writer-words.test.ts; and round 5's truthSaid)
  assert.ok(writer.includes("return reviewBrief({ size: sizeOfScene(part), beats: grammar.beats, part: true, opens: part.index === 0, horror: horrorFilm, ends: part.index === lastScene, names: true, nameForms, ...(none && part.index === lastScene ? { none: true } : {}), also: [ideaInThisScene(plainWords), alone ? soloScene(alone, two.find((n) => n !== alone)) : \"\", comesIn, early, points, ending, animalSaid, clock(part), unseenVoice, ...truthSaid(part)] });"));
  assert.ok(writer.includes("if (!acted || !grammarOn()) return \"\";"), "the review block rides ACTED_GRAMMAR");
  assert.ok(writer.includes("found in the place the idea's threat lives") && writer.includes("found where they already are"), "the plan's ending: the grammar's words, else as it was");
  // ACTED_GRAMMAR=off: no restraint, no beats — none of the above runs
  const off = grammarFor({ key: "horror", dialogue: true }, { ACTED_GRAMMAR: "off" });
  assert.equal(off.restraint || off.beats || off.on, false);
  const on = grammarFor({ key: "horror", dialogue: true }, {});
  assert.ok(on.restraint && on.beats);
});
