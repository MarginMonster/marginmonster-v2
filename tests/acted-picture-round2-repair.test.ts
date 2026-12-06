/* THE SEVENTH FILM'S PICTURES AND SOUND — THE REPAIR (2026-12-02, acted-picture.ts + film-dialogue.server.ts). Each test is one
 * review finding, reproduced on the reviewers' own inputs: the seventh film's measured shot 3 (its mix's levels and words, as
 * in tests/acted-picture-round2-sound.test.ts), its shot 9 with the reveal's opening sound laid after it (the mix's real
 * levels, every 0.05 s), the synthetic edges of probe p2, the carried ask's ladder, a place whose scene names somebody else.
 * Every behaviour is behind the round's own switches (ACTED_VOICE_GATE, ACTED_PLACE_CARRY, ACTED_FACTS_FIRST,
 * ACTED_REVEAL_TOWARD): with them off, nothing here runs. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { STANDS_NOTE, revealPart } from "../app/lib/acted-staging.ts";
import {
  EDGE_UNHEARD, LIMITER_DELAY, MOMENT_STAGED, SPLIT_DELAY, TALK_BACK_LOOK, WHO_ELSE_LEAD, bestPlaceTry, gateCanMatch, gateMixFilter, gateVolume, lineEdges,
  lineSpanFromWords, namesSound, namesVoicedSound, placeMoment, placeTryLine, postureShort, splitWhoElse, strayTailCut, talksOn, voiceGate,
} from "../app/lib/acted-picture.ts";

const read = (p: string) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const nums = (s: string) => s.split(",").map(Number);
const words = (s: string) => s.split(" ").map((t) => { const m = /^(.*)@([\d.]+)-([\d.]+)$/.exec(t)!; return { word: m[1], start: +m[2], end: +m[3] }; });
const w = (word: string, start: number, end: number) => ({ word, start, end });
/** levels every 50 ms: `speech` at -20 dB (a -23 dB wobble), `bangs` at -16 dB, everything else -48 dB — probe p2's own */
function levels(dur: number, speech: Array<[number, number]>, bangs: Array<[number, number]> = []): number[] {
  const out: number[] = [];
  for (let k = 0; k * 0.05 < dur; k++) { const t = k * 0.05 + 0.025; const s = speech.some(([a, b]) => t >= a && t < b); const b = bangs.some(([a, c]) => t >= a && t < c); out.push(b ? -16 : s ? (k % 3 ? -20 : -23) : -48); }
  return out;
}

