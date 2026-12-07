/* THE SHOT GATE, STAGE S4 — A SCRIPT THE MODELS CAN FILM (acted-grammar.ts → simpleFaults, simpleBrief; 2026-12-05).
 * The twelfth film, "The Pillow's Secret" (tests/fixtures/twelfth-script.json — its script as the writer gave it): of the 20
 * physical events its script asked for inside a take, Kling did 1 in full and 2 in part. Its opening hold eased the door open and
 * stepped in, and shot 2 began back at the door; shot 5's hold had the door swing shut behind the two, and froze 3.8 s; a monitor
 * (2, 3) and a radio (9) came from nowhere, and the radio carried the news; JAMAL "hurries in" (12); the corner the old patient
 * stands in at the end was never once seen empty. SHOT-GATE-DESIGN.md, section 10 — each rule rides the ONE held rewrite, behind
 * its own switch, and reads the twelfth script exactly as the design's writer lab said it must:
 *   HOLD_MOVES 1, 5 · PLACED 2, 3, 9 · WALK 1, 5, 12 · REVEAL_SET 13 (its spot asked of shot 5) · NEWS_SAID 9.
 * The eleventh film's script (tests/fixtures/eleventh-script.json) is recorded, as the design asks. Every switch =off: the brief and
 * heldFaults as before, byte for byte; GRAMMAR_BEATS and GRAMMAR_BEATS_SHORT_HORROR are never touched. Pure: nothing is drawn or
 * read but this checkout's own source. */
import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  CLOSED_BACK, CLOSED_BACK_BEHIND, CLOSED_BACK_CORRIDOR, CLOSED_BACK_CORRIDOR_ACROSS, GRAMMAR_BEATS, GRAMMAR_BEATS_SHORT_HORROR, HOLD_EXAMPLE_STILL, HOLD_EXAMPLE_WALKS, SIMPLE_RULES, TWO_SENTENCES,
  closedBackFor, closedBackOn, exitFaults, grammarBrief, heldAsk, heldFaults, holdMovesRead, newsRead, newsSaidOn, onACutOn, placedOn, placedRead,
  positionFaults, revealSetOn, revealSetRead, simpleBrief, simpleFaults, simpleRules, stillHoldsOn, takeHeld, twoSentencesOn, walkRead, walkSeen,
  type HeldFault,
} from "../app/lib/acted-grammar.ts";
import { CAMERA_IS_DEALT, LINE_IN_EVERY_SHOT_BUT_THE_LAST, ONE_TAKE, SOME_SHOTS_SILENT, TWO_ALWAYS } from "../app/lib/acted-staging.ts";

type Scene = { visual: string; caption?: string; where?: string; beat?: string; solo?: string; thing?: string; reads?: string; secs?: number };
const here = path.dirname(fileURLToPath(import.meta.url));
const TWELFTH = JSON.parse(fs.readFileSync(path.join(here, "fixtures", "twelfth-script.json"), "utf8")) as Scene[];
const ELEVENTH = JSON.parse(fs.readFileSync(path.join(here, "fixtures", "eleventh-script.json"), "utf8")) as Scene[];
const read = (...p: string[]): string => fs.readFileSync(path.join(here, "..", ...p), "utf8").replace(/\r\n/g, "\n");
const grammarSrc = read("app", "lib", "acted-grammar.ts");
const engine = read("app", "lib", "film-engine.server.ts");
const VJ = ["VALENTINA", "JAMAL"];
const FIG = "THE OLD PATIENT IN BED NINE";
const IDEA = "Two night-shift nurses on a quiet hospital ward: the old patient in bed nine never speaks, she only stares at the dark corner of her room. At 2:30 one nurse finds her bed empty, and a note under the pillow";
const ALL_ON = { stillHolds: true, placed: true, cut: true, revealSet: true, newsSaid: true };
const SWITCHES = ["ACTED_STILL_HOLDS", "ACTED_PLACED", "ACTED_ON_A_CUT", "ACTED_REVEAL_SET", "ACTED_NEWS_SAID", "ACTED_TWO_SENTENCES", "ACTED_CLOSED_BACK"];
const OFF = Object.fromEntries(SWITCHES.map((k) => [k, "off"]));
const oneBased = (xs: ReadonlyArray<number>): number[] => xs.map((i) => i + 1);
const rules = (f: ReadonlyArray<HeldFault>): string[] => f.map((x) => x.rule);
const sha = (s: string): string => crypto.createHash("sha256").update(s).digest("hex").slice(0, 16);
/** (the acted brief's caption block as acted-grammar.test.ts builds it) */
const ACTED_BRIEF = (lines: string): string =>
  `\nWrite it as a SHORT FILM SCENE.\n• CAPTION — one speaker per shot. ${lines}\n• TONE — how.\n${CAMERA_IS_DEALT}\n${ONE_TAKE}\n${TWO_ALWAYS}\nKeep the WHOLE conversation in ONE location unless the story genuinely moves.\nTHE LAST SHOT IS SEEN, NOT SAID — …\n`;

/* ═════════ THE TWELFTH FILM: every rule trips where the design says ═════════ */

