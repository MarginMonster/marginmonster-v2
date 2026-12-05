/* ROUND 15 · S4 — A PLACE COME BACK TO IS AS THE STORY LEFT IT (ACTED_RETURN_STATE) — the twelfth film, "The Pillow's Secret"
 * (2026-12-05; tests/fixtures/twelfth-script.json is its script as the writer gave it).
 *
 * Shot 12 — JAMAL come in after VALENTINA's stretch alone, in which she found bed nine EMPTY (shot 10) — cut straight to the
 * board's room-nine picture: the old patient lying in that bed, JAMAL bent at the door handle. The arrival rule cut to the
 * place's picture of the two on purpose, and nothing knew the bed was empty. Now the FIRST shot back in a place is drawn as the
 * story left it when BOTH gates say the figure is gone: the WORDS (acted-staging.ts → figureGoneSince — tight; the review's
 * skeptic ran the first reader on eleven ordinary lines with the patient still in bed and ten came back "gone": every one of
 * them is pinned null here) and the PIXELS (acted-picture.ts → returnStateFire — the picture the viewer last saw of the place
 * read WITHOUT the figure, the place's own WITH it). The picture is the test draws' shape (r15/calib/RETURN-DRAWS.md, 4 of 4):
 * an arrival → the stretch's own picture with the other one added from the place's picture; a return from another place → the
 * place's picture edited, the figure named only by its look. Kept only when both are seen and the figure is not; once more at
 * most; checkpointed either way. Every fallback in that visit that handed back the place's first picture hands back this one;
 * the place's words say the bed is empty; the reveal is never told the figure is already there. =off: as before. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { RETURN_EMPTY_BED, RETURN_LEAVES, RETURN_OTHER_BED, figureGoneSince, figureIn, figureLeavesIn } from "../app/lib/acted-staging.ts";
import { RETURN_BED_EMPTY, RETURN_REAL, figureByLook, returnStateFire, returnStateKeep, returnStateOn, returnStatePicture, returnStateSaid } from "../app/lib/acted-picture.ts";
import { soloRunOf } from "../app/lib/acted-grammar.ts";

type Scene = { visual: string; caption?: string; where: string; beat?: string; solo?: string; thing?: string };
const here = path.dirname(fileURLToPath(import.meta.url));
const TWELFTH = JSON.parse(fs.readFileSync(path.join(here, "fixtures", "twelfth-script.json"), "utf8")) as Scene[];
const ELEVENTH = JSON.parse(fs.readFileSync(path.join(here, "fixtures", "eleventh-script.json"), "utf8")) as Scene[];
const ENG = fs.readFileSync(path.join(here, "..", "app", "lib", "film-dialogue.server.ts"), "utf8").replace(/\r\n/g, "\n");
const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
const PAIR = ["VALENTINA", "JAMAL"];
const FIG = "THE OLD PATIENT IN BED NINE";
const LOOK = "an elderly woman, thin and silver-haired, lying rigid in a hospital gown, her eyes never blinking as she stares at the dark corner of her room";
// (the twelfth film's cast, as its script gave it — what the engine reads a figure in view against)
const CAST = [
  "VALENTINA, a glamorous Latina woman in her late twenties with voluminous dark waves",
  "JAMAL, a magnetic Black man in his early thirties",
  `${FIG}, ${LOOK}`,
];
const inView = (v: string): boolean => !!figureIn(v, { speakers: PAIR, cast: CAST, names: PAIR });
const gone12 = (to: number) => figureGoneSince({ visuals: TWELFTH.map((s) => s.visual), places: TWELFTH.map((s) => s.where), figure: FIG, from: 0, to, names: PAIR, inView });
/** a place left with the patient in bed, a corridor, and a return — `line` is the second shot in the room */
const backAfter = (line: string, back = "Valentina and Jamal step back into room nine.") => figureGoneSince({
  visuals: ["Valentina and Jamal ease into room nine, where the old patient in bed nine lies rigid.", line, "Valentina and Jamal walk the corridor.", back],
  places: ["room nine", "room nine", "corridor", "room nine"], figure: FIG, from: 0, to: 3, names: PAIR, inView,
});
// THE TEST DRAWS' OWN ASKS (scratchpad r15/calib/return/ask-a.txt, ask-b.txt — both 2 of 2 right on google/nano-banana-pro)
const ASK_A = "Edit this photo, a frame from a live-action film. Keep the camera and the framing, the light, the room and every piece of its furniture exactly where they are, and both people with the same faces, hair and clothes. JAMAL is the one on the left; VALENTINA is the one on the right; each stays on that side. WHAT THE STORY HAS CHANGED HERE SINCE THIS PICTURE: The bed is EMPTY: nobody lies in it — its blanket pulled back off the mattress, the sheets flat and bare. The elderly woman in the hospital gown who lay in that bed is not in the room. JAMAL has JUST come in: upright on both feet, a few steps inside the room, clear of the door, turned toward VALENTINA, hands free and away from the door's handle. VALENTINA stays in the same spot as in this picture, upright, holding a small folded note in both hands. Nothing else in the room is added, removed or moved. Anyone in the picture — the living and the dead alike — is clothed, and lit only by the lights already there: nothing glows from within. Nobody smiles. One photograph of one instant — never panels or a before-and-after. No text anywhere.";
const ASK_B = "Edit the FIRST image, a frame from a live-action film. Keep its camera and framing, its light, the room and every piece of its furniture exactly where they are, and VALENTINA with the same face, hair and clothes. The bed stays EMPTY, as it is: nobody lies in it. Add JAMAL to it: the man on the LEFT of the SECOND image — the same face, skin, hair, beard and the same clothes as there. He has JUST come in: upright on both feet, a few steps inside the room, turned toward VALENTINA, hands free. VALENTINA stays in the same spot, upright, holding a small folded note in both hands. Nobody else is in the picture. Nothing else in the room is added, removed or moved. Anyone in the picture — the living and the dead alike — is clothed, and lit only by the lights already there: nothing glows from within. Nobody smiles. One photograph of one instant — never panels or a before-and-after. No text anywhere.";

