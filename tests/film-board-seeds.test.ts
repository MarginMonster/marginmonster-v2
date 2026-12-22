/* THE BOARD SHOWS THE FILM'S REAL SCENE PICTURES (FILM_BOARD_SEEDS, 2026-12-02) — the page's half.
 *
 * The owner: "Remove the scribble bullshit" … "It needs to use the actual scene seeds" … "You can also manually review the
 * scene seeds and view what the editor is writing live before it generates a video". The engine's half — the seed job, the
 * hand-over to the film, the prints — is lib/film-seeds.ts and job-queue.server.ts (tests/film-seeds*.test.ts). This file
 * holds what the MEMBER sees and what the PAGE sends:
 *   · the sheet's picture slot (SceneBoard.tsx): the real picture in colour (never the sketch's grey, blend or blur), a
 *     calm word while it is drawn or waits, "Redraw" centred on a faded one, "Draw" on a place that has none — and with
 *     no seeds (the switch off, a film that is not two to a place) the plain sheet, byte for byte as before;
 *   · everything else on the sheet is untouched ("last restyle fucked everything up");
 *   · the page asks once per script, polls only while it draws (backing off, never while hidden, changing nothing when
 *     nothing changed), sends the seed job's id with Generate for an acted script only, and the action shares the
 *     film's own reading of the form (never its daily cap, never another shop's job);
 *   · the two small bugs of the audit: the film's last shot (the reveal) says what is seen; the "Told in" pill reads.
 * No picture is drawn and no video taken here (the owner, 2026-12-02: the proof is the next film made through the app). */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import * as flowLib from "../app/lib/film-flow.ts";
import * as energyLib from "../app/lib/length-energy.ts";
import { flowOf, seenOf, setLine, setSpeaker, setWhere, speakersOf, wordlessSeconds, type FlowScene } from "../app/lib/film-flow.ts";
import { FILM_KIT_CSS } from "../app/components/film/film-kit-style.ts";
import { placeKeys, placePrint, seedsStateOf, sheetSeed, type FilmSeedsState } from "../app/lib/film-seeds.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (...p: string[]) => fs.readFileSync(path.join(root, ...p), "utf8").replace(/\r\n/g, "\n");
const page = read("app", "routes", "web.film.tsx");
const ui = page.slice(0, page.indexOf("const FS_STYLE = `"));
const css = page.slice(page.indexOf("const FS_STYLE = `"), page.indexOf("\n`;", page.indexOf("const FS_STYLE = `")));
const action = page.slice(page.indexOf("export const action"), page.indexOf("\n};\n", page.indexOf("export const action")));
const boardSrc = read("app", "components", "film", "SceneBoard.tsx");
const dict = read("app", "lib", "ui-i18n-dict.ts");
const count = (hay: string, needle: string) => hay.split(needle).length - 1;
const between = (hay: string, a: string, b: string) => { const i = hay.indexOf(a); assert.ok(i >= 0, a); const j = hay.indexOf(b, i + a.length); assert.ok(j > i, b); return hay.slice(i, j); };

/* ---- the board, rendered (as tests/film-kit.test.ts renders it) ---------------------------------------------- */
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
const icons = loadTsx(["app", "lib", "icons.tsx"], {});
const kit = { "../../lib/icons": icons, "../../lib/film-flow": flowLib, "../../lib/length-energy": energyLib };
type Seed = { show: string; src?: string; full?: string; stale?: string } | null;
const { SceneBoard, boardSeedOf } = loadTsx(["app", "components", "film", "SceneBoard.tsx"], { ...kit, "./SceneDebrief": loadTsx(["app", "components", "film", "SceneDebrief.tsx"], {}) }) as { SceneBoard: unknown; boardSeedOf: (s: { kind: string; url?: string; stale?: boolean }, filmStale?: boolean) => Seed };
const draw = (props: Record<string, unknown>) => renderToStaticMarkup(React.createElement(SceneBoard, props));
const say = (s: string, p?: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(p?.[k] ?? `{${k}}`));
const nothing = () => {};
const sheets = (html: string) => html.split("<article").slice(1).map((s) => s.split("</article>")[0]);
/** a sheet with its picture slot taken out — everything else on it */
const rest = (sheet: string) => sheet.replace(/<div class="fk-panel">[\s\S]*?<\/div><\/div>(?=<div class="fk-tools"|<button type="button" class="fk-strip")/, "<SLOT/>");

/* ---- a made-up two-place script, as the writer hands an acted horror film over (every name a test name) -------- */
const DESK = "TEST a dim nurses' station at night, one lamp on";
const ROOM = "TEST room nine, one bed, a dark corner";
const SCRIPT: FlowScene[] = [
  { visual: "OMAR and MEI stand at the test station under one lamp", where: DESK, caption: "OMAR: The call light in nine is on again." },
  { visual: "MEI looks down the corridor", where: DESK, caption: "MEI: Nobody has been in nine since Tuesday." },
  { visual: "A wall clock above the test station", where: DESK, beat: "insert", thing: "a wall clock", reads: "2:28" },
  { visual: "OMAR and MEI step into room nine", where: ROOM, caption: "OMAR: The bed is made." },
  { visual: "MEI lifts a folded note from the pillow", where: ROOM, caption: "MEI: It says stop checking the corner." },
  { visual: "In the dark corner a test figure stands facing the wall, one eye sliding toward them", where: ROOM, button: "blackout" },
];
const SPEAKERS = speakersOf(SCRIPT, ["OMAR", "MEI"]);
const boardProps = (over: Record<string, unknown> = {}) => {
  const scenes = (over.scenes as FlowScene[]) || SCRIPT;
  return {
    flow: flowOf(scenes), speakers: SPEAKERS, faceOf: () => null, displayName: (n: string) => n,
    backdrops: [{ key: "hospital", label: "Hospital", where: "a hospital ward" }], notes: [{ key: "scarier", label: "Scarier" }],
    sketches: [null, null], sketching: false, noting: null, aspect: "9:16", title: "TEST — Room Nine",
    totalSeconds: 30, secondsOf: (text: string) => text.split(/\s+/).filter(Boolean).length * 0.5, maxSeconds: 10,
    onLine: nothing, onSpeaker: nothing, onAddLine: nothing, onRemoveLine: nothing, onCloseUp: nothing, onAngleShot: nothing, onRemoveAngle: nothing,
    onWhere: nothing, onMove: nothing, onRemovePlace: nothing, onAddScene: nothing, onNote: nothing, onRewriteAll: nothing, t: say, ...over,
  };
};
const PLAIN = (n: number) => `<div class="fk-panel"><div class="fk-blank" aria-hidden="true"><span class="fk-blank-n">${n}</span></div></div>`;

