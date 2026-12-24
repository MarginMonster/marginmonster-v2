// WAN 3.0 ON THE LEAN PATH (2026-12-22 — the owner: "Add wan as an option … but first, are you sure that wan doesn't take voices?" It does:
// Alibaba's prompt guide, "Voice timbre references Audio 1"; fal's reference_audio_urls, five at most and fifteen seconds in all).
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LEAN_ENGINES, WAN_PICTURES_MAX, WAN_VOICES_MAX, leanCalls, leanRequestBody, recurringThings, takesMakerVoice } from "../app/lib/lean-scenes.ts";
import { ELEMENT_CAST_IDS } from "../app/lib/take-elements.ts";
import { engineOfferedTo } from "../app/lib/film-engine-costs.ts";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const script = JSON.parse(fs.readFileSync(path.join(root, "tests", "fixtures", "room-nine-script.json"), "utf8"));
const filesFor = (id: string) => ({ frontalImage: `https://x/${id}/front.jpg`, referenceImages: ["q-left", "q-right", "profile"].map((v) => `https://x/${id}/${v}.jpg`) });
const sampleFor = (id: string) => `https://x/${id}/voice-short.mp3`;

test("every take is a body Wan's schema takes: its own names for pictures and voices, a whole number of seconds", () => {
  for (const key of ["wan30", "wan30720"] as const) {
    const engine = LEAN_ENGINES[key];
    const calls = leanCalls({ scenes: script.scenes, people: script.people, genre: "horror", targetSeconds: 60, maxSeconds: engine.maxSeconds, chainMax: engine.chainMax });
    let voiced = 0;
    for (const c of calls) {
      const b = leanRequestBody(c, { placeImage: "https://x/board.jpg", filesFor, voiceFor: () => "", sampleFor, aspect: "16:9", engine, guide: true, genre: "horror" }) as Record<string, any>;
      assert.equal(b.reference_image_urls[0], "https://x/board.jpg");
      assert.ok(b.reference_image_urls.length <= WAN_PICTURES_MAX);
      for (const p of c.elements) assert.ok(b.reference_image_urls.includes(`https://x/${p.id}/front.jpg`), p.name);
      assert.ok(Number.isInteger(b.duration) && b.duration >= 2 && b.duration <= 30);
      assert.equal(b.resolution, engine.resolution);
      assert.ok(!/@(?:Element|Image)\d/.test(b.prompt), "none of Kling's tags");
      for (const p of c.elements.filter((x) => !x.creature)) assert.match(b.prompt, new RegExp(`shows ${p.name}'s face and hair only: never the clothes in it.*In every shot, close or wide, ${p.name} `));
      assert.ok(!/^\d+–\d+ s: .*Image [2-9]/m.test(b.prompt), "a shot calls people by name, never by their portrait");
      if (b.reference_audio_urls) {
        voiced++;
        assert.ok(b.reference_audio_urls.length <= WAN_VOICES_MAX);
        b.reference_audio_urls.forEach((_: string, i: number) => assert.match(b.prompt, new RegExp(`speaks every line in the voice timbre of Audio ${i + 1}\\.`)));
      }
    }
    assert.ok(voiced > 0, "the cast's own voices are sent");
    // one speaker without a sample: nobody's is sent
    const talk = calls.find((c) => c.voiced.length > 1);
    if (talk) assert.ok(!("reference_audio_urls" in leanRequestBody(talk, { placeImage: "https://x/b.jpg", filesFor, voiceFor: () => "", sampleFor: (id) => (id === talk.elements[0].id ? sampleFor(id) : ""), aspect: "16:9", engine, guide: true, genre: "horror" })));
  }
});
test("every cast member with a voice has the short sample Wan takes", () => {
  for (const id of ELEMENT_CAST_IDS) assert.ok(fs.statSync(path.join(root, "public", "cast-elements", id, "voice-short.mp3")).size > 5000, id);
});
test("everyone's, since a whole film on it was watched", () => {
  for (const k of ["wan30", "wan30720"]) { assert.equal(engineOfferedTo(k, false), true); assert.equal(engineOfferedTo(k, true), true); }
});
test("an idea that opens at night is filmed at night, though it speaks of the morning", () => {
  const people = [{ id: "omar", name: "OMAR", kind: "person" }, { id: "mei", name: "MEI", kind: "person" }] as never;
  const calls = leanCalls({ scenes: [{ where: "Diner: long counter, red stools", visual: "Medium: OMAR stands behind the counter.", caption: "OMAR: Where's it go?", seconds: 4 }] as never, people, topic: "Late at night in their closed diner, OMAR finds a ticket. MEI is leaving in the morning." });
  assert.equal(calls[0].light, "night");
});
test("an actor already drawn in the film's clothes is given as they are, and that is the only picture of them", () => {
  const e = LEAN_ENGINES.wan30720, c = leanCalls({ scenes: script.scenes, people: script.people, genre: "horror", targetSeconds: 60, maxSeconds: 30, chainMax: 30 }).find((x) => x.elements.some((p) => !p.creature))!;
  const b = leanRequestBody(c, { placeImage: "https://x/b.jpg", filesFor: (id: string) => ({ frontalImage: `https://x/${id}/dressed.jpg`, referenceImages: [], dressed: true }), voiceFor: () => "", sampleFor, aspect: "16:9", engine: e, guide: true, genre: "horror" } as never) as Record<string, any>;
  assert.equal(b.reference_image_urls.length, 1 + c.elements.length);
  assert.match(b.prompt, /in the clothes they wear all through/);
  assert.ok(!/never the clothes in it/.test(b.prompt));
});
test("a voice the member made goes to Wan as the cast's do — the clone's, never the recording — and is gone when they delete it", () => {
  assert.equal(takesMakerVoice(LEAN_ENGINES.wan30720), true);
  assert.equal(takesMakerVoice(LEAN_ENGINES.kling4), true);
  assert.equal(takesMakerVoice(LEAN_ENGINES.seedance25), false);
  const maker = fs.readFileSync(path.join(root, "app", "lib", "maker-voice.server.ts"), "utf8");
  const sample = maker.slice(maker.indexOf("export async function makerVoiceSample"), maker.indexOf("export async function forgetMakerVoice"));
  assert.ok(sample.includes('"minimax/speech-02-hd", { text: SHORT_LINE, voice_id: voiceId }'), "spoken by the clone");
  assert.ok(maker.slice(maker.indexOf("export async function forgetMakerVoice")).includes("sampleKeyOf(voiceId)"));
});
test("the thing a film keeps coming back to is one thing, with one picture, in every take that speaks of it", () => {
  const c = (...p: string[]) => ({ shots: p.map((plain) => ({ plain })) }) as never;
  const film = [c("Close on the baby monitor on the kitchen table. Its small green lights flicker.", "Close on the monitor speaker on the table."), c("Wide: OMAR walks away into the hallway."), c("Close on the monitor's small screen on the kitchen table.")];
  assert.deepEqual(recurringThings(film), ["baby monitor"]);
  assert.deepEqual(recurringThings([c("Close on the old key on the table."), c("She runs.")]), [], "spoken of once: nothing to hold");
  assert.deepEqual(recurringThings([c("Close on the hands on the counter."), c("Close on the hands, shaking.")]), [], "never a part of a person");
  const e = LEAN_ENGINES.wan30720, k = leanCalls({ scenes: script.scenes, people: script.people, genre: "horror", targetSeconds: 60, maxSeconds: 30, chainMax: 30 })[0];
  const head = "monitor"; k.shots[0] = { ...k.shots[0], plain: `Close on the baby ${head}.` } as never;
  const b = leanRequestBody(k, { placeImage: "https://x/b.jpg", filesFor, voiceFor: () => "", things: [{ name: "baby monitor", image: "https://x/m.jpg" }, { name: "red kite", image: "https://x/k.jpg" }], aspect: "16:9", engine: e, guide: true, genre: "horror" }) as Record<string, any>;
  assert.ok(b.reference_image_urls.includes("https://x/m.jpg") && !b.reference_image_urls.includes("https://x/k.jpg"));
  assert.match(b.prompt, /is the baby monitor: whenever it is seen it is this very one/);
});
test("a film Wan cannot make is never priced as Wan, and every engine of this path gets this path's script", async () => {
  const { priceEngineOfFilm, madeLean } = await import("../app/lib/lean-fallback.ts");
  const base = { narrated: false, filmEngine: "wan30720", dialogueEngine: "kling3", lockVoices: false, leanMode: "on", admin: false, cast: [] } as never as Record<string, unknown>;
  assert.equal(priceEngineOfFilm({ ...base, photoreal: false } as never), "kling3");
  assert.equal(priceEngineOfFilm({ ...base, photoreal: true } as never), "wan30720");
  for (const k of ["kling4", "kling4720", "seedance25", "wan30", "wan30720"]) assert.equal(madeLean(k), true, k);
  for (const k of ["kling3", "veo", "", null]) assert.equal(madeLean(k), false, String(k));
});

