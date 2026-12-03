/* ROUND 11 — THE REPAIR (2026-12-02): the engine review's findings on NOTE, CALLED, the place's CLOCK and the POSTER, each
 * reproduced here from the review's own probes (scratchpad round11/review-engine: probe-edges, probe-note-speaker, probe-clock,
 * probe-clock-redraw) and held.
 *   NOTE   — a find is a verb that GOVERNS the note ("jots a quick note", "opens the envelope and spreads the photographs", "the
 *            letter carved into the cellar door" are none); a note taken away "it" ("folds it and pockets it") is meant so; a read
 *            with its subject dropped ("Says she was…") or told as what it asks ("She wants us to…") reads it; and the line asked
 *            is one whose speaker HAS the note — never the one who has only just come in, never a shot CALLED asks.
 *   CALLED — a call the film SHOWED holds: a number dialled, a text typed and sent, a cell that buzzes, an alarm that blares.
 *   CLOCK  — a clock is the place's where its first insert is set (room nine is never told the station's clock); its reading
 *            only when every insert of it agrees; the forbidding words first, so a cut keeps them.
 *   POSTER — off unless =on; only the billed people; only a calm head the film already made; all of them or none.
 * Pure: nothing is drawn, nothing is read but this checkout's own source. Test names and people: the roster's (VALENTINA,
 * JAMAL, MEI, OMAR); the places and lines are the review's. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { calledFaults, heldAsk, noteFaults, placeClockNote, saysWhatItSays } from "../app/lib/acted-grammar.ts";
import { MOMENT_STAGED, STANDS_ANCHOR, placeMoment } from "../app/lib/acted-picture.ts";

type Scene = { visual: string; caption?: string; where?: string; beat?: string; thing?: string; reads?: string; solo?: string; button?: string };
const WARD = "a quiet hospital ward corridor at night";
const NINE = "room nine, a dim patient room at night";
const STUDY = "a dim study at night, a green-shaded desk lamp";
const PAIR = ["VALENTINA", "JAMAL"];
const both = (sc: Scene[], o: { plain?: boolean; people?: string[] } = {}) => [...noteFaults(sc, { people: o.people ?? PAIR, plain: o.plain ?? false }), ...calledFaults(sc, { people: o.people ?? PAIR, plain: o.plain ?? false })].map((f) => `${f.rule}@${f.shots.map((i) => i + 1).join("+")}`);
const root = process.cwd();
const read = (...p: string[]) => fs.readFileSync(path.join(root, ...p), "utf8").replace(/\r\n/g, "\n");

/* ═════════ NOTE · the review's false finds ═════════ */

test("NOTE · a note WRITTEN, an envelope of photographs, a letter carved in a door: none is a note the film finds", () => {
  assert.deepEqual(both([
    { visual: "Valentina opens the patient's chart and jots a quick note beside the 2 a.m. entry.", caption: "VALENTINA: Bed nine refused her water again. Third night running.", where: WARD, beat: "two" },
    { visual: "Jamal leans on the counter, watching the corridor.", caption: "JAMAL: She refuses everything after midnight. Every single thing.", where: WARD, beat: "two" },
    { visual: "Valentina walks toward room nine, flashlight low.", caption: "VALENTINA: I'll check on her anyway. Somebody has to.", where: WARD, beat: "two" },
    { visual: "In the dark corner of room nine the old patient stands facing the wall.", where: NINE },
  ]), []);
  assert.deepEqual(both([
    { visual: "Mei opens the envelope and spreads the photographs across the desk.", caption: "MEI: Every one of these is the same window. Taken from inside.", where: STUDY, beat: "two" },
    { visual: "Omar picks up one photograph and turns it to the lamp.", caption: "OMAR: That's this room. That's us, sitting here.", where: STUDY, beat: "two" },
    { visual: "Behind them, the curtain moves.", where: STUDY },
  ], { people: ["MEI", "OMAR"] }), []);
  assert.deepEqual(both([
    { visual: "Omar traces the letter carved into the cellar door with one finger.", caption: "OMAR: An M. Somebody carved an M here, a long time ago.", where: "a cellar stairway", beat: "two" },
    { visual: "Mei holds the lamp higher.", caption: "MEI: My grandmother's name started with an M.", where: "a cellar stairway", beat: "two" },
    { visual: "The cellar door creaks open by itself.", where: "a cellar stairway" },
  ], { people: ["MEI", "OMAR"] }), []);
  // (…but an envelope with WRITING, and a note found a few words after its verb, still are — and Omar never had it, so the
  //  finder's own line is the one asked)
  assert.deepEqual(both([
    { visual: "Mei lifts the pillow, revealing an envelope addressed in shaky handwriting.", caption: "MEI: This was under her pillow the whole time.", where: NINE, beat: "two" },
    { visual: "Omar steps closer to the bed.", caption: "OMAR: Then she wanted somebody to find it.", where: NINE, beat: "two" },
    { visual: "In the dark corner the old patient stands facing the wall.", where: NINE },
  ], { people: ["MEI", "OMAR"] }), ["NOTE@1"]);
});

