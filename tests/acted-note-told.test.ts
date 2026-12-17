/* A NOTE STILL UNREAD WHERE A SCENE BEGINS IS TOLD TO THAT SCENE (ACTED_NOTE_TOLD) — the eleventh film, "The Woman Who Wouldn't
 * Blink" (2026-12-05; tests/fixtures/eleventh-script.json is its script as the writer gave it, word for word).
 *
 * Round 11's NOTE and the eleventh film's ACTED_NOTE_SOON hold the rule AFTER the writing, in the one held rewrite. The film is
 * thirteen shots written as three scenes (5, 4, 4): its note is shown close in shot 9, the LAST shot of scene 2, so its reading fell
 * to scene 3 — another answer, handed "(no line — insert: a folded note, now unfolded in a hand)" and not a word that it was still
 * unread — which read it in its third line. Now the scene that BEGINS with a found note nobody has read out is told so, last of its
 * rules: its FIRST line reads it (noteUnread, noteStillUnread). The one who has it is named as the held check names them — never the
 * find shot's speaker; nothing is told in the OTHER one's alone scene, nor when the coming scene's line of the plan takes the note
 * away. And a scene is no longer told the idea's note "is found in this scene" when a line it is handed already shows it in an insert
 * (insertsOwned's `said`). No brief of a film with no open note gains a word. =off: as before, byte for byte. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as grammar from "../app/lib/acted-grammar.ts";
import { NOTE_SOON, insertsOwned, noteFaults, noteStillUnread, noteToldOn, noteUnread, reviewBrief, saysWhatItSays, shotAsSaid, withReview } from "../app/lib/acted-grammar.ts";
import { scriptParts } from "../app/lib/film-length.ts";

type Scene = { visual: string; caption?: string; where?: string; beat?: string; thing?: string; reads?: string; secs?: number; solo?: string; button?: string };
const here = path.dirname(fileURLToPath(import.meta.url));
const ELEVENTH = JSON.parse(fs.readFileSync(path.join(here, "fixtures", "eleventh-script.json"), "utf8")) as Scene[];
const engine = fs.readFileSync(path.join(here, "..", "app", "lib", "film-engine.server.ts"), "utf8").replace(/\r\n/g, "\n");
const IDEA = "Two night-shift nurses on a quiet hospital ward: the old patient in bed nine never speaks, she only stares at the dark corner of her room. At 2:30 one nurse finds her bed empty, and a note under the pillow.";
const PAIR = ["VALENTINA", "JAMAL"];
const OFF = [{ ACTED_NOTE_TOLD: "off" }, { ACTED_NOTE_SOON: "off" }, { ACTED_NOTE_READ: "off" }];
/** the eleventh film as the engine has it where its third scene is asked: scenes 1 and 2, nine shots */
const BEFORE_3 = ELEVENTH.slice(0, 9);
/** what scene 3's line of a plan is like (the film's own plan was not kept) */
const WHAT_3 = "JAMAL comes into room nine to VALENTINA, who holds the note; he reaches for the light switch, and the old patient in bed nine stands in the dark corner.";
const SAID = "THE NOTE IS STILL UNREAD — the scenes before this one found a note (shown close in shot 9) and no line has said what it says. This scene's FIRST line — VALENTINA's, who has it — SAYS WHAT THE NOTE SAYS: a few plain words of the note's own, said as \"It says …\", inside a line of the usual length. Whatever else this scene opens on (somebody coming in) is in that shot's VISUAL; nothing else is said first, and no later line is the first to tell it. Its words are the plan's own, when the plan gives them in quotation marks; else they come from the idea and the story so far — nobody new, no new threat.";
/** how often `needle` is in `hay` */
const count = (hay: string, needle: string): number => hay.split(needle).length - 1;

