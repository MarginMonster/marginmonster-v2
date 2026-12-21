/* THE REFERENCE ENGINES AND THEIR BENCH (2026-12-14 — film-engine-costs.ts → REF_ENGINES, ref-engines.ts,
 * routes/web.lab.engines.tsx). The owner: "get custom creatures and avatars on there. all systems available. we need the
 * main 3-4 ai providers that can do things like this applicable to all systems also" and "seedance being popular needs to
 * be there". One list of the engines that hold a cast from reference pictures — what each can do, what it costs, where
 * that was read; priced by the same 30% function as every film; one take asked of any of them the way its own page says;
 * and an admin-only bench that shows a provider's refusal word for word and never asks again. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MOTION_STRETCH_MAX } from "../app/lib/story-motion.ts";
import {
  FIXED_LENGTH_SCENE, RETIRED_ENGINES, STORY_STRETCH, engineOfferedTo, refSold,
  FILM_ENGINE_COSTS, LEAN_EXTRA, MAKER_NEEDS, REF_ENGINES, REF_ENGINE_KEYS, REF_READ, engineRate, refEngineCost, refEngineLacks, refEngineOf,
  refEngineOfferedTo, refEngineRate, refEnginesFor, refListPrice, refResolution, tokenPricedSecond, tokensPerSecondFor,
} from "../app/lib/film-engine-costs.ts";
import { REF_BODY_KNOWN, falQueueUrl, refQueueUrls, refTake, refTakeTokens, refVideoUrl, refWord } from "../app/lib/ref-engines.ts";
import { BENCH_KLING4_ENDPOINTS, benchBody } from "../app/lib/kling-bench.ts";
import { PROFIT_SHARE, TOKEN_VALUE_ANNUAL } from "../app/lib/plan-config.ts";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (...p: string[]) => fs.readFileSync(path.join(root, ...p), "utf8").split(String.fromCharCode(13, 10)).join(String.fromCharCode(10));
// (the owner, 2026-12-14: "no wan only seedance high qualities + veo", then "remove veo.")
const OFFERED = ["kling4", "seedance25"] as const;
// the human in every take here is the owner's own avatar
const DANIEL = "/renders/daniel-o0.webp";
const STILL = "/renders/scene-01.jpg";
const take = (engine: string, over: Record<string, unknown> = {}) => refTake({ engine, prompt: "Daniel looks up from the desk and smiles.", refs: [DANIEL], seconds: 8, aspect: "9:16", ...over });

test("THE LIST: the engines the owner asked for are offered, the rest are recorded and not offered", () => {
  assert.deepEqual(REF_ENGINE_KEYS.filter((k) => REF_ENGINES[k].offered), [...OFFERED]);
  assert.deepEqual(REF_ENGINE_KEYS.filter((k) => !REF_ENGINES[k].offered).sort(), ["happywan", "kling4flash", "minimaxh3", "omniflash12", "pixversec1", "seedance20fast", "seedance20mini", "seedance25flash", "veo31ref", "wan30", "wan30prime"]);
  assert.match(REF_READ, /^2026-12-14$/);
  const endpoints = new Set<string>();
  for (const k of REF_ENGINE_KEYS) {
    const e = REF_ENGINES[k];
    assert.equal(e.key, k);
    assert.ok(e.name && e.source.startsWith("fal.ai/models/"), `${k}: where its price was read`);
    assert.ok(e.endpoint.endsWith("/reference-to-video"), `${k}: a reference-to-video endpoint`);
    assert.ok(e.source.includes(e.endpoint), `${k}: its source is its own endpoint's page`);
    assert.ok(!endpoints.has(e.endpoint), `${k}: its own endpoint`);
    endpoints.add(e.endpoint);
    const res = Object.keys(e.prices);
    assert.ok(res.length > 0, `${k}: a price`);
    for (const r of res) assert.ok((e.prices as Record<string, number>)[r] > 0, `${k} ${r}`);
    assert.ok(res.includes(e.resolution), `${k}: its own resolution is priced`);
    assert.ok(e.caps.refImages >= 1 && e.caps.minSeconds >= 1 && e.caps.maxSeconds >= e.caps.minSeconds && e.caps.aspects.length > 0, `${k}: its flags`);
    assert.ok(e.caps.aspects.includes("9:16") && e.caps.aspects.includes("16:9"), `${k}: tall and wide`);
    assert.ok(["unknown", "yes", "no"].includes(e.caps.realFace), k);
  }
  // Kling's two are the lean path's own endpoints and prices
  assert.deepEqual([REF_ENGINES.kling4.endpoint, REF_ENGINES.kling4flash.endpoint], [...BENCH_KLING4_ENDPOINTS]);
  assert.equal(refListPrice("kling4"), FILM_ENGINE_COSTS.kling4.list);
  assert.equal(refListPrice("kling4flash"), FILM_ENGINE_COSTS.kling4flash.list);
  // the token-priced engine's second is arithmetic on the page's own figure
  assert.equal(tokenPricedSecond(1280, 720, 0.007), 0.1512);
  assert.equal(REF_ENGINES.seedance20mini.prices["720p"], 0.1512);
  assert.equal(refEngineOf("wan30"), "wan30");
  assert.equal(refEngineOf("toString"), "");
  assert.equal(refEngineOf(7), "");
});

test("THE PRICE: the same 30% function, on every engine, at every resolution, for both uses", () => {
  for (const k of REF_ENGINE_KEYS) {
    for (const r of Object.keys(REF_ENGINES[k].prices)) {
      for (const use of ["acted", "narrated"] as const) {
        const cost = refEngineCost(k, use, r), rate = refEngineRate(k, use, r);
        assert.ok(cost > refListPrice(k, r, use === "acted"), `${k} ${r} ${use}: a film second costs more than the engine's own`);
        assert.equal(rate, tokensPerSecondFor(cost), `${k} ${r} ${use}`);
        assert.equal(rate * 2, Math.round(rate * 2), `${k} ${r} ${use}: a half token`);
        const sold = rate * TOKEN_VALUE_ANNUAL;
        assert.ok((sold - cost) / sold >= PROFIT_SHARE - 1e-9, `${k} ${r} ${use}: ${rate} tokens leaves ${(((sold - cost) / sold) * 100).toFixed(1)}%`);
      }
    }
  }
  // an acted second on Kling is what an acted film already costs: one price for one engine
  assert.equal(refEngineCost("kling4", "acted"), FILM_ENGINE_COSTS.kling4.film);
  assert.equal(refEngineRate("kling4", "acted"), engineRate("kling4"));
  assert.equal(refEngineRate("kling4flash", "acted"), engineRate("kling4flash"));
  assert.equal(refEngineCost("wan30", "acted", "720p"), Math.round((0.1 + LEAN_EXTRA) * 10000) / 10000);
  // a resolution an engine does not make is priced as its own, never as nothing
  assert.equal(refResolution("kling4flash", "4k"), "720p");
  assert.equal(refResolution("wan30", "480p"), "480p");
  assert.ok(refEngineRate("kling4flash", "acted", "4k") > 0);
  // the figures a report quotes
  assert.deepEqual([refEngineRate("kling4", "acted"), refEngineRate("seedance25", "acted", "720p"), refEngineRate("seedance25", "acted", "1080p")], [10, 19.5, 47]);
  assert.deepEqual([refEngineRate("kling4", "narrated"), refEngineRate("seedance25", "narrated", "720p"), refEngineRate("seedance25", "narrated", "1080p")], [11.5, 21, 50]);
  // a told scene is asked for WITHOUT sound: an engine that charges less for that is priced by it — and one that makes a
  // single length is priced as if every scene were short (it is paid its whole length for each)
  assert.equal(refListPrice("veo31ref", "1080p", false), 0.2);
  assert.equal(refListPrice("seedance25", "720p", false), 0.473);
  assert.equal(refEngineCost("veo31ref", "narrated"), Math.round((0.2 * (8 / FIXED_LENGTH_SCENE) + 0.0315) * 10000) / 10000); // (pictures, the rest, and the action lines)
  assert.equal(STORY_STRETCH, MOTION_STRETCH_MAX);
});

test("WHO IS OFFERED WHAT: an engine not offered, or not verified, is an operator's alone", () => {
  for (const k of REF_ENGINE_KEYS) {
    assert.equal(refEngineOfferedTo(k, true), true, k);
    assert.equal(refEngineOfferedTo(k, false), REF_ENGINES[k].offered && REF_ENGINES[k].verified, k);
  }
  // …and at the sizes it is sold at: Seedance 2.5's "high qualities", Kling 4 as films are made today
  assert.deepEqual([...refSold("seedance25")], ["720p", "1080p"]);
  assert.deepEqual([...refSold("kling4")], ["720p", "1080p"]); // (the owner, 2026-12-15: "Needs the Kling 4 720… also")
  assert.deepEqual(["480p", "720p", "1080p", "4k"].map((r) => refEngineOfferedTo("seedance25", false, r)), [false, true, true, false]);
  assert.equal(refEngineOfferedTo("kling4", false, "720p"), true);
  for (const k of ["veo31ref", "wan30", "seedance20mini", "seedance25flash", "kling4flash"]) assert.equal(refEngineOfferedTo(k, false), false, k);
  // the acted "Veo 3" of the Engine step is taken off for everybody, an operator included; its price line stays
  // (…and Seedance 1.5 Pro, which fal removed on 2026-11-11: tests/removed-endpoints-1214.test.ts)
  assert.deepEqual([...RETIRED_ENGINES], ["veo", "seedance15"]);
  assert.equal(engineOfferedTo("veo", true), false);
  assert.ok(FILM_ENGINE_COSTS.veo.film > 0);
  assert.equal(REF_ENGINES.omniflash12.verified, false, "its page leaves token charges unpriced");
  assert.equal(refEngineOfferedTo("omniflash12", false), false);
  assert.equal(refEngineOfferedTo("seedance25flash", false), false);
  assert.equal(refEngineOfferedTo("nope", true), false);
});

test("WHAT A MAKER NEEDS decides which engines it may offer — and no engine is offered a real face until it is settled", () => {
  for (const need of [MAKER_NEEDS.narrated, MAKER_NEEDS.actedScene, MAKER_NEEDS.oneTake, MAKER_NEEDS.houseCamera]) for (const admin of [false, true]) assert.deepEqual(refEnginesFor(need, admin), [...OFFERED]);
  assert.deepEqual(refEnginesFor({ ...MAKER_NEEDS.actedScene, startFrame: true }, false), ["kling4"]);
  assert.deepEqual(refEnginesFor({ ...MAKER_NEEDS.actedScene, boundVoices: 2 }, false), ["kling4"]);
  assert.deepEqual(refEnginesFor({ ...MAKER_NEEDS.actedScene, multiShot: true }, false), ["kling4"]);
  assert.equal(refEngineLacks("veo31ref", { seconds: 10 }), "8 seconds at most");
  assert.equal(refEngineLacks("veo31ref", { aspect: "1:1" }), "no 1:1");
  assert.equal(refEngineLacks("seedance25flash", { minSeconds: 3 }), "4 seconds at least");
  assert.equal(refEngineLacks("wan30", {}), "");
  // a real person's face: "yes" only where the bench has made a take of one (and says so); every other engine is
  // "unknown" and is offered for none
  for (const k of REF_ENGINE_KEYS) {
    assert.equal(REF_ENGINES[k].caps.realFace, k === "kling4" || k === "seedance25" ? "yes" : "unknown", k);
    assert.equal(!!REF_ENGINES[k].realFaceSource, REF_ENGINES[k].caps.realFace !== "unknown", k);
  }
  assert.ok(REF_ENGINES.seedance25.realFaceSource?.startsWith("bench take 2026-12-14"));
  assert.deepEqual(refEnginesFor({ realFace: true }, false), ["kling4", "seedance25"]);
  assert.equal(refEngineLacks("seedance25flash", { realFace: true }), "a real person's face is not settled on it");
});

test("ONE TAKE, asked of each engine the way its own page says", () => {
  for (const k of OFFERED) assert.ok(REF_BODY_KNOWN.includes(k), `${k}: every offered engine can be asked`);
  // Seedance 2.5 itself: the body its own page gives (read 2026-12-14) — pictures, a length said as a string, sound off
  const full = take("seedance25", { start: STILL, resolution: "1080p", audio: false });
  assert.ok(full.ok);
  assert.equal(full.take.endpoint, "bytedance/seedance-2.5/reference-to-video");
  assert.deepEqual(full.take.input, { prompt: "Daniel looks up from the desk and smiles.", image_urls: [STILL, DANIEL], resolution: "1080p", duration: "8", aspect_ratio: "9:16", generate_audio: false });
  assert.equal(full.take.cost, 9.31);
  const k4 = take("kling4", { start: STILL });
  assert.ok(k4.ok);
  assert.deepEqual(k4.take.input, { prompt: "Daniel looks up from the desk and smiles.", duration: 8, start_image_url: STILL, image_urls: [DANIEL], resolution: "1080p", aspect_ratio: "9:16" });
  assert.equal(k4.take.endpoint, "kling/v4/reference-to-video");
  assert.equal(k4.take.cost, 1.88);
  const flash = take("kling4flash");
  assert.ok(flash.ok);
  assert.deepEqual(flash.take.input, { prompt: "Daniel looks up from the desk and smiles.", duration: 8, image_urls: [DANIEL], resolution: "720p", aspect_ratio: "9:16" });
  // Seedance: its length is a string; a start still is its FIRST reference
  const sd = take("seedance25flash", { start: STILL, resolution: "480p" });
  assert.ok(sd.ok);
  assert.deepEqual(sd.take.input, { prompt: "Daniel looks up from the desk and smiles.", image_urls: [STILL, DANIEL], resolution: "480p", duration: "8", aspect_ratio: "9:16", generate_audio: true });
  assert.equal(sd.take.cost, 1.08);
  const mini = take("seedance20mini", { audio: false });
  assert.ok(mini.ok);
  assert.deepEqual(mini.take.input, { prompt: "Daniel looks up from the desk and smiles.", image_urls: [DANIEL], resolution: "720p", duration: "8", aspect_ratio: "9:16", generate_audio: false });
  // Wan: its own field names, a whole number of seconds
  const wan = take("wan30", { start: STILL, audio: false });
  assert.ok(wan.ok);
  assert.deepEqual(wan.take.input, { prompt: "Daniel looks up from the desk and smiles.", reference_image_urls: [STILL, DANIEL], resolution: "1080p", aspect_ratio: "9:16", duration: 8, audio: false });
  assert.equal(wan.take.cost, 1.6);
  const veo = take("veo31ref");
  assert.ok(veo.ok);
  assert.deepEqual(veo.take.input, { prompt: "Daniel looks up from the desk and smiles.", image_urls: [DANIEL], duration: "8s", aspect_ratio: "9:16", resolution: "1080p", generate_audio: true, auto_fix: false });
  assert.equal(veo.take.cost, 3.2);
  // how the words name a picture
  assert.equal(refWord("kling4", 1), "@Image1");
  assert.equal(refWord("seedance25flash", 2), "@Image2");
  assert.equal(refWord("wan30", 1), "Image 1");
  assert.equal(refWord("veo31ref", 1), "");
  // what the take would be sold for
  assert.deepEqual(refTakeTokens(wan.take, "narrated"), { rate: 10, cost: 1.93, tokens: 80 });
  assert.deepEqual(refTakeTokens(k4.take, "acted"), { rate: 10, cost: 1.96, tokens: 80 });
});

test("A TAKE AN ENGINE CANNOT MAKE IS REFUSED WITH THE REASON — never trimmed, clamped or quietly changed to fit", () => {
  const no = (r: ReturnType<typeof refTake>) => { assert.equal(r.ok, false); return r.ok ? "" : r.error; };
  assert.equal(no(take("veo31ref", { seconds: 10 })), "Veo 3.1: 8 seconds at most");
  assert.equal(no(take("veo31ref", { seconds: 5 })), "Veo 3.1: 8 seconds at least");
  assert.equal(no(take("seedance20mini", { seconds: 20 })), "Seedance 2.0 Mini: 15 seconds at most");
  assert.equal(no(take("wan30", { aspect: "21:9" })), "Wan 3.0: no 21:9");
  assert.equal(no(take("veo31ref", { refs: [DANIEL, DANIEL, DANIEL], start: STILL })), "Veo 3.1: takes 3 reference pictures, 4 asked");
  assert.equal(no(take("kling4", { refs: Array(10).fill(DANIEL), start: STILL })), "Kling 4: takes 10 reference pictures, 11 asked");
  assert.equal(no(take("kling4flash", { resolution: "1080p" })), "Kling 4 Flash: no 1080p (it makes 720p)");
  assert.equal(no(take("wan30", { refs: [] })), "a reference take needs at least one picture");
  assert.equal(no(take("wan30", { prompt: "  " })), "a take needs its words");
  assert.equal(no(take("wan30", { seconds: 0 })), "how many seconds?");
  assert.equal(no(take("sora")), "not an engine of the registry");
  assert.match(no(take("happywan")), /its request was not read off its page/);
});

test("A TAKE NAMES ONLY OUR FILES, and its answer is read the same way from every engine", () => {
  const t = take("seedance25flash", { start: STILL });
  assert.ok(t.ok);
  const ours = benchBody(t.take.input, "https://easymodeapp.com");
  assert.ok(ours.ok);
  assert.deepEqual(ours.input.image_urls, ["https://easymodeapp.com/renders/scene-01.jpg", "https://easymodeapp.com/renders/daniel-o0.webp"]);
  assert.equal(ours.input.prompt, "Daniel looks up from the desk and smiles.");
  const theirs = take("wan30", { refs: ["https://example.com/someone.jpg"] });
  assert.ok(theirs.ok);
  assert.equal(benchBody(theirs.take.input, "https://easymodeapp.com").ok, false, "someone else's picture is refused");
  assert.equal(refVideoUrl({ video: { url: "https://v3.fal.media/files/a/b.mp4" }, seed: 1 }), "https://v3.fal.media/files/a/b.mp4");
  assert.equal(refVideoUrl({ detail: [{ type: "content_policy_violation" }] }), "");
  assert.equal(refVideoUrl({ video: { url: "javascript:alert(1)" } }), "");
  assert.equal(refVideoUrl(null), "");
  assert.deepEqual(refQueueUrls("bytedance/seedance-2.5/flash/reference-to-video", "abc12345"), {
    status: "https://queue.fal.run/bytedance/seedance-2.5/requests/abc12345/status", response: "https://queue.fal.run/bytedance/seedance-2.5/requests/abc12345",
  });
  assert.equal(refQueueUrls("kling/v4/reference-to-video", "abc12345").status, "https://queue.fal.run/kling/v4/requests/abc12345/status");
  assert.equal(falQueueUrl("https://queue.fal.run/alibaba/wan-3.0/requests/x/status"), "https://queue.fal.run/alibaba/wan-3.0/requests/x/status");
  assert.equal(falQueueUrl("https://queue.fal.run.evil.test/x"), "");
  assert.equal(falQueueUrl("http://queue.fal.run/x"), "");
  assert.equal(falQueueUrl(undefined), "");
});

test("THE BENCH: operators only, our files only, capped — and a refusal is shown as it came and never asked again", () => {
  const page = read("app", "routes", "web.lab.engines.tsx");
  const loader = page.slice(page.indexOf("export const loader"), page.indexOf("export const action"));
  const action = page.slice(page.indexOf("export const action"), page.indexOf("type Run ="));
  // both doors are closed to every other account, before anything else is read
  assert.ok(loader.includes('if (!isAdminEmail(account.email)) throw json({ error: "Not found" }, { status: 404 });'));
  assert.ok(action.includes('if (!isAdminEmail(account.email)) return json({ error: "Not found" }, { status: 404 });'));
  assert.ok(action.indexOf("isAdminEmail(account.email)") < action.indexOf("request.formData()"));
  // an operator's own shop's avatars only
  assert.ok(loader.includes("const { roster, own } = await benchPeople(shop.id);") && page.includes('db.customAvatar.findMany({ where: { shopId, status: "ready" }'));
  // one take, built by the registry's builder, every file ours, under the cap
  // (…or, for a told-video candidate, by told-candidates.ts's — the same one submit: tests/told-candidates-1214.test.ts)
  assert.ok(action.includes("const refMade = cand ? null : refTake({"));
  assert.ok(action.includes("const body = benchBody(made.take.input, base);"));
  assert.ok(action.indexOf("submits >= BENCH_MAX_SUBMITS") < action.indexOf("fetch("));
  // ONE request to the provider a submit, and the result never sends another take: nothing is retried or reworded
  assert.equal(action.split('method: "POST"').length - 1, 1, "one submit");
  assert.equal(action.split("fetch(").length - 1, 3, "the submit, its status, its answer");
  assert.ok(!/retry|again|attempt|for \(|while \(/i.test(action.split("\n").filter((l) => !l.trim().startsWith("//")).join("\n")), "no loop, no second try");
  // the provider's own words go to the page whole
  assert.ok(action.includes("if (!res.ok) return json({ refused: true, http: res.status, raw: text.slice(0, 8000)"));
  assert.ok(action.includes("return json({ id, done: true, refused: !video, http: r.status, raw: text.slice(0, 8000), video });"));
  assert.ok(page.includes('{r.raw || "(the provider sent no words)"}'));
  // nothing is charged, nothing is saved, no job is queued
  for (const w of ["spendTokens", "refundTokens", "enqueue", "db.asset", "db.job", ".create(", ".update("]) assert.ok(!page.includes(w), w);
  // it is linked from nowhere a member sees
  const film = read("app", "routes", "web.film.tsx");
  assert.ok(!film.includes("/web/lab/engines"));
});

/* ---- A TOLD STORY MOVED ON A REFERENCE ENGINE --------------------------------------------------------------------------
 * Live, 2026-12-14: the stills hold the cast across scenes; what fails is MOTION from the still alone. So a scene is asked
 * for as: start = its still, references = each cast portrait, words = its action only — on Seedance 2.5 first — for an
 * operator's story only, priced by the engine (quote == charge), with the engine every member's story moves on unchanged. */
