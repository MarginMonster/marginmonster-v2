/* THE WRITER'S WORDS — the sixth film's review, 2026-12-01 ("The Quiet of Bed Nine", and the live radio script of the same
 * day: writer-lab/live-before/radio-8.json, build 659aad3e — its lines are copied below as they were written).
 *   W1 NAMES SAID WRONG — the engine's voice said "Domitina" for "…that same screen, Valentina"; the radio script said "Val"
 *      twice. A long name is never an address, nobody gets a nickname (acted-grammar.ts → namesHeld, NAMES_SPOKEN_WHOLE;
 *      ACTED_NAME_FORMS=off: as before).
 *   W2 LENGTH — "13 shots ≈ 1:15" ran 83.1 s. Every shot is counted the way it is cut, and the beats give back what the lines
 *      take (spokenShotSeconds, fitBeats, filmSeconds — the page's estimate, the writer's check and the engine's beats are
 *      that one sum); the writer is told the clock, and a script still 8% long goes back once for shorter lines
 *      (lengthFitBrief, shorterPick, shorterAsk, takeShorter; ACTED_LENGTH_FIT=off: as before).
 *   W3 UNSEEN VOICES — the caller's words were the host's line. Told (UNSEEN_VOICE) and held in the one rewrite that exists
 *      (heldFaults' "VOICE", heldAsk, takeHeld; ACTED_UNSEEN_VOICE=off: as before). */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  BEAT_SECONDS, BEAT_SHOT_SECONDS, CAPTION_USES_NAMES, NAMES_SPOKEN, NAMES_SPOKEN_WHOLE, SHORTER_VERSIONS, SPOKEN_EXTRA_SECONDS, SPOKEN_SHOT_SECONDS, UNSEEN_VOICE,
  beatOf, beatSeconds, dropAddress, fillBeats, filmSeconds, fitBeatSecs, fitBeats, heldAsk, heldFaults, lengthFitBrief, lengthFitOn, lineSeconds, longName,
  nameFormsOn, namesHeld, namesOnce, reviewBrief, shortFormsOf, shorterAsk, shorterPick, spokenShotSeconds, takeHeld, takeShorter, unseenVoiceOn, unseenVoiceShots,
  withReview, writtenSeconds,
} from "../app/lib/acted-grammar.ts";
import { estimateSpeakSeconds } from "../app/lib/speech-meter.ts";
import { SILENT_SHOT_SECONDS } from "../app/lib/acted-staging.ts";

const root = process.cwd();
const engine = fs.readFileSync(path.join(root, "app", "lib", "film-engine.server.ts"), "utf8");
const page = fs.readFileSync(path.join(root, "app", "routes", "web.film.tsx"), "utf8");

/* the live radio script, 8 shots, as the live writer wrote it (radio-8.json) */
const STUDIO = "a cramped late-night radio studio, one lamp glowing over a console, rain streaking the dark window";
const DARK = "the same radio studio, now lit only by the blinking console lights, the window pitch black";
const RADIO = [
  { visual: "Valentina slides a fader up on the console while Jamal leans against the glass behind her, watching.", where: STUDIO, beat: "hold", secs: 8, caption: "" },
  { visual: "Valentina presses a blinking button to take the call as Jamal taps the glass twice in approval beside her.", caption: "VALENTINA: You're on the air tonight, caller, so tell me, who's out this late listening with me?", where: STUDIO },
  { visual: "A low, even voice fills the speaker as Valentina slowly lifts her hand toward her headphones, exactly as it says.", caption: "VALENTINA: Now you're lifting your right hand to your headphones, touching the left ear cup, just like that.", where: STUDIO },
  { visual: "Jamal laughs and waves at the dark window, scanning the empty corner for a hidden camera that isn't there.", caption: "JAMAL: Somebody's watching your stream and messing with you, Val, it's a prank, nothing more.", where: STUDIO },
  { visual: "Close on the studio phone system screen, a finger tapping it, the trace result glowing on its small display.", where: DARK, beat: "insert", thing: "a phone system trace screen showing a disconnected number", caption: "" },
  { visual: "JAMAL sets the handset down slowly as VALENTINA leans toward the console, both lit only by its blinking lights.", caption: "JAMAL: That number's been dead for years, Val, disconnected, nobody's paid that bill since before you worked here.", where: DARK, beat: "two" },
  { visual: "The phone rings twice, sharp and close in the dark studio; VALENTINA lifts the receiver as JAMAL goes still beside her.", caption: "VALENTINA: It's describing us right now, Jamal, standing exactly here, staring at exactly this phone between us.", where: DARK, beat: "over" },
  { visual: "VALENTINA lowers the receiver and she and JAMAL turn together toward the black window, where a tall flat shadow stands pressed to the glass, faceless, utterly still.", where: DARK, button: "blackout", caption: "" },
];
const said = (r: { scenes: Array<{ caption?: string | null }> }) => r.scenes.map((s) => s.caption);
const G = { VALENTINA: "f" as const, JAMAL: "m" as const };

