/* THE HORROR HALL, V2 (components/film/HorrorHallV2.tsx — the owner, 2026-12-08: expand "the og one", the live Horror
 * house, with the best of the approved mock-ups). An operator's, in Horror only, while HORROR_HALL_V2 is not "off".
 *
 * What is proved here:
 *   · THE GATE: the house handed no v2 is the house it was — its markup, for a set of scenes, hashes to what the house
 *     drew BEFORE v2 was written (taken 2026-12-08 from the commit before it) — and the page hands v2 in only for an
 *     operator, in Horror, behind its switch.
 *   · THE PIECES, drawn: the turning stock cast (and never a member's own), the cast file and its voice, the feed, the
 *     doorway's snow, "Pick a monster" — and a sheet of its own, every rule of which names `.fh.is-v2`.
 *   · What they stand on is in the repository: every stock actor's 60 frames and their voice, the tellings' samples.
 * (TEST data: stock cast only — TUNDE, MEI, OMAR, VALENTINA — a fake member's figure, and fake words.) */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import * as flowLib from "../app/lib/film-flow.ts";
import * as energyLib from "../app/lib/length-energy.ts";
import * as spinLib from "../app/lib/spin-frames.ts";
import * as roomsLib from "../app/lib/film-rooms.ts";
import { FILM_HEROES, heroShelves } from "../app/lib/film-heroes.ts";
import { ROOM_SHAPES, filmRooms, roomOf, roomSamples } from "../app/lib/film-rooms.ts";
import * as moreLib from "../app/lib/more-shelf.ts";
import * as surpriseLib from "../app/lib/surprise-pools.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (...p: string[]) => fs.readFileSync(path.join(root, ...p), "utf8").replace(/\r\n/g, "\n");
const count = (hay: string, needle: string) => hay.split(needle).length - 1;
const view = read("app", "components", "film", "HorrorHouse.tsx");
const v2src = read("app", "components", "film", "HorrorHallV2.tsx");
const ui = read("app", "routes", "web.film.tsx");
const dict = read("app", "lib", "ui-i18n-dict.ts");

const requireCjs = createRequire(import.meta.url);
function loadTsx(src: string, mods: Record<string, unknown>): Record<string, unknown> {
  const ts = requireCjs("typescript");
  const js: string = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  const mod = { exports: {} as Record<string, unknown> };
  new Function("module", "exports", "require", js)(mod, mod.exports, (id: string) => (id === "../LangChips" ? { AutoPic: () => null } : id === "./figure-life" ? { useFigureLife: () => undefined } : id in mods ? mods[id] : requireCjs(id)));
  return mod.exports;
}
const React = requireCjs("react") as { createElement: (type: unknown, props: unknown) => unknown };
const { renderToStaticMarkup } = requireCjs("react-dom/server") as { renderToStaticMarkup: (el: unknown) => string };
// (the kits' own frame names — presenter-kits.ts → spinFrame — without its JSON)
const kitsStub = { spinFrame: (s: { base: string; q: string; n: number }, i: number) => `${s.base}s${String(((i % s.n) + s.n) % s.n).padStart(2, "0")}.webp${s.q}` };
const sliderMod = loadTsx(read("app", "components", "film", "LengthSlider.tsx"), { "../../lib/film-flow": flowLib, "../../lib/length-energy": energyLib });
const roomsMod = loadTsx(read("app", "components", "film", "FilmRooms.tsx"), { "./LengthSlider": sliderMod, "../../lib/spin-frames": spinLib, "../../lib/presenter-kits": kitsStub });
const houseMods = { "./LengthSlider": sliderMod, "./FilmRooms": roomsMod, "../../lib/spin-frames": spinLib, "../../lib/presenter-kits": kitsStub, "../../lib/length-energy": energyLib, "../../lib/film-rooms": roomsLib };
const houseMod = loadTsx(view, houseMods) as { FilmHouse: unknown };
const v2Mod = loadTsx(v2src, { "../../lib/presenter-kits": kitsStub, "../../lib/more-shelf": moreLib, "./HorrorHouse": houseMod }) as {
  HALL_V2: Record<string, unknown> & { stockId: (s: unknown) => string | null; shelf: typeof moreLib.MORE_HORROR; tellChip: Record<string, string> }; HALL_V2_CSS: string; moreHref: (x: unknown, cams: unknown[]) => string | null;  FEED_START: string;
  GO_NAME: string; INK_MS: { tall: number; wide: number }; HALL_LINE: Record<"wide" | "tall", { b: number; h: number }>;
  stockKitId: (s: unknown) => string | null; voiceOf: (id: string) => string; feedTick: (s: string) => string; CastFile: unknown; Turntable: unknown; CastStage: unknown;
  HallCast: unknown; MONSTER_SPOT: Record<"wide" | "tall", { x: number; b: number; h: number }>; APPROACH_S: number; VANISH_Y: number; RIDE_RATE: number; FLY_REAL_S: number; FLY_IN_S: number; LAG_S: number; preloadRoom: (tall: boolean) => Promise<void>; rideBackClip: (tall: boolean) => string; MoreWing: unknown; ModeSwitch: unknown; SlideHall: unknown; SlideTrip: unknown;
  HALL_SPOTS: Record<"wide" | "tall", Record<number, Array<{ x: number; b: number; h: number }>>>;
  SLIDE: Record<"hall" | "hallTall" | "ride" | "rideTall" | "room" | "roomTall", string>; SLIDE_TALL: boolean; HOUSE_STILL: boolean; FLY_S: number; ARRIVE_S: number; STALL_MS: number;
  GROW: { wide: readonly number[]; tall: readonly number[] }; arriveAt: (d: number) => number; MENU_HASH: string; RIDE_AR: { wide: number; tall: number };
  coverRect: (w: number, h: number, ar: number) => { left: number; top: number; width: number; height: number };
  rideFirst: (o: { calm: boolean; reduced: boolean }) => boolean;
  rideClip: (tall: boolean) => string; flyWay: (x: number) => string;
  v2CastLine: (o: { stars: string[]; monster?: string | null }, w: { open: string; and: (n: string) => string; andOpen: string }) => string; nameCase: (s: string) => string;
};

const say = (s: string, p?: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(p?.[k] ?? `{${k}}`));
const nothing = () => {};
/** the way into the menu, as drawn: a clear button over the painted "MORE HORROR", its name said in words (the owner,
 *  2026-12-11: every label drawn over the hall turned down — the words are painted IN the photo) */
const GO_PILL = '<button type="button" class="hv-sh-go" aria-haspopup="dialog" aria-label="More horror — ready-made starting points"><span class="hv-sh-cta" aria-hidden="true"><i></i>Tap here</span></button>';
const kit = (id: string) => ({ id, name: id.toUpperCase(), img: `/avatars/${id}_0.jpg`, spin: { base: `/kits/${id}/`, q: "?v=1", n: 60, w: 330, h: 900, dir: -1 } });
// (a MEMBER's own character with a kit of their own — under /renders/, never /kits/: it never turns here)
const own = (id: string) => ({ id, name: `TEST ${id.toUpperCase()}`, img: `/renders/${id}.jpg`, spin: { base: `/renders/kit${id}-`, q: "?v=7", n: 60, w: 330, h: 900, dir: 1 } });
const flat = (id: string) => ({ id, name: id.toUpperCase(), img: `/renders/${id}.jpg`, spin: null });
const horror = roomOf(filmRooms(heroShelves([...FILM_HEROES], { still: true }), { lyric: true, cam: true }), "horror")!;
const draw = (over: Record<string, unknown> = {}, casting: Record<string, unknown> = {}) => renderToStaticMarkup(React.createElement(houseMod.FilmHouse, {
  room: horror, arrive: false, topic: "", ideaMax: 400, onTopic: nothing, pick: "told", onPick: nothing, starters: ["TEST a door that was not there", "TEST the last bus"],
  cast: [kit("omar"), kit("mei"), kit("valentina")], monsters: [kit("howl"), flat("mine")], films: [{ id: "f1", title: "TEST · Fake Tape", video: "/renders/test.mp4", poster: null, told: "told" }],
  stillOf: (m: string) => `/still-${m}.jpg`, onBack: nothing, onStart: nothing, onCamera: nothing,
  rates: { still: 1.1, told: 2.5, acted: 5 }, ratesFree: false, samples: roomSamples(horror),
  length: { stops: [3, 4, 5], value: 4, onChange: nothing, secondsOf: (n: number) => n * 9, tokensOf: (n: number) => n * 23, minutesOf: (n: number) => [n, n * 2] as [number, number], unit: "scenes", free: false },
  shape: { value: "16:9", options: ROOM_SHAPES, armed: null, onPick: nothing }, total: "TEST total", surprise: { armed: false, onTap: nothing },
  casting: { stars: [null, null, null, null], lit: 2, roster: [kit("tunde"), kit("mei")], monster: { picked: null, roster: [kit("howl"), flat("mine")] }, armed: null, onStar: nothing, onMonster: nothing,
    auto: { stand: [kit("tunde"), kit("mei")], coming: null, revolving: false, onTurn: nothing, onHold: nothing }, ...casting },
  summary: "TEST summary", t: say, ...over,
}));
/** the scenes the gate is proved on: the first visit (two we cast, two silhouettes), a pick of the member's own and a
 *  stock one, a picked monster, no casting at all (the builder not yet this room's), and the way in */
const SCENES: Array<[Record<string, unknown>, Record<string, unknown>]> = [
  [{}, {}],
  [{}, { stars: [own("me1"), kit("omar"), null, null], auto: null }],
  [{}, { monster: { picked: kit("howl"), roster: [kit("howl"), flat("mine")] } }],
  [{}, { stars: [flat("pal"), null], lit: undefined, auto: null }],
  [{ casting: null }, {}],
  [{ arrive: true }, {}],
  [{ still: true, pick: "acted" }, {}],
];
const drawAll = (over: Record<string, unknown> = {}) => SCENES.map(([o, c]) => draw({ ...o, ...over }, c)).join("\n<!-- scene -->\n");

test("THE GATE: no v2 handed in, the house is drawn exactly as it was before v2 — to the byte", () => {
  const off = drawAll();
  assert.equal(drawAll({ v2: null }), off, "null is not handed in");
  assert.equal(drawAll({ v2: undefined }), off);
  // (taken 2026-12-08 from HorrorHouse.tsx as it was in the commit BEFORE v2, drawn with these very scenes: if the house
  //  is changed on purpose later, take it again — and say why, as the sheet's own hash says it)
  // (taken again 2026-12-12: only the two sample clips' file names changed — horror-pictures-4, horror-acted-4 — new names
  //  because the old ones are cached for a year; the house itself is as it was)
  // (taken again 2026-12-15: only the three sample clips changed — the owner: "These placeholder images also need to go… realism here,
  //  not ai cheap thrills" — new names horror-pictures-9, horror-video-9, horror-acted-9; the house itself is as it was)
  assert.equal(crypto.createHash("sha256").update(off).digest("hex"), "8db401379db583bcf02fb4b373a93e9b5e194435c8a0fbed7fc7e105d8473b13");
  for (const mark of ["is-v2", "hv-", "CAM 01", "03:14:07", "Hear their voice", "data-v2door"]) assert.ok(!off.includes(mark), `no ${mark} without v2`);
});

test("THE GATE, on the page: an operator's, in Horror only, behind HORROR_HALL_V2 — and the house imports only v2's type", () => {
  assert.ok(ui.includes("horrorHallV2: switchOn(process.env.HORROR_HALL_V2),"));
  assert.ok(ui.includes('import { HALL_V2, nameCase, v2CastLine } from "../components/film/HorrorHallV2";'));
  assert.equal(count(ui, "v2={studioV2On ? HALL_V2 : null}"), 1);
  // (the plain room, FilmRoom, is never handed it: the pieces are named once, on the house)
  assert.equal(count(ui, "? HALL_V2 : null"), 1);
  assert.equal(count(ui.replace(/HORROR_HALL_V2/g, ""), "HALL_V2"), 2);
  // the switch: on unless "off" — for an operator only (isAdminEmail is the loader's own)
  assert.equal(roomsLib.switchOn(undefined), true);
  assert.equal(roomsLib.switchOn(" OFF "), false);
  // the house: v2's TYPE only (erased when built) — the pieces are handed in, as a genre house's are
  assert.ok(view.includes('import type { HallV2, StageItem } from "./HorrorHallV2";') && view.includes('import type { MoreTile } from "../../lib/more-shelf";'));
  assert.ok(!/import \{[^}]*\} from "\.\/HorrorHallV2"|import \{[^}]*\} from "\.\.\/\.\.\/lib\/more-shelf"/.test(view));
  // v2 draws ONE film of its own — the slide's ride, in the room (never in the page as served: it is made once the room
  // is up in a browser) — and the house still draws its two kinds only
  assert.equal(count(v2src, "<video"), 2, "the ride, and the ride backwards");
  assert.ok(v2src.includes('<video ref={film} className="hv-rb-film" src={clip.src} muted playsInline preload="auto" tabIndex={-1} />'));
  assert.ok(v2src.includes("const rideBox = clip && typeof document !== \"undefined\" ? createPortal("), "made only in a browser, once the room is up");
  assert.equal(count(view, "<video"), 2);
});

test("V2, DRAWN: THE SLIDE ROOM — its picture, the cast in its water, the monster in its doorway, the feed, the doorway's snow, its own sheet", () => {
  const on = draw({ v2: v2Mod.HALL_V2 });
  assert.ok(on.startsWith('<div id="fr-room" class="fh is-v2 hv-look-tile" data-room="horror" data-wing="studio"'));
  assert.ok(on.includes(`<style>${v2Mod.HALL_V2_CSS}</style>`) || on.includes("<style>") && on.includes(".fh.is-v2{overflow-x:clip;}"), "its own sheet");
  // THE ROOM'S PICTURE: the phone's crop on a phone (the same words as the sheet's), the wide room otherwise — and the old
  // hall's photograph, its loop, its doors and its plate are not drawn at all
  // (THE TALL PICTURE EVERYWHERE — the owner, 2026-12-11: the wide desktop hall looked "right heavy"; every desktop is
  //  the 1280 × 800 view he approved: the tall still, the tall ride both ways and the tall pool room, on every screen)
  assert.ok(on.includes('<div class="hv-sh"><div class="hv-sh-plate"><img class="hv-sh-pic" src="/film-rooms/horror-house-hall-tall.jpg?v=1"'));
  assert.equal(v2Mod.SLIDE_TALL, true);
  assert.ok(v2Mod.HALL_V2_CSS.includes("@media all{\n  .fh.is-v2 .hv-sh-plate{--ar:.75;") && !v2Mod.HALL_V2_CSS.includes("max-aspect-ratio:16/10"), "the sheet's tall room on every screen");
  assert.ok(!/<source|SLIDE\.hall\b|SLIDE\.room\b|SLIDE\.ride\b|SLIDE\.rideBack\b|SLIDE_TALL_MEDIA/.test(v2src.replace(/export const SLIDE = \{[\s\S]*?\} as const;/, "").replace(/return tallRoom \? SLIDE\.\w+ : SLIDE\.\w+;/g, "").replace(/const src = tallRoom \? SLIDE\.roomTall : SLIDE\.room;/, "")), "the wide files are never named on the page");
  const drawn = on.replace(/<style>[\s\S]*?<\/style>/g, "");
  for (const old of ['class="fh-view"', "horror-hall.jpg", "horror-hall.mp4", "fh-d-ff", "fh-d-mon", "fh-d-films", 'class="fh-fig'] as const) assert.ok(!drawn.includes(old), `no ${old} in the slide room`);
  // the ride's film is not in the page as served — it is made once the room is up in a browser
  assert.ok(!on.includes("<video class=\"hv-sh-ride\"") && !on.includes("horror-slide-ride"));
  for (const f of ["horror-slide-hall.jpg", "horror-slide-hall-tall.jpg", "horror-slide-ride.mp4", "horror-slide-ride-tall.mp4"]) assert.ok(fs.existsSync(path.join(root, "public", "film-rooms", f)), f);
  // THE CAST, IN THE WATER — STARTING OUT, NOBODY (the owner, 2026-12-12: "ALL THREE cast places are the dashed Add cast
  // silhouette until the user changes one"): the page's two we would cast are NOT standing there; three dashed places
  assert.equal(count(on, 'class="hv-hc is-turn'), 0, "nobody we cast stands in the hall");
  assert.ok(!on.includes("TUNDE") && !on.includes("Recommended — tap to change"), "never the names of people who are not shown");
  assert.ok(on.includes('<button type="button" data-slot="0" class="hv-hc is-add" style="--x:44%;--b:6%;--h:42%;--tx:12.5%;--tb:17%;--th:40%;--i:0;z-index:3" data-fly="l" data-tfly="l" aria-label="Add cast">'));
  assert.equal(count(on, 'class="hv-hc is-add'), 3, "three places, each its own tap");
  assert.equal(count(on, '<b class="hv-hc-name is-add'), 3, "\"Add cast\" on each one's dark tag");
  // a picked stock actor: a turning figure with its reflection
  const cast1 = draw({ v2: v2Mod.HALL_V2 }, { stars: [kit("tunde"), null, null, null] });
  assert.ok(cast1.includes('<button type="button" data-slot="0" class="hv-hc is-turn" style="--x:44%;--b:6%;--h:42%;--tx:12.5%;--tb:17%;--th:40%;--i:0;z-index:3" data-fly="l" data-tfly="l" aria-label="TUNDE — Tap to change">'));
  assert.ok(cast1.includes('<i class="hv-hc-ripple"></i><img class="hv-stage-fig" src="/kits/tunde/s00.webp?v=1" alt="" draggable="false" decoding="sync"/><img class="hv-hc-refl" src="/kits/tunde/s00.webp?v=1" alt="" aria-hidden="true"'));
  assert.equal(count(cast1, 'class="hv-hc is-turn'), 1, "the one picked — and nobody else");
  assert.equal(count(cast1, 'class="hv-hc is-add'), 2, "the other two places: silhouettes");
  // a member's own character with a kit stands and turns too, in the water
  const mine = draw({ v2: v2Mod.HALL_V2 }, { stars: [own("me1"), kit("omar"), null, null], auto: null });
  assert.ok(mine.includes('<img class="hv-stage-fig" src="/renders/kitme1-s00.webp?v=7"') && mine.includes('aria-label="TEST ME1 — Tap to change"'));
  // no cast to pick yet (the builder not this room's): nobody stands there — never people who are not the film's
  const look = draw({ v2: v2Mod.HALL_V2, casting: null });
  assert.ok(!look.includes('class="hv-hc ') && !look.includes('<button type="button" data-slot="-1"'));
  // THE FEED'S STAMP IS GONE (the owner, 2026-12-12: remove "CAM 01 · REC 03:14:45", every screen size): no CAM, no REC,
  // no clock — only the hidden mark the doorway's "gone… closer" finds the house from
  assert.ok(on.includes('<i class="hv-feed" hidden="" aria-hidden="true"></i>'));
  for (const gone of ["CAM 01", "hv-osd", "hv-cam", "hv-rec", "hv-ts", "03:14", "FEED_START", "feedTick", "hvRec"]) assert.ok(!on.replace(/<style>[\s\S]*?<\/style>/g, "").includes(gone) && !v2src.includes(gone), gone);
  // THE MONSTER, IN THE WATER WITH THE CAST (the owner, from his iPhone: "too far away to see" — "to the right where other
  // characters are"): the far doorway is plain dark — no figure, no button; none picked, a dim silhouette with two eyes,
  // "Pick a monster" at its feet, and its tap the monster's tray
  const drawnOn = on.replace(/<style>[\s\S]*?<\/style>/g, "");
  assert.ok(!/hv-sh-door|hv-sh-mon|hv-sh-monlab/.test(drawnOn), "the doorway is the picture's own plain dark");
  // NONE CHOSEN (the owner, 2026-12-11: "The silhouette is fucked" — and "Rename 'pick your monster' to 'Anomaly'"): a
  // subtle empty dashed outline in its place and "+ Add anomaly", as "+ Add cast" — no silhouette, no name tag
  assert.ok(on.includes('<button type="button" data-slot="monster" class="hv-hc is-mon is-add" style="--x:92%;--b:6%;--h:42%;--tx:84%;--tb:17%;--th:40%;--i:3;z-index:4" data-fly="r" data-tfly="r" aria-expanded="false" aria-label="Add anomaly — from the cast, or we’ll make you one">'));
  assert.ok(on.includes('<span class="hv-hc-pick" aria-hidden="true"><b>+</b>Add anomaly</span>') && !on.includes('<b class="hv-hc-name is-mon"'));
  assert.ok(!/hv-mon-ghost|MONSTER_GHOST|hvFog|hvGlow/.test(v2src), "no silhouette left");
  // …and the page stands its default anomaly there from the start — the stock Keeper — until the member chooses
  assert.ok(ui.includes("const DEFAULT_ANOMALY = /keeper/i;") && ui.includes("setStoryMonster((cur) => cur || def.id);") && ui.includes("anomalyChosen.current = true;"));
  const picked = draw({ v2: v2Mod.HALL_V2 }, { monster: { picked: kit("howl"), roster: [kit("howl")] } });
  assert.ok(picked.includes('class="hv-hc is-mon is-turn"') && picked.includes('aria-label="HOWL — Tap to change"') && picked.includes('<img class="hv-stage-fig" src="/kits/howl/s00.webp?v=1"') && picked.includes('>HOWL</b></span></div>'), "picked: it stands there, turning, named at its feet");
  const flatMon = draw({ v2: v2Mod.HALL_V2 }, { monster: { picked: flat("mine"), roster: [flat("mine")] } });
  assert.ok(flatMon.includes('class="hv-hc is-mon is-bust"') && flatMon.includes('<img class="hv-bust-pic" src="/renders/mine.jpg"'), "a portrait monster stands as a bust, in the water");
  // the house hands the PICKED monster in (none picked: the silhouette — never the doorway's cycling stand-ins)
  assert.ok(view.includes("monsterFace={pickedMonster} monsterReady={!!monsterRow} monsterOn={tray?.slot === \"monster\"}"));
  // it stands with the cast in the ride's copy too — and so flies past with them
  assert.ok(v2src.includes("<HallCast items={items} monster={hallMonster} calm onOpen={() => {}} t={t} />") && v2src.includes("<HallCast items={items} monster={hallMonster} calm={calm} onOpen={onOpen} t={t} />"));
  // where it stands (the owner: "the monster on the right side"): alone on the right, by the slide's foot — its tap
  // below the slide's (proved in EACH ONE EASY TO TAP), the slide's button above everyone
  for (const room of ["wide", "tall"] as const) {
    const s = v2Mod.MONSTER_SPOT[room];
    assert.ok(s.x > 60 && s.x < 95, `${room}: the right side, in frame`);
    for (const n of [1, 2, 3]) assert.ok(s.x > Math.max(...v2Mod.HALL_SPOTS[room][n].map((p) => p.x)), `${room} ${n}: right of the cast`);
  }
  assert.ok(v2css.includes(".fh.is-v2 .hv-sh-slide{position:absolute;z-index:4;") && v2css.includes(".fh.is-v2 .hv-hallcast{position:absolute;z-index:3;"), "the slide's button stands above everyone");
  // no file is open until a figure is tapped
  assert.ok(!on.includes('class="hv-file"'));
  // NO FIGHT-GAME WORDS: the row's "vs" is hidden in v2, and nothing of v2 says vs / VERSUS / P1 / P2 / FIGHT
  assert.ok(v2Mod.HALL_V2_CSS.includes(".fh.is-v2 .fh-vs{display:none;}"));
  const said = v2src.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "").replace(".fh.is-v2 .fh-vs{display:none;}", "");
  assert.ok(!/\bvs\b|versus|\bP[12]\b|fight|round \d/i.test(said));
});

