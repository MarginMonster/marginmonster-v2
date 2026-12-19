import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { coldReadAsk, coldReadNote, headWriterAsk, takeHeadWriter } from "../app/lib/head-writer.ts";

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
  assert.ok(src.includes("const took = takeHeadWriter(list, JSON.parse(raw), headCast, { lean: asWritten, creatures: threatNames });") && src.includes("const headCast = [...(cast || []).map(String), ...picked.filter("), "the chosen creature is in the cast it checks against (12-17)");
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

test("the cold read (\"Three Car Lengths\": not understandable without the prompt): a reader without the idea, whose misreading goes to the head writer", () => {
  const ask = coldReadAsk({ genre: "Comedy", scenes: SCRIPT });
  assert.ok(!ask.includes("THE IDEA"), "the cold reader never sees the idea");
  assert.ok(ask.includes("OMAR: \"Buongiorno"));
  // followed it, saw a joke: nothing to hand on
  assert.equal(coldReadNote({ story: "x", point: "He thinks she is the critic.", lost: [] }, "Comedy"), "");
  // lost somewhere — or no joke seen in a comedy: handed on
  assert.ok(coldReadNote({ story: "An interview.", point: "none I could see", lost: [] }, "Comedy").includes("They took the joke to be: none I could see"));
  const note = coldReadNote({ story: "An interview.", point: "?", lost: ["what \"you waved\" refers to"] }, "Drama");
  assert.ok(note.includes("They were lost at: what \"you waved\" refers to"));
  const again = headWriterAsk({ idea: "He cut her off in traffic; she is the interviewer", genre: "Comedy", cast: ["OMAR"], scenes: SCRIPT, coldRead: note });
  assert.ok(again.includes("THE COLD READ") && again.includes("you waved"));
  assert.ok(headWriterAsk({ idea: "i", genre: "Comedy", cast: [], scenes: SCRIPT }).includes("IS SAID OUTRIGHT in the first two lines"));
  const engine = readFileSync(new URL("../app/lib/film-engine.server.ts", import.meta.url), "utf8");
  assert.ok(engine.includes("coldReadAsk({ genre: genreName, scenes: list })") && engine.includes("coldRead: note"));
});

test("a talking film that came back all silent (\"Two Men Lifting\"): the head writer gives the silent shots lines, spoken by the cast only", () => {
  const silent = [{ visual: "Mei reads the sheet." }, { visual: "Omar lifts a panel." }, { visual: "The panel falls." }, { caption: "OMAR: Ow.", visual: "Omar rubs his foot." }];
  assert.ok(headWriterAsk({ idea: "i", genre: "Comedy", cast: ["MEI", "OMAR"], scenes: silent }).includes("THIS SCRIPT IS ALMOST ALL SILENT"));
  const took = takeHeadWriter(silent, { problems: [], shots: [
    { speaker: "Mei", line: "Step one: a sad man near some wood.", visual: "Mei reads the sheet." },
    { speaker: "THE LANDLORD", line: "Who are you?", visual: "Omar lifts a panel." },
    { speaker: "", line: "", visual: "The panel falls." },
    { speaker: "OMAR", line: "Ow. Ow ow.", visual: "Omar rubs his foot." },
  ] }, ["MEI, a woman in her thirties", "OMAR"]);
  assert.equal(took.scenes[0].caption, "MEI: Step one: a sad man near some wood.");
  assert.equal(took.scenes[1].caption, undefined, "nobody outside the cast is given a line");
  assert.equal(took.scenes[2].caption, undefined);
  assert.equal(took.scenes[3].caption, "OMAR: Ow. Ow ow.");
  // a film that already talks: a silent shot stays silent
  const talky = [{ caption: "MEI: Hi.", visual: "a" }, { caption: "OMAR: Hey.", visual: "b" }, { visual: "c" }];
  const kept = takeHeadWriter(talky, { problems: [], shots: [{ speaker: "MEI", line: "Hi.", visual: "a" }, { speaker: "OMAR", line: "Hey.", visual: "b" }, { speaker: "MEI", line: "Words.", visual: "c" }] }, ["MEI", "OMAR"]);
  assert.equal(kept.scenes[2].caption, undefined);
});

