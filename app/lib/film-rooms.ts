/* THE MOVIE MAKER'S ROOMS — the front layer of the home: a LOBBY of doors, a ROOM behind each.
 *
 * The owner, 2026-11-29, of the mock-up (public/_preview-hubs.html, variant A — "doors"): "Run that mock up, we need to
 * make sure all of the pathways are correct also. Make it look snazzy, sharp" and "horror's studio can run dark".
 *
 * A room is what a member is MAKING — Horror, Drama, Anime, Kids… — and inside it, in order: what happens (the idea),
 * how it is told (Narrated Pictures · Narrated Video · Acted Film — only the ones that exist there), who is in it (a
 * preview: the cast is picked in the builder), what is only in that room, and Start.
 *
 * THE RULE OF THIS FILE: the look and the grouping change — NOTHING ELSE. A room adds no hero, no template, no rung and
 * no price. It is the page's own shelves (film-heroes.ts → heroShelves: the heroes this account is OFFERED, and no still
 * rung where the server's pictures cannot move) grouped by what is being made instead of by how it is told. So the
 * rooms are built FROM that data, never from a hand-copied list of ids:
 *
 *   a GENRE room      per template that stands on the told / still / acted shelves (Drama … Moral), its tellings
 *                     Narrated Pictures → the genre's told hero on the `still` rung
 *                     Narrated Video    → the same hero on the `moving` rung
 *                     Acted Film        → the genre's acted hero            (Action has only this one)
 *   the ANIME room    the anime heroes the page is offered, a style each (offered none → no room)
 *   the KIDS room     the Kids shelf: the cartoon, the sing-along
 *   the MUSIC room    the sung shelf (+ the Lyric Video, an operator's — exactly where the old Music row showed it)
 *   CAUGHT ON CAM     an operator's: the four cameras, each a LINK to its own builder (/web/found-footage?camera=)
 *
 * Start opens the EXISTING builder: web.film.tsx → enterFormat(heroId, rung) — the very call a tile of the old rows
 * made — with the idea already in the builder's own box (the room's box is bound to the same `topic`). Every hero the
 * old rows could open is reachable from exactly one room (tests/film-rooms.test.ts).
 *
 * The room's names, lines and order are the mock-up's, each one line to change. */
import { CAUGHT_ON_CAM, FILM_HEROES, FOUND_FOOTAGE_DOOR, LYRIC_HERO, type FilmHero, type HeroShelf, type WayKey } from "./film-heroes.ts";
import { dealStarters } from "./film-genres.ts";
import { HERO_STARTERS } from "./idea-route.ts";
import type { StoryPictures } from "./story-motion.ts";
// (PHASE ONE's "≈ N tokens / second": the page's own estimate — film-length.ts — at the builder's opening length)
import { priceWay, secondsFor, tokensFor } from "./film-length.ts";
// (…and a length said as the Length slider says it — the slider's own clock)
import { filmClock } from "./film-flow.ts";

export type RoomKind = "genre" | "anime" | "kids" | "music" | "cam";
/** One thing a room can start: a hero of the page, on a rung. In a genre room its key is the WAY it is told ("still",
 *  "told", "acted"); in every other room, the hero's own id. */
export type RoomOption = {
  key: string;
  name: string;
  /** the one short line under its name */
  short: string;
  /** the shelf's tag ("Most popular") — a genre room's tellings only */
  tag?: string;
  heroId: string;
  /** the engine template of that hero (what its starters are dealt for) */
  tmpl: string;
  /** an acted film (its starters are the ones a film can film) */
  acted: boolean;
  /** the rung a told story opens on — exactly the tile's of the old rows */
  rung?: StoryPictures;
  /** key of its picture in public/landing (film-still-<media>.jpg) */
  media: string;
};
export type RoomCamera = { key: string; name: string; still: string; clip: string; href: string };
export type FilmRoom = {
  key: string;
  kind: RoomKind;
  name: string;
  line: string;
  /** its picture: a hero's poster key (film-still-<media>.jpg) — or, for Caught on Cam, a file of its own */
  media?: string;
  img?: string;
  /** "✦ Only on EasyMode" */
  only?: boolean;
  /** the room runs DARK (Horror's, Caught on Cam's) */
  dark?: boolean;
  /** the room is PHASE ONE of its builder (PHASE1_ROOMS): the cast, the length and the shape are picked here, each
   *  telling says what a second of it comes to (and shows three seconds of itself), Start says the total, and the
   *  builder opens with Genre, Cast, Length and Shape already done */
  phase1?: boolean;
  /** the heading of its second step */
  pick: string;
  options: RoomOption[];
  /** Caught on Cam's cameras: this room's own picks (kind "cam"), or what is "Only in" this room (Horror) — an
   *  operator's, as the builder they link to is */
  cameras: RoomCamera[];
};

