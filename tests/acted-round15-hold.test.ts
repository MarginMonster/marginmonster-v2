/* ROUND 15 · S5 — THE SHOT AFTER A WORDLESS HOLD STARTS WHERE THE HOLD ENDED (ACTED_HOLD_HANDON) — the twelfth film, "The
 * Pillow's Secret" (2026-12-05; tests/fixtures/twelfth-script.json is its script as the writer gave it).
 *
 * Shot 1 — a wordless hold, VALENTINA and JAMAL easing room nine's door open — was filmed walking to the bed, and its last frame had
 * VALENTINA's back to us (her face left the take at about 3.0 s of its 8.04). The round-6 look rightly did not hand it on; but every
 * fallback it had was a picture from BEFORE the take: shot 1's own "door open" change picture (an edit of the place's picture told
 * "nobody moves"), so shot 2 opened back at the door, JAMAL bent at the handle, and walked to the bed again. The fix is the review's
 * skeptic's (scratchpad r15/twelfth-review/REVIEWS-twelfth.md, fault "rewind", BETTER FIX 1–4):
 *   (1) a REAL frame first: the trimmed take read backward, a frame every 0.4 s within its last 1.5 s, and the latest read as both
 *       handed on — the take cut there (a seamless join);
 *   (2) only then the same instant drawn again — asked first whether both are still in the picture at all; the whole body turns;
 *       the two portraits give the faces, never the place's picture; kept only on a POSITIVE both-read; never the place's still;
 *   (3) never when the next shot is the reveal, a sighting, another place, one of them alone or a frame the maker approved;
 *   (4) recorded under its own key, `hold` — the `handOn` count pin stays 3 and the restart rule (which reads `handOn`) is untouched.
 * Pure pieces by their values; the engine by its source text. Nothing is read, drawn or filmed here. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { HOLD_BACK_SECS, HOLD_BACK_STEP, HOLD_FACES_KEPT, HOLD_KEEP_MIN, HOLD_LAST_AT, holdBackTimes, holdBackWhyNot, holdFacesAsk, holdHandOnOn, holdHandedOn, holdPresentAsk, holdPresentRead, holdSaid, shotLookWith, whoSeenAsk } from "../app/lib/acted-picture.ts";
import { NOTHING_GLOWS, changePicture } from "../app/lib/acted-staging.ts";
import { changeEndLine, changesState, clipEndsOnChange, placeChangeIn } from "../app/lib/place-state.ts";
import { placeStillAt } from "../app/lib/acted-grammar.ts";

type Scene = { visual: string; caption?: string; where: string; beat?: string; solo?: string };
const here = path.dirname(fileURLToPath(import.meta.url));
const TWELFTH = JSON.parse(fs.readFileSync(path.join(here, "fixtures", "twelfth-script.json"), "utf8")) as Scene[];
const ENG = fs.readFileSync(path.join(here, "..", "app", "lib", "film-dialogue.server.ts"), "utf8").replace(/\r\n/g, "\n");
const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
const QUOTES = /["“”«»„‟‹›‘‚‛`´]/;
const LOST = { both: false, figure: null };
/** the shot after a hold, as the engine tells it: here, under the same camera, nothing special */
const NEXT = { own: true, here: true, tr: "continue", reveal: false, sighting: false, alone: false, approved: false };
/** the twelfth film's shot 1, as its frames have the two: JAMAL on the left, VALENTINA on the right (scratchpad r15/s5-hold/back3.jpg) */
const SIDES = [{ name: "VALENTINA", side: "right" }, { name: "JAMAL", side: "left" }];

test("the switch: ACTED_HOLD_HANDON on unless off", () => {
  assert.equal(holdHandOnOn({}), true);
  assert.equal(holdHandOnOn({ ACTED_HOLD_HANDON: "on" }), true);
  assert.equal(holdHandOnOn({ ACTED_HOLD_HANDON: "1" }), true);
  assert.equal(holdHandOnOn({ ACTED_HOLD_HANDON: "off" }), false);
  assert.equal(holdHandOnOn({ ACTED_HOLD_HANDON: " OFF " }), false);
});

