/* "DON'T KNOW" — the deck, its page, and where it is found (app/lib/dont-know.ts; app/components/DontKnowDeck.tsx;
 * app/routes/web.ideas.tsx; the lobby's card — FilmRooms.tsx; a genre house's far door — GenreHouseParts.tsx; the home's
 * pill — web._index.tsx; the two makers that take an idea brought to them — web.film.tsx, web.studio.tsx).
 *
 * The owner, 2026-12-06: "We also need a 'Don't Know' section, for people who don't know what the fuck they want to do,
 * and it will push and provide ideas for everything".
 * What these tests hold it to: every card built from what the app already has (and the two lists it copies, equal to
 * their pages); a hand that is never five of one thing, never the same card twice in a visit, the same for the same
 * seed; the moods, and who is shown what (films with the plan for films, ads with the plan for ads — or one card that
 * says how — the specials, anime and found footage an operator's); every link a real page, with `idea=1` where an idea
 * rides along and NEVER the idea's words; the idea handed over in this tab only, read once where the address asks; the
 * whole of it an operator's, behind DONT_KNOW; every word in all five languages; and only stock people anywhere. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import * as dk from "../app/lib/dont-know.ts";
import * as flowLib from "../app/lib/film-flow.ts";
import * as energyLib from "../app/lib/length-energy.ts";
import * as spinLib from "../app/lib/spin-frames.ts";
import * as roomsLib from "../app/lib/film-rooms.ts";
import { AD_ANGLES, CREATOR_IDEAS, FACELESS_CHIPS, FILM_LOOPS, FILM_MAKERS, HOUSE_PLATES, MOODS, NICHES, PRESENTER_IDEAS, TALL_STILLS, adCards, canSee, dealIdeas, deckFor, deckWords, diceOf, draftCard, ideaDeck, ideaRooms, spinPool, wingIdeas, type DeckCard, type Viewer } from "../app/lib/dont-know.ts";
import { HERO_STARTERS } from "../app/lib/idea-route.ts";
import { ROOM_ORDER, ROOM_STARTERS, ROOM_SHAPES, defaultOption, filmRooms, roomOf, roomStarters } from "../app/lib/film-rooms.ts";
import { FILM_HEROES, heroShelves, CAUGHT_ON_CAM } from "../app/lib/film-heroes.ts";
import { TOLD_ONLY, dealStarters, startersOf } from "../app/lib/film-genres.ts";
import { ANIME_STYLES } from "../app/lib/anime-styles.ts";
import { TAKE_IDEAS } from "../app/lib/take.ts";
import { GENRE_HOUSES, houseUp } from "../app/lib/film-houses.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (...p: string[]) => fs.readFileSync(path.join(root, ...p), "utf8").replace(/\r\n/g, "\n");
const exists = (...p: string[]) => fs.existsSync(path.join(root, ...p));
const count = (hay: string, needle: string) => hay.split(needle).length - 1;
const between = (s: string, a: string, b: string) => { const i = s.indexOf(a); return i < 0 ? "" : s.slice(i, s.indexOf(b, i)); };
const dict = read("app", "lib", "ui-i18n-dict.ts");
const film = read("app", "routes", "web.film.tsx");
const studio = read("app", "routes", "web.studio.tsx");
const home = read("app", "routes", "web._index.tsx");
const page = read("app", "routes", "web.ideas.tsx");
const deckView = read("app", "components", "DontKnowDeck.tsx");
const lobby = read("app", "components", "film", "FilmRooms.tsx");
const parts = read("app", "components", "film", "GenreHouseParts.tsx");
const houseView = read("app", "components", "film", "HorrorHouse.tsx");

// (TEST data: a fake product, never a real shop's)
const PRODUCT = { title: "TEST Blue Mug", imageUrl: "/test/blue-mug.jpg" };
const OPERATOR: Viewer = { admin: true, canFilm: true, ads: true, specials: true, products: [PRODUCT] };
const MEMBER: Viewer = { admin: false, canFilm: true, ads: true, specials: false, products: [PRODUCT] };
const VIEWERS: Array<[string, Viewer]> = [["operator", OPERATOR], ["member", MEMBER], ["member, no ads plan", { ...MEMBER, ads: false }], ["member, no products", { ...MEMBER, products: [] }], ["member, no films", { ...MEMBER, canFilm: false }]];

test("the deck is built from what the app already has — every list, every card once", () => {
  const deck = ideaDeck();
  const by = (m: string) => deck.filter((c) => c.maker === m);
  const rooms = ideaRooms();
  const genres = rooms.filter((r) => r.kind === "genre");
  assert.equal(genres.length, 10, "the ten story genres, Horror among them");
  // the story genres: every starter of each, into its own room (Action's are those an acted film can film)
  for (const r of genres) {
    const op = defaultOption(r)!;
    const cards = by("film").filter((c) => c.house === r.key);
    assert.deepEqual(cards.map((c) => c.idea), [...startersOf(op.tmpl, { acted: op.acted })], r.key);
    for (const c of cards) assert.equal(c.href, `/web/film?room=${r.key}&idea=1`, c.key);
  }
  assert.equal(by("film").length, genres.reduce((n, r) => n + startersOf(defaultOption(r)!.tmpl, { acted: defaultOption(r)!.acted }).length, 0));
  // kids: the cartoon's own and the room's (one a sing-along); music: the room's; anime: a style each; the cam room's
  assert.equal(by("kids").length, startersOf("kidstv").length + HERO_STARTERS.only.filter((s) => s.route.heroId === "kidstv").length + ROOM_STARTERS.kids.length);
  assert.deepEqual(by("music").map((c) => c.idea), [...HERO_STARTERS.only.filter((s) => s.route.heroId === "musicvideo").map((s) => s.text), ...ROOM_STARTERS.music]);
  assert.deepEqual(by("anime").map((c) => c.key), ANIME_STYLES.map((s) => `anime:${s.key}`));
  assert.deepEqual(by("cam").map((c) => c.idea), [...HERO_STARTERS.only.filter((s) => s.route.way === "cam").map((s) => s.text), ...ROOM_STARTERS.cam]);
  // found footage's own scares; the genre houses' specials (all but Drama's teller, which is not an idea)
  assert.deepEqual(by("footage").map((c) => c.key), TAKE_IDEAS.map((s) => `footage:${s.key}`));
  const specials = Object.entries(GENRE_HOUSES).flatMap(([k, s]) => (s.special?.items || []).filter((i) => i.go.kind !== "teller").map((i) => `special:${k}:${i.key}`));
  assert.deepEqual(by("special").map((c) => c.key), specials);
  // the deck's own lists, and the two it copies
  assert.equal(by("creator").length, CREATOR_IDEAS.length + FACELESS_CHIPS.length);
  assert.deepEqual(by("cast").map((c) => c.idea), [...PRESENTER_IDEAS]);
  assert.deepEqual(by("autopost").map((c) => c.idea), [...NICHES]);
  assert.equal(AD_ANGLES.length, 8);
  assert.deepEqual([...new Set(CREATOR_IDEAS.map((c) => c.kind))].sort(), ["create", "faceless", "music", "video"], "a picture, a video, a song, a faceless video");
  assert.equal(PRESENTER_IDEAS.length, 4);
  // every card once
  const all = [...deck, ...adCards(OPERATOR), ...adCards({ ads: false, products: [] }), ...adCards({ ads: true, products: [] })];
  assert.equal(new Set(all.map((c) => c.key)).size, all.length, "no key twice");
  assert.ok(deck.length >= 150, `${deck.length} cards before the shop's own ads`);
});

test("the two copied lists are their pages' own — and the pictures are the Movie Maker's own, at its own versions", () => {
  const niches = /const NICHES = (\[[^\]]+\]);/.exec(read("app", "routes", "web.channels.tsx"));
  assert.ok(niches);
  assert.deepEqual([...NICHES], JSON.parse(niches![1]), "the channels' NICHES");
  const chips = /\{isFaceless && \(\s*<div className="ws-chips"[^>]*>\s*\{(\[[^\]]+\])\.map/.exec(studio);
  assert.ok(chips, "the faceless describe box's chips");
  assert.deepEqual([...FACELESS_CHIPS], JSON.parse(chips![1]));
  const tall = /const TALL_STILLS = new Set\((\[[^\]]+\])\);/.exec(film);
  assert.ok(tall);
  assert.deepEqual([...TALL_STILLS].sort(), (JSON.parse(tall![1]) as string[]).sort(), "the stills that have a tall cut");
  assert.ok(film.includes("const STILL_V = 11;") && film.includes("const LOOP_V = 8;"), "the Movie Maker's versions: ?v=9 for a still, ?v=6 for a loop");
  for (const m of FILM_LOOPS) assert.ok(exists("public", "landing", `film-loop-${m}-tall.mp4`), m);
  // every picture and clip a card names is on disk (the shop's own product photos are the shop's)
  const local = (u: string) => u.split("?")[0].replace(/^\//, "").split("/");
  for (const c of [...ideaDeck(), ...adCards({ ads: false, products: [] }), ...adCards({ ads: true, products: [] })]) {
    assert.ok(exists("public", ...local(c.still)), `${c.key}: ${c.still}`);
    if (c.clip) assert.ok(exists("public", ...local(c.clip)), `${c.key}: ${c.clip}`);
  }
  for (const p of HOUSE_PLATES) assert.ok(exists("public", ...local(p)), p);
  assert.equal(HOUSE_PLATES.length, 1 + Object.keys(GENRE_HOUSES).length, "Horror's plate and every genre house's");
});

test("the dice are film-genres.ts's own: the same seed deals the same starters", () => {
  for (const seed of [0, 1, 7919, 20428, 123456789]) {
    const left = [...startersOf("comedy")];
    const dice = diceOf(seed);
    const mine: string[] = [];
    while (left.length) mine.push(left.splice(Math.min(left.length - 1, Math.floor(dice() * left.length)), 1)[0]);
    assert.deepEqual(mine, dealStarters("comedy", seed, 8), String(seed));
  }
});

test("a hand: five, of five different makers where there are five, the same for a seed — and never a card twice in a visit", () => {
  for (const [name, v] of VIEWERS) {
    const cards = deckFor(v);
    for (let seed = 1; seed <= 40; seed++) {
      const hand = dealIdeas(cards, { seed });
      assert.equal(hand.length, 5, `${name} ${seed}`);
      assert.deepEqual(dealIdeas(cards, { seed }).map((c) => c.key), hand.map((c) => c.key), "the same seed, the same hand");
      const makers = new Set(hand.map((c) => c.maker));
      assert.ok(makers.size >= 3, `${name} ${seed}: the first five come from ${makers.size} makers`);
      if (v.canFilm) assert.equal(hand[0].maker, "film", `${name}: the Movie Maker leads`);
    }
    assert.notDeepEqual(dealIdeas(cards, { seed: 3 }).map((c) => c.key), dealIdeas(cards, { seed: 4 }).map((c) => c.key), "the next seed, another hand");
    // "Pitch me more" until the deck is seen whole: nothing comes back
    const seen = new Set<string>();
    for (let seed = 100; ; seed++) {
      const hand = dealIdeas(cards, { seed, seen });
      if (!hand.length) break;
      for (const c of hand) { assert.ok(!seen.has(c.key), `${name}: ${c.key} came back`); seen.add(c.key); }
    }
    assert.equal(seen.size, cards.length, `${name}: every card is dealt once`);
  }
});

test("the moods: each chip deals only its own — 'Sell my products' only ads, and never an empty deck", () => {
  const cards = deckFor(OPERATOR);
  const of = (m: string) => cards.filter((c) => c.moods.includes(m as never));
  for (const m of MOODS.filter((x) => x.key !== "all")) {
    assert.ok(of(m.key).length > 0, `${m.key} has cards`);
    for (let seed = 1; seed <= 12; seed++) for (const c of dealIdeas(cards, { seed, mood: m.key })) assert.ok(c.moods.includes(m.key), `${m.key}: ${c.key}`);
  }
  const houses = (m: string) => [...new Set(of(m).filter((c) => c.house).map((c) => c.house))].sort();
  // (Mystery is a puzzle, not a scare: "Scare me" opened on a cosy gallery mystery — the review of 2026-12-06)
  assert.deepEqual(houses("scare"), ["horror", "thriller"]);
  assert.deepEqual(houses("laugh"), ["comedy"]);
  assert.deepEqual(houses("feel"), ["drama", "moral", "romance"]);
  assert.deepEqual(houses("mind"), ["action", "fantasy", "mystery", "scifi"]);
  for (let seed = 1; seed <= 40; seed++) {
    const lead = dealIdeas(cards, { seed, mood: "scare" })[0];
    assert.ok(lead.house === "horror" || lead.house === "thriller" || ["cam", "footage"].includes(lead.maker), `"Scare me" opens on a scare: ${lead.key}`);
  }
  assert.ok(of("scare").some((c) => c.maker === "footage") && of("scare").some((c) => c.maker === "cam"), "Caught on camera scares");
  assert.ok(of("laugh").some((c) => c.key === "special:comedy:fridge") && of("laugh").some((c) => c.maker === "kids") && of("laugh").some((c) => c.maker === "creator"));
  assert.ok(of("kids").some((c) => c.key === "kids:sing") && of("kids").some((c) => c.house === "moral"));
  assert.ok(of("mind").some((c) => c.maker === "anime"));
  assert.deepEqual([...new Set(of("daily").map((c) => c.maker))].sort(), ["autopost", "creator"]);
  assert.ok(of("daily").filter((c) => c.maker === "creator").every((c) => c.href.startsWith("/web/studio?do=faceless")), "faceless, every day");
  assert.deepEqual([...new Set(of("sell").map((c) => c.maker))], ["ads"]);
  // without the plan for ads: the one locked card; with it and no product: the one card that brings them in
  assert.deepEqual(dealIdeas(deckFor({ ...MEMBER, ads: false }), { seed: 1, mood: "sell" }).map((c) => c.key), ["ads:locked"]);
  assert.deepEqual(dealIdeas(deckFor({ ...MEMBER, products: [] }), { seed: 1, mood: "sell" }).map((c) => c.key), ["ads:import"]);
  // the spin: a film in one of the houses on Everything; an ad on "Sell my products"
  assert.ok(spinPool(cards, "all").every((c) => c.maker === "film"));
  assert.ok(spinPool(cards, "sell").every((c) => c.maker === "ads" && !c.locked));
  assert.ok(spinPool(deckFor({ ...MEMBER, canFilm: false }), "all").length > 0, "no films: the spin still lands somewhere");
});

test("who is shown what: films with the plan for films, ads with the plan for ads, the specials, anime and found footage an operator's", () => {
  const member = deckFor(MEMBER);
  for (const c of member) assert.ok(!c.admin && !["special", "anime", "cam", "footage"].includes(c.maker), `a member is not pitched ${c.key}`);
  assert.ok(member.some((c) => c.maker === "film") && member.some((c) => c.maker === "kids") && member.some((c) => c.maker === "music"));
  assert.ok(deckFor({ ...MEMBER, canFilm: false }).every((c) => !FILM_MAKERS.includes(c.maker)), "no films without the plan for films");
  assert.deepEqual(deckFor({ ...MEMBER, ads: false }).filter((c) => c.maker === "ads").map((c) => c.key), ["ads:locked"]);
  assert.deepEqual(deckFor({ ...MEMBER, products: [] }).filter((c) => c.maker === "ads").map((c) => c.key), ["ads:import"]);
  const ads = deckFor(MEMBER).filter((c) => c.maker === "ads");
  assert.equal(ads.length, AD_ANGLES.length, "one product, every angle");
  assert.ok(ads.every((c) => c.whose === PRODUCT.title && c.still === PRODUCT.imageUrl), "the product's own name and photo");
  assert.ok(deckFor({ ...OPERATOR, specials: false }).every((c) => c.maker !== "special"), "the specials switched off: none");
  const op = deckFor(OPERATOR);
  for (const m of ["special", "anime", "cam", "footage"]) assert.ok(op.some((c) => c.maker === m), `an operator is pitched ${m}`);
  assert.equal(canSee({ ...op[0], admin: true }, MEMBER), false);
  // a product with no photo is no ad (six products at most)
  const many = Array.from({ length: 9 }, (_, i) => ({ title: `TEST Product ${i}`, imageUrl: i === 0 ? "" : `/test/p${i}.jpg` }));
  const sold = adCards({ ads: true, products: many });
  assert.equal(new Set(sold.map((c) => c.whose)).size, 6);
  assert.ok(!sold.some((c) => c.whose === "TEST Product 0"));
});

test("every link is a real page — `idea=1` where an idea rides along, the idea's words NEVER — and none is the parked Create hub", () => {
  const rooms = ideaRooms();
  const cards = [...deckFor(OPERATOR), ...adCards({ ads: false, products: [] }), ...adCards({ ads: true, products: [] }), draftCard("horror", "TEST · The Last Shift")!];
  const routeOf = (href: string) => { const p = href.split(/[?#]/)[0]; return p === "/web" ? "web._index.tsx" : `${p.slice(1).replace(/\//g, ".")}.tsx`; };
  for (const c of cards) {
    assert.ok(exists("app", "routes", routeOf(c.href)), `${c.key}: ${c.href}`);
    assert.ok(!c.href.startsWith("/web/create"), `${c.key}: never the parked Create hub`);
    assert.ok(!/prompt=|topic=|[?&]idea=(?!1(?:&|$))/.test(c.href), `${c.key}: ${c.href}`);
    const words = c.idea.toLowerCase();
    assert.ok(!decodeURIComponent(c.href).toLowerCase().includes(words.slice(0, 14)), `${c.key}: its words are not in its address`);
    const q = new URL(c.href, "https://x.test").searchParams;
    // (the Movie Maker and the Studio read an idea only where the address says `idea=1`; Found Footage has always read
    //  its handoff on arriving, and its links — the houses' specials' own — carry no flag: film-genre-houses.test.ts)
    if (c.href.startsWith("/web/film?") || c.href.startsWith("/web/studio?") || c.href.startsWith("/web/ads?")) assert.equal(c.handoff, q.get("idea") === "1", `${c.key}: an idea that rides along says so`);
    else assert.equal(q.get("idea"), null, c.key);
    if (c.href.startsWith("/web/film")) {
      const r = roomOf(rooms, q.get("room"));
      assert.ok(r, `${c.key}: a room`);
      if (q.get("pick")) assert.ok(r!.options.some((o) => o.key === q.get("pick")), `${c.key}: ${q.get("pick")} is the room's own`);
    }
    if (c.href.startsWith("/web/found-footage")) {
      // (any camera the builder reads from its address — the four cards' and "No overlay", the specials' helmet cams, 2026-12-07)
      assert.ok(CAUGHT_ON_CAM.cameras.some((x) => x.key === q.get("camera")) || q.get("camera") === "bare", c.key);
      if (q.get("scare")) assert.equal(c.handoff, false, `${c.key}: a set premise is never replaced by words`);
    }
    // (the Ad Maker is its own page since 12-30: /web/ads, and every card of it is the marketing side)
    if (c.href.startsWith("/web/ads")) assert.ok(c.mode === "marketing" && ["image", "video", "import"].includes(String(q.get("tab"))), c.key);
    if (c.href.startsWith("/web/studio")) {
      assert.ok(["create", "video", "music", "faceless", null].includes(q.get("do")) && ["image", "video", "import", null].includes(q.get("tab")), c.key);
      assert.ok(c.mode === (q.get("do") ? "casual" : "marketing"), `${c.key}: the Studio's side`);
    }
    if (!c.handoff) assert.ok(c.cta || c.href.startsWith("/web/found-footage") || c.href.startsWith("/web/film?room=") || c.own, `${c.key}: a page that takes no words says what it opens`);
  }
  // pages that take no words yet say so on the button
  assert.ok(cards.filter((c) => c.href.startsWith("/web/channels") || c.href.startsWith("/web/presenters")).every((c) => !c.handoff && /^Open /.test(c.cta || "")));
});

test("the handoff: the page puts the idea in this tab, sets the Studio's side and goes — the makers read it once, where the address asks", () => {
  const make = between(page, "  const make = (c: DeckCard) => {", "  };");
  assert.ok(make.includes("if (c.handoff && !c.own) { try { window.sessionStorage.setItem(IDEA_HANDOFF_KEY, packHandoff(t(c.idea), Date.now())); }"));
  assert.ok(make.includes("if (c.mode) setMode(c.mode);") && make.includes("navigate(c.href);"));
  assert.ok(!/encodeURIComponent|prompt=|\?idea=|&idea=/.test(make), "never words in an address");
  // the Movie Maker: under idea=1 only, read once and removed, the room's own pick, the address tidied THROUGH the router
  const filmReader = between(film, "  const ideaBrought = useRef(false);", "  }, []); // eslint-disable-line react-hooks/exhaustive-deps");
  assert.ok(filmReader.includes('if (ideaBrought.current || searchParams.get("idea") !== "1") return;'));
  assert.ok(filmReader.includes("const brought = readHandoff(window.sessionStorage.getItem(IDEA_HANDOFF_KEY), Date.now(), IDEA_MAX);") && filmReader.includes("window.sessionStorage.removeItem(IDEA_HANDOFF_KEY);"));
  assert.ok(filmReader.indexOf("readHandoff(") < filmReader.indexOf("removeItem(") && filmReader.includes("if (brought) setTopic(brought.slice(0, IDEA_MAX));"));
  assert.ok(filmReader.includes("if (r && want && r.options.some((op) => op.key === want)) setRoomPick(want);"), "a pick is one of the room's own");
  assert.ok(filmReader.includes("navigate({ search: rest.toString() ? `?${rest.toString()}` : \"\" }, { replace: true, preventScrollReset: true });") && !filmReader.includes("replaceState"));
  assert.equal(count(film, "readHandoff("), 1);
  // the Studio: the same, into its describe box
  const studioReader = between(studio, "  const ideaBrought = useRef(false);", "  }, []); // eslint-disable-line react-hooks/exhaustive-deps");
  assert.ok(studioReader.includes('if (ideaBrought.current || searchParams.get("idea") !== "1") return;'));
  assert.ok(studioReader.includes("readHandoff(window.sessionStorage.getItem(IDEA_HANDOFF_KEY), Date.now())") && studioReader.includes("window.sessionStorage.removeItem(IDEA_HANDOFF_KEY);"));
  assert.ok(studioReader.includes("if (brought) setDirection(brought.slice(0, 300));") && studioReader.includes("{ replace: true, preventScrollReset: true }") && !studioReader.includes("replaceState"));
  assert.ok(studio.includes('const [direction, setDirection] = useState(searchParams.get("prompt") || "");'), "?prompt= still read as it was");
});

test("an operator's only, behind DONT_KNOW: the page, the lobby's card, the home's pill — a member's pages are what they were", () => {
  assert.ok(page.includes('if (!switchOn(process.env.DONT_KNOW)) throw new Response("Not found", { status: 404 });'));
  assert.ok(page.indexOf("throw new Response(\"Not found\"") < page.indexOf("db.catalogProduct.findMany("), "nothing is read for anyone else");
  assert.ok(page.includes('asMember: url.searchParams.get("as") === "member",'), "?as=member: only an operator ever reaches it");
  assert.equal(count(film, "dontKnow: switchOn(process.env.DONT_KNOW),"), 1);
  assert.equal(count(home, "dontKnow: switchOn(process.env.DONT_KNOW),"), 1);
  assert.ok(home.includes('{d.dontKnow ? <Link className="wd-dk" to="/web/ideas">'), "the pill only where the loader says");
  assert.ok(film.includes("dontKnow={d.dontKnow ? { onOpen: () => navigate(\"/web/ideas\") } : null}"), "the Premiere's ? case (2026-12-21)");
  assert.ok(film.includes("const houseIdeas = genreScene && room && d.dontKnow ? wingIdeas(room.key, rooms, d.day, { houses: d.genreHouses, specials: d.genreSpecials, pick: roomPick }) : null;"), "dealt for the telling picked in the studio");
  // the house is handed its ideas — on the house only, never the plain room
  const sw = between(film, "<FilmHouse key={room.key} room={room}", "casting={roomCasting} summary={roomSummary} t={t} />");
  const plain = between(film, "<FilmRoom key={room.key} room={room}", "casting={roomCasting} summary={roomSummary} t={t} />");
  assert.ok(sw.includes("teller={tellerRow} ideas={houseIdeas}") && !plain.includes("ideas="));
  // the lobby's card is a prop, not a room: the rooms and their order are what they were
  assert.deepEqual([...ROOM_ORDER], ["horror", "cam", "anime", "drama", "comedy", "thriller", "romance", "fantasy", "scifi", "action", "mystery", "moral", "kids", "music"]);
  assert.ok(lobby.includes('<a href="/web/ideas" className="fr-door fr-dk"'), "its link is the page's own address, written out");
  assert.equal(count(lobby, "href={c.href}"), 1);
  // the page never links the parked Create hub, and the deck itself stores, fetches and sends nothing
  for (const src of [page, deckView, read("app", "lib", "dont-know.ts")]) assert.ok(!src.includes("/web/create"));
  assert.ok(!/sessionStorage|localStorage|fetch\(|<form|<Form|\.submit\(|useFetcher/.test(deckView), "the deck draws and reports taps");
  const lib = read("app", "lib", "dont-know.ts").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
  assert.ok(!/\.server|fetch\(|sessionStorage|localStorage|document\.|Date\.now|Math\.random/.test(lib), "the deck's lib is pure");
});

test("the deck's sheet: phone first — every rule its own, taps 44px and up, nothing under 10.5px, and less motion stills it", () => {
  const css = (/export const DONT_KNOW_CSS = `([\s\S]*?)`;/.exec(deckView) || [])[1] || "";
  assert.ok(css.length > 2000);
  const flat = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/@keyframes [A-Za-z]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, "").replace(/@media[^{]*\{/g, "{");
  const selectors = [...flat.matchAll(/(?:^|[{};])\s*([^{}@;][^{}]*?)\{/g)].map((m) => m[1].trim()).filter(Boolean);
  assert.ok(selectors.length > 40);
  for (const sel of selectors) for (const one of sel.split(",")) assert.ok(/^\.dk[ .:]|^\.dk$|^\.dk\{/.test(one.trim()) || one.trim() === ".dk", `a rule that is not the deck's: ${one}`);
  const rule = (sel: string) => { const i = css.indexOf(sel + "{"); return i < 0 ? "" : css.slice(i, css.indexOf("}", i)); };
  for (const sel of [".dk .dk-back", ".dk .dk-mood"]) assert.ok(/min-height:44px/.test(rule(sel)), sel);
  assert.ok(/min-height:48px/.test(rule(".dk .dk-make")) && /min-height:52px/.test(rule(".dk .dk-more,.dk .dk-pick")));
  for (const m of css.matchAll(/font:\s*\d+\s+([\d.]+)px|font-size:([\d.]+)px/g)) assert.ok(Number(m[1] || m[2]) >= 10.5, m[0]);
  assert.ok(css.includes("@media(prefers-reduced-motion:reduce){.dk *,.dk *::before,.dk *::after{animation:none !important;transition:none !important;}}"));
  assert.ok(css.includes(".dk .dk-moods{display:flex;gap:8px;overflow-x:auto;"), "the moods scroll inside themselves");
  assert.ok(css.includes("@media(max-width:760px){.dk .dk-deck{margin-inline:calc(50% - 50vw);"), "a phone's deck bleeds to the screen's edges, and only a phone's");
  // (a 390 x 844 phone: both ways on in the first screen — the picture gives way; the push is a bubble ON them; the
  //  whole pitch is shown, never cut mid-sentence; the line under the name is balanced — the review of 2026-12-06)
  assert.ok(css.includes("@media(max-width:479px){.dk .dk-pic{max-height:min(375px,25svh);}}"));
  assert.ok(/\.dk \.dk-line\{[^}]*text-wrap:balance/.test(css));
  assert.ok(!/\.dk \.dk-idea\{[^}]*line-clamp/.test(css), "the whole pitch");
  assert.ok(/<div className="dk-acts">[\s\S]*?\{nudge \? <p className="dk-push" role="status">[\s\S]*?<\/div>/.test(deckView), "the push is said on the buttons");
  assert.ok(/\.dk \.dk-push\{position:absolute;[^}]*pointer-events:none;/.test(css), "…covering nothing that can be tapped");
  assert.equal(count(deckView, "<video"), 1, "one clip, played only while its card is the one looked at");
  assert.ok(deckView.includes('preload="none"') && !/autoPlay/.test(deckView));
  // the lobby's card: the lobby's own sheet's rules, and still under less motion
  const lobbyCss = lobby.slice(lobby.indexOf("export const FILM_ROOMS_CSS"));
  assert.ok(lobbyCss.includes(".fr .fr-dk-pics img:first-child{opacity:1;animation:none;}") && lobbyCss.includes("@keyframes frDkFlip{"));
  // the home's pill: a tap target, and still under less motion
  assert.ok(/\.wd-dk\{[^}]*min-height:44px/.test(home) && home.includes("@media(prefers-reduced-motion:reduce){.wd-dk::after{animation:none;display:none;}}"));
});

test("a genre house's far door: four ideas — its own (never the studio's three), its special's, another house's", () => {
  const rooms = filmRooms(heroShelves([...FILM_HEROES], { still: true }), { lyric: true, cam: true });
  houseUp(rooms, Object.keys(GENRE_HOUSES));
  const houses = Object.keys(GENRE_HOUSES);
  for (const key of houses) for (const day of [20400, 20401, 20428, 20555]) {
    const ideas = wingIdeas(key, rooms, day, { houses, specials: true });
    assert.equal(ideas.length, 4, `${key} ${day}`);
    const room = roomOf(rooms, key)!;
    const today = roomStarters(room, defaultOption(room)!.key, day);
    const own = ideas.filter((c) => c.key.startsWith("idea:"));
    // (a format room — Anime, Kids, Music — has one picture of its own: its hall's photograph)
    // (a format room's own may be one of the studio's when it has no other — Music has three starters, all in the studio)
    assert.ok(own.length >= (room.kind === "genre" ? 2 : 1) && own.every((c) => c.go.kind === "box" && (room.kind !== "genre" || !today.includes(c.idea!))), `${key}: its own, never one of the studio's`);
    const sp = ideas.filter((c) => !c.key.startsWith("idea:") && !c.from);
    assert.equal(sp.length, 1);
    assert.ok(GENRE_HOUSES[key].special!.items.includes(sp[0]) && sp[0].go.kind !== "teller", `${key}: one of its special's`);
    const other = ideas.find((c) => c.from)!;
    assert.ok(other && other.go.kind === "walk" && other.go.room !== key, `${key}: another house`);
    const r = roomOf(rooms, (other.go as { room: string }).room)!;
    assert.ok(["genre", "anime", "kids", "music"].includes(r.kind) && r.options.some((o) => o.key === (other.go as { pick: string }).pick) && other.from!.name === r.name && other.from!.line === r.line);
  }
  // the specials switched off: still four, none of the special's
  const off = wingIdeas("comedy", rooms, 20428, { houses, specials: false });
  assert.equal(off.length, 4);
  assert.ok(off.every((c) => c.key.startsWith("idea:") || c.from));
  // each house sends you somewhere else today
  assert.ok(new Set(houses.map((k) => wingIdeas(k, rooms, 20428, { houses, specials: true }).find((c) => c.from)!.go.kind === "walk" && (wingIdeas(k, rooms, 20428, { houses, specials: true }).find((c) => c.from)!.go as { room: string }).room)).size > 3);
  // (Kids is a house now — 2026-12-07 — and has a wing; a room the page does not have still has none)
  assert.equal(wingIdeas("kids", rooms, 1, { houses, specials: true }).length, 4);
  assert.deepEqual(wingIdeas("nope", rooms, 1, { houses, specials: true }), []);
});

/* ---- THE REVIEW OF 2026-12-06: the pictures, the telling picked, the Video ad ---- */
// (the wide stills that are three panels side by side, and the stills with another film's words burnt into them)
const STRIPS = ["animeblade", "animedream", "animeink", "animeneon", "animepastel", "animequest", "animeretro", "animesky", "comedystory", "fantasystory", "horrorstory", "moralstory", "mysterystory", "romancestory", "scifistory", "shortstory", "thrillerstory"];
const WORDED = ["horrorstory", "moralstory", "shortstory", "lyricvideo"];
const bare = (u: string) => u.split("?")[0];
const isStrip = (u: string) => STRIPS.some((m) => bare(u) === `/landing/film-still-${m}.jpg`);
const isWorded = (u: string) => WORDED.some((m) => bare(u).startsWith(`/landing/film-still-${m}`));

