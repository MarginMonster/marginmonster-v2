/* ROUND 11 — A FOUND NOTE IS READ; A CALL NOBODY MADE; THE PLACE'S CLOCK; A HORROR POSTER THAT DOES NOT BEAM (2026-12-02).
 *   W10 · NOTE   — "The Corner's Own Note" (live, build b0aafe07, 14:00Z — REBUILT below from FOLLOWUPS.md W10/W11: the live script
 *                  was not saved; stock cast VALENTINA and JAMAL, its figure CORDELIA): the note's insert says "its handwriting
 *                  unreadable scrawl" and no line ever says what it says. And the writer lab's saved scripts, copied word for word:
 *                  round-5/mock/nurse-4 ("What does it say? Read it…" — then the ending) and round-1-fix/mock-on/nurse-6 ("The note was
 *                  under her pillow…") are never read; live-after2/nurse-13e (its insert reads 2:30, and "It says right now") and
 *                  live-after/nurse-13 ("It said she isn't looking at the corner…") are.
 *   W11 · CALLED — the same film's shot 10, "You called my name like something was wrong", after a shot 9 said to the empty room; and the
 *                  lab's live-after/nurse-13, shot 10: Jamal hurries in — "I came as fast as I could" — and nobody had called him.
 *   CLOCK        — the 12-02 board drew the station with a round analog wall clock at about 3:40; the insert is "a digital clock
 *                  mounted above the nurses station" reading 2:30 (scratchpad ninth/seed6-1280.jpg): the place is told that clock.
 *   POSTER       — a horror or thriller poster is billed with the film's calm heads; style A unchanged.
 * The probe over every saved writer-lab script (live-*, round-*; 49 scripts): NOTE 6 (nurse-4 ×4 copies, nurse-6 ×2), CALLED 6 (the
 * nurse-13 of live-after and its five round-5 copies) — each one read and judged a true fault; every script that reads its note is
 * left alone. Every switch =off is held to the old answer. Pure: nothing is drawn, nothing is read but this checkout's own source. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  POSTER_CALM_GENRES, callHeardOn, calledFaults, clockSameOn, heldAsk, heldFaults, noteFaults, noteNamed, noteReadOn, placeClockNote, posterCalmCast,
  posterCalmFor, posterCalmOn, saysWhatItSays, takeHeld, type HeldFault,
} from "../app/lib/acted-grammar.ts";

type Scene = { visual: string; caption?: string; where?: string; beat?: string; thing?: string; reads?: string; secs?: number; who?: string[]; solo?: string; feel?: string; tone?: string; button?: string };
const STATION = "a quiet hospital ward corridor at night, dim fluorescent lights, a nurses' station with monitors glowing";
const NINE = "room nine, a dim patient room at night, one bed, a dark corner by the window";
const PAIR = ["VALENTINA", "JAMAL"];
/** The Corner's Own Note — REBUILT from FOLLOWUPS.md W10 and W11 (the live script was not saved). */
const OWN_NOTE: Scene[] = [
  { visual: "Valentina and Jamal sit at the nurses' station, Jamal slowly stamping a chart while the ward hums around them.", where: STATION, beat: "hold", secs: 8 },
  { visual: "Through the open door of room nine, far down the corridor, Valentina and Jamal see CORDELIA lying rigid in her bed, staring into the dark corner.", where: STATION, beat: "hold", secs: 8 },
  { visual: "Valentina pushes a clipboard aside and rubs her thumb along the edge of the counter.", caption: "VALENTINA: She stares into that same dark spot every single night, same hour, never moving.", where: STATION, beat: "two" },
  { visual: "Jamal leans back, folding his arms, shaking his head at the glowing monitors.", caption: "JAMAL: Creeps me out worse than anything else on this whole ward, I'm telling you.", where: STATION, beat: "over" },
  { visual: "A digital clock mounted above the nurses station glows in the dim light.", where: STATION, beat: "insert", thing: "a digital clock mounted above the nurses station", reads: "2:30", secs: 4 },
  { visual: "Valentina steps alone into room nine and finds the bed flat and empty beneath the blanket.", caption: "VALENTINA: Okay. Okay, she can't have gone far, she can barely sit up on her own.", where: NINE, solo: "VALENTINA" },
  { visual: "Valentina lifts the pillow and pulls a folded note out from under it, her fingers shaking.", caption: "VALENTINA: There's something under here. Why would there be anything under here for me?", where: NINE, solo: "VALENTINA" },
  { visual: "A folded note in a trembling hand, its handwriting unreadable scrawl.", where: NINE, beat: "insert", thing: "a folded note, its handwriting unreadable scrawl", solo: "VALENTINA", secs: 4 },
  { visual: "Valentina stands alone by the empty bed, the note shaking in her hand, staring at the dark corner.", caption: "VALENTINA: Where did you go? You can barely stand without somebody holding your arm.", where: NINE, solo: "VALENTINA" },
  { visual: "Jamal hurries into room nine and stops beside Valentina at the empty bed.", caption: "JAMAL: You called my name like something was wrong. What happened in here?", where: NINE, beat: "two" },
  { visual: "Valentina holds the note out to Jamal beside the empty bed.", caption: "VALENTINA: Her bed is empty, and this was waiting under her pillow for me.", where: NINE, beat: "two" },
  { visual: "Jamal turns with Valentina toward the dark corner by the window.", caption: "JAMAL: Don't look at the corner yet. Just stay right here next to me.", where: NINE, beat: "over" },
  { visual: "In the dark corner by the window, CORDELIA stands pressed into the shadow, silver hair loose, her unblinking eyes on Valentina and Jamal.", where: NINE, button: "blackout" },
];
/** writer lab, round-5/mock/nurse-4.json (word for word) */
const NURSE_4: Scene[] = [{"visual":"Valentina pushes open the door of room nine and finds the bed empty, sheets thrown back and flat.","caption":"VALENTINA: Jamal, come look at this, bed nine is completely empty right now.","where":"a quiet hospital ward corridor outside room nine at night, dim fluorescent light","beat":"two","solo":"VALENTINA"},{"visual":"Jamal walks in to join Valentina beside the empty bed, and lifts a folded note out from under the flattened pillow.","caption":"JAMAL: There's a note here, tucked right under where her head would be.","where":"the inside of room nine, an empty hospital bed and a dark corner beyond it","beat":"two"},{"visual":"Close on the note in Jamal's hand, its folded paper edge trembling slightly as his fingers hold it steady.","caption":"VALENTINA: What does it say? Read it, I can't just stand here guessing.","where":"the inside of room nine, an empty hospital bed and a dark corner beyond it"},{"visual":"In the dark corner the old patient in bed nine stands small and still, candle-wax pale, one eye open far too wide and unblinking.","where":"the inside of room nine, an empty hospital bed and a dark corner beyond it"}];
/** writer lab, round-1-fix/mock-on/nurse-6.json (word for word) */
const NURSE_6: Scene[] = [{"visual":"VALENTINA and JAMAL stand at the foot of bed nine, the old patient's chart between them.","where":"room nine, a dim single hospital room at night","beat":"hold"},{"visual":"VALENTINA taps the chart while JAMAL glances across the room: in bed nine the old patient in bed nine sits upright, staring at the dark corner.","caption":"VALENTINA: She has not said one word in three weeks, she only watches the dark.","where":"room nine, a dim single hospital room at night","beat":"two"},{"visual":"VALENTINA and JAMAL back at the nurses' station, the desk lamp buzzing.","caption":"JAMAL: At half past two her call light came on, and nobody was in there.","where":"the nurses' station on a dim hospital ward at night","beat":"two"},{"visual":"A red-digit clock on the station wall reads 2:30.","where":"the nurses' station on a dim hospital ward at night","beat":"insert","thing":"a red-digit clock on the station wall","reads":"2:30"},{"visual":"VALENTINA and JAMAL stand by the empty bed nine, the note unfolded in her hand.","caption":"VALENTINA: The note was under her pillow, and now the sheets are flat and cold.","where":"room nine, a dim single hospital room at night","beat":"two"},{"visual":"In the unlit corner of room nine, far from VALENTINA and JAMAL, the old patient in bed nine stands still, facing the wall.","where":"room nine, a dim single hospital room at night"}];
/** writer lab, live-after2/nurse-13e.json (word for word) */
const NURSE_13E: Scene[] = [{"visual":"Valentina and Jamal sit at the nurses' station, a chart open between them, the ward humming in silence.","where":"a quiet hospital ward corridor at night, fluorescent lights humming, linoleum floors","beat":"hold"},{"visual":"Jamal taps a pen twice on the counter, nodding toward the open door of room nine down the corridor.","caption":"Jamal: She hasn't moved an inch in three hours, I timed her on my break.","where":"a quiet hospital ward corridor at night, fluorescent lights humming, linoleum floors"},{"visual":"Through the open door, Valentina and Jamal see The Old Patient In Bed Nine sitting up, staring at her dark corner.","caption":"Valentina: Every night it's worse, like she's waiting for the corner to finally answer her back.","where":"a quiet hospital ward corridor at night, fluorescent lights humming, linoleum floors"},{"visual":"The digital wall clock behind the nurses' station ticks forward silently, its red digits glowing in the empty corridor.","where":"a quiet hospital ward corridor at night, fluorescent lights humming, linoleum floors","beat":"insert","thing":"a digital wall clock behind the nurses station","reads":"2:30"},{"visual":"Valentina closes the chart slowly and glances down the corridor toward room nine's open door, her hand pausing.","caption":"Jamal: You're doing it too now, staring like she does. Come on, it's almost time to round.","where":"a quiet hospital ward corridor at night, fluorescent lights humming, linoleum floors"},{"visual":"Valentina walks alone down the corridor, pushing open the door marked nine to look inside.","caption":"VALENTINA: It's almost half past, I'll just check on her before we finish the rounds.","where":"a quiet hospital ward corridor at night, fluorescent lights humming, linoleum floors","solo":"VALENTINA"},{"visual":"A digital wall clock behind the nurses station, its red digits changed since last shown.","where":"a quiet hospital ward corridor at night, fluorescent lights humming, linoleum floors","beat":"insert","thing":"a digital wall clock behind the nurses station","reads":"2:30","solo":"VALENTINA"},{"visual":"Valentina stands in the doorway staring at the flat, cold blanket where a body should be.","caption":"VALENTINA: Her bed's empty. The blanket's not even warm, like nobody's been in it all night.","where":"a quiet hospital ward corridor at night, fluorescent lights humming, linoleum floors","solo":"VALENTINA"},{"visual":"The trembling hand lifts the pillow and pulls out a folded note tucked beneath it.","where":"a quiet hospital ward corridor at night, fluorescent lights humming, linoleum floors","beat":"insert","thing":"a folded handwritten note tucked under the pillow","solo":"VALENTINA"},{"visual":"Jamal reaches Valentina beside the empty bed in room nine and leans close to read the note trembling in her hand.","caption":"JAMAL: Read it again, slow, because I don't think I heard that right the first time.","where":"room nine, a dim hospital room with one bed, painted walls, a dark corner by the window","beat":"over"},{"visual":"Close on the folded handwritten note in a hand, one line of shaky writing naming a time.","where":"room nine, a dim hospital room with one bed, painted walls, a dark corner by the window","beat":"insert","thing":"a folded handwritten note","reads":"2:30"},{"visual":"Valentina lowers the note and turns her head slowly toward the dark corner by the window, Jamal watching her.","caption":"VALENTINA: It says right now. And that corner, we never once checked that corner tonight.","where":"room nine, a dim hospital room with one bed, painted walls, a dark corner by the window","beat":"two"},{"visual":"In the dark corner by the window, THE OLD PATIENT IN BED NINE stands rigid, sunken eyes wet and fixed on Valentina and Jamal.","where":"room nine, a dim hospital room with one bed, painted walls, a dark corner by the window"}];
/** writer lab, live-after/nurse-13.json (word for word) */
const NURSE_13: Scene[] = [{"visual":"Jamal taps a pen twice on the night station desk while Valentina slowly rolls a chart cart to a stop beside him.","where":"a dim hospital ward corridor at night, pale fluorescent light humming","beat":"hold"},{"visual":"Jamal slides a half-eaten sandwich across the desk toward Valentina, who waves it off with a tired smile.","caption":"JAMAL: Eat something, Valentina, you've been running on coffee since midnight again, honestly.","where":"a dim hospital ward corridor at night, pale fluorescent light humming","beat":"two"},{"visual":"Valentina pushes the sandwich back toward Jamal and taps the cart's folder shut with one finger.","caption":"VALENTINA: Coffee doesn't judge me at three in the morning, your sandwich definitely would.","where":"a dim hospital ward corridor at night, pale fluorescent light humming","beat":"over"},{"visual":"Through room nine's open door, Jamal and Valentina both see THE PATIENT IN BED NINE sitting upright, staring into the dark corner.","caption":"JAMAL: She's at it again, same corner, same stillness, every single night like clockwork.","where":"a dim hospital ward corridor at night, pale fluorescent light humming","beat":"two"},{"visual":"Valentina glances down at the wall clock, then squeezes Jamal's arm once before letting go.","caption":"VALENTINA: Almost nine o'clock check, I'll go first, you finish that sandwich of yours.","where":"a dim hospital ward corridor at night, pale fluorescent light humming","beat":"over"},{"visual":"Valentina pushes open the door of room nine and crosses to the bed, which lies flat and empty.","caption":"VALENTINA: Okay, time for your two-thirty check, let's see how you're doing tonight.","where":"room nine, a single hospital bed by a dark corner, machines softly beeping","beat":"two","solo":"VALENTINA"},{"visual":"The blanket still holds the shape of a body, flat and sunken where the patient lay, the bed empty.","where":"room nine, a single hospital bed by a dark corner, machines softly beeping","beat":"insert","thing":"the hospital bed, blanket still shaped like a body, nobody in it","solo":"VALENTINA"},{"visual":"Valentina lifts the pillow and finds a folded note tucked beneath it, her hand trembling as she opens it.","caption":"VALENTINA: She's gone, but the monitors are still beeping like she's right here, that's not possible.","where":"room nine, a single hospital bed by a dark corner, machines softly beeping","beat":"single","solo":"VALENTINA"},{"visual":"Valentina reads the note again, her eyes widening as the paper shakes harder in her fingers.","where":"room nine, a single hospital bed by a dark corner, machines softly beeping","beat":"react","solo":"VALENTINA"},{"visual":"Jamal hurries in to Valentina, sweeping his flashlight beam low across the flat, empty bed between them.","caption":"JAMAL: I came as fast as I could, tell me again exactly what that note said to you.","where":"room nine, a single hospital bed by a dark corner, machines softly beeping","beat":"two"},{"visual":"Valentina sweeps her flashlight along the skirting board and under the bed frame, finding only bare floor.","caption":"VALENTINA: It said she isn't looking at the corner, she's listening for us to come in.","where":"room nine, a single hospital bed by a dark corner, machines softly beeping","beat":"two"},{"visual":"Jamal's flashlight beam drifts, trembling, toward the dark corner the old woman always stared at.","where":"room nine, a single hospital bed by a dark corner, machines softly beeping","beat":"react"},{"visual":"The combined flashlight beams settle on THE PATIENT IN BED NINE pressed into the dark corner, bare feet together, facing the wall, unmoving, her thin white hair hanging still, and slowly her head begins to tilt to one side as neither nurse moves.","where":"room nine, a single hospital bed by a dark corner, machines softly beeping"}];

