/* THE GENRE HOUSES — Horror's house, nine more times (the owner, 2026-12-06: "We need interactive hubs similar to horror
 * for all of the themes and unique to the themes with a 'special' similar to caught on film section in horror").
 *
 * A genre house IS Horror's house (components/film/HorrorHouse.tsx): the same hall, the same cast standing in it, the
 * same studio beside it, on the page's own state and handlers. What makes it ITS genre is one row of this table — its
 * own photographed place (public/film-rooms/<key>-hall.jpg, drawn to Horror's own layout), its light (the glow of its
 * name, the line under its special door, the grade on its cast, the shape of its idle flicker), its one living MOMENT,
 * and its SPECIAL behind the left door — always something the app really makes — and one block of its own sheet
 * (components/film/genre-house-css.ts).
 *
 * ADMIN-ONLY, BEHIND SWITCHES (web.film.tsx's loader): a house is stamped onto its room only for an operator, and only
 * while FILM_GENRE_HOUSES is not "off" (a comma list — "drama,comedy" — names only those); its special door only while
 * FILM_SPECIALS is not "off". A member's page is exactly what it was. A row is in this table only once its plate is on
 * disk; `ready` is false on every special until one real film has been made through it and watched.
 *
 * Pure: no fetch, no storage, nothing of the server's. Nothing here makes, prices, spends or keeps anything. */
import type { FilmRoom } from "./film-rooms.ts";
import { switchOn } from "./film-rooms.ts";

/** Where a special's card goes when it is tapped (the page's handler, web.film.tsx → takeSpecial, does it — the house
 *  never stores or sends anything):
 *   link   another builder (found footage, character shows): the idea is handed over in this tab's sessionStorage only
 *          when `handoff` (a set premise — the body cam's traffic stop — is never replaced)
 *   walk   another room on THIS page (anime, music): its pick is made there, and the idea goes with it
 *   box    the idea goes into this house's own box
 *   teller one of the hall's cast tells the film as "I", in their own voice (a narrated film) */
export type SpecialGo =
  | { kind: "link"; href: string; handoff: boolean }
  | { kind: "walk"; room: string; pick: string }
  | { kind: "box" }
  /** a TEMPLATE of this room's own builder (mv-set.ts): the page switches it on — nothing is typed, nothing is left */
  | { kind: "set"; set: string }
  | { kind: "teller" };
export type SpecialItem = {
  key: string;
  /** what the card says — said through t() */
  name: string;
  /** its picture (public/…), and the clip that plays while it is looked at */
  still: string;
  clip?: string;
  /** the idea the card stands for, said through t(): the words that go into the box or are handed over */
  idea?: string;
  /** the camera it is filmed on, drawn over its picture (a look of the sheet's, not new art): cctv, phone, vhs */
  look?: "cctv" | "phone" | "vhs";
  go: SpecialGo;
};
export type GenreSpecial = {
  /** the door's words — its title and the one line under it — and the wing's heading; all through t() */
  title: string;
  line: string;
  pick: string;
  /** a short note under the wing's cards (through t()) */
  note?: string;
  /** made through the app and watched at least once: until then the door says "Soon" (it still opens, for an operator) */
  ready: boolean;
  items: readonly SpecialItem[];
};
export type GenreScene = {
  /** the room's key: drama, comedy, thriller, romance, fantasy, scifi, action, mystery, moral */
  key: string;
  /** the studio's heading — through t() */
  head: string;
  /** the same shape as HOUSE_SETS: the photograph, its loop, the shelf's name. The loop is made only once he has said yes
   *  to the still ("" until then: no film is asked for, and the photograph alone is the hall) */
  set: { still: string; loop: string; shelf: string };
  /** the colour of the name's glow, the markers and the light (hex) */
  glow: string;
  /** the light under the special door — two colours take turns */
  leak: string | readonly [string, string];
  /** what the idle flicker of the light is — Horror's timer (every 25–45 s), this house's shape: [level 0–1, ms] */
  dip: ReadonlyArray<readonly [number, number]>;
  /** A STEADY LIGHT (the owner, 2026-12-07: "comedy hub has the light flicker that horror does (but that doesnt make sense
   *  here)… a different feeling… same bones new layout to fit the themes"): its light never dips — no idle flicker, no dip
   *  to hide a swap. Its people change in its own way (genre-house-css.ts → SWAPS). Only a house whose world HAS a failing
   *  bulb — Thriller's car park, Mystery's storm — keeps Horror's. */
  steady?: boolean;
  /** THE ONE LIVING DETAIL no other house has: its name, how often (seconds, from–to), how long (ms), and the dip of the
   *  hall's light that goes with it (if any) */
  moment: { name: string; every: readonly [number, number]; ms: number; dip?: ReadonlyArray<readonly [number, number]> };
  /** the left door — null where the page has the specials switched off */
  special: GenreSpecial | null;
};