test("a wing: every card its own picture — for every house, day, telling and switch — and no special shows one picture twice", () => {
  const rooms = filmRooms(heroShelves([...FILM_HEROES], { still: true }), { lyric: true, cam: true });
  houseUp(rooms, Object.keys(GENRE_HOUSES));
  const houses = Object.keys(GENRE_HOUSES);
  for (const key of houses) {
    const picks = [null, ...roomOf(rooms, key)!.options.map((o) => o.key)];
    for (let day = 20400; day < 20460; day++) for (const specials of [true, false]) for (const pick of picks) {
      const ideas = wingIdeas(key, rooms, day, { houses, specials, pick });
      const at = `${key} ${day} ${specials ? "specials" : "no specials"} ${pick}`;
      assert.equal(ideas.length, 4, at);
      assert.equal(new Set(ideas.map((c) => bare(c.still))).size, 4, `${at}: ${ideas.map((c) => c.still).join(" ")}`);
      // (…nor the same picture by another cut: a still and its tall cut, a card cut and what it was cut from)
      assert.equal(new Set(ideas.map((c) => dk.picOf(c.still))).size, 4, `${at}: ${ideas.map((c) => dk.picOf(c.still)).join(" ")}`);
      // "Or try X" is never on a photograph another card here already shows
      for (const c of ideas.filter((x) => x.from)) assert.equal(c.still, dk.plateOf((c.go as { room: string }).room), at);
      // the house's own: never a three-panel strip, never another film's words
      for (const c of ideas.filter((x) => x.key.startsWith("idea:"))) assert.ok(!isStrip(c.still) && !isWorded(c.still), `${at}: ${c.still}`);
    }
  }
  for (const key of houses) {
    const items = GENRE_HOUSES[key].special!.items;
    assert.equal(new Set(items.map((i) => bare(i.still))).size, items.length, `${key}: its special's cards`);
    assert.equal(new Set(items.map((i) => dk.picOf(i.still))).size, items.length, `${key}: its special's cards, by picture`);
    for (const i of items) assert.ok(!isStrip(i.still) && !isWorded(i.still), `${key}/${i.key}: ${i.still}`);
  }
  // (the duels moved to Anime with their three pictures; every new card of 2026-12-07 is its own drawn picture)
  assert.equal(new Set(GENRE_HOUSES.anime.special!.items.map((i) => i.still)).size, 3);
  for (const key of houses) for (const i of GENRE_HOUSES[key].special!.items.filter((x) => x.still.startsWith("/film-rooms/special/"))) assert.equal(i.still, `/film-rooms/special/${key}-${i.key}.jpg`);
  // every card cut is on disk, and named as a card's own
  for (const p of fs.readdirSync(path.join(root, "public", "landing")).filter((f) => f.startsWith("card-"))) assert.ok(/^card-[a-z-]+\.jpg$/.test(p), p);
});