// the seventh film's shot 3, measured (the same fixtures as tests/acted-picture-round2-sound.test.ts)
const LINE3 = "She hasn't moved an inch since my last round, just watching that corner like something's there.";
const MIX3 = nums("-38,-36,-31,-24,-16,-17,-16,-11,-15,-19,-20,-22,-17,-17,-19,-30,-25,-20,-26,-24,-17,-20,-25,-25,-30,-25,-23,-30,-33,-21,-17,-17,-16,-18,-20,-29,-31,-31,-27,-18,-19,-20,-24,-29,-27,-30,-34,-34,-35,-37,-37,-37,-34,-35,-35,-34,-37,-26,-19,-28,-31,-32,-22,-14,-15,-26,-28,-25,-21,-20,-18,-27,-32,-32,-32,-19,-20,-20,-17,-21,-23,-21,-32,-32,-20,-20,-28,-23,-23,-22,-29,-34,-22,-19,-21,-22,-26,-29,-34,-36,-37,-35,-35,-34,-37,-34,-34,-25,-26,-37,-21,-31,-27,-17,-19,-28,-29,-35,-22,-27,-31,-27,-19,-20,-25,-19,-18,-28,-30,-18,-24,-35,-31,-29,-32,-28,-35,-31");
// …its vocal stem, every 0.05 s (what the gate reads)
const STEM3 = nums("-58,-50,-36,-28,-23,-15,-18,-13,-11,-21,-18,-24,-19,-16,-17,-24,-35,-20,-24,-30,-19,-18,-22,-27,-29,-33,-22,-27,-35,-28,-18,-18,-17,-16,-19,-23,-32,-34,-37,-21,-18,-20,-22,-27,-29,-29,-34,-41,-49,-55,-56,-62,-63,-60,-59,-62,-60,-36,-21,-22,-30,-36,-29,-16,-13,-19,-35,-28,-23,-20,-19,-21,-42,-33,-39,-23,-19,-21,-18,-18,-26,-20,-29,-33,-34,-19,-23,-32,-22,-23,-25,-34,-40,-19,-20,-22,-24,-28,-35,-44,-50,-45,-41,-41,-46,-49,-44,-38,-23,-34,-26,-23,-35,-19,-18,-21,-29,-34,-28,-22,-35,-33,-21,-20,-22,-21,-18,-20,-37,-20,-21,-31,-43,-43,-46,-50,-49,-49");
const HEARD3_MIX = words("She@0.16-0.28 hasn't@0.32-0.58 moved@0.62-0.84 an@0.88-0.94 inch@1.04-1.18 since@1.22-1.42 my@1.46-1.58 last@1.62-1.88 round.@1.94-2.28 Just@2.86-3.06 watching@3.12-3.46 that@3.50-3.63 corner@3.68-3.99 like@4.03-4.15 something's@4.19-4.57 there.@4.61-6.55");
const HEARD3_STEM = words("She@0.19-0.29 hasn't@0.35-0.61 moved@0.65-0.88 an@0.92-0.98 inch@1.06-1.22 since@1.26-1.44 my@1.48-1.60 last@1.64-1.90 round.@1.98-2.30 Just@2.91-3.11 watching@3.17-3.51 that@3.53-3.67 corner@3.73-4.01 like@4.05-4.19 something's@4.23-4.59 there.@4.63-4.88");
const STRAY = [5.37, 6.57];
// shot 9's real take to 3.0 s, then the reveal's opening sound (its vocal part at -53 dB: not a voice) — the mix's levels
const LINE9 = "Jamal, look at this, tell me I'm not seeing what I think I'm seeing.";
const K9 = nums("-36,-34,-33,-20,-15,-14,-13,-13,-16,-19,-15,-29,-13,-30,-30,-19,-25,-33,-28,-20,-15,-16,-16,-15,-14,-18,-18,-15,-22,-33,-29,-19,-16,-19,-20,-17,-19,-18,-26,-33,-19,-22,-29,-20,-20,-23,-29,-30,-25,-24,-25,-27,-28,-30,-34,-35,-34,-35,-35,-37,-28,-12,-12,-10,-9,-11,-8,-6,-6,-9,-14,-15,-14,-17,-13,-12,-12,-14,-16,-18,-17,-19,-18,-15,-18,-22,-22,-23,-23,-27,-21,-27");
// …its words, the last one stretched over the sound by the timer (as "there." was stretched over the stray)
const HEARD9 = words("Jamal,@0.15-0.45 look@0.47-0.61 at@0.63-0.67 this.@0.73-0.90 Tell@0.94-1.10 me@1.12-1.20 I'm@1.22-1.32 not@1.36-1.48 seeing@1.52-1.72 what@1.74-1.84 I@1.88-1.92 think@1.96-2.14 I'm@2.20-2.32 seeing.@2.36-4.40");