test("the twelfth script trips each rule on exactly the design's shots — HOLD_MOVES 1, 5 · PLACED 2, 3, 9 · WALK 1, 5, 12 · REVEAL_SET 13 · NEWS_SAID 9", () => {
  const holds = holdMovesRead(TWELFTH);
  assert.deepEqual(oneBased(holds.map((h) => h.i)), [1, 5]);
  assert.match(holds[0].said, /ease the door open and step/);
  assert.match(holds[1].said, /door swings shut behind/);
  const placed = placedRead(TWELFTH);
  assert.deepEqual(placed.map((p) => [p.i + 1, p.word, p.first + 1]), [[2, "monitor", 1], [3, "monitor", 1], [9, "radio", 6]]);
  const walk = walkRead(TWELFTH);
  assert.deepEqual(walk.map((w) => [w.i + 1, w.way]), [[1, "in"], [5, "out"], [12, "in"]]);
  assert.equal(walk[2].said, "hurries in");
  const reveal = revealSetRead(TWELFTH, { figure: FIG });
  assert.deepEqual(reveal, { reveal: 12, spot: "corner", set: -1, target: 4 }, "the reveal is shot 13, in the corner; nothing showed it empty; the room's last hold (shot 5) is asked");
  const news = newsRead(TWELFTH);
  assert.deepEqual(oneBased(news.map((x) => x.i)), [9]);
  assert.match(news[0].said, /radio as it crackles with a bed-nine alert/);
  // …and as heldFaults holds them, in SIMPLE_RULES' order, each with its own ask
  const f = simpleFaults(TWELFTH, { ...ALL_ON, figure: FIG, people: VJ });
  assert.deepEqual(rules(f), ["HOLD_MOVES", "PLACED", "WALK", "REVEAL_SET", "NEWS_SAID"]);
  assert.deepEqual(rules(f), [...SIMPLE_RULES]);
  assert.deepEqual(f.map((x) => oneBased(x.shots)), [[1, 5], [2, 3, 9], [1, 5, 12], [5], [9]]);
  assert.match(f[3].why, /^shot 13 shows THE OLD PATIENT IN BED NINE at the corner, and no earlier shot of "dim hospital patient room" shows the corner empty$/);
  assert.match(f[0].ask!, /^· A HOLD MOVES SOMEBODY — /);
  // (RAISED ON PURPOSE — the owner, 2026-12-06: "millions of films … all realms" — overfit audit §4.3; it was "(her hand tightens on
  //  the bed rail; …)")
  assert.ok(f[0].ask!.includes("(a hand tightens on what it holds; he lifts his eyes to the light; she turns her head toward the door)"), "the still example");
  assert.ok(f[0].ask!.includes('It stays a "hold" with no line, and keeps its WHERE and its "secs".'));
  assert.match(f[1].ask!, /^· A THING COMES FROM NOWHERE — .*REWRITE each such shot WITHOUT it/);
  assert.match(f[2].ask!, /^· SOMEBODY IS SEEN TO COME IN OR GO OUT — .*an arrival is a CUT to them already there, and a going is SAID in a line/);
  assert.match(f[3].ask!, /^· THE CORNER IS NEVER SEEN EMPTY — .*REWRITE shot 5 so that its VISUAL also shows the corner — EMPTY, nothing and nobody in it/);
  assert.match(f[4].ask!, /^· THE NEWS COMES THROUGH A SCREEN OR A RADIO — .*the news is HEARD — an alarm, a sound from out of sight — and SAID by one of the two/);
  // (the Kling video engine has no negative prompt — these are asks to the WRITER, whose words then say what IS there)
});

test("what the rules do NOT trip on the twelfth script: the corridor walk, a step to the bed, a verb that looks like a thing, the insert's own clock and note", () => {
  // shot 6 — "walk together down the corridor": the one move Kling performed, and a walk along a place, not into or out of it
  assert.equal(walkSeen(TWELFTH[5].visual), null);
  // shot 10 — "steps alone to bed nine": a step inside the room
  assert.equal(walkSeen(TWELFTH[9].visual), null);
  // shot 2 — "Jamal notes the numbers": a verb, never a note; shot 8's clock and shot 11's note are inserts — they SHOW their thing
  assert.ok(!placedRead(TWELFTH).some((p) => p.word === "notes" || p.word === "note" || p.word === "clock"));
  // shot 13 — the reveal itself is R3's ending: never held to WALK in a horror film
  assert.ok(!walkRead(TWELFTH).some((w) => w.i === 12));
  // a news rule never reads a monitor's numbers
  assert.deepEqual(newsRead([{ visual: "Jamal reads the numbers on the monitor beside bed nine.", where: "room nine" }]), []);
  // a thing FOUND in its own sentence is the story's (the eleventh film's shot 8: the note slides into view)
  assert.ok(!placedRead(ELEVENTH).some((p) => p.i === 7));
});

