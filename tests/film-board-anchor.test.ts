/* ROUND 9 — THE CAST'S OWN FACES ON THE BOARD (ACTED_ANCHOR_FACES), the page's half (PLAN 3b, 3c).
 *
 * The ninth film's board drew strangers for VALENTINA and JAMAL (the places were right): every check passed them, a fresh
 * picture had no button, and Generate films from exactly the board's pictures. The owner: the faces must be the cast's, it
 * must look like a real movie, and he looks at the scene pictures before Generate. The engine's half — the waist-up anchor,
 * the photo binding first, the head crops in carried places, the verdict on the row, the carried places redrawn along — is
 * tests/acted-anchor-faces*.test.ts. This file holds what the MEMBER sees and what the PAGE sends:
 *   · "Not them? Redraw" on EVERY picture, fresh or faded, two people or one: 44px, with what is left of the place's two
 *     redraws (the server's count); none left: a tap asks for nothing, the sheet says "Drawn fresh when you press Generate"
 *     and Generate leaves that place out of the hand-over (`seedsSkip`); a faded picture keeps its Redraw / Redraw all;
 *   · the doubt badge "Might not look like {names}" ONLY from the engine's own verdict (kept closest / last, strangers, faces
 *     too small) — never from the face read, which says no to every real JAMAL;
 *   · the big view shows the cast's own photos under the picture, named;
 *   · one line above Generate while a doubted picture can still be drawn again — never a blocker;
 *   · OFF (ACTED_ANCHOR_FACES=off): the board, its big view and the Generate form are the ones before, byte for byte;
 *   · "last restyle…": only the picture slot and the big view change — everything else on a sheet is the sheet it was.
 * Nothing is drawn and no film taken here (the owner: the proof is the next board made through the app). Every name is a
 * roster test name (OMAR, MEI). */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import * as flowLib from "../app/lib/film-flow.ts";
import * as energyLib from "../app/lib/length-energy.ts";
import { flowOf, speakersOf, type FlowScene } from "../app/lib/film-flow.ts";
import { FILM_KIT_CSS } from "../app/components/film/film-kit-style.ts";
import { SEED_NO_LIMIT, SEED_REDRAWS_A_PLACE, placeKeys, placePrint, seedsSkipOf, seedsStateOf, sheetSeed, type FilmSeedsState } from "../app/lib/film-seeds.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (...p: string[]) => fs.readFileSync(path.join(root, ...p), "utf8").replace(/\r\n/g, "\n");
const page = read("app", "routes", "web.film.tsx");
const ui = page.slice(0, page.indexOf("const FS_STYLE = `"));
const css = page.slice(page.indexOf("const FS_STYLE = `"), page.indexOf("\n`;", page.indexOf("const FS_STYLE = `")));
const action = page.slice(page.indexOf("export const action"), page.indexOf("\n};\n", page.indexOf("export const action")));
const loader = page.slice(page.indexOf("export const loader"), page.indexOf("\n};\n", page.indexOf("export const loader")));
const boardSrc = read("app", "components", "film", "SceneBoard.tsx");
const dict = read("app", "lib", "ui-i18n-dict.ts");
const count = (hay: string, needle: string) => hay.split(needle).length - 1;
const between = (hay: string, a: string, b: string) => { const i = hay.indexOf(a); assert.ok(i >= 0, a); const j = hay.indexOf(b, i + a.length); assert.ok(j > i, b); return hay.slice(i, j); };

/* ---- the board, rendered (as tests/film-board-seeds.test.ts renders it) ------------------------------------------ */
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
type Seed = { show: string; src?: string; full?: string; stale?: string; left?: number; doubt?: string; fresh?: boolean } | null;
type Say = (s: string, p?: Record<string, string | number>) => string;
const board = loadTsx(["app", "components", "film", "SceneBoard.tsx"], { "../../lib/icons": icons, "../../lib/film-flow": flowLib, "../../lib/length-energy": energyLib, "./SceneDebrief": loadTsx(["app", "components", "film", "SceneDebrief.tsx"], {}) }) as {
  SceneBoard: unknown;
  boardSeedOf: (s: { kind: string; url?: string; stale?: boolean }, filmStale?: boolean) => Seed;
  withFaces: (b: Seed, o: { refused: boolean; filmStale: boolean; left: number; doubt: string }) => Seed;
  redrawsLeftSaid: (v: unknown, most: number, unlimited: number) => number;
  namesSaid: (names: string[], shown: (n: string) => string, t: Say) => string;
  placePeople: (loc: unknown, o: { solo: boolean; speakers: string[]; shown: (n: string) => string }) => string[];
  turnedDown: (key: string, refused: string[], fromOf: (key: string) => string | undefined) => boolean;
};
const draw = (props: Record<string, unknown>) => renderToStaticMarkup(React.createElement(board.SceneBoard, props));
const say: Say = (s, p) => s.replace(/\{(\w+)\}/g, (_, k) => String(p?.[k] ?? `{${k}}`));
const nothing = () => {};
const sheets = (html: string) => html.split("<article").slice(1).map((s) => s.split("</article>")[0]);
/** a sheet with its picture slot taken out — everything else on it */
const rest = (sheet: string) => sheet.replace(/<div class="fk-panel">[\s\S]*?<\/div><\/div>(?=<div class="fk-tools"|<button type="button" class="fk-strip")/, "<SLOT/>");
/** the picture slot itself */
const slotOf = (sheet: string) => (/<div class="fk-panel">[\s\S]*?<\/div><\/div>(?=<div class="fk-tools"|<button type="button" class="fk-strip")/.exec(sheet) || [""])[0];