test("(1) the times a hold's take is read at: latest first, 0.4 s apart, within its last 1.5 s, never leaving it shorter than 2 s", () => {
  assert.equal(HOLD_BACK_SECS, 1.5);
  assert.equal(HOLD_BACK_STEP, 0.4);
  assert.equal(HOLD_LAST_AT, 0.2, "a take's last frame is cut 0.2 s before its end (extractLastFrame: -sseof -0.2)");
  assert.equal(HOLD_KEEP_MIN, 2);
  assert.deepEqual(holdBackTimes(8), [7.4, 7, 6.6]);
  for (const dur of [2.5, 3, 4.5, 7.04, 8.04, 10]) {
    const ts = holdBackTimes(dur);
    assert.ok(ts.length >= 1 && ts.length <= 3, `${dur}: ${ts}`);
    assert.equal(ts[0], Math.round((dur - HOLD_LAST_AT - HOLD_BACK_STEP) * 100) / 100, "the first is a step back from the frame already read");
    for (let k = 0; k < ts.length; k++) {
      assert.ok(dur - ts[k] <= HOLD_BACK_SECS + 1e-9, `${dur}: ${ts[k]} is within the last 1.5 s`);
      assert.ok(ts[k] + HOLD_LAST_AT >= HOLD_KEEP_MIN - 1e-9, `${dur}: cut at ${ts[k]} leaves 2 s at least`);
      if (k) assert.ok(Math.abs(ts[k - 1] - ts[k] - HOLD_BACK_STEP) < 1e-6, "0.4 s apart, latest first");
    }
  }
  assert.deepEqual(holdBackTimes(2.5), [1.9]);
  for (const dur of [2.2, 1, 0, -1, Number.NaN, Number.POSITIVE_INFINITY]) assert.deepEqual(holdBackTimes(dur), [], `${dur}: too short to cut, or no length`);
  // THE TWELFTH FILM'S SHOT 1: its take is 8.04 s; VALENTINA's face left it at about 3.0 s (both reviewers; frames at 6.64, 7.04 and
  // 7.44 s show her in profile, her back half to us). So no real frame of its last 1.5 s can read as both — it goes on to (2).
  assert.deepEqual(holdBackTimes(8.04), [7.44, 7.04, 6.64]);
  assert.ok(holdBackTimes(8.04).every((t) => t > 3.0));
});

test("(3) when a hold that lost a face is looked back — the twelfth film's two holds, and every reason it is not", () => {
  const last = TWELFTH.length - 1;
  const whyAfter = (i: number): string => {
    const n = TWELFTH[i + 1];
    const same = n.where === TWELFTH[i].where;
    return holdBackWhyNot({ ...NEXT, here: same, tr: same ? "continue" : "location", reveal: i + 1 === last, alone: !!n.solo });
  };
  const holds = TWELFTH.map((s, i) => (s.beat === "hold" ? i : -1)).filter((i) => i >= 0);
  assert.deepEqual(holds, [0, 4], "shots 1 and 5 are the film's wordless holds");
  assert.equal(whyAfter(0), "", "shot 1 → shot 2, room nine under the same camera: looked back");
  assert.equal(whyAfter(4), "the next shot is in another place", "shot 5 → shot 6, the corridor: nothing of its frame is handed on");
  assert.equal(holdBackWhyNot(NEXT), "");
  assert.equal(holdBackWhyNot({ ...NEXT, tr: "angle" }), "", "a new angle here is drawn from the frame handed on: looked back");
  assert.equal(holdBackWhyNot({ ...NEXT, own: false }), "the frame it hands on is not its own take's");
  assert.equal(holdBackWhyNot({ ...NEXT, here: false }), "the next shot is in another place");
  assert.equal(holdBackWhyNot({ ...NEXT, tr: "location" }), "the next shot is in another place");
  assert.equal(holdBackWhyNot({ ...NEXT, reveal: true }), "the next shot is the reveal", "the reveal wants the hold's real frame — the backs");
  assert.equal(holdBackWhyNot({ ...NEXT, sighting: true }), "the next shot is a sighting");
  assert.equal(holdBackWhyNot({ ...NEXT, alone: true }), "one of them is alone in the next shot");
  assert.equal(holdBackWhyNot({ ...NEXT, approved: true }), "the next shot starts from a frame the maker approved");
  assert.equal(holdBackWhyNot({}), "the frame it hands on is not its own take's", "nothing known: not looked back");
});

test("(2) asked first: are both still IN the picture, faces aside — a person who walked out is never painted back in", () => {
  const a = "VALENTINA, a glamorous Latina woman in her late twenties with voluminous dark waves";
  const b = "JAMAL, a magnetic Black man in his early thirties";
  const ask = holdPresentAsk({ a, b });
  assert.equal(ask, `Person A is: ${a}. Person B is: ${b}. Faces aside: are BOTH of them IN this image — each one somewhere in the frame, even with their back to us or their face turned away or hidden? Answer YES or NO and nothing else.`);
  assert.ok(!ask.includes("each with their face in view"), "not the who-is-seen question: that one said NO already");
  assert.notEqual(ask, whoSeenAsk({ a, b }));
  assert.equal(holdPresentRead("YES"), true);
  assert.equal(holdPresentRead("NO"), false);
  assert.equal(holdPresentRead("**NO**"), false);
  assert.equal(holdPresentRead("yes."), true);
  for (const t of ["", "I can't tell.", null, undefined]) assert.equal(holdPresentRead(t), null, String(t));
});