test("the eleventh script's flags, recorded (the design: 'record its flags')", () => {
  assert.deepEqual(holdMovesRead(ELEVENTH), [], "its opening hold sits at the station — nobody walks");
  assert.deepEqual(placedRead(ELEVENTH).map((p) => [p.i + 1, p.word]), [[2, "chart"], [5, "watch"]]);
  assert.deepEqual(walkRead(ELEVENTH).map((w) => [w.i + 1, w.way, w.said]), [[6, "in", "pushes the door wider and steps"], [10, "in", "comes into"]]);
  assert.deepEqual(revealSetRead(ELEVENTH, { figure: "the old patient in bed nine" }), { reveal: 12, spot: "corner", set: -1, target: 11 }, "no hold in room nine: its latest shot before the reveal is asked");
  assert.deepEqual(newsRead(ELEVENTH), []);
  assert.deepEqual(rules(simpleFaults(ELEVENTH, { ...ALL_ON, figure: "the old patient in bed nine" })), ["PLACED", "WALK", "REVEAL_SET"]);
});

test("REVEAL_SET holds once the spot is seen empty; a horror film's only; and the place's last hold is the one asked", () => {
  const set = TWELFTH.map((s, i) => (i === 4 ? { ...s, visual: "Valentina and Jamal stand still at bed nine, both looking at the dark corner opposite — empty, nothing in it — while the old patient's eyes stay locked on it." } : s));
  assert.equal(revealSetRead(set, { figure: FIG })!.set, 4);
  assert.ok(!rules(simpleFaults(set, { ...ALL_ON, figure: FIG })).includes("REVEAL_SET"));
  for (const words of ["The empty corner waits.", "The dark corner stands empty.", "The dark corner, empty.", "Nothing in the dark corner.", "The corner holds nothing."]) {
    const s = TWELFTH.map((x, i) => (i === 0 ? { ...x, visual: `${x.visual} ${words}` } : x));
    assert.equal(revealSetRead(s, { figure: FIG })!.set, 0, words);
  }
  // "the empty bed … the dark corner": the empty thing is the bed, never the spot
  const bed = TWELFTH.map((x, i) => (i === 3 ? { ...x, visual: "Valentina reaches past the empty bed toward the wall switch to light the dark corner." } : x));
  assert.equal(revealSetRead(bed, { figure: FIG })!.set, -1);
  // a film that is not horror is never asked it
  assert.ok(!rules(simpleFaults(TWELFTH, { ...ALL_ON, figure: FIG, plain: true })).includes("REVEAL_SET"));
});

/* ═════════ THE CUT: EXIT and POSITIONS ask for it ═════════ */

const HALL = "a quiet hospital ward corridor at night, fluorescent lights humming";
/** (acted-writer-round6c.test.ts's corridor, with the nurse's walk off taken away: nobody sees JAMAL go — EXIT) */
const CORRIDOR: Scene[] = [
  { where: HALL, beat: "hold", visual: "Valentina and Jamal sit at the nurses' station." },
  { where: HALL, visual: "Jamal taps a pen on the counter.", caption: "JAMAL: She hasn't moved an inch in three hours, I timed her on my break." },
  { where: HALL, solo: "VALENTINA", visual: "Valentina checks the chart by the door marked nine." },
  { where: HALL, solo: "VALENTINA", visual: "Valentina stops at the door marked nine, listening.", caption: "VALENTINA: Hello? Are you awake in there? It's only me, for the round." },
  { where: HALL, visual: "Jamal stands beside Valentina at the door.", caption: "JAMAL: I heard you call out, what is it, what did you see in there?" },
  { where: HALL, visual: "In the dark the old patient stands facing the wall." },
];

