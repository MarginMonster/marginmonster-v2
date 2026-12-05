/* ROUND 13 · 3 — THE SIGHTING'S EYES LAND ON HER (ACTED_SIGHT_GAZE). The tenth film's shot 2 (8.03–11.2 s; scratchpad
 * tenth-film/diag/eyes.md): told "turns to it in profile" with the door "on the LEFT side of the picture", the editor stood the two in
 * a corridor with the door at its near-left edge and turned VALENTINA left in profile — onto the wall — while the patient lay in the
 * frame's lower-left corner; the only read asked "can she be seen" (YES); the clip placed her "far off beyond them" and told the
 * listener "listening and reacting" — her eyelids dropped. The still now says what the eyes land on; a spoken door sighting is read
 * for the eyes (NO → drawn once more, the new one kept only when it reads YES and she can still be seen); the clip says where she is
 * and the listener's eyes are on her. Passed as an option, as `eyes` and `doorSide` are: horror-golden is unchanged with it unset.
 * The tenth film's own sighting words and cast line, word for word. Pure: nothing is drawn. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { sightAsk, sightGazeOn } from "../app/lib/acted-grammar.ts";
import { SIGHT_PICTURE_MAX, drawnTalk, sightEyes, sightEyesTalk, sightGazeAt, sightingPicture } from "../app/lib/acted-staging.ts";
import { parseSightSeen, sightGazeAsk } from "../app/lib/acted-picture.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ENG = fs.readFileSync(path.join(root, "app", "lib", "film-dialogue.server.ts"), "utf8").replace(/\r\n/g, "\n");
const WHO = "the old patient in bed nine";
const ENTRY = "the old patient in bed nine, a frail elderly woman with thin white hair, sunken unmoving eyes fixed on the dark corner,";
const SIGHT2 = "Through the open door, Valentina and Jamal both see the old patient in bed nine facing the dark corner, unmoving.";
const SIDES = [{ name: "VALENTINA", side: "left" }, { name: "JAMAL", side: "right" }];
const MOOD = "Every living person in it looks tense, wary or afraid — nobody smiles, grins or laughs.";
const ROOM = "room nine, a dim hospital room";
const base = { moment: SIGHT2, sides: SIDES, seen: ENTRY, outdoors: false, mood: MOOD, creature: false, ref: "figure" as const, name: WHO, state: "", plain: false, keepPlace: true, room: ROOM };

test("the switch: ACTED_SIGHT_GAZE on unless off — and only where the eyes are said at all (ACTED_SIGHT_EYES on)", () => {
  assert.equal(sightGazeOn({}), true);
  assert.equal(sightGazeOn({ ACTED_SIGHT_GAZE: "off" }), false);
  const on = sightAsk({ words: SIGHT2, who: WHO, entry: ENTRY, spoken: true, refKind: "figure", drawnPortrait: true, doorSide: "left", env: {} });
  assert.equal(on.opts.gaze, true);
  assert.equal(sightAsk({ words: SIGHT2, who: WHO, entry: ENTRY, spoken: true, doorSide: "left", env: { ACTED_SIGHT_GAZE: "off" } }).opts.gaze, undefined);
  assert.equal(sightAsk({ words: SIGHT2, who: WHO, entry: ENTRY, spoken: true, doorSide: "left", env: { ACTED_SIGHT_EYES: "off" } }).opts.gaze, undefined);
  assert.equal(sightAsk({ words: SIGHT2, who: WHO, entry: ENTRY, spoken: false, env: { ACTED_SIGHT_EYES: "behind" } }).opts.gaze, undefined, "drawn from behind: no eyes to say");
});

test("1 · the still: both look INTO that door, at her in the bed — faces to the doorway itself, wherever it stands; the ask fits", () => {
  const on = sightAsk({ words: SIGHT2, who: WHO, entry: ENTRY, spoken: true, refKind: "figure", drawnPortrait: true, doorSide: "left", env: {} });
  const ask = sightingPicture({ ...base, ...on.opts });
  const said = "Both look INTO that door, at her in the bed: it is on the LEFT of the picture; both faces turn to the doorway and stay in view — never the back of a head; JAMAL looks past VALENTINA, never at VALENTINA's face or the lens.";
  assert.ok(ask.includes(said), ask);
  assert.ok(ask.length <= SIGHT_PICTURE_MAX, `${ask.length}`);
  assert.ok(!ask.includes("turns to it in profile") && ask.includes(MOOD) && ask.includes("HOW SHE IS: lying in the bed"));
  // the door on the right: the other one nearer it
  assert.match(sightEyes({ side: "right", door: true, sides: SIDES, gaze: "her in the bed" }), /^Both look INTO that door, at her in the bed: it is on the RIGHT of the picture; both faces turn to the doorway and stay in view — never the back of a head; VALENTINA looks past JAMAL, never at JAMAL's face or the lens\.$/);
  // no side read, a door in the middle, no door at all: round 12's words, as before
  for (const [side, door] of [["", true], ["middle", true], ["left", false]] as const) assert.equal(sightEyes({ side, door, sides: SIDES, gaze: "her in the bed" }), sightEyes({ side, door, sides: SIDES }), `${side}/${door}`);
  // unset: round 12's ask, byte for byte
  const off = sightAsk({ words: SIGHT2, who: WHO, entry: ENTRY, spoken: true, refKind: "figure", drawnPortrait: true, doorSide: "left", env: { ACTED_SIGHT_GAZE: "off" } });
  const { gaze: _g, ...without } = on.opts;
  assert.equal(sightingPicture({ ...base, ...off.opts }), sightingPicture({ ...base, ...without }));
  assert.ok(sightingPicture({ ...base, ...off.opts }).includes("VALENTINA, nearer it, turns to it in profile; JAMAL looks past VALENTINA at it, never at VALENTINA's face; neither at the camera."));
});

test("where the eyes land, in words: her / him, 'in the bed' only with a pose in one, else a name", () => {
  assert.equal(sightGazeAt({ who: WHO, entry: ENTRY, words: SIGHT2, bed: true }), "her in the bed");
  assert.equal(sightGazeAt({ who: WHO, entry: ENTRY, words: SIGHT2 }), "her");
  assert.equal(sightGazeAt({ who: "THE OLD MAN IN ROOM FOUR", entry: "THE OLD MAN IN ROOM FOUR, a retired sailor", bed: false }), "him");
  assert.equal(sightGazeAt({ who: "THE THING IN THE CELLAR", entry: "", words: "Far off they see the thing in the cellar." }), "THE THING IN THE CELLAR");
});

test("2 · the gaze read: one image, one word — and in the engine, drawn once more at most, the first kept unless the new one reads YES and she is seen", () => {
  assert.equal(sightGazeAsk("lying"), "Look at this film frame. A person lies in a bed seen through a door. Are BOTH people in front looking AT that person — eyes and faces aimed into the doorway, not at a wall, the floor, each other or the camera — with each face still at least partly in view, not only the back of a head? Answer with ONE word: YES or NO.");
  assert.ok(sightGazeAsk("seated").includes("A person sits far off, seen through a door.") && sightGazeAsk(null).includes("Someone is seen far off, through a door."));
  assert.deepEqual(["YES", "No.", "maybe"].map(parseSightSeen), [true, false, null]);
  // a spoken door sighting only; never a second redraw (sightDraws); the second kept only on YES and not unseen
  assert.ok(ENG.includes("const gazeSaid = (doorSide === \"left\" || doorSide === \"right\") && keepPlace && sightSides.some((p) => p.side === doorSide) && sightSides.some((p) => (p.side === \"left\" || p.side === \"right\") && p.side !== doorSide);"));
  assert.ok(ENG.includes("if (pic && sightNew.opts.gaze && gazeSaid && !silent && !behindHere && !plain && !sightShadow && seenThroughDoor(s.words)) {"));
  assert.ok(ENG.includes("if (eyesRead === false && sightDraws < 2) {"));
  assert.ok(ENG.includes("if (again && eyesAgain === true && seenAgain !== false) { pic = again;"));
  assert.ok(ENG.includes("console.log(`[testmovie] shot ${i + 1}: the sighting — gaze (NO): drawn once more`);"));
  assert.ok(ENG.includes("let sightDraws = 0;\n          const drawSight = async (): Promise<string> => {\n            sightDraws++;"));
  // after the seen read, before the picture is kept
  assert.ok(ENG.indexOf("const gazeAsk = sightGazeAsk(") > ENG.indexOf("const seenAsk = sightSeenAsk(sightNew.pose.kind);") && ENG.indexOf("const gazeAsk = sightGazeAsk(") < ENG.indexOf("sightings[i] = { url: pic, words: s.words"));
});

test("3 · the clip: both keep their eyes on her in the bed through the door on its side, never each other, never down; the listener's eyes on her", () => {
  const gaze = { at: "her in the bed", door: true, side: "left" as const };
  assert.equal(sightEyesTalk({ who: WHO, speaker: "JAMAL", other: "VALENTINA", pr: "her", gaze }), "Both keep their eyes on her in the bed through the door at the LEFT of the picture as it is said — never each other, never down.");
  assert.equal(sightEyesTalk({ who: WHO, speaker: "JAMAL", other: "", pr: "her", gaze }), "JAMAL keeps the eyes on her in the bed through the door at the LEFT of the picture as it is said — never down, never the camera.");
  assert.equal(sightEyesTalk({ who: WHO, speaker: "JAMAL", other: "VALENTINA", gaze: { at: "her", door: true, side: "middle" } }), "Both keep their eyes on her through the door behind them as it is said — never each other, never down.");
  // unset: round 12's words
  assert.equal(sightEyesTalk({ who: WHO, speaker: "JAMAL", other: "VALENTINA", pr: "her" }), `Both watch ${WHO} as it is said, never each other.`);
  const talk = (listen?: string) => drawnTalk({ speaker: "JAMAL", side: "right", other: "VALENTINA", otherSide: "left", line: "I swear she hasn't blinked once since I checked on her an hour ago.", deliver: "Deliver it quiet.", ...(listen ? { listen } : {}) });
  assert.ok(talk("eyes on her in the bed").includes("VALENTINA, on the LEFT, stays SILENT the whole time — mouth closed, eyes on her in the bed. No second voice"));
  // (the repair — both reviews: never a bare "her", which came straight after "only VALENTINA's mouth moves" — "her in the bed", else her name)
  assert.equal(sightGazeAt({ who: WHO, entry: ENTRY, words: SIGHT2, bed: true, named: true }), "her in the bed");
  assert.equal(sightGazeAt({ who: WHO, entry: ENTRY, words: SIGHT2, named: true }), WHO);
  assert.ok(ENG.includes("...(sightGaze ? { listen: `eyes on ${sightGaze.them}` } : {}) })"));
  assert.ok(talk().includes("stays SILENT the whole time — mouth closed, listening and reacting. No second voice"), "unset: as before");
  // the engine: the side kept on the sighting's record (restored on a restart), told to the clip; the listener only in a spoken sighting
  assert.ok(ENG.includes("...(sightNew.opts.gaze && doorSide ? { side: doorSide } : {}) };"));
  assert.ok(ENG.includes("...(v.side === \"left\" || v.side === \"right\" || v.side === \"middle\" ? { side: v.side } : {}) };"));
  assert.ok(ENG.includes("const sightGaze = sighted && sightGazeAsked && sightGazeAsked.eyes === \"on\" && sightGazeAsked.opts.gaze"));
  assert.ok(ENG.includes("const eyesSaid = sightEyesTalk({ who: sighted.who, speaker, other: otherName, pr: pronounOf(sighted.entry, sighted.words), ...(sightGaze ? { gaze: sightGaze } : {}) });"));
});
