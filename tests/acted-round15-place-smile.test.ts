/* ROUND 15 · S3 — THE PLACE'S PICTURE IS LOOKED AT FOR A SMILE (ACTED_PLACE_SMILE). The twelfth film, "The Pillow's Secret"
 * (2026-12-05; tests/fixtures/twelfth-script.json is its script).
 *
 * Its board drew the corridor five times: draw 1 had VALENTINA grinning, draw 3 both of them — in a horror film whose every
 * face is told "nobody smiles" — and nothing ever looked at a place's picture for a smile. The calibration (scratchpad
 * r15/calib/SMILE-ASK.md): the WHOLE frame, 1280 px wide, on Claude Haiku 4.5, with the still ask the take look now reads too —
 * 31 of 31 stills right, the closed-mouth smirk included. Fifteen test draws of the carried corridor drew no grin with any
 * words (CARRY-DRAWS.md): the LOOK is what catches one.
 *   · masterFor's tries (acted-picture.ts → placeSmileFor): a horror film with the beats, photographed, no creature, the film's
 *     thing not in this place's first moment, and no smile in the place's own words (acted-staging.ts → smileSaid — the
 *     skeptic's important 2: smilesIn needs one of the two named);
 *   · a try that passed the looks before it is cut whole at 1280 px and read by lookAt; YES before the last try: marked `grin`
 *     (never `rejected`), drawn again, told PLACE_NO_SMILE first in its moment ONLY when nothing else is said there (the
 *     skeptic's minor 4: beside the portraits' words it cuts the clock's note); YES on the last: kept;
 *   · after the tries (placeSmileBack — the skeptic's important 1): a smile is never traded for a stranger.
 * ACTED_PLACE_SMILE=off: nothing cut, read, drawn, said or ranked otherwise. Pure pieces by their values; the engine by its
 * source text. Nothing is read, drawn or filmed here (the owner's proof is a board through the app). */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  MOMENT_STAGED, PLACE_NO_SMILE, PLACE_SMILE_ASK, PLACE_SMILE_TILE, TAKE_FRAME_ASK, TAKE_FRAME_CUT, bestPlaceTry, factsShort, parseTakeLook, placeMoment,
  placeSmileBack, placeSmileBackSaid, placeSmileFor, placeSmileOn, placeSmileSaid, postureShort, type PlaceTry,
} from "../app/lib/acted-picture.ts";
import { SMILE_SAID, postureNote, smileSaid, smilesIn } from "../app/lib/acted-staging.ts";
import { identityWords, placeClockNote } from "../app/lib/acted-grammar.ts";
import { seedBuild } from "../app/lib/film-seeds.ts";

type Scene = { visual: string; caption?: string; where?: string; beat?: string; solo?: string };
const here = path.dirname(fileURLToPath(import.meta.url));
const TWELFTH = JSON.parse(fs.readFileSync(path.join(here, "fixtures", "twelfth-script.json"), "utf8")) as Scene[];
const ENG = fs.readFileSync(path.join(here, "..", "app", "lib", "film-dialogue.server.ts"), "utf8").replace(/\r\n/g, "\n");
const MF = ENG.slice(ENG.indexOf("const masterFor = async ("), ENG.indexOf("const sideForMaster = "));
const count = (hay: string, needle: string): number => hay.split(needle).length - 1;

/* ═════ THE SWITCH AND THE WORDS ═════ */

test("the switch: ACTED_PLACE_SMILE on unless off — and part of the board's build (flipping it offers Redraw all: the A/B)", () => {
  assert.equal(placeSmileOn({}), true);
  assert.equal(placeSmileOn({ ACTED_PLACE_SMILE: "on" }), true);
  assert.equal(placeSmileOn({ ACTED_PLACE_SMILE: "off" }), false);
  assert.equal(placeSmileOn({ ACTED_PLACE_SMILE: " OFF " }), false);
  assert.notEqual(seedBuild({ RENDER_GIT_COMMIT: "abc" }), seedBuild({ RENDER_GIT_COMMIT: "abc", ACTED_PLACE_SMILE: "off" }));
});

