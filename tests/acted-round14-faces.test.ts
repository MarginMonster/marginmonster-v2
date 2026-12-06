/* ROUND 14 · S3 — THREE SMALL WORDS FIXES AROUND THE TAKE (the eleventh film, "The Woman Who Wouldn't Blink", 2026-12-05; its real
 * clip prompts are in scratchpad eleventh-film/real-prompts.md, the stills its takes were made from in eleventh-film/seeds/).
 *
 *   P6 · ACTED_STILL_LEVEL — a light horror line's STILL is level, as its clip is. Shot 4 (JAMAL over the shoulder, "Maybe she
 *        sees something we don't…", tone "trying to joke, voice not quite steady"): the still was told "At most a closed-mouth
 *        half-smile" while its clip was told the level mouth; the still smirked (seed04.jpg) and the take opened it into a grin.
 *   P6b · ACTED_VOICE_PLAIN — a horror film's voice sentence says the VOICE, not a mood. Every take was told "soft and soothing,
 *        bright and sure of itself" (VALENTINA) and "warm and steady, warm" (JAMAL) beside its frightened line.
 *   P4b · ACTED_SOLO_STEPS — alone, the eyes go where the feet go. Shot 6: "Valentina pushes the door wider and steps up to the
 *        bed…" was told "the head turned toward something in the room"; she strolled at the camera, palm out, smiling.
 * Each =off: every word as before. Pure pieces by their values, word for word; the engine by its source text. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  feelingOf, heldFace, horrorFace, horrorLight, horrorStill, horrorTone, inwardEyes, soloCall, soloInward, soloStepsOn, steppedTo, stillLevelOn, talkOnce, voicePlain, voicePlainOn, voiceSentence,
} from "../app/lib/acted-grammar.ts";
// (the repair pass — a thing taken up OFF something, behind ACTED_SOLO_STEPS)
import { takenOff } from "../app/lib/acted-grammar.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ENG = fs.readFileSync(path.join(root, "app", "lib", "film-dialogue.server.ts"), "utf8").replace(/\r\n/g, "\n");
const count = (hay: string, needle: string): number => hay.split(needle).length - 1;

/* ═════ P6 · ACTED_STILL_LEVEL ═════ */

/** the eleventh film's shot 4, as its writer tagged it */
const TONE4 = "trying to joke, voice not quite steady";
const FEEL4 = "forcing calm over nerves";

test("P6 · the switch: ACTED_STILL_LEVEL on unless off", () => {
  assert.equal(stillLevelOn({}), true);
  assert.equal(stillLevelOn({ ACTED_STILL_LEVEL: "on" }), true);
  assert.equal(stillLevelOn({ ACTED_STILL_LEVEL: "off" }), false);
  assert.equal(stillLevelOn({ ACTED_STILL_LEVEL: " OFF " }), false);
  assert.equal(stillLevelOn({ ACTED_HORROR_FACE: "off" }), true, "its own switch");
});

