// 2026-12-13, camcorder birthday "Behind the Cake" (The Neighbour, Wide/Evening/10 s): the idea and line said "leans her head
// out past the hallway door frame … pulls back", "for a second". The first frame had no doorway; at ~1 s she stood full-body
// in the room behind grandma for ~7 s, lit flat and grey (her portrait's light) while the family was warm; a drawn
// "DEC 24 1978" and a ghost "REC" sat in the picture under the camera's own stamp; Evening came out a near-black kitchen;
// the roll took 512 s and nothing said why. Now: where they come from is named, drawn and looked for; the lean-out is a
// clock (out by 4 s, held 1.5 s for "a second", back by 6.5 s, the doorway empty to the end) lit by the people's light; a
// drawn display is asked after in every still and redrawn once; evening is dusk with the lamps on; the finished clip is
// looked at in the middle of the hold, for light too; every try at the roll is on the record.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { BRIEF_HOLD_S, arriverLit, briefHold, entranceIn, entranceOf, figureClock, openingOf } from "../app/lib/figure-entrance.ts";
import { MARKS_FIX, MARKS_QUESTION, castLitQuestion, castRollQuestion, placeFix, placeQuestion, readCastLit, readCastRoll, readPlaceLook } from "../app/lib/footage-cast.ts";
import { footageScenePrompt } from "../app/lib/footage-film.ts";
import { TAKE_CAUGHT, TAKE_CAUGHT_EVENING, TAKE_PROMPT_MAX, TAKE_REF, caughtAt, figureClockFor, heldFor, oneTakePrompt, takeStillPrompt, type Take } from "../app/lib/take.ts";
import { oneChangeLine, timedBeatOf } from "../app/lib/timed-beat.ts";

const src = (p: string) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const IDEA = "Grandma's birthday: the family sings round the cake in the kitchen. Behind them a woman leans her head out past the hallway door frame for a second, then pulls back. Nobody notices.";
const LINE = "The family leans round the lit cake singing; at about 4 seconds a pale woman leans her head out past the hallway door frame behind grandma, watches for a moment, and pulls back out of sight.";
const TAKE = { who: "the woman", still: "A warm kitchen in the evening: grandma, a mother and three children lean round a birthday cake with lit candles on the table, facing the camera.", beats: ["The family sings round the cake, faces lit by the candles.", "at about 4 seconds a pale woman leans her head out past the hallway door frame behind grandma, watches for a moment, and pulls back out of sight.", "The children blow out the candles and cheer."], last: "The candles are out, smoke curling; the hallway doorway behind them is empty.", sound: "the family singing happy birthday", seconds: 10, tod: "evening", genre: "scare" } as unknown as Take;

test("where a figure comes from is named from the words, and a brief beat is held briefly", () => {
  assert.equal(entranceOf(LINE, IDEA), "the hallway door frame");
  assert.equal(entranceOf("he comes in through the back door"), "the back door");
  assert.equal(entranceOf("she peeks out of the closet"), "the closet");
  assert.equal(entranceOf("the dog sleeps by the sofa all night"), null);
  assert.equal(openingOf("the hallway door frame"), "the hallway doorway");
  assert.equal(briefHold(IDEA), BRIEF_HOLD_S);
  assert.equal(briefHold("she stands in the doorway and watches"), null);
});

test("a glimpse's clock: the doorway held empty to 3.5 s, out by 4 s, held a second and a half, back behind the frame by 6 s, empty to the end — no more than the head and a shoulder, the time in sight said", () => {
  const c = figureClock({ seconds: 10, glimpse: true, at: 4, hold: 1.5, entrance: "the hallway door frame", pron: "she", her: "her", obj: "her" });
  assert.deepEqual([c.out, c.back, c.mid], [4, 6, 4.8]);
  // (2026-12-13, "Behind the Hallway Door": in sight ~2 s to ~6.5 s, half her body — the empty doorway is HELD, the lean
  //  and the pull back half a second each, never more than the head and a shoulder, and the time in sight in words)
  assert.match(c.line, /0 to 3\.5 seconds, the hallway doorway stays EMPTY — held; 3\.5 to 4 seconds, ONLY HER HEAD AND ONE SHOULDER lean out from behind the hallway door frame, in its opening only — never among the people, never more of her;/);
  assert.match(c.line, /4 to 5\.5 seconds, held still, only a moment; 5\.5 to 6 seconds, she pulls back behind it and is gone; 6 to 10 seconds, the hallway doorway is EMPTY to the end — in sight about 2\.5 seconds in all\./);
  const a = figureClock({ seconds: 10, glimpse: false, pron: "he", her: "his", obj: "him" });
  assert.equal(a.back, null);
  assert.match(a.line, /stays where he stopped, still, to the last frame/);
});

