// (these tests pin the calls as they were cut before ONE TAKE — lean-scenes.ts → oneTake)
process.env.LEAN_ONE_TAKE ??= "off";
// THE WHOLE SHOT IS SENT (2026-12-19). The owner, of two films that "make no sense": "HOW ABOUT THE FUCKING ENTIRE THING
// PROPERLY SENT FOR SURE". Read off the take text: the engine kept only the FIRST SENTENCE of every shot and then told the
// creature and the people what to do in words of its own. These pin what the video model is told now: all the writer wrote
// for a shot, in the writer's words — and nothing of the engine's that tells anyone what to do.
import test from "node:test";
import assert from "node:assert/strict";
import { actionSeconds, guideMax, guidePrompt, homeRoom, leanCalls, leanRunSeconds, partClose, priceEnvOf, scriptShotSeconds, shownIn, unnamedSomeone, wholeShots, type LeanPerson, type LeanScriptShot } from "../app/lib/lean-scenes.ts";

const PEOPLE: LeanPerson[] = [
  { name: "DANIEL", id: "own-daniel", look: "a heavyset bearded man in a trucker cap and plaid flannel" },
  { name: "MEI", id: "mei" },
  { name: "THE KEEPER", id: "keeper", creature: true },
];
const WHERE = "Laundromat at night: bright humming lights, a row of washers and dryers along the wall, a folding table";
// the laundromat script exactly as the live writer returned it under the 10-rule brief (build 280e3826), fields and all
const LAUNDROMAT: LeanScriptShot[] = [
  { where: WHERE, beat: "hold", secs: 7, feel: "quiet, mundane, late-night calm", staging: "Side by side at the folding table, facing it, row of dryers behind them", visual: "Medium: DANIEL and MEI stand side by side at the folding table, folding towels, both facing the table. DANIEL rolls his shoulder and smiles.", caption: "DANIEL: Last load, finally. My arms are dead." },
  { where: WHERE, beat: "insert", secs: 4, staging: "Dryer door alone in the row, no one in frame", visual: "Wide: a dryer door in the row of machines swings open by itself toward the camera. MEI at the table lowers a towel and looks at it.", caption: "MEI: Hey, did you shut that one?" },
  { where: WHERE, beat: "single", feel: "sudden alarm", tone: "tense", staging: "MEI at the folding table, looking toward the front window", visual: "Close on MEI's face: she freezes, then turns her head toward the front window, eyes wide, mouth tight.", caption: "MEI: Daniel. Window." },
  { where: WHERE, beat: "hold", secs: 5, staging: "THE KEEPER outside on the sidewalk, facing the window; nobody else in frame", visual: "Wide through the front window from inside: THE KEEPER stands still far back on the dark sidewalk outside, half in shadow, black hooded robe, skull face toward the glass. MEI backs away from the window, hand on her chest.", caption: "" },
  { where: WHERE, beat: "two", feel: "shaken, confused", tone: "hushed, uneasy", staging: "DANIEL and MEI at the folding table, facing the window, the sidewalk empty behind the glass", visual: "Medium: DANIEL turns his head toward the front window; the dark sidewalk outside is empty, THE KEEPER gone. MEI grabs his sleeve and pulls him back, and DANIEL drops a towel.", caption: "DANIEL: Mei, what? There's nothing." },
  { where: WHERE, beat: "hold", secs: 5, staging: "THE KEEPER at the end of the dryer row; DANIEL and MEI pressed against the folding table facing it", visual: "Wide: THE KEEPER stands at the end of the row of machines, inside, facing them, jaw hanging open. DANIEL and MEI back against the folding table, MEI clutching DANIEL.", caption: "MEI: Daniel..." },
  { where: WHERE, beat: "", staging: "THE KEEPER alone, filling the frame, facing the camera", visual: "Medium: THE KEEPER glides close to DANIEL, feet never moving, jaw hanging open. DANIEL throws his arms over his face and MEI screams, backing away toward the door.", caption: "" },
] as LeanScriptShot[];

const takes = (scenes: LeanScriptShot[], targetSeconds?: number) => leanCalls({ scenes, people: PEOPLE, genre: "horror", targetSeconds });
const textOf = (scenes: LeanScriptShot[], targetSeconds?: number): string => takes(scenes, targetSeconds).map((c) => guidePrompt(c, "horror")).join("\n\n");
/** the line of the guide that carries one script shot */
const lineOf = (scenes: LeanScriptShot[], index: number): string => {
  for (const c of takes(scenes)) {
    const k = c.shots.findIndex((s) => s.index === index);
    if (k >= 0) return guidePrompt(c, "horror").split("\n").filter((l) => /^\d+–\d+ s: /.test(l))[k];
  }
  return "";
};

test("the whole shot is on by default, with the plain guide", () => {
  assert.equal(wholeShots({}), true);
  assert.equal(wholeShots({ LEAN_WHOLE_SHOT: "off" }), false);
  assert.equal(wholeShots({ LEAN_PLAIN: "off" }), false);
});

test("every sentence the writer wrote for a shot reaches the take — not only the first", () => {
  // (a person's number is theirs in their own take: read without it)
  const t = textOf(LAUNDROMAT).replace(/@Element\d/g, "@E");
  // (the second sentence of each shot: what the OTHER person does, where the creature is — all of it was cut before)
  for (const kept of [
    "rolls his shoulder and smiles",
    "at the table lowers a towel and looks at it",
    "backs away from the window, hand on her chest",
    "grabs his sleeve and pulls him back, and @E drops a towel",
    "back against the folding table, @E clutching @E",
    "throws his arms over his face and @E screams, backing away toward the door",
    "stands still far back on the dark sidewalk outside, half in shadow, black hooded robe, skull face toward the glass",
  ]) assert.ok(t.includes(kept), `not sent: ${kept}\n${t}`);
});

test("the engine tells nobody what to do: no 'comes toward', no 'looks at', no 'backs away' of its own, no first-sight paragraph", () => {
  const t = textOf(LAUNDROMAT);
  assert.doesNotMatch(t, /comes toward the people/);
  assert.doesNotMatch(t, /The people are afraid and back away from it/);
  assert.doesNotMatch(t, /is terrified and backs away from/);
  assert.doesNotMatch(t, /looks at @Element\d\./);
  assert.doesNotMatch(t, /FIRST time/);
  assert.doesNotMatch(t, /darkest part of the room/);
  // (…nor the writer's loose STAGING notes, which argued with its own shot: "THE KEEPER alone, filling the frame, facing the camera")
  assert.doesNotMatch(t, /filling the frame, facing the camera/);
  assert.doesNotMatch(t, /Close-up insert, no faces: Wide:/);
});