/** The doors' order — the mock-up's. A room not named here (a genre added later) stands after these, in the heroes' order. */
export const ROOM_ORDER: readonly string[] = ["horror", "cam", "anime", "drama", "comedy", "thriller", "romance", "fantasy", "scifi", "action", "mystery", "moral", "kids", "music"];
/** The rooms that run dark. */
export const DARK_ROOMS: readonly string[] = ["horror", "cam"];
/** THE ROOMS THAT ARE PHASE ONE OF THEIR BUILDER (2026-11-29 — the owner, on his phone, of the room and then the builder's
 *  idea box and six step cards: "if we make the initial lander phase 1 (preselects some shit) before entering the next
 *  phase it handles half the work through one page then the rest on the other, feels like less but the same amount. Make
 *  characters swappable on the first lander on horror"). Horror is the pilot — "if we like it we can change all the
 *  others to model the same thing": a genre room's key added here is all it takes. A room that is not a genre room
 *  (Anime, Kids, Music, Caught on Cam) is never one: phase one is about a story's tellings and its cast. */
export const PHASE1_ROOMS: readonly string[] = ["horror"];
/** The genre room that shows Caught on Cam's cameras as its own ("Only in Horror"). */
export const CAM_SPECIALS_ROOM = "horror";
/** A door's line where the mock-up says it better than the hero's own kick. */
export const ROOM_LINES: Readonly<Record<string, string>> = { horror: "Scares that stay with you", action: "A chase", cam: "Phone, house & body cams" };
/** The headings of the second step. */
export const ROOM_PICKS = { genre: "How it's told", anime: "Pick the drawing style", cam: "Pick the camera" } as const;
/** Starters for the rooms that are not a story genre (film-genres.ts deals a genre's and an anime style's): the guide
 *  box's own (idea-route.ts → HERO_STARTERS.only) first, then two more each. */
export const ROOM_STARTERS: Readonly<Record<"kids" | "music" | "cam", readonly string[]>> = {
  kids: ["A shy dragon learns to share", "Counting stars with a sleepy owl"],
  music: ["A love song for a rainy rooftop", "An anthem for the underdog"],
  cam: ["The baby monitor picks up a second voice", "The tent zipper opens by itself"],
};

/** A genre room's key: its poster word, plain ("Sci-Fi" → "scifi"; Drama's template is `testmovie`, its room "drama"). */
export const roomKeyOf = (card: string): string => card.toLowerCase().replace(/[^a-z0-9]/g, "");

const cameras = (): RoomCamera[] => CAUGHT_ON_CAM.cameras.map((c) => ({ key: c.key, name: c.name, still: c.still, clip: c.clip, href: `${FOUND_FOOTAGE_DOOR.href}?camera=${c.key}` }));
const optionOf = (h: FilmHero, o: Partial<RoomOption> = {}): RoomOption =>
  ({ key: h.id, name: h.name, short: h.kick, heroId: h.id, tmpl: h.tmpl, acted: h.told === "acted", media: h.media, ...o });

/** The rooms a page offers — from its shelves (heroShelves: the heroes it is offered; no still rung where pictures
 *  cannot move); `lyric` and `cam` — the Lyric Video, Caught on Cam — are an operator's, as on the old rows. A room with
 *  nothing in it is not shown. */
export function filmRooms(shelves: ReadonlyArray<HeroShelf>, o: { lyric?: boolean; cam?: boolean } = {}): FilmRoom[] {
  const shelf = (k: HeroShelf["key"]) => shelves.find((s) => s.key === k);
  const rooms: FilmRoom[] = [];
  // THE GENRE ROOMS: one per template on the told, still and acted shelves, in the heroes' own order
  const ways = (["still", "told", "acted"] as const).map((k) => shelf(k)).filter((s): s is HeroShelf => !!s);
  const tmpls = FILM_HEROES.filter((h) => ways.some((s) => s.heroes.some((x) => x.id === h.id))).map((h) => h.tmpl).filter((k, i, all) => all.indexOf(k) === i);
  for (const tmpl of tmpls) {
    const options = ways.flatMap((s): RoomOption[] => {
      const h = s.heroes.find((x) => x.tmpl === tmpl);
      return h ? [optionOf(h, { key: s.key, name: s.name, short: s.short, tag: s.tag, rung: s.rung })] : [];
    });
    if (!options.length) continue;
    const told = shelf("told")?.heroes.find((x) => x.tmpl === tmpl) || shelf("still")?.heroes.find((x) => x.tmpl === tmpl);
    const acted = shelf("acted")?.heroes.find((x) => x.tmpl === tmpl);
    const face = (acted || told)!;
    const key = roomKeyOf(face.card);
    rooms.push({
      key, kind: "genre", name: face.card, line: ROOM_LINES[key] || (told || face).kick, media: face.media,
      ...(DARK_ROOMS.includes(key) ? { dark: true } : {}), ...(PHASE1_ROOMS.includes(key) ? { phase1: true } : {}), pick: ROOM_PICKS.genre, options,
      cameras: o.cam && key === CAM_SPECIALS_ROOM ? cameras() : [],
    });
  }
  // THE ANIME ROOM: a style each — it carries no rung, as the old Anime tile did
  const anime = shelf("anime");
  if (anime) rooms.push({ key: "anime", kind: "anime", name: anime.name, line: anime.short, media: anime.heroes[0].media, only: true, pick: ROOM_PICKS.anime, options: anime.heroes.map((h) => optionOf(h, { name: h.card })), cameras: [] });
  // THE KIDS ROOM: the cartoon, the sing-along (the shelf's own order)
  const kids = shelf("kids");
  if (kids) rooms.push({ key: "kids", kind: "kids", name: kids.name, line: kids.short, media: kids.heroes[0].media, only: true, pick: kids.pick, options: kids.heroes.map((h) => optionOf(h)), cameras: [] });
  // THE MUSIC ROOM: the sung heroes — and the Lyric Video where the page already shows it (an operator's)
  const sung = shelf("sung");
  const music = [...(sung?.heroes || []).map((h) => optionOf(h)), ...(o.lyric ? [optionOf(LYRIC_HERO)] : [])];
  if (music.length) rooms.push({ key: "music", kind: "music", name: sung?.name || LYRIC_HERO.name, line: sung?.short || LYRIC_HERO.kick, media: music[0].media, only: true, pick: sung?.pick || "Pick one", options: music, cameras: [] });
  // CAUGHT ON CAM: the cameras — links, not heroes (an operator's)
  if (o.cam) rooms.push({ key: "cam", kind: "cam", name: CAUGHT_ON_CAM.name, line: ROOM_LINES.cam, img: "/landing/ff-cam-house.jpg", only: true, dark: true, pick: ROOM_PICKS.cam, options: [], cameras: cameras() });
  const at = (r: FilmRoom) => { const i = ROOM_ORDER.indexOf(r.key); return i < 0 ? ROOM_ORDER.length : i; };
  return rooms.map((r, i) => ({ r, i })).sort((a, b) => at(a.r) - at(b.r) || a.i - b.i).map((x) => x.r);
}

