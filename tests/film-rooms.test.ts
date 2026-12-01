/* THE MOVIE MAKER'S ROOMS — the lobby of doors and the room behind each (app/lib/film-rooms.ts).
 *
 * The owner, 2026-11-29, of the mock-up: "Run that mock up, we need to make sure all of the pathways are correct also."
 * The last restyle of this page broke things, so the rule these tests hold the rooms to: the look and the grouping
 * change — the heroes, the rungs, the links and what the builder is opened as do NOT. A room is the page's own shelves,
 * grouped by what is being made; every hero the old rows could open is behind exactly one door, and each pick of a room
 * is a hero the page is offered, on the rung its old tile opened it on.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CAUGHT_ON_CAM, FILM_HEROES, LYRIC_HERO, heroShelves, homeRows, type FilmHero } from "../app/lib/film-heroes.ts";
import { CAM_SPECIALS_ROOM, DARK_ROOMS, PHASE1_ROOMS, ROOM_LINES, ROOM_ORDER, ROOM_STARTERS, builderLook, defaultOption, filmRooms, phaseHero, roomOf, roomOfHero, roomOfWay, roomStart, roomStarters, roomStepOnly, swapPick, tellingRate } from "../app/lib/film-rooms.ts";
import { priceWay, secondsFor, tokensFor } from "../app/lib/film-length.ts";
import { estimateFilmTokens } from "../app/lib/plan-config.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (...p: string[]) => fs.readFileSync(path.join(root, ...p), "utf8");
const exists = (...p: string[]) => fs.existsSync(path.join(root, ...p));
const ui = read("app", "routes", "web.film.tsx");
const view = read("app", "components", "film", "FilmRooms.tsx");

/** A page, as the loader offers it: an operator's (everything), a member's (no anime, no Lyric Video, no Caught on
 *  Cam), and each of them on a server whose pictures cannot move (no still rung). */
type Page = { name: string; heroes: FilmHero[]; still: boolean; lyric: boolean; cam: boolean };
const PAGES: Page[] = [true, false].flatMap((still) => [
  { name: `operator${still ? "" : ", pictures cannot move"}`, heroes: [...FILM_HEROES], still, lyric: true, cam: true },
  { name: `member${still ? "" : ", pictures cannot move"}`, heroes: FILM_HEROES.filter((h) => !h.shelf), still, lyric: false, cam: false },
]);
const built = (p: Page) => {
  const shelves = heroShelves(p.heroes, { still: p.still });
  return { shelves, rows: homeRows(shelves, p.heroes, { lyric: p.lyric, cam: p.cam }), rooms: filmRooms(shelves, { lyric: p.lyric, cam: p.cam }) };
};

test("every hero the old rows could open is behind exactly one door — and a room opens nothing the rows did not", () => {
  for (const p of PAGES) {
    const { rows, rooms } = built(p);
    const old = [...new Set(rows.flatMap((r) => r.tiles).flatMap((w) => w.heroes.map((h) => h.id)))];
    assert.ok(old.length > 0, p.name);
    for (const id of old) assert.equal(rooms.filter((r) => r.options.some((op) => op.heroId === id)).length, 1, `${p.name}: ${id}`);
    for (const id of old) assert.ok(roomOfHero(rooms, id), `${p.name}: ${id}`);
    const now = [...new Set(rooms.flatMap((r) => r.options.map((op) => op.heroId)))];
    assert.deepEqual([...now].sort(), [...old].sort(), p.name);
    // room keys are one each
    assert.equal(new Set(rooms.map((r) => r.key)).size, rooms.length, p.name);
  }
});

test("each pick of a room is a hero the page is offered, on the rung its old tile opened it on", () => {
  for (const p of PAGES) {
    const { rows, rooms } = built(p);
    const tiles = rows.flatMap((r) => r.tiles);
    for (const room of rooms) {
      for (const op of room.options) {
        const go = roomStart(room, op.key);
        assert.ok(go && "heroId" in go, `${p.name}: ${room.key}/${op.key}`);
        if (!go || !("heroId" in go)) continue;
        assert.equal(go.heroId, op.heroId);
        const hero = op.heroId === LYRIC_HERO.id ? LYRIC_HERO : p.heroes.find((h) => h.id === op.heroId);
        assert.ok(hero, `${p.name}: ${room.key}/${op.key} → ${op.heroId} is a hero of the page`);
        assert.equal(op.tmpl, hero!.tmpl);
        assert.ok(exists("public", "landing", `film-still-${op.media}.jpg`), `film-still-${op.media}.jpg`);
        // the old tile that opened this hero this way: a genre room's telling is the WAY tile of the same key
        const tile = room.kind === "genre" ? tiles.find((w) => w.key === op.key) : tiles.find((w) => w.heroes.some((h) => h.id === op.heroId));
        assert.ok(tile, `${p.name}: ${room.key}/${op.key} had a tile`);
        assert.ok(tile!.heroes.some((h) => h.id === op.heroId), `${p.name}: ${room.key}/${op.key} was on that tile`);
        assert.equal(go.rung, tile!.rung, `${p.name}: ${room.key}/${op.key} rung`);
      }
      if (room.kind !== "cam") assert.equal(roomStart(room, "no-such-pick"), null, `${p.name}: ${room.key} starts nothing it does not have`);
    }
  }
});

