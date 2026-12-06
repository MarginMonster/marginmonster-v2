/* ROUND 12 — THE REPAIR (2026-12-02): the two reviews of round 12 (scratchpad ninth-film/r12-review-render, r12-review-viewer),
 * each finding reproduced here from the reviews' own probes and held. Every repair rides the round-12 switch it repairs (all of
 * round 12 off: the build before it, byte for byte — tests/horror-golden.json, acted-round12.test.ts "OFF"); the one new thing
 * done at run time — the read of a posed sighting — has its own switch, ACTED_SIGHT_SEEN.
 *   THE SIGHTING — the moment never cut to a stub (R1); a name's own "in bed nine" is never a pose (R2); the bust only of a portrait
 *     cut to the figure (R3); a door in the MIDDLE said as it is (R7/V3); the posed one plainly THERE, "well inside the picture",
 *     never "easy to miss" (V1); the eyes in the PICTURE's terms, the one nearer the door turned to it and the other looking past
 *     them (V2); the reveal never calls a lying one "already standing" (R8); the spoken eyes said short (R11); seated with no seat,
 *     and "eyes fixed on" (V12).
 *   ALONE — horror's only, never a loud line or one called out (R6); never "the breath held", said aloud quiet but clear, the lips
 *     closing between the sentences (V4–V6); never "the eyes on the flat" (V9); the stretch's picture never told its arrival (V8);
 *     arrivalOut leaves no dangling words (R10).
 *   THE OPENING — no hold is padded once the opening is fitted (R4/V7); the deed only where the fear face was turned calm and the
 *     words are a plain sit, stand or wait (R5); the glance has somewhere to go (V11).
 *   THE POSTURE — RUN_STANDS only where a posture is said, recorded as "depth"; cleared with the stretch (R12).
 * Pure: nothing is drawn, nothing is read but this checkout's own source. People: the roster's (VALENTINA, JAMAL, MEI, OMAR). */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { arrivalOut, beatSeconds, fitBeats, heldClip, feelingOf, inwardEyes, inwardFixture, openHoldNotes, sightAsk, sightSeenOn, soloInward, soloRunPicture } from "../app/lib/acted-grammar.ts";
import {
  REVEAL_FAR_SAME, REVEAL_MOVED, SIGHT_PICTURE_MAX, revealPicture, sightEyes, sightEyesTalk, sightMomentKept, sightPlaceNote, sightPose, sightPosedSeen, sightingPicture,
} from "../app/lib/acted-staging.ts";
import { parseDoorSide, parseSightSeen, sightSeenAsk } from "../app/lib/acted-picture.ts";
import { TAKE_HIDDEN } from "../app/lib/take.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ENG = fs.readFileSync(path.join(root, "app", "lib", "film-dialogue.server.ts"), "utf8").replace(/\r\n/g, "\n");
const FIG = "THE PATIENT IN BED NINE";
const ENTRY = `${FIG}, an old woman with thin grey hair in a pale hospital gown who stares at the same dark corner of her room all night`;
const MOOD = "Every living person in it looks tense, wary or afraid — nobody smiles, grins or laughs.";
const SIDES = [{ name: "VALENTINA", side: "left" }, { name: "JAMAL", side: "right" }];
const ROOM = "room nine, a dark hospital patient room with one railed bed";
const NINTH3 = "Through the open door of room nine, Valentina and Jamal see the old patient in bed nine staring at the corner.";
const said = (ask: string): string => (/\(its words say WHAT it is and WHERE\): (.*?) Show it like this/.exec(ask)?.[1] || "");
const words = (s: string): number => s.split(/\s+/).filter(Boolean).length;

/* ═════ THE SIGHTING ═════ */