test("a film card shows its GENRE, never another film's story: its house's photograph or its poster — no strip, no burnt-in words", () => {
  const rooms = ideaRooms();
  const deck = [...ideaDeck(), draftCard("drama", "TEST · The Last Shift")!, draftCard("horror", "TEST · The Last Shift")!];
  for (const r of rooms.filter((x) => x.kind === "genre")) {
    const poster = (r.options.find((o) => o.acted) || r.options[0]).media;
    const allowed = new Set([dk.plateOf(r.key), `/landing/film-still-${poster}${TALL_STILLS.has(poster) ? "-tall" : ""}.jpg`]);
    const films = deck.filter((c) => c.maker === "film" && c.house === r.key);
    assert.ok(films.length > 0, r.key);
    for (const c of films) assert.ok(allowed.has(bare(c.still)), `${c.key}: ${c.still}`);
    // (both pictures are dealt: a hand of the genre is not one picture over and over)
    assert.equal(new Set(films.filter((c) => !c.own).map((c) => bare(c.still))).size, 2, r.key);
  }
  for (const c of deck) assert.ok(!isStrip(c.still) && !isWorded(c.still), `${c.key}: ${c.still}`);
  // a clip only with its own picture: the hall's loop with Horror's photograph, the poster's loop with the poster
  for (const c of deck.filter((x) => x.maker === "film" && x.clip)) {
    if (bare(c.still).startsWith("/film-rooms/")) assert.equal(bare(c.clip!), bare(c.still).replace(/\.jpg$/, ".mp4"), c.key);
    else assert.ok(bare(c.clip!).includes(bare(c.still).replace(/^\/landing\/film-still-|(-tall)?\.jpg$/g, "")), c.key);
  }
});

