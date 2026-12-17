/* THE WRITER LAB, ROUND 2 (2026-12-01) — the acted Horror-room writer's brief, made to agree with itself where the lab found it
 * did not, and three holds in code. Found by reading every brief a customer press sends (nurse at 4, 13, 26 shots; a house-sit
 * at 8 and 13; a radio host's caller at 8; two sisters at 13; a mall guard at 4) and the live radio film (build 659aad3e):
 *   · "a patient who is gone is in no picture" beside "THE LAST SHOT … SHOWS the old patient" (TRUE_TO_THE_IDEA);
 *   · the first scene told "ONE clear look … never in this one" beside "the old patient is SEEN in it" (FELT_BEFORE_SEEN_OPENING);
 *   · THE LAST SHOT's figure "right behind one of them", "a tall shape … its face in the light", "no cast entry" beside "never in
 *     the light, never … right behind them" and a cast entry (SEEN_AT_THE_END_FAR);
 *   · "use the cast's names" beside NAMES ARE RARELY SPOKEN, and a hold that missed "Val" (withReview, namesOnce);
 *   · a dealt "how it ends" beside the idea's own question (film-engine: no ending dealt to an acted horror film with beats);
 *   · one-place ideas forced into two places (ONE_PLACE_ENOUGH); a caller's words spoken as the host's own (VOICE_ON_A_LINE);
 *   · a four-shot film told NONE beats and "an object … seen being found, in a shot of its own" (GRAMMAR_BEATS_SHORT_HORROR);
 *   · the idea's dog with no look; an insert's words naming JAMAL; a moved last scene still "Back at the station"; and no threat
 *     place for a radio studio or a mall.
 * Pure; fixtures use the stock cast only. Everything rides ACTED_GRAMMAR (said through grammarBrief / reviewBrief / the grammar's
 * holds, none of which runs with it off). */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  CAPTION_USES_NAMES, ENDS_WHERE_IT_LIVES, FELT_BEFORE_SEEN, FELT_BEFORE_SEEN_OPENING, FELT_BEFORE_SEEN_PART, FIGURE_AT_LAST, GRAMMAR_BEATS_SHORT_HORROR,
  LINE_SHORT_HORROR, NAMES_SPOKEN, ONE_PLACE_ENOUGH, REPORTS_IT, SEEN_AT_THE_END_FAR, SOUND_OFF_SHORT, TRUE_TO_THE_IDEA, TRUE_TO_THE_IDEA_NONE, VOICE_ON_A_LINE,
  endsMoved, figureEarlyScene, grammarBrief, ideaAnimal, insertWords, namesOnce, ownAnimal, placeSaidHere, placeWord, planEndsAway, planEndsHere,
  reviewBrief, spokenForms, threatPlacesIn, tidyBeats, withReview,
} from "../app/lib/acted-grammar.ts";
import { CAMERA_IS_DEALT, LINE_IN_EVERY_SHOT, LINE_IN_EVERY_SHOT_BUT_THE_LAST, ONE_TAKE, SEEN_AT_THE_END, TWO_ALWAYS } from "../app/lib/acted-staging.ts";
import { planBrief, scriptParts, type FilmPlan } from "../app/lib/film-length.ts";
import { dealFresh, freshBrief } from "../app/lib/story-variety.ts";

const read = (p: string) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const writer = read("app/lib/film-engine.server.ts");

const NURSE = "Two night-shift nurses on a quiet hospital ward: the old patient in bed nine never speaks, she only stares at the dark corner of her room. At 2:30 one nurse finds her bed empty, and a note under the pillow";
const HOUSE = "Two friends house-sitting a big old house for the weekend: the basement door they locked an hour ago is standing open, and the dog will not go near it";
const RADIO = "A late-night radio host keeps getting calls from a listener who describes, exactly, what the host is doing right now";
const MALL = "A security guard on his last night shift at an empty shopping mall sees the mannequins have moved";
const STATION = "the nurses' station on a dim hospital ward at night";
const NINE = "room nine, a dim single hospital room at night";

