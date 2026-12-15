/**
 * NOTHING OFFERED, AND NO DEFAULT, NAMES AN ENDPOINT ITS PROVIDER HAS REMOVED (2026-12-14). fal removed Seedance 1.5 Pro
 * on 2026-11-11; for a month it stayed the engine every drawn film asked first and a pick on the Engine step, each shot
 * refused there and made on Kling 3 by the fall-back. fal-video-body.ts → REMOVED_ENDPOINTS is the list; every engine a
 * customer or an operator can pick, and every engine picked when nobody does, is held against it here.
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ANIME_DIALOGUE_ENGINE, REMOVED_ENDPOINTS, TRIAL_DIALOGUE_ENGINES, falVideoBody, trialEngineOf } from "../app/lib/fal-video-body.ts";
import { DEFAULT_FILM_ENGINE, FILM_ENGINE_OPTIONS, engineJobFields, filmEngineOf } from "../app/lib/film-engine-choice.ts";
import { DEFAULT_PRICE_ENGINE, REF_ENGINES, REMOVED_ENGINE_RUNS_ON, RETIRED_ENGINES, engineOfferedTo, engineRate, priceEngineOfJob } from "../app/lib/film-engine-costs.ts";
import { LEAN_ENGINES, LEAN_MODEL } from "../app/lib/lean-scenes.ts";
import { STORY_MOTION_MODEL } from "../app/lib/story-motion.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const gone = (id: string): boolean => REMOVED_ENDPOINTS.includes(id);

test("the list: Seedance 1.5 Pro, by its full endpoint id", () => {
  assert.deepEqual([...REMOVED_ENDPOINTS], ["fal-ai/bytedance/seedance/v1.5/pro/image-to-video"]);
});

test("no OFFERED engine maps to a removed endpoint: the Engine step's list, the trial engines, the lean engines, the story engines", () => {
  for (const o of FILM_ENGINE_OPTIONS) {
    const trial = TRIAL_DIALOGUE_ENGINES[trialEngineOf(engineJobFields(o.key).filmTrialEngine)];
    if (trial) assert.ok(!gone(trial.model), `${o.key} is offered and is asked of ${trial.model}`);
    assert.notEqual(o.key, "seedance15");
  }
  for (const [k, e] of Object.entries(TRIAL_DIALOGUE_ENGINES)) assert.ok(!gone(e.model), `trial engine ${k}`);
  for (const [k, e] of Object.entries(LEAN_ENGINES)) assert.ok(!gone((e as { endpoint?: string; model?: string }).endpoint || (e as { model?: string }).model || ""), `lean engine ${k}`);
  for (const [k, e] of Object.entries(REF_ENGINES)) assert.ok(!gone(e.endpoint), `story engine ${k}`);
});

test("no DEFAULT names one: the film engine, the drawn film's engine, the told story's, each telling's price engine", () => {
  assert.ok(FILM_ENGINE_OPTIONS.some((o) => o.key === DEFAULT_FILM_ENGINE));
  assert.ok(!gone(LEAN_MODEL));
  assert.ok(!gone(STORY_MOTION_MODEL));
  // a drawn film: no trial engine (Kling 3), or a trial engine that is still there
  const anime = TRIAL_DIALOGUE_ENGINES[trialEngineOf(ANIME_DIALOGUE_ENGINE)];
  assert.ok(ANIME_DIALOGUE_ENGINE === "" || !!anime, "the drawn film's engine is none, or a trial engine that exists");
  if (anime) assert.ok(!gone(anime.model));
  for (const k of Object.values(DEFAULT_PRICE_ENGINE)) assert.ok(!RETIRED_ENGINES.includes(k) && !(k in REMOVED_ENGINE_RUNS_ON), k);
});

test("a stored or posted \"seedance15\": no pick, no trial engine, offered to nobody - made and priced on Kling 3", () => {
  assert.equal(filmEngineOf("seedance15"), "");
  assert.equal(trialEngineOf("seedance15"), "");
  assert.equal(engineOfferedTo("seedance15", true), false);
  assert.equal(engineOfferedTo("seedance15", false), false);
  assert.equal(REMOVED_ENGINE_RUNS_ON.seedance15, "kling3");
  // a job queued before the removal carries both fields; it is priced on what it will be made on
  assert.equal(priceEngineOfJob({ narrated: false, filmEngine: "seedance15", dialogueEngine: "kling3", filmTrialEngine: "seedance15" }), "kling3");
  assert.equal(priceEngineOfJob({ narrated: false, filmEngine: "seedance15", dialogueEngine: "kling3" }), "kling3");
  assert.equal(priceEngineOfJob({ narrated: false, dialogueEngine: "kling3", filmTrialEngine: "pixverse6" }), "pixverse6", "a live trial engine is still itself");
  assert.ok(engineRate("kling3") > engineRate("seedance15"));
  // and whatever a caller hands the request builder, nothing is built for a removed endpoint
  for (const id of REMOVED_ENDPOINTS) assert.throws(() => falVideoBody(id, { startImage: "https://x/s.png", prompt: "x", durationSec: 5 }), /removed by its provider/);
});

test("the removed endpoint's id is written in ONE place in the app: the list", () => {
  const walk = (dir: string): string[] => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => d.isDirectory() ? walk(path.join(dir, d.name)) : /\.tsx?$/.test(d.name) ? [path.join(dir, d.name)] : []);
  for (const id of REMOVED_ENDPOINTS) {
    const hits = walk(path.join(here, "..", "app")).flatMap((f) => fs.readFileSync(f, "utf8").split("\n").filter((l) => l.includes(id)).map(() => path.basename(f)));
    assert.deepEqual(hits, ["fal-video-body.ts"], id);
  }
});
