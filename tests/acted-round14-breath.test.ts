/* ROUND 14 · S3 · P5 — A HORROR LINE IS GIVEN A SECOND OF HELD LOOK (ACTED_BREATH).
 * The eleventh film, "The Woman Who Wouldn't Blink", 2026-12-05: 58 s where 1:15 was asked. The ledger (scratchpad
 * r14/FINDING-length.txt): the engine says a 15-word line in about 3.5 s, and every spoken take was cut 0.12 s before its first
 * word and 0.45 s after its last (clip-trim.ts LEAD_PAD, TAIL_KEEP) — line, cut, line, cut, and no look held on anybody.
 *
 * In a horror film a spoken take that was heard NOT to talk on after its line, and is not the film's last shot, keeps a second
 * after its last word and 0.3 s before its first: acting time already in the take — never padding, no frame frozen or repeated;
 * a take with less quiet than that keeps what it has. Never a take that talked on (its tail is gated and cut as before), never a
 * chained take's lead (played fast, as before), never a wordless shot (kept whole), never a re-rolled shot.
 * Pure pieces by their values; the engine by its source text. Nothing is filmed, heard or read here. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LEAD_PAD, LEAD_PAD_HELD, TAIL_KEEP, TAIL_KEEP_HELD, TAIL_KEEP_LAST, breathOn, parseSilences, planClipTrim, planFromWords, plannedSeconds } from "../app/lib/clip-trim.ts";
// (S4 — what the review of S3 asked for: the real reason beside the trim's one line, and the line's ending heard)
import { breathWhy } from "../app/lib/clip-trim.ts";
import { lineEndHeard, talksOn } from "../app/lib/acted-picture.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ENG = fs.readFileSync(path.join(root, "app", "lib", "film-dialogue.server.ts"), "utf8").replace(/\r\n/g, "\n");
const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
const near = (a: number, b: number, why = ""): void => assert.ok(Math.abs(a - b) < 1e-6, `${why} ${a} ≠ ${b}`);

/** a 7-second take: 1.22 s of quiet, the line to 4.49 s, quiet to the end */
const RUNS = parseSilences("silence_start: 0\nsilence_end: 1.22 | silence_duration: 1.22\nsilence_start: 4.49\nsilence_end: 7.03 | silence_duration: 2.54");
const DUR = 7.04;
const HELD = { tailKeep: TAIL_KEEP_HELD, leadPad: LEAD_PAD_HELD };
/** …and its heard words: the first at 1.30 s, the last ending at 4.45 s */
const WORDS = [{ start: 1.3, end: 1.6 }, { start: 1.7, end: 2.4 }, { start: 2.5, end: 4.45 }];

test("the switch and the numbers: ACTED_BREATH on unless off; a second after the last word, 0.3 s before the first — the old ones untouched", () => {
  assert.equal(breathOn({}), true);
  assert.equal(breathOn({ ACTED_BREATH: "on" }), true);
  assert.equal(breathOn({ ACTED_BREATH: "off" }), false);
  assert.equal(breathOn({ ACTED_BREATH: " OFF " }), false);
  assert.equal(TAIL_KEEP_HELD, 1.0);
  assert.equal(LEAD_PAD_HELD, 0.3);
  assert.deepEqual([TAIL_KEEP, LEAD_PAD, TAIL_KEEP_LAST], [0.45, 0.12, 1.0], "as they were");
});