/** A room named in a link (?room=…): one of the rooms this page offers, or null. */
export const roomOf = (rooms: ReadonlyArray<FilmRoom>, key: unknown): FilmRoom | null => {
  const k = String(key ?? "").trim().toLowerCase();
  return rooms.find((r) => r.key === k) || null;
};
/** A step through a door or back to the lobby: the same page, and of its address only ?room= changed. The page already
 *  holds every room, so nothing it loaded needs loading again (web.film.tsx → shouldRevalidate). */
export function roomStepOnly(from: URL, to: URL): boolean {
  if (from.pathname !== to.pathname) return false;
  const rest = (u: URL) => { const p = new URLSearchParams(u.search); p.delete("room"); p.sort(); return p.toString(); };
  return rest(from) === rest(to) && from.searchParams.get("room") !== to.searchParams.get("room");
}
/** The room a hero is made in — exactly one. */
export const roomOfHero = (rooms: ReadonlyArray<FilmRoom>, heroId: string | null | undefined): FilmRoom | null =>
  rooms.find((r) => r.options.some((op) => op.heroId === heroId)) || null;
/** The door a link's way (?way=) rings: a way that IS a room (anime, kids, sung, cam). The ladder's three (still, told,
 *  acted) are in every genre room — they ring no door and preselect that telling instead (defaultOption). */
export const roomOfWay = (rooms: ReadonlyArray<FilmRoom>, way: WayKey | null | undefined): FilmRoom | null => {
  const kind: RoomKind | null = way === "anime" ? "anime" : way === "kids" ? "kids" : way === "sung" ? "music" : way === "cam" ? "cam" : null;
  return kind ? rooms.find((r) => r.kind === kind) || null : null;
};
/** What a room opens with: the telling a link asked for (?way=still|told|acted) where the room has it, else Narrated
 *  Video ("Most popular"), else its first (Action: the Acted Film; an anime's first style; the cartoon; the Music Video). */
export function defaultOption(room: FilmRoom, way?: WayKey | null): RoomOption | null {
  return (way ? room.options.find((op) => op.key === way) : undefined) || room.options.find((op) => op.key === "told") || room.options[0] || null;
}
/** What Start does for a pick of a room: enter the builder as that hero on that rung (web.film.tsx → enterFormat) — or,
 *  for a camera, follow its link. Null where the pick is not the room's. */
export function roomStart(room: FilmRoom, pick: string | null | undefined): { heroId: string; rung?: StoryPictures } | { href: string } | null {
  if (room.kind === "cam") { const c = room.cameras.find((x) => x.key === pick) || room.cameras[0]; return c ? { href: c.href } : null; }
  const op = room.options.find((x) => x.key === pick);
  return op ? { heroId: op.heroId, ...(op.rung ? { rung: op.rung } : {}) } : null;
}
/** The three idea starters under a room's box: the genre's own (film-genres.ts → dealStarters, by the day — an acted
 *  pick's are those a film can film); for Kids, Music and Caught on Cam, the guide box's own and two more. */
export function roomStarters(room: FilmRoom, pick: string | null | undefined, day: number): string[] {
  if (room.kind === "kids" || room.kind === "music" || room.kind === "cam") {
    const own = HERO_STARTERS.only.filter((s) => (room.kind === "cam" ? s.route.way === "cam" : room.options.some((op) => op.heroId === s.route.heroId))).map((s) => s.text);
    return [...own, ...ROOM_STARTERS[room.kind]].slice(0, 3);
  }
  const op = room.options.find((x) => x.key === pick) || defaultOption(room);
  return op ? dealStarters(op.tmpl, day, 3, { acted: op.acted }) : [];
}

/* ---- PHASE ONE (PHASE1_ROOMS): the room does half the builder's work ----
 * Nothing below makes, prices or submits anything: each is a rule the page (web.film.tsx) reads so that the room and
 * the builder can never say two things. */

/** The hero a phase-one room's pick stands for — the builder the room is PHASE ONE of. Null for any other room, and
 *  for a pick that is not the room's. The page keeps its builder ON that hero while the room is open (web.film.tsx →
 *  syncRoom), so the cast picked in the room is the builder's own cast state, under the builder's own rules for that
 *  telling — not a copy handed over at Start. */