test("the switch: ACTED_RETURN_STATE on unless off", () => {
  assert.equal(returnStateOn({}), true);
  assert.equal(returnStateOn({ ACTED_RETURN_STATE: "on" }), true);
  assert.equal(returnStateOn({ ACTED_RETURN_STATE: "off" }), false);
  assert.equal(returnStateOn({ ACTED_RETURN_STATE: " OFF " }), false);
});

test("the twelfth film: gone at shot 10 (the bed found empty) for the shots after it — nowhere before; the reveal's own words put her back", () => {
  assert.equal(TWELFTH.length, 13);
  for (const to of [10, 11]) assert.deepEqual(gone12(to), { at: 9, words: TWELFTH[9].visual, bed: true, why: "bed" }, `to ${to}`);
  for (const to of [1, 2, 3, 4, 5, 6, 7, 8, 9]) assert.equal(gone12(to), null, `to ${to}`);
  // shot 13 — "…where THE OLD PATIENT IN BED NINE stands pressed into the shadow": in view again (the reveal never asks)
  assert.equal(gone12(12), null);
  // shot 11's insert — "…under the pillow of bed nine, nothing else on the sheet" — neither puts her back nor empties a bed
  assert.equal(inView(TWELFTH[10].visual), false);
  assert.equal(RETURN_EMPTY_BED.test(TWELFTH[10].visual), false);
  // the solo stretch as the engine reads it: shots 10–11, VALENTINA alone, the place's picture of the two drawn from shot 1
  const run = soloRunOf({ pair: PAIR, places: TWELFTH.map((s) => s.where), leads: [], solos: TWELFTH.map((s) => s.solo), empty: TWELFTH.map((s) => s.beat === "insert"), whole: {}, visuals: TWELFTH.map((s) => s.visual) }).run;
  assert.deepEqual(run && { from: run.from, to: run.to, who: run.who, other: run.other, master: run.master }, { from: 9, to: 10, who: "VALENTINA", other: "JAMAL", master: 0 });
  // (shot 12 is the arrival: the first after the stretch, in its place)
  assert.ok(run && 11 === run.to + 1 && TWELFTH[11].where === run.place);
});

test("the eleventh film: its arrival's place was first drawn at the arrival itself — nothing to come back to, never gone", () => {
  const run = soloRunOf({ pair: PAIR, places: ELEVENTH.map((s) => s.where), leads: [], solos: ELEVENTH.map((s) => s.solo), empty: ELEVENTH.map((s) => s.beat === "insert"), whole: {}, visuals: ELEVENTH.map((s) => s.visual) }).run;
  assert.ok(run && run.master === 9 && run.to + 1 === 9);
  assert.equal(figureGoneSince({ visuals: ELEVENTH.map((s) => s.visual), places: ELEVENTH.map((s) => s.where), figure: FIG, from: run!.master, to: 9, names: PAIR, inView }), null);
});

