/* WHAT EVERY FILM ENGINE COSTS, AND WHAT A SECOND ON IT IS SOLD FOR (2026-12-14 — app/lib/film-engine-costs.ts).
 *
 * The owner: "30% needs to be the deal" and "Engine type will need to change the specific token costs". One table; the price
 * derived from it (cost ÷ 0.70 ÷ the annual token, up to the next half token); the page's quote and the action's charge from
 * the engine the film's job carries; a film made on a cheaper engine than it was quoted on given the difference back, and
 * never charged more than its quote; an engine whose cost is not verified priced from the higher figure, operators only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  RETIRED_ENGINES, TRIAL_ENGINES, DEFAULT_PRICE_ENGINE, FILM_ENGINE_COSTS, PRICE_ENGINE_KEYS, VEO_LIST_HIGHER, VEO_LIST_REMEMBERED, engineOfferedTo, engineRate, engineRefundOwed,
  priceEngineOf, priceEngineOfJob, ranEngineOf, tokensPerSecondFor, STORY_FIXED, toldFloor, type PriceEngineKey,
} from "../app/lib/film-engine-costs.ts";
import { FILM_TOKENS_PER_SECOND, filmQuote, rateFor, secondsFor, tokensAt, tokensFor } from "../app/lib/film-length.ts";
import { FILM_ENGINE_OPTIONS, engineJobFields, type FilmEngineKey } from "../app/lib/film-engine-choice.ts";
import { LEAN_ENGINES } from "../app/lib/lean-scenes.ts";
import { TRIAL_DIALOGUE_ENGINES } from "../app/lib/fal-video-body.ts";
import { MOTION_USD_PER_SECOND } from "../app/lib/story-motion.ts";
import { PROFIT_SHARE, TOKEN_VALUE_ANNUAL } from "../app/lib/plan-config.ts";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (...p: string[]) => fs.readFileSync(path.join(root, ...p), "utf8").split(String.fromCharCode(13, 10)).join(String.fromCharCode(10));
const between = (s: string, a: string, b: string) => { const i = s.indexOf(a); assert.ok(i >= 0, a); const j = s.indexOf(b, i + a.length); assert.ok(j > i, b); return s.slice(i, j); };
const ACTED = PRICE_ENGINE_KEYS.filter((k) => FILM_ENGINE_COSTS[k].telling === "acted");

test("ONE TABLE: every engine a film can be made on is in it, with the list price its own file says", () => {
  // every engine the Engine step can put on a job, the two lean engines, the three on trial, and a told story's two
  for (const o of FILM_ENGINE_OPTIONS) assert.ok(priceEngineOf(o.key), o.key);
  for (const k of Object.keys(LEAN_ENGINES)) assert.ok(priceEngineOf(k), k);
  for (const k of Object.keys(TRIAL_DIALOGUE_ENGINES)) assert.ok(priceEngineOf(k), k);
  assert.deepEqual([...PRICE_ENGINE_KEYS].sort(), ["kling3", "kling4", "kling4720", "kling4flash", "pixverse6", "seedance15", "seedance25", "seedance25720", "stills", "storymotion", "veo", "wan26f", "wan30", "wan30720"]);
  assert.deepEqual(DEFAULT_PRICE_ENGINE, { acted: "kling4", narrated: "storymotion", still: "stills" });
  // the list prices are the engines' own (the table is a leaf, so it writes them again — held equal here)
  assert.equal(FILM_ENGINE_COSTS.kling4.list, LEAN_ENGINES.kling4.perSecond);
  assert.equal(FILM_ENGINE_COSTS.kling4flash.list, LEAN_ENGINES.kling4flash.perSecond);
  for (const k of ["pixverse6", "wan26f"] as const) assert.equal(FILM_ENGINE_COSTS[k].list, TRIAL_DIALOGUE_ENGINES[k].perSecond, k);
  assert.equal(FILM_ENGINE_COSTS.storymotion.list, MOTION_USD_PER_SECOND);
  assert.ok(read("app", "lib", "film-dialogue.server.ts").includes("fal O3 pro $0.14"), "Kling 3 Omni pro's list price, where the engine is");
  assert.equal(FILM_ENGINE_COSTS.kling3.list, 0.14);
  // …and the Engine step shows the table's own figure for the two that have no other home
  for (const o of FILM_ENGINE_OPTIONS) assert.equal(o.perSecond, FILM_ENGINE_COSTS[o.key].list, o.key);
  // a film second never costs less than the engine's own second, and every row says where its figure is from
  for (const k of PRICE_ENGINE_KEYS) {
    const c = FILM_ENGINE_COSTS[k];
    assert.equal(c.key, k);
    assert.ok(c.film > 0 && c.film >= c.list, k);
    assert.ok(c.source.length > 20 && c.name, k);
  }
  // the costs film-length.ts's note counted, to the cent: acted on Kling 4, told moving, told over stills
  assert.equal(FILM_ENGINE_COSTS.kling4.film, 0.245);
  assert.ok(Math.abs(FILM_ENGINE_COSTS.storymotion.film - 0.08) < 0.005);
  assert.ok(Math.abs(FILM_ENGINE_COSTS.stills.film - 0.029) < 0.005);
  // TWO RECORDS DISAGREE about today's engine on Kling 3 ($0.18 a film second against $17–20 a finished minute): the higher
  assert.ok(Math.abs(FILM_ENGINE_COSTS.kling3.film - 20 / 60) < 0.0001);
  assert.ok(FILM_ENGINE_COSTS.kling3.film > 0.18);
});

test("THE PRICE IS DERIVED: cost ÷ 0.70 ÷ the annual token, UP to the next half token — for every engine, 30% is left", () => {
  assert.equal(PROFIT_SHARE, 0.3);
  assert.equal(TOKEN_VALUE_ANNUAL, 0.036);
  for (const k of PRICE_ENGINE_KEYS) {
    const cost = FILM_ENGINE_COSTS[k].film, rate = engineRate(k);
    assert.equal(rate, tokensPerSecondFor(cost), k);
    assert.equal((rate * 2) % 1, 0, `${k}: a half token`);
    assert.ok(rate * TOKEN_VALUE_ANNUAL * (1 - PROFIT_SHARE) >= cost - 1e-9, `${k}: ${rate} tokens a second leaves 30% over $${cost}`);
    assert.ok((rate - 0.5) * TOKEN_VALUE_ANNUAL * (1 - PROFIT_SHARE) < cost, `${k}: and half a token less would not`);
  }
  // what that comes to today
  assert.deepEqual(Object.fromEntries(PRICE_ENGINE_KEYS.map((k) => [k, engineRate(k)])), {
    kling4: 10, kling4flash: 4.5, kling4720: 7, seedance25: 47, seedance25720: 19.5, wan30: 9, wan30720: 5, kling3: 13.5, veo: 44.5, seedance15: 9, pixverse6: 9.5, wan26f: 9, storymotion: 3.5, stills: 1.5,
  });
  assert.equal(tokensPerSecondFor(0), 0);
  assert.equal(tokensPerSecondFor(0.0252), 1, "exactly a token is a token");
  // the three rates of film-length.ts ARE the table's, for the engine each telling is made on when nobody picks
  assert.deepEqual(FILM_TOKENS_PER_SECOND, { acted: engineRate("kling4"), narrated: engineRate("storymotion"), still: engineRate("stills") });
  const src = read("app", "lib", "film-engine-costs.ts");
  assert.ok(src.includes("return Math.ceil((c / (1 - PROFIT_SHARE) / TOKEN_VALUE_ANNUAL) * 2 - 1e-9) / 2;"));
});

test("EVERY ENGINE × EVERY TELLING: what is charged × $0.036 × 0.70 is never under what the film costs", () => {
  const tellings = [
    { way: "acted" as const, still: false, rung: "acted" as const },
    { way: "narrated" as const, still: false, rung: "narrated" as const },
    { way: "narrated" as const, still: true, rung: "still" as const },
  ];
  for (const engine of [undefined, ...PRICE_ENGINE_KEYS]) for (const tl of tellings) for (const n of [1, 3, 4, 6, 13, 32]) {
    const q = filmQuote({ way: tl.way, still: tl.still, scenes: n, engine });
    // the engine it is priced on is one that MAKES this telling: the one named for an acted film, else the telling's own
    assert.equal(FILM_ENGINE_COSTS[q.engine].telling, tl.rung, `${engine} ${tl.rung}`);
    if (tl.rung === "acted" && engine && FILM_ENGINE_COSTS[engine].telling === "acted") assert.equal(q.engine, engine);
    else assert.equal(q.engine, DEFAULT_PRICE_ENGINE[tl.rung]);
    assert.equal(q.rate, engineRate(q.engine));
    // (a TOLD story is never under its floor — its seconds' cost and one place sheet, ÷ 0.70: film-engine-costs.ts → toldFloor)
    const told = tl.way === "narrated";
    assert.equal(q.tokens, Math.max(tokensAt(q.rate, q.seconds), told ? tokensAt(1, toldFloor(q.engine, q.seconds)) : 0));
    assert.ok(q.tokens * TOKEN_VALUE_ANNUAL * (1 - PROFIT_SHARE) >= q.seconds * FILM_ENGINE_COSTS[q.engine].film + (told ? STORY_FIXED : 0) - 1e-9, `${engine} ${tl.rung} ${n}`);
    assert.equal(q.tokens % 5, 0);
  }
  // a written lean script is priced by the seconds it runs, at its engine's rate; a music video at the acted rate
  assert.deepEqual(filmQuote({ way: "acted", scenes: 4, runSeconds: 18, engine: "kling4flash" }), { tokens: 85, seconds: 18, rung: "acted", rate: 4.5, engine: "kling4flash" });
  assert.equal(filmQuote({ way: "acted", scenes: 3, mvSeconds: 30, engine: "veo" }).rate, engineRate("kling4"));
  // the same four shots, engine by engine: the price moves with the engine
  const four = Object.fromEntries(ACTED.map((k) => [k, filmQuote({ way: "acted", scenes: 4, engine: k }).tokens]));
  assert.deepEqual(four, { kling4: 230, kling4flash: 105, kling4720: 165, seedance25: 1085, seedance25720: 450, wan30: 210, wan30720: 115, kling3: 315, veo: 1025, seedance15: 210, pixverse6: 220, wan26f: 210 });
  assert.equal(rateFor("acted", "nonsense").engine, "kling4");
  assert.equal(tokensFor("acted", 23), 230);
});

test("THE ENGINE A JOB IS PRICED ON is read from the fields the job carries", () => {
  assert.equal(priceEngineOfJob({ narrated: true }), "storymotion");
  assert.equal(priceEngineOfJob({ narrated: true, still: true, filmEngine: "veo", dialogueEngine: "veo" }), "stills");
  assert.equal(priceEngineOfJob({ narrated: false }), "kling4");
  assert.equal(priceEngineOfJob({ narrated: false, dialogueEngine: "kling3" }), "kling4", "the camera's default name is not a pick: the lean path is Kling 4");
  assert.equal(priceEngineOfJob({ narrated: false, dialogueEngine: "veo" }), "veo");
  for (const o of FILM_ENGINE_OPTIONS) assert.equal(priceEngineOfJob({ narrated: false, ...engineJobFields(o.key) }), o.key, o.key);
  // an engine on trial is what today's path films on, whatever else is said
  assert.equal(priceEngineOfJob({ narrated: false, filmEngine: "kling4", filmTrialEngine: "wan26f", dialogueEngine: "veo" }), "wan26f");
  // a told story's engine is no acted film's
  assert.equal(priceEngineOfJob({ narrated: false, filmEngine: "stills" }), "kling4");
});

test("THE QUOTE IS THE CHARGE: the page and the action ask the same function with the same fields, engine by engine", () => {
  const ui = read("app", "routes", "web.film.tsx");
  const action = between(ui, 'if (intent === "film" || intent === "drawFilmSeeds") {', 'return json({ error: tr(lang, "Unknown action.") });');
  // THE ACTION: the engine fields are built from picks it has checked, put on the job AS THEY ARE, and the price is read from them
  assert.ok(action.includes('const jobEngine = { dialogueEngine, ...(filmTrialEngine ? { filmTrialEngine } : {}), ...(engineJob || {}), ...(storyEngine ? { filmStoryEngine: storyEngine.id } : {}) };'));
  assert.ok(action.includes("        ...jobEngine, filmAspect,"), "what the job carries");
  const q = between(action, "    const quote = filmQuote({", "    const cost = ");
  // (the engine is read once, just above the quote, so the run can be timed as that engine films it — the review, 12-19)
  assert.ok(action.includes("    const quoteEngine = priceEngineOfFilm({ narrated, ...jobEngine, photoreal: !tmpl.drawn && !tmpl.cartoon && !tmpl.sing, cast: cast || null, lockVoices: !!cast && filmLockVoices, leanMode: leanMode(process.env), admin: isAdminEmail(account.email), script: scriptScenes,"), "what the charge reads (tests/lean-fallback-1214.test.ts)");
  assert.ok(q.includes("      engine: quoteEngine,"));
  assert.ok(action.indexOf("const jobEngine = ") < action.indexOf("    const quoteEngine = ") && action.indexOf("    const quoteEngine = ") < action.indexOf("    const quote = filmQuote({"));
  assert.ok(action.indexOf("const jobEngine = ") < action.indexOf("    const quote = filmQuote({"));
  assert.ok(!/form[.]get[(]"(cost|price|rate|quotedEngine|tokens)"[)]/.test(action), "no price is read from the page");
  // …and the job keeps what it was quoted on, for the settling
  assert.ok(action.includes("...(filmPriced ? { quotedEngine: quote.engine, quotedSeconds: quote.seconds } : {}),"));
  // THE PAGE: the same fields — the Engine step's pick through engineJobFields, else the camera
  assert.ok(ui.includes("const actedEngineOn = (key: FilmEngineKey) => priceEngineOfFilm({ narrated: false, ...(d.engineChoice ? engineJobFields(key) : { dialogueEngine }), photoreal: !tmpl?.drawn && !tmpl?.cartoon && !tmpl?.sing, cast: postedCast, lockVoices: !!postedCast && lockVoices && cast.some((c) => c.voiceId), leanMode: d.leanMode, admin: d.leanAdmin, leanCustom: d.leanCustom, ownFigures: d.ownFigures, script: priceScript?.scenes || null });"));
  const pq = between(ui, "  const quoteNow = filmQuote({", "  const cost = d.filmPriced");
  assert.ok(pq.includes("engine: narrated ? toldEngine : actedEngine,"));
  assert.ok(ui.includes("rate: String(quoteNow.rate), cost: cost.toLocaleString(\"en-US\"),"), "the line under Generate says the engine's own rate");
  assert.ok(!ui.includes("FILM_TOKENS_PER_SECOND"), "the page types no rate of its own");
  for (const line of [
    "const lenTokens = (n: number) => filmQuote({ way: lenWay, still: lenStill, scenes: n, per: lenPer, engine: actedEngine, ...(lenOneTake ? { runSeconds: lenSecs(n) } : {}) }).tokens;",
    "scenes: n, per: o.acted ? undefined : o.per, engine: actedEngine, ...(o.acted && Number(secs) > 0 && d.leanOneTake && madeLean(String(actedEngine)) ? { runSeconds: Number(secs) } : {}) }).tokens : estimateFilmTokens(n);",
  ]) assert.ok(ui.includes(line), line);
  // WORKED THROUGH, for every engine and both kinds of account: what the page quotes is what the action takes
  for (const admin of [false, true]) for (const choice of [false, true]) for (const pick of FILM_ENGINE_OPTIONS.map((o) => o.key)) for (const camera of ["kling3", "veo"] as const) {
    // (the page never holds a pick this account is not offered: the list is filtered, the Veo button and the restores gated)
    if (!engineOfferedTo(pick, admin) || !engineOfferedTo(camera, admin)) continue;
    const pageFields = choice ? engineJobFields(pick) : { dialogueEngine: camera };
    const page = filmQuote({ way: "acted", scenes: 4, engine: priceEngineOfJob({ narrated: false, ...pageFields }) });
    // the action: the camera it accepts, then the pick it accepts, spread over it
    const dialogueEngine = (choice ? engineJobFields(pick).dialogueEngine : camera) === "veo" && engineOfferedTo("veo", admin) ? "veo" : "kling3";
    const engineJob = choice && engineOfferedTo(pick, admin) ? engineJobFields(pick) : null;
    const jobEngine = { dialogueEngine, ...(engineJob || {}) };
    const charged = filmQuote({ way: "acted", scenes: 4, engine: priceEngineOfJob({ narrated: false, ...jobEngine }) });
    assert.deepEqual(page, charged, `${admin} ${choice} ${pick} ${camera}`);
  }
  // the rooms' per-second figure, the Archive's "tell it again" and the builder's slider all go through filmQuote / tokensFor
  assert.ok(read("app", "lib", "story-translate.ts").includes("return filmQuote({ way: \"narrated\", still: storyIsStill(m) || !o.motion, scenes: n, per: NARRATOR_PACE[str(m.narrator)] }).tokens;"));
  assert.ok(read("app", "lib", "film-rooms.ts").includes("const tokens = charged > 0 ? charged : Number(o.rate) > 0 ? tokensAt(Number(o.rate), seconds) : tokensFor(priceWay(way, !o.acted && !!o.still), seconds);"));
});

test("AN ENGINE WHOSE COST IS NOT VERIFIED: priced from the higher figure, and an operator's only", () => {
  const unverified = PRICE_ENGINE_KEYS.filter((k) => !FILM_ENGINE_COSTS[k].verified);
  assert.deepEqual(unverified, ["veo"]);
  assert.ok(VEO_LIST_HIGHER > VEO_LIST_REMEMBERED);
  assert.equal(FILM_ENGINE_COSTS.veo.list, VEO_LIST_HIGHER);
  assert.ok(FILM_ENGINE_COSTS.veo.source.includes("NOT read"));
  for (const k of PRICE_ENGINE_KEYS) {
    // (…and one TAKEN OFF — the owner, 2026-12-14: "remove veo." — is offered to nobody, an operator included)
    assert.equal(engineOfferedTo(k, true), !RETIRED_ENGINES.includes(k), k);
    assert.equal(engineOfferedTo(k, false), FILM_ENGINE_COSTS[k].verified && !RETIRED_ENGINES.includes(k) && !TRIAL_ENGINES.includes(k), k);
  }
  assert.equal(engineOfferedTo("kling5", true), false);
  const ui = read("app", "routes", "web.film.tsx");
  // the action takes Veo — as the camera or as the Engine step's pick — only from an operator
  assert.ok(ui.includes('const dialogueEngine = ((form.get("dialogueEngine") as string) || "").trim() === "veo" && engineOfferedTo("veo", isAdminEmail(account.email)) ? "veo" : "kling3";'));
  assert.ok(ui.includes('&& filmEngineOf(form.get("filmEngine")) && engineOfferedTo(filmEngineOf(form.get("filmEngine")), isAdminEmail(account.email))'));
  // the page: the loader says so, the Veo button and the Engine step's list follow it, and a kept draft cannot bring Veo back
  assert.ok(ui.includes("    unverifiedEngines: engineOfferedTo(\"veo\", isAdminEmail(account.email)),"));
  assert.ok(ui.includes('{d.unverifiedEngines && <button type="button" className={`mm-told${dialogueEngine === "veo" ? " on" : ""}`}'));
  assert.ok(ui.includes("{FILM_ENGINE_OPTIONS.filter((o) => engineOfferedTo(o.key, d.leanAdmin)).map((o) => ("));
  assert.ok(ui.includes('if (!isNarr && s.engine && (s.engine !== "veo" || d.unverifiedEngines)) { setDialogueEngine(s.engine); done.voice = true; }'));
  assert.ok(ui.includes('if ((pk.engine === "veo" && d.unverifiedEngines) || pk.engine === "kling3") setDialogueEngine(pk.engine);'));
  assert.equal(ui.split('setDialogueEngine("veo")').length - 1, 1, "one way to pick Veo, and it is gated");
});

test("MADE ON ANOTHER ENGINE: the cheaper of quoted and run is what is kept — never a token above the quote", () => {
  for (const quoted of PRICE_ENGINE_KEYS) for (const ran of PRICE_ENGINE_KEYS) for (const seconds of [6, 23, 57, 300]) {
    const charged = tokensAt(engineRate(quoted), seconds);
    const owed = engineRefundOwed({ charged, seconds, quoted, ran }, tokensAt);
    assert.ok(owed >= 0 && owed <= charged, `${quoted} → ${ran}`);
    const kept = charged - owed;
    assert.ok(kept <= charged, "never above the quote");
    // (…and a TOLD story made as a told story is never worth less than its floor — toldFloor, 2026-12-14)
    const told = FILM_ENGINE_COSTS[quoted].telling !== "acted" && FILM_ENGINE_COSTS[ran].telling !== "acted";
    const by = engineRate(ran) < engineRate(quoted) ? ran : quoted;
    assert.equal(kept, Math.min(charged, Math.max(tokensAt(engineRate(ran), seconds), told ? tokensAt(1, toldFloor(by, seconds)) : 0)), `${quoted} → ${ran} ${seconds}s: the cheaper of the two`);
    if (engineRate(ran) >= engineRate(quoted)) assert.equal(owed, 0, `${quoted} → ${ran}: a dearer engine takes nothing more`);
  }
  // a lean film that fell back to today's engine (dearer by the table): the quote stands
  assert.equal(engineRefundOwed({ charged: 230, seconds: 23, quoted: "kling4", ran: "kling3" }, tokensAt), 0);
  // a drawn film quoted on Kling 4 and made on Seedance 1.5: 23 s at 9 is 210 — 20 go back
  assert.equal(engineRefundOwed({ charged: 230, seconds: 23, quoted: "kling4", ran: "seedance15" }, tokensAt), 20);
  // a told story none of whose pictures moved is a story over stills: 57 s at 1.5 is 90 — 110 of 200 go back
  assert.equal(engineRefundOwed({ charged: 200, seconds: 57, quoted: "storymotion", ran: "stills" }, tokensAt), 110);
  // nothing known, nothing owed
  for (const bad of [{ charged: 230, seconds: 23, quoted: "kling4", ran: "" }, { charged: 230, seconds: 23, quoted: "", ran: "kling3" }, { charged: 0, seconds: 23, quoted: "kling4", ran: "wan26f" }, { charged: 230, seconds: 0, quoted: "kling4", ran: "wan26f" }]) {
    assert.equal(engineRefundOwed(bad, tokensAt), 0);
  }
  // what a finished piece says it was made on
  assert.equal(ranEngineOf({ kind: "testmovie", engine: "kling3", lean: { engine: "kling4" } }), "kling4");
  assert.equal(ranEngineOf({ kind: "testmovie", engine: "kling3", lean: { engine: "kling4flash" } }), "kling4flash");
  assert.equal(ranEngineOf({ kind: "testmovie", engine: "kling3", host: "fal" }), "kling3");
  assert.equal(ranEngineOf({ kind: "testmovie", engine: "veo" }), "veo");
  assert.equal(ranEngineOf({ kind: "testmovie", engine: "trial:seedance15" }), "seedance15");
  assert.equal(ranEngineOf({ kind: "narrated", motion: { scenes: 5, of: 6 } }), "storymotion");
  assert.equal(ranEngineOf({ kind: "narrated", motion: { scenes: 0, of: 6 } }), "stills");
  assert.equal(ranEngineOf({ kind: "narrated" }), "stills");
  assert.equal(ranEngineOf({ kind: "musicvideo" }), "");
  assert.equal(ranEngineOf(null), "");
  // the records ranEngineOf reads are the ones the engines write
  assert.ok(read("app", "lib", "lean-scenes.server.ts").includes("engine: engine.key, model: engine.model,"));
  assert.ok(read("app", "lib", "film-dialogue.server.ts").includes("scenes: clips.length, aspect, engine: dialogueEngine, voicesLocked, captions: captioned,"));
  assert.ok(read("app", "lib", "narrated-story.server.ts").includes("...(motion ? { motion: { engine: motionEngineName, scenes: motion.clips.filter(Boolean).length,"));
  // THE WORKER settles a finished film once: claim, credit, then the amount — which a later failure's refund subtracts
  const q = read("app", "lib", "job-queue.server.ts");
  const settle = between(q, "async function settleFilmEngine(", "/** Refund a terminally-failed pre-paid job EXACTLY ONCE.");
  assert.ok(settle.includes('if (p.freeGen || !p.prePaid || p.ckFilmEngineRefunded || typeof p.quotedEngine !== "string") return;'));
  assert.ok(settle.includes("const owed = meta.kind === \"musicvideo\" ? mvRefundOwed({ engine: meta.mvEngine, backupSeconds: meta.backupSeconds, charged }) : engineRefundOwed({ charged, seconds: Number(p.quotedSeconds) || 0, quoted: p.quotedEngine, ran, delivered: ranSecondsOf(meta), moved: movedSecondsOnRecord(meta) }, tokensAt);"));
  const claim = settle.indexOf("await checkpointJob(jobId, { ckFilmEngineRefunded: true });"), credit = settle.indexOf("await refundTokens(o.shopId, owed,"), noted = settle.indexOf("await checkpointJob(jobId, { ckFilmEngineRefundedAmount: owed });");
  assert.ok(claim > 0 && credit > claim && noted > credit, "claim, credit, record");
  assert.ok(!settle.includes("spendTokens"), "the settling never takes a token");
  assert.ok(!q.includes("spendTokens"), "…and nothing in the worker does");
  assert.ok(q.includes("(typeof p.ckFilmEngineRefundedAmount === \"number\" && p.ckFilmEngineRefundedAmount > 0 ? p.ckFilmEngineRefundedAmount : 0);"));
  assert.ok(q.includes("        await settleFilmEngine({ assetId: filmAssetId, shopId, payload });"));
  assert.ok(q.indexOf("await settleFilmEngine({") > q.indexOf("filmAssetId = await generateTestMovie(await testMovieOpts(shopId, payload));"));
});