test("NOTE · read with its subject dropped, or told as what it asks — and a letter taken away 'it' — is never asked", () => {
  for (const yes of ["VALENTINA: Says she was never alone in this room. Not one night.", "VALENTINA: She left us a note. She wants us to stop checking the corner.", "JAMAL: She's telling us to leave the corner alone."]) assert.ok(saysWhatItSays(yes), yes);
  for (const no of ["JAMAL: Says who?", "VALENTINA: What does it say? Read it, I can't just stand here guessing."]) assert.ok(!saysWhatItSays(no), no);
  assert.deepEqual(both([
    { visual: "Valentina lifts the pillow and pulls out a folded note.", caption: "VALENTINA: There's a note under here.", where: NINE, beat: "two" },
    { visual: "Close on the folded note in her hand.", where: NINE, beat: "insert", thing: "a folded handwritten note" },
    { visual: "Valentina looks up from the note at Jamal.", caption: "VALENTINA: Says she was never alone in this room. Not one night.", where: NINE, beat: "two" },
    { visual: "Jamal steps back toward the door.", caption: "JAMAL: We are leaving. Right now. Both of us.", where: NINE, beat: "two" },
    { visual: "In the dark corner the old patient stands facing the wall.", where: NINE },
  ]), []);
  for (const away of ["Omar reads the letter, goes pale, folds it and pockets it.", "Omar reads the letter twice, then slips it inside his jacket.", "Omar reads the letter, then holds it to the lamp's flame until it burns."]) {
    assert.deepEqual(both([
      { visual: "Mei hands Omar an envelope addressed in her late father's hand.", caption: "MEI: It came this morning. Three years after the funeral.", where: STUDY, beat: "two" },
      { visual: away, caption: "OMAR: You never saw this. Do you understand me? Never.", where: STUDY, beat: "two" },
      { visual: "Mei stares at Omar across the desk.", caption: "MEI: What did he write, Omar? What did my father write?", where: STUDY, beat: "two" },
      { visual: "Omar turns off the lamp.", caption: "OMAR: Go home, Mei. Lock your door tonight.", where: STUDY, beat: "two" },
    ], { plain: true, people: ["MEI", "OMAR"] }), [], away);
  }
});

