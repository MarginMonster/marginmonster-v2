/* THE SEVENTH FILM'S PICTURES (2026-12-02, "The Hollow Between Shifts" — acted-picture.ts). Room nine's picture of the two
 * failed the look against the photos three times and the last try was kept: half the film had a ponytailed VALENTINA and
 * another man for JAMAL. A stock portrait's head was cut at fixed fractions (OMAR's and RAJ's beards cut at the mouth,
 * JAMAL's sweater in). A place's picture was told the portraits' facts only on a redraw, and the posture note past the 560
 * characters it is given of its moment. And JAMAL's singles were lost on "somebody else at its edge". The fixtures are the
 * REAL answers of the reader the engine's reads use (Claude Sonnet 4.6, hosted on Replicate) about the stock portraits;
 * the measured boxes were LOOKED at cut (scratchpad picture-round2/heads). Stock cast only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { HEAD_CROP, hairHeld, parseIdentityRead, STOCK_PORTRAIT } from "../app/lib/acted-grammar.ts";
import { SEATED_NOTE, STANDS_NOTE, postureNote, stagedTwoShot } from "../app/lib/acted-staging.ts";
import {
  CARRY_FROM, CARRY_HEAD_A, CARRY_HEAD_B, EDGE_KEEP, FACE_BOX_ASK, MOMENT_CLOSE, MOMENT_STAGED, SEATED_SHORT, STANDS_SHORT, STOCK_HEADS, TWO_DISTINCT,
  bestPlaceTry, boxOfFace, carryLead, carryNotes, carryPerson, carryTwoPicture, cropOf, edgeTrimCrop, edgeTrimOn, factsFirstOn, factsShort, headCropFor, headFitOn,
  identityShort, keepTwoPicture, parseFaceBox, placeCarryOn, placeMoment, placeTryLine, postureShort, stockHeadKey,
} from "../app/lib/acted-picture.ts";

const read = (p: string) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const lines = (...l: string[]) => l.join("\n");
// ── the portraits' facts as the reader gave them (2026-12-01), word for word ──
const JAMAL = parseIdentityRead(lines("MOUSTACHE: STUBBLE", "BEARD: FULL", "GLASSES: NO", "HAIR LENGTH: SHORT", "HAIR WORN: SHORT", "HAIR COLOUR: DARK"));
const VALENTINA = parseIdentityRead(lines("MOUSTACHE: NONE", "BEARD: NONE", "GLASSES: NO", "HAIR LENGTH: MEDIUM", "HAIR WORN: LOOSE", "HAIR COLOUR: DARK"));
// ── where the reader put each stock portrait's head (2026-12-02), word for word ──
const BOX_READ: Record<string, string> = {
  tunde: "HAIR TOP: 3\nCHIN: 62\nLEFT: 20\nRIGHT: 80",
  valentina: "HAIR TOP: 8\nCHIN: 58\nLEFT: 18\nRIGHT: 82",
  omar: "HAIR TOP: 5\nCHIN: 68\nLEFT: 18\nRIGHT: 83",
  raj: "HAIR TOP: 5\nCHIN: 72\nLEFT: 10\nRIGHT: 90",
  mei: "HAIR TOP: 3\nCHIN: 56\nLEFT: 22\nRIGHT: 82",
};
/** where each beard or chin ENDS in its 1152 × 1481 photo, measured on a grid (fractions of the height) */
const CHIN_ENDS: Record<string, number> = { tunde_0: 0.575, valentina_0: 0.53, omar_0: 0.675, raj_0: 0.72, mei_0: 0.54 };
// ── the seventh film's room nine, as its picture was asked for ──
const ROOM_NINE = "Valentina looks up toward the doorway as Jamal steps into room nine, his eyes dropping to the note in her hand.";
const ROOM_WHERE = "room nine, a dim hospital room with a single bed, a dark corner untouched by the night-light";
const CLEAR = "The air is CLEAR: no smoke, steam, fog, mist or haze anywhere in the picture, inside or through any window.";
const HAIR = hairHeld([{ name: "VALENTINA", hair: "Long dark brown wavy hair worn loose past the shoulders; no beard or moustache; no glasses; small stud earrings" }, { name: "JAMAL", hair: "Short black coily hair; full black beard and moustache; no glasses; no visible marks" }]);