test("1 · 10 · the line's edges as written: which written words the first and last matched ones are", () => {
  const s = lineSpanFromWords(HEARD3_STEM, LINE3)!;
  assert.equal(s.firstWritten, 0);
  assert.equal(s.lastWritten, 15);
  assert.deepEqual(lineEdges(s), { head: true, tail: true });
  // "…that door, Keralipa." heard "…door, Carol Lipa.": the name, the last written word, is not matched
  const a = lineSpanFromWords([w("Don't", 0.3, 0.5), w("you", 0.52, 0.62), w("dare", 0.66, 0.9), w("open", 0.95, 1.2), w("that", 1.24, 1.4), w("door,", 1.44, 1.75), w("Carol", 2.0, 2.3), w("Lipa.", 2.33, 2.7)], "Don't you dare open that door, Keralipa.")!;
  assert.equal(a.lastWritten, 5);
  assert.deepEqual(lineEdges(a), { head: true, tail: false });
  // more than EDGE_UNHEARD written words unheard at an edge: not this line as written — nothing is done
  assert.equal(EDGE_UNHEARD, 3);
  assert.equal(lineEdges({ of: 20, firstWritten: 4, lastWritten: 19 }), null);
  assert.equal(lineEdges({ of: 20, firstWritten: 0, lastWritten: 15 }), null);
  assert.deepEqual(lineEdges({ of: 20, firstWritten: 3, lastWritten: 19 }), { head: false, tail: true });
  assert.equal(lineEdges(null), null);
});

test("1 · 10 · a name the timer splits at the END of the line: never cut off the take, never silenced (probe p2 a)", () => {
  const line = "Don't you dare open that door, Keralipa.";
  const heard = [w("Don't", 0.3, 0.5), w("you", 0.52, 0.62), w("dare", 0.66, 0.9), w("open", 0.95, 1.2), w("that", 1.24, 1.4), w("door,", 1.44, 1.75), w("Carol", 2.0, 2.3), w("Lipa.", 2.33, 2.7)];
  const lv = levels(5, [[0.3, 1.75], [2.0, 2.7]]);
  assert.equal(strayTailCut({ words: heard, line, levels: lv, dur: 5 }), null, "was 1.75 s — before the name (2.00–2.70 s)");
  assert.equal(talksOn(heard, line), false);
  const g = voiceGate({ words: heard, line, levels: lv, dur: 5 })!;
  assert.ok(g.spans[0][1] >= 2.7, `the name's voice is kept: ${JSON.stringify(g.spans)}`);
  assert.ok(g.stray < 0.2, "nothing to take out");
  assert.match(g.why, /its last written word not heard as written: everything after it kept/);
});

test("1 · 10 · a name the timer splits at the START of the line, a number written as digits: kept heard (p2 b; Val, 1998, 2:45)", () => {
  const line = "Keralipa, don't you dare open that door.";
  const heard = [w("Carol", 0.3, 0.6), w("Lipa,", 0.63, 1.0), w("don't", 1.05, 1.25), w("you", 1.27, 1.37), w("dare", 1.41, 1.65), w("open", 1.7, 1.95), w("that", 1.99, 2.15), w("door.", 2.19, 2.5)];
  const g = voiceGate({ words: heard, line, levels: levels(5, [[0.3, 2.5]]), dur: 5 })!;
  assert.equal(g.spans[0][0], 0, "was 0.63 s — \"Kerali-\" mouthed with no sound");
  // …and a line ending on a number the timer writes as digits keeps the whole number
  const n = "The ward has been shut since nineteen ninety-eight.";
  const h = [w("The", 0.5, 0.6), w("ward", 0.62, 0.9), w("has", 0.92, 1.05), w("been", 1.07, 1.2), w("shut", 1.25, 1.5), w("since", 1.55, 1.85), w("1998.", 1.9, 2.1)];
  const gn = voiceGate({ words: h, line: n, levels: levels(5, [[0.5, 3.3]]), dur: 5 })!;
  assert.ok(gn.spans[0][1] >= 3.3, `the number's voice runs on past what the timer gave it: ${JSON.stringify(gn.spans)}`);
});

