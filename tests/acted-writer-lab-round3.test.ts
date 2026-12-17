/* THE WRITER LAB, ROUND 3 (2026-12-01) — the acted Horror-room writer's brief, made to agree with itself where the lab's third
 * grading found it did not (read off every brief a customer press sends: nurse at 4, 13, 26 shots; a house-sit at 8 and 13; a
 * radio host's caller at 8; two sisters at 13; a mall guard at 4):
 *   · every SCENE of a long film is told THE LENGTH IS THE STORY'S SIZE (the one that ends it: its last shot LANDS the punch line)
 *     and THE IDEA IS THE STORY — its plan was told both, and no scene was (film-length.ts → sceneSize; ideaInThisScene);
 *   · the first scene is told the idea's facts are seen as soon as the film is WHERE they are (SOUND_OFF_OPENING), and every horror
 *     scene that does not end the film where a line may point (pointsOnlyHere) — "That's her corner" was said at the station;
 *   · the plan's alone scene may share its place with the next, which opens on the other coming in (SOLO_PLAN, planEndsHere's
 *     `solo`, otherComesIn) — "a place of its own" could not hold beside "the last scene is where the threat lives";
 *   · no "kind of horror" is dealt beside the idea (film-engine.server.ts);
 *   · "a voice" is no SOUND whose VISUAL begins with it, beside "no VISUAL has a voice coming out of anything" (SOUND_NOT_A_CALL);
 *   · the R2 rewrite is told where its lines may point (heldAsk's `threat`);
 *   · a moved last scene's "look toward room nine" is said from inside room nine (placeSaidHere's `now`);
 *   · somebody the idea has only as dead is no figure unless the plan's ending shows them (planFigureHeld);
 *   · a short horror film is not told "A hold MAY be the FIRST shot" (GRAMMAR_BEATS_SHORT_HORROR).
 * Pure; fixtures use the stock cast only. Everything rides ACTED_GRAMMAR (reviewBrief / grammarBrief / the holds, none of which
 * runs with it off). */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  GRAMMAR_BEATS, GRAMMAR_BEATS_SHORT_HORROR, HOLD_MAY_OPEN, REPORTS_IT, SOLO_MAY_SHARE, SOLO_PLAN, SOUND_NOT_A_CALL, SOUND_OFF, SOUND_OFF_OPENING, VOICE_ON_A_LINE,
  deadOnlyInIdea, endsMoved, figureFromStart, grammarBrief, heldAsk, heldFaults, ideaInThisScene, otherComesIn, placeSaidHere, planEndsHere, planFigureHeld,
  pointsOnlyHere, reviewBrief, soloSceneOf, withReview,
} from "../app/lib/acted-grammar.ts";
import { CAMERA_IS_DEALT, HEARD_BEFORE_SAID, HEARD_BEFORE_SAID_PLAIN, LINE_IN_EVERY_SHOT_BUT_THE_LAST, ONE_TAKE, TWO_ALWAYS } from "../app/lib/acted-staging.ts";
import { planBrief, sceneSize, scriptParts, storySize, type FilmPlan } from "../app/lib/film-length.ts";
import { dealFresh, freshBrief } from "../app/lib/story-variety.ts";

const read = (p: string) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const writer = read("app/lib/film-engine.server.ts");

const NURSE = "Two night-shift nurses on a quiet hospital ward: the old patient in bed nine never speaks, she only stares at the dark corner of her room. At 2:30 one nurse finds her bed empty, and a note under the pillow";
const SISTERS = "Two sisters clearing out their late grandmother's house find a door in the hallway wallpapered over";
const RADIO = "A late-night radio host keeps getting calls from a listener who describes, exactly, what the host is doing right now";
const STATION = "the nurses' station on a dim hospital ward at night";
const NINE = "room nine, a dim single hospital room at night";
const PATIENT = "the old patient in bed nine, a frail woman in her eighties with thin white hair, in a pale hospital gown";

/* ───────── every scene of a long film: its size, and the idea ───────── */