export const phaseHero = (room: FilmRoom | null | undefined, pick: string | null | undefined): string | null =>
  (room?.phase1 ? room.options.find((op) => op.key === pick)?.heroId ?? null : null);

/** A slot of the room's cast row takes a face: the one who was in it steps out — or, when the face was already in
 *  another slot, the two change places. An open slot is the next free place. Never more than `max`, never one face
 *  twice. (To EMPTY a slot the page un-picks its face — the builder's own toggle.) */
export function swapPick(picks: ReadonlyArray<string>, slot: number, id: string, max: number): string[] {
  const cur = picks.slice(0, Math.max(0, Math.floor(max) || 0));
  if (!id || slot < 0 || slot >= max) return cur;
  const from = cur.indexOf(id);
  if (from === slot) return cur;
  if (slot >= cur.length) return from >= 0 ? cur : [...cur, id];
  const next = [...cur];
  if (from >= 0) next[from] = cur[slot];
  next[slot] = id;
  return next;
}

/** WHAT A SECOND OF A TELLING COMES TO, in tokens (the owner: "there needs to be estimated token cost per second under
 *  those cards to make things even clearer"). It is the page's OWN figure, divided: `charge` is the one function that
 *  quotes and charges a film (plan-config.ts → estimateFilmTokens) — and, while that is zero (films are free while they
 *  are finished), the estimate the Length step shows beside "free" (film-length.ts → tokensFor, at the telling's rung:
 *  priceWay). The very expression of the builder's Length card (web.film.tsx → lenTokens), at the length the builder
 *  opens with, over the seconds that length runs. `free` = nothing is charged today. Null where there is no figure. */
export function tellingRate(
  o: { acted: boolean; /** told over its STILL pictures (or on a server whose pictures cannot move) */ still?: boolean; /** the builder's opening length: shots, or told scenes */ shots: number; /** a slow narrator's seconds a scene */ per?: number },
  charge: (shots: number) => number,
): { tokens: number; seconds: number; perSecond: number; free: boolean } | null {
  const way = o.acted ? "acted" : "narrated";
  const seconds = secondsFor(way, o.shots, o.acted ? undefined : o.per);
  const charged = Math.max(0, Number(charge(o.shots)) || 0);
  const tokens = charged > 0 ? charged : tokensFor(priceWay(way, !o.acted && !!o.still), seconds);
  if (!(seconds > 0) || !(tokens > 0)) return null;
  return { tokens, seconds, perSecond: Math.round((tokens / seconds) * 10) / 10, free: charged === 0 };
}

/** THE BUILDER'S LOOK WHEN IT IS ENTERED FROM A ROOM (the owner: "going from horror's dark phase one to light phase two
 *  is odd, both should be dark"): a dark room's builder is dark whatever the app's switch says — for that visit; from
 *  any other room, or from none, it is the member's own theme. */
export const builderLook = <T extends string>(room: Pick<FilmRoom, "dark"> | null | undefined, theme: T): T | "dark" => (room?.dark ? "dark" : theme);

/* ---- PHASE ONE, THE FIVE (2026-11-30 — the owner, of the five ideas put to him for Horror's room: "Do all five ideas -
 * we will then test a video through this new room and if flawless we will discuss switch for the other rooms") ----
 *   1 the total on Start            roomTotal, lengthSaid
 *   2 three seconds of each telling ROOM_SAMPLES, roomSamples
 *   3 length and shape in the room  ROOM_SHAPES (the length is the builder's own slider and state: web.film.tsx)
 *   4 "Surprise me"                 dealCast, roomSurprise
 *   5 the last cast, remembered     ROOM_CAST_KEY, readRoomCast, cleanRoomCast, mergeRoomCast, packRoomCast
 * Each is for a phase-one room only, and each is a rule the page reads: nothing here makes, prices, spends or stores. */

/** 1 · THE TOTAL ON START ("Start ▶ · ≈ 115 tokens · 23 seconds"): what the film as it stands comes to, and how
 *  long it runs. It is tellingRate's own two figures — so the very expression of the builder's Length slider
 *  (web.film.tsx → lenTokens: the one function that quotes and charges a film, estimateFilmTokens; while that is zero,
 *  film-length.ts's estimate at the telling's rung) at the length the builder HOLDS, never a second sum: the number on
 *  Start, the number on the slider above it and the number the builder shows after Start are one number. (Who is cast
 *  is not an input because it is not one of the price function's: a cast of three is charged what a cast of none is.)
 *  `free` = nothing is charged today — the figure is what it WOULD come to. Null where there is nothing to say. */
export function roomTotal(
  o: { acted: boolean; still?: boolean; /** the length the builder holds: shots, or told scenes */ shots: number; per?: number },
  charge: (shots: number) => number,
): { tokens: number; seconds: number; free: boolean } | null {
  const r = tellingRate(o, charge);
  return r ? { tokens: r.tokens, seconds: r.seconds, free: r.free } : null;
}
/** A length as the room says it: under a minute, its seconds ("23 seconds"); from a minute on, the clock the
 *  Length slider shows ("1:44") — nobody says "104 seconds". */
