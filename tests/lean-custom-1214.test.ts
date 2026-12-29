import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { leanCastOf, leanCustomAllowed, leanCustomMode } from "../app/lib/lean-scenes.ts";
import { leanFallbackWhy, priceEngineOfFilm, type FilmEngineJob } from "../app/lib/lean-fallback.ts";
import { ownElementName, ownFigureReady, ownTurnFrame } from "../app/lib/take-elements.ts";

/* 2026-12-14 — the owner: "get custom creatures and avatars on there. all systems available". LEAN_CUSTOM (admin by default)
 * takes stock creatures and legends, a SILENT thing, and the maker's own avatars with a ready turnaround to Kling 4 as elements.
 * TEST — roster creatures and the owner's test avatar Daniel (a made-up portrait address). */
const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const OMAR = { name: "OMAR", faceUrl: "/avatars/omar_0.jpg" };
const KEEPER = { name: "THE KEEPER", faceUrl: "/avatars/keeper_0.jpg", kind: "monster" };
const DANIEL_FACE = "/renders/cav-test-daniel_0.jpg";
const DANIEL = { name: "DANIEL", faceUrl: DANIEL_FACE };

test("LEAN_CUSTOM is operators-only unless set", () => {
  assert.equal(leanCustomMode({}), "admin");
  assert.equal(leanCustomMode({ LEAN_CUSTOM: " On " }), "on");
  assert.equal(leanCustomMode({ LEAN_CUSTOM: "off" }), "off");
  assert.equal(leanCustomAllowed("admin", true), true);
  assert.equal(leanCustomAllowed("admin", false), false);
  assert.equal(leanCustomAllowed("on", false), true);
  assert.equal(leanCustomAllowed("off", true), false);
});

test("without it, nothing changes: creatures, the thing and faces not ours go to today's engine", () => {
  for (const c of [KEEPER, { ...KEEPER, kind: undefined, role: "threat" }, { ...DANIEL, figure: true }]) assert.equal(leanCastOf([OMAR, c]).ok, false);
});

