/* ONE TAKE (2026-12-20 — the owner: "First let's just try max of 20 get that shit working"; "Let Kling do all of the cuts within
 * the 20 seconds"). A place's shots are ONE Kling call; Kling makes every cut inside it. An acted film is held to 20 seconds.
 * lean-scenes.ts → oneTake; film-length.ts → ACTED_MAX_SECONDS. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { chainOn, chainParts, closeFraming, guidePrompt, leanCalls, oneTake, startsOn } from "../app/lib/lean-scenes.ts";
import { ACTED_CALL_MAX_SECONDS, ACTED_CLIP_SECONDS, ACTED_MAX_SECONDS, actedTakes, actedTopShots, heldSeconds, heldShotsFor, heldStops, lengthStops, oneTakeMinutes } from "../app/lib/film-length.ts";
import { ambienceMixArgs } from "../app/lib/lean-ambience.ts";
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

test("ONE MINUTE IN TAKES: the slider stops at 0:20, 0:40 and 1:00 — whole takes — under one take, its own seconds", () => {
  assert.equal(ACTED_CLIP_SECONDS, 20);
  assert.equal(ACTED_MAX_SECONDS, 60);
  const stops = heldStops(lengthStops("acted", { min: 1 }));
  assert.deepEqual(stops, [1, 2, 3, 4, 7, 11]);
  assert.equal(stops[stops.length - 1], actedTopShots());
  assert.deepEqual(stops.map((n) => heldSeconds(n)), [6, 12, 17, 20, 40, 60]);
  assert.deepEqual(heldStops(lengthStops("acted", { min: 2 })), [2, 3, 4, 7, 11], "horror's floor");
  // (a written script stands at its own stop — 60 s is 1:00, an old 0:23 script 0:20)
  assert.deepEqual([17, 20, 23, 40, 41, 60, 64].map((x) => heldShotsFor(x, 1)), [3, 4, 4, 7, 7, 11, 11]);
  // (a take at a time: about seven minutes each, one after another, three to finish)
  assert.deepEqual([20, 23, 40, 60].map((x) => actedTakes(x)), [1, 1, 2, 3]);
  assert.deepEqual(oneTakeMinutes(20), [8, 12]);
  assert.deepEqual(oneTakeMinutes(60), [22, 26]);
});

test("the page writes an acted film to whole takes — 0:20 exactly as before — and holds its slider there", () => {
  const page = fs.readFileSync(new URL("../app/routes/web.film.tsx", import.meta.url), "utf8");
  assert.ok(page.includes("const heldTo = Math.max(ACTED_CLIP_SECONDS, heldSeconds(scenes));"));
  assert.match(page, /targetSeconds: Math\.min\(heldTo, Math\.round\(scenes \* OLD_SHOT_SECONDS\)\)/);
  assert.match(page, /leanShotCount\(Math\.min\(scenes, heldTo \/ OLD_SHOT_SECONDS\)\)/);
  // (0:20 — four shots on the slider — is asked for exactly as before: 20 s, written as 3.45 old shots)
  assert.equal(Math.max(ACTED_CLIP_SECONDS, heldSeconds(4)), 20);
  assert.equal(Math.max(ACTED_CLIP_SECONDS, heldSeconds(11)), 60);
  assert.ok(page.includes("if (tr && !narrated && !tmpl?.lipSyncSinger && asked > 0) return heldShotsFor(asked, tmpl?.minScenes);"), "a written script at its own stop");
  assert.equal((page.match(/stopsWith\(lenHold\(lengthStops\(/g) || []).length, 3); // (12-23: and where a full story opens at half a minute)
  assert.match(page, /const lenHeld = !narrated && !tmpl\?\.lipSyncSinger;/);
});

test("Start says what the slider says: an acted story's total is whole takes", () => {
  assert.equal(roomTotal({ acted: true, shots: 4, held: true }, () => 0)?.seconds, 20);
  assert.equal(roomTotal({ acted: true, shots: 4 }, () => 0)?.seconds, 23, "unheld (a music video's own length) as before");
  assert.equal(roomTotal({ acted: true, shots: actedTopShots(), held: true }, () => 0)?.seconds, 60);
  // (the price function is handed the seconds it runs: 1:00 is priced as 60 s, not eleven old shots' 64)
  let got = 0;
  roomTotal({ acted: true, shots: actedTopShots(), held: true }, ((n: number, secs?: number) => { got = Number(secs); return 600; }) as never);
  assert.equal(got, 60);
});

// ONE MINUTE IN TAKES (12-20 — the owner, after the three one-take films he called "bangers": "we wire it in so that 1 minute
// works but it's 3 20 second Kling clips"). lean-scenes.ts → chainOn, chainParts.
const withEnv = (env: Record<string, string | undefined>, fn: () => void) => {
  const keep: Record<string, string | undefined> = {};
  for (const k of Object.keys(env)) { keep[k] = process.env[k]; if (env[k] === undefined) delete process.env[k]; else process.env[k] = env[k]; }
  try { fn(); } finally { for (const k of Object.keys(keep)) { if (keep[k] === undefined) delete process.env[k]; else process.env[k] = keep[k]; } }
};

test("a film of one take (0:20, an old 0:23) is ONE call, exactly as before; only a longer one is cut into takes", () => {
  withEnv({ LEAN_ONE_TAKE: undefined, LEAN_CHAIN: undefined }, () => {
    assert.equal(chainOn(20), false);
    assert.equal(chainOn(23), false);
    assert.equal(chainOn(ACTED_CALL_MAX_SECONDS), false);
    assert.equal(chainOn(40), true);
    assert.equal(chainOn(60), true);
    assert.equal(chainOn(60, { LEAN_CHAIN: "off" }), false);
    assert.equal(chainOn(60, { LEAN_ONE_TAKE: "off" }), false);
    assert.equal(leanCalls({ scenes: PUMP_LIGHT, people: PEOPLE, genre: "horror", targetSeconds: 20 } as never).length, 1);
    assert.equal(leanCalls({ scenes: PUMP_LIGHT, people: PEOPLE, genre: "horror", targetSeconds: 23 } as never).length, 1);
  });
});

test("a minute in one place is three takes of about 20 s, each going on from the last frame of the one before", () => {
  withEnv({ LEAN_ONE_TAKE: undefined, LEAN_CHAIN: undefined }, () => {
    const CAR = "Inside a parked silver car at night: two front seats, the dashboard glowing, the gas station canopy light outside";
    const MIN = Array.from({ length: 18 }, (_, i) => ({
      visual: i % 2 ? "Medium: DANIEL and MEI sit side by side in the front seats, talking low, glancing out at the dark." : "Wide: DANIEL and MEI sit in the front seats of the parked car under the canopy light, the dark road behind.",
      ...(i % 3 === 0 ? { caption: i % 2 ? "MEI: Did you hear that?" : "DANIEL: It's nothing. Probably a cat." } : {}),
      where: CAR, secs: i % 2 ? 4 : 3,
    }));
    const calls = leanCalls({ scenes: MIN, people: PEOPLE, genre: "horror", targetSeconds: 60 } as never);
    const said = calls.map((c) => `${c.seconds}s/${c.shots.length}`).join(" | ");
    assert.equal(calls.length, 3, said);
    assert.ok(calls.every((c) => c.seconds <= ACTED_CALL_MAX_SECONDS && c.seconds >= 14), said);
    assert.equal(calls.reduce((a, c) => a + c.shots.length, 0), MIN.length, "every shot filmed once");
    assert.deepEqual(calls.map((c) => [c.scene, c.part]), [[0, 0], [0, 1], [0, 2]]);
    assert.equal(startsOn(calls, 1), 0, "take 2 starts on take 1's last frame");
    assert.equal(startsOn(calls, 2), 1, "take 3 starts on take 2's last frame");
  });
});

test("chainParts: the fewest takes that fit, cut where the next can start on the frame before, as even as the shots allow", () => {
  // six 4 s shots, a 24 s cap: one take
  assert.deepEqual(chainParts([4, 4, 4, 4, 4, 4], [0, 0, 0, 0, 0, 0], 24), [[0, 1, 2, 3, 4, 5]]);
  // twelve 4 s shots (48 s): two even takes, cut in the middle when every cut is clean
  assert.deepEqual(chainParts(Array(12).fill(4), Array(12).fill(0), 24), [[0, 1, 2, 3, 4, 5], [6, 7, 8, 9, 10, 11]]);
  // …but never right before a shot it cannot carry into: the cut moves over (ten 4 s shots, 40 s: 20 + 20, or 16 + 24)
  const seam = Array(10).fill(0); seam[5] = 12;
  const parts = chainParts(Array(10).fill(4), seam, 24);
  assert.equal(parts.length, 2);
  assert.notEqual(parts[1][0], 5);
  // …and when the fewest takes leave no room to move it (48 s in two 24 s takes), one take more
  const tight = Array(12).fill(0); tight[6] = 12;
  const three = chainParts(Array(12).fill(4), tight, 24);
  assert.ok(three.every((p) => p[0] !== 6), JSON.stringify(three));
  // (the tripled pump scene: every shot filmed once, no take over the cap)
  const MIN = [...PUMP_LIGHT, ...PUMP_LIGHT, ...PUMP_LIGHT];
  withEnv({ LEAN_ONE_TAKE: undefined, LEAN_CHAIN: undefined }, () => {
    const calls = leanCalls({ scenes: MIN, people: PEOPLE, genre: "horror", targetSeconds: 60 } as never);
    assert.equal(calls.reduce((a, c) => a + c.shots.length, 0), MIN.length);
    assert.ok(calls.every((c) => c.seconds <= ACTED_CALL_MAX_SECONDS), calls.map((c) => c.seconds).join(" | "));
  });
  // (no take over the cap, none under Kling's 3 seconds)
  const odd = chainParts([3, 5, 2, 6, 4, 3, 5, 2, 6, 4, 3, 5, 2, 6, 4], Array(15).fill(0), 24);
  assert.ok(odd.every((p) => { const t = p.reduce((a, i) => a + [3, 5, 2, 6, 4, 3, 5, 2, 6, 4, 3, 5, 2, 6, 4][i], 0); return t <= 24 && t >= 3; }));
  assert.equal(odd.flat().length, 15);
});

test("a take of a long film may open on a close of a hand, going on from the frame before — never end on one", () => {
  withEnv({ LEAN_ONE_TAKE: undefined, LEAN_CHAIN: undefined }, () => {
    const ROOM = "Motel room: two beds, one lamp, front door with a chain lock, bathroom door in the back corner";
    const both = (v: string, secs = 4) => ({ visual: v, where: ROOM, secs });
    const MIN = [
      ...Array.from({ length: 6 }, () => both("Medium: DANIEL and MEI sit on the bed, listening to the wall.")),
      ...Array.from({ length: 5 }, () => both("Wide: DANIEL and MEI back away from the bathroom door toward the front door.")),
      both("Close on DANIEL's hand yanking the chain on the front door. The chain stays tight.", 3),
      ...Array.from({ length: 5 }, () => both("Medium: DANIEL and MEI pound on the front door, looking back over their shoulders.")),
    ];
    const calls = leanCalls({ scenes: MIN, people: PEOPLE, genre: "horror", targetSeconds: 60 } as never);
    const k = calls.findIndex((c) => /yanking the chain/.test(String(c.shots[0]?.plain || "")));
    if (k > 0) assert.equal(startsOn(calls, k), k - 1, "it goes on from the frame of the two of them before it");
    for (let i = 1; i < calls.length; i++) assert.doesNotMatch(String(calls[i - 1].shots[calls[i - 1].shots.length - 1]?.plain || ""), /yanking the chain/, "no take ends on the hand");
  });
});

test("a take that goes on from the one before is joined with a dissolve, its room sound running on; a film of one take is cut as before", () => {
  const src = fs.readFileSync(new URL("../app/lib/lean-scenes.server.ts", import.meta.url), "utf8");
  // (12-20, Room Nine: …but a take that opens on a CLOSE is cut straight — Kling leaves its start frame at once, and the dissolve
  //  ghosted the last face over the close-up; its room sound still runs on)
  assert.ok(src.includes("const hard = new Set(clips.map((_, i) => i).filter((i) => i > 0 && (!f.continues?.[i] || opensClose(i))));"));
  assert.ok(src.includes(`const opensClose = (i: number): boolean => process.env.LEAN_CLOSE_DISSOLVE !== "on" && closeFraming(`));
  assert.ok(src.includes("const continues = calls.map((c, i) => chainedFilm && i > 0 && c.carriedFrom === i - 1 && calls[i - 1].placeKey === c.placeKey);"));
  assert.ok(src.includes("c.carriedFrom = prev;"), "the carry marks the take");
  assert.ok(src.includes("if (had.from !== undefined && c.carriedFrom === undefined) c.carriedFrom = had.from;"), "…and a restart keeps it");
  const on = ambienceMixArgs({ clip: "a.mp4", bed: "b.wav", seconds: 20, gainDb: -6, out: "c.mp4" }).join(" ");
  const off = ambienceMixArgs({ clip: "a.mp4", bed: "b.wav", seconds: 20, gainDb: -6, out: "c.mp4", fadeIn: false }).join(" ");
  assert.match(on, /afade=t=in:d=0\.5/);
  assert.doesNotMatch(off, /afade=t=in/);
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
    // (12-20, Room Nine: the far end of a DARK hallway is dark — "in the dark", never "in its light")
    assert.match(alone, /is really there in this place, in the dark: only a little light from the room reaches @Element\d, and behind @Element\d is black — never in front of a plain studio wall like in its photos\./);
    for (const l of lines.filter((x) => /^\d+–\d+ s:/.test(x) && x !== alone)) assert.doesNotMatch(l, /plain studio wall/, "only the shot of the creature alone: " + l);
    process.env.LEAN_THING_IN_PLACE = "off"; process.env.LEAN_BEYOND = "off";
    const off = gp94(leanCalls({ scenes: LIFT_SHOTS, people: LIFT_PEOPLE, genre: "horror", targetSeconds: 16 } as never)[0], "horror");
    assert.doesNotMatch(off, /plain studio wall|Beyond it:/);
  } finally {
    delete process.env.LEAN_THING_IN_PLACE; delete process.env.LEAN_BEYOND;
    if (prev === undefined) delete process.env.LEAN_ONE_TAKE; else process.env.LEAN_ONE_TAKE = prev;
  }
});

test("ROOM NINE (12-20): a take never goes on from a close of a face — Kling built a new room from MEI's face; take 2 is shown the room's own picture (LEAN_CLOSE_CARRY=on: as before)", () => {
  const J = JSON.parse(fs.readFileSync(new URL("./fixtures/room-nine-script.json", import.meta.url), "utf8"));
  assert.ok(closeFraming("Close on MEI's face, eyes wide.") && closeFraming("Extreme close-up of the chain lock.") && !closeFraming("Medium: DANIEL turns toward MEI."));
  withEnv({ LEAN_ONE_TAKE: undefined, LEAN_CHAIN: undefined, LEAN_CLOSE_CARRY: undefined }, () => {
    const calls = leanCalls({ scenes: J.scenes, people: J.people, genre: "horror", targetSeconds: 60 } as never);
    assert.equal(calls.length, 3);
    for (let i = 1; i < calls.length; i++) {
      const k = startsOn(calls, i);
      if (k < 0) continue;
      const last = String(calls[k].shots[calls[k].shots.length - 1]?.plain || "");
      assert.ok(!closeFraming(last) || closeFraming(calls[i].shots[0]?.plain), `take ${i + 1} goes on from a close: ${last.slice(0, 80)}`);
    }
    assert.equal(startsOn(calls, 1), -1, "take 2 is shown the room's own picture, never MEI's face");
    assert.equal(startsOn(calls, 2), 1, "take 3 still goes on from take 2's medium at the door");
  });
  withEnv({ LEAN_ONE_TAKE: undefined, LEAN_CHAIN: undefined, LEAN_CLOSE_CARRY: "on" }, () => {
    const calls = leanCalls({ scenes: J.scenes, people: J.people, genre: "horror", targetSeconds: 60 } as never);
    assert.equal(startsOn(calls, 1), 0, "as before: from the face");
  });
});

// ROOM NINE, THIN WALLS (12-20): the same room in every take; a creature alone in the dark is shown in the dark; a call through
// the wall is said to no one here; knuckles are their owner's; a close of a bare wall is filmed wider.
import { EMPTY_THE_BOARD, bareClose, calledUnseen, darkPlaceSaid, widenBareClose } from "../app/lib/lean-scenes.ts";
const MOTEL = "Motel room: two beds with floral bedspreads, a lamp between them, a bathroom door in the back corner";
const MLINES = ["MEI: Long drive.", "", "OMAR: You hear that?", "", "MEI: It is the pipes.", "", "OMAR: Hey. You okay in there?", "", "MEI: Come sit down.", "", "OMAR: Fine.", ""];
const MSCENES = MLINES.map((c, i) => ({ visual: i % 2 ? "Close on MEI's face, listening." : "Medium: MEI and OMAR sit on the beds, facing each other.", caption: c, where: MOTEL, secs: 4 }));
const motelRun = async (env: Record<string, string>) => {
  const key = leanCalls({ scenes: MSCENES, people: [{ name: "MEI", id: "mei" }, { name: "OMAR", id: "omar" }], genre: "horror", targetSeconds: 48 } as never)[0].placeKey;
  const asked: Array<Record<string, unknown>> = [], logs: string[] = [], into: Array<Record<string, unknown>> = [];
  const saved: Record<string, string | undefined> = {};
  for (const [k, v] of Object.entries(env)) { saved[k] = process.env[k]; process.env[k] = v; }
  try {
    const d = {
      env: () => ({}), base: () => "https://easymodeapp.com", falEnabled: () => true, isAdminShop: async () => true, kept: async () => undefined, voiceFor: async () => "",
      sizeOf: async () => [1920, 1080], drawPlace: async () => "/renders/lean-place-1.jpg",
      drawInto: async (p: Record<string, unknown>) => { into.push(p); return `/renders/drawn-${into.length}.jpg`; },
      lookOutside: async () => true, lookSight: async () => true, lookReveal: async () => true,
      lastFrame: async (clip: string) => `/renders/last-${String(clip).split("/").pop()}.jpg`, frameAt: async (clip: string, s: number) => `/renders/at${s}-${String(clip).split("/").pop()}.jpg`,
      submit: async (_m: string, body: unknown) => { asked.push(body as Record<string, unknown>); return `rid-${asked.length}`; },
      poll: async (_m: string, rid: string) => `https://v3b.fal.media/files/${rid}.mp4`, fetchClip: async (url: string) => `/data/renders/${url.split("/").pop()}`,
      onDisk: () => true, finish: async () => "asset-lean-9", log: (l: string) => { logs.push(l); },
    } as unknown as LeanDeps;
    const film = {
      shopId: "shop-1", jobId: "job-motel", topic: "mei and omar hear crying through the motel wall",
      template: { key: "horror", name: "Horror Story", sceneHint: "a dark scene" },
      treatment: { title: "Thin Walls", scenes: MSCENES, targetSeconds: 48, cast: ["MEI, a woman wearing a cream sweater", "OMAR, a man wearing a grey hoodie"] },
      cast: [{ name: "Mei", faceUrl: "/avatars/mei_0.jpg" }, { name: "Omar", faceUrl: "/avatars/omar_0.jpg" }],
      photoreal: true, engine: "kling3", aspect: "16:9", chosen: "kling4",
      resume: { ckMasters: JSON.stringify({ [key]: { url: "/renders/board-9.jpg", a: "MEI", b: "OMAR", aOnLeft: true } }) }, ckpt: async () => {},
    } as unknown as LeanFilmIn;
    assert.equal(await leanFilm(film, d), "asset-lean-9");
  } finally {
    for (const [k, v] of Object.entries(saved)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; }
  }
  return { asked, logs, into };
};
test("a film of several takes in one room: its empty room is the board's own picture with the people taken out", async () => {
  const { asked, logs, into } = await motelRun({});
  assert.ok(asked.length >= 2, `several takes (${asked.length})`);
  const emptied = into.filter((p) => p.ask === EMPTY_THE_BOARD);
  assert.equal(emptied.length, 1, "emptied once, for the one room");
  assert.match(String(emptied[0].room), /\/renders\/board-9\.jpg$/);
  assert.equal(emptied[0].figure, "", "no figure: the room's own picture alone");
  assert.ok(logs.some((l) => /with its people taken out/.test(l)), logs.join("\n"));
  assert.ok(!logs.some((l) => /drawn EMPTY/.test(l)), "never drawn afresh from the words");
  assert.match(String(asked[0].start_image_url), /\/renders\/board-9\.jpg$/, "the film still opens on the board's picture");
  for (const b of asked.slice(1)) assert.ok(!(b.image_urls as string[]).some((u) => /lean-place-1/.test(u)), "no take is shown the room drawn from words");
});
test("…switched off (LEAN_EMPTY_FROM_BOARD=off): the empty room drawn from the words, as before", async () => {
  const { logs, into } = await motelRun({ LEAN_EMPTY_FROM_BOARD: "off" });
  assert.ok(!into.some((p) => p.ask === EMPTY_THE_BOARD));
  assert.ok(logs.some((l) => /drawn EMPTY/.test(l)), logs.join("\n"));
});
test("a creature alone in the dark is told it stands in the dark; in a lit room, its light", () => {
  assert.ok(darkPlaceSaid("MOURNING MARY alone, standing in the dark bathroom doorway, head bowed."));
  assert.ok(darkPlaceSaid("The door swings open into total darkness."));
  assert.ok(darkPlaceSaid("The lights go out. She is there."));
  assert.ok(!darkPlaceSaid("A man in a dark coat waits by the car."), "a dark coat is not a dark place");
  assert.ok(!darkPlaceSaid("MEI with dark hair turns to the window."));
  const J = JSON.parse(fs.readFileSync(new URL("./fixtures/room-nine-script.json", import.meta.url), "utf8"));
  const calls = leanCalls({ scenes: J.scenes, people: J.people, genre: "horror", targetSeconds: 60 } as never);
  const all = calls.map((c) => guidePrompt(c, "horror")).join("\n");
  assert.match(all, /standing in the dark bathroom doorway[^\n]*is really there in this place, in the dark: only a little light from the room reaches/);
  withEnv({ LEAN_THING_DARK: "off" }, () => {
    const off = leanCalls({ scenes: J.scenes, people: J.people, genre: "horror", targetSeconds: 60 } as never).map((c) => guidePrompt(c, "horror")).join("\n");
    assert.doesNotMatch(off, /in the dark: only a little light/);
  });
});
test("a line called through a wall or a door is said to no one in the shot", () => {
  assert.ok(calledUnseen("Hey. You okay in there?"));
  assert.ok(calledUnseen("Hello? Who is there?"));
  assert.ok(calledUnseen("Is anybody home?"));
  assert.ok(!calledUnseen("What is in there?"), "asked of the person beside you");
  assert.ok(!calledUnseen("Hello, Mei."));
  const J = JSON.parse(fs.readFileSync(new URL("./fixtures/room-nine-script.json", import.meta.url), "utf8"));
  const all = leanCalls({ scenes: J.scenes, people: J.people, genre: "horror", targetSeconds: 60 } as never).map((c) => guidePrompt(c, "horror")).join("\n");
  assert.match(all, /@Element1 says \(calm, loud\): "Hey\. You okay in there\?"/);
  assert.doesNotMatch(all, /says to @Element2 \(calm, loud\): "Hey\. You okay in there\?"/);
});
test("a close of someone's knuckles shows them; a close of a bare wall is filmed wider", () => {
  const J = JSON.parse(fs.readFileSync(new URL("./fixtures/room-nine-script.json", import.meta.url), "utf8"));
  const all = leanCalls({ scenes: J.scenes, people: J.people, genre: "horror", targetSeconds: 60 } as never).map((c) => guidePrompt(c, "horror")).join("\n");
  assert.match(all, /Close on @Element1's knuckles resting against the wall\.[^\n]*Only @Element1 is in this shot\./);
  assert.match(all, /Medium shot of the thin wall beside the bed, with the furniture beside it in frame\./);
  assert.ok(bareClose("Extreme close-up of the cracked ceiling."));
  assert.ok(!bareClose("Close on the bathroom door. It opens."), "a door reads as a door");
  assert.equal(widenBareClose("Close on MEI's hands."), "Close on MEI's hands.");
  withEnv({ LEAN_WALL_CLOSE: "off" }, () => {
    const off = leanCalls({ scenes: J.scenes, people: J.people, genre: "horror", targetSeconds: 60 } as never).map((c) => guidePrompt(c, "horror")).join("\n");
    assert.match(off, /Close on the thin wall beside the bed\./);
  });
});

// ROOM NINE, THE FIVE REVIEWERS (12-20): light on a wall is its source; a lit creature alone has the room behind it; a scared
// face shows fear (horror only)
import { lightAsSource } from "../app/lib/lean-scenes.ts";
test("light moving on a wall is said as its source, and with no source it is left out", () => {
  assert.equal(lightAsSource("A faint sob comes through it. The lamp light trembles on the wallpaper."), "A faint sob comes through it. The lamp flickers.");
  assert.equal(lightAsSource("Light from the TV flickers across the ceiling."), "The TV flickers.");
  assert.equal(lightAsSource("A strange glow pulses on the wall."), "");
  assert.equal(lightAsSource("MEI turns on the lamp. Warm light fills the room."), "MEI turns on the lamp. Warm light fills the room.", "light that fills a room stays");
  const J = JSON.parse(fs.readFileSync(new URL("./fixtures/room-nine-script.json", import.meta.url), "utf8"));
  const all = leanCalls({ scenes: J.scenes, people: J.people, genre: "horror", targetSeconds: 60 } as never).map((c) => guidePrompt(c, "horror")).join("\n");
  assert.doesNotMatch(all, /trembles on the wallpaper/);
  assert.match(all, /A faint woman's sobbing comes through it\. The lamp flickers\./);
  withEnv({ LEAN_LIGHT_SOURCE: "off" }, () => {
    const off = leanCalls({ scenes: J.scenes, people: J.people, genre: "horror", targetSeconds: 60 } as never).map((c) => guidePrompt(c, "horror")).join("\n");
    assert.match(off, /The lamp light trembles on the wallpaper\./);
  });
});
test("a creature alone in a lit shot has the room from @Image1 behind it; a scared face shows fear in horror only", () => {
  const J = JSON.parse(fs.readFileSync(new URL("./fixtures/room-nine-script.json", import.meta.url), "utf8"));
  const calls = leanCalls({ scenes: J.scenes, people: J.people, genre: "horror", targetSeconds: 60 } as never);
  const all = calls.map((c) => guidePrompt(c, "horror")).join("\n");
  assert.match(all, /suddenly inches from the lens[^\n]*is really there in this place, in its light, with this room behind @Element\d — never a plain studio wall like in its photos\./);
  for (const c of calls) assert.match(guidePrompt(c, "horror"), /Nobody looks at the camera\. When someone is scared, their face shows fear: eyes wide, brows up, never a smile or a laugh\.(?: Eyes never glow\.)? Only the quoted lines are spoken\./);
  for (const c of calls) assert.doesNotMatch(guidePrompt(c, "comedy"), /their face shows fear/, "horror only");
  withEnv({ LEAN_THING_ROOM_BEHIND: "off", LEAN_FEAR_FACE: "off" }, () => {
    const off = leanCalls({ scenes: J.scenes, people: J.people, genre: "horror", targetSeconds: 60 } as never).map((c) => guidePrompt(c, "horror")).join("\n");
    assert.doesNotMatch(off, /with this room behind|their face shows fear/);
  });
});
test("only a close of a bare wall or ceiling is widened — a close of a thing on it, or of the floor, stays close", () => {
  assert.ok(bareClose("Close on the thin wall beside the bed. A sob comes through it."));
  assert.ok(bareClose("Extreme close-up of the cracked ceiling"));
  assert.ok(!bareClose("Close on the wall where the photo hangs."), "a thing on the wall");
  assert.ok(!bareClose("Close on the floor where her ring lies."), "the floor: things lie there");
  assert.ok(!bareClose("Close on the wall, a crack spreading across it."), "…something happening on it is its own shot");
  assert.equal(widenBareClose("Close on the floor where her ring lies."), "Close on the floor where her ring lies.");
});
