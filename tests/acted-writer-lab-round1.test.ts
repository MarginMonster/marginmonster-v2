/* THE WRITER LAB, ROUND 1 (2026-12-01) — what the acted Horror-room writer is told, made to agree with itself, for ideas that
 * are not the nurse film. The lab read every brief a real customer press sends (eight cases: the nurse idea at 4, 13 and 26
 * shots; a house-sit at 8 and 13; a radio host's caller at 8; two sisters and a papered-over door at 13; a mall guard at 4)
 * and found:
 *   · the EARLY LOOK given and held whatever the figure is — a caller who is only heard was to be SEEN in shots 2 to 3, and a
 *     late grandmother "doing what the idea says" (figureFromStart);
 *   · a film with NO figure told its ending three ways at once — "the shot before it is an insert", "the last words are the
 *     line of the shot BEFORE it", "a tall shape standing in the dark" (NONE_AT_THE_END, FELT_NONE, endsScene, OWN_FIGURE);
 *   · a plan's last scene moved to where the threat lives with its line still set elsewhere (endsMoved);
 *   · a four-shot film asked for every fact of the idea in its first two shots, an early look, and one beat or none beside
 *     "no other CAPTION is ever left empty" (SOUND_OFF_SHORT, reviewBrief's `shots`, GRAMMAR_BEATS_SHORT_HORROR, storySize);
 *   · the nurse film's own examples sent to every idea; and three scenes in two places forced to A, B, A.
 * Pure; fixtures use the stock cast only. Everything rides ACTED_GRAMMAR (the review block is said only with it). */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  ENDS_WHERE_IT_LIVES, FELT_BEFORE_SEEN, FELT_NONE, FIGURE_AT_LAST, FIGURE_FAR_AND_DARK, NONE_AT_THE_END, OWN_FIGURE, PLAN_FIGURE_SEEN, SEEN_AT_THE_END_FAR,
  SOUND_OFF, SOUND_OFF_SHORT, TRUE_TO_THE_IDEA, TRUE_TO_THE_IDEA_NONE, ENDS_PLAN,
  endsMoved, endsScene, figureEarlyScene, figureFromStart, grammarBrief, heldFaults, planEndsAsk, planEndsAway, planEndsHere, reviewBrief,
  threatPlacesIn, withReview,
} from "../app/lib/acted-grammar.ts";
import { CAMERA_IS_DEALT, LINE_IN_EVERY_SHOT, LINE_IN_EVERY_SHOT_BUT_THE_LAST, ONE_TAKE, SEEN_AT_THE_END, TWO_ALWAYS } from "../app/lib/acted-staging.ts";
import { planBrief, scriptParts, storySize, type FilmPlan } from "../app/lib/film-length.ts";

const read = (p: string) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const writer = read("app/lib/film-engine.server.ts");

const NURSE = "Two night-shift nurses on a quiet hospital ward: the old patient in bed nine never speaks, she only stares at the dark corner of her room. At 2:30 one nurse finds her bed empty, and a note under the pillow";
const HOUSE = "Two friends house-sitting a big old house for the weekend: the basement door they locked an hour ago is standing open, and the dog will not go near it";
const RADIO = "A late-night radio host keeps getting calls from a listener who describes, exactly, what the host is doing right now";
const SISTERS = "Two sisters clearing out their late grandmother's house find a door in the hallway wallpapered over";
const MALL = "A security guard on his last night shift at an empty shopping mall sees the mannequins have moved";

/* ───────── the early look: only a figure the idea SHOWS from the start ───────── */

