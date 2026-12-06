/* THE REPAIR OF THE SIXTH REVIEW'S WORK (2026-12-02) — what two reviews of the writer's words and the pictures' continuity found
 * on the real functions, each held here on the same inputs:
 *   · an insert's KEY WORD is read off its own words, not its comma-less key ("the hospital bed, …, nobody in it" was a "nobody";
 *     "the on-air phone line blinking red" was a "red") — acted-grammar.ts → thingHead, insertHeads, thingSeenAgain, motifOf;
 *   · a portrait read only ONCE is never held for the process (film-dialogue.server.ts → heldRead);
 *   · the board counts the engine's way only for a format with the beats (web.film.tsx → boardFit), and each place's clock is
 *     the sum of its own shots in that count (SceneBoard → shotSeconds);
 *   · "she"/"he" only in a film whose lines are English (film-engine.server.ts → nameHold);
 *   · the unseen-voice check no longer sends back "You're listening to Night Line…" or "in a low voice" (unseenVoiceShots);
 *   · "I heard Valentina is leaving" is never "I heard her is leaving"; "Oh, Valentina." is "Oh.", "Yes, Valentina?" is "Yes?";
 *     the figure's own words at a line's end stay; the host's own name in her own mouth stays; "And?" is never ANDRE's nickname;
 *   · a shot that opens on a sound is counted as long as it is cut (heardShots, cutShotSeconds);
 *   · the beats' seconds written into the script are what the engine films (fitBeatSecs, to its fixed point).
 * Every input below is a stock cast name or a line copied from the reviewers' probes. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  BEAT_SECONDS, beatOf, beatSeconds, cutShotSeconds, dropAddress, fillBeats, filmSeconds, fitBeatSecs, heardShots, heldFaults, insertHeads, motifOf,
  namesHeld, namesOnce, namesThing, shortFormsOf, spokenShotSeconds, thingHead, thingKey, thingSeenAgain, unseenVoiceShots, writtenSeconds,
} from "../app/lib/acted-grammar.ts";
import { HEARD_FIRST_SECONDS } from "../app/lib/acted-staging.ts";

const root = process.cwd();
const read = (...p: string[]) => fs.readFileSync(path.join(root, ...p), "utf8").replace(/\r\n/g, "\n");
const said = (r: { scenes: Array<{ caption?: string | null }> }) => r.scenes.map((s) => s.caption);
const G = { VALENTINA: "f" as const, JAMAL: "m" as const };

/* ═════════ ITEM 5 · THE THING'S KEY WORD ═════════ */

test("an insert's key word comes from its OWN words — the live writer's fifteen insert things", () => {
  const cases: Array<[string, string]> = [
    ["a red-digit clock on the station wall", "clock"],
    ["a folded note under the pillow", "note"],
    ["a phone system trace screen showing a disconnected number", "screen"],
    ["the red-digit wall clock above the door", "clock"],
    ["the on-air phone line blinking red on the console", "line"],
    ["the desk phone on the console, its red call-light blinking", "phone"],
    ["red-digit wall clock mounted above the nurses' station counter", "clock"],
    ["the switchboard light for suite nine, blinking on its own", ""],
    ["the smooth, undisturbed bedsheet", "bedsheet"],
    ["the hospital bed, blanket still shaped like a body, nobody in it", ""],
    ["a round wall clock above the nurses station", "clock"],
    ["the brass key lying on the top basement step", "key"],
    ["the brass key in the kitchen drawer", "key"],
    ["a small folded note tucked under the pillow", "note"],
    ["the crumpled note in a hand", "note"],
  ];
  for (const [thing, head] of cases) assert.equal(thingHead(thing), head, thing);
  // a colour or a light it gives is never the key word — but only AFTER the thing: before it, it describes the thing
  assert.equal(thingHead("a small blinking light on the desk"), "", "a light is a fixture, as before");
  assert.equal(thingHead("a ringing phone on the counter"), "phone");
  assert.equal(thingHead("the phone ringing"), "phone");
  assert.equal(thingHead("a clock glowing green"), "clock");
  // read off the comma-less KEY (a key no script holds any more), a "nobody" is still no thing
  assert.equal(thingHead(thingKey("the hospital bed, blanket still shaped like a body, nobody in it")), "");
  assert.equal(thingHead(thingKey("the on-air phone line blinking red on the console")), "line");
});

