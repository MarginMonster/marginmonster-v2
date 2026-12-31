/* "DON'T KNOW" — the owner, 2026-12-06: "We also need a 'Don't Know' section, for people who don't know what the fuck
 * they want to do, and it will push and provide ideas for everything".
 *
 * WHAT IT IS: a deck of picture cards that pitches something to make from EVERY part of the app — a film in every genre
 * and its house's special, a kids' cartoon or sing-along, a music video, an anime, a found-footage scare, an ad for the
 * shop's own real products, a Creator image, video, song or faceless video, a presenter, a channel that posts itself.
 * "Make this" drops the person INSIDE the right maker with the idea already in its box (the page's handoff: this tab's
 * sessionStorage, the existing ten-minute, read-once handoff of idea-route.ts — the address only ever says `idea=1`).
 *
 * EVERY CARD IS BUILT FROM WHAT THE APP ALREADY HAS (the genres' own starters — film-genres.ts; the rooms' — film-rooms.ts
 * and idea-route.ts; Found Footage's scares — take.ts; the genre houses' specials — film-houses.ts), and three short lists
 * of its own (AD_ANGLES, CREATOR_IDEAS, PRESENTER_IDEAS). Two lists are COPIED from pages that keep them to themselves —
 * the channels' NICHES (web.channels.tsx) and the faceless chips (web.studio.tsx) — and tests/dont-know.test.ts holds
 * each copy equal to its page.
 *
 * WHO SEES WHAT (canSee): a film needs the plan's films; an ad needs the plan for ads (Starter and up) and a product with a
 * photo — without the plan there is one locked card, without a product one card to bring them in, never an empty deck;
 * the houses' specials, the anime styles and found footage are an operator's, as their builders are. The whole section is
 * an operator's today, behind DONT_KNOW (web.ideas.tsx, web.film.tsx, web._index.tsx).
 *
 * Pure: no fetch, no storage, no clock, nothing of the server's; the deck is dealt in the browser for free — no model is
 * asked anything. Nothing here makes, prices, spends or keeps anything: each maker's own Start or Generate does that. */
import { CAUGHT_ON_CAM, FILM_HEROES, heroShelves } from "./film-heroes.ts";
import { HERO_STARTERS } from "./idea-route.ts";
import { HOUSE_SETS, ROOM_STARTERS, defaultOption, filmRooms, roomOf, roomStarters, type FilmRoom } from "./film-rooms.ts";
import { dealStarters, startersOf } from "./film-genres.ts";
import { ANIME_STYLES } from "./anime-styles.ts";
import { FF_PIC_V, TAKE_IDEAS } from "./take.ts";
import { GENRE_HOUSES, type SpecialItem } from "./film-houses.ts";

/** The moods a person can narrow the deck by — one row of chips. */
export type Mood = "all" | "laugh" | "scare" | "feel" | "mind" | "kids" | "sell" | "daily";
export const MOODS: ReadonlyArray<{ key: Mood; name: string }> = [
  { key: "all", name: "Everything" },
  { key: "laugh", name: "Make me laugh" },
  { key: "scare", name: "Scare me" },
  { key: "feel", name: "Make me feel" },
  { key: "mind", name: "Blow my mind" },
  { key: "kids", name: "For kids" },
  { key: "sell", name: "Sell my products" },
  { key: "daily", name: "Post every day" },
];
/** Which maker a card opens: the deal takes one of each in turn, so a hand is never five of one thing. */
export type Maker = "film" | "special" | "kids" | "music" | "anime" | "cam" | "footage" | "creator" | "ads" | "cast" | "autopost";
/** The makers that are films: a plan without films is pitched none of them. */
export const FILM_MAKERS: readonly Maker[] = ["film", "special", "kids", "music", "anime", "cam", "footage"];