test("ON A CUT — EXIT asks for the going SAID in a line, never walked; a line that says where they go holds it", () => {
  const walked = exitFaults(CORRIDOR, { people: VJ });
  assert.deepEqual(rules(walked), ["EXIT"]);
  assert.match(walked[0].ask!, /its VISUAL shows JAMAL go out \(through the door/, "as before, unset");
  assert.deepEqual(exitFaults(CORRIDOR, { people: VJ, cut: false }), walked, "cut false: as before");
  const cut = exitFaults(CORRIDOR, { people: VJ, cut: true });
  assert.deepEqual(rules(cut), ["EXIT"]);
  assert.deepEqual(cut[0].shots, [1]);
  assert.equal(cut[0].why, walked[0].why);
  assert.match(cut[0].ask!, /^· JAMAL LEAVES UNSEEN — .*REWRITE shot 2 so that its line says where JAMAL is going/);
  assert.ok(cut[0].ask!.includes("JAMAL is not seen leaving: its VISUAL keeps JAMAL where the shot before left them, and the shots after it are without JAMAL"));
  assert.ok(!cut[0].ask!.includes("go out (through the door"), "never the walk");
  // a line that says where he is going holds it, on a cut — and as before, it did not
  const going = CORRIDOR.map((s, i) => (i === 1 ? { ...s, caption: "JAMAL: I'm going to the supply room for more gloves, back before the round." } : s));
  assert.deepEqual(exitFaults(going, { people: VJ, cut: true }), []);
  assert.deepEqual(rules(exitFaults(going, { people: VJ })), ["EXIT"]);
});

test("ON A CUT — POSITIONS keeps them where they were: no step is asked for", () => {
  const s: Scene[] = [{ visual: "Mei sits at the kitchen table.", where: "a kitchen" }, { visual: "Mei grips the door handle.", where: "a kitchen" }];
  const OM = ["MEI", "OMAR"];
  const walked = positionFaults(s, { people: OM });
  assert.deepEqual(rules(walked), ["POSITIONS"]);
  assert.ok(walked[0].ask!.includes("shows them get there first"));
  assert.deepEqual(positionFaults(s, { people: OM, cut: false }), walked);
  const cut = positionFaults(s, { people: OM, cut: true });
  assert.equal(cut[0].why, walked[0].why);
  assert.match(cut[0].ask!, /^· SOMEBODY IS SOMEWHERE ELSE WITH NO STEP TAKEN — /);
  assert.ok(cut[0].ask!.includes("so that it keeps them where they were and has them do what the shot needs from there"));
  assert.ok(!cut[0].ask!.includes("get there first"));
});

/* ═════════ HELD: in the ONE rewrite — heldFaults' `every.simple`, heldAsk, takeHeld ═════════ */

const heldOpts = { scenes: TWELFTH, figure: FIG, early: true, shows: true, threat: [TWELFTH[0].where], voices: true, truth: { idea: IDEA }, once: { people: VJ } };

test("heldFaults: `every.simple` adds the rules after every other; unset, null or every switch off — exactly as before", () => {
  const before = heldFaults({ ...heldOpts, every: { people: VJ, want: 13 } });
  assert.deepEqual(before, [], "the twelfth script passes every held check there was");
  assert.deepEqual(heldFaults({ ...heldOpts, every: { people: VJ, want: 13, simple: null } }), before);
  assert.equal(simpleRules({ horror: true, env: OFF }), null, "every switch off: no `simple` at all");
  const on = heldFaults({ ...heldOpts, every: { people: VJ, want: 13, simple: simpleRules({ horror: true, env: {} }) } });
  assert.deepEqual(on.map((f) => [f.rule, oneBased(f.shots)]), [["HOLD_MOVES", [1, 5]], ["PLACED", [2, 3, 9]], ["WALK", [1, 5, 12]], ["REVEAL_SET", [5]], ["NEWS_SAID", [9]]]);
  // the ONE rewrite asks the shots of all of them, each said by its own ask
  const asked = heldAsk({ idea: IDEA, figure: FIG, two: VJ, scenes: TWELFTH, faults: on, threat: heldOpts.threat });
  assert.deepEqual(oneBased(asked.shots), [1, 2, 3, 5, 9, 12]);
  for (const f of on) assert.ok(asked.ask.includes(f.ask!), f.rule);
  // …and a film that is not horror is never asked REVEAL_SET
  assert.ok(!rules(heldFaults({ ...heldOpts, plain: true, every: { people: VJ, simple: simpleRules({ horror: false, env: {} }) } })).includes("REVEAL_SET"));
  assert.equal(simpleRules({ horror: false, env: {} })!.revealSet, false);
});

test("takeHeld: each rule is its own region — and SOFT: a region that brings one in NEW is still taken", () => {
  const ROOM = "room nine";
  const s: Scene[] = [
    { where: ROOM, beat: "hold", visual: "Valentina and Jamal stand at bed nine, where the old patient lies rigid." },
    { where: ROOM, visual: "Jamal reads the numbers on the monitor beside bed nine.", caption: "JAMAL: Her pulse is steady, but she has not blinked once since we came on shift." },
    { where: ROOM, visual: "Valentina smooths the blanket over the old patient's still legs.", caption: "VALENTINA: Then let her rest. We will look in on her again at the next round." },
  ];
  const check = (x: Scene[]): HeldFault[] => simpleFaults(x, { placed: true, cut: true, plain: true });
  const faults = check(s);
  assert.deepEqual(faults.map((f) => [f.rule, f.shots]), [["PLACED", [1]]]);
  // the answer takes the monitor out — and walks Jamal in: a NEW WALK, read off words — the PLACED region is still taken
  const back = [{ shot: 2, visual: "Jamal hurries in and stops at bed nine, watching her still face.", caption: s[1].caption }];
  const took = takeHeld(s, back, { faults, speakers: VJ, check });
  assert.deepEqual(took.fixed, ["PLACED"]);
  assert.deepEqual(took.still, ["WALK"]);
  assert.equal(took.scenes[1].visual, back[0].visual);
  // …and a WALK fault is put right in its own region
  const walking = s.map((x, i) => (i === 1 ? { ...x, visual: back[0].visual } : x));
  const wf = check(walking);
  assert.deepEqual(rules(wf), ["WALK"]);
  const fixed = takeHeld(walking, [{ shot: 2, visual: "Jamal stands at bed nine beside Valentina, watching the old patient's still face.", caption: s[1].caption }], { faults: wf, speakers: VJ, check });
  assert.deepEqual([fixed.fixed, fixed.still], [["WALK"], []]);
  // (the pinned lines stay word for word: SOFT_RULES is joined, never rewritten; the regions are added after NOTE and CALLED)
  assert.ok(grammarSrc.includes('const SOFT_RULES: readonly HeldRule[] = ["ARRIVE", "AGAIN", "PROPS", "POSITIONS", "EXIT", "ABSENT", "NOTE", "CALLED"];\n'));
  assert.ok(grammarSrc.includes('export const SIMPLE_RULES: readonly HeldRule[] = ["HOLD_MOVES", "PLACED", "WALK", "REVEAL_SET", "NEWS_SAID"];\n(SOFT_RULES as HeldRule[]).push(...SIMPLE_RULES);'));
  assert.ok(grammarSrc.includes('...(["NOTE", "CALLED"] as const).map((r) => ({ rules: rules.filter((x) => x === r), at: o.faults.filter((f) => f.rule === r).flatMap((f) => f.shots) })),\n'));
  assert.ok(grammarSrc.includes("    ...SIMPLE_RULES.map((r) => ({ rules: rules.filter((x) => x === r), at: o.faults.filter((f) => f.rule === r).flatMap((f) => f.shots) })),\n  ].filter((g) => g.rules.length && g.at.length);"));
});

/* ═════════ WHAT THE WRITER IS TOLD ═════════ */

test("the hold's example moves nobody (ACTED_STILL_HOLDS) — swapped in the finished words; GRAMMAR_BEATS and GRAMMAR_BEATS_SHORT_HORROR untouched", () => {
  // the constants, byte for byte
  // (RAISED ON PURPOSE — the owner, 2026-12-06: "a patient back in bed is extremely specific yo … millions of films … all realms"
  //  — overfit audit §4.3; they were "135e6206dbf035aa" and "a2b10227083f926b" at round 15 (81718a04): the insert examples lost
  //  "an empty bed, a phone lying face-up" for keys, a cold cup and a coat, and the hold's example "she sits down on the edge of
  //  the bed" for "she sets her cup down on the table" — HOLD_EXAMPLE_WALKS changed with it, word for word)
  // (RAISED ON PURPOSE AGAIN — the owner, 2026-12-06: 'a patient back in bed is extremely specific yo … millions of films … all
  //  realms' — overfit audit §4.3, its review; they were "dce1e6a1d3db93c3" and "00b48e333e7916e8": the "reads" example was the
  //  nurse film's ("2:30"), now ("7:45"), and the short horror film's insert example was "the empty bed", now "a chair moved from
  //  where it was left")
  //  (…and 2026-12-06: its insert example "a clock on the wall" is now "a digital clock on the wall" — natural-lines.ts →
  //  CLOCKS_DIGITAL, the owner: "any clocks should be digital… tell this to the writer")
  assert.equal(sha(GRAMMAR_BEATS), "f2974f95037a0837");
  assert.equal(sha(GRAMMAR_BEATS_SHORT_HORROR), "9b262c97f9fcd24e");
  assert.ok(GRAMMAR_BEATS.includes(HOLD_EXAMPLE_WALKS) && GRAMMAR_BEATS_SHORT_HORROR.includes(HOLD_EXAMPLE_WALKS));
  assert.ok(!/\bbed\b/.test(GRAMMAR_BEATS), "no bed in any genre's beats");
  assert.ok(!/\bbed\b/.test(GRAMMAR_BEATS_SHORT_HORROR) && !GRAMMAR_BEATS.includes("2:30"), "nor in a short horror film's; nor the nurse film's hour");
  // (RAISED ON PURPOSE — the owner, 2026-12-06: 'a patient back in bed is extremely specific yo … millions of films … all realms' —
  //  overfit audit §4.3; it was "(one of them turns and walks to the door; she sits down on the edge of the bed)")
  assert.equal(HOLD_EXAMPLE_WALKS, "(one of them turns and walks to the door; she sets her cup down on the table)");
  // (RAISED ON PURPOSE — the owner, 2026-12-06: 'a patient back in bed is extremely specific yo … millions of films … all realms' —
  //  overfit audit §4.3; it was "(her hand tightens on the bed rail; he lifts …")
  assert.equal(HOLD_EXAMPLE_STILL, "(a hand tightens on what it holds; he lifts his eyes to the light; she turns her head toward the door) — a hold never moves anybody in, out of or across the place: they stay where the shot before left them");
  // both use sites: the whole beats (a film of thirteen) and the short horror film's (four)
  for (const shots of [13, 4]) {
    const b = grammarBrief(ACTED_BRIEF(LINE_IN_EVERY_SHOT_BUT_THE_LAST), { horror: true, ends: true, beats: true, restraint: true, button: true, shots });
    assert.ok(b.includes(HOLD_EXAMPLE_WALKS), `${shots}: the brief as grammarBrief makes it`);
    const still = simpleBrief(b, { stillHolds: true });
    assert.ok(!still.includes(HOLD_EXAMPLE_WALKS) && still.includes(`ONE slow thing is done ${HOLD_EXAMPLE_STILL}. Give "secs": 6 to 12.`), `${shots}: swapped where it is said`);
    assert.equal(still, b.split(HOLD_EXAMPLE_WALKS).join(HOLD_EXAMPLE_STILL), `${shots}: nothing else changes`);
  }
  // a comedy is told it too (its holds walk just the same)
  const comedy = grammarBrief(ACTED_BRIEF(SOME_SHOTS_SILENT), { horror: false, ends: true, beats: true, shots: 13 });
  assert.ok(simpleBrief(comedy, { stillHolds: true, twoSentences: true, horror: false }).includes(HOLD_EXAMPLE_STILL));
});

test("a horror line is TWO short sentences (ACTED_TWO_SENTENCES) — the breath Kling gives comes only at a full stop", () => {
  // (RAISED ON PURPOSE — the owner, 2026-12-06: "a patient back in bed is extremely specific yo" — overfit audit §4.3; its example
  //  was "The sheets on her bed are still warm. She was lying here a minute ago." — still 8 + 7 words)
  assert.equal(TWO_SENTENCES, "TWO SHORT SENTENCES — every line of this film is TWO short sentences with a full stop between them, about 6 to 9 words each and the 15 to 18 words the line has in all (\"I locked all the doors an hour ago. Now the back door is standing open.\") — never one long sentence strung together with commas: a voice takes its breath only at a full stop, and that silence between the two sentences is where the dread is. A line too short to split (a short question, a word called out) stays one.");
  // its own example keeps it: two sentences of 6 to 9 words, 15 to 18 in all
  const example = /\("([^"]+)"\)/.exec(TWO_SENTENCES)![1];
  const parts = example.split(/(?<=\.)\s+/).map((x) => x.split(/\s+/).length);
  assert.deepEqual(parts, [8, 7]);
  assert.ok(parts.every((k) => k >= 6 && k <= 9) && parts[0] + parts[1] >= 15 && parts[0] + parts[1] <= 18);
  const b = grammarBrief(ACTED_BRIEF(LINE_IN_EVERY_SHOT_BUT_THE_LAST), { horror: true, ends: true, beats: true, restraint: true, shots: 13 });
  const told = simpleBrief(b, { twoSentences: true, horror: true });
  assert.equal(told, `${b}${b.endsWith("\n") ? "" : "\n"}${TWO_SENTENCES}\n`, "said last, once");
  assert.equal(simpleBrief(b, { twoSentences: true, horror: false }), b, "a film that is not horror is not told it");
});

