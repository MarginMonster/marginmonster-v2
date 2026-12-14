import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { castUnnamed, personCalled, threatCalled, threatsToUnname, unnameThreat } from "../app/lib/premise-rules.ts";
import { namesSaid, takeToldCaptions, toldMatchAsk } from "../app/lib/told-truth.ts";

/* 2026-12-14 — TEST: the owner's test avatar Daniel and the roster's The Keeper. The owner: "The narrator shouldn't be
 * saying the actors names I don't think". */
const scenes = [
  { visual: "WIDE: Daniel pushes a trolley down the dark ward.", caption: "Daniel had worked nights for eleven years." },
  { visual: "CLOSE: Daniel looks up at The Keeper at the end of the corridor.", caption: "Then Daniel saw The Keeper waiting by bed fourteen." },
  { visual: "A DETAIL: a pillow pressed flat.", caption: "The pillow was still warm." },
];
const called = (n: string) => (n === "The Keeper" ? threatCalled("a hooded figure with a bone skull face") : personCalled("a man in his forties, a porter"));

test("the writer is told: the actors' names are for the VISUALs only", () => {
  const line = castUnnamed(["Daniel"]);
  assert.ok(line.startsWith("THE ACTORS' NAMES ARE NEVER SAID: \"Daniel\" is the name of the actor playing the part"));
  assert.ok(line.includes("the VISUALs use it, no CAPTION ever does") && line.includes("from the NAMES hand"), "an invented name is the dealt hand's");
  assert.equal(castUnnamed([]), "");
  const fe = readFileSync(new URL("../app/lib/film-engine.server.ts", import.meta.url), "utf8");
  assert.ok(fe.includes("const toldUnsaid = narrated && storyFormat ? threatsToUnname(picked.map((c) => c.name), typedIdea)"), "every genre, Pictures and Video alike");
  assert.ok(fe.includes("(toldPeopleUnsaid.length ? `${castUnnamed(toldPeopleUnsaid)}\\n` : \"\") +"));
});

test("a caption that says an actor's name is rewritten once, in the told-match call", () => {
  assert.deepEqual(scenes.map((s) => namesSaid(s.caption, ["Daniel", "The Keeper"])), [["Daniel"], ["Daniel", "The Keeper"], []]);
  const q = toldMatchAsk(scenes, ["Daniel", "The Keeper"]);
  assert.ok(q.includes("Scenes 1, 2 say one in the CAPTION: rewrite that CAPTION so it says none of them"));
  assert.ok(q.includes(`"caption": the rewritten CAPTION for a scene that says an actor's name, else ""`));
  assert.equal(toldMatchAsk(scenes), toldMatchAsk(scenes, []), "no names: asked as before");
  assert.ok(!toldMatchAsk(scenes).includes("ACTORS' NAMES"));
  const answer = [
    { fits: true, visual: "", caption: "The porter had worked nights for eleven years." },
    { fits: true, visual: "", caption: "Then Daniel saw it." }, // still says the name, and too short: not taken
    { fits: true, visual: "", caption: "" },
  ];
  const out = takeToldCaptions(scenes, answer, ["Daniel", "The Keeper"], called, unnameThreat);
  assert.equal(out[0], "The porter had worked nights for eleven years.");
  assert.equal(out[1], "Then the man saw the figure waiting by bed fourteen.", "the code net: what each one is");
  assert.equal(out[2], "The pillow was still warm.", "a caption with no name is never touched");
  for (const c of out) assert.deepEqual(namesSaid(c, ["Daniel", "The Keeper"]), []);
});

test("the maker's own idea keeps a name it uses on purpose", () => {
  assert.deepEqual(threatsToUnname(["Daniel", "OMAR"], "Daniel finds a note under his door"), ["OMAR"]);
  assert.equal(personCalled("a young woman, a night nurse"), "the woman");
  assert.equal(personCalled(""), "someone");
});