/** a scene brief the way the engine writes one: the CAPTION rule's real sentences, the camera, the take, the two, the ending */
const CAPTION = `• CAPTION — "NAME: what they say". The speaker ALTERNATES shot to shot, building a real back-and-forth with a clear turn at the end${CAPTION_USES_NAMES} a genuine REPLY to the one before it. Anyone else the story needs is never heard; when what they say or do matters, ${REPORTS_IT}`;
const BRIEF = (line: string, last: boolean) => `Write it.\n${CAPTION} ${line}\n${CAMERA_IS_DEALT}\n${ONE_TAKE}\n${TWO_ALWAYS}\n${last ? `${SEEN_AT_THE_END}\n` : ""}Also give musicMood (a short phrase for the backing track) and a short title.\nSAFETY.`;
const HORROR = { horror: true, beats: true, restraint: true, button: true };

/* ───────── the figure who is gone IS the figure the last shot shows ───────── */

test("TRUE_TO_THE_IDEA: somebody gone is gone from where they were — and a gone figure is seen at the end, never 'in no picture'", () => {
  assert.ok(!TRUE_TO_THE_IDEA.includes("is in no picture"), "the sentence that told the nurse film never to show its patient");
  assert.ok(TRUE_TO_THE_IDEA.includes("somebody who is gone is never back where they were"));
  assert.ok(TRUE_TO_THE_IDEA.includes("when the one the idea says is GONE is this film's own figure") && TRUE_TO_THE_IDEA.includes("gone from their place, and there, at the end"));
  // a film with no figure: the same facts, and nothing about a figure at the end
  assert.ok(TRUE_TO_THE_IDEA.startsWith(TRUE_TO_THE_IDEA_NONE) && !TRUE_TO_THE_IDEA_NONE.includes("own figure"));
});

/* ───────── the first scene may give the early look ───────── */

test("the scene that OPENS a long film is not told 'never in this one' beside the early look it is asked for", () => {
  const first = grammarBrief(BRIEF(LINE_IN_EVERY_SHOT, false), { ...HORROR, ends: false, shots: 13, part: { opens: true, ends: false, shots: 5 } });
  const review = reviewBrief({ beats: true, horror: true, part: true, opens: true, ends: false, names: true, also: [figureEarlyScene({ name: "the old patient in bed nine", upTo: 5 })] });
  const whole = withReview(first, review);
  assert.ok(whole.includes(FELT_BEFORE_SEEN_OPENING) && !whole.includes("never in this one"), "one way, not two");
  assert.ok(whole.includes("Write ONE of this scene's shots 2 to 5") && whole.includes("that is NOT that look: it is ONE early look — far off and small — in ONE shot of this scene"));
  assert.ok(FELT_BEFORE_SEEN_OPENING.includes("the film's last shot, in its LAST scene — not in this one") && FELT_BEFORE_SEEN_OPENING.includes("nothing in this film is gory"));
  assert.notEqual(FELT_BEFORE_SEEN_OPENING, FELT_BEFORE_SEEN, "both replacements found their words");
  assert.ok(!FELT_BEFORE_SEEN_OPENING.includes("ONE glimpse — far off, small, half in the dark"));
  // a scene in the middle still is; the last scene and a whole film keep the whole rule
  const mid = grammarBrief(BRIEF(LINE_IN_EVERY_SHOT, false), { ...HORROR, ends: false, shots: 13, part: { opens: false, ends: false, shots: 4 } });
  assert.ok(mid.includes(FELT_BEFORE_SEEN_PART) && !mid.includes(FELT_BEFORE_SEEN_OPENING));
  const last = grammarBrief(BRIEF(LINE_IN_EVERY_SHOT_BUT_THE_LAST, true), { ...HORROR, ends: true, shots: 13, part: { opens: false, ends: true, shots: 4 } });
  assert.ok(last.includes(`${FELT_BEFORE_SEEN}\n`));
});