test("the wing is dealt for the telling picked: on an Acted Film, nothing only a narrator can tell, and never the studio's three", () => {
  const rooms = filmRooms(heroShelves([...FILM_HEROES], { still: true }), { lyric: true, cam: true });
  houseUp(rooms, Object.keys(GENRE_HOUSES));
  const houses = Object.keys(GENRE_HOUSES);
  for (const key of houses) {
    const room = roomOf(rooms, key)!;
    for (const pick of room.options.map((o) => o.key)) for (let day = 20000; day < 20400; day += 7) {
      const op = room.options.find((o) => o.key === pick)!;
      const today = roomStarters(room, pick, day);
      for (const c of wingIdeas(key, rooms, day, { houses, specials: true, pick }).filter((x) => x.key.startsWith("idea:"))) {
        if (op.acted) assert.ok(!TOLD_ONLY.has(c.idea!), `${key} ${pick} ${day}: "${c.idea}" is one an acted film cannot film`);
        if (room.kind === "genre") assert.ok(!today.includes(c.idea!), `${key} ${pick} ${day}: "${c.idea}" is one of the studio's three`);
      }
    }
  }
});

test("a \"Video ad\" card opens the VIDEO ad: the Studio's product pre-select keeps the tab the link asked for", () => {
  const pre = between(studio, "const didPreselectRef = useRef(false);", "// WHAT IS ON SCREEN, NOT WHAT IS IN THE DATABASE.");
  assert.ok(pre.includes("const asked = searchParams.get(\"tab\");\n    if (asked !== \"video\") {\n      setTab(\"image\");\n      setImageMode(\"product\");\n    }"));
  assert.ok(pre.includes("setProductTitle(hit.title);") && pre.includes("setImageUrl(hit.imageUrl || \"\");") && pre.includes("setPickedUrl(hit.url);") && pre.includes("setProdSource(\"store\");"), "the product is picked on either tab");
  assert.ok(/\(\["video", "image", "music", "faceless", "blog", "import"\] as const\)\.find\(\(t\) => t === searchParams\.get\("tab"\)\)/.test(studio), "?tab=video opens the Video tab");
  for (const c of adCards({ ads: true, products: [PRODUCT] })) {
    const q = new URL(c.href, "https://x.test").searchParams;
    assert.equal(q.get("tab"), c.how === "Video ad" ? "video" : "image", c.key);
  }
  // (the locked card promises no speed: the Studio's own words for a video are "a few minutes")
  assert.equal(adCards({ ads: false, products: [] })[0].idea, "Ads for your own products, made for you");
});