/* ---- a made-up two-place script, as the writer hands an acted horror film over (roster test names) --------------- */
const DESK = "TEST a dim nurses' station at night, one lamp on";
const ROOM = "TEST room nine, one bed, a dark corner";
const SCRIPT: FlowScene[] = [
  { visual: "OMAR and MEI stand at the test station under one lamp", where: DESK, caption: "OMAR: The call light in nine is on again." },
  { visual: "MEI looks down the corridor", where: DESK, caption: "MEI: Nobody has been in nine since Tuesday." },
  { visual: "OMAR and MEI step into room nine", where: ROOM, caption: "OMAR: The bed is made." },
  { visual: "MEI lifts a folded note from the pillow", where: ROOM, caption: "MEI: It says stop checking the corner." },
];
const SPEAKERS = speakersOf(SCRIPT, ["OMAR", "MEI"]);
const boardProps = (over: Record<string, unknown> = {}) => ({
  flow: flowOf(SCRIPT), speakers: SPEAKERS, faceOf: () => null, displayName: (n: string) => n,
  backdrops: [{ key: "hospital", label: "Hospital", where: "a hospital ward" }], notes: [{ key: "scarier", label: "Scarier" }],
  sketches: [null, null], sketching: false, noting: null, aspect: "16:9", title: "TEST — Room Nine",
  totalSeconds: 20, secondsOf: (text: string) => text.split(/\s+/).filter(Boolean).length * 0.5, maxSeconds: 10,
  onLine: nothing, onSpeaker: nothing, onAddLine: nothing, onRemoveLine: nothing, onCloseUp: nothing, onAngleShot: nothing, onRemoveAngle: nothing,
  onWhere: nothing, onMove: nothing, onRemovePlace: nothing, onAddScene: nothing, onNote: nothing, onRewriteAll: nothing, t: say, ...over,
});
const keys = placeKeys(SCRIPT, "");
const K1 = keys[0], K2 = keys[2];
type Check = { kept: string; who: string[]; tries?: number; small?: boolean; strangers?: boolean; faceSame?: Record<string, string> };
/** a seed job's row as the engine leaves it (only the fields the board reads) */
const row = (o: { drawn?: string[]; solo?: string[]; checks?: Record<string, Check>; from?: Record<string, string> } = {}) => ({
  filmPrint: "FILMPRINT-TEST", seedBuild: "1@test",
  ckMasters: JSON.stringify(Object.fromEntries((o.drawn || []).filter((k) => !(o.solo || []).includes(k)).map((k) => [k, { url: `/renders/img-test-${keys.indexOf(k) + 1}.jpg`, aOnLeft: true, a: "OMAR", b: "MEI", ...(o.from?.[k] ? { from: o.from[k] } : {}) }]))),
  ckSoloMasters: JSON.stringify(Object.fromEntries((o.solo || []).map((k) => [k, { url: `/renders/img-test-${keys.indexOf(k) + 1}.jpg`, who: "MEI" }]))),
  ckSeedPrints: JSON.stringify(Object.fromEntries((o.drawn || []).map((k) => [k, { words: placePrint(SCRIPT, k, { topic: "", solo: (o.solo || []).includes(k) }), drawn: "DRAWN-TEST", ...((o.solo || []).includes(k) ? { solo: true } : {}) }]))),
  ...(o.checks ? { ckPlaceChecks: JSON.stringify(Object.fromEntries(Object.entries(o.checks).map(([k, c]) => [k, { tries: 1, ...c }]))) } : {}),
});
const stateOf = (o: Parameters<typeof row>[0] = {}, redrawsLeft: Record<string, number> = {}, buildNow = "1@test"): FilmSeedsState =>
  seedsStateOf(row(o), "COMPLETED", { buildNow, jobId: "job_TEST_seeds", budgetLeft: 24, redrawsLeft });
/** each sheet's slot as the page hands it to the board: film-seeds.ts → sheetSeed, SceneBoard.tsx → boardSeedOf — and, with the
 *  switch on, the page's facesOn (SceneBoard.tsx → withFaces, its very arguments: pinned against the page's source below) */
const slots = (st: FilmSeedsState | null, o: { on?: boolean; printNow?: string; refused?: string[]; scenes?: FlowScene[] } = {}): Seed[] => {
  const scenes = o.scenes || SCRIPT;
  const printNow = o.printNow || "FILMPRINT-TEST";
  const filmStale = !!st && (!st.fresh || st.filmPrint !== printNow);
  const sheetKeys = placeKeys(scenes, "");
  return flowOf(scenes).map((loc) => {
    const b = board.boardSeedOf(sheetSeed({ state: st, scenes, topic: "", firstIdx: loc.firstIdx, filmPrintNow: printNow, on: true }), filmStale);
    const k = sheetKeys[loc.firstIdx];
    return o.on && k ? board.withFaces(b, { refused: board.turnedDown(k, o.refused || [], (x) => st?.places[x]?.from), filmStale, left: board.redrawsLeftSaid(st?.redrawsLeft?.[k], SEED_REDRAWS_A_PLACE, SEED_NO_LIMIT), doubt: board.namesSaid(st?.places[k]?.doubt || [], (n) => n, say) }) : b;
  });
};
const IMG = (n: number) => `<img src="/seedthumb/img-test-${n}.jpg" alt="" loading="lazy" decoding="async" draggable="false"/>`;
/* (repair of round 9, review-customer: the doubt is said BY the one control — gold, "Might not be them? Redraw", the names in its
 *  label and title — never a second bar across the faces; with none left it says what a tap does and asks once more) */
const AGAIN = (n: number, left: string, doubt = "") =>
  `<div class="fk-them${doubt ? " is-doubt" : ""}"><button type="button" class="fk-again" aria-label="${doubt ? `Might not look like ${doubt} — ` : ""}Not them? Redraw scene ${n}${left ? ` — ${left}` : ""}"${doubt ? ` title="Might not look like ${doubt}"` : ""}><span>${doubt ? "Might not be them? Redraw" : "Not them? Redraw"}</span>${left ? `<small class="fk-num">${left}</small>` : ""}</button></div>`;
const NONE_LEFT = '<div class="fk-them"><button type="button" class="fk-again" aria-label="Not them? Draw it at Generate"><span>Not them? Draw it at Generate</span></button></div>';

/* ================================================================================================================== */