export type DeckCard = {
  key: string;
  maker: Maker;
  /** where it goes, said through t(): the room or the maker ("Horror", "Creator") — and how ("Narrated Video") */
  where: string;
  how?: string;
  /** the shop's own words that go with it, said as they are: an ad's product */
  whose?: string;
  /** the idea, through t() — or (`own`) the person's own words, said as they are: a kept draft's title */
  idea: string;
  own?: boolean;
  /** its picture and the clip that plays while it is the one looked at (public/…) */
  still: string;
  clip?: string;
  /** the camera it is filmed on, drawn over its picture (a look of the deck's sheet) */
  look?: "cctv" | "phone" | "vhs";
  /** where "Make this" goes — never with the idea's words in it — and whether the idea rides along (the handoff) */
  href: string;
  handoff: boolean;
  /** the Studio's side to open on (the shell's own switch, set before going): Creator, or the Ad Maker */
  mode?: "casual" | "marketing";
  /** the button's words where they are not "Make this": a page that opens, but does not take words yet */
  cta?: string;
  /** an operator's only (the specials, the anime styles, found footage, Caught on Cam) */
  admin?: boolean;
  /** the one ad card for a shop without the plan for ads */
  locked?: boolean;
  moods: readonly Mood[];
  /** a film's room: its house's glow, for the spin */
  house?: string;
};

/** Who is looking: an operator or not, and what their plan and shop have (the loader's, web.ideas.tsx). */
export type Viewer = {
  admin: boolean;
  /** the plan makes films (capabilities: creatorvideo — the Movie Maker's own `canFilm`) */
  canFilm: boolean;
  /** the plan makes ads (Starter and up: the Studio's own gate, `autopost`) */
  ads: boolean;
  /** the genre houses' specials are on (FILM_SPECIALS, an operator's) */
  specials: boolean;
  /** the shop's products with a photo (an ad is made of one) */
  products: ReadonlyArray<{ title: string; imageUrl: string }>;
};

/* ---- THE LISTS OF ITS OWN ---- each line said through t(), in the dictionary in all five languages */

/** What an ad for one of the shop's own products could be: its idea, and the Ad Maker's tab it is made on. */
export const AD_ANGLES: ReadonlyArray<{ text: string; tab: "image" | "video" }> = [
  { text: "Unboxing it on a kitchen counter", tab: "video" },
  { text: "Before and after", tab: "image" },
  { text: "A gift someone actually wants", tab: "image" },
  { text: "Three ways to use it", tab: "video" },
  { text: "Close-ups only, no talking", tab: "video" },
  { text: "On a sunny windowsill, first thing in the morning", tab: "image" },
  { text: "Why I keep coming back to it", tab: "video" },
  { text: "Packed for a weekend away", tab: "image" },
];
/** Creator's own: an image, a video, a song, a faceless video — two of each (the funny ones make "Make me laugh"). */
export const CREATOR_IDEAS: ReadonlyArray<{ text: string; kind: "create" | "video" | "music" | "faceless"; funny?: boolean }> = [
  { text: "A cosy cabin built from old books, lit by fireflies", kind: "create" },
  { text: "A dog posing for a grand oil portrait, very serious", kind: "create", funny: true },
  { text: "Waves rolling in slow motion at golden hour", kind: "video" },
  { text: "A paper boat sailing down a rainy city street", kind: "video" },
  { text: "A lo-fi beat for a rainy Sunday morning", kind: "music" },
  { text: "A silly birthday song about a cat who hates hats", kind: "music", funny: true },
  { text: "3 money habits nobody tells you about", kind: "faceless" },
  { text: "The weirdest animal facts you've never heard", kind: "faceless", funny: true },
];
/** A presenter to make (Presenters opens; its forge takes a picture or words of its own — nothing is handed over). */
export const PRESENTER_IDEAS: readonly string[] = [
  "A presenter who looks like you",
  "A friendly shop owner who explains your products",
  "A cartoon mascot for your brand",
  "A calm voice for bedtime stories",
];
/** COPIED from web.channels.tsx (NICHES) — the test holds the two equal. */
export const NICHES: readonly string[] = ["Deep ocean facts", "Easy weeknight dinners", "Stoic motivation", "Weird history", "Money & side hustles", "Mind-blowing science", "Late-night snacks", "Space facts", "Fitness tips", "Life hacks", "Mythology stories", "True crime shorts"];
/** COPIED from web.studio.tsx (the faceless describe box's three chips) — the test holds the two equal. */
export const FACELESS_CHIPS: readonly string[] = ["5 mind-blowing facts about the deep ocean", "a 30-second motivational pep talk", "storytime: the day everything changed"];

/* ---- THE PICTURES: the app's own, at the Movie Maker's own cache versions ---- */

