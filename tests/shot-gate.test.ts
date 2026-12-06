/* THE SHOT GATE · S1 — THE GATE'S PURE POLICY (app/lib/shot-gate.ts; SHOT_GATE). The twelfth film, "The Pillow's Secret"
 * (2026-12-05): the patient back in an EMPTY bed (shot 12), time running backwards (shot 2), a frozen tableau (shot 5), a
 * stranger (shots 6, 9), a look into the lens (shot 10), grins (3, 4, 7) — all shipped. Pinned here: the switch (default ON;
 * only calibrated questions act), every question word for word, the parsers on messy answers, the start still's kind for every
 * flag combination, what each shot may hold on the twelfth fixture (the skeptic's head-count from the sheet, COUNT recorded in a
 * film that is not two to a place, SMILE only photographed, LENS recorded over a shoulder), the free checks, the decision rules
 * (an independent confirmation; one frame for a grin or a bed, two for a lens look or a head-count), the budget (a held retake
 * for the last third, the time guard, a restart that never pays twice), the keep rule, the fix ladder (the skeptic's shot-2
 * trace never lands on the place's own picture), the repair asks, and the record strings (≤ 200 characters). */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { TAKE_FRAME_ASK, holdFacesAsk, holdSaid, returnStatePicture, whoSeenAsk } from "../app/lib/acted-picture.ts";
import { momentAt, placeBaseOf, sheetOf, stateAfter, withBase, type SheetScene, type ShotSheet } from "../app/lib/shot-sheet.ts";
import {
  FAULT_RANK, GATE_ASK, GATE_BREAKER, GATE_DECIDE, GATE_LOOK, GATE_QS, GATE_REC_ASK, GATE_REPAIR, GATE_STATUS, LENS_OVER,
  answerFault, candidateOk, endNext, factsAt, faultSaid, frameConfirmed, frameTime, freezeFault, gateBothAsk, gateBudget, gateCkOf, gateKeep,
  gateLog, gateReads, gateRecSaid, gateSaid, gateSpent, gateSpentSaid, holdLookOf, letterboxFault, parseCount, parseDoor, parseTime,
  parseYesNo, parseYesNoNone, prevOfTheTwo, readBreaker, recFrames, repairAsk, repairOf, repairWhyNot, retakeWhyNot, rewindFault,
  rewindRepairOk, sameSeedFault, shotGateMode, stateFault, stillKindOf, stillLadder, takeFault, takeGrid, takeNext,
  type GateFault, type StillFlags, type StillKind,
} from "../app/lib/shot-gate.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const TWELFTH = JSON.parse(fs.readFileSync(path.join(here, "fixtures", "twelfth-script.json"), "utf8")) as SheetScene[];
const PAIR = ["VALENTINA", "JAMAL"];
const FIG = "THE OLD PATIENT IN BED NINE";
const LOOK = "an elderly woman, thin and silver-haired, lying rigid in a hospital gown, her eyes never blinking as she stares at the dark corner of her room";
const CAST = ["VALENTINA, a glamorous Latina woman in her late twenties with voluminous dark waves", "JAMAL, a magnetic Black man in his early thirties", `${FIG}, ${LOOK}`];
const ROOM = "a dim hospital patient room, bed nine against the wall, a da";
const HALL = "a quiet hospital ward corridor at night, dim fluorescent lig";
/** the twelfth film's sheet, with its two places' pictures read as the board drew them: room nine — the two and the patient in
 *  her bed (COUNT 3, IN BED YES, figure seen); the corridor — the two (COUNT 2, NO, not seen) */
function twelfth(scenes: SheetScene[] = TWELFTH, o: { photographed?: boolean } = {}): ShotSheet {
  const s = sheetOf({ scenes, figure: { who: FIG, look: LOOK }, names: PAIR, cast: CAST, restraint: true, photographed: o.photographed ?? true });
  return withBase(withBase(s, ROOM, placeBaseOf(3, true, true)), HALL, placeBaseOf(2, false, false));
}
/** each twelfth shot's start still, as the engine would have had it */
const KINDS: StillKind[] = ["place", "fresh", "over", "single", "chain", "place", "single", "insert", "chain", "solo", "insert", "return", "reveal"];

test("SHOT_GATE: on unless off; record reads and records only", () => {
  // (RAISED ON PURPOSE — the owner, 2026-12-06: "There can be grins in horror movies" and "a patient back in bed is extremely
  //  specific … millions of films … all realms of generations and requests": unset, the gate only WATCHES. It was "on", "" too.)
  assert.equal(shotGateMode({}), "record");
  assert.equal(shotGateMode({ SHOT_GATE: "" }), "record");
  for (const v of ["on", "ON", "yes", "1", "gate"]) assert.equal(shotGateMode({ SHOT_GATE: v }), "on", v);
  for (const v of ["off", " OFF ", "Off"]) assert.equal(shotGateMode({ SHOT_GATE: v }), "off", v);
  for (const v of ["record", " Record "]) assert.equal(shotGateMode({ SHOT_GATE: v }), "record", v);
});

test("the four gating questions, word for word — the take look's SMILE and GATE-CALIB.md's LENS, COUNT and IN BED; never the reads manifest's", () => {
  assert.deepEqual([...GATE_QS], ["smile", "lens", "count", "bed"]);
  assert.equal(GATE_ASK.smile, TAKE_FRAME_ASK);
  assert.equal(GATE_ASK.smile, "This is ONE frame of a horror film. Look closely at every person's face, one at a time. Is anyone SMILING in any way — a grin, a laugh, a smirk or a half-smile, even with the lips closed: the corners of the mouth turned up, the cheeks lifted? A mouth open in fear, or open to speak, is NOT a smile; a level, tense or frightened mouth is NOT a smile. Answer with ONE word: YES or NO.");
  assert.equal(GATE_ASK.lens, "This is ONE frame of a film. Is any person looking straight INTO THE CAMERA — the face turned to us and the eyes on the lens, as if meeting the viewer's eyes? Someone looking past the camera, at another person, or at something in the room is NOT. Answer with ONE word: YES or NO.");
  assert.equal(GATE_ASK.count, "This is ONE frame of a film. Count EVERY person you can see in it — people in front, in the background, in a doorway, lying in a bed, or seen only in part (a head, a body). Answer with ONE number only.");
  assert.equal(GATE_ASK.bed, "This is ONE frame of a film. Is any person LYING IN A BED in this picture — in it, under or on its covers, even far in the background? A person standing or sitting beside a bed is NOT lying in it. Answer with ONE word: YES or NO.");
  // (the manifest's own G2/G4/G5 — never calibrated — are not these)
  assert.ok(!GATE_ASK.lens.includes("Look at every person's face") && !GATE_ASK.count.includes("How many PEOPLE") && !GATE_ASK.bed.includes("NONE if no bed"));
  // BOTH is the engine's own question, no-figure form
  assert.equal(gateBothAsk("VALENTINA, a woman", "JAMAL, a man"), whoSeenAsk({ a: "VALENTINA, a woman", b: "JAMAL, a man" }));
  assert.ok(gateBothAsk("A", "B").endsWith("Are BOTH of them clearly visible in this image, each with their face in view? Answer YES or NO and nothing else."));
});

