/* THE GENRE MATRIX (2026-12-14) — every genre that is not Horror, by each way it is told.
 *
 * The owner, of the acted films: "genres broke acted" — and he was right: several genres had paths nobody had ever
 * exercised. Horror has had a week of hardening; before each other category gets a hub of its own, this file walks
 * EVERY genre x EVERY way of telling (Narrated Pictures, Narrated Video, Acted Film) and holds each lookup a customer's
 * Start goes through to resolving to that genre's OWN row — never undefined, never Horror's, never a silent fallback:
 * the room and its option, the hero, the engine's template, the writer's brief, the narrator, the nine places, the
 * starter ideas, the director's notes, the look, the grammar, the length, the price, the poster, the house.
 *
 * Then the bugs the audit found, each with its own test:
 *   - a place picked in Horror's "Where" row was still held in another genre's house (placeFor);
 *   - "Surprise me" dealt strangers over a cast the member had picked (surpriseDeals).
 *
 * Pure modules are called; the engine's own tables (a Remix server file cannot be imported here) are read from source. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FILM_GENRES, GENRE_FILMS, TOLD_ONLY, backdropsOf, categoryOf, dealStarters, genreLook, genreOf, notesOf, placeFor, placedIdea, startersOf } from "../app/lib/film-genres.ts";
import { FILM_HEROES, TALL_STILL_MEDIA, heroById, heroOf, heroShelves, heroesFor } from "../app/lib/film-heroes.ts";
import { ENGINE_CAST, ROOM_SAMPLES, filmRooms, hallPlaces, isHouse, phaseHero, roomSamples, roomStart, roomStarters, roomSurprise, roomTotal, startWrites, surpriseDeals, type FilmRoom } from "../app/lib/film-rooms.ts";
import { GENRE_HOUSES, genreHouseKeys, houseUp } from "../app/lib/film-houses.ts";
import { FILM_TOKENS_PER_SECOND, filmQuote, lengthStops, maxShots, minShots, secondsFor } from "../app/lib/film-length.ts";
import { DEFAULT_PRICE_ENGINE, FILM_ENGINE_COSTS } from "../app/lib/film-engine-costs.ts";
import { PROFIT_SHARE, TOKEN_VALUE_ANNUAL } from "../app/lib/plan-config.ts";
import { ANIME_STYLES } from "../app/lib/anime-styles.ts";
import { BUTTON_GENRES, grammarFor } from "../app/lib/acted-grammar.ts";
import { FIGURE_GENRES } from "../app/lib/acted-staging.ts";
import { SURPRISE_POOLS } from "../app/lib/surprise-pools.ts";
import { SHORT_LOOKS, SHORT_STARTERS } from "../app/lib/film-shorts.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (...p: string[]) => fs.readFileSync(path.join(root, ...p), "utf8").replace(/\r\n/g, "\n");
const onDisk = (pub: string) => fs.existsSync(path.join(root, "public", ...pub.split("?")[0].split("/").filter(Boolean)));
const between = (s: string, a: string, b: string) => { const i = s.indexOf(a); assert.ok(i >= 0, a); const j = s.indexOf(b, i + a.length); assert.ok(j > i, b); return s.slice(i, j); };
const eng = read("app", "lib", "film-engine.server.ts");
const narr = read("app", "lib", "narrated-story.server.ts");
const lean = read("app", "lib", "lean-scenes.ts");
const ui = read("app", "routes", "web.film.tsx");

/* ---- THE MATRIX: a genre's room, its engine template, the word on its card, and the hero each way of telling opens ---- */
type Way = "still" | "told" | "acted";
type Row = { room: string; tmpl: string; card: string; ways: Partial<Record<Way, string>> };
const GENRES: readonly Row[] = [
  { room: "drama", tmpl: "testmovie", card: "Drama", ways: { still: "shortstory", told: "shortstory", acted: "testmovie" } },
  { room: "comedy", tmpl: "comedy", card: "Comedy", ways: { still: "comedy", told: "comedy", acted: "comedyfilm" } },
  { room: "thriller", tmpl: "thriller", card: "Thriller", ways: { still: "thriller", told: "thriller", acted: "thrillerfilm" } },
  // (Action is acted only: a chase is something to SEE — film-heroes.ts)
  { room: "action", tmpl: "action", card: "Action", ways: { acted: "actionfilm" } },
  { room: "romance", tmpl: "romance", card: "Romance", ways: { still: "romance", told: "romance", acted: "romancefilm" } },
  { room: "scifi", tmpl: "scifi", card: "Sci-Fi", ways: { still: "scifi", told: "scifi", acted: "scififilm" } },
  { room: "fantasy", tmpl: "fantasy", card: "Fantasy", ways: { still: "fantasy", told: "fantasy", acted: "fantasyfilm" } },
  { room: "mystery", tmpl: "mystery", card: "Mystery", ways: { still: "mystery", told: "mystery", acted: "mysteryfilm" } },
  { room: "moral", tmpl: "moral", card: "Moral", ways: { still: "moral", told: "moral", acted: "moralfilm" } },
];
const WAYS: readonly Way[] = ["still", "told", "acted"];
const cells = GENRES.flatMap((g) => WAYS.filter((w) => !!g.ways[w]).map((w) => ({ g, way: w, heroId: g.ways[w] as string, acted: w === "acted" })));
const HORROR = FILM_GENRES.find((x) => x.tmpl === "horror")!;
const DRAMA = FILM_GENRES.find((x) => x.tmpl === "testmovie")!;