test("the birthday take: the glimpse is read from the timed words, on its clock, lit like the family, whole", () => {
  const c = { asIs: TAKE.still, seen: true, opening: true, line: LINE, entrance: entranceOf(LINE, ...TAKE.beats, IDEA) as string, hold: briefHold(IDEA) as number };
  const fc = figureClockFor(TAKE, c, 10)!;
  assert.ok(fc.own && fc.clock.back === 6 && fc.clock.mid === 4.8);
  const p = oneTakePrompt(TAKE, "camcorder", TAKE_REF.replicate, c);
  assert.ok(p.length <= TAKE_PROMPT_MAX, String(p.length));
  assert.ok(p.includes(fc.clock.line), "the clock is said whole");
  assert.ok(!p.includes("THE ONE THING THAT CHANGES"), "one clock, never two for the same lean-out");
  assert.ok(!/Once in, she stays where she stops/.test(p), "a glimpse is never told to stay");
  assert.ok(p.includes(arriverLit("she")) && p.includes("(who, never the place or the light)"));
  assert.match(p, /no date, time, REC or counter in the picture/);
  assert.match(p, /in the evening: dusk outside any window, the place's own lamps and room lights ON, the people clearly lit/);
  assert.ok(p.endsWith("No voice, no music."));
  // (unseen, there from the start, or plain: no clock)
  assert.equal(figureClockFor(TAKE, { ...c, seen: false }, 10), null);
  assert.equal(figureClockFor(TAKE, { ...c, there: true }, 10), null);
});

test("a brief timed beat ends a second and a half after it starts", () => {
  const tb = timedBeatOf(["at about 4 seconds the light flickers for a second"], 10)!;
  assert.match(oneChangeLine(tb, false, 10, false, 1.5), /4 to 5\.5 seconds, the light flickers for a second; 5\.5 to 10 seconds/);
  assert.match(oneChangeLine(tb, false, 10), /4 to 7 seconds/);
});

test("the first frame of a figure that comes in has the place they come from in it; evening is dusk with the lamps on", () => {
  const o = { kind: "scare", camera: "camcorder", aspect: "16:9", place: "A small family kitchen.", thing: "a pale woman", filmer: "the dad" } as const;
  const p = footageScenePrompt(o, { still: TAKE.still, seen: false, entrance: "the hallway door frame" }, 0, { tod: "evening" });
  assert.ok(p.includes(entranceIn("the hallway door frame")) && p.includes("the hallway doorway, OPEN"));
  assert.ok(p.includes(TAKE_CAUGHT_EVENING) && !p.includes(TAKE_CAUGHT));
  assert.ok(footageScenePrompt(o, { still: TAKE.still, seen: false }, 0, { tod: "night" }).includes(TAKE_CAUGHT));
  // (a seen figure's still never gets the entrance — they are in it)
  assert.ok(!footageScenePrompt(o, { still: TAKE.still, seen: true, entrance: "the hallway door frame" }, 0).includes("WHERE SOMEBODY WILL COME FROM"));
  assert.equal(caughtAt(undefined), TAKE_CAUGHT);
  assert.ok(takeStillPrompt({ still: "x", genre: "scare", tod: "evening" }).includes(TAKE_CAUGHT_EVENING));
  assert.match(heldFor("camcorder", "evening"), /lamps and room lights ON/);
});

test("a drawn camera display is asked after in every still — and in the cast look — and redrawn once", () => {
  assert.ok(castLitQuestion({ marks: true }).includes(MARKS_QUESTION) && castLitQuestion({ marks: true }).includes('"marked": true or false'));
  assert.equal(readCastLit('{"pasted": false, "visible": true, "marked": true, "why": "a date in the corner"}')?.marked, true);
  assert.equal(readCastLit('{"pasted": false, "visible": true}')?.marked, false);
  const q = placeQuestion("the hallway door frame");
  assert.ok(q.includes("ONE: is any date, time") && q.includes("TWO: is the hallway door frame in the picture") && q.includes('"entrance": true or false'));
  assert.ok(!placeQuestion().includes("TWO:"));
  assert.deepEqual(readPlaceLook('{"marked": true, "entrance": false, "why": "no doorway"}'), { marked: true, entrance: false, why: "no doorway" });
  assert.equal(readPlaceLook('{"why": "?"}'), null);
  const fix = placeFix({ marked: true, entrance: false, why: "no doorway" }, "the hallway door frame");
  assert.ok(fix.startsWith(MARKS_FIX) && fix.includes("the hallway door frame MUST be in this picture"));
  const s = src("app/lib/take.server.ts");
  assert.match(s, /} else if \(look\.marks \|\| look\.entrance\) \{/);
  assert.match(s, /const stamped = !!look\.marks && !!lit\?\.marked;/);
  assert.match(s, /seen: \{ look: camera \}, marks: true,/);
  assert.match(src("app/lib/footage-film.server.ts"), /marks: true, \.\.\.\(entrance \? \{ entrance \} : \{\}\)/);
});

test("the finished clip of a figure that comes and goes is looked at mid-hold, for its light and whether it is whole", () => {
  const q = castRollQuestion("a far too wide smile", { lit: true, glimpse: true });
  assert.ok(q.includes('"pasted": true or false, "visible": true or false,') && q.includes('"whole": true or false,'));
  assert.ok(!castRollQuestion("x").includes('"pasted"'));
  assert.deepEqual(readCastRoll('{"seen": true, "same": true, "missing": [], "pasted": true, "visible": true, "whole": true, "why": "grey light"}'), { seen: true, same: true, missing: [], why: "grey light", pasted: true, visible: true, whole: true });
  const s = src("app/lib/take.server.ts");
  assert.match(s, /castRollLook\(path\.join\(dir, rawName\), stockPortrait\(signed\) as string, keeps \|\| signed\.look, base, fc \? \{ at: fc\.clock\.mid - trimmed, lit: true, glimpse: fc\.clock\.back != null \} : \{\}\)/);
});

test("every try at the roll is on the record: host, seconds, why it failed, why it was rolled again", () => {
  const s = src("app/lib/take.server.ts");
  assert.match(s, /onTry: \(t\) => \{ rollLog\.push\(t\); \}/);
  assert.match(s, /tried\(h\.host, false, e instanceof Error \? e\.message : String\(e\)\)/);
  assert.match(s, /l\.again = cuts\.length/);
  assert.match(s, /\.\.\.\(rollLog\?\.length \? \{ rollLog \} : \{\}\)/);
  assert.match(src("app/lib/footage-film.server.ts"), /\.\.\.\(done\.rollLog\?\.length \? \{ rollLog: done\.rollLog \} : \{\}\)/);
});

/* ---- the same day, two real clips that matched their ideas (POV "The Turn in the Corridor", phone "The Hallway Light
 * (3)"): the signature drifted in the TAKE, not the still; Crook turned her whole body; black wedges at the phone's sides;
 * Lullaby's white face called "pasted" on every roll. ---- */
import { castSignature, heldSignature } from "../app/lib/figure-pose.ts";
import { edgeWedge, wedgeZoom, WEDGE_ZOOM_MAX } from "../app/lib/still-fill.ts";
import { ownColouring } from "../app/lib/footage-cast.ts";

test("the signature is a state held on the clock, said early — never a constant at the end", () => {
  const sig = castSignature("She looks like a real human woman, wrong ONLY in her solid black eyes and her smile, which is far too wide: ordinary skin. Keep the long wet dark hair, the tilted head and the plain long dark-brown dress.");
  const held = heldSignature(sig, 10);
  assert.ok(held.startsWith("HELD THE WHOLE TAKE, 0 to 10 seconds, every frame, through every movement — never relaxing, never straightening, not for a moment: her solid black eyes"));
  assert.equal(heldSignature("", 10), "");
  const take = { ...TAKE, beats: ["She stands at the far end of the hall, facing the camera.", "She stays there, unmoving.", "Nothing else moves."] } as unknown as Take;
  const p = oneTakePrompt(take, "phone", TAKE_REF.replicate, { asIs: "A TEST hallway.", seen: true, opening: true, there: true, keeps: sig });
  assert.ok(p.includes(held) && p.indexOf(held) < p.indexOf("WHO THEY ARE NEVER CHANGES"), "said before the figure's rules");
  assert.ok(!p.includes(` ${sig}`), "the constant at the end is gone");
  assert.ok(p.length <= TAKE_PROMPT_MAX && p.endsWith("No voice, no music."));
});

test("a head turn after a back view is the head ONLY; a whole turn is left as it is", () => {
  const tb = timedBeatOf(["at about 4 seconds she slowly turns her head over her shoulder toward the camera"], 10)!;
  assert.match(oneChangeLine(tb, true, 10, true), /— ONLY THE HEAD turns, slowly, over the shoulder; the body keeps facing the way it faced, never turning round;/);
  assert.doesNotMatch(oneChangeLine(timedBeatOf(["at about 4 seconds she turns around to face the camera"], 10)!, true, 10, true), /ONLY THE HEAD/);
  assert.doesNotMatch(oneChangeLine(tb, false, 10, true), /ONLY THE HEAD/, "a face already seen: nothing added");
});

test("the light question knows a stock figure's own colouring; the kept redraw is looked at again", () => {
  const q = castLitQuestion({ colouring: "a woman with a chalk-white face and solid black eyes." });
  assert.ok(q.includes(ownColouring("a woman with a chalk-white face and solid black eyes.")) && q.indexOf("Judge the LIGHT") < q.indexOf("TWO:"));
  const s = src("app/lib/take.server.ts");
  assert.match(s, /if \(\(look\.pose \|\| look\.signature \|\| look\.marks\) && check\.kept === "again"\) \{/);
  assert.match(s, /if \(lit3\) \{ check\.pastedKept = lit3\.pasted; keptLit = lit3; \}/);
  assert.match(s, /const colouring = stockPortrait\(look\.cast\) && look\.cast \? look\.cast\.look : "";/);
});

test("black wedges at a take's sides — narrow and straight — are found, and pushed out by a zoom; dark walls are not", () => {
  const W = 270, H = 480;
  const frame = (wedge: (y: number) => number, fill = 120): Uint8Array => { const f = new Uint8Array(W * H).fill(fill); for (let y = 0; y < H; y++) for (let x = 0; x < wedge(y); x++) { f[y * W + x] = 16; f[y * W + W - 1 - x] = 16; } return f; };
  assert.equal(edgeWedge(frame((y) => Math.round((y / H) * 12)), W, H), 12, "both sides widening downward, a straight edge");
  assert.equal(edgeWedge(frame(() => 0), W, H), 0);
  assert.equal(edgeWedge(frame((y) => Math.round(((y / H) ** 3) * 60)), W, H), 0, "a curved, wide shadow is not a wedge");
  assert.equal(wedgeZoom([0, 12, 10], W), WEDGE_ZOOM_MAX, "13 px a side of 270 wants 1.106: capped");
  assert.equal(wedgeZoom([0, 4, 3], W), 1.047);
  assert.equal(wedgeZoom([0, 12, 0], W), 1, "one frame is not enough");
  const s = src("app/lib/take.server.ts");
  assert.match(s, /const z = await wedgesIn\(path\.join\(dir, rawName\)\);/);
  assert.match(s, /\.\.\.\(widened > 1 \? \{ widened \} : \{\}\)/);
});
