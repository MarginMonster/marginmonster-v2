/* ROUND 9 — THE CAST'S OWN FACES IN EVERY PLACE'S PICTURE (2026-12-02, the ninth film's board — acted-picture.ts M,
 * film-dialogue.server.ts → masterFor, image-generation.server.ts → renderSideBySideTwoShot's photoLead). The live board drew
 * strangers for VALENTINA and JAMAL: the corridor's two head to toe in the dark (heads 11–15% of the frame's height), passed
 * on hair, beard and clothes in words, and room nine drawn FROM them. ACTED_ANCHOR_FACES: the waist-up frame, measured
 * (M1); the photos first (M2); the photos' own heads in a carried place (M3). Off: every ask, reference, try and keep as
 * before — pinned here byte for byte against HEAD's words (scratchpad round9/probe/off-same.mts made the hashes from the
 * committed acted-picture.ts). The pictures themselves are proven through the app (the owner's rule), never here. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import crypto from "node:crypto";
import { SEATED_NOTE, STANDS_NOTE, stagedTwoShot } from "../app/lib/acted-staging.ts";
import {
  ANCHOR_CALM_A, ANCHOR_CALM_B, ANCHOR_FACE_A, ANCHOR_FACE_B, ANCHOR_FRAME, ANCHOR_HEAD_MIN, ANCHOR_THING, CARRY_THING, STANDS_ANCHOR, STANDS_SHORT, TWO_DISTINCT,
  anchorFacesOn, anchorLead, anchorMoving, anchorOpening, biggestTry, carryLead, carryNotes, carryPerson, carryTwoPicture, headShare, headsTooSmall, keepTwoPicture, parseFacesBox, postureShort,
} from "../app/lib/acted-picture.ts";
import { seedBuild } from "../app/lib/film-seeds.ts";

const read = (p: string) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sha = (s: string) => crypto.createHash("sha256").update(s).digest("hex");
const ROOM = "room nine, a dim hospital room with a single bed, a dark corner untouched by the night-light";
const ACT = "AS IN THEIR PHOTOS — VALENTINA: dark hair worn LOOSE and down, never tied back. JAMAL: short dark hair; a full beard and moustache, never shaved. Valentina looks up toward the doorway as Jamal steps into room nine.";
const COMP = "wide cinematic landscape composition";
const carryArgs = (staging: string, thingNote: string) => ({ staging, setting: ROOM, nameA: "VALENTINA", nameB: "JAMAL", sideA: "right" as const, sideB: "left" as const, lookA: "a woman in her late twenties, lavender scrubs", lookB: "a man in his thirties, navy scrubs", act: ACT, mood: "nobody smiles", look: "dim, cold", comp: COMP, ownWorld: false, thingNote });

test("the switch: on unless set to off — and it is part of the board's build, so flipping it makes every seed stale", () => {
  assert.equal(anchorFacesOn({}), true);
  assert.equal(anchorFacesOn({ ACTED_ANCHOR_FACES: "off" }), false);
  assert.equal(anchorFacesOn({ ACTED_ANCHOR_FACES: " OFF " }), false);
  assert.equal(anchorFacesOn({ ACTED_ANCHOR_FACES: "on" }), true);
  assert.notEqual(seedBuild({ RENDER_GIT_COMMIT: "abc" }), seedBuild({ RENDER_GIT_COMMIT: "abc", ACTED_ANCHOR_FACES: "off" }), "the board offers Redraw all: the owner's A/B");
});

test("OFF — every helper this round touched says HEAD's words, byte for byte (the hashes of the committed acted-picture.ts)", () => {
  const HEAD: Record<string, string> = {
    walk: "68083795a249b07e342d272990a195469bbbb98a86c591aacec56390623d263d",
    doing: "e10cb5a0d0d291f4e713e773e258898a6d1937916c7e77bc5c16d5b9ba13220c",
    depth: "62030e8271d8d2a41ec7fb3eea6961f21f07cc6e186685aeec801ca92b86c331",
    apart: "1bd03ccb0acb3e8f8f75224e91eead3273c460008d22b41218486a0fa709790c",
    levels: "5c27e220b505d9916e3bd5cdc7af4d809fbe4ee5a3328aae34cd662fa09fa287",
  };
  for (const [staging, h] of Object.entries(HEAD)) assert.equal(sha(carryTwoPicture(carryArgs(staging, " THE ONE THEY FEAR: reference image 4 is THE PATIENT."))), h, staging);
  assert.equal(sha(keepTwoPicture({ nameA: "VALENTINA", nameB: "JAMAL", sideA: "right", setting: ROOM, moment: ACT, posture: STANDS_SHORT, notes: "x y", comp: COMP })), "70314a3dd24c942e565fe78315ed2a69cacc53b8cdbc20236ec41077e55ce59f");
  assert.equal(sha(JSON.stringify(carryNotes({ nameA: "VALENTINA", nameB: "JAMAL", setting: ROOM }))), "8f27243a97b63abb5ccf4116d8c994ccfc70d4d61961638a220f9f7e9f472e0e");
  assert.equal(sha(carryLead({ nameA: "VALENTINA", nameB: "JAMAL", sideA: "left", sideB: "right", setting: ROOM })), "d4fd026efeef538746a5fef1f879f6dfa5c08f926f91702e0822df1b78c3d1cb");
  assert.equal(sha(carryPerson({ name: "JAMAL", side: "left", head: 3, look: "a man" })), "c4402372de11a9ecf4f5f59054fc032b59ff23970fb8542ca9358919a9988293");
  assert.equal(sha(postureShort(STANDS_NOTE)), "421c542a37206ff9bc2147ba605d30d1ffe403c524208f0619a80339ffb78c8a");
  assert.equal(sha(postureShort(SEATED_NOTE)), "c1e337a5c1b922be48ea8c6ccea4a1d632b1daf9e6d5765c9d0ba65fe5add8e0");
  // (…and `anchor: false` is the same as unset)
  assert.equal(postureShort(STANDS_NOTE, false), STANDS_SHORT);
  assert.equal(carryTwoPicture({ ...carryArgs("walk", ""), anchor: false }), carryTwoPicture(carryArgs("walk", "")));
  assert.equal(CARRY_THING, 4, "a carried place without the anchor: the thing stays reference 4");
});

test("M1 · the frame and the line: waist up; the smaller head at least 17% of the picture's shorter side", () => {
  assert.equal(ANCHOR_FRAME, "A medium shot from the WAIST UP — no knees, no feet, no floor along the bottom of the frame; both faces large.");
  assert.equal(ANCHOR_HEAD_MIN, 0.17);
  // the ninth film's corridor (16:9, 2752 × 1536): VALENTINA's head 11% of the height, JAMAL's 15% — too small
  const ninth = { left: { top: 40, chin: 51, left: 30, right: 36 }, right: { top: 30, chin: 45, left: 60, right: 68 } };
  assert.equal(headShare(ninth, "16:9"), 0.11);
  assert.equal(headsTooSmall(headShare(ninth, "16:9")), true);
  // the eighth film's station (17–21%): large enough
  const eighth = { left: { top: 20, chin: 37, left: 25, right: 35 }, right: { top: 18, chin: 39, left: 60, right: 72 } };
  assert.equal(headShare(eighth, "16:9"), 0.17);
  assert.equal(headsTooSmall(headShare(eighth, "16:9")), false);
  // 9:16 — the shorter side is the WIDTH: a head 10% of a 2752-high picture is 275 px of 1536 (0.179)
  assert.equal(headShare({ left: { top: 30, chin: 40, left: 10, right: 30 }, right: { top: 31, chin: 42, left: 60, right: 80 } }, "9:16"), 0.178);
  assert.equal(headShare({ left: { top: 30, chin: 40, left: 10, right: 30 }, right: null }, 1), 0.1, "one side read: that one");
  assert.equal(headShare({ left: null, right: null }, "16:9"), null, "not read — it passes");
  assert.equal(headShare(null, "16:9"), null);
  assert.equal(headsTooSmall(null), false, "a size that cannot be read never costs a draw");
  // the reader's own answer form (FACES_BOX_ASK → parseFacesBox)
  const read8 = parseFacesBox("LEFT HAIR TOP: 22\nLEFT CHIN: 40\nLEFT FAR LEFT: 20\nLEFT FAR RIGHT: 34\nRIGHT HAIR TOP: 20\nRIGHT CHIN: 41\nRIGHT FAR LEFT: 60\nRIGHT FAR RIGHT: 74");
  assert.equal(headShare(read8, "16:9"), 0.18);
  // every try too small: the BIGGEST is kept, the later on a tie — never the last because it came last
  assert.equal(biggestTry([{ n: 1, share: 0.14 }, { n: 2, share: 0.16 }, { n: 3, share: 0.12 }])?.n, 2);
  assert.equal(biggestTry([{ n: 1, share: 0.15 }, { n: 2, share: 0.15 }])?.n, 2);
  assert.equal(biggestTry([]), null);
});

test("M1 · the posture without 'on their feet' — the words that stop squatting stay", () => {
  assert.equal(postureShort(STANDS_NOTE, true), STANDS_ANCHOR);
  assert.equal(STANDS_ANCHOR, "Both stand upright — nobody squats, crouches, kneels or sits on the floor.");
  assert.ok(!/feet/i.test(STANDS_ANCHOR) && /on their feet/.test(STANDS_SHORT));
  assert.equal(postureShort(SEATED_NOTE, true), postureShort(SEATED_NOTE), "a seat is said as before");
});

test("M2 · the photos first: who the two are by their photos, numbered by the call's own references, before every other word", () => {
  const lead = anchorLead({ nameA: "VALENTINA", nameB: "JAMAL", refA: 1, refB: 2, dressed: true });
  assert.ok(lead.startsWith("THE TWO ACTORS, FROM THEIR PHOTOS: VALENTINA is the person in reference image 1 and JAMAL the person in reference image 2."));
  for (const w of ["face shape, jaw, eyes, brows, nose, mouth, skin tone and age", "its texture (waves, curls, coils), volume, height and length", "the beard's own length and shape", "never the photo's studio smile", "the clothes and the place change", "no word below changes a face"]) assert.ok(lead.includes(w), w);
  // the photo's own clothes (the outfit switch: Keep their look): the clothes are NOT said to change
  const kept = anchorLead({ nameA: "VALENTINA", nameB: "JAMAL", refA: 1, refB: 2 });
  assert.ok(!kept.includes("the clothes and the place change") && kept.includes("each wears exactly what their photo shows"));
  // a room the maker approved is reference 1: the faces are 2 and 3
  assert.ok(anchorLead({ nameA: "A", nameB: "B", refA: 2, refB: 3 }).includes("A is the person in reference image 2 and B the person in reference image 3"));
  assert.equal(anchorOpening({ nameA: "VALENTINA", nameB: "JAMAL", refA: 1, refB: 2, dressed: true }), `${lead} ${ANCHOR_FRAME}`, "then the waist-up frame");
  assert.ok(anchorOpening({ nameA: "VALENTINA", nameB: "JAMAL", refA: 1, refB: 2, dressed: true }).length < 700, "about 630 characters more on a ~6,200-character ask");
});

test("M3 · a carried place: [the earlier place, calm A, calm B, A's photo, B's photo, thing] — the photos give the FACES, reference 1 only the clothes", () => {
  assert.deepEqual([ANCHOR_CALM_A, ANCHOR_CALM_B, ANCHOR_FACE_A, ANCHOR_FACE_B, ANCHOR_THING], [2, 3, 4, 5, 6]);
  const ask = carryTwoPicture({ ...carryArgs("walk", " THE ONE THEY FEAR: reference image 6 is THE PATIENT."), anchor: true });
  const lead = carryLead({ nameA: "VALENTINA", nameB: "JAMAL", sideA: "right", sideB: "left", setting: ROOM, anchor: true });
  assert.ok(ask.startsWith(`${lead} ${ANCHOR_FRAME} `), "the lead, then the frame, then the staged words");
  assert.ok(lead.includes("it gives their CLOTHES and who stands where. Their FACES are their own photos: VALENTINA is the person in reference image 4 and JAMAL the person in reference image 5."));
  assert.ok(lead.includes("references 2 and 3 are their faces at rest — the EXPRESSION only") && lead.includes("loose stays loose and down, tied stays tied"));
  const notes = carryNotes({ nameA: "VALENTINA", nameB: "JAMAL", setting: ROOM, anchor: true });
  assert.ok(notes.roomNote.includes("it gives what these two WEAR and who stands where, and nothing else — never their faces"));
  assert.ok(notes.faceNote.includes("reference image 4 is VALENTINA's own photo and ONLY VALENTINA's; reference image 5 is JAMAL's own photo and ONLY JAMAL's"));
  assert.ok(notes.faceNote.includes("Where a face in reference image 1 differs from the photo, the PHOTO is right."));
  const person = carryPerson({ name: "JAMAL", side: "left", head: ANCHOR_FACE_B, calm: ANCHOR_CALM_B });
  assert.ok(person.includes("with the FACE of reference image 5, JAMAL's own photo") && person.includes("the expression of reference image 3, JAMAL's face at rest"));
  assert.ok(ask.includes(person.replace(/^JAMAL/, "JAMAL (a man in his thirties, navy scrubs)")));
  assert.ok(!ask.includes("with the face of reference image 2,"), "the calm head is never called the face any more");
  assert.ok(ask.includes(TWO_DISTINCT) && ask.includes("reference image 6 is THE PATIENT"));
  // the same staged words as any place's picture after the lead and the frame — its own framing said from the waist up too
  // (repair of round 9: the staging said "knees up" after "WAIST UP — no knees"; acted-staging.ts → WAIST_UP)
  assert.ok(ask.endsWith(stagedTwoShot({ staging: "walk", setting: ROOM, personA: carryPerson({ name: "VALENTINA", side: "right", head: 4, calm: 2, look: "a woman in her late twenties, lavender scrubs" }), personB: carryPerson({ name: "JAMAL", side: "left", head: 5, calm: 3, look: "a man in his thirties, navy scrubs" }), act: ACT, mood: "nobody smiles", look: "dim, cold", consistency: TWO_DISTINCT, roomNote: notes.roomNote, faceNote: notes.faceNote, thingNote: " THE ONE THEY FEAR: reference image 6 is THE PATIENT.", comp: COMP, ownWorld: false, waistUp: true })));
  assert.ok(!/knees up/.test(ask), "no 'knees up' after the waist-up line");
  assert.ok(ask.length < 8000, `${ask.length}: the carried ask was ~7,000 before`);
  // the last resort: the clothes from 1, the FACES from 4 and 5, the frame
  const keep = keepTwoPicture({ nameA: "VALENTINA", nameB: "JAMAL", sideA: "right", setting: ROOM, moment: ACT, posture: STANDS_ANCHOR, notes: "x", comp: COMP, anchor: true });
  assert.ok(keep.includes(ANCHOR_FRAME) && keep.includes("(VALENTINA: reference image 4; JAMAL: reference image 5)") && keep.includes("Reference images 2 and 3 are their faces at rest — the EXPRESSION only."));
  assert.ok(!keep.includes("the very same faces, skin tone"), "no face is copied from reference 1");
  assert.ok(keep.length < 2500);
  assert.equal(carryTwoPicture({ ...carryArgs("sideways", ""), anchor: true }), "", "no staging: drawn as before");
});

/* ───────── how the engine uses them (read off its source: a test cannot draw — the owner's proof is a board through the app) ───────── */

