/* ROUND 15 · FALSE DEEDS (ACTED_DEED_NOUNS) — the twelfth film, "The Pillow's Secret" (2026-12-05; tests/fixtures/twelfth-script.json
 * is its script as the writer gave it: each scene's visual, where, caption, beat, solo, tone, feel, thing and reads; its WHERE is
 * the place's own words, as the engine was handed them).
 *
 * The corridor's clock, the stranger's arm and the second clock (shots 6 to 9) came from a FALSE DEED: deedOf read the NOUN in
 * "…their footsteps echoing under the humming fluorescent lights" as the deed word "lights", and shot 6's take was handed an END
 * picture of the deed done — "the hand that did it still on it" — on the only thing there, the clock. Now a deed word with an
 * article, a possessive or a describing word right before it is blanked in what deedOf READS (the word before it stays, so
 * "turns the lights off" is still a deed); the words handed on are the scene's own. The engine says, on its log and on the shot's
 * record (lookNote "deed"), when that is what turned a deed away. =off: as before — every answer the same. Pure. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { clipEvent, deedNounOf, deedNounsBlanked, deedNounsOn, deedOf } from "../app/lib/acted-staging.ts";

type Scene = { visual: string; caption?: string; where?: string; beat?: string; solo?: string; tone?: string; feel?: string; thing?: string; reads?: string };
const here = path.dirname(fileURLToPath(import.meta.url));
const TWELFTH = JSON.parse(fs.readFileSync(path.join(here, "fixtures", "twelfth-script.json"), "utf8")) as Scene[];
const ELEVENTH = JSON.parse(fs.readFileSync(path.join(here, "fixtures", "eleventh-script.json"), "utf8")) as Scene[];
const ENG = fs.readFileSync(path.join(here, "..", "app", "lib", "film-dialogue.server.ts"), "utf8").replace(/\r\n/g, "\n");
const PAIR = ["VALENTINA", "JAMAL"];
const ON = {};
const OFF = { ACTED_DEED_NOUNS: "off" };
const SHOT6 = "Valentina and Jamal walk together down the corridor, their footsteps echoing under the humming fluorescent lights.";

test("the switch: ACTED_DEED_NOUNS on unless off", () => {
  assert.equal(deedNounsOn({}), true);
  assert.equal(deedNounsOn({ ACTED_DEED_NOUNS: "on" }), true);
  assert.equal(deedNounsOn({ ACTED_DEED_NOUNS: "off" }), false);
  assert.equal(deedNounsOn({ ACTED_DEED_NOUNS: " OFF " }), false);
});

test("the fixture is the twelfth film's thirteen scenes", () => {
  assert.equal(TWELFTH.length, 13);
  assert.equal(TWELFTH[5].visual, SHOT6);
  assert.deepEqual(TWELFTH.map((s) => s.beat), ["hold", "two", "over", "single", "hold", "two", "single", "insert", "two", "single", "insert", "two", "reveal"]);
  assert.equal(TWELFTH[7].reads, "2:30");
  assert.deepEqual(TWELFTH.map((s) => s.solo || ""), ["", "", "", "", "", "", "", "", "", "VALENTINA", "VALENTINA", "", ""]);
});

test("shot 6: 'under the humming fluorescent lights' is a thing there, not a deed — and was one before", () => {
  // (round 15, the integration review: with no env given the switch is read from process.env — a run with ACTED_DEED_NOUNS=off
  // gets the off answer there, as it should; the on and off answers themselves are pinned just below)
  assert.deepEqual(deedOf(SHOT6, PAIR), deedNounsOn() ? null : { words: SHOT6, by: "VALENTINA" });
  assert.equal(deedOf(SHOT6, PAIR, ON), null);
  // (off: the false deed of the twelfth film, word for word as before)
  assert.deepEqual(deedOf(SHOT6, PAIR, OFF), { words: SHOT6, by: "VALENTINA" });
  // (only the deed word is blanked in what is read; the word before it stays)
  assert.equal(deedNounsBlanked(SHOT6), "Valentina and Jamal walk together down the corridor, their footsteps echoing under the humming fluorescent .");
  assert.equal(deedNounOf(SHOT6, PAIR), "fluorescent lights");
});

test("lights that are lights: none; a hand that lights something: a deed", () => {
  for (const words of [
    "The lights flicker as Valentina and Jamal stand at the nurses' station.",
    "the lights flicker as Valentina and Jamal stand at the nurses' station",
    "Valentina and Jamal stand frozen as the overhead lights buzz and dim.",
    "Jamal and Valentina sit under the string lights of the porch, laughing.",
  ]) {
    assert.equal(deedOf(words, PAIR, ON), null, words);
    assert.ok(deedOf(words, PAIR, OFF), `a deed before: ${words}`);
    assert.ok(deedNounOf(words, PAIR), words);
  }
  assert.deepEqual(deedOf("Valentina lights a candle on the table while Jamal watches.", PAIR, ON), { words: "Valentina lights a candle on the table while Jamal watches.", by: "VALENTINA" });
  // (the word before the noun stays: "turns the …" is still something a hand finishes)
  assert.ok(deedOf("Jamal turns the lights off while Valentina watches.", PAIR, ON));
  // (a real deed beside a noun stays a deed, its words whole — and nothing was turned away)
  const both = "Valentina and Jamal stand under the neon lights; she sets the cup down.";
  assert.deepEqual(deedOf(both, PAIR, ON), { words: both, by: "VALENTINA" });
  assert.equal(deedNounOf(both, PAIR), "");
  // (what is said is never in it, as before)
  const said = deedOf('Jamal sets the mug down under the harsh lights and says "enough".', PAIR, ON);
  assert.equal(said?.by, "JAMAL");
  assert.ok(!/"/.test(said?.words || ""));
  assert.equal(deedOf("", PAIR, ON), null);
  assert.equal(deedNounOf("", PAIR), "");
  assert.equal(deedNounOf(null, PAIR), "");
});

test("the twelfth script keeps the deeds it had — only shot 6's false one goes", () => {
  const on = TWELFTH.map((s) => deedOf(s.visual, PAIR, ON)?.by ?? null);
  const off = TWELFTH.map((s) => deedOf(s.visual, PAIR, OFF)?.by ?? null);
  // the real deeds: 2 (lifts the wrist), 4 (smooths the blanket — a single: its own picture shows it), 9 (lifts her radio),
  // 10 (pulls back the blanket — the solo stretch), 12 (unfolds the note). Also still found, and never DRAWN by the engine:
  // 1 (ease the door open) and 5 (the door swings shut) are a change of the place (`changing`), 3 is an over (a single),
  // 13 is the reveal — whose "deed" is "catching the light": a noun, but singular, which this round's list does not name.
  assert.deepEqual(on, ["VALENTINA", "VALENTINA", "JAMAL", "VALENTINA", "VALENTINA", null, null, null, "VALENTINA", "VALENTINA", null, "VALENTINA", "VALENTINA"]);
  assert.deepEqual(off, ["VALENTINA", "VALENTINA", "JAMAL", "VALENTINA", "VALENTINA", "VALENTINA", null, null, "VALENTINA", "VALENTINA", null, "VALENTINA", "VALENTINA"]);
  // (each deed's words are the scene's own, on or off)
  TWELFTH.forEach((s, i) => {
    const d = deedOf(s.visual, PAIR, ON);
    if (d) assert.equal(d.words, clipEvent(s.visual, 220), `shot ${i + 1}`);
  });
  // (what turned one away is said for shot 6 alone)
  assert.deepEqual(TWELFTH.map((s) => deedNounOf(s.visual, PAIR)), ["", "", "", "", "", "fluorescent lights", "", "", "", "", "", "", ""]);
});

test("the eleventh script: its first shot's 'fluorescent lights overhead' goes; every other answer stays", () => {
  const on = ELEVENTH.map((s) => deedOf(s.visual, PAIR, ON)?.by ?? null);
  const off = ELEVENTH.map((s) => deedOf(s.visual, PAIR, OFF)?.by ?? null);
  assert.equal(off[0], "VALENTINA");
  assert.equal(on[0], null);
  assert.deepEqual(on.slice(1), off.slice(1));
  // (shot 5 has the lights too, and a real deed beside them: "Jamal lifts his wrist")
  assert.equal(on[4], "JAMAL");
  assert.equal(deedNounOf(ELEVENTH[0].visual, PAIR), "fluorescent lights");
});

test("off is as before: the switch read from process.env when none is given", () => {
  const was = process.env.ACTED_DEED_NOUNS;
  try {
    process.env.ACTED_DEED_NOUNS = "off";
    assert.equal(deedNounsOn(), false);
    for (const s of [...TWELFTH, ...ELEVENTH]) assert.deepEqual(deedOf(s.visual, PAIR), deedOf(s.visual, PAIR, OFF), s.visual);
    assert.deepEqual(deedOf(SHOT6, PAIR), { words: SHOT6, by: "VALENTINA" });
    delete process.env.ACTED_DEED_NOUNS;
    assert.equal(deedNounsOn(), true);
    assert.equal(deedOf(SHOT6, PAIR), null);
  } finally {
    if (was === undefined) delete process.env.ACTED_DEED_NOUNS;
    else process.env.ACTED_DEED_NOUNS = was;
  }
});

test("the engine: deedOf's calls unchanged; what the noun rule turned away is logged and put on the shot's record", () => {
  // (both calls read the switch from process.env — tests/deed.test.ts and acted-round6-picture.test.ts pin the second)
  assert.ok(ENG.includes("const cutDeed = deedOf(eventAt(i), [spkA, spkB]);"));
  const at = ENG.indexOf("const deedFound = deedOf(eventAt(i), [spkA, spkB]);");
  const noun = ENG.indexOf('const deedNoun = !deedFound && deedNounsOn() ? deedNounOf(eventAt(i), [spkA, spkB]) : "";');
  const seen = ENG.indexOf("const doerSeen = !deedFound || !speakerSeenOn() || seedAbs === abs(master.url) || bothSeen(await whoSeen(seedAbs, heldAsk));");
  assert.ok(at > 0 && noun > at && seen > noun, "after the deed is found, before its doer is looked for");
  const block = ENG.slice(noun, seen);
  assert.ok(block.includes('console.log(`[testmovie] shot ${i + 1}: no deed is drawn — "${deedNoun}" is a thing in its words, not something done (ACTED_DEED_NOUNS)`);'));
  assert.ok(block.includes('lookNote(i, "deed", `none - "${deedNoun}" is a thing, not a deed`);'));
  assert.ok(ENG.includes('import { deedNounOf, deedNounsOn } from "./acted-staging";\n'));
  // (off: deedNounsOn() is false — no words are looked at, nothing is logged, the record has no "deed")
  assert.equal(ENG.split("deedNounOf(").length - 1, 1);
});
