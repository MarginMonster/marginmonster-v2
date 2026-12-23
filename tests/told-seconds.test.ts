// A TOLD STORY TO THE SECOND (the owner, 2026-12-15: "The how long meter goes into intervals of 8 on changing, but should be to the second").
import { test } from "node:test";
import assert from "node:assert/strict";
import { secondsFor, toldPerFor, toldScenesFor, toldSecondStops, toldSecondsHeld } from "../app/lib/film-length.ts";
import { toldBand, toldCaptionWords } from "../app/lib/told-length.ts";

test("every second picked is the length quoted — the scenes and their share follow it", () => {
  for (let s = 8; s <= 300; s++) {
    const n = toldScenesFor(s);
    assert.equal(secondsFor("narrated", n, toldPerFor(s, n)), s, `${s}s`);
  }
  assert.equal(toldScenesFor(8), 1);
  assert.equal(toldScenesFor(15), 1);
  assert.equal(toldScenesFor(16), 2);
  assert.equal(toldSecondsHeld(3), 8);
  assert.equal(toldSecondsHeld(999), 300);
});

test("the slider moves a second at a time up to a minute", () => {
  const st = toldSecondStops();
  assert.deepEqual(st.slice(0, 5), [8, 9, 10, 11, 12]);
  assert.equal(st[st.length - 1], 300);
  for (let i = 1; i < st.length; i++) assert.ok(st[i] > st[i - 1]);
  assert.ok(st.includes(59) && st.includes(60));
});

test("the writer's words follow the seconds", () => {
  assert.ok(toldBand(1, 12).want > toldBand(1, 8).want);
  assert.equal(toldBand(3).want, 26, "no seconds: the usual band");
  assert.match(toldCaptionWords(1, 12), /12 seconds/);
});

test("the quick formats cut about every five seconds, for the same seconds asked", () => {
  assert.equal(toldScenesFor(30, false, true), 6);
  assert.equal(toldScenesFor(30), 3);
  for (const s of [8, 30, 60, 300]) { const n = toldScenesFor(s, false, true); assert.equal(secondsFor("narrated", n, toldPerFor(s, n)), s, `${s}s`); }
});
test("the format goes with every ask, so a quick video is charged for the seconds it was written for", async () => {
  const fs = await import("node:fs"), path = await import("node:path");
  const ui = fs.readFileSync(path.join(import.meta.dirname, "..", "app", "routes", "web.film.tsx"), "utf8");
  assert.ok(ui.includes('tellQuick(String(form.get("filmTellFormat") || ""))'));
  assert.equal(ui.split("filmTellFormat: tell.format").length - 1, 2, "the script and the pictures");
  assert.ok(ui.includes('<input type="hidden" name="filmTellFormat" value={tell.format} />'), "and the render");
});