test("every switch off: the brief exactly as grammarBrief made it; a brief that is not an acted film's is never touched", () => {
  const b = grammarBrief(ACTED_BRIEF(LINE_IN_EVERY_SHOT_BUT_THE_LAST), { horror: true, ends: true, beats: true, restraint: true, shots: 13 });
  assert.equal(simpleBrief(b, { stillHolds: stillHoldsOn(OFF), twoSentences: twoSentencesOn(OFF), horror: true }), b);
  assert.equal(simpleBrief(b), b);
  const told = "\nReturn EXACTLY 5 scenes. Each scene = a VISUAL and a CAPTION (one natural sentence).\n";
  assert.equal(simpleBrief(told, { stillHolds: true, twoSentences: true, horror: true }), told);
});

test("the switches: each on unless 'off'", () => {
  const fns: Array<[string, (env?: Record<string, string | undefined>) => boolean]> = [
    ["ACTED_STILL_HOLDS", stillHoldsOn], ["ACTED_PLACED", placedOn], ["ACTED_ON_A_CUT", onACutOn], ["ACTED_REVEAL_SET", revealSetOn],
    ["ACTED_NEWS_SAID", newsSaidOn], ["ACTED_TWO_SENTENCES", twoSentencesOn], ["ACTED_CLOSED_BACK", closedBackOn],
  ];
  for (const [k, on] of fns) {
    assert.equal(on({}), true, `${k} on by default`);
    assert.equal(on({ [k]: "off" }), false, `${k}=off`);
    assert.equal(on({ [k]: " OFF " }), false, `${k}= OFF `);
    assert.equal(on({ [k]: "on" }), true, `${k}=on`);
  }
  assert.deepEqual(simpleRules({ horror: true, env: {} }), ALL_ON);
  assert.deepEqual(simpleRules({ horror: true, env: { ACTED_ON_A_CUT: "off" } }), { ...ALL_ON, cut: false });
  // (THE OVERFIT AUDIT, 2026-12-06 — §3.1, the owner: 'millions of films … all realms of generations and requests': PLACED, WALK
  //  and NEWS_SAID hold a horror film only, as REVEAL_SET did — a romance keeps "she walks in", a thriller its phone's text, a café
  //  romance its handed mug. HOLD_MOVES stays in every genre.)
  assert.deepEqual(simpleRules({ horror: false, env: {} }), { stillHolds: true, placed: false, cut: false, revealSet: false, newsSaid: false });
  assert.deepEqual(simpleRules({ env: {} }), { stillHolds: true, placed: false, cut: false, revealSet: false, newsSaid: false });
  const plainHeld = heldFaults({ ...heldOpts, plain: true, every: { people: VJ, want: 13, simple: simpleRules({ horror: false, env: {} }) } });
  for (const r of ["PLACED", "WALK", "NEWS_SAID", "REVEAL_SET"]) assert.ok(!rules(plainHeld).includes(r), `${r} is horror's only`);
});