test("the ask: SMILE-ASK.md's 'wording to SHIP', word for word (the take look's own); the whole frame at 1280 px; one word back", () => {
  assert.equal(PLACE_SMILE_ASK, "This is ONE frame of a horror film. Look closely at every person's face, one at a time. Is anyone SMILING in any way — a grin, a laugh, a smirk or a half-smile, even with the lips closed: the corners of the mouth turned up, the cheeks lifted? A mouth open in fear, or open to speak, is NOT a smile; a level, tense or frightened mouth is NOT a smile. Answer with ONE word: YES or NO.");
  assert.equal(PLACE_SMILE_ASK, TAKE_FRAME_ASK, "one calibrated question for a still, a take's frame and a place's picture");
  assert.equal(PLACE_SMILE_TILE, "scale=1280:-2");
  assert.equal(PLACE_SMILE_TILE, TAKE_FRAME_CUT);
  // the answer, by round 14's own parser: a plain YES or NO, anything else no read (passed)
  for (const a of ["YES", "Yes.", "**YES**", "YES — the woman on the right"]) assert.equal(parseTakeLook(a), true, a);
  for (const a of ["NO", "No.", "**NO**"]) assert.equal(parseTakeLook(a), false, a);
  for (const a of ["", "Nobody is smiling", "I can't tell"]) assert.equal(parseTakeLook(a), null, a);
});

test("the redraw's words: no smile, never 'both mouths closed' (a mouth open in fear or to speak is no smile; a third person may be there)", () => {
  assert.equal(PLACE_NO_SMILE, "Nobody smiles or grins: no teeth bared in a smile.");
  assert.equal(PLACE_NO_SMILE.length, 50);
  assert.ok(!/mouths? closed|both/i.test(PLACE_NO_SMILE));
});

/* ═════ WHERE IT RUNS ═════ */

test("placeSmileFor: the twelfth corridor is looked at — and any one thing changed turns it off", () => {
  const corridor = { on: true, horror: true, beats: true, photographed: true, creature: false, thingInView: false, smilesHere: false };
  assert.equal(placeSmileFor(corridor), true);
  for (const [k, v] of [["on", false], ["horror", false], ["beats", false], ["photographed", false], ["creature", true], ["thingInView", true], ["smilesHere", true]] as const) {
    assert.equal(placeSmileFor({ ...corridor, [k]: v }), false, k);
  }
  assert.equal(placeSmileFor({}), false);
});

test("smileSaid (the skeptic's important 2): ANY smile in the place's words turns the look off — smilesIn let these through", () => {
  const scripted = [
    "Both nurses smile weakly at each other as they walk down the corridor.",
    "Valentina and Jamal walk on while the old patient at the end of the corridor smiles at them.",
    "They share a tired smile under the humming lights.",
    "A little girl in a nightgown grins from the doorway behind Valentina and Jamal.",
  ];
  for (const s of scripted) {
    assert.equal(smilesIn(s, "VALENTINA") || smilesIn(s, "JAMAL"), false, `smilesIn alone missed it: ${s}`);
    assert.equal(smileSaid(s), true, s);
    assert.equal(placeSmileFor({ on: true, horror: true, beats: true, photographed: true, smilesHere: smileSaid(s) }), false, s);
  }
  for (const s of ["Jamal laughs nervously as he and Valentina walk on.", "Valentina smirked.", "a soft CHUCKLE", "giggling\nchildren"]) assert.equal(smileSaid(s), true, s);
  // a flashlight beams; a smiley sticker is no smile; nothing said, nothing smiles
  for (const s of ["Valentina's flashlight beams across the empty ward.", "a smiley-face sticker on the chart", "", null, undefined]) assert.equal(smileSaid(s), false, String(s));
  assert.equal(SMILE_SAID.flags.includes("g"), false, "no lastIndex carried between reads");
  // the twelfth film's own places — room nine and the corridor, each drawn from its first shot of the two — are looked at
  const firstOf = new Map<string, string>();
  for (const s of TWELFTH) if (s.beat !== "insert" && s.where && !firstOf.has(s.where)) firstOf.set(s.where, s.visual);
  assert.equal(firstOf.size, 2);
  for (const [where, visual] of firstOf) assert.equal(smileSaid(visual), false, where);
  assert.equal(placeSmileFor({ on: true, horror: true, beats: true, photographed: true, smilesHere: smileSaid(TWELFTH[5].visual) }), true, "the corridor");
});