test("a whole film in one take on Wan is told as a plain story, with the cast's pictures and voices (the owner, 12-23)", () => {
  const was = process.env.LEAN_ONE_TAKE; delete process.env.LEAN_ONE_TAKE;
  try {
    const people = [{ id: "omar", name: "OMAR", look: "a man, wearing a grey coat" }, { id: "mei", name: "MEI", look: "a woman, wearing a red scarf" }, { id: "grey", name: "GREY", creature: true }] as never[];
    const road = "Road: dark road at night, dry trees", scenes = [["Wide: OMAR and MEI walk toward the camera.", "MEI: How far is it?", road], ["Medium: OMAR and MEI turn and stare at GREY behind them.", "OMAR: Run!", road], ["Wide: OMAR and MEI burst into the crowd.", "", "Market: crowded bazaar, fruit stalls"]].map(([visual, caption, where]) => ({ visual, caption, where, secs: 4 }));
    const calls = leanCalls({ scenes, people, genre: "horror", targetSeconds: 12, maxSeconds: 30, chainMax: 30 } as never); assert.equal(calls.length, 1); assert.equal(calls[0].whole, true);
    const b = leanRequestBody(calls[0], { placeImage: "https://x/board.jpg", filesFor, voiceFor: () => "", sampleFor, aspect: "16:9", engine: LEAN_ENGINES.wan30720, guide: true, genre: "horror" }) as Record<string, any>;
    assert.equal(b.reference_image_urls.length, 3); assert.equal(b.reference_audio_urls.length, 2); assert.ok(!/@Element|@Image|\d+–\d+ s:|Wide:|in this shot|SHOTS:/.test(b.prompt), b.prompt);
    assert.ok(b.prompt.includes("GREY is the creature in Image") && b.prompt.includes('"How far is it?"') && b.prompt.includes("Now they are here: crowded bazaar") && b.prompt.length < 1300, b.prompt);
  } finally { if (was === undefined) delete process.env.LEAN_ONE_TAKE; else process.env.LEAN_ONE_TAKE = was; }
});

