/* TWO PAGE ITEMS OF THE FOLLOW-UPS (2026-12-02, testing through the app) — app/lib/film-rooms.ts (the foot of it),
 * app/components/film/FilmRooms.tsx and app/routes/web.film.tsx.
 *
 *   E4  A RELOAD LOSES THE WHOLE SCRIPT: "after a deploy (or any refresh) the Horror room comes back empty — the writer's
 *       script, the edits and the board's pictures are gone, though the board job and its pictures still exist on the
 *       server". A story room's draft is kept in this browser and OFFERED back — one quiet line, never a silent restore —
 *       and Restore reads the board's job again. Switch: FILM_DRAFT_KEEP (=off: nothing kept, read or offered).
 *   E3  THE KIDS HALL SHOWS GROWN-UPS: "the Kids room's 'WHO'S IN IT' revolves MEI / VALENTINA / OMAR (photoreal adults)
 *       above 'You pick the cast in the next step', then the cartoon is written with invented cartoon characters". The
 *       Kids hall shows the approved stock cartoons — or no faces, "We draw the characters for you". Switch:
 *       KIDS_HALL_CAST (=off: the stock people, as it was).
 * Nothing here makes, draws, spends or sends anything: the models are run, the view is drawn by React's own server
 * renderer, and the page's wiring is read from its source.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import * as flowLib from "../app/lib/film-flow.ts";
import * as energyLib from "../app/lib/length-energy.ts";
import * as spinLib from "../app/lib/spin-frames.ts";
import { FILM_HEROES, heroShelves } from "../app/lib/film-heroes.ts";
import { STOCK_CHARACTERS } from "../app/lib/stock-characters.ts";
import {
  FILM_DRAFT_HOURS, FILM_DRAFT_KEY, FILM_DRAFT_MAX_CHARS, FILM_DRAFT_ROOMS, KIDS_DRAWN, dropFilmDraft, filmDraftTitle, filmRooms, kidsHallFaces,
  packFilmDrafts, putFilmDraft, readFilmDraft, readFilmDrafts, roomOf, roomOfHero, switchOn, type FilmDraft,
} from "../app/lib/film-rooms.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (...p: string[]) => fs.readFileSync(path.join(root, ...p), "utf8").replace(/\r\n/g, "\n");
const ui = read("app", "routes", "web.film.tsx");
const view = read("app", "components", "film", "FilmRooms.tsx");
const dict = read("app", "lib", "ui-i18n-dict.ts");
const count = (hay: string, needle: string) => hay.split(needle).length - 1;
const between = (hay: string, a: string, b: string) => { const i = hay.indexOf(a); assert.ok(i >= 0, a); const j = hay.indexOf(b, i + a.length); assert.ok(j > i, b); return hay.slice(i, j); };
const said = (w: string) => assert.equal(dict.split("\n  " + JSON.stringify(w) + ": ").length - 1, 5, `${w}: once in each of the five languages`);
const rooms = filmRooms(heroShelves([...FILM_HEROES], { still: true }), { lyric: true, cam: true });

/* ---- THE SWITCHES ---- */

test("the switches: on unless the server says off — and off is the page as it was", () => {
  for (const v of [undefined, null, "", "on", "1", "yes", "Off-ish"]) assert.equal(switchOn(v), true, String(v));
  for (const v of ["off", "OFF", " Off ", "\toff\n"]) assert.equal(switchOn(v), false, JSON.stringify(v));
  // read in the loader, each once
  assert.equal(count(ui, "filmDraftKeep: switchOn(process.env.FILM_DRAFT_KEEP),"), 1);
  assert.equal(count(ui, "kidsHallCast: switchOn(process.env.KIDS_HALL_CAST),"), 1);
  // FILM_DRAFT_KEEP=off: nothing read, nothing written, nothing offered — every way in hangs on `draftOn`
  assert.ok(ui.includes("const draftOn = hubs && !!d.filmDraftKeep;"));
  assert.ok(ui.includes("    if (!draftOn) return;\n    try { setDrafts(readFilmDrafts(window.localStorage.getItem(FILM_DRAFT_KEY), Date.now())); }"), "read only when on");
  assert.ok(ui.includes("const draftRoom = draftOn && !lyricOn ? roomOfHero(rooms, heroId)?.key ?? null : null;"), "written only under a room, only when on");
  assert.ok(ui.includes("const draftKey = !draftOn || pageHasWork || writing || series || editing || anim === \"in\" ? null :"), "offered only when on");
  assert.ok(ui.includes("if (!draftOn || !was.had || !was.key || treatment || restoring.current) return;") && ui.includes("if (!draftOn || !draftKeeps || !draftRoom || !actionData?.ok || actionData.queued !== \"film\") return;"), "forgotten only when on");
  // KIDS_HALL_CAST=off (or any room but Kids): the very look at the stock people it was
  assert.ok(ui.includes("const kidsHall = hubs && !!d.kidsHallCast && room?.kind === \"kids\";"));
  assert.ok(ui.includes(": d.roster.filter((r) => r.kind === \"person\" && !r.custom && !!r.card?.spin).slice(0, 3).map((r) => ({ id: r.id, name: r.name, spin: r.card!.spin as RoomFace[\"spin\"] }));"));
  assert.ok(ui.includes("const roomDrawn = kidsHall && kidsFaces.length === 0;"));
});

