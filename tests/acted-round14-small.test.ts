/* ROUND 14 · S4 — SMALL THINGS. The eleventh film, "The Woman Who Wouldn't Blink", 2026-12-05.
 *
 * P7 · ACTED_SOLO_WEAR — the stretch alone is told its clothes. VALENTINA alone in room nine (shots 6 and 8, scratchpad
 *   eleventh-film/seeds/seed06.jpg) is in her lilac scrubs with the dark cardigan gone; the room's own picture (seed10.jpg) has it
 *   on. The stretch's picture — an edit of the room's picture of the two, the other one taken out — said her clothes only as "in
 *   exactly the same clothes and hair", and its three looks (one person, it is them, the same room) never asked about them. Its
 *   notes now carry the film's wardrobe line in the sentence a cut-in gets, and the picture is looked at as a cut-in is (the top
 *   look, topHeld — beside the room's own picture), drawn ONCE more on a NO, the second kept only when the look passes it; the
 *   stretch is never lost over its clothes.
 * P8 · ACTED_THIN_BARS — the wiring. Both place pictures came back with 22–24 px of PURE black along the top and the bottom
 *   (1.4–1.6 % each, under what letterboxCrop takes), and everything grown from them carried a bar the other shots did not have.
 *   The rule itself is letterbox.ts → thinBarsCrop (tests/letterbox-thin.test.ts); here: removeLetterbox asks a second, pure-black
 *   pass ONLY where the first rule found nothing to cut, cuts and scales back as the first branch does, and else goes on to the
 *   band rule exactly as before.
 * Pure pieces by their values, word for word; the engine by its source text. Nothing is read, drawn or filmed here. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { faceHeld, sameTopAsk, soloRunPicture, soloWearOn, soloWearSaid, soloWears, wearsExactly } from "../app/lib/acted-grammar.ts";
import { shotLookWith } from "../app/lib/acted-picture.ts";
import { THIN_BARS_LIMIT, letterboxCrop, parseCropdetect, thinBarsCrop, thinBarsOn } from "../app/lib/letterbox.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ENG = fs.readFileSync(path.join(root, "app", "lib", "film-dialogue.server.ts"), "utf8").replace(/\r\n/g, "\n");
const count = (hay: string, needle: string): number => hay.split(needle).length - 1;

/* ═════ P7 · ACTED_SOLO_WEAR ═════ */

/** what the eleventh film's wardrobe line would say of her (the room's own picture: lilac scrubs, a dark open cardigan) */
const WORN = "lilac scrubs under a dark open cardigan, white sneakers";

test("P7 · the switch: ACTED_SOLO_WEAR on unless off", () => {
  assert.equal(soloWearOn({}), true);
  assert.equal(soloWearOn({ ACTED_SOLO_WEAR: "on" }), true);
  assert.equal(soloWearOn({ ACTED_SOLO_WEAR: "off" }), false);
  assert.equal(soloWearOn({ ACTED_SOLO_WEAR: " OFF " }), false);
});

test("P7 · what the stretch's picture is told she wears: the cut-in's own sentence, word for word — its last sentence only where a calm head rides along", () => {
  // the calm head is the second picture: exactly what a single is told (wearsExactly — tests/acted-hold.test.ts pins it)
  assert.equal(soloWears("VALENTINA", WORN), wearsExactly("VALENTINA", WORN));
  assert.equal(soloWears("VALENTINA", WORN, true), "VALENTINA is wearing exactly this: lilac scrubs under a dark open cardigan, white sneakers — the same garments, in the same colour, as VALENTINA wears in reference image 1; never a different top, never another colour. Reference image 2 gives VALENTINA's FACE only — never its clothes.");
  // no calm head: there is no reference image 2 — nothing is said of one
  assert.equal(soloWears("VALENTINA", WORN, false), "VALENTINA is wearing exactly this: lilac scrubs under a dark open cardigan, white sneakers — the same garments, in the same colour, as VALENTINA wears in reference image 1; never a different top, never another colour.");
  // a film with no wardrobe line (its outfits kept as the photos have them): what the room's picture shows
  assert.equal(soloWears("VALENTINA", "", false), "VALENTINA is wearing exactly what VALENTINA wears in reference image 1: the same garments in the same colour; never a different top, never another colour.");
  assert.equal(soloWears("VALENTINA", undefined), wearsExactly("VALENTINA", ""));
  for (const said of [soloWears("VALENTINA", WORN, false), soloWears("VALENTINA", "", false)]) assert.ok(!said.includes("Reference image 2") && said.endsWith("never another colour."), said);
  // it is a still's ask (an image editor): "never" may be said there — and reference image 1 IS the room's picture in the stretch's ask
  assert.ok(soloRunPicture({ name: "VALENTINA", absent: "JAMAL" }).startsWith("Reference image 1 is a frame of a film, with two people in it."));
});