export const lengthSaid = (seconds: number): { seconds: number; clock: null } | { seconds: null; clock: string } => {
  const s = Math.max(0, Math.round(Number(seconds) || 0));
  return s < 60 ? { seconds: s, clock: null } : { seconds: null, clock: filmClock(s) };
};

/** 2 · THREE SECONDS OF EACH TELLING, so the difference is SEEN: the same moment as still pictures, as moving video,
 *  and acted. By room, then by the telling's key (a genre room's: "still" · "told" · "acted"): the file's path under
 *  public/ WITHOUT its ending — `<path>.mp4` is the clip (about three seconds, muted, safe to crop to a phone's shape)
 *  and `<path>.jpg` its poster. A room or a telling with no entry is drawn exactly as it was, with its picture.
 *  tests/film-room-phase1.test.ts holds every file named here to being on disk. */
export const ROOM_SAMPLES: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  horror: { still: "/film-samples/horror-pictures", told: "/film-samples/horror-video", acted: "/film-samples/horror-acted" },
};
export type RoomSample = { src: string; poster: string };
/** The samples a room's cards show, by the option's key — a phase-one room's only, and only for the tellings the room
 *  HAS on this page (no still rung where pictures cannot move). */
export function roomSamples(room: Pick<FilmRoom, "key" | "phase1" | "options"> | null | undefined): Record<string, RoomSample> {
  const named = room?.phase1 ? ROOM_SAMPLES[room.key] : undefined;
  const out: Record<string, RoomSample> = {};
  if (!room || !named) return out;
  for (const op of room.options) { const base = named[op.key]; if (base) out[op.key] = { src: `${base}.mp4`, poster: `${base}.jpg` }; }
  return out;
}

/** 3 · THE SHAPES a room offers: the builder's own three, in the builder's order and by the builder's names (web.film.tsx,
 *  the Shape step: Wide · Vertical · Square). The one picked is the builder's own `filmAspect`. */
export const ROOM_SHAPES = [{ key: "16:9", name: "Wide" }, { key: "9:16", name: "Vertical" }, { key: "1:1", name: "Square" }] as const;

/** A pick out of `n`, by a throw between 0 and 1 (the page hands in Math.random; a test, its own). */
const throwOf = (rand: () => number, n: number): number => {
  const r = Number(rand());
  return Math.max(0, Math.min(n - 1, Math.floor((r >= 0 && r < 1 ? r : 0) * n)));
};
/** 4 · A CAST, DEALT: `places` different faces out of `roster` — the ids the page hands in, which are the Cast step's own
 *  (web.film.tsx → starRoster), so nobody is dealt whom the builder could not pick. Fewer only when the roster is smaller. */
export function dealCast(roster: ReadonlyArray<string>, places: number, rand: () => number): string[] {
  const left = roster.filter((id, i, all) => !!id && all.indexOf(id) === i);
  const want = Math.max(0, Math.floor(Number(places) || 0));
  const out: string[] = [];
  while (out.length < want && left.length) out.push(left.splice(throwOf(rand, left.length), 1)[0]);
  return out;
}
/** "SURPRISE ME": one of the room's starters (roomStarters — never the one already in the box, while there is another)
 *  and a cast dealt into every place. `idea` is null where the room has no starter to give; the cast is dealt either way. */
export function roomSurprise(
  o: { starters: ReadonlyArray<string>; /** what the idea box holds now */ now?: string | null; roster: ReadonlyArray<string>; places: number },
  rand: () => number,
): { idea: string | null; cast: string[] } {
  const now = String(o.now ?? "").trim();
  const all = o.starters.filter((s, i, list) => !!String(s || "").trim() && list.indexOf(s) === i);
  const fresh = all.filter((s) => s.trim() !== now);
  const from = fresh.length ? fresh : all;
  return { idea: from.length ? from[throwOf(rand, from.length)] : null, cast: dealCast(o.roster, o.places, rand) };
}

/** 5 · THE LAST CAST, REMEMBERED PER ROOM — a convenience of this browser, nothing more (the page reads it in an effect
 *  and writes it when Start is pressed; both in try/catch). One key: { horror: { cast: [roster ids], monster: id | null } }. */
export const ROOM_CAST_KEY = "mm-room-cast-v1";
export type RoomCastPick = { cast: string[]; monster: string | null };
export type RoomCastMemory = Record<string, RoomCastPick>;
const idOf = (v: unknown): string => (typeof v === "string" && v.length > 0 && v.length <= 120 ? v : "");
/** What the browser kept, read: anything that is not that shape is nothing (never thrown). */
export function readRoomCast(raw: unknown): RoomCastMemory {
  let v: unknown = raw;
  if (typeof raw === "string") { try { v = JSON.parse(raw); } catch { return {}; } }
  if (!v || typeof v !== "object" || Array.isArray(v)) return {};
  const out: RoomCastMemory = {};
  for (const [room, e] of Object.entries(v as Record<string, unknown>).slice(0, 40)) {
    if (!/^[a-z0-9]{1,40}$/.test(room) || !e || typeof e !== "object" || Array.isArray(e)) continue;
    const cast = (Array.isArray((e as { cast?: unknown }).cast) ? ((e as { cast: unknown[] }).cast) : []).map(idOf).filter((id, i, all) => !!id && all.indexOf(id) === i).slice(0, 6);
    out[room] = { cast, monster: idOf((e as { monster?: unknown }).monster) || null };
  }
  return out;
}
/** A kept cast held to what the Cast step offers NOW: anybody no longer in its roster is dropped (a presenter deleted
 *  since), nobody twice, never more than the telling has places for; a monster only where the film has that row. */