test("the writer's own prompt is what the engine is sent, while it is still this script's (the owner, 12-23)", async () => {
  const { filmIn, filmTold, guidePrompt } = await import("../app/lib/lean-scenes.ts"); const was = process.env.LEAN_ONE_TAKE; delete process.env.LEAN_ONE_TAKE;
  try {
    const scenes = [{ visual: "Wide: OMAR waits.", caption: "OMAR: Where is she?", where: "Cafe: small tables", secs: 4 }, { visual: "Medium: MEI walks in.", caption: "MEI: Sorry. Traffic.", where: "Cafe: small tables", secs: 4 }];
    const text = 'OMAR sits alone at a small cafe table by the window, facing the door. He mutters: "Where is she?" The door opens in front of him and MEI hurries in, out of breath, and drops into the chair across from him: "Sorry. Traffic."';
    const film = filmIn(text, scenes)!; assert.ok(film); assert.equal(filmIn(text.replace("Traffic", "Rain"), scenes), null, "every line is in it");
    assert.equal(filmTold({ film, scenes }), text); assert.equal(filmTold({ film, scenes: [{ ...scenes[0], caption: "OMAR: Hello?" }, scenes[1]] }), "", "a changed line: not its words");
    const people = [{ id: "omar", name: "OMAR", look: "a man" }, { id: "mei", name: "MEI", look: "a woman" }] as never[], c = leanCalls({ scenes, people, genre: "drama", targetSeconds: 8, maxSeconds: 30 } as never)[0]; c.story = text;
    const b = leanRequestBody(c, { placeImage: "https://x/b.jpg", filesFor, voiceFor: () => "", sampleFor, aspect: "16:9", engine: LEAN_ENGINES.wan30720, guide: true, genre: "drama" }) as Record<string, any>; assert.ok(b.prompt.includes(text));
    const k = guidePrompt(c, "drama"); assert.ok(/@Element\d sits alone/.test(k) && k.includes('"Where is she?"') && !/SHOTS:/.test(k), k);
  } finally { if (was === undefined) delete process.env.LEAN_ONE_TAKE; else process.env.LEAN_ONE_TAKE = was; }
});

