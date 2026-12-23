import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SKETCH_MAX, SKETCH_PITCHES, judgeAsk, pitchAsk, sketchBrief, takeJudge, takePitches } from "../app/lib/comedy-room.ts";

const P = { title: "Down On One Knee", game: "every kneel reads as a proposal", opener: "RAJ drops to one knee.", beats: ["she says yes", "the room claps", "he holds up a fork"], punchline: "I dropped my fork.", button: "Can I borrow yours?" };

test("the sketch room (the owner: 'a skit maker — there has to be a punchline'): pitch, judge, and the writer is handed the chosen sketch", () => {
  const ask = pitchAsk({ idea: "a proposal goes wrong", cast: ["RAJ", "KEIKO"], seconds: 30 });
  assert.ok(ask.includes(`Pitch ${SKETCH_PITCHES} DIFFERENT sketches`));
  for (const part of ["ONE GAME", "THE OPENER", "THREE BEATS", "THE PUNCHLINE", "THE BUTTON"]) assert.ok(ask.includes(part), part);
  assert.ok(ask.includes("if the joke needs something that happened before, the opener SAYS it"));
  // taking: a pitch with no game, opener or punchline is dropped
  const pitches = takePitches({ pitches: [P, { title: "x", game: "", opener: "o", beats: [], punchline: "p", button: "" }] });
  assert.equal(pitches.length, 1);
  // the judge is a separate reader who picks by number; out of range → the first
  assert.ok(judgeAsk(pitches).includes("You did not write these"));
  assert.equal(takeJudge(pitches, { pick: 1, why: "w", sharpen: "s" })?.pitch.title, "Down On One Knee");
  assert.equal(takeJudge(pitches, { pick: 9 })?.pitch.title, "Down On One Knee");
  assert.equal(takeJudge([], { pick: 1 }), null);
  // the brief keeps the member's idea first and the sketch as the spine
  const brief = sketchBrief("a proposal goes wrong", { pitch: P, sharpen: "hold the fork up slowly" });
  assert.ok(brief.startsWith("a proposal goes wrong"));
  assert.ok(brief.includes("PUNCHLINE: I dropped my fork.") && brief.includes("SHARPEN: hold the fork up slowly"));
  // the longest sketch, with the longest idea, fits in what the writer is handed (IDEA_MAX + SKETCH_MAX)
  const L = (n: number) => "x".repeat(n);
  const long = takePitches({ pitches: [{ title: L(200), game: L(500), opener: L(500), beats: [L(500), L(500), L(500), L(500)], punchline: L(500), button: L(500) }] });
  assert.ok(sketchBrief(L(1200), { pitch: long[0], sharpen: L(400) }).length <= 1200 + SKETCH_MAX);
  // wired: a lean English comedy, never an episode, with an off switch
  const engine = readFileSync(new URL("../app/lib/film-engine.server.ts", import.meta.url), "utf8");
  assert.ok(engine.includes('if (freeLines && tmpl.key === "comedy" && !series && SKETCH_ROOM_ON())'));
  assert.ok(engine.includes("topic = sketchBrief(topic.slice(0, IDEA_MAX), chosen);") && engine.includes("ideaMax = IDEA_MAX + SKETCH_MAX;"));
});

test("under 20 seconds: an opener, one beat, the punchline — and the idea's own events and ending are kept", () => {
  const ask = pitchAsk({ idea: "she hands him bread as hard as a brick and asks if he likes it", cast: ["JOAN", "OMAR"], seconds: 12 });
  assert.ok(ask.includes("ONE BEAT") && !ask.includes("THREE BEATS") && !ask.includes("THE BUTTON") && ask.includes("KEEP THE IDEA'S OWN EVENTS AND ENDING") && ask.includes("TALK LIKE PEOPLE"));
  const raw = { pitches: [{ title: "T", game: "g", opener: "o", beats: ["a", "b", "c"], punchline: "p", button: "x" }] };
  const [short] = takePitches(raw, 12), [long] = takePitches(raw, 30);
  assert.deepEqual([short.beats, short.button, long.beats.length, long.button], [["a"], "", 3, "x"]);
  const brief = sketchBrief("the idea", { pitch: short, sharpen: "" });
  assert.ok(!/BUTTON|button/.test(brief) && brief.includes("events and ending stay") && !brief.includes("beat for beat"));
  assert.ok(judgeAsk([short], "the idea").includes("changes how it ends"));
});
test("a comedy's writer has its four rules, and no other genre's page changed", async () => {
  const { leanRulesFor, COMEDY_RULES } = await import("../app/lib/lean-brief.ts");
  for (const r of COMEDY_RULES) { assert.ok(leanRulesFor({ genre: "comedy", creature: false }).includes(r)); for (const g of ["horror", "romance", "thriller", "testmovie"]) assert.ok(!leanRulesFor({ genre: g }).includes(r), g); }
});