test("the skeptic's eleven ordinary lines — the patient STAYS in bed — are never 'gone' (ten of them were, with the first reader)", () => {
  for (const line of [
    "Valentina steps to bed nine and checks the old patient's pulse.",
    "The old patient in bed nine slowly turns her head toward the door.",
    "The old patient in bed nine lies rigid, her eyes moving to follow Jamal.",
    "The old patient in bed nine lies rigid, staring into the empty corner.",
    "Valentina sets an empty water cup on the tray beside bed nine.",
    "Valentina calls softly to the old patient in bed nine, but nobody answers.",
    "Jamal sits on the end of the bed, his hands empty, watching the old patient.",
    "Jamal leans over bed nine to fix the old patient's drip.",
    "Valentina reaches toward the old patient in bed nine, then stops.",
    "The monitor beside bed nine has gone quiet; the old patient lies still.",
    "Jamal walks to the old patient's bed and adjusts the pillow under her head.",
  ]) assert.equal(backAfter(line), null, line);
});

test("…nor another empty thing, another bed, or somebody else leaving", () => {
  for (const line of [
    "Valentina glances at the empty chair by the window.",
    "Valentina glances at the empty bed next to the old patient's.",
    "The other bed is empty, but the old patient in bed nine lies rigid.",
    "The old patient watches Jamal leave the room.",
    "Jamal leaves the room while the old patient in bed nine sleeps.",
    "The old patient in bed nine lies still, her eyes gone glassy.",
  ]) assert.equal(backAfter(line), null, line);
  assert.ok(RETURN_OTHER_BED.test("the empty bed next to hers") && RETURN_OTHER_BED.test("another empty bed") && !RETURN_OTHER_BED.test("bed nine"));
});

test("an empty bed said as such, or the figure leaving: gone — and the bed is empty", () => {
  for (const [line, why] of [
    ["Valentina finds bed nine empty, the sheets thrown back.", "bed"],
    ["Valentina pulls back the curtain: the bed is empty.", "bed"],
    ["The bed's empty and the blanket lies on the floor.", "bed"],
    ["Valentina stares at the empty bed.", "bed"],
    ["The old patient in bed nine climbs slowly out of bed and shuffles toward the corner.", "leaves"],
    ["Jamal turns back to the bed, but the old patient in bed nine is gone.", "leaves"],
    ["Valentina sees the old patient climb out of bed.", "leaves"],
  ] as Array<[string, "bed" | "leaves"]>) {
    const g = backAfter(line);
    assert.ok(g, line);
    assert.deepEqual({ at: g.at, bed: g.bed, why: g.why }, { at: 1, bed: true, why }, line);
  }
  // the reader of leaving, by itself: the figure is the one who leaves — named before the verb, nobody of the two between
  assert.equal(figureLeavesIn("The old patient in bed nine is gone.", FIG, PAIR), true);
  assert.equal(figureLeavesIn("The old patient in bed nine has gone quiet.", FIG, PAIR), false);
  assert.equal(figureLeavesIn("The old patient watches Jamal leave the room.", FIG, PAIR), false);
  assert.equal(figureLeavesIn("Valentina leaves the room.", FIG, PAIR), false);
  assert.ok(RETURN_LEAVES.test("vanishes") && RETURN_LEAVES.test("climbs slowly out of bed") && !RETURN_LEAVES.test("has gone quiet"));
});