test("figureFromStart: the idea names its figure doing something we can see — never one only heard, nor one dead, nor the writer's own", () => {
  assert.equal(figureFromStart(NURSE, "the old patient in bed nine"), true, "she stares at the corner: seen from the start");
  assert.equal(figureFromStart(NURSE, "THE OLD PATIENT"), true, "named a little shorter, in capitals");
  assert.equal(figureFromStart(RADIO, "THE LISTENER"), false, "a caller is heard, never seen until the end");
  assert.equal(figureFromStart(SISTERS, "the grandmother"), false, "a late grandmother is dead");
  assert.equal(figureFromStart(SISTERS, "GRANDMOTHER"), false);
  assert.equal(figureFromStart(HOUSE, "the thing in the basement"), false, "a figure the idea never names is the writer's own: one look, late");
  assert.equal(figureFromStart(MALL, "the mannequins"), true, "the mannequins are in the mall from the start");
  assert.equal(figureFromStart("Two campers by a lake: every night a woman stands in the lake, watching their tent", "the woman in the lake"), true);
  assert.equal(figureFromStart("Two nurses on a ward: the old patient stares at the corner. At 2:30 the patient is missing", "the old patient"), true, "the FIRST clause naming her is how the idea has her at the start");
  assert.equal(figureFromStart("Two friends in a flat: a voice on the baby monitor whispers the name of a woman who died here", "the woman"), false);
  assert.equal(figureFromStart(NURSE, "none"), false);
  assert.equal(figureFromStart(NURSE, ""), false);
  // a figure the writer named in its own words: its "cast" line carries the idea's word
  assert.equal(figureFromStart(NURSE, "MRS. HALE", "MRS. HALE, the old patient in bed nine, a frail woman in her eighties, in a pale hospital gown"), true);
  assert.equal(figureFromStart(RADIO, "MR. GREY", "MR. GREY, the listener, a thin man in a grey raincoat"), false);
  assert.equal(figureFromStart(HOUSE, "THE THING", "THE THING, a tall pale woman in a nightgown"), false, "nothing of it is the idea's");
  // (late-night is not late: the radio host is turned down by the CALL, and a late-night watchman who is seen is seen)
  assert.equal(figureFromStart("Two guards on a late-night shift: a watchman stands at the far gate every night", "the watchman"), true);
});

test("the writer gives and holds the early look only for such a figure — a parts film's first scene, and R2 on every script", () => {
  assert.ok(writer.includes("const early = figureEntry && part.index === 0 && filmShots >= FIGURE_EARLY_SHOTS && figureFromStart(topic, entryName(figureEntry), figureEntry) ? figureEarlyScene("));
  assert.ok(writer.includes("const early = !!fig && figureFromStart(topic, fig, planEntry || namedFigure({ figure: fig, cast: castSaid, speakers: chosenPeople })?.entry);"));
  // (…and the sixth review's unseen voices, with ACTED_UNSEEN_VOICE — tests/acted-writer-words.test.ts; and round 5's `truth`; and
  //  round 6's `once` — tests/acted-round6-writer.test.ts)
  // (round 6c: …beside `every` — only with ACTED_EVERY_GENRE on, its repair — and, for a film that is not horror, `plain`)
  assert.ok(writer.includes("heldFaults({ scenes: s, figure: heldAs, early, shows: !actedThreat, threat, region: inParts ? partSizes[0] : undefined, ...(voices ? { voices } : {}), ...(truthOn ? { truth: { idea: topic, turn: turnAt } } : {}), ...(once ? { once } : {}), ...(everyOn ? { every } : {}), ...(horrorHeld ? {} : { plain: true }) })"));
  // a caller's film: never asked for the early look, still held to its ending (R3: the last shot wordless and showing him)
  const radio = [
    { where: "a cramped radio studio at night", beat: "hold", caption: "", visual: "RAJ adjusts his headphones at the desk while MEI watches the call board through the glass." },
    { where: "a cramped radio studio at night", beat: "two", caption: "MEI: Line four again, the same caller, he asked for you by name and said hello.", visual: "MEI points at the blinking line on the call board while RAJ leans to the mic." },
    { where: "a cramped radio studio at night", beat: "single", caption: "RAJ: He says I just took my glasses off, and I did, right now.", visual: "RAJ slowly lowers his glasses from his face." },
    { where: "a cramped radio studio at night", beat: "", caption: "", visual: "Beyond the studio glass, far down the dark corridor, THE LISTENER stands still, a phone at his ear, watching RAJ and MEI." },
  ];
  const f = heldFaults({ scenes: [...radio, ...radio].slice(0, 8), figure: "THE LISTENER", early: figureFromStart(RADIO, "THE LISTENER"), shows: true, threat: [] });
  assert.ok(!f.some((x) => x.rule === "R2"), "no early look asked of a caller");
  assert.deepEqual(f.map((x) => x.rule), [], "the last shot is wordless and shows him: nothing to ask");
  // the told words say the same: a figure only heard, or dead, gets its one look at the end
  assert.ok(FIGURE_FAR_AND_DARK.includes("A figure the idea has only HEARD — a voice, a caller — or dead is not one: it gets its ONE look at the end."));
  assert.ok(PLAN_FIGURE_SEEN.includes("and not only as a voice or as somebody dead"));
  assert.ok(SOUND_OFF.includes("Somebody the idea has only HEARD, or dead, is not shown for it"));
});

