// (these tests pin the calls as they were cut before ONE TAKE — lean-scenes.ts → oneTake)
process.env.LEAN_ONE_TAKE ??= "off";
// (THE TAKES AS THEY WERE CUT BEFORE 2026-12-19 — these tests pin other things (framing, lengths, restarts, the board's picture)
//  on scripts with inserts in them. Since 12-19 a shot with nobody in it is a take of its own, sent no faces; that grouping,
//  and what a take starts on, are pinned in lean-whole-shot.test.ts. LEAN_EMPTY_TAKE=off is the kept way back.)
process.env.LEAN_EMPTY_TAKE = "off";
// (…and the closing reaction close-up the engine used to add after a last spoken line — off since 12-19 for a film whose
//  shots are sent whole (lean-scenes.ts → lastReactionOn; pinned in lean-whole-shot.test.ts). LEAN_LAST_REACTION=on is the way back.)
process.env.LEAN_LAST_REACTION = "on";
// (…and a person who walks in mid-scene starting a take of their own — lean-scenes.ts → LEAN_ARRIVAL_TAKE, same day, same place.)
process.env.LEAN_ARRIVAL_TAKE = "off"; process.env.LEAN_QUICK_SHOTS = "on";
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
  CALL_MAX_SECONDS, LEAN_ENGINES, LEAN_REALISM, LEAN_REALISM_SHORT, SHOT_PROMPT_MAX, aspectOfSize, flashPrompt, leanAllowed, leanCalls, leanCastOf, leanCost,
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
// (the film's last call may end on the added silent REACTION close-up — it carries its line's index, so it is counted once)
const isReaction = (c: LeanCall, k: number) => k > 0 && k === c.shots.length - 1 && c.shots[k].kind === "silent" && c.shots[k].index === c.shots[k - 1].index;
const covers = (calls: LeanCall[], n: number) => {
  assert.deepEqual(calls.flatMap((c) => c.shots.filter((_, k) => !isReaction(c, k)).map((s) => s.index)), Array.from({ length: n }, (_, i) => i), "every shot once, in order");
  calls.slice(0, -1).forEach((c) => assert.ok(c.shots.every((_, k) => !isReaction(c, k)), "a reaction only in the film's last call"));
};