test("CONTROL · the seventh film's shot 3 is gated and ended exactly as before the repair", () => {
  for (const heard of [HEARD3_STEM, HEARD3_MIX]) {
    const g = voiceGate({ words: heard, line: LINE3, levels: STEM3, dur: 6.9 })!;
    assert.ok(g.spans[0][0] <= 0.14 && g.spans[0][1] >= 4.95 && g.spans[0][1] + 0.06 < STRAY[0], `the line whole, the stray still taken out: ${JSON.stringify(g.spans)}`);
    assert.ok(g.stray >= 1, `${g.stray}`);
  }
  const cut = strayTailCut({ words: HEARD3_MIX, line: LINE3, levels: MIX3, dur: 6.9 })!;
  assert.ok(cut >= 4.7 && cut <= 5.0, `${cut}`);
  assert.equal(talksOn(HEARD3_MIX, LINE3), true, "\"there.\" stretched over the stray: the take talked on");
  assert.equal(talksOn(HEARD3_STEM, LINE3), false, "nothing after the line: it did not");
});

test("13 · the stray heard as ONE word after the line: the take is ended with its line (it was kept whole, its mouth then silenced)", () => {
  const one = [...HEARD3_MIX.slice(0, -1), w("there.", 4.61, 4.87), w("Okay.", 5.35, 6.59)];
  const cut = strayTailCut({ words: one, line: LINE3, levels: MIX3, dur: 6.9 });
  assert.ok(cut != null && cut + 0.45 <= STRAY[0], `${cut}`);
  assert.equal(talksOn(one, LINE3), true);
  // (a heard word that starts within 0.25 s of where the line can end is the line's own tail, not a stray)
  assert.equal(talksOn([...HEARD3_STEM, w("uh", 4.95, 5.0)], LINE3), false);
});

test("13 · a voice of more than 0.3 s BEFORE the line stays heard: the trim keeps its picture", () => {
  const line = "Did you hear that?";
  const heard = [w("Let", 0.2, 0.4), w("it", 0.45, 0.6), w("out.", 0.65, 1.1), w("Did", 1.6, 1.75), w("you", 1.77, 1.88), w("hear", 1.92, 2.18), w("that?", 2.22, 2.5)];
  const g = voiceGate({ words: heard, line, levels: levels(4, [[0.2, 1.1], [1.6, 2.5]]), dur: 4 })!;
  assert.equal(g.spans[0][0], 0, `was ${1.6 - 0.3 - 0.12} s: a mouth moving with no sound`);
  // (a breath's worth before the line is still taken)
  const g2 = voiceGate({ words: heard.slice(3), line, levels: levels(4, [[1.4, 2.5]]), dur: 4 })!;
  assert.ok(g2.spans[0][0] > 1, JSON.stringify(g2.spans));
});

test("14 · a sound after the line that is not a voice — 10 dB louder than the line — is never taken for the take talking on (shot 9 + the reveal's sound)", () => {
  assert.equal(strayTailCut({ words: HEARD9, line: LINE9, levels: K9, dur: 4.6 }), null, "was 2.60 s: the sound at 3.00 s cut off");
  assert.equal(TALK_BACK_LOOK, 2);
});

test("7 · a shot whose own words name a sound is ended on heard words only: three knocks after the line are kept (probe p2 c)", () => {
  const line = "Did you hear that?";
  const heard = [w("Did", 0.4, 0.55), w("you", 0.57, 0.68), w("hear", 0.72, 0.98), w("that?", 1.02, 2.9)];
  const lv = levels(5, [[0.4, 1.4]], [[1.9, 2.1], [2.35, 2.55], [2.8, 3.0]]);
  const visual = "Jamal freezes as three slow knocks answer from inside the wall.";
  assert.equal(namesSound(visual), true);
  assert.equal(strayTailCut({ words: heard, line, levels: lv, dur: 5, sound: true }), null);
  // (…and a heard word after the line still ends it: a voice is a voice)
  assert.equal(strayTailCut({ words: [...heard.slice(0, 3), w("that?", 1.02, 1.3), w("Hello?", 2.0, 2.4)], line, levels: lv, dur: 5, sound: true }), 1.3);
  for (const v of ["A door slams somewhere below them.", "Footsteps cross the ceiling.", "The phone rings once.", "Something creaks in the hall.", "A low clatter from the kitchen."]) assert.ok(namesSound(v), v);
  for (const v of ["Valentina and Jamal look down the corridor where, through the open door, Patient In Bed Nine sits upright, staring into the dark corner.", "Jamal leans on the counter."]) assert.ok(!namesSound(v), v);
});