/** (web.film.tsx's STILL_V and LOOP_V — the same files, so a picture seen there is never fetched twice) */
const STILL_Q = "?v=11";
const LOOP_Q = "?v=8";
/** COPIED from web.film.tsx (TALL_STILLS): the stills that have a tall cut — the test holds the two equal. */
export const TALL_STILLS: ReadonlySet<string> = new Set(["kidstv", "kidsmusicvideo", "testmovie", "moral", "horrorstory", "shortstory", "moralstory", "comedy", "comedystory", "thriller", "thrillerstory", "action", "romance", "romancestory", "scifi", "scifistory", "fantasy", "fantasystory", "mystery", "mysterystory", "animedream", "animeretro", "animeneon", "animesky", "animeink", "animepastel", "animeblade", "animequest"]);
/** The films whose loop is on disk (public/landing/film-loop-<media>-tall.mp4 — the test checks each). */
export const FILM_LOOPS: ReadonlySet<string> = new Set(["horror", "horrorstory", "kidsmusicvideo", "kidstv", "moral", "moralstory", "musicvideo", "shortstory", "testmovie"]);
/** THE MUSIC VIDEO'S PICTURE IS THE SIGN-IN LOBBY'S (the owner, 2026-12-29: "Replace the music video placeholder with what we have on
 *  the placeholder for login one - that one is fire"): its still and its loop, wherever a Music Video is shown. */
export const MUSIC_VIDEO_STILL = "/landing/lobby-music.jpg?v=1", MUSIC_VIDEO_LOOP = "/landing/lobby-music-mix.mp4?v=1";
const filmStill = (media: string) => media === "musicvideo" ? MUSIC_VIDEO_STILL : `/landing/film-still-${media}${TALL_STILLS.has(media) ? "-tall" : ""}.jpg${STILL_Q}`;
const filmLoop = (media: string) => media === "musicvideo" ? MUSIC_VIDEO_LOOP : (FILM_LOOPS.has(media) ? `/landing/film-loop-${media}-tall.mp4${LOOP_Q}` : undefined);
/** A wide still (a house's wing has 16:10 cards). */
export const wideStill = (media: string) => `/landing/film-still-${media}.jpg${STILL_Q}`;
/** The section heroes, at the Dashboard's own addresses (web._index.tsx → PathImg: its still's and its clip's numbers). */
const HERO = {
  creator: { still: "/landing/creator-hero.jpg?v=3", clip: "/landing/creator-hero.mp4?v=5" },
  marketing: { still: "/landing/marketing-hero.jpg?v=2", clip: "/landing/marketing-hero.mp4?v=6" },
  presenter: { still: "/landing/presenter-hero.jpg?v=3", clip: "/landing/presenter-hero.mp4?v=5" },
  autopost: { still: "/landing/autopost-hero.jpg?v=2", clip: "/landing/autopost-hero.mp4?v=6" },
} as const;
/** The houses' plates — Horror's and the genre houses' — the lobby's Don't Know card flips through them. */
export const HOUSE_PLATES: readonly string[] = [HOUSE_SETS.horror.still, ...Object.values(GENRE_HOUSES).map((s) => s.set.still)];
/** A house's own glow (the spin says each house's name in it); anything that is not a house, the deck's gold. */
export const glowOf = (house: string | undefined): string => (house === "horror" ? "#FF4A3D" : house && GENRE_HOUSES[house] ? GENRE_HOUSES[house].glow : "#E7C879");

/* THE PICTURE UNDER A PITCH (the review of 2026-12-06: "the picture on a card tells a different story from its pitch").
 * A film card is never another film's story: it shows the GENRE — its house's own photograph (an empty place in the
 * genre's light) or its poster (the one picture of the room's acted telling) — never a three-panel strip, never a still
 * with another film's words burnt into it. And no two cards in a house's wing share a picture. */
