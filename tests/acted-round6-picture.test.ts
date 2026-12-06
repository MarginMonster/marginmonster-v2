/* ROUND 6 — THE PICTURE BUILDER (2026-12-02, the eighth film, "The Note Under Nine"). Looked at frame by frame: an older
 * stranger passed as VALENTINA over JAMAL's shoulder; the sighting's 8-second take lost VALENTINA and its last frame was
 * handed on — shot 5 then gave her line to JAMAL alone and her deed to the patient; the patient stood up and left long
 * before the story's discovery; her ponytail was read "loose" in a wide frame; the reveal faced the two, lit; JAMAL's
 * sleeves changed between places; the patient's portrait brought its own room into the sighting; and (the owner) the
 * sighting built an invented room into the corridor's far end. Every fixture is the eighth film's OWN script (nurse-13c,
 * below) or the REAL answers of the reader the engine's reads use (Replicate's Claude Sonnet 4.6) in the round-6 proofs.
 * Stock cast only (VALENTINA, JAMAL). Each new behaviour has its switch; off is pinned to the words as they were. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { identityDiffs, identityPairDiffs, namedFigure, parseIdentityRead, soundRule, STILL_LIPS, storyRestyles, heldOwnWords, subjectFirst, beatWho, soloRunOf } from "../app/lib/acted-grammar.ts";
import {
  ACTED_STAGINGS, EVENT_MAX, KEEP_TWO, NOBODY_SPEAKS, SIGHT_MOVES, SIGHT_PLACE_KEPT, clipEvent, faceNote, figureGoes, figureHeldUntil, figureKept, figureNamedIn,
  figurePortrait, figureRoomOf, figureStays, parseWorldWardrobe, plainSleeves, plainSleevesOn, sceneEvent, seenThroughDoor, sightingClip, sightingOf, sightingPicture,
  sightPlaceNote, silentRules, stagedRules, storyThreat, threatFromWords, withoutFigure, SIGHT_PICTURE_MAX,
  REVEAL_REACT, REVEAL_STAY, deedPicture,
} from "../app/lib/acted-staging.ts";
import {
  FACES_BOX_ASK, FACE_SAME_ASK, FACE_TOWARD_BOX_ASK, FIGURE_BOX_ASK, HAIR_CROP_ASK, PLAIN_BACKDROP, bothSeen, bustCropOf, faceCropOf, faceSameFilter, faceSameLine, faceSameOn,
  factsShort, figureCropOf, figurePlainOn, hairCropDiffs, hairCropOn, hairCropWanted, identityShort, isFigureRow, keepTwoOn, onPlainBackdrop, pairSides, parseFaceBox,
  parseFaceSame, parseFaceTowardBox, parseFacesBox, parseFigureBox, parseHairCrop, parseWhoSeen, revealFacing, revealFacingOn, revealTowardPicture, sightHoldOn,
  sightPlaceOn, speakerSeenOn, unlitMoment, whoSeenAsk,
} from "../app/lib/acted-picture.ts";
import * as picture from "../app/lib/acted-picture.ts";
import { KLING_PROMPT_MAX, clipRules, fitClipPrompt } from "../app/lib/clip-prompt.ts";

const read = (p: string) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const lines = (...l: string[]) => l.join("\n");
const ENG = read("app/lib/film-dialogue.server.ts");
const between = (from: string, to: string): string => { const a = ENG.indexOf(from); const b = ENG.indexOf(to, a + 1); assert.ok(a >= 0 && b > a, `${from.slice(0, 50)} … ${to.slice(0, 50)}`); return ENG.slice(a, b); };

// ── THE EIGHTH FILM'S OWN SCRIPT (scratchpad writer-lab/live-after2/nurse-13c.json), the parts these helpers read ──
const IDEA = "Two night-shift nurses on a quiet hospital ward: the old patient in bed nine never speaks, she only stares at the dark corner of her room. At 2:30 one nurse finds her bed empty, and a note under the pillow";
const FIGURE = "THE PATIENT IN BED NINE";
const CAST = [
  "VALENTINA, a glamorous Latina woman in her late twenties with voluminous dark waves",
  "JAMAL, a magnetic Black man in his early thirties with a big joyful laugh",
  "THE PATIENT IN BED NINE, an old woman, thin white hair pinned back, deep-lined face, wearing a pale hospital gown, who never speaks and sits perfectly still, always facing the dark corner of her room",
];
const WARD = "a quiet hospital ward corridor at night, dim nurses' station light, rows of closed doors";
const ROOM9 = "room nine, a dark hospital patient room with one weak lamp and an empty shadowed corner";
const SCENES: Array<{ visual: string; where: string; caption?: string; beat?: string; solo?: string; feel?: string }> = [
  { visual: "Valentina and Jamal sit at the nurses' station, a cold cup pushed aside as Jamal slowly stretches his arms.", where: WARD, beat: "hold" },
  { visual: "Through the open door down the hall, THE PATIENT IN BED NINE sits small and distant, facing her dark corner, as Jamal and Valentina sit at the nurses' station watching her.", where: WARD, beat: "hold", feel: "amused, restless" },
  { visual: "Valentina and Jamal both glance toward the open doorway, where the old woman in bed nine sits facing her corner.", caption: "VALENTINA: Has she blinked once since we came on shift, or have I just stopped counting?", where: WARD },
  { visual: "Jamal's smile fades as he looks past Valentina toward the open doorway down the hall.", where: WARD, beat: "react" },
  { visual: "Valentina lifts her wrist to check her watch against the clock above the station, both reading the same time.", caption: "VALENTINA: Rounds in fifteen minutes. Let's just get through the rest of this night.", where: WARD },
  { visual: "Valentina steps inside room nine and finds the bed empty, its sheets smoothed flat with no wrinkle.", caption: "VALENTINA: She was sitting right here fifteen minutes ago, I watched her, I know I did.", where: ROOM9, beat: "two", solo: "VALENTINA" },
  { visual: "Close on the empty bed: sheets pulled tight and flat, no dent, no fold, as if never slept in.", where: ROOM9, beat: "insert", solo: "VALENTINA" },
  { visual: "Valentina lifts the pillow and finds a folded note tucked beneath it, pulling it free with trembling fingers.", caption: "VALENTINA: Why would there be anything under here, why would she leave something for me to find.", where: ROOM9, beat: "single", solo: "VALENTINA" },
  { visual: "Jamal enters behind Valentina, and she turns toward him holding the note, her hand not quite steady.", caption: "VALENTINA: I don't understand any of this, but I think you need to read it with me.", where: ROOM9, beat: "over", solo: "VALENTINA" },
  { visual: "Jamal steps quickly in beside the empty hospital bed, and Valentina turns, holding the note out with an unsteady hand.", caption: "VALENTINA: Read it with me, I can't make my eyes stay on the words long enough.", where: ROOM9, beat: "two" },
  { visual: "Jamal lowers the note and stares past Valentina toward the dark corner, his jaw tightening.", caption: "JAMAL: It says the time right now, and it says the corner she always stares at.", where: ROOM9, beat: "over" },
  { visual: "The weak lamp gutters and steadies, and Valentina and Jamal turn together toward the corner it now lights.", caption: "VALENTINA: It's empty, it has to be empty, it's always been empty.", where: ROOM9 },
  { visual: "In the far corner THE PATIENT IN BED NINE stands pressed flat to the wall, facing it, unmoving, her thin white hair catching the lamp's weak light.", where: ROOM9 },
];
const PLACES = SCENES.map((s) => s.where.toLowerCase().replace(/\s+/g, " ").trim().slice(0, 60));
const VISUALS = SCENES.map((s) => s.visual);
const eventAt = (i: number): string => sceneEvent(VISUALS, PLACES, SCENES.map((s) => s.where), i);
// ── the stock portraits' facts as the reader gave them (2026-12-01), word for word ──
const JAMAL = parseIdentityRead(lines("MOUSTACHE: STUBBLE", "BEARD: FULL", "GLASSES: NO", "HAIR LENGTH: SHORT", "HAIR WORN: SHORT", "HAIR COLOUR: DARK"));
const VALENTINA = parseIdentityRead(lines("MOUSTACHE: NONE", "BEARD: NONE", "GLASSES: NO", "HAIR LENGTH: MEDIUM", "HAIR WORN: LOOSE", "HAIR COLOUR: DARK"));

test("the switches: each on unless set to off", () => {
  for (const [on, key] of [[faceSameOn, "ACTED_FACE_SAME"], [sightHoldOn, "ACTED_SIGHT_HOLD"], [speakerSeenOn, "ACTED_SPEAKER_SEEN"], [keepTwoOn, "ACTED_KEEP_TWO"], [hairCropOn, "ACTED_HAIR_CROP"], [figurePlainOn, "ACTED_FIGURE_PLAIN"], [sightPlaceOn, "ACTED_SIGHT_PLACE"], [revealFacingOn, "ACTED_REVEAL_FACING"], [plainSleevesOn, "ACTED_PLAIN_SLEEVES"]] as const) {
    assert.equal(on({}), true, key);
    assert.equal(on({ [key]: "off" }), false, key);
    assert.equal(on({ [key]: " OFF " }), false, key);
    assert.equal(on({ [key]: "on" }), true, key);
  }
});

/* ═════ FIX 1 · WHOSE FACE IT IS — READ AND LOGGED ONLY ═════ */

