/* FOUND FOOTAGE IS ONE TAKE (2026-12-13 — the owner: "I'm thinking around 8-10 second shorts, 1 video, no cuts. All of
 * the 'More in horror' and other side engines … should behave this way except for each special inside special", and
 * then: "All of the mini prompts need to be 8-12 seconds").
 *
 * Held here: the writer is asked for ONE shot; every way a found-footage job is queued is ONE moment of 8 to 12
 * seconds (an old saved reel, a one press, a house with its time-lapse asked for, any length posted); the server holds
 * the same rule again and never trims a take under eight seconds; the page offers no moments, no time-lapse and no
 * next night; its back link goes to the Horror house's "More horror" room; every new word is in five languages. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  FOOTAGE_LEAST_SECONDS, FOOTAGE_MOST_SECONDS, FOOTAGE_ONE_TAKE, FOOTAGE_ONE_TAKE_SECONDS, ONE_TAKE_SHOT, cleanFootageOutline,
  footageFilmJob, footageOutlineAsk, footageOutlineBrief, footageOutlineSchema, oneTakeSeconds, parseFootageOutline,
} from "../app/lib/footage-film.ts";

const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const CAMERAS = ["phone", "camcorder", "house", "doorbell", "vhs", "pov"] as const;
const IDEA = "A TEST birthday party on a camcorder: the kids clap round the cake, and a head leans out past the hallway door frame for a second.";
const reel = (camera: string, seconds: unknown, n = 1) => ({
  v: 1, title: "TEST Candles", camera, aspect: camera === "phone" ? "9:16" : "16:9", kind: "scare",
  place: "A small TEST kitchen at night, kids in paper hats round a cake.", thing: "",
  moments: Array.from({ length: n }, (_, i) => ({ when: "9:02 PM", line: `TEST moment ${i + 1}: the kids clap round the cake.`, seconds, ...(camera === "house" ? { room: "kitchen" } : {}) })),
});

test("the switch is on, and the length rule is 8 to 12 seconds, ten unless said", () => {
  assert.equal(FOOTAGE_ONE_TAKE, true);
  assert.deepEqual([FOOTAGE_LEAST_SECONDS, FOOTAGE_ONE_TAKE_SECONDS, FOOTAGE_MOST_SECONDS], [8, 10, 12]);
  for (const [v, want] of [[undefined, 10], [null, 10], ["", 10], ["x", 10], [NaN, 10], [0, 8], [3, 8], [7.4, 8], [8, 8], [9.6, 10], [12, 12], [15, 12], [60, 12], ["30", 12], [-4, 8]] as const) {
    assert.equal(oneTakeSeconds(v), want, String(v));
  }
});

test("the writer is asked for ONE unbroken shot: the place in it from the first frame, one thing at about a second, its end", () => {
  const b = footageOutlineBrief(IDEA, "camcorder", 1);
  assert.ok(b.includes("ONE unbroken shot of 10 seconds") && b.includes(ONE_TAKE_SHOT) && b.includes("[exactly 1:"));
  assert.ok(ONE_TAKE_SHOT.includes("FROM ITS FIRST FRAME") && ONE_TAKE_SHOT.includes("at about 4 seconds") && ONE_TAKE_SHOT.includes("arrives by moving"));
  assert.ok(ONE_TAKE_SHOT.includes("never a floating face") && ONE_TAKE_SHOT.includes("holds its framing") && ONE_TAKE_SHOT.includes("writing on it"));
  assert.ok(!b.includes("moments recorded"), "no moments");
  const s = footageOutlineSchema(1).schema as { properties: { moments: { minItems: number; maxItems: number } } };
  assert.deepEqual([s.properties.moments.minItems, s.properties.moments.maxItems], [1, 1]);
  // what it answers is ONE moment, at ten seconds, whatever seconds it wrote
  const o = parseFootageOutline({ title: "TEST", kind: "scare", place: "A TEST kitchen.", thing: "", filmer: "dad, a man in his forties", noticed: "", moments: [{ when: "9:02 PM", line: "TEST the kids clap; at about 4 seconds a head leans out.", seconds: 3 }] }, "camcorder", "16:9", 1);
  assert.equal(o?.moments.length, 1);
  assert.equal(o?.moments[0].seconds, 10);
  // the page's ask, on every camera, is one — whatever count is posted
  for (const camera of CAMERAS) {
    const a = footageOutlineAsk({ scare: "own", own: IDEA, camera, moments: "5" });
    assert.ok(!a.ok || a.count === 1, camera);
  }
});

test("NO request can queue a found-footage piece outside 8–12 seconds: an old saved reel, any seconds, every camera", () => {
  for (const camera of ["phone", "camcorder", "vhs", "pov", "house", "doorbell"]) {
    for (const seconds of [1, 3, 8, 10, 12, 15, 30, 60, "x", undefined]) {
      for (const n of [1, 2, 5]) {
        // (the doorbell: the house camera on the porch — its own reel, every moment on the porch, Day picked)
        const bell = camera === "doorbell";
        const r0 = reel(bell ? "house" : camera, seconds, n);
        const j = footageFilmJob({ scare: "own", own: IDEA, camera: bell ? "house" : camera, ...(bell ? { room: "porch", tod: "day", seconds: String(seconds) } : {}), outline: JSON.stringify(bell ? { ...r0, moments: r0.moments.map((m) => ({ ...m, room: "porch" })) } : r0) });
        assert.ok(j.ok, `${camera} ${seconds} ${n}`);
        if (!j.ok) continue;
        const o = cleanFootageOutline(j.payload.takeOutline)!;
        assert.equal(o.moments.length, 1, `${camera}: one moment`);
        assert.ok(o.moments[0].seconds >= 8 && o.moments[0].seconds <= 12, `${camera} ${seconds}: ${o.moments[0].seconds}`);
        assert.equal(j.moments, 1);
      }
    }
  }
});

test("a one press is the film's maker's one take too — and a house never queues a time-lapse in one take", () => {
  for (const camera of CAMERAS) {
    const j = footageFilmJob({ scare: "own", own: IDEA, camera, moments: "4", lapse: "1" });
    if (!j.ok) continue;
    assert.equal(j.moments, 1, camera);
    assert.equal(j.payload.takeMoments, 1, `${camera}: the queue's film branch`);
    if (j.payload.takeCamera === "house") assert.equal(j.payload.takeLapse, false, "no time-lapse");
  }
  const h = footageFilmJob({ scare: "own", own: IDEA, camera: "house", lapse: "1", outline: JSON.stringify(reel("house", 10)) });
  assert.ok(h.ok && h.payload.takeLapse === false);
  // the queue sends a press of one to the film's maker
  const q = src("../app/lib/job-queue.server.ts");
  assert.ok(q.includes("|| payload.takeMoments === 1;"));
});

test("the server holds the rule again: the one shot's seconds, no time-lapse, and a take is never trimmed under eight", () => {
  const srv = src("../app/lib/footage-film.server.ts");
  assert.ok(srv.includes('const film = FOOTAGE_ONE_TAKE && !night && (camera !== "house" || porchFilm(cast1)) && cast1.moments.length === 1 ? { ...cast1, moments: [{ ...cast1.moments[0], seconds: oneTakeSeconds(cast1.moments[0].seconds) }] }') /* (the doorbell too, 2026-12-13) */);
  // (a house film is up to a minute of locked-off parts — footage-options.ts; a time-lapse only when the WRITER says)
  assert.ok(srv.includes('FOOTAGE_ONE_TAKE && !night && camera === "house" ? { ...cast1, moments: withinMinute(cast1.moments) } : cast1;'));
  assert.ok(srv.includes("lapse: lapseOn && d.lapse,") && srv.includes("...(oneShot ? { least: FOOTAGE_LEAST_SECONDS } : {}),"));
  assert.ok(srv.includes('count: FOOTAGE_ONE_TAKE && !night ? (fOpts.parts && fOpts.parts.length > 1 ? fOpts.parts.length : 1) : momentCount(opts.moments ?? 3)'));
  const take = src("../app/lib/take.server.ts");
  assert.ok(take.includes('&& !(opts.least && seconds - early < opts.least)) {'), "the early cut is cut off only when eight seconds are left");
  // the house's own take is a part of five seconds at least (house-take.server.ts — a minute over four cameras), ten unless asked
  assert.ok(src("../app/lib/house-take.server.ts").includes("const seconds = houseTakeSeconds(o, HOUSE_TAKE_SECONDS);") && src("../app/lib/footage-options.ts").includes("Math.max(HOUSE_PART_MIN, Math.min(o.most ?? walk, walk,"));
});