test("the switch: told unless ACTED_NOTE_TOLD=off — and only while the rule is held (ACTED_NOTE_READ, ACTED_NOTE_SOON)", () => {
  assert.equal(noteToldOn({}), true);
  for (const env of OFF) assert.equal(noteToldOn(env), false, JSON.stringify(env));
  assert.equal(noteToldOn({ ACTED_NOTE_TOLD: " OFF " }), false);
});

test("the eleventh film: the note is still unread where scene 3 begins — that scene is told its FIRST line reads it", () => {
  assert.deepEqual(scriptParts("acted", 13), [4, 3, 3, 3]);
  assert.equal(noteUnread(ELEVENTH.slice(0, 5), { env: {} }), null, "where scene 2 begins: no note yet");
  const u = noteUnread(BEFORE_3, { env: {} });
  assert.deepEqual(u, { noun: "note", at: 8, close: 8, who: "VALENTINA", waited: 0 });
  assert.deepEqual(noteUnread(BEFORE_3, { people: PAIR, env: {} }), u, "the film's people given, as the engine gives them");
  // the sentence, whole
  assert.equal(noteStillUnread(u), SAID);
  assert.equal(noteStillUnread(u, { what: WHAT_3, people: PAIR }), SAID, "scene 3's line of the plan has both of them and the note");
  // …in the forms the held check credits, within its NOTE_SOON lines: a scene's first line is in time
  assert.ok(SAID.includes("said as \"It says …\""));
  assert.ok(saysWhatItSays("VALENTINA: It says she is gone.") && !saysWhatItSays("JAMAL: What does it say?"));
  assert.equal(NOTE_SOON, 2);
  // said LAST of the scene's rules: before the line every brief ends its asks on
  assert.ok(withReview("RULES.\nREVIEW.\nAlso give musicMood and a short title.\nSAFETY.", `${SAID}\n`).includes(`REVIEW.\n${SAID}\nAlso give musicMood`));
  assert.equal(noteStillUnread(null), "");
  assert.equal(noteStillUnread(undefined, { what: WHAT_3, people: PAIR }), "");
});

test("nothing is told when it is read, taken away, already two spoken shots late — or switched off", () => {
  assert.equal(noteUnread(ELEVENTH, { env: {} }), null, "the whole film: read (late) by shot 12 — the held check's");
  assert.equal(noteUnread([...BEFORE_3, { visual: "Valentina holds the note to the light.", caption: "VALENTINA: It says we only stopped looking." }], { env: {} }), null, "read");
  assert.equal(noteUnread(BEFORE_3.map((s, k) => (k === 8 ? { ...s, reads: "2:30" } : s)), { env: {} }), null, "the insert itself reads what the film can show");
  assert.equal(noteUnread(BEFORE_3.map((s, k) => (k === 7 ? { ...s, caption: "VALENTINA: It says she never left this room." } : s)), { env: {} }), null, "read in the line of the shot right before its insert");
  assert.equal(noteUnread([...BEFORE_3, { visual: "Valentina folds the note and pockets it.", caption: "" }], { env: {} }), null, "taken away unread: that is its story");
  assert.equal(noteUnread([...BEFORE_3, { visual: "x", caption: "VALENTINA: Jamal, come in here." }], { env: {} })?.waited, 1, "one line said past it: the next scene's first line is still in time");
  assert.equal(noteUnread([...BEFORE_3, { visual: "x", caption: "VALENTINA: Jamal, come in here." }, { visual: "y", caption: "VALENTINA: Please hurry." }], { env: {} }), null, "two: too late for a first line — NOTE asks");
  for (const env of OFF) assert.equal(noteUnread(BEFORE_3, { env }), null, JSON.stringify(env));
  for (const env of OFF) assert.equal(noteStillUnread(noteUnread(BEFORE_3, { people: PAIR, env }), { what: WHAT_3, people: PAIR }), "", JSON.stringify(env));
  assert.equal(noteUnread([], { env: {} }), null);
  // a film with no note at all
  assert.equal(noteUnread(ELEVENTH.slice(0, 7), { env: {} }), null, "a clock insert is no note");
});