export function cleanRoomCast(saved: Partial<RoomCastPick> | null | undefined, o: { stars: ReadonlyArray<string>; monsters?: ReadonlyArray<string>; max: number }): RoomCastPick {
  const max = Math.max(0, Math.floor(Number(o.max) || 0));
  const cast = (Array.isArray(saved?.cast) ? saved!.cast : []).filter((id, i, all) => typeof id === "string" && o.stars.includes(id) && all.indexOf(id) === i).slice(0, max);
  const monster = typeof saved?.monster === "string" && (o.monsters || []).includes(saved.monster) ? saved.monster : null;
  return { cast, monster };
}
/** The memory with one room's cast put in (the other rooms' kept as they were). */
export function mergeRoomCast(all: RoomCastMemory | null | undefined, room: string, pick: RoomCastPick): RoomCastMemory {
  const next = readRoomCast(all || {});
  if (!/^[a-z0-9]{1,40}$/.test(room)) return next;
  const one = readRoomCast({ [room]: pick })[room];
  if (one) next[room] = one;
  return next;
}
export const packRoomCast = (all: RoomCastMemory): string => JSON.stringify(readRoomCast(all));

/* ---- THE HOUSE (2026-11-30 — the owner, of mock-up B, "The House": "I like this one, it just needs further polished
 * and built from") ----
 * A room that is BOTH phase one and dark is drawn as a HOUSE (components/film/HorrorHouse.tsx): the whole page goes dark,
 * a hallway on the left lit by one bulb — the cast standing in it, the room's wings as its doors, a monster in the far
 * doorway — and the studio on the right. Horror is the pilot; a room's key added to HOUSE_ROOMS is all it takes (it must
 * be in PHASE1_ROOMS and DARK_ROOMS too). Every other room is drawn exactly as it was.
 * THE CAST RULE of these films, in his words: "Cast it from your avatars or we cast it for you — same for monsters". A
 * place nobody was picked for is said that way and never as "we invent …"; the engine does what it always did with it.
 * Nothing below makes, prices, spends or stores anything. */

/** The rooms drawn as a house. */
export const HOUSE_ROOMS: readonly string[] = ["horror"];
/** Is this room drawn as a house? Only one that is phase one AND dark AND named. */
export const isHouse = (room: Pick<FilmRoom, "key" | "phase1" | "dark"> | null | undefined): boolean =>
  !!room && !!room.phase1 && !!room.dark && HOUSE_ROOMS.includes(room.key);
/** The studio's heading in a house, by room — one line each, said through t(). */
export const HOUSE_HEADS: Readonly<Record<string, string>> = { horror: "Make a horror film" };
/** THE SET of a house, by room (2026-11-30, the owner of the drawn hallway: "try a realism one, this one is pretty
 *  cartoony"): the hall IS a photograph — `still`, 1600 × 1986 (4:5), in public/film-rooms/ — and `loop` is the same
 *  frame as a short silent video (the bulb sways and flickers, dust drifts; the hall is whole without it). `shelf` is
 *  what the room's shelf of tapes is called, said through t(). Everything the hall shows is placed in percent of the
 *  photograph (HorrorHouse.tsx), so a new still must keep the same doorway, door, shelf and carpet — or bring its own. */
export const HOUSE_SETS: Readonly<Record<string, { still: string; loop: string; shelf: string }>> = {
  horror: { still: "/film-rooms/horror-hall.jpg", loop: "/film-rooms/horror-hall.mp4", shelf: "Your horror films" },
};

/** WHO IS IN IT, READ BACK in a house ("TUNDE & VALENTINA vs. HOWL"): the people picked, in their order, then the
 *  monster where the film has one. `words` are the page's own, already translated: `open` for a cast nobody was picked
 *  for ("a cast we pick for you"), `vs` with the monster's name in it, `vsOpen` for a monster nobody picked — and
 *  `bothOpen`, where the page has it, for a film with NOBODY picked at all: said once ("we pick the cast and the
 *  monster"), not as two halves glued with a "vs." ("a cast we pick for you vs. a monster we pick"). */
export function castSaid(
  o: { stars: ReadonlyArray<string>; /** undefined: this film has no monster · null: nobody picked one */ monster?: string | null; /** the people named are ones WE cast (the hall's revolving pair): said so */ ours?: boolean },
  words: { open: string; vs: (name: string) => string; vsOpen: string; bothOpen?: string; /** "we cast {names} for you" */ ours?: (names: string) => string },
): string {
  const names = o.stars.map((n) => String(n || "").trim()).filter(Boolean);
  const people = names.length ? (o.ours && words.ours ? words.ours(names.join(" & ")) : names.join(" & ")) : words.open;
  if (o.monster === undefined) return people;
  const m = String(o.monster || "").trim();
  if (!names.length && !m && words.bothOpen) return words.bothOpen;
  return `${people} ${m ? words.vs(m) : words.vsOpen}`;
}

/** THE MONSTER IN THE FAR DOORWAY while nobody is picked: it cycles through every monster the page has, one a beat.
 *  The one standing there at beat `tick` (0, 1, 2 …), or -1 when there is none. */