const L = "/landing/";
const ff = (camera: string, extra = "") => `/web/found-footage?camera=${camera}${extra}`;
/* THE SPECIALS, AGAIN (the owner, 2026-12-07 — each house's left door was "weak"; his list: Fantasy "Real Magic, Sword duels
 * IRL knights in armor, Jousting IRL armor and horses, competitions" + "dungeon explorer"; Moral "come up with something
 * better"; Mystery "needs new"; Action "simulated action of some kind irl"; Sci-fi "Realistic Ai technology clips, Robot
 * clips, alien footage, ufo clips irl" + "alien world explorer pov"; Romance "our song is weak" + "thirst trap clips";
 * Drama "simulated play Shakespeare style"; Comedy "simulated comedy show clips"). Most are REAL-LOOKING CLIPS — Found
 * Footage, its camera picked, the idea handed over; each card its own drawn picture (public/film-rooms/special/). */
const SP = "/film-rooms/special/";
/** a clip card: Found Footage on `camera`, the words handed over */
const clipCard = (house: string, key: string, name: string, camera: "house" | "phone" | "camcorder" | "bare", look?: SpecialItem["look"], idea = name): SpecialItem =>
  ({ key, name, idea, still: `${SP}${house}-${key}.jpg`, ...(look ? { look } : {}), go: { kind: "link", href: ff(camera), handoff: true } });
/** a box card: the idea goes into this house's own box */
const boxCard = (house: string, key: string, name: string, idea: string): SpecialItem => ({ key, name, idea, still: `${SP}${house}-${key}.jpg`, go: { kind: "box" } });