test("sceneSize: each scene is told the WHOLE film's length, which of its shots it is — and the last one that its last shot LANDS the ending", () => {
  const sizes = scriptParts("acted", 13);
  assert.deepEqual(sizes, [4, 3, 3, 3]);
  const at = (i: number) => sceneSize(13, { index: i, parts: 4, from: sizes.slice(0, i).reduce((a, b) => a + b, 0), size: sizes[i] });
  const [first, mid, last] = [at(0), at(1), at(3)];
  for (const s of [first, mid, last]) assert.ok(s.startsWith("THE LENGTH IS THE STORY'S SIZE — the whole film runs about 75 seconds: 13 shots, and not one more."), s);
  assert.ok(first.includes("This scene is shots 1 to 4 of them") && first.includes("It OPENS the film") && !first.includes("LANDS"));
  assert.ok(mid.includes("This scene is shots 5 to 7 of them") && mid.includes("ONE thing changes here") && !mid.includes("LANDS"));
  assert.ok(last.includes("This scene is shots 11 to 13 of them") && last.includes("LANDS in its LAST shot") && last.includes("the punch line, the scare, the answer") && last.includes("nothing new is set up"));
  // (the whole film's own words are the plan's and a one-answer film's — unchanged)
  assert.ok(storySize(13, { long: true }).includes("The PLAN carries this") && !last.includes("The PLAN carries this"));
  // a film for small children: no scare in the words
  assert.ok(!/scare/i.test(sceneSize(13, { index: 2, parts: 3, from: 9, size: 4, small: true })) && sceneSize(13, { index: 2, parts: 3, from: 9, size: 4, small: true }).includes("the punch line, the surprise, the answer"));
});

test("THE IDEA IS THE STORY, in every scene: its events are real, in order, in the scene the plan gives them — the threat as it named it", () => {
  const s = ideaInThisScene();
  assert.ok(s.startsWith("THE IDEA IS THE STORY — in this scene too.") && s.includes("happens FOR REAL, in the idea's order, in the scene the plan gives it"));
  assert.ok(s.includes("it is SEEN happening here") && s.includes("Whatever the idea says the threat is, it is exactly that") && !s.includes(").W"), "a space after each sentence");
  const plain = ideaInThisScene(true);
  assert.ok(!/threat/i.test(plain) && plain.includes("Whatever the idea says the trouble is"));
});

test("the writer: each scene is told its size, the idea, where a line may point and who comes in — and only with the grammar", () => {
  assert.ok(writer.includes("const sizeOfScene = (p: PartOf, small?: boolean): string => sceneSize(filmShots, { index: p.index, parts: p.plan.parts.length, from: partSizes.slice(0, p.index).reduce((a, b) => a + b, 0), size: partSizes[p.index] || 0, small });"));
  assert.ok(writer.includes("return reviewBrief({ size: sizeOfScene(part), beats: grammar.beats, part: true,") && writer.includes("also: [ideaInThisScene(plainWords), alone ? soloScene(alone, two.find((n) => n !== alone)) : \"\", comesIn, early, points, ending, animalSaid, clock(part), unseenVoice, ...truthSaid(part)]"));
  assert.ok(writer.includes("const points = horrorFilm && grammar.beats && part.index !== lastScene ? pointsOnlyHere(part.away) : \"\";"));
  assert.ok(writer.includes("const comesIn = wasAlone && !alone && sameAsPrev ? otherComesIn(wasAlone, two.find((n) => n !== wasAlone)) : \"\";"));
  // all of it inside reviewFor, which says nothing with ACTED_GRAMMAR=off
  const at = writer.indexOf("const reviewFor = (part: PartOf | \"plan\" | null): string => {");
  assert.ok(at > 0 && writer.slice(at, at + 200).includes("if (!acted || !grammarOn()) return \"\";"));
  assert.ok(writer.indexOf("const sizeOfScene") > at && writer.indexOf("pointsOnlyHere(part.away)") > at);
  // the scene handed the threat's place when it is set somewhere else (a horror film with the beats, not its last scene)
  assert.ok(writer.includes("const threatAway = endsTold && !endsHere && threatOfPlan.length && !threatOfPlan.some((t) => t.toLowerCase() === planned.parts[j].where.toLowerCase())"));
});