test("P7 · in the stretch's ask: the wardrobe line rides in its notes, before the room's last sentence — without it the ask as it was, byte for byte", () => {
  const held = faceHeld("VALENTINA", "long dark wavy hair, worn loose");
  const first = "Valentina pushes the door wider and steps up to the bed in bed nine, its sheets thrown back and empty.";
  const base = { name: "VALENTINA", absent: "JAMAL", side: "right" as const, moment: first, faceRef: true, stands: true, faces: "the bed" };
  const was = soloRunPicture({ ...base, notes: [held].filter(Boolean).join(" ") });
  const now = soloRunPicture({ ...base, notes: [soloWears("VALENTINA", WORN, true), held].filter(Boolean).join(" ") });
  // what the eleventh film's stretch was told of her clothes: three words
  assert.ok(was.includes("in exactly the same clothes and hair") && !/cardigan|wearing exactly/.test(was));
  // now: the garment by name, in the cut-in's sentence
  assert.ok(now.includes("VALENTINA is wearing exactly this: lilac scrubs under a dark open cardigan, white sneakers — the same garments, in the same colour, as VALENTINA wears in reference image 1;"));
  assert.equal(now, was.replace(held, `${soloWears("VALENTINA", WORN, true)} ${held}`), "one sentence more, nothing else moved");
  assert.ok(now.endsWith("Photoreal, a real photographed film frame. No caption, no subtitle, no watermark."));
});

test("P7 · what the shot's record says under `wear`: YES; NO and the second kept; NO and the first kept — never neither", () => {
  assert.equal(soloWearSaid(undefined), "YES");
  assert.equal(soloWearSaid(undefined, false), "YES");
  assert.equal(soloWearSaid("/renders/second.jpg", true), "NO - drawn once more: YES");
  assert.equal(soloWearSaid("/renders/second.jpg", false), "NO - drawn once more: NO - the first is kept");
  assert.equal(soloWearSaid("/renders/second.jpg"), "NO - drawn once more: NO - the first is kept");
  assert.equal(soloWearSaid(null), "NO - the second picture did not come (or was not this one, alone): the first is kept");
  assert.equal(soloWearSaid(""), "NO - the second picture did not come (or was not this one, alone): the first is kept");
  for (const said of [soloWearSaid(undefined), soloWearSaid("x", true), soloWearSaid("x", false), soloWearSaid(null)]) assert.ok(said.length <= 200, "a record keeps 200 characters");
  // kept on the shot beside what the other reads said
  assert.deepEqual(shotLookWith({ handOn: "both seen" }, "wear", soloWearSaid("x", true)), { handOn: "both seen", wear: "NO - drawn once more: YES" });
  // the look it goes through is the cut-in's own question, unchanged (tests/acted-hold.test.ts pins its words)
  assert.ok(sameTopAsk({ name: "VALENTINA", side: "" }).startsWith("Image 1 is a close shot of one person from a film. Image 2 is a wider frame of the same scene, and the same person is in it."));
});

/** drawSoloRun, from its first line to the helper after it */
const DRAW = ENG.slice(ENG.indexOf("  const drawSoloRun = async ("), ENG.indexOf("  const soloMasterFor = async ("));
/** the shots' loop */
const LOOP = ENG.slice(ENG.indexOf("for (let i = clips.length; i < treatment.scenes.length; i++) {"));