/* ---- E3 · THE KIDS HALL ---- */

/** the kits' own record: a stock face has a turning figure only where it measured as one real turn (presenter-kits.ts) */
const kits = JSON.parse(read("app", "lib", "presenter-kits.json")) as Record<string, { spins?: Array<{ n: number; w: number; h: number; dir: number } | null> }>;
const turns = (id: string) => { const m = kits[id]?.spins?.[0]; return m && m.n && m.w && m.h && (m.dir === 1 || m.dir === -1) ? { base: `/kits/${id}/`, q: "", n: m.n, w: m.w, h: m.h, dir: m.dir as 1 | -1 } : null; };
type Face = { id: string; name: string; kind: "person" | "cartoon" | "monster"; custom: boolean; spin: ReturnType<typeof turns> };
const PEOPLE: Face[] = ["mei", "valentina", "omar"].map((id) => ({ id, name: id.toUpperCase(), kind: "person", custom: false, spin: turns(id) }));
const STOCK: Face[] = STOCK_CHARACTERS.map((a) => ({ id: a.id, name: a.name, kind: (a.kind || "person") as Face["kind"], custom: false, spin: turns(a.id) }));
const MINE: Face[] = [{ id: "c-own-toon", name: "My Toon", kind: "cartoon", custom: true, spin: null }];
const ROSTER = [...MINE, ...PEOPLE, ...STOCK];
/** the page's own rule of who a format's Cast step offers (web.film.tsx → rosterFor), mirrored — and pinned below */
const rosterFor = (format: string) => (format === "kidstv" ? ["cartoon", "person"] : format === "horror" ? ["monster", "person"] : ["person", "monster"]).flatMap((k) => ROSTER.filter((r) => r.kind === k));

test("E3 · the model: the stock cartoons with a turning figure, of what the telling's Cast step offers — never a person, a monster or the customer's own", () => {
  assert.ok(ui.includes("const order: Array<\"person\" | \"cartoon\" | \"monster\"> = format === \"kidstv\" ? [\"cartoon\", \"person\"] : format === \"horror\" ? [\"monster\", \"person\"] : [\"person\", \"monster\"];"), "the mirror above is the page's rule");
  // the approved three (the owner, 2026-11-17: "These three go") each turn
  const toons = STOCK_CHARACTERS.filter((a) => a.kind === "cartoon").map((a) => a.id);
  assert.deepEqual(toons, ["pip", "coco", "dot"]);
  for (const id of toons) assert.ok(turns(id), `${id} has a turning figure`);
  // THE CARTOON: Pip, Coco and Dot — the people its Cast step also offers are never shown over it
  const kids = roomOf(rooms, "kids")!;
  const cartoon = kids.options.find((op) => op.tmpl === "kidstv")!;
  assert.deepEqual(kidsHallFaces(rosterFor(cartoon.tmpl)).map((r) => r.id), ["pip", "coco", "dot"]);
  // THE SING-ALONG's Cast step offers no cartoon: no faces at all (the page then says KIDS_DRAWN)
  const sung = kids.options.find((op) => op.tmpl === "kidsmusicvideo")!;
  assert.deepEqual(kidsHallFaces(rosterFor(sung.tmpl)), []);
  // (UPDATED 2026-12-02, the repair of round 11: with its full stop, as its neighbour "You pick the cast in the next step." has)
  assert.equal(KIDS_DRAWN, "We draw the characters for you.");
  // the rule itself: kind, stock, a figure, once each, three at most
  const toon = (id: string, o: Partial<Face> = {}): Face => ({ id, name: id, kind: "cartoon", custom: false, spin: turns("pip"), ...o });
  assert.deepEqual(kidsHallFaces([toon("a"), toon("b", { spin: null }), toon("c", { custom: true }), toon("a"), { ...toon("d"), kind: "person" }, { ...toon("e"), kind: "monster" }, toon("f"), toon("g"), toon("h")]).map((r) => r.id), ["a", "f", "g"]);
  assert.deepEqual(kidsHallFaces([toon("a"), toon("b")], 1).map((r) => r.id), ["a"]);
  assert.deepEqual(kidsHallFaces([]), []);
  // the page: the telling picked in the room (or the room's first), the Cast step's own roster, the kit's own figure
  assert.ok(ui.includes("const kidsTelling = kidsHall && room ? room.options.find((op) => op.key === roomPick) || defaultOption(room) : null;"));
  assert.ok(ui.includes("const kidsFaces = kidsTelling ? kidsHallFaces(rosterFor(kidsTelling.tmpl).map((r) => ({ id: r.id, name: r.name, kind: r.kind, custom: r.custom, spin: r.card?.spin || null }))) : [];"));
  // …handed to the plain room only (the house is Horror's, and is handed the same `roomCast` it always was)
  assert.equal(count(ui, "drawn={roomDrawn}"), 1);
  assert.ok(ui.includes("onBack={leaveRoom} onStart={startRoom} onCamera={handOffIdea} drawn={roomDrawn}"));
  const house = between(ui, "<FilmHouse key={room.key} room={room}", "casting={roomCasting || musicCasting} summary={roomSummary} t={t} />");
  assert.ok(!house.includes("drawn="));
});