test("planClipTrim · without the held tail every plan is as it was; with it — a second after the line, 0.3 s before it", () => {
  const plain = planClipTrim(RUNS, DUR, { chained: false });
  near(plain.cutHead, 1.22 - LEAD_PAD); near(plain.endAt, 4.49 + TAIL_KEEP);
  assert.deepEqual([plain.retime, plain.holdEnd], [null, 0]);
  const held = planClipTrim(RUNS, DUR, { chained: false, ...HELD });
  near(held.cutHead, 1.22 - LEAD_PAD_HELD); near(held.endAt, 4.49 + TAIL_KEEP_HELD);
  assert.deepEqual([held.retime, held.holdEnd], [null, 0]);
  // what the look gains: 0.55 s after the line and 0.18 s before it — 0.73 s a take, nothing frozen (no hold of a last frame)
  near(plannedSeconds(held) - plannedSeconds(plain), 0.73);
  // unset, null-ish or zero: exactly the plan before
  for (const how of [{ chained: false }, { chained: false, tailKeep: undefined, leadPad: undefined }, { chained: false, tailKeep: 0, leadPad: 0 }]) assert.deepEqual(planClipTrim(RUNS, DUR, how), plain);
  // each by itself
  near(planClipTrim(RUNS, DUR, { chained: false, tailKeep: TAIL_KEEP_HELD }).cutHead, plain.cutHead);
  near(planClipTrim(RUNS, DUR, { chained: false, tailKeep: TAIL_KEEP_HELD }).endAt, held.endAt);
  near(planClipTrim(RUNS, DUR, { chained: false, leadPad: LEAD_PAD_HELD }).endAt, plain.endAt);
  near(planClipTrim(RUNS, DUR, { chained: false, leadPad: LEAD_PAD_HELD }).cutHead, held.cutHead);
});

test("planClipTrim · it is the take's own time: a take with less quiet than a second keeps what it has — never longer than the take", () => {
  // the line ends 0.6 s before the take does
  const short = parseSilences("silence_start: 0\nsilence_end: 1.22 | silence_duration: 1.22\nsilence_start: 6.44\nsilence_end: 7.03 | silence_duration: 0.59");
  const held = planClipTrim(short, DUR, { chained: false, ...HELD });
  assert.equal(held.endAt, DUR);
  assert.equal(held.holdEnd, 0, "no frame is held or repeated to make it up");
  near(planClipTrim(short, DUR, { chained: false }).endAt, 6.44 + TAIL_KEEP);
  // no quiet after the line at all: nothing to keep, nothing cut
  const none = parseSilences("silence_start: 0\nsilence_end: 1.22 | silence_duration: 1.22");
  assert.equal(planClipTrim(none, DUR, { chained: false, ...HELD }).endAt, DUR);
});

test("planClipTrim · never a chained take's retimed lead, never the film's last shot", () => {
  // a take that continues the one before: its lead-in is played fast exactly as before — only its tail is held
  const chained = planClipTrim(RUNS, DUR, { chained: true });
  const chainedHeld = planClipTrim(RUNS, DUR, { chained: true, ...HELD });
  assert.deepEqual(chainedHeld.retime, chained.retime);
  assert.equal(chainedHeld.cutHead, 0);
  near(chainedHeld.retime!.leadEnd, 1.22 - LEAD_PAD, "the old pad");
  near(chainedHeld.endAt, 4.49 + TAIL_KEEP_HELD);
  // the film's last shot holds its own beat: handed the held numbers, its plan is the last shot's plan
  assert.deepEqual(planClipTrim(RUNS, DUR, { chained: false, last: true, ...HELD }), planClipTrim(RUNS, DUR, { chained: false, last: true }));
  assert.deepEqual(planClipTrim(RUNS, DUR, { chained: true, last: true, ...HELD }), planClipTrim(RUNS, DUR, { chained: true, last: true }));
});

test("the words-based path beside it: the same held tail and pad, still only where the measured quiet backs them up", () => {
  const plain = planFromWords(WORDS, RUNS, DUR, { chained: false })!;
  near(plain.cutHead, 1.3 - LEAD_PAD); near(plain.endAt, 4.45 + TAIL_KEEP);
  const held = planFromWords(WORDS, RUNS, DUR, { chained: false, ...HELD })!;
  near(held.cutHead, 1.3 - LEAD_PAD_HELD); near(held.endAt, 4.45 + TAIL_KEEP_HELD);
  assert.deepEqual(planFromWords(WORDS, RUNS, DUR, { chained: false, tailKeep: undefined, leadPad: undefined }), plain);
  // sound the timer did not write down after the line (no measured quiet there): no plan from the words, held or not — as before
  const loud = parseSilences("silence_start: 0\nsilence_end: 1.22 | silence_duration: 1.22");
  assert.equal(planFromWords(WORDS, loud, DUR, { chained: false, ...HELD }), null);
  assert.equal(planFromWords(WORDS, loud, DUR, { chained: false }), null);
  // a chained take: its lead as before
  assert.deepEqual(planFromWords(WORDS, RUNS, DUR, { chained: true, ...HELD })!.retime, planFromWords(WORDS, RUNS, DUR, { chained: true })!.retime);
});