/* ───────── a film with NO figure is told its ending one way ───────── */

const SCENE_BRIEF = (line: string, last: boolean) => `Write it.\n• CAPTION — a line. ${line}\n${CAMERA_IS_DEALT}\n${ONE_TAKE}\n${TWO_ALWAYS}\n${last ? `${SEEN_AT_THE_END}\n` : ""}Also give musicMood (a short phrase for the backing track) and a short title.\nSAFETY.`;

test("the scene that ends a long film with NO figure: the last line before the last shot, the last shot the thing FOUND — no tall shape, no figure", () => {
  const o = { horror: true, beats: true, restraint: true, button: true, shots: 8 };
  const none = grammarBrief(SCENE_BRIEF(LINE_IN_EVERY_SHOT_BUT_THE_LAST, true), { ...o, ends: true, part: { opens: false, ends: true, shots: 4, none: true } });
  assert.ok(!none.includes(SEEN_AT_THE_END) && none.includes(NONE_AT_THE_END), "THE LAST SHOT, without its figure");
  assert.ok(NONE_AT_THE_END.startsWith("THE LAST SHOT IS SEEN, NOT SAID") && NONE_AT_THE_END.includes("the last words of the film are the line of the shot BEFORE it"));
  assert.ok(NONE_AT_THE_END.includes("THIS FILM HAS NO FIGURE") && NONE_AT_THE_END.includes("no shape in the dark, no face, no creature, no ghost, no stranger"));
  for (const gone of ["a tall shape standing in the dark", "its FACE pressed into a hole", "Say its one or two wrongnesses"]) assert.ok(!NONE_AT_THE_END.includes(gone), gone);
  assert.ok(none.includes(FELT_NONE) && !none.includes(FELT_BEFORE_SEEN) && !none.includes("ONE clear look at the thing"));
  assert.ok(FELT_NONE.includes("it is never used on anybody") && FELT_NONE.includes("nothing in this film is gory"), "the bounds stand");
  assert.ok(none.includes(TRUE_TO_THE_IDEA_NONE) && !none.includes("barely seen, and the two are afraid of it") && TRUE_TO_THE_IDEA.startsWith(TRUE_TO_THE_IDEA_NONE));
  // the review block said to it: no "THE FIGURE IN THE LAST SHOT"; the ending's own rules stand
  const review = reviewBrief({ beats: true, horror: true, part: true, ends: true, names: true, none: true, also: [endsScene({ threat: "x", here: "x", none: true })] });
  assert.ok(!review.includes(FIGURE_AT_LAST) && !review.includes(FIGURE_FAR_AND_DARK) && review.includes(ENDS_WHERE_IT_LIVES));
  // the whole brief, as the scene's writer reads it: ONE ending, the last line in the shot before the last
  const whole = withReview(none, review);
  assert.ok(!whole.includes("the shot before it is an \"insert\"") && !whole.includes("THE FIGURE IN THE LAST SHOT") && !whole.includes("tall shape"));
  assert.ok(whole.includes("the last words of the film are the line of the shot BEFORE it") && whole.includes("The shot before it has the film's last line") && whole.includes("The last line (the shot before the last)"));
  // a scene that has a figure, a scene that does not end the film, a film written in one answer: as before
  const fig = grammarBrief(SCENE_BRIEF(LINE_IN_EVERY_SHOT_BUT_THE_LAST, true), { ...o, ends: true, part: { opens: false, ends: true, shots: 4 } });
  // (THE LAST SHOT as THE FIGURE IN THE LAST SHOT has it — far, dark, its own shape, its "cast" entry kept: the writer lab, round 2)
  assert.ok(fig.includes(SEEN_AT_THE_END_FAR) && !fig.includes(SEEN_AT_THE_END) && fig.includes(FELT_BEFORE_SEEN) && fig.includes(TRUE_TO_THE_IDEA));
  const mid = grammarBrief(SCENE_BRIEF(LINE_IN_EVERY_SHOT, false), { ...o, ends: false, part: { opens: true, ends: false, shots: 4, none: true } });
  assert.ok(!mid.includes(FELT_NONE), "only the scene that ENDS it is told the none ending");
  assert.ok(reviewBrief({ beats: true, horror: true, part: true, ends: true, names: true }).includes(FIGURE_AT_LAST));
  assert.equal(reviewBrief({ beats: true, horror: true, ownFigure: true, names: true, none: true }), reviewBrief({ beats: true, horror: true, ownFigure: true, names: true }), "`none` is a long film's ending's only");
  // the engine: the plan's cast decides, for the brief and the review alike
  // (…by the one rule the plan's figure is read by everywhere: planFigureEntry — the repair pass, 2026-12-01)
  assert.ok(writer.includes("const noFigureIn = (p: PartOf): boolean => acted && tmpl.key === \"horror\" && grammar.restraint && grammar.beats && !actedThreat && !planFigureEntry(p.plan);"));
});