test("OFF (ACTED_ANCHOR_FACES=off): the board, its big view and the Generate form are the ones before — byte for byte", () => {
  // the board: a slot with no `left` is exactly today's — fresh, faded for its place, faded for the film, waiting, drawn later
  const st = stateOf({ drawn: [K1, K2] });
  const fresh = sheets(draw(boardProps({ seeds: slots(st) })));
  assert.equal(slotOf(fresh[0]), `<div class="fk-panel"><button type="button" class="fk-seed" aria-label="See scene 1 big">${IMG(1)}</button></div></div>`);
  const film = sheets(draw(boardProps({ seeds: slots(st, { printNow: "ANOTHER-PRINT" }) })));
  assert.equal(slotOf(film[1]), `<div class="fk-panel"><button type="button" class="fk-seed is-stale" aria-label="See scene 2 big">${IMG(3)}</button><button type="button" class="fk-redo" title="Changed since it was drawn">Redraw all</button></div></div>`);
  const waits = sheets(draw(boardProps({ seeds: [{ show: "drawing" }, { show: "later" }] })));
  assert.equal(slotOf(waits[1]), '<div class="fk-panel"><div class="fk-blank fk-wait"><span class="fk-wait-say">Drawn when you press Generate</span></div></div></div>');
  for (const html of [fresh.join(""), film.join(""), waits.join("")]) {
    for (const word of ["fk-them", "fk-again", "fk-doubt", "Not them?", "Might not look like", "Might not be them", "Draw it at Generate", "Drawn fresh", "1 left", "2 left", "0 left"]) assert.ok(!html.includes(word), word);
  }
  // the engine's verdict is written with the switch off too (no switch: it changes no picture) — the board shows none of it
  const doubted = stateOf({ drawn: [K1, K2], checks: { [K1]: { kept: "closest", who: ["OMAR", "MEI"], strangers: true }, [K2]: { kept: "last", who: ["OMAR", "MEI"], small: true } } });
  assert.deepEqual(doubted.places[K1].doubt, ["OMAR", "MEI"], "the engine's doubt is there to be shown…");
  assert.equal(draw(boardProps({ seeds: slots(doubted) })), draw(boardProps({ seeds: slots(st) })), "…and off, nothing on the board says it");
  // …and a doubt with no `left` (a slot the page never decorated) shows nothing either
  assert.equal(draw(boardProps({ seeds: [{ show: "seed", src: "/seedthumb/img-test-1.jpg", full: "/renders/img-test-1.jpg", doubt: "OMAR" }, null] })), draw(boardProps({ seeds: [{ show: "seed", src: "/seedthumb/img-test-1.jpg", full: "/renders/img-test-1.jpg" }, null] })));
  // THE PAGE: every new piece hangs on ONE switch the loader hands down — the engine's own (acted-picture.ts → anchorFacesOn)
  assert.ok(loader.includes('    anchorFaces: (await import("../lib/acted-picture")).anchorFacesOn(),'));
  assert.ok(ui.includes("const anchorOn = seedsOn && !!d.anchorFaces;"));
  assert.ok(ui.includes("      .map((b, li) => (anchorOn ? facesOn(b, li) : b))\n    : undefined;"), "off: each slot exactly as sheetSeed → boardSeedOf give it");
  assert.ok(ui.includes("if (anchorOn && tapped && st.places[tapped] && leftOf(tapped) <= 0) {"), "off: Redraw asks as it did");
  assert.ok(ui.includes('{anchorOn && seedJob && refusedNow.length > 0 && <input type="hidden" name="seedsSkip" value={JSON.stringify(refusedNow)} />}'), "off: the Generate form sends what it sent");
  // (repair of round 9: a place is turned down only on the picture it was turned down on — off, the list as it was)
  assert.ok(ui.includes("const refusedNow = anchorOn ? seedRefused.filter((k) => (seedsShown?.places[k]?.url || \"\") === (refusedAt.current[k] ?? \"\")) : seedRefused;"));
  assert.ok(ui.includes("if (!filmStale && s.kind !== \"plain\" && seedRefused.includes(s.key) && (s.kind === \"missing\" || (s.kind === \"seed\" && s.stale) || !!was)) return { show: \"later\" };"), "off: the refused sheet as it was");
  assert.ok(ui.includes("const doubtAt = anchorOn && boardSeedList ? "), "off: no line above Generate");
  assert.ok(ui.includes("if (!anchorOn || !zoomImg || !boardSeedList) return [];"), "off: the big view is the picture alone");
  assert.ok(ui.includes("const sheetKeys = anchorOn ? placeKeys(treatment?.scenes, topic) : [];"));
  // the action adds nothing unless the switch is on and the film is made from a board
  assert.ok(action.includes('const seedsSkip = seedsFrom && (await import("../lib/acted-picture")).anchorFacesOn() ? seedsSkipOf(form.get("seedsSkip")) : [];'));
  // (UPDATED 2026-12-09, the price on: the page's key for the press rides between them — tests/film-price.test.ts)
  assert.ok(action.includes("        ...(seedsSkip.length ? { seedsSkip } : {}),\n        ...(filmNonce ? { filmNonce } : {}),\n        // (an OPERATOR's film may render beside their others — job-lanes.ts → OPERATOR_MARK: accuracy testing, 2026-12-09)\n        ...operatorMark,\n        prePaid: true,"));
  // RUN the payload's tail as the action builds it: no list → the very keys, in the very order
  const tail = (seedsFrom: string, seedsSkip: string[]) => ({ section: "creator", contentType: "film", ...(seedsFrom ? { seedsFrom, boardPrint: "P" } : {}), ...(seedsSkip.length ? { seedsSkip } : {}), prePaid: true, chargedTokens: 0, chargedFromExtra: 0, initiator: "web" });
  assert.deepEqual(Object.keys(tail("job_TEST", [])), ["section", "contentType", "seedsFrom", "boardPrint", "prePaid", "chargedTokens", "chargedFromExtra", "initiator"]);
  assert.deepEqual(Object.keys(tail("", [])), ["section", "contentType", "prePaid", "chargedTokens", "chargedFromExtra", "initiator"]);
  assert.deepEqual(Object.keys(tail("job_TEST", [K1])).slice(2, 5), ["seedsFrom", "boardPrint", "seedsSkip"]);
});

