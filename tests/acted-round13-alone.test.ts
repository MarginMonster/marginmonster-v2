/* ROUND 13 · 2 — ALONE: WHERE THE HANDS ARE (ACTED_SOLO_HANDS), AND A CALL (ACTED_SOLO_CALL). The tenth film's solo stretch in room
 * nine (scratchpad tenth-film/diag/alone.md): told "no hand held out to anybody", VALENTINA held both palms out at 36.8 s and the
 * pillow rose by itself after her line (shot 8); her call "I need you in here right now…" (shot 9) was told "never a gaping mouth, a
 * gasp or a scream face", nothing of where the call goes — she pleaded up past the lens — and "backs toward the doorway" became an
 * exit that left the room empty 43.75–44.65 s. The shots' words are the tenth film's board read, word for word, and the writer
 * lab's live-after2 nurse-13d/e/f/g. =off: round 12's words, byte for byte. Pure: nothing is drawn. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { callsOut, feelingOf, soloCall, soloCallOn, soloHands, soloHandsOn, soloInward, soloLeaves } from "../app/lib/acted-grammar.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ENG = fs.readFileSync(path.join(root, "app", "lib", "film-dialogue.server.ts"), "utf8").replace(/\r\n/g, "\n");
const ON: Record<string, string> = {};
const NINE = "room nine, a dim hospital room";
const CALLERS = ["JAMAL", "the old patient in bed nine", "VALENTINA", "JAMAL"];
/** the tenth film's solo stretch, as the board read it */
const S6 = { line: "She was right here an hour ago, I watched her staring at that corner myself.", visual: "Valentina pushes open the door of room nine and stops before the bed, sheets flat, nobody in it." };
const S8 = { line: "There's something under her pillow, and the sheets haven't even moved.", visual: "Valentina lifts the pillow and pulls a folded note out from under it, her hand shaking." };
const S9 = { line: "I need you in here right now, something is wrong with this room.", visual: "Valentina backs toward the doorway clutching the note, eyes fixed on the dark corner behind the empty bed." };
const NEVER = ["no hand held out", "never to the camera", "gaping", "gasp", "scream", "smirk", "laugh", "grin"];

test("the switches: ACTED_SOLO_HANDS and ACTED_SOLO_CALL on unless off", () => {
  for (const on of [soloHandsOn, soloCallOn]) {
    assert.equal(on({}), true);
    assert.equal(on({ ACTED_SOLO_HANDS: "off", ACTED_SOLO_CALL: "off" }), false);
  }
});

test("2a · shot 8: the head bent toward the pillow, A HAND ON IT — the deed's hands in the talking directions, no gesture named", () => {
  const eight = soloInward({ name: "VALENTINA", words: S8.visual, line: S8.line, callers: CALLERS, horror: true, smile: false, tone: "whispering, unnerved", env: ON });
  // (the repair — the viewer's review: "both hands on it" fought the deed's own hand, "her hand shaking": ONE hand where the words give one)
  assert.equal(eight, "VALENTINA is alone, thinking aloud — quiet but clear, every word heard — the head bent toward the pillow, a hand on it, the eyes on it. The brows stay drawn together, the lips close between the sentences — a blink, a swallow — and the corners of the mouth stay level.");
  for (const n of NEVER) assert.ok(!eight.includes(n), n);
  // =off: round 12's sentence, byte for byte
  assert.equal(soloInward({ name: "VALENTINA", words: S8.visual, line: S8.line, callers: CALLERS, horror: true, smile: false, tone: "whispering, unnerved", env: { ACTED_SOLO_HANDS: "off" } }),
    "VALENTINA is alone and says it aloud to nobody — quiet but clear, every word heard — the eyes on the pillow, never to the camera, no hand held out to anybody. The brows stay drawn together, the lips close between the sentences — a blink, a swallow — and the corners of the mouth stay level.");
});