/* ───────── the first scene: what is HERE is seen; nothing points away ───────── */

test("SOUND_OFF_OPENING: the idea's facts are seen as soon as the film is where they are — never shown or pointed at from another room", () => {
  assert.ok(SOUND_OFF_OPENING.includes("what the idea gives that is HERE (in this scene's place, or in plain view from it: through an open door, across the room) is SEEN in this scene"));
  assert.ok(SOUND_OFF_OPENING.includes("What the idea puts in a place this scene cannot see is seen in the scene the plan takes the two there — never shown from here, and never pointed at from here as if it were in view."));
  assert.ok(!SOUND_OFF_OPENING.includes("in THIS scene — it opens the film:") && !SOUND_OFF_OPENING.includes("FIRST THIRD"));
  // the other bullets are SOUND_OFF's, word for word
  const rest = (s: string) => s.split("\n").filter((l) => !l.includes("EVERY FACT THE IDEA GIVES IS SEEN")).join("\n");
  assert.equal(rest(SOUND_OFF_OPENING), rest(SOUND_OFF));
  assert.ok(reviewBrief({ beats: true, horror: true, part: true, opens: true, ends: false, names: true }).includes(SOUND_OFF_OPENING));
});

test("pointsOnlyHere: a scene away from the threat's place is told it by name, and that no line there points", () => {
  const away = pointsOnlyHere(STATION.replace("nurses'", "nurses’"));
  assert.ok(pointsOnlyHere(NINE).includes(`this scene is NOT set where the idea's threat lives ("${NINE}")`));
  for (const k of ["\"that corner\"", "\"behind you\"", "\"in here\"", "\"down here\"", "\"that's her corner\""]) assert.ok(away.includes(k), k);
  assert.ok(pointsOnlyHere(`the "back" hall`).includes("the 'back' hall"), "no double quote of its own");
  const any = pointsOnlyHere("");
  assert.ok(any.startsWith("A LINE POINTS ONLY AT WHAT IS HERE —") && any.includes("said only in the place where that very corner or door IS"));
});

/* ───────── the plan's alone scene, and the next one ───────── */

test("SOLO_PLAN: the alone scene is a place of its own OR shares the next scene's place — whose first shot is the other coming in", () => {
  assert.ok(SOLO_PLAN.includes("\"NAME ALONE:\"") && SOLO_PLAN.includes("never the first and never the last"));
  assert.ok(!SOLO_PLAN.includes("a scene of its own in a place of its own") && SOLO_PLAN.includes("Its place is EITHER a place of its own, OR the place the NEXT scene is set in too"));
  const s = otherComesIn("JAMAL", "VALENTINA");
  assert.ok(s.startsWith("THE OTHER COMES IN — in the scene before this one JAMAL was here ALONE.") && s.includes("its \"beat\" is \"two\", and its VISUAL SHOWS VALENTINA ARRIVE") && s.includes("the arrival is SEEN, never skipped"));
  assert.equal(soloSceneOf("JAMAL ALONE: at 2:30 he finds bed nine empty.", ["JAMAL", "VALENTINA"]), "JAMAL");
});

test("planEndsHere `solo`: 'two scenes in a row are never in the same place' says the alone scene's one exception — and nothing else changes", () => {
  for (const k of [3, 4, 5]) {
    const sizes = Array.from({ length: k }, () => 4);
    const written = planBrief("acted", { sizes });
    for (const threat of [true, false]) {
      const o = { scenes: k, places: Math.min(5, Math.ceil((k + 1) / 2)), threat };
      const plain = planEndsHere(written, o);
      const solo = planEndsHere(written, { ...o, solo: true });
      // (12-17: the plan itself now says a scene may be one person's alone — no exception is laid over it)
      assert.ok(solo.includes("when the idea sends one of them somewhere alone, that scene is theirs alone") && !solo.includes(SOLO_MAY_SHARE), `${k} scenes, threat ${threat}`);
      assert.equal(solo, plain, "nothing else changes");
      assert.equal(planEndsHere(written, { ...o, solo: false }), plain);
    }
  }
  // a plan of two scenes (a place each) has no such sentence: nothing is added
  const two = planBrief("acted", { sizes: [4, 4] });
  assert.equal(planEndsHere(two, { scenes: 2, places: 2, threat: true, solo: true }), planEndsHere(two, { scenes: 2, places: 2, threat: true }));
  assert.ok(writer.includes("threat: tmpl.key === \"horror\", solo: grammarPeople.length <= 2 && !actedThreat && !picked.some((c) => c.kind === \"monster\" || c.kind === \"cartoon\") } : null)"));
});