/** THE NINE. A row is the per-house switch: it is here only once its plate is on disk (tests/film-genre-houses.test.ts). */
export const GENRE_HOUSES: Readonly<Record<string, GenreScene>> = {
  drama: {
    key: "drama", head: "Make a drama",
    set: { still: "/film-rooms/drama-hall.jpg", loop: "", shelf: "Your drama films" },
    glow: "#F5B041", leak: "#FFC873",
    dip: [[0.6, 220], [1, 160]], steady: true,
    moment: { name: "ghost light", every: [40, 70], ms: 700, dip: [[0.05, 700]] },
    special: {
      // ON STAGE — "maybe it can be simulated play Shakespeare style": an acted film set on a theatre stage, in verse
      title: "On stage", line: "A filmed stage play, in Shakespeare's style.", pick: "Pick a play", note: "Acted on a theatre stage, in verse.", ready: false,
      items: [
        boxCard("drama", "crown", "Two brothers, one crown", "On a theatre stage, in Shakespearean verse: two brothers quarrel over their dead father's crown."),
        boxCard("drama", "letter", "The letter not meant for her", "On a theatre stage, in Shakespearean verse: a queen learns her husband's letter was never meant for her."),
        boxCard("drama", "office", "An office fight, played as Shakespeare", "On a bare theatre stage, in Shakespearean verse: two coworkers fight over who stole the promotion."),
      ],
    },
  },
  comedy: {
    key: "comedy", head: "Make a comedy",
    set: { still: "/film-rooms/comedy-hall.jpg", loop: "", shelf: "Your comedy films" },
    glow: "#FFE04A", leak: "#FFD27A",
    dip: [[0.55, 90], [1, 70], [0.7, 60]], steady: true,
    // (the lift arrives: its doors' light swells and settles — a ding, never the lights going out)
    moment: { name: "lift ding", every: [30, 50], ms: 1300 },
    special: {
      title: "Funny on camera", line: "House-cam moments and stand-up clips that look real.", pick: "Pick a funny moment", ready: false,
      items: [
        // (a house cam films an empty room until something happens in it: the kitchen, the hallway)
        clipCard("comedy", "fridge", "The dog learns to open the fridge", "house", "cctv"),
        clipCard("comedy", "vacuum", "Grandpa vs. the robot vacuum", "house", "cctv"),
        // "simulated comedy show clips": a stand-up set and a sketch, filmed from the crowd
        clipCard("comedy", "standup", "Stand-up: the comic's bit about the family group chat", "phone", "phone"),
        clipCard("comedy", "sketch", "Sketch show: the job interview that goes sideways", "bare"),
      ],
    },
  },
  thriller: {
    key: "thriller", head: "Make a thriller",
    set: { still: "/film-rooms/thriller-hall.jpg", loop: "", shelf: "Your thriller films" },
    glow: "#7CC4FF", leak: ["#FF4A3D", "#3D7BFF"],
    dip: [[0.4, 60], [1, 50], [0.3, 70]],
    moment: { name: "headlights", every: [30, 50], ms: 1400 },
    special: {
      title: "Body cam", line: "A police stop, filmed like a real body camera. Fiction.", pick: "Ride along", note: "Made up, with nobody hurt — and marked as an AI dramatization.", ready: false,
      items: [
        // (the vetted traffic stop holds: no idea is handed over — take.ts's own premise, within its bounds)
        { key: "traffic", name: "Traffic stop", still: `${L}ff-scare-traffic.jpg`, clip: `${L}ff-cam-bodycam.mp4`, go: { kind: "link", href: ff("bodycam", "&scare=traffic"), handoff: false } },
      ],
    },
  },
  romance: {
    key: "romance", head: "Make a love story",
    set: { still: "/film-rooms/romance-hall.jpg", loop: "", shelf: "Your love stories" },
    glow: "#FF7FA6", leak: "#FFB38A",
    dip: [[0.7, 260], [1, 240]], steady: true,
    moment: { name: "heartbeat", every: [25, 45], ms: 900 },
    special: {
      // CAUGHT ON CAMERA: LOVE — proposals, meet-cutes and "thirst trap clips" (adults, nothing explicit — project memory)
      title: "Caught on camera: love", line: "Proposals and thirst traps that look real.", pick: "Pick a moment", note: "Adults only, and nothing explicit.", ready: false,
      items: [
        clipCard("romance", "airport", "The airport proposal at arrivals", "phone", "phone"),
        clipCard("romance", "flashmob", "A flash-mob proposal in the train station", "phone", "phone"),
        clipCard("romance", "mirror", "Thirst trap: the slow mirror check before the date", "phone", "phone"),
        clipCard("romance", "beach", "Thirst trap: the beach walk in slow motion", "phone", "phone"),
      ],
    },
  },
  fantasy: {
    key: "fantasy", head: "Make a fantasy film",
    set: { still: "/film-rooms/fantasy-hall.jpg", loop: "", shelf: "Your fantasy films" },
    glow: "#3FE39A", leak: "#EAF6FF",
    dip: [[0.65, 180], [0.85, 120], [1, 140]], steady: true,
    moment: { name: "the door breathes", every: [40, 70], ms: 1600, dip: [[0.72, 400], [0.85, 300]] },
    special: {
      // REAL MAGIC — knights, jousts, competitions, street magic and the DUNGEON EXPLORER, filmed like it really happened
      title: "Real magic", line: "Knights, jousts and dungeons, filmed like it's real.", pick: "Pick a legend", ready: false,
      items: [
        clipCard("fantasy", "duel", "Two knights in full armour duel in a castle courtyard", "bare"),
        clipCard("fantasy", "joust", "Jousting: two armoured knights charge on horseback", "bare"),
        clipCard("fantasy", "games", "The strongest-knight games: armour, logs and a roaring crowd", "phone", "phone"),
        clipCard("fantasy", "magic", "A street magician floats a stranger's phone in mid-air", "phone", "phone"),
        // (a walk through a dungeon THEY describe — or, with the box empty, one we build)
        clipCard("fantasy", "dungeon", "Dungeon explorer: a torch-lit walk through a stone dungeon", "bare", undefined, "Dungeon explorer: a first-person walk through a torch-lit stone dungeon — its halls, its doors, what waits at the end."),
      ],
    },
  },
  scifi: {
    key: "scifi", head: "Make a sci-fi film",
    set: { still: "/film-rooms/scifi-hall.jpg", loop: "", shelf: "Your sci-fi films" },
    glow: "#4FF0E6", leak: "#4FF0E6",
    dip: [[0.5, 120], [0.8, 80], [1, 100]], steady: true,
    moment: { name: "something in the sky", every: [30, 60], ms: 2200 },
    special: {
      // CAUGHT ON CAMERA: THE FUTURE — robots, AI, UFOs, alien footage and the ALIEN WORLD EXPLORER
      title: "Caught on camera: the future", line: "Robots, UFOs and alien worlds that look real.", pick: "Pick a clip", ready: false,
      items: [
        { key: "lake", name: "Lights over the lake at 3 a.m.", idea: "Lights over the lake at 3 a.m.", still: `${L}card-night-beams.jpg`, look: "phone", go: { kind: "link", href: ff("phone"), handoff: true } },
        clipCard("scifi", "robodog", "The lab's robot dog goes off script", "phone", "phone"),
        clipCard("scifi", "humanoid", "A humanoid robot folds the laundry — then looks at the camera", "camcorder", "vhs"),
        clipCard("scifi", "trail", "Trail cam: something walks upright through the woods", "house", "cctv"),
        clipCard("scifi", "world", "Alien world explorer: first steps on a strange planet", "bare"),
      ],
    },
  },
  action: {
    key: "action", head: "Make an action film",
    set: { still: "/film-rooms/action-hall.jpg", loop: "", shelf: "Your action films" },
    glow: "#FF7A2E", leak: "#FFB067",
    dip: [[0.6, 140], [1, 120]], steady: true,
    moment: { name: "searchlight", every: [30, 50], ms: 1500 },
    special: {
      // HELMET CAM — "simulated action of some kind irl" (the anime duel "doesn't belong here")
      // (+ "bomb explosion clips hyper real" and "Natural disaster clips" — a stunt blast on a closed film set, a demolition,
      //  a storm chase, an eruption: nobody in harm's way, and marked as AI-made — real-looking disaster footage must never
      //  pass for news; project memory: fake news clips need an AI FICTION mark)
      title: "Caught on camera: action", line: "Stunts, blasts and storms that look real.", pick: "Pick a clip", note: "Fiction, and nobody gets hurt.", ready: false,
      items: [
        clipCard("action", "parkour", "Helmet cam: a rooftop parkour run across the city", "bare"),
        // ("POV series mountain biking, or sidebyside pov riding" — the owner, 2026-12-07: a ride that comes back each episode)
        clipCard("action", "bike", "POV series: mountain biking — a new trail every episode", "bare", undefined, "POV mountain biking series, episode one: a helmet-cam run down a cliff-edge trail."),
        clipCard("action", "sxs", "Side-by-side POV: off-road through the dunes", "bare", undefined, "First-person ride in an off-road side-by-side, tearing through desert dunes and a dry riverbed."),
        clipCard("action", "dashcam", "Dashcam: a getaway car weaves through the night city", "bare"),
        clipCard("action", "blast", "A stunt explosion on a closed film set, filmed from the crew", "phone", "phone"),
        clipCard("action", "demolition", "An old tower brought down by demolition at dawn", "phone", "phone"),
        clipCard("action", "tornado", "Storm chasers film a tornado crossing the fields", "phone", "phone"),
        clipCard("action", "volcano", "A volcano erupts, filmed from a sightseeing plane", "phone", "phone"),
      ],
    },
  },
  mystery: {
    key: "mystery", head: "Make a mystery",
    set: { still: "/film-rooms/mystery-hall.jpg", loop: "", shelf: "Your mysteries" },
    glow: "#A08CFF", leak: "#E8EEFF",
    dip: [[0.62, 240], [1, 200]],
    moment: { name: "lightning", every: [30, 60], ms: 900 },
    special: {
      // UNEXPLAINED — "weak needs new": clips nobody can explain, from the cameras in people's homes (eerie, never gory)
      title: "Unexplained", line: "Clips nobody can explain, from home cameras.", pick: "Pick a mystery", ready: false,
      items: [
        clipCard("mystery", "doorbell", "The doorbell rings at 3:07 every night — nobody is there", "house", "cctv"),
        clipCard("mystery", "parcel", "The parcel that keeps coming back", "house", "cctv"),
        clipCard("mystery", "mall", "Lights on in the empty shopping centre after closing", "phone", "phone"),
        { key: "painting", name: "The party tape: who moved the painting?", idea: "The party tape: who moved the painting?", still: `${L}film-still-mystery.jpg`, look: "vhs", go: { kind: "link", href: ff("camcorder"), handoff: true } },
      ],
    },
  },
  moral: {
    key: "moral", head: "Make a story with a lesson",
    set: { still: "/film-rooms/moral-hall.jpg", loop: "", shelf: "Your stories with a lesson" },
    glow: "#B8E36B", leak: "#FFD08A",
    dip: [[0.7, 300], [1, 260]], steady: true,
    moment: { name: "someone just left", every: [40, 70], ms: 1800 },
    special: {
      // INSTANT KARMA — "a lesson show is weak… come up with something better": what goes around comes around, caught on
      // camera (nobody hurt — a lesson, never a beating)
      title: "Instant karma", line: "What goes around comes around, caught on camera.", pick: "Pick a moment", ready: false,
      items: [
        clipCard("moral", "thief", "A parcel thief's getaway bike gets a flat tyre", "house", "cctv"),
        clipCard("moral", "splash", "A driver splashes the bus queue — then gets the parking ticket", "phone", "phone"),
        clipCard("moral", "groceries", "She pays for a stranger's groceries; a week later he interviews her", "phone", "phone"),
        clipCard("moral", "queue", "The queue jumper gets called to the back", "phone", "phone"),
      ],
    },
  },
  /* THE THREE FORMAT ROOMS AS HOUSES (the owner, 2026-12-07: "Anime, needs a hub" — "Kids cartoons and music also need
   * hubs"): the same bones, each its own photographed place drawn to the same layout, a steady light, its own special. */
  anime: {
    key: "anime", head: "Make an anime",
    set: { still: "/film-rooms/anime-hall.jpg", loop: "", shelf: "Your anime films" },
    glow: "#FF6FD8", leak: "#FFC2F0",
    dip: [[0.7, 200], [1, 160]], steady: true,
    moment: { name: "the city flickers on", every: [30, 55], ms: 1400 },
    special: {
      // (the hand-drawn duel left Action — "doesn't belong here" — and came home)
      title: "Sword fight", line: "A hand-drawn duel. We draw the fighters.", pick: "Pick a duel", note: "No blood, and nobody gets hurt on screen.", ready: false,
      items: [
        { key: "rooftop", name: "Two swordswomen settle an old debt on a rooftop", idea: "Two swordswomen settle an old debt on a rooftop", still: `${L}film-still-animeblade-tall.jpg`, go: { kind: "walk", room: "anime", pick: "animeblade" } },
        { key: "noodles", name: "A wandering swordsman guards a noodle stall", idea: "A wandering swordsman guards a noodle stall", still: `${L}card-blade-wanderer.jpg`, go: { kind: "walk", room: "anime", pick: "animeblade" } },
        { key: "market", name: "The last duel at the night market", idea: "The last duel at the night market", still: `${L}card-blade-duel.jpg`, go: { kind: "walk", room: "anime", pick: "animeblade" } },
      ],
    },
  },
  kids: {
    key: "kids", head: "Make a cartoon",
    set: { still: "/film-rooms/kids-hall.jpg", loop: "", shelf: "Your cartoons" },
    glow: "#FFC93C", leak: "#FFF1B8",
    dip: [[0.8, 200], [1, 160]], steady: true,
    moment: { name: "a bubble floats by", every: [25, 45], ms: 2400 },
    special: {
      title: "Bedtime stories", line: "A gentle cartoon to wind down the day.", pick: "Pick a story", ready: false,
      items: [
        boxCard("kids", "owl", "A sleepy owl counts the stars", "A sleepy owl counts the stars until she falls asleep."),
        boxCard("kids", "dragon", "The little dragon who was scared of the dark", "The little dragon who was scared of the dark learns the night is full of friends."),
        boxCard("kids", "sub", "Bath time for a tiny submarine", "Bath time for a tiny yellow submarine and its rubber-duck crew."),
      ],
    },
  },
  music: {
    key: "music", head: "Make a music video",
    set: { still: "/film-rooms/music-hall.jpg", loop: "", shelf: "Your music videos" },
    glow: "#B98CFF", leak: "#FFC77A",
    dip: [[0.7, 180], [1, 140]], steady: true,
    moment: { name: "the stage lights swell", every: [25, 45], ms: 1600 },
    special: {
      // (real-looking concert clips — Found Footage on a phone, the idea handed over)
      title: "Studio and front row", line: "Ready-made ways to shoot it.", pick: "Pick a template", ready: false,
      items: [
        // (the owner, 2026-12-31: "Studio template for Easymode music video" — the room's own builder, as a studio session)
        { key: "studio", name: "Studio session", still: `${SP}music-studio.jpg`, go: { kind: "set", set: "studio" } },
        clipCard("music", "stadium", "Front row at a stadium show as the lights come up", "phone", "phone"),
        clipCard("music", "subway", "A street singer in the subway draws a crowd", "phone", "phone"),
        clipCard("music", "openmic", "The quiet girl at open-mic night brings the house down", "phone", "phone"),
      ],
    },
  },
};
/** The rooms a house may be stamped on: the story genres, and the three format rooms that now have a house of their own. */
const HOUSE_KINDS: readonly string[] = ["genre", "anime", "kids", "music"];