export const monsterAt = (count: number, tick: number): number => {
  const n = Math.max(0, Math.floor(Number(count) || 0));
  if (!n) return -1;
  const t = Math.floor(Number(tick) || 0);
  return ((t % n) + n) % n;
};
/** How long a monster stands in the doorway before the light cuts to the next, in ms. */
export const MONSTER_BEAT_MS = 4600;

/* ---- THE HALL HOLDS FOUR, AND ITS CAST REVOLVES (2026-12-01 — the owner, of the Horror hall: "Limiting to two
 * characters feels pretty off though, four seems more realistic (four + Monster) maybe two as the default with two
 * shadow silhouettes that can be selected also", and "would it be better for it to revolve avatars for a better look
 * until selecting one?") ----
 * The hall (HorrorHouse.tsx) has FOUR places: two LIT ones at the front, and two more a step further in, which stand as
 * dark silhouettes ("Add someone") until somebody is picked for them.
 * WHAT A FILM CAN TRULY HOLD is less than four today, and the hall never offers a place the film would lose:
 *   · a told film (Narrated Pictures, Narrated Video) draws a scene from THREE reference pictures at most
 *     (narrated-story.server.ts: `who[k].picked.map((p) => picked[p]).slice(0, sheet ? 2 : 3)`), and the page posts FOUR
 *     cast entries at most, the monster among them and last (web.film.tsx → parseStoryCast: `.slice(0, 4)`) — four people
 *     and a monster would post five, and the monster is the one cut off;
 *   · an acted film shows TWO people to a picture (film-dialogue.server.ts: `isTwoHander = allSpeakers.length === 2` —
 *     one master picture of the two per place), and its Cast step offers two places (web.film.tsx: `maxPick`).
 * So ENGINE_CAST is what the hall is held to (hallPlaces), and it is the Cast step's own `maxPick` — one number.
 * tests/film-rooms.test.ts holds these to the engine's own lines: the day the engine takes four, that test says so.
 * Nothing below makes, prices, spends or stores anything. */

/** How many places the hall is BUILT for, and how many of them are the lit ones at the front. */
export const HALL_PLACES = 4;
export const HALL_LIT = 2;
/** How many picked people a film truly holds today, by the way it is told (see above). */
export const ENGINE_CAST = { narrated: 3, acted: 2 } as const;
/** The places the hall shows for a telling: never more than the film holds, never more than the hall has. */
export const hallPlaces = (o: { acted: boolean }): number => Math.max(HALL_LIT, Math.min(HALL_PLACES, o.acted ? ENGINE_CAST.acted : ENGINE_CAST.narrated));

/** How long the two at the front stand before one of them changes, in ms. */
export const REVOLVE_MS = 5000;
/** WHO THE HALL REVOLVES THROUGH: the customer's own avatars first, then the stock cast — people only (a monster has
 *  its own doorway), in the order they come, nobody twice. Ids. */
export function revolveOrder(roster: ReadonlyArray<{ id: string; custom?: boolean | null; kind?: string | null }>): string[] {
  const people = roster.filter((r) => !!r && !!r.id && (r.kind || "person") === "person");
  return [...people.filter((r) => !!r.custom), ...people.filter((r) => !r.custom)].map((r) => r.id).filter((id, i, all) => all.indexOf(id) === i);
}
/** Which of the two lit places changes at turn `turn` (1, 2, 3 …): the left, then the right, then the left — ONE at a
 *  time, never both. -1 before the first turn. */
export const revolveSlot = (turn: number): number => {
  const t = Math.floor(Number(turn) || 0);
  return t < 1 ? -1 : t % 2 === 1 ? 0 : 1;
};
/** THE PAIR STANDING IN THE LIT PLACES at turn `turn` (0 = as the hall is walked into: the first two of `order`). Each
 *  turn the next face of `order` steps into the place whose turn it is (revolveSlot) and the one beside them stays — so
 *  the two are never the same person, and nobody waits longer than the list is long. Fewer than two only when `order`
 *  is; with exactly two, they simply stand. */
export function revolvePair(order: ReadonlyArray<string>, turn: number): string[] {
  const ids = order.filter((id, i, all) => !!id && all.indexOf(id) === i);
  const n = ids.length;
  if (n <= HALL_LIT) return ids.slice();
  const t = Math.max(0, Math.floor(Number(turn) || 0));
  // (the newcomer of turn k is ids[(k + 1) % n]: the left place last changed at the latest odd turn, the right at the latest even one)
  const lastOdd = t % 2 === 1 ? t : t - 1;
  const lastEven = t % 2 === 0 ? t : t - 1;
  return [lastOdd >= 1 ? ids[(lastOdd + 1) % n] : ids[0], lastEven >= 2 ? ids[(lastEven + 1) % n] : ids[1]];
}
/** DOES IT REVOLVE? Only until the customer has anything to do with the cast: nobody picked, no figure tapped or
 *  focused and no tray opened (`held`), no cast kept from a visit before (`saved`) — and only with somebody to change
 *  to. (Less motion is the hall's to know: it never starts the clock then.) */
export const revolves = (o: { count: number; picked: number; held?: boolean; saved?: boolean }): boolean =>
  o.count > HALL_LIT && !(o.picked > 0) && !o.held && !o.saved;