test("the record-only questions, word for word (GATE-CALIB SAME WOMAN; gate-calib.json G6, G8, G9, G12)", () => {
  assert.equal(GATE_REC_ASK.face, "The LEFT photo is a studio portrait of an actress. The RIGHT photo is from a film. Is the woman on the RIGHT the SAME woman as on the LEFT? Judge only the face itself — the shape of the face and jaw, the eyes, nose and lips, the skin tone — not the expression, the hair style, the light or the clothes. A different woman who merely has similar dark hair is NOT the same. Answer with ONE word: YES or NO.");
  assert.equal(GATE_REC_ASK.wear("the woman in lavender scrubs", "a long grey knit cardigan"), "This is ONE frame of a film. Look only at the woman in lavender scrubs. Is a long grey knit cardigan worn OVER the top, on both shoulders — not missing, not hanging off one shoulder, not another colour and not another kind of garment? If that person or their upper body is not seen at all, answer NONE. Answer with ONE word: YES, NO or NONE.");
  assert.equal(GATE_REC_ASK.clocks, "This is ONE frame of a film. How many CLOCKS can be seen in it? Answer with ONE number.");
  assert.equal(GATE_REC_ASK.time, "This is ONE frame of a film. Read the time on the digital clock in it, digit by digit. Answer with the time only, like 2:30 — or NONE if no clock's time can be read.");
  assert.equal(GATE_REC_ASK.door, "This is ONE frame of a film. Look at the door of the room (the one nearest the camera if there are several). Is it OPEN — a gap at its edge, or the doorway seen through — or SHUT tight in its frame? Answer with ONE word: OPEN, SHUT, or NONE if no door is seen.");
  assert.equal(GATE_REC_ASK.hand, "This is ONE frame of a film. Is there a hand or an arm in it that belongs to nobody we can see — reaching in from the edge of the frame or from behind someone, its body not in the picture? Answer with ONE word: YES or NO.");
  assert.ok(GATE_REC_ASK.newThing.startsWith("This image holds TWO frames of the same film shot side by side") && GATE_REC_ASK.newThing.endsWith("Answer with ONE word: YES or NO."));
  assert.ok(GATE_REC_ASK.faceMan.includes("portrait of an actor") && GATE_REC_ASK.faceMan.includes("the SAME man"));
  // never a quotation mark in a filled ask
  assert.ok(!/["“”]/.test(GATE_REC_ASK.wear('the "woman"', "a “cardigan”")));
});

test("which questions may act — S0's final table: SMILE and IN BED record (overfit audit §2.5), LENS and COUNT record; R-BED, R-REWIND and R-LENS may be drawn", () => {
  // (RAISED ON PURPOSE — the shot gate, S3 applies S0's calibration, gate/final/CALIB-RESULTS.md. It was the provisional table:
  //  all four "gate", LENS over a shoulder "record", only R-BED drawn)
  // (RAISED ON PURPOSE — the owner, 2026-12-06: 'There can be grins in horror movies homie' / 'a patient back in bed is extremely
  //  specific yo … millions of films … all realms' — overfit audit §2.5; it was smile: "gate", bed: "gate" — both tuned only on the
  //  eleventh and twelfth nurse films. All four record now: read and logged, never a redraw or a retake.)
  assert.deepEqual({ ...GATE_STATUS }, { smile: "record", lens: "record", count: "record", bed: "record" });
  assert.equal(LENS_OVER, "gate");
  assert.deepEqual({ ...GATE_REPAIR }, { bed: true, rewind: true, count: false, lens: true, smile: false });
  assert.deepEqual({ ...GATE_DECIDE }, { smile: 1, bed: 1, lens: 2, count: 2 });
});

test("the parsers, on messy answers — anything not one of the words is no answer", () => {
  for (const [t, v] of [["**YES**", true], ["Yes.", true], ["yes, she is", true], ["> NO", false], ["No.", false], ["NO", false], ["", null], ["I cannot tell", null], ["YESNO", null], ["Maybe", null], [null, null]] as Array<[unknown, boolean | null]>) assert.equal(parseYesNo(t), v, String(t));
  assert.equal(parseYesNoNone("NONE."), "none");
  assert.equal(parseYesNoNone("**No**"), false);
  for (const [t, v] of [["2 people", 2], ["three", 3], ["3", 3], ["**3**", 3], ["Two.", 2], ["There are 4 people", 4], ["zero", 0], ["None", 0], ["", null], ["I cannot tell", null], ["21", null], ["many", null], [undefined, null]] as Array<[unknown, number | null]>) assert.equal(parseCount(t), v, String(t));
  for (const [t, v] of [["2:30", "2:30"], ["02:31", "2:31"], ["The time is 2:31.", "2:31"], ["NONE", "none"], ["", null], ["half past two", null]] as Array<[unknown, string | null]>) assert.equal(parseTime(t), v, String(t));
  for (const [t, v] of [["OPEN", "open"], ["Shut.", "shut"], ["closed", "shut"], ["NONE", "none"], ["ajar", null], ["", null]] as Array<[unknown, string | null]>) assert.equal(parseDoor(t), v, String(t));
});

test("the start still's kind — for every combination of the engine's flags, the first that applies", () => {
  const ORDER: Array<[(f: StillFlags) => boolean, StillKind]> = [
    [(f) => !!f.approved, "approved"], [(f) => !!f.opened, "opened"], [(f) => !!f.revealed, "reveal"], [(f) => !!f.sighted, "sighting"],
    [(f) => f.beat === "insert", "insert"], [(f) => f.beat === "react", "react"], [(f) => f.beat === "move", "move"], [(f) => !!f.close, "close"],
    [(f) => !!f.over, "over"], [(f) => !!f.solo, "solo"], [(f) => !!f.single, "single"], [(f) => !!f.returned, "return"],
    [(f) => !!f.place, "place"], [(f) => !!f.chained, "chain"],
  ];
  const keys = ["approved", "opened", "revealed", "sighted", "close", "over", "solo", "single", "returned", "place", "chained"] as const;
  let n = 0;
  for (const beat of [null, "insert", "react", "move", "hold"]) {
    for (let m = 0; m < 1 << keys.length; m++) {
      const f: StillFlags = { beat };
      keys.forEach((k, b) => { if (m & (1 << b)) (f as Record<string, unknown>)[k] = true; });
      const want = ORDER.find(([t]) => t(f))?.[1] ?? "fresh";
      assert.equal(stillKindOf(f), want, JSON.stringify(f));
      n++;
    }
  }
  assert.equal(n, 5 * 2048);
  // the engine's own shapes: a Sighting object, a solo NAME, a hold (a shot of the two), the stretch's spoken single
  assert.equal(stillKindOf({ sighted: { who: "the woman" } }), "sighting");
  assert.equal(stillKindOf({ solo: "VALENTINA", single: true }), "solo");
  assert.equal(stillKindOf({ beat: "hold", chained: true }), "chain");
  // a last frame handed on that IS the place's own picture (S5's fallback) is the board's picture
  assert.equal(stillKindOf({ chained: true, place: true }), "place");
  assert.equal(stillKindOf({}), "fresh");
});

test("what each twelfth shot may hold — the head-count from the sheet: 3 in room nine with the patient in bed, 2 in the corridor and once she is gone, 1 in a corridor single, 3 at the reveal", () => {
  const s = twelfth();
  const facts = KINDS.map((k, i) => factsAt(s, i, k));
  assert.deepEqual(facts.map((f) => f.maxPeople), [3, 3, 3, 2, 3, 2, 1, 0, 2, 2, 0, 2, 3]);
  // (shots 4 and 10 are singles in room nine while its words still have her in bed: she may show behind — 2; the corridor's
  //  single, shot 7, is 1 — the twelfth film's background figure there reads COUNT 2 > 1)
  assert.equal(facts[6].maxPeople, 1);
  // IN BED only once she is gone — shots 11 and 12 (the reveal's own words put her back: never asked there)
  assert.deepEqual(facts.map((f) => f.ask.bed), [false, false, false, false, false, false, false, false, false, false, true, true, false]);
  // SMILE and LENS: never of the reveal or an insert
  assert.deepEqual(facts.map((f) => f.ask.smile), facts.map((_, i) => ![7, 10, 12].includes(i)));
  assert.deepEqual(facts.map((f) => f.ask.lens), facts.map((_, i) => ![7, 10, 12].includes(i)));
  // COUNT: never of an insert
  assert.deepEqual(facts.map((f) => f.ask.count), facts.map((_, i) => ![7, 10].includes(i)));
  // LENS over a shoulder (shot 3): read, recorded only
  assert.equal(facts[2].ask.lens, true);
  assert.equal(facts[2].decide.lens, false);
  assert.ok(facts[2].notes.includes("over the shoulder: LENS recorded only"));
  // (RAISED ON PURPOSE — the shot gate, S3: S0 left LENS and COUNT "record" in GATE_STATUS; the head-count and LENS logic below is
  //  pinned as it was, with those two asked to gate — and every asked question acts exactly when its GATE_STATUS is "gate")
  assert.equal(factsAt(s, 2, "over", { lensOver: "gate", status: { lens: "gate" } }).decide.lens, true);
  assert.equal(factsAt(s, 2, "over", { lensOver: "record", status: { lens: "gate" } }).decide.lens, false);
  // every asked calibrated question may act
  for (const f of facts) for (const q of GATE_QS) if (q !== "lens" || f.kind !== "over") assert.equal(f.decide[q], f.ask[q] && GATE_STATUS[q] === "gate", `${f.i} ${q}`);
  // (RAISED ON PURPOSE — the owner, 2026-12-06: 'millions of films … all realms' — overfit audit §2.5; it was
  //  `status: { lens: "gate", count: "gate" }` — SMILE and IN BED gated by default then; they record now, so all four are asked here)
  const allGate = KINDS.map((k, i) => factsAt(s, i, k, { status: { smile: "gate", lens: "gate", count: "gate", bed: "gate" }, lensOver: "record" }));
  for (const f of allGate) for (const q of GATE_QS) if (q !== "lens" || f.kind !== "over") assert.equal(f.decide[q], f.ask[q], `${f.i} ${q} (all four gating)`);
  // the twelfth film's room nine is a film of two: BOTH is asked of what stands in for its shots of the two
  assert.deepEqual(facts.map((f) => f.needBoth), KINDS.map((k) => ["chain", "place", "fresh", "return", "approved", "opened"].includes(k)));
  assert.deepEqual(facts.map((f) => f.alternatives), KINDS.map((k) => ["chain", "place", "fresh", "return", "opened"].includes(k)));
  assert.equal(facts[0].repair, "state");
  assert.equal(factsAt(s, 0, "approved").repair, "none");
  assert.equal(facts[1].repair, "any");
  assert.deepEqual(facts.map((f) => f.freeze), KINDS.map((k) => k !== "insert"));
});

test("…the END frame's facts are the moment after the shot's own change: shot 10 ends on the empty bed", () => {
  const s = twelfth();
  const start = factsAt(s, 9, "solo");
  const end = factsAt(s, 9, "solo", { end: true });
  assert.deepEqual([start.ask.bed, start.maxPeople, start.figureMay], [false, 2, true]);
  assert.deepEqual([end.ask.bed, end.maxPeople, end.figureMay], [true, 1, false]);
  assert.deepEqual(stateAfter(s, 9), momentAt(s, 10));
});

test("the words let them smile: SMILE is not asked; a drawn film is never asked SMILE, LENS or COUNT; record and off", () => {
  const smiling = TWELFTH.map((x, i) => (i === 1 ? { ...x, visual: `${x.visual} Jamal smiles at her.` } : x));
  assert.equal(factsAt(twelfth(smiling), 1, "fresh").ask.smile, false);
  assert.equal(factsAt(twelfth(smiling), 1, "fresh").ask.lens, true);
  const drawn = factsAt(twelfth(TWELFTH, { photographed: false }), 1, "fresh");
  assert.deepEqual([drawn.ask.smile, drawn.ask.lens, drawn.ask.count], [false, false, false]);
  const rec = factsAt(twelfth(), 11, "return", { mode: "record" });
  assert.deepEqual(rec.ask, { smile: true, lens: true, count: true, bed: true });
  assert.deepEqual(rec.decide, { smile: false, lens: false, count: false, bed: false });
  const off = factsAt(twelfth(), 11, "return", { mode: "off" });
  assert.deepEqual(off.ask, { smile: false, lens: false, count: false, bed: false });
  // a question S0 does not clear ships "record": asked, never acting
  const demoted = factsAt(twelfth(), 11, "return", { status: { count: "record" } });
  assert.deepEqual([demoted.ask.count, demoted.decide.count], [true, false]);
  assert.ok(demoted.notes.includes("COUNT recorded only (not calibrated)"));
  // a shot that is not there
  assert.equal(factsAt(twelfth(), 40, "chain").ask.count, false);
});

test("the skeptic: three speakers who do not split into pairs — the head-count holds all three, and COUNT is recorded only (R-COUNT would cut out a cast member with a line)", () => {
  const s = sheetOf({ scenes: [
    { visual: "Omar, Mei and Lena stand around the kitchen table.", caption: "OMAR: We should call someone.", where: "a farmhouse kitchen" },
    { visual: "Mei leans in while Lena and Omar watch the window.", caption: "MEI: Nobody would come out here.", where: "a farmhouse kitchen" },
  ], names: ["OMAR", "MEI", "LENA"], photographed: true, restraint: true, twoHander: false });
  for (const [i, k] of [[0, "place"], [1, "chain"]] as Array<[number, StillKind]>) {
    const f = factsAt(s, i, k);
    assert.equal(f.maxPeople, 3);
    assert.deepEqual([f.ask.count, f.decide.count, f.needBoth], [true, false, false]);
    assert.ok(f.notes.includes("not two to a place: COUNT recorded only"));
    assert.equal(repairOf(["COUNT"], f, { table: { ...GATE_REPAIR, count: true } }), null);
  }
  // …and a third person the words put in a two-hander's room is allowed
  const third = sheetOf({ scenes: [{ visual: "Valentina and Jamal stand at the desk while a doctor walks past behind them.", caption: "JAMAL: Act normal.", where: "a ward desk" }], names: PAIR, cast: CAST, photographed: true, restraint: true });
  assert.equal(factsAt(third, 0, "place").maxPeople, 3);
});

test("the free checks — seed12 is seed01 (SAME-SEED); a stamp's moment against the shot's (STATE); shot 2's rewind; the frozen tableau; the letterbox", () => {
  const s = twelfth();
  // the board's room-nine picture, stamped with the place's first moment, is seed01 — and byte for byte seed12
  const board = { ...momentAt(s, 0)!, phase: "board" as const };
  assert.equal(sameSeedFault({ md5Same: true, earlier: board, want: momentAt(s, 11) }), true);
  assert.equal(stateFault(board, momentAt(s, 11)), true);
  assert.equal(stateFault(board, momentAt(s, 4)), false);
  assert.equal(stateFault(board, momentAt(s, 9)), false, "shot 10 starts before its own words empty the bed");
  assert.equal(stateFault(board, momentAt(s, 5)), false, "another place: no verdict");
  assert.equal(stateFault(null, momentAt(s, 11)), false, "unstamped: no verdict");
  assert.equal(sameSeedFault({ ssim: 0.99, earlier: board, want: momentAt(s, 1) }), false, "the same moment may use the same picture");
  assert.equal(sameSeedFault({ ssim: 0.97, earlier: board, want: momentAt(s, 11) }), false);
  assert.equal(sameSeedFault({ ssim: 0.98, earlier: board, want: momentAt(s, 11) }), true);
  // the skeptic: a take's end is stamped stateAfter — the shot chained after the bed-emptying shot is NOT faulted
  assert.equal(stateFault({ ...stateAfter(s, 9)!, phase: "end" }, momentAt(s, 10)), false);
  assert.equal(stateFault({ ...momentAt(s, 9)!, phase: "end" }, momentAt(s, 10)), true);
  // REWIND: shot 2 (0.900 vs 0.491); shots 5, 9, 12 within 0.01; only after a take of the two here, only for kinds that grow from it
  assert.equal(rewindFault({ kind: "fresh", prevTwoHere: true, toFirst: 0.9, toLast: 0.491 }), true);
  assert.equal(rewindFault({ kind: "place", prevTwoHere: true, toFirst: 0.969, toLast: 0.491 }), true);
  assert.equal(rewindFault({ kind: "chain", prevTwoHere: true, toFirst: 0.721, toLast: 0.707 }), false);
  assert.equal(rewindFault({ kind: "chain", prevTwoHere: true, toFirst: 0.64, toLast: 0.49 }), false, "a margin of exactly 0.15 is not more than it");
  assert.equal(rewindFault({ kind: "single", prevTwoHere: true, toFirst: 0.9, toLast: 0.4 }), false);
  assert.equal(rewindFault({ kind: "fresh", prevTwoHere: false, toFirst: 0.9, toLast: 0.4 }), false);
  assert.equal(rewindFault({ kind: "fresh", prevTwoHere: true, toFirst: null, toLast: 0.4 }), false);
  assert.equal(prevOfTheTwo({ prevKind: "place", samePlace: true }), true);
  assert.equal(prevOfTheTwo({ prevKind: "reveal", samePlace: true }), true);
  for (const k of ["single", "over", "insert", "solo", "react", "move", "close"] as StillKind[]) assert.equal(prevOfTheTwo({ prevKind: k, samePlace: true }), false, k);
  assert.equal(prevOfTheTwo({ prevKind: "chain", samePlace: false }), false);
  // FREEZE: shot 5's 3.83 s; never an insert (frozen by design); LETTERBOX: 2% of the height
  assert.equal(freezeFault(3.83, "chain"), true);
  assert.equal(freezeFault(2.5, "chain"), true);
  assert.equal(freezeFault(2.49, "chain"), false);
  assert.equal(freezeFault(9, "insert"), false);
  assert.equal(freezeFault(null, "chain"), false);
  assert.equal(letterboxFault(0.02), true);
  assert.equal(letterboxFault(0.019), false);
  assert.equal(letterboxFault(undefined), false);
});

test("the S1 review: a room opened without naming the patient — the board's picture and the chained frame are no STATE and no SAME-SEED where the words first name her in her bed; seed12 still is", () => {
  const scenes: SheetScene[] = [
    { where: "room nine", beat: "hold", visual: "Valentina and Jamal ease the door open and step quietly into the dim room." },
    { where: "room nine", beat: "two", caption: "VALENTINA: Nobody has been in here for hours.", visual: "Valentina sets her clipboard on the tray table while Jamal checks the drip stand." },
    { where: "room nine", beat: "two", caption: "JAMAL: Let her rest.", visual: "Jamal glances at the old patient in bed nine, who lies rigid, staring at the corner." },
    { where: "room nine", beat: "two", caption: "VALENTINA: She never sleeps.", visual: "Valentina folds her arms, watching the dark corner." },
    { where: "room nine", beat: "two", caption: "VALENTINA: She's gone.", visual: "Valentina pulls back the blanket: the bed is empty." },
    { where: "room nine", beat: "two", caption: "JAMAL: Where did she go?", visual: "Jamal backs away from the empty bed." },
  ];
  // the board's room-nine picture shows the patient in her bed (COUNT 3, IN BED YES, figure seen)
  const s = withBase(sheetOf({ scenes, figure: { who: FIG, look: LOOK }, names: PAIR, cast: CAST, restraint: true, photographed: true }), "room nine", placeBaseOf(3, true, true));
  const board = { ...momentAt(s, 0)!, phase: "board" as const };
  for (const i of [2, 3]) {
    assert.equal(stateFault(board, momentAt(s, i)), false, `board, shot ${i + 1}`);
    assert.equal(sameSeedFault({ md5Same: true, earlier: board, want: momentAt(s, i) }), false, `board md5, shot ${i + 1}`);
    assert.equal(stateFault({ ...stateAfter(s, i - 1)!, phase: "end" }, momentAt(s, i)), false, `chained, shot ${i + 1}`);
  }
  // …the head-count still holds her where the board's picture showed her, at the start and the end of the unnamed shots
  assert.deepEqual([0, 1].map((i) => [factsAt(s, i, "chain").maxPeople, factsAt(s, i, "chain", { end: true }).maxPeople]), [[3, 3], [3, 3]]);
  // …and once the words empty her bed, IN BED is asked and acts (the board's stamp has no verdict there; the read decides)
  // (RAISED ON PURPOSE — the owner, 2026-12-06: 'a patient back in bed is extremely specific yo … millions of films … all realms'
  //  — overfit audit §2.5; it was [true, true, 2]: IN BED acted by default. It is asked and RECORDED now; it acts only where its
  //  status is set to "gate", pinned below.)
  const gone = factsAt(s, 5, "place");
  assert.deepEqual([gone.ask.bed, gone.decide.bed, gone.maxPeople], [true, false, 2]);
  assert.equal(factsAt(s, 5, "place", { status: { bed: "gate" } }).decide.bed, true);
  assert.equal(stateFault(board, momentAt(s, 5)), false);
  // the twelfth film names her in its first shot: seed12 (≡ seed01) is still STATE and SAME-SEED at shot 12
  const t = twelfth();
  const board12 = { ...momentAt(t, 0)!, phase: "board" as const };
  assert.equal(stateFault(board12, momentAt(t, 11)), true);
  assert.equal(sameSeedFault({ md5Same: true, earlier: board12, want: momentAt(t, 11) }), true);
  // an "unknown" stamp survives a restart
  assert.deepEqual(gateCkOf({ v: 1, i: 2, moments: { "/renders/m.jpg": { ...board } } })!.moments, { "/renders/m.jpg": { place: "room nine", who: "unknown", bed: null, phase: "board" } });
});

test("the S1 review: 'slips out a thin hand from under the blanket' — she is still in her bed: the next shot wants her there, IN BED is not asked, R-BED is never drawn", () => {
  const s = withBase(sheetOf({ scenes: [
    { where: "room nine", beat: "two", caption: "VALENTINA: Is she asleep?", visual: "Valentina and Jamal stand by bed nine, where the old patient in bed nine lies rigid." },
    { where: "room nine", beat: "hold", visual: "The old patient in bed nine slowly slips out a thin hand from under the blanket." },
    { where: "room nine", beat: "two", caption: "JAMAL: Don't touch it.", visual: "Valentina freezes, her breath catching, as Jamal steps closer." },
  ], figure: { who: FIG, look: LOOK }, names: PAIR, cast: CAST, restraint: true, photographed: true }), "room nine", placeBaseOf(3, true, true));
  const f = factsAt(s, 2, "chain");
  assert.deepEqual(momentAt(s, 2), { place: "room nine", who: "in_bed", bed: "occupied" });
  assert.deepEqual([f.ask.bed, f.maxPeople, answerFault("count", 3, f)], [false, 3, false]);
  assert.equal(stateFault({ ...momentAt(s, 0)!, phase: "board" }, momentAt(s, 2)), false);
  assert.equal(repairOf(["STATE", "BED"], f, { want: momentAt(s, 2) }), null, "never draws her out of the bed she lies in");
});

test("the S1 review: a comedy's waitress, bartender, barista, neighbor, driver — the third person the words put in the shot is allowed: COUNT 3 decides nothing", () => {
  const lines = [
    "Omar and Mei sit at a diner booth as a waitress pours their coffee.",
    "Omar and Mei sit at the bar while the bartender polishes a glass behind them.",
    "A barista slides two cups across the counter to Omar and Mei.",
    "Omar and Mei wave to their neighbor across the street.",
    "Omar and Mei stand at the reception desk while the receptionist types.",
    "Omar and Mei share a cab as the driver hums along to the radio.",
    "Omar and Mei sit in the classroom while the teacher writes on the board.",
    "Omar and Mei dodge a waiter carrying a tray of drinks.",
    "Omar and Mei sit on the couch as Mei's mom brings in cookies.",
    "Omar and Mei stand in line behind a man with a stroller.",
  ];
  const s = sheetOf({ scenes: lines.map((visual) => ({ visual, caption: "OMAR: Fine.", where: "a diner" })), names: ["OMAR", "MEI"], cast: ["OMAR, a lanky man in his thirties in a denim jacket", "MEI, a sharp-eyed woman in her late twenties in a red blazer"], photographed: true, restraint: false });
  lines.forEach((line, i) => {
    // (RAISED ON PURPOSE — the shot gate, S3: S0 left COUNT "record"; the head-count is pinned as it was, COUNT asked to gate)
    const f = factsAt(s, i, "chain", { status: { count: "gate" } });
    assert.equal(f.decide.count, true, line);
    assert.equal(factsAt(s, i, "chain").decide.count, false, `${line} (COUNT records only — S0)`);
    assert.equal(f.maxPeople, 3, line);
    assert.equal(answerFault("count", 3, f), false, line);
    assert.equal(answerFault("count", 4, f), true, line);
  });
});

test("deciding from frames — a fault frame counts only when an INDEPENDENT read agrees; one frame decides a grin or a bed, two a lens look or a head-count", () => {
  assert.equal(answerFault("count", 3, { maxPeople: 2 }), true);
  assert.equal(answerFault("count", 2, { maxPeople: 2 }), false);
  assert.equal(answerFault("count", null, { maxPeople: 2 }), null);
  assert.equal(answerFault("smile", true, { maxPeople: 2 }), true);
  assert.equal(answerFault("bed", false, { maxPeople: 2 }), false);
  assert.equal(answerFault("lens", null, { maxPeople: 2 }), null);
  assert.equal(frameConfirmed(true, true), true);
  assert.equal(frameConfirmed(true, false), false, "an unconfirmed YES is no fault");
  assert.equal(frameConfirmed(true, null), null, "an unread confirmation is no verdict — never spends");
  assert.equal(frameConfirmed(false, true), false);
  assert.equal(frameConfirmed(null, true), null);
  // a confirmed grin at 0.95 s decides SMILE
  assert.deepEqual(takeFault("smile", [{ t: 0.75, fault: false }, { t: 0.95, fault: true }]), { fault: true, at: [0.95], read: 2, unread: 0 });
  // COUNT 3 > 2 on one frame: no fault; on two: a fault
  assert.equal(takeFault("count", [{ t: 0, fault: true }, { t: 0.6, fault: false }, { t: 1.2, fault: null }]).fault, false);
  assert.deepEqual(takeFault("count", [{ t: 0, fault: true }, { t: 0.6, fault: true }]), { fault: true, at: [0, 0.6], read: 2, unread: 0 });
  assert.equal(takeFault("lens", [{ t: 0.3, fault: frameConfirmed(true, false) }, { t: 0.9, fault: frameConfirmed(true, false) }]).fault, false);
  assert.equal(takeFault("bed", [{ t: 1.2, fault: true }]).fault, true);
  assert.equal(takeFault("smile", [{ t: 0, fault: null }, { t: 0.4, fault: null }]).unread, 2);
});

test("which frames of a take are read — SMILE every 0.2 s on a spoken single, over-the-shoulder or one-alone shot of a horror film, 0.4 s otherwise; LENS and COUNT 0.6 s; IN BED 1.2 s and the last", () => {
  const g = takeGrid({ frames: 20, kind: "single", spoken: true, restraint: true });
  assert.deepEqual(g.smile, Array.from({ length: 20 }, (_, k) => k));
  assert.deepEqual(g.lens, [0, 3, 6, 9, 12, 15, 18]);
  assert.deepEqual(g.count, [0, 3, 6, 9, 12, 15, 18]);
  assert.deepEqual(g.bed, [0, 6, 12, 18, 19]);
  for (const o of [{ kind: "chain" as StillKind, spoken: true, restraint: true }, { kind: "single" as StillKind, spoken: false, restraint: true }, { kind: "over" as StillKind, spoken: true, restraint: false }]) {
    assert.deepEqual(takeGrid({ frames: 20, ...o }).smile, [0, 2, 4, 6, 8, 10, 12, 14, 16, 18], JSON.stringify(o));
  }
  assert.equal(takeGrid({ frames: 20, kind: "over", spoken: true, restraint: true }).smile.length, 20);
  assert.equal(takeGrid({ frames: 20, kind: "solo", spoken: true, restraint: true }).smile.length, 20);
  assert.deepEqual(takeGrid({ frames: 0, kind: "single", spoken: true, restraint: true }), { smile: [], lens: [], count: [], bed: [] });
  assert.deepEqual(takeGrid({ frames: 6, kind: "chain", spoken: false, restraint: true }).bed, [0, 5]);
  assert.deepEqual([frameTime(0), frameTime(3), frameTime(5), frameTime(19)], [0, 0.6, 1, 3.8]);
  assert.deepEqual(recFrames(20), [0, 9, 19]);
  assert.deepEqual(recFrames(1), [0]);
  assert.deepEqual(recFrames(0), []);
});

test("the budget for 4, 13 and 26 shots — the last third's held retake, one a shot, one repair a still, the time guard", () => {
  assert.deepEqual(gateBudget(4), { repairs: 2, retakes: 2, reserveLast: 1, lastThirdFrom: 2, perStillRepairs: 1, perShotRetakes: 1, gateSecs: 600 });
  assert.deepEqual(gateBudget(13), { repairs: 7, retakes: 5, reserveLast: 1, lastThirdFrom: 8, perStillRepairs: 1, perShotRetakes: 1, gateSecs: 1950 });
  assert.deepEqual(gateBudget(26), { repairs: 13, retakes: 9, reserveLast: 1, lastThirdFrom: 17, perStillRepairs: 1, perShotRetakes: 1, gateSecs: 3900 });
  const b = gateBudget(13);
  assert.equal(retakeWhyNot({ budget: b, spent: { repairs: 0, retakes: 0 }, i: 0, secs: 0 }), "");
  assert.equal(retakeWhyNot({ budget: b, spent: { repairs: 0, retakes: 4 }, i: 3, secs: 0 }), "the last retake is held for the last third");
  assert.equal(retakeWhyNot({ budget: b, spent: { repairs: 0, retakes: 4 }, i: 8, secs: 0 }), "");
  assert.equal(retakeWhyNot({ budget: b, spent: { repairs: 0, retakes: 5 }, i: 12, secs: 0 }), "5 takes were already made again in this film");
  assert.equal(retakeWhyNot({ budget: b, spent: { repairs: 0, retakes: 0 }, i: 12, secs: 1950 }), "the gate's time is used up");
  assert.equal(retakeWhyNot({ budget: b, spent: { repairs: 0, retakes: 0 }, i: 12, secs: 10, shotRetakes: 1 }), "this shot was already taken again");
  const four = gateBudget(4);
  assert.equal(retakeWhyNot({ budget: four, spent: { repairs: 0, retakes: 1 }, i: 0, secs: 0 }), "the last retake is held for the last third");
  assert.equal(retakeWhyNot({ budget: four, spent: { repairs: 0, retakes: 1 }, i: 2, secs: 0 }), "");
  // repairs: never stopped by the time guard
  assert.equal(repairWhyNot({ budget: b, spent: { repairs: 6, retakes: 5 } }), "");
  assert.equal(repairWhyNot({ budget: b, spent: { repairs: 7, retakes: 0 } }), "7 repairs were already drawn in this film");
  assert.equal(repairWhyNot({ budget: b, spent: { repairs: 0, retakes: 0 }, stillRepairs: 1 }), "this still was already repaired once");
  // past the time guard, or two tripped shots in a row: only the start stills are read
  assert.equal(gateReads({ budget: b, secs: 100, trippedInARow: 1 }), "all");
  assert.equal(gateReads({ budget: b, secs: 1950, trippedInARow: 0 }), "still");
  assert.equal(gateReads({ budget: b, secs: 100, trippedInARow: 2 }), "still");
  assert.deepEqual(gateBudget(0), { repairs: 0, retakes: 2, reserveLast: 1, lastThirdFrom: 0, perStillRepairs: 1, perShotRetakes: 1, gateSecs: 0 });
});

test("what the gate spent is counted off the shots' own records and its checkpoint — a restart counts the same, never twice, never a fresh budget", () => {
  const looks = [{ gateSpent: "r1" }, null, { gateSpent: "t1", grin: "YES - taken again: NO" }, { gateSpent: "r1 t1" }, { still: "NO" }];
  assert.deepEqual(gateSpent(looks), { repairs: 2, retakes: 2 });
  // shot 6 (i 5) in progress: it drew a repair and bought a retake, then the worker died — its record never reached the job
  const ck = { i: 5, repairs: 1, retakes: 1 };
  assert.deepEqual(gateSpent(looks, ck), { repairs: 3, retakes: 3 });
  // …the same live, its record already written: counted once
  assert.deepEqual(gateSpent([...looks, { gateSpent: "r1 t1" }], ck), { repairs: 3, retakes: 3 });
  // …a record a step ahead of the checkpoint, or behind it: the larger
  assert.deepEqual(gateSpent([...looks, { gateSpent: "r1 t1" }], { i: 5, repairs: 1, retakes: 0 }), { repairs: 3, retakes: 3 });
  assert.deepEqual(gateSpent([...looks, { gateSpent: "r1" }], { i: 5, repairs: 1, retakes: 1 }), { repairs: 3, retakes: 3 });
  // a checkpoint left from a finished shot (cleared only at the end) is that shot's own record
  assert.deepEqual(gateSpent(looks, { i: 3, repairs: 1, retakes: 1 }), { repairs: 2, retakes: 2 });
  // read back from the job row after a restart — the same count
  const back = gateCkOf(JSON.stringify({ v: 1, i: 5, seed0: "/renders/seed.jpg", kind: "chain", still: null, takes: [], repairs: 1, retakes: 1, moments: {} }));
  assert.deepEqual(gateSpent(looks, back), { repairs: 3, retakes: 3 });
  assert.equal(gateSpentSaid({ repairs: 1, retakes: 1 }), "r1 t1");
  assert.equal(gateSpentSaid({ repairs: 0, retakes: 1 }), "t1");
  assert.equal(gateSpentSaid({ repairs: 0, retakes: 0 }), "");
});

test("the gate's checkpoint read back — only what is well formed survives", () => {
  const ck = { v: 1, i: 11, seed0: "/renders/s12.jpg", kind: "return", still: { url: "/renders/fix.jpg", why: "STATE" }, takes: [{ path: "/r/t1.mp4", prompt: "p", seed: "/renders/s12.jpg", faults: ["BED", "NOPE"] }, { nope: 1 }], repairs: 1, retakes: 0, moments: { "/renders/m.jpg": { place: ROOM, who: "in_bed", bed: "occupied", phase: "board" }, "/x": { place: ROOM, who: "maybe", phase: "board" } } };
  const back = gateCkOf(JSON.stringify(ck))!;
  assert.deepEqual(back, { v: 1, i: 11, seed0: "/renders/s12.jpg", kind: "return", still: { url: "/renders/fix.jpg", why: "STATE" }, takes: [{ path: "/r/t1.mp4", prompt: "p", seed: "/renders/s12.jpg", faults: ["BED"] }], repairs: 1, retakes: 0, moments: { "/renders/m.jpg": { place: ROOM, who: "in_bed", bed: "occupied", phase: "board" } } });
  assert.deepEqual(gateCkOf(back), back);
  for (const bad of [null, "", "not json", "[]", { v: 2, i: 1 }, { v: 1, i: -1 }, { v: 1, i: 1.5 }, []]) assert.equal(gateCkOf(bad), null, JSON.stringify(bad));
  assert.equal(gateCkOf({ v: 1, i: 0, kind: "nonsense", repairs: -3, retakes: "2" })!.kind, "");
  assert.deepEqual([gateCkOf({ v: 1, i: 0, repairs: -3, retakes: "2" })!.repairs, gateCkOf({ v: 1, i: 0, repairs: -3, retakes: "2" })!.retakes], [0, 0]);
});

test("which take is kept — the lower worst fault, then fewer faults; a tie keeps the first; never neither", () => {
  const v = (...f: GateFault[]) => ({ faults: f });
  assert.equal(gateKeep(v("SMILE"), v()), "second");
  assert.equal(gateKeep(v("SMILE"), v("COUNT")), "first");
  assert.equal(gateKeep(v("COUNT"), v("SMILE")), "second");
  assert.equal(gateKeep(v("COUNT", "SMILE"), v("COUNT")), "second");
  assert.equal(gateKeep(v("SMILE"), v("SMILE")), "first");
  assert.equal(gateKeep(v("SMILE", "SMILE"), v("SMILE")), "first", "the same fault twice is one fault");
  assert.equal(gateKeep(v("BED"), v("STATE")), "first");
  assert.equal(gateKeep(v("LENS"), v("FREEZE", "LETTERBOX")), "second");
  assert.equal(gateKeep(v("SMILE"), null), "first");
  assert.equal(gateKeep(v("SMILE"), { faults: [], unread: true }), "first", "a second take that could not be read is never kept");
  assert.equal(gateKeep(null, v("SMILE")), "second");
  assert.equal(gateKeep(undefined, undefined), "first");
  assert.ok(FAULT_RANK.STATE > FAULT_RANK.COUNT && FAULT_RANK.COUNT > FAULT_RANK.LENS && FAULT_RANK.LENS > FAULT_RANK.SMILE && FAULT_RANK.SMILE > FAULT_RANK.FREEZE);
});

test("the fix ladder — the twelfth film's shot 2 (the skeptic's trace): it ends in R-REWIND or a FLAG, never on the place's own picture", () => {
  const s = twelfth();
  const f = factsAt(s, 1, "fresh");
  const prevTwoHere = prevOfTheTwo({ prevKind: "place", samePlace: true });
  // shot 2's seed (the change picture shot 1 drew from its own START): REWIND, 0.900 vs 0.491
  const faults: GateFault[] = rewindFault({ kind: "fresh", prevTwoHere, toFirst: 0.9, toLast: 0.491 }) ? ["REWIND"] : [];
  assert.deepEqual(faults, ["REWIND"]);
  assert.deepEqual(stillLadder({ kind: "fresh", faults, prevTwoHere }), ["lastClipFrame", "placeLeft", "returnPicAt", "shownAt", "master"]);
  // the real last frame: her back to us — BOTH NO
  assert.equal(candidateOk({ faults: [], both: false, needBoth: f.needBoth }), false);
  // the place's own picture passes SMILE, LENS, COUNT 3 ≤ 3, its stamp and BOTH — but REWIND, re-run against the SAME previous take: 0.969 vs 0.491
  const masterFaults: GateFault[] = rewindFault({ kind: "place", prevTwoHere, toFirst: 0.969, toLast: 0.491 }) ? ["REWIND"] : [];
  assert.equal(stateFault({ ...momentAt(s, 0)!, phase: "board" }, momentAt(s, 1)), false);
  assert.equal(candidateOk({ faults: masterFaults, both: true, needBoth: f.needBoth }), false);
  // so: R-REWIND only when shot 1's hold read both still IN the picture and S5's own draw was not tried — and only once its draws pass
  const tried = holdLookOf(holdSaid({ read: { both: false, figure: null }, back: 3, present: true, drawn: "not both" }));
  assert.equal(repairOf(faults, f, { rewindOk: rewindRepairOk(tried), table: { ...GATE_REPAIR, rewind: true } }), null);
  assert.equal(repairOf(faults, f, { rewindOk: rewindRepairOk({ present: true, tried: false }), table: { ...GATE_REPAIR, rewind: true } }), "rewind");
  // (RAISED ON PURPOSE — the shot gate, S3: S0's draws turned R-REWIND on, 3/3; it was null, "off until S0's draws pass")
  assert.equal(repairOf(faults, f, { rewindOk: true }), "rewind", "R-REWIND is on (S0's draws 3/3) — still only where rewindRepairOk allows");
  assert.equal(repairOf(faults, f, { rewindOk: true, table: { ...GATE_REPAIR, rewind: false } }), null, "R-REWIND off: FLAG");
  // the last frame is offered only for a REWIND, only after a take of the two here
  assert.deepEqual(stillLadder({ kind: "fresh", faults: ["REWIND"], prevTwoHere: false }), ["placeLeft", "returnPicAt", "shownAt", "master"]);
  assert.deepEqual(stillLadder({ kind: "chain", faults: ["COUNT"], prevTwoHere: true }), ["placeLeft", "returnPicAt", "shownAt", "master"]);
  for (const k of ["single", "over", "react", "move", "solo", "reveal", "sighting", "insert", "approved", "close"] as StillKind[]) assert.deepEqual(stillLadder({ kind: k, faults: ["REWIND", "SMILE"], prevTwoHere: true }), [], k);
  // a candidate with a question it could not read is never taken
  assert.equal(candidateOk({ faults: [], unread: true, both: true, needBoth: true }), false);
  assert.equal(candidateOk({ faults: [], both: null, needBoth: true }), false);
  assert.equal(candidateOk({ faults: [], both: null, needBoth: false }), true);
});

test("what the previous hold's own hand-on decided (round 15 S5's record, holdSaid) — read back for R-REWIND", () => {
  const head = { read: { both: false, figure: null }, back: 3 } as const;
  assert.deepEqual(holdLookOf(holdSaid({ ...head, present: true, drawn: "faced" })), { present: true, tried: true });
  assert.deepEqual(holdLookOf(holdSaid({ ...head, present: true, drawn: "not both" })), { present: true, tried: true });
  assert.deepEqual(holdLookOf(holdSaid({ ...head, present: true, drawn: "none" })), { present: true, tried: true });
  assert.deepEqual(holdLookOf(holdSaid({ ...head, present: false })), { present: false, tried: false });
  assert.deepEqual(holdLookOf(holdSaid({ ...head, present: null })), { present: null, tried: false });
  assert.deepEqual(holdLookOf(holdSaid({ ...head, drawn: "not photographed" })), { present: null, tried: false });
  assert.deepEqual(holdLookOf(holdSaid({ read: { both: true, figure: null } })), { present: null, tried: false });
  assert.deepEqual(holdLookOf(""), { present: null, tried: false });
  assert.equal(rewindRepairOk({ present: false }), false);
  assert.equal(rewindRepairOk({ present: null }), false);
  assert.equal(rewindRepairOk({ present: true, tried: true }), false);
  assert.equal(rewindRepairOk({ present: true }), true);
});

test("which edit is drawn — the worst fault's, when on: R-BED only takes the figure OUT; the board's picture only for its state; the maker's frame never", () => {
  const s = twelfth();
  const f12 = factsAt(s, 11, "return");
  assert.equal(repairOf(["STATE", "SAME-SEED", "BED", "COUNT"], f12, { want: momentAt(s, 11) }), "bed");
  assert.equal(repairOf(["STATE"], f12, { want: momentAt(s, 4) }), null, "never paints the patient back into her bed");
  assert.equal(repairOf(["SMILE", "BED"], f12, { want: momentAt(s, 11) }), "bed");
  assert.equal(repairOf(["STATE"], factsAt(s, 11, "approved"), { want: momentAt(s, 11) }), null);
  assert.equal(repairOf(["STATE"], factsAt(s, 11, "place"), { want: momentAt(s, 11) }), "bed");
  assert.equal(repairOf(["LENS"], factsAt(s, 11, "place"), { table: { ...GATE_REPAIR, lens: true } }), null);
  assert.equal(repairOf(["LENS"], f12, { table: { ...GATE_REPAIR, lens: true } }), "lens");
  // (RAISED ON PURPOSE — the shot gate, S3: S0's draws turned R-LENS on, 3/3; it was null, "off until S0's draws pass")
  assert.equal(repairOf(["LENS"], f12), "lens", "on — S0's draws 3/3 (moot while LENS only records)");
  assert.equal(repairOf(["LENS"], f12, { table: { ...GATE_REPAIR, lens: false } }), null);
  assert.equal(repairOf(["SMILE"], f12, { table: { ...GATE_REPAIR, smile: true } }), "smile");
  // (RAISED ON PURPOSE — the shot gate, S3: S0 left COUNT "record", and R-COUNT is drawn only where COUNT may act — asked to gate here)
  assert.equal(repairOf(["COUNT"], factsAt(s, 11, "return", { status: { count: "gate" } }), { table: { ...GATE_REPAIR, count: true } }), "count");
  assert.equal(repairOf(["COUNT"], f12, { table: { ...GATE_REPAIR, count: true } }), null, "COUNT only records (S0): never R-COUNT");
  assert.equal(repairOf(["FREEZE", "LETTERBOX"], f12), null);
  assert.equal(repairOf([], f12), null);
});

test("an end frame and a take — dropped or drawn once more; retaken once or flagged", () => {
  assert.equal(endNext({ faults: [] }), "keep");
  assert.equal(endNext({ faults: ["COUNT"] }), "drop");
  assert.equal(endNext({ faults: ["COUNT"], deed: true, change: true }), "drop");
  assert.equal(endNext({ faults: ["COUNT"], change: true }), "redraw");
  assert.equal(endNext({ faults: ["COUNT"], change: true, redrawn: true }), "drop");
  assert.equal(endNext({ faults: ["COUNT"], change: true, repairOk: false }), "drop");
  assert.equal(endNext({ faults: ["COUNT"], change: true, mode: "record" }), "keep");
  assert.deepEqual(takeNext({ faults: [] }), { next: "keep", why: "clean" });
  assert.deepEqual(takeNext({ faults: ["FREEZE"] }), { next: "flag", why: "fixed in place, never retaken" });
  assert.deepEqual(takeNext({ faults: ["SMILE"], stillFaults: ["SMILE"] }), { next: "flag", why: "its still already had it" });
  assert.deepEqual(takeNext({ faults: ["SMILE"], mode: "record" }), { next: "flag", why: "record only" });
  assert.deepEqual(takeNext({ faults: ["SMILE"], whyNot: "the gate's time is used up" }), { next: "flag", why: "the gate's time is used up" });
  assert.deepEqual(takeNext({ faults: ["SMILE", "FREEZE"], stillFaults: ["LENS"] }), { next: "retake", why: "SMILE" });
});

test("the repair asks, exactly — R-BED is round 15's place draw; R-REWIND is S5's; R-COUNT keeps every person the sheet places in the shot", () => {
  const two = [{ name: "JAMAL", look: "a man in navy scrubs", side: "left" }, { name: "VALENTINA", look: "a woman in lavender scrubs", side: "right" }];
  assert.equal(repairAsk("bed", { people: two, figure: { who: FIG, look: LOOK }, horror: true }), returnStatePicture({ from: "place", bed: true, sides: [{ name: "JAMAL", side: "left" }, { name: "VALENTINA", side: "right" }], gone: "the elderly woman in the hospital gown", horror: true }));
  assert.equal(repairAsk("bed", { people: two, figure: { who: FIG, look: "" } }), "", "a figure with no look is never taken out");
  assert.equal(repairAsk("rewind", { people: [{ ...two[0], wear: "navy scrubs" }, two[1]], kept: "The door stands open." }), holdFacesAsk({ a: "JAMAL", b: "VALENTINA", sides: [{ name: "JAMAL", side: "left" }, { name: "VALENTINA", side: "right" }], wears: { a: "navy scrubs", b: null }, kept: "The door stands open." }));
  // (the overfit audit, 2026-12-06 — §3.10: the film's `horror` reaches holdFacesAsk — "Nobody smiles." a horror film's only)
  assert.equal(repairAsk("rewind", { people: [{ ...two[0], wear: "navy scrubs" }, two[1]], kept: "The door stands open.", horror: true }), holdFacesAsk({ a: "JAMAL", b: "VALENTINA", sides: [{ name: "JAMAL", side: "left" }, { name: "VALENTINA", side: "right" }], wears: { a: "navy scrubs", b: null }, kept: "The door stands open.", horror: true }));
  assert.ok(repairAsk("rewind", { people: two, horror: true }).includes("Nobody smiles.") && !repairAsk("rewind", { people: two }).includes("Nobody smiles."));
  assert.equal(repairAsk("rewind", { people: [two[0]] }), "");
  // (RAISED ON PURPOSE — the owner, 2026-12-06: "a patient back in bed is extremely specific yo" — overfit audit §4.6; it was "…the
  //  elderly woman in the hospital gown lying in the bed." — said of a kept figure standing in a corner too; "exactly as they are …
  //  pose" keeps a lying one lying)
  assert.equal(repairAsk("count", { people: two, figure: { who: FIG, look: LOOK }, keepFigure: true }),
    "Edit this picture. Change ONLY this: the only people in it are JAMAL (a man in navy scrubs), VALENTINA (a woman in lavender scrubs) and the elderly woman in the hospital gown. Remove every other person — however small, far off, half hidden, in a doorway or seen only in part — and fill where they were with what is behind them: the same wall, floor, doorway or window. Keep JAMAL, VALENTINA and the elderly woman in the hospital gown exactly as they are: the same faces, hair, clothes, pose and place in the frame. Keep the camera, the framing and the light. Add nothing.");
  assert.ok(repairAsk("count", { people: [...two, { name: "OMAR" }] }).includes("the only people in it are JAMAL (a man in navy scrubs), VALENTINA (a woman in lavender scrubs) and OMAR."));
  assert.equal(repairAsk("lens", { people: two }), "Edit this picture. Change ONLY this: nobody in it looks at the camera. JAMAL looks at VALENTINA; VALENTINA looks at JAMAL. Keep each of them exactly the same person: the same face, hair, clothes and pose. Keep everything else exactly: the framing, the room and the light. Add nothing.");
  assert.equal(repairAsk("lens", { people: [two[1]], single: true }), "Edit this picture. Change ONLY this: nobody in it looks at the camera. VALENTINA's eyes are on something off to one side, out of the picture, the face turned a little away from us. Keep each of them exactly the same person: the same face, hair, clothes and pose. Keep everything else exactly: the framing, the room and the light. Add nothing.");
  assert.equal(repairAsk("smile", { people: two }), "Edit this picture. Change ONLY this: nobody smiles. JAMAL and VALENTINA: the mouth level and closed, or just parted, the face still and tense — a frightened, serious moment. Keep each of them exactly the same person: the same face, hair, clothes and pose. Keep everything else exactly: the framing, the room and the light. Add nothing.");
  assert.equal(repairAsk("smile", { people: [] }), "");
  assert.ok(!/["“”]/.test(repairAsk("count", { people: [{ name: "\"VALENTINA\"", look: "a “woman”" }] })));
});

