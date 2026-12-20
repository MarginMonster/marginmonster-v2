// (these tests pin the calls as they were cut before ONE TAKE — lean-scenes.ts → oneTake)
process.env.LEAN_ONE_TAKE ??= "off";
// THE PEOPLE WHO ARE THERE STAY THERE (12-19 — "Top Floor, Late" and "Pump Four": DANIEL and MEI vanished in the creature's own
// take and stood there again in the next — "scene is good but the cast again teleported"; the owner's way: start on their last
// frame and let the words do the rest). A take of the creature alone, in the place where the people were last filmed, starts on
// the people's own frame there; they join it and stay; a still first sight is drawn into that frame.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { guidePrompt, leanCalls, peopleThere, startsOn } from "../app/lib/lean-scenes.ts";
import { leanFilm, type LeanDeps, type LeanFilmIn } from "../app/lib/lean-scenes.server.ts";

const PEOPLE = [
  { name: "DANIEL", id: "own-daniel", look: "wearing a trucker cap and a plaid shirt" },
  { name: "MEI", id: "mei", look: "wearing a green coat" },
  { name: "MOURNING MARY", id: "mary", creature: true },
  { name: "GREY", id: "grey", creature: true },
];
const GARAGE = "Garage top floor: rows of parked cars, concrete pillars, flickering ceiling lights";
const TOP_FLOOR = [
  { visual: "Wide: DANIEL and MEI walk side by side away from the stairwell door toward the camera between parked cars.", caption: "DANIEL: Quiet up here, huh.", where: GARAGE, secs: 4 },
  { visual: "Close on MEI's face, facing left: she stops walking and turns her head toward the parked cars, listening.", caption: "MEI: Wait... is someone crying?", where: GARAGE, secs: 4 },
  { visual: "Wide: MOURNING MARY stands alone at the far end of the row of parked cars, beside the last car, still.", caption: "", where: GARAGE, secs: 3 },
  { visual: "Medium: MEI and DANIEL stand beside the silver car, both facing the far end of the row. MEI grabs DANIEL's arm.", caption: "MEI: Daniel... who's that?", where: GARAGE, secs: 3 },
  { visual: "Medium: DANIEL crouches by the silver car, staring up at the empty far end of the row. MEI grips his shoulder.", caption: "DANIEL: Where'd she go?", where: GARAGE, secs: 3 },
];
const STATION = "Gas station: two pumps, a parked car with a passenger door and window, a dark road, one humming light";
const PUMP = [
  { visual: "Wide: DANIEL stands at a gas pump with his back to the dark road, holding the nozzle. MEI sits in the passenger seat of the parked car, looking at him.", caption: "MEI: Hurry up, yeah?", where: STATION, secs: 4 },
  { visual: "Close on the nozzle in DANIEL's hand, the pump numbers ticking up.", caption: "", where: STATION, secs: 3 },
  { visual: "Wide: GREY alone shuffles out of the dark at the edge of the road beyond the light, dragging one foot.", caption: "", where: STATION, secs: 3 },
  { visual: "Medium: MEI inside the car freezes, her hand on the door lock.", caption: "", where: STATION, secs: 3 },
];
const ofThing = (calls: ReturnType<typeof leanCalls>, name: string) => calls.findIndex((c) => c.shots.length > 0 && c.shots.every((s) => (s.shows || []).includes(name)) && c.elements[0]?.name === name);

