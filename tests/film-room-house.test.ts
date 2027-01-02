/* THE HOUSE — Horror's hub (app/components/film/HorrorHouse.tsx; app/lib/film-rooms.ts → HOUSE_ROOMS, the foot of it).
 *
 * The owner, 2026-11-30, of mock-up B ("The House"): "I like this one, it just needs further polished and built from."
 *   - THE CAST RULE: "Cast it from your avatars or we cast it for you … same for monsters" — a place nobody is picked
 *     for is cast by us, in words; never "we invent …".
 *   - the monster in the back is one of the cast's own monsters, and cycles through them while none is picked
 *   - "add the slider for length"; films come alive on hover; the hall is the picker
 * What these tests hold it to: a house is ONLY a room that is phase one AND dark AND named; it is the room's own state
 * on the room's own handlers (nothing is copied, nothing new is submitted); the whole page goes dark by the page's one
 * existing switch and comes back on every way out; each thing the phase-one room had is there once; the shelf of films
 * costs no query; and every other room is drawn by the plain FilmRoom, as it was.
 *
 * That evening, of the hall drawn in CSS: "try a realism one, this one is pretty cartoony … the floating texts around
 * the room kinda look a little booty, found footage thing doesn't make sense or understandable to customer, 'howl? We
 * cast the monster for you' doesn't make sense. Seriously make this BANG BANG BANG BANG."
 *   - THE HALL IS A PHOTOGRAPH (HOUSE_SETS): one plate, scaled to cover, everything in it a percent of the plate
 *   - no tag floats in it; the left door says "Caught on camera" and what that is; the monster's sign is an
 *     invitation ("Choose your monster" / "from the cast, or we’ll make you one") or its name — never a name with a question mark
 *   - the entrance: black, three hard strobes (in the third it is mid-lunge), the bulb, the name, the cast one-two
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import * as flowLib from "../app/lib/film-flow.ts";
import * as energyLib from "../app/lib/length-energy.ts";
import * as spinLib from "../app/lib/spin-frames.ts";
import * as roomsLib from "../app/lib/film-rooms.ts";
import { FILM_HEROES, heroShelves } from "../app/lib/film-heroes.ts";
import {
  DARK_ROOMS, HOUSE_HEADS, HOUSE_ROOMS, HOUSE_SETS, MONSTER_BEAT_MS, PHASE1_ROOMS, ROOM_SHAPES, castSaid, filmRooms, isHouse, monsterAt, roomKeyOfTmpl, roomOf, roomSamples, shelfFilms,
} from "../app/lib/film-rooms.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (...p: string[]) => fs.readFileSync(path.join(root, ...p), "utf8").replace(/\r\n/g, "\n");
const ui = read("app", "routes", "web.film.tsx");
const view = read("app", "components", "film", "HorrorHouse.tsx");
const dict = read("app", "lib", "ui-i18n-dict.ts");
const count = (hay: string, needle: string) => hay.split(needle).length - 1;
const css = view.slice(view.indexOf("export const FILM_HOUSE_CSS"));
const code = view.slice(view.indexOf("export function FilmHouse("), view.indexOf("export const FILM_HOUSE_CSS"));
const roomsOf = (o: { still?: boolean; member?: boolean } = {}) => {
  const heroes = o.member ? FILM_HEROES.filter((h) => !h.shelf) : [...FILM_HEROES];
  return filmRooms(heroShelves(heroes, { still: o.still !== false }), { lyric: !o.member, cam: !o.member });
};

test("a house is a room that is phase one AND dark AND named — today Horror, and no other", () => {
  assert.deepEqual([...HOUSE_ROOMS], ["horror"]);
  for (const k of HOUSE_ROOMS) { assert.ok(PHASE1_ROOMS.includes(k), `${k} is phase one`); assert.ok(DARK_ROOMS.includes(k), `${k} runs dark`); assert.ok(HOUSE_HEADS[k], `${k} has its heading`); }
  for (const o of [{}, { member: true }, { still: false }, { member: true, still: false }]) {
    const rooms = roomsOf(o);
    assert.deepEqual(rooms.filter((r) => isHouse(r)).map((r) => r.key), ["horror"]);
    // the thirteen others (an operator's page) are never one — Caught on Cam runs dark and still is not
    for (const r of rooms.filter((x) => x.key !== "horror")) assert.equal(isHouse(r), false, r.key);
  }
  assert.equal(roomsOf().length, roomsLib.CAM_TUCKED ? 13 : 14);
  assert.equal(isHouse(null), false);
  assert.equal(isHouse(undefined), false);
  // named is not enough: it has to BE phase one and dark
  assert.equal(isHouse({ key: "horror", phase1: true }), false);
  assert.equal(isHouse({ key: "horror", dark: true }), false);
  assert.equal(isHouse({ key: "drama", phase1: true, dark: true }), false);
  assert.equal(isHouse({ key: "horror", phase1: true, dark: true }), true);
});

test("THE CAST RULE, read back: the people, then \"vs.\" the monster — and a place nobody picked is cast by us, never invented", () => {
  // (the monster nobody picked is "a monster we pick" since that evening — the owner: "'We cast the monster for you'
  //  doesn't make sense")
  const words = { open: "a cast we pick for you", vs: (name: string) => `vs. ${name}`, vsOpen: "vs. a monster we pick" };
  assert.equal(castSaid({ stars: ["TUNDE", "VALENTINA"], monster: "HOWL" }, words), "TUNDE & VALENTINA vs. HOWL");
  assert.equal(castSaid({ stars: ["TUNDE", "VALENTINA"], monster: null }, words), "TUNDE & VALENTINA vs. a monster we pick");
  assert.equal(castSaid({ stars: ["TUNDE"], monster: null }, words), "TUNDE vs. a monster we pick");
  assert.equal(castSaid({ stars: [], monster: "HOWL" }, words), "a cast we pick for you vs. HOWL");
  assert.equal(castSaid({ stars: [], monster: null }, words), "a cast we pick for you vs. a monster we pick");
  assert.equal(castSaid({ stars: ["MEI", "OMAR", "RAJ"], monster: null }, words), "MEI & OMAR & RAJ vs. a monster we pick");
  // a film with no monster row says nothing of one
  assert.equal(castSaid({ stars: ["MEI"] }, words), "MEI");
  assert.equal(castSaid({ stars: [] }, words), "a cast we pick for you");
  assert.equal(castSaid({ stars: ["", "  "], monster: "  " }, words), "a cast we pick for you vs. a monster we pick");
  // NOBODY PICKED AT ALL (what a first visit is): where the page has the words for it, it is said ONCE — not as two
  // halves glued with a "vs." — and only then; a film with no monster row, or with anybody picked, is said as above
  const both = { ...words, bothOpen: "we pick the cast and the monster" };
  assert.equal(castSaid({ stars: [], monster: null }, both), "we pick the cast and the monster");
  assert.equal(castSaid({ stars: ["", " "], monster: " " }, both), "we pick the cast and the monster");
  assert.equal(castSaid({ stars: [], monster: "HOWL" }, both), "a cast we pick for you vs. HOWL");
  assert.equal(castSaid({ stars: ["TUNDE"], monster: null }, both), "TUNDE vs. a monster we pick");
  assert.equal(castSaid({ stars: [] }, both), "a cast we pick for you");

  // the page reads its own cast state back through it — the names as billing, the words through t()
  const sum = ui.slice(ui.indexOf("  const roomSummary = room && roomPicked ? ["), ui.indexOf("  ].join(\" · \") : \"\";", ui.indexOf("  const roomSummary = ")));
  assert.ok(sum.includes("...(roomCasting ? [castSaid("));
  // (2026-12-01: the people named are the ones STANDING IN THE HALL, in the hall's order — hallFaces: the picks, and in a
  //  house the ones we cast into its lit places; while all of them are ours it says so — "we cast TUNDE & VALENTINA for you")
  assert.ok(sum.includes("{ stars: hallFaces.map((r) => r.name.toUpperCase()), ...(roomCasting.monster ? { monster: pickedMonster ? pickedMonster.name.toUpperCase() : null } : {}), ours: hallOn && !pickedStars.length && hallFaces.length > 0 },"));
  assert.ok(sum.includes("{ open: t(\"a cast we pick for you\"), vs: (name) => t(\"vs. {name}\", { name }), vsOpen: t(\"vs. a monster we pick\"), bothOpen: t(\"we pick the cast and the monster\"), ours: (names) => t(\"we cast {names} for you\", { names }) },"));
  assert.ok(!/invent/.test(sum), "the line above Start never says invent");
  // …and the engine's side is untouched: an unfilled place is still simply not in the cast that is sent
  assert.ok(ui.includes("const pickedCast = pickedMonster ? [...pickedStars, pickedMonster] : pickedStars;"));
  assert.ok(ui.includes("{isStoryboard && pickedCast.length > 0 && <input type=\"hidden\" name=\"filmCast\" value={filmCastJson} />}"));

  // THE WORDS, in all five languages — and the house never says the old ones
  const said = (w: string) => assert.equal(dict.split("\n  " + JSON.stringify(w) + ": ").length - 1, 5, w);
  for (const w of ["Cast it from your avatars, or we cast it for you.", "We cast it for you", "Recommended — tap to change", "a cast we pick for you", "vs. {name}",
    "vs. a monster we pick", "The studio", "Make a horror film", "Your films", "Nothing here yet. Make the first one.", "1 film", "{n} films", "Back to the studio",
    // (that evening: the hall's signs, in a customer's words)
    "Caught on camera", "Make it look like real phone or security video", "Pick a camera", "Your horror films", "Make your first one", "Choose your monster", "from the cast, or we’ll make you one", "Tap to change", "Pick a monster",
    // (the repair pass: the monster's TRAY in the same words, nobody picked at all said once, and the row's "vs")
    "We pick one for you", "we pick the cast and the monster", "vs"]) said(w);
  // …and the door's line is short enough, in every language, to stand whole on a phone's sign (two lines of it)
  for (const l of dict.split("\n").filter((x) => x.startsWith('  "Make it look like real phone or security video": '))) assert.ok(l.length <= 110, l);
  for (const l of dict.split("\n").filter((x) => x.startsWith('  "vs. {name}": '))) assert.equal(l.split("{name}").length - 1, 2, l);
  for (const l of dict.split("\n").filter((x) => x.startsWith('  "{n} films": '))) assert.equal(l.split("{n}").length - 1, 2, l);
  // every word the house says goes through t(), and is one the dictionary has in all five
  const keys = [...new Set([...code.matchAll(/\bt\("((?:[^"\\]|\\.)+)"/g)].map((m) => JSON.parse(`"${m[1]}"`) as string))];
  assert.ok(keys.length >= 25, `the house's words: ${keys.length}`);
  for (const k of keys) said(k);
  // (…and the shelf's name is the set's own, said through t() too)
  assert.ok(code.includes("{t(set.shelf)}"));
  for (const s of Object.values(HOUSE_SETS)) said(s.shelf);
  for (const w of ["We invent", "we invent", "invent them", "invent it", "Or film it as found footage"]) assert.ok(!code.includes(w), `the house never says "${w}"`);
  // THE WORDS HE THREW OUT: "found footage" and "N cameras" on the left door, the monster's name with a question mark,
  // "We cast the monster for you" beside a name — none is said by the house any more (nor the dead ones kept in the dictionary)
  for (const w of ['t("Found footage")', 't("Caught on Cam")', 't("{n} cameras"', "We cast the monster for you", "vs. a monster we cast for you", "}?`", "Looks caught on a real camera"]) assert.ok(!code.includes(w), `the house never says ${w}`);
  assert.ok(!dict.includes('"{n} cameras"') && !dict.includes("vs. a monster we cast for you"));
  // (…nor by the TRAY the hall's far door opens — the room's own, FilmRooms.tsx: it asks what the door asks, and its
  //  first tile is the other half of that sentence. The phrase is gone from the app and from the dictionary.)
  const roomsView = read("app", "components", "film", "FilmRooms.tsx");
  assert.ok(!roomsView.slice(roomsView.indexOf("function RoomCastPick(")).replace(/\{\/\*[\s\S]*?\*\/\}|\/\*[\s\S]*?\*\//g, "").includes("We cast the monster for you"));
  assert.ok(!dict.includes('"We cast the monster for you"'));
  assert.ok(code.includes('<span className="fh-vs" aria-hidden="true">{t("vs")}</span>'), "the row's \"vs\" is a word of ours: through t()");
  // RAISED ON PURPOSE (owner 2026-12-08, the Horror hall v2 — an operator's, behind HORROR_HALL_V2: the hall asks what the
  // studio's row asks, "Pick a monster"); old value: {pickedMonster ? pickedMonster.name : monsterRow ? t("Choose your monster") : t("The monster")}
  // (without v2 the expression is the old one, word for word — tests/horror-hall-v2.test.ts draws both)
  assert.ok(code.includes('{hv && monsterRow && !pickedMonster ? t("Pick a monster") : pickedMonster ? pickedMonster.name : monsterRow ? t("Choose your monster") : t("The monster")}'));
  assert.ok(code.includes('{monsterRow ? <small>{pickedMonster ? t("Tap to change") : t("from the cast, or we’ll make you one")}</small> : null}'));
  assert.ok(code.includes('<b>{pickedMonster ? pickedMonster.name : v2 ? t("Pick an anomaly") : t("Pick a monster")}</b>'), "the studio's cast row: its name, or that we pick (v2's Horror says \"anomaly\")");
  // (2026-12-01: the door's words are a hotspot's now — its marker is a thing of its own, `fh-dot`, not a lamp in the title)
  assert.ok(code.includes('<span className="fh-sign-t">{t("Caught on camera")}</span>') && code.includes('<small>{t("Make it look like real phone or security video")}</small>'));
  assert.ok(code.includes('<small>{films.length ? (films.length === 1 ? t("1 film") : t("{n} films", { n: films.length })) : t("Make your first one")}</small>'));
  // (2026-12-01: …and while the people in the hall are ones WE cast — the revolving pair — it says that, and how to change it)
  assert.ok(code.includes('{casting ? (figures.some((f) => f.ours) ? t("Recommended — tap to change") : t("Cast it from your avatars, or we cast it for you.")) : t("You pick the cast in the next step.")}'), "the rule sits with the cast");
});

test("the monster in the far doorway: every monster of the cast, one a beat, round and round", () => {
  assert.equal(monsterAt(0, 0), -1);
  assert.equal(monsterAt(0, 7), -1);
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((t) => monsterAt(3, t)), [0, 1, 2, 0, 1, 2]);
  assert.deepEqual([0, 1, 2].map((t) => monsterAt(1, t)), [0, 0, 0]);
  assert.equal(monsterAt(4, -1), 3);
  assert.equal(monsterAt(2.9, 3), 1);
  assert.ok(MONSTER_BEAT_MS >= 4000 && MONSTER_BEAT_MS <= 5000, "a hard cut every four to five seconds");
  // the page hands the house EVERY monster its roster has — stock and the member's own — and the picked one is the
  // Cast step's own state (storyMonster), through the room's own casting
  assert.ok(ui.includes('monsters={d.roster.filter((r) => r.kind === "monster").map(roomFace)} films={d.roomFilms[room.key] || []}'));
  assert.ok(code.includes("const pickedMonster = monsterRow?.picked ?? null;"));
  assert.ok(code.includes("const cycling = !pickedMonster && monsters.length > 1 && !calm;"));
  assert.ok(code.includes("const shownAt = pickedMonster ? -1 : monsterAt(monsters.length, calm ? 0 : beat);"), "less motion: the first monster, and it stays");
  assert.ok(code.includes("}, MONSTER_BEAT_MS);") && code.includes("if (document.hidden) return;"));
  // a tap on the far door is the monster's own tray — the room's tray, the page's handlers
  assert.ok(code.includes('onClick={() => openTray("monster", "hall")}'));
  assert.ok(code.includes("<RoomCastTray casting={casting} open={tray.slot} onClose={() => setTray(null)} t={t} />"));
});

test("\"Your films\": the shelf is sorted out of the story films the page already read — no query of its own", () => {
  // the room a template's films are made in is the key filmRooms gives that room
  for (const o of [{}, { member: true }]) for (const r of roomsOf(o).filter((x) => x.kind === "genre")) for (const op of r.options) assert.equal(roomKeyOfTmpl(op.tmpl), r.key, `${r.key}/${op.key}`);
  assert.equal(roomKeyOfTmpl("horror"), "horror");
  assert.equal(roomKeyOfTmpl("musicvideo"), null);
  assert.equal(roomKeyOfTmpl(""), null);
  assert.equal(roomKeyOfTmpl(null), null);
  const row = (id: string, tmpl: string | null, o: Record<string, unknown> = {}) => ({ id, title: `Film ${id}`, tmpl, video: `/renders/${id}.mp4`, poster: null, told: "acted" as const, ...o });
  const rows = [row("a", "horror"), row("b", "testmovie"), row("c", "horror", { told: "still" as const, poster: "/renders/c.jpg" }), row("d", "horror", { video: "" }), row("a", "horror"), row("e", null),
    ...["f", "g", "h", "i", "j", "k"].map((id) => row(id, "horror", { told: "told" as const }))];
  const shelf = shelfFilms(rows);
  assert.deepEqual(Object.keys(shelf), ["horror"], "only a room that is a house has a shelf");
  assert.deepEqual(shelf.horror.map((f) => f.id), ["a", "c", "f", "g", "h", "i"], "newest first as the rows come, six at most, nobody twice, no film without its video");
  assert.deepEqual(shelf.horror[1], { id: "c", title: "Film c", video: "/renders/c.mp4", poster: "/renders/c.jpg", told: "still" });
  assert.deepEqual(shelfFilms(rows, 2).horror.map((f) => f.id), ["a", "c"]);
  assert.deepEqual(shelfFilms([]), {});
  assert.deepEqual(shelfFilms([row("b", "testmovie")]), {});
  // THE LOADER: off `storyFilms` (the rows "Next episode" already reads) — nothing is asked of the database for it
  const load = ui.slice(ui.indexOf("  const roomFilms = shelfFilms(storyFilms.map((r) => {"), ui.indexOf("  return json({", ui.indexOf("  const roomFilms = shelfFilms(")));
  assert.ok(load.length > 0 && !/await|db\./.test(load), "no query, nothing awaited");
  assert.ok(load.includes("const hero = storyHeroOf(r.metaJson);") && load.includes("poster: posterOf(r.metaJson)"));
  assert.equal(count(ui, "    roomFilms,"), 1);
  // a tape is a link to the film in the Archive, by the Archive's own address for a piece
  assert.ok(code.includes("href={`/web/archive?open=${encodeURIComponent(f.id)}`}"));
  assert.ok(read("app", "routes", "web.archive.tsx").includes('const openId = searchParams.get("open");'));
  assert.ok(code.includes('{t("Nothing here yet. Make the first one.")}'));
});

test("the page: the house is the WHOLE page, dark by the page's one switch — and the room's own state on the room's own handlers", () => {
  assert.equal(count(ui, "const house = !entered && hubs && isHouse(room);"), 1);
  assert.equal(count(ui, "const look = entered ? (v2Builder ? theme : builderLook(roomOf(rooms, fromRoom), theme)) : house && !studioV2On ? \"dark\" : theme;"), 1);
  // …the Movie Maker's own dark, mounted the one way it always was; the house's sheet only while a house is open
  assert.equal(count(ui, "<div className={`fs-wrap${look === \"dark\" ? \" fs-theater\" : \"\"}`} data-theme={look}>"), 1);
  assert.equal(count(ui, "{look === \"dark\" && <style dangerouslySetInnerHTML={{ __html: THEATER_SHELL_CSS + FS_THEATER }} />}"), 1);
  assert.equal(count(ui, "{house && <style dangerouslySetInnerHTML={{ __html: FILM_HOUSE_CSS }} />}"), 1);
  assert.equal(count(ui, "const theme = useTheme();"), 1, "the member's theme is still only read");
  // EVERY WAY OUT is the page's own: the lobby (no room), a builder (entered), another page (the route's sheets leave)
  assert.ok(ui.includes("const leaveRoom = () => { setRoomKey(null); navigate({ search: \"\" }, { preventScrollReset: true }); };"));
  // THE HOUSE OR THE ROOM — one of them, on the same props; every other room is the plain FilmRoom, as it was
  const sw = ui.slice(ui.indexOf("        {!entered && hubs && (room ? (house && mvTypes && mvAsk ? ("), ui.indexOf("          <FilmLobby rooms={rooms}"));
  assert.ok(sw.length > 0);
  assert.equal(count(sw, "<FilmHouse key={room.key} room={room}"), 1);
  assert.equal(count(sw, "<FilmRoom key={room.key} room={room} framed={(theme === \"dark\") !== !!room.dark}"), 1);
  for (const same of ["topic={topic} ideaMax={IDEA_MAX} onTopic={setTopic}", "pick={roomPick} onPick={pickRoom} starters={roomStarters(room, roomPick, d.day)} cast={roomCast} stillOf={stillOf}",
    "rates={roomRates.length ? Object.fromEntries(roomRates.map((x) => [x.key, x.rate!.perSecond])) : null} ratesFree={roomRates.some((x) => x.rate!.free)}",
    "total={roomTotalSaid} surprise={roomCasting ? { armed: wipeArm === \"room:surprise\", onTap: surpriseRoom } : null}",
    "casting={roomCasting || musicCasting} summary={roomSummary} t={t} />"]) assert.equal(count(sw, same), 2, same);
  // (2027-01-01: a music video's Back is its first screen — which type? — and that screen's Back is the lobby)
  assert.equal(count(sw, "onBack={leaveRoom} onStart={startRoom} onCamera={handOffIdea}"), 1);
  assert.equal(count(sw, "onBack={mvTypes ? askMvType : leaveRoom} onStart={startRoom} onCamera={handOffIdea}"), 1);
  // (12-31: a music video's length and shape are the builder's own — mvSeconds, mvAspect — on the same slider card: the house is handed those in the Music room, the room's everywhere else)
  assert.equal(count(sw, "samples={roomSamples(room)} length={roomLength}"), 1);
  assert.equal(count(sw, "samples={roomSamples(room)} length={songRoom ? null : mvLength || roomLength}"), 1);
  assert.equal(count(sw, "shape={roomShape}"), 1);
  assert.equal(count(sw, "shape={mvShape || roomShape}"), 1);
  // the entrance plays when a house is walked into, not when its room is come back to from its builder
  assert.ok(ui.includes("useEffect(() => { if (!roomKey) houseSeen.current = null; else if (house) houseSeen.current = roomKey; }, [roomKey, house]);"));
  assert.ok(sw.includes("arrive={houseSeen.current !== room.key}"));
  // ONE cast state, one length, one shape on the page — the house adds none (it keeps only what is on show)
  assert.equal(count(ui, "const [storyPick, setStoryPick] = useState<string[]>([]);"), 1);
  assert.equal(count(ui, "const [storyMonster, setStoryMonster] = useState<string | null>(null);"), 1);
  assert.equal(count(ui, "const [scenes, setScenes] = useState("), 1);
  assert.ok(!/fetch\(|useFetcher|<form|<Form|\.submit\(|localStorage|sessionStorage|document\.cookie/.test(view), "the house makes, sends and keeps nothing");
});

test("the view: films play only while looked at, the entrance is one class, and less motion means none", () => {
  // every film-like thing is one piece: muted, inline, nothing fetched until it first plays, no poster of the video's own
  const clip = view.slice(view.indexOf("function HouseClip("), view.indexOf("/** ONE OF THE CAST, STANDING IN THE HALL"));
  assert.ok(clip.includes('<video ref={ref} className="fh-clip" src={src} muted loop playsInline preload="none" tabIndex={-1} aria-hidden="true" disablePictureInPicture'));
  assert.ok(clip.includes("if (!live || calm || rests) { v.pause(); return; }") && clip.includes("return () => { window.clearTimeout(id); v.pause(); };") && clip.includes("CLIP_STAGGER_MS"));
  assert.ok(!/autoPlay|poster=\{/.test(clip.replace("{poster ? <img", "")), "never autoplay, never a poster on the video");
  assert.equal(count(code, "<video"), 0, "the house itself draws no video: its two kinds are pieces of their own");
  // …the other kind is THE PLATE's loop (HallPlate): the hall IS the photograph, and the same frame as a silent loop
  // lies over it — the photograph is its poster, only its metadata is asked for up front, it is hidden if it is not
  // there, stopped while the tab is hidden, and under less motion it is not even drawn
  const plate = view.slice(view.indexOf("function HallPlate("), view.indexOf("/** A film-like thing"));
  assert.equal(count(view, "<video"), 2, "a clip, and the plate's loop — no third");
  assert.ok(plate.includes('<img className="fh-set-pic" src={still} alt="" decoding="async" draggable={false} />'));
  assert.ok(plate.includes('<video ref={ref} className="fh-set-vid" src={loop} poster={still} muted loop playsInline preload="metadata" tabIndex={-1} aria-hidden="true" disablePictureInPicture'));
  // (…nor asked for before the BROWSER has said it wants motion — `ready`: the server's page is the photograph alone,
  //  so under "reduce motion" the film is never fetched — and stopped while the hall is scrolled off the screen)
  assert.ok(plate.includes("{loop && ready && !calm ? (") && plate.includes("if (!v || calm) return;") && plate.includes("if (document.hidden || asleep) { v.pause(); return; }"));
  assert.ok(plate.includes("const [ready, setReady] = useState(false);") && plate.includes("useEffect(() => { if (!prefersLess()) setReady(true); }, []);"));
  assert.ok(code.includes("const io = new IntersectionObserver((seen) => setHallSeen(!!seen[seen.length - 1]?.isIntersecting));") && read("app", "components", "film", "figure-life.ts").includes("if (calm || asleep || front || !onScreen || lessMotion()) return;"), "off the screen: the loop stops and the cast stand still");
  assert.ok(plate.includes('document.addEventListener("visibilitychange", go);') && plate.includes('onError={(e) => { e.currentTarget.style.display = "none"; }}'));
  assert.ok(!/autoPlay|controls/.test(plate));
  // RAISED ON PURPOSE (owner 2026-12-06: "We need interactive hubs similar to horror for all of the themes and unique to the themes with a 'special' similar to caught on film section in horror"); old value: const set = HOUSE_SETS[room.key] || HOUSE_SETS.horror;
  assert.ok(code.includes("<HallPlate still={set.still} loop={set.loop} calm={calm} asleep={!hallSeen || menuUp} />") && code.includes("const set = scene?.set || HOUSE_SETS[room.key] || HOUSE_SETS.horror;"));
  // the three tellings' samples, the cameras, the tapes — the little monitor that folds out of the left door's sign,
  // and the newest tape, in the shelf's
  assert.equal(count(code, "<HouseClip "), 5);
  assert.ok(code.includes('<HouseClip src={houseCam.clip} poster={houseCam.still} live={hot === "door:ff" || wing === "ff"} calm={calm} />'));
  assert.ok(code.includes('<HouseClip src={newest.video} poster={coverOf(newest)} live={hot === "door:films" || wing === "films"} calm={calm} />'));
  assert.ok(code.includes("const live = hot === `tell:${p.key}` || (!hovers && on && tellsSeen);"), "a pointer over it, the keyboard on it — or, on a phone, the one picked while on screen");
  // (…and where no pointer hovers, the newest tape on the shelf plays by itself, as the first camera does)
  assert.ok(code.includes("const live = hot === `film:${f.id}` || (!hovers && i === 0);") && code.includes("live={hot === `cam:${c.key}` || (!hovers && i === 0)}"));
  assert.ok(code.includes("onPointerEnter: (e: { pointerType: string }) => { if (e.pointerType !== \"touch\") setHot(id); },") && code.includes("onFocus: () => setHot(id),") && code.includes("onBlur: () => setHot((h) => (h === id ? null : h)),"));
  // the cameras keep the model's own links, and the page's handoff
  assert.ok(code.includes("href={c.href} data-cam={c.key} onClick={onCamera}"));
  // THE ENTRANCE: one class, on the markup the server sends; taken off when it is over or at the first tap or key
  assert.ok(code.includes("const [arriving, setArriving] = useState(arrive && !still);"));
  assert.ok(code.includes('className={`fh${arriving ? " is-arriving" : ""}${calm ? " is-still" : ""}'));
  assert.ok(code.includes('window.addEventListener("pointerdown", done, true);') && code.includes('window.addEventListener("keydown", done, true);'));
  assert.ok(!/new Audio|AudioContext|\.play\(\)\s*;?\s*\/\/ sound/.test(view), "no sound");
  // (that evening — "BANG BANG BANG BANG": the far door's creak, fhInLeaf, went with the drawn door; what the strobes
  //  show is now the photograph itself, fhInSet, something in the doorway, fhInFar, and it mid-lunge, fhInNear)
  for (const k of ["fhInBlack", "fhInFlash", "fhInShake", "fhInSet", "fhInFar", "fhInNear", "fhBurn", "fhArrive", "fhShadowIn", "fhEyesOn", "fhRoomOn"]) assert.ok(css.includes(`@keyframes ${k}{`), k);
  // every entrance rule hangs on that class (so the page is whole without it), and three bangs are three strobes
  const entrance = css.split("\n").filter((l) => /animation:fhIn|animation:fhBurn|animation:fhArrive|animation:fhShadowIn|animation:fhEyesOn|animation:fhRoomOn/.test(l));
  assert.ok(entrance.length >= 12);
  for (const line of entrance) assert.ok(line.startsWith(".fh.is-arriving "), line);
  // ABOUT 1.7 SECONDS, all of it: black 170 ms · BANG 76 ms · black · BANG 76 ms · black · BANG 93 ms · black · the bulb at 986 ms
  for (const k of ["fhInBlack", "fhInFlash", "fhInShake", "fhInSet", "fhInFar", "fhInNear"]) assert.ok(new RegExp(`animation:${k} 1\\.7s `).test(css), k);
  const black = css.slice(css.indexOf("@keyframes fhInBlack{"), css.indexOf("}}", css.indexOf("@keyframes fhInBlack{")) + 2);
  assert.ok(black.startsWith("@keyframes fhInBlack{0%{opacity:1}10%{opacity:0}14.5%{opacity:1}25%{opacity:0}29.5%{opacity:1}40%{opacity:0}45.5%{opacity:1}58%{opacity:0}"), "black, then three hard strobes, then the bulb");
  assert.ok(black.endsWith("100%{opacity:0}}"), "and it ends lit");
  // …the thing stands in the doorway in the SECOND strobe, and is mid-lunge — out of its doorway, far bigger — in the THIRD only
  assert.ok(css.includes("@keyframes fhInFar{0%{opacity:0}25%{opacity:1}29.5%{opacity:0}76%{opacity:1}100%{opacity:1}}"));
  assert.ok(css.includes("@keyframes fhInNear{0%{opacity:0}40%{opacity:1}45.5%{opacity:0}100%{opacity:0}}"));
  assert.ok(/\.fh\.is-arriving \.fh-near-fig,\.fh\.is-arriving \.fh-near \.fh-it\{transform:translateX\(-55%\) translateY\(\d+%\) scale\(2\.3\) rotate\(-5deg\);\}/.test(css));
  // …the name hits after the bulb, then the cast drop in ONE-TWO, their shadows with them; done inside 1.7 s
  assert.ok(css.includes(".fh.is-arriving .fh-title b{animation:fhBurn .5s cubic-bezier(.2,.9,.2,1) 1.01s both;}"));
  assert.ok(css.includes(".fh.is-arriving .fh-fig{animation:fhArrive .34s cubic-bezier(.2,.9,.3,1) 1.13s both;}") && css.includes(".fh.is-arriving .fh-fig[data-pos=b]{animation-delay:1.26s;}"));
  assert.ok(code.includes("const id = window.setTimeout(done, 2100);"));
  // LESS MOTION: nothing animates, nothing cycles, no clip plays — by the sheet and by the code
  assert.ok(css.includes("@media(prefers-reduced-motion:reduce){\n  .fh,.fh *,.fh *::before,.fh *::after{animation:none !important;transition:none !important;}"));
  assert.ok(css.includes(".fh.is-still *,.fh.is-still *::before,.fh.is-still *::after{animation:none !important;transition:none !important;}"));
  assert.ok(code.includes("const calm = still || less;") && code.includes("if (!el || calm || !hovers) return;") && code.includes("if (!el || calm) return;"));
  // pointer effects only where a pointer hovers; the loop that eases them stops when it has caught up
  assert.ok(code.includes('setHovers(!!window.matchMedia?.("(hover: hover) and (pointer: fine)").matches);'));
  assert.ok(code.includes("raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.004 ? requestAnimationFrame(step) : 0;"));
  // ONE LIGHT: the bulb's glow and its pool on the carpet, the dust, the light on the cast, the glass of their name
  // pills and the mark of light at their feet, the hall's dark and the studio's glow all read --fh-lit — and the name
  // across the top of the hall goes out with it
  assert.ok(css.includes(".fh .fh-black{background:#010302;opacity:calc((1 - var(--fh-lit)) * .9);}"));
  // (the five drawn planes that read it went with the drawn hall; what reads it now is named, one by one. 2026-12-01:
  //  the brass plates' shine is the glass pills'; the plaques' shine went with the plaques — the mark of light at the
  //  cast's feet, `.fh-fig::after`, reads it in its place)
  for (const sel of [".fh .fh-warm{", ".fh .fh-pool{", ".fh .fh-motes{", ".fh .fh-fig-lit{pointer-events:none;", ".fh .fh-plate::before{", ".fh .fh-fig::after{", ".fh .fh-room::after{"]) {
    const a = css.indexOf(sel); assert.ok(a > 0, sel); assert.ok(css.slice(a, css.indexOf("}", a)).includes("opacity:var(--fh-lit)"), sel);
  }
  assert.ok(count(css, "opacity:var(--fh-lit)") >= 7);
  assert.ok(css.includes(".fh .fh-title{position:absolute;inset:0;pointer-events:none;opacity:calc(.1 + .9 * var(--fh-lit));"), "the name dims and flickers with the bulb");
  // NO FRAME IS REACT'S: the pointer and the light write CSS variables and marks on the elements themselves
  assert.ok(code.includes('el.style.setProperty("--fh-px", x.toFixed(3));') && code.includes('const light = (v: number) => el.style.setProperty("--fh-lit", String(v));'));
  assert.ok(css.includes(".fh .fh-set{translate:calc(var(--fh-px,0) * -7px) calc(var(--fh-py,0) * -4px);}"), "the plate moves a few pixels against the pointer");
  assert.ok(css.includes(".fh .fh-cast{pointer-events:none;translate:calc(var(--fh-px,0) * -13px) calc(var(--fh-py,0) * -7px);}"), "…the cast a few more");
  assert.ok(css.includes("translate:calc(var(--fh-px,0) * 4px) calc(var(--fh-py,0) * 2px);}"), "…and the name least (it gives most of the plate's move back)");
  // THE DARK, NOW AND THEN: every 70–120 s since 2026-12-03 (the owner: "flickers too frequently"; it was 20–40 s), half a
  // second — and the thing is out of its doorway while it lasts
  assert.ok(code.includes("}, 70000 + Math.random() * 50000);") && code.includes('if (!document.hidden && !el.classList.contains("is-arriving")) {'));
  assert.ok(code.includes("run([[0.02, 170], [0.34, 120], [0.02, 190]]);") && code.includes('ids.push(window.setTimeout(() => el.setAttribute("data-near", ""), 140));') && code.includes('ids.push(window.setTimeout(() => el.removeAttribute("data-near"), 450));'));
  assert.ok(css.includes(".fh[data-near] .fh-near{opacity:1;}") && css.includes(".fh[data-near] .fh-mon,.fh[data-near] .fh-lurk,.fh[data-near] .fh-eyes{opacity:0;}"));
  // THE CUT FROM ONE MONSTER TO THE NEXT hides in the doorway, not in the whole hall: the bulb only stutters (never
  // under half), so no sign or name plate a customer is reading goes out every 4.6 s — the doorway is empty for a blink
  // (2026-12-03, the owner: "flickers too frequently" — the cut's dip is one soft value now, never a stutter)
  assert.ok(code.includes("flick.current([[0.72, 160]]);") && code.includes('el?.setAttribute("data-cut", "");') && code.includes('backId = window.setTimeout(() => el?.removeAttribute("data-cut"), 200);'));
  assert.ok(css.includes(".fh[data-cut] .fh-mon{opacity:0;}"));
  // the shell around the house is NOT this sheet's: every rule in it names the house (the dark of the header and the
  // page's ground is the Movie Maker's own theater, which the page mounts for a house as it does for a dark builder)
  for (const sel of css.match(/(?:^|\})\s*((?:html|body|\.wb)\b[^{}]*)\{/g) || []) assert.ok(/\.fh\b/.test(sel), `a rule that does not name the house: ${sel}`);
  // PHONE-FIRST: 44px to the finger where a control stands alone, focus rings, no page wider than the screen by design
  for (const sel of [".fh .fh-back{", ".fh .fh-chip{", ".fh .fh-backroom{", ".fh .fh-more{"]) { const a = css.indexOf(sel); assert.ok(a > 0, sel); assert.ok(/(min-height|height):44px/.test(css.slice(a, css.indexOf("}", a))), sel); }
  assert.ok(css.includes(".fh a:focus-visible,.fh button:focus-visible,.fh textarea:focus-visible{outline:2px solid var(--fh-gold);"));
});

test("THE HALL IS A PHOTOGRAPH: one plate in the picture's own shape, scaled to cover — and everything in it a percent of the plate", () => {
  // every house has its set, and the set's picture is in the repository (the loop may come later: the hall is whole without it)
  assert.deepEqual(Object.keys(HOUSE_SETS), [...HOUSE_ROOMS]);
  for (const k of HOUSE_ROOMS) {
    const s = HOUSE_SETS[k];
    assert.ok(/^\/film-rooms\/[a-z0-9-]+\.jpg$/.test(s.still) && /^\/film-rooms\/[a-z0-9-]+\.mp4$/.test(s.loop) && s.shelf, k);
    assert.ok(fs.existsSync(path.join(root, "public", s.still)), s.still);
  }
  assert.deepEqual(HOUSE_SETS.horror, { still: "/film-rooms/horror-hall.jpg", loop: "/film-rooms/horror-hall.mp4", shelf: "Your horror films" });
  // THE PLATE: 1600 × 1986 (height = width × 1.24125), as wide as the hall or as tall, whichever is larger (cover), 3%
  // over; centred across; 36% of what is cut is cut off the top. The SET and the CAST are the same box.
  assert.ok(css.includes(".fh .fh-plane{position:absolute;left:50%;--fh-hw:100cqw;--fh-hh:100cqh;--pw:calc(max(100cqw,80.56cqh) * 1.03);width:var(--pw);height:calc(var(--pw) * 1.24125);margin-left:calc(var(--pw) / -2);top:calc((100cqh - var(--pw) * 1.24125) * .36);container-type:size;}"));
  assert.ok(Math.abs(1986 / 1600 - 1.24125) < 1e-9 && Math.abs(1600 / 1986 - 0.8056) < 1e-4);
  assert.ok(css.includes(".fh .fh-set-pic,.fh .fh-set-vid{position:absolute;inset:0;width:100%;height:100%;display:block;object-fit:cover;"), "never stretched");
  // (the loop is the same frame re-sized to 1040 × 1300: over the whole plate it lands on the photograph; it only ever
  //  shows once it plays)
  // (…and, softer than the photograph as it is, only where it MOVES — round the bulb: the photograph stays the picture)
  assert.ok(css.includes(".fh .fh-set-vid{object-fit:fill;opacity:0;transition:opacity .5s ease;pointer-events:none;-webkit-mask-image:radial-gradient(ellipse 30% 25% at 50% 19%,#000 46%,transparent 100%);mask-image:radial-gradient(ellipse 30% 25% at 50% 19%,#000 46%,transparent 100%);}") && css.includes(".fh .fh-set-vid.is-live{opacity:1;}"));
  assert.ok(code.includes('<div className="fh-plane fh-set">') && code.includes('<div className="fh-plane fh-cast" data-n={figures.length}>'));
  // THE HALL'S SHAPE is held where the plate still shows its ceiling, its carpet and (wide) its doors — whatever the screen
  // (…cut at its edges and NEVER SCROLLED: `overflow:clip` after the `hidden` an older browser falls back to. A hall
  //  that only hides what runs over can still be scrolled — the keyboard coming onto a door that ran past its foot
  //  scrolled the photograph 52px up under the way back, and left it there)
  assert.ok(css.includes(".fh .fh-hall{position:relative;height:max(min(clamp(470px,calc(100svh - var(--fh-top) - 150px),760px),166vw),calc(100vw / 1.08));overflow:hidden;overflow:clip;background:var(--fh-night);container:fhhall / size;isolation:isolate;}"));
  assert.ok(!/\.fh \.fh-hall\{[^}]*overflow:(?:auto|scroll)/.test(css));
  assert.ok(css.includes("grid-template-columns:minmax(0,calc(max(560px,100dvh - var(--fh-top)) * 1.05)) minmax(clamp(520px,42vw,640px),1fr);"), "a wide screen: the hall is never wider than 1.05 × its height; the studio takes the rest");
  // NOTHING OF THE DRAWN HALL IS LEFT: no wall, floor, ceiling, shelf of spines, drawn bulb or door
  for (const gone of ["fh-pl", "fh-wall", "fh-floor", "fh-ceil", "fh-runner", "fh-shelf", "fh-row", "fh-leaf", "fh-fdoor", "fh-ffdoor", "fh-pend", "fh-glass", "fh-cord", "fh-ring", "rotateY(90deg)", "SHELF"]) {
    assert.ok(!new RegExp(`${gone.replace(/[()]/g, "\\$&")}(?![\\w-])`).test(view.slice(view.indexOf("import "))), gone);
  }
  // WHERE THINGS ARE, in percent of the plate: the far doorway (and the thing inside it, clipped by it), the three doors
  // (its sides cut hard — the door frame's; its foot fades out, as the floorboards do into the dark in the photograph)
  assert.ok(css.includes(".fh .fh-gap{position:absolute;left:46.3%;width:12.3%;top:37.6%;height:32.2%;overflow:hidden;pointer-events:none;-webkit-mask-image:linear-gradient(180deg,#000 80%,rgba(0,0,0,.5) 90%,transparent 99%);mask-image:linear-gradient(180deg,#000 80%,rgba(0,0,0,.5) 90%,transparent 99%);}"));
  assert.ok(css.includes(".fh .fh-d-ff{left:8.6%;top:21%;width:14.4%;height:69.5%;}") && css.includes(".fh .fh-d-mon{left:41%;top:28.4%;width:18.4%;height:42%;}") && css.includes(".fh .fh-d-films{left:73.6%;top:19.5%;width:18.4%;height:70%;}"));
  // THE CAST stand ON the carpet: where their feet are decides how tall they are (the floor's lines meet 54% down)
  assert.ok(css.includes("--hb:calc((var(--fy) - 54cqh) * 1.78);left:calc(var(--fx) * 1%);top:calc(var(--fy) - var(--hb) * .965);height:var(--hb);"));
  const wide = css.slice(css.indexOf("@container fhhall (min-aspect-ratio:1600/1986){\n  .fh .fh-fig"), css.indexOf("/* GRADED INTO THE LIGHT"));
  for (const [pos, fx, fy] of [["a", 35.5, 80.6], ["b", 64.5, 79.4], ["c", 27, 76.6]] as const) {
    // (…and never nearer than leaves their plate whole above the hall's foot: `--foot`)
    assert.ok(wide.includes(`.fh .fh-fig[data-pos=${pos}]{--fx:${fx};--fy:min(${fy}cqh,var(--foot)`), pos);
    assert.ok(fy > 70.5 && fy < 92, "between the far end of the carpet and its near end");
  }
  // (the hall's foot, down the plate: 64% of the hall's height and 36% of the plate's — the plate's own placing — less
  //  the 48px a plate wants; the hall's height is handed down as a length, as its width is)
  assert.ok(wide.includes(".fh .fh-fig{--foot:calc(var(--fh-hh) * .64 + 36cqh - 48px);}") && css.includes('@property --fh-hh{syntax:"<length>";inherits:true;initial-value:0px;}'));
  // (a phone, three of them: the third stands LEFT of the far doorway, 46.3–58.6% — never in front of what is in it)
  assert.ok(css.includes(".fh .fh-fig[data-pos=c]{z-index:5;--fx:41;"));
  // …GRADED into the light (the frame twice: in shadow, and — on the bulb's side only — in its light), a shadow where
  // they touch the floor, and their name at their feet (on a pill of dark glass, below); a place we cast is somebody in the dark and a +
  assert.ok(css.includes(".fh .fh-fig-pic{filter:brightness(.44) contrast(1.12) saturate(.62) sepia(.3) hue-rotate(38deg);}"));
  // (…and a little of the carpet's light back up onto their shoes: a second, small let-through at their feet)
  assert.ok(/\.fh \.fh-fig-lit\{pointer-events:none;filter:[^}]*opacity:var\(--fh-lit\);[^}]*mask-image:radial-gradient\(ellipse 84% 66% at var\(--lx,50%\) 0,[^}]*,radial-gradient\(ellipse 70% 7% at 50% 98\.5%,[^}]*\}/.test(css));
  // (both decoded before they are painted — a frame swapped in and decoded a moment later is a figure that blinks out)
  assert.ok(view.includes('<img ref={ref} className="fh-fig-pic" src={spinFrame(spin, base)} alt={name} draggable={false} decoding="sync" onError={hide} />'));
  assert.ok(view.includes('<img ref={lit} className="fh-fig-lit" src={spinFrame(spin, base)} alt="" aria-hidden="true" draggable={false} decoding="sync" onError={hide} />'));
  assert.ok(view.includes("useFigureLife(spin, ref, lit, {"), "both follow the same frame");
  assert.ok(css.includes(".fh .fh-shadow{position:absolute;z-index:-1;") && code.includes('<i className="fh-shadow" aria-hidden="true" />{figureBody(f, i)}{plate}'));
  // (a tight dark shadow right under the soles, over the wide soft one: that is what stands somebody ON the floor)
  assert.ok(/\.fh \.fh-shadow\{[^}]*background:radial-gradient\(ellipse 15% 26% at 50% 50%,rgba\(0,0,0,\.96\) 0,[^}]*,radial-gradient\(ellipse 50% 50% at 50% 50%,/.test(css));
  // A PLACE WE CAST IS SOMEBODY REAL, STANDING IN THE DARK — a figure of the stock cast with the light off them, the
  // bulb only on the top of their head and shoulders. NEVER a drawn outline (the eye: "two huge dashed bathroom-sign
  // pictograms … the most cartoony thing left in the hall"): nothing in the sheet is dashed in the hall any more.
  assert.ok(css.includes(".fh .fh-fig.is-open .fh-fig-pic{filter:brightness(.085) saturate(.2) contrast(1.15) drop-shadow(0 0 .3cqw rgba(255,214,150,.2));}"));
  assert.ok(/\.fh \.fh-fig\.is-open \.fh-fig-lit\{filter:brightness\(\.36\)[^}]*mask-image:radial-gradient\(ellipse 60% 21% at var\(--lx,50%\) 0,/.test(css));
  assert.ok(!css.includes("stroke-dasharray"), "no dashed outline of a person");
  assert.ok(code.includes("const spare = cast.filter((c) => !!c.spin && !(stars || []).some((s) => s?.id === c.id));"), "the stand-in is never somebody already picked");
  assert.ok(code.includes('{who ? <HallFigure spin={who.spin} name="" base={spot.turn * who.spin.dir} hot={hot === `fig:${i}`} calm={calm} asleep={!hallSeen || menuUp} /> : ghost(true)}'));
  // SOMEBODY WITH NO KIT (a member's own avatar) is a person in the hall, not a badge: their portrait is the FACE of a
  // real figure standing in the shadow — no ring, no circle
  assert.ok(code.includes('<img className="fh-fig-face" src={f.face.img} alt={f.face.name} draggable={false} decoding="async" onError={hide} />'));
  const face = css.slice(css.indexOf(".fh .fh-fig-flat .fh-fig-face{"), css.indexOf("}", css.indexOf(".fh .fh-fig-flat .fh-fig-face{")));
  assert.ok(face.length > 0 && !/border-radius|box-shadow/.test(face) && face.includes("mask-image:radial-gradient(ellipse 34% 40% at 50% 37%,#000 50%,transparent 100%)"), face);
  /* THE OWNER, 2026-12-01, of the photoreal hall (he kept the hall, the cast in it, the monster in the doorway and the
   * entrance): "Horror looks like Hor ror, I liked the previous text style better, the character name tags look boof,
   * and the text boxes look out of place". Three things changed in how it LOOKS, nothing in how it works. */
  // THEIR NAME is the only word on their button — on a slim pill of DARK GLASS now (the engraved brass plate let into
  // the floor is gone): small bold cream capitals, widely spaced, 11px at least; see-through black, a 1px hairline,
  // what is behind it blurred, fully round. Cream on that glass is 4.5 to 1 and better. Flat: seen face on.
  const pill = css.slice(css.indexOf(".fh .fh-plate{"), css.indexOf("}", css.indexOf(".fh .fh-plate{")));
  assert.ok(/^\.fh \.fh-plate\{[^}]*height:22px;[^}]*border-radius:99px;[^}]*font-size:clamp\(11px,1\.3cqw,12\.5px\);font-weight:700;letter-spacing:\.2em;[^}]*text-transform:uppercase;color:#F4F1E6;/.test(pill), pill);
  // (two thirds black: at half, the lit carpet came through it olive — khaki glass, not black)
  assert.ok(pill.includes("background:rgba(4,8,6,.66);box-shadow:inset 0 0 0 1px rgba(244,241,230,.2),") && pill.includes("-webkit-backdrop-filter:blur(10px) saturate(1.15);backdrop-filter:blur(10px) saturate(1.15);"));
  assert.ok(!/perspective|rotateX|linear-gradient|radial-gradient|text-shadow/.test(pill) && !css.includes("#dfc272") && !css.includes("#0f0a02"), "no brass, nothing engraved, nothing lying on the floor");
  // (…to a finger it is 44px tall: the tap reaches 11px out of it, unseen — and it is their own button's)
  assert.ok(css.includes(".fh .fh-plate::after{content:\"\";position:absolute;inset:-11px -6px;}"));
  // …and under their feet A MARK OF LIGHT on the carpet: a soft ellipse and a hairline ring, over their shadow, under
  // their shoes, never deeper than leaves the pill whole above the hall's foot
  assert.ok(css.includes(".fh .fh-fig::after{content:\"\";position:absolute;z-index:-1;left:50%;top:96.5%;width:150%;height:min(6.6%,30px);translate:-50% -50%;border-radius:50%;pointer-events:none;opacity:var(--fh-lit);"));
  assert.ok(css.includes(".fh .fh-plate{position:absolute;z-index:2;left:50%;top:calc(96.5% + min(3.3%,15px) + 3px);transform:translateX(-50%);"), "the pill: just under the mark");
  // (IT IS LIGHT, NOT A LINE: right under them their shadow is all but black, so a fill of light showed nothing there
  //  and what was seen was the mark's 1px outline — a hoop drawn on a photograph. The light is a soft band just inside
  //  the mark's edge, where the shadow lets the carpet through; the outline is next to nothing until they are looked at)
  const mark = css.slice(css.indexOf(".fh .fh-fig::after{"), css.indexOf("}", css.indexOf(".fh .fh-fig::after{")));
  assert.ok(mark.includes("background:radial-gradient(ellipse 50% 50% at 50% 50%,rgba(255,236,196,.1) 0,rgba(255,236,196,.07) 48%,rgba(255,236,196,.34) 84%,rgba(255,236,196,.14) 94%,transparent 100%);box-shadow:inset 0 0 0 1px rgba(255,238,204,.1),"), mark);
  // LOOKED AT, the keyboard on it, or its tray open: the ring brightens and the pill's hairline turns gold
  const ringOn = "{background:radial-gradient(ellipse 50% 50% at 50% 50%,rgba(255,236,196,.16) 0,rgba(255,236,196,.12) 48%,rgba(255,236,196,.5) 84%,rgba(255,236,196,.2) 94%,transparent 100%);box-shadow:inset 0 0 0 1px rgba(255,240,208,.95),";
  const pillOn = "{background:rgba(4,8,6,.76);box-shadow:inset 0 0 0 1px var(--fh-gold),";
  assert.ok(css.includes(`.fh .fh-fig.on::after,.fh button.fh-fig:focus-visible::after${ringOn}`) && css.includes(`  .fh button.fh-fig:hover::after${ringOn}`));
  assert.ok(css.includes(`.fh .fh-fig.on .fh-plate,.fh button.fh-fig:focus-visible .fh-plate${pillOn}`) && css.includes(`  .fh button.fh-fig:hover .fh-plate${pillOn}`));
  // (a place we cast has the same pill, saying so in a sentence — not in capitals)
  assert.ok(css.includes(".fh .fh-fig.is-open .fh-plate{padding-inline:1em;color:rgba(244,241,230,.9);letter-spacing:.02em;text-transform:none;font-weight:600;}"));
  // A NARROW HALL, THREE OF THEM: the one on the right stands nearer the hall's side — her pill comes back in from it
  // (VALENTINA's was cut by the edge of a 390 screen); and where the hall is short too, the third's pill steps aside
  // from the first's (at 360 × 640 they met corner to corner)
  const narrow = css.slice(css.indexOf("@container fhhall (max-width:420px){"), css.indexOf(".fh .fh-fig.on::after,"));
  assert.ok(narrow.includes("  .fh .fh-fig[data-pos=b] .fh-plate{translate:8% 0;}") && narrow.includes('  .fh .fh-cast[data-n="3"] .fh-fig[data-pos=b] .fh-plate{translate:-6% 0;}'));
  assert.ok(narrow.indexOf('.fh .fh-cast[data-n="3"] .fh-fig[data-pos=b] .fh-plate{') > narrow.indexOf(".fh .fh-fig[data-pos=b] .fh-plate{translate:8% 0;}"), "…said after the two-cast rule it answers");
  assert.ok(narrow.includes('@container fhhall (max-width:420px) and (max-height:540px){\n  .fh .fh-cast[data-n="3"] .fh-fig[data-pos=c] .fh-plate{translate:22% 0;}\n}'));

  // THE NAME is ONE unbroken word, FLAT to the screen, across the top of the hall — no perspective, no slant, and
  // nothing stands between its letters ("HOR ROR" was read as two) — and nothing is outlined
  const title = css.slice(css.indexOf(".fh .fh-title{"), css.indexOf("}", css.indexOf(".fh .fh-title::after{")) + 1);
  assert.ok(title.length > 0 && !/perspective|rotate|skew|matrix|scaleY|mix-blend-mode/.test(title), "flat: no warp");
  assert.ok(code.includes('<div className="fh-title" aria-hidden="true"><b>{name}</b></div>') && !css.includes(".fh .fh-title i{") && !code.includes("const cut ="), "one word, its letters evenly spaced: no gap is opened for the cord");
  assert.ok(!/-webkit-text-stroke|text-stroke/.test(css));
  // …huge and heavy: cream letters with a soft warm light inside them and a red glow at their edge
  assert.ok(title.includes("font-weight:900;font-size:var(--tf);line-height:.74;letter-spacing:-.045em;white-space:nowrap;text-transform:uppercase;color:transparent;"));
  assert.ok(title.includes("background:radial-gradient(ellipse 64% 140% at 50% 122%,#FFFDF0 0,#F8F2DD 30%,#d0d1bc 60%,#8b9683 100%);-webkit-background-clip:text;background-clip:text;"));
  assert.ok(title.includes("drop-shadow(0 0 max(1.5px,.2cqw) rgba(255,74,61,.6)) drop-shadow(0 0 3.4cqw rgba(255,74,61,.34));"));
  // …SIZED BY THE HALL, never by the plate (a phone's hall is narrower than its plate: a name sized by the plate is
  // cut at both sides), by how many letters it has — six are about four fifths of the hall across, the size of the
  // style he liked (at 1.25 it was 87%, and 4px under the way back) — and never so tall that its foot is under the
  // bulb: no lower than a third of the way down the bulb's glass, 26.4% down the plate (at 27.4 a short laptop's hall
  // had the bulb wholly inside the word, between its two Rs); it stands clear of the way back with air under it, 68px
  // under the hall's own top
  assert.ok(title.includes("--tf:min(calc(var(--fh-hw) * 1.16 / var(--fh-n,6)),calc((26.4cqh - var(--top)) / .74));") && title.includes("--top:calc((100cqh - var(--fh-hh)) * .36 + 68px);"));
  assert.ok(title.includes("left:50%;top:max(var(--top),calc(23.6cqh - var(--tf) * .74));transform:translateX(-50%);") && code.includes('["--fh-n" as string]: Math.max(6, letters.length),'));
  // …and THE BULB AND ITS CORD HANG IN FRONT OF IT: a hole in the name where the photograph's own bulb is (so the
  // real one, and the loop's, is seen through it) — no bigger than the bulb's own outline: a wider, softer one smudged
  // the feet of the letters either side of it — and the cord drawn again over the letters on the photograph's own;
  // both give back what the name moves against the pointer, so they stay on the bulb
  assert.ok(title.includes("--bx:calc(50% - var(--fh-px,0) * 4px);") && title.includes("mask-image:radial-gradient(ellipse 1.5cqw 4.4cqw at var(--bx) calc(25.2% - var(--fh-py,0) * 2px),transparent 0,transparent 88%,#000 100%);"));
  assert.equal(count(title, "radial-gradient(ellipse 1.5cqw 4.4cqw at var(--bx)"), 2, "the prefixed mask and the plain one are the same hole");
  assert.ok(title.includes(".fh .fh-title::after{content:\"\";position:absolute;left:calc(var(--bx) - max(.75px,.085cqw));top:10.8%;width:max(1.5px,.17cqw);height:11.5%;background:#0a0705;}"));

  // THE DOORS' WORDS ARE HOTSPOTS, NOT SIGNS (the three dark plaques with brass letters are gone — and with them the
  // iron arm and chains they hung on): NO BOX. A 10px marker ON the thing — cream, RED on the camera's door — with a
  // soft ring opening out of it; a 1px hairline; the words straight on the photograph, a soft edgeless blur and a
  // tight shadow behind the letters only.
  const sign = css.slice(css.indexOf(".fh .fh-sign{"), css.indexOf("}", css.indexOf(".fh .fh-sign{")));
  assert.ok(sign.length > 0 && !/background|border|box-shadow|padding|outline/.test(sign), `no border, no panel, no rectangle: ${sign}`);
  assert.ok(css.includes(".fh .fh-sign::before{content:\"\";position:absolute;z-index:-1;inset:calc(var(--lead) + 15px) -10px -6px;border-radius:16px;background:rgba(2,5,4,.6);filter:blur(11px);pointer-events:none;}"), "behind the words only, and it has no edge");
  assert.ok(css.includes(".fh .fh-dot{position:relative;flex:none;display:block;width:10px;height:10px;") && sign.includes("--dot:244,241,230;") && css.includes(".fh .fh-d-ff .fh-sign{--dot:255,74,61;"));
  assert.ok(css.includes(".fh .fh-dot::before{content:\"\";position:absolute;left:50%;top:calc(100% + 5px);width:1px;height:var(--lead);") && sign.includes("--lead:18px;"), "the hairline: 1px, 18px long");
  assert.ok(css.includes("scale:1.8;opacity:.32;animation:fhHot 2.4s cubic-bezier(.2,.6,.3,1) infinite;}") && css.includes("@keyframes fhHot{0%{scale:1;opacity:.9}70%{opacity:0}100%{scale:3.4;opacity:0}}"), "the ring pulses — and where nothing moves it is a still ring");
  assert.ok(css.includes(".fh .fh-sign-t,.fh .fh-whisper{position:relative;display:block;max-width:100%;padding-inline-start:.16em;font-weight:700;letter-spacing:.16em;text-transform:uppercase;"));
  assert.ok(/\.fh \.fh-sign small\{[^}]*font-family:Inter,system-ui,sans-serif;font-size:max\(\.95em,11px\);font-weight:400;/.test(css), "the one line under it: regular weight, 11px at least");
  // LOOKED AT (the pointer, or the keyboard — `data-hot` is both): the ring quickens and the words brighten; its wing
  // open, the marker and its title are gold. Nothing to pick a monster into: its marker does not call.
  const hotOf = (tail: string) => `.fh .fh-hall[data-hot=ff] .fh-d-ff ${tail},.fh .fh-hall[data-hot=films] .fh-d-films ${tail},.fh .fh-hall[data-hot=mon] .fh-d-mon:not(:disabled) ${tail}`;
  assert.ok(css.includes(`${hotOf(".fh-sign")}{color:#fff;}`) && css.includes(`${hotOf(".fh-dot::after")}{animation-duration:1s;}`));
  assert.ok(css.includes(".fh .fh-door.on .fh-sign{--dot:243,217,140;color:var(--fh-gold);}") && css.includes(".fh .fh-d-mon:disabled .fh-dot::after{animation:none;opacity:0;}"));
  // THE FAR DOORWAY'S MARKER BOWS OUT WHILE THE THING IS OUT (looked at, or its tray open): leaning out — a fifth
  // bigger, from its feet — its face came up under the marker, a dot between its eyes. In every hall: on the door
  // frame instead, the marker sat on its brow, for leaning out it fills the doorway to the top.
  // (2026-12-03, the owner: "monsters head get cutoff by doorway top on hover" — it leans out less: 1.06, a little lower)
  assert.ok(css.includes(".fh .fh-hall[data-hot=mon] .fh-mon,.fh .fh-hall:has(.fh-d-mon.on) .fh-mon{transform:translateX(calc(-50% + var(--fh-px,0) * 4%)) translateY(5%) scale(1.06);}"), "it still leans out");
  assert.ok(css.includes(".fh .fh-hall[data-hot=mon] .fh-d-mon:not(:disabled) .fh-dot,.fh .fh-hall:has(.fh-d-mon.on) .fh-d-mon .fh-dot{opacity:0;}") && /\.fh \.fh-dot\{[^}]*transition:background \.2s ease,box-shadow \.2s ease,opacity \.15s ease;\}/.test(css));
  assert.equal(count(css, ".fh-d-mon .fh-dot{opacity:1;}"), 0, "nowhere is it put back while the thing is out");
  // THE KEYBOARD ON A DOOR: no gold rectangle round the door's box (the one box left on the photograph — it cut
  // through the door's own words, which are wider than the door): a gold ring round the marker, the title gold and
  // underlined. Everything else in the house keeps the outline.
  assert.ok(css.includes(".fh .fh-door:focus-visible{outline:none;}"));
  assert.ok(css.includes(".fh .fh-door:focus-visible .fh-dot{box-shadow:0 0 0 2px var(--fh-night),0 0 0 4px var(--fh-gold),0 0 14px 3px rgba(var(--dot),.85);}"));
  assert.ok(css.includes(".fh .fh-door:focus-visible .fh-sign-t,.fh .fh-door:focus-visible .fh-whisper{color:var(--fh-gold);text-decoration:underline;text-underline-offset:.35em;text-decoration-thickness:1px;}"));
  assert.ok(css.indexOf(".fh .fh-door:focus-visible{outline:none;}") > css.indexOf(".fh a:focus-visible,.fh button:focus-visible,.fh textarea:focus-visible{outline:2px solid var(--fh-gold);"), "said after the house's own ring, which it answers");
  assert.equal(count(css, "outline:none"), 1, "only the doors give up the outline, and only for their own mark of it");
  // A PHONE (a tall hall): the door's and the shelf's stand along the FOOT OF THE HALL in the same dress — the marker
  // and its words beside it, no box — each 50px tall at least (44px and more to a finger)
  assert.ok(css.includes(".fh .fh-d-ff .fh-sign,.fh .fh-d-films .fh-sign{display:grid;grid-template-columns:10px minmax(0,1fr);column-gap:9px;align-content:start;justify-items:start;min-height:50px;text-align:start;--sw:calc((var(--fh-hw) - 36px) / 2);--lead:0px;}"));
  assert.ok(css.includes("top:calc(100% + 7.6cqh - 68px);}") && css.includes(".fh .fh-d-films .fh-sign{left:calc(6px - 23.6cqw);top:calc(100% + 8.6cqh - 68px);}"));
  // (a phone that is not a tall one, the app's round helper button over the hall's corner: the two share what is left
  //  beside it 58 to 42, their capitals a little closer — on a 360 phone the camera's title is on one line and the
  //  shelf's on two; at 60 to 40 "YOUR HORROR FILMS" broke into three)
  const beside = css.slice(css.indexOf("@media(max-width:760px) and (max-height:700px){\n  .wb:has(.mm-fab) .fh .fh-d-ff .fh-sign{"), css.indexOf("/* A HALL WIDER THAN THE PLATE HAS BOTH DOORS WHOLE"));
  assert.ok(beside.includes(".wb:has(.mm-fab) .fh .fh-d-ff .fh-sign{--sw:calc((var(--fh-hw) - 100px) * .58);}") && beside.includes(".wb:has(.mm-fab) .fh .fh-d-films .fh-sign{--sw:calc((var(--fh-hw) - 100px) * .42);left:calc((100cqw - var(--fh-hw)) / 2 + 24px + (var(--fh-hw) - 100px) * .58 - 73.6cqw);}"), beside);
  assert.ok(beside.includes(".fh-sign-t{letter-spacing:.07em;}") && Math.abs(0.58 + 0.42 - 1) < 1e-9);
  // A WIDE HALL: each marker is ON its thing — the head of the camera's door, the shelf's lowest row of tapes — its
  // words under it, no wider than what they name; the far doorway's marker is in the doorway, its words over it
  const hung = css.slice(css.indexOf("@container fhhall (min-aspect-ratio:1600/1986){\n  .fh .fh-d-ff .fh-sign,.fh .fh-d-films .fh-sign{"), css.indexOf("/* (a tray is up from the hall's floor"));
  assert.ok(hung.length > 0);
  // (THE TWO SIDE DOORS END AT THE HALL'S FOOT there — 64% of the hall's height and 36% of the plate's down the plate,
  //  as for the cast, less the 21% and 19.5% they start at and 6px for what the plate moves: a button that ran past
  //  the hall's foot ran past the screen's, and the keyboard coming onto it scrolled the page. So their markers are
  //  placed in the plate's own measure, not in percent of the door: 30% and 62% down the plate, where they were —
  //  12.9% of a door 69.5% tall is 8.97, 60.7% of one 70% tall is 42.49)
  assert.ok(hung.includes("  .fh .fh-d-ff{height:min(69.5%,calc(var(--fh-hh) * .64 + 15cqh - 6px));}\n  .fh .fh-d-films{height:min(70%,calc(var(--fh-hh) * .64 + 16.5cqh - 6px));}"));
  assert.ok(Math.abs(0.129 * 69.5 - 8.97) < 0.01 && Math.abs(0.607 * 70 - 42.49) < 0.01 && 36 - 21 === 15 && 36 - 19.5 === 16.5);
  assert.ok(hung.includes(".fh .fh-d-ff .fh-sign{left:max(36.1%,calc((100cqw - var(--fh-hw)) / 2 - 8.6cqw + 16px + var(--sw) / 2));top:calc(8.97cqh - 5px);}") && hung.includes(".fh .fh-d-films .fh-sign{left:min(59.2%,calc((100cqw + var(--fh-hw)) / 2 - 73.6cqw - 16px - var(--sw) / 2));top:calc(42.49cqh - 5px);}"));
  // His 12-03 notes: the camera's marker sits ON the photographed camera, and
  // the room's name leaves the camera uncovered.
  assert.ok(hung.includes(".fh .fh-d-ff .fh-dot{translate:calc(10.3cqw - max(5.2cqw,calc((100cqw - var(--fh-hw)) / 2 - 8.6cqw + 16px + var(--sw) / 2))) -10.8cqh;}"));
  assert.ok(css.includes("--cam:radial-gradient(ellipse 3cqw 3.5cqw at calc(18.7% - var(--fh-px,0) * 11px) calc(19.2% - var(--fh-py,0) * 6px)"));
  assert.ok(css.includes("@supports (mask-composite:intersect){.fh .fh-title{-webkit-mask-image:var(--blb),var(--cam);mask-image:var(--blb),var(--cam);-webkit-mask-composite:source-in;mask-composite:intersect;}}"));
  assert.ok(hung.includes("display:flex;min-height:0;text-align:center;--sw:clamp(160px,19cqw,208px);--lead:18px;translate:-50% 0;}") && hung.includes(".fh .fh-d-mon .fh-sign{bottom:calc(75.7% - 5px);--lead:18px;}"));
  assert.ok(!/chain|iron arm|::after/.test(hung) && !css.includes("--hang") && !css.includes("--cast:"), "nothing hangs: no arm, no chains, no plaque");
  // LOOKED AT (or its wing open) a small VIDEO CARD folds out under the words — the camera door's is the security
  // monitor (it is no longer left running: at rest a hotspot is its marker and its words), the shelf's the newest
  // film — a clean rounded picture with a hairline round it
  assert.ok(hung.includes(".fh .fh-hall[data-hot=ff] .fh-d-ff .fh-fold,.fh[data-wing=ff] .fh-d-ff .fh-fold{grid-template-rows:1fr;opacity:1;") && hung.includes(".fh .fh-hall[data-hot=films] .fh-d-films .fh-fold,.fh[data-wing=films] .fh-d-films .fh-fold{grid-template-rows:1fr;opacity:1;"));
  assert.ok(css.includes(".fh .fh-screen{position:relative;display:block;min-height:0;overflow:hidden;border-radius:10px;background:#000;") && css.includes(".fh .fh-screen::after{content:\"\";position:absolute;z-index:3;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 1px rgba(244,241,230,.28);pointer-events:none;}"));
  assert.equal(count(css, "grid-template-rows:1fr;"), 2, "a sign opens its screen only in a wide hall");
  assert.ok(css.indexOf("grid-template-rows:1fr;") > css.indexOf("@container fhhall (min-aspect-ratio:1600/1986){\n  .fh .fh-d-ff .fh-sign,"));
  assert.ok(css.includes("display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;}"), "a sign's small line: two lines, never more");
  // (…and nothing of a third shows under them: the line's box is 5px deeper than its lines — for the letters' shadow —
  //  and where it is cut at two the tops of the third showed there, a row of specks. That 5px fades out.)
  assert.ok(/\.fh \.fh-sign small\{[^}]*padding:4px 6px 5px;[^}]*-webkit-mask-image:linear-gradient\(180deg,#000 calc\(100% - 5px\),transparent calc\(100% - 4px\)\);mask-image:linear-gradient\(180deg,#000 calc\(100% - 5px\),transparent calc\(100% - 4px\)\);[^}]*-webkit-line-clamp:2;overflow:hidden;\}/.test(css));
  assert.ok(css.includes(".fh.has-drawer .fh-d-ff .fh-sign,.fh.has-drawer .fh-d-films .fh-sign{opacity:0;pointer-events:none;}"));
  // A SHORT LAPTOP (768, 720): the whole studio on one screen — the tellings are rows there, nothing lies under Start
  const short = css.slice(css.indexOf("@media(min-width:1024px) and (max-height:820px){"), css.indexOf("\n}\n", css.indexOf("@media(min-width:1024px) and (max-height:820px){")));
  assert.ok(short.includes(".fh .fh-tell{display:grid;grid-template-columns:54px minmax(0,1fr);") && short.includes(".fh .fh-sec-tells{flex:0 0 auto;max-height:none;}"));
  // A PHONE: the studio's cast row wraps — "Pick a monster" is never cut by the screen's edge; a starter is 44px to a finger
  assert.ok(css.includes("@media(max-width:599px){.fh .fh-castrow{flex-wrap:wrap;overflow:visible;margin-inline-end:0;padding-inline-end:2px;row-gap:8px;}}"));
  assert.ok(css.includes("@media(max-width:1023px){.fh .fh-starters button{min-height:44px;}}"));
});