test("the switches: each on unless set to off", () => {
  for (const [on, key] of [[placeCarryOn, "ACTED_PLACE_CARRY"], [headFitOn, "ACTED_HEAD_FIT"], [factsFirstOn, "ACTED_FACTS_FIRST"], [edgeTrimOn, "ACTED_EDGE_TRIM"]] as const) {
    assert.equal(on({}), true, key);
    assert.equal(on({ [key]: "off" }), false, key);
    assert.equal(on({ [key]: " OFF " }), false, key);
    assert.equal(on({ [key]: "on" }), true, key);
  }
});

test("B · the head is cut where the face is: the five measured portraits, forehead to the end of the chin or beard", () => {
  assert.equal(stockHeadKey("https://x.example/avatars/tunde_0.jpg"), "tunde_0");
  assert.equal(stockHeadKey("/avatars/Valentina_0.JPG?v=2"), "valentina_0");
  assert.equal(stockHeadKey("/renders/facecut-1.jpg"), "");
  for (const k of ["tunde_0", "valentina_0", "omar_0", "raj_0", "mei_0"]) {
    const b = STOCK_HEADS[k];
    assert.ok(b, k);
    assert.ok(STOCK_PORTRAIT.test(`/avatars/${k}.jpg`));
    assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.w <= 1.0001 && b.y + b.h <= 1.0001, `${k} inside the photo`);
    // the chin and the beard are IN (the fixed cut ended at 0.58 — OMAR's and RAJ's beards end below it)…
    assert.ok(b.y + b.h >= CHIN_ENDS[k], `${k}: the cut ends at ${b.y + b.h}, the chin or beard at ${CHIN_ENDS[k]}`);
    // …and no more than a collar's band below it (MEI's 3% is neck: her top starts at 61%)
    assert.ok(b.y + b.h - CHIN_ENDS[k] <= 0.035, `${k}: at most a collar's edge`);
    assert.equal(headCropFor(`/avatars/${k}.jpg`).from, "measured");
  }
  assert.ok(0.58 < CHIN_ENDS.omar_0 && 0.58 < CHIN_ENDS.raj_0, "the fixed cut ended above OMAR's and RAJ's beards");
  assert.equal(cropOf(STOCK_HEADS.tunde_0), "crop=iw*0.56:ih*0.59:iw*0.22:ih*0");
  assert.equal(headCropFor("/avatars/tunde_0.jpg").crop, "crop=iw*0.56:ih*0.59:iw*0.22:ih*0");
  // any other stock portrait: by its read, else the fixed cut
  assert.deepEqual(headCropFor("/avatars/zoe_2.jpg"), { crop: HEAD_CROP, from: "fixed" });
  assert.equal(headCropFor("/avatars/zoe_2.jpg", parseFaceBox(BOX_READ.omar)).from, "read");
});

test("B · a read of where the head is: parsed, and its cut keeps every chin and beard whole", () => {
  assert.ok(FACE_BOX_ASK.includes("HAIR TOP:") && FACE_BOX_ASK.includes("CHIN:") && FACE_BOX_ASK.includes("EXACTLY 4 lines"));
  for (const [n, raw] of Object.entries(BOX_READ)) {
    const r = parseFaceBox(raw);
    assert.ok(r, n);
    const b = boxOfFace(r)!;
    assert.ok(b, n);
    assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.w <= 1.0001 && b.y + b.h <= 1.0001, `${n} inside`);
    assert.ok(b.y + b.h >= CHIN_ENDS[`${n}_0`], `${n}: the read's cut ends at ${(b.y + b.h).toFixed(3)} — the chin or beard at ${CHIN_ENDS[`${n}_0`]}`);
    assert.ok(b.w <= b.h + 1e-9, `${n}: no wider than tall (as shares)`);
  }
  // forgiving of markdown and case; never of a missing or senseless number
  assert.deepEqual(parseFaceBox("**Hair top:** 4%\n- chin: 60\nLeft: 21\nRIGHT: 79"), { top: 4, chin: 60, left: 21, right: 79 });
  assert.equal(parseFaceBox("HAIR TOP: 3\nCHIN: 62\nLEFT: 20"), null);
  assert.equal(parseFaceBox("HAIR TOP: 50\nCHIN: 60\nLEFT: 20\nRIGHT: 80"), null, "a head 10 points tall is no portrait's head");
  assert.equal(parseFaceBox("HAIR TOP: 3\nCHIN: 162\nLEFT: 20\nRIGHT: 80"), null);
  assert.equal(boxOfFace({ top: 40, chin: 98, left: 20, right: 80 }), null, "a chin at the bottom edge: the fixed cut");
  assert.equal(boxOfFace(null), null);
});