test("the page: one box, one take, no moments, no time-lapse, no next night — and Back is the More horror room", () => {
  const ui = src("../app/routes/web.found-footage.tsx");
  // (the length is a chip in the open now — 2026-12-13, footage-options.ts)
  assert.ok(ui.includes('t("Roll it · {s} seconds", { s: lenSecs })'));
  assert.ok(ui.includes('t("What the camera sees, start to end")'));
  assert.ok(ui.includes('{!FOOTAGE_ONE_TAKE && <div className="ff-mo-bar">') && ui.includes('{!FOOTAGE_ONE_TAKE && <button type="button" className="ff-dicebtn"'));
  assert.ok(ui.includes("{!FOOTAGE_ONE_TAKE && <button type=\"button\" style={{ order: 3 }}"), "no cut step");
  assert.ok(!ui.includes('label={t("Time-lapse")}'), "no time-lapse switch");
  assert.ok(ui.includes("if (askedNext && !FOOTAGE_ONE_TAKE) {") && ui.includes('if (!id || FOOTAGE_ONE_TAKE) return null;'), "no next night");
  // BACK: where the camera was picked, never the Movie Maker's front
  assert.ok(ui.includes('export const FOOTAGE_BACK = "/web/film?room=horror#more-horror";'));
  const { MENU_HASH } = { MENU_HASH: src("../app/components/film/HorrorHallV2.tsx").match(/export const MENU_HASH = "([^"]+)"/)![1] };
  assert.ok(MENU_HASH === "#more-horror" && "/web/film?room=horror#more-horror".endsWith(MENU_HASH));
  assert.ok(ui.includes('back={{ href: FOOTAGE_BACK, label: t("More horror") }}') && ui.includes('<Link to={FOOTAGE_BACK} className="ff-back">'));
  assert.ok(!ui.includes('"/web/film"'), "no link to the Movie Maker's front");
  // a cold load of that address opens the room at rest (the hall reads its hash once it mounts)
  assert.ok(src("../app/components/film/HorrorHallV2.tsx").includes("window.location.hash === MENU_HASH) { byLink.current = true; onSlide(\"fade\"); }"));
});

