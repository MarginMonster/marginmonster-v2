/* A BED IS SAID ONCE (ACTED_BED_ONCE) — the eleventh film, "The Woman Who Wouldn't Blink" (2026-12-05;
 * tests/fixtures/eleventh-script.json is its script as the writer gave it, word for word).
 *
 * Seven of its thirteen VISUALs, shots 6 to 12, say "the (empty) bed in bed nine": the writer's own wording — no brief, no ask and
 * no step of the code makes it — the bed glued to the figure's name, "the old patient in bed nine". Scene 2 wrote it, and scene 3 was
 * handed scene 2's first VISUAL word for word as the picture its place was drawn from, and wrote it three times more. Now, in code
 * and with no ask, " in bed <number>" straight after a bed's own noun phrase is taken out of a shot's VISUAL (bedSaidOnce) — scene
 * by scene before the words are handed on, and on the whole script before and after it is held. Never a line, a WHERE, an insert's
 * thing, the figure's own name; never a number read in half; nothing at all in a film one of whose places is itself named "bed
 * nine, …". =off: as before, the same objects. Pure. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { bedOnceOn, bedSaidOnce, noteFaults, placeByWords } from "../app/lib/acted-grammar.ts";

type Scene = { visual: string; caption?: string; where?: string; beat?: string; thing?: string; reads?: string; secs?: number; solo?: string; button?: string };
const here = path.dirname(fileURLToPath(import.meta.url));
const ELEVENTH = JSON.parse(fs.readFileSync(path.join(here, "fixtures", "eleventh-script.json"), "utf8")) as Scene[];
const engine = fs.readFileSync(path.join(here, "..", "app", "lib", "film-engine.server.ts"), "utf8").replace(/\r\n/g, "\n");
const PAIR = ["VALENTINA", "JAMAL"];
/** one VISUAL, cleaned (a shot of a film whose places are the eleventh film's own, unless `where` says another) */
const clean = (visual: string, where?: string): string => bedSaidOnce([{ visual, ...(where ? { where } : {}) }], { env: {} }).scenes[0].visual;
/** how often `needle` is in `hay`, and where */
const places = (hay: string, needle: string): number[] => { const at: number[] = []; for (let i = hay.indexOf(needle); i >= 0; i = hay.indexOf(needle, i + 1)) at.push(i); return at; };

test("the switch: ACTED_BED_ONCE on unless off", () => {
  assert.equal(bedOnceOn({}), true);
  assert.equal(bedOnceOn({ ACTED_BED_ONCE: "off" }), false);
  assert.equal(bedOnceOn({ ACTED_BED_ONCE: " OFF " }), false, "read as every other switch is");
  assert.equal(bedOnceOn({ ACTED_BED_ONCE: "on" }), true);
});

test("the eleventh film's script: its seven \"bed in bed nine\" VISUALs say the bed once — nothing else of any shot changes", () => {
  assert.equal(ELEVENTH.length, 13);
  assert.equal(ELEVENTH.filter((s) => /bed in bed/i.test(s.visual)).length, 7, "the fixture as the writer gave it");
  const r = bedSaidOnce(ELEVENTH, { env: {} });
  assert.deepEqual(r.changed, [5, 6, 7, 8, 9, 10, 11]);
  assert.deepEqual(r.changed.map((i) => r.scenes[i].visual), [
    "Valentina pushes the door wider and steps up to the bed, its sheets thrown back and empty.",
    "a close shot of a digital clock on the wall above the empty bed",
    "Valentina lifts the pillow off the empty bed and a folded note slides into view beneath it.",
    "a close shot of the folded note, now open, held in one hand beside the empty bed",
    "Jamal comes into room nine to Valentina's side as she holds the note, both facing the empty bed.",
    "Jamal reaches past the empty bed toward the wall switch to light the dark corner.",
    "The overhead light catches and flickers twice before holding steady over the empty bed.",
  ]);
  // shots 1 to 5 and 13 are the very objects that came
  for (const i of [0, 1, 2, 3, 4, 12]) assert.equal(r.scenes[i], ELEVENTH[i], `shot ${i + 1}`);
  // …and a changed shot keeps everything but its VISUAL: its line, its place, its beat, its insert, who is alone
  for (const i of r.changed) {
    const { visual: _now, ...kept } = r.scenes[i];
    const { visual: _was, ...came } = ELEVENTH[i];
    assert.deepEqual(kept, came, `shot ${i + 1}`);
  }
  assert.ok(!r.scenes.some((s) => /bed in bed/i.test(s.visual)));
  // the script that came is not touched, and a second pass finds nothing
  assert.equal(ELEVENTH.filter((s) => /bed in bed/i.test(s.visual)).length, 7);
  const again = bedSaidOnce(r.scenes, { env: {} });
  assert.deepEqual(again.changed, []);
  assert.ok(again.scenes.every((s, i) => s === r.scenes[i]));
});

