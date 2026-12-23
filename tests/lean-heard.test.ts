// (these tests pin the calls as they were cut before ONE TAKE — lean-scenes.ts → oneTake)
process.env.LEAN_ONE_TAKE ??= "off";
import { test } from "node:test";
import assert from "node:assert/strict";
import { leanCalls, type LeanScriptShot } from "../app/lib/lean-scenes.ts";

test("round 9: a line called down the stairs by someone the shot never shows is heard, not seen", () => {
  const where = "the basement";
  const people = [{ name: "JAMAL", id: "tunde" }, { name: "VALENTINA", id: "valentina" }];
  const scenes: LeanScriptShot[] = [
    { visual: "JAMAL crouches by the bins, breath fogging.", caption: "JAMAL: Which one?", where },
    { visual: "JAMAL freezes in the dark.", caption: "VALENTINA: Jamal? I can't see a thing.", where },
  ];
  const [c] = leanCalls({ scenes, people, genre: "horror" });
  const second = c.shots[1].prompt;
  assert.match(second, /NOT in this picture — only heard, from off screen/);
  assert.doesNotMatch(c.shots[0].prompt, /only heard/);
});

import { returnedFrom } from "../app/lib/lean-scenes.ts";
test("back in a room: the call starts on the last frame filmed there (the owner's idea, 12-17)", () => {
  const calls = [
    { scene: 0, part: 0, placeKey: "living" },
    { scene: 1, part: 0, placeKey: "stairs" },
    { scene: 2, part: 0, placeKey: "basement" },
    { scene: 2, part: 1, placeKey: "basement" },
    { scene: 3, part: 0, placeKey: "stairs" },
    { scene: 4, part: 0, placeKey: "basement" },
  ];
  assert.equal(returnedFrom(calls, 4, {}), 1);
  assert.equal(returnedFrom(calls, 5, {}), 3, "the LAST call filmed there");
  assert.equal(returnedFrom(calls, 2, {}), -1);
  assert.equal(returnedFrom(calls, 3, {}), -1, "a split part continues as before");
  assert.equal(returnedFrom(calls, 4, { LEAN_RETURN_FRAME: "off" }), -1);
});

test("…but not when time has passed — 'the next morning' starts from the room's own picture (the owner, 12-17)", () => {
  const calls = [
    { scene: 0, part: 0, placeKey: "kitchen", shots: [{ prompt: "They argue at the sink." }] },
    { scene: 1, part: 0, placeKey: "hall", shots: [{ prompt: "She walks out." }] },
    { scene: 2, part: 0, placeKey: "kitchen", shots: [{ prompt: "The next morning, he sits alone at the table." }] },
    { scene: 3, part: 0, placeKey: "hall", shots: [{ prompt: "She comes back in." }] },
  ];
  assert.equal(returnedFrom(calls, 2, {}), -1);
  assert.equal(returnedFrom(calls, 3, {}), 1);
});


test("after the bulb bursts, every later shot in that room is told the light is dead (round 11)", () => {
  const people = [{ name: "Daniel", id: "daniel" }] as never;
  const scenes = [
    { where: "the basement", visual: "DANIEL digs through a bin under the bulb.", caption: "DANIEL: Come on." },
    { where: "the basement", visual: "The bare bulb bursts with a pop and the basement drops to black.", caption: "" },
    { where: "the basement", visual: "In the dark left by the blown bulb, DANIEL backs into the bins.", caption: "DANIEL: No." },
  ];
  const calls = leanCalls({ scenes, people, genre: "horror" } as never) as unknown as Array<{ shots: Array<{ index: number; prompt: string }> }>;
  const shots = calls.flatMap((c) => c.shots);
  const at = (i: number) => shots.find((x) => x.index === i)?.prompt || "";
  assert.doesNotMatch(at(0), /light here is DEAD/);
  assert.doesNotMatch(at(1), /light here is DEAD/);
  assert.match(at(2), /light here is DEAD/);
});

