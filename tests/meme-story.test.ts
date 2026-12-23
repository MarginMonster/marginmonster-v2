/* MEME STORIES (app/lib/meme-story.ts) — the cast, the story made safe, its words, its seconds, its price and its page. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { MEME_CAST, MEME_COGS, MEME_FACES, MEME_PLACES_MAX, MEME_TOKENS, beatSeconds, beatText, memeAsk, memeFile, memeStoryIn, storySeconds } from "../app/lib/meme-story.ts";
import { TOKEN_VALUE_ANNUAL } from "../app/lib/plan-config.ts";

const RAW = { title: "TEST story", a: "stacy", b: "timmy", places: ["A street at night", "A kitchen"], beats: [{ who: "a", face: "calm", say: "hey kid, why are you crying?", at: 0 }, { who: "b", face: "sad", say: "I am lost", at: 0 }, { who: "", face: "calm", say: "*she drove for 45 minutes*", at: 0 }, { who: "a", face: "shocked", say: "you live HERE?", at: 9 }, { who: "", say: "He was one street from home", at: 1 }] };

test("the cast: 24 adults and 8 children, each with five faces drawn and in the repository", () => {
  assert.equal(MEME_CAST.filter((c) => !c.kid).length, 24);
  assert.equal(MEME_CAST.filter((c) => c.kid).length, 8);
  assert.equal(new Set(MEME_CAST.map((c) => c.id)).size, 32);
  for (const c of MEME_CAST) for (const f of MEME_FACES) assert.ok(fs.statSync(new URL(`../public${memeFile(c.id, f)}`, import.meta.url)).size > 4000, `${c.id} ${f}`);
});
test("a story is made safe to draw: the places it has, the faces there are, no stars of its own", () => {
  const s = memeStoryIn(RAW)!;
  assert.equal(s.beats.length, 5);
  assert.equal(s.beats[2].say, "she drove for 45 minutes");
  assert.equal(s.beats[3].at, 1, "a place it does not have is its last");
  assert.equal(s.source, undefined);
  assert.equal(memeStoryIn({ ...RAW, b: "stacy" }), null, "two different people");
  assert.equal(memeStoryIn({ ...RAW, a: "nobody" }), null);
  assert.equal(memeStoryIn("not json"), null);
  assert.equal(memeStoryIn({ ...RAW, source: { name: "x", url: "javascript:alert(1)" } })!.source, undefined);
  assert.equal(memeStoryIn({ ...RAW, source: { name: "", url: "https://www.example.com/a" } })!.source!.name, "example.com");
  assert.deepEqual(memeStoryIn(JSON.stringify(s)), s, "what the page sends back is the story it had");
});
test("the words and the seconds: capitals, an action between stars, the last line plain; long enough to read", () => {
  assert.equal(beatText({ who: "a", say: "who is this?" }), "WHO IS THIS?");
  assert.equal(beatText({ who: "", say: "he showed up" }), "*HE SHOWED UP*");
  assert.equal(beatText({ who: "", say: "he showed up" }, true), "HE SHOWED UP");
  assert.ok(beatSeconds({ who: "a", say: "hi" }) >= 1.6 && beatSeconds({ who: "a", say: "w ".repeat(40).trim() }) <= 3.6);
  const n = storySeconds(memeStoryIn(RAW)!);
  assert.ok(n > 8 && n < 20, String(n));
});
test("it is sold at our share, whole fives", () => {
  const cost = MEME_COGS.script + MEME_COGS.picture * MEME_PLACES_MAX;
  assert.ok(MEME_TOKENS % 5 === 0 && 1 - cost / (MEME_TOKENS * TOKEN_VALUE_ANNUAL) >= 0.3, String(MEME_TOKENS));
});
test("the writer's page: a true one is looked up, names nobody; a made-up one is never called true; children are children", () => {
  const real = memeAsk({ idea: "", real: true, lang: "English" }), own = memeAsk({ idea: 'a "wrong" text', real: false, a: "raj", b: "granny", lang: "Urdu" });
  for (const w of ["FIRST FIND A TRUE STORY", "NEVER give a real person's name", "case still in court", '"source"']) assert.ok(real.includes(w), w);
  assert.ok(!own.includes("FIND A TRUE STORY") && !own.includes('"source"') && own.includes("never call it true") && own.includes("a 'wrong' text") && own.includes('a = "raj"') && own.includes("in Urdu"));
  for (const p of [real, own]) assert.ok(p.includes("a child is only ever a child in it"));
});
test("the beat's picture: the second character is turned round and stands right; a card has nobody", async () => {
  const src = fs.readFileSync(new URL("../app/lib/meme-story.server.ts", import.meta.url), "utf8");
  assert.ok(src.includes('o.who === "b" ? ",hflip" : ""') && src.includes('if (!o.who) return `${bg};[bg]${words},format=yuv420p[v]`;'));
  assert.ok(!/\.mp3|anullsrc|-c:a/.test(src), "no sound is laid on it");
});
