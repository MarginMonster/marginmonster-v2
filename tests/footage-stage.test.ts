/* THROUGH THE VIEWFINDER (2026-12-12): the More-horror cameras open on the camera's own live screen with WHO'S IN IT
 * standing in it (app/components/film/FootageStage.tsx), the idea box with a few ready scenes under it, and the
 * camera's REC button; everything else folds into one Settings row.
 *
 * The owner: "Make Tiny interactive landers with the 3D cast selection for the more cards. Monster should be
 * selectable." — "The tiny landers need to be simple and lively. With the rotating cast selection. Like the main
 * lander to keep the same flow - concept."
 *
 * Held here: one switch reverts it; each More-horror camera has a stage and a backdrop on disk; the stage turns with
 * the hall's own Turntable; each thing once (no "Who's in it" row where the stage is); the form still carries
 * everything it carried; nothing moves under reduced motion; every new word is in five languages. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { POV_BACKDROP, STAGE_BACKDROP, STAGE_LOOKS, stageBackdrop, stageLookOf } from "../app/lib/footage-stage.ts";
import { POV_PLACES } from "../app/lib/horror-pov.ts";
import { UI_DICT } from "../app/lib/ui-i18n-dict.ts";

const page = readFileSync(new URL("../app/routes/web.found-footage.tsx", import.meta.url), "utf8");
const stage = readFileSync(new URL("../app/components/film/FootageStage.tsx", import.meta.url), "utf8");
const FS_CSS = stage.slice(stage.indexOf("export const FS_CSS"));
const server = readFileSync(new URL("../app/lib/footage-cast.server.ts", import.meta.url), "utf8");

test("one switch: FF_LANDER = true turns it on; false is the page as it was", () => {
  assert.match(page, /export const FF_LANDER = true;/);
  assert.match(page, /const stageLook = FF_LANDER && !next \? stageLookOf\(pick\.camera, doorOn\) : null;/);
  // the old page is still all there behind it
  assert.match(page, /\{!lander && <header className="ff-hero">/);
  assert.match(page, /\{!next && !lander && <div role="radiogroup" aria-labelledby="ff-what">/);
});

test("the six More-horror cameras have a stage — the body cam and the bare camera do not", () => {
  assert.deepEqual([...STAGE_LOOKS], ["phone", "camcorder", "house", "doorbell", "vhs", "pov"]);
  assert.equal(stageLookOf("house", true), "doorbell");
  assert.equal(stageLookOf("house", false), "house");
  for (const c of ["phone", "camcorder", "vhs", "pov"]) assert.equal(stageLookOf(c, false), c);
  for (const c of ["bodycam", "plain", ""]) assert.equal(stageLookOf(c, false), null);
});

test("every backdrop is on disk; the POV changes its backdrop with its place", () => {
  const all = [...Object.values(STAGE_BACKDROP), ...Object.values(POV_BACKDROP)];
  for (const src of all) assert.ok(existsSync(new URL(`../public${src}`, import.meta.url)), src);
  for (const p of POV_PLACES) assert.equal(stageBackdrop("pov", p.key), POV_BACKDROP[p.key], p.key);
  assert.equal(stageBackdrop("pov", "nowhere"), POV_BACKDROP.house);
});

test("the figure turns as the hall's cast turns; no frames → it sways; nobody → the Add cast figure", () => {
  assert.match(stage, /import \{ Turntable \} from "\.\/HorrorHallV2";/);
  assert.match(stage, /face\?\.spin \? <Turntable key=\{face\.id\} spin=\{face\.spin\} name="" start=\{0\} wait=\{FACE_HOLD\} rest=\{FACE_HOLD\}[^>]*front=\{hot\} look="stage" \/>/);
  // it ARRIVES facing you (frame 0 is the front), and stops facing you each time round
  assert.match(stage, /export const FACE_HOLD = \d{4};/);
  // the figure is the star: three quarters of the picture, feet on the floor line
  assert.match(FS_CSS, /\.fs-who\{position:absolute;left:var\(--gx\);bottom:var\(--gy\);[^}]*height:76%/);
  assert.match(stage, /className="fs-bust"/);
  assert.match(FS_CSS, /\.fs-bust\{[^}]*animation:fs-sway/);
  assert.match(stage, /t\("Surprise me"\)/);
  assert.match(stage, /aria-controls="ff-who-sheet"/);
  // the roster carries each stock face's turnaround frames
  assert.match(server, /spin: group === "yours" \? spin \|\| null : stockSpin\(id\)/);
});

test("lively, once, and still under reduced motion", () => {
  assert.match(stage, /Motion detected/);
  // (a house film's own named cameras, when it has them — footage-options.ts)
  assert.match(stage, /\{cams \? cams\[live\]\.name : ping \? "CAM 2" : "CAM 1"\}/);
  assert.match(stage, /fs-track\$\{ping \? " is-jump" : ""\}/);
  assert.match(stage, /fs-dot\$\{rolling \? " is-solid" : ""\}/);
  for (const k of ["fs-flash", "fs-flip", "fs-jump", "fs-flick"]) assert.match(FS_CSS, new RegExp(`${k} [^;]*\\b1 both`), k);
  assert.match(FS_CSS, /@media \(prefers-reduced-motion:reduce\)\{\.fs \*,\.fs \*::before,\.fs \*::after\{animation:none!important/);
  assert.doesNotMatch(FS_CSS, /shimmer|sheen/);
  assert.match(page, /\.is-lander \.ff-go::after\{display:none\}/);
});

test("each thing once: the stage opens the same sheet; no Who's-in-it row where the stage is", () => {
  assert.match(page, /\{!lander && <CastPick roster=\{d\.castRoster\}/);
  assert.match(page, /<CastPick roster=\{d\.castRoster\} value=\{castId\} open=\{castOpen\} onOpen=\{setCastOpen\} onPick=\{\(id\) => \{ setCastId\(id\); setCastOpen\(false\); \}\} sheetOnly nobodyOk=\{pov\} jump=\{jump\} t=\{t\} \/>/);
  assert.match(page, /if \(sheetOnly && !open\) return null;/);
  // POV: place + meter live under the stage; its settings card is hidden there
  assert.match(page, /\.is-lander\.is-pov \.ff-step-set,\.is-lander\.is-pov #ff-p-set\{display:none\}/);
  // the settings are no fold any more — chip rows in the open (footage-options.test.ts); the old steps stay folded on the lander
  assert.match(page, /className=\{`ff-steps\$\{lander \? " is-folded" : ""\}`\} id="ff-steps"/);
});

test("the form still carries the cast — the stage only changes castId, the same state the row changed", () => {
  assert.match(page, /onPick=\{\(id\) => setCastId\(id\)\}/);
  assert.match(page, /name="cast"/);
});

test("the doorbell's own ready scenes, and every new word in five languages", () => {
  const words = ["Ready-made scenes", "Settings", "Roll it", "Type an idea or tap a scene", "What happens?", "Surprise me", "Who's in it", "Tap to change",
    "Late delivery", "Knock, nobody there", "She's back"];
  const doors = [...page.matchAll(/\{ key: "\w+", name: "([^"]+)", text: "([^"]+)" \}/g)];
  assert.equal(doors.length, 3);
  for (const [, name, text] of doors) words.push(name, text);
  for (const w of words) {
    for (const l of ["es", "fr", "de", "zh", "ur"] as const) assert.ok(UI_DICT[l]?.[w], `${w} → ${l}`);
  }
});

test("taps are at least 44px on the stage", () => {
  assert.match(FS_CSS, /\.fs-arrow\{width:44px;height:44px/);
  assert.match(FS_CSS, /\.fs-back\{[^}]*width:44px;height:44px/);
});

test("the hall's Turntable: the front pause is optional and off by default — the hall turns as before", () => {
  const hall = readFileSync(new URL("../app/components/film/HorrorHallV2.tsx", import.meta.url), "utf8");
  assert.match(hall, /export function Turntable\(\{ spin, name, start, wait = 0, rest = 0,/);
  assert.match(hall, /if \(rest > 0 && Math\.floor\(\(pos - start\) \/ n\) > lap\) \{ pos = start \+ \(lap \+ 1\) \* n; held = rest; \}/);
  assert.doesNotMatch(hall, /rest=\{/);
});

test("one step style: 1 Who's in it, 2 What happens?, 3 Roll it — the numbered circle and plain words", () => {
  assert.match(stage, /<h2 className="ff-lbl fs-lbl" id="fs-who-h"><span className="ff-n">1<\/span> \{t\("Who's in it"\)\}<\/h2>/);
  assert.match(page, /<span className="ff-n">2<\/span> <label htmlFor="ff-own-in">\{t\("What happens\?"\)\}/);
  assert.match(page, /<h2 className="ff-lbl ff-go-lbl"><span className="ff-n">3<\/span> \{t\("Roll it"\)\}<\/h2>/);
  assert.doesNotMatch(stage, /fs-step/);
});

test("the REC button: camera red when it can start; grey ring + one line saying what to do when it can't", () => {
  assert.match(page, /\.is-lander \.ff-go::before\{[^}]*#E8231A 0 19px/);
  assert.match(page, /\.is-lander \.ff-go:disabled\{filter:none;opacity:1;/);
  assert.match(page, /\.is-lander \.ff-go:disabled::before\{background:radial-gradient\(circle,#C8CDCA/);
  assert.match(page, /lander \? t\("Type an idea or tap a scene"\) : t\("Say what happens, in a few words\."\)/);
  // one short line: the long notes go, the time only once it can start
  assert.match(page, /\.is-lander \.ff-go-card \.ff-note\{display:none\}/);
  assert.match(page, /\.is-lander \.ff-go-card:has\(\.ff-go:disabled\) \.ff-eta\{display:none\}/);
  // the POV can always start: its place and its scare are an idea
  assert.match(page, /const ownReady = !!next \|\| !written \|\| !!povWalk \|\| own\.trim\(\)\.length >= 8;/);
});

test("ABOVE THE APP'S OWN NAV (2026-12-13): who / what / go fit a 390x812 phone between the app's header (~140) and its floating nav (top 719)", () => {
  // a shorter stage (POV shorter still), its tag tucked up
  assert.ok(FS_CSS.includes(".fs-screen{position:relative;height:clamp(176px,24vh,300px);"));
  assert.ok(FS_CSS.includes(".fs-pov .fs-screen{height:clamp(136px,17vh,300px)}"));
  // the idea box two lines tall on a stage, with a placeholder that fits them — in all five languages
  assert.ok(page.includes("rows={lander ? 2 : 3}"));
  assert.ok(page.includes(': lander ? t("A haunting, a prowler, a meteor… or tap a scene.")'));
  for (const l of ["es", "fr", "de", "zh", "ur"] as const) assert.ok(UI_DICT[l]?.["A haunting, a prowler, a meteor… or tap a scene."], l);
  // the ready scenes: one sideways row on every camera (never wrapping into a second)
  assert.ok(!page.includes(".ff-ready.ff-chips-row{flex-wrap:wrap"));
  assert.ok(page.includes(".ff-chips-row{flex-wrap:nowrap;overflow-x:auto;"));
  // a smaller REC ring, its words beside it (still well over 44 px to tap)
  assert.ok(page.includes(".is-lander .ff-go{display:flex;flex-direction:row;align-items:center;gap:12px;"));
  assert.ok(page.includes('.is-lander .ff-go::before{content:"";flex:none;width:58px;height:58px;'));
  // POV: the place row never widens the page; the meter's words and slider share one row
  assert.ok(page.includes(".ff-pov.fs-below{gap:6px;grid-template-columns:minmax(0,1fr)}"));
  assert.ok(page.includes(".fs-below .ff-meter{margin-top:0;grid-template-columns:auto 1fr;align-items:center;column-gap:10px}"));
});