/* ═════════ W1 · NAMES ═════════ */

test("W1: the live radio script's two 'Val's go — an invented nickname is never said to anybody; JAMAL's one use stays", () => {
  const r = namesOnce(RADIO, ["VALENTINA", "JAMAL"], { forms: true, genders: G });
  assert.equal(r.scenes[3].caption, "JAMAL: Somebody's watching your stream and messing with you, it's a prank, nothing more.");
  assert.equal(r.scenes[5].caption, "JAMAL: That number's been dead for years, disconnected, nobody's paid that bill since before you worked here.");
  assert.equal(r.scenes[6].caption, RADIO[6].caption, "Jamal's first use (a two-syllable name) is namesOnce's, as before");
  assert.equal(r.cut, 2);
  // (every other field and every other line as it came)
  RADIO.forEach((s, i) => { if (i !== 3 && i !== 5) assert.deepEqual(r.scenes[i], s); });
  assert.deepEqual({ ...r.scenes[3], caption: "" }, { ...RADIO[3], caption: "" });
});

test("W1: a LONG name said TO somebody — the first address that is not the line's last word stays (overfit audit §4.4); a repeat, or one at the tail, goes — at the head, the tail, the middle, after 'Hey', as a question — and the line stays a line", () => {
  const r = namesHeld([
    { caption: "JAMAL: You keep checking that same screen, Valentina." },
    { caption: "JAMAL: Valentina, read me the time on that clock." },
    { caption: "JAMAL: Look at the monitor, Valentina, her line just went flat." },
    { caption: "JAMAL: Hey Valentina, the line's lit up again." },
    { caption: "JAMAL: Valentina? Are you still on the air?" },
    { caption: "JAMAL: Valentina!" },
    { caption: "JAMAL: Valentina, Valentina, wake up, the phone is ringing." },
  ], ["VALENTINA", "JAMAL"], { genders: G });
  // (RAISED ON PURPOSE — the owner, 2026-12-06: "millions of films … all realms" — overfit audit §4.4; it was "JAMAL: Read me the
  //  time on that clock." — a long name was never said to its owner, the first time too. The FIRST address that is not the line's
  //  last word now stays; one at a line's end still goes, and so does every one after the first.)
  assert.deepEqual(said(r), [
    "JAMAL: You keep checking that same screen.",
    "JAMAL: Valentina, read me the time on that clock.",
    "JAMAL: Look at the monitor, her line just went flat.",
    "JAMAL: Hey, the line's lit up again.",
    "JAMAL: Are you still on the air?",
    "JAMAL: Valentina!",
    "JAMAL: Wake up, the phone is ringing.",
  ], "a line that is only the name is kept: a shout of a name IS the line");
});

test("W1: a long name the sentence NEEDS stays once; said again it is 'she'/'her' where that is plainly safe — else it stays", () => {
  const r = namesHeld([
    { caption: "JAMAL: Valentina never takes calls after two, and tonight she took four." },
    { caption: "JAMAL: Valentina already knew the number was dead." },
    { caption: "JAMAL: I told Valentina it was a prank." },
    { caption: "JAMAL: Valentina's coffee is still warm on the desk." },
    { caption: "JAMAL: Lock the booth before Valentina gets back." },
    { caption: "VALENTINA: This is Valentina, and you're on the late shift." },
  ], ["VALENTINA", "JAMAL"], { genders: G });
  assert.deepEqual(said(r), [
    "JAMAL: Valentina never takes calls after two, and tonight she took four.",
    "JAMAL: She already knew the number was dead.",
    "JAMAL: I told her it was a prank.",
    "JAMAL: Valentina's coffee is still warm on the desk.",
    "JAMAL: Lock the booth before Valentina gets back.",
    "VALENTINA: This is Valentina, and you're on the late shift.",
  ], "'Valentina's' can be 'is' or a possessive, a clause after 'before' needs a subject, and her own name in her own mouth is hers: all stay");
  assert.equal(r.swapped, 2);
  // no gender known: nothing is guessed
  const n = namesHeld([{ caption: "JAMAL: Valentina never sleeps." }, { caption: "JAMAL: Valentina already knew." }], ["VALENTINA"], {});
  assert.equal(n.scenes[1].caption, "JAMAL: Valentina already knew.");
});