test("P7 · the engine · drawSoloRun: the wardrobe line said beside the pinned notes; one try where it is the clothes' one redraw; its three looks as they were", () => {
  assert.ok(ENG.includes("import { soloWearOn, soloWearSaid, soloWears } from \"./acted-grammar\";\n"));
  assert.ok(DRAW.length > 500);
  // the tries: two, as before — one where the caller says so
  assert.ok(DRAW.startsWith("  const drawSoloRun = async (run: SoloRun, m: Master, base: string, /** ROUND 14 · S4 — how many tries (ACTED_SOLO_WEAR's ONE redraw for the clothes is one try); unset: two, as before */ tries = 2): Promise<string> => {\n"));
  assert.ok(DRAW.includes("    for (let attempt = 0; attempt < tries; attempt++) {\n"));
  assert.ok(DRAW.includes("attempt >= tries - 1 ? (alone && theirs ? \" — KEPT (the last try): LOOK at the room in these shots\" : \"\") : \" — drawn again\"}`);"));
  // the sentence: only with the switch on and where a cut-in is told its clothes (the film holds its outfits); the calm head decides its tail
  const said = DRAW.indexOf("    const soloWear = soloWearOn() && holdOn ? soloWears(run.who, wornBy[nameKey(run.who)], !!head) : \"\";\n");
  const ask = DRAW.indexOf("    const prompt = soloRunPicture({\n", said);
  // the notes line as it was, and beside it — later in the same object, so it is what the ask gets — the notes with the clothes first
  const notes = DRAW.indexOf("      face: heldFace(run.who, feelingOf({ feel: first?.feel, tone: first?.tone })), notes: [faceHeld(run.who, hairBy[nameKey(run.who)]), madeOf].filter(Boolean).join(\" \"),\n      gone: own.gone, stands: own.stands,\n", ask);
  const more = DRAW.indexOf("      ...(soloWear ? { notes: [soloWear, faceHeld(run.who, hairBy[nameKey(run.who)]), madeOf].filter(Boolean).join(\" \") } : {}),\n    });\n", notes);
  assert.ok(said > 0 && ask > said && notes > ask && more > notes, "in order");
  assert.ok(DRAW.includes("    if (soloWear) console.log(`[testmovie] the SOLO stretch's picture — told what ${run.who} wears: "), "logged in one line");
  // off: soloWear is "" — the spread adds nothing, nothing is logged, and the ask is the one before
  assert.equal(count(DRAW, "soloWearOn()"), 1);
  assert.equal(count(DRAW, "soloWear ?"), 1);
  // the three looks, the keep and the break, as they were (tests/acted-fourth-review.test.ts pins the looks)
  assert.ok(DRAW.includes("      const alone = !/^\\s*no\\b/i.test(await lookAt(abs(pic), oneFigureAsk));\n      const theirs = alone && photo ? await characterIsIn(abs(pic), photo) : alone;\n      const room = alone && theirs ? lookSaysYes(await lookTwo(abs(pic), base, sameRoomAsk)) : false;\n"));
  assert.ok(DRAW.includes("      if (alone && theirs) kept = pic;\n      if (alone && theirs && room) break;\n    }\n    return kept;\n  };\n"));
});