test("the switch is the engine's: ACTED_ANCHOR_FACES — on unless it says off", async () => {
  const { anchorFacesOn } = await import("../app/lib/acted-picture.ts");
  assert.equal(anchorFacesOn({}), true);
  assert.equal(anchorFacesOn({ ACTED_ANCHOR_FACES: "off" }), false);
  assert.equal(anchorFacesOn({ ACTED_ANCHOR_FACES: " OFF " }), false);
  assert.equal(anchorFacesOn({ ACTED_ANCHOR_FACES: "on" }), true);
});

test("NOT THEM? REDRAW on every picture — fresh or faded, two people or one — with what is left of its two redraws", () => {
  const st = stateOf({ drawn: [K1, K2] });
  const on = slots(st, { on: true });
  assert.deepEqual(on, [
    { show: "seed", src: "/seedthumb/img-test-1.jpg", full: "/renders/img-test-1.jpg", left: 2 },
    { show: "seed", src: "/seedthumb/img-test-3.jpg", full: "/renders/img-test-3.jpg", left: 2 },
  ]);
  const two = sheets(draw(boardProps({ seeds: on })));
  // a FRESH picture: one quiet control in its lower corner — the picture still zooms, nothing is centred on it
  assert.equal(slotOf(two[0]), `<div class="fk-panel"><button type="button" class="fk-seed" aria-label="See scene 1 big">${IMG(1)}</button>${AGAIN(1, "2 left")}</div></div>`);
  assert.ok(!two[0].includes("fk-redo"));
  // the server's count: one left, none left, an admin's (no count)
  const counted = (left: Record<string, number>) => sheets(draw(boardProps({ seeds: slots(stateOf({ drawn: [K1, K2] }, left), { on: true }) })));
  assert.ok(counted({ [K1]: 1 })[0].includes(AGAIN(1, "1 left")));
  // none left: the tap is still there (it hands the place to Generate) — and SAYS so, with no "0 left" (repair of round 9)
  assert.ok(counted({ [K1]: 0 })[0].includes(NONE_LEFT), "none left: it says what a tap does");
  assert.ok(counted({ [K1]: SEED_NO_LIMIT })[0].includes(AGAIN(1, "")), "an admin's day has no end: no count");
  assert.equal(board.redrawsLeftSaid(undefined, 2, 9999), 2, "a place the server does not list has had none");
  assert.equal(board.redrawsLeftSaid(-3, 2, 9999), 0);
  assert.equal(board.redrawsLeftSaid(1.7, 2, 9999), 1);
  assert.equal(board.redrawsLeftSaid(9999, 2, 9999), Infinity);
  assert.equal(board.redrawsLeftSaid("2", 2, 9999), 2);
  // a FADED picture keeps its Redraw (or Redraw all) — and has "Not them? Redraw" too; never a doubt badge on it
  const seenNow = SCRIPT.map((s, i) => (i === 3 ? { ...s, visual: "MEI drops the note and backs toward the door" } : s));
  const faded = sheets(draw(boardProps({ seeds: slots(stateOf({ drawn: [K1, K2], checks: { [K2]: { kept: "closest", who: ["OMAR", "MEI"] } } }), { on: true, scenes: seenNow }) })))[1];
  assert.ok(faded.includes('<button type="button" class="fk-redo" title="Changed since it was drawn">Redraw</button>' + AGAIN(2, "2 left")), faded);
  // …but under REDRAW ALL (a deploy, the cast, shape or outfits changed: a new board, every count starts again) the centred
  // "Redraw all" is the one call — no count that means nothing, no "0 left" that draws a whole board (repair of round 9)
  const all = sheets(draw(boardProps({ seeds: slots(st, { on: true, printNow: "ANOTHER-PRINT" }) })))[0];
  assert.ok(all.includes('<button type="button" class="fk-redo" title="Changed since it was drawn">Redraw all</button></div>') && !all.includes("fk-again"));
  assert.deepEqual(slots(stateOf({ drawn: [K1, K2] }, { [K1]: 0 }), { on: true, printNow: "ANOTHER-PRINT" }), slots(stateOf({ drawn: [K1, K2] }, { [K1]: 0 }), { printNow: "ANOTHER-PRINT" }), "a film-stale board: every slot exactly as with the switch off");
  // ONE PERSON ALONE: the same control
  const solo = stateOf({ drawn: [K1, K2], solo: [K2] });
  assert.equal(solo.places[K2].solo, true);
  assert.ok(sheets(draw(boardProps({ seeds: slots(solo, { on: true }) })))[1].includes(AGAIN(2, "2 left")));
  // while pictures are drawn (or asked for), it waits like every other control on the picture
  assert.ok(draw(boardProps({ seeds: on, seedsBusy: true })).includes('<button type="button" class="fk-again" disabled="" aria-label="Not them? Redraw scene 1 — 2 left">'));
  // the tap is the sheet's own Redraw (the page's redrawSeeds: the tapped place first, with every faded and missing one)
  assert.ok(boardSrc.includes("{seed.left !== undefined && <NotThem left={seed.left} doubt={seed.stale ? \"\" : seed.doubt || \"\"} n={n} held={held} onRedraw={onRedraw} t={t} />}"));
  assert.ok(boardSrc.includes('<button type="button" className={`fk-again${armed ? " is-arm" : ""}`} onClick={() => { if (none && !armed) { setArmed(true); return; } setArmed(false); onRedraw(); }} disabled={held}'));
  // none left: the FIRST tap only arms it ("Tap again — drawn fresh at Generate"), the second hands the place to Generate;
  // it disarms by itself, and whenever the board is busy (the remove tool's own way: 3.8 s)
  const nt = between(boardSrc, "function NotThem(", "\n}\n");
  assert.ok(nt.includes("const none = Number.isFinite(left) && left <= 0;"));
  assert.ok(nt.includes('const label = none ? (armed ? t("Tap again — drawn fresh at Generate") : t("Not them? Draw it at Generate")) : doubt ? t("Might not be them? Redraw") : t("Not them? Redraw");'));
  assert.ok(nt.includes("const id = setTimeout(() => setArmed(false), 3800);") && nt.includes("useEffect(() => { if (held) setArmed(false); }, [held]);"));
  assert.ok(!/fk-doubt/.test(nt), "no second bar on the picture");
  assert.ok(ui.includes("seeds={boardSeedList} onZoom={setZoomImg} onRedraw={redrawSeeds} seedsBusy={seedsBusy}"));
});