/** A genre's house photograph — Horror's, or a genre house's. */
export const plateOf = (key: string): string | null => (key === "horror" ? HOUSE_SETS.horror.still : GENRE_HOUSES[key]?.set.still || null);
/** The stills with another film's words burnt into them (its title, a caption) — never under a pitch. */
const WORDED: ReadonlySet<string> = new Set(["horrorstory", "moralstory", "shortstory", "lyricvideo"]);
/** A genre room's poster: its acted telling's picture (one frame — every acted still is). */
const posterOf = (r: FilmRoom): string => (r.options.find((o) => o.acted) || r.options[0]).media;
/** The cards' own cuts (public/landing/card-*.jpg), each by the picture it was cut from where that is also shown. */
const CUT_FROM: Readonly<Record<string, string>> = {
  "/landing/card-night-beams.jpg": "/film-rooms/action-hall.jpg",
  "/landing/card-porthole.jpg": "/film-rooms/scifi-hall.jpg",
  "/landing/card-bench.jpg": "/landing/film-still-romancestory.jpg",
};
/** ONE PICTURE, however it is cut or versioned: a still and its tall cut are one; a card's cut is what it was cut from. */
export const picOf = (u: string): string => { const p = u.split("?")[0]; return (CUT_FROM[p] || p).replace(/-tall\.jpg$/, ".jpg"); };

/** What each story genre is, for the moods. (Mystery is a puzzle — "Blow my mind" — not a scare: "Scare me" opened on
 *  a cosy gallery mystery under a green desk lamp, the review of 2026-12-06.) */
const GENRE_MOODS: Readonly<Record<string, readonly Mood[]>> = {
  horror: ["scare"], thriller: ["scare"],
  comedy: ["laugh"],
  drama: ["feel"], romance: ["feel"], moral: ["feel", "kids"],
  scifi: ["mind"], fantasy: ["mind"], action: ["mind"], mystery: ["mind"],
};

/** Every room the Movie Maker has, as an operator's page has them (who is shown which is canSee's). */
export const ideaRooms = (): FilmRoom[] => filmRooms(heroShelves(FILM_HEROES, { still: true }), { lyric: false, cam: true });

/** A film card's address: the room, its pick where it is not the room's first, and the flag that an idea rides along. */
const filmHref = (room: string, pick?: string) => `/web/film?room=${room}${pick ? `&pick=${pick}` : ""}&idea=1`;