const root = process.cwd();
const read = (...p: string[]) => fs.readFileSync(path.join(root, ...p), "utf8").replace(/\r\n/g, "\n");
const grammarSrc = read("app", "lib", "acted-grammar.ts");
const engine = read("app", "lib", "film-engine.server.ts");
const dialogue = read("app", "lib", "film-dialogue.server.ts");
const rules = (f: HeldFault[]) => f.map((x) => x.rule);
/** run with these switches set, then put them back */
function withEnv<T>(env: Record<string, string>, fn: () => T): T {
  const was = Object.fromEntries(Object.keys(env).map((k) => [k, process.env[k]]));
  Object.assign(process.env, env);
  try { return fn(); } finally { for (const [k, v] of Object.entries(was)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; } }
}

/* ═════════ W10 · A FOUND NOTE IS READ ═════════ */

test("W10 · the live film's note is never read: NOTE asks the first line after its insert to say what it says", () => {
  const f = noteFaults(OWN_NOTE, { plain: false });
  assert.equal(f.length, 1);
  assert.equal(f[0].rule, "NOTE");
  assert.deepEqual(f[0].shots, [8], "shot 9 — the first line after the insert of shot 8");
  assert.match(f[0].why, /the note found in shot 7 \(shown close in shot 8\) is never read/);
  assert.match(f[0].ask!, /THE NOTE IS NEVER READ/);
  assert.match(f[0].ask!, /REWRITE shot 9's line \(VALENTINA's\) — the same speaker, about as long — so that it SAYS WHAT THE NOTE SAYS/);
  assert.match(f[0].ask!, /Its VISUAL stays as it is, and so does every insert\./);
  // (off: no NOTE)
  assert.deepEqual(noteFaults(OWN_NOTE, { plain: false, env: { ACTED_NOTE_READ: "off" } }), []);
  assert.equal(noteReadOn({ ACTED_NOTE_READ: "off" }), false);
  assert.equal(noteReadOn({}), true);
});

