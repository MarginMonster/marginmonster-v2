// (these tests pin the calls as they were cut before ONE TAKE — lean-scenes.ts → oneTake)
process.env.LEAN_ONE_TAKE ??= "off";
/* KLING'S OWN PROMPT STRUCTURE (2026-12-09 — research for the owner's "accuracy… perfect quality"): a call sent as ONE prompt
 * in the order Kling's 4.0 guide gives — asset roles, the cast count, the look, timed shots, audio — instead of multi_prompt
 * shots capped at 512 characters each. Operators first (LEAN_PROMPT unset = "admin-guide"), the A/B before everyone. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { guidePrompt, leanCalls, leanPromptMode, leanRequestBody, leanGlobalLine } from "../app/lib/lean-scenes.ts";

const where = "a cosy flatshare kitchen in the morning";
const scenes = [
  { visual: "Mei points at a smear of buttercream on Omar's cheek.", caption: "MEI: That was my birthday cake.", where },
  { visual: "Omar touches his cheek.", caption: "OMAR: That's a scar.", where },
  { visual: "Mei leans in.", caption: "MEI: It has a sprinkle in it.", where },
];
const people = [{ name: "MEI", id: "mei", look: "wearing a cream knit sweater" }, { name: "OMAR", id: "omar", look: "wearing a green t-shirt" }];

test("guidePrompt: roles with outfits, an exact head count, the look, timed shots from 0, and the audio line", () => {
  const [call] = leanCalls({ scenes, people, genre: "comedy" });
  // (the long form, kept behind LEAN_PLAIN=off since 12-19)
  process.env.LEAN_PLAIN = "off";
  const p = guidePrompt(call, "comedy");
  delete process.env.LEAN_PLAIN;
  const lines = p.split("\n");
  assert.ok(lines[0].startsWith("ASSETS: @Element1 is MEI (wearing a cream knit sweater) — keep the face, hair and outfit exactly the same in every shot."), lines[0]);
  assert.ok(lines[0].endsWith(`@Image1 is the place: ${where}.`));
  assert.equal(lines[1], "CAST: Exactly two people in this scene: @Element1 and @Element2. Nobody else is ever seen.");
  assert.ok(lines[2].startsWith(`LOOK: ${leanGlobalLine("comedy")} Real skin with natural texture and pores`));
  assert.ok(lines.some((l) => /^0–\d+ s: /.test(l)), "the first shot starts at 0");
  // the timed beats add up to the call
  const last = lines.filter((l) => /^\d+–\d+ s: /.test(l)).pop()!;
  assert.equal(Number(/–(\d+) s:/.exec(last)![1]), call.seconds);
  // the per-shot realism lead is not repeated inside the beats
  assert.ok(!lines.slice(4).some((l) => l.includes("Set in the place shown in @Image1")));
  assert.ok(p.endsWith("No subtitles, no background music."));
});

test("the body: ONE prompt when guide, multi_prompt otherwise; the switch defaults to operators-first", () => {
  const [call] = leanCalls({ scenes, people, genre: "comedy" });
  const files = () => ({ frontalImage: "https://x/f.jpg", referenceImages: ["https://x/a.jpg"] });
  const g = leanRequestBody(call, { placeImage: "https://x/p.jpg", filesFor: files, aspect: "16:9", guide: true, genre: "comedy" });
  assert.equal(typeof g.prompt, "string");
  assert.equal(g.multi_prompt, undefined);
  assert.equal(g.duration, call.seconds);
  const m = leanRequestBody(call, { placeImage: "https://x/p.jpg", filesFor: files, aspect: "16:9" });
  assert.ok(Array.isArray(m.multi_prompt));
  assert.equal(leanPromptMode({}), "guide");
  assert.equal(leanPromptMode({ LEAN_PROMPT: "guide" }), "guide");
  assert.equal(leanPromptMode({ LEAN_PROMPT: "shots" }), "shots");
  console.log(String(g.prompt));
});

test("the plain form (12-19, the owner: \"talking to the video models like a child\"): who, where, the shots, one closing line", () => {
  const [call] = leanCalls({ scenes, people, genre: "comedy" });
  const lines = guidePrompt(call, "comedy").split("\n");
  assert.equal(lines[0], "WHO: @Element1 is MEI (wearing a cream knit sweater). @Element2 is OMAR (wearing a green t-shirt). Nobody else is seen.");
  assert.match(lines[1], /^WHERE: @Image1 is .+\. Keep the room exactly as in the picture\.$/);
  assert.equal(lines[2], "SHOTS:");
  assert.match(lines[3], /^0–\d+ s: /);
  assert.ok(lines[lines.length - 1].endsWith("No music. No text on screen."));
  assert.ok(lines.length <= 4 + call.shots.length);
});

test("a take outdoors is told it is one place in every shot; a room is not (the owner, 12-23: the street kept changing)", async () => {
  const { sameOutside } = await import("../app/lib/lean-scenes.ts"), two = [{}, {}] as never;
  for (const where of ["A quiet street in Lahore, Pakistan: bare trees, lamps", "Bazaar at night: fruit stalls", "Village road at night"]) assert.ok(sameOutside({ where, shots: two }).includes("ONE place in every shot"), where);
  assert.equal(sameOutside({ where: "Bedroom: an old bed", shots: two }), ""); assert.equal(sameOutside({ where: "A street: lamps", shots: [{}] as never }), "Keep the place exactly as in the picture.");
});

test("Ali and Sara, 12-23: they run at us while it comes after them; her own feet are hers; their portraits open the film", async () => {
  const fs = await import("node:fs"), { sideNotes, runsAtUs, leanCalls, guidePrompt } = await import("../app/lib/lean-scenes.ts");
  const people = [{ id: "a", name: "ALI", look: "a boy" }, { id: "s", name: "SARA", look: "a girl" }, { id: "g", name: "GHOST", creature: true }] as never[];
  const el = { elements: people } as never;
  const t = sideNotes(el, ["Wide: @Element1 and @Element2 sprint toward the camera, screaming. @Element3 rushes toward the camera behind them."])[0];
  assert.ok(t.includes("@Element2 sprint toward the camera") && t.includes("@Element3 rushes after them"), t);
  assert.ok(runsAtUs({ elements: people, shots: [{ plain: "Wide: @Element1 and @Element2 sprint toward the camera." }] } as never));
  assert.ok(!runsAtUs({ elements: people, shots: [{ plain: "Wide: @Element3 rushes toward the camera." }] } as never)); assert.ok(!runsAtUs({ elements: people, shots: [{ plain: "@Element1 and @Element2 walk toward the camera." }] } as never));
  const where = "Road: dark narrow road at the edge of a town, dry trees";
  const calls = leanCalls({ genre: "horror", people, targetSeconds: 12, scenes: [{ visual: "Wide: ALI and SARA run toward the camera, THE GHOST behind them.", where, secs: 4 }, { visual: "Close on SARA's sandals pounding the road, the glow of GHOST on the ground.", where, secs: 4 }, { visual: "Medium: ALI runs toward the camera. SARA runs beside him.", where, secs: 4 }] } as never);
  const g = calls.map((c) => guidePrompt(c, "horror")).join("\n");
  assert.ok(!g.includes("Only @Element3 is in this shot") && g.includes("dry trees") && !g.includes("this room behind"), g);
  const srv = fs.readFileSync(new URL("../app/lib/lean-scenes.server.ts", import.meta.url), "utf8");
  assert.ok(srv.includes("!strangers(c.placeKey)") && srv.includes("!strangers(k)") && srv.includes("prev >= 0 && runsAtUs(c)"));
});

test("what an invented person wears reaches the takes (12-23)", async () => {
  const { lookWithWear } = await import("../app/lib/lean-scenes.ts");
  assert.equal(lookWithWear("a 9-year-old Pakistani boy with short black hair, wearing a blue school shirt and grey trousers"), "a 9-year-old Pakistani boy with short black hair, wearing a blue school shirt and grey trousers");
  assert.ok(lookWithWear(`a woman, wearing ${"a long red coat and ".repeat(12)}`).length < 130); assert.equal(lookWithWear("a tall man"), "a tall man");
});

test("a film that fits 30 seconds is ONE take, from place to place (the owner, 12-23: 'make 30 without cuts then')", async () => {
  const { leanCalls, guidePrompt } = await import("../app/lib/lean-scenes.ts");
  delete process.env.LEAN_ONE_TAKE;
  const people = [{ id: "a", name: "ALI", look: "a boy" }, { id: "g", name: "GHOST", creature: true }] as never[], road = "Road: dark road at night, dry trees", market = "Market: crowded night bazaar, fruit stalls, shoppers";
  const scenes = [["Wide: ALI walks toward the camera.", road], ["Wide: ALI runs toward the camera, GHOST behind him.", road], ["Medium: ALI runs, market lights ahead.", road], ["Wide: ALI bursts into the crowd.", market], ["Close on ALI, safe, breathing hard.", market]].map(([visual, where]) => ({ visual, where, secs: 4 }));
  const calls = leanCalls({ genre: "horror", people, targetSeconds: 30, scenes } as never); assert.equal(calls.length, 1, String(calls.length)); assert.ok(calls[0].seconds <= 30 && calls[0].shots.length === 5);
  const g = guidePrompt(calls[0], "horror"); assert.equal(g.split("NOW SOMEWHERE ELSE").length, 2); assert.ok(g.includes("crowded night bazaar, fruit stalls") && g.includes("until a shot says it is somewhere else") && g.includes("Nobody else is seen, until"), g);
  assert.ok(leanCalls({ genre: "horror", people, targetSeconds: 60, scenes: [...scenes, ...scenes, ...scenes] } as never).length > 1);
});
