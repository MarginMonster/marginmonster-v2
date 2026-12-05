/* ROUND 14 · S2 · P3 — THE SIGHTING WHEN THE DOOR IS STRAIGHT AHEAD OF THE TWO (ACTED_SIGHT_AHEAD).
 * The eleventh film, "The Woman Who Wouldn't Blink", 2026-12-05 — shot 3 (scratchpad eleventh-film/seeds/seed03.jpg, and its real
 * clip words in eleventh-film/real-prompts.md): "Through the open door, Valentina and Jamal watch the old patient in bed nine sit
 * rigid, staring into her dark corner." — VALENTINA speaks. The picture it was an edit of had its one plain door straight behind
 * the two (read MIDDLE). Told "both turn their heads to look back at it, heads apart" AND to keep "both people exactly as they are
 * … with the same faces", the editor swivelled both chairs to the door and twisted both heads back over the shoulder, to the lens;
 * nothing read the still for it; and its clip — "through the door behind them", "faces in view" — agreed with the wrong picture.
 *
 * Two test draws with the words pinned here came back right (scratchpad r14/calib/sight-profile-1.jpg, -2.jpg): JAMAL's back and
 * the back of his head, VALENTINA turned a little less, her face in profile aimed into the doorway, the patient plain in her bed
 * beyond. So, only with ACTED_SIGHT_EYES "on", ACTED_SIGHT_GAZE on, the place kept, the words through a door and the door read
 * MIDDLE:
 *   · the still turns the two to the door — the shot's ONE speaker in profile, a wordless shot's two from behind; both kept where
 *     they are, "only turned round"; the room "through the door ALREADY in the photo behind the two";
 *   · it is read once (since the calibration: "is any of them LOOKING BACK AT THE CAMERA" — YES is NOT turned), drawn once more at
 *     most, the second kept only when it reads turned with her still seen — else the FIRST, and then its clip is told the words as
 *     before with the door "in the MIDDLE of the picture", never the ahead words over a picture that did not turn;
 *   · the still that turned them is kept apart like round 12's from-behind picture, restored on a restart, and its clip says so;
 *   · the speaker's calm head rides along as a third picture where the draw takes one (ACTED_SIGHT_AHEAD_FACE).
 * Pure pieces by their values, word for word; the engine by its source text. Nothing is read, drawn or filmed here. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { deliverLine, feelingOf, fitSpoken, horrorFace, horrorTone, sightAheadOn, sightAsk, soundRule } from "../app/lib/acted-grammar.ts";
import {
  KEEP_FRAME_TURNED, REVEAL_STAY, SIGHT_PICTURE_MAX, drawnTalk, sightAheadEyes, sightAheadFor, sightAheadRules, sightAheadStay, sightDoorAt, sightEyes, sightEyesTalk,
  sightMomentKept, sightPlaceNote, sightingPicture, stagedRules,
} from "../app/lib/acted-staging.ts";
import { TOWARD_STAY, parseDoorSide, parseSightAhead, parseSightSeen, prOfSex, sightAheadAgain, sightAheadAsk, sightAheadFaceOn, sightAheadKeep, sightAheadSaid, sightAheadTold, sightGazeAsk, towardClipNotes } from "../app/lib/acted-picture.ts";
import { KLING_PROMPT_MAX, clipRules } from "../app/lib/clip-prompt.ts";
// (S4 — what the review of S2 asked for: an ask that gave up its third-picture clause is sent without the third picture)
import { sightThirdSaid } from "../app/lib/acted-staging.ts";
// (the repair pass — what a read decided is put on the shot's record)
import { shotLookWith } from "../app/lib/acted-picture.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ENG = fs.readFileSync(path.join(root, "app", "lib", "film-dialogue.server.ts"), "utf8").replace(/\r\n/g, "\n");
const count = (hay: string, needle: string): number => hay.split(needle).length - 1;

/* the eleventh film's own words, word for word */
const WHO = "the old patient in bed nine";
const ENTRY = "the old patient in bed nine, a frail elderly woman with thin white hair and sunken eyes with one wet glint, wearing a faded hospital gown,";
const SHOT3 = "Through the open door, Valentina and Jamal watch the old patient in bed nine sit rigid, staring into her dark corner.";
const LINE3 = "It's not the silence, it's the way she stares, like she's waiting on something in there.";
const SIDES = [{ name: "JAMAL", side: "left" }, { name: "VALENTINA", side: "right" }];
const PR = { VALENTINA: "her", JAMAL: "his" } as const;
const MOOD = "Every living person in it looks tense, wary or afraid — nobody smiles, grins or laughs.";
const ROOM = "room nine, a dark hospital patient room with an empty bed and a shadowed corner";
const base = { moment: SHOT3, sides: SIDES, seen: ENTRY, outdoors: false, mood: MOOD, creature: false, ref: "figure" as const, name: WHO, state: "", plain: false, keepPlace: true, room: ROOM };
/** shot 3 as the engine asks: spoken, VALENTINA, the door read MIDDLE */
const asked = (more: Record<string, unknown> = {}) => sightAsk({ words: SHOT3, who: WHO, entry: ENTRY, spoken: true, refKind: "figure", drawnPortrait: true, doorSide: "middle", speaker: "VALENTINA", aheadWith: { pr: PR }, env: {}, ...more });

/* the sentences, as the two test draws were told them */
const EYES_SPOKEN = "Both have TURNED to that door and look INTO it, at her in the bed: we see them from behind and a little to the side, the open doorway beyond them — JAMAL's back and the back of his head; VALENTINA turned a little less, her face in PROFILE (brow, nose, lips, chin) aimed into the doorway; no face turns to the camera.";
const EYES_WORDLESS = "Both have TURNED to that door and look INTO it, at her in the bed: we see them from behind, the open doorway beyond them — the backs of their heads, at most the edge of a cheek; no face turns to the camera.";
const EYES_ROUND12 = "Both look the SAME way, at it: it is deep beyond them, through the door already there behind them; both turn their heads to look back at it, heads apart, eyes on the door — never on each other's face, neither at the camera.";
const PLACE_AHEAD = "They are in ANOTHER room, through the door ALREADY in the photo behind the two, now well open: their own room (room nine), dim, never brighter than here; only a slice shows past the door frame — its edge, the bed, and their small shape sitting up in it.";
/** THE ASK THAT WAS DRAWN (scratchpad r14/calib/sight-profile-1.prompt.txt — 2,467 characters), sentence by sentence */
const DRAWN = [
  "Edit this photo, a frame from a live-action horror film. Keep the camera and the framing, every window, door and lamp, the furniture and both people where they are, in the same hair and clothes — only turned round, as said below.",
  "THE PLACE STAYS EXACTLY AS IN THE PHOTO — its walls, doors and far end; nothing is built into it: no new room, wall, doorway or window.",
  PLACE_AHEAD,
  "JAMAL is the one on the left; VALENTINA is the one on the right.",
  `Add one thing — what the two of them SEE at this moment of the story (its words say WHAT it is and WHERE): ${SHOT3}`,
  "Show it like this, and no nearer: FAR OFF beyond the two of them: deep in the picture and small in the frame, yet plainly there — never between them and the camera, never nearer than these words put it, and well inside the picture.",
  "HOW SHE IS: sitting up in the bed, propped against the pillow, the sheet over her legs, her face turned toward the dark corner of the room — never toward the door or the camera; never standing, never out of the bed.",
  "It is the figure in the SECOND picture — WHO it is only: its face, hair and clothes, never its pose; nothing else of that picture comes with it.",
  EYES_SPOKEN,
  MOOD,
  "Everyone in the picture is fully clothed in ordinary clothes.",
  "Nothing in the picture glows unless it is a light — a lamp, a torch, a screen, the moon: a pale figure is lit only by the lights that are there, never from within.",
  "Dim, yet a person sitting there reads at a glance: the head and the pale face in profile, caught by the light from the doorway. No blood, no gore, no wounds.",
  "It is PHOTOGRAPHED: caught on 35mm film, underexposed, grainy, a little soft. Never CGI, never a 3D render, never an illustration, never a clean studio look.",
  "No text anywhere.",
].join(" ");

test("the switch: ACTED_SIGHT_AHEAD on unless off — and the third picture's own, ACTED_SIGHT_AHEAD_FACE", () => {
  assert.equal(sightAheadOn({}), true);
  assert.equal(sightAheadOn({ ACTED_SIGHT_AHEAD: "on" }), true);
  assert.equal(sightAheadOn({ ACTED_SIGHT_AHEAD: "off" }), false);
  assert.equal(sightAheadOn({ ACTED_SIGHT_AHEAD: " OFF " }), false);
  assert.equal(sightAheadFaceOn({}), true);
  assert.equal(sightAheadFaceOn({ ACTED_SIGHT_AHEAD_FACE: "off" }), false);
  assert.equal(sightAheadFaceOn({ ACTED_SIGHT_AHEAD: "off" }), true, "its own switch");
});

test("sightAsk: `ahead` only with the eyes on, the gaze on and the door read MIDDLE — a spoken shot only when its one speaker is named", () => {
  // the eleventh film's shot 3: VALENTINA speaks
  assert.deepEqual(asked().opts.ahead, { speaker: "VALENTINA", pr: PR });
  assert.deepEqual(asked({ aheadWith: null }).opts.ahead, { speaker: "VALENTINA" });
  // …her calm head riding along is said only of a speaker
  assert.deepEqual(asked({ aheadWith: { pr: PR, face: true } }).opts.ahead, { speaker: "VALENTINA", pr: PR, face: true });
  // a wordless shot: nobody is in profile — whatever name was handed over
  assert.deepEqual(asked({ spoken: false, speaker: "VALENTINA", aheadWith: { face: true } }).opts.ahead, { speaker: "" });
  assert.deepEqual(sightAsk({ words: SHOT3, who: WHO, entry: ENTRY, doorSide: "middle", env: {} }).opts.ahead, { speaker: "" });
  // a SPOKEN shot with no speaker named — two speak in it, or its speaker is not one of the two: never (a mouth that speaks must be seen)
  assert.equal(asked({ speaker: "" }).opts.ahead, undefined);
  assert.equal(asked({ speaker: undefined }).opts.ahead, undefined);
  // each switch it stands on, and every other door
  assert.equal(asked({ env: { ACTED_SIGHT_AHEAD: "off" } }).opts.ahead, undefined);
  assert.equal(asked({ env: { ACTED_SIGHT_GAZE: "off" } }).opts.ahead, undefined);
  assert.equal(asked({ env: { ACTED_SIGHT_EYES: "off" } }).opts.ahead, undefined);
  for (const doorSide of ["left", "right", "", null, undefined] as const) assert.equal(asked({ doorSide }).opts.ahead, undefined, String(doorSide));
  // ACTED_SIGHT_EYES=behind: a wordless one is drawn from behind the two, as round 12 has it — a spoken one keeps the eyes "on"
  assert.equal(asked({ spoken: false, env: { ACTED_SIGHT_EYES: "behind" } }).opts.ahead, undefined);
  assert.deepEqual(asked({ env: { ACTED_SIGHT_EYES: "behind" } }).opts.ahead, { speaker: "VALENTINA", pr: PR });
  // off: the options exactly as round 13 gave them — nothing else of what it answers moves
  const on = asked(), off = asked({ env: { ACTED_SIGHT_AHEAD: "off" } });
  const { ahead: _a, ...rest } = on.opts;
  assert.deepEqual(off.opts, rest);
  assert.deepEqual(Object.keys(off.opts), ["pose", "eyes", "doorSide", "gaze"]);
  assert.deepEqual([on.pose, on.bust, on.behind, on.eyes], [off.pose, off.bust, off.behind, off.eyes]);
});

