/* THE OVERFIT AUDIT, 2026-12-06 — §4.3 to §4.7 (HANDOFF/plans/OVERFIT-AUDIT.md). The owner: "There can be grins in horror movies
 * homie" · "a patient back in bed is extremely specific yo, we plan to have millions of films made with all realms of generations
 * and requests". Rules and writer examples copied from ONE test story (two night nurses, bed nine) into every genre were made
 * general: the nurse film's examples swapped for any story's, its night clock read around the idea's own time, its seats, eyes,
 * sounds, clothes, sightings and returns read for every place — and the shot gate's misreads mended. Each case here is a film
 * the old rule got wrong. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  FELT_BEFORE_SEEN, FIGURE_ONE_NAME, FIGURE_PLAN, GRAMMAR_BEATS, HORROR_RHYTHM, LINE_NEVER_DENIES, NAMES_SPOKEN_WHOLE, OWN_FIGURE, SILENT_BY_BEATS, SILENT_IS_SILENT,
  SOLO_PLACE_RULE, SOLO_PLAN, TRUE_TO_THE_IDEA, arrivalOut, clockAtTurn, deliverLine, hoursAgree, ideaInThisScene, ideaTime, inwardFixture, listenerAlive, listenerBusy,
  namesHeld, nightKey, soloRunOwn, soundRule, storyKey, voiceSentence,
} from "../app/lib/acted-grammar.ts";
import { READ_ON_DIGITAL, SOUND_OFF_SHORT, exitFaults, feelingOf, horrorFace, insertPicture, insertRests, mouthBusy, reviewBrief, soloRunPicture } from "../app/lib/acted-grammar.ts";
import {
  DRESSED_FOR_STORY, DRESSED_FOR_WORLD, DRAWN_CAMERA_LEAD, EVENT_IDEAS_DARK, KEEP_TWO, RETURN_LEAVES, STANDS_NOTE, actLead, castAgeProblem, clipMoves, eventIdeas, figureDoes,
  figureHeldUntil, heardIn, heardIsCue, lookTarget, plainSleeves, postureNote, revealSaidNear, sightPlaceNote, sightingClip, stagedTwoShot,
} from "../app/lib/acted-staging.ts";
import { GLOW_SAID, glowAllowed } from "../app/lib/acted-staging.ts";
import { anchorMoving } from "../app/lib/acted-picture.ts";
import { RETURN_REAL, RETURN_REAL_PLAIN, figureByLook, namesVoicedSound, returnStatePicture, sightSeenAsk } from "../app/lib/acted-picture.ts";
import { brightnessJumps } from "../app/lib/film-finish.ts";
import { TAIL_KEEP, planFromWords } from "../app/lib/clip-trim.ts";
import { figureLeavesWide } from "../app/lib/shot-sheet.ts";
import { sameSeedFault, stateFault } from "../app/lib/shot-gate.ts";
import { seedBuild } from "../app/lib/film-seeds.ts";
import { ONE_PLACE_KEPT, planBrief, scriptParts } from "../app/lib/film-length.ts";
import { LINE_WORDS_SHORT, linesTooShort } from "../app/lib/dialogue-fit.ts";

const NURSE = /\b(?:patient|bed nine|bed rail|hospital|ward|nurse|pillow|sheets?)\b/i;

test("§4.3 · the writer's examples are any story's: no patient, no bed nine, no ward, no pillow", () => {
  for (const [name, s] of Object.entries({ GRAMMAR_BEATS, SILENT_IS_SILENT, FELT_BEFORE_SEEN, TRUE_TO_THE_IDEA, HORROR_RHYTHM, OWN_FIGURE, FIGURE_PLAN, SOLO_PLACE_RULE, SOLO_PLAN, LINE_NEVER_DENIES, FIGURE_ONE_NAME })) {
    assert.ok(!NURSE.test(s), `${name}: ${(NURSE.exec(s) || [""])[0]}`);
  }
  assert.ok(GRAMMAR_BEATS.includes("a set of keys on a table, a cup gone cold, a note in a hand, a door handle, a coat left on a chair"));
  assert.ok(OWN_FIGURE.includes("the man who never leaves the lighthouse") && OWN_FIGURE.includes("a night watchman wears his uniform"));
  // a comedy's events are never "a figure of speech"-guarded, nor shown a bed found empty
  assert.ok(ideaInThisScene(true).includes("never only talked about") && ideaInThisScene(true).includes("the cake that falls; the call that finally comes") && !/bed/.test(ideaInThisScene(true)));
  assert.ok(ideaInThisScene(false).includes("never as a figure of speech") && ideaInThisScene(false).includes("a room found empty") && !/bed found empty/.test(ideaInThisScene(false)));
  // a number is the idea's own: a cabin is never "bed six"
  assert.ok(hoursAgree("Two friends rent cabin six by the lake. Someone knocks at midnight.").includes("(\"cabin six\", never \"six o'clock\")"));
  assert.ok(!hoursAgree("Two friends rent cabin six by the lake.").includes("bed six"));
});

test("§4.4 · a comedy with the beats is pointed at them — never 'both still in the picture … never the first shot'", () => {
  assert.ok(SILENT_BY_BEATS.includes("one of the special BEATS") && !/never the first shot/.test(SILENT_BY_BEATS));
});

test("§4.4 · a long name may be said TO its owner once — never as the line's last word, never twice", () => {
  assert.ok(NAMES_SPOKEN_WHOLE.includes("may be said TO the person once, never as the last word of a line"));
  const r = namesHeld([
    { caption: "MEI: Alexander, the cake is on fire." },
    { caption: "MEI: Alexander, help me with this." },
    { caption: "MEI: Pass me the towel, Alexander." },
  ], ["ALEXANDER", "MEI"], { genders: { ALEXANDER: "m", MEI: "f" } });
  assert.deepEqual(r.scenes.map((s) => s.caption), ["MEI: Alexander, the cake is on fire.", "MEI: Help me with this.", "MEI: Pass me the towel."]);
});

test("§4.4 · the clock check reads around the idea's own time: 'dinner at six' and a 5:45 clock", () => {
  const t = ideaTime("Mei and Omar race to get dinner on the table at six o'clock before his parents arrive.")!;
  assert.ok(t && nightKey(t) === -360);
  assert.ok(storyKey({ h: 5, m: 45 }, t) < nightKey(t), "5:45 is BEFORE six");
  assert.ok(storyKey({ h: 6, m: 15 }, t) > nightKey(t), "6:15 is after it");
  // a night idea keeps nightKey, byte for byte
  const night = ideaTime("At 2:30 one nurse finds her bed empty")!;
  for (const x of [{ h: 9, m: 0 }, { h: 3, m: 0 }, { h: 12, m: 0 }, { h: 5, m: 59 }]) assert.equal(storyKey(x, night), nightKey(x));
  // a 5:45 clock four shots before the turn is left as it is — it was "mended" to 5:59
  const scenes = [{ beat: "insert", thing: "the kitchen wall clock", reads: "5:45" }, { caption: "MEI: Go." }, { caption: "OMAR: Fine." }, { caption: "MEI: Now." }, { caption: "OMAR: It's six, they're here." }];
  const r = clockAtTurn(scenes, { idea: "Mei and Omar race to get dinner on the table at six o'clock.", turn: 4, env: { ACTED_CLOCK_STORY: "off" } });
  assert.deepEqual(r.changed, []);
  assert.equal(r.scenes[0].reads, "5:45");
});

test("§4.4 · the dark example events are dealt only to a genre that frightens", () => {
  for (let k = 0; k < 40; k++) assert.ok(!eventIdeas(Math.random, 8, false, true).some((e) => EVENT_IDEAS_DARK.includes(e)));
  assert.ok(EVENT_IDEAS_DARK.includes("a floorboard levered up") && EVENT_IDEAS_DARK.includes("a torch beam swung across a wall"));
});

test("§4.4 · ages the idea gives stand: a 70-year-old and her 19-year-old sister are never 'mended'", () => {
  const cast = ["RUTH, a woman in her seventies, silver bob", "LILY, a woman in her late teens, ponytail"];
  assert.ok(castAgeProblem({ idea: "Two sisters, Ruth and Lily, share a flat.", cast }), "no ages in the idea: the gap is read as before");
  assert.equal(castAgeProblem({ idea: "Two sisters, Ruth, 70, and Lily, 19, share a flat — a 70-year-old and a 19-year-old.", cast }), null);
});

test("§4.4 · a long film's plan: at most its places, and an idea in ONE place keeps them there", () => {
  const nine = planBrief("acted", { sizes: scriptParts("acted", 52), ending: "on what the two SEE" });
  assert.ok(nine.includes("at most 5 PLACES") && nine.includes(ONE_PLACE_KEPT));
  // (planEndsHere lays a horror plan's ending over the sentence before it: kept word for word)
  assert.ok(nine.includes("The film comes BACK to a place it has been at least once (people go home; they return to where it happened) — and two scenes in a row are never in the same place."));
});

test("§4.4 · short lines: only under SIX words go back; a heard short line's dead tail is cut", () => {
  assert.equal(LINE_WORDS_SHORT, 6);
  assert.deepEqual(linesTooShort(["MEI: I know.", "OMAR: Then why did you say yes?"]), [0]);
  const quiet = [{ start: 0, end: 0.5 }, { start: 1.3, end: null }];
  const plan = planFromWords([{ start: 0.5, end: 0.8 }, { start: 0.85, end: 1.3 }], quiet, 5, { chained: false });
  assert.ok(plan && Math.abs(plan.endAt - (1.3 + TAIL_KEEP)) < 1e-6, `${plan?.endAt}`);
});

test("§4.5 · seats: a café scene is never told 'nothing here to sit on', a table's two are never stood up", () => {
  assert.ok(!STANDS_NOTE.includes("nothing here to sit on"));
  assert.equal(postureNote({ staging: "across", where: "a busy café", scene: "MEI and OMAR sit at a table by the window." }), "");
  const pic = (setting: string, act: string): string => stagedTwoShot({ staging: "apart", setting, personA: "Mei", personB: "Omar", act, consistency: "", comp: "wide composition" });
  assert.ok(!pic("a pavement café in Paris", "Mei and Omar share a table outside.").includes("no table, booth or chairs"));
  assert.ok(pic("a quiet street at night", "Mei and Omar walk along.").includes("no table, booth or chairs on a street"));
});

test("§4.5 · eyes and movement: a window only placing them is no target; a seated pair is never sat down again; the listener's hands at work", () => {
  assert.equal(lookTarget("Mei and Omar sit at a table by the window, sharing a cake."), "");
  assert.equal(lookTarget("Three slow knocks thud against the window glass."), "the window");
  assert.ok(actLead("Mei and Omar sit on a bench.").includes("as they already are (nobody sits down or stands up again)"));
  assert.ok(actLead("Omar sits down on the bench.").startsWith("From the FIRST frame, real body motion:"));
  assert.ok(actLead("Mei sits on the bench and hands Omar the cup.").startsWith("From the FIRST frame, real body motion:"));
  assert.ok(!KEEP_TWO.includes("as they stand now"));
  assert.equal(listenerAlive("OMAR", "MEI"), "OMAR listens ALIVE — breathing, a shift of weight, eyes on MEI — never frozen.");
  assert.ok(listenerBusy("OMAR keeps chopping onions as MEI talks.", "OMAR") && !listenerBusy("MEI keeps chopping onions as OMAR talks.", "OMAR"));
  assert.ok(listenerAlive("OMAR", "MEI", true).includes("eyes on what their hands are doing"));
});

test("§4.5 · alone pictures: her own cup stays; she never stands 'at the side of her phone'; a laugh is no arrival", () => {
  assert.deepEqual(soloRunOwn({ masterWords: "Mei holds a mug of tea while Omar laughs.", moment: "Mei waits at the café table.", absent: "OMAR", env: {} }).gone, []);
  assert.deepEqual(soloRunOwn({ masterWords: "Omar holds the map up while Mei watches.", moment: "Mei waits at the café table.", absent: "OMAR", env: {} }).gone, ["the map"]);
  assert.equal(inwardFixture("Mei stares at her phone."), "");
  assert.equal(inwardFixture("Mei stares at the empty bed."), "the bed");
  assert.equal(arrivalOut("Mei bursts into laughter at the table."), "Mei bursts into laughter at the table.");
  assert.notEqual(arrivalOut("Mei bursts into the kitchen, out of breath."), "Mei bursts into the kitchen, out of breath.");
});

test("§4.5 · sound and voice: a wedding's music, deadpan said flat, a 25-year-old's young voice, a cheer heard", () => {
  const steady = "The ONLY audio is the spoken voice and faint room tone — no music or sound effects.";
  assert.ok(!soundRule(steady, { words: ["a wedding reception, a band playing music"] }).includes("music"));
  assert.ok(soundRule(steady, { words: ["a quiet kitchen"] }).includes("music"));
  assert.equal(deliverLine("deadpan"), "Deliver it deadpan — that emotion in the VOICE.");
  assert.ok(deliverLine("warmly").includes("never flat or monotone"));
  assert.ok(voiceSentence({ name: "MEI", gender: "f", desc: "a 25-year-old in an old denim jacket" }).includes("in her twenties"));
  assert.ok(voiceSentence({ name: "ROSE", gender: "f", desc: "an old woman with a cane" }).includes("in her seventies"));
  for (const v of ["The crowd cheers.", "Pip yawns.", "He grunts, lifting the box."]) assert.ok(namesVoicedSound(v, { wordless: true }), v);
  // a romance's music drifting is the place's air — a knock still opens on its sound
  assert.equal(heardIn("Soft music drifts from the kitchen as Mei and Omar dance.", ["MEI", "OMAR"], { cueOnly: true }), null);
  assert.ok(heardIsCue("three knocks at the door") && !heardIsCue("soft music drifts from the kitchen"));
});

test("§4.5 · clothes: a jacket is a layer, a polo neck is no polo shirt, a head covering of their own stays", () => {
  assert.ok(!plainSleeves("a grey t-shirt under a denim jacket").includes("nothing worn under the top"));
  assert.ok(!plainSleeves("a black polo neck sweater").includes("short-sleeved"));
  assert.ok(plainSleeves("a navy polo shirt").includes("short-sleeved"));
  for (const d of [DRESSED_FOR_WORLD, DRESSED_FOR_STORY]) assert.ok(d.includes("a hijab, a turban, a headscarf"));
});

test("§4.5 · sightings: a comedy's room beyond is never dim; 'lying down', not 'in a bed'; a far figure that rocks is never frozen", () => {
  const plain = sightPlaceNote({ moment: "Through the open door, Mei sees her son asleep on the sofa.", room: "the living room", plain: true });
  assert.ok(plain.includes("in its own light") && !plain.includes("dim, never brighter"));
  assert.ok(sightPlaceNote({ moment: "Through the open door, they see her.", room: "room nine" }).includes("dim, never brighter than here"));
  assert.ok(sightSeenAsk("lying").includes("LYING down"));
  assert.ok(figureDoes("THE OLD MAN rocks slowly in his chair.", "THE OLD MAN") && !figureDoes("THE OLD MAN sits, his head tilted.", "THE OLD MAN"));
  assert.ok(!sightingClip("THE OLD MAN rocks slowly in his chair.", "THE OLD MAN", false, false, true).includes("does not move at all"));
  assert.equal(figureHeldUntil({ visuals: ["THE GIRL sits by the window.", "THE GIRL waves at them."], places: ["a", "a"], figure: "THE GIRL", from: 0 }), 1);
  assert.ok(revealSaidNear("It is right behind her.") && !revealSaidNear("It stands at the far end of the hall."));
  // (the review: a bare "behind them" is no close reveal — "Nine, She Never Sleeps" stood its figure right behind the two)
  for (const w of ["Far down the corridor behind them, the pale woman stands in the dark doorway.", "Behind them, at the far end of the hall, the old man stands in the shadows."]) assert.equal(revealSaidNear(w), false, w);
  assert.ok(revealSaidNear("Just behind them, the pale woman leans in.") && revealSaidNear("A cold hand rests at her neck."));
});

test("§4.5 · returning: somebody who storms out has left; a neighbour is named by a look; a comedy is never told 'the living and the dead'", () => {
  assert.ok(RETURN_LEAVES.test("storms out") && RETURN_LEAVES.test("has already left") && !RETURN_LEAVES.test("walks out of the dark"));
  assert.equal(figureByLook("the neighbour in a green raincoat, tall and stooped"), "the neighbour in the green raincoat");
  const ask = returnStatePicture({ from: "place", bed: false, gone: "the neighbour in the green raincoat", moment: "Mei looks at the empty chair." });
  assert.ok(ask.includes(RETURN_REAL_PLAIN) && !ask.includes(RETURN_REAL));
  assert.ok(returnStatePicture({ from: "place", bed: false, gone: "the neighbour", horror: true }).includes(RETURN_REAL));
});

test("§4.5 · cuts and pauses: a gliding anime take keeps its pauses; a bright scene's pause is cut", () => {
  assert.ok(clipMoves(`x ${DRAWN_CAMERA_LEAD}. y`));
  assert.equal(brightnessJumps(180, 185), false, "5 Y at 180 is under 4%");
  assert.equal(brightnessJumps(64.6, 69.1), true, "the eighth film's jump, as before");
});

test("§4.6 · the gate's misreads: 'turns left', falling leaves, a step off the kerb toward them; somebody coming back in", () => {
  for (const w of ["THE STRANGER turns left.", "THE STRANGER watches the falling leaves.", "THE STRANGER steps off the curb toward them."]) assert.equal(figureLeavesWide(w, "THE STRANGER"), false, w);
  assert.equal(figureLeavesWide("THE STRANGER walks out the door.", "THE STRANGER"), true);
  const want = { place: "kitchen", who: "here" as const, bed: null };
  assert.equal(stateFault({ place: "kitchen", who: "none", bed: null }, want), false);
  assert.equal(sameSeedFault({ md5Same: true, earlier: { place: "kitchen", who: "none", bed: null }, want }), false);
  assert.equal(stateFault({ place: "kitchen", who: "none", bed: null }, { place: "kitchen", who: "in_bed", bed: "occupied" }), true, "a real STATE fault still is one");
});

/* ═════ THE AUDIT'S REVIEW (2026-12-06) — what the first pass left nurse-shaped, or broke for horror ═════
 * The owner: "There can be grins in horror movies homie" · "a patient back in bed is extremely specific yo, we plan to have
 * millions of films made with all realms of generations and requests". */