test("(2) the same instant drawn again: the body turns with the face, the portraits give the faces, everything else kept", () => {
  // (RAISED ON PURPOSE — the owner, 2026-12-06: 'millions of films … all realms' — overfit audit §3.10; it was
  //  holdFacesAsk({ a, b, sides, kept }) saying "Nobody smiles." and NOTHING_GLOWS to every genre. Those are a horror film's
  //  (`horror: true`, as the nurse film was); any other film is told HOLD_FACES_KEPT instead — below.)
  const ask = holdFacesAsk({ a: "VALENTINA", b: "JAMAL", sides: SIDES, kept: "The door stands open.", horror: true });
  // (round 15, the review of S5: raised on purpose — a SLIGHTLY TIGHTER two-shot of the instant, the investigator's ask. Kept at the
  //  same framing, the straight cut to it from the hold's last frame was a jump cut: the same camera, the bodies swung round.)
  assert.ok(ask.startsWith("Edit the FIRST photo, the last frame of a take from a live-action film: a slightly tighter two-shot of this very instant. Keep the place, the light and everything in it exactly as they are, every door as it stands,"));
  assert.ok(!/the very same instant|Keep the camera|the framing/i.test(ask), "never the same framing: the cut to it is to a closer camera");
  for (const s of [
    "both people EXACTLY WHERE THEY STAND in it, each on their own side, with the same hair and clothes.",
    "every door as it stands",
    "VALENTINA is the one on the right; JAMAL is the one on the left.",
    "The SECOND photo is VALENTINA and the THIRD photo is JAMAL: each one's FACE only — never their clothes, their pose or where they stand.",
    "has turned round toward the other, body and head together — the face three-quarters to us and the body turned with it, never straight at the camera — so that BOTH faces are in view.",
    "Nobody steps anywhere, nothing is added and nobody else appears.",
    "Already so, and kept exactly so: The door stands open.",
    "Nobody smiles.",
    NOTHING_GLOWS,
  ]) assert.ok(ask.includes(s), s);
  assert.ok(ask.endsWith("One photograph of one instant — never panels or a before-and-after. No text anywhere."));
  // (§3.10 — any other genre: each face keeps its own feeling; no "Nobody smiles.", no NOTHING_GLOWS; every other word the same)
  const plainAsk = holdFacesAsk({ a: "VALENTINA", b: "JAMAL", sides: SIDES, kept: "The door stands open." });
  assert.equal(plainAsk, ask.replace(` Nobody smiles. ${NOTHING_GLOWS}`, ` ${HOLD_FACES_KEPT}`));
  assert.ok(!plainAsk.includes("Nobody smiles") && !plainAsk.includes(NOTHING_GLOWS) && plainAsk.includes("Each face keeps the feeling it has in the FIRST photo."));
  assert.equal(holdFacesAsk({ a: "VALENTINA", b: "JAMAL", sides: SIDES, kept: "The door stands open.", horror: false }), plainAsk);
  // (the skeptic: never "head and shoulders a little" — a head twisted on a back; never the place's picture as an image)
  assert.ok(!/a little|head and shoulders/i.test(ask));
  assert.ok(!/master|place's picture|the place's own/i.test(ask));
  assert.ok(!QUOTES.test(ask));
  // what each wears, in the film's own words (a portrait's clothes are not the film's) — 140 characters at most, its full stop its own
  const worn = holdFacesAsk({ a: "VALENTINA", b: "JAMAL", sides: SIDES, wears: { a: "light blue scrubs under a navy knit cardigan, white clogs.", b: "forest green scrubs" } });
  assert.ok(worn.includes(" VALENTINA wears light blue scrubs under a navy knit cardigan, white clogs. JAMAL wears forest green scrubs. Change ONE thing:"));
  assert.ok(!worn.includes("Already so"), "nothing kept: not said");
  // never a quotation mark, whatever it is handed; what is kept 320 characters at most, each wear 140
  const big = holdFacesAsk({ a: "VALENTINA", b: "JAMAL", sides: SIDES, wears: { a: `a "lucky" ${"x".repeat(400)}`, b: "y".repeat(400) }, kept: `The sign says "EXIT". ${"k".repeat(900)}`, horror: true });
  assert.ok(!QUOTES.test(big));
  assert.ok(big.includes(` VALENTINA wears a lucky ${"x".repeat(140 - "a lucky ".length)}.`) && !big.includes("x".repeat(141 - "a lucky ".length)));
  assert.ok(big.includes(` JAMAL wears ${"y".repeat(140)}.`) && !big.includes("y".repeat(141)));
  assert.ok(big.includes(`Already so, and kept exactly so: The sign says EXIT. ${"k".repeat(320 - "The sign says EXIT. ".length)} Nobody smiles.`));
  assert.ok(big.length <= 1800, String(big.length));
  // no sides known: nobody is named by side; no names: no ask
  assert.ok(!holdFacesAsk({ a: "VALENTINA", b: "JAMAL", sides: [] }).includes(" is the one on the "));
  assert.ok(!holdFacesAsk({ a: "VALENTINA", b: "JAMAL", sides: [{ name: "VALENTINA", side: "" }, { name: "JAMAL", side: "middle" }] }).includes(" is the one on the "));
  assert.equal(holdFacesAsk({ a: "VALENTINA", b: "" }), "");
  assert.equal(holdFacesAsk({ a: null, b: "JAMAL" }), "");
});

