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