test("placeSmileSaid: what one read decided, word for word", () => {
  assert.equal(placeSmileSaid(true), "SMILING — drawn again, told: Nobody smiles or grins: no teeth bared in a smile.");
  assert.equal(placeSmileSaid(true, { untold: true }), "SMILING — drawn again (the portraits' words head its moment: the no-smile words are not added, never to cut what follows them)");
  assert.equal(placeSmileSaid(true, { last: true }), "SMILING — KEPT (the last try): LOOK at this place's picture");
  assert.equal(placeSmileSaid(true, { last: true, untold: true }), "SMILING — KEPT (the last try): LOOK at this place's picture");
  assert.equal(placeSmileSaid(false), "nobody smiling");
  assert.equal(placeSmileSaid(false, { last: true }), "nobody smiling");
  for (const r of [null, undefined]) assert.equal(placeSmileSaid(r), "no read — passed");
});

/* ═════ THE REDRAW'S MOMENT ═════ */

test("the redraw's moment: PLACE_NO_SMILE first keeps the facts, the clock and the scene whole — and beside the portraits' words it would cut the clock, so the engine never puts them together (the skeptic's minor 4)", () => {
  // (r15/loop/probe-grin.mts's stand-ins: the twelfth corridor, its clock insert, the two's read facts)
  const scene = TWELFTH[5].visual;
  const where = "the hospital corridor";
  const V = { moustache: "none", beard: "none", glasses: "no", length: "long", worn: "loose", colour: "dark" } as const;
  const J = { moustache: "full", beard: "full", glasses: "no", length: "short", worn: "short", colour: "dark" } as const;
  // (the two's read facts as the portraits' read gives them — stand-ins, as the probe had them)
  const factsSaid = factsShort([{ name: "VALENTINA", held: V as any, restyled: false }, { name: "JAMAL", held: J as any, restyled: false }]);
  const scenes = [
    { visual: scene, caption: "JAMAL: If this hallway gets any quieter", where },
    { visual: TWELFTH[7].visual, caption: "", where, beat: "insert", thing: "a wall clock in the humming corridor", reads: "2:30" },
  ];
  const clockSaid = placeClockNote(scenes as any, { places: scenes.map(() => where), at: where });
  // (what a portraits' redraw is told when VALENTINA's hair came back tied — the skeptic's probe-moment2.mts)
  const toldV = identityWords("VALENTINA", V as any, ["hair worn"]);
  assert.ok(clockSaid.startsWith("ONE CLOCK IN THE PICTURE") && factsSaid.length > 100 && toldV.length > 100);
  const moment = (staging: string, idSay: string): string => placeMoment({ head: [idSay, factsSaid, postureShort(postureNote({ staging, where, scene }), true), "", clockSaid], scene, notes: [], budget: MOMENT_STAGED });
  const lengths: Record<string, number> = { walk: 453, depth: 528 };
  for (const staging of ["walk", "depth"]) {
    const m = moment(staging, PLACE_NO_SMILE);
    assert.ok(m.startsWith(PLACE_NO_SMILE), staging);
    for (const part of [factsSaid, clockSaid, scene]) assert.ok(m.includes(part), `${staging}: ${part.slice(0, 40)}`);
    assert.equal(m.length, lengths[staging], staging);
    assert.ok(m.length <= MOMENT_STAGED);
  }
  // THE COMBINED CASE, measured and pinned (never built by the engine): the clock's note is cut in walk and gone in depth
  const both = `${PLACE_NO_SMILE} ${toldV}`;
  const walkBoth = moment("walk", both), depthBoth = moment("depth", both);
  assert.equal(walkBoth.length, 558);
  assert.ok(!walkBoth.includes(clockSaid) && walkBoth.includes("ONE CLOCK"), "walk: the clock's note CUT");
  assert.equal(depthBoth.length, 541);
  assert.ok(!depthBoth.includes("ONE CLOCK"), "depth: the clock's note GONE");
  // …so with the portraits' words at the head the no-smile words are left out: today's redraw, the clock whole in walk
  const walkId = moment("walk", toldV);
  assert.equal(walkId.length, 552);
  assert.ok(walkId.includes(clockSaid) && !walkId.includes(PLACE_NO_SMILE));
});

/* ═════ WHICH TRY IS KEPT ═════ */

const t = (n: number, seen: number, misses: number | null, o: { rejected?: boolean; grin?: boolean } = {}): PlaceTry => ({ n, url: `/renders/t${n}.jpg`, seen, misses, ...o });