/* ---- THE HOUSE, DRAWN ---- the real FilmHouse (and under it the real LengthSlider, the room's real tray and the model),
 * transpiled as tests/film-room-phase1.test.ts does the room and drawn by React's own server renderer: what the page is
 * handed before anything is tapped or moves. */
const requireCjs = createRequire(import.meta.url);
function loadTsx(file: string[], mods: Record<string, unknown>): Record<string, unknown> {
  const ts = requireCjs("typescript");
  const js: string = ts.transpileModule(read(...file), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  const mod = { exports: {} as Record<string, unknown> };
  new Function("module", "exports", "require", js)(mod, mod.exports, (id: string) => (id === "../LangChips" ? { AutoPic: () => null } : id === "./figure-life" ? { useFigureLife: () => undefined } : id in mods ? mods[id] : requireCjs(id)));
  return mod.exports;
}
const React = requireCjs("react") as { createElement: (type: unknown, props: unknown) => unknown };
const { renderToStaticMarkup } = requireCjs("react-dom/server") as { renderToStaticMarkup: (el: unknown) => string };
const kitsStub = { spinFrame: (s: { base: string }, i: number) => `${s.base}s${i}.webp` };
const sliderMod = loadTsx(["app", "components", "film", "LengthSlider.tsx"], { "../../lib/film-flow": flowLib, "../../lib/length-energy": energyLib });
const roomsMod = loadTsx(["app", "components", "film", "FilmRooms.tsx"], { "./LengthSlider": sliderMod, "../../lib/spin-frames": spinLib, "../../lib/presenter-kits": kitsStub });
const houseMod = loadTsx(["app", "components", "film", "HorrorHouse.tsx"], {
  "./LengthSlider": sliderMod, "./FilmRooms": roomsMod, "../../lib/spin-frames": spinLib, "../../lib/presenter-kits": kitsStub, "../../lib/length-energy": energyLib, "../../lib/film-rooms": roomsLib,
}) as { FilmHouse: unknown };
const say = (s: string, p?: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(p?.[k] ?? `{${k}}`));
const nothing = () => {};
const kit = (id: string) => ({ id, name: id.toUpperCase(), img: `/avatars/${id}_0.jpg`, spin: { base: `/kits/${id}/`, q: "", n: 60, w: 400, h: 900, dir: -1 } });
const flat = (id: string) => ({ id, name: id.toUpperCase(), img: `/renders/${id}.jpg`, spin: null });
const horror = roomOf(roomsOf(), "horror")!;
const drawHouse = (over: Record<string, unknown> = {}, casting: Record<string, unknown> = {}) => renderToStaticMarkup(React.createElement(houseMod.FilmHouse, {
  room: horror, topic: "", ideaMax: 400, onTopic: nothing, pick: "acted", onPick: nothing, starters: ["A door that was not there", "The last bus", "Do not look up"],
  cast: [kit("omar"), kit("mei"), kit("raj")], monsters: [kit("howl"), flat("mine")], films: [], stillOf: (m: string) => `/still-${m}.jpg`,
  onBack: nothing, onStart: nothing, onCamera: nothing,
  rates: { still: 1.1, told: 2.5, acted: 5 }, ratesFree: true, samples: roomSamples(horror),
  length: { stops: [2, 3, 4, 5, 6], value: 4, onChange: nothing, secondsOf: (n: number) => n * 6 - 1, tokensOf: (n: number) => n * 29 - 1, minutesOf: (n: number) => [n, n * 2] as [number, number], unit: "shots", free: true },
  shape: { value: "9:16", options: ROOM_SHAPES, armed: null, onPick: nothing },
  total: "≈ 115 tokens · 23 seconds", surprise: { armed: false, onTap: nothing },
  casting: { stars: [kit("tunde"), null], roster: [kit("tunde"), kit("valentina")], monster: { picked: null, roster: [kit("howl"), flat("mine")] }, armed: null, onStar: nothing, onMonster: nothing, ...casting },
  summary: "Horror · Acted Film · 23 seconds · TUNDE vs. a monster we pick", t: say, ...over,
}));

test("the house, DRAWN: the hall is the picker, the cast rule is said, and every thing the room had is there once", () => {
  const html = drawHouse();
  assert.ok(html.startsWith('<div id="fr-room" class="fh is-arriving" data-room="horror" data-wing="studio"'), "the page's own mark for a room, and the entrance on the server's markup");
  // THE HALL: a slot each, a button — the one picked on their kit's figure, the other a place we cast
  assert.equal(count(html, 'class="fh-fig"'), 1);
  assert.equal(count(html, 'class="fh-fig is-open"'), 1);
  assert.ok(/<button type="button" data-slot="0" data-pos="a" class="fh-fig" aria-expanded="false" aria-label="TUNDE — tap to change">/.test(html));
  assert.ok(/<button type="button" data-slot="1" data-pos="b" class="fh-fig is-open" aria-expanded="false" aria-label="Recommended — tap to change">/.test(html));
  assert.ok(/<img class="fh-fig-pic" src="\/kits\/tunde\/s-?\d+\.webp" alt="TUNDE"/.test(html), "their kit's own figure");
  assert.ok(html.includes('<span class="fh-plate"><b>TUNDE</b>') && html.includes('<span class="fh-plate"><b>We cast it for you</b></span>'), "under their feet: their name — or that we cast it");
  // THE RULE sits with the cast, once; the read-back says it the same way; nothing is "invented" anywhere
  assert.equal(count(html, "Cast it from your avatars, or we cast it for you."), 1);
  assert.equal(count(html, "Horror · Acted Film · 23 seconds · TUNDE vs. a monster we pick"), 1);
  assert.ok(!/invent/i.test(html), "never invent");
  // THE MONSTER: the first of the cast's own, on its own figure, INSIDE the far doorway — and its sign is an invitation
  // in a customer's words: "Choose your monster", "from the cast, or we’ll make you one". Never the name of the one passing through
  // with a question mark, never "We cast the monster for you" (the owner: "doesn't make sense").
  assert.ok(html.includes('data-mon="cast"'));
  assert.ok(html.includes('<div class="fh-gap" aria-hidden="true"><span class="fh-mon"><img class="fh-mon-pic" src="/kits/howl/s0.webp"') && html.includes('<img class="fh-mon-glint" src="/kits/howl/s0.webp"'));
  assert.ok(html.includes('<span class="fh-whisper">Choose your monster</span><small>from the cast, or we’ll make you one</small>'));
  assert.ok(/<button type="button" class="fh-door fh-d-mon" data-slot="monster" aria-expanded="false" aria-label="Choose your monster">/.test(html));
  assert.ok(!html.includes("HOWL?") && !html.includes("We cast the monster for you") && !/<span class="fh-whisper">HOWL/.test(html));
  assert.ok(html.includes('<img hidden="" src="/renders/mine.jpg"'), "the next one is fetched before the light cuts to it");
  assert.ok(!html.includes("fh-lurk") && !html.includes("fh-eyes"));
  // (…the same one again, OUT of its doorway — for the blink the light is gone, and the third strobe of the way in)
  assert.ok(html.includes('<div class="fh-near" aria-hidden="true"><span class="fh-near-fig"><img class="fh-near-pic" src="/kits/howl/s0.webp"'));
  // (…and the studio's cast row says it short: "Pick a monster")
  assert.ok(/<button type="button" data-chip="monster" class="fh-chip is-mon is-open" aria-expanded="false" aria-label="Choose your monster">/.test(html) && html.includes("<b>Pick a monster</b>"));
  // …picked: it is locked there, and its sign is its NAME — and that a tap changes it
  const picked = drawHouse({}, { monster: { picked: flat("mine"), roster: [kit("howl"), flat("mine")] } });
  assert.ok(picked.includes('data-mon="picked"') && picked.includes('<span class="fh-whisper">MINE</span><small>Tap to change</small>'));
  assert.ok(/<button type="button" class="fh-door fh-d-mon" data-slot="monster" aria-expanded="false" aria-label="MINE — tap to change">/.test(picked));
  assert.ok(/<button type="button" data-chip="monster" class="fh-chip is-mon" aria-expanded="false" aria-label="MINE — tap to change">/.test(picked) && picked.includes("<b>MINE</b>") && !picked.includes("Pick a monster"));
  assert.ok(picked.includes('<span class="fh-mon is-flat"><img class="fh-mon-pic" src="/renders/mine.jpg"'), "a monster with no kit stands as its portrait");
  assert.ok(!picked.includes("<img hidden"), "nothing cycles once one is picked");
  // …no monster in the cast at all: the drawn one, with eyes of its own
  const none = drawHouse({ monsters: [] });
  assert.ok(none.includes('data-mon="none"') && none.includes("fh-lurk") && none.includes('class="fh-eyes"') && !none.includes("fh-mon-pic") && !none.includes("fh-near-pic"));
  assert.ok(none.includes('<div class="fh-near" aria-hidden="true"><svg class="fh-it"'), "…and what lunges on the way in is the drawn one");
  // somebody with no kit stands as their portrait in the hall's own treatment — never a bare rectangle
  const noKit = drawHouse({}, { stars: [flat("auntmay"), kit("tunde")] });
  // (a real figure of the stock cast in the hall's shadow — nobody who is picked: OMAR — with their face for its face)
  assert.ok(noKit.includes('class="fh-fig is-flat"') && /<span class="fh-fig-flat"><img class="fh-fig-pic fh-fig-body" src="\/kits\/omar\/s-?\d+\.webp" alt="" aria-hidden="true"/.test(noKit) && noKit.includes('<img class="fh-fig-face" src="/renders/auntmay.jpg" alt="AUNTMAY"'));
  // A PLACE WE CAST: somebody real standing in the dark (the stock cast's own figure, the second place the second of
  // them — nameless: alt "") and a +. No drawn person anywhere in the hall while the page has a stock figure.
  assert.ok(/<img class="fh-fig-pic" src="\/kits\/mei\/s-?\d+\.webp" alt=""/.test(html) && html.includes('<i class="fh-fig-plus" aria-hidden="true">'), "a place we cast: a real figure in the dark, and a +");
  assert.ok(!html.includes("fh-fig-ghost") && !noKit.includes("fh-fig-ghost"));
  // (…and where the page has NO stock figure to stand there: the hall's own shadow of one — still never an outline)
  const bare = drawHouse({ cast: [] }, { stars: [flat("auntmay"), null] });
  assert.ok(bare.includes('<span class="fh-fig-flat"><svg class="fh-fig-pic fh-fig-ghost"') && count(bare, "fh-fig-ghost") === 2 && bare.includes('<i class="fh-fig-plus" aria-hidden="true">'));
  // NOBODY PICKED AT ALL — a first visit: two people in the dark, each a different one of the stock cast
  const empty = drawHouse({}, { stars: [null, null] });
  assert.ok(/<img class="fh-fig-pic" src="\/kits\/omar\/[^"]+" alt=""/.test(empty) && /<img class="fh-fig-pic" src="\/kits\/mei\/[^"]+" alt=""/.test(empty) && count(empty, 'class="fh-fig is-open"') === 2);

  // THE STUDIO: each thing once, on the builder's own slider
  assert.equal(count(html, 'type="range"'), 1);
  assert.ok(html.includes('<span class="fk-len-cost fk-num">≈ 115 tokens</span>'), "the film kit's own slider, its own words");
  assert.equal(count(html, "data-shape="), 3);
  assert.ok(/<button type="button" data-shape="9:16" class="fh-shape on" aria-pressed="true">/.test(html) && count(html, 'class="fh-shape on"') === 1);
  assert.equal(count(html, "data-pick="), horror.options.length);
  assert.ok(/<button type="button" data-pick="acted" class="fh-tell fh-film on" aria-pressed="true">/.test(html));
  for (const op of horror.options) assert.ok(html.includes(`≈ ${({ still: 1.1, told: 2.5, acted: 5 } as Record<string, number>)[op.key]} tokens / second`), op.key);
  assert.equal(count(html, "data-surprise"), 1);
  assert.equal(count(html, 'id="fr-idea"'), 1);
  assert.equal(count(html, 'class="fh-start"'), 1);
  assert.ok(html.includes('<span class="fh-total">≈ 115 tokens · 23 seconds</span><small>nothing is spent yet</small></button>'), "Start says the real total, and that nothing is spent");
  assert.equal(count(html, "nothing is spent yet"), 1);
  assert.equal(count(html, "free while we finish films"), 1, "said once — by the slider, beside its estimate");
  assert.ok(html.includes('<span class="fk-len-free">free while we finish films</span>') && !html.includes('class="fh-free"'));
  const cardsSay = drawHouse({ length: { stops: [2, 3, 4], value: 4, onChange: nothing, secondsOf: (n: number) => n * 6, tokensOf: (n: number) => n * 29, minutesOf: (n: number) => [n, n * 2] as [number, number], unit: "shots", free: false } });
  assert.ok(count(cardsSay, "free while we finish films") === 1 && cardsSay.includes('class="fh-free"'), "…or under the label, where the slider does not");
  // THE PLATE: the hall is the set's photograph, once. Its loop is NOT in the page the server sends: it is asked for
  // only once the browser has said it wants motion (HallPlate's `ready`; under "reduce motion" it is never fetched) —
  // what the loop's element is, when it comes, is pinned in the view's own source, above
  assert.equal(count(html, '<img class="fh-set-pic" src="/film-rooms/horror-hall.jpg" alt=""'), 1);
  const videos = html.match(/<video[^>]*>/g) || [];
  assert.equal(videos.filter((v) => v.includes('class="fh-set-vid"')).length, 0);
  assert.ok(!html.includes("horror-hall.mp4") && !html.includes("fh-set-vid"), "the first page drawn is the photograph alone");
  assert.ok(!drawHouse({ still: true }).includes("fh-set-vid"), "held still (and under less motion): the photograph alone");
  // every OTHER video: muted, inline, fetched only when it plays — the three samples and the monitor at the left door
  const clips = videos.filter((v) => !v.includes('class="fh-set-vid"'));
  assert.equal(clips.length, horror.options.length + (horror.cameras.length ? 1 : 0));
  for (const v of clips) { assert.ok(v.includes('preload="none"') && v.includes('muted=""') && v.includes('loop=""') && v.includes('playsinline=""'), v); assert.ok(!/\sposter=|autoplay|controls/i.test(v), v); }
  // (…and with a film on the shelf, the newest one's in the shelf's sign)
  const shelved = drawHouse({ films: [{ id: "f1", title: "One", video: "/renders/one.mp4", poster: "/renders/one.jpg", told: "acted" }, { id: "f2", title: "Two", video: "/renders/two.mp4", poster: null, told: "told" }] });
  assert.equal((shelved.match(/<video[^>]*>/g) || []).length, videos.length + 1);
  assert.ok(shelved.includes('<span class="fh-screen fh-tapeview"><img class="fh-clip-still" src="/renders/one.jpg"') && shelved.includes("<small>2 films</small>"));
  // NO TAG FLOATS IN THE HALL (the owner: "the floating texts around the room kinda look a little booty"): the telling,
  // the running time and the shape are said in the studio, where their controls are — and nowhere in the hall
  const hallHtml = html.slice(html.indexOf('<section class="fh-hall"'), html.indexOf('<section class="fh-room"'));
  assert.ok(hallHtml.length > 0 && !html.includes("fh-tag") && !html.includes("data-tag=") && !html.includes("fh-plq") && !html.includes("fh-tagline"));
  assert.ok(!hallHtml.includes("23 seconds") && !hallHtml.includes("Acted Film") && !hallHtml.includes("Vertical"));
  // …what the hall DOES carry, and nothing else that can be tapped: the way back, the two doors, the monster's, the cast
  assert.deepEqual((hallHtml.match(/<(?:button|a) [^>]*class="([^"]*)"/g) || []).map((x) => /class="([^" ]*(?: fh-d-\w+)?)/.exec(x)![1]), ["fh-back", "fh-door fh-d-ff", "fh-door fh-d-mon", "fh-door fh-d-films", "fh-fig", "fh-fig"]);
  // (the way back first: the keyboard reaches the hall's things in the order they are seen)
  assert.ok(hallHtml.indexOf('class="fh-back"') < hallHtml.indexOf('class="fh-view"') && hallHtml.indexOf('<h1 class="fh-sr">') < hallHtml.indexOf('class="fh-view"'));
  // THE MONSTER'S TRAY, as the hall's far door opens it (the room's own tray, on the page's casting): it asks what the
  // door asks, and its first tile is the other half of that sentence — never "We cast the monster for you" beside
  // HOWL and KEEPER (the owner: "doesn't make sense")
  const trayOf = (c: Record<string, unknown>) => renderToStaticMarkup(React.createElement((roomsMod as { RoomCastTray: unknown }).RoomCastTray, {
    casting: { stars: [kit("tunde"), null], roster: [kit("tunde"), kit("valentina")], monster: { picked: null, roster: [kit("howl"), kit("keeper")] }, armed: null, onStar: nothing, onMonster: nothing, ...c }, open: "monster", onClose: nothing, t: say,
  }));
  const monTray = trayOf({});
  assert.ok(monTray.includes('<div class="fr-tray-h"><b>Choose your monster<small>It never speaks — the story is about it.</small></b>'), monTray.slice(0, 300));
  assert.ok(/<button type="button" data-face="" class="fr-face is-auto on" aria-pressed="true"><i class="fr-face-pic" aria-hidden="true">✦<\/i><b>We pick one for you<\/b><\/button>/.test(monTray));
  assert.ok(monTray.includes("<b>HOWL</b>") && monTray.includes("<b>KEEPER</b>") && !monTray.includes("We cast the monster for you") && !/cast the monster/i.test(monTray));
  assert.ok(!trayOf({ monster: { picked: kit("howl"), roster: [kit("howl"), kit("keeper")] } }).includes("We cast the monster"));
  // THE WINGS are the hall's own doors, in a customer's words: "Caught on camera" (an operator's, as its cameras are)
  // with what that is; the shelf, with its count — or the invitation to make the first; and the footnote under Start is gone
  assert.equal(count(html, 'data-wing="ff"'), horror.cameras.length ? 1 : 0);
  assert.equal(count(html, 'data-wing="films"'), 1);
  // (2026-12-01: each is a HOTSPOT — its marker first, then its words, then, folded away, its video card; no box)
  assert.ok(html.includes('<span class="fh-sign"><i class="fh-dot" aria-hidden="true"></i><span class="fh-sign-t">Caught on camera</span><small>Make it look like real phone or security video</small>'));
  assert.ok(html.includes('<span class="fh-fold" aria-hidden="true"><span class="fh-screen fh-cctv"><img class="fh-clip-still" src="/landing/ff-cam-house.jpg"') && html.includes('src="/landing/ff-cam-house.mp4"'), "the little monitor: the house camera's own clip");
  assert.ok(html.includes('<span class="fh-sign"><i class="fh-dot" aria-hidden="true"></i><span class="fh-sign-t">Your horror films</span><small>Make your first one</small></span>'));
  assert.ok(html.includes('<span class="fh-sign"><i class="fh-dot" aria-hidden="true"></i><span class="fh-whisper">Choose your monster</span><small>from the cast, or we’ll make you one</small></span>'));
  assert.equal(count(hallHtml, '<i class="fh-dot" aria-hidden="true"></i>'), 3, "a marker on each of the three: the door, the far doorway, the shelf");
  assert.ok(!hallHtml.includes('class="fh-sign-t"><i') && !hallHtml.includes("fh-tp"), "no lamp, no tape in a sign's title: the marker is the hotspot's own");
  // THE NAME: one word, nothing between its letters (the sheet makes it capitals)
  assert.ok(html.includes('<div class="fh-title" aria-hidden="true"><b>Horror</b></div>'));
  // (the same handlers, the same names for a screen reader, as before the restyle)
  assert.ok(/<button type="button" class="fh-door fh-d-ff" data-wing="ff" aria-pressed="false">/.test(html) && /<button type="button" class="fh-door fh-d-films" data-wing="films" aria-pressed="false">/.test(html));
  assert.ok(code.includes('onClick={() => openWing(wing === "ff" ? "studio" : "ff")} {...lit("door:ff")}') && code.includes('onClick={() => openWing(wing === "films" ? "studio" : "films")} {...lit("door:films")}') && code.includes('onClick={() => openTray("monster", "hall")} {...lit("door:mon")}'));
  assert.ok(!hallHtml.includes("Found footage") && !hallHtml.includes("cameras"));
  assert.ok(!html.includes("fr-alt") && !html.includes("Or film it as found footage"));
  const member = roomOf(roomsOf({ member: true }), "horror")!;
  const mine = drawHouse({ room: member, samples: roomSamples(member) });
  assert.equal(count(mine, 'data-wing="ff"'), 0, "a member is offered no camera, so no door for one");
  assert.ok(!mine.includes("fh-recpool") && !mine.includes("fh-cctv") && !mine.includes("Caught on camera"));

  // WALKED BACK INTO from its builder, or held still: no entrance
  assert.ok(drawHouse({ arrive: false }).startsWith('<div id="fr-room" class="fh" data-room="horror"'));
  assert.ok(drawHouse({ still: true }).startsWith('<div id="fr-room" class="fh is-still" data-room="horror"'));
  // THE BUILDER IS NOT YET THIS ROOM'S FILM (a script of another film on the page): a look at the stock cast, no picker,
  // no slider — and the room says where the cast is picked, as the plain room did
  const look = drawHouse({ casting: null, length: null, shape: null, total: "", surprise: null, summary: "" });
  assert.ok(!look.includes("<button type=\"button\" data-slot=\"0\"") && count(look, 'class="fh-fig"') === 2 && !look.includes('type="range"'));
  assert.ok(look.includes("You pick the cast in the next step.") && !look.includes("Cast it from your avatars"));
  assert.ok(/<button type="button" class="fh-door fh-d-mon" data-slot="monster" disabled=""/.test(look), "nothing to pick a monster into yet");
});

/* ---- FOUR PLACES, TWO OF THEM SILHOUETTES — AND A CAST THAT REVOLVES (2026-12-01 — the owner: "Limiting to two
 * characters feels pretty off though, four seems more realistic (four + Monster) maybe two as the default with two
 * shadow silhouettes that can be selected also"; "would it be better for it to revolve avatars for a better look until
 * selecting one?"). The model's side — the order, the pair, the engine's cap — is tests/film-rooms.test.ts. ---- */
const five = [kit("tunde"), kit("valentina"), kit("omar"), kit("mei"), kit("raj")];
const ours = (a: string, b: string, more: Record<string, unknown> = {}) => ({ lit: 2, roster: five, auto: { stand: [kit(a), kit(b)], coming: kit("omar"), revolving: true, onTurn: nothing, onHold: nothing, ...more } });

test("the hall holds four: two lit, and two SILHOUETTES that can be added to — the same tray, the same pill", () => {
  const css = view.slice(view.indexOf("export const FILM_HOUSE_CSS"));
  assert.ok(view.includes('const SPOTS = [{ pos: "a", turn: 3 }, { pos: "b", turn: -3 }, { pos: "c", turn: -2 }, { pos: "d", turn: 2 }] as const;'));
  // AS THE HALL WILL BE once a film holds four (the page gives it the Cast step's places: three told, two acted today)
  const html = drawHouse({ pick: "told" }, { stars: [null, null, null, null], ...ours("tunde", "valentina") });
  assert.ok(html.includes('<div class="fh-plane fh-cast" data-n="4">'));
  for (const [slot, pos] of [[0, "a"], [1, "b"], [2, "c"], [3, "d"]]) assert.ok(html.includes(`<button type="button" data-slot="${slot}" data-pos="${pos}" class="fh-fig is-`), `${pos}`);
  // THE TWO AT THE FRONT ARE LIT: the ones we cast — on their own figures, named — and each still the picker of their place
  assert.equal(count(html, 'class="fh-fig is-ours"'), 2);
  assert.ok(html.includes('<button type="button" data-slot="0" data-pos="a" class="fh-fig is-ours" aria-expanded="false" aria-label="TUNDE — Recommended — tap to change">'));
  assert.ok(html.includes('<button type="button" data-slot="1" data-pos="b" class="fh-fig is-ours" aria-expanded="false" aria-label="VALENTINA — Recommended — tap to change">'));
  assert.ok(/<span class="fh-fig-swap"><img class="fh-fig-pic" src="\/kits\/tunde\/s-?\d+\.webp" alt="TUNDE"/.test(html) && html.includes('<span class="fh-plate"><b class="fh-plate-in">TUNDE</b>'));
  assert.ok(!html.includes("fh-fig is-open") && !html.includes("fh-fig-plus"), "no place stands as the dark figure with a + while we cast it");
  // THE TWO BEHIND ARE SILHOUETTES: a REAL cast figure's own cut-out, all dark — never a drawn icon — and the same glass
  // pill as a name tag, saying "Add someone"
  assert.equal(count(html, 'class="fh-fig is-shade"'), 2);
  assert.ok(html.includes('<button type="button" data-slot="2" data-pos="c" class="fh-fig is-shade" aria-expanded="false" aria-label="Add someone">'));
  assert.ok(html.includes('<button type="button" data-slot="3" data-pos="d" class="fh-fig is-shade" aria-expanded="false" aria-label="Add someone">'));
  const shade = html.slice(html.indexOf('data-pos="c" class="fh-fig is-shade"'), html.indexOf('data-pos="d" class="fh-fig is-shade"'));
  assert.ok(/<i class="fh-shadow" aria-hidden="true"><\/i><img class="fh-fig-pic" src="\/kits\/(omar|mei|raj)\/s-?\d+\.webp" alt=""/.test(shade), "somebody real, with the light off them");
  assert.ok(!html.includes("fh-fig-ghost"), "no drawn person while the page has a stock figure");
  assert.ok(/<span class="fh-plate"><svg class="fh-ico"[^>]*>.*?<\/svg><b>Add someone<\/b><\/span>/.test(shade));
  assert.ok(css.includes(".fh .fh-fig.is-shade .fh-fig-pic{filter:brightness(.035) saturate(0) contrast(1.2) drop-shadow(0 0 .22cqw rgb(255 222 170 / calc(.5 * var(--fh-lit))))"), "black, and a faint rim of the hall's light — gone when the bulb is");
  assert.ok(css.includes(".fh .fh-fig.is-shade .fh-fig-lit{display:none;}"));
  // (where the page has NO stock figure to darken: the hall's own shadow of one, as a place we cast always had)
  assert.ok(drawHouse({ pick: "told", cast: [] }, { stars: [null, null, null], ...ours("tunde", "valentina") }).includes('class="fh-fig is-shade" aria-expanded="false" aria-label="Add someone"><i class="fh-shadow" aria-hidden="true"></i><svg class="fh-fig-pic fh-fig-ghost"'));
  // A TAP OPENS THE SAME TRAY the lit figures open (one handler, the slot's own number), and stops the revolving
  // RAISED ON PURPOSE (owner 2026-12-08, the Horror hall v2 — an operator's, behind HORROR_HALL_V2: a STOCK actor's tap
  // opens their cast file, whose Change is this same tray); old value: onClick={() => openTray(f.slot as number, "hall")}
  // (without v2 `filed` is false: the tap is the tray's, as it was — tests/horror-hall-v2.test.ts draws both)
  assert.ok(view.includes('aria-label={label} onClick={() => (filed ? openFile(f.slot as number) : openTray(f.slot as number, "hall"))} {...mine} onFocus={() => { hold(); mine.onFocus(); }} onPointerDown={hold}>'));
  assert.ok(view.includes("const filed = !!hv && !f.shade && !!f.face && !!hv.stockId(f.face.spin);"));
  assert.ok(view.includes('const openTray = (slot: number | "monster", from: "hall" | "studio") => { if (slot !== "monster") hold(); setTray('));

  // THE CYCLE: silhouette → filled → emptied. Filled: the lit figure, their name, a tap changes them
  const filled = drawHouse({ pick: "told" }, { stars: [kit("tunde"), kit("valentina"), kit("omar"), null], lit: 2, roster: five });
  assert.ok(filled.includes('<button type="button" data-slot="2" data-pos="c" class="fh-fig" aria-expanded="false" aria-label="OMAR — tap to change">'));
  assert.ok(/data-pos="c" class="fh-fig"[^>]*><i class="fh-shadow" aria-hidden="true"><\/i><img class="fh-fig-pic" src="\/kits\/omar\/s-?\d+\.webp" alt="OMAR"/.test(filled) && filled.includes('<span class="fh-plate"><b>OMAR</b>'));
  assert.equal(count(filled, 'class="fh-fig is-shade"'), 1, "…and the fourth is still a silhouette");
  assert.equal(count(filled, 'class="fh-fig"'), 3);
  // …emptied (the page un-picks them — the tray's first tile, "Leave it empty"): a silhouette again
  const emptied = drawHouse({ pick: "told" }, { stars: [kit("tunde"), kit("valentina"), null], lit: 2, roster: five });
  assert.ok(emptied.includes('<div class="fh-plane fh-cast" data-n="3">') && emptied.includes('<button type="button" data-slot="2" data-pos="c" class="fh-fig is-shade" aria-expanded="false" aria-label="Add someone">'));
  // AN ACTED FILM HOLDS TWO: the page gives two places, and there is no silhouette to lose
  const two = drawHouse({}, { stars: [null, null], ...ours("tunde", "valentina") });
  assert.ok(two.includes('<div class="fh-plane fh-cast" data-n="2">') && !two.includes("is-shade") && count(two, 'class="fh-fig is-ours"') === 2);
  // (a house whose page does not say which places are lit — or a plain room — is drawn as it always was: places we cast)
  assert.equal(count(drawHouse({}, { stars: [null, null, null] }), 'class="fh-fig is-open"'), 3);
  // (under a script on the page nobody is cast by us: the lit places are the dark figures with a +, the third a silhouette)
  const work = drawHouse({ pick: "told" }, { stars: [null, null, null], lit: 2 });
  assert.ok(count(work, 'class="fh-fig is-open"') === 2 && count(work, 'class="fh-fig is-shade"') === 1 && work.includes("Cast it from your avatars, or we cast it for you."));

  // WHERE THEY STAND, in percent of the plate: the fourth across from the third; in a wide hall a step further in, so
  // their feet and pill come above the front one's shadow and their legs stay left of the shelf's words
  assert.ok(css.includes(".fh .fh-fig[data-pos=d]{z-index:5;--fx:65;--fy:max(71cqh,92cqh - 114px);--lx:14%;}"));
  assert.ok(css.includes('.fh .fh-cast[data-n="4"] .fh-fig[data-pos=a]{--fx:24.5;}') && css.includes('.fh .fh-cast[data-n="4"] .fh-fig[data-pos=b]{--fx:77.5;--fy:max(75cqh,98.1cqh - 114px);}'));
  const wide = css.slice(css.indexOf("@container fhhall (min-aspect-ratio:1600/1986){"), css.indexOf("/* GRADED INTO THE LIGHT"));
  // (2026-12-01, the repair: 70, not 72 — at 72 the fourth one's leg touched "YOUR HORROR FILMS" on a 1366 screen;
  //  measured at 70: 11 px clear of the sign's first letter at 1366x768, 18 at 1440x900, 33 at 1920x1080)
  assert.ok(wide.includes("  .fh .fh-fig[data-pos=d]{--fx:70;--fy:min(74cqh,var(--foot) - 6.6cqh);--lx:10%;}"));
  // WHO A TAP BELONGS TO: a picker takes taps on its body (fh-fig-hit: the middle of the button, never narrower than a
  // thumb) and on its name pill — never on the air of its wide picture, which with four standing took the taps meant
  // for the one behind it. The click is still the button's; the keyboard reaches the button as before.
  assert.ok(css.includes(".fh button.fh-fig{pointer-events:none;}") && css.includes(".fh button.fh-fig .fh-plate{pointer-events:auto;}"));
  assert.ok(css.includes(".fh .fh-fig-hit{position:absolute;top:0;bottom:0;left:50%;width:max(56%,44px);translate:-50% 0;pointer-events:auto;}"));
  assert.equal(count(html, '<i class="fh-fig-hit" aria-hidden="true"></i>'), 4, "one in each picker of the hall");
  assert.ok(/<button type="button" data-slot="3" data-pos="d"[^>]*><i class="fh-shadow" aria-hidden="true"><\/i>.*?<i class="fh-fig-hit" aria-hidden="true"><\/i><span class="fh-plate">/.test(html), "over the picture, under the pill");
  assert.ok(wide.includes('  .fh .fh-cast[data-n="4"] .fh-fig[data-pos=a]{--fx:38.5;}') && wide.includes('  .fh .fh-cast[data-n="4"] .fh-fig[data-pos=c]{--fx:27;}'));
  assert.ok(css.includes(".fh.is-arriving .fh-fig[data-pos=d]{animation-delay:1.44s;}"), "the fourth drops in last");
  // (a phone: the pills of four never run off the screen or under a shoe)
  assert.ok(css.includes('  .fh .fh-cast[data-n="4"] .fh-fig[data-pos=b] .fh-plate{translate:-20% 0;}') && css.includes('  .fh .fh-cast[data-n="4"] .fh-fig.is-shade .fh-plate b{display:none;}'));

  // THE STUDIO'S CHIPS ARE THE HALL'S PEOPLE, in the hall's order: ours by name on an open place's pill, a place that can
  // be added to as its + — and the line over them says plainly that we cast it
  assert.ok(html.includes('<button type="button" data-chip="0" class="fh-chip is-open is-ours" aria-expanded="false" aria-label="TUNDE — Recommended — tap to change">') && /data-chip="0"[^>]*><i class="fh-chip-pic" aria-hidden="true"><img src="\/avatars\/tunde_0\.jpg"[^>]*><\/i><b>TUNDE<\/b><\/button>/.test(html));
  assert.ok(html.includes('<button type="button" data-chip="1" class="fh-chip is-open is-ours" aria-expanded="false" aria-label="VALENTINA — Recommended — tap to change">'));
  assert.ok(html.includes('<button type="button" data-chip="2" class="fh-chip is-open is-add" aria-expanded="false" aria-label="Add someone">') && html.includes('<button type="button" data-chip="3" class="fh-chip is-open is-add" aria-expanded="false" aria-label="Add someone">'));
  const chips = [...html.matchAll(/data-chip="(\d)"[^>]*aria-label="([^"]*)"/g)].map((m) => m[2].split(" — ")[0]);
  const figs = [...html.matchAll(/data-slot="(\d)" data-pos="[a-d]"[^>]*aria-label="([^"]*)"/g)].map((m) => m[2].split(" — ")[0]);
  assert.deepEqual(chips, figs, "the same people, the same order");
  assert.deepEqual(figs, ["TUNDE", "VALENTINA", "Add someone", "Add someone"]);
  assert.ok(html.includes('<span class="fh-rule">Recommended — tap to change</span>') && !html.includes("Cast it from your avatars, or we cast it for you."));
  assert.ok(filled.includes('<span class="fh-rule">Cast it from your avatars, or we cast it for you.</span>'), "…once they are the customer's own picks, the rule as it was");

  // THE WORDS, in all five languages
  const said = (w: string) => assert.equal(dict.split("\n  " + JSON.stringify(w) + ": ").length - 1, 5, w);
  for (const w of ["Add someone", "Leave it empty", "we cast {names} for you"]) said(w);
  for (const w of ["Add someone", "Recommended — tap to change"]) assert.ok(view.includes(`t(${JSON.stringify(w)})`), w);
});

test("the cast revolves until the customer picks: one figure a turn, a dip of the bulb and a cross-fade — never under less motion", () => {
  const css = view.slice(view.indexOf("export const FILM_HOUSE_CSS"));
  // THE CLOCK is the hall's; the pair, and whether it revolves at all, are the page's (film-rooms.ts → revolvePair, revolves)
  assert.ok(view.includes("const revolving = !!auto?.revolving && !calm;"), "never under less motion, never in a held photograph");
  const fx = view.slice(view.indexOf("  // THE CAST REVOLVES until the customer picks"), view.indexOf("  // THE HALL, OFF THE SCREEN"));
  assert.ok(fx.includes("if (!revolving) return;") && fx.includes("}, REVOLVE_MS);") && fx.includes("}, [revolving]);"));
  // not while the tab is hidden, the hall is off the screen, the way in is playing, or the pointer is on one of them
  assert.ok(fx.includes('if (!a || document.hidden || !seenNow.current || el?.classList.contains("is-arriving") || (hotNow.current || "").startsWith("fig:")) return;'));
  // THE CHANGE: the hall's own flicker (--fh-lit), and in its dip ONE turn — the one who stood there is kept to fade out
  // (2026-12-03: a soft dip, never a flicker of its own — the owner: "flickers too frequently")
  assert.ok(fx.includes("flick.current([[0.7, 140], [0.55, 160]]);"));
  assert.ok(fx.includes("swapId = window.setTimeout(() => { setLeaving(a.stand.slice()); a.onTurn(); }, 150);"));
  assert.ok(css.includes(".fh .fh-fig-swap.is-in{animation:fhSwapIn .56s ease both;}") && css.includes(".fh .fh-fig-swap.is-out{animation:fhSwapOut .44s ease both;pointer-events:none;}"));
  assert.ok(css.includes("@keyframes fhSwapIn{from{opacity:0;}to{opacity:1;}}") && css.includes("@keyframes fhSwapOut{from{opacity:1;}to{opacity:0;}}"), "a cross-fade and nothing else: no slide, no spin");
  assert.ok(css.includes(".fh.is-still .fh-fig-swap,.fh.is-still .fh-plate-in,.fh.is-arriving .fh-plate-in{animation:none;}") && css.includes("@media(prefers-reduced-motion:reduce){.fh .fh-fig-swap,.fh .fh-plate-in{animation:none;}}"));
  // DRAWN: who steps in next is fetched before the light dips — and not at all once it has stopped, or held still
  const going = drawHouse({ pick: "told" }, { stars: [null, null, null], ...ours("tunde", "valentina") });
  assert.ok(going.includes('<img hidden="" src="/kits/omar/s-3.webp" alt="" decoding="async"/>') && going.includes('<img hidden="" src="/kits/omar/s3.webp" alt="" decoding="async"/>'));
  const stopped = drawHouse({ pick: "told" }, { stars: [null, null, null], ...ours("tunde", "valentina", { revolving: false, coming: null }) });
  assert.ok(!stopped.includes("/kits/omar/s-3.webp") && count(stopped, 'class="fh-fig is-ours"') === 2, "stopped: the two who were standing there stay, still ours until one is picked");
  assert.ok(!drawHouse({ pick: "told", still: true }, { stars: [null, null, null], ...ours("tunde", "valentina") }).includes("/kits/omar/s-3.webp"));
  // …whoever stands there at that moment is who the hall, the chips and the line above Start name
  const later = drawHouse({ pick: "told", summary: "Horror · Narrated Video · 38 seconds · we cast OMAR & MEI for you vs. a monster we pick" }, { stars: [null, null, null], ...ours("omar", "mei", { coming: kit("raj") }) });
  assert.ok(later.includes('aria-label="OMAR — Recommended — tap to change"') && later.includes('aria-label="MEI — Recommended — tap to change"') && !later.includes('alt="TUNDE"'));
  assert.equal(count(later, "we cast OMAR &amp; MEI for you vs. a monster we pick"), 1);
  // THE READ-BACK (film-rooms.ts → castSaid): ours are named, and said to be ours; picked, they are simply named
  const words = { open: "a cast we pick for you", vs: (n: string) => `vs. ${n}`, vsOpen: "vs. a monster we pick", bothOpen: "we pick the cast and the monster", ours: (n: string) => `we cast ${n} for you` };
  assert.equal(castSaid({ stars: ["TUNDE", "VALENTINA"], monster: null, ours: true }, words), "we cast TUNDE & VALENTINA for you vs. a monster we pick");
  assert.equal(castSaid({ stars: ["TUNDE", "VALENTINA"], monster: "HOWL", ours: true }, words), "we cast TUNDE & VALENTINA for you vs. HOWL");
  assert.equal(castSaid({ stars: ["TUNDE", "VALENTINA"], monster: "HOWL" }, words), "TUNDE & VALENTINA vs. HOWL");
  assert.equal(castSaid({ stars: [], monster: null, ours: true }, words), "we pick the cast and the monster", "nobody to name: as it was");
  // START SENDS THEM: the page makes whoever stands in the hall the builder's own picks before the builder is entered —
  // `filmCast` is written from those picks (pickedCast → filmCastJson), so the form carries the two names
  const start = ui.slice(ui.indexOf("  const startRoom = () => {"), ui.indexOf("  const pickStarter = "));
  assert.ok(start.includes('if (hallOn && hallIds.join(",") !== storyPick.join(",")) setStoryPick(hallIds);') && start.indexOf("setStoryPick(hallIds)") < start.indexOf("enterFormat(go.heroId, go.rung);"));
  assert.ok(ui.includes("const pickedStars = castDrawn ? [] : storyPick.map((id) => d.roster.find((r) => r.id === id)).filter("));
  assert.ok(ui.includes("?.ownPeople)).map((r) => (r === pickedMonster"));
});