test("2a · a look, not a thing taken up: the head turned toward it — and 'both hands low and still' only where the words give the hands nothing to do", () => {
  // the tenth film's shot 6: she pushes the door open (a hand deed) and nothing is found to look at
  // (CHANGED ON PURPOSE — round 14 · S3, ACTED_SOLO_STEPS: "stops before the bed" IS something to look at. The eleventh film's shot 6
  //  — the same moment, "steps up to the bed" — was told this "something in the room" and she strolled at the camera, smiling.
  //  With the switch on (the default) the eyes go where the feet go: "the bed"; round 13's words stay pinned under =off. The
  //  hand deed still keeps "both hands low and still" out of it, as this test is for.)
  assert.match(soloInward({ name: "VALENTINA", words: S6.visual, line: S6.line, callers: CALLERS, horror: true, env: { ACTED_SOLO_STEPS: "off" } }), /— the head turned toward something in the room, the eyes on it\. The brows/);
  assert.match(soloInward({ name: "VALENTINA", words: S6.visual, line: S6.line, callers: CALLERS, horror: true, env: ON }), /— the head turned toward the bed, the eyes on it\. The brows/);
  // the writer lab's 13e shot 8: staring at the blanket, nothing in hand
  assert.match(soloInward({ name: "VALENTINA", words: "Valentina stands in the doorway staring at the flat, cold blanket where a body should be.", line: "Her bed's empty. The blanket's not even warm, like nobody's been in it all night.", callers: CALLERS, horror: true, env: ON }), /— the head turned toward the blanket, the eyes on it, both hands low and still\./);
  // 13d shot 8 (lifts the pillow and pulls out a folded note) and 13g shot 8 (lifts the pillow, fingers close on a note)
  assert.match(soloInward({ name: "VALENTINA", words: "Valentina lifts the pillow on bed nine and pulls out a folded note, unfolding it with trembling fingers.", line: "She wrote this. She actually sat here and wrote this, with her own two hands.", callers: CALLERS, horror: true, env: ON }), /the head bent toward the folded note, both hands on it, the eyes on it\./);
  assert.match(soloInward({ name: "VALENTINA", words: "Valentina lifts the pillow and her fingers close on a folded note tucked underneath, pulling it free.", line: "There's something under here.", callers: CALLERS, horror: true, env: ON }), /the head bent toward the pillow, both hands on it/);
  // a move toward the way out in the words, said alone (not a call): kept in the frame (the tenth film's room left empty)
  const backs = soloInward({ name: "VALENTINA", words: "Valentina backs toward the doorway clutching the note, eyes fixed on the dark corner.", line: "It was never empty. That corner was never empty.", callers: CALLERS, horror: true, env: ON });
  assert.ok(backs.endsWith("the corners of the mouth stay level. VALENTINA stays in the frame to the end of the shot."), backs);
  // (…and eyes the words FIX on something are there, never on the thing in the hand)
  assert.ok(backs.includes("— the head turned toward the dark corner, the eyes on it. The brows"), backs);
  assert.ok(!soloInward({ name: "VALENTINA", words: S8.visual, line: S8.line, callers: CALLERS, horror: true, env: ON }).includes("stays in the frame"));
  // (the repair — the viewer's review: a WRITTEN exit is the script's, never held back)
  assert.equal(soloLeaves("Valentina backs toward the doorway clutching the note."), true);
  assert.equal(soloLeaves("Valentina runs out through the door into the corridor."), false);
  assert.ok(!soloInward({ name: "VALENTINA", words: "Valentina runs out through the door into the corridor, the note crushed in her fist.", line: "It was never empty. That corner was never empty.", callers: CALLERS, horror: true, env: ON }).includes("stays in the frame"));
  // (…and a light held up takes the head and the eyes where it shines, never to itself)
  assert.equal(soloHands("Valentina holds the flashlight up toward the dark corner, her breath shallow.", "the flashlight"), "the head turned toward the dark corner, the flashlight held up on it, the eyes on it");
  assert.equal(soloHands(S8.visual, "the pillow"), "the head bent toward the pillow, a hand on it, the eyes on it");
  assert.equal(soloHands("Valentina clutches the note.", "the dark corner", true), "the head turned toward the dark corner, the eyes on it", "a look is never in the hands");
  // the pieces
  assert.equal(soloHands("Valentina notices the window open.", "the window"), "the head turned toward the window, the eyes on it, both hands low and still", "a thing noticed is no thing in hand");
  assert.equal(soloHands("Valentina takes a step toward the bed.", "the step"), "the head turned toward the step, the eyes on it", "a step is never in a hand");
  assert.equal(soloHands("Valentina waits.", ""), "the head turned toward something in the room, the eyes on it, both hands low and still");
});