test("P6 · a light horror line's still may not smile: heldFace caps nothing and says the held face — off, round 13's half-smile", () => {
  const f = feelingOf({ tone: TONE4, feel: FEEL4 });
  // (RAISED ON PURPOSE — the owner, 2026-12-06: 'There can be grins in horror movies homie' / 'millions of films … all realms' —
  //  overfit audit §2.2; it was `horrorLight(f, TONE4)` true by default. A light line is light only with ACTED_HORROR_LIGHT=on now;
  //  by default no still goes through horrorStill, and a joking line keeps its own picture.)
  assert.deepEqual([f.smile, f.joke, horrorLight(f, TONE4, { ACTED_HORROR_LIGHT: "on" })], [true, true, true], "shot 4 IS a light line under ACTED_HORROR_LIGHT=on: its still went through horrorStill");
  assert.equal(horrorLight(f, TONE4, {}), false, "the default: not light — its still is its own");
  // on (the default, and an empty record of switches)
  assert.deepEqual(horrorStill(f), { feel: "forcing calm over nerves", smile: false, joke: false });
  assert.deepEqual(horrorStill(f, {}), { feel: "forcing calm over nerves", smile: false, joke: false });
  assert.equal(heldFace("JAMAL", horrorStill(f, {})),
    "THE FACE — what JAMAL feels in this shot: forcing calm over nerves. It is UNDERPLAYED, the way a film actor plays it: held in, showing only in the eyes and the set of the mouth. No smile and no grin. Never bulging or wide-staring eyes, never a pout, never a mugging or posed face — and never a blank one.");
  // off: what the eleventh film's still was told, byte for byte
  const R13 = { ACTED_STILL_LEVEL: "off" };
  assert.deepEqual(horrorStill(f, R13), { feel: "forcing calm over nerves", smile: true, joke: false });
  assert.equal(heldFace("JAMAL", horrorStill(f, R13)),
    "THE FACE — what JAMAL feels in this shot: forcing calm over nerves. It is UNDERPLAYED, the way a film actor plays it: held in, showing only in the eyes and the set of the mouth. At most a closed-mouth half-smile: the lips together, no teeth showing, no laugh — never a grin. Never bulging or wide-staring eyes, never a pout, never a mugging or posed face — and never a blank one.");
  // its feeling's smiling words still go, on and off ("amused, a little nervous underneath" — the tenth film's)
  const tenth = feelingOf({ tone: "light, joking to break tension", feel: "amused, a little nervous underneath" });
  assert.deepEqual(horrorStill(tenth, {}), { feel: "a little nervous underneath", smile: false, joke: false });
  assert.deepEqual(horrorStill(tenth, R13), { feel: "a little nervous underneath", smile: true, joke: false });
  for (const env of [{}, R13]) assert.ok(!heldFace("JAMAL", horrorStill(tenth, env)).includes("amused"));
});

test("P6 · the still and the clip now agree — and the engine's own line is as it was: the switch is read inside horrorStill", () => {
  // the clip of that line, held (its scene's face note says nobody smiles — every horror line): the level mouth
  const f = feelingOf({ tone: TONE4, feel: FEEL4 });
  // (RAISED ON PURPOSE — the owner, 2026-12-06: 'There can be grins in horror movies homie' — overfit audit §2.2; it was `env: {}`:
  //  the held light face is round 13's rule, now measured under ACTED_HORROR_LIGHT=on; by default a joking line gets no horrorFace)
  assert.equal(horrorFace({ name: "JAMAL", feel: f, eyes: "VALENTINA", tone: TONE4, line: "Maybe she sees something we don't, or maybe there's nothing there at all.", held: true, env: {} }), "");
  const clip = horrorFace({ name: "JAMAL", feel: f, eyes: "VALENTINA", tone: TONE4, line: "Maybe she sees something we don't, or maybe there's nothing there at all.", held: true, env: { ACTED_HORROR_LIGHT: "on" } });
  assert.equal(clip, "JAMAL's face is UNDERPLAYED (forcing calm over nerves). The brows stay drawn together, the eyes steady on VALENTINA, never blank; the lips close between the sentences — a blink, a swallow — and the corners of the mouth stay level.");
  assert.equal(horrorTone(TONE4), "voice not quite steady");
  assert.ok(heldFace("JAMAL", horrorStill(f, {})).includes("No smile and no grin.") && !/half-smile/.test(heldFace("JAMAL", horrorStill(f, {}))));
  // the pinned line, untouched — no switch is handed over, so it is the process's (tests/acted-review.test.ts, acted-round13-face.test.ts)
  assert.ok(ENG.includes("    const stillFeeling = horrorLightHere ? horrorStill(shotFeeling) : shotFeeling;\n"));
  assert.equal(count(ENG, "horrorStill("), 1);
  // only a LIGHT line's still goes through it: any other line's still is told its own feeling, as before
  assert.ok(ENG.includes("const horrorLightHere = horror && horrorFaceOn() && !!speaker && horrorLight(shotFeeling, scene.tone) && !smilesIn(scene.visual, speaker) && !saidLoud(scene.tone, line);"));
  // a warm line is not a light one: its still is not changed by this
  const warm = feelingOf({ tone: "tender, relieved", feel: "relief flooding in" });
  assert.equal(horrorLight(warm, "tender, relieved"), false);
});

/* ═════ P6b · ACTED_VOICE_PLAIN ═════ */