test("…ONLY the picture slot changes: the strip, the tools, the bubbles, the notes and the foot are the sheet they were", () => {
  const plain = sheets(draw(boardProps()));
  const st = stateOf({ drawn: [K1, K2], checks: { [K1]: { kept: "closest", who: ["OMAR", "MEI"] } } });
  for (const seeds of [slots(st, { on: true }), slots(st, { on: true, refused: [K1] }), slots(st, { on: true, printNow: "ANOTHER-PRINT" })]) {
    const now = sheets(draw(boardProps({ seeds })));
    assert.equal(now.length, plain.length);
    now.forEach((sh, i) => {
      assert.notEqual(rest(sh), sh, "the slot was found");
      assert.equal(rest(sh), rest(plain[i]), `sheet ${i + 1}: everything but the slot`);
    });
  }
  // the slate, the wall, the cut marks and the new-scene frame: the board around the sheets is the one it was
  const html = draw(boardProps({ seeds: slots(st, { on: true }) }));
  assert.equal(html.slice(0, html.indexOf("<article")), draw(boardProps()).slice(0, draw(boardProps()).indexOf("<article")));
  assert.equal(html.slice(html.lastIndexOf("</article>")), draw(boardProps()).slice(draw(boardProps()).lastIndexOf("</article>")));
});

test("PAST THE LIMIT: a tap asks for nothing — \"Drawn fresh when you press Generate\" — and Generate leaves that place out", () => {
  const st = stateOf({ drawn: [K1, K2] }, { [K1]: 0 });
  // turned down with none left (or its redraw refused): the film draws it fresh — never over Redraw all (a new board)
  assert.deepEqual(slots(st, { on: true, refused: [K1] })[0], { show: "later", fresh: true });
  assert.deepEqual(slots(st, { on: true, refused: [K1], printNow: "ANOTHER-PRINT" })[0]?.show, "seed");
  const sheet = sheets(draw(boardProps({ seeds: slots(st, { on: true, refused: [K1] }) })))[0];
  assert.equal(slotOf(sheet), '<div class="fk-panel"><div class="fk-blank fk-wait"><span class="fk-wait-say">Drawn fresh when you press Generate</span></div></div></div>');
  assert.deepEqual(board.withFaces({ show: "draw" }, { refused: true, filmStale: false, left: 0, doubt: "OMAR" }), { show: "draw" }, "a slot that is not a picture is the slot it was");
  assert.equal(board.withFaces(null, { refused: true, filmStale: false, left: 0, doubt: "" }), null);
  // THE PAGE: with none left, nothing is asked (nothing spent past the limit) — the place joins the refused list…
  const redo = between(ui, "  const redrawSeeds = (li: number) => {", "\n  };\n");
  assert.ok(redo.includes("const tapped = keys[loc.firstIdx] || \"\";"));
  // (repair of round 9, review-customer: turned down ON ITS PICTURE — refuse(key, the url it shows))
  assert.ok(redo.includes("if (anchorOn && tapped && st.places[tapped] && leftOf(tapped) <= 0) { refuse(tapped, st.places[tapped].url); return; }"));
  assert.ok(redo.indexOf("leftOf(tapped) <= 0") < redo.indexOf("askSeeds({ base: st.jobId, keys: want, place: li });"), "decided before anything is asked");
  assert.ok(redo.indexOf("if (filmStale || !st.jobId) { seedsKept.current = null; askSeeds(); return; }") < redo.indexOf("leftOf(tapped)"), "Redraw all is a new board: it is never refused here");
  // …a redraw the server refuses lands there too (as it did — with the picture it was refused on), and a whole new board
  // forgets the list (as it did)
  assert.ok(ui.includes("if (k) refuse(k, boardSeeds?.places[k]?.url || \"\");"));
  assert.ok(ui.includes("const refuse = (k: string, url: string) => { refusedAt.current[k] = url; setSeedRefused((r) => [...r.filter((x) => x !== k), k]); };"));
  assert.ok(ui.includes("if (!redraw) setSeedRefused([]);"));
  // …the page's facesOn is withFaces with the page's own state — the very call the slots() above make
  const faces = between(ui, "  const facesOn = (b: BoardSeed | null, li: number): BoardSeed | null => {", "\n  };\n");
  assert.ok(faces.includes("const k = sheetKeys[flow[li]?.firstIdx ?? -1] || \"\";"));
  assert.ok(faces.includes("return k ? withFaces(b, { refused: turnedDown(k, refusedNow, (x) => seedsShown?.places[x]?.from), filmStale, left: leftOf(k), doubt: namesSaid(seedsShown?.places[k]?.doubt || [], displayName, t) }) : b;"));
  // RUN the rule (refusedNow, as the page has it): ROOM NINE turned down at 0 left, then drawn again ALONG with the corridor
  // it was carried from (job-queue → carriedAlong) — its NEW picture is shown and taken, never left hidden and skipped
  const nowOf = (refused: string[], at: Record<string, string>, places: Record<string, { url: string } | undefined>) => refused.filter((k) => (places[k]?.url || "") === (at[k] ?? ""));
  const at = { [K2]: "/renders/img-test-3.jpg" };
  assert.deepEqual(nowOf([K2], at, { [K2]: { url: "/renders/img-test-3.jpg" } }), [K2], "the same picture: still turned down (and skipped at Generate)");
  assert.deepEqual(nowOf([K2], at, {}), [], "being drawn again along with the corridor: its sheet says Up next / Drawing");
  assert.deepEqual(nowOf([K2], at, { [K2]: { url: "/renders/img-test-9.jpg" } }), [], "a NEW picture: shown, and the film takes it");
  assert.deepEqual(nowOf([K1], { [K1]: "" }, {}), [K1], "a place refused with no picture stays refused while it has none (as before)");
  // a place CARRIED from one turned down is drawn again with it by the film (job-queue → takeBoardSeeds: the skipped places and,
  // switch on, those carried from them) — so its sheet says so too; one carried from a place NOT turned down keeps its picture
  const carried = stateOf({ drawn: [K1, K2], from: { [K2]: K1 } });
  assert.equal(carried.places[K2].from, K1);
  assert.deepEqual(slots(carried, { on: true, refused: [K1] }).map((x) => x?.show), ["later", "later"]);
  assert.deepEqual(slots(carried, { on: true, refused: [K2] }).map((x) => x?.show), ["seed", "later"]);
  assert.equal(board.turnedDown("c", ["a"], (k) => ({ c: "b", b: "a" } as Record<string, string>)[k]), true, "carried from a carried place");
  assert.equal(board.turnedDown("a", ["z"], (k) => ({ a: "b", b: "a" } as Record<string, string>)[k]), false, "a loop ends");
  assert.equal(board.turnedDown("a", [], () => undefined), false);
  assert.ok(ui.includes("const leftOf = (k: string): number => redrawsLeftSaid(seedsShown?.redrawsLeft?.[k] ?? seedsKept.current?.redrawsLeft?.[k], SEED_REDRAWS_A_PLACE, SEED_NO_LIMIT);"), "the server's count (a waiting redraw: the board it was asked from)");
  // GENERATE leaves it out of the hand-over: the form posts the list; the board's own asks never carry it
  assert.ok(between(ui, "  const askSeeds = (redraw?: { base: string; keys: string[]; place: number }) => {", "\n  };\n").includes('fd.delete("seedsSkip");'));
  assert.equal(count(ui, 'name="seedsSkip"'), 1);
  assert.ok(ui.indexOf('name="seedsSkip"') > ui.indexOf('<Form method="post" onSubmit={(e) => { if (!treatment && !seeds && noIdeaYet())'), "inside the Generate form");
  // the action reads it with the engine's own parser (film-seeds.ts → seedsSkipOf), RUN on what the form posts
  assert.deepEqual(seedsSkipOf(JSON.stringify([K1, K1, 5, "x".repeat(61), ""])), [K1]);
  assert.deepEqual(seedsSkipOf("not json"), []);
  assert.deepEqual(seedsSkipOf(null), []);
});