/* the real FilmRoom, drawn (as tests/film-room-phase1.test.ts draws it) */
const requireCjs = createRequire(import.meta.url);
function loadTsx(file: string[], mods: Record<string, unknown>): Record<string, unknown> {
  const ts = requireCjs("typescript");
  const js: string = ts.transpileModule(read(...file), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  const mod = { exports: {} as Record<string, unknown> };
  new Function("module", "exports", "require", js)(mod, mod.exports, (id: string) => (id === "./figure-life" ? { useFigureLife: () => undefined } : id in mods ? mods[id] : requireCjs(id)));
  return mod.exports;
}
const React = requireCjs("react") as { createElement: (type: unknown, props: unknown) => unknown };
const { renderToStaticMarkup } = requireCjs("react-dom/server") as { renderToStaticMarkup: (el: unknown) => string };
const sliderMod = loadTsx(["app", "components", "film", "LengthSlider.tsx"], { "../../lib/film-flow": flowLib, "../../lib/length-energy": energyLib });
const roomsMod = loadTsx(["app", "components", "film", "FilmRooms.tsx"], {
  "./LengthSlider": sliderMod, "../../lib/spin-frames": spinLib,
  "../../lib/presenter-kits": { spinFrame: (s: { base: string }, i: number) => `${s.base}s${i}.webp` },
}) as { FilmRoom: unknown };
const say = (s: string, p?: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(p?.[k] ?? `{${k}}`));
const nothing = () => {};
const drawRoom = (key: string, over: Record<string, unknown> = {}) => {
  const room = roomOf(rooms, key)!;
  return renderToStaticMarkup(React.createElement(roomsMod.FilmRoom, {
    room, topic: "", ideaMax: 400, onTopic: nothing, pick: room.options[0]?.key ?? null, onPick: nothing, starters: ["A shy dragon learns to share"],
    cast: [], stillOf: (m: string) => `/still-${m}.jpg`, onBack: nothing, onStart: nothing, onCamera: nothing, t: say, ...over,
  }));
};
const castOf = (html: string) => { const i = html.indexOf('id="fr-h-cast"'); return i < 0 ? "" : html.slice(i, html.indexOf("</section>", i)); };
const stepNo = (html: string, k: string) => { const m = new RegExp(`id="fr-h-${k}"><em aria-hidden="true">(\\d+)</em>`).exec(html); return m ? Number(m[1]) : null; };

test("E3 · the Kids hall, DRAWN: the cartoons turning in 'Who's in it' — or no faces and one line; the step keeps its number", () => {
  const faces = kidsHallFaces(rosterFor("kidstv")).map((r) => ({ id: r.id, name: r.name, spin: r.spin }));
  const lit = drawRoom("kids", { cast: faces });
  const c = castOf(lit);
  for (const n of ["Pip", "Coco", "Dot"]) assert.ok(c.includes(`<b>${n}</b>`) && c.includes(`alt="${n}"`), n);
  for (const n of ["MEI", "VALENTINA", "OMAR"]) assert.ok(!lit.includes(n), `never ${n} over a cartoon`);
  assert.ok(c.includes("You pick the cast in the next step.") && !c.includes(KIDS_DRAWN));
  // NONE FOR THE TELLING: the heading, the line — not one picture, not one figure
  const none = drawRoom("kids", { cast: [], drawn: true });
  const d = castOf(none);
  assert.ok(d.includes(`<p class="fr-note" data-drawn="">${KIDS_DRAWN}</p>`));
  assert.ok(!/<img|fr-fig|<button/.test(d), "no faces, nothing to tap");
  assert.ok(!d.includes("You pick the cast in the next step."));
  // the steps count as they did: what happens 1, how it's told 2, who's in it 3 — the same in both
  for (const html of [lit, none]) assert.deepEqual(["idea", "pick", "cast"].map((k) => stepNo(html, k)), [1, 2, 3]);
  // NOT GIVEN (the switch off, any other room): exactly as before — no cast, no step for it
  const plain = drawRoom("kids", { cast: [] });
  assert.equal(castOf(plain), "");
  assert.equal(plain, drawRoom("kids", { cast: [], drawn: false }));
  // …and a phase-one room never reads it: Horror with `drawn` is Horror without it
  const casting = { stars: [null, null], roster: [], monster: null, armed: null, onStar: nothing, onMonster: nothing };
  assert.equal(drawRoom("horror", { casting, drawn: true }), drawRoom("horror", { casting }));
  // the view: one gate for it, after the two it always had (their pins: tests/film-rooms.test.ts)
  assert.ok(view.includes("const hasCast = !cams && ((phase1 && !!casting) || cast.length > 0 || (!phase1 && !!drawn));"));
  assert.ok(view.includes(") : !cams && cast.length ? (") && view.includes(") : !cams && !phase1 && drawn ? ("));
  assert.ok(view.indexOf(") : !cams && cast.length ? (") < view.indexOf(") : !cams && !phase1 && drawn ? ("));
  said(KIDS_DRAWN);
  assert.ok(view.includes(`t(${JSON.stringify(KIDS_DRAWN)})`), "said through t()");
});

/* ---- E4 · A STORY ROOM'S DRAFT IS KEPT ---- */

const NOW = Date.UTC(2026, 11, 2, 15, 0, 0);
const HOUR = 3_600_000;
const SCRIPT = {
  title: "TEST The Corner's Own Note",
  scenes: [
    { visual: "TEST a nurse walks the ward", where: "room nine", caption: "MARA: Who's there?" },
    { visual: "TEST the corner stays dark", where: "room nine", shot: "close-up on Mara", caption: "" },
  ],
  musicMood: "low strings",
  cast: ["MARA, a night nurse"],
  // (the board's pictures are printed from the script's cast lines AND its figure: kept whole)
  figure: "the patient in bed nine",
};
const DRAFT: Omit<FilmDraft, "v" | "at"> = {
  heroId: "horrorfilm", rung: null, topic: "TEST a nurse hears her name from the empty corner", scenes: 13, aspect: "16:9",
  stars: ["mei", "omar"], monster: "mary", treatment: SCRIPT,
  cast: [{ name: "MARA", desc: "MARA, a night nurse", faceUrl: "/avatars/mei_0.jpg", voiceId: "char:dot", autoVoice: false, kind: "person", look: "TEST look" }],
  thing: null, seedJob: "cmTESTjob_01",
  // (UPDATED 2026-12-02, the repair of round 11: the places turned down, the steps' picks, and whose it is)
  refused: { "room nine": "/renders/TEST-seed-nine.jpg" },
  picks: { captions: "bold", narrator: "", engine: "kling3", lockVoices: false, camera: "gentle" },
  owner: "0123456789abcdef",
};

test("E4 · the model: put back exactly as kept — and only that shape, never anything else", () => {
  const all = putFilmDraft({}, "horror", DRAFT, NOW);
  assert.deepEqual(Object.keys(all), ["horror"]);
  const back = readFilmDrafts(packFilmDrafts(all), NOW + HOUR).horror;
  assert.deepEqual(back, { ...DRAFT, v: 1, at: NOW });
  assert.equal(back.treatment.figure, "the patient in bed nine", "the script is kept whole");
  // THE SHAPE: these keys and no others — a key smuggled in is dropped (nothing secret can ride along)
  const smuggled = readFilmDraft({ ...DRAFT, v: 1, at: NOW, token: "TEST-SECRET", apiKey: "TEST-KEY" }, NOW)!;
  // (UPDATED 2026-12-02, the repair of round 11: + owner, picks, refused)
  assert.deepEqual(Object.keys(smuggled).sort(), ["aspect", "at", "cast", "heroId", "monster", "owner", "picks", "refused", "rung", "scenes", "seedJob", "stars", "thing", "topic", "treatment", "v"]);
  assert.ok(!JSON.stringify(smuggled).includes("TEST-SECRET") && !JSON.stringify(smuggled).includes("TEST-KEY"));
  // UNDER 48 HOURS: offered until then, never after — and never from the future
  assert.equal(FILM_DRAFT_HOURS, 48);
  assert.ok(readFilmDraft({ ...DRAFT, v: 1, at: NOW }, NOW + 48 * HOUR - 1));
  assert.equal(readFilmDraft({ ...DRAFT, v: 1, at: NOW }, NOW + 48 * HOUR + 1), null);
  assert.equal(readFilmDraft({ ...DRAFT, v: 1, at: NOW + 1 }, NOW), null);
  assert.deepEqual(readFilmDrafts(packFilmDrafts(all), NOW + 49 * HOUR), {});
  // NOTHING WORTH OFFERING: no script, a script with no scene that has words, another version, not an object
  for (const bad of [{ ...DRAFT, treatment: null }, { ...DRAFT, treatment: { scenes: [{ caption: "no visual" }] } }, { ...DRAFT, heroId: "../x" }]) assert.equal(readFilmDraft({ ...bad, v: 1, at: NOW }, NOW), null);
  assert.equal(readFilmDraft({ ...DRAFT, v: 2, at: NOW }, NOW), null);
  for (const raw of [null, undefined, "", "{", "[]", "42", "x".repeat(FILM_DRAFT_MAX_CHARS + 1), { horror: "nope" }, { "../../": { ...DRAFT, v: 1, at: NOW } }]) assert.deepEqual(readFilmDrafts(raw, NOW), {}, String(raw).slice(0, 20));
  // each field held to what the page expects
  const odd = readFilmDraft({ ...DRAFT, v: 1, at: NOW, scenes: 999, aspect: "4:3", rung: "fast", stars: ["a", "a", "", 7, "b", "c", "d", "e"], monster: 3, seedJob: "a b;c", thing: { url: "/renders/x.jpg" } }, NOW)!;
  assert.equal(odd.scenes, SCRIPT.scenes.length, "a length that is not one: the script's own");
  assert.equal(odd.aspect, "16:9");
  assert.equal(odd.rung, null);
  assert.deepEqual(odd.stars, ["a", "b", "c", "d"]);
  assert.equal(odd.monster, null);
  assert.equal(odd.seedJob, null, "a job id is the server's shape or nothing");
  assert.equal(odd.thing, null, "a thing without the line it was drawn from is nothing");
  // a room key that is not one changes nothing
  assert.deepEqual(putFilmDraft({}, "Horror Room", DRAFT, NOW), {});
});

test("E4 · the model: one draft a room, the newest kept first, forgotten one room at a time", () => {
  let all = putFilmDraft({}, "horror", DRAFT, NOW);
  all = putFilmDraft(all, "drama", { ...DRAFT, heroId: "testmoviefilm", topic: "TEST keys for Wanjiru" }, NOW + 1000);
  assert.deepEqual(Object.keys(all).sort(), ["drama", "horror"]);
  // a room's next draft replaces its last
  all = putFilmDraft(all, "horror", { ...DRAFT, topic: "TEST a second idea" }, NOW + 2000);
  assert.equal(all.horror.topic, "TEST a second idea");
  assert.equal(all.drama.topic, "TEST keys for Wanjiru");
  // forgotten: that room only
  const left = dropFilmDraft(all, "horror");
  assert.deepEqual(Object.keys(left), ["drama"]);
  assert.deepEqual(Object.keys(all).sort(), ["drama", "horror"], "the drafts handed in are not changed");
  // AT MOST FILM_DRAFT_ROOMS, AND FILM_DRAFT_MAX_CHARS: the oldest go first
  let many = {} as ReturnType<typeof readFilmDrafts>;
  for (let i = 0; i < FILM_DRAFT_ROOMS + 3; i++) many = putFilmDraft(many, `room${i}`, DRAFT, NOW + i);
  const kept = Object.keys(readFilmDrafts(packFilmDrafts(many), NOW + 100));
  assert.equal(kept.length, FILM_DRAFT_ROOMS);
  assert.ok(!kept.includes("room0") && kept.includes(`room${FILM_DRAFT_ROOMS + 2}`));
  const big = { ...DRAFT, treatment: { ...SCRIPT, scenes: Array.from({ length: 60 }, (_, i) => ({ visual: `TEST ${"x".repeat(2400)} ${i}` })) } };
  let heavy = putFilmDraft({}, "horror", big, NOW);
  heavy = putFilmDraft(heavy, "drama", big, NOW + 1);
  heavy = putFilmDraft(heavy, "comedy", big, NOW + 2);
  const text = packFilmDrafts(heavy);
  assert.ok(text.length <= FILM_DRAFT_MAX_CHARS, `${text.length}`);
  assert.deepEqual(Object.keys(readFilmDrafts(text, NOW + 3)).sort(), ["comedy", "drama"], "the newest that fit");
});

test("E4 · the line's {title}: the script's own title — else the idea's first words, cut at a word", () => {
  assert.equal(filmDraftTitle(DRAFT), "TEST The Corner's Own Note");
  assert.equal(filmDraftTitle({ ...DRAFT, treatment: { ...SCRIPT, title: "  " } }), "TEST a nurse hears her name from the empty corner");
  const long = filmDraftTitle({ ...DRAFT, treatment: { ...SCRIPT, title: "" }, topic: "TEST a lighthouse keeper counts the ships that never come back, and one night a light answers" });
  assert.ok(long.length <= 61 && long.endsWith("…") && !/\s…$/.test(long), long);
  assert.ok("TEST a lighthouse keeper counts the ships that never come back, and one night a light answers".startsWith(long.slice(0, -1)));
});

test("E4 · the page: written as it changes, under the hero's room — never for an episode, an edit or a sung film", () => {
  assert.ok(ui.includes("const draftKeeps = !!draftRoom && isStoryboard && !tmpl?.lipSyncSinger && !series && !editing;"));
  // (UPDATED 2026-12-02, the repair of round 11: also written on a storyboard edit, a place turned down and a step's pick)
  const write = between(ui, "    if (!draftKeeps || !draftRoom || !treatment || draftSent.current === treatment) return;", "}, [draftKeeps, draftRoom, treatment, seeds?.treatment, topic, scenes, storyPick.join(\",\"), storyMonster, heroId, pictures, filmAspect, cast, threatFace, seedJob, seedRefused.map((k) => `${k}=${refusedAt.current[k] ?? \"\"}`).join(\",\"), capPick, narrPick, dialogueEngine, stillCamera]);");
  // everything the task names: the treatment, the idea, the length, the cast picks, the way of telling, the board's seed job
  for (const part of ["heroId, rung: narrated ? pictures : null, topic, scenes, aspect: filmAspect, stars: storyPick, monster: storyMonster,", "treatment, cast, thing: threatFace, seedJob: seedJob ||"]) assert.ok(write.includes(part), part);
  assert.ok(write.includes("storeDrafts((all) => putFilmDraft(all, key, kept, Date.now()));") && write.includes("}, 400);") && write.includes("return () => window.clearTimeout(id);"), "a moment after the last change");
  // every read and write of the browser in try/catch — and only through the one key
  assert.ok(ui.includes("  const storeDrafts = (change: (all: FilmDrafts) => FilmDrafts) => {\n    try { window.localStorage.setItem(FILM_DRAFT_KEY, packFilmDrafts(change(readFilmDrafts(window.localStorage.getItem(FILM_DRAFT_KEY), Date.now())))); } catch { /* not kept; the page is as it was */ }"));
  assert.equal(count(ui, "window.localStorage.getItem(FILM_DRAFT_KEY)"), 2);
  assert.equal(count(ui, "window.localStorage.setItem(FILM_DRAFT_KEY"), 1);
  assert.equal(count(ui, "localStorage.removeItem(FILM_DRAFT_KEY)"), 0, "forgetting one room keeps the others");
  assert.equal(FILM_DRAFT_KEY, "mm-film-draft-v1");
  // KEPT when the film is sent (12-20, the owner's editor notes: "the board is gone once a film is sent") — and the script
  // that was sent is not written down again
  const sent = between(ui, "  // …and when the film is sent\n", "}, [actionData]);");
  assert.ok(sent.includes("draftSent.current = scriptNow.current;") && !sent.includes("forgetDraft("));
  assert.ok(ui.includes("if (draftSent.current && draftSent.current === scriptNow.current) return;"));
  // …and when the maker starts over: a kept script on the page, thrown away (never the restore's own clearing)
  const over = between(ui, "  const draftWas = useRef<{ key: string | null; had: boolean }>({ key: null, had: false });", "}, [!treatment]);");
  assert.ok(over.includes("draftWas.current = { key: draftKeeps ? draftRoom : null, had: !!treatment };") && over.includes("forgetDraft(was.key);"));
  assert.ok(ui.includes("const forgetDraft = (key: string) => { storeDrafts((all) => dropFilmDraft(all, key)); setDrafts((all) => dropFilmDraft(all, key)); };"));
  // the room it is kept under is the room the hero is made in — one room a hero (tests/film-rooms.test.ts)
  assert.equal(roomOfHero(rooms, "horrorfilm")?.key, "horror");
  assert.equal(roomOfHero(rooms, "horror")?.key, "horror");
  assert.equal(roomOfHero(rooms, "kidstv")?.key, "kids");
});

test("E4 · the page: OFFERED as one quiet line — never restored silently, never over work — above the room, or above the board's place", () => {
  // THE OFFER: a room's kept draft, for a hero the page still offers — and none over a script, a script being written, an
  // episode, an edit, or a room stepping away
  assert.ok(ui.includes("const draftKey = !draftOn || pageHasWork || writing || series || editing || anim === \"in\" ? null : entered ? (draftKeeps ? draftRoom : null) : room ? room.key : null;"));
  // (UPDATED 2026-12-02, the repair of round 11: …and only this shop's)
  assert.ok(ui.includes("return k && k.owner === (d.filmDraftOwner || \"\") && heroes.some((h) => h.id === k.heroId) ? k : null;"));
  // ONE line: its words through t(), Restore, and ✕ that only puts it away for this visit
  const line = between(ui, "  const draftLine = draftOffer && draftKey ? (", "  ) : null;");
  // (UPDATED 2026-12-02, the repair of round 11: two short lines in the strip — the words small, the title bold under them)
  assert.ok(line.includes("<small className=\"fs-keep-k\">{t(\"Pick up where you left off\")}</small><b className=\"fs-keep-n\">{filmDraftTitle(draftOffer)}</b>"));
  assert.ok(line.includes("<button type=\"button\" className=\"fs-keep-go\" onClick={restoreFilmDraft}>{t(\"Restore\")}</button>"));
  assert.ok(line.includes("onClick={() => setDraftAway((a) => [...a, draftKey])} aria-label={t(\"Not now\")}"));
  assert.ok(!/<img|forgetDraft|removeItem/.test(line), "a line, not a card — and ✕ forgets nothing");
  // shown in exactly two places, never both: above the room (not entered), above the board's place (entered)
  // (UPDATED 2026-12-02, the repair of round 11: …and in the Horror house the studio's first thing — FilmHouse's `offer` — never
  //  above the hall, which it pushed 70 px down)
  // (2027-01-01: …and in the Music room, over the line that says which type of video it is)
  assert.equal(count(ui, "draftLine}"), 4);
  assert.ok(ui.includes("      {!entered && !house && draftLine}\n      <div className=\"fs-switch\">"));
  assert.equal(count(ui, "offer={mvTypeLine ? <>{draftLine}{mvTypeLine}</> : draftLine}"), 1);
  const board = ui.indexOf("      {entered && !mvTidy && draftLine}");
  assert.ok(board > 0 && board < ui.indexOf("      {isStoryboard && narrated ? (") && ui.indexOf("{isStoryboard && narrated ? (", board) - board < 400, "right above the board's place");
  // the words, in all five languages, once each
  // (UPDATED 2026-12-02, the repair of round 11: the words alone — the title is its own line)
  for (const w of ["Pick up where you left off", "Restore", "Not now"]) said(w);
  assert.equal(count(dict, "Pick up where you left off · {title}"), 0);
  // the look: a slim strip of its own cream — no picture, 44 px to a finger — the same on the light page and the dark, so
  // nothing of it waits on the theme (the theater's sheet and its palette are untouched: tests/film-theater.test.ts)
  assert.ok(ui.includes(".fs-keep{display:flex;align-items:center;") && ui.includes("border-radius:14px;background:#FFFDF7;") && ui.includes(".fs-keep-go{flex:none;min-height:44px;") && ui.includes(".fs-keep-x{flex:none;width:44px;height:44px;"));
  assert.ok(!/\.fs-theater \.fs-keep|\[data-theme[^\]]*\] \.fs-keep/.test(ui));
});