test("2b · shot 9: the call said toward the doorway, the eyes back on the dark corner, the mouth no wider than the words, kept in the frame", () => {
  assert.equal(callsOut(S9.line, CALLERS), true);
  assert.equal(soloInward({ name: "VALENTINA", words: S9.visual, line: S9.line, callers: CALLERS, horror: true, env: ON }), "", "a call: never the inward words");
  const f = feelingOf({ tone: "urgent, frightened", feel: "afraid and hiding it" });
  const call = soloCall({ name: "VALENTINA", words: S9.visual, line: S9.line, callers: CALLERS, horror: true, feel: f, where: NINE, tone: "urgent, frightened", absent: "JAMAL", env: ON })!;
  assert.equal(call.toward, "toward the doorway");
  // (the repair: fear is HELD in the eyes — never "a little wider", the comic "uh-oh")
  assert.equal(call.face, "VALENTINA's face is UNDERPLAYED (afraid and hiding it): the fear held in the eyes, the voice raised just enough to carry — never blank. VALENTINA calls it out toward the doorway — the head turned to it, the eyes going back to the dark corner behind the empty bed between the words; the brows drawn together, the mouth open only as far as the words need. VALENTINA stays inside the room, in the frame, to the end of the shot.");
  for (const n of [...NEVER, "a little wider"]) assert.ok(!call.face.includes(n), n);
  // a feeling that is not fear: nothing said of fear
  assert.ok(soloCall({ name: "VALENTINA", words: S9.visual, line: S9.line, callers: CALLERS, horror: true, feel: feelingOf({ tone: "urgent" }), where: NINE, tone: "urgent", absent: "JAMAL", env: ON })!.face.includes(": in the eyes and the set of the mouth, the voice raised just enough to carry — never blank."));
  // no door in the words: toward the side of the room
  const side = soloCall({ name: "VALENTINA", words: "Valentina stands by bed nine, its sheets flat and undisturbed.", line: "Jamal? Can you come here a second?", callers: ["JAMAL"], horror: true, feel: feelingOf({ tone: "uneasy, forcing calm" }), where: NINE, tone: "uneasy, forcing calm", absent: "JAMAL", env: ON })!;
  assert.equal(side.toward, "toward the side of the room");
  // a corridor: the call goes down it, and "right there", never "inside the room" (the repair: no doorway is put in a corridor)
  const hall = soloCall({ name: "VALENTINA", words: "Valentina stops halfway down the corridor.", line: "Jamal? Are you there?", callers: ["JAMAL"], horror: true, feel: feelingOf({ tone: "afraid" }), where: "a dim hospital ward hallway at night", tone: "afraid", absent: "JAMAL", env: ON })!;
  assert.ok(hall.face.endsWith("VALENTINA stays right there, in the frame, to the end of the shot.") && hall.toward === "down the hallway" && hall.face.includes("calls it out down the hallway — the head turned to it;"), hall.face);
  // (the repair: the place is read by its head — "room nine, … untouched by the hall light" is a room)
  assert.ok(soloCall({ name: "VALENTINA", words: S9.visual, line: S9.line, callers: CALLERS, horror: true, feel: f, where: "room nine, a dim hospital room with a dark corner by the window untouched by the hall light", tone: "urgent", absent: "JAMAL", env: ON })!.face.endsWith("VALENTINA stays inside the room, in the frame, to the end of the shot."));
  // (the repair: a whispered call is never told the voice is raised)
  assert.ok(soloCall({ name: "VALENTINA", words: S9.visual, line: "Jamal, come here. Come look at this.", callers: CALLERS, horror: true, feel: f, where: NINE, tone: "a frightened whisper", absent: "JAMAL", env: ON })!.face.includes("the fear held in the eyes, the voice low, every word heard — never blank."));
});