// The reader's real answers (proofs6/face-same-holdout, diag8/fault2), their fixed last lines — the prose before them is
// the reader's notes. LEFT = the face cut out of the film, RIGHT = the stock head (or its calm edit).
const FACE_SAME: Record<string, { tail: string; expect: "STRANGER" | "PASS" }> = {
  "7th 45.2 s woman vs VALENTINA": { tail: "LEFT AGE: 48\nRIGHT AGE: 26\nSAME: NO", expect: "STRANGER" },
  "7th 48.0 s woman vs VALENTINA": { tail: "LEFT AGE: 38\nRIGHT AGE: 26\nSAME: NO", expect: "STRANGER" },
  "7th 59.2 s woman vs VALENTINA": { tail: "LEFT AGE: 38\nRIGHT AGE: 25\nSAME: NO", expect: "STRANGER" },
  "7th 62.0 s woman vs VALENTINA": { tail: "LEFT AGE: 32\nRIGHT AGE: 26\nSAME: NO", expect: "STRANGER" },
  "7th 45.2 s man vs JAMAL": { tail: "LEFT AGE: 32\nRIGHT AGE: 28\nSAME: NO", expect: "STRANGER" },
  "7th 48.0 s man vs JAMAL": { tail: "LEFT AGE: 30\nRIGHT AGE: 28\nSAME: NO", expect: "STRANGER" },
  "7th 59.2 s man vs JAMAL": { tail: "LEFT AGE: 30\nRIGHT AGE: 28\nSAME: NO", expect: "STRANGER" },
  "7th 62.0 s man vs JAMAL": { tail: "LEFT AGE: 30\nRIGHT AGE: 28\nSAME: NO", expect: "STRANGER" },
  "7th 62.0 s man vs JAMAL's calm head": { tail: "LEFT AGE: 29\nRIGHT AGE: 31\nSAME: NO", expect: "STRANGER" },
  "8th 17.2 s VALENTINA": { tail: "LEFT AGE: 28\nRIGHT AGE: 25\nSAME: YES", expect: "PASS" },
  "8th 8.8 s JAMAL": { tail: "LEFT AGE: 38\nRIGHT AGE: 28\nSAME: NO", expect: "PASS" },
  "8th 8.8 s JAMAL vs his calm head": { tail: "LEFT AGE: 38\nRIGHT AGE: 32\nSAME: NO", expect: "PASS" },
  "MEI, cafe picture": { tail: "LEFT AGE: 30\nRIGHT AGE: 25\nSAME: YES", expect: "PASS" },
  "OMAR, cafe picture": { tail: "LEFT AGE: 38\nRIGHT AGE: 32\nSAME: YES", expect: "PASS" },
  "JAMAL, hallway picture": { tail: "LEFT AGE: 38\nRIGHT AGE: 30\nSAME: NO", expect: "PASS" },
  "JAMAL, hallway, vs calm head": { tail: "LEFT AGE: 32\nRIGHT AGE: 32\nSAME: NO", expect: "PASS" },
};
// …and one answer whole (diag8/fault2 "final-jamal": JAMAL at 34 s beside his grinning portrait — the right man)
const FINAL_JAMAL = "LEFT: Apparent age ~35, oblong/narrow face, heavy-lidded almond eyes with flat brows, broad nose with wide bridge, medium lips, light stubble/beard, serious downward expression.\n\nRIGHT: Apparent age ~30, rounder/fuller face with prominent cheekbones, bright wide-open eyes with arched brows, broader nose with rounder tip, wide smiling mouth with full lips, neat beard.\n\nDifferences: The LEFT face is notably narrower and more elongated, with a longer, more angular jawline, whereas the RIGHT face is rounder and fuller with higher, more pronounced cheekbones. The nose on the LEFT appears longer and more narrow-bridged; the RIGHT nose is wider and rounder at the tip. The LEFT eyes appear heavier and more drooping; the RIGHT eyes are wider-set and more open. The overall facial structure — particularly the jaw shape and cheekbone prominence — reads as a meaningfully different person, not just lighting or expression differences.\n\nLEFT AGE: 35\nRIGHT AGE: 30\nSAME: NO";

test("fix 1 · the face question, word for word as it was tried, and its fixed lines read", () => {
  assert.ok(FACE_SAME_ASK.startsWith("This image holds TWO face pictures side by side, divided by a white bar: LEFT and RIGHT."));
  assert.ok(FACE_SAME_ASK.endsWith("End with EXACTLY these three lines and nothing after them:\nLEFT AGE: one whole number of years\nRIGHT AGE: one whole number of years\nSAME: YES or NO"));
  assert.equal(FACE_SAME_ASK.length, 1025, "the diagnosis' final-jamal prompt, 1,025 characters (checked equal to it, 2026-12-02)");
  assert.deepEqual(parseFaceSame(FINAL_JAMAL), { same: false, ageLeft: 35, ageRight: 30 });
  for (const [k, v] of Object.entries(FACE_SAME)) assert.ok(parseFaceSame(`(the reader's notes)\n\n${v.tail}`), k);
  assert.deepEqual(parseFaceSame("**SAME:** YES"), { same: true, ageLeft: null, ageRight: null });
  assert.equal(parseFaceSame("The faces look alike."), null, "no SAME line: unread");
  assert.equal(parseFaceSame(""), null);
});

test("fix 1 · NO RULE ON IT DECIDES ANYTHING — the age gate is refuted on the real answers, so it is logged only", () => {
  // (the plan's gate — SAME NO and 10+ years apart — on the proof's 16 answers: 3 of 9 strangers caught, and the right JAMAL
  //  at the eighth film's station called a stranger. And a bare NO calls every right JAMAL a stranger. Pinned, so nobody ships either.)
  const gate = (r: ReturnType<typeof parseFaceSame>, gap: number) => !!r && !r.same && r.ageLeft != null && r.ageRight != null && Math.abs(r.ageLeft - r.ageRight) >= gap;
  const caught = Object.values(FACE_SAME).filter((v) => v.expect === "STRANGER" && gate(parseFaceSame(v.tail), 10)).length;
  const falseAlarms = Object.entries(FACE_SAME).filter(([, v]) => v.expect === "PASS" && gate(parseFaceSame(v.tail), 10)).map(([k]) => k);
  assert.equal(caught, 3);
  assert.deepEqual(falseAlarms, ["8th 8.8 s JAMAL"]);
  const bareNo = Object.entries(FACE_SAME).filter(([, v]) => v.expect === "PASS" && parseFaceSame(v.tail)?.same === false).map(([k]) => k);
  assert.deepEqual(bareNo, ["8th 8.8 s JAMAL", "8th 8.8 s JAMAL vs his calm head", "JAMAL, hallway picture", "JAMAL, hallway, vs calm head"]);
  assert.equal((picture as Record<string, unknown>).faceStranger, undefined, "no stranger verdict is exported");
  // (…and the log line says so, whatever the answer)
  for (const v of Object.values(FACE_SAME)) assert.match(faceSameLine(parseFaceSame(v.tail), { who: "VALENTINA", what: "over-the-shoulder shot", calm: true }), /LOG ONLY: nothing is drawn again or chosen on it/);
  assert.match(faceSameLine(null, { who: "JAMAL", what: "single", calm: false }), /could not be read \(LOG ONLY\)/);
  assert.match(faceSameLine(parseFaceSame(FINAL_JAMAL), { who: "JAMAL", what: "single", calm: true }), /JAMAL's CALM head: NOT the same person \(ages 35 vs 30, 5 apart\)/);
  // (the old blind spot, pinned: the over-the-shoulder's read of the eighth film's 67.6 s stranger compares on nothing — hair off)
  const f24 = parseIdentityRead(lines("MOUSTACHE: NONE", "BEARD: NONE", "GLASSES: NO", "HAIR LENGTH: MEDIUM", "HAIR WORN: TIED", "HAIR COLOUR: DARK", "TOP SEEN: CHEST"));
  assert.deepEqual(identityDiffs({ moustache: "none", beard: "none", glasses: "no" }, f24, { hair: false }), []);
});

test("fix 1 · the engine reads the face and LOGS it: beside the calm head; never a redraw, never a try chosen on it", () => {
  const fn = between("const faceSameLogged = async (", "\n  };\n");
  assert.match(fn, /\): Promise<void> => \{/, "it returns nothing a caller could decide on");
  assert.ok(fn.includes("if (!faceSameOn() || !holdOn || !picRel || !who || !portraitOf(who)) return;"));
  // (the CALM head when the film has already made it — round 6's repair: a read that decides nothing never pays for a calm-face
  //  drawing; before any cut-in, the portrait's head, and the log says which)
  assert.ok(fn.includes("const head = firstName(who) in calmFaces ? await calmFaceFor(who) : await faceCutFor(who);"), "the calm head, never DRAWN for it");
  assert.ok(fn.includes("const calm = !!calmFaces[firstName(who)];"));
  assert.ok(fn.includes("faceCropOf(parseFaceTowardBox(await readWith(abs(picRel), FACE_TOWARD_BOX_ASK, 60)))"));
  assert.ok(fn.includes("ffPicture([picRel, head], faceSameFilter(cut), true, \"facesame\")"));
  // (UPDATED 2026-12-02, round 9 — 3a: the answer is also WRITTEN DOWN with the place's verdict, for an admin's eyes —
  //  `noted`; still never a decision. It was `faceSameLine(parseFaceSame(await readWith(abs(pair), FACE_SAME_ASK, 1024))`)
  assert.ok(fn.includes("const read = parseFaceSame(await readWith(abs(pair), FACE_SAME_ASK, 1024));") && fn.includes("faceSameLine(read, { who: who.trim(), what, calm })"));
  assert.ok(fn.includes("noted?.(read ? (read.same ? \"same\" : \"not\") : \"unread\");"));
  // (a cut-in is still kept or dropped on the old look only — cutInVerdict of characterIsIn — and its face is logged)
  const looked = between("const faceLooked = async (", "\n    };\n");
  assert.ok(looked.includes("await faceSameLogged(pic, who, `shot ${i + 1}'s ${what}`);"));
  assert.ok(looked.includes("if (next) await faceSameLogged(next, who, `shot ${i + 1}'s ${what}, drawn again`);"));
  assert.ok(looked.includes("return cutInVerdict(false, second).keep === \"second\" && next ? next : \"\";"));
  assert.ok(!/faceSameLogged[^;]*\)\s*\?/.test(looked), "its result is never a condition");
  // (…and the place's KEPT picture, each of the two beside their calm head, after the try is chosen)
  const kept = between("// (WHOSE FACES THEY ARE — round 6, fix 1", "masters[locKey] = { url, aOnLeft");
  assert.ok(kept.includes("faceCropOf(boxes[left ? \"left\" : \"right\"])"));
  // (the look that passed the stranger: room for its answer, and an answer that cannot be read is SAID)
  assert.ok(ENG.includes("{ maxTokens: roomy ? 1024 : 400, model: \"claude-sonnet-4-6\" }"));
  assert.ok(ENG.includes("character check — the answer could not be read"));
});

