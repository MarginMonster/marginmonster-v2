/* THE LEAN SCENE ENGINE — the pure part (app/lib/lean-scenes.ts, 2026-12-06). The owner, of bench clips made as ONE Kling call
 * for three shots with a plain short prompt and one clean start picture: "Why do those both look so much better than the films
 * were making in the app lol" — "Fix our shit. Run it through Kling 4." These pin the calls a film's script becomes: one per
 * scene, never over Kling 4's 30 seconds (Flash's 20), each shot 2–8 s and ≤ 512 characters, the speaker as `@ElementN says:
 * "<line>"` with N that actor's element order, ONE global line, and the request body fal's kling/v4/reference-to-video takes.
 * Run on the real scripts of the eleventh and twelfth films (tests/fixtures) and on a comedy and a romance in their shape. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  CALL_MAX_SECONDS, LEAN_ENGINES, LEAN_REALISM, SHOT_PROMPT_MAX, aspectOfSize, flashPrompt, leanAllowed, leanCalls, leanCastOf, leanCost,
  leanEngineOf, leanGlobalLine, leanMode, leanRequestBody, leanSeconds, shotFeeling, shotSeconds, turnsOf, type LeanCall, type LeanPerson, type LeanScriptShot,
} from "../app/lib/lean-scenes.ts";
import { enginePlaceWheres, placeKeyOf } from "../app/lib/film-seeds.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const fixture = (name: string): LeanScriptShot[] => JSON.parse(fs.readFileSync(path.join(here, "fixtures", name), "utf8"));
const ELEVENTH = fixture("eleventh-script.json");
const TWELFTH = fixture("twelfth-script.json");
const NURSES: LeanPerson[] = [{ name: "VALENTINA", id: "valentina" }, { name: "JAMAL", id: "tunde" }];

/** "Fluent by Monday" (the comedy, 2026-12-06) in the writer's shape: MEI and OMAR in an office, then a café. */
const COMEDY: LeanScriptShot[] = [
  { visual: "Omar hurries over to Mei at the window plants, phone in hand, panicked.", caption: "OMAR: I told the new boss I speak fluent Italian, and the client arrives on Monday.", where: "an open-plan office on a Monday morning, one wilting balloon tied to a chair", beat: "two", tone: "panicked", feel: "panicked" },
  { visual: "Mei stops watering and stares at Omar, one eyebrow raised.", caption: "MEI: You don't speak a single word of Italian.", where: "an open-plan office on a Monday morning, one wilting balloon tied to a chair", beat: "single", feel: "unimpressed" },
  { visual: "Omar presses his hands together, forcing a hopeful grin.", caption: "OMAR: Buon giorno? Please. Sit beside me and whisper every word.", where: "an open-plan office on a Monday morning, one wilting balloon tied to a chair", beat: "over", feel: "hopeful" },
  { visual: "Mei closes the phrasebook in Omar's hands.", where: "an open-plan office on a Monday morning, one wilting balloon tied to a chair", beat: "react" },
  { visual: "Mei and Omar sit across a café table, a phrasebook open between the cups.", caption: "MEI: Repeat after me, and do not improvise.", where: "a small corner café, rain on the windows", beat: "two", feel: "stern" },
  { visual: "Omar mouths the words to himself, eyes on the phrasebook.", caption: "OMAR: Piacere di conoscerla. That sounds like a sneeze.", where: "a small corner café, rain on the windows", beat: "single", feel: "nervous" },
];
const OFFICE: LeanPerson[] = [{ name: "MEI", id: "mei" }, { name: "OMAR", id: "omar" }];