/* ═════ THE ENGINE ═════ */

test("the engine · the trim: held only for a take the film asked it of, heard NOT to talk on, never the last shot — handed to the one plan", () => {
  assert.ok(ENG.includes("import { LEAD_PAD_HELD, TAIL_KEEP_HELD, breathOn } from \"./clip-trim\";\n"));
  // asked on the one thing of the shot its trim is already handed
  assert.ok(ENG.includes("const holdBreath = (talked: { on: boolean; breath?: boolean }): void => { talked.breath = true; };\n"));
  assert.ok(ENG.includes("talked?: { on: boolean; voice?: boolean; breath?: boolean; held?: boolean } }): Promise<string> {\n"));
  // decided AFTER the take was heard for talking on (talksOn / voiceRanOn) and after its end cap — and it answers `held`
  const fn = ENG.slice(ENG.indexOf("async function trimClip(rawPath: string,"), ENG.indexOf("async function gateClipVoice("));
  const talks = fn.indexOf("if (voiceGateOn() && opts.line && words && opts.talked) opts.talked.on = talksOn(");
  const cap = fn.indexOf("if (cut != null) { endCap = cut + TAIL_KEEP;", talks);
  const held = fn.indexOf("  const held = opts.talked?.breath === true && !opts.talked.on && !opts.last && voiceGateOn() && !!opts.line && !!words && endCap == null;\n  if (held && opts.talked) opts.talked.held = true;\n", cap);
  const call = fn.indexOf("  const t = await trimTrailingSilence(rawPath, { ...opts, words, ...(endCap != null ? { endCap } : {}), ...(held ? { held: true } : {}) });\n", held);
  assert.ok(talks > 0 && cap > talks && held > cap && call > held, "in order");
  assert.equal(count(fn, "trimTrailingSilence("), 1, "the one call");
  // a shot nobody speaks in is kept whole before any of it
  assert.ok(fn.indexOf("if (opts.silent) return rawPath;") < talks);
  // the plan: the held numbers only when held — else nothing more is handed over
  assert.ok(ENG.includes("/** ROUND 14 — a horror line's held look (trimClip, ACTED_BREATH): TAIL_KEEP_HELD after the last word, LEAD_PAD_HELD before the first */ held?: boolean } = {}): Promise<{ path: string; shift: number }> {"));
  assert.ok(ENG.includes("    const how = { chained: !!opts.chained, last: !!opts.last, ...(opts.held ? { tailKeep: TAIL_KEEP_HELD, leadPad: LEAD_PAD_HELD } : {}) };\n"));
  assert.ok(ENG.includes("const heardPlan = (opts.words && planFromWords(opts.words, measured, dur, how)) || planClipTrim(measured, dur, how);"), "both paths, the same `how`");
  assert.equal(count(ENG, "TAIL_KEEP_HELD, leadPad: LEAD_PAD_HELD"), 1);
});