test("12 · two who speak, in the other order: the second speaker's whole line would be lost — such a shot is neither gated nor ended on its joined line", () => {
  // VALENTINA's real shot-3 words, then JAMAL's real shot-4 words; the caption has JAMAL first. "She" matches "She's": both
  // edges pass — the functions alone cannot tell, so the engine never hands them a shot two speak in.
  const HEARD4 = words("She's@0.47-0.66 done@0.68-0.82 that@0.86-1.00 every@1.06-1.26 shift.@1.32-1.64 For@1.99-2.13 weeks@2.17-2.43 nothing's@2.49-2.83 changed.@2.91-3.31 It's@3.40-3.48 just@3.52-3.68 the@3.72-3.82 medication.@3.84-4.46 You@4.48-4.63 know@4.68-4.87 that.@4.91-5.11").map((x) => ({ ...x, start: x.start + 5.1, end: x.end + 5.1 }));
  const LINE4 = "She's done that every shift for weeks, nothing's changed, it's just the medication, you know that.";
  assert.ok(talksOn([...HEARD3_STEM, ...HEARD4], `${LINE4} ${LINE3}`), "the joined line, reversed, looks like a take that talked on");
  const eng = read("app/lib/film-dialogue.server.ts");
  assert.ok(eng.includes("if (turns.some((t, k) => k > 0 && !!t.speaker && !!t.line && firstName(t.speaker) !== firstName(lead))) return;"), "gateAt: never two speakers");
  assert.ok(eng.includes("...(silent || sing || turnB ? {} : { line }) });"), "trimClip: never told a joined line");
});

test("9 · only a take that talked on is gated (and a wordless one): told by trimClip, kept per shot", () => {
  const eng = read("app/lib/film-dialogue.server.ts");
  assert.ok(eng.includes("if (voiceGateOn() && opts.line && words && opts.talked) opts.talked.on = talksOn("));
  assert.ok(eng.includes("const talked = { on: false };"));
  assert.ok(eng.includes("if (talked.on) talkedAt.add(clips.length);\n    clips.push(outPath);"), "recorded under the index the clip is pushed at");
  // (RAISED ON PURPOSE — the owner, 2026-12-06: 'millions of films … all realms' — overfit audit §3.4; it was
  //  `if (line && !talkedAt.has(idx)) return;` — a take flagged by its SOUND alone (strayVoiceAt) was gated in every genre, and a
  //  laugh, a sigh or an "mm-hm" after a comedy or romance line was silenced. Now that is gated in a held (horror) film only.)
  // (RAISED ON PURPOSE AGAIN — the owner, 2026-12-06: 'millions of films … all realms' — overfit audit §3.4 and §4.5, their review;
  //  it was `(strayVoiceAt.has(idx) && !grammar.restraint)`, with a laughing or sobbing TONE returning before this guard in every
  //  genre — extra WORDS heard after such a line went uncut. Now the tone lets off only a take flagged by its sound alone.)
  assert.ok(eng.includes("if (line && (!talkedAt.has(idx) || (strayVoiceAt.has(idx) && (!grammar.restraint || LAUGH_TONE.test(String(sc?.tone || \"\")))))) return;"));
  assert.ok(eng.includes("const LAUGH_TONE = /\\b(?:laugh\\w*|chuckl\\w*|giggl\\w*|snicker\\w*|cackl\\w*|sob(?:s|bing)?|sniffl\\w*)\\b/i;"));
  assert.ok(eng.includes("sounds: namesSound(scene.visual), talked,"));
  assert.ok(eng.includes("dur: ffprobeDuration(rawPath), sound: !!opts.sounds })"));
  // the old guard of the end cut is unchanged — the last shot and a shot that keeps its tail are never cut
  assert.ok(eng.includes("if (voiceGateOn() && opts.line && words && !opts.keepTail && !opts.last) {"));
});