test("(2) handed on only on a POSITIVE read of both", () => {
  assert.equal(holdHandedOn("/renders/x.jpg", { both: true, figure: null }), "/renders/x.jpg");
  assert.equal(holdHandedOn("/renders/x.jpg", { both: false, figure: null }), "");
  assert.equal(holdHandedOn("/renders/x.jpg", { both: null, figure: null }), "", "a read that could not be made hands on nothing drawn");
  assert.equal(holdHandedOn("/renders/x.jpg", null), "");
  assert.equal(holdHandedOn("", { both: true, figure: null }), "");
  assert.equal(holdHandedOn(undefined, { both: true, figure: null }), "");
});

test("(4) what a hold handed on, said — one line for the log and the shot's record (`hold`), each kept whole", () => {
  const cases: Array<[Parameters<typeof holdSaid>[0], string]> = [
    [{ read: { both: true, figure: null } }, "both seen - handed on"],
    [{ read: null }, "not read - handed on"],
    [{ read: { both: null, figure: null } }, "not read - handed on"],
    [{ read: LOST, why: "the next shot is in another place" }, "lost a face - not looked back: the next shot is in another place - the place's picture is handed on"],
    [{ read: LOST, real: { at: 7.4, off: 0.4 } }, "lost a face - a real frame at 7.40 s has both: the take is cut there (0.40 s off its end) and that frame is handed on"],
    [{ read: LOST, back: 3, present: true, drawn: "faced" }, "lost a face - no real frame in its last 1.5 s read as both (3 read); the same instant, drawn again with both faces in, is handed on (a straight cut)"],
    [{ read: LOST, back: 3, present: true, drawn: "not both" }, "lost a face - no real frame in its last 1.5 s read as both (3 read); the same instant drawn again was not read as both - the place's picture is handed on"],
    [{ read: LOST, back: 3, present: true, drawn: "none" }, "lost a face - no real frame in its last 1.5 s read as both (3 read); the same instant could not be drawn again - the place's picture is handed on"],
    [{ read: LOST, back: 3, present: false }, "lost a face - no real frame in its last 1.5 s read as both (3 read); one of the two is out of the picture: nobody is painted back in - the place's picture is handed on"],
    [{ read: LOST, back: 3, present: null }, "lost a face - no real frame in its last 1.5 s read as both (3 read); whether both are still in it could not be read: nothing is drawn - the place's picture is handed on"],
    [{ read: LOST, back: 3, drawn: "not photographed" }, "lost a face - no real frame in its last 1.5 s read as both (3 read); not drawn again (no portraits to draw the faces from) - the place's picture is handed on"],
    [{ read: LOST, back: 1, uncut: 7.4, present: true, drawn: "faced" }, "lost a face - a real frame at 7.40 s had both, but the take could not be cut there; the same instant, drawn again with both faces in, is handed on (a straight cut)"],
    [{ read: LOST, noCut: "it ends on a picture it was held to", present: true, drawn: "faced" }, "lost a face - its end is not cut (it ends on a picture it was held to); the same instant, drawn again with both faces in, is handed on (a straight cut)"],
    [{ read: LOST, present: true, drawn: "faced" }, "lost a face - no real frame to read back; the same instant, drawn again with both faces in, is handed on (a straight cut)"],
  ];
  for (const [o, said] of cases) {
    assert.equal(holdSaid(o), said);
    assert.ok(said.length <= 200, `${said.length}: kept whole on the record`);
    assert.equal(shotLookWith(null, "hold", said)?.hold, said);
  }
  // the longest it can say, kept whole
  const longest = holdSaid({ read: LOST, back: 1, uncut: 10.44, present: null });
  assert.ok(longest.length <= 200, String(longest.length));
});