test("C · who they are, in short — from the portraits' real reads", () => {
  assert.equal(identityShort("VALENTINA", VALENTINA), "VALENTINA: dark hair worn LOOSE and down, never tied back.");
  assert.equal(identityShort("JAMAL", JAMAL), "JAMAL: short dark hair; a full beard and moustache, never shaved.");
  assert.equal(identityShort("MEI", parseIdentityRead("HAIR LENGTH: LONG\nHAIR WORN: TIED\nHAIR COLOUR: DARK\nGLASSES: YES")), "MEI: long dark hair tied back; glasses on.");
  assert.equal(identityShort("X", null), "");
  assert.equal(factsShort([{ name: "VALENTINA", held: VALENTINA }, { name: "JAMAL", held: JAMAL }]), "AS IN THEIR PHOTOS — VALENTINA: dark hair worn LOOSE and down, never tied back. JAMAL: short dark hair; a full beard and moustache, never shaved.");
  assert.equal(factsShort([{ name: "A", held: null }]), "");
  assert.equal(postureShort(STANDS_NOTE), STANDS_SHORT);
  assert.equal(postureShort(SEATED_NOTE), SEATED_SHORT);
  assert.equal(postureShort(""), "");
  assert.ok(STANDS_SHORT.length < STANDS_NOTE.length && SEATED_SHORT.length < SEATED_NOTE.length);
});

test("C · room nine's moment: before, the posture note fell past the 560 characters and the facts were never said; now both lead it", () => {
  const posture = postureNote({ staging: "depth", where: ROOM_WHERE, scene: ROOM_NINE });
  assert.equal(posture, SEATED_NOTE);
  const before = [ROOM_NINE, CLEAR, HAIR, posture].join(" ");
  assert.ok(before.indexOf(posture) >= MOMENT_STAGED, "the posture note was past what the picture model is given");
  assert.ok(before.indexOf("never tied back") === -1 || before.indexOf("never tied back") >= MOMENT_STAGED || before.indexOf("never in a ponytail") >= MOMENT_STAGED, "the hair line's 'never in a ponytail' was past it");
  const facts = factsShort([{ name: "VALENTINA", held: VALENTINA }, { name: "JAMAL", held: JAMAL }]);
  const now = placeMoment({ head: ["", facts, postureShort(posture)], scene: ROOM_NINE, notes: ["", CLEAR, HAIR], budget: MOMENT_STAGED });
  assert.ok(now.length <= MOMENT_STAGED);
  assert.ok(now.startsWith(`${facts} ${SEATED_SHORT} ${ROOM_NINE}`), now);
  assert.ok(now.includes(CLEAR));
  // a redraw's own words lead, the short facts after them, as far as they fit
  const redraw = placeMoment({ head: ["VALENTINA's dark hair is worn LOOSE and down, exactly as in VALENTINA's photo — NOT tied back: no ponytail, no bun, no braid.", facts, STANDS_SHORT], scene: ROOM_NINE, notes: [CLEAR], budget: MOMENT_STAGED });
  assert.ok(redraw.startsWith("VALENTINA's dark hair is worn LOOSE") && redraw.includes(ROOM_NINE) && redraw.length <= MOMENT_STAGED, redraw);
});