/** A romance in the same shape, with a person the story INVENTED (the shop owner — no picture of her own). */
const ROMANCE: LeanScriptShot[] = [
  { visual: "Hana shakes the rain off her umbrella in the bookshop doorway as Andres steps in beside her.", caption: "HANA: There's room under here if you don't mind the drips.", where: "a narrow bookshop doorway in heavy rain, warm light behind the glass", beat: "two", feel: "shy" },
  { visual: "Andres laughs and leans in under the umbrella.", caption: "ANDRES: I've waited out worse storms with worse company.", where: "a narrow bookshop doorway in heavy rain, warm light behind the glass", beat: "single", feel: "warm" },
  { visual: "The shop owner opens the door behind them, a cardigan over her arm.", caption: "ROSALIND: You two can drip inside, I've got tea on.", where: "a narrow bookshop doorway in heavy rain, warm light behind the glass", beat: "two", feel: "amused" },
];
const COUPLE: LeanPerson[] = [{ name: "HANA", id: "hana" }, { name: "ANDRES", id: "andres" }, { name: "ROSALIND", id: "" }];

const everyCall = (calls: LeanCall[], max = CALL_MAX_SECONDS) => {
  for (const c of calls) {
    assert.ok(c.seconds >= 3 && c.seconds <= max, `call ${c.scene}.${c.part}: ${c.seconds} s`);
    assert.equal(c.multiPrompt.reduce((n, s) => n + s.duration, 0), c.seconds, "the shots add up to the call");
    assert.ok(c.elements.length <= 7 && c.voiced.length <= 3);
    for (const s of c.shots) {
      assert.ok(s.seconds >= 2 && s.seconds <= 8, `shot ${s.index}: ${s.seconds} s`);
      assert.ok(s.prompt.length > 0 && s.prompt.length <= SHOT_PROMPT_MAX, `shot ${s.index}: ${s.prompt.length} characters`);
      assert.ok(!/\s{2}/.test(s.prompt), "one line, no runs of spaces");
    }
  }
};
const covers = (calls: LeanCall[], n: number) => assert.deepEqual(calls.flatMap((c) => c.shots.map((s) => s.index)), Array.from({ length: n }, (_, i) => i), "every shot once, in order");

test("the switch: ACTED_LEAN — admin by default, on, off — and who it lets through", () => {
  assert.equal(leanMode({}), "admin");
  assert.equal(leanMode({ ACTED_LEAN: "" }), "admin");
  assert.equal(leanMode({ ACTED_LEAN: "admin" }), "admin");
  assert.equal(leanMode({ ACTED_LEAN: " ON " }), "on");
  assert.equal(leanMode({ ACTED_LEAN: "Off" }), "off");
  assert.equal(leanMode({ ACTED_LEAN: "yes" }), "admin", "anything else is the careful default");
  assert.equal(leanAllowed("admin", true), true);
  assert.equal(leanAllowed("admin", false), false);
  assert.equal(leanAllowed("on", false), true);
  assert.equal(leanAllowed("off", true), false);
});