test("what a line points at is in its shot (\"Level Four, Probably\": \"that's a motorbike\" while he stood at a car — muddy to watch)", () => {
  const ask = headWriterAsk({ idea: "i", genre: "Comedy", cast: ["MEI", "OMAR"], scenes: [{ caption: "MEI: Omar, that's a motorbike.", visual: "Omar touches a silver car." }] });
  assert.ok(ask.includes("WHAT A LINE POINTS AT IS IN ITS SHOT") && ask.includes("puts the speaker and the one they talk to AT that thing"));
});

test("drama notes (\"Half of Nothing Left\"): one full-swing moment set up early; a thing the story turns on named concretely, in focus", () => {
  const drama = headWriterAsk({ idea: "i", genre: "Drama", cast: ["RAJ", "DESMOND"], scenes: [{ caption: "RAJ: Take it.", visual: "Raj hands over the money." }] });
  assert.ok(drama.includes("ONE FULL-SWING MOMENT") && drama.includes("made clear early"));
  assert.ok(drama.includes("NAMED CONCRETELY") && drama.includes("never \"the money\""));
  assert.ok(!headWriterAsk({ idea: "i", genre: "Comedy", cast: [], scenes: [] }).includes("ONE FULL-SWING MOMENT"), "comedy keeps its own rule");
});

import { fitAsk, takeFit } from "../app/lib/head-writer.ts";

test("the fit (\"Hitting the correct length needs fixed\"): a script over the length asked is cut — shots dropped, lines only shortened, the last kept", () => {
  const s = [
    { caption: "RAJ: Dad's watches. You're the elder, brother — pick first.", visual: "a" },
    { caption: "DESMOND: This one. The plastic one. That's all I want.", visual: "b" },
    { visual: "Raj grips the gold watch, then lets go.", beat: "react" },
    { caption: "RAJ: Take them. All of them. You've got the one that matters.", visual: "d" },
  ];
  assert.ok(fitAsk({ idea: "i", genre: "Drama", scenes: s, runs: 38, target: 23 }).includes("runs about 38 seconds; the length asked is 23 seconds"));
  const fit = takeFit(s, { shots: [
    { keep: true, line: "Dad's watches. You pick first." },
    { keep: true, line: "This one. The plastic one. That's all I want, honestly, nothing else." }, // longer: not taken
    { keep: false, line: "" },
    { keep: false, line: "Take them." }, // the last line is never dropped
  ] });
  assert.equal(fit.dropped, 1);
  assert.equal(fit.scenes.length, 3);
  assert.equal(fit.scenes[0].caption, "RAJ: Dad's watches. You pick first.");
  assert.equal(fit.scenes[1].caption, s[1].caption);
  assert.equal(fit.scenes[2].caption, "RAJ: Take them.");
  // a count that does not match: as it was
  assert.equal(takeFit(s, { shots: [{ keep: false, line: "" }] }).scenes.length, 4);
  const engine = readFileSync(new URL("../app/lib/film-engine.server.ts", import.meta.url), "utf8");
  assert.ok(engine.includes("if (runs > asked * 1.1 && runs - asked >= 4) {"));
});

test("close-ups only of simple things (\"The Ring He Wore\": the wrench and the battery were not realistic)", () => {
  const ask = headWriterAsk({ idea: "i", genre: "Thriller", cast: ["ISLA", "COLE"], scenes: [{ caption: "ISLA: Hi.", visual: "Cole works a wrench on the battery." }] });
  assert.ok(ask.includes("CLOSE-UPS ONLY OF SIMPLE THINGS") && ask.includes("never machinery, an engine bay, a battery, wiring, or hands working a tool"));
});

