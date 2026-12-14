import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { placeHolds, placeOfIdea, saidShown, toldPlaceOn, toldSaidOn } from "../app/lib/told-truth.ts";
import { placedIdea } from "../app/lib/film-genres.ts";
import { storyWardrobe, wornLine } from "../app/lib/story-wardrobe.ts";
import { storyCastPrompt } from "../app/lib/story-picture.ts";
import { TOLD_FOLLOWS, TOLD_WARDROBE } from "../app/lib/natural-lines.ts";

const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("the picked place is read back off the idea and said with every picture — any place, any genre", () => {
  const where = "an empty hospital corridor at night, one fluorescent light flickering";
  assert.equal(placeOfIdea(placedIdea("A porter hears a patient who isn't there", where)), where);
  assert.equal(placeOfIdea(placedIdea("", "a cabin of an old ferry")), "a cabin of an old ferry");
  assert.equal(placeOfIdea("A story with no place picked."), "");
  assert.ok(placeHolds(where).includes(`this whole story happens in ${where}. Unless the words above name somewhere else`));
  assert.ok(placeHolds(where).includes("never a home's bedroom or living room"));
  assert.equal(placeHolds(""), "");
  assert.equal(toldPlaceOn({}), true);
  assert.equal(toldPlaceOn({ STORY_PLACE_HOLDS: "off" }), false);
});

test("a picture shows what its narration says (the pillow under a bony hand, not a figure in a far doorway)", () => {
  const s = saidShown("The pillow smoothing itself beneath a bony hand.");
  assert.ok(s.startsWith(`The narrator says over this picture: "The pillow smoothing itself beneath a bony hand." — the picture SHOWS`));
  assert.ok(s.includes("never only a figure far off") && s.includes("never written in the picture"));
  assert.equal(saidShown(""), "");
  assert.equal(toldSaidOn({ STORY_SAID: "off" }), false);
  assert.ok(TOLD_FOLLOWS.includes("(5) Each scene's VISUAL shows exactly what its CAPTION says happens"));
  const seeds = src("../app/lib/narrated-story.server.ts");
  assert.ok(seeds.includes("if (toldSaidOn(process.env) && saidShown(scene.caption)) notes.push(saidShown(scene.caption));"));
  assert.ok(seeds.includes("if (toldPlaceOn(process.env) && placeHolds(placeOfIdea(o.idea))) notes.push(placeHolds(placeOfIdea(o.idea)));"));
});

test("one exact outfit line: the writer names it once; a scene re-wording it never replaces it; a shown change does", () => {
  assert.ok(TOLD_WARDROBE.includes("each garment, its colour, its sleeves and every item on them"));
  assert.ok(src("../app/lib/film-engine.server.ts").includes("${TOLD_FOLLOWS}\\n${TOLD_WARDROBE}\\n"));
  const entry = "a navy long-sleeved porter coverall, an ID badge on a lanyard and black work boots";
  const worn = storyWardrobe({ name: "DANIEL", entry, others: ["THE KEEPER"], scenes: [
    { words: "DANIEL walks the corridor.", in: true },
    { words: "DANIEL, in his navy uniform, stops at room 14.", in: true },
    { words: "DANIEL now wearing a white hospital gown lies on the gurney.", in: true },
  ] });
  assert.deepEqual(worn.map((w) => w?.worn), [entry, entry, "a white hospital gown"]);
  const lines = [0, 1].map((k) => wornLine("DANIEL", worn[k], 1));
  assert.equal(lines[0], lines[1], "the same sentence, word for word, in every scene");
});

test("the cast check looks at the head and build: bald against hair, a cap gone, a heavier man", () => {
  const q = storyCastPrompt(1);
  assert.ok(q.includes("hair length and style (or bald), skin tone, apparent age, build, beard or none, and what is on their head (a cap or hat, or none);"));
  assert.ok(q.includes("so is a bald or shaved head against a full head of hair, and a clearly different build"));
  assert.ok(q.includes("A cap or hat in their OWN image that is gone here is false too — unless they are in bed, asleep or bathing in this picture."));
});
