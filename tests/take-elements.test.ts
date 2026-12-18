/* OUR ACTORS, HANDED TO KLING AS ELEMENTS (ACTED_ELEMENTS · ACTED_ELEMENT_VOICES — app/lib/take-elements.ts,
 * take-elements.server.ts, fal-video-body.ts; the take: film-dialogue.server.ts → klingDialogueClip; the films' context:
 * generateTestMovie and film-edit.server.ts → regenerateFilmShot).
 *
 * The owner, 2026-12-06: "Build actors into the engine, fix it properly, and then, after, run tests. Keep in mind we already
 * have a cast section and 3D picture model of each avatar with voice also." On the live bench (HANDOFF/plans/ELEMENTS-CALIB.md)
 * the thirteenth film's shot 6 — its own still and stored prompt, VALENTINA handed over as @Element1 and the identity sentence
 * changed — read Facenet 0.40 0.39 0.45 0.42 against her portrait where today's take read 0.52 0.76 0.70 0.76 0.72 (≤ 0.59 is
 * the same person): no new grins, no lens stares, the costume held, the line said word for word, at the same $0.14 a second.
 * Pure pieces by their values; the request and the voices on stand-ins (no network); the engine by its source text. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  ELEMENT_CAST_IDS, ELEMENT_FILES, ELEMENTS_MAX, FAL_OMNI_REF, FAL_OMNI_REF_STD, IDENTITY_SENTENCES, KNOWN_KLING_VOICES, actedElementsOn,
  bindElements, elementFileUrl, elementOf, elementVoicesOn, elementsModelFor, elementsNote, elementsNoteNames, elementsSentence, inTake, nameToken,
  onePersonOf, seenFromBehind, spokenOut, stockIdOfFace, takeCastOf, voiceSentenceOut,
} from "../app/lib/take-elements.ts";
import {
  ELEMENTS_STOP_AFTER, VOICE_RETRY_MS, elementsTake, forgetKlingVoices, klingVoiceFor, klingVoiceKey, refuseKlingVoice, shotOfStage, takeCastNow,
  takeCastRun, withTakeCast, type ElementsDeps, type VoiceDeps,
} from "../app/lib/take-elements.server.ts";
import { falVideoBody, type FalVideoOpts } from "../app/lib/fal-video-body.ts";
import { castSampleByFace } from "../app/lib/cast-voice-sample.ts";
import { KLING_PROMPT_MAX, clipRules, fitClipPrompt } from "../app/lib/clip-prompt.ts";
import { FILM_SOLO_LOOK, FILM_SOLO_LOOK_TIGHT, aliveRules, insertRules, moveRules, reactRules, voicePlain, voiceSentence } from "../app/lib/acted-grammar.ts";
import { REVEAL_REACT, REVEAL_STAY, SOLO_LOOK, SOLO_LOOK_TIGHT, drawnTalk, sightAheadRules, soloTalk } from "../app/lib/acted-staging.ts";
import { towardClipNotes } from "../app/lib/acted-picture.ts";

const root = process.cwd();
const read = (...p: string[]) => fs.readFileSync(path.join(root, ...p), "utf8").replace(/\r\n/g, "\n");
const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
const BASE = "https://easymode.test";
const ON: Record<string, string | undefined> = {};
const OFF: Record<string, string | undefined> = { ACTED_ELEMENTS: "off" };
const CALIBRATED = "VALENTINA is @Element1 and JAMAL is @Element2: their faces, hair and skin exactly as in their pictures, the same in every frame; clothing, lighting and place as in the starting image. Do NOT morph, age or redraw anyone.";
const FILM_CAST = [
  { name: "Valentina", faceUrl: "/avatars/valentina_0.jpg?v=3", voiceId: null },
  { name: "JAMAL", faceUrl: "/avatars/tunde_0.jpg?v=3", voiceId: "English_Trustworth_Man" },
];

/* ---- who has elements ---- */

test("every actor listed as having elements has all five files on disk — and the bench's five are listed", () => {
  assert.ok(ELEMENT_CAST_IDS.length > 0);
  for (const id of ELEMENT_CAST_IDS) {
    for (const f of ELEMENT_FILES) assert.ok(fs.existsSync(path.join(root, "public", "cast-elements", id, f)), `${id}/${f}`);
    // a stock actor of the live cast, with a portrait they are cast by
    assert.ok(fs.existsSync(path.join(root, "public", "avatars", `${id}_0.jpg`)), `${id} has a stock portrait`);
  }
  for (const id of ["valentina", "tunde", "mei", "omar", "raj"]) assert.ok(ELEMENT_CAST_IDS.includes(id), id);
  // (every listed actor is one of the live stock cast — the designed-voice ledger — never a monster or a cartoon)
  const live = JSON.parse(read("app", "lib", "avatar-voices.json")) as Record<string, unknown>;
  for (const id of ELEMENT_CAST_IDS) assert.ok(id in live, `${id} is a live stock actor`);
  for (const no of ["howl", "keeper", "monster", "pip", "coco", "dot", "mary"]) assert.ok(!ELEMENT_CAST_IDS.includes(no), no);
  assert.deepEqual([...ELEMENT_FILES], ["front.jpg", "q-left.jpg", "q-right.jpg", "profile.jpg", "voice.mp3"]);
  assert.equal(new Set(ELEMENT_CAST_IDS).size, ELEMENT_CAST_IDS.length);
  // (one list, in one place)
  assert.equal(count(read("app", "lib", "take-elements.ts"), "export const ELEMENT_CAST_IDS"), 1);
});

test("an actor of ours is known by the portrait they were cast with — the cast voice's own rule", () => {
  for (const id of ELEMENT_CAST_IDS) {
    for (const u of [`/avatars/${id}_0.jpg`, `/avatars/${id}_0.jpg?v=3`, `https://x.test/avatars/${id}_2.png`]) {
      assert.equal(stockIdOfFace(u), id, u);
      assert.equal(castSampleByFace(u), `/voices/${id}.mp3`, "the same rule as castSampleByFace");
    }
  }
  for (const no of ["", null, undefined, "/renders/cav-abc_0.jpg", "/uploads/face.jpg", "/avatars/mei.jpg", "/renders/mei_0.jpg", "/renders/drawn-valentina.jpg"]) assert.equal(stockIdOfFace(no as string), "", String(no));
});

test("each element is the frontal picture and three angles at our own address, ?v=1; a voice only when made", () => {
  assert.equal(elementFileUrl(`${BASE}/`, "tunde", "front.jpg"), `${BASE}/cast-elements/tunde/front.jpg?v=1`);
  assert.deepEqual(elementOf(BASE, "valentina"), {
    frontalImage: `${BASE}/cast-elements/valentina/front.jpg?v=1`,
    referenceImages: [`${BASE}/cast-elements/valentina/q-left.jpg?v=1`, `${BASE}/cast-elements/valentina/q-right.jpg?v=1`, `${BASE}/cast-elements/valentina/profile.jpg?v=1`],
  });
  assert.equal(elementOf(BASE, "tunde", "958081200487287468").voiceId, "958081200487287468");
  assert.deepEqual(KNOWN_KLING_VOICES, { valentina: "958076419534371472", tunde: "958081200487287468" });
});