test("the twelfth film, rebuilt purely: why shot 2 rewound — the only picture handed on was drawn from shot 1's START", () => {
  const c = placeChangeIn(TWELFTH[0].visual, TWELFTH[0].caption, { where: TWELFTH[0].where });
  assert.deepEqual({ what: c?.what, now: c?.now, by: c?.by }, { what: "the door", now: "open", by: "Jamal" });
  assert.equal(changesState(null, c), true, "nothing known of the door: it is drawn");
  // the change picture is an edit of the shot's START picture, in which nobody moves — a picture from before the take
  assert.ok(changePicture({ change: c, sides: SIDES }).includes("nobody else appears, nobody moves."));
  // and the place had no still of the two after it (a change was drawn at shot 1): the old fallback for shot 2 was that picture
  assert.equal(placeStillAt(undefined, { i: 1, arrived: 0, drawnAt: 0 }), "");
  assert.equal(placeStillAt({ url: "tmf", at: 0 }, { i: 1, arrived: 0, drawnAt: 0 }), "");
});

test("(1) the review of S5: a hold that OPENS something is read back and cut — the twelfth film's shot 1; one that shuts keeps its end", () => {
  // the engine's guard, word for word (its source is pinned below): the tail is held only where the take was held to something
  const noCutOf = (endImage: string | undefined, prompt: string, placeChange: { now: string | null } | null): string =>
    endImage ? "it ends on a picture it was held to" : clipEndsOnChange(prompt) && placeChange?.now !== "open" ? "it ends on what it does to its place" : "";
  const opened = placeChangeIn(TWELFTH[0].visual, TWELFTH[0].caption, { where: TWELFTH[0].where });
  const openLine = changeEndLine(opened);
  // shot 1's take was told this (twelfth-film/real-prompts.md, SHOT 1) — the words the trim keeps a tail for
  assert.equal(openLine, "By the end of the shot the door stands open.");
  assert.equal(clipEndsOnChange(`Both of them stay in the picture. ${openLine}`), true, "as first built, this alone skipped the real frames");
  assert.equal(noCutOf(undefined, `Both of them stay in the picture. ${openLine}`, opened), "", "free: read back, and cut where a frame has both");
  // its take is 8.04 s: the frames read are 7.44, 7.04 and 6.64 s — VALENTINA in profile in all three, so it still goes on to (2)
  assert.deepEqual(holdBackTimes(8.04), [7.44, 7.04, 6.64]);
  // a shut door IS the take's end (held to its picture, or — if that would not come — told to end on it): its tail is kept
  const shut = placeChangeIn("Valentina shuts the door behind them and the latch clicks.", "", { where: TWELFTH[0].where });
  assert.equal(shut?.now, "shut");
  const shutLine = changeEndLine(shut);
  assert.ok(clipEndsOnChange(shutLine), shutLine);
  assert.equal(noCutOf(undefined, shutLine, shut), "it ends on what it does to its place");
  assert.equal(noCutOf("/renders/end.jpg", shutLine, shut), "it ends on a picture it was held to");
  assert.equal(noCutOf("/renders/deed.jpg", "By the end of the shot this is DONE, plainly seen: she lays the note down.", null), "it ends on a picture it was held to", "a deed's end");
  // no change in its words: nothing holds the tail
  assert.equal(noCutOf(undefined, "Both of them stay in the picture, as they stand now.", null), "");
  // and its record, when the end is held
  assert.equal(holdSaid({ read: LOST, noCut: "it ends on what it does to its place", present: true, drawn: "faced" }), "lost a face - its end is not cut (it ends on what it does to its place); the same instant, drawn again with both faces in, is handed on (a straight cut)");
});

/* ═════ THE ENGINE (read off its source) ═════ */

const BRANCH_AT = ENG.indexOf("    if (sightHold && (horror || !!sighted) && !soloName && !runSolo && master?.url && prevFrameUrl && (silent || !!sighted) && !(beat && beat !== \"hold\") && i + 1 < scenesArr.length) {\n");
const BRANCH_END = ENG.indexOf("    } else if (silent && !horror && !soloName && master?.url && prevFrameUrl && !(beat && beat !== \"hold\")) {", BRANCH_AT);
const BRANCH = ENG.slice(BRANCH_AT, BRANCH_END);
const BLOCK_AT = ENG.indexOf("      let faced = \"\";\n      if (holdHandOnOn() && !sighted) {\n");
const LOST_AT = ENG.indexOf("      if (!kept) {\n        twoLost = true;");
const BLOCK = ENG.slice(BLOCK_AT, LOST_AT);