/** THE DECK — every card but the shop's own ads (adCards), for everybody; canSee says who is shown which. */
export function ideaDeck(): DeckCard[] {
  const rooms = ideaRooms();
  const out: DeckCard[] = [];
  // 1 · THE STORY GENRES (Horror among them): every one of their starters, into the room's own box. The room opens on its
  //     own first telling (Narrated Video; Action's Acted Film — and an acted film is dealt only the starters it can film)
  //     (each under the genre's own light, in turn: its house's photograph — with the house's loop where it has one — and
  //      its poster, with the poster's own loop; never another film's story under the pitch)
  for (const r of rooms.filter((x) => x.kind === "genre")) {
    const op = defaultOption(r);
    if (!op) continue;
    const plate = plateOf(r.key);
    const poster = posterOf(r);
    const pics = [...(plate ? [{ still: plate, clip: r.key === "horror" ? HOUSE_SETS.horror.loop : undefined }] : []), { still: filmStill(poster), clip: filmLoop(poster) }];
    startersOf(op.tmpl, { acted: op.acted }).forEach((s, i) => {
      const pic = pics[i % pics.length];
      out.push({ key: `film:${r.key}:${i}`, maker: "film", where: r.name, how: op.name, idea: s, still: pic.still, clip: pic.clip, href: filmHref(r.key), handoff: true, moods: GENRE_MOODS[r.key] || [], house: r.key });
    });
  }
  // 2 · KIDS: the cartoon's own starters and the room's — one of them a sing-along
  const kids = roomOf(rooms, "kids");
  const cartoon = kids?.options.find((o) => o.key === "kidstv");
  const sing = kids?.options.find((o) => o.key === "kidsmusicvideo");
  if (kids && cartoon) {
    const own = HERO_STARTERS.only.filter((s) => s.route.heroId === "kidstv").map((s) => s.text);
    [...startersOf("kidstv"), ...own, ROOM_STARTERS.kids[0]].forEach((s, i) => out.push({ key: `kids:${i}`, maker: "kids", where: kids.name, how: cartoon.name, idea: s, still: filmStill(cartoon.media), clip: filmLoop(cartoon.media), href: filmHref("kids", cartoon.key), handoff: true, moods: ["kids", "laugh"] }));
    if (sing) out.push({ key: "kids:sing", maker: "kids", where: kids.name, how: sing.name, idea: ROOM_STARTERS.kids[1], still: filmStill(sing.media), clip: filmLoop(sing.media), href: filmHref("kids", sing.key), handoff: true, moods: ["kids"] });
  }
  // 3 · MUSIC: the music video's own starters
  const music = roomOf(rooms, "music");
  const mv = music?.options.find((o) => o.key === "musicvideo");
  if (music && mv) {
    const own = HERO_STARTERS.only.filter((s) => s.route.heroId === "musicvideo").map((s) => s.text);
    [...own, ...ROOM_STARTERS.music].forEach((s, i) => out.push({ key: `music:${i}`, maker: "music", where: music.name, idea: s, still: filmStill(mv.media), clip: filmLoop(mv.media), href: filmHref("music", mv.key), handoff: true, moods: [] }));
  }
  // 4 · ANIME (an operator's): a style each, with one of its kin's starters
  const anime = roomOf(rooms, "anime");
  if (anime) ANIME_STYLES.forEach((st, i) => {
    const op = anime.options.find((o) => o.key === st.key);
    const all = startersOf(st.key);
    if (!op || !all.length) return;
    out.push({ key: `anime:${st.key}`, maker: "anime", where: anime.name, how: op.name, idea: all[(i + 4) % all.length], still: filmStill(op.media), href: filmHref("anime", op.key), handoff: true, admin: true, moods: ["mind"] });
  });
  // 5 · CAUGHT ON CAM (an operator's): its room's starters, into its box — a camera is picked there
  const cam = roomOf(rooms, "cam");
  if (cam) {
    const own = HERO_STARTERS.only.filter((s) => s.route.way === "cam").map((s) => s.text);
    const looks = ["house", "house", "phone"];
    [...own, ...ROOM_STARTERS.cam].forEach((s, i) => {
      const c = CAUGHT_ON_CAM.cameras.find((x) => x.key === looks[i % looks.length]) || CAUGHT_ON_CAM.cameras[0];
      out.push({ key: `cam:${i}`, maker: "cam", where: cam.name, idea: s, still: c.still, clip: c.clip, href: filmHref("cam"), handoff: true, admin: true, moods: ["scare"] });
    });
  }
  // 6 · FOUND FOOTAGE's own scares (an operator's): each a set premise — nothing is handed over, the scare is picked there
  //     (said by the lobby's own name for the place — "Caught on Cam" — as the wing's cards say it: one place, one name)
  for (const s of TAKE_IDEAS) {
    const camKey = s.cams?.[0] || "phone";
    const c = CAUGHT_ON_CAM.cameras.find((x) => x.key === camKey);
    out.push({ key: `footage:${s.key}`, maker: "footage", where: cam?.name || "Caught on Cam", how: c?.name, idea: s.line, still: `/landing/ff-scare-${s.key}.jpg?v=${FF_PIC_V}`, clip: c?.clip, href: `/web/found-footage?camera=${camKey}&scare=${s.key}`, handoff: false, admin: true, moods: ["scare"] });
  }
  // 7 · THE GENRE HOUSES' SPECIALS (an operator's, and only while FILM_SPECIALS is on): each card where its own door sends it
  for (const [house, scene] of Object.entries(GENRE_HOUSES)) {
    const sp = scene.special;
    const room = roomOf(rooms, house);
    if (!sp || !room) continue;
    for (const it of sp.items) {
      const g = it.go;
      if (g.kind === "teller") continue;
      const href = g.kind === "link" ? g.href : g.kind === "walk" ? filmHref(g.room, g.pick) : filmHref(house);
      const handoff = g.kind === "link" ? g.handoff : true;
      out.push({
        key: `special:${house}:${it.key}`, maker: "special", where: room.name, how: sp.title, idea: it.idea || it.name, still: it.still, clip: it.clip, look: it.look, href, handoff,
        ...(href.startsWith("/web/channels") ? { cta: "Open Channels" } : {}), admin: true, moods: GENRE_MOODS[house] || [], house,
      });
    }
  }
  // 8 · CREATOR: an image, a video, a song, a faceless video — into its describe box
  CREATOR_IDEAS.forEach((c, i) => out.push({
    key: `creator:${i}`, maker: "creator", where: "Creator", how: c.kind === "create" ? "A picture" : c.kind === "video" ? "A short video" : c.kind === "music" ? "A song" : "Faceless video", idea: c.text,
    still: HERO.creator.still, clip: HERO.creator.clip, href: `/web/studio?do=${c.kind}&idea=1`, handoff: true, mode: "casual",
    moods: [...(c.funny ? (["laugh"] as const) : []), ...(c.kind === "faceless" ? (["daily"] as const) : [])],
  }));
  FACELESS_CHIPS.forEach((s, i) => out.push({ key: `faceless:${i}`, maker: "creator", where: "Creator", how: "Faceless video", idea: s, still: HERO.creator.still, clip: HERO.creator.clip, href: "/web/studio?do=faceless&idea=1", handoff: true, mode: "casual", moods: ["daily"] }));
  // 9 · PRESENTERS: the forge opens (it takes a picture or words of its own: nothing is handed over)
  PRESENTER_IDEAS.forEach((s, i) => out.push({ key: `cast:${i}`, maker: "cast", where: "Presenters", idea: s, still: HERO.presenter.still, clip: HERO.presenter.clip, href: "/web/presenters?forge=1", handoff: false, cta: "Open Presenters", moods: [] }));
  // 10 · AUTO-POST: a channel that posts itself, on one of the channels' own subjects (Channels opens: it takes no words yet)
  NICHES.forEach((s, i) => out.push({ key: `autopost:${i}`, maker: "autopost", where: "Auto-post", how: "A channel that posts itself", idea: s, still: HERO.autopost.still, clip: HERO.autopost.clip, href: "/web/channels", handoff: false, cta: "Open Channels", moods: ["daily"] }));
  return out;
}