test("the engine · the film: only a horror film's spoken take, never its last shot — asked beside the pinned calls, which stand word for word", () => {
  const ask = ENG.indexOf("    const breathHere = grammar.restraint && breathOn() && !silent && !sing && i !== treatment.scenes.length - 1;\n    const talked = { on: false };\n    if (breathHere) holdBreath(talked);\n    const trimmed = await trimClip(rawPath, { chained, last: i === treatment.scenes.length - 1, moves: clipMoves(prompt), silent, keepHead: clipHearsFirst(prompt), keepTail: clipEndsOnChange(prompt), sounds: namesSound(scene.visual), talked, ...(silent || sing || turnB ? {} : { line }) });\n    const dry = await guardTakeCut(trimmed, {");
  assert.ok(ask > 0);
  // what the trim did with it, in one line
  const said = ENG.indexOf("    if (breathHere) console.log(`[testmovie] shot ${i + 1}: a horror line — ${\"held\" in talked && talked.held === true ? `its look is HELD: up to ${TAIL_KEEP_HELD} s of the take kept after its last word", ask);
  assert.ok(said > ask && said < ENG.indexOf("    // A CREATURE'S LINES get its creature chain", ask));
  // a second take of the same shot is trimmed as its first was: the sighting's, and the one made again for a grin
  assert.ok(ENG.includes("          const talkedAgain = { on: false };\n          // (ROUND 14 · S3 — ACTED_BREATH: trimmed as its first take was — the look held, where the film asks it)\n          if (breathHere) holdBreath(talkedAgain);\n          const trimmedAgain = await trimClip(againRaw, {"));
  assert.ok(ENG.includes("          const talkedFirm = { on: false };\n          if (breathHere) holdBreath(talkedFirm);\n          const trimmedFirm = await trimClip(firmRaw, {"));
  assert.equal(count(ENG, "if (breathHere) holdBreath("), 3);
  assert.equal(count(ENG, "holdBreath("), 3, "nowhere else");
  // the switch off: breathHere is false — holdBreath is never called, `talked` is the object it always was, trimClip's `held`
  // is false and nothing more reaches the plan
  assert.equal(count(ENG, "breathOn()"), 1);
  // a re-rolled shot hands the trim no `talked`: never held (tests/acted-staging.test.ts pins the line)
  assert.ok(ENG.includes("return trimClip(rawPath, { chained, last: !!opts.last, moves: clipMoves(prompt), silent: clipSilent(prompt), keepHead: clipHearsFirst(prompt), keepTail: clipEndsOnChange(prompt) });"));
});

/* ═════ S4 — THE REVIEW OF S3: three findings, each behind ACTED_BREATH (none is reached where no look is asked to be held) ═════ */

test("the review · 5 — the dead-tail guard stands on the lead end as LEAD_PAD gives it: a two- or three-word line is never SHORTER when held", () => {
  // quiet to 1.0 s, a short line to 1.8 s, quiet to the end of a 5 s take. Plain: 1.8 is not a second past the lead's end
  // (1.0 − 0.12 = 0.88), so its tail is left whole. Held, the guard moved with the pad (1.0 − 0.3 = 0.7): the tail was cut at 2.8 s
  // — the held take 2.1 s long, the plain one 4.12.
  const short = parseSilences("silence_start: 0\nsilence_end: 1.0 | silence_duration: 1.0\nsilence_start: 1.8\nsilence_end: 5.0 | silence_duration: 3.2");
  const plain = planClipTrim(short, 5, { chained: false });
  const held = planClipTrim(short, 5, { chained: false, ...HELD });
  near(plain.cutHead, 1.0 - LEAD_PAD); assert.equal(plain.endAt, 5);
  near(held.cutHead, 1.0 - LEAD_PAD_HELD);
  assert.equal(held.endAt, 5, "as plain: the tail whole (it was 2.8)");
  assert.ok(plannedSeconds(held) > plannedSeconds(plain));
  // the words-based path beside it
  // (RAISED ON PURPOSE — the owner, 2026-12-06: "millions of films … all realms" — overfit audit §4.4; it was "the same" — both
  //  left the tail whole (5 s), a two-word line standing ~3 s silent. Read off HEARD words the guard is TAIL_GUARD_HEARD (0.4 s):
  //  both are cut, each by its own tail — and the held one is still never the shorter.)
  const words = [{ start: 1.0, end: 1.35 }, { start: 1.4, end: 1.8 }];
  const wordsHeld = planFromWords(words, short, 5, { chained: false, ...HELD })!.endAt, wordsPlain = planFromWords(words, short, 5, { chained: false })!.endAt;
  near(wordsPlain, 1.8 + TAIL_KEEP); near(wordsHeld, 1.8 + TAIL_KEEP_HELD);
  assert.ok(wordsHeld > wordsPlain);
  // just past the guard, both are cut — each by its own tail
  const longer = parseSilences("silence_start: 0\nsilence_end: 1.0 | silence_duration: 1.0\nsilence_start: 1.95\nsilence_end: 5.0 | silence_duration: 3.05");
  near(planClipTrim(longer, 5, { chained: false }).endAt, 1.95 + TAIL_KEEP);
  near(planClipTrim(longer, 5, { chained: false, ...HELD }).endAt, 1.95 + TAIL_KEEP_HELD);
  // every lead-in and every place the last quiet starts: held is the plain plan's cut-or-not, and never the shorter of the two
  for (const lead of [0, 0.36, 0.5, 1.0, 1.22, 1.6, 2.4]) for (const tail of [1.2, 1.7, 1.8, 1.89, 1.95, 2.2, 2.6, 3.4, 4.49, 6.0, 6.8]) for (const chained of [false, true]) {
    if (tail <= lead + 0.1) continue;
    const runs = parseSilences(`${lead > 0 ? `silence_start: 0\nsilence_end: ${lead} | silence_duration: ${lead}\n` : ""}silence_start: ${tail}\nsilence_end: 7.03 | silence_duration: ${(7.03 - tail).toFixed(2)}`);
    const p = planClipTrim(runs, DUR, { chained }), h = planClipTrim(runs, DUR, { chained, ...HELD });
    assert.equal(h.endAt < DUR, p.endAt < DUR, `lead ${lead}, tail ${tail}, chained ${chained}: the tail is cut for both or for neither`);
    assert.ok(plannedSeconds(h) >= plannedSeconds(p) - 1e-9, `lead ${lead}, tail ${tail}, chained ${chained}: ${plannedSeconds(h)} < ${plannedSeconds(p)}`);
  }
  // with no held numbers nothing moved: the plans pinned above, and the last shot's own (its quiet test stands on the same lead end)
  assert.deepEqual(planClipTrim(short, 5, { chained: false, last: true, ...HELD }), planClipTrim(short, 5, { chained: false, last: true }));
  assert.deepEqual(planClipTrim(RUNS, DUR, { chained: false, tailKeep: 0, leadPad: 0 }), planClipTrim(RUNS, DUR, { chained: false }));
});