test("what happens between: a corridor keeps it gone; her back in view — the shot that comes back too — and it is not", () => {
  // the corridor shot between the gone shot and the return is another place: skipped, never a stop
  assert.equal(backAfter("Valentina finds bed nine empty, the sheets thrown back.")?.at, 1);
  // the return shot's OWN words put her back in her bed: not gone
  assert.equal(backAfter("Valentina finds bed nine empty, the sheets thrown back.", "Valentina and Jamal rush back in: the old patient in bed nine lies in her bed again, staring."), null);
  // …and a shot in the room after it that shows her again
  assert.equal(figureGoneSince({
    visuals: ["The old patient in bed nine lies rigid.", "Valentina finds bed nine empty, the sheets thrown back.", "The old patient in bed nine lies in her bed again, staring at Valentina.", "They run down the corridor.", "Valentina and Jamal step back into room nine."],
    places: ["room nine", "room nine", "room nine", "corridor", "room nine"], figure: FIG, from: 0, to: 4, names: PAIR, inView,
  }), null);
  // nothing to read: no figure, a place drawn from nothing, a "return" that is the place's own first shot
  assert.equal(figureGoneSince({ visuals: ["a", "Valentina finds bed nine empty."], places: ["r", "r"], figure: "", from: 0, to: 1 }), null);
  assert.equal(figureGoneSince({ visuals: ["a", "Valentina finds bed nine empty."], places: ["r", "r"], figure: FIG, from: -1, to: 1 }), null);
  assert.equal(figureGoneSince({ visuals: ["Valentina finds bed nine empty."], places: ["r"], figure: FIG, from: 0, to: 0 }), null);
});

test("the pixel gate: drawn only when the words say gone, the last-seen picture reads WITHOUT them and the place's own WITH them", () => {
  const vals = [true, false, null, undefined];
  for (const gone of [true, false]) for (const last of vals) for (const master of vals) {
    assert.equal(returnStateFire({ gone, last, master }), gone && last === false && master === true, JSON.stringify({ gone, last, master }));
  }
});

test("the keep rule: both plainly seen and the figure plainly not — a read that could not be made keeps nothing", () => {
  assert.equal(returnStateKeep({ both: true, figure: false }), true);
  for (const r of [{ both: true, figure: null }, { both: true, figure: true }, { both: null, figure: false }, { both: false, figure: false }, null, undefined]) assert.equal(returnStateKeep(r), false, JSON.stringify(r));
});

test("the figure, named only by its look — the test draw's own words; a look that does not open on a person names nobody", () => {
  assert.equal(figureByLook(LOOK), "the elderly woman in the hospital gown");
  assert.equal(figureByLook("a pale man in a long black raincoat, dripping"), "the pale man in the long black raincoat");
  assert.equal(figureByLook("a little girl, barefoot"), "the little girl");
  assert.equal(figureByLook("thin and silver-haired, lying rigid in a hospital gown"), "");
  assert.equal(figureByLook(""), "");
  assert.equal(figureByLook(undefined), "");
});

test("the arrival's picture: the test draw's ask b — the stretch's picture, the other one added from the place's picture", () => {
  const b = returnStatePicture({ from: "stretch", bed: true, stayer: "VALENTINA", arriver: "JAMAL", arriverSide: "left", arriverSex: "m", arrives: true, holds: "note", horror: true });
  // word for word but the thing, which the engine names by its insert's key word (and hands its picture over beside it)
  assert.equal(b, ASK_B.replace("holding a small folded note in both hands", "holding the note in both hands"));
  assert.ok(b.length <= 1400);
  assert.ok(b.includes(RETURN_REAL) && !b.includes(FIG) && !/patient/i.test(b));
  // not said empty: nothing of the bed; nobody come in by its words: its moment; a woman, a side not known, no horror
  const quiet = returnStatePicture({ from: "stretch", bed: false, stayer: "JAMAL", arriver: "VALENTINA", arriverSide: "", arriverSex: "f", arrives: false, moment: "Valentina and Jamal stare at the note together", horror: false });
  assert.ok(!quiet.includes("The bed stays EMPTY") && !quiet.includes(RETURN_BED_EMPTY));
  assert.ok(quiet.includes("Add VALENTINA to it: the woman in the SECOND image — the same face, skin, hair and the same clothes as there."));
  assert.ok(quiet.includes("At this moment: Valentina and Jamal stare at the note together.") && !quiet.includes("JUST come in"));
  assert.ok(!quiet.includes("Nobody smiles.") && quiet.endsWith("One photograph of one instant — never panels or a before-and-after. No text anywhere."));
  // what the place's words keep, said
  assert.ok(returnStatePicture({ from: "stretch", bed: true, stayer: "VALENTINA", arriver: "JAMAL", arrives: true, kept: "The window stays shut.", horror: true }).includes("Already so, and kept exactly so: The window stays shut."));
  // not enough to ask it
  assert.equal(returnStatePicture({ from: "stretch", bed: true, arriver: "JAMAL" }), "");
  assert.equal(returnStatePicture({ from: "stretch", bed: true, stayer: "VALENTINA" }), "");
});