/* ═════ THE TWO HEADS, AND THE FACE CUT OUT ═════ */

// where the reader put the two heads (proofs6/crop-read), word for word
const BOX: Record<string, string> = {
  "master-base": "LEFT HAIR TOP: 8\nLEFT CHIN: 36\nLEFT FAR LEFT: 10\nLEFT FAR RIGHT: 36\nRIGHT HAIR TOP: 5\nRIGHT CHIN: 38\nRIGHT FAR LEFT: 55\nRIGHT FAR RIGHT: 85",
  "master-redraw": "LEFT HAIR TOP: 10\nLEFT CHIN: 36\nLEFT FAR LEFT: 14\nLEFT FAR RIGHT: 42\nRIGHT HAIR TOP: 7\nRIGHT CHIN: 35\nRIGHT FAR LEFT: 55\nRIGHT FAR RIGHT: 82",
  "7th 20.5 s": "LEFT HAIR TOP: 20\nLEFT CHIN: 55\nLEFT FAR LEFT: 27\nLEFT FAR RIGHT: 52\nRIGHT HAIR TOP: 10\nRIGHT CHIN: 42\nRIGHT FAR LEFT: 55\nRIGHT FAR RIGHT: 78",
  "8th f00": "LEFT HAIR TOP: 7\nLEFT CHIN: 28\nLEFT FAR LEFT: 37\nLEFT FAR RIGHT: 58\nRIGHT HAIR TOP: 18\nRIGHT CHIN: 43\nRIGHT FAR LEFT: 62\nRIGHT FAR RIGHT: 82",
  "8th 62.0 s": "LEFT HAIR TOP: 2\nLEFT CHIN: 22\nLEFT FAR LEFT: 30\nLEFT FAR RIGHT: 48\nRIGHT HAIR TOP: 27\nRIGHT CHIN: 46\nRIGHT FAR LEFT: 46\nRIGHT FAR RIGHT: 60",
};

test("the two heads: every real answer read (the one-person read gives none of them), and each cut is that one's own half", () => {
  assert.match(FACES_BOX_ASK, /never a hand or an arm/);
  assert.deepEqual(parseFacesBox(BOX["master-base"]), { left: { top: 8, chin: 36, left: 10, right: 36 }, right: { top: 5, chin: 38, left: 55, right: 85 } });
  assert.deepEqual(parseFacesBox(BOX["8th 62.0 s"]), { left: { top: 2, chin: 22, left: 30, right: 48 }, right: { top: 27, chin: 46, left: 46, right: 60 } });
  for (const [k, a] of Object.entries(BOX)) {
    const b = parseFacesBox(a);
    assert.ok(b.left && b.right, k);
    assert.equal(parseFaceBox(a), null, `${k}: the one-person read's limits never fit a two-shot`);
  }
  // (sides that cross make no sense; a missing number is no box for that side)
  assert.deepEqual(parseFacesBox("LEFT HAIR TOP: 5\nLEFT CHIN: 30\nLEFT FAR LEFT: 60\nLEFT FAR RIGHT: 80\nRIGHT HAIR TOP: 5\nRIGHT CHIN: 30\nRIGHT FAR LEFT: 10\nRIGHT FAR RIGHT: 30"), { left: null, right: null });
  assert.deepEqual(parseFacesBox("LEFT HAIR TOP: 5\nLEFT CHIN: 30\nLEFT FAR LEFT: 10"), { left: null, right: null });
  // (the tighter cut, proofs6/report-hair-crop: half a head-width each side, never past the middle between the two)
  const f00 = parseFacesBox(BOX["8th f00"]);
  const mid = ((37 + 58) / 2 + (62 + 82) / 2) / 200;
  const frac = (crop: string) => crop.match(/[\d.]+/g)!.map(Number); // [w, h, x, y]
  const [lw, , lx] = frac(bustCropOf(f00, "left")!);
  const [rw, , rx] = frac(bustCropOf(f00, "right")!);
  assert.ok(lx + lw <= mid + 0.001, "the left cut stops at the middle");
  assert.ok(rx >= mid - 0.001 && rx + rw <= 1.0001, "the right cut starts at the middle");
  // (the 62 s frame's room-nine woman — top 27, chin 46: a head 0.19 tall)
  const [, h, , y] = frac(bustCropOf(parseFacesBox(BOX["8th 62.0 s"]), "right")!);
  assert.ok(Math.abs(y - (0.27 - 0.15 * 0.19)) < 0.002 && Math.abs(y + h - (0.46 + 2 * 0.19)) < 0.002, `0.15 of a head above, two heads below the chin (${y}, ${h})`);
  const [, h2, , y2] = frac(bustCropOf(parseFacesBox(BOX["master-base"]), "right")!);
  assert.ok(y2 >= 0 && y2 + h2 <= 1.0001, "inside the picture");
  assert.equal(bustCropOf({ left: null, right: null }, "left"), null);
  // (the face cut out for the face read: the head and a little more)
  assert.equal(faceCropOf(null), null);
  assert.match(faceCropOf({ top: 20, chin: 60, left: 30, right: 60 })!, /^crop=iw\*0\.39:ih\*0\.48:iw\*0\.255:ih\*0\.16$/);
  assert.equal(faceSameFilter("crop=iw*0.5:ih*0.5:iw*0.1:ih*0.1"), "[0]crop=iw*0.5:ih*0.5:iw*0.1:ih*0.1,scale=-2:512,setsar=1,pad=iw+20:512:0:0:white[l];[1]scale=-2:512,setsar=1[r];[l][r]hstack=inputs=2");
  // (the face turned to us, in a cut-in: its own four lines — loose limits; the form only, it was not tried on the reader)
  assert.match(FACE_TOWARD_BOX_ASK, /the ONE person who FACES the camera/);
  assert.deepEqual(parseFaceTowardBox("HAIR TOP: 12\nCHIN: 30\nLEFT: 40\nRIGHT: 52"), { top: 12, chin: 30, left: 40, right: 52 });
  assert.equal(parseFaceTowardBox("HAIR TOP: 30\nCHIN: 31\nLEFT: 40\nRIGHT: 52"), null);
});

/* ═════ FIX 4 · THE HAIR, READ CLOSE (and whose words restyle whose hair) ═════ */

// the crop reads (proofs6/crop-read, diag8/fault1-hair), word for word
const LOOSE_CROPS = [
  "MOUSTACHE: NONE\nBEARD: NONE\nGLASSES: NO\nHAIR LENGTH: LONG\nHAIR GATHERED: NO\nHAIR WORN: LOOSE\nHAIR COLOUR: DARK", // master-base, VALENTINA
  "MOUSTACHE: NONE\nBEARD: NONE\nGLASSES: NO\nHAIR LENGTH: LONG\nHAIR GATHERED: NO\nHAIR WORN: LOOSE\nHAIR COLOUR: DARK", // master-redraw (hair behind the shoulder)
  "MOUSTACHE: NONE\nBEARD: NONE\nGLASSES: NO\nHAIR LENGTH: MEDIUM\nHAIR GATHERED: NO\nHAIR WORN: LOOSE\nHAIR COLOUR: DARK", // the seventh film at 20.5 s
];
const TIED_CROP_320 = "MOUSTACHE: NONE\nBEARD: NONE\nGLASSES: NO\nHAIR LENGTH: MEDIUM\nHAIR GATHERED: YES\nHAIR WORN: TIED\nHAIR COLOUR: DARK"; // read 3 times of 3 (4 of 4)
const TIED_CROP_F00 = "MOUSTACHE: NONE\nBEARD: NONE\nGLASSES: NO\nHAIR LENGTH: LONG\nHAIR GATHERED: YES\nHAIR WORN: TIED\nHAIR COLOUR: DARK";
// the WHOLE frame at 3.2 s, the pair read — it called her ponytail loose
const PAIR_320 = "LEFT MOUSTACHE: FULL\nLEFT BEARD: FULL\nLEFT GLASSES: NO\nLEFT HAIR LENGTH: SHORT\nLEFT HAIR WORN: SHORT\nLEFT HAIR COLOUR: DARK\nRIGHT MOUSTACHE: NONE\nRIGHT BEARD: NONE\nRIGHT GLASSES: NO\nRIGHT HAIR LENGTH: MEDIUM\nRIGHT HAIR WORN: LOOSE\nRIGHT HAIR COLOUR: DARK";