test("bestPlaceTry: every case rounds 2 and its repair pin answers as before; a smile breaks only a full tie (likeness first)", () => {
  assert.equal(bestPlaceTry([t(1, 1, 0), t(2, 2, 3), t(3, 0, 0)])?.n, 2);
  assert.equal(bestPlaceTry([t(1, 1, 1), t(2, 1, 0), t(3, 1, null)])?.n, 2);
  assert.equal(bestPlaceTry([t(1, 2, 1), t(2, 2, 1)])?.n, 2);
  assert.equal(bestPlaceTry([t(1, 0, null), t(2, 0, null)])?.n, 2);
  assert.equal(bestPlaceTry([]), null);
  assert.equal(bestPlaceTry([t(1, 2, 0, { rejected: true }), t(2, 1, 1), t(3, 1, 2)])?.n, 2);
  assert.equal(bestPlaceTry([t(1, 1, 1), t(2, 2, 0, { rejected: true })])?.n, 1);
  assert.equal(bestPlaceTry([t(1, 1, 0, { rejected: true }), t(2, 2, 0, { rejected: true })])?.n, 2);
  // the smile
  assert.equal(bestPlaceTry([t(1, 2, 0, { grin: true }), t(2, 2, 0)])?.n, 2, "a full tie: the one not smiling");
  assert.equal(bestPlaceTry([t(1, 2, 0), t(2, 2, 0, { grin: true })])?.n, 1, "…even when it came first");
  assert.equal(bestPlaceTry([t(1, 2, 0, { grin: true }), t(2, 2, 0, { grin: true })])?.n, 2, "both smiling: the later, as before");
  assert.equal(bestPlaceTry([t(1, 2, 1, { grin: true }), t(2, 1, 0)])?.n, 1, "more of the two seen beats a smile");
  assert.equal(bestPlaceTry([t(1, 2, 0, { grin: true }), t(2, 2, 1)])?.n, 1, "fewer differences beat a smile");
  assert.equal(bestPlaceTry([t(1, 2, 0, { grin: true }), t(2, 2, 0, { rejected: true })])?.n, 1, "a try no look sent back beats a smile");
  assert.equal(bestPlaceTry([t(1, 2, null, { grin: true }), t(2, 2, null), t(3, 2, null, { grin: true })])?.n, 2);
});

test("placeSmileBack (the skeptic's important 1): a smile is never traded for a stranger — likeness first, a tie keeps the picture kept", () => {
  // MORE of the two seen in the smiling try: it is kept, whatever the picture kept passed
  assert.equal(placeSmileBack({ keptSeen: 1, backSeen: 2 }), true, "a serious stranger that passed every look");
  assert.equal(placeSmileBack({ keptSeen: 0, backSeen: 1, why: "NOT as their photos", keptMisses: 0 }), true);
  // as many seen, and the picture kept passed every look: it stays
  assert.equal(placeSmileBack({ keptSeen: 2, backSeen: 2 }), false);
  assert.equal(placeSmileBack({ keptSeen: 2, backSeen: 2, backMisses: 0 }), false);
  // fewer seen: it stays, whatever else
  assert.equal(placeSmileBack({ keptSeen: 2, backSeen: 1, why: "NOT as their photos", backMisses: 0, keptMisses: 4 }), false);
  // as many seen, the picture kept failed a likeness look: the reads decide
  const why = "NOT as their photos";
  assert.equal(placeSmileBack({ keptSeen: 2, backSeen: 2, why, backMisses: 0, keptMisses: 2 }), true, "no difference");
  assert.equal(placeSmileBack({ keptSeen: 2, backSeen: 2, why, backMisses: null, keptMisses: 2 }), true, "could not be read: kept, as the plan said");
  assert.equal(placeSmileBack({ keptSeen: 2, backSeen: 2, why, keptMisses: 2 }), true, "not read at all (no portraits): the same");
  assert.equal(placeSmileBack({ keptSeen: 2, backSeen: 2, why, backMisses: 1, keptMisses: 3 }), true, "a grin with 1 difference beats a serious picture with 3");
  assert.equal(placeSmileBack({ keptSeen: 2, backSeen: 2, why, backMisses: 2, keptMisses: 2 }), false, "a tie: the picture kept");
  assert.equal(placeSmileBack({ keptSeen: 2, backSeen: 2, why, backMisses: 3, keptMisses: 1 }), false);
  assert.equal(placeSmileBack({ keptSeen: 2, backSeen: 2, why, backMisses: 1, keptMisses: null }), false, "the kept one's differences unknown: a known one stays");
});