test("who has it: the close-up's or the find's \"solo\", else the ONE name the find's VISUAL has — never the find shot's speaker", () => {
  // found in a VISUAL by OMAR while MEI speaks: it is OMAR's
  const study: Scene[] = [
    { visual: "Omar and Mei stand at the desk in the study.", caption: "OMAR: He kept everything in here.", where: "a study" },
    { visual: "Omar pulls a folded note out of the drawer.", caption: "MEI: What is that?", where: "a study" },
  ];
  const u = noteUnread(study, { people: ["OMAR", "MEI"], env: {} });
  assert.deepEqual(u, { noun: "note", at: 1, close: -1, who: "OMAR", waited: 0 });
  assert.ok(noteStillUnread(u).startsWith("THE NOTE IS STILL UNREAD — the scenes before this one found a note (found in shot 2) and no line has said what it says. This scene's FIRST line — OMAR's, who has it — SAYS WHAT THE NOTE SAYS:"));
  // both of them in the find's VISUAL: nobody is named — the sentence is told with no name
  const both = noteUnread(study.map((s, k) => (k === 1 ? { ...s, visual: "Omar pulls a folded note out of the drawer while Mei watches." } : s)), { people: ["OMAR", "MEI"], env: {} });
  assert.equal(both?.who, "");
  assert.ok(noteStillUnread(both).includes("and no line has said what it says. This scene's FIRST line SAYS WHAT THE NOTE SAYS:"));
  assert.ok(!noteStillUnread(both).includes("who has it"));
  // found in a VISUAL, then shown close: the find's one name, though the other one speaks
  const attic: Scene[] = [
    { visual: "Mei and Omar sort boxes in the attic.", caption: "MEI: Grandmother kept every single thing.", where: "an attic" },
    { visual: "Mei pulls out a sealed letter from the bottom of the box.", caption: "OMAR: What have you got there?", where: "an attic" },
    { visual: "a close shot of the letter in a hand", beat: "insert", thing: "an old letter, its seal broken", where: "an attic" },
  ];
  const l = noteUnread(attic, { people: ["MEI", "OMAR"], env: {} });
  assert.deepEqual(l, { noun: "letter", at: 1, close: 2, who: "MEI", waited: 0 });
  assert.ok(noteStillUnread(l).startsWith("THE LETTER IS STILL UNREAD — the scenes before this one found a letter (shown close in shot 3)"));
  assert.ok(noteStillUnread({ noun: "envelope", at: 0, close: -1, who: "", waited: 0 }).startsWith("THE ENVELOPE IS STILL UNREAD — the scenes before this one found an envelope (found in shot 1)"));
  // a "solo" is the film's own name, in the film's spelling — one that is no name is passed over for the find's words
  assert.equal(noteUnread(BEFORE_3.map((s) => (s.solo ? { ...s, solo: "Valentina" } : s)), { people: PAIR, env: {} })?.who, "VALENTINA");
  assert.equal(noteUnread(BEFORE_3.map((s) => (s.solo ? { ...s, solo: "yes" } : s)), { people: PAIR, env: {} })?.who, "VALENTINA", "shot 8's VISUAL names her alone");
  // the eleventh film with no "solo" marked, and shot 8's line JAMAL's: still hers — she is the one its VISUAL has lift the pillow
  assert.equal(noteUnread(BEFORE_3.map(({ solo: _solo, ...s }, k) => (k === 7 ? { ...s, caption: "JAMAL: Wait, there's something here, tucked right under the pillow." } : s)), { people: PAIR, env: {} })?.who, "VALENTINA");
  // (the review) found by one and then TAKEN by the other, in a shot with no line: OMAR no longer has it — nobody is named
  const taken: Scene[] = [
    { visual: "Omar pulls a folded note out of the drawer.", caption: "OMAR: Look at this.", where: "a study" },
    { visual: "Mei takes the note from his hand and unfolds it under the lamp.", where: "a study" },
  ];
  assert.equal(noteUnread(taken.slice(0, 1), { people: ["OMAR", "MEI"], env: {} })?.who, "OMAR", "as it is found");
  const t = noteUnread(taken, { people: ["OMAR", "MEI"], env: {} });
  assert.deepEqual(t, { noun: "note", at: 0, close: -1, who: "", waited: 0 });
  assert.ok(noteStillUnread(t).startsWith("THE NOTE IS STILL UNREAD — the scenes before this one found a note (found in shot 1) and no line has said what it says. This scene's FIRST line SAYS WHAT THE NOTE SAYS:"));
  assert.ok(!noteStillUnread(t).includes("who has it"));
  // …a later VISUAL of the note with its finder only, or of the other one with no note in it: still OMAR's
  assert.equal(noteUnread([taken[0], { visual: "Omar holds the note under the lamp.", where: "a study" }], { people: ["OMAR", "MEI"], env: {} })?.who, "OMAR");
  assert.equal(noteUnread([taken[0], { visual: "Mei crosses to the window and looks out.", where: "a study" }], { people: ["OMAR", "MEI"], env: {} })?.who, "OMAR");
  // …and a holder known by her "solo" is no longer named either, once a VISUAL has the other one beside the note (the eleventh
  // film's own shot 10, with no line): whose it is by then these words do not settle — no name is the safe telling
  assert.equal(ELEVENTH[9].visual, "Jamal comes into room nine to Valentina's side as she holds the note, both facing the empty bed in bed nine.");
  assert.deepEqual(noteUnread([...BEFORE_3, { ...ELEVENTH[9], caption: "" }], { people: PAIR, env: {} }), { noun: "note", at: 8, close: 8, who: "", waited: 0 });
});