/* ---- the real pieces, transpiled and drawn by React's server renderer (as tests/genre-house-page.test.ts does) ---- */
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
const say = (s: string, p?: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(p?.[k] ?? `{${k}}`));
const nothing = () => {};
const kitsStub = { spinFrame: (s: { base: string }, i: number) => `${s.base}s${i}.webp` };
const deckMod = loadTsx(["app", "components", "DontKnowDeck.tsx"], { "../lib/dont-know": dk }) as { IdeasBoard: unknown; HAND: number };
const sliderMod = loadTsx(["app", "components", "film", "LengthSlider.tsx"], { "../../lib/film-flow": flowLib, "../../lib/length-energy": energyLib });
const roomsMod = loadTsx(["app", "components", "film", "FilmRooms.tsx"], { "./LengthSlider": sliderMod, "../../lib/spin-frames": spinLib, "../../lib/presenter-kits": kitsStub }) as { FilmLobby: unknown };
const houseMod = loadTsx(["app", "components", "film", "HorrorHouse.tsx"], {
  "./LengthSlider": sliderMod, "./FilmRooms": roomsMod, "../../lib/spin-frames": spinLib, "../../lib/presenter-kits": kitsStub, "../../lib/length-energy": energyLib, "../../lib/film-rooms": roomsLib,
}) as { FilmHouse: unknown };
const partsMod = loadTsx(["app", "components", "film", "GenreHouseParts.tsx"], { "./HorrorHouse": houseMod, "./GenreHall": {} }) as { GENRE_PARTS: Record<string, unknown>; IdeasWing: unknown };