test("E4 · the page: Restore puts it ALL back the way an edit is opened — and reads the board's job again", () => {
  const re = between(ui, "  const restoreFilmDraft = () => {", "\n  };\n");
  // the guard up before anything is set; a room's Start waiting for an idea stands down
  assert.ok(re.indexOf("restoring.current = true;") < re.indexOf("switchHero(h.id);") && re.includes("window.setTimeout(() => { restoring.current = false; }, 600);"));
  assert.ok(re.includes("roomWrites.current = false;"));
  // the setup: the hero and its rung, the picks held to the roster of now, the length, the shape, the idea — steps ticked
  for (const set of ["switchHero(h.id);", "if (k.rung) setPictures(k.rung);", "setStoryPick(back.cast); setStoryMonster(back.monster);", "setFilmAspect(k.aspect);", "setTopic(k.topic); setIdeaChanged(false);", "setStoryDone({ genre: true, cast: true, length: true, shape: true, captions: true, voice: true });", "if (r) setFromRoom(r.key);"]) assert.ok(re.includes(set), set);
  assert.ok(re.includes("const back = cleanRoomCast({ cast: k.stars, monster: k.monster }, {"), "a presenter deleted since is simply not there");
  // the script a moment LATER (past the effects that clear a script when the cast or the telling changes) — startEdit's way
  const later = between(re, "      window.setTimeout(() => {\n        setTreatment(", "}, 160);");
  for (const set of ["setTreatment(k.treatment as unknown as Treatment);", "setCast(k.cast);", "setThreatFace(k.thing);", "setEntered(true); setAnim(\"\"); setZoomKey(null);"]) assert.ok(later.includes(set), set);
  assert.ok(re.indexOf("switchHero(h.id);") < re.indexOf("setTreatment("));
  // THE BOARD'S JOB, READ AGAIN (filmSeedsState) — its pictures put back only for the script restored, only a job the
  // server still answers for; the board's own poll and fade take it from there
  // (UPDATED 2026-12-02, the repair of round 11: with the places turned down on it)
  assert.ok(later.includes("draftJob.current = { job: k.seedJob, gen: seedScript.current, refused: k.refused };\n          draftSeedRead.submit({ intent: SEED_INTENTS.state, jobId: k.seedJob }, { method: \"post\" });"));
  assert.ok(later.includes("if (k.seedJob && d.boardSeeds) {"));
  const got = between(ui, "    const want = draftJob.current;\n    if (draftSeedRead.state !== \"idle\" || !want) return;", "}, [draftSeedRead.state, draftSeedRead.data]);");
  assert.ok(got.includes("if (!got || got.jobId !== want.job || want.gen !== seedScript.current || seedJob) return;"));
  assert.ok(got.includes("seedsSeen.current = JSON.stringify(got);\n    setBoardSeeds(got);\n    setSeedJob(want.job);"));
  // (the intent is a board intent: the loader is not run again for it — the shell and the page stay as they are)
  assert.ok(ui.includes("const BOARD_INTENTS = new Set([\"sketchFilmScenes\", \"rewriteFilmScene\", \"readIdea\", \"drawFilmSeeds\", \"filmSeedsState\"]);"));
  // never a silent restore: the only way the draft reaches the page is this tap
  assert.equal(count(ui, "restoreFilmDraft"), 2, "defined, and the line's Restore");
});

