/* THE STOCK CAST'S OWN VOICES IN AN ACTED FILM (app/lib/cast-voice-sample.ts).
 *
 * The owner, of the first films made on the grammar engine (2026-12-01): "one of the lines she has a strong Hispanic
 * accent, the beginning she does not" and "The voices of our cast should carry over right?" — they did not: the video
 * engine voices every clip itself, and the re-voice that existed skips every designed ("ttv-") voice, which is every
 * stock actor. A spoken clip is now converted to the actor's own SAMPLE (public/voices/<id>.mp3). */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { castSampleByFace, castVoicesOn } from "../app/lib/cast-voice-sample.ts";

const root = process.cwd();
const read = (...p: string[]) => fs.readFileSync(path.join(root, ...p), "utf8").replace(/\r\n/g, "\n");
const VOICES = JSON.parse(read("app", "lib", "avatar-voices.json")) as Record<string, { voice?: string }>;

test("every stock actor has a sample, found by the portrait they were cast with", () => {
  for (const [id, v] of Object.entries(VOICES)) {
    assert.ok(fs.existsSync(path.join(root, "public", "voices", `${id}.mp3`)), `${id} has no sample`);
    assert.equal(castSampleByFace(`/avatars/${id}_0.jpg`), `/voices/${id}.mp3`);
    assert.equal(castSampleByFace(`https://test.invalid/avatars/${id}_3.jpg?v=2`), `/voices/${id}.mp3`);
    void v;
  }
  assert.equal(castSampleByFace("/avatars/mei_1.jpg"), "/voices/mei.mp3");
});

test("…and nobody else gets a stock voice: an upload, a made-up id, a path that only looks like one", () => {
  for (const no of ["", null, undefined, "/uploads/test-face.jpg", "/avatars/mei.jpg", "/avatars/../mei_0.jpg/x", "/renders/mei_0.jpg"]) assert.equal(castSampleByFace(no as string), "", String(no));
});

test("CAST_VOICES=off is the switch", () => {
  assert.equal(castVoicesOn({}), true);
  assert.equal(castVoicesOn({ CAST_VOICES: "off" }), false);
  assert.equal(castVoicesOn({ CAST_VOICES: " OFF " }), false);
});

test("the engine: a one-speaker clip of a stock actor is spoken in their own voice — the picture copied, the clip no longer", () => {
  const eng = read("app", "lib", "film-dialogue.server.ts");
  assert.ok(eng.includes("const sample = castSampleByFace(actor.faceUrl);"));
  assert.ok(eng.includes("if (!actor || isCharacterVoice(actor.voiceId || \"\")) return null;"), "a cartoon's or a creature's performed voice has its own way");
  assert.ok(eng.includes("clips[idx] = await revoiceClipFromSample(clips[idx], `${base}${own.sample}`, base);"));
  assert.ok(eng.includes("const own = voiceId ? null : clipSampleAt(idx);"), "a voice the member trained themselves still wins");
  const lib = read("app", "lib", "singing-voice.server.ts");
  const fn = lib.slice(lib.indexOf("export async function revoiceClipFromSample"), lib.indexOf("async function meanVolumeDb"));
  assert.ok(fn.includes("await separateSong(") && fn.includes("source_audio: vocals, reference_audio: sampleUrl"), "only the voice is converted; the room's own sound is kept");
  assert.ok(fn.includes("\"-c:v\", \"copy\"") && fn.includes("\"-t\", seconds.toFixed(3)"), "the picture is not re-encoded and the clip is exactly as long");
  assert.ok(fn.includes("Math.abs(ffprobeDuration(conv) - ffprobeDuration(said)) > 0.25"), "a line that changed length would slide off the lips");
});