test("P7 · the engine · the look: the picture this shot drew goes through topHeld — one redraw, the second kept only when the look passes it, the first in every other case", () => {
  // where it was drawn from is remembered only by the shot that drew it — and only with the switch on
  const flag = LOOP.indexOf("    let soloDrawnFrom = \"\";\n    if (runPlan && inSoloRun(i) && master?.url) {\n      if (!soloRunPic && i === runPlan.from) {\n        if (soloWearOn() && holdOn) soloDrawnFrom = abs(placeLeft(i) || shownAt(i) || master.url) || \"\";\n");
  // the pinned draw and its checkpoint, as they were (tests/acted-continuity.test.ts, acted-fourth-review.test.ts)
  const draw = LOOP.indexOf("        soloRunPic = await drawSoloRun(runPlan, master, abs(placeLeft(i) || shownAt(i) || master.url)!);\n", flag);
  const ck = LOOP.indexOf("        await ckpt({ ckSoloRun: JSON.stringify({ url: soloRunPic, who: runPlan.who, from: runPlan.from }) });\n", draw);
  // the look stands straight after topHeld — the shot's own helper, defined after the stretch's picture is drawn
  const top = LOOP.indexOf("    const topHeld = async (pic: string, who: string, what: string, again: () => Promise<string | null>): Promise<string> => {\n", ck);
  const topEnd = LOOP.indexOf("      return ok ? next : \"\";\n    };\n", top);
  const gate = LOOP.indexOf("    if (soloDrawnFrom && soloRunPic && runPlan && runSolo && soloWearOn() && holdOn && master?.url) {\n", topEnd);
  const look = LOOP.indexOf("      const worn = await topHeld(firstPic, runPlan.who, \"SOLO stretch's picture\", async () => { again = (await drawSoloRun(runPlan, master, soloDrawnFrom, 1)) || null; return again; });\n", gate);
  const keep = LOOP.indexOf("      const secondKept = !!again && worn === again;\n      if (secondKept && again) {\n        soloRunPic = again;\n", look);
  const frame = LOOP.indexOf("        if (twoFrame === firstPic) twoFrame = soloRunPic;\n        await ckpt({ ckSoloRun: JSON.stringify({ url: soloRunPic, who: runPlan.who, from: runPlan.from }) });\n      }\n", keep);
  const noted = LOOP.indexOf("      const wearSaid = soloWearSaid(again, secondKept);\n      lookNote(i, \"wear\", wearSaid);\n      console.log(`[testmovie] shot ${i + 1}: the SOLO stretch's picture, looked at for what ${runPlan.who} wears beside the room's own picture — ${wearSaid}", frame);
  const seed = LOOP.indexOf("    if (!seedAbs && runSolo) { seedAbs = (i > (runPlan?.from ?? i) ? abs(prevFrameUrl) : undefined) || abs(soloRunPic); sinceAnchor = 0; }", noted);
  assert.ok(flag > 0 && draw > flag && ck > draw && top > ck && topEnd > top && gate > topEnd && look > gate && keep > look && frame > keep && noted > frame && seed > noted, "in order — and before the stretch's picture becomes the shot's seed");
  // nothing but comment stands between topHeld and the look
  const gap = LOOP.slice(topEnd + "      return ok ? next : \"\";\n    };\n".length, gate);
  assert.ok(gap.split("\n").filter(Boolean).every((l) => l.startsWith("    //")), gap);
  // topHeld itself as it was — its ask the cut-in's own (tests/acted-hold.test.ts pins the line)
  assert.ok(LOOP.slice(top, topEnd).includes("      const ask = sameTopAsk({ name: who, side: sideFor(who) });\n      if (readsOn) return cutInHeld(pic, who, what, again, place, ask);\n"));
  // one look, one redraw of one try, one record — nowhere else
  assert.equal(count(ENG, "await drawSoloRun("), 2, "the stretch's draw, and the clothes' one redraw");
  assert.equal(count(ENG, "soloDrawnFrom, 1)"), 1);
  assert.equal(count(ENG, "lookNote(i, \"wear\","), 2, "the look's own note — and, since the repair, the note of a second picture not taken for its ROOM (below)");
  assert.equal(count(ENG, "\"SOLO stretch's picture\""), 1);
  // the picture is never dropped for this look: the only thing done to it is taking the second
  const block = LOOP.slice(gate, seed);
  assert.equal(count(block.slice(0, block.indexOf("    // A CUT-IN IS THAT ACTOR")), "soloRunPic = "), 1);
  // the switch off: no sentence, no remembered base, no look — three gates, each opened by the switch itself
  assert.equal(count(ENG, "soloWearOn()"), 3);
});

/* ═════ P7 · THE REPAIR (the whole round read as one program) — the clothes' one redraw never trades the ROOM away ═════
 * drawSoloRun keeps a picture that is one person and is them even where its same-room look said NO — "KEPT (the last try)" —
 * and with one try the only try is the last: the clothes' redraw, in another room with the right top, passed the top look and
 * became the stretch's picture in place of a first whose room had passed. Shots 6–9 of a film like the eleventh would have been
 * filmed in a room that is not room nine, and shot 10 cut back to the real one. */