test("the coming scene: nothing in the OTHER one's alone scene, nothing when its plan line takes the note away; with more than two people a name only when that line has it", () => {
  const u = noteUnread(BEFORE_3, { people: PAIR, env: {} });
  // the other one's alone scene: every line there is JAMAL's
  assert.equal(noteStillUnread(u, { what: "JAMAL ALONE: he waits at the nurses' station and hears the lights stutter.", people: PAIR }), "");
  assert.equal(noteStillUnread(u, { what: "JAMAL ALONE — he waits at the nurses' station.", people: PAIR }), "");
  // her own: told, by name
  assert.equal(noteStillUnread(u, { what: "VALENTINA ALONE: she turns the note over under the lamp.", people: PAIR }), SAID);
  // nobody known to have it, and somebody's alone scene: nothing
  assert.equal(noteStillUnread({ ...u!, who: "" }, { what: "JAMAL ALONE: he waits at the nurses' station.", people: PAIR }), "");
  // the plan takes it away in the coming scene — its story, never read out
  assert.equal(noteStillUnread(u, { what: "VALENTINA pockets the note before JAMAL comes in, and says nothing of it.", people: PAIR }), "");
  assert.equal(noteStillUnread(u, { what: "VALENTINA folds the note and slips it into her pocket before JAMAL comes in.", people: PAIR }), "");
  assert.equal(noteStillUnread(u, { what: "When JAMAL comes in the note is gone, and VALENTINA cannot say where.", people: PAIR }), "");
  // more than two people chosen — a scene has two OF them: she is named only when this scene's line of the plan has her
  const three = ["VALENTINA", "JAMAL", "OMAR"];
  assert.equal(noteStillUnread(u, { what: "VALENTINA shows OMAR the note at the nurses' station.", people: three, many: true }), SAID);
  const unnamed = noteStillUnread(u, { what: "JAMAL and OMAR search the stairwell for the old patient.", people: three, many: true });
  assert.equal(unnamed, SAID.replace(" — VALENTINA's, who has it —", ""));
  assert.ok(unnamed.includes("This scene's FIRST line SAYS WHAT THE NOTE SAYS:"));
  // (with the two only, her name stands whatever the plan line says)
  assert.equal(noteStillUnread(u, { what: "The two of them stand over the empty bed.", people: PAIR }), SAID);
});