/* ---- whose film ---- */

test("a film's actors who go to Kling: stock portraits with elements, in a photographed film that is not sung", () => {
  const tc = takeCastOf({ cast: FILM_CAST, aspect: "9:16" }, ON)!;
  assert.deepEqual(tc, { cast: [{ name: "Valentina", id: "valentina" }, { name: "JAMAL", id: "tunde" }], aspect: "9:16" });
  assert.equal(takeCastOf({ cast: FILM_CAST, aspect: "16:9" }, ON)!.aspect, "16:9");
  assert.equal(takeCastOf({ cast: FILM_CAST, aspect: "1:1" }, ON)!.aspect, "1:1");
  assert.equal(takeCastOf({ cast: FILM_CAST }, ON)!.aspect, "9:16");
  // never: a drawn (anime), cartoon or sung film; the switch off
  for (const o of [{ drawn: true }, { cartoon: true }, { sing: true }]) assert.equal(takeCastOf({ cast: FILM_CAST, ...o }, ON), null, JSON.stringify(o));
  assert.equal(takeCastOf({ cast: FILM_CAST }, OFF), null);
  // never: a shop's own presenter, a monster or creature, the film's thing, a stock actor with no elements, a nameless row
  const others = [
    { name: "PRIYA", faceUrl: "/renders/cav-cm123_0.jpg" },
    { name: "HOWL", faceUrl: "/avatars/howl_0.jpg", kind: "monster" },
    { name: "MEI", faceUrl: "/avatars/mei_0.jpg", kind: "cartoon" },
    { name: "the woman in the lake", faceUrl: "/avatars/omar_0.jpg", role: "threat" },
    { name: "GUS", faceUrl: "/avatars/gus_0.jpg" },
    { name: "", faceUrl: "/avatars/raj_0.jpg" },
  ];
  // (…except a STOCK CREATURE with its four pictures on disk: it goes, pictures only — 2026-12-17, the Keeper was invented)
  assert.deepEqual(takeCastOf({ cast: others }, ON), { cast: [{ name: "HOWL", id: "howl", ownVoice: true }], aspect: "9:16" });
  assert.equal(takeCastOf({ cast: others.filter((c) => c.name !== "HOWL") }, ON), null);
  // one actor under one name
  assert.equal(takeCastOf({ cast: [...FILM_CAST, { name: "VALENTINA", faceUrl: "/avatars/valentina_1.jpg" }] }, ON)!.cast.length, 2);
  assert.equal(actedElementsOn({}), true);
  assert.equal(actedElementsOn({ ACTED_ELEMENTS: " OFF " }), false);
  assert.equal(elementVoicesOn({}), true);
  assert.equal(elementVoicesOn({ ACTED_ELEMENT_VOICES: "off" }), false);
});

test("who is in a take: each named in its prompt — whole word, any case — in the order first named, at most three", () => {
  const cast = [{ name: "Valentina", id: "valentina" }, { name: "JAMAL", id: "tunde" }, { name: "Mei", id: "mei" }, { name: "Omar", id: "omar" }];
  assert.deepEqual(inTake(`ONLY JAMAL's mouth moves while VALENTINA stays silent.`, cast), [{ name: "JAMAL", id: "tunde", said: "JAMAL" }, { name: "Valentina", id: "valentina", said: "VALENTINA" }]);
  // (12-17: a name is a NAME only written as one — "a soft hum of a lullaby" never put Lullaby in a take)
  assert.deepEqual(inTake("valentina looks up", cast).map((w) => w.said), []);
  assert.deepEqual(inTake("Valentina looks up", cast).map((w) => w.said), ["Valentina"]);
  // a whole word only: "Meier" and "Omaro" are nobody here
  assert.deepEqual(inTake("Dr. Meier hands Omaro the chart.", cast), []);
  assert.equal(inTake("OMAR, MEI, JAMAL and VALENTINA stand there.", cast).length, ELEMENTS_MAX);
  assert.deepEqual(inTake("OMAR, MEI, JAMAL and VALENTINA stand there.", cast).map((w) => w.id), ["omar", "mei", "tunde"]);
  // an insert's prompt says nobody is in the shot: a name in it is whose thing it is
  const insert = insertRules(clipRules({ cartoon: false, sing: false, horror: true }), { thing: "VALENTINA's phone, its screen lit" });
  assert.deepEqual(inTake(`${insert.look} ${insert.steady}`, cast), []);
  assert.equal(nameToken("The Keeper"), "keeper");
  assert.equal(nameToken("  Valentina Cruz "), "valentina");
});

/* ---- who is NOT in a take (the review, 2026-12-06) ---- */

const cast4 = [{ name: "Valentina", id: "valentina" }, { name: "JAMAL", id: "tunde" }, { name: "Mei", id: "mei" }, { name: "Omar", id: "omar" }];
const rules = clipRules({ cartoon: false, sing: false, horror: true });

test("a name only SAID in the line is nobody in the shot — the spoken words are blanked, the order kept", () => {
  assert.equal(spokenOut(`A "JAMAL, wake up." B`), `A ${" ".repeat('"JAMAL, wake up."'.length)} B`);
  // a two-shot whose line names a third: the two who are there, in the order named
  const two = `${drawnTalk({ speaker: "VALENTINA", side: "right", other: "JAMAL", otherSide: "left", line: "Did Mei take the chart, Omar?", deliver: "Deliver it low." })} ${aliveRules(rules, { listener: "JAMAL", speaker: "VALENTINA" }).look} ${rules.steady}`;
  assert.deepEqual(inTake(two, cast4).map((w) => w.id), ["valentina", "tunde"]);
});