test("a genre room's tellings: Narrated Pictures (still) · Narrated Video (moving) · Acted Film — only those that exist", () => {
  const { rooms } = built(PAGES[0]);
  const genres = rooms.filter((r) => r.kind === "genre");
  assert.deepEqual(genres.map((r) => r.name).sort(), ["Action", "Comedy", "Drama", "Fantasy", "Horror", "Moral", "Mystery", "Romance", "Sci-Fi", "Thriller"]);
  const at = (room: string, key: string) => { const go = roomStart(roomOf(rooms, room)!, key); return go && "heroId" in go ? [go.heroId, go.rung] : null; };
  assert.deepEqual(at("horror", "still"), ["horror", "still"]);
  assert.deepEqual(at("horror", "told"), ["horror", "moving"]);
  assert.deepEqual(at("horror", "acted"), ["horrorfilm", undefined]);
  // (Drama is the `testmovie` template: its Story is `shortstory`, its Film `testmovie` — ids that never change)
  assert.deepEqual(at("drama", "still"), ["shortstory", "still"]);
  assert.deepEqual(at("drama", "told"), ["shortstory", "moving"]);
  assert.deepEqual(at("drama", "acted"), ["testmovie", undefined]);
  // (Action has only an acted film)
  assert.deepEqual(roomOf(rooms, "action")!.options.map((op) => op.key), ["acted"]);
  assert.deepEqual(at("action", "acted"), ["actionfilm", undefined]);
  for (const r of genres) {
    const told = FILM_HEROES.find((h) => h.card === r.name && h.told === "narrated" && !h.shelf);
    const acted = FILM_HEROES.find((h) => h.card === r.name && h.told === "acted");
    assert.deepEqual(r.options.map((op) => op.key), [...(told ? ["still", "told"] : []), ...(acted ? ["acted"] : [])], r.key);
    assert.deepEqual(r.options.map((op) => op.name), [...(told ? ["Narrated Pictures", "Narrated Video"] : []), ...(acted ? ["Acted Film"] : [])], r.key);
    for (const op of r.options) assert.equal(op.heroId, op.key === "acted" ? acted!.id : told!.id, `${r.key}/${op.key}`);
    // Narrated Video is the one a room opens with; where there is none, its first
    assert.equal(defaultOption(r)?.key, told ? "told" : "acted", r.key);
  }
  // a link's telling (?way=acted) is the one a room opens with, where the room has it
  assert.equal(defaultOption(roomOf(rooms, "comedy")!, "acted")?.key, "acted");
  assert.equal(defaultOption(roomOf(rooms, "comedy")!, "still")?.key, "still");
  assert.equal(defaultOption(roomOf(rooms, "action")!, "still")?.key, "acted");
});

test("where pictures cannot move there is no still rung in any room", () => {
  for (const p of PAGES.filter((x) => !x.still)) {
    const { rooms } = built(p);
    assert.ok(rooms.length > 0);
    for (const r of rooms) for (const op of r.options) { assert.notEqual(op.key, "still", `${p.name}: ${r.key}`); assert.notEqual(op.rung, "still", `${p.name}: ${r.key}`); }
    assert.deepEqual(roomOf(rooms, "horror")!.options.map((op) => [op.key, op.heroId, op.rung]), [["told", "horror", "moving"], ["acted", "horrorfilm", undefined]]);
  }
});

test("Anime, Kids and Music: the heroes the page is offered — and nothing an operator's for a member", () => {
  const op = built(PAGES[0]).rooms;
  const anime = FILM_HEROES.filter((h) => h.shelf === "anime");
  assert.deepEqual(roomOf(op, "anime")!.options.map((x) => x.heroId), anime.map((h) => h.id));
  assert.deepEqual(roomOf(op, "anime")!.options.map((x) => x.name), anime.map((h) => h.card));
  for (const x of roomOf(op, "anime")!.options) assert.equal(x.rung, undefined, x.heroId);
  assert.deepEqual(roomOf(op, "kids")!.options.map((x) => x.heroId), ["kidstv", "kidsmusicvideo"]);
  assert.deepEqual(roomOf(op, "music")!.options.map((x) => x.heroId), ["musicvideo", LYRIC_HERO.id]);
  assert.deepEqual(op.map((r) => r.key), [...ROOM_ORDER], "the doors stand in the mock-up's order");
  assert.deepEqual(op.filter((r) => r.only).map((r) => r.key), ["cam", "anime", "kids", "music"]);
  assert.deepEqual(op.filter((r) => r.dark).map((r) => r.key).sort(), [...DARK_ROOMS].sort());

  // a member: no Anime room (the page is offered no anime hero), no Lyric Video, no Caught on Cam — door or cameras
  const mem = built(PAGES[1]).rooms;
  assert.equal(roomOf(mem, "anime"), null);
  assert.equal(roomOf(mem, "cam"), null);
  assert.deepEqual(roomOf(mem, "music")!.options.map((x) => x.heroId), ["musicvideo"]);
  for (const r of mem) assert.deepEqual(r.cameras, [], r.key);
  assert.equal(mem.some((r) => r.options.some((x) => x.heroId === LYRIC_HERO.id || FILM_HEROES.find((h) => h.id === x.heroId)?.shelf === "anime")), false);
  assert.deepEqual(mem.map((r) => r.key), ROOM_ORDER.filter((k) => k !== "cam" && k !== "anime"));
  // a page offered nothing has no rooms at all
  assert.deepEqual(filmRooms(heroShelves([]), {}), []);
});