test("placeSmileBackSaid: both seen counts, the reads when made, what is kept", () => {
  assert.equal(placeSmileBackSaid({ back: 1, kept: 3, keptSeen: 1, backSeen: 2, swapped: true }),
    "try 1, sent back ONLY for a smile, is seen as 2 of the two and try 3 as 1 of the two — try 1 is KEPT, SMILING: LOOK at this place's picture");
  assert.equal(placeSmileBackSaid({ back: 2, kept: 3, why: "NOT as their photos", keptSeen: 2, backSeen: 2, backMisses: 1, keptMisses: 3, swapped: true }),
    "try 2, sent back ONLY for a smile, is seen as 2 of the two and try 3 (kept NOT as their photos) as 2 of the two; the reads find 1 difference from their photos in it (3 differences in try 3) — try 2 is KEPT, SMILING: LOOK at this place's picture");
  assert.equal(placeSmileBackSaid({ back: 1, kept: null, why: "with its faces too small", keptSeen: 2, backSeen: 2, backMisses: null, swapped: true }),
    "try 1, sent back ONLY for a smile, is seen as 2 of the two and the picture kept (kept with its faces too small) as 2 of the two; its faces could not be read against the portraits — try 1 is KEPT, SMILING: LOOK at this place's picture");
  assert.equal(placeSmileBackSaid({ back: 1, kept: 2, keptSeen: 2, backSeen: 2, swapped: false }),
    "try 1, sent back ONLY for a smile, is seen as 2 of the two and try 2 as 2 of the two — try 2 stays");
});

/* ═════ THE ENGINE, BY ITS SOURCE ═════ */

test("engine: the imports, the switch read ONCE, the gate in masterFor with its state", () => {
  assert.ok(ENG.includes("import { PLACE_NO_SMILE, PLACE_SMILE_ASK, PLACE_SMILE_TILE, placeSmileBack, placeSmileBackSaid, placeSmileFor, placeSmileOn, placeSmileSaid } from \"./acted-picture\";\n"));
  assert.ok(ENG.includes("import { smileSaid } from \"./acted-staging\";\n"));
  assert.equal(count(ENG, "placeSmileOn()"), 1);
  assert.equal(count(MF, "const smileLook = placeSmileFor({"), 1);
  assert.ok(MF.includes("const smileLook = placeSmileFor({ on: placeSmileOn(), horror: tmpl.key === \"horror\", beats: grammar.beats, photographed: !drawn && !cartoon, creature: castHasCreature || creatureNamed(spkA) || creatureNamed(spkB), thingInView: !!thingIn && !!threat, smilesHere: smileSaid(sceneSaid) });"));
  assert.ok(MF.indexOf("const smileLook = ") > MF.indexOf("let floorUrl = \"\";") && MF.indexOf("const smileLook = ") < MF.indexOf("for (let attempt = 0; attempt < (drawn ? 4 : 3); attempt++) {"), "read before the tries, outside the loop's head");
  assert.ok(MF.includes("const smileReads = new Map<string, boolean | null>();") && MF.includes("let grinBack: { n: number; url: string; drawnAs: ActedStaging | undefined } | null = null;") && MF.includes("let grinsSent = 0;"));
  assert.ok(MF.includes("let keptMisses: number | null = null;"));
});