test("a creature the words say is GONE is not in that shot — and is said not to be", () => {
  const keeper = PEOPLE[2];
  assert.deepEqual(shownIn(LAUNDROMAT[4].visual!, WHERE, [keeper]), []);
  assert.deepEqual(shownIn(LAUNDROMAT[5].visual!, WHERE, [keeper]).map((p) => p.name), ["THE KEEPER"]);
  assert.deepEqual(shownIn("Wide: the basement is still. No sign of THE KEEPER.", "a basement", [keeper]), []);
  assert.deepEqual(shownIn("Medium: the corner where THE KEEPER stood is empty.", "a basement", [keeper]), []);
  // (gone from the window, and then seen inside: still a presence)
  assert.equal(shownIn("Wide: THE KEEPER is gone from the window. THE KEEPER now stands at the end of the row.", WHERE, [keeper]).length, 1);
  // (…and a name that is only there to say GONE is not tagged — a tag is a face: "the figure gone"; who IS there is said)
  const gone = lineOf(LAUNDROMAT, 4);
  assert.match(gone, /the dark sidewalk outside is empty, the figure gone\./);
  assert.doesNotMatch(gone, /only ONE/);
  // (THE CREATURE'S PICTURE GOES ONLY TO THE TAKES THAT SHOW IT: the shot that says it is gone is a take of the two of them,
  //  and that request does not carry the creature at all — so nothing needs saying about who is "only" there)
  const goneTake = takes(LAUNDROMAT).find((c) => c.shots.some((x) => x.index === 4))!;
  assert.deepEqual(goneTake.shots.map((x) => x.index), [4]);
  assert.deepEqual(goneTake.elements.map((e) => e.name).sort(), ["DANIEL", "MEI"]);
  assert.doesNotMatch(gone, /Only @Element/);
  assert.match(gone, /@Element\d says to @Element\d(?:, still looking at the front window)? \(hushed, uneasy\): "Mei, what\? There's nothing\."/, "said to the one other person in the shot — the line names her (his eyes may stay on the window he turned to)");
  // (…and the take after it, where the creature is inside, carries exactly three: the two of them and the creature)
  assert.equal(takes(LAUNDROMAT).at(-1)!.elements.length, 3);
  assert.deepEqual(takes(LAUNDROMAT).at(-1)!.shots.map((x) => x.index), [5, 6]);
  // (the way back: one take for the three shots, the creature's picture in all of it, and who is there said in words)
  process.env.LEAN_CREATURE_TAKE = "off";
  try {
    const one = takes(LAUNDROMAT).find((c) => c.shots.some((x) => x.index === 4))!;
    assert.deepEqual(one.shots.map((x) => x.index), [4, 5, 6]);
    assert.match(guidePrompt(one, "horror"), /Only @Element\d and @Element\d are in this shot\./);
  } finally { delete process.env.LEAN_CREATURE_TAKE; }
  // (the shot that shows him says there is one of him, and nothing about anyone missing)
  const there = lineOf(LAUNDROMAT, 5);
  assert.match(there, /There is only ONE @Element\d in the picture\./);
  assert.doesNotMatch(there, /Only @Element\d (?:is|are)|Nobody is in this shot/);
});

test("a line written on an insert is still said", () => {
  const l = lineOf(LAUNDROMAT, 1);
  assert.match(l, /@Element\d says: "Hey, did you shut that one\?"/);
  assert.doesNotMatch(l, /Nobody speaks/);
});

test("every shot runs at least three seconds — Kling's shortest take — so no take is padded and the price is the script's own seconds", () => {
  assert.equal(actionSeconds("Mei nods."), 3);
  assert.equal(actionSeconds("Mei glances at the door."), 3);
  assert.equal(actionSeconds(LAUNDROMAT[5].visual), 3);
  // ("Daniel..." is one word — it was one second, for the shot that reveals the creature inside the room)
  assert.equal(scriptShotSeconds(LAUNDROMAT[5]), 3);
  assert.equal(scriptShotSeconds({ visual: "Mei nods.", caption: "MEI: No." }), 3);
  const calls = takes(LAUNDROMAT, 23);
  for (const c of calls) for (const sh of c.shots) assert.ok(sh.seconds >= 3, `shot ${sh.index + 1}: ${sh.seconds} s`);
  const ran = calls.reduce((n, c) => n + c.seconds, 0);
  assert.equal(leanRunSeconds(LAUNDROMAT, 23, "horror"), ran);
  assert.ok(ran >= 21 && ran <= 25, String(ran));
  // (the ways back: only a shot of two sentences or sixteen words; and no floor at all — a line's own length)
  assert.equal(actionSeconds("Mei nods.", { LEAN_QUICK_SHOTS: "on" }), 1);
  assert.equal(scriptShotSeconds({ visual: "Mei nods.", caption: "MEI: No." }, { LEAN_QUICK_SHOTS: "on" }), 1);
  assert.equal(actionSeconds(LAUNDROMAT[5].visual, { LEAN_QUICK_SHOTS: "on" }), 3);
  assert.equal(scriptShotSeconds(LAUNDROMAT[5], { LEAN_SHOT_FLOOR: "1" }), 1);
});