test("fix 4 · the close read: no false alarm on a loose three-quarter view; the ponytail the wide read missed is caught", () => {
  assert.match(HAIR_CROP_ASK, /HAIR GATHERED: YES or NO[\s\S]*\nHAIR WORN: LOOSE \(falling free around the face and over the shoulders, not gathered\)/);
  assert.equal(HAIR_CROP_ASK.split("\n").filter((l) => /^[A-Z ]+: /.test(l)).length, 7);
  assert.equal(hairCropWanted(VALENTINA), true);
  assert.equal(hairCropWanted(JAMAL), false, "short hair: nothing to tie");
  for (const c of LOOSE_CROPS) assert.deepEqual(hairCropDiffs(VALENTINA, parseHairCrop(c)), [], c.slice(60, 120));
  assert.equal(parseHairCrop(TIED_CROP_320)?.gathered, "yes");
  assert.deepEqual(hairCropDiffs(VALENTINA, parseHairCrop(TIED_CROP_320)), ["hair worn"]);
  assert.deepEqual(hairCropDiffs(VALENTINA, parseHairCrop(TIED_CROP_F00)), ["hair worn"]);
  // (gathered alone is enough: worn LOOSE but gathered YES is a tail)
  assert.deepEqual(hairCropDiffs(VALENTINA, parseHairCrop(TIED_CROP_320.replace("HAIR WORN: TIED", "HAIR WORN: LOOSE"))), ["hair worn"]);
  // THE WHOLE FLOW on the 3.2 s frame: the pair read finds nothing wrong with her hair; which side she is on is its own
  // answer (by the beard); her cut-out reads TIED — "hair worn", as if the pair read had found it
  const left = parseIdentityRead(PAIR_320, "LEFT"), right = parseIdentityRead(PAIR_320, "RIGHT");
  const d = identityPairDiffs(left, right, VALENTINA, JAMAL, { hair: true });
  assert.ok(!d.a.includes("hair worn"), "the wide read missed it");
  assert.equal(pairSides(left, right, VALENTINA, JAMAL, { hair: true }), "a-right");
  assert.equal(pairSides(left, left, VALENTINA, VALENTINA), null, "both ways alike: not told");
});