/** a seed job's row as the engine leaves it (only the fields the board reads) */
const keys = placeKeys(SCRIPT, "");
const K1 = keys[0], K2 = keys[3];
const row = (o: { status?: string; drawn?: string[]; at?: string; none?: string; stop?: boolean } = {}) => ({
  filmPrint: "FILMPRINT-TEST", seedBuild: "1@test",
  ...(o.at ? { seedsAt: o.at } : {}), ...(o.none ? { seedsNone: o.none } : {}), ...(o.stop ? { seedsStop: true } : {}),
  ckMasters: JSON.stringify(Object.fromEntries((o.drawn || []).map((k, i) => [k, { url: `/renders/img-test-${i + 1}.jpg`, aOnLeft: true, a: "OMAR", b: "MEI" }]))),
  ckSeedPrints: JSON.stringify(Object.fromEntries((o.drawn || []).map((k) => [k, { words: placePrint(SCRIPT, k, { topic: "" }), drawn: "DRAWN-TEST" }]))),
});
const stateOf = (o: Parameters<typeof row>[0] & { status?: string } = {}, budgetLeft = 24): FilmSeedsState =>
  seedsStateOf(row(o), o.status || "IN_PROGRESS", { buildNow: "1@test", jobId: "job_TEST_seeds", budgetLeft });
/** what the page hands the board: film-seeds.ts → sheetSeed, then SceneBoard.tsx → boardSeedOf — the page's own two calls */
const slots = (st: FilmSeedsState | null, scenes: FlowScene[] = SCRIPT, printNow = "FILMPRINT-TEST"): Seed[] => {
  const filmStale = !!st && (!st.fresh || st.filmPrint !== printNow);
  return flowOf(scenes).map((loc) => boardSeedOf(sheetSeed({ state: st, scenes, topic: "", firstIdx: loc.firstIdx, filmPrintNow: printNow, on: true }), filmStale));
};

/* ================================================================================================================== */

test("OFF, or nothing to show: every sheet is the plain sheet it was — byte for byte", () => {
  const before = draw(boardProps());
  // no seeds given (FILM_BOARD_SEEDS=off, a told film): what the board drew before this change
  sheets(before).forEach((sh, i) => assert.ok(sh.includes(PLAIN(i + 1)), `sheet ${i + 1}`));
  // a null for every place (a film that is not two to a place — `none`; the switch; no job yet): the very same markup
  assert.equal(draw(boardProps({ seeds: [null, null] })), before);
  assert.equal(draw(boardProps({ seeds: slots(stateOf({ none: "not-two", status: "COMPLETED" })) })), before, "a film with no place pictures promises nothing");
  assert.equal(draw(boardProps({ seeds: slots(null) })), before, "no job yet");
  // …and the page hands the board nothing at all when it is off: `seeds` is undefined unless seedsOn
  assert.ok(ui.includes("const seedsOn = !!d.boardSeeds && actedScript && seedsAllowedFor(tmpl, narrated ? \"narrated\" : undefined);"));
  assert.ok(ui.includes("const boardSeedList: (BoardSeed | null)[] | undefined = seedsOn\n"));
  assert.ok(ui.includes("    : undefined;"));
  assert.ok(page.includes("    boardSeeds: filmBoardSeedsOn(),"), "the loader hands the switch down (the page has no process.env)");
  // the pencil stays gone either way (SceneBoard → SKETCHES_DRAWN, committed false)
  assert.ok(boardSrc.includes("export const SKETCHES_DRAWN = false;"));
  for (const html of [before, draw(boardProps({ seeds: slots(stateOf({ drawn: [K1] })) }))]) {
    assert.ok(!html.includes("Sketching…") && !html.includes("fk-sketch") && !html.includes("fk-blank-line") && !html.includes("fk-blank-glyph"));
  }
});