test("11 · 16 · the gated sound is rebuilt on the picture's time, with no steady offset", () => {
  assert.equal(SPLIT_DELAY, 0.02506);
  assert.equal(LIMITER_DELAY, 0.005);
  const f = gateMixFilter([[0, 5.1]]);
  assert.equal(f, `[1:a]aresample=48000,highpass=f=20,${gateVolume([[0, 5.1]])},atrim=start=0.02506,asetpts=PTS-STARTPTS,apad[v];[2:a]aresample=48000,highpass=f=20,atrim=start=0.02506,asetpts=PTS-STARTPTS,apad[r];[v][r]amix=inputs=2:duration=longest:normalize=0,alimiter=limit=0.95:level=0,atrim=start=0.005,asetpts=PTS-STARTPTS[a]`);
  // (the vocal is gated BEFORE it is pulled back: its spans are on its own timeline, where its words and levels were measured)
  assert.ok(f.indexOf("volume=eval") < f.indexOf("atrim=start=0.02506"));
  assert.equal(gateMixFilter([]).split("[2:a]")[0], "[1:a]aresample=48000,highpass=f=20,volume=0,atrim=start=0.02506,asetpts=PTS-STARTPTS,apad[v];");
  assert.ok(read("app/lib/film-dialogue.server.ts").includes("\"-filter_complex\",\n      gateMixFilter(gate.spans),"));
});

test("16 · a line written without spaces is said to be out of the gate's reach — and not split for nothing", () => {
  assert.equal(gateCanMatch("她一直在看那个角落，好像那里有什么东西。"), false);
  assert.equal(gateCanMatch("あの角を見て。"), false);
  assert.equal(gateCanMatch("Val, that corner."), true);
  assert.equal(gateCanMatch("Ella no se ha movido."), true);
  const eng = read("app/lib/film-dialogue.server.ts");
  // (RAISED ON PURPOSE — the owner, 2026-12-06: 'millions of films … all realms' — overfit audit §3.4 (and its review); it was
  //  "if (line && !talkedAt.has(idx)) return;" — the talked-on guard's text, as in test 9)
  assert.ok(eng.indexOf("if (line && !gateCanMatch(line))") < eng.indexOf("if (line && (!talkedAt.has(idx) || (strayVoiceAt.has(idx) && (!grammar.restraint || LAUGH_TONE.test(String(sc?.tone || \"\")))))) return;"));
});