const eng = read("app/lib/film-dialogue.server.ts");
const mf = eng.slice(eng.indexOf("const masterFor = async ("), eng.indexOf("const sideForMaster = "));

test("film-dialogue: who it is for — two PHOTOGRAPHED people of the cast, with the grammar; never a creature, a cartoon or a drawn film", () => {
  // (RAISED ON PURPOSE — the owner, 2026-12-06: 'millions of films … all realms' — overfit audit §4.2; it was
  //  `const anchorOn = postureOn && anchorFacesOn() && !castHasCreature && …` — a fight, a dance or a chase was drawn waist-up
  //  for big heads too. Such a moment (anchorMoving) is drawn as before the anchor.)
  assert.ok(mf.includes("const anchorOn = postureOn && anchorFacesOn() && !anchorMoving(sceneSaid) && !castHasCreature && !creatureNamed(spkA) && !creatureNamed(spkB) && photographedPerson(spkA) && photographedPerson(spkB) && !!faceA && !!faceB;"));
  for (const w of ["Mei and Omar fight over the last parachute.", "They dance in the empty ballroom.", "Omar chases Mei down the alley.", "Both run for the train.", "Mei climbs the fence.", "Omar jumps the gap between the roofs."]) assert.equal(anchorMoving(w), true, w);
  for (const w of ["Mei runs a hand through her hair at the counter.", "Mei and Omar stand at the nurses' station.", "A run-down motel room, the two on the bed's edge.", ""]) assert.equal(anchorMoving(w), false, w);
  assert.ok(eng.includes("const postureOn = grammar.on && !cartoon;") && eng.includes("const cartoon = !!tmpl.cartoon || drawn;"), "a cartoon and a drawn film are never `postureOn`");
  assert.ok(eng.includes("return !!c && !isCreature(c) && c.role !== \"threat\" && (!c.kind || c.kind === \"person\");"), "photographedPerson: a person's portrait");
  // every new behaviour in masterFor turns on anchorOn (or on what only anchorOn sets)
  for (const s of [
    "renderSideBySideTwoShot({ roomRefUrl: roomRef, faceA, faceB, descA: bibleFor(spkA), descB: bibleFor(spkB), nameA: nameOf(spkA), nameB: nameOf(spkB), ...(anchorOn ? { photoLead: true } : {}), lookA:",
    "postureShort(posture, anchorOn)",
    // (repair of round 9: a calm head that did not come is the photo's own head — the photos alone then, anchorRefs(false))
    // (RAISED ON PURPOSE — the owner, 2026-12-06: 'millions of films … all realms' — overfit audit §3.9; it was
    //  `return hA !== fA && hB !== fB ? …` in every genre — a comedy's or a romance's later place was drawn with the faces AT
    //  REST. The calm heads are a held (horror) film's only now: `grammar.restraint && …`.)
    "const [fA, fB] = [await faceCutFor(spkA), await faceCutFor(spkB)];\n        if (!hA || !hB || !fA || !fB) return null;\n        return grammar.restraint && hA !== fA && hB !== fB ? [hA, hB, fA, fB] : [fA, fB];",
    "refNo: anchorOn ? anchorRefs(!bare).thing : CARRY_THING",
    "if (castOk && facesOk && anchorOn) {",
    "if (anchorOn && !sizeOk && sized.length) {",
    "const small = anchorOn && headsTooSmall(keptShare, keptShares.big);",
    "if (anchorOn && fromKey) masters[locKey].from = fromKey;",
    // (RAISED ON PURPOSE — the owner, 2026-12-06: "millions of films … all realms" — overfit audit §4.5; it was
    //  "|| (anchorOn ? STANDS_ANCHOR : STANDS_SHORT)," — two sat ACROSS A TABLE were stood up by the fallback)
    "|| (dealt === \"across\" ? \"\" : anchorOn ? STANDS_ANCHOR : STANDS_SHORT),",
  ]) assert.ok(mf.includes(s), s);
  assert.equal(mf.split("...(anchorOn ? { anchor: true } : {})").length - 1, 3, "the carried ask, the last resort, the verdict");
  // off, nothing new is READ: the kept picture's size only from a box this place's own reads already made
  assert.ok(mf.includes("const keptShares = anchorOn || facesBoxes.has(url) ? headShares(await facesBoxOfPic(url), aspect) : { small: null, big: null };"));
});

