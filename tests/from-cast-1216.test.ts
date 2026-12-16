import { test } from "node:test";
import assert from "node:assert/strict";
import { FILM_85, fromCastAllowed, fromCastMode, fromCastSceneTake } from "../app/lib/ref-engines.ts";
import { TOLD_FILMABLE } from "../app/lib/natural-lines.ts";

test("FILMED FROM THE CAST: operators only by default, off is off, on is everyone", () => {
  assert.equal(fromCastMode({}), "admin");
  assert.equal(fromCastMode({ STORY_FROM_CAST: "off" }), "off");
  assert.equal(fromCastMode({ STORY_FROM_CAST: "on" }), "on");
  assert.equal(fromCastAllowed("admin", true), true);
  assert.equal(fromCastAllowed("admin", false), false);
  assert.equal(fromCastAllowed("off", true), false);
});

test("a scene filmed from the cast: no first frame, each actor's pictures named, a creature's photo read as the figure only, 85 mm", () => {
  const r = fromCastSceneTake({ engine: "kling4", place: "COLE and JAMAL creep down an old hallway.", action: "JAMAL glances back and freezes.", told: 8, aspect: "9:16",
    cast: [{ name: "COLE", imgs: ["https://x/c.jpg", "https://x/c2.jpg"] }, { name: "JAMAL", imgs: ["https://x/j.jpg", "https://x/j2.jpg"] }, { name: "The Keeper", imgs: ["https://x/k.jpg"], creature: true }] });
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.equal(r.take.input.start_image_url, undefined);
  assert.deepEqual(r.take.input.image_urls, ["https://x/c.jpg", "https://x/c2.jpg", "https://x/j.jpg", "https://x/j2.jpg", "https://x/k.jpg"]);
  const p = String(r.take.input.prompt);
  assert.ok(p.includes("COLE is the person in @Image1 and @Image2"));
  assert.ok(p.includes("JAMAL is the person in @Image3 and @Image4"));
  assert.ok(p.includes("The Keeper is the figure in @Image5 — take only the figure itself"));
  assert.ok(p.includes(FILM_85) && /85mm/.test(FILM_85));
});

test("the writer writes for the camera: one place, simple actions, the threat unseen at first, real reactions", () => {
  for (const w of ["ONE place", "NOT seen at first", "nobody walks calmly toward it"]) assert.ok(TOLD_FILMABLE.includes(w), w);
});
