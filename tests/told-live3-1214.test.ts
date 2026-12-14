import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { castLock, STORY_CAST_LOCK } from "../app/lib/story-wardrobe.ts";
import { farSignatureNote, fillPlaceMarks, signatureLine } from "../app/lib/story-picture.ts";
import { castSignature } from "../app/lib/figure-pose.ts";
import { PREVIEW_STOCK_CHARACTERS, STOCK_CHARACTERS } from "../app/lib/stock-characters.ts";

/* 2026-12-14 — TEST: the owner's test avatar Daniel as the porter, the roster's The Keeper. The coordinator's third live run,
 * reproduced locally first (writer and pictures with stubbed calls): the porter tunic WAS said, and the lock after it won. */
const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const keeper = castSignature([...STOCK_CHARACTERS, ...PREVIEW_STOCK_CHARACTERS].find((a) => a.id === "keeper")!.continuity);

test("the lock lets whoever the story dresses out of 'the same clothing' — and nobody else", () => {
  assert.equal(castLock([]), STORY_CAST_LOCK, "nobody dressed: the lock as it was");
  const l = castLock(["Daniel"]);
  assert.ok(l.includes("— EXCEPT the clothes of Daniel: Daniel wears the outfit said above for this story INSTEAD of the clothes in the reference picture, which gives the face, hair, beard and the cap or hat they wear in it."));
  assert.ok(l.includes("A creature stays a creature"), "the rest of the lock holds");
  assert.ok(castLock(["Daniel", "MEI"]).includes("EXCEPT the clothes of Daniel and MEI: they wear the outfit said above for this story INSTEAD of the clothes in their reference picture"));
  const n = src("../app/lib/narrated-story.server.ts");
  assert.ok(n.includes("${(withPlace ? refs : people).length ? ` ${castLock(dressedHere)}` : \"\"}"));
  assert.ok(n.includes("const dressedHere = wardrobeOn && cam !== \"detail\" ? here.filter((c) => (c.kind || \"person\") === \"person\" && (({ worn, from }) => from !== \"portrait\" && !!worn.trim())(wornIn(c.name, i))).map((c) => c.name) : [];"));
  assert.ok(!/const CAST_LOCK = /.test(n), "one lock, in one place");
});

test("a scene the writer gave no place is where the scenes beside it are", () => {
  assert.deepEqual(fillPlaceMarks(["", "the ward corridor", "the ward corridor"]), ["the ward corridor", "the ward corridor", "the ward corridor"]);
  assert.deepEqual(fillPlaceMarks(["the ward", "", "the ward"]), ["the ward", "the ward", "the ward"]);
  assert.deepEqual(fillPlaceMarks(["the ward", "", "the car park"]), ["the ward", "", "the car park"], "between two places: left as it is");
  assert.deepEqual(fillPlaceMarks(["the ward", "", ""]), ["the ward", "the ward", "the ward"]);
  assert.deepEqual(fillPlaceMarks(["", ""]), ["", ""]);
  assert.ok(src("../app/lib/film-engine.server.ts").includes("const marks = fillPlaceMarks(placeMarks, pickedPlaceIn(typedIdea) ? mainMarkOf(placeMarks, places) : \"\"); list = list.map((s, i) => ({ ...s, visual: placeNamed(s.visual, marks[i], places) }));"));
});

test("a low angle is the camera's — nobody looks up because of it", () => {
  assert.ok(src("../app/lib/story-shots.ts").includes("Only the CAMERA looks up: each person looks where these words have them look, never up at the ceiling or the sky."));
});

test("a hood with glowing eyes and a black face is not The Keeper — said to the picture and to its check", () => {
  assert.ok(farSignatureNote("The Keeper", keeper).endsWith("never a plain hooded, cloaked or shadowy shape, and never a black or empty face where its face should be."));
  assert.ok(signatureLine(["", keeper]).includes("a black or empty face where its face should be (glowing eyes in a dark hood are NOT a skull face)"));
});

test("the wardrobe is readable right after 'Write it and draw it' — the operator only", () => {
  const page = src("../app/routes/web.film.tsx");
  assert.ok(page.includes("const wardrobe = isAdminEmail(account.email) ? (await import(\"../lib/narrated-story.server\")).wardrobeTrace({ treatment: tr0, cast: storyCast, template: tmpl.key, idea: topic }) : undefined;"));
  assert.ok(page.includes("castCards: r.castCards, ...(wardrobe ? { wardrobe } : {}), ...(places ? { places } : {}) });"));
});
