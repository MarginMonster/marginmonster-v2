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
  /** the room is PHASE ONE of its builder (PHASE1_ROOMS): the cast is picked here, each telling says what a second
   *  of it comes to, and the builder opens with Genre and Cast already done */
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