test("W1: short forms are a LONGER name's strict first letters — never a name somebody really has (Mei, Raj, Jun), never a word people call each other", () => {
  assert.ok(longName("VALENTINA") && !longName("JAMAL") && !longName("OMAR") && !longName("MEI") && !longName("the old patient in bed nine"));
  assert.deepEqual(shortFormsOf("VALENTINA"), ["VALENTIN", "VALENTI", "VALENT", "VALEN", "VALE", "VAL"]);
  assert.deepEqual(shortFormsOf("JAMAL"), ["JAMA", "JAM"]);
  for (const n of ["MEI", "RAJ", "JUN", "JIN"]) assert.deepEqual(shortFormsOf(n), [], `${n} is a whole name`);
  assert.ok(!shortFormsOf("MEIRA", ["MEI", "MEIRA"]).includes("MEI"), "with MEI in the cast, 'Mei' is MEI");
  assert.ok(!shortFormsOf("MANUEL").map((x) => x.toLowerCase()).includes("man"), "'Man, …' is no nickname");
  const r = namesHeld([
    { caption: "OMAR: Mei, hold the light still." },
    { caption: "RAJ: Jam, pass me that chart." },
    { caption: "OMAR: Man, this ward is cold tonight." },
    { caption: "JAMAL: Val's coffee is still on the desk." },
    { caption: "RAJ: The jam jar is empty again." },
  ], ["MEI", "OMAR", "RAJ", "JAMAL", "VALENTINA", "MANUEL"], { genders: G });
  assert.deepEqual(said(r), [
    "OMAR: Mei, hold the light still.",
    "RAJ: Pass me that chart.",
    "OMAR: Man, this ward is cold tonight.",
    "JAMAL: Val's coffee is still on the desk.",
    "RAJ: The jam jar is empty again.",
  ], "only an ADDRESS goes — a possessive and a word in the sentence stay");
  assert.deepEqual(dropAddress("Look, Val, the trace.", "Val"), { line: "Look, the trace.", took: 1 });
});

test("W1: a shorter name said to somebody as a line's LAST word goes, its first use too (\"never as the LAST word\"); elsewhere namesOnce's rule", () => {
  const r = namesHeld([
    { caption: "VALENTINA: Bed nine has not made one sound all night, she just keeps staring into the dark, Jamal." },
    { caption: "VALENTINA: Jamal, look at her monitor." },
    { caption: "VALENTINA: Read it to me, Jamal, every word." },
    { caption: "VALENTINA: Is that her, Jamal?" },
  ], ["VALENTINA", "JAMAL"], { genders: G });
  assert.deepEqual(said(r), [
    "VALENTINA: Bed nine has not made one sound all night, she just keeps staring into the dark.",
    "VALENTINA: Jamal, look at her monitor.",
    "VALENTINA: Read it to me, every word.",
    "VALENTINA: Is that her?",
  ]);
});