test("R1 · the keepRoom step never cuts the moment to a stub: three quarters of its words, the one seen still named — inside SIGHT_PICTURE_MAX", () => {
  // (the review's probe p2-cut: three moments × three states; it gave "Through the open door of room nine across the corridor, Valentina.")
  const moments = [
    NINTH3,
    "Through the open door of room nine across the corridor, Valentina and Jamal see the old patient in bed nine, lying perfectly still under her sheet and staring at the dark corner.",
    "Through the half-open door of room nine across the dim corridor, past the tipped-over medication cart, Valentina and Jamal see the old patient in bed nine lying perfectly still under her thin sheet, staring at the dark corner of her room.",
  ];
  const states = ["", "the medication cart lies tipped over in the corridor, its pills scattered across the floor.", "the medication cart lies tipped over in the corridor, its pills scattered across the floor; the station's desk lamp has been switched off, so only the green glow of the monitors lights the two of them; the door to room nine stands half open, and the curtain around bed eight is drawn shut."];
  for (const m of moments) for (const st of states) for (const door of ["left", "middle", ""] as const) for (const ref of [true, false]) {
    const a = sightAsk({ words: m, who: FIG, entry: ENTRY, spoken: true, refKind: "figure", drawnPortrait: true, doorSide: door, env: {} });
    const ask = sightingPicture({ moment: m, sides: SIDES, seen: ENTRY, outdoors: false, mood: MOOD, creature: false, ...(ref ? { ref: "figure" as const, name: FIG } : {}), state: st, plain: false, keepPlace: true, room: ROOM, ...a.opts });
    assert.ok(ask.length <= SIGHT_PICTURE_MAX, `${ask.length}`);
    assert.ok(words(said(ask)) >= 0.75 * words(m), `${m.length}/${st.length}/${door}: ${said(ask)}`);
  }
  assert.equal(sightMomentKept(moments[1], "Through the open door of room nine across the corridor, Valentina.", FIG), false);
  assert.equal(sightMomentKept(NINTH3, "Through the open door of room nine, Valentina and Jamal see the old patient.", FIG), false, "70% of its words");
  assert.equal(sightMomentKept(NINTH3, NINTH3, FIG), true);
  // the ninth film's own ask: the whole moment, the mood, the room by its words — 2,400 at most
  const a = sightAsk({ words: NINTH3, who: FIG, entry: ENTRY, spoken: true, refKind: "figure", drawnPortrait: true, doorSide: "left", env: {} });
  const ninth = sightingPicture({ moment: NINTH3, sides: SIDES, seen: ENTRY, outdoors: false, mood: MOOD, creature: false, ref: "figure", name: FIG, state: "", plain: false, keepPlace: true, room: ROOM, ...a.opts });
  assert.ok(ninth.length <= SIGHT_PICTURE_MAX && said(ninth) === NINTH3 && ninth.includes(MOOD) && ninth.includes(`their own room (${ROOM})`), `${ninth.length}`);
});

test("R2 · a name's own 'in bed nine' is never read as a bed she lies in — and getting out of bed is never a pose", () => {
  for (const w of [
    "Through the open door, they see the old patient in bed nine at the window, her back to them.",
    "Through the open door, they see the old patient in bed nine in the doorway of her room, watching them.",
    "Far down the corridor, Jamal sees the old patient in bed nine at the end of the hall.",
    "Through the open door, they see the old patient in bed nine swinging her legs out of bed.",
    "Through the open door, they see the old patient in bed nine climbing out of bed.",
    "Through the open door, they see the old patient in bed nine, who is getting out of bed.",
  ]) assert.equal(sightPose(w, FIG, "an old woman"), null, w);
  // …and the ninth film's own words still lie her in the bed, the name's bed counting where nothing puts her elsewhere
  const p = sightPose(NINTH3, FIG, ENTRY)!;
  assert.deepEqual([p.kind, p.bed], ["lying", true]);
  assert.equal(sightPose("Through the open door, they see the old patient lying in bed nine.", FIG)!.bed, true);
});