test("the return's picture: the test draw's ask a — the place's picture edited, the figure named only by its look", () => {
  const sides = [{ name: "VALENTINA", side: "right" }, { name: "JAMAL", side: "left" }];
  const a = returnStatePicture({ from: "place", bed: true, sides, gone: figureByLook(LOOK), horror: true });
  // word for word but the arrival (a return from another place has nobody arriving; an arrival is drawn from the stretch — b)
  const arrival = " JAMAL has JUST come in: upright on both feet, a few steps inside the room, clear of the door, turned toward VALENTINA, hands free and away from the door's handle. VALENTINA stays in the same spot as in this picture, upright, holding a small folded note in both hands.";
  assert.ok(ASK_A.includes(arrival));
  assert.equal(a, ASK_A.replace(arrival, ""));
  assert.ok(!a.includes(FIG) && !/whoever else/i.test(a) && !/patient/i.test(a));
  // its moment; no bed; no sides read
  const m = returnStatePicture({ from: "place", bed: false, sides: [{ name: "VALENTINA", side: "" }, { name: "JAMAL", side: "left" }], gone: "the pale man in the long black raincoat", moment: "Valentina and Jamal step back into the kitchen", horror: true });
  assert.ok(m.includes("WHAT THE STORY HAS CHANGED HERE SINCE THIS PICTURE: The pale man in the long black raincoat is not in the room. At this moment: Valentina and Jamal step back into the kitchen."));
  assert.ok(!m.includes(RETURN_BED_EMPTY) && !m.includes("each stays on that side"));
  // nobody to name: nothing asked
  assert.equal(returnStatePicture({ from: "place", bed: true, sides, gone: "" }), "");
});

test("what the first shot back decided: one line for the log and the shot's record", () => {
  assert.equal(returnStateSaid({ at: 9, last: true }), "gone since shot 10 by its words - not drawn: the film last showed the place WITH them");
  assert.equal(returnStateSaid({ at: 9 }), "gone since shot 10 by its words - not drawn: no picture of how the film last showed the place");
  assert.equal(returnStateSaid({ at: 9, last: null }), "gone since shot 10 by its words - not drawn: the picture the film last showed could not be read");
  assert.equal(returnStateSaid({ at: 9, last: false, master: false }), "gone since shot 10 by its words - not drawn: the place's own picture does not show them");
  assert.equal(returnStateSaid({ at: 9, last: false, master: null }), "gone since shot 10 by its words - not drawn: the place's own picture could not be read for them");
  assert.equal(returnStateSaid({ at: 9, last: false, master: true, from: "place", noLook: true }), "gone since shot 10 by its words - not drawn: no look to name them by");
  assert.equal(returnStateSaid({ at: 9, last: false, master: true, from: "stretch", tries: [{ came: true, read: { both: false, figure: false } }, { came: true, read: { both: true, figure: false } }] }), "gone since shot 10 by its words - drawn from the stretch's picture, the other added: try 2 KEPT (both seen, them not)");
  const lost = returnStateSaid({ at: 9, last: false, master: true, from: "place", tries: [{ came: false, read: null }, { came: true, read: { both: true, figure: true } }] });
  assert.equal(lost, "gone since shot 10 by its words - drawn from the place's picture, NOT kept (try 1: no picture; try 2: both YES, them YES) - the place's own picture, as before");
  assert.ok(lost.length <= 200);
});