test("V2's sheet: every rule names `.fh.is-v2`, less motion stills it, and the house's own sheet is untouched", () => {
  const css = v2Mod.HALL_V2_CSS.replace(/\/\*[\s\S]*?\*\//g, "");
  const sels = [...css.matchAll(/(?:^|[{}])\s*([^{}@]+)\{/g)].map((m) => m[1].trim()).filter((s) => s && !/^(from|to|\d+%(,\d+%)*)$/.test(s));
  assert.ok(sels.length > 40, String(sels.length));
  // (the one rule about the page around it — the app's tab bar — names v2's house too: it lives and leaves with it)
  for (const sel of sels) for (const one of sel.split(",")) assert.ok(one.trim().startsWith(".fh.is-v2") || one.trim().startsWith("body:has(.fh.is-v2[data-v2dock]) "), `a rule that does not name v2: ${one}`);
  for (const k of [...css.matchAll(/@keyframes (\w+)/g)].map((m) => m[1])) assert.ok(k.startsWith("hv"), k);
  assert.ok(css.includes("@media(prefers-reduced-motion:reduce){.fh.is-v2 .hv-snow,.fh.is-v2 .hv-bars b,.fh.is-v2 .hv-file,.fh.is-v2 .hv-hc-ripple::after,.fh.is-v2 .hv-hc{animation:none !important;}"));
  // (…and the dark room, under less motion, comes and goes with a quick fade — no ride, no fly-past)
  assert.ok(css.includes(".fh.is-v2.hv-trip.is-fade{animation:hvMenuIn .22s ease-out both !important;}\n  .fh.is-v2.hv-trip.is-leaving{animation:hvTripOut .2s ease-in both !important;}}"));
  // (the house's own rule stills every animation inside .fh under less motion, and in a held photograph, as it did)
  assert.ok(view.includes("@media(prefers-reduced-motion:reduce){\n  .fh,.fh *,.fh *::before,.fh *::after{animation:none !important;transition:none !important;}"));
  // NOTHING RUNS OFF THE RIGHT EDGE: the house clips sideways; the starters and the cast line wrap inside the studio
  assert.ok(css.includes(".fh.is-v2{overflow-x:clip;}") && css.includes(".fh.is-v2 .fh-castrow{flex-wrap:wrap;overflow:visible;margin-inline-end:0;"));
  assert.ok(css.includes(".fh.is-v2 .fh-starters{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));overflow:visible;margin-inline-end:0;padding-inline-end:0;}"));
  // THE SCREEN FILLED on a short wide laptop: the slack above Start goes to the tellings' films
  assert.ok(css.includes("@media(min-width:1024px) and (min-height:700px) and (max-height:820px){\n  .fh.is-v2 .fh-sec-tells{flex:1 1 auto;"));
  // THE LOBBY LOOK (the owner: "PREMIUM and Crisp. Zero slack"): one accent, one small radius, quick ease-out, a picked
  // thing that pops, a console cursor for the keyboard — and no heavy blur on v2's own panel
  assert.ok(css.includes(".fh.is-v2{--hv-acc:#3fe08c;") && css.includes("--hv-r:6px;"));
  assert.ok(css.includes(".fh.is-v2 .fh-tell.on{scale:1.02;}"));
  assert.ok(css.includes(".fh.is-v2 a:focus-visible,.fh.is-v2 button:focus-visible,.fh.is-v2 textarea:focus-visible{outline:2px solid var(--hv-acc);"));
  for (const ms of [...css.matchAll(/transition:([^;}]+)/g)].flatMap((m) => [...m[1].matchAll(/(\d*\.?\d+)s\b/g)].map((x) => Number(x[1]) * 1000))) assert.ok(ms <= 200 || ms === 1800, `a slow transition: ${ms} ms`);
  assert.ok(css.includes(".fh.is-v2 .hv-file{border-radius:8px;background:#050a07;-webkit-backdrop-filter:none;backdrop-filter:none;"));
  // the noise is drawn, never fetched
  // (one file of the app's own: the Start button's gold rosette, the same mask every green button carries)
  assert.ok(!/url\((?!"data:)/.test(css.replace(/url\(%23n\)/g, "").replace(/url\(\/gstyle-rosette\.svg\)/g, "")));
});

test("THE DRIFT, AND ONE TURN WHEN ASKED (the owner 12-21: \"just a subtle side to side movement\"; \"on hover or tap they 360 once\")", () => {
  const turn = read("app", "components", "film", "figure-life.ts");
  assert.ok(v2src.includes("useFigureLife(spin, pic, lit, { start, wait, calm, asleep, front });"));
  assert.ok(Number(/DRIFT_PCT = ([\d.]+)/.exec(turn)?.[1]) <= 4 && Number(/DRIFT_MS = (\d+)/.exec(turn)?.[1]) >= 2500, "a small, slow movement");
  assert.ok(turn.includes("if (calm || asleep || front || !onScreen || lessMotion()) return;"), "under less motion, asleep, looked at, or off the screen: they stand");
  assert.ok(turn.includes("const io = new IntersectionObserver((seen) => setOnScreen(!!seen[seen.length - 1]?.isIntersecting));"), "on screen is asked of the browser");
  assert.ok(turn.includes('composite: "add"'), "added to where the figure is placed (several are placed by `translate`), never instead of it");
  // one turn: asked for by the pointer or a tap, its pictures fetched only then, all decoded before it starts, ending on the front
  assert.ok(turn.includes('on.addEventListener("pointerenter", ask);') && turn.includes('on.addEventListener("click", ask);'));
  assert.ok(turn.includes("if (busy || n < 2) return;") && turn.includes("if (ok.includes(false)) { busy = false; return; }"));
  assert.ok(turn.includes("else { show(start); busy = false; }"));
  assert.ok(turn.includes("return () => { alive = false; cancelAnimationFrame(raf);"));
  // the house: looked at (pointer or keyboard), or their file open → front; the second of a pair waits a moment
  assert.ok(view.includes("front={hot === `fig:${i}` || (f.slot !== null && file === f.slot)} />"));
  assert.ok(view.includes("wait={(i % 2) * 2900}"));
  // STOCK only: /kits/<id>/ (their first outfit) — never /renders/, never another outfit's prefix
  assert.equal(v2Mod.stockKitId({ base: "/kits/isla/" }), "isla");
  assert.equal(v2Mod.stockKitId({ base: "/kits/isla/1-" }), null);
  assert.equal(v2Mod.stockKitId({ base: "/renders/kitabc-" }), null);
  assert.equal(v2Mod.stockKitId({ base: "/kits/howl~film/" }), null);
  assert.equal(v2Mod.stockKitId(null), null);
  assert.equal(v2Mod.HALL_V2.stockId, v2Mod.stockKitId);
});

test("WHAT IT STANDS ON is in the repository: every stock actor's 60 frames and their voice, and the tellings' samples", () => {
  for (const id of ["isla", "cole", "omar", "mei", "keiko", "raj", "marquis", "valentina", "hana", "desmond"]) {
    for (let i = 0; i < 60; i++) assert.ok(fs.existsSync(path.join(root, "public", "kits", id, `s${String(i).padStart(2, "0")}.webp`)), `${id} s${i}`);
    assert.ok(fs.existsSync(path.join(root, "public", v2Mod.voiceOf(id))), `${id}'s voice`);
  }
  assert.equal(v2Mod.voiceOf("mei"), "/voices/mei.mp3");
  // HOW IT'S TOLD: each card's own film, muted, on hover / focus (the house's HouseClip) — the three are there
  const s = roomSamples(horror);
  assert.deepEqual(Object.values(s).map((x) => x.src).sort(), ["/film-samples/horror-acted-9.mp4", "/film-samples/horror-pictures-9.mp4", "/film-samples/horror-video-9.mp4"]);
  for (const x of Object.values(s)) { assert.ok(fs.existsSync(path.join(root, "public", x.src)), x.src); assert.ok(fs.existsSync(path.join(root, "public", x.poster)), x.poster); }
  const html = draw({ v2: v2Mod.HALL_V2 });
  for (const x of Object.values(s)) assert.ok(html.includes(`<video class="fh-clip" src="${x.src}" muted="" loop="" playsinline="" preload="none"`), x.src);
});

test("THE CAST FILE: the turning figure, the name, the voice on a tap only, the house's own change — and a member's own has no voice", () => {
  const file = (face: unknown, ours = true) => renderToStaticMarkup(React.createElement(v2Mod.CastFile, { face, ours, calm: false, onChange: nothing, onClose: nothing, t: say }));
  const html = file(kit("mei"));
  assert.ok(html.startsWith('<div class="hv-file" role="dialog" aria-label="MEI">'));
  assert.ok(html.includes('<img class="hv-file-fig" src="/kits/mei/s00.webp?v=1" alt=""'), "turning, from the front");
  assert.ok(html.includes('<span class="hv-file-tag">Recommended — tap to change</span><b class="hv-file-name">MEI</b>'));
  assert.ok(html.includes('<button type="button" class="hv-voice" aria-pressed="false">') && html.includes("Hear their voice"));
  assert.ok(html.includes('<button type="button" class="hv-change">') && html.includes(">Change</button>"));
  assert.ok(html.includes('<button type="button" class="hv-file-x" aria-label="Close">'));
  assert.ok(!/<audio|autoplay/i.test(html), "nothing plays by itself");
  assert.ok(file(kit("mei"), false).includes('<span class="hv-file-tag">In your film</span>'));
  // a member's own (or a portrait): no voice of ours, no turn
  const theirs = file(own("me1"), false);
  // (2026-12-10: anybody with a kit turns — their own character's kit too; the voice stays the stock cast's)
  assert.ok(!theirs.includes("hv-voice") && theirs.includes('<img class="hv-file-fig" src="/renders/kitme1-s00.webp?v=7"'));
  // the voice is made ON THE TAP, and stopped when the file closes
  const cf = v2src.slice(v2src.indexOf("export function CastFile("), v2src.indexOf("/** THE FEED"));
  assert.equal(count(cf, "new Audio("), 1);
  assert.ok(cf.indexOf("new Audio(") > cf.indexOf("const voice = () => {"));
  assert.ok(cf.includes("return () => { window.removeEventListener(\"keydown\", key); audio.current?.pause(); audio.current = null; };"));
  assert.ok(cf.includes('if (e.key === "Escape") { e.stopPropagation(); onClose(); }'));
  // the house: a STOCK actor's tap opens their file; its Change is the house's own tray; a tray opened anywhere closes it
  assert.ok(view.includes("const openFile = (slot: number) => { hold(); setTray(null); setFile((cur) => (cur === slot ? null : slot)); };"));
  assert.ok(view.includes("useEffect(() => { if (tray) setFile(null); }, [tray]);"));
  assert.ok(view.includes('onChange={() => { setFile(null); openTray(file, phone ? "studio" : "hall"); }}'), "on a phone the change is the studio's tray, where the customer is");
  // …AND OUT AGAIN (the owner, 12-23: "no way to deselect them"): Remove in the file, in the picker and on the anomaly
  assert.ok(view.includes('() => casting.onStar(file, null)') && view.includes('onClick={() => c.onStar(slot, null)}>{t("Remove")}') && view.includes('onClick={() => c.onMonster(null)}>{t("Remove")}'));
  // the words, in all five languages
  for (const w of ["Hear their voice", "In your film", "Change", "Stop", "Close", "Recommended — tap to change", "Pick a monster"]) assert.equal(dict.split("\n  " + JSON.stringify(w) + ": ").length - 1, 5, w);
});

test("THE FEED keeps no clock (its stamp is gone, 2026-12-12)", () => {
  assert.equal((v2Mod as Record<string, unknown>).FEED_START, undefined);
  assert.equal((v2Mod as Record<string, unknown>).feedTick, undefined);
  const feed = v2src.slice(v2src.indexOf("export function Feed("), v2src.indexOf("/** THE DOORWAY'S SNOW"));
  // never under less motion, in a hidden tab, off the screen, on the way in, in the blackout or a cut
  assert.ok(feed.includes("if (!root || calm) return;") && !feed.includes("setInterval"));
  assert.ok(feed.includes('if (!document.hidden && seenNow.current && !root.classList.contains("is-arriving") && !root.hasAttribute("data-near") && !root.hasAttribute("data-cut")) {'));
  assert.ok(feed.includes('root.setAttribute("data-v2door", "gone");') && feed.includes('root.setAttribute("data-v2door", "closer")') && feed.includes('root.removeAttribute("data-v2door");'));
});

/* ---- 2026-12-09, from the owner's phone ("Do it") ---- */
const v2css = v2Mod.HALL_V2_CSS.replace(/\/\*[\s\S]*?\*\//g, "");
const phoneCss = v2css.slice(v2css.indexOf("@media(max-width:600px){"), v2css.indexOf("@media(prefers-reduced-motion:reduce)"));

test("THE LINE UNDER START, v2's words: \"Valentina & Jamal and a monster\" — names as written, no vs, no we pick, no we cast", () => {
  const w = { open: "Your cast", and: (n: string) => `and ${n}`, andOpen: "and a monster" };
  assert.equal(v2Mod.v2CastLine({ stars: ["Valentina", "Jamal"], monster: null }, w), "Valentina & Jamal and a monster");
  assert.equal(v2Mod.v2CastLine({ stars: ["Valentina", "Jamal"], monster: "Howl" }, w), "Valentina & Jamal and Howl");
  assert.equal(v2Mod.v2CastLine({ stars: ["Mei"] }, w), "Mei");
  assert.equal(v2Mod.v2CastLine({ stars: [" ", ""], monster: null }, w), "Your cast and a monster");
  // a name stored in capitals is said in normal capitals; a name with small letters is left exactly as it is
  assert.equal(v2Mod.nameCase("VALENTINA"), "Valentina");
  assert.equal(v2Mod.nameCase("THE GANVE"), "The Ganve");
  assert.equal(v2Mod.nameCase("O'BRIEN-SMITH"), "O'Brien-Smith");
  assert.equal(v2Mod.nameCase("DeShawn"), "DeShawn");
  assert.equal(v2Mod.nameCase("Daniel"), "Daniel");
  // THE PAGE: v2's line, in v2's words, handed in only with v2 — the old line is untouched for everyone else
  const v2line = ui.slice(ui.indexOf("  const roomSummaryV2 = "), ui.indexOf("].join(\" · \") : undefined;", ui.indexOf("  const roomSummaryV2 = ")));
  // (only the people SHOWN — the member's picks; nobody picked: "Auto-cast and The Keeper · Narrated Video", 2026-12-12)
  assert.ok(v2line.includes("{ stars: pickedStars.map((r) => nameCase(r.name)), ...(roomCasting.monster ? { monster: pickedMonster ? nameCase(pickedMonster.name) : null } : {}) },"));
  assert.ok(v2line.includes('{ open: t("Auto-cast"), and: (name) => t("and {name}", { name }), andOpen: t("and an anomaly") },'));
  assert.ok(!v2line.includes("hallFaces"), "never the ones we would cast — they are not shown");
  assert.equal(v2Mod.v2CastLine({ stars: [], monster: "The Keeper" }, { ...w, open: "Auto-cast" }), "Auto-cast and The Keeper");
  assert.ok(!/vs|we pick|we cast|toUpperCase/.test(v2line), "never the old words, never in capitals");
  assert.ok(ui.includes("const hallV2On = !!d.horrorHallV2 && room?.key === \"horror\" && !genreScene;") && ui.includes("v2Summary={roomSummaryV2}"));
  // THE HOUSE says it only with v2 — handed v2's line without v2, it says the page's own line, as before
  assert.ok(view.includes("if (v2 && v2Summary) summary = v2Summary;"));
  const line = (over: Record<string, unknown>) => { const h = draw(over); const a = h.indexOf('<p class="fh-sum" id="fr-sum">'); return h.slice(a, h.indexOf("</p>", a)); };
  assert.ok(line({ v2Summary: "Tunde & Mei and a monster · Narrated Video" }).endsWith(">TEST summary"), "no v2: the page's own line");
  assert.ok(line({ v2: v2Mod.HALL_V2, v2Summary: "Tunde & Mei and a monster · Narrated Video" }).endsWith(">Tunde &amp; Mei and a monster · Narrated Video"));
  for (const k of ["Your cast", "and a monster", "and {name}"]) assert.equal(dict.split("\n  " + JSON.stringify(k) + ": ").length - 1, 5, k);
});

test("A PHONE · THE CAST ROW: the whole cast and the monster side by side — stock actors turn, own characters are portrait cards that turn in depth", () => {
  const stage = (items: unknown[]) => renderToStaticMarkup(React.createElement(v2Mod.CastStage, { items, calm: false, monsterHint: "Pick the monster, or we’ll make one for you", onOpen: nothing, t: say }));
  const html = stage([
    { key: "s0", kind: "star", slot: 0, face: kit("tunde"), ours: true },
    { key: "s1", kind: "star", slot: 1, face: own("me1") },
    { key: "s3", kind: "add", slot: 3, face: null },
    { key: "monster", kind: "monster", slot: "monster", face: null },
  ]);
  assert.ok(html.startsWith('<div class="hv-stage" role="group" aria-label="Who&#x27;s in it" style="--n:4"><div class="hv-stage-row">'), "three cast slots and the monster, four in a row: no scrolling, no arrows");
  // a stock actor TURNS (its own kit's frames), on its pad
  assert.ok(html.includes('class="hv-slide is-star is-turn"') && html.includes('<i class="hv-pad"></i><img class="hv-stage-fig" src="/kits/tunde/s00.webp?v=1" alt="" draggable="false" decoding="sync"/>'));
  // A MEMBER'S OWN CHARACTER (the owner's Daniel, The Ganve): their PORTRAIT, as a card that turns in depth — never their kit, never a turntable
  // A MEMBER'S OWN CHARACTER WITH A KIT turns on it too, full-body (the owner, 2026-12-10: never a floating frame);
  // somebody with NO kit is their portrait as a bust standing on a base
  assert.ok(html.includes('data-slot="1" class="hv-slide is-star is-turn"') && html.includes('<img class="hv-stage-fig" src="/renders/kitme1-s00.webp?v=7"'));
  const noKit = stage([{ key: "s0", kind: "star", slot: 0, face: flat("pal") }]);
  assert.ok(noKit.includes('class="hv-slide is-star is-bust"') && noKit.includes('<span class="hv-bust"><img class="hv-bust-pic" src="/renders/pal.jpg"') && noKit.includes('<i class="hv-standee-base"></i>'));
  assert.ok(!/hv-holo|hv-card/.test(html + noKit), "no framed card anywhere");
  // each keeps its words; the monster tile is in the same row with the step's own line; a place to add someone is a button under it
  assert.ok(html.includes('aria-label="TUNDE — Recommended — tap to change"') && html.includes("<b>TUNDE</b><small>Recommended — tap to change</small>"));
  assert.ok(html.includes('class="hv-slide is-monster"') && html.includes("<b>Add anomaly</b><small>"), "none picked: \"Add anomaly\" (the owner: \"Rename pick your monster to Anomaly\")");
  // (THREE CAST SLOTS + THE MONSTER — the owner, 2026-12-10: the third slot is "+ Add someone" while it is empty)
  assert.ok(html.includes('data-slot="3" class="hv-slide is-add" aria-label="Add cast — Your avatars or ours"') && html.includes('<i class="hv-stage-add">+</i>'));
  assert.ok(html.indexOf('is-add') < html.indexOf('is-monster'), "the monster last");
  assert.ok(!html.includes("hv-stage-go"), "no arrows for four");
  // a portrait whose picture is missing still stands — its kit's first frame, or its initial
  assert.ok(stage([{ key: "s0", kind: "star", slot: 0, face: { id: "x", name: "ZED", spin: { base: "/renders/kitx-", q: "", n: 60, w: 330, h: 900, dir: 1 } } }]).includes('<img class="hv-stage-fig" src="/renders/kitx-s00.webp"'), "a kit with no portrait still stands, turning");
  // more than three: the row scrolls, ‹ › 44 px
  const many = stage([0, 1, 2, 3].map((i) => ({ key: `s${i}`, kind: "star", slot: i, face: kit(["tunde", "mei", "omar", "raj"][i]) })));
  assert.equal(count(many, 'class="hv-slide is-star'), 3, "at most three people on the row");
  // THE HOUSE: the stage for every account that has a cast (own characters too) — the hall's people, a place to add someone, the monster
  const drawn = draw({ v2: v2Mod.HALL_V2 }, { stars: [own("me1"), own("me2"), null, null], auto: null });
  assert.ok(drawn.includes('class="hv-slide is-star is-turn" aria-label="TEST ME1 — Tap to change"') && drawn.includes('class="hv-slide is-star is-turn" aria-label="TEST ME2 — Tap to change"') && drawn.includes('class="hv-slide is-monster"') && drawn.includes('class="hv-slide is-add"'));
  // …the stage on a phone only: compact (~30% of the screen), three across, a pad under each, the chips' row gone
  assert.ok(v2css.includes(".fh.is-v2 .hv-stage{display:none;}"));
  for (const rule of [".fh.is-v2 .fh-castrow{display:none;}", ".fh.is-v2 .hv-stage-row{display:grid;grid-template-columns:repeat(var(--n,3),minmax(0,1fr));gap:8px;}", "height:min(230px,30svh);", ".fh.is-v2 .hv-pad{", ".fh.is-v2 .hv-bust-pic{", "width:44px;height:44px;"]) assert.ok(phoneCss.includes(rule), rule);
  // and STARRING in the hall: who is in it, on the first screen
  // and THE CAST STANDING IN THE HALL (a phone — the owner: "the avatar 3Ds in the top room", never circles): a stock
  // actor is their own turning figure, a member's own a portrait card turning in depth; names at their feet; the monster
  // stays the real shape in the far doorway (it is never one of these)
  const hall = renderToStaticMarkup(React.createElement(v2Mod.HallCast, { items: [{ key: "s0", kind: "star", slot: 0, face: kit("tunde"), ours: true }, { key: "s1", kind: "star", slot: 1, face: own("me1") }, { key: "monster", kind: "monster", slot: "monster", face: null }], calm: false, onOpen: nothing, t: say }));
  assert.ok(hall.startsWith('<div class="hv-hallcast"><p class="hv-step1"') && hall.includes('</p><button type="button" data-slot="0" class="hv-hc is-turn" style="--x:48%;--b:6%;--h:42%;--tx:22.5%;--tb:17%;--th:40%;--i:0;z-index:3" data-fly="l" data-tfly="l" aria-label="TUNDE — Recommended — tap to change">'));
  assert.ok(hall.includes('<img class="hv-stage-fig" src="/kits/tunde/s00.webp?v=1"') && hall.includes('<span class="hv-hc-names" aria-hidden="true"><b class="hv-hc-name" style="--x:48%;--b:6%;--h:42%;--tx:22.5%;--tb:17%;--th:40%"><i class="hv-hc-swap"><svg class="fh-ico" viewBox="0 0 16 16" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M13.5 6.5A5.6 5.6 0 0 0 3 5.5M2.5 9.5A5.6 5.6 0 0 0 13 10.5M13.5 2.5v4h-4M2.5 13.5v-4h4"></path></svg></i>TUNDE</b>'));
  assert.ok(hall.includes('class="hv-hc is-turn"') && hall.includes('<img class="hv-stage-fig" src="/renders/kitme1-s00.webp?v=7"') && hall.includes('</i>TEST ME1</b></span></div>'), "their own kit, full-body, turning");
  assert.equal(count(hall, 'class="hv-hc '), 2, "people only — the monster is in its doorway");
  assert.ok(!/border-radius:50%[^}]*hv-hc|hv-face|hv-starring/.test(v2css), "no circles for people");
  // (the hall's people stand in the slide room — v2's own SlideHall draws them, in the picture's own measure)
  assert.ok(v2src.includes("<HallCast items={items} monster={hallMonster} calm={calm} onOpen={onOpen} t={t} />"));
  assert.ok(view.includes("{hv ? <hv.Feed calm={calm} seen={hallSeen} /> : null}") && view.includes("const hallItems: StageItem[] = room.kind === \"music\" && v2 && casting && stars ? mvItems() : stageItems.length ? [...stageItems.filter((it) => it.kind !== \"add\"), ...figures.filter((f) => f.slot !== null && f.shade)"));
});

test("A PHONE · LOBBY FIRST, THE START PILL SAYS WHAT IT DOES, the tab bar and the helper cat step away — nothing floats over a control", () => {
  // (the slide room on a phone: a little more of it than the old hall — its tall picture needs the height — and still the
  //  idea box above Start on the first screen)
  // (at least 380 px, a short phone too: the cast's line, their names and "Pick your cast" under them)
  for (const rule of [".fh.is-v2 .fh-hall{height:max(46svh,calc((100vw - 32px) * .9 + 62px));}", ".fh.is-v2 .fh-cast .fh-fig{display:none;}", ".fh.is-v2 .fh-title{--top:"]) assert.ok(phoneCss.includes(rule), rule);
  assert.equal(count(v2css, "height:max(46svh,calc((100vw - 32px) * .9 + 62px))"), 1, "one phone hall height, a short phone too");
  // START sits just above the app's tab bar — docked or not
  for (const rule of [".fh.is-v2 .fh-start{height:56px;min-height:56px;", ".fh.is-v2 .fh-start small{flex-basis:100%;", "white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",
    ".fh.is-v2 .fh-startbar{display:flex;flex-direction:column;bottom:calc(81px + env(safe-area-inset-bottom,0px));", ".fh.is-v2[data-v2dock] .fh-startbar{bottom:calc(81px + env(safe-area-inset-bottom,0px));padding-bottom:8px;}"]) assert.ok(phoneCss.includes(rule), rule);
  // START says what pressing it does
  assert.ok(view.includes('<small>{startNote ? startNote : startLabel ? t("Free. Hear it before you make the video") : v2 ? t("Free script first — review before you spend") : t("nothing is spent yet")}</small>'));
  assert.ok(draw({ v2: v2Mod.HALL_V2 }).includes("<small>Free script first — review before you spend</small>") && draw({}).includes("<small>nothing is spent yet</small>"));
  // THE TAB BAR STAYS (the owner, 2026-12-10: "The phone task bar at bottom disappears in horror now also"): nothing in v2
  // hides it; only the helper cat steps away while the studio is on the screen (it would float over START)
  assert.ok(!v2css.includes(".wb-bottom"), "v2 never touches the app's tab bar");
  assert.ok(v2css.includes("@media(max-width:600px){body:has(.fh.is-v2[data-v2dock]) .mm-fab{display:none;}}"));
  const sheet = v2src.slice(v2src.indexOf("export function Sheet("), v2src.indexOf("/** What the house is handed"));
  assert.ok(sheet.includes('root.toggleAttribute("data-v2dock", !!seen[seen.length - 1]?.isIntersecting)') && sheet.includes('root.removeAttribute("data-v2dock");'));
  // the file and the trays: sheets at the foot of a phone; the close is 44 × 44 everywhere
  assert.ok(v2css.includes(".fh.is-v2 .hv-file-x{position:absolute;right:4px;top:4px;width:44px;height:44px;"));
  assert.ok(phoneCss.includes(".fh.is-v2 .hv-file{position:fixed;") && phoneCss.includes(".fh.is-v2 .fh-sec>.fh-tray{position:fixed;"));
  assert.ok(view.includes("{hv && !phone ? fileNode : null}") && view.includes("<v2.Sheet />{phone ? fileNode : null}{trip && hv ? <hv.SlideTrip ") && view.includes("{v2 ? <>{hv ? <hv.TemplateComb "));
  // the slide room's ways out read as BUTTONS: the slide ("View More Horror ›") and the shelf of their films (its count, ›)
  const on = draw({ v2: v2Mod.HALL_V2 });
  // (no films button in the hall — the owner, 2026-12-10: "doesn't need a tab button": they are at the page's foot)
  assert.ok(!on.includes('class="hv-sh-films'));
  assert.ok(on.includes(GO_PILL));
  // the sheets sit just above the tab bar
  assert.ok(phoneCss.includes(".fh.is-v2 .hv-file{position:fixed;z-index:80;left:8px;right:8px;bottom:calc(89px + env(safe-area-inset-bottom,0px));") && phoneCss.includes(".fh.is-v2 .fh-sec>.fh-tray{position:fixed;z-index:80;left:8px;right:8px;bottom:calc(89px + env(safe-area-inset-bottom,0px));"));
});

test("STUPID-PROOF: every step says in one plain line what to do — from the house's own shelf (data, so another house hands in its own)", () => {
  const steps = moreLib.MORE_HORROR.steps;
  assert.deepEqual(steps, { idea: "Type what happens.", tells: "Tap one", cast: "Tap an actor to swap them, or add cast.", monster: "Pick the anomaly, or go without one", length: "Drag to choose how long" });
  const on = draw({ v2: v2Mod.HALL_V2 });
  for (const k of ["idea", "tells"] as const) assert.equal(count(on, `<span class="hv-how">${steps[k]}</span>`), 1, k);
  // (the length is the LAST step now, and its line says what that length is FOR — the owner, 2026-12-15)
  assert.ok(/<div class="fh-sec hv-sec-len">[\s\S]*?<span class="hv-how">(Short|Mid length|Long|Lengthy)[^<]*<\/span>/.test(on));
  // (the cast is the hall’s Step 1: in the studio a plain row, no number, no helper line — the owner’s review, 2026-12-11)
  assert.equal(count(on, `<span class="hv-how">${steps.cast}</span>`), 0);
  assert.ok(on.includes('<div class="fh-lab hv-castlab"><span>Your cast · tap to change</span></div>'));
  // THE ORDER (the owner, 2026-12-15): 02 Type of video, 03 Shape, 04 What happens — drawn in that order by CSS, numbered so here
  assert.deepEqual([...on.matchAll(/<div class="fh-lab"><i>(\d\d)<\/i><(?:label|span)[^>]*>([^<]+)</g)].map((m) => m[1] + " " + m[2]), ["03 What happens?", "02 Type of video", "04 How long?"]);
  // (2026-12-23 — the owner: "Shape needs built into the length slider and removed from the top steps"; the way already chosen: no step of its own)
  assert.ok(on.indexOf('id="fh-shapes"') > on.indexOf('id="fh-len"') && count(on, "data-shape=") === 3);
  const locked = draw({ v2: v2Mod.HALL_V2, lockWay: true });
  assert.ok(!locked.includes("id=\"fh-h-tells\"") && locked.includes("<i>02</i><label") && count(locked, "data-shape=") === 3);
  // …and the engine, where the page offers it: who, how sharp, and what this length comes to
  const eng = draw({ v2: v2Mod.HALL_V2, engines: { value: "a7", onPick: nothing, options: [{ key: "a7", maker: "TEST A", res: "720p", blurb: "TEST blurb", tokens: 60, best: true }, { key: "a10", maker: "TEST A", res: "1080p", blurb: "x", tokens: 110 }, { key: "b10", maker: "TEST B", res: "1080p", blurb: "y", tokens: 120 }] } });
  assert.ok(eng.includes('data-engine="a7" class="fh-shape on" aria-pressed="true"><b>TEST A</b><small>≈ 60 tokens</small>') && eng.includes('data-engine="b10"') && count(eng, "data-res=") === 2 && eng.includes("TEST blurb"));
  assert.ok(!on.includes("data-engine="));
  assert.ok(on.includes(`<small>${steps.monster}</small>`), "the monster's line on its tile");
  for (const k of ["idea", "tells"] as const) assert.ok(view.includes(`{t(v2.shelf.steps.${k})}`), k);
  // a different house's shelf is said instead — nothing about Horror is written in the house
  const other = { ...moreLib.MORE_HORROR, steps: { ...steps, idea: "TEST step line" } };
  assert.ok(draw({ v2: { ...v2Mod.HALL_V2, shelf: other } }).includes('<span class="hv-how">TEST step line</span>'));
  // shown on a phone and a tablet, and on a desktop tall enough to have the room
  assert.ok(v2css.includes("@media(max-width:1023px),(min-height:900px){"));
  // every word in all five languages
  const words = [...Object.values(steps), moreLib.MORE_HORROR.label, moreLib.MORE_HORROR.line, ...moreLib.MORE_HORROR.tiles.flatMap((x) => [x.name, x.line]), "Free script first — review before you spend", "Make a film", "Open"];
  for (const w of words) assert.equal(dict.split("\n  " + JSON.stringify(w) + ": ").length - 1, 5, w);
});

test("MORE IN HORROR: out of the flow — a two-way switch at the top; a calm two-column grid; a category goes back to Make a film, filled in", () => {
  const shelf = moreLib.MORE_HORROR;
  assert.equal(shelf.label, "More in Horror");
  // SEVEN FORMATS (2026-12-12 — the owner: "unique, hard to achieve through the main prompt outcomes"): four cameras, three
  // of its own; no prompts left in the room
  assert.ok(shelf.tiles.length <= moreLib.MORE_MAX && moreLib.MORE_MAX === 7);
  assert.deepEqual(shelf.tiles.map((x) => x.key), ["phone", "camcorder", "house", "doorbell", "vhs", "pov", "exorcism"]);
  assert.deepEqual(moreLib.moreGroups(shelf).map((g) => [g.name, g.tiles.length]), [["Found footage", 4], ["Only here", 3]]);
  assert.ok(!shelf.tiles.some((x) => x.go.kind === "prompt"));
  for (const x of shelf.tiles) {
    assert.ok(x.name.split(" ").length <= 4, x.name);
    // a real picture, or none (a marked placeholder) — never stand-in art
    if (x.still) assert.ok(fs.existsSync(path.join(root, "public", x.still.split("?")[0])), x.still);
    if (x.clip) assert.ok(fs.existsSync(path.join(root, "public", x.clip.split("?")[0])), x.clip);
    // (…or THE DOORBELL, Phase B: built, but nothing of a porch has been filmed for free — its marked frame, live)
    assert.equal(!x.still, !!x.soon, x.key);
  }
  assert.deepEqual(shelf.tiles.filter((x) => x.go.kind === "camera").map((x) => x.go.kind === "camera" && x.go.look), ["phone", "camcorder", "house"]);
  assert.deepEqual(shelf.tiles.filter((x) => x.adult).map((x) => x.key), ["exorcism"]);
  // PREMIUM, NOT THEMED: no channel tags, no static bursts, no over-selling words
  assert.ok(!/hv-ch\b|hv-chan(?!ge)|CH \{|is-flip|setFlip|MoreRow/.test(v2src), "no channels, no burst");
  assert.ok(!/footage, scares|Real-looking/.test(JSON.stringify(shelf)));
  // THE SWITCH: "Make a film | More in Horror" — at the top of the studio (wide) and in the hall's top bar (phone)
  const sw = (more: boolean) => renderToStaticMarkup(React.createElement(v2Mod.ModeSwitch, { more, label: shelf.label, onFilm: nothing, onMore: nothing, t: say }));
  assert.equal(sw(false), '<div class="hv-mode" role="group" aria-label="More in Horror"><button type="button" class="on" aria-pressed="true">Make a film</button><button type="button" aria-pressed="false">More in Horror</button></div>');
  assert.ok(sw(true).includes('<button type="button" class="on" aria-pressed="true">More in Horror</button>'));
  const on = draw({ v2: v2Mod.HALL_V2 });
  // (the switch is gone from the hall AND the studio's heading — the owner: "The toggle at the top for more horror is
  //  obsolete"; the tunnel is the way in, #more-horror still links; the categories' own wing keeps it, to come back)
  assert.equal(count(on, '<div class="hv-mode"'), 0, "no switch on the page");
  assert.ok(view.includes("{hv ? <hv.Feed calm={calm} seen={hallSeen} /> : null}"));
  assert.ok(!view.includes("modeSwitch") && !view.includes("<v2.ModeSwitch"), "the studio's heading has no switch");
  for (const rule of [".fh.is-v2 .fh-hall .hv-mode{display:none;}", ".fh.is-v2 .fh-hall .hv-mode{display:inline-flex;position:absolute;z-index:7;top:14px;right:12px;}"]) assert.ok(v2css.includes(rule), rule);
  // the hall's left door: no "More" words of its own (the switch says it) — it still opens the view on a wide screen
  assert.ok(v2css.includes(".fh.is-v2 .fh-d-ff .fh-sign{display:none;}"));
  assert.ok(view.includes("{cams.length || hv ? ("));
  // THE VIEW: a calm two-column grid of poster cards — a picture, the name, one plain line; the cameras only where offered
  const wing = (cams: unknown[]) => renderToStaticMarkup(React.createElement(v2Mod.MoreWing, { shelf, cams, calm: false, onPrompt: nothing, onCamera: nothing, onFilm: nothing, t: say }));
  const w = wing([]);
  // A MEMBER (no camera links — not an operator): today's room exactly, the old six (five without the cameras), no groups
  assert.ok(w.includes('<header class="hv-more-head"><h2>More in Horror</h2><p>Ready-made starting points. Tap one to begin.</p></header>'));
  assert.equal(count(w, 'class="hv-tile"'), 5);
  assert.ok(w.includes("<b>Under the bed</b><small>A classic bedtime fear</small>") && !w.includes("hv-more-group") && !w.includes("is-soon"));
  assert.equal(w, renderToStaticMarkup(React.createElement(v2Mod.MoreWing, { shelf: moreLib.MORE_HORROR_CLASSIC, cams: [], calm: false, onPrompt: nothing, onCamera: nothing, onFilm: nothing, t: say })));
  // AN OPERATOR: the seven formats, in their two groups
  const withCams = wing([{ key: "phone", name: "Phone", still: "/landing/ff-way-phone.jpg", clip: "/landing/ff-way-phone.mp4", href: "/web/found-footage?camera=phone" }, { key: "camcorder", name: "Camcorder", still: "/landing/ff-way-camcorder.jpg", clip: "/landing/ff-way-camcorder.mp4", href: "/web/found-footage?camera=camcorder" }, { key: "house", name: "House cam", still: "/landing/ff-cam-house.jpg", clip: "/landing/ff-cam-house.mp4", href: "/web/found-footage?camera=house" }]);
  assert.ok(withCams.includes('<header class="hv-more-head"><h2>More in Horror</h2><p>Formats you can only make here.</p></header>'));
  assert.ok(withCams.includes('<h3 class="hv-more-gname">Found footage</h3>') && withCams.includes('<h3 class="hv-more-gname">Only here</h3>'));
  assert.ok(withCams.includes('<a data-more="phone" class="hv-tile" href="/web/found-footage?camera=phone">') && withCams.includes('href="/web/found-footage?camera=camcorder"') && withCams.includes('href="/web/found-footage?camera=house"'));
  assert.equal(count(withCams, 'class="hv-tile is-soon"'), 1, "only the exorcism waits (VHS, the doorbell and the POV are built)");
  assert.ok(withCams.includes('href="/web/found-footage?camera=pov"'));
  assert.ok(withCams.includes('href="/web/found-footage?camera=doorbell"'));
  assert.ok(v2css.includes(".fh.is-v2 .hv-more-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px 12px;"));
  // A CATEGORY TAKEN: back to Make a film, its idea in the box, its telling picked, the box scrolled to and lightly marked
  // (the studio's own ping); the cameras keep their own page
  assert.ok(view.includes("if (go.kind !== \"prompt\") return;"));
  assert.ok(view.includes("if (x.go.kind === \"cameras\") { setMoreCams(true); openWing(\"ff\"); return; }") && view.includes("onTopic(t(go.idea));") && view.includes("if (room.options.some((op) => op.key === go.pick)) onPick(go.pick);") && view.includes("goTo(\"#fr-idea\");"));
});

test("LIVE CARDS, NO SHIMMER: every telling plays its film while the cards are on screen — no sweep, no scanline, no band anywhere in v2", () => {
  // (a WIDE screen: the picture cards, every one playing; a phone: three plain chips — see HOW IT'S TOLD, SIMPLIFIED)
  // (2026-12-11: a phone shows LIVE cards too — three across, each playing its sample)
  assert.ok(view.includes('<span className="fh-vid"><img className="fh-vid-pic" src={p.pic}') && !view.includes("{v2 && phone ? null : <span className=\"fh-vid\">"));
  assert.ok(view.includes("const plays = v2 ? tellsSeen : live;"));
  assert.ok(view.includes("<HouseClip src={clip.src} poster={clip.poster} live={plays} calm={calm} />"), "muted, inline, looping (HouseClip) — and stills under less motion (its calm)");
  assert.ok(!view.includes("setCentred"));
  assert.ok(view.includes("onClick={() => onPick(p.key)}"), "a tap picks it, as before");
  // NO SHIMMER: the house's sweep is off in v2, and v2 draws no scanlines, no rolling band
  assert.ok(v2css.includes(".fh.is-v2 .fh-scan{display:none;}"));
  assert.ok(!/repeating-linear-gradient|hv-roll|hvRoll/.test(v2css), "no scanline stripes, no rolling band");
  // NO WHITE LINE: each sample's bright door edge is framed out of its card
  for (const [k, w] of [["still", "width:148%;left:-48%;"], ["told", "width:182%;left:0;"], ["acted", "width:116%;left:0;"]] as const) assert.ok(v2css.includes(`.fh.is-v2 .fh-tell[data-pick=${k}] .fh-vid>img,.fh.is-v2 .fh-tell[data-pick=${k}] .fh-vid>video{${w}`), k);
  // a 10 ms tick under a finger that picks — a phone only
  const sheet = v2src.slice(v2src.indexOf("export function Sheet("), v2src.indexOf("/** What the house is handed"));
  assert.ok(sheet.includes('if (!window.matchMedia?.("(pointer: coarse) and (max-width: 600px)").matches) return;') && sheet.includes("navigator.vibrate?.(10);"));
});

test("SURPRISE ME, FRESH EVERY TAP: large pools combined into one sentence, fitted to the cast, never repeated this visit", () => {
  const pools = surpriseLib.SURPRISE_POOLS.horror;
  // the pools: ≥30 people, ≥30 places, ≥40 things going wrong — the same shape any genre can fill
  const who = [...pools.who[1], ...pools.who[2], ...pools.who[3]];
  assert.ok(who.length >= 30 && pools.who[2].length >= 30, `who ${who.length}`);
  assert.ok(pools.where.length >= 30, `where ${pools.where.length}`);
  assert.ok(pools.what.length >= 40, `what ${pools.what.length}`);
  for (const list of [who.map((x) => x.text), pools.where.map((x) => x.text), pools.what.map((x) => x.text)]) assert.equal(new Set(list).size, list.length, "no entry twice");
  // realistic and unsettling, never gory, no franchise
  const all = [...who, ...pools.where, ...pools.what].map((x) => x.text).join(" | ").toLowerCase();
  for (const bad of ["blood", "gore", "corpse", "dismember", "stab", "kill", "murder", "slaughter", "torture", "freddy", "jason", "chucky", "pennywise", "annabelle", "conjuring", "saw "]) assert.ok(!all.includes(bad), bad);
  for (const p of pools.where) assert.ok(/^(at|in|on|by) /.test(p.text), p.text);
  // COHERENT (the review of 2026-12-10: "nonsense" combinations): every place has a kind with people and happenings that
  // fit it, for every cast size — and every idea is a fitting place, people who would be there, and something that could happen there
  for (const p of pools.where) for (const n of [1, 2, 3] as const) assert.ok(pools.who[n].some((w) => w.kinds.includes(p.kind)) && pools.what.some((x) => x.kinds.includes(p.kind)), `${p.text} (${n})`);
  for (const x of [...who, ...pools.what]) assert.ok(x.kinds.length > 0 && x.kinds.every((k) => pools.where.some((p) => p.kind === k)), x.text);
  // every tap a different sentence — 300 taps, none the same — and the wording fits how many are in it
  let seed = 7;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const seen: string[] = [];
  const said = new Set<string>();
  for (let i = 0; i < 300; i++) {
    const r = surpriseLib.surpriseIdea(pools, { people: 2, seen }, rand);
    assert.ok(!said.has(r.idea), `repeated on tap ${i}: ${r.idea}`);
    said.add(r.idea); seen.push(r.key);
    assert.ok(/^[A-Z].+\.$/.test(r.idea) && r.idea.length < 260, r.idea);
    assert.ok(pools.who[2].some((w) => r.idea.toLowerCase().includes(w.text.toLowerCase())), `two people: ${r.idea}`);
    assert.ok(surpriseLib.surpriseFits(pools, r.key), `does not fit: ${r.idea}`);
  }
  // never the same "what goes wrong" twice in a row
  for (let i = 1; i < seen.length; i++) assert.notEqual(seen[i].split("|")[2], seen[i - 1].split("|")[2]);
  const one = surpriseLib.surpriseIdea(pools, { people: 1, seen: [] }, rand);
  assert.ok(pools.who[1].some((w) => one.idea.toLowerCase().includes(w.text.toLowerCase())) && surpriseLib.surpriseFits(pools, one.key), one.idea);
  const three = surpriseLib.surpriseIdea(pools, { people: 3, seen: [] }, rand);
  assert.ok(pools.who[3].some((w) => three.idea.toLowerCase().includes(w.text.toLowerCase())) && surpriseLib.surpriseFits(pools, three.key), three.idea);
  // THE PAGE: where the room has pools (Horror in the hall v2) the idea is fresh every tap, remembered for the visit
  const sur = ui.slice(ui.indexOf("  const surpriseRoom = () => {"), ui.indexOf("  };", ui.indexOf("  const surpriseRoom = () => {")));
  // (2026-12-12: as many people as he has PICKED; nobody picked — one, two or three, a fresh number every tap; and the v2 hub's cast is left alone)
  assert.ok(sur.includes("const fresh = pools ? surpriseIdea(pools, { people: storyPick.filter(Boolean).length || 1 + Math.floor(Math.random() * 3), seen: surpriseSeen.current }, Math.random)"));
  // (2026-12-14: …and outside v2 only a cast nobody chose is dealt over — film-rooms.ts → surpriseDeals)
  assert.ok(sur.includes("if (!hallV2On && surpriseDeals(storyPick, surpriseDealt.current)) { surpriseDealt.current = deal.cast; setStoryPick(deal.cast); }"));
  assert.ok(sur.includes("surpriseSeen.current = [...surpriseSeen.current, fresh.key].slice(-SURPRISE_MEMORY);"));
  // …and the new words land with a tiny crisp swap (never under less motion, only when they really changed)
  const sheet = v2src.slice(v2src.indexOf("export function Sheet("), v2src.indexOf("/** What the house is handed"));
  assert.ok(sheet.includes('if (!(e.target as Element | null)?.closest?.(".fh-surprise")) return;') && sheet.includes('if (box.value === was || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;'));
  assert.ok(v2css.includes(".fh.is-v2 .fh-idea.hv-swap{animation:hvSwap .2s"));
});

test("GROUNDED: the hall's people stand ON the floor — feet on the floor line, a contact shadow, nearer lower and bigger; portraits as standees", () => {
  const spots = (n: number) => { const html = renderToStaticMarkup(React.createElement(v2Mod.HallCast, { items: Array.from({ length: n }, (_, i) => ({ key: `s${i}`, kind: "star", slot: i, face: kit(["tunde", "mei", "omar"][i]) })), calm: false, onOpen: nothing, t: say })); return [...html.slice(0, html.indexOf("hv-hc-names")).matchAll(/--b:(\d+)%;--h:(\d+)%/g)].map((m) => [Number(m[1]), Number(m[2])]); };
  for (const n of [1, 2, 3]) {
    const s = spots(n);
    assert.equal(s.length, n);
    // ONE LINE, ONE SCALE (the owner, 2026-12-10: "We don't need different depths")
    for (let i = 1; i < s.length; i++) assert.ok(s[i][0] === s[0][0] && s[i][1] === s[0][1], `one foot line, one height (${n})`);
  }
  // three of them, and the monster stays in its doorway
  assert.equal(spots(3).length, 3);
  // IN THE WATER (the slide room): a soft ripple round the feet and the reflection under them — never a hard shadow
  for (const rule of [".fh.is-v2 .hv-hc{position:absolute;left:var(--x);bottom:var(--b);height:var(--h);", ".fh.is-v2 .hv-hc-ripple{", ".fh.is-v2 .hv-hc-refl{position:absolute;left:50%;top:100%;height:100%;", "scale:1 -1;", ".fh.is-v2 .hv-hc .hv-stage-fig{bottom:-3.5%;height:100%;", ".fh.is-v2 .hv-standee-base{", ".fh.is-v2 .hv-hc{left:var(--tx);bottom:var(--tb);height:var(--th);}"]) assert.ok(v2css.includes(rule), rule);
  assert.ok(!v2css.includes("hv-hc-floor"), "no contact shadow");
  // …and the phone's spots keep the same rule — one line, one height, the monster's too
  for (const room of ["wide", "tall"] as const) for (const n of [1, 2, 3]) for (const s of [...v2Mod.HALL_SPOTS[room][n], v2Mod.MONSTER_SPOT[room]]) assert.ok(s.b === v2Mod.HALL_SPOTS[room][3][0].b && s.h === v2Mod.HALL_SPOTS[room][3][0].h, `${room} ${n}`);
  const card = renderToStaticMarkup(React.createElement(v2Mod.HallCast, { items: [{ key: "s0", kind: "star", slot: 0, face: own("me1") }], calm: false, onOpen: nothing, t: say }));
  assert.ok(card.includes('class="hv-hc is-turn"'), "their own kit stands and turns");
  const bust = renderToStaticMarkup(React.createElement(v2Mod.HallCast, { items: [{ key: "s0", kind: "star", slot: 0, face: flat("pal") }], calm: false, onOpen: nothing, t: say }));
  assert.ok(bust.includes('class="hv-hc is-bust"') && bust.includes('<span class="hv-bust"><img class="hv-bust-pic" src="/renders/pal.jpg"') && bust.includes('<i class="hv-standee-base"></i>'), "no kit: a bust on its base, on the floor");
  assert.ok(v2css.includes("mask-composite:intersect;border-radius:46% 46% 0 0 / 30% 30% 0 0;"), "a soft-edged bust standing on its base, not a frame");
});

/* ---- 2026-12-10, the owner: "What if we just made it travel into a page menu?" — THE SLIDE ---- */
const slideSrc = v2src.slice(v2src.indexOf("export function SlideHall("), v2src.indexOf("/** THE POOL ROOM AT THE END OF THE SLIDE"));
const tripSrc = v2src.slice(v2src.indexOf("export function SlideTrip("), v2src.indexOf("/** THE FEED"));

test("THE SLIDE IS THE BUTTON: \"View More Horror ›\" — a real button, ≥ 44 px, keyboard-reachable; nothing covers it; the switch stays as the fallback", () => {
  const on = draw({ v2: v2Mod.HALL_V2 });
  // THE LABEL IS PAINTED IN THE PHOTO (the owner's FINAL call, 2026-12-11: the pill, the signs, the inlay, the decal, the
  // chip and the written-on words all turned down — red "MORE HORROR" and a red arrow are IN the hall's stills): nothing
  // is drawn over the picture; the way in is a clear button, its name said in words, in every language
  assert.ok(!/export const (SIGN|LOOK)\b|SCRAWL|hv-scrawl|hv-sign-|hv-inlay|hv-decal|PILL_AT|SCRATCH_ARROW|Permanent\+Marker/.test(v2src), "no label drawn over the hall");
  assert.ok(on.includes(GO_PILL));
  assert.equal(v2Mod.GO_NAME, "More horror — ready-made starting points");
  assert.ok(slideSrc.includes('const sign = <button type="button" className="hv-sh-go" aria-haspopup="dialog" aria-label={t(GO_NAME)} onClick={go} onPointerDown={press}><span className="hv-sh-cta" aria-hidden="true"><i />{t("Tap here")}</span></button>;'));
  assert.ok(!/Scare starters/.test(v2src + view), "\"Scare starters\" is gone");
  for (const w of [v2Mod.GO_NAME, "More horror", "Formats you can only make here.", "Found footage", "Only here", "Coming soon", "Preview coming"]) assert.equal(dict.split("\n  " + JSON.stringify(w) + ": ").length - 1, 5, w);
  for (const w of ["Scare starters", "Scare starters — ride the slide", "Tap one to start your film."]) assert.ok(!dict.includes("\n  " + JSON.stringify(w) + ": "), w);
  // THE TUNNEL IS THE BUTTON ("make the tunnel clickable"): the clear button over the painted words and the hole (the
  // phone's ≥ 64 px across: 28.5% of the picture), and the wide room's upper chute and painted arrow take a tap too — the finger's,
  // not a second stop for the keyboard
  assert.ok(v2css.includes(".fh.is-v2 .hv-sh-go{position:absolute;z-index:5;left:68%;top:9%;width:24%;height:38%;") && v2css.includes(".fh.is-v2 .hv-sh-go{left:66%;top:12%;width:33%;height:40%;}"));
  assert.ok(!v2src.includes("hv-sh-chute"), "the lower chute stands behind the cast — no tap of its own");
  for (const c of ["hv-sh-slide", "hv-sh-arrow"]) assert.ok(on.includes(`<button type="button" class="${c}" tabindex="-1" aria-hidden="true"></button>`), c);
  assert.ok(v2css.includes(".fh.is-v2 .hv-hallcast{position:absolute;z-index:3;"));
  // NOTHING OVER THE PICTURE AT REST — no ring, no halo (the owner, 2026-12-11, of the ring round the hole: "looks
  // poop, remove it"); over the way in (a pointer, the keyboard, a finger going down) the tunnel, the words and the arrow
  // brighten a touch, ring-free; the keyboard gets the standard focus outline on the target
  assert.ok(!/hv-sh-glow|hv-rim|scale:1\.04/.test(v2src), "no ring, no rim glow, no swell");
  assert.ok(on.includes('<img class="hv-sh-lit" src="/film-rooms/horror-house-hall-tall.jpg?v=1"'));
  assert.ok(v2css.includes("opacity:0;--lit:radial-gradient(") && v2css.includes("filter:brightness(1.1) saturate(1.1);"), "at rest: nothing; lit: a touch brighter");
  assert.ok(v2css.includes("@media(hover:hover){.fh.is-v2 .hv-sh:has(.hv-sh-go:hover) .hv-sh-lit,") && v2css.includes(".fh.is-v2 .hv-sh.is-press .hv-sh-lit{opacity:1;}"));
  assert.ok(v2css.includes(".fh.is-v2 .hv-sh-go:focus-visible{outline:2px solid var(--hv-acc);outline-offset:-3px;}"), "the keyboard's focus outline");
  assert.ok(slideSrc.includes('b.classList.add("is-press");') && slideSrc.includes('window.setTimeout(() => b.classList.remove("is-press"), 120);'), "a finger: ~120 ms");
  // THE HOUSE'S NAME, BACK ACROSS THE TOP — the old hall's lettering, and it goes with the ride
  assert.ok(on.includes('<div class="hv-sh-title" aria-hidden="true" style="--n:6"><b>Horror</b></div>') && view.includes("<hv.SlideHall calm={calm} t={t} title={name} onOpen={openItem}"));
  // …BIGGER ("Top HORROR needs to be bigger"): ~1.7×, across the top on a wide hall, on its own line under "‹ Movies" on
  // a phone; a longer word steps down to fit; the STEP 1 panel stands under it
  assert.ok(v2css.includes(".fh.is-v2 .hv-sh{--tf:clamp(34px,11cqw,88px);--tt:12px;--tw:min(56cqw,520px);}") && v2css.includes("  .fh.is-v2 .hv-sh{--tf:clamp(36px,14cqw,72px);--tt:60px;--tw:min(62cqw,420px);}"));
  assert.ok(v2css.includes("font-size:min(var(--tf),calc(var(--tw) / (var(--n,6) * .74)));") && v2css.includes("top:calc(var(--tt) + var(--tf) * .82 + 10px - (100cqh - var(--pw) / var(--ar)) * var(--ay));"));
  assert.ok(v2css.includes(".fh.is-v2[data-v2ride] .hv-sh-title{opacity:0;}"));
  // NOBODY STANDS ON THE HOLE: every spot, its figure's body (about a quarter of its height across), left of the hole
  // (wide 79% — the picture stands on its right edge now, for the painted arrow, so the line sits by the slide's foot)
  // or the slide's foot (tall 52%), and apart from the monster
  for (const room of ["wide", "tall"] as const) for (const n of [1, 2, 3]) for (const s of v2Mod.HALL_SPOTS[room][n]) {
    const half = (s.h * (room === "wide" ? 906 / 1600 : 1200 / 900) * 0.27) / 2;
    assert.ok(s.x + half < (room === "wide" ? 79 : 64), `${room} ${n}: ${s.x} on the slide`);
    assert.ok(s.x + half < v2Mod.MONSTER_SPOT[room].x - half - (room === "wide" ? 4 : 10), `${room} ${n}: ${s.x} by the monster`);
  }
  assert.ok(!v2css.includes("hv-sh-door{") && !v2css.includes("hv-sh-monlab{"), "the doorway is plain dark — no figure, no button");
  // the house: the slide's tap goes to v2 — it rides, and its end opens the menu; the switch is still both "Make a film" and "More in Horror"
  assert.ok(view.includes("onRide={() => { setFile(null); setTray(null); }} onApproach={(ms) => setTrip({ entry: \"ride\", approach: ms })}") && view.includes("onSlide={(entry) => { setFile(null); setTray(null); setTrip({ entry, approach: 0 }); }} />"));
  assert.equal(count(on, '<button type="button" aria-pressed="false">More in Horror</button>'), 0, "no switch — the tunnel is the way in");
  // EVERY DESKTOP IS THE APPROVED 1280 × 800 VIEW: the hall's column a little narrower than tall (.94), so the tall
  // picture's cut keeps it all in frame — measured in the harness at 1366, 1440 and 1920
  assert.ok(v2css.includes("@media(min-width:1024px){\n  .fh.is-v2{grid-template-columns:minmax(0,calc(max(560px,100vh - var(--fh-top)) * .94)) minmax(520px,1fr);}") && !v2css.includes("* 1.24))"));
  // …and NAMES are never behind somebody: a layer of their own, over everyone
  assert.ok(v2css.includes(".fh.is-v2 .hv-hc-names{position:absolute;z-index:4;inset:0;pointer-events:none;}") && v2css.includes(".fh.is-v2 .hv-hc-name{position:absolute;left:var(--x);top:calc(100% - var(--b) + 6px);"));
  for (const w of ["View More Horror", "Back"]) assert.equal(dict.split("\n  " + JSON.stringify(w) + ": ").length - 1, 5, w);
});

test("TAP → RIDE → THE DARK ROOM: the still becomes the ride where it stands, the cast fly past, inside the tube it grows to the whole screen, and its last frame is the menu's room", () => {
  // which ride: the one whose first frame IS the room on the screen (the green ride: 5 s, the hall → up the slide → through the hole → the dark room)
  assert.equal(v2Mod.rideClip(true), "/film-rooms/horror-slide-ride-tall.mp4");
  assert.equal(v2Mod.rideClip(false), "/film-rooms/horror-slide-ride.mp4");
  assert.ok(slideSrc.includes("setClip({ src: rideClip(SLIDE_TALL), tall: SLIDE_TALL });"), "every screen rides the tall film");
  // fetched as soon as the room is up (preload="auto"), muted, inline — never under less motion; kept after a ride
  assert.ok(slideSrc.includes('if (calm || reducedNow() || typeof window === "undefined" || !window.matchMedia) return;'));
  // THE STILL BECOMES THE FILM WHERE IT STANDS: the ride's box (over the page) is cut to the hall, its picture laid on the
  // hall's picture; the wide room's box IS the ride's frame (1600 × 906)
  assert.ok(v2css.includes(".fh.is-v2 .hv-sh-plate{position:absolute;--ar:1.766;") && v2Mod.RIDE_AR.wide === 1600 / 906 && v2Mod.RIDE_AR.tall === 0.75);
  assert.ok(slideSrc.includes("rb.style.clipPath = inset;") && slideSrc.includes("Object.assign(rp.style, { left: `${p.left - scr.left}px`, top: `${p.top - scr.top}px`, width: `${p.width}px`, height: `${p.height}px` });"));
  assert.ok(v2css.includes(".fh.is-v2.hv-ridebox .hv-rb-film{opacity:0;}") && v2css.includes(".fh.is-v2.hv-ridebox.is-flying .hv-rb-film{opacity:1;}"), "shown the moment it plays");
  // …the cast copied in at the very turn they stand at
  assert.ok(slideSrc.includes('c.querySelectorAll<HTMLImageElement>(".hv-stage-fig,.hv-hc-refl").forEach((img) => { img.src = fig.currentSrc || fig.src; });'));
  // INSIDE THE TUBE it grows from the hall to the whole screen, ending exactly where the room's still stands
  assert.deepEqual(v2Mod.GROW, { wide: [0.6, 2.3], tall: [0.6, 2.3] }, "over the water and up the slide — the screen is filled before the camera enters the hole (~2.3 s)");
  for (const f of ["horror-slide-ride.mp4", "horror-slide-ride-tall.mp4"]) assert.ok(fs.existsSync(path.join(root, "public", "film-rooms", f)), f);
  assert.ok(slideSrc.includes('anims.push(rb.animate([{ clipPath: inset }, { clipPath: "inset(0px 0px 0px 0px)" }], { duration: ms, easing: ease, fill: "forwards" }));'));
  // the tap: rides (every tap), marks the house so every word and control steps aside within 200 ms; the room at the film's own end (its length less 0.05 s) or its ended
  assert.ok(slideSrc.includes("if (!v || !rb || !rp || !hall || !pl || !clip || ride !== \"off\" || !rideFirst({ calm, reduced: reducedNow() })) { onSlide(\"fade\"); return; }"));
  assert.ok(slideSrc.includes('root.toggleAttribute("data-v2ride", ride !== "off");'));
  assert.ok(v2css.includes(".fh.is-v2[data-v2ride] .fh-back,.fh.is-v2[data-v2ride] .fh-hall .hv-mode,.fh.is-v2[data-v2ride] .hv-sh-films,.fh.is-v2[data-v2ride] .hv-sh-door,.fh.is-v2[data-v2ride] .hv-sh-slide,.fh.is-v2[data-v2ride] .hv-sh-go,.fh.is-v2[data-v2ride] .hv-step1,.fh.is-v2[data-v2ride] .hv-hc-pick,.fh.is-v2[data-v2ride] .hv-hc-name"));
  assert.ok(v2css.includes("transition:opacity .18s ease-out;"));
  assert.ok(Math.abs(v2Mod.arriveAt(4.6) - 4.55) < 1e-9 && Math.abs(v2Mod.arriveAt(5.5) - 5.45) < 1e-9 && v2Mod.arriveAt(NaN) === Infinity, "the film's own length less a hair — read from the film, never written down");
  assert.ok(slideSrc.includes('const end = arriveAt(v.duration);') && slideSrc.includes('if (v.currentTime >= end) { arrive("ride"); return; }') && slideSrc.includes('v.addEventListener("ended", ended);') && slideSrc.includes('const stall = window.setTimeout(() => arrive(grown ? "ride" : "fade"), STALL_MS);'));
  assert.ok(slideSrc.includes('if (pr && typeof pr.catch === "function") pr.catch(() => arrive("fade"));'), "a film that will not play: straight to the room");
  // TAP TO SKIP: a tap anywhere on the ride jumps to the room (its picture and cast are inert — the tap is the box's)
  assert.ok(slideSrc.includes("onClick={() => skip.current()}") && slideSrc.includes('skip.current = () => arrive("fade");') && slideSrc.includes('rplate.current?.setAttribute("inert", "")'));
  assert.ok(view.includes("{trip && hv ? <hv.SlideTrip calm={calm} entry={trip.entry} approach={trip.approach} "));
  // THE FLY-PAST: over 1.2 s, ease-in, to 2.2×, each off its own side (the centre off its nearer side, a little down), gone in the last 0.3 s
  assert.equal(v2Mod.FLY_S, 1.2);
  assert.deepEqual([10, 41, 45, 50, 55, 59, 90].map(v2Mod.flyWay), ["l", "l", "cl", "cr", "cr", "r", "r"]);
  for (const w of ["L", "R", "CL", "CR"]) assert.ok(new RegExp(`@keyframes hvFly${w}\\{from\\{translate:-50% 0;scale:1;\\}to\\{translate:[-\\d]+% \\d+%;scale:2\\.2;\\}\\}`).test(v2css), w);
  assert.ok(v2css.includes(".fh.is-v2.hv-ridebox.is-flying .hv-hc[data-fly=l]{animation:hvFlyL .48s ease-in both,hvFlyOut .12s linear .36s both;}"), "the fly-past: 1.2 clip-seconds at 2.5×");
  assert.ok(v2css.includes(".fh.is-v2.hv-ridebox.is-flying .hv-hc[data-tfly=cr]{animation:hvFlyCR .48s ease-in both,hvFlyOut .12s linear .36s both;}"));
  // the ride's last frame and the room's still are the same picture (measured: PSNR ~51 dB); the room is over the ride
  assert.ok(v2css.includes(".fh.is-v2.hv-ridebox{position:fixed;inset:0;z-index:2147482999;") && v2css.includes(".fh.is-v2.hv-trip{position:fixed;inset:0;z-index:2147483000;"));
});

test("EVERY TAP RIDES (the owner, 2026-12-10: \"play every click\"), NEVER UNDER LESS MOTION: no visit memory, the film kept and rewound", () => {
  assert.equal(v2Mod.rideFirst({ calm: false, reduced: false }), true);
  assert.equal(v2Mod.rideFirst({ calm: false, reduced: true }), false, "less motion: no ride");
  assert.equal(v2Mod.rideFirst({ calm: true, reduced: false }), false, "a held photograph: no ride");
  assert.ok(!/sessionStorage|rideSeen|markRide|RIDE_KEY/.test(slideSrc), "nothing remembers a ride: the next tap rides again");
  // after a ride the film is rewound and KEPT (never dropped), so a second tap plays at once
  assert.ok(slideSrc.includes('const settleFn = () => { v.pause(); try { v.currentTime = 0; } catch { /* not loaded */ } anims.forEach((a) => a.cancel()); rb.style.clipPath = ""; Object.assign(rp.style, { left: "", top: "", width: "", height: "" }); setRide("off"); };'));
  assert.ok(!slideSrc.includes("setClip(null)"));
});

test("THE DARK ROOM IS THE MENU: the room's still exactly where the ride left it, a scrim, the categories fading in around the bulb a card at a time, \"‹ Back\"; a card is the switch's own", () => {
  const taken: unknown[] = [];
  const trip = (cams: unknown[] = [], entry?: string) => renderToStaticMarkup(React.createElement(v2Mod.SlideTrip, { calm: false, entry, shelf: moreLib.MORE_HORROR, cams, onPrompt: (x: unknown) => taken.push(x), onCamera: nothing, onClose: nothing, t: say }));
  const html = trip();
  // the room: its own still — wide, or the phone's (the same media as the ride's choice) — then a scrim, then the menu
  assert.ok(html.startsWith('<div class="fh is-v2 hv-trip is-fade" role="dialog" aria-modal="true" aria-label="More horror"><span class="hv-room" aria-hidden="true"><img class="hv-room-pic" src="/film-rooms/horror-house-room-tall.jpg?v=1" alt="" draggable="false"/></span><i class="hv-room-scrim" aria-hidden="true"></i><div class="hv-menu"><div class="hv-menu-in"><button type="button" class="hv-menu-back"><span aria-hidden="true">‹</span> Back</button>'));
  assert.ok(trip([], "ride").startsWith('<div class="fh is-v2 hv-trip is-ride is-roomwait"'), "out of the ride: the room is already there (the film's last frame until the still has loaded) — only the cards fade in");
  // (2026-12-29, HOUSE_STILL: the room is the house living room, at rest — no water, no sky, drawn over it)
  for (const f of ["horror-house-hall.jpg", "horror-house-hall-tall.jpg", "horror-house-room.jpg", "horror-house-room-tall.jpg"]) assert.ok(fs.existsSync(path.join(root, "public", "film-rooms", f)), f);
  assert.equal(v2Mod.HOUSE_STILL, true);
  for (const f of ["horror-pool-room.jpg", "horror-pool-room-tall.jpg"]) assert.ok(fs.existsSync(path.join(root, "public", "film-rooms", f)) && fs.statSync(path.join(root, "public", "film-rooms", f)).size < 200_000, f);
  // placed as the ride's last frame: the still (the ride's own last frame) covering the screen, centred — the very rule
  // the ride's growth ends on
  assert.ok(v2css.includes(".fh.is-v2.hv-trip .hv-room-pic{position:absolute;inset:0;width:100%;height:100%;display:block;object-fit:cover;"), "the still IS the ride's last frame, whatever its size: it covers the screen, centred");
  assert.ok(slideSrc.includes("v.videoWidth && v.videoHeight ? v.videoWidth / v.videoHeight : clip.tall ? RIDE_AR.tall : RIDE_AR.wide"), "the ride's growth ends on the film's own shape, read from it");
  // WORDS THAT READ ON A BRIGHT ROOM AS ON A DARK ONE: dark glass cards, a scrim of its own behind the title, a dark Back
  assert.ok(v2css.includes(".fh.is-v2.hv-trip .hv-menu-head::before{") && v2css.includes("color:#eef2fa;background:rgba(3,8,14,.5);"));
  assert.deepEqual(v2Mod.coverRect(390, 844, 900 / 1200), { left: -121.5, top: 0, width: 633, height: 844 });
  assert.deepEqual(v2Mod.coverRect(1600, 400, 1600 / 906), { left: 0, top: -253, width: 1600, height: 906 });
  assert.ok(slideSrc.includes("const end = coverRect(scr.width, scr.height, v.videoWidth && v.videoHeight ? v.videoWidth / v.videoHeight : clip.tall ? RIDE_AR.tall : RIDE_AR.wide);"));
  // A MEMBER (no camera links): the room exactly as it is live today — the old grid, five starting points, no groups
  assert.ok(html.includes('<div class="hv-menu-in"><button type="button" class="hv-menu-back">'));
  assert.ok(html.includes('<header class="hv-menu-head"><h2>More horror</h2><p>Ready-made starting points. Tap one to begin.</p></header>'));
  assert.equal(count(html, 'class="hv-mcard"'), 5, "the cameras only where offered");
  assert.ok(html.includes('<div class="hv-menu-grid"><button type="button" data-more="jump" class="hv-mcard" style="--k:0">'));
  assert.ok(html.includes('<button type="button" data-more="bed" class="hv-mcard" style="--k:1"><span class="hv-mcard-pic"><img src="/landing/ff-scare-bed.jpg"') && html.includes("<b>Under the bed</b><small>A classic bedtime fear</small>"));
  assert.ok(!/hv-menu-group|is-soon|hv-mk|is-grouped/.test(html));
  assert.equal(moreLib.MORE_HORROR.memberShelf, moreLib.MORE_HORROR_CLASSIC);
  assert.deepEqual(moreLib.MORE_HORROR_CLASSIC.tiles.map((x) => x.key), ["cameras", "jump", "bed", "smile", "stairs", "knock"]);
  for (const x of moreLib.MORE_HORROR_CLASSIC.tiles) assert.ok(x.still && fs.existsSync(path.join(root, "public", x.still)), x.key);
  // (the grouped room's own rules never reach today's room)
  assert.ok(v2css.includes(".fh.is-v2.hv-trip .hv-menu-group .hv-mcard small{min-height:0;}") && v2css.includes(".fh.is-v2.hv-trip .hv-menu-in.is-grouped>.hv-menu-head{"));
  assert.ok(!v2css.includes(".fh.is-v2.hv-trip .hv-mcard[data-more] .hv-mcard-pic"));
  // an operator: the three cameras open the maker at that look; doorbell, VHS, POV, exorcism wait, marked
  const op = trip([{ key: "phone", name: "Phone", still: "/landing/ff-way-phone.jpg", clip: "/landing/ff-way-phone.mp4", href: "/web/found-footage?camera=phone" }, { key: "camcorder", name: "Camcorder", still: "/landing/ff-way-camcorder.jpg", clip: "/landing/ff-way-camcorder.mp4", href: "/web/found-footage?camera=camcorder" }, { key: "house", name: "House cam", still: "/landing/ff-cam-house.jpg", clip: "/landing/ff-cam-house.mp4", href: "/web/found-footage?camera=house" }]);
  assert.ok(op.includes('<div class="hv-menu-in is-grouped">') && op.includes('<header class="hv-menu-head"><h2>More horror</h2><p><span class="hv-line-wide">Formats you can only make here.</span><span class="hv-line-ph">Haunted cameras and cursed tapes.</span></p></header>'));
  assert.ok(op.includes('<a data-more="phone" class="hv-mcard" href="/web/found-footage?camera=phone" style="--k:0">') && op.includes('<a data-more="house" class="hv-mcard" href="/web/found-footage?camera=house" style="--k:2">'));
  assert.ok(op.includes('<div data-more="exorcism" class="hv-mcard is-soon" aria-disabled="true" style="--k:6"><span class="hv-mcard-pic"><span class="hv-ph"></span><i class="hv-mk-candle" aria-hidden="true"></i><i class="hv-mk-flame" aria-hidden="true"><b></b></i></span><img class="hv-token" src="/film-rooms/tokens/exorcism.webp" alt="" loading="lazy" decoding="async" draggable="false"/><i class="hv-soon">Coming soon</i><span class="hv-mcard-txt"><b>Exorcism</b><small>A cinematic rite. 18+</small></span></div>'));
  assert.ok(op.includes('<section class="hv-menu-group" data-group="footage"><h3 class="hv-menu-gname">Found footage</h3>') && op.includes('<section class="hv-menu-group" data-group="only"><h3 class="hv-menu-gname">Only here</h3>'));
  assert.equal(v2Mod.moreHref(moreLib.MORE_HORROR.tiles[0], []), null);
  // PHASE B — CREEPY VHS IS BUILT: an operator's card opens the maker at the tape, its picture a real take in the tape's
  // look (no marks of the card's own over the clip's burned-in ones)
  assert.ok(op.includes('<a data-more="vhs" class="hv-mcard" href="/web/found-footage?camera=vhs" style="--k:4">') && !op.includes("hv-mk-vhs"));
  // PHASE B — THE DOORBELL IS BUILT: its card opens the maker on the porch; its frame and its mark are as they were
  assert.ok(op.includes('<a data-more="doorbell" class="hv-mcard" href="/web/found-footage?camera=doorbell" style="--k:3">') && op.includes('<i class="hv-mk hv-mk-door" aria-hidden="true">Motion at front door</i>'));
  assert.equal(v2Mod.moreHref(moreLib.MORE_HORROR.tiles.find((x) => x.key === "doorbell")!, []), null, "a member never gets the link");
  // EACH CARD SLIGHTLY ITS OWN ("slightly themed towards what it's about"): one or two still marks, top-right, same card
  for (const m of ['<i class="hv-mk hv-mk-phone" aria-hidden="true"><b></b>0:14</i>', '<i class="hv-mk hv-mk-house" aria-hidden="true">CAM 02</i>', '<i class="hv-mk hv-mk-door" aria-hidden="true">Motion at front door</i>', '<i class="hv-mk hv-mk-meter" aria-hidden="true"><b></b><b></b><b></b><b></b><b></b></i>']) assert.ok(op.includes(m), m);
  const themed = v2css.slice(v2css.indexOf(".fh.is-v2 .hv-mk{position:absolute;"), v2css.indexOf("margin-bottom:5px;background:#d9b46a;}"));
  assert.ok(themed.length > 100 && !/@keyframes|animation|transition/.test(themed), "no motion of its own");
  assert.ok(!/\b(cross|crescent|star of|om|dharma)\b/i.test(themed), "no faith's symbol on the card");
  assert.equal(dict.split('\n  "Motion at front door": ').length - 1, 5);
  // a scrim so the words read, light, coming up with them
  assert.ok(v2css.includes(".fh.is-v2.hv-trip .hv-room-scrim{position:absolute;inset:0;pointer-events:none;background:linear-gradient("));
  // POSTERS (the owner: "looks rough"): the picture fills the card, its name and one short line over a soft fall of dark
  // — no box of text; a phone's are one swipe row at the room's foot, a desktop's one low shelf of six
  assert.ok(v2css.includes(".fh.is-v2.hv-trip .hv-mcard{position:relative;display:block;min-width:0;aspect-ratio:3 / 4;"));
  assert.ok(v2css.includes(".fh.is-v2.hv-trip .hv-mcard-pic{position:absolute;inset:0;") && v2css.includes(".fh.is-v2.hv-trip .hv-mcard-txt{position:absolute;left:0;right:0;bottom:0;") && v2css.includes("background:linear-gradient(to top,rgba(2,7,12,.9),"));
  assert.ok(v2css.includes(".fh.is-v2.hv-trip .hv-menu-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;}") && !/hv-menu-grid\{[^}]*overflow-x/.test(v2css), "a 3 × 2 grid on a phone, all six on the screen, no scrolling");
  // CENTRED (the owner: "still bottom heavy, center them"): the words + grid one block in the middle; 3 × 2 on a desktop too
  assert.ok(v2css.includes("justify-content:center;min-height:100%;") && v2css.includes("padding:calc(64px + env(safe-area-inset-top,0px)) 16px calc(64px + env(safe-area-inset-bottom,0px));"));
  // (the honeycomb's six-column lattice holds 2 · 3 · 2 hexagons — it is not a shelf of six)
  assert.ok(!/hv-menu-grid\{[^}]*repeat\(6,/.test(v2css), "no low shelf of six");
  assert.ok(v2css.includes(".fh.is-v2.hv-trip .hv-menu-back{position:absolute;z-index:2;top:calc(10px + env(safe-area-inset-top,0px));left:10px;"), "Back in the top-left corner");
  assert.ok(v2css.includes(".fh.is-v2.hv-trip .hv-menu-grid,.fh.is-v2.hv-trip .hv-menu-head{width:100%;max-width:min(560px,calc((100vh - 290px) * 1.1));margin-inline:auto;}"), "a desktop: the same 3 × 2, centred, as tall as the screen allows");
  assert.ok(v2css.includes(".fh.is-v2.hv-trip .hv-menu-head h2{font-size:clamp(19px,2.1vw,26px);"), "a modest title");
  // (the camera's picture has its clock burned in at its top-left: framed past it)
  assert.ok(v2css.includes(".fh.is-v2.hv-trip .hv-mcard[data-more=cameras] .hv-mcard-pic>img,.fh.is-v2.hv-trip .hv-mcard[data-more=cameras] .hv-mcard-pic>video{object-position:80% 50%;"));
  // ENTRY WITHOUT THE RIDE: the cards rise a little out of the water, blurred to sharp, one after another (~500 ms)
  assert.ok(v2css.includes(".fh.is-v2.hv-trip .hv-mcard{animation:hvRise .3s cubic-bezier(.2,.7,.2,1) calc(var(--d0) + 35ms + var(--k,0) * 40ms) both;}") && v2css.includes("@keyframes hvRise{from{opacity:0;translate:0 14px;filter:blur(5px);}to{opacity:1;translate:0 0;filter:blur(0);}}"), "~300 ms, a tighter stagger");
  // ENTRY OUT OF THE RIDE ("you travel to them"): far off toward the room's vanishing point, coming up to meet the camera,
  // every card landing exactly as the ride hands over
  assert.ok(v2css.includes(".fh.is-v2.hv-trip.is-travel .hv-mcard{animation:hvTravel calc(var(--travel) - var(--k,0) * 60ms) cubic-bezier(.3,.4,.2,1) calc(var(--k,0) * 60ms) both;}"));
  assert.ok(v2css.includes("@keyframes hvTravel{from{opacity:.8;scale:.55;filter:blur(1.5px) drop-shadow(0 22px 14px rgba(0,36,44,.42));translate:var(--vx,0px) var(--vy,0px);}16%{opacity:1;}50%{filter:blur(0px) drop-shadow("), "clearly posters on the way: .8 opacity, a breath of blur gone by halfway, a shadow on the water");
  assert.ok(v2css.includes(".fh.is-v2.hv-trip.is-approach{background:transparent;pointer-events:none;}") && v2css.includes(".fh.is-v2.hv-trip.is-approach .hv-room{opacity:0;}"), "while the ride still plays, the room is the film itself");
  assert.equal(v2Mod.APPROACH_S, 0.55, "the last ~0.55 s of real time");
  assert.ok(slideSrc.includes("if (!approached && onApproach && Number.isFinite(end) && v.currentTime >= end - APPROACH_S * RIDE_RATE) {") && slideSrc.includes("onApproach(Math.max(200, ((end - v.currentTime) / RIDE_RATE) * 1000));"));
  assert.ok(tripSrc.includes("const vx = window.innerWidth / 2, vy = window.innerHeight * VANISH_Y;") && tripSrc.includes("const [travel] = useState(approach);"), "measured from each card to the vanishing point; once travelling, always (no pop at the hand-over)");
  const travelling = renderToStaticMarkup(React.createElement(v2Mod.SlideTrip, { calm: false, entry: "ride", approach: 1400, shelf: moreLib.MORE_HORROR, cams: [], onPrompt: nothing, onCamera: nothing, onClose: nothing, t: say }));
  assert.ok(travelling.startsWith('<div class="fh is-v2 hv-trip is-ride is-approach is-travel is-roomwait" role="dialog" aria-modal="true" aria-label="More horror" style="--travel:1400ms">'));
  // NO SHIMMER, NO SWEEP — ever
  assert.ok(!/shimmer|sweep|hvShine|background-position/i.test(v2css.slice(v2css.indexOf("12 · THE POOL ROOM"))));
  // a card: the switch's own — back to Make a film, its idea in the box, its telling picked; the cameras their own list
  assert.ok(tripSrc.includes('onClick={() => { if (x.go.kind === "cameras") { setCamsOpen(true); return; } unhash(); onPrompt(x); }}'));
  assert.ok(view.includes("onPrompt={(x) => { setTrip(null); takeMore(x); }}"));
  // BACK REVERSES THE RIDE (approved by the owner): the cards fly back to the far end and fade (~0.4 s) while the ride
  // plays backwards under them from the room's own still; where it can't (less motion, a link straight to the menu, the
  // film not ready), the quick fade, as before; the slide has the keyboard again
  assert.ok(tripSrc.includes("const rev = !calm && !camsOpen && !!onReverse?.();") && tripSrc.includes('setLeaving(rev ? "reverse" : "fade");') && tripSrc.includes("window.setTimeout(onClose, calm ? 0 : rev ? 420 : 200);"));
  assert.ok(v2css.includes(".fh.is-v2.hv-trip.is-leaving{animation:hvTripOut .2s ease-in both;}") && v2css.includes(".fh.is-v2.hv-trip.is-reversing{background:transparent;pointer-events:none;}"));
  assert.ok(v2css.includes(".fh.is-v2.hv-trip.is-reversing .hv-mcard{animation:hvTravelBack .4s ") && v2css.includes("@keyframes hvTravelBack{from{opacity:1;scale:1;translate:0 0;}to{opacity:0;scale:.55;translate:var(--vx,0px) var(--vy,0px);}}"));
  assert.ok(view.includes('root.current?.querySelector<HTMLElement>(".hv-sh-go")?.focus({ preventScroll: true })'));
  // over the whole page (a portal), the keyboard starts on Back, Escape goes back, the page beneath does not scroll
  assert.ok(tripSrc.includes("return typeof document === \"undefined\" ? node : createPortal(node, document.body);"));
  assert.ok(tripSrc.includes("back.current?.focus({ preventScroll: true });") && tripSrc.includes('if (e.key === "Escape") { e.stopPropagation(); leaveNow.current(); }') && tripSrc.includes('html.style.overflow = "hidden";'));
  // ITS OWN ADDRESS: open, the page says #more-horror (replaced, never a new history entry); a refresh or a link with it
  // opens the room at rest — no ride
  assert.equal(v2Mod.MENU_HASH, "#more-horror");
  assert.ok(tripSrc.includes("window.history.replaceState(window.history.state, \"\", window.location.pathname + window.location.search + MENU_HASH);") && !v2src.includes("pushState"));
  assert.ok(slideSrc.includes('if (typeof window !== "undefined" && window.location.hash === MENU_HASH) { byLink.current = true; onSlide("fade"); }'));
});

/* ---- 2026-12-10, from a phone recording: "all the people look clustered together", "the cards need to be a grid view
   after animation", "the animation needs to be faster" — and Back reverses the ride ---- */
test("CAST LEFT, MONSTER RIGHT, ONE LINE (the owner: \"We don't need different depths… monster on the right side… the other three on the left not bunched together\")", () => {
  // (a body's width is about a quarter of its height; in percent of the picture's width)
  const half = (room: "wide" | "tall", h: number) => (h * (room === "wide" ? 906 / 1600 : 1200 / 900) * 0.27) / 2;
  for (const room of ["wide", "tall"] as const) for (const n of [1, 2, 3]) {
    const cast = v2Mod.HALL_SPOTS[room][n], mon = v2Mod.MONSTER_SPOT[room];
    // one foot line, one height — the monster's too
    for (const s of [...cast, mon]) assert.ok(s.b === mon.b && s.h === mon.h, `${room} ${n}: one line, one scale`);
    // the cast: left of centre, evenly spaced, real air between bodies
    const xs = cast.map((s) => s.x);
    for (let i = 1; i < xs.length; i++) {
      assert.ok(xs[i] - half(room, cast[i].h) > xs[i - 1] + half(room, cast[i - 1].h) + 1.5, `${room} ${n}: bodies at ${xs[i - 1]} and ${xs[i]} too close`);
      if (i > 1) assert.ok(Math.abs((xs[i] - xs[i - 1]) - (xs[1] - xs[0])) < 1e-9, `${room} ${n}: evenly spaced`);
    }
    // fewer of them: centred in the left zone (the three's middle)
    const zone = v2Mod.HALL_SPOTS[room][3].map((s) => s.x);
    assert.ok(Math.abs((xs[0] + xs[xs.length - 1]) / 2 - (zone[0] + zone[2]) / 2) < 1e-9, `${room} ${n}: centred in the zone`);
    // the monster alone on the right, clear of the cast by a wide gap
    assert.ok(mon.x > 60 && mon.x - Math.max(...xs) >= (room === "wide" ? 10 : 20), `${room} ${n}: the monster apart, on the right`);
  }
  // the fly-past: the cast off left, the monster off right (and back in from there)
  const hall = renderToStaticMarkup(React.createElement(v2Mod.HallCast, { items: [0, 1, 2].map((i) => ({ key: `s${i}`, kind: "star", slot: i, face: kit(["tunde", "mei", "omar"][i]) })), monster: { face: null, label: "Pick a monster", sub: "", ready: true, on: false, onOpen: nothing }, calm: false, onOpen: nothing, t: say }));
  assert.equal(count(hall, 'data-fly="l" data-tfly="l"'), 3);
  assert.equal(count(hall, 'data-fly="r" data-tfly="r"'), 1);
  assert.ok(hall.includes('class="hv-hc is-mon is-add"') && hall.includes('<svg class="hv-add-fig"'), "None: a subtle empty dashed outline in the anomaly's spot");
  // NAME TAGS ON ONE BASELINE (the owner, 2026-12-11, of his iPhone: "THE GANVE" had climbed over its person's shins):
  // never moved up or down — a tag too wide for its place steps its type down, then ends in "…" at its place's width
  assert.ok(v2src.includes("export function fitTags(box: HTMLElement): void {") && v2src.includes("const run = () => fitTags(el);") && v2src.includes("new ResizeObserver(run)"));
  assert.ok(!/unstackTags|el\.style\.translate/.test(v2src), "no tag is ever moved off the line");
  assert.ok(v2css.includes(".fh.is-v2 .hv-hc-name.is-tight{padding:3px 6px;font-size:9px;letter-spacing:.03em;}") && v2css.includes("white-space:nowrap;overflow:hidden;text-overflow:ellipsis;"));
  // …proved on a stand-in hall 300 px wide: tags at 40, 110, 180 and 270 px across; the second (a long name) is too wide
  // for its place, even a step smaller; the last is 30 px from the hall's right edge
  type Tag = { cx: number; w: number; tw: number; cls: Set<string>; style: Record<string, string> };
  const tagOf = (cx: number, w: number, tw: number): Tag => ({ cx, w, tw, cls: new Set(), style: {} });
  const tags = [tagOf(40, 50, 44), tagOf(110, 120, 100), tagOf(180, 50, 44), tagOf(270, 70, 60)];
  const el = (t: Tag) => ({ classList: { add: (c: string) => t.cls.add(c), remove: (c: string) => t.cls.delete(c), contains: (c: string) => t.cls.has(c) }, style: t.style,
    getBoundingClientRect: () => { const w = Math.min(t.style.maxWidth ? parseFloat(t.style.maxWidth) : Infinity, t.cls.has("is-tight") ? t.tw : t.w); return { left: t.cx - w / 2, right: t.cx + w / 2, top: 300, bottom: 320, width: w, height: 20 }; } });
  const hallBox = { getBoundingClientRect: () => ({ left: 0, right: 300, top: 0, bottom: 340, width: 300, height: 340 }) };
  const box = { querySelectorAll: () => tags.map(el), closest: () => hallBox };
  (v2Mod as unknown as { fitTags: (b: unknown) => void }).fitTags(box);
  assert.deepEqual(tags.map((t) => [t.cls.has("is-tight"), t.style.maxWidth || ""]), [[false, ""], [true, "80px"], [false, ""], [true, "36px"]], "smaller first, then \"…\" at its place (a short neighbour lends the rest of the way)");
  assert.equal((v2Mod as unknown as { TAG_INSET: number }).TAG_INSET, 12, "12 px in from the hall's edge");
});

test("FASTER STILL: the ride at 2× (~3.8 s) — every ride time in the clip's seconds, converted by the rate; the cards' travel the last 0.7 s", () => {
  assert.equal(v2Mod.RIDE_RATE, 2.5);
  assert.ok(v2src.includes("v.defaultPlaybackRate = RIDE_RATE;") && v2src.includes("v.playbackRate = RIDE_RATE;"));
  assert.ok(slideSrc.includes("const ms = ((growTo - growFrom) / RIDE_RATE) * 1000;"), "the grow window, in real time");
  assert.ok(Math.abs(v2Mod.FLY_REAL_S - 0.48) < 1e-9);
  assert.ok(v2css.includes("hvFlyL .48s ease-in both,hvFlyOut .12s linear .36s both"));
  // the hand-over is still the clip's own end (clip seconds), whatever the rate
  assert.ok(slideSrc.includes("if (v.currentTime >= end) { arrive(\"ride\"); return; }"));
});

test("BACK REVERSES THE RIDE: the ride backwards from the room's still to the hall's, at the same rate; fetched only once the menu is open", () => {
  for (const f of ["horror-slide-ride-back.mp4", "horror-slide-ride-back-tall.mp4"]) assert.ok(fs.existsSync(path.join(root, "public", "film-rooms", f)), f);
  assert.equal(v2Mod.rideBackClip(true), "/film-rooms/horror-slide-ride-back-tall.mp4");
  assert.equal(v2Mod.rideBackClip(false), "/film-rooms/horror-slide-ride-back.mp4");
  // fetched once the menu is open — never with the hall (the hall's first load is no heavier), by the same media rule
  assert.ok(slideSrc.includes("if (!menuOpen || back || calm || reducedNow() || typeof window === \"undefined\" || !window.matchMedia) return;") && slideSrc.includes("setBack(rideBackClip(SLIDE_TALL)); undo = wholeFilm(rideBackClip(SLIDE_TALL)") && slideSrc.includes("}, BACK_FETCH_MS);"));
  const hall = draw({ v2: v2Mod.HALL_V2 });
  assert.ok(!hall.includes("ride-back"), "not in the hall as served");
  assert.ok(view.includes("menuOpen={!!trip} reverseRef={reverseRef}") && view.includes("onReverse={() => reverseRef.current?.() ?? false}"));
  // never under less motion, never for a menu opened from a link, never a film not ready — the quick fade then
  assert.ok(slideSrc.includes("byLink.current || riding.current || rideNow.current === \"back\" || rideNow.current === \"flyin\" || !rideFirst({ calm, reduced: reducedNow() }) || v.readyState < 2) return false;"));
  // a Back pressed before the forward ride has tidied away settles it on the spot (no refusal, no pause)
  assert.ok(slideSrc.includes("if (settle.current) { const s = settle.current; settle.current = null; s(); }"));
  // it starts as the room (full screen, the film's own shape covering it), shrinks into the hall's box over the mirror of
  // the grow window, and in its last FLY_IN_S the cast fly back in from the sides; its end is the hall's still — the box goes
  assert.ok(slideSrc.includes("if (!shrunk && Number.isFinite(T) && now >= T - growTo) shrink();"));
  assert.equal(v2Mod.FLY_IN_S, 0.7);
  assert.ok(slideSrc.includes("if (!flying && Number.isFinite(end) && now >= end - FLY_IN_S * RIDE_RATE) { flying = true; setRide(\"flyin\"); }"));
  assert.ok(v2css.includes(".fh.is-v2.hv-ridebox.is-flyin .hv-hc[data-fly=l]{animation:hvFlyL .7s ease-in reverse both,hvFlyOut .25s linear reverse both;}"));
  assert.ok(v2css.includes(".fh.is-v2.hv-ridebox.is-back .hv-rb-back{opacity:1;}") && v2css.includes(".fh.is-v2.hv-ridebox.is-back .hv-hallcast{opacity:0;}"));
  // a tap during it goes straight home; the slide has the keyboard again
  assert.ok(slideSrc.includes("skip.current = home;") && slideSrc.includes('window.requestAnimationFrame(() => hall.querySelector<HTMLElement>(".hv-sh-go")?.focus({ preventScroll: true }));'));
});

test("NEVER A BLACK ROOM: the room's still is fetched + decoded from the ride's start; the film stays under the menu until it shows", async () => {
  // fetched and decoded the moment the ride starts — and the film is not taken away before that (nor before the menu's
  // own copy is on the screen)
  assert.ok(slideSrc.includes("const roomReady = preloadRoom(clip.tall);"));
  assert.ok(slideSrc.includes("roomReady.then(settleWhenShown);"));
  assert.ok(slideSrc.includes('const shown = document.querySelector<HTMLImageElement>(".hv-trip .hv-room-pic");'));
  assert.ok(v2src.includes("img.decode()"), "a real decode, not only a load");
  // (no Image here — the server, a test: it resolves, and never throws)
  await v2Mod.preloadRoom(true);
  // until the menu's still has loaded, a ride's menu is see-through — the film's last frame shows, not a black room
  assert.ok(v2src.includes('${entry === "ride" && !roomOk ? " is-roomwait" : ""}'));
  assert.ok(v2src.includes("onLoad={() => setRoomOk(true)}"));
  assert.ok(v2css.includes(".fh.is-v2.hv-trip.is-roomwait{background:transparent;}") && v2css.includes(".fh.is-v2.hv-trip.is-roomwait .hv-room{opacity:0;}"));
});

test("BACK PUTS THE HALL BACK EXACTLY: the picture's place reset, the speed held, the way back never stranded, no Back mid-approach", () => {
  // both films' speed held by one rule: set before play, and again on load / play / playing
  assert.equal(count(slideSrc, "holdRate(v);"), 2, "the ride and the way back");
  assert.ok(v2src.includes('for (const ev of ["loadedmetadata", "play", "playing"]) v.addEventListener(ev, keep, { once: true });'));
  // home and the forward settle both put the picture's box back where the stylesheet has it
  assert.equal(count(slideSrc, 'Object.assign(rp.style, { left: "", top: "", width: "", height: "" });'), 2);
  // the way back's clock: the film's own time, but never more than LAG_S behind real time
  assert.ok(v2Mod.LAG_S > 0 && v2Mod.LAG_S < 1);
  assert.ok(slideSrc.includes("const clipNow = () => Math.max(v.currentTime, t0 ? ((performance.now() - t0) / 1000) * RIDE_RATE - LAG_S : 0);"));
  // a Back while the ride is still flying in is ignored (it would only reopen the menu over a hall half-put-back)
  assert.ok(v2src.includes("if (leaving || approach > 0) return;"));
});

test("EACH ONE EASY TO TAP (the owner: \"easy to tap each individually with good spacing\"): at 375 × 667 and 390 × 844, three cast + the monster — every target ≥ 44 px, ≥ 8 px apart, none on the slide's", () => {
  // the rule the sheet draws them by: the figure's box (height h% of the picture, half as wide) and, inside it, its
  // TAP — the body, max(44px, 46%) wide, 88% of the box tall from the feet; the box itself takes no tap
  assert.ok(v2css.includes(".fh.is-v2 .hv-hc-hit{position:absolute;left:50%;bottom:0;width:max(44px,46%);height:88%;translate:-50% 0;display:block;pointer-events:auto;"));
  assert.ok(v2css.includes("aspect-ratio:1 / 2;translate:-50% 0;display:block;padding:0;pointer-events:none;"));
  const hall = renderToStaticMarkup(React.createElement(v2Mod.HallCast, { items: [0, 1, 2].map((i) => ({ key: `s${i}`, kind: "star", slot: i, face: kit(["tunde", "mei", "omar"][i]) })), monster: { face: null, label: "Pick a monster", sub: "", ready: true, on: false, onOpen: nothing }, calm: false, onOpen: nothing, t: say }));
  assert.equal(count(hall, '<i class="hv-hc-hit" aria-hidden="true"></i>'), 4, "a tap of its own for each of the four");
  // the phone's picture (tall, 900 × 1200 → 3 : 4) covers the hall: as wide as the screen, cut at the sheet's --ay
  // down; the ways in (on a phone, the clear button over the words, the hole, the arrow and the upper chute) where the sheet puts them (a
  // percent of the picture). Hall heights as measured in the harness (max(46svh, 330px) less nothing).
  const ay = Number(/\.fh\.is-v2 \.hv-sh-plate\{--ar:\.75;--ax:\.5;--ay:([\d.]+);\}/.exec(v2css)![1]);
  const way = (c: string) => /\{left:([\d.]+)%;top:([\d.]+)%;width:([\d.]+)%;height:([\d.]+)%;\}/.exec(v2css.slice(v2css.indexOf(`  .fh.is-v2 .${c}{left:`)))!.slice(1).map(Number);
  type Box = { l: number; t: number; r: number; b: number };
  const gap = (a: Box, b: Box) => Math.max(b.l - a.r, a.l - b.r, b.t - a.b, a.t - b.b);
  for (const [vw, hallH] of [[375, 370.7], [390, 388]]) {
    const pw = vw, ph = vw / 0.75, top = (hallH - ph) * ay;
    const boxOf = ([l, t, w, h]: number[]): Box => ({ l: (l / 100) * pw, r: ((l + w) / 100) * pw, t: top + (t / 100) * ph, b: top + ((t + h) / 100) * ph });
    assert.ok(v2css.includes("  .fh.is-v2 .hv-sh-slide{display:none;}\n") && v2css.includes("  .fh.is-v2 .hv-sh-arrow{display:none;}\n"), "a phone: the one clear button");
    const ways = [boxOf(way("hv-sh-go"))];
    const [goBox] = ways;
    const hk = Number(/@media\(max-width:600px\)\{\.fh\.is-v2 \.hv-sh\{--hk:([\d.]+);\}\}/.exec(v2css)![1]);
    const phoneX = (x: number) => x;
    const target = (s: { x: number; b: number; h: number }, mon = false): Box => {
      const hpx = (s.h * hk / 100) * ph, wpx = hpx / 2, cx = ((mon ? s.x : phoneX(s.x)) / 100) * pw, foot = top + ph * (1 - s.b / 100);
      const w = Math.max(44, 0.46 * wpx), h = (mon ? 0.74 : 0.88) * hpx;
      return { l: cx - w / 2, r: cx + w / 2, t: foot - h, b: foot };
    };
    assert.ok(v2css.includes(".fh.is-v2 .hv-hc.is-mon .hv-hc-hit{height:74%;}"));
    const all = [...v2Mod.HALL_SPOTS.tall[3].map((p) => target(p)), target(v2Mod.MONSTER_SPOT.tall, true)];
    all.forEach((a, i) => {
      assert.ok(a.r - a.l >= 44 - 1e-9 && a.b - a.t >= 44, `${vw}: target ${i} at least 44 px`);
      for (const w of ways) assert.ok(gap(a, w) >= 8, `${vw}: target ${i} by a way in (${gap(a, w).toFixed(1)})`);
      assert.ok(a.b <= hallH && a.t >= 0, `${vw}: target ${i} inside the hall`);
      all.slice(i + 1).forEach((b, j) => assert.ok(gap(a, b) >= 8, `${vw}: targets ${i}/${i + 1 + j} only ${gap(a, b).toFixed(1)} px apart`));
    });
    // the tunnel's own target: generous — at least 64 px across (the owner: "make the tunnel clickable")
    assert.ok(goBox.r - goBox.l >= 100 && goBox.b - goBox.t >= 80 && goBox.t >= 0, `${vw}: the tunnel's target`);
  }
});

test("A SUBTLE SWAY, NEVER A SPIN (the owner: \"360 Spin is also killing me on the avatars, do subtle sway left and right\")", () => {
  // (12-21: nobody turns by the clock any more — every figure drifts, THE DRIFT above)
  assert.ok(v2css.includes("@media(prefers-reduced-motion:no-preference){") && v2css.includes("animation:hvSway 3.6s ease-in-out calc(var(--i,0) * -1.3s) infinite;"));
  // …and the cast FILE that a tap on one of them opens sways too (the same avatars)
  assert.ok(v2src.includes('<Turntable spin={face.spin} name="" start={0} calm={calm} sway look="file" />'));
  // …and step 03's cast row (the phone's stage, this house only) sways too — the owner hates the spin
  assert.ok(v2src.includes('calm={calm} front={active === it.slot} sway look="stage" />'));
});

/* ---- 2026-12-10, the owner on his iPhone, of the live f0682f17 ---- */
test("STEP 1, A LINE NOT A BUTTON (\"'Pick your cast' must NOT be a button\"), a dashed \"+ Add cast\" figure for every empty place", () => {
  const items = (stars: Array<ReturnType<typeof kit> | null>, ours = false) => stars.map((f, i) => (f ? { key: `s${i}`, kind: "star", slot: i, face: f, ours } : { key: `s${i}`, kind: "add", slot: i, face: null }));
  const cast = (it: unknown[]) => renderToStaticMarkup(React.createElement(v2Mod.HallCast, { items: it, monster: null, calm: false, onOpen: nothing, t: say }));
  // one picked, two empty: the one, then a dashed figure + "Add cast" in each empty place (three in the line)
  const one = cast(items([kit("mei"), null, null]));
  assert.equal(count(one, 'class="hv-hc is-add'), 2);
  assert.equal(count(one, '<span class="hv-hc-pick" aria-hidden="true"><b>+</b></span>'), 2);
  // ("Add cast" on the place's DARK TAG, at its feet, on the names' one baseline — 2026-12-12)
  assert.equal(count(one, '>Add cast</b>') + count(one, '>Optional</b>'), 2);
  assert.ok(one.includes('<b class="hv-hc-name is-add is-opt" style="--x:60%;--b:6%;--h:42%;--tx:55.5%;--tb:17%;--th:40%">Optional</b>'));
  assert.equal(count(one, '<svg class="hv-add-fig"'), 2);
  assert.ok(one.includes('aria-label="Add cast"') && one.includes("--x:60%"), "the third place of three");
  // the step line: a <p>, never a button — the green step number, small caps, the dimmer second half
  assert.ok(one.includes('<p class="hv-step1"') && one.includes("<b><i>Step 1</i> · Tap an avatar to change your cast</b><span>They star in your story. We create anyone else it needs.</span></p>"));
  assert.ok(!one.includes("hv-cast-bar") && !v2css.includes("hv-cast-bar"), "no bar, no pill, no chevron");
  assert.ok(v2css.includes(".fh.is-v2 .hv-step1{position:absolute;z-index:5;") && v2css.includes("pointer-events:none;") && v2css.includes(".fh.is-v2 .hv-step1 i{font-style:normal;color:#5BE39A;}"));
  // ON THE WALL AGAIN (the owner, of the r5 shot: "I like this placement… better"): top-left of the hall, under the way
  // back and the title, the left half only, a soft dark scrim behind just the text; the pale band under the tags is gone
  assert.ok(v2css.includes(".fh.is-v2 .hv-step1{position:absolute;z-index:5;left:calc(14px - (100cqw - var(--pw)) * var(--ax));top:calc(var(--tt) + var(--tf) * .82 + 10px - (100cqh - var(--pw) / var(--ar)) * var(--ay));width:max-content;max-width:min(44cqw,300px);"));
  assert.ok(v2css.includes("background:rgba(8,22,16,.48);") && v2css.includes(".fh.is-v2 .hv-step1 b{display:block;font-size:9.5px;font-weight:800;letter-spacing:.11em;line-height:1.45;text-transform:uppercase;color:#fff;"));
  assert.ok(v2css.includes("  .fh.is-v2 .hv-step1{max-width:min(58cqw,300px);}") && !/hv-step1\{[^}]*(bottom:0|var\(--tb\)|rgba\(243,247,246)/.test(v2css), "no band");
  assert.ok(!one.includes('class="hv-step1" style='), "its place is the sheet's, not the line's");
  // never on the plain look at the stock cast
  assert.ok(!cast([{ key: "a", kind: "star", slot: -1, face: kit("mei") }]).includes("hv-step1"));
  // ONE FOOT LINE (its height: THE LAPTOP REVIEW, 2026-12-12 — taller again)
  assert.equal(v2Mod.HALL_LINE.tall.b, 17);
  assert.ok(view.includes('...figures.filter((f) => f.slot !== null && f.shade).map((f, j) => ({ key: f.key, kind: "add" as const, slot: f.slot as number, face: null, role: addRole(j) }))'), "every empty place, not only the first");
  for (const w of ["Step 1", "Tap an avatar to change your cast", "They star in your story. We create anyone else it needs.", "Add cast", "{n} of {m} picked", "Add anomaly", "Pick an anomaly", "and an anomaly", "Suggest a plot", "Type what happens.", "Type of video", "Tap one", "Auto-cast", "Your cast · tap to change", "Shape", "Free right now", "Phone and CCTV style", "Quiet build, one shock", "Something is off", "Told in still photos"]) assert.equal(dict.split("\n  " + JSON.stringify(w) + ": ").length - 1, 5, w);
});

test("TYPE OF VIDEO, LIVE CARDS ON A PHONE TOO (\"must be LIVE CARDS cycling through premium examples\"); no empty fourth; no suggestion rows; \"Suggest a plot\"", () => {
  assert.deepEqual(v2Mod.HALL_V2.tellChip, { still: "Narrated Pictures", told: "Narrated Video", acted: "Acted" });
  const on = draw({ v2: v2Mod.HALL_V2 });
  for (const n of ["Narrated Pictures", "Narrated Video", "Acted"]) assert.ok(on.includes(`<span class="hv-chip-n" aria-hidden="true">${n}</span>`), n);
  // the heading (the Horror house's own: the room's own words stay for every other house)
  assert.ok(view.includes('{lockWay ? t("Shape") : v2 && room.kind !== "anime" ? t("Type of video") : t(room.pick)}') && on.includes(">Type of video<"));
  // only the house's three ways are cards — never a blank fourth
  assert.ok(view.includes("const tellPicks = chipped.length ? chipped : picks;"));
  // the chosen one, once: its name, what it is, its price a second
  assert.ok(/<p class="hv-tell-line" aria-live="polite"><b>Narrated Video<\/b> — [^<]+<em>≈ 2.5 tokens \/ second<\/em><\/p>/.test(on));
  // three across, each its live sample (HouseClip: muted, looping, inline, playing while on the screen)
  assert.ok(phoneCss.includes(".fh.is-v2 .fh-tells{display:grid;grid-template-columns:repeat(var(--n,3),minmax(0,1fr));gap:6px;overflow:visible;"));
  assert.ok(v2css.includes(".fh.is-v2 .fh-tell .fh-vid{display:block;position:relative;aspect-ratio:4 / 5;"));
  assert.ok(!/fh-tells\{[^}]*overflow-x:auto/.test(phoneCss), "nothing hidden off the screen's edge");
  assert.ok(phoneCss.includes(".fh.is-v2 .fh-tell .fh-pop{position:absolute;top:-7px;"));
  // no suggestion rows in the Horror house; the button pitches one into the box
  assert.ok(view.includes("{starters.length && !v2 ? <div className=\"fh-starters\">") && !on.includes('class="fh-starters"'));
  assert.ok(view.includes('{SPARK}{v2 ? t("Suggest a plot") : t("Surprise me")}') && on.includes("Suggest a plot"));
  // the house without v2 is untouched (the gate's hash proves it too)
  assert.ok(!draw({}).includes("hv-chip-n") && !draw({}).includes("hv-tell-line") && draw({}).includes("Surprise me"));
});

test("THE PICKER FITS A PHONE (\"blown out and too big for mobile\"): a sheet above the tab bar, its title and count, a tidy four-across grid; Done in reach", () => {
  // what it says: "Pick your cast" and how many of three are in (the monster's tray keeps its own words)
  assert.ok(view.includes('{v2 && tray.slot !== "monster" ? <p className="hv-tray-top"><b>{t("Pick your cast")}</b><small>{castCount()}</small></p> : null}'));
  // (TRUE to the hall — the owner’s review, 2026-12-11: "0 of 3 picked" while two stood there: everyone standing, or "Auto-cast")
  assert.ok(view.includes("const standing = figures.filter((f) => f.slot !== null && f.slot < 3 && !!f.face).length;") && view.includes("return mine === 0 ? t(\"Auto-cast\") : t(\"{n} of {m} picked\", { n: standing, m: 3 });"));
  // never taller than the screen allows, above the tab bar; only the grid scrolls, never sideways
  assert.ok(phoneCss.includes("max-height:min(72svh,calc(100svh - 170px));overflow:hidden;"));
  assert.ok(phoneCss.includes(".fh.is-v2 .fh-tray .fr-faces{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;min-height:0;overflow-x:hidden;overflow-y:auto;"));
  assert.ok(phoneCss.includes(".fh.is-v2 .fh-tray .fr-tray-x{min-height:44px;min-width:76px;"));
  assert.ok(phoneCss.includes('.fh.is-v2 .fh-tray .fr-face.on::after{content:"✓";'), "the chosen ones ticked");
  // only v2's own sheet: FilmRooms' tray (the other rooms' cast row) keeps its own look
  assert.ok(!/(^|[^.])\.fr \.fr-faces\{display:grid/.test(read("app", "components", "film", "FilmRooms.tsx")));
});

test("NO HARD LINE AT THE TOP; THE TAB BAR STAYS; THE TOGGLE IS GONE FROM THE HALL", () => {
  // the picture rises out of the page's own dark green
  assert.ok(v2css.includes(".fh.is-v2 .hv-sh::after{content:\"\";position:absolute;inset:0;pointer-events:none;background:linear-gradient(to bottom,#0A1C13 0,"));
  // nothing in v2 hides the app's tab bar; START sits above it
  assert.ok(!v2css.includes("wb-bottom"));
  // the hall has no switch; the menu's own address still opens it at rest
  const on = draw({ v2: v2Mod.HALL_V2 });
  const hall = on.slice(on.indexOf('<section class="fh-hall"'), on.indexOf('<section class="fh-room"'));
  assert.ok(!hall.includes("hv-mode"));
  assert.equal(v2Mod.MENU_HASH, "#more-horror");
  assert.ok(slideSrc.includes('if (typeof window !== "undefined" && window.location.hash === MENU_HASH) { byLink.current = true; onSlide("fade"); }'));
});

test("THEIR HORROR FILMS AT THE PAGE'S FOOT (\"doesn't need a tab button… similar to how Creator has past creations\"); the pill says what it holds", () => {
  // the Creator's shelf, in the house's dark: a strip of covers, a tap opens one, "See all in Archive ›" — under START
  const on = draw({ v2: v2Mod.HALL_V2 });
  assert.ok(on.includes('<section class="hv-films" aria-labelledby="hv-films-h"><div class="hv-films-h"><b id="hv-films-h">Your horror films</b><a class="hv-films-all" href="/web/archive">See all in Archive ›</a></div>'));
  assert.ok(on.includes('<a class="hv-films-piece" href="/web/archive?open=f1" data-film="f1" title="TEST · Fake Tape" aria-label="TEST · Fake Tape">') && !on.includes('hv-films-pt">'), "no second caption under the cover");
  assert.ok(on.indexOf('class="fh-startbar"') < on.indexOf('class="hv-films"'), "under START");
  // none yet: nothing at all — no empty box
  assert.ok(!draw({ v2: v2Mod.HALL_V2, films: [] }).includes('class="hv-films"'));
  // the hall has no films button; the same films as ever (the page's `films`)
  assert.ok(!on.includes('class="hv-sh-films'));
  assert.ok(view.includes("const shelfFilms = v2 && films.length ? ("));
  assert.ok(v2css.includes(".fh.is-v2 .hv-films-thumb{position:relative;display:block;width:112px;height:150px;"));
  // the pill and the menu say what they hold
  assert.ok(on.includes(GO_PILL));
  for (const w of ["See all in Archive", "More horror", "Formats you can only make here."]) assert.equal(dict.split("\n  " + JSON.stringify(w) + ": ").length - 1, 5, w);
});

test("THE MUSIC VIDEO'S CAST PICKER IN THE HALL (\"the cast picker from music video that has the create option also\"): one component, both pages", () => {
  // ONE component (FilmRooms.tsx → CastFaceRow): the Music Video's star picker draws with it…
  const rooms = read("app", "components", "film", "FilmRooms.tsx");
  assert.ok(rooms.includes("export function CastFaceRow("));
  assert.ok(ui.includes("<CastFaceRow t={t} icons={castIcons} hint={peekHint}") && ui.includes("create={artistCreate} upload={{ busy: artistPhotoBusy, onFile: uploadArtistPhoto }}"));
  // …and so does the house's picker for a person's place (the monster keeps its own tray)
  assert.ok(view.includes('{v2 && typeof tray.slot === "number" ? v2Pick(casting, tray.slot) : v2 && tray.slot === "monster" && casting.monster ? v2PickAnomaly(casting) : <RoomCastTray casting={casting} open={tray.slot} onClose={() => setTray(null)} t={t} />}'));
  assert.ok(view.includes('<CastFaceRow layout="grid" className="hv-pickrow" t={t} icons={PICK_ICONS}') && view.includes("create={kind ? null : c.maker?.create} upload={kind ? null : c.maker?.upload}"));
  // the same taps as ever: a face → onStar(place, id); "We cast it for you" / "Leave it empty" → onStar(place, null)
  assert.ok(view.includes("onPick={(f) => { already.mark(f.key, slot); c.onStar(slot, f.key); }} />") && view.includes("onPick: () => c.onStar(slot, null) }}"));
  // every way in opens it: a figure (straight to "Swap Isla" — no cast file between), the bar, "+ Add cast", the row
  assert.ok(view.includes('const openItem = (it: StageItem) => openTray(it.slot, phone ? "studio" : "hall");'));
  assert.ok(!view.includes("onCast="), "no cast bar: a figure, an empty place, the row — each opens the picker");
  // Create and Upload: the page's own (web.film.tsx) — made free, then kept through the character dialog (CharacterForge)
  assert.ok(ui.includes("maker: castMaker,") && ui.includes('castMakerFetcher.submit({ intent: "makeArtist", artistDesc: desc }, { method: "post" });'));
  assert.ok(ui.includes("setKeepRef.current = (s) => setKeep({ img: s.img, name: s.name, look: s.look, ...keepGuess(s.look) });"));
  // drawn: Auto, Create, Upload, then the faces — four across on the phone's sheet, the chosen one ticked
  const say2 = (s: string) => s;
  const ic = { auto: "A", create: "C", upload: "U", check: "✓", spin: "…" };
  const row = renderToStaticMarkup(React.createElement((roomsMod as { CastFaceRow: unknown }).CastFaceRow, {
    layout: "grid", t: say2, icons: ic, onPick: nothing,
    auto: { label: "We cast it for you", title: "We cast it for you", on: false, onPick: nothing },
    create: { open: true, onToggle: nothing, desc: "TEST a tall man", onDesc: nothing, onMake: nothing, busy: false, placeholder: "e.g.", makeLabel: "Make it — free" },
    upload: { busy: false, onFile: nothing },
    faces: [{ key: "isla", img: "/avatars/isla_0.jpg", name: "Isla", on: true }, { key: "cole", img: "/avatars/cole_0.jpg", name: "Cole", on: false, note: "in the film" }],
  }));
  assert.ok(row.includes('<div class="mm-artistpick cfr-grid">'));
  for (const w of [">We cast it for you<", ">Create<", ">Upload<", ">Isla<", ">Cole<", '<small class="cfr-note">in the film</small>', 'aria-pressed="true"', '<div class="mm-propmaker">', ">Make it — free<"]) assert.ok(row.includes(w), w);
  assert.ok(v2css.includes(".fh.is-v2 .hv-pick .mm-artistpick.cfr-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));"));
});

test("A PAGE IN THE SITE, IN THE POOL ROOM'S LOOK (\"horror pasted over the website\"; \"the backrooms pools vibe doesn't match\"): two looks, one constant; START the standard button; 2.5×", () => {
  // THE TILE LOOK, final (the owner, 2026-12-11) — the deep end deleted; the house carries it as a class, v2 only
  assert.ok(view.includes('${v2 ? " is-v2 hv-look-tile" : ""}'));
  assert.ok(v2css.includes(".fh.is-v2.hv-look-tile .fh-room{background:#F3F7F6;background-image:linear-gradient(") && !v2css.includes("hv-look-deep"));
  // inside the page's margins: the hall and the studio one rounded card, the picture's foot fading into the studio
  assert.ok(v2css.includes(".fh.is-v2{margin:0;background:transparent;}") && v2css.includes(".fh.is-v2 .fh-hall{border-radius:18px 18px 0 0;") && v2css.includes(".fh.is-v2 .fh-hall::after{content:\"\";position:absolute;z-index:2;left:0;right:0;bottom:0;height:34px;"));
  // START: the Music Video's own — full width, the green gradient, not stuck to the screen
  assert.ok(v2css.includes(".fh.is-v2 .fh-start{width:100%;height:auto;min-height:60px;") && v2css.includes("background:linear-gradient(135deg,#0C7A46,#15B165 55%,#1EA85C)"));
  assert.ok(v2css.includes(".fh.is-v2 .fh-startbar,.fh.is-v2[data-v2dock] .fh-startbar,.fh.is-v2[data-hero][data-v2dock] .fh-startbar{position:static;"));
  // the ride: 2.5×, ~3.1 s each way; the fly-past ~0.5 s, the fly-back 0.7 s, the cards' travel the last 0.55 s
  assert.equal(v2Mod.RIDE_RATE, 2.5);
  assert.equal(v2Mod.FLY_IN_S, 0.7);
  assert.equal(v2Mod.APPROACH_S, 0.55);
});

test("THE PAINTED HALL ACROSS THE RIDE: the films were made before the words were painted — the still crossfades to the film as it starts (150 ms) and back as Back ends; the stills' new address past the immutable cache", () => {
  assert.deepEqual(v2Mod.INK_MS, { tall: 150, wide: 150 });
  assert.equal(v2Mod.SLIDE.hall, "/film-rooms/horror-house-hall.jpg?v=1");
  assert.equal(v2Mod.SLIDE.hallTall, "/film-rooms/horror-house-hall-tall.jpg?v=1");
  assert.ok(slideSrc.includes('<img className="hv-rb-ink" src={SLIDE.hallTall} alt="" draggable={false} />'), "the whole still, over the film");
  assert.ok(slideSrc.includes("anims.push(...inkFade(rp, !!clip.tall, 0));"), "it fades out as the film plays");
  assert.ok(slideSrc.includes("now >= end - (INK_LEAD_MS / 1000) * RIDE_RATE) { inked = true; anims.push(...inkFade(rp, !!clip.tall, 1)); }"), "it fades in over Back's last moment");
  assert.ok(v2src.includes("export const INK_LEAD_MS = 320;"), "begun early enough to be whole before home");
  assert.ok(v2css.includes(".fh.is-v2.hv-ridebox .hv-rb-ink{position:absolute;inset:0;") && v2css.includes(".fh.is-v2.hv-ridebox.is-back .hv-rb-ink{opacity:0;}"));
  const sizes = (f: string) => { const b = fs.readFileSync(path.join(root, "public", "film-rooms", f)); for (let i = 2; i < b.length; ) { const m = b[i + 1]; if (m >= 0xc0 && m <= 0xc2) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)]; i += 2 + b.readUInt16BE(i + 2); } return []; };
  assert.deepEqual(sizes("horror-slide-hall.jpg"), [1920, 1156]);
  assert.deepEqual(sizes("horror-slide-hall-tall.jpg"), [900, 1234]);
});

test("THE LIVE REVIEW, 2026-12-11 (a 390 phone, a 1536 × 730 laptop): the picker, the More Horror room and the studio, tidied", () => {
  // THE PICKER: a wide screen's is ONE sheet with its title and count inside; its grid scrolls with no bar; a face not in
  // yet is a quiet tile in the sheet's own tone; opening it from the hall never moves the page
  assert.ok(v2css.includes(".fh.is-v2 .fh-tray.fh-drawer{display:flex;flex-direction:column;border-radius:12px;overflow:hidden;"));
  assert.ok(v2css.includes(".fh.is-v2 .fh-tray.fh-drawer .hv-tray-top{display:flex;align-items:baseline;justify-content:space-between;"));
  assert.ok(v2css.includes(".fh.is-v2 .hv-pick .mm-artistpick.cfr-grid{scrollbar-width:none;}") && v2css.includes(".fh.is-v2 .hv-pick .fs-rface-img{background-color:var(--hv-ph);}"));
  // (and never past the screen’s foot on a short laptop: as tall as the hall and the screen allow, the grid scrolling inside)
  assert.ok(v2css.includes(".fh.is-v2 .fh-tray.fh-drawer{top:auto;max-height:calc(min(100%,100vh - var(--fh-top,0px)) - 36px);}") && v2css.includes(".fh.is-v2 .fh-tray.fh-drawer{bottom:calc(18px + max(0px,560px - 100vh + var(--fh-top,0px)));}"));
  assert.ok(view.includes("if (v2 && from === \"hall\" && typeof window !== \"undefined\") {") && view.includes("window.scrollTo(window.scrollX, y)"));
  // "Auto-cast" (the owner's word) with its own icon — never Create's wand; names in one style ("MEI" → "Mei")
  assert.ok(view.includes('const autoWord = extra ? t("Leave it empty") : t("Auto-cast");'));
  assert.ok(view.includes("const PICK_ICONS = { auto: <span className=\"hv-easy\"><AutoPic /></span>, create: WAND,") && view.includes("const ANOM_ICONS = { ...PICK_ICONS, auto: NONE };"));
  const plain = loadTsx(`${view.match(/const plainName = [^\n]+/)![0]}\nexports.plainName = plainName;`, {}).plainName as (n: string) => string;
  assert.deepEqual(["MEI", "VALENTINA", "THE KEEPER", "Danny Test", "mei"].map(plain), ["Mei", "Valentina", "The Keeper", "Danny Test", "mei"]);
  // THE MORE HORROR ROOM: every subtitle read whole (two lines, held for all six), a readable line under the title, no
  // bar, the phone's crop clear of the slide, a bigger grid and Back on a wide screen
  assert.deepEqual(moreLib.MORE_HORROR.tiles.map((x) => x.line), ["Shaky phone footage, filmed as it happens", "Home-video tape with a date stamp", "A fixed camera in the corner of a room", "Porch camera at night, and a knock", "A tape someone shouldn't have", "Walk through it. You set how scary", "A cinematic rite. 18+"]);
  assert.ok(v2css.includes(".fh.is-v2.hv-trip .hv-mcard small{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;min-height:2.6em;"));
  assert.ok(v2css.includes(".fh.is-v2.hv-trip .hv-menu{overflow-x:hidden;scrollbar-width:none;}"));
  assert.ok(v2css.includes(".fh.is-v2.hv-trip .hv-room-scrim{background:radial-gradient(38px 13% at 0 41.5%,rgba(166,176,176,.97) 60%,rgba(166,176,176,0)),") && !/hv-room-pic\{object-position/.test(v2css), "the room's frame stays the ride's last frame");
  assert.ok(v2css.includes(".fh.is-v2.hv-trip .hv-menu-grid,.fh.is-v2.hv-trip .hv-menu-head{max-width:min(880px,calc((100vh - 200px) * 1.2));}"));
  // THE STUDIO: free said the same in both places — only when the page's own flag says so
  const free = draw({ v2: v2Mod.HALL_V2, total: "≈ 145 tokens · 57 seconds", length: { stops: [3, 4, 5], value: 4, onChange: nothing, secondsOf: (n: number) => n * 9, tokensOf: (n: number) => n * 23, minutesOf: (n: number) => [n, n * 2] as [number, number], unit: "scenes", free: true } });
  assert.ok(free.includes('<span class="fh-total">Free right now · 57 seconds</span>') && free.includes('class="fk-len-free"'));
  const paid = draw({ v2: v2Mod.HALL_V2, total: "≈ 145 tokens · 57 seconds" });
  assert.ok(paid.includes('<span class="fh-total">≈ 145 tokens · 57 seconds</span>') && !paid.includes('class="fk-len-free"'));
  assert.ok(v2css.includes(".fh.is-v2 .fk-len:has(.fk-len-free) .fk-len-cost{text-decoration:line-through;"));
  // a phone's cast: the compact chips, not four tall figures; the helper lines small and quiet; no bar under their films
  assert.ok(v2css.includes("  .fh.is-v2 .fh-castrow{display:flex;flex-wrap:wrap;gap:8px;}\n  .fh.is-v2 .hv-stage{display:none;}"));
  assert.ok(v2css.includes(".fh.is-v2 .hv-films-strip{scrollbar-width:none;}"));
  // (the hall's sticky foot is gone — 2026-12-12: one normal page; see THE LAPTOP REVIEW)
  assert.ok(!v2css.includes("var(--fh-below"));
});

test("THE LAPTOP REVIEW, 2026-12-12: no CAM stamp; a taller cast; three dashed places to start; no seam; one normal page", () => {
  // (2) TALLER: every place on one foot line, a third taller than before (30% → 40% of the picture); the anomaly at their
  // scale; a phone draws them a step shorter so the heads stay under STEP 1
  assert.deepEqual(v2Mod.HALL_LINE.tall, { b: 17, h: 40 });
  assert.equal(v2Mod.MONSTER_SPOT.tall.h, v2Mod.HALL_LINE.tall.h);
  assert.ok(v2css.includes(".fh.is-v2 .hv-hc{height:calc(var(--th) * var(--hk,1));}") && v2css.includes("@media(max-width:600px){.fh.is-v2 .hv-sh{--hk:.84;}}"));
  // (3) STARTING OUT: three dashed places, each its own tap, "Add cast" on its dark tag; the anomaly keeps its default
  assert.ok(view.includes("const mine = !s && i < lits && !hv ? auto?.stand[i] || null : null;") && view.includes("shade: !s && (!!hv || i >= lits) };"));
  const first = draw({ v2: v2Mod.HALL_V2 }, { monster: { picked: kit("keeper"), roster: [kit("keeper")] } });
  assert.equal(count(first, 'class="hv-hc is-add'), 3);
  assert.ok(first.includes(">KEEPER</b>"), "the anomaly stands there");
  // …the studio row says the same: one "+" and the anomaly
  const chips = first.slice(first.indexOf('<div class="fh-castrow">'));
  assert.equal(count(chips.slice(0, chips.indexOf("</div>")), 'fh-chip is-open is-add'), 4, "every empty place is the + chip (CSS shows the first)");
  assert.ok(v2css.includes(".fh.is-v2 .fh-chip.is-add ~ .fh-chip.is-add{display:none;}"));
  assert.ok(!chips.includes("is-ours"), "nobody we cast in the row");
  // …the page: a pick takes only the member's own picks (nobody we would cast steps in with it), and Start still casts the
  // empty places (unchanged)
  assert.ok(ui.includes("setStoryPick(swapPick(hallV2On ? hallPicks : hallIds, slot, id, maxPick))") && ui.includes("const back = hallOn && !hallV2On ? hallHandBack(hallIds, slot, hallPair, hallOrder) : null;"));
  assert.ok(ui.includes("if (hallOn && hallIds.join(\",\") !== storyPick.join(\",\")) setStoryPick(hallIds);"), "Start sends whoever the hall casts, as before");
  // (4) NO SEAM: the picture runs past every edge; the hall has no outline of its own
  assert.ok(v2css.includes(".fh.is-v2 .hv-sh-plate{--pw:calc(max(100cqw,calc(100cqh * var(--ar))) + 4px);}") && v2css.includes(".fh.is-v2 .fh-hall{box-shadow:none;}"));
  // (5) ONE NORMAL PAGE on a wide screen: nothing sticks, two rounded cards with a clean gap
  const wide = v2css.slice(v2css.lastIndexOf("@media(min-width:1024px){"));
  assert.ok(wide.includes(".fh.is-v2{column-gap:16px;}") && wide.includes(".fh.is-v2 .fh-hall{position:relative;top:auto;border-radius:18px;}") && wide.includes(".fh.is-v2 .fh-room{border-radius:18px;}"));
  assert.ok(!/position:sticky/.test(v2css), "v2 sticks nothing");
  for (const w of ["Add cast", "Auto-cast"]) assert.equal(dict.split("\n  " + JSON.stringify(w) + ": ").length - 1, 5, w);
});

test("SEVEN FORMATS, 2026-12-12: the past films' names without \"Horror Film — \"; two old starting points live on in Suggest a plot", () => {
  assert.ok(view.includes('{f.title.replace(/^\\s*horror film\\s*[—–:-]\\s*/i, "") || f.title}'));
  const trim = (s: string) => s.replace(/^\s*horror film\s*[—–:-]\s*/i, "") || s;
  assert.deepEqual(["Horror Film — The Night Nurse", "Horror Film - Room 9", "The Smile", "Horror Film — "].map(trim), ["The Night Nurse", "Room 9", "The Smile", "Horror Film — "]);
  const what = surpriseLib.SURPRISE_POOLS.horror.what.map((x) => x.text);
  assert.ok(what.some((x) => x.includes("smiling at their window all night")) && what.some((x) => x.includes("knocks at 3 a.m.")));
});

test("THE SLIDE ROOM casts only who was picked: one actor picked is a film of one — nobody is cast into an Optional place", () => {
  const ui = fs.readFileSync(path.join(root, "app", "routes", "web.film.tsx"), "utf8");
  assert.ok(ui.includes('if (hallV2On && hallPicks.length) { if (hallPicks.join(",") !== storyPick.join(",")) setStoryPick(hallPicks); }'));
  assert.ok(ui.includes('else if (hallOn && hallIds.join(",") !== storyPick.join(",")) setStoryPick(hallIds);'), "an untouched hall is still auto-cast");
});