test("W10 · the lab's scripts — nurse-4 and nurse-6 never read their note (true faults); nurse-13e and nurse-13 do", () => {
  // nurse-4: "What does it say? Read it…" — then the ending: shot 3 is asked (never shot 4, the horror ending's)
  const four = noteFaults(NURSE_4, { plain: false });
  assert.deepEqual(four.map((x) => [x.rule, x.shots]), [["NOTE", [2]]]);
  // nurse-6: the note is found in shot 5 and the next shot is the ending — the find's own line is asked
  const six = noteFaults(NURSE_6, { plain: false });
  assert.deepEqual(six.map((x) => [x.rule, x.shots]), [["NOTE", [4]]]);
  // nurse-13e: its insert reads 2:30 and "It says right now"; nurse-13: "It said she isn't looking at the corner…"
  assert.deepEqual(noteFaults(NURSE_13E, { plain: false }), []);
  assert.deepEqual(noteFaults(NURSE_13, { plain: false }), []);
  // (a line that reads it, put into nurse-4's shot 3, holds it)
  const fixed = NURSE_4.map((s, i) => (i === 2 ? { ...s, caption: "VALENTINA: It says she was never staring at the corner. She was waiting." } : s));
  assert.deepEqual(noteFaults(fixed, { plain: false }), []);
  // (a film that takes it AWAY unread means it so — round 6c's good twist, word for word: the letter slid up her sleeve)
  const STUDY = "a dim study at night, a green-shaded desk lamp, a cold fireplace";
  const twist: Scene[] = [
    { where: STUDY, beat: "hold", visual: "Omar unfolds a letter on the desk under the green lamp." },
    { where: STUDY, visual: "Mei slides the letter up her sleeve as Omar bends to the fireplace.", caption: "MEI: Check the ashes. He burned something in a hurry, look at the grate." },
    { where: STUDY, visual: "Omar straightens and turns to the desk, but the letter is gone.", caption: "OMAR: The letter. Mei, the letter was right here a second ago." },
  ];
  assert.deepEqual(noteFaults(twist, { plain: true }), []);
  assert.deepEqual(rules(noteFaults(twist.map((s, i) => (i === 1 ? { ...s, visual: "Mei leans over the letter as Omar bends to the fireplace." } : i === 2 ? { ...s, visual: "Omar straightens and turns to the desk." } : s)), { plain: true })), ["NOTE"], "…kept on the desk and never read, it is asked");
  // (a film that is not horror may end on the line that reads it — `plain`; a horror film's last shot never: R3's)
  const spokenEnd = NURSE_6.map((s, i) => (i === 5 ? { ...s, caption: "JAMAL: Nobody is in that corner. Nobody has ever been in that corner." } : s));
  assert.deepEqual(noteFaults(spokenEnd, { plain: true }).map((x) => x.shots), [[5]]);
  assert.deepEqual(noteFaults(spokenEnd, { plain: false }).map((x) => x.shots), [[4]]);
});