/* ───────── no dealt kind of horror beside the idea ───────── */

test("an acted horror film with the grammar is dealt no 'kind of horror' beside its idea (nor 'how it ends')", () => {
  const line = "if (fresh && !narrated && !!tmpl.dialogue && tmpl.key === \"horror\" && grammar.beats && topic.trim()) delete fresh.kind;";
  assert.ok(writer.includes(line));
  assert.ok(writer.indexOf(line) < writer.indexOf("const freshLine = fresh"), "before the line is made, so the plan and the film are both spared");
  // what freshBrief then says: no angle at all for horror
  const hand = dealFresh("horror", () => 0.3);
  delete hand.ending; delete hand.kind;
  const said = freshBrief({ template: "horror", fresh: hand, narrated: false, open: true, english: true });
  assert.ok(!said.includes("the kind of horror") && !said.includes("how it ends") && !said.includes("WHERE THE THEME LEAVES IT OPEN") && said.includes("• NAMES"));
});

/* ───────── a voice on a line is no SOUND ───────── */

test("the sound rule's examples lose 'a voice' wherever A VOICE ON A PHONE is said — word for word in both sound rules", () => {
  assert.ok(HEARD_BEFORE_SAID.includes(SOUND_NOT_A_CALL[0][0]) && HEARD_BEFORE_SAID_PLAIN.includes(SOUND_NOT_A_CALL[1][0]), "the anchors are acted-staging's own words");
  for (const heard of [HEARD_BEFORE_SAID, HEARD_BEFORE_SAID_PLAIN]) {
    const brief = `Write it.\n• CAPTION — anyone else is never heard; ${REPORTS_IT}\n${CAMERA_IS_DEALT}\n${ONE_TAKE}\n${TWO_ALWAYS}\n${heard}\nAlso give musicMood.\n`;
    const b = grammarBrief(brief, { horror: true, ends: true, beats: true, restraint: true, button: true, shots: 8 });
    assert.ok(b.includes(VOICE_ON_A_LINE) && !/footsteps, a voice,/.test(b) && b.includes("never a voice on a phone, a radio or a speaker: that is never heard, A VOICE ON A PHONE above"));
    assert.ok(b.indexOf(VOICE_ON_A_LINE) < b.indexOf("A VOICE ON A PHONE above"), "it is said above");
  }
  // a brief with no grammar is untouched
  assert.ok(HEARD_BEFORE_SAID.includes("(a knock, footsteps, a voice, a bang, a scrape)"));
});

/* ───────── the R2 rewrite is told where its lines may point ───────── */

