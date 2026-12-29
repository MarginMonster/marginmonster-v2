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
  assert.ok(s.includes("ringD = even(97 * s), ringT = Math.max(2, r(2 * w / 1080)), sq = even(34 * s);"), "apple: 129 → 97, 46 → 34, a thin ring");
  assert.ok(s.includes("const ringW = even(100 * s), stopD = even(36 * s);") && !s.includes("redD"), "android: a thin ring round a small red square — the solid red disc is gone");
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
  assert.ok(src("../app/lib/take.ts").includes("AIMED AT whoever is ahead, lighting them head to foot from the first frame — a tall SOFT pool, never a hard disc; only the corners go black"));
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
  // the cat: 44px at right:6px on a phone (web.tsx) — he ends at 50px, the bar stops at 84px, well short of him
  assert.ok(src("../app/routes/web.tsx").includes(".mm-fab{bottom:calc(92px + env(safe-area-inset-bottom,0px));right:6px;width:44px;height:44px}"));
  assert.ok(src("../app/routes/web.found-footage.tsx").includes("@media(max-width:760px){.ff-recbar{right:84px}}"));
});

test("THE RECORDING SCREEN READS REAL (the owner 2026-12-13: \"I don't really like the red circle button\" / \"Make it realistic\")", () => {
  const s = src("../app/lib/camera-dress.ts");
  // the stop control on both: a thin white ring and a small, softer red rounded square — the same red everywhere
  assert.ok(s.includes("STOP: [number, number, number] = [229, 72, 77]"));
  assert.ok(s.includes("[one(ring(ringW, ringT, [255, 255, 255])), r((w - ringW) / 2), r(shY - ringW / 2)],") && s.includes("[one(pill(stopD, stopD, r(stopD * 0.22), STOP, 232))"));
  assert.ok(s.includes("[one(ring(ringD, ringT, [255, 255, 255])), r((w - ringD) / 2), shY - ringD / 2],") && s.includes("[one(pill(sq, sq, r(sq * 0.22), STOP, 232))"));
  // chips over the picture are dark glass, never flat grey discs; no code font; the timer never jiggles
  assert.ok(s.includes("GLASS: [number, number, number] = [18, 18, 20]") && !/disc\(btnD, \[44, 44, 46\]/.test(s));
  assert.ok(s.includes("wd.fixed ? `${r(X - wd.fixed * wd.size * s * 0.24)}`"));
  // the apple last shot is a rounded square; android keeps its circle
  assert.ok(s.includes("a='${droid ? `255*clip(${TH}-hypot("));
  // the band under the picture stays under 14% of the frame, both families
  for (const phone of [undefined, "android"]) {
    const d = dressFilter({ look: "phone", w: 1080, h: 1920, font: FONT, ...(phone ? { phone } : {}) } as never);
    const pad = /crop=1080:(\d+):0:\d+,pad=1080:1920:0:(\d+):black/.exec(d.filter)!;
    assert.ok((1920 - Number(pad[1]) - Number(pad[2])) / 1920 < 0.14, `${phone || "apple"}`);
  }
  // the hub's own viewfinder draws the same control
  assert.ok(src("../app/routes/web.found-footage.tsx").includes('.ff-vf-stop::after{content:"";position:absolute;inset:32%;border-radius:22%;background:rgba(229,72,77,.92);}'));
});
