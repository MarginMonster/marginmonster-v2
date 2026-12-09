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
  new Function("module", "exports", "require", js)(mod, mod.exports, (id: string) => (id in mods ? mods[id] : requireCjs(id)));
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
const v2Mod = loadTsx(v2src, { "../../lib/presenter-kits": kitsStub }) as {
  HALL_V2: Record<string, unknown> & { stockId: (s: unknown) => string | null }; HALL_V2_CSS: string; TURN_MS: number; FEED_START: string;
  stockKitId: (s: unknown) => string | null; voiceOf: (id: string) => string; feedTick: (s: string) => string; CastFile: unknown; Turntable: unknown; CastStage: unknown;
  v2CastLine: (o: { stars: string[]; monster?: string | null }, w: { open: string; and: (n: string) => string; andOpen: string }) => string; nameCase: (s: string) => string;
};

const say = (s: string, p?: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(p?.[k] ?? `{${k}}`));
const nothing = () => {};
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
  assert.equal(crypto.createHash("sha256").update(off).digest("hex"), "820b4274f35f1d48f5b761db56db9dae684ea83d040009587bf93985cdb96b4f");
  for (const mark of ["is-v2", "hv-", "CAM 01", "03:14:07", "Hear their voice", "data-v2door"]) assert.ok(!off.includes(mark), `no ${mark} without v2`);
});

test("THE GATE, on the page: an operator's, in Horror only, behind HORROR_HALL_V2 — and the house imports only v2's type", () => {
  assert.ok(ui.includes("horrorHallV2: isAdminEmail(account.email) && switchOn(process.env.HORROR_HALL_V2),"));
  assert.ok(ui.includes('import { HALL_V2, nameCase, v2CastLine } from "../components/film/HorrorHallV2";'));
  assert.equal(count(ui, "v2={d.horrorHallV2 && room.key === \"horror\" && !genreScene ? HALL_V2 : null}"), 1);
  // (the plain room, FilmRoom, is never handed it: the pieces are named once, on the house)
  assert.equal(count(ui, "? HALL_V2 : null"), 1);
  assert.equal(count(ui.replace(/HORROR_HALL_V2/g, ""), "HALL_V2"), 2);
  // the switch: on unless "off" — for an operator only (isAdminEmail is the loader's own)
  assert.equal(roomsLib.switchOn(undefined), true);
  assert.equal(roomsLib.switchOn(" OFF "), false);
  // the house: v2's TYPE only (erased when built) — the pieces are handed in, as a genre house's are
  assert.ok(view.includes('import type { HallV2 } from "./HorrorHallV2";'));
  assert.ok(!/import \{[^}]*\} from "\.\/HorrorHallV2"/.test(view));
  // v2 draws no film of its own, and the house still draws its two kinds only
  assert.equal(count(v2src, "<video"), 0);
  assert.equal(count(view, "<video"), 2);
});