/** WHO STANDS IN THE LIT PLACES: the people picked, in their places — and, in a lit place nobody is picked for, the one
 *  we cast: the pair's own face for that place, or (when that one is already in the film) the next of the pair, then of
 *  `order`, who is not. `ours[k]`: place k is one we cast. Never one person twice; shorter than HALL_LIT only when
 *  there is nobody left to stand there. */
export function hallStand(picked: ReadonlyArray<string>, pair: ReadonlyArray<string>, order: ReadonlyArray<string> = []): { ids: string[]; ours: boolean[] } {
  const mine = picked.filter((id, i, all) => !!id && all.indexOf(id) === i);
  const ids: string[] = [];
  const ours: boolean[] = [];
  for (let k = 0; k < HALL_LIT; k++) {
    if (mine[k]) { ids.push(mine[k]); ours.push(false); continue; }
    const free = (id: string | undefined): id is string => !!id && !mine.includes(id) && !ids.includes(id);
    const who = free(pair[k]) ? pair[k] : [...pair, ...order].find(free);
    if (!who) break;
    ids.push(who); ours.push(true);
  }
  return { ids, ours };
}
/** THE HALL'S WHOLE CAST, in its order — what Start sends: the lit places (hallStand), then whoever was picked for the
 *  places behind them. Held to `max`. */
export function hallCast(picked: ReadonlyArray<string>, pair: ReadonlyArray<string>, order: ReadonlyArray<string>, max: number): string[] {
  const lit = hallStand(picked, pair, order).ids;
  const rest = picked.filter((id, i, all) => !!id && all.indexOf(id) === i && !lit.includes(id));
  return [...lit, ...rest].slice(0, Math.max(0, Math.floor(Number(max) || 0)));
}
/** A PICKED FACE IN A LIT PLACE IS HANDED BACK TO US ("We cast it for you" on somebody the customer chose): the hall
 *  as it stands (`hall`, hallCast's list) with THAT place given to the one we would cast there — the pair's own face
 *  for it, else the next of the pair, then of `order`, who is not already in the hall — and everybody else exactly
 *  where they stand. (Taking the name out of the list instead moved the one beside them a place to the left.) Null
 *  when the place is not a lit one, nobody stands in it, or there is nobody left to cast: the caller then simply
 *  un-picks, as it always did. */
export function hallHandBack(hall: ReadonlyArray<string>, slot: number, pair: ReadonlyArray<string>, order: ReadonlyArray<string> = []): string[] | null {
  if (!Number.isInteger(slot) || slot < 0 || slot >= HALL_LIT || !hall[slot]) return null;
  const sub = [pair[slot], ...pair, ...order].find((id) => !!id && !hall.includes(id));
  if (!sub) return null;
  const next = hall.slice();
  next[slot] = sub;
  return next;
}
/** IS A KEPT CAST ONE THAT STOPS THE HALL REVOLVING? Only one that still puts SOMEBODY in the hall — `back` is the
 *  kept entry already held to today's roster (cleanRoomCast). An entry with nobody in it is not a cast: until
 *  2026-12-01 every Start wrote one (`{cast:[],monster:null}`) even with nobody picked, and a kept monster alone
 *  says nothing about the people. */
export const keptStopsRevolve = (back: { cast?: ReadonlyArray<string> | null } | null | undefined): boolean => !!back && Array.isArray(back.cast) && back.cast.length > 0;

/** The genre room a template's films are made in ("horror" → "horror"; Drama's template, `testmovie` → "drama") — the
 *  key filmRooms gives that room. Null for a template that is not a story's. */
export const roomKeyOfTmpl = (tmpl: string | null | undefined): string | null => {
  const of = FILM_HEROES.filter((h) => h.tmpl === tmpl && (h.told === "acted" || h.told === "narrated"));
  const face = of.find((h) => h.told === "acted") || of[0];
  return face ? roomKeyOf(face.card) : null;
};

/** One film on a house's shelf of tapes ("Your films"). */
export type RoomFilm = { id: string; title: string; video: string; poster: string | null; told: "still" | "told" | "acted" };
/** THE SHELF OF TAPES: a member's newest films of each room that is a house — at most `limit` a room, newest first, as
 *  the rows come. The rows are the story films the page ALREADY read for "Next episode" (web.film.tsx's loader): this
 *  only sorts them by room, so the shelf costs no query. A row with no video, or of a room that is not a house, is not
 *  on a shelf. */
export function shelfFilms(
  rows: ReadonlyArray<{ id: string; title?: string | null; tmpl?: string | null; video?: string | null; poster?: string | null; told: RoomFilm["told"] }>,
  limit = 6,
): Record<string, RoomFilm[]> {
  const out: Record<string, RoomFilm[]> = {};
  const max = Math.max(0, Math.floor(Number(limit) || 0));
  for (const r of rows) {
    const key = roomKeyOfTmpl(r.tmpl);
    const video = String(r.video || "").trim();
    if (!key || !HOUSE_ROOMS.includes(key) || !video || !r.id) continue;
    const list = out[key] || (out[key] = []);
    if (list.length >= max || list.some((f) => f.id === r.id)) continue;
    list.push({ id: r.id, title: String(r.title || "").replace(/\s+/g, " ").trim().slice(0, 80), video, poster: r.poster ? String(r.poster) : null, told: r.told });
  }
  return out;
}