test("a one-person shot hands over its one person only — a single whose line or scene words name the other, a close-up, a one-person place", () => {
  // the review's own probe: VALENTINA's single, soloTalk + FILM_SOLO_LOOK, her line calling JAMAL — and a scene that names him
  const single = `${soloTalk({ speaker: "VALENTINA", line: "JAMAL, wake up. Please.", deliver: "Deliver it low." })} ${FILM_SOLO_LOOK} As the line is spoken: she shakes Jamal's arm. ${rules.steady} ${rules.noText}`;
  assert.equal(onePersonOf(single), "VALENTINA");
  assert.deepEqual(inTake(single, cast4), [{ name: "Valentina", id: "valentina", said: "VALENTINA" }]);
  const bound = bindElements(single, ["VALENTINA"])!;
  assert.ok(bound.includes("VALENTINA is @Element1: their face") && !bound.includes("@Element2"));
  assert.ok(bound.includes("ONE person only: nobody else ever comes into the frame."), "the one-person rule stays");
  // a silent close-up whose event names the other — reactRules names its one first
  const react = reactRules(rules, { name: "VALENTINA", feeling: "she hears JAMAL's footsteps in the corridor" });
  assert.deepEqual(inTake(`${react.look} ${react.steady}`, cast4).map((w) => w.id), ["valentina"]);
  // the shot's one is not one of ours (a shop's presenter, the figure): nobody — never the other one named
  assert.deepEqual(inTake(soloTalk({ speaker: "PRIYA", line: "Where is Jamal?", deliver: "" }) + " JAMAL's coat hangs on the door.", cast4), []);
  // the silent shot in a one-person place, as the engine says it
  assert.deepEqual(inTake(`NOBODY SPEAKS. Omar waits for Mei. ONE person only — OMAR: nobody else comes into the frame.`, cast4).map((w) => w.id), ["omar"]);
  // a one-person note with no name in it: the first one named
  assert.deepEqual(inTake(`MEI looks up as Omar calls. ${SOLO_LOOK_TIGHT}`, cast4).map((w) => w.id), ["mei"]);
  // two people's shots have no such marker
  assert.equal(onePersonOf(`ONLY JAMAL's mouth moves while VALENTINA stays silent. There is ONLY ONE voice in this entire clip — JAMAL's.`), null);
});

// the twelfth film's shot 13 as it was stored (scratchpad twelfth-film/real-prompts.md): the reveal seen from behind the two
const TWELFTH_13 = "NOBODY SPEAKS in this shot: no voice, no words, no whisper, no murmur — only the sounds of the place and of what happens in it. Everyone in the picture keeps their mouth closed from the first frame to the last: nobody opens it to speak, and nobody mouths a word. Lips stay TOGETHER the whole shot — nobody talks, mouths words, whispers, murmurs or lip-syncs. What they do is silent: they listen, look, breathe, and their hands do what the moment says. Keep EVERYONE and the setting EXACTLY as in the starting image — identical faces, hair, skin tone, clothing, lighting and place throughout; every beard, mustache and bit of stubble stays exactly as it is, never fading, growing, appearing or vanishing. Do NOT morph, age or redraw anyone. Anyone in the shot — the living and the dead alike — is clothed, and lit only by the lights already there: nothing glows from within. Both of them stay where they are in the foreground, seen from behind, frozen, facing it — neither turns to the camera. This happens once, and it is the shot: Far beyond them, in the darkest part of the place, stands the one this film already showed, almost all of it in shadow: only the pale shape of its face in the light. Only its HEAD moves: it tilts slowly to one side. It never takes a step, never raises its arms, never comes nearer, never grows, and nothing comes toward the camera. Both of them FREEZE where they stand, staring at it — whatever their hands were doing stops dead; nobody screams, nobody runs, nobody turns to the camera. Neither VALENTINA nor JAMAL smiles at any moment: both faces show fear. The background stays gently alive. Nothing else new enters and no new object appears; anything held keeps its exact size and shape. Photorealistic live-action. The camera stays LOCKED and level — no rotation, tilt, flip or zoom. Heard: only the room's own steady sound and what is done in the shot. No voice — no phone, alarm, beeping, music, announcement, other voices or crowd. NO on-screen text — no subtitles, captions, titles or readable writing; keep the bottom edge clean.";

test("people seen FROM BEHIND get no elements — the twelfth film's shot 13, the move away, the sighting turned to the door ahead", () => {
  assert.ok(seenFromBehind(TWELFTH_13));
  assert.deepEqual(inTake(TWELFTH_13, cast4), []);
  // the reveal / sighting drawn from behind the two, as the engine tells its clip (towardClipNotes → TOWARD_STAY)
  const toward = towardClipNotes({ look: `${REVEAL_STAY} ${REVEAL_REACT} VALENTINA and JAMAL see it.`, lookTight: "", lookShort: "" }, { stay: REVEAL_STAY, react: REVEAL_REACT });
  assert.deepEqual(inTake(toward.look, cast4), []);
  // the move: walks away from the camera
  const move = moveRules(rules, { name: "VALENTINA", run: false, event: "Valentina walks away from Jamal down the corridor" });
  assert.deepEqual(inTake(`${move.look} ${move.steady}`, cast4), []);
  // the spoken sighting turned to the door ahead: a back and a profile
  const ahead = sightAheadRules({ look: `${REVEAL_STAY} VALENTINA watches the door.`, lookTight: "", lookShort: "" }, "VALENTINA");
  assert.ok(ahead.look.includes("turned to that doorway"));
  assert.deepEqual(inTake(`ONLY VALENTINA's mouth moves. ${ahead.look}`, cast4), []);
  // a writer's scene that says so; but a line that only SAYS it is still a faced shot
  assert.deepEqual(inTake("JAMAL stands at the window, the backs of their heads to us; VALENTINA waits.", cast4), []);
  assert.deepEqual(inTake(`ONLY VALENTINA's mouth moves: "Don't walk away from the camera." JAMAL stays SILENT.`, cast4).map((w) => w.id), ["valentina", "tunde"]);
  // the twelfth film's spoken two-shots stay faced: "Jamal hurries in behind Valentina" is no back to the lens
  assert.ok(!seenFromBehind("As the line is spoken, this happens once: Jamal hurries in behind Valentina as she unfolds the note."));
});

test("the film tells a take who is no face in it — over the shoulder only the speaker, and 'everyone else' is kept too", () => {
  assert.deepEqual(inTake("ONLY VALENTINA's mouth moves; JAMAL, on the LEFT, stays SILENT.", cast4, { leaveOut: ["Jamal"] }).map((w) => w.id), ["valentina"]);
  assert.deepEqual(inTake("ONLY VALENTINA's mouth moves; JAMAL, on the LEFT, stays SILENT.", cast4, { only: ["JAMAL"] }).map((w) => w.id), ["tunde"]);
  assert.equal(elementsSentence(["VALENTINA"], true), "VALENTINA is @Element1: their face, hair and skin exactly as in their pictures, the same in every frame; everyone else, clothing, lighting and place as in the starting image. Do NOT morph, age or redraw anyone.");
  assert.equal(elementsSentence(["VALENTINA", "JAMAL"]), CALIBRATED, "the calibrated sentence is untouched");
  // the shot's record, and the names read back off it for a re-roll
  const n = elementsNote(["VALENTINA", "JAMAL"], "made with elements, fal O3 pro reference · voice bound: VALENTINA");
  assert.equal(n, "VALENTINA, JAMAL · made with elements, fal O3 pro reference · voice bound: VALENTINA");
  assert.deepEqual(elementsNoteNames(n), ["VALENTINA", "JAMAL"]);
  assert.deepEqual(elementsNoteNames("VALENTINA · fell back to today's take: 422"), ["VALENTINA"]);
  for (const no of [undefined, null, "", 5, "no record"]) assert.deepEqual(elementsNoteNames(no), [], String(no));
  assert.ok(elementsNote(["A"], "x".repeat(400)).length <= 200, "a look record holds 200 characters");
  for (const [s, i] of [["testmovie-5", 5], ["testmovie-12-firm", 12], ["testmovie-3-gate2", 3], ["regen-4", 4], ["mv-1", -1], ["", -1]] as const) assert.equal(shotOfStage(s), i, s);
});