/** the sentences every take of the eleventh film was told (real-prompts.md), word for word */
const VAL = " VALENTINA's voice, the SAME in every shot: a woman in her late twenties, soft and soothing, bright and sure of itself, unhurried; American English with a light, natural Latin American accent, never stronger, never gone.";
const JAM = " JAMAL's voice, the SAME in every shot: a man in his early thirties, warm and steady, warm, unhurried; a neutral American accent.";

test("P6b · the switch: ACTED_VOICE_PLAIN on unless off", () => {
  assert.equal(voicePlainOn({}), true);
  assert.equal(voicePlainOn({ ACTED_VOICE_PLAIN: "off" }), false);
  assert.equal(voicePlainOn({ ACTED_VOICE_PLAIN: " Off " }), false);
});

test("P6b · VALENTINA's and JAMAL's real sentences: what a voice IS stays — the mood goes, a word is said once", () => {
  // (they are what voiceSentence builds from the roster's own words and the catalog's blurbs: nothing here is a made-up case)
  assert.equal(voiceSentence({ name: "VALENTINA", gender: "f", desc: "a glamorous Latina woman in her late twenties with long dark wavy hair", timbre: "Soft and soothing" }), VAL);
  assert.equal(voiceSentence({ name: "JAMAL", gender: "m", desc: "a magnetic Black man in his early thirties with a big joyful laugh", timbre: "Warm and steady" }), JAM);
  assert.equal(voicePlain(VAL), " VALENTINA's voice, the SAME in every shot: a woman in her late twenties, soft, unhurried; American English with a light, natural Latin American accent, never stronger, never gone.");
  assert.equal(voicePlain(JAM), " JAMAL's voice, the SAME in every shot: a man in his early thirties, steady, unhurried; a neutral American accent.");
  for (const gone of ["soothing", "bright", "sure of itself", "warm"]) assert.ok(!voicePlain(VAL).includes(gone) && !voicePlain(JAM).includes(gone), gone);
  assert.equal(count(voicePlain(JAM), "steady"), 1, "said once");
  // who they are, the pace and the accent are untouched
  assert.ok(voicePlain(VAL).includes("a woman in her late twenties") && voicePlain(VAL).endsWith("unhurried; American English with a light, natural Latin American accent, never stronger, never gone."));
  assert.ok(voicePlain(JAM).includes("a man in his early thirties") && voicePlain(JAM).endsWith("unhurried; a neutral American accent."));
  // said again, it says the same; and it is still the film's one voice sentence to the talking directions (talkOnce)
  for (const s of [VAL, JAM]) assert.equal(voicePlain(voicePlain(s)), voicePlain(s));
  const talk = "JAMAL says the line. Keep JAMAL's voice the SAME as in every other shot.";
  assert.equal(talkOnce(talk, voicePlain(JAM)), talkOnce(talk, JAM));
  // shorter, never longer: the prompt's room only grows
  assert.ok(voicePlain(VAL).length < VAL.length && voicePlain(JAM).length < JAM.length);
});