test("with it: a stock figure, a silent thing and an own avatar with a turnaround go lean", () => {
  const ok = (cast: Parameters<typeof leanCastOf>[0]) => { const r = leanCastOf(cast, { custom: true }); assert.ok(r.ok, r.ok ? "" : r.why); return r.ok ? r.people : []; };
  assert.deepEqual(ok([OMAR, KEEPER]).map((p) => p.id), ["omar", "keeper"]);
  // (the thing speaks in its own character voice — Kling does not voice it: still lean)
  assert.deepEqual(ok([OMAR, { ...KEEPER, role: "threat", ownVoice: true, charVoice: true }]).map((p) => p.id), ["omar", "keeper"]);
  const own = ok([{ ...DANIEL, figure: true }]);
  assert.deepEqual(own, [{ name: "DANIEL", id: "own-daniel", own: DANIEL_FACE }]);
  const no = (cast: Parameters<typeof leanCastOf>[0], why: RegExp) => { const r = leanCastOf(cast, { custom: true }); assert.equal(r.ok, false); assert.match(r.ok ? "" : r.why, why); };
  no([{ ...KEEPER, ownVoice: true, charVoice: true }], /voice the maker chose/); // a creature cast member who SPEAKS in its voice
  no([{ ...KEEPER, role: "threat", ownVoice: true }], /voice the maker chose/); // a thing given a voice that is not its own
  no([{ name: "PIP", faceUrl: "/avatars/pip_0.jpg", kind: "cartoon" }], /cartoon/);
  no([{ name: "THE THING", faceUrl: "/renders/thing.jpg", role: "threat" }], /film's thing/); // a drawn thing has no set
  no([DANIEL], /not one of our stock actors/); // no turnaround yet
  no([{ ...DANIEL, figure: true, ownVoice: true }], /voice the maker chose/); // his own cloned voice: today's path
});

test("the page and the action price it by the same rule (quote == charge)", () => {
  const base: FilmEngineJob = { narrated: false, dialogueEngine: "kling3", photoreal: true, cast: [{ ...DANIEL, voiceId: null }, { ...KEEPER, voiceId: "char:keeper", role: "threat" }], leanMode: "on", admin: true };
  assert.equal(priceEngineOfFilm(base), "kling3", "no LEAN_CUSTOM: Kling 3");
  assert.equal(priceEngineOfFilm({ ...base, leanCustom: "admin", ownFigures: [DANIEL_FACE] }), "kling4");
  assert.equal(leanFallbackWhy({ ...base, leanCustom: "admin", ownFigures: [`${DANIEL_FACE}?v=3`] }), "");
  assert.match(leanFallbackWhy({ ...base, leanCustom: "admin", admin: false, ownFigures: [DANIEL_FACE] }), /not one of our stock actors/);
  assert.match(leanFallbackWhy({ ...base, leanCustom: "admin", ownFigures: [] }), /DANIEL's picture/);
  const page = src("../app/routes/web.film.tsx");
  assert.ok(page.includes("leanMode: d.leanMode, admin: d.leanAdmin, leanCustom: d.leanCustom, ownFigures: d.ownFigures, script: priceScript?.scenes || null });"));
  assert.ok(page.includes("ownFigures: [...custom.filter((c) => c.img && ownFigureReady(c, process.env)).map((c) => c.img.split(/[?#]/)[0]), ...soapStars.map((a) => a.img.split(/[?#]/)[0])],"));
  assert.ok(page.includes("leanCustom: leanCustomMode(process.env), ownFigures: !narrated && cast && leanCustomAllowed("));
  const srv = src("../app/lib/lean-scenes.server.ts");
  assert.ok(srv.includes("const cast = leanCastOf(o.cast.map((c) => ({ ...c, charVoice: isCharacterVoice(c.voiceId || \"\"), figure: ownFaces.includes("));
  assert.ok(srv.includes("could not be built from their turnaround: today's engine"));
});

test("an own avatar's set is named by its row and its turnaround, built from its own frames", () => {
  assert.equal(ownElementName("ck9xY", 1765700000123, "front.jpg"), "el-ck9xY-1765700000123-front.jpg");
  assert.equal(ownElementName("a/../b", 1.4, "q-left.jpg"), "el-ab-1-q-left.jpg");
  assert.equal(ownTurnFrame("ck9xY", 60, 45), "kitck9xY-s08.webp");
  const row = { status: "ready", spins: [{ look: 0, state: "ready", frames: 60 }] };
  assert.equal(ownFigureReady(row), true);
  assert.equal(ownFigureReady(row, { OWN_FIGURES: "off" }), false);
  assert.equal(ownFigureReady({ ...row, status: "forging" }), false);
  assert.equal(ownFigureReady({ status: "ready", spins: [{ look: 0, state: "building", frames: 0 }] }), false);
  assert.ok(!src("../app/lib/own-elements.server.ts").includes("registerCharacter"), "never built at Register");
});

test("a thing the script gives LINES keeps its character voice: today's engine; a silent one goes lean", () => {
  const thing = { ...KEEPER, role: "threat", ownVoice: true, charVoice: true };
  assert.equal(leanCastOf([OMAR, thing], { custom: true, speakers: ["OMAR"] }).ok, true, "silent");
  assert.equal(leanCastOf([OMAR, thing], { custom: true, speakers: ["OMAR", "THE KEEPER"] }).ok, false, "it speaks");
  const job: FilmEngineJob = { narrated: false, dialogueEngine: "kling3", photoreal: true, cast: [{ ...OMAR, voiceId: null }, { ...KEEPER, voiceId: "char:keeper", role: "threat" }], leanMode: "on", admin: true, leanCustom: "admin" };
  assert.equal(priceEngineOfFilm({ ...job, script: [{ caption: "OMAR: Who's there?" }, { caption: "The ward is silent." }] }), "kling4");
  assert.equal(priceEngineOfFilm({ ...job, script: [{ caption: "OMAR: Who's there?" }, { caption: "THE KEEPER: Lie down." }] }), "kling3");
  assert.ok(src("../app/lib/lean-scenes.server.ts").includes("{ custom, makerVoices: takesMakerVoice(chosen || LEAN_ENGINES.kling4), speakers: (o.treatment.scenes || []).flatMap((s) => turnsOf(s?.caption).map((t) => t.speaker)).filter(Boolean) });"));
});

test("A VOICE THE MAKER CHOSE GOES FAST (12-21: \"just have the polished version of the voice we already make sent with the video\")", async () => {
  const { leanCastOf: castOf, leanMakerVoice } = await import("../app/lib/lean-scenes.ts");
  const { leanFallbackWhy } = await import("../app/lib/lean-fallback.ts");
  const own = { name: "Anna B", faceUrl: "/renders/anna.jpg", figure: true, ownVoice: true, voiceId: "R8_MYOWN123" };
  const fast = castOf([own], { custom: true, makerVoices: true });
  assert.ok(fast.ok && fast.people[0].voice === "R8_MYOWN123");
  assert.equal(castOf([own], { custom: true }).ok, false, "an engine that takes no voice: today's engine");
  assert.equal(leanMakerVoice("R8_MYOWN123", { LEAN_OWN_VOICES: "off" }), false);
  assert.equal(leanMakerVoice("ttv-x", {}), false);
  assert.equal(leanMakerVoice("char:x", {}), false);
  const job = { narrated: false, photoreal: true, leanMode: "on" as const, admin: true, leanCustom: "on" as const, ownFigures: ["/renders/anna.jpg"], cast: [{ name: "Anna B", faceUrl: "/renders/anna.jpg", voiceId: "R8_MYOWN123" }] };
  assert.equal(leanFallbackWhy(job), "", "priced and timed as the fast film it is");
  assert.match(leanFallbackWhy({ ...job, filmEngine: "kling4flash" }), /voice the maker chose/);
});

test("whose voice was sent is read off the request itself, and a voice missing beside the maker's own is never made up", async () => {
  const m = await import("../app/lib/lean-scenes.server.ts");
  const calls = [{ elements: [{ name: "Joan", id: "own-joan" }, { name: "OMAR", id: "omar" }] }] as never;
  assert.deepEqual(m.boundVoices(calls, [{ elements: [{ voice_id: "123456" }, {}] }]), ["Joan"]);
  assert.deepEqual(m.boundVoices(calls, []), []);
  assert.ok(src("../app/lib/lean-scenes.server.ts").includes("if (!voices[e.id] && c.elements.some((x) => cast.people.find((p) => p.id === x.id)?.voice)) {"));
});
