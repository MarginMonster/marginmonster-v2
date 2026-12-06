/* ROUND 12 — THE NINTH FILM ("The Corner Before Nine", live 0fc95fcf, made through the app 2026-12-02; scratchpad
 * ninth-film/diag/PLAN.md). Four faults a viewer feels, each behind its own switch (=off: as before, byte for byte):
 *   1 · THE SIGHTING (17–21 s) — the patient "in bed nine staring at the corner" STOOD facing the lens, and the two looked at each
 *       other, a door built between their heads: ACTED_SIGHT_POSE, ACTED_SIGHT_EYES (on | behind | off).
 *   2 · THE GRIN AND THE GASP (29–45 s) — alone in room nine, an open-mouthed gasp and a grin to the lens: ACTED_SOLO_INWARD,
 *       ACTED_SOLO_FACES.
 *   3 · THE POSTURE JUMP (the cut at 49.60 s) — standing through the stretch, seated at the arrival: ACTED_RUN_POSTURE.
 *   4 · THE OPENING HOLD (0–12 s) — padded to its most, nothing done, afraid too early: ACTED_OPEN_HOLD, ACTED_OPEN_CALM.
 * The ninth film's script is REBUILT from its transcript and brief (ninth-film/review-out.txt, diag/hold-probe.mts); the writer
 * lab's live-after2 nurse-13d/e/g lines are copied word for word. Pure: nothing is drawn, nothing is read but this checkout. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  FIGURE_BUST_CROP, OPEN_HOLD_MOST, RUN_STANDS, arrivalOut, calmBefore, callsOut, filmSeconds, fitBeats, beatSeconds, heldClip, feelingOf, inwardEyes,
  inwardFixture, inwardLook, openHoldDone, openHoldNotes, runStands, sightAsk, sightEyesMode, soloInward, soloRunOf, soloRunPicture, type SoloRun,
} from "../app/lib/acted-grammar.ts";
import {
  DRESSED_DRY, SIGHT_PICTURE_MAX, figureGoes, pronounOf, sightEyes, sightEyesTalk, sightPlaceNote, sightPose, sightingBehindPicture, sightingOf,
  sightingPicture, smilesIn, thingRefNote,
} from "../app/lib/acted-staging.ts";
import { DRESSED } from "../app/lib/story-picture.ts";
import { DOOR_SIDE_ASK, NO_GRIN, parseDoorSide } from "../app/lib/acted-picture.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ENG = fs.readFileSync(path.join(root, "app", "lib", "film-dialogue.server.ts"), "utf8").replace(/\r\n/g, "\n");
const OFF = { ACTED_SIGHT_POSE: "off", ACTED_SIGHT_EYES: "off", ACTED_SOLO_INWARD: "off", ACTED_SOLO_FACES: "off", ACTED_RUN_POSTURE: "off", ACTED_OPEN_HOLD: "off", ACTED_OPEN_CALM: "off" };
const ON: Record<string, string | undefined> = {};

type Scene = { visual: string; caption?: string; where?: string; beat?: string; secs?: number; thing?: string; reads?: string; solo?: string; feel?: string; tone?: string };
const STATION = "the nurses' station";
const NINE = "room nine, a dark hospital patient room with one railed bed";
const FIGURE = "THE PATIENT IN BED NINE";
const CAST = ["VALENTINA, a night nurse", "JAMAL, a night nurse", `${FIGURE}, an old woman with thin grey hair in a pale hospital gown who stares at the same dark corner of her room all night`];
/** The ninth film, rebuilt (its lines as heard; its pictures' words as briefed; the stretch 6–9 marked solo). */
const NINTH: Scene[] = [
  { where: STATION, beat: "hold", secs: 10, caption: "", visual: "Valentina and Jamal sit at the nurses' station in the dim night light, the door to room nine open behind them." },
  { where: STATION, beat: "two", caption: "JAMAL: Three more hours and I'm never doing another one of these shifts again.", visual: "Jamal rubs his eyes over the charts." },
  { where: STATION, beat: "two", caption: "VALENTINA: She hasn't moved an inch since I checked on her at midnight.", visual: "Through the open door of room nine, Valentina and Jamal see the old patient in bed nine staring at the corner." },
  { where: STATION, beat: "insert", secs: 3, thing: "the clock on the wall", reads: "2:30", caption: "", visual: "The clock on the wall reads 2:30." },
  { where: STATION, beat: "two", caption: "VALENTINA: I'll take the two-thirty round myself. You keep working through those charts.", visual: "Valentina rises from her chair." },
  { where: NINE, beat: "single", solo: "VALENTINA", caption: "VALENTINA: She was right here at midnight. I watched her. She never gets up on her own.", visual: "Valentina steps into room nine and stops short, staring at bed nine's sheets thrown back and empty.", feel: "shocked, trying to stay calm" },
  { where: NINE, beat: "insert", secs: 3, solo: "VALENTINA", thing: "the clock on the wall", reads: "2:31", caption: "", visual: "The clock on the wall reads 2:31." },
  { where: NINE, beat: "single", solo: "VALENTINA", caption: "VALENTINA: What is this? Why would she leave something under here for anyone to find?", visual: "Valentina lifts the pillow and finds a folded note.", feel: "unnerved, half-amused disbelief" },
  { where: NINE, beat: "single", solo: "VALENTINA", caption: "VALENTINA: Jamal, you need to come in here right now. Please, just come look at this.", visual: "Valentina turns toward the door, the note in her hand.", feel: "frightened, urgent" },
  { where: NINE, beat: "two", caption: "JAMAL: Okay, I'm here. Just breathe and show me exactly what it says. Word for word.", visual: "Jamal hurries into room nine to Valentina." },
  { where: NINE, beat: "insert", secs: 3, thing: "the folded note", caption: "", visual: "The folded note in a hand." },
  { where: NINE, beat: "single", caption: "VALENTINA: It says she was never looking at that corner. She was keeping it looking at her.", visual: "Valentina reads the note." },
  { where: NINE, beat: "", caption: "", visual: "The patient stands in the dark corner, facing them." },
];
const SIGHT3 = NINTH[2].visual;
const SIDES = [{ name: "VALENTINA", side: "left" }, { name: "JAMAL", side: "right" }];
const MOOD = "Every living person in it looks tense, wary or afraid — nobody smiles, grins or laughs.";