test("P7 · the repair · the record: a second picture not taken for its ROOM says so — never 'did not come', never over a picture that was kept", () => {
  const LOST = "NO - drawn once more: not in the place's room, not taken - the first is kept";
  // what drawSoloRun hands back for it is "" (null to the look): the record of the room, in place of "did not come"
  assert.equal(soloWearSaid(null, false, true), LOST);
  assert.equal(soloWearSaid("", false, true), LOST);
  assert.ok(LOST.length <= 200 && LOST.endsWith("the first is kept"));
  // never said of a look that asked for no second picture, nor of a second that IS the stretch's
  assert.equal(soloWearSaid(undefined, false, true), "YES");
  assert.equal(soloWearSaid("/renders/second.jpg", true, true), "NO - drawn once more: YES");
  // not said: every answer as before (the rows of the test above)
  assert.equal(soloWearSaid(null, false, false), "NO - the second picture did not come (or was not this one, alone): the first is kept");
  assert.equal(soloWearSaid(null, false), soloWearSaid(null));
  assert.deepEqual(shotLookWith({ wear: soloWearSaid(null) }, "wear", soloWearSaid(null, false, true)), { wear: LOST }, "said again, it replaces what the look's own line said");
});

/** (the loop of drawSoloRun as a model of its own lines: what one try keeps — `has`: the stretch already has its picture) */
const keptBy = (o: { alone: boolean; theirs: boolean; room: boolean; has: boolean }): "kept" | "not kept" => (o.alone && o.theirs && !o.room && o.has ? "not kept" : o.alone && o.theirs ? "kept" : "not kept");

test("P7 · the repair · the engine: a redraw whose room look said NO is not kept while the stretch HAS its picture — the stretch's own draw keeps its last try as before", () => {
  // the rule, by its cases: the clothes' redraw (the stretch has its picture) in another room is dropped; the stretch's own last try is kept
  assert.equal(keptBy({ alone: true, theirs: true, room: false, has: true }), "not kept", "the clothes' redraw in another room");
  assert.equal(keptBy({ alone: true, theirs: true, room: true, has: true }), "kept", "the clothes' redraw in the same room: on to the top look");
  assert.equal(keptBy({ alone: true, theirs: true, room: false, has: false }), "kept", "the stretch's own draw, its last try: KEPT, as before — a stretch in a doubtful room beats one filmed with the two");
  assert.equal(keptBy({ alone: false, theirs: false, room: false, has: true }), "not kept");
  // its lines: after the three looks, BEFORE the try's own line (which would say "KEPT (the last try)") and before the keep
  const looks = DRAW.indexOf("      const room = alone && theirs ? lookSaysYes(await lookTwo(abs(pic), base, sameRoomAsk)) : false;\n");
  const drop = DRAW.indexOf("      if (alone && theirs && !room && soloRunPic) {\n        soloRedrawRoomLost = true;\n", looks);
  const dropEnd = DRAW.indexOf("        continue;\n      }\n      console.log(`[testmovie] the SOLO stretch's picture — try ${attempt + 1}: ", drop);
  const keep = DRAW.indexOf("      if (alone && theirs) kept = pic;\n      if (alone && theirs && room) break;\n    }\n    return kept;\n  };\n", dropEnd);
  assert.ok(looks > 0 && drop > looks && dropEnd > drop && keep > dropEnd, "in order");
  // nothing but comment between the looks and the drop; and the drop says so in one line of its own
  const gap = DRAW.slice(looks + DRAW.slice(looks).indexOf("\n") + 1, drop);
  assert.ok(gap.split("\n").filter(Boolean).every((l) => l.startsWith("      //")), gap);
  assert.ok(DRAW.slice(drop, dropEnd).includes("console.log(`[testmovie] the SOLO stretch's picture, drawn once more for the clothes — ${run.who} alone, it is them, but the room is not the room of the place's picture: NOT kept"));
  // `soloRunPic` is "" at the stretch's own draw — its one call stands behind `!soloRunPic` — so the drop is the clothes' redraw's alone:
  // with ACTED_SOLO_WEAR off no redraw is drawn, the flag is never set, and every step is as committed
  assert.ok(LOOP.includes("      if (!soloRunPic && i === runPlan.from) {\n"));
  assert.ok(ENG.indexOf("  let soloRunPic = \"\";\n") > 0 && ENG.indexOf("  let soloRunPic = \"\";\n") < ENG.indexOf("  const drawSoloRun = async ("), "declared before drawSoloRun reads it");
  const flag = ENG.indexOf("  let soloRedrawRoomLost = false;\n");
  assert.ok(flag > 0 && flag < ENG.indexOf("  const drawSoloRun = async ("));
  assert.equal(count(ENG, "soloRedrawRoomLost = true;"), 1, "set in one place: the drop");
  assert.equal(count(DRAW.slice(drop), "soloRunPic"), 1, "read once in the loop — the drop's own gate");
  // the look at the clothes then finds no second picture (`again` null): topHeld keeps the FIRST and spends no read on the second's
  // top — and the shot's record is given the real reason, after the pinned lines, the flag cleared
  const said = LOOP.indexOf("      const wearSaid = soloWearSaid(again, secondKept);\n      lookNote(i, \"wear\", wearSaid);\n");
  const real = LOOP.indexOf("      if (soloRedrawRoomLost) {\n        soloRedrawRoomLost = false;\n        lookNote(i, \"wear\", soloWearSaid(null, false, true));\n", said);
  const cutIn = LOOP.indexOf("    // A CUT-IN IS THAT ACTOR", real);
  assert.ok(said > 0 && real > said && cutIn > real, "inside the look's own block, after its note");
  assert.equal(count(ENG, "soloWearSaid("), 2);
  // the second picture is still taken on ONE condition in the block — the look passed it; a picture in another room never reaches the look
  assert.ok(LOOP.includes("      const secondKept = !!again && worn === again;\n      if (secondKept && again) {\n        soloRunPic = again;\n"));
});

