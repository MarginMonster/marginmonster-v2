/* SHORTS — one punchy clip in every genre room (app/lib/film-shorts.ts, film-shorts.server.ts).
 *
 * The owner, 2026-12-06: "We need added to every film section also 'Shorts' … just a singular short clip designed to get
 * likes and shares or comments … each theme and section needs a shorts category for creation also."
 * What these hold: the switch and the operator gate; three starters a genre; the request and the brief the roll gets;
 * and that every telling that was already there is exactly what it was. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FILM_HEROES, heroShelves } from "../app/lib/film-heroes.ts";
import { defaultOption, filmRooms, phaseHero, roomOfHero, roomStart, roomStarters } from "../app/lib/film-rooms.ts";
import {
  SHORT_KEY, SHORT_ROOMS, SHORT_SECONDS, SHORT_STARTERS, shortCost, shortDirection, shortJob, shortPreview, shortSeconds, shortStarters, shortStillPrompt, shortsOn, withShorts,
} from "../app/lib/film-shorts.ts";
import { storyKindOf } from "../app/lib/job-lanes.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// (as committed: a Windows checkout writes CRLF, the repository holds LF)
const read = (...p: string[]) => fs.readFileSync(path.join(root, ...p), "utf8").replace(/\r\n/g, "\n");
const ui = read("app", "routes", "web.film.tsx");
const queue = read("app", "lib", "job-queue.server.ts");
const maker = read("app", "lib", "film-shorts.server.ts");
const fresh = (still = true) => filmRooms(heroShelves([...FILM_HEROES], { still }), { lyric: true, cam: true });

test("the switch: an operator's only, on unless FILM_SHORTS says off — and the page asks it in the loader and the action", () => {
  assert.equal(shortsOn({}, true), true);
  assert.equal(shortsOn({ FILM_SHORTS: "on" }, true), true);
  assert.equal(shortsOn({ FILM_SHORTS: " OFF " }, true), false);
  assert.equal(shortsOn({}, false), false, "never a member's");
  assert.ok(ui.includes("filmShorts: shortsOn(process.env, isAdminEmail(account.email)),"));
  assert.ok(ui.includes("  houseUp(rooms, d.genreHouses);\n  // (…and, for an operator while FILM_SHORTS is on, the Short as a fourth telling of every genre room — film-shorts.ts)\n  withShorts(rooms, !!d.filmShorts);\n"));
  const act = ui.slice(ui.indexOf('  if (intent === "short") {'), ui.indexOf("  // HOW THE BOARD'S REAL SCENE PICTURES ARE COMING ON"));
  assert.ok(act.startsWith('  if (intent === "short") {\n    const quick = String(form.get("shortRoom") ?? "").trim().toLowerCase() === QUICK_ROOM;\n    if (quick ? !quickOn(process.env) : !shortsOn(process.env, isAdminEmail(account.email))) return json({ error: "Not found" }, { status: 404 });'));
  assert.ok(act.includes("shortJob({ idea: form.get(\"shortIdea\"), room: form.get(\"shortRoom\")") && act.includes('enqueueJob(shop.id, "GENERATE_VIDEO_AD", { ...job.payload,'));
  // (after the plan checks every film passes)
  assert.ok(ui.indexOf('  if (intent === "short") {') > ui.indexOf('if (!capabilitiesFor(shop.activePlan).has("creatorvideo")) {'));
});

test("every genre room gets ONE Short, as its last telling — and with the switch off the rooms are exactly what they were", () => {
  for (const still of [true, false]) {
    const before = fresh(still);
    assert.deepEqual(withShorts(fresh(still), false), before, "off: untouched");
    const after = withShorts(fresh(still), true);
    assert.equal(after.length, before.length);
    after.forEach((r, i) => {
      const was = before[i];
      if (r.kind !== "genre") { assert.deepEqual(r, was, `${r.key}: not a genre room — untouched`); return; }
      assert.ok(SHORT_ROOMS.includes(r.key), `${r.key} has a Short`);
      assert.deepEqual(r.options.slice(0, -1), was.options, `${r.key}: its tellings as they were, in their order`);
      const s = r.options[r.options.length - 1];
      assert.equal(s.key, SHORT_KEY);
      assert.equal(s.name, "Short");
      assert.equal(s.short, "One punchy clip for TikTok, Shorts and Reels");
      assert.equal(s.heroId, "", "no hero: no builder is entered, synced or priced for it");
      assert.equal(s.acted, false);
      assert.ok(s.tmpl && s.media);
    });
    assert.ok(after.filter((r) => r.kind === "genre").length >= 10, "every genre room");
    const twice = withShorts(withShorts(fresh(still), true), true);
    assert.ok(twice.every((r) => r.options.filter((op) => op.key === SHORT_KEY).length <= 1), "never twice");
  }
});

test("three starters a genre — one moment each, the hook on frame one — and the room deals them for the Short", () => {
  assert.deepEqual([...SHORT_ROOMS].sort(), Object.keys(SHORT_STARTERS).sort());
  for (const k of SHORT_ROOMS) {
    const st = SHORT_STARTERS[k];
    assert.equal(st.length, 3, k);
    assert.equal(new Set(st).size, 3, `${k}: three different ones`);
    for (const s of st) assert.ok(s.length >= 20 && s.length <= 120 && !/["“”]/.test(s), `${k}: "${s}" — a line, nobody quoted speaking`);
  }
  assert.ok(SHORT_STARTERS.horror.some((s) => /crawl space/.test(s) && /demon/.test(s)), "the owner's own example");
  const rooms = withShorts(fresh(), true);
  for (const r of rooms.filter((x) => x.kind === "genre")) {
    assert.deepEqual(roomStarters(r, SHORT_KEY, 20421), shortStarters(r.key));
  }
  assert.deepEqual(shortStarters("anime"), []);
});

test("every telling that was there is what it was: its starters, its hero, its door, its default", () => {
  const plain = fresh();
  const shorts = withShorts(fresh(), true);
  for (const r of plain) {
    const s = shorts.find((x) => x.key === r.key)!;
    for (const op of r.options) {
      for (const day of [0, 7, 20421]) assert.deepEqual(roomStarters(s, op.key, day), roomStarters(r, op.key, day), `${r.key}/${op.key}`);
      assert.deepEqual(roomStart(s, op.key), roomStart(r, op.key));
      assert.equal(phaseHero(s, op.key), phaseHero(r, op.key));
    }
    assert.deepEqual(defaultOption(s), defaultOption(r), "the Short is never what a room opens on");
    // (a room without the Short asked for one: its default telling's starters, as before)
    assert.deepEqual(roomStarters(r, SHORT_KEY, 7), roomStarters(r, defaultOption(r)?.key, 7));
  }
  for (const h of FILM_HEROES) assert.equal(roomOfHero(shorts, h.id)?.key ?? null, roomOfHero(plain, h.id)?.key ?? null, h.id);
  const horror = shorts.find((r) => r.key === "horror")!;
  assert.ok(!phaseHero(horror, SHORT_KEY), "a Short never syncs the builder");
  // the page: a Short's Start opens its preview and enters nothing; the per-second figures are the tellings' own
  const start = ui.slice(ui.indexOf("  const startRoom = () => {"), ui.indexOf("  const pickStarter = "));
  assert.ok(start.startsWith("  const startRoom = () => {\n    if (shortPicked) {\n      setShortOpen(true);"));
  assert.ok(start.indexOf("return;\n    }\n    const go = room ? roomStart(room, roomPick) : null;") > 0);
  assert.ok(ui.includes("const roomRates = room?.phase1 ? room.options.filter((op) => op.key !== SHORT_KEY).map("));
});

test("the request: one moment, a genre with a Short, 5–10 s (8), vertical unless wide — or why not", () => {
  const ok = shortJob({ idea: "  In a basement crawl space,   a demon crawls toward the camera ", room: "Horror", seconds: "8", aspect: "x" });
  assert.ok(ok.ok);
  assert.deepEqual(ok.payload, { section: "creator", contentType: "short", shortIdea: "In a basement crawl space, a demon crawls toward the camera", shortRoom: "horror", shortSeconds: 8, shortAspect: "9:16" });
  assert.deepEqual(shortJob({ idea: "boo", room: "horror" }), { ok: false, error: "Say what happens, in a few words." });
  assert.equal(shortJob({ idea: "A long enough idea here", room: "anime" }).ok, false);
  assert.equal(shortJob({ idea: "x".repeat(900), room: "comedy" }).ok && (shortJob({ idea: "x".repeat(900), room: "comedy" }) as { ask: { idea: string } }).ask.idea.length, 300);
  assert.deepEqual([shortSeconds(undefined), shortSeconds("2"), shortSeconds(6.4), shortSeconds(30)], [SHORT_SECONDS.def, 5, 6, 10]);
  assert.equal((shortJob({ idea: "A motorbike jumps between rooftops", room: "action", aspect: "16:9" }) as { ask: { aspect: string } }).ask.aspect, "16:9");
  // it runs in the story lane, as a take does — and every kind that was there is what it was
  const canNarrate = (t?: string) => t === "horror";
  assert.equal(storyKindOf({ contentType: "short" }, canNarrate), "short");
  assert.equal(storyKindOf({ contentType: "take" }, canNarrate), "take");
  assert.equal(storyKindOf({ contentType: "faceless" }, canNarrate), "faceless");
  assert.equal(storyKindOf({ contentType: "film", filmMode: "narrated", filmTemplate: "horror" }, canNarrate), "narrated");
  assert.equal(storyKindOf({ contentType: "film", filmTemplate: "horror" }, canNarrate), null);
});

// (RAISED ON PURPOSE — the owner, 2026-12-06: "Still not real enough": a horror Short is phone-flashlight footage; it was "CAMERA: handheld at eye level".)
test("the brief the roll gets: one moment, the hook in the first second, camera and sound said plainly, nobody speaks, no words on screen, a loop", () => {
  const ask = { idea: "In a basement crawl space, a demon crawls toward the camera on all fours", room: "horror", seconds: 8, aspect: "9:16" as const };
  const d = shortDirection(ask, "@Image1");
  for (const must of ["One continuous 8-second shot with no cuts, starting exactly on @Image1.", `ONE MOMENT: ${ask.idea}.`, "THE HOOK LANDS IN THE FIRST SECOND", "CAMERA: first-person, the phone in the filmer", "SOUND: real sound only", "no music, no narrator, nobody speaks", "so it can loop", "No on-screen text, captions, subtitles or logos."]) assert.ok(d.includes(must), must);
  assert.ok(shortDirection({ ...ask, idea: "x".repeat(5000) }, "<<<image_1>>>").length <= 2400, "far under Kling's 2,500");
  assert.ok(shortDirection({ ...ask, room: "comedy", idea: "A grandma dances to the music in the kitchen" }, "@Image1").includes("the music the moment itself has in it"), "music only where asked");
  const still = shortStillPrompt(ask);
  for (const must of ["the very first frame of a vertical social video", "already under way", "fully clothed", "No text, no captions"]) assert.ok(still.includes(must), must);
  for (const k of SHORT_ROOMS) assert.ok(shortDirection({ ...ask, room: k }, "@Image1").length > 200, k);
  const p = shortPreview(ask);
  assert.equal(p.hook, ask.idea);
  assert.equal(p.seconds, 8);
  assert.equal(p.shape, "Vertical");
  assert.ok(p.sound.endsWith("— no music"));
  assert.deepEqual(shortCost(8), { pro: 1.12, std: 0.9 });
});

test("the making: a take's own roll without the found footage — and the queue runs it before the takes", () => {
  assert.ok(maker.includes("await rollTake({ ...flying(), first: imageRef(base, still), scene: imageRef(base, still), direction, aspect: o.aspect, seconds: o.seconds })"));
  assert.ok(!/makeTake|dressTake|voiceTake|takeOpensPrompt/.test(maker), "no way in, no voice laid over, no camera dressing");
  assert.ok(maker.includes('kind: "short"'));
  const at = queue.indexOf('if (payload.contentType === "short") {');
  assert.ok(at > 0 && at < queue.indexOf('if (payload.contentType === "take") {'));
  assert.ok(queue.includes('(await import("./film-shorts.server")).generateShort({'));
});

test("grain and distortion: a horror Short is finished like phone night footage; other rooms and SHORT_GRAIN=off untouched", async () => {
  const { shortGrain } = await import("../app/lib/film-shorts.ts");
  const g = shortGrain("horror", "", {});
  for (const f of ["noise=", "chromashift=", "gblur=", "vignette="]) assert.ok(g.includes(f), f);
  assert.equal(shortGrain("comedy", "", {}), "");
  assert.equal(shortGrain("horror", "", { SHORT_GRAIN: "off" }), "");
  // (the grain follows the IDEA — the owner: "Why would every single one get the same grain")
  assert.equal(shortGrain("horror", "a cinematic tripod shot of a figure in the hallway", {}), "", "a clean picture asked: no grain");
  assert.ok(shortGrain("comedy", "caught on a security cam: the dog steals the cake", {}).includes("noise="), "footage asked in any room: grain");
});

test("QUICK CLIPS: the neutral look is taken by the page AND by the worker, and never borrows a genre", async () => {
  const m = await import("../app/lib/film-shorts.ts");
  const job = m.shortJob({ idea: "A cat knocks a cup off a kitchen table", room: m.QUICK_ROOM, seconds: 5, aspect: "9:16" });
  assert.ok(job.ok);
  assert.ok(m.isShortRoom(m.QUICK_ROOM) && m.isShortRoom("horror") && !m.isShortRoom("nowhere"));
  assert.ok(m.shortStillPrompt({ idea: "A cat", room: m.QUICK_ROOM, aspect: "9:16" }).includes("natural, true-to-life light"));
  const { readFileSync } = await import("node:fs");
  const worker = readFileSync(new URL("../app/lib/film-shorts.server.ts", import.meta.url), "utf8");
  assert.ok(worker.includes("if (!isShortRoom(o.room)) throw") && !worker.includes("SHORT_LOOKS["));
});

test("A QUICK CLIP is told in plain words: nobody added, no drawn frame, their own look left alone", async () => {
  const q = await import("../app/lib/quick-clip.ts");
  const ask = q.quickAsk("A cat knocks a cup off a table", 5);
  assert.ok(ask.includes("THEIR SENTENCE: A cat knocks a cup off a table") && ask.includes("Never add a person, an animal, hands"));
  const said = q.quickPrompt("An orange cat pushes a cup.", "A cat knocks a cup off a table");
  assert.ok(said.startsWith("An orange cat pushes a cup.") && said.includes("85mm") && !/Real people|fully clothed|already/i.test(said));
  assert.ok(!q.quickPrompt("A drone flies.", "Drone over a misty pine forest").includes("85mm"));
  assert.ok(q.quickPrompt("", "A cat sleeps").startsWith("A cat sleeps"), "no writer: their own sentence");
  const { readFileSync } = await import("node:fs");
  const made = readFileSync(new URL("../app/lib/film-shorts.server.ts", import.meta.url), "utf8");
  assert.ok(made.includes("if (!still && !quick) {") && made.includes("!quick && again < rerolls()"));
});

test("a Quick clip is everyone's, paid for before it is queued and given back when it cannot be", async () => {
  const { quickOn, quickTokens, QUICK_COGS } = await import("../app/lib/quick-clip.ts");
  assert.equal(quickOn({}), true);
  assert.equal(quickOn({ FILM_SHORTS: "off" }), false);
  assert.equal(quickTokens(8), 75);
  for (const s of [5, 8, 10]) assert.ok(1 - (QUICK_COGS.perSecond * s + QUICK_COGS.fixed) / (quickTokens(s) * 0.036) >= 0.3 - 1e-9, "30% kept at " + s + "s");
  const act = ui.slice(ui.indexOf('  if (intent === "short") {'), ui.indexOf("  // HOW THE BOARD'S REAL SCENE PICTURES ARE COMING ON"));
  assert.ok(act.indexOf("spendTokens(shop.id, clipCost)") < act.indexOf("enqueueJob(") && act.includes("refundTokens(shop.id, owed, owedExtra)"));
});