test("the engine: the helpers it calls, imported; a real frame cut whole at its own size, and the take cut there", () => {
  assert.ok(ENG.includes("import { HOLD_LAST_AT, holdBackTimes, holdBackWhyNot, holdFacesAsk, holdHandOnOn, holdHandedOn, holdPresentAsk, holdPresentRead, holdSaid } from \"./acted-picture\";"));
  const frame = ENG.slice(ENG.indexOf("  const holdFrame = async (clipPath: string, t: number): Promise<string> => {"), ENG.indexOf("  const holdCut = async (clipPath: string, end: number): Promise<string> => {"));
  assert.ok(frame.length > 100);
  assert.ok(frame.includes("const r = await runFfmpeg([\"-y\", \"-ss\", t.toFixed(2), \"-i\", clipPath, \"-frames:v\", \"1\", \"-q:v\", \"2\", out]);"), "whole, at its own size — as extractLastFrame cuts a last frame");
  assert.ok(!frame.includes("TAKE_FRAME_CUT") && !frame.includes("scale="));
  const cut = ENG.slice(ENG.indexOf("  const holdCut = async (clipPath: string, end: number): Promise<string> => {"), ENG.indexOf("  /** one picture, one read, on the reads' model, with room for `maxTokens`"));
  assert.ok(cut.includes("\"-t\", end.toFixed(2), \"-c:v\", \"libx264\""), "re-encoded: frame-accurate");
  assert.ok(cut.includes("return d > 0.8 && Math.abs(d - end) < 0.4 ? out : \"\";"), "a cut that did not come out about that long is not used");
  assert.ok(ENG.indexOf("  const holdFrame = async") > ENG.indexOf("  const takeFrame = async (clipPath: string, t: number): Promise<string> => {"), "beside the take look's frame");
});

test("the engine: the block sits in the horror hold branch — after the sighting's retake, before the pinned `if (!kept)` pair", () => {
  assert.ok(BRANCH_AT > 0 && BRANCH_END > BRANCH_AT && BLOCK_AT > BRANCH_AT && LOST_AT > BLOCK_AT && LOST_AT < BRANCH_END);
  assert.ok(BLOCK_AT > ENG.indexOf("if (!kept && sighted && sightRetakeOn()) {", BRANCH_AT), "after the sighting's retake");
  assert.ok(BLOCK.endsWith("\n        if (holdNote) lookNote(i, \"hold\", holdNote);\n      }\n"), "one block, closed before the pinned pair");
  // (tests/acted-writer-round6c.test.ts slices from the retake to the FIRST `if (!kept)` pair: it is still this one)
  assert.equal(count(ENG, "      if (!kept) {\n        twoLost = true;"), 1);
  assert.equal(count(ENG, "holdHandOnOn()"), 1, "one switch, read once");
  // a wordless hold only — a sighting keeps its own retake and fallback
  assert.ok(BLOCK.includes("      if (holdHandOnOn() && !sighted) {\n        const lost = seen;\n"));
  assert.ok(BLOCK.includes("        if (lost?.both !== false) holdNote = holdSaid({ read: lost });"), "read as both, or not read: noted, nothing more");
});

test("the engine: (3) looked back only when the next shot is here and takes the frame — never the reveal, a sighting, alone, approved", () => {
  assert.ok(BLOCK.includes([
    "          const why = holdBackWhyNot({",
    "            own: !single && !overShoulder && prevFrameUrl === lastClipFrame, here: locKeyAt(i + 1) === locKeyAt(i), tr: transitionAt(i + 1),",
    "            reveal: horror && i + 1 === scenesArr.length - 1, alone: inSoloRun(i + 1) || !!scenesArr[i + 1].solo, approved: !!approvedFrames[i + 1],",
    "            sighting: sightOn && !!sightingOf({ moment: eventAt(i + 1), startedFrom: startedFrom(i + 1, transitionAt(i + 1)), speakers: [spkA, spkB], cast: thingCast, names: peopleNames, cartoon, approved: !!approvedFrames[i + 1] }),",
    "          });",
    "          if (why) holdNote = holdSaid({ read: lost, why });",
  ].join("\n")));
});