/* ═════ 1 · THE SIGHTING ═════ */

test("1 · the sighting's own pose: the ninth film's patient LIES in her bed, facing the corner — and a pose is never invented", () => {
  const s = sightingOf({ moment: SIGHT3, startedFrom: [NINTH[0].visual], speakers: ["VALENTINA", "JAMAL"], cast: CAST, names: [] });
  assert.ok(s && s.who === FIGURE, JSON.stringify(s));
  assert.equal(figureGoes(s!.words, s!.who), false);
  const p = sightPose(s!.words, s!.who, s!.entry)!;
  assert.deepEqual([p.kind, p.bed], ["lying", true]);
  // (the repair: "away from … the camera" asked for the back of her head — never toward the door or the camera)
  assert.equal(p.words, "HOW SHE IS: lying in the bed, head on the pillow, the sheet to her chest, her face turned toward the corner of the room — never toward the door or the camera; never standing, never out of the bed");
  // the writer lab's live scripts, word for word
  assert.match(sightPose("Through the open door, Valentina and Jamal see Etta upright in bed nine, staring fixed at the dark corner.", "Etta", "ETTA, the old patient in bed nine — a frail woman in her eighties")!.words, /^HOW SHE IS: sitting up in the bed, propped against the pillow, the sheet over her legs, her face turned toward the dark corner of the room/);
  assert.equal(sightPose("Through the open door, Valentina and Jamal see The Old Patient In Bed Nine sitting up, staring at her dark corner.", "THE OLD PATIENT IN BED NINE")!.kind, "seated");
  const g = sightPose("Through the open door of room nine, far down the corridor, Jamal and Valentina can see THE OLD PATIENT IN BED NINE lying rigid in her bed, small in the frame, staring fixed into the dark corner of her room.", "THE OLD PATIENT IN BED NINE", "THE OLD PATIENT IN BED NINE, an elderly woman")!;
  assert.ok(g.kind === "lying" && g.bed && g.words.includes("toward the dark corner — never toward the door"), g.words);
  // never a pose where the words stand it up, move it, or put it somewhere else (a name's own "in bed nine" is who she is)
  assert.equal(sightPose("Far down the corridor THE PATIENT IN BED NINE stands under the exit sign.", FIGURE), null);
  assert.equal(sightPose("Through the open door THE PATIENT IN BED NINE gets up and walks toward them.", FIGURE), null);
  assert.equal(sightPose("Through the open door they see THE PATIENT IN BED NINE watching from the doorway.", FIGURE), null);
  assert.equal(sightPose("Far off at the end of the hall a woman waits.", "a woman"), null);
  // her / his / their
  assert.equal(pronounOf("THE OLD MAN IN ROOM FOUR, a retired sailor"), "his");
  assert.equal(pronounOf("THE THING IN THE CELLAR"), "their");
});