test("review §4.2 · a frightened feeling never smiles through the audit's added words; a horror 'stunned' line keeps its held face", () => {
  for (const f of ["terrified but hopeful", "scared, loving", "afraid, grateful he came"]) assert.equal(feelingOf({ feel: f }).smile, false, f);
  for (const f of ["excited", "joyful", "in love", "giddy, triumphant", "stunned, overjoyed"]) assert.equal(feelingOf({ feel: f }).smile, true, f);
  for (const f of ["stunned, staring", "shocked"]) assert.ok(horrorFace({ name: "MEI", feel: feelingOf({ feel: f }), env: {} }).includes("The brows stay drawn together"), f);
  assert.equal(horrorFace({ name: "MEI", feel: feelingOf({ feel: "terrified but hopeful" }), env: {} }).includes("The brows stay drawn together"), true);
});

test("review §4.2 · biting a lip is no busy mouth; 'jumpy' and a startle are no whole body moving", () => {
  assert.equal(mouthBusy("MEI bites her lip and stares at the door."), false);
  assert.equal(mouthBusy("MEI bites her lower lip."), false);
  assert.ok(mouthBusy("OMAR bites into the apple.") && mouthBusy("MEI bites the sandwich.") && mouthBusy("MEI chews slowly."));
  for (const w of ["JAMAL, jumpy, glances down the corridor.", "MEI jumps as the door slams.", "OMAR jumps at the sound."]) assert.equal(anchorMoving(w), false, w);
  for (const w of ["OMAR jumps the fence.", "They leap across the gap.", "MEI jumped down from the wall."]) assert.equal(anchorMoving(w), true, w);
});