/** The houses an account is offered: none for anyone but an operator, none while the switch says "off" — and, where the
 *  switch is a comma list ("drama,comedy"), only those. Only rows of GENRE_HOUSES are ever named. */
export function genreHouseKeys(env: unknown, admin: boolean): string[] {
  if (!admin || !switchOn(env)) return [];
  const all = Object.keys(GENRE_HOUSES);
  const said = String(env ?? "").toLowerCase().split(",").map((s) => s.trim()).filter(Boolean);
  const named = said.filter((k) => all.includes(k));
  return named.length ? all.filter((k) => named.includes(k)) : all;
}

/** THE STAMP: the genre rooms named become houses — phase one, dark, and a house — on the page's FRESH rooms (filmRooms
 *  builds them anew on every render). Nothing else is touched: Horror, Anime, Kids, Music and Caught on Cam never are. */
export function houseUp(rooms: FilmRoom[], keys: readonly string[]): void {
  for (const r of rooms) {
    if (!HOUSE_KINDS.includes(r.kind) || !keys.includes(r.key) || !GENRE_HOUSES[r.key]) continue;
    r.phase1 = true;
    r.dark = true;
    r.house = true;
  }
}

/** The scene a house is drawn with — its special left out where the page has the specials switched off. */
export function sceneOf(key: string | null | undefined, specials: boolean): GenreScene | undefined {
  const s = key ? GENRE_HOUSES[key] : undefined;
  if (!s) return undefined;
  return specials ? s : { ...s, special: null };
}

/** Every word a house says, for the dictionary's test: the heading, the shelf, the special's words and its cards'. */
export function sceneWords(s: GenreScene): string[] {
  const sp = s.special;
  return [s.head, s.set.shelf, ...(sp ? [sp.title, sp.line, sp.pick, ...(sp.note ? [sp.note] : []), ...sp.items.flatMap((i) => [i.name, ...(i.idea ? [i.idea] : [])])] : [])]
    .filter((w, i, all) => all.indexOf(w) === i);
}