test("W1 off (ACTED_NAME_FORMS=off): namesOnce is exactly what it was, and the writer is told NAMES_SPOKEN", () => {
  const film = [...RADIO, { visual: "v", caption: "JAMAL: Look, Valentina, the bed." }, { visual: "v", caption: "JAMAL: It's empty, Val." }];
  const old = namesOnce(film, ["VALENTINA", "JAMAL"]);
  assert.deepEqual(namesOnce(film, ["VALENTINA", "JAMAL"], {}), old);
  assert.deepEqual(namesOnce(film, ["VALENTINA", "JAMAL"], { forms: false, genders: G }), old);
  assert.equal(nameFormsOn({ ACTED_NAME_FORMS: "off" }), false);
  assert.equal(nameFormsOn({}), true);
  // the rule as it is told
  // (RAISED ON PURPOSE — the owner, 2026-12-06: "millions of films … all realms" — overfit audit §4.4; it was "NEVER said TO the
  //  person it belongs to")
  for (const must of ["AT MOST ONCE in the whole film", "never shortened and never a nickname", "Valentina is never \"Val\"", "may be said TO the person once, never as the last word of a line", "keep the full name exactly as it is"]) assert.ok(NAMES_SPOKEN_WHOLE.includes(must), must);
  assert.ok(!NAMES_SPOKEN_WHOLE.includes("NEVER said TO the person"));
  assert.ok(!NAMES_SPOKEN_WHOLE.includes("short form"));
  const on = reviewBrief({ names: true, nameForms: true });
  assert.ok(on.includes(NAMES_SPOKEN_WHOLE) && !on.includes(NAMES_SPOKEN));
  assert.equal(reviewBrief({ names: true }), `${NAMES_SPOKEN}\n`, "unset: as before");
  assert.ok(!withReview(`x${CAPTION_USES_NAMES} y\nAlso give musicMood`, on).includes(CAPTION_USES_NAMES), "the CAPTION rule's 'use the cast's names' goes beside it too");
});

test("W1: the engine holds the names the sixth film's way — told, held after the beats are tidied, and held again on the lines as rewritten", () => {
  // (…"she"/"he" only for English lines — the repair, 2026-12-02)
  assert.ok(engine.includes("const nameHold = nameFormsOn() ? { forms: true, genders: langCode === \"en\" ? Object.fromEntries((opts.castGenders || [])"));
  assert.ok(engine.includes("parsed.cast.map((e) => String(e || \"\").split(/[,:—–(]/)[0] || \"\") : [])], nameHold);"));
  assert.ok(engine.includes("if (acted && grammar.beats && \"forms\" in nameHold && !asWritten) {"));
  // (RAISED ON PURPOSE — the owner, 2026-12-06: 'millions of films … all realms' — overfit audit §3.8; it was
  //  `names: part !== "plan", nameForms });` — a kids' cartoon is no longer told names are rarely spoken)
  assert.ok(engine.includes("const nameForms = nameFormsOn();") && engine.includes("names: false, nameForms });") && engine.includes("names: true, nameForms,"));
});

/* ═════════ W2 · LENGTH ═════════ */

test("W2: a spoken shot runs its line's estimate and 0.4 s; no line, SILENT_SHOT_SECONDS; a line that cannot be counted, as before", () => {
  assert.equal(SPOKEN_EXTRA_SECONDS, 0.4);
  const line = "Somebody's watching your stream and messing with you, it's a prank, nothing more.";
  assert.equal(spokenShotSeconds(`JAMAL: ${line}`), Math.round((estimateSpeakSeconds(line) + 0.4) * 100) / 100);
  assert.equal(spokenShotSeconds(""), SILENT_SHOT_SECONDS);
  assert.equal(spokenShotSeconds("JAMAL: (silence)"), SILENT_SHOT_SECONDS);
  assert.equal(spokenShotSeconds("MEI: 我们必须马上离开这里"), SPOKEN_SHOT_SECONDS);
  assert.ok(spokenShotSeconds(`A: ${"word ".repeat(60)}.`) <= 10, "never more than the longest take");
  // a line of 16.5 words is film-length.ts's own 5.8 s a shot
  assert.ok(Math.abs((lineSeconds(16) + lineSeconds(17)) / 2 - BEAT_SHOT_SECONDS) < 0.3);
});