test("the review · 6 — held only where the line's LAST written word was heard: 'did not talk on' is not taken from a take whose ending nobody timed", () => {
  const heard = (s: string, from = 1): Array<{ word: string; start: number; end: number }> => s.split(" ").map((w, k) => ({ word: w, start: from + k * 0.3, end: from + k * 0.3 + 0.25 }));
  // the line heard from its first written word to its last: its ending is known — and it did not talk on
  const LINE = "She can't have gone far, not on her own.";
  assert.equal(lineEndHeard(heard(LINE), LINE), true);
  assert.equal(talksOn(heard(LINE), LINE), false);
  // a last word the timer wrote its own way (the seventh film's "Keralipa" → "Carol Lipa"): talksOn says false here too — the
  // same answer, for a take whose ending is NOT known
  const NAME = "Look at that door, Keralipa.";
  assert.equal(talksOn(heard("Look at that door Carol Lipa"), NAME), false);
  assert.equal(lineEndHeard(heard("Look at that door Carol Lipa"), NAME), false);
  // words that are not this line, no words, none at all
  assert.equal(lineEndHeard(heard("Something else entirely was said here"), NAME), false);
  assert.equal(lineEndHeard([], NAME), false);
  assert.equal(lineEndHeard(null, NAME), false);
  assert.equal(lineEndHeard(undefined, NAME), false);
  // THE ENGINE: asked after the take was heard for talking on and its end cap set, straight before the pinned `held` line —
  // the film's ask is taken back, and why is left on `talked` for the shot's line
  assert.ok(ENG.includes("import { lineEndHeard } from \"./acted-picture\";\n"));
  const fn = ENG.slice(ENG.indexOf("async function trimClip(rawPath: string,"), ENG.indexOf("async function gateClipVoice("));
  const cap = fn.indexOf("if (cut != null) { endCap = cut + TAIL_KEEP;");
  const back = fn.indexOf("  if (opts.talked?.breath === true && !opts.talked.on && voiceGateOn() && opts.line && words && !lineEndHeard((words as Array<TimedWord & { word?: string }>).map((w) => ({ word: String(w.word || \"\"), start: w.start, end: w.end })), opts.line)) {\n    opts.talked.breath = false;\n    Object.assign(opts.talked, { unheard: true });\n  }\n  const held = opts.talked?.breath === true && !opts.talked.on && !opts.last && voiceGateOn() && !!opts.line && !!words && endCap == null;\n", cap);
  assert.ok(cap > 0 && back > cap, "after the end cap, and the pinned line straight after it");
  assert.equal(count(ENG, "lineEndHeard("), 1);
  assert.equal(count(ENG, "opts.talked.breath = false;"), 1);
  // not asked (no `breath`), a take that talked on, the gate off, no line, no words: the condition is false — nothing is set
  // and the pinned line decides exactly as it did; the switch off: `breath` is never handed in (holdBreath is not called)
});