test("film-dialogue M1: each try that passed every look is MEASURED; too small → drawn again; every try too small → the biggest, marked small, never carried from", () => {
  const gate = mf.indexOf("if (castOk && facesOk && anchorOn) {");
  const brk = mf.indexOf("if (castOk && facesOk) break;");
  const id = mf.indexOf("if (castOk && facesOk && idOn && !idDone) {");
  // (repair of round 9, review-render: measured BEFORE the reads against the portraits — a try sent back for its size had paid
  //  for the pair read and the hair read close first; after the posture and same-hair looks, before the try is taken)
  assert.ok(gate > mf.indexOf("if (!sameHair) lastLookUrl = tryUrl;") && gate < id && id < brk, "after the looks, before the portrait reads");
  const g = mf.slice(gate, id);
  assert.ok(g.includes("const { small: share, big } = headShares(await facesBoxOfPic(tryUrl), aspect);"), "the read the hair read close and the kept picture are read with anyway — memoised per picture");
  assert.ok(g.includes("const tooSmall = headsTooSmall(share, big);"), "the nearer head and the farther, each to its line");
  assert.ok(g.includes("if (tooSmall || unreadLast) { sizedNow = { url: tryUrl, drawnAs: staging, share, heldWrong: false }; sized.push(sizedNow); }\n        else sizeOk = true;"));
  assert.ok(g.includes("if (tooSmall && !lastTry) continue;"), "drawn again on tries 1–2");
  assert.ok(mf.slice(id, brk).includes("if (sizedNow) sizedNow.heldWrong = heldWrong;"), "the last try's portrait read goes with it");
  assert.ok(mf.includes("const big = biggestTry(sized)!;\n      url = big.url; drawnAs = big.drawnAs; castOk = true; heldWrong = big.heldWrong;"));
  assert.ok(mf.indexOf("if (anchorOn && !sizeOk && sized.length) {") > mf.indexOf("if (idFirst && !idDone) {"), "a try that passed every look beats one the reads sent back");
  assert.ok(mf.indexOf("if (anchorOn && !sizeOk && sized.length) {") < mf.indexOf("if (!castOk && placeCarry && placeTries.length) {"));
  // the carry rule: neither strangers nor small (HEAD's own words kept, the mark added beside them)
  assert.ok(mf.includes(".find((m) => !!m?.url && !m.strangers && [m.a, m.b].sort().join(\"|\") === pairKeys && !m.small)"));
  assert.ok(eng.includes("small?: boolean; /** ROUND 9 (ACTED_ANCHOR_FACES): the place this picture was carried from"));
  assert.ok(mf.includes("if (small) masters[locKey].small = true;"));
  assert.ok(mf.indexOf("if (small) masters[locKey].small = true;") < mf.indexOf("await ckpt({ ckMasters: JSON.stringify(masters) });"), "kept WITH the picture, in its checkpoint");
});