test("a later shot that says 'the red glow' or 'the chair with nobody in it' is handed NO insert's picture", () => {
  const console1 = "the on-air phone line blinking red on the console";
  const bed = "the hospital bed, blanket still shaped like a body, nobody in it";
  const script = [
    { visual: "v", caption: "VALENTINA: Night Line." },
    { visual: "Close on the console", caption: "", beat: "insert", thing: console1 },
    { visual: "Close on the bed", caption: "", beat: "insert", thing: bed },
    { visual: "v", caption: "" },
  ];
  const heads = insertHeads(script);
  assert.deepEqual(heads, { [thingKey(console1)]: "line", [thingKey(bed)]: "" });
  const shown = { [thingKey(console1)]: "/renders/insert-console.jpg", [thingKey(bed)]: "/renders/insert-bed.jpg" };
  for (const v of [
    "A close-up of VALENTINA's face, lit by the red glow of the on-air sign, eyes fixed on the dark glass",
    "VALENTINA leans into the microphone, the red ON AIR sign glowing above her",
    "VALENTINA turns back to the doorway, the corridor behind her with nobody in it",
    "JAMAL looks at the chair with nobody in it, his jaw tight",
  ]) assert.equal(thingSeenAgain(shown, v, heads), null, v);
  // …while the thing itself, named again, is still that insert's picture
  assert.equal(thingSeenAgain(shown, "VALENTINA stares at the phone line on the console", heads)?.url, "/renders/insert-console.jpg");
  // the motif: "red-digit wall clock mounted above …" is the clock an earlier insert drew (it was a "mounted")
  const clocks = { [thingKey("a red-digit clock on the station wall")]: "/renders/clock1.jpg" };
  assert.equal(motifOf(clocks, "red-digit wall clock mounted above the nurses' station counter", insertHeads([{ caption: "", beat: "insert", thing: "a red-digit clock on the station wall" }]))?.url, "/renders/clock1.jpg");
  assert.equal(motifOf(clocks, "the smooth, undisturbed bedsheet"), null);
  // with no heads (the old call), the key is read as before — and the note and the clock are found exactly as they were
  const notes = { [thingKey("a small folded note tucked under the pillow")]: "/renders/note.jpg" };
  assert.deepEqual(thingSeenAgain(notes, "JAMAL stares down at the note in his hand"), { key: "small folded note tucked under the pillow", head: "note", url: "/renders/note.jpg" });
  assert.ok(!namesThing("the red glow", "line"));
});

test("the engine hands the script's own key words to both calls — under ACTED_CONTINUITY (carryOn) only", () => {
  const eng = read("app", "lib", "film-dialogue.server.ts");
  assert.ok(eng.includes("const headsOfInserts = insertHeads(scenesArr);"));
  assert.ok(eng.includes("carryOn && beatOf(scene) !== \"insert\" ? thingSeenAgain(inserts, scene.visual, headsOfInserts) : null;"));
  assert.ok(eng.includes("const sameHead = !sameWords && carryOn ? motifOf(inserts, thing, headsOfInserts) : null;"));
});

/* ═════════ A PORTRAIT READ ONCE ═════════ */

test("a portrait is held only when BOTH reads came back — one read alone is neither held nor kept for the process", () => {
  const eng = read("app", "lib", "film-dialogue.server.ts");
  const fn = eng.slice(eng.indexOf("const heldRead = async ("), eng.indexOf("const seenReads = async ("));
  assert.ok(fn.includes("const readA = parseIdentityRead(x), readB = parseIdentityRead(y);"));
  assert.ok(fn.includes("const held = readA && readB ? agreedRead(readA, readB) : null;"));
  assert.ok(fn.indexOf("const held = readA && readB") < fn.indexOf("if (held) identityHeldCache.set(key, held);"), "nothing is cached that was not held");
  assert.ok(!fn.includes("agreedRead(parseIdentityRead(x), parseIdentityRead(y))"), "the one-read path is gone");
});