/* ═════════ THE BOARD: a closed background (the engine line is film-dialogue.server.ts's — S3) ═════════ */

test("CLOSED_BACK — a near wall behind the two, never a corridor running away; a corridor is framed across, not down", () => {
  assert.equal(CLOSED_BACK, "Behind the two is a near wall, a window, a curtain or a shut door to one side — never a corridor or an open doorway running away behind them, and nobody else anywhere in the picture.");
  assert.equal(CLOSED_BACK_CORRIDOR, "They stand against one wall, framed across the corridor, not down it — and nobody else anywhere in the picture.");
  // (the place's words read and naming nobody but the two: "and nobody else anywhere in the picture")
  assert.equal(closedBackFor(TWELFTH[5].where, {}, { scene: TWELFTH[5].visual }), CLOSED_BACK_CORRIDOR, "the ward corridor: the two walking, nobody else");
  assert.equal(closedBackFor("a long hospital hallway", {}, { scene: "Mei and Omar stand by the fire door." }), CLOSED_BACK_CORRIDOR);
  // the eleventh film's station and room nine: "the nurses' station" and "a patient room" are places, not people
  assert.equal(closedBackFor(ELEVENTH[0].where, {}, { scene: ELEVENTH[0].visual }), CLOSED_BACK_CORRIDOR, "Valentina and Jamal sit at the nurses' station");
  assert.equal(closedBackFor(ELEVENTH[5].where, {}, { scene: ELEVENTH[5].visual }), CLOSED_BACK, "the empty bed in room nine");
  assert.equal(closedBackFor(TWELFTH[0].where, { ACTED_CLOSED_BACK: "off" }), "");
  assert.equal(closedBackFor(TWELFTH[0].where, { ACTED_CLOSED_BACK: "off" }, { scene: TWELFTH[5].visual }), "");
});

