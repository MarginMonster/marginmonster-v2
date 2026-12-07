/* A STOCK ACTOR'S VOICE ON THE LEAN ENGINE (lean-scenes.ts → leanStockVoices, 2026-12-06). The owner: "Klings own voices
 * sound better honestly, i only worry about cartoon characters or uniquely casted voices…" — then, of OMAR unbound across
 * three calls: "his voice changes". Pins: the actor's clone is bound by default (one voice in every call — made from Kling's
 * own lively reading: VOICE_SAMPLE_V), unbound only by switch — and a voice the maker chose never reaches the lean path. */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { leanCastOf, leanStockVoices } from "../app/lib/lean-scenes.ts";

test("the actor's clone is bound unless LEAN_STOCK_VOICES=kling (Kling's voice drifts between calls)", () => {
  assert.equal(leanStockVoices({}), "clone");
  assert.equal(leanStockVoices({ LEAN_STOCK_VOICES: "clone" }), "clone");
  assert.equal(leanStockVoices({ LEAN_STOCK_VOICES: " KLING " }), "kling");
  const src = readFileSync(new URL("../app/lib/lean-scenes.server.ts", import.meta.url), "utf8");
  assert.match(src, /if \(engine\.voices && leanStockVoices\(\) === "clone"\) \{/);
});

test("a voice the maker chose (a lisp, a cartoon's sound, their own clone) never goes lean — today's engine keeps it", () => {
  const r = leanCastOf([{ name: "MEI", faceUrl: "/avatars/mei_0.jpg" }, { name: "SAMMY", faceUrl: "/avatars/omar_0.jpg", ownVoice: true }]);
  assert.equal(r.ok, false);
  if (!r.ok) assert.match(r.why, /a voice the maker chose/);
});