test("1 · ACTED_SIGHT_POSE + ACTED_SIGHT_EYES: the ask says how she is, WHO the picture lends, the bed, both looking one way — inside SIGHT_PICTURE_MAX, the room kept", () => {
  const s = sightingOf({ moment: SIGHT3, startedFrom: [NINTH[0].visual], speakers: ["VALENTINA", "JAMAL"], cast: CAST, names: [] })!;
  const base = { moment: s.words, sides: SIDES, seen: s.entry, outdoors: false, mood: MOOD, creature: false, ref: "figure" as const, name: FIGURE, state: "", plain: false, keepPlace: true, room: NINE };
  const old = sightingPicture(base);
  // OFF: every option unset — the ask before round 12, byte for byte
  const off = sightAsk({ words: s.words, who: s.who, entry: s.entry, spoken: true, refKind: "figure", drawnPortrait: true, env: OFF });
  assert.deepEqual(off, { opts: {}, pose: null, bust: false, behind: false, eyes: "off" });
  assert.equal(sightingPicture({ ...base, ...off.opts }), old);
  for (const door of ["", "left"] as const) {
    // (round 13's ACTED_SIGHT_GAZE off: round 12's own eyes words — the new ones are held in tests/acted-round13-gaze.test.ts)
    const on = sightAsk({ words: s.words, who: s.who, entry: s.entry, spoken: true, refKind: "figure", drawnPortrait: true, doorSide: door, env: { ...ON, ACTED_SIGHT_GAZE: "off" } });
    assert.equal(on.bust, true, "her drawn portrait → its head and shoulders");
    assert.equal(on.eyes, "on");
    const ask = sightingPicture({ ...base, ...on.opts });
    assert.ok(ask.length <= SIGHT_PICTURE_MAX, `${ask.length}`);
    // the pose straight after where it is (the repair: small and far but plainly THERE, "well inside the picture" kept)
    assert.ok(ask.includes("deep in the picture and small in the frame, yet plainly there — never between them and the camera, never nearer than these words put it, and well inside the picture. HOW SHE IS: lying in the bed, head on the pillow"), ask);
    // WHO it is, never its pose — and no "that exact figure"
    assert.ok(ask.includes("It is the figure in the SECOND picture — WHO it is only: its face, hair and clothes, never its pose;") && !ask.includes("that exact figure"));
    // the room kept (by its name at least), the slice IN the bed
    assert.ok(ask.includes("their own room (room nine") && ask.includes("the bed, and their small shape lying in it.") && !ask.includes("the foot of a bed"));
    // both look the same way, to one side — never between their heads; the face mood kept
    // (the repair: a door read on one side is said in the PICTURE's terms, the one nearer it turned to it, the other looking PAST
    //  them — never at their face)
    assert.ok(ask.includes("Both look the SAME way, at it"));
    assert.ok(door
      ? ask.includes("it is through the door on the LEFT side of the picture; VALENTINA, nearer it, turns to it in profile; JAMAL looks past VALENTINA at it, never at VALENTINA's face; neither at the camera.")
      : ask.includes("— never at each other: it is to ONE SIDE, where that door already is, never straight behind them or between their heads"));
    assert.ok(!ask.includes("seen past them") && !ask.includes("only their heads have turned toward it"));
    assert.ok(ask.includes(MOOD), "the face mood is kept");
    assert.ok(ask.includes(` ${DRESSED_DRY} `) && !ask.includes(DRESSED), "clothed — its water clause paid for the pose");
  }
  // in water the water clause stays
  const wet = sightingPicture({ ...base, moment: "Through the open door they see THE PATIENT IN BED NINE lying in her bath, the water still.", ...sightAsk({ words: "Through the open door they see THE PATIENT IN BED NINE lying in her bath, the water still.", who: FIGURE }).opts });
  assert.ok(wet.includes(DRESSED));
  // a long moment keeps the room by its name and says the moment shorter, before giving the room up
  const long = "Through the open door of room nine, far down the corridor, Jamal and Valentina can see THE OLD PATIENT IN BED NINE lying rigid in her bed, small in the frame, staring fixed into the dark corner of her room.";
  const lo = sightingPicture({ ...base, moment: long, name: "THE OLD PATIENT IN BED NINE", seen: "THE OLD PATIENT IN BED NINE, an elderly woman, thin and silver-haired, lying still in a hospital gown", room: "a dim hospital patient room at night, one bed by the window", ...sightAsk({ words: long, who: "THE OLD PATIENT IN BED NINE", entry: "an elderly woman" }).opts });
  assert.ok(lo.length <= SIGHT_PICTURE_MAX && lo.includes("They are in ANOTHER room") && lo.includes("HOW SHE IS: lying in the bed"), `${lo.length}`);
  // a shadow on the cloth, a genre's plain figure: as before, whatever is passed
  assert.equal(sightingPicture({ ...base, shadow: true, ...sightAsk({ words: s.words, who: s.who }).opts }), sightingPicture({ ...base, shadow: true }));
  assert.equal(sightingPicture({ ...base, plain: true, ...sightAsk({ words: s.words, who: s.who }).opts }), sightingPicture({ ...base, plain: true }));
  // the pieces, each with its option unset, as before
  assert.equal(thingRefNote("figure", { seen: "x" }), thingRefNote("figure", { seen: "x", posed: false }));
  assert.match(sightPlaceNote({ moment: s.words, room: NINE }), /its edge, the foot of a bed, their small shape\.$/);
  assert.match(sightPlaceNote({ moment: s.words, room: NINE, pose: sightPose(s.words, s.who) }), /its edge, the bed, and their small shape lying in it\.$/);
});