test("P6b · every other voice: a pitch stays as it is; nothing but the age left — 'steady, unhurried'; what is not that sentence is not touched", () => {
  // voiceSentence's own default pitch (it holds a comma) and a calm warmth: nothing to take out
  const mei = voiceSentence({ name: "MEI", gender: "f", desc: "a quiet young woman in her late twenties" });
  assert.equal(mei, " MEI's voice, the SAME in every shot: a woman in her late twenties, a clear, mid-pitched voice, calm and level, unhurried; a neutral American accent.");
  assert.equal(voicePlain(mei), mei);
  // its default "warm" goes; the pitch stays
  assert.equal(voicePlain(voiceSentence({ name: "OMAR", gender: "m", desc: "a man in his forties" })), " OMAR's voice, the SAME in every shot: a man in his forties, a low, even voice, unhurried; a neutral American accent.");
  // a blurb that is all mood: nothing but the age is left
  assert.equal(voicePlain(voiceSentence({ name: "OMAR", gender: "m", desc: "a man in his forties", timbre: "Warm and approachable" })), " OMAR's voice, the SAME in every shot: a man in his forties, steady, unhurried; a neutral American accent.");
  // a film that is not in English names no accent: the sentence ends where it ended
  assert.equal(voicePlain(voiceSentence({ name: "ETTA", gender: "f", desc: "an elderly woman", timbre: "Mature and reassuring", english: false })), " ETTA's voice, the SAME in every shot: a woman in her seventies, mature, unhurried.");
  // a word said twice is said once
  assert.equal(voicePlain(voiceSentence({ name: "KAI", gender: "m", desc: "a calm man in his thirties", timbre: "Calm and steady" })), " KAI's voice, the SAME in every shot: a man in his thirties, calm and steady, level, unhurried; a neutral American accent.");
  // "bold", "young", "mature", "cinematic", "energetic" are a voice, not a smile
  assert.equal(voicePlain(" ZED's voice, the SAME in every shot: a man in his twenties, young and energetic, bright and sure of itself, unhurried; a neutral American accent."), " ZED's voice, the SAME in every shot: a man in his twenties, young and energetic, unhurried; a neutral American accent.");
  assert.equal(voicePlain(" ZED's voice, the SAME in every shot: a man in his twenties, bold and upbeat, warm, unhurried; a neutral American accent."), " ZED's voice, the SAME in every shot: a man in his twenties, bold, unhurried; a neutral American accent.");
  // a creature's designed voice, a catalog blurb said the old way, nothing: as it came
  for (const other of [" GOLDIE's voice is a dry rasp; keep this exact voice in every shot.", " JAMAL's voice is warm and steady (a warm male voice); keep this exact voice in every shot.", ""]) assert.equal(voicePlain(other), other);
  assert.equal(voicePlain(null), "");
});

test("P6b · the engine: said so to the CLIP only, in a horror film only — the film's one sentence and the cast's voice are never changed", () => {
  assert.ok(ENG.includes("import { firmDeliver, voicePlain, voicePlainOn } from \"./acted-grammar\";\n"));
  // a new line BEFORE the pinned one (tests/acted-review.test.ts): off, or any other genre, falls through to it
  const fn = ENG.slice(ENG.indexOf("    const voiceDescFor = (name: string): string => {"), ENG.indexOf("    const speakerVoiceDesc = voiceDescFor(speaker);"));
  const plain = fn.indexOf("      if (grammar.restraint && voicePlainOn() && filmVoices.has(key)) return voicePlain(filmVoices.get(key)!);\n");
  const pinned = fn.indexOf("      if (filmVoices.has(key)) return filmVoices.get(key)!;\n");
  assert.ok(plain > 0 && pinned > plain);
  // a creature's or a cartoon's designed voice is not in filmVoices: it is said in the words it was designed in, as before
  assert.ok(fn.indexOf("if (acted) return ` ${name}'s voice is ${acted.style}; keep this exact voice in every shot.`;") > pinned);
  // the sentence is built ONCE, as it always was, and stored as built
  assert.equal(count(ENG, "filmVoices.set("), 1);
  assert.ok(ENG.includes("      const said = voiceSentence({ name: who, gender, desc, timbre: v?.blurb, english });\n      if (said) filmVoices.set(k, said);"));
  // both uses stand behind the switch, and a horror film's log says what its clips are told
  assert.equal(count(ENG, "voicePlainOn()"), 2);
  assert.equal(count(ENG, "grammar.restraint && voicePlainOn()"), 2);
  assert.ok(ENG.includes("if (filmVoices.size && grammar.restraint && voicePlainOn()) console.log(`[testmovie] voices, as a horror film's clips are told them (the voice, not a mood) — "));
  // every clip of a speaker still gets it through the one function (a retake's prompt too: it is fitted with the same `voiceDesc`)
  assert.ok(ENG.includes("const voiceDesc = (turnB && turnB.speaker && turnB.line) ? `${voiceDescFor(turnA.speaker)}${voiceDescFor(turnB.speaker)}` : speaker ? speakerVoiceDesc : \"\";"));
});

/* ═════ P4b · ACTED_SOLO_STEPS ═════ */

/** shot 6's words as the eleventh film was told them, and as writer round 14 now cleans them ("the bed in bed nine" → "the bed") */
const SHOT6 = "Valentina pushes the door wider and steps up to the bed in bed nine, its sheets thrown back and empty.";
const SHOT6_CLEAN = "Valentina pushes the door wider and steps up to the bed, its sheets thrown back and empty.";
const LINE6 = "She can't have gone far, not on her own, not at this hour.";
const STEPS_OFF = { ACTED_SOLO_STEPS: "off" };
const alone = (words: string, env: Record<string, string> = {}): string => soloInward({ name: "VALENTINA", words, line: LINE6, callers: ["JAMAL", "the old patient in bed nine"], horror: true, smile: false, tone: "uneasy, trying to reassure herself", env });