/* ───────── THE LAST SHOT puts its figure where THE FIGURE IN THE LAST SHOT does ───────── */

test("SEEN_AT_THE_END_FAR: far, in the dark, its own shape, its cast entry kept — every turn found in SEEN_AT_THE_END", () => {
  assert.notEqual(SEEN_AT_THE_END_FAR, SEEN_AT_THE_END);
  for (const gone of ["right behind one of them in the dark", "a tall shape in the gap", "a tall shape standing in the dark", "it has no \"cast\" entry", "with only its face in the light"]) assert.ok(!SEEN_AT_THE_END_FAR.includes(gone), gone);
  for (const must of ["far from the two in the DARK part of the place — never in another room", "its face only just caught at the edge of the light", "never in the light, never beside, between or right behind them", "a mannequin is a mannequin — never a tall shape it is not", "when it has a \"cast\" entry, call it by that entry's name"]) assert.ok(SEEN_AT_THE_END_FAR.includes(must), must);
  // what is not about where it stands is word for word
  assert.ok(SEEN_AT_THE_END_FAR.startsWith("THE LAST SHOT IS SEEN, NOT SAID") && SEEN_AT_THE_END_FAR.includes("at a TENT (always when its door was shut)") && SEEN_AT_THE_END_FAR.includes("Say its one or two wrongnesses"));
  // the scene that ends a film with a figure: ONE way, said again by the review's FIGURE_AT_LAST — nothing against it
  const end = grammarBrief(BRIEF(LINE_IN_EVERY_SHOT_BUT_THE_LAST, true), { ...HORROR, ends: true, shots: 13, part: { opens: false, ends: true, shots: 4 } });
  const whole = withReview(end, reviewBrief({ beats: true, horror: true, part: true, ends: true, names: true }));
  assert.ok(whole.includes(SEEN_AT_THE_END_FAR) && whole.includes(FIGURE_AT_LAST) && !whole.includes("right behind one of them") && !whole.includes("no \"cast\" entry"));
  // a film written in one answer, too
  assert.ok(grammarBrief(BRIEF(LINE_IN_EVERY_SHOT_BUT_THE_LAST, true), { ...HORROR, ends: true, shots: 4 }).includes(SEEN_AT_THE_END_FAR));
  // a horror film with no beats (drawn) keeps THE LAST SHOT as it was
  const drawn = grammarBrief(BRIEF(LINE_IN_EVERY_SHOT_BUT_THE_LAST, true), { horror: true, ends: true, beats: false, restraint: true, button: true, shots: 8 });
  assert.ok(drawn.includes(SEEN_AT_THE_END) && !drawn.includes(SEEN_AT_THE_END_FAR));
  // and the engine's own source has THE LAST SHOT where grammarBrief looks for it
  assert.ok(writer.includes("(tmpl.key === \"horror\" ? `${SEEN_WHEN_SEEN}\\n${ends ? `${SEEN_AT_THE_END}\\n` : \"\"}` : \"\") +"));
});

/* ───────── names: rarely spoken, and held in their short form ───────── */

test("the CAPTION rule's 'use the cast's names' goes where NAMES ARE RARELY SPOKEN is said — and the engine's caption has those words", () => {
  const b = BRIEF(LINE_IN_EVERY_SHOT, false);
  const with_ = withReview(b, `${NAMES_SPOKEN}\n`);
  assert.ok(!with_.includes("use the cast's names") && with_.includes("a clear turn at the end; make each line a genuine REPLY"));
  assert.equal(withReview(b, "SOMETHING ELSE.\n").includes(CAPTION_USES_NAMES), true, "a block without the names rule leaves it");
  assert.equal(withReview(b, ""), b, "nothing said: nothing changed (ACTED_GRAMMAR=off)");
  assert.ok(writer.includes(`building a real back-and-forth with a clear turn at the end${CAPTION_USES_NAMES} a genuine REPLY`), "the anchor is the engine's own words");
});

