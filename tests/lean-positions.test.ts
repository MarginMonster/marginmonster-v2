// (these tests pin the calls as they were cut before ONE TAKE — lean-scenes.ts → oneTake)
process.env.LEAN_ONE_TAKE ??= "off";
// WHERE THINGS AND PEOPLE ARE (12-19, the laundromat — the owner: "That dryer door that opened was floating"; "They were at the
// window looking through then the monster shifted to inside, but they were not at the window anymore"). Each take is filmed
// apart, so where a person stands and what a thing is part of is carried from shot to shot by the words alone.
import { test } from "node:test";
import assert from "node:assert/strict";
import { LEAN_BRIEF_RULES_BEFORE, leanRulesFor } from "../app/lib/lean-brief.ts";
import { guidePrompt, leanCalls, povPlain } from "../app/lib/lean-scenes.ts";

test("the writer is told where a thing is and that everyone stays put — every genre, and today's engine's rules untouched", () => {
  for (const o of [{ genre: "horror", creature: true }, { genre: "comedy" }, { genre: "romance" }, { genre: "mystery" }]) {
    const r = leanRulesFor(o);
    assert.match(r, /An object is shown where it really is, on what holds it: "Close on the door of one locker in the row along the wall"\./, o.genre);
    assert.match(r, /10\. EVERYONE STAYS WHERE THEY ARE until a shot shows them move\. Each VISUAL says where each person in it is and which way they face \(at the sink, facing the back door\)\. A Wide shows everyone who is in that room; to leave one of them out, make the shot what they see \("JAMAL's POV:"\) or close on one thing\./, o.genre);
    assert.doesNotMatch(r, /Say which way they face or move/, o.genre);
  }
  // (the film today's engine makes keeps its rules word for word)
  assert.match(LEAN_BRIEF_RULES_BEFORE, /Say which way they face or move|EVERY SHOT SHOWS/);
});

test("a POV is what they see: the owner of the eyes is not named to the take", () => {
  assert.equal(povPlain("MEI's POV: down the row of dryers, THE KEEPER stands at the far end."), "POV: down the row of dryers, THE KEEPER stands at the far end.");
  assert.equal(povPlain("THE KEEPER’s POV: the two of them at the window."), "POV: the two of them at the window.");
  // (over someone's shoulder keeps them — they are in that shot)
  assert.equal(povPlain("Over MEI's shoulder: the dryer door swings open."), "Over MEI's shoulder: the dryer door swings open.");
  const was = process.env.LEAN_POV_OWNER;
  process.env.LEAN_POV_OWNER = "off";
  try { assert.equal(povPlain("MEI's POV: the window."), "MEI's POV: the window."); } finally { if (was === undefined) delete process.env.LEAN_POV_OWNER; else process.env.LEAN_POV_OWNER = was; }
});

const PEOPLE = [
  { name: "DANIEL", id: "own-daniel", look: "a heavyset bearded man in a trucker cap and a grey hoodie" },
  { name: "MEI", id: "mei" },
  { name: "THE KEEPER", id: "keeper", creature: true },
];
const WHERE = "Laundromat: folding table, row of dryers, front glass window, night street outside";
const SCRIPT = [
  { visual: "Medium: at the folding table, DANIEL and MEI fold towels, facing each other.", where: WHERE, caption: "MEI: Last load.", secs: 3 },
  { visual: "Close on the door of one dryer in the row along the wall: it swings open by itself.", where: WHERE, secs: 3 },
  { visual: "At the folding table, MEI freezes and turns toward the front window, eyes wide.", where: WHERE, caption: "MEI: Daniel... the window.", secs: 3 },
  { visual: "MEI's POV: through the front window, THE KEEPER stands still on the sidewalk outside, staring in.", where: WHERE, secs: 3 },
  { visual: "At the folding table, DANIEL turns toward the front window. Through the glass the sidewalk is empty.", where: WHERE, caption: "DANIEL: What? There's nothing.", secs: 3 },
  { visual: "DANIEL's POV: down the row of dryers, THE KEEPER stands at the far end, inside now.", where: WHERE, secs: 3 },
  { visual: "At the folding table, MEI screams and grabs DANIEL's arm as THE KEEPER glides toward them down the row of dryers.", where: WHERE, caption: "MEI: Daniel!", secs: 3 },
];

test("a POV shot reaches the take as \"POV:\", without the face of the one whose eyes it is", () => {
  const calls = leanCalls({ scenes: SCRIPT, people: PEOPLE, genre: "horror", targetSeconds: 21 } as never);
  const shotLines = calls.flatMap((c) => guidePrompt(c, "horror").split("\n").filter((l) => /^\d+–\d+ s:/.test(l)));
  const pov = shotLines.filter((l) => /POV/.test(l));
  assert.ok(pov.length >= 2, shotLines.join("\n"));
  for (const l of pov) {
    assert.match(l, /^\d+–\d+ s: POV: /, l);
    assert.doesNotMatch(l, /MEI|DANIEL|@Element\d+['’]s POV/, l);
  }
  // (the shot of Daniel's eyes is told only the creature is in it, even in a take that has Daniel in its next shot)
  const danielsEyes = pov.find((l) => /down the row of dryers/.test(l)) || "";
  assert.doesNotMatch(danielsEyes, /says/);
});