/* ---- what the take is told ---- */

test("the mapping sentence is the calibrated one, word for word, for two; one and three are said the same way", () => {
  assert.equal(elementsSentence(["VALENTINA", "JAMAL"]), CALIBRATED);
  assert.equal(elementsSentence(["VALENTINA"]), "VALENTINA is @Element1: their face, hair and skin exactly as in their pictures, the same in every frame; clothing, lighting and place as in the starting image. Do NOT morph, age or redraw anyone.");
  assert.ok(elementsSentence(["OMAR", "MEI", "RAJ", "JAMAL"]).startsWith("OMAR is @Element1, MEI is @Element2 and RAJ is @Element3: their faces"));
  assert.equal(elementsSentence([]), "");
  assert.ok(!/["“”]/.test(elementsSentence(['"VALENTINA"'])), "no quotation mark: the engine speaks quoted text");
});

test("every builder's identity sentence becomes the mapping sentence — the rest of the prompt character for character", () => {
  const live = clipRules({ cartoon: false, sing: false, horror: true });
  const alive = aliveRules(live, { listener: "JAMAL", speaker: "VALENTINA" });
  const react = reactRules(live, { name: "VALENTINA", feeling: "she hears the knock" });
  const move = moveRules(live, { name: "VALENTINA", run: false, event: "she walks to room nine" });
  const notes = [
    live.look, live.lookTight, live.lookShort, alive.look, alive.lookTight, alive.lookShort,
    FILM_SOLO_LOOK, FILM_SOLO_LOOK_TIGHT, react.look, move.look, SOLO_LOOK, SOLO_LOOK_TIGHT,
    clipRules({ cartoon: false, sing: false }).look, clipRules({ cartoon: false, sing: false }).lookShort, clipRules({ cartoon: false, sing: false, noGlow: true }).lookTight,
  ];
  const talk = `ONLY VALENTINA's mouth moves; she says exactly this line: "Who moved the chair?" JAMAL stays SILENT.`;
  for (const note of notes) {
    const p = `${talk} ${note} ${live.steady} ${live.noText}`;
    const b = bindElements(p, ["VALENTINA", "JAMAL"])!;
    assert.ok(b, note.slice(0, 60));
    assert.equal(count(b, CALIBRATED), 1, note.slice(0, 60));
    assert.ok(!/in the starting image — (?:identical|same|the same|never)/.test(b), `the old sentence is gone: ${note.slice(0, 60)}`);
    assert.ok(b.startsWith(`${talk} `), "the talking directions as they were");
    assert.ok(b.endsWith(` ${live.steady} ${live.noText}`), "the camera, sound and no-text rules as they were");
    // what was not about who people are stays: lookShort's "no new objects", the solo's "ONE person only"
    if (/no new objects/i.test(note)) assert.match(b, /No new objects|no new objects/);
    if (/ONE person only/.test(note)) assert.match(b, /ONE person only/);
  }
  assert.equal(IDENTITY_SENTENCES.length, 9);
  // the thirteenth film's stored note, as aliveRules leads it: "As in the starting image — identical faces, …"
  const stored = `${talk} ${alive.look} ${live.steady}`;
  assert.ok(stored.includes("As in the starting image — identical faces,"));
  assert.equal(bindElements(stored, ["VALENTINA", "JAMAL"]), `${talk} ${alive.look.replace(/^As in the starting image — identical faces, [\s\S]*?Do NOT morph, age or redraw anyone\./, CALIBRATED)} ${live.steady}`);
});

test("no identity sentence: the mapping sentence leads; over Kling's 2,500 with it: today's take (never clamped)", () => {
  assert.equal(bindElements("JAMAL says it.", ["JAMAL"]), `${elementsSentence(["JAMAL"])} JAMAL says it.`);
  const long = `${"word ".repeat(Math.floor((KLING_PROMPT_MAX - 100) / 5))}JAMAL.`;
  assert.ok(long.length <= KLING_PROMPT_MAX);
  assert.equal(bindElements(long, ["JAMAL"]), null);
  assert.equal(bindElements("", ["JAMAL"]), null);
  assert.equal(bindElements("x", []), null);
  // a fitted spoken prompt of the full size is SHORTER with its elements named (the sentence it replaces is longer)
  const live = clipRules({ cartoon: false, sing: false, horror: true });
  const fitted = fitClipPrompt({ voice: "VALENTINA says: \"Who moved the chair?\"", voiceDesc: "", ...live }).prompt;
  assert.ok(bindElements(fitted, ["VALENTINA", "JAMAL"])!.length < fitted.length);
});

test("a bound voice is not described again — that actor's voice sentence out, nobody else's", () => {
  const v = voiceSentence({ name: "VALENTINA", gender: "f", desc: "a glamorous Latina woman in her late twenties", timbre: "Soft and soothing" });
  const j = voiceSentence({ name: "JAMAL", gender: "m", desc: "a calm man in his thirties" });
  assert.ok(v.includes("VALENTINA's voice, the SAME in every shot:") && j.includes("JAMAL's voice"));
  const p = `First VALENTINA says "Go."${v}${j} As in the starting image — the rest.`;
  assert.equal(voiceSentenceOut(p, "VALENTINA"), `First VALENTINA says "Go."${j} As in the starting image — the rest.`);
  assert.equal(voiceSentenceOut(voiceSentenceOut(p, "Valentina"), "JAMAL"), `First VALENTINA says "Go." As in the starting image — the rest.`);
  // the horror film's plain form, and the older catalog form
  assert.equal(voiceSentenceOut(`A.${voicePlain(v)} B.`, "VALENTINA"), "A. B.");
  assert.equal(voiceSentenceOut("A. JAMAL's voice is warm and steady (a warm male voice); keep this exact voice in every shot. B.", "JAMAL"), "A. B.");
  assert.equal(voiceSentenceOut(p, "MEI"), p, "nobody else's");
});

/* ---- the request ---- */

test("the reference endpoint by host: fal pro → pro, fal standard → standard, Replicate → none", () => {
  assert.equal(elementsModelFor("fal"), "fal-ai/kling-video/o3/pro/reference-to-video");
  assert.equal(elementsModelFor("fal-std"), "fal-ai/kling-video/o3/standard/reference-to-video");
  for (const h of ["replicate", "", null, undefined, "veo"]) assert.equal(elementsModelFor(h as string), "", String(h));
  assert.equal(FAL_OMNI_REF, elementsModelFor("fal"));
  assert.equal(FAL_OMNI_REF_STD, elementsModelFor("fal-std"));
});

const O3_REF_FIELDS = ["start_image_url", "prompt", "elements", "end_image_url", "multi_prompt", "aspect_ratio", "generate_audio", "duration", "enable_safety_checker", "image_urls", "shot_type"];
test("the body with elements: the still, the end frame, the actors, sound, the length, the still's own frame — every field in fal's schema", () => {
  const els = [elementOf(BASE, "valentina", "958076419534371472"), elementOf(BASE, "tunde")];
  const opts: FalVideoOpts = { startImage: `${BASE}/renders/seed.jpg`, prompt: CALIBRATED, generateAudio: true, durationSec: 7.4, aspect: "9:16", elements: els, endImage: `${BASE}/renders/shut.jpg` };
  for (const model of [FAL_OMNI_REF, FAL_OMNI_REF_STD]) {
    const body = falVideoBody(model, opts);
    assert.deepEqual(body, {
      prompt: CALIBRATED,
      start_image_url: `${BASE}/renders/seed.jpg`,
      end_image_url: `${BASE}/renders/shut.jpg`,
      elements: [
        { frontal_image_url: `${BASE}/cast-elements/valentina/front.jpg?v=1`, reference_image_urls: [`${BASE}/cast-elements/valentina/q-left.jpg?v=1`, `${BASE}/cast-elements/valentina/q-right.jpg?v=1`, `${BASE}/cast-elements/valentina/profile.jpg?v=1`], voice_id: "958076419534371472" },
        { frontal_image_url: `${BASE}/cast-elements/tunde/front.jpg?v=1`, reference_image_urls: [`${BASE}/cast-elements/tunde/q-left.jpg?v=1`, `${BASE}/cast-elements/tunde/q-right.jpg?v=1`, `${BASE}/cast-elements/tunde/profile.jpg?v=1`] },
      ],
      duration: "7",
      generate_audio: true,
      aspect_ratio: "9:16",
    }, model);
    for (const k of Object.keys(body)) assert.ok(O3_REF_FIELDS.includes(k), `${model}: ${k}`);
  }
  // the still's frame as it is — a square film stays square; no end frame, none sent; never more than three actors
  assert.equal(falVideoBody(FAL_OMNI_REF, { ...opts, aspect: "1:1" }).aspect_ratio, "1:1");
  assert.equal(falVideoBody(FAL_OMNI_REF, { ...opts, aspect: "16:9" }).aspect_ratio, "16:9");
  assert.ok(!("end_image_url" in falVideoBody(FAL_OMNI_REF, { ...opts, endImage: undefined })));
  assert.equal((falVideoBody(FAL_OMNI_REF, { ...opts, elements: [...els, ...els] }).elements as unknown[]).length, 3);
  // no elements: the reference body and the image-to-video body exactly as they were (take.test.ts, fal-video-body.test.ts)
  assert.deepEqual(falVideoBody("fal-ai/kling-video/o3/standard/reference-to-video", { startImage: "https://x/off.jpg", referenceImages: ["https://x/scene.jpg"], prompt: "p @Image1", generateAudio: true, durationSec: 12, aspect: "9:16" }), { prompt: "p @Image1", start_image_url: "https://x/off.jpg", image_urls: ["https://x/scene.jpg"], duration: "12", generate_audio: true, aspect_ratio: "9:16" });
  assert.deepEqual(falVideoBody(FAL_OMNI_REF, { startImage: "s", prompt: "p", aspect: "1:1", elements: [] }), { prompt: "p", start_image_url: "s", duration: "5", generate_audio: false, aspect_ratio: "9:16" });
  assert.deepEqual(falVideoBody("fal-ai/kling-video/o3/pro/image-to-video", { startImage: "s", prompt: "p", generateAudio: true, durationSec: 8, elements: els }), { prompt: "p", image_url: "s", duration: "8", generate_audio: true }, "the image-to-video endpoint never gets them");
});

type Call = { model: string; opts: FalVideoOpts };
function stand(over: Partial<ElementsDeps> = {}, voices: Record<string, string> = { valentina: "958076419534371472" }) {
  const calls: Call[] = [];
  const deps: ElementsDeps = {
    falEnabled: () => true,
    submit: async (model, opts) => { calls.push({ model, opts }); return "rid-1"; },
    poll: async () => "https://fal.media/take.mp4",
    voiceFor: async (id) => voices[id] || "",
    base: () => BASE,
    env: () => ON,
    ...over,
  };
  return { calls, deps };
}
const live = clipRules({ cartoon: false, sing: false, horror: true });
const alive2 = aliveRules(live, { listener: "JAMAL", speaker: "VALENTINA" });
const vSay = voiceSentence({ name: "VALENTINA", gender: "f", desc: "a Latina woman in her late twenties" });
const jSay = voiceSentence({ name: "JAMAL", gender: "m", desc: "a man in his thirties" });
const TAKE = `ONLY VALENTINA's mouth moves; she says exactly this line: "Who moved the chair?" JAMAL, on the LEFT, stays SILENT.${vSay}${jSay} ${alive2.look} ${live.steady} ${live.noText}`;
const ASK = { host: "fal", seed: `${BASE}/renders/seed.jpg`, prompt: TAKE, dur: 7, stage: "testmovie-5" };

test("a take with its actors: asked first on the reference endpoint, the voice-bound actor's voice sentence out, the rest named", async () => {
  const { calls, deps } = stand();
  const film = takeCastRun(takeCastOf({ cast: FILM_CAST, aspect: "16:9" }, ON));
  const url = await withTakeCast(film, () => elementsTake({ ...ASK, endImage: `${BASE}/renders/shut.jpg` }, deps));
  assert.equal(url, "https://fal.media/take.mp4");
  assert.equal(calls.length, 1);
  const { model, opts } = calls[0];
  assert.equal(model, FAL_OMNI_REF);
  assert.equal(opts.startImage, ASK.seed);
  assert.equal(opts.endImage, `${BASE}/renders/shut.jpg`);
  assert.equal(opts.durationSec, 7);
  assert.equal(opts.generateAudio, true);
  assert.equal(opts.aspect, "16:9");
  assert.deepEqual(opts.elements, [elementOf(BASE, "valentina", "958076419534371472"), elementOf(BASE, "tunde")]);
  assert.equal(count(opts.prompt, CALIBRATED), 1);
  assert.ok(!opts.prompt.includes("VALENTINA's voice, the SAME"), "her voice is bound: not described again");
  assert.ok(opts.prompt.includes(jSay.trim()), "his is not bound (no voice made): his sentence stays");
  assert.ok(opts.prompt.includes('"Who moved the chair?"'), "the line, word for word");
  // fal standard → its own reference endpoint
  const std = stand();
  await withTakeCast(takeCastOf({ cast: FILM_CAST }, ON), () => elementsTake({ ...ASK, host: "fal-std" }, std.deps));
  assert.equal(std.calls[0].model, FAL_OMNI_REF_STD);
  assert.ok(!("endImage" in std.calls[0].opts), "no end frame, none sent");
  // the voices switch off: no voice id, every voice sentence kept
  const nv = stand({ env: () => ({ ACTED_ELEMENT_VOICES: "off" }) });
  await withTakeCast(takeCastOf({ cast: FILM_CAST }, ON), () => elementsTake(ASK, nv.deps));
  assert.ok(nv.calls[0].opts.elements!.every((e) => !e.voiceId));
  assert.ok(nv.calls[0].opts.prompt.includes("VALENTINA's voice, the SAME"));
});

test("ACTED_ELEMENTS=off — and outside a film, on Replicate, with no fal key, with nobody named: nothing is asked (today's take)", async () => {
  const film = () => takeCastOf({ cast: FILM_CAST }, ON);
  const none = async (deps: ElementsDeps, cast: ReturnType<typeof film> = film(), ask = ASK) => {
    const r = await withTakeCast(cast, () => elementsTake(ask, deps));
    assert.equal(r, null);
  };
  let s = stand({ env: () => OFF }); await none(s.deps); assert.equal(s.calls.length, 0, "off");
  s = stand(); assert.equal(await elementsTake(ASK, s.deps), null); assert.equal(s.calls.length, 0, "outside a film");
  s = stand(); await none(s.deps, film(), { ...ASK, host: "replicate" }); assert.equal(s.calls.length, 0, "replicate");
  s = stand({ falEnabled: () => false }); await none(s.deps); assert.equal(s.calls.length, 0, "no fal key");
  s = stand({ base: () => "" }); await none(s.deps); assert.equal(s.calls.length, 0, "no address of our own for fal to fetch from");
  s = stand(); await none(s.deps, film(), { ...ASK, prompt: "NOBODY SPEAKS. The empty corridor." }); assert.equal(s.calls.length, 0, "nobody named");
  s = stand(); await none(s.deps, null); assert.equal(s.calls.length, 0, "a film with nobody to hand over");
  // with the switch off the film's cast is null, and withTakeCast(null, …) runs the work outside any film
  assert.equal(takeCastOf({ cast: FILM_CAST }, OFF), null);
  assert.equal(await withTakeCast(null, async () => takeCastNow()), null);
  // over the cap with the names in: not asked
  s = stand();
  await none(s.deps, film(), { ...ASK, prompt: `VALENTINA ${"x".repeat(KLING_PROMPT_MAX - 10)}` });
  assert.equal(s.calls.length, 0, "over 2,500");
});

test("a failed take with elements is today's take; two in a row and the rest of the film is too", async () => {
  let beats = 0;
  const { calls, deps } = stand({ poll: async () => { throw new Error("fal video result 422: image_too_small"); } });
  const film = takeCastRun(takeCastOf({ cast: FILM_CAST }, ON));
  assert.equal(await withTakeCast(film, () => elementsTake({ ...ASK, alive: () => { beats++; } }, deps)), null);
  assert.equal(await withTakeCast(film, () => elementsTake(ASK, deps)), null);
  assert.equal(calls.length, ELEMENTS_STOP_AFTER);
  assert.equal(await withTakeCast(film, () => elementsTake(ASK, deps)), null);
  assert.equal(calls.length, ELEMENTS_STOP_AFTER, "not asked again in this film");
  assert.equal(beats, 1, "the film says it is still at work");
  // a success in between resets the count
  let n = 0;
  const flaky = stand({ poll: async () => { n++; if (n === 1) throw new Error("blip"); return "https://fal.media/ok.mp4"; } });
  const f2 = takeCastRun(takeCastOf({ cast: FILM_CAST }, ON));
  assert.equal(await withTakeCast(f2, () => elementsTake(ASK, flaky.deps)), null);
  assert.equal(await withTakeCast(f2, () => elementsTake(ASK, flaky.deps)), "https://fal.media/ok.mp4");
  assert.equal(f2!.failedInARow, 0);
  // a voice that cannot be had never stops the take
  const nov = stand({ voiceFor: async () => { throw new Error("no"); } });
  assert.equal(await withTakeCast(takeCastOf({ cast: FILM_CAST }, ON), () => elementsTake(ASK, nov.deps)), "https://fal.media/take.mp4");
  assert.ok(nov.calls[0].opts.elements!.every((e) => !e.voiceId));
  // …and nothing that throws while it is asked costs the shot: today's take
  const odd = stand({ base: () => { throw new Error("no address"); } });
  assert.equal(await withTakeCast(takeCastOf({ cast: FILM_CAST }, ON), () => elementsTake(ASK, odd.deps)), null);
  assert.equal(odd.calls.length, 0);
});

test("over the shoulder the take hands over the speaker only, and the shot's record says what came of each take", async () => {
  const notes: Array<[number, string]> = [];
  const { calls, deps } = stand();
  const film = takeCastRun(takeCastOf({ cast: FILM_CAST }, ON), { note: (k, s) => { notes.push([k, s]); }, leaveOut: (k) => (k === 5 ? ["JAMAL"] : []) });
  assert.equal(await withTakeCast(film, () => elementsTake(ASK, deps)), "https://fal.media/take.mp4");
  assert.deepEqual(calls[0].opts.elements, [elementOf(BASE, "valentina", "958076419534371472")]);
  assert.ok(calls[0].opts.prompt.includes(elementsSentence(["VALENTINA"], true)), "the speaker bound, everyone else kept as in the still");
  assert.deepEqual(notes, [[5, "VALENTINA · made with elements, fal O3 pro reference · voice bound: VALENTINA"]]);
  // another shot of the same film: both
  await withTakeCast(film, () => elementsTake({ ...ASK, stage: "testmovie-6" }, deps));
  assert.equal(calls[1].opts.elements!.length, 2);
  assert.equal(count(calls[1].opts.prompt, CALIBRATED), 1);
  assert.deepEqual(notes[1], [6, "VALENTINA, JAMAL · made with elements, fal O3 pro reference · voice bound: VALENTINA"]);
  // a fall-back and a prompt over the cap are recorded too; a record that throws never costs the take
  const failing = stand({ poll: async () => { throw new Error("fal video result 422: bad element"); } });
  const f2 = takeCastRun(takeCastOf({ cast: FILM_CAST }, ON), { note: (k, s) => { notes.push([k, s]); } });
  await withTakeCast(f2, () => elementsTake({ ...ASK, stage: "testmovie-7-firm" }, failing.deps));
  assert.equal(notes[2][0], 7);
  assert.match(notes[2][1], /^VALENTINA, JAMAL · fell back to today's take: fal video result 422: bad element$/);
  await withTakeCast(f2, () => elementsTake({ ...ASK, stage: "testmovie-8", prompt: `VALENTINA ${"x".repeat(KLING_PROMPT_MAX - 10)}` }, stand().deps));
  assert.deepEqual(notes[3], [8, "VALENTINA · not asked: over 2,500 characters with the names in"]);
  const loud = takeCastRun(takeCastOf({ cast: FILM_CAST }, ON), { note: () => { throw new Error("no record"); } });
  assert.equal(await withTakeCast(loud, () => elementsTake(ASK, stand().deps)), "https://fal.media/take.mp4");
  // a re-roll hands over whom its original take was made with
  const reroll = stand();
  await withTakeCast(takeCastRun(takeCastOf({ cast: FILM_CAST }, ON), { only: elementsNoteNames(notes[0][1]) }), () => elementsTake({ ...ASK, stage: "regen-5" }, reroll.deps));
  assert.deepEqual(reroll.calls[0].opts.elements!.map((e) => e.frontalImage), [`${BASE}/cast-elements/valentina/front.jpg?v=1`]);
  // seen from behind: not asked at all
  const behind = stand();
  assert.equal(await withTakeCast(takeCastRun(takeCastOf({ cast: FILM_CAST }, ON)), () => elementsTake({ ...ASK, prompt: TWELFTH_13 }, behind.deps)), null);
  assert.equal(behind.calls.length, 0);
});

test("a voice the maker chose stays theirs: their element goes with the pictures only, their voice sentence kept", async () => {
  const tc = takeCastOf({ cast: [{ ...FILM_CAST[0], ownVoice: true }, { ...FILM_CAST[1], ownVoice: false }] }, ON)!;
  assert.deepEqual(tc.cast, [{ name: "Valentina", id: "valentina", ownVoice: true }, { name: "JAMAL", id: "tunde" }]);
  const asked: string[] = [];
  const { calls, deps } = stand({ voiceFor: async (id) => { asked.push(id); return id === "tunde" ? "958081200487287468" : "958076419534371472"; } });
  await withTakeCast(tc, () => elementsTake(ASK, deps));
  assert.deepEqual(asked, ["tunde"], "never asked for hers");
  assert.deepEqual(calls[0].opts.elements, [elementOf(BASE, "valentina"), elementOf(BASE, "tunde", "958081200487287468")]);
  assert.ok(calls[0].opts.prompt.includes(vSay.trim()), "her voice sentence stays");
  assert.ok(!calls[0].opts.prompt.includes("JAMAL's voice, the SAME"), "his is bound: not described again");
});

test("a take that fails with bound voices: the film's next ones go without; made so, those voice ids are made afresh", async () => {
  forgetKlingVoices();
  let n = 0;
  const refused: Array<[string, string]> = [];
  const asked: string[] = [];
  const { calls, deps } = stand({
    poll: async () => { n++; if (n === 1) throw new Error("fal video result 422: voice_id not found"); return "https://fal.media/ok.mp4"; },
    voiceFor: async (id) => { asked.push(id); return id === "valentina" ? "958076419534371472" : ""; },
    refuse: (id, v) => { refused.push([id, v]); },
  });
  const film = takeCastRun(takeCastOf({ cast: FILM_CAST }, ON));
  assert.equal(await withTakeCast(film, () => elementsTake(ASK, deps)), null);
  assert.equal(film!.voicesOff, true);
  assert.equal(film!.stopped, false, "one failure is not the breaker");
  assert.equal(await withTakeCast(film, () => elementsTake({ ...ASK, stage: "testmovie-6" }, deps)), "https://fal.media/ok.mp4");
  assert.ok(calls[1].opts.elements!.every((e) => !e.voiceId), "the second take went without voices");
  assert.ok(calls[1].opts.prompt.includes(vSay.trim()), "…and so with her voice sentence");
  assert.deepEqual(asked, ["valentina", "tunde"], "voices asked for the first take only");
  assert.deepEqual(refused, [["valentina", "958076419534371472"]]);
  // the process passes the doubted id over — the bench's own and a kept row alike — and makes one afresh
  forgetKlingVoices();
  const s = voiceStand({ [klingVoiceKey("valentina")]: JSON.stringify({ voiceId: "958076419534371472" }) }, async () => "963333333333333333");
  refuseKlingVoice("valentina", "958076419534371472");
  assert.equal(await klingVoiceFor("valentina", s.deps), "963333333333333333");
  assert.equal(s.made.length, 1);
  assert.equal(JSON.parse(s.writes[0][1]).voiceId, "963333333333333333", "its row written over");
  forgetKlingVoices();
});

test("the film's cast reaches every await inside it, and nothing outside it — two films at once keep their own", async () => {
  const a = takeCastRun(takeCastOf({ cast: FILM_CAST }, ON));
  const b = takeCastRun(takeCastOf({ cast: [{ name: "MEI", faceUrl: "/avatars/mei_0.jpg" }] }, ON));
  const deep = async () => { await new Promise((r) => setTimeout(r, 5)); await Promise.resolve(); return takeCastNow(); };
  const [ra, rb] = await Promise.all([withTakeCast(a, deep), withTakeCast(b, deep)]);
  assert.equal(ra, a);
  assert.equal(rb, b);
  assert.equal(takeCastNow(), null);
});

/* ---- the voices ---- */

function voiceStand(rows: Record<string, string> = {}, create: (u: string) => Promise<string> = async () => "960000000000000001") {
  const writes: Array<[string, string]> = [];
  const made: string[] = [];
  let t = 1_000_000;
  const deps: VoiceDeps = {
    read: async (k) => rows[k] ?? null,
    write: async (k, v) => { writes.push([k, v]); rows[k] = v; },
    create: async (u) => { made.push(u); return create(u); },
    base: () => BASE,
    now: () => t,
  };
  return { deps, writes, made, later: (ms: number) => { t += ms; } };
}

test("each actor's Kling voice is made once and kept: memory, the database, the bench's two, then create-voice", async () => {
  forgetKlingVoices();
  // the bench's two, made on the production key
  let s = voiceStand();
  assert.equal(await klingVoiceFor("valentina", s.deps), "958076419534371472");
  assert.equal(await klingVoiceFor("tunde", s.deps), "958081200487287468");
  assert.equal(s.made.length, 0);
  // a kept row wins
  forgetKlingVoices();
  s = voiceStand({ [klingVoiceKey("valentina")]: JSON.stringify({ voiceId: "961111111111111111" }) });
  assert.equal(await klingVoiceFor("valentina", s.deps), "961111111111111111");
  // made once from their voice.mp3, kept in the Setting row — however many takes ask at once
  forgetKlingVoices();
  s = voiceStand();
  const got = await Promise.all([klingVoiceFor("mei", s.deps), klingVoiceFor("mei", s.deps), klingVoiceFor("mei", s.deps)]);
  assert.deepEqual(got, ["960000000000000001", "960000000000000001", "960000000000000001"]);
  assert.deepEqual(s.made, [`${BASE}/cast-elements/mei/voice.mp3?v=1`]);
  assert.equal(s.writes.length, 1);
  assert.equal(s.writes[0][0], "kling-voice:mei");
  assert.equal(JSON.parse(s.writes[0][1]).voiceId, "960000000000000001");
  // nobody else: an id with no elements
  assert.equal(await klingVoiceFor("gus", s.deps), "");
  forgetKlingVoices();
});

test("a voice that cannot be made: the element goes without one, and it is tried again only an hour later", async () => {
  forgetKlingVoices();
  let fail = true;
  const s = voiceStand({}, async () => { if (fail) throw new Error("create-voice submit 422"); return "962222222222222222"; });
  assert.equal(await klingVoiceFor("omar", s.deps), "");
  assert.equal(await klingVoiceFor("omar", s.deps), "");
  assert.equal(s.made.length, 1, "not once a shot");
  fail = false;
  s.later(VOICE_RETRY_MS);
  assert.equal(await klingVoiceFor("omar", s.deps), "962222222222222222");
  assert.equal(s.made.length, 2);
  // a create-voice answer that is not an id is no voice
  forgetKlingVoices();
  const bad = voiceStand({}, async () => "");
  assert.equal(await klingVoiceFor("raj", bad.deps), "");
  forgetKlingVoices();
});

/* ---- the engine ---- */

const ENG = read("app", "lib", "film-dialogue.server.ts");
const EDIT = read("app", "lib", "film-edit.server.ts");
test("the take asks with its actors FIRST, then today's hosts in today's order — one new line, the pinned ones word for word", () => {
  const kling = ENG.slice(ENG.indexOf("async function klingDialogueClip("), ENG.indexOf("async function dialogueClip("));
  const ask = "const withCast = await elementsTake({ host, seed: seedAbs, prompt, dur, endImage, stage, alive, wait: VEO_POLL_MS }); if (withCast) return withCast;";
  assert.equal(count(kling, ask), 1);
  assert.equal(count(kling, "elementsTake("), 1);
  assert.ok(kling.indexOf(ask) > kling.indexOf("const viaFal = async (model: string) => {") && kling.indexOf(ask) < kling.indexOf("for (const step of order) {"), "before the host order");
  // (nothing new that the host-order tests slice on)
  assert.equal(count(kling, ": ["), 1);
  assert.ok(kling.includes("falVideoSubmit(model, { startImage: seedAbs, prompt, generateAudio: true, durationSec: dur, ...(endImage ? { endImage } : {}) })"));
  assert.ok(kling.includes("endImage?: string): Promise<string> {"));
  assert.ok(ENG.includes("? await klingDialogueClip(seedAbs, prompt, stage, durationSec, host, alive, endImage)"));
});

test("an acted film's takes are asked inside its cast; a re-roll's inside its film's; the engine test's are not", () => {
  const film = ENG.slice(ENG.indexOf("export async function generateTestMovie("));
  assert.ok(ENG.includes("const dialogueClipOf = dialogueClip;\n"));
  const set = "const takeCast = takeCastRun(takeCastOf({ cast: castActors.map((c) => ({ ...c, ownVoice: voiceIsTheirs(c.voiceId) })), drawn, cartoon, sing, aspect }), { note: (k, said) => lookNote(k, \"elements\", said), leaveOut: (k) => (shotBacks.has(k) ? [shotBacks.get(k)!] : []) });";
  const wrap = "const dialogueClip: typeof dialogueClipOf = (...a) => withTakeCast(takeCast, () => dialogueClipOf(...a));";
  assert.equal(count(film, set), 1);
  assert.equal(count(film, wrap), 1);
  assert.ok(film.indexOf(set) > film.indexOf("const castActors = castWithCarry(") && film.indexOf(wrap) < film.indexOf("await dialogueClip("), "after the cast is settled, before any take");
  assert.equal(count(film, "await dialogueClip("), 3, "the three pinned takes reach it under the module function's name");
  // (a voice the maker chose: castVoiceOf's own rule, and a creature's)
  assert.ok(film.includes("const voiceIsTheirs = (v: string | null | undefined): boolean => !!v && (isCharacterVoice(v) || (!v.startsWith(\"ttv-\") && !autoVoiced.has(v) && (!!opts.lockVoices || isPersonalVoice(v))));"));
  assert.ok(film.includes("return v && !v.startsWith(\"ttv-\") && !isCharacterVoice(v) && !autoVoiced.has(v) && (opts.lockVoices || isPersonalVoice(v)) ? v : null;"), "castVoiceOf's rule, as it is");
  // (over the shoulder: the listener, set where the cut is made, before the take)
  const back = "    if (overShoulder && otherOf) shotBacks.set(i, otherOf);\n";
  assert.equal(count(film, back), 1);
  assert.ok(film.indexOf(back) > film.indexOf("seedAbs = abs(pic); overShoulder = true;") && film.indexOf(back) < film.indexOf("const clipUrl = eventUrl || await dialogueClip("));
  // the re-roll
  const regen = EDIT.slice(EDIT.indexOf("export async function regenerateFilmShot"), EDIT.indexOf("export async function engineTestFilmShot"));
  assert.ok(EDIT.includes("const renderDialogueClipToOf = renderDialogueClipTo;"));
  assert.ok(regen.includes("const renderDialogueClipTo: typeof renderDialogueClipToOf = (...a) => withTakeCast(takeCast, () => renderDialogueClipToOf(...a));"));
  assert.ok(regen.indexOf("const renderDialogueClipTo: typeof") < regen.indexOf("newClip = await renderDialogueClipTo("));
  assert.ok(regen.includes("takeCastRun(takeCastOf({ cast: castIn, drawn: !!tmpl.drawn, cartoon: !!tmpl.cartoon || !!tmpl.drawn, sing: !!tmpl.sing || !!tmpl.sung, aspect: film.aspect }), { only: wasWith.length ? wasWith : null })"));
  // (a piece with no template is rolled as before — never filmTemplate's default, the Music Video)
  assert.ok(regen.includes("const tmpl = film.meta.kind === \"testmovie\" && typeof film.meta.template === \"string\" && film.meta.template ? filmTemplate(film.meta.template) : null;"));
  assert.ok(regen.includes("elementsNoteNames((shot as { look?: Record<string, unknown> }).look?.elements)"));
  // the engine tests compare hosts on today's request: never inside a film's cast
  const tests = EDIT.slice(EDIT.indexOf("export async function engineTestFilmShot"));
  assert.ok(!tests.includes("withTakeCast(") && !tests.includes("takeCastOf("));
});

test("Lullaby's references end on a close-up of her face, under its own name (round 24: her face was lost)", async () => {
  const { elementRefsFor, elementOf: eo } = await import("../app/lib/take-elements.ts");
  assert.deepEqual([...elementRefsFor("lullaby")], ["q-left.jpg", "q-right.jpg", "face.jpg"]);
  assert.deepEqual([...elementRefsFor("mei")], ["q-left.jpg", "q-right.jpg", "profile.jpg"]);
  const fs = await import("node:fs");
  assert.ok(fs.existsSync("public/cast-elements/lullaby/face.jpg"));
  void eo;
});