test("the storyboard's pictures are what is filmed: it opens on the first, and each later place is the board's (the owner, 12-23)", async () => {
  const { guidePrompt } = await import("../app/lib/lean-scenes.ts"); const was = process.env.LEAN_ONE_TAKE; delete process.env.LEAN_ONE_TAKE;
  try {
    const people = [{ id: "omar", name: "OMAR", look: "a man" }] as never[], c = leanCalls({ scenes: [{ visual: "Wide: OMAR walks.", caption: "", where: "Road: dark road", secs: 4 }, { visual: "Wide: OMAR stops at a stall.", caption: "", where: "Market: food stalls, lanterns", secs: 4 }], people, genre: "drama", targetSeconds: 8, maxSeconds: 30 } as never)[0];
    assert.ok(c.shots[1].newPlaceKey && !c.shots[0].newPlaceKey); c.onBoard = true; c.boards = [{ place: c.shots[1].newPlace!, image: "https://x/market.jpg" }];
    for (const key of ["wan30720", "kling4"] as const) { const b = leanRequestBody(c, { placeImage: "https://x/road.jpg", startImage: "https://x/road.jpg", filesFor, voiceFor: () => "", sampleFor, aspect: "16:9", engine: LEAN_ENGINES[key], guide: true, genre: "drama" }) as Record<string, any>; const pics = b.reference_image_urls || b.image_urls; assert.equal(pics[0], "https://x/road.jpg", key); assert.ok(pics.includes("https://x/market.jpg"), key); if (key === "wan30720") assert.ok(/opens on Image 1/.test(b.prompt) && /Image 3 is how food stalls looks as they reach it/.test(b.prompt), b.prompt); }
    const srv = fs.readFileSync(path.join(root, "app", "lib", "film-dialogue.server.ts"), "utf8"); assert.ok(srv.includes("opts.seedsOnly && treatment.faces"));
  } finally { if (was === undefined) delete process.env.LEAN_ONE_TAKE; else process.env.LEAN_ONE_TAKE = was; }
});

test("a film is as long as its writer's last shot says, when that is near what was asked", async () => {
  const { storyEnd } = await import("../app/lib/lean-scenes.ts"); assert.equal(storyEnd("Shot 1 [0-4s]: a. Shot 2 [4-9s]: b. Shot 3 [9-30s]: c."), 30); assert.equal(storyEnd("Shot 1 (00:00-00:03): a"), 3); assert.equal(storyEnd("They run."), 0);
});

