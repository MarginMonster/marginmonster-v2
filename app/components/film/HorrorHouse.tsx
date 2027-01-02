/* THE HOUSE — a room that is phase one AND dark, drawn as the hub its owner picked (lib/film-rooms.ts → HOUSE_ROOMS,
 * isHouse; Horror is the pilot).
 *
 * The owner, 2026-11-30, of mock-up B (public/_preview-horror-hub-b.html, "The House"): "I like this one, it just needs
 * further polished and built from." And of what to build from it:
 *   "we need to make a general rule for these films (Cast it from your avatars or we cast it for you) same for monsters"
 *   "For monster in the back make it one of the monsters from avatars (custom or stock) and make it cycle through"
 *   "add the slider for length"   ·   "features … floating around within the room or under the feet of the cast avatars"
 *   "needs to look better and alive, mouse hover over films needs to make them come to life, i want it to be interactive"
 * And before it, of the plain room: "after clicking horror it doesn't feel much like a hub", "on desktop the room is
 * smaller than the page view", "it needs to say GOD DAMN when you enter it".
 *
 * And that evening, of the hall drawn in CSS: "I think we can do better on the overall room layout and try a realism
 * one, this one is pretty cartoony … the floating texts around the room kinda look a little booty, found footage thing
 * doesn't make sense or understandable to customer, 'howl? We cast the monster for you' doesn't make sense. Seriously
 * make this BANG BANG BANG BANG."
 *
 * WHAT IT IS. Left: THE HALL IS A PHOTOGRAPH (lib/film-rooms.ts → HOUSE_SETS; a silent loop of the same frame plays
 * over it where there is one). It is one fixed-ratio PLATE scaled to cover the hall — centred, like object-fit: cover —
 * and everything in the hall is placed IN PERCENT OF THE PLATE, so it stays glued to the picture at every size: the
 * room's name is ONE word, flat to the screen, across the top of the hall — lit by the bulb, which hangs in front of
 * it; the CAST stand on the carpet, graded into the light, a mark of light and their name on a pill of dark glass at
 * their feet (they ARE the picker — a tap opens the page's own cast tray, FilmRooms.tsx → RoomCastTray); a real MONSTER
 * of the page's cast stands inside the far doorway and, while none is picked, the light cuts from one to the next; the
 * room's WINGS are the hall's own doors ("Caught on camera" on the left door, the member's films on the shelf), each
 * said by a HOTSPOT — a small marker on the thing and its words straight on the photograph. The hall carries the name,
 * the cast and their names, and three hotspots — the door's, the monster's, the shelf's — and no tag of the film's
 * settings. Right: THE STUDIO — the maker, every control the phase-one room had, once each.
 *
 * And of the photoreal hall, 2026-12-01 (he kept the hall, the cast, the monster in the doorway and the entrance):
 *   "Horror looks like Hor ror, I liked the previous text style better, the character name tags look boof, and the
 *    text boxes look out of place."
 * So: the name is the flat, heavy, cream-and-red word it was before the photograph (not a projection on the ceiling in
 * two halves); the brass plates in the floor are light pills of glass; the three plaques are hotspots with no box.
 *
 * NOTHING IS MADE, PRICED, SPENT OR KEPT HERE. Like FilmRooms.tsx this file draws and reports taps: the idea, the pick,
 * the cast, the length, the shape, the total and what Start does are the page's (routes/web.film.tsx) — the builder's
 * own state behind the builder's own handlers. What it holds itself is only what is on show: which wing is open, which
 * tray, which thing the pointer is over, and the beat of the light.
 *
 * MOTION. One light: `--fh-lit` (1 = on) on the root; the hall's dark, the bulb's glow, the name, the light on the
 * cast and the glow on the studio all read it. The entrance is CSS keyframes off one class (`is-arriving`, on the
 * markup the server sends), about 1.7 s: black → BANG · BANG · BANG, three hard white strobes of the hall (in the
 * second something stands in the doorway; in the third it is mid-lunge, filling the hall) → black → the bulb snaps on,
 * over-exposed, and settles → the name hits → the cast drop in, one-two. Then it is ALIVE: the loop's own bulb, dust
 * in its light, the red light under the left door breathing, a pointer that moves the plate a few pixels and the cast
 * a few more (depth), a monster that turns to watch it — and, every twenty to forty seconds, half a second of dark in
 * which the thing is one step closer, and back in its doorway when the light returns. The page is whole without any
 * of it — every rule's resting state is the finished room — and it never holds a tap back. Pointer effects only where
 * there is a pointer that hovers; nothing is drawn again by React for a frame (CSS variables and refs); no loop runs
 * while the tab is hidden (requestAnimationFrame does not fire there, the timers check, the plate's loop is paused);
 * and under "reduce motion" (or `still`, for a photograph) nothing moves at all: no entrance, no loop, no cycling —
 * the first monster stands in the doorway — no clip plays.
 *
 * The look is its own (class prefix fh-, FILM_HOUSE_CSS). It leans on two of the app's sheets and restyles neither:
 * the cast tray is the room's (fr-, inside a `.fr.is-dark` box), the Length slider is the film kit's (fk-, given the
 * hall's dark here and nowhere else). */

import type { HousePage } from "./MusicPage";
import { AutoPic } from "../LangChips";
import { useEffect, useRef, useState } from "react";
import type { ComponentType, CSSProperties, MouseEvent, ReactNode } from "react";
import type { FilmRoom as Room, RoomFilm } from "../../lib/film-rooms";
import type { GenreScene, SpecialItem } from "../../lib/film-houses";
import { HALL_LIT, HOUSE_HEADS, HOUSE_SETS, MONSTER_BEAT_MS, REVOLVE_MS, monsterAt } from "../../lib/film-rooms";
import { LengthSlider, type LengthSliderProps } from "./LengthSlider";
import { CastFaceRow, CastKindTabs, RoomCastTray, useAlreadyCast, castKindFor, castKindOf, castKindsOf, type CastKind, type RoomCasting, type RoomFace, type RoomPickFace, type RoomSampleClip, type RoomEngines, type RoomShape } from "./FilmRooms";
import { spinFrame, type Spin } from "../../lib/presenter-kits";
import { useFigureLife } from "./figure-life";
import { lengthEnergy } from "../../lib/length-energy";
// (V2 — an operator's, behind HORROR_HALL_V2: its pieces are HANDED IN by the page, as a genre house's are, so this file
//  imports only their type — erased when it is built — and Horror without them is drawn exactly as it was)
import type { HallV2, StageItem } from "./HorrorHallV2";
import type { MoreTile } from "../../lib/more-shelf";

type T = (source: string, params?: Record<string, string | number>) => string;
type Wing = "studio" | "ff" | "films" | "ideas";
type Tray = { slot: number | "monster"; from: "hall" | "studio" } | null;

/* THE GENRE HOUSES (lib/film-houses.ts — the owner, 2026-12-06: "We need interactive hubs similar to horror for all of
 * the themes and unique to the themes with a 'special' similar to caught on film section in horror"). A genre house is
 * THIS house, handed a `scene`: its own photograph, light and words — and its own pieces (GenreHouseParts.tsx: the
 * special's door and wing, and the scene's light), handed in by the page with it, so this file imports nothing new and
 * Horror, handed no scene, is drawn exactly as it was. In a genre house the far doorway holds no monster, the special
 * is the left door (its wing is the camera door's own, "ff"), and the light dips in the house's own way. */
/** The handlers that light a thing while it is looked at (the pointer, or the keyboard) — the house's own `lit()`. */
export type HouseLit = { onPointerEnter: (e: { pointerType: string }) => void; onPointerLeave: () => void; onFocus: () => void; onBlur: () => void };
/** Drama's special: who of the hall's cast tells the film (a narrated one), in their own voice — the page's state. */
export type HouseTeller = { id: string | null; faces: ReadonlyArray<RoomPickFace>; onPick: (id: string | null) => void };
export type HouseParts = {
  SpecialDoor: ComponentType<{ scene: GenreScene; on: boolean; hot: boolean; calm: boolean; lit: HouseLit; onOpen: () => void; t: T }>;
  /** (v2) Horror's hall over the genre's own photograph, and its templates under it — GenreHall.tsx */
  GenreHall?: ComponentType<{ lead?: boolean; scene: GenreScene; title: string; hint?: readonly [string, string]; step?: readonly [string, string]; items: ReadonlyArray<StageItem>; calm: boolean; onOpen: (it: StageItem) => void; onTemplates: (() => void) | null; t: T }>;
  GenreComb?: ComponentType<{ scene: GenreScene; title: string; onTake: (item: SpecialItem) => void; onWing: () => void; t: T }>;
  SpecialWing: ComponentType<{ scene: GenreScene; topic: string; hot: string | null; hovers: boolean; calm: boolean; lit: (id: string) => HouseLit; teller?: HouseTeller | null; onTake: (item: SpecialItem) => void; onBack: () => void; t: T }>;
  SceneLights: ComponentType<{ scene: GenreScene; plane: "set" | "cast"; calm: boolean; seen: boolean; flick: { current: (seq: ReadonlyArray<readonly [number, number]>) => void } }>;
  /** ("DON'T KNOW", lib/dont-know.ts — an operator's) the far door, "Stuck for an idea?", and the wing it opens */
  IdeasDoor?: ComponentType<{ on: boolean; lit: HouseLit; onOpen: () => void; t: T }>;
  IdeasWing?: ComponentType<{ scene: GenreScene; ideas: ReadonlyArray<HouseIdea>; hot: string | null; hovers: boolean; calm: boolean; lit: (id: string) => HouseLit; onTake: (item: SpecialItem) => void; onBack: () => void; t: T }>;
};
/** One of a genre house's ideas (lib/dont-know.ts → wingIdeas): a special's card in shape — and, for the other house a
 *  walk goes to, that house's name and line. */
export type HouseIdea = SpecialItem & { from?: { name: string; line: string } };
/** (a genre house's far doorway holds no monster: nobody cycles there) */
const NO_FACES: ReadonlyArray<RoomPickFace> = [];

const plainTap = (e: MouseEvent) => !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0);
const hide = (e: { currentTarget: HTMLImageElement }) => { e.currentTarget.style.visibility = "hidden"; };
const prefersLess = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** THE PLATE: the photograph the hall IS — and over it, where there is one, the same frame as a silent loop (the bulb
 *  sways and flickers, dust drifts). The loop is only ever a layer on the photograph: until it plays, if it is not
 *  there at all (its file may come later), or under less motion (`calm`: it is not even asked for), the photograph
 *  alone is the hall. It stops while the tab is hidden, and while the hall is scrolled off the screen (`asleep`). A
 *  picture, not a control.
 *  The loop is asked for only once the BROWSER has said it wants motion (`ready`): the server's page, and the first one
 *  drawn, are the photograph alone — so under "reduce motion" the film is never even fetched. */
function HallPlate({ still, loop, calm, asleep = false }: { still: string; loop?: string | null; calm: boolean; asleep?: boolean }) {
  const ref = useRef<HTMLVideoElement | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => { if (!prefersLess()) setReady(true); }, []);
  useEffect(() => {
    const v = ref.current;
    if (!v || calm) return;
    v.muted = true;
    const go = () => {
      if (document.hidden || asleep) { v.pause(); return; }
      const p = v.play();
      if (p && typeof p.catch === "function") p.catch(() => { /* a browser that will not play it shows the photograph */ });
    };
    go();
    document.addEventListener("visibilitychange", go);
    return () => { document.removeEventListener("visibilitychange", go); v.pause(); };
  }, [calm, loop, ready, asleep]);
  return (
    <>
      <img className="fh-set-pic" src={still} alt="" decoding="async" draggable={false} />
      {loop && ready && !calm ? (
        <video ref={ref} className="fh-set-vid" src={loop} poster={still} muted loop playsInline preload="metadata" tabIndex={-1} aria-hidden="true" disablePictureInPicture
          onPlaying={(e) => e.currentTarget.classList.add("is-live")} onError={(e) => { e.currentTarget.style.display = "none"; }} />
      ) : null}
    </>
  );
}

/** A film-like thing: its poster, and its clip faded in while it is LIVE (the pointer is over it, it has the keyboard,
 *  or — on a phone — it is the one picked and on screen). Muted, looping, inline; nothing is fetched until it first
 *  plays (preload none, and no `poster` on the video: that would be fetched at once); when it stops it is the poster
 *  again. It is a picture, not a control: taps go to what it sits in. */
/** THE PAGE STAYS LIGHT (the owner, 2026-12-14: "hitting the interactive slide in horror damn near crashes the website"):
 *  a clip rests while it is off the screen, and while the "More" room is open over it (unless it is IN that room) —
 *  measured live: eight films decoding at once behind the ride froze the page for 2.6 s. */
export const MENU_EVENT = "hv:menu";
export function useMenuUp(): boolean {
  const [up, setUp] = useState(false);
  useEffect(() => {
    const on = (e: Event) => setUp(!!(e as CustomEvent).detail);
    window.addEventListener(MENU_EVENT, on);
    return () => window.removeEventListener(MENU_EVENT, on);
  }, []);
  return up;
}
function useClipRest(ref: { current: HTMLVideoElement | null }): boolean {
  const [seen, setSeen] = useState(false);
  const up = useMenuUp();
  const [inRoom, setInRoom] = useState(false);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    setInRoom(!!v.closest(".hv-trip"));
    if (typeof IntersectionObserver === "undefined") { setSeen(true); return; }
    const io = new IntersectionObserver((e) => setSeen(!!e[e.length - 1]?.isIntersecting));
    io.observe(v.parentElement || v);
    return () => io.disconnect();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return !seen || (up && !inRoom);
}
/** Each card's film waits its turn: the next one starts CLIP_STAGGER_MS after the last (2026-12-15 — six films starting
 *  in the frame the slide lands on stuttered the landing). */
const CLIP_STAGGER_MS = 160;
let clipQueue = 0;
export function HouseClip({ src, poster, live, calm }: { src: string; poster?: string | null; live: boolean; calm: boolean }) {
  const ref = useRef<HTMLVideoElement | null>(null);
  const rests = useClipRest(ref);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (!live || calm || rests) { v.pause(); return; }
    v.muted = true;
    const now = typeof performance !== "undefined" ? performance.now() : 0;
    clipQueue = Math.max(clipQueue, now) + CLIP_STAGGER_MS;
    const wait = Math.max(0, clipQueue - now);
    const id = window.setTimeout(() => {
      const p = v.play();
      if (p && typeof p.catch === "function") p.catch(() => { /* a browser that will not play it shows the poster */ });
    }, wait);
    return () => { window.clearTimeout(id); v.pause(); };
  }, [live, calm, src, rests]);
  return (
    <>
      {poster ? <img className="fh-clip-still" src={poster} alt="" loading="lazy" decoding="async" onError={hide} /> : null}
      <video ref={ref} className="fh-clip" src={src} muted loop playsInline preload="none" tabIndex={-1} aria-hidden="true" disablePictureInPicture
        onPlaying={(e) => e.currentTarget.classList.add("is-live")} onPause={(e) => e.currentTarget.classList.remove("is-live")} onError={(e) => { e.currentTarget.style.display = "none"; }} />
    </>
  );
}

/** ONE OF THE CAST, STANDING IN THE HALL: their kit's own figure (lib/presenter-kits.ts), at the angle they stand at. They
 *  drift a little from side to side and turn round once on hover or tap (figure-life.ts). `calm`, or `asleep` (the hall
 *  is scrolled off the screen): they stand still.
 *  GRADED INTO THE PHOTOGRAPH: the frame is drawn twice — once in the hall's shadow (dark, a touch of green), and over
 *  it once in the bulb's light (warm), let through only on the side the bulb is on. The second goes out with the bulb. */
function HallFigure({ spin, name, base, hot, calm, asleep = false }: { spin: Spin; name: string; base: number; hot: boolean; calm: boolean; asleep?: boolean }) {
  const ref = useRef<HTMLImageElement | null>(null);
  const lit = useRef<HTMLImageElement | null>(null);
  useFigureLife(spin, ref, lit, { start: base, wait: Math.abs(base) * 370, calm, asleep, front: hot });
  // (decoded BEFORE they are painted, never after: a frame that is swapped in and decoded a moment later is a figure
  //  that blinks out of the hall — seen, photographing the hall alive)
  return (
    <>
      <img ref={ref} className="fh-fig-pic" src={spinFrame(spin, base)} alt={name} draggable={false} decoding="sync" onError={hide} />
      <img ref={lit} className="fh-fig-lit" src={spinFrame(spin, base)} alt="" aria-hidden="true" draggable={false} decoding="sync" onError={hide} />
    </>
  );
}

/** Dust in the bulb's light: where each mote hangs (in percent of the plate — under the bulb, down to the cast's
 *  shoulders), how big it is and where it drifts. Drawn from one seed, so the server and the browser draw the same. */
const MOTES: ReadonlyArray<CSSProperties> = (() => {
  let seed = 23;
  const r = (a: number, b: number) => a + ((seed = (seed * 16807) % 2147483647) / 2147483647) * (b - a);
  return Array.from({ length: 16 }, () => ({
    ["--x" as string]: `${r(31, 69).toFixed(1)}%`, ["--y" as string]: `${r(27, 62).toFixed(1)}%`, ["--mx" as string]: `${r(-3, 3).toFixed(1)}cqw`, ["--my" as string]: `${r(-5, 2.5).toFixed(1)}cqw`,
    ["--s" as string]: r(0.5, 1.5).toFixed(2), ["--d" as string]: `${r(9, 17).toFixed(1)}s`, ["--dl" as string]: `-${r(0, 14).toFixed(1)}s`,
  }));
})();

/** Somebody standing where nobody is picked yet (a slot we cast), and the thing the knocks show. */
const BODY = "M50 40C36 40 25 46 22 58L16 120C15 126 24 128 26 122L33 76 35 124 31 266C31 274 43 275 45 268L50 180 55 268C57 275 69 274 69 266L65 124 67 76 74 122C76 128 85 126 84 120L78 58C75 46 64 40 50 40Z";
/** A standing figure in the hall's shadow, lit a little from above: the body under the portrait of somebody who has no
 *  kit — and, with a `head`, a place we cast where the page has no stock figure to stand in it. */
const ghost = (head: boolean) => (
  <svg className="fh-fig-pic fh-fig-ghost" viewBox="0 0 100 280" aria-hidden="true">
    <defs><linearGradient id="fh-ghost-lit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3b4f42" /><stop offset=".3" stopColor="#0c1711" /><stop offset="1" stopColor="#050a07" /></linearGradient></defs>
    {head ? <circle cx="50" cy="22" r="15" fill="url(#fh-ghost-lit)" /> : null}
    <path d={BODY} fill="url(#fh-ghost-lit)" />
  </svg>
);
const IT = (
  <>
    <g fill="currentColor"><ellipse cx="61" cy="19" rx="10.5" ry="13.5" transform="rotate(8 61 19)" /><path d="M52 30h16l5 9c9 2 15 5 19 10l-8 22-5 44H41l-5-44-8-22c4-5 10-8 19-10z" /></g>
    <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round"><path strokeWidth="8" d="M32 52 20 104 16 148" /><path strokeWidth="8" d="M88 52 100 104 104 148" /><path strokeWidth="9" d="M50 112 46 158 48 200" /><path strokeWidth="9" d="M70 112 74 158 72 200" /><path strokeWidth="2.6" d="M16 148 9 168M16 148 15 171M16 148 21 169M104 148 111 168M104 148 105 171M104 148 99 169" /></g>
    <circle className="fh-it-eye" cx="57.6" cy="18" r="1.9" /><circle className="fh-it-eye" cx="65.4" cy="19" r="1.9" />
  </>
);
const SWAP = <svg className="fh-ico" viewBox="0 0 16 16" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" d="M13.5 6.5A5.6 5.6 0 0 0 3 5.5M2.5 9.5A5.6 5.6 0 0 0 13 10.5M13.5 2.5v4h-4M2.5 13.5v-4h4" /></svg>;
const PLUS = <svg className="fh-ico" viewBox="0 0 16 16" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" d="M8 3v10M3 8h10" /></svg>;
/** (v2's cast picker draws in the house's own hand: a wand for "we cast" and "Create", a camera for "Upload") */
const WAND = <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" d="M4 20 15 9m2-5v3m-1.5-1.5h3M20 10v2m-1-1h2M10 3v2M9 4h2" /></svg>;
const CAMERA = <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" d="M4 8h3l1.6-2h6.8L17 8h3v11H4z" /><circle cx="12" cy="13.5" r="3.4" fill="none" stroke="currentColor" strokeWidth="1.9" /></svg>;
/** (Auto-cast: two people and a spark — its own, never Create's wand; the anomaly's "None": a crossed-out circle) */
const AUTO = <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><g fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="8.5" r="3.2" /><path d="M3.5 19.5c.6-3.3 2.8-5.2 5.5-5.2s4.9 1.9 5.5 5.2" /><circle cx="16.2" cy="9.6" r="2.4" /><path d="M15.8 14.4c2.4.1 4.1 1.7 4.7 4.4" /><path d="M19.5 2.5v3M18 4h3" /></g></svg>;
const NONE = <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><g fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round"><circle cx="12" cy="12" r="7.5" /><path d="M6.8 17.2 17.2 6.8" /></g></svg>;
const PICK_ICONS = { auto: <span className="hv-easy"><AutoPic /></span>, create: WAND, upload: CAMERA, check: null, spin: <span className="hv-pick-spin" /> };
const ANOM_ICONS = { ...PICK_ICONS, auto: NONE };
/** (one style for every name in the picker — the owner's review, 2026-12-11: stock faces came in CAPITALS, a member's own
 *  in normal case; a name with no small letters at all is said in normal case: "MEI" → "Mei"; any other is left alone) */