test("the switch: ACTED_LEAN — admin by default, on, off — and who it lets through", () => {
  assert.equal(leanMode({}), "on"); // (every customer since 2026-12-09 — the owner: "Customers need to get the new engines")
  assert.equal(leanMode({ ACTED_LEAN: "" }), "on");
  assert.equal(leanMode({ ACTED_LEAN: "admin" }), "admin");
  assert.equal(leanMode({ ACTED_LEAN: " ON " }), "on");
  assert.equal(leanMode({ ACTED_LEAN: "Off" }), "off");
  assert.equal(leanMode({ ACTED_LEAN: "yes" }), "on", "anything else is the default — on for everyone");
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

test("a shot's length: a line ≈ its words at 2.6 a second and one more, 1 to 8; a wordless shot or an insert the writer's secs, else 3", () => {
  assert.equal(SHOT_MIN_SECONDS, 1);
  assert.equal(shotSeconds([]), 3);
  assert.equal(shotSeconds(turnsOf("MEI: No.")), 1); // 1 word → 1.4
  assert.equal(shotSeconds(turnsOf("MEI: No way.")), 2); // 2 words → 1.8
  assert.equal(shotSeconds(turnsOf("MEI: You don't speak a single word of Italian.")), 4); // 8 words → 3.1 + 1
  assert.equal(shotSeconds(turnsOf("VALENTINA: She hasn't said one word to me in all the weeks she's been in this room.")), 7); // 16 → 7.15
  assert.equal(shotSeconds(turnsOf(`JAMAL: ${"word ".repeat(40)}`)), 8, "never past 8");
  assert.deepEqual(turnsOf(""), []);
  assert.deepEqual(turnsOf("(silence)"), []);
  assert.deepEqual(turnsOf("OMAR: Monday. MEI: No."), [{ speaker: "OMAR", line: "Monday." }, { speaker: "MEI", line: "No." }]);
  // a wordless shot or an insert: the writer's own secs (1–8), none given → 3 — in the calls too
  assert.deepEqual([wordlessSeconds(4), wordlessSeconds("2"), wordlessSeconds(1), wordlessSeconds(12), wordlessSeconds(undefined), wordlessSeconds(-3)], [4, 2, 1, 4, 3, 3]); // (a wordless beat at most 4 s — 2026-12-09, the length)
  const [c] = leanCalls({ scenes: [
    { visual: "Mei glances at the door.", where: "a hallway", secs: 1 },
    { visual: "A clock on the wall.", where: "a hallway", beat: "insert", reads: "9:15", secs: 4 },
    { visual: "Mei waits.", where: "a hallway" },
    { visual: "Mei nods.", caption: "MEI: No.", where: "a hallway" },
  ], people: OFFICE, genre: "horror" });
  assert.deepEqual(c.shots.map((s) => [s.kind, s.seconds]), [["silent", 1], ["insert", 4], ["silent", 3], ["spoken", 1]]);
  assert.equal(c.seconds, 9);
  // the eleventh film's script says its opening silent shot is 8 s and its two inserts 4 s each — the inserts are; the silent
  // opening is held to WORDLESS_MAX_SECONDS (2026-12-09, the length)
  const eleventh = leanCalls({ scenes: ELEVENTH, people: NURSES, genre: "horror" }).flatMap((x) => x.shots);
  assert.deepEqual([0, 6, 8].map((i) => eleventh.find((s) => s.index === i)!.seconds), [4, 4, 4]);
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
  // both nurses are elements and both voices bound; no rule stacks — the realism words at most once a call, in its first shot
  // (…a first shot that would pass 512 characters drops the genre's look, then shortens the realism words to
  //  LEAN_REALISM_SHORT — "nobody looks into the camera" stays: shotWords. The corridor's and the room's opening lines are
  //  that long)
  const leadOf = (p: string) => (p.startsWith(`${leanGlobalLine("horror")} ${PLACE_REF} `) ? "full" : p.startsWith(`${LEAN_REALISM} ${PLACE_REF} `) ? "realism" : p.startsWith(`${LEAN_REALISM_SHORT} ${PLACE_REF} `) ? "short" : p.startsWith(`${PLACE_REF} `) ? "place" : "none");
  assert.deepEqual(calls.map((c) => leadOf(c.shots[0].prompt)), ["full", "short", "short"]);
  for (const c of calls) {
    assert.deepEqual(c.elements.map((e) => e.id).sort(), ["tunde", "valentina"]);
    // (12-19: a voice is bound only to who SPEAKS in the call — a silent clone read its sample aloud)
    assert.ok(c.voiced.length >= 1 && c.voiced.length <= 2, String(c.voiced));
    assert.ok(c.shots[0].prompt.includes("Nobody looks into the camera; only the quoted lines are spoken."), c.shots[0].prompt);
    assert.ok(c.shots.slice(1).every((s) => !s.prompt.includes(LEAN_REALISM) && !s.prompt.includes(LEAN_REALISM_SHORT)));
    assert.ok(c.shots.every((s) => !/EXACTLY|NEVER|Do NOT|ONLY ONE/.test(s.prompt)), "no rule stacks");
  }
  assert.equal(leanSeconds(calls), 69);
});

test("speaker tags: each line is `@ElementN says: \"<line>\"` — N the speaker's element order in that call — word for word", () => {
  for (const [script, people] of [[TWELFTH, NURSES], [ELEVENTH, NURSES], [COMEDY, OFFICE]] as const) {
    const calls = leanCalls({ scenes: script, people, genre: "comedy" });
    for (const c of calls) for (const s of c.shots) {
      if (s.kind !== "spoken") { assert.ok(!/ says(?: to [^:"]+)?: "/.test(s.prompt), `shot ${s.index} has no line`); continue; }
      const t = s.turns[0];
      const n = c.elements.findIndex((e) => e.name === t.speaker) + 1;
      assert.ok(n > 0, `${t.speaker} is an element of the call`);
      // (the tag, its own feeling between commas, "says to" the other element, its delivery in brackets, the line word for word)
      const line = t.line.replace(/["“”]/g, "'").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const m = new RegExp(`@Element${n}(?:, [^"]+?,)? says(?: to @Element(\\d+))?(?: \\([^)"]+\\))?: "${line}"`).exec(s.prompt);
      assert.ok(m, s.prompt);
      // (said TO the other one of the two — never to the speaker; to nobody only when the shot has the speaker ALONE, or the
      //  call has nobody else: the eleventh's JAMAL line, split off into a 6 s part of its own, names only him)
      const src = script[s.index];
      // (…or the line is said to oneself — "mouths the words to himself": round 30, no listener)
      if (/\balone\b|\bto (?:himself|herself|themselves)\b|\bmutter/i.test(`${String(src.visual || "")} ${String((src as { tone?: string }).tone || "")}`) || c.elements.length === 1) assert.equal(m![1], undefined, s.prompt);
      else assert.ok(m![1] && Number(m![1]) !== n, s.prompt);
      // a name in the words is its tag; no name is left untagged
      for (const e of c.elements) assert.ok(!new RegExp(`\\b${e.name}\\b`, "i").test(s.prompt.replace(/"[^"]*"/g, "")), `${e.name} left as a name in: ${s.prompt}`);
    }
  }
});

test("framing: a scene's first shot wide; then the writer's beat — single/react close-up, over over-the-shoulder, two medium; silent medium; an insert an insert", () => {
  const calls = leanCalls({ scenes: TWELFTH, people: NURSES, genre: "horror" });
  // (the twelfth's beats: hold two over single hold | two single insert two | single insert two reveal)
  assert.deepEqual(calls.map((c) => c.shots.map((s) => s.frame)), [
    ["wide", "medium", "over-the-shoulder", "close-up", "wide"], // (the door swinging shut is a THING's shot: wide — round 29)
    ["wide", "close-up", "insert", "medium"],
    ["wide", "insert", "medium", "medium"],
  ]);
  const over = calls[0].shots[2];
  assert.match(over.prompt, /^In @Image1\. Over-the-shoulder shot: @Element1's shoulder and the back of their head in the foreground, @Element2 facing them\. /);
  assert.match(calls[1].shots[2].prompt, /^In @Image1\. Close-up insert, no faces: /);
  assert.match(calls[0].shots[4].prompt, /Nobody speaks\.$/);
  // a scene the writer opened on an insert still opens wide — its first frame is the place's picture
  const opened = leanCalls({ scenes: [{ visual: "A wall clock reads half past two.", where: "a ward corridor", beat: "insert", thing: "a wall clock" }, { visual: "Jamal looks up.", caption: "JAMAL: Half past already.", where: "a ward corridor" }], people: NURSES, present: { [placeKeyOf("a ward corridor")]: ["valentina", "jamal"] } });
  // (…and, the film's last line being spoken, the one it was said to reacts in a silent close-up)
  assert.deepEqual(opened[0].shots.map((s) => [s.kind, s.frame]), [["insert", "wide"], ["spoken", "close-up"], ["silent", "close-up"]]);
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
  // (…and, ALONE, her line is said to nobody: JAMAL is not named anywhere in the shot)
  assert.ok(!twelfth[2].shots[0].prompt.includes("@Element2"), twelfth[2].shots[0].prompt);
  // a wide whose action names nobody says who the place's picture shows
  const quiet = leanCalls({ scenes: [{ visual: "Rain runs down the window.", where: COMEDY[0].where }, ...COMEDY.slice(1, 2)], people: OFFICE, present: { [wheres[0]]: ["mei", "omar"] } });
  assert.match(quiet[0].shots[0].prompt, /Wide shot of an open-plan office on a Monday morning, @Element\d and @Element\d in frame\. Rain runs down the window\./);
});

test("a line is said to the one the speaker TALKS WITH — not to someone only mentioned (\"The Italian Earpiece\": Mei was outside)", () => {
  const where = "a glass-walled meeting room";
  const scenes = [
    { visual: "Mei hands Omar an earpiece by the door.", caption: "MEI: I feed you Italian, you say it back.", where: "an office corridor" },
    { visual: "Rossato sits across the table from Omar.", caption: "ROSSATO: Sono felice di essere qui.", where },
    { visual: "Omar leans toward the earpiece, repeating Mei's words badly.", caption: "OMAR: Felpa. Il pane.", where },
    { visual: "Rossato smiles, Mei's voice still crackling in the earpiece.", caption: "ROSSATO: I know. I'm from Croydon.", where },
  ];
  const people = [{ name: "OMAR", id: "omar" }, { name: "MEI", id: "mei" }, { name: "ROSSATO", id: "rosa" }];
  const calls = leanCalls({ scenes, people, genre: "comedy" });
  assert.equal(calls.length, 2);
  const call = calls[1];
  const shots = call.shots;
  const tagOf = (n: string) => `@Element${call.elements.findIndex((e) => e.name === n) + 1}`;
  // Omar's line is said to the client he is talking with, not to Mei in his ear
  assert.ok(shots[1].prompt.includes(`says to ${tagOf("ROSSATO")}`), shots[1].prompt);
  // the punchline is said to Omar — and the last face is his
  assert.ok(shots[2].prompt.includes(`says to ${tagOf("OMAR")}`), shots[2].prompt);
  if (call.elements.some((e) => e.name === "MEI")) assert.ok(!shots.some((s) => s.prompt.includes(`${tagOf("MEI")}'s shoulder`) || s.prompt.includes(`Close-up of ${tagOf("MEI")}`)), "Mei, gone, is never filmed");
});

test("a person the story invented speaks by name — no element, no voice — and is never one of the elements", () => {
  const calls = leanCalls({ scenes: ROMANCE, people: COUPLE, genre: "romance" });
  everyCall(calls);
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].elements.map((e) => e.name), ["HANA", "ANDRES"]);
  assert.deepEqual(calls[0].voiced, ["HANA", "ANDRES"]);
  assert.ok(calls[0].shots[2].prompt.includes(`ROSALIND, amused, says to @Element2: "You two can drip inside, I've got tea on."`), calls[0].shots[2].prompt);
  // (its whole action does not fit beside the full lead: the genre's look goes first, the realism words stay — shotWords)
  assert.ok(calls[0].shots[0].prompt.startsWith(`${LEAN_REALISM} ${PLACE_REF} Wide shot of a narrow bookshop doorway in heavy rain. @Element1 shakes the rain off her umbrella in the bookshop doorway as @Element2 steps in beside her.`), calls[0].shots[0].prompt);
  // (a short opening keeps the look: the romance's own)
  const [brief] = leanCalls({ scenes: [{ ...ROMANCE[0], visual: "Hana waits.", caption: "HANA: Hi." }], people: COUPLE, genre: "romance" });
  assert.ok(brief.shots[0].prompt.startsWith(`${leanGlobalLine("romance")} ${PLACE_REF} `), brief.shots[0].prompt);
  assert.ok(leanGlobalLine("romance").startsWith("The look: soft window light, warm tones, the background soft."));
});

test("a scene past 30 seconds is split into calls of the same scene — each within 30 (Flash: 20); a call under 3 s is held to 3", () => {
  const long = Array.from({ length: 8 }, (_, i) => ({ visual: `Mei and Omar argue, beat ${i + 1}.`, caption: `${i % 2 ? "MEI" : "OMAR"}: ${"this is one more word in a long line ".repeat(3).trim()}.`, where: "a stuck elevator between two floors" }));
  const calls = leanCalls({ scenes: long, people: OFFICE, genre: "comedy" });
  everyCall(calls);
  covers(calls, long.length);
  // (the last part ends on a line: +2 s for the silent reaction close-up)
  assert.deepEqual(calls.map((c) => [c.scene, c.part, c.seconds]), [[0, 0, 24], [0, 1, 24], [0, 2, 18]]);
  // every part of a split scene is the same place picture; only the scene's FIRST part opens wide — a part that carries on
  // takes its own shot's framing (no beat here: the close-up)
  assert.ok(calls.every((c) => c.placeKey === calls[0].placeKey));
  assert.deepEqual(calls.map((c) => c.shots[0].frame), ["wide", "close-up", "close-up"]);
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
  // (alone in the call: said to nobody; afraid — no smile)
  assert.ok(s.prompt.includes(`@Element1, afraid, no smile, says: "${"Listen to me, ".repeat(14)}please."`), "the line whole");
});

test("at most 7 elements and 3 bound voices — whoever speaks is kept, and voiced, first", () => {
  const nine = ["MEI", "OMAR", "RAJ", "HANA", "ROSA", "LIN", "COLE", "ISLA", "KEIKO"];
  const people = nine.map((n) => ({ name: n, id: n.toLowerCase() }));
  const scene: LeanScriptShot[] = [{ visual: `${nine.join(", ")} crowd round the table.`, caption: "KEIKO: Cake first.", where: "a kitchen" }, { visual: "Isla laughs.", caption: "ISLA: Then speeches.", where: "a kitchen" }];
  const [c] = leanCalls({ scenes: scene, people });
  assert.equal(c.elements.length, 7);
  assert.ok(c.elements.some((e) => e.name === "KEIKO") && c.elements.some((e) => e.name === "ISLA"), "both speakers are elements");
  // (12-19: only the two who speak are voiced)
  assert.deepEqual([...c.voiced].sort(), ["ISLA", "KEIKO"]);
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
  // OMAR has no voice yet and speaks too: neither is locked (12-19 — a take locks voices only when every speaker has one;
  //  else Kling read Daniel's line in MEI's locked voice). LEAN_VOICES_ALL=off: MEI's alone, as before.
  assert.deepEqual(els.map((e) => e.voice_id), [undefined, undefined]);
  process.env.LEAN_VOICES_ALL = "off";
  try {
    const old = leanRequestBody(c, { placeImage: `${base}/renders/tm-master.jpg`, filesFor, voiceFor: (id) => (id === "mei" ? "958000000000000001" : ""), aspect: "9:16" });
    assert.deepEqual((old.elements as Array<Record<string, unknown>>).map((e) => e.voice_id), [undefined, "958000000000000001"]);
  } finally { delete process.env.LEAN_VOICES_ALL; }
  const both = leanRequestBody(c, { placeImage: `${base}/renders/tm-master.jpg`, filesFor, voiceFor: (id) => "v-" + id, aspect: "9:16" });
  assert.ok((both.elements as Array<Record<string, unknown>>).every((e) => String(e.voice_id).startsWith("v-")), "every speaker has one: all locked");
  assert.ok(!("prompt" in body));
});

test("the request body: Kling 4 Flash — ONE prompt of its shots, no voices, 720p", () => {
  const flash = leanEngineOf("kling4flash")!;
  const [c] = leanCalls({ scenes: COMEDY.slice(0, 3), people: OFFICE, genre: "comedy", maxSeconds: flash.maxSeconds });
  const body = leanRequestBody(c, { placeImage: "https://x.test/a.jpg", filesFor: () => ({ frontalImage: "f", referenceImages: ["r"] }), voiceFor: () => "958000000000000001", aspect: "16:9", engine: flash });
  assert.ok(!("multi_prompt" in body));
  assert.equal(body.prompt, flashPrompt(c));
  // (the first shot's action is long: its genre look goes before its action is cut — the realism words and place stay)
  assert.ok(String(body.prompt).startsWith(`Shot 1 (7s): ${LEAN_REALISM} ${PLACE_REF} Wide shot of `), String(body.prompt));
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
  assert.match(shots[0].prompt, /@Element1, grieving, close to tears, says to @Element2 \(quiet, breaking\): "She used to hum/);
  assert.ok(!FEAR.test(shots[0].prompt.replace(leanGlobalLine("horror"), "")), shots[0].prompt);
  // the hopeful one, spoken
  assert.match(shots[1].prompt, /@Element2, gentle, hopeful, says to @Element1 \(soft, steady\): "Then we find out/);
  assert.ok(!FEAR.test(shots[1].prompt));
  // the hopeful one, silent: the feeling rides with the two in the framing
  assert.match(shots[2].prompt, /^In @Image1\. Medium shot of @Element1 and @Element2, hopeful\. @Element1 and @Element2 stand at the window as the first grey light comes in\. Nobody speaks\.$/);
  assert.ok(!FEAR.test(shots[2].prompt));
  // and the scare is afraid only where its own words say so — and does not smile
  assert.match(shots[3].prompt, /@Element2, suddenly afraid, no smile, says to @Element1 \(a sharp whisper\): "Did you hear that\?"/);
  // (horror ends on what is SEEN: no reaction shot after its last line)
  assert.equal(shots.length, HORROR_MOODS.length);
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
  assert.match(shots[0].prompt, /@Element1, heartbroken, holding it in, says to @Element2 \(quiet\): "They said no/);
  assert.ok(!FUNNY.test(shots[0].prompt), shots[0].prompt);
  assert.ok(!FUNNY.test(shots[1].prompt), shots[1].prompt);
  assert.match(shots[2].prompt, /laughing despite himself, says to @Element2 \(teasing\)/);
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
    // (a call of one person — the eleventh's split-off JAMAL part — says its line to nobody)
    if (!src.feel && !src.tone && s.kind === "spoken") assert.match(s.prompt, c.elements.length === 1 ? /@Element1 says: "/ : /@Element\d says to @Element\d: "/, s.prompt);
  }
  // a silent shot with no feel of its own: its people, and nothing said of how they feel
  const twelfth = leanCalls({ scenes: TWELFTH, people: NURSES, genre: "horror" });
  assert.match(twelfth[0].shots[4].prompt, /^In @Image1\. Wide shot of [^.]+\. The door swings shut/);
  // the writer's fields, read the engine's way (acted-grammar.ts → feelingOf): the face, then the voice; the same words once
  assert.deepEqual(shotFeeling({ feel: "hopeful.", tone: "hopeful" }), { feel: "hopeful", tone: "" });
  assert.deepEqual(shotFeeling({ tone: "low, uneasy" }), { feel: "", tone: "low, uneasy" });
  // (a frightened face is told not to smile)
  assert.deepEqual(shotFeeling({ feel: "\"scared\"", tone: "" }), { feel: "scared, no smile", tone: "" });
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
  // (said in full once, in the first shot; every later shot is anchored to it again — "In @Image1.")
  assert.ok(c.shots.slice(1).every((s) => !s.prompt.includes(PLACE_REF) && s.prompt.startsWith("In @Image1. ")), "the full reference once; later shots anchored");
  const files = () => ({ frontalImage: "f", referenceImages: ["r"] });
  const first = leanRequestBody(c, { placeImage: "https://easymodeapp.com/renders/p.jpg", filesFor: files, aspect: "16:9" });
  assert.deepEqual(first.image_urls, ["https://easymodeapp.com/renders/p.jpg"]);
  assert.equal(first.start_image_url, undefined);
  const carried = leanRequestBody(c, { placeImage: "https://easymodeapp.com/renders/p.jpg", startImage: "https://easymodeapp.com/renders/last.jpg", filesFor: files, aspect: "16:9" });
  assert.equal(carried.start_image_url, "https://easymodeapp.com/renders/last.jpg");
  assert.deepEqual(carried.image_urls, ["https://easymodeapp.com/renders/p.jpg"]);
});

/* ---- THE REVIEW OF "FOUND IN TRANSLATION CHAOS" (2026-12-06): what each shot is now told ---- */
import { PLACE_AGAIN, REACTION_SECONDS } from "../app/lib/lean-scenes.ts";

const KITCHEN = "a small kitchen";
const two = (shots: Array<Partial<LeanScriptShot>>, where = KITCHEN): LeanScriptShot[] => shots.map((s) => ({ where, ...s }));

test("1. the realism words: nobody looks into the camera, only the quoted lines are spoken — the global line ends with them", () => {
  assert.equal(LEAN_REALISM, "Photorealistic live action, real places and real worn everyday objects, natural sound, no music, no on-screen text. Nobody looks into the camera; only the quoted lines are spoken.");
  assert.equal(leanGlobalLine("comedy"), `The look: bright, warm, even light, everything in focus. ${LEAN_REALISM}`);
  assert.equal(leanGlobalLine(null), `The look: natural light, filmic composition. ${LEAN_REALISM}`);
});

test("2. the place: every call's first shot leads with the global line and PLACE_REF; every later shot with PLACE_AGAIN", () => {
  assert.equal(PLACE_REF, "Set in the place shown in @Image1.");
  assert.equal(PLACE_AGAIN, "In @Image1.");
  const calls = leanCalls({
    scenes: [
      ...two([{ visual: "Mei pours coffee.", caption: "MEI: Morning." }, { visual: "Omar yawns.", caption: "OMAR: Barely." }, { visual: "Mei sips." }]),
      ...two([{ visual: "Omar locks the door.", caption: "OMAR: Keys." }, { visual: "Mei waits." }], "a front porch"),
    ],
    people: OFFICE, genre: "comedy",
  });
  assert.equal(calls.length, 2);
  for (const c of calls) {
    assert.ok(c.shots[0].prompt.startsWith(`${leanGlobalLine("comedy")} ${PLACE_REF} Wide shot of `), c.shots[0].prompt);
    for (const s of c.shots.slice(1)) {
      assert.ok(s.prompt.startsWith(`${PLACE_AGAIN} `), s.prompt);
      assert.ok(!s.prompt.includes(PLACE_REF) && !s.prompt.includes(LEAN_REALISM), s.prompt);
    }
  }
});

test("3. a line is said TO the shot's listener — never to the speaker, and to nobody when the call has one person", () => {
  const [c] = leanCalls({ scenes: two([{ visual: "Mei pours coffee.", caption: "MEI: Morning." }, { visual: "Omar yawns.", caption: "OMAR: Barely.", beat: "single" }]), people: OFFICE, genre: "horror" });
  assert.deepEqual(c.elements.map((e) => e.name), ["MEI", "OMAR"]);
  assert.ok(c.shots[0].prompt.endsWith(`Wide shot of a small kitchen. @Element1 pours coffee. @Element1 says to @Element2: "Morning."`), c.shots[0].prompt);
  assert.equal(c.shots[1].prompt, `In @Image1. Close-up of @Element2. @Element2 yawns. @Element2 says to @Element1: "Barely."`);
  // with a feeling and a delivery: the feeling before "says", the listener after it, the delivery last
  const [f] = leanCalls({ scenes: two([{ visual: "Mei waits.", caption: "MEI: Well?" }, { visual: "Omar shrugs.", caption: "OMAR: Maybe.", beat: "single", feel: "sheepish", tone: "mumbled" }]), people: OFFICE, genre: "horror" });
  assert.match(f.shots[1].prompt, /@Element2, sheepish, says to @Element1 \(mumbled\): "Maybe\."$/);
  // alone: no " to "
  const [solo] = leanCalls({ scenes: two([{ visual: "Omar nods.", caption: "OMAR: Fine." }]), people: OFFICE });
  assert.deepEqual(solo.elements.map((e) => e.name), ["OMAR"]);
  assert.ok(solo.shots[0].prompt.endsWith(`@Element1 says: "Fine."`), solo.shots[0].prompt);
  assert.ok(!/ says to /.test(solo.shots[0].prompt));
});

test("4. over-the-shoulder draws the listener: their shoulder and the back of their head in the foreground, the speaker facing them", () => {
  const [c] = leanCalls({ scenes: two([{ visual: "Mei pours coffee.", caption: "MEI: Morning." }, { visual: "Omar yawns.", caption: "OMAR: Barely.", beat: "over" }]), people: OFFICE, genre: "horror" });
  assert.equal(c.shots[1].frame, "over-the-shoulder");
  assert.equal(c.shots[1].prompt, `In @Image1. Over-the-shoulder shot: @Element1's shoulder and the back of their head in the foreground, @Element2 facing them. @Element2 yawns. @Element2 says to @Element1: "Barely."`);
  // nobody to look past (one person in the call): a close-up instead
  const [solo] = leanCalls({ scenes: two([{ visual: "Omar looks round.", caption: "OMAR: Hello?" }, { visual: "Omar sighs.", caption: "OMAR: Nobody.", beat: "over" }]), people: OFFICE, genre: "horror" });
  assert.equal(solo.shots[1].frame, "close-up");
  assert.match(solo.shots[1].prompt, /^In @Image1\. Close-up of @Element1\. /);
});

test("5. the writer's beat frames the shot — single/react close-up, over over-the-shoulder, two a medium of both; no beat the old alternation", () => {
  const beats = (bs: Array<string | undefined>) => leanCalls({
    scenes: two([{ visual: "Mei and Omar sit down.", caption: "MEI: So." }, ...bs.map((beat, i) => ({ visual: i % 2 ? "Mei leans in." : "Omar looks up.", caption: i % 2 ? "MEI: Go on." : "OMAR: Well.", ...(beat ? { beat } : {}) }))]),
    people: OFFICE, genre: "horror",
  })[0];
  assert.deepEqual(beats(["single", "over", "two", "react"]).shots.map((s) => s.frame), ["wide", "close-up", "over-the-shoulder", "medium", "close-up"]);
  assert.deepEqual(beats([undefined, undefined, undefined]).shots.map((s) => s.frame), ["wide", "close-up", "over-the-shoulder", "close-up"]);
  // "two": a medium shot — of whom its words name (one here), and of both when they name both
  assert.equal(beats(["two"]).shots[1].prompt, `In @Image1. Medium shot of @Element2. @Element2 looks up. @Element2 says to @Element1: "Well."`);
  const both = leanCalls({ scenes: two([{ visual: "Mei pours coffee.", caption: "MEI: Morning." }, { visual: "Omar and Mei share the paper.", caption: "OMAR: Look at this.", beat: "two" }]), people: OFFICE, genre: "horror" })[0];
  assert.equal(both.shots[1].frame, "medium");
  assert.match(both.shots[1].prompt, /^In @Image1\. Medium shot of @Element2 and @Element1\. @Element2 and @Element1 share the paper\. /);
  // a silent "react" beat is a face; any other silent shot medium
  const silent = leanCalls({ scenes: two([{ visual: "Mei pours coffee.", caption: "MEI: Morning." }, { visual: "Omar blinks.", beat: "react" }, { visual: "Omar and Mei drink." }]), people: OFFICE, genre: "horror" })[0];
  assert.deepEqual(silent.shots.map((s) => s.frame), ["wide", "close-up", "medium"]);
  // the scene's first shot is wide whatever its beat
  assert.equal(leanCalls({ scenes: two([{ visual: "Omar waits.", caption: "OMAR: Hi.", beat: "single" }]), people: OFFICE })[0].shots[0].frame, "wide");
});

test("5b. a part that carries a scene on (part 1) does not open wide — its first shot takes its own beat's framing", () => {
  const line = `${"one more word in this long line ".repeat(3).trim()}.`; // 21 words → 8 s
  const scene = two(Array.from({ length: 5 }, (_, i) => ({ visual: `Mei and Omar argue, beat ${i + 1}.`, caption: `${i % 2 ? "MEI" : "OMAR"}: ${line}`, beat: i === 3 ? "two" : "single" })), "a stuck elevator");
  const calls = leanCalls({ scenes: scene, people: OFFICE, genre: "horror" });
  assert.deepEqual(calls.map((c) => [c.scene, c.part]), [[0, 0], [0, 1]]);
  assert.equal(calls[0].shots[0].frame, "wide");
  assert.equal(calls[1].shots[0].frame, "medium", "the part's first shot is a \"two\": a medium, not a wide");
  assert.ok(!calls[1].shots[0].prompt.includes("Wide shot"));
  // …it still leads with the global line and the place reference
  assert.ok(calls[1].shots[0].prompt.startsWith(`${leanGlobalLine("horror")} ${PLACE_REF} Medium shot of `), calls[1].shots[0].prompt);
});

test("6. an insert that reads something says what it reads, exactly, in clear digits", () => {
  const [c] = leanCalls({ scenes: two([{ visual: "Mei waits.", caption: "MEI: Late." }, { visual: "a wall clock above the cooker", beat: "insert", thing: "a wall clock", reads: "2:30 AM" }, { visual: "Mei sighs." }]), people: OFFICE, genre: "horror" });
  assert.equal(c.shots[1].kind, "insert");
  // (a visual with no full stop of its own gets one before the reading — never "…cooker It reads…")
  assert.equal(c.shots[1].prompt, "In @Image1. Close-up insert, no faces: a wall clock above the cooker. It reads exactly 2:30, in clear digits.");
  // an insert with nothing to read is told nothing of digits
  const [n] = leanCalls({ scenes: two([{ visual: "Mei waits.", caption: "MEI: Late." }, { visual: "A kettle starts to steam.", beat: "insert", thing: "a kettle" }]), people: OFFICE, genre: "horror" });
  assert.ok(!/reads exactly/.test(n.shots[1].prompt));
  // the real eleventh film's clock insert
  const eleventh = leanCalls({ scenes: ELEVENTH, people: NURSES, genre: "horror" }).flatMap((x) => x.shots);
  assert.equal(eleventh.find((s) => s.index === 6)!.prompt, "In @Image1. Close-up insert, no faces: a close shot of a digital clock on the wall above the empty bed in bed nine. It reads exactly 2:30, in clear digits.");
});

test("6b. an insert whose visual is a full sentence keeps its reading — after the action, never cut with it", () => {
  const [c] = leanCalls({ scenes: two([{ visual: "Mei waits.", caption: "MEI: Late." }, { visual: "A wall clock above the cooker.", beat: "insert", thing: "a wall clock", reads: "2:30" }, { visual: "Mei sighs." }]), people: OFFICE, genre: "horror" });
  assert.equal(c.shots[1].prompt, "In @Image1. Close-up insert, no faces: A wall clock above the cooker. It reads exactly 2:30, in clear digits.");
  // (a two-sentence visual: its first sentence, then the reading)
  const [d] = leanCalls({ scenes: two([{ visual: "Mei waits.", caption: "MEI: Late." }, { visual: "A wall clock above the cooker. Steam drifts past it.", beat: "insert", reads: "11:05" }]), people: OFFICE, genre: "horror" });
  assert.equal(d.shots[1].prompt, "In @Image1. Close-up insert, no faces: A wall clock above the cooker. It reads exactly 11:05, in clear digits.");
});

test("7. a frightened or angry face is told \"no smile\"; a hopeful one is not", () => {
  assert.deepEqual(shotFeeling({ feel: "panicked" }), { feel: "panicked, no smile", tone: "" });
  assert.deepEqual(shotFeeling({ feel: "hopeful" }), { feel: "hopeful", tone: "" });
  for (const f of ["afraid", "frightened", "horrified", "terrified", "desperate", "anxious", "worried", "cornered", "alarmed", "dreading it", "furious", "angry", "in a rising panic", "urgent, frightened"]) {
    assert.equal(shotFeeling({ feel: f }).feel, `${f}, no smile`, f);
  }
  for (const f of ["calm", "amused", "warm, determined", "grieving, close to tears"]) assert.equal(shotFeeling({ feel: f }).feel, f, f);
  // said once, never twice; a delivery alone (no feel) is not told it
  assert.deepEqual(shotFeeling({ feel: "scared, no smile" }), { feel: "scared, no smile", tone: "" });
  assert.deepEqual(shotFeeling({ tone: "panicked" }), { feel: "", tone: "panicked" });
  // …and in the shot: before "says"
  const [c] = leanCalls({ scenes: two([{ visual: "Omar grabs Mei's arm.", caption: "OMAR: The client is here!", feel: "panicked" }, { visual: "Mei smiles.", caption: "MEI: Then breathe.", feel: "hopeful", beat: "single" }]), people: OFFICE, genre: "horror" });
  assert.match(c.shots[0].prompt, /@Element1, panicked, no smile, says to @Element2: "The client is here!"$/);
  assert.match(c.shots[1].prompt, /@Element2, hopeful, says to @Element1: "Then breathe\."$/);
});

test("8. the film's last line lands on a face: a silent 2 s close-up of the one it was said to — never in horror, a call before the last, after a silent end, or past the cap", () => {
  assert.equal(REACTION_SECONDS, 2);
  const scene = two([{ visual: "Mei pours coffee.", caption: "MEI: Morning." }, { visual: "Omar yawns.", caption: "OMAR: You opened with a pun about pasta." }]);
  const [c] = leanCalls({ scenes: scene, people: OFFICE, genre: "comedy" });
  assert.equal(c.shots.length, 3);
  const r = c.shots[2];
  assert.deepEqual({ kind: r.kind, frame: r.frame, seconds: r.seconds, index: r.index, turns: r.turns }, { kind: "silent", frame: "close-up", seconds: 2, index: 1, turns: [] });
  // (said by OMAR — @Element2 — so MEI, @Element1, reacts)
  assert.equal(r.prompt, "In @Image1. Close-up of @Element1, taking in what was just said, reacting without a word. Nobody speaks.");
  // ("Morning." is one word: 1 s)
  // ("You opened with a pun about pasta.": 7 words — its line and a breath, 3 s)
  assert.equal(c.seconds, 1 + 3 + 2);
  assert.deepEqual(c.multiPrompt.map((s) => s.duration), [1, 3, 2]);
  assert.equal(c.multiPrompt[2].prompt, r.prompt);
  // horror: none
  assert.equal(leanCalls({ scenes: scene, people: OFFICE, genre: "horror" })[0].shots.length, 2);
  // the film ends on a silent shot: none
  assert.equal(leanCalls({ scenes: [...scene, { visual: "Mei laughs.", where: KITCHEN }], people: OFFICE, genre: "comedy" })[0].shots.length, 3);
  // one person in the call: nobody to react
  assert.equal(leanCalls({ scenes: two([{ visual: "Omar nods.", caption: "OMAR: Fine." }]), people: OFFICE, genre: "comedy" })[0].shots.length, 1);
  // a call before the last never gets one, even ending on a line
  const film = leanCalls({ scenes: [...scene, ...two([{ visual: "Mei and Omar walk out.", caption: "MEI: Come on." }, { visual: "Omar follows.", caption: "OMAR: Coming." }], "a front porch")], people: OFFICE, genre: "comedy" });
  assert.equal(film.length, 2);
  assert.deepEqual(film.map((x) => x.shots.length), [2, 3]);
  assert.equal(film[0].shots[1].kind, "spoken");
  // no room: a 29-second last call (8+8+8+5) is not pushed past 30
  const w8 = `${"one more word in this long line ".repeat(3).trim()}.`; // 21 words → 8 s
  const w5 = "one two three four five six seven eight nine ten."; // 10 words → 5 s
  const full = two([{ visual: "Mei talks.", caption: `MEI: ${w8}` }, { visual: "Omar talks.", caption: `OMAR: ${w8}` }, { visual: "Mei talks.", caption: `MEI: ${w8}` }, { visual: "Omar talks.", caption: `OMAR: ${w5}` }]);
  const [cap] = leanCalls({ scenes: full, people: OFFICE, genre: "comedy" });
  assert.equal(cap.seconds, 29);
  assert.equal(cap.shots.length, 4);
  assert.ok(cap.shots.every((s) => s.kind === "spoken"));
  // …while 27 seconds has room for it (a 7-word line: its line and a breath, 3 s)
  const [room] = leanCalls({ scenes: full.map((s, i) => (i === 3 ? { ...s, caption: "OMAR: one two three four five six seven." } : s)), people: OFFICE, genre: "comedy" });
  assert.deepEqual([room.seconds, room.shots.length], [29, 5]);
});

/* ---- the coordinator's second pass (2026-12-06): what goes first when a first shot is too long; the listener is the shot's ---- */
const CAMERA = "Nobody looks into the camera; only the quoted lines are spoken.";
const LONG_VISUAL = "Mei leans on the counter beside the kettle, turning a chipped mug in her hands while the morning radio mutters about traffic and rain on the ring road, and Omar watches from the doorway with his coat still half on.";
const firstShot = (words: number) => {
  const line = `${Array.from({ length: words }, (_, i) => `w${i}`).join(" ")}.`;
  return leanCalls({ scenes: two([{ visual: LONG_VISUAL, caption: `MEI: ${line}` }]), people: OFFICE, genre: "comedy" })[0].shots[0].prompt;
};

test("too long: the genre's look goes first, then the realism words shrink to LEAN_REALISM_SHORT — the line never", () => {
  assert.equal(LEAN_REALISM_SHORT, `Photorealistic live action. ${CAMERA}`);
  // a short opening: the whole lead
  assert.ok(firstShot(1).length <= SHOT_PROMPT_MAX);
  const brief = leanCalls({ scenes: two([{ visual: "Mei pours coffee.", caption: "MEI: Morning." }]), people: OFFICE, genre: "comedy" })[0].shots[0].prompt;
  assert.ok(brief.startsWith(`${leanGlobalLine("comedy")} ${PLACE_REF} Wide shot of a small kitchen. @Element1 pours coffee.`), brief);
  // a long action: the look goes, the full realism words stay, the action whole
  const p3 = firstShot(3);
  assert.ok(p3.startsWith(`${LEAN_REALISM} ${PLACE_REF} Wide shot of a small kitchen. @Element1 leans on the counter`), p3);
  assert.ok(p3.includes("with his coat still half on."), "the action whole");
  // longer: the short realism words — the camera sentence kept
  const p20 = firstShot(20);
  assert.ok(p20.startsWith(`${LEAN_REALISM_SHORT} ${PLACE_REF} Wide shot of `), p20);
  for (const n of [1, 3, 20, 30, 50, 70]) {
    const p = firstShot(n);
    assert.ok(p.length <= SHOT_PROMPT_MAX, `${n}: ${p.length}`);
    assert.ok(p.includes(`"${Array.from({ length: n }, (_, i) => `w${i}`).join(" ")}."`), `${n}: the line whole`);
    assert.ok(p.includes(PLACE_REF), `${n}: the place reference always`);
  }
});

test("the camera sentence is kept while the action can still be cut to make room for it", () => {
  // (the bare PLACE_REF lead only once the action is down to nothing — a 30-word line cuts its action, keeps the camera words)
  const p30 = firstShot(30);
  assert.ok(p30.includes(CAMERA), p30);
});

test("listener per shot: the other person THIS shot names wins; else the call's other person; nobody when the speaker is alone", () => {
  const TRIO: LeanPerson[] = [{ name: "MEI", id: "mei" }, { name: "OMAR", id: "omar" }, { name: "RAJ", id: "raj" }];
  const [c] = leanCalls({
    scenes: two([
      { visual: "Mei pours coffee.", caption: "MEI: Morning." },
      { visual: "Omar hands Raj a cup.", caption: "OMAR: Here, drink this.", beat: "single" },
      { visual: "Omar yawns.", caption: "OMAR: Barely awake.", beat: "single" },
      { visual: "Omar stands alone by the sink.", caption: "OMAR: Nobody listens.", beat: "single" },
      { visual: "Raj shrugs.", caption: "RAJ: Fine by me.", beat: "single" },
    ]),
    people: TRIO, genre: "horror",
  });
  assert.deepEqual(c.elements.map((e) => e.name), ["MEI", "OMAR", "RAJ"]);
  // named other: RAJ (@Element3), though MEI is the call's first other
  assert.match(c.shots[1].prompt, /@Element2 says to @Element3: "Here, drink this\."$/);
  // nobody else named: the call's other person (MEI, @Element1)
  assert.match(c.shots[2].prompt, /@Element2 says to @Element1: "Barely awake\."$/);
  // "alone": to nobody
  assert.match(c.shots[3].prompt, /@Element2 says: "Nobody listens\."$/);
  assert.ok(!/ says to /.test(c.shots[3].prompt));
  // nobody named: RAJ answers the last one who spoke (OMAR) — the one he is talking with
  assert.match(c.shots[4].prompt, /@Element3 says to @Element2: "Fine by me\."$/);
  // the twelfth film: VALENTINA, alone at the bed, says her line to nobody
  const room = leanCalls({ scenes: TWELFTH, people: NURSES, genre: "horror" })[2].shots[0].prompt;
  assert.match(room, /@Element1, unsettled, fighting panic, no smile, says \(shaky, trying to stay calm\): "The bed's empty/);
});

test("an \"over\" beat on a shot whose speaker is alone falls back to a close-up — never an over-the-shoulder with nobody's shoulder", () => {
  // (the fallback follows THIS shot's listener: "" when the visual says "alone")
  const [c] = leanCalls({ scenes: two([{ visual: "Mei pours coffee.", caption: "MEI: Morning." }, { visual: "Omar stands alone by the sink.", caption: "OMAR: Barely.", beat: "over" }]), people: OFFICE, genre: "horror" });
  assert.ok(!c.shots[1].prompt.includes("shot: 's shoulder"), c.shots[1].prompt);
  assert.equal(c.shots[1].frame, "close-up", c.shots[1].prompt);
});

/* ---- THE SEATING (2026-12-06 — the owner: "the seating may help"; natural-lines.ts → STAGING_FIELD) ---- */
test("the writer's STAGING is told in every shot of a call — names as their tags; none: as before; an insert never", () => {
  const where = "an open-plan office";
  const st = "Mei and Omar side by side at his desk";
  const scenes: LeanScriptShot[] = [
    { visual: "Omar reads a sheet.", caption: "OMAR: Buongiorno.", where, staging: st },
    { visual: "A digital clock on the wall.", where, beat: "insert", thing: "a digital wall clock", reads: "9:58", staging: st },
    { visual: "Mei leans in.", caption: "MEI: Louder.", where, staging: st },
    { visual: "Omar nods.", caption: "OMAR: Okay.", where },
  ];
  const [c] = leanCalls({ scenes, people: [{ name: "MEI", id: "mei" }, { name: "OMAR", id: "omar" }], genre: "comedy" });
  const p = c.shots.map((s) => s.prompt);
  assert.ok(p[0].includes(`${PLACE_REF} @Element2 and @Element1 side by side at his desk.`) || p[0].includes(`${PLACE_REF} @Element1 and @Element2 side by side at his desk.`), p[0]);
  assert.ok(!p[1].includes("side by side"), "an insert has nobody in it");
  assert.match(p[2], /^In @Image1: @Element\d and @Element\d side by side at his desk\./);
  assert.ok(p[3].startsWith("In @Image1. "), "no staging written: as before");
  assert.ok(p.every((x) => x.length <= 512));
});

/* ---- THE LENGTH (2026-12-06 — the owner: "FIX THE LENGTH FIRST"; "REMEMBER we need to meter by second not by shots, the
 * writers job is to work the scenes and shots around what the model will deliver"; "some scenes will only be 1 second, some
 * will be several") ---- */
import { LEAN_SHOT_SECONDS, OLD_SHOT_SECONDS, leanShotCount, leanTargetSeconds, stretchToLength, wordlessSeconds, SHOT_MIN_SECONDS } from "../app/lib/lean-scenes.ts";

test("seconds, not shots: 52 s asked is 12 lean shots (not 9), and held to ~52 s", () => {
  assert.equal(OLD_SHOT_SECONDS, 5.8);
  assert.equal(LEAN_SHOT_SECONDS, 3.5);
  assert.equal(leanShotCount(9), 15);
  assert.equal(leanTargetSeconds(15), 53);
  assert.equal(leanShotCount(0), 1);
});

test("stretchToLength: short films stretched evenly to the seconds asked — never an insert, never past 8 s, never shortened", () => {
  const secs = [3, 2, 4, 3, 2];
  const ins = [false, true, false, false, false];
  const out = stretchToLength(secs, ins, 24);
  assert.equal(out[1], 2, "an insert keeps its length");
  assert.ok(out.every((s) => s <= 8));
  const total = out.reduce((a, b) => a + b, 0);
  // (a second a shot at most — the rest of the length is the writer's to fill with lines, not dead air)
  assert.deepEqual(out, [4, 2, 5, 4, 3]);
  assert.equal(total, 18);
  assert.deepEqual(stretchToLength(secs, ins, 10), secs, "never shortened");
  assert.deepEqual(stretchToLength(secs, ins, undefined), secs, "no seconds asked: as written");
  // every shot already at 8: the most the model gives — no further
  assert.deepEqual(stretchToLength([8, 8], [false, false], 40), [8, 8]);
});

test("a wordless shot is as long as the writer says — 1 second for a glance, several for a held beat; none said: 3", () => {
  assert.equal(SHOT_MIN_SECONDS, 1);
  assert.equal(wordlessSeconds(1), 1);
  assert.equal(wordlessSeconds(6), 4, "a held beat at most WORDLESS_MAX_SECONDS — the length (2026-12-09)");
  assert.equal(wordlessSeconds(20), 4);
  assert.equal(wordlessSeconds(undefined), 3);
  assert.equal(wordlessSeconds("x"), 3);
  const [c] = leanCalls({ scenes: [{ visual: "Omar reads.", caption: "OMAR: Buongiorno.", where: "an office" }, { visual: "Mei glances up.", where: "an office", secs: 1 }, { visual: "Omar freezes.", where: "an office", secs: 4 }], people: [{ name: "MEI", id: "mei" }, { name: "OMAR", id: "omar" }] });
  assert.deepEqual(c.shots.slice(1, 3).map((s) => s.seconds), [1, 4]);
});

test("a film short of the seconds asked is stretched at most a second a shot — never padded with dead air (\"Hit It Again\": not natural)", () => {
  const where = "a kitchen";
  const scenes: LeanScriptShot[] = Array.from({ length: 12 }, (_, i) => ({ visual: i % 2 ? "Mei looks up." : "Omar shrugs.", caption: i % 2 ? "MEI: Seriously?" : "OMAR: Yeah.", where }));
  const short = leanCalls({ scenes, people: [{ name: "MEI", id: "mei" }, { name: "OMAR", id: "omar" }], genre: "drama" });
  const held = leanCalls({ scenes, people: [{ name: "MEI", id: "mei" }, { name: "OMAR", id: "omar" }], genre: "drama", targetSeconds: 52 });
  const sum = (cs: typeof short) => cs.reduce((n, c) => n + c.seconds, 0);
  assert.ok(sum(short) < 40, `as written: ${sum(short)} s`);
  assert.ok(sum(held) > sum(short) && sum(held) <= sum(short) + 12, `stretched a second a shot at most: ${sum(short)} → ${sum(held)} s`);
  assert.ok(held.every((c) => c.seconds <= 30));
});

/* ---- a long scene split EVENLY, every part with its whole scene's people; a fraction of a second is the shortest shot
 * (the test review, 2026-12-06) ---- */
import { evenParts } from "../app/lib/lean-scenes.ts";

test("evenParts: the fewest parts within the cap, cut near the average — never a lone tail", () => {
  { const secs = [8, 4, 4, 4, 4, 5, 6]; const parts = evenParts(secs, 30); const len = parts.map((p) => p.reduce((a, i) => a + secs[i], 0));
    assert.equal(parts.length, 2); assert.ok(Math.abs(len[0] - len[1]) <= 8, `35 s → ${len.join(" + ")}, never 29 + 6`); }
  assert.deepEqual(evenParts([5, 5, 5], 30), [[0, 1, 2]]);
  for (const secs of [[8, 8, 8, 8, 8, 8, 8, 8], [3, 3, 8, 8, 8, 8, 2, 2, 7], [1, 1, 1, 30]]) {
    const parts = evenParts(secs, 30);
    assert.ok(parts.every((p) => p.reduce((a, i) => a + secs[i], 0) <= 30 || p.length === 1), JSON.stringify(parts));
    assert.deepEqual(parts.flat(), secs.map((_, i) => i), "every shot once, in order");
  }
  assert.equal(wordlessSeconds(0.4), 1, "a fraction is the shortest shot, not the default");
});

test("a part cut from a longer scene has the WHOLE scene's people as elements", () => {
  const where = "a ward at night";
  const scenes: LeanScriptShot[] = [
    ...Array.from({ length: 5 }, () => ({ visual: "Valentina checks the chart.", caption: `VALENTINA: ${"We should check the corridor again before the rounds start. ".trim()}`, where })),
    { visual: "Jamal looks at the clock.", caption: "JAMAL: Almost half past, rounds are due.", where },
    { visual: "Jamal waits.", caption: "JAMAL: Ready when you are, honestly, take your time with it.", where },
  ];
  const calls = leanCalls({ scenes, people: [{ name: "VALENTINA", id: "valentina" }, { name: "JAMAL", id: "tunde" }] });
  assert.ok(calls.length >= 2, `${calls.length} calls`);
  // (12-19: …from the first shot that shows or hears them — JAMAL is not sent to the takes before his own first shot)
  assert.equal(calls[calls.length - 1].elements.length, 2, calls.map((c) => c.elements.map((e) => e.name).join("+")).join(" | "));
  assert.ok(calls.every((c) => c.elements.some((e) => e.name === "VALENTINA")));
});

/* ---- a writer-cast person's look at their first mention in every shot ("Fluent In Trouble", 2026-12-07: the client
 * silver-haired at the lift, an OMAR lookalike after it) ---- */
import { shortLook } from "../app/lib/lean-scenes.ts";

test("shortLook: the first clause, at most 70 characters", () => {
  assert.equal(shortLook("a silver-haired man in his fifties wearing a charcoal suit and open-collar shirt"), "a silver-haired man in his fifties wearing a charcoal suit");
  assert.equal(shortLook("a woman in her forties"), "a woman in her forties");
  assert.ok(shortLook("x ".repeat(80)).length <= 70);
});

test("the client's look rides with his first mention in EVERY shot that names him — our actors get none", () => {
  const where = "an office";
  const people = [{ name: "MEI", id: "mei" }, { name: "OMAR", id: "omar" }, { name: "the client", id: "fig-client", face: "/renders/f.jpg", look: "a silver-haired man in his fifties, grey suit" }];
  const scenes: LeanScriptShot[] = [
    { visual: "The client steps off the lift and waves; Omar waves back at the client.", caption: "OMAR: That's him.", where },
    { visual: "Mei leans past the client.", caption: "MEI: Be cool.", where },
  ];
  const [c] = leanCalls({ scenes, people, genre: "comedy" });
  const el = c.elements.findIndex((e) => e.id === "fig-client") + 1;
  for (const s of c.shots.filter((x) => x.kind !== "silent")) {
    assert.equal(s.prompt.split(`@Element${el} (a silver-haired man in his fifties, grey suit)`).length - 1, 1, s.prompt);
  }
  assert.ok(!/@Element\d \(a gentle/.test(c.shots.map((s) => s.prompt).join(" ")));
});

test("a silent reaction is 3 s at most and never stretched; shame and shock faces get no smile (the reviews of \"Fluent In Trouble\")", async () => {
  const { REACT_MAX_SECONDS } = await import("../app/lib/lean-scenes.ts");
  assert.equal(REACT_MAX_SECONDS, 3);
  const where = "an office";
  const scenes: LeanScriptShot[] = [{ visual: "Omar talks.", caption: "OMAR: So.", where }, { visual: "Mei stares at Omar.", where, beat: "react", secs: 8 }];
  const [c] = leanCalls({ scenes, people: [{ name: "MEI", id: "mei" }, { name: "OMAR", id: "omar" }], targetSeconds: 40 });
  assert.equal(c.shots[1].seconds, 3, "8 written, 3 at most — and not stretched toward 40");
  for (const f of ["cornered, ashamed", "stunned, trapped by his own words", "embarrassed"]) assert.match(shotFeeling({ feel: f }).feel, /no smile$/, f);
});

/* ---- a writer-cast person PLAYED by one of our stock actors (the owner, 2026-12-07: "make the client thing work being told
 * the first time" — one drawn portrait came out as a second OMAR twice) ---- */
import { stockForLook } from "../app/lib/lean-scenes.ts";

const ROSTER = [
  { id: "mei", desc: "a gentle East Asian woman in her mid twenties with sleek dark hair and a soft smile" },
  { id: "omar", desc: "a warm Middle Eastern man in his late thirties with a groomed beard" },
  { id: "keiko", desc: "a poised East Asian woman in her early fifties with a chic silver bob" },
  { id: "raj", desc: "a jovial South Asian man in his early fifties with a warm expressive face" },
  { id: "andres", desc: "a warm Latino man in his mid fifties with laugh lines and silvering temples" },
  { id: "ravi", desc: "an enthusiastic South Asian man in his late twenties with a bright eager grin" },
  { id: "esther", desc: "a warm Black woman in her early sixties with silver curls and a generous smile" },
];

test("stockForLook: the same sex, the nearest age, a shared hair word — never the film's own cast; nobody fits: none", () => {
  assert.equal(stockForLook("a 50-year-old man with silver-flecked hair and rectangular glasses", ["mei", "omar"], ROSTER), "andres");
  assert.equal(stockForLook("a woman in her fifties, grey bob, navy blazer", ["mei", "omar"], ROSTER), "keiko");
  assert.equal(stockForLook("a lanky man of twenty", ["mei", "omar"], ROSTER), "ravi");
  assert.equal(stockForLook("a stern woman in her sixties with silver curls", ["mei", "omar"], ROSTER), "esther");
  assert.equal(stockForLook("a man in his late thirties with a beard", ["mei", "omar"], ROSTER) !== "omar", true, "never one of the cast");
  assert.equal(stockForLook("a scruffy kid of eight", [], ROSTER), "", "a child: none");
  assert.equal(stockForLook("the landlord", [], ROSTER), "", "no sex said: none");
});

test("a person the story calls \"the client\" is @ElementN in the words, never \"the @ElementN\" — and their own line is theirs", async () => {
  const L = await import("../app/lib/lean-scenes.ts");
  const calls = L.leanCalls({ scenes: [{ caption: "OMAR: I NUMERI SONO FORTI!", visual: "Omar shouts across the table at the client.", where: "an office" }, { caption: "THE CLIENT: I lived in London ten years.", visual: "The client leans in, smiling.", where: "an office" }], people: [{ name: "OMAR", id: "omar" }, { name: "MEI", id: "mei" }, { name: "the client", id: "andres", look: "a silver-haired man in his fifties" }], targetSeconds: 10, genre: "comedy", topic: "x" });
  const words = calls.flatMap((c) => c.multiPrompt.map((p) => p.prompt)).join("\n");
  assert.ok(!/\bthe @Element\d/i.test(words), words);
  assert.match(words, /@Element2 says to @Element1: "I lived in London ten years\."/);
  assert.ok(calls.some((c) => c.voiced.includes("client")), "her lines are hers (named as the script calls her: personName)");
});

test("one outfit a film: what a cast entry says they wear rides in every call (the owner: Mei's white shirt turned black)", async () => {
  const L = await import("../app/lib/lean-scenes.ts");
  assert.equal(L.wearOf("MEI, a woman in her twenties with sleek dark hair, wearing a white button-down shirt and grey trousers"), "wearing a white button-down shirt and grey trousers");
  assert.equal(L.wearOf("the client, a silver-haired man in his fifties in a tailored grey suit and an open-collared blue shirt"), "wearing tailored grey suit and an open-collared blue shirt");
  assert.equal(L.wearOf("OMAR, a warm man in his late thirties with a groomed beard"), "", "no clothes said: nothing made up here");
  const calls = L.leanCalls({ scenes: [{ caption: "MEI: Hi.", visual: "Mei waves.", where: "an office" }, { caption: "OMAR: Hello.", visual: "Omar nods.", where: "a car park" }], people: [{ name: "MEI", id: "mei", look: "wearing a white button-down shirt" }, { name: "OMAR", id: "omar", look: "wearing a plain dark crew-neck t-shirt" }], targetSeconds: 8, genre: "comedy", topic: "x" });
  for (const c of calls) for (const p of c.multiPrompt) if (/@Element1/.test(p.prompt) && c.elements[0]?.name === "MEI") assert.match(p.prompt, /@Element1 \(wearing a white button-down shirt\)/, p.prompt);
});

test("casting reads where a person is from (the owner: \"keikos ethnicity wouldn't speak Italian lol\")", async () => {
  const L = await import("../app/lib/lean-scenes.ts");
  const roster = [
    { id: "keiko", desc: "a poised East Asian woman in her early fifties with a chic silver bob" },
    { id: "rosa", desc: "a warm Latina woman in her early sixties with silver-streaked hair and kind eyes" },
    { id: "ingrid", desc: "a composed white woman in her early forties with straight blonde hair" },
    { id: "andres", desc: "a warm Latino man in his mid fifties with laugh lines and silvering temples" },
  ];
  assert.equal(L.stockForLook("an Italian woman in her fifties with silver hair, wearing a burgundy jacket", [], roster), "rosa");
  assert.equal(L.stockForLook("a Japanese businesswoman in her fifties", [], roster), "keiko");
  assert.equal(L.stockForLook("a German woman in her forties", [], roster), "ingrid");
  assert.equal(L.stockForLook("a silver-haired woman in her fifties", [], roster), "keiko", "no origin said: nearest age and hair, as before");
  const { FIGURE_PRESENT } = await import("../app/lib/natural-lines.ts");
  assert.match(FIGURE_PRESENT, /where they are from whenever the story makes it matter/);
});

test("a capitalised word and a colon inside a line is the line's words, not a new speaker (\"Say: molto onorati…\")", async () => {
  const L = await import("../app/lib/lean-scenes.ts");
  assert.deepEqual(L.turnsOf("MEI: Say: molto onorati di ospitarla, signore."), [{ speaker: "MEI", line: "Say: molto onorati di ospitarla, signore." }]);
  assert.deepEqual(L.turnsOf("MEI: Hi. OMAR: Hello."), [{ speaker: "MEI", line: "Hi." }, { speaker: "OMAR", line: "Hello." }]);
  assert.deepEqual(L.turnsOf("THE CLIENT: I understood."), [{ speaker: "CLIENT", line: "I understood." }]);
});

test("no look-alikes in one film (the owner: \"there are two Omar's again\")", async () => {
  const L = await import("../app/lib/lean-scenes.ts");
  const omar = "a warm Middle Eastern man in his late thirties with a groomed beard";
  const cole = "a rugged white man in his early thirties with a strong build and easy nod";
  const andres = "a warm Latino man in his mid fifties with laugh lines and silvering temples";
  assert.equal(L.looksAlike(omar, cole), true, "two dark-haired men a few years apart: Kling blends them");
  assert.equal(L.looksAlike(omar, andres), false, "silver at fifty-five holds beside OMAR");
  assert.equal(L.looksAlike(omar, "a gentle East Asian woman in her mid twenties"), false);
  const roster = [{ id: "omar", desc: omar }, { id: "cole", desc: cole }, { id: "andres", desc: andres }];
  assert.equal(L.stockForLook("a man in his thirties, wearing a suit", ["omar"], roster), "andres", "the look-alike is passed over");
});

test("a person is found by the word the script calls them — \"SIGNORA CONTI\" is CONTI (the real \"second Omar\")", async () => {
  const L = await import("../app/lib/lean-scenes.ts");
  assert.equal(L.personName("SIGNORA CONTI"), "CONTI");
  assert.equal(L.personName("THE CLIENT"), "CLIENT");
  assert.equal(L.personName("Mr. Alvarez"), "Alvarez");
  assert.equal(L.personName("MEI"), "MEI");
  const calls = L.leanCalls({ scenes: [
    { caption: "OMAR: Signora Conti! Buonissimo giorno!", visual: "Omar greets Signora Conti at the door.", where: "an office" },
    { caption: "SIGNORA CONTI: Dodicimila... vedove?", visual: "Close-up of CONTI. Conti's eyebrows lift sharply.", where: "an office" },
    { caption: "SIGNORA CONTI: I'm from Leeds, Omar.", visual: "Conti pats Omar's shoulder.", where: "an office" },
  ], people: [{ name: "OMAR", id: "omar" }, { name: "SIGNORA CONTI", id: "rosa", look: "wearing a burgundy jacket" }], targetSeconds: 12, genre: "comedy", topic: "x" });
  const words = calls.flatMap((c) => c.multiPrompt.map((p) => p.prompt)).join("\n");
  assert.ok(!/\bconti\b/i.test(words.replace(/"[^"]*"/g, "")), `nobody called CONTI outside the quotes:\n${words}`);
  assert.ok(!/\bsignora @Element/i.test(words));
  assert.ok(calls.every((c) => c.elements.some((e) => e.id === "rosa")), "she is an element wherever she is");
  assert.ok(calls.some((c) => c.voiced.includes("CONTI")), "her lines are hers");
});

/* ---- 12-30 (the owner: "If the story involves multiple people but they only cast one person then we create the others or add from
 *      cast to fill appropriately"): the pair who STOOD in the room play the idea's people where they fit, before anybody else ---- */
import { shownForLook } from "../app/lib/lean-scenes.ts";
test("shownForLook: whoever stood in the room plays a role they fit — the same sex, an adult, within twenty years; else nobody", () => {
  const stood = ROSTER.filter((r) => r.id === "mei" || r.id === "omar");
  assert.equal(shownForLook("Sam, a night guard, a man in his forties in a grey uniform", [], stood), "omar");
  assert.equal(shownForLook("Nora, his sister, a woman of thirty in a raincoat", [], stood), "mei");
  assert.equal(shownForLook("Nora, his sister, a woman of thirty in a raincoat", ["mei"], stood), "", "already in the film: not twice");
  assert.equal(shownForLook("a stern woman in her seventies with silver curls", [], stood), "", "fifty years apart: not her");
  assert.equal(shownForLook("a scruffy kid of eight", [], stood), "", "a child is drawn");
  assert.equal(shownForLook("the landlord", [], stood), "", "no sex said: none");
  assert.equal(shownForLook("a tall man", [], stood), "omar", "no age said: the sex is enough");
  // …and the page asks them first, and only for a pair that was the room's own and set aside by the idea's own people
  const page = fs.readFileSync(new URL("../app/routes/web.film.tsx", import.meta.url), "utf8").replace(/\r\n/g, "\n");
  const at = page.indexOf("const shown = ownPeople && form.get(\"filmCastOurs\") === \"1\" ?");
  assert.ok(at > 0 && page.indexOf("const id = shownForLook(f.look, [...taken, ...Object.values(figureStock)], shown);") > at);
  assert.ok(page.indexOf("const id = stockForLook(f.look, [...taken, ...Object.values(figureStock)], roster);") > page.indexOf("const id = shownForLook("), "anybody else of ours only after");
});