test("namesOnce holds the SHORT form NAMES_SPOKEN asks for — 'Val' is VALENTINA's one use, and 'Jamal' has none", () => {
  assert.deepEqual(spokenForms("VALENTINA"), ["VALENTINA", "VALENTIN", "VALENTI", "VALENT", "VALEN", "VALE", "VAL"]);
  assert.deepEqual(spokenForms("JAMAL"), ["JAMAL"]);
  assert.deepEqual(spokenForms("MEI"), ["MEI"]);
  assert.deepEqual(spokenForms("the old patient in bed nine"), ["the old patient in bed nine"]);
  // the live radio film's lines (#4, #6, #7)
  const live = [
    { caption: "JAMAL: Somebody's watching your stream and messing with you, Val, it's a prank, nothing more." },
    { caption: "" },
    { caption: "JAMAL: That number's been dead for years, Val, disconnected, nobody's paid that bill since before you worked here." },
    { caption: "VALENTINA: It's describing us right now, Jamal, standing exactly here, staring at exactly this phone between us." },
  ];
  const r = namesOnce(live, ["VALENTINA", "JAMAL"]);
  assert.equal(r.cut, 1);
  assert.equal(r.scenes[0].caption, live[0].caption, "the first use is kept");
  assert.equal(r.scenes[2].caption, "JAMAL: That number's been dead for years, disconnected, nobody's paid that bill since before you worked here.");
  assert.equal(r.scenes[3].caption, live[3].caption, "Jamal's first use");
  // the full name, then the short form, are one person's uses
  const t = namesOnce([{ caption: "JAMAL: Valentina, look at this." }, { caption: "JAMAL: Look, Valentina, the bed." }, { caption: "JAMAL: Val, it's empty." }, { caption: "JAMAL: It's empty, Val." }], ["VALENTINA", "JAMAL"]);
  assert.deepEqual(t.scenes.map((s) => s.caption), ["JAMAL: Valentina, look at this.", "JAMAL: Look, the bed.", "JAMAL: It's empty.", "JAMAL: It's empty."]);
  // a word that only begins like it is not it; a possessive is part of the sentence
  const u = namesOnce([{ caption: "JAMAL: Val, come here." }, { caption: "JAMAL: Valerie from days left this, Val's coffee too." }], ["VALENTINA", "JAMAL"]);
  assert.equal(u.cut, 0);
});

/* ───────── the ending is the idea's own ───────── */

test("an acted horror film with the grammar is dealt no 'how it ends' — its kind of horror still is; any other film as before", () => {
  assert.ok(writer.includes("if (fresh && !narrated && !!tmpl.dialogue && tmpl.key === \"horror\" && grammar.beats) delete fresh.ending;"));
  const f = dealFresh("horror", () => 0.3);
  assert.ok(f.ending && f.kind);
  const told = freshBrief({ template: "horror", fresh: { ...f, ending: undefined }, narrated: false, open: true, english: true });
  assert.ok(told.includes("the kind of horror: ") && !told.includes("how it ends"));
  assert.ok(freshBrief({ template: "horror", fresh: f, narrated: true, open: true, english: true }).includes("; how it ends: "), "a told story keeps its dealt ending");
});

/* ───────── one place is enough ───────── */

test("a plan may keep an idea that happens in one place in that place — never the same room under a second label", () => {
  const brief = planBrief("acted", { sizes: scriptParts("acted", 8) });
  assert.ok(brief.includes("never somewhere the idea does not go."), "the words it is said after");
  const told = planEndsHere(brief, { scenes: 2, places: 2 });
  assert.ok(told.includes(`never somewhere the idea does not go. ${ONE_PLACE_ENOUGH}`) && ONE_PLACE_ENOUGH.includes("never the same place again under another label"));
  assert.ok(told.includes("The LAST scene is set WHERE THE IDEA'S THREAT LIVES (the room, the corner, the door the idea names)."), "an idea that moves: its threat's place ends it (12-17)");
  assert.ok(planEndsHere(brief, { scenes: 2, places: 2, threat: false }).includes(ONE_PLACE_ENOUGH), "every acted genre with beats");
  assert.equal(planEndsHere(brief, null), brief, "no grammar: word for word");
  // a one-place plan ends where its threat lives: nothing to hold
  const studio = "a cramped late-night radio studio, one red ON AIR light";
  assert.equal(planEndsAway({ parts: [{ where: studio }, { where: studio }] }, RADIO), null);
});