test("THE REAL PICTURE in the slot: our render, small from its thumbnail, big from itself — and a tap shows it big", () => {
  const st = stateOf({ drawn: [K1, K2], status: "COMPLETED" });
  const s = slots(st);
  assert.deepEqual(s, [
    { show: "seed", src: "/seedthumb/img-test-1.jpg", full: "/renders/img-test-1.jpg" },
    { show: "seed", src: "/seedthumb/img-test-2.jpg", full: "/renders/img-test-2.jpg" },
  ]);
  const two = sheets(draw(boardProps({ seeds: s })));
  assert.ok(two[0].includes('<div class="fk-panel"><button type="button" class="fk-seed" aria-label="See scene 1 big"><img src="/seedthumb/img-test-1.jpg" alt="" loading="lazy" decoding="async" draggable="false"/></button></div>'), two[0].slice(0, 900));
  assert.ok(!two[0].includes("fk-redo"), "a fresh picture has nothing on it");
  // the tap: the page's own big view, with the FULL picture
  assert.ok(boardSrc.includes("onClick={() => onZoom?.(seed.full)}"));
  assert.ok(ui.includes("seeds={boardSeedList} onZoom={setZoomImg} onRedraw={redrawSeeds} seedsBusy={seedsBusy}"));
  const box = between(ui, "{seedsOn && zoomImg && typeof document !== \"undefined\" && createPortal(", "document.body,");
  assert.ok(box.includes('<div className="mm-lightbox" onClick={() => setZoomImg(null)} role="dialog" aria-label={t("Scene preview")}>') && box.includes('<img src={zoomImg} alt="" onClick={(e) => e.stopPropagation()} />') && box.includes('className="mm-lightbox-x"'), "the same markup as the told story's big view");
  // a thumbnail that will not load: the full picture; neither: the plain sheet — never a broken picture
  assert.ok(boardSrc.includes("onError={() => { if (src !== seed.full) setSrc(seed.full); else setFailed(true); }}"));
  // (UPDATED 2026-12-02, the review: …the plain sheet WITH "Draw" — it was a bare sheet with no way out but Rewrite all)
  assert.ok(boardSrc.includes('if (failed) return <SeedWait show="draw" n={n} held={held} onRedraw={onRedraw} t={t} />;'));
  assert.ok(!boardSrc.includes('if (failed) return <div className="fk-blank" aria-hidden="true"><span className="fk-blank-n">{n}</span></div>;\n  return (\n    <>\n      <button type="button" className={`fk-seed'));
  // only OUR renders are ever put in a slot — an outside address is the plain sheet
  assert.equal(boardSeedOf({ kind: "seed", url: "https://elsewhere.test/x.jpg" }), null);
  assert.equal(boardSeedOf({ kind: "seed", url: "/renders/../secret.jpg" }), null);
  assert.equal(boardSeedOf({ kind: "plain" }), null);
});

test("…ONLY the picture slot changes: the strip, the tools, the bubbles, the notes and the foot are the sheet they were", () => {
  const plain = sheets(draw(boardProps()));
  for (const seeds of [slots(stateOf({ drawn: [K1, K2], status: "COMPLETED" })), [{ show: "drawing" }, { show: "next" }], [{ show: "draw" }, { show: "later" }]]) {
    const now = sheets(draw(boardProps({ seeds })));
    assert.equal(now.length, plain.length);
    now.forEach((sh, i) => {
      assert.notEqual(rest(sh), sh, "the slot was found");
      assert.equal(rest(sh), rest(plain[i]), `sheet ${i + 1}: everything but the slot`);
    });
  }
  // (and the slot's frame — the sheet, its panel in the film's shape — is the one the sketch had)
  assert.ok(boardSrc.includes('<div className="fk-sheet">\n                    <div className="fk-panel">'));
});

test("WHILE IT IS DRAWN: a calm word on the plain sheet — being drawn, up next — and never a pencil", () => {
  const st = stateOf({ drawn: [], at: K1 });
  assert.deepEqual(slots(st), [{ show: "drawing" }, { show: "next" }]);
  const two = sheets(draw(boardProps({ seeds: slots(st) })));
  // (UPDATED 2026-12-02, UI audit S18: the faint scene number is gone from a waiting sheet — "SC n" on the strip just below
  //  already says it; the plain sheet keeps its own)
  // (UPDATED 2026-12-17 — the owner: "The drawing this scene has no loader or estimation": DrawingNow, a bar and the seconds)
  assert.ok(two[0].includes('<div class="fk-panel"><div class="fk-blank fk-wait is-busy"><div class="fk-drawnow" role="status" aria-live="polite">'), two[0].slice(0, 600));
  assert.ok(two[1].includes('<div class="fk-panel"><div class="fk-blank fk-wait"><span class="fk-wait-say">Up next</span></div></div>'));
  assert.ok(!two.some((sh) => sh.includes("fk-blank-n")));
  // the first place lands: it shows; the second is now being drawn
  assert.deepEqual(slots(stateOf({ drawn: [K1], at: K2 })).map((x) => x?.show), ["seed", "drawing"]);
  // a job still in line: every place "Up next"
  assert.deepEqual(slots(stateOf({ status: "PENDING" })).map((x) => x?.show), ["next", "next"]);
  // finished (or stopped) and a place did not come: never "Up next" for ever — "Draw" (the review's finding 16)…
  assert.deepEqual(slots(stateOf({ drawn: [K1], status: "COMPLETED" })).map((x) => x?.show), ["seed", "draw"]);
  assert.deepEqual(slots(stateOf({ drawn: [K1], stop: true })).map((x) => x?.show), ["seed", "draw"]);
  // …or, with the day's drawings used, the honest promise: the render draws it
  assert.deepEqual(slots(stateOf({ drawn: [K1], status: "COMPLETED" }, 0)).map((x) => x?.show), ["seed", "later"]);
  const later = sheets(draw(boardProps({ seeds: [{ show: "draw" }, { show: "later" }] })));
  assert.ok(later[0].includes('<button type="button" class="fk-redo">Draw</button>'));
  assert.ok(later[1].includes('<span class="fk-wait-say">Drawn when you press Generate</span>'));
});