test("W2: THE RADIO SCRIPT, summed — the old fill padded its beats as if each line ran 5 s, and the film ran 10% over its slider; now it lands", () => {
  const base = beatSeconds(RADIO);
  assert.deepEqual(base, [8, 0, 0, 0, 3, 0, 0, 0]);
  const old = fillBeats(base, RADIO, undefined, { fit: false });
  assert.deepEqual(old, [12, 0, 0, 0, 4, 0, 0, 0], "the old fill: hold and insert to their most");
  const target = Math.floor(8 * BEAT_SHOT_SECONDS);
  assert.equal(target, 46);
  // what the old engine believed (5 s a spoken shot) — and what those same beats come to with the lines as they are cut
  const believed = RADIO.reduce((a, s, i) => a + (beatOf(s) ? old[i] : SPOKEN_SHOT_SECONDS), 0);
  const cut = RADIO.reduce((a, s, i) => a + (beatOf(s) ? old[i] : spokenShotSeconds(s.caption)), 0);
  assert.equal(believed, 46);
  assert.ok(cut > target * 1.08, `the old way: ${cut.toFixed(1)} s for ${target}`);
  // the ONE sum: within 5% of the slider
  const now = filmSeconds(RADIO);
  assert.equal(now.target, 46);
  assert.ok(Math.abs(now.total - 46) <= 46 * 0.05, `now ${now.total} s`);
  // (the repair, 2026-12-02: shots 3 and 7 OPEN ON A SOUND — "A low, even voice fills the speaker", "The phone rings twice" — and
  //  their takes keep the sound before the line, HEARD_FIRST_SECONDS more: so the hold gives back to its least, never the old 12)
  assert.deepEqual(now.shots.filter((_, i) => beatOf(RADIO[i])), [5, 3], "these lines and their sounds take the hold down to its least — never the old fill's 12");
  assert.equal(writtenSeconds(RADIO), Math.round((now.total + 3) * 10) / 10, "as written: the hold at its own 8");
});

test("W2: OVER the length, the beats give seconds back — the hold first, never under a beat's least; UNDER it, they take the rest", () => {
  const long = (k: number) => ({ visual: "v", caption: `OMAR: ${Array.from({ length: k }, () => "word").join(" ")}.` });
  const hold = { visual: "v", caption: "", beat: "hold", secs: 12 };
  const ins = { visual: "v", caption: "", beat: "insert", thing: "a test clock", secs: 4 };
  const react = { visual: "v", caption: "", beat: "react", who: ["OMAR"], secs: 8 };
  const film = [hold, long(20), long(20), ins, long(20), react, long(20), long(20), { visual: "v", caption: "" }];
  const base = beatSeconds(film);
  const fit = fitBeats(base, film);
  assert.ok(fit[0] < base[0], "the hold gave first");
  for (let i = 0; i < film.length; i++) { const k = beatOf(film[i]); if (k) assert.ok(fit[i] >= BEAT_SECONDS[k].min && fit[i] <= BEAT_SECONDS[k].max); else assert.equal(fit[i], 0); }
  // lines so long that even the beats at their least cannot hold it: every beat at its least, the rest is the lines'
  const huge = [hold, long(30), long(30), ins, long(30), react, long(30), long(30), { visual: "v", caption: "" }];
  assert.deepEqual(fitBeats(beatSeconds(huge), huge).filter((x) => x > 0), [BEAT_SECONDS.hold.min, BEAT_SECONDS.insert.min, BEAT_SECONDS.react.min]);
  // short lines: the beats take what is left, each to its most at most
  const short = [hold, long(6), long(6), ins, long(6), react, long(6), long(6), { visual: "v", caption: "" }];
  const s = fitBeats(beatSeconds(short), short);
  assert.ok(s[0] >= beatSeconds(short)[0] && s[0] <= 12);
  // fitBeatSecs writes them into the script — and fitting what is fitted changes nothing
  const w = fitBeatSecs(film);
  assert.deepEqual(w.scenes.map((x) => (beatOf(x) ? x.secs : 0)), fit);
  assert.deepEqual(fitBeatSecs(w.scenes).changed, []);
  assert.deepEqual(filmSeconds(w.scenes), filmSeconds(film));
});

test("W2: fillBeats — what the engine calls, unchanged in its call — is fitBeats with ACTED_LENGTH_FIT, and exactly as before with it off", () => {
  const film = RADIO;
  const prev = process.env.ACTED_LENGTH_FIT;
  try {
    delete process.env.ACTED_LENGTH_FIT;
    assert.deepEqual(fillBeats(beatSeconds(film), film), fitBeats(beatSeconds(film), film));
    process.env.ACTED_LENGTH_FIT = "off";
    assert.deepEqual(fillBeats(beatSeconds(film), film), [12, 0, 0, 0, 4, 0, 0, 0]);
    assert.equal(lengthFitOn(), false);
  } finally {
    if (prev === undefined) delete process.env.ACTED_LENGTH_FIT; else process.env.ACTED_LENGTH_FIT = prev;
  }
  assert.equal(lengthFitOn({}), true);
  const dlg = fs.readFileSync(path.join(root, "app", "lib", "film-dialogue.server.ts"), "utf8");
  assert.ok(dlg.includes("fillBeats(beatSeconds(scenesArr), scenesArr)"), "the engine's own call — its beats are this sum");
});

