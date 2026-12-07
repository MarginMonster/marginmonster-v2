/* THE GENRE HOUSES — the table, the switch, the stamp (app/lib/film-houses.ts).
 *
 * The owner, 2026-12-06: "We need interactive hubs similar to horror for all of the themes and unique to the themes with
 * a 'special' similar to caught on film section in horror".
 * What these tests hold it to: nine houses, each a row of data on Horror's own house — its own photographed place (on
 * disk, Horror's size and format), its own light and moment, its own special (always something the app really makes,
 * and nothing that hands words over a set premise) — offered to an OPERATOR only, behind FILM_GENRE_HOUSES; a member's
 * rooms are exactly what they were; every word is said in all five languages. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FILM_HEROES, heroShelves } from "../app/lib/film-heroes.ts";
import { filmRooms, isHouse, shelfFilms } from "../app/lib/film-rooms.ts";
import { setToday } from "../app/lib/film-genres.ts";
import { GENRE_HOUSES, genreHouseKeys, houseUp, sceneOf, sceneWords } from "../app/lib/film-houses.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (...p: string[]) => fs.readFileSync(path.join(root, ...p), "utf8").replace(/\r\n/g, "\n");
const dict = read("app", "lib", "ui-i18n-dict.ts");
const KEYS = Object.keys(GENRE_HOUSES);
const roomsOf = (o: { member?: boolean } = {}) => {
  const heroes = o.member ? FILM_HEROES.filter((h) => !h.shelf) : [...FILM_HEROES];
  return filmRooms(heroShelves(heroes, { still: true }), { lyric: !o.member, cam: !o.member });
};

test("nine houses — the genre rooms, and none of the format rooms (Horror is Horror's own)", () => {
  // (+ Anime, Kids and Music — the owner, 2026-12-07: "Anime, needs a hub", "Kids cartoons and music also need hubs")
  assert.deepEqual(KEYS, ["drama", "comedy", "thriller", "romance", "fantasy", "scifi", "action", "mystery", "moral", "anime", "kids", "music"]);
  const made = roomsOf().map((r) => r.key);
  for (const k of KEYS) {
    assert.ok(made.includes(k), `${k} is a room the page makes`);
    assert.equal(GENRE_HOUSES[k].key, k);
  }
  for (const k of ["horror", "cam"]) assert.ok(!KEYS.includes(k), `${k} is not a genre house`);
});

test("the switch: an operator's only — off, a member, or a list that names them", () => {
  assert.deepEqual(genreHouseKeys("off", true), []);
  assert.deepEqual(genreHouseKeys(" OFF ", true), []);
  for (const env of [undefined, "", "on", "drama", "drama,comedy"]) assert.deepEqual(genreHouseKeys(env, false), [], `a member: ${String(env)}`);
  assert.deepEqual(genreHouseKeys(undefined, true), KEYS, "on unless it says off: every row");
  assert.deepEqual(genreHouseKeys("on", true), KEYS);
  assert.deepEqual(genreHouseKeys("drama,comedy", true), ["drama", "comedy"]);
  assert.deepEqual(genreHouseKeys(" Comedy , drama ", true), ["drama", "comedy"], "in the table's order, whatever the list's");
  assert.deepEqual(genreHouseKeys("horror,drama,kids,cam", true), ["drama", "kids"], "only rows of the table are ever named");
});

test("the stamp: only the named genre rooms become houses — and with nothing named the rooms are exactly what they were", () => {
  for (const o of [{}, { member: true }]) {
    const before = JSON.stringify(roomsOf(o));
    const rooms = roomsOf(o);
    houseUp(rooms, []);
    assert.equal(JSON.stringify(rooms), before, "nothing named: not a byte changes");
  }
  const rooms = roomsOf();
  const plain = rooms.map((r) => JSON.stringify(r));
  houseUp(rooms, ["drama", "horror", "anime", "kids", "music", "cam", "nope"]);
  const drama = rooms.find((r) => r.key === "drama")!;
  assert.ok(drama.phase1 && drama.dark && drama.house, "drama is phase one, dark and a house");
  assert.equal(isHouse(drama), true);
  assert.deepEqual(drama.cameras, [], "a genre house has no cameras of its own: its special is its left door");
  // (Anime, Kids and Music are houses now too — 2026-12-07; Horror is its own, Caught on Cam never one)
  for (const k of ["anime", "kids", "music"]) assert.ok(isHouse(rooms.find((r) => r.key === k)), `${k} is a house`);
  rooms.forEach((r, i) => { if (!["drama", "anime", "kids", "music"].includes(r.key)) assert.equal(JSON.stringify(r), plain[i], `${r.key} untouched`); });
  // (named is not enough: a room that is phase one and dark but not stamped is not a house)
  assert.equal(isHouse({ key: "drama", phase1: true, dark: true }), false);
  assert.equal(isHouse({ key: "drama", phase1: true, house: true }), false);
  assert.equal(isHouse({ key: "drama", phase1: true, dark: true, house: true }), true);
  // every house, stamped
  const all = roomsOf();
  houseUp(all, KEYS);
  assert.deepEqual(all.filter((r) => isHouse(r)).map((r) => r.key).sort(), ["horror", ...KEYS].sort());
  // a member's page: nothing stamped (the loader hands a member no keys)
  const mine = roomsOf({ member: true });
  houseUp(mine, genreHouseKeys(undefined, false));
  assert.deepEqual(mine.filter((r) => isHouse(r)).map((r) => r.key), ["horror"]);
});

test("their shelves: the same rows, sorted to the houses the page draws — and to no other room", () => {
  const row = (id: string, tmpl: string) => ({ id, title: `TEST · Fake ${id}`, tmpl, video: `/renders/${id}.mp4`, poster: null, told: "told" as const });
  const rows = [row("a", "horror"), row("b", "testmovie"), row("c", "comedy"), row("d", "mystery")];
  assert.deepEqual(Object.keys(shelfFilms(rows)), ["horror"], "as it was, with no house named");
  const shelf = shelfFilms(rows, 6, ["drama", "comedy"]);
  assert.deepEqual(Object.keys(shelf).sort(), ["comedy", "drama", "horror"]);
  assert.deepEqual(shelf.drama.map((f) => f.id), ["b"], "Drama's template is testmovie");
});

test("each house's own light: one heavy word, its colours, its flicker and its moment — never more often than Horror's", () => {
  const rooms = roomsOf();
  const hex = /^#[0-9A-F]{6}$/i;
  for (const k of KEYS) {
    const s = GENRE_HOUSES[k];
    const room = rooms.find((r) => r.key === k)!;
    // (Music's room is "Music Video" — two words, looked at in the hall at a phone's width, 2026-12-07)
    if (k !== "music") assert.ok(!/\s/.test(room.name), `${k}: the name is one word (${room.name})`);
    assert.ok(hex.test(s.glow), `${k} glow`);
    for (const c of typeof s.leak === "string" ? [s.leak] : s.leak) assert.ok(hex.test(c), `${k} leak`);
    assert.ok(s.dip.length > 0 && s.dip.every(([v, ms]) => v >= 0 && v <= 1 && ms > 0 && ms <= 1000), `${k} dip`);
    assert.ok(s.moment.every[0] >= 25 && s.moment.every[1] >= s.moment.every[0], `${k}: a moment every 25 s at the most`);
    assert.ok(s.moment.ms > 0 && s.moment.ms <= 2500, `${k}: a moment is a moment`);
    for (const [v, ms] of s.moment.dip || []) assert.ok(v >= 0 && v <= 1 && ms > 0 && ms <= 1000, `${k} moment dip`);
  }
  // the glows go round the colour wheel: no two houses share one
  assert.equal(new Set(KEYS.map((k) => GENRE_HOUSES[k].glow.toLowerCase())).size, KEYS.length);
});

test("the plates: every house's photograph is on disk, Horror's size and format (1600 × 1986 JPEG, under 400 KB)", () => {
  const sizeOf = (buf: Buffer): [number, number] | null => {
    for (let i = 2; i < buf.length - 9;) {
      if (buf[i] !== 0xff) return null;
      const m = buf[i + 1];
      if (m >= 0xc0 && m <= 0xc3) return [buf.readUInt16BE(i + 7), buf.readUInt16BE(i + 5)];
      i += 2 + buf.readUInt16BE(i + 2);
    }
    return null;
  };
  for (const k of ["horror", ...KEYS]) {
    const still = k === "horror" ? "/film-rooms/horror-hall.jpg" : GENRE_HOUSES[k].set.still;
    assert.equal(still, `/film-rooms/${k}-hall.jpg`);
    const buf = fs.readFileSync(path.join(root, "public", still));
    assert.equal(buf[0], 0xff); assert.equal(buf[1], 0xd8);
    assert.deepEqual(sizeOf(buf), [1600, 1986], `${k}: 1600 × 1986`);
    assert.ok(buf.length < 400_000, `${k}: ${buf.length} bytes`);
  }
  for (const k of KEYS) {
    const loop = GENRE_HOUSES[k].set.loop;
    // (a loop is made only after his yes on the still: until then none is asked for — the photograph alone is the hall)
    if (!loop) continue;
    const file = path.join(root, "public", loop);
    assert.ok(fs.existsSync(file), loop);
    assert.ok(fs.statSync(file).size < 400_000, loop);
  }
});

test("the specials: always something the app really makes — and never a set premise talked over", () => {
  const admin = roomsOf();
  const cams = new Map<string, string>();
  for (const k of KEYS) {
    const sp = GENRE_HOUSES[k].special!;
    assert.ok(sp && sp.items.length > 0, `${k} has a special`);
    // (nothing is said to be ready until a real film has been made through it and watched — today, none)
    assert.equal(sp.ready, false, `${k}: not ready until made through the app`);
    for (const it of sp.items) {
      const pic = it.still.split("?")[0];
      assert.ok(fs.existsSync(path.join(root, "public", pic)), `${k}/${it.key}: ${pic}`);
      if (it.clip) assert.ok(fs.existsSync(path.join(root, "public", it.clip)), `${k}/${it.key}: ${it.clip}`);
      assert.ok(!/ff-cam-house|ff-way-|ff-cam-phone|ff-cam-camcorder/.test(it.still), `${k}/${it.key}: no horror art behind another genre's idea`);
      const g = it.go;
      if (g.kind === "link") {
        const cam = /^\/web\/found-footage\?camera=(house|bodycam|phone|camcorder|bare)(?:&|$)/.exec(g.href);
        assert.ok(cam || g.href.startsWith("/web/channels?kind=show"), `${k}: ${g.href}`);
        if (cam) cams.set(cam[1], k);
        // (a set premise — the body cam's vetted traffic stop — is never replaced by handed-over words)
        if (g.href.includes("scare=")) assert.equal(g.handoff, false, `${k}: ${g.href}`);
        assert.ok(!/idea=|prompt=|topic=/.test(g.href), "words never ride in the address");
      }
      if (g.kind === "walk") {
        const r = admin.find((x) => x.key === g.room);
        assert.ok(r && r.options.some((op) => op.key === g.pick), `${k}: ${g.room}/${g.pick} is an operator's room and pick`);
      }
      if (g.kind === "box" && k === "fantasy") assert.ok(setToday(it.idea), `"${it.idea}" is set today`);
    }
  }
  // (the owner's specials of 2026-12-07: real-looking clips on every camera — the body cam stays Thriller's alone)
  assert.equal(cams.get("bodycam"), "thriller");
  for (const c of ["house", "phone", "camcorder", "bare"]) assert.ok(cams.has(c), c);
  assert.equal(GENRE_HOUSES.thriller.special!.items[0].go.kind, "link");
  // his words, each a door: knights and the dungeon in Fantasy, the alien world in Sci-fi, thirst traps in Romance, a stage
  // play in Drama, a comedy show in Comedy, karma in Moral, blasts and storms in Action
  const has = (k: string, re: RegExp) => GENRE_HOUSES[k].special!.items.some((i) => re.test(i.name));
  assert.ok(has("fantasy", /knights/i) && has("fantasy", /^Dungeon explorer/) && has("fantasy", /Jousting/));
  assert.ok(has("scifi", /^Alien world explorer/) && has("scifi", /robot/i));
  assert.ok(has("romance", /^Thirst trap/) && /nothing explicit/.test(GENRE_HOUSES.romance.special!.note || ""));
  assert.ok(GENRE_HOUSES.drama.special!.items.every((i) => /Shakespearean verse/.test(i.idea || "")));
  assert.ok(has("comedy", /^Stand-up/) && has("moral", /karma|thief|queue/i) && has("action", /explosion/) && has("action", /tornado/));
  assert.ok(/nobody gets hurt/.test(GENRE_HOUSES.action.special!.note || ""), "fiction, nobody hurt — (an AI-made mark on real-looking clips is the owner's call: only the body cam carries one today)");
  assert.ok(!GENRE_HOUSES.action.special!.items.some((i) => i.go.kind === "walk"), "the anime duel left Action");
  // the specials switched off: the scene keeps everything but its door
  assert.equal(sceneOf("drama", false)!.special, null);
  assert.equal(sceneOf("drama", true), GENRE_HOUSES.drama);
  assert.equal(sceneOf("horror", true), undefined);
});

test("every word a house says is in the dictionary in all five languages — and a door's line stands on a phone's sign", () => {
  const said = (w: string) => assert.equal(dict.split("\n  " + JSON.stringify(w) + ": ").length - 1, 5, w);
  for (const k of KEYS) for (const w of sceneWords(GENRE_HOUSES[k])) said(w);
  const parts = read("app", "components", "film", "GenreHouseParts.tsx");
  const own = [...new Set([...parts.matchAll(/\bt\("((?:[^"\\]|\\.)+)"/g)].map((m) => JSON.parse(`"${m[1]}"`) as string))];
  assert.ok(own.length >= 8, `the pieces' own words: ${own.length}`);
  for (const w of own) said(w);
  // (a door's one line, in every language, short enough for two lines of the sign at a phone's foot of the hall)
  for (const k of KEYS) {
    const line = GENRE_HOUSES[k].special!.line;
    assert.ok(line.length <= 64, `${k}: ${line}`);
    for (const l of dict.split("\n").filter((x) => x.startsWith(`  ${JSON.stringify(line)}: `))) {
      const v = JSON.parse(l.slice(l.indexOf(": ") + 2).replace(/,\s*$/, "")) as string;
      assert.ok(v.length <= 75, `${k}: ${v}`);
    }
  }
});

test("pure, and only stock people: the table imports nothing of the server's and names none of the owner's own characters", () => {
  const lib = read("app", "lib", "film-houses.ts").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
  assert.ok(!/\.server|fetch\(|sessionStorage|localStorage|document\./.test(lib));
  // (his own characters are never in a picture or a test of ours — spelled here backwards, so this file names none either)
  const his = ["leinad", "evnag", "nitsud", "nolyaw", "nnyladam", "ahtnamas"].map((w) => [...w].reverse().join(""));
  for (const f of [["app", "lib", "film-houses.ts"], ["app", "components", "film", "GenreHouseParts.tsx"], ["app", "components", "film", "genre-house-css.ts"], ["tests", "genre-house-page.test.ts"]]) {
    const src = read(...f).toLowerCase();
    for (const n of his) assert.ok(!src.includes(n), `${f.join("/")} names none of his characters`);
  }
});