/* THE REVIEW OF S4 (2026-12-05): the twelfth film's room nine is drawn WITH the old patient in bed nine — shots 1 to 5 and the
 * gate's bed reads need her there — and a forest, a dock, a street have no wall to stand the two against. */
const WITH_LOOKS = (visual: string): string => `${visual} (Who else is in it, as the story describes them: THE OLD PATIENT IN BED NINE, an elderly woman, thin and silver-haired, lying rigid in a hospital gown, her eyes never blinking as she stares at the dark corner of her room.)`;

test("CLOSED_BACK — room nine with its patient keeps her: the wall, never 'nobody else'", () => {
  assert.equal(CLOSED_BACK_BEHIND, "Behind the two is a near wall, a window, a curtain or a shut door to one side — never a corridor or an open doorway running away behind them.");
  assert.equal(CLOSED_BACK_CORRIDOR_ACROSS, "They stand against one wall, framed across the corridor, not down it.");
  assert.ok(CLOSED_BACK.startsWith(CLOSED_BACK_BEHIND.slice(0, -1)) && CLOSED_BACK_CORRIDOR.startsWith(CLOSED_BACK_CORRIDOR_ACROSS.slice(0, -1)));
  // the board's room-nine picture, as film-dialogue.server.ts tells it (withLooks): and as its own words alone
  const room = closedBackFor(TWELFTH[0].where, {}, { scene: WITH_LOOKS(TWELFTH[0].visual) });
  assert.equal(room, CLOSED_BACK_BEHIND);
  assert.ok(!/nobody else/.test(room));
  assert.equal(closedBackFor(TWELFTH[0].where, {}, { scene: TWELFTH[0].visual }), CLOSED_BACK_BEHIND, "the old patient in bed nine lies rigid");
  // every shot of room nine that names her keeps her ("the old patient's wrist", "the woman does not react", her eyes)
  for (const i of [1, 2, 3, 4]) assert.equal(closedBackFor(TWELFTH[i].where, {}, { scene: TWELFTH[i].visual }), CLOSED_BACK_BEHIND, `shot ${i + 1}`);
  // "Who else is in it" alone is enough; an animal; a busy place; "two nurses" are the two themselves
  assert.equal(closedBackFor("a kitchen", {}, { scene: WITH_LOOKS("Mei and Omar stand at the sink.") }), CLOSED_BACK_BEHIND);
  assert.equal(closedBackFor("a farmhouse kitchen", {}, { scene: "Mei and Omar talk while the old dog sleeps by the stove." }), CLOSED_BACK_BEHIND);
  assert.equal(closedBackFor("a crowded bar on a Friday night", {}, { scene: "Mei and Omar lean on the counter." }), CLOSED_BACK_BEHIND);
  assert.equal(closedBackFor("a wedding reception hall", {}, { scene: "Mei and Omar stand by the cake." }), CLOSED_BACK_BEHIND);
  assert.equal(closedBackFor("a busy hospital corridor", {}, { scene: "Mei and Omar stand by the doors." }), CLOSED_BACK_CORRIDOR_ACROSS);
  assert.equal(closedBackFor("a staff room", {}, { scene: "Valentina and Jamal, the two night nurses, drink their coffee." }), CLOSED_BACK);
  // the place's words not given: nobody-else is never said
  assert.equal(closedBackFor(TWELFTH[0].where, {}), CLOSED_BACK_BEHIND, "room nine, its words not given");
  assert.equal(closedBackFor(TWELFTH[5].where, {}), CLOSED_BACK_CORRIDOR_ACROSS, "the corridor, its words not given");
  assert.equal(closedBackFor(TWELFTH[0].where, {}, { scene: "" }), CLOSED_BACK, "drawn from its WHERE alone");
  // the caller's own word of who else is there (sceneParts.whoElse; the thing drawn in it) — "" or false is nobody
  assert.equal(closedBackFor(TWELFTH[5].where, {}, { scene: TWELFTH[5].visual, others: "Who else is in it, as the story describes them: a night porter." }), CLOSED_BACK_CORRIDOR_ACROSS);
  assert.equal(closedBackFor("the attic", {}, { scene: "Mei and Omar stand under the beam.", others: true }), CLOSED_BACK_BEHIND, "the thing is drawn in it");
  assert.equal(closedBackFor("the attic", {}, { scene: "Mei and Omar stand under the beam.", others: "" }), CLOSED_BACK);
  assert.equal(closedBackFor("the attic", {}, { scene: "Mei and Omar stand under the beam.", others: false }), CLOSED_BACK);
  assert.equal(closedBackFor("the attic", {}, { scene: "Mei and Omar back away from the werewolf." }), CLOSED_BACK_BEHIND);
});