/* ═════════ THE BOARD'S CLOCK ═════════ */

test("the board counts the engine's way only for a format with the beats — and each place's clock is its own shots in that count", () => {
  const page = read("app", "routes", "web.film.tsx");
  assert.ok(page.includes("const boardFit = !!d.lengthFit && !tmpl?.cartoon && !tmpl?.drawn && !tmpl?.sung && !tmpl?.lipSyncSinger;"));
  assert.ok(page.includes("lengthFit: grammarOn() && lengthFitOn() && grammarFor({ dialogue: true }).beats,"));
  assert.ok(page.includes("shotSeconds={boardFit ? filmSeconds(treatment.scenes).shots : undefined}"));
  const board = read("app", "components", "film", "SceneBoard.tsx");
  assert.ok(board.includes("? loc.angles.reduce((a, g) => a + g.beats.reduce((b, x) => b + (shotSeconds[x.idx] || 0), 0), 0)"));
  assert.ok(board.includes(": loc.angles.reduce((a, g) => a + g.beats.reduce((b, x) => b + (x.line ? secondsOf(x.line) : x.secs || 0), 0), 0);"), "unset: as before");
});

/* ═════════ "SHE" IN SPANISH ═════════ */

test("'she'/'he' only for English lines — a Spanish, German or French film keeps the name", () => {
  const engine = read("app", "lib", "film-engine.server.ts");
  assert.ok(engine.includes("genders: langCode === \"en\" ? Object.fromEntries((opts.castGenders || []).filter((c) => c && c.name).map((c) => [c.name, c.gender])) : {} } : {};"));
  for (const caps of [
    ["JAMAL: Valentina sabe que ese número está muerto.", "JAMAL: Valentina no contesta el teléfono desde las dos."],
    ["JAMAL: Valentina weiß, dass die Nummer tot ist.", "JAMAL: Valentina hat seit zwei Uhr nicht abgenommen."],
    ["JAMAL: Valentina sait que ce numéro est mort.", "JAMAL: Valentina ne répond plus depuis deux heures."],
  ]) {
    const r = namesOnce(caps.map((c) => ({ caption: c })), ["VALENTINA", "JAMAL"], { forms: true, genders: {} });
    assert.deepEqual(said(r), caps);
    assert.equal(r.swapped, 0);
  }
});

/* ═════════ THE UNSEEN VOICE ═════════ */

test("the unseen-voice check passes ordinary lines — and still finds the radio bug, the intercom and the caller", () => {
  const fine = [
    { visual: "Valentina leans into the microphone, listening to the hum of the empty line, Jamal behind the glass.", caption: "VALENTINA: You're listening to Night Line, and every line is open tonight." },
    { visual: "Valentina takes the call on the studio phone, Jamal frozen at the glass.", caption: "VALENTINA: You're calling from a number that was cut off years ago." },
    { visual: "Jamal reaches for Valentina's shaking hand on the phone.", caption: "JAMAL: You're shaking. Give me the phone." },
    { visual: "Jamal backs away, scared, as Valentina holds the radio to her ear.", caption: "JAMAL: You're scaring me. Put the radio down." },
    { visual: "Valentina kneels by Jamal, breathing hard, the phone glowing between them.", caption: "VALENTINA: You're breathing too fast. Sit down." },
    { visual: "Jamal reads the note aloud in a low voice, reading it twice by the light of the phone.", caption: "JAMAL: Bed nine, two thirty, do not answer the call." },
    { visual: "Valentina, in a calm voice, tells the caller to hang up, Jamal watching her.", caption: "VALENTINA: I'm ending this call now. Goodnight." },
  ];
  for (const s of fine) assert.deepEqual(unseenVoiceShots([s]), [], s.caption);
  const found = [
    { visual: "A low, even voice fills the speaker as Valentina slowly lifts her hand toward her headphones, exactly as it says.", caption: "VALENTINA: Now you're lifting your right hand to your headphones, touching the left ear cup, just like that." },
    { visual: "A voice on the intercom whispers her name as JAMAL freezes.", caption: "JAMAL: That intercom has been dead since the fire." },
    { visual: "The caller describes the room as VALENTINA grips the desk.", caption: "VALENTINA: Who gave you this number?" },
    // (the narration alone, no voice in the picture: "you're lifting your …" over her lifting it)
    { visual: "Valentina lifts her hand toward her headphones by the phone.", caption: "VALENTINA: You're lifting your hand to your headphones now." },
  ];
  for (const s of found) assert.equal(unseenVoiceShots([s]).length, 1, s.caption);
  // a horror script whose only "fault" was a good line: nothing goes back now
  const script = [
    { visual: "Valentina slides a fader up on the console while Jamal leans against the glass.", where: "the studio", caption: "", beat: "hold", secs: 8 },
    { visual: "Valentina takes the call on the studio phone, Jamal frozen at the glass.", where: "the studio", caption: "VALENTINA: You're calling from a number that was cut off years ago." },
    { visual: "Jamal and Valentina turn to the black window where a tall shadow stands.", where: "the studio", caption: "" },
  ];
  assert.deepEqual(heldFaults({ scenes: script, voices: true }), []);
});