test("THE DOUBT: only the ENGINE's own verdict — kept as the closest or the last, strangers, faces too small — never the face read", () => {
  const st = stateOf({ drawn: [K1, K2], checks: {
    // passed every look — the face read said NO to both (it says no to every real JAMAL): no badge
    [K1]: { kept: "passed", who: ["OMAR", "MEI"], faceSame: { OMAR: "not", MEI: "not" } },
    // kept as the closest of its tries
    [K2]: { kept: "closest", who: ["OMAR", "MEI"] },
  } });
  const on = slots(st, { on: true });
  assert.ok(on[0] && !("doubt" in on[0]), "the face read never sets it");
  assert.equal(on[1]?.doubt, "OMAR and MEI");
  const two = sheets(draw(boardProps({ seeds: on })));
  assert.ok(!two[0].includes("fk-doubt") && !two[0].includes("is-doubt"));
  assert.equal(slotOf(two[1]), `<div class="fk-panel"><button type="button" class="fk-seed" aria-label="See scene 2 big">${IMG(3)}</button>${AGAIN(2, "2 left", "OMAR and MEI")}</div></div>`);
  // each of the engine's reasons, alone
  for (const c of [{ kept: "last", who: ["MEI"] }, { kept: "passed", who: ["OMAR", "MEI"], small: true }, { kept: "passed", who: ["OMAR", "MEI"], strangers: true }]) {
    assert.ok(slots(stateOf({ drawn: [K1, K2], checks: { [K1]: c } }), { on: true })[0]?.doubt, JSON.stringify(c));
  }
  // the page reads the doubt from the board's state (film-seeds.ts → SeedPlace.doubt) — never the verdicts or the face read
  // (the told story's own `seeds.checks` — its pictures' looks — is another thing, older than this)
  assert.ok(!/faceSame|placeChecksOf|ckPlaceChecks|boardSeeds\??\.checks|seedsShown\??\.checks|\bst\??\.checks|placeDoubt/.test(ui), "the page never looks at the face read");
  assert.ok(!/faceSame|checks/.test(boardSrc.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, "")), "nor does the board");
  // the names, said as the page shows them
  assert.equal(board.namesSaid(["MEI"], (n) => n, say), "MEI");
  assert.equal(board.namesSaid(["OMAR", "MEI"], (n) => n, say), "OMAR and MEI");
  assert.equal(board.namesSaid(["OMAR", "MEI", "TEST"], (n) => n, say), "OMAR, MEI and TEST");
  assert.equal(board.namesSaid(["omar", "OMAR", " "], (n) => n.toUpperCase(), say), "OMAR");
  assert.equal(board.namesSaid([], (n) => n, say), "");
  // the control is lit when the picture is doubted (gold), and the badge never takes a tap from the picture
  assert.ok(FILM_KIT_CSS.includes(".fk-them.is-doubt .fk-again{background:#E7C879;color:#14201A;}"));
});