test("engine: the look sits after the size, before the portraits' read and the break — wholly inside its own if, never a rejection", () => {
  const size = MF.indexOf("if (castOk && facesOk && anchorOn) {");
  const look = MF.indexOf("if (castOk && facesOk && smileLook) {");
  const id = MF.indexOf("if (castOk && facesOk && idOn && !idDone) {");
  const brk = MF.indexOf("if (castOk && facesOk) break;");
  assert.ok(size > 0 && size < look && look < id && id < brk);
  assert.equal(count(MF, "if (castOk && facesOk && smileLook) {"), 1);
  const block = MF.slice(look, MF.indexOf("      // HELD TO THEIR PORTRAITS (above — readsOn)", look));
  assert.ok(block.endsWith("\n      }\n"), "nothing of it stands outside the switch's block");
  for (const s of [
    "const lastTry = attempt >= (drawn ? 3 : 2);",
    "const tile = await ffPicture([tryUrl], PLACE_SMILE_TILE, false, \"smile\");",
    "const grin = tile ? parseTakeLook(await lookAt(abs(tile), PLACE_SMILE_ASK)) : null;",
    "smileReads.set(tryUrl, grin);",
    "const untold = grin === true && !lastTry && !!idSay && idSay !== PLACE_NO_SMILE;",
    "console.log(`[testmovie] the place's picture, looked at for a smile — ${locKey.slice(0, 40)} (${staging || \"as it always was\"}), try ${attempt + 1}: ${placeSmileSaid(grin, { last: lastTry, untold })}${tile ? ` — ${tile}` : \"\"}`);",
    "if (grin === true) tried.grin = true;",
    "if (grin === true && !lastTry) {\n          grinsSent++;\n          if (!grinBack) grinBack = { n: attempt + 1, url: tryUrl, drawnAs: staging };\n          if (!idSay) idSay = PLACE_NO_SMILE;\n          continue;\n        }",
  ]) assert.ok(block.includes(s), s);
  assert.ok(!block.includes("rejected"), "a grin is never a rejection: a rejected grin with the right faces lost to strangers");
  assert.ok(!block.includes("readWith("), "read on Haiku (lookAt) — the model the ask was calibrated on");
});

test("engine: the no-smile words through a portraits' redraw ONLY when it is told nothing of theirs (minor 4); the kept one's differences", () => {
  assert.ok(MF.includes("idSay = told;\n          // (ROUND 15 · S3 — ACTED_PLACE_SMILE: a place a smile sent back keeps its no-smile words through this redraw ONLY when the\n          //  portraits give it none of theirs — the two together cut the clock's note at the head of the moment: never cut)\n          if (grinsSent && !told) idSay = PLACE_NO_SMILE;\n"));
  assert.ok(!/idSay = \[PLACE_NO_SMILE, idSay\]/.test(MF), "never the two together");
  // the moment's two head lines, as they were — idSay first in both
  // (UPDATED 2026-12-20, Room Nine: the head's last item is what a LATER shot there opens, said shut in this picture —
  //  place-state.ts → shutTillOpened, "" with ACTED_SHUT_TILL_OPENED=off or nothing opened: tests/board-cap-door.test.ts)
  assert.ok(MF.includes("? placeMoment({ head: [idSay, factsSaid, postureShort(posture, anchorOn), sceneParts.whoElse, clockSaid, shutNow], scene: sceneParts.scene, notes: [madeOf, airSaid, hairSaid], budget: staging ? MOMENT_STAGED : MOMENT_CLOSE }) || undefined"));
  assert.ok(MF.includes(": [idSay, placeAction, posture].filter(Boolean).join(\" \") || undefined;"));
  // keptMisses: set after the pinned [film] held lines, never between them (acted-picture-round2-repair pins their joins)
  assert.ok(MF.includes("LOOK at this place's picture${placeCarry ? \" — no later place is drawn from it\" : \"\"}`);\n          // (ROUND 15 · S3 — ACTED_PLACE_SMILE: the kept one's differences, which a try sent back only for a smile is weighed against)\n          if (smileLook) keptMisses = keepFirst && first ? first.misses : misses;\n        }"));
  assert.ok(MF.includes("\n      // (ROUND 15 · S3 — ACTED_PLACE_SMILE: …and its differences, for placeSmileBack below)\n      if (smileLook) keptMisses = idFirst.misses;\n    }"));
  assert.equal(count(MF, "keptMisses = "), 2);
});