test("W10 · what reads a note, and what is a note — read as a viewer would hear it", () => {
  for (const yes of ["VALENTINA: It says she's not staring at the corner.", "JAMAL: The note says she was never alone in this room.", "VALENTINA: It said she isn't looking at the corner.", "JAMAL: It just says stop checking the corner.", "VALENTINA: She wrote my name, three times.", "JAMAL: It's addressed to you.", "VALENTINA: It reads, room nine, two thirty.", "JAMAL: Just one line — 'She let me go.'"]) assert.ok(saysWhatItSays(yes), yes);
  for (const no of ["VALENTINA: What does it say? Read it, I can't just stand here guessing.", "JAMAL: Tell me again exactly what that note said to you.", "VALENTINA: I don't want to know what it says.", "JAMAL: It says nothing at all.", "VALENTINA: She wrote this. She actually sat here and wrote this.", "JAMAL: Read it again, slow.", "VALENTINA: I don't want to be the one who reads it.", ""]) assert.ok(!saysWhatItSays(no), no);
  assert.equal(noteNamed("a folded handwritten note held open in a trembling hand"), "note");
  assert.equal(noteNamed("the patient's letter on the nightstand"), "letter");
  assert.equal(noteNamed("Jamal reads the text message on his phone"), "message");
  for (const none of ["Mei holds a high note as the organ swells", "the message light blinking on the console", "a note of panic in her voice", "Valentina flips through her notes at the station", "she notes the time"]) assert.equal(noteNamed(none), "", none);
});