test("W2: the writer is told the clock — the real seconds of each kind of shot, and the total to land within 5%", () => {
  const whole = lengthFitBrief({ shots: 13 });
  assert.ok(whole.startsWith("THE CLOCK — ") && whole.includes("about 75 seconds (71 to 79)"));
  assert.ok(whole.includes(`12 words ≈ ${lineSeconds(12).toFixed(1)} seconds`) && whole.includes(`18 words ≈ ${lineSeconds(18).toFixed(1)}`));
  assert.ok(whole.includes("A \"hold\" runs its \"secs\" (5 to 12)") && whole.includes("an \"insert\" 3 to 4") && whole.includes("any other shot with no line 5"));
  assert.ok(whole.includes("take words out of the longest lines first, then seconds off the holds — never a shot"));
  const scene = lengthFitBrief({ shots: 13, from: 5, size: 4 });
  assert.ok(scene.includes("all of it comes to about 75 seconds, and THIS scene (shots 6 to 9) to about 23 of them (22 to 24)") && scene.includes("Add this scene's shots up"));
  // said by the engine to a film with the beats, the whole film's or one scene's
  assert.ok(engine.includes("const clock = (p: PartOf | null): string => (grammar.beats && lengthFitOn() ? lengthFitBrief("));
  // (round 5 adds ...truthSaid after them — acted-grammar.ts → insertsOwned, hoursAgree, LINE_NEVER_DENIES)
  assert.ok(engine.includes("animalSaid, clock(part), unseenVoice, ...truthSaid(part)] });") && engine.includes("? \"\" : animal, clock(null), unseenVoice, ...truthSaid(null)] });"));
});

test("W2: a script still more than 8% long goes back ONCE — its longest lines, at three shorter lengths; the code takes what lands it", () => {
  const caps = [
    "",
    "VALENTINA: Bed nine has not made one sound all night long, she just keeps staring into the dark over there.",
    "JAMAL: She has stared at the very same spot since the day they admitted her, and I have never once seen her blink.",
    "VALENTINA: Her bed is empty.",
    "JAMAL: Every night she stared at one place in this room, and now I think something in that corner stared back at her.",
  ];
  assert.deepEqual(shorterPick(caps, 0), []);
  assert.deepEqual(shorterPick(caps, 2), [2], "the longest first — one line can give 2 s");
  const pick = shorterPick(caps, 4);
  assert.deepEqual(pick, [2, 4], "…until they could give the seconds");
  assert.ok(!shorterPick(caps, 99).includes(3), "a line already short never goes");
  const ask = shorterAsk(caps, pick, { total: 82.1, target: 75 });
  assert.ok(ask.includes("runs about 82 seconds; it must come to 75") && ask.includes("3. [SHORTER — 22 words] JAMAL:") && ask.includes(`at about ${SHORTER_VERSIONS.join(", ").replace(/, (\d+)$/, " and $1")} spoken words`));
  assert.ok(ask.includes("1. (no line)") && ask.includes("never add a name"));
  const back = caps.map((_, i) => (i === 2
    ? ["JAMAL: She has stared at that spot since admission.", "JAMAL: She has stared at that same spot since the day they admitted her.", "JAMAL: She has stared at that same spot since they admitted her, and never once blinked."]
    : i === 4
    ? ["VALENTINA: Every night she stared at one place here.", "JAMAL: Every night she stared at one place, and now something stares back.", "JAMAL: Every night she stared at one place in this room, and now something stared back."]
    : []));
  // the longest versions first (15 words each: 3.9 s given), then the line now longest one step down (13 words): 4.6 s ≥ 4
  const t = takeShorter(caps, pick, back, { over: 4 });
  assert.deepEqual(t.took, [2, 4]);
  assert.equal(t.captions[2], "JAMAL: She has stared at that same spot since the day they admitted her.");
  assert.equal(t.captions[4], "JAMAL: Every night she stared at one place in this room, and now something stared back.");
  const saved = (c: string[]) => spokenShotSeconds(caps[2]) + spokenShotSeconds(caps[4]) - spokenShotSeconds(c[2]) - spokenShotSeconds(c[4]);
  assert.ok(saved(t.captions) >= 4);
  // asked for less: the longest version of each; asked for more: further down — never another speaker's (VALENTINA's 8 words)
  assert.equal(takeShorter(caps, pick, back, { over: 1 }).captions[2], "JAMAL: She has stared at that same spot since they admitted her, and never once blinked.");
  const more = takeShorter(caps, pick, back, { over: 99 });
  assert.ok(saved(more.captions) > saved(t.captions));
  assert.equal(more.captions[4], "JAMAL: Every night she stared at one place, and now something stares back.");
  // a wrong answer changes nothing
  assert.deepEqual(takeShorter(caps, pick, [[]], { over: 2 }), { captions: caps, took: [] });
  // the engine: the beats first, then the one ask, then the beats again
  assert.ok(engine.includes("if (acted && grammar.beats && lengthFitOn() && tmpl.dialogue && !narrated && list.length && !asWritten) {"));
  assert.ok(engine.indexOf("const beatsFit = fitBeatSecs(list);") < engine.indexOf("if (now.total > now.target * 1.08) {"));
  assert.ok(engine.includes("jsonSchema: { name: \"dialogue_shorter\""));
});