test("the coming scene's line of the plan has the OTHER one read it: told with no name — two recorded plans, word for word", () => {
  const u = noteUnread(BEFORE_3, { people: PAIR, env: {} });
  assert.equal(u?.who, "VALENTINA");
  const NO_NAME = SAID.replace(" — VALENTINA's, who has it —", "");
  assert.ok(NO_NAME !== SAID && NO_NAME.includes("and no line has said what it says. This scene's FIRST line SAYS WHAT THE NOTE SAYS:") && !NO_NAME.includes("who has it"));
  // the third scene's line of two recorded live plans of the nurse idea — tests/acted-writer-round6b.test.ts → PILLOW and
  // tests/acted-writer-round6c.test.ts → CORNER, read off those files: JAMAL reads the note VALENTINA has, over her shoulder. The
  // scene was told "Write ONLY scene 3, as its line of the plan says" and "This scene's FIRST line — VALENTINA's, who has it —".
  const PILLOW_3 = "Jamal reaches Valentina in room nine and reads the note over her shoulder, and together they realize it names the exact time it is right now. Valentina whispers that the corner the patient always stared at is the one place neither of them has checked, and they turn together to face it. In the dark corner by the window, THE OLD PATIENT IN BED NINE stands perfectly still, facing them, having been there the whole time.";
  const CORNER_3 = "JAMAL reads the note over VALENTINA's shoulder: it says the corner was never empty and she was only keeping watch so it wouldn't move. They turn together toward the dark corner of the room, and standing there now, silent and still, is GOLDIE herself, facing the wall instead of them, exactly where she always stared.";
  const recorded = (file: string): string => fs.readFileSync(path.join(here, file), "utf8");
  assert.ok(recorded("acted-writer-round6b.test.ts").includes(`{"what":"${PILLOW_3}","where":"room nine, `), "PILLOW's line, word for word");
  assert.ok(recorded("acted-writer-round6c.test.ts").includes(`{"what":"${CORNER_3}","where":"room nine, `), "CORNER's line, word for word");
  assert.equal(noteStillUnread(u, { what: PILLOW_3, people: PAIR }), NO_NAME);
  assert.equal(noteStillUnread(u, { what: CORNER_3, people: PAIR }), NO_NAME);
  // …as the engine gives the film's people (a name may come twice), and in the film's other spelling
  assert.equal(noteStillUnread(u, { what: PILLOW_3, people: [...PAIR, ...PAIR] }), NO_NAME);
  assert.equal(noteStillUnread(u, { what: CORNER_3, people: ["Valentina", "Jamal"] }), NO_NAME);
  // the other one reads it, however the plan says so
  for (const what of [
    "JAMAL comes in, reading the note over her shoulder.",
    "JAMAL takes the note from VALENTINA and reads it under the lamp.",
    "Over VALENTINA's shoulder JAMAL reads the single shaky line of the note.",
    "VALENTINA's hands shake as JAMAL leans in and reads the note.",
    "He reads the one line over VALENTINA’s shoulder.",
  ]) assert.equal(noteStillUnread(u, { what, people: PAIR }), NO_NAME, what);
  // the one who HAS it reads it — to the other, asked by the other, alone — or nobody these words name does, or what is read is
  // no note: her name stands, as it did
  for (const what of [
    "JAMAL comes into room nine; VALENTINA reads him the note, and he reaches for the light switch as the corner stays dark.",
    "VALENTINA reads the note to JAMAL under the lamp.",
    "When JAMAL comes in, VALENTINA reads the note aloud.",
    "JAMAL asks VALENTINA to read the note aloud.",
    "VALENTINA ALONE: she reads the note under the lamp.",
    "JAMAL picks up the chart and reads it at the desk.",
    WHAT_3,
  ]) assert.equal(noteStillUnread(u, { what, people: PAIR }), SAID, what);
  // more than two people chosen: she is in this scene's line of the plan, and another of them reads it there — no name
  const three = ["VALENTINA", "JAMAL", "OMAR"];
  assert.equal(noteStillUnread(u, { what: "OMAR reads the note over VALENTINA's shoulder at the nurses' station.", people: three, many: true }), NO_NAME);
  assert.equal(noteStillUnread(u, { what: "VALENTINA reads OMAR the note at the nurses' station.", people: three, many: true }), SAID);
  // nothing is told where nothing was: the other one's alone scene, the note taken away, the switch off
  assert.equal(noteStillUnread(u, { what: "JAMAL ALONE: he reads the note at the nurses' station.", people: PAIR }), "");
  assert.equal(noteStillUnread(u, { what: "JAMAL reads the note over VALENTINA's shoulder, and she pockets the note.", people: PAIR }), "");
  for (const env of OFF) assert.equal(noteStillUnread(noteUnread(BEFORE_3, { people: PAIR, env }), { what: PILLOW_3, people: PAIR }), "", JSON.stringify(env));
  // nobody known to have it: the sentence had no name, and has none
  assert.equal(noteStillUnread({ ...u!, who: "" }, { what: CORNER_3, people: PAIR }), NO_NAME);
});