/* ---- the engine's own tables, read from its source ---- */
/** FILM_TEMPLATES' hand-written rows: key -> its body */
const baseTemplates = (() => {
  const block = between(eng, "export const FILM_TEMPLATES: Record<string, FilmTemplate> = {", "\n};\n");
  const out: Record<string, string> = {};
  for (const m of block.matchAll(/\n  (\w+): \{\n([\s\S]*?)\n  \},/g)) out[m[1]] = m[2];
  return out;
})();
const NEW_KEYS = GENRE_FILMS.map((x) => x.key);
const ANIME_KEYS = ANIME_STYLES.map((s) => s.key);
/** every template the page offers (`live`), and whether it is a dialogue one (the storyboard and the acted engine) */
const liveKeys = [...Object.keys(baseTemplates).filter((k) => /\blive: true\b/.test(baseTemplates[k])), ...NEW_KEYS, ...ANIME_KEYS];
const isDialogue = (k: string): boolean => (NEW_KEYS.includes(k) ? /\bdialogue: true\b/.test(baseTemplates.testmovie) : /\bdialogue: true\b/.test(baseTemplates[k] || ""));
/** NARRATED_BRIEF's hand-written keys, plus the genres spread into it */
const narratedBlock = between(eng, "const NARRATED_BRIEF: Record<string, string> = {", "\n};\n");
const narratedOwn = [...narratedBlock.matchAll(/\n  (\w+): "/g)].map((m) => m[1]);
const narratable = [...narratedOwn, ...NEW_KEYS, ...ANIME_KEYS];
const narratorBlock = between(narr, "export const DEFAULT_NARRATOR: Record<string, string> = {", "\n};\n");
const narrators: Record<string, string> = Object.fromEntries([...narratorBlock.matchAll(/\n  (\w+): "([^"]+)",/g)].map((m) => [m[1], m[2]]));
const leanLookBlock = between(lean, "const GENRE_LOOK: Readonly<Record<string, string>> = {", "\n};\n");
const leanLooks: Record<string, string> = Object.fromEntries([...leanLookBlock.matchAll(/\n  (\w+): "([^"]+)",/g)].map((m) => [m[1], m[2]]));

/* ---- the rooms a page offers: built as the page builds them, every house stamped (web.film.tsx's loader) ---- */
const shelves = heroShelves(heroesFor(liveKeys, narratable));
const rooms: FilmRoom[] = filmRooms(shelves, { lyric: true, cam: true });
houseUp(rooms, genreHouseKeys(undefined, true));
const roomBy = (k: string) => rooms.find((r) => r.key === k);

test("the source tables the matrix reads are the ones it thinks they are", () => {
  assert.deepEqual(Object.keys(baseTemplates).filter((k) => /\blive: true\b/.test(baseTemplates[k])).sort(), ["horror", "kidsmusicvideo", "kidstv", "moral", "musicvideo", "testmovie"]);
  assert.deepEqual(narratedOwn, ["horror", "moral", "kidstv", "testmovie"]);
  // every new genre is the Short Film's template with its own key, and is told to its own brief
  assert.ok(eng.includes("for (const g of GENRE_FILMS) FILM_TEMPLATES[g.key] = genreTemplate(FILM_TEMPLATES.testmovie, g);"));
  assert.ok(narratedBlock.includes("...Object.fromEntries(GENRE_FILMS.map((g) => [g.key, g.narrated])),"));
  // a told brief that is missing falls to DRAMA's, never Horror's
  assert.ok(eng.includes("NARRATED_BRIEF[tmpl.key] || NARRATED_BRIEF.testmovie"));
  assert.ok(Object.keys(narrators).length >= 11 && Object.keys(leanLooks).length >= 10);
  assert.equal(cells.length, 25, "nine genres: eight told three ways, Action acted only");
});

test("EVERY GENRE x EVERY TELLING: the room has it, and Start opens that genre's own hero on that rung", () => {
  for (const { g, way, heroId, acted } of cells) {
    const at = `${g.room} / ${way}`;
    const room = roomBy(g.room);
    assert.ok(room, `${at}: the room exists`);
    assert.equal(room!.kind, "genre", at);
    assert.equal(room!.name, g.card, at);
    const op = room!.options.find((o) => o.key === way);
    assert.ok(op, `${at}: the room offers this telling`);
    assert.equal(op!.heroId, heroId, at);
    assert.equal(op!.tmpl, g.tmpl, at);
    assert.equal(op!.acted, acted, at);
    assert.equal(op!.rung, way === "still" ? "still" : way === "told" ? "moving" : undefined, at);
    assert.deepEqual(roomStart(room!, way), { heroId, ...(way === "still" ? { rung: "still" } : way === "told" ? { rung: "moving" } : {}) }, at);
    // the room is PHASE ONE of its builder and drawn as a house — the builder is kept on this very hero while it is open
    assert.equal(phaseHero(room!, way), heroId, at);
    assert.ok(isHouse(room!), `${at}: a house`);
  }
  // …and a genre offers no telling the matrix does not know (Action: the Acted Film alone)
  for (const g of GENRES) assert.deepEqual(roomBy(g.room)!.options.map((o) => o.key), WAYS.filter((w) => !!g.ways[w]), g.room);
});

test("EVERY GENRE x EVERY TELLING: the hero is that genre's, told that way — and a finished film is named for it", () => {
  for (const { g, way, heroId, acted } of cells) {
    const at = `${g.room} / ${way}`;
    const h = heroById(heroId);
    assert.ok(h, `${at}: hero ${heroId}`);
    assert.equal(h!.tmpl, g.tmpl, at);
    assert.equal(h!.told, acted ? "acted" : "narrated", at);
    assert.equal(h!.card, g.card, at);
    assert.equal(h!.name, `${g.card} ${acted ? "Film" : "Story"}`, at);
    assert.equal(heroOf(g.tmpl, !acted)?.id, heroId, `${at}: the engine's two facts lead back to it`);
    assert.equal(categoryOf(g.tmpl), g.card, at);
    assert.ok(h!.kick.trim().length > 0 && !/horror|scar/i.test(h!.kick), `${at}: its own line`);
    // its poster: a wide still and a phone one, on disk
    assert.ok(onDisk(`/landing/film-still-${h!.media}.jpg`), `${at}: film-still-${h!.media}.jpg`);
    assert.ok(TALL_STILL_MEDIA.includes(h!.media) && onDisk(`/landing/film-still-${h!.media}-tall.jpg`), `${at}: film-still-${h!.media}-tall.jpg`);
  }
  // no two heroes share a line of card text AND a way of telling (a duplicated card)
  const seen = new Set<string>();
  for (const h of FILM_HEROES) { const k = `${h.name}|${h.told}`; assert.ok(!seen.has(k), `duplicated hero: ${k}`); seen.add(k); }
});

test("EVERY GENRE x EVERY TELLING: the engine has its template, its writer's brief and — told — its narrator", () => {
  for (const { g, way, acted } of cells) {
    const at = `${g.room} / ${way}`;
    assert.ok(liveKeys.includes(g.tmpl), `${at}: a live template`);
    assert.ok(isDialogue(g.tmpl), `${at}: a dialogue template — the storyboard and the acted engine`);
    const film = GENRE_FILMS.find((x) => x.key === g.tmpl);
    if (acted) {
      // the acted writer's brief: the genre's own (a new genre), or the template's own row (Drama, Moral)
      const brief = film ? film.brief : /\n    brief: (DRAMA_BRIEF|"[^"\n]{40,}"),/.exec(`\n${baseTemplates[g.tmpl]}`)?.[1] || "";
      assert.ok(brief.length > 0, `${at}: an acted brief`);
      assert.ok(!/\bhorror\b/i.test(brief), `${at}: its brief is not Horror's`);
    } else {
      assert.ok(narratable.includes(g.tmpl), `${at}: can be told`);
      const told = film ? film.narrated : between(narratedBlock, `\n  ${g.tmpl}: "`, '",');
      assert.ok(told.length > 40, `${at}: a told brief`);
      assert.ok(/NARRATED/.test(told) && !/\bhorror\b/i.test(told), `${at}: its told brief is its own, not Horror's`);
      // the narrator: a row of its own — never the page's generic fallback by accident
      assert.ok(narrators[g.tmpl], `${at}: a default narrator`);
    }
  }
  // (the page's fallback for a template with no narrator row — the matrix proves no genre reaches it)
  assert.ok(ui.includes('const narratorId = narrPick || (d.horrorHallV2 && (room?.key === "horror" || !!room?.house) ? "char:nar-documentary" : "") || (d.defaultNarrator as Record<string, string>)[template] || "English_Trustworth_Man";'));
  // Action is told by nobody: no told hero, so no room offers it — though the engine could
  assert.equal(heroOf("action", true), undefined);
});

test("EVERY GENRE: nine places of its own — none of them Horror's, none Drama's by fallback", () => {
  for (const g of GENRES) {
    const own = genreOf(g.tmpl);
    assert.ok(own && own.tmpl === g.tmpl, `${g.room}: its own row in FILM_GENRES`);
    const places = backdropsOf(g.tmpl);
    assert.equal(places, own!.backdrops, `${g.room}: backdropsOf is its own list`);
    assert.equal(places.length, 9, g.room);
    assert.equal(new Set(places.map((b) => b.key)).size, 9, `${g.room}: nine different keys`);
    for (const b of places) {
      assert.ok(b.key && b.label.trim() && b.where.trim().length > 12, `${g.room}: ${b.key}`);
      assert.ok(!HORROR.backdrops.some((h) => h.where === b.where), `${g.room}: "${b.key}" is not Horror's place`);
    }
    // (a genre may share a place with Drama's general nine — Moral's park bench is the page's own, copied — but its LIST
    //  is its own: Drama's nine are what a format with no row falls back to)
    if (g.tmpl !== "testmovie") assert.ok(places.filter((b) => DRAMA.backdrops.some((d) => d.where === b.where)).length <= 2, `${g.room}: not Drama's list by fallback`);
  }
});

test("EVERY GENRE x EVERY TELLING: starters to deal, three chips under the box, four notes of its own", () => {
  for (const { g, way, acted } of cells) {
    const at = `${g.room} / ${way}`;
    const all = startersOf(g.tmpl, { acted });
    assert.ok(all.length >= 3, `${at}: at least three starters it can make (${all.length})`);
    if (acted) assert.ok(all.every((s) => !TOLD_ONLY.has(s)), `${at}: an acted film is dealt only what it can film`);
    assert.ok(all.every((s) => !HORROR.starters.includes(s)), `${at}: none of them is Horror's`);
    for (const seed of [1, 7, 20261214]) {
      const dealt = dealStarters(g.tmpl, seed, 3, { acted });
      assert.equal(dealt.length, 3, at);
      assert.equal(new Set(dealt).size, 3, `${at}: three different`);
    }
    assert.equal(roomStarters(roomBy(g.room)!, way, 20261214).length, 3, `${at}: the room's three chips`);
    const notes = notesOf(g.tmpl);
    assert.equal(notes, genreOf(g.tmpl)!.notes, `${at}: its own notes`);
    assert.equal(notes.length, 4, at);
    assert.ok(notes.every((n) => n.key && n.label.trim() && n.ask.trim().length > 20), at);
    assert.ok(!notes.some((n) => /scar/i.test(n.label)), `${at}: no "Scarier" outside Horror`);
  }
});

test("EVERY GENRE, ACTED: its look, its grammar and the lean engine's look are its own — Horror's restraint is Horror's alone", () => {
  for (const { g, way } of cells.filter((c) => c.acted)) {
    const at = `${g.room} / ${way}`;
    // the master pictures' look: a new genre's own light and colour; Drama and Moral keep their template's tuned look
    if (NEW_KEYS.includes(g.tmpl)) assert.ok(genreLook(g.tmpl).length > 20, `${at}: a look of its own`);
    else assert.equal(genreLook(g.tmpl), "", at);
    // the lean engine's one global line: a row of its own — without one it falls to "natural light, filmic composition"
    assert.ok(leanLooks[g.tmpl], `${at}: a lean look`);
    assert.notEqual(leanLooks[g.tmpl], leanLooks.horror, `${at}: not Horror's low light and deep shadow`);
    const gr = grammarFor({ key: g.tmpl, dialogue: true });
    assert.ok(gr.on && gr.beats && gr.pairs, `${at}: the film grammar is on`);
    assert.equal(gr.restraint, false, `${at}: "the threat is felt before it is seen" is Horror's`);
    assert.equal(gr.button, BUTTON_GENRES.includes(g.tmpl), at);
    // …and its FIGURE is a person plainly seen, never Horror's half-seen thing
    assert.ok(FIGURE_GENRES.includes(g.tmpl), `${at}: a figure genre`);
  }
  assert.ok(grammarFor({ key: "horror", dialogue: true }).restraint);
  assert.ok(!FIGURE_GENRES.includes("horror"));
  assert.deepEqual(BUTTON_GENRES, ["horror", "thriller"]);
  assert.ok(lean.includes('const look = GENRE_LOOK[String(genre || "")] || "natural light, filmic composition";'));
});

test("EVERY GENRE x EVERY TELLING: a length it can be made at, and a price for it at its own rung", () => {
  for (const { g, way, acted } of cells) {
    const at = `${g.room} / ${way}`;
    const film = GENRE_FILMS.find((x) => x.key === g.tmpl);
    // the length the builder opens with: a told story's six scenes; an acted film's own usual length
    const base = baseTemplates[g.tmpl] || baseTemplates.testmovie;
    const num = (k: string) => Number(new RegExp(`\\b${k}: (\\d+),`).exec(base)?.[1] || 0);
    const def = acted ? film?.defaultScenes || num("defaultScenes") : 6;
    const min = acted ? film?.minScenes || num("minScenes") : minShots("narrated");
    assert.ok(def >= min && min >= 1, `${at}: opens at ${def}, at least ${min}`);
    assert.ok(def <= maxShots(acted ? "acted" : "narrated"), at);
    const stops = lengthStops(acted ? "acted" : "narrated", acted ? { min } : {});
    assert.ok(stops.length >= 5 && stops[0] <= def && stops[stops.length - 1] >= def, `${at}: the slider reaches its opening length`);
    const q = filmQuote({ way: acted ? "acted" : "narrated", still: way === "still", scenes: def });
    assert.equal(q.rung, way === "still" ? "still" : acted ? "acted" : "narrated", at);
    assert.equal(q.seconds, secondsFor(acted ? "acted" : "narrated", def), at);
    assert.ok(q.tokens > 0 && q.tokens % 5 === 0, `${at}: ${q.tokens} tokens`);
    // the room's total on Start is that very figure
    assert.equal(roomTotal({ acted, still: way === "still", shots: def }, (n) => filmQuote({ way: acted ? "acted" : "narrated", still: way === "still", scenes: n }).tokens)?.tokens, q.tokens, at);
  }
  // one price for every genre: a comedy second costs what a horror second does
  assert.ok(between(ui, "    const quote = filmQuote({", "    const cost = ").indexOf("tmpl.key") < 0, "the charge reads no genre");
});

/* What a second costs us, by film-length.ts's own note (read from the providers' pages on the dates it gives) — and by the
 * table the price is now derived from (film-engine-costs.ts), whichever is HIGHER. */
const NOTE_COST = { acted: 0.245, narrated: 0.08, still: 0.029 } as const;
const COST = {
  acted: Math.max(NOTE_COST.acted, FILM_ENGINE_COSTS[DEFAULT_PRICE_ENGINE.acted].film),
  narrated: Math.max(NOTE_COST.narrated, FILM_ENGINE_COSTS[DEFAULT_PRICE_ENGINE.narrated].film),
  still: Math.max(NOTE_COST.still, FILM_ENGINE_COSTS[DEFAULT_PRICE_ENGINE.still].film),
} as const;
// MET SINCE 2026-12-14 (it was a todo: acted 7, told 2.5, stills 1). The owner: "30% needs to be the deal" — price = cost
// / 0.70, the token at its ANNUAL value (plan-config.ts → PROFIT_SHARE, TOKEN_VALUE_ANNUAL): acted 10 tokens a second, told
// with moving pictures 3.5, told over stills 1.5. Every genre and Horror alike: the price reads no genre.
test("THE PRICE at the 30% target, every telling: price a second × $0.036 × 0.70 is at least the cost a second", () => {
  const note = read("app", "lib", "film-length.ts");
  assert.ok(note.includes("≈ $0.245 a second") && note.includes("≈ $0.08 a second") && note.includes("≈ $0.029 a second"), "the costs this test uses are the file's own");
  assert.equal(PROFIT_SHARE, 0.3);
  assert.equal(TOKEN_VALUE_ANNUAL, 0.036);
  for (const k of ["acted", "narrated", "still"] as const) assert.ok(FILM_TOKENS_PER_SECOND[k] * 0.036 * 0.7 >= COST[k], `${k}: ${FILM_TOKENS_PER_SECOND[k]} tokens a second`);
  // …in every genre × every way of telling, at every length its slider offers: what is charged leaves the 30%
  for (const cell of cells) for (const n of lengthStops(cell.acted ? "acted" : "narrated")) {
    const q = filmQuote({ way: cell.acted ? "acted" : "narrated", still: cell.way === "still", scenes: n });
    assert.ok(q.tokens * 0.036 * 0.7 >= q.seconds * COST[q.rung], `${cell.genre} ${q.rung} ${n}`);
  }
});
test("THE PRICE at the 30% target, rate by rate (a todo until 2026-12-14)", () => {
  for (const k of ["acted", "narrated", "still"] as const) assert.ok(FILM_TOKENS_PER_SECOND[k] * 0.036 >= COST[k] / 0.7, `${k}: ${FILM_TOKENS_PER_SECOND[k]} tokens a second is $${(FILM_TOKENS_PER_SECOND[k] * 0.036).toFixed(3)}, needs $${(COST[k] / 0.7).toFixed(3)}`);
});

test("EVERY GENRE: its house — its own plate, heading and shelf, and a special whose every card has its picture", () => {
  for (const g of GENRES) {
    const s = GENRE_HOUSES[g.room];
    assert.ok(s, `${g.room}: a house`);
    assert.equal(s.key, g.room);
    assert.ok(onDisk(s.set.still), `${g.room}: ${s.set.still}`);
    assert.ok(s.set.still.includes(`/${g.room}-hall.`) && !s.set.still.includes("horror"), `${g.room}: its own plate`);
    assert.ok(s.head.trim() && !/horror/i.test(s.head) && !/horror/i.test(s.set.shelf), `${g.room}: its own words`);
    assert.ok(s.special && s.special.items.length >= 1, `${g.room}: a special`);
    for (const it of s.special!.items) {
      assert.ok(onDisk(it.still), `${g.room}: ${it.still}`);
      if (it.clip) assert.ok(onDisk(it.clip), `${g.room}: ${it.clip}`);
      if (it.go.kind === "link") assert.ok(it.go.href.startsWith("/web/found-footage?camera="), `${g.room}/${it.key}`);
      if (it.go.kind === "walk") assert.ok(roomBy(it.go.room)?.options.some((o) => o.key === (it.go as { pick: string }).pick), `${g.room}/${it.key}: walks to a real pick`);
      if (it.go.kind === "box") assert.ok((it.idea || "").trim().length > 10, `${g.room}/${it.key}: an idea for the box`);
    }
    // a Short (an operator's): the room has its own look and three starters
    assert.ok(SHORT_LOOKS[g.room] && SHORT_STARTERS[g.room]?.length === 3, `${g.room}: a Short`);
  }
  // KNOWN GAP, recorded: only Horror has the three-second samples of each telling; every other house's cards stand on
  // their still (which the test above holds to being on disk)
  assert.deepEqual(Object.keys(ROOM_SAMPLES), ["horror"]);
  for (const g of GENRES) assert.deepEqual(roomSamples(roomBy(g.room)), {}, g.room);
});

test("EVERY GENRE x EVERY TELLING: who is in it — the hall's places, and a dealt cast that fills them", () => {
  const roster = ["a", "b", "c", "d", "e"];
  for (const { g, way, acted } of cells) {
    const at = `${g.room} / ${way}`;
    const places = hallPlaces({ acted });
    assert.equal(places, acted ? ENGINE_CAST.acted : ENGINE_CAST.narrated, at);
    const room = roomBy(g.room)!;
    const deal = roomSurprise({ starters: roomStarters(room, way, 20261214), now: "", roster, places }, () => 0.5);
    assert.ok(deal.idea && startersOf(g.tmpl, { acted }).includes(deal.idea), `${at}: an idea of the genre's own`);
    assert.equal(deal.cast.length, places, at);
  }
  // the page's own number is the hall's (two who talk; three pictures a told scene is drawn from)
  assert.ok(ui.includes("const maxPick = narrated ? 3 : 2;"));
  // the monster's row is Horror's alone: no other genre posts a `role: "threat"` pick
  assert.ok(ui.includes('const monsterOn = isStoryboard && template === "horror";'));
  // KNOWN GAP, recorded: ideas fitted to how many people were picked exist for Horror only (surprise-pools.ts); every
  // other house deals one of the genre's eight starters, and the writer fits the chosen cast to it
  assert.deepEqual(Object.keys(SURPRISE_POOLS), ["horror"]);
  assert.ok(eng.includes("THE CHOSEN CAST PLAY THE IDEA'S ROLES"));
});

test("captions, the narrator, the shape and the cast reach the job for every story genre — nothing is read by genre", () => {
  const form = between(ui, '        <Form method="post" onSubmit={(e) => { if (!treatment && !seeds && noIdeaYet()) { e.preventDefault(); return; } if (askSlide(e)) return; sigAtSubmit.current = storySig; }}>', "</Form>");
  for (const line of [
    '{isStoryboard && <input type="hidden" name="filmCaptions" value={captions} />}',
    '{narrated && <input type="hidden" name="filmNarrator" value={narratorId} />}',
    '{narrated && <input type="hidden" name="filmMode" value="narrated" />}',
    '{isStoryboard && <input type="hidden" name="filmAspect" value={filmAspect} />}',
    '{isStoryboard && pickedCast.length > 0 && <input type="hidden" name="filmCast" value={filmCastJson} />}',
    '{isStoryboard && narrated && pictures === "still" && <input type="hidden" name="filmPictures" value="still" />}',
    '<input type="hidden" name="filmTopic" value={topic} /><input type="hidden" name="filmPlace" value={filmPlace} />',
  ]) assert.ok(form.includes(line), line);
  assert.ok(!/template === "horror"/.test(form), "the Generate form has no Horror-only field");
  // the action reads them the same way for every template
  assert.ok(ui.includes('const filmCaptions: CaptionStyle = captionStyleOf(((form.get("filmCaptions") as string) || "").trim(), "off");'));
  assert.ok(ui.includes('const captions: CaptionStyle = capPick || "off";'));
});

/* ---- BUG 1: A PICKED PLACE IS ITS GENRE'S ONLY ---- */
test("the picked place reaches the story writer for the genre it was picked in — by that genre's own backdrops", () => {
  // the action: the place is looked up in THIS template's backdrops, and told with the idea to every request
  assert.ok(ui.includes('const placeSaid = placeRaw.startsWith("own:") ? placeRaw.slice(4).replace(/\\s+/g, " ").trim().slice(0, 240) : placeWords(tmpl.key, placeRaw);'));
  assert.ok(ui.includes("const topic = placedIdea(topicSaid, placeSaid).slice(0, IDEA_MAX);"));
  for (const g of [...GENRES, { room: "horror", tmpl: "horror" }]) {
    for (const b of backdropsOf(g.tmpl)) {
      assert.equal(placeFor({ tmpl: g.tmpl, key: b.key }, g.tmpl), b.key, `${g.room}: ${b.key}`);
      assert.ok(placedIdea("Two friends argue", b.where).endsWith(`It all happens here: ${b.where}.`), `${g.room}: ${b.key}`);
    }
  }
});

test("a place picked in Horror's Where row is NOT carried into another genre's house (Motel -> Thriller, Attic -> Mystery)", () => {
  // the two keys Horror shares with another genre: each genre's own motel / attic, in other words
  const shared = GENRES.flatMap((g) => backdropsOf(g.tmpl).filter((b) => HORROR.backdrops.some((h) => h.key === b.key)).map((b) => `${g.room}:${b.key}`));
  assert.deepEqual(shared, ["thriller:motel", "mystery:attic"]);
  // before the fix the page held the key alone, so the Thriller house (no Where row to show or clear it) sent "motel"
  assert.equal(placeFor({ tmpl: "horror", key: "motel" }, "thriller"), "");
  assert.equal(placeFor({ tmpl: "horror", key: "attic" }, "mystery"), "");
  for (const g of GENRES) for (const h of HORROR.backdrops) assert.equal(placeFor({ tmpl: "horror", key: h.key }, g.tmpl), "", `${g.room}: Horror's "${h.key}"`);
  // …and it is still Horror's while the page is on Horror — told or acted, the template is one
  assert.equal(placeFor({ tmpl: "horror", key: "motel" }, "horror"), "motel");
  // nothing picked, an unknown key, a format that is not a story genre: no place
  assert.equal(placeFor(null, "thriller"), "");
  assert.equal(placeFor({ tmpl: "thriller", key: "moon" }, "thriller"), "");
  assert.equal(placeFor({ tmpl: "thriller", key: "motel" }, ""), "");
  assert.equal(placeFor({ tmpl: "horror", key: "diner" }, "musicvideo"), "");
  // THE PAGE: the pick remembers its template, and what every request sends is read through placeFor
  assert.ok(ui.includes("const [placePick, setPlacePick] = useState<PlacePick | null>(null);"));
  assert.ok(ui.includes("const filmPlace = placeOwn !== null && placeOwn.trim() ? `own:${placeOwn.trim().slice(0, 240)}` : placeFor(placePick, template);"));
  assert.ok(ui.includes("const setFilmPlace = (key: string) => { setPlaceOwn(null); setPlacePick(key ? { tmpl: template, key } : null); };"));
  assert.ok(!ui.includes('const [filmPlace, setFilmPlace] = useState("");'));
  // (the Where row itself is still the v2 Horror hub's alone — no other house draws one)
  // (…and since 12-30 a room that is not a genre — Kids, Anime — deals the places of the film it makes, not Drama's)
  assert.ok(ui.includes("const placeTmpl = room && room.kind !== \"genre\" ? template : room?.key;"));
  assert.ok(ui.includes("const roomPlaces = studioV2On && room ? backdropsOf(placeTmpl) : [];"));
});

/* ---- BUG 2: "SURPRISE ME" KEEPS A CAST THE MEMBER PICKED ---- */
test("Surprise me deals a cast only where nobody chose one — a picked actor is never dealt over", () => {
  // an untouched hall: nobody picked — a cast is dealt, as it always was
  assert.equal(surpriseDeals([], []), true);
  // its own last deal may be dealt again (tap, tap, tap: a new cast each time)
  assert.equal(surpriseDeals(["a", "b"], ["a", "b"]), true);
  // …or what another telling kept of it (three told, two acted)
  assert.equal(surpriseDeals(["a", "b"], ["a", "b", "c"]), true);
  // the member picked somebody: kept — whether or not a deal came before
  assert.equal(surpriseDeals(["mei"], []), false);
  assert.equal(surpriseDeals(["mei", "b"], ["a", "b"]), false);
  assert.equal(surpriseDeals(["mei", "omar"], ["a", "b", "c"]), false);
  // THE PAGE: the idea always changes; the cast only by that rule; Horror's v2 hub never (as before)
  const sur = ui.slice(ui.indexOf("  const surpriseRoom = () => {"), ui.indexOf("  };", ui.indexOf("  const surpriseRoom = () => {")));
  assert.ok(sur.includes("else if (deal.idea) setTopic(deal.idea.slice(0, IDEA_MAX));"));
  assert.ok(sur.includes("if (!hallV2On && surpriseDeals(storyPick, surpriseDealt.current)) { surpriseDealt.current = deal.cast; setStoryPick(deal.cast); }"));
  assert.ok(ui.includes("const surpriseDealt = useRef<string[]>([]);"));
});

/* ---- BUG 3: START ASKS FOR THE SCRIPT ONLY WITH AN IDEA, AND ONLY FOR AN ACTED TELLING ---- */
test("a room's Start with an empty idea box never arms the writer — and a narrated Start never leaves the mark up", () => {
  for (const { g, way, heroId, acted } of cells) {
    const told = heroById(heroId)!.told;
    // an idea in the box: an acted film's script is asked for as the builder opens; a told story's never is here
    assert.equal(startWrites("Two friends argue over the last slice", told), acted, `${g.room} / ${way}`);
    // an empty box: nothing is armed — the mark waited, and the writer was called at the first letter typed
    assert.equal(startWrites("", told), false, `${g.room} / ${way}`);
    assert.equal(startWrites("   ", told), false, `${g.room} / ${way}`);
  }
  // the Kids Cartoon is acted; a sung format is neither
  assert.equal(startWrites("A shy dragon learns to share", heroById("kidstv")!.told), true);
  assert.equal(startWrites("A shy dragon learns to share", heroById("kidsmusicvideo")!.told), false);
  assert.equal(startWrites("anything", undefined), false);
  // THE PAGE: Start sets the mark by that rule (it was `= true` on every Start); the waiting effect is as it was
  const start = ui.slice(ui.indexOf("  const startRoom = () => {"), ui.indexOf("  const pickStarter = "));
  assert.ok(start.includes("roomWrites.current = startWrites(topic, heroById(go.heroId)?.told);"));
  assert.ok(!start.includes("roomWrites.current = true;"));
  assert.ok(ui.includes("    if (!roomWrites.current || !entered || !isStoryboard || narrated) return;\n    if (treatment || writing || !topic.trim()) { if (treatment || writing) roomWrites.current = false; return; }\n    roomWrites.current = false;\n    writeTreatment();\n  });"));
});

test("the other rooms resolve too: Kids, the anime styles (told as their kin) and the sung formats", () => {
  // KIDS: the cartoon is acted, with its own places, starters and notes; the sing-along is a sung format (no genre row)
  const kids = roomBy("kids")!;
  assert.deepEqual(kids.options.map((o) => o.heroId), ["kidstv", "kidsmusicvideo"]);
  assert.equal(genreOf("kidstv")?.card, "Kids Cartoon");
  assert.equal(backdropsOf("kidstv").length, 9);
  assert.ok(startersOf("kidstv", { acted: true }).length >= 3 && notesOf("kidstv").length === 4);
  assert.ok(isDialogue("kidstv") && /\bchildSafe: true\b/.test(baseTemplates.kidstv) && /\bcartoon: true\b/.test(baseTemplates.kidstv));
  assert.equal(grammarFor({ key: "kidstv", dialogue: true, childSafe: true, cartoon: true }).on, false, "a kids' format gets none of the film grammar");
  assert.ok(narrators.kidstv && GENRE_HOUSES.kids && onDisk(GENRE_HOUSES.kids.set.still));
  assert.equal(roomStarters(kids, "kidstv", 1).length, 3);
  // ANIME: every style is told, as a movie category that exists, and is given that kin's places, starters and notes
  const anime = roomBy("anime")!;
  assert.deepEqual(anime.options.map((o) => o.key), ANIME_KEYS);
  for (const s of ANIME_STYLES) {
    assert.ok(GENRES.some((g) => g.tmpl === s.kin), `${s.key}: its kin ${s.kin} is a genre of the matrix`);
    assert.equal(genreOf(s.key), genreOf(s.kin), s.key);
    assert.equal(heroOf(s.key, true)?.id, s.key, s.key);
    assert.equal(heroOf(s.key, false), undefined, `${s.key}: never an acted hero`);
    assert.ok(onDisk(`/landing/film-still-${s.key}.jpg`), s.key);
    assert.equal(roomStarters(anime, s.key, 1).length, 3, s.key);
  }
  assert.ok(narr.includes('for (const s of ANIME_STYLES) DEFAULT_NARRATOR[s.key] = s.narrator || DEFAULT_NARRATOR[s.kin] || "English_ManWithDeepVoice";'));
  // MUSIC: not story genres — no row, no starters of a genre's; their rooms deal their own three
  const music = roomBy("music")!;
  assert.deepEqual(music.options.map((o) => o.heroId), ["musicvideo", "lyricvideo"]);
  for (const k of ["musicvideo", "kidsmusicvideo"]) { assert.equal(genreOf(k), undefined, k); assert.deepEqual([...startersOf(k)], [], k); }
  assert.equal(roomStarters(music, "musicvideo", 1).length, 3);
  assert.equal(roomStarters(kids, "kidsmusicvideo", 1).length, 3);
  assert.ok(GENRE_HOUSES.music && onDisk(GENRE_HOUSES.music.set.still) && GENRE_HOUSES.anime && onDisk(GENRE_HOUSES.anime.set.still));
});