test("CLOSED_BACK — a place in the open air (or a car) is told nothing; the place's first phrase decides", () => {
  for (const where of ["a forest clearing at dusk", "the lake dock at night", "a wooden dock on the lake", "a rain-soaked city street", "a hospital parking lot", "the woods behind the cabin", "a quiet beach", "the backyard", "the porch outside the cabin", "inside the parked car", "a rooftop at night", "an empty field", "outside the house", "the rocks below the lighthouse at dawn, grey sea"]) {
    assert.equal(closedBackFor(where, {}, { scene: "Mei and Omar stand together." }), "", where);
    assert.equal(closedBackFor(where), "", `${where} (no scene)`);
  }
  for (const where of ["a cabin at the lake", "a cabin in the woods", "the lake house", "the kitchen of a farmhouse by the river", "the corridor outside room nine", "a bar on a busy street", "a narrow seaside hotel hallway with patterned carpet", "inside a small tent by a dark lake at night"]) {
    assert.notEqual(closedBackFor(where, {}, { scene: "Mei and Omar stand together." }), "", where);
  }
  assert.equal(closedBackFor("the corridor outside room nine", {}, { scene: "Mei and Omar stand together." }), CLOSED_BACK_CORRIDOR);
  assert.equal(closedBackFor("a narrow seaside hotel hallway with patterned carpet", {}, { scene: "Omar and Mei stand by the brass ice machine." }), CLOSED_BACK_CORRIDOR);
  // (a saved script's honeymoon suite: the manager is in the picture)
  assert.equal(closedBackFor("room 214, a honeymoon suite", {}, { scene: "Mei steps into room 214 ahead of the manager, eyes wide at Omar beside the bed." }), CLOSED_BACK_BEHIND);
});

/* ═════════ THE ENGINE'S WIRING (film-engine.server.ts — read off its source) ═════════ */

test("the engine: the rules ride `every` in the ONE held rewrite; the caption block is said through simpleBrief; nothing pinned is moved", () => {
  assert.ok(engine.includes('import { simpleBrief, simpleRules, stillHoldsOn, twoSentencesOn } from "./acted-grammar";'));
  assert.ok(engine.includes("    const simple = simpleRules({ horror: horrorHeld });\n    const every = { people: "));
  assert.ok(engine.includes("want: scenes, at: shortAt, ...(simple ? { simple } : {}) };"), "no `simple` key at all with every switch off");
  // the held call itself is as it was (pinned by acted-writer-round6c and acted-round6-writer)
  assert.ok(engine.includes("...(once ? { once } : {}), ...(everyOn ? { every } : {}), ...(horrorHeld ? {} : { plain: true }) });"));
  assert.equal((engine.match(/heldAsks\+\+/g) || []).length, 2, "no new ask: the same ONE rewrite");
  // the caption block: grammarBrief's call as it was, then simpleBrief, used where captionLine was
  assert.ok(engine.includes("    : captionWritten;\n  // (THE SHOT GATE'S WRITER RULES, said"));
  assert.ok(engine.includes("  const captionSaid = acted && grammar.on ? simpleBrief(captionLine, { stillHolds: grammar.beats && stillHoldsOn(), twoSentences: twoSentencesOn(), horror: tmpl.key === \"horror\" }) : captionLine;"));
  assert.equal(engine.split("    captionSaid +\n").length - 1, 2, "the whole film's brief and each part's");
  assert.equal(engine.split("    captionLine +\n").length - 1, 0);
  // the log still says the round-11 checks side by side, and what the new ones held
  assert.ok(engine.includes('noteReadOn() ? "every found note read" : "", callHeardOn() ? "no call nobody made" : "", countHeldOn()'));
  assert.ok(engine.includes('simple?.stillHolds ? "every hold still" : "", simple?.placed ? "every thing in its place\'s first shot" : "", simple?.cut ? "nobody walked in or out" : "", simple?.newsSaid ? "no news on a screen" : ""'));
});
