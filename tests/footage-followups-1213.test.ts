/* THE FOLLOW-UPS (2026-12-13): the phone's shutter smaller and lower, the held phone's light wrap, the POV's tall light
 * and its place chip following the writer, the stage box taking the film's shape, and the REC bar clear of the cat. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dressFilter, HELD_WRAP } from "../app/lib/camera-dress.ts";
import { POV_OWN, cleanPov, povLines, povPlaceOf } from "../app/lib/horror-pov.ts";
import { POV_TALL_LIGHT, footageScenePrompt } from "../app/lib/footage-film.ts";
import { UI_DICT } from "../app/lib/ui-i18n-dict.ts";

const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const FONT = "C:/Windows/Fonts/arial.ttf";

test("the phone's shutter is a quarter smaller and sits IN the band under the picture (upright); sideways just inside the edge", () => {
  const s = src("../app/lib/camera-dress.ts");
  assert.ok(s.includes("ringD = even(129 * s)") && s.includes("sq = even(46 * s)"), "apple: 172 → 129, 62 → 46");
  assert.ok(s.includes("const ringW = even(134 * s), redD = even(96 * s), stopD = even(34 * s);"), "android: 178/128/46 → 134/96/34");
  assert.ok(s.includes("const shY = turned ? vfB - px(95) : ctlY"), "upright: the shutter is in the band");
  assert.ok(s.includes("const modeY = turned ? ctlY : vfB - px(62)"), "upright: the modes just above the band");
  for (const phone of [undefined, "android"]) for (const [w, h] of [[720, 1280], [1280, 720]]) {
    const d = dressFilter({ look: "phone", w, h, font: FONT, ...(phone ? { phone } : {}) } as never);
    assert.ok(d.chrome && d.filter.includes("[v]"), `${phone || "apple"} ${w}x${h} still builds`);
  }
});

test("the held phone: the room's light wraps its edges (a blurred ring of the place over the hand's edge)", () => {
  const d = dressFilter({ look: "phone", w: 1080, h: 1920, font: FONT, held: "C:/x/phone-hand-tan.png" } as never);
  assert.ok(d.filter.includes("[la][lab]blend=all_mode=difference") && d.filter.includes("[bgs][ring]alphamerge[wrap]"));
  assert.ok(d.filter.includes(`gblur=sigma=${HELD_WRAP.sigma.toFixed(2)}[lab]`));
  assert.ok(/\[comp\]\[wrap\]overlay=x='[^']+':y='[^']+':format=auto,noise=/.test(d.filter), "the wrap drifts with the hand");
});

test("the POV's first picture asks for a TALL pool of light in its upright frame; the take's direction says it too", () => {
  const o = { kind: "scare", camera: "pov", aspect: "9:16", place: "A TEST corridor.", thing: "", filmer: "" } as const;
  assert.ok(footageScenePrompt(o as never, { still: "A TEST corridor at night.", seen: false }).includes(POV_TALL_LIGHT));
  assert.ok(!footageScenePrompt({ ...o, camera: "phone" } as never, { still: "A TEST corridor at night.", seen: false }).includes(POV_TALL_LIGHT));
  assert.ok(src("../app/lib/take.ts").includes("AIMED AT whoever is ahead, lighting them head to foot from the first frame — a tall pool in this tall picture"));
});

test("the POV's place chip follows what the writer wrote — or none, when the place is the idea's own", () => {
  assert.equal(povPlaceOf("an old hospital ward at night, closed for years"), "hospital");
  assert.equal(povPlaceOf("the cellar of a farmhouse"), "basement");
  assert.equal(povPlaceOf("a multi-storey car park"), "garage");
  assert.equal(povPlaceOf("a narrow hallway of a family house"), "house");
  assert.equal(povPlaceOf("an abandoned motel by the highway"), POV_OWN);
  assert.deepEqual(cleanPov({ place: POV_OWN, scary: 4 }), { place: POV_OWN, scary: 4 });
  assert.ok(povLines({ place: POV_OWN, scary: 3 }).includes("THE PLACE: the one THE IDEA's own words name — every moment is in it."));
  const page = src("../app/routes/web.found-footage.tsx");
  assert.ok(page.includes('if (r.outline.camera === "pov" && r.outline.place) setPovAt(povPlaceOf(r.outline.place));'));
  for (const lang of ["es", "fr", "de", "zh", "ur"] as const) assert.ok(UI_DICT[lang]?.["Your idea's place"], lang);
});

test("the stage box takes the film's shape (tall for upright and the POV), and the REC bar stops short of the cat", () => {
  const st = src("../app/components/film/FootageStage.tsx");
  assert.ok(st.includes('look === "pov" ? "tall"') && st.includes(".fs-shape-tall .fs-screen{--fs-h:clamp(300px,52vh,440px);height:var(--fs-h)}"));
  assert.ok(st.includes("@media (prefers-reduced-motion:reduce){.fs-screen{transition:none}}"));
  // the cat: 56px at right:16px on a phone (web.tsx) — the bar ends 12px short of him
  assert.ok(src("../app/routes/web.tsx").includes(".mm-fab{bottom:calc(97px + env(safe-area-inset-bottom,0px));right:16px;width:56px;height:56px}"));
  assert.ok(src("../app/routes/web.found-footage.tsx").includes("@media(max-width:760px){.ff-recbar{right:84px}}"));
});