test("review §4.5 · 'café' is read: its voices, its outdoor tables, leaving it", () => {
  const steady = "The ONLY audio is the spoken voice and faint room tone — no music or sound effects.";
  for (const w of ["a corner café", "a busy diner at lunch", "a bustling market square"]) assert.ok(!soundRule(steady, { words: [w] }).includes("crowd"), w);
  assert.ok(soundRule(steady, { words: ["a quiet kitchen"] }).includes("crowd"));
  const pic = (setting: string, act: string): string => stagedTwoShot({ staging: "apart", setting, personA: "Mei", personB: "Omar", act, consistency: "", comp: "wide composition" });
  assert.ok(!pic("a pavement café outside on the street", "Mei and Omar talk.").includes("no table, booth or chairs"));
  assert.ok(RETURN_LEAVES.test("Then she left the café.") && RETURN_LEAVES.test("Then she left the cafe."));
});

test("review §4.3 · the last nurse examples: no bed in a short film's WHAT IS WRONG, an insert's surface, an alone picture; no corridor in the exit ask", () => {
  const short = reviewBrief({ beats: true, horror: false, shots: 4 });
  assert.ok(short.includes(SOUND_OFF_SHORT) && !/empty bed/.test(SOUND_OFF_SHORT));
  assert.ok(!/\b(?:bed|sheet)\b/.test(insertRests(false)) && insertRests(false).includes("a note lies on the desk or the table"));
  assert.ok(!/\bbed\b/.test(soloRunPicture({ name: "MEI", absent: "OMAR", gone: ["the map"] })));
  assert.ok(!READ_ON_DIGITAL.includes("2:30") && READ_ON_DIGITAL.includes("(11:58, then 12:04)"));
  // (the exit ask — exitFaults — in its own source: any story's way out)
  const src = fs.readFileSync(new URL("../app/lib/acted-grammar.ts", import.meta.url), "utf8");
  assert.ok(typeof exitFaults === "function" && src.includes("go out (through the door, off down the street, hurrying off to do what the story sends") && !src.includes("off down the corridor, hurrying off"));
});

