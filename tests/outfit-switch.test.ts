// THE OUTFIT SWITCH (2026-11-29 — the owner: "It would be really disappointing to spend hella time making a cast wardrobe
// just for it to be altered, but on the other hand who the fuck has time to cast wardrobes. I think a SIMPLE toggle would
// fix it, either lock the outfit selected or randomize based on scene to deliver best look. Needs to work in unison not
// against it self").
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import * as st from "../app/lib/acted-staging.ts";
import { FANTASY_TODAY, GENRE_FILMS, genreLook, lookNamesNoClothes } from "../app/lib/film-genres.ts";

const read = (...p: string[]) => fs.readFileSync(path.join(process.cwd(), ...p), "utf8").replace(/\r\n/g, "\n");

test("one switch, two answers — and a film asked for before it existed is made as it was", () => {
  assert.equal(st.outfitMode("keep"), "keep");
  assert.equal(st.outfitMode("story"), "story");
  for (const junk of ["", "lock", null, undefined, 1]) assert.equal(st.outfitMode(junk), null);
  // keep: nobody is dressed, in any world — not even Fantasy's
  assert.equal(st.dressesCast("keep", true), false);
  assert.equal(st.dressesCast("keep", false), false);
  // story: everybody is, in any world
  assert.equal(st.dressesCast("story", false), true);
  assert.equal(st.dressesCast("story", true), true);
  // unsaid: a world of its own dresses them, today's keeps them
  assert.equal(st.dressesCast(null, true), true);
  assert.equal(st.dressesCast(null, false), false);
});

test("a story set today is dressed in today's clothes; an old world never is", () => {
  const today = st.worldWardrobeAsk({ names: ["TUNDE", "VALENTINA"], title: "Dryer Number Seven", logline: "a laundromat at night", today: true });
  assert.ok(/today, in the real world, unless the story itself names another time/.test(today) && /OF THE STORY’S OWN TIME AND PLACE/.test(today) && /NOTHING ON THE HEAD/.test(today));
  assert.ok(/nothing written or printed on anything/.test(today));
  assert.ok(!/wool, linen, leather, fur/.test(today));
  const old = st.worldWardrobeAsk({ names: ["TUNDE", "VALENTINA"], title: "The Forge" });
  assert.ok(/before engines and electricity/.test(old) && /wool, linen, leather, fur/.test(old));
  const said = "TUNDE: a faded grey hoodie over a white t-shirt, dark jeans and worn trainers\nVALENTINA: a navy work polo, black trousers and white canvas shoes";
  const t = st.parseWorldWardrobe(said, ["TUNDE", "VALENTINA"], true);
  assert.ok(/hoodie/.test(t.tunde) && /polo/.test(t.valentina));
  // (the same words in an old world are refused: nothing modern is worn there)
  assert.deepEqual(st.parseWorldWardrobe(said, ["TUNDE", "VALENTINA"]), {});
  // (nothing on the head, in either)
  assert.ok(!/cap/.test(st.parseWorldWardrobe("TUNDE: a blue baseball cap, a grey sweatshirt and black joggers with white shoes", ["TUNDE"], true).tunde || ""));
  assert.equal(st.TODAY_WARDROBE_FALLBACK.length, 2);
  assert.notEqual(st.TODAY_WARDROBE_FALLBACK[0], st.TODAY_WARDROBE_FALLBACK[1]);
});

test("a genre's look names NO clothes — that is how a film that was to keep its cast re-dressed them", () => {
  for (const g of GENRE_FILMS) assert.ok(!/clothes|costume|wardrobe|outfit/i.test(genreLook(g.key)), g.key);
  const today = genreLook("fantasy", FANTASY_TODAY.sceneHint);
  assert.ok(!/clothes/.test(today) && /everyday things that have been used/.test(today));
  assert.ok(/hand-made props that have been used/.test(genreLook("fantasy")));
  assert.ok(/clean architecture,/.test(genreLook("scifi")));
  assert.equal(lookNamesNoClothes("warm light, ordinary clothes, deep blacks"), "warm light, deep blacks");
});