test("OWN_FIGURE's \"none\" (a film written in one answer) and endsScene say the same ending — and the thing of THE LAST SHOT is the thing found", () => {
  assert.ok(!OWN_FIGURE.includes("the shot BEFORE it is an \"insert\"") && OWN_FIGURE.includes("the film's last line is the shot before it, as THE LAST SHOT says"));
  assert.ok(OWN_FIGURE.includes("wherever THE LAST SHOT and the rules after it speak of \"the thing\", a shape in the dark or a figure at the end, that is THIS thing found — never somebody"));
  const e = endsScene({ threat: "the back hallway", here: "the back hallway", none: true });
  assert.ok(e.includes("that very thing IN the picture with them") && e.includes("The shot before it has the film's last line") && e.includes("it is SEEN in an \"insert\" of its own"));
});

/* ───────── a plan's last scene moved: its line said HERE ───────── */

test("endsMoved: the last scene's line says, first, that all of it happens where the threat lives — never \"back at the station\" in room nine", () => {
  const STATION = "the nurses' station on a dim hospital ward at night";
  const NINE = "room nine, a dim single hospital room at night";
  const plan: FilmPlan = { title: "t", musicMood: "m", cast: ["VALENTINA, a nurse", "JAMAL, a nurse"], places: [STATION, NINE], parts: [{ where: STATION, what: "a." }, { where: NINE, what: "b." }, { where: STATION, what: "Back at the station they realise what she was staring at, and look toward room nine." }] };
  const moved = endsMoved(plan, NINE);
  assert.equal(moved.parts[2].where, NINE);
  assert.ok(moved.parts[2].what.startsWith(`NOT in "${STATION}" — ALL of it happens HERE, where the threat lives, with BOTH of the two here from the scene's first shot`));
  // (the story of the line is kept — and, the writer lab, round 2, what set it at the station is said HERE: placeSaidHere)
  // (…and, round 3, what looked TOWARD room nine from the station is said from inside it: placeSaidHere's `now`)
  assert.ok(moved.parts[2].what.endsWith("Here they realise what she was staring at, and look around them, here.") && !moved.parts[2].what.includes("Back at the station") && !moved.parts[2].what.includes("toward room nine"));
  assert.deepEqual(moved.parts.slice(0, 2), plan.parts.slice(0, 2), "the other scenes are untouched");
  assert.equal(planEndsAway(moved, NURSE), null);
  // already there: nothing said
  const there = endsMoved({ ...plan, parts: [plan.parts[0], plan.parts[1], { where: NINE, what: "c." }] }, NINE);
  assert.equal(there.parts[2].what, "c.");
  assert.equal(endsMoved(plan, NINE).places.length, 2);
});

/* ───────── three scenes in two places: A, B, A — or A, B, B ───────── */

test("three scenes in two places may end A, B, B where the two only COME to the threat's place — and are held to end there either way", () => {
  const told = planEndsHere(planBrief("acted", { sizes: scriptParts("acted", 13), ending: "on what the two SEE" }), { scenes: 3, places: 2 });
  assert.ok(told.includes("The LAST scene is set WHERE THE IDEA'S THREAT LIVES (the room, the corner, the door the idea names)."), "(12-17: the plan follows the idea's own path; its threat's place still ends it)");
  const kitchen = "the kitchen of a big old house at night", basement = "the basement, among the boxes";
  assert.equal(planEndsAway({ parts: [{ where: kitchen }, { where: basement }, { where: basement }] }, HOUSE), null, "A, B, B ending in the basement holds");
  const away = planEndsAway({ parts: [{ where: basement }, { where: kitchen }, { where: kitchen }] }, HOUSE);
  assert.ok(away && away.threat === basement);
  assert.ok(planEndsAsk(away!, { scenes: 3, places: 2 }).includes("— and so is scene 1's or scene 2's (three scenes, two places)"));
  assert.deepEqual(threatPlacesIn([kitchen, basement], HOUSE), [basement]);
  // four scenes or more: as it was
  const four = planEndsHere(planBrief("acted", { sizes: scriptParts("acted", 24) }), { scenes: 4, places: 3 });
  assert.ok(!four.includes("scenes 2 and 3") && four.includes("Follow the IDEA's own path through its places:"), "(12-17)");
});