test("2b · the repair: a call is one FOR the one who is away, said under a shout — a loud line, a line to the thing itself and a sentence that only holds 'in here' or 'help' keep the words before", () => {
  const f = feelingOf({ tone: "urgent, frightened", feel: "afraid and hiding it" });
  const base = { name: "VALENTINA", words: S9.visual, callers: CALLERS, horror: true, feel: f, where: NINE, absent: "JAMAL", env: ON };
  // loud: its tone, or a "!" ("Jamal! JAMAL, get in here, now!" was told "raised just enough to carry")
  assert.equal(soloCall({ ...base, line: "Jamal! JAMAL, get in here, now!", tone: "screaming" }), null);
  assert.equal(soloCall({ ...base, line: S9.line, tone: "terrified, shouting" }), null);
  // said to the thing itself ("Stay back" was aimed at the doorway, the face turned off the figure)
  assert.equal(soloCall({ ...base, line: "Stay back. Please, stay back.", tone: "afraid" }), null);
  assert.equal(soloCall({ ...base, line: "Who's there?", tone: "a frightened whisper" }), null);
  assert.equal(soloCall({ ...base, words: "Valentina steps into room nine and finds bed nine empty, no sign of Etta.", line: "Etta? It's just me, you can come out now.", tone: "uneasy" }), null, "the one called is not the one who is away");
  // a sentence that only holds callsOut's words
  assert.equal(soloCall({ ...base, line: "It's so cold in here, why is it so cold?", tone: "uneasy" }), null);
  assert.equal(soloCall({ ...base, line: "I couldn't help her, I tried.", tone: "sad" }), null);
  // …and the one away, by name, IS a call
  assert.ok(soloCall({ ...base, line: "Jamal? Jamal, it's her bed.", tone: "uneasy" }));
});

test("2b · never: not a call, into a phone, not horror, the scene's own smile, no name, the switch off", () => {
  const f = feelingOf({ tone: "afraid" });
  const base = { name: "VALENTINA", words: S9.visual, line: S9.line, callers: CALLERS, horror: true, feel: f, where: NINE, env: ON };
  assert.equal(soloCall({ ...base, line: S8.line, words: S8.visual }), null, "not a call");
  assert.equal(soloCall({ ...base, words: "Valentina presses the phone to her ear in the dark room." }), null, "into a phone");
  assert.equal(soloCall({ ...base, horror: false }), null);
  assert.equal(soloCall({ ...base, smiles: true }), null);
  assert.equal(soloCall({ ...base, name: "" }), null);
  assert.equal(soloCall({ ...base, env: { ACTED_SOLO_CALL: "off" } }), null);
});

test("the engine: the call asked for the one alone only, before horrorFace (the plan's correction A), and logged", () => {
  assert.ok(ENG.includes("const call = grammar.beats && \"tone\" in o && !!o.speaker && !creatureNamed(String(o.speaker)) && !!soloName && fnm(String(o.speaker)) === fnm(soloName)\n        ? soloCall({ name: o.speaker, words: absentOut(scene.visual), line, callers: [absentHere, threat?.name || \"\", ...peopleNames], horror: !!o.horror, smiles: smilesIn(scene.visual, String(o.speaker)), feel: shotFeeling, where: whereAt[i], tone: o.tone, absent: absentHere })"));
  assert.ok(ENG.includes("console.log(`[testmovie] shot ${i + 1}: alone — a call, ${call.toward}"));
  assert.ok(ENG.includes("return `${said ? `${faceBeside(said)} ` : \"\"}${call.face}`;"));
  assert.ok(ENG.indexOf("const call = grammar.beats") < ENG.indexOf("const held = grammar.beats"));
});