/* ---- THE REPAIR OF ROUND 11 (the customer review's findings) ---- */

test("E4 repair · the model: turned-down places, the steps' picks and the owner ride along; an unnamed row is kept; odd shapes are nothing", () => {
  const back = readFilmDraft({ ...DRAFT, v: 1, at: NOW }, NOW)!;
  assert.deepEqual(back.refused, { "room nine": "/renders/TEST-seed-nine.jpg" });
  assert.deepEqual(back.picks, { captions: "bold", narrator: "", engine: "kling3", lockVoices: false, camera: "gentle" });
  assert.equal(back.owner, "0123456789abcdef");
  // held to their shapes: a refused map of strings, picks as short strings and a boolean, an owner of the hash's letters
  const odd = readFilmDraft({ ...DRAFT, v: 1, at: NOW, refused: { a: 3, b: "/renders/b.jpg", "": "/x" }, picks: { captions: 7, lockVoices: "yes" }, owner: "../shop" }, NOW)!;
  assert.deepEqual(odd.refused, { b: "/renders/b.jpg" });
  assert.deepEqual(odd.picks, { captions: "", narrator: "", engine: "", lockVoices: false, camera: "" });
  assert.equal(odd.owner, "");
  assert.deepEqual(readFilmDraft({ ...DRAFT, v: 1, at: NOW, refused: null, picks: null, owner: undefined }, NOW)!.refused, {});
  // a character added with "+ Add", described but not yet named, is kept — and a long description is kept whole
  const long = "TEST ".repeat(85).trim();
  const rows = readFilmDraft({ ...DRAFT, v: 1, at: NOW, cast: [{ name: "", desc: long, faceUrl: null, voiceId: null }, { name: "", desc: " ", faceUrl: null, voiceId: null }, { name: "MARA", desc: "TEST", faceUrl: null, voiceId: null }] }, NOW)!.cast;
  assert.deepEqual(rows.map((r) => [r.name, r.desc.length]), [["", long.length], ["MARA", 4]]);
  // a scene whose line is not words is dropped; a script whose cast lines are not lines is nothing
  const bad = readFilmDraft({ ...DRAFT, v: 1, at: NOW, treatment: { ...SCRIPT, scenes: [{ visual: "TEST a", caption: 42 }, { visual: "TEST b" }] } }, NOW)!;
  assert.deepEqual(bad.treatment.scenes.map((s) => s.visual), ["TEST b"]);
  assert.equal(readFilmDraft({ ...DRAFT, v: 1, at: NOW, treatment: { ...SCRIPT, cast: "MARA" } }, NOW), null);
  assert.equal(readFilmDraft({ ...DRAFT, v: 1, at: NOW, treatment: { ...SCRIPT, cast: ["MARA", 3] } }, NOW), null);
});