test("the page, DRAWN: the name, the eight moods, a hand of five with one gold button each — and the person's own draft first", () => {
  const cards = deckFor(OPERATOR);
  const draw = (over: Record<string, unknown> = {}) => renderToStaticMarkup(React.createElement(deckMod.IdeasBoard, { cards, seed: 20428, onHome: nothing, onMake: nothing, t: say, ...over }));
  const html = draw();
  assert.ok(html.startsWith('<div class="dk">'));
  assert.ok(html.includes('<h1 class="dk-title" aria-label="Don&#x27;t know?">'));
  assert.equal(count(html, " data-mood="), MOODS.length);
  assert.ok(/data-mood="all" class="dk-mood on" aria-pressed="true">Everything</.test(html));
  assert.equal(count(html, '<article class="dk-card'), deckMod.HAND);
  assert.equal(count(html, 'class="dk-make"'), deckMod.HAND, "one button a card");
  const hand = dealIdeas(cards, { seed: 20428 });
  for (const c of hand) assert.ok(html.includes(`data-card="${c.key}"`), c.key);
  assert.ok(html.includes("Pitch me more") && html.includes(">Pick for me<") && html.includes("Nothing is made or spent until you press Start or Generate in there."));
  assert.ok(!html.includes("Can&#x27;t pick?"), "the push comes after three re-deals, not before");
  assert.ok(html.includes('<a class="dk-back" href="/web">'));
  // the same seed: the same page from the server and the browser
  assert.equal(draw(), html);
  // a kept draft leads the opening hand, in the person's own words; the hand stays five
  const kept = draftCard("drama", "TEST · The Last Shift")!;
  const withDraft = draw({ first: kept });
  assert.ok(withDraft.indexOf('data-card="draft:drama"') < withDraft.indexOf('data-card="' + hand[0].key + '"'));
  assert.ok(withDraft.includes("“TEST · The Last Shift”") && withDraft.includes(">Pick it up <"));
  assert.equal(count(withDraft, '<article class="dk-card'), deckMod.HAND);
  // the ticket look; a photograph's stillness
  assert.ok(draw({ look: "ticket" }).startsWith('<div class="dk is-ticket">') && draw({ still: true }).startsWith('<div class="dk is-still">'));
  // a member with no plan for ads: the locked card, and it says how
  const sell = renderToStaticMarkup(React.createElement(deckMod.IdeasBoard, { cards: deckFor({ ...MEMBER, ads: false }), seed: 3, onHome: nothing, onMake: nothing, t: say }));
  assert.ok(!sell.includes("data-maker=\"special\""));
});

