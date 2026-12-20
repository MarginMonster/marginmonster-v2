/* THE ROOM'S OWN SOUND UNDER A LEAN FILM (lean-ambience.ts, 2026-12-06 — the owner: "no ambient sound… the only audio is
 * vocals"). Pins: the switch, the prompt made from the place's words with no voices or music, the level under the clip,
 * the loop covering any clip length, the picture never re-encoded, and the lean finish laying it before the end fade. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { AMBIENCE_BELOW_DB, AMBIENCE_USE, AMBIENCE_XFADE, ambienceCopies, ambienceGainDb, ambienceMixArgs, ambienceOn, ambiencePrompt } from "../app/lib/lean-ambience.ts";

test("on unless LEAN_AMBIENCE=off", () => {
  assert.equal(ambienceOn({}), true);
  assert.equal(ambienceOn({ LEAN_AMBIENCE: "on" }), true);
  assert.equal(ambienceOn({ LEAN_AMBIENCE: "OFF" }), false);
});

test("the prompt is the place's own words — never voices or music; any place, not one film's", () => {
  const p = ambiencePrompt("an open-plan office with glass partitions, bright even morning light");
  assert.match(p, /an open-plan office with glass partitions/);
  assert.match(p, /No voices, no talking, no music\./);
  assert.match(ambiencePrompt("a farmhouse kitchen at night, one lamp"), /a farmhouse kitchen at night/);
  assert.match(ambiencePrompt(""), /a quiet room/);
  assert.ok(!ambiencePrompt('a "quoted" place').includes('"'));
});

test("the bed sits AMBIENCE_BELOW_DB under the clip — the level the owner was sent (voices -20, room -36)", () => {
  assert.equal(AMBIENCE_BELOW_DB, 16);
  assert.equal(ambienceGainDb(-19.5, -13), -22.5);
  assert.equal(ambienceGainDb(null, -13), null);
  assert.equal(ambienceGainDb(-20, -60), null, "a silent bed is not laid");
  assert.equal(ambienceGainDb(-20, -70), null);
  assert.equal(ambienceGainDb(-10, -54), 12, "never louder than +12");
});

test("the loop covers the whole clip: copies crossfaded", () => {
  assert.equal(ambienceCopies(5), 1);
  assert.equal(ambienceCopies(AMBIENCE_USE), 1);
  assert.equal(ambienceCopies(20), 2);
  assert.equal(ambienceCopies(30), 2);
  assert.equal(ambienceCopies(37), 2);
  assert.equal(ambienceCopies(40), 3);
  for (const s of [3, 12, 19.5, 25, 30, 45]) {
    const n = ambienceCopies(s);
    assert.ok(n * AMBIENCE_USE - (n - 1) * AMBIENCE_XFADE >= s, `${s} s covered by ${n}`);
  }
});

test("the mix: the picture copied untouched, the clip's own sound first, the bed under it", () => {
  const a = ambienceMixArgs({ clip: "c.mp4", bed: "b.wav", seconds: 28, gainDb: -22.5, out: "o.mp4" });
  assert.deepEqual(a.slice(0, 5), ["-y", "-i", "c.mp4", "-i", "b.wav"]);
  const fc = a[a.indexOf("-filter_complex") + 1];
  assert.match(fc, /asplit=2\[s0\]\[s1\]/);
  assert.match(fc, /\[s0\]\[s1\]acrossfade=d=2\[x1\]/);
  assert.match(fc, /\[x1\]volume=-22\.5dB/);
  assert.match(fc, /amix=inputs=2:duration=first:normalize=0\[a\]/);
  assert.equal(a[a.indexOf("-c:v") + 1], "copy");
  assert.equal(a[a.length - 1], "o.mp4");
  const one = ambienceMixArgs({ clip: "c.mp4", bed: "b.wav", seconds: 8, gainDb: -20, out: "o.mp4" });
  assert.match(one[one.indexOf("-filter_complex") + 1], /asetpts=PTS-STARTPTS\[x0\];\[x0\]volume=-20dB/);
});

test("the lean finish lays it on every clip BEFORE the end fade, and never fails the film over it", () => {
  const src = readFileSync(new URL("../app/lib/lean-scenes.server.ts", import.meta.url), "utf8");
  const at = src.indexOf("clips = await withAmbience({ clips, calls, jobId: o.jobId, continues: f.continues });");
  assert.ok(at > 0);
  assert.ok(at < src.indexOf("// the very end fades"));
  assert.match(src, /catch \(e\) \{ console\.error\(`\[lean\] room sound not laid: \$\{why\(e\)\}`\); \}/);
});