test("is it an ahead sighting: every condition, asked the same way by the still's builder and by the engine", () => {
  const opts = asked().opts;
  const yes = { ...opts, keepPlace: true, moment: SHOT3 };
  assert.equal(sightAheadFor(yes), true);
  assert.equal(sightAheadFor({ ...yes, keepPlace: false }), false, "the place not kept: no door is said");
  assert.equal(sightAheadFor({ ...yes, moment: "Far down the corridor, Valentina and Jamal see the old patient in bed nine." }), false, "not through a door");
  assert.equal(sightAheadFor({ ...yes, ahead: null }), false);
  assert.equal(sightAheadFor({ ...yes, doorSide: "left" }), false);
  assert.equal(sightAheadFor({ ...yes, gaze: false }), false);
  assert.equal(sightAheadFor({ ...yes, eyes: null }), false);
  assert.equal(sightAheadFor({ ...yes, plain: true }), false, "never a genre's plain figure");
  assert.equal(sightAheadFor({ ...yes, shadow: true }), false, "never a shadow on the cloth");
  assert.equal(sightAheadFor({}), false);
});

test("sightEyes · the new branch: spoken — the speaker in profile, the other from behind; wordless — the backs of both heads; without `ahead` the pinned middle sentence, untouched", () => {
  const at = { side: "middle" as const, door: true, sides: SIDES, gaze: "her in the bed" };
  assert.equal(sightEyes({ ...at, ahead: { speaker: "VALENTINA", pr: PR } }), EYES_SPOKEN);
  assert.equal(sightEyes({ ...at, ahead: { speaker: "" } }), EYES_WORDLESS);
  assert.equal(sightEyes({ ...at, ahead: {} }), EYES_WORDLESS);
  // the other way round: JAMAL speaks
  assert.equal(sightEyes({ ...at, ahead: { speaker: "JAMAL", pr: PR } }), "Both have TURNED to that door and look INTO it, at her in the bed: we see them from behind and a little to the side, the open doorway beyond them — VALENTINA's back and the back of her head; JAMAL turned a little less, his face in PROFILE (brow, nose, lips, chin) aimed into the doorway; no face turns to the camera.");
  // a sex the film does not know is not guessed; a listener whose side is not known is not named
  assert.equal(sightEyes({ ...at, ahead: { speaker: "VALENTINA", pr: { VALENTINA: "their" } } }), "Both have TURNED to that door and look INTO it, at her in the bed: we see them from behind and a little to the side, the open doorway beyond them — JAMAL's back and the back of the head; VALENTINA turned a little less, the face in PROFILE (brow, nose, lips, chin) aimed into the doorway; no face turns to the camera.");
  assert.equal(sightEyes({ ...at, sides: [], ahead: { speaker: "VALENTINA", pr: PR } }), "Both have TURNED to that door and look INTO it, at her in the bed: we see them from behind and a little to the side, the open doorway beyond them — the other one's back and the back of the head; VALENTINA turned a little less, her face in PROFILE (brow, nose, lips, chin) aimed into the doorway; no face turns to the camera.");
  // the speaker's own face, where a third picture rides along — its number said; none: not a word of it
  assert.equal(sightEyes({ ...at, ahead: { speaker: "VALENTINA", pr: PR, face: 3 } }), EYES_SPOKEN.replace("aimed into the doorway;", "aimed into the doorway — her face is the one in reference image 3;"));
  assert.equal(sightEyes({ ...at, ahead: { speaker: "VALENTINA", pr: PR, face: 0 } }), EYES_SPOKEN);
  assert.equal(sightEyes({ ...at, ahead: { speaker: "", face: 3 } }), EYES_WORDLESS, "nobody speaks: nobody's face");
  // the sentence itself, from its parts
  assert.equal(sightAheadEyes({ at: "her in the bed", speaker: "VALENTINA", other: "JAMAL", pr: "her", otherPr: "his" }), EYES_SPOKEN);
  assert.equal(sightAheadEyes({ at: "her in the bed" }), EYES_WORDLESS);
  for (const words of [EYES_SPOKEN, EYES_WORDLESS]) assert.ok(words.includes("the open doorway beyond them") && !words.includes("between them") && !/look back|faces in view|heads apart/.test(words));
  // WITHOUT `ahead`: round 12's middle sentence, byte for byte (tests/acted-round12-repair.test.ts, acted-round13-gaze.test.ts pin it too)
  assert.equal(sightEyes(at), EYES_ROUND12);
  assert.equal(sightEyes({ ...at, ahead: null }), EYES_ROUND12);
  assert.equal(sightEyes({ side: "middle", door: true, sides: SIDES }), EYES_ROUND12);
  // `ahead` never reaches another door, a place with no door, or a sighting whose eyes are not said as what they land on
  for (const side of ["left", "right", ""] as const) assert.equal(sightEyes({ ...at, side, ahead: { speaker: "VALENTINA", pr: PR } }), sightEyes({ ...at, side }), side);
  assert.equal(sightEyes({ ...at, door: false, ahead: { speaker: "VALENTINA", pr: PR } }), sightEyes({ ...at, door: false }));
  assert.equal(sightEyes({ side: "middle", door: true, sides: SIDES, ahead: { speaker: "VALENTINA", pr: PR } }), EYES_ROUND12, "no gaze said: as round 12");
  // her / his from what the film knows of each one's sex
  assert.deepEqual(["f", "m", null, undefined].map((s) => prOfSex(s as "f" | "m" | null | undefined)), ["her", "his", "their", "their"]);
});

test("the still's ask for this film's shot 3: the words that were drawn — inside SIGHT_PICTURE_MAX, the moment kept", () => {
  const ask = sightingPicture({ ...base, ...asked().opts });
  // the ask the two test draws were made with, less its mood sentence: 2,467 characters do not fit what both editors read
  assert.equal(DRAWN.length, 2467);
  assert.equal(ask, DRAWN.replace(` ${MOOD}`, ""));
  assert.equal(ask.length, 2379);
  assert.ok(ask.length <= SIGHT_PICTURE_MAX);
  assert.ok(ask.includes(SHOT3), "the moment whole");
  // the three things said another way, each word for word
  assert.ok(ask.startsWith(`${KEEP_FRAME_TURNED} THE PLACE STAYS EXACTLY AS IN THE PHOTO`));
  assert.equal(KEEP_FRAME_TURNED, "Edit this photo, a frame from a live-action horror film. Keep the camera and the framing, every window, door and lamp, the furniture and both people where they are, in the same hair and clothes — only turned round, as said below.");
  assert.ok(ask.includes(PLACE_AHEAD) && ask.includes(EYES_SPOKEN));
  // …and none of what the eleventh film's still was told
  // (…nor "the open doorway between them": MIDDLE is the whole middle third — the two may both be on one side of it)
  for (const was of ["look back", "heads apart", "the same faces", "exactly as they are", "along this place's side", "faces in view", "doorway between them", "three-quarters"]) assert.ok(!ask.includes(was), was);
  // the place note by itself: `ahead` — the door behind the two; unset — round 6's sentence, as it was
  const pose = asked().opts.pose!;
  assert.ok(sightPlaceNote({ moment: SHOT3, room: ROOM, short: true, pose, ahead: true }).endsWith(PLACE_AHEAD));
  assert.ok(sightPlaceNote({ moment: SHOT3, room: ROOM, short: true, pose }).includes("through a door ALREADY in the photo along this place's side, now well open: their own room (room nine)"));
  assert.ok(sightPlaceNote({ moment: SHOT3, room: ROOM, ahead: true }).includes("through the door ALREADY in the photo behind the two, now partly open"), "no pose: partly open, as before");
  assert.equal(sightPlaceNote({ moment: "Far off they see her.", room: ROOM, ahead: true }), sightPlaceNote({ moment: "Far off they see her.", room: ROOM }), "not through a door: nothing of a door");
});

test("the still's ask: the wordless one; the speaker's calm head as the THIRD picture; the editor that takes one picture is never told of it", () => {
  // nobody speaks: the backs of both heads — it fits whole, its mood sentence too
  const wordless = sightingPicture({ ...base, ...asked({ spoken: false }).opts });
  assert.ok(wordless.includes(EYES_WORDLESS) && wordless.includes(MOOD) && wordless.includes(SHOT3) && wordless.includes(PLACE_AHEAD));
  assert.ok(wordless.startsWith(KEEP_FRAME_TURNED) && wordless.length <= SIGHT_PICTURE_MAX, `${wordless.length}`);
  // her calm head rides along: said where the two look, as "reference image 3" — the figure's own picture is the second
  const face = asked({ aheadWith: { pr: PR, face: true } }).opts;
  const three = sightingPicture({ ...base, ...face });
  assert.ok(three.includes("VALENTINA turned a little less, her face in PROFILE (brow, nose, lips, chin) aimed into the doorway — her face is the one in reference image 3; no face turns to the camera."));
  assert.ok(three.includes("It is the figure in the SECOND picture"));
  assert.ok(three.length <= SIGHT_PICTURE_MAX, `${three.length}`);
  // (its words cost the moment its tail — "staring into her dark corner", which the pose sentence says: three quarters of it kept, the one seen named)
  const said = /\(its words say WHAT it is and WHERE\): (.*?) Show it like this/.exec(three)?.[1] || "";
  assert.ok(sightMomentKept(SHOT3, said, WHO), said);
  assert.ok(three.includes("her face turned toward the dark corner of the room"));
  // no picture of the figure rides along — one picture, the editor that takes one: never a word of a third
  const one = sightingPicture({ ...base, ref: null, ...face });
  assert.ok(!one.includes("reference image") && one.includes(EYES_SPOKEN) && one.length <= SIGHT_PICTURE_MAX, `${one.length}`);
});