const plainName = (n: string): string => (/\p{Ll}/u.test(n) ? n : n.toLocaleLowerCase().replace(/(^|[\s'’-])(\p{L})/gu, (_, a: string, b: string) => a + b.toLocaleUpperCase()));
const PLAY = <svg className="fh-ico" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M3.5 1.8v12.4a.8.8 0 0 0 1.2.7l10-6.2a.8.8 0 0 0 0-1.4l-10-6.2a.8.8 0 0 0-1.2.7z" /></svg>;
const SPARK = <svg className="fh-ico" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 0l1.7 5.1a1.9 1.9 0 0 0 1.2 1.2L16 8l-5.1 1.7a1.9 1.9 0 0 0-1.2 1.2L8 16l-1.7-5.1a1.9 1.9 0 0 0-1.2-1.2L0 8l5.1-1.7a1.9 1.9 0 0 0 1.2-1.2z" /></svg>;
const CHECK = <svg className="fh-ico" viewBox="0 0 16 16" aria-hidden="true"><path fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" d="M3 8.5l3.2 3.2L13 4.8" /></svg>;

/** Where the cast stand: the first two either side of the runner — the LIT places — a third further down the hall, and
 *  a fourth across from the third (lib/film-rooms.ts → HALL_PLACES; 2026-12-01, the owner: "four seems more realistic
 *  (four + Monster) maybe two as the default with two shadow silhouettes that can be selected also"). `turn` is the
 *  angle they stand at, in frames of their kit — a little toward the middle. */
const SPOTS = [{ pos: "a", turn: 3 }, { pos: "b", turn: -3 }, { pos: "c", turn: -2 }, { pos: "d", turn: 2 }] as const;

/** What each shape is for, said under the chosen one. */
const SHAPE_FOR: Readonly<Record<string, string>> = { "16:9": "Wide — best for YouTube, TVs and computers", "9:16": "Vertical — best for TikTok, Reels and Shorts on a phone", "1:1": "Square — best for Instagram and Facebook feeds" };


/** THE SHAPE AND THE ENGINE, IN THE LENGTH CARD (2026-12-23 — the owner: "Shape needs built into the length slider and removed from the
 *  top steps. Also I don't see engine selection options here?"): who films it, then how sharp — two small picks, never six cards. */
export function LengthFoot({ shape, engines, engineNote, pickTag, t }: { shape?: RoomShape | null; engines?: RoomEngines | null; /** what an engine is, in a sentence, where the room says it (a reviewer, 2027-01-02: three names nobody has heard and two numbers, with nothing saying what they are) */ engineNote?: string; /** the word on the engine the room recommends; absent: no tag */ pickTag?: string; t: T }) {
  const now = engines?.options.find((x) => x.key === engines.value) || null;
  const makers = engines ? [...new Set(engines.options.map((x) => x.maker))] : [];
  const sizes = now ? engines!.options.filter((x) => x.maker === now.maker).sort((a, b) => parseInt(a.res, 10) - parseInt(b.res, 10)) : [];
  /** a maker's option at the size picked now (its first, where it has no such size) */
  const of = (m: string) => engines!.options.find((x) => x.maker === m && x.res === now?.res) || engines!.options.find((x) => x.maker === m)!;
  return (
    <>
      {shape ? (
        <div className="hv-lx">
          <span className="hv-lx-h" id="fh-h-shape">{t("Shape")}</span>
          <div className="fh-shapes" id="fh-shapes" role="group" aria-labelledby="fh-h-shape">
            {shape.options.map((s) => (
              <button type="button" key={s.key} data-shape={s.key} className={`fh-shape${shape.value === s.key ? " on" : ""}${shape.armed === s.key ? " is-arm" : ""}`} aria-pressed={shape.value === s.key} onClick={() => shape.onPick(s.key)}>
                <i className={`fh-shape-ico s${s.key.replace(":", "x")}`} aria-hidden="true" /><b>{t(s.name)}</b>
              </button>
            ))}
          </div>
          {SHAPE_FOR[shape.value] ? <p className="hv-lx-hint" aria-live="polite">{t(SHAPE_FOR[shape.value])}</p> : null}
          {shape.armed ? <p className="fh-warn" role="status">{t("A new shape draws every scene again, and your scene edits start over.")}</p> : null}
        </div>
      ) : null}
      {engines && now ? (
        <div className="hv-lx">
          <span className="hv-lx-h" id="fh-h-engine">{t("Engine")}</span>
          {sizes.length > 1 ? (
            <div className="hv-lx-res" role="group" aria-label={t("Quality")}>
              {sizes.map((x) => <button type="button" key={x.key} data-res={x.res} className={x.key === now.key ? "on" : ""} aria-pressed={x.key === now.key} onClick={() => engines.onPick(x.key)}>{x.res}</button>)}
            </div>
          ) : null}
          <div className="hv-lx-eng" role="group" aria-labelledby="fh-h-engine">
            {makers.map((m) => { const x = of(m), on = m === now.maker; return (
              <button type="button" key={m} data-engine={x.key} className={`fh-shape${on ? " on" : ""}`} aria-pressed={on} onClick={() => engines.onPick(x.key)}>
                <b>{m}</b><small>{t("≈ {n} tokens", { n: x.tokens.toLocaleString("en-US") })}</small>{pickTag && engines.options.some((o) => o.maker === m && o.best) ? <em className="hv-lx-best">{pickTag}</em> : null}
              </button>
            ); })}
          </div>
          <p className="hv-lx-hint" aria-live="polite">{t(now.blurb)}</p>
          {engineNote ? <p className="hv-lx-note">{engineNote}</p> : null}
        </div>
      ) : null}
    </>
  );
}

/** HELPURR'S TIP (the owner, 2026-12-15: Creator's cat with hints, here — "Select atleast one avatar, clips with less actors
 *  will be easier for the models to create… as a hint"): the film cat, blinking, and one tip at a time, turning on its own */
const STUDIO_TIPS = [
  "Pick your avatars, or leave them blank and describe your own people. Fewer characters film better.",
  "One actor alone is often the scariest film.",
  "Short and simple ideas come out best. Say who, where, and the one thing that goes wrong.",
  "Pick a place under Where. One setting keeps every scene in the same room.",
  "Start with 8 seconds. Check the look, then make it longer.",
  "Tap ▶ on a narrator to hear them before you pick.",
];
/** (…and in every room but Horror, its second tip says what is true of any film — Romance said "the scariest film", 2026-12-22) */
const TIP_ANY_ROOM = "One or two actors is plenty. Every one of them needs something to do.";
/** (…and where nobody is cast in the hall: anime's characters are drawn for you, a music video's artist is picked on its next page) */
const ANIME_HINT = ["Pick your style below", "we draw the characters for you"] as const;
const PICK_HINT = ["Pick your video below", "then choose your artist"] as const;
/** (THE MUSIC ROOM speaks of a song, not a movie — the owner, 2026-12-29: "Music video make doesn't make any sense") */
const MUSIC_HINT = ["Pick your artist", "then say what the song is about"] as const;
const MUSIC_STEP = ["Tap to pick your artist", "Or leave it blank and we cast one for the song."] as const;
const MUSIC_TIPS = [
  "Tap the figure on the stage to pick your artist. Leave it and we cast one.",
  "Type a hook or an idea and we write the rest. Or paste your whole song.",
  "Hear your song first, free. Change it until you love it, then set up the video.",
];
/** THE TIPS FOLLOW WHERE THEY ARE (a reviewer, 2027-01-02: the cat kept saying "Type a hook or an idea" after the song was sung,
 *  beside the engine picker, and to somebody who had chosen "I have a song" — "the cat reads as decoration, not help"). */
const MUSIC_TIPS_AT: Readonly<Record<string, readonly string[]>> = {
  start: MUSIC_TIPS,
  upload: [MUSIC_TIPS[0], "Is there a second voice on it? Add a feature on the stage to be its face."],
  song: ["Read every line before it is sung. Tap the words to change any of them.", MUSIC_TIPS[2]],
  video: ["Not sure? Leave these as they are. You can change any scene next.", "Your video uses this exact song. Next you see every scene, free."],
  // (once it is sung the cat stops saying "read every line before it is sung"; and after a change it does not say "this exact song")
  sung: [MUSIC_TIPS[2], "Your video uses this exact song. Next you see every scene, free."],
  changed: ["You changed something, so we sing it again when you make the video.", "Not sure? Leave these as they are. You can change any scene next."],
};
/** EVERY ROOM'S OWN TIPS (the owner, 2026-12-29: "Every Helpurr cat help boxes with information should be section specific
 *  with genuinely useful tips"): what makes THIS kind of film come out well, said in the room that makes it. Between the
 *  cast tip and the length tip; Horror and the music room keep their own lists. */
const ROOM_TIPS: Readonly<Record<string, readonly string[]>> = {
  drama: ["Give them one thing to decide tonight. A choice films better than a backstory.", "Say what one of them is hiding. The scene is the moment it comes out.", "One room and one conversation is a whole drama."],
  comedy: ["One joke is a film: a normal moment, then the thing that ruins it.", "Name the mishap. A cake that tips, a zip that sticks, a dog that steals the show.", "Two people work best. One causes it, one has to live with it."],
  thriller: ["Give them a clock. The train leaves at nine, or the phone is at 2%.", "Say who is watching, and from where.", "Trap them somewhere: a lift, a car park, a locked office."],
  romance: ["Say how they meet, or what keeps them apart.", "A small gesture beats a speech: a shared umbrella, a hand almost taken.", "Two people, one place, one evening."],
  fantasy: ["Name the one magic thing: a door, a sword, a dragon. One is plenty.", "Say if it is the old world or today. Your words decide the costumes.", "Describe your creature: how big it is and what it does."],
  scifi: ["Pick one piece of the future: a robot, a ship, a signal. Keep the rest ordinary.", "Say where we are: a station, a lab, a quiet street at night.", "Give the machine one job, then say how it goes wrong."],
  action: ["One move is a film: a chase, a jump, a fight on a roof.", "Say where it starts and where it ends up.", "Keep it to two people. Crowds blur."],
  mystery: ["Start with what is found: a note, a key, a door left open.", "Say who knows more than they let on.", "Save the answer for the last line."],
  moral: ["Say the lesson in one line, then who learns it.", "A small wrong, a small cost, a better choice.", "Let someone younger or kinder show the way."],
  kids: ["Name the hero and what they want today.", "Keep it gentle: a lost toy, a new friend, a first day.", "Short, simple lines are best for little ones."],
  anime: ["Say the big moment: a power waking up, a rooftop promise, a rival arriving.", "Describe your hero in a few words: hair, outfit, the one thing they carry."],
};
const TIP_NO_CAST = ["Pick a look first. Every card is a different one.", "Then type what happens. One sentence is enough."];
function StudioTip({ calm, scary = true, casts = true, music = false, room = "", at = "", t }: { calm: boolean; scary?: boolean; /** the room's key: its own tips */ room?: string; /** the music room: its own tips */ music?: boolean; /** …and where in it they are: start, upload, song, video */ at?: string; /** somebody stands in the hall to be changed */ casts?: boolean; t: (s: string, p?: Record<string, string | number>) => string }) {
  const [page, setPage] = useState(0);
  const [blink, setBlink] = useState(false);
  const own = ROOM_TIPS[room];
  const tips: readonly string[] = music ? MUSIC_TIPS_AT[at] || MUSIC_TIPS : own ? [...(casts ? [STUDIO_TIPS[0]] : TIP_NO_CAST), ...own, STUDIO_TIPS[4]] : STUDIO_TIPS.map((s, i) => (!casts && i < 2 ? TIP_NO_CAST[i] : !scary && i === 1 ? TIP_ANY_ROOM : s));
  const n = tips.length;
  // (a new part of the room opens on its first tip)
  useEffect(() => { setPage(0); }, [at]);
  useEffect(() => {
    if (calm) return;
    const turn = window.setInterval(() => setPage((p) => (p + 1) % n), 8000);
    return () => window.clearInterval(turn);
  }, [calm, page, n]);
  useEffect(() => {
    if (calm) return;
    let b1 = 0, b2 = 0, alive = true;
    const loop = () => { b1 = window.setTimeout(() => { if (!alive) return; setBlink(true); b2 = window.setTimeout(() => { if (alive) { setBlink(false); loop(); } }, 150); }, 2600 + Math.random() * 3400); };
    loop();
    return () => { alive = false; window.clearTimeout(b1); window.clearTimeout(b2); };
  }, [calm]);
  const go = (d: number) => setPage((p) => (p + d + n) % n);
  return (
    <div className="fh-tip" role="note">
      <span className="fh-tip-pet" aria-hidden="true"><img src={blink ? "/helpurr-film-blink.png?v=1" : "/helpurr-film.png?v=1"} alt="" /></span>
      <span className="fh-tip-bub">
        <span className="fh-tip-tx" key={page}>{t(tips[page % n])}</span>
        <span className="fh-tip-nav">
          <button type="button" className="fh-tip-arw" onClick={() => go(-1)} aria-label={t("Previous tip")}>‹</button>
          <span className="fh-tip-pg">{page + 1}/{n}</span>
          <button type="button" className="fh-tip-arw" onClick={() => go(1)} aria-label={t("Next tip")}>›</button>
        </span>
      </span>
    </div>
  );
}

/** WHAT A LENGTH IS FOR (the owner, 2026-12-15: "8-12 seconds… short videos suitable for social medias… mid length… suitable for X…
 *  3 minutes plus — lengthy sections designed to create series") */
export function lengthUse(sec: number): string {
  if (sec <= 15) return "Short: made for TikTok, Reels and Shorts";
  if (sec <= 60) return "Mid length: made for X, Instagram and Facebook";
  if (sec < 180) return "Long: a short film for YouTube";
  return "Lengthy: chapters made to grow into a series";
}

export function FilmHouse({ partsBar, held, startNote, tipsAt, page, songStep, startLabel, backLabel, words, spoken, engines, lockWay = false, gore, known, extras, extrasTop, recap, lenStep, topSteps = 0, engine, room, away, arrive = true, still = false, topic, ideaMax, onTopic, pick, onPick, starters, cast, monsters: castMonsters, films, stillOf, onBack, onStart, onCamera, rates, ratesFree, samples, length, lengthNote, shape, total, surprise, scene, parts, onSpecial, teller, ideas, v2, v2Summary, casting, summary, offer, t }: {
  room: Room;
  /** (v2) the engine an acted film is made on, picked in the length card */
  engines?: RoomEngines | null;
  /** the lobby already chose the way (acted, or a narrated one): no "Type of video" cards here */
  lockWay?: boolean;
  /** a builder is opening: the house steps back */
  away?: boolean;
  /** walked in from the lobby (or by a link): the entrance plays. False when the room is come back to from its builder. */
  arrive?: boolean;
  /** hold the resting state — nothing moves (a photograph; it is also what "reduce motion" gets) */
  still?: boolean;
  /** the idea — the page's own, the very one the builder's box shows */
  topic: string;
  ideaMax: number;
  onTopic: (v: string) => void;
  /** Horror: the Blood & gore switch (off = classic) */
  gore?: { on: boolean; set: (v: boolean) => void };
  /** WHAT THE CREATURE IS KNOWN FOR (the owner 12-17): its three editable lines, under the idea — web.film.tsx → KnownForBox */
  known?: ReactNode;
  /** the telling picked: an option's key */
  pick: string | null;
  onPick: (key: string) => void;
  starters: ReadonlyArray<string>;
  /** a look at the stock cast — what stands in the hall while the builder is not yet this room's film (no `casting`) */
  cast: ReadonlyArray<RoomFace>;
  /** every monster the page's cast has — stock and the member's own: what stands in the far doorway */
  monsters: ReadonlyArray<RoomPickFace>;
  /** the member's newest films of this room (lib/film-rooms.ts → shelfFilms) */
  films: ReadonlyArray<RoomFilm>;
  stillOf: (media: string) => string;
  onBack: () => void;
  onStart: () => void;
  /** what Start says, when it is not a film it starts (the Music room's "Make my song") */
  startLabel?: string;
  /** what the way back is called where it does not lead to Movies (Music, back to its kinds of video); absent: "Movies" */
  backLabel?: string;
  /** what pressing Start does, where the room says it itself */ startNote?: string;
  /** where in the Music room they are, for the cat's tips: start, upload, song, video */ tipsAt?: string;
  /** (v2) THE ROOM IN TWO PARTS, its switch under the heading (the Music room: Your song | Your video) */ partsBar?: ReactNode;
  /** (v2) WHAT STANDS IN PLACE OF THE STEPS AFTER THE SONG until there is one (the Music room — the owner, 2027-01-01: "get the song you want before progressing further to the rest") */ held?: ReactNode;
  /** A PAGE OF ITS OWN in place of the hall and its studio (the Music Video page — MusicPage.tsx): it is handed the house's own picker,
   *  films and length card, and draws the rest itself. Not given: the house as it was. */
  page?: (house: HousePage) => ReactNode;
  /** THE WORDS OF A SONG (the Music room — the owner, 2027-01-01): we write them from an idea, or they are the maker's own */
  words?: { own: boolean; pick: (own: boolean) => void; text: string; set: (v: string) => void; note: string };
  /** a camera's link is being followed: hand the idea over (the page's own handoff) */
  onCamera: () => void;
  rates?: Readonly<Record<string, number>> | null;
  ratesFree?: boolean;
  samples?: Readonly<Record<string, RoomSampleClip>> | null;
  /** the builder's own Length slider, on the builder's own length */
  length?: Omit<LengthSliderProps, "t"> | null;
  /** (the owner, 2026-12-15: "open that kling seedance toggle") the engine a moving story is made on, under the length — the page draws it */
  engine?: ReactNode;
  /** (v2) the one-line recap of what was picked, drawn after the length, right above Start */
  recap?: ReactNode;
  /** (v2) the length's step number, now that it is the last step */
  lenStep?: number;
  lengthNote?: string;
  /** v2: the film's remaining options (captions, the narrator), asked in the room so the next page asks nothing twice */
  extras?: import("react").ReactNode;
  /** (v2) the steps that stand right under the type of video — the narrator, the captions — and how many they are */
  extrasTop?: import("react").ReactNode;
  topSteps?: number;
  shape?: RoomShape | null;
  total?: string;
  surprise?: { armed: boolean; onTap: () => void } | null;
  /** A GENRE HOUSE (lib/film-houses.ts): its scene, its own pieces (GenreHouseParts.tsx), where its special's cards go
   *  (the page's handler: the house stores and sends nothing) and, for Drama, who tells it. No scene: Horror, as it was. */
  scene?: GenreScene;
  parts?: HouseParts | null;
  onSpecial?: (item: SpecialItem) => void;
  teller?: HouseTeller | null;
  /** "Spoken in" — the language the film is told in (web.film.tsx → pickStoryLang) */
  spoken?: ReactNode;
  /** ("DON'T KNOW" — an operator's) a genre house's ideas, behind its far door: given, the door is there */
  ideas?: ReadonlyArray<HouseIdea> | null;
  /** the cast, picked here — the page's own cast state and taps */
  casting?: RoomCasting | null;
  summary?: string;
  /** (the page's — FILM_DRAFT_KEEP) a draft kept from last time, offered: the studio's first thing, so the hall, fitted to
   *  the screen, keeps its place. Not given: as it was. */
  offer?: ReactNode;
  /** THE HALL, V2 (components/film/HorrorHallV2.tsx — an operator's, in Horror only, behind HORROR_HALL_V2): the
   *  turning cast and their file, the feed, the doorway's snow, the screen filled. Not given: as it was, to the byte. */
  v2?: HallV2 | null;
  /** THE SONG, one step (the Music room — web.film.tsx): it stands where "What happens?" does */
  songStep?: ReactNode;
  /** (v2) the line under Start in v2's words — "Valentina & Jamal and a monster": no "vs", no "we pick" (the page's) */
  v2Summary?: string;
  t: T;
}) {
  // (v2: the line under Start is v2's own words, where the page gives them)
  if (v2 && v2Summary) summary = v2Summary;
  // (A GENRE HOUSE WITH THE STUDIO — the owner, 2026-12-16: "The exact flow in horror main hub needs to match every theme
  //  systematically": a genre house takes v2's studio, steps and recap, and keeps its OWN hall; the slide room, its feed,
  //  its More wing and templates are Horror's alone — `hv` is v2 where the hall is v2's, else null)
  const hv = v2 && !scene ? v2 : null;
  const root = useRef<HTMLDivElement | null>(null);
  const hall = useRef<HTMLElement | null>(null);
  const [wing, setWing] = useState<Wing>("studio");
  const [tray, setTray] = useState<Tray>(null);
  /** (the picker's tab the member tapped, and for which place — FilmRooms.tsx → CastKindTabs: People · Animals · Fruit) */
  const [pickKind, setPickKind] = useState<{ slot: number; kind: CastKind } | null>(null);
  // (a tap on somebody already cast in another place says where they are — FilmRooms.tsx → useAlreadyCast)
  const already = useAlreadyCast(casting?.stars || [], tray && typeof tray.slot === "number" ? tray.slot : null, casting?.armed ?? null);
  // (a closed picker asks again: the tap it was waiting on is dropped — RoomCasting.disarm, 12-20)
  useEffect(() => { if (!tray) casting?.disarm?.(); }, [tray]); // eslint-disable-line react-hooks/exhaustive-deps
  /** (v2) whose cast file is open: their place in the hall */
  const [file, setFile] = useState<number | null>(null);
  /** (v2) a phone (≤ 600 px): the cast is a swipe stage, the tellings a swipe row, the file and the trays bottom sheets */
  const [phone, setPhone] = useState(false);
  /** (v2) the "More" wing opened from the cameras' channel: straight to the cameras */
  const [moreCams, setMoreCams] = useState(false);
  /** (v2) the trip down the slide — its ride, then the full-page "More in …" menu — is open */
  const [trip, setTrip] = useState<{ entry: "ride" | "fade"; approach: number } | null>(null);
  /** (v2) the way back — the ride reversed under the menu — as the slide room hands it over */
  const reverseRef = useRef<(() => boolean) | null>(null);
  /** what the pointer is over, or what has the keyboard: "tell:<key>", "cam:<key>", "film:<id>", "door:<wing>", "fig:<n>" */
  const [hot, setHot] = useState<string | null>(null);
  const [beat, setBeat] = useState(0);
  const [arriving, setArriving] = useState(arrive && !still);
  /** what the browser says of itself — asked once it is a browser (the server's page and the first one drawn are the same) */
  const [less, setLess] = useState(false);
  const [hovers, setHovers] = useState(false);
  const [tellsSeen, setTellsSeen] = useState(false);
  /** the hall is on the screen (a phone scrolled down to the studio has it above the screen: nothing in it runs then) */
  const [hallSeen, setHallSeen] = useState(true);
  const menuUp = useMenuUp();
  const seenNow = useRef(true);
  seenNow.current = hallSeen;
  const calm = still || less;
  const flick = useRef<(seq: ReadonlyArray<readonly [number, number]>) => void>(() => {});

  const stars = casting?.stars ?? null;
  // WHO WE CAST, standing in the lit places until the customer picks (lib/film-rooms.ts → hallStand) — and whether
  // they revolve. Never under less motion: the first pair simply stands.
  const auto = casting?.auto ?? null;
  const autoNow = useRef(auto);
  autoNow.current = auto;
  const revolving = !!auto?.revolving && !calm;
  /** who has just stepped OUT of a lit place (by place): drawn fading out under the one who stepped in */
  const [leaving, setLeaving] = useState<ReadonlyArray<RoomPickFace | null>>([]);
  const hotNow = useRef<string | null>(null);
  hotNow.current = hot;
  const hold = () => autoNow.current?.onHold();
  // (A GENRE HOUSE: its own pieces, its special — and no monster in its far doorway)
  const G = scene && parts ? parts : null;
  const special = G ? scene!.special : null;
  const ideasShown = G?.IdeasDoor && G.IdeasWing && ideas?.length ? ideas : null;
  const monsters = scene ? NO_FACES : castMonsters;
  const monsterRow = casting?.monster ?? null;
  const pickedMonster = monsterRow?.picked ?? null;
  const cycling = !pickedMonster && monsters.length > 1 && !calm;
  const shownAt = pickedMonster ? -1 : monsterAt(monsters.length, calm ? 0 : beat);
  const shown: RoomPickFace | null = pickedMonster || (shownAt >= 0 ? monsters[shownAt] : null);
  const nextUp = cycling ? monsters[monsterAt(monsters.length, beat + 1)] : null;
  const cams = room.cameras;
  const houseCam = cams.find((c) => c.key === "house") || cams[0] || null;
  const picks = room.options.map((op) => ({ key: op.key, name: op.name, short: op.short, tag: op.key === "told" ? op.tag || "" : "", pic: stillOf(op.media) }));
  // (v2: only the house's three ways — Pictures, Video, Acted — are cards in "Type of video"; any other way a page hands in
  //  (the owner saw an EMPTY fourth chip on his phone: a way with no chip name) is not drawn as a blank)
  // (ANIME's styles, KIDS' and MUSIC's formats are none of Horror's three ways: they stand as picture cards — all of them.
  //  Filtered by Horror's names, those rooms had shown an empty step — 2026-12-22)
  const chipped = v2 ? picks.filter((p) => !!v2.tellChip[p.key]) : [];
  const tellPicks = chipped.length ? chipped : picks;
  const picCards = !!v2 && !chipped.length;
  // THE SET: the photograph the hall is, its loop, and what its shelf is called (lib/film-rooms.ts → HOUSE_SETS)
  const set = scene?.set || HOUSE_SETS[room.key] || HOUSE_SETS.horror;
  const newest = films[0] || null;
  const name = t(room.name);
  // (how many letters the name has: the sheet sizes the name by it, so the one word spans the hall whatever it is)
  const letters = [...name];
  // (the slider's own colour for the stop it is on — lib/length-energy.ts: the bulb takes a little of it)
  const stops = length?.stops?.length ? length.stops : null;
  let stopAt = 0;
  if (stops && length) stops.forEach((s, i) => { if (Math.abs(s - length.value) < Math.abs(stops[stopAt] - length.value)) stopAt = i; });
  const nrg = stops ? lengthEnergy(stopAt, stops.length) : null;

  // WHAT THE BROWSER SAYS: less motion, a pointer that hovers
  useEffect(() => {
    setLess(prefersLess());
    setHovers(!!window.matchMedia?.("(hover: hover) and (pointer: fine)").matches);
  }, []);
  // THE ENTRANCE is over when its last keyframe is (the class is taken off so nothing drawn later plays it), and any
  // tap or key gets it out of the way at once
  useEffect(() => {
    if (!arriving) return;
    if (prefersLess()) { setArriving(false); return; }
    const done = () => setArriving(false);
    const id = window.setTimeout(done, 2100);
    window.addEventListener("pointerdown", done, true);
    window.addEventListener("keydown", done, true);
    return () => { window.clearTimeout(id); window.removeEventListener("pointerdown", done, true); window.removeEventListener("keydown", done, true); };
  }, [arriving]);
  // WHERE THE HOUSE STANDS ON THE PAGE: how far down it starts (the shell's header) and how far in (the shell's
  // gutters) — measured, so the hall is exactly the screen that is left and runs edge to edge whatever the shell's are
  useEffect(() => {
    const el = root.current;
    if (!el || typeof window === "undefined") return;
    const fit = () => {
      const box = el.parentElement?.getBoundingClientRect();
      const me = el.getBoundingClientRect();
      el.style.setProperty("--fh-top", `${Math.max(0, Math.ceil(me.top + window.scrollY))}px`);
      if (box) {
        // (rounded DOWN, and measured in the page's own measure whatever it is scrolled to sideways: rounded to the nearest
        //  the two could add a pixel to the page's width — 1266 in a 1265 window — and a page a pixel too wide can be
        //  pushed sideways: 2026-12-03)
        el.style.setProperty("--fh-gl", `${Math.max(0, Math.floor(box.left + window.scrollX))}px`);
        el.style.setProperty("--fh-gr", `${Math.max(0, Math.floor(document.documentElement.clientWidth - box.right - window.scrollX))}px`);
      }
      // (…and how much page is left under the studio — v2's hall stands where its foot meets the studio's at the end)
      const studio = el.querySelector(".fh-room");
      if (studio) el.style.setProperty("--fh-below", `${Math.max(0, Math.round(document.documentElement.scrollHeight - (studio.getBoundingClientRect().bottom + window.scrollY)))}px`);
    };
    fit();
    // (…and again whenever what stands above it changes its height: the shell's header settles once its font is in)
    const watch = typeof ResizeObserver !== "undefined" ? new ResizeObserver(fit) : null;
    watch?.observe(document.body);
    // (a phone: Start waits under the screen while the hall has it, and slides up once the studio is scrolled to)
    // (a mark of its own, not a class: the class list is React's, and is written again whenever the house is drawn)
    const hero = () => el.toggleAttribute("data-hero", window.innerWidth < 1024 && window.scrollY < 24);
    hero();
    window.addEventListener("resize", fit);
    window.addEventListener("resize", hero);
    window.addEventListener("scroll", hero, { passive: true });
    return () => { watch?.disconnect(); window.removeEventListener("resize", fit); window.removeEventListener("resize", hero); window.removeEventListener("scroll", hero); };
  }, []);
  // THE ONE BULB: a flicker is a few values of --fh-lit one after another, then on again. Now and then it does it by itself.
  useEffect(() => {
    const el = root.current;
    if (!el || calm) return;
    let ids: number[] = [];
    const light = (v: number) => el.style.setProperty("--fh-lit", String(v));
    // (`data-near`: the thing is out of its doorway, one step closer — a mark of its own, as `data-hero` is, never a class)
    // (a STEADY house's light never dips — lib/film-houses.ts → steady: no idle flicker, no dip under a swap or a moment)
    const steady = !!scene?.steady;
    const run = (seq: ReadonlyArray<readonly [number, number]>) => {
      if (steady) return;
      ids.forEach((id) => window.clearTimeout(id));
      ids = [];
      el.removeAttribute("data-near");
      let at = 0;
      for (const [v, ms] of seq) { ids.push(window.setTimeout(() => light(v), at)); at += ms; }
      ids.push(window.setTimeout(() => light(1), at));
    };
    flick.current = run;
    let idle = 0;
    const again = () => {
      idle = window.setTimeout(() => {
        // (a genre house flickers in its own way — its scene's `dip` — on the same clock)
        if (!document.hidden) run(scene ? scene.dip : Math.random() > 0.35 ? [[0.25, 55], [1, 75], [0.1, 45]] : [[0.5, 420], [1, 60], [0.2, 50]]);
        again();
        // (2026-12-03, the owner: "the light in room flickers too frequently, looks bad" — it was every 7–13.5 s, and the
        //  swaps below each flickered too: now a flicker of its own only every 25–45 s)
      }, 25000 + Math.random() * 20000);
    };
    again();
    // NOW AND THEN THE LIGHT GOES OUT for half a second — and in what is left of it the thing is one step closer, out
    // of its doorway. When the light returns it is back where it was. (Never on the way in; never in a hidden tab.)
    let dark = 0;
    const blackout = () => {
      dark = window.setTimeout(() => {
        if (!document.hidden && !el.classList.contains("is-arriving")) {
          run([[0.02, 170], [0.34, 120], [0.02, 190]]);
          ids.push(window.setTimeout(() => el.setAttribute("data-near", ""), 140));
          ids.push(window.setTimeout(() => el.removeAttribute("data-near"), 450));
        }
        blackout();
      }, 70000 + Math.random() * 50000);
    };
    // (…the thing one step closer is Horror's: a genre house has its own moment instead — its SceneLights)
    if (!scene) blackout();
    return () => { ids.forEach((id) => window.clearTimeout(id)); window.clearTimeout(idle); window.clearTimeout(dark); flick.current = () => {}; el.removeAttribute("data-near"); light(1); };
  }, [calm]);
  // THE MONSTER IN THE DOORWAY CYCLES while none is picked: a hard cut — the bulb stutters, the doorway is empty for a
  // blink (`data-cut`), and when the light is steady another one is standing there. The swap hides in the DOORWAY's own
  // dark: the hall only flickers, so nothing a customer is reading (a door's words, a name) goes out with it —
  // the whole hall goes dark only in the rare blackout above.
  useEffect(() => {
    if (!cycling) return;
    let cutId = 0, backId = 0;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      const el = root.current;
      flick.current([[0.72, 160]]); // (a soft dip that hides the swap — never a flicker of its own: the owner, 2026-12-03)
      el?.setAttribute("data-cut", "");
      cutId = window.setTimeout(() => setBeat((b) => b + 1), 90);
      backId = window.setTimeout(() => el?.removeAttribute("data-cut"), 200);
    }, MONSTER_BEAT_MS);
    return () => { window.clearInterval(id); window.clearTimeout(cutId); window.clearTimeout(backId); root.current?.removeAttribute("data-cut"); };
  }, [cycling]);
  // THE CAST REVOLVES until the customer picks (2026-12-01, the owner: "would it be better for it to revolve avatars
  // for a better look until selecting one?"): every REVOLVE_MS ONE of the two lit places changes — the bulb dips (the
  // hall's own flicker, --fh-lit), and in the dip the one standing there fades out as the next fades in. No slide, no
  // spin, never both places at once (lib/film-rooms.ts → revolvePair). Not while the tab is hidden, the hall is off the
  // screen, the way in is still playing, or the pointer is on one of them (a figure never changes under a tap).
  useEffect(() => {
    if (!revolving) return;
    let swapId = 0, doneId = 0;
    const id = window.setInterval(() => {
      const a = autoNow.current;
      const el = root.current;
      if (!a || document.hidden || !seenNow.current || el?.classList.contains("is-arriving") || (hotNow.current || "").startsWith("fig:")) return;
      flick.current([[0.7, 140], [0.55, 160]]); // (a soft dip that hides the swap — never a flicker of its own: the owner, 2026-12-03)
      swapId = window.setTimeout(() => { setLeaving(a.stand.slice()); a.onTurn(); }, 150);
      doneId = window.setTimeout(() => setLeaving([]), 150 + 700);
    }, REVOLVE_MS);
    return () => { window.clearInterval(id); window.clearTimeout(swapId); window.clearTimeout(doneId); setLeaving([]); };
  }, [revolving]);
  // THE HALL, OFF THE SCREEN (a phone, scrolled down to the studio): its loop stops and its people stand still
  useEffect(() => {
    const el = hall.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((seen) => setHallSeen(!!seen[seen.length - 1]?.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  // A NEW TELLING, OR A NEW FACE IN THE HALL: a quick cut of the light (never on the way in)
  const castKey = `${pick}|${(stars || []).map((s) => s?.id || "").join(",")}|${pickedMonster?.id || ""}`;
  const lastCast = useRef(castKey);
  useEffect(() => {
    if (lastCast.current === castKey) return;
    lastCast.current = castKey;
    flick.current([[0.12, 70], [1, 60], [0.3, 40]]);
  }, [castKey]);
  // THE POINTER: the plate moves a few pixels against it, the cast a few more, the name least (depth — all three read
  // --fh-px / --fh-py), and the thing in the doorway turns to watch it. Only where a pointer hovers; eased in a frame
  // loop that stops as soon as it has caught up; nothing is drawn again by React for it.
  const monPic = useRef<HTMLImageElement | null>(null);
  const monGlint = useRef<HTMLImageElement | null>(null);
  const monSpin = useRef<{ spin: Spin; ready: Set<number> } | null>(null);
  const [inHall, setInHall] = useState(false);
  useEffect(() => {
    const el = hall.current;
    if (!el || calm || !hovers) return;
    let raf = 0;
    let tx = 0, ty = 0, x = 0, y = 0, frame = 0;
    const step = () => {
      x += (tx - x) * 0.09; y += (ty - y) * 0.09;
      el.style.setProperty("--fh-px", x.toFixed(3));
      el.style.setProperty("--fh-py", y.toFixed(3));
      const m = monSpin.current;
      if (m) {
        const k = Math.round(x * 3) * m.spin.dir;
        if (k !== frame && m.ready.has(k)) { frame = k; const src = spinFrame(m.spin, k); if (monPic.current) monPic.current.src = src; if (monGlint.current) monGlint.current.src = src; }
      }
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.004 ? requestAnimationFrame(step) : 0;
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(step); };
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const r = el.getBoundingClientRect();
      tx = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1));
      ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height) * 2 - 1));
      setInHall(true);
      kick();
    };
    const leave = () => { tx = 0; ty = 0; kick(); };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => { el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave); if (raf) cancelAnimationFrame(raf); el.style.removeProperty("--fh-px"); el.style.removeProperty("--fh-py"); };
  }, [calm, hovers]);
  // (…the few frames of the monster's kit either side of its front, fetched once the pointer is in the hall)
  useEffect(() => {
    monSpin.current = null;
    const spin = shown?.spin;
    if (!spin || calm || !inHall) return;
    const ready = new Set<number>([0]);
    let alive = true;
    for (const k of [-3, -2, -1, 1, 2, 3]) { const img = new Image(); img.onload = () => { if (alive) ready.add(k); }; img.src = spinFrame(spin, k); }
    monSpin.current = { spin, ready };
    return () => { alive = false; };
  }, [shown?.id, calm, inHall]); // eslint-disable-line react-hooks/exhaustive-deps
  // A PHONE has no pointer to be over a card: there the telling that is picked plays while the cards are on screen
  useEffect(() => {
    const el = root.current?.querySelector("#fh-tells");
    if (!el || typeof IntersectionObserver === "undefined") { setTellsSeen(true); return; }
    const io = new IntersectionObserver((seen) => setTellsSeen(!!seen[seen.length - 1]?.isIntersecting), { threshold: 0.35 });
    io.observe(el);
    return () => io.disconnect();
  }, [wing]);
  // (a genre house's ideas taken away while their wing is open — the switch, another room: back to the studio)
  useEffect(() => { if (wing === "ideas" && !ideasShown) setWing("studio"); }, [wing, !!ideasShown]); // eslint-disable-line react-hooks/exhaustive-deps
  // Escape closes what is open: the tray, then the wing
  useEffect(() => {
    if (!tray && wing === "studio") return;
    const key = (e: KeyboardEvent) => { if (e.key !== "Escape") return; if (tray) setTray(null); else setWing("studio"); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [tray, wing]);

  /** the pointer is over it, or it has the keyboard (a finger's tap gives it the keyboard: that is "tap plays") */
  const lit = (id: string) => ({
    onPointerEnter: (e: { pointerType: string }) => { if (e.pointerType !== "touch") setHot(id); },
    onPointerLeave: () => setHot((h) => (h === id ? null : h)),
    onFocus: () => setHot(id),
    onBlur: () => setHot((h) => (h === id ? null : h)),
  });
  const smooth = (): ScrollBehavior => (calm ? "auto" : "smooth");
  const openWing = (w: Wing) => {
    setTray(null);
    setWing(w);
    flick.current([[0.3, 60], [1, 80], [0.15, 50]]);
    window.requestAnimationFrame(() => { if (window.innerWidth < 1024) root.current?.querySelector(".fh-room")?.scrollIntoView({ block: "start", behavior: smooth() }); });
  };
  // (a tray of the cast opened: the customer is casting — the revolving stops, with whoever is standing there)
  const openTray = (slot: number | "monster", from: "hall" | "studio") => { if (slot !== "monster") hold(); setTray((cur) => (cur && cur.slot === slot && cur.from === from ? null : { slot, from }));
    // (v2, the hall's own picker: wherever the page stood, it stands there still once the picker is drawn)
    if (v2 && from === "hall" && typeof window !== "undefined") {
      const y = window.scrollY;
      const keep = () => { if (Math.abs(window.scrollY - y) > 1) window.scrollTo(window.scrollX, y); };
      window.requestAnimationFrame(() => { keep(); window.requestAnimationFrame(keep); });
    }
  };
  // (v2: a stock actor standing in the hall opens their FILE — the revolving stops, as the tray stops it; a tray opened
  //  anywhere closes the file)
  const openFile = (slot: number) => { hold(); setTray(null); setFile((cur) => (cur === slot ? null : slot)); };
  useEffect(() => { if (tray) setFile(null); }, [tray]);
  // (v2: is this a phone? — asked of the browser, never of the server: the first page drawn is the same either way)
  useEffect(() => {
    if (!v2 || typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia("(max-width: 600px)");
    const on = () => setPhone(mq.matches);
    on();
    mq.addEventListener?.("change", on);
    return () => mq.removeEventListener?.("change", on);
  }, [!!v2]); // eslint-disable-line react-hooks/exhaustive-deps
  /** to one of the studio's own controls (the empty shelf's "make the first one" goes to the idea box) */
  const goTo = (sel: string) => {
    setWing("studio");
    window.requestAnimationFrame(() => {
      const box = root.current?.querySelector<HTMLElement>(sel);
      if (!box) return;
      box.scrollIntoView({ block: "center", behavior: smooth() });
      const to = box.matches("input,button,textarea") ? box : box.querySelector<HTMLElement>('[aria-pressed="true"],input,button');
      to?.focus({ preventScroll: true });
      box.classList.remove("is-pinged");
      void box.offsetWidth;
      box.classList.add("is-pinged");
    });
  };
  /** v2: the picker's count, TRUE to the hall (the owner's review, 2026-12-11: "0 of 3 picked" while two stood there):
   *  everyone standing in it, picked or cast by us — and while nobody there is the member's own pick, "Auto-cast" */
  const castCount = () => {
    const mine = (casting?.stars || []).slice(0, 3).filter(Boolean).length;
    const standing = figures.filter((f) => f.slot !== null && f.slot < 3 && !!f.face).length;
    return mine === 0 ? t("Auto-cast") : t("{n} of {m} picked", { n: standing, m: 3 });
  };
  const trayBox = (from: "hall" | "studio") => (casting && tray && tray.from === from ? (
    <div className={`fr is-dark fh-tray${from === "hall" ? " fh-drawer" : ""}`}>
      {/* (v2: the picker says what it is, and how many are in — the owner, 2026-12-10: "blown out and too big for mobile") */}
      {v2 && tray.slot !== "monster" ? <p className="hv-tray-top"><b>{t("Pick your cast")}</b><small>{castCount()}</small></p> : null}
      {/* (v2: a person's place is picked with THE Music Video's cast picker — CastFaceRow, its Create and Upload too;
          the monster keeps its own tray) */}
      {v2 && typeof tray.slot === "number" ? v2Pick(casting, tray.slot) : v2 && tray.slot === "monster" && casting.monster ? v2PickAnomaly(casting) : <RoomCastTray casting={casting} open={tray.slot} onClose={() => setTray(null)} t={t} />}
    </div>
  ) : null);
  /** v2: one place's picker — who is swapped (or that it is a new place), Done, then every face four across: "We cast
   *  it for you" / "Leave it empty", Create, Upload, the roster (somebody in another place says so); the same taps as
   *  the tray's (`onStar`: a face again steps out; a tap that would start the script over waits for its second) */
  /** v2: THE ANOMALY'S picker (the owner, 2026-12-11: "Rename 'pick your monster' to 'Anomaly'… Demons or possessed
   *  people wouldn't be referred to as a monster") — the same picker: "None" first, then the house's anomalies; the
   *  same taps as the monster's tray (`onMonster`: one again steps out; a script restart waits for its second tap) */
  const v2PickAnomaly = (c: RoomCasting) => {
    const m = c.monster!;
    return (
      <div className="fr-tray hv-pick is-mon" role="group" aria-label={t("Pick an anomaly")}>
        <p className="hv-tray-top"><b>{t("Pick an anomaly")}</b></p>
        <div className="fr-tray-h"><b>{m.picked ? t("Swap {name}", { name: plainName(m.picked.name) }) : t("Add anomaly")}</b>{m.picked ? <button type="button" className="fr-tray-x is-out" onClick={() => c.onMonster(null)}>{t("Remove")}</button> : null}<button type="button" className="fr-tray-x" onClick={() => setTray(null)}>{t("Done")}</button></div>
        {c.armed !== null && c.armed.startsWith("monster:") ? <p className="fr-note fr-warn" role="status">{t("That starts your script over — tap it again to go ahead.")}</p> : null}
        <CastFaceRow layout="grid" className="hv-pickrow" t={t} icons={ANOM_ICONS}
          auto={{ label: t("None"), title: t("None"), on: !m.picked, onPick: () => c.onMonster(null) }}
          faces={m.roster.map((f) => ({ key: f.id, img: f.img, name: plainName(f.name), on: m.picked?.id === f.id }))}
          onPick={(f) => c.onMonster(f.key)} />
      </div>
    );
  };
  const v2Pick = (c: RoomCasting, slot: number) => {
    const inSlot = slot < c.stars.length ? c.stars[slot] : null;
    const extra = typeof c.lit === "number" && slot >= c.lit;
    const autoWord = extra ? t("Leave it empty") : t("Auto-cast");
    // (soap actors are never among the people: one kind on the screen at a time, a tab each)
    const kinds = castKindsOf(c.roster);
    const kind = castKindFor(kinds, pickKind, slot, inSlot);
    // (already cast in another place, and the tap changed nothing: said on their tile and under the bar — a music
    //  video's places have names, the star and the features; everywhere else a place has its number)
    const dupFace = already.dup && c.armed === null ? c.roster.find((f) => f.id === already.dup!.id) || null : null;
    const music = room.kind === "music";
    const dupShort = (at: number) => (music ? (at === 0 ? t("Already your star") : t("Already a feature")) : t("Already in spot {n}", { n: at + 1 }));
    // (EVERYBODY PICKED IS TICKED, whichever place is being filled — the owner, 2027-01-01: "I selected Daniel to cast, after doing this
    //  it leaves leave it empty selected": the picker had moved on to the next place, where his face had no tick and "Leave it empty" had one)
    const roleOf = (at: number) => (music ? (at === 0 ? t("Star") : t("Feature")) : t("Spot {n}", { n: at + 1 }));
    const nobodyYet = !c.stars.some(Boolean);
    const dupLine = dupFace ? (music ? (already.dup!.slot === 0 ? t("{name} is already your star.", { name: plainName(dupFace.name) }) : t("{name} is already a feature.", { name: plainName(dupFace.name) })) : t("{name} is already cast, in spot {n}.", { name: plainName(dupFace.name), n: already.dup!.slot + 1 })) : "";
    return (
      <div className="fr-tray hv-pick" role="group" aria-label={t("Who's in it")}>
        <div className="fr-tray-h"><b>{inSlot ? t("Swap {name}", { name: plainName(inSlot.name) }) : room.kind === "music" ? (stars?.[0] ? t("Add a feature") : t("Pick your star")) : extra ? t("Add someone") : t("Pick who plays them")}</b>{inSlot ? <button type="button" className="fr-tray-x is-out" onClick={() => c.onStar(slot, null)}>{t("Remove")}</button> : null}<button type="button" className="fr-tray-x" onClick={() => setTray(null)}>{t("Done")}</button></div>
        {c.armed !== null && !c.armed.startsWith("monster:") ? <p className="fr-note fr-warn" role="status">{t(music ? "That starts your song over. Tap it again to go ahead." : "That starts your script over — tap it again to go ahead.")}</p> : null}
        {dupLine ? <p className="fr-note fr-warn" data-dup="" role="status">{dupLine} {t("Tap their spot to change that.")}</p> : null}
        <CastKindTabs kinds={kinds} kind={kind} roster={c.roster} onKind={(k) => setPickKind({ slot, kind: k })} t={t} />
        <CastFaceRow layout="grid" className="hv-pickrow" t={t} icons={PICK_ICONS}
          auto={kind ? null : { label: autoWord, title: autoWord, on: !inSlot && nobodyYet, onPick: () => c.onStar(slot, null) }}
          create={kind ? null : c.maker?.create} upload={kind ? null : c.maker?.upload}
          faces={c.roster.filter((f) => !kinds.length || castKindOf(f) === kind).map((f) => { const where = c.stars.findIndex((s) => s?.id === f.id); const told = !!dupFace && dupFace.id === f.id; return { key: f.id, img: f.img, name: plainName(f.name), on: where >= 0, note: where >= 0 ? (told && where !== slot ? dupShort(where) : roleOf(where)) : undefined, ...(told ? { extra: { "data-dup": "" } } : {}) }; })}
          onPick={(f) => { already.mark(f.key, slot); c.onStar(slot, f.key); }} />
      </div>
    );
  };

  // THE HALL'S PEOPLE: the page's cast as it stands (a slot each — the one in it, or a place we cast) — or, while the
  // builder is not yet this room's film, a look at the stock cast, as the plain room gave
  // (2026-12-01 — a LIT place nobody is picked for has the one WE cast standing in it, lit and named (`ours`); a place
  //  behind the lit ones with nobody picked is a SILHOUETTE that says "Add someone" (`shade`))
  const lits = casting?.lit ?? Infinity;
  // (v2 — the owner, 2026-12-12: "starting out, ALL THREE cast places are the dashed Add cast silhouette until the user
  //  changes one": nobody we cast stands in its hall; every place nobody picked is a silhouette. Start still casts the
  //  empty places — that is the page's, and unchanged.)
  const figures: Array<{ key: string; face: { id?: string; name: string; img?: string; spin?: Spin | null } | null; slot: number | null; ours?: boolean; shade?: boolean }> = stars
    ? stars.map((s, i) => {
      const mine = !s && i < lits && !hv ? auto?.stand[i] || null : null;
      return { key: `s${i}`, face: s || mine, slot: i, ours: !!mine, shade: !s && (!!hv || i >= lits) };
    })
    : cast.slice(0, 2).map((c) => ({ key: c.id, face: c, slot: null }));
  // (who stands in for a place we cast: the stock cast's own figures, nobody who is already picked)
  const spare = cast.filter((c) => !!c.spin && !(stars || []).some((s) => s?.id === c.id));
  const figureBody = (f: (typeof figures)[number], i: number) => {
    const spot = SPOTS[i] || SPOTS[SPOTS.length - 1];
    // (A SILHOUETTE — a place that can be added to: SOMEBODY REAL, all dark — one of the stock cast's own cut-out
    //  figures with the light off them entirely and only a faint rim of the hall's light round their outline. Never a
    //  drawn icon. Where the page has no stock figure to darken: the hall's own shadow of one.)
    if (f.shade) {
      const who = spare.length ? spare[i % spare.length] : null;
      return who ? <HallFigure spin={who.spin} name="" base={spot.turn * who.spin.dir} hot={hot === `fig:${i}`} calm={calm} asleep={!hallSeen || menuUp} /> : ghost(true);
    }
    // (a place we cast: SOMEBODY IS STANDING THERE, in the dark — a real figure of the stock cast with the light off
    //  them, only the bulb catching the top of their head and shoulders: nobody you can name yet — and a +. Never a
    //  drawn outline: the hall is a photograph. Where the page has no stock figure, the hall's own shadow of one.)
    if (!f.face) {
      const who = spare.length ? spare[i % spare.length] : null;
      return (<>
        {who ? <HallFigure spin={who.spin} name="" base={spot.turn * who.spin.dir} hot={hot === `fig:${i}`} calm={calm} asleep={!hallSeen || menuUp} /> : ghost(true)}
        <i className="fh-fig-plus" aria-hidden="true">{PLUS}</i>
      </>);
    }
    // (hv: a STOCK actor turns a whole 360° — looked at, or their file open, they face you; a member's own never turns)
    if (f.face.spin && hv?.stockId(f.face.spin)) return <hv.Turntable spin={f.face.spin} name={f.face.name} start={spot.turn * f.face.spin.dir} wait={(i % 2) * 2900} calm={calm} asleep={!hallSeen || menuUp} front={hot === `fig:${i}` || (f.slot !== null && file === f.slot)} />;
    if (f.face.spin) return <HallFigure spin={f.face.spin} name={f.face.name} base={spot.turn * f.face.spin.dir} hot={hot === `fig:${i}`} calm={calm} asleep={!hallSeen || menuUp} />;
    // (no kit — a member's own avatar, a cartoon: their PORTRAIT is the figure's face, lit by the bulb; the rest of them
    //  is somebody real standing in the hall's shadow — the same stand-in a place we cast has — so they are a person
    //  in a dark hall and never a badge on a drawn body. Where the page has no stock figure: the hall's own shadow of one.)
    const body = spare.length ? spare[i % spare.length] : null;
    return (
      <span className="fh-fig-flat">
        {body ? <img className="fh-fig-pic fh-fig-body" src={spinFrame(body.spin, spot.turn * body.spin.dir)} alt="" aria-hidden="true" draggable={false} decoding="sync" onError={hide} /> : ghost(false)}
        <img className="fh-fig-face" src={f.face.img} alt={f.face.name} draggable={false} decoding="async" onError={hide} />
      </span>
    );
  };
  // (v2: WHO IS IN IT, as the cast stage and the hall's "Starring" strip show it — the hall's people, the first place to
  //  add someone, and the monster; a tap is the house's own: a person's file, the tray for the rest)
  // (THE MUSIC ROOM NAMES ITS PLACES — the owner, 2026-12-29: the first is the STAR, the others FEATURE)
  const roleOf = (slot: number): string | undefined => (room.kind !== "music" ? undefined : slot === 0 ? "Star" : "Feat.");
  // (an empty place: the FIRST one is the star's while nobody is — the stage shows no place 0 of its own until then)
  const addRole = (j: number): string | undefined => (room.kind !== "music" ? undefined : !stars?.[0] && j === 0 ? "Add your star" : "Add a feature");
  const stageItems: StageItem[] = v2 && casting && stars ? [
    ...figures.filter((f) => f.slot !== null && !!f.face && !f.shade).map((f) => ({ key: f.key, kind: "star" as const, slot: f.slot as number, face: f.face, ours: !!f.ours, role: roleOf(f.slot as number) })),
    ...figures.filter((f) => f.slot !== null && f.shade).slice(0, 1).map((f, j) => ({ key: f.key, kind: "add" as const, slot: f.slot as number, face: null, role: addRole(j) })),
    ...(monsterRow ? [{ key: "monster", kind: "monster" as const, slot: "monster" as const, face: pickedMonster }] : []),
  ] : [];
  // (v2: a "More" channel or tile taken — a prompt goes into the box with its telling picked, scrolled to; the cameras
  //  open the left door's wing at its cameras)
  // (a category taken: back in "Make a film", its ready-made idea in the box and its telling picked — the box is
  //  scrolled to and lightly marked, the studio's own ping; the cameras keep their own page)
  const takeMore = (x: MoreTile) => {
    if (x.go.kind === "cameras") { setMoreCams(true); openWing("ff"); return; }
    const go = x.go;
    // (a camera or a format of its own is a link of its own — only a starting point comes here)
    if (go.kind !== "prompt") return;
    setMoreCams(false);
    onTopic(t(go.idea));
    if (room.options.some((op) => op.key === go.pick)) onPick(go.pick);
    goTo("#fr-idea");
  };
  // BACK TO "Make a film" from the categories' wing (v2: the studio's own "Make a film | More in …" switch is gone — the
  // owner, 2026-12-11: "the toggle at the top for more horror is obsolete"; the tunnel is the way in, #more-horror links)
  const toFilm = () => { setMoreCams(false); if (wing !== "studio") openWing("studio"); };
  // (v2, 2026-12-10 — the owner: "the cast picker from music video": a tap on anyone opens THE picker at their place,
  //  "Swap Isla" — one tap fewer than the cast file it opened before, whose only change was this same picker)
  const openItem = (it: StageItem) => openTray(it.slot, phone ? "studio" : "hall");
  // (hv: the open cast file — in the hall on a wide screen; on a phone a sheet over the page, and its Change opens the
  //  studio's own tray, where the customer is, not the hall's above the screen)
  const fileFig = hv && file !== null ? figures.find((x) => x.slot === file && !x.shade && !!x.face) : null;
  const fileNode = hv && fileFig?.face && file !== null ? (
    <hv.CastFile key={fileFig.face.id || fileFig.face.name} face={fileFig.face} ours={!!fileFig.ours} calm={calm}
      onClose={() => { setFile(null); root.current?.querySelector<HTMLElement>(phone ? `.hv-slide[data-slot="${file}"]` : `.hv-hc[data-slot="${file}"]`)?.focus({ preventScroll: true }); }}
      onChange={() => { setFile(null); openTray(file, phone ? "studio" : "hall"); }}
      armed={!!casting && casting.armed === fileFig.face.id} onRemove={casting && !fileFig.ours && typeof file === "number" ? () => casting.onStar(file, null) : undefined} t={t} />
  ) : null;
  const sceneOf = (f: RoomFilm) => `/vthumb/${f.video.split("?")[0].split("/").pop()}`;
  const coverOf = (f: RoomFilm) => f.poster || `/vthumb/${f.video.split("?")[0].split("/").pop()}`;
  const monSrc = shown ? (shown.spin ? spinFrame(shown.spin, 0) : shown.img) : "";

  // (no cast to pick yet — the builder not this room's: v2's hall stands nobody there, never people who are not the
  //  film's — 2026-12-12)
  // (hv: THE SLIDE ROOM — the hall's own picture; the cast in its water, the monster in its far doorway, and the slide the
  //  way into "More in …": a tap rides it, in the hall, and its white is the menu's)
  // (THE MUSIC ROOM'S THREE PLACES ARE ALWAYS THERE — the star's in the middle, a feature's either side: GenreHall.tsx → LEAD_SPOTS)
  const mvItems = (): StageItem[] => [0, 1, 2].map((slot) => stageItems.find((it) => it.kind === "star" && it.slot === slot) || { key: `mv-add-${slot}`, kind: "add" as const, slot, face: null, role: slot ? "Add a feature" : "Add your star" });
  const hallItems: StageItem[] = room.kind === "music" && v2 && casting && stars ? mvItems() : stageItems.length ? [...stageItems.filter((it) => it.kind !== "add"), ...figures.filter((f) => f.slot !== null && f.shade).map((f, j) => ({ key: f.key, kind: "add" as const, slot: f.slot as number, face: null, role: addRole(j) }))] : casting ? figures.filter((f) => !!f.face).map((f) => ({ key: f.key, kind: "star" as const, slot: -1, face: f.face })) : [];
  // (a TEMPLATE of the room's own builder — film-houses.ts "set" — is switched on by the page; the house only walks back to the studio)
  const takeSpecial = (item: SpecialItem) => { if (item.go.kind === "box") { if (item.idea) onTopic(t(item.idea)); if (wing !== "studio") openWing("studio"); goTo("#fr-idea"); return; } onSpecial?.(item); if (item.go.kind === "set") { if (wing !== "studio") openWing("studio"); goTo("#fr-idea"); } };
  // (a GENRE's hall is Horror's, reskinned — GenreHall.tsx)
  const slideRoom = v2 && G?.GenreHall ? (
    <G.GenreHall scene={scene!} title={name} hint={room.kind === "anime" ? ANIME_HINT : room.kind === "music" ? MUSIC_HINT : PICK_HINT} step={room.kind === "music" ? MUSIC_STEP : undefined} lead={room.kind === "music"} items={hallItems.filter((it) => it.kind !== "monster")} calm={calm} onOpen={openItem} onTemplates={special && !partsBar ? () => openWing(wing === "ff" ? "studio" : "ff") : null} t={t} />
  ) : hv ? (
    <hv.SlideHall calm={calm} t={t} title={name} onOpen={openItem}
      items={hallItems}
      monsterFace={pickedMonster} monsterReady={!!monsterRow} monsterOn={tray?.slot === "monster"}
      monsterLabel={monsterRow ? (pickedMonster ? pickedMonster.name : t("Add anomaly")) : t("The anomaly")}
      monsterSub={monsterRow ? (pickedMonster ? t("Tap to change") : t("from the cast, or we’ll make you one")) : ""}
      onMonster={() => openTray("monster", phone ? "studio" : "hall")}
      onRide={() => { setFile(null); setTray(null); }} onApproach={(ms) => setTrip({ entry: "ride", approach: ms })} menuOpen={!!trip} reverseRef={reverseRef}
      onSlide={(entry) => { setFile(null); setTray(null); setTrip({ entry, approach: 0 }); }} />
  ) : null;

  const shelfFilms = v2 && films.length ? (
    <section className="hv-films" aria-labelledby="hv-films-h">
      <div className="hv-films-h"><b id="hv-films-h">{t(set.shelf)}</b><a className="hv-films-all" href="/web/archive">{t("See all in Archive")} ›</a></div>
      <div className="hv-films-strip">
        {films.map((f) => (
          <a key={f.id} className="hv-films-piece" href={`/web/archive?open=${encodeURIComponent(f.id)}`} data-film={f.id} title={f.title || name} aria-label={f.title || name}>
            {/* (THE FILM'S OWN PICTURE — the owner, 2026-12-12: the cast-portrait covers "don't look good, and they are repetitive": a frame
                of the film itself, its title over it; the poster only where no frame can be made) */}
            <span className="hv-films-thumb" style={{ backgroundImage: `url(${sceneOf(f)}), url(${coverOf(f)})` }}>
              {f.title ? <b className="hv-films-name">{f.title.replace(/^\s*horror film\s*[—–:-]\s*/i, "") || f.title}</b> : null}
              <span className="hv-films-tag">▶ {t(f.told === "acted" ? "Acted" : f.told === "still" ? "Pictures" : "Video")}</span>
            </span>
          </a>
        ))}
      </div>
    </section>
  ) : null;
  // (THE MUSIC VIDEO PAGE — the owner, 2027-01-01: one page of its own, over this house's picker, films and length card)
  if (page) {
    const at = tray && typeof tray.slot === "number" ? tray.slot : null;
    return (
      <div id="fr-room" ref={root} className={`fh${calm ? " is-still" : ""}${away ? " is-away" : ""} is-v2 hv-look-tile is-mvpage`} data-room={room.key}>
        {page({ open: (slot) => openTray(slot, "studio"), openSlot: at, tray: trayBox("studio"), films: shelfFilms, offer, calm,
          length: length ? <><p className="hv-how mp-len-use">{t(lengthUse(length.secondsOf ? length.secondsOf(length.value) : 0))}</p><div id="fh-len"><LengthSlider {...length} foot={shape || engines ? <LengthFoot shape={shape} engines={engines} t={t} /> : undefined} t={t} /></div></> : null,
          sheet: v2 ? <v2.Sheet /> : null })}
      </div>
    );
  }

  const style = {
    ...(nrg ? { ["--fh-nrg" as string]: nrg.color, ["--fh-lite" as string]: nrg.lite } : {}),
    ["--fh-n" as string]: Math.max(6, letters.length),
  } as CSSProperties;

  return (
    <div id="fr-room" ref={root} className={`fh${arriving ? " is-arriving" : ""}${calm ? " is-still" : ""}${away ? " is-away" : ""}${tray?.from === "hall" ? " has-drawer" : ""}${v2 ? " is-v2 hv-look-tile" : ""}`} data-room={room.key} data-wing={wing} data-scene={scene?.key} style={style}>
      {/* ───────── THE HALL ───────── */}
      <section ref={hall} className="fh-hall" aria-label={name} data-hot={hot && hot.startsWith("door:") ? hot.slice(5) : undefined} data-mon={pickedMonster ? "picked" : shown ? "cast" : "none"}>
        {/* (the way back is the first thing the keyboard reaches in the hall, as it is the first thing seen in it) */}
        <a className="fh-back" href="/web/film" onClick={(e) => { if (!plainTap(e)) return; e.preventDefault(); onBack(); }}><span aria-hidden="true">‹</span> {backLabel || t("Movies")}</a>
        <h1 className="fh-sr">{name}</h1>
        <p className="fh-sr">{t(room.line)}</p>
        {/* (hv: THE HALL IS THE SLIDE ROOM — its own picture; the cast stand in its water, the monster in its far doorway,
            and the slide is the way into "More in …") */}
        {slideRoom || (
        <div className="fh-view">
          {/* ── THE SET: the photograph, and everything that is IN it — every place a percent of the plate ── */}
          <div className="fh-plane fh-set">
            <HallPlate still={set.still} loop={set.loop} calm={calm} asleep={!hallSeen || menuUp} />
            {/* (light the photograph does not move by itself: the bulb's glow and its pool on the carpet — both go out
                with the bulb — the red light under the left door, breathing, and the shelf's picture light) */}
            <i className="fh-emit fh-warm" aria-hidden="true" /><i className="fh-emit fh-pool" aria-hidden="true" />
            {cams.length || special ? <i className="fh-emit fh-recpool" aria-hidden="true" /> : null}
            <i className="fh-emit fh-plight" aria-hidden="true" />
            {/* THE NAME: ONE word, flat to the screen, across the top of the hall — lit by the bulb, which hangs in front of it */}
            <div className="fh-title" aria-hidden="true"><b>{name}</b></div>
            {scene ? null : (<div className="fh-gap" aria-hidden="true">
              {/* THE MONSTER, INSIDE THE FAR DOORWAY: one of the page's own — its kit's figure, or its portrait — almost
                  swallowed by the dark, with what is bright of its face let through (its eyes). None in the cast at all →
                  a shape in the dark, with eyes of its own. */}
              {shown ? (
                <span key={shown.id} className={`fh-mon${shown.spin ? "" : " is-flat"}`}>
                  <img ref={monPic} className="fh-mon-pic" src={monSrc} alt="" decoding="sync" onError={hide} />
                  <img ref={monGlint} className="fh-mon-glint" src={monSrc} alt="" decoding="sync" onError={hide} />
                </span>
              ) : <i className="fh-lurk" />}
              {nextUp && nextUp.id !== shown?.id ? <img hidden src={nextUp.spin ? spinFrame(nextUp.spin, 0) : nextUp.img} alt="" decoding="async" /> : null}
              {hv ? <hv.DoorStatic calm={calm} k={pickedMonster?.id || ""} /> : null}
            </div>)}
            {shown || scene ? null : <i className="fh-eyes" aria-hidden="true"><b /><b /></i>}
            <div className="fh-motes" aria-hidden="true">{MOTES.map((m, i) => <i key={i} style={m} />)}</div>
            {/* (a genre house: its own light — and, now and then, its one living moment) */}
            {G ? <G.SceneLights scene={scene!} plane="set" calm={calm} seen={hallSeen} flick={flick} /> : null}

            {/* THE WINGS ARE THE HALL'S OWN DOORS: the whole door is the button, and what it is is a HOTSPOT on it — a
                small marker on the thing itself (`fh-dot`), a hairline, and its words straight on the photograph. No box. */}
            {/* (hv: the left door is the house's "More" shelf — there even where the cameras are not offered) */}
            {cams.length || hv ? (
              <button type="button" className={`fh-door fh-d-ff${wing === "ff" ? " on" : ""}`} data-wing="ff" aria-pressed={wing === "ff"} onClick={() => openWing(wing === "ff" ? "studio" : "ff")} {...lit("door:ff")}>
                <span className="fh-sign">
                  <i className="fh-dot" aria-hidden="true" />
                  {/* (hv: the left door is "MORE HORROR" — the house's shelf, lib/more-shelf.ts; its cameras are one tile in it) */}
                  {hv ? <span className="fh-sign-t">{t(hv.shelf.label)}</span> : <span className="fh-sign-t">{t("Caught on camera")}</span>}
                  {hv ? <small>{t(hv.shelf.line)}</small> : <small>{t("Make it look like real phone or security video")}</small>}
                  {/* (hv: a hotspot is a BUTTON — it says so) */}
                  {hv ? <span className="hv-open" aria-hidden="true">{t("Open")} <b>›</b></span> : null}
                  {/* (looked at: a little security monitor shows what it looks like — the house cam's own clip) */}
                  {houseCam ? (
                    <span className="fh-fold" aria-hidden="true"><span className="fh-screen fh-cctv">
                      <HouseClip src={houseCam.clip} poster={houseCam.still} live={hot === "door:ff" || wing === "ff"} calm={calm} />
                      {/* ("REC" is the mark a camera burns into its own picture, not a word of ours: it is not translated) */}
                      <i className="fh-scan" /><span className="fh-live"><i className="fh-rec" />REC</span>
                    </span></span>
                  ) : null}
                </span>
              </button>
            ) : G && special ? (
              /* (a genre house: ITS special is the left door — the camera door's own place, wing and hotspot) */
              <G.SpecialDoor scene={scene!} on={wing === "ff"} hot={hot === "door:ff"} calm={calm} lit={lit("door:ff")} onOpen={() => openWing(wing === "ff" ? "studio" : "ff")} t={t} />
            ) : null}
            {/* (a genre house: no monster in its far doorway — its IDEAS are there, where the page hands them in) */}
            {scene ? (G?.IdeasDoor && ideasShown ? <G.IdeasDoor on={wing === "ideas"} lit={lit("door:ideas")} onOpen={() => openWing(wing === "ideas" ? "studio" : "ideas")} t={t} /> : null) : <button type="button" className={`fh-door fh-d-mon${tray?.slot === "monster" ? " on" : ""}`} data-slot="monster" disabled={!monsterRow} aria-expanded={tray?.slot === "monster"}
              aria-label={monsterRow ? (pickedMonster ? t("{name} — tap to change", { name: pickedMonster.name }) : t("Choose your monster")) : t("The monster")} onClick={() => openTray("monster", "hall")} {...lit("door:mon")}>
              <span className="fh-sign">
                <i className="fh-dot" aria-hidden="true" />
                {/* (picked: its NAME, and that a tap changes it. Not picked: an invitation — and that we pick one otherwise.
                    Never the name of the one passing through with a question mark.) */}
                {/* (hv: the hall asks what the studio's row asks — "Pick a monster") */}
                <span key={pickedMonster?.id || "none"} className="fh-whisper">{hv && monsterRow && !pickedMonster ? t("Pick a monster") : pickedMonster ? pickedMonster.name : monsterRow ? t("Choose your monster") : t("The monster")}</span>
                {monsterRow ? <small>{pickedMonster ? t("Tap to change") : t("from the cast, or we’ll make you one")}</small> : null}
              </span>
            </button>}
            <button type="button" className={`fh-door fh-d-films${wing === "films" ? " on" : ""}`} data-wing="films" aria-pressed={wing === "films"} onClick={() => openWing(wing === "films" ? "studio" : "films")} {...lit("door:films")}>
              <span className="fh-sign">
                <i className="fh-dot" aria-hidden="true" />
                <span className="fh-sign-t">{t(set.shelf)}</span>
                <small>{films.length ? (films.length === 1 ? t("1 film") : t("{n} films", { n: films.length })) : t("Make your first one")}</small>
                {hv ? <span className="hv-open" aria-hidden="true">{t("Open")} <b>›</b></span> : null}
                {/* (looked at: the newest tape plays) */}
                {newest ? (
                  <span className="fh-fold" aria-hidden="true"><span className="fh-screen fh-tapeview">
                    <HouseClip src={newest.video} poster={coverOf(newest)} live={hot === "door:films" || wing === "films"} calm={calm} /><i className="fh-scan" />
                  </span></span>
                ) : null}
              </span>
            </button>
          </div>

          {/* ── THE CAST, a step nearer than the set (the pointer moves them a little more) ── */}
          <div className="fh-plane fh-cast" data-n={figures.length}>
            {/* (the thing, OUT of its doorway: seen for a blink when the light goes — and, on the way in, mid-lunge) */}
            {scene ? (G ? <G.SceneLights scene={scene} plane="cast" calm={calm} seen={hallSeen} flick={flick} /> : null) : <div className="fh-near" aria-hidden="true">
              {shown ? (
                <span className={`fh-near-fig${shown.spin ? "" : " is-flat"}`}>
                  <img className="fh-near-pic" src={monSrc} alt="" decoding="async" onError={hide} />
                  <img className="fh-near-glint" src={monSrc} alt="" decoding="async" onError={hide} />
                </span>
              ) : <svg className="fh-it" viewBox="0 0 120 200">{IT}</svg>}
            </div>}
            {/* THE CAST, STANDING ON THE CARPET — each one is the picker of their own place; at their feet a mark of
                light on the carpet and, under it, their name on a slim pill of dark glass (`fh-plate`) */}
            {figures.map((f, i) => {
              const spot = SPOTS[i] || SPOTS[SPOTS.length - 1];
              const cls = `fh-fig${f.shade ? " is-shade" : f.face ? (f.face.spin ? "" : " is-flat") : " is-open"}${f.ours ? " is-ours" : ""}${tray?.slot === f.slot && f.slot !== null ? " on" : ""}`;
              const plate = <span className="fh-plate">{f.shade ? PLUS : null}<b key={f.ours ? f.face?.id : undefined} className={f.ours ? "fh-plate-in" : undefined}>{f.shade ? t("Add someone") : f.face ? f.face.name : t("We cast it for you")}</b>{f.slot !== null ? (f.face ? SWAP : null) : null}</span>;
              // (ONE OF OURS, CHANGING: the one who stood there fades out under the one fading in — in the bulb's dip)
              const was = f.ours ? leaving[i] || null : null;
              const out = was && was.id !== f.face?.id ? was : null;
              const body = f.ours ? (<>
                {out ? <span key={`out:${out.id}`} className={`fh-fig-swap is-out${out.spin ? "" : " is-flat"}`} aria-hidden="true">{figureBody({ ...f, face: out }, i)}</span> : null}
                <span key={`in:${f.face?.id}`} className={`fh-fig-swap${out ? " is-in" : ""}`}>{figureBody(f, i)}</span>
              </>) : figureBody(f, i);
              const label = f.shade ? t("Add someone") : f.ours && f.face ? `${f.face.name} — ${t("Recommended — tap to change")}` : f.face ? t("{name} — tap to change", { name: f.face.name }) : t("Recommended — tap to change");
              const mine = lit(`fig:${i}`);
              // (hv: a stock actor's tap opens their file — the change is one tap inside it; anybody else: the tray, as ever)
              const filed = !!hv && !f.shade && !!f.face && !!hv.stockId(f.face.spin);
              return f.slot !== null ? (
                <button type="button" key={f.key} data-slot={f.slot} data-pos={spot.pos} className={cls} aria-expanded={filed ? file === f.slot : tray?.slot === f.slot}
                  aria-label={label} onClick={() => (filed ? openFile(f.slot as number) : openTray(f.slot as number, "hall"))} {...mine} onFocus={() => { hold(); mine.onFocus(); }} onPointerDown={hold}>
                  <i className="fh-shadow" aria-hidden="true" />{body}<i className="fh-fig-hit" aria-hidden="true" />{plate}
                </button>
              ) : (
                <div key={f.key} data-pos={spot.pos} className={cls} {...lit(`fig:${i}`)}><i className="fh-shadow" aria-hidden="true" />{figureBody(f, i)}{plate}</div>
              );
            })}
            {/* (who steps in at the next turn: their picture is here before the light dips) */}
            {revolving && auto?.coming ? (auto.coming.spin
              ? <><img hidden src={spinFrame(auto.coming.spin, SPOTS[0].turn * auto.coming.spin.dir)} alt="" decoding="async" /><img hidden src={spinFrame(auto.coming.spin, SPOTS[1].turn * auto.coming.spin.dir)} alt="" decoding="async" /></>
              : <img hidden src={auto.coming.img} alt="" decoding="async" />) : null}
          </div>
        </div>
        )}
        <div className="fh-fx fh-vig" aria-hidden="true" /><div className="fh-fx fh-black" aria-hidden="true" /><div className="fh-fx fh-grain" aria-hidden="true" /><div className="fh-fx fh-flash" aria-hidden="true" />

        {trayBox("hall")}
        {/* (hv: the hall is a security feed — and a stock actor's file, risen where the tray rises) */}
        {/* (…and, on a phone, the film's people standing in the hall — real figures, named, a tap is theirs — and the
            house's switch, "Make a film | More in …", in the hall's top bar) */}
        {/* (2026-12-10, the owner: "The toggle at the top for more horror is obsolete" — the slide and its pill are the
            way in; the studio's own heading keeps the switch on a wide screen) */}
        {hv ? <hv.Feed calm={calm} seen={hallSeen} /> : null}
        {hv && !phone ? fileNode : null}
      </section>
      {/* ───────── THE STUDIO (and, through a door, a wing) ───────── */}
      <section className="fh-room" aria-label={t("The studio")}>
        {wing === "studio" ? (
          <div className="fh-pane" key="studio">
            {offer}
            <header className="fh-head fh-head-studio"><span className="fh-eyebrow">{t("The studio")}</span><h2>{t(scene?.head || HOUSE_HEADS[room.key] || room.name)}</h2>{v2 && room.kind !== "music" ? <StudioTip calm={calm} scary={room.key === "horror"} casts={hallItems.length > 0} music={false} room={room.key} t={t} /> : null}</header>

            {songStep ? <>{partsBar}<div className="fh-sec hv-sec-song"><div className="fh-lab"><i>02</i><span id="fh-h-song">{t("The song")}</span></div>{songStep}</div></> : <div className="fh-sec">
              <div className="fh-lab"><i>{v2 ? (lockWay && shape ? "02" : "03") : "01"}</i><label htmlFor="fr-idea" id="fh-h-idea">{t(words ? "The words" : room.kind === "music" ? "What's the song about?" : "What happens?")}</label>
                {surprise ? <button type="button" data-surprise="" className={`fh-surprise${surprise.armed ? " is-arm" : ""}`} onClick={surprise.onTap}>{SPARK}{v2 ? t("Suggest a plot") : t("Surprise me")}</button> : null}
                {/* (v2: every step says, in one plain line, what to do) */}
                {v2 ? <span className="hv-how">{room.kind === "music" ? (words ? (words.own ? t("Paste them in. We sing them word for word.") : t("Tell us what it's about and we write it. One line is enough.")) : t("One line is enough. The beat and the cut are just below.")) : <>{t(v2.shelf.steps.idea)}</>}</span> : null}
              </div>
              {words ? <div className="hv-words" role="group" aria-label={t("The words")}>
                <button type="button" aria-pressed={!words.own} onClick={() => words.pick(false)}>{t("Write them for me")}</button>
                <button type="button" aria-pressed={words.own} onClick={() => words.pick(true)}>{t("I have my own")}</button>
              </div> : null}
              {words?.own ? <><textarea id="fr-idea" className="fh-idea hv-words-box" rows={7} value={words.text} maxLength={4000} placeholder={t("Type or paste your lyrics, one line under another…")} onChange={(e) => words.set(e.target.value)} /><p className="hv-place-auto" aria-live="polite">{words.note}</p></>
              : <textarea id="fr-idea" className="fh-idea" rows={2} ref={(el) => { if (el && v2) { el.style.height = "auto"; el.style.height = `${Math.min(260, el.scrollHeight)}px`; } }} value={topic} maxLength={ideaMax} placeholder={t(room.kind === "music" ? "A heartbreak, a night out, a comeback…" : "Describe your movie in a sentence…")} onChange={(e) => onTopic(e.target.value.replace(/[\r\n]+/g, " "))} />}
              {starters.length && !v2 ? <div className="fh-starters">{starters.map((s) => <button type="button" key={s} onClick={() => onTopic(t(s))}>{t(s)}</button>)}</div> : null}
              {spoken || null}
              {known || null}
              {gore ? <div className={`fh-gore${gore.on ? " is-on" : ""}`}><button type="button" role="switch" aria-checked={gore.on} onClick={() => gore.set(!gore.on)}>{t("Blood & gore")}<span className="fh-gore-sw" aria-hidden="true"><i /></span></button><small>{gore.on ? `⚠ ${t("May be age-restricted or removed on TikTok, Instagram and YouTube; the video engine may refuse some scenes.")}` : t("Classic horror — the dread comes from what you don’t see.")}</small></div> : null}
              {surprise?.armed ? <p className="fh-warn" role="status">{t("That starts your script over — tap it again to go ahead.")}</p> : null}
              {v2 && extrasTop ? <div className="hv-top-steps">{extrasTop}</div> : null}
            </div>}

            {/* (v2, the way already chosen: this step was only the shape, and the shape is in the length card — 2026-12-23) */}
            {v2 && lockWay && (shape || songStep) ? null : <div className="fh-sec fh-sec-tells">
              <div className="fh-lab"><i>{v2 ? "02" : "02"}</i><span id="fh-h-tells">{lockWay ? t("Shape") : v2 && room.kind !== "anime" ? t("Type of video") : t(room.pick)}</span>
                {/* (said ONCE: where the slider below says it beside its estimate, it is not said here too) */}
                {ratesFree && !length?.free && rates && picks.some((p) => rates[p.key]) ? <span className="fh-free">{t("free while we finish films")}</span> : null}
                {v2 ? <span className="hv-how">{t(v2.shelf.steps.tells)}</span> : null}
              </div>
              {lockWay ? null : <div className={`fh-tells${picCards ? " is-pics" : ""}`} id="fh-tells" role="group" aria-labelledby="fh-h-tells" style={{ ["--n" as string]: Math.max(1, tellPicks.length) } as CSSProperties}>
                {tellPicks.map((p) => {
                  const clip = samples?.[p.key];
                  const on = pick === p.key;
                  const live = hot === `tell:${p.key}` || (!hovers && on && tellsSeen);
                  // (v2 — the owner, 2026-12-09: "these should be live and moving": every card plays its film while the cards
                  //  are on the screen, no hover needed; under less motion, HouseClip's calm keeps them stills)
                  const plays = v2 ? tellsSeen : live;
                  return (
                    <button type="button" key={p.key} data-pick={p.key} className={`fh-tell fh-film${on ? " on" : ""}${plays ? " is-live" : ""}`} aria-pressed={on} onClick={() => onPick(p.key)} {...lit(`tell:${p.key}`)}>
                      {/* (v2, a phone too: a LIVE card — its sample film, muted, looping, playing while the row is on the screen) */}
                      <span className="fh-vid"><img className="fh-vid-pic" src={p.pic} alt="" loading="lazy" decoding="async" onError={hide} />{clip ? <HouseClip src={clip.src} poster={clip.poster} live={plays} calm={calm} /> : null}<i className="fh-scan" aria-hidden="true" />{v2 && v2.tellCap?.[p.key] ? <span className="hv-tell-cap" aria-hidden="true">{t(v2.tellCap[p.key])}</span> : null}</span>
                      {p.tag ? <span className="fh-pop">{t(p.tag)}</span> : v2 && v2.tellTag?.[p.key] ? <span className="fh-pop">{t(v2.tellTag[p.key])}</span> : null}
                      <span className="fh-tick" aria-hidden="true">{CHECK}</span>
                      <b>{t(p.name)}</b>
                      {v2 && v2.tellChip[p.key] ? <span className="hv-chip-n" aria-hidden="true">{t(v2.tellChip[p.key])}</span> : null}
                      {p.short ? <small>{t(p.short)}</small> : null}
                      {rates?.[p.key] ? <em>{t(v2 ? "≈ {n} tokens/sec" : "≈ {n} tokens / second", { n: String(rates[p.key]) })}</em> : null}
                      {v2 && v2.tellBest?.[p.key] ? <span className="hv-tell-best">{t(v2.tellBest[p.key])}</span> : null}
                    </button>
                  );
                })}
              </div>}
              {/* (v2, a phone: the chosen way, said once — what it is, and what a second of it costs) */}
              {v2 && !lockWay ? (() => { const sel = picks.find((p) => p.key === pick); return sel ? <p className="hv-tell-line" aria-live="polite"><b>{t(sel.name)}</b>{sel.short ? ` — ${t(sel.short)}` : ""}{rates?.[sel.key] ? <em>{t("≈ {n} tokens / second", { n: String(rates[sel.key]) })}</em> : null}</p> : null; })() : null}
              {v2 && !lockWay ? <p className="hv-tell-cc">{t("Every type is available with or without captions.")}</p> : null}
            </div>}

            <div className="fh-sec">
              {/* (v2: the cast is the hall's Step 1 — here a plain row, no number of its own: "Your cast · tap to change") */}
              {v2 ? <div className="fh-lab hv-castlab"><span>{t("Your cast · tap to change")}</span></div> : (
              <div className="fh-lab"><i>03</i><span>{t("Who's in it")}</span>{/* (while the people in the hall are ones WE cast — the revolving pair — the line says so plainly, and how to change it) */}
                <span className="fh-rule">{casting ? (figures.some((f) => f.ours) ? t("Recommended — tap to change") : t("Cast it from your avatars, or we cast it for you.")) : t("You pick the cast in the next step.")}</span>
                </div>)}
              {/* THE CAST LINE: who stands in the hall, said small — each is the same tap as their figure */}
              {casting && stars ? (
                <div className="fh-castrow">
                  {stars.map((s, i) => {
                    // (the hall's own people, in the hall's own order: a lit place we cast says WHO is standing there and
                    //  that we cast them; a place behind them that nobody is picked for says "Add someone")
                    const f = figures[i];
                    const ours = f?.ours && f.face ? f.face : null;
                    const who = s || ours;
                    return (
                      <button type="button" key={i} data-chip={i} className={`fh-chip${s ? "" : " is-open"}${ours ? " is-ours" : ""}${f?.shade && !s ? " is-add" : ""}${tray?.slot === i ? " on" : ""}`} aria-expanded={tray?.slot === i && tray.from === "studio"}
                        aria-label={f?.shade ? t("Add someone") : ours ? `${ours.name} — ${t("Recommended — tap to change")}` : s ? t("{name} — tap to change", { name: s.name }) : t("Recommended — tap to change")} onClick={() => openTray(i, "studio")}>
                        <i className="fh-chip-pic" aria-hidden="true">{who?.img ? <img key={who.id} src={who.img} alt="" loading="lazy" decoding="async" onError={hide} /> : PLUS}</i>
                        {/* (a place that can be added to is its + alone here — the hall's silhouette says the words) */}
                        {f?.shade && !s ? null : <b>{who ? who.name : t("We cast it for you")}</b>}
                      </button>
                    );
                  })}
                  {/* ("vs" and the monster are one thing: where the row wraps, on a phone, they go to the next line together) */}
                  {monsterRow ? (<span className="fh-versus">
                    <span className="fh-vs" aria-hidden="true">{t("vs")}</span>
                    <button type="button" data-chip="monster" className={`fh-chip is-mon${pickedMonster ? "" : " is-open"}${tray?.slot === "monster" ? " on" : ""}`} aria-expanded={tray?.slot === "monster" && tray.from === "studio"}
                      aria-label={pickedMonster ? t("{name} — tap to change", { name: pickedMonster.name }) : t("Choose your monster")} onClick={() => openTray("monster", "studio")}>
                      <i className="fh-chip-pic" aria-hidden="true">{pickedMonster ? <img src={pickedMonster.img} alt="" loading="lazy" decoding="async" onError={hide} /> : <i className="fh-two"><b /><b /></i>}</i>
                      {/* (picked: its name. Not picked: said short, as an invitation — "Pick a monster") */}
                      <b>{pickedMonster ? pickedMonster.name : v2 ? t("Pick an anomaly") : t("Pick a monster")}</b>
                    </button>
                  </span>) : null}
                </div>
              ) : null}
              {trayBox("studio")}
              {/* (v2, a phone: THE CAST STAGE — one big turning figure at a time, swiped through, the monster's card after
                  them; its taps are the house's own: a person's file, the monster's tray, a place to add someone) */}
              {v2 && casting && stars ? (
                <v2.CastStage calm={calm} t={t} active={file} lead={room.kind === "music"} items={room.kind === "music" ? hallItems : stageItems} monsterHint={t(v2.shelf.steps.monster)} onOpen={openItem} />
              ) : null}
            </div>

            {/* (v2: the shape is a step of its own, before the length — drawn in the length’s own place, so a house without
                v2 is drawn exactly as it was, to the byte) */}
            {length ? (() => {
              const lenSec = (
              <div className="fh-sec">
                <div className="fh-lab"><i>{v2 ? String(4 + topSteps).padStart(2, "0") : "04"}</i><span>{t("How long?")}</span>
                  {shape && !v2 ? (
                    <div className="fh-shapes" id="fh-shapes" role="group" aria-label={t("Shape")}>
                      {shape.options.map((s) => (
                        <button type="button" key={s.key} data-shape={s.key} className={`fh-shape${shape.value === s.key ? " on" : ""}${shape.armed === s.key ? " is-arm" : ""}`} aria-pressed={shape.value === s.key} onClick={() => shape.onPick(s.key)}>
                          <i className={`fh-shape-ico s${s.key.replace(":", "x")}`} aria-hidden="true" /><b>{t(s.name)}</b>
                        </button>
                      ))}
                    </div>
                  ) : null}
                  {v2 ? <span className="hv-how">{t(v2.shelf.steps.length)}</span> : null}
                </div>
                <div id="fh-len"><LengthSlider {...length} t={t} /></div>
                {lengthNote ? <p className="fh-note">{lengthNote}</p> : null}
                {engine || null}
                {shape?.armed && !v2 ? <p className="fh-warn" role="status">{t("A new shape draws every scene again, and your scene edits start over.")}</p> : null}
              </div>
              );
              return v2 && shape ? null : lenSec;
            })() : null}

            {/* (START — and, v2, their films under it: one child of the pane either way, so nothing drawn before moves) */}
            {(() => { const bar = (<div className="fh-startbar">
              {summary ? <p className="fh-sum" id="fr-sum">{summary}</p> : null}
              <button type="button" className="fh-start" data-total={total ? "" : undefined} aria-describedby={summary ? "fr-sum" : undefined} onClick={onStart}>
                <span className="fh-start-go">{PLAY}{startLabel || t("Start")}</span>
                {total ? <span className="fh-total">{v2 && length?.free ? [t("Free right now"), ...total.split(" · ").slice(1)].join(" · ") : total}</span> : null}
                {/* (v2: what pressing it DOES — a free script first, and nothing spent before it is reviewed) */}
                <small>{startNote ? startNote : startLabel ? t("Free. Hear it before you make the video") : v2 ? t("Free script first — review before you spend") : t("nothing is spent yet")}</small>
              </button>
            </div>);
            /* (v2: THEIR HORROR FILMS, at the page's foot — the owner, 2026-12-10: "doesn't need a tab button… potentially at
                the bottom of the screen also, similar to how Creator has past creations": the Creator's shelf, its look —
                a strip of small covers, a tap opens one, "See all in Archive ›". None yet: nothing at all.) */
             // (v2's remaining options — captions, the narrator — stand just above Start, INSIDE this child: a new child of
             //  the pane would move every generated id drawn after it in the houses without v2)
             const opts = v2 && extras ? extras : null;
             // (the owner, 2026-12-15: "The length slider needs to be the last thing before CTA" — and it says what that length is FOR)
             const lenLast = v2 && length ? (
               <div className="fh-sec hv-sec-len">
                 <div className="fh-lab"><i>{String(lenStep ?? 4 + topSteps).padStart(2, "0")}</i><span>{t("How long?")}</span>
                   <span className="hv-how">{t(lengthUse(length.secondsOf ? length.secondsOf(length.value) : 0))}</span>
                 </div>
                 <div id="fh-len"><LengthSlider {...length} foot={shape || engines ? <LengthFoot shape={shape} engines={engines} t={t} /> : undefined} t={t} /></div>
                 {lengthNote ? <p className="fh-note">{lengthNote}</p> : null}
               </div>
             ) : null;
             if (held) return <>{held}{shelfFilms}</>;
             return shelfFilms || opts || lenLast ? <>{opts}{lenLast}{v2 ? recap : null}{bar}{shelfFilms}</> : bar; })()}
          </div>
        ) : wing === "ff" && G && special ? (
          /* (a genre house: the left door's wing is its SPECIAL — its cards go where the page says; a card that is only an
              idea goes into this studio's own box) */
          <G.SpecialWing key="special" scene={scene!} topic={topic} hot={hot} hovers={hovers} calm={calm} lit={lit} teller={teller} onBack={() => openWing("studio")}
            onTake={(item) => { if (item.go.kind === "box") { if (item.idea) onTopic(t(item.idea)); goTo("#fr-idea"); return; } onSpecial?.(item); if (item.go.kind === "set") goTo("#fr-idea"); }} t={t} />
        ) : wing === "ideas" && G?.IdeasWing && ideasShown ? (
          /* ("DON'T KNOW": the far door's wing — its ideas taken by the same hands as the special's) */
          <G.IdeasWing key="ideas" scene={scene!} ideas={ideasShown} hot={hot} hovers={hovers} calm={calm} lit={lit} onBack={() => openWing("studio")}
            onTake={(item) => { if (item.go.kind === "box") { if (item.idea) onTopic(t(item.idea)); goTo("#fr-idea"); return; } onSpecial?.(item); if (item.go.kind === "set") goTo("#fr-idea"); }} t={t} />
        ) : wing === "ff" && hv ? (
          /* (hv: the left door's wing is the house's "More" shelf — a prompt goes into the box with its telling picked) */
          <hv.MoreWing key={moreCams ? "more-cams" : "more"} shelf={hv.shelf} cams={cams} calm={calm} camsFirst={moreCams} onCamera={onCamera} onFilm={toFilm}
            onPrompt={takeMore} t={t} />
        ) : wing === "ff" ? (
          <div className="fh-pane" key="ff">
            <button type="button" className="fh-backroom" onClick={() => openWing("studio")}><span aria-hidden="true">‹</span> {t("Back to the studio")}</button>
            <header className="fh-head"><span className="fh-eyebrow"><i className="fh-rec" aria-hidden="true" />{t("Caught on camera")}</span><h2>{t("Pick a camera")}</h2><p>{t("Make it look like real phone or security video")}</p></header>
            <div className="fh-cams">
              {cams.map((c, i) => (
                <a key={c.key} className={`fh-camt fh-film${hot === `cam:${c.key}` ? " is-live" : ""}`} href={c.href} data-cam={c.key} onClick={onCamera} {...lit(`cam:${c.key}`)}>
                  <span className="fh-vid"><HouseClip src={c.clip} poster={c.still} live={hot === `cam:${c.key}` || (!hovers && i === 0)} calm={calm} /><i className="fh-scan" aria-hidden="true" /><span className="fh-live" aria-hidden="true"><i className="fh-rec" />REC</span></span>
                  <b>{t(c.name)}</b>
                </a>
              ))}
            </div>
          </div>
        ) : (
          <div className="fh-pane" key="films">
            <button type="button" className="fh-backroom" onClick={() => openWing("studio")}><span aria-hidden="true">‹</span> {t("Back to the studio")}</button>
            <header className="fh-head"><span className="fh-eyebrow"><i className="fh-tp" aria-hidden="true" />{films.length ? (films.length === 1 ? t("1 film") : t("{n} films", { n: films.length })) : t("Your films")}</span><h2>{t(set.shelf)}</h2></header>
            {films.length ? (
              <div className="fh-tapes">
                {films.map((f, i) => {
                  // (a pointer over it, the keyboard on it — or, where no pointer hovers, the newest one plays by itself,
                  //  as the first camera does: a tap on a tape opens it)
                  const live = hot === `film:${f.id}` || (!hovers && i === 0);
                  const cover = coverOf(f);
                  return (
                    <a key={f.id} className={`fh-tape fh-film${live ? " is-live" : ""}`} href={`/web/archive?open=${encodeURIComponent(f.id)}`} data-film={f.id} {...lit(`film:${f.id}`)}>
                      <span className="fh-vid"><HouseClip src={f.video} poster={cover} live={live} calm={calm} /><i className="fh-scan" aria-hidden="true" /></span>
                      <span className="fh-lb"><b>{f.title || name}</b><small>{t(f.told === "acted" ? "Acted Film" : f.told === "still" ? "Narrated Pictures" : "Narrated Video")}</small></span>
                    </a>
                  );
                })}
              </div>
            ) : (
              <button type="button" className="fh-empty" onClick={() => { openWing("studio"); goTo("#fr-idea"); }}>{PLUS}<b>{t("Nothing here yet. Make the first one.")}</b></button>
            )}
            <a className="fh-more" href="/web/archive">{t("Open the Archive")} <span aria-hidden="true">›</span></a>
          </div>
        )}
      </section>
      {/* (v2's own sheet — LAST, so nothing drawn before it moves: React's own ids count a parent's children) */}
      {/* (…and on a phone the open cast file, a sheet over the page — in the same one place, so nothing before it moves) */}
      {/* (…and the trip down the slide: the ride, then the full-page menu — over the whole page; a card taken is the
          switch's own: back to Make a film, filled in; "Back" is the hall, the slide given the keyboard again) */}
      {v2 ? <>{hv ? <hv.TemplateComb shelf={hv.shelf} cams={cams} calm={calm} room={hv.roomStill} t={t} onPrompt={(x) => takeMore(x)} /> : null}{!hv && !partsBar && G?.GenreComb ? <G.GenreComb scene={scene!} title={name} onTake={takeSpecial} onWing={() => openWing("ff")} t={t} /> : null}<v2.Sheet />{phone ? fileNode : null}{trip && hv ? <hv.SlideTrip calm={calm} entry={trip.entry} approach={trip.approach} shelf={v2.shelf} cams={cams} onCamera={onCamera} t={t} onReverse={() => reverseRef.current?.() ?? false}
        onPrompt={(x) => { setTrip(null); takeMore(x); }}
        onClose={() => { setTrip(null); window.requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(".hv-sh-go")?.focus({ preventScroll: true })); }} /> : null}
        {/* THE MUSIC ROOM'S TIPS STAND UNDER THE STAGE (the owner, 2027-01-02, of the cat above the song and video switch: "Helpurr cat
            looks broken here. Put him under the cast selector"). Drawn here, in v2's one place, and put under the stage by the sheet
            (MusicKit.tsx): a new child of the house itself would move every id React counts. */}
        {room.kind === "music" && wing === "studio" ? <div className="fh-undertip"><StudioTip calm={calm} scary={false} casts={hallItems.length > 0} music room={room.key} at={tipsAt} t={t} /></div> : null}</> : null}
    </div>
  );
}

export const FILM_HOUSE_CSS = `
/* ---- THE HOUSE (components/film/HorrorHouse.tsx). One idea: ONE BULB LIGHTS THE WHOLE HOUSE (--fh-lit). ---- */
/* (The page AROUND the house — the shell's ground, its header, a phone's tab bar — is not this sheet's: it is the Movie
   Maker's own dark, lib/theater-shell.ts, mounted by the page while a house is open exactly as it is for a dark
   builder. So the header a member sees in the house is the header they see in the builder after Start.) */
.fh{--fh-green:#0C7A46;--fh-green2:#1EA85C;--fh-deep:#0A1C13;--fh-ink:#14201A;--fh-cream:#F4F1E6;--fh-gold:#F3D98C;--fh-red:#FF4A3D;--fh-mute:#A7B3AA;--fh-line:rgba(244,241,230,.13);--fh-night:#020504;
  --fh-lit:1;--fh-top:84px;--fh-gl:clamp(18px,3vw,56px);--fh-gr:clamp(18px,3vw,56px);--fh-nrg:#FFECAA;--fh-lite:#F4F1E6;--fh-glow:color-mix(in srgb,#FFECAA 80%,var(--fh-nrg));
  position:relative;box-sizing:border-box;margin:-10px calc(-1 * var(--fh-gr)) 0 calc(-1 * var(--fh-gl));color:var(--fh-cream);font-family:Poppins,system-ui,sans-serif;font-size:14px;line-height:1.4;text-align:start;-webkit-font-smoothing:antialiased;background:var(--fh-night);isolation:isolate;scroll-margin-top:100vh;}
@media(max-width:760px){.fh{--fh-top:66px;--fh-gl:16px;--fh-gr:16px;}}
.fh *,.fh *::before,.fh *::after{box-sizing:border-box;}
.fh h1,.fh h2,.fh p{margin:0;}
.fh button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer;-webkit-tap-highlight-color:transparent;text-align:inherit;}
.fh a{color:inherit;text-decoration:none;-webkit-tap-highlight-color:transparent;}
.fh button:disabled{cursor:default;}
.fh a:focus-visible,.fh button:focus-visible,.fh textarea:focus-visible{outline:2px solid var(--fh-gold);outline-offset:3px;border-radius:10px;}
.fh .fh-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);}
.fh .fh-ico{display:block;width:14px;height:14px;flex:none;}
.fh.is-away{opacity:0;transform:scale(.99);transition:opacity .3s ease,transform .3s ease;pointer-events:none;}

/* the hall, and the room beside it */
/* (THE HALL'S SHAPE is kept between about 3:5 and 27:25, whatever the screen: the plate is 4:5, so a hall much wider
   than that would lose its ceiling and its carpet, and one much taller its two doors. A phone: never taller than
   1.66 × its width. Anything stacked: never wider than 1.08 × its height. A wide screen: the hall's column is at most
   1.05 × the screen's height wide, and the studio takes what is left.)
   (IT IS CUT AT ITS EDGES, AND IT NEVER SCROLLS: overflow clip, not hidden — a hall that only hides what runs over is
   still a box that can be scrolled, and the keyboard coming onto a door that ran past its foot scrolled the photograph
   up under the way back and left it there. The hidden before it stays for a browser that has no clip.) */
.fh .fh-hall{position:relative;height:max(min(clamp(470px,calc(100svh - var(--fh-top) - 150px),760px),166vw),calc(100vw / 1.08));overflow:hidden;overflow:clip;background:var(--fh-night);container:fhhall / size;isolation:isolate;}
.fh .fh-room{position:relative;background:linear-gradient(180deg,var(--fh-deep) 0,#081710 480px);padding:20px 16px 0;scroll-margin-top:8px;min-height:60vh;display:flex;flex-direction:column;}
@media(min-width:600px) and (max-width:1023px){
  .fh .fh-hall{height:max(min(74svh,760px),calc(100vw / 1.08));}
  .fh .fh-room{padding:24px max(24px,calc(50% - 340px)) 0;}
}
@media(min-width:1024px){
  .fh{display:grid;grid-template-columns:minmax(0,calc(max(560px,100vh - var(--fh-top)) * 1.05)) minmax(clamp(520px,42vw,640px),1fr);align-items:start;margin-bottom:-70px;}
  @supports (height:100dvh){.fh{grid-template-columns:minmax(0,calc(max(560px,100dvh - var(--fh-top)) * 1.05)) minmax(clamp(520px,42vw,640px),1fr);}}
  .fh .fh-hall{position:sticky;top:0;height:calc(100vh - var(--fh-top));height:calc(100dvh - var(--fh-top));min-height:560px;}
  .fh .fh-room{min-height:max(560px,calc(100vh - var(--fh-top)));min-height:max(560px,calc(100dvh - var(--fh-top)));padding:13px 30px 0;}
  .fh .fh-sec{margin-bottom:10px;}
  /* (a very wide screen: the studio's column is wider than the studio needs — its pane keeps a readable width, centred) */
  .fh .fh-pane{width:100%;max-width:700px;margin-inline:auto;}
}

/* ───────── THE PLATE: the hall is a photograph, and everything in it is a percent of it ─────────
   One box in the photograph's own shape (1600 × 1986), scaled to COVER the hall and a little more (3% — what the
   pointer moves it by never shows an edge): as wide as the hall, or as tall, whichever is larger; centred across, and
   down the page 36% of what is cut (more of the floor is given up than of the ceiling). Two of them, the same box:
   the SET (the photograph and what is in it) and, a step nearer, the CAST. Inside one, 1cqw is 1% of the PLATE. */
@property --fh-hw{syntax:"<length>";inherits:true;initial-value:0px;}
@property --fh-hh{syntax:"<length>";inherits:true;initial-value:0px;}
.fh .fh-view,.fh .fh-fx{position:absolute;inset:0;}
.fh .fh-plane{position:absolute;left:50%;--fh-hw:100cqw;--fh-hh:100cqh;--pw:calc(max(100cqw,80.56cqh) * 1.03);width:var(--pw);height:calc(var(--pw) * 1.24125);margin-left:calc(var(--pw) / -2);top:calc((100cqh - var(--pw) * 1.24125) * .36);container-type:size;}
.fh .fh-set{translate:calc(var(--fh-px,0) * -7px) calc(var(--fh-py,0) * -4px);}
.fh .fh-cast{pointer-events:none;translate:calc(var(--fh-px,0) * -13px) calc(var(--fh-py,0) * -7px);}
.fh .fh-set-pic,.fh .fh-set-vid{position:absolute;inset:0;width:100%;height:100%;display:block;object-fit:cover;user-select:none;-webkit-user-drag:none;}
/* (the loop is the photograph's own frame, re-sized to 1040 × 1300 — a hair off the photograph's shape. Laid over the
   whole plate it lands ON the photograph, door for door — measured; cropped to cover, it would sit 0.35% off it.)
   (…and it is SOFTER than the photograph — two thirds of its size: the tapes' lettering and the wallpaper's stripes
   smeared when it came on. So the photograph stays the picture, and the loop shows only where it MOVES: the bulb, its
   cord and its glow on the ceiling. The dust is this sheet's own.) */
.fh .fh-set-vid{object-fit:fill;opacity:0;transition:opacity .5s ease;pointer-events:none;-webkit-mask-image:radial-gradient(ellipse 30% 25% at 50% 19%,#000 46%,transparent 100%);mask-image:radial-gradient(ellipse 30% 25% at 50% 19%,#000 46%,transparent 100%);}
.fh .fh-set-vid.is-live{opacity:1;}
.fh .fh-emit{position:absolute;pointer-events:none;mix-blend-mode:screen;}
/* the bulb (50% across, 25.8% down): its glow, and its pool on the carpet under it — both go out with it */
.fh .fh-warm{left:14%;top:calc(25.8% - 36cqw);width:72%;height:72cqw;border-radius:50%;background:radial-gradient(circle,color-mix(in srgb,var(--fh-glow) 26%,transparent) 0,color-mix(in srgb,var(--fh-glow) 9%,transparent) 18%,color-mix(in srgb,var(--fh-glow) 3%,transparent) 40%,transparent 64%);opacity:var(--fh-lit);animation:fhBreath 5.2s ease-in-out infinite;}
.fh .fh-pool{left:24%;top:69%;width:52%;height:24%;background:radial-gradient(ellipse 50% 50% at 50% 46%,color-mix(in srgb,var(--fh-glow) 20%,transparent),transparent 100%);opacity:var(--fh-lit);}
/* the red light leaking round the left door (its edge 19.9% across) and along the floor from under it */
.fh .fh-recpool{left:6%;top:22%;width:44%;height:70%;background:radial-gradient(ellipse 7% 44% at 31.6% 48%,rgba(255,58,44,.55),transparent 100%),radial-gradient(ellipse 42% 6% at 60% 85%,rgba(255,58,44,.36),transparent 100%),radial-gradient(ellipse 20% 12% at 30% 84%,rgba(255,58,44,.4),transparent 100%);animation:fhRec 2.8s ease-in-out infinite;transition:filter .3s ease,scale .3s ease;transform-origin:31.6% 60%;}
.fh .fh-hall[data-hot=ff] .fh-recpool,.fh[data-wing=ff] .fh-recpool{filter:brightness(1.9) saturate(1.2);scale:1.5 1.06;}
/* the picture light over the shelf (79% across, 25% down) */
.fh .fh-plight{left:60%;top:-2%;width:40%;height:56%;background:radial-gradient(ellipse 50% 50% at 50% 50%,rgba(255,214,140,.5),rgba(255,200,120,.14) 45%,transparent 100%);opacity:0;transition:opacity .3s ease;}
.fh .fh-hall[data-hot=films] .fh-plight,.fh[data-wing=films] .fh-plight{opacity:1;}
/* dust in the bulb's light — it is only seen while the light is on */
.fh .fh-motes{position:absolute;inset:0;pointer-events:none;opacity:var(--fh-lit);}
.fh .fh-motes i{position:absolute;left:var(--x);top:var(--y);width:calc(.3cqw * var(--s,1));height:calc(.3cqw * var(--s,1));min-width:1.5px;min-height:1.5px;border-radius:50%;background:#ffe9bd;box-shadow:0 0 .5cqw rgba(255,226,170,.7);opacity:0;animation:fhMote var(--d) ease-in-out var(--dl) infinite;}

/* THE NAME. ONE unbroken word, FLAT to the screen — no perspective, no slant — huge and heavy across the top of the
   hall: cream letters with a soft warm light inside them (brightest at their foot, in the middle: where the bulb is)
   and a red glow at their edge. (The owner, of the name projected on the ceiling in the ceiling's perspective, its
   two halves either side of the cord: "Horror looks like Hor ror, I liked the previous text style better".)
   IT IS SIZED BY THE HALL, never by the plate (--fh-hw is the hall's width, as a length): a phone's hall is narrower
   than its plate, and a name sized by the plate would be cut at both sides. --fh-n is how many letters it has. Six
   letters are about four fifths of the hall across — the size of the style he liked, with air at both sides. And it
   is never so tall that its foot is under the bulb: no lower than a third of the way down the bulb's glass (26.4%
   down the plate). On a short, wide hall — a 720 or 768 laptop — that is what sizes it: there the bulb hung wholly
   INSIDE the word, between its two Rs, the one place "HOR ROR" could come back.
   IT STILL BELONGS TO THE ROOM: it dims and flickers with the bulb, and THE BULB AND ITS CORD HANG IN FRONT OF IT. The
   bulb is the photograph's own (and the loop's, swaying), so nothing is drawn over it: the name has a hole where the
   bulb and its socket are (50% across, 22–28.3% down the plate), no bigger than the bulb's own outline — a wider,
   softer one smudged the feet of the letters either side — and the real bulb, glowing, is seen through it.
   The cord is 2px of the photograph: it is drawn again over the letters, exactly on the photograph's own (10.8–22.3%
   down). The letters keep their even spacing — no gap is opened for the cord; it simply crosses in front.
   Its box is the whole plate, so the hole and the cord are placed in percent of the plate, as everything is; they give
   back what the name moves against the pointer, so they stay on the bulb. */
.fh .fh-title{position:absolute;inset:0;pointer-events:none;opacity:calc(.1 + .9 * var(--fh-lit));--bx:calc(50% - var(--fh-px,0) * 4px);--top:calc((100cqh - var(--fh-hh)) * .36 + 68px);
  --tf:min(calc(var(--fh-hw) * 1.16 / var(--fh-n,6)),calc((26.4cqh - var(--top)) / .74));
  -webkit-mask-image:radial-gradient(ellipse 1.5cqw 4.4cqw at var(--bx) calc(25.2% - var(--fh-py,0) * 2px),transparent 0,transparent 88%,#000 100%);mask-image:radial-gradient(ellipse 1.5cqw 4.4cqw at var(--bx) calc(25.2% - var(--fh-py,0) * 2px),transparent 0,transparent 88%,#000 100%);translate:calc(var(--fh-px,0) * 4px) calc(var(--fh-py,0) * 2px);}
/* (where it stands: its foot just into the bulb's socket, 23.6% down the plate — and never higher than clears the way
   back with air under it, 68px under the hall's own top (the way back ends 56px under it), which is (the plate's
   height − the hall's) × .36 down the plate. The line's box is the letters' own height, .74 of the type.) */
.fh .fh-title b{position:absolute;left:50%;top:max(var(--top),calc(23.6cqh - var(--tf) * .74));transform:translateX(-50%);display:block;font-weight:900;font-size:var(--tf);line-height:.74;letter-spacing:-.045em;white-space:nowrap;text-transform:uppercase;color:transparent;
  background:radial-gradient(ellipse 64% 140% at 50% 122%,#FFFDF0 0,#F8F2DD 30%,#d0d1bc 60%,#8b9683 100%);-webkit-background-clip:text;background-clip:text;filter:brightness(1) blur(0) drop-shadow(0 0 max(1.5px,.2cqw) rgba(255,74,61,.6)) drop-shadow(0 0 3.4cqw rgba(255,74,61,.34));}
.fh .fh-title::after{content:"";position:absolute;left:calc(var(--bx) - max(.75px,.085cqw));top:10.8%;width:max(1.5px,.17cqw);height:11.5%;background:#0a0705;}
/* THE CAMERA OVER THE DOOR HANGS IN FRONT OF THE NAME TOO (2026-12-03, the owner: "horror is slightly cutting off the
   image of the camera for 'caught on camera'"): the name's first letter stood on the photograph's own security camera —
   the dome over the camera door, 18.7% across the plate and 19.2% down. A second hole in the name's mask, where the
   camera is: the letter passes behind it, as it passes behind the bulb. The hole gives back what the name (4px, 2px)
   and the plate (−7px, −4px) move against the pointer, so it stays on the camera. The bulb's hole is said again as it
   is above; a browser that cannot intersect two masks keeps the first alone. */
.fh .fh-title{--cam:radial-gradient(ellipse 3cqw 3.5cqw at calc(18.7% - var(--fh-px,0) * 11px) calc(19.2% - var(--fh-py,0) * 6px),transparent 0,transparent 70%,#000 100%);--blb:radial-gradient(ellipse 1.5cqw 4.4cqw at var(--bx) calc(25.2% - var(--fh-py,0) * 2px),transparent 0,transparent 88%,#000 100%);}
@supports (mask-composite:intersect){.fh .fh-title{-webkit-mask-image:var(--blb),var(--cam);mask-image:var(--blb),var(--cam);-webkit-mask-composite:source-in;mask-composite:intersect;}}

/* THE FAR DOORWAY (46.3–58.6% across, 37.6–69.8% down — pitch black), and what stands inside it. Its sides are the
   door frame's, cut hard; its FOOT is not an edge at all — in the photograph the floorboards run on into the dark and
   are lost in it, so what stands there is lost in it the same way: the box fades out over its last sixth, and the
   photograph's own planks are what is seen at the threshold. */
.fh .fh-gap{position:absolute;left:46.3%;width:12.3%;top:37.6%;height:32.2%;overflow:hidden;pointer-events:none;-webkit-mask-image:linear-gradient(180deg,#000 80%,rgba(0,0,0,.5) 90%,transparent 99%);mask-image:linear-gradient(180deg,#000 80%,rgba(0,0,0,.5) 90%,transparent 99%);}
.fh .fh-gap::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(0,0,0,.5),transparent 26%,transparent 72%,rgba(0,0,0,.55)),linear-gradient(180deg,rgba(0,0,0,.2),transparent 22%,rgba(0,0,0,.35) 62%,rgba(0,0,0,.7) 86%,transparent 100%);transition:opacity .25s ease;}
.fh .fh-lurk{position:absolute;left:14%;top:10%;width:66%;height:100%;background:radial-gradient(ellipse 30% 8% at 50% 9%,#0b1410 0 98%,transparent 100%),radial-gradient(ellipse 52% 46% at 50% 60%,#080f0c 0 98%,transparent 100%);}
.fh .fh-mon{position:absolute;left:52%;bottom:2.5%;height:93%;aspect-ratio:1 / 2;transform:translateX(calc(-50% + var(--fh-px,0) * 4%));transform-origin:50% 100%;transition:transform .16s cubic-bezier(.3,1.6,.5,1);}
.fh .fh-mon img{position:absolute;left:50%;bottom:0;height:100%;width:auto;max-width:none;transform:translateX(-50%);}
.fh .fh-mon-pic{filter:brightness(.4) saturate(.55) contrast(1.2);transition:filter .16s ease;}
/* (its eyes: the same picture again, only what is BRIGHT of its face let through, with a bloom — whatever it is. They
   are what is seen of it at a glance: two lights in a doorway) */
.fh .fh-mon-glint{filter:brightness(.8) contrast(7) saturate(2.4) blur(.06cqw) drop-shadow(0 0 .7cqw rgba(255,208,120,.95)) drop-shadow(0 0 .2cqw #fff);mix-blend-mode:lighten;-webkit-mask-image:radial-gradient(ellipse 13% 4.6% at 50% 10%,#000 50%,transparent 100%);mask-image:radial-gradient(ellipse 13% 4.6% at 50% 10%,#000 50%,transparent 100%);animation:fhBlinkGlint 6.3s infinite;}
.fh .fh-mon.is-flat{left:50%;bottom:20%;height:78%;aspect-ratio:3 / 4;-webkit-mask-image:radial-gradient(ellipse 60% 52% at 50% 42%,#000 40%,transparent 100%);mask-image:radial-gradient(ellipse 60% 52% at 50% 42%,#000 40%,transparent 100%);}
.fh .fh-mon.is-flat img{left:0;top:0;width:100%;height:100%;object-fit:cover;object-position:50% 14%;transform:none;}
.fh .fh-mon.is-flat .fh-mon-glint{-webkit-mask-image:radial-gradient(ellipse 44% 22% at 50% 38%,#000 40%,transparent 100%);mask-image:radial-gradient(ellipse 44% 22% at 50% 38%,#000 40%,transparent 100%);}
.fh .fh-hall[data-mon=picked] .fh-mon-pic{filter:brightness(.54) saturate(.7) contrast(1.12);}
/* (the cut from one to the next: for a blink nobody is in the doorway at all) */
.fh[data-cut] .fh-mon{opacity:0;}
/* looked at (or its tray open): it LEANS OUT of the dark — nearer, brighter, at once */
.fh .fh-hall[data-hot=mon] .fh-mon,.fh .fh-hall:has(.fh-d-mon.on) .fh-mon{transform:translateX(calc(-50% + var(--fh-px,0) * 4%)) translateY(5%) scale(1.06);}
.fh .fh-hall[data-hot=mon] .fh-mon-pic,.fh .fh-hall:has(.fh-d-mon.on) .fh-mon-pic{filter:brightness(.9) saturate(.9) contrast(1.08);}
.fh .fh-hall[data-hot=mon] .fh-gap::after,.fh .fh-hall:has(.fh-d-mon.on) .fh-gap::after{opacity:.35;}
.fh .fh-eyes{position:absolute;left:50.6%;top:43.6%;display:flex;gap:1cqw;pointer-events:none;translate:calc(var(--fh-px,0) * .5cqw) calc(var(--fh-py,0) * .3cqw);}
.fh .fh-eyes b{display:block;width:.9cqw;height:.9cqw;min-width:4px;min-height:4px;border-radius:50%;background:radial-gradient(circle,#ffe6dc 0 24%,var(--fh-red) 50%);box-shadow:0 0 1.2cqw .3cqw rgba(255,74,61,.75);animation:fhBlink 5.3s infinite;}
/* …and OUT of its doorway, one step closer (the cast's plane): seen only for the blink the light is half gone
   (data-near), and — much bigger, mid-lunge — in the third strobe of the way in */
.fh .fh-near{position:absolute;left:50%;top:0;width:0;height:100%;opacity:0;pointer-events:none;}
.fh[data-near] .fh-near{opacity:1;}
.fh[data-near] .fh-mon,.fh[data-near] .fh-lurk,.fh[data-near] .fh-eyes{opacity:0;}
.fh .fh-near-fig{position:absolute;left:0;bottom:22.5%;height:44%;aspect-ratio:1 / 2;transform:translateX(-50%);transform-origin:50% 100%;}
.fh .fh-near-fig img{position:absolute;left:50%;bottom:0;height:100%;width:auto;max-width:none;transform:translateX(-50%);}
.fh .fh-near-pic{filter:brightness(.5) saturate(.5) contrast(1.25);}
.fh .fh-near-glint{filter:brightness(.9) contrast(7) saturate(2.4) blur(.08cqw) drop-shadow(0 0 .5cqw rgba(255,208,120,.9));mix-blend-mode:lighten;-webkit-mask-image:radial-gradient(ellipse 13% 4.6% at 50% 10%,#000 50%,transparent 100%);mask-image:radial-gradient(ellipse 13% 4.6% at 50% 10%,#000 50%,transparent 100%);}
.fh .fh-near-fig.is-flat{bottom:44%;height:26%;aspect-ratio:3 / 4;-webkit-mask-image:radial-gradient(ellipse 60% 52% at 50% 42%,#000 40%,transparent 100%);mask-image:radial-gradient(ellipse 60% 52% at 50% 42%,#000 40%,transparent 100%);}
.fh .fh-near-fig.is-flat img{left:0;top:0;width:100%;height:100%;object-fit:cover;object-position:50% 14%;transform:none;}
.fh .fh-near-fig.is-flat .fh-near-glint{-webkit-mask-image:radial-gradient(ellipse 44% 22% at 50% 38%,#000 40%,transparent 100%);mask-image:radial-gradient(ellipse 44% 22% at 50% 38%,#000 40%,transparent 100%);}
.fh .fh-it{position:absolute;left:0;bottom:22.5%;height:42%;width:auto;display:block;color:#000;transform:translateX(-50%);transform-origin:50% 100%;}
.fh .fh-it-eye{fill:#ffd9cf;}

/* THE CAST, STANDING ON THE CARPET. Where one stands is two numbers: --fx (percent across the plate) and --fy (where
   their feet are, down it — 1cqh is 1% of the plate). How TALL they are follows from --fy: the floor's lines meet 54%
   down the plate, so somebody whose feet are at --fy is (--fy − 54cqh) × 1.78 tall (the kit's picture; their feet are
   3.5% above its foot) — which keeps them the right size wherever they stand. The button is narrower than the picture
   (the picture hangs over it), so the empty air beside somebody never takes a tap meant for a door. */
.fh .fh-fig{position:absolute;z-index:6;display:block;pointer-events:auto;--hb:calc((var(--fy) - 54cqh) * 1.78);left:calc(var(--fx) * 1%);top:calc(var(--fy) - var(--hb) * .965);height:var(--hb);width:calc(var(--hb) * .21);transform:translateX(-50%);}
/* WHO A TAP BELONGS TO: a picker takes taps on its BODY and on its name pill — never on the air of its picture. (The
   picture is a wide rectangle that hangs over the button: with four standing, the front figure's took five sevenths of
   the taps meant for the one behind it, and the centre of that one's name.) The button itself takes nothing; inside it
   fh-fig-hit — the body: the middle of the button, never narrower than a thumb — and the pill do. A tap on either is
   still the button's own click, and the keyboard reaches the button as it always did. */
.fh button.fh-fig{pointer-events:none;}
.fh button.fh-fig .fh-plate{pointer-events:auto;}
.fh .fh-fig-hit{position:absolute;top:0;bottom:0;left:50%;width:max(56%,44px);translate:-50% 0;pointer-events:auto;}
/* (a TALL hall — a phone — shows the plate from top to foot, 98.1cqh of it: they stand as near as leaves room at
   their feet for their names and, under those, the two doors' words — 114px: a line of two under a title of two, in the
   longest of the five languages. --lx: which side of them the bulb is on.) */
.fh .fh-fig[data-pos=a]{--fx:35.5;--fy:max(75cqh,98.1cqh - 114px);--lx:92%;}
.fh .fh-fig[data-pos=b]{--fx:65;--fy:max(74cqh,97cqh - 114px);--lx:8%;}
.fh .fh-fig[data-pos=c]{z-index:5;--fx:41;--fy:max(71cqh,92cqh - 114px);--lx:86%;}
/* (three of them: the third stands further down the hall, LEFT of the far doorway — never in front of what is in it) */
.fh .fh-cast[data-n="3"] .fh-fig[data-pos=a]{--fx:25.5;}
.fh .fh-cast[data-n="3"] .fh-fig[data-pos=b]{--fx:75;--fy:max(75cqh,98.1cqh - 114px);}
/* (FOUR of them — lib/film-rooms.ts → HALL_PLACES: the fourth stands across from the third, RIGHT of the far doorway,
   as far in as the third; the two at the front stand as wide as they do for three. Nobody is in front of what is in
   the doorway, and the two behind are seen between and beside the two in front.) */
.fh .fh-fig[data-pos=d]{z-index:5;--fx:65;--fy:max(71cqh,92cqh - 114px);--lx:14%;}
.fh .fh-cast[data-n="4"] .fh-fig[data-pos=a]{--fx:24.5;}
.fh .fh-cast[data-n="4"] .fh-fig[data-pos=b]{--fx:77.5;--fy:max(75cqh,98.1cqh - 114px);}
.fh .fh-cast[data-n="4"] .fh-fig[data-pos=c]{--fx:40.5;}
/* (a hall wider than the plate has lost the near end of the carpet: they stand a step further in, right under the bulb
   — and never nearer than leaves their plate whole above the hall's foot: that foot is 64% of the hall's height and 36%
   of the plate's down the plate — the plate's own placing, above — and a plate wants 48px over it) */
@container fhhall (min-aspect-ratio:1600/1986){
  .fh .fh-fig{--foot:calc(var(--fh-hh) * .64 + 36cqh - 48px);}
  .fh .fh-fig[data-pos=a]{--fx:35.5;--fy:min(80.6cqh,var(--foot));}
  .fh .fh-fig[data-pos=b]{--fx:64.5;--fy:min(79.4cqh,var(--foot) - 1.2cqh);}
  .fh .fh-fig[data-pos=c]{--fx:27;--fy:min(76.6cqh,var(--foot) - 4cqh);--lx:90%;}
  .fh .fh-cast[data-n="3"] .fh-fig[data-pos=a]{--fx:38.5;}
  .fh .fh-cast[data-n="3"] .fh-fig[data-pos=b]{--fx:64.5;--fy:min(79.4cqh,var(--foot) - 1.2cqh);}
  /* (the fourth, in a wide hall: right of the one at the front right and a step further in than the third — their
     feet, and the pill under them, come above the front one's shadow; their legs stay left of the shelf's words) */
  .fh .fh-fig[data-pos=d]{--fx:70;--fy:min(74cqh,var(--foot) - 6.6cqh);--lx:10%;}
  /* (the two behind: each one's pill a little to its own side — clear of the feet and the pill of the one in front) */
  .fh .fh-fig[data-pos=c] .fh-plate{translate:-22% 0;}
  .fh .fh-fig[data-pos=d] .fh-plate{translate:24% 0;}
  .fh .fh-cast[data-n="4"] .fh-fig[data-pos=a]{--fx:38.5;}
  .fh .fh-cast[data-n="4"] .fh-fig[data-pos=b]{--fx:64.5;--fy:min(79.4cqh,var(--foot) - 1.2cqh);}
  .fh .fh-cast[data-n="4"] .fh-fig[data-pos=c]{--fx:27;}
}
/* GRADED INTO THE LIGHT: once in the hall's shadow (dark, a touch of green) — and once in the bulb's light (warm),
   let through only on the side the bulb is on, from the head down; that one goes out with the bulb */
.fh .fh-fig-pic,.fh .fh-fig-lit{position:absolute;left:50%;bottom:0;height:100%;width:auto;max-width:none;display:block;transform:translateX(-50%);transform-origin:50% 100%;transition:filter .25s ease,scale .3s cubic-bezier(.2,.8,.2,1);}
.fh .fh-fig-pic{filter:brightness(.44) contrast(1.12) saturate(.62) sepia(.3) hue-rotate(38deg);}
.fh .fh-fig-lit{pointer-events:none;filter:brightness(.94) contrast(1.05) saturate(.84) sepia(.2);opacity:var(--fh-lit);
  /* (…and a little of the carpet's light comes back up onto their shoes: a foot that stays flat grey is a cut-out) */
  -webkit-mask-image:radial-gradient(ellipse 84% 66% at var(--lx,50%) 0,#000 0,rgba(0,0,0,.62) 34%,transparent 80%),radial-gradient(ellipse 70% 7% at 50% 98.5%,rgba(0,0,0,.42),transparent 100%);mask-image:radial-gradient(ellipse 84% 66% at var(--lx,50%) 0,#000 0,rgba(0,0,0,.62) 34%,transparent 80%),radial-gradient(ellipse 70% 7% at 50% 98.5%,rgba(0,0,0,.42),transparent 100%);}
/* (where they touch the carpet: the bulb is right above, so their shadow pools at their feet — a wide soft one, and a
   tight dark one right under the soles: that second one is what stands somebody ON a floor) */
.fh .fh-shadow{position:absolute;z-index:-1;left:50%;bottom:-.2%;width:340%;height:10%;transform:translateX(-50%);border-radius:50%;background:radial-gradient(ellipse 15% 26% at 50% 50%,rgba(0,0,0,.96) 0,rgba(0,0,0,.7) 55%,transparent 100%),radial-gradient(ellipse 50% 50% at 50% 50%,rgba(0,0,0,.86) 0,rgba(0,0,0,.6) 32%,rgba(0,0,0,.22) 62%,transparent 100%);pointer-events:none;}
/* A PLACE WE CAST: somebody is standing there with the light off them — a real figure, all but black, the bulb only
   catching the top of their head and their shoulders — and a +. Nobody you can name yet. (Never an outline: the hall
   is a photograph, and a drawn person in it is the one cartoon left.) */
.fh .fh-fig.is-open .fh-fig-pic{filter:brightness(.085) saturate(.2) contrast(1.15) drop-shadow(0 0 .3cqw rgba(255,214,150,.2));}
.fh .fh-fig.is-open .fh-fig-lit{filter:brightness(.36) contrast(1.3) saturate(.3) sepia(.55);opacity:calc(var(--fh-lit) * .95);-webkit-mask-image:radial-gradient(ellipse 60% 21% at var(--lx,50%) 0,#000 0,rgba(0,0,0,.5) 46%,transparent 100%);mask-image:radial-gradient(ellipse 60% 21% at var(--lx,50%) 0,#000 0,rgba(0,0,0,.5) 46%,transparent 100%);}
.fh .fh-fig-ghost{overflow:visible;filter:none;}
.fh .fh-fig.is-open .fh-fig-ghost{filter:brightness(.55) drop-shadow(0 0 .3cqw rgba(255,214,150,.2));}
.fh .fh-fig.is-open .fh-shadow{opacity:.8;}
.fh .fh-fig-plus{position:absolute;left:50%;top:27%;width:clamp(28px,3.9cqw,38px);height:clamp(28px,3.9cqw,38px);margin-left:calc(clamp(28px,3.9cqw,38px) / -2);border-radius:50%;display:grid;place-items:center;color:#f1dba0;background:rgba(8,7,4,.78);box-shadow:inset 0 0 0 1.5px rgba(214,178,98,.75),0 0 18px rgba(243,217,140,.2);animation:fhPulse 2.8s ease-in-out infinite;}
.fh .fh-fig-plus .fh-ico{width:44%;height:44%;}
/* A SILHOUETTE (2026-12-01 — the owner: "two as the default with two shadow silhouettes that can be selected also"): a
   place that can be added to. Somebody real is standing there — a cast figure's own cut-out — with no light on them at
   all: black, and only a faint rim of the hall's light round their outline, which goes out with the bulb. No face, no
   name: the same pill of glass at their feet says "Add someone". Looked at, the rim warms. */
.fh .fh-fig.is-shade .fh-fig-pic{filter:brightness(.035) saturate(0) contrast(1.2) drop-shadow(0 0 .22cqw rgb(255 222 170 / calc(.5 * var(--fh-lit)))) drop-shadow(0 -.1cqw .5cqw rgb(255 214 150 / calc(.26 * var(--fh-lit))));}
.fh .fh-fig.is-shade .fh-fig-lit{display:none;}
.fh .fh-fig.is-shade .fh-fig-ghost{filter:brightness(.3) drop-shadow(0 0 .3cqw rgba(255,214,150,.2));}
.fh .fh-fig.is-shade .fh-shadow{opacity:.75;}
.fh .fh-fig.is-shade::after{background:radial-gradient(ellipse 50% 50% at 50% 50%,rgba(255,236,196,.04) 0,rgba(255,236,196,.03) 48%,rgba(255,236,196,.16) 84%,rgba(255,236,196,.06) 94%,transparent 100%);}
.fh .fh-fig.is-shade .fh-plate{gap:.45em;padding-inline:.8em 1em;color:rgba(244,241,230,.92);letter-spacing:.02em;text-transform:none;font-weight:600;}
.fh .fh-fig.is-shade .fh-plate .fh-ico{color:var(--fh-gold);}
@media(hover:hover){.fh button.fh-fig.is-shade:hover .fh-fig-pic{filter:brightness(.07) saturate(0) contrast(1.2) drop-shadow(0 0 .3cqw rgb(255 226 176 / calc(.85 * var(--fh-lit)))) drop-shadow(0 -.1cqw .6cqw rgb(255 214 150 / calc(.4 * var(--fh-lit))));scale:1.02;}}
.fh button.fh-fig.is-shade:focus-visible .fh-fig-pic{filter:brightness(.07) saturate(0) contrast(1.2) drop-shadow(0 0 .3cqw rgb(255 226 176 / calc(.85 * var(--fh-lit)))) drop-shadow(0 -.1cqw .6cqw rgb(255 214 150 / calc(.4 * var(--fh-lit))));}
/* ONE OF OURS, CHANGING (the cast revolves until the customer picks): the one who stood there fades out as the next
   fades in, in the bulb's dip — a cross-fade and nothing else: no slide, no spin. Their name comes up with them. */
.fh .fh-fig-swap{position:absolute;inset:0;display:block;}
.fh .fh-fig-swap.is-in{animation:fhSwapIn .56s ease both;}
.fh .fh-fig-swap.is-out{animation:fhSwapOut .44s ease both;pointer-events:none;}
.fh .fh-plate-in{animation:fhSwapIn .5s ease both;}
@keyframes fhSwapIn{from{opacity:0;}to{opacity:1;}}
@keyframes fhSwapOut{from{opacity:1;}to{opacity:0;}}
.fh.is-still .fh-fig-swap,.fh.is-still .fh-plate-in,.fh.is-arriving .fh-plate-in{animation:none;}
@media(prefers-reduced-motion:reduce){.fh .fh-fig-swap,.fh .fh-plate-in{animation:none;}}
/* (no kit — a member's own avatar, a cartoon: their PORTRAIT is the head and shoulders of the figure, graded into the
   hall as the kit figures are and melting into the hall's own shadow of a body under it. Not a badge: no ring, no
   circle — somebody standing in a dark hall with the bulb on their face.) */
.fh .fh-fig-flat{position:absolute;inset:0;display:block;}
.fh .fh-fig-flat .fh-fig-ghost{filter:brightness(.42) saturate(.7);}
.fh .fh-fig-flat .fh-fig-body{filter:brightness(.13) saturate(.3) contrast(1.1);}
/* (the portrait is sized so its FACE is the size a face is on a figure this tall — an eighth of them — and only the
   face and hair of it are let through, soft at the edge: whatever is behind them in their picture is not the hall's) */
.fh .fh-fig-flat .fh-fig-face{position:absolute;left:50%;top:-1.6%;width:98%;height:auto;margin-left:-49%;aspect-ratio:7 / 9;object-fit:cover;object-position:50% 12%;filter:brightness(calc(.3 + .42 * var(--fh-lit))) contrast(1.12) saturate(.62) sepia(.3) hue-rotate(20deg);
  -webkit-mask-image:radial-gradient(ellipse 34% 40% at 50% 37%,#000 50%,transparent 100%);mask-image:radial-gradient(ellipse 34% 40% at 50% 37%,#000 50%,transparent 100%);transition:scale .3s cubic-bezier(.2,.8,.2,1),filter .25s ease;}
/* AT THEIR FEET. (The owner, of the engraved brass plates let into the floor: "the character name tags look boof".)
   Two light things, nothing heavy:
   A MARK OF LIGHT on the carpet where they stand — a soft ellipse of it, as a stage mark is, seen as the floor is seen
   (it is as wide as they are tall × .3, and never deeper than 30px: the pill under it stays whole above the hall's
   foot, 48px under their feet at the least). It is over their shadow and under their shoes, and it goes out with the
   bulb. IT IS LIGHT, NOT A LINE: their shadow is all but black right under them, so a fill of light there shows
   nothing and what was seen was its 1px outline — a hoop drawn on a photograph. So the light is where the shadow lets
   the carpet through: a soft band just inside the mark's edge, fading both ways, and the outline is next to nothing
   until they are looked at.
   Under it, THEIR NAME — small bold cream capitals, widely spaced, and the little swap mark — on a slim pill of DARK
   GLASS: see-through black, a 1px hairline, what is behind it blurred, fully round. (Cream on that glass is better than
   4.5 to 1 over the brightest carpet in the photograph.) A place we cast has the same pill, saying so in a sentence.
   Looked at, or with the keyboard on it, or with its tray open: the ring brightens and the hairline turns gold. */
.fh .fh-fig::after{content:"";position:absolute;z-index:-1;left:50%;top:96.5%;width:150%;height:min(6.6%,30px);translate:-50% -50%;border-radius:50%;pointer-events:none;opacity:var(--fh-lit);
  background:radial-gradient(ellipse 50% 50% at 50% 50%,rgba(255,236,196,.1) 0,rgba(255,236,196,.07) 48%,rgba(255,236,196,.34) 84%,rgba(255,236,196,.14) 94%,transparent 100%);box-shadow:inset 0 0 0 1px rgba(255,238,204,.1),0 0 1.4cqw rgba(255,226,170,.12);transition:box-shadow .25s ease,background .25s ease;}
.fh .fh-plate{position:absolute;z-index:2;left:50%;top:calc(96.5% + min(3.3%,15px) + 3px);transform:translateX(-50%);display:inline-flex;align-items:center;gap:.6em;max-width:31cqw;height:22px;padding:0 .9em 0 1.1em;border-radius:99px;white-space:nowrap;
  font-size:clamp(11px,1.3cqw,12.5px);font-weight:700;letter-spacing:.2em;line-height:1;text-transform:uppercase;color:#F4F1E6;
  background:rgba(4,8,6,.66);box-shadow:inset 0 0 0 1px rgba(244,241,230,.2),0 .5cqw 1.2cqw -.3cqw rgba(0,0,0,.7);-webkit-backdrop-filter:blur(10px) saturate(1.15);backdrop-filter:blur(10px) saturate(1.15);transition:box-shadow .2s ease,background .2s ease;}
/* (the glass catches a little of the bulb along its top edge — gone when the bulb is) */
.fh .fh-plate::before{content:"";position:absolute;inset:0;border-radius:inherit;background:linear-gradient(180deg,rgba(255,244,214,.13),transparent 58%);opacity:var(--fh-lit);pointer-events:none;}
/* (to a finger the pill is 44px tall — the tap reaches out of it, unseen; it is their own button's) */
.fh .fh-plate::after{content:"";position:absolute;inset:-11px -6px;}
.fh .fh-plate b{position:relative;font-weight:inherit;overflow:hidden;text-overflow:ellipsis;}
.fh .fh-plate .fh-ico{position:relative;width:.92em;height:.92em;color:rgba(244,241,230,.62);transition:color .2s ease;}
.fh .fh-fig.is-open .fh-plate{padding-inline:1em;color:rgba(244,241,230,.9);letter-spacing:.02em;text-transform:none;font-weight:600;}
.fh .fh-fig.is-open::after{background:radial-gradient(ellipse 50% 50% at 50% 50%,rgba(255,236,196,.04) 0,rgba(255,236,196,.03) 48%,rgba(255,236,196,.16) 84%,rgba(255,236,196,.06) 94%,transparent 100%);}
/* (a narrow hall — a small phone: two pills side by side never touch, however long the names) */
@container fhhall (max-width:420px){
  .fh .fh-plate{max-width:30cqw;letter-spacing:.14em;padding-inline:1em .85em;}
  .fh .fh-fig.is-open .fh-plate{padding-inline:.8em;letter-spacing:0;}
  /* (the two at the front: each pill a little to its own side of their feet) */
  .fh .fh-fig[data-pos=a] .fh-plate{translate:-8% 0;}
  .fh .fh-fig[data-pos=b] .fh-plate{translate:8% 0;}
  /* (three of them: the one on the right stands nearer the hall's side — a long name's pill comes back in from it,
     never cut by the screen's edge) */
  .fh .fh-cast[data-n="3"] .fh-fig[data-pos=b] .fh-plate{translate:-6% 0;}
  /* (a silhouette's pill is a sentence, not a name: slimmer here, and clear of the shoe of the one in front of it) */
  .fh .fh-fig.is-shade .fh-plate{gap:.35em;padding-inline:.6em .75em;}
  .fh .fh-cast[data-n="3"] .fh-fig.is-shade[data-pos=c] .fh-plate{translate:7% 0;}
  /* (four of them: the two at the front stand at the hall's sides — each one's pill comes back in from the screen's
     edge; the two silhouettes' pills sit side by side between the front two's shoes) */
  .fh .fh-cast[data-n="4"] .fh-fig[data-pos=a] .fh-plate{translate:4% 0;}
  .fh .fh-cast[data-n="4"] .fh-fig[data-pos=b] .fh-plate{translate:-20% 0;}
  .fh .fh-cast[data-n="4"] .fh-fig.is-shade .fh-plate{max-width:28.2cqw;}
  .fh .fh-cast[data-n="4"] .fh-fig.is-shade[data-pos=c] .fh-plate{translate:1% 0;}
  .fh .fh-cast[data-n="4"] .fh-fig.is-shade[data-pos=d] .fh-plate{translate:-13% 0;}
}
/* (…and in a narrow hall that is a SHORT one too, the third stands barely a pill's height further in than the first:
   their two pills met corner to corner. The third's steps aside, toward the doorway.) */
@container fhhall (max-width:420px) and (max-height:540px){
  .fh .fh-cast[data-n="3"] .fh-fig[data-pos=c] .fh-plate{translate:22% 0;}
}
/* (…a silhouette's pill is longer than a name: there it steps further aside, and up a hair; with four there is no
   room between the front two's shoes for two sentences — each silhouette's pill is its + alone, under its own feet:
   the button still says "Add someone" to a screen reader, and the tap is the same 44px) */
@container fhhall (max-width:420px) and (max-height:540px){
  .fh .fh-cast[data-n="3"] .fh-fig.is-shade[data-pos=c] .fh-plate{translate:30% -3px;}
  .fh .fh-cast[data-n="4"] .fh-fig.is-shade .fh-plate{padding-inline:.6em;}
  .fh .fh-cast[data-n="4"] .fh-fig.is-shade .fh-plate b{display:none;}
  .fh .fh-cast[data-n="4"] .fh-fig.is-shade[data-pos=c] .fh-plate,.fh .fh-cast[data-n="4"] .fh-fig.is-shade[data-pos=d] .fh-plate{translate:0 -3px;}
}
.fh .fh-fig.on::after,.fh button.fh-fig:focus-visible::after{background:radial-gradient(ellipse 50% 50% at 50% 50%,rgba(255,236,196,.16) 0,rgba(255,236,196,.12) 48%,rgba(255,236,196,.5) 84%,rgba(255,236,196,.2) 94%,transparent 100%);box-shadow:inset 0 0 0 1px rgba(255,240,208,.95),inset 0 0 1cqw rgba(255,226,170,.4),0 0 2cqw rgba(255,226,170,.36);}
.fh .fh-fig.on .fh-plate,.fh button.fh-fig:focus-visible .fh-plate{background:rgba(4,8,6,.76);box-shadow:inset 0 0 0 1px var(--fh-gold),0 .5cqw 1.2cqw -.3cqw rgba(0,0,0,.7),0 0 1.6cqw rgba(243,217,140,.22);}
.fh .fh-fig.on .fh-plate .fh-ico,.fh button.fh-fig:focus-visible .fh-plate .fh-ico{color:var(--fh-gold);}
@media(hover:hover){
  .fh button.fh-fig:hover .fh-fig-pic{filter:brightness(.7) contrast(1.08) saturate(.78) sepia(.18) hue-rotate(14deg);scale:1.02;}
  .fh button.fh-fig:hover .fh-fig-lit{scale:1.02;}
  .fh button.fh-fig:hover .fh-fig-flat .fh-fig-face{filter:brightness(.98) contrast(1.06) saturate(.8) sepia(.16);scale:1.04;}
  .fh button.fh-fig.is-flat:hover .fh-fig-body{filter:brightness(.22) saturate(.3) contrast(1.1);scale:1;}
  /* (a place we cast, looked at: whoever is standing there turns to you — and is still nobody: a little less dark) */
  .fh button.fh-fig.is-open:hover .fh-fig-pic{filter:brightness(.16) saturate(.2) contrast(1.15) drop-shadow(0 0 .4cqw rgba(255,214,150,.34));}
  .fh button.fh-fig:hover::after{background:radial-gradient(ellipse 50% 50% at 50% 50%,rgba(255,236,196,.16) 0,rgba(255,236,196,.12) 48%,rgba(255,236,196,.5) 84%,rgba(255,236,196,.2) 94%,transparent 100%);box-shadow:inset 0 0 0 1px rgba(255,240,208,.95),inset 0 0 1cqw rgba(255,226,170,.4),0 0 2cqw rgba(255,226,170,.36);}
  .fh button.fh-fig:hover .fh-plate{background:rgba(4,8,6,.76);box-shadow:inset 0 0 0 1px var(--fh-gold),0 .5cqw 1.2cqw -.3cqw rgba(0,0,0,.7),0 0 1.6cqw rgba(243,217,140,.22);}
  .fh button.fh-fig:hover .fh-plate .fh-ico{color:var(--fh-gold);}
}

/* flat light and weather over the whole hall */
.fh .fh-fx{pointer-events:none;}
.fh .fh-vig{background:radial-gradient(ellipse 88% 80% at 50% 46%,transparent 56%,rgba(2,5,4,.6) 100%),linear-gradient(to bottom,rgba(2,5,4,.6),transparent 11%);}
@media(min-width:1024px){.fh .fh-vig{background:radial-gradient(ellipse 88% 80% at 50% 46%,transparent 56%,rgba(2,5,4,.6) 100%),linear-gradient(to bottom,rgba(2,5,4,.6),transparent 11%),linear-gradient(to left,rgba(2,5,4,.55),transparent 7%);}}
.fh .fh-black{background:#010302;opacity:calc((1 - var(--fh-lit)) * .9);}
.fh .fh-flash{background:#f2f5ff;opacity:0;}
.fh .fh-grain{inset:-60px;background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .55 0'/></filter><rect width='100%25' height='100%25' filter='url(%23n)'/></svg>");opacity:.1;animation:fhGrain .9s steps(6) infinite;}
.fh .fh-back{position:absolute;z-index:9;left:14px;top:12px;display:inline-flex;align-items:center;gap:5px;height:44px;padding:0 15px 0 12px;border-radius:99px;font-size:13px;font-weight:600;color:var(--fh-cream);background:rgba(4,10,7,.55);box-shadow:inset 0 0 0 1px var(--fh-line);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);white-space:nowrap;}
.fh .fh-back span{font-size:17px;line-height:1;margin-top:-2px;}
[dir="rtl"] .fh .fh-back span,[dir="rtl"] .fh .fh-backroom span,[dir="rtl"] .fh .fh-more span{display:inline-block;transform:scaleX(-1);}
@media(hover:hover){.fh .fh-back:hover{background:rgba(244,241,230,.1);}}

/* THE DOORS ARE THE WINGS: the whole door is the button — and what it is is said by a HOTSPOT on it, not by a sign.
   (The owner, of the three dark plaques with brass letters: "the text boxes look out of place".) NO BOX: a small
   marker ON the thing itself (a 10px cream dot, a soft ring opening out of it and fading; RED on the camera's door), a
   1px hairline, and the words straight on the photograph — the title in bold cream capitals, widely spaced, the one
   line under it in regular weight (Inter: the app's own text face, the one it has a regular of). Behind the words
   only, a soft dark blur that has no edge, and a tight dark shadow on every letter: cream on it is better than 4.5 to
   1 anywhere in the photograph. No border, no panel, no rectangle.
   (the left door 9–23% across; the far doorway and the wall over it; the shelf and its cupboard 74–92%) */
.fh .fh-door{position:absolute;z-index:5;display:block;}
.fh .fh-d-ff{left:8.6%;top:21%;width:14.4%;height:69.5%;}
.fh .fh-d-mon{left:41%;top:28.4%;width:18.4%;height:42%;}
.fh .fh-d-films{left:73.6%;top:19.5%;width:18.4%;height:70%;}
/* (THE HOTSPOT, top to foot: the marker, the hairline — --lead long — then the words. --dot is the marker's colour,
   as three numbers, so its glow and its ring can be let through.) */
.fh .fh-sign{position:absolute;isolation:isolate;display:flex;flex-direction:column;align-items:center;--sw:clamp(128px,19cqw,208px);width:var(--sw);text-align:center;font-size:clamp(11px,1.28cqw,12.5px);line-height:1.25;color:var(--fh-cream);--dot:244,241,230;--lead:18px;transition:color .2s ease;}
/* (the blur behind the words — under the marker and its hairline, never behind them) */
.fh .fh-sign::before{content:"";position:absolute;z-index:-1;inset:calc(var(--lead) + 15px) -10px -6px;border-radius:16px;background:rgba(2,5,4,.6);filter:blur(11px);pointer-events:none;}
.fh .fh-dot{position:relative;flex:none;display:block;width:10px;height:10px;margin:0 0 calc(var(--lead) + 11px);border-radius:50%;background:rgb(var(--dot));box-shadow:0 0 0 1px rgba(0,0,0,.4),0 0 10px 1px rgba(var(--dot),.6);transition:background .2s ease,box-shadow .2s ease,opacity .15s ease;}
.fh .fh-dot::before{content:"";position:absolute;left:50%;top:calc(100% + 5px);width:1px;height:var(--lead);margin-left:-.5px;background:linear-gradient(180deg,rgba(var(--dot),.9),rgba(244,241,230,.42));box-shadow:0 0 3px rgba(0,0,0,.7);}
/* (its ring: out of the dot and gone, over and over. Where nothing moves it is a still ring, and fainter.) */
.fh .fh-dot::after{content:"";position:absolute;inset:0;border-radius:50%;box-shadow:0 0 0 1px rgba(var(--dot),.85),0 0 6px 1px rgba(var(--dot),.4);scale:1.8;opacity:.32;animation:fhHot 2.4s cubic-bezier(.2,.6,.3,1) infinite;}
/* (widely spaced capitals carry their spacing after the last letter too: where they are centred they are given as much
   before the first, so they are centred on the marker to the pixel) */
.fh .fh-sign-t,.fh .fh-whisper{position:relative;display:block;max-width:100%;padding-inline-start:.16em;font-weight:700;letter-spacing:.16em;text-transform:uppercase;text-wrap:balance;text-shadow:0 1px 2px rgba(0,0,0,.95),0 0 9px rgba(0,0,0,.8);}
.fh .fh-whisper{animation:fhWhisper .5s steps(4) both;}
/* (its box is a little larger than its lines, and pulled back by as much: the letters' shadow is not cut off square) */
.fh .fh-sign small{position:relative;max-width:calc(100% + 12px);margin:calc(.34em - 4px) -6px -5px;padding:4px 6px 5px;font-family:Inter,system-ui,sans-serif;font-size:max(.95em,11px);font-weight:400;letter-spacing:.005em;line-height:1.35;color:rgba(244,241,230,.88);text-transform:none;text-shadow:0 1px 2px rgba(0,0,0,.95),0 0 5px rgba(0,0,0,.85);transition:color .2s ease;
  /* (…and that little more of box under its last line fades out: where the line is cut at two, the tops of the third
     — an umlaut's dots, the heads of its capitals — showed in it, a row of specks under the words) */
  -webkit-mask-image:linear-gradient(180deg,#000 calc(100% - 5px),transparent calc(100% - 4px));mask-image:linear-gradient(180deg,#000 calc(100% - 5px),transparent calc(100% - 4px));
  /* (never more than two lines, in any language: what stands above a sign is placed by its height) */
  display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;}
/* (a tall hall — a phone — has lost most of both doors off its sides: their two hotspots stand side by side along the
   FOOT OF THE HALL, under the cast's feet, each on its door's side — in the same dress: the marker, and its words
   beside it. No hairline there: the door it would lead to is off the screen. They are placed by the hall's own edges,
   12px in, and start 68px above its foot (a title of two lines over a line of two — the longest of the five languages
   — is 61px) — --fh-hw is the hall's width, handed down as a length; the hall's foot is 98.1cqh down the plate. Each
   is 50px tall at least: 44px and more to a finger.) */
.fh .fh-d-ff .fh-sign,.fh .fh-d-films .fh-sign{display:grid;grid-template-columns:10px minmax(0,1fr);column-gap:9px;align-content:start;justify-items:start;min-height:50px;text-align:start;--sw:calc((var(--fh-hw) - 36px) / 2);--lead:0px;}
.fh .fh-d-ff .fh-sign>*,.fh .fh-d-films .fh-sign>*{grid-column:2;}
.fh .fh-d-ff .fh-sign-t,.fh .fh-d-films .fh-sign-t{padding-inline-start:0;}
.fh .fh-d-ff .fh-dot,.fh .fh-d-films .fh-dot{grid-column:1;grid-row:1;margin:.17em 0 0;}
.fh .fh-d-ff .fh-dot::before,.fh .fh-d-films .fh-dot::before{display:none;}
.fh .fh-d-ff .fh-sign::before,.fh .fh-d-films .fh-sign::before{inset:-6px -8px -4px;}
.fh .fh-d-ff .fh-sign{--dot:255,74,61;left:calc((100cqw - var(--fh-hw)) / 2 + 12px - 8.6cqw);top:calc(100% + 7.6cqh - 68px);}
.fh .fh-d-films .fh-sign{left:calc(6px - 23.6cqw);top:calc(100% + 8.6cqh - 68px);}
/* (the far doorway's: its marker in the doorway's own dark, over the head of what stands there — 52.4% across the
   plate, 39.6% down; its words ABOVE it, on the wall between the bulb and the doorway. A tall hall has little wall
   there — the bulb hangs low in it, 28.3% down: the hairline is whatever is left once the words clear the bulb, 16px
   at most, and on the smallest phone next to nothing.) */
.fh .fh-d-mon .fh-sign{left:62%;bottom:calc(73.3% - 5px);translate:-50% 0;width:max-content;max-width:clamp(188px,23cqw,236px);--lead:clamp(2px,11.3cqh - 56px,16px);}
.fh .fh-d-mon .fh-sign::before{inset:-6px -10px calc(var(--lead) + 15px);}
.fh .fh-d-mon .fh-dot{order:3;margin:calc(var(--lead) + 16px) 0 0;}
.fh .fh-d-mon .fh-dot::before{top:auto;bottom:calc(100% + 5px);background:linear-gradient(0deg,rgba(var(--dot),.9),rgba(244,241,230,.42));}
/* (LOOKED AT, or its tray open, the thing LEANS OUT — a fifth bigger, from its feet — and its face comes up to where
   that marker is: a dot between its eyes. Moving the marker up onto the door frame does not clear it either: leaning
   out, the thing fills the doorway to its top, so a marker on the frame sits on its brow, and higher than that the
   words run into the bulb. So the marker BOWS OUT while the thing is out — it and its hairline, in every hall: the
   thing stepping forward is the answer, and the words still brighten, or turn gold.) */
.fh .fh-hall[data-hot=mon] .fh-d-mon:not(:disabled) .fh-dot,.fh .fh-hall:has(.fh-d-mon.on) .fh-d-mon .fh-dot{opacity:0;}
/* (a phone that is not a tall one, with the app's round helper button over the hall's own corner: the two hotspots
   share what is left beside it — 58 to 42, their capitals a little closer: on the narrowest phone, 360, that is the
   camera's title on ONE line and the shelf's on two, "YOUR HORROR / FILMS"; at 60 to 40 the shelf's broke into three) */
@media(max-width:760px) and (max-height:700px){
  .wb:has(.mm-fab) .fh .fh-d-ff .fh-sign{--sw:calc((var(--fh-hw) - 100px) * .58);}
  .wb:has(.mm-fab) .fh .fh-d-films .fh-sign{--sw:calc((var(--fh-hw) - 100px) * .42);left:calc((100cqw - var(--fh-hw)) / 2 + 24px + (var(--fh-hw) - 100px) * .58 - 73.6cqw);}
  .wb:has(.mm-fab) .fh .fh-d-ff .fh-sign-t,.wb:has(.mm-fab) .fh .fh-d-films .fh-sign-t{letter-spacing:.07em;}
}
/* A HALL WIDER THAN THE PLATE HAS BOTH DOORS WHOLE, and there each hotspot is ON its thing: the camera door's marker
   at the head of the door (13.8% across the plate, 30% down), the shelf's on its lowest row of tapes (84.5% across,
   62% down). From each a hairline runs DOWN to its words, which stand on the plain of the door and of the cupboard —
   no wider than what they name, and over the heads of the cast wherever two or three of them stand. */
@container fhhall (min-aspect-ratio:1600/1986){
  .fh .fh-d-ff .fh-sign,.fh .fh-d-films .fh-sign{display:flex;min-height:0;text-align:center;--sw:clamp(160px,19cqw,208px);--lead:18px;translate:-50% 0;}
  .fh .fh-d-ff .fh-dot,.fh .fh-d-films .fh-dot{margin:0 0 calc(var(--lead) + 11px);}
  .fh .fh-d-ff .fh-dot::before,.fh .fh-d-films .fh-dot::before{display:block;}
  .fh .fh-d-ff .fh-sign::before,.fh .fh-d-films .fh-sign::before{inset:calc(var(--lead) + 15px) -10px -6px;}
  /* (…and never nearer than 6px to the hall's own side, however narrow the hall: the hall's sides are (the plate's
     width ∓ the hall's) / 2 across the plate) */
  /* (THE TWO SIDE DOORS END AT THE HALL'S FOOT here. The door and the cupboard run on down the plate past it — a wide
     hall has lost the near end of the floor — and a button that runs past the foot of the hall runs past the foot of
     the screen: the keyboard coming onto it scrolled the page to show the rest of it. The hall's foot is 64% of the
     hall's height and 36% of the plate's down the plate, as for the cast; the doors start 21% and 19.5% down; 6px are
     kept for what the plate moves against the pointer. Their markers are placed in the plate's own measure, not in
     percent of the door, so they stay where they were: 30% and 62% down the plate.) */
  .fh .fh-d-ff{height:min(69.5%,calc(var(--fh-hh) * .64 + 15cqh - 6px));}
  .fh .fh-d-films{height:min(70%,calc(var(--fh-hh) * .64 + 16.5cqh - 6px));}
  .fh .fh-d-ff .fh-sign{left:max(36.1%,calc((100cqw - var(--fh-hw)) / 2 - 8.6cqw + 16px + var(--sw) / 2));top:calc(8.97cqh - 5px);}
  .fh .fh-d-films .fh-sign{left:min(59.2%,calc((100cqw + var(--fh-hw)) / 2 - 73.6cqw - 16px - var(--sw) / 2));top:calc(42.49cqh - 5px);}
  /* (2026-12-03, the owner: "Caught on Camera gets cut off on hover" — the words kept 6px from the hall's side, and the
     plate moves 7px against the pointer: 16px now. "The red dot for the interactive hover also needs to be up by the
     camera": the camera door's MARKER sits on the camera itself — the dome over the door, 18.9% across the plate and
     19.2% down — and its hairline runs down from there to the words, which stay on the door where they were. The
     hairline is a finger wide to the pointer, so the way from the camera to the words lights the door too.) */
  .fh .fh-d-ff .fh-dot{translate:calc(10.3cqw - max(5.2cqw,calc((100cqw - var(--fh-hw)) / 2 - 8.6cqw + 16px + var(--sw) / 2))) -10.8cqh;}
  .fh .fh-d-ff .fh-dot::before{height:calc(var(--lead) + 10.8cqh);width:21px;margin-left:-10.5px;border-inline:10px solid transparent;box-sizing:border-box;background-clip:padding-box;box-shadow:none;}
  .fh .fh-d-ff .fh-sign-t,.fh .fh-d-films .fh-sign-t{padding-inline-start:.16em;}
  .fh .fh-d-ff .fh-sign small{-webkit-line-clamp:3;}
  .fh .fh-d-mon .fh-sign{bottom:calc(75.7% - 5px);--lead:18px;}
  /* LOOKED AT (or its wing open): a small video card folds out under the words — the camera door's is the security
     monitor, the house camera's own picture, recording; the shelf's is the newest film, playing */
  .fh .fh-hall[data-hot=ff] .fh-d-ff .fh-fold,.fh[data-wing=ff] .fh-d-ff .fh-fold{grid-template-rows:1fr;opacity:1;margin-top:.75em;}
  .fh .fh-hall[data-hot=films] .fh-d-films .fh-fold,.fh[data-wing=films] .fh-d-films .fh-fold{grid-template-rows:1fr;opacity:1;margin-top:.75em;}
}
/* (a tray is up from the hall's floor: the two side signs are behind it, or under it — they wait until it is put away) */
.fh.has-drawer .fh-d-ff .fh-sign,.fh.has-drawer .fh-d-films .fh-sign{opacity:0;pointer-events:none;}
/* THE VIDEO CARD a hotspot folds out: a clean rounded picture with a hairline round it — nothing of a plaque */
.fh .fh-fold{position:relative;display:grid;grid-template-rows:0fr;width:100%;opacity:0;transition:grid-template-rows .26s cubic-bezier(.2,.8,.2,1),opacity .2s ease,margin .26s ease;}
.fh .fh-screen{position:relative;display:block;min-height:0;overflow:hidden;border-radius:10px;background:#000;box-shadow:0 12px 26px -8px rgba(0,0,0,.85);}
.fh .fh-screen::before{content:"";display:block;padding-top:56.25%;}
.fh .fh-screen>img,.fh .fh-screen>video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;}
.fh .fh-screen::after{content:"";position:absolute;z-index:3;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 1px rgba(244,241,230,.28);pointer-events:none;}
.fh .fh-cctv>img,.fh .fh-cctv>video{filter:saturate(.45) contrast(1.18) brightness(1.06);}
.fh .fh-cctv::after{background:repeating-linear-gradient(0deg,rgba(0,0,0,.16) 0 1px,transparent 1px 3px);}
.fh .fh-screen .fh-scan{opacity:1;animation:fhScan 2.4s linear infinite;}
.fh .fh-screen .fh-live{display:inline-flex;left:6px;top:6px;font-size:8.5px;padding:3px 7px 3px 6px;gap:4px;border-radius:99px;}
.fh .fh-screen .fh-live .fh-rec{width:5px;height:5px;}
/* LOOKED AT (the pointer on its door, or the keyboard): the ring quickens, the marker glows, the words brighten */
.fh .fh-hall[data-hot=ff] .fh-d-ff .fh-sign,.fh .fh-hall[data-hot=films] .fh-d-films .fh-sign,.fh .fh-hall[data-hot=mon] .fh-d-mon:not(:disabled) .fh-sign{color:#fff;}
.fh .fh-hall[data-hot=ff] .fh-d-ff .fh-sign small,.fh .fh-hall[data-hot=films] .fh-d-films .fh-sign small,.fh .fh-hall[data-hot=mon] .fh-d-mon:not(:disabled) .fh-sign small{color:#fff;}
.fh .fh-hall[data-hot=ff] .fh-d-ff .fh-dot,.fh .fh-hall[data-hot=films] .fh-d-films .fh-dot,.fh .fh-hall[data-hot=mon] .fh-d-mon:not(:disabled) .fh-dot{box-shadow:0 0 0 1px rgba(0,0,0,.4),0 0 14px 3px rgba(var(--dot),.85);}
.fh .fh-hall[data-hot=ff] .fh-d-ff .fh-dot::after,.fh .fh-hall[data-hot=films] .fh-d-films .fh-dot::after,.fh .fh-hall[data-hot=mon] .fh-d-mon:not(:disabled) .fh-dot::after{animation-duration:1s;}
/* THE KEYBOARD ON A DOOR: no gold rectangle round the door's box — it was the one box left on the photograph, and it
   cut through the door's own words, which are wider than the door. The hotspot itself says it: a gold ring round the
   marker, and the title in gold, underlined. */
.fh .fh-door:focus-visible{outline:none;}
.fh .fh-door:focus-visible .fh-dot{box-shadow:0 0 0 2px var(--fh-night),0 0 0 4px var(--fh-gold),0 0 14px 3px rgba(var(--dot),.85);}
.fh .fh-door:focus-visible .fh-sign-t,.fh .fh-door:focus-visible .fh-whisper{color:var(--fh-gold);text-decoration:underline;text-underline-offset:.35em;text-decoration-thickness:1px;}
/* ITS WING IS OPEN (or the monster's tray): the marker and its title are gold, and the ring holds still round it */
.fh .fh-door.on .fh-sign{--dot:243,217,140;color:var(--fh-gold);}
.fh .fh-door.on .fh-dot::after{animation:none;scale:1.8;opacity:.75;}
/* (nothing to pick a monster into yet: its marker does not call) */
.fh .fh-d-mon:disabled .fh-dot::after{animation:none;opacity:0;}
.fh .fh-rec{display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--fh-red);box-shadow:0 0 8px 1px rgba(255,74,61,.8);animation:fhLed 1.7s steps(1) infinite;flex:none;}
.fh .fh-two{display:inline-flex;gap:3px;flex:none;}
.fh .fh-two b{width:6px;height:6px;border-radius:50%;background:var(--fh-red);box-shadow:0 0 6px rgba(255,74,61,.9);animation:fhBlink 5.3s infinite;}
.fh .fh-tp{display:inline-block;width:13px;height:9px;border-radius:2px;box-shadow:inset 0 0 0 1.5px currentColor;position:relative;flex:none;}
.fh .fh-tp::after{content:"";position:absolute;left:3px;right:3px;top:3px;height:3px;border-radius:2px;background:currentColor;}
.fh .fh-shape-ico{display:block;flex:none;border:1.6px solid currentColor;border-radius:2.5px;opacity:.9;}
.fh .fh-shape-ico.s16x9{width:16px;height:9px;}.fh .fh-shape-ico.s9x16{width:9px;height:15px;}.fh .fh-shape-ico.s1x1{width:11px;height:11px;}

/* the cast tray, risen from the hall's floor (the room's own tray, fr-, in a box of the hall's) */
.fh .fh-tray{max-width:none;margin:0;animation:none;background:none;}
.fh .fh-tray .fr-tray{margin-top:0;max-width:none;}
.fh .fh-drawer{position:absolute;z-index:8;left:12px;right:12px;bottom:12px;}
.fh .fh-drawer .fr-tray{box-shadow:0 0 0 1px rgba(243,217,140,.42),0 -18px 50px rgba(0,0,0,.7);background:rgba(13,34,25,.96);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);}
@media(min-width:1024px){.fh .fh-drawer{left:50%;right:auto;width:min(620px,calc(100% - 40px));transform:translateX(-50%);bottom:18px;}}

/* ───────── the studio ───────── */
.fh .fh-room::before{content:"";position:absolute;left:0;right:0;top:0;height:1px;background:linear-gradient(90deg,transparent,rgba(243,217,140,.5) 50%,transparent);}
.fh .fh-room::after{content:"";position:absolute;left:0;right:0;top:0;height:300px;pointer-events:none;background:radial-gradient(ellipse 70% 100% at 50% 0,color-mix(in srgb,var(--fh-glow) 11%,transparent),transparent 70%);opacity:var(--fh-lit);}
@media(min-width:1024px){
  .fh .fh-room::before{left:0;right:auto;top:0;bottom:0;width:1px;height:auto;background:linear-gradient(180deg,transparent,rgba(243,217,140,.5) 22%,rgba(243,217,140,.15) 75%,transparent);}
  .fh .fh-room::after{height:520px;background:radial-gradient(ellipse 90% 100% at 0 30%,color-mix(in srgb,var(--fh-glow) 11%,transparent),transparent 70%);}
}
.fh .fh-pane{position:relative;z-index:1;display:flex;flex:1;flex-direction:column;animation:fhRise .36s cubic-bezier(.2,.8,.2,1) both;}
.fh .fh-head{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 12px;margin-bottom:8px;}
.fh .fh-eyebrow{display:inline-flex;align-items:center;gap:8px;font-size:11px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:var(--fh-gold);}
.fh .fh-head h2{flex-basis:100%;font-size:clamp(24px,2.4vw,30px);font-weight:700;letter-spacing:-.02em;line-height:1.1;}
.fh .fh-head p{color:var(--fh-mute);font-size:13.5px;}
.fh .fh-sec{margin-bottom:12px;}
.fh .fh-lab{display:flex;align-items:center;gap:10px;min-height:28px;margin-bottom:6px;font-size:12px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;}
.fh .fh-lab>i{font-style:normal;color:var(--fh-gold);font-variant-numeric:tabular-nums;}
.fh .fh-lab>label,.fh .fh-lab>span:first-of-type{flex:none;}
/* (THE CAST RULE is a sentence to be read whole: it wraps — on a phone under the label — and is never cut short) */
.fh .fh-rule{margin-inline-start:auto;min-width:0;text-transform:none;letter-spacing:0;font-weight:500;font-size:12px;line-height:1.35;color:var(--fh-mute);text-align:end;}
@media(max-width:599px){.fh .fh-lab:has(.fh-rule){flex-wrap:wrap;row-gap:2px;}.fh .fh-rule{flex-basis:100%;margin:0 0 2px;text-align:start;font-size:12.5px;}}
.fh .fh-free{margin-inline-start:auto;text-transform:none;letter-spacing:.02em;font-weight:600;font-size:11px;color:var(--fh-ink);background:var(--fh-gold);padding:3px 9px;border-radius:99px;}
.fh .fh-surprise{margin-inline-start:auto;display:inline-flex;align-items:center;gap:7px;height:34px;padding:0 13px;border-radius:99px;font-size:12.5px;font-weight:600;letter-spacing:0;text-transform:none;color:var(--fh-gold);box-shadow:inset 0 0 0 1px rgba(243,217,140,.5);transition:background .2s;position:relative;}
.fh .fh-surprise::before{content:"";position:absolute;inset:-5px 0;}
.fh .fh-surprise .fh-ico{transition:transform .5s;}
.fh .fh-surprise:active .fh-ico{transform:rotate(180deg) scale(1.2);}
.fh .fh-surprise.is-arm{box-shadow:inset 0 0 0 2px #D9A53A;}
.fh .fh-idea{width:100%;min-height:60px;resize:none;display:block;background:rgba(244,241,230,.05);border:0;box-shadow:inset 0 0 0 1px var(--fh-line);border-radius:14px;padding:8px 14px;color:var(--fh-cream);font:500 16px/1.4 Poppins,system-ui,sans-serif;transition:box-shadow .2s,background .2s;}
.fh .fh-idea::placeholder{color:#93a096;opacity:1;}
.fh .fh-idea:focus{outline:0;box-shadow:inset 0 0 0 2px var(--fh-green2);background:rgba(244,241,230,.07);}
.fh .fh-starters{display:flex;gap:8px;margin:8px 0 0;margin-inline-end:-16px;padding-inline-end:16px;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch;}
.fh .fh-starters::-webkit-scrollbar{display:none;}
.fh .fh-starters button{flex:none;min-height:34px;max-width:min(78vw,300px);padding:6px 13px;border-radius:99px;font-size:12.5px;font-weight:500;line-height:1.3;color:#cfe9d9;background:rgba(30,168,92,.14);box-shadow:inset 0 0 0 1px rgba(30,168,92,.35);transition:background .2s;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;position:relative;}
.fh .fh-starters button::before{content:"";position:absolute;inset:-5px 0;}
@media(hover:hover){.fh .fh-starters button:hover{background:rgba(30,168,92,.26);}.fh .fh-surprise:hover{background:rgba(243,217,140,.12);}}
/* (to a finger a starter is 44px tall — the row scrolls, so nothing reaching out of the chip itself would count) */
@media(max-width:1023px){.fh .fh-starters button{min-height:44px;}}
@media(min-width:1024px){.fh .fh-starters{margin-inline-end:-30px;padding-inline-end:30px;}}
.fh .fh-gore{display:flex;flex-direction:column;gap:4px;margin-top:8px}
.fh .fh-gore button{display:inline-flex;align-self:flex-start;align-items:center;gap:8px;min-height:30px;padding:4px 6px 4px 11px;border-radius:999px;border:1px solid color-mix(in srgb,var(--fh-ink,#14201A) 15%,transparent);background:var(--fh-card,#fff);color:inherit;font:600 12.5px/1 Poppins,system-ui,sans-serif;cursor:pointer}
.fh .fh-gore-sw{position:relative;width:30px;height:18px;border-radius:9px;background:#cfd6d2;transition:background .2s}
.fh .fh-gore-sw i{position:absolute;top:2px;left:2px;width:14px;height:14px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.25);transition:left .2s}
.fh .fh-gore.is-on .fh-gore-sw{background:#9B1C1C}.fh .fh-gore.is-on .fh-gore-sw i{left:14px}
.fh .fh-gore small{font:400 11px/1.4 Poppins,system-ui,sans-serif;opacity:.65;padding-left:4px}.fh .fh-gore.is-on small{opacity:1;color:#8A5A00}
.fh .fh-warn{display:inline-block;margin-top:8px;padding:6px 10px;border-radius:10px;background:var(--fh-gold);color:var(--fh-ink);font-size:12px;font-weight:600;}
.fh .fh-note{margin-top:8px;font-size:12px;color:var(--fh-mute);}

/* FILMS COME ALIVE: a film-like thing lifts, glows and runs a scan line while it plays */
.fh .fh-film{position:relative;display:block;transition:transform .25s cubic-bezier(.2,.8,.2,1),box-shadow .25s,background .2s;}
.fh .fh-vid{position:relative;display:block;border-radius:10px;overflow:hidden;background:#000;}
.fh .fh-vid>img,.fh .fh-vid>video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 28%;display:block;transition:transform 4s ease-out,filter .3s;}
.fh .fh-clip{opacity:0;transition:opacity .3s ease,transform 4s ease-out,filter .3s;pointer-events:none;}
.fh .fh-clip.is-live{opacity:1;}
.fh .fh-scan{position:absolute;z-index:2;left:0;right:0;top:0;height:34%;background:linear-gradient(180deg,transparent,rgba(190,230,210,.16) 70%,rgba(255,255,255,.3) 98%,transparent);opacity:0;pointer-events:none;}
.fh .fh-film.is-live{transform:translateY(-3px);}
.fh .fh-film.is-live .fh-vid{box-shadow:0 0 0 1px rgba(243,217,140,.5),0 14px 34px -12px color-mix(in srgb,var(--fh-glow) 60%,transparent);}
.fh .fh-film.is-live .fh-scan{opacity:1;animation:fhScan 2.4s linear infinite;}
.fh .fh-film.is-live .fh-vid>img{transform:scale(1.08);}

.fh .fh-tells{display:grid;grid-template-columns:repeat(var(--n,3),minmax(0,1fr));gap:10px;}
.fh .fh-tell{padding:6px 6px 9px;border-radius:14px;background:rgba(244,241,230,.04);box-shadow:inset 0 0 0 1px var(--fh-line);}
.fh .fh-tell.on{background:rgba(30,168,92,.12);box-shadow:inset 0 0 0 2px var(--fh-green2),0 14px 34px -18px rgba(30,168,92,.8);}
.fh .fh-tell .fh-vid{aspect-ratio:4 / 5;}
.fh .fh-tell:not(.on):not(.is-live) .fh-vid>img,.fh .fh-tell:not(.on):not(.is-live) .fh-vid>video{filter:saturate(.7) brightness(.74);}
.fh .fh-pop{position:absolute;z-index:3;left:11px;top:11px;font-size:9.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;background:var(--fh-gold);color:var(--fh-ink);padding:3px 7px;border-radius:99px;}
.fh .fh-tick{position:absolute;z-index:3;right:11px;top:11px;width:20px;height:20px;border-radius:50%;background:var(--fh-green);display:grid;place-items:center;opacity:0;transform:scale(.5);transition:.2s;}
.fh .fh-tick .fh-ico{width:11px;height:11px;}
.fh .fh-tell.on .fh-tick{opacity:1;transform:none;}
.fh .fh-tell b{display:block;font-size:13px;font-weight:700;line-height:1.2;margin:8px 4px 0;}
.fh .fh-tell small{display:block;font-size:11px;color:var(--fh-mute);line-height:1.3;margin:2px 4px 0;}
.fh .fh-tell em{display:block;font-style:normal;font-size:11px;font-weight:700;color:var(--fh-gold);margin:5px 4px 0;line-height:1.25;font-variant-numeric:tabular-nums;}
@media(max-width:599px){.fh .fh-tells{gap:8px;}.fh .fh-tell{padding:5px 5px 9px;}.fh .fh-tell b{font-size:12.5px;margin:8px 3px 0;}.fh .fh-tell small,.fh .fh-tell em{margin-inline:3px;}.fh .fh-pop{left:9px;top:9px;font-size:9px;letter-spacing:.02em;padding:3px 6px;}.fh .fh-tick{display:none;}}
/* (a wide screen: the whole studio stays on ONE screen, and the cards' pictures take what height is left of it — never
   less than a wide strip, never more than the tall picture a phone shows) */
@media(min-width:1024px){
  .fh .fh-sec-tells{flex:1 1 auto;display:flex;flex-direction:column;min-height:0;max-height:calc(124px + (clamp(520px,42vw,640px) - 116px) / 3 * 1.25);}
  .fh .fh-sec-tells .fh-tells{flex:1 1 auto;}
  .fh .fh-tell{display:flex;flex-direction:column;}
  .fh .fh-tell .fh-vid{aspect-ratio:2 / 1;flex:1 1 auto;}
  .fh .fh-tell .fh-vid>img,.fh .fh-tell .fh-vid>video{object-position:50% 36%;}
}

.fh .fh-castrow{display:flex;align-items:center;gap:8px;overflow-x:auto;scrollbar-width:none;margin-inline-end:-16px;padding-block:2px;padding-inline:2px 16px;}
.fh .fh-castrow::-webkit-scrollbar{display:none;}
.fh .fh-chip{flex:none;display:inline-flex;align-items:center;gap:8px;min-height:44px;padding-block:4px;padding-inline:5px 14px;border-radius:99px;background:rgba(244,241,230,.05);box-shadow:inset 0 0 0 1px var(--fh-line);font-size:12.5px;transition:box-shadow .2s,background .2s;}
.fh .fh-chip b{font-weight:700;white-space:nowrap;}
.fh .fh-chip-pic{flex:none;display:grid;place-items:center;width:34px;height:34px;border-radius:50%;overflow:hidden;background:#0d2118;color:var(--fh-gold);}
.fh .fh-chip-pic img{display:block;width:100%;height:100%;object-fit:cover;object-position:50% 12%;}
.fh .fh-chip.is-open{box-shadow:none;outline:1.5px dashed rgba(244,241,230,.28);outline-offset:-1.5px;background:none;}
.fh .fh-chip.is-open b{font-weight:500;color:var(--fh-mute);}
/* (one WE cast, standing in the hall: their face and their name on an open place's dashed pill — the line above the row
   says that we cast it; a place that can be added to: its + alone, round) */
.fh .fh-chip.is-ours b{font-weight:700;color:var(--fh-cream);}
.fh .fh-chip.is-add{padding-inline:5px;}
.fh .fh-chip.is-mon .fh-chip-pic{background:radial-gradient(circle at 50% 38%,#3A2220,#120B0A 72%);}
.fh .fh-chip.on{box-shadow:inset 0 0 0 2px var(--fh-gold);outline:0;}
.fh .fh-versus{flex:none;display:inline-flex;align-items:center;gap:8px;}
.fh .fh-vs{flex:none;font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:var(--fh-red);}
@media(hover:hover){.fh .fh-chip:hover{background:rgba(244,241,230,.1);}}
@media(min-width:1024px){.fh .fh-castrow{margin-inline-end:-30px;padding-inline-end:30px;}.fh .fh-chip{min-height:40px;}.fh .fh-chip-pic{width:30px;height:30px;}}
/* (a phone: the row WRAPS — "vs · Monster: we pick" drops to a line of its own, whole; it never runs off the screen) */
@media(max-width:599px){.fh .fh-castrow{flex-wrap:wrap;overflow:visible;margin-inline-end:0;padding-inline-end:2px;row-gap:8px;}}
.fh .fh-sec>.fh-tray{margin-top:8px;}

.fh .fh-spoken{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-top:10px;font:700 12.5px Inter,sans-serif;color:var(--ink2,#4A554E)}
.fh .fh-spoken .mm-note{flex-basis:100%;margin:0}
.fh .hv-shape-in{margin-top:14px;padding-top:12px;border-top:1px dashed rgba(20,32,26,.14)}.fh .hv-shape-lab{margin:0}.fh .hv-shape-lab>span{font:700 12px Poppins,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:rgba(20,32,26,.62)}
.fh .fh-shapes{margin-inline-start:auto;display:flex;gap:6px;border-radius:12px;}
.fh .fh-shape{min-height:36px;display:inline-flex;align-items:center;justify-content:center;gap:7px;padding:0 11px;border-radius:10px;font-size:12px;letter-spacing:0;text-transform:none;box-shadow:inset 0 0 0 1px var(--fh-line);background:rgba(244,241,230,.04);position:relative;}
.fh .fh-shape::before{content:"";position:absolute;inset:-4px 0;}
.fh .fh-shape b{font-weight:600;white-space:nowrap;}
.fh .fh-shape.on{background:rgba(30,168,92,.14);box-shadow:inset 0 0 0 2px var(--fh-green2);}
.fh .fh-shape.is-arm{box-shadow:inset 0 0 0 2px #D9A53A;}
@media(max-width:599px){.fh .fh-shape{padding:0 9px;gap:6px;}.fh .fh-shape b{font-size:11.5px;}}
@media(max-width:420px){.fh .fh-lab:has(.fh-shapes){flex-wrap:wrap;}.fh .fh-lab:has(.fh-shapes) .fh-shapes{flex-basis:100%;margin:2px 0 4px;}.fh .fh-lab:has(.fh-shapes) .fh-shape{flex:1;min-height:44px;}}
.fh .is-pinged{animation:fhPing .9s ease-out 1;border-radius:14px;}

/* the Length slider is the film kit's own (fk-): here it only takes the hall's dark, and stands a little lower */
.fh .fk-len{--len-t:var(--fh-lite) !important;--len-w:rgba(244,241,230,.07) !important;--fk-ink:var(--fh-cream);--fk-ink2:var(--fh-mute);--fk-ink3:#8b988f;background:rgba(244,241,230,.045);box-shadow:inset 0 0 0 1px var(--fh-line);border-radius:16px;padding:10px 14px 10px;}
.fh .fk-len .fk-len-time{font-size:34px;}
.fh .fk-len .fk-len-strip{margin-top:6px;}
.fh .fk-len .fk-len-film{box-shadow:0 2px 8px rgba(0,0,0,.6),0 0 0 1px rgba(244,241,230,.08);}
.fh .fk-len .fk-len-ticks span::before{background:#5d6b62;}
.fh .fk-len .fk-len-est{margin-top:6px;}
.fh .fk-len .fk-len-dot{color:#5d6b62;}
@media(max-width:1023px){.fh .fk-len{padding:13px 14px 12px;}.fh .fk-len .fk-len-time{font-size:40px;}}
/* (a wide screen: what it costs and how long it takes stand BESIDE the length, not under the strip — the studio fits one screen) */
@media(min-width:1024px){
  .fh .fk-len{display:grid;grid-template-columns:auto minmax(0,1fr);grid-template-areas:"read est" "strip strip" "ticks ticks";column-gap:16px;align-items:center;}
  .fh .fk-len>style{display:none;}
  .fh .fk-len .fk-len-read{grid-area:read;}
  .fh .fk-len .fk-len-strip{grid-area:strip;}
  .fh .fk-len .fk-len-ticks{grid-area:ticks;}
  .fh .fk-len .fk-len-est{grid-area:est;margin:0;min-width:0;display:flex;flex-wrap:wrap;justify-content:flex-end;align-items:center;gap:3px 9px;}
  .fh .fk-len .fk-len-est .fk-len-dot{display:none;}
  .fh .fk-len .fk-len-free{order:1;}
  .fh .fk-len .fk-len-takes{order:2;flex-basis:100%;text-align:end;}
}
/* (…and where that screen is not a tall one, every part of the studio stands a little closer: a long language's second
   lines still leave Start on the screen) */
@media(min-width:1024px) and (max-height:959px){
  .fh .fh-head-studio{flex-wrap:nowrap;flex-direction:row-reverse;justify-content:space-between;}
  .fh .fh-head-studio h2{flex-basis:auto;}
  .fh .fh-lab{min-height:26px;}
  .fh .fh-sec{margin-bottom:8px;}
  .fh .fh-starters{margin-top:6px;}
  .fh .fh-idea{min-height:56px;padding-block:6px;}
  .fh .fh-tell b{margin-top:6px;}
  .fh .fh-tell em{margin-top:3px;}
  .fh .fh-startbar{padding:8px 30px 12px;}
}
/* (…and a SHORT one — a 768 or a 720 laptop: the whole studio still stands on ONE screen, the Length slider and Start
   with it; before this the slider's strip lay under Start there. The three tellings give up their tall pictures: each
   is a row — a small square of its film, still playing when looked at, its name, what a second comes to — and every
   other part stands a little closer. Nothing is left out but the tellings' second lines.) */
@media(min-width:1024px) and (max-height:820px){
  .fh .fh-room{padding-top:10px;}
  .fh .fh-head{margin-bottom:4px;}
  .fh .fh-head h2{font-size:24px;}
  .fh .fh-lab{min-height:24px;margin-bottom:4px;}
  .fh .fh-sec{margin-bottom:7px;}
  .fh .fh-idea{min-height:48px;padding-block:5px;}
  .fh .fh-starters{margin-top:5px;}
  .fh .fh-starters button{min-height:30px;padding-block:4px;}
  .fh .fh-sec-tells{flex:0 0 auto;max-height:none;}
  .fh .fh-tell{display:grid;grid-template-columns:54px minmax(0,1fr);grid-template-rows:1fr auto auto 1fr;column-gap:9px;padding:6px 8px 6px 6px;}
  .fh .fh-tell .fh-vid{grid-column:1;grid-row:1 / -1;align-self:center;width:54px;aspect-ratio:1;flex:none;border-radius:8px;}
  .fh .fh-tell b{grid-column:2;grid-row:2;margin:0;font-size:12.5px;}
  .fh .fh-tell small{display:none;}
  .fh .fh-tell em{grid-column:2;grid-row:3;margin:2px 0 0;font-size:10.5px;}
  .fh .fh-pop{left:auto;right:7px;top:-7px;font-size:8.5px;padding:2px 6px;}
  .fh .fh-tick{right:auto;left:9px;top:9px;width:16px;height:16px;}
  .fh .fh-tick .fh-ico{width:9px;height:9px;}
  .fh .fk-len{padding:7px 14px 8px;}
  .fh .fk-len .fk-len-time{font-size:28px;}
  .fh .fk-len .fk-len-strip{margin-top:4px;}
  .fh .fh-startbar{padding-top:6px;padding-bottom:10px;}
  .fh .fh-sum{margin-bottom:5px;}
}

.fh .fh-startbar{position:sticky;z-index:5;bottom:0;margin:auto -16px 0;padding:16px 16px calc(12px + env(safe-area-inset-bottom,0px));background:linear-gradient(to top,#081710 0,#081710 88%,rgba(8,23,16,0));transition:transform .35s cubic-bezier(.2,.8,.2,1),opacity .25s;}
@media(min-width:600px) and (max-width:1023px){.fh .fh-startbar{margin:auto 0 0;padding-left:0;padding-right:0;}}
@media(min-width:1024px){.fh .fh-startbar{margin:auto -30px 0;padding:10px 30px 14px;}
  /* (the app's round helper button floats in this corner: Start ends beside it, never under it) */
  .wb:has(.mm-fab) .fh .fh-startbar{padding-inline-end:100px;}}
/* (a phone: the shell's tab bar floats over the foot of the page — Start stands above it; and while the hall has the
   screen, it waits below) */
@media(max-width:760px){
  .fh .fh-startbar{bottom:calc(86px + env(safe-area-inset-bottom,0px));padding-bottom:10px;}
  .wb:has(.mm-fab) .fh .fh-startbar{padding-inline-end:84px;}
}
.fh[data-hero] .fh-startbar{transform:translateY(160%);opacity:0;pointer-events:none;}
.fh .fh-sum{font-size:12.5px;line-height:1.35;color:var(--fh-mute);margin-bottom:8px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;}
.fh .fh-start{width:100%;min-height:56px;border-radius:16px;background:var(--fh-green);color:#fff;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:1px 12px;padding:8px 14px;text-align:center;box-shadow:inset 0 0 0 1px rgba(30,168,92,.75),inset 0 1px 0 rgba(255,255,255,.18),0 16px 40px -14px rgba(30,168,92,.7);transition:transform .15s,box-shadow .2s;}
.fh .fh-start-go{display:inline-flex;align-items:center;gap:9px;font-size:17px;font-weight:700;}
.fh .fh-start-go .fh-ico{width:14px;height:14px;}
.fh .fh-total{font-size:13.5px;font-weight:600;font-variant-numeric:tabular-nums;}
.fh .fh-start small{flex-basis:100%;font-size:11.5px;font-weight:500;opacity:.88;}
.fh .fh-start:active{transform:translateY(1px);}
@media(min-width:1024px){.fh .fh-start{min-height:52px;}}
@media(min-width:1240px){.fh .fh-start{flex-wrap:nowrap;}.fh .fh-start small{flex-basis:auto;padding-inline-start:12px;border-inline-start:1px solid rgba(255,255,255,.28);}}
@media(hover:hover){.fh .fh-start:hover{transform:translateY(-1px);box-shadow:inset 0 0 0 1px rgba(30,168,92,.9),inset 0 1px 0 rgba(255,255,255,.2),0 20px 48px -12px rgba(30,168,92,.9);}}

/* the wings */
.fh .fh-backroom{align-self:flex-start;display:inline-flex;align-items:center;gap:6px;height:44px;margin:-6px 0 2px -4px;padding:0 10px 0 4px;font-size:13px;font-weight:600;color:var(--fh-mute);border-radius:10px;}
.fh .fh-backroom span{font-size:17px;line-height:1;margin-top:-2px;}
@media(hover:hover){.fh .fh-backroom:hover{color:var(--fh-cream);}}
.fh .fh-cams{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-bottom:20px;}
.fh .fh-camt{padding:6px 6px 10px;border-radius:14px;background:rgba(244,241,230,.04);box-shadow:inset 0 0 0 1px var(--fh-line);}
.fh .fh-camt .fh-vid{aspect-ratio:16 / 9;border-radius:9px;}
.fh .fh-camt .fh-vid>img,.fh .fh-camt .fh-vid>video{object-position:50% 50%;}
.fh .fh-camt b{display:block;font-size:13.5px;font-weight:700;margin:9px 4px 0;}
.fh .fh-live{position:absolute;z-index:3;left:8px;top:8px;display:none;align-items:center;gap:5px;font-size:10px;font-weight:700;letter-spacing:.1em;color:#fff;background:rgba(0,0,0,.6);padding:3px 7px;border-radius:5px;}
.fh .fh-camt.is-live .fh-live{display:inline-flex;}
.fh .fh-camt.is-live{background:rgba(255,74,61,.1);box-shadow:inset 0 0 0 2px var(--fh-red);}
.fh .fh-tapes{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 12px;margin-bottom:18px;}
@media(min-width:1024px){.fh .fh-tapes{grid-template-columns:repeat(3,minmax(0,1fr));}}
.fh .fh-tape .fh-vid{aspect-ratio:4 / 5;border-radius:4px 10px 10px 4px;box-shadow:inset 7px 0 0 rgba(0,0,0,.55),0 14px 26px -14px #000;}
.fh .fh-tape .fh-vid::before{content:"";position:absolute;z-index:2;left:0;top:0;bottom:0;width:8px;background:linear-gradient(90deg,rgba(0,0,0,.75),rgba(0,0,0,.2));}
.fh .fh-tape.is-live{transform:translateY(-6px) rotate(-1deg);}
.fh .fh-lb{position:absolute;z-index:3;left:14px;right:8px;bottom:8px;background:var(--fh-cream);color:var(--fh-ink);border-radius:4px;padding:7px 8px 6px;}
.fh .fh-lb b{display:block;font-size:12px;font-weight:700;line-height:1.2;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;}
.fh .fh-lb small{display:block;font-size:10.5px;color:#4b5650;margin-top:2px;}
.fh .fh-empty{display:grid;place-items:center;gap:10px;width:100%;min-height:180px;margin-bottom:18px;padding:20px;border-radius:14px;outline:1.5px dashed rgba(244,241,230,.3);outline-offset:-1.5px;color:var(--fh-mute);text-align:center;font-size:14px;}
.fh .fh-empty .fh-ico{width:28px;height:28px;margin:0 auto;}
.fh .fh-empty b{font-weight:600;}
.fh .fh-more{align-self:flex-start;display:inline-flex;align-items:center;gap:6px;min-height:44px;font-size:13px;font-weight:600;color:var(--fh-gold);}

/* ───────── THE ENTRANCE (is-arriving), on the photograph, 1.7 s:
   black → BANG (the hall, white) → black → BANG (something stands in the far doorway) → black → BANG (it is mid-lunge,
   filling the hall) → black → the bulb snaps on, over-exposed, and settles → the name hits → the cast drop in, one-two.
   Every rule hangs on the one class, and every rule's resting state is the finished room. ───────── */
.fh.is-arriving .fh-black{animation:fhInBlack 1.7s step-end both;}
.fh.is-arriving .fh-flash{animation:fhInFlash 1.7s linear both;}
.fh.is-arriving .fh-view{animation:fhInShake 1.7s linear both;}
.fh.is-arriving .fh-set{animation:fhInSet 1.7s linear both;}
.fh.is-arriving .fh-mon,.fh.is-arriving .fh-lurk,.fh.is-arriving .fh-eyes{animation:fhInFar 1.7s step-end both;}
.fh.is-arriving .fh-mon-pic{animation:fhInFarLit 1.7s step-end both;}
.fh.is-arriving .fh-near{animation:fhInNear 1.7s step-end both;}
.fh.is-arriving .fh-near-fig,.fh.is-arriving .fh-near .fh-it{transform:translateX(-55%) translateY(84%) scale(2.3) rotate(-5deg);}
.fh.is-arriving .fh-near-pic{filter:brightness(1.5) saturate(.35) contrast(1.4);}
.fh.is-arriving .fh-mon-glint{animation:fhEyesOn .26s steps(3) 1.36s both;}
.fh.is-arriving .fh-title b{animation:fhBurn .5s cubic-bezier(.2,.9,.2,1) 1.01s both;}
.fh.is-arriving .fh-fig{animation:fhArrive .34s cubic-bezier(.2,.9,.3,1) 1.13s both;}
.fh.is-arriving .fh-fig[data-pos=b]{animation-delay:1.26s;}.fh.is-arriving .fh-fig[data-pos=c]{animation-delay:1.36s;}.fh.is-arriving .fh-fig[data-pos=d]{animation-delay:1.44s;}
.fh.is-arriving .fh-shadow{animation:fhShadowIn .34s cubic-bezier(.2,.9,.3,1) 1.13s both;}
.fh.is-arriving .fh-fig[data-pos=b] .fh-shadow{animation-delay:1.26s;}.fh.is-arriving .fh-fig[data-pos=c] .fh-shadow{animation-delay:1.36s;}.fh.is-arriving .fh-fig[data-pos=d] .fh-shadow{animation-delay:1.44s;}
.fh.is-arriving .fh-warm,.fh.is-arriving .fh-pool,.fh.is-arriving .fh-motes,.fh.is-arriving .fh-recpool{animation:fhFade .01s linear .99s both;}
.fh.is-arriving .fh-sign,.fh.is-arriving .fh-back{animation:fhFade .3s ease-out 1.34s both;}
.fh.is-arriving .fh-d-mon .fh-sign{animation-delay:1.44s;}
.fh.is-arriving .fh-room{animation:fhRoomOn .5s ease-out 1.02s both;}
.fh.is-arriving .fh-pane{animation:none;}
@keyframes fhInBlack{0%{opacity:1}10%{opacity:0}14.5%{opacity:1}25%{opacity:0}29.5%{opacity:1}40%{opacity:0}45.5%{opacity:1}58%{opacity:0}61%{opacity:.82}63%{opacity:0}100%{opacity:0}}
@keyframes fhInFlash{0%,9.9%{opacity:0}10%{opacity:.34}14.5%{opacity:0}24.9%{opacity:0}25%{opacity:.34}29.5%{opacity:0}39.9%{opacity:0}40%{opacity:.4}45.5%{opacity:0}57.9%{opacity:0}58%{opacity:.6}72%{opacity:0}100%{opacity:0}}
@keyframes fhInShake{0%,9.9%{transform:none}10%{transform:translate(-8px,5px)}12%{transform:translate(7px,-6px)}14%{transform:translate(-4px,-3px)}15%{transform:none}24.9%{transform:none}25%{transform:translate(8px,-5px)}27%{transform:translate(-7px,6px)}29%{transform:translate(4px,3px)}30%{transform:none}39.9%{transform:none}40%{transform:translate(-11px,8px) scale(1.02)}42%{transform:translate(10px,-8px) scale(1.02)}44%{transform:translate(-6px,-4px) scale(1.01)}46%{transform:none}59.4%{transform:none}59.5%{transform:translate(0,7px)}61.5%{transform:translate(0,-5px)}63.5%{transform:translate(0,3px)}65.5%,100%{transform:none}}
@keyframes fhInSet{
  0%,9.9%{filter:brightness(1) contrast(1) saturate(1)}10%,14.4%{filter:brightness(2.1) contrast(1.3) saturate(.16)}14.5%,24.9%{filter:brightness(1) contrast(1) saturate(1)}
  25%,29.4%{filter:brightness(2.1) contrast(1.3) saturate(.16)}29.5%,39.9%{filter:brightness(1) contrast(1) saturate(1)}40%,45.4%{filter:brightness(2.5) contrast(1.35) saturate(.12)}
  45.5%,57.9%{filter:brightness(1) contrast(1) saturate(1)}58%{filter:brightness(2.7) contrast(1.1) saturate(.75)}66%{filter:brightness(1.5) contrast(1.04) saturate(.95)}84%,100%{filter:brightness(1) contrast(1) saturate(1)}}
@keyframes fhInFar{0%{opacity:0}25%{opacity:1}29.5%{opacity:0}76%{opacity:1}100%{opacity:1}}
@keyframes fhInFarLit{0%{filter:brightness(.62) saturate(.4) contrast(1.3)}29.5%{filter:brightness(.4) saturate(.55) contrast(1.2)}100%{filter:brightness(.4) saturate(.55) contrast(1.2)}}
@keyframes fhInNear{0%{opacity:0}40%{opacity:1}45.5%{opacity:0}100%{opacity:0}}
@keyframes fhBurn{0%{opacity:0;scale:1.22;filter:brightness(2.8) blur(.3cqw) drop-shadow(0 0 max(1.5px,.2cqw) rgba(255,244,214,.9)) drop-shadow(0 0 3.4cqw rgba(255,244,214,.8))}12%{opacity:1}42%{scale:.985}100%{opacity:1;scale:1;filter:brightness(1) blur(0) drop-shadow(0 0 max(1.5px,.2cqw) rgba(255,74,61,.6)) drop-shadow(0 0 3.4cqw rgba(255,74,61,.34))}}
@keyframes fhArrive{0%{opacity:0;transform:translateX(-50%) translateY(-7%);filter:brightness(2.6)}8%{opacity:1}62%{transform:translateX(-50%) translateY(.9%)}100%{opacity:1;transform:translateX(-50%);filter:brightness(1)}}
@keyframes fhShadowIn{0%{opacity:0;scale:.35}62%{opacity:1;scale:1.12}100%{opacity:1;scale:1}}
@keyframes fhEyesOn{0%{opacity:0}50%{opacity:1}75%{opacity:.2}100%{opacity:1}}
@keyframes fhRoomOn{0%{opacity:0;filter:brightness(2.2)}35%{opacity:1;filter:brightness(1.5)}100%{opacity:1;filter:none}}
@keyframes fhFade{from{opacity:0}to{opacity:1}}

/* alive */
@keyframes fhBreath{0%,100%{scale:1}38%{scale:1.035}46%{scale:.985}52%{scale:1.03}78%{scale:.99}}
@keyframes fhRec{0%,100%{opacity:.5}50%{opacity:1}}
@keyframes fhLed{0%{opacity:1}55%{opacity:.15}100%{opacity:1}}
@keyframes fhBlink{0%,91%,100%{transform:scaleY(1)}93.5%{transform:scaleY(.08)}96%{transform:scaleY(1)}97.5%{transform:scaleY(.08)}}
@keyframes fhBlinkGlint{0%,90%,100%{opacity:1}92.5%{opacity:0}95%{opacity:1}96.5%{opacity:0}98%{opacity:1}}
@keyframes fhMote{0%{opacity:0;transform:translate(0,0)}30%{opacity:.7}70%{opacity:.45}100%{opacity:0;transform:translate(var(--mx),var(--my))}}
@keyframes fhGrain{0%{transform:translate(0,0)}20%{transform:translate(-22px,14px)}40%{transform:translate(18px,-30px)}60%{transform:translate(-34px,-8px)}80%{transform:translate(26px,32px)}100%{transform:translate(0,0)}}
@keyframes fhPulse{0%,100%{box-shadow:inset 0 0 0 1.5px rgba(214,178,98,.6),0 0 14px rgba(243,217,140,.12)}50%{box-shadow:inset 0 0 0 1.5px rgba(243,217,140,1),0 0 26px rgba(243,217,140,.38)}}
@keyframes fhHot{0%{scale:1;opacity:.9}70%{opacity:0}100%{scale:3.4;opacity:0}}
@keyframes fhWhisper{0%{opacity:0}40%{opacity:1}60%{opacity:.25}100%{opacity:1}}
@keyframes fhScan{0%{transform:translateY(-110%)}100%{transform:translateY(300%)}}
@keyframes fhRise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
@keyframes fhPing{0%{box-shadow:0 0 0 0 rgba(243,217,140,.75)}100%{box-shadow:0 0 0 14px rgba(243,217,140,0)}}

/* still: the resting state, nothing moves (reduce motion — and a photograph) */
.fh.is-still *,.fh.is-still *::before,.fh.is-still *::after{animation:none !important;transition:none !important;}
.fh.is-still .fh-motes,.fh.is-still .fh-set-vid{display:none;}
@media(prefers-reduced-motion:reduce){
  .fh,.fh *,.fh *::before,.fh *::after{animation:none !important;transition:none !important;}
  .fh .fh-motes,.fh .fh-set-vid{display:none;}
}
`;
