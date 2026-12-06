/* THE GENRE HOUSES ON THE PAGE — the switches, the wiring, the sheet, and the house drawn with a scene
 * (app/routes/web.film.tsx; app/components/film/HorrorHouse.tsx, GenreHouseParts.tsx, genre-house-css.ts).
 *
 * The owner, 2026-12-06: "We need interactive hubs similar to horror for all of the themes and unique to the themes with
 * a 'special' similar to caught on film section in horror". Everything new ships ADMIN-ONLY behind a switch, exactly as
 * found footage does: a member's page is the page it was, and Horror — handed no scene — is drawn exactly as it was.
 * What these tests hold: the loader's gates; the page's lines (one stamp, one scene, one sheet, the special's handler —
 * which never puts words in an address and never over a set premise — and Drama's teller, taken from an operator only);
 * Horror's own sheet unchanged to the byte; the genre sheet naming a scene in every rule; and the real house, drawn by
 * React's server renderer with a TEST scene, showing the house's things and none of Horror's. */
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
import * as housesLib from "../app/lib/film-houses.ts";
import { FILM_HEROES, heroShelves } from "../app/lib/film-heroes.ts";
import { ROOM_SHAPES, filmRooms, roomOf } from "../app/lib/film-rooms.ts";
import { GENRE_HOUSES, houseUp } from "../app/lib/film-houses.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (...p: string[]) => fs.readFileSync(path.join(root, ...p), "utf8").replace(/\r\n/g, "\n");
const ui = read("app", "routes", "web.film.tsx");
const view = read("app", "components", "film", "HorrorHouse.tsx");
const parts = read("app", "components", "film", "GenreHouseParts.tsx");
const count = (hay: string, needle: string) => hay.split(needle).length - 1;
const between = (s: string, a: string, b: string) => { const i = s.indexOf(a); return i < 0 ? "" : s.slice(i, s.indexOf(b, i)); };

test("the loader: the houses and their specials are an operator's, each behind its own switch", () => {
  assert.equal(count(ui, "const genreHouses = genreHouseKeys(process.env.FILM_GENRE_HOUSES, isAdminEmail(account.email));"), 1);
  assert.equal(count(ui, "genreSpecials: isAdminEmail(account.email) && switchOn(process.env.FILM_SPECIALS),"), 1);
  assert.equal(count(ui, "    genreHouses,\n"), 1);
  // their shelves: off the same rows "Next episode" already read — no query of their own
  assert.ok(ui.includes("  }), 6, genreHouses);\n  return json({"));
});

test("the page: one stamp, one scene, one sheet — and the scene is handed to the house only", () => {
  // the stamp, on its own line after the rooms are made (rooms are made fresh on every render: the stamp is on new objects)
  assert.ok(ui.includes("  const rooms = hubs ? filmRooms(shelves, { lyric: d.lyricVideo, cam: d.foundFootage }) : [];\n  houseUp(rooms, d.genreHouses);\n"));
  assert.equal(count(ui, "houseUp("), 1);
  assert.equal(count(ui, "const genreScene = house && room?.house ? sceneOf(room.key, d.genreSpecials) : undefined;"), 1);
  // the sheet: only while a genre house is open, after Horror's
  assert.equal(count(ui, "{house && genreScene && <style dangerouslySetInnerHTML={{ __html: GENRE_HOUSE_CSS }} />}"), 1);
  assert.ok(ui.indexOf("__html: GENRE_HOUSE_CSS") > ui.indexOf("{house && <style dangerouslySetInnerHTML={{ __html: FILM_HOUSE_CSS }} />}"));
  // the house's props: after `films=`, before `casting=` — and none of them on the plain room
  const house = between(ui, "<FilmHouse key={room.key} room={room}", "casting={roomCasting} summary={roomSummary} t={t} />");
  const plain = between(ui, "<FilmRoom key={room.key} room={room}", "casting={roomCasting} summary={roomSummary} t={t} />");
  assert.ok(house.includes("scene={genreScene} parts={genreScene ? GENRE_PARTS : null} onSpecial={takeSpecial} teller={tellerRow}"));
  assert.ok(house.indexOf("scene={genreScene}") > house.indexOf("films={d.roomFilms[room.key] || []}"));
  for (const p of ["scene=", "parts=", "onSpecial=", "teller="]) assert.ok(!plain.includes(p), `the plain room is handed no ${p}`);
});