test("heldAsk: the shots rewritten to SHOW the figure early are told no line there points — the threat's place named", () => {
  const scenes = [
    ...Array.from({ length: 5 }, (_, i) => ({ where: STATION, caption: i === 0 ? "" : `${i % 2 ? "JAMAL" : "VALENTINA"}: a line of about fifteen words that says what the two of them are doing right now.`, visual: "VALENTINA and JAMAL at the desk.", beat: i === 0 ? "hold" : "two" })),
    ...Array.from({ length: 8 }, (_, i) => ({ where: NINE, caption: i === 7 ? "" : "VALENTINA: another line of about fifteen words, said here in room nine at night.", visual: "VALENTINA and JAMAL in room nine.", beat: "two" })),
  ];
  const faults = heldFaults({ scenes, figure: "the old patient in bed nine", early: true, threat: [NINE], region: 5 });
  assert.ok(faults.some((f) => f.rule === "R2"));
  const ask = heldAsk({ idea: NURSE, figure: "the old patient in bed nine", entry: PATIENT, two: ["VALENTINA", "JAMAL"], scenes, faults, threat: [NINE] }).ask;
  assert.ok(ask.includes(`And no line in shots 1 to 5 POINTS — "that corner", "behind you", "that door", "in here", "down here", "that's her corner": they are not set where the threat lives ("${NINE}")`));
  // the shots of the region that ARE where the threat lives are not named; with no threat known, the general words
  const mixed = scenes.map((s, i) => (i >= 3 ? { ...s, where: NINE } : s));
  const r2 = [{ rule: "R2" as const, shots: [0, 1, 2, 3, 4], why: "not seen" }];
  assert.ok(heldAsk({ idea: NURSE, figure: "the old patient in bed nine", two: ["VALENTINA", "JAMAL"], scenes: mixed, faults: r2, threat: [NINE] }).ask.includes("And no line in shots 1, 2, 3 POINTS"));
  assert.ok(heldAsk({ idea: NURSE, figure: "the old patient in bed nine", two: ["VALENTINA", "JAMAL"], scenes, faults: r2 }).ask.includes("POINTS — \"that corner\", \"behind you\", \"that door\", \"in here\", \"down here\", \"that's her corner\" — at what is not in its own picture"));
  assert.ok(!heldAsk({ idea: NURSE, figure: "the old patient in bed nine", two: ["VALENTINA", "JAMAL"], scenes: scenes.map((s) => ({ ...s, where: NINE })), faults: r2, threat: [NINE] }).ask.includes("POINTS —"), "all of them there: nothing to say");
  // (round 6c: …and a film that is not horror is called what it is — `genre`)
  assert.ok(writer.includes("const asked = heldAsk({ idea: topic, figure: heldAs, entry, two, scenes: list, faults, place, none, threat, ...(genre === undefined ? {} : { genre }) });"));
});

/* ───────── a moved last scene, said from inside ───────── */

test("placeSaidHere `now`: a line that looked toward the place the scene is moved INTO is said from inside it", () => {
  assert.equal(placeSaidHere("Back at the station they realise what she was staring at, and look toward room nine.", STATION, NINE), "Here they realise what she was staring at, and look around them, here.");
  assert.equal(placeSaidHere("They run back to room nine and find the bed empty.", STATION, NINE), "They run here and find the bed empty.");
  assert.equal(placeSaidHere("She stares at room nine's door.", STATION, NINE), "She stares at room nine's door.", "a thing OF the place is left as it is");
  assert.equal(placeSaidHere("The bed is empty; a note lies under the pillow.", STATION, NINE), "The bed is empty; a note lies under the pillow.");
  assert.equal(placeSaidHere("Back at the station they wait.", STATION), "Here they wait.", "no `now`: as before");
  const plan: FilmPlan = { title: "t", musicMood: "m", cast: ["VALENTINA, a nurse", "JAMAL, a nurse"], places: [STATION, NINE], parts: [{ where: STATION, what: "a." }, { where: NINE, what: "b." }, { where: STATION, what: "Back at the station they realise what she was staring at, and look toward room nine." }] };
  const moved = endsMoved(plan, NINE);
  assert.ok(moved.parts[2].what.endsWith("look around them, here.") && !/toward room nine/.test(moved.parts[2].what));
});

/* ───────── somebody the idea has only as dead ───────── */

