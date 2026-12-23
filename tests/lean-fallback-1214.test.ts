import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { leanFallbackWhy, priceEngineOfFilm, voiceIsMakers, type FilmEngineJob } from "../app/lib/lean-fallback.ts";
import { engineRate, engineRefundOwed } from "../app/lib/film-engine-costs.ts";
import { filmQuote, tokensAt } from "../app/lib/film-length.ts";
import { engineJobFields } from "../app/lib/film-engine-choice.ts";
import { AVATAR_VOICE_IDS } from "../app/lib/avatar-voice-catalog.ts";

const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
// (2026-12-14: an acted film that falls back from Kling 4 to today's Kling 3 path was quoted at Kling 4's 10 tokens a second
//  and cost ~$0.33 a second)
const base: FilmEngineJob = { narrated: false, dialogueEngine: "kling3", photoreal: true, cast: null, leanMode: "on", admin: false };
const OMAR = { name: "OMAR", faceUrl: "/avatars/omar_0.jpg", voiceId: null };
const catalog = [...AVATAR_VOICE_IDS][0];

test("a film the lean path will make is quoted on Kling 4; one it will not is quoted on Kling 3", () => {
  assert.equal(priceEngineOfFilm(base), "kling4");
  assert.equal(priceEngineOfFilm({ ...base, cast: [OMAR] }), "kling4", "our stock actor, our voice: lean");
  assert.equal(priceEngineOfFilm({ ...base, cast: [{ name: "KID", faceUrl: null, voiceId: null }] }), "kling4", "an invented person: lean");
  const kling3 = (o: Partial<FilmEngineJob>, why: RegExp) => { const j = { ...base, ...o }; assert.equal(priceEngineOfFilm(j), "kling3"); assert.match(leanFallbackWhy(j), why); };
  kling3({ photoreal: false }, /not a photographed film/);
  kling3({ cast: [OMAR, { name: "PIP", faceUrl: "/avatars/pip_0.jpg", voiceId: null, kind: "cartoon" }] }, /PIP is a cartoon/);
  kling3({ cast: [OMAR, { name: "THE KEEPER", faceUrl: "/avatars/keeper_0.jpg", voiceId: null, kind: "monster" }] }, /THE KEEPER is a monster/);
  kling3({ cast: [OMAR, { name: "THE THING", faceUrl: "/renders/thing.jpg", voiceId: null, role: "threat" }] }, /film's thing/);
  kling3({ cast: [{ name: "DANIEL", faceUrl: "/renders/cav-x_0.jpg", voiceId: null }] }, /not one of our stock actors/);
  kling3({ cast: [{ ...OMAR, voiceId: "char:pip" }] }, /voice the maker chose/);
  // (12-21: their own clone, or a catalog voice they locked, is bound to them on Kling 4 — maker-voice.server.ts)
  assert.equal(priceEngineOfFilm({ ...base, cast: [{ ...OMAR, voiceId: "shopclone123" }] }), "kling4");
  assert.equal(priceEngineOfFilm({ ...base, cast: [{ ...OMAR, voiceId: catalog }], lockVoices: true }), "kling4");
  kling3({ leanMode: "admin" }, /not open/);
  kling3({ leanMode: "off" }, /not open/);
  // …a catalog voice not locked is not the maker's; a designed ttv- voice never is
  assert.equal(priceEngineOfFilm({ ...base, cast: [{ ...OMAR, voiceId: catalog }] }), "kling4");
  assert.equal(voiceIsMakers("ttv-abc", true), false);
  assert.equal(priceEngineOfFilm({ ...base, leanMode: "admin", admin: true }), "kling4");
});

test("a picked Kling 4 / Flash falls back the same way; other engines are priced as themselves", () => {
  const cartoon = [{ name: "PIP", faceUrl: "/avatars/pip_0.jpg", voiceId: null, kind: "cartoon" }];
  assert.equal(priceEngineOfFilm({ ...base, ...engineJobFields("kling4") }), "kling4");
  assert.equal(priceEngineOfFilm({ ...base, ...engineJobFields("kling4"), leanMode: "off" }), "kling4", "a picked lean engine is not held by ACTED_LEAN");
  assert.equal(priceEngineOfFilm({ ...base, ...engineJobFields("kling4flash"), cast: cartoon }), "kling3");
  assert.equal(priceEngineOfFilm({ ...base, ...engineJobFields("kling3"), cast: cartoon }), "kling3");
  assert.equal(priceEngineOfFilm({ ...base, dialogueEngine: "veo", cast: cartoon }), "veo");
  assert.equal(priceEngineOfFilm({ ...base, filmTrialEngine: "wan26f", cast: cartoon }), "wan26f");
  assert.equal(priceEngineOfFilm({ ...base, narrated: true, cast: cartoon }), "storymotion");
});

test("quote == charge: the fallback film is quoted above Kling 4, and a film quoted on Kling 3 that ran lean is paid back", () => {
  assert.ok(engineRate("kling3") > engineRate("kling4"), `${engineRate("kling3")} > ${engineRate("kling4")}`);
  const q = filmQuote({ way: "acted", scenes: 4, engine: priceEngineOfFilm({ ...base, cast: [{ name: "DANIEL", faceUrl: "/renders/cav-x_0.jpg", voiceId: null }] }) });
  assert.equal(q.engine, "kling3");
  assert.equal(q.rate, engineRate("kling3"));
  const owed = engineRefundOwed({ charged: q.tokens, seconds: q.seconds, quoted: "kling3", ran: "kling4" }, tokensAt);
  assert.ok(owed > 0 && owed < q.tokens);
  // …and one quoted on Kling 4 that fell back for a reason nobody saw is never charged more
  assert.equal(engineRefundOwed({ charged: 100, seconds: 10, quoted: "kling4", ran: "kling3" }, tokensAt), 0);
});

test("the page and the action both price with priceEngineOfFilm, from the same fields", () => {
  const ui = src("../app/routes/web.film.tsx");
  assert.ok(ui.includes("      engine: quoteEngine,"));
  assert.ok(ui.includes("const quoteEngine = priceEngineOfFilm({ narrated, ...jobEngine, photoreal: !tmpl.drawn && !tmpl.cartoon && !tmpl.sing, cast: cast || null, lockVoices: !!cast && filmLockVoices, leanMode: leanMode(process.env), admin: isAdminEmail(account.email), script: scriptScenes,"));
  assert.ok(ui.includes("const actedEngineOn = (key: FilmEngineKey) => priceEngineOfFilm({ narrated: false, ...(d.engineChoice ? engineJobFields(key) : { dialogueEngine }), photoreal: !tmpl?.drawn && !tmpl?.cartoon && !tmpl?.sing, cast: postedCast, lockVoices: !!postedCast && lockVoices && cast.some((c) => c.voiceId), leanMode: d.leanMode, admin: d.leanAdmin, leanCustom: d.leanCustom, ownFigures: d.ownFigures, script: priceScript?.scenes || null });"));
  assert.ok(/    leanMode: leanMode\(process\.env\),\r?\n    leanAdmin: isAdminEmail\(account\.email\),\r?\n/.test(ui));
  // the cast the page prices with is the very one its hidden field posts
  assert.ok(ui.includes("const postedCast = isStoryboard && !narrated && (cast.some((c) => c.faceUrl || c.voiceId) || !!thingPost) ? [...cast.map((c) => ({ name: c.name, faceUrl: c.faceUrl, voiceId: c.voiceId, ...(c.faceUrl && c.kind && c.kind !== \"person\" ? { kind: c.kind } : {}) })), ...(thingPost ? [thingPost] : [])] : null;"));
  assert.ok(ui.includes("{isStoryboard && !narrated && (cast.some((c) => c.faceUrl || c.voiceId) || !!thingPost) && <input type=\"hidden\" name=\"cast\" value={JSON.stringify([...cast.map((c) => ({ name: c.name, faceUrl: c.faceUrl, voiceId: c.voiceId, ...(c.faceUrl && c.kind && c.kind !== \"person\" ? { kind: c.kind"));
  // (read before its line would throw: lockVoices is declared before the quote)
  assert.ok(ui.indexOf("const [lockVoices, setLockVoices]") < ui.indexOf("const actedEngineOn = (key: FilmEngineKey) => priceEngineOfFilm("));
});