test("1 · the bust is only ever a portrait this film DREW of its figure; =behind is a WORDLESS sighting only", () => {
  const w = SIGHT3, who = FIGURE;
  assert.equal(sightAsk({ words: w, who, refKind: "figure", drawnPortrait: false }).bust, false, "a cast photo is never cropped");
  assert.equal(sightAsk({ words: w, who, refKind: "creature", drawnPortrait: true }).bust, false, "a creature keeps its picture");
  assert.equal(sightAsk({ words: w, who, refKind: "scene", drawnPortrait: true }).bust, false, "the picture that first showed it is whole");
  assert.equal(sightAsk({ words: "Far down the corridor THE PATIENT IN BED NINE stands under the exit sign.", who, refKind: "figure", drawnPortrait: true }).bust, false, "standing: the whole portrait");
  assert.equal(sightAsk({ words: w, who, refKind: "figure", drawnPortrait: true, env: { ACTED_SIGHT_POSE: "off" } }).bust, false);
  assert.equal(FIGURE_BUST_CROP, "crop=iw:ih*0.3:0:0");
  // behind: never the default, never a spoken sighting
  assert.equal(sightEyesMode({}), "on");
  assert.equal(sightEyesMode({ ACTED_SIGHT_EYES: "behind" }), "behind");
  assert.equal(sightEyesMode({ ACTED_SIGHT_EYES: "off" }), "off");
  assert.deepEqual([sightAsk({ words: w, who, spoken: true, env: { ACTED_SIGHT_EYES: "behind" } }).behind, sightAsk({ words: w, who, spoken: true, env: { ACTED_SIGHT_EYES: "behind" } }).eyes], [false, "on"]);
  assert.equal(sightAsk({ words: w, who, spoken: false, env: { ACTED_SIGHT_EYES: "behind" } }).behind, true);
  const b = sightingBehindPicture({ moment: w, names: ["VALENTINA", "JAMAL"], ref: "figure", seen: CAST[2], pose: sightPose(w, who, CAST[2]), room: NINE, door: true });
  assert.ok(b.length <= SIGHT_PICTURE_MAX && b.includes("THE CAMERA IS BEHIND VALENTINA AND JAMAL") && b.includes("(its look, never its pose)") && b.includes("HOW SHE IS: lying in the bed") && b.includes("their own room (room nine)"), b);
  // the eyes, said
  // (the repair: the side is the PICTURE's — "to the RIGHT" of two people facing us can be read as THEIR right)
  assert.equal(sightEyes({ side: "right", door: true }), "Both look the SAME way, at it — never at each other: it is on the RIGHT side of the picture, through the door already there, never straight behind them or between their heads; heads turned to it, three-quarters, faces in view, neither at the camera.");
  // (the repair: said short — on a long line it cost most of the look-note)
  assert.equal(sightEyesTalk({ who: FIGURE, speaker: "VALENTINA", other: "JAMAL" }), "Both watch THE PATIENT IN BED NINE as it is said, never each other.");
  // the door's side, read off the picture: one word (the repair: MIDDLE said as it is)
  assert.ok(DOOR_SIDE_ASK.includes("LEFT") && DOOR_SIDE_ASK.includes("MIDDLE"));
  assert.deepEqual(["LEFT", "right.", " MIDDLE", "NONE", "", "Left third"].map(parseDoorSide), ["left", "right", "middle", "", "", "left"]);
});

/* ═════ 2 · ALONE, SHE ACTS INWARD ═════ */