test("planFigureHeld: the late grandmother is no figure unless the plan's ending shows her — the patient, the listener and a ghost stay", () => {
  assert.equal(deadOnlyInIdea(SISTERS, "THE GRANDMOTHER"), true);
  assert.equal(deadOnlyInIdea(NURSE, "the old patient in bed nine"), false);
  assert.equal(deadOnlyInIdea(RADIO, "THE LISTENER"), false);
  assert.equal(deadOnlyInIdea("Two brothers hear their late mother's voice on the old answering machine", "THE MOTHER"), false, "heard: a figure");
  assert.equal(deadOnlyInIdea("The ghost of their late father walks the upstairs hall every night", "THE FATHER"), false, "haunting: a figure");
  assert.equal(deadOnlyInIdea(SISTERS, "THE NEIGHBOUR"), false, "not in the idea at all: as before");
  const plan = (last: string, third: string): FilmPlan => ({ title: "t", musicMood: "m", cast: ["VALENTINA, filler look", "MEI, filler look", third], places: ["the kitchen", "the upstairs hallway"], parts: [{ where: "the kitchen", what: "a." }, { where: "the upstairs hallway", what: "b." }, { where: "the upstairs hallway", what: last }] });
  const GRAN = "THE GRANDMOTHER, a small woman in her eighties in a grey cardigan";
  const dropped = planFigureHeld(plan("They tear the paper away; the door opens on a dark narrow room.", GRAN), { chosen: ["VALENTINA", "MEI"], idea: SISTERS });
  assert.equal(dropped.dropped, GRAN);
  assert.deepEqual(dropped.plan.cast, ["VALENTINA, filler look", "MEI, filler look"]);
  // her photo in the last scene is not her
  assert.equal(planFigureHeld(plan("The door opens on a dark room with THE GRANDMOTHER's photo on the wall.", GRAN), { chosen: ["VALENTINA", "MEI"], idea: SISTERS }).dropped, GRAN);
  // the plan's own ending shows her: she stays the figure (FIGURE_PLAN)
  const kept = planFigureHeld(plan("The door opens, and THE GRANDMOTHER stands in the far corner, small and still.", GRAN), { chosen: ["VALENTINA", "MEI"], idea: SISTERS });
  assert.equal(kept.dropped, "");
  assert.equal(kept.plan.cast.length, 3);
  // the nurse film's patient is seen from the start: always kept
  assert.ok(figureFromStart(NURSE, "the old patient in bed nine", PATIENT));
  const nurse: FilmPlan = { title: "t", musicMood: "m", cast: ["VALENTINA, filler look", "JAMAL, filler look", PATIENT], places: [STATION, NINE], parts: [{ where: STATION, what: "a." }, { where: NINE, what: "b." }, { where: NINE, what: "c." }] };
  assert.equal(planFigureHeld(nurse, { chosen: ["VALENTINA", "JAMAL"], idea: NURSE }).dropped, "");
  // wired before the parts are written, with the grammar only
  const at = writer.indexOf("const held = planFigureHeld(plan, { chosen: castChosen.map((c) => c.name), idea: topic });");
  assert.ok(at > 0 && at < writer.indexOf("const planned: FilmPlan = plan;"));
  assert.ok(writer.slice(at - 200, at).includes("if (acted && tmpl.key === \"horror\" && grammar.restraint && grammar.beats && !actedThreat) {"));
});

/* ───────── a short horror film opens in the trouble ───────── */

test("a SHORT horror film is not told 'A hold MAY be the FIRST shot' — a longer film still is", () => {
  assert.ok(GRAMMAR_BEATS.includes(HOLD_MAY_OPEN) && !GRAMMAR_BEATS_SHORT_HORROR.includes(HOLD_MAY_OPEN));
  assert.ok(GRAMMAR_BEATS_SHORT_HORROR.includes("\"beat\": \"hold\" — the two in the place, held") && GRAMMAR_BEATS_SHORT_HORROR.includes("Give \"secs\": 6 to 12.\n"));
  const brief = `Write it.\n• CAPTION — ${LINE_IN_EVERY_SHOT_BUT_THE_LAST}\n${CAMERA_IS_DEALT}\n${ONE_TAKE}\n${TWO_ALWAYS}\nAlso give musicMood.\n`;
  const four = grammarBrief(brief, { horror: true, ends: true, beats: true, restraint: true, button: true, shots: 4 });
  assert.ok(!four.includes("A hold MAY be the FIRST shot") && four.includes(GRAMMAR_BEATS_SHORT_HORROR));
  assert.ok(grammarBrief(brief, { horror: true, ends: true, beats: true, restraint: true, button: true, shots: 8 }).includes("A hold MAY be the FIRST shot"));
});

/* ───────── ACTED_GRAMMAR=off: none of it ───────── */

test("with nothing to say, nothing is added (the review block is empty with the grammar off)", () => {
  const b = "Write it.\nAlso give musicMood.\nSAFETY.";
  assert.equal(withReview(b, ""), b);
  assert.equal(planEndsHere(b, null), b);
});
