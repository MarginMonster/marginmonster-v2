/* THE MUSIC VIDEO PAGE (the owner, 2027-01-01: "Just ship it but be prepared to revert if needed") — what their words fill in, where a video
 * can happen, what the writer is told, and the way back. */
import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { MV_PLACES, OWN_PLACE_MAX, mvPlaceOf, mvWhereOf, placeRule, placesFor } from "../app/lib/mv-places.ts";
import { readVideo } from "../app/lib/mv-read.ts";
import { SUBGENRES } from "../app/lib/mv-songcraft.ts";

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const page = read("app/components/film/MusicPage.tsx"), route = read("app/routes/web.film.tsx"), house = read("app/components/film/HorrorHouse.tsx");

test("their own sentence fills the cards — the two they asked about, word for word", () => {
  const six = readVideo("Hard rap over a traditional Chinese beat, six girls in balaclavas in a parking garage");
  assert.equal(six.genre, "rap");
  assert.equal(six.place, "garage");
  assert.match(six.sound || "", /chinese/i);
  assert.match(six.people || "", /6 girls in balaclavas/);
  const love = readVideo("A Spanish love song, just me and a guitar");
  assert.equal(love.lang, "es");
  assert.match(love.sound || "", /guitar/);
  const none = readVideo("");
  assert.deepEqual([none.genre, none.place, none.sound, none.lang, none.people].filter(Boolean), [], "nothing said, nothing filled");
});

test("a place is one of ours, the studio, or their own words — and nothing else gets through", () => {
  assert.equal(new Set(MV_PLACES.map((p) => p.key)).size, MV_PLACES.length);
  for (const p of MV_PLACES) {
    assert.equal(mvWhereOf(p.key), p.key);
    assert.ok(mvPlaceOf(p.key));
    assert.doesNotMatch(p.says, /smoke|haze|steam|neon|fog/i, `${p.key}: the gloss that reads as AI`);
  }
  assert.equal(mvWhereOf("studio"), "studio");
  assert.equal(mvWhereOf("nowhere-we-know"), "");
  assert.equal(mvWhereOf(null), "");
  assert.match(mvWhereOf("own:my uncle's garage in Houston"), /^own:my uncle's garage in Houston$/);
  assert.ok(mvWhereOf(`own:${"a".repeat(900)}`).length <= OWN_PLACE_MAX + 4);
  for (const g of Object.keys(SUBGENRES)) assert.equal(placesFor(g).length >= 6, true, `${g} is offered places`);
});

test("the writer is told the place, never that the cuts must stay there", () => {
  assert.equal(placeRule(""), "", "surprise me: not a word more than before");
  assert.equal(placeRule("studio"), "", "the studio session has its own rules (mv-set.ts)");
  assert.match(placeRule("grocery"), /supermarket/);
  assert.match(placeRule("own:my uncle's garage in Houston"), /my uncle's garage in Houston/);
  assert.match(placeRule("grocery"), /\n$/);
  assert.ok(read("app/lib/film-engine.server.ts").includes("      placeRule(opts.mvSet) +\n"));
  for (const f of ["app/lib/mv-draft.ts", "app/lib/mv-own-song.ts"]) assert.ok(read(f).includes(", 220)"), `${f} keeps a place they typed whole`);
});

test("every place has its picture, and every sound it offers has a song to play", () => {
  for (const p of MV_PLACES) assert.ok(existsSync(new URL(`../public/music-page/p-${p.key}.jpg`, import.meta.url)), `p-${p.key}.jpg`);
  const still = /const STILL[^=]*= \[([^\]]*)\]/.exec(page)?.[1] || "";
  for (const p of MV_PLACES) assert.equal(existsSync(new URL(`../public/music-page/p-${p.key}.mp4`, import.meta.url)), !still.includes(`"${p.key}"`), `p-${p.key}.mp4`);
  for (const g of Object.keys(SUBGENRES)) assert.ok(existsSync(new URL(`../public/music-page/s-${g}.mp3`, import.meta.url)), `s-${g}.mp3`);
  assert.doesNotMatch(page + read("app/lib/mv-places.ts"), /busker/i);
});

test("the way back: one switch for everybody, one address for one visitor — and the old room is still whole", () => {
  assert.ok(route.includes(`musicPage: switchOn(process.env.MUSIC_PAGE) && new URL(request.url).searchParams.get("page") !== "old",`));
  assert.ok(route.includes(`const musicPageOn = studioV2On && d.musicPage && room?.kind === "music" && !lyricPick;`));
  assert.ok(route.includes("const musicPage = musicPageOn && room ? (house: HousePage) => ("), "off: the house is handed no page");
  assert.ok(house.includes("  if (page) {\n"), "no page: the hall and its studio, as they were");
  assert.ok(route.includes("styles={mvStylesNode}"), "the page keeps its own style pills; the room has the player (StyleDeck.tsx)");
  for (const n of ["mvLangsNode", "mvSourceNode", "mvVerseNode", "mvLyricsNode", "mvPaceNode"]) {
    assert.ok(route.includes(`      {${n}}\n`) && new RegExp(`(\\{|body: )${n}`).test(route.slice(route.indexOf("const musicPage = "))), `${n} is drawn by the room and by the page`);
  }
});

test("what they set by hand is never changed by what they type", () => {
  const d = route.slice(route.indexOf("const describeVideo = "), route.indexOf("const musicPage = "));
  assert.ok(d.includes("if (!h.genre && r.genre"));
  assert.ok(d.includes("if (h[k] || now === (f[k] || \"\")) return;"));
  for (const k of ["place", "genre", "lang", "sound"]) assert.ok(route.includes(`mvByHand.current.${k} = true;`), k);
});