test("=off: every shot as it came — the same objects, byte for byte", () => {
  const off = bedSaidOnce(ELEVENTH, { env: { ACTED_BED_ONCE: "off" } });
  assert.deepEqual(off.changed, []);
  assert.ok(off.scenes.every((s, i) => s === ELEVENTH[i]));
  assert.equal(JSON.stringify(off.scenes), JSON.stringify(ELEVENTH));
});

test("left alone: the figure's own name, bare \"bed nine\", a bed in a ROOM, an owner, somebody in bed, a bedroom", () => {
  for (const v of [
    ELEVENTH[2].visual, // "…watch the old patient in bed nine sit rigid, staring into her dark corner."
    ELEVENTH[12].visual, // "In the shadowed corner the old patient in bed nine stands motionless, …"
    "Valentina steps into room nine and finds bed nine empty, its sheets flat and undisturbed.",
    "Jamal reaches Valentina beside the empty bed in room nine and leans close to read the note.",
    "Valentina lifts the pillow off the old patient in bed nine's empty bed.",
    "Valentina walks toward bed nine's room.",
    "She points at the second bed in bed nine's bay.",
    "the empty, flat-sheeted bed nine",
    "Cordelia sits up in bed nine.",
    "Two children lie in a bunk bed in bedroom nine.",
  ]) assert.equal(clean(v), v, v);
  // …and never a line, a WHERE, an insert's thing or reads — only the VISUAL is read
  const shot = { visual: "x", caption: "JAMAL: She was in the empty bed in bed nine an hour ago.", where: "room nine, a dark hospital patient room with an empty bed", thing: "the empty bed in bed nine", reads: "the bed in bed 9" };
  const r = bedSaidOnce([shot], { env: {} });
  assert.deepEqual(r.changed, []);
  assert.equal(r.scenes[0], shot);
  // a shot with no VISUAL, or no shot at all, comes back as it came
  assert.deepEqual(bedSaidOnce([{ visual: "" }, { visual: null }, {}], { env: {} }).changed, []);
  assert.deepEqual(bedSaidOnce([], { env: {} }), { scenes: [], changed: [] });
});

test("taken: the number as digits, \"number nine\", after an adjective or two — and more than one in a VISUAL", () => {
  assert.equal(clean("a close shot of a digital clock on the wall above the empty bed in bed 9"), "a close shot of a digital clock on the wall above the empty bed");
  assert.equal(clean("Jamal stands by her narrow, unmade bed in bed number nine."), "Jamal stands by her narrow, unmade bed.");
  assert.equal(clean("The light holds steady over the empty bed in bed nine."), "The light holds steady over the empty bed.");
  assert.equal(clean("Valentina leaves the bed in bed nine and comes back to the empty bed in bed nine."), "Valentina leaves the bed and comes back to the empty bed.");
});

test("the number is read WHOLE: \"bed twenty-one\" is taken — never the first half of \"9-B\", \"9.5\", \"nine hundred\", \"twenty one\"", () => {
  assert.equal(clean("Valentina stops at the empty bed in bed twenty-one, its sheets flat."), "Valentina stops at the empty bed, its sheets flat.");
  assert.equal(clean("the empty bed in bed thirty"), "the empty bed");
  assert.equal(clean("over the empty bed in bed forty-two."), "over the empty bed.");
  for (const v of [
    "Jamal reaches the empty bed in bed 9-B and stops.",
    "the bed in bed 9.5 is empty",
    "the bed in bed nine hundred is empty",
    "the bed in bed twenty one of the nurses had stripped",
  ]) assert.equal(clean(v), v, v);
  // the eleventh film with only the idea's number changed: cleaned, never cut open ("the empty bed-one")
  const f21 = ELEVENTH.map((s) => ({ ...s, visual: s.visual.replace(/bed nine/g, "bed twenty-one").replace(/room nine/g, "room twenty-one"), where: (s.where || "").replace(/room nine/g, "room twenty-one") }));
  const r = bedSaidOnce(f21, { env: {} });
  assert.deepEqual(r.changed, [5, 6, 7, 8, 9, 10, 11]);
  assert.equal(r.scenes[5].visual, "Valentina pushes the door wider and steps up to the bed, its sheets thrown back and empty.");
  assert.equal(r.scenes[7].visual, "Valentina lifts the pillow off the empty bed and a folded note slides into view beneath it.");
  assert.ok(!r.scenes.some((s) => /bed-one|bed in bed/i.test(s.visual)));
});