test("ONE LINE ABOVE GENERATE while a doubted picture can still be drawn again — never a blocker", () => {
  const at = between(ui, "  const doubtAt = ", ";\n");
  assert.ok(at.includes("boardSeedList.findIndex((b) => b?.show === \"seed\" && !!b.doubt && (b.left ?? 0) > 0)"));
  // RUN the rule: the first doubted picture with a redraw left (an admin's Infinity counts); none left, or no doubt: no line
  const find = (list: Seed[]) => list.findIndex((b) => b?.show === "seed" && !!b.doubt && (b.left ?? 0) > 0);
  const pic = (o: Partial<NonNullable<Seed>>) => ({ show: "seed", src: "s", full: "f", ...o });
  assert.equal(find([pic({ left: 2 }), pic({ left: 1, doubt: "MEI" })]), 1);
  assert.equal(find([pic({ left: 0, doubt: "MEI" }), pic({ left: 2 })]), -1);
  assert.equal(find([pic({ left: Infinity, doubt: "OMAR" })]), 0);
  assert.equal(find([{ show: "later", fresh: true }, null]), -1);
  // the line: inside the Generate form, just above its button, a plain button (never a submit) — it shows that picture
  const form = between(ui, '<Form method="post" onSubmit={(e) => { if (!treatment && !seeds && noIdeaYet())', "</Form>");
  // (repair of round 9: never once the film is sent — a redraw then would be spent on a board the film no longer takes)
  const line = between(form, "{doubtSeed && doubtSeed.show === \"seed\" && doubtSeed.doubt && !storySent && !generating && (", "</button>");
  assert.ok(line.includes('<button type="button" className="fs-doubt" onClick={() => seeSheet(doubtAt)}>'));
  assert.ok(line.includes('{t("Scene {n} may not look like {names} — Redraw first?", { n: doubtAt + 1, names: doubtSeed.doubt })}'));
  assert.ok(form.indexOf("fs-doubt") < form.indexOf('<button type="submit" className={`fs-go'));
  // never a blocker: Generate's own button is as it was
  assert.ok(form.includes("disabled={!canGo || storySent || notingPlace !== null}"));
  assert.ok(!/doubt/.test(between(form, '<button type="submit"', "</button>")));
  // the tap shows the picture (scrolled to it, its "Not them? Redraw" focused) — nothing is drawn, nothing sent
  const see = between(ui, "  const seeSheet = (li: number) => {", "\n  };\n");
  assert.ok(see.includes('document.querySelectorAll<HTMLElement>(".fk-wall > .fk-cell")[li]') && see.includes("scrollIntoView(") && see.includes('.querySelector<HTMLButtonElement>(".fk-again")?.focus({ preventScroll: true })'));
  assert.ok(see.includes('behavior: still ? "auto" : "smooth"'), "less motion: it jumps");
  assert.ok(!/askSeeds|redrawSeeds|submit|setSeedRefused/.test(see));
  // the look: a 44px quiet amber line, 4.5:1 and more
  assert.ok(css.includes(".fs-doubt{display:block;width:100%;min-height:44px;margin:0 0 10px;border:1px solid #EBD9A8;border-radius:12px;padding:10px 14px;background:#FFF7E3;color:#7A5A12;"));
});

test("THE BIG VIEW shows the cast's own photos under the picture, named", () => {
  // who: the place's speakers; a one-person place its one; two to a place its two — the film's pair when its lines name fewer
  const flow = flowOf(SCRIPT);
  assert.deepEqual(board.placePeople(flow[0], { solo: false, speakers: ["OMAR", "MEI"], shown: (n) => n }), ["OMAR", "MEI"]);
  const one = flowOf(SCRIPT.map((s) => (s.where === ROOM ? { ...s, caption: "MEI: Only me in here." } : s)))[1];
  assert.deepEqual(board.placePeople(one, { solo: false, speakers: ["OMAR", "MEI"], shown: (n) => n }), ["MEI", "OMAR"]);
  assert.deepEqual(board.placePeople(one, { solo: true, speakers: ["OMAR", "MEI"], shown: (n) => n }), ["MEI"]);
  assert.deepEqual(board.placePeople(undefined, { solo: false, speakers: ["OMAR"], shown: (n) => n }), []);
  assert.deepEqual(board.placePeople(flow[0], { solo: false, speakers: ["omar", "mei"], shown: (n) => n.toUpperCase() }), ["OMAR", "MEI"], "one name, one photo");
  // the page: the photos of THAT picture's place (found by the picture tapped), each with a face, cast as the member cast them
  const cast = between(ui, "  const zoomCast: Array<{ name: string; face: string }> = (() => {", "\n  })();");
  assert.ok(cast.includes('const li = boardSeedList.findIndex((b) => b?.show === "seed" && b.full === zoomImg);'));
  // (repair of round 9, review-customer: the people the ENGINE drew there, left to right — SeedPlace.who; only a board from
  //  before it falls back to guessing from the lines)
  assert.ok(cast.includes("const place = seedsShown?.places[sheetKeys[loc.firstIdx] || \"\"];") && cast.includes("const solo = !!place?.solo;"));
  assert.ok(cast.includes("const drawnWho = (place?.who || []).map(displayName);"));
  assert.ok(cast.includes("return (drawnWho.length ? drawnWho : placePeople(loc, { solo, speakers: speakerNames, shown: displayName })).map((name) => ({ name, face: faceOf(name) || \"\" })).filter((c) => !!c.face);"));
  // RUN: the engine's own — a speaking figure never takes JAMAL's photo; a silent one-person place still gets its one
  const who2 = stateOf({ drawn: [K1, K2], checks: { [K1]: { kept: "passed", who: ["OMAR", "MEI"] } } });
  assert.deepEqual(who2.places[K1].who, ["OMAR", "MEI"]);
  assert.equal(who2.places[K2].who, undefined, "no verdict (a board from before): guessed from the lines, as before");
  // the big view: the picture and its close as they were, the photos between them — a tap on them leaves it open
  const box = between(ui, "{seedsOn && zoomImg && typeof document !== \"undefined\" && createPortal(", "document.body,");
  assert.ok(box.includes('<div className="mm-lightbox" onClick={() => setZoomImg(null)} role="dialog" aria-label={t("Scene preview")}>\n              <img src={zoomImg} alt="" onClick={(e) => e.stopPropagation()} />'));
  assert.ok(box.includes('<div className="fs-zoomcast" role="group" aria-label={t("The cast\'s own photos")} onClick={(e) => e.stopPropagation()}>'));
  assert.ok(box.includes('<figure key={c.name}><span><img src={c.face} alt="" draggable={false} /></span><figcaption dir="auto">{c.name}</figcaption></figure>'));
  assert.ok(box.indexOf("fs-zoomcast") > box.indexOf("<img src={zoomImg}") && box.indexOf("fs-zoomcast") < box.indexOf('className="mm-lightbox-x"'));
  assert.ok(box.includes("{zoomCast.length > 0 && ("), "no photos: the big view it was");
  // the told story's own big view is untouched
  assert.equal(count(ui, "fs-zoomcast"), 1);
  // the look: the picture gives up the room; each photo cut to the head; a phone and a desktop size
  assert.ok(css.includes(".mm-lightbox:has(> .fs-zoomcast){flex-direction:column;gap:14px;}"));
  assert.ok(css.includes(".mm-lightbox:has(> .fs-zoomcast) > img{max-height:calc(100% - 168px);}"));
  assert.ok(css.includes(".mm-lightbox .fs-zoomcast img{display:block;width:100%;height:100%;max-width:none;max-height:none;border-radius:0;box-shadow:none;object-fit:cover;object-position:50% 0;transform:scale(1.25);transform-origin:50% 15%;}"));
  assert.ok(css.includes("@media(max-width:480px){.fs-zoomcast span{width:104px;height:104px;}"));
  assert.ok(css.includes(".fs-zoomcast figcaption{max-width:120px;color:#FFFDF7;"));
  // (the rule the big view had for its one picture still holds for it; the photos have their own)
  assert.ok(css.includes(".mm-lightbox img{max-width:100%;max-height:100%;border-radius:12px;box-shadow:0 20px 60px -10px rgba(0,0,0,.7);}"));
});