test("2 · ACTED_SOLO_INWARD: alone, one positive sentence — said low, to nobody, the eyes on what she found; never a call, never the bad faces named", () => {
  // (round 13's ACTED_SOLO_HANDS off: round 12's own sentence — the new one is held in tests/acted-round13-alone.test.ts)
  const R12 = { ACTED_SOLO_HANDS: "off" };
  const six = soloInward({ name: "VALENTINA", words: NINTH[5].visual, line: "She was right here at midnight. I watched her. She never gets up on her own.", callers: ["JAMAL", FIGURE], horror: true, smile: false, env: R12 });
  // (the repair: said aloud, quiet but clear — never pulled toward a whisper; the lips close between the SENTENCES, a blink, a swallow)
  assert.equal(six, "VALENTINA is alone and says it aloud to nobody — quiet but clear, every word heard — the eyes on bed nine's sheets thrown back and empty, never to the camera, no hand held out to anybody. The brows stay drawn together, the lips close between the sentences — a blink, a swallow — and the corners of the mouth stay level.");
  for (const bad of ["smirk", "laugh", "gasp", "gaping", "scream", "grin"]) assert.ok(!six.includes(bad), bad);
  // shot 8: its feeling allowed a smile ("half-amused") — in a horror film, alone, it keeps it now (overfit audit §4.1: the
  //  writer's smile is no longer ignored there)
  // (RAISED ON PURPOSE — the owner, 2026-12-06: 'There can be grins in horror movies homie' — overfit audit §4.1; it was played
  //  inward, the smile tag ignored, "the eyes on the folded note, …". A line the writer let smile keeps its smile now: "".
  //  The same words with the smile not allowed are still played inward.)
  const f8 = feelingOf({ feel: NINTH[7].feel });
  assert.equal(f8.smile, true);
  assert.equal(soloInward({ name: "VALENTINA", words: NINTH[7].visual, line: "What is this? Why would she leave something under here for anyone to find?", callers: ["JAMAL"], horror: true, smile: f8.smile, env: R12 }), "");
  assert.match(soloInward({ name: "VALENTINA", words: NINTH[7].visual, line: "What is this? Why would she leave something under here for anyone to find?", callers: ["JAMAL"], horror: true, smile: false, env: R12 }), /the eyes on the folded note,/);
  assert.equal(heldClip("VALENTINA", { ...f8, smile: false }, { noSmileSaid: true, inward: true }), "VALENTINA's face is UNDERPLAYED (unnerved): in the eyes and the set of the mouth — never blank.");
  // (RAISED ON PURPOSE — the owner, 2026-12-06: 'There can be grins in horror movies homie' / 'millions of films … all realms' —
  //  overfit audit §4.2; it was "shocked, trying to stay calm" read as FEAR — "shocked" and "stunned" are out of AFRAID (a romance
  //  stunned at a proposal was capped as a frightened face). The fear branch is held with a frightened word; "shocked" now reads
  //  in the eyes and the set of the mouth.)
  const fear = heldClip("VALENTINA", feelingOf({ feel: "scared, trying to stay calm" }), { noSmileSaid: true, inward: true });
  // (the repair: never "the breath held" beside a spoken line — the cue for the gasp)
  assert.equal(fear, "VALENTINA's face is UNDERPLAYED (scared, trying to stay calm): the eyes a little wider, the voice kept quiet and even — never blank.");
  assert.equal(heldClip("VALENTINA", feelingOf({ feel: "shocked, trying to stay calm" }), { noSmileSaid: true, inward: true }), "VALENTINA's face is UNDERPLAYED (shocked, trying to stay calm): in the eyes and the set of the mouth — never blank.");
  // never a line CALLED to somebody (shot 9; the writer lab's "Etta? It's just me…" and "In here, hurry…"), nor one into a phone
  assert.equal(soloInward({ name: "VALENTINA", words: NINTH[8].visual, line: "Jamal, you need to come in here right now. Please, just come look at this.", callers: ["JAMAL"], horror: true }), "");
  assert.equal(soloInward({ name: "VALENTINA", words: "Valentina steps into room nine and finds bed nine empty.", line: "Etta? It's just me, I'm here for the two thirty round, you can come out now.", callers: ["JAMAL", "ETTA"], horror: true }), "");
  assert.equal(soloInward({ name: "VALENTINA", words: "x", line: "In here, hurry, you need to see what she left me under the pillow.", callers: ["JAMAL"], horror: true }), "");
  assert.equal(soloInward({ name: "VALENTINA", words: "Valentina presses the phone to her ear in the dark room.", line: "It's me. Pick up, please.", horror: true }), "");
  assert.equal(callsOut("Val, wait.", ["VALENTINA"]), true, "a name's spoken form called first");
  assert.equal(callsOut("She never gets up on her own.", ["JAMAL"]), false);
  // her own words smile — left to them; a film that is not horror, its feeling warm — as before; the switch off
  assert.ok(smilesIn("Valentina smiles at the empty bed.", "VALENTINA"));
  assert.equal(soloInward({ name: "VALENTINA", words: "Valentina smiles at the empty bed.", line: "x y z", horror: true, smiles: true }), "");
  assert.equal(soloInward({ name: "MEI", words: "Mei reads the letter.", line: "He came back.", horror: false, smile: true }), "");
  // (the repair: a HORROR film's only — a drama's "furious" line alone was told "low and inward")
  assert.equal(soloInward({ name: "MEI", words: "Mei reads the letter.", line: "He never came back.", horror: false, smile: false }), "");
  assert.notEqual(soloInward({ name: "MEI", words: "Mei reads the letter.", line: "He never came back.", horror: true, smile: false }), "");
  assert.equal(soloInward({ name: "VALENTINA", words: NINTH[5].visual, line: "x", horror: true, env: OFF }), "");
  // the old words are still what the switch off says (NO_GRIN untouched)
  assert.ok(NO_GRIN.includes("nervous laugh"));
});