test("who can be made lean: stock actors with element pictures and people the story invented — nobody else", () => {
  const ok = leanCastOf([{ name: "Valentina", faceUrl: "/avatars/valentina_0.jpg?v=3" }, { name: "Jamal", faceUrl: "/avatars/tunde_1.jpg" }, { name: "The old patient" }]);
  assert.deepEqual(ok, { ok: true, people: [{ name: "Valentina", id: "valentina" }, { name: "Jamal", id: "tunde" }, { name: "The old patient", id: "" }] });
  for (const [c, why] of [
    [{ name: "Sam", faceUrl: "/renders/upload-123.jpg" }, /not one of our stock actors/],
    [{ name: "Zed", faceUrl: "/avatars/zed_0.jpg" }, /not one of our stock actors/],
    [{ name: "Howl", faceUrl: "/avatars/howl_0.jpg", kind: "monster" }, /monster/],
    [{ name: "Pip", faceUrl: "/avatars/pip_0.jpg", kind: "cartoon" }, /cartoon/],
    [{ name: "The woman in the lake", faceUrl: "/renders/threat.jpg", role: "threat" }, /film's thing/],
    [{ name: "Mei", faceUrl: "/avatars/mei_0.jpg", ownVoice: true }, /voice the maker chose/],
  ] as const) {
    const r = leanCastOf([{ name: "Omar", faceUrl: "/avatars/omar_0.jpg" }, c]);
    assert.equal(r.ok, false, c.name);
    if (!r.ok) assert.match(r.why, why);
  }
  assert.deepEqual(leanCastOf([]), { ok: true, people: [] });
});

test("a shot's length: a line ≈ its words at 2.6 a second and one more, 2 to 8; a silent shot or an insert 3", () => {
  assert.equal(shotSeconds([]), 3);
  assert.equal(shotSeconds(turnsOf("MEI: No.")), 2);
  assert.equal(shotSeconds(turnsOf("MEI: You don't speak a single word of Italian.")), 4); // 8 words → 3.1 + 1
  assert.equal(shotSeconds(turnsOf("VALENTINA: She hasn't said one word to me in all the weeks she's been in this room.")), 7); // 16 → 7.15
  assert.equal(shotSeconds(turnsOf(`JAMAL: ${"word ".repeat(40)}`)), 8, "never past 8");
  assert.deepEqual(turnsOf(""), []);
  assert.deepEqual(turnsOf("(silence)"), []);
  assert.deepEqual(turnsOf("OMAR: Monday. MEI: No."), [{ speaker: "OMAR", line: "Monday." }, { speaker: "MEI", line: "No." }]);
});

test("the twelfth film's script: one call per scene, never over 30 s, every shot covered once, each shot short and plain", () => {
  const calls = leanCalls({ scenes: TWELFTH, people: NURSES, genre: "horror" });
  everyCall(calls);
  covers(calls, TWELFTH.length);
  // a scene is a run of shots in ONE place: room → corridor → room is three scenes, and a call never spans two places
  const keys = enginePlaceWheres(TWELFTH).map(placeKeyOf);
  for (const c of calls) for (const s of c.shots) assert.equal(keys[s.index], c.placeKey);
  assert.deepEqual(calls.map((c) => c.scene), [0, 1, 2]);
  assert.deepEqual(calls.map((c) => c.seconds), [26, 23, 20]);
  // both nurses are elements and both voices bound; no rule stacks — the realism words once a call, in its first shot
  for (const c of calls) {
    assert.deepEqual(c.elements.map((e) => e.id).sort(), ["tunde", "valentina"]);
    assert.equal(c.voiced.length, 2);
    assert.ok(c.shots[0].prompt.startsWith(leanGlobalLine("horror")));
    assert.ok(c.shots.slice(1).every((s) => !s.prompt.includes(LEAN_REALISM)));
    assert.ok(c.shots.every((s) => !/EXACTLY|NEVER|Do NOT|ONLY ONE/.test(s.prompt)), "no rule stacks");
  }
  assert.equal(leanSeconds(calls), 69);
});

test("speaker tags: each line is `@ElementN says: \"<line>\"` — N the speaker's element order in that call — word for word", () => {
  for (const [script, people] of [[TWELFTH, NURSES], [ELEVENTH, NURSES], [COMEDY, OFFICE]] as const) {
    const calls = leanCalls({ scenes: script, people, genre: "comedy" });
    for (const c of calls) for (const s of c.shots) {
      if (s.kind !== "spoken") { assert.ok(!/ says: "/.test(s.prompt), `shot ${s.index} has no line`); continue; }
      const t = s.turns[0];
      const n = c.elements.findIndex((e) => e.name === t.speaker) + 1;
      assert.ok(n > 0, `${t.speaker} is an element of the call`);
      // (the tag, its own feeling between commas, "says", its delivery in brackets, the line word for word)
      const line = t.line.replace(/["“”]/g, "'").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      assert.match(s.prompt, new RegExp(`@Element${n}(?:, [^"]+?,)? says(?: \\([^)"]+\\))?: "${line}"`), s.prompt);
      // a name in the words is its tag; no name is left untagged
      for (const e of c.elements) assert.ok(!new RegExp(`\\b${e.name}\\b`, "i").test(s.prompt.replace(/"[^"]*"/g, "")), `${e.name} left as a name in: ${s.prompt}`);
    }
  }
});

test("framing, picked simply: a call's first shot wide; lines close-up / over-the-shoulder in turn; silent medium; an insert an insert", () => {
  const calls = leanCalls({ scenes: TWELFTH, people: NURSES, genre: "horror" });
  assert.deepEqual(calls.map((c) => c.shots.map((s) => s.frame)), [
    ["wide", "close-up", "over-the-shoulder", "close-up", "medium"],
    ["wide", "close-up", "insert", "over-the-shoulder"],
    ["wide", "insert", "close-up", "medium"],
  ]);
  const over = calls[0].shots[2];
  assert.match(over.prompt, /^Over-the-shoulder shot from behind @Element1, on @Element2/);
  assert.match(calls[1].shots[2].prompt, /^Close-up insert, no faces: /);
  assert.match(calls[0].shots[4].prompt, /Nobody speaks\.$/);
  // a scene the writer opened on an insert still opens wide — its first frame is the place's picture
  const opened = leanCalls({ scenes: [{ visual: "A wall clock reads half past two.", where: "a ward corridor", beat: "insert", thing: "a wall clock" }, { visual: "Jamal looks up.", caption: "JAMAL: Half past already.", where: "a ward corridor" }], people: NURSES, present: { [placeKeyOf("a ward corridor")]: ["valentina", "jamal"] } });
  assert.deepEqual(opened[0].shots.map((s) => [s.kind, s.frame]), [["insert", "wide"], ["spoken", "close-up"]]);
  assert.match(opened[0].shots[0].prompt, /Wide shot of a ward corridor, @Element\d and @Element\d in frame\. A wall clock reads half past two\.$/);
});

test("who is where: the wide names whom its shot names — and, when the board's picture has the two on sides, which side", () => {
  const wheres = enginePlaceWheres(COMEDY).map(placeKeyOf);
  const calls = leanCalls({ scenes: COMEDY, people: OFFICE, genre: "comedy", present: { [wheres[0]]: ["mei", "omar"] }, sides: { [wheres[0]]: { left: "mei", right: "omar" } } });
  everyCall(calls);
  covers(calls, COMEDY.length);
  assert.equal(calls.length, 2);
  const office = calls[0];
  // OMAR speaks first, so he is @Element1; the board's picture has MEI on the left
  assert.deepEqual(office.elements.map((e) => e.name), ["OMAR", "MEI"]);
  assert.match(office.shots[0].prompt, /Wide shot of an open-plan office on a Monday morning, @Element2 on the left, @Element1 on the right\./);
  // the café has no picture's sides, and its action names both: the wide says no more
  assert.match(calls[1].shots[0].prompt, /Wide shot of a small corner café\. @Element1 and @Element2 sit across a café table/);
  // a one-person wide (the twelfth's room, VALENTINA alone at the bed) names her alone
  const twelfth = leanCalls({ scenes: TWELFTH, people: NURSES, genre: "horror" });
  assert.match(twelfth[2].shots[0].prompt, /Wide shot of a dim hospital patient room\. @Element1 steps alone to bed nine/);
  assert.ok(!twelfth[2].shots[0].prompt.includes("@Element2"));
  // a wide whose action names nobody says who the place's picture shows
  const quiet = leanCalls({ scenes: [{ visual: "Rain runs down the window.", where: COMEDY[0].where }, ...COMEDY.slice(1, 2)], people: OFFICE, present: { [wheres[0]]: ["mei", "omar"] } });
  assert.match(quiet[0].shots[0].prompt, /Wide shot of an open-plan office on a Monday morning, @Element\d and @Element\d in frame\. Rain runs down the window\./);
});

test("a person the story invented speaks by name — no element, no voice — and is never one of the elements", () => {
  const calls = leanCalls({ scenes: ROMANCE, people: COUPLE, genre: "romance" });
  everyCall(calls);
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].elements.map((e) => e.name), ["HANA", "ANDRES"]);
  assert.deepEqual(calls[0].voiced, ["HANA", "ANDRES"]);
  assert.ok(calls[0].shots[2].prompt.includes(`ROSALIND, amused, says: "You two can drip inside, I've got tea on."`));
  assert.ok(calls[0].shots[0].prompt.startsWith("The look: soft window light, warm tones, the background soft."));
});

test("a scene past 30 seconds is split into calls of the same scene — each within 30 (Flash: 20); a call under 3 s is held to 3", () => {
  const long = Array.from({ length: 8 }, (_, i) => ({ visual: `Mei and Omar argue, beat ${i + 1}.`, caption: `${i % 2 ? "MEI" : "OMAR"}: ${"this is one more word in a long line ".repeat(3).trim()}.`, where: "a stuck elevator between two floors" }));
  const calls = leanCalls({ scenes: long, people: OFFICE, genre: "comedy" });
  everyCall(calls);
  covers(calls, long.length);
  assert.deepEqual(calls.map((c) => [c.scene, c.part, c.seconds]), [[0, 0, 24], [0, 1, 24], [0, 2, 16]]);
  // every part of a split scene opens wide on the same place picture
  assert.ok(calls.every((c) => c.shots[0].frame === "wide" && c.placeKey === calls[0].placeKey));
  const flash = leanCalls({ scenes: long, people: OFFICE, genre: "comedy", maxSeconds: LEAN_ENGINES.kling4flash.maxSeconds });
  everyCall(flash, 20);
  covers(flash, long.length);
  assert.equal(flash.length, 4);
  // one two-second line alone in its place: held to Kling 4's three
  const short = leanCalls({ scenes: [{ visual: "Omar nods.", caption: "OMAR: Fine.", where: "a hallway" }], people: OFFICE });
  assert.deepEqual(short.map((c) => [c.seconds, c.shots[0].seconds]), [[3, 3]]);
});

test("every shot stays within 512 characters — the action is cut, never the line", () => {
  const wordy: LeanScriptShot[] = [{ visual: `Valentina ${"walks slowly along the endless corridor, past door after door, ".repeat(12)}and stops.`, caption: `VALENTINA: ${"Listen to me, ".repeat(14)}please.`, where: `a corridor ${"that goes on and on, ".repeat(10)}`, feel: "afraid" }];
  const [c] = leanCalls({ scenes: wordy, people: NURSES, genre: "horror" });
  const s = c.shots[0];
  assert.ok(s.prompt.length <= SHOT_PROMPT_MAX, String(s.prompt.length));
  assert.ok(s.prompt.includes(`@Element1, afraid, says: "${"Listen to me, ".repeat(14)}please."`), "the line whole");
});

test("at most 7 elements and 3 bound voices — whoever speaks is kept, and voiced, first", () => {
  const nine = ["MEI", "OMAR", "RAJ", "HANA", "ROSA", "LIN", "COLE", "ISLA", "KEIKO"];
  const people = nine.map((n) => ({ name: n, id: n.toLowerCase() }));
  const scene: LeanScriptShot[] = [{ visual: `${nine.join(", ")} crowd round the table.`, caption: "KEIKO: Cake first.", where: "a kitchen" }, { visual: "Isla laughs.", caption: "ISLA: Then speeches.", where: "a kitchen" }];
  const [c] = leanCalls({ scenes: scene, people });
  assert.equal(c.elements.length, 7);
  assert.ok(c.elements.some((e) => e.name === "KEIKO") && c.elements.some((e) => e.name === "ISLA"), "both speakers are elements");
  assert.equal(c.voiced.length, 3);
  assert.deepEqual(c.voiced.slice(0, 2).sort(), ["ISLA", "KEIKO"]);
  // (elements keep the order the words name them in: @Element1 is whoever comes first)
  assert.equal(c.elements[0].name, "KEIKO");
});

test("the request body: Kling 4 — multi_prompt, the total, the place picture first, elements with their voice, 1080p, the still's frame", () => {
  const [c] = leanCalls({ scenes: COMEDY.slice(0, 4), people: OFFICE, genre: "comedy" });
  const base = "https://easymodeapp.com";
  const filesFor = (id: string) => ({ frontalImage: `${base}/cast-elements/${id}/front.jpg?v=1`, referenceImages: ["q-left", "q-right", "profile", "extra"].map((f) => `${base}/cast-elements/${id}/${f}.jpg?v=1`) });
  const body = leanRequestBody(c, { placeImage: `${base}/renders/tm-master.jpg`, filesFor, voiceFor: (id) => (id === "mei" ? "958000000000000001" : ""), aspect: "9:16" });
  assert.deepEqual(Object.keys(body), ["multi_prompt", "duration", "image_urls", "elements", "resolution", "aspect_ratio"]);
  assert.equal(body.resolution, "1080p");
  assert.equal(body.duration, c.seconds);
  assert.deepEqual(body.image_urls, [`${base}/renders/tm-master.jpg`]);
  assert.equal(body.start_image_url, undefined);
  assert.deepEqual(body.multi_prompt, c.multiPrompt);
  const els = body.elements as Array<Record<string, unknown>>;
  assert.equal(els.length, 2);
  assert.equal((els[0].reference_image_urls as string[]).length, 3, "1–3 angles");
  // OMAR has no voice yet: his element goes without one; MEI's carries hers
  assert.deepEqual(els.map((e) => e.voice_id), [undefined, "958000000000000001"]);
  assert.ok(!("prompt" in body));
});

test("the request body: Kling 4 Flash — ONE prompt of its shots, no voices, 720p", () => {
  const flash = leanEngineOf("kling4flash")!;
  const [c] = leanCalls({ scenes: COMEDY.slice(0, 3), people: OFFICE, genre: "comedy", maxSeconds: flash.maxSeconds });
  const body = leanRequestBody(c, { placeImage: "https://x.test/a.jpg", filesFor: () => ({ frontalImage: "f", referenceImages: ["r"] }), voiceFor: () => "958000000000000001", aspect: "16:9", engine: flash });
  assert.ok(!("multi_prompt" in body));
  assert.equal(body.prompt, flashPrompt(c));
  assert.match(String(body.prompt), /^Shot 1 \(\d+s\): The look: /);
  assert.match(String(body.prompt), /\nShot 2 \(\d+s\): /);
  assert.equal(body.resolution, "720p");
  assert.ok((body.elements as Array<Record<string, unknown>>).every((e) => !("voice_id" in e)));
  assert.equal(leanEngineOf("kling3"), null);
  assert.equal(leanEngineOf("kling4")?.model, "kling/v4/reference-to-video");
  assert.equal(flash.model, "kling/v4/flash/reference-to-video");
});

/* EMOTION AND CONTEXT (the owner, 2026-12-06): "We need to keep in mind that we may need some tweaks for emotion and context
 * (horror, sad moment in horror, hopeful scene in horror, or in comedy - funny, sad etc)". Each shot carries ITS OWN feeling and
 * delivery from the writer's fields for it; the call's one global line is the genre's look only — never one mood for all. */
const FEAR = /\b(?:afraid|fear\w*|scared|terrif\w*|dread\w*|horrif\w*|panic\w*)\b/i;
const FUNNY = /\b(?:funny|laugh\w*|jok\w*|comic\w*|hilari\w*|grin\w*|playful)\b/i;
const HORROR_MOODS: LeanScriptShot[] = [
  { visual: "Valentina sits on the edge of the empty bed, holding the old woman's knitted shawl.", caption: "VALENTINA: She used to hum while I changed her sheets. I never asked her the song.", where: "a dim hospital patient room, bed nine against the wall", beat: "single", feel: "grieving, close to tears", tone: "quiet, breaking" },
  { visual: "Jamal sits down beside her and puts the shawl around her shoulders.", caption: "JAMAL: Then we find out. Tomorrow, in daylight, we ask her family.", where: "a dim hospital patient room, bed nine against the wall", beat: "two", feel: "gentle, hopeful", tone: "soft, steady" },
  { visual: "Valentina and Jamal stand at the window as the first grey light comes in.", where: "a dim hospital patient room, bed nine against the wall", beat: "hold", feel: "hopeful" },
  { visual: "Behind them the shawl slides off the bed by itself.", caption: "JAMAL: Did you hear that?", where: "a dim hospital patient room, bed nine against the wall", beat: "single", feel: "suddenly afraid", tone: "a sharp whisper" },
];

test("a horror film's SAD shot and HOPEFUL shot keep their own feeling — and none of them is told a blanket fear", () => {
  const calls = leanCalls({ scenes: HORROR_MOODS, people: NURSES, genre: "horror" });
  everyCall(calls);
  const shots = calls.flatMap((c) => c.shots);
  // the global line is the LOOK only: light and colour, no mood
  assert.ok(!FEAR.test(leanGlobalLine("horror")), leanGlobalLine("horror"));
  assert.ok(!/\bhorror\b/i.test(leanGlobalLine("horror")), "the genre's look, not its name");
  // the sad one: her own feeling before "says", her own delivery after it — and no fear in it
  assert.match(shots[0].prompt, /@Element1, grieving, close to tears, says \(quiet, breaking\): "She used to hum/);
  assert.ok(!FEAR.test(shots[0].prompt.replace(leanGlobalLine("horror"), "")), shots[0].prompt);
  // the hopeful one, spoken
  assert.match(shots[1].prompt, /@Element2, gentle, hopeful, says \(soft, steady\): "Then we find out/);
  assert.ok(!FEAR.test(shots[1].prompt));
  // the hopeful one, silent: the feeling rides with the two in the framing
  assert.match(shots[2].prompt, /^Medium shot of @Element1 and @Element2, hopeful\. @Element1 and @Element2 stand at the window as the first grey light comes in\. Nobody speaks\.$/);
  assert.ok(!FEAR.test(shots[2].prompt));
  // and the scare is afraid only where its own words say so
  assert.match(shots[3].prompt, /@Element2, suddenly afraid, says \(a sharp whisper\): "Did you hear that\?"/);
});

test("a comedy's SAD shot is not told to be funny; its funny shot is funny by its own words only", () => {
  const scenes: LeanScriptShot[] = [
    { visual: "Omar stares at the rejection email on his phone.", caption: "OMAR: They said no. All six of them said no.", where: "an open-plan office on a Monday morning", beat: "single", feel: "heartbroken, holding it in", tone: "flat, quiet" },
    { visual: "Mei pulls a chair over and sits with him.", caption: "MEI: Then we send a seventh, and this time I write it.", where: "an open-plan office on a Monday morning", beat: "two", feel: "warm, determined", tone: "gentle" },
    { visual: "Omar reads her first line and snorts.", caption: "OMAR: You opened with a pun about pasta.", where: "an open-plan office on a Monday morning", beat: "single", feel: "laughing despite himself", tone: "teasing" },
  ];
  const calls = leanCalls({ scenes, people: OFFICE, genre: "comedy" });
  const shots = calls.flatMap((c) => c.shots);
  assert.ok(!FUNNY.test(leanGlobalLine("comedy")), leanGlobalLine("comedy"));
  // ("flat" is taken out of a TONE — lean-scenes.ts → unflat; the owner, 2026-12-06: "its still kind of flat")
  assert.match(shots[0].prompt, /@Element1, heartbroken, holding it in, says \(quiet\): "They said no/);
  assert.ok(!FUNNY.test(shots[0].prompt), shots[0].prompt);
  assert.ok(!FUNNY.test(shots[1].prompt), shots[1].prompt);
  assert.match(shots[2].prompt, /laughing despite himself, says \(teasing\)/);
  // every genre's look is a look: no mood words, no laughter, no fear
  for (const g of ["comedy", "thriller", "action", "romance", "scifi", "fantasy", "mystery", "horror", "moral", "testmovie", "unknown"]) {
    const line = leanGlobalLine(g);
    assert.ok(!FEAR.test(line) && !FUNNY.test(line) && !/\b(?:sad|happy|tense|eerie|creepy|romantic|cheerful|mood)\b/i.test(line), line);
    assert.ok(line.endsWith(LEAN_REALISM));
  }
});

test("a shot with no feeling of its own is told none — the engine never invents one", () => {
  const calls = leanCalls({ scenes: ELEVENTH, people: NURSES, genre: "horror" });
  for (const c of calls) for (const s of c.shots) {
    const src = ELEVENTH[s.index];
    if (!src.feel && !src.tone && s.kind === "spoken") assert.match(s.prompt, /@Element\d says: "/, s.prompt);
  }
  // a silent shot with no feel of its own: its people, and nothing said of how they feel
  const twelfth = leanCalls({ scenes: TWELFTH, people: NURSES, genre: "horror" });
  assert.match(twelfth[0].shots[4].prompt, /^Medium shot of @Element1 and @Element2\. The door swings shut/);
  // the writer's fields, read the engine's way (acted-grammar.ts → feelingOf): the face, then the voice; the same words once
  assert.deepEqual(shotFeeling({ feel: "hopeful.", tone: "hopeful" }), { feel: "hopeful", tone: "" });
  assert.deepEqual(shotFeeling({ tone: "low, uneasy" }), { feel: "", tone: "low, uneasy" });
  assert.deepEqual(shotFeeling({ feel: "\"scared\"", tone: "" }), { feel: "scared", tone: "" });
  assert.deepEqual(shotFeeling({}), { feel: "", tone: "" });
});

test("the frame closest to the still; the cost at fal's 1080p price ($0.235 a second)", () => {
  assert.equal(aspectOfSize(1080, 1920), "9:16");
  assert.equal(aspectOfSize(1920, 1080), "16:9");
  assert.equal(aspectOfSize(1024, 1024), "1:1");
  assert.equal(aspectOfSize(1200, 900), "4:3");
  assert.equal(aspectOfSize(0, 0, "16:9"), "16:9");
  const fake = (seconds: number[]): LeanCall[] => seconds.map((s, i) => ({ placeKey: "p", where: "p", scene: i, part: 0, shots: [], seconds: s, elements: [], voiced: [], multiPrompt: [] }));
  assert.equal(leanCost(fake([26, 26])), 12.22, "a 52-second film");
  assert.equal(leanCost(fake([26, 26]), LEAN_ENGINES.kling4flash.perSecond), 4.89);
});

/* ---- THE PLACE IS A REFERENCE, NOT THE FIRST FRAME (2026-12-06, "Fluent Under Pressure": the drawn place picture's woman was
 * not MEI, and Kling held the first frame as the truth for the whole scene) ---- */
import { PLACE_REF } from "../app/lib/lean-scenes.ts";

test("every call's first shot names the place picture as @Image1 — and the body carries it as image_urls, a first frame only when given", () => {
  const scene: LeanScriptShot[] = [{ visual: "Mei pours coffee.", caption: "MEI: Morning.", where: "a kitchen" }, { visual: "Omar yawns.", caption: "OMAR: Barely.", where: "a kitchen" }];
  const [c] = leanCalls({ scenes: scene, people: [{ name: "MEI", id: "mei" }, { name: "OMAR", id: "omar" }], genre: "comedy" });
  assert.ok(c.shots[0].prompt.includes(PLACE_REF), c.shots[0].prompt);
  assert.ok(c.shots.slice(1).every((s) => !s.prompt.includes("@Image1")), "said once, in the first shot");
  const files = () => ({ frontalImage: "f", referenceImages: ["r"] });
  const first = leanRequestBody(c, { placeImage: "https://easymodeapp.com/renders/p.jpg", filesFor: files, aspect: "16:9" });
  assert.deepEqual(first.image_urls, ["https://easymodeapp.com/renders/p.jpg"]);
  assert.equal(first.start_image_url, undefined);
  const carried = leanRequestBody(c, { placeImage: "https://easymodeapp.com/renders/p.jpg", startImage: "https://easymodeapp.com/renders/last.jpg", filesFor: files, aspect: "16:9" });
  assert.equal(carried.start_image_url, "https://easymodeapp.com/renders/last.jpg");
  assert.deepEqual(carried.image_urls, ["https://easymodeapp.com/renders/p.jpg"]);
});