/* ═════════ NAMES ═════════ */

test("a name that is the SUBJECT of a clause stays; an object still becomes 'her'", () => {
  const r = namesHeld([
    { caption: "JAMAL: Valentina never takes calls after two." },
    { caption: "JAMAL: I heard Valentina is leaving the night shift." },
    { caption: "JAMAL: I saw Valentina was crying in the booth." },
    { caption: "JAMAL: We found Valentina had locked the door." },
    { caption: "JAMAL: I heard Valentina left before midnight." },
    { caption: "JAMAL: You need Valentina to sign the log." },
    { caption: "JAMAL: I told Valentina it was a prank." },
  ], ["VALENTINA", "JAMAL"], { genders: G });
  assert.deepEqual(said(r), [
    "JAMAL: Valentina never takes calls after two.",
    "JAMAL: I heard Valentina is leaving the night shift.",
    "JAMAL: I saw Valentina was crying in the booth.",
    "JAMAL: We found Valentina had locked the door.",
    "JAMAL: I heard Valentina left before midnight.",
    "JAMAL: You need her to sign the log.",
    "JAMAL: I told her it was a prank.",
  ]);
});

test("an address after 'Oh', 'Yes', 'Hey' leaves a whole line — the stop and the question are kept", () => {
  const r = namesHeld([
    { caption: "JAMAL: Oh, Valentina." },
    { caption: "JAMAL: Please, Valentina." },
    { caption: "JAMAL: Hey Valentina." },
    { caption: "JAMAL: Yes, Valentina?" },
    { caption: "JAMAL: Okay. Okay, Valentina. Breathe." },
    { caption: "JAMAL: Hey Valentina! Over here." },
    { caption: "JAMAL: No, Valentina. Don't." },
    { caption: "JAMAL: Listen, Valentina, it's nothing." },
    { caption: "JAMAL: Hey Valentina, the line's lit up again." },
  ], ["VALENTINA", "JAMAL"], { genders: G });
  // (RAISED ON PURPOSE — the owner, 2026-12-06: "millions of films … all realms" — overfit audit §4.4; it was "JAMAL: Okay. Okay.
  //  Breathe." — a long name was never said to its owner, not even once. The FIRST address that is not the line's last word now
  //  stays — "Okay, Valentina. Breathe." — every one at a line's end still goes, and so does every one after it.)
  assert.deepEqual(said(r), [
    "JAMAL: Oh.", "JAMAL: Please.", "JAMAL: Hey.", "JAMAL: Yes?", "JAMAL: Okay. Okay, Valentina. Breathe.", "JAMAL: Hey! Over here.", "JAMAL: No. Don't.",
    "JAMAL: Listen, it's nothing.", "JAMAL: Hey, the line's lit up again.",
  ]);
  assert.deepEqual(dropAddress("Look, Val, the trace.", "Val"), { line: "Look, the trace.", took: 1 }, "the writer's own case, as before");
});

