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

/** THE NINE. A row is the per-house switch: it is here only once its plate is on disk (tests/film-genre-houses.test.ts). */
export const GENRE_HOUSES: Readonly<Record<string, GenreScene>> = {
  drama: {
    key: "drama", head: "Make a drama",
    set: { still: "/film-rooms/drama-hall.jpg", loop: "", shelf: "Your drama films" },
    glow: "#F5B041", leak: "#FFC873",
    dip: [[0.6, 220], [1, 160]], steady: true,
    moment: { name: "ghost light", every: [40, 70], ms: 700, dip: [[0.05, 700]] },
    special: {
      title: "In their own words", line: "One of your cast tells it as 'I', in their own voice.", pick: "Who tells it?", note: "For narrated films.", ready: false,
      // (every card ONE picture that goes with its words — never a three-panel strip, never another film's titles: the
      //  card-*.jpg are single panels cut from the app's own strips, free — the review of 2026-12-06)
      items: [
        { key: "teller", name: "Told by one of your cast", still: `${L}film-still-avatardialogue.jpg`, go: { kind: "teller" } },
        { key: "letter", name: "The letter I never sent", idea: "The letter I never sent", still: `${L}card-letterbox.jpg`, go: { kind: "box" } },
        { key: "sister", name: "The night I chose my sister over the job", idea: "The night I chose my sister over the job", still: `${L}card-night-train.jpg`, go: { kind: "box" } },
        { key: "family", name: "I found my father's second family", idea: "I found my father's second family", still: `${L}film-still-moral.jpg`, go: { kind: "box" } },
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
      title: "Caught on the house cam", line: "Funny moments, filmed like a real home security camera.", pick: "Pick a funny moment", ready: false,
      items: [
        // (a house cam films an empty room until something happens in it: the kitchen, the hallway)
        { key: "fridge", name: "The dog learns to open the fridge", idea: "The dog learns to open the fridge", still: "/film-rooms/moral-hall.jpg", look: "cctv", go: { kind: "link", href: ff("house"), handoff: true } },
        { key: "vacuum", name: "Grandpa vs. the robot vacuum", idea: "Grandpa vs. the robot vacuum", still: "/film-rooms/comedy-hall.jpg", look: "cctv", go: { kind: "link", href: ff("house"), handoff: true } },
        { key: "party", name: "The surprise party shows up a day early", idea: "The surprise party shows up a day early", still: `${L}film-still-comedy.jpg`, look: "cctv", go: { kind: "link", href: ff("house"), handoff: true } },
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
      title: "Our song", line: "The two of them sing a duet, music-video style.", pick: "Pick a duet", ready: false,
      items: [
        // (a duet is two people: the two of them in the rain; two strangers on one bench)
        { key: "rooftop", name: "A love duet on a rainy rooftop", idea: "A love duet on a rainy rooftop", still: `${L}film-still-romance.jpg`, go: { kind: "walk", room: "music", pick: "musicvideo" } },
        { key: "umbrella", name: "Two strangers who share one umbrella", idea: "Two strangers who share one umbrella", still: `${L}card-bench.jpg`, go: { kind: "walk", room: "music", pick: "musicvideo" } },
        { key: "wedding", name: "Our song, played at the wrong wedding", idea: "Our song, played at the wrong wedding", still: `${L}film-still-comedy.jpg`, go: { kind: "walk", room: "music", pick: "musicvideo" } },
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
      title: "Magic today", line: "Magic turns up in the world we live in now.", pick: "Pick some magic", ready: false,
      // (each passes film-genres.ts → setToday: the engine sets it TODAY, in modern clothes — FANTASY_TODAY)
      items: [
        { key: "dryer", name: "A laundromat dryer gives back whatever you lost — and takes something you love.", idea: "A laundromat dryer gives back whatever you lost — and takes something you love.", still: "/film-rooms/romance-hall.jpg", go: { kind: "box" } },
        { key: "lift", name: "The lift in an old apartment block stops at a floor that wasn't there yesterday.", idea: "The lift in an old apartment block stops at a floor that wasn't there yesterday.", still: "/film-rooms/comedy-hall.jpg", go: { kind: "box" } },
        // (a night corridor under a strip light — not the sci-fi ship's)
        { key: "vending", name: "A vending machine on a hospital night shift gives each nurse what she needs, never what she paid for.", idea: "A vending machine on a hospital night shift gives each nurse what she needs, never what she paid for.", still: "/film-rooms/thriller-hall.jpg", go: { kind: "box" } },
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
      title: "Sighting", line: "Something in the sky, filmed on a phone.", pick: "Pick a sighting", ready: false,
      items: [
        // (each its own sky: beams in the night fog over the water, a lone watcher under a burning sky, stars at a round window)
        { key: "lake", name: "Lights over the lake at 3 a.m.", idea: "Lights over the lake at 3 a.m.", still: `${L}card-night-beams.jpg`, look: "phone", go: { kind: "link", href: ff("phone"), handoff: true } },
        { key: "meteor", name: "The meteor that stopped mid-air", idea: "The meteor that stopped mid-air", still: `${L}film-still-shortfilm.jpg`, look: "phone", go: { kind: "link", href: ff("phone"), handoff: true } },
        { key: "plane", name: "Something keeps pace with the plane", idea: "Something keeps pace with the plane", still: `${L}card-porthole.jpg`, look: "phone", go: { kind: "link", href: ff("phone"), handoff: true } },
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
      title: "Sword fight", line: "A hand-drawn duel, anime style. We draw the fighters.", pick: "Pick a duel", note: "No blood, and nobody gets hurt on screen.", ready: false,
      items: [
        // (the style's own three pictures: a leap over the rooftops, a wanderer with a lantern, two facing off in the rain)
        { key: "rooftop", name: "Two swordswomen settle an old debt on a rooftop", idea: "Two swordswomen settle an old debt on a rooftop", still: `${L}film-still-animeblade-tall.jpg`, go: { kind: "walk", room: "anime", pick: "animeblade" } },
        { key: "noodles", name: "A wandering swordsman guards a noodle stall", idea: "A wandering swordsman guards a noodle stall", still: `${L}card-blade-wanderer.jpg`, go: { kind: "walk", room: "anime", pick: "animeblade" } },
        { key: "market", name: "The last duel at the night market", idea: "The last duel at the night market", still: `${L}card-blade-duel.jpg`, go: { kind: "walk", room: "anime", pick: "animeblade" } },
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
      title: "The found tape", line: "Solve it from an old home video.", pick: "Pick a tape", ready: false,
      items: [
        { key: "painting", name: "The party tape: who moved the painting?", idea: "The party tape: who moved the painting?", still: `${L}film-still-mystery.jpg`, look: "vhs", go: { kind: "link", href: ff("camcorder"), handoff: true } },
        { key: "summer", name: "The last tape from the summer house", idea: "The last tape from the summer house", still: `${L}film-still-testmovie.jpg`, look: "vhs", go: { kind: "link", href: ff("camcorder"), handoff: true } },
        { key: "dog", name: "The night the dog went missing", idea: "The night the dog went missing", still: `${L}card-night-hall.jpg`, look: "vhs", go: { kind: "link", href: ff("camcorder"), handoff: true } },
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
      // (the words are what Channels really does: a show makes its episodes ON ITS OWN, three a week at the slowest —
      //  CADENCE / SHOW_CADENCES, creator-series.server.ts and character-series.ts; there is no weekly one — until it is
      //  paused. The review of 2026-12-06: "A lesson every week" promised a cadence the app does not have)
      // (the door's one line stands on a phone's two-line sign: the review's longer line was cut there, "You pick ho…")
      title: "A lesson show", line: "A new lesson, made on its own. You pick how often.", pick: "Start a show", note: "New episodes are made on their own (3 a week at the slowest) until you pause it. Nothing is posted until you say so.", ready: false,
      items: [
        // (a stock character — never anyone's own: the show's star is picked again on the Channels page)
        { key: "show", name: "A show with Coco the capybara", still: "/avatars/coco_0.jpg", go: { kind: "link", href: "/web/channels?kind=show&star=coco", handoff: false } },
      ],
    },
  },
};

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
    if (r.kind !== "genre" || !keys.includes(r.key) || !GENRE_HOUSES[r.key]) continue;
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