test("V2, DRAWN: the stock cast turn, a member's own never does; the feed, the doorway's snow, \"Pick a monster\", its own sheet", () => {
  const on = draw({ v2: v2Mod.HALL_V2 });
  assert.ok(on.startsWith('<div id="fr-room" class="fh is-v2" data-room="horror" data-wing="studio"'));
  assert.ok(on.includes(`<style>${v2Mod.HALL_V2_CSS}</style>`) || on.includes("<style>") && on.includes(".fh.is-v2{overflow-x:clip;}"), "its own sheet");
  // the two we cast (stock, lit): each a TURNING figure — the house's own two pictures, at the angle they stand at
  assert.ok(on.includes('<img class="fh-fig-pic hv-turn" src="/kits/tunde/s57.webp?v=1" alt="TUNDE" draggable="false" decoding="sync"/>'), "TUNDE at -3 (dir -1 × turn 3)");
  assert.ok(on.includes('<img class="fh-fig-pic hv-turn" src="/kits/mei/s03.webp?v=1" alt="MEI"'), "MEI at +3");
  assert.equal(count(on, 'class="fh-fig-lit hv-turn"'), 2);
  // …and each keeps "Recommended — tap to change"
  assert.ok(/<button type="button" data-slot="0" data-pos="a" class="fh-fig is-ours" aria-expanded="false" aria-label="TUNDE — Recommended — tap to change">/.test(on));
  // the silhouettes behind them are the house's own figures still — never a turntable
  assert.equal(count(on, ' hv-turn"'), 4);
  // A MEMBER'S OWN CHARACTER NEVER TURNS: their kit is under /renders/ — the house's own figure, as before
  const mine = draw({ v2: v2Mod.HALL_V2 }, { stars: [own("me1"), kit("omar"), null, null], auto: null });
  assert.ok(mine.includes('<img class="fh-fig-pic" src="/renders/kitme1-s03.webp?v=7" alt="TEST ME1"'), "their own figure, the house's way");
  assert.ok(!mine.includes("/renders/kitme1-s03.webp?v=7\" alt=\"TEST ME1\" draggable=\"false\" decoding=\"sync\"/><img class=\"fh-fig-lit hv-turn\""));
  assert.ok(mine.includes('<img class="fh-fig-pic hv-turn" src="/kits/omar/s03.webp?v=1" alt="OMAR"'), "the stock actor beside them turns");
  // THE FEED: a faint REC and its clock, in the hall — the camera's own marks
  assert.ok(on.includes('<div class="hv-osd" aria-hidden="true"><span class="hv-cam">CAM 01</span><span class="hv-rec"><i></i>REC</span><span class="hv-ts">03:14:07</span></div>'));
  // THE DOORWAY'S SNOW, inside the far doorway (cut by it; every word stands over it)
  const gap = on.slice(on.indexOf('<div class="fh-gap"'), on.indexOf("</div>", on.indexOf('<div class="fh-gap"')));
  assert.ok(gap.includes('<i class="hv-door" aria-hidden="true"><i class="hv-snow"></i><i class="hv-roll"></i></i>'));
  // THE MONSTER: the hall asks what the studio's row asks
  assert.ok(on.includes('<span class="fh-whisper">Pick a monster</span><small>from the cast, or we’ll make you one</small>'));
  const picked = draw({ v2: v2Mod.HALL_V2 }, { monster: { picked: kit("howl"), roster: [kit("howl")] } });
  assert.ok(picked.includes('<span class="fh-whisper">HOWL</span><small>Tap to change</small>') && picked.includes('<span class="fh-mon"><img class="fh-mon-pic" src="/kits/howl/s00.webp?v=1"'), "picked: it stands there, named");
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
  assert.ok(css.includes("@media(prefers-reduced-motion:reduce){.fh.is-v2 .hv-snow,.fh.is-v2 .hv-roll,.fh.is-v2 .hv-rec i,.fh.is-v2 .hv-bars b,.fh.is-v2 .hv-file{animation:none !important;}"));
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
  assert.ok(!/url\((?!"data:)/.test(css.replace(/url\(%23n\)/g, "")));
});

test("THE TURN: by the clock, ~6 s a turn, only the shown one's frames, faces you when looked at, still under less motion", () => {
  assert.equal(v2Mod.TURN_MS, 6000);
  const turn = v2src.slice(v2src.indexOf("export function Turntable("), v2src.indexOf("const SWAP"));
  assert.ok(turn.includes('if (calm || asleep || !onScreen || typeof window === "undefined") return;'), "under less motion, asleep, or off the screen: it stands and fetches nothing");
  assert.ok(turn.includes("const io = new IntersectionObserver((seen) => setOnScreen(!!seen[seen.length - 1]?.isIntersecting));"), "on screen is asked of the browser");
  assert.ok(turn.includes("for (let d = 0; d < n; d++) order.push(wrap(start + d));") && turn.includes("img.src = spinFrame(spin, i);"), "its own frames — the turn of the one shown, no one else's");
  assert.ok(turn.includes("const perMs = n / TURN_MS;") && turn.includes("const dt = Math.min(100, now - last);"), "time-based, not frame-counted");
  assert.ok(turn.includes("if (i !== shown && ready[i]) {"), "a frame is shown only once it is decoded");
  assert.ok(turn.includes("const goal = Math.ceil(pos / n - 0.001) * n;") && turn.includes("pos = Math.min(goal, pos + dt * perMs * 3);"), "looked at: round to face you, and it stays");
  assert.ok(turn.includes("return () => { alive = false; cancelAnimationFrame(raf); };"));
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
  assert.deepEqual(Object.values(s).map((x) => x.src).sort(), ["/film-samples/horror-acted.mp4", "/film-samples/horror-pictures.mp4", "/film-samples/horror-video.mp4"]);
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
  assert.ok(!theirs.includes("hv-voice") && !theirs.includes("/renders/kitme1"));
  // the voice is made ON THE TAP, and stopped when the file closes
  const cf = v2src.slice(v2src.indexOf("export function CastFile("), v2src.indexOf("/** THE FEED"));
  assert.equal(count(cf, "new Audio("), 1);
  assert.ok(cf.indexOf("new Audio(") > cf.indexOf("const voice = () => {"));
  assert.ok(cf.includes("return () => { window.removeEventListener(\"keydown\", key); audio.current?.pause(); audio.current = null; };"));
  assert.ok(cf.includes('if (e.key === "Escape") { e.stopPropagation(); onClose(); }'));
  // the house: a STOCK actor's tap opens their file; its Change is the house's own tray; a tray opened anywhere closes it
  assert.ok(view.includes("const openFile = (slot: number) => { hold(); setTray(null); setFile((cur) => (cur === slot ? null : slot)); };"));
  assert.ok(view.includes("useEffect(() => { if (tray) setFile(null); }, [tray]);"));
  assert.ok(view.includes('onChange={() => { setFile(null); openTray(file, phone ? "studio" : "hall"); }} t={t} />'), "on a phone the change is the studio's tray, where the customer is");
  // the words, in all five languages
  for (const w of ["Hear their voice", "In your film", "Change", "Stop", "Close", "Recommended — tap to change", "Pick a monster"]) assert.equal(dict.split("\n  " + JSON.stringify(w) + ": ").length - 1, 5, w);
});

test("THE FEED's clock ticks a second at a time and wraps the day", () => {
  assert.equal(v2Mod.FEED_START, "03:14:07");
  assert.equal(v2Mod.feedTick("03:14:07"), "03:14:08");
  assert.equal(v2Mod.feedTick("03:14:59"), "03:15:00");
  assert.equal(v2Mod.feedTick("23:59:59"), "00:00:00");
  const feed = v2src.slice(v2src.indexOf("export function Feed("), v2src.indexOf("/** THE DOORWAY'S SNOW"));
  // never under less motion, in a hidden tab, off the screen, on the way in, in the blackout or a cut
  assert.ok(feed.includes("if (!el || calm) return;") && feed.includes("if (!root || calm) return;"));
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
  assert.ok(v2line.includes("{ stars: hallFaces.map((r) => nameCase(r.name)), ...(roomCasting.monster ? { monster: pickedMonster ? nameCase(pickedMonster.name) : null } : {}) },"));
  assert.ok(v2line.includes('{ open: t("Your cast"), and: (name) => t("and {name}", { name }), andOpen: t("and a monster") },'));
  assert.ok(!/vs|we pick|we cast|toUpperCase/.test(v2line), "never the old words, never in capitals");
  assert.ok(ui.includes("const hallV2On = !!d.horrorHallV2 && room?.key === \"horror\" && !genreScene;") && ui.includes("v2Summary={roomSummaryV2}"));
  // THE HOUSE says it only with v2 — handed v2's line without v2, it says the page's own line, as before
  assert.ok(view.includes("if (v2 && v2Summary) summary = v2Summary;"));
  const line = (over: Record<string, unknown>) => { const h = draw(over); const a = h.indexOf('<p class="fh-sum" id="fr-sum">'); return h.slice(a, h.indexOf("</p>", a)); };
  assert.ok(line({ v2Summary: "Tunde & Mei and a monster · Narrated Video" }).endsWith(">TEST summary"), "no v2: the page's own line");
  assert.ok(line({ v2: v2Mod.HALL_V2, v2Summary: "Tunde & Mei and a monster · Narrated Video" }).endsWith(">Tunde &amp; Mei and a monster · Narrated Video"));
  for (const k of ["Your cast", "and a monster", "and {name}"]) assert.equal(dict.split("\n  " + JSON.stringify(k) + ": ").length - 1, 5, k);
});

test("A PHONE · THE CAST STAGE: one big figure — a stock actor turning, anybody else their portrait, big and still — the monster's card after them", () => {
  const stage = (items: unknown[]) => renderToStaticMarkup(React.createElement(v2Mod.CastStage, { items, calm: false, onOpen: nothing, t: say }));
  const html = stage([
    { key: "s0", kind: "star", slot: 0, face: kit("tunde"), ours: true },
    { key: "s1", kind: "star", slot: 1, face: own("me1") },
    { key: "s2", kind: "star", slot: 2, face: flat("pal") },
    { key: "s3", kind: "add", slot: 3, face: null },
    { key: "monster", kind: "monster", slot: "monster", face: null },
  ]);
  assert.ok(html.startsWith('<div class="hv-stage" role="group" aria-label="Who&#x27;s in it"><div class="hv-stage-row">'));
  // the stock actor TURNS (the stage's own look); a member's own — even one with a kit of theirs — is their PORTRAIT, still
  assert.ok(html.includes('<img class="hv-stage-fig" src="/kits/tunde/s00.webp?v=1" alt="" draggable="false" loading="lazy" decoding="async"/>'));
  assert.ok(html.includes('<img class="hv-stage-pic" src="/renders/me1.jpg"') && html.includes('<img class="hv-stage-pic" src="/renders/pal.jpg"'));
  assert.ok(!html.includes("/renders/kitme1"), "a member's own never turns");
  // each keeps its words: "Recommended — tap to change" for one we cast
  assert.ok(html.includes('aria-label="TUNDE — Recommended — tap to change"') && html.includes("<b>TUNDE</b><small>Recommended — tap to change</small>"));
  assert.ok(html.includes('aria-label="TEST ME1 — Tap to change"'));
  assert.ok(html.includes('data-slot="3" class="hv-slide is-add" aria-label="Add someone"'));
  // the monster's card, after them: an invitation, in the hall's words — or its name once picked
  assert.ok(html.includes('data-slot="monster" class="hv-slide is-monster" aria-label="Pick a monster — from the cast, or we’ll make you one"') && html.includes('<i class="hv-stage-eyes"><b></b><b></b></i>'));
  const picked = stage([{ key: "monster", kind: "monster", slot: "monster", face: kit("howl") }, { key: "s0", kind: "star", slot: 0, face: kit("mei") }]);
  assert.ok(picked.includes('<img class="hv-stage-fig is-mon" src="/kits/howl/s00.webp?v=1"') && picked.includes("<b>HOWL</b><small>Tap to change</small>"));
  // ‹ › for those who do not swipe, and a dot each — the first on the stage
  assert.ok(html.includes('<button type="button" class="hv-stage-go is-prev" aria-label="Previous" disabled="">') && html.includes('<button type="button" class="hv-stage-go is-next" aria-label="Next">'));
  assert.equal(count(html, "<i class=\"on\"></i>"), 1);
  assert.equal(count(html.slice(html.indexOf('class="hv-dots"')), "<i"), 5);
  // only the one ON the stage turns: the others are asleep (and the turn itself fetches only while on screen)
  const code = v2src.slice(v2src.indexOf("export function CastStage("), v2src.indexOf("/** THE FEED"));
  assert.ok(code.includes("asleep={i !== at}"));
  assert.ok(code.includes('el.addEventListener("scroll", on, { passive: true });') && code.includes('const rtl = getComputedStyle(el).direction === "rtl";'));
  // THE HOUSE hands it the hall's people, the first place to add someone, and the monster — on the house's own taps
  assert.ok(view.includes('onOpen={(it) => { if (it.kind === "star") openFile(it.slot as number); else openTray(it.slot, "studio"); }} />'));
  const drawn = draw({ v2: v2Mod.HALL_V2 }, { stars: [own("me1"), kit("omar"), null, null], auto: null });
  assert.ok(drawn.includes('class="hv-slide is-star on" aria-label="TEST ME1 — Tap to change"') && drawn.includes('aria-label="OMAR — Tap to change"') && drawn.includes('class="hv-slide is-add"') && drawn.includes('class="hv-slide is-monster"'));
  // THE SHEET: the stage on a phone only, ONE big frame ~55% of the screen, ‹ › 44 px, the chips' row gone
  assert.ok(v2css.includes(".fh.is-v2 .hv-stage{display:none;}"));
  for (const rule of [".fh.is-v2 .fh-castrow{display:none;}", ".fh.is-v2 .hv-stage{display:block;", "height:max(300px,55svh);", "scroll-snap-type:x mandatory;", ".fh.is-v2 .hv-stage-go{position:absolute;", "width:44px;height:44px;"]) assert.ok(phoneCss.includes(rule), rule);
});

test("A PHONE · LOBBY FIRST, ONE SLIM START PILL, the tab bar stepping away — and the file's close is 44 px", () => {
  // the hall a shorter backdrop with its name; its small figures give way to the stage
  for (const rule of [".fh.is-v2 .fh-hall{height:max(44svh,272px);}", ".fh.is-v2 .fh-cast .fh-fig{display:none;}", ".fh.is-v2 .fh-title{--top:"]) assert.ok(phoneCss.includes(rule), rule);
  // START: one 56 px pill, its line inside it, single and cut short; above the tab bar — or at the foot with the tab bar gone
  for (const rule of [".fh.is-v2 .fh-start{height:56px;min-height:56px;", ".fh.is-v2 .fh-start small{display:none;}", "white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}",
    ".fh.is-v2 .fh-startbar{display:grid;bottom:calc(81px + env(safe-area-inset-bottom,0px));", ".fh.is-v2[data-v2dock] .fh-startbar{bottom:0;padding-bottom:calc(8px + env(safe-area-inset-bottom,0px));}"]) assert.ok(phoneCss.includes(rule), rule);
  assert.ok(v2css.includes("@media(max-width:600px){body:has(.fh.is-v2[data-v2dock]) .wb-bottom{display:none;}}"), "the tab bar steps away only while the studio is on a phone's screen, this page, v2");
  const sheet = v2src.slice(v2src.indexOf("export function Sheet("), v2src.indexOf("/** What the house is handed"));
  assert.ok(sheet.includes('root.toggleAttribute("data-v2dock", !!seen[seen.length - 1]?.isIntersecting)') && sheet.includes('root.removeAttribute("data-v2dock");'), "and it comes back when the house is left");
  // the file and the trays: sheets at the foot of a phone; the close is 44 × 44 everywhere
  assert.ok(v2css.includes(".fh.is-v2 .hv-file-x{position:absolute;right:4px;top:4px;width:44px;height:44px;"));
  assert.ok(phoneCss.includes(".fh.is-v2 .hv-file{position:fixed;") && phoneCss.includes(".fh.is-v2 .fh-sec>.fh-tray{position:fixed;"));
  // (the file is drawn outside the hall on a phone: the hall's own containment would hold a fixed sheet inside it)
  // (…in the root's one v2 place, with the sheet: a new child slot there would renumber React's ids — the gate's hash)
  assert.ok(view.includes("{v2 && !phone ? fileNode : null}") && view.includes("{v2 ? <><v2.Sheet />{phone ? fileNode : null}</> : null}"));
  assert.ok(view.includes('const mq = window.matchMedia("(max-width: 600px)");'));
});

test("A PHONE · HOW IT'S TOLD is a swipe row: the CENTRED card plays its film — only that one; a tap still picks it", () => {
  for (const rule of [".fh.is-v2 .fh-tells{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;", ".fh.is-v2 .fh-tell{flex:0 0 76%;min-width:0;scroll-snap-align:center;"]) assert.ok(phoneCss.includes(rule), rule);
  assert.ok(view.includes("const plays = v2 && phone ? centred === p.key : live;"));
  assert.ok(view.includes("<HouseClip src={clip.src} poster={clip.poster} live={plays} calm={calm} />"), "the film plays by `plays` (and never under less motion — HouseClip's calm)");
  assert.ok(view.includes("}, { root: row, threshold: [0.6] });") && view.includes('row.querySelectorAll(".fh-tell").forEach((el) => io.observe(el));'));
  assert.ok(view.includes("onClick={() => onPick(p.key)}"), "a tap picks it, as before");
  // NO WHITE LINE top to bottom: each sample's own bright door edge is framed out of its card
  for (const [k, w] of [["still", "width:148%;left:-48%;"], ["told", "width:182%;left:0;"], ["acted", "width:116%;left:0;"]] as const) assert.ok(v2css.includes(`.fh.is-v2 .fh-tell[data-pick=${k}] .fh-vid>img,.fh.is-v2 .fh-tell[data-pick=${k}] .fh-vid>video{${w}`), k);
  // a 10 ms tick under a finger that picks — feature-detected, a phone's coarse pointer only, never a desktop
  const sheet = v2src.slice(v2src.indexOf("export function Sheet("), v2src.indexOf("/** What the house is handed"));
  assert.ok(sheet.includes('if (!window.matchMedia?.("(pointer: coarse) and (max-width: 600px)").matches) return;') && sheet.includes("navigator.vibrate?.(10);"));
  // less motion: no autoplay (HouseClip's calm), no turning (the turn's calm), v2's animations stilled
  assert.ok(view.includes("const calm = still || less;") && v2css.includes("@media(prefers-reduced-motion:reduce){"));
});
