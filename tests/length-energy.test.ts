/* THE LENGTH SLIDER'S ENERGY (app/lib/length-energy.ts, drawn by app/components/film/LengthSlider.tsx).
 *
 * The owner, 2026-11-30: the slider "needs to be uniquely colored and 'energy' feeling the farther it goes".
 * Held here: every stop has its OWN colour off one ramp, whatever the number of stops; the first is the brand
 * green; words set in a stop's colour can always be read; the motion is CSS only and all of it stops for a
 * member who asked for less motion; and the slider is still the same control with the same props. */

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import * as flowLib from "../app/lib/film-flow.ts";
import * as energyLib from "../app/lib/length-energy.ts";
import { LENGTH_RAMP, LENGTH_ENERGY_CSS, LENGTH_CREAM, LENGTH_DARK, rampAt, lengthRamp, lengthEnergy, contrast } from "../app/lib/length-energy.ts";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (...p: string[]) => fs.readFileSync(path.join(root, ...p), "utf8").replace(/\r\n/g, "\n");
const count = (hay: string, needle: string) => hay.split(needle).length - 1;

test("one ramp, a colour of its own for every stop: strips of 3, 5 and 8 stops (and the film's 23)", () => {
  for (const n of [3, 5, 8, 23]) {
    const ramp = lengthRamp(n);
    assert.equal(ramp.length, n);
    assert.equal(new Set(ramp).size, n, `${n} stops, ${n} colours: ${ramp.join(" ")}`);
    for (const c of ramp) assert.match(c, /^#[0-9A-F]{6}$/);
    // the first stop is the brand green, the last the top of the ramp — however many there are between
    assert.equal(ramp[0], "#0C7A46");
    assert.equal(ramp[n - 1], LENGTH_RAMP[LENGTH_RAMP.length - 1][1]);
    // the component's own reading of a stop is the same colour
    ramp.forEach((c, i) => assert.equal(lengthEnergy(i, n).color, c));
  }
  // derived, not written per stop: a place between two of the ramp's colours is between them
  assert.equal(LENGTH_RAMP[0][1], "#0C7A46");
  assert.equal(rampAt(0), "#0C7A46");
  assert.equal(rampAt(0.5), "#F0B41C");
  assert.notEqual(rampAt(0.1), rampAt(0.11));
  assert.equal(rampAt(-3), rampAt(0));
  assert.equal(rampAt(9), rampAt(1));
  // a strip with one stop (or none) is calm green and still
  assert.deepEqual(lengthRamp(1), ["#0C7A46"]);
  assert.deepEqual(lengthRamp(0), ["#0C7A46"]);
  const one = lengthEnergy(0, 1);
  assert.ok(one.color === "#0C7A46" && one.energy === 0 && !one.hot && !one.max);
});

test("it rises: green, then lime, gold, orange, and an electric magenta into violet at the top", () => {
  const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const five = lengthRamp(5).map(rgb);
  assert.ok(five[0][1] > five[0][0] && five[0][1] > five[0][2], "green first");
  assert.ok(five[1][1] > five[1][0] && five[1][1] > five[1][2] && five[1][1] > five[0][1], "a brighter green next");
  assert.ok(five[2][0] > 200 && five[2][1] > 150 && five[2][2] < 80, "gold in the middle");
  assert.ok(five[4][2] > five[4][1] && five[4][0] > five[4][1], "violet at the end");
  assert.ok(rgb(rampAt(0.72))[0] === 255 && rgb(rampAt(0.72))[2] < 60, "hot orange on the way");
  assert.ok(rgb(rampAt(0.88))[0] > 220 && rgb(rampAt(0.88))[2] > 130 && rgb(rampAt(0.88))[1] < 60, "magenta before the violet");
});

test("energy grows with distance: 0 at the first stop, 1 at the last; a sheen from the upper third; the last stop alone is 'max'", () => {
  for (const n of [3, 5, 8, 23]) {
    const all = Array.from({ length: n }, (_, i) => lengthEnergy(i, n));
    assert.equal(all[0].energy, 0);
    assert.equal(all[n - 1].energy, 1);
    for (let i = 1; i < n; i++) assert.ok(all[i].energy > all[i - 1].energy);
    assert.ok(!all[0].hot && !all[0].max);
    assert.ok(all[n - 1].hot && all[n - 1].max);
    assert.deepEqual(all.filter((e) => e.max).length, 1);
    for (const e of all) assert.equal(e.hot, e.energy >= 2 / 3);
  }
  assert.deepEqual(Array.from({ length: 5 }, (_, i) => lengthEnergy(i, 5).hot), [false, false, false, true, true]);
});

test("words in a stop's colour can always be read: 4.5:1 on the cream card and its wash, and on the dark", () => {
  assert.ok(Math.abs(contrast("#000000", "#FFFFFF") - 21) < 0.01);
  assert.ok(contrast("#F0B41C", LENGTH_CREAM) < 3, "the gold itself could not be read on cream: that is why words get their own");
  for (const n of [3, 5, 8, 23]) {
    for (let i = 0; i < n; i++) {
      const e = lengthEnergy(i, n);
      for (const bg of ["#FFFFFF", LENGTH_CREAM, e.wash]) assert.ok(contrast(e.text, bg) >= 4.5, `${n}/${i}: ${e.text} on ${bg} is ${contrast(e.text, bg).toFixed(2)}`);
      for (const bg of [LENGTH_DARK, "#14201A"]) assert.ok(contrast(e.lite, bg) >= 4.5, `${n}/${i}: ${e.lite} on ${bg} is ${contrast(e.lite, bg).toFixed(2)}`);
    }
  }
  // the brand green already reads on cream: at the first stop the words ARE the brand green
  assert.equal(lengthEnergy(0, 5).text, "#0C7A46");
});

test("the look is CSS only — and all of its motion stops under prefers-reduced-motion", () => {
  const css = LENGTH_ENERGY_CSS;
  assert.ok(!css.includes("\\"), "no backslash to lose");
  // the ramp is laid along the strip from the same colours the stops are read from
  for (const [, c] of LENGTH_RAMP) assert.ok(css.includes(`${c} calc(22px + (100% - 44px) * `), c);
  assert.ok(css.includes("linear-gradient(90deg,#0C7A46,var(--len-c))"), "…with a plain first-to-current gradient under it for a browser without container units");
  // the thumb, the fill's glow and the words take the stop's colour by custom properties set from the stop
  for (const v of ["var(--len-c)", "var(--len-t)", "var(--len-w)", "var(--len-e)"]) assert.ok(css.includes(v), v);
  assert.ok(css.includes(".fk-len .fk-len-time{color:var(--len-t);"), "the big figure is set in the readable colour, never the raw one");
  assert.ok(css.includes(".fk-len .fk-len-count{background:var(--len-w);border-color:var(--len-c);color:var(--len-t);}"));
  assert.ok(!/color:var\(--len-c\)/.test(css.replace(/border-color:var\(--len-c\)/g, "")), "no word is ever set in the raw ramp colour");
  // glow grows per stop
  assert.equal(count(css, "* var(--len-e))"), 5);
  // every animation it starts is one it defines; a sheen only when hot, a pulse only at the last stop
  const started = [...css.matchAll(/animation:(fk-len-[a-z]+) /g)].map((m) => m[1]);
  assert.deepEqual([...new Set(started)].sort(), ["fk-len-pop", "fk-len-pulse", "fk-len-sheen", "fk-len-twinkle"]);
  for (const name of started) assert.ok(css.includes(`@keyframes ${name}{`), name);
  assert.ok(css.includes(".fk-len.is-hot .fk-len-lit::after{") && css.includes(".fk-len.is-max .fk-len-knob::after{animation:fk-len-pulse "));
  // the pop is short and moves nothing but a transform
  assert.ok(css.includes("animation:fk-len-pop .18s ease-out 1;"));
  for (const kf of css.split("@keyframes ").slice(1)) {
    const body = kf.slice(0, kf.indexOf("}}") + 2);
    for (const m of body.matchAll(/([a-z-]+):/g)) assert.ok(["transform", "opacity"].includes(m[1]), `${m[1]} in ${body}`);
  }
  // LESS MOTION: one block, after everything else, that stops every animation the sheet starts
  const at = css.indexOf("@media (prefers-reduced-motion:reduce){");
  assert.ok(at > 0 && at > css.lastIndexOf("@keyframes"));
  const calm = css.slice(at);
  assert.ok(calm.includes("animation:none !important;transition:none !important;"));
  for (const sel of [".fk-len .fk-len-time", ".fk-len .fk-len-knob", ".fk-len .fk-len-knob::after", ".fk-len .fk-len-lit::before", ".fk-len .fk-len-lit::after"]) assert.ok(calm.includes(sel), sel);
  // every rule is the slider's own
  for (const line of css.split("\n")) { if (/^\.[a-z]/.test(line)) assert.ok(line.startsWith(".fk-len"), line); }
  // a greyed slider is still
  assert.ok(css.includes(".fk-len.is-off .fk-len-lit::before,.fk-len.is-off .fk-len-lit::after,.fk-len.is-off .fk-len-knob::after{animation:none;opacity:0;}"));
});

/* ---- the component: the same control, the same props, now carrying its stop's colour ---- */

const requireCjs = createRequire(import.meta.url);
function loadSlider(): { LengthSlider: unknown } {
  const ts = requireCjs("typescript");
  const js: string = ts.transpileModule(read("app", "components", "film", "LengthSlider.tsx"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  const mods: Record<string, unknown> = { "../../lib/film-flow": flowLib, "../../lib/length-energy": energyLib };
  const mod = { exports: {} as Record<string, unknown> };
  new Function("module", "exports", "require", js)(mod, mod.exports, (id: string) => (id in mods ? mods[id] : requireCjs(id)));
  return mod.exports as { LengthSlider: unknown };
}
const React = requireCjs("react") as { createElement: (type: unknown, props: unknown) => unknown };
const { renderToStaticMarkup } = requireCjs("react-dom/server") as { renderToStaticMarkup: (el: unknown) => string };
const say = (s: string, p?: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(p?.[k] ?? `{${k}}`));
const draw = (value: number, over: Record<string, unknown> = {}) => renderToStaticMarkup(React.createElement(loadSlider().LengthSlider, {
  stops: [2, 4, 6, 8, 10], value, onChange: () => {}, secondsOf: (n: number) => n * 30, tokensOf: (n: number) => n * 25,
  minutesOf: (n: number) => [n * 2, n * 3] as [number, number], unit: "shots", free: false, t: say, ...over,
}));

test("the slider's props are what they were, and it is still one real range control", () => {
  const src = read("app", "components", "film", "LengthSlider.tsx");
  const props = src.slice(src.indexOf("export type LengthSliderProps = {"), src.indexOf("};", src.indexOf("export type LengthSliderProps = {")));
  assert.deepEqual([...props.matchAll(/^  (\w+\??): (.+);$/gm)].map((m) => `${m[1]}: ${m[2]}`), [
    "stops: number[]", "value: number", "onChange: (shots: number) => void", "secondsOf: (shots: number) => number", "tokensOf: (shots: number) => number",
    "minutesOf: (shots: number) => [number, number]", "unit: \"shots\" | \"scenes\" | \"seconds\"", "free: boolean", "disabled?: boolean", "foot?: ReactNode", "t: T",
  ]);
  assert.ok(src.includes("export function LengthSlider({ stops, value, onChange, secondsOf, tokensOf, minutesOf, unit, free, disabled, foot, t }: LengthSliderProps) {"));
  // no script drives the look: no effect, no timer, no frame loop, no canvas
  for (const banned of ["useEffect", "useState", "useRef", "requestAnimationFrame", "setInterval", "setTimeout", "<canvas"]) assert.ok(!src.includes(banned), banned);
  const html = draw(6);
  assert.equal(count(html, "<input"), 1);
  const input = /<input[^>]*>/.exec(html)![0];
  for (const attr of ['type="range"', 'min="0"', 'max="4"', 'step="1"', 'value="2"', 'aria-label="How long?"', 'aria-valuetext="3:00 · 6 shots · ≈ 150 tokens"']) assert.ok(input.includes(attr), attr);
  // the look rides in with it, once, after the control and its figures
  assert.equal(count(html, "<style>"), 1);
  assert.ok(html.indexOf("<style>") > html.indexOf("fk-len-est") && html.includes("@keyframes fk-len-pop{"));
});

test("each stop draws in its own colour; the upper third is 'hot', the last stop 'max'; labels passed take their colour", () => {
  const stops = [2, 4, 6, 8, 10];
  const seen = new Set<string>();
  stops.forEach((v, i) => {
    const html = draw(v);
    const e = lengthEnergy(i, stops.length);
    assert.ok(html.includes(`--len-c:${e.color};--len-t:${e.text};--len-w:${e.wash};--len-e:${Number(e.energy.toFixed(3))}`), `${i}: ${html.slice(0, 260)}`);
    const cls = /<div class="([^"]+)"/.exec(html)![1];
    assert.equal(cls, `fk fk-len${e.hot ? " is-hot" : ""}${e.max ? " is-max" : ""}`);
    seen.add(e.color);
  });
  assert.equal(seen.size, 5);
  assert.ok(draw(2).includes('class="fk fk-len"') && draw(8).includes('class="fk fk-len is-hot"') && draw(10).includes('class="fk fk-len is-hot is-max"'));
  assert.ok(draw(10, { disabled: true }).includes('class="fk fk-len is-off is-hot is-max"'));
  // the thumb's drawing is its own element, new at each stop (that is what replays the pop)
  assert.ok(draw(6).includes('<span class="fk-len-thumb" aria-hidden="true"><b class="fk-len-knob"><i></i></b></span>'));
  const src = read("app", "components", "film", "LengthSlider.tsx");
  assert.ok(src.includes('<b key={at} className="fk-len-knob"><i /></b>') && src.includes('<output key={at} className="fk-len-time fk-num" htmlFor={id}>'));
  // the labels: stops are 1:00 2:00 3:00 4:00 5:00, so at 3:00 the 1:00, 2:00 and 3:00 marks are lit, each in the colour of its own place
  const lit = [...draw(6).matchAll(/<span class="fk-num is-on" style="--len-k:(#[0-9A-F]{6});--at:([\d.]+)">([\d:]+)</g)].map((m) => [m[3], m[1]]);
  assert.deepEqual(lit, [["1:00", rampAt(0)], ["2:00", rampAt(0.25)], ["3:00", rampAt(0.5)]]);
  assert.equal(count(draw(6), 'class="fk-num" style="--at:'), 1, "5:00 is ahead: quiet (4:00 has no label)");
  assert.equal(count(draw(2), "is-on\""), 1);
});
