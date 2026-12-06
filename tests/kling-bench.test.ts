/* THE KLING BENCH (routes/web.lab.kling.tsx, 2026-12-06): an admin-only way to make ONE Kling request on the live server
 * (where the fal key is) — to try the cast handed to Kling as elements on a single shot before a whole film is spent.
 * These pin its two rules: only the listed endpoints, and only OUR files (a path under /renders, /kits, /avatars becomes a
 * full URL on our site; a full URL must be on our site or fal's file store). */
import test from "node:test";
import assert from "node:assert/strict";
import { BENCH_ENDPOINTS, BENCH_MAX_SUBMITS, benchBody } from "../app/lib/kling-bench.ts";
import { BENCH_KLING4_ENDPOINTS, benchEndpointOk } from "../app/lib/kling-bench.ts";
import { LEAN_ENGINES } from "../app/lib/lean-scenes.ts";

const BASE = "https://easymodeapp.com";

test("the bench calls only the take, the take with elements, and create-voice", () => {
  assert.deepEqual([...BENCH_ENDPOINTS], [
    "fal-ai/kling-video/o3/pro/image-to-video",
    "fal-ai/kling-video/o3/pro/reference-to-video",
    "fal-ai/kling-video/o3/standard/reference-to-video",
    "fal-ai/kling-video/create-voice",
  ]);
  assert.ok(BENCH_MAX_SUBMITS > 0 && BENCH_MAX_SUBMITS <= 40);
});

test("our paths become full URLs on our site, deep inside the body too; text passes as it is", () => {
  const r = benchBody({
    prompt: "@Element1 says: \"Who moved the chair?\" — a line, not a file /renders/x",
    start_image_url: "/renders/tmv-1-a-seed.jpg",
    elements: [{ frontal_image_url: "/kits/valentina/el-front.jpg?v=2", reference_image_urls: ["/kits/valentina/el-q-left.jpg"] }],
    duration: "8",
    generate_audio: true,
  }, BASE);
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.equal(r.input.start_image_url, "https://easymodeapp.com/renders/tmv-1-a-seed.jpg");
  const el = (r.input.elements as Array<Record<string, unknown>>)[0];
  assert.equal(el.frontal_image_url, "https://easymodeapp.com/kits/valentina/el-front.jpg?v=2");
  assert.deepEqual(el.reference_image_urls, ["https://easymodeapp.com/kits/valentina/el-q-left.jpg"]);
  assert.equal(r.input.prompt, "@Element1 says: \"Who moved the chair?\" — a line, not a file /renders/x");
  assert.equal(r.input.duration, "8");
  assert.equal(r.input.generate_audio, true);
});

test("a cast member's voice sample is one of our files (create-voice)", () => {
  const r = benchBody({ voice_url: "/voices/valentina.mp3" }, BASE);
  assert.equal(r.ok, true);
  if (r.ok) assert.equal(r.input.voice_url, "https://easymodeapp.com/voices/valentina.mp3");
});

test("full URLs on our site or fal's file store pass unchanged", () => {
  const r = benchBody({ voice_url: "https://v3.fal.media/files/abc/voice.mp3", start_image_url: "https://easymodeapp.com/renders/a.jpg" }, BASE);
  assert.equal(r.ok, true);
  if (r.ok) assert.equal(r.input.voice_url, "https://v3.fal.media/files/abc/voice.mp3");
});

test("anything that is not our file refuses the whole request", () => {
  for (const bad of [
    { start_image_url: "https://example.com/face.jpg" },
    { start_image_url: "https://easymodeapp.com.evil.test/a.jpg" },
    { start_image_url: "//example.com/a.jpg" },
    { start_image_url: "/etc/passwd" },
    { start_image_url: "/renders/../../.env" },
    { elements: [{ frontal_image_url: "/uploads/someone-else.jpg" }] },
    { voice_url: "https://fal.media.example.com/x.mp3" },
  ]) {
    const r = benchBody(bad, BASE);
    assert.equal(r.ok, false, JSON.stringify(bad));
  }
  assert.equal(benchBody([], BASE).ok, false);
  assert.equal(benchBody("x", BASE).ok, false);
  assert.equal(benchBody({}, "").ok, false);
});

/* ---- KLING 4 on the bench (2026-12-06 — the lean scene engine, lean-scenes.ts) ---- */

test("Kling 4 (and its Flash) can be tried by hand on the bench — the lean path's own endpoints, nothing else", () => {
  assert.deepEqual([...BENCH_KLING4_ENDPOINTS], ["kling/v4/reference-to-video", "kling/v4/flash/reference-to-video"]);
  assert.deepEqual([...BENCH_KLING4_ENDPOINTS], [LEAN_ENGINES.kling4.model, LEAN_ENGINES.kling4flash.model]);
  for (const e of [...BENCH_ENDPOINTS, ...BENCH_KLING4_ENDPOINTS]) assert.equal(benchEndpointOk(e), true, e);
  for (const e of ["kling/v4/image-to-video", "kling/v4/text-to-video", "fal-ai/kling-video/v4/pro/reference-to-video", "", "kling/v4/reference-to-video/extra"]) assert.equal(benchEndpointOk(e), false, e);
});

test("an actor's own designed voice can read a script on the bench — that one speech endpoint, nothing else", async () => {
  const { BENCH_VOICE_ENDPOINTS } = await import("../app/lib/kling-bench.ts");
  assert.deepEqual([...BENCH_VOICE_ENDPOINTS], ["fal-ai/minimax/speech-02-hd"]);
  assert.equal(benchEndpointOk("fal-ai/minimax/speech-02-hd"), true);
  for (const e of ["fal-ai/minimax/speech-02-turbo", "fal-ai/minimax/voice-design", "fal-ai/minimax/voice-clone", "fal-ai/elevenlabs/tts"]) assert.equal(benchEndpointOk(e), false, e);
  const r = benchBody({ text: "Wait, wait — he's here? Now?", voice_setting: { voice_id: "ttv-voice-2026072008252526-bvlGzgPZ", emotion: "surprised" }, output_format: "url" }, BASE);
  assert.equal(r.ok, true, "text and a voice id are not files");
});

test("a Kling 4 scene body passes the bench's file check: our place picture and our element pictures become full URLs", () => {
  const r = benchBody({
    multi_prompt: [{ prompt: "Wide shot of the office. @Element1 says: \"Monday.\"", duration: 4 }, { prompt: "Close-up of @Element2.", duration: 3 }],
    duration: 7,
    start_image_url: "/renders/tm-master-1.jpg",
    elements: [{ frontal_image_url: "/cast-elements/mei/front.jpg?v=1", reference_image_urls: ["/cast-elements/mei/q-left.jpg?v=1"], voice_id: "958076419534371472" }],
    resolution: "1080p",
    aspect_ratio: "9:16",
  }, BASE);
  assert.equal(r.ok, true);
  if (!r.ok) return;
  assert.equal(r.input.start_image_url, "https://easymodeapp.com/renders/tm-master-1.jpg");
  assert.equal((r.input.elements as Array<Record<string, unknown>>)[0].frontal_image_url, "https://easymodeapp.com/cast-elements/mei/front.jpg?v=1");
  assert.equal((r.input.elements as Array<Record<string, unknown>>)[0].voice_id, "958076419534371472");
  assert.equal(r.input.duration, 7);
});