test("the engine: (1) the take read backward — the latest frame read as both handed on, the take cut there, the join seamless", () => {
  const real = BLOCK.slice(BLOCK.indexOf("            // (1) A REAL FRAME OF ITS OWN TAKE"), BLOCK.indexOf("            if (real) holdNote = holdSaid({ read: lost, real });"));
  assert.ok(real.length > 200);
  // (round 15, the review of S5: raised on purpose — a hold that OPENS something is free (never held to its picture), so its tail is
  //  cut like any other though its words end "By the end of the shot the door stands open"; as first built, the twelfth film's own
  //  shot 1 read no real frame at all.)
  assert.ok(real.includes("const noCut = endImage ? \"it ends on a picture it was held to\" : clipEndsOnChange(prompt) && placeChange?.now !== \"open\" ? \"it ends on what it does to its place\" : \"\";"));
  assert.ok(real.includes("for (const t of noCut ? [] : holdBackTimes(dur)) {"));
  // the engine's own memoised who-is-seen look — a POSITIVE read; the next shot's speaker-seen read of it is then a memo hit
  assert.ok(real.includes("const read = frame ? await whoSeen(frame) : null;\n              if (read?.both !== true) continue;"));
  assert.ok(real.includes("const cut = await holdCut(take, t + HOLD_LAST_AT);\n              if (!cut) { uncut = t; break; }"));
  // the clip is the cut take; the frame handed on is that real frame — and the last frame of the clip, so the next shot CONTINUES it
  assert.ok(real.includes("clips[at] = cut;\n              prevFrameUrl = frame; lastClipFrame = frame; twoFrame = frame;\n              seen = read; kept = true;"));
  assert.ok(ENG.includes("const continues = i > 0 && !!lastClipFrame && seedAbs === abs(lastClipFrame);"), "what makes the join seamless");
  // a real last frame of the two: kept as the place's latest still, as any is (`twoLost` is never set here)
  assert.equal(count(BLOCK, "twoLost"), 0);
});

test("the engine: (2) asked whether both are in it, then drawn again from the frame and the two portraits — never the place's picture", () => {
  const draw = BLOCK.slice(BLOCK.indexOf("              // (2) THE SAME INSTANT DRAWN AGAIN"), BLOCK.indexOf("              holdNote = holdSaid({ read: lost, back, noCut, uncut, present, drawn: made });"));
  assert.ok(draw.length > 400);
  assert.ok(draw.includes("const photo = !drawn && !cartoon && !!spkA && !!spkB && !!faceFor(spkA) && !!faceFor(spkB) && !creatureNamed(spkA) && !creatureNamed(spkB);"));
  const asked = draw.indexOf("present = holdPresentRead(await readWith(abs(prevFrameUrl), holdPresentAsk({ a: bibleFor(spkA), b: bibleFor(spkB) }), 8));");
  const gate = draw.indexOf("if (present === true) {");
  // (round 15, the integration review: the hold's ask is named faceAsk — story-picture.test.ts counts exactly 4 `fitStoryPrompt(ask)` Seedream asks)
  const drawnAt = draw.indexOf("[\"google/nano-banana-pro\", { prompt: faceAsk, image_input: faces, aspect_ratio: aspect, output_format: \"jpg\", resolution: \"2K\" }],");
  assert.ok(asked > 0 && gate > asked && drawnAt > gate, "asked first; drawn only when both are in it");
  assert.ok(draw.includes("[\"bytedance/seedream-4.5\", { prompt: fitStoryPrompt(faceAsk), image_input: faces, aspect_ratio: aspect, size: \"2K\", max_images: 1 }],"), "the Seedream rung is handed the fitted ask");
  assert.ok(draw.includes("if (!faceAsk || pic) break;"));
  assert.ok(draw.includes("const faces = [abs(prevFrameUrl)!, faceFor(spkA)!, faceFor(spkB)!];"), "the frame, then the two portraits");
  // (RAISED ON PURPOSE — the owner, 2026-12-06: 'millions of films … all realms' — overfit audit §3.10; it was
  //  `kept: stateNow(stateAt(i + 1)) });` — "Nobody smiles." in every genre's hand-off. Now the film's `horror` is passed.)
  assert.ok(draw.includes("const faceAsk = holdFacesAsk({ a: spkA, b: spkB, sides: [spkA, spkB].map((n) => ({ name: n, side: sideFor(n) })), wears: { a: wornBy[nameKey(spkA)], b: wornBy[nameKey(spkB)] }, kept: stateNow(stateAt(i + 1)), horror });"));
  assert.ok(!BLOCK.includes("master"), "the place's own picture is never handed to the edit");
  assert.ok(draw.includes("const got = await removeLetterbox(await persistRemote(await repRun(model, input, 180_000), \"jpg\"));\n                      pic = got ? (await clothedOrDropped(got, aspect)) || \"\" : \"\";"));
  assert.ok(draw.includes("faced = holdHandedOn(pic, pic ? await whoSeen(pic) : null);"), "kept only on a positive both-read");
  // (the counted texts elsewhere are not written here)
  assert.equal(count(ENG, "await whoSeen(prevFrameUrl);"), 1);
  assert.equal(count(ENG, "`testmovie-${i}-again`"), 1);
  assert.equal(count(ENG, "[\"google/nano-banana-pro\", { prompt: towardAsk, image_input: towardInput, aspect_ratio: aspect, output_format: \"jpg\", resolution: \"2K\" }],"), 2);
});