test("6 · 15 · the voiced-sound words: an animal, a name called, a count — and never \"sight\", \"single\", \"pants\" or a spoken shot's own voice", () => {
  for (const v of ["her name is called from the dark", "Someone says Jamal's name, very softly.", "Her name echoes down the corridor.", "A child counts slowly to ten behind the door.", "Someone speaks, too low to make out."]) {
    assert.ok(namesVoicedSound(v, { wordless: true }), v);
  }
  for (const v of ["The dog barks once at the closed door.", "The dog whines and backs away.", "A wolf yelps in the woods.", "Something under the bed snores, slow and wet.", "The creature roars from the end of the corridor.", "A screech comes from the vent.", "A death rattle comes from the empty bed.", "Something gurgles in the drain.", "The thing in the corner croaks once.", "A child sniffles behind the door.", "The cat purrs on the windowsill.", "A pig squeals in the barn."]) {
    assert.ok(namesVoicedSound(v), v);
    assert.ok(namesVoicedSound(v, { wordless: true }), v);
  }
  for (const v of ["Patient In Bed Nine stands just out of sight behind the curtain.", "Jamal sits on the single bed, staring at the door.", "Omar pulls his pants on in the dark.", "Mei steps into the pantry.", "Mei stands at the counter.", "The neighbour's window goes dark.", "Nobody says a word; neither of them moves.", "Neither of them speaks as the light flickers.", "She doesn't call out."]) {
    assert.ok(!namesVoicedSound(v, { wordless: true }), v);
  }
  // a SPOKEN shot: its own voice and its own "says" are its line — never a reason to keep a stray
  assert.ok(!namesVoicedSound("Valentina holds the note up toward the little light, her eyes tracing the handwriting as her voice drops."));
  assert.ok(!namesVoicedSound("Jamal says it again, quieter, as he backs toward the door.", { wordless: false }));
  assert.ok(namesVoicedSound("A voice whispers from the dark corner as Valentina reads."));
  // (the round's own cases still hold)
  assert.ok(namesVoicedSound("a low moan drifts from the dark corner"));
  assert.ok(namesVoicedSound("she breathes hard against the door"));
  const eng = read("app/lib/film-dialogue.server.ts");
  // (RAISED ON PURPOSE — the owner, 2026-12-06: "millions of films … all realms" — overfit audit §4.5; it was
  //  `{ wordless: !line })) return;` — a line whose TONE laughs, chuckles or sobs has that sound in its take, and is not gated)
  // (…the review of §4.5, the owner, 2026-12-06: 'millions of films … all realms': the tone test no longer returns here, before
  //  the talked-on guard — this line is back to what it was, and the tone lets off only a sound-alone flag: LAUGH_TONE, test 9)
  assert.ok(eng.includes("if (namesVoicedSound(`${sc?.visual || \"\"} ${eventAt(idx)}`, { wordless: !line })) return;"));
  // (…and a grunt, a cheer, a yawn, a whoop are voices too — the overfit audit §4.5)
  for (const v of ["He grunts as he lifts the crate.", "The crowd cheers as she crosses the line.", "Pip yawns and rubs his eyes.", "They whoop and hug."]) assert.ok(namesVoicedSound(v, { wordless: true }), v);
});

test("5 · facts first keeps the story's description of anybody else whole — no open bracket (probe p3)", () => {
  const visual = "In the dim corridor outside room nine, an elderly patient in a wheelchair sits facing the wall as Valentina and Jamal stop beside the linen cart, both staring at her.";
  const scene = `${visual}${WHO_ELSE_LEAD}the patient in bed nine — a frail woman in her eighties with thin white hair, a pale blue hospital gown and bare feet.) Both stand.`;
  const p = splitWhoElse(scene);
  assert.equal(p.whoElse, "Who else is in it, as the story describes them: the patient in bed nine — a frail woman in her eighties with thin white hair, a pale blue hospital gown and bare feet.");
  assert.equal(p.scene, `${visual} Both stand.`);
  assert.deepEqual(splitWhoElse(visual), { scene: visual, whoElse: "" });
  assert.deepEqual(splitWhoElse(null), { scene: "", whoElse: "" });
  const facts = "AS IN THEIR PHOTOS — VALENTINA: dark hair worn LOOSE and down, never tied back. JAMAL: short dark hair; a full beard and moustache, never shaved.";
  const m = placeMoment({ head: ["", facts, postureShort(STANDS_NOTE), p.whoElse], scene: p.scene, notes: [], budget: MOMENT_STAGED });
  assert.ok(m.length <= MOMENT_STAGED);
  assert.ok(m.includes("a frail woman in her eighties with thin white hair, a pale blue hospital gown and bare feet."), m);
  assert.ok(m.includes("linen cart"), "the scene's own words still follow");
  assert.ok(!/[()]/.test(m), "no bracket, open or closed");
});

