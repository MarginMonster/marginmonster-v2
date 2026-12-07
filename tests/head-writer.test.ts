import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { headWriterAsk, takeHeadWriter } from "../app/lib/head-writer.ts";

const SCRIPT = [
  { caption: "OMAR: Buongiorno, è un piacere di conoscerla.", visual: "Omar greets the client." },
  { visual: "A close-up of a coffee cup.", beat: "insert" },
  { caption: "THE CLIENT: I understood every word.", visual: "The client smiles." },
];

test("the head writer is asked to hold the premise, make it follow, make it land (funny for a comedy) — and keep the shape", () => {
  const ask = headWriterAsk({ idea: "A man who speaks no Italian pretends to", genre: "Comedy Film", cast: ["OMAR, a man", "THE CLIENT, an Italian woman"], scenes: SCRIPT, seconds: 52 });
  assert.match(ask, /THE PREMISE HOLDS/);
  assert.match(ask, /it is GENUINELY FUNNY/);
  assert.match(ask, /CALLBACK/);
  assert.match(ask, /exactly 3 shots/);
  assert.match(ask, /2\. VISUAL: A close-up of a coffee cup\.\n   LINE: \(nobody speaks\)/);
  assert.doesNotMatch(headWriterAsk({ idea: "x", genre: "Drama", cast: [], scenes: SCRIPT }), /FUNNY/);
});

test("a rewrite is taken only where it keeps the shape: same count, same speaker, a silent shot silent, no much longer line", () => {
  const took = takeHeadWriter(SCRIPT, { problems: ["Omar speaks correct Italian"], shots: [
    { line: "Buono... giorno-ah? Io sono... pizza?", visual: "Omar greets the client." },
    { line: "This should never be spoken", visual: "A close-up of a coffee cup." },
    { line: "THE CLIENT: I understood every single word you whispered, both of you, from the very first word you said in that hallway outside.", visual: "The client smiles." },
  ] });
  assert.equal(took.scenes[0].caption, "OMAR: Buono... giorno-ah? Io sono... pizza?");
  assert.equal(took.scenes[1].caption, undefined, "a silent shot stays silent");
  assert.equal(took.scenes[2].caption, "THE CLIENT: I understood every word.", "a much longer line is not taken");
  assert.equal(took.changed, 1);
  assert.deepEqual(took.problems, ["Omar speaks correct Italian"]);
  assert.equal(takeHeadWriter(SCRIPT, { problems: [], shots: [{ line: "x", visual: "y" }] }).changed, 0, "a different count: as written");
  assert.equal(takeHeadWriter(SCRIPT, null).scenes.length, 3);
});

test("the engine runs the pass on lean films only, and any trouble leaves the script as written", () => {
  const src = readFileSync(new URL("../app/lib/film-engine.server.ts", import.meta.url), "utf8");
  assert.ok(src.includes("if (freeLines && list.length) {"));
  assert.ok(src.includes("const took = takeHeadWriter(list, JSON.parse(raw));"));
  assert.ok(src.includes("} catch (e) { console.error(`[film] head writer pass skipped:"));
});

test("the head writer runs on Claude Opus 5 with thinking off (a forced tool call needs it; Opus 5.5 refuses forced tool calls)", () => {
  const src = readFileSync(new URL("../app/lib/film-engine.server.ts", import.meta.url), "utf8");
  assert.ok(src.includes('model: "claude-opus-5", maxTokens: 4000,'));
  const api = readFileSync(new URL("../app/lib/anthropic.server.ts", import.meta.url), "utf8");
  assert.ok(api.includes('if (!model.startsWith("claude-sonnet-5") && model !== "claude-opus-5") return {};'));
});

test("nobody outside the cast is seen (\"The Client Arrives Monday\": an uncast man in a navy suit walked into the ending twice)", async () => {
  const ask = headWriterAsk({ idea: "x", genre: "Comedy Film", cast: ["OMAR, a man"], scenes: SCRIPT });
  assert.match(ask, /Every person a VISUAL shows is one of THE CAST/);
  const { FIGURE_PRESENT } = await import("../app/lib/natural-lines.ts");
  assert.match(FIGURE_PRESENT, /NOBODY ELSE IS EVER SEEN/);
});