test("STALE: what a picture was drawn from changed — it fades, with Redraw centred on it; the whole film's inputs: Redraw all", () => {
  const st = stateOf({ drawn: [K1, K2], status: "COMPLETED" });
  // a line's WORDS edited: nothing fades (a place's print is not what is said)
  assert.deepEqual(slots(st, setLine(SCRIPT, 0, "TEST other words entirely.", SPEAKERS)).map((x) => x?.show === "seed" && !("stale" in (x || {}))), [true, true]);
  // faces tapped (the two trade lines — the same two speak there): nothing fades either (the review's finding 10)
  assert.ok(!slots(st, setSpeaker(setSpeaker(SCRIPT, 0, "MEI"), 1, "OMAR")).some((x) => x && "stale" in x));
  // what is SEEN in the place changed: that place fades, the other does not
  const seenNow = SCRIPT.map((s, i) => (i === 4 ? { ...s, visual: "MEI drops the note and backs toward the door" } : s));
  assert.deepEqual(slots(st, seenNow).map((x) => x && "stale" in x ? x.stale : null), [null, "place"]);
  const faded = sheets(draw(boardProps({ scenes: seenNow, seeds: slots(st, seenNow) })))[1];
  assert.ok(faded.includes('<button type="button" class="fk-seed is-stale" aria-label="See scene 2 big">'), faded.slice(0, 700));
  assert.ok(faded.includes('<button type="button" class="fk-redo" title="Changed since it was drawn">Redraw</button>'));
  // a place RENAMED is another place: no picture for it yet — "Draw"
  assert.deepEqual(slots(st, setWhere(SCRIPT, 1, "TEST the supply closet")).map((x) => x?.show), ["seed", "draw"]);
  // the film's own inputs (the cast, the shape, the outfits, the idea…) or a new deploy: every picture fades — Redraw all
  for (const all of [slots(st, SCRIPT, "ANOTHER-PRINT"), slots(seedsStateOf(row({ drawn: [K1, K2] }), "COMPLETED", { buildNow: "1@another-deploy", jobId: "job_TEST_seeds", budgetLeft: 24 }))]) {
    assert.deepEqual(all.map((x) => x && "stale" in x ? x.stale : null), ["film", "film"]);
  }
  assert.ok(draw(boardProps({ seeds: slots(st, SCRIPT, "ANOTHER-PRINT") })).includes('<button type="button" class="fk-redo" title="Changed since it was drawn">Redraw all</button>'));
  // while pictures are being drawn (or asked for), Redraw and Draw wait
  const busy = draw(boardProps({ scenes: seenNow, seeds: [{ show: "draw" }, ...slots(st, seenNow).slice(1)], seedsBusy: true }));
  assert.ok(busy.includes('<button type="button" class="fk-redo" disabled="">Draw</button>') && busy.includes('<button type="button" class="fk-redo" disabled="" title="Changed since it was drawn">Redraw</button>'), busy);
});