test("review §4.5 · a Fantasy or Sci-Fi picture that names a glow is never told 'nothing glows' — the same words as the clip's", () => {
  const plain = insertPicture({ thing: "the amulet on the table", where: "the tower" });
  assert.ok(plain.includes("nothing glows that is not a light"));
  assert.ok(!insertPicture({ thing: "the glowing amulet on the table", where: "the tower", glow: true }).includes("nothing glows"));
  assert.ok(glowAllowed("fantasy", "the glowing amulet") && glowAllowed("scifi", "the hologram") && !glowAllowed("horror", "the glowing amulet") && !glowAllowed("comedy", "neon signs"));
  // (the clip's own list and the pictures' are the same words)
  const eng = fs.readFileSync(new URL("../app/lib/film-dialogue.server.ts", import.meta.url), "utf8");
  assert.ok(eng.includes(`const glowSaid = /${GLOW_SAID.source}/i.test(`), "film-dialogue.server.ts → glowSaid is GLOW_SAID word for word");
});

test("§4.7 · a switch no place picture reads never stales a board", () => {
  const c = { RENDER_GIT_COMMIT: "abc123" };
  assert.equal(seedBuild({ ...c, ACTED_TAKE_LOOK: "on", ACTED_BREATH: "off", STORY_POSTER: "off" }), seedBuild(c));
  assert.notEqual(seedBuild({ ...c, ACTED_STAGING: "off" }), seedBuild(c));
});