test("someone walking into a place starts a new call there (round 13: Valentina stood in the basement from its first shot)", () => {
  const people = [{ name: "Jamal", id: "jamal" }, { name: "Valentina", id: "valentina" }] as never;
  const scenes = [
    { where: "the living room — tree", visual: "VALENTINA hands JAMAL a box.", caption: "" },
    { where: "the basement — concrete", visual: "JAMAL digs through a bin.", caption: "JAMAL: Come on." },
    { where: "the basement — concrete", visual: "JAMAL freezes.", caption: "" },
    { where: "the basement — concrete", visual: "VALENTINA comes down the last step with her phone light.", caption: "VALENTINA: Jamal?" },
    { where: "the basement — concrete", visual: "VALENTINA's voice from the stairs as JAMAL backs away.", caption: "" },
  ];
  const calls = leanCalls({ scenes, people, genre: "horror" } as never) as unknown as Array<{ scene: number; shots: Array<{ index: number }> }>;
  assert.deepEqual(calls.map((c) => c.shots.map((x) => x.index)), [[0], [1, 2], [3, 4]]);
  assert.notEqual(calls[1].scene, calls[2].scene);
});

import { asName } from "../app/lib/take-elements.ts";
test("THE KEEPER / The Keeper is a name; 'a lullaby' is not (round 14: The Keeper was dropped from every call)", () => {
  const t = "JAMAL turns to the corner where THE KEEPER stands. The Keeper sways. A soft lullaby hums. the Lullaby box.";
  assert.equal(asName(t, t.indexOf("KEEPER"), "KEEPER", "Keeper"), true);
  assert.equal(asName(t, t.indexOf("Keeper sways"), "Keeper", "Keeper"), true);
  assert.equal(asName(t, t.indexOf("lullaby"), "lullaby", "Lullaby"), false);
  assert.equal(asName(t, t.indexOf("Lullaby box"), "Lullaby", "Lullaby"), false);
  const people = [{ name: "JAMAL", id: "tunde" }, { name: "The Keeper", id: "keeper", creature: true }] as never;
  const calls = leanCalls({ scenes: [{ where: "the basement — concrete", visual: "JAMAL turns; in the far corner THE KEEPER stands.", caption: "JAMAL: Hey —" }], people, genre: "horror" } as never) as unknown as Array<{ elements: Array<{ id: string }> }>;
  assert.deepEqual(calls[0].elements.map((e) => e.id).sort(), ["keeper", "tunde"]);
});

test("the dark carries into the next place until someone relights (round 14: the stair bulb died, the basement was lit)", () => {
  const people = [{ name: "Jamal", id: "tunde" }] as never;
  const scenes = [
    { where: "the stairs — wood", visual: "JAMAL goes down.", caption: "" },
    { where: "the stairs — wood", visual: "The bare bulb dims and dies out.", caption: "" },
    { where: "the basement — concrete", visual: "JAMAL feels his way past the bins.", caption: "" },
    { where: "the basement — concrete", visual: "JAMAL pulls the chain of a second bulb; weak light.", caption: "" },
    { where: "the basement — concrete", visual: "JAMAL digs.", caption: "" },
  ];
  const shots = (leanCalls({ scenes, people, genre: "horror" } as never) as unknown as Array<{ shots: Array<{ index: number; prompt: string }> }>).flatMap((c) => c.shots);
  const dead = (i: number) => /light here is DEAD/.test(shots.find((x) => x.index === i)?.prompt || "");
  assert.deepEqual([0, 1, 2, 3, 4].map(dead), [false, false, true, false, false]);
});

import { leanSoften } from "../app/lib/lean-scenes.ts";
test("a content-checker refusal is asked again softer: the prompts eased, nothing else", () => {
  const body = { prompt: "THE KEEPER lunges at JAMAL, its jaw unhinging wide, bone skull", multi_prompt: [{ prompt: "He screams.", duration: "5" }], image_url: "https://x/attack.jpg" };
  const one = leanSoften(body, 1);
  assert.equal(one.prompt, "THE KEEPER moves fast at JAMAL, its jaw unhinging wide, bone skull");
  assert.equal(one.multi_prompt[0].prompt, "He cries out.");
  assert.equal(one.image_url, "https://x/attack.jpg");
  assert.equal(leanSoften(body, 2).prompt, "THE KEEPER moves fast at JAMAL, its mouth open wide, pale mask-like pale mask-like");
});