test("who is in a shot is said the positive way — never when its words speak of somebody they do not name", () => {
  assert.equal(unnamedSomeone("She backs into the wall, shaking."), true);
  assert.equal(unnamedSomeone("Wide: the empty dark sidewalk beyond the big front window, a streetlight above. Nobody on it. Still."), false);
  assert.equal(unnamedSomeone("Medium: one white dryer in the row, its round door swings open by itself. Nobody is near it."), false);
  const scenes: LeanScriptShot[] = [
    { where: WHERE, visual: "Medium: DANIEL and MEI fold towels at the table.", caption: "DANIEL: Last load." },
    { where: WHERE, visual: "Wide: the empty dark sidewalk beyond the big front window, a streetlight above. Nobody on it. Still.", caption: "" },
    { where: WHERE, visual: "Close: she backs into the wall, shaking.", caption: "" },
    { where: WHERE, visual: "Medium: DANIEL turns to her and takes her arm.", caption: "DANIEL: Hey. Look at me." },
    { where: WHERE, visual: "Close on DANIEL's face: he stares at the window.", caption: "" },
  ] as LeanScriptShot[];
  // (its own words already say nobody is there: not said twice)
  assert.match(lineOf(scenes, 1), /Nobody on it\. Still\. Nobody speaks\.$/);
  assert.doesNotMatch(lineOf(scenes, 1), /Nobody is in this shot/);
  // (an empty shot whose words do not say so is told so)
  const door = [scenes[0], { where: WHERE, visual: "Wide: a dryer door in the row of machines swings open by itself.", caption: "" }, scenes[4]] as LeanScriptShot[];
  // (3 seconds with nobody in it: a take of its own, sent no faces — nothing to keep out with words)
  const alone = takes(door).find((c) => c.shots.some((x) => x.index === 1))!;
  assert.deepEqual(alone.shots.map((x) => x.index), [1]);
  assert.equal(alone.elements.length, 0);
  assert.match(lineOf(door, 1), /swings open by itself\. Nobody speaks\.$/);
  assert.match(guidePrompt(alone, "horror"), /^WHO: Nobody\. Nobody else is seen\./);
  // ("she" is somebody: the shot is not called empty, and nobody is called the only one)
  assert.doesNotMatch(lineOf(scenes, 2), /Nobody is in this shot|Only @Element/);
  // ("turns to her": MEI is there by a pronoun — DANIEL is not called the only one)
  assert.doesNotMatch(lineOf(scenes, 3), /Only @Element/);
  // (a close-up ON one person, no pronoun pointing at another: said the positive way, the other never named)
  assert.match(lineOf(scenes, 4), /Only @Element1 is in this shot\./);
  assert.doesNotMatch(lineOf(scenes, 4), /@Element2/);
});

test("the look is said once, in WHO — not after every mention", () => {
  const t = guidePrompt(takes(LAUNDROMAT)[0], "horror");
  assert.equal(t.split("(a heavyset bearded man in a trucker cap and plaid flannel)").length - 1, 1, t);
});

test("a take whose whole text would pass the limit is cut into more takes — never clipped", () => {
  const long = "Wide: DANIEL walks slowly along the row of machines toward the far wall, one hand trailing over the dryer doors, looking back over his shoulder at MEI. MEI stays at the folding table, gripping its edge with both hands, watching the front window.";
  // (six shots, 18 seconds: under the 30-second take limit, so only the TEXT limit can cut it — the review: with twelve shots
  //  the seconds cut it first and the text limit was never reached)
  const scenes = Array.from({ length: 6 }, (_, k) => ({ where: WHERE, visual: long, caption: k % 3 === 0 ? "DANIEL: Stay there." : "" })) as LeanScriptShot[];
  assert.equal(takes(scenes).length, 1, "one take while the text fits");
  process.env.LEAN_GUIDE_MAX = "900";
  try {
    assert.equal(guideMax(), 900);
    const calls = takes(scenes);
    assert.ok(calls.length >= 3, `${calls.length} take(s)`);
    for (const call of calls) {
      const g = guidePrompt(call, "horror");
      assert.ok(g.length <= guideMax() + 200, `${g.length} characters`);
      // (nothing clipped: every shot of the take carries both of its sentences)
      assert.equal(g.split("watching the front window.").length - 1, call.shots.length);
    }
    assert.deepEqual(calls.flatMap((call) => call.shots.map((sh) => sh.index)), scenes.map((_, k) => k));
  } finally { delete process.env.LEAN_GUIDE_MAX; }
});

test("LEAN_WHOLE_SHOT=off: the first sentence and the engine's own lines, as before", () => {
  process.env.LEAN_WHOLE_SHOT = "off";
  try {
    const t = textOf(LAUNDROMAT);
    assert.match(t, /comes toward the people\. The people are afraid and back away from it\./);
    assert.doesNotMatch(t, /grabs his sleeve/);
    assert.ok(takes(LAUNDROMAT).every((c) => c.shots.every((s) => s.plain === undefined)));
  } finally { delete process.env.LEAN_WHOLE_SHOT; }
});

const CAR = "Inside a small car at night: two front seats, a dark back seat, a rear-view mirror";
const BASEMENT = "Basement: a plain concrete basement with wooden stairs, one old metal shelf of cardboard boxes, a water heater in the far corner, one bare bulb";