test("left alone: a number that is the hour of a time or the first of several — \"9:30\", \"9/10\", \"nine o'clock\", \"9, 10 and 11\"", () => {
  // (the review: each was cut open — "the bed:30", "the bed/10", "the bed o'clock", "the bed, 10 and 11")
  for (const v of [
    "the bed in bed 9:30",
    "the bed in bed 9/10",
    "the bed in bed nine o'clock",
    "the bed in bed 9, 10 and 11",
  ]) assert.equal(clean(v), v, v);
  // …with the other apostrophe, the number as a word, in a whole VISUAL; and a second number after "and", "or", a dash
  for (const v of [
    "the bed in bed nine o’clock",
    "the bed in bed 9 o'clock",
    "the bed in bed nine/ten",
    "the bed in bed nine, ten and eleven",
    "the bed in bed nine, ten, eleven.",
    "the bed in bed 9, 10, and 11",
    "the bed in bed 9 and 10",
    "the bed in bed nine or ten",
    "the bed in bed 9–11",
    "the bed in bed 9 – 11",
    "the bed in bed 9 / 10",
    "Valentina checks the empty bed in bed 9, 10 and 11 before she turns back to the door.",
    "At the clock's 2:30 the nurse reaches the bed in bed 9:30 on her round.",
  ]) assert.equal(clean(v), v, v);
  assert.deepEqual(bedSaidOnce([{ visual: "the bed in bed 9:30" }, { visual: "the bed in bed 9, 10 and 11" }], { env: {} }).changed, []);
  // what follows a comma, an "and" or an "or" in a VISUAL is otherwise its prose — a number WORD there is a second bed only when
  // it is itself an item of a list: these are cleaned as before
  assert.equal(clean("Valentina stands over the empty bed in bed nine, one hand on the pillow."), "Valentina stands over the empty bed, one hand on the pillow.");
  assert.equal(clean("the empty bed in bed nine, two pillows stacked at its head"), "the empty bed, two pillows stacked at its head");
  assert.equal(clean("the empty bed in bed nine and two nurses beside it"), "the empty bed and two nurses beside it");
  assert.equal(clean("the empty bed in bed nine or one of the chairs"), "the empty bed or one of the chairs");
  assert.equal(clean("the empty bed in bed nine, and Jamal behind her"), "the empty bed, and Jamal behind her");
  assert.equal(clean("the empty bed in bed 9; its sheets are flat"), "the empty bed; its sheets are flat");
  assert.equal(clean("the empty bed in bed nine — its sheets flat"), "the empty bed — its sheets flat");
  // …and the eleventh film's own seven, each ending as the writer gave it (", its sheets…", " and a folded note…", "."), still are
  assert.deepEqual(bedSaidOnce(ELEVENTH, { env: {} }).changed, [5, 6, 7, 8, 9, 10, 11]);
});

test("a film whose PLACE is itself named \"bed nine, …\": nothing is done — there \" in bed nine\" is the place's name, which placeByWords reads", () => {
  const STATION = ELEVENTH[0].where!;
  const BAY = "bed nine, a curtained bay at the dark end of the ward";
  const film: Scene[] = [
    { visual: "Valentina and Jamal sit at the nurses' station.", where: STATION, beat: "hold", secs: 8 },
    { visual: "Jamal closes a chart on the desk while Valentina watches the ward.", caption: "JAMAL: Not one word out of her.", where: STATION },
    { visual: "Valentina walks down the ward and steps into bed nine, drawing the curtain aside.", caption: "VALENTINA: I'll look in on her.", where: STATION, solo: "VALENTINA" },
    { visual: "Valentina stands over the empty bed in bed nine, its sheets thrown back.", caption: "VALENTINA: She can't have gone far.", where: STATION, solo: "VALENTINA" },
    { visual: "Valentina lifts the pillow off the empty bed in bed nine and a folded note slides out.", caption: "VALENTINA: There's something here.", where: STATION, solo: "VALENTINA" },
    { visual: "Jamal comes into bed nine to Valentina's side as she holds the note.", caption: "JAMAL: What does it say?", where: BAY },
    { visual: "In the dark beyond the curtain the old patient in bed nine stands still.", where: BAY },
  ];
  const moved = (l: Scene[]): string[] => placeByWords(l, { people: PAIR, env: {} }).moved.map((m) => `${m.at + 1}:${m.why}`);
  const r = bedSaidOnce(film, { env: {} });
  assert.deepEqual(r.changed, []);
  assert.ok(r.scenes.every((s, i) => s === film[i]));
  // the words are what sets shots 4 and 5 in the bay: with the clean-up, as without it
  assert.deepEqual(moved(film), ["4:bed nine", "5:bed nine"]);
  assert.deepEqual(moved(r.scenes), moved(film));
  // (…taken out by hand they would have been lost: that is why nothing is done here)
  assert.deepEqual(moved(film.map((s) => ({ ...s, visual: s.visual.replace(/ in bed nine/g, "") }))), []);
  // one VISUAL of such a place, on its own
  assert.equal(clean("Valentina stands over the empty bed in bed nine, its sheets thrown back.", BAY), "Valentina stands over the empty bed in bed nine, its sheets thrown back.");
  // …and the plan's places say so for a scene whose shots have no WHERE of their own yet
  const bare = film.slice(3, 5).map(({ where: _w, ...s }) => s);
  assert.deepEqual(bedSaidOnce(bare, { env: {}, places: [STATION, BAY] }).changed, []);
  assert.deepEqual(bedSaidOnce(bare, { env: {}, places: [STATION] }).changed, [0, 1]);
});