/** THE SHOP'S OWN ADS: each of its products with a photo (six at most), each with the angles in turn — or, without the
 *  plan for ads, the one locked card; with the plan and no product, the one card that brings them in. Never none. */
export function adCards(v: Pick<Viewer, "ads" | "products">): DeckCard[] {
  const base = { maker: "ads" as const, where: "Ad Maker", moods: ["sell"] as const };
  const hero = { still: HERO.marketing.still, clip: HERO.marketing.clip };
  // (said as it is — the Studio's own words are "a few minutes" for a video: no promise of speed in a selling line)
  if (!v.ads) return [{ ...base, ...hero, key: "ads:locked", idea: "Ads for your own products, made for you", href: "/web#plans", handoff: false, cta: "See plans", locked: true }];
  const products = v.products.filter((p) => !!p.title.trim() && !!p.imageUrl).slice(0, 6);
  if (!products.length) return [{ ...base, ...hero, key: "ads:import", idea: "Bring in your products and we'll pitch ads for them", href: "/web/ads?tab=import", handoff: false, mode: "marketing", cta: "Add your products" }];
  // (each product starts at another angle, so the first few cards are never the same angle twice)
  const out: DeckCard[] = [];
  products.forEach((p, i) => {
    for (let k = 0; k < AD_ANGLES.length; k++) {
      const angle = AD_ANGLES[(k + i) % AD_ANGLES.length];
      out.push({ ...base, key: `ads:${i}:${k}`, whose: p.title, how: angle.tab === "video" ? "Video ad" : "Image ad", idea: angle.text, still: p.imageUrl, href: `/web/ads?tab=${angle.tab}&product=${encodeURIComponent(p.title)}&idea=1`, handoff: true, mode: "marketing" });
    }
  });
  return out;
}

/** May this viewer be pitched this card? */
export function canSee(c: DeckCard, v: Viewer): boolean {
  if (c.admin && !v.admin) return false;
  if (c.maker === "special" && !v.specials) return false;
  if (FILM_MAKERS.includes(c.maker) && !v.canFilm) return false;
  if (c.maker === "ads") return c.locked ? !v.ads : v.ads;
  return true;
}

/** Everything this viewer may be pitched. */
export const deckFor = (v: Viewer): DeckCard[] => [...ideaDeck(), ...adCards(v)].filter((c) => canSee(c, v));