test("the engine: the figure, the pictures kept by place and read back after a restart, and the helpers that are all '' when off", () => {
  assert.ok(ENG.includes("import { RETURN_BED_EMPTY, figureByLook, returnStateFire, returnStateKeep, returnStateOn, returnStatePicture, returnStateSaid } from \"./acted-picture\";"));
  assert.ok(ENG.includes("import { figureGoneSince, figureNamedIn } from \"./acted-staging\";"));
  assert.ok(ENG.includes("import { arrivesIn } from \"./acted-grammar\";"));
  assert.equal(count(ENG, "returnStateOn()"), 1);
  assert.ok(ENG.includes("  const returnOn = returnStateOn();\n"));
  // read back only with the switch on, a picture still on our disk (or none — kept as an empty url), drawn at a shot already made or the one about to be
  assert.ok(ENG.includes("  if (returnOn && jobId) {\n    try { const r = JSON.parse((await keptOnJob(\"ckReturnState\")) ?? \"null\");"));
  assert.ok(ENG.includes("if (v && typeof v.url === \"string\" && (!v.url || onDisk(v.url)) && typeof v.at === \"number\" && v.at <= clips.length) returnPics[k] = { url: v.url, at: v.at, bed: v.bed === true };"));
  // the figure as whoSeen is asked of it — the held sighting's form: its name, and its look
  assert.ok(ENG.includes("const returnFigure = threat?.name || (threatEntry ? lineName(threatEntry) : \"\");"));
  assert.ok(ENG.includes("const returnAsk = returnFigure ? `${returnFigure}${returnLook ? ` (${returnLook})` : \"\"}` : \"\";"));
  // the helpers: null / "" with the switch off; only this visit's, drawn at shot i or before it, and kept (a url)
  assert.ok(ENG.includes("    if (!returnOn || i < 0 || i >= scenesArr.length) return null;\n    const r = returnPics[locKeyAt(i)];\n    return r && r.url && r.at <= i && r.at >= arrivedAt(i) ? r : null;"));
  assert.ok(ENG.includes("const returnPicAt = (i: number): string => returnKept(i)?.url || \"\";"));
  assert.ok(ENG.includes("const goneNow = (i: number): string => (returnKept(i)?.bed ? RETURN_BED_EMPTY : \"\");"));
  assert.ok(ENG.includes("const returnShownAt = (i: number): string => shownAt(i) || returnPicAt(i);"));
  // (every other line of the stage reads one of these, returnSeed, or the block's own switch)
  const lines = ENG.split("\n").filter((l) => /returnPicAt\(|goneNow\(|returnSeed|returnShownAt|returnKept\(/.test(l) && !/^\s*(?:\/\/|\*)/.test(l));
  assert.ok(lines.length >= 14, String(lines.length));
});

test("the engine: the block — after the firstShown line, its switch first, the arrival or the return; both gates; the draw ladder; kept either way", () => {
  const first = ENG.indexOf("    if (soloName && !runSolo && !threat && firstShown?.url === master?.url) firstShown = null;\n");
  const block = ENG.indexOf("    let returnSeed = \"\";\n    const returnCut = tr === \"location\" && i > 0 && (locFirst.get(locKeyAt(i)) ?? i) !== i;\n", first);
  const guard = ENG.indexOf("    if (returnOn && carryOn && sightOn && !pairMode && !drawn && !castHasCreature && !!returnAsk && !!master?.url && !approvedFrames[i] && !runSolo && !soloName && !lastReveal && (afterRun || returnCut)) {\n", block);
  const end = ENG.indexOf("      if (returnSeed) twoFrame = returnSeed;\n    }\n", guard);
  const afterRun = ENG.indexOf("const afterRun = !!runPlan && !!soloRunPic && i === runPlan.to + 1 && locKeyAt(i) === runPlan.place && !!master?.url;");
  assert.ok(afterRun > 0 && first > afterRun && block > first && guard > block && end > guard, "in order");
  const B = ENG.slice(guard, end);
  // a restart: what the shot decided is never drawn, nor read, again
  assert.ok(B.includes("if (keptBefore && keptBefore.at === i) {"));
  // the words: from the shot the place's picture was drawn from, to this one
  assert.ok(B.includes("figure: returnFigure, from: masterSceneAt(locFirst.get(k) ?? i), to: i, names: [spkA, spkB, ...peopleNames],"));
  assert.ok(B.includes("inView: (v) => { const f = figureIn(v, { speakers: [spkA, spkB], cast: thingCast, names: peopleNames }); return !!f && isTheThing(f.entry, f.who); },"));
  // the pixels: what the viewer last saw (the stretch's picture; else the place's latest still), then the place's own — memoised
  assert.ok(B.includes("const lastSeen = afterRun || stretchLast ? soloRunPic : placeLast[k]?.url || \"\";"));
  assert.ok(B.includes("const last = lastSeen ? (await whoSeen(lastSeen, returnAsk))?.figure ?? null : undefined;"));
  assert.ok(B.includes("const there = last === false ? (await whoSeen(master.url, returnAsk))?.figure ?? null : undefined;"));
  assert.ok(B.includes("const fire = returnStateFire({ gone: true, last, master: there }) && (from === \"stretch\" || !!byLook);"));
  assert.equal(count(B, "await whoSeen("), 3, "last seen, the place's own, and each draw");
  // the base: an arrival → the stretch's picture, the place's as image 2; a return → the place's picture (never a literal master input)
  assert.ok(B.includes("const images = from === \"stretch\" ? [abs(soloRunPic)!, abs(master.url)!] : [abs(master.url)!];"));
  assert.ok(!ENG.includes("image_input: [abs(master.url)"));
  // the thing an insert showed rides along with the deed's own words for it
  assert.ok(B.includes("sameThingNote(thing.head, images.length === 2 ? \"the THIRD image\" : \"the SECOND image\", { reads: againReads })"));
  // the ladder: nano-banana-pro, then Seedream 4.5 — letterbox off, clothed or dropped; at most two tries; kept on the read
  assert.ok(B.includes("for (let attempt = 0; attempt < 2 && !kept && !!ask; attempt++) {"));
  assert.ok(B.includes("[\"google/nano-banana-pro\", { prompt: full, image_input: input, aspect_ratio: aspect, output_format: \"jpg\", resolution: \"2K\" }],"));
  assert.ok(B.includes("[\"bytedance/seedream-4.5\", { prompt: fitStoryPrompt(full), image_input: input, aspect_ratio: aspect, size: \"2K\", max_images: 1 }],"));
  assert.ok(B.includes("try { const made = await removeLetterbox(await persistRemote(await repRun(model, input2, 180_000), \"jpg\")); pic = made ? (await clothedOrDropped(made, aspect)) || \"\" : \"\"; }"));
  assert.ok(B.includes("if (pic && returnStateKeep(read)) kept = pic;"));
  // checkpointed either way — an empty url for one not kept
  assert.ok(B.includes("returnPics[k] = { url: kept, at: i, bed: gone.bed };\n            await ckpt({ ckReturnState: JSON.stringify(returnPics) });\n            returnSeed = kept;"));
  // logged, and noted on the shot
  assert.ok(B.includes("lookNote(i, \"state\", said);"));
  assert.equal(count(B, "lookNote(i, \"state\""), 2);
  assert.ok(B.includes("console.log(`[testmovie] shot ${i + 1}: back in \"${k.slice(0, 40)}\" — ${returnFigure}: ${said}"));
});

test("the engine: the seed — the first shot back starts from it, just before the seed branches", () => {
  const solo = ENG.indexOf("    if (!seedAbs && soloName && master?.url && tr !== \"location\") { seedAbs = abs(prevFrameUrl) || abs(master.url); sinceAnchor++; }\n");
  const seed = ENG.indexOf("    if (!seedAbs && returnSeed) { seedAbs = abs(returnSeed); sinceAnchor = 0; if (i > 0) softSeams.add(i); }\n", solo);
  const branches = ENG.indexOf("    if (!seedAbs && master?.url) {\n", seed);
  assert.ok(solo > 0 && seed > solo && branches > seed);
  assert.equal(count(ENG, "if (!seedAbs && returnSeed)"), 1);
  // (the location branch, as it was: a return with nothing changed starts from the place's own picture)
  assert.ok(ENG.includes("if (tr === \"location\") {\n        seedAbs = abs(master.url); sinceAnchor = 0; if (i > 0) softSeams.add(i);"));
});

test("the engine: the place's words say the bed is empty; the reveal is never told the figure is already there", () => {
  assert.ok(ENG.includes("    const placeNow = [stateNow(placeBefore), goneNow(i)].filter(Boolean).join(\" \");\n"));
  assert.equal(count(ENG, "const placeNow = "), 1);
  // off: goneNow is "" — the words exactly as stateNow says them, whatever they are
  for (const s of ["", "The door stands open.", "The tent door is zipped shut. The duffel bag stays wedged against it."]) assert.equal([s, ""].filter(Boolean).join(" "), s);
  // (…on: said after what the place's openings say)
  assert.equal(["The door stands open.", RETURN_BED_EMPTY].filter(Boolean).join(" "), `The door stands open. ${RETURN_BED_EMPTY}`);
  assert.ok(ENG.includes("const away = shownAt(i) ? thingFarAt(i) : placeFirst !== i && thingInMaster(placeFirst, false) && !returnPicAt(i);"));
  // off: `x && !""` is x
  for (const x of [true, false]) assert.equal(x && !"", x);
});

test("the engine: every fallback in the visit that handed back the place's first picture hands back the place as the story left it", () => {
  // (a) a cut-in — the pinned lines word for word, `shownAt` in the beat's block also giving that picture
  const beat = ENG.indexOf("    if (beat && beat !== \"hold\" && master?.url) {\n");
  const shadow = ENG.indexOf("      const shownAt = returnShownAt;\n", beat);
  const placePic = ENG.indexOf("      const placePic = abs(runSolo ? soloRunPic : placeLeft(i) || shownAt(i) || master.url)!;\n", shadow);
  assert.ok(beat > 0 && shadow > beat && placePic > shadow);
  assert.equal(count(ENG.slice(beat, shadow), "shownAt("), 0, "nothing reads shownAt in the block before it");
  // …and a sighting drawn with no newer still of the two in the visit — the pinned base line word for word, after its own shadow
  const sightDraw = ENG.indexOf("        if (aheadKept) pic = sightBehind[i].url;\n        if (!pic) {\n");
  const sightShadow = ENG.indexOf("          const shownAt = returnShownAt;\n", sightDraw);
  const sightBase = ENG.indexOf("          const base = abs(placeLeft(i) || shownAt(i) || master.url);\n", sightShadow);
  assert.ok(sightDraw > 0 && sightShadow > sightDraw && sightBase > sightShadow && sightBase - sightShadow < 300);
  assert.equal(count(ENG, "const shownAt = returnShownAt;"), 2);
  // …and the first shot back being one hands that picture on
  assert.ok(ENG.includes("      if (pic && tr === \"location\") twoFrame = runSolo ? soloRunPic : master.url;\n      // (ROUND 15 · S4 — ACTED_RETURN_STATE: …the place as the story left it, when the first shot back drew one. Off: as above.)\n      if (pic && tr === \"location\" && !runSolo && returnPicAt(i)) twoFrame = returnPicAt(i);\n"));
  // (b) a spoken shot's start frame that lost a face
  assert.ok(ENG.includes("        if (!fell) { seedAbs = abs(master.url)!; fell = \"the place's own picture of the two\"; }\n"));
  assert.ok(ENG.includes("if (fell === \"the place's own picture of the two\" && returnPicAt(i)) { seedAbs = abs(returnPicAt(i))!; fell = \"the place's picture as the story left it\"; lookNote(i, \"stateBack\","));
  // (c) a spoken shot's last frame that lost a face (the hand-on read) — beside its pinned lines
  assert.ok(ENG.includes("if (twoFrame === master.url && returnPicAt(i)) { twoFrame = returnPicAt(i); lookNote(i, \"stateBack\", \"lost a face - the place as the story left it is handed on\");"));
  // (d) a wordless shot's or a sighting's last frame that lost one of the two
  assert.ok(ENG.includes("    if ((twoLost || sightedAhead) && master?.url && prevFrameUrl === master.url && returnPicAt(i)) { prevFrameUrl = returnPicAt(i); if (twoFrame === master.url) twoFrame = prevFrameUrl;"));
  const older = ENG.indexOf("if (!both) { twoLost = true; prevFrameUrl = (carryOn && i + 1 < scenesArr.length ? placeLeft(i + 1) || shownAt(i + 1) : \"\") || master.url; }\n    }\n");
  const wordless = ENG.indexOf("    if ((twoLost || sightedAhead) && master?.url", older);
  const handOn = ENG.indexOf("    if (handOnSeenOn() && (photoCuts || carryOn)", wordless);
  assert.ok(older > 0 && wordless > older && handOn > wordless, "after the older reads, before the hand-on read");
  // (e) a restart after a shot that lost a face
  assert.ok(ENG.includes("        twoFrame = master.url;\n        console.log(`[testmovie] shot ${i + 1}: picked up after a restart"));
  assert.ok(ENG.includes("        if (returnPicAt(i)) { twoFrame = returnPicAt(i); console.log("));
  // (f) the reveal from behind with no still of the visit read with both
  assert.ok(ENG.includes("      if (towardOn && towardBase === abs(master.url) && returnPicAt(i)) {\n        towardBase = abs(returnPicAt(i))!;\n        if (backsOn) baseNote += \" - in its place, the place as the story left it\";"));
  // every one says so on the log
  assert.ok(count(ENG, "(ACTED_RETURN_STATE)`); }") >= 3);
});