test("C · placeMoment never runs past its budget, keeps the scene's floor, and never leaves a bare heading", () => {
  const facts = factsShort([{ name: "VALENTINA", held: VALENTINA }, { name: "JAMAL", held: JAMAL }]);
  const long = `${ROOM_NINE} She grips the folded note tighter as the night-light flickers once, and the corner of the room stays dark, and nobody moves.`;
  for (const budget of [MOMENT_CLOSE, 300, 400, MOMENT_STAGED]) {
    const m = placeMoment({ head: [facts, STANDS_SHORT], scene: long, notes: [CLEAR, HAIR], budget });
    assert.ok(m.length <= budget, `${budget}: ${m.length}`);
    assert.ok(m.includes("Valentina looks up toward the doorway"), `${budget}: the scene is in`);
  }
  // the close two-shot's 240: the facts cut at a whole sentence, the scene whole
  const close = placeMoment({ head: [facts, ""], scene: ROOM_NINE, notes: [CLEAR], budget: MOMENT_CLOSE });
  assert.ok(close.startsWith("AS IN THEIR PHOTOS — VALENTINA: dark hair worn LOOSE and down, never tied back.") && close.includes(ROOM_NINE), close);
  // a note cut only where real room is left, never to its bare heading
  const tight = placeMoment({ head: [facts, SEATED_SHORT], scene: ROOM_NINE, notes: [CLEAR, HAIR], budget: MOMENT_STAGED });
  assert.ok(!/THE SAME HAIR AND FACE IN EVERY PLACE OF THIS FILM\.?$/.test(tight), tight);
  // without the portraits' facts (the reads off), the hair line fills what is left, cut at a whole clause
  const noFacts = placeMoment({ head: ["", "", SEATED_SHORT], scene: ROOM_NINE, notes: [CLEAR, HAIR], budget: MOMENT_STAGED });
  assert.ok(noFacts.includes("VALENTINA's hair and face are exactly as in VALENTINA's photo: Long dark brown wavy hair worn loose") && noFacts.length <= MOMENT_STAGED, noFacts);
  assert.equal(placeMoment({ head: [], scene: "", notes: [], budget: 560 }), "");
});

test("A · a later place is drawn from the first place's picture: its lead, who is who, nothing of that room", () => {
  const lead = carryLead({ nameA: "VALENTINA", nameB: "JAMAL", sideA: "right", sideB: "left", setting: ROOM_WHERE });
  assert.ok(lead.startsWith("THE SAME TWO PEOPLE, NOW IN ANOTHER PLACE: reference image 1 is an earlier frame of this film with VALENTINA (on the RIGHT there) and JAMAL (on the LEFT there) in it."));
  assert.ok(lead.includes("loose stays loose and down, tied stays tied") && lead.includes(`now in ${ROOM_WHERE}`));
  const p = carryPerson({ name: "JAMAL", side: "left", head: CARRY_HEAD_B, look: 'a man with "short" hair' });
  assert.ok(p.startsWith("JAMAL (a man with 'short' hair) — the SAME person as the one on the LEFT of reference image 1, with the face of reference image 3, JAMAL's own photo:"));
  assert.ok(p.includes("wearing EXACTLY what JAMAL wears in reference image 1"));
  const n = carryNotes({ nameA: "VALENTINA", nameB: "JAMAL", setting: ROOM_WHERE });
  assert.ok(n.roomNote.includes("Copy NOTHING else of it — not its room, walls, furniture, counter, desk, screens, lights or windows"));
  assert.ok(n.faceNote.includes("reference image 2 is VALENTINA's face and ONLY VALENTINA's; reference image 3 is JAMAL's face and ONLY JAMAL's — the photos give the FACES only, never the clothes"));
  assert.deepEqual([CARRY_FROM, CARRY_HEAD_A, CARRY_HEAD_B], [1, 2, 3]);
  const whole = carryTwoPicture({ staging: "depth", setting: ROOM_WHERE, nameA: "VALENTINA", nameB: "JAMAL", sideA: "right", sideB: "left", act: ROOM_NINE, comp: "wide cinematic landscape composition" });
  assert.ok(whole.startsWith(lead), "the people are said FIRST");
  assert.ok(whole.includes("STAGING — NEAR AND FAR") && whole.includes(ROOM_NINE.replace(/\.$/, "")) && whole.includes(TWO_DISTINCT) && whole.includes(n.roomNote) && whole.includes(n.faceNote));
  // the same words as any staged place's picture, the people's sentences and the two notes apart
  assert.ok(whole.endsWith(stagedTwoShot({ staging: "depth", setting: ROOM_WHERE, personA: carryPerson({ name: "VALENTINA", side: "right", head: 2 }), personB: carryPerson({ name: "JAMAL", side: "left", head: 3 }), act: ROOM_NINE, consistency: TWO_DISTINCT, roomNote: n.roomNote, faceNote: n.faceNote, thingNote: "", comp: "wide cinematic landscape composition" })));
  assert.equal(carryTwoPicture({ staging: undefined, setting: ROOM_WHERE, nameA: "A", nameB: "B", comp: "x" }), "", "no staging: drawn as before");
});