test("written as told, the eleventh film holds: its one rewrite is not spent on the note", () => {
  const told = ELEVENTH.map((s, k) => (k === 9 ? { ...s, caption: "VALENTINA: It says we only stopped looking, Jamal, that is all it says." } : k === 11 ? { ...s, caption: "VALENTINA: So why does the light not want to stay on in here." } : s));
  assert.deepEqual(noteFaults(told, { people: PAIR, plain: false, env: {} }), []);
  assert.deepEqual(noteFaults(ELEVENTH, { people: PAIR, plain: false, env: {} }).map((f) => f.shots), [[9, 11]], "as it was written: NOTE asks");
});

test("insertsOwned: a note a handed line already shows in an insert is not \"found in this scene\" again", () => {
  const handed = [ELEVENTH.slice(0, 5).map((s) => shotAsSaid(s)), ELEVENTH.slice(5, 9).map((s) => shotAsSaid(s))];
  assert.equal(handed[1][3], "(no line — insert: a folded note, now unfolded in a hand)");
  const what = "JAMAL comes into room nine; VALENTINA reads him the note, and he reaches for the light switch as the corner stays dark.";
  const before = insertsOwned({ idea: IDEA, shots: 13, what, part: true });
  assert.equal(before, "THE INSERTS THIS SCENE OWES THE IDEA — the note the idea names is found in this scene: the shot right after it is found is an \"insert\" of it — the note itself, close (one hand may hold it), never anybody's face.");
  // scene 3, handed scenes 1 and 2: the note was found and shown — it owes the idea nothing
  assert.equal(insertsOwned({ idea: IDEA, shots: 13, what, part: true, said: handed, env: {} }), "");
  // …and what it still owes is still said: the idea's time
  assert.equal(insertsOwned({ idea: IDEA, shots: 13, what: "At 2:30 the two read the note again.", part: true, said: handed, env: {} }), "THE INSERTS THIS SCENE OWES THE IDEA — the idea's time, 2:30, comes in this scene: just before it happens — or as it does — an \"insert\" of the clock shows it (\"thing\": the clock, \"reads\": \"2:30\").");
  // scene 2, handed scene 1 only: the note is its to find, as before
  const what2 = "VALENTINA ALONE: at 2:30 she finds bed nine empty and a note under the pillow.";
  assert.equal(insertsOwned({ idea: IDEA, shots: 13, what: what2, part: true, said: handed.slice(0, 1), env: {} }), insertsOwned({ idea: IDEA, shots: 13, what: what2, part: true }));
  assert.ok(insertsOwned({ idea: IDEA, shots: 13, what: what2, part: true, said: handed.slice(0, 1), env: {} }).includes("the note the idea names is found in this scene"));
  // an insert of it, however the line ends (a reading, the figure SEEN); by the film's other word for it
  assert.equal(insertsOwned({ idea: IDEA, shots: 13, what, part: true, said: [["(no line — insert: the note from under the pillow, reading 2:30) [SEEN: the old patient stands in the corner]"]], env: {} }), "");
  assert.equal(insertsOwned({ idea: IDEA, shots: 13, what, part: true, said: [[], null, ["(no line — insert: a folded letter in a hand)"]], env: {} }), "");
  // never: a line that only speaks of it, a silent shot of it, an insert of something else, no lines handed
  for (const said of [[["VALENTINA: There's a note here, under the pillow."]], [["(no line — silent: Valentina unfolds the note with both hands)"]], [["(no line — insert: a digital clock on the wall, reading 2:30)"]], [], null]) assert.equal(insertsOwned({ idea: IDEA, shots: 13, what, part: true, said, env: {} }), before, JSON.stringify(said));
  // (the review) a handed insert is the note only as noteUnread's own note-insert test reads one — never by the idea's looser words
  // for it (paper, page, slip): after an insert of a paper cup, of a sheet of paper or of a chart's page, the scene that FINDS the
  // note is told as before — "the note the idea names is found in this scene: the shot right after it is found is an insert of it"
  const before2 = insertsOwned({ idea: IDEA, shots: 13, what: what2, part: true });
  assert.ok(before2.includes("the idea's time, 2:30, comes in this scene") && before2.endsWith("; and the note the idea names is found in this scene: the shot right after it is found is an \"insert\" of it — the note itself, close (one hand may hold it), never anybody's face."));
  for (const thing of ["a paper cup of coffee gone cold", "a sheet of paper on the desk", "the open page of the patient chart"]) {
    const said = [[`(no line — insert: ${thing})`]];
    assert.equal(insertsOwned({ idea: IDEA, shots: 13, what: what2, part: true, said, env: {} }), before2, thing);
    assert.equal(insertsOwned({ idea: IDEA, shots: 13, what, part: true, said, env: {} }), before, thing);
    // …and noteUnread reads no note in such an insert either: the two agree
    assert.equal(noteUnread([{ visual: "Valentina looks down at the desk.", caption: "VALENTINA: It has gone cold." }, { visual: `a close shot of ${thing}`, beat: "insert", thing }], { people: PAIR, env: {} }), null, thing);
  }
  // (a note among them is still read as one: the paper cup first, then the note)
  assert.equal(insertsOwned({ idea: IDEA, shots: 13, what, part: true, said: [["(no line — insert: a paper cup of coffee gone cold)"], ["(no line — insert: a folded note, now unfolded in a hand)"]], env: {} }), "");
  // =off (each of the three): as before, byte for byte
  for (const env of OFF) assert.equal(insertsOwned({ idea: IDEA, shots: 13, what, part: true, said: handed, env }), before, JSON.stringify(env));
  // a film written in one answer is told what it was
  assert.equal(insertsOwned({ idea: IDEA, shots: 13, said: handed, env: {} }), insertsOwned({ idea: IDEA, shots: 13 }));
  // a found thing that says nothing (a key) is no note: as before
  const KEY = "Two brothers clearing their late father's workshop: they find a key taped under the bench, and the cellar door it opens.";
  const key = insertsOwned({ idea: KEY, shots: 13, what: "They try the key in the cellar door.", part: true });
  assert.ok(key.includes("the key the idea names is found in this scene"));
  assert.equal(insertsOwned({ idea: KEY, shots: 13, what: "They try the key in the cellar door.", part: true, said: [["(no line — insert: a small brass key on a palm)"]], env: {} }), key);
});