test("P4b · the switch: ACTED_SOLO_STEPS on unless off", () => {
  assert.equal(soloStepsOn({}), true);
  assert.equal(soloStepsOn(STEPS_OFF), false);
  assert.equal(soloStepsOn({ ACTED_SOLO_STEPS: " OFF " }), false);
});

test("P4b · inwardEyes: the thing somebody steps up to — shot 6's words in both forms give 'the bed'; a doorway walked through gives nothing", () => {
  for (const words of [SHOT6, SHOT6_CLEAN]) {
    assert.equal(inwardEyes(words, {}), "the bed", words);
    assert.equal(inwardEyes(words), "the bed", "the process's switch: on");
    assert.equal(inwardEyes(words, STEPS_OFF), "", "off: nothing found, as before");
    assert.equal(steppedTo(words), "the bed");
  }
  // never a way THROUGH or INTO, never the way out
  for (const words of ["Valentina walks through the doorway into room nine.", "Valentina walks down the corridor.", "Valentina walks to the doorway and stops.", "Valentina stops at the door of room nine, listening.", "Valentina steps into the hall.", "Valentina crosses to the stairs."]) {
    assert.equal(inwardEyes(words, {}), "", words);
    assert.equal(steppedTo(words), "", words);
  }
  // never a person — named, or by what they are
  for (const words of ["Valentina walks over to Jamal.", "Valentina steps up to the old woman in the bed.", "Valentina stops beside the nurse.", "Valentina stands over the patient."]) assert.equal(inwardEyes(words, {}), "", words);
  // each move the plan names
  assert.equal(inwardEyes("Valentina walks over to the window.", {}), "the window");
  assert.equal(inwardEyes("Valentina walks to her desk and waits.", {}), "the desk");
  assert.equal(inwardEyes("Valentina crosses to the wardrobe.", {}), "the wardrobe");
  assert.equal(inwardEyes("Valentina pushes open the door of room nine and stops before the bed, sheets flat, nobody in it.", {}), "the bed", "the tenth film's shot 6");
  assert.equal(inwardEyes("Valentina stops at the crib.", {}), "the crib");
  assert.equal(inwardEyes("Valentina stops beside the empty wheelchair.", {}), "the empty wheelchair");
  assert.equal(inwardEyes("Valentina stands over the crib.", {}), "the crib");
  assert.equal(inwardEyes("Valentina stands before the mirror, her hands shaking.", {}), "the mirror");
  assert.equal(inwardEyes("Valentina kneels by the bed.", {}), "the bed");
  assert.equal(inwardEyes("Valentina bends over the chart on the desk.", {}), "the chart");
  // a door passed on the way to a thing: the thing
  assert.equal(inwardEyes("Valentina stops at the door, then steps up to the bed.", {}), "the bed");
});

