/* DRESSED FOR THE STORY'S WORLD.
 *
 * A Fantasy film made with two of our own actors (2026-11-28): the forge was stone and firelight, and the two stood in
 * it in the clothes of their casting photos — every chosen actor was bound to their photo "wearing what they wear in
 * that photo". In a genre whose world is its own, a chosen actor keeps the photo's face and is dressed for the world:
 * asked once per film, of the story, and said with their look from then on.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DRESSED_FOR_WORLD, WORLD_WARDROBE_FALLBACK, dressedLook, lookWithoutClothes, parseWorldWardrobe, worldWardrobeAsk } from "../app/lib/acted-staging.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (...p: string[]) => fs.readFileSync(path.join(root, ...p), "utf8").replace(/\r\n/g, "\n");

const OMAR = "a man in his forties with short grey hair and a trimmed beard, wearing a navy blazer over a white shirt";
const MEI = "a woman in her thirties with shoulder-length straight black hair, wearing a cream knit top";

test("the photo's clothes are taken out of a look, and nothing else is", () => {
  assert.equal(lookWithoutClothes(OMAR), "a man in his forties with short grey hair and a trimmed beard");
  assert.equal(lookWithoutClothes(MEI), "a woman in her thirties with shoulder-length straight black hair");
  assert.equal(lookWithoutClothes("a woman with long red hair and glasses, dressed in a green cardigan"), "a woman with long red hair and glasses");
  // (a look that says nothing of clothes is itself)
  assert.equal(lookWithoutClothes("a man in his fifties with a shaved head and a grey moustache"), "a man in his fifties with a shaved head and a grey moustache");
  assert.equal(lookWithoutClothes(""), "");
});

test("…and the same person is dressed in what the world gives them", () => {
  const worn = "a soot-dark leather apron over an undyed linen shirt, rolled sleeves and heavy boots";
  const look = dressedLook(OMAR, worn);
  assert.equal(look, `a man in his forties with short grey hair and a trimmed beard, wearing ${worn}`);
  assert.ok(!/blazer|white shirt/.test(look));
  // (said with "wearing" already, it is not said twice; with nothing to wear, the look is the face and hair alone)
  assert.equal(dressedLook(MEI, "wearing a rust wool cloak."), "a woman in her thirties with shoulder-length straight black hair, wearing a rust wool cloak");
  assert.equal(dressedLook(MEI, ""), "a woman in her thirties with shoulder-length straight black hair");
});

test("the story is asked once, for everybody, one line a person", () => {
  const ask = worldWardrobeAsk({ names: ["OMAR", "MEI"], title: "The Truthful Loaf", logline: "a baker whose bread makes people tell the truth", cast: ["OMAR, the baker", "MEI, the miller's daughter"], scenes: [{ visual: "a low stone bakehouse, firelight", caption: "Eat, and say it." }] });
  for (const must of ["OMAR, MEI", "TITLE: The Truthful Loaf", "SHOT 1: a low stone bakehouse, firelight", "before engines and electricity", "Fully and modestly clothed", "told apart at a glance", "NAME: what they wear"]) assert.ok(ask.includes(must), must);
  // (the lines are not handed over — only what is SEEN dresses them)
  assert.ok(!ask.includes("Eat, and say it."));
});

test("the answer is read by name; a line of today's clothes, a shrug or a missing name is left out", () => {
  const got = parseWorldWardrobe("OMAR: a soot-dark leather apron over an undyed linen shirt, rolled sleeves and heavy boots\n- **MEI**: wearing a rust-red wool kirtle over a cream linen shift, a grey shawl and worn boots.", ["OMAR", "MEI"]);
  assert.equal(got.omar, "a soot-dark leather apron over an undyed linen shirt, rolled sleeves and heavy boots");
  assert.equal(got.mei, "a rust-red wool kirtle over a cream linen shift, a grey shawl and worn boots");
  const bad = parseWorldWardrobe("OMAR: a navy blazer over a linen shirt and leather boots\nMEI: rags", ["OMAR", "MEI", "TUNDE"]);
  assert.deepEqual(bad, {});
  assert.deepEqual(parseWorldWardrobe("", ["OMAR"]), {});
  // (nothing on the head — the first film this dressed gave Mei a headcloth, and her hair is how she is known; and a
  //  phrase that opens with a capital is said in the middle of a sentence)
  const head = parseWorldWardrobe("MEI: A pale grey linen dress with long sleeves under a deep indigo wool overdress, a cream linen headcloth, and soft grey felt boots", ["MEI"]);
  assert.equal(head.mei, "a pale grey linen dress with long sleeves under a deep indigo wool overdress, soft grey felt boots");
  assert.ok(worldWardrobeAsk({ names: ["MEI"] }).includes("NOTHING ON THE HEAD"));
});

test("with nothing to go on, the two are still dressed — and not alike", () => {
  assert.equal(WORLD_WARDROBE_FALLBACK.length, 2);
  assert.notEqual(WORLD_WARDROBE_FALLBACK[0], WORLD_WARDROBE_FALLBACK[1]);
  for (const w of WORLD_WARDROBE_FALLBACK) assert.ok(/boots/.test(w) && !/blazer|jeans|zip/.test(w));
});

test("the picture binds the face to the photo and the clothes to the world — only in a world of its own", () => {
  const img = read("app", "lib", "image-generation.server.ts");
  assert.ok(img.includes('${dressed && look ? (opts.ownWorld ? DRESSED_FOR_WORLD : DRESSED_FOR_STORY) : "wearing EXACTLY what they wear in that photo'));
  assert.ok(img.includes("const dressed = opts.dressed ?? !!opts.ownWorld;"));
  assert.ok(img.includes('hairstyle${dressed ? " or age" : ", age or outfit"}'));
  assert.ok(/never in the clothes of that photo/.test(DRESSED_FOR_WORLD));
  const film = read("app", "lib", "film-dialogue.server.ts");
  // (asked once, before the looks are kept — and never again on a film picked up after a restart)
  const at = film.indexOf("if (Object.keys(wornBy).length && !resume.ckCastLooks) {");
  assert.ok(at > 0 && at < film.indexOf("await ckpt({ ckCastLooks: JSON.stringify(castLooks) });"));
  assert.ok(film.includes('!isCreature(c) && c.role !== "threat"'));
});
