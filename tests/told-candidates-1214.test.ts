/**
 * THE TOLD-VIDEO CANDIDATES — on the admin bench only (2026-12-14). fal's page marks the engine every member's Narrated
 * Video moves on as deprecated; these are the image-to-video takes that could stand in for it, each asked with its own
 * endpoint's fields (read off fal's API pages), beside today's engine as the baseline. Nothing here is on a member's path.
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { TOLD_CANDIDATES, TOLD_CANDIDATE_PROMPT_MAX, toldCandidateCost, toldCandidateOf, toldCandidateRate, toldCandidateStory, toldCandidateTake, toldCandidateTokens } from "../app/lib/told-candidates.ts";
import { REMOVED_ENDPOINTS, falVideoBody } from "../app/lib/fal-video-body.ts";
import { FILM_ENGINE_COSTS, STORY_FIXED, engineRate } from "../app/lib/film-engine-costs.ts";
import { PROFIT_SHARE, TOKEN_VALUE_ANNUAL } from "../app/lib/plan-config.ts";
import { STORY_MOTION_MODEL } from "../app/lib/story-motion.ts";
import { benchBody } from "../app/lib/kling-bench.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (...p: string[]): string => fs.readFileSync(path.join(here, "..", ...p), "utf8").split("\r\n").join("\n");
const take = (engine: string, seconds = 8, more: Record<string, unknown> = {}) => toldCandidateTake({ engine, prompt: "She lifts the card an inch.", start: "/renders/scene-1.jpg", seconds, ...more });
const input = (engine: string, seconds = 8): Record<string, unknown> => { const t = take(engine, seconds); assert.ok(t.ok, engine); return t.ok ? t.take.input : {}; };

test("THE LIST: today's engine is the baseline, five candidates beside it, each with the price its page gave - and no Wan", () => {
  assert.deepEqual(TOLD_CANDIDATES.map((c) => [c.key, c.endpoint, c.resolution, c.perSecond]), [
    ["i2v:today", "fal-ai/bytedance/seedance/v1/pro/fast/image-to-video", "1080p", 0.0486],
    ["i2v:h3maxturbo", "minimax/h3-max-turbo/image-to-video", "768P", 0.04],
    ["i2v:h3-480", "minimax/h3/image-to-video", "480P", 0.05],
    ["i2v:h3-768", "minimax/h3/image-to-video", "768P", 0.06],
    ["i2v:kling3std", "fal-ai/kling-video/v3/standard/image-to-video", "its own (the page names none)", 0.084],
    ["i2v:kling4flash", "kling/v4/flash/image-to-video", "720p", 0.094],
  ]);
  assert.deepEqual(TOLD_CANDIDATES.filter((c) => c.baseline).map((c) => c.key), ["i2v:today"]);
  assert.equal(TOLD_CANDIDATES[0].endpoint, STORY_MOTION_MODEL, "the baseline IS the members' engine");
  assert.match(TOLD_CANDIDATES[0].status, /deprecated/);
  assert.equal(TOLD_CANDIDATES[0].perSecond, FILM_ENGINE_COSTS.storymotion.list);
  for (const c of TOLD_CANDIDATES) {
    assert.ok(!/wan|veo/i.test(c.endpoint + c.name), `${c.key}: Wan and Veo are ruled out`);
    assert.ok(!REMOVED_ENDPOINTS.includes(c.endpoint), c.key);
    assert.ok(/image-to-video$/.test(c.endpoint), c.key);
  }
  assert.equal(toldCandidateOf(" i2v:h3-768 ")?.resolution, "768P");
  for (const bad of ["", "kling4flash", "h3", "i2v:wan30", null, 4]) assert.equal(toldCandidateOf(bad), null, String(bad));
});

test("EACH REQUEST IS ITS ENDPOINT'S OWN SCHEMA: the field names, the type of the seconds, sound off where there is a switch", () => {
  const words = "She lifts the card an inch.";
  // today's engine: the very request a member's scene makes
  assert.deepEqual(input("i2v:today", 9), falVideoBody(STORY_MOTION_MODEL, { startImage: "/renders/scene-1.jpg", prompt: words, durationSec: 9 }));
  assert.equal(input("i2v:today", 9).resolution, "1080p");
  // MiniMax H3 Max Turbo and H3: image_url, a NUMBER of seconds, the resolution with a capital P, the words as written
  assert.deepEqual(input("i2v:h3maxturbo", 8), { prompt: words, image_url: "/renders/scene-1.jpg", duration: 8, resolution: "768P", prompt_expansion_mode: "disabled" });
  assert.deepEqual(input("i2v:h3-480", 6), { prompt: words, image_url: "/renders/scene-1.jpg", duration: 6, resolution: "480P", prompt_expansion_mode: "disabled" });
  assert.deepEqual(input("i2v:h3-768", 6), { prompt: words, image_url: "/renders/scene-1.jpg", duration: 6, resolution: "768P", prompt_expansion_mode: "disabled" });
  // Kling 4 Flash: start_image_url, an integer, 720p - and nothing its schema does not have
  assert.deepEqual(input("i2v:kling4flash", 12), { prompt: words, start_image_url: "/renders/scene-1.jpg", duration: 12, resolution: "720p" });
  // Kling 3 standard: start_image_url, the seconds as a STRING, sound off
  assert.deepEqual(input("i2v:kling3std", 10), { prompt: words, start_image_url: "/renders/scene-1.jpg", duration: "10", generate_audio: false });
  // no candidate is sent a field that only today's engine has, a cast, a voice or a second picture
  for (const c of TOLD_CANDIDATES.filter((x) => !x.baseline)) {
    const b = input(c.key, 8);
    for (const f of ["camera_fixed", "aspect_ratio", "elements", "image_urls", "voice_ids", "end_image_url", "target_audio_url", "multi_prompt"]) assert.ok(!(f in b), `${c.key} ${f}`);
    assert.notEqual(b.generate_audio, true, c.key);
    assert.equal(c.sound === "off", b.generate_audio === false, `${c.key}: "off" is said only where the request turns it off`);
  }
  const t = take("i2v:h3maxturbo", 8);
  assert.ok(t.ok && t.take.endpoint === "minimax/h3-max-turbo/image-to-video" && t.take.cost === 0.32 && t.take.seconds === 8);
});

test("A TAKE THAT CANNOT BE MADE IS REFUSED WITH THE REASON - never trimmed to fit", () => {
  const why = (r: ReturnType<typeof take>): string => (r.ok ? "" : r.error);
  assert.match(why(take("i2v:kling4flash", 2)), /3-20 seconds here \(its page\) - 2 was not sent/);
  assert.match(why(take("i2v:kling3std", 16)), /3-15 seconds/);
  assert.match(why(take("i2v:today", 13)), /2-12 seconds/);
  assert.match(why(take("i2v:h3-480", 13)), /2-12 seconds here \(the bench \(its page states none\)\)/);
  assert.match(why(take("i2v:h3-480", 7.5)), /whole seconds only/);
  assert.match(why(take("i2v:h3-480", 8, { start: "" })), /needs its start still/);
  assert.match(why(take("i2v:h3-480", 8, { prompt: "  " })), /needs its words/);
  assert.match(why(take("i2v:h3-480", 8, { prompt: "x".repeat(TOLD_CANDIDATE_PROMPT_MAX + 1) })), /at most 2500/);
  assert.match(why(take("wan30", 8)), /not a told-video candidate/);
  // and the start still must be OUR file: the bench's own rule turns anything else away
  const mine = take("i2v:h3-768", 8);
  assert.ok(mine.ok && benchBody(mine.take.input, "https://example.test").ok);
  const theirs = take("i2v:h3-768", 8, { start: "https://elsewhere.example/x.jpg" });
  assert.ok(theirs.ok && !benchBody(theirs.take.input, "https://example.test").ok);
});

test("WHAT IT WOULD BE SOLD FOR: the table's own 30% - today's engine comes out at today's price, a dearer second at more", () => {
  assert.equal(toldCandidateCost("i2v:today"), FILM_ENGINE_COSTS.storymotion.film);
  assert.equal(toldCandidateRate("i2v:today"), engineRate("storymotion"));
  assert.deepEqual(TOLD_CANDIDATES.map((c) => [c.key, toldCandidateRate(c.key), toldCandidateStory(c.key, 29), toldCandidateStory(c.key, 57)]), [
    ["i2v:today", 3.5, 105, 200],
    ["i2v:h3maxturbo", 3, 95, 175],
    ["i2v:h3-480", 3.5, 105, 200],
    ["i2v:h3-768", 4, 120, 230],
    ["i2v:kling3std", 5, 145, 285],
    ["i2v:kling4flash", 5.5, 160, 315],
  ]);
  // every figure keeps the 30% over the seconds' cost and the fixed sheet
  for (const c of TOLD_CANDIDATES) for (const s of [9, 29, 57, 120]) {
    assert.ok(toldCandidateStory(c.key, s) * TOKEN_VALUE_ANNUAL * (1 - PROFIT_SHARE) >= toldCandidateCost(c.key) * s + STORY_FIXED - 1e-9, `${c.key} ${s}`);
  }
  assert.deepEqual(toldCandidateTokens("i2v:kling4flash", 8), { rate: 5.5, tokens: 45 });
});

test("BENCH ONLY: the admin page asks for it through its one capped submit - and no member's story reads this file", () => {
  const page = read("app", "routes", "web.lab.engines.tsx");
  const action = page.slice(page.indexOf("export const action"), page.indexOf("type Run ="));
  assert.ok(action.indexOf("isAdminEmail(account.email)") < action.indexOf("toldCandidateOf("));
  assert.ok(action.includes("const refMade = cand ? null : refTake({"));
  assert.ok(action.includes('const made = cand ? toldCandidateTake({ engine: cand.key, prompt: form.get("prompt"), start: form.get("start"), seconds: Number(form.get("seconds")) }) : refMade;'));
  assert.ok(action.includes("const body = benchBody(made.take.input, base);"), "the same our-files-only rule");
  assert.equal(action.split('method: "POST"').length - 1, 1, "the same one submit, under the same cap");
  assert.ok(action.indexOf("submits >= BENCH_MAX_SUBMITS") < action.indexOf("toldCandidateOf("));
  // the page says what each one is
  assert.ok(page.includes('{x.baseline ? "BASELINE" : "CANDIDATE"} — {x.name} · {x.resolution} · ${x.perSecond}/s — {x.endpoint}'));
  assert.ok(page.includes("not on any member's path · prices read {d.candidatesRead}"));
  assert.ok(page.includes("Read price: ${c.perSecond} a second at {c.resolution}."));
  // the members' told path: the same engine, and it does not know the candidates exist
  assert.equal(STORY_MOTION_MODEL, "fal-ai/bytedance/seedance/v1/pro/fast/image-to-video");
  const walk = (dir: string): string[] => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => d.isDirectory() ? walk(path.join(dir, d.name)) : /\.tsx?$/.test(d.name) ? [path.join(dir, d.name)] : []);
  const readers = walk(path.join(here, "..", "app")).filter((f) => /from "[^"]*told-candidates(?:\.ts)?"/.test(fs.readFileSync(f, "utf8"))).map((f) => path.basename(f)).sort();
  assert.deepEqual(readers, ["web.lab.engines.tsx"], "only the bench imports it");
});