test("the Archive offers no next night of found footage while it is one take", () => {
  assert.ok(src("../app/lib/film-series.ts").includes("if (kept && oneTake) continue;"));
});

test("every new word is in all five languages", () => {
  const dict = src("../app/lib/ui-i18n-dict.ts");
  for (const k of ["Roll it · {s} seconds", "What the camera sees, start to end", "Free: we write the scene and you check it — nothing is filmed until you roll it.", "Write what the camera sees first.", "One take · {s} s", "More horror", "{n} tokens · free for you"]) {
    assert.equal(dict.split(JSON.stringify(k) + ":").length - 1, 5, k);
  }
});

test("THE PRICE: 30% profit at the annual token — never under COGS ÷ 0.70, by the second, shown on the button, taken before the queue", async () => {
  const { footageTakeTokens, footageCogs, TOKEN_VALUE_ANNUAL, PROFIT_SHARE, FOOTAGE_COGS } = await import("../app/lib/plan-config.ts");
  assert.equal(TOKEN_VALUE_ANNUAL, 0.036);
  assert.equal(PROFIT_SHARE, 0.3);
  // the fal page's own rate, sound on, with a reroll one roll in three
  assert.ok(Math.abs(FOOTAGE_COGS.perSecond - 0.14 * (4 / 3)) < 1e-9);
  for (let s = FOOTAGE_LEAST_SECONDS; s <= 60; s++) {
    const tokens = footageTakeTokens(s);
    assert.ok(tokens * TOKEN_VALUE_ANNUAL >= footageCogs(s) / (1 - PROFIT_SHARE) - 1e-9, `${s} s: ${tokens} tokens under the floor`);
    assert.equal(tokens % 5, 0);
  }
  assert.deepEqual([8, 10, 12].map((s) => footageTakeTokens(s)), [80, 95, 110]);
  const ui = src("../app/routes/web.found-footage.tsx");
  assert.ok(ui.includes("takeTokens: footageTakeTokens(FOOTAGE_ONE_TAKE_SECONDS, 1, true),") && ui.includes('priced: filmPricedFrom(process.env.FILM_PRICED) && !isAdminEmail(account.email),'));
  assert.ok(ui.includes("const cost = filmPricedFrom(process.env.FILM_PRICED) && !isAdminEmail(account.email) ? footageTakeTokens(seconds, parts, job.payload.takeCamera !== \"house\") : 0;"));
  assert.ok(ui.includes("prePaid: true, chargedTokens: cost, chargedFromExtra: paid.fromExtra") && ui.includes("await refundTokens(shop.id, unbacked, unbackedFromExtra)"));
  // (what the chips add up to — the length, and a house film's parts)
  assert.ok(ui.includes('t("{n} tokens", { n: tokNow })'));
});

test("ADMIN-ONLY behind ONE switch: FOUND_FOOTAGE_OPEN=on opens the page, its action and the hub's cameras", async () => {
  const { footageOpenFrom } = await import("../app/lib/footage-mode.ts");
  assert.deepEqual([undefined, "", "off", " OFF ", "yes", "1", "on", " ON "].map((v) => footageOpenFrom(v)), [true, true, false, false, true, true, true, true]);
  const ui = src("../app/routes/web.found-footage.tsx");
  assert.equal(ui.split("!isAdminEmail(account.email) && !footageOpenFrom(process.env.FOUND_FOOTAGE_OPEN)").length - 1, 2, "the loader and the action");
  assert.ok(src("../app/routes/web.film.tsx").includes("foundFootage: isAdminEmail(account.email) || footageOpenFrom(process.env.FOUND_FOOTAGE_OPEN),"));
});