test("A · the last resort: the two copied from the first place into this one; the try kept when none passes", () => {
  const k = keepTwoPicture({ nameA: "VALENTINA", nameB: "JAMAL", sideA: "right", setting: ROOM_WHERE, moment: ROOM_NINE, posture: STANDS_SHORT, comp: "wide cinematic landscape composition" });
  assert.ok(k.startsWith("Reference image 1 is a frame of a film with two people in it: VALENTINA on the right and JAMAL on the left."));
  assert.ok(k.includes("NOTHING of reference image 1's room is left in it") && k.includes(STANDS_SHORT) && k.includes("their FACES only, never their clothes") && k.includes("The moment: Valentina looks up toward the doorway"));
  assert.ok(k.length < 2500);
  // the most people found as their photos; then fewest read differences (unread last); then the later try
  const t = (n: number, seen: number, misses: number | null) => ({ n, url: `/renders/t${n}.jpg`, seen, misses });
  assert.equal(bestPlaceTry([t(1, 1, 0), t(2, 2, 3), t(3, 0, 0)])?.n, 2);
  assert.equal(bestPlaceTry([t(1, 1, 1), t(2, 1, 0), t(3, 1, null)])?.n, 2);
  assert.equal(bestPlaceTry([t(1, 2, 1), t(2, 2, 1)])?.n, 2, "a tie: the later (it was told more)");
  assert.equal(bestPlaceTry([t(1, 0, null), t(2, 0, null)])?.n, 2);
  assert.equal(bestPlaceTry([]), null);
  assert.equal(placeTryLine(t(2, 1, 1)), "try 2: ONE of the two found as their photo, 1 difference in the reads");
  assert.equal(placeTryLine(t(3, 2, null)), "try 3: both found as their photos, not read");
});

test("D · a single's far edge cut off: the speaker's side kept, scaled back to the frame's size", () => {
  assert.equal(EDGE_KEEP, 0.8);
  assert.equal(edgeTrimCrop("left", { w: 1376, h: 768 }), "crop=iw*0.8:ih*0.8:0:ih*0.04,scale=1376:768,setsar=1");
  assert.equal(edgeTrimCrop("right", { w: 1920, h: 1080 }), "crop=iw*0.8:ih*0.8:iw*0.2:ih*0.04,scale=1920:1080,setsar=1");
  assert.equal(edgeTrimCrop("left"), "crop=iw*0.8:ih*0.8:0:ih*0.04,scale=trunc(iw/0.8/2)*2:trunc(ih/0.8/2)*2,setsar=1");
});

/* ───────── how the engine uses them (read off its source) ───────── */