test("the light dies, a new call starts from the burst (round 17: the bulb burst mid-call and the room was lit again two shots on)", async () => {
  const people = [{ name: "Daniel", id: "daniel" }] as never;
  const scenes = [
    { where: "the basement", visual: "DANIEL digs through a bin under the bulb.", caption: "DANIEL: Come on." },
    { where: "the basement", visual: "The bare bulb bursts with a pop and the basement drops to black.", caption: "" },
    { where: "the basement", visual: "In the dark left by the blown bulb, DANIEL backs into the bins.", caption: "DANIEL: No." },
  ];
  const calls = leanCalls({ scenes, people, genre: "horror" } as never) as unknown as Array<{ shots: Array<{ index: number }>; elements: unknown[] }>;
  // (12-19: the burst names nobody — a take of its own, sent no faces; the dark still starts a new one)
  assert.deepEqual(calls.map((c) => c.shots.map((x) => x.index)), [[0], [1], [2]]);
  assert.equal(calls[1].elements.length, 0);
  // (…and the dark take starts on the last frame that shows DANIEL — the one before the burst, which the server darkens)
  const { startsOn } = await import("../app/lib/lean-scenes.ts");
  assert.equal(startsOn(calls as never, 2), 0);
  process.env.LEAN_EMPTY_TAKE = "off";
  try { assert.deepEqual((leanCalls({ scenes, people, genre: "horror" } as never) as unknown as Array<{ shots: Array<{ index: number }> }>).map((c) => c.shots.map((x) => x.index)), [[0, 1], [2]]); } finally { delete process.env.LEAN_EMPTY_TAKE; }
});

test("the creature revealed partway in gets its own call — the shots before never carry its picture (the owner, 12-17: only what's needed)", () => {
  const people = [{ name: "JAMAL", id: "tunde" }, { name: "THE KEEPER", id: "keeper" }] as never;
  const where = "the basement — concrete";
  const scenes = [
    { where, visual: "JAMAL drags a bin off the shelf.", caption: "JAMAL: Red lid, red lid." },
    { where, visual: "A red ornament rolls to JAMAL's shoe.", caption: "" },
    { where, visual: "In the far corner THE KEEPER shifts in the gloom.", caption: "" },
    { where, visual: "THE KEEPER lunges at JAMAL.", caption: "" },
  ];
  const calls = leanCalls({ scenes, people, genre: "horror" } as never) as unknown as Array<{ shots: Array<{ index: number }>; elements: Array<{ name: string }> }>;
  assert.deepEqual(calls.map((c) => c.shots.map((x) => x.index)), [[0, 1], [2, 3]]);
  assert.deepEqual(calls[0].elements.map((e) => e.name), ["JAMAL"]);
});

test("a voice from another room sends no picture (round 22: 'MEI: (from upstairs)' made her an element in the basement)", () => {
  const people = [{ name: "DANIEL", id: "daniel" }, { name: "MEI", id: "mei" }] as never;
  const scenes = [
    { where: "the living room", visual: "DANIEL and MEI hang ornaments.", caption: "MEI: Star's downstairs." },
    { where: "the basement", visual: "DANIEL digs through a bin.", caption: "DANIEL: Come on." },
    { where: "the basement", visual: "DANIEL freezes in the dark.", caption: "MEI: (from upstairs) Danny?" },
  ];
  const calls = leanCalls({ scenes, people, genre: "horror" } as never) as unknown as Array<{ shots: Array<{ prompt: string }>; elements: Array<{ name: string }> }>;
  const basement = calls[calls.length - 1];
  assert.deepEqual(basement.elements.map((e) => e.name), ["DANIEL"]);
  assert.match(basement.shots[basement.shots.length - 1].prompt, /only heard, from off screen/);
});