test("the figure's own words at a line's end stay; a one-word name there still goes", () => {
  const names = ["VALENTINA", "JAMAL", "the old patient in bed nine"];
  const r = namesOnce([
    { caption: "VALENTINA: Nobody on this ward has heard a sound out of her, the old patient in bed nine." },
    { caption: "VALENTINA: Bed nine has not made one sound all night, Jamal." },
  ], names, { forms: true, genders: G });
  assert.deepEqual(said(r), [
    "VALENTINA: Nobody on this ward has heard a sound out of her, the old patient in bed nine.",
    "VALENTINA: Bed nine has not made one sound all night.",
  ]);
});

test("the host's own name in her own mouth is hers — the same words from anybody else are an address", () => {
  const r = namesHeld([{ caption: "VALENTINA: Valentina. Night Line, you're on the air." }, { caption: "JAMAL: Valentina. The phone." }], ["VALENTINA", "JAMAL"], { genders: G });
  assert.deepEqual(said(r), ["VALENTINA: Valentina. Night Line, you're on the air.", "JAMAL: The phone."]);
});

test("an everyday word a stock name begins with is never its nickname (ANDRE → 'And', THEO → 'The', DIEGO → 'Die')", () => {
  assert.deepEqual(shortFormsOf("ANDRE", ["ANDRE", "VALENTINA"]), ["ANDR"]);
  assert.deepEqual(shortFormsOf("THEO", ["THEO", "MEI"]), []);
  assert.deepEqual(shortFormsOf("DIEGO"), ["DIEG"]);
  assert.deepEqual(shortFormsOf("HASAN"), ["HASA"]);
  assert.deepEqual(shortFormsOf("MAYA"), []);
  const caps = ["VALENTINA: And? What did the caller say?", "VALENTINA: And... nothing. Just static.", "MEI: The— the door is open.", "MEI: Wait. The... the bed is empty."];
  assert.deepEqual(said(namesOnce(caps.map((c) => ({ caption: c })), ["VALENTINA", "ANDRE", "MEI", "THEO"], { forms: true, genders: G })), caps);
  // …and VALENTINA's own invented short forms still go
  assert.deepEqual(shortFormsOf("VALENTINA"), ["VALENTIN", "VALENTI", "VALENT", "VALEN", "VALE", "VAL"]);
});

/* ═════════ LENGTH ═════════ */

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

test("a shot that OPENS ON A SOUND is counted as it is cut — its line and the sound before it", () => {
  assert.deepEqual(heardShots(RADIO), [false, false, true, false, false, false, true, false], "'A low, even voice fills the speaker', 'The phone rings twice'");
  const cut = cutShotSeconds(RADIO);
  RADIO.forEach((s, i) => assert.equal(cut[i], [2, 6].includes(i) ? Math.round((spokenShotSeconds(s.caption) + HEARD_FIRST_SECONDS) * 100) / 100 : spokenShotSeconds(s.caption), `shot ${i + 1}`));
  // a planned single is told no sound first: counted as its line
  assert.deepEqual(heardShots(RADIO.map((s, i) => (i === 2 ? { ...s, beat: "single" } : s))), [false, false, false, false, false, false, true, false]);
  // never more than the longest take
  assert.ok(cutShotSeconds([{ visual: "A knock at the door.", caption: `JAMAL: ${"word ".repeat(40)}.` }])[0] <= 10);
  // the sum, the engine's beats and the writer's check are the same count
  const now = filmSeconds(RADIO);
  assert.equal(now.shots[2], cut[2]);
  assert.ok(Math.abs(now.total - now.target) <= now.target * 0.05, `${now.total} s for ${now.target}`);
  assert.deepEqual(fillBeats(beatSeconds(RADIO), RADIO, undefined, { fit: true }).filter((_, i) => beatOf(RADIO[i])), now.shots.filter((_, i) => beatOf(RADIO[i])));
  assert.equal(writtenSeconds(RADIO), Math.round(RADIO.reduce((a, s, i) => a + (beatOf(s) ? beatSeconds(RADIO)[i] : cut[i]), 0) * 10) / 10);
  // ACTED_LENGTH_FIT=off: fillBeats exactly as before
  assert.deepEqual(fillBeats(beatSeconds(RADIO), RADIO, undefined, { fit: false }), [12, 0, 0, 0, 4, 0, 0, 0]);
});