test("NOTE · the line asked is one whose speaker HAS the note — never one who has only just come in, never CALLED's shot", () => {
  // the review's probe-note-speaker: the live film with its shot 9 wordless — NOTE asked JAMAL's shot 8 (he has just hurried in,
  // and CALLED asks it too); now it asks VALENTINA's shot 9, where she holds the note out to him
  const S: Scene[] = [
    { visual: "Valentina and Jamal sit at the nurses' station, Jamal slowly stamping a chart while the ward hums around them.", where: WARD, beat: "hold" },
    { visual: "Valentina pushes a clipboard aside.", caption: "VALENTINA: She stares into that same dark spot every single night, same hour, never moving.", where: WARD, beat: "two" },
    { visual: "Jamal leans back, folding his arms.", caption: "JAMAL: Creeps me out worse than anything else on this whole ward, I'm telling you.", where: WARD, beat: "over" },
    { visual: "Valentina steps alone into room nine and finds the bed flat and empty beneath the blanket.", caption: "VALENTINA: Okay. Okay, she can't have gone far, she can barely sit up on her own.", where: NINE, solo: "VALENTINA" },
    { visual: "Valentina lifts the pillow and pulls a folded note out from under it, her fingers shaking.", caption: "VALENTINA: There's something under here. Why would there be anything under here for me?", where: NINE, solo: "VALENTINA" },
    { visual: "A folded note in a trembling hand, its handwriting unreadable scrawl.", where: NINE, beat: "insert", thing: "a folded note, its handwriting unreadable scrawl", solo: "VALENTINA" },
    { visual: "Valentina stands alone by the empty bed, the note shaking in her hand, staring at the dark corner.", where: NINE, solo: "VALENTINA", beat: "react" },
    { visual: "Jamal hurries into room nine and stops beside Valentina at the empty bed.", caption: "JAMAL: You called my name like something was wrong. What happened in here?", where: NINE, beat: "two" },
    { visual: "Valentina holds the note out to Jamal.", caption: "VALENTINA: Her bed is empty, and this was waiting under her pillow for me.", where: NINE, beat: "two" },
    { visual: "In the dark corner by the window, CORDELIA stands pressed into the shadow.", where: NINE, button: "blackout" },
  ];
  const f = [...noteFaults(S, { people: PAIR, plain: false }), ...calledFaults(S, { people: PAIR, plain: false })];
  assert.deepEqual(f.map((x) => [x.rule, x.shots]), [["NOTE", [8]], ["CALLED", [7]]]);
  assert.match(f[0].ask!, /REWRITE shot 9's line \(VALENTINA's\)/);
  const asked = heldAsk({ idea: "Two night-shift nurses; the old patient in bed nine stares at the dark corner; at 2:30 her bed is empty and a note is under the pillow", figure: "CORDELIA", two: PAIR, scenes: S, faults: f });
  assert.deepEqual(asked.shots, [7, 8], "two shots, one ask each");
  // a thriller: Omar reads the letter; Mei never saw it — her "What did he write?" is never asked to say what it says; Omar's is
  const T: Scene[] = [
    { visual: "Mei sets an envelope on the desk in front of Omar.", caption: "MEI: It came this morning. Three years after the funeral.", where: STUDY, beat: "two" },
    { visual: "Omar reads the letter under the lamp, his jaw tight.", caption: "OMAR: This is his handwriting. I'd know it anywhere.", where: STUDY, beat: "two" },
    { visual: "Mei stares at Omar across the desk.", caption: "MEI: What did he write, Omar? Tell me.", where: STUDY, beat: "two" },
    { visual: "Omar sets the letter face down on the desk.", caption: "OMAR: Go home, Mei. Lock your door tonight.", where: STUDY, beat: "two" },
  ];
  assert.deepEqual(noteFaults(T, { people: ["MEI", "OMAR"], plain: true }).map((x) => x.shots), [[3]]);
  // a note first seen in an INSERT, with no hands and no names, is the one the shot before it is looking at: hers is asked
  const I: Scene[] = [
    { visual: "Valentina walks into room nine with her flashlight.", caption: "VALENTINA: Bed nine, two thirty check. Let's see how you're doing.", where: NINE, solo: "VALENTINA" },
    { visual: "A folded note lies on the empty pillow.", where: NINE, beat: "insert", thing: "a folded note on the empty pillow" },
    { visual: "Valentina stares at the pillow, her flashlight shaking.", caption: "VALENTINA: Somebody left this here for me. For me.", where: NINE, solo: "VALENTINA" },
    { visual: "In the dark corner the old patient stands facing the wall.", where: NINE },
  ];
  assert.deepEqual(noteFaults(I, { people: PAIR, plain: false }).map((x) => x.shots), [[2]]);
});

/* ═════════ CALLED · calls the film SHOWED ═════════ */