test("the creature's first sight is filmed AS WRITTEN — swapped for 'alone, still, in this room' only when the script shows it that way", () => {
  const hana: LeanPerson = { name: "HANA", id: "mei" };
  const moth: LeanPerson = { name: "MOTHMAN", id: "keeper", creature: true };
  // (in the mirror, behind somebody: the shot needs her in it — never "standing far back in a corner" of a car)
  const mirror: LeanScriptShot[] = [
    { where: CAR, visual: "Medium: HANA sits alone in the passenger seat, watching the road through the windshield.", caption: "" },
    { where: CAR, visual: "Close on the rear-view mirror: MOTHMAN sits in the back seat behind HANA, two red eyes open in the dark.", caption: "" },
    { where: CAR, visual: "Medium: HANA twists around in her seat. MOTHMAN leans forward between the two front seats toward her.", caption: "HANA: Raj!" },
  ] as LeanScriptShot[];
  const calls = leanCalls({ scenes: mirror, people: [hana, moth], genre: "horror" });
  const sight = calls.find((c) => c.shots.some((s) => s.index === 1))!;
  assert.deepEqual(sight.shots.map((s) => s.index), [1], "a take of its own");
  assert.deepEqual(sight.elements.map((e) => e.name).sort(), ["HANA", "MOTHMAN"]);
  const g = guidePrompt(sight, "horror");
  assert.match(g, /Close on the rear-view mirror: @Element\d sits in the back seat behind @Element\d, two red eyes open in the dark\./);
  assert.doesNotMatch(g, /Static locked camera|far back, half hidden/);
  assert.ok(sight.shots.every((s) => !s.cut?.length));

  // (alone, still, beside something in this room: the take starts on a picture drawn for it — its words the writer's own)
  const corner: LeanScriptShot[] = [
    { where: BASEMENT, visual: "Medium: DANIEL stands at the metal shelf, pulling boxes forward.", caption: "" },
    { where: BASEMENT, visual: "Wide: LULLABY stands in the dark far corner beside the water heater, half hidden, head tilted, swaying slightly.", caption: "" },
    { where: BASEMENT, visual: "Close on DANIEL's face: his eyes go wide and he takes one step back.", caption: "DANIEL: Oh, Jesus." },
  ] as LeanScriptShot[];
  const lull: LeanPerson = { name: "LULLABY", id: "lullaby", creature: true };
  const cc = leanCalls({ scenes: corner, people: [PEOPLE[0], lull], genre: "horror" });
  const locked = cc.find((c) => c.shots.some((s) => s.index === 1))!;
  // (THE PEOPLE WHO ARE THERE STAY THERE — 12-19, the owner: "the cast again teleported": DANIEL, last filmed at the shelf in this
  //  basement, joins the creature's first sight and stays where his frame shows him — lean-scenes.ts → peopleThere)
  assert.deepEqual(locked.elements.map((e) => e.name), ["LULLABY", "DANIEL"], "whoever is there stays in the creature's first sight");
  assert.deepEqual(locked.there, { take: 0, at: locked.there!.at, last: true, names: ["DANIEL"] });
  assert.match(locked.shots[0].prompt, /Static locked camera, wide: the dimmest far corner/);
  assert.doesNotMatch(locked.shots[0].prompt, /nobody else in the frame/);
  assert.ok(locked.shots[0].sight, "the server knows it by its marker");
  // (what the picture is drawn from: the thing the SCRIPT put it beside, and the script's own sentence)
  assert.deepEqual(locked.shots[0].sight, { behind: "the water heater", words: "Wide: LULLABY stands in the dark far corner beside the water heater, half hidden, head tilted, swaying slightly." });
  const lg = guidePrompt(locked, "horror");
  assert.match(lg, /Static locked camera\. Wide: @Element1 stands in the dark far corner beside the water heater, half hidden, head tilted, swaying slightly\./);
  assert.match(lg, /@Element2 is still there, exactly where the first picture shows them\./);
  // (LEAN_KEEP_THERE=off: the creature alone, as before)
  process.env.LEAN_KEEP_THERE = "off";
  try {
    const old = leanCalls({ scenes: corner, people: [PEOPLE[0], lull], genre: "horror" }).find((c) => c.shots.some((s) => s.index === 1))!;
    assert.deepEqual(old.elements.map((e) => e.name), ["LULLABY"]);
    assert.match(old.shots[0].prompt, /Static locked camera, wide, nobody else in the frame/);
    assert.match(guidePrompt(old, "horror"), /Static locked camera, nobody else in the frame\. Wide: @Element1 stands in the dark far corner/);
  } finally { delete process.env.LEAN_KEEP_THERE; }
  assert.ok(!locked.shots[0].cut?.length, "nothing the writer wrote is left out");

  // (the same sighting written with the person in it: the shot needs him — filmed as written, both of them, nothing left out)
  const both = corner.map((s, k) => (k === 1 ? { ...s, visual: `${s.visual} DANIEL stands frozen at the shelf, staring at her.` } : s)) as LeanScriptShot[];
  const bl = leanCalls({ scenes: both, people: [PEOPLE[0], lull], genre: "horror" }).find((c) => c.shots.some((s) => s.index === 1))!;
  assert.doesNotMatch(bl.shots[0].prompt, /Static locked camera/);
  assert.deepEqual(bl.elements.map((e) => e.name).sort(), ["DANIEL", "LULLABY"]);
  assert.match(guidePrompt(bl, "horror"), /half hidden, head tilted, swaying slightly\. @Element\d stands frozen at the shelf, staring at her\./);
  // (NOTHING THE WRITER WROTE IS EVER LEFT OUT OF A TAKE — on every script here)
  for (const sc of [LAUNDROMAT, mirror, corner, both]) for (const c of leanCalls({ scenes: sc, people: [...PEOPLE, hana, moth, lull], genre: "horror" })) assert.ok(c.shots.every((s) => !s.cut?.length));

  // (it steps out, it grabs: not a still sighting — as written)
  const steps = corner.map((s, k) => (k === 1 ? { ...s, visual: "Medium: LULLABY steps out of the corner into the light, bent backwards, smiling." } : s)) as LeanScriptShot[];
  const st = leanCalls({ scenes: steps, people: [PEOPLE[0], lull], genre: "horror" }).find((c) => c.shots.some((s) => s.index === 1))!;
  assert.doesNotMatch(st.shots[0].prompt, /Static locked camera/);
  assert.match(guidePrompt(st, "horror"), /@Element\d steps out of the corner into the light, bent backwards, smiling\./);
});

test("a take carries only who its shots show or hear — nobody's face rides along", () => {
  const scenes: LeanScriptShot[] = [
    { where: BASEMENT, visual: "Wide: DANIEL walks down the wooden stairs, one hand on the rail.", caption: "" },
    { where: BASEMENT, visual: "Medium: DANIEL pulls a box off the metal shelf.", caption: "DANIEL: Got it." },
    { where: BASEMENT, visual: "Wide: MEI comes down the stairs behind DANIEL with a flashlight.", caption: "MEI: You okay?" },
  ] as LeanScriptShot[];
  const calls = leanCalls({ scenes, people: PEOPLE, genre: "horror" });
  const first = calls.find((c) => c.shots.some((s) => s.index === 0))!;
  // (MEI arrives in the third shot: a take that ends before it never carries her face or her voice)
  if (!first.shots.some((s) => s.index === 2)) { assert.deepEqual(first.elements.map((e) => e.name), ["DANIEL"]); assert.deepEqual(first.voiced, ["DANIEL"]); }
  for (const c of calls) for (const e of c.elements) {
    const named = c.shots.some((s) => new RegExp(`@Element${c.elements.indexOf(e) + 1}\\b`).test(String(s.plain)));
    assert.ok(named, `${e.name} is sent to a take whose words never name them`);
  }
  // (the creature is never sent to a take that does not show it)
  assert.ok(calls.every((c) => !c.elements.some((e) => e.creature)));
});

test("the writer's words arrive unchanged: a comma is not taken out of a shot that never mentions breath", () => {
  const scenes: LeanScriptShot[] = [
    { where: BASEMENT, visual: "Wide: LULLABY charges across the basement at DANIEL, jerking and twisting. DANIEL turns and runs for the stairs.", caption: "DANIEL: Mei!" },
  ] as LeanScriptShot[];
  const lull: LeanPerson = { name: "LULLABY", id: "lullaby", creature: true };
  const g = guidePrompt(leanCalls({ scenes, people: [PEOPLE[0], lull], genre: "horror" })[0], "horror");
  assert.match(g, /charges across the basement at @Element\d, jerking and twisting\. @Element\d turns and runs for the stairs\./);
});