test("a special's tap: the page's own handler — words never in an address, never over a set premise", () => {
  const take = between(ui, "  const takeSpecial = (item: SpecialItem) => {", "  /* DRAMA'S SPECIAL");
  assert.ok(take.length > 0);
  assert.ok(take.includes("if (g.handoff && words) { try { window.sessionStorage.setItem(IDEA_HANDOFF_KEY, packHandoff(words, Date.now())); }"), "handed over in this tab only, and only where the special takes words");
  assert.ok(take.includes("navigate(g.href);"));
  assert.ok(!/idea=|prompt=|topic=|encodeURIComponent/.test(take), "no words in an address");
  // a walk: that room on this page, with its pick made; the card's idea in the page's own box
  assert.ok(take.includes("setRingDoor(null); setRoomKey(r.key); setRoomPick(pick);") && take.includes("syncRoom(r, pick);") && take.includes("navigate({ search: `?room=${r.key}` }, { preventScrollReset: true });"));
  // nothing is made, sent or spent by it
  assert.ok(!/fetch\(|submit\(|fetcher|enterFormat\(/.test(take));
});

test("Drama's teller: the narrator becomes their voice, and the name is taken from an operator only, for a name in the cast", () => {
  // (the review of 2026-12-06 found this did not work: the name was checked against `cast`, which a narrated film never
  //  sends, and no write of the script was told who tells it. Now: checked against the picked cast the request sends —
  //  storyCast — right where it is read, and handed to EVERY write of the script and to the film's job)
  const act = between(ui, "  let filmTeller = \"\";", "  // THE LANGUAGE IT IS TOLD IN");
  assert.ok(act.length > 0 && ui.indexOf("  let filmTeller = \"\";") > ui.indexOf("const storyCast = tmpl.lipSyncSinger"), "read right after the picked cast");
  assert.ok(act.includes("if (narrated && isAdminEmail(account.email)) {"), "an operator's, for a narrated film");
  assert.ok(act.includes("const who = want ? storyCast.find((c) => nameTok(c.name) === nameTok(want)) : undefined;") && act.includes("if (who) filmTeller = who.name;"), "only a name in the cast this request sends, in its own spelling");
  assert.ok(!ui.includes("(cast || []).some((c) => c.name === want)"), "never the acted storyboard's `cast`");
  assert.equal(count(ui, "let filmTeller"), 1);
  // …to the free preview's write, the scene stills' own write, and the film's job
  const preview = between(ui, "  if (intent === \"previewFilmTreatment\") {", "      let treatment;");
  assert.ok(preview.includes("...(narrated && filmTeller ? { teller: filmTeller } : {})"), "the preview's write is told who tells it");
  const scenes = between(ui, "  if (intent === \"previewFilmScenes\") {", "const { narratedSceneSeeds }");
  assert.ok(scenes.includes("mode: \"narrated\", ...(filmTeller ? { teller: filmTeller } : {}), cast: storyCast.map("), "the scene stills' write too");
  assert.ok(ui.includes("        ...(narrated && filmTeller ? { filmTeller } : {}),\n"), "and the film's job");
  // the page sends it with every form that writes or previews a narrated script — and with Generate
  assert.ok(ui.includes("{narrated && tellerFace && <input type=\"hidden\" name=\"filmTeller\" value={tellerFace.name} />}"));
  assert.equal(count(ui, "...(narrated ? { filmMode: \"narrated\" } : {}), ...(narrated && tellerFace ? { filmTeller: tellerFace.name } : {}),"), 2, "writeTreatment and firePreviewScenes");
  for (const intent of ["previewFilmTreatment", "previewFilmScenes"]) {
    const sub = between(ui, `{ intent: "${intent}", template,`, "{ method: \"post\" }");
    assert.ok(sub.includes("filmTeller: tellerFace.name"), intent);
  }
  const row = between(ui, "  const tellerRow = ", "  const startRoom = () => {");
  assert.ok(row.includes("faces: hallFaces.filter((r) => !!r.voiceId).map(roomFace),") && row.includes("setNarrPick(r.voiceId);"));
  assert.ok(ui.includes("useEffect(() => { setTellerId(null); }, [roomKey]);"), "forgotten with the room");
  // (a script written for one teller is theirs: another teller, or none, starts it over — not on the first render)
  const reset = between(ui, "  const tellerWas = useRef<string | null>(null);", "  const tellerFace = ");
  assert.ok(reset.includes("if (tellerWas.current === tellerId) return;") && reset.includes("setTreatment(null); setSeeds(null); setFrames([]); setCast([]);") && reset.includes("}, [tellerId]);"));
});

test("Drama's teller, picked in an Acted house: the telling switches FIRST, so the teller's voice and cast are the last updates queued", () => {
  // (the review of 2026-12-06: pickRoom → syncRoom → switchHero queues setNarrPick("") and an emptied cast; queued after
  //  the teller's own updates, they won — the narrator went back to the format's voice and the teller left the cast)
  const pick = between(ui, "    onPick: (id: string | null) => {", "  } : null;");
  const at = (s: string) => { const i = pick.indexOf(s); assert.ok(i >= 0, s); return i; };
  assert.ok(at("if (roomPick === \"acted\" && room?.options.some((op) => op.key === \"told\")) pickRoom(\"told\");") < at("setHallHeld(true);"));
  assert.ok(at("setHallHeld(true);") < at("if (hallOn) setStoryPick(hallIds);") && at("if (hallOn) setStoryPick(hallIds);") < at("setNarrPick(r.voiceId);"));
  assert.equal(count(pick, "pickRoom("), 1);
  // (what React does with one tap's updates: the last one queued for a state wins)
  const last = <T,>(queue: T[]): T => queue[queue.length - 1];
  assert.equal(last(["", "voice:mei"]), "voice:mei", "switchHero's \"\" first, then the teller's voice: the teller is heard");
});

test("Horror is Horror: its sheet unchanged to the byte, and its file imports nothing new", () => {
  const css = view.slice(view.indexOf("export const FILM_HOUSE_CSS"));
  // (taken 2026-12-06, before the genre houses were built)
  assert.equal(crypto.createHash("sha256").update(css).digest("hex"), "39843612c124c4f5557d7fb95107361a6e124a918dfea2aba3cce721a63925e6");
  // the genre's types only — erased when it is built — and nothing of the genre pieces' (they are handed in)
  assert.ok(view.includes('import type { GenreScene, SpecialItem } from "../../lib/film-houses";'));
  assert.ok(!/from "\.\/GenreHouseParts"|from "\.\/genre-house-css"/.test(view));
  assert.equal(count(view, "<video"), 2);
});

test("the pieces draw and report — nothing stored, fetched or sent — and play their films through the house's own clip", () => {
  assert.ok(!/sessionStorage|localStorage|fetch\(|<form|<Form|\.submit\(|useFetcher|document\.cookie/.test(parts));
  assert.equal(count(parts, "<video"), 0);
  assert.ok(parts.includes('import { HouseClip, type HouseLit, type HouseTeller } from "./HorrorHouse";'));
  // (the moment runs only where it may: not under less motion, not hidden, not scrolled away, not on the way in)
  assert.ok(parts.includes('if (plane !== "set" || calm || typeof window === "undefined") return;'));
  assert.ok(parts.includes('if (!document.hidden && seenNow.current && !root.classList.contains("is-arriving")) {'));
});

/* ---- the real house and pieces, transpiled and drawn by React's server renderer (as tests/film-room-house.test.ts does) ---- */
const requireCjs = createRequire(import.meta.url);
function loadTsx(file: string[], mods: Record<string, unknown>): Record<string, unknown> {
  const ts = requireCjs("typescript");
  const js: string = ts.transpileModule(read(...file), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  const mod = { exports: {} as Record<string, unknown> };
  new Function("module", "exports", "require", js)(mod, mod.exports, (id: string) => (id in mods ? mods[id] : requireCjs(id)));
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
const partsMod = loadTsx(["app", "components", "film", "GenreHouseParts.tsx"], { "./HorrorHouse": houseMod }) as { GENRE_PARTS: Record<string, unknown>; SpecialWing: unknown };
const cssMod = loadTsx(["app", "components", "film", "genre-house-css.ts"], { "../../lib/film-houses": housesLib }) as { GENRE_HOUSE_CSS: string };
const say = (s: string, p?: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(p?.[k] ?? `{${k}}`));
const nothing = () => {};
// (TEST data: stock cast only — TUNDE, MEI — and a fake title)
const kit = (id: string) => ({ id, name: id.toUpperCase(), img: `/avatars/${id}_0.jpg`, spin: { base: `/kits/${id}/`, q: "", n: 60, w: 400, h: 900, dir: -1 } });
const rooms = filmRooms(heroShelves([...FILM_HEROES], { still: true }), { lyric: true, cam: true });
houseUp(rooms, Object.keys(GENRE_HOUSES));
const draw = (key: string, over: Record<string, unknown> = {}) => {
  const room = roomOf(rooms, key)!;
  return renderToStaticMarkup(React.createElement(houseMod.FilmHouse, {
    room, arrive: false, topic: "", ideaMax: 400, onTopic: nothing, pick: room.options[0].key, onPick: nothing, starters: ["TEST starter"],
    cast: [kit("tunde"), kit("mei"), kit("omar")], monsters: [kit("howl")], films: [{ id: "f1", title: "TEST · Fake Film", video: "/renders/test.mp4", poster: null, told: "told" }],
    stillOf: (m: string) => `/still-${m}.jpg`, onBack: nothing, onStart: nothing, onCamera: nothing,
    length: { stops: [3, 4, 5], value: 4, onChange: nothing, secondsOf: (n: number) => n * 7, tokensOf: (n: number) => n * 23, minutesOf: (n: number) => [n, n * 2] as [number, number], unit: "scenes", free: true },
    shape: { value: "9:16", options: ROOM_SHAPES, armed: null, onPick: nothing }, total: "TEST total", surprise: { armed: false, onTap: nothing },
    casting: { stars: [null, null], lit: 2, roster: [kit("tunde"), kit("mei")], monster: null, armed: null, onStar: nothing, onMonster: nothing, auto: { stand: [kit("tunde"), kit("mei")], coming: null, revolving: false, onTurn: nothing, onHold: nothing } },
    summary: "TEST HOUSE", t: say, scene: GENRE_HOUSES[key], parts: partsMod.GENRE_PARTS, onSpecial: nothing, ...over,
  }));
};

test("a genre house, DRAWN: its scene, its special at the left door, its shelf — and nothing of Horror's monster", () => {
  for (const key of Object.keys(GENRE_HOUSES)) {
    const s = GENRE_HOUSES[key];
    const html = draw(key);
    assert.ok(html.startsWith(`<div id="fr-room" class="fh" data-room="${key}" data-wing="studio" data-scene="${key}"`), key);
    for (const gone of ["fh-d-mon", "fh-eyes", "fh-lurk", "fh-mon-pic", "fh-near", "fh-gap", "Caught on camera", "Choose your monster", "HOWL"]) assert.ok(!html.includes(gone), `${key}: no ${gone}`);
    assert.ok(html.includes(`<img class="fh-set-pic" src="${s.set.still}" alt=""`), `${key}: its own photograph`);
    assert.ok(html.includes(`<span class="fh-sign-t">${s.special!.title}</span><small>${s.special!.line.replace(/'/g, "&#x27;")}</small>`), `${key}: its special's words`);
    assert.ok(html.includes(`<span class="fh-sign-t">${s.set.shelf}</span><small>1 film</small>`), `${key}: its shelf`);
    assert.ok(html.includes(`<h2>${s.head}</h2>`), `${key}: its heading`);
    assert.equal(count(html, 'class="gh-lights gh-set"'), 1);
    assert.equal(count(html, 'class="gh-lights gh-cast"'), 1);
    assert.ok(html.includes('<i class="fh-emit fh-recpool" aria-hidden="true"></i>'), `${key}: the line of light under its door`);
    // what the hall carries that can be tapped: the way back, the special's door, the shelf, the cast
    const hall = html.slice(html.indexOf('<section class="fh-hall"'), html.indexOf('<section class="fh-room"'));
    assert.deepEqual((hall.match(/<(?:button|a) [^>]*class="([^"]*)"/g) || []).map((x) => /class="([^" ]*(?: fh-d-\w+)?)/.exec(x)![1]).slice(0, 3), ["fh-back", "fh-door fh-d-ff", "fh-door fh-d-films"], key);
    assert.ok(!html.includes("gh-soon") === s.special!.ready, `${key}: "Soon" until it is made through the app`);
  }
  // the specials switched off: no door, no line of light under it
  const off = draw("comedy", { scene: { ...GENRE_HOUSES.comedy, special: null } });
  assert.ok(!off.includes("gh-door") && !off.includes("fh-recpool") && !off.includes("fh-d-ff"));
  // a house handed no pieces draws its scene's photograph and words, and no special (nothing it cannot draw)
  assert.ok(!draw("drama", { parts: null }).includes("gh-door"));
  // HORROR, handed the pieces but no scene, is drawn exactly as without them
  const horror = (over: Record<string, unknown>) => draw("horror", { scene: undefined, monsters: [kit("howl")], casting: { stars: [null, null], roster: [kit("tunde")], monster: { picked: null, roster: [kit("howl")] }, armed: null, onStar: nothing, onMonster: nothing }, ...over });
  assert.equal(horror({ parts: partsMod.GENRE_PARTS, onSpecial: nothing }), horror({ parts: undefined, onSpecial: undefined }));
  assert.ok(!horror({}).includes("data-scene") && horror({}).includes("Caught on camera") && horror({}).includes("fh-d-mon"));
});

test("a special's wing: a card per idea, where each goes — your own words first where the special takes them", () => {
  const wing = (key: string, over: Record<string, unknown> = {}) => renderToStaticMarkup(React.createElement(partsMod.SpecialWing, {
    scene: GENRE_HOUSES[key], topic: "", hot: null, hovers: true, calm: true, lit: () => ({ onPointerEnter: nothing, onPointerLeave: nothing, onFocus: nothing, onBlur: nothing }), onTake: nothing, onBack: nothing, t: say, ...over,
  }));
  const comedy = wing("comedy", { topic: "TEST idea" });
  assert.ok(comedy.indexOf('data-item="own"') < comedy.indexOf('data-item="fridge"') && comedy.includes("TEST idea"));
  assert.equal(count(comedy, 'class="gh-card '), 4);
  assert.ok(comedy.includes('class="fh-vid gh-look-cctv"') && comedy.includes("Opens Caught on Cam"), "the place by the lobby's own name");
  assert.ok(!/camera maker|Character shows/.test(parts), "no name the customer is never shown");
  // the body cam's premise is set: no "your idea" card, however full the box
  const thriller = wing("thriller", { topic: "TEST idea" });
  assert.ok(!thriller.includes('data-item="own"') && thriller.includes('data-item="traffic"') && thriller.includes("AI dramatization"));
  // Fantasy's cards go into the box; Action's and Romance's open their rooms
  assert.ok(wing("fantasy").includes("Goes into your idea box") && wing("action").includes("Opens the Anime room") && wing("romance").includes("Opens the Music Video room"));
  // Drama's: who of the hall's cast tells it — only those with a voice are handed in
  const drama = wing("drama", { teller: { id: "mei", faces: [kit("tunde"), kit("mei")], onPick: nothing } });
  assert.ok(drama.includes('data-teller="tunde"') && /data-teller="mei" class="fh-chip on" aria-pressed="true"/.test(drama) && drama.includes("Told by MEI"));
  assert.ok(wing("drama", { teller: { id: null, faces: [], onPick: nothing } }).includes("Nobody here has a voice yet. Add someone who does."));
  // Moral's: a show with the stock capybara — said as Channels really makes it (on its own, three a week at the slowest)
  const moral = wing("moral");
  assert.ok(moral.includes("A show with Coco the capybara") && moral.includes('src="/avatars/coco_0.jpg"') && moral.includes("Opens Channels"));
  assert.ok(moral.includes("3 a week at the slowest") && !/weekly|every week/i.test(moral), "no cadence Channels does not have");
});

test("the genre sheet: every rule names a scene, none names Horror, its keyframes are its own — and less motion stills it", () => {
  const css = cssMod.GENRE_HOUSE_CSS;
  const horrorCss = view.slice(view.indexOf("export const FILM_HOUSE_CSS"));
  const noComments = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const noFrames = noComments.replace(/@keyframes [A-Za-z]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, "").replace(/@(?:media|container|supports)[^{]*\{/g, "{");
  const selectors = [...noFrames.matchAll(/(?:^|[{};])\s*([^{}@;][^{}]*?)\{/g)].map((m) => m[1].trim()).filter(Boolean);
  assert.ok(selectors.length > 60, `${selectors.length} rules`);
  for (const sel of selectors) for (const one of sel.split(",")) assert.ok(one.trim().startsWith(".fh[data-scene"), `a rule that does not name a scene: ${one}`);
  assert.ok(!/horror/i.test(noComments), "no rule names Horror");
  const own = [...css.matchAll(/@keyframes ([A-Za-z]+)\{/g)].map((m) => m[1]);
  const horrors = new Set([...horrorCss.matchAll(/@keyframes ([A-Za-z]+)\{/g)].map((m) => m[1]));
  assert.ok(own.length >= 20 && own.every((k) => k.startsWith("gh") && !horrors.has(k)), own.join(","));
  assert.equal(new Set(own).size, own.length, "each keyframe once");
  // every animation it names is one it has (or Horror's own fhFade/fhRec, which it does not name)
  for (const m of css.matchAll(/animation:(gh[A-Za-z]+)/g)) assert.ok(own.includes(m[1]), m[1]);
  // each house has its block, its moment and its entrance
  for (const k of Object.keys(GENRE_HOUSES)) {
    assert.ok(css.includes(`.fh[data-scene=${k}]{--gh-rgb:`), k);
    assert.ok(css.includes(`.fh[data-scene=${k}].is-arriving .fh-black{animation:gh`), `${k}: its own way in`);
  }
  assert.ok(css.includes("@media(prefers-reduced-motion:reduce){\n  .fh[data-scene] .gh-lights b{animation:none !important;}"));
  // (Horror's monster pieces are not drawn in a genre house; if they were, the sheet would hide them)
  assert.ok(css.includes(".fh[data-scene] .fh-near,.fh[data-scene] .fh-gap,.fh[data-scene] .fh-eyes{display:none;}"));
});

test("the sheet, as the review of 2026-12-06 left it: every name reads whole, no marker through a letter, no rule that does nothing", () => {
  const css = cssMod.GENRE_HOUSE_CSS;
  // SCI-FI: no cord through the name ("SCI|-FI"); on a phone the far door's words stand under the ring, not on it
  assert.ok(css.includes(".fh[data-scene=thriller] .fh-title::after,.fh[data-scene=scifi] .fh-title::after{display:none;}"));
  assert.ok(css.includes("@container fhhall not (min-aspect-ratio:1600/1986){.fh[data-scene=scifi] .fh-d-ideas .fh-sign{bottom:calc(73.3% - 27px);--lead:2px;}}"), "a phone's hall only");
  // THRILLER: no hole in the name for the tube (its cage showed through the I), and a dark edge before the glow
  assert.ok(css.includes(".fh[data-scene=thriller] .fh-title{--blb:linear-gradient(#000,#000);}"));
  assert.ok(/\.fh\[data-scene=thriller\] \.fh-title b\{filter:drop-shadow\(0 0 max\(1px,\.12cqw\) rgba\(2,7,12,\.95\)\)/.test(css), "dark edge first");
  // COMEDY: in a wide hall its marker sits on the door's words — never on the camera behind the C of its name
  const wide = (k: string) => (css.match(new RegExp(`@container fhhall \\(min-aspect-ratio:1600/1986\\)\\{\\.fh\\[data-scene=${k}\\] \\.fh-d-ff \\.fh-dot\\{[^}]*\\}`)) || [""])[0];
  assert.ok(wide("comedy").includes("translate:none;"), wide("comedy"));
  for (const k of ["drama", "romance", "fantasy", "moral"]) assert.ok(wide(k).includes("translate:none;"), k);
  // …and the camera's blue light is not lit through the C there (more particular than `.gh-lights b`, which shows it)
  assert.ok(css.includes("@container fhhall (min-aspect-ratio:1600/1986){.fh[data-scene=comedy] .gh-lights .gh-a{display:none;}}"));
  // (the crop meant to stop a picture looking copied changed nothing: each card has its own picture now — dont-know.ts)
  assert.ok(!css.includes("object-position:18% 40%") && !css.includes("nth-child(3n+2)"));
  // the wing's labels wrap to two lines instead of being cut; its pitches are cut in code (cardWords), the box grows
  assert.ok(css.includes(".fh[data-scene] .gh-from{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;") && !/\.gh-from\{[^}]*white-space:nowrap/.test(css));
  assert.ok(css.includes(".fh[data-scene] .fh-idea{field-sizing:content;max-height:7.5em;overflow-y:auto;}"));
});

test("a wing's pitch, cut for its card: the first sentence, at a whole word, with no stray mark before the '…'", () => {
  const cut = (partsMod as unknown as { cardWords: (s: string) => string }).cardWords;
  assert.equal(cut("The letter I never sent"), "The letter I never sent");
  assert.equal(cut("Lights over the lake at 3 a.m."), "Lights over the lake at 3 a.m.", "\"a.m.\" is not the end of a sentence");
  assert.equal(cut("A nurse ends a long shift. Tonight she and the caretaker wait to see who comes."), "A nurse ends a long shift.");
  const long = cut("A nurse coming off a double shift finds her estranged brother waiting by her car, and he has brought the one thing she swore never to see again");
  assert.ok(long.endsWith("…") && long.length <= 83 && !/[,.:;]…$/.test(long) && !/\s…$/.test(long), long);
  assert.ok("A nurse coming off a double shift finds her estranged brother waiting by her car".startsWith(long.slice(0, -1)), "cut at a whole word");
  for (const s of ["One, two, three, four, five, six, seven, eight, nine, ten, eleven, twelve, thirteen, fourteen", "Somebody waits: the door, the hall, the stairs, the landing, the window, the roof, the sky above it all"]) {
    const c = cut(s);
    assert.ok(!/[,.:;—–-]…$/.test(c), c);
  }
  assert.ok(cut("加班的银行柜员得知，那个提出送她回家的安静同事，几个月前就配了她家的钥匙，而且他今晚就在楼下等着她下班回家。").length <= 41);
});
