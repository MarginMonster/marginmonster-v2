/* A NAME IS SPOKEN ONCE — held in code (app/lib/acted-grammar.ts → namesOnce).
 *
 * The owner, 2026-12-01: "the last 20 generations with Tunde they have trouble pronouncing it" and "Valentina name also
 * keeps getting garbled". One film's transcript heard one name four ways. The writer is told a name is spoken at most
 * once (NAMES_SPOKEN) and the first script written after that still had a name shouted twice in one line. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { namesOnce } from "../app/lib/acted-grammar.ts";

const sc = (caption: string) => ({ visual: "A test ward.", caption });
const said = (r: { scenes: Array<{ caption?: string | null }> }) => r.scenes.map((s) => s.caption);

test("after a name's first spoken use, a later use that only ADDRESSES somebody is taken out of the line", () => {
  const r = namesOnce([
    sc("OMAR: Mei, you checked that chart three times."),
    sc("MEI: Omar! Omar, get in here, please, right now!"),
    sc("OMAR: Read it slow, Mei, I need every word."),
    sc("MEI: She never spoke, Omar."),
  ], ["OMAR", "MEI"]);
  assert.deepEqual(said(r), [
    "OMAR: Mei, you checked that chart three times.",
    "MEI: Omar! Get in here, please, right now!",
    "OMAR: Read it slow, I need every word.",
    "MEI: She never spoke.",
  ]);
  assert.equal(r.cut, 3);
});

test("a name that is part of the sentence stays, a line that is only a name stays, and no label is touched", () => {
  const film = [
    sc("OMAR: Mei, come and look."),
    sc("OMAR: Mei already left the ward, didn't she?"),
    sc("MEI: Omar, wait."),
    sc("MEI: Omar!"),
    sc("OMAR: I told Mei's sister myself."),
    sc(""),
    sc("no label on this one, Mei"),
  ];
  const r = namesOnce(film, ["OMAR", "MEI"]);
  assert.deepEqual(said(r), [
    "OMAR: Mei, come and look.",
    "OMAR: Mei already left the ward, didn't she?",
    "MEI: Omar, wait.",
    "MEI: Omar!",
    "OMAR: I told Mei's sister myself.",
    "",
    "no label on this one, Mei",
  ]);
  assert.equal(r.cut, 0);
  assert.deepEqual(said(namesOnce(film, [])), film.map((s) => s.caption), "nobody's names: nothing is read");
});

test("a word that only contains a name is not a name, and other fields of a scene are kept", () => {
  const r = namesOnce([{ visual: "v", caption: "RAJ: Mei, hold this.", beat: "two" }, { visual: "v2", caption: "RAJ: The meiosis chart, Mei, is upside down.", where: "the test lab" }], ["RAJ", "MEI"]);
  // (the comma before the name stays: it is the breath the line had)
  assert.deepEqual(r.scenes[1], { visual: "v2", caption: "RAJ: The meiosis chart, is upside down.", where: "the test lab" });
  assert.deepEqual(r.scenes[0], { visual: "v", caption: "RAJ: Mei, hold this.", beat: "two" });
});

test("the writer's script goes through it", () => {
  const eng = fs.readFileSync(path.join(process.cwd(), "app", "lib", "film-engine.server.ts"), "utf8");
  assert.ok(eng.includes("const once = namesOnce(list, [...castChosen.map((c) => c.name)") && eng.includes("if (once.cut) { list = once.scenes;"));
});