/** Dice from a seed — film-genres.ts's own mulberry32 (diceOf), so the same seed deals the same hand everywhere. */
export function diceOf(seed: number): () => number {
  let a = (Math.floor(Number.isFinite(seed) ? seed : 0) >>> 0) || 0x9e3779b9;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const shuffle = <T,>(list: T[], dice: () => number): T[] => {
  for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(dice() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  return list;
};

/** A HAND, DEALT: `n` cards (five unless said) of the mood, none already seen this visit, the same hand for the same
 *  seed and another for the next. One of each maker in turn — the Movie Maker first, its genres being most of what
 *  there is — so five cards are five different makers wherever there are five. */
export function dealIdeas(cards: ReadonlyArray<DeckCard>, o: { seed: number; mood?: Mood; seen?: Iterable<string>; n?: number }): DeckCard[] {
  const n = Math.max(0, Math.floor(o.n ?? 5));
  const mood = o.mood || "all";
  const seen = new Set(o.seen || []);
  const dice = diceOf(o.seed);
  const groups = new Map<Maker, DeckCard[]>();
  for (const c of cards) {
    if (seen.has(c.key) || (mood !== "all" && !c.moods.includes(mood))) continue;
    const g = groups.get(c.maker);
    if (g) g.push(c); else groups.set(c.maker, [c]);
  }
  for (const g of groups.values()) shuffle(g, dice);
  const makers = shuffle([...groups.keys()], dice);
  const lead = makers.indexOf("film");
  if (lead > 0) makers.unshift(...makers.splice(lead, 1));
  const out: DeckCard[] = [];
  while (out.length < n && makers.some((m) => groups.get(m)!.length)) {
    for (const m of makers) { const g = groups.get(m)!; if (g.length && out.length < n) out.push(g.shift()!); }
  }
  return out;
}

/** "JUST PICK ONE FOR ME": what the spin lands among — with Everything, a film in one of the houses (it walks you in);
 *  with "Sell my products", an ad; otherwise anything of the mood. */
export function spinPool(cards: ReadonlyArray<DeckCard>, mood: Mood = "all"): DeckCard[] {
  const of = cards.filter((c) => mood === "all" || c.moods.includes(mood));
  if (mood === "all") { const films = of.filter((c) => c.maker === "film"); if (films.length) return films; }
  return of.filter((c) => !c.locked).length ? of.filter((c) => !c.locked) : of;
}

/** A browser's kept draft, offered back first (film-rooms.ts → FILM_DRAFT_KEY; its title is the person's own words). */
export function draftCard(roomKey: string, title: string): DeckCard | null {
  const r = roomOf(ideaRooms(), roomKey);
  const op = r ? defaultOption(r) : null;
  if (!r || !op || !title.trim()) return null;
  return { key: `draft:${r.key}`, maker: r.kind === "genre" ? "film" : r.kind === "anime" ? "anime" : r.kind === "cam" ? "cam" : r.kind, where: "Pick up where you left off", how: r.name, idea: title, own: true, still: plateOf(r.key) || (r.media ? filmStill(r.media) : r.img || ""), href: `/web/film?room=${r.key}`, handoff: false, cta: "Pick it up", moods: [], house: r.key };
}

/* ---- THE IDEAS WING inside a genre house ("Stuck for an idea?", its far door) ---- */

/** A wing card is a special's card in shape (the house's own handler takes it: a `box` idea goes into the box, the rest
 *  to the page's takeSpecial) — `from` names the other house a walk goes to. */
export type WingIdea = SpecialItem & { from?: { name: string; line: string } };
/** A house's own pictures for its own ideas, best first: its poster, its photograph, then its told telling's single-frame
 *  cut where that has no words burnt into it — each one picture once. */
/** The rooms whose house has a far "Don't Know" door. */
const WING_KINDS: readonly string[] = ["genre", "anime", "kids", "music"];
function ownPics(r: FilmRoom): string[] {
  // (a format room's posters are strips with words in them — its own card is its hall's photograph alone)
  if (r.kind !== "genre") return [plateOf(r.key)].filter((u): u is string => !!u);
  const told = r.options.find((x) => !x.acted)?.media;
  const cut = told && TALL_STILLS.has(told) && !WORDED.has(told) ? `/landing/film-still-${told}-tall.jpg${STILL_Q}` : null;
  return [wideStill(posterOf(r)), plateOf(r.key), cut].filter((u): u is string => !!u).filter((u, i, all) => all.findIndex((x) => picOf(x) === picOf(u)) === i);
}
/** THE WING'S FOUR: the house's own ideas — dealt for the telling picked in the studio (an acted film is pitched only what
 *  it can film), with another seed than the studio's three and never one of them — one of its special's (where the
 *  specials are on), and one from another house, walked to on the same page. EVERY CARD ITS OWN PICTURE: another house is
 *  never one whose photograph is already on a card here, and where the house runs out of pictures of its own, another
 *  house fills the place. */
export function wingIdeas(key: string, rooms: ReadonlyArray<FilmRoom>, day: number, o: { houses: readonly string[]; specials: boolean; pick?: string | null }): WingIdea[] {
  const room = roomOf(rooms, key);
  // (a story genre's house — and, since 2026-12-07, Anime's, Kids' and Music's: "Anime, needs a hub", "Kids … and music also")
  if (!room || !WING_KINDS.includes(room.kind)) return [];
  const op = room.options.find((x) => x.key === o.pick) || defaultOption(room);
  if (!op) return [];
  const d = Math.abs(Math.floor(day || 0));
  const sp = o.specials ? GENRE_HOUSES[key]?.special : null;
  // (a template card — "set" — is a way of filming, not an idea: it is never dealt as one)
  const spItems = sp ? sp.items.filter((i) => i.go.kind !== "teller" && i.go.kind !== "set") : [];
  const sp1 = spItems.length ? spItems[d % spItems.length] : null;
  const used = new Set<string>(sp1 ? [picOf(sp1.still)] : []);
  // ANOTHER HOUSE: each house sends you somewhere else today — and tomorrow somewhere else again
  const others = ["horror", ...o.houses].filter((k, i, all) => k !== key && all.indexOf(k) === i && WING_KINDS.includes(roomOf(rooms, k)?.kind || "") && !!plateOf(k));
  const at = Math.max(0, Object.keys(GENRE_HOUSES).indexOf(key));
  const order = others.map((_, i) => others[(d + at + i) % others.length]);
  const walks: WingIdea[] = [];
  const walkTo = (k: string): boolean => {
    const plate = plateOf(k)!;
    const r = roomOf(rooms, k)!;
    const rop = defaultOption(r);
    const s = rop ? dealStarters(rop.tmpl, d + 7920, 1, { acted: rop.acted })[0] : undefined;
    if (!rop || !s || used.has(picOf(plate)) || walks.some((w) => w.key === `other:${k}`)) return false;
    used.add(picOf(plate));
    walks.push({ key: `other:${k}`, name: s, idea: s, still: plate, go: { kind: "walk", room: k, pick: rop.key }, from: { name: r.name, line: r.line } });
    return true;
  };
  order.some(walkTo);
  // THE HOUSE'S OWN — as many as it has pictures for
  const pics = ownPics(room).filter((u) => !used.has(picOf(u)));
  const today = new Set(roomStarters(room, op.key, day));
  const want = Math.min(4 - (sp1 ? 1 : 0) - walks.length, pics.length);
  let own = dealStarters(op.tmpl, d + 7919, 8, { acted: op.acted }).filter((s) => !today.has(s)).slice(0, Math.max(0, want));
  // (a format room with few starters of its own — Music has three, all in the studio — still shows one of its own here)
  if (!own.length && want > 0 && room.kind !== "genre") own = [...today].slice(0, want);
  const out: WingIdea[] = own.map((s, i) => ({ key: `idea:${i}`, name: s, idea: s, still: pics[i], go: { kind: "box" } }));
  for (const c of out) used.add(picOf(c.still));
  if (sp1) out.push(sp1);
  // (a wing is four cards: where the house's own pictures ran out, more houses — each on its own photograph)
  for (const k of order) { if (out.length + walks.length >= 4) break; walkTo(k); }
  return [...out, ...walks];
}

/** Every word the deck itself says (the dictionary's test): the moods, its own lists, and the words of its cards. */
export function deckWords(cards: ReadonlyArray<DeckCard>): string[] {
  const out = [...MOODS.map((m) => m.name), ...AD_ANGLES.map((a) => a.text)];
  for (const c of cards) out.push(c.where, ...(c.how ? [c.how] : []), ...(c.own ? [] : [c.idea]), ...(c.cta ? [c.cta] : []));
  return out.filter((w, i, all) => !!w && all.indexOf(w) === i);
}