test("the storyboard wears the script's clothes, never a second choice of them (12-23)", () => {
  const src = fs.readFileSync(path.join(root, "app", "lib", "film-dialogue.server.ts"), "utf8"); assert.ok(src.indexOf("THE WRITER ALREADY DRESSED THEM") > 0 && src.indexOf("THE WRITER ALREADY DRESSED THEM") < src.indexOf("worldWardrobeAsk({ names, title"));
});

test("with Keep their look the writer is told what each picked person is wearing (12-23)", () => {
  const eng = fs.readFileSync(path.join(root, "app", "lib", "film-engine.server.ts"), "utf8"), page = fs.readFileSync(path.join(root, "app", "routes", "web.film.tsx"), "utf8");
  assert.ok(eng.includes("WHAT THEY WEAR IS CHOSEN TOO") && eng.includes("!dressesCast(outfitMode(opts.outfits), tmpl.ownWorld)"));
  assert.ok(page.includes("filmOutfitMode: outfitNow") && page.includes('outfits: String(form.get("filmOutfitMode"))'));
});

test("a walk into a new place is one unbroken shot, and the clothes line is kept by the page (12-23)", () => {
  const rd = (f: string) => fs.readFileSync(path.join(root, "app", "lib", f), "utf8"), eng = rd("film-engine.server.ts");
  assert.match(rd("lean-brief.ts"), /ONE unbroken shot carries them across, with BOTH places in the frame/); assert.match(rd("film-craft.ts"), /the crossing itself is one unbroken shot/);
  assert.ok(eng.indexOf("WHAT THEY WEAR IS CHOSEN TOO") < eng.indexOf("THE CHOSEN CAST PLAY THE IDEA'S ROLES:")); // the page cuts the cast line there
});

test("a half-minute film with its writer's prompt is ONE take, even when our own sums run over (12-24, the tailor's shop)", () => {
  const T = "Tailor shop: counter, one hook", say = (c: string, visual: string, where = T, secs?: number) => ({ visual, caption: c, where, ...(secs ? { secs } : {}) });
  const scenes = [say("", "MEI covers the machine.", T, 3), say("OMAR: I came for the keys, Mei. No hurry.", "OMAR walks in."), say("MEI: Nobody ever came for that one. Try it on.", "Medium on MEI."), say("", "OMAR pulls the jacket on.", T, 3), say("OMAR: Mei. This has your name on it.", "OMAR draws out a paper."), say("", "MEI takes the paper from OMAR.", T, 3), say("MEI: Dad's writing. 'Shoulders too wide. I left them for you, Mei.'", "Close on MEI reading."), say("", "MEI and OMAR step out; MEI locks the door.", "Street: sidewalk", 4), say("OMAR: Then I'll need a fitting.", "OMAR closes MEI's fingers over the keys.", "Street: sidewalk")];
  const o = { scenes, people: [{ id: "omar", name: "OMAR", look: "a man" }, { id: "mei", name: "MEI", look: "a woman" }] as never[], genre: "drama", targetSeconds: 30, maxSeconds: 30 };
  assert.ok(leanCalls(o as never).length > 1, "without it: cut in two, as it was");
  const c = leanCalls({ ...o, told: true } as never); assert.equal(c.length, 1); assert.equal(c[0].whole, true); assert.equal(c[0].seconds, 30); assert.ok(c[0].shots.every((s) => s.seconds >= 2));
  assert.ok(fs.readFileSync(path.join(root, "app", "lib", "lean-scenes.server.ts"), "utf8").includes("leanCalls({ told: !!filmTold("));
});

test("Wan films our words, never its own rewriting of them (12-24, the owner: \"Yes\")", () => {
  const src = fs.readFileSync(path.join(root, "app", "lib", "lean-scenes.ts"), "utf8"); assert.equal(src.split("...wanAsWritten(),").length - 1, 2, "a film in one take, and a film in several");
  assert.match(src, /env\.WAN_EXPAND === "on" \? \{\} : \{ enable_prompt_expansion: false \}/);
});