test("film-dialogue.server.ts: the head cut, facts first, the carried place, never kept silently, the single's edge — each behind its switch", () => {
  const eng = read("app/lib/film-dialogue.server.ts");
  // B — the head: measured, else read once per process, else the fixed cut; off: the fixed cut
  assert.ok(eng.includes("const fit = headFitOn() ? headCropFor(src, STOCK_HEADS[stockHeadKey(src)] ? null : await faceBoxOf(src)) : null;"));
  assert.ok(eng.includes("\"-vf\", fit ? fit.crop : HEAD_CROP,"));
  assert.ok(eng.includes("anthropicVision(FACE_BOX_ASK, [src], { maxTokens: 40, model: IDENTITY_READ_MODEL })") && eng.includes("if (box) faceBoxCache.set(src, box);"));
  // C — facts first, on the first draw, with the grammar; off: the moment as it was
  assert.ok(eng.includes("const factsOn = postureOn && factsFirstOn();"));
  assert.ok(eng.includes("const factsSaid = factsOn && idOn ? factsShort("));
  // (repair, 2026-12-02: the story's description of anybody else is said whole, after the facts and the posture — splitWhoElse)
  assert.ok(eng.includes("const sceneParts = splitWhoElse(sceneSaid);"));
  // (UPDATED 2026-12-02, round 9: postureShort is told whether ACTED_ANCHOR_FACES holds — "on their feet" goes; unset or
  //  off, the same words — tests/acted-anchor-faces.test.ts; it was `postureShort(posture)`)
  // (UPDATED 2026-12-02, round 11: the head's last item is the place's clock — acted-grammar.ts → placeClockNote, "" with
  //  ACTED_CLOCK_SAME=off or no clock insert there, so the moment is as before — tests/acted-round11.test.ts)
  // (UPDATED 2026-12-20, Room Nine: the head's last item is what a LATER shot there opens, said shut in this picture —
  //  place-state.ts → shutTillOpened, "" with ACTED_SHUT_TILL_OPENED=off or nothing opened: tests/board-cap-door.test.ts)
  assert.ok(eng.includes("placeMoment({ head: [idSay, factsSaid, postureShort(posture, anchorOn), sceneParts.whoElse, clockSaid, shutNow], scene: sceneParts.scene, notes: [madeOf, airSaid, hairSaid], budget: staging ? MOMENT_STAGED : MOMENT_CLOSE })"));
  assert.ok(eng.includes(": [idSay, placeAction, posture].filter(Boolean).join(\" \") || undefined;"));
  const sceneAt = eng.indexOf("const sceneSaid = action || \"\";");
  assert.ok(sceneAt > 0 && sceneAt < eng.indexOf("action = [action, madeOf, clearAir(where, action, opts.topic)].filter(Boolean).join(\" \") || undefined;"), "the scene's own words, before the notes join them");
  // A — the carried place: a later place, the same two, a staging, no approved or carried room; off: as before
  assert.ok(eng.includes("const placeCarry = postureOn && placeCarryOn() && !castHasCreature && !creatureNamed(spkA) && !creatureNamed(spkB) && !!faceA && !!faceB;"));
  assert.ok(eng.includes("const carryFrom: Master | undefined = placeCarry && !roomRef"));
  assert.ok(eng.includes("!!m?.url && !m.strangers && [m.a, m.b].sort().join(\"|\") === pairKeys"));
  assert.ok(eng.includes("const tryUrl: string | null = carryFrom && staging\n        ? await carryDraw(carryFrom, staging, action, nightSetting(cleanSetting(where), opts.topic, action))\n        : await removeLetterbox(await renderSideBySideTwoShot({ roomRefUrl: roomRef,"));
  assert.ok(eng.includes("drawOnLadder(prompt, [fromAbs, ...heads, ...(thingRef ? [thingRef] : [])]"));
  assert.ok(eng.includes("const [hA, hB] = [await calmFaceFor(spkA), await calmFaceFor(spkB)];"));
  assert.ok(eng.includes("const pic = made ? await clothedOrDropped(made, aspect) : null;"), "the one clothed look");
  // A — never kept silently: every try looked at against both portraits and read; the last resort in a later place
  assert.ok(eng.includes("if (!castOk && placeCarry && placeTries.length) {"));
  assert.ok(eng.includes("const found = await Promise.all([spkA, spkB].map((sp) => characterIsIn(abs(t.url), faceFor(sp))));"));
  assert.ok(eng.includes("if (best && best.seen < 2 && carryFrom) {") && eng.includes("const prompt = keepTwoPicture({"));
  assert.ok(eng.includes("its people may be strangers, and no later place is drawn from it"));
  assert.ok(eng.includes("} else if (!castOk) console.error(\"[testmovie] master two-shot: cast still not a clear match after 3 tries — keeping the last\");"), "off: as before");
  // (repair, 2026-12-02: …and a place the reads found NOT as their photos and kept all the same — heldWrong)
  assert.ok(eng.includes("if (strangers || (heldWrong && placeCarry)) masters[locKey].strangers = true;"));
  assert.ok(eng.includes("masters[locKey] = { url, aOnLeft, a: firstName(spkA), b: firstName(spkB), ...(drawnAs ? { staging: drawnAs } : {}) };"));
  // D — the single's edge: cut off first, then drawn again as before; off: edgeCut answers null at once
  assert.ok(eng.includes("const trimSide = !drawn && edgeTrimOn() ? sideFor(speaker) : \"\";"));
  assert.ok(eng.includes("if (!trimSide) return null;\n        const cut = await trimFarEdge(p, trimSide);"));
  assert.ok(eng.includes("\"-vf\", edgeTrimCrop(side, w > 0 && h > 0 ? { w, h } : null)"));
  assert.ok(eng.includes("still not alone — the shot is the two of them"));
});