test("the engine reads it ONCE and every picture obeys it", () => {
  const eng = read("app", "lib", "film-dialogue.server.ts");
  assert.ok(eng.includes("const dressFor = dressesCast(outfitMode(opts.outfits), tmpl.ownWorld);"));
  // asked before anybody is drawn, kept across a restart, never asked when the switch says keep
  const ask = eng.indexOf("const dressable = dressFor ? castActors.filter(");
  assert.ok(ask > 0 && ask < eng.indexOf("renderDrawnCastPortrait({ photoUrl: photo"));
  assert.ok(eng.includes("castLooks[`@worn:${k}`] = wornBy[k];"));
  assert.ok(eng.includes("worldWardrobeAsk({ names, title: treatment.title, logline: opts.topic, cast: treatment.cast, scenes: treatment.scenes, today })"));
  assert.ok(eng.includes("wear: wornBy[k] })"), "a drawn character is drawn wearing it");
  assert.ok(eng.includes("ownWorld: tmpl.ownWorld, dressed: dressFor }));"), "the master of every place");
  assert.ok(read("app", "lib", "job-queue.server.ts").includes('outfits: typeof payload.filmOutfitMode === "string" ? payload.filmOutfitMode : undefined,'));
  const img = read("app", "lib", "image-generation.server.ts");
  assert.ok(img.includes("wearing EXACTLY what they wear in that photo — the same garments in the same colours, nothing added, nothing swapped"));
  assert.ok(/never in the clothes of that photo/.test(st.DRESSED_FOR_STORY) && /same clothes in every picture/.test(st.DRESSED_FOR_STORY));
});

test("a drawn character keeps the photo's clothes, or wears the story's — never something of the model's own", () => {
  const kept = st.drawnCastPortrait({ lead: "L ", look: "soft cel anime" });
  assert.ok(/EXACTLY the clothes of the photo/.test(kept) && !/DRESSED FOR THIS FILM/.test(kept));
  const worn = st.drawnCastPortrait({ lead: "L ", look: "soft cel anime", wear: "wearing a dark-blue training jacket and grey trousers." });
  assert.ok(/DRESSED FOR THIS FILM in a dark-blue training jacket and grey trousers — never the clothes of the photo/.test(worn));
});

test("the writer never dresses a chosen actor", () => {
  const w = read("app", "lib", "film-engine.server.ts");
  assert.ok(w.includes("NEVER say what a chosen character WEARS"));
});

test("the page: one switch on the Cast step, sent with the film, never a rewrite of the script", () => {
  const ui = read("app", "routes", "web.film.tsx");
  assert.ok(ui.includes('const outfitNow: "keep" | "story" = outfitPick ?? (outfitMade ? "keep" : "story");'));
  assert.ok(ui.includes("const outfitOn = isStoryboard && !narrated && !tmpl?.lipSyncSinger && outfitPeople.length > 0;"));
  assert.ok(ui.includes('{outfitOn && <input type="hidden" name="filmOutfitMode" value={outfitNow} />}'));
  assert.equal(ui.split('<div className="mm-outfit" role="radiogroup"').length - 1, 2, "with a script on the page, and without");
  assert.ok(ui.includes('t("Keep their look")') && ui.includes('t("Fit the story")'));
  // (it is not one of the things that throw a written script away)
  const wipe = (ui.match(/useEffect\(\(\) => \{ setTreatment\(null\); setSeeds\(null\); setFrames\(\[\]\); setCast\(\[\]\); \}, \[[^\]]+\]\);/) || [""])[0];
  assert.ok(wipe && !/outfit/.test(wipe));
  // the route hands it on for an acted film only
  assert.ok(ui.includes('...(!narrated && ["keep", "story"].includes(((form.get("filmOutfitMode") as string) || "").trim()) ? { filmOutfitMode:'));
});