test("V12 · seated with no seat named sits on one already there; 'eyes fixed on the corner' turns the face", () => {
  const g = sightPose("Through the open door, Valentina and Jamal see Goldie, who sits rigid, eyes fixed on the corner.", "Goldie", "GOLDIE, an old woman")!;
  // (RAISED ON PURPOSE — the owner, 2026-12-06: 'a patient back in bed is extremely specific yo … millions of films … all realms' —
  //  overfit audit §4.5, its review; it was "on a seat already there — a chair or the edge of a bed, her face…" — the ward's seat
  //  said to every sighting with no seat named)
  assert.equal(g.words, "HOW SHE IS: sitting, still, on a seat already there, her face turned toward the corner of the room — never toward the door or the camera; never standing");
  assert.match(sightPose("Far off they see Goldie sitting in the chair by the window.", "Goldie", "an old woman")!.words, /^HOW SHE IS: sitting, still, in the chair/);
});

test("the overfit audit's review · 'sitting up' or 'propped' is IN BED only where bedding is named — never at a kitchen table or on a morgue's steel table", () => {
  // (the owner, 2026-12-06: 'a patient back in bed is extremely specific yo, we plan to have millions of films made with all realms
  //  of generations and requests')
  for (const [w, who] of [
    ["Through the doorway, MEI sees GUS sitting up at the kitchen table, staring at the wall.", "GUS"],
    ["Across the room, OMAR sees MEI, who sits up, propped on one elbow at the counter.", "MEI"],
    ["Through the glass, they see THE BODY sit up on the steel table.", "THE BODY"],
  ] as const) {
    const p = sightPose(w, who, "a man");
    assert.ok(p && p.kind === "seated" && p.bed === false && !/pillow|sheet|bed/.test(p.words), `${w} → ${p?.words}`);
  }
  // …and bedding named is still a bed
  assert.equal(sightPose("Through the open door, they see GOLDIE sitting up, propped against her pillows.", "GOLDIE", "an old woman")!.bed, true);
});

test("V1 · a posed sighting is plainly THERE: well inside the picture, the door well open, read at a glance — never 'easy to miss', never 'lost in the dark'", () => {
  const a = sightAsk({ words: NINTH3, who: FIG, entry: ENTRY, spoken: true, refKind: "figure", drawnPortrait: true, doorSide: "left", env: {} });
  const ask = sightingPicture({ moment: NINTH3, sides: SIDES, seen: ENTRY, outdoors: false, mood: MOOD, creature: false, ref: "figure", name: FIG, state: "", plain: false, keepPlace: true, room: ROOM, ...a.opts });
  assert.ok(ask.includes("small in the frame, yet plainly there") && ask.includes("and well inside the picture. HOW SHE IS"));
  assert.ok(ask.includes(sightPosedSeen({ kind: "lying", door: true })) && ask.includes("now well open"));
  assert.ok(!ask.includes("easy to miss") && !ask.includes(TAKE_HIDDEN) && ask.includes("No blood, no gore, no wounds."));
  assert.ok(!ask.includes("away from the door and the camera"));
  assert.equal(sightPosedSeen({ kind: "lying", door: true }), "Dim, yet a person lying there reads at a glance: the head and the pale face in profile, caught by the light from the doorway. No blood, no gore, no wounds.");
  // unposed (the switch off, or no pose in the words): as before — "partly open", "easy to miss", TAKE_HIDDEN
  const off = sightAsk({ words: NINTH3, who: FIG, entry: ENTRY, spoken: true, env: { ACTED_SIGHT_POSE: "off", ACTED_SIGHT_EYES: "off" } });
  const was = sightingPicture({ moment: NINTH3, sides: SIDES, seen: ENTRY, outdoors: false, mood: MOOD, creature: false, ref: "figure", name: FIG, state: "", plain: false, keepPlace: true, room: ROOM, ...off.opts });
  assert.ok(was.includes("easy to miss at first") && was.includes(TAKE_HIDDEN) && was.includes("now partly open"));
  assert.match(sightPlaceNote({ moment: NINTH3, room: ROOM }), /now partly open/);
  // the read of what was drawn: one word back; no answer is no verdict
  // (RAISED ON PURPOSE — the owner, 2026-12-06: "a patient back in bed is extremely specific yo" — overfit audit §4.5; it was
  //  "LYING in a bed": a sighting of somebody lying on a floor, a sofa or the grass was read NO)
  assert.ok(sightSeenAsk("lying").includes("LYING down") && !sightSeenAsk("lying").includes("in a bed") && sightSeenAsk("seated").includes("SITTING"));
  assert.deepEqual(["YES", " no.", "Yes, clearly", "maybe", ""].map(parseSightSeen), [true, false, true, null, null]);
  assert.equal(sightSeenOn({}), true);
  assert.equal(sightSeenOn({ ACTED_SIGHT_SEEN: "off" }), false);
  assert.equal(sightSeenOn({ ACTED_SIGHT_POSE: "off" }), false, "no pose, nothing to read");
  // the engine: read once, drawn once more on a NO, not used on a second NO — its clip never told of her
  assert.ok(ENG.includes("if (pic && sightNew.pose && !behindHere && !plain && !sightShadow && sightSeenOn()) {"));
  assert.ok(ENG.includes("const first = parseSightSeen(await readWith(abs(pic), seenAsk, 8));"));
  assert.ok(ENG.includes("const again = await drawSight();"));
  assert.ok(ENG.includes("else { pic = \"\"; sightUnseen = s.who;"));
  assert.ok(ENG.includes(": sightUnseen ? withoutFigure(eventAt(i), sightUnseen) : eventAt(i);"));
});