test("P7 · the repair · the look says WHICH of the two in the room's picture the one alone is — the side she has there, for this look alone", () => {
  // in the stretch nobody has a side (its clips are told of ONE person), so the look was asked with none — of a picture of the TWO
  const none = sameTopAsk({ name: "VALENTINA", side: "" });
  const right = sameTopAsk({ name: "VALENTINA", side: "right" });
  assert.ok(none.includes("Image 2 is a wider frame of the same scene, and the same person is in it. Look at the TOP"), "as the stretch asked it: no word of which one");
  assert.ok(right.includes("Image 2 is a wider frame of the same scene, and the same person is in it — the one on the RIGHT of image 2. Look at the TOP"));
  assert.equal(right, none.replace("the same person is in it.", "the same person is in it — the one on the RIGHT of image 2."), "one clause more, nothing else moved");
  // THE ENGINE: the shot's sides as they were (tests/acted-fourth-review.test.ts pins the line), kept under a second name beside it
  const sides = LOOP.indexOf("    const sideFor: ReturnType<typeof sideForMaster> = runSolo ? () => \"\" : sideForMaster(master);\n");
  const kept = LOOP.indexOf("    const sideForShot = sideFor;\n    let soloTopLook = false;\n", sides);
  // topHeld: its own `sideFor` stands in front of the shot's — the ROOM's picture's side while this look is made, else the shot's —
  // so its pinned ask line (tests/acted-hold.test.ts) is word for word what it was
  const top = LOOP.indexOf("    const topHeld = async (pic: string, who: string, what: string, again: () => Promise<string | null>): Promise<string> => {\n", kept);
  const own = LOOP.indexOf("      const sideFor: typeof sideForShot = soloTopLook ? sideForMaster(master) : sideForShot;\n      const ask = sameTopAsk({ name: who, side: sideFor(who) });\n      if (readsOn) return cutInHeld(pic, who, what, again, place, ask);\n", top);
  const topEnd = LOOP.indexOf("      return ok ? next : \"\";\n    };\n", top);
  assert.ok(sides > 0 && kept > sides && top > kept && own > top && topEnd > own, "in order — the look's own side inside topHeld");
  // set for the stretch's look and nothing else: on just before its call, off just after — every cut-in's look, and every look
  // with ACTED_SOLO_WEAR off (the block is not entered), is asked with the shot's own sides, as committed
  const gate = LOOP.indexOf("    if (soloDrawnFrom && soloRunPic && runPlan && runSolo && soloWearOn() && holdOn && master?.url) {\n", topEnd);
  const on = LOOP.indexOf("      soloTopLook = true;\n      const worn = await topHeld(firstPic, runPlan.who, \"SOLO stretch's picture\", async () => { again = (await drawSoloRun(runPlan, master, soloDrawnFrom, 1)) || null; return again; });\n      soloTopLook = false;\n      const secondKept = !!again && worn === again;\n", gate);
  assert.ok(gate > topEnd && on > gate);
  assert.equal(count(ENG, "soloTopLook = true;"), 1);
  assert.equal(count(ENG, "soloTopLook = false;"), 2, "its declaration, and after the look");
  assert.equal(count(ENG, "soloTopLook ?"), 1, "read in one place: topHeld");
  // the picture image 2 IS: the place's own — whose sides sideForMaster(master) gives (drawSoloRun tells its ask the same side)
  assert.ok(LOOP.slice(top, own).includes("      const place = abs(master?.url);\n      if (!holdOn || !place) return pic;\n"));
  assert.ok(DRAW.includes("name: run.who, absent: run.other, side: sideForMaster(m)(run.who),"));
});