test("THE LOOK: 44px to the finger, just above the slate strip, the picture still zooms, it reads on any picture", () => {
  assert.ok(FILM_KIT_CSS.includes(".fk-them{position:absolute;z-index:1;inset-inline-start:8px;bottom:30px;max-width:calc(100% - 16px);"), "the strip covers the picture's last 24px; the tools hold the top");
  assert.ok(FILM_KIT_CSS.includes("gap:6px;pointer-events:none;}") && FILM_KIT_CSS.includes(".fk-again{pointer-events:auto;position:relative;min-height:34px;"), "only the button takes the finger: a tap anywhere else on the picture shows it big");
  assert.ok(FILM_KIT_CSS.includes(".fk-again::after{content:\"\";position:absolute;left:0;right:0;top:50%;min-height:44px;height:100%;transform:translateY(-50%);}"), "44px");
  assert.ok(FILM_KIT_CSS.includes("flex-wrap:wrap;"), "a tall film's narrow panel: it wraps, never spills");
  // (repair of round 9: no badge bar across the faces any more — the control itself is lit; armed, it is the remove tool's red)
  assert.ok(!FILM_KIT_CSS.includes(".fk-doubt"));
  assert.ok(FILM_KIT_CSS.includes(".fk-them .fk-again.is-arm{background:#C0392B;color:#FFFFFF;}"));
  // hover only where there is a pointer that hovers; less motion: the kit's own rule stops every transition
  const hover = between(FILM_KIT_CSS, "@media(hover:hover){", "\n}\n");
  assert.ok(hover.includes(".fk-again:hover:not(:disabled){background:#14201A;}") && hover.includes(".fk-them.is-doubt .fk-again:hover:not(:disabled){background:#F0D592;}"));
  assert.ok(FILM_KIT_CSS.includes(".fk *,.fk *::before,.fk *::after{animation:none!important;transition:none!important;}"));
  // contrast: the words on what they sit on
  const lum = (hex: string) => { const c = hex.match(/\w\w/g)!.map((h) => parseInt(h, 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  // (the dark glass over the brightest picture there is: 78% of #14201A over white)
  assert.ok(FILM_KIT_CSS.includes("background:rgba(20,32,26,.78);color:#FFFDF7;"));
  const glass = [0x14, 0x20, 0x1a].map((v) => Math.round(v * 0.78 + 255 * 0.22).toString(16).padStart(2, "0")).join("");
  assert.ok(ratio("FFFDF7", glass) >= 4.5, `words ${ratio("FFFDF7", glass)}`);
  assert.ok(ratio("E7C879", glass) >= 4.5, `the count ${ratio("E7C879", glass)}`);
  assert.ok(ratio("14201A", "E7C879") >= 4.5 && ratio("5C430C", "E7C879") >= 4.5, "lit");
  assert.ok(ratio("7A5A12", "FFF7E3") >= 4.5, "the line above Generate");
  assert.ok(ratio("FFFFFF", "C0392B") >= 4.5 && ratio("FFFFFF", "A93226") >= 4.5, "armed");
});

test("every new word is in all five languages, exactly once each — and said where it is shown", () => {
  const board1 = ["Not them? Redraw", "Not them? Redraw scene {n}", "1 left", "{n} left", "Might not look like {names}", "Drawn fresh when you press Generate", "Might not be them? Redraw", "Not them? Draw it at Generate", "Tap again — drawn fresh at Generate"];
  const page1 = ["{a} and {b}", "Scene {n} may not look like {names} — Redraw first?", "The cast's own photos"];
  for (const k of [...board1, ...page1]) assert.equal(count(dict, `\n  ${JSON.stringify(k)}:`), 5, k);
  for (const k of board1) assert.ok(boardSrc.includes(`t(${JSON.stringify(k)}`), `the board says ${k}`);
  for (const k of page1.slice(1)) assert.ok(ui.includes(`t(${JSON.stringify(k)}`), `the page says ${k}`);
  assert.ok(boardSrc.includes('t("{a} and {b}", {'), "the names are joined in the member's language");
  // each language keeps every placeholder
  const langs = ["es", "fr", "de", "zh", "ur"];
  const blocks = langs.map((l, i) => between(dict, `const ${l}: Record<string, string> = {`, i < langs.length - 1 ? `const ${langs[i + 1]}: Record<string, string> = {` : "export const UI_DICT"));
  for (const [i, b] of blocks.entries()) {
    for (const k of [...board1, ...page1]) {
      const m = new RegExp(`\\n  ${JSON.stringify(k).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}: ("(?:[^"\\\\]|\\\\.)*"),`).exec(b);
      assert.ok(m, `${langs[i]}: ${k}`);
      const v = JSON.parse(m![1]) as string;
      for (const ph of k.match(/\{\w+\}/g) || []) assert.ok(v.includes(ph), `${langs[i]}: ${k} keeps ${ph}`);
      assert.notEqual(v, k, `${langs[i]}: ${k} is translated`);
    }
  }
});