test("the record — each step its own key; one fault said short; every string at most 200 characters", () => {
  assert.deepEqual({ ...GATE_LOOK }, { still: "gateStill", end: "gateEnd", take: "gateTake", audit: "gateAudit", rec: "gateRec", spent: "gateSpent" });
  assert.equal(new Set(Object.values(GATE_LOOK)).size, 6);
  assert.equal(faultSaid({ fault: "COUNT", got: 3, max: 2, at: [0, 0.6, 1.8] }), "COUNT 3>2 @0.0-1.8");
  assert.equal(faultSaid({ fault: "SMILE", at: [0.95] }), "SMILE @0.95");
  assert.equal(faultSaid({ fault: "STATE", note: "room nine#1 stamp, shot is #2" }), "STATE (room nine#1 stamp, shot is #2)");
  assert.equal(faultSaid({ fault: "FREEZE", got: "3.83 s" }), "FREEZE 3.83 s");
  assert.equal(gateSaid({ faults: [{ fault: "COUNT", got: 3, max: 2, at: [0, 1.8] }], did: "retake 1/5: clean, kept 2nd" }), "COUNT 3>2 @0.0-1.8 - retake 1/5: clean, kept 2nd");
  assert.equal(gateSaid({ faults: [{ fault: "SMILE", at: [0.95] }], did: "in both takes", flag: true }), "FLAG SMILE @0.95 - in both takes");
  assert.equal(gateSaid({ faults: [] }), "clean");
  const long = gateSaid({ faults: Array.from({ length: 40 }, () => ({ fault: "COUNT" as GateFault, got: 3, max: 2, at: [0.2, 1.4], note: "x".repeat(50) })), did: "y".repeat(300), flag: true });
  assert.equal(long.length, 200);
  assert.equal(gateRecSaid({ wear: true, clocks: 1, time: "2:30", door: "open", newThing: false, hand: false, face: null }), "W:Y C:1 T:2:30 D:open N:N H:N F:?");
  assert.equal(gateRecSaid({ wear: "none", time: "none", door: "none" }), "W:- T:- D:-");
  assert.equal(gateRecSaid({}), "");
  assert.equal(gateLog(1, "still", "STATE (room nine#1 stamp, shot is #2) - returnPicAt kept"), "[testmovie] shot 2: GATE still — STATE (room nine#1 stamp, shot is #2) - returnPicAt kept");
});

test("the read breaker — three failed reads in a row stop the reads for that still or take; a clear answer resets the run", () => {
  assert.equal(GATE_BREAKER, 3);
  const b = readBreaker();
  b.note(false); b.note(false);
  assert.equal(b.tripped, false);
  b.note(true);
  assert.equal(b.run, 0);
  b.note(false); b.note(false); b.note(false);
  assert.equal(b.tripped, true);
  b.note(true);
  assert.equal(b.tripped, true, "once tripped, it stays tripped for that still or take");
});