test("the shot where the light dies is told to SHOW the burst (round 21: the bulb never visibly burst)", () => {
  const people = [{ name: "Daniel", id: "daniel" }] as never;
  const scenes = [
    { where: "the basement", visual: "DANIEL digs through a bin under the bulb.", caption: "" },
    { where: "the basement", visual: "The bare bulb bursts with a pop and the basement drops to black.", caption: "" },
    { where: "the basement", visual: "In the dark left by the blown bulb, DANIEL backs into the bins.", caption: "" },
  ];
  const shots = (leanCalls({ scenes, people, genre: "horror" } as never) as unknown as Array<{ shots: Array<{ index: number; prompt: string }> }>).flatMap((c) => c.shots);
  assert.match(shots.find((x) => x.index === 1)!.prompt, /We SEE it happen/);
  assert.doesNotMatch(shots.find((x) => x.index === 0)!.prompt, /We SEE it happen/);
});

test("a stock creature's own movement is told to Kling (the owner 12-17: 'The keeper didn't glide… he walked')", async () => {
  const { guidePrompt, leanCalls: lc } = await import("../app/lib/lean-scenes.ts");
  const people = [{ name: "JAMAL", id: "tunde" }, { name: "THE KEEPER", id: "keeper", creature: true, moves: "never walks — he GLIDES" }] as never;
  // (the first sight is its own quiet take since 12-19 — the movement is told in the takes after it)
  const scenes = [{ where: "the basement", visual: "THE KEEPER stands in the corner.", caption: "" }, { where: "the basement", visual: "THE KEEPER comes at JAMAL.", caption: "" }];
  const cs = lc({ scenes, people, genre: "horror" } as never) as never as Array<Parameters<typeof guidePrompt>[0]>;
  const texts = cs.map((c) => guidePrompt(c, "horror"));
  // (12-19: its look and movement are no longer sent — LEAN_CREATURE_WORDS=on brings them back)
  assert.doesNotMatch(texts[texts.length - 1], /How it moves/);
  process.env.LEAN_CREATURE_WORDS = "on";
  assert.match(guidePrompt(cs[cs.length - 1], "horror"), /How it moves[^.]*GLIDES/);
  delete process.env.LEAN_CREATURE_WORDS;
  assert.match(texts[0], /stands still, far back, half hidden, in shadow, at its full height/);
  assert.doesNotMatch(texts[0], /\bsmall\b/, "never 'small' — drawn child-sized (the owner, 12-19)");
  assert.doesNotMatch(texts[0], /comes toward the people|How it moves|JAMAL/);
});

test("a person looking at the creature faces it — never with it behind their back (round 23)", () => {
  const people = [{ name: "JAMAL", id: "tunde" }, { name: "THE KEEPER", id: "keeper", creature: true }] as never;
  const scenes = [
    { where: "the basement", visual: "JAMAL digs through a bin.", caption: "" },
    { where: "the basement", visual: "JAMAL stares into the corner where THE KEEPER shifts in the dark.", caption: "" },
    { where: "the basement", visual: "JAMAL stares at THE KEEPER as it comes closer.", caption: "" },
  ];
  const shots = (leanCalls({ scenes, people, genre: "horror" } as never) as unknown as Array<{ shots: Array<{ index: number; prompt: string }> }>).flatMap((c) => c.shots);
  assert.match(shots.find((x) => x.index === 2)!.prompt, /looks at @Element/);
  assert.doesNotMatch(shots.find((x) => x.index === 0)!.prompt, /looks at @Element/);
});

test("no visible breath is told to Kling (the owner 12-18: 'the breath looks too ai')", () => {
  const people = [{ name: "JAMAL", id: "tunde" }] as never;
  const scenes = [{ where: "the basement", visual: "JAMAL, breath steaming, drags a bin off the shelf.", caption: "" }];
  const [c] = leanCalls({ scenes, people, genre: "horror" } as never) as unknown as Array<{ shots: Array<{ prompt: string }> }>;
  assert.doesNotMatch(c.shots[0].prompt, /breath/i);
  assert.match(c.shots[0].prompt, /drags a bin/);
});