test("E4 repair · the page: the board's turned-down places come back with its job; a told story's edits are kept; the steps' picks come back", () => {
  // WRITTEN: a told story's script AS EDITED on its storyboard (the one Generate sends: seeds?.treatment || treatment)
  assert.ok(ui.includes("treatment: seeds?.treatment ?? treatment, cast, thing: threatFace, seedJob: seedJob || (askingNow && asking ? asking.job : null),"));
  assert.ok(ui.includes("refused: askingNow && asking ? asking.refused : Object.fromEntries(seedRefused.map((k) => [k, refusedAt.current[k] ?? \"\"])),"));
  assert.ok(ui.includes("picks: { captions: capPick, narrator: narrPick, engine: dialogueEngine, lockVoices, camera: stillCamera },"));
  assert.ok(ui.includes("owner: d.filmDraftOwner || \"\","));
  assert.ok(ui.includes("filmDraftOwner: seedHash(`film-draft:${shop.id}`),"), "an opaque tag of the shop, never its id");
  // RESTORED: the turned-down places once the job answers — Generate then skips them (seedsSkip ← refusedNow)
  const got = between(ui, "    const want = draftJob.current;\n    if (draftSeedRead.state !== \"idle\" || !want) return;", "}, [draftSeedRead.state, draftSeedRead.data]);");
  assert.ok(got.includes("refusedAt.current = { ...want.refused };\n    setSeedRefused(Object.keys(want.refused));"));
  assert.ok(got.indexOf("setSeedJob(want.job);") < got.indexOf("refusedAt.current = { ...want.refused };"), "after the job's own state is in");
  assert.ok(ui.includes("{anchorOn && seedJob && refusedNow.length > 0 && <input type=\"hidden\" name=\"seedsSkip\" value={JSON.stringify(refusedNow)} />}"));
  // …the steps' picks, each checked again as startEdit checks a story's
  const re = between(ui, "  const restoreFilmDraft = () => {", "\n  };\n");
  for (const set of ["if (CAPTION_STYLES.some((c) => c.key === pk.captions)) setCapPick(pk.captions as CaptionStyle);", "d.myVoices.some((v) => v.voiceId === pk.narrator))) setNarrPick(pk.narrator);", "if ((pk.engine === \"veo\" && d.unverifiedEngines) || pk.engine === \"kling3\") setDialogueEngine(pk.engine);", "setLockVoices(pk.lockVoices);", "if ((STILL_CAMERAS as ReadonlyArray<string>).includes(pk.camera)) setStillCamera(pk.camera as StillCamera);"]) assert.ok(re.includes(set), set);
  assert.ok(re.indexOf("switchHero(h.id);") < re.indexOf("setCapPick(") && re.indexOf("setCapPick(") < re.indexOf("setStoryDone("), "after switchHero clears them");
  // FORGOTTEN on a start-over only in that room: another room's film begun leaves this room's draft kept
  const over = between(ui, "  const draftWas = useRef<{ key: string | null; had: boolean }>({ key: null, had: false });", "}, [!treatment]);");
  assert.ok(over.includes("if ((roomOfHero(rooms, heroId)?.key ?? null) !== was.key) return;\n    forgetDraft(was.key);"));
});