test("no brief of a film with no open note gains a word: reviewBrief is as it was, and the plan is told nothing of a note", () => {
  const asks = [{ size: "SIZE.", beats: true, horror: true, names: true }, { beats: true, part: true, horror: true, ends: false, names: true }, { beats: true, part: true, horror: true, ends: true, names: true }, { beats: true, part: true, opens: true, horror: false, names: true }, { size: "SIZE.", names: true }];
  const was = process.env.ACTED_NOTE_TOLD;
  try {
    for (const o of asks) {
      delete process.env.ACTED_NOTE_TOLD;
      const on = reviewBrief(o);
      for (const no of ["HEARD AT ONCE", "FOUND NOTE", "STILL UNREAD", "It says"]) assert.ok(!on.includes(no), no);
      process.env.ACTED_NOTE_TOLD = "off";
      assert.equal(reviewBrief(o), on, "the same brief, switch on or off");
    }
  } finally {
    if (was === undefined) delete process.env.ACTED_NOTE_TOLD; else process.env.ACTED_NOTE_TOLD = was;
  }
  // (what was proposed with it and NOT shipped: a sentence in every brief, and one in the plan)
  for (const name of ["NOTE_READ_AT_ONCE", "NOTE_FROM_BEFORE", "PLAN_NOTE"]) {
    assert.ok(!(name in grammar), name);
    assert.ok(!engine.includes(name), name);
  }
  assert.ok(engine.includes("if (part === \"plan\") return reviewBrief({ size: storySize(filmShots, { long: true }), also: [grammar.beats ? PLAN_SEEN : \"\", grammar.beats && twoOnly ? SOLO_PLAN : \"\","));
});

