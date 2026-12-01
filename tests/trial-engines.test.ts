/**
 * CHEAPER DIALOGUE ENGINES, ON TRIAL (2026-11-30). The owner: "anime will be longer than other films, lets try cheaper
 * engines with same perfected prompt". An operator's film can be made shot for shot on a cheaper engine; what each is
 * asked for is fal's own schema (read 2026-11-30), and nobody but an operator can send the key.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ANIME_DIALOGUE_ENGINE, TRIAL_DIALOGUE_ENGINES, falVideoBody, trialEngineOf, wanFlashSeconds } from "../app/lib/fal-video-body.ts";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8").split("\r\n").join("\n");
const base = { startImage: "https://x/seed.png", prompt: "She says: put it down.", generateAudio: true };

test("every trial engine is cheaper than Kling 3 Omni standard with sound ($0.112 a second)", () => {
  for (const e of Object.values(TRIAL_DIALOGUE_ENGINES)) assert.ok(e.perSecond < 0.112 && e.promptMax <= 2500, e.name);
  assert.equal(trialEngineOf("seedance15"), "seedance15");
  assert.equal(trialEngineOf("kling3"), "");
  assert.equal(trialEngineOf("constructor"), "");
  assert.equal(trialEngineOf(null), "");
});

test("Seedance 1.5 Pro: 720p, the frame's shape by name, 4 to 12 seconds, sound asked, an end picture when given", () => {
  const b = falVideoBody(TRIAL_DIALOGUE_ENGINES.seedance15.model, { ...base, durationSec: 7, aspect: "9:16", endImage: "https://x/end.png" });
  assert.deepEqual(b, { prompt: base.prompt, image_url: base.startImage, resolution: "720p", aspect_ratio: "9:16", duration: "7", generate_audio: true, end_image_url: "https://x/end.png" });
  assert.equal(falVideoBody(TRIAL_DIALOGUE_ENGINES.seedance15.model, { ...base, durationSec: 15 }).duration, "12");
  assert.equal(falVideoBody(TRIAL_DIALOGUE_ENGINES.seedance15.model, { ...base, durationSec: 2 }).duration, "4");
});

test("PixVerse v6: its own sound switch, a number of seconds; Wan 2.6 Flash: 5, 10 or 15, one shot, the words as written", () => {
  const p = falVideoBody(TRIAL_DIALOGUE_ENGINES.pixverse6.model, { ...base, durationSec: 8 });
  assert.equal(p.generate_audio_switch, true);
  assert.equal(p.duration, 8);
  assert.equal(p.resolution, "720p");
  const w = falVideoBody(TRIAL_DIALOGUE_ENGINES.wan26f.model, { ...base, durationSec: 7 });
  assert.equal(w.duration, "10");
  assert.equal(w.multi_shots, false);
  assert.equal(w.enable_prompt_expansion, false);
  assert.equal(w.resolution, "720p");
  assert.deepEqual([wanFlashSeconds(4), wanFlashSeconds(5), wanFlashSeconds(11), wanFlashSeconds(undefined)], [5, 5, 15, 5]);
});

test("the older Seedance and Kling bodies are what they were", () => {
  assert.equal(falVideoBody("fal-ai/bytedance/seedance/v1/pro/fast/image-to-video", { ...base, durationSec: 6 }).resolution, "1080p");
  assert.equal(falVideoBody("fal-ai/kling-video/o3/standard/image-to-video", { ...base, durationSec: 6 }).duration, "6");
});

test("a drawn film is made on the cheaper engine unless told otherwise", () => {
  const eng = read("../app/lib/film-dialogue.server.ts");
  assert.equal(ANIME_DIALOGUE_ENGINE, "seedance15");
  assert.ok(eng.includes("|| (drawn && opts.dialogueEngine !== \"veo\" && process.env.ANIME_ENGINE !== \"kling\" ? ANIME_DIALOGUE_ENGINE : \"\");"));
});

test("only an operator's film carries it; a refused shot is made on Kling", () => {
  const ui = read("../app/routes/web.film.tsx");
  assert.ok(ui.includes("const filmTrialEngine = isAdminEmail(account.email) ? trialEngineOf("));
  assert.ok(!/name="filmTrialEngine"/.test(ui), "nothing on the page offers it");
  const eng = read("../app/lib/film-dialogue.server.ts");
  assert.ok(eng.includes("if (engine.startsWith(\"trial:\")) engine = \"kling3\";"));
  assert.ok(eng.includes("prompt: clampKlingPrompt(prompt, trial.promptMax)"));
  assert.ok(read("../app/lib/job-queue.server.ts").includes("trialEngine: typeof payload.filmTrialEngine === \"string\" ? payload.filmTrialEngine : undefined,"));
});