test("W2: the page's board says the engine's own sum (filmSeconds) — and with the switch off, what it said before", () => {
  // (…only for a format that HAS the beats — the repair, 2026-12-02: a kids', cartoon, anime or sung film is counted as before)
  assert.ok(page.includes("totalSeconds={boardFit ? filmSeconds(treatment.scenes).total : treatment.scenes.reduce((a, s) => { const line = parseBeat(s.caption).line; return a + (line ? estimateSpeakSeconds(line) : seenOf(s) ? wordlessSeconds(s) : 0); }, 0)}"));
  assert.ok(page.includes("const boardFit = !!d.lengthFit && !tmpl?.cartoon && !tmpl?.drawn && !tmpl?.sung && !tmpl?.lipSyncSinger;"));
  assert.ok(page.includes("lengthFit: grammarOn() && lengthFitOn() && grammarFor({ dialogue: true }).beats,"));
  assert.ok(page.includes("import { filmSeconds, grammarOn, lengthFitOn } from \"../lib/acted-grammar\";"));
});

/* ═════════ W3 · UNSEEN VOICES ═════════ */

test("W3: the radio script's shot 3 — the caller's words in the host's mouth — is found; the shots that REPORT a voice are not", () => {
  const v = unseenVoiceShots(RADIO);
  assert.deepEqual(v.map((x) => x.at), [2]);
  assert.ok(v[0].why.includes("VALENTINA says \"you're lifting"));
  // the same picture, the line reported in her own voice: nothing to find (and no voice speaks in the picture)
  assert.deepEqual(unseenVoiceShots([{ visual: "Valentina slowly lifts her hand toward her headphones, then freezes.", caption: "VALENTINA: He says I'm touching my headphones. Right now." }]), []);
  assert.deepEqual(unseenVoiceShots([{ visual: "Valentina lifts her hand toward her headphones by the phone.", caption: "VALENTINA: He says you're lifting your hand right now." }]), [], "'he says you're …' is a report");
  // one of the two telling the OTHER what they are doing is a scene, not a voice
  assert.deepEqual(unseenVoiceShots([{ visual: "VALENTINA trembles by the phone while JAMAL watches her.", caption: "JAMAL: You're shaking, sit down before you fall over." }]), []);
  // a picture with a voice or the caller speaking, over a line by one of the two
  assert.deepEqual(unseenVoiceShots([{ visual: "A voice on the intercom whispers her name as JAMAL freezes.", caption: "JAMAL: That intercom has been dead since the fire." }]).map((x) => x.at), [0]);
  assert.deepEqual(unseenVoiceShots([{ visual: "The caller describes the room as VALENTINA grips the desk.", caption: "VALENTINA: Who gave you this number?" }]).map((x) => x.at), [0]);
  // the speaker's own voice is no unseen voice; a shot with no line is not read
  assert.deepEqual(unseenVoiceShots([{ visual: "Valentina's voice cracks as she answers the phone.", caption: "VALENTINA: Late night line, who is this?" }, { visual: "A voice fills the speaker.", caption: "" }]), []);
});