test("V2 · R7 · the eyes in the PICTURE's terms: the one nearer the door turns to it, the other looks PAST them; a MIDDLE door said as it is", () => {
  assert.equal(sightEyes({ side: "left", door: true, sides: SIDES }), "Both look the SAME way, at it: it is through the door on the LEFT side of the picture; VALENTINA, nearer it, turns to it in profile; JAMAL looks past VALENTINA at it, never at VALENTINA's face; neither at the camera.");
  assert.match(sightEyes({ side: "right", door: true, sides: SIDES }), /; JAMAL, nearer it, turns to it in profile; VALENTINA looks past JAMAL at it, never at JAMAL's face;/);
  const mid = sightEyes({ side: "middle", door: true, sides: SIDES });
  assert.ok(mid.includes("through the door already there behind them") && !mid.includes("ONE SIDE") && !mid.includes("never straight behind them"), mid);
  assert.equal(parseDoorSide("MIDDLE"), "middle");
  assert.equal(sightAsk({ words: NINTH3, who: FIG, doorSide: "middle", env: {} }).opts.doorSide, "middle");
  // no side read, or none: as round 12 had it
  assert.ok(sightEyes({ side: "", door: true, sides: SIDES }).includes("it is to ONE SIDE, where that door already is"));
  // a spoken sighting's eyes, said short
  assert.equal(sightEyesTalk({ who: FIG, speaker: "VALENTINA", other: "JAMAL" }), `Both watch ${FIG} as it is said, never each other.`);
});

test("R3 · the bust only of a portrait CUT to the figure: an uncut portrait, or a creature's recipe, is handed over whole", () => {
  assert.ok(ENG.includes("type Threat = { name: string; img: string; from: \"cast\" | \"story\"; look: string; entry: string; creature: boolean; cut?: boolean };"));
  assert.ok(ENG.includes("if (cutPic) { img = cutPic; figureCut = true; }"));
  assert.ok(ENG.includes("creature: false, ...(figureCut || kept?.cut ? { cut: true } : {}) };"));
  assert.equal(ENG.split("drawnPortrait: threat?.from === \"story\" && !!threat?.cut").length - 1, 2);
  assert.ok(!ENG.includes("drawnPortrait: threat?.from === \"story\" })") && !ENG.includes("drawnPortrait: threat?.from === \"story\", doorSide"));
});

test("R8 · the reveal in the place a posed sighting drew: never 'already standing' — unset, as before", () => {
  const far = { moment: "The patient stands in the dark corner, facing them.", mood: MOOD, sides: SIDES, seen: ENTRY, ref: "figure" as const, away: true, far: true };
  assert.ok(revealPicture(far).includes(REVEAL_FAR_SAME));
  const lying = revealPicture({ ...far, awayPosed: "lying" });
  assert.ok(lying.includes("The one already far off in this picture, lying there, IS this one — now up on its feet: there is only ONE of it in the picture.") && !lying.includes("already standing"));
  const near = { moment: "The patient stands close behind Valentina.", mood: MOOD, sides: SIDES, seen: ENTRY, ref: "figure" as const, away: true };
  assert.ok(revealPicture(near).includes(REVEAL_MOVED));
  assert.ok(revealPicture({ ...near, awayPosed: "seated" }).includes("The one already far off in this picture, sitting there, is gone from there: it is this one, now close behind them"));
  assert.equal(revealPicture({ ...near, awayPosed: null }), revealPicture(near));
  // the engine: the sighting's own pose, by the same reading, handed on by the reveal's one wrapper
  assert.ok(ENG.includes("const awayPosed = away && shownAt(i) ? thingFarPose(i) : null;"));
  assert.ok(ENG.includes("revealAwayPosed = awayPosed;"));
  assert.ok(ENG.includes("if (!sightPoseOn()) return null;"));
});

/* ═════ ALONE ═════ */

test("R6 · V4–V6 · V9 · alone: a horror film's only, never loud or called out; said aloud, quiet but clear; no breath held; the eyes somewhere real", () => {
  const nine = { name: "VALENTINA", callers: ["JAMAL", FIG], smile: false };
  // never another genre (the review: a drama's "furious", a comedy's "exasperated")
  assert.equal(soloInward({ ...nine, words: "Mei stands alone in the kitchen.", line: "I can't believe you did this to me.", tone: "furious", horror: false }), "");
  // never loud, never called out
  for (const [line, tone] of [["Get away from me! GET AWAY!", "terrified, shouting"], ["Let me out! Somebody, open this door!", "frantic"], ["Who's there?", "afraid, quiet"], ["Stay back. Stay back from me.", "trembling"], ["It's here. It's right here.", "screaming"]]) {
    assert.equal(soloInward({ ...nine, words: "Valentina backs into the corner of room nine.", line, tone, horror: true }), "", line);
  }
  // …but a line about somebody is no call
  assert.notEqual(soloInward({ ...nine, words: "Valentina stares at the empty bed.", line: "Someone was here. Someone took her.", tone: "low, shaken", horror: true }), "");
  // said aloud, quiet but clear; the lips close between the sentences; no breath held; never "the whole shot"
  // (round 13's ACTED_SOLO_HANDS off: round 12's own sentence — the new one is held in tests/acted-round13-alone.test.ts)
  const R12 = { ACTED_SOLO_HANDS: "off" };
  const six = soloInward({ ...nine, words: "Valentina steps into room nine and stops short, staring at bed nine's sheets thrown back and empty.", line: "She was right here at midnight. I watched her. She never gets up on her own.", tone: "unsettled, low", horror: true, env: R12 });
  assert.ok(six.includes("says it aloud to nobody — quiet but clear, every word heard —") && six.includes("the lips close between the sentences — a blink, a swallow —"), six);
  for (const no of ["low and inward", "between the words", "the whole shot", "whisper"]) assert.ok(!six.includes(no), no);
  assert.ok(!heldClip("VALENTINA", feelingOf({ feel: "shocked" }), { noSmileSaid: true, inward: true }).includes("breath"));
  // the eyes: never "the flat", never "the bed flat", never "what is in front of them"
  assert.equal(inwardEyes("Valentina stares at the flat, cold blanket where a body should be."), "the blanket");
  assert.equal(inwardEyes("Valentina steps into room nine and finds the bed flat and empty."), "the bed");
  assert.equal(inwardEyes("Valentina stares at bed nine's sheets thrown back and empty."), "bed nine's sheets thrown back and empty");
  assert.equal(inwardFixture("Valentina stares at the flat, cold blanket where a body should be."), "the bed", "a bed's own blanket is the bed");
  assert.match(soloInward({ ...nine, words: "Valentina waits in room nine.", line: "She never gets up on her own.", horror: true, env: R12 }), /the eyes on something in the room,/);
});

test("V8 · R10 · the stretch's picture is never told its arrival; arrivalOut leaves no dangling words", () => {
  const o = { name: "VALENTINA", absent: "JAMAL", side: "left" as const, moment: "Valentina steps into room nine and stops short, staring at bed nine's sheets thrown back and empty.", faceRef: true, stands: true, gone: ["the note"] };
  const now = soloRunPicture({ ...o, faces: "the bed" });
  assert.ok(now.includes("At this moment: Valentina, staring at bed nine's sheets thrown back and empty.") && !now.includes("stops short"), now);
  // unset: as before (the moment whole)
  assert.ok(soloRunPicture(o).includes("At this moment: Valentina steps into room nine and stops short, staring at bed nine's sheets thrown back and empty."));
  assert.equal(arrivalOut("Valentina walks into the room holding the flashlight high and sweeps it over the empty bed."), "Valentina, holding the flashlight high, sweeps it over the empty bed.");
  assert.equal(arrivalOut("Valentina enters, her flashlight shaking, and sees the bed is empty."), "Valentina, her flashlight shaking, sees the bed is empty.");
  assert.equal(arrivalOut("Valentina steps into room nine and finds bed nine empty, its sheets flat and undisturbed, no sign of Etta."), "Valentina finds bed nine empty, its sheets flat and undisturbed, no sign of Etta.");
});

/* ═════ THE OPENING ═════ */

test("R4 · V7 · once the opening hold is fitted, no hold is padded: the freed seconds never move into the hold before the reveal", () => {
  // the writer lab's live-after2 nurse-13f, its shape word for word where it counts (the review: its last hold went 9 → 12 s)
  const W = "room nine, a quiet patient room with one dark corner the light never reaches", H = "a dim hospital ward hallway at night, fluorescent lights humming";
  const sc = [
    { where: W, beat: "hold", secs: 10, visual: "Valentina and Jamal ease open the door of room nine, Jamal wheeling the medication cart slowly inside." },
    { where: W, beat: "two", caption: "JAMAL: She's giving that wall more attention than she's ever given either of us, I swear.", visual: "Jamal taps a clipboard against his palm, nodding toward Goldie, who sits rigid, eyes fixed on the corner." },
    { where: W, beat: "two", caption: "VALENTINA: She hasn't blinked once since we walked in, and look how dark that corner's gotten.", visual: "Valentina and Jamal glance toward Goldie across the room, who sits unmoving, staring into the dark corner." },
    { where: W, beat: "react", secs: 8, visual: "Valentina's hand hovers near the light switch on the wall, not quite touching the dimmed corner's edge." },
    { where: W, beat: "two", caption: "JAMAL: Come on, let's finish the round. She's just old and tired, that's all it is.", visual: "Jamal eases the cart back from bed nine, and he and Valentina step together toward the hallway door." },
    { where: H, solo: "VALENTINA", caption: "VALENTINA: It's half past two already, I should've checked on her an hour ago.", visual: "Valentina walks alone down the ward hallway, fluorescent lights humming, toward bed nine's room." },
    { where: H, beat: "insert", secs: 4, thing: "a digital wall clock showing red digits", reads: "2:30", solo: "VALENTINA", visual: "A close insert of a digital wall clock in the hallway, its red digits glowing." },
    { where: H, solo: "VALENTINA", caption: "VALENTINA: The sheets haven't even moved, like she just stood up and floated off.", visual: "Valentina stands by an empty bed wheeled into the hallway, sheets flat and undisturbed, no body in it." },
    { where: H, beat: "insert", secs: 4, thing: "a folded note in shaky handwriting", solo: "VALENTINA", visual: "The trembling hand lifts a folded note from beneath the flattened pillow on the empty bed." },
    { where: W, caption: "JAMAL: It says the corner was never empty, she says she was only keeping watch.", visual: "Jamal leans close as Valentina unfolds the note fully, both of them reading it in room nine." },
    { where: W, caption: "VALENTINA: She watched it so it wouldn't move, that's what she's telling us.", visual: "Valentina's hand tightens on the note in room nine, her eyes lifting toward the corner." },
    { where: W, beat: "hold", secs: 9, visual: "Jamal and Valentina turn together toward the dark corner of room nine, and go still." },
    { where: W, visual: "In the dark corner of room nine GOLDIE stands facing the wall, her head tilting slowly toward them." },
  ];
  const keep = process.env.ACTED_OPEN_HOLD;
  try {
    delete process.env.ACTED_OPEN_HOLD;
    const written = beatSeconds(sc), on = fitBeats(written, sc);
    assert.ok(on[0] <= 8 && on[11] === written[11], `on: ${on[0]} / ${on[11]} (written ${written[11]})`);
    process.env.ACTED_OPEN_HOLD = "off";
    const off = fitBeats(beatSeconds(sc), sc);
    assert.ok(off[11] > written[11], `off — as before, the slack fills it: ${off[11]}`);
  } finally { if (keep === undefined) delete process.env.ACTED_OPEN_HOLD; else process.env.ACTED_OPEN_HOLD = keep; }
});

test("R5 · V11 · the deed only where the fear face was turned calm and the words are a plain sit, stand or wait; the glance has somewhere to go", () => {
  const scared = "Neither VALENTINA nor JAMAL smiles at any moment: both faces show fear.";
  const hide = openHoldNotes({ words: "Valentina and Jamal hide under the stairs, holding their breath.", a: "VALENTINA", b: "JAMAL", face: scared });
  assert.deepEqual(hide, { face: "", done: "" }, "hiding is afraid: its face as written, nothing added");
  // a film that is not horror has no fear face to turn: nothing added (a romance's dance, a drama's held hands)
  for (const w of ["Mei and Omar dance slowly on the sand.", "Mei and Omar sit in silence, holding hands."]) assert.deepEqual(openHoldNotes({ words: w, a: "MEI", b: "OMAR", face: "" }), { face: "", done: "" }, w);
  // listening: calm, nothing added
  const listen = openHoldNotes({ words: "Valentina and Jamal sit listening to the rain on the window.", a: "VALENTINA", b: "JAMAL", face: scared });
  assert.ok(listen.face.includes("nothing has happened yet") && listen.done === "");
  // a corridor: the glance goes down it
  assert.match(openHoldNotes({ words: "Valentina and Jamal stand in the hospital corridor at night.", a: "VALENTINA", b: "JAMAL", face: scared }).done, /JAMAL glances once down the corridor, then back\./);
});

/* ═════ THE POSTURE ═════ */

test("R12 · RUN_STANDS only where a posture is said, recorded as 'depth'; the stretch's place cleared when a restart drops the stretch", () => {
  assert.ok(ENG.includes("posture: (runStandsHere && postureOn ? RUN_STANDS : \"\") || postureShort("));
  assert.ok(ENG.includes("drawnAs: runStandsHere && postureOn && dealt === \"levels\" ? (\"depth\" as ActedStaging) : dealt };"));
  assert.equal(ENG.split("soloRunPlan = null; runStandsPlace = \"\";").length - 1, 2);
});