test("someone who calls down and comes down LATER is not in the basement calls before (round 25)", () => {
  const people = [{ name: "JAMAL", id: "tunde" }, { name: "VALENTINA", id: "valentina" }] as never;
  const scenes = [
    { where: "the living room", visual: "JAMAL and VALENTINA hang ornaments.", caption: "VALENTINA: Star's downstairs." },
    { where: "the basement", visual: "JAMAL digs through a bin.", caption: "JAMAL: Come on." },
    { where: "the basement", visual: "JAMAL freezes.", caption: "VALENTINA: (from upstairs) Jamal?" },
    { where: "the basement", visual: "JAMAL backs away.", caption: "" },
    { where: "the basement", visual: "VALENTINA comes down the last step with her phone light.", caption: "VALENTINA: Jamal?" },
  ];
  const calls = leanCalls({ scenes, people, genre: "horror" } as never) as unknown as Array<{ shots: Array<{ index: number }>; elements: Array<{ name: string }> }>;
  const before = calls.find((c) => c.shots.some((x) => x.index === 1))!;
  assert.deepEqual(before.elements.map((e) => e.name), ["JAMAL"]);
  const after = calls.find((c) => c.shots.some((x) => x.index === 4))!;
  assert.ok(after.elements.some((e) => e.name === "VALENTINA"));
});

test("a bulb that breaks in the LAST shot is seen bursting; a person beside the creature is never calm (round 28)", () => {
  const people = [{ name: "JAMAL", id: "tunde" }, { name: "THE KEEPER", id: "keeper", creature: true }] as never;
  const scenes = [
    { where: "the living room", visual: "JAMAL hangs an ornament.", caption: "JAMAL: Star's downstairs." },
    { where: "the basement", visual: "JAMAL digs through a box.", caption: "" },
    { where: "the basement", visual: "JAMAL stares at THE KEEPER in the corner.", caption: "" },
    { where: "the basement", visual: "JAMAL backs away from THE KEEPER.", caption: "" },
    { where: "the basement", visual: "The bulb above JAMAL bursts.", caption: "" },
  ];
  type Shot = { index: number; prompt: string; plain?: string };
  const calls = leanCalls({ scenes, people, genre: "horror" } as never) as unknown as Array<{ shots: Shot[] }>;
  const shot = (n: number) => calls.flatMap((c) => c.shots).find((x) => x.index === n)!;
  assert.match(shot(4).prompt, /We SEE it happen/);
  // (12-19, the review: the whole shot is the writer's own words — "The bulb above JAMAL bursts." — and the engine adds no
  //  flash of sparks and falling glass of its own. LEAN_BURST=on: added, as before.)
  assert.doesNotMatch(String(shot(4).plain), /We SEE it happen/);
  assert.match(String(shot(4).plain), /The bulb above @Element\d bursts\./);
  // (12-19, THE WHOLE SHOT IS SENT: the engine writes no fear of its own — what each one does is the writer's own words; and
  //  "JAMAL stares at THE KEEPER in the corner" is filmed as written, the two of them, never swapped for the creature alone)
  for (const n of [1, 2, 3, 4]) assert.doesNotMatch(String(shot(n).plain), /is terrified and backs away|looks at @Element/);
  assert.match(String(shot(2).plain), /@Element\d stares at @Element\d in the corner\./);
  assert.match(String(shot(3).plain), /@Element\d backs away from @Element\d\./);
  // (LEAN_WHOLE_SHOT=off, as before: shot 2 the quiet first sight, the fear told from the shot after it)
  process.env.LEAN_WHOLE_SHOT = "off";
  try {
    const old = leanCalls({ scenes, people, genre: "horror" } as never) as unknown as Array<{ shots: Shot[] }>;
    const was = (n: number) => old.flatMap((c) => c.shots).find((x) => x.index === n)!;
    assert.match(was(3).prompt, /is terrified and backs away/);
    assert.doesNotMatch(was(2).prompt, /is terrified and backs away/);
    assert.doesNotMatch(was(1).prompt, /is terrified and backs away/);
  } finally { delete process.env.LEAN_WHOLE_SHOT; }
});