test("off, and every case that is not an ahead one: the ask as round 13 built it, byte for byte", () => {
  const on = asked().opts;
  const { ahead: _a, ...without } = on;
  const was = sightingPicture({ ...base, ...without });
  assert.equal(sightingPicture({ ...base, ...asked({ env: { ACTED_SIGHT_AHEAD: "off" } }).opts }), was);
  assert.ok(was.includes(EYES_ROUND12) && was.includes("both people exactly as they are, each where they stand, with the same faces, hair and clothes.") && was.includes("along this place's side"));
  assert.equal(was.length, 2383, "the eleventh film's own ask, as it was sent");
  // `ahead` handed over where its other conditions do not hold: nothing of it is said
  assert.equal(sightingPicture({ ...base, ...on, keepPlace: false }), sightingPicture({ ...base, ...without, keepPlace: false }), "the place not kept");
  assert.equal(sightingPicture({ ...base, ...on, doorSide: "left" }), sightingPicture({ ...base, ...without, doorSide: "left" }), "a door on one side: round 13's words");
  assert.equal(sightingPicture({ ...base, ...on, gaze: null }), sightingPicture({ ...base, ...without, gaze: null }), "the gaze off");
  assert.equal(sightingPicture({ ...base, ...on, plain: true }), sightingPicture({ ...base, ...without, plain: true }), "a genre's plain figure");
  assert.equal(sightingPicture({ ...base, ...on, shadow: true }), sightingPicture({ ...base, ...without, shadow: true }), "a shadow on the cloth");
  const far = "Far down the corridor, Valentina and Jamal see the old patient in bed nine sit rigid.";
  assert.equal(sightingPicture({ ...base, ...on, moment: far }), sightingPicture({ ...base, ...without, moment: far }), "not through a door");
});

test("the read: one image, one word — and which picture is kept, on every combination", () => {
  // (CHANGED ON PURPOSE — the calibration of S2's read, 2026-12-05. The first words, "Are BOTH people in front turned TOWARD that
  //  doorway … with NO face turned to the camera?", answered NO to all six real pictures they were put to, the two proven right
  //  draws included: a face in profile was taken for a face turned to the camera. The question now asks for the FAULT itself, and
  //  was measured on the same pictures with exactly these words: the film's failed still (seed03) YES; the two proven draws NO, NO;
  //  three draws of the ask the engine now builds NO, NO, and — her face three-quarters to us — YES; the station's own picture
  //  and the reveal seen from behind NO. The optional `kind` stays for its callers; it no longer changes the words.)
  const AHEAD_ASK = "Look at this film frame. Look only at the people nearest the camera. Is any of them LOOKING BACK AT THE CAMERA — the face turned toward us, the eyes on the lens or on something on our side? A face seen from the side, or the back of a head, is NOT looking at the camera. Answer with ONE word: YES or NO.";
  assert.equal(sightAheadAsk("seated"), AHEAD_ASK);
  assert.equal(sightAheadAsk("lying"), AHEAD_ASK);
  assert.equal(sightAheadAsk(null), AHEAD_ASK);
  assert.equal(sightAheadAsk(), AHEAD_ASK);
  // its own question: the gaze read asks for each face in view, which the right picture of a door straight ahead would fail
  assert.ok(sightGazeAsk("seated").includes("with each face still at least partly in view, not only the back of a head") && !sightAheadAsk("seated").includes("in view"));
  assert.ok(!/each other|smil/i.test(sightAheadAsk("seated")), "the turn only — never each other, never a face's mood");
  // …and its answer is read the other way round: YES — somebody looks back at us — is NOT turned to the door; NO is turned; anything
  // else is no read. So `true` still means "the two are turned to the door" in everything after it.
  assert.deepEqual(["YES", "Yes.", " yes, the woman", "NO", "No.", "maybe", "", null, undefined].map(parseSightAhead), [false, false, false, true, true, null, null, null, null]);
  // the older reads' parser is as it was (the "can she be seen" read of the second picture still goes through it)
  assert.deepEqual(["YES", "No.", "maybe", ""].map(parseSightSeen), [true, false, null, null]);
  // drawn once more: only on a clear NO, and only when no second picture was drawn for this sighting already
  assert.equal(sightAheadAgain(false, 1), true);
  assert.equal(sightAheadAgain(false, 2), false, "the 'can she be seen' read already bought one");
  for (const first of [true, null, undefined]) assert.equal(sightAheadAgain(first, 1), false, String(first));
  // which is kept: the second only on NO → YES with her still seen; never neither
  const kept: Record<string, "first" | "second"> = {};
  for (const first of [true, false, null]) for (const second of [true, false, null, undefined]) for (const seen of [true, false, null]) kept[`${first}/${second}/${seen}`] = sightAheadKeep(first, second, seen);
  for (const [k, v] of Object.entries(kept)) assert.equal(v, k === "false/true/true" || k === "false/true/null" ? "second" : "first", k);
  assert.equal(sightAheadKeep(false, true), "second");
  // what its clip is then told: the ahead words on YES or no answer, or when the second was kept; today's words on a NO that stood
  assert.equal(sightAheadTold(true), "yes");
  assert.equal(sightAheadTold(null), "yes");
  assert.equal(sightAheadTold(undefined), "yes");
  assert.equal(sightAheadTold(false, true, null), "yes");
  assert.equal(sightAheadTold(false, true, true), "yes");
  assert.equal(sightAheadTold(false, true, false), "no", "the second turned them and lost her: the first is kept");
  assert.equal(sightAheadTold(false, false), "no");
  assert.equal(sightAheadTold(false, null), "no");
  assert.equal(sightAheadTold(false), "no", "not drawn again, or the second did not come");
  // what the shot's record says — under `ahead`
  assert.equal(sightAheadSaid(true), "YES");
  assert.equal(sightAheadSaid(null), "no read - kept");
  assert.equal(sightAheadSaid(false, true), "NO - drawn once more: YES");
  assert.equal(sightAheadSaid(false, true, { seenSecond: true }), "NO - drawn once more: YES");
  assert.equal(sightAheadSaid(false, true, { seenSecond: false }), "NO - drawn once more: YES, but the one they see cannot be seen - the first is kept, its door said in the MIDDLE of the picture");
  assert.equal(sightAheadSaid(false, false), "NO - drawn once more: NO - the first is kept, its door said in the MIDDLE of the picture");
  assert.equal(sightAheadSaid(false, null), "NO - drawn once more: no read - the first is kept, its door said in the MIDDLE of the picture");
  assert.equal(sightAheadSaid(false), "NO - the second picture did not come: the first is kept, its door said in the MIDDLE of the picture");
  assert.equal(sightAheadSaid(false, undefined, { notAgain: true }), "NO - not drawn again (a second picture was already drawn): the first is kept, its door said in the MIDDLE of the picture");
  for (const said of [sightAheadSaid(false, true, { seenSecond: false }), sightAheadSaid(false, undefined, { notAgain: true })]) assert.ok(said.length <= 200, "a record keeps 200 characters");
});

test("a reader that answers CENTER / CENTRE means the middle — behind the same switch", () => {
  assert.deepEqual(["CENTER", "centre.", " Center third", "MIDDLE"].map((t) => parseDoorSide(t, {})), ["middle", "middle", "middle", "middle"]);
  assert.deepEqual(["CENTER", "centre.", "MIDDLE", "LEFT"].map((t) => parseDoorSide(t, { ACTED_SIGHT_AHEAD: "off" })), ["", "", "middle", "left"]);
  // every other answer as it always read (and a caller that hands over no switches gets the process's)
  assert.deepEqual(["LEFT", "right.", " MIDDLE", "NONE", "", "Left third", "the centre of attention"].map((t) => parseDoorSide(t, {})), ["left", "right", "middle", "", "", "left", ""]);
  assert.equal(parseDoorSide("MIDDLE"), "middle");
});

test("the clip's pieces: where a door read MIDDLE is, as its KEPT still read — YES, NO, and unset as before", () => {
  // the look-note's place for her
  assert.equal(sightDoorAt({ door: true, side: "middle", ahead: "yes" }), "through the open doorway in the MIDDLE of the picture");
  assert.equal(sightDoorAt({ door: true, side: "middle", ahead: "no" }), "through the door in the MIDDLE of the picture");
  assert.equal(sightDoorAt({ door: true, side: "middle" }), "through the door behind them");
  assert.equal(sightDoorAt({ door: true, side: "middle", ahead: null }), "through the door behind them");
  assert.equal(sightDoorAt({ door: true, side: "left", ahead: "yes" }), "through the door at the LEFT of the picture", "a door on one side is said as it was");
  assert.equal(sightDoorAt({ door: false, side: "middle", ahead: "yes" }), "");
  // both pairs of eyes — YES: the doorway is said once, in the look-note; here, "that doorway"
  const gaze = { at: "her in the bed", door: true, side: "middle" as const };
  assert.equal(sightEyesTalk({ who: WHO, speaker: "VALENTINA", other: "JAMAL", pr: "her", gaze: { ...gaze, ahead: "yes" } }), "Both keep their eyes on her in the bed through that doorway as it is said — never each other, never down.");
  assert.equal(sightEyesTalk({ who: WHO, speaker: "VALENTINA", other: "JAMAL", pr: "her", gaze: { ...gaze, ahead: "no" } }), "Both keep their eyes on her in the bed through the door in the MIDDLE of the picture as it is said — never each other, never down.");
  assert.equal(sightEyesTalk({ who: WHO, speaker: "VALENTINA", other: "JAMAL", pr: "her", gaze }), "Both keep their eyes on her in the bed through the door behind them as it is said — never each other, never down.");
  assert.equal(sightEyesTalk({ who: WHO, speaker: "VALENTINA", other: "JAMAL", pr: "her", gaze: { ...gaze, side: "left", ahead: "yes" } }), "Both keep their eyes on her in the bed through the door at the LEFT of the picture as it is said — never each other, never down.");
  // where the two stay: as the picture has them — a spoken one only
  assert.equal(sightAheadStay("VALENTINA"), "Both of them stay as the picture has them, turned to that doorway, the side of VALENTINA's face in view.");
  assert.equal(sightAheadStay(""), "");
  const notes = { look: `Keep everyone as in the starting image. ${REVEAL_STAY} As the line is spoken, this happens once.`, lookTight: `${REVEAL_STAY} Tight.`, lookShort: REVEAL_STAY, steady: "The camera stays LOCKED." };
  const turned = sightAheadRules(notes, "VALENTINA");
  assert.deepEqual(turned, { look: `Keep everyone as in the starting image. ${sightAheadStay("VALENTINA")} As the line is spoken, this happens once.`, lookTight: `${sightAheadStay("VALENTINA")} Tight.`, lookShort: sightAheadStay("VALENTINA"), steady: "The camera stays LOCKED." });
  assert.deepEqual(sightAheadRules(notes, ""), notes, "nobody speaks: the rules as they came");
  // …and the pinned line after it then finds nothing of its own to change in a spoken one; a wordless one is told what a sighting from behind is told
  assert.deepEqual(towardClipNotes(turned, { stay: REVEAL_STAY, react: "(none)" }), turned);
  assert.equal(towardClipNotes(notes, { stay: REVEAL_STAY, react: "(none)" }).lookShort, TOWARD_STAY);
});