test("CALLED · a number dialled, a text typed and sent, a cell that buzzes, an alarm that blares — each is a call the film made", () => {
  assert.deepEqual(both([
    { visual: "Mei and Omar part at the lobby doors.", caption: "MEI: Lock up behind me. I mean it this time.", where: "a hotel lobby at night", beat: "two" },
    { visual: "Omar, alone at the desk, dials a number and presses the phone to his ear.", where: "a hotel lobby at night", beat: "single", solo: "OMAR" },
    { visual: "Mei comes back in through the lobby doors.", caption: "MEI: You called me? I wasn't even at my car yet.", where: "a hotel lobby at night", beat: "two" },
    { visual: "Omar points at the elevator, its doors opening on nobody.", caption: "OMAR: The elevator came down by itself. Three times.", where: "a hotel lobby at night", beat: "two" },
  ], { people: ["OMAR", "MEI"] }), []);
  assert.deepEqual(both([
    { visual: "Mei and Omar part at the office door.", caption: "MEI: Lock up behind me. I mean it this time.", where: "a dark office at night", beat: "two" },
    { visual: "Omar, alone at his desk, types a text to Mei with shaking thumbs and hits send.", caption: "OMAR: Come on. Come on. Turn around.", where: "a dark office at night", beat: "single", solo: "OMAR" },
    { visual: "Mei walks back in through the office door, coat still wet from the rain.", caption: "MEI: Got your text. What's so urgent at two in the morning?", where: "a dark office at night", beat: "two" },
    { visual: "Omar turns his laptop toward her.", caption: "OMAR: Look at the camera feed. Look at who's in the lobby.", where: "a dark office at night", beat: "two" },
  ], { people: ["OMAR", "MEI"] }), []);
  assert.deepEqual(both([
    { visual: "Valentina and Jamal at the nurses' station.", caption: "JAMAL: I'll do the far rooms. You take nine.", where: WARD, beat: "two" },
    { visual: "Jamal, in the far room, feels his cell buzz in his pocket and turns for the door.", where: "a far patient room", beat: "single", solo: "JAMAL" },
    { visual: "Jamal walks into room nine.", caption: "JAMAL: You called? What's going on in here?", where: NINE, beat: "two" },
    { visual: "In the dark corner the old patient stands facing the wall.", where: NINE },
  ]), []);
  assert.deepEqual(both([
    { visual: "Valentina and Jamal at the nurses' station, charts between them.", caption: "JAMAL: I'll do the far rooms. You take nine.", where: WARD, beat: "two" },
    { visual: "Valentina alone in room nine as the bedside monitor alarm blares.", caption: "VALENTINA: No, no, no. Come on, breathe for me.", where: NINE, beat: "single", solo: "VALENTINA" },
    { visual: "Jamal runs into room nine.", caption: "JAMAL: I came as fast as I could. What's her pressure?", where: NINE, beat: "two" },
    { visual: "In the dark corner the old patient stands facing the wall.", where: NINE },
  ]), []);
  // (…and a phone's FLASHLIGHT is no call: the fault stands)
  assert.deepEqual(both([
    { visual: "Valentina and Jamal at the nurses' station.", caption: "JAMAL: I'll do the far rooms. You take nine.", where: WARD, beat: "two" },
    { visual: "Valentina alone in room nine, her phone flashlight sweeping the empty bed.", where: NINE, beat: "single", solo: "VALENTINA" },
    { visual: "Jamal walks into room nine.", caption: "JAMAL: You called? I heard you from the far rooms.", where: NINE, beat: "two" },
    { visual: "In the dark corner the old patient stands facing the wall.", where: NINE },
  ]), ["CALLED@3"]);
});

/* ═════════ CLOCK ═════════ */

test("CLOCK · a clock is the place's where its first insert is set; its reading only when every insert agrees", () => {
  // the review's round6c/repair/replay/pillow.json, cut to its clocks: the station clock at 2:25, shown again in room nine at 2:30
  const S: Scene[] = [
    { visual: "Valentina and Jamal sit at the nurses' station.", where: WARD, beat: "hold" },
    { visual: "The digital wall clock behind the nurses' station ticks forward silently.", where: WARD, beat: "insert", thing: "a digital wall clock behind the nurses station", reads: "2:25" },
    { visual: "Valentina walks alone down the corridor, pushing open the door marked nine.", where: NINE, solo: "VALENTINA" },
    { visual: "A digital wall clock behind the nurses station, its red digits changed since last shown.", where: NINE, beat: "insert", thing: "a digital wall clock behind the nurses station", reads: "2:30", solo: "VALENTINA" },
    { visual: "In the dark corner the old patient stands facing the wall.", where: NINE },
  ];
  const places = S.map((s) => s.where || "");
  assert.equal(placeClockNote(S, { places, at: NINE }), "", "room nine is never told the station's clock");
  assert.equal(placeClockNote(S, { places, at: WARD }), "ONE CLOCK IN THE PICTURE, never a round one with hands: a digital wall clock behind the nurses station, its digits too small to read from here.");
  // every insert reads 2:30: the reading is said
  const same = S.map((s) => (s.beat === "insert" ? { ...s, reads: "2:30" } : s));
  assert.equal(placeClockNote(same, { places, at: WARD }), "ONE CLOCK IN THE PICTURE, never a round one with hands: a digital wall clock behind the nurses station, reading 2:30.");
  // (a station's clock inserts reading 2:25, then 2:30, both AT the station: no reading either)
  const twice = [S[0], S[1], { ...S[3], where: WARD, solo: undefined }, S[4]];
  assert.ok(placeClockNote(twice, { places: twice.map((s) => s.where || ""), at: WARD }).endsWith(", its digits too small to read from here."));
});