/* ───────── a voice on a line is reported ───────── */

test("a caller's words are said by whoever hears them, as themselves — never spoken as their own", () => {
  const b = grammarBrief(BRIEF(LINE_IN_EVERY_SHOT, false), { horror: false, ends: false, beats: true });
  assert.ok(b.includes(`${REPORTS_IT}${VOICE_ON_A_LINE}`));
  assert.ok(VOICE_ON_A_LINE.includes("whoever hears it says what it said in their OWN words, as themselves") && VOICE_ON_A_LINE.includes("is the caller's sentence, never the host's"));
  assert.ok(writer.includes("one of the two reports it (\\\"He says he can't thank us enough!\\\")."), "the anchor is the engine's own words");
});

/* ───────── a short horror film: one insert, and both speak ───────── */

test("a four-shot horror film may have ONE insert — the thing found — and both of the two still speak", () => {
  const short = grammarBrief(BRIEF(LINE_IN_EVERY_SHOT_BUT_THE_LAST, true), { ...HORROR, ends: true, shots: 4 });
  assert.ok(short.includes(LINE_SHORT_HORROR) && short.includes(GRAMMAR_BEATS_SHORT_HORROR) && !short.includes("has NONE of them"));
  assert.ok(GRAMMAR_BEATS_SHORT_HORROR.includes("never the first shot, never the last, and never the shot before the last") && GRAMMAR_BEATS_SHORT_HORROR.includes("BOTH of the two speak"));
  assert.ok(SOUND_OFF_SHORT.includes("SEEN BEING FOUND — in a hand: in the film's ONE insert, or in the VISUAL of the very shot whose line first speaks of it") && !SOUND_OFF_SHORT.includes("in a shot of its own, before anybody speaks of it"));
  // a film long enough for the rhythm keeps its own line rule
  const long = grammarBrief(BRIEF(LINE_IN_EVERY_SHOT_BUT_THE_LAST, true), { ...HORROR, ends: true, shots: 8 });
  assert.ok(!long.includes(LINE_SHORT_HORROR));
});

/* ───────── the idea's own animal ───────── */

test("the idea's own animal is in the film, one animal, never a cast entry — said only when the idea has one", () => {
  assert.equal(ideaAnimal(HOUSE), "the dog");
  assert.equal(ideaAnimal(NURSE), "");
  assert.equal(ideaAnimal("Two campers: their cat is gone, and something scratches the tent"), "", "an animal that is gone is not in the film");
  assert.equal(ideaAnimal("Two friends closing a hot dog stand at night hear footsteps"), "", "food is no animal");
  const said = ownAnimal(ideaAnimal(HOUSE));
  assert.ok(said.startsWith("THE IDEA'S OWN ANIMAL — the idea has the dog") && said.includes("never a \"cast\" entry") && said.includes("the SAME few words"));
  assert.equal(ownAnimal(""), "");
  assert.ok(writer.includes("const animal = grammar.beats ? ownAnimal(ideaAnimal(topic)) : \"\";"));
  assert.ok(reviewBrief({ beats: true, horror: true, names: true, shots: 8, also: [said] }).includes(said));
});

/* ───────── an insert names nobody ───────── */