test("the engine: where it is said (read off the source) — new lines beside the pinned ones", () => {
  assert.ok(engine.includes("import { noteStillUnread, noteUnread } from \"./acted-grammar\";"));
  assert.ok(engine.includes("import { callHeardOn, noteReadOn } from \"./acted-grammar\";"), "round 11's import line, as it was");
  // the parts loop: after the ask is built — that line as it was — and before the scene is written with it
  const ask = engine.indexOf("const ask = promptFor(n, cams, { plan: planned, index: j, said: spans.map(([a, b]) => all.slice(a, b).map((s) => (shotsHanded ? shotAsSaid(s, planFigure) : s.caption || \"\")).filter(Boolean)), ...(first ? { seenAs: first.visual } : {}), ...(threatHere ? { threat: threatHere } : {}), ...(endsHere ? { setUp: setUpOf(all, planFigure) } : {}), ...(threatAway ? { away: threatAway } : {}) });");
  const cast = engine.indexOf("const noteCast = [...grammarPeople, ...planned.cast.slice(0, 2).map((e) => entryName(e))];");
  // (RAISED ON PURPOSE — the owner, 2026-12-06: 'millions of films … all realms' — overfit audit §3.3; it was
  //  `shotsHanded && j > 0 ?` — every genre's scene after a find was told to open by reading the note; now a horror film's only)
  const open = engine.indexOf("const noteOpen = shotsHanded && j > 0 && tmpl.key === \"horror\" ? noteStillUnread(noteUnread(all, { people: noteCast }), { what: planned.parts[j]?.what, people: noteCast, many: grammarPeople.length > 2 }) : \"\";");
  const told = engine.indexOf("const askNote = noteOpen ? withReview(ask, `${noteOpen}\\n`) : ask;");
  const write = engine.indexOf("const t = await down((extra) => write(`${askNote}${extra}${go ? ");
  assert.ok(ask >= 0 && cast > ask && open > cast && told > open && write > told);
  assert.equal(count(engine, "write(`${ask}${extra}"), 0, "the scene is written with the ask the note was told in");
  assert.equal(count(engine, "noteUnread("), 1);
  assert.equal(count(engine, "noteStillUnread("), 1);
  // insertsOwned is handed the scene's lines — the line's start as round 5 pinned it
  assert.ok(engine.includes("const truthSaid = (p: PartOf | null): string[] => (horrorFilm && grammar.beats && scriptTruthOn() ? [insertsOwned({ idea: topic, shots: filmShots, ...(p ? { what: p.plan.parts[p.index]?.what, part: true, said: p.said } : {}) }), hoursAgree(topic), LINE_NEVER_DENIES] : []);"));
});