test("2 · the stretch's first shot, its picture already standing inside, is never told its arrival again (the 31.2 s gasp)", () => {
  assert.equal(arrivalOut(NINTH[5].visual), "Valentina, staring at bed nine's sheets thrown back and empty.");
  assert.equal(arrivalOut("Valentina steps into room nine and finds bed nine empty, its sheets flat and undisturbed, no sign of Etta."), "Valentina finds bed nine empty, its sheets flat and undisturbed, no sign of Etta.");
  assert.equal(arrivalOut("Valentina steps inside."), "", "nothing but the arrival");
  assert.equal(arrivalOut("Valentina stands by the window."), "Valentina stands by the window.", "no arrival: as it is");
  assert.equal(inwardLook(NINTH[5].visual), "bed nine's sheets thrown back and empty");
  assert.equal(inwardFixture(NINTH[5].visual), "the bed");
  assert.equal(inwardEyes("Valentina lifts the pillow and her fingers close on a folded note tucked underneath, pulling it free."), "the pillow");
  assert.equal(inwardEyes("Valentina walks down the corridor."), "");
  // the engine: its words without the arrival, only for the stretch's first shot that stands — said in the look-notes
  assert.ok(ENG.includes("if (does && soloInwardOn() && !!runSolo && !!runPlan && i === runPlan.from && soloRunOwn({"));
  assert.ok(ENG.includes("const kept = arrivalOut(does);"));
});

test("2b · ACTED_SOLO_FACES: the stretch's picture stands her at the side of what she looks at, turned toward it — never facing us with it behind", () => {
  const o = { name: "VALENTINA", absent: "JAMAL", side: "left" as const, moment: NINTH[5].visual, faceRef: true, stands: true, gone: ["the note"] };
  const was = soloRunPicture(o);
  assert.equal(soloRunPicture({ ...o, faces: "" }), was, "unset: as before");
  const now = soloRunPicture({ ...o, faces: "the bed" });
  assert.ok(now.includes("STANDING upright on both feet, at the side of the bed, turned toward it, three-quarters to us, the eyes on it — never facing the camera with it behind; never sitting, crouching or leaning; any chair in the room stands empty"), now);
  assert.ok(!now.includes("a step inside the room"));
  assert.ok(ENG.includes("...(own.stands && soloFacesOn() && inwardFixture(withoutAbsent(first?.visual, run.other)) ? { faces: inwardFixture(withoutAbsent(first?.visual, run.other)) } : {}),"));
});

/* ═════ 3 · THE POSTURE JUMP ═════ */

test("3 · ACTED_RUN_POSTURE: the room's picture of the two stands where the stretch stands — never where it seats anybody", () => {
  const places = NINTH.map((s) => (s.where || "").toLowerCase().slice(0, 60));
  const leads = NINTH.map((s) => (/^([^:]{1,40}):/.exec(s.caption || "")?.[1] || "").trim());
  const empty = NINTH.map((s) => s.beat === "insert");
  const visuals = NINTH.map((s) => s.visual);
  const { run } = soloRunOf({ pair: ["VALENTINA", "JAMAL"], places, leads, solos: NINTH.map((s) => s.solo), empty, visuals });
  assert.ok(run && run.from === 5 && run.to === 8 && run.master === 9, JSON.stringify(run));
  assert.equal(runStands({ run, visuals, empty }), true);
  assert.equal(runStands({ run, visuals, empty, env: { ACTED_RUN_POSTURE: "off" } }), false);
  assert.equal(runStands({ run, visuals, empty, env: { ACTED_SOLO_OWN: "off" } }), false, "the stretch itself not stood up: nor its two");
  const seat = (k: number, w: string) => visuals.map((v, j) => (j === k ? w : v));
  assert.equal(runStands({ run, visuals: seat(7, "Valentina sinks into the chair by the bed."), empty }), false, "a stretch shot seats her");
  assert.equal(runStands({ run, visuals: seat(9, "Jamal hurries in and finds Valentina sitting on the bed's edge."), empty }), false, "the two's own words seat her");
  assert.equal(runStands({ run, visuals: seat(5, "Valentina sits on the edge of bed nine, staring at the sheets."), empty }), false, "the stretch opens seated");
  assert.equal(runStands({ run: null, visuals, empty }), false);
  assert.equal(RUN_STANDS, "Both stand upright — nobody sits: any chair here stands empty.");
  // the engine: the place known before any picture is drawn; drawn as if a try came back low; RUN_STANDS for its posture
  // (the repair: `let` — cleared with the stretch when a restart drops it)
  assert.ok(ENG.includes("let runStandsPlace = soloRunPlan && runStands({ run: soloRunPlan, visuals: scenesArr.map((s) => s.visual), empty: scenesArr.map((s) => beatOf(s) === \"insert\") }) ? soloRunPlan.place : \"\";"));
  assert.ok(ENG.indexOf("let runStandsPlace = ") > ENG.indexOf("soloRunPlan = r.run;") && ENG.indexOf("let runStandsPlace = ") < ENG.indexOf("const placeFor = async"));
  assert.equal(ENG.split("soloRunPlan = null; runStandsPlace = \"\";").length - 1, 2, "both restart drops clear it");
  assert.ok(ENG.includes("const runStandsHere = !!runStandsPlace && locKey === runStandsPlace;\n    let floored = runStandsHere;"));
  assert.ok(ENG.includes("const posture: string = runStandsHere && postureSaid ? RUN_STANDS : postureSaid;"));
  // (the repair: the fallback says it only where a posture is said at all, and records what it drew as "depth")
  assert.ok(ENG.includes("posture: (runStandsHere && postureOn ? RUN_STANDS : \"\") || postureShort("));
  assert.ok(ENG.includes("drawnAs: runStandsHere && postureOn && dealt === \"levels\" ? (\"depth\" as ActedStaging) : dealt };"));
  // (ACTED_ARRIVAL_CARRY — the arrival seeded from the stretch's last frame — is not built: unproven, a later round)
  assert.ok(!ENG.includes("ACTED_ARRIVAL_CARRY"));
});