test("engine: after the tries, a smile is never traded for a stranger — after the biggest-try keep, before the carry's branch", () => {
  const at = MF.indexOf("const grinTry: { n: number; url: string; drawnAs: ActedStaging | undefined } | null = grinBack;");
  assert.ok(at > MF.indexOf("const big = biggestTry(sized)!;"), "after every keep of the loop");
  assert.ok(at < MF.indexOf("if (!url) return undefined;") && at < MF.indexOf("if (!castOk) keptHow = placeCarry") && at < MF.indexOf("if (!castOk && placeCarry && placeTries.length) {"));
  const gate = "if (url && grinTry && url !== grinTry.url && !(!castOk && placeCarry && placeTries.length)) {";
  assert.ok(MF.includes(gate));
  const block = MF.slice(MF.indexOf(gate), MF.indexOf("    if (!url) return undefined;"));
  assert.ok(block.endsWith("\n    }\n"), "wholly inside its if");
  for (const s of [
    "const seenOf = async (u: string): Promise<number> => (await Promise.all([spkA, spkB].map((sp) => characterIsIn(abs(u), faceFor(sp))))).filter(Boolean).length;",
    "const keptSeen = await seenOf(url);",
    "const backSeen = await seenOf(grinTry.url);",
    "if (why && backSeen === keptSeen) {",
    // (read as a try's score reads, the hair read close included — so the two counts are counted alike)
    "const [left, right] = await seenReads(abs(grinTry.url), identityPairAsk(), [\"LEFT\", \"RIGHT\"]);",
    "if (!left && !right) backMisses = null;\n          else { await hairClose(grinTry.url, left, right, d); backMisses = d.a.length + d.b.length; }",
    "const swapped = placeSmileBack({ keptSeen, backSeen, why, backMisses, keptMisses });",
    "if (swapped) { url = grinTry.url; drawnAs = grinTry.drawnAs; castOk = true; heldWrong = false; smallKept = false; }",
    "if (swapped || why) console.log(`[film] held — ${locKey.slice(0, 40)}: ${said}`);",
    "else console.log(`[testmovie] the place's picture, looked at for a smile — ${locKey.slice(0, 40)}: ${said}`);",
  ]) assert.ok(block.includes(s), s);
});

test("engine: the counts and pins of the place's loop still hold", () => {
  assert.equal(count(MF, "heldWrong = true;"), 2);
  assert.equal(count(MF, "...(anchorOn ? { anchor: true } : {})"), 3);
  assert.equal(count(ENG, "TAKE_LOOK_ASK, 8"), 2);
  assert.equal(count(ENG, "takeLookMode()"), 1);
  assert.ok(MF.includes("const big = biggestTry(sized)!;\n      url = big.url; drawnAs = big.drawnAs; castOk = true; heldWrong = big.heldWrong;"));
  assert.ok(ENG.includes("if (idFirst && !idDone) {\n      url = idFirst.url; drawnAs = idFirst.drawnAs; castOk = true;"));
  assert.ok(/heldWrong = true;\n {10}console\.log\(`\[film\] held — \$\{locKey\.slice\(0, 40\)\}, try \$\{attempt \+ 1\}: STILL not as their photos/.test(MF));
  assert.ok(/castOk = true;\n {6}heldWrong = true;\n {6}console\.log\(`\[film\] held — \$\{locKey\.slice\(0, 40\)\}: the picture drawn again for the portraits did not come or did not pass/.test(MF));
  assert.ok(MF.includes("...(url === floorUrl ? { floor: true } : {}),"));
  // (acted-round6-picture.test.ts counts `if (left || right) await hairClose(` at 2 — the try's read and its score; the smiling
  //  try's read after the tries calls hairClose in its own if/else, and that count stands)
  assert.equal((ENG.match(/if \(left \|\| right\) await hairClose\(/g) || []).length, 2);
  assert.equal(count(MF, "await hairClose("), 3, "the try's read, its score, and the smiling try's read after the tries");
  // (film-seeds-engine: the seed job's stop still within 600 characters of the loop's head)
  const loopAt = MF.indexOf("for (let attempt = 0; attempt < (drawn ? 4 : 3); attempt++) {");
  assert.ok(MF.indexOf("if (opts.seedsOnly && attempt > 0 && (await seedsStopped())) return undefined;", loopAt) - loopAt < 600);
});

test("OFF: every new statement waits on the switch — smileLook false leaves grinBack null and grinsSent 0, so nothing is read, drawn, said or written", () => {
  // the only reads of the new state, each behind smileLook, grinBack (set only inside the look) or grinsSent (likewise)
  assert.equal(count(MF, "grinBack = {"), 1);
  assert.equal(count(MF, "grinsSent++"), 1);
  assert.ok(MF.indexOf("grinBack = {") > MF.indexOf("if (castOk && facesOk && smileLook) {") && MF.indexOf("grinsSent++") > MF.indexOf("if (castOk && facesOk && smileLook) {"));
  assert.equal(count(MF, "tried.grin = true"), 1, "no try carries `grin` off: bestPlaceTry ranks as before");
  assert.equal(count(MF, "idSay = PLACE_NO_SMILE"), 2, "the look's own, and the portraits' redraw behind grinsSent");
  assert.ok(MF.includes("...(smileLook ? { smile: placeSmileWord(smileReads.get(url)) } : {}),") && MF.includes("...(grinsSent ? { grinsSent } : {}),"));
});