test("the camera fits the shot: the writer's framing leads; a thing or a crossing is never a face close-up; a shape is the creature (round 29)", () => {
  const people = [{ name: "JAMAL", id: "tunde" }, { name: "THE KEEPER", id: "keeper", creature: true }] as never;
  const B = "the basement";
  const scenes = [
    { where: "the living room", visual: "JAMAL hangs an ornament.", caption: "JAMAL: Star's downstairs." },
    { where: B, visual: "JAMAL digs through a box.", caption: "JAMAL: Found it." },
    { where: B, visual: "Close on the single bare bulb, swaying.", caption: "" },
    { where: B, visual: "The bare bulb bursts in a rain of glass.", caption: "", beat: "react" },
    { where: B, visual: "JAMAL walks backward toward the stairs.", caption: "JAMAL: Nope.", beat: "single" },
    { where: B, visual: "JAMAL's POV: deep in the far corner, a tall hooded shape sits in the black.", caption: "" },
  ];
  const shots = (leanCalls({ scenes, people, genre: "horror" } as never) as unknown as Array<{ shots: Array<{ index: number; prompt: string; frame: string }>; elements: Array<{ name: string }> }>);
  const shot = (n: number) => shots.flatMap((c) => c.shots).find((x) => x.index === n)!;
  assert.equal(shot(2).frame, "own");
  assert.doesNotMatch(shot(2).prompt, /Medium shot|Close-up of/);
  assert.equal(shot(3).frame, "wide");
  assert.notEqual(shot(4).frame, "close-up");
  assert.equal(shot(5).frame, "own");
  const povCall = shots.find((c) => c.shots.some((x) => x.index === 5))!;
  assert.ok(povCall.elements.some((e) => /KEEPER/.test(e.name)));
});

test("someone who appears only in a place's LAST shot is not sent to its earlier calls; a line muttered to oneself has no listener (round 30)", () => {
  const people = [{ name: "JAMAL", id: "tunde" }, { name: "VALENTINA", id: "valentina" }, { name: "THE KEEPER", id: "keeper", creature: true }] as never;
  const B = "the basement, cluttered with boxes";
  const scenes = [
    { where: "the living room", visual: "Wide: JAMAL and VALENTINA hang ornaments.", caption: "VALENTINA: Star's downstairs." },
    { where: B, visual: "Wide: JAMAL drags a carton off a shelf.", caption: "JAMAL: Flat box, gold star.", tone: "muttering to himself" },
    { where: B, visual: "Medium, low: an ornament rolls to JAMAL's boot.", caption: "" },
    { where: B, visual: "Close on JAMAL's face, staring at the corner.", caption: "" },
    { where: B, visual: "Wide: THE KEEPER glides out of the corner at JAMAL.", caption: "" },
    { where: B, visual: "Wide: JAMAL staggers back into the stair light.", caption: "" },
    { where: B, visual: "Wide from the floor: VALENTINA leans into the doorway at the top, hand on the frame.", caption: "VALENTINA: Jamal?" },
  ];
  const calls = leanCalls({ scenes, people, genre: "horror" } as never) as unknown as Array<{ shots: Array<{ index: number; prompt: string }>; elements: Array<{ name: string }> }>;
  const first = calls.find((c) => c.shots.some((x) => x.index === 1))!;
  assert.ok(!first.elements.some((e) => e.name === "VALENTINA"), JSON.stringify(first.elements.map((e) => e.name)));
  assert.doesNotMatch(first.shots.find((x) => x.index === 1)!.prompt, /says to/);
});

test("round 32: a bulb named with what holds it still bursts; a seating that names someone not in the call is dropped", async () => {
  const { lightDies } = await import("../app/lib/acted-grammar.ts");
  assert.equal(lightDies("Close on the bare bulb hanging on its cord from a ceiling joist above the foot of the basement stairs, bursting in sparks and glass, the room dropping dim."), true);
  assert.equal(lightDies("The hall light glows as MEI is going out the front door with the bag."), false);
});