/* ═════ 4 · THE OPENING HOLD ═════ */

test("4 · ACTED_OPEN_HOLD: the opening hold is never padded — 8 s at most, what it was written below that; =off: as before", () => {
  const keep = process.env.ACTED_OPEN_HOLD;
  try {
    delete process.env.ACTED_OPEN_HOLD;
    const on = fitBeats(beatSeconds(NINTH), NINTH);
    assert.deepEqual([0, 3, 6, 10].map((i) => on[i]), [OPEN_HOLD_MOST, 4, 4, 4]);
    assert.equal(filmSeconds(NINTH).total, 65.9);
    for (const h of [6, 7]) { const s = NINTH.map((x, i) => (i === 0 ? { ...x, secs: h } : x)); assert.equal(fitBeats(beatSeconds(s), s)[0], h, `a writer's ${h} stays ${h}`); }
    process.env.ACTED_OPEN_HOLD = "off";
    const off = fitBeats(beatSeconds(NINTH), NINTH);
    assert.deepEqual([0, 3, 6, 10].map((i) => off[i]), [12, 4, 4, 4], "the ninth film's 12/4/4/4");
    assert.equal(filmSeconds(NINTH).total, 69.9);
  } finally { if (keep === undefined) delete process.env.ACTED_OPEN_HOLD; else process.env.ACTED_OPEN_HOLD = keep; }
});