test("the dead light is said once a take, short — and never over the writer's own 'In the dark'", () => {
  const G = "Gas station at night: two old pumps under a canopy, a glass shop door, one hanging light";
  const scenes: LeanScriptShot[] = [
    { where: G, visual: "Close on the hanging light under the canopy: the light flickers and bursts in sparks.", caption: "" },
    { where: G, visual: "In the dark, lit only by the moon: DANIEL backs against the glass door.", caption: "" },
    { where: G, visual: "Medium: MEI grabs DANIEL's arm and pulls him toward the road.", caption: "" },
    { where: G, visual: "Wide: DANIEL and MEI run behind the shop.", caption: "" },
  ] as LeanScriptShot[];
  const t = leanCalls({ scenes, people: PEOPLE.slice(0, 2), genre: "horror" }).map((c) => guidePrompt(c, "horror")).join("\n");
  assert.doesNotMatch(t, /The light here is DEAD/);
  assert.equal(t.split("The lights in this room are out and stay out.").length - 1, 1, t);
  assert.doesNotMatch(t, /lit only by the moon: @Element\d backs against the glass door\. Nobody speaks\.[^\n]*lights in this room are out/);
});

import { emptyPlaceVisual, revealOf, startsOn } from "../app/lib/lean-scenes.ts";

test("a take starts on an earlier frame only when that frame shows who its first shot shows", () => {
  // (the laundromat as the live writer wrote it: the take after the sighting says the creature is GONE — it never starts on
  //  the frame with the creature standing at the window; the sighting never starts on a close-up of MEI's face)
  const calls = takes(LAUNDROMAT);
  assert.deepEqual(calls.map((c) => c.shots.map((s) => s.index)), [[0, 1, 2], [3], [4], [5, 6]]);
  // (…and the creature revealed INSIDE is drawn into the frame before — the two pressed back where they stood (revealOf, 12-19);
  //  never into the close-up of MEI's face, and never the creature outside the glass)
  assert.deepEqual(calls.map((_, i) => startsOn(calls, i)), [-1, -1, -1, 2]);
  assert.equal(revealOf(calls, 1, 0), "", "never into MEI's close-up, never the creature outside");
  assert.match(revealOf(calls, 3, 2), /KEEPER/i);
  // (the same people again after a shot with nobody in it: carried from the last frame that shows them, past the empty take)
  const scenes: LeanScriptShot[] = [
    { where: WHERE, visual: "Medium: DANIEL and MEI fold towels at the folding table.", caption: "DANIEL: Last load." },
    { where: WHERE, visual: "Wide: a dryer door in the row of machines swings open by itself.", caption: "" },
    { where: WHERE, visual: "Medium: DANIEL and MEI turn toward the row of dryers.", caption: "MEI: Did you see that?" },
    { where: WHERE, visual: "Close on MEI's face: she stares at the dryer, eyes wide.", caption: "" },
  ] as LeanScriptShot[];
  const c2 = takes(scenes);
  const at = (n: number) => c2.findIndex((c) => c.shots.some((s) => s.index === n));
  assert.equal(c2[at(1)].elements.length, 0);
  assert.equal(startsOn(c2, at(1)), -1, "an empty take starts on the place");
  assert.equal(startsOn(c2, at(2)), at(0), "the two of them again: from the last frame that shows the two of them");
  // (off: the nearest earlier take in the place, whatever it shows — as before)
  assert.equal(startsOn(c2, at(2), { LEAN_CARRY_SAME: "off" }), at(1));
});

test("the dark belongs to the place it fell in — and to a place first seen while it is dark; a room seen lit before stays lit", () => {
  const LIVING = "Living room: a lit Christmas tree by the window, a sofa";
  const scenes: LeanScriptShot[] = [
    { where: LIVING, visual: "Wide: DANIEL and MEI hang ornaments on the tree.", caption: "MEI: Go get the star." },
    { where: BASEMENT, visual: "Wide: DANIEL walks down the wooden stairs into the basement.", caption: "" },
    { where: BASEMENT, visual: "Close on the bare bulb: it flickers and goes out.", caption: "" },
    { where: BASEMENT, visual: "Medium: DANIEL freezes at the metal shelf, one hand on a box.", caption: "DANIEL: Great." },
    { where: LIVING, visual: "Close on MEI's face at the tree: she looks toward the hallway door.", caption: "MEI: Daniel?" },
  ] as LeanScriptShot[];
  const shots = leanCalls({ scenes, people: PEOPLE.slice(0, 2), genre: "horror" }).flatMap((c) => c.shots);
  const dead = (i: number) => /light here is DEAD/.test(shots.find((x) => x.index === i)!.prompt);
  assert.deepEqual([0, 1, 2, 3, 4].map(dead), [false, false, false, true, false], "the living room upstairs is not dark");
  process.env.LEAN_DARK_CARRY = "on";
  try { assert.equal(/light here is DEAD/.test(leanCalls({ scenes, people: PEOPLE.slice(0, 2), genre: "horror" }).flatMap((c) => c.shots).find((x) => x.index === 4)!.prompt), true); } finally { delete process.env.LEAN_DARK_CARRY; }
});

test("a name of several words is matched whole — never half of it left in the words, never the bare noun", () => {
  const K = "Kitchen at night: a small kitchen with a round table, a fridge, one window over the sink";
  // (…whichever way the cast list writes the name: "The Bent Woman" or "THE BENT WOMAN")
  for (const given of ["The Bent Woman", "THE BENT WOMAN"]) {
  const people: LeanPerson[] = [PEOPLE[0], { name: "Mei", id: "mei" }, { name: given, id: "crook", creature: true }];
  const scenes: LeanScriptShot[] = [
    { where: K, visual: "Medium: DANIEL pours a glass of water at the sink. MEI, a young woman in a grey sweater, sits at the table behind him.", caption: "MEI: Did you lock the back door?" },
    { where: K, visual: "Wide: THE BENT WOMAN stands in the dark doorway beside the fridge, half hidden, her head hanging to one side.", caption: "" },
    { where: K, visual: "Medium: MEI stands up fast and knocks her chair over. The Bent Woman takes one slow step into the kitchen toward MEI.", caption: "MEI: Daniel!" },
  ] as LeanScriptShot[];
  const calls = leanCalls({ scenes, people, genre: "horror" });
  const all = calls.map((c) => guidePrompt(c, "horror")).join("\n");
  assert.doesNotMatch(all, /BENT @Element|Bent @Element|THE @Element/);
  assert.match(all, /a young woman in a grey sweater/, "the noun is not the creature");
  assert.deepEqual(calls[0].elements.map((e) => e.name).sort(), ["DANIEL", "Mei"], "the creature is not sent to the take before it is seen");
  assert.match(all, new RegExp(`@Element\\d is ${given}, a creature\\.`), "its whole name, once, in WHO");
  assert.match(all, /Wide: @Element1 stands in the dark doorway beside the fridge, half hidden, her head hanging to one side\./);
  }
  // (a first word written alone, in capitals, is the same character)
  const santa = leanCalls({ scenes: [{ where: K, visual: "Wide: SANTA stands at the fridge with his back to us.", caption: "" }] as LeanScriptShot[], people: [{ name: "Santa Claus", id: "keeper", creature: true }], genre: "horror" });
  assert.deepEqual(santa[0].elements.map((e) => e.name), ["SANTA-CLAUS"]);
  assert.match(guidePrompt(santa[0], "horror"), /@Element1 is Santa Claus, a creature\./);
});

