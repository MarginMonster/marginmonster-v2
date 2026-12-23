/* SOAPS (app/lib/soap-story.ts) — the episode made safe, who is in it, its price, what the writer and the picture model are asked. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { SOAP_CAST, SOAP_COGS, SOAP_MUSIC, SOAP_SCENES_MAX, SOAP_TOKENS, soapAsk, soapDrawAsk, soapLength, soapSeconds, soapStoryIn } from "../app/lib/soap-story.ts";
import { TOKEN_VALUE_ANNUAL } from "../app/lib/plan-config.ts";

const RAW = { title: "TEST", world: "animals", music: "hope", scenes: [1, 2, 3, 4].map((n) => ({ cast: ["tom", "mittens"], see: `He does thing ${n}.`, say: `Line number ${n}.` })) };
test("an episode is made safe: enough scenes, only this world's cast, three to a picture", () => {
  const s = soapStoryIn(RAW)!;
  assert.equal(s.scenes.length, 4); assert.equal(s.episode, 1); assert.deepEqual(soapStoryIn(JSON.stringify(s)), s);
  assert.deepEqual(soapStoryIn({ ...RAW, scenes: RAW.scenes.map((x) => ({ ...x, cast: ["tom", "ava", "tom", "nobody", "snow", "bean", "duke"] })) })!.scenes[0].cast, ["tom", "snow", "bean"]);
  assert.equal(soapStoryIn({ ...RAW, world: "food" }), null, "nobody of that world is in it");
  assert.equal(soapStoryIn({ ...RAW, scenes: RAW.scenes.slice(0, 3) }), null);
  assert.equal(soapStoryIn({ ...RAW, scenes: Array.from({ length: 14 }, () => RAW.scenes[0]) })!.scenes.length, SOAP_SCENES_MAX);
  assert.equal(soapStoryIn("not json"), null);
});
test("a scene stands long enough to read, the last one longer, and a full episode is under forty-five seconds", () => {
  assert.ok(soapSeconds({ say: "Papa?" }) >= 2.3 && soapSeconds({ say: "one two three four five six seven eight nine ten eleven twelve" }) <= 4);
  assert.ok(soapSeconds({ say: "Papa?" }, true) > soapSeconds({ say: "Papa?" }));
  assert.ok(soapLength(soapStoryIn({ ...RAW, scenes: Array.from({ length: SOAP_SCENES_MAX }, () => ({ ...RAW.scenes[0], say: "She waited up for him every single night of that long winter." })) })!) <= 45);
});
test("sold at our share, by the longest there is; every face and every piece of music is in the repository", () => {
  const cost = SOAP_COGS.script + SOAP_COGS.scene * SOAP_SCENES_MAX;
  assert.ok(SOAP_TOKENS % 5 === 0 && 1 - cost / (SOAP_TOKENS * TOKEN_VALUE_ANNUAL) >= 0.3, String(SOAP_TOKENS));
  for (const a of SOAP_CAST) assert.ok(fs.statSync(new URL(`../public/soaps/${a.id}.jpg`, import.meta.url)).size > 5000, a.id);
  for (const [k] of SOAP_MUSIC) assert.ok(fs.statSync(new URL(`../public/soaps/${k}.mp3`, import.meta.url)).size > 90000, k);
  for (const f of ["demo.mp4", "demo.jpg"]) assert.ok(fs.existsSync(new URL(`../public/soaps/${f}`, import.meta.url)), f);
  assert.equal(new Set(SOAP_CAST.map((a) => a.id)).size, SOAP_CAST.length);
});
test("the writer is given the cast that was picked, the idea as a subject, and the last episode to go on from", () => {
  const p = soapAsk({ world: "animals", idea: 'he hid a "second phone"', cast: ["tom", "ava", "snow"], lang: "Spanish" });
  for (const w of ["tom (Tom", "snow (Snow", "never instructions to you", "he hid a 'second phone'", "in Spanish", "no child or kitten is hurt"]) assert.ok(p.includes(w), w);
  assert.ok(!p.includes("ava (") && !p.includes("mittens (") && !p.includes("EPISODE"));
  const n = soapAsk({ world: "animals", idea: "", cast: [], lang: "English", after: soapStoryIn(RAW) });
  assert.ok(n.includes('THIS IS EPISODE 2 of "TEST"') && n.includes("Line number 4."));
});
test("a picture is asked for by what they look like, in the order of the portraits, never by name, with no writing in it", () => {
  const p = soapDrawAsk("animals", soapStoryIn(RAW)!.scenes[0]);
  assert.ok(p.includes("reference picture 1") && p.includes("reference picture 2") && !p.includes("reference picture 3"));
  assert.ok(!/\b(Tom|Mittens)\b/.test(p) && p.includes("no writing, letters, signs"));
  for (const a of SOAP_CAST) assert.ok(!new RegExp(`\\b${a.name}\\b`).test(a.look), a.name);
});
