/* A RE-RECORDED VOICE SAMPLE (take-elements.ts → VOICE_SAMPLE_V, 2026-12-06 — the owner: "its still kind of flat"; OMAR's
 * sample spans 4 semitones and his Kling clone reads flat). Pins: with no number an actor is exactly as before; with one,
 * the sample's address carries it and only a voice made from THAT sample is kept. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { VOICE_SAMPLE_V, elementFileUrl, voiceFromCurrentSample, voiceSampleUrl, ELEMENT_VOICE_FILE } from "../app/lib/take-elements.ts";

const BASE = "https://easymodeapp.com";

test("an actor with no re-recorded sample: the address and every kept voice exactly as before", () => {
  for (const id of ["mei", "valentina", "tunde"]) {
    if (VOICE_SAMPLE_V[id]) continue;
    assert.equal(voiceSampleUrl(BASE, id), elementFileUrl(BASE, id, ELEMENT_VOICE_FILE));
    assert.equal(voiceFromCurrentSample(id, `${BASE}/cast-elements/${id}/voice.mp3?v=1`), true);
    assert.equal(voiceFromCurrentSample(id, ""), true, "a bare kept id still counts");
  }
});

test("a re-recorded sample: its number on the address, and a voice from an older sample is passed over", () => {
  for (const [id, n] of Object.entries(VOICE_SAMPLE_V)) {
    const url = voiceSampleUrl(BASE, id);
    assert.ok(url.endsWith(`voice.mp3?v=1&s=${n}`), url);
    assert.equal(voiceFromCurrentSample(id, url), true);
    assert.equal(voiceFromCurrentSample(id, `${BASE}/cast-elements/${id}/voice.mp3?v=1`), false, "made from the old sample");
    assert.equal(voiceFromCurrentSample(id, ""), false, "a bare id: from the old sample");
    if (n > 1) assert.equal(voiceFromCurrentSample(id, `${url.replace(/s=\d+$/, `s=${n - 1}`)}`), false);
  }
});

test("the engine reads it: klingVoiceFor passes over a kept voice from an older sample, and asks create-voice for the current one", () => {
  const src = readFileSync(new URL("../app/lib/take-elements.server.ts", import.meta.url), "utf8");
  assert.match(src, /const keptCurrent = !!kept && voiceFromCurrentSample\(id, srcOf\(kept\)\);/);
  assert.match(src, /if \(!VOICE_SAMPLE_V\[id\] && KNOWN_KLING_VOICES\[id\]/);
  assert.match(src, /const src = voiceSampleUrl\(base, id\);/);
});