test("the place's picture: the WHERE as written, nobody, then the photograph — short enough to arrive whole", () => {
  const v = emptyPlaceVisual(WHERE);
  assert.ok(v.startsWith(`${WHERE}. Nobody in the picture: the place is empty of people. It is a photograph of a real, ordinary, everyday place`), v);
  assert.match(v, /shot on an 85mm lens with natural film grain/);
  assert.ok(v.length <= 1600, String(v.length));
});

test("the film is the script and nothing more: no closing reaction shot is added — in the film or in its price", () => {
  const K = "Kitchen: a round table, a fridge, one window over the sink";
  const people: LeanPerson[] = [PEOPLE[0], { name: "Mei", id: "mei" }];
  const scenes: LeanScriptShot[] = [
    { where: K, visual: "Medium: DANIEL sets two mugs on the table in front of MEI.", caption: "" },
    { where: K, visual: "Close on MEI's face: MEI looks up at DANIEL and smiles.", caption: "MEI: You remembered." },
  ] as LeanScriptShot[];
  for (const genre of ["comedy", "romance", "testmovie"]) {
    const calls = leanCalls({ scenes, people, genre });
    const shots = calls.flatMap((c) => c.shots);
    assert.equal(shots.length, 2, `${genre}: the two shots written, no third`);
    assert.doesNotMatch(calls.map((c) => guidePrompt(c, genre)).join("\n"), /taking in what was just said/);
    assert.equal(leanRunSeconds(scenes, undefined, genre), calls.reduce((n, c) => n + c.seconds, 0), `${genre}: priced for exactly what is filmed`);
  }
  // (the way back)
  process.env.LEAN_LAST_REACTION = "on";
  try { assert.equal(leanCalls({ scenes, people, genre: "comedy" }).flatMap((c) => c.shots).length, 3); }
  finally { delete process.env.LEAN_LAST_REACTION; }
});

test("a person's picture goes to the engine from the shot they walk in — never to the take before it", () => {
  const ROOM = "Meeting room: a long table, two chairs on one side, one across, a glass door";
  const people: LeanPerson[] = [{ name: "Omar", id: "omar" }, { name: "Mei", id: "mei" }, { name: "Andres", id: "andres" }];
  const scenes: LeanScriptShot[] = [
    { where: ROOM, visual: "Wide: OMAR and MEI sit side by side at the long table. The chair across from them is empty and the door is shut.", caption: "OMAR: He only speaks Italian. I told him I do too." },
    { where: ROOM, visual: "Close on MEI: MEI turns her head slowly to OMAR, eyebrows up.", caption: "MEI: You know three words. One of them is pizza." },
    { where: ROOM, visual: "Medium: the door opens and ANDRES walks in from the corridor, smiling, one hand out. OMAR jumps up from his chair to meet him. MEI stays seated, watching.", caption: "ANDRES: Buongiorno!" },
    { where: ROOM, visual: "Medium: OMAR shakes ANDRES's hand with both of his, nodding too much.", caption: "OMAR: Si. Si. Pizza." },
  ] as LeanScriptShot[];
  const calls = leanCalls({ scenes, people, genre: "comedy" });
  assert.deepEqual(calls.map((c) => c.shots.map((x) => x.index)), [[0, 1], [2, 3]]);
  assert.deepEqual(calls[0].elements.map((e) => e.name.toUpperCase()).sort(), ["MEI", "OMAR"], "the first take is sent only the two who are there");
  assert.equal(calls[1].elements.length, 3);
  // (…and the take he walks into is shown the room's own picture: the take before ended on "Close on MEI" — a face, and Kling 4
  //  builds a new room from a face (12-20, "Room Nine, Thin Walls"). LEAN_CLOSE_CARRY=on: it began on that close, as before.)
  assert.equal(startsOn(calls, 1), -1);
  assert.equal(startsOn(calls, 1, { ...process.env, LEAN_CLOSE_CARRY: "on" }), 0);
  // (someone first NAMED later, with no arrival written, was there all along: one take)
  // (ANDRES speaks here and no words say he comes in: he is across the table from the first second)
  const there = leanCalls({ scenes: [scenes[1], { where: ROOM, visual: "Wide: OMAR and MEI sit at the long table, laptops open.", caption: "OMAR: Fine." }, { where: ROOM, visual: "Medium: ANDRES leans back in his chair across the table and folds his arms.", caption: "ANDRES: Bene." }] as LeanScriptShot[], people, genre: "comedy" });
  assert.equal(there.length, 1);
  // (the price is the script's seconds either way)
  assert.equal(leanRunSeconds(scenes, undefined, "comedy"), calls.reduce((n, c) => n + c.seconds, 0));
  // (the way back)
  process.env.LEAN_ARRIVAL_TAKE = "off";
  try { assert.equal(leanCalls({ scenes, people, genre: "comedy" }).length, 1); }
  finally { delete process.env.LEAN_ARRIVAL_TAKE; }
});

// THE REVIEW OF THE REPAIR (12-19): six reviewers read this change before it went anywhere near a customer. These pin what
// they found in the take engine, each on the reviewer's own case.
const sum = (calls: ReadonlyArray<{ seconds: number }>): number => calls.reduce((n, call) => n + call.seconds, 0);