test("an insert's words name nobody: 'JAMAL's finger' is a finger, a clause naming one of the two goes, anything else is kept", () => {
  assert.equal(insertWords("Close on the studio phone system screen, JAMAL's finger tapping it, the trace result glowing on its small display.", ["VALENTINA", "JAMAL"]), "Close on the studio phone system screen, a finger tapping it, the trace result glowing on its small display.");
  assert.equal(insertWords("VALENTINA's hand lifts the pillow on a folded note.", ["VALENTINA", "JAMAL"]), "A hand lifts the pillow on a folded note.");
  assert.equal(insertWords("A folded note under the pillow, JAMAL leaning in behind it.", ["VALENTINA", "JAMAL"]), "A folded note under the pillow.");
  assert.equal(insertWords("A red-digit clock on the station wall.", ["VALENTINA", "JAMAL", "the old patient in bed nine"]), "A red-digit clock on the station wall.");
  // held where the writer's beats are held
  const held = tidyBeats([
    { visual: "VALENTINA and JAMAL at the desk.", caption: "", beat: "hold" },
    { visual: "Close on the screen, JAMAL's finger tapping it.", caption: "", beat: "insert", thing: "the phone screen" },
    { visual: "JAMAL and VALENTINA look up.", caption: "VALENTINA: That number has been dead for years, it cannot be calling us tonight.", beat: "two" },
    { visual: "End.", caption: "" },
  ], { beats: true, button: true, names: ["VALENTINA", "JAMAL"] });
  assert.equal(held.scenes[1].visual, "Close on the screen, a finger tapping it.");
  assert.ok(held.notes.some((n) => n.includes("shot 2: the insert's words named somebody")));
  assert.equal(held.scenes[2].visual, "JAMAL and VALENTINA look up.", "a spoken shot is not an insert");
});

/* ───────── a moved last scene is said HERE ───────── */

test("a plan's last scene moved where the threat lives says its own place-words HERE", () => {
  assert.equal(placeWord(STATION), "station");
  assert.equal(placeWord("the kitchen of a big old rented house at night"), "kitchen");
  assert.equal(placeSaidHere("Back at the station they realise what she was staring at.", STATION), "Here they realise what she was staring at.");
  assert.equal(placeSaidHere("They run to the kitchen and lock the door.", "the kitchen of a big old house"), "They run here and lock the door.");
  assert.equal(placeSaidHere("They read the note again.", STATION), "They read the note again.");
  const plan: FilmPlan = { title: "t", musicMood: "m", cast: ["VALENTINA, a nurse", "JAMAL, a nurse"], places: [STATION, NINE], parts: [{ where: STATION, what: "a." }, { where: NINE, what: "b." }, { where: STATION, what: "Back at the station they realise what she was staring at, and look toward room nine." }] };
  const moved = endsMoved(plan, NINE).parts[2].what;
  assert.ok(!moved.includes("Back at the station") && moved.includes("happens here instead: Here they realise what she was staring at"));
});

/* ───────── where the threat lives, for an idea set in one place ───────── */

test("threatPlacesIn reads an idea that names no room by the place it is SET in — the studio, the mall — and leaves the rest as it was", () => {
  const studio = "a cramped late-night radio studio, one red ON AIR light", breakRoom = "the station's dim break room at night";
  assert.deepEqual(threatPlacesIn([studio, breakRoom], RADIO), [studio]);
  assert.deepEqual(threatPlacesIn(["the empty mall concourse at night", "the security office at night"], MALL), ["the empty mall concourse at night"]);
  assert.deepEqual(threatPlacesIn([STATION, NINE], NURSE), [NINE], "a room the idea names still wins");
  assert.deepEqual(threatPlacesIn(["a kitchen", "a porch"], "Two sisters argue about money."), [], "nothing said: nothing read");
  // …so a radio plan that ends in the break room is held
  const away = planEndsAway({ parts: [{ where: studio }, { where: breakRoom }] }, RADIO);
  assert.ok(away && away.threat === studio);
  assert.ok(ENDS_WHERE_IT_LIVES.length > 0);
});