/* ═════ P8 · ACTED_THIN_BARS — the wiring ═════ */

/** removeLetterbox, whole */
const LB = ENG.slice(ENG.indexOf("async function removeLetterbox("), ENG.indexOf("/** Grab the ACTUAL last frame"));

test("P8 · the two measured pictures through the pieces the wiring calls: the first rule finds nothing to cut, the pure-black pass finds the bars", () => {
  // ffmpeg's own lines for the eleventh film's two place pictures (2,752 × 1,536), at limit=3
  const stderr = (crop: string): string => `Input #0, image2, from 'seed.jpg':\n  Stream #0:0: Video: mjpeg, yuvj420p(pc), 2752x1536, 25 fps\n[Parsed_cropdetect_0 @ 0x1] x1:0 x2:2751 y1:22 y2:1513 w:2752 h:1492 x:0 y:22 pts:1 t:0.04 ${crop}\n`;
  assert.equal(THIN_BARS_LIMIT, 3);
  const station = parseCropdetect(stderr("crop=2752:1488:0:24"))!;
  const room = parseCropdetect(stderr("crop=2752:1492:0:22"))!;
  for (const found of [station, room]) assert.equal(letterboxCrop(found.frame, found.crop), null, "under the first rule's 2 % each: left alone — why the bars were in the film");
  assert.deepEqual(thinBarsCrop(station.frame, station.crop), { w: 2752, x: 0, h: 1488, y: 24 });
  assert.deepEqual(thinBarsCrop(room.frame, room.crop), { w: 2752, x: 0, h: 1492, y: 22 });
  // what the first pass (limit=24) made of the dark room — an uneven box the thin rule never takes: the passes are not mixed up
  const dark = parseCropdetect(stderr("crop=2642:1432:6:24"))!;
  assert.equal(thinBarsCrop(dark.frame, dark.crop), null);
  // a picture with no bars (room nine's first: crop=2752:1536:0:0): nothing is cut by either rule
  const clean = parseCropdetect(stderr("crop=2752:1536:0:0"))!;
  assert.equal(letterboxCrop(clean.frame, clean.crop), null);
  assert.equal(thinBarsCrop(clean.frame, clean.crop), null);
  assert.equal(thinBarsOn({ ACTED_THIN_BARS: "off" }), false);
});