test("the price is worked out in a BROWSER too: no `process` there, the server's switches handed in — and it is the film's own seconds", () => {
  const server = leanRunSeconds(LAUNDROMAT, 23, "horror");
  const saved = globalThis.process;
  let inBrowser = -1, bare = -1, off = -1;
  try {
    (globalThis as { process?: unknown }).process = undefined;
    inBrowser = leanRunSeconds(LAUNDROMAT, 23, "horror", {});
    bare = leanRunSeconds(LAUNDROMAT, 23, "horror");
    off = leanRunSeconds(LAUNDROMAT, 23, "horror", { LEAN_WHOLE_SHOT: "off" });
  } finally { (globalThis as { process?: unknown }).process = saved; }
  assert.equal(inBrowser, server);
  assert.equal(bare, server, "with nothing handed in it still does not throw");
  // (a switch set on the server reaches the page's sum: the same number the action takes)
  process.env.LEAN_WHOLE_SHOT = "off";
  try { assert.equal(leanRunSeconds(LAUNDROMAT, 23, "horror"), off); } finally { delete process.env.LEAN_WHOLE_SHOT; }
  assert.notEqual(off, server);
  // (only the switches the price reads are sent to the page — never a key)
  assert.deepEqual(priceEnvOf({ LEAN_WHOLE_SHOT: "off", LEAN_SHOT_FLOOR: "4", LEAN_QUICK_SHOTS: "on", LEAN_GONE: "off", FAL_KEY: "secret", LEAN_PLAIN: "" }), { LEAN_WHOLE_SHOT: "off", LEAN_SHOT_FLOOR: "4", LEAN_QUICK_SHOTS: "on" });
});

test("no take is ever padded: a short line beside an object shot — the film runs what it is priced", () => {
  const kitchen = "Kitchen: a table, a back door with a brass handle, a window";
  const alt: LeanScriptShot[] = [];
  for (let i = 0; i < 5; i++) {
    alt.push({ where: kitchen, visual: i % 2 ? "Close on OMAR's face: he stares at the door." : "Close on MEI's face: she looks up.", caption: i % 2 ? "OMAR: Who is it?" : "MEI: Did you hear that?" } as LeanScriptShot);
    alt.push({ where: kitchen, visual: i % 2 ? "Close on the lock: the bolt slides back with a click." : "Close on the door handle: it turns slowly, by itself.", caption: "" } as LeanScriptShot);
  }
  const people: LeanPerson[] = [{ name: "MEI", id: "mei" }, { name: "OMAR", id: "omar" }];
  for (const genre of ["horror", "comedy"]) for (const target of [undefined, 30]) {
    const calls = leanCalls({ scenes: alt, people, genre, targetSeconds: target });
    assert.equal(sum(calls), leanRunSeconds(alt, target, genre), `${genre} ${target}`);
    for (const call of calls) assert.equal(call.shots.reduce((n, sh) => n + sh.seconds, 0), call.seconds);
    // (every object shot is a take of its own, sent no faces)
    for (const call of calls) if (call.shots.some((sh) => sh.index % 2 === 1)) assert.equal(call.elements.length, 0);
  }
  // (quick shots back on: a cut is made only where both sides fill a take — still never padded)
  process.env.LEAN_QUICK_SHOTS = "on";
  try {
    for (const target of [undefined, 30]) assert.equal(sum(leanCalls({ scenes: alt, people, genre: "horror", targetSeconds: target })), leanRunSeconds(alt, target, "horror"));
    const three = [alt[0], alt[1], alt[2]];
    assert.equal(sum(leanCalls({ scenes: three, people, genre: "horror" })), leanRunSeconds(three, undefined, "horror"));
  } finally { delete process.env.LEAN_QUICK_SHOTS; }
});