test("scene by scene: a scene's shots have no WHERE yet — the plan's places are handed, and all four of scene 2 are cleaned", () => {
  const scene2 = ELEVENTH.slice(5, 9).map(({ where: _w, ...s }) => s);
  const r = bedSaidOnce(scene2, { env: {}, places: [ELEVENTH[0].where, ELEVENTH[5].where] });
  assert.deepEqual(r.changed, [0, 1, 2, 3]);
  // what scene 3 is then handed as the picture its place was drawn from: scene 2's first VISUAL, the bed said once
  assert.equal(r.scenes[0].visual, "Valentina pushes the door wider and steps up to the bed, its sheets thrown back and empty.");
  assert.deepEqual(bedSaidOnce(scene2, { env: { ACTED_BED_ONCE: "off" }, places: [ELEVENTH[0].where, ELEVENTH[5].where] }).changed, []);
});

test("the held checks read the cleaned script as they read the one that came", () => {
  const cleaned = bedSaidOnce(ELEVENTH, { env: {} }).scenes;
  const was = noteFaults(ELEVENTH, { people: PAIR, plain: false, env: {} });
  assert.deepEqual(noteFaults(cleaned, { people: PAIR, plain: false, env: {} }), was);
  assert.deepEqual(was.map((f) => f.shots), [[9, 11]]);
  assert.deepEqual(placeByWords(cleaned, { people: PAIR, env: {} }).moved, placeByWords(ELEVENTH, { people: PAIR, env: {} }).moved);
});

test("the engine: where it is done (read off the source) — new lines beside the pinned ones", () => {
  assert.ok(engine.includes("import { bedSaidOnce } from \"./acted-grammar\";"));
  // the whole script, before it is held and as the hold left it: each straight after placeLineShort's own lines
  const short = places(engine, "const p = placeLineShort(list);");
  const whole = places(engine, "bedSaidOnce(list)");
  assert.equal(short.length, 2);
  assert.equal(whole.length, 2);
  assert.ok(short[0] < whole[0] && whole[0] < short[1] && short[1] < whole[1]);
  assert.equal(places(engine, "const bed = bedSaidOnce(list);\n").length, 2);
  assert.ok(engine.indexOf("if (acted && grammar.beats) {\n    const p = placeLineShort(list);") < whole[0]);
  assert.ok(whole[0] < engine.indexOf("// ROUND 6c — EVERY ACTED GENRE IS HELD"));
  assert.ok(whole[1] < engine.indexOf("if (truthOn) list = truthFixed(list, heldFigure);\n    const held = tidyBeats(list,"));
  // each scene of a long film, before its shots are handed to the next: told the plan's places
  const part = places(engine, "bedSaidOnce(got");
  assert.equal(part.length, 1);
  assert.equal(places(engine, "bedSaidOnce(got, { places: planned.parts.map((p) => p.where) })").length, 1);
  assert.ok(engine.includes("      if (acted && grammar.beats) { const bed = bedSaidOnce(got, { places: planned.parts.map((p) => p.where) }); if (bed.changed.length) got = bed.scenes; }\n"));
  assert.ok(engine.indexOf("seenAs.push(...cams.slice(0, got.length));") < part[0]);
  assert.ok(part[0] < engine.indexOf("all.push(...got.map("));
  // nothing else calls it
  assert.equal(places(engine, "bedSaidOnce(").length, 3);
});