/* ═════════ W11 · A CALL NOBODY MADE ═════════ */

test("W11 · the live film's 'You called my name' — nobody called: CALLED asks that line", () => {
  const f = calledFaults(OWN_NOTE, { people: PAIR, plain: false });
  assert.equal(f.length, 1);
  assert.deepEqual([f[0].rule, f[0].shots], ["CALLED", [9]]);
  assert.match(f[0].why, /shot 10's line says "You called my name", and nobody did/);
  assert.match(f[0].ask!, /A CALL NOBODY MADE/);
  assert.match(f[0].ask!, /REWRITE shot 10's line — the same speaker, about as long — so that it never says anybody called, shouted, texted or sent for JAMAL/);
  // (off: no CALLED)
  assert.deepEqual(calledFaults(OWN_NOTE, { people: PAIR, plain: false, env: { ACTED_CALL_HEARD: "off" } }), []);
  assert.equal(callHeardOn({ ACTED_CALL_HEARD: "off" }), false);
  // (the lab's nurse-13: Jamal hurries in — "I came as fast as I could" — and nobody had called him)
  const lab = calledFaults(NURSE_13, { people: PAIR, plain: false });
  assert.deepEqual(lab.map((x) => [x.rule, x.shots]), [["CALLED", [9]]]);
  assert.match(lab[0].why, /"I came as fast as I could"/);
});

test("W11 · a call that WAS made — a line that calls, a cry in the picture, a phone — holds; so does a call before the film", () => {
  const at = (i: number, s: Partial<Scene>) => OWN_NOTE.map((x, k) => (k === i ? { ...x, ...s } : x));
  // shot 9's line calls him by name
  assert.deepEqual(calledFaults(at(8, { caption: "VALENTINA: Jamal? Jamal, come in here, now." }), { people: PAIR, plain: false }), []);
  // …or "in here", "help"
  assert.deepEqual(calledFaults(at(8, { caption: "VALENTINA: I need help in here, right now, please." }), { people: PAIR, plain: false }), []);
  // …or the picture has her cry out
  assert.deepEqual(calledFaults(at(8, { visual: "Valentina cries out toward the corridor, the note shaking in her hand." }), { people: PAIR, plain: false }), []);
  // …or shot 10's own picture has him hear it
  assert.deepEqual(calledFaults(at(9, { visual: "Hearing Valentina's call from room nine, Jamal hurries in beside her." }), { people: PAIR, plain: false }), []);
  // a call before the film began — said by somebody the film had not shown — is no call it owes
  const opens: Scene[] = [{ visual: "Mei hurries into the dark lobby where Omar waits by the stairs.", caption: "MEI: You called me at midnight, so tell me what's wrong.", where: "a hotel lobby at night", beat: "two" }, { visual: "Omar points up the stairs.", caption: "OMAR: Room nine. Listen.", where: "a hotel lobby at night", beat: "two" }];
  assert.deepEqual(calledFaults([{ visual: "The empty lobby, its lamp buzzing.", where: "a hotel lobby at night", beat: "hold" }, ...opens], { people: ["MEI", "OMAR"], plain: true }), []);
  // never "you called it" (a guess come true) or "you called me a liar"
  assert.deepEqual(calledFaults(at(9, { caption: "JAMAL: You called it, she really is gone from that bed." }), { people: PAIR, plain: false }), []);
  assert.deepEqual(calledFaults(at(9, { caption: "JAMAL: You called me a coward an hour ago, and here I am." }), { people: PAIR, plain: false }), []);
  // "Why did you scream?" with nobody screaming is the same fault, arrival or not
  const scream = at(9, { visual: "Jamal stands beside Valentina at the empty bed.", caption: "JAMAL: Why did you scream? I could hear it down the whole corridor." });
  assert.deepEqual(rules(calledFaults(scream, { people: PAIR, plain: false })), ["CALLED"]);
  // the horror ending's shot is never asked (R3 holds it: no line)
  const last = OWN_NOTE.map((x, k) => (k === 12 ? { ...x, caption: "JAMAL: Why did you scream?" } : x));
  assert.deepEqual(calledFaults(last, { people: PAIR, plain: false }).map((x) => x.shots), [[9]]);
});

/* ═════════ BOTH IN THE ONE HELD REWRITE ═════════ */

test("NOTE and CALLED are held in the ONE rewrite (heldFaults' `every`), asked with their own words, and taken when they hold", () => {
  const every = { people: PAIR };
  const all = heldFaults({ scenes: OWN_NOTE, figure: "CORDELIA", shows: true, every });
  assert.ok(rules(all).includes("NOTE") && rules(all).includes("CALLED"), rules(all).join(","));
  // (off — both switches: the faults are exactly the rest, as before)
  const off = withEnv({ ACTED_NOTE_READ: "off", ACTED_CALL_HEARD: "off" }, () => heldFaults({ scenes: OWN_NOTE, figure: "CORDELIA", shows: true, every }));
  assert.deepEqual(rules(off), rules(all).filter((r) => r !== "NOTE" && r !== "CALLED"));
  // the ask says both, and rewrites only their shots
  const mine = all.filter((f) => f.rule === "NOTE" || f.rule === "CALLED");
  const asked = heldAsk({ idea: "Two night-shift nurses: the old patient in bed nine only stares at the dark corner. At 2:30 one finds her bed empty, and a note under the pillow", figure: "CORDELIA", two: PAIR, scenes: OWN_NOTE, faults: mine });
  assert.deepEqual(asked.shots, [8, 9]);
  assert.ok(asked.ask.includes("THE NOTE IS NEVER READ") && asked.ask.includes("A CALL NOBODY MADE") && asked.ask.includes("REWRITE ONLY shots 9, 10."));
  // a rewrite that reads the note and drops the call is taken
  const check = (s: Scene[]) => [...noteFaults(s, { plain: false }), ...calledFaults(s, { people: PAIR, plain: false })];
  const back = [
    { shot: 9, visual: OWN_NOTE[8].visual, caption: "VALENTINA: It says she was never staring at the corner. She was waiting for it to stare back." },
    { shot: 10, visual: OWN_NOTE[9].visual, caption: "JAMAL: The whole ward went quiet, and you never came back. What happened in here?" },
  ];
  const took = takeHeld(OWN_NOTE, back, { faults: mine, speakers: PAIR, check });
  assert.deepEqual([took.fixed.sort(), took.still], [["CALLED", "NOTE"], []]);
  assert.equal(took.scenes[8].caption, back[0].caption);
  // …one that still never reads it keeps that shot as written, and says so
  const half = takeHeld(OWN_NOTE, [{ ...back[0], caption: "VALENTINA: I can't make any of it out, the writing just shakes." }, back[1]], { faults: mine, speakers: PAIR, check });
  assert.deepEqual([half.fixed, half.still], [["CALLED"], ["NOTE"]]);
  assert.equal(half.scenes[8].caption, OWN_NOTE[8].caption);
  // (both are readings of words: a NEW one never refuses another region — SOFT_RULES)
  assert.ok(grammarSrc.includes('const SOFT_RULES: readonly HeldRule[] = ["ARRIVE", "AGAIN", "PROPS", "POSITIONS", "EXIT", "ABSENT", "NOTE", "CALLED"];'));
  assert.ok(grammarSrc.includes('...(["NOTE", "CALLED"] as const).map((r) => ({ rules: rules.filter((x) => x === r), at: o.faults.filter((f) => f.rule === r).flatMap((f) => f.shots) })),'));
  // (UPDATED 2026-12-02, the repair of round 11: NOTE is told the film's people — it asks only somebody who HAS the note)
  assert.ok(grammarSrc.includes("out.push(...noteFaults(s, { people: o.people, plain: o.plain }));\n  out.push(...calledFaults(s, { people: o.people, plain: o.plain }));\n  out.push(...countFaults("));
});

test("the engine says what it checked: every found note read, no call nobody made — each behind its switch", () => {
  assert.ok(engine.includes('import { callHeardOn, noteReadOn } from "./acted-grammar";'));
  assert.ok(engine.includes('noteReadOn() ? "every found note read" : "", callHeardOn() ? "no call nobody made" : "", countHeldOn()'));
});

/* ═════════ CLOCK · THE PLACE'S CLOCK IS ITS INSERT'S CLOCK ═════════ */

test("CLOCK · the station is told its insert's clock — the insert's own words, its reading, and no other clock", () => {
  const places = OWN_NOTE.map((s) => s.where || "");
  const note = placeClockNote(OWN_NOTE, { places, at: STATION });
  // (UPDATED 2026-12-02, the repair of round 11: the forbidding words FIRST and shorter — a place picture's head cuts a long
  //  note at its last whole clause, and on a redraw "no other clock" was what was cut — tests/acted-round11-repair.test.ts)
  assert.equal(note, "ONE CLOCK IN THE PICTURE, never a round one with hands: a digital clock mounted above the nurses station, reading 2:30.");
  assert.ok(note.length <= 200, "short: said among the facts at the head of a place's moment");
  // room nine has no clock insert: nothing
  assert.equal(placeClockNote(OWN_NOTE, { places, at: NINE }), "");
  // a wall clock that is no display, reading a time, is told as its insert is DRAWN — red digits (digitalRead)
  const wall = OWN_NOTE.map((s, i) => (i === 4 ? { ...s, thing: "the wall clock above the nurses station" } : s));
  assert.equal(placeClockNote(wall, { places, at: STATION }), "ONE CLOCK IN THE PICTURE, never a round one with hands: a DIGITAL clock with large red LED digits above the nurses station, reading 2:30.");
  // a clock with hands that reads nothing stays one; a watch is no place's clock; a clock in a line is no insert
  const hands = OWN_NOTE.map((s, i) => (i === 4 ? { ...s, thing: "an old round clock with brass hands", reads: undefined } : s));
  assert.equal(placeClockNote(hands, { places, at: STATION }), "ONE CLOCK IN THE PICTURE: an old round clock with brass hands.");
  const watch = OWN_NOTE.map((s, i) => (i === 4 ? { ...s, thing: "Jamal's wristwatch on his arm" } : s));
  assert.equal(placeClockNote(watch, { places, at: STATION }), "");
  // off: nothing, as before
  assert.equal(placeClockNote(OWN_NOTE, { places, at: STATION, env: { ACTED_CLOCK_SAME: "off" } }), "");
  assert.equal(clockSameOn({ ACTED_CLOCK_SAME: "off" }), false);
  // (the overfit audit's review, 2026-12-06 — §3.5; the owner: "millions of films … all realms": a world of its own — `digital:
  //  false` — is told its clock in the insert's own words, as its insert is drawn: never a red-LED clock in a Fantasy tavern)
  const tavern = [{ where: "the tavern", beat: "insert", thing: "the old clock above the hearth", reads: "11:58", visual: "x" }];
  const fantasy = placeClockNote(tavern, { places: ["the tavern"], at: "the tavern", digital: false });
  assert.equal(fantasy, "ONE CLOCK IN THE PICTURE: the old clock above the hearth, reading 11:58.");
  assert.ok(!/LED|never a round one with hands/.test(fantasy));
  assert.ok(/LED/.test(placeClockNote(tavern, { places: ["the tavern"], at: "the tavern" })), "any other world: as before");
});

test("CLOCK · every picture of the place is told it — the two's (facts first) and the one alone's", () => {
  // (RAISED ON PURPOSE — the owner, 2026-12-06: 'millions of films … all realms' — overfit audit §3.5, its review; it was
  //  `…, at: locKey });` — a Fantasy place picture was still told a red-LED clock while its insert was drawn as written)
  assert.ok(dialogue.includes("const clockOf = (locKey: string): string => placeClockNote(treatment.scenes, { places: treatment.scenes.map((_, j) => locKeyAt(j)), at: locKey, digital: !tmpl.ownWorld });"));
  assert.ok(dialogue.includes("const clockSaid = postureOn && factsFirstOn() ? clockOf(locKey) : \"\";"));
  // (UPDATED 2026-12-20, Room Nine: the head's last item is what a LATER shot there opens, said shut in this picture —
  //  place-state.ts → shutTillOpened, "" with ACTED_SHUT_TILL_OPENED=off or nothing opened: tests/board-cap-door.test.ts)
  assert.ok(dialogue.includes("placeMoment({ head: [idSay, factsSaid, postureShort(posture, anchorOn), sceneParts.whoElse, clockSaid, shutNow], scene: sceneParts.scene, notes: [madeOf, airSaid, hairSaid], budget: staging ? MOMENT_STAGED : MOMENT_CLOSE })"));
  // (ACTED_FACTS_FIRST=off: the moment as it was — tests/acted-identity-reads.test.ts)
  assert.ok(dialogue.includes(": [idSay, placeAction, posture].filter(Boolean).join(\" \") || undefined;"));
  // (UPDATED 2026-12-02, the repair of round 11: the one-person place's picture is held to the same switches as the two's)
  assert.ok(dialogue.includes("madeOf, postureOn && factsFirstOn() ? clockOf(locKey) : \"\", clearAir(where, moment, opts.topic), hairNoteFor(who)].filter(Boolean).join(\" \"),"), "the one-person place's picture too");
  // (said after the masters' early return: a place already drawn — the board's picture — is never drawn again for it)
  const mf = dialogue.indexOf("const masterFor = async (");
  assert.ok(dialogue.indexOf("if (masters[locKey]?.url) return masters[locKey];", mf) < dialogue.indexOf("const clockSaid = ", mf));
});

/* ═════════ POSTER · A HORROR OR THRILLER POSTER DOES NOT BEAM ═════════ */

test("POSTER · a horror or thriller poster is billed with the film's calm heads; any other, and off, the portraits as before", () => {
  assert.deepEqual([...POSTER_CALM_GENRES], ["horror", "thriller"]);
  // (UPDATED 2026-12-02, the repair of round 11: OFF UNLESS SET =on — the calm HEAD crops put the poster's title across the faces;
  //  on only once somebody has LOOKED at a real one — tests/acted-round11-repair.test.ts)
  // (UPDATED 2026-12-02, round 13: each calm head is framed as a portrait first — story-poster.ts → posterHeadFrame — and posters
  //  drawn from the film's own calm heads were LOOKED at: ON unless set =off — tests/poster-calm.test.ts)
  const on = { ACTED_POSTER_CALM: "on" };
  assert.equal(posterCalmFor("horror", on), true);
  assert.equal(posterCalmFor("thriller", on), true);
  for (const g of ["comedy", "drama", "testmovie", "kids", "", undefined]) assert.equal(posterCalmFor(g, on), false, String(g));
  assert.equal(posterCalmFor("horror", {}), true, "unset: on");
  for (const g of ["comedy", "drama", "testmovie", "kids", "", undefined]) assert.equal(posterCalmFor(g, {}), false, `unset, ${String(g)}: the portraits`);
  assert.equal(posterCalmFor("horror", { ACTED_POSTER_CALM: "off" }), false);
  assert.equal(posterCalmOn({ ACTED_POSTER_CALM: "off" }), false);
  assert.equal(posterCalmOn({}), true);
  assert.equal(posterCalmOn(on), true);
  const cast = [{ name: "VALENTINA", faceUrl: "/avatars/valentina_1.jpg", role: "lead" }, { name: "JAMAL", faceUrl: "/avatars/jamal_2.jpg" }];
  const calm = posterCalmCast(cast, { VALENTINA: "https://example.test/renders/calm-v.jpg" });
  assert.deepEqual(calm, [{ name: "VALENTINA", faceUrl: "https://example.test/renders/calm-v.jpg", role: "lead" }, { name: "JAMAL", faceUrl: "/avatars/jamal_2.jpg" }]);
  assert.deepEqual(posterCalmCast(cast, {}), cast);
  assert.deepEqual(posterCalmCast(null, { VALENTINA: "x" }), []);
  // the film: its calm heads, the cover drawn as before, one switch for all of it
  assert.ok(dialogue.includes("if (process.env.STORY_POSTER !== \"off\" && posterCalmFor(tmpl.key) && opts.cast?.length) {"));
  // (UPDATED 2026-12-02, the repair of round 11: only the billed people, only a calm head ALREADY made — never drawn at poster time —
  //  and only when every billed one has one; it was calmFaceFor over the whole cast)
  assert.ok(dialogue.includes("const head = c.role === \"threat\" || isCreature(c) ? undefined : await calmFaceKept(n).catch(() => undefined);"));
  assert.ok(dialogue.includes("if (!without.length) posterCast = posterCalmCast(opts.cast, calm);"));
  assert.ok(dialogue.includes("try { poster = await makeCastPoster({ cast: posterCast, title: treatment.title || opts.topic || \"\", videoName: outName }); }"));
  assert.ok(dialogue.includes("let posterCast = opts.cast;"), "off, or any other genre: the maker's cast as it came");
  // (style A — story-poster.server.ts and story-poster.ts — is not touched by this round)
  // (UPDATED 2026-12-02, round 13: story-poster.ts now ALSO frames a calm head as a portrait — posterHeadFrame, its own new function;
  //  the dress and the cast graph — style A — are untouched (pinned in tests/story-poster.test.ts), and story-poster.server.ts still
  //  knows nothing of calm heads)
  assert.ok(!read("app", "lib", "story-poster.server.ts").includes("calm"));
  const composer = read("app", "lib", "story-poster.ts");
  for (const fn of ["export function castPosterGraph(", "export function posterDress("]) {
    const at = composer.indexOf(fn);
    assert.ok(at > 0 && !composer.slice(at, composer.indexOf("\n}\n", at)).includes("calm") && !composer.slice(at, composer.indexOf("\n}\n", at)).includes("posterHead"), fn);
  }
});