test("CLOCK · the forbidding words first: on a redraw the cut keeps them", () => {
  const facts = "AS IN THEIR PHOTOS — VALENTINA: long dark hair worn LOOSE and down, never tied back. JAMAL: short dark hair; a full beard and moustache, never shaved.";
  const scene = "Valentina and Jamal sit at the nurses' station, Jamal slowly stamping a chart while the ward hums around them; down the corridor the open door of room nine shows a dark corner.";
  const clock = placeClockNote([{ beat: "insert", thing: "a digital clock mounted above the nurses station", reads: "2:30", visual: "x" }], { places: ["S"], at: "S" });
  for (const n of [0, 60, 100, 140, 180]) {
    const idSay = n ? ("WHAT WAS WRONG LAST TIME: " + "VALENTINA's hair was tied back — it is worn LOOSE; JAMAL's beard was gone — he has a full beard. ").slice(0, n) : "";
    const m = placeMoment({ head: [idSay, facts, STANDS_ANCHOR, "", clock], scene, notes: [], budget: MOMENT_STAGED });
    assert.ok(m.includes("ONE CLOCK IN THE PICTURE, never a round one with hands:"), `idSay ${n}: ${m}`);
  }
});

/* ═════════ POSTER ═════════ */

test("POSTER · on unless =off since round 13 (it was off unless =on); the billed people only; a calm head the film already made, never one drawn; all or none", () => {
  const dialogue = read("app", "lib", "film-dialogue.server.ts");
  const grammar = read("app", "lib", "acted-grammar.ts");
  // (UPDATED 2026-12-02, round 13: ON unless set =off — each calm head is framed as a portrait first, story-poster.ts →
  //  posterHeadFrame; tests/poster-calm.test.ts. It was: `one(envOf(env).ACTED_POSTER_CALM).toLowerCase() === "on"`.)
  assert.ok(grammar.includes("export const posterCalmOn = (env?: Record<string, string | undefined>): boolean => !switchOff(envOf(env).ACTED_POSTER_CALM);"));
  // the billed: the first POSTER_CAST_MAX distinct pictured, as makeCastPoster takes them
  assert.ok(dialogue.includes('import { POSTER_CAST_MAX } from "./story-poster";'));
  assert.ok(dialogue.includes(".filter((c, k, a) => a.findIndex((x) => x.faceUrl === c.faceUrl) === k).slice(0, POSTER_CAST_MAX);"));
  // a calm head already made: read from the checkpoint, never drawn — calmFaceKept draws nothing
  const kept = dialogue.slice(dialogue.indexOf("const calmFaceKept = async"), dialogue.indexOf("const calmFaceFor = async"));
  assert.ok(kept.includes("await readCalm();") && !/renderDrawnShot|lookAt|characterIsIn|ckpt\(/.test(kept), kept);
  assert.ok(dialogue.includes("    const k = firstName(n);\n    await readCalm();\n    if (k in calmFaces)"), "the cut-ins read the same checkpoint, once");
  // the poster's loop never calls calmFaceFor
  const poster = dialogue.slice(dialogue.indexOf("let posterCast = opts.cast;"), dialogue.indexOf("if (process.env.STORY_POSTER !== \"off\") {\n    try { poster ="));
  assert.ok(!poster.includes("calmFaceFor(") && poster.includes("calmFaceKept(n)"));
  assert.ok(poster.includes("if (!without.length) posterCast = posterCalmCast(opts.cast, calm);"), "all of them or none");
});