test("the beats' seconds written into a script are the seconds the engine films from it — 3,911 random scripts", () => {
  let seed = 12345;
  const rnd = (n: number) => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed % n; };
  const line = (k: number) => `OMAR: ${Array.from({ length: k }, (_, j) => (j % 6 === 5 ? "word," : "word")).join(" ")}.`;
  let tried = 0;
  for (let t = 0; t < 4000; t++) {
    const n = 6 + rnd(10);
    const s: Array<Record<string, unknown>> = [];
    for (let i = 0; i < n; i++) {
      const r = rnd(10);
      if (i === n - 1) { s.push({ visual: "v", caption: "" }); continue; }
      if (r === 0 && i === 0) s.push({ visual: "v", caption: "", beat: "hold", secs: 5 + rnd(8) });
      else if (r === 0 && i > 0) s.push({ visual: "v", caption: "", beat: "hold", secs: 5 + rnd(8) });
      else if (r === 1 && i > 0) s.push({ visual: "v", caption: "", beat: "insert", thing: "a test clock", secs: 3 + rnd(2) });
      else if (r === 2 && i > 0) s.push({ visual: "v", caption: "", beat: "react", who: ["OMAR"], secs: 4 + rnd(5) });
      else s.push({ visual: "v", caption: line(6 + rnd(20)) });
    }
    if (!s.some((x) => beatOf(x))) continue;
    tried++;
    const w = fitBeatSecs(s);
    const shown = w.scenes.map((x) => (beatOf(x) ? Number(x.secs) : 0));
    const filmed = fillBeats(beatSeconds(w.scenes), w.scenes, undefined, { fit: true });
    assert.deepEqual(shown, filmed, `script ${t}`);
    assert.deepEqual(fitBeatSecs(w.scenes).changed, [], `script ${t}: fitting what is fitted changes nothing`);
    assert.equal(filmSeconds(w.scenes).total, filmSeconds(s).total, `script ${t}: the total is the same`);
    w.scenes.forEach((x, i) => { const k = beatOf(x); if (k) assert.ok(Number(x.secs) >= BEAT_SECONDS[k].min && Number(x.secs) <= BEAT_SECONDS[k].max); else assert.strictEqual(x, s[i], "a shot that is no beat is the same object"); });
    assert.deepEqual(w.changed, s.map((x, i) => (beatOf(x) && Number(x.secs) !== Number(w.scenes[i].secs) ? i : -1)).filter((i) => i >= 0));
  }
  assert.equal(tried, 3911);
});

/* ═════════ A NAME IN A LIST OF THE CAST (the repair's own find) ═════════ */
test("a list of the cast keeps every name: 'me, Omar, Valentina.' is never 'me.'", async () => {
  const { inNameList } = await import("../app/lib/acted-grammar.ts");
  const cast = ["VALENTINA", "OMAR", "JAMAL"];
  assert.equal(inNameList("It was the three of us that night: me, Omar, Valentina.", "VALENTINA", cast), true);
  assert.equal(inNameList("It was the three of us that night: me, Omar, Valentina.", "OMAR", cast), true);
  assert.equal(inNameList("Omar, and Valentina saw it too.", "VALENTINA", cast), true);
  assert.equal(inNameList("Come here, Valentina.", "VALENTINA", cast), false);
  assert.equal(inNameList("Tell him, Omar.", "OMAR", cast), false);
  const caps = ["JAMAL: Omar said it first.", "JAMAL: It was the three of us that night: me, Omar, Valentina.", "OMAR: Valentina, Jamal, stop it."];
  const r = namesOnce(caps.map((c) => ({ caption: c })), cast, { forms: true, genders: { VALENTINA: "f", OMAR: "m", JAMAL: "m" } });
  assert.equal(said(r)[1], "JAMAL: It was the three of us that night: me, Omar, Valentina.");
  assert.equal(said(r)[2], "OMAR: Valentina, Jamal, stop it.", "two names said together are a list too — kept as written");
  // (an address with no other cast name beside it still goes)
  const r2 = namesOnce([{ caption: "JAMAL: Come here, Valentina." }], cast, { forms: true, genders: G });
  assert.equal(said(r2)[0], "JAMAL: Come here.");
});