import { STORY_ENGINES, anyEngineOf, anyEngineRate, engineRefundOwed, priceEngineOfJob, ranEngineOf, storyEngineDefault, storyEngineFits, storyEngineFor, storyEngineOf, storyEnginePick, storyEngineRate, storyEngineToggleMode, storyEngineToggleOffered } from "../app/lib/film-engine-costs.ts";
import { SCENE_PORTRAITS_MAX, refScenePrompt, refSceneSeconds, refSceneTake } from "../app/lib/ref-engines.ts";
import { filmQuote, rateFor, tokensAt } from "../app/lib/film-length.ts";
import { STORY_MOTION_MODEL } from "../app/lib/story-motion.ts";

test("THE SWITCH: every told story moves on Kling 4; the pick is an operator's until the toggle is on; STORY_ENGINE=today is the way back", () => {
  assert.deepEqual(STORY_ENGINES.map((e) => e.id), ["story:kling4@720p", "story:kling4@1080p", "story:seedance25@720p", "story:seedance25@1080p"]);
  assert.deepEqual(STORY_ENGINES.map((e) => storyEngineRate(e)), [8, 11.5, 21, 50]);
  assert.deepEqual(storyEnginePick("seedance25"), { id: "story:seedance25@720p", key: "seedance25", resolution: "720p" });
  // on a job or a record only the whole word is a story engine: an acted engine's own name is never read as one
  for (const no of ["seedance25", "kling4", "seedance25@720p", "story:seedance25", "story:kling4"]) assert.equal(storyEngineOf(no), null, no);
  assert.equal(storyEngineOf("story:seedance25@1080p")?.id, "story:seedance25@1080p");
  // not a story engine: a size it is not sold at, an engine that is recorded only, anything else
  for (const no of ["seedance25@480p", "seedance25@4k", "seedance25@nope", "kling4@4k", "veo31ref", "wan30", "seedance25flash", "seedance20mini", "kling4flash", "storymotion", "", "today", null, 7]) assert.equal(storyEnginePick(no), null, String(no));
  const env = { STORY_MOTION_ENGINE: "seedance25@720p", STORY_ENGINE_TOGGLE: "admin" };
  // (the toggle is every member's by default since 2026-12-21; this block holds it to operators)
  // a member: Kling 4 — whatever the page sent and whatever the operators' own switch says (the toggle is not theirs yet)
  const K4 = "story:kling4@1080p";
  assert.equal(storyEngineDefault({})?.id, K4);
  assert.equal(storyEngineFor({ picked: "story:seedance25@720p", admin: false, env })?.id, K4);
  assert.equal(storyEngineFor({ admin: false, env })?.id, K4);
  assert.equal(storyEngineFor({ admin: false, env: { STORY_ENGINE_TOGGLE: "admin" } })?.id, K4);
  assert.equal(storyEngineFor({ picked: "story:seedance25@720p", admin: false })?.id, "story:seedance25@720p", "unset: a member's pick stands");
  assert.equal(storyEngineFor({ picked: "today", admin: false, env: { STORY_ENGINE_TOGGLE: "admin" } })?.id, K4, "a member cannot ask for the engine that is going");
  // an operator: the film's own pick, else the operators' switch, else Kling 4 — and "today" for one film still stands
  assert.equal(storyEngineFor({ picked: "story:seedance25@1080p", admin: true, env })?.id, "story:seedance25@1080p");
  assert.equal(storyEngineFor({ admin: true, env })?.id, "story:seedance25@720p");
  assert.equal(storyEngineFor({ picked: "today", admin: true, env }), null);
  assert.equal(storyEngineFor({ admin: true, env: {} })?.id, K4);
  assert.equal(storyEngineFor({ picked: "wan30", admin: true, env: {} })?.id, K4, "not a pick: the default");
  // THE TOGGLE (STORY_ENGINE_TOGGLE): operators only until it is on; off — nobody picks, an operator included
  assert.deepEqual([{}, { STORY_ENGINE_TOGGLE: "On" }, { STORY_ENGINE_TOGGLE: "off" }, { STORY_ENGINE_TOGGLE: "maybe" }].map((e) => storyEngineToggleMode(e)), ["on", "on", "off", "on"]);
  assert.deepEqual([[{}, true], [{}, false], [{ STORY_ENGINE_TOGGLE: "on" }, false], [{ STORY_ENGINE_TOGGLE: "off" }, true]].map(([e, a]) => storyEngineToggleOffered(e as Record<string, string>, a as boolean)), [true, true, true, false]);
  assert.equal(storyEngineFor({ picked: "story:seedance25@720p", admin: false, env: { STORY_ENGINE_TOGGLE: "on" } })?.id, "story:seedance25@720p");
  assert.equal(storyEngineFor({ picked: "today", admin: false, env: { STORY_ENGINE_TOGGLE: "on" } })?.id, K4);
  assert.equal(storyEngineFor({ picked: "story:seedance25@720p", admin: true, env: { STORY_ENGINE_TOGGLE: "off" } })?.id, K4);
  // THE WAY BACK (STORY_ENGINE=today): every member's story moves as it did, with no deploy; an operator may still pick
  const back = { STORY_ENGINE: "Today", STORY_ENGINE_TOGGLE: "admin" };
  assert.equal(storyEngineDefault(back), null);
  assert.equal(storyEngineFor({ admin: false, env: back }), null);
  assert.equal(storyEngineFor({ picked: K4, admin: false, env: back }), null);
  assert.equal(storyEngineFor({ admin: true, env: back }), null);
  assert.equal(storyEngineFor({ picked: K4, admin: true, env: back })?.id, K4);
  // a job that carries no word (queued before, a show's episode, a re-telling) is still told on today's engine
  assert.equal(priceEngineOfJob({ narrated: true }), "storymotion");
  // what it costs and is sold for: Kling 4 at 1080p — the one size it is sold at for a story
  assert.equal(REF_ENGINES.kling4.prices["1080p"], 0.235);
  assert.deepEqual([29, 57].map((s) => Math.max(tokensAt(11.5, s), tokensAt(1, toldFloor(K4, s)))), [335, 660]);
  // the engine every other story moves on is not touched
  assert.equal(STORY_MOTION_MODEL, "fal-ai/bytedance/seedance/v1/pro/fast/image-to-video");
  // a scene is never split: an engine tells a story only when its longest clip, slowed as far as a clip may be, covers a scene
  assert.equal(storyEngineFits("veo31ref", 9.5), true);
  assert.equal(storyEngineFits("veo31ref", 12), false);
  assert.equal(storyEngineFits("seedance25", 14), true);
});