test("the engine: the drawn instant is handed to the next shot only — the pinned fallback after it, `twoLost` true", () => {
  const lost = ENG.slice(LOST_AT, BRANCH_END);
  assert.ok(lost.startsWith("      if (!kept) {\n        twoLost = true;\n        const still = sighted ? sightings[i]?.url || \"\" : \"\";\n        const back = faced || (sighted\n"));
  assert.ok(lost.includes("          ? (still && bothSeen(await whoSeen(still)) ? still : \"\") || twoBefore || master.url\n          : (carryOn ? placeLeft(i + 1) || shownAt(i + 1) : \"\") || master.url);\n        prevFrameUrl = back; twoFrame = back;\n      }\n"));
  assert.ok(lost.includes("NOT handed on — the next shot starts from ${faced ? \"the same instant, drawn again with both faces in (a straight cut — ACTED_HOLD_HANDON)\" : sighted && prevFrameUrl === sightings[i]?.url ? \"the sighting's own still\" : \"the place's picture of the two\"}"));
  // never the place's latest still: the pinned guard keeps a lost frame out by `twoLost`
  assert.ok(ENG.includes("if (carryOn && master?.url && prevFrameUrl && !soloName && !runSolo && !single && !overShoulder && !twoLost && !(sightHold && sighted)) {"));
});

test("the engine: (4) the record — `hold`, its own key; the `handOn` count and the restart rule untouched; one log line", () => {
  assert.equal(count(ENG, "lookNote(i, \"hold\","), 1);
  assert.equal(count(ENG, "lookNote(i, \"handOn\","), 3, "tests/acted-round14-handon.test.ts — not raised");
  assert.ok(ENG.includes("/^lost a face/.test(shotLooks[i - 1]?.handOn || \"\")"), "the restart rule reads `handOn` only");
  assert.ok(!ENG.includes("shotLooks[i - 1]?.hold"));
  assert.ok(BLOCK.includes("          console.log(`[testmovie] shot ${i + 1}: wordless — its last frame ${holdNote} (ACTED_HOLD_HANDON)`);\n        }\n        if (holdNote) lookNote(i, \"hold\", holdNote);"));
});

test("the switch off: nothing read, cut, drawn or noted — `faced` stays \"\", and every line it reaches gives what it gave", () => {
  // everything new in the branch is inside the one block the switch opens (`faced` declared "" at its head), except two readings
  // of `faced` — "" with it off (its code only: the comment above the block names the helpers it calls)
  const outside = BRANCH.replace(BLOCK, "").split("\n").filter((l) => !l.trim().startsWith("//")).join("\n");
  assert.equal(count(outside, "faced"), 2);
  assert.ok(BLOCK.startsWith("      let faced = \"\";\n      if (holdHandOnOn() && !sighted) {\n"));
  assert.equal(count(outside, "hold("), 0);
  for (const name of ["holdFrame", "holdCut", "holdBackTimes", "holdPresentAsk", "holdFacesAsk", "holdHandedOn", "holdSaid", "holdBackWhyNot", "HOLD_LAST_AT"]) {
    assert.equal(count(outside, name), 0, `${name} only inside the switch's block`);
  }
  // `faced || (…)` and `faced ? … : …` with faced "" are the expressions they wrap; `(…)` is the whole old fallback
  assert.ok(outside.includes("const back = faced || (sighted"));
  // the old lines the round-6 tests pin, all still here
  for (const pinned of [
    "let seen = await whoSeen(prevFrameUrl, heldWho);",
    "let kept = bothSeen(seen) && !(holding && seen?.figure === false);",
    "? (still && bothSeen(await whoSeen(still)) ? still : \"\") || twoBefore || master.url",
    "prevFrameUrl = back; twoFrame = back;",
  ]) assert.ok(BRANCH.includes(pinned), pinned);
  // the branch's own read of the take's last frame is made before the block and is never made again inside it
  assert.equal(count(BLOCK, "whoSeen(prevFrameUrl"), 0);
});