test("film-dialogue M2 + M3: the first place asks with the photos first; a carried place is shown the photos' own heads after the calm ones", () => {
  assert.ok(mf.includes("const [hA, hB] = [await calmFaceFor(spkA), await calmFaceFor(spkB)];"), "the calm heads, as before");
  assert.ok(mf.includes("drawOnLadder(prompt, [fromAbs, ...heads, ...(thingRef ? [thingRef] : [])]"), "[earlier place, calm A, calm B, head A, head B, thing?]");
  assert.ok(mf.includes("const kept = heads && fromAbs ? await drawOnLadder(prompt, [fromAbs, ...heads], \"the two put into this place from the first place's picture\") : null;"));
  // (nano-banana-pro takes more than four pictures — storyPictureInput hands them all; only renderSideBySideTwoShot caps at 4)
  const sp = read("app/lib/story-picture.ts");
  assert.ok(sp.includes("const refs = o.refs.length ? { image_input: [...o.refs] } : {};"));
});

test("image-generation: photoLead opens the ask (and its night and clothed redraws) — references, their cap of 4, and the moment's 560 unchanged", () => {
  const img = read("app/lib/image-generation.server.ts");
  const fn = img.slice(img.indexOf("export async function renderSideBySideTwoShot("), img.indexOf("export async function generateImageAd("));
  assert.ok(fn.includes("photoLead?: boolean;"));
  assert.ok(fn.includes("const refs = [opts.roomRefUrl, opts.faceA, opts.faceB, opts.staging ? opts.thing?.url : null].filter((u): u is string => !!u).slice(0, 4);"), "the references as they were");
  assert.ok(fn.includes("act: action.replace(/\\s+/g, \" \").trim().slice(0, 560)"), "the moment's budget as it was");
  // (repair of round 9: the staging's own framing said from the waist up too; the close two-shot — no staging, "CHEST UP and
  //  fairly CLOSE" — opens with the binding alone)
  assert.ok(fn.includes("const photoOn = !!opts.photoLead && !cartoon && !anyCreature && !!opts.faceA && !!opts.faceB && refNo(opts.faceA) > 0 && refNo(opts.faceB) > 0;"));
  assert.ok(fn.includes("const staged = opts.staging ? stagedTwoShot({ staging: opts.staging, cartoon, setting, personA, personB,"), "the staged call itself as it was");
  assert.ok(fn.includes("const photoFirst = photoOn\n      ? (staged ? anchorOpening : anchorLead)({ nameA, nameB, refA: refNo(opts.faceA), refB: refNo(opts.faceB), dressed })\n      : \"\";"));
  // (repair of round 9: with the photos first, a staged ask says its staging from the waist up — acted-staging.ts → waistUpStaged)
  assert.ok(fn.includes("const ask = photoFirst ? `${photoFirst} ${staged ? waistUpStaged(staged, opts.staging) : prompt}` : staged || prompt;"), "unset: the ask is exactly staged || prompt");
  assert.equal(fn.split("prompt: ask,").length - 1, 1);
  assert.ok(fn.includes("`${NIGHT_FIRST} ${ask}`") && fn.includes("`${CLOTHED_FIRST} ${ask}`"));
  assert.ok(!fn.includes("staged || prompt,"), "no draw is asked without the lead when it is set");
});