test("QUOTE == CHARGE for a story on a reference engine, and a story that did not move on it is given the difference back", () => {
  const id = "story:seedance25@720p";
  assert.equal(priceEngineOfJob({ narrated: true, filmStoryEngine: id }), id);
  assert.equal(priceEngineOfJob({ narrated: true, still: true, filmStoryEngine: id }), "stills");
  assert.equal(priceEngineOfJob({ narrated: true, filmStoryEngine: "story:wan30@720p" }), "storymotion");
  assert.equal(priceEngineOfJob({ narrated: true }), "storymotion");
  assert.equal(priceEngineOfJob({ narrated: false, filmStoryEngine: id }), "kling4", "an acted film is never priced by a story engine");
  assert.deepEqual(rateFor("narrated", id), { rate: 21, engine: id });
  assert.deepEqual(rateFor("narrated"), { rate: 3.5, engine: "storymotion" });
  assert.deepEqual(rateFor("still", id), { rate: 1.5, engine: "stills" });
  assert.equal(rateFor("acted", id).engine, "kling4");
  // the page's quote and the action's charge are one function over the job's own fields
  for (const e of STORY_ENGINES) for (const scenes of [3, 6, 9]) {
    const page = filmQuote({ way: "narrated", scenes, engine: e.id });
    const charge = filmQuote({ way: "narrated", scenes, engine: priceEngineOfJob({ narrated: true, filmStoryEngine: e.id }) });
    assert.deepEqual(page, charge);
    assert.equal(page.engine, e.id);
    assert.equal(page.tokens, Math.max(tokensAt(storyEngineRate(e), page.seconds), tokensAt(1, toldFloor(e.id, page.seconds))), "its rate, and never under a told story's floor");
  }
  assert.equal(anyEngineOf(id), id);
  assert.equal(anyEngineOf("story:wan30@720p"), "");
  assert.equal(anyEngineRate(id), 21);
  assert.equal(anyEngineRate("kling4"), 10);
  assert.equal(anyEngineRate("nope"), 0);
  // what the finished story's record says it moved on
  assert.equal(ranEngineOf({ kind: "narrated", motion: { engine: id, scenes: 4 } }), id);
  assert.equal(ranEngineOf({ kind: "narrated", motion: { engine: id, scenes: 0 } }), "stills");
  assert.equal(ranEngineOf({ kind: "narrated", motion: { engine: "seedance-1-pro-fast", scenes: 4 } }), "storymotion");
  // every scene refused (its stills told the story): charged as a still story, the rest returned — never more than charged
  const charged = tokensAt(21, 57);
  assert.equal(engineRefundOwed({ charged, seconds: 57, quoted: id, ran: "stills" }, tokensAt), charged - tokensAt(1.5, 57));
  assert.equal(engineRefundOwed({ charged, seconds: 57, quoted: id, ran: id }, tokensAt), 0);
  assert.equal(engineRefundOwed({ charged: tokensAt(3.5, 57), seconds: 57, quoted: "storymotion", ran: id }, tokensAt), 0, "made on a dearer engine than quoted: the quote stands");
});

test("A SCENE AS IT IS ASKED: start = its still, references = each portrait, words = its action only; nobody speaks", () => {
  const still = "https://easymodeapp.com/renders/nst-1-0-abc.jpg", daniel = "https://easymodeapp.com/renders/daniel-o0.webp", mei = "https://easymodeapp.com/cast-elements/mei/front.jpg";
  const action = "Daniel lifts the flashlight and sweeps it along the hallway wall while Mei watches the door.";
  const s = refSceneTake({ engine: "seedance25", resolution: "720p", still, cast: [{ name: "Daniel", img: daniel }, { name: "Mei", img: mei }], action, told: 9.4, aspect: "9:16" });
  assert.ok(s.ok);
  assert.deepEqual(s.take.input, {
    prompt: `The shot begins on @Image1 exactly as it is: the same place, light, clothes and framing. Daniel is the person in @Image2 and keeps that face for the whole shot. Mei is the person in @Image3 and keeps that face for the whole shot. ${action} One continuous shot, no cut. Nobody speaks and nobody looks at the camera; no words appear on screen.`,
    image_urls: [still, daniel, mei], resolution: "720p", duration: "10", aspect_ratio: "9:16", generate_audio: false,
  });
  // an engine that pins its first frame: the still is the frame, and the portraits are numbered from one
  const k = refSceneTake({ engine: "kling4", still, cast: [{ name: "Daniel", img: daniel }], action, told: 6, aspect: "16:9" });
  assert.ok(k.ok);
  assert.equal(k.take.input.start_image_url, still);
  assert.deepEqual(k.take.input.image_urls, [daniel]);
  assert.ok(String(k.take.input.prompt).startsWith("The shot begins on its first frame exactly as it is. Daniel is the person in @Image1 and keeps that face for the whole shot. "));
  // a scene with nobody in it is its still and its action
  const empty = refSceneTake({ engine: "seedance25", still, cast: [], action: "Rain runs down the window.", told: 5, aspect: "1:1" });
  assert.ok(empty.ok);
  assert.deepEqual(empty.take.input.image_urls, [still]);
  assert.equal(empty.take.input.prompt, "The shot begins on @Image1 exactly as it is: the same place, light, clothes and framing. Rain runs down the window. One continuous shot, no cut. Nobody speaks and nobody looks at the camera; no words appear on screen.");
  // three portraits at most; the words are the scene's own and nothing is added to them
  assert.equal(SCENE_PORTRAITS_MAX, 3);
  const many = refSceneTake({ engine: "seedance25", still, cast: ["A", "B", "C", "D"].map((n) => ({ name: n, img: daniel })), action: "They wait.", told: 8, aspect: "9:16" });
  assert.ok(many.ok);
  assert.equal((many.take.input.image_urls as string[]).length, 4);
  assert.ok(!String(many.take.input.prompt).includes("D is the person"));
  assert.ok(!/smile|creature|fire|blood/i.test(refScenePrompt("seedance25", "", ["Daniel"])), "nothing is named that the scene did not say");
  // the length: the scene's own in whole seconds, within what the engine makes, twelve at the most
  assert.deepEqual([2.5, 4, 9.4, 12, 20].map((n) => refSceneSeconds("seedance25", n)), [4, 4, 10, 12, 12]);
  assert.deepEqual([2.5, 9.4, 20].map((n) => refSceneSeconds("kling4", n)), [3, 10, 12]);
});