test("P4b · S4, the review of S3 · never a side, a direction or a sound — and a way through with a qualifier is still a way through", () => {
  // the three the review found: each was taken for a thing ("the side", "the sound behind her", "the door marked nine")
  for (const words of ["Valentina steps to the side.", "Valentina stops at a sound behind her.", "Valentina stops at the door marked nine."]) {
    assert.equal(steppedTo(words), "", words);
    assert.equal(inwardEyes(words, {}), "", words);
  }
  // each word now never the target, as the head of the phrase
  for (const not of ["side", "left", "right", "front", "back", "sound", "noise", "voice"]) assert.equal(steppedTo(`Valentina steps to the ${not}.`), "", not);
  for (const words of ["Valentina steps to her left.", "Valentina walks to the back of the room.", "Valentina stops at a noise in the hall.", "Valentina walks toward the bed and stops at the voice.", "Valentina steps closer to the far side of the bed.", "Valentina stops at the sounds from the corner."]) assert.equal(steppedTo(words), "", words);
  // ANY word of the phrase after its article: a door, a hall, a person with a word after it
  for (const words of ["Valentina stops at the door marked nine.", "Valentina stops before the hall door.", "Valentina walks over to the nurse call button.", "Valentina stops beside the old woman sleeping."]) assert.equal(steppedTo(words), "", words);
  // (THE REPAIR, below: a thing only NAMED by a direction — "the front desk", "the back wall" — is found again; S4 had given it up)
  assert.equal(steppedTo("Valentina walks over to the front desk."), "the front desk");
  assert.equal(steppedTo("Valentina crosses to the back wall."), "the back wall");
  // (…and a side, a direction or a sound is still what the phrase names when only HOW it is done or heard follows it — the last
  //  check of the round: "the side quickly" was taken for a thing)
  for (const w of ["Valentina steps to the side quickly.", "Valentina steps to her left carefully.", "Valentina stops at a sound too faint to name.", "Valentina stops at a noise just outside.", "Valentina stops at the sound once more."]) assert.equal(steppedTo(w), "", w);
  assert.equal(steppedTo("Valentina stops beside the side table."), "the side table");
  // a possessive is not the person: the thing is theirs, and it is the thing
  assert.equal(steppedTo("Valentina stops beside the patient's chair."), "the patient's chair");
  // every case the piece was built on, as it was — this film's shot 6 first
  assert.equal(steppedTo(SHOT6), "the bed");
  assert.equal(steppedTo(SHOT6_CLEAN), "the bed");
  for (const [words, thing] of [["Valentina stops before the window.", "the window"], ["Valentina kneels by the crib.", "the crib"], ["Valentina stands over the empty bed.", "the empty bed"], ["Valentina stops beside the empty wheelchair.", "the empty wheelchair"], ["Valentina stops at the door, then steps up to the bed.", "the bed"]]) assert.equal(steppedTo(words), thing, words);
  // …and what the clip is then told: the bed still; for a side, the words before S3 (nothing to turn the head to is named)
  assert.ok(alone(SHOT6).includes("the head turned toward the bed, the eyes on it"));
  assert.equal(alone("Valentina steps to the side."), alone("Valentina steps to the side.", STEPS_OFF), "a side: exactly the words with the switch off");
});

