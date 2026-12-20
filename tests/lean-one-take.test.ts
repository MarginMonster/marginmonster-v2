/* ONE TAKE (2026-12-20 — the owner: "First let's just try max of 20 get that shit working"; "Let Kling do all of the cuts within
 * the 20 seconds"). A place's shots are ONE Kling call; Kling makes every cut inside it. An acted film is held to 20 seconds.
 * lean-scenes.ts → oneTake; film-length.ts → ACTED_MAX_SECONDS. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { guidePrompt, leanCalls, oneTake } from "../app/lib/lean-scenes.ts";
import { ACTED_MAX_SECONDS, actedTopShots, heldSeconds, heldStops, lengthStops } from "../app/lib/film-length.ts";
import { roomTotal } from "../app/lib/film-rooms.ts";

const PEOPLE = [
  { name: "DANIEL", id: "own-daniel", look: "wearing a trucker cap and a plaid shirt" },
  { name: "MEI", id: "mei", look: "wearing a cream sweater" },
  { name: "GREY", id: "grey", creature: true },
];
const LIGHT = "Gas station: one lit pump island, a silver car, bright white canopy lights, dark empty road behind";
const PUMP_LIGHT = [
  { visual: "Wide: DANIEL stands at the pump with his back to the dark road, holding the nozzle in the car, facing the car. MEI sits in the passenger seat, looking out at him. The station is empty.", caption: "MEI: Hurry up, would you? It's way too quiet.", where: LIGHT },
  { visual: "Wide: far beyond the canopy light, GREY comes out of the dark, shuffling slowly toward the pumps, arms hanging, torn clothes, mouth a small round hole.", where: LIGHT, secs: 3 },
  { visual: "Close on MEI's face through the passenger window, her eyes wide, staring out past the camera at the dark, her hands gripping her seat belt.", where: LIGHT, secs: 3 },
  { visual: "Medium: GREY shuffles slowly into the light toward the pumps, torn clothes dragging, round mouth open. DANIEL is at the pump with his back to GREY, still fueling.", where: LIGHT, secs: 3 },
  { visual: "Close on MEI inside the car, she hits the door lock button with her thumb, then slaps the window hard with her palm, facing DANIEL.", caption: "MEI: Daniel! Behind you!", where: LIGHT },
  { visual: "Medium: DANIEL turns around fast, eyes wide, and drops the nozzle. The lane behind him is empty; he stares into the dark beyond the light, breathing hard.", where: LIGHT, secs: 3 },
  { visual: "Close: DANIEL turns back to the car and GREY is right there at the next pump, inches from him, round mouth open. DANIEL freezes, backed against the car, while MEI screams inside the car behind its closed window.", where: LIGHT, secs: 4 },
];

test("ONE TAKE is on unless switched off", () => {
  assert.equal(oneTake({}), true);
  assert.equal(oneTake({ LEAN_ONE_TAKE: "off" }), false);
});

test("a film in one place is ONE call: every shot, everyone in it, Kling's own timed cuts", () => {
  const prev = process.env.LEAN_ONE_TAKE;
  delete process.env.LEAN_ONE_TAKE;
  try {
    const calls = leanCalls({ scenes: PUMP_LIGHT, people: PEOPLE, genre: "horror", targetSeconds: 20 } as never);
    assert.equal(calls.length, 1, calls.map((c) => `${c.seconds}s`).join(" | "));
    const c = calls[0];
    assert.equal(c.shots.length, PUMP_LIGHT.length);
    assert.ok(c.seconds <= 30 && c.seconds >= 18, `${c.seconds} s`);
    assert.deepEqual(c.elements.map((p) => p.name).sort(), ["DANIEL", "GREY", "MEI"]);
    const text = guidePrompt(c, "horror");
    // (every shot's own words, in order, each timed)
    let at = 0;
    for (const s of ["holding the nozzle in the car", "comes out of the dark", "gripping her seat belt", "shuffles slowly into the light", "hits the door lock button", "drops the nozzle", "right there at the next pump"]) {
      const k = text.indexOf(s, at);
      assert.ok(k > at, `"${s}" in order`);
      at = k;
    }
    assert.ok((text.match(/\d+–\d+ s:/g) || []).length >= PUMP_LIGHT.length, "each shot timed");
    // (nothing rewritten for a first sight: the writer's own words)
    assert.doesNotMatch(text, /Static locked camera, wide, nobody else in the frame/);
  } finally {
    if (prev === undefined) delete process.env.LEAN_ONE_TAKE; else process.env.LEAN_ONE_TAKE = prev;
  }
});

test("…two places are two calls; switched off, the calls are cut as before", () => {
  const prev = process.env.LEAN_ONE_TAKE;
  try {
    delete process.env.LEAN_ONE_TAKE;
    const STORE = "Gas station store: one counter, bright shelves, glass front door";
    const two = [...PUMP_LIGHT.slice(0, 3), { visual: "Wide: MEI runs in through the glass front door of the store, breathing hard.", where: STORE, secs: 3 }];
    assert.equal(leanCalls({ scenes: two, people: PEOPLE, genre: "horror", targetSeconds: 15 } as never).length, 2);
    process.env.LEAN_ONE_TAKE = "off";
    assert.ok(leanCalls({ scenes: PUMP_LIGHT, people: PEOPLE, genre: "horror", targetSeconds: 23 } as never).length > 1);
  } finally {
    if (prev === undefined) delete process.env.LEAN_ONE_TAKE; else process.env.LEAN_ONE_TAKE = prev;
  }
});

test("an acted film is held to 20 seconds: the slider's last stop says 0:20", () => {
  assert.equal(ACTED_MAX_SECONDS, 20);
  const stops = heldStops(lengthStops("acted", { min: 1 }));
  assert.equal(stops[stops.length - 1], actedTopShots());
  assert.equal(heldSeconds(stops[stops.length - 1]), 20);
  assert.ok(stops.every((n, k) => k === 0 || n > stops[k - 1]), "increasing");
  assert.ok(stops.slice(0, -1).every((n) => heldSeconds(n) < 20));
});

test("the page writes an acted film at no more than 20 seconds, and holds its slider there", () => {
  const page = fs.readFileSync(new URL("../app/routes/web.film.tsx", import.meta.url), "utf8");
  assert.match(page, /targetSeconds: Math\.min\(ACTED_MAX_SECONDS, Math\.round\(scenes \* OLD_SHOT_SECONDS\)\)/);
  assert.match(page, /leanShotCount\(Math\.min\(scenes, ACTED_MAX_SECONDS \/ OLD_SHOT_SECONDS\)\)/);
  assert.equal((page.match(/stopsWith\(lenHold\(lengthStops\(/g) || []).length, 2);
  assert.match(page, /const lenHeld = !narrated && !tmpl\?\.lipSyncSinger;/);
});

test("Start says what the slider says: an acted story's total is held to 20 seconds", () => {
  const top = actedTopShots();
  assert.equal(roomTotal({ acted: true, shots: top, held: true }, () => 0)?.seconds, 20);
  assert.equal(roomTotal({ acted: true, shots: top }, () => 0)?.seconds, 23, "unheld (a music video's own length) as before");
});

// ONE TAKE OPENS ON THE BOARD'S PICTURE (12-20, "Pump Seven, Midnight": the empty room drawn for the film had the car away from
// the pump with its door open; the board's picture, the one the maker approved, had it right)
import { leanFilm, type LeanDeps, type LeanFilmIn } from "../app/lib/lean-scenes.server.ts";
const LAUNDRY = "Laundromat: folding table, a row of dryers along the back wall, front glass window, bright buzzing lights";
const LSCENES = [
  { visual: "Wide: MEI and OMAR fold towels at the folding table.", caption: "MEI: Almost done.", where: LAUNDRY, secs: 4 },
  { visual: "Close on MEI's face: she stops folding and listens.", caption: "", where: LAUNDRY, secs: 3 },
  { visual: "Medium: OMAR turns toward the row of dryers, frozen.", caption: "OMAR: Who's there?", where: LAUNDRY, secs: 3 },
];
const boardRun = async (env: Record<string, string>) => {
  const key = leanCalls({ scenes: LSCENES, people: [{ name: "MEI", id: "mei" }, { name: "OMAR", id: "omar" }], genre: "horror", targetSeconds: 10 } as never)[0].placeKey;
  const asked: Array<Record<string, unknown>> = [], logs: string[] = [];
  const saved: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(env)) { saved[k] = process.env[k]; process.env[k] = v; }
  try {
    const d = {
      env: () => ({}), base: () => "https://easymodeapp.com", falEnabled: () => true, isAdminShop: async () => true, kept: async () => undefined, voiceFor: async () => "",
      sizeOf: async () => [1920, 1080], drawPlace: async () => "/renders/lean-place-1.jpg", drawInto: async () => "/renders/drawn-1.jpg",
      lookOutside: async () => true, lookSight: async () => true, lookReveal: async () => true,
      lastFrame: async (clip: string) => `/renders/last-${String(clip).split("/").pop()}.jpg`, frameAt: async (clip: string, s: number) => `/renders/at${s}-${String(clip).split("/").pop()}.jpg`,
      submit: async (_m: string, body: unknown) => { asked.push(body as Record<string, unknown>); return `rid-${asked.length}`; },
      poll: async (_m: string, rid: string) => `https://v3b.fal.media/files/${rid}.mp4`, fetchClip: async (url: string) => `/data/renders/${url.split("/").pop()}`,
      onDisk: () => true, finish: async () => "asset-lean-1", log: (l: string) => { logs.push(l); },
    } as unknown as LeanDeps;
    const film = {
      shopId: "shop-1", jobId: "job-board", topic: "mei and omar fold towels late at night",
      template: { key: "horror", name: "Horror Story", sceneHint: "a dark scene" },
      treatment: { title: "Open Late", scenes: LSCENES, targetSeconds: 10, cast: ["MEI, a woman wearing a cream sweater", "OMAR, a man wearing a grey hoodie"] },
      cast: [{ name: "Mei", faceUrl: "/avatars/mei_0.jpg" }, { name: "Omar", faceUrl: "/avatars/omar_0.jpg" }],
      photoreal: true, engine: "kling3", aspect: "16:9", chosen: "kling4",
      resume: { ckMasters: JSON.stringify({ [key]: { url: "/renders/board-1.jpg", a: "MEI", b: "OMAR", aOnLeft: true } }) }, ckpt: async () => {},
    } as unknown as LeanFilmIn;
    assert.equal(await leanFilm(film, d), "asset-lean-1");
  } finally {
    for (const [k, v] of Object.entries(saved)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
  }
  return { asked, logs };
};
test("a one-take film opens on the board's own picture, which is its place picture too", async () => {
  const { asked, logs } = await boardRun({});
  assert.equal(asked.length, 1, "one call");
  assert.match(String(asked[0].start_image_url), /\/renders\/board-1\.jpg$/);
  assert.match(String((asked[0].image_urls as string[])[0]), /\/renders\/board-1\.jpg$/);
  assert.ok(logs.some((l) => /opens on the board's own picture/.test(l)), logs.join("\n"));
  assert.ok(logs.some((l) => /no empty room drawn/.test(l)), "the empty room is not drawn for nothing");
  assert.ok(!logs.some((l) => /drawn EMPTY/.test(l)), logs.join("\n"));
});
test("…switched off, the empty room as before", async () => {
  const { asked } = await boardRun({ LEAN_BOARD_START: "off" });
  assert.equal(asked.length, 1);
  assert.equal(asked[0].start_image_url, undefined);
  assert.match(String((asked[0].image_urls as string[])[0]), /\/renders\/lean-place-1\.jpg$/);
});

// THE CREATURE IS IN THE PLACE, NOT ITS PHOTO (12-20, "Wrong Floor, Doors Closing": the Bent Woman's hallway shot came out as her
// reference photo's grey studio wall; the WHERE line had cut "a dark hallway outside" to "Elevator")
import { beyondRoom, guidePrompt as gp94 } from "../app/lib/lean-scenes.ts";
const LIFT = "Elevator: steel walls, closed sliding doors, button panel with a close button, a dim ceiling light, a dark hallway outside";
const LIFT_SHOTS = [
  { visual: "Medium: DANIEL and MEI stand side by side in the elevator, both facing the closed doors.", caption: "DANIEL: Sixth floor, finally.", where: LIFT, secs: 4 },
  { visual: "Medium: the elevator doors slide open on a dark hallway. DANIEL and MEI stand frozen inside, facing out.", caption: "MEI: Wait, this isn't our floor.", where: LIFT, secs: 4 },
  { visual: "Wide: THE BENT WOMAN alone at the far end of the dark hallway, standing bent hard to one side. She is still.", caption: "", where: LIFT, secs: 4 },
  { visual: "Wide: the doors slide closing. THE BENT WOMAN lurches forward, fast. DANIEL and MEI scream.", caption: "", where: LIFT, secs: 4 },
];
const LIFT_PEOPLE = [{ name: "DANIEL", id: "own-daniel" }, { name: "MEI", id: "mei" }, { name: "The Bent Woman", id: "crook", creature: true }];
test("what lies beyond the room is read from the place's own words", () => {
  assert.equal(beyondRoom(LIFT), "a dark hallway");
  assert.equal(beyondRoom("Gas station: empty lot at night, two fuel pumps, dark road beyond"), "dark road");
  assert.equal(beyondRoom("Kitchen: a table, a fridge, a window"), "");
  assert.equal(beyondRoom("Living room"), "");
});
test("the take says where the creature really is, and what lies beyond the room", () => {
  const prev = process.env.LEAN_ONE_TAKE; delete process.env.LEAN_ONE_TAKE;
  try {
    const calls = leanCalls({ scenes: LIFT_SHOTS, people: LIFT_PEOPLE, genre: "horror", targetSeconds: 16 } as never);
    assert.equal(calls.length, 1);
    const text = gp94(calls[0], "horror");
    assert.match(text, /Keep the room exactly as in the picture\. Beyond it: a dark hallway\./);
    const lines = text.split("\n");
    const alone = lines.find((l) => /at the far end of the dark hallway/.test(l)) || "";
    assert.match(alone, /is really there in this place, in its light, never in front of a plain studio wall like in its photos\./);
    for (const l of lines.filter((x) => /^\d+–\d+ s:/.test(x) && x !== alone)) assert.doesNotMatch(l, /plain studio wall/, "only the shot of the creature alone: " + l);
    process.env.LEAN_THING_IN_PLACE = "off"; process.env.LEAN_BEYOND = "off";
    const off = gp94(leanCalls({ scenes: LIFT_SHOTS, people: LIFT_PEOPLE, genre: "horror", targetSeconds: 16 } as never)[0], "horror");
    assert.doesNotMatch(off, /plain studio wall|Beyond it:/);
  } finally {
    delete process.env.LEAN_THING_IN_PLACE; delete process.env.LEAN_BEYOND;
    if (prev === undefined) delete process.env.LEAN_ONE_TAKE; else process.env.LEAN_ONE_TAKE = prev;
  }
});