test("the review may hand a line to the cast member it belongs to, and move a shot to a place the script already uses (12-17)", () => {
  const shots = [
    { caption: "MEI: Gold star. Flat box, basement shelf.", visual: "living room", where: "a cozy living room" },
    { caption: "DANIEL: Christ. It's an icebox down here.", visual: "his breath fogs", where: "a cozy living room" },
    { caption: "DANIEL: Shelf by the stairs. It's marked.", visual: "Mei calls down the stairs", where: "a cold basement" },
  ];
  const answer = { problems: ["icebox line in the living room", "Daniel tells himself where the box is"], shots: [
    { speaker: "MEI", line: "Gold star. Flat box, basement shelf.", visual: "living room", where: "a cozy living room" },
    { speaker: "DANIEL", line: "Christ. It's an icebox down here.", visual: "his breath fogs", where: "a cold basement" },
    { speaker: "MEI", line: "Shelf by the stairs. It's marked.", visual: "Mei calls down the stairs", where: "a castle" },
  ] };
  const took = takeHeadWriter(shots, answer, ["DANIEL, a bearded man", "MEI, a young woman", "Lullaby — a black-eyed woman"]);
  assert.equal(took.scenes[1].where, "a cold basement", "moved to where it happens");
  assert.equal(took.scenes[2].caption, "MEI: Shelf by the stairs. It's marked.", "given to the one who knows");
  assert.equal(took.scenes[2].where, "a cold basement", "never to a place the script does not use");
});

test("round 33: a picture the head writer moves takes its line with it", () => {
  const before = [
    { caption: "JAMAL: Why's it so cold down here?", visual: "Jamal at the tree." },
    { visual: "Jamal pulls the cord." },
    { caption: "JAMAL: That's not a mask.", visual: "Jamal looks at the shelves." },
  ];
  const took = takeHeadWriter(before, { problems: [], shots: [
    { speaker: "", line: "", visual: "Jamal hangs an ornament on the tree." },
    { speaker: "JAMAL", line: "Why's it so cold down here?", visual: "Jamal steps off the bottom stair, rubbing his arms." },
    { speaker: "", line: "", visual: "Jamal scans the plain boxes on the shelves." },
  ] }, ["JAMAL", "VALENTINA"]);
  assert.equal(took.scenes[0].caption, "");
  assert.equal(took.scenes[1].caption, "JAMAL: Why's it so cold down here?");
  assert.equal(took.scenes[2].caption, "");
});

test("round 33: the line check moves a line to the shot it fits, never over another line", async () => {
  const { takeLineFit, lineFitAsk } = await import("../app/lib/head-writer.ts");
  const s = [
    { caption: "JAMAL: Tinsel... there. The star.", visual: "Jamal walks down the stairs." },
    { visual: "Jamal lifts the gold star from a box." },
    { caption: "JAMAL: Hello?", visual: "Jamal looks around." },
  ];
  assert.ok(lineFitAsk(s).includes("RIGHT picture"));
  const r = takeLineFit(s, { moves: [{ from: 1, to: 2 }, { from: 3, to: 1 }] });
  assert.equal(r.scenes[0].caption, "JAMAL: Hello?");
  assert.equal(r.scenes[1].caption, "JAMAL: Tinsel... there. The star.");
  assert.equal(r.scenes[2].caption, "", "a line moved away leaves its shot silent; its target 1 had been emptied, so it lands there");
});

test("round 37: a shot the head writer moves is placed by its WHERE's label when the wording differs", async () => {
  const { takeHeadWriter } = await import("../app/lib/head-writer.ts");
  const scenes = [
    { visual: "Wide: JAMAL at the tree.", caption: "", where: "the living room, a sofa, a tree" },
    { visual: "Wide: JAMAL by the shelves.", caption: "", where: "the basement, a family storage basement: shelves" },
    { visual: "Wide: VALENTINA at the tree.", caption: "", where: "the living room, a sofa, a tree" },
  ];
  const out = takeHeadWriter(scenes, { problems: [], shots: [
    { speaker: "", line: "", visual: "", where: "" },
    { speaker: "", line: "", visual: "", where: "" },
    { speaker: "", line: "", visual: "Wide: JAMAL stumbles back against the shelves.", where: "the basement, a family storage basement with open stairs and one bare bulb" },
  ] }, ["JAMAL", "VALENTINA"]);
  assert.equal(out.scenes[2].where, "the basement, a family storage basement: shelves");
});
