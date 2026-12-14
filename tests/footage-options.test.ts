/* THE OPTIONS, IN THE OPEN (2026-12-13 — the owner: "Make settings not behind a tab, need to be easily there and before
 * the generate button"; "Night vision picker is obvious … Time of day picker easy to understand"; the time-lapse
 * "doesn't belong unless prompted"; the phone Apple | Android, Upright | Horizontal, Phone display | Held in hand; the
 * camcorder Wide | Square, "no upright, no hand"; the house camera "time adjustable up to 1 minute", how many cams, each
 * named).
 *
 * Held here: no found-footage page has a Night-vision or a time-lapse control, in any word; Time of day sets night
 * vision on the fixed cameras (Night: on; Day, Evening: off) and the hour on the clock (14:10 / 19:40 / 02:14), the page
 * and the server alike; a time-lapse is the WRITER's — an outline that says so — never the page's; each camera offers
 * only its own rows (the camcorder never upright or in a hand; the phone never square); the lengths are real and
 * priced at 30% profit; the house film's parts; the dress for every option renders; every new word in five
 * languages. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import {
  TOD_CLOCK, camNameOf, houseCamsMax, houseCamsOf, houseParts, houseSecondsOf, optionRows, takeSecondsFor, todIr, todLight, todOf,
} from "../app/lib/footage-options.ts";
import { cleanFootageOutline, footageFilmJob, footageOptsOf, footageOutlineBrief, footageOutlineSchema, todTime } from "../app/lib/footage-film.ts";
import { dressFilter } from "../app/lib/camera-dress.ts";
import { footageCogs, footageTakeTokens, PROFIT_SHARE, TOKEN_VALUE_ANNUAL } from "../app/lib/plan-config.ts";
import { HOUSE_ROOMS } from "../app/lib/house-cam.ts";
import { STAGE_TOD_PLATE, HAND_TONE_PLATE, stagePlate } from "../app/lib/footage-stage.ts";
import { UI_DICT } from "../app/lib/ui-i18n-dict.ts";

const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const ROUTE = src("../app/routes/web.found-footage.tsx");
const STAGE = src("../app/components/film/FootageStage.tsx");
const IDEA = "A TEST evening in the kitchen: OMAR makes tea and the cupboard door behind him opens by itself.";
const outline = (camera: string, extra: Record<string, unknown> = {}, room = "kitchen") => JSON.stringify({
  v: 1, title: "TEST Kettle", camera, aspect: camera === "phone" ? "9:16" : "16:9", kind: "scare",
  place: "A small TEST kitchen.", thing: "", ...extra,
  moments: [{ when: "", line: "TEST: OMAR makes tea; at about 4 seconds the cupboard door behind him opens.", seconds: 10, ...(camera === "house" ? { room } : {}) }],
});
const fonts = { font: "C:/f.ttf", fontThin: "C:/t.ttf", fontMono: "C:/m.ttf" };

test("no Night-vision control and no time-lapse control on the found-footage page or its stage — not one word of either", () => {
  for (const [name, s] of [["route", ROUTE], ["stage", STAGE]] as const) {
    assert.ok(!/night[\s-]*vision/i.test(s), `${name}: "night vision"`);
    assert.ok(!/time[\s-]*lapse/i.test(s), `${name}: "time-lapse"`);
    assert.ok(!/<Switch\b/.test(s), `${name}: a switch`);
  }
  // nor a time box: only the date is picked — the Time of day sets the hour
  assert.ok(!/type="time"/.test(ROUTE));
  assert.ok(ROUTE.includes(`type="date"`));
});

test("Time of day: Night turns night vision ON for the house camera and its doorbell; Day and Evening turn it off; hand-held cameras never get it", () => {
  assert.equal(todIr("house", "night"), true);
  assert.equal(todIr("house", "day"), false);
  assert.equal(todIr("house", "evening"), false);
  for (const cam of ["phone", "camcorder", "vhs", "pov", "bodycam"] as const) for (const t of ["day", "evening", "night"] as const) assert.equal(todIr(cam, t), false, `${cam} ${t}`);
  for (const room of ["kitchen", "porch"]) {
    for (const [tod, ir] of [["night", true], ["day", false], ["evening", false]] as const) {
      const j = footageFilmJob({ scare: "own", own: IDEA, camera: "house", tod, ir: "1", outline: outline("house", {}, room) });
      assert.ok(j.ok, `${room} ${tod}`);
      if (j.ok) { assert.equal(j.payload.takeIr, ir, `${room} ${tod}`); assert.equal(j.payload.takeTod, tod); }
    }
  }
  // the writer is told the light (and what was said about night gives way)
  assert.ok(footageOutlineBrief(IDEA, "house", 1, undefined, null, false, undefined, null, { tod: "day" }).includes(todLight("day", "house")));
  assert.ok(todLight("night", "house").includes("infrared") && !todLight("night", "phone").includes("infrared"));
  // the dress: night vision is grey; off, colour
  const on = dressFilter({ look: "house", w: 1280, h: 720, ir: true, ...fonts }).filter, off = dressFilter({ look: "house", w: 1280, h: 720, ir: false, ...fonts }).filter;
  assert.ok(on.includes("hue=s=0") && !off.includes("hue=s=0"));
});

test("the clock agrees with the chip: Day 14:10, Evening 19:40, Night 02:14 — on the page and on the server", () => {
  assert.deepEqual([todTime("day"), todTime("evening"), todTime("night")], ["14:10", "19:40", "02:14"]);
  assert.equal(TOD_CLOCK.day, 14 * 3600 + 600);
  // the page shows the Time of day's hour, and posts no time of its own (so the server's is the same one)
  assert.ok(ROUTE.includes("FOOTAGE_ONE_TAKE ? todTime(tod)"));
  assert.ok(ROUTE.includes(`{!FOOTAGE_ONE_TAKE && <input type="hidden" name="time"`));
  assert.ok(src("../app/lib/footage-film.server.ts").includes("opts.time || (tod && FOOTAGE_ONE_TAKE && !night ? todTime(tod) : undefined)"));
  // the writer's answer: what THE IDEA's words named wins, and the chip follows it after Write
  assert.equal(cleanFootageOutline(outline("phone", { tod: "day" }))?.tod, "day");
  assert.equal(cleanFootageOutline(outline("phone", { tod: "noon" }))?.tod, undefined);
  assert.ok(ROUTE.includes("if (FOOTAGE_ONE_TAKE && r.outline.tod) setTod(r.outline.tod);"));
  assert.equal(todOf("EVENING"), "evening");
});

test("a time-lapse is the WRITER's: only an outline whose idea asked for hours to pass turns it on — never a page switch", () => {
  const b = footageOutlineBrief("TEST: it stares at them for several hours, time lapse", "house", 1);
  assert.ok(b.includes(`"lapse": true only when THE IDEA`) && b.includes(`"for several hours"`) && b.includes(`"time lapse"`));
  assert.ok(!footageOutlineBrief(IDEA, "phone", 1).includes(`"lapse"`), "a hand-held camera is never asked");
  const s = footageOutlineSchema(1, true).schema as { properties: Record<string, unknown> };
  assert.ok("lapse" in s.properties && "tod" in s.properties);
  const lapsed = footageFilmJob({ scare: "own", own: "TEST: it stares at them for several hours, time lapse", camera: "house", outline: outline("house", { lapse: true }) });
  const plain = footageFilmJob({ scare: "own", own: IDEA, camera: "house", lapse: "1", outline: outline("house") });
  assert.ok(lapsed.ok && plain.ok);
  if (lapsed.ok) assert.equal(lapsed.payload.takeLapse, true);
  if (plain.ok) assert.equal(plain.payload.takeLapse, false, "a posted switch is ignored");
  // only the house keeps it
  assert.equal(cleanFootageOutline(outline("phone", { lapse: true }))?.lapse, undefined);
});

test("each camera offers only its own rows: the camcorder never upright or in a hand, the phone never square", () => {
  assert.ok(!optionRows("camcorder").includes("orient") && !optionRows("camcorder").includes("view"));
  assert.ok(optionRows("camcorder").includes("shape") && optionRows("camcorder").includes("camLook"));
  assert.ok(!optionRows("phone").includes("shape"));
  assert.deepEqual(optionRows("phone").slice(0, 3), ["phoneKind", "orient", "view"]);
  // (WHERE, round 4: the doorbell's porches first; a hand-held camera's place before its light)
  assert.deepEqual(optionRows("house", true), ["porch", "tod", "date", "fear"]);
  for (const c of ["phone", "camcorder", "vhs"] as const) assert.ok(optionRows(c).indexOf("where") === optionRows(c).indexOf("tod") - 1, c);
  assert.ok(!optionRows("house").includes("where") && !optionRows("pov").includes("where") && !optionRows("house").includes("porch"));
  for (const c of ["phone", "camcorder", "house", "vhs", "pov", "bodycam", "bare"] as const) assert.ok(optionRows(c).includes("tod"), c);
  // the server, too: a camcorder asked upright films wide (a square is cut from it); a phone asked square stays a phone
  const cam = footageFilmJob({ scare: "own", own: IDEA, camera: "camcorder", aspect: "9:16", shape: "square", outline: outline("camcorder") });
  assert.ok(cam.ok);
  if (cam.ok) { assert.equal(cam.payload.takeAspect, "16:9"); assert.equal(cam.payload.takeShape, "square"); }
  const ph = footageFilmJob({ scare: "own", own: IDEA, camera: "phone", shape: "square", orient: "horizontal", outline: outline("phone") });
  assert.ok(ph.ok);
  if (ph.ok) { assert.equal(ph.payload.takeAspect, "16:9"); assert.equal(ph.payload.takeShape, undefined); }
  const up = footageFilmJob({ scare: "own", own: IDEA, camera: "phone", outline: outline("phone") });
  if (up.ok) assert.equal(up.payload.takeAspect, "9:16");
  // the dress never draws a hand on the camcorder
  assert.ok(!dressFilter({ look: "camcorder", w: 1280, h: 720, held: "C:/hand.png", ...fonts }).extra);
});

test("the lengths are real: 8/10/12 on the hand-held cameras; the house 10–60 s over 1–4 named cameras, each part 5–15 s", () => {
  for (const s of [8, 10, 12]) {
    const j = footageFilmJob({ scare: "own", own: IDEA, camera: "vhs", seconds: String(s), outline: outline("vhs") });
    assert.ok(j.ok);
    if (j.ok) assert.equal(cleanFootageOutline(j.payload.takeOutline)!.moments[0].seconds, s);
  }
  assert.equal(takeSecondsFor("phone", 30), 12);
  assert.equal(takeSecondsFor("bodycam", 8), 10, "a camera without the row keeps the rule's ten");
  assert.deepEqual([houseSecondsOf(0), houseSecondsOf(44), houseSecondsOf(600)], [10, 45, 60]);
  assert.deepEqual([houseCamsMax(10), houseCamsMax(20), houseCamsMax(60)], [2, 4, 4]);
  const cams = houseCamsOf(JSON.stringify([{ room: "living", name: "Front hall" }, { room: "kitchen", name: "" }, { room: "nursery", name: "Kid's room!!" }, { room: "x" }]), HOUSE_ROOMS, "living");
  assert.deepEqual(cams.map((c) => c.name), ["Front hall", "Kitchen", "Kids room"]);
  for (const [secs, n] of [[10, 1], [20, 2], [30, 3], [45, 3], [60, 4], [60, 1]] as const) {
    const parts = houseParts(secs, cams.concat(cams).slice(0, n));
    assert.equal(parts.reduce((a, p) => a + p.seconds, 0), secs, `${secs}/${n}`);
    assert.ok(parts.every((p) => p.seconds >= 5 && p.seconds <= 15), `${secs}/${n}: ${parts.map((p) => p.seconds)}`);
  }
  // a minute on three named cameras: the job's moments are the parts, in their rooms, named as typed
  const j = footageFilmJob({ scare: "own", own: IDEA, camera: "house", tod: "night", seconds: "60", cams: JSON.stringify([{ room: "living", name: "Front hall" }, { room: "kitchen", name: "Kitchen" }, { room: "nursery", name: "Nursery" }]), outline: outline("house") });
  assert.ok(j.ok);
  if (j.ok) {
    const o = cleanFootageOutline(j.payload.takeOutline)!;
    assert.equal(o.moments.reduce((a, m) => a + m.seconds, 0), 60);
    assert.deepEqual([...new Set(o.moments.map((m) => m.cam))], ["Front hall", "Kitchen", "Nursery"]);
    // (THE NAME IS THE ROOM, 2026-12-13: "Front hall" is a place of its own; "Kitchen" and "Nursery" are the house's own)
    assert.deepEqual([...new Set(o.moments.map((m) => m.room))], ["own-front-hall", "kitchen", "nursery"]);
    assert.equal(j.moments, o.moments.length);
  }
  assert.equal(camNameOf("  TEST:  Cam\\'%  "), "TEST Cam");
  assert.equal(camNameOf("x".repeat(40)).length, 18);
  // the doorbell stays one take of ten on the porch, whatever length is posted
  const door = footageOptsOf("house", { seconds: "60" }, true);
  assert.equal(door.seconds, 10);
  assert.equal(door.parts, undefined);
});

test("every length and every house film is priced at 30% profit, at the annual token", () => {
  for (const [s, parts] of [[8, 1], [10, 1], [12, 1], [10, 2], [20, 2], [30, 3], [45, 3], [60, 4]] as const) {
    const tok = footageTakeTokens(s, parts);
    assert.ok(tok * TOKEN_VALUE_ANNUAL * (1 - PROFIT_SHARE) >= footageCogs(s, parts) - 1e-9, `${s}/${parts}`);
    assert.equal(tok % 5, 0);
  }
  assert.deepEqual([footageTakeTokens(8), footageTakeTokens(10), footageTakeTokens(12), footageTakeTokens(60, 4)], [80, 95, 110, 525]);
  // the page shows what will be charged: the length's and the parts'
  assert.ok(ROUTE.includes("const tokNow = footageTakeTokens(lenSecs, lenParts, !house);"));
  assert.ok(ROUTE.includes("footageTakeTokens(seconds, parts, "));
});

test("the dress renders every option: Apple and Android differ, a sideways phone is turned, a square camcorder is cut, digital has no tape", () => {
  const apple = dressFilter({ look: "phone", w: 720, h: 1280, ...fonts }), droid = dressFilter({ look: "phone", w: 720, h: 1280, phone: "android", ...fonts });
  assert.notEqual(apple.chrome, droid.chrome);
  assert.ok(droid.filter.includes("More") && !apple.filter.includes("More") && apple.filter.includes("HD · 30"));
  const side = dressFilter({ look: "phone", w: 1280, h: 720, ...fonts });
  assert.ok(side.filter.startsWith("[0:v]transpose=clock,") && side.filter.includes("transpose=cclock,format=yuv420p[v]"));
  // (its words drawn upright: the screen is turned back for them)
  assert.ok(side.filter.includes("transpose=cclock,drawtext="));
  const sideHeld = dressFilter({ look: "phone", w: 1280, h: 720, held: "C:/hand.png", ...fonts });
  assert.ok(sideHeld.extra && sideHeld.filter.includes("[2:v]hflip,"), "held sideways: the other hand");
  const sq = dressFilter({ look: "camcorder", w: 1280, h: 720, square: true, ...fonts });
  assert.ok(sq.filter.startsWith("[0:v]crop=720:720:"));
  const dig = dressFilter({ look: "camcorder", w: 1280, h: 720, digital: true, ...fonts }), tape = dressFilter({ look: "camcorder", w: 1280, h: 720, ...fonts });
  assert.ok(!dig.filter.includes("SP  ") && tape.filter.includes("SP  ") && !dig.filter.includes("drawgrid") && tape.filter.includes("drawgrid"));
  // the hand: its edge softened, and the faint smear of a hand that never stops
  const held = dressFilter({ look: "phone", w: 720, h: 1280, held: "C:/hand.png", ...fonts }).filter;
  assert.ok(held.includes("alphaextract,gblur=") && held.includes("tmix=frames=2"));
});

test("the stage shows every chip at once: the time of day's own plates, the hand, the shapes — fetched ahead, nothing jumps", () => {
  for (const look of ["house", "doorbell"] as const) for (const tod of ["day", "evening"] as const) {
    const p = STAGE_TOD_PLATE[look]![tod];
    assert.ok(existsSync(new URL(`../public${p}`, import.meta.url)), p);
    assert.equal(stagePlate(look, tod), p);
  }
  assert.equal(stagePlate("house", "night"), "/landing/ff-stage-house.jpg");
  for (const p of Object.values(HAND_TONE_PLATE)) assert.ok(existsSync(new URL(`../public${p}`, import.meta.url)), p);
  assert.ok(STAGE.includes("new Image()") && STAGE.includes("STAGE_TOD_PLATE[look]"));
  for (const cls of ["fs-shape-tall", "fs-shape-square", "is-hand", "is-droid", "is-ir", "tod-day", "fs-cams", "fs-len", "fs-beat", "prefers-reduced-motion"]) assert.ok(STAGE.includes(cls), cls);
  // (the box never changes size: its height is fixed, only the frame inside it changes shape)
  assert.ok(STAGE.includes(".fs-frame{position:absolute;top:0;bottom:0;"));
  assert.ok(ROUTE.includes("opts={{ tod, phone: phoneKind, orient, view: handOn ? \"hand\" : \"screen\""));
  // the options sit between the box and REC, in the open; a slim REC bar when REC is below the fold
  assert.ok(ROUTE.includes(`<section className="ff-card ff-opts"`) && ROUTE.includes(".is-lander>.ff-opts{order:2}"));
  assert.ok(ROUTE.includes(`className="ff-recbar"`));
});

test("every new word is in all five languages", () => {
  const words = ["Time of day", "Day", "Evening", "Night", "Apple", "Android", "Orientation", "Upright", "Horizontal", "Show", "Phone display", "Held in hand", "Skin tone", "Shape", "Wide", "Square", "Camera look", "90s tape", "Digital", "Length", "{s} s", "Cameras", "Cameras: {n}", "Name of camera {n}", "Date on the camera", "Options", "Where", "How scary"];
  for (const lang of ["es", "fr", "de", "zh", "ur"] as const) for (const w of words) assert.ok(UI_DICT[lang]?.[w], `${lang}: ${w}`);
});