test("film-dialogue 3a: each place's verdict is WRITTEN on the row; the face read is noted, never a decision", () => {
  assert.ok(eng.includes("await ckpt({ ckPlaceChecks: JSON.stringify(placeChecks) });"));
  assert.ok(eng.includes("Object.assign(placeChecks, placeChecksOf((await keptOnJob(\"ckPlaceChecks\")) ?? \"{}\"));"), "a restart, or a board's verdicts taken by its film, are kept");
  assert.ok(mf.includes("await notePlace(locKey, {") && mf.includes("tries: placeTries.length,") && mf.includes("headShare: keptShare,") && mf.includes("who: [nameOf(spkA), nameOf(spkB)],"));
  assert.ok(mf.includes("kept: keptHow !== \"passed\" ? keptHow : smallKept || small || heldWrong ? \"closest\" : url === lastLookUrl ? \"last\" : \"passed\","));
  assert.ok(mf.includes("if (!castOk) keptHow = placeCarry && placeTries.length ? \"closest\" : \"last\";"));
  assert.ok(mf.includes("faceCropOf(boxes[left ? \"left\" : \"right\"]), (said) => { faceSaid[nameOf(sp)] = said; });"));
  assert.ok(!/faceSaid\[[^\]]*\][^;]*\?/.test(mf.replace("faceSaid[nameOf(sp)] = said;", "")), "faceSaid is never a condition");
  const solo = eng.slice(eng.indexOf("const soloMasterFor = async ("), eng.indexOf("const carriedRoom = new Map"));
  assert.ok(solo.includes("await notePlace(locKey, { tries: soloTries, kept: !keptTheirs ? \"last\" : soloStillNot || (!!soloFirst && kept === soloFirst.pic) ? \"closest\" : \"passed\", solo: true, who: soloWho ? [soloWho] : [] });"));
  assert.ok(solo.indexOf("await notePlace(") > solo.indexOf("await ckpt({ ckSoloMasters: JSON.stringify(soloMasters) });"));
});