test("P8 · the engine · removeLetterbox: the second pass ONLY where the first rule found nothing to cut and the switch is on — cut and scaled back as the first branch does, else on to the band rule as before", () => {
  assert.ok(ENG.includes("import { letterboxCrop, parseCropdetect } from \"./letterbox\";\n"), "the first import as it was");
  assert.ok(ENG.includes("import { THIN_BARS_LIMIT, thinBarsCrop, thinBarsOn } from \"./letterbox\";\n"));
  assert.ok(LB.length > 800);
  // the first pass and its rule, as they were
  const first = LB.indexOf("    const probe = await runFfmpeg([\"-loop\", \"1\", \"-i\", local, \"-frames:v\", \"3\", \"-vf\", \"cropdetect=limit=24:round=2:reset=0\", \"-f\", \"null\", \"-\"]);\n    const found = parseCropdetect(probe.stderr || \"\");\n    const crop = found ? letterboxCrop(found.frame, found.crop) : null;\n");
  // the gate: nothing found by the first rule, and the switch
  const gate = LB.indexOf("    if ((!found || !crop) && thinBarsOn()) {\n", first);
  // the same ffmpeg call with the pure-black limit, the same parser, the pure rule
  const pass = LB.indexOf("      const pure = await runFfmpeg([\"-loop\", \"1\", \"-i\", local, \"-frames:v\", \"3\", \"-vf\", `cropdetect=limit=${THIN_BARS_LIMIT}:round=2:reset=0`, \"-f\", \"null\", \"-\"]);\n      const thinFound = parseCropdetect(pure.stderr || \"\");\n      const thin = thinFound ? thinBarsCrop(thinFound.frame, thinFound.crop) : null;\n      if (thinFound && thin) {\n", gate);
  // cut and scaled back: the same filter, the same name pattern, the same call, the same size check, mirrored
  const cut = LB.indexOf("        const { w: W, h: H } = thinFound.frame;\n        const name = `img-${Date.now()}-${crypto.randomBytes(9).toString(\"hex\")}.jpg`;\n        const out = path.join(RENDERS(), name);\n        const vf = `crop=${thin.w}:${thin.h}:${thin.x}:${thin.y},scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},setsar=1`;\n        const r = await runFfmpeg([\"-y\", \"-i\", local, \"-vf\", vf, \"-frames:v\", \"1\", \"-q:v\", \"2\", out]);\n        if (r.status === 0 && fs.existsSync(out) && fs.statSync(out).size >= 5_000) {\n          try { await mirrorRender(name, fs.readFileSync(out)); } catch { /* non-fatal */ }\n", pass);
  const said = LB.indexOf("          console.log(`[testmovie] seed frame came back with thin black bars (${top === bottom ? top : `${top}/${bottom}`}px top+bottom) — cropped out`);\n          return `/renders/${name}`;\n        }\n      }\n    }\n", cut);
  // …otherwise: the band rule, exactly as before (tests/full-frame-wiring.test.ts pins the line)
  const band = LB.indexOf("    if (!found || !crop) return (await coveredIfBanded(relUrl)) || relUrl;\n", said);
  // …and the first branch after it, as it was
  const old = LB.indexOf("    const { w: W, h: H } = found.frame;\n    const name = `img-${Date.now()}-${crypto.randomBytes(9).toString(\"hex\")}.jpg`;\n    const out = path.join(RENDERS(), name);\n    const vf = `crop=${crop.w}:${crop.h}:${crop.x}:${crop.y},scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},setsar=1`;\n    const r = await runFfmpeg([\"-y\", \"-i\", local, \"-vf\", vf, \"-frames:v\", \"1\", \"-q:v\", \"2\", out]);\n    if (r.status !== 0 || !fs.existsSync(out) || fs.statSync(out).size < 5_000) return relUrl;\n    try { await mirrorRender(name, fs.readFileSync(out)); } catch { /* non-fatal */ }\n    console.log(`[testmovie] seed frame came back with black bars (${found.frame.h - crop.h}px top+bottom, ${found.frame.w - crop.w}px sides) — cropped out`);\n    return `/renders/${name}`;\n", band);
  assert.ok(first > 0 && gate > first && pass > gate && cut > pass && said > cut && band > said && old > band, "in order");
  // nothing but comment between the first rule and the gate
  const gap = LB.slice(first + LB.slice(first).indexOf("null;\n") + "null;\n".length, gate);
  assert.ok(gap.split("\n").filter(Boolean).every((l) => l.startsWith("    //")), gap);
  // each bar's own height is what the line says: 22 for room nine's 22 and 22
  assert.ok(LB.includes("          const top = thin.y, bottom = H - thin.h - thin.y;\n"));
  // one switch read, one second pass — off: the gate is shut, no second ffmpeg call is made, and the first rule's answer goes
  // straight to the band rule as it always did; a second pass that finds no thin bars, or a cut that fails, falls through to it too
  assert.equal(count(ENG, "thinBarsOn()"), 1);
  assert.equal(count(ENG, "thinBarsCrop("), 1);
  assert.equal(count(LB, "cropdetect=limit="), 2);
  assert.equal(count(LB, "await runFfmpeg("), 4, "the first pass and its cut; the second pass and its cut");
  assert.equal(count(LB, "return relUrl;"), 4, "no file, the first branch's failed cut, any error — and the band rule's own line (`|| relUrl;`) is not one of them");
  assert.ok(!LB.slice(gate, band).includes("return relUrl"), "the thin branch never hands the picture back itself: it cuts, or goes on");
});
