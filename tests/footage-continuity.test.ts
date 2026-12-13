/* ONE CONTINUOUS RECORDING (2026-12-13). The owner, of a birthday camcorder film made through the live hub: "That
 * birthday film is several clips and the first one being an AI head... These are all intended to be singular short
 * videos. Cuts are okay, but that reads as several videos jumbled together."
 *
 * Held here: every camera's moment opens on the last frame of the one before (FOOTAGE_CARRY, "off" turns it off);
 * the clock runs straight through by the footage's own seconds; the writers are told it is one unbroken recording that
 * stays inside the idea; a partly seen figure is a whole body in the room's light; the estimate is sequential. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { straightClocks, chosenClocks } from "../app/lib/camera-dress.ts";
import { FOOTAGE_BUILD, ONE_RECORDING, footageFilmEta, footageOutlineBrief, footageScenePrompt } from "../app/lib/footage-film.ts";
import { BODY_PICTURE, FAR_PICTURE, PARTIAL_PICTURE, farPicture } from "../app/lib/footage-cast.ts";
import { footageEta } from "../app/lib/take.ts";

const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("the clock runs straight through: same night = the last moment's end, never minutes later", () => {
  const c = [{ date: "2026-12-12 SAT", start: 20 * 60 + 5 }, { date: "2026-12-12 SAT", start: 23 * 60 + 40 }, { date: "2026-12-12 SAT", start: 27 * 60 + 9 }];
  const s = straightClocks(c, [9, 10, 11]);
  assert.deepEqual(s.map((x) => x.start), [1205, 1214, 1224]);
  // across midnight it rolls the date on
  const m = straightClocks([{ date: "2026-12-12 SAT", start: 86_395 }, { date: "2026-12-13 SUN", start: 120 }], [10, 10]);
  assert.equal(m[1].date.slice(0, 10), "2026-12-13");
  assert.equal(m[1].start, 5);
  // a card on ANOTHER night keeps its own date and time (a new recording, and it says so)
  const n = straightClocks([{ date: "2026-12-10 THU", start: 7200 }, { date: "2026-12-12 SAT", start: 7500 }], [10, 10]);
  assert.deepEqual(n[1], { date: "2026-12-12 SAT", start: 7500 });
  // the member's chosen date/time moves the first; the rest follow it
  const k = straightClocks(chosenClocks(c, "2026-10-31", "21:00"), [9, 10, 11]);
  assert.equal(k[1].start - k[0].start, 9);
});

test("every camera carries: hand-held moments are drawn FROM the last frame and open on it; FOOTAGE_CARRY=off restores the old way", () => {
  const srv = src("../app/lib/footage-film.server.ts");
  assert.match(srv, /const carrying = process\.env\.FOOTAGE_CARRY !== "off";/);
  // a carried moment is NOT redrawn (2026-12-13): its reference is the thing's portrait when seen, else the frame it goes on from
  assert.ok(srv.includes("if (from) await save(i, { ckStill: (d.seen && !!film.thing && givenThing) || from });"));
  assert.match(srv, /let opens = from \|\| "-";/);
  assert.match(srv, /await rollHand\(i\);/);
  assert.match(srv, /if \(!carrying\) await inTurns\(live\(\)\.filter\(\(i\) => !finished\(i\)\), FOOTAGE_ROLLS_AT_ONCE, rollHand\);/);
  // a house camera carries in the same room (another room is another of its cameras), seen or not
  assert.match(srv, /if \(d\?\.cam === "house" && made\.room !== d\.scare\.room\) return "";/);
  assert.doesNotMatch(srv, /!before\.seen/);
  // the clock: straight, except a house time-lapse — the WRITER's, when the idea asked for hours to pass (footage-options.test.ts)
  assert.match(srv, /const lapseOn = camera === "house" && \(opts\.lapse === true \|\| film\.lapse === true\);/);
  assert.match(srv, /const clocks = lapseOn \? picked : straightClocks\(picked, film\.moments\.map\(\(m\) => m\.seconds\)\);/);
  assert.match(src("../app/routes/web.found-footage.tsx"), /return house && lapseOn \? c : straightClocks\(c, runSecs\.split\(","\)\.map\(Number\)\);/);
});

test("a carried moment's picture is told it is the same recording seconds later — people, things and light as left", () => {
  const film = { kind: "scare" as const, camera: "camcorder" as const, aspect: "16:9" as const, place: "A kitchen at night with a birthday cake.", thing: "a neat woman in a grey cardigan" };
  const p = footageScenePrompt(film, { still: "The kids sit at the cake.", seen: false }, 1, { carried: true });
  assert.match(p, /reference image is the LAST FRAME of the moment just before, from this same unbroken recording/);
  assert.match(p, /what was blown out stays out/);
  assert.doesNotMatch(footageScenePrompt(film, { still: "The kids sit at the cake.", seen: false }, 1), /LAST FRAME/);
});

test("the writers: one unbroken recording, inside the idea, everyone there from the first frame", () => {
  assert.match(ONE_RECORDING, /seconds apart — never minutes later/);
  assert.match(ONE_RECORDING, /candles blown out stay out/);
  assert.match(ONE_RECORDING, /EVERYONE THE IDEA PUTS IN THE SCENE IS THERE FROM THE VERY FIRST FRAME/);
  assert.match(FOOTAGE_BUILD, /the moments DIVIDE that event, they never extend it/);
  assert.match(FOOTAGE_BUILD, /AN IDEA OF ONE BEAT \(a head past a door frame, then gone\) is: the ordinary scene before it, the beat, the ordinary scene carrying on/);
  assert.match(FOOTAGE_BUILD, /A face fills the frame ONLY when THE IDEA asks for it/);
  const brief = footageOutlineBrief("A camcorder recording of a kids birthday with something headglitching the hallway door frame.", "camcorder", 3);
  assert.ok(brief.includes(ONE_RECORDING));
  assert.match(brief, /every moment has the SAME hour as the first/);
  assert.doesNotMatch(brief, /a few minutes after/);
  assert.match(src("../app/lib/footage-film.ts"), /ONE_RECORDING,\r?\n\s+(?:\.\.\.\(oneShot \? \['"last"[^\n]*\r?\n\s+)?`A GLIMPSE STAYS A GLIMPSE/);
});

test("a partly seen figure is a whole body in the room's light — never a floating face", () => {
  assert.match(BODY_PICTURE, /WHOLE PERSON standing just out of sight/);
  assert.match(BODY_PICTURE, /Never a face floating on black/);
  assert.equal(farPicture("a woman's head leans out past the door frame"), ` ${FAR_PICTURE} ${BODY_PICTURE}`);
  assert.equal(farPicture("a hand curls round the edge of the bedroom door"), ` ${PARTIAL_PICTURE}`);
  assert.equal(farPicture("her face appears round the corner of the hallway"), ` ${PARTIAL_PICTURE}`);
  assert.equal(farPicture("the kids blow out the candles"), "");
  assert.match(src("../app/lib/take.ts"), /a person's head on a body standing just out of sight, lit like the doorway, never a face floating free/);
});

test("the estimate: moments one after another now (a minute or so more per moment than three at once)", () => {
  const m = (n: number) => Array.from({ length: n }, () => ({ when: "", line: "x", seconds: 10 }));
  assert.deepEqual(footageFilmEta({ camera: "camcorder", moments: m(3) as never }), [15, 29]);
  assert.deepEqual(footageFilmEta({ camera: "house", moments: m(3) as never }), [17, 32]);
  assert.deepEqual(footageFilmEta({ camera: "phone", moments: m(1) as never }), footageEta("phone"));
});