test("4 · ACTED_OPEN_CALM: the opening hold's clip — the calm before, and one small thing done where its words have none", () => {
  const scared = "Neither VALENTINA nor JAMAL smiles at any moment: both faces show fear.";
  const n = openHoldNotes({ words: NINTH[0].visual, where: STATION, a: "VALENTINA", b: "JAMAL", face: scared });
  assert.equal(n.face, "Neither VALENTINA nor JAMAL smiles at any moment: nothing has happened yet — both are calm, quiet and tired.");
  // (the repair: the glance has somewhere to go — "along the place" let it go to the lens)
  // (RAISED ON PURPOSE — the owner, 2026-12-06: "millions of films … all realms" — overfit audit §4.3; it was "VALENTINA lets out a
  //  slow, tired breath and rubs the back of the neck" — the night-shift nurse's own gesture, on every night horror's opening hold)
  assert.equal(n.done, "One small, ordinary thing is done, as on any quiet night: VALENTINA shifts their weight and breathes out slowly; JAMAL glances once off to one side, then back.");
  // (by day nothing is "tired" or "night": "Omar and Mei sit on the porch steps in the afternoon sun")
  const day = openHoldNotes({ words: "Omar and Mei sit on the porch steps in the afternoon sun.", a: "OMAR", b: "MEI", face: scared });
  assert.equal(day.face, "Neither VALENTINA nor JAMAL smiles at any moment: nothing has happened yet — both are calm and quiet.");
  // (RAISED ON PURPOSE — the owner, 2026-12-06: 'millions of films … all realms' — overfit audit §4.3; it was "OMAR lets out a slow breath and rubs the back of the neck")
  assert.equal(day.done, "One small, ordinary thing is done: OMAR shifts their weight and breathes out slowly; MEI glances once off to one side, then back.");
  // the place's own small sound, when its words name what makes it
  assert.match(openHoldNotes({ words: NINTH[0].visual, where: "a quiet hospital ward corridor at night, dim fluorescent lights", a: "VALENTINA", b: "JAMAL", face: scared }).done, /Under it, the place's own small sound: the faint hum of the lights overhead\.$/);
  // its own words do something, or are heard (the writer lab's live scripts): nothing added
  for (const w of ["Valentina and Jamal sit at the nurses' station, fluorescent light buzzing as a distant monitor beeps once, twice.", "Valentina and Jamal sit at the nurses' station, a chart open between them, the ward humming in silence.", "Valentina and Jamal sit at the nurses' station, Jamal slowly stamps a chart while the ward hums silent around them.", "Valentina and Jamal ease open the door of room nine, Jamal wheeling the medication cart slowly inside."]) {
    assert.equal(openHoldDone(w), true, w);
    assert.equal(openHoldNotes({ words: w, a: "VALENTINA", b: "JAMAL", face: scared }).done, "");
  }
  assert.equal(openHoldDone(NINTH[0].visual), false, "\"open behind them\" is a door's state, nothing done");
  // afraid in its own words: its face as written
  assert.equal(openHoldNotes({ words: "Valentina and Jamal sit frozen at the station.", a: "VALENTINA", b: "JAMAL", face: scared }).face, "");
  assert.equal(calmBefore("Both faces fit this moment."), "Both faces fit this moment.");
  // off
  assert.deepEqual(openHoldNotes({ words: NINTH[0].visual, a: "VALENTINA", b: "JAMAL", face: scared, env: { ACTED_OPEN_CALM: "off" } }), { face: "", done: "" });
  assert.deepEqual(openHoldNotes({ words: NINTH[0].visual, a: "VALENTINA", b: "JAMAL", face: scared, env: { ACTED_OPEN_HOLD: "off" } }), { face: "", done: "" });
  // the engine: shot 1, a hold of the two, nobody speaking; the place's picture untouched
  assert.ok(ENG.includes("if (i === 0 && beat === \"hold\" && silent && staged && isTwoHander && !lastReveal && !sighted && !revealed && !soloName && !cartoon) {"));
});

/* ═════ THE ENGINE ═════ */

test("the engine: the sighting asks with its pose, eyes and door; the bust by ffmpeg; =behind kept apart and never read for faces; the spoken sighting's eyes", () => {
  assert.ok(ENG.includes("const doorSide = sightPre.eyes === \"on\" && !plain && !sightShadow && seenThroughDoor(s.words) ? parseDoorSide(await readWith(base, DOOR_SIDE_ASK, 8)) : \"\";"));
  assert.ok(ENG.includes("const bust = await ffPicture([threat.img], FIGURE_BUST_CROP, false, \"figurebust\");") && ENG.includes("if (bust) ref.url = abs(bust) || bust;"));
  assert.ok(ENG.includes("if (ref && sightNew.bust && !plain && !sightShadow && threat?.img) {"), "never a genre's plain figure");
  // both asks get the new options, beside keepPlace (round 6's own pins hold: tests/acted-figure.test.ts, acted-round6-picture.test.ts)
  assert.equal(ENG.split("seen: look, ...sightNew.opts, outdoors, mood: tmpl.faceMood").length - 1, 2);
  // the reveal is untouched: its whole portrait, its own asks
  assert.ok(ENG.includes("[\"google/nano-banana-pro\", { prompt: ask, image_input: [revealBase, ...(thingFace ? [thingFace] : [])]"));
  // =behind: its own store, never `sightings` (no later picture of the place grows out of it), no read and no retake
  assert.ok(ENG.includes("if (pic && behindHere) {\n            // (ROUND 12: drawn from behind the two — kept apart; no later picture here grows out of it)\n            sightBehind[i] = "));
  assert.ok(ENG.includes("const sightHold = sightHoldOn() && !sightedBehind;"));
  assert.ok(ENG.includes("if (sightedBehind) playRules = towardClipNotes(playRules, { stay: REVEAL_STAY, react: REVEAL_REACT });"));
  // the spoken sighting's eyes ride in the rules the prompt builder keeps whole
  assert.ok(ENG.includes("if (eyesSaid) { playRules = { ...playRules, steady: `${playRules.steady} ${eyesSaid}` };"));
  // alone: the inward sentence replaces NO_GRIN and heldClip's fear clause, for the one in the shot only
  assert.ok(ENG.includes("return `${said ? `${faceBeside(said)} ` : \"\"}${heldClip(o.speaker, { ...shotFeeling, smile: false }, { noSmileSaid: true, inward: true })} ${inward}`;"));
  assert.ok(ENG.includes("!!soloName && fnm(String(o.speaker)) === fnm(soloName)"));
});
