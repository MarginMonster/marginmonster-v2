// SEEDANCE 2.5 ON THE LEAN PATH (2026-12-20 — the owner: "we need the acted to be setup similarly to our Kling. Run max allotted
// seconds per clip and join them for continuiety"). fal's bytedance/seedance-2.5/reference-to-video takes pictures only
// (image_urls, up to 30, named @ImageN), a duration STRING "4"–"30", and has no first-frame field.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LEAN_ENGINES, leanCalls, leanRequestBody, chainParts, SEEDANCE_PICTURES_MAX } from "../app/lib/lean-scenes.ts";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const script = JSON.parse(fs.readFileSync(path.join(root, "tests", "fixtures", "room-nine-script.json"), "utf8"));
const filesFor = (id: string) => ({ frontalImage: `https://x/${id}/front.jpg`, referenceImages: [`https://x/${id}/q-left.jpg`, `https://x/${id}/profile.jpg`, `https://x/${id}/back.jpg`] });

test("Seedance: every take is a body fal's schema takes — pictures only, the opening picture first, a duration string, its own sound", () => {
  for (const key of ["seedance25", "seedance25720"] as const) {
    const engine = LEAN_ENGINES[key];
    const calls = leanCalls({ scenes: script.scenes, people: script.people, genre: "horror", targetSeconds: 60, maxSeconds: engine.maxSeconds, chainMax: engine.chainMax });
    assert.ok(calls.length >= 2);
    calls.forEach((c, i) => {
      const opening = i === 0 ? "https://x/board.jpg" : `https://x/last-${i}.jpg`;
      const b = leanRequestBody(c, { placeImage: opening, filesFor, voiceFor: () => "", aspect: "16:9", engine, guide: true, genre: "horror" }) as Record<string, unknown>;
      assert.deepEqual(Object.keys(b).sort(), ["aspect_ratio", "duration", "generate_audio", "image_urls", "prompt", "resolution", "return_last_frame"]);
      const pics = b.image_urls as string[];
      assert.equal(pics[0], opening, "picture 1 is where the take opens: the board, or the take before's last frame");
      assert.ok(pics.length <= SEEDANCE_PICTURES_MAX);
      assert.equal(b.duration, String(c.seconds));
      assert.ok(Number(b.duration) >= 4 && Number(b.duration) <= 30);
      assert.equal(b.resolution, engine.resolution);
      assert.equal(b.generate_audio, true);
      const words = String(b.prompt);
      assert.match(words, /^@Image1 is the opening picture/);
      assert.ok(!/@Element\d/.test(words), "no Kling element tags");
      // each person: their portrait and two more views, named once
      for (const p of c.elements) assert.ok(pics.includes(`https://x/${p.id}/front.jpg`), p.name);
      assert.ok(!pics.some((u) => u.endsWith("/back.jpg")), "at most two more views a person");
    });
  }
});

test("Seedance takes are as long as one call may run — the fewest takes that cut cleanly; Kling's stay as they were", () => {
  assert.deepEqual(chainParts([10, 10, 10, 10, 10, 10], [0, 0, 0, 0, 0, 0], 30, true), [[0, 1, 2], [3, 4, 5]]);
  // (Kling: one take more than the fewest is still allowed, to cut where the next take starts cleanly)
  const kling = chainParts([10, 10, 10, 10, 10, 10], [0, 0, 0, 0, 0, 0], 24);
  assert.ok(kling.length >= 3);
  assert.equal(LEAN_ENGINES.seedance25.chainMax, 30);
  assert.equal(LEAN_ENGINES.kling4.chainMax, undefined, "the fire build's takes are untouched");
});

test("Kling 4 at 720p is the same body as 1080p but its size", () => {
  const calls = leanCalls({ scenes: script.scenes, people: script.people, genre: "horror", targetSeconds: 60 });
  const o = { placeImage: "https://x/board.jpg", filesFor, voiceFor: () => "", aspect: "16:9", guide: true, genre: "horror" };
  const a = leanRequestBody(calls[0], { ...o, engine: LEAN_ENGINES.kling4 }) as Record<string, unknown>;
  const b = leanRequestBody(calls[0], { ...o, engine: LEAN_ENGINES.kling4720 }) as Record<string, unknown>;
  assert.equal(a.resolution, "1080p");
  assert.equal(b.resolution, "720p");
  assert.deepEqual({ ...b, resolution: "1080p" }, a);
});