test("4 · the try kept when none passes is never one a look SENT BACK while another was not (probe p5 b)", () => {
  const t = (n: number, seen: number, misses: number | null, rejected?: boolean) => ({ n, url: `/renders/t${n}.jpg`, seen, misses, ...(rejected ? { rejected } : {}) });
  assert.equal(bestPlaceTry([t(1, 2, 0, true), t(2, 1, 1), t(3, 1, 2)])?.n, 2, "VALENTINA's back to the camera: try 1 no longer ranks first");
  assert.equal(bestPlaceTry([t(1, 1, 1), t(2, 2, 0, true)])?.n, 1);
  assert.equal(bestPlaceTry([t(1, 1, 0, true), t(2, 2, 0, true)])?.n, 2, "only sent-back tries: ranked as before among them");
  assert.equal(bestPlaceTry([t(1, 1, 1), t(2, 1, 0), t(3, 1, null)])?.n, 2, "no marks: as before");
  assert.match(placeTryLine(t(1, 2, 0, true)), /SENT BACK by a look/);
  assert.equal(placeTryLine(t(2, 1, 1)), "try 2: ONE of the two found as their photo, 1 difference in the reads");
  const eng = read("app/lib/film-dialogue.server.ts");
  assert.ok(eng.includes("placeTries.push(tried);"));
  assert.ok(eng.includes("if (onFloor && !lastTry) { floored = true; tried.rejected = true; continue; }"));
  assert.ok(eng.includes("if (!sameHair && !lastTry) { tried.rejected = true; continue; }"));
  assert.ok(eng.includes("if (!facesOk) { tried.rejected = true; console.log("));
});

test("2 · a place the reads found NOT as their photos and kept is never what a later place, or the reveal's two, is drawn from", () => {
  const eng = read("app/lib/film-dialogue.server.ts");
  const mf = eng.slice(eng.indexOf("const masterFor = async"), eng.indexOf("const sideForMaster = "));
  assert.ok(mf.includes("let heldWrong = false;"));
  // both "[film] held … NOT as their photos" keeps set it
  const held = mf.split("heldWrong = true;").length - 1;
  assert.equal(held, 2);
  assert.ok(/heldWrong = true;\n {10}console\.log\(`\[film\] held — \$\{locKey\.slice\(0, 40\)\}, try \$\{attempt \+ 1\}: STILL not as their photos/.test(mf));
  assert.ok(/castOk = true;\n {6}heldWrong = true;\n {6}console\.log\(`\[film\] held — \$\{locKey\.slice\(0, 40\)\}: the picture drawn again for the portraits did not come or did not pass/.test(mf));
  assert.ok(mf.includes("if (strangers || (heldWrong && placeCarry)) masters[locKey].strangers = true;"));
  // …and what reads the mark: the carried place and the reveal's two
  assert.ok(eng.includes("!!m?.url && !m.strangers && [m.a, m.b].sort().join(\"|\") === pairKeys"));
  assert.ok(eng.includes("!!m?.url && !m.strangers && [m.a, m.b].sort().join(\"|\") === twoKeys"));
});

test("3 · a carried place, and the last resort, are drawn on the two-shot's own ladder — never Seedream, which cut the ask in half", () => {
  const eng = read("app/lib/film-dialogue.server.ts");
  const mf = eng.slice(eng.indexOf("const masterFor = async"), eng.indexOf("const sideForMaster = "));
  assert.ok(mf.includes("const drawOnLadder = async (prompt: string, refs: string[], what: string): Promise<string | null> => {\n      for (const model of [STORY_MODEL, STORY_LAST_MODEL]) {"));
  assert.ok(!mf.includes("STORY_LADDER"));
});

test("8 · the reveal from behind the two: its wall test as the reveal's own picture and clip — a face in the wall stays a face", () => {
  const wall = "A pale face pushes out through a hole in the plaster behind Valentina, its eyes fixed on Jamal.";
  assert.equal(revealPart(wall, { creature: false, outdoors: false, cloth: false }), "face", "no picture of it, nothing seen: the switch does not fire");
  assert.equal(revealPart(wall, { creature: true, outdoors: false, cloth: false }), "figure", "seen before, or a creature's picture: as before");
  assert.equal(revealPart("In the dark corner untouched by the night-light, Patient In Bed Nine stands rigid, facing the wall.", { creature: false, outdoors: false, cloth: false }), "figure", "the seventh film's own reveal still fires");
  assert.ok(read("app/lib/film-dialogue.server.ts").includes("revealPart(eventAt(i), { creature: creatureRef || revealSeen, outdoors, cloth: false }) === \"figure\";"));
});
