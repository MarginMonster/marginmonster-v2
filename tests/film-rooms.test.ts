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
import { CAM_SPECIALS_ROOM, DARK_ROOMS, ROOM_LINES, ROOM_ORDER, ROOM_STARTERS, defaultOption, filmRooms, roomOf, roomOfHero, roomOfWay, roomStart, roomStarters, roomStepOnly } from "../app/lib/film-rooms.ts";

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
  // WHO'S IN IT is a look, not a picker: figures and a line — no button, no input
  const cast = view.slice(view.indexOf('<div className="fr-cast">'), view.indexOf('<p className="fr-note">'));
  assert.ok(cast.includes("<RoomFigure") && !/<button|<input|onClick/.test(cast));
  assert.ok(ui.includes('d.roster.filter((r) => r.kind === "person" && !r.custom && !!r.card?.spin).slice(0, 3)'), "the stock cast's own turning figures");
  // it draws and reports taps: no fetch, no form, no submit — nothing is made or spent from here
  assert.ok(!/fetch\(|useFetcher|<form|<Form|\.submit\(/.test(view));
});
