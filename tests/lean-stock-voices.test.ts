/* A STOCK ACTOR'S VOICE ON THE LEAN ENGINE (lean-scenes.ts → leanStockVoices, 2026-12-06). The owner: "Klings own voices
 * sound better honestly, i only worry about cartoon characters or uniquely casted voices that have lisp or desired sound that
 * customer is trying to replicate". Pins: Kling's own voice by default, the clone by switch — and a voice the maker chose
 * never reaches the lean path (it goes to today's engine, which re-voices every line in it). */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { leanCastOf, leanStockVoices } from "../app/lib/lean-scenes.ts";

test("Kling's own voice for a stock actor unless LEAN_STOCK_VOICES=clone", () => {
  assert.equal(leanStockVoices({}), "kling");
  assert.equal(leanStockVoices({ LEAN_STOCK_VOICES: "kling" }), "kling");
  assert.equal(leanStockVoices({ LEAN_STOCK_VOICES: " CLONE " }), "clone");
  const src = readFileSync(new URL("../app/lib/lean-scenes.server.ts", import.meta.url), "utf8");
  assert.match(src, /if \(engine\.voices && leanStockVoices\(\) === "clone"\) \{/);
});

test("a voice the maker chose (a lisp, a cartoon's sound, their own clone) never goes lean — today's engine keeps it", () => {
  const r = leanCastOf([{ name: "MEI", faceUrl: "/avatars/mei_0.jpg" }, { name: "SAMMY", faceUrl: "/avatars/omar_0.jpg", ownVoice: true }]);
  assert.equal(r.ok, false);
  if (!r.ok) assert.match(r.why, /a voice the maker chose/);
});