test("E4 repair · the line: two short lines in its 44 px, logical padding — and in the Horror house the studio's first thing", () => {
  assert.ok(ui.includes(".fs-keep{display:flex;align-items:center;gap:4px;margin:8px 0 16px;padding:0;padding-inline-start:14px;"), "RTL: the padding follows the reading");
  assert.ok(ui.includes(".fs-keep-t{flex:1;min-width:0;display:flex;flex-direction:column;}") && ui.includes(".fs-keep-k,.fs-keep-n{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}"));
  assert.ok(ui.includes(".fh .fh-pane > .fs-keep{margin:0 0 14px;}") && ui.includes(".fh .fs-keep .fs-keep-go{padding:0 10px;color:var(--green,#0C7A46);}"), "the house's button reset does not take Restore's green");
  const house = read("app", "components", "film", "HorrorHouse.tsx");
  assert.ok(house.includes("<div className=\"fh-pane\" key=\"studio\">\n            {offer}\n            <header className=\"fh-head fh-head-studio\">"));
  assert.ok(house.includes("summary, offer, t }: {") && house.includes("  offer?: ReactNode;\n"));
  const block = between(ui, "<FilmHouse key={room.key} room={room}", "casting={roomCasting || musicCasting} summary={roomSummary} t={t} />");
  assert.ok(block.includes("offer={mvTypeLine ? <>{draftLine}{mvTypeLine}</> : draftLine}"));
});
