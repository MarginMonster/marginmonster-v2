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
import {
  FILM_ENGINE_COSTS, LEAN_EXTRA, MAKER_NEEDS, REF_ENGINES, REF_ENGINE_KEYS, REF_READ, engineRate, refEngineCost, refEngineLacks, refEngineOf,
  refEngineOfferedTo, refEngineRate, refEnginesFor, refListPrice, refResolution, tokenPricedSecond, tokensPerSecondFor,
} from "../app/lib/film-engine-costs.ts";
import { REF_BODY_KNOWN, falQueueUrl, refQueueUrls, refTake, refTakeTokens, refVideoUrl, refWord } from "../app/lib/ref-engines.ts";
import { BENCH_KLING4_ENDPOINTS, benchBody } from "../app/lib/kling-bench.ts";
import { PROFIT_SHARE, TOKEN_VALUE_ANNUAL } from "../app/lib/plan-config.ts";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (...p: string[]) => fs.readFileSync(path.join(root, ...p), "utf8").split(String.fromCharCode(13, 10)).join(String.fromCharCode(10));
const OFFERED = ["kling4", "kling4flash", "seedance25flash", "seedance20mini", "wan30", "veo31ref"] as const;
// the human in every take here is the owner's own avatar
const DANIEL = "/renders/daniel-o0.webp";
const STILL = "/renders/scene-01.jpg";
const take = (engine: string, over: Record<string, unknown> = {}) => refTake({ engine, prompt: "Daniel looks up from the desk and smiles.", refs: [DANIEL], seconds: 8, aspect: "9:16", ...over });

test("THE LIST: the engines the owner asked for are offered, the rest are recorded and not offered", () => {
  assert.deepEqual(REF_ENGINE_KEYS.filter((k) => REF_ENGINES[k].offered), [...OFFERED]);
  assert.deepEqual(REF_ENGINE_KEYS.filter((k) => !REF_ENGINES[k].offered).sort(), ["happywan", "minimaxh3", "omniflash12", "pixversec1", "seedance20fast", "seedance25", "wan30prime"]);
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
        assert.ok(cost > refListPrice(k, r), `${k} ${r} ${use}: a film second costs more than the engine's own`);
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
  assert.deepEqual(OFFERED.map((k) => refEngineRate(k, "narrated")), [11.5, 5.5, 14, 8, 10, 18]);
  assert.deepEqual(OFFERED.map((k) => refEngineRate(k, "acted")), [10, 4.5, 12.5, 6.5, 8.5, 16.5]);
  assert.equal(refEngineRate("wan30", "narrated", "480p"), 3.5);
  assert.equal(refEngineRate("seedance20mini", "narrated", "480p"), 4.5);
});

test("WHO IS OFFERED WHAT: an engine not offered, or not verified, is an operator's alone", () => {
  for (const k of REF_ENGINE_KEYS) {
    assert.equal(refEngineOfferedTo(k, true), true, k);
    assert.equal(refEngineOfferedTo(k, false), REF_ENGINES[k].offered && REF_ENGINES[k].verified, k);
  }
  assert.equal(REF_ENGINES.omniflash12.verified, false, "its page leaves token charges unpriced");
  assert.equal(refEngineOfferedTo("omniflash12", false), false);
  assert.equal(refEngineOfferedTo("seedance25", false), false);
  assert.equal(refEngineOfferedTo("nope", true), false);
});

test("WHAT A MAKER NEEDS decides which engines it may offer — and no engine is offered a real face until it is settled", () => {
  assert.deepEqual(refEnginesFor(MAKER_NEEDS.narrated, false), ["kling4", "kling4flash", "seedance25flash", "seedance20mini", "wan30"]);
  assert.deepEqual(refEnginesFor(MAKER_NEEDS.actedScene, false), ["kling4", "kling4flash", "seedance25flash", "seedance20mini", "wan30"]);
  assert.deepEqual(refEnginesFor({ ...MAKER_NEEDS.actedScene, startFrame: true }, false), ["kling4", "kling4flash"]);
  assert.deepEqual(refEnginesFor({ ...MAKER_NEEDS.actedScene, boundVoices: 2 }, false), ["kling4"]);
  assert.deepEqual(refEnginesFor({ ...MAKER_NEEDS.actedScene, multiShot: true }, false), ["kling4"]);
  assert.deepEqual(refEnginesFor(MAKER_NEEDS.houseCamera, false), ["kling4", "seedance25flash", "wan30"]);
  assert.deepEqual(refEnginesFor({ seconds: 8, minSeconds: 8, aspect: "9:16", refs: 2, audio: true }, false), [...OFFERED]);
  assert.equal(refEngineLacks("veo31ref", { seconds: 10 }), "8 seconds at most");
  assert.equal(refEngineLacks("veo31ref", { aspect: "1:1" }), "no 1:1");
  assert.equal(refEngineLacks("seedance25flash", { minSeconds: 3 }), "4 seconds at least");
  assert.equal(refEngineLacks("wan30", {}), "");
  // a real person's face: every engine is "unknown" today, so none is offered for one — to a member or an operator
  for (const k of REF_ENGINE_KEYS) assert.equal(REF_ENGINES[k].caps.realFace, "unknown", k);
  assert.deepEqual(refEnginesFor({ realFace: true }, false), []);
  assert.deepEqual(refEnginesFor({ realFace: true }, true), []);
  assert.equal(refEngineLacks("seedance25flash", { realFace: true }), "a real person's face is not settled on it");
});

test("ONE TAKE, asked of each engine the way its own page says", () => {
  assert.deepEqual([...REF_BODY_KNOWN].slice(0, 6), [...OFFERED], "every offered engine can be asked");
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
  assert.deepEqual(veo.take.input, { prompt: "Daniel looks up from the desk and smiles.", image_urls: [DANIEL], duration: "8s", aspect_ratio: "9:16", resolution: "1080p", generate_audio: true });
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
  assert.ok(loader.includes('db.customAvatar.findMany({ where: { shopId: shop.id, status: "ready" }'));
  // one take, built by the registry's builder, every file ours, under the cap
  assert.ok(action.includes("const made = refTake({"));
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
