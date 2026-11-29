// A FANTASY SET TODAY (2026-11-29 — the owner: "Fantasy could be based in current times also, don't forget that").
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { FANTASY_TODAY, GENRE_FILMS, genreLook, setToday, worldFor } from "../app/lib/film-genres.ts";

const read = (...p: string[]) => fs.readFileSync(path.join(process.cwd(), ...p), "utf8").replace(/\r\n/g, "\n");
const fantasy = () => { const g = GENRE_FILMS.find((x) => x.key === "fantasy")!; return { key: g.key, brief: g.brief, sceneHint: g.sceneHint, ownWorld: true as boolean | undefined }; };

test("an idea that SAYS today is read as today; one that does not is the old world", () => {
  for (const idea of ["A laundromat dryer gives back clothes from tomorrow", "present-day Lagos: a bus that only stops for the truthful", "Her phone rings with her own voice", "an urban fantasy about a night shift", "Set in 2026, a vending machine grants one wish", "today's world, a lift that opens on the wrong floor"]) assert.equal(setToday(idea), true, idea);
  for (const idea of ["A ferryman may ask every passenger for one true thing as the fare", "A baker's bread makes people tell the truth", "the smith's apprentice forges a key that opens any door once", "", null, undefined]) assert.equal(setToday(idea as string), false, String(idea));
});

test("a Fantasy whose idea is set today is made in today's world: its brief, its look — and nobody is re-dressed", () => {
  const old = fantasy();
  const now = worldFor(old, "A laundromat dryer gives back clothes from tomorrow");
  assert.notEqual(now, old);
  assert.equal(now.key, "fantasy");
  assert.equal(now.ownWorld, undefined, "today's world: the writer is told the real world, and the cast keep their clothes");
  assert.equal(now.brief, FANTASY_TODAY.brief);
  assert.equal(now.sceneHint, FANTASY_TODAY.sceneHint);
  assert.equal(old.ownWorld, true, "the template itself is never changed");
  // (the same magic, with its price, seen through what it does)
  for (const t of [FANTASY_TODAY.brief, FANTASY_TODAY.narrated]) assert.ok(/TODAY/.test(t) && /ONE piece of magic/.test(t) && /price/i.test(t) && /never as glow/.test(t) && !/before engines/.test(t));
  assert.ok(/^a short NARRATED /.test(FANTASY_TODAY.narrated));
  assert.ok(FANTASY_TODAY.sceneHint.includes("photorealistic live-action") && FANTASY_TODAY.sceneHint.includes("nothing that glows") && FANTASY_TODAY.sceneHint.includes("NO readable text"));
  assert.ok(!/firelight|candlelight|hand-made costumes/.test(FANTASY_TODAY.sceneHint));
});

test("every other idea, and every other template, comes back as it is", () => {
  const old = fantasy();
  assert.equal(worldFor(old, "A ferryman asks one true thing as the fare"), old);
  assert.equal(worldFor(old, ""), old);
  const scifi = { key: "scifi", brief: "b", sceneHint: "s" };
  assert.equal(worldFor(scifi, "a phone that rings from tomorrow"), scifi);
  const other = { key: "horror", brief: "b", sceneHint: "s", ownWorld: true };
  assert.equal(worldFor(other, "a phone"), other, "only Fantasy has a today of its own");
});

test("its look for an acted film is today's light, not firelight", () => {
  const look = genreLook("fantasy", FANTASY_TODAY.sceneHint);
  assert.ok(look.startsWith("the real light of the place") && !/\d{2}mm lens/.test(look) && !/clothes|costume/.test(look) && /everyday things that have been used/.test(look));
  assert.equal(genreLook("fantasy"), genreLook("fantasy", null));
  assert.ok(genreLook("fantasy").startsWith("firelight"));
  assert.equal(genreLook("testmovie", FANTASY_TODAY.sceneHint), "", "a template with no look of its own gets none");
});

test("the writer, the acted engine and the told engine all read the idea", () => {
  const eng = read("app", "lib", "film-engine.server.ts");
  assert.ok(eng.includes("return topic ? worldFor(t, topic) : t;"));
  assert.ok(eng.includes("const tmpl = filmTemplate(opts.template, opts.topic);\n  const narrated = opts.mode === \"narrated\""), "the writer");
  assert.ok(eng.includes("tmpl.key === \"fantasy\" && !tmpl.ownWorld ? FANTASY_TODAY.narrated : NARRATED_BRIEF[tmpl.key]"), "its told brief");
  assert.ok(read("app", "lib", "film-dialogue.server.ts").includes("const tmpl = filmTemplate(opts.template, opts.topic); // \"testmovie\""), "the acted engine: `tmpl.ownWorld` is what re-dresses the cast");
  const told = read("app", "lib", "narrated-story.server.ts");
  assert.ok(told.includes("const tmpl = filmTemplate(opts.template, opts.topic);") && told.includes("const tmpl = filmTemplate(o.template, o.idea);"));
});
