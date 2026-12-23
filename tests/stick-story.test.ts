/* STICK FIGURES (app/lib/stick-story.ts) — the script made safe and sourced, its captions, its price, its page. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { STICK_COGS, STICK_SCENES_MAX, STICK_TOKENS, STICK_VOICES, stickAsk, stickCaptions, stickDrawAsk, stickStoryIn, stickVoice } from "../app/lib/stick-story.ts";
import { TOKEN_VALUE_ANNUAL } from "../app/lib/plan-config.ts";

const RAW = { title: "TEST", scenes: [1, 2, 3, 4].map((n) => ({ say: `Line number ${n}, said out loud.`, draw: `A stick figure does thing ${n}.` })), source: { name: "", url: "https://www.example.org/a" } };
test("a script is made safe: enough lines, each with its drawing, and a real page behind it", () => {
  const s = stickStoryIn(RAW)!;
  assert.equal(s.scenes.length, 4); assert.equal(s.source.name, "example.org");
  assert.deepEqual(stickStoryIn(JSON.stringify(s)), s);
  assert.equal(stickStoryIn({ ...RAW, source: { name: "x", url: "" } }), null, "no source, no script");
  assert.equal(stickStoryIn({ ...RAW, scenes: RAW.scenes.slice(0, 2) }), null);
  assert.equal(stickStoryIn({ ...RAW, scenes: Array.from({ length: 12 }, () => RAW.scenes[0]) })!.scenes.length, STICK_SCENES_MAX);
});
test("the captions say every word once, in order, inside the reading", () => {
  const say = "When you move your own hand, it already knows exactly what's coming. So it turns the feeling down.";
  const c = stickCaptions(say, 6);
  assert.equal(c.map((x) => x.text).join(" ").replace(/[.,]/g, ""), say.toUpperCase().replace(/[.,]/g, ""));
  assert.ok(c.every((x, i) => x.to > x.from && (!i || Math.abs(x.from - c[i - 1].to) < 1e-9)) && c[c.length - 1].to <= 6);
  assert.ok(c.every((x) => x.text.split(" ").length <= 4));
});
test("sold at our share, by the longest there is; its voices and its style are in the repository", () => {
  const cost = STICK_COGS.script + STICK_COGS.scene * STICK_SCENES_MAX;
  assert.ok(STICK_TOKENS % 5 === 0 && 1 - cost / (STICK_TOKENS * TOKEN_VALUE_ANNUAL) >= 0.3, String(STICK_TOKENS));
  for (const [id] of STICK_VOICES) assert.ok(fs.existsSync(new URL(`../public/voice-samples/${id}.mp3`, import.meta.url)), id);
  for (const f of ["style2.jpg", "demo.mp4", "demo.jpg"]) assert.ok(fs.existsSync(new URL(`../public/stick/${f}`, import.meta.url)), f);
  assert.equal(stickVoice("nope"), STICK_VOICES[0][0]);
});
test("the writer looks it up and says only what the page supports; the drawing has no words in it", () => {
  const p = stickAsk({ topic: 'why "we" yawn', lang: "Spanish" });
  for (const w of ["FIRST LOOK IT UP", "Say only what the page supports", "No medical, legal or money advice", "why 'we' yawn", "in Spanish", '"source"']) assert.ok(p.includes(w), w);
  assert.ok(stickDrawAsk("A man yawns.").includes("No words, letters or numbers") && stickDrawAsk("A man yawns.").endsWith("A man yawns."));
});