test("W3: held in the ONE rewrite that exists — a VOICE fault, its ask, and an answer taken only when the voice is out of the mouth", () => {
  assert.deepEqual(heldFaults({ scenes: RADIO }), [], "unset: not checked, as before");
  const faults = heldFaults({ scenes: RADIO, voices: true });
  assert.deepEqual(faults.map((f) => [f.rule, f.shots]), [["VOICE", [2]]]);
  const asked = heldAsk({ idea: "A late-night radio host keeps getting calls from a listener who describes, exactly, what the host is doing right now", two: ["VALENTINA", "JAMAL"], scenes: RADIO, faults });
  assert.deepEqual(asked.shots, [2]);
  assert.ok(asked.ask.includes("A VOICE NOBODY SEES SPEAKS THROUGH ONE OF THE TWO") && asked.ask.includes("REPEATS a fragment of it as reported speech") && asked.ask.includes("it has NO line (CAPTION \"\", no \"tone\")"));
  assert.ok(asked.ask.includes("REWRITE ONLY shots 3.") && asked.ask.includes("stays about as long (or has no line, where that is told above)"));
  const check = (s: typeof RADIO) => heldFaults({ scenes: s, voices: true });
  // (a) reported in her own voice
  const a = takeHeld(RADIO, [{ shot: 3, visual: "VALENTINA slowly lifts her hand toward her headphones, then freezes, staring at the console.", caption: "VALENTINA: He says I'm touching my headphones. Right now. How can he see that?", beat: "single" }], { faults, speakers: ["VALENTINA", "JAMAL"], check });
  assert.deepEqual(a.fixed, ["VOICE"]);
  assert.equal(a.scenes[2].caption, "VALENTINA: He says I'm touching my headphones. Right now. How can he see that?");
  assert.equal(a.scenes[2].where, STUDIO, "its WHERE is kept");
  // (b) a silent listening beat
  const b = takeHeld(RADIO, [{ shot: 3, visual: "VALENTINA listens at the console, her hand halfway to her headphones, JAMAL watching her.", caption: "", beat: "react", who: ["VALENTINA"], secs: 5 }], { faults, speakers: ["VALENTINA", "JAMAL"], check });
  assert.deepEqual(b.fixed, ["VOICE"]);
  assert.equal(b.scenes[2].caption, "");
  // still the voice's words in her mouth: not taken
  const c = takeHeld(RADIO, [{ shot: 3, visual: "A voice fills the speaker as VALENTINA lifts her hand.", caption: "VALENTINA: Now you're lifting your hand, just like that.", beat: "two" }], { faults, speakers: ["VALENTINA", "JAMAL"], check });
  assert.deepEqual(c.fixed, []);
  assert.deepEqual(c.scenes, RADIO);
});

test("W3: the writer is told, and the engine holds it in the existing rewrite — ACTED_UNSEEN_VOICE=off, neither", () => {
  for (const must of ["A VOICE NOBODY SEES IS NEVER IN A CAST MEMBER'S MOUTH", "REPEATS a fragment of it as reported speech", "\"He says I'm touching my headphones. Right now.\"", "the shot has NO line — a \"react\" or a \"hold\"", "No VISUAL has a voice or a caller speaking."]) assert.ok(UNSEEN_VOICE.includes(must), must);
  assert.equal(unseenVoiceOn({ ACTED_UNSEEN_VOICE: "off" }), false);
  assert.equal(unseenVoiceOn({}), true);
  // (…round 6's `once` rides the same call — tests/acted-round6-writer.test.ts)
  assert.ok(engine.includes("const voices = unseenVoiceOn();") && engine.includes("region: inParts ? partSizes[0] : undefined, ...(voices ? { voices } : {}), ...(truthOn ? { truth: { idea: topic, turn: turnAt } } : {}), ...(once ? { once } : {}), ...(everyOn ? { every } : {}), ...(horrorHeld ? {} : { plain: true }) });"));
  assert.ok(engine.includes("const unseenVoice = grammar.beats && unseenVoiceOn() ? UNSEEN_VOICE : \"\";"));
  // one held ask — no second one for voices
  assert.equal((engine.match(/name: "held_rewrite"/g) || []).length, 1);
});