test("the creature's still first sight where the people are: they join it, from their own last wide frame, and stay", () => {
  const calls = leanCalls({ scenes: TOP_FLOOR, people: PEOPLE, genre: "horror", targetSeconds: 17 } as never);
  const i = ofThing(calls, "MOURNING-MARY");
  assert.ok(i > 0, "a take of the creature");
  const c = calls[i];
  assert.deepEqual(c.there, { take: 0, at: 4, last: false, names: ["DANIEL", "MEI"] }, "the wide of them, never MEI's close-up");
  assert.deepEqual(c.elements.map((p) => p.name), ["MOURNING-MARY", "DANIEL", "MEI"]);
  assert.deepEqual(c.staying, ["DANIEL", "MEI"]);
  const g = guidePrompt(c, "horror");
  assert.doesNotMatch(g, /nobody else in the frame/i);
  assert.doesNotMatch(g, /\balone\b/i);
  assert.match(g, /@Element2 and @Element3 are still there, exactly where the first picture shows them\./);
  assert.ok(c.shots.every((s) => ["MOURNING-MARY", "DANIEL", "MEI"].every((n) => (s.shows || []).includes(n))));
  // (the next take of DANIEL and MEI carries on from this one — MARY still there, until the shot where she is gone)
  assert.equal(startsOn(calls, i + 1), i);
  const next = { ...calls[i + 1], staying: ["MOURNING-MARY"], elements: [...calls[i + 1].elements, { ...PEOPLE[2], name: "MOURNING-MARY" }] };
  assert.match(guidePrompt(next, "horror"), /still there, in the same spot in the room as in the first picture, until the shot where it is gone\. It is solid and real, lit by the room's own light\./);
});

test("the creature moving in where the people are: they join it from the wide before the insert", () => {
  const calls = leanCalls({ scenes: PUMP, people: PEOPLE, genre: "horror", targetSeconds: 13 } as never);
  const i = ofThing(calls, "GREY");
  assert.ok(i > 0);
  assert.deepEqual(calls[i].there, { take: 0, at: 4, last: false, names: ["DANIEL", "MEI"] });
  assert.match(guidePrompt(calls[i], "horror"), /@Element1 shuffles out of the dark/);
});

test("never when they were filmed elsewhere since, are said to leave, time passes — or the switch is off", () => {
  const away = [TOP_FLOOR[0], { visual: "Wide: DANIEL and MEI step into the stairwell and look down the stairs.", caption: "", where: "Stairwell: concrete steps, a metal rail", secs: 3 }, TOP_FLOOR[2]];
  const a = leanCalls({ scenes: away, people: PEOPLE, genre: "horror", targetSeconds: 10 } as never);
  assert.equal(a[ofThing(a, "MOURNING-MARY")]?.there, undefined, "filmed elsewhere since");
  const gone = [{ ...TOP_FLOOR[0], visual: "Wide: DANIEL and MEI walk out through the stairwell door." }, TOP_FLOOR[2]];
  const b = leanCalls({ scenes: gone, people: PEOPLE, genre: "horror", targetSeconds: 7 } as never);
  assert.equal(b[ofThing(b, "MOURNING-MARY")]?.there, undefined, "said to leave");
  const later = [TOP_FLOOR[0], { ...TOP_FLOOR[2], visual: "Hours later, wide: MOURNING MARY stands alone at the far end of the row, still." }];
  const l = leanCalls({ scenes: later, people: PEOPLE, genre: "horror", targetSeconds: 7 } as never);
  assert.equal(l[ofThing(l, "MOURNING-MARY")]?.there, undefined, "time passes");
  process.env.LEAN_KEEP_THERE = "off";
  try {
    const o = leanCalls({ scenes: TOP_FLOOR, people: PEOPLE, genre: "horror", targetSeconds: 17 } as never);
    const k = ofThing(o, "MOURNING-MARY");
    assert.equal(o[k].there, undefined);
    assert.deepEqual(o[k].elements.map((p) => p.name), ["MOURNING-MARY"]);
    assert.equal(peopleThere(o, k), null);
  } finally { delete process.env.LEAN_KEEP_THERE; }
});

const BASE = "https://easymodeapp.com";
const WHERE = "Laundromat: folding table, a row of dryers along the back wall, front glass window, bright buzzing lights";
function film(scenes: unknown[]): LeanFilmIn {
  return {
    shopId: "shop-1", jobId: "job-there", topic: "mei and omar fold towels late at night; the keeper is at the end of the dryers",
    template: { key: "horror", name: "Horror Story", sceneHint: "a dark scene" },
    treatment: { title: "Open Late", scenes, cast: ["MEI, a woman wearing a cream sweater and blue jeans", "OMAR, a man wearing a grey hoodie and black jeans"] },
    cast: [{ name: "Mei", faceUrl: "/avatars/mei_0.jpg" }, { name: "Omar", faceUrl: "/avatars/omar_0.jpg" }, { name: "The Keeper", faceUrl: "/avatars/keeper_0.jpg", kind: "monster", role: "threat" }],
    photoreal: true, engine: "kling3", aspect: "16:9", chosen: "kling4",
    resume: {}, ckpt: async () => {},
  } as unknown as LeanFilmIn;
}

test("the run: the still first sight starts on the people's own frame with the creature drawn far back into it; the next take carries on", async () => {
  const asked: Array<Record<string, unknown>> = [], into: Array<{ room: string; figure: string; ask: string }> = [], at: number[] = [], logs: string[] = [];
  let n = 0;
  const d = {
    env: () => ({}), base: () => BASE, falEnabled: () => true, isAdminShop: async () => true, kept: async () => undefined, voiceFor: async () => "",
    sizeOf: async () => [1920, 1080],
    drawPlace: async () => "/renders/lean-place-1.jpg",
    drawInto: async (p: { room: string; figure: string; ask: string }) => { into.push(p); return `/renders/drawn-${into.length}.jpg`; },
    lookOutside: async () => true, lookSight: async () => true, lookReveal: async () => true,
    lastFrame: async (clip: string) => `/renders/last-${String(clip).split("/").pop()}.jpg`,
    frameAt: async (clip: string, s: number) => { at.push(s); return `/renders/at${s}-${String(clip).split("/").pop()}.jpg`; },
    submit: async (_m: string, body: unknown) => { asked.push(body as Record<string, unknown>); return `rid-${++n}`; },
    poll: async (_m: string, rid: string) => `https://v3b.fal.media/files/${rid}.mp4`,
    fetchClip: async (url: string) => `/data/renders/${url.split("/").pop()}`,
    onDisk: () => true, finish: async () => "asset-lean-1",
    log: (l: string) => { logs.push(l); },
  } as unknown as LeanDeps;
  const scenes = [
    { visual: "Wide: MEI and OMAR fold towels at the folding table.", caption: "MEI: Almost done.", where: WHERE, secs: 4 },
    { visual: "Close on MEI's face: she stops folding and listens.", caption: "", where: WHERE, secs: 3 },
    { visual: "Wide: THE KEEPER stands alone at the far end of the row of dryers, perfectly still.", caption: "", where: WHERE, secs: 3 },
    { visual: "Medium: MEI and OMAR stand at the folding table, staring at the far end of the row of dryers.", caption: "OMAR: Who is that?", where: WHERE, secs: 3 },
  ];
  assert.equal(await leanFilm(film(scenes), d), "asset-lean-1");
  assert.deepEqual(at, [4], "their own frame: the end of the wide, before MEI's close-up");
  const sight = asked.find((b) => /far end of the row of dryers, perfectly still/.test(String(b.prompt)) && (b.elements as unknown[]).length === 3);
  assert.ok(sight, "the sight carries the creature and both people: " + asked.map((b) => String(b.prompt).slice(0, 80)).join(" | "));
  assert.equal(into.length, 1);
  assert.match(into[0].room, /\/renders\/at4-/, "drawn into their own frame");
  assert.match(into[0].ask, /the same 2 people in the same places and the same poses/);
  assert.match(into[0].ask, /This is the first moment it is seen: it stands perfectly still, half hidden/);
  assert.equal(sight!.start_image_url, `${BASE}/renders/drawn-1.jpg`);
  assert.doesNotMatch(String(sight!.prompt), /nobody else in the frame|\balone\b/i);
  const next = asked.find((b) => /Who is that\?/.test(String(b.prompt)));
  assert.ok(next && /\/renders\/last-/.test(String(next.start_image_url)), "the next take carries on from the sight's own last frame");
  assert.ok(logs.some((l) => /are still here: the take starts on their own frame from scene 1 \(4 s in\)/.test(l)), logs.join("\n"));
});

test("the run: a creature kept in the take before is drawn where the words now put it — and only one of it", async () => {
  const asked: Array<Record<string, unknown>> = [], into: Array<{ room: string }> = [], logs: string[] = [];
  const looked: Array<{ words: string; moved: boolean }> = [];
  let n = 0;
  const d = {
    env: () => ({}), base: () => BASE, falEnabled: () => true, isAdminShop: async () => true, kept: async () => undefined, voiceFor: async () => "",
    sizeOf: async () => [1920, 1080], drawPlace: async () => "/renders/lean-place-1.jpg",
    drawInto: async (p: { room: string }) => { into.push(p); return `/renders/drawn-${into.length}.jpg`; },
    lookOutside: async () => true, lookSight: async () => true, lookReveal: async (_u: string, _s?: string, _b?: string, w?: { words: string; moved: boolean }) => { if (w) looked.push(w); return true; },
    lastFrame: async (clip: string) => `/renders/last-${String(clip).split("/").pop()}.jpg`,
    frameAt: async (clip: string, s: number) => `/renders/at${s}-${String(clip).split("/").pop()}.jpg`,
    submit: async (_m: string, body: unknown) => { asked.push(body as Record<string, unknown>); return `rid-${++n}`; },
    poll: async (_m: string, rid: string) => `https://v3b.fal.media/files/${rid}.mp4`,
    fetchClip: async (url: string) => `/data/renders/${url.split("/").pop()}`,
    onDisk: () => true, finish: async () => "asset-lean-1", log: (l: string) => { logs.push(l); },
  } as unknown as LeanDeps;
  const scenes = [
    { visual: "Wide: MEI and OMAR fold towels at the folding table.", caption: "MEI: Almost done.", where: WHERE, secs: 4 },
    { visual: "Close on MEI's face: she stops folding and listens.", caption: "", where: WHERE, secs: 3 },
    { visual: "Wide: THE KEEPER stands alone at the far end of the row of dryers, perfectly still.", caption: "", where: WHERE, secs: 3 },
    { visual: "Medium: MEI and OMAR stand at the folding table, staring at the far end of the row of dryers.", caption: "OMAR: Who is that?", where: WHERE, secs: 3 },
    { visual: "Wide: suddenly THE KEEPER stands right behind the folding table, close to the lens. MEI and OMAR scream.", caption: "", where: WHERE, secs: 3 },
  ];
  assert.equal(await leanFilm(film(scenes), d), "asset-lean-1");
  assert.equal(into.length, 2, "drawn for the first sight, then where the words put it: " + logs.filter((l) => /drawn|kept/.test(l)).join(" / "));
  assert.match((into[1] as unknown as { ask: string }).ask, /may already show this same character farther away: if so, it is gone from there now — that spot is just empty floor — and it stands only where the words say\. There is only ONE of it/);
  assert.doesNotMatch((into[0] as unknown as { ask: string }).ask, /may already show this same character/);
  for (const a of into) assert.match((a as unknown as { ask: string }).ask, /Add nothing else: no car, door, wall or furniture that is not already in picture 1 — only the figure\./);
  // the check is told where the words put it, and whether it was in the frame before
  assert.equal(looked.length, 2, JSON.stringify(looked));
  assert.equal(looked[0].moved, false);
  assert.equal(looked[1].moved, true);
  assert.match(looked[1].words, /right behind the folding table/);
  const last = asked.find((b) => /right behind the folding table/.test(String(b.prompt)));
  assert.equal(String(last?.start_image_url).replace(/^.*\/renders\//, "/renders/"), "/renders/drawn-2.jpg");
  assert.ok(logs.some((l) => /was kept in the take before: drawn where the words now put it, only one of it/.test(l)), logs.join("\n"));
});

test("the run: the room's sound is asked for once, as soon as the takes are known — before the first take is sent", async () => {
  const order: string[] = [];
  let n = 0;
  const d = {
    env: () => ({}), base: () => BASE, falEnabled: () => true, isAdminShop: async () => true, kept: async () => undefined, voiceFor: async () => "",
    sizeOf: async () => [1920, 1080], drawPlace: async () => "/renders/lean-place-1.jpg",
    drawInto: async () => "/renders/drawn-1.jpg", lookOutside: async () => true, lookSight: async () => true, lookReveal: async () => true,
    lastFrame: async () => "/renders/last-1.jpg", frameAt: async () => "/renders/at-1.jpg",
    warmSound: (calls: ReadonlyArray<{ where: string }>) => { order.push(`warm:${calls.length}:${calls.every((c) => !!c.where)}`); },
    submit: async () => { order.push("submit"); return `rid-${++n}`; },
    poll: async (_m: string, rid: string) => `https://v3b.fal.media/files/${rid}.mp4`,
    fetchClip: async (url: string) => `/data/renders/${url.split("/").pop()}`,
    onDisk: () => true, finish: async () => "asset-lean-1", log: () => {},
  } as unknown as LeanDeps;
  const scenes = [
    { visual: "Wide: MEI and OMAR fold towels at the folding table.", caption: "MEI: Almost done.", where: WHERE, secs: 4 },
    { visual: "Wide: THE KEEPER stands alone at the far end of the row of dryers, perfectly still.", caption: "", where: WHERE, secs: 3 },
  ];
  assert.equal(await leanFilm(film(scenes), d), "asset-lean-1");
  assert.equal(order.filter((x) => x.startsWith("warm:")).length, 1, order.join(" "));
  assert.match(order[0], /^warm:\d+:true$/, "asked for before the first take is sent: " + order.join(" "));
  assert.equal(Number(order[0].split(":")[1]), order.filter((x) => x === "submit").length, "every take's place is asked for");
});

test("the live reveal check is told WHERE the words put the figure and fails anything else added (\"Keys on Concrete\": a car)", () => {
  const src = fs.readFileSync("app/lib/lean-scenes.server.ts", "utf8");
  const live = src.slice(src.indexOf("  lookReveal: async (url, size, before, where) => {"), src.indexOf("  lookOutside: async (url) => {"));
  assert.match(live, /added: picture 2 has a new object that is not in picture 1, besides that one figure — a car, a door, a wall, furniture; light and shadow do not count/);
  // (12-20: "false when it stands far away instead" failed every first sight at the far end — both ways now)
  // (12-20, Level Five (3): "between two parked cars" failed a right drawing — near or far is judged, never the exact spot)
  assert.match(live, /placed: the figure stands as near the camera or as far back as these words put it/);
  assert.match(live, /the exact spot \(which car, which door\) does not matter; false only when it is near where they say far, or far where they say near/);
  assert.doesNotMatch(live, /false when it stands far away instead|or the room itself changed/);
  assert.match(live, /console\.log\(`\[lean\] reveal check /);
  assert.match(live, /in picture 2 it must be gone from that spot — ONE of it in picture 2/);
  assert.match(live, /!j\.ok \|\| j\.same === false \|\| j\.placed === false \|\| j\.added === true \? false/);
});

test("a kept creature: the people who stare at it, freeze or back away turn to face it (\"Keys on Concrete\": backs to her)", async () => {
  const asked: Array<Record<string, unknown>> = [];
  let n = 0;
  const d = {
    env: () => ({}), base: () => BASE, falEnabled: () => true, isAdminShop: async () => true, kept: async () => undefined, voiceFor: async () => "",
    sizeOf: async () => [1920, 1080], drawPlace: async () => "/renders/lean-place-1.jpg",
    drawInto: async () => "/renders/drawn-1.jpg", lookOutside: async () => true, lookSight: async () => true, lookReveal: async () => true,
    lastFrame: async (clip: string) => `/renders/last-${String(clip).split("/").pop()}.jpg`, frameAt: async () => "/renders/at-1.jpg",
    submit: async (_m: string, body: unknown) => { asked.push(body as Record<string, unknown>); return `rid-${++n}`; },
    poll: async (_m: string, rid: string) => `https://v3b.fal.media/files/${rid}.mp4`,
    fetchClip: async (url: string) => `/data/renders/${url.split("/").pop()}`,
    onDisk: () => true, finish: async () => "asset-lean-1", log: () => {},
  } as unknown as LeanDeps;
  const scenes = [
    { visual: "Wide: MEI and OMAR fold towels at the folding table.", caption: "MEI: Almost done.", where: WHERE, secs: 4 },
    { visual: "Close on MEI's face: she stops folding and listens.", caption: "", where: WHERE, secs: 3 },
    { visual: "Wide: THE KEEPER stands alone at the far end of the row of dryers, perfectly still.", caption: "", where: WHERE, secs: 3 },
    { visual: "Medium: MEI and OMAR stand frozen at the folding table, facing the far end of the row of dryers. MEI backs up a step.", caption: "OMAR: Who is that?", where: WHERE, secs: 3 },
  ];
  assert.equal(await leanFilm(film(scenes), d), "asset-lean-1");
  const react = asked.find((b) => /stand frozen at the folding table/.test(String(b.prompt)));
  assert.ok(react, asked.map((b) => String(b.prompt).slice(0, 80)).join(" | "));
  assert.match(String(react!.prompt), /is still there, in the same spot in the room as in the first picture\. It is solid and real, lit by the room's own light\. Whoever stares at it, freezes or backs away turns to face it where it stands\./);
  // never on the take where the PEOPLE are the ones kept (the first sight)
  for (const b of asked) if (!/stand frozen/.test(String(b.prompt))) assert.doesNotMatch(String(b.prompt), /turns to face/);
});

// THEY TURN TO SEE IT (12-20, "Level Five, Row Ten"): a shot that shows the creature with people, where someone screams and
// nobody looks at anything, says who turns — a scream at the lens with the creature behind them was his old complaint.
test("THEY TURN TO SEE IT: a scream in a shot that shows the creature turns the screamer to it", async () => {
  const { leanCalls, guidePrompt } = await import("../app/lib/lean-scenes.ts");
  const where = "Parking garage top floor: concrete floor, a row of parked cars, a gray car";
  const people = [
    { name: "DANIEL", id: "own-daniel", look: "a heavyset bearded man in a trucker cap" },
    { name: "MEI", id: "mei" },
    { name: "MOURNING MARY", id: "mary", creature: true },
  ];
  const textOf = (visual: string) => leanCalls({ scenes: [
    { where, beat: "two", secs: 5, visual: "Wide: DANIEL and MEI walk side by side toward one gray car.", caption: "MEI: That light's getting worse." },
    { where, beat: "hold", secs: 4, visual },
  ] as never, people: people as never, genre: "horror", targetSeconds: 9 }).map((c) => guidePrompt(c, "horror")).join("\n");
  const scream = textOf("Wide from the front: DANIEL crouches by the gray car's tire, MEI beside him. MOURNING MARY suddenly stands right behind them, an arm's length away. MEI screams and clutches DANIEL.");
  assert.match(scream, /Whoever screams, freezes or backs away turns to face @Element\d\./);
  // (someone already looks at it: the writer's words carry it, nothing added)
  assert.doesNotMatch(textOf("Medium: MEI turns and stares at MOURNING MARY, then screams."), /Whoever screams/);
  // (the creature alone, or nobody reacting: nothing added)
  assert.doesNotMatch(textOf("Wide: MOURNING MARY stands alone at the far end of the row, head bowed."), /Whoever screams/);
  assert.doesNotMatch(textOf("Wide: MOURNING MARY stands behind DANIEL and MEI, who keep walking, unaware."), /Whoever screams/);
  // (the noun "face" is not a look)
  assert.match(textOf("Wide: MOURNING MARY looms behind DANIEL and MEI, hair over her face. MEI freezes."), /Whoever screams, freezes or backs away turns to face @Element\d\./);
  // (the way back)
  process.env.LEAN_FACE_IT = "off";
  try { assert.doesNotMatch(textOf("Wide from the front: MOURNING MARY suddenly stands right behind them. MEI screams."), /Whoever screams/); }
  finally { delete process.env.LEAN_FACE_IT; }
});

// A CREATURE KEEPS ITS SPOT IN THE ROOM (12-20, "The one Mary was a cardboard cutout") and THE PRO DRAWS IT (the first sight
// failed 3 of 3 on nano-banana: Mary swapped in for MEI twice, set beside them once).
test("a kept creature keeps its spot in the room, solid; the drawing asks nano-banana-pro first", async () => {
  const fs2 = await import("node:fs");
  const gen = fs2.readFileSync("app/lib/image-generation.server.ts", "utf8");
  const body = gen.slice(gen.indexOf("export async function renderFigureInto"), gen.indexOf("export async function renderTwoPanelShotReverse"));
  const pro = body.indexOf('repRun("google/nano-banana-pro", { ...input, resolution: "2K" }, 180_000)');
  const plain = body.indexOf('if (!url) url = await repRun("google/nano-banana", input)');
  assert.ok(pro > 0 && plain > pro, "pro first, nano-banana only when pro does not come");
  assert.match(body, /process\.env\.LEAN_DRAW_PRO !== "off"/);
  const lean = fs2.readFileSync("app/lib/lean-scenes.ts", "utf8");
  assert.match(lean, /const roomSpot = process\.env\.LEAN_THING_ROOM_SPOT !== "off" && tags\.every\(\(x\) => x\.p\.creature\)/);
});

// THE WORDS FIT THE PICTURE (12-20, the owner on "Level Five, Row Ten (3)": "There was a car that appear beside them out of thin
// air"): the take went on from a frame where nothing stood beside them, and its first shot said "stand frozen beside the gray car".
test("THE WORDS FIT THE PICTURE: only safe changes are applied to a shot", async () => {
  const { applyFitChanges } = await import("../app/lib/lean-scenes.ts");
  const shot = 'Medium: @Element1 and @Element2 stand frozen beside the gray car, staring down the row. @Element1 says to @Element2 (shaky, low): "Just get in the car. Slow."';
  const ok = applyFitChanges(shot, [{ from: "stand frozen beside the gray car", to: "stand frozen where they are" }]);
  assert.equal(ok.applied.length, 1);
  assert.match(ok.text, /@Element1 and @Element2 stand frozen where they are, staring down the row\./);
  assert.match(ok.text, /"Just get in the car\. Slow\."/, "the spoken line untouched");
  // never inside a spoken line, never words found twice, never a new name, never a new quote, never words not in the shot
  assert.equal(applyFitChanges(shot, [{ from: "get in the car", to: "run" }]).applied.length, 0);
  assert.equal(applyFitChanges("A car. A car.", [{ from: "A car", to: "A van" }]).applied.length, 0);
  assert.equal(applyFitChanges(shot, [{ from: "beside the gray car", to: "beside @Element3" }]).applied.length, 0);
  assert.equal(applyFitChanges(shot, [{ from: "staring down the row", to: 'saying "hi"' }]).applied.length, 0);
  assert.equal(applyFitChanges(shot, [{ from: "not in the shot", to: "x" }]).applied.length, 0);
  assert.equal(applyFitChanges(shot, null).text, shot);
  assert.equal(applyFitChanges(shot, [{ from: 5, to: "x" }] as never).applied.length, 0);
  // (at most three)
  const many = applyFitChanges("a b c d e", [{ from: "a", to: "A" }, { from: "b", to: "B" }, { from: "c", to: "C" }, { from: "d", to: "D" }]);
  assert.equal(many.text, "A B C d e");
});

test("THE WORDS FIT THE PICTURE: a take that goes on from a real frame is checked against it; the first take never is", async () => {
  const asked: Array<Record<string, unknown>> = [];
  const looks: Array<{ url: string; words: string; who: Record<string, string> }> = [];
  const logs: string[] = [];
  let n = 0;
  const d = {
    env: () => ({}), base: () => BASE, falEnabled: () => true, isAdminShop: async () => true, kept: async () => undefined, voiceFor: async () => "",
    sizeOf: async () => [1920, 1080], drawPlace: async () => "/renders/lean-place-1.jpg",
    drawInto: async () => "/renders/drawn-1.jpg", lookOutside: async () => true, lookSight: async () => true, lookReveal: async () => true,
    fitToStart: async (url: string, words: string, who: Record<string, string>) => { looks.push({ url, words, who }); return /stand frozen at the folding table/.test(words) ? [{ from: "stand frozen at the folding table", to: "stand frozen where they are" }] : []; },
    lastFrame: async (clip: string) => `/renders/last-${String(clip).split("/").pop()}.jpg`, frameAt: async () => "/renders/at-1.jpg",
    submit: async (_m: string, body: unknown) => { asked.push(body as Record<string, unknown>); return `rid-${++n}`; },
    poll: async (_m: string, rid: string) => `https://v3b.fal.media/files/${rid}.mp4`,
    fetchClip: async (url: string) => `/data/renders/${url.split("/").pop()}`,
    onDisk: () => true, finish: async () => "asset-lean-1", log: (s: string) => logs.push(s),
  } as unknown as LeanDeps;
  const scenes = [
    { visual: "Wide: MEI and OMAR fold towels at the folding table.", caption: "MEI: Almost done.", where: WHERE, secs: 4 },
    { visual: "Close on MEI's face: she stops folding and listens.", caption: "", where: WHERE, secs: 3 },
    { visual: "Wide: THE KEEPER stands alone at the far end of the row of dryers, perfectly still.", caption: "", where: WHERE, secs: 3 },
    { visual: "Medium: MEI and OMAR stand frozen at the folding table, facing the far end of the row of dryers. MEI backs up a step.", caption: "OMAR: Who is that?", where: WHERE, secs: 3 },
  ];
  assert.equal(await leanFilm(film(scenes), d), "asset-lean-1");
  assert.ok(looks.length >= 1, "a carried take was looked at");
  for (const l of looks) {
    assert.doesNotMatch(l.url, /lean-place-1/, "only a real frame filmed before, never the empty room");
    assert.ok(Object.keys(l.who).every((k) => /^@Element\d+$/.test(k)) && Object.values(l.who).some((v) => /^mei$/i.test(v)));
  }
  assert.ok(!looks.some((l) => /fold towels at the folding table/.test(l.words)), "the first take starts on no frame: never looked at");
  const react = asked.find((b) => /stand frozen/.test(String(b.prompt)));
  assert.ok(react);
  assert.match(String(react!.prompt), /stand frozen where they are, facing the far end of the row of dryers/);
  assert.doesNotMatch(String(react!.prompt), /stand frozen at the folding table/);
  assert.ok(logs.some((l) => /its first shot fitted to the frame it starts on: "stand frozen at the folding table" → "stand frozen where they are"/.test(l)), logs.join("\n"));
  // (the way back)
  process.env.LEAN_FIT_START = "off";
  try {
    looks.length = 0; asked.length = 0;
    assert.equal(await leanFilm(film(scenes), d), "asset-lean-1");
    assert.equal(looks.length, 0);
  } finally { delete process.env.LEAN_FIT_START; }
});

test("the live look at the frame a take goes on from", () => {
  const src = fs.readFileSync("app/lib/lean-scenes.server.ts", "utf8");
  const live = src.slice(src.indexOf("  fitToStart: async (url, words, who) => {"), src.indexOf("  lookOutside: async (url) => {"));
  assert.match(live, /that is NOT next to them in picture 1/);
  assert.match(live, /Change nothing else: not what anyone does, not a spoken line, not the camera words, not a name or an @Element tag/);
  assert.match(live, /model: "claude-sonnet-4-6"/);
});

// THE DROP IS A REAL DROP (12-20: "he is dropping his keys from like two inches off of the ground")
test("THE DROP IS A REAL DROP: a thing a standing person drops falls all the way to the floor", async () => {
  const { leanCalls, guidePrompt } = await import("../app/lib/lean-scenes.ts");
  const people = [{ name: "DANIEL", id: "own-daniel", look: "a heavyset bearded man in a trucker cap" }, { name: "MEI", id: "mei" }];
  const textOf = (visual: string) => leanCalls({ scenes: [{ where: "Parking garage top floor: concrete floor, a row of parked cars", beat: "hold", secs: 3, visual }] as never, people: people as never, genre: "horror", targetSeconds: 3 }).map((c) => guidePrompt(c, "horror")).join("\n");
  assert.match(textOf("Close on DANIEL's hand shaking. The car keys slip out of his fingers and fall onto the concrete floor beside the gray car's tire."), /The camera shows the leg from the hip down to the floor: the hand hangs at hip height, and it falls from there all the way down to the floor\./);
  assert.doesNotMatch(textOf("DANIEL crouches, reaching for the keys on the floor; they slip from his fingers."), /all the way down/);
  assert.doesNotMatch(textOf("Wide: DANIEL and MEI walk side by side toward the gray car."), /all the way down/);
  process.env.LEAN_REAL_DROP = "off";
  try { assert.doesNotMatch(textOf("Close on DANIEL's hand. The keys fall to the floor."), /all the way down/); }
  finally { delete process.env.LEAN_REAL_DROP; }
});


// STILL THERE, JUST NOT IN THE SHOT BEFORE (12-20, "Pump Light Hours": the last take began from the empty station because the
// take before it showed DANIEL alone, and Kling stood MEI at the store's glass door)
const LIGHT = "Gas station: one lit pump island, a silver car, bright white canopy lights, dark empty road behind";
const PUMP_LIGHT = [
  { visual: "Wide: DANIEL stands at the pump with his back to the dark road, holding the nozzle in the car, facing the car. MEI sits in the passenger seat, looking out at him. The station is empty.", caption: "MEI: Hurry up, would you? It's way too quiet.", where: LIGHT },
  { visual: "Wide: GREY stands alone beside a dark metal post at the edge of the dark beyond the canopy light, arms hanging, torn clothes, ashen grey skin, mouth a small round hole, facing the pumps.", where: LIGHT, secs: 3 },
  { visual: "Close on MEI's face through the passenger window, her eyes wide, staring out past the camera at the dark, her hands gripping her seat belt.", where: LIGHT, secs: 3 },
  { visual: "Medium: GREY shuffles slowly into the light toward the pumps, torn clothes dragging, round mouth open. DANIEL is at the pump with his back to GREY, still fueling.", where: LIGHT, secs: 3 },
  { visual: "Close on MEI inside the car, she hits the door lock button with her thumb, then slaps the window hard with her palm, facing DANIEL.", caption: "MEI: Daniel! Behind you!", where: LIGHT },
  { visual: "Medium: DANIEL turns around fast, eyes wide, and drops the nozzle. Behind him is only the dark edge of the canopy light, and he looks up at it, gasping.", where: LIGHT, secs: 3 },
  { visual: "Close: suddenly GREY is at the next pump, inches from DANIEL, round mouth open, grey face still. DANIEL freezes backed against the car, MEI screams behind the glass.", where: LIGHT, secs: 4 },
];
test("STILL THERE, JUST NOT IN THE SHOT BEFORE: the close of all three goes on from the last frame of all three", () => {
  const calls = leanCalls({ scenes: PUMP_LIGHT, people: PEOPLE, genre: "horror", targetSeconds: 23 } as never);
  const last = calls.length - 1;
  const all = calls.findIndex((c) => /shuffles slowly into the light/.test(String(c.shots[0]?.plain || "")));
  assert.ok(all > 0 && all < last - 1, calls.map((c) => String(c.shots[0]?.plain || "").slice(0, 40)).join(" | "));
  assert.deepEqual([...(calls[last - 1].shots[calls[last - 1].shots.length - 1].shows || [])], ["DANIEL"], "the take just before ends on DANIEL alone");
  assert.equal(startsOn(calls, last), all);
  // (the way back)
  assert.equal(startsOn(calls, last, { ...process.env, LEAN_CARRY_PAST_FEW: "off" }), -1);
});
test("…never when time passes, or someone leaves or goes somewhere, in the take looked past", () => {
  const swap = (k: number, visual: string) => PUMP_LIGHT.map((s, n) => (n === k ? { ...s, visual } : s));
  for (const v of [
    "Medium: Hours later, DANIEL turns around fast, eyes wide, and drops the nozzle.",
    "Medium: DANIEL turns around fast, eyes wide, and walks away from the pump.",
    "Medium: DANIEL turns around fast and heads toward the store, eyes wide.",
  ]) {
    const calls = leanCalls({ scenes: swap(5, v), people: PEOPLE, genre: "horror", targetSeconds: 23 } as never);
    assert.equal(startsOn(calls, calls.length - 1), -1, v);
  }
});
test("the live look at the frame a take goes on from also says WHERE someone is when the words leave it unclear", () => {
  const src = fs.readFileSync("app/lib/lean-scenes.server.ts", "utf8");
  const live = src.slice(src.indexOf("  fitToStart: async (url, words, who) => {"), src.indexOf("  lookOutside: async (url) => {"));
  assert.match(live, /Also find words that leave unclear WHERE a person is/);
  assert.match(live, /"screams behind the glass" when picture 1 shows her sitting inside the car becomes "screams inside the car, behind its window"/);
  assert.match(live, /only where someone IS, never where they go during the shot/);
});