test("fix 4 · the engine: the close read where hair is compared, inside the place's tries and their scores", () => {
  const fn = between("const hairClose = async (", "\n    };\n");
  assert.ok(fn.includes("if (!hairCropOn() || !readsHair || !idOn || !picRel) return;"));
  assert.ok(fn.includes("if (!hairCropWanted(held) || diffs.includes(\"hair worn\")) continue;"));
  assert.ok(fn.includes("const sides = pairSides(left, right, idHeld[0], idHeld[1], { hair: readsHair });"));
  assert.ok(fn.includes("bustCropOf(await facesBoxOfPic(picRel), side)") && fn.includes("readWith(abs(cut), HAIR_CROP_ASK, 160)"));
  assert.equal((ENG.match(/if \(left \|\| right\) await hairClose\(/g) || []).length, 2, "the try's read and its score");
});

test("fix 4 · whose words restyle whose hair: the held people's own (the patient's pinned hair is hers), at both askers", () => {
  const held = ["VALENTINA", "JAMAL"];
  assert.equal(storyRestyles(IDEA, ...SCENES.map((s) => `${s.visual} ${s.where}`), ...CAST), true, "every word: the patient's line switched the hold off");
  assert.equal(storyRestyles(...heldOwnWords({ held, topic: IDEA, cast: CAST, scenes: SCENES, figure: FIGURE })), false);
  assert.equal(storyRestyles(...heldOwnWords({ held, topic: IDEA, cast: CAST, scenes: SCENES, figure: FIGURE, env: { ACTED_RESTYLE_SCOPE: "off" } })), true);
  assert.ok(ENG.includes("const restyleWords = heldOwnWords({ held: heldPeople.map((c) => c.name), topic: opts.topic, cast: treatment.cast, scenes: treatment.scenes, figure: treatment.figure });"));
  assert.ok(ENG.includes("const restyled = held.length > 0 && storyRestyles(...restyleWords);"));
  assert.ok(ENG.includes("const readsHair = !storyRestyles(...restyleWords);"));
  assert.ok(!ENG.includes("storyRestyles(opts.topic,"), "no asker reads every word any more");
  // (…and the place's picture is never told "never tied back" where the story does restyle the hair)
  assert.equal(identityShort("VALENTINA", VALENTINA), "VALENTINA: dark hair worn LOOSE and down, never tied back.");
  assert.equal(identityShort("VALENTINA", VALENTINA, false), "VALENTINA: dark hair worn LOOSE and down, never tied back.");
  assert.equal(identityShort("VALENTINA", VALENTINA, true), "VALENTINA: dark hair.");
  assert.equal(identityShort("JAMAL", JAMAL, true), identityShort("JAMAL", JAMAL), "nothing of loose or tied was said of him");
  assert.equal(factsShort([{ name: "VALENTINA", held: VALENTINA, restyled: true }, { name: "JAMAL", held: JAMAL, restyled: true }]), "AS IN THEIR PHOTOS — VALENTINA: dark hair. JAMAL: short dark hair; a full beard and moustache, never shaved.");
  assert.ok(ENG.includes("factsShort(restyleScopeOn() ? [{ name: nameOf(spkA), held: idHeld[0], restyled: !readsHair }, { name: nameOf(spkB), held: idHeld[1], restyled: !readsHair }] : [{ name: nameOf(spkA), held: idHeld[0] }, { name: nameOf(spkB), held: idHeld[1] }])"));
});

/* ═════ FIX 3 · WHO IS SEEN IN THE FRAME A TAKE HANDS ON ═════ */

test("fix 3 · who is seen: the engine's own both-question, word for word; and the figure on a second fixed line", () => {
  const a = "VALENTINA, a Latina woman in her late twenties with dark hair", b = "JAMAL, a Black man in his early thirties with short dark hair and a beard";
  assert.equal(whoSeenAsk({ a, b }), `Person A is: ${a}. Person B is: ${b}. Are BOTH of them clearly visible in this image, each with their face in view? Answer YES or NO and nothing else.`);
  // (the old wordless check asked exactly this — it still does, when the switch is off)
  assert.ok(ENG.includes("Are BOTH of them clearly visible in this image, each with their face in view? Answer YES or NO and nothing else.`, [abs(prevFrameUrl)!], { maxTokens: 4 })"));
  const f = whoSeenAsk({ a, b, figure: `${FIGURE} (an old woman, thin white hair pinned back)` });
  assert.match(f, /\nBOTH: are BOTH of them clearly visible, each with their face in view\?\nFIGURE: is THE PATIENT IN BED NINE \(an old woman, thin white hair pinned back\) anywhere in the picture/);
  // the reader's three real answers (diag8/fault3/look-both-out.txt): shot 1's first frame, the sighting at 8.6 s, shot 5's seed
  assert.deepEqual(parseWhoSeen("YES"), { both: true, figure: null });
  assert.deepEqual(parseWhoSeen("NO"), { both: false, figure: null });
  assert.deepEqual(parseWhoSeen("NO\n"), { both: false, figure: null });
  assert.deepEqual(parseWhoSeen("BOTH: YES\nFIGURE: NO"), { both: true, figure: false });
  assert.deepEqual(parseWhoSeen("**BOTH:** NO\n**FIGURE:** YES"), { both: false, figure: true });
  assert.equal(parseWhoSeen("I can't tell."), null);
  assert.equal(bothSeen(null), true, "a read that cannot be made never costs a shot");
  assert.equal(bothSeen({ both: null, figure: false }), true);
  assert.equal(bothSeen({ both: false, figure: true }), false);
});

test("fix 3 · the engine: the frame a take hands on is read — in horror too, a sighting's too; never handed on without the two", () => {
  const hand = between("const twoBefore = twoFrame;", "// THE PLACE AS THE FILM LEFT IT (the sixth film, item 4");
  assert.ok(hand.includes("if (single || overShoulder) prevFrameUrl = twoFrame || master?.url || prevFrameUrl; else twoFrame = prevFrameUrl;"));
  // (a horror film's wordless shot, or a sighting, only — round 6's repair: every other film keeps the old look, byte for byte)
  assert.ok(hand.includes("if (sightHold && (horror || !!sighted) && !soloName && !runSolo && master?.url && prevFrameUrl && (silent || !!sighted) && !(beat && beat !== \"hold\") && i + 1 < scenesArr.length) {"), "horror or a sighting");
  // (round 6c, W7: `let` — a sighting that lost somebody may be taken once more, and its second read kept: ACTED_SIGHT_RETAKE)
  assert.ok(hand.includes("const heldWho = holding ? `${holding.who}${holding.look ? ` (${holding.look})` : \"\"}` : undefined;") && hand.includes("let seen = await whoSeen(prevFrameUrl, heldWho);"));
  assert.ok(hand.includes("let kept = bothSeen(seen) && !(holding && seen?.figure === false);"));
  assert.ok(hand.includes("? (still && bothSeen(await whoSeen(still)) ? still : \"\") || twoBefore || master.url"), "a sighting: its own still, else the frame before it");
  assert.ok(hand.includes("prevFrameUrl = back; twoFrame = back;"), "the frame the next cut-in is drawn from too");
  assert.ok(hand.includes("} else if (silent && !horror && !soloName && master?.url && prevFrameUrl && !(beat && beat !== \"hold\")) {"), "off: the old look, as it was");
  assert.ok(ENG.includes("!twoLost && !(sightHold && sighted)) {"), "a sighting's last frame is never the place's still");
});

test("fix 3 · the engine: a spoken shot of the two starts from a picture of the two — after the seed, before THE DEED", () => {
  const seedAt = ENG.indexOf("throw new Error(`[testmovie] scene ${i + 1}: no seed frame`)");
  const guardAt = ENG.indexOf("if (speakerSeenOn() && photoCuts && isTwoHander && !silent && !!speaker && master?.url");
  const deedAt = ENG.indexOf("// THE DEED (acted-staging.ts, 2026-11-29)");
  assert.ok(seedAt > 0 && guardAt > seedAt && deedAt > guardAt, "between no seed frame and THE DEED");
  const guard = between("if (speakerSeenOn() && photoCuts && isTwoHander", "const heldShown = heldFig");
  assert.ok(guard.includes("if (!bothSeen(await whoSeen(seedAbs, heldAsk))) {"), "one read answers both, when a sighted one is held");
  assert.ok(guard.includes("!single && !overShoulder && !soloName && !runSolo && !revealed && !sighted && !approvedFrames[i] && !opened && i > 0 && seedAbs !== abs(master.url)"));
  assert.ok(guard.indexOf("placeLeft(i)") < guard.indexOf("shownAt(i)") && guard.indexOf("shownAt(i)") < guard.indexOf("seedAbs = abs(master.url)!"), "placeLeft, then shownAt, then the place's own picture");
  assert.ok(guard.includes("sinceAnchor = 0; softSeams.add(i); hardSeams.add(i);"), "a straight cut");
  const deed = between("const deedFound = deedOf(eventAt(i), [spkA, spkB]);", "const deedAsk = deedPicture(");
  assert.ok(deed.includes("const doerSeen = !deedFound || !speakerSeenOn() || seedAbs === abs(master.url) || bothSeen(await whoSeen(seedAbs, heldAsk));"));
  assert.ok(deed.includes("const deed = doerSeen ? deedFound : null;"));
});

/* ═════ FIX 5 · THE SIGHTED ONE STAYS PUT ═════ */

const RULES = clipRules({ cartoon: false, sing: false, horror: true });
const SIDES = [{ name: "VALENTINA", side: "right" }, { name: "JAMAL", side: "left" }];
const STAGING = Object.keys(ACTED_STAGINGS)[0];
/** shot 2's clip as the engine builds a sighting's wordless clip (silentRules → soundRule → STILL_LIPS → fitClipPrompt) */
const shot2 = (o: Record<string, unknown>): { prompt: string; gaveUp: string } => {
  const scared = faceNote({ horror: true, visual: SCENES[1].visual, speaker: "VALENTINA", other: "JAMAL", mood: "" });
  let play = silentRules(RULES, { staging: STAGING, event: eventAt(1), sides: SIDES, face: scared, sighted: true, sight: FIGURE, ...o });
  play = { ...play, steady: soundRule(play.steady, { silent: true, words: [IDEA, SCENES[1].where, SCENES[1].visual, SCENES[1].caption] }) };
  play = { ...play, look: `${STILL_LIPS} ${play.look}`, lookTight: `${STILL_LIPS} ${play.lookTight}`, lookShort: `${STILL_LIPS} ${play.lookShort}` };
  return fitClipPrompt({ voice: NOBODY_SPEAKS, voiceDesc: "", ...play });
};

test("fix 5 · shot 2's clip: the hold words, no 'gently alive', inside 2,500 — the very prompt of the one real take (1,974)", () => {
  assert.equal(eventAt(1), SCENES[1].visual);
  assert.equal(figureGoes(clipEvent(eventAt(1), EVENT_MAX), FIGURE), false, "she sits, faces her corner: no verb of going");
  const old = shot2({ keepTwo: false });
  const hold = shot2({ keepTwo: false, hold: true });
  assert.equal(old.prompt.length, 1999, "today's");
  assert.equal(hold.prompt.length, 1974, "proofs6/kling-hold/prompt-hold.txt, the take that held her still");
  assert.ok(hold.prompt.includes("THE PATIENT IN BED NINE does not move at all from the first frame to the last"));
  assert.ok(!/a few slow steps/.test(hold.prompt) && !/gently alive/.test(hold.prompt) && !/["“”]/.test(hold.prompt));
  assert.ok(!/is on the (?:left|right)\./.test(hold.prompt), "the hold names neither of the two");
  assert.ok(/a few slow steps/.test(old.prompt) && /gently alive/.test(old.prompt));
  // (…and A SIGHTING AND A HORROR WORDLESS SHOT KEEP THEIR TWO — ACTED_KEEP_TWO: the take cut away inside itself)
  const two = shot2({ keepTwo: true, keepSighted: true, hold: true });
  assert.ok(two.prompt.includes(KEEP_TWO) && two.prompt.length <= KLING_PROMPT_MAX && !two.gaveUp, `${two.prompt.length}`);
  // (RAISED ON PURPOSE — the owner, 2026-12-06: "millions of films … all realms" — overfit audit §4.5; it was 2122: KEEP_TWO lost
  //  "as they stand now", which froze a wordless shot's own blocking — 19 characters shorter)
  assert.equal(two.prompt.length, 2103);
  // (off — no hold, no keepSighted: byte for byte as before; keepTwo alone never reaches a sighting, as before)
  assert.equal(shot2({ keepTwo: false, hold: false, keepSighted: false }).prompt, old.prompt);
  assert.equal(shot2({ keepTwo: true }).prompt, old.prompt);
  // (a horror wordless shot that is no sighting — shot 1, the opening hold — keeps its two once told)
  const hold1 = silentRules(RULES, { staging: STAGING, event: eventAt(0), sides: SIDES, keepTwo: true });
  assert.ok(hold1.look.includes(KEEP_TWO));
  assert.ok(!silentRules(RULES, { staging: STAGING, event: eventAt(0), sides: SIDES, keepTwo: false }).look.includes(KEEP_TWO));
});

test("fix 5 · a sighted one who GOES keeps the words of going; the clause test reads the figure's own clause", () => {
  const walks = "Through the open door down the hall, THE PATIENT IN BED NINE rises and walks slowly toward the dark corner.";
  assert.equal(figureGoes(walks, FIGURE), true);
  assert.equal(sightingClip(walks, FIGURE, false, false, true), `Far off beyond them, already in the picture, is ${FIGURE}. ${walks} ${SIGHT_MOVES}`);
  assert.equal(figureGoes("THE PATIENT IN BED NINE sits facing her corner as Jamal and Valentina turn to watch her.", FIGURE), false, "their turning is theirs");
  assert.equal(figureGoes("Valentina and Jamal glance at the doorway, where the old woman in bed nine slowly stands up.", FIGURE), true, "named another way");
  assert.match(sightingClip(eventAt(1), FIGURE, false, false, true), /^Far off beyond them, already in the picture, is THE PATIENT IN BED NINE, exactly as the starting picture has them\./);
  assert.equal(sightingClip(eventAt(1), FIGURE), sightingClip(eventAt(1), FIGURE, false, false, false), "no hold: as before");
  // (a shadow, and a genre's figure, are as before)
  assert.equal(sightingClip(eventAt(1), FIGURE, true, false, true), sightingClip(eventAt(1), FIGURE, true));
  assert.equal(sightingClip(eventAt(1), FIGURE, false, true, true), sightingClip(eventAt(1), FIGURE, false, true));
  // (…a spoken sighting too: stagedRules says the same hold, and drops "gently alive" beside it)
  const staged = stagedRules(RULES, { staging: STAGING, event: eventAt(1), sighted: true, sight: FIGURE, hold: true });
  assert.ok(staged.look.includes("does not move at all") && !staged.look.includes("gently alive"));
  assert.deepEqual(stagedRules(RULES, { staging: STAGING, event: eventAt(1), sighted: true, sight: FIGURE, hold: false }), stagedRules(RULES, { staging: STAGING, event: eventAt(1), sighted: true, sight: FIGURE }));
});

test("fix 5 · held until the film leaves the station; a later clip there is told she stays, or never told of her", () => {
  assert.equal(figureHeldUntil({ visuals: VISUALS, places: PLACES, figure: FIGURE, from: 1 }), 5, "shots 3–5 (the station), not room nine");
  // (a later shot there that has her go ends it there)
  const gone = [...VISUALS]; gone[3] = "Jamal looks up: the old woman in bed nine is gone from her bed.";
  assert.equal(figureHeldUntil({ visuals: gone, places: PLACES, figure: FIGURE, from: 1 }), 3);
  assert.equal(figureNamedIn(SCENES[2].visual, FIGURE), true, "'the old woman in bed nine' is her");
  assert.equal(figureNamedIn(SCENES[4].visual, FIGURE), false);
  assert.equal(withoutFigure(SCENES[2].visual, FIGURE), "Valentina and Jamal both glance toward the open doorway.");
  assert.equal(withoutFigure(SCENES[4].visual, FIGURE), SCENES[4].visual, "words that never name her: as they are");
  assert.equal(withoutFigure(SCENES[1].visual, FIGURE), "", "a sentence whose main clause is hers goes whole (its lead-in, 'Through the open door…', is no clause)");
  assert.equal(withoutFigure("Jamal turns toward the hall, where the old woman in bed nine sits, facing her corner, as Valentina freezes.", FIGURE), "Jamal turns toward the hall, as Valentina freezes.", "…and what only goes on about her");
  assert.match(figureStays(FIGURE), /^THE PATIENT IN BED NINE stays exactly as before, far off: the same pose in the same spot — never standing up, never turning, never a single step, never leaving\.$/);
  assert.match(figureKept(FIGURE), /reference image 1 has them — the same pose, the same place; never gone, never moved\./);
  // the engine: held from the sighting, told in the rules the fitter keeps whole, the words without her when not shown
  assert.ok(ENG.includes("const held = holdFrom(i, { who: s.who, entry: s.entry, shadow: !!sightings[i]?.shadow });"));
  // (round 12's repair: …and a sighting that could not be seen at a glance twice leaves its one out the same way — sightUnseen)
  assert.ok(ENG.includes("const clipWords = heldFig && heldShown === false ? withoutFigure(eventAt(i), heldFig.who) : sightUnseen ? withoutFigure(eventAt(i), sightUnseen) : eventAt(i);"));
  assert.ok(ENG.includes("if (heldFig && heldShown === true) playRules = { ...playRules, steady: `${playRules.steady} ${figureStays(heldFig.who)}` };"));
  assert.ok(ENG.includes("playRules = stagedRules(rules, { staging: chainStaging, event: clipWords,") && ENG.includes("actLead(clipWords)"));
  assert.ok(ENG.includes("const told = quietOn && !lastReveal && !sighted ? unspoken(absentOut(clipWords)) : clipWords;"));
  assert.ok(ENG.includes("keepTwo: !horror || keepTwoOn(),") && ENG.includes("...(keepTwoOn() ? { keepSighted: true } : {}), ...(sightHoldOn() ? { hold: true } : {})"));
  assert.ok(ENG.includes("const overKeeps = heldHere && (await whoSeen(overFrom,"));
});

test("fix 5 · NO END FRAME for a sighting (one take with it was frozen like a picture)", () => {
  const sight = between("// THE SIGHTING (acted-staging.ts → sightingOf, sightingPicture). WHEN THEY SEE IT", "const sightedShadow = ");
  assert.ok(!/endImage/.test(sight), "the sighting block never sets an end frame");
  // (the only end frames are a change of the place and a deed, as before)
  assert.equal((ENG.match(/endImage = abs\(pic\);/g) || []).length, 2);
});

/* ═════ THE OWNER'S NOTE · THE SIGHTING KEEPS ITS PLACE ═════ */

test("the sighting keeps its place: nothing built into it; seen through a door, it is HER room (room nine, dim) — a slice", () => {
  const s = sightingOf({ moment: eventAt(1), startedFrom: [VISUALS[0]], speakers: ["VALENTINA", "JAMAL"], cast: CAST, names: [] });
  assert.ok(s && s.who === FIGURE);
  assert.equal(seenThroughDoor(s!.words), true);
  assert.equal(seenThroughDoor("Far down the corridor THE PATIENT IN BED NINE stands under the exit sign."), false);
  assert.equal(figureRoomOf({ name: FIGURE, wheres: SCENES.map((x) => x.where), here: WARD }), ROOM9);
  assert.equal(figureRoomOf({ name: "the woman", wheres: [WARD, ROOM9], here: WARD }), "", "no word of her name in any place");
  const base = { moment: s!.words, sides: SIDES, seen: CAST[2], outdoors: false, mood: "Every living person in it looks tense, wary or afraid — nobody smiles, grins or laughs.", creature: false };
  for (const ref of ["figure", null] as const) {
    const old = sightingPicture({ ...base, ...(ref ? { ref, name: FIGURE } : {}) });
    const kept = sightingPicture({ ...base, ...(ref ? { ref, name: FIGURE } : {}), keepPlace: true, room: ROOM9 });
    assert.ok(kept.length <= SIGHT_PICTURE_MAX, `${kept.length}`);
    assert.ok(kept.includes(SIGHT_PLACE_KEPT));
    assert.match(kept, /They are in ANOTHER room, through a door ALREADY in the photo along this place's side, now partly open: their own room \(room nine, a dark hospital patient room with one weak lamp\), dim, never brighter than here; only a slice shows past the door frame — its edge, the foot of a bed, their small shape\./);
    assert.ok(kept.includes(`(its words say WHAT it is and WHERE): ${s!.words}`), "the moment's own words whole");
    // (off: byte for byte as before)
    assert.equal(sightingPicture({ ...base, ...(ref ? { ref, name: FIGURE } : {}), keepPlace: false, room: ROOM9 }), old);
  }
  // (no door in the words: the place kept, nothing of another room; out of doors: nothing built)
  assert.equal(sightPlaceNote({ moment: "Far down the corridor she stands under the exit sign." }), SIGHT_PLACE_KEPT);
  assert.match(sightPlaceNote({ moment: s!.words, room: ROOM9, short: true }), /their own room \(room nine\), dim/);
  assert.equal(sightPlaceNote({ moment: s!.words, outdoors: true }), "THE PLACE STAYS EXACTLY AS IN THE PHOTO: nothing is built into it.");
  // the engine passes it to both editors' asks
  assert.equal((ENG.match(/\.\.\.\(keepPlace \? \{ keepPlace, room \} : \{\}\)/g) || []).length, 2);
  assert.ok(ENG.includes("const room = keepPlace && seenThroughDoor(s.words) ? figureRoomOf({ name: [s.who, threat?.name || \"\", lineName(s.entry)].filter(Boolean).join(\" \"), wheres: whereAt, here: whereAt[i] }) : \"\";"));
});

/* ═════ FIX 7 · THE SCRIPT'S OWN FIGURE, AND HER PORTRAIT ON NOTHING ═════ */

test("fix 7 · a faceless PATIENT row is the script's figure: the old speaker list finds no figure, the new one finds hers", () => {
  // the cast as the page posted it: VALENTINA (photo), JAMAL (photo), PATIENT (no photo, an auto voice, no line)
  const posted = [{ name: "VALENTINA", faceUrl: "/avatars/valentina_0.jpg" }, { name: "JAMAL", faceUrl: "/avatars/tunde_0.jpg" }, { name: "PATIENT", faceUrl: null }];
  const allSpeakers = ["VALENTINA", "JAMAL"];
  const peopleOld = posted.map((c) => c.name);
  assert.equal(namedFigure({ figure: FIGURE, cast: CAST, speakers: ["VALENTINA", "JAMAL", ...allSpeakers, ...peopleOld] }), null, "the eighth film: no figure of its own");
  const found = namedFigure({ figure: FIGURE, cast: CAST, speakers: ["VALENTINA", "JAMAL", ...allSpeakers, ...posted.filter((c) => !!c.faceUrl).map((c) => c.name)] });
  assert.equal(found?.entry, CAST[2]);
  assert.equal(storyThreat({ cast: CAST, speakers: allSpeakers, last: VISUALS[12] }), null, "why there was no portrait at all");
  assert.equal(threatFromWords({ visuals: VISUALS, said: SCENES.map((x) => x.caption), idea: IDEA, speakers: allSpeakers, cast: CAST, names: ["PATIENT"] }), null);
  // the row itself: no photo, no line, the figure's name → never one of the film's people
  assert.equal(isFigureRow(posted[2], { figure: FIGURE, speakers: allSpeakers }), true);
  assert.equal(isFigureRow(posted[1], { figure: FIGURE, speakers: allSpeakers }), false, "a photographed actor");
  assert.equal(isFigureRow({ name: "PATIENT", faceUrl: null }, { figure: FIGURE, speakers: [...allSpeakers, "PATIENT"] }), false, "one with a line speaks");
  assert.equal(isFigureRow({ name: "NURSE", faceUrl: null }, { figure: FIGURE, speakers: allSpeakers }), false);
  assert.ok(ENG.includes("speakers: namedFigureOn() ? [spkA, spkB, ...allSpeakers, ...castActors.filter((c) => c.role !== \"threat\" && !!c.faceUrl).map((c) => c.name)] : [spkA, spkB, ...allSpeakers, ...peopleNames]"));
  assert.ok(ENG.includes("const figureRow = (c: { name: string; faceUrl?: string | null }): boolean => namedFigureOn() && isFigureRow(c, { figure: treatment.figure, speakers: spokenNames });"));
  assert.ok(ENG.includes("const peopleNames = castActors.filter((c) => c.role !== \"threat\" && !figureRow(c)).map((c) => c.name);"));
});

test("fix 7 · the figure's portrait on a plain backdrop, said last; then cut to the figure by one read", () => {
  const hint = "a dark, moody, cinematic horror scene, photorealistic like a frame from a live-action horror film";
  const p = figurePortrait(CAST[2], hint);
  assert.equal(onPlainBackdrop(p), `${p} ${PLAIN_BACKDROP}`);
  assert.ok(onPlainBackdrop(p).endsWith("lit evenly enough that the whole figure, head to feet, is clearly seen."));
  assert.match(PLAIN_BACKDROP, /no room, no wall, no window, no door, no bed, no furniture, no lamp/);
  assert.match(FIGURE_BOX_ASK, /TOP: the highest point of the figure\nBOTTOM: the lowest point of the figure/);
  const box = parseFigureBox("TOP: 8\nBOTTOM: 96\nLEFT: 30\nRIGHT: 66");
  assert.deepEqual(box, { top: 8, bottom: 96, left: 30, right: 66 });
  assert.equal(figureCropOf(box), "crop=iw*0.48:ih*0.94:iw*0.24:ih*0.05");
  assert.equal(figureCropOf(parseFigureBox("TOP: 1\nBOTTOM: 99\nLEFT: 2\nRIGHT: 98")), null, "it fills the picture: nothing to cut");
  assert.equal(parseFigureBox("TOP: 40\nBOTTOM: 50\nLEFT: 30\nRIGHT: 66"), null, "no standing figure is ten points tall");
  assert.ok(ENG.includes("const onNothing = figurePlainOn() && !/this ONE creature alone/.test(portraitAsk);"));
  assert.ok(ENG.includes("prompt: onNothing ? onPlainBackdrop(portraitAsk) : portraitAsk,"));
  assert.ok(ENG.includes("const cut = figureCropOf(parseFigureBox(await readWith(abs(img), FIGURE_BOX_ASK, 40)));"));
});

/* ═════ FIX 8 · THE REVEAL FACES THE WALL ═════ */

test("fix 8 · 'pressed flat to the wall, facing it' is turned AWAY; the lamp that lit her is not said", () => {
  const shot13 = VISUALS[12];
  assert.match(revealFacing(shot13), /turned AWAY from the camera, its face to the wall/);
  assert.equal(revealFacing(shot13, { ACTED_REVEAL_FACING: "off" }), "", "round 2's words only — the eighth film's miss");
  assert.match(revealFacing("She stands pressed against the corner, unmoving."), /turned AWAY/);
  assert.equal(revealFacing("She stands with her back pressed against the wall, staring at them."), "", "her back to the wall faces the room");
  assert.equal(revealFacing("She stands by the wall, facing them."), "");
  assert.equal(revealFacing("she stares at them"), "");
  assert.match(revealFacing("Patient In Bed Nine stands rigid, facing the wall"), /turned AWAY/, "round 2's own case");
  assert.equal(unlitMoment(shot13), "In the far corner THE PATIENT IN BED NINE stands pressed flat to the wall, facing it, unmoving.");
  assert.equal(unlitMoment("In the dark corner untouched by the night-light, Patient In Bed Nine stands rigid, facing the wall, thin white hair unmoving, one wet eye catching the faint glow as Valentina and Jamal freeze near the empty bed."), "In the dark corner untouched by the night-light, Patient In Bed Nine stands rigid, facing the wall, thin white hair unmoving, as Valentina and Jamal freeze near the empty bed.");
  assert.equal(unlitMoment(VISUALS[0]), VISUALS[0]);
  const on = revealTowardPicture({ nameA: "VALENTINA", nameB: "JAMAL", moment: shot13, thingKind: "figure", thingRef: 2, twoRef: 3 });
  assert.ok(on.includes("turned AWAY from the camera") && !/catching the lamp/.test(on));
  const off = revealTowardPicture({ nameA: "VALENTINA", nameB: "JAMAL", moment: shot13, thingKind: "figure", thingRef: 2, twoRef: 3, env: { ACTED_REVEAL_FACING: "off" } });
  assert.ok(!off.includes("turned AWAY") && /catching the lamp/.test(off), "off: as round 2 drew it");
});

/* ═════ FIX 9 · EACH TOP SAID ONE WAY ═════ */

test("fix 9 · the logged wardrobe line: short-sleeved scrubs, nothing under; a layered line keeps its layers", () => {
  assert.equal(plainSleeves("forest green scrubs with the sleeves rolled to his elbows"), "forest green short-sleeved scrubs, nothing worn under the top");
  assert.equal(plainSleeves("light blue scrubs under a navy knit cardigan"), "light blue short-sleeved scrubs under a navy knit cardigan");
  assert.equal(plainSleeves("a charcoal flannel shirt with sleeves pushed up, dark jeans and brown boots"), "a charcoal flannel shirt with long sleeves rolled to the elbows, dark jeans and brown boots, nothing worn under the top");
  assert.equal((plainSleeves("a charcoal flannel shirt with sleeves pushed up, dark jeans and brown boots").match(/sleeve/g) || []).length, 1, "rolled, once");
  // (no top of a short-sleeved kind and nothing rolled: as it was)
  for (const w of ["black cotton gi top, grey practice pants", "a soot-dark leather apron over an undyed linen shirt, rolled sleeves and heavy boots", "a pale grey linen dress with long sleeves under a deep indigo wool overdress"]) assert.equal(plainSleeves(w), w);
  const said = "JAMAL: forest green scrubs with the sleeves rolled to his elbows, white sneakers\nVALENTINA: light blue scrubs under a navy knit cardigan, white clogs";
  assert.deepEqual(parseWorldWardrobe(said, ["JAMAL", "VALENTINA"], true), { jamal: "forest green short-sleeved scrubs, white sneakers, nothing worn under the top", valentina: "light blue short-sleeved scrubs under a navy knit cardigan, white clogs" });
  assert.deepEqual(parseWorldWardrobe(said, ["JAMAL", "VALENTINA"], true, false), { jamal: "forest green scrubs with the sleeves rolled to his elbows, white sneakers", valentina: "light blue scrubs under a navy knit cardigan, white clogs" });
});

/* ═════ FIXES 2 AND 6 · THE CALL SITES OF THE WRITER'S HELPERS ═════ */

test("fix 2 · the silent close-up is of the sentence's subject: shot 4 is JAMAL's", () => {
  const pair = ["VALENTINA", "JAMAL"];
  assert.equal(beatWho({ who: subjectFirst(VISUALS[3], pair), pair, lastSpeaker: "VALENTINA" }), "JAMAL");
  assert.ok(ENG.includes("const named = reactSubjectOn() ? subjectFirst(scene.visual, [spkA, spkB]) : [spkA, spkB].filter((n) => !!n && new RegExp("));
  assert.ok(ENG.includes("const who = soloName || beatWho({ who: scene.who?.length ? scene.who : named, pair: [spkA, spkB], lastSpeaker: spokeBefore(i) });"));
});

/* ═════ THE REPAIR OF ROUND 6 (the review's findings on the picture builder's half) ═════ */

/** the engine's condition after `if (` at `start`, to its matching bracket — evaluated as written */
const condAt = (start: string): string => {
  const a = ENG.indexOf(start);
  assert.ok(a >= 0, start);
  let depth = 0, k = ENG.indexOf("(", a);
  const from = k;
  for (; k < ENG.length; k++) { if (ENG[k] === "(") depth++; else if (ENG[k] === ")") { depth--; if (!depth) break; } }
  return ENG.slice(from + 1, k);
};
const holds = (expr: string, scope: Record<string, unknown>): boolean => new Function(...Object.keys(scope), `return !!(${expr});`)(...Object.values(scope)) as boolean;

test("repair · the hand-on read runs only on a horror film's wordless shot or a sighting — every other film keeps the old look", () => {
  const fresh = condAt("if (sightHold && (horror || !!sighted)");
  const old = condAt("} else if (silent && !horror && !soloName && master?.url && prevFrameUrl");
  // a wordless, non-last shot of a two-hander with a place picture: a kids cartoon, an anime, a sung film, a moral tale have one
  const shot = { soloName: "", runSolo: "", master: { url: "/renders/m.jpg" }, prevFrameUrl: "/renders/last.jpg", silent: true, sighted: null as unknown, beat: null, i: 3, scenesArr: { length: 8 } };
  for (const horror of [false, true]) for (const sightHold of [true, false]) {
    const takesNew = holds(fresh, { ...shot, horror, sightHold });
    const takesOld = !takesNew && holds(old, { ...shot, horror });
    // (the branch before round 6: the old look for a film that is not horror, none for horror)
    assert.deepEqual([takesNew, takesOld], horror ? [sightHold, false] : [false, true], `horror ${horror}, ACTED_SIGHT_HOLD ${sightHold ? "on" : "off"}`);
  }
  // a sighting (acted films only — never a cartoon) takes the new read in any genre
  assert.equal(holds(fresh, { ...shot, horror: false, sightHold: true, silent: false, sighted: { who: FIGURE } }), true);
  assert.ok(ENG.includes("const sightOn = staged && (horror || plain) && !cartoon && isTwoHander;"), "a sighting is never a cartoon's");
});

test("repair · non-acted formats keep their checks: the character check's budget, and the wardrobe's words", () => {
  assert.ok(ENG.includes("const roomy = faceSameOn() && !cartoon && !sing;"), "a kids cartoon's or anime's character check keeps 400 tokens");
  assert.ok(ENG.indexOf("const cartoon = !!tmpl.cartoon || drawn;") < ENG.indexOf("const roomy = "), "declared before the closure");
  assert.ok(ENG.includes("names, today, plainSleevesOn() && !cartoon && !sing);"), "only a photographed film's tops are said one way");
  // (the words an anime's MEI would wear, as the review read them: unchanged with the flag false)
  const said = "MEI: a faded blue t-shirt with the sleeves rolled up, grey cargo trousers and white canvas sneakers\nRAJ: a black polo shirt tucked into dark jeans, brown leather belt and worn trail boots";
  assert.deepEqual(parseWorldWardrobe(said, ["MEI", "RAJ"], true, false), { mei: "a faded blue t-shirt with the sleeves rolled up, grey cargo trousers and white canvas sneakers", raj: "a black polo shirt tucked into dark jeans, brown leather belt and worn trail boots" });
  assert.equal(parseWorldWardrobe(said, ["MEI"], true, true).mei, "a faded blue short-sleeved t-shirt, grey cargo trousers and white canvas sneakers, nothing worn under the top");
});

test("repair · a sighting's picture ask is never longer than before round 6 — with the eighth film's own sighting and room nine", () => {
  const s = sightingOf({ moment: eventAt(1), startedFrom: [VISUALS[0]], speakers: ["VALENTINA", "JAMAL"], cast: CAST, names: [] })!;
  const mood = "Every living person in it looks tense, wary or afraid — nobody smiles, grins or laughs, and their faces show it plainly.";
  const unit = "The door of the supply closet stands shut; ";
  let keptAt = -1;
  for (const ref of [null, "figure", "scene", "creature"] as const) for (const creature of [false, true]) for (let n = 0; n <= 10; n++) {
    const base = { moment: s.words, sides: SIDES, seen: CAST[2], outdoors: false, mood, creature, state: unit.repeat(n).trim(), ...(ref ? { ref, name: FIGURE } : {}) };
    const old = sightingPicture(base);
    const now = sightingPicture({ ...base, keepPlace: true, room: ROOM9 });
    assert.ok(now.length <= Math.max(SIGHT_PICTURE_MAX, old.length), `ref ${ref}, creature ${creature}, state ${n}: ${now.length} (before: ${old.length})`);
    if (old.length > SIGHT_PICTURE_MAX) assert.equal(now, old, "past the limit before round 6 already: exactly those words");
    if (ref === "figure" && !creature && n === 4) keptAt = now.includes(SIGHT_PLACE_KEPT) ? now.length : 0;
  }
  // (the eighth film's figure with a 171-character state: it ran to 2,441 — now the place is still said kept, inside the limit)
  assert.ok(keptAt > 0 && keptAt <= SIGHT_PICTURE_MAX, `${keptAt}`);
  // (with nothing of the place asked, the words before round 6 exactly — pinned above too)
  const plainBase = { moment: s.words, sides: SIDES, seen: CAST[2], mood, plain: true, state: unit.repeat(10).trim() };
  assert.ok(sightingPicture({ ...plainBase, keepPlace: true, room: ROOM9 }).length <= Math.max(SIGHT_PICTURE_MAX, sightingPicture(plainBase).length));
});

test("repair · the reveal turned away in its picture is turned away in its CLIP too — and stays inside 2,500", () => {
  const shot13 = VISUALS[12];
  const rules = silentRules(RULES, { staging: STAGING, event: shot13, eventMax: 400, sides: SIDES, reveal: true, drawn: true, creature: false, outdoors: false, seen: true });
  const away = picture.towardClipNotes(rules, { stay: REVEAL_STAY, react: REVEAL_REACT, away: true });
  const was = picture.towardClipNotes(rules, { stay: REVEAL_STAY, react: REVEAL_REACT });
  assert.ok(/pale shape of its face in the light/.test(was.look) && /Only its HEAD moves/.test(was.look), "before: her face in the light, her head tilting");
  for (const k of ["look", "lookTight", "lookShort"] as const) {
    assert.ok(!/pale shape of its face in the light/.test(away[k]) && !/tilts slowly/.test(away[k]), k);
  }
  assert.ok(away.look.includes(picture.REVEAL_TURNED_AWAY) && away.look.includes("It does not move at all."));
  assert.deepEqual(picture.towardClipNotes(rules, { stay: REVEAL_STAY, react: REVEAL_REACT, away: false }), was, "not turned away: as before");
  const fitted = fitClipPrompt({ voice: NOBODY_SPEAKS, voiceDesc: "", ...away });
  assert.ok(fitted.prompt.length <= KLING_PROMPT_MAX && !fitted.gaveUp, `${fitted.prompt.length}`);
  // the engine: told so only when the picture's own words turn it away, behind ACTED_REVEAL_FACING
  assert.ok(ENG.includes("if (revealedToward) playRules = towardClipNotes(playRules, { stay: REVEAL_STAY, react: REVEAL_REACT, ...(revealFacingOn() && revealFacing(eventAt(i)) ? { away: true } : {}) });"));
  assert.ok(revealFacing(shot13) && !revealFacing(VISUALS[11]));
});

test("repair · shot 5's deed picture keeps the held patient — said first, inside the 320 characters it keeps", () => {
  assert.ok(ENG.includes("const deedKeeps = heldFig && heldShown === true ? figureKept(heldFig.who) : \"\";"));
  assert.ok(ENG.includes("kept: [deedKeeps, placeNow, madeOf].filter(Boolean).join(\" \"), outdoors });"));
  const ask = deedPicture({ deed: "Valentina lifts her wrist to check her watch.", sides: SIDES, kept: [figureKept(FIGURE), "The station's desk lamp is off.", "x".repeat(400)].join(" ") });
  assert.ok(ask.includes(`Already so, and kept exactly so: ${figureKept(FIGURE)}`));
  assert.equal(deedPicture({ deed: "Valentina lifts her wrist.", sides: SIDES, kept: ["", "The lamp is off."].filter(Boolean).join(" ") }), deedPicture({ deed: "Valentina lifts her wrist.", sides: SIDES, kept: "The lamp is off." }), "nobody held: as before");
});

test("repair · the page's 'See it · free' draws the script's figure on a plain backdrop, as the engine does", () => {
  const ui = read("app/routes/web.film.tsx");
  assert.ok(ui.includes("const prompt = figurePlainOn() && !/this ONE creature alone/.test(base) ? onPlainBackdrop(base) : base;"));
  assert.ok(ui.includes("const { figurePlainOn, onPlainBackdrop } = await import(\"../lib/acted-picture\");"));
  // (the same words the engine asks with, for the eighth film's patient)
  const hint = "a dark, moody, cinematic horror scene, photorealistic like a frame from a live-action horror film";
  const page = onPlainBackdrop(figurePortrait(CAST[2], hint));
  assert.ok(page.endsWith(PLAIN_BACKDROP));
});

test("repair · plainSleeves never says 'nothing under' beside an under-layer it names; the hair crop read when length is not agreed", () => {
  // (before the repair: "…, white clogs, nothing worn under the top" — beside its own undershirt)
  assert.equal(plainSleeves("navy scrubs with a fitted long-sleeved white undershirt, white clogs"), "navy scrubs with a fitted long-sleeved white undershirt, white clogs");
  assert.ok(!/nothing worn under/.test(plainSleeves("ceil blue scrub top with a grey thermal underneath, white sneakers")));
  assert.ok(!/nothing worn under/.test(plainSleeves("a black t-shirt over a white turtleneck")));
  assert.equal(plainSleeves("forest green scrubs with the sleeves rolled to his elbows"), "forest green short-sleeved scrubs, nothing worn under the top", "the eighth film's own: as round 6 had it");
  // (the two portrait reads disagreed on length — agreedRead drops it — and the hair is LOOSE: the close read still runs)
  assert.equal(hairCropWanted({ worn: "loose", colour: "dark" }), true);
  assert.equal(hairCropWanted({ worn: "loose", length: "short" }), false);
  assert.equal(hairCropWanted({ worn: "tied", length: "long" }), false);
  assert.equal(hairCropWanted(null), false);
});

test("repair · the hair cut-out is made and read once per picture and side (a try's score never reads it again)", () => {
  const fn = between("const hairClose = async (", "\n    };\n");
  assert.ok(fn.includes("const memoKey = `${picRel}|${side}`;") && fn.includes("hairCrops.set(memoKey, made);"));
  assert.ok(ENG.includes("const hairCrops = new Map<string, Promise<{ crop: string | null; cut: string; seen: CropRead | null }>>();"));
});

test("fix 6 · the stretch alone ends before JAMAL comes in, and its picture is of its own first moment", () => {
  const leads = SCENES.map((s) => (s.caption ? s.caption.split(":")[0] : null));
  const r = soloRunOf({ pair: ["VALENTINA", "JAMAL"], places: PLACES, leads, solos: SCENES.map((s) => s.solo), empty: SCENES.map((s) => s.beat === "insert"), whole: {}, visuals: VISUALS });
  assert.deepEqual(r.run && { from: r.run.from, to: r.run.to, master: r.run.master }, { from: 5, to: 7, master: 8 }, "shots 6–8; room nine's picture from shot 9");
  assert.ok(ENG.includes("whole: soloWhole, visuals: scenesArr.map((s) => s.visual) });"));
  assert.ok(ENG.includes("const own = soloRunOwn({ masterWords: run.master >= 0 ? scenesArr[run.master]?.visual : \"\", moment: first?.visual, later: scenesArr.slice(run.from + 1, run.to + 1).map((s) => s.visual), absent: run.other });"));
  assert.ok(ENG.includes("gone: own.gone, stands: own.stands,"));
});