test("IN THE CODE: the engine is on the job by the action's own rule, the scene is asked once, and a refusal leaves the still", () => {
  const film = read("app", "routes", "web.film.tsx");
  assert.ok(film.includes('const storyEngine = narrated ? storyEngineFor({ picked: form.get("filmStoryEngine"), admin: isAdminEmail(account.email), env: process.env, per: toldPer ?? NARRATOR_PACE[filmNarrator] }) : null;'));
  assert.ok(film.includes("...(engineJob || {}), ...(storyEngine ? { filmStoryEngine: storyEngine.id } : {}) };"));
  assert.ok(film.includes("    const quoteEngine = priceEngineOfFilm({ narrated, ...jobEngine, ") && film.includes("      engine: quoteEngine,"), "the charge reads the job's own fields");
  // the page: nothing of it for a member (an empty list), an operator's switch where a told story's pictures move
  assert.ok(film.includes("storyEngines: isAdminEmail(account.email) ? STORY_ENGINES.map("));
  assert.ok(film.includes('{!(d.storyEngineChips.length > 1) && narrated && d.storyMotion && d.storyEngines.length > 0 && pictures !== "still" && ('));
  assert.ok(film.includes('{isStoryboard && narrated && (d.storyEngines.length > 0 || d.storyEngineChips.length > 1) && <input type="hidden" name="filmStoryEngine" value={storyEngine} />}'));
  assert.ok(film.includes("const toldPicked = storyEngine !== \"today\" && (d.storyEngines.some((e) => e.id === storyEngine) || d.storyEngineChips.some((e) => e.id === storyEngine) || storyEngine === d.storyEngineDefault) ? storyEngine : undefined;"));
  // …and every told figure on the page is that engine's: the slider's stops, the Still / Moving tiles, the rooms'
  assert.ok(film.includes("const filmQuote = (o: Parameters<typeof filmQuoteAsIs>[0]): ReturnType<typeof filmQuoteAsIs> => filmQuoteAsIs(o.way === \"narrated\" ? { ...o, engine: toldEngine } : o);"));
  assert.ok(film.indexOf("const filmQuote = (o: Parameters<typeof filmQuoteAsIs>[0])") < film.indexOf("  const quoteNow = filmQuote({"), "before the first figure the page shows");
  assert.ok(film.includes("    engine: narrated ? toldEngine : actedEngine,"));
  // the worker hands the job's word to the story, which checks it again
  assert.ok(read("app", "lib", "job-queue.server.ts").includes('storyEngine: typeof payload.filmStoryEngine === "string" ? payload.filmStoryEngine : undefined,'));
  const nar = read("app", "lib", "narrated-story.server.ts");
  assert.ok(nar.includes("const storyEngine = storyEngineOf(opts.storyEngine);"));
  assert.ok(nar.includes("const motionEngineName = storyEngine ? storyEngine.id : STORY_MOTION_ENGINE;"));
  assert.ok(nar.includes("ref = { engine: storyEngine, aspect, people, actions };"));
  // the step: one request a scene; what the provider answers is thrown as it came; the other engine is NOT tried in its place
  const srv = read("app", "lib", "story-motion.server.ts");
  const branch = srv.slice(srv.indexOf("      const submitRef = async"), srv.indexOf("      let id = ids[name];"));
  assert.ok(branch.includes("if (!made.ok) throw new Error(made.error);"));
  assert.ok(branch.includes("return refSubmit(made.take.endpoint, made.take.input, REF_ENGINES[o.ref!.engine.key].name);"));
  assert.ok(!branch.includes("falVideoSubmit("), "today's engine is the OTHER branch, never a fallback");
  const submit = srv.slice(srv.indexOf("async function refSubmit"), srv.indexOf("const RENDERS"));
  assert.equal(submit.split("fetch(").length - 1, 1);
  assert.ok(submit.includes("if (!res.ok) throw new Error(`${name} answered ${res.status}: ${text.slice(0, 500)}`);"));
  assert.ok(!/retry|again|for \(|while \(/.test(submit.split("\n").filter((l) => !l.trim().startsWith("//") && !l.trim().startsWith("*") && !l.trim().startsWith("/**")).join("\n")));
  // a clip asked to ACT is not dropped for differing from its still; its clip is kept under the engine's own name
  assert.ok(srv.includes("if (look.drifted && driftEnforced(process.env)) {"));
  assert.ok(srv.includes("const model = o.ref ? REF_ENGINES[o.ref.engine.key].endpoint : STORY_MOTION_MODEL;"));
  assert.ok(srv.includes("try { url = await falVideoPoll(model, id, CLIP_WAIT_MS); }"));
});

/* ---- THE SCENE'S ACTION, and a voice on the bench ----------------------------------------------------------------------
 * The first story moved on Seedance 2.5 (2026-12-14) held every face and barely moved: it was sent each scene's VISUAL — a
 * frozen picture's description — with that picture as its first frame. Each scene now gets an ACTION line. And the bench's
 * two clips spoke in a generic voice: it sent pictures only. It can now hand over a voice the cast member ALREADY has. */
import { SCENE_ACTIONS_SCHEMA, SCENE_ACTION_LINE_MAX, parseSceneActions, refVoiceWay, refVoiceWord, sceneActionsPrompt } from "../app/lib/ref-engines.ts";

test("AN ACTION LINE A SCENE: what changes over the clip, from the scene's own picture and narration — and nothing else", () => {
  const p = sceneActionsPrompt([
    { visual: "Daniel kneels by the fourth bed, torch set aside on the floor.", caption: "He lifted the blanket, and the bed was warm.", seconds: 6.2 },
    { visual: "Over Daniel's shoulder: a hooded shape at the far end of the corridor.", caption: "", seconds: 9 },
  ], ["Daniel", "Keeper"]);
  assert.ok(p.includes("SCENE 1 (6 seconds)") && p.includes("SCENE 2 (9 seconds)"));
  assert.ok(p.includes("PICTURE: Daniel kneels by the fourth bed, torch set aside on the floor.") && p.includes("NARRATION: He lifted the blanket, and the bed was warm."));
  assert.ok(p.includes("NARRATION: (none)"));
  assert.ok(p.includes("what CHANGES over the clip"));
  assert.ok(p.includes("The people, by name: Daniel, Keeper."));
  assert.ok(p.includes("Use ONLY the people, things and place the PICTURE and NARRATION of that scene name. Add nobody and nothing"));
  assert.ok(p.includes("- Nobody speaks or mouths words."));
  // EVERY PERSON HAS AN EYELINE IN THE SCENE, written into the line itself, and nobody comes at the lens ("The Bed That
  // Waits", 2026-12-14: he pushed a cart straight at the camera staring into it — the closing sentence alone did not hold)
  assert.ok(p.includes("what each person looks at"));
  assert.ok(p.includes("- EYELINE, in the line itself: say what each person LOOKS AT, and it is always something IN the scene"));
  assert.ok(p.includes("Nobody looks at the camera, toward the viewer, or 'ahead' out of the picture"));
  assert.ok(p.includes("- DIRECTION: people move ACROSS the frame, AWAY from the camera, or PAST it to one side — never toward the camera"));
  assert.ok(p.includes('a list of exactly 2 lines'));
  assert.deepEqual(SCENE_ACTIONS_SCHEMA.required, ["actions"]);
  // read back: one line a scene, a missing or empty one is null (that scene is sent its picture's words), never a throw
  const a = "Daniel reaches out and slowly lifts the blanket; the camera pushes in on his hand.";
  assert.deepEqual(parseSceneActions(JSON.stringify({ actions: [a, "  "] }), 2), [a, null]);
  assert.deepEqual(parseSceneActions({ actions: [a] }, 3), [a, null, null]);
  assert.deepEqual(parseSceneActions("not json", 2), [null, null]);
  assert.deepEqual(parseSceneActions(JSON.stringify({ actions: "one string" }), 1), [null]);
  assert.deepEqual(parseSceneActions(JSON.stringify({ actions: [7, "ok"] }), 2), [null, null], "a number is no line; a word is too short to be one");
  assert.equal(parseSceneActions(JSON.stringify({ actions: ["x".repeat(900)] }), 1)[0]?.length, SCENE_ACTION_LINE_MAX);
  // …and what the engine is sent is the line, with nobody looking at the lens
  const t = refSceneTake({ engine: "seedance25", still: "https://x/renders/s.jpg", cast: [{ name: "Daniel", img: "https://x/renders/d.webp" }], action: a, told: 6, aspect: "9:16" });
  assert.ok(t.ok);
  assert.ok(String(t.take.input.prompt).includes(` ${a} One continuous shot, no cut. Nobody speaks and nobody looks at the camera; no words appear on screen.`));
  // in the code: written in one call for an operator's reference-engine story, and a scene without a line keeps its own words
  const nar = read("app", "lib", "narrated-story.server.ts");
  assert.ok(nar.includes("const lines = parseSceneActions(await anthropicText(sceneActionsPrompt("));
  assert.ok(nar.includes("ref = { engine: storyEngine, aspect, people, actions };"));
  // (2026-12-14: today's engine is given the lines too — operators' stories only by default; STORY_ACTIONS)
  assert.ok(nar.includes('if ((storyEngine && storyActionsMode(process.env) !== "off") || storyActionsOn(process.env, !!opts.byOperator)) {'));
  const srvA = read("app", "lib", "story-motion.server.ts");
  assert.ok(srvA.includes('const asked = o.ref ? o.ref.actions?.get(seed) || o.visuals[i] || "" : o.actions?.get(seed) || "";') && srvA.includes("action: asked, told: need,"));
});

test("A VOICE ON THE BENCH: one the cast member already has, the engine's own way — none is ever made", () => {
  assert.deepEqual(["seedance25", "seedance25flash", "kling4", "kling4flash", "wan30", "veo31ref"].map((k) => refVoiceWay(k as never)), ["sample", "sample", "klingVoice", "", "", ""]);
  assert.deepEqual([refVoiceWord("seedance25"), refVoiceWord("kling4"), refVoiceWord("wan30")], ["@Audio1", "@Voice1", ""]);
  const sample = "/cast-elements/mei/voice.mp3";
  const s = take("seedance25", { voice: { sample } });
  assert.ok(s.ok);
  assert.deepEqual(s.take.input.audio_urls, [sample]);
  const ours = benchBody(s.take.input, "https://easymodeapp.com");
  assert.ok(ours.ok && (ours.input.audio_urls as string[])[0] === "https://easymodeapp.com/cast-elements/mei/voice.mp3");
  assert.equal(benchBody({ audio_urls: ["/voice-samples/English_CalmWoman.mp3"] }, "https://easymodeapp.com").ok, true);
  const k = take("kling4", { voice: { klingVoiceId: "958076419534371472" } });
  assert.ok(k.ok);
  assert.deepEqual(k.take.input.voice_ids, ["958076419534371472"]);
  // no voice handed over: nothing about one is sent
  const plain = take("seedance25");
  assert.ok(plain.ok && !("audio_urls" in plain.take.input));
  const plainK = take("kling4");
  assert.ok(plainK.ok && !("voice_ids" in plainK.take.input));
  // the wrong way for the engine, or a voice on a silent take: refused with the reason, never dropped quietly
  const no = (r: ReturnType<typeof refTake>) => (r.ok ? "" : r.error);
  assert.equal(no(take("kling4", { voice: { sample } })), "Kling 4: takes no voice sample (it binds a Kling voice id)");
  assert.equal(no(take("seedance25", { voice: { klingVoiceId: "958076419534371472" } })), "Seedance 2.5: takes no Kling voice id (it takes a voice sample)");
  assert.equal(no(take("wan30", { voice: { sample } })), "Wan 3.0: takes no voice sample");
  assert.equal(no(take("kling4", { voice: { klingVoiceId: "abc" } })), "that is not a Kling voice id");
  assert.equal(no(take("seedance25", { voice: { sample }, audio: false })), "a voice is for a take with sound");
  // THE BENCH: whose voice is looked up on the server from what they already have; the page sends only who
  const page = read("app", "routes", "web.lab.engines.tsx");
  assert.ok(page.includes('const voiceOf = String(form.get("voiceOf") || "").trim();'));
  assert.ok(page.includes("const who = [...people.own, ...people.roster].find((p) => p.id === voiceOf);"));
  assert.ok(page.includes("has no ${way === \"sample\" ? \"voice sample\" : \"Kling voice\"} on file — none is made here, and nothing was sent"));
  // an own avatar: only the voice already on it — the shop's own voice's preview line, or the stock voice's sample; never a Kling voice
  assert.ok(page.includes("const clone = vid ? clones.find((c) => c.voiceId === vid) : undefined;"));
  assert.equal(page.split('klingVoiceId: ""').length - 1, 3, "an own avatar never has a Kling voice here");
  // NOTHING on the bench makes a voice: no create-voice, no clone, no consent, no write
  for (const w of ["create-voice", "createVoice", "falCreateVoice", "klingVoiceFor", "voice-clone", "consentAt", "voiceClone.create", "setting.upsert", "setting.create", "setting.update"]) assert.ok(!page.includes(w), w);
});

test("THE OPERATOR'S SWITCH is on the Horror hall's slim page two as well — and still nothing for a member", () => {
  const film = read("app", "routes", "web.film.tsx");
  assert.ok(film.includes('{v2Builder && narrated && d.storyMotion && d.storyEngines.length > 0 && pictures !== "still" && ('));
  assert.equal(film.split("<select value={storyEngine} onChange={(e) => setStoryEngine(e.target.value)}").length - 1, 2, "one state, two places");
  assert.equal(film.split("d.storyEngines.length > 0").length - 1, 3, "each of them — and the hidden field — only where the loader listed engines: an operator");
  assert.equal(film.split('name="filmStoryEngine"').length - 1, 1, "one field posts it");
});

/* ---- AFTER "The Bed That Waits" (2026-12-14): the look at a clip that was asked to act, and a story shorter than its quote ---- */
import { actedDriftNote } from "../app/lib/ref-engines.ts";
import { STORY_FIXED, anyEngineCost, ranSecondsOf, toldEngine, toldFloor, toldFloorOf } from "../app/lib/film-engine-costs.ts";
import { driftPrompt, parseDrift } from "../app/lib/story-motion.ts";

test("THE LOOK judges a clip that was asked to act against its picture AND its action line — so 'drifted' on the record is true", () => {
  const line = "Daniel pushes the metal cart along the corridor past the camera, eyes on the far door.";
  const note = actedDriftNote(line);
  assert.ok(note.includes(`this shot was ASKED to do the following — "${line}"`));
  assert.ok(note.includes("a thing it names coming into the shot or being used"));
  assert.ok(note.includes('Answer "drifted": false when the only differences are what the line asks for.'));
  // a REAL drift is still one: a face, somebody or something nobody asked for, a different place
  assert.ok(note.includes('Answer "drifted": true ONLY for something the line did NOT ask for: a face that became a different person\'s'));
  assert.ok(note.includes("somebody or something added that the line does not name"));
  assert.equal(actedDriftNote(""), "");
  assert.equal(actedDriftNote(null), "");
  assert.ok(!actedDriftNote('He says "go" and turns.').includes('"go"'), "a quote in the line cannot close the sentence it sits in");
  // it is ADDED to the look's own question (its JSON answer is read the same way), and only for a clip asked to act
  const srv = read("app", "lib", "story-motion.server.ts");
  assert.ok(srv.includes('anthropicVision(`${driftPrompt({ middle, early, words })}${action ? ` ${actedDriftNote(action)}` : ""}${beings ? ` ${beings}` : ""} ${CREATURE_DRIFT_NOTE} ${HELD_THINGS_DRIFT_NOTE}`, ['));
  assert.ok(srv.includes("const look = castWay ? null : await (asked || beings ? lookAtClip(o.base, seed, file, o.visuals[i], asked, beings) : lookAtClip(o.base, seed, file, o.visuals[i])).catch(() => null);"));
  assert.ok(driftPrompt({ middle: true }).includes('"drifted"'));
  assert.deepEqual(parseDrift('{"different": "only what was asked", "drifted": false}'), { drifted: false, what: "only what was asked" });
  // …and a clip that DID drift is dropped on this path as on every other: its scene keeps its still
  const kept = srv.slice(srv.indexOf("const look = castWay ? null : await (asked || beings ? lookAtClip("), srv.indexOf("      return file;"));
  assert.ok(kept.includes("if (look.drifted && driftEnforced(process.env)) {") && kept.includes("throw new Error(`the clip drifted from its picture: ${look.what}`);"));
  assert.ok(!kept.includes("!o.ref"));
});

test("A STORY THAT CAME OUT SHORTER THAN ITS QUOTE is worth the seconds it runs — only ever down, on every engine", () => {
  const id = "story:seedance25@720p";
  // quoted at 29 s (three scenes at the usual pace), ran 24.4: 24 seconds at the engine's own rate, the rest goes back
  const charged = tokensAt(21, 29);
  // (…and never worth less than a told story's floor: 24 s at 21 is 505, its floor 510 — so 100 go back, not 105)
  assert.equal(engineRefundOwed({ charged, seconds: 29, quoted: id, ran: id, delivered: 24.4 }, tokensAt), charged - Math.max(tokensAt(21, 24), tokensAt(1, toldFloor(id, 24))));
  assert.equal(engineRefundOwed({ charged, seconds: 29, quoted: id, ran: id, delivered: 24.4 }, tokensAt), 100);
  // today's engine the same way; a story that ran as long as, or longer than, its quote: nothing changes hands
  assert.equal(engineRefundOwed({ charged: tokensAt(3.5, 29), seconds: 29, quoted: "storymotion", ran: "storymotion", delivered: 24.4 }, tokensAt), tokensAt(3.5, 29) - tokensAt(3.5, 24));
  for (const delivered of [29, 29.4, 33, 0, undefined, NaN]) assert.equal(engineRefundOwed({ charged, seconds: 29, quoted: id, ran: id, delivered }, tokensAt), 0, String(delivered));
  // shorter AND on a cheaper engine (every scene kept its still): the seconds it runs at the engine that ran
  assert.equal(engineRefundOwed({ charged, seconds: 29, quoted: id, ran: "stills", delivered: 24.4 }, tokensAt), charged - tokensAt(1.5, 24));
  // shorter on a DEARER engine than quoted: the quote's rate, never the dearer one
  assert.equal(engineRefundOwed({ charged: tokensAt(3.5, 29), seconds: 29, quoted: "storymotion", ran: id, delivered: 24 }, tokensAt), tokensAt(3.5, 29) - tokensAt(3.5, 24));
  // never more than was charged
  assert.equal(engineRefundOwed({ charged: 10, seconds: 29, quoted: id, ran: id, delivered: 1 }, tokensAt), 0);
  assert.equal(ranSecondsOf({ ranSeconds: 24.4 }), 24.4);
  for (const m of [{}, null, { ranSeconds: "x" }, { ranSeconds: -3 }]) assert.equal(ranSecondsOf(m), 0);
  // the story writes how long it runs — its narration and the tail — and the worker settles by it
  assert.ok(read("app", "lib", "narrated-story.server.ts").includes("ranSeconds: Math.round((windows[windows.length - 1].t1 + TAIL_S) * 10) / 10,"));
  assert.ok(read("app", "lib", "job-queue.server.ts").includes("quoted: p.quotedEngine, ran, delivered: ranSecondsOf(meta), moved: movedSecondsOnRecord(meta) }, tokensAt);"));
});

/* THE THIRD LIVE STORY (2026-12-14, "The Fourth Floor Round"): its climax — a creature leaning in, seen close — got no
 * clip and its record had no line for the scene; its first scene was a wide corridor whose nurse moved a cart one metre;
 * and it was charged the engine's rate for all its seconds though a third of it never moved. */
import { FAR_SHOTS, HELD_WHY } from "../app/lib/ref-engines.ts";
import { movedSecondsOnRecord } from "../app/lib/film-engine-costs.ts";
import { cameraMove } from "../app/lib/narrated-core.ts";
test("EVERY SCENE'S OUTCOME IS ON THE RECORD — held by our rule, made, reused, drifted, or failed in the provider's own words", () => {
  const srv = read("app", "lib", "story-motion.server.ts");
  // the one path that left a scene without a clip and without a word: a creature's close-up, held by our own rule
  const held = srv.indexOf('if (held) out.outcomes.push({ scene: i + 1, outcome: "held", why: HELD_WHY });');
  assert.ok(held > 0 && held < srv.indexOf("if (held) { console.log("), "written down before the scene is passed over");
  assert.ok(/kept as its picture by our own rule/.test(HELD_WHY) && /engine was not asked/.test(HELD_WHY));
  // a scene that has no clip says why, in the words that came (600 characters of them on a reference engine — never reworded)
  assert.ok(srv.includes('out.outcomes.push({ ...(clip ? { scene: i + 1, outcome: found.has(clip) ? "reused" as const : "made" as const } : { scene: i + 1, outcome: /^the clip drifted from its picture/.test(fault?.error || "") ? "drifted" as const : "failed" as const, why: fault?.error || "no reason was given" }), ...(line ? { action: line } : {}) });'));
  // …with the ACTION LINE it was asked with, word for word, on either engine (a clip is judged against a line that can be read)
  assert.ok(srv.includes('const line = (o.ref ? o.ref.actions : o.actions)?.get(o.seeds[i]) || "";'));
  assert.ok(srv.includes("slice(0, o.ref ? 600 : 180) }); }"));
  // a refusal is asked ONCE: nothing in the scene loop asks again, and no words are changed to get one through
  const loop = srv.slice(srv.indexOf("const worker = async () => {"), srv.indexOf("await Promise.all(Array.from("));
  assert.equal(loop.split("clipFor(i)").length - 1, 1);
  assert.ok(!/retry|again/i.test(loop));
  // a long story's runs keep each scene's own number; the piece keeps the list beside the seconds that moved
  const nar = read("app", "lib", "narrated-story.server.ts");
  assert.ok(nar.includes("out.outcomes.push(...run.outcomes.map((x) => ({ ...x, scene: x.scene + from })));"));
  assert.ok(nar.includes("...(motion.outcomes.length ? { outcomes: motion.outcomes.slice(0, 60) } : {})"));
  // the un-made scene is not a dead freeze in the cut: every scene without a clip gets its still's slow move
  assert.ok(nar.includes("stillMoves(norm.map((_, i) => ({ move: clipOf(i) ? null : stillMoveOf(i), frames: frames[i]"), "(…with or without the stand-in push — the held LOOK commit c3075e02)");
  assert.ok(cameraMove(undefined, 2) !== null && cameraMove(undefined, 0) !== null);
});

test("A WIDE SHOT IS GIVEN A BIG MOVE — across, away or past, never at the lens", () => {
  const scenes = [{ visual: "Wide. A long hospital corridor, DANIEL small at the far end with a cart.", caption: "He started his round.", seconds: 8, shot: "wide" }, { visual: "Close on DANIEL's hands on the rail.", caption: "The rail was cold.", seconds: 7, shot: "close" }];
  const p = sceneActionsPrompt(scenes, ["DANIEL"]);
  assert.ok(p.includes("SCENE 1 (8 seconds)\nSHOT: WIDE — the people are small in the frame\nPICTURE: Wide."));
  assert.ok(p.includes("SCENE 2 (7 seconds)\nPICTURE: Close on"), "only a far shot is marked");
  assert.ok(/A WIDE SHOT .* needs a BIG movement/.test(p) && /walks half the length of the corridor to a side door/.test(p));
  assert.ok(/Still ACROSS, AWAY or PAST — never toward the camera\./.test(p));
  assert.ok(p.includes("never toward the camera, never 'toward us', never up to the lens"), "the direction rule stands");
  assert.deepEqual([...FAR_SHOTS], ["wide"]);
  // without a shot the prompt is as it was; the story hands each scene's own shot over
  assert.ok(!sceneActionsPrompt([{ visual: "A room.", seconds: 5 }], []).includes("\nSHOT: WIDE —"));
  assert.ok(read("app", "lib", "narrated-story.server.ts").includes('caption: s.caption || "", shot: sceneShot(s), creatures: creaturesIn(s.visual || ""), people: headsOf(s), seconds:'));
});

test("A STORY THAT ONLY PARTLY MOVED is charged the engine's rate for the seconds that moved, the still rate for the rest", () => {
  const id = "story:seedance25@720p";
  const charged = tokensAt(21, 29);
  assert.equal(charged, 610);
  // quoted 29 s, runs 24.9 (25), two of three scenes moved for 17 s: 17 × 21 + 8 × 1.5 = 369 → 370; 240 go back
  assert.equal(engineRefundOwed({ charged, seconds: 29, quoted: id, ran: id, delivered: 24.9, moved: 17 }, tokensAt), 235); // (369 by rate; its floor — 17 s of the engine's cost, 8 of the stills', one place sheet, ÷ 0.70 — is 375)
  // as long as quoted, and a part of it still: the part alone goes back
  assert.equal(engineRefundOwed({ charged, seconds: 29, quoted: id, ran: id, delivered: 29, moved: 20 }, tokensAt), 610 - Math.max(tokensAt(1, 21 * 20 + 1.5 * 9), tokensAt(1, toldFloorOf(anyEngineCost(id) * 20 + anyEngineCost("stills") * 9))));
  // all of it moved, or nothing is said of it: as before
  for (const moved of [25, 24.9, 40, 0, undefined, NaN]) assert.equal(engineRefundOwed({ charged, seconds: 29, quoted: id, ran: id, delivered: 24.9, moved }, tokensAt), charged - Math.max(tokensAt(21, 25), tokensAt(1, toldFloor(id, 25))), String(moved));
  // today's engine is left as it is (a members' price: the owner's to change)
  assert.equal(engineRefundOwed({ charged: tokensAt(3.5, 29), seconds: 29, quoted: "storymotion", ran: "storymotion", delivered: 29, moved: 10 }, tokensAt), 0);
  // quoted on today's engine, made on a dearer story engine, partly still: the quote's rate for what moved — never more than charged
  assert.equal(engineRefundOwed({ charged: tokensAt(3.5, 29), seconds: 29, quoted: "storymotion", ran: id, delivered: 29, moved: 20 }, tokensAt), tokensAt(3.5, 29) - tokensAt(1, 3.5 * 20 + 1.5 * 9));
  assert.equal(engineRefundOwed({ charged: 10, seconds: 29, quoted: id, ran: id, delivered: 25, moved: 1 }, tokensAt), 0);
  // the record's own number, and the story's sum of the scenes that got a clip (the last with the story's tail)
  assert.equal(movedSecondsOnRecord({ motion: { movedSeconds: 16.8 } }), 16.8);
  for (const m of [{}, null, { motion: null }, { motion: { movedSeconds: "x" } }, { motion: { movedSeconds: -1 } }]) assert.equal(movedSecondsOnRecord(m), 0);
  const nar = read("app", "lib", "narrated-story.server.ts");
  assert.ok(nar.includes("const sum = windows.reduce((a, w, i) => a + (clips[i] ? w.t1 + (i === windows.length - 1 ? TAIL_S : 0) - w.t0 : 0), 0);"));
  assert.ok(nar.includes("seconds: motion.seconds, movedSeconds: movedSecondsOf(motion.clips, windows),"));
});

test("WHAT WAS SETTLED IS ON THE PIECE and read with its timing — quoted, ran, moved, charged, returned", () => {
  const q = read("app", "lib", "job-queue.server.ts");
  assert.ok(q.includes("const settled = { quotedEngine: p.quotedEngine, quotedSeconds: Number(p.quotedSeconds) || 0, ran, ranSeconds: ranSecondsOf(meta), movedSeconds: movedSecondsOnRecord(meta), charged, refunded };"));
  // (against the blob it was read from: somebody else's change to the piece is never written over)
  assert.ok(q.includes("const noted = await db.asset.updateMany({ where: { id: o.assetId, metaJson: now.metaJson }, data: { metaJson: JSON.stringify({ ...m, settled }) } });"));
  // written when nothing was owed too (the record says the settling ran), and after the credit when something was
  assert.ok(q.includes("if (!(owed > 0)) { await record(0); return; }"));
  const credit = q.indexOf("await refundTokens(o.shopId, owed,"), rec = q.indexOf("await record(owed);");
  assert.ok(credit > 0 && rec > credit, "recorded after the tokens went back");
  // the operator's answer carries it on `timing` (its own keys are pinned elsewhere and stay as they were)
  const arch = read("app", "routes", "web.archive.tsx");
  assert.ok(arch.includes("ranSeconds: m.ranSeconds ?? null, settled: m.settled ?? null };"));
  assert.ok(arch.includes("moments, threat, sightings, script }) as never;"));
});

/* TODAY'S ENGINE IS ASKED TO ACT TOO (2026-12-14): the same hospital story on Seedance 1 Pro Fast — what members get —
 * had its porter push the cart straight at the lens, staring into it, and stand still for the whole next scene. */
import { actionMotionPrompt, motionPrompt, storyActionsMode, storyActionsOn } from "../app/lib/story-motion.ts";
import { STORY_ACTIONS } from "../app/lib/film-engine-costs.ts";

test("TODAY'S ENGINE gets each scene's ACTION line — eyeline, across / away, a wide covering ground — and never the scene's own words", () => {
  const line = "DANIEL pushes the cart half the length of the corridor away from us to the side door, eyes on the door";
  const p = actionMotionPrompt(line);
  assert.ok(p.startsWith("One continuous shot that begins on this exact picture and comes to life. DANIEL pushes the cart half the length of the corridor away from us to the side door, eyes on the door. Everybody keeps the face,"));
  assert.ok(p.includes("Nobody looks at the camera and nobody comes toward it."));
  assert.ok(p.includes("the clothes they have in the picture for the whole shot") && p.includes("nobody and nothing is added"));
  assert.ok(p.includes("Every face stays exactly the face it is — its features, its skin, its smile — never turning into another face or a more ordinary one."));
  assert.ok(p.includes("Nobody speaks; mouths stay closed. No cuts, no writing."));
  assert.ok(!/walks toward us|toward the viewer/.test(p));
  assert.ok(actionMotionPrompt("She turns to the window.").includes("comes to life. She turns to the window. Everybody"), "a line that ends itself is not ended twice");
  // OPERATORS ONLY BY DEFAULT (the 11-24 history: words acted out into extra figures): unset = an operator's own story,
  // "on" = everyone's, "off" = nobody's; a scene without a line is asked for exactly as it always was
  assert.deepEqual([storyActionsMode({}), storyActionsMode({ STORY_ACTIONS: "ON " }), storyActionsMode({ STORY_ACTIONS: " off" }), storyActionsMode({ STORY_ACTIONS: "yes" })], ["admin", "on", "off", "admin"]);
  assert.equal(storyActionsOn({}), false, "a member's story: the picture held, as before");
  assert.equal(storyActionsOn({}, true), true);
  assert.equal(storyActionsOn({ STORY_ACTIONS: "on" }), true);
  assert.equal(storyActionsOn({ STORY_ACTIONS: "on" }, true), true);
  assert.equal(storyActionsOn({ STORY_ACTIONS: "off" }, true), false);
  assert.equal(storyActionsOn({ STORY_ACTIONS: " OFF " }), false);
  // who an operator is: the mark the action already writes on an operator's film job, read by the worker
  assert.ok(read("app", "routes", "web.film.tsx").includes("const operatorMark = isAdminEmail(account.email) ? { __operator: true } : {};"));
  assert.ok(read("app", "lib", "job-queue.server.ts").includes("byOperator: payload.__operator === true,"));
  assert.ok(motionPrompt("x", "walk").length > 100);
  const srv = read("app", "lib", "story-motion.server.ts");
  assert.ok(srv.includes('const asked = o.ref ? o.ref.actions?.get(seed) || o.visuals[i] || "" : o.actions?.get(seed) || "";'));
  const a = srv.indexOf("        } else if (asked) {"), b = srv.indexOf("prompt: actionMotionPrompt(asked, o.heads?.get(seed), o.cams?.[i], o.several?.has(seed)), durationSec: ask, ...(o.cams?.[i] === \"detail\" ? { cameraFixed: true } : {}) });"), c = srv.indexOf("prompt: motionPrompt(o.visuals[i] || \"\", o.cams?.[i]), durationSec: ask });");
  assert.ok(a > 0 && b > a && c > b, "a line: the action prompt; none: the picture held");
  // the line is written for every moving story now (one call), and handed over by its picture
  const nar = read("app", "lib", "narrated-story.server.ts");
  assert.ok(nar.includes('if ((storyEngine && storyActionsMode(process.env) !== "off") || storyActionsOn(process.env, !!opts.byOperator)) {'), "a story engine — every member's now — unless STORY_ACTIONS=off; today's engine by the switch");
  assert.ok(nar.indexOf("sceneActionsPrompt(") < nar.indexOf("      if (storyEngine) {\n        const full = "), "no longer only on a reference engine");
  assert.ok(nar.includes("still, ...(ref ? { ref } : actions.size ? { actions } : {}), ...(sceneCreatures.size ? { creatures: sceneCreatures } : {}), ...(sceneHeads.size ? { heads: sceneHeads } : {}),"));
  // the scene's own words are still never sent to today's engine: the line is all it is told to do
  const submit = srv.slice(a, c);
  assert.ok(!submit.includes("o.visuals[i]"));
});

test("TODAY'S ENGINE'S CLIP IS JUDGED AGAINST ITS PICTURE AND ITS LINE — and a clip that drifts is still dropped", () => {
  const srv = read("app", "lib", "story-motion.server.ts");
  assert.ok(srv.includes("const look = castWay ? null : await (asked || beings ? lookAtClip(o.base, seed, file, o.visuals[i], asked, beings) : lookAtClip(o.base, seed, file, o.visuals[i])).catch(() => null);"));
  const kept = srv.slice(srv.indexOf("const look = castWay ? null : await (asked || beings ? lookAtClip("), srv.indexOf("      return file;"));
  assert.ok(kept.includes("if (look.drifted && driftEnforced(process.env)) {") && kept.includes("throw new Error(`the clip drifted from its picture: ${look.what}`);"));
  assert.ok(!kept.includes("o.ref") && !kept.includes("o.actions"), "the same on every engine");
});

test("THE ACTION LINES ARE COUNTED IN A TOLD STORY'S COST — and today's 3.5 tokens a second still keeps 30%", () => {
  const cost = FILM_ENGINE_COSTS.storymotion.film;
  assert.equal(cost, 0.0825);
  assert.ok(STORY_ACTIONS > 0 && STORY_ACTIONS <= 0.001);
  assert.equal(engineRate("storymotion"), 3.5);
  const kept = 1 - cost / (engineRate("storymotion") * TOKEN_VALUE_ANNUAL);
  assert.ok(kept >= PROFIT_SHARE, `kept ${kept}`);
  assert.ok(Math.abs(kept - 0.345) < 0.002);
  // the reckoning behind the number: a three-scene story is under a cent, and under the carried figure a second
  const usd = (scenes: number) => ((450 + 300 * scenes) * 3 + 90 * scenes * 15) / 1e6;
  assert.ok(usd(3) < 0.01 && usd(3) / 29 < STORY_ACTIONS && usd(12) / 80 < STORY_ACTIONS);
  // the reference engines' told rates do not move by it
  assert.equal(refEngineRate("seedance25", "narrated", "720p"), 21);
  assert.equal(refEngineRate("seedance25", "narrated", "1080p"), 50);
  assert.equal(refEngineRate("kling4", "narrated", "1080p"), 11.5);
});

/* A CAST CREATURE'S CLOSE-UP WAS MOVED (2026-12-14): its skull grew, small flames became a large orange fire, the glow
 * spread over the floor — and the look answered "only what was asked". */
import { CREATURE_DRIFT_NOTE, HELD_THINGS_DRIFT_NOTE } from "../app/lib/ref-engines.ts";

test("A CREATURE KEEPS WHAT MAKES IT THAT CREATURE — the look is told last, over the action line; the line is never written to change it", () => {
  const n = CREATURE_DRIFT_NOTE;
  assert.ok(n.startsWith("AND ONE RULE STANDS OVER EVERYTHING ABOVE:"));
  for (const must of ["the same size beside the people and the room", "the same colour, size and reach of its fire, glow or light", "It may move; it may not change.", 'Answer "drifted": true if it grew or shrank', "changed colour, got larger or smaller, or spread onto the floor", "even when the shot was asked to move"]) assert.ok(n.includes(must), must);
  // by KIND, never one film's creature or its colours
  assert.ok(!/keeper|blue|orange|nurse|hospital/i.test(n));
  // said on every look, AFTER the action note (which calls what the line asks for expected)
  const srv = read("app", "lib", "story-motion.server.ts");
  assert.ok(srv.indexOf("${CREATURE_DRIFT_NOTE} ${HELD_THINGS_DRIFT_NOTE}`, [") > srv.indexOf("actedDriftNote(action)"));
  // …and the writer of the lines is told the same: a creature moves, it does not change
  const p = sceneActionsPrompt([{ visual: "CLOSE: a figure leans in beside the bed.", seconds: 8 }], []);
  assert.ok(p.includes("- A CREATURE KEEPS ITS LOOK:") && p.includes("never write it growing, changing shape, or its fire, glow or light flaring, spreading or changing colour"));
});

/* A TOLD STORY'S FLOOR (2026-12-14): one place design sheet a story ($0.15) does not grow with its length, and a short
 * story's rate did not cover it — 20 seconds on today's engine kept 28.6%. The owner's rule is 30% on everything. */
test("A TOLD STORY IS NEVER SOLD OR SETTLED UNDER ITS FLOOR — its seconds' cost and one place sheet, ÷ 0.70 — and a long story pays what it did", () => {
  assert.equal(STORY_FIXED, 0.15);
  const keeps = (tokens: number, engine: string, s: number) => 1 - (anyEngineCost(engine) * s + STORY_FIXED) / (tokens * TOKEN_VALUE_ANNUAL);
  const engines = ["stills", "storymotion", ...STORY_ENGINES.map((e) => e.id)];
  // EVERY told engine at EVERY whole second to five minutes: the price keeps 30% of itself over ALL the story costs
  for (const e of engines) for (let s = 1; s <= 300; s++) {
    const price = Math.max(tokensAt(anyEngineRate(e), s), tokensAt(1, toldFloor(e, s)));
    assert.ok(keeps(price, e, s) >= PROFIT_SHARE - 1e-9, `${e} ${s}s keeps ${keeps(price, e, s)}`);
    assert.ok(price - tokensAt(anyEngineRate(e), s) <= 10, `${e} ${s}s: a floor, not a surcharge`);
  }
  // the gap it closes: by its rate alone, 20 s on today's engine and on the stills kept under 30%
  assert.ok(keeps(tokensAt(3.5, 20), "storymotion", 20) < 0.3 && keeps(tokensAt(1.5, 20), "stills", 20) < 0.3);
  assert.equal(tokensAt(1, toldFloor("storymotion", 20)), 75);
  assert.equal(tokensAt(1, toldFloor("stills", 20)), 35);
  // WHAT THE SLIDER SELLS IS UNCHANGED on today's engine and over stills (a told story is three scenes or more — 29 s)
  for (const still of [true, false]) for (let n = 3; n <= 32; n++) {
    const q = filmQuote({ way: "narrated", still, scenes: n });
    assert.equal(q.tokens, tokensAt(q.rate, q.seconds), `${still ? "stills" : "today"} ${n} scenes`);
  }
  // a story engine's rate is cut finer: Seedance 2.5 at 720p pays five tokens more under about a minute, nothing after two
  assert.equal(filmQuote({ way: "narrated", scenes: 3, engine: "story:seedance25@720p" }).tokens, 615);
  assert.equal(filmQuote({ way: "narrated", scenes: 13, engine: "story:seedance25@720p" }).tokens, tokensAt(21, filmQuote({ way: "narrated", scenes: 13, engine: "story:seedance25@720p" }).seconds));
  // THE SETTLING KEEPS IT: quoted 29 s, ran 20 — worth its floor (75), not its rate (70); stills the same way (35, not 30)
  assert.equal(engineRefundOwed({ charged: 105, seconds: 29, quoted: "storymotion", ran: "storymotion", delivered: 20 }, tokensAt), 30);
  assert.equal(engineRefundOwed({ charged: 45, seconds: 29, quoted: "stills", ran: "stills", delivered: 20 }, tokensAt), 10);
  assert.equal(engineRefundOwed({ charged: 105, seconds: 29, quoted: "storymotion", ran: "stills", delivered: 20 }, tokensAt), 70);
  // never above what was charged, and nothing to do with an acted film
  assert.equal(engineRefundOwed({ charged: 20, seconds: 29, quoted: "storymotion", ran: "storymotion", delivered: 10 }, tokensAt), 0);
  assert.equal(toldFloor("kling4", 20), 0);
  assert.equal(toldEngine("kling4"), false);
  assert.ok(toldEngine("stills") && toldEngine("storymotion") && toldEngine("story:seedance25@720p"));
  assert.equal(filmQuote({ way: "acted", scenes: 1 }).tokens, tokensAt(10, filmQuote({ way: "acted", scenes: 1 }).seconds));
  assert.equal(toldFloorOf(0), 0);
  // one function for the page, the action and the settling
  assert.ok(read("app", "lib", "film-length.ts").includes('const floor = o.way === "narrated" ? toldFloor(at.engine, seconds) : 0;'));
});

/* TWO MORE RULES FROM LIVE FILMS (2026-12-14): a capless head leaned into a DETAIL clip of a hand on a pillow; a desk
 * clock read 3:17, then 3:19, then nothing readable. */
test("A DETAIL MOVES ONLY WHAT IT SHOWS, AND ANYTHING WRITTEN STAYS AS DRAWN — in the line's writer and in the drift look", () => {
  const p = sceneActionsPrompt([{ visual: "A detail: a gloved hand flat on a pillow.", seconds: 6, shot: "detail" }, { visual: "Wide. A corridor.", seconds: 8, shot: "wide" }, { visual: "Two at a desk.", seconds: 7, shot: "two" }], []);
  assert.ok(p.includes("SCENE 1 (6 seconds)\nSHOT: DETAIL — a hand or a thing fills the frame; no face is in it\nPICTURE: A detail:"));
  assert.ok(p.includes("SCENE 2 (8 seconds)\nSHOT: WIDE —") && p.includes("SCENE 3 (7 seconds)\nPICTURE: Two at a desk."), "only a detail and a wide are marked");
  assert.ok(p.includes("- A DETAIL SHOT (marked SHOT: DETAIL, or a PICTURE of only a hand or a thing) moves ONLY what the PICTURE shows: the hand, the object. Never bring a head, a face or a body into the frame, and never pull back, tilt up or pan to show whose hand it is."));
  assert.ok(p.includes("- READABLE THINGS STAY AS DRAWN: any clock, sign, label, badge or screen in the PICTURE keeps the same digits, letters and marks in every frame."));
  assert.ok(p.includes("Never write it changing, counting, ticking over, flickering, lighting up or being rewritten") && p.includes("leave it still and unread"));
  // the look is told both, by what the FIRST image shows (it is never told the shot's name), after the creature rule
  const n = HELD_THINGS_DRIFT_NOTE;
  assert.ok(n.includes("with NO head or face in it") && n.includes("a head, a face or a body coming into the later images") && n.includes("pulling back or tilting up to show whose hand it is"));
  assert.ok(n.includes("Any clock, sign, label, badge or screen in the FIRST image must read exactly the same in the later ones") && n.includes("changed, counted on, was rewritten or turned into marks that cannot be read"));
  assert.equal(n.split('answer "drifted": true').length - 1, 2);
  assert.ok(n.includes("too small or too blurred to read in the FIRST image is not judged"), "what could never be read is not a drift");
  const srv = read("app", "lib", "story-motion.server.ts");
  assert.ok(srv.includes("${CREATURE_DRIFT_NOTE} ${HELD_THINGS_DRIFT_NOTE}`, ["));
  // neither rule is sent to the VIDEO engine: it draws what it is told about (story-motion.ts → motionPrompt's own note)
  for (const sent of [actionMotionPrompt("A hand presses the pillow."), refScenePrompt("seedance25", "A hand presses the pillow.", [])]) assert.ok(!/clock|badge|label|digits/i.test(sent));
});

/* A CAST CREATURE KEEPS ITS BEHAVIOUR IN MOTION (2026-12-14): a creature written "sits upright on the sagging bed… smiling
 * at him" stood up in her clip, dropped her smile, looked down and turned away — and the look passed it. */
import { creatureBehaviourNote } from "../app/lib/ref-engines.ts";
import { PREVIEW_STOCK_CHARACTERS, STOCK_CHARACTERS } from "../app/lib/stock-characters.ts";

test("A CAST CREATURE MOVES ONLY AS ITS OWN BEHAVIOUR LINE ALLOWS — handed to the line's writer and to the look, for every creature", () => {
  // every stock creature has its line (the other builder's: what it does, what it never does)
  const creatures = [...STOCK_CHARACTERS, ...PREVIEW_STOCK_CHARACTERS].filter((c) => c.kind === "monster");
  assert.ok(creatures.length >= 6);
  for (const c of creatures) assert.ok(typeof c.behaviour === "string" && c.behaviour.length > 30, `${c.id} says how it behaves`);
  for (const c of creatures) {
    const one = { name: c.name, behaviour: c.behaviour as string };
    // THE WRITER: the scene the creature is in carries its line; a scene it is not in carries none
    const p = sceneActionsPrompt([{ visual: `Over the shoulder: ${c.name} sits on the bed.`, seconds: 8, shot: "over", creatures: [one] }, { visual: "A corridor.", seconds: 6 }], [c.name]);
    assert.ok(p.includes(`SCENE 1 (8 seconds)\nCREATURE: ${c.name} — how it behaves: ${(c.behaviour as string).replace(/\s+/g, " ").trim().slice(0, 320)}\nPICTURE: Over the shoulder:`), c.id);
    assert.ok(p.includes("SCENE 2 (6 seconds)\nPICTURE: A corridor."), c.id);
    // THE LOOK: its expression and posture are its signature, whatever the shot was asked
    const n = creatureBehaviourNote([one]);
    assert.ok(n.startsWith(`THIS PICTURE HAS A CREATURE IN IT, AND THIS IS HOW IT BEHAVES: ${c.name} — `), c.id);
    assert.ok(n.includes("Its EXPRESSION and its POSTURE in the FIRST image are its signature."), c.id);
  }
  const p = sceneActionsPrompt([{ visual: "A room.", seconds: 5 }], []);
  assert.ok(p.includes("- A CREATURE MOVES ONLY AS ITS OWN LINE ALLOWS:") && p.includes("sitting stays sitting, standing stays standing, a smile stays that smile, stillness stays still"));
  assert.ok(p.includes("It does not get up, sit down, turn away, look elsewhere or change its expression on its own.") && p.includes("Give the scene's movement to the other people and to the camera."));
  assert.ok(!p.includes("\nCREATURE: "), "no creature in the scene: no line");
  const n = creatureBehaviourNote([{ name: "X", behaviour: 'still, "watching"' }]);
  for (const must of ["a fixed smile dropped, softened or became another expression", "sitting became standing, standing became sitting or crouching", "turned away or looked elsewhere when it was watching someone", "something its line says it never does", "EVEN IF the shot was asked to do so", "is not a change."]) assert.ok(n.includes(must), must);
  assert.ok(!n.includes('"watching"'), "a quote in a line cannot close the sentence");
  assert.equal(creatureBehaviourNote([]), "");
  assert.equal(creatureBehaviourNote(null), "");
  assert.equal(creatureBehaviourNote([{ name: "X", behaviour: "" }]), "", "a creature with no line is not judged by one");
  // BY KIND: nothing in the rule or the note names one creature
  for (const c of creatures) assert.ok(!new RegExp(`\\b${c.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(creatureBehaviourNote([{ name: "X", behaviour: "y" }])), c.id);
  // the story finds each cast creature's line by its own portrait, per scene, and hands it to both — on every engine
  const nar = read("app", "lib", "narrated-story.server.ts");
  assert.ok(nar.includes('const behaviours: SceneCreature[] = (opts.cast || []).filter((c) => c && c.name && c.kind === "monster").map((c) => ({ name: c.name, behaviour: [...STOCK_CHARACTERS, ...PREVIEW_STOCK_CHARACTERS].find((a) => a.id === stockIdOfFace(c.faceUrl))?.behaviour || "" })).filter((c) => !!c.behaviour);'));
  assert.ok(nar.includes("const creaturesIn = (seen: string): SceneCreature[] => behaviours.filter((c) => presentIn(c.name, seen));"));
  assert.ok(nar.includes("...(sceneCreatures.size ? { creatures: sceneCreatures } : {}), ...(sceneHeads.size ? { heads: sceneHeads } : {}),"));
  const srv = read("app", "lib", "story-motion.server.ts");
  assert.ok(srv.includes("const beings = creatureBehaviourNote(o.creatures?.get(seed));"));
  // said AFTER what the shot was asked (which calls the line's asks expected) and BEFORE the rules that stand over everything
  const line = srv.slice(srv.indexOf("return parseDrift(String(await anthropicVision("));
  assert.ok(line.indexOf("actedDriftNote(action)") < line.indexOf("${beings ? ` ${beings}` : \"\"}") && line.indexOf("${beings ? ` ${beings}` : \"\"}") < line.indexOf("${CREATURE_DRIFT_NOTE}"));
});

/* THE FIRST OTHER-GENRE FILM (Mystery, 2026-12-14): its wide scene's man walked out of frame by four seconds and the rest
 * was an empty house; and the last words of scene two were still drawn on the first frame of scene three. */
import { cardsInsideCuts, type Card } from "../app/lib/narrated-core.ts";

test("EVERYONE STAYS IN FRAME AND THE ACTION FILLS ITS SECONDS — the line's writer is told both, and how long each scene runs", () => {
  const p = sceneActionsPrompt([{ visual: "Wide. A hallway; DANIEL kneels at the letterbox.", caption: "He posted it.", seconds: 9.2, shot: "wide" }], ["DANIEL"]);
  assert.ok(p.includes("SCENE 1 (9 seconds)"), "the writer is told the scene's length");
  assert.ok(p.includes("- EVERYONE STAYS IN THE FRAME FOR THE WHOLE CLIP: nobody walks out of the picture, leaves through a door or passes out of sight unless the PICTURE's own words say they leave. A clip that ends on an empty room is wrong."));
  assert.ok(p.includes("- FILL THE SECONDS: each scene says how many seconds it runs. Pace the action so it is still going at the END of them") && p.includes("never finish it in the first half") && p.includes("in the last second."));
  // the wide rule's own examples no longer send anybody out of the picture
  const wide = p.slice(p.indexOf("- A WIDE SHOT"), p.indexOf("- EVERYONE STAYS"));
  assert.ok(wide.length > 100 && !wide.includes("out of sight") && !wide.includes("out of frame"));
  assert.ok(p.includes("climbs most of the stairs."));
});

test("A CAPTION NEVER SITS OVER THE CUT — each card ends before the frame its scene is cut away on, and starts on its own scene", () => {
  const fps = 30;
  // scene 2's first word is heard at 9.3167 s: the cut's frame is round(9.3167 x 30) = 280, which is 9.3333 s
  const windows = [{ t0: 0, t1: 9.3167 }, { t0: 9.3167, t1: 18.49 }, { t0: 18.49, t1: 27 }];
  const cards: Card[] = [
    { text: "A LETTER CAME", t0: 0.2, t1: 1.4 },
    { text: "QUITE SAT RIGHT", t0: 8.1, t1: 9.3167, words: [{ text: "QUITE", t0: 8.1, t1: 8.5 }, { text: " SAT", t0: 8.5, t1: 8.9 }, { text: " RIGHT", t0: 8.9, t1: 9.3167 }] },
    { text: "SHE HELD IT", t0: 9.3167, t1: 10.4 },
    { text: "OUT TO HIM", t0: 17.6, t1: 18.49 },
    { text: "THE END", t0: 18.49, t1: 26.5 },
  ];
  const out = cardsInsideCuts(cards, windows, fps);
  const frameOf = (k: number) => Math.round(windows[k].t0 * fps); // the first frame of scene k
  const drawnOn = (c: Card, f: number) => f / fps >= c.t0 && f / fps <= c.t1; // ffmpeg's between(t, t0, t1)
  // BEFORE: scene two's last card was drawn on the first frame of scene three (18.49 s is frame 555, at 18.5 s — no:
  // frame 555 is 18.5 s, after the card; the fault is the frame the cut ROUNDS DOWN to) — so the example has one of each
  assert.equal(frameOf(1), 280);
  assert.equal(frameOf(2), 555);
  for (const [i, k] of [[0, 0], [1, 0], [2, 1], [3, 1], [4, 2]] as const) {
    if (k + 1 < windows.length) for (let f = frameOf(k + 1); f < frameOf(k + 1) + 3; f++) assert.ok(!drawnOn(out[i], f), `${out[i].text} is not on frame ${f} of the next picture`);
    if (k > 0) assert.ok(!drawnOn(out[i], frameOf(k) - 1), `${out[i].text} is not on the last frame of the picture before`);
    assert.ok(out[i].t1 > out[i].t0 && out[i].text === cards[i].text);
  }
  // it is still up on the LAST frame of its own scene, and nothing that was already inside its scene moves
  assert.ok(drawnOn(out[1], frameOf(1) - 1) && drawnOn(out[3], frameOf(2) - 1));
  assert.deepEqual(out[0], cards[0]);
  assert.equal(out[4].t1, 26.5);
  // a lit word never outlasts its card
  for (const w of out[1].words || []) assert.ok(w.t0 >= out[1].t0 && w.t1 <= out[1].t1);
  // THE FAULT ITSELF: a cut whose frame falls BEFORE the next scene's first word (rounded down) had the old card on it
  const early = [{ t0: 0, t1: 9.349 }, { t0: 9.349, t1: 20 }]; // round(9.349 x 30) = 280, which is 9.3333 s: before 9.349
  const old: Card = { text: "QUITE SAT RIGHT", t0: 8.1, t1: 9.349 };
  assert.ok(drawnOn(old, 280), "as it was: the old scene's words on the new picture's first frame");
  assert.ok(!drawnOn(cardsInsideCuts([old], early, fps)[0], 280) && drawnOn(cardsInsideCuts([old], early, fps)[0], 279));
  // one scene, no cards, or a card with no frame of its own left: as they came
  assert.deepEqual(cardsInsideCuts(cards, [windows[0]], fps), cards);
  assert.deepEqual(cardsInsideCuts([], windows, fps), []);
  const sliver: Card = { text: "X", t0: 9.32, t1: 9.325 };
  assert.ok(cardsInsideCuts([sliver], windows, fps)[0].t1 > cardsInsideCuts([sliver], windows, fps)[0].t0);
  // the cut applies it once, before anything is drawn — a long story's parts and the styled look get the same cards
  const nar = read("app", "lib", "narrated-story.server.ts");
  const at = nar.indexOf("o = { ...o, cards: cardsInsideCuts(o.cards, o.windows, FPS) };");
  assert.ok(at > 0 && at < nar.indexOf("const cap = captionGraph(o.cards,") && at < nar.indexOf("return cutInParts({ ...o,"));
  // the cut itself is on the narration, never on a clip's length: every scene is exactly its window's frames
  assert.ok(nar.includes("const frames = o.windows.map((w, i) => Math.round((i === N - 1 ? total : w.t1) * FPS) - Math.round(w.t0 * FPS));"));
  assert.ok(read("app", "lib", "story-motion.ts").includes("trim=end_frame=${Math.max(2, Math.round(frames))},setpts=PTS-STARTPTS"));
});

/* TWO-PERSON SHOTS (2026-12-14): six films on today's engine with action lines, eighteen clips, two dropped — both the
 * LAST scene, both with two people in frame (an envelope thrown down; "a second copy of the worker figure appeared"). */
import { headsIn } from "../app/lib/ref-engines.ts";

test("A TWO-PERSON SHOT IS WRITTEN SMALL, AND TODAY'S ENGINE IS TOLD THE HEAD COUNT — only where the count can be trusted", () => {
  // THE WRITER: the scene says how many are in frame, and the rule says why it is kept small
  const p = sceneActionsPrompt([{ visual: "Together: MEI holds the door open for DANIEL.", seconds: 9, shot: "two", people: 2 }, { visual: "DANIEL at the window.", seconds: 7, people: 1 }, { visual: "A hallway.", seconds: 6 }], ["MEI", "DANIEL"]);
  assert.ok(p.includes("SCENE 1 (9 seconds)\nPEOPLE IN FRAME: 2\nPICTURE: Together:"));
  assert.ok(p.includes("SCENE 2 (7 seconds)\nPICTURE: DANIEL at the window.") && p.includes("SCENE 3 (6 seconds)\nPICTURE: A hallway."), "one person, or nobody counted: no mark");
  for (const must of ["- TWO OR MORE PEOPLE IN FRAME (marked PEOPLE IN FRAME, or a PICTURE with two people in it) is where the video engine goes wrong", "it invents a second copy of somebody, an extra person, or a thing thrown or dropped", "ONE clear action by ONE person — a turn of the head, a hand, one step — while the other stays nearly still", "Nobody enters, nobody leaves, nobody crosses in front of the other, and nothing is handed, passed, thrown or dropped between them", "The camera holds or pushes in slowly."]) assert.ok(p.includes(must), must);
  // TODAY'S ENGINE: the head count, after what is held and before the eyeline — the one thing it is told is in its picture
  const two = actionMotionPrompt("MEI turns her head toward the door.", 2);
  assert.ok(two.includes("nobody and nothing is added. Exactly 2 people are in this shot from its first frame to its last; nobody else appears, and nobody is seen twice. Nobody looks at the camera"));
  assert.ok(actionMotionPrompt("He turns.", 1).includes(" Exactly one person is in this shot from its first frame to its last;"));
  for (const none of [undefined, null, 0, NaN, -1]) assert.equal(actionMotionPrompt("He turns.", none as number), actionMotionPrompt("He turns."), String(none));
  assert.ok(!actionMotionPrompt("He turns.").includes("Exactly"));
  // WHERE THE COUNT IS NOT SAID: a detail (a hand is not a person to draw whole), words that put others in the room, nobody
  assert.equal(headsIn("Together: MEI holds the door for DANIEL.", "two", 2), 2);
  assert.equal(headsIn("DANIEL alone on the stairs.", "walk", 1), 1);
  assert.equal(headsIn("A detail: DANIEL's hand on the envelope.", "detail", 1), 0);
  assert.equal(headsIn("Wide. DANIEL pushes through the crowd at the station.", "wide", 1), 0);
  assert.equal(headsIn("MEI and DANIEL among the other guests.", "two", 2), 0);
  assert.equal(headsIn("Two nurses pass behind DANIEL.", null, 1), 0);
  assert.equal(headsIn("An empty hallway.", "wide", 0), 0);
  assert.equal(headsIn(null, null, 3), 3);
  // the story counts the maker's cast and its own, each once, per scene — to the writer and to the engine
  const nar = read("app", "lib", "narrated-story.server.ts");
  assert.ok(nar.includes("const everyone = [...new Set([...(opts.cast || []).map((c) => c?.name || \"\").filter(Boolean), ...cards.map((c) => c.name)])];"));
  assert.ok(nar.includes("const headsOf = (s: { visual?: string | null; cam?: unknown }): number => headsIn(s.visual, sceneShot(s), everyone.filter((n) => presentIn(n, s.visual || \"\")).length);"));
  assert.ok(nar.includes("people: headsOf(s), seconds:") && nar.includes("...(sceneHeads.size ? { heads: sceneHeads } : {}),"));
  assert.ok(read("app", "lib", "story-motion.server.ts").includes("prompt: actionMotionPrompt(asked, o.heads?.get(seed), o.cams?.[i], o.several?.has(seed)), durationSec: ask, "));
});

/* A DETAIL WAS PULLED BACK (2026-12-14, a Drama film): "a flour-dusted hand lifts a worn recipe card" — the engine pulled
 * back and tilted up, and the look rightly threw the clip away. Nine films, twenty-seven clips, three drops. */
import { falVideoBody } from "../app/lib/fal-video-body.ts";

test("A DETAIL'S CAMERA IS LOCKED — in the engine's own prompt and in the request, and its action is tiny", () => {
  // THE ENGINE PROMPT: only how the view is held — it names nothing new — and only for a detail
  const d = actionMotionPrompt("The fingers lift the card an inch.", 0, "detail");
  assert.ok(d.includes(" The camera is locked on this close view for the whole clip: no pull back, no tilt up, no pan; the framing in the first frame is the framing in the last. Only what is already in frame moves. Nobody looks at the camera"));
  for (const shot of [undefined, null, "wide", "two", "close", "over", "walk", "nonsense"]) assert.equal(actionMotionPrompt("He turns.", 2, shot as string), actionMotionPrompt("He turns.", 2), String(shot));
  assert.ok(!actionMotionPrompt("He turns.", 1, "close").includes("locked"));
  assert.ok(!d.includes("Exactly"), "a detail is never given a head count (headsIn)");
  // THE REQUEST: Seedance 1 Pro Fast's own field, sent only when asked — every other body is what it was
  const M = STORY_MOTION_MODEL, base = { startImage: "https://x/renders/a-n.jpg", prompt: "p", durationSec: 6 };
  assert.deepEqual(falVideoBody(M, { ...base, cameraFixed: true }), { prompt: "p", image_url: "https://x/renders/a-n.jpg", resolution: "1080p", duration: "6", camera_fixed: true });
  assert.deepEqual(falVideoBody(M, base), { prompt: "p", image_url: "https://x/renders/a-n.jpg", resolution: "1080p", duration: "6" });
  assert.deepEqual(falVideoBody(M, { ...base, cameraFixed: false }), falVideoBody(M, base));
  for (const other of ["fal-ai/kling-video/v2.6/pro/image-to-video", "fal-ai/pixverse/v6/image-to-video", "bytedance/seedance-2.5/image-to-video"]) {
    assert.ok(!("camera_fixed" in falVideoBody(other, { ...base, cameraFixed: true })), `${other} is not sent a field it may not have`);
  }
  // asked for a DETAIL scene that has an action line — the held-picture path (what members get today) is as it was
  const srv = read("app", "lib", "story-motion.server.ts");
  assert.ok(srv.includes('prompt: actionMotionPrompt(asked, o.heads?.get(seed), o.cams?.[i], o.several?.has(seed)), durationSec: ask, ...(o.cams?.[i] === "detail" ? { cameraFixed: true } : {}) });'));
  assert.ok(srv.includes('prompt: motionPrompt(o.visuals[i] || "", o.cams?.[i]), durationSec: ask });'));
  // THE WRITER: a detail's line is tiny, and its camera does not move
  const p = sceneActionsPrompt([{ visual: "A detail: a flour-dusted hand on a recipe card.", seconds: 7, shot: "detail" }], []);
  assert.ok(p.includes("The camera is LOCKED: it does not move at all. Keep the action TINY — fingers closing, a card lifting an inch, a thumb moving across it — one small motion that lasts the seconds."));
  assert.ok(!p.includes("The camera holds or creeps in."));
});

test("WHAT IS ON A PERSON STAYS ON THEM, AND A CROWD STANDS AS IT IS — said to today's engine wherever two or more share the picture", async () => {
  const { companyIn } = await import("../app/lib/ref-engines.ts");
  // who else is in it: two or three of the cast — several; words that put others in the room, or four of the cast — a crowd
  assert.equal(companyIn("DANIEL and OMAR at the cake table.", "two", 2), "several");
  assert.equal(companyIn("DANIEL, OMAR and MEI by the door.", "wide", 3), "several");
  assert.equal(companyIn("DANIEL and OMAR at the cake table, a crowd of coworkers behind them.", "wide", 2), "crowd");
  assert.equal(companyIn("MEI on the stage, the audience below.", "wide", 1), "crowd");
  assert.equal(companyIn("Four of them around the table.", "wide", 4), "crowd");
  assert.equal(companyIn("MEI alone at the window.", "close", 1), "");
  assert.equal(companyIn("An empty kitchen.", "wide", 0), "");
  assert.equal(companyIn("A hand on the cake knife, guests behind.", "detail", 2), "", "a detail holds no whole person");
  // the engine's prompt: the sentence, only when told so — and it names nothing in the picture
  const WORN = " Nothing on anyone's face, hands or clothes appears, spreads, or moves to another person; what each person wears and carries at the first frame is what they wear and carry at the last.";
  const two = actionMotionPrompt("OMAR turns his head toward the cake.", 2, "two", true);
  assert.ok(two.includes(WORN));
  assert.ok(two.indexOf("Exactly 2 people are in this shot") < two.indexOf(WORN) && two.indexOf(WORN) < two.indexOf("Nobody looks at the camera"));
  // a crowd: no head count (it cannot be trusted there), and still the sentence
  const crowd = actionMotionPrompt("OMAR turns his head toward the cake.", 0, "wide", true);
  assert.ok(crowd.includes(WORN) && !crowd.includes("Exactly"));
  for (const off of [undefined, false, null]) assert.equal(actionMotionPrompt("He turns.", 1, "close", off as boolean), actionMotionPrompt("He turns.", 1, "close"), String(off));
  assert.ok(!actionMotionPrompt("He turns.", 1, "close").includes("Nothing on anyone's"));
  assert.ok(!/\b(?:frosting|blood|mud|bandage|glasses|hat)\b/i.test(WORN), "it names nothing new");
  // the line's writer: a crowd is marked, and the line stays on the named people
  const p = sceneActionsPrompt([
    { visual: "DANIEL and OMAR at the cake table, a crowd of coworkers behind them.", seconds: 9, shot: "wide", crowd: true },
    { visual: "MEI alone at the window.", seconds: 8, shot: "close" },
  ], ["DANIEL", "OMAR", "MEI"]);
  assert.equal(p.split("\nOTHERS IN FRAME: a crowd beside the named people").length - 1, 1, "only the crowd scene is marked");
  assert.ok(p.includes("- A CROWD (marked OTHERS IN FRAME, or four or more PEOPLE IN FRAME): the line stays on the NAMED people only"));
  assert.ok(p.includes("Everyone else in the picture stands as they are, small shifts of weight only"));
  // in the code: the story works it out by the picture and hands it to the writer and to today's engine
  const nar = read("app", "lib", "narrated-story.server.ts");
  assert.ok(nar.includes("companyIn(s.visual, sceneShot(s), everyone.filter((n) => presentIn(n, s.visual || \"\")).length);"));
  assert.ok(nar.includes("({ crowd: companyOf(s) === \"crowd\", visual: s.visual || \"\","));
  assert.ok(nar.includes("...(sceneSeveral.size ? { several: sceneSeveral } : {}),"));
  const srv = read("app", "lib", "story-motion.server.ts");
  assert.ok(srv.includes("prompt: actionMotionPrompt(asked, o.heads?.get(seed), o.cams?.[i], o.several?.has(seed)), durationSec: ask, "));
  // …and a scene with no action line (what members get today) is asked exactly as before
  assert.ok(srv.includes("prompt: motionPrompt(o.visuals[i] || \"\", o.cams?.[i]), durati"));
});

test("WHAT TODAY'S ENGINE WAS TAUGHT IS SAID TO KLING 4 TOO — the head count, what is on each person, a detail's lock (words: it has no switch)", async () => {
  const { heldNotes } = await import("../app/lib/story-motion.ts");
  const still = "https://easymodeapp.com/renders/nst-1-0-abc.jpg", daniel = "https://easymodeapp.com/renders/daniel-o0.webp", omar = "https://easymodeapp.com/cast-elements/omar/front.jpg";
  // one function writes the sentences for both engines: today's prompt is what it was
  assert.equal(heldNotes(), "");
  assert.equal(heldNotes(2, "two", true), " Exactly 2 people are in this shot from its first frame to its last; nobody else appears, and nobody is seen twice. Nothing on anyone's face, hands or clothes appears, spreads, or moves to another person; what each person wears and carries at the first frame is what they wear and carry at the last.");
  assert.ok(actionMotionPrompt("OMAR turns.", 2, "two", true).includes(`nobody and nothing is added.${heldNotes(2, "two", true)} Nobody looks at the camera`));
  // a story engine's scene: the same sentences, after the action and before the closing line
  const line = "OMAR turns his head toward the cake.";
  const two = refSceneTake({ engine: "kling4", still, cast: [{ name: "Daniel", img: daniel }, { name: "Omar", img: omar }], action: line, told: 8, aspect: "9:16", held: { people: 2, shot: "two", several: true } });
  assert.ok(two.ok);
  assert.equal(two.take.input.prompt, `The shot begins on its first frame exactly as it is. Daniel is the person in @Image1 and keeps that face for the whole shot. Omar is the person in @Image2 and keeps that face for the whole shot. ${line} ${heldNotes(2, "two", true).trim()} One continuous shot, no cut. Nobody speaks and nobody looks at the camera; no words appear on screen.`);
  assert.equal(two.take.input.start_image_url, still);
  assert.deepEqual(two.take.input.image_urls, [daniel, omar]);
  assert.equal(two.take.input.resolution, "1080p");
  assert.ok(!("camera_fixed" in two.take.input) && !("generate_audio" in two.take.input), "Kling 4's request has neither field");
  // a DETAIL: the camera is locked in words, and NO portrait is handed over beside a hand
  const detail = refSceneTake({ engine: "kling4", still, cast: [{ name: "Daniel", img: daniel }], action: "The fingers lift the card an inch.", told: 5, aspect: "9:16", held: { people: 0, shot: "detail" } });
  assert.ok(detail.ok);
  assert.ok(String(detail.take.input.prompt).includes("The camera is locked on this close view for the whole clip: no pull back, no tilt up, no pan;"));
  assert.ok(!String(detail.take.input.prompt).includes("is the person in") && !("image_urls" in detail.take.input));
  assert.equal(detail.take.input.start_image_url, still);
  // the same on the premium pick (its still is its first picture)
  const sd = refSceneTake({ engine: "seedance25", resolution: "720p", still, cast: [{ name: "Daniel", img: daniel }], action: "The fingers lift the card an inch.", told: 5, aspect: "9:16", held: { shot: "detail" } });
  assert.ok(sd.ok);
  assert.deepEqual(sd.take.input.image_urls, [still]);
  // nothing held, nothing added: a scene asked as before is asked exactly as before
  assert.equal(refScenePrompt("kling4", line, ["Daniel"], {}), refScenePrompt("kling4", line, ["Daniel"]));
  // a scene shorter than the engine's shortest clip: its shortest is taken (and cut to the scene by the story's own cut)
  assert.deepEqual([1.5, 2.2, 3].map((n) => refSceneSeconds("kling4", n)), [3, 3, 3]);
  // in the code: handed over by the picture; the lines are written for every story on a story engine unless switched off
  const srv = read("app", "lib", "story-motion.server.ts");
  assert.ok(srv.includes("action: asked, told: need, aspect: o.ref!.aspect, held });"));
  // …every clip is stripped of its sound and looked at, whatever engine made it; a clip that drifted is dropped
  assert.ok(srv.includes('const r = await runFfmpeg(["-y", "-i", raw, "-an", "-vf",'));
  assert.ok(srv.includes("const look = castWay ? null : await (asked || beings ? lookAtClip(o.base, seed, file, o.visuals[i], asked, beings) : lookAtClip(o.base, seed, file, o.visuals[i])).catch(() => null);"));
  // …and a scene kept as its still, or moved for only part of the story, is given back at the still rate
  assert.equal(engineRefundOwed({ charged: 335, seconds: 29, quoted: "story:kling4@1080p", ran: "stills" }, tokensAt), 335 - Math.max(tokensAt(1.5, 29), tokensAt(1, toldFloor("stills", 29))));
  assert.ok(engineRefundOwed({ charged: 335, seconds: 29, quoted: "story:kling4@1080p", ran: "story:kling4@1080p", moved: 19 }, tokensAt) > 0);
  assert.equal(engineRefundOwed({ charged: 335, seconds: 29, quoted: "story:kling4@1080p", ran: "story:kling4@1080p", moved: 29 }, tokensAt), 0);
});