test("Caught on Cam: an operator's — each camera a link to its own builder, exactly as the old row's", () => {
  const { rooms } = built(PAGES[0]);
  const cam = roomOf(rooms, "cam")!;
  assert.equal(cam.kind, "cam");
  assert.deepEqual(cam.options, []);
  assert.deepEqual(cam.cameras.map((c) => c.href), CAUGHT_ON_CAM.cameras.map((c) => `/web/found-footage?camera=${c.key}`));
  for (const c of cam.cameras) {
    assert.deepEqual(roomStart(cam, c.key), { href: `/web/found-footage?camera=${c.key}` });
    assert.ok(exists("public", c.still.replace(/^\//, "")), c.still);
  }
  // …and they are what is "Only in Horror" — and in no other room
  assert.deepEqual(roomOf(rooms, CAM_SPECIALS_ROOM)!.cameras, cam.cameras);
  for (const r of rooms.filter((x) => x.key !== "cam" && x.key !== CAM_SPECIALS_ROOM)) assert.deepEqual(r.cameras, [], r.key);
  // (the page's links are the model's own: the room's card and the old row's door are the same address)
  assert.ok(ui.includes("href={`${FOUND_FOOTAGE_DOOR.href}?camera=${c.key}`}"), "the old row's door is still the page's");
  assert.ok(view.includes("href={c.href}"));
});

test("a link's way rings its door; a link's room is one the page offers", () => {
  const { rooms } = built(PAGES[0]);
  assert.equal(roomOfWay(rooms, "anime")?.key, "anime");
  assert.equal(roomOfWay(rooms, "kids")?.key, "kids");
  assert.equal(roomOfWay(rooms, "sung")?.key, "music");
  assert.equal(roomOfWay(rooms, "cam")?.key, "cam");
  for (const w of ["still", "told", "acted", null] as const) assert.equal(roomOfWay(rooms, w), null);
  assert.equal(roomOfWay(built(PAGES[1]).rooms, "cam"), null);
  assert.equal(roomOf(rooms, " Horror ")?.key, "horror");
  assert.equal(roomOf(rooms, "nope"), null);
  assert.equal(roomOf(rooms, null), null);
  assert.equal(roomOf(built(PAGES[1]).rooms, "cam"), null, "a member's ?room=cam opens the lobby");
});

test("stepping through a door reloads nothing: only ?room= changed", () => {
  const u = (s: string) => new URL(`https://x.test${s}`);
  assert.equal(roomStepOnly(u("/web/film"), u("/web/film?room=horror")), true);
  assert.equal(roomStepOnly(u("/web/film?room=horror"), u("/web/film")), true);
  assert.equal(roomStepOnly(u("/web/film?way=acted"), u("/web/film?room=drama&way=acted")), true);
  assert.equal(roomStepOnly(u("/web/film?room=horror"), u("/web/film?room=horror")), false, "the same address is an ordinary reload");
  assert.equal(roomStepOnly(u("/web/film"), u("/web/film?episode=abc")), false);
  assert.equal(roomStepOnly(u("/web/film?room=horror"), u("/web/film?room=drama&edit=abc")), false);
  assert.equal(roomStepOnly(u("/web/archive"), u("/web/film?room=horror")), false);
  assert.ok(ui.includes("!formMethod && roomStepOnly(currentUrl, nextUrl) ? false :"));
});

test("every room has a picture, a line and three starters — and every word of it is in all five languages", () => {
  const { rooms } = built(PAGES[0]);
  const dict = read("app", "lib", "ui-i18n-dict.ts").replace(/\r\n/g, "\n");
  const said = (w: string) => assert.equal(dict.split("\n  " + JSON.stringify(w) + ": ").length - 1, 5, w);
  for (const k of Object.keys(ROOM_LINES)) assert.ok(roomOf(rooms, k), `ROOM_LINES.${k} is a room`);
  for (const r of rooms) {
    assert.ok(r.line, r.key);
    assert.ok(r.media ? exists("public", "landing", `film-still-${r.media}.jpg`) : exists("public", (r.img || "").replace(/^\//, "")), `${r.key}'s picture`);
    said(r.line); said(r.pick);
    for (const op of r.options) { said(op.short); if (op.tag) said(op.tag); }
    for (const pick of r.kind === "cam" ? r.cameras.map((c) => c.key) : r.options.map((op) => op.key)) {
      const st = roomStarters(r, pick, 20421);
      assert.equal(st.length, 3, `${r.key}/${pick}`);
      assert.equal(new Set(st).size, 3, `${r.key}/${pick}`);
      if (r.kind !== "genre" && r.kind !== "anime") for (const s of st) said(s);
    }
  }
  for (const list of Object.values(ROOM_STARTERS)) for (const s of list) said(s);
  // the page's own new words
  for (const w of ["What are we making?", "Pick a room. Everything for it is inside.", "Movies", "What happens?", "How it's told", "Pick the drawing style", "Who's in it",
    "You pick the cast in the next step.", "Only in {room}", "nothing is spent yet", "Describe your movie in a sentence…", "Start", "Only on EasyMode", "Caught on Cam"]) {
    said(w);
    // (the heading of step 2 is the room's own `pick`, said through t(room.pick))
    if (w !== "How it's told" && w !== "Pick the drawing style") assert.ok(view.includes(`t(${JSON.stringify(w)}`), `the view says ${w} through t()`);
  }
  // PHASE ONE's words (2026-11-29): the view's, and the one the page says in the line above Start
  // (2026-11-30, THE CAST RULE — the owner: "Cast it from your avatars or we cast it for you … same for monsters": a
  //  place nobody is picked for is said as cast by us — never "We invent them", "We invent it", "a monster we invent")
  for (const w of ["≈ {n} tokens / second", "We cast it for you", "{name} — tap to change", "We cast it for you — tap to pick", "Swap {name}", "Pick who plays them", "in the film",
    "Cast it from your avatars, or we cast it for you.", "Or film it as found footage", "Looks caught on a real camera. Opens its own maker.",
    // (2026-11-30, the repair pass: the monster's row and its tray say "We pick one for you" under "Choose your
    //  monster" — the owner, of "We cast the monster for you" beside the monsters' names: "doesn't make sense")
    "Tap to change", "Done", "The monster", "We pick one for you", "Choose your monster", "It never speaks — the story is about it.", "That starts your script over — tap it again to go ahead.", "free while we finish films"]) {
    said(w);
    assert.ok(view.includes(`t(${JSON.stringify(w)}`), `the view says ${w} through t()`);
  }
  assert.ok(!view.includes('t("We cast the monster for you")') && !dict.includes('"We cast the monster for you"'), "the phrase he threw out is gone from the view and the dictionary");
  for (const w of ["We invent them", "We invent it", "let the story invent", "we invent"]) assert.ok(!view.includes(w), `the view never says "${w}"`);
  // (2026-11-30, that evening — the owner: "'We cast the monster for you' doesn't make sense": the line above Start says
  //  a monster nobody picked as "vs. a monster we pick")
  for (const w of ["a cast we pick for you", "vs. {name}", "vs. a monster we pick"]) { said(w); assert.ok(ui.includes(`t(${JSON.stringify(w)}`), `the page says ${w} through t()`); }
  assert.ok(!ui.includes("vs. a monster we cast for you") && !dict.includes("vs. a monster we cast for you"));
  for (const d of ["es", "fr", "de", "zh", "ur"]) assert.ok(dict.includes(`const ${d}: Record<string, string> = {`), d);
  // "Only in {room}" keeps its placeholder in every language
  const only = dict.split("\n").filter((l) => l.startsWith('  "Only in {room}": '));
  assert.equal(only.length, 5);
  for (const l of only) assert.equal(l.split("{room}").length - 1, 2, l);
});

test("the page: the lobby is the home, FILM_HUBS=off is the old rows — and Start is a tile's own way into the builder", () => {
  // the switch is the server's, read in the loader
  assert.ok(ui.includes('filmHubs: (process.env.FILM_HUBS || "").trim().toLowerCase() !== "off",'));
  assert.ok(ui.includes("const hubs = d.filmHubs;"));
  // the old home is all still there, shown when the switch is off
  assert.ok(ui.includes("{!entered && !hubs && (\n      <div className={`fs-head${anim === \"in\" ? \" throw\" : \"\"}`}>".replace(/\n/g, ui.includes("\r\n") ? "\r\n" : "\n")));
  assert.ok(ui.includes("{!entered && !hubs && (\n          <div className={`fs-shelves${anim === \"in\" ? \" throw\" : \"\"}`}>".replace(/\n/g, ui.includes("\r\n") ? "\r\n" : "\n")));
  assert.ok(ui.includes("{rows.map((row) => ("));
  assert.ok(ui.includes("const openTile = (w: HomeTile) => { setRingRow(null); enterFormat(tileHero(w), w.rung); };"));
  assert.ok(ui.includes("<form className=\"fs-ask\" onSubmit={(e) => { e.preventDefault(); startIdea(); }}>"));
  // the lobby and the room stand where the rows stood
  assert.ok(ui.includes("{!entered && hubs && (room ? ("));
  assert.ok(ui.includes("<FilmLobby rooms={rooms} ring={ringDoor}"));
  assert.ok(ui.includes("const rooms = hubs ? filmRooms(shelves, { lyric: d.lyricVideo, cam: d.foundFootage }) : [];"), "the rooms are the page's own shelves, an operator's things an operator's");
  // START: the hero and the rung the pick stands for, through enterFormat — the idea is the page's own `topic`
  assert.ok(ui.includes("const go = room ? roomStart(room, roomPick) : null;"));
  assert.ok(ui.includes("enterFormat(go.heroId, go.rung);"));
  assert.ok(ui.includes("topic={topic} ideaMax={IDEA_MAX} onTopic={setTopic}"));
  assert.ok(ui.includes('if ("href" in go) { handOffIdea(); navigate(go.href); return; }'));
  assert.ok(ui.includes("window.sessionStorage.setItem(IDEA_HANDOFF_KEY, packHandoff(idea, Date.now()))"));
  // the room is in the address, and opened in place
  assert.ok(ui.includes("navigate({ search: `?room=${r.key}` }, { preventScrollReset: true });"));
  assert.ok(ui.includes('const urlRoom = searchParams.get("room");'));
  // nothing is asked of the server from the lobby or a room (the guide box's reading is the old home's)
  assert.ok(ui.includes("if (hubs || entered || idea.length < 12"));
  // the existing links are still read
  assert.ok(ui.includes('openWay: wayParamOf(new URL(request.url).searchParams.get("way")),'));
  assert.ok(ui.includes('searchParams.get("episode")') && ui.includes('searchParams.get("edit")'));
});

test("the view: light whatever the app's switch says, dark for a room that runs dark; a preview of the cast, never a picker", () => {
  const css = view.slice(view.indexOf("export const FILM_ROOMS_CSS"));
  // the mock-up's palette, its own
  for (const c of ["--fr-page:#F3F0E4", "--fr-card:#FBF8EE", "--fr-line:#E4DFCF", "--fr-ink:#14201A", "--fr-green:#0C7A46", "--fr-mint:#EAF6EF", "--fr-gold:#F3D98C", "--fr-goldink:#7A5A12"]) assert.ok(css.includes(c), c);
  const dark = css.slice(css.indexOf(".fr.is-dark{"), css.indexOf("}", css.indexOf(".fr.is-dark{")));
  for (const c of ["--fr-page:#0A1C13", "--fr-card:#102A1D", "--fr-ink:#F0EBDD", "--fr-gold:#E7C879"]) assert.ok(dark.includes(c), c);
  assert.ok(view.includes('${room.dark ? " is-dark" : ""}'));
  // every rule is the view's own (.fr …): it restyles nothing of the builder, and no theme of the app reaches in
  for (const line of css.split("\n").filter((l) => /^[.\[a-z]/.test(l.trim()) && l.includes("{"))) {
    assert.ok(/^(\.fr[ .{]|\[dir="rtl"\] \.fr |@media|@keyframes|from\{)/.test(line.trim()), line.slice(0, 80));
  }
  assert.ok(!css.includes("fs-theater") && !css.includes("data-theme"));
  // tap targets, focus rings, less motion
  assert.ok(css.includes(".fr a:focus-visible,.fr button:focus-visible,.fr textarea:focus-visible{outline:3px solid var(--fr-accent);"));
  for (const sel of [".fr .fr-back{", ".fr .fr-starters button{", ".fr .fr-rung{", ".fr .fr-sty{"]) assert.ok(/min-height:44px/.test(css.slice(css.indexOf(sel), css.indexOf("}", css.indexOf(sel)))), sel);
  assert.ok(css.includes(".fr .fr-start{") && /min-height:56px/.test(css));
  assert.ok(css.includes("@media(prefers-reduced-motion:reduce){.fr,.fr *{animation:none !important;transition:none !important;}}"));
  assert.ok(view.includes('window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;'), "the figures stand still for a viewer who asked for less motion");
  // WHO'S IN IT is a look, not a picker: figures and a line — no button, no input (in every room that is not PHASE ONE
  // of its builder — Horror's is, and its cast row is the picker: the tests below)
  const cast = view.slice(view.indexOf('<div className="fr-cast">'), view.indexOf('<p className="fr-note">'));
  // (2026-11-30: the steps are named — a phase-one room puts them in another order — and the cast step is still this one choice)
  assert.ok(view.includes("const castStep = !cams && phase1 && casting ? (") && view.includes(") : !cams && cast.length ? ("));
  assert.ok(cast.includes("<RoomFigure") && !/<button|<input|onClick/.test(cast));
  assert.ok(ui.includes('d.roster.filter((r) => r.kind === "person" && !r.custom && !!r.card?.spin).slice(0, 3)'), "the stock cast's own turning figures");
  // it draws and reports taps: no fetch, no form, no submit — nothing is made or spent from here
  assert.ok(!/fetch\(|useFetcher|<form|<Form|\.submit\(/.test(view));
});

/* ---- PHASE ONE (2026-11-29) — the owner, on his phone, of Horror's room and then its builder: "if we make the initial
 * lander phase 1 (preselects some shit) before entering the next phase it handles half the work through one page then the
 * rest on the other … Make characters swappable on the first lander on horror"; "there needs to be estimated token cost per
 * second under those cards"; "going from horror's dark phase one to light phase two is odd, both should be dark"; "The 'only
 * in horror' is slightly confusing also". Horror is the pilot: one flag, and nothing of what a film is made from or charged
 * changes. ---- */
const count = (hay: string, needle: string) => hay.split(needle).length - 1;

test("PHASE ONE is Horror's room only — a flag of the room, one line to give another room", () => {
  assert.deepEqual([...PHASE1_ROOMS], ["horror"]);
  for (const p of PAGES) {
    const { rooms } = built(p);
    assert.deepEqual(rooms.filter((r) => r.phase1).map((r) => r.key), ["horror"], p.name);
    for (const r of rooms.filter((x) => x.key !== "horror")) assert.equal("phase1" in r, false, `${p.name}: ${r.key}`);
    // the hero a phase-one room's pick stands for — and none for any other room, or for a pick that is not the room's
    const horror = roomOf(rooms, "horror")!;
    for (const op of horror.options) assert.equal(phaseHero(horror, op.key), op.heroId);
    assert.equal(phaseHero(horror, "nope"), null);
    assert.equal(phaseHero(horror, null), null);
    for (const r of rooms.filter((x) => !x.phase1)) for (const op of r.options) assert.equal(phaseHero(r, op.key), null, `${p.name}: ${r.key}`);
    assert.equal(phaseHero(null, "acted"), null);
  }
  assert.equal(phaseHero(roomOf(built(PAGES[0]).rooms, "horror")!, "acted"), "horrorfilm");
  assert.equal(phaseHero(roomOf(built(PAGES[0]).rooms, "horror")!, "told"), "horror");
  // the flag gates the model, the view and the page: a room without it is drawn and started exactly as it was
  assert.ok(read("app", "lib", "film-rooms.ts").includes("...(PHASE1_ROOMS.includes(key) ? { phase1: true } : {}),"));
  assert.ok(view.includes("const phase1 = !!room.phase1;"));
  assert.ok(view.includes("{!cams && !phase1 && room.cameras.length ? (") && view.includes("{!cams && phase1 && room.cameras.length ? ("));
  assert.ok(view.includes("{phase1 && rates?.[p.key] ? ") && view.includes("{phase1 && summary ? "));
  assert.ok(ui.includes("const roomRates = room?.phase1 ? ") && ui.includes("const roomPicked = room?.phase1 ? "));
  assert.ok(ui.includes("(room?.phase1 ? room.options.find((op) => op.key === pick)?.heroId ?? null : null)") === false, "the rule is the model's, not copied into the page");
});

test("PHASE ONE: a telling's tokens a second are the page's own price function — the same inputs, the same number", () => {
  const { rooms } = built(PAGES[0]);
  const horror = roomOf(rooms, "horror")!;
  // the builder's opening lengths (switchHero): six told scenes, the Horror film's four shots — and Horror's own narrator
  // keeps the usual pace (web.film.tsx → NARRATOR_PACE names only the slow creature voices)
  const TOLD = 6, ACTED = 4;
  /** the Length card's expression (web.film.tsx → lenTokens), written out */
  const lenTokens = (way: "acted" | "narrated", still: boolean, n: number, charge: (k: number) => number, per?: number) =>
    (charge(n) > 0 ? charge(n) : tokensFor(priceWay(way, still), secondsFor(way, n, per)));
  const shown: Record<string, number> = {};
  for (const op of horror.options) {
    const told = !op.acted;
    const o = { acted: op.acted, still: told && op.rung === "still", shots: told ? TOLD : ACTED };
    const r = tellingRate(o, estimateFilmTokens)!;
    assert.ok(r, op.key);
    const way = op.acted ? "acted" : "narrated";
    assert.equal(r.tokens, lenTokens(way, o.still, o.shots, estimateFilmTokens), `${op.key}: the Length card's figure`);
    assert.equal(r.seconds, secondsFor(way, o.shots));
    assert.equal(r.perSecond, Math.round((r.tokens / r.seconds) * 10) / 10);
    assert.equal(r.free, estimateFilmTokens(o.shots) === 0);
    // asked twice, it says the same
    assert.deepEqual(tellingRate(o, estimateFilmTokens), r);
    shown[op.key] = r.perSecond;
  }
  // …and the three figures Horror's cards show today (films are free while they are finished: the estimate, said beside "free")
  if (estimateFilmTokens(1) === 0) assert.deepEqual(shown, { still: 1.1, told: 2.5, acted: 5 });
  // THE DAY A PRICE IS SET it is that price and nothing else: whatever the one function charges, over the film's seconds
  const priced = (n: number) => 15 + 40 * n;
  for (const o of [{ acted: true, shots: 4 }, { acted: false, still: true, shots: 6 }, { acted: false, still: false, shots: 6, per: 14 }]) {
    const r = tellingRate(o, priced)!;
    assert.equal(r.tokens, priced(o.shots));
    assert.equal(r.tokens, lenTokens(o.acted ? "acted" : "narrated", !!o.still, o.shots, priced, o.per));
    assert.equal(r.free, false);
    assert.equal(r.perSecond, Math.round((priced(o.shots) / secondsFor(o.acted ? "acted" : "narrated", o.shots, o.acted ? undefined : o.per)) * 10) / 10);
  }
  // a slow narrator's pace is the telling's own: the seconds are longer, so a second comes to less — never invented
  assert.equal(tellingRate({ acted: false, shots: 6, per: 14 }, () => 0)!.seconds, secondsFor("narrated", 6, 14));
  // nothing to say → nothing said
  assert.equal(tellingRate({ acted: true, shots: 0 }, () => 0), null);
  // THE PAGE: the one function that quotes and charges, the builder's own opening length and narrator, the telling's rung
  const rate = ui.slice(ui.indexOf("const roomRateOf = "), ui.indexOf("const roomRates = "));
  assert.ok(rate.includes("}, estimateFilmTokens);"));
  assert.ok(rate.includes("shots: tells ? d.narratedScenes.def : (nt?.defaultScenes || 6),"), "the length switchHero opens that telling with");
  assert.ok(ui.includes("openNarrated ? d.narratedScenes.def : (nt?.defaultScenes || 6)"));
  assert.ok(rate.includes("still: tells && (!d.storyMotion || op.rung === \"still\"),") && ui.includes("const lenStill = narrated && (!d.storyMotion || pictures === \"still\");"));
  assert.ok(rate.includes("per: tells ? NARRATOR_PACE[(d.defaultNarrator as Record<string, string>)[op.tmpl] || \"English_Trustworth_Man\"] : undefined,"));
  assert.ok(ui.includes("const lenTokens = (n: number) => (cost > 0 ? estimateFilmTokens(n) : tokensFor(priceWay(lenWay, lenStill), lenSecs(n)));"));
  // no number is written in the view or the page: the card prints what it is handed
  assert.ok(view.includes('{t("≈ {n} tokens / second", { n: String(rates[p.key]) })}'));
  assert.ok(ui.includes("rates={roomRates.length ? Object.fromEntries(roomRates.map((x) => [x.key, x.rate!.perSecond])) : null} ratesFree={roomRates.some((x) => x.rate!.free)}"));
  // free today is said in the page's own words for it, once, under the cards
  assert.ok(view.includes('{t("free while we finish films")}'));
});

test("PHASE ONE: a dark room's builder is dark for that visit — and the member's own theme again when it is left", () => {
  const { rooms } = built(PAGES[0]);
  for (const theme of ["light", "dark"] as const) {
    assert.equal(builderLook(roomOf(rooms, "horror"), theme), "dark");
    for (const r of rooms.filter((x) => !x.dark)) assert.equal(builderLook(r, theme), theme, r.key);
    assert.equal(builderLook(null, theme), theme);
    assert.equal(builderLook(undefined, theme), theme);
  }
  // the page: Start remembers the room; the look is asked of the rule only INSIDE the builder; leaving drops the room
  assert.ok(ui.includes("const [fromRoom, setFromRoom] = useState<string | null>(null);"));
  assert.ok(ui.includes("setFromRoom(room ? room.key : null);"));
  assert.ok(ui.includes("useEffect(() => { if (!entered && anim !== \"in\") setFromRoom(null); }, [entered]);"));
  // (2026-11-30: …and while a HOUSE is open — a phase-one room that runs dark, drawn as the whole page — the look is the
  //  dark too, by the same switch: tests/film-room-house.test.ts. Everywhere else outside a builder it is the theme.)
  assert.equal(count(ui, "const look = entered ? builderLook(roomOf(rooms, fromRoom), theme) : house ? \"dark\" : theme;"), 1);
  // …and it is the Movie Maker's existing dark, mounted the one way it always was — nothing restyled, no new sheet
  assert.equal(count(ui, "<div className={`fs-wrap${look === \"dark\" ? \" fs-theater\" : \"\"}`} data-theme={look}>"), 1);
  assert.equal(count(ui, "{look === \"dark\" && <style dangerouslySetInnerHTML={{ __html: THEATER_SHELL_CSS + FS_THEATER }} />}"), 1);
  assert.equal(count(ui, "const theme = useTheme();"), 1, "the member's theme is still only read");
  assert.ok(!/setTheme|themeCookie|document\.cookie/.test(ui.slice(ui.indexOf("export default function FilmStudio()"))), "the app's switch is never touched");
  // the room and the lobby are framed by the member's theme, as they were
  assert.ok(ui.includes("framed={(theme === \"dark\") !== !!room.dark}") && ui.includes("<FilmLobby rooms={rooms} ring={ringDoor} framed={theme === \"dark\"}"));
});

test("PHASE ONE: the cast picked in the room IS the builder's cast state — one state, the Cast step's own rules and taps", () => {
  // a slot takes a face: the one in it steps out; a face already in another slot changes places; an open slot is the next place
  assert.deepEqual(swapPick([], 0, "mei", 2), ["mei"]);
  assert.deepEqual(swapPick(["mei"], 1, "omar", 2), ["mei", "omar"]);
  assert.deepEqual(swapPick(["mei", "omar"], 0, "ava", 2), ["ava", "omar"]);
  assert.deepEqual(swapPick(["mei", "omar"], 0, "omar", 2), ["omar", "mei"]);
  assert.deepEqual(swapPick(["mei", "omar"], 1, "omar", 2), ["mei", "omar"]);
  assert.deepEqual(swapPick(["mei"], 1, "mei", 2), ["mei"], "never one face twice");
  assert.deepEqual(swapPick(["mei", "omar"], 2, "ava", 2), ["mei", "omar"], "never more than the telling has places for");
  assert.deepEqual(swapPick(["mei", "omar", "ava"], 0, "zoe", 2), ["zoe", "omar"]);
  assert.deepEqual(swapPick(["mei", "omar"], 2, "ava", 3), ["mei", "omar", "ava"]);
  assert.deepEqual(swapPick(["mei"], 0, "", 2), ["mei"]);

  // THE BUILDER IS KEPT ON THE ROOM'S HERO (its own switchHero) — never over a script or a storyboard on the page
  const sync = ui.slice(ui.indexOf("  const syncRoom = (r: Room | null, pick: string | null) => {"), ui.indexOf("  const pickRoom = "));
  assert.ok(sync.includes("const id = phaseHero(r, pick);"));
  assert.ok(sync.includes("if (!id || id === heroId || pageHasWork || !heroes.some((h) => h.id === id)) return;"));
  assert.ok(sync.includes("switchHero(id);"));
  assert.ok(ui.includes("const pageHasWork = !!treatment || !!seeds;"));
  assert.ok(ui.includes("setRingDoor(null); setRoomKey(r.key); setRoomPick(firstPick(r));") && ui.includes("syncRoom(r, firstPick(r));"));
  assert.ok(ui.includes("const pickRoom = (key: string) => { setRoomPick(key); syncRoom(room, key); };") && ui.includes("pick={roomPick} onPick={pickRoom}"));
  assert.ok(ui.includes("if (entered || anim === \"in\" || d.openEpisode || d.openStory) return;"), "an episode or a story opened by the address is not switched under");
  // the room's cast is offered only while the builder IS that hero
  assert.ok(ui.includes("const roomSynced = !!room && !!roomHero && roomHero === heroId && !lyricOn && isStoryboard && !castDrawn;"));
  // WHAT THE ROOM SHOWS is the Cast step's state, by the Cast step's rules for the telling: its places, its roster, its monster row
  const casting = ui.slice(ui.indexOf("  const roomCasting: RoomCasting | null = roomSynced ? {"), ui.indexOf("  } : null;", ui.indexOf("  const roomCasting: RoomCasting | null = roomSynced ? {")));
  assert.ok(casting.includes("stars: Array.from({ length: maxPick }, (_, k) => (pickedStars[k] ? roomFace(pickedStars[k]) : null)),"));
  assert.ok(casting.includes("roster: starRoster.map(roomFace),"));
  assert.ok(casting.includes("monster: monsterOn ? { picked: pickedMonster ? roomFace(pickedMonster) : null, roster: monsterRoster.map(roomFace) } : null,"));
  assert.ok(casting.includes("armed: wipeArm.startsWith(\"cast:\") ? wipeArm.slice(5) : null,"));
  // (…the builder's own: three places told, two acted; Horror's stars are its people; its monster has a row of its own)
  assert.ok(ui.includes("const maxPick = narrated ? 3 : 2;"));
  assert.ok(ui.includes('const starRoster = monsterOn ? rosterFor(template).filter((r) => r.kind !== "monster") : rosterFor(template);'));
  assert.ok(ui.includes('const monsterOn = isStoryboard && template === "horror";'));
  // WHAT A TAP DOES is the Cast step's own: the same state setters, behind the same "tap again" (orArm) and its keys
  const taps = ui.slice(ui.indexOf("  const roomStar = (slot: number, id: string | null) => {"), ui.indexOf("  const roomCasting: RoomCasting | null"));
  assert.ok(taps.includes("if (out) { orArm(`cast:${out}`, true, () => toggleStoryPick(out)); return; }"));
  assert.ok(taps.includes("if (id) orArm(`cast:${id}`, true, () => setStoryPick(swapPick(pickedStars.map((r) => r.id), slot, id, maxPick)));"));
  assert.ok(taps.includes("if (id) { orArm(`cast:monster:${id}`, true, () => pickMonster(id)); return; }"));
  assert.ok(taps.includes("orArm(\"cast:monster:\", !!storyMonster, () => { if (storyMonster) pickMonster(storyMonster); });"));
  // ONE cast state on the page: the room keeps none of its own (the view holds only which slot's tray is open)
  assert.equal(count(ui, "const [storyPick, setStoryPick] = useState<string[]>([]);"), 1);
  assert.equal(count(ui, "const [storyMonster, setStoryMonster] = useState<string | null>(null);"), 1);
  assert.ok(!/useState/.test(ui.slice(ui.indexOf("  const pageHasWork = "), ui.indexOf("  const roomRateOf = "))));
  assert.equal(count(view, "useState"), 2, "imported, and the open tray");
  assert.ok(view.includes("const [open, setOpen] = useState<number | \"monster\" | null>(null);"));
  // …so what is SENT is what it always was: the Cast step's picks, in the builder's own hidden fields
  assert.ok(ui.includes("{isStoryboard && pickedCast.length > 0 && <input type=\"hidden\" name=\"filmCast\" value={filmCastJson} />}"));
  assert.ok(ui.includes("{isStoryboard && storyGenders.length > 0 && <input type=\"hidden\" name=\"filmCastGenders\" value={JSON.stringify(storyGenders)} />}"));
  assert.ok(ui.includes("const pickedCast = pickedMonster ? [...pickedStars, pickedMonster] : pickedStars;"));
  // START: the builder already is the room's hero, so enterFormat switches nothing (key === heroId) — the cast stays; and
  // the two cards decided in the room stand ticked and closed, each still a tap from being changed
  const start = ui.slice(ui.indexOf("  const startRoom = () => {"), ui.indexOf("  const pickStarter = "));
  // (2026-11-30: …and Length and Shape with them — they are picked in the room too: tests/film-room-phase1.test.ts)
  assert.ok(start.includes("if (roomSynced && go.heroId === heroId) { setStoryCard(null); setStoryDone((sd) => ({ ...sd, genre: true, cast: true, length: true, shape: true })); }"));
  assert.ok(start.indexOf("setStoryDone(") < start.indexOf("enterFormat(go.heroId, go.rung);"));
  assert.ok(ui.includes("window.setTimeout(() => { if (key !== heroId) switchHero(key); if (rung) setPictures(rung); setEntered(true); setAnim(\"\"); setZoomKey(null); }, reduce ? 0 : 400);"));
  // (the step cards themselves are untouched: a ticked card is the builder's own `done`, and it opens on a tap as ever)
  assert.ok(ui.includes("className={`mm-card${storyCard === \"genre\" ? \" on\" : \"\"}${storyDone.genre ? \" done\" : \"\"}`} aria-expanded={storyCard === \"genre\"} onClick={() => tapStory(\"genre\")}>"));
  assert.ok(ui.includes("${storyDone.cast ? \" done\" : \"\"}${castNudge && castLit ? \" is-new\" : \"\"}`} onClick={() => tapStory(\"cast\")}>"));
  // the line above Start reads the same state back
  assert.ok(ui.includes("{ stars: pickedStars.map((r) => r.name.toUpperCase()), ...(roomCasting.monster ? { monster: pickedMonster ? pickedMonster.name.toUpperCase() : null } : {}) },"));
  assert.ok(ui.includes("{ open: t(\"a cast we pick for you\"), vs: (name) => t(\"vs. {name}\", { name }), vsOpen: t(\"vs. a monster we pick\"), bothOpen: t(\"we pick the cast and the monster\") },"));
  assert.ok(ui.includes("casting={roomCasting} summary={roomSummary} t={t} />"));
});

test("PHASE ONE, the view: slots that swap, the story's own cast first, found footage after Start — phone-first", () => {
  const pick = view.slice(view.indexOf("function RoomCastPick("), view.indexOf("export function FilmRoom("));
  // a slot each: a button; the one in it turning where they have a kit, their portrait where they have none
  assert.ok(pick.includes("{stars.map((c, i) => (") && pick.includes('<button type="button" key={i} data-slot={i} className={`fr-fig fr-slot'));
  assert.ok(pick.includes("{c.spin ? <RoomFigure spin={c.spin} name={c.name} at={(i * 20) % c.spin.n} /> : <img src={c.img} alt={c.name} decoding=\"async\" onError={hide} />}"));
  // "We cast it for you" is what an empty slot says — and the FIRST thing its tray offers; the cast after it
  // (the tray is its own piece, RoomCastTray — the one tray a room's row and a house's hall both open)
  assert.ok(pick.includes('<b>{t("We cast it for you")}</b>'));
  assert.ok(pick.includes("<RoomCastTray casting={casting} open={open} onClose={() => setOpen(null)} t={t} />"));
  assert.ok(pick.includes("export function RoomCastTray({ casting, open, onClose, t }: { casting: RoomCasting; open: number | \"monster\" | null; onClose: () => void; t: T }) {"));
  const tray = pick.slice(pick.indexOf('<div className="fr-tray" role="group"'), pick.indexOf('{open === "monster" && monster ? ('));
  assert.ok(tray.indexOf('label: t("We cast it for you"), tap: () => casting.onStar(at, null)') > 0 && tray.indexOf('label: t("We cast it for you")') < tray.indexOf("{roster.map((f) => {"));
  assert.ok(tray.includes("tap: () => casting.onStar(at, f.id) });"));
  // the monster's own row, only where the page says the film has one — "We pick one for you" first, under the tray's
  // own question, "Choose your monster" (what the monster IS in the film is the small line under it)
  assert.ok(pick.includes("{monster ? (") && pick.includes('<b>{monster.picked ? monster.picked.name : t("We pick one for you")}</b>'));
  assert.ok(pick.includes('label: t("We pick one for you"), tap: () => casting.onMonster(null) })'));
  assert.ok(pick.includes('<div className="fr-tray-h"><b>{t("Choose your monster")}<small>{t("It never speaks — the story is about it.")}</small></b>'));
  // a tap that would start a script over says so, the page's own words
  assert.equal(count(pick, 't("That starts your script over — tap it again to go ahead.")'), 2);
  // it reports taps and keeps nothing of the cast
  assert.ok(!/fetch\(|useFetcher|<form|<Form|\.submit\(|localStorage|sessionStorage/.test(pick));
  // THE LINE ABOVE START, and "nothing is spent yet" kept
  const room = view.slice(view.indexOf("export function FilmRoom("), view.indexOf("export const FILM_ROOMS_CSS"));
  assert.ok(room.indexOf('{phase1 && summary ? <p className="fr-sum" id="fr-sum">{summary}</p> : null}') > 0);
  assert.ok(room.indexOf('<p className="fr-sum"') < room.indexOf('className="fr-start"'));
  assert.ok(room.includes('<small>{t("nothing is spent yet")}</small></button>'));
  // FOUND FOOTAGE: named for what it is, after Start, and never in a phase-one room under "Only in …"
  assert.ok(room.indexOf('{t("Or film it as found footage")}') > room.indexOf('className="fr-start"'));
  assert.ok(room.indexOf('{t("Looks caught on a real camera. Opens its own maker.")}') > room.indexOf('{t("Or film it as found footage")}'));
  assert.ok(room.indexOf('t("Only in {room}"') < room.indexOf('className="fr-start"'));
  assert.equal(count(room, "{camCards()}"), 2);
  assert.equal(count(view, "href={c.href}"), 1, "the cameras' links are the model's own, drawn once — an operator's, as they were");
  // PHONE-FIRST: tap targets, focus rings (the view's one rule for every button and link), less motion
  const css = view.slice(view.indexOf("export const FILM_ROOMS_CSS"));
  for (const sel of [".fr .fr-slot{", ".fr .fr-face{", ".fr .fr-tray-x{"]) assert.ok(/min-height:44px/.test(css.slice(css.indexOf(sel), css.indexOf("}", css.indexOf(sel)))), sel);
  assert.ok(/min-height:64px/.test(css.slice(css.indexOf(".fr .fr-mon{"), css.indexOf("}", css.indexOf(".fr .fr-mon{")))));
  assert.ok(css.includes(".fr .fr-slots{grid-template-columns:repeat(var(--n,3),minmax(0,1fr));}"));
  assert.ok(css.includes(".fr.fr-room>section.fr-alt{margin-top:22px;padding-top:16px;border-top:1px dashed var(--fr-line);}"));
});