test("the clip for this film's shot 3, built as the engine builds it: as it was sent; YES — the ahead words; NO — only 'behind them' said another way; each inside Kling's 2,500 with the voice sentence kept", () => {
  const tone = "quiet, admitting something she'd rather not";
  const voiceDesc = " VALENTINA's voice, the SAME in every shot: a woman in her late twenties, soft and soothing, bright and sure of itself, unhurried; American English with a light, natural Latin American accent, never stronger, never gone.";
  const build = (ahead: "yes" | "no" | "") => {
    const face = horrorFace({ name: "VALENTINA", feel: feelingOf({ tone, feel: "unsettled, trying to stay composed" }), eyes: "her in the bed", tone, line: LINE3, held: true, env: {} });
    const talk = drawnTalk({ speaker: "VALENTINA", side: "right", other: "JAMAL", otherSide: "left", line: LINE3, deliver: `${deliverLine(horrorTone(tone))} Nobody smiles at any moment. ${face}`, listen: "eyes on her in the bed" });
    const gaze = { at: "her in the bed", door: true, side: "middle" as const, ...(ahead ? { ahead } : {}) };
    let play = stagedRules(clipRules({ cartoon: false, sing: false, horror: true }), { staging: "apart", event: SHOT3, others: [], sighted: true, sight: WHO, hold: true, sightAt: sightDoorAt(gaze) });
    play = { ...play, steady: `${play.steady} ${sightEyesTalk({ who: WHO, speaker: "VALENTINA", other: "JAMAL", pr: "her", gaze })}` };
    if (ahead === "yes") play = sightAheadRules(play, "VALENTINA");
    play = { ...play, steady: soundRule(play.steady, { silent: false, words: [SHOT3, LINE3] }) };
    return fitSpoken({ lead: "", talk, voiceDesc, spare: "", ...play });
  };
  // AS IT WAS SENT (eleventh-film/real-prompts.md, shot 3): the words that agreed with the twisted picture
  const was = build("");
  assert.equal(was.prompt.length, 2438);
  assert.ok(was.prompt.includes("Both of them stay where they are in the picture, faces in view. As the line is spoken, this happens once: Through the door behind them, already in the picture, is the old patient in bed nine, exactly as the starting picture has them."));
  assert.ok(was.prompt.includes("Both keep their eyes on her in the bed through the door behind them as it is said — never each other, never down."));
  // YES — or no answer: the still turned them to the door
  const yes = build("yes");
  assert.ok(yes.prompt.includes("Both of them stay as the picture has them, turned to that doorway, the side of VALENTINA's face in view. As the line is spoken, this happens once: Through the open doorway in the MIDDLE of the picture, already in the picture, is the old patient in bed nine, exactly as the starting picture has them."));
  assert.ok(yes.prompt.includes("Both keep their eyes on her in the bed through that doorway as it is said — never each other, never down."));
  assert.ok(!yes.prompt.includes("behind them") && !yes.prompt.includes("faces in view"));
  // …her own face words stay (horrorFace, held), and so does the voice sentence: the fitter gives up no more than it did
  assert.ok(yes.prompt.includes("The brows stay drawn together, the eyes steady on her in the bed, never blank; the lips close between the sentences"));
  assert.ok(yes.prompt.includes(voiceDesc.trim()) && yes.gaveUp === was.gaveUp, yes.gaveUp);
  assert.ok(yes.prompt.length <= KLING_PROMPT_MAX, `${yes.prompt.length}`);
  assert.equal(yes.prompt.length, 2496);
  // NO, and the first picture kept: today's words, with only "behind them" said as where the door IS in the picture
  const no = build("no");
  assert.equal(no.prompt, was.prompt.replace("Through the door behind them", "Through the door in the MIDDLE of the picture").replace("through the door behind them", "through the door in the MIDDLE of the picture"));
  assert.ok(no.prompt.includes(REVEAL_STAY) && no.prompt.includes(voiceDesc.trim()) && no.gaveUp === was.gaveUp);
  assert.ok(no.prompt.length <= KLING_PROMPT_MAX, `${no.prompt.length}`);
  // a clip says what IS wanted: nothing new in it names a bad thing
  for (const added of [sightAheadStay("VALENTINA"), sightDoorAt({ door: true, side: "middle", ahead: "yes" }), sightDoorAt({ door: true, side: "middle", ahead: "no" })]) assert.ok(!/\b(?:no|not|never|nobody|without|don't)\b/i.test(added), added);
});

/* ═════ THE ENGINE ═════ */

/** the sighting's own block of the shots' loop: from its `if` to the seed branches */
const sightBlock = (): string => {
  const at = ENG.indexOf("    if (!seedAbs && sightOn && !lastReveal && !runSolo && master?.url && stagingOf(master)) {\n");
  return ENG.slice(at, ENG.indexOf("    const sightedShadow = !!sighted && !!sightings[i]?.shadow;\n", at));
};

test("the engine · the ask: the speaker, her / his and the third picture handed to sightAsk; the pinned asks and the ladder as they were", () => {
  assert.ok(ENG.includes("import { sightAheadOn } from \"./acted-grammar\";\nimport { sightAheadFor, sightAheadRules } from \"./acted-staging\";\nimport { prOfSex, sightAheadAgain, sightAheadAsk, sightAheadFaceOn, sightAheadKeep, sightAheadSaid, sightAheadTold } from \"./acted-picture\";\n"));
  const block = sightBlock();
  const door = block.indexOf("const doorSide = sightPre.eyes === \"on\" && !plain && !sightShadow && seenThroughDoor(s.words) ? parseDoorSide(await readWith(base, DOOR_SIDE_ASK, 8)) : \"\";\n");
  // only with the switch on, the door read MIDDLE, the place kept — never a sighting drawn from behind the two
  const may = block.indexOf("          const aheadMay = sightAheadOn() && doorSide === \"middle\" && keepPlace && !behindHere;\n", door);
  // the shot's ONE speaker, as the still names the two: never where two speak in it, or its speaker is not one of the two
  const who = block.indexOf("          const aheadSpeaker = aheadMay && !silent && !turnB ? [spkA, spkB].find((n) => !!n && fnm(n) === fnm(speaker)) || \"\" : \"\";\n", may);
  // her / his: the page's own word for each first, else read off their look
  const pr = block.indexOf("          const aheadPr = (n: string): \"her\" | \"his\" | \"their\" => { const g = (opts.castGenders || []).find((x) => nameTok(x.name) === nameTok(n))?.gender; return prOfSex(g === \"f\" || g === \"m\" ? g : genderOfDescription(castLooks[firstName(n)] || \"\")); };\n", who);
  // the speaker's CALM head — only one this film has made, only beside the figure's own picture, only with its switch
  // (CHANGED ON PURPOSE — S4, the review of S2. It was: `const aheadHead = aheadMay && !!aheadSpeaker && !!ref && sightAheadFaceOn()
  //  ? await calmFaceFor(aheadSpeaker) : undefined;` and `const aheadFace = …` — the head asked for, and drawn where the film had
  //  none, before the sighting was known to be an ahead one. Now only once that is known (`aheadSure`, pinned in the review's own
  //  test below, which stands on the same conditions and more), and `aheadFace` is a `let`: it is taken back where the ask had to
  //  give up the words for it.)
  const head = block.indexOf("          const aheadHead = aheadSure ? await calmFaceFor(aheadSpeaker) : undefined;\n          let aheadFace = aheadHead && calmFaces[firstName(aheadSpeaker)] ? aheadHead : \"\";\n", pr);
  const ask = block.indexOf("          const sightNew = sightAsk({ words: s.words, who: s.who, entry: s.entry || look, spoken: !silent, refKind: ref?.kind, drawnPortrait: threat?.from === \"story\" && !!threat?.cut, doorSide, ...(aheadMay ? { speaker: aheadSpeaker, aheadWith: { pr: Object.fromEntries([spkA, spkB].filter((n): n is string => !!n).map((n) => [n, aheadPr(n)])), face: !!aheadFace } } : {}) });\n", head);
  const here = block.indexOf("          const aheadHere = !behindHere && sightAheadFor({ ...sightNew.opts, keepPlace, moment: s.words, plain, shadow: sightShadow });\n", ask);
  assert.ok(door > 0 && may > door && who > may && pr > who && head > pr && ask > head && here > ask, "in order");
  // both asks ride on sightNew.opts, as pinned (tests/acted-round12.test.ts): `ahead` reaches the still's builder through them
  assert.equal(count(ENG, "seen: look, ...sightNew.opts, outdoors, mood: tmpl.faceMood"), 2);
  // the third picture: after the ladder's own break, before the draw — a list only, so never the editor that takes one picture
  const brk = block.indexOf("              if (!askOne || got) break;\n", here);
  const third = block.indexOf("              if (aheadFace && aheadHere && Array.isArray(input.image_input)) input.image_input = [...input.image_input, aheadFace];\n              try {\n                const drawn = await removeLetterbox(await persistRemote(await repRun(model, input, 180_000), \"jpg\"));\n", brk);
  assert.ok(brk > here && third > brk);
  const pro = block.indexOf("[\"google/nano-banana-pro\", { prompt: ask, image_input: [base, ...(ref ? [ref.url] : [])], aspect_ratio: aspect, output_format: \"jpg\", resolution: \"2K\" }],");
  const kontext = block.indexOf("[\"black-forest-labs/flux-kontext-pro\", { prompt: askOne, input_image: base, aspect_ratio: aspect, output_format: \"jpg\", output_quality: 92 }],");
  const seedream = block.indexOf("[\"bytedance/seedream-4.5\", { prompt: fitStoryPrompt(ask), image_input: [base, ...(ref ? [ref.url] : [])], aspect_ratio: aspect, size: \"2K\", max_images: 1 }],");
  assert.ok(pro > here && kontext > pro && seedream > kontext && brk > seedream, "the ladder's three lines as they were");
  assert.ok(block.includes("let sightDraws = 0;\n          const drawSight = async (): Promise<string> => {\n            sightDraws++;"));
});

test("the engine · the read: after the older reads, before the picture is kept — once, one redraw at most, the second only on YES with her seen", () => {
  const block = sightBlock();
  const gaze = block.indexOf("          const gazeSaid = (doorSide === \"left\" || doorSide === \"right\") && keepPlace");
  // (changed on purpose — the calibration: the ahead read's answer goes through parseSightAhead, here and for the second picture)
  const read = block.indexOf("          let aheadTold: \"yes\" | \"no\" | \"\" = \"\";\n          if (pic && aheadHere) {\n            const aheadAsk = sightAheadAsk(sightNew.pose?.kind);\n            const turned = parseSightAhead(await readWith(abs(pic), aheadAsk, 8));\n", gaze);
  const store = block.indexOf("          if (pic && aheadHere && aheadTold === \"yes\") {\n            sightBehind[i] = { url: pic, words: s.words, who: s.who, entry: s.entry, ahead: true };\n            await ckpt({ ckSightBehind: JSON.stringify(sightBehind) });\n            aheadKept = true;\n          } else\n          if (pic && behindHere) {\n            // (ROUND 12: drawn from behind the two — kept apart; no later picture here grows out of it)\n            sightBehind[i] = { url: pic, words: s.words, who: s.who, entry: s.entry };\n", read);
  assert.ok(gaze > 0 && read > gaze && store > read, "in order");
  const look = block.slice(read, store);
  // spoken AND wordless: nothing in its gate asks who speaks
  assert.ok(!look.slice(0, look.indexOf("const aheadAsk")).includes("silent"));
  // one more picture only on a clear NO, never a third in all
  assert.ok(look.includes("const notAgain = turned === false && !sightAheadAgain(turned, sightDraws);\n            if (sightAheadAgain(turned, sightDraws)) {"));
  assert.equal(count(look, "await drawSight();"), 1);
  assert.ok(look.includes("turnedAgain = again ? parseSightAhead(await readWith(abs(again), aheadAsk, 8)) : undefined;"));
  assert.equal(count(look, "parseSightAhead("), 2, "both reads of the turn, and only they");
  assert.ok(ENG.includes("import { parseSightAhead } from \"./acted-picture\";\n"));
  assert.ok(look.includes("seenAgain = again && turnedAgain === true && sightNew.pose && sightSeenOn() ? parseSightSeen(await readWith(abs(again), sightSeenAsk(sightNew.pose.kind), 8)) : null;"));
  assert.ok(look.includes("if (again && sightAheadKeep(turned, turnedAgain, seenAgain) === \"second\") pic = again;"));
  assert.equal(count(look, "pic = "), 1, "the only thing it does to the picture: take the second — she is never lost over the turn");
  assert.equal(count(look, "await readWith("), 3);
  // what the kept still read: for its clip, on the shot's record, and in one line
  assert.ok(look.includes("aheadTold = sightAheadTold(turned, turnedAgain, seenAgain);\n            const aheadSaid = sightAheadSaid(turned, turnedAgain, { seenSecond: seenAgain, notAgain });\n            lookNote(i, \"ahead\", aheadSaid);\n            console.log(`[testmovie] shot ${i + 1}: the sighting, its door straight ahead — have the two turned to it: ${aheadSaid}${aheadTold === \"yes\" ?"));
  // a NO that stood is kept as any sighting — with its door's side, MIDDLE — by the lines that were always there
  assert.ok(block.indexOf("          } else if (pic) {\n            sightings[i] = { url: pic, words: s.words, who: s.who, entry: s.entry, ...(sightShadow ? { shadow: true } : {}), ...(sightNew.opts.gaze && doorSide ? { side: doorSide } : {}) };\n            await ckpt({ ckSightings: JSON.stringify(sightings) });", store) > store);
  assert.equal(count(ENG, "sightings[i] = {"), 1, "never an ahead still: no later picture of the place grows out of it");
});

test("the engine · kept apart like round 12's from-behind picture: its own mark, restored on a restart, its take's last frame never read or handed on", () => {
  // the record's type, and the restore — in the default mode too, only the records so marked
  assert.ok(ENG.includes("  type Sighted = { url: string; words: string; who: string; entry: string; shadow?: boolean; side?: \"left\" | \"right\" | \"middle\"; ahead?: boolean };\n"));
  const old = ENG.indexOf("  if (sightOn && sightEyesMode() === \"behind\") {\n");
  const gate = ENG.indexOf("  if (sightOn && sightAheadOn() && sightEyesMode() !== \"off\") {\n    try { const r = JSON.parse((await keptOnJob(\"ckSightBehind\")) ?? \"null\");", old);
  assert.ok(old > 0 && gate > old, "round 12's own gate as it was, the wider one after it");
  assert.ok(ENG.slice(gate, gate + 700).includes("if (v && v.ahead === true && typeof v.url === \"string\" && onDisk(v.url)) sightBehind[Number(k)] = { url: v.url, words: String(v.words || \"\"), who: String(v.who || \"\"), entry: String(v.entry || \"\"), ahead: true };"));
  // …the one it showed is held after a restart, as after any sighting
  assert.ok(ENG.includes("  if (sightAheadOn()) for (let j = 0; j < clips.length; j++) { const h = sightBehind[j]?.ahead && !sightings[j] ? holdFrom(j, sightBehind[j]) : null; if (h && h.until > clips.length && (!figureHold || h.from > figureHold.from)) figureHold = h; }\n"));
  // the shot takes its kept still back: the same words, never a second draw
  const block = sightBlock();
  const taken = block.indexOf("        let aheadKept = !pic && !behindHere && sightAheadOn() && !!sightBehind[i]?.ahead && !!sightBehind[i].url && sightBehind[i].words === s.words;\n        if (aheadKept) pic = sightBehind[i].url;\n        if (!pic) {\n");
  assert.ok(taken > block.indexOf("if (behindHere) pic = sightBehind[i]?.url && sightBehind[i].words === s.words ? sightBehind[i].url : \"\";\n"));
  // what the shot then knows of itself — and, through the older lines, that its last frame is never read for two faces or handed on
  assert.ok(ENG.includes("    let sightedBehind = false;\n"));
  assert.equal(count(ENG, "    let sightedAhead = false;\n"), 1);
  assert.ok(block.includes("          sightedBehind = behindHere;\n") && block.includes("          if (aheadKept) { sightedBehind = true; sightedAhead = true; }\n"));
  assert.ok(block.indexOf("if (aheadKept) { sightedBehind = true; sightedAhead = true; }") > block.indexOf("seedAbs = abs(pic); sighted = s; sinceAnchor = 0;"));
  assert.ok(ENG.includes("const sightHold = sightHoldOn() && !sightedBehind;") && ENG.includes("if (sightedBehind && master?.url && i + 1 < scenesArr.length) {\n      twoLost = true;"));
});

test("the engine · the clip says what the kept still read — the same after a restart; its own stay sentence before the pinned line", () => {
  // read off what was kept: the still that turned them (kept apart), else an ahead sighting kept as any other — its door MIDDLE
  const told = ENG.indexOf("    const sightAheadClip: \"yes\" | \"no\" | \"\" = !sighted || !sightAheadOn() || plain || sightedShadow ? \"\" : sightedAhead ? \"yes\"\n");
  const no = ENG.indexOf("      : !silent && sightings[i]?.side === \"middle\" && sightAheadFor({ ...sightAsk({ words: sighted.words, who: sighted.who, entry: sighted.entry, spoken: true, doorSide: \"middle\", speaker: turnB ? \"\" : [spkA, spkB].find((n) => !!n && fnm(n) === fnm(speaker)) || \"\" }).opts, keepPlace: sightPlaceOn(), moment: sighted.words }) ? \"no\" : \"\";\n", told);
  const asked13 = ENG.indexOf("    const sightGazeAsked = sighted && !silent && !plain && !sightedShadow && !turnB && !!speaker ? sightAsk({ words: sighted.words, who: sighted.who, entry: sighted.entry, spoken: true }) : null;\n", no);
  assert.ok(told > 0 && no > told && asked13 > no, "before round 13's gaze, which carries it");
  // logged, and — a still taken back after a restart was read before it — said on the shot's record when nothing is there yet
  const said = ENG.slice(no, asked13);
  assert.ok(said.includes("if (!shotLooks[i]?.ahead) lookNote(i, \"ahead\", sightAheadClip === \"yes\" ? \"kept before a restart - turned to the door\" : \"kept before a restart - not turned: its door said in the MIDDLE of the picture\");"));
  assert.ok(said.includes("console.log(`[testmovie] shot ${i + 1}: the sighting's door is straight ahead — ${sightAheadClip === \"yes\" ?"));
  // (changed on purpose by the review of S2 — it was 2: a NO that stands over a picture with a back to us is kept apart, and its
  //  record says so under the same key — pinned in its own test, below)
  assert.equal(count(ENG, "lookNote(i, \"ahead\","), 3);
  // it rides on the gaze the pinned lines already hand to the clip's words (tests/acted-round13-gaze.test.ts, acted-sighting.test.ts)
  assert.ok(ENG.includes("door: seenThroughDoor(sighted.words), side: (sightAheadClip ? \"middle\" : sightings[i]?.side || \"\") as \"left\" | \"right\" | \"middle\" | \"\", ...(sightAheadClip ? { ahead: sightAheadClip } : {}) }\n      : null;"));
  assert.ok(ENG.includes("const eyesSaid = sightEyesTalk({ who: sighted.who, speaker, other: otherName, pr: pronounOf(sighted.entry, sighted.words), ...(sightGaze ? { gaze: sightGaze } : {}) });"));
  assert.ok(ENG.includes("...(sightHoldOn() ? { hold: true } : {}), ...(sightGaze && sightDoorAt(sightGaze) ? { sightAt: sightDoorAt(sightGaze) } : {}) });"));
  // the stay sentence: a spoken one's own, said BEFORE the pinned line — which a wordless one still goes through
  const stay = ENG.indexOf("    if (sightedAhead && !silent && !turnB && !!speaker) playRules = sightAheadRules(playRules, speaker);\n", asked13);
  const pinned = ENG.indexOf("    if (sightedBehind) playRules = towardClipNotes(playRules, { stay: REVEAL_STAY, react: REVEAL_REACT });\n", stay);
  assert.ok(stay > asked13 && pinned > stay);
  assert.equal(count(ENG, "sightAheadRules(playRules, speaker)"), 1);
});

test("the switch off: no read is made and nothing takes another value — every use in the engine stands behind it", () => {
  // five gates, each opened by the switch itself: the restore, the hold after a restart, the kept still taken back, the ask, the clip
  assert.equal(count(ENG, "sightAheadOn()"), 5);
  for (const gate of [
    "if (sightOn && sightAheadOn() && sightEyesMode() !== \"off\") {",
    "if (sightAheadOn()) for (let j = 0; j < clips.length; j++) {",
    "let aheadKept = !pic && !behindHere && sightAheadOn() && ",
    "const aheadMay = sightAheadOn() && doorSide === \"middle\" && keepPlace && !behindHere;",
    "= !sighted || !sightAheadOn() || plain || sightedShadow ? \"\" : sightedAhead ? \"yes\"",
  ]) assert.equal(count(ENG, gate), 1, gate);
  // off: aheadMay is false — no speaker is found, no calm head is asked for, sightAsk is handed nothing new and (the switch being
  // the process's) answers with no `ahead`; so aheadHere is false: no read, no third picture, nothing kept apart, the clip as it was
  const block = sightBlock();
  assert.ok(block.includes("...(aheadMay ? { speaker: aheadSpeaker, aheadWith: {"));
  assert.equal(sightAheadFor({ ...asked({ env: { ACTED_SIGHT_AHEAD: "off" } }).opts, keepPlace: true, moment: SHOT3 }), false);
  for (const use of ["if (pic && aheadHere) {", "if (pic && aheadHere && aheadTold === \"yes\") {", "if (aheadFace && aheadHere && Array.isArray(input.image_input))"]) assert.equal(count(block, use), 1, use);
  assert.equal(count(block, "aheadKept = true;"), 1);
  // the lines it stands beside are as they were (their own files pin them too)
  assert.ok(ENG.includes("if (pic && behindHere) {\n            // (ROUND 12: drawn from behind the two — kept apart; no later picture here grows out of it)\n            sightBehind[i] = "));
  assert.ok(ENG.includes("const gazeSaid = (doorSide === \"left\" || doorSide === \"right\") && keepPlace && sightSides.some((p) => p.side === doorSide) && sightSides.some((p) => (p.side === \"left\" || p.side === \"right\") && p.side !== doorSide);"));
  assert.ok(ENG.includes("if (pic && sightNew.opts.gaze && gazeSaid && !silent && !behindHere && !plain && !sightShadow && seenThroughDoor(s.words)) {"));
  assert.ok(ENG.includes("let pic = sightings[i]?.url && sightings[i].words === s.words ? sightings[i].url : \"\";"));
});

/* ═════ THE REVIEW OF S2 — two findings, each behind ACTED_SIGHT_AHEAD (neither is reached without an ahead still) ═════ */

test("the review · a NO that stands over a picture that DID turn somebody: looked at for its two faces — a back to us is kept apart, exactly as a YES is", () => {
  // The first picture was drawn with the ask that puts the listener's back to us. Kept after a NO as any faces-in-view sighting,
  // one that turned only ONE of the two (or a right picture the read got wrong) had its clip told "faces in view" over a back,
  // its take's last frame read for two faces and the take bought again from the same still, and the still called the place as
  // it now is. The keep-which case, by its values — only a NO that stood, and only with a back to us:
  assert.equal(sightAheadTold(false, false, null, true), "yes", "NO twice, a back to us in the first: kept apart");
  assert.equal(sightAheadTold(false, null, null, true), "yes", "the second was not read");
  assert.equal(sightAheadTold(false, undefined, null, true), "yes", "not drawn again, or the second did not come");
  assert.equal(sightAheadTold(false, true, false, true), "yes", "the second turned them and lost her: the first, a back to us in it");
  for (const back of [false, undefined]) for (const second of [false, null, undefined]) assert.equal(sightAheadTold(false, second, null, back), "no", `${second}/${back}: both faces seen, or no look — the NO, as it was`);
  // …what the engine hands it: the memoised reader's `both`, on a clear NO only — both seen (this film's own still, seed03: both
  // heads twisted round to the lens) and a look that cannot be made keep the NO
  const backToUs = (r: { both: boolean | null; figure: boolean | null } | null): boolean => r?.both === false;
  assert.deepEqual([{ both: false, figure: null }, { both: true, figure: null }, { both: null, figure: true }, null].map(backToUs), [true, false, false, false]);
  // what the shot's record then says, under `ahead` — every way a NO can stand
  const APART = "the first is kept - but a back is to us in it (not both faces in view): kept apart, as turned";
  assert.equal(sightAheadSaid(false, false, { backToUs: true }), `NO - drawn once more: NO - ${APART}`);
  assert.equal(sightAheadSaid(false, null, { backToUs: true }), `NO - drawn once more: no read - ${APART}`);
  assert.equal(sightAheadSaid(false, undefined, { backToUs: true }), `NO - the second picture did not come: ${APART}`);
  assert.equal(sightAheadSaid(false, undefined, { notAgain: true, backToUs: true }), `NO - not drawn again (a second picture was already drawn): ${APART}`);
  assert.equal(sightAheadSaid(false, true, { seenSecond: false, backToUs: true }), `NO - drawn once more: YES, but the one they see cannot be seen - ${APART}`);
  // …never of a picture kept for another reason, and without it every word as it was
  assert.equal(sightAheadSaid(true, undefined, { backToUs: true }), "YES");
  assert.equal(sightAheadSaid(false, true, { seenSecond: true, backToUs: true }), "NO - drawn once more: YES");
  assert.equal(sightAheadSaid(false, false, { backToUs: false }), sightAheadSaid(false, false));
  for (const said of [sightAheadSaid(false, true, { seenSecond: false, backToUs: true }), sightAheadSaid(false, undefined, { notAgain: true, backToUs: true })]) assert.ok(said.length <= 200, `a record keeps 200 characters: ${said.length}`);

  // THE ENGINE: after the turn's own verdict (its four lines as they were), before the picture is stored
  const block = sightBlock();
  const verdict = block.indexOf("            lookNote(i, \"ahead\", aheadSaid);\n");
  const look = block.indexOf("            if (aheadTold === \"no\") {\n              const facesFirst = await whoSeen(pic);\n              const backToUs = facesFirst?.both === false;\n              if (backToUs) {\n                aheadTold = sightAheadTold(turned, turnedAgain, seenAgain, backToUs);\n                lookNote(i, \"ahead\", sightAheadSaid(turned, turnedAgain, { seenSecond: seenAgain, notAgain, backToUs }));\n              }\n", verdict);
  const store = block.indexOf("          if (pic && aheadHere && aheadTold === \"yes\") {\n            sightBehind[i] = { url: pic, words: s.words, who: s.who, entry: s.entry, ahead: true };\n            await ckpt({ ckSightBehind: JSON.stringify(sightBehind) });\n            aheadKept = true;\n", look);
  assert.ok(verdict > block.indexOf("          if (pic && aheadHere) {\n") && look > verdict && store > look, "in order, inside the ahead read");
  // one look — the engine's memoised reader, no figure asked about (the look the lost branch would make of this still anyway) —
  // of the picture that stays, only after a NO that stood: a YES, a no-answer and a kept second picture cost nothing more
  assert.equal(count(block, "await whoSeen(pic)"), 1);
  assert.equal(count(block, "if (aheadTold === \"no\") {"), 1);
  assert.ok(ENG.includes("? (still && bothSeen(await whoSeen(still)) ? still : \"\") || twoBefore || master.url"));
  // logged in one line, whatever it read
  assert.ok(block.slice(look, store).includes("console.log(`[testmovie] shot ${i + 1}: the sighting, its door straight ahead — the picture that stays after that NO, looked at for its two faces: ${backToUs ? \"NOT both in view — a back is to us: kept APART after all"));
  assert.ok(block.slice(look, store).includes("`${facesFirst?.both === true ? \"both in view\" : \"no read\"}: kept as any sighting, its clip told the words as before`"));
  // kept apart by the lines already there — so: never `sightings` (shownAt does not call it the place as it now is), its take's
  // last frame not read for two faces, the take not bought again, and its clip told what a turned still's is
  assert.equal(count(ENG, "sightings[i] = {"), 1);
  assert.equal(count(block, "aheadKept = true;"), 1);
  assert.ok(block.includes("          if (aheadKept) { sightedBehind = true; sightedAhead = true; }\n"));
  assert.ok(ENG.includes("const sightHold = sightHoldOn() && !sightedBehind;") && ENG.includes("if (!kept && sighted && sightRetakeOn()) {"));
  assert.ok(ENG.includes("= !sighted || !sightAheadOn() || plain || sightedShadow ? \"\" : sightedAhead ? \"yes\"\n"));
});

test("the review · an ahead sighting that OPENS a visit hands on its place's own picture — never the frame the film left the place before on", () => {
  // `twoFrame` is not emptied by a change of place: at a shot that cuts to a place, the frame of the two "before it" is the place
  // before's. Round 12's own block (kept as it was) hands that frame on — and an ahead still goes through it by default now.
  const before = ENG.indexOf("    const twoBefore = twoFrame;\n");
  const r12 = ENG.indexOf("    if (sightedBehind && master?.url && i + 1 < scenesArr.length) {\n      twoLost = true;\n      prevFrameUrl = twoBefore || (carryOn ? placeLeft(i + 1) : \"\") || master.url; twoFrame = prevFrameUrl;\n", before);
  // a line of its own straight after that block: the first shot of a visit hands on the place's own picture, logged in one line
  const own = ENG.indexOf("    if (sightedAhead && tr === \"location\" && master?.url && i + 1 < scenesArr.length) {\n      prevFrameUrl = master.url; twoFrame = master.url;\n      console.log(`[testmovie] shot ${i + 1}: the sighting opened this visit: the next shot starts from the place's own picture, never the place before's frame`);\n    }\n", r12);
  const hold = ENG.indexOf("    if (sightHold && (horror || !!sighted) && !soloName && !runSolo && master?.url && prevFrameUrl && (silent || !!sighted) && !(beat && beat !== \"hold\") && i + 1 < scenesArr.length) {\n", own);
  assert.ok(before > 0 && r12 > before && own > r12 && hold > own, "in order");
  // nothing but comment stands between round 12's block and the line
  const gap = ENG.slice(ENG.indexOf("    }\n", r12) + "    }\n".length, own);
  assert.ok(gap.split("\n").filter(Boolean).every((l) => l.startsWith("    //")), gap);
  assert.equal(count(ENG, "if (sightedAhead && tr === \"location\""), 1);
  // only an ahead still reaches it (`sightedAhead` is set by the kept-apart ahead still alone, behind the switch); a sighting that
  // carries on in its place — this film's shot 3 — keeps the frame of the two before it, as round 12 gave it
  assert.equal(count(ENG, "sightedAhead = true;"), 1);
  // the same guard round 14's own hand-on look puts on the same frame
  assert.ok(ENG.includes("const before = tr !== \"location\" && twoBefore && twoBefore !== master.url && bothSeen(await whoSeen(twoBefore)) ? twoBefore : \"\";"));
  // a visit opens on a sighting only when the film COMES BACK to a place: the words the picture started from are then the place's
  // first scene alone — no sighting of an earlier visit — so what is seen through the door is new again
  assert.ok(ENG.includes("    if (tr !== \"location\") for (let j = arrivedAt(i); j < i; j++) if (sightings[j]?.words) words.push(sightings[j].words);\n"));
});

/* ═════ THE REPAIR (the whole round read as one program) — two things an ahead still left open, each behind ACTED_SIGHT_AHEAD ═════ */

test("the repair · an ahead sighting that CARRIES ON in its place never hands on a frame that lost a face — looked at here, whatever ACTED_HANDON_SEEN says", () => {
  // Kept apart, the sighting hands on "the frame of the two before it" (round 12's block). That frame is a READ frame only because
  // ACTED_HANDON_SEEN read it a shot earlier: with that switch off — or neither cuts nor continuity — the shots after the sighting
  // were cut from a frame nobody had looked at; before the round the frame handed on after a sighting was always read.
  const r12 = ENG.indexOf("    if (sightedBehind && master?.url && i + 1 < scenesArr.length) {\n      twoLost = true;\n      prevFrameUrl = twoBefore || (carryOn ? placeLeft(i + 1) : \"\") || master.url; twoFrame = prevFrameUrl;\n");
  const opens = ENG.indexOf("    if (sightedAhead && tr === \"location\" && master?.url && i + 1 < scenesArr.length) {\n", r12);
  const carries = ENG.indexOf("    if (sightedAhead && tr !== \"location\" && master?.url && i + 1 < scenesArr.length && !!twoBefore && twoBefore !== master.url && prevFrameUrl === twoBefore && (await whoSeen(twoBefore))?.both === false) {\n      prevFrameUrl = master.url; twoFrame = master.url;\n      lookNote(i, \"handOn\", \"lost a face (the frame of the two before this sighting) - the place's own picture is handed on\");\n", opens);
  const hold = ENG.indexOf("    if (sightHold && (horror || !!sighted) && !soloName && !runSolo && master?.url && prevFrameUrl && (silent || !!sighted) && !(beat && beat !== \"hold\") && i + 1 < scenesArr.length) {\n", carries);
  assert.ok(r12 > 0 && opens > r12 && carries > opens && hold > carries, "in order: after round 12's block and the visit's own line, before the frame is looked at as any other's");
  // the engine's own memoised look — nothing new is asked where ACTED_HANDON_SEEN read that frame already — and only a frame READ as
  // having lost a face is replaced (`=== false`): a look that cannot be made hands the frame on, as before
  assert.equal(count(ENG, "(await whoSeen(twoBefore))?.both === false"), 1);
  // never the place's own picture (it needs no look), never where the sighting opened the visit (the line above it), and only for
  // an ahead still: `sightedAhead` is set by the kept-apart ahead still alone — the switch off, nothing here is run
  assert.equal(count(ENG, "if (sightedAhead && tr !== \"location\""), 1);
  assert.equal(count(ENG, "sightedAhead = true;"), 1);
  // its record reads as the hand-on look's own does — so a film picked up after a restart takes the place's own picture too
  assert.match("lost a face (the frame of the two before this sighting) - the place's own picture is handed on", /^lost a face/);
  assert.ok(ENG.includes("      if (i > 0 && !twoFrame && tr !== \"location\" && master?.url && /^lost a face/.test(shotLooks[i - 1]?.handOn || \"\")) {\n"));
  assert.deepEqual(shotLookWith({ ahead: "YES" }, "handOn", "lost a face (the frame of the two before this sighting) - the place's own picture is handed on"), { ahead: "YES", handOn: "lost a face (the frame of the two before this sighting) - the place's own picture is handed on" });
});

test("the repair · a film picked up after a restart takes an AHEAD still back as the picture that first showed the thing — as the run itself does", () => {
  // the run: any sighting's picture that shows the thing, a kept-apart ahead still too (the line is as it was)
  assert.ok(ENG.includes("          if (!firstShown && !sightings[i]?.shadow && isTheThing(s.entry, s.who)) firstShown = { url: pic, words: s.words };\n"));
  // the restart: `sightings` alone was read back — a film with no picture of its thing drew its reveal with that reference in one
  // run and without it in the other. One more branch, after the two that were there
  const loop = ENG.indexOf("  for (let j = 0; j < clips.length && !firstShown; j++) {\n    if (sightings[j] && !sightings[j].shadow && isTheThing(sightings[j].entry, sightings[j].who)) firstShown = { url: sightings[j].url, words: sightings[j].words };\n    else if (thingInMaster(j, false) && masters[locKeyAt(j)]?.url) firstShown = { url: masters[locKeyAt(j)].url, words: scenesArr[j]?.visual || \"\" };\n");
  const ahead = ENG.indexOf("    else if (sightBehind[j]?.ahead && isTheThing(sightBehind[j].entry, sightBehind[j].who)) firstShown = { url: sightBehind[j].url, words: sightBehind[j].words };\n  }\n", loop);
  assert.ok(loop > 0 && ahead > loop);
  // nothing but comment between them
  const gap = ENG.slice(ENG.indexOf("scenesArr[j]?.visual || \"\" };\n", loop) + "scenesArr[j]?.visual || \"\" };\n".length, ahead);
  assert.ok(gap.split("\n").filter(Boolean).every((l) => l.startsWith("    //")), gap);
  // only a record marked `ahead` — and those are read back only with the switch on (off: none, and the loop is as it was)
  const back = ENG.indexOf("  if (sightOn && sightAheadOn() && sightEyesMode() !== \"off\") {\n");
  assert.ok(back > 0 && back < loop && ENG.slice(back, loop).includes("if (v && v.ahead === true && typeof v.url === \"string\" && onDisk(v.url)) sightBehind[Number(k)] = {"));
  assert.equal(count(ENG, "sightAheadOn()"), 5, "no new read of the switch: the mark itself is behind it");
});

/* ═════ S4 — THE SECOND REVIEW OF S2: the head asked for only once the sighting is KNOWN to be an ahead one; never an ask over the
 *       limit; the read's comments say the read as it now is. Each behind ACTED_SIGHT_AHEAD (and the head behind _FACE). ═════ */

test("S4 · 11 — the speaker's calm head is asked for only once the sighting is KNOWN to be an ahead one: no film pays for a head it does not use", () => {
  // The head was asked for — and DRAWN, a few cents and a minute, where the film had none yet — on `aheadMay` alone: the switch on,
  // the door read MIDDLE, the place kept. Whether the sighting IS an ahead one was asked only afterwards (`aheadHere`).
  const block = sightBlock();
  const pr = block.indexOf("          const aheadPr = (n: string): \"her\" | \"his\" | \"their\" => {");
  const sure = block.indexOf("          const aheadSure = aheadMay && !!aheadSpeaker && !!ref && sightAheadFaceOn() && sightAheadFor({ ...sightAsk({ words: s.words, who: s.who, entry: s.entry || look, spoken: !silent, doorSide, speaker: aheadSpeaker }).opts, keepPlace, moment: s.words, plain, shadow: sightShadow });\n          const aheadHead = aheadSure ? await calmFaceFor(aheadSpeaker) : undefined;\n          let aheadFace = aheadHead && calmFaces[firstName(aheadSpeaker)] ? aheadHead : \"\";\n", pr);
  const here = block.indexOf("          const aheadHere = !behindHere && sightAheadFor({ ...sightNew.opts, keepPlace, moment: s.words, plain, shadow: sightShadow });\n", sure);
  assert.ok(pr > 0 && sure > pr && here > sure, "in order");
  // the one place a calm head is asked for here, behind every condition it stood behind — and the new one
  assert.equal(count(block, "await calmFaceFor(aheadSpeaker)"), 1);
  assert.equal(count(block, "sightAheadFaceOn()"), 1);
  assert.deepEqual([count(ENG, "const aheadSure = "), count(ENG, "aheadSure ? ")], [1, 1], "decided once, used once");
  // `aheadSure` asks what `aheadHere` asks — sightAheadFor, with the same keepPlace, moment, plain and shadow — of the ask
  // WITHOUT the head: `face` changes none of its conditions (and `!behindHere` is in aheadMay)
  for (const env of [{}, { ACTED_SIGHT_GAZE: "off" }, { ACTED_SIGHT_EYES: "off" }, { ACTED_SIGHT_AHEAD: "off" }, { ACTED_SIGHT_EYES: "behind" }]) {
    for (const more of [{}, { spoken: false }, { doorSide: "left" as const }, { speaker: "" }]) {
      const without = sightAheadFor({ ...asked({ aheadWith: null, env, ...more }).opts, keepPlace: true, moment: SHOT3 });
      const withHead = sightAheadFor({ ...asked({ aheadWith: { pr: PR, face: true }, env, ...more }).opts, keepPlace: true, moment: SHOT3 });
      assert.equal(without, withHead, `${JSON.stringify(env)} ${JSON.stringify(more)}`);
    }
  }
  // the case that paid for nothing: the door read MIDDLE, the switch on, a speaker named — and the gaze off: no ahead sighting
  assert.equal(sightAheadFor({ ...asked({ aheadWith: null, env: { ACTED_SIGHT_GAZE: "off" } }).opts, keepPlace: true, moment: SHOT3 }), false);
  assert.equal(sightAheadFor({ ...asked({ aheadWith: null }).opts, keepPlace: true, moment: SHOT3 }), true, "this film's shot 3: known, and the head is asked for");
  // …nor does which picture of the figure rides along change it (that is the pose's and the bust's): the engine asks without it,
  // so the two asks pinned by their count elsewhere stay two (tests/acted-round12-repair.test.ts)
  for (const env of [{}, { ACTED_SIGHT_GAZE: "off" }, { ACTED_SIGHT_AHEAD: "off" }]) {
    const lean = sightAheadFor({ ...sightAsk({ words: SHOT3, who: WHO, entry: ENTRY, spoken: true, doorSide: "middle", speaker: "VALENTINA", env }).opts, keepPlace: true, moment: SHOT3 });
    assert.equal(lean, sightAheadFor({ ...asked({ aheadWith: { pr: PR, face: true }, env }).opts, keepPlace: true, moment: SHOT3 }), JSON.stringify(env));
  }
  assert.equal(count(ENG, "drawnPortrait: threat?.from === \"story\" && !!threat?.cut"), 2);
  // the lines after it are as they were: what the still is told of a third picture is still whether a head CAME
  assert.ok(block.includes("...(aheadMay ? { speaker: aheadSpeaker, aheadWith: { pr: Object.fromEntries([spkA, spkB].filter((n): n is string => !!n).map((n) => [n, aheadPr(n)])), face: !!aheadFace } } : {}) });\n"));
});

/** the place as it now is, said at length (what a film's place-state can run to: the ask keeps 420 characters of it) */
const STATE = "The desk lamp on the nurses' station is off and the corridor is lit only by the red exit sign at its far end; the chart lies open on the desk where Jamal left it; the door of room nine stands wide open and the door of room eight is shut; the overhead tube above the station flickers and the floor is wet where the mop bucket was knocked over by the linen cart, which stands across the corridor with its brake on and a folded sheet hanging off its side.";
const THIRD_CLAUSE = " — her face is the one in reference image 3";

test("S4 · 12 — never an ahead ask over the limit: the third-picture clause is given up first — and the ask then says nothing of a third picture", () => {
  const withHead = asked({ aheadWith: { pr: PR, face: true } }).opts;
  const noHead = asked({ aheadWith: { pr: PR } }).opts;
  // the predicate the engine asks of the ask it is about to send
  assert.equal(sightThirdSaid(`…aimed into the doorway${THIRD_CLAUSE}; no face turns to the camera.`), true);
  assert.equal(sightThirdSaid("It is the figure in the SECOND picture — WHO it is only."), false);
  assert.deepEqual([sightThirdSaid(""), sightThirdSaid(null), sightThirdSaid(undefined), sightThirdSaid("reference image 30")], [false, false, false, false]);
  // this film's shot 3, and a place said in 330 characters: the clause fits, and is said
  for (const n of [0, 330]) {
    const ask = sightingPicture({ ...base, ...withHead, state: STATE.slice(0, n) });
    assert.ok(sightThirdSaid(ask) && ask.includes(THIRD_CLAUSE) && ask.length <= SIGHT_PICTURE_MAX, `${n}: ${ask.length}`);
  }
  // 360–390 characters of place: the clause no longer fits after the fitter's last step — it is given up, and the ask is EXACTLY
  // the ask of a sighting whose speaker's head does not ride along
  for (const n of [360, 370, 380, 390]) {
    const ask = sightingPicture({ ...base, ...withHead, state: STATE.slice(0, n) });
    const bare = sightingPicture({ ...base, ...noHead, state: STATE.slice(0, n) });
    assert.equal(ask, bare, String(n));
    assert.ok(!sightThirdSaid(ask) && !ask.includes("reference image"), String(n));
    assert.ok(ask.length <= SIGHT_PICTURE_MAX, `${n}: ${ask.length}`);
    assert.ok(bare.length + THIRD_CLAUSE.length > SIGHT_PICTURE_MAX, `${n}: with the clause it was ${bare.length + THIRD_CLAUSE.length}`);
    // nothing else of the ahead still is given up for it
    assert.ok(ask.startsWith(KEEP_FRAME_TURNED) && ask.includes(EYES_SPOKEN) && ask.includes("It is the figure in the SECOND picture"), String(n));
  }
  // …and with the place said in 400 characters and more an ahead ask was over the limit even WITHOUT the clause (its turn sentence
  // is longer than round 12's): the place as it now is is then said shorter, at a clause's end — never an ask over the limit
  for (const n of [400, 420, 452]) for (const opts of [withHead, noHead]) {
    const ask = sightingPicture({ ...base, ...opts, state: STATE.slice(0, n) });
    assert.ok(ask.length <= SIGHT_PICTURE_MAX, `${n}: ${ask.length}`);
    assert.ok(!sightThirdSaid(ask) && ask.includes(EYES_SPOKEN) && ask.startsWith(KEEP_FRAME_TURNED));
    const said = /The place as it now is, and it stays exactly so: (.*?)\. Both have TURNED/.exec(ask)?.[1] || "";
    // (cut as a moment is cut — clipEvent: at a sentence's end where there is one past its middle. Here: "…and the door of room
    //  eight is shut" — 236 characters of it kept whole, and the room that frees pays for the moment said whole and the mood)
    assert.ok(said.length >= 200 && said.length < Math.min(n, 420) && STATE.startsWith(said) && /^[;,. ]/.test(STATE.slice(said.length)), `${n}: ${said.length} characters of the place kept, cut at a clause's end`);
    assert.ok(said.endsWith("the door of room eight is shut") && ask.includes(SHOT3), String(n));
  }
  // every length of place, with the head and without: never over
  for (let n = 0; n <= STATE.length; n += 4) for (const opts of [withHead, noHead, asked({ spoken: false }).opts]) {
    const ask = sightingPicture({ ...base, ...opts, state: STATE.slice(0, n) });
    assert.ok(ask.length <= SIGHT_PICTURE_MAX, `${n}: ${ask.length}`);
    if (sightThirdSaid(ask)) assert.ok(opts === withHead, "a third picture is spoken of only where one was asked for");
  }
  // the switch off: the ask as round 13 built it, the place said whole — nothing of this reaches it
  const { ahead: _a, ...without } = withHead;
  const off = sightingPicture({ ...base, ...asked({ aheadWith: { pr: PR, face: true }, env: { ACTED_SIGHT_AHEAD: "off" } }).opts, state: STATE.slice(0, 420) });
  assert.equal(off, sightingPicture({ ...base, ...without, state: STATE.slice(0, 420) }));
  assert.ok(off.includes(STATE.slice(0, 420)) && off.includes(EYES_ROUND12) && off.length <= SIGHT_PICTURE_MAX, `${off.length}`);
  // THE ENGINE: after the ask is built and before the first draw — an ask that does not say whose face "reference image 3" is
  // goes without that picture; the ladder's own line (pinned above) then finds no head to pass
  assert.ok(ENG.includes("import { sightThirdSaid } from \"./acted-staging\";\n"));
  const block = sightBlock();
  const ask = block.indexOf("          const ask = ref ? behindAsk(true) || sightingPicture({ moment: s.words, sides: sightSides, seen: look, ...sightNew.opts, outdoors, mood: tmpl.faceMood, creature, ref: ref.kind, name: threat?.name, state: placeNow, plain, ...(keepPlace ? { keepPlace, room } : {}) }) : askOne;\n");
  const back = block.indexOf("          if (aheadFace && !sightThirdSaid(ask)) {\n            aheadFace = \"\";\n            console.log(`[testmovie] shot ${i + 1}: the sighting — its ask had no room for the words of ${aheadSpeaker}'s calm head: sent without them, and no third picture is passed`);\n          }\n", ask);
  const draws = block.indexOf("          let sightDraws = 0;\n          const drawSight = async (): Promise<string> => {\n", back);
  const third = block.indexOf("              if (aheadFace && aheadHere && Array.isArray(input.image_input)) input.image_input = [...input.image_input, aheadFace];\n", draws);
  assert.ok(ask > 0 && back > ask && draws > back && third > draws, "in order");
  assert.equal(count(ENG, "sightThirdSaid("), 1);
  assert.equal(count(block, "aheadFace = \"\";"), 1);
  // (a head that did not come: `aheadFace` is "" from the start, the ask was never told of it, and nothing is taken back)
});

test("S4 · 12 — parseDoorSide: only a plain object is a record of switches — an array is not", () => {
  const procOff = (process.env.ACTED_SIGHT_AHEAD || "").trim().toLowerCase() === "off";
  // an array that carries the switch as a property: it was taken for the switches ("" for CENTER); now the process's are asked
  const list = Object.assign(["CENTER", "LEFT"], { ACTED_SIGHT_AHEAD: "off" });
  assert.equal(parseDoorSide("CENTER", list), procOff ? "" : "middle");
  assert.equal(parseDoorSide("CENTER", []), procOff ? "" : "middle");
  // mapped over a list — (text, index, list): the index was never one; nor is the list now
  assert.deepEqual(["CENTER", "left", "MIDDLE"].map(parseDoorSide as (t: string) => string), [procOff ? "" : "middle", "left", "middle"]);
  // a plain record, as before — on and off
  assert.equal(parseDoorSide("CENTER", {}), "middle");
  assert.equal(parseDoorSide("CENTER", { ACTED_SIGHT_AHEAD: "off" }), "");
  for (const not of [null, undefined, 0, 3, "off", true]) assert.equal(parseDoorSide("CENTER", not), procOff ? "" : "middle", String(not));
  assert.equal(parseDoorSide("LEFT", list), "left");
});

test("S4 · 10 — the comments say the read as it now is: parseSightAhead — YES, somebody looks back at us, is NOT turned", () => {
  const flat = (s: string): string => s.replace(/\s*\n\s*(?:\*|\/\/)\s*/g, " ");
  const PIC = fs.readFileSync(path.join(root, "app", "lib", "acted-picture.ts"), "utf8").replace(/\r\n/g, "\n");
  const STG = fs.readFileSync(path.join(root, "app", "lib", "acted-staging.ts"), "utf8").replace(/\r\n/g, "\n");
  // the header above sightAheadAsk — its first block, before the calibration's own note
  const from = PIC.indexOf("/* ---- ROUND 14 · HAVE THEY TURNED TO THE DOOR AHEAD OF THEM");
  const header = flat(PIC.slice(from, PIC.indexOf("/*  (THE CALIBRATION OF S2's READ", from)));
  assert.ok(from > 0 && header.length > 400);
  assert.ok(header.includes("read by parseSightAhead") && header.includes("a YES — somebody looks back at us — is NOT turned, and a NO is turned"), header);
  assert.ok(!header.includes("parseSightSeen"), "the older reads' parser is not this read's");
  // the staging file's note of the read
  const note = flat(STG.slice(STG.indexOf("ROUND 14 — THE SIGHTING WHEN THE DOOR IS STRAIGHT AHEAD"), STG.indexOf("export type SightAhead")));
  assert.ok(note.includes("its still is read (acted-picture.ts → sightAheadAsk, parseSightAhead: \"is any of them LOOKING BACK AT THE CAMERA\" — YES, somebody looks back at us, is NOT turned)"), note.slice(-900));
  // …and they say what the code does (pinned by its values above)
  assert.deepEqual([parseSightAhead("YES"), parseSightAhead("NO")], [false, true]);
  assert.ok(sightAheadAsk().includes("Is any of them LOOKING BACK AT THE CAMERA"));
});