test("round 36: a POV shot's owner is not in the picture, the first sight is a locked take, a place is drawn as a real home", async () => {
  const { seenOnly, firstSightWords, emptyPlaceVisual, PLACE_REAL_HINT } = await import("../app/lib/lean-scenes.ts");
  assert.ok(!/JAMAL/.test(seenOnly("JAMAL's POV: the dark corner, where THE KEEPER stands far back", "the basement")));
  assert.match(firstSightWords("@Keeper"), /Static locked camera/);
  assert.match(firstSightWords("@Keeper"), /@Keeper stays exactly there, perfectly still/);
  const stairs = emptyPlaceVisual("the basement stairs, plain wooden stairs down from the living room door");
  assert.match(stairs, /The picture IS the staircase/);
  const base = emptyPlaceVisual("the basement, a family storage basement: shelves of plain bins, one bare bulb on a cord");
  // (12-19: the place's words in the order that arrives — the photograph before the home-room sentences, all inside 1,000 characters)
  assert.match(base, /one old shelf with a few mismatched cardboard boxes/);
  assert.match(base, /Its things are few, mismatched and a little untidy, the way a family leaves them\./);
  assert.match(base, /The only light is one bare bulb hanging on its cord/);
  assert.ok(base.indexOf("a photograph of a real, ordinary, lived-in family home") < base.indexOf("One ordinary room"));
  assert.ok(base.length < 1000, String(base.length));
  assert.ok(!/staircase/.test(base));
  assert.match(emptyPlaceVisual("the living room, a sofa, a tree"), /lamps on and warm/);
  assert.ok(!/cool|shadow/i.test(PLACE_REAL_HINT));
  // (a place that is not a room of a home is never told to be "one ordinary room" or a "family home")
  for (const w of ["Laundromat at night: a row of washers and dryers, a folding table, a big front window", "Forest road at night: cracked asphalt, tall pines, one small car", "Parking garage level three: concrete pillars, a row of parked cars"]) {
    const v = emptyPlaceVisual(w);
    assert.doesNotMatch(v, /ordinary room|family home|family leaves them/);
    assert.match(v, /a photograph of a real, ordinary, everyday place/);
    assert.ok(v.startsWith(w + "."), v);
  }
  // (LEAN_PLACE_ORDER=off: the words as they were)
  process.env.LEAN_PLACE_ORDER = "off";
  try { assert.match(emptyPlaceVisual("the basement, a family storage basement: shelves of plain bins, one bare bulb on a cord"), /never rows or walls of identical bins/); } finally { delete process.env.LEAN_PLACE_ORDER; }
});

test("round 38: basement stairs are seen from the top looking down; the first sight hides behind the thing the script names", async () => {
  const { emptyPlaceVisual, firstSightWords } = await import("../app/lib/lean-scenes.ts");
  assert.match(emptyPlaceVisual("the basement stairs, plain wooden stairs down from the living room doorway"), /seen from the TOP looking DOWN/);
  assert.match(emptyPlaceVisual("the front stairs, carpeted stairs up to the bedrooms"), /seen from the bottom looking up/);
  assert.match(firstSightWords("@Keeper", "the water heater"), /more than half of the body hidden behind the water heater/);
});

test("a place by day is lit by day, whatever kind of room it is; one with no time said keeps its evening lamps", async () => {
  const { emptyPlaceVisual } = await import("../app/lib/lean-scenes.ts");
  const day = emptyPlaceVisual("Kitchen: bright morning light, wooden table, a window behind", "day");
  assert.match(day, /lit by the daylight/); assert.match(day, /Daytime: daylight/);
  assert.ok(!/Evening|own lamps|lamps on/.test(day), day);
  assert.match(emptyPlaceVisual("Kitchen: wooden table", "day"), /Daytime/);
  assert.match(emptyPlaceVisual("Kitchen: wooden table", "night"), /Evening, the lamps on and warm/);
  assert.match(emptyPlaceVisual("Kitchen: wooden table"), /Evening, the lamps on and warm/);
});