test("the lobby, DRAWN: the Don't Know card at the head of the doors — only where it is given — and every room after it as it was", () => {
  const rooms = filmRooms(heroShelves([...FILM_HEROES], { still: true }), { lyric: true, cam: true });
  const draw = (dontKnow: unknown) => renderToStaticMarkup(React.createElement(roomsMod.FilmLobby, { rooms, stillOf: (m: string) => `/still-${m}.jpg`, onOpen: nothing, dontKnow, t: say }));
  const plain = draw(undefined);
  const withCard = draw({ pics: HOUSE_PLATES, onOpen: nothing });
  assert.ok(!plain.includes("fr-dk"));
  const links = (h: string) => [...h.matchAll(/<a href="([^"]+)"[^>]*class="(fr-door[^"]*)"/g)].map((m) => `${m[1]}|${m[2]}`);
  assert.deepEqual(links(withCard)[0], "/web/ideas|fr-door fr-dk");
  assert.deepEqual(links(withCard).slice(1), links(plain), "the rooms' doors, exactly as they were");
  assert.equal(count(withCard, '<img src="/film-rooms/'), HOUSE_PLATES.length);
  assert.ok(withCard.includes("Don&#x27;t know?") && withCard.includes("We&#x27;ll pitch you something"));
});

test("a genre house, DRAWN with its ideas: the far door between the special's and the shelf — and Horror, handed them, unchanged", () => {
  const rooms = filmRooms(heroShelves([...FILM_HEROES], { still: true }), { lyric: true, cam: true });
  houseUp(rooms, Object.keys(GENRE_HOUSES));
  const kit = (id: string) => ({ id, name: id.toUpperCase(), img: `/avatars/${id}_0.jpg`, spin: { base: `/kits/${id}/`, q: "", n: 60, w: 400, h: 900, dir: -1 } });
  const draw = (key: string, over: Record<string, unknown> = {}) => {
    const room = roomOf(rooms, key)!;
    return renderToStaticMarkup(React.createElement(houseMod.FilmHouse, {
      room, arrive: false, topic: "", ideaMax: 400, onTopic: nothing, pick: room.options[0].key, onPick: nothing, starters: ["TEST starter"],
      cast: [kit("tunde"), kit("mei")], monsters: [kit("howl")], films: [], stillOf: (m: string) => `/still-${m}.jpg`, onBack: nothing, onStart: nothing, onCamera: nothing,
      shape: { value: "9:16", options: ROOM_SHAPES, armed: null, onPick: nothing }, summary: "TEST HOUSE", t: say,
      scene: GENRE_HOUSES[key], parts: partsMod.GENRE_PARTS, onSpecial: nothing, ...over,
    }));
  };
  const houses = Object.keys(GENRE_HOUSES);
  for (const key of houses) {
    const ideas = wingIdeas(key, rooms, 20428, { houses, specials: true });
    const html = draw(key, { ideas });
    const hall = html.slice(html.indexOf('<section class="fh-hall"'), html.indexOf('<section class="fh-room"'));
    const taps = (hall.match(/<(?:button|a) [^>]*class="([^"]*)"/g) || []).map((x) => /class="([^" ]*(?: fh-d-\w+)?)/.exec(x)![1]).slice(0, 4);
    assert.deepEqual(taps, ["fh-back", "fh-door fh-d-ff", "fh-door fh-d-ideas", "fh-door fh-d-films"], key);
    assert.ok(hall.includes('<span class="fh-sign-t">Stuck for an idea?</span><small>We&#x27;ll pitch you some</small>'));
    for (const gone of ["fh-d-mon", "Choose your monster", "HOWL"]) assert.ok(!html.includes(gone), `${key}: no ${gone}`);
    // no ideas handed in: no far door
    assert.ok(!draw(key).includes("fh-d-ideas"), `${key}: no ideas, no door`);
  }
  // HORROR, handed ideas (it never is), is drawn exactly as without them
  const horror = (over: Record<string, unknown>) => draw("horror", { scene: undefined, casting: { stars: [null, null], roster: [kit("tunde")], monster: { picked: null, roster: [kit("howl")] }, armed: null, onStar: nothing, onMonster: nothing }, ...over });
  assert.equal(horror({ ideas: wingIdeas("drama", rooms, 20428, { houses, specials: true }) }), horror({}));
  // THE WING: four cards, each "Use this"; another house says its name; and the way to ideas for everything
  const wing = renderToStaticMarkup(React.createElement(partsMod.IdeasWing, {
    scene: GENRE_HOUSES.thriller, ideas: wingIdeas("thriller", rooms, 20428, { houses, specials: true }), hot: null, hovers: true, calm: true,
    lit: () => ({ onPointerEnter: nothing, onPointerLeave: nothing, onFocus: nothing, onBlur: nothing }), onTake: nothing, onBack: nothing, t: say,
  }));
  assert.equal(count(wing, 'class="gh-card gh-idea fh-film'), 4);
  assert.equal(count(wing, ">Use this ›<"), 4);
  assert.ok(/Or try (Horror|Drama|Comedy|Romance|Fantasy|Sci-Fi|Action|Mystery|Moral)</.test(wing));
  assert.ok(wing.includes('<a class="fh-more gh-every" href="/web/ideas">Ideas for everything'));
  assert.ok(wing.includes("Body cam") && wing.includes("Goes into your idea box"), "its special's card, and its own ideas into the box");
  // the house itself still imports nothing new, draws no film of its own and keeps nothing
  assert.ok(!/from "\.\/GenreHouseParts"|from "\.\.\/\.\.\/lib\/dont-know"/.test(houseView));
  assert.equal(count(houseView, "<video"), 2);
  assert.ok(!/sessionStorage|localStorage|fetch\(|<form|\.submit\(/.test(parts));
});

test("every word, in all five languages — and only stock people: none of the owner's own characters anywhere in it", () => {
  const said = (w: string) => assert.equal(dict.split("\n  " + JSON.stringify(w) + ": ").length - 1, 5, w);
  const rooms = ideaRooms();
  houseUp(rooms, Object.keys(GENRE_HOUSES));
  const wing = Object.keys(GENRE_HOUSES).flatMap((k) => [20400, 20401, 20402, 20403].flatMap((d) => wingIdeas(k, rooms, d, { houses: Object.keys(GENRE_HOUSES), specials: true })));
  const lits = (src: string) => [...src.matchAll(/\bt\("((?:[^"\\]|\\.)+)"/g)].map((m) => JSON.parse(`"${m[1]}"`) as string);
  const words = [
    ...deckWords([...ideaDeck(), ...adCards(OPERATOR), ...adCards({ ads: false, products: [] }), ...adCards({ ads: true, products: [] })]),
    ...lits(deckView), ...lits(page), ...lits(parts), "Make this", "Don't know?", "We'll pitch you something", "Don't know what to make? Get ideas",
    ...wing.flatMap((w) => [w.name, ...(w.from ? [w.from.name, w.from.line] : [])]),
  ].filter((w, i, all) => all.indexOf(w) === i);
  assert.ok(words.length > 200, `${words.length} words`);
  for (const w of words) said(w);
  // (the home's pill and the lobby's card say theirs through t() too)
  assert.ok(home.includes('{t("Don\'t know what to make? Get ideas")}') && lobby.includes('{t("Don\'t know?")}') && lobby.includes('{t("We\'ll pitch you something")}'));
  // (his own characters are never in a picture or a test of ours — spelled here backwards, so this file names none either)
  const his = ["leinad", "evnag", "nitsud", "nolyaw", "nnyladam", "ahtnamas"].map((w) => [...w].reverse().join(""));
  for (const f of [["app", "lib", "dont-know.ts"], ["app", "components", "DontKnowDeck.tsx"], ["app", "routes", "web.ideas.tsx"], ["tests", "dont-know.test.ts"]]) {
    const src = read(...f).toLowerCase();
    for (const n of his) assert.ok(!src.includes(n), `${f.join("/")} names none of his characters`);
  }
  for (const c of [...ideaDeck(), ...adCards(OPERATOR)]) for (const n of his) assert.ok(!c.idea.toLowerCase().includes(n), c.key);
});