test("the review · 7 — the trim's one line names the real reason: two speak; the voice gate is off; the line's ending unheard; the take keeps its whole tail", () => {
  // where the line above it is right as it stands, nothing more is said
  assert.equal(breathWhy({ held: true }), "");
  assert.equal(breathWhy({ on: true }), "");
  assert.equal(breathWhy({}), "", "not held, did not talk on, one speaker, the gate on, the ending heard or no words at all: 'its words were not heard back'");
  // the three cases the review found, and the one follow-up 6 adds
  assert.equal(breathWhy({ two: true }), "no held look because TWO speak in this shot: its trim is never handed their joined line, so nothing says the take did not talk on");
  assert.equal(breathWhy({ gateOff: true }), "no held look because the voice gate is off (ACTED_VOICE_GATE): no take is heard for talking on");
  assert.equal(breathWhy({ unheard: true }), "no held look because the line's last written word was not heard as written: nothing says where the line ends");
  assert.equal(breathWhy({ held: true, wholeTail: true }), "the take keeps its WHOLE tail (it ends on a change of its place): nothing after its line is cut, so more than the held second is there");
  assert.equal(breathWhy({ on: true, wholeTail: true }), "the take talked on after its line and keeps its WHOLE tail (it ends on a change of its place): gated to the line, never ended early");
  // one reason, the nearest cause first: two speakers (no line is handed over at all), then the gate, then the ending
  assert.equal(breathWhy({ two: true, gateOff: true, unheard: true }), breathWhy({ two: true }));
  assert.equal(breathWhy({ gateOff: true, unheard: true }), breathWhy({ gateOff: true }));
  assert.equal(breathWhy({ wholeTail: true }), "", "kept whole, not held, did not talk on: the line above says why no look was held");
  // THE ENGINE: a line of its own straight after the pinned one — which is left word for word
  const pinned = ENG.indexOf("    if (breathHere) console.log(`[testmovie] shot ${i + 1}: a horror line — ${\"held\" in talked && talked.held === true ? `its look is HELD: up to ${TAIL_KEEP_HELD} s of the take kept after its last word");
  const real = ENG.indexOf("    const breathReal = breathHere ? breathWhy({ held: \"held\" in talked && talked.held === true, on: talked.on, two: !!turnB, gateOff: !voiceGateOn(), wholeTail: clipEndsOnChange(prompt), unheard: \"unheard\" in talked && talked.unheard === true }) : \"\";\n    if (breathReal) console.log(`[testmovie] shot ${i + 1}: a horror line — more exactly than the line above: ${breathReal}`);\n", pinned);
  assert.ok(pinned > 0 && real > pinned && real < ENG.indexOf("    // A CREATURE'S LINES get its creature chain", pinned));
  assert.ok(ENG.slice(pinned, real).includes(": talked.on ? \"its take talked on after the line: ended a breath after it and gated, as before — no held look\" : \"no held look: its words were not heard back, so it is trimmed as before\"}`);\n"), "the pinned line whole");
  assert.ok(ENG.includes("import { breathWhy } from \"./clip-trim\";\n"));
  assert.equal(count(ENG, "breathWhy("), 1);
  // only where the film asked the trim to hold the look: the switch off, a wordless or a sung shot, the last shot — no line at all
  assert.ok(ENG.includes("    const breathHere = grammar.restraint && breathOn() && !silent && !sing && i !== treatment.scenes.length - 1;\n"));
});