/* ───────── a SHORT film is told what a short film can carry ───────── */

test("a film written in one answer below six shots: its ONE moment seen, its figure's one look at the end — no early look, no 'every fact in the first third'", () => {
  for (const shots of [2, 4, 5]) {
    const b = reviewBrief({ size: storySize(shots), beats: true, solo: true, horror: true, ownFigure: true, names: true, shots });
    assert.ok(b.includes(SOUND_OFF_SHORT) && !b.includes(SOUND_OFF), `${shots}: the short sound-off`);
    assert.ok(b.includes(FIGURE_AT_LAST) && !b.includes(FIGURE_FAR_AND_DARK) && !b.includes("FIRST THIRD"), `${shots}: the last-shot half only`);
    assert.ok(b.includes(OWN_FIGURE) && b.includes(ENDS_WHERE_IT_LIVES));
  }
  assert.ok(SOUND_OFF_SHORT.includes("WHAT IS WRONG IS SEEN — a film this short tells ONE moment of the idea") && SOUND_OFF_SHORT.includes("A LINE NEVER SAYS WHAT ITS OWN PICTURE CONTRADICTS") && SOUND_OFF_SHORT.includes("SEEN BEING FOUND"));
  // six shots or more, or no length said: exactly as before
  for (const shots of [6, 13, undefined]) {
    const b = reviewBrief({ size: storySize(6), beats: true, solo: true, horror: true, ownFigure: true, names: true, shots });
    assert.ok(b.includes(SOUND_OFF) && b.includes(FIGURE_FAR_AND_DARK), String(shots));
  }
  // …and its size no longer forbids what ALWAYS THE SAME TWO asks: why the second one is there
  assert.ok(storySize(4).includes("nothing is explained — but for the few words that say why the second one is there, when the idea has somebody alone"));
  assert.ok(!storySize(8).includes("why the second one is there"));
});

/* ───────── examples of more than one story ───────── */

test("the rules every idea is sent give examples of more than one story — the nurse film's corner is not THE question", () => {
  // (RAISED ON PURPOSE — the owner, 2026-12-06: "a patient back in bed is extremely specific yo" — overfit audit §4.3; its second
  //  question was "what is she staring at, in the corner of her room?" — the nurse film's own, still)
  assert.ok(ENDS_WHERE_IT_LIVES.includes("The film asks ONE question — the idea's own (what is making the sound in the attic? who keeps opening the back door?)"));
  assert.ok(ENDS_WHERE_IT_LIVES.includes("an idea about a sound in the attic ends IN the attic") && !/patient|staring at the corner/.test(ENDS_WHERE_IT_LIVES));
  assert.ok(!ENDS_WHERE_IT_LIVES.includes("The film asks ONE question (what is she staring at"));
  assert.ok(SOUND_OFF.includes("a door they locked that now stands open: an early shot SHOWS it standing open"));
  // (…and SOUND_OFF's own examples no longer the nurse film's patient and flat sheets — and the setup only, never the twist)
  assert.ok(!/patient|sheets|empty bed/.test(SOUND_OFF) && SOUND_OFF.includes("never its turn, its twist or its ending"));
  const early = figureEarlyScene({ name: "THE LISTENER", upTo: 3 });
  // (RAISED ON PURPOSE — the owner, 2026-12-06: 'millions of films … all realms' — overfit audit §4.3; it was "as a patient in her bed, staring at the corner, or a neighbour …")
  assert.ok(early.includes("as a woman at the end of the pier, staring at the water, or a neighbour at his window, would be") && early.includes("through an open door, across the room or the street") && !early.includes("across the ward"));
  assert.ok(FIGURE_FAR_AND_DARK.includes("a neighbour at his window, watching") && !FIGURE_FAR_AND_DARK.includes("across the ward"));
  assert.ok(ENDS_PLAN.includes("the room, the corner, the door it names"), "the plan's own words were never one story's");
});