test("whose thing it is is not in the shot; a take never starts on a close-up of a hand", () => {
  const people: LeanPerson[] = [{ name: "HANA", id: "hana" }, { name: "RAJ", id: "raj" }];
  const office = "RAJ's office: a desk, a steel safe in the wall, a door to the corridor";
  assert.deepEqual(shownIn("Close on RAJ's desk: a framed photo, a pen, a ring of keys.", office, people).map((p) => p.name), []);
  assert.deepEqual(shownIn("Wide: HANA opens the door and steps into RAJ's office, closing it behind her.", office, people).map((p) => p.name), ["HANA"]);
  assert.deepEqual(shownIn("Close on RAJ's hand: it shakes on the door handle.", office, people).map((p) => p.name), ["RAJ"]);
  assert.deepEqual(shownIn("Medium: HANA sits alone at the table and eats RAJ's sandwich, facing the window.", office, people).map((p) => p.name), ["HANA"]);
  assert.deepEqual(shownIn("Close on RAJ's worn leather jacket as he turns.", office, people).map((p) => p.name), ["RAJ"]);
  const scenes = [
    { where: office, visual: "Wide: HANA opens the door and steps into RAJ's office, closing it behind her.", caption: "" },
    { where: office, visual: "Close on HANA's hand: it turns the dial of the steel safe.", caption: "" },
    { where: office, visual: "Close on RAJ's desk: a framed photo, a pen, a ring of keys.", caption: "" },
    { where: office, visual: "Wide: the door opens and RAJ steps in. HANA stands at the safe, frozen.", caption: "RAJ: Hana." },
  ] as LeanScriptShot[];
  const calls = leanCalls({ scenes, people, genre: "thriller" });
  assert.deepEqual(calls.map((call) => call.shots.map((sh) => sh.index)), [[0, 1], [2], [3]]);
  assert.deepEqual(calls.map((call) => call.elements.map((e) => e.name)), [["HANA"], [], ["RAJ", "HANA"]], "RAJ is sent only to the take he walks into");
  const text = calls.map((call) => guidePrompt(call, "thriller")).join("\n");
  assert.match(text, /Close on RAJ's desk: a framed photo, a pen, a ring of keys\. Nobody speaks\./);
  assert.doesNotMatch(text, /the other person's (?:desk|office)|Only @Element\d is in this shot\.\s*\n[^\n]*desk/);
  // (the take RAJ walks into does not begin on HANA's hand filling the frame — nor on anything else: the place's picture)
  assert.equal(partClose(calls[0].shots[1].plain), true);
  assert.equal(partClose("Close on @Element1's face: she stares."), false);
  assert.equal(startsOn(calls, 2), -1);
  const safe = [scenes[0], scenes[1], { where: office, visual: "Close on the safe: the door swings open on a single brown envelope.", caption: "" }, { where: office, visual: "Medium: HANA takes the envelope and slides it inside her coat.", caption: "HANA: Sorry, Raj." }] as LeanScriptShot[];
  const c2 = leanCalls({ scenes: safe, people, genre: "thriller" });
  const last = c2.findIndex((call) => call.shots.some((sh) => sh.index === 3));
  assert.equal(startsOn(c2, last), -1, "not carried from the close-up of her hand");
  assert.deepEqual(c2[last].elements.map((e) => e.name), ["HANA"], "a name inside a spoken line is nobody in the picture");
});

test("a place is set on the stairs by its NAME — a thing in its list does not bring down whoever calls from upstairs", () => {
  const people: LeanPerson[] = [{ name: "JAMAL", id: "tunde" }, { name: "VALENTINA", id: "valentina" }, { name: "THE KEEPER", id: "keeper", creature: true }];
  const base = "Basement: concrete floor, wooden stairs, one metal shelf";
  const scenes = [
    { where: base, visual: "Wide: JAMAL comes down the wooden stairs into the basement.", caption: "" },
    { where: base, visual: "Medium: JAMAL crouches by the shelf and listens. VALENTINA calls from upstairs.", caption: "VALENTINA: Jamal? Dinner!" },
    { where: base, visual: "Close on JAMAL's face: he looks up at the ceiling.", caption: "" },
  ] as LeanScriptShot[];
  const calls = leanCalls({ scenes, people, genre: "horror" });
  assert.deepEqual(calls.map((call) => call.elements.map((e) => e.name)), [["JAMAL"]]);
  assert.match(guidePrompt(calls[0], "horror"), /VALENTINA says to @Element1: "Jamal\? Dinner!"/);
  // (a place NAMED for the stairs has its own people there, as before)
  assert.deepEqual(shownIn("Medium: VALENTINA stands at the top of the stairs.", "Staircase: wooden steps, a rail", people).map((p) => p.name), ["VALENTINA"]);
});

test("a light that goes out goes out in the writer's words — the engine adds no burst of sparks", () => {
  const people: LeanPerson[] = [{ name: "OMAR", id: "omar" }, { name: "MEI", id: "mei" }];
  const cabin = "Cabin: a wood stove, a window, a table";
  const scenes = [
    { where: cabin, visual: "Medium: OMAR and MEI sit at the table by the wood stove.", caption: "OMAR: Listen." },
    { where: cabin, visual: "Wide: behind OMAR and MEI, the porch light outside the window flickers and goes out.", caption: "" },
    { where: cabin, visual: "In the dark, lit only by the wood stove: MEI grabs OMAR's arm.", caption: "MEI: Did you see that?" },
  ] as LeanScriptShot[];
  const text = leanCalls({ scenes, people, genre: "horror" }).map((call) => guidePrompt(call, "horror")).join("\n");
  assert.match(text, /the porch light outside the window flickers and goes out\. Nobody speaks\./);
  assert.doesNotMatch(text, /bursts in a flash of sparks|We SEE it happen/);
  process.env.LEAN_BURST = "on";
  try { assert.match(leanCalls({ scenes, people, genre: "horror" }).map((call) => guidePrompt(call, "horror")).join("\n"), /We SEE it happen in this shot/); } finally { delete process.env.LEAN_BURST; }
});

test("a capital word on a sign is lettering, not the character — a name that opens the shot still is", () => {
  const people: LeanPerson[] = [{ name: "The Easter Bunny", id: "bunny", creature: true }, { name: "ISLA", id: "isla" }];
  const garden = "Garden: a gate, a lawn, a paper banner";
  const scenes = [
    { where: garden, visual: "Wide: a paper banner hangs over the garden gate, HAPPY EASTER painted on it in pink.", caption: "" },
    { where: garden, visual: "Medium: ISLA opens the gate and walks onto the lawn.", caption: "" },
    { where: garden, visual: "Wide: THE EASTER BUNNY hops out from behind the hedge toward ISLA.", caption: "" },
    { where: garden, visual: "CLOSE ON BUNNY: its ears twitch.", caption: "" },
  ] as LeanScriptShot[];
  const calls = leanCalls({ scenes, people, genre: "fantasy" });
  const of = (n: number) => calls.find((call) => call.shots.some((sh) => sh.index === n))!;
  assert.equal(of(0).elements.length, 0, "the banner shot is sent nobody");
  assert.match(guidePrompt(of(0), "fantasy"), /HAPPY EASTER painted on it in pink\./);
  assert.deepEqual(of(2).elements.map((e) => e.creature === true), [true, false]);
  assert.match(guidePrompt(of(3), "fantasy"), /CLOSE ON @Element1: its ears twitch\./);
  const santa: LeanPerson[] = [{ name: "Santa Claus", id: "santa", creature: true }, { name: "ISLA", id: "isla" }];
  const attic = "Attic: rafters, boxes, one round window";
  const s2 = [
    { where: attic, visual: "Close on a paper banner on the rafters, it reads MERRY CHRISTMAS FROM SANTA in red letters.", caption: "" },
    { where: attic, visual: "Wide: SANTA climbs in through the round window. ISLA drops a box.", caption: "" },
  ] as LeanScriptShot[];
  const c2 = leanCalls({ scenes: s2, people: santa, genre: "fantasy" });
  assert.equal(c2.find((call) => call.shots.some((sh) => sh.index === 0))!.elements.length, 0);
  assert.equal(c2.find((call) => call.shots.some((sh) => sh.index === 1))!.elements.length, 2);
});

test("a room of a HOME only when the room is the place itself", () => {
  for (const w of ["Kitchen at night: a table", "The family kitchen: a table", "Basement: concrete floor", "DANIEL's garage: a workbench", "A small upstairs bedroom: a bed"]) assert.equal(homeRoom(w), true, w);
  for (const w of ["Restaurant kitchen: steel counters, a row of gas burners", "Church basement: folding chairs", "Spaceship kitchen: a steel table", "Hotel bathroom: a tub, a mirror", "Parking garage: pillars", "Laundromat: dryers"]) assert.equal(homeRoom(w), false, w);
  // (a garage with floors, or parked cars in it, is a car park — "Top Floor, Late", 12-19)
  for (const w of ["Garage top floor: concrete floor, a few parked cars, ceiling lights", "Underground garage: concrete pillars", "Garage roof: open sky, painted bays", "Garage: rows of cars, a pay machine"]) assert.equal(homeRoom(w), false, w);
  for (const w of ["DANIEL's garage: a workbench, a car parked inside", "Garage: a workbench, one parked car, a freezer"]) assert.equal(homeRoom(w), true, w);
  process.env.LEAN_GARAGE_PARKING = "off";
  try { assert.equal(homeRoom("Garage top floor: concrete floor, a few parked cars"), true); } finally { delete process.env.LEAN_GARAGE_PARKING; }
});