test("P4b · the repair · K4 — a direction or a sound stops the phrase only where it is what the phrase NAMES; a way through and a person stop it anywhere", () => {
  // a thing only NAMED by a direction is the thing — S4 asked every word of the phrase and gave these up
  for (const [words, thing] of [
    ["Valentina walks over to the front desk.", "the front desk"],
    ["Valentina crosses to the back wall.", "the back wall"],
    ["Valentina stops beside the side table.", "the side table"],
    ["Valentina walks over to the left wall.", "the left wall"],
    ["Valentina walks to the front window and waits.", "the front window"],
  ] as Array<[string, string]>) {
    assert.equal(steppedTo(words), thing, words);
    assert.equal(inwardEyes(words, {}), thing, words);
    assert.equal(inwardEyes(words, STEPS_OFF), "", `off: ${words}`);
  }
  // …and its clip is told so — off, the words before the round
  assert.match(alone("Valentina walks over to the front desk."), /— the head turned toward the front desk, the eyes on it, both hands low and still\. The brows/);
  assert.match(alone("Valentina walks over to the front desk.", STEPS_OFF), /— the head turned toward something in the room, the eyes on it/);
  // the phrase's HEAD is a side, a direction or a sound: the whole phrase, or its last word
  for (const words of ["Valentina steps to the side.", "Valentina steps to the far side.", "Valentina stops at the front.", "Valentina walks over to her right.", "Valentina stops at the voice.", "Valentina stops at a faint noise."]) assert.equal(steppedTo(words), "", words);
  // …or the word a where-word or a doing-word goes on from: the sound is still what is named
  for (const words of ["Valentina stops at a sound behind her.", "Valentina stops at a small noise outside.", "Valentina stops at the noise upstairs.", "Valentina stops at the voice again.", "Valentina steps to the back again.", "Valentina stops at a voice calling from the hall.", "Valentina stops at the sound coming from the vent."]) assert.equal(steppedTo(words), "", words);
  // a way through and a person stop the phrase WHEREVER they stand in it — behind a direction too
  for (const words of ["Valentina stops at the door marked nine.", "Valentina crosses to the back door.", "Valentina crosses to the back stairs.", "Valentina walks over to the back room.", "Valentina stops before the hall door.", "Valentina walks over to the nurse call button.", "Valentina stops beside the old woman sleeping."]) assert.equal(steppedTo(words), "", words);
  // a thing with a where-word after it, no direction in it, is the thing as it was — the rule asks only for a direction or a sound
  assert.equal(steppedTo("Valentina stops beside the chair beside her."), "the chair beside her");
  // a clip says what IS wanted
  assert.ok(!/\b(?:no|not|never|nobody|without|don't)\b/i.test("the head turned toward the front desk, the eyes on it"));
});

test("P4b · the repair — a thing taken up OFF something: this film's shot 8 is told 'the head bent toward the pillow', never 'something in the room'", () => {
  // shot 8 as the eleventh film was told it, and as writer round 14 now cleans it — alone, the pillow lifted OFF the bed
  const SHOT8 = "Valentina lifts the pillow off the empty bed in bed nine and a folded note slides into view beneath it.";
  const SHOT8_CLEAN = "Valentina lifts the pillow off the empty bed and a folded note slides into view beneath it.";
  const alone8 = (words: string, env: Record<string, string> = {}): string => soloInward({ name: "VALENTINA", words, line: "Wait, there's something here, tucked right under the pillow.", callers: ["JAMAL", "the old patient in bed nine"], horror: true, smile: false, tone: "startled, voice dropping low", env });
  for (const words of [SHOT8, SHOT8_CLEAN]) {
    assert.equal(takenOff(words), "the pillow", words);
    assert.equal(inwardEyes(words, {}), "the pillow", words);
    // off — nothing was read in it ("off" ends no phrase): what its take was told, the sentence shot 6 was cured of
    assert.equal(inwardEyes(words, STEPS_OFF), "", words);
    assert.match(alone8(words, STEPS_OFF), /— the head turned toward something in the room, the eyes on it\. The brows/);
    // on — it is in her hands, as "lifts the pillow and…" always was: the same words that sentence gets
    assert.match(alone8(words), /— the head bent toward the pillow, both hands on it, the eyes on it\. The brows/);
    assert.equal(alone8(words), alone8("Valentina lifts the pillow and a folded note slides into view beneath it."));
  }
  // each verb it reads, the thing with its article said as "the"
  for (const [words, thing] of [["Valentina pulls the blanket off the bed.", "the blanket"], ["Valentina lifts the lid off the crate, slowly.", "the lid"], ["Valentina takes her chart off its hook and reads it.", "the chart"], ["Valentina is lifting a sheet off the mattress.", "the sheet"]] as Array<[string, string]>) {
    assert.equal(takenOff(words), thing, words);
    assert.equal(inwardEyes(words, {}), thing, words);
    assert.equal(inwardEyes(words, STEPS_OFF), "", `off: ${words}`);
  }
  // never a part of the body, never clothes taken off with no thing between the verb and "off", never where nothing is taken off
  for (const words of ["Valentina takes her hand off the rail.", "Valentina pulls her fingers off the cold sheet.", "Valentina lifts her eyes off the note.", "Valentina takes off her cardigan.", "Valentina lifts the pillow.", "Valentina walks off down the hall."]) assert.equal(takenOff(words), "", words);
  // a look, a find, a thing held still win — and a thing taken off is said before a thing only stepped up to (it is in the hands)
  assert.equal(inwardEyes("Valentina lifts the pillow off the bed, staring at the dark corner.", {}), "the dark corner");
  assert.equal(inwardEyes("Valentina lifts the pillow off the bed and finds a folded note.", {}), "the folded note");
  assert.equal(inwardEyes("Valentina walks over to the window and pulls the curtain off its rail.", {}), "the curtain");
  assert.equal(inwardEyes("Valentina walks over to the window and pulls the curtain off its rail.", STEPS_OFF), "");
});

test("P4b · only when nothing else is found: a look, a find, a thing held or taken up win, exactly as before", () => {
  for (const [words, eyes] of [
    ["Valentina steps into room nine and stops short, staring at bed nine's sheets thrown back and empty.", "bed nine's sheets thrown back and empty"],
    ["Valentina kneels by the bed and lifts the pillow.", "the pillow"],
    ["Valentina steps up to the bed and finds a folded note on the sheet.", "the folded note"],
    ["Valentina walks over to the window, holding the flashlight up.", "the flashlight"],
    ["Valentina steps up to the bed, looking at the dark corner.", "the dark corner"],
    ["Valentina stares at the flat, cold blanket where a body should be.", "the blanket"],
    ["Valentina lifts the pillow and her fingers close on a folded note tucked underneath, pulling it free.", "the pillow"],
  ] as Array<[string, string]>) {
    assert.equal(inwardEyes(words, {}), eyes, words);
    assert.equal(inwardEyes(words, STEPS_OFF), eyes, `off: ${words}`);
  }
});

test("P4b · soloInward: 'the head turned toward the bed, the eyes on it' — a thing stepped up to is looked at, never in the hands; off, round 13's words", () => {
  const ON = "VALENTINA is alone, thinking aloud — quiet but clear, every word heard — the head turned toward the bed, the eyes on it. The brows stay drawn together, the lips close between the sentences — a blink, a swallow — and the corners of the mouth stay level.";
  assert.equal(alone(SHOT6), ON);
  assert.equal(alone(SHOT6_CLEAN), ON);
  // (she PUSHES the door — a hand deed: without `look` the hands would be put on the bed)
  assert.ok(!ON.includes("hands on it") && !ON.includes("hands low"));
  // off — what the eleventh film's take was told, byte for byte (real-prompts.md, shot 6)
  const WAS = "VALENTINA is alone, thinking aloud — quiet but clear, every word heard — the head turned toward something in the room, the eyes on it. The brows stay drawn together, the lips close between the sentences — a blink, a swallow — and the corners of the mouth stay level.";
  assert.equal(alone(SHOT6, STEPS_OFF), WAS);
  assert.equal(alone(SHOT6_CLEAN, STEPS_OFF), WAS);
  // nothing in the hands at all: they are low and still, as round 13 says of a look
  assert.match(alone("Valentina walks over to the window."), /— the head turned toward the window, the eyes on it, both hands low and still\. The brows/);
  // round 12's sentence (ACTED_SOLO_HANDS off) names it too — and is as it was with this switch off
  assert.match(alone(SHOT6, { ACTED_SOLO_HANDS: "off" }), /— the eyes on the bed, never to the camera, no hand held out to anybody\./);
  assert.match(alone(SHOT6, { ACTED_SOLO_HANDS: "off", ...STEPS_OFF }), /— the eyes on something in the room, never to the camera, no hand held out to anybody\./);
  // a thing taken up is still in the hands: the step does not take the eyes off it
  assert.match(alone("Valentina kneels by the bed and lifts the pillow."), /— the head bent toward the pillow, both hands on it, the eyes on it\./);
  // the words say a clip what IS wanted
  assert.ok(!/\b(?:no|not|never|nobody|without|don't)\b/i.test("the head turned toward the bed, the eyes on it"));
});

test("P4b · its first version is soloInward's alone: a CALL's eyes are as before — and the engine's call is untouched", () => {
  // a call for the one who is away, said beside a step: no "eyes going back to the bed" yet (as with the switch off)
  const call = (env: Record<string, string>) => soloCall({ name: "VALENTINA", words: "Valentina steps up to the bed.", line: "Jamal, come here, right now.", callers: ["JAMAL"], horror: true, feel: { feel: "afraid", smile: false }, where: "room nine, a dim hospital room", tone: "low, urgent", absent: "JAMAL", env });
  assert.ok(call({}));
  assert.deepEqual(call({}), call(STEPS_OFF));
  assert.ok(!call({})!.face.includes("the eyes going back to"));
  // the engine hands soloInward no switches: the process's
  assert.ok(ENG.includes("? soloInward({ name: o.speaker, words: absentOut(scene.visual), line, callers: [absentHere, threat?.name || \"\", ...peopleNames], horror: !!o.horror, smile: shotFeeling.smile, smiles: smilesIn(scene.visual, String(o.speaker)), tone: o.tone })"));
  assert.equal(count(ENG, "soloStepsOn"), 0, "no line of the engine names it: it lives inside soloInward");
});