test("THE LOOK: the picture in colour (no grey, no blend, no blur), cropped high, Redraw centred — calm, and still for less motion", () => {
  const rules = (sel: string) => [...FILM_KIT_CSS.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => m[1].trim().split(",").some((s) => s.trim().startsWith(sel))).map((m) => m[2]);
  const seed = rules(".fk-seed");
  assert.ok(seed.length >= 4);
  for (const r of seed) assert.ok(!/filter|mix-blend-mode|blur|grayscale|contrast/.test(r), r);
  assert.ok(FILM_KIT_CSS.includes(".fk-seed img{display:block;width:100%;height:100%;object-fit:cover;object-position:center 40%;opacity:0;transition:opacity .5s ease;}"), "fills the film-shaped panel; the strip covers its foot");
  assert.ok(FILM_KIT_CSS.includes(".fk-seed.is-in img{opacity:1;}") && FILM_KIT_CSS.includes(".fk-seed.is-stale img{opacity:.36;}"));
  assert.ok(FILM_KIT_CSS.indexOf(".fk-seed.is-in img{") < FILM_KIT_CSS.indexOf(".fk-seed.is-stale img{"), "faded wins over loaded");
  assert.ok(FILM_KIT_CSS.includes(".fk-redo{position:absolute;z-index:1;left:50%;top:42%;transform:translate(-50%,-50%);min-height:36px;"));
  assert.ok(FILM_KIT_CSS.includes(".fk-redo::after{content:\"\";position:absolute;left:0;right:0;top:50%;height:44px;transform:translateY(-50%);}"), "44px to the finger");
  assert.ok(FILM_KIT_CSS.includes(".fk-wait.is-busy::before{") && FILM_KIT_CSS.includes("animation:fk-breathe 2.6s ease-in-out infinite;}"), "a soft light breathing, not a pencil line");
  assert.ok(FILM_KIT_CSS.includes("  .fk-seed.is-in img{opacity:1;}\n}"), "less motion: simply there");
  // the slate strip still lies over the picture's lower edge, as it did over the sketch's
  assert.ok(FILM_KIT_CSS.includes(".fk-strip{position:absolute;left:10px;right:10px;bottom:-22px;min-height:46px;"));
  // (the review of 2026-12-02) while it loads, the sheet's own paper shows — never a flat beige box
  assert.ok(FILM_KIT_CSS.includes(".fk-seed{position:absolute;inset:0;display:block;width:100%;height:100%;margin:0;border:0;padding:0;background:transparent;cursor:zoom-in;overflow:hidden;}"));
  // …and the calm words read: the board's second ink, 4.5:1 and more on the paper, under the breathing light too
  assert.ok(FILM_KIT_CSS.includes(".fk-wait-say{position:relative;z-index:1;max-width:86%;margin-bottom:22px;text-align:center;font:700 12px/1.35 Poppins,sans-serif;color:#4A554E;}"));
  const lum = (hex: string) => { const c = hex.match(/\w\w/g)!.map((h) => parseInt(h, 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  for (const bg of ["FBF7EC", "EDE6D3", "EAD9AD"]) assert.ok(ratio("4A554E", bg) >= 4.5, bg);
});

test("every new word is in all five languages", () => {
  for (const k of ["Setting the room", "Up next", "Drawn when you press Generate", "Redraw", "Redraw all", "Draw", "See scene {n} big", "Changed since it was drawn"]) {
    assert.equal(count(dict, `\n  ${JSON.stringify(k)}:`), 5, k);
    assert.ok(boardSrc.includes(`t(${JSON.stringify(k)}`), `the board says ${k}`);
  }
});

test("THE PAGE asks once per script, polls only while it draws (backing off, never hidden, changing nothing when nothing changed)", () => {
  // the two asks reload nothing the page loaded
  assert.ok(page.includes('const BOARD_INTENTS = new Set(["sketchFilmScenes", "rewriteFilmScene", "readIdea", "drawFilmSeeds", "filmSeedsState"]);'));
  // ONCE PER SCRIPT: on a new script's arrival only (Start, Rewrite all) — not on the places' words, the idea, or a keystroke
  const once = between(ui, "  useEffect(() => {\n    const tr2 = treatmentFetcher.data?.treatment;\n    if (!tr2?.scenes?.length) return;\n    seedScript.current += 1;", "}, [treatmentFetcher.data]);");
  assert.ok(once.includes("id = window.setTimeout(() => ask(8), 1500);"), "a moment later, once its cast is on the page");
  assert.ok(once.includes("if (gen !== seedScript.current) return;"), "never for a script since replaced");
  assert.ok(!/placesKey|topic|cast\b/.test(once));
  // asked with the Generate form itself — the very fields the film is sent with
  const ask = between(ui, "  const askSeeds = (redraw?: { base: string; keys: string[]; place: number }) => {", "\n  };\n");
  assert.ok(ask.includes("const fd = new FormData(f);") && ask.includes("fd.set(\"intent\", SEED_INTENTS.draw);"));
  assert.ok(ui.includes("document.querySelector<HTMLFormElement>(\".fs-go-card form\")"));
  // POLLING: only while a job waits or draws; 4 s for a minute, then 8, then 15; not while hidden; again on coming back
  const poll = between(ui, "  useEffect(() => {\n    if (!seedJob || !seedActive) return;", "}, [seedJob, seedActive]);");
  assert.ok(poll.includes("el < 60_000 ? 4000 : el < 180_000 ? 8000 : 15_000"));
  assert.ok(poll.includes("!document.hidden") && poll.includes("document.addEventListener(\"visibilitychange\", back);") && poll.includes("document.removeEventListener(\"visibilitychange\", back);"));
  assert.ok(ui.includes("const seedActive = !!seedJob && (!boardSeeds || boardSeeds.jobId !== seedJob || boardSeeds.status === \"waiting\" || boardSeeds.status === \"drawing\");"));
  // …and a reply that brings nothing new changes nothing (the review's finding 15)
  const got = between(ui, "    const got = seedPoll.data?.seeds;", "}, [seedPoll.state, seedPoll.data]);");
  assert.ok(got.includes("if (k === seedsSeen.current) return;") && got.includes("got.jobId !== seedJob"));
  // the page's state is the board's own — never the told story's `seeds`
  assert.ok(ui.includes("const [boardSeeds, setBoardSeeds] = useState<FilmSeedsState | null>(null);"));
  assert.ok(!/setSeeds\(\s*got|setSeeds\(boardSeeds/.test(ui));
  // a Redraw draws that place with every other faded one and every one with none; Redraw all is a new board
  const redo = between(ui, "  const redrawSeeds = (li: number) => {", "\n  };\n");
  assert.ok(redo.includes("if (filmStale || !st.jobId) { seedsKept.current = null; askSeeds(); return; }"));
  assert.ok(redo.includes("staleSeeds(st, treatment.scenes, topic, printNow || st.filmPrint)") && redo.includes("placeOrder(keys).filter((k) => !st.places[k])"));
  assert.ok(redo.includes("if (!st || !loc || !treatment || seedsBusy) return;"));
});

test("THE PAGE, the review of 2026-12-02: a refused redraw says so on its sheet; a renamed place keeps its picture, faded; polling reloads no shell", () => {
  // a redraw that cannot be had: that sheet says "Drawn when you press Generate" — no Redraw left to be refused again, and
  // no line at the foot of the screen that does not say no or why
  const got = between(ui, "    // (a redraw that cannot be had", "}, [seedAsk.state, seedAsk.data]);");
  // (round 9 repair: refused ON the picture the board shows — refuse(key, url); the list is the same list as before)
  assert.ok(got.includes("if (k) refuse(k, boardSeeds?.places[k]?.url || \"\");"));
  assert.ok(ui.includes("const refuse = (k: string, url: string) => { refusedAt.current[k] = url; setSeedRefused((r) => [...r.filter((x) => x !== k), k]); };"));
  assert.ok(ui.includes("seedAskKey.current = redraw ? redraw.keys[0] || \"\" : \"\";"), "the place TAPPED — the first it asks for");
  assert.ok(ui.includes("if (!redraw) setSeedRefused([]);"), "a whole new board (Redraw all) starts its own count");
  const list = between(ui, "  const boardSeedList: (BoardSeed | null)[] | undefined = seedsOn\n", "    : undefined;");
  assert.ok(list.includes("if (!filmStale && s.kind !== \"plain\" && seedRefused.includes(s.key) && (s.kind === \"missing\" || (s.kind === \"seed\" && s.stale) || !!was)) return { show: \"later\" };"), "never over a fresh picture, nor over Redraw all (a new board)");
  // a renamed place: the picture it had, faded ("Redraw" draws it under its new name) — never bare paper
  assert.ok(list.includes("const was = s.kind === \"missing\" || s.kind === \"atGenerate\" ? seedsShown?.places[renamedFrom.current[s.key] || \"\"] : undefined;"));
  assert.ok(list.includes("const shown = was ? { kind: \"seed\", url: was.url, stale: true } : s;") && list.includes("return boardSeedOf(shown, filmStale);"));
  assert.ok(ui.includes("if (was && now && was !== now) renamedFrom.current[now] = renamedFrom.current[was] || was;"));
  const ren = between(ui, "  const renamed = (before: Scene[], li: number, after: Scene[]): Scene[] => {", "\n  };");
  assert.equal(ren.split("return after;").length - 1, 2, "the edit itself is setWhere's, untouched");
  assert.ok(!/return (?!after;)/.test(ren));
  // (…and both are forgotten when a new script arrives)
  assert.ok(ui.includes("setBoardSeeds(null); setSeedJob(null); seedsKept.current = null;\n    setSeedRefused([]); renamedFrom.current = {};"));
  // run the page's reading on the made-up script: scene 2 renamed by a full stop keeps its picture, faded
  const st = stateOf({ drawn: [K1, K2], status: "COMPLETED" });
  const scenes = setWhere(SCRIPT, 1, `${ROOM}.`);
  const k2now = placeKeys(scenes, "")[3];
  const s = sheetSeed({ state: st, scenes, topic: "", firstIdx: 3, filmPrintNow: "FILMPRINT-TEST", on: true });
  assert.deepEqual(s, { kind: "missing", key: k2now });
  const was = st.places[({ [k2now]: K2 } as Record<string, string>)[s.kind === "missing" ? s.key : ""]];
  assert.deepEqual(boardSeedOf({ kind: "seed", url: was.url, stale: true }), { show: "seed", src: "/seedthumb/img-test-2.jpg", full: "/renders/img-test-2.jpg", stale: "place" });
  // the shell (and the root) never reload for the board's "how is it coming on?"
  for (const f of [["app", "routes", "web.tsx"], ["app", "root.tsx"]]) {
    assert.ok(read(...f).includes("export const shouldRevalidate: ShouldRevalidateFunction = ({ formData, defaultShouldRevalidate }) =>\n  formData?.get(\"intent\") === \"filmSeedsState\" ? false : defaultShouldRevalidate;"), f.join("/"));
  }
});

test("GENERATE carries the seed job for an acted script only — and the film's payload is otherwise what it always was", () => {
  // the form: only when the board is on for an acted script and a job exists (the review's finding 19)
  assert.ok(ui.includes("{seedsOn && seedJob && <input type=\"hidden\" name=\"seedsFrom\" value={seedJob} />}"));
  assert.equal(count(ui, 'name="seedsFrom"'), 1);
  // the action: this shop's own seed job, an acted script's only, the switch on — and the print of what the film is made with
  assert.ok(action.includes("const seedsFrom = seedsAsked && approvedTreatment && filmBoardSeedsOn() && seedsAllowedFor(tmpl, narrated ? \"narrated\" : undefined) && !(tmpl.drawn && !drawnActed)\n      && (await (await import(\"../lib/job-queue.server\")).ownSeedJob(shop.id, seedsAsked)) ? seedsAsked : \"\";"));
  const film = between(action, "      await enqueueJob(shop.id, \"GENERATE_VIDEO_AD\", {", "});").slice("      await enqueueJob(shop.id, \"GENERATE_VIDEO_AD\", {".length);
  // (UPDATED 2026-12-02, round 9 — ACTED_ANCHOR_FACES: one line more, the places the member turned down with no redraw left
  //  (`seedsSkip`, only with a seed job and the switch on — empty otherwise, and then nothing is added: tests/film-board-anchor.test.ts))
  // (UPDATED 2026-12-09, the price on: one line more — the page's key for the press, `filmNonce`, so a resend is charged once:
  //  tests/film-price.test.ts. Without a key nothing is added.)
  assert.equal(film.trim(), "...filmJob,\n        ...(seedsFrom ? { seedsFrom, boardPrint: filmPrintOf((n) => form.get(n)) } : {}),\n        ...(seedsSkip.length ? { seedsSkip } : {}),\n        ...(filmNonce ? { filmNonce } : {}),\n        // (an OPERATOR's film may render beside their others — job-lanes.ts → OPERATOR_MARK: accuracy testing, 2026-12-09)\n        ...operatorMark,\n        prePaid: true, chargedTokens: cost, chargedFromExtra: fromExtra, initiator: \"web\",\n        // (what it was quoted on: a film made on a cheaper engine is given the difference back — job-queue.server.ts → settleFilmEngine)\n        ...(filmPriced ? { quotedEngine: quote.engine, quotedSeconds: quote.seconds } : {}),", "OFF or none: the very payload — every line of it in filmJob, in its order, then what it was paid");
  // (UPDATED 2026-12-14: two lines more after what it was paid — the engine and seconds a PRICED film was quoted on, for the
  //  settling when it is made on a cheaper engine: tests/film-engine-costs.test.ts. A free film adds nothing.)
  // RUN the payload's tail as the action builds it: no seed job → nothing added, the same keys in the same order
  const tail = (seedsFrom: string, filmJob: Record<string, unknown>) => ({ ...filmJob, ...(seedsFrom ? { seedsFrom, boardPrint: "P" } : {}), prePaid: true, chargedTokens: 0, chargedFromExtra: 0, initiator: "web" });
  const job = { section: "creator", contentType: "film", filmTemplate: "horror", filmTopic: "TEST", filmScenes: 6 };
  assert.equal(JSON.stringify(tail("", job)), JSON.stringify({ section: "creator", contentType: "film", filmTemplate: "horror", filmTopic: "TEST", filmScenes: 6, prePaid: true, chargedTokens: 0, chargedFromExtra: 0, initiator: "web" }));
  assert.deepEqual(Object.keys(tail("job_TEST", job)).slice(-6), ["seedsFrom", "boardPrint", "prePaid", "chargedTokens", "chargedFromExtra", "initiator"]);
});

test("THE ACTION: the board's ask reads the form as the film does — never the daily cap, never a told film, never another shop's job", () => {
  // one branch for both: everything the film parses, the board's ask parses the same way
  assert.ok(action.includes("  if (intent === \"film\" || intent === \"drawFilmSeeds\") {\n    const seedsOnly = intent === \"drawFilmSeeds\";"));
  assert.ok(action.includes("if (!seedsOnly && Number.isFinite(freeCap) && freeCap > 0"), "a board is not a film (the review's finding 22)");
  // an acted script only (finding 4): the switch, the format, a drawn-and-told one, no script — the plain sheet
  const none = between(action, "    if (seedsOnly) {\n      const none: FilmSeedsState[\"none\"]", "\n    }\n");
  assert.ok(none.includes("!filmBoardSeedsOn() ? \"switch-off\""));
  assert.ok(none.includes("!seedsAllowedFor(tmpl, narrated ? \"narrated\" : undefined) || (tmpl.drawn && !drawnActed) ? \"not-two\""));
  assert.ok(none.includes("!((form.get(\"approvedTreatment\") as string) || \"\").trim() ? \"no-script\""));
  // …and a Next Episode's board is drawn with its series (finding 4: the series lookup knows the board's ask)
  assert.ok(action.includes("(intent === \"previewFilmTreatment\" || intent === \"previewFilmScenes\" || intent === \"film\" || intent === \"drawFilmSeeds\")"));
  // queued with the film's own payload — and returned before anything is spent
  const q = between(action, "    if (seedsOnly) {\n      const { queueFilmSeeds, filmSeedsState }", "\n    }\n");
  assert.ok(q.includes("await queueFilmSeeds({ shopId: shop.id, film: filmJob, filmPrint: filmPrintOf((n) => form.get(n)), ...(seedsBase ? { seedsBase, redraw } : {}), admin })"));
  assert.ok(!/spendTokens|enqueueJob\(/.test(q), "free, and the seed job is the queue's to make");
  assert.ok(action.indexOf("const { queueFilmSeeds, filmSeedsState }") < action.indexOf("await spendTokens(shop.id, cost)"));
  assert.ok(q.includes("const seedsBase = ((form.get(\"seedsBase\") as string) || \"\").replace(/[^A-Za-z0-9_-]/g, \"\").slice(0, 64);"));
  assert.ok(q.includes("if (seedsBase) return json({ error: tr(lang, \"Drawn when you press Generate\") });"), "a redraw that cannot be had: one calm line");
  // the state: this shop's own job, read by the queue (its row by id AND shop), nothing drawn or charged
  const st = between(action, "  if (intent === \"filmSeedsState\") {", "\n  }\n");
  assert.ok(st.includes("await filmSeedsState(jobId, shop.id, isAdminEmail(account.email))"));
  assert.ok(!/spendTokens|enqueueJob|queueFilmSeeds/.test(st));
  assert.ok(action.indexOf("if (intent === \"filmSeedsState\")") > action.indexOf("if (!shop.activePlan?.active) return json("));
  // an admin's endless day is said as a number the page can carry (Infinity does not travel as JSON)
  assert.equal(count(action, "budgetLeft: 9999"), 2);
});

test("THE THUMBNAIL ROUTE: only a render already on the disk, made once, written beside then moved, cached for good", () => {
  const r = read("app", "routes", "seedthumb.$file.tsx");
  assert.ok(r.includes("const SAFE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,180}\\.(jpe?g|png|webp)$/i;"));
  assert.ok(r.includes('if (!SAFE.test(name) || name.includes("..")) return new Response("Not found", { status: 404 });'));
  assert.ok(r.includes("if (!fs.existsSync(picture)) return new Response(\"Not found\", { status: 404 });"), "never draws from what is not ours");
  assert.ok(r.includes("const SEED_THUMB_PX = 540;"));
  assert.ok(r.includes("`scale=${SEED_THUMB_PX}:${SEED_THUMB_PX}:force_original_aspect_ratio=increase:force_divisible_by=2`"), "its SHORTER side 540: a 9:16 seed is 540×960");
  assert.ok(r.includes('"-q:v", "4", "-f", "mjpeg", part]);') && r.includes("if (made.status === 0 && fs.existsSync(part) && fs.statSync(part).size > 0) fs.renameSync(part, thumb);"));
  assert.ok(r.includes('"Cache-Control": "public, max-age=31536000, immutable"'));
  // (the review of 2026-12-02) never more than two ffmpegs at once — past that "busy", and the sheet loads the full picture;
  // a picture bigger than any seed is never made small here
  assert.ok(r.includes("const THUMBS_AT_ONCE = 2;") && r.includes("let making = 0;"));
  assert.ok(r.includes('if (making >= THUMBS_AT_ONCE) return new Response("Busy", { status: 503, headers: { "Cache-Control": "no-store", "Retry-After": "2" } });'));
  assert.ok(r.indexOf("making++;") < r.indexOf("await runFfmpeg(") && r.includes("finally { making--; }"));
  assert.ok(r.indexOf("if (big) return new Response(\"Not found\", { status: 404 });") < r.indexOf("making++;"));
  // the regex the route holds, RUN
  const SAFE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,180}\.(jpe?g|png|webp)$/i;
  for (const ok of ["img-1764650000000-0a1b2c3d4e5f60718f.jpg", "x.PNG", "a.webp"]) assert.ok(SAFE.test(ok), ok);
  for (const bad of ["../x.jpg", "a/b.jpg", "x.mp4", ".x.jpg", "x.jpg?y", "x.svg"]) assert.ok(!SAFE.test(bad) || bad.includes(".."), bad);
});

test("AUDIT 1: the film's LAST shot — the reveal, wordless, with its ending — says what is seen, and for how long", () => {
  const reveal = SCRIPT[5];
  assert.equal(seenOf(reveal), "In the dark corner a test figure stands facing the wall, one eye sliding toward them");
  assert.equal(wordlessSeconds(reveal), 5, "a breath, as any wordless shot the writer gave no seconds");
  const last = flowOf(SCRIPT)[1].angles[0].beats.slice(-1)[0];
  assert.deepEqual(last, { idx: 5, speaker: "", line: "", seen: "In the dark corner a test figure stands facing the wall, one eye sliding toward them", secs: 5 });
  // on the board: its words, not "Seen, not said"
  const sheet = sheets(draw(boardProps()))[1];
  assert.ok(sheet.includes('<span class="fk-seen">In the dark corner a test figure stands facing the wall, one eye sliding toward them</span><span class="fk-seen-s fk-num">5s</span>'), sheet.slice(sheet.lastIndexOf("fk-unsaid") - 200, sheet.lastIndexOf("fk-unsaid") + 600));
  assert.ok(!sheet.includes("Seen, not said"));
  // a very long one is cut at a word past 600 letters, as every planned beat is (12-20, the owner's editor notes: the card
  // shows the whole shot — it was cut at 160 with "…")
  assert.ok(!seenOf({ visual: `${"TEST word ".repeat(20)}end`, button: "blackout" }).endsWith("…"));
  assert.ok(seenOf({ visual: `${"TEST word ".repeat(70)}end`, button: "blackout" }).endsWith("…"));
  // …and a shot somebody simply left without a line is what it always was
  assert.equal(seenOf({ visual: "Somebody left this line empty.", caption: "" }), "");
  assert.equal(seenOf({ visual: "x", button: "  " }), "", "an empty ending is no ending");
  // (UPDATED 2026-12-02, the review: that shot was the film's LAST here — which is now read as its ending, below — so it is
  //  held in the middle of the script)
  assert.deepEqual(flowOf([{ visual: "v", where: "w", caption: "A: a" }, { visual: "Nothing planned.", where: "w", caption: "" }, { visual: "v", where: "w", caption: "B: b" }])[0].angles[0].beats[1], { idx: 1, speaker: "", line: "" });
  // THE LAST SHOT UNMARKED (the review of 2026-12-02): a horror film ends on it whether or not the writer marked it — it says
  // what is seen, as a marked one does; a line somebody added and left empty there (it has a label) is still "Seen, not said"
  const unmarked = SCRIPT.map((s, i) => (i === 5 ? { ...s, button: undefined } : s));
  assert.deepEqual(flowOf(unmarked)[1].angles[0].beats.slice(-1)[0], last);
  assert.deepEqual(flowOf([{ visual: "v", where: "w", caption: "A: a" }, { visual: "Nothing planned.", where: "w", caption: "" }])[0].angles[0].beats[1], { idx: 1, speaker: "", line: "", seen: "Nothing planned.", secs: 5 });
  assert.deepEqual(flowOf([{ visual: "v", where: "w", caption: "A: a" }, { visual: "Nothing planned.", where: "w", caption: "B: " }])[0].angles[0].beats[1], { idx: 1, speaker: "B", line: "" });
  assert.ok(!sheets(draw(boardProps({ scenes: unmarked })))[1].includes("Seen, not said"));
});

test("AUDIT 2: the \"Told in\" pill reads on the cream idea card in both themes — scoped to it, the shared picker untouched", () => {
  // (UPDATED 2026-12-02, UI audit S14: `position:relative;` first, and a 44px finger area in the light theme too — the dark
  //  shell's ".wb .lt-btn::after" gave it one there only)
  assert.ok(css.includes(".fs-toldin .lt .lt-btn{position:relative;background:#fff;color:#14201A;}"));
  assert.ok(css.includes(".fs-toldin .lt .lt-btn::after{content:\"\";position:absolute;inset:-7px -3px;}"));
  assert.ok(css.includes(".fs-toldin .lt .lt-btn:hover,.fs-toldin .lt .lt-btn[aria-expanded=\"true\"]{color:#14201A;}"), "the dark shell's cream hover words lose here too");
  assert.ok(css.includes(".fs-toldin .lt .lt-btn .lt-caret{color:#4A554E;}"));
  // (UPDATED 2026-12-02, the review: the globe is the house green on the white pill — the dark shell's pale gold one was
  //  1.6:1 there; it was `!/\.fs-toldin[^{]*\.lt-glyph/` — "its gold globe as it is")
  assert.ok(css.includes(".fs-toldin .lt .lt-btn .lt-glyph{color:#0C7A46;}"));
  assert.equal([...css.matchAll(/\.fs-toldin[^{]*\.lt-glyph/g)].length, 1, "only the idea card's globe");
  // three classes beat the dark shell's two (".wb .lt-btn", mounted AFTER this sheet)
  const shell = read("app", "lib", "theater-shell.ts");
  assert.ok(shell.includes(".wb .lt-btn{position:relative;background:rgba(255,253,247,.07);border-color:rgba(231,200,121,.5);color:#FFFDF7;box-shadow:none;}"), "the header's pill on the dark: as it was");
  assert.ok(read("app", "components", "LangToggle.tsx").includes("border:1.5px solid var(--line,#E6E0CC);background:var(--card,#fff);color:var(--ink,#14201A);"), "the shared picker: as it was");
  // only the idea card's pill: the page names .lt-btn nowhere else
  assert.equal([...css.matchAll(/[^{}]*\.lt-btn[^{}]*\{/g)].filter((m) => !m[0].includes(".fs-toldin")).length, 0);
  // (buttons in the open since 2026-12-22 — LangChips.tsx: a menu kept the last film's language unseen)
  assert.equal(ui.split("<LangChips value={storyLang}").length - 1, 2, "asked in the room and on page two");
});
