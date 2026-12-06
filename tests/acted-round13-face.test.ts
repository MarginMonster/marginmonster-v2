/* ROUND 13 · 1 — A HORROR LINE, ONE POSITIVE FACE (ACTED_HORROR_FACE). The tenth film ("The Last Round at Nine", live af48be1a,
 * made through the app 2026-12-02; scratchpad tenth-film/diag/grin.md, PLAN.md): JAMAL beamed through "I swear she hasn't blinked
 * once…" (8.8 s) and grinned through "Hold the fort…" (17–20 s) — told "Deliver it light, joking to break tension" and "a small smile
 * at most", both no-grin sentences off — and pulled a comic raised-brow "uh-oh" reading the note (55–56.4 s), told "the eyes a little
 * wider … the corners of the mouth stay down". The tone and feel pairs are the writer lab's own (live-after2 nurse-13d/e/f/g, 13, 13b),
 * word for word. =off: the words before, byte for byte. Pure: nothing is drawn, nothing is read but this checkout. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { deliverLine, faceBeside, faceEyes, feelingOf, fitSpoken, heldClip, heldFace, horrorFace, horrorFaceOn, horrorLight, horrorStill, horrorTone, saidLoud, soundRule } from "../app/lib/acted-grammar.ts";
import { drawnTalk, faceNote, sightGazeAt, smilesIn, stagedRules } from "../app/lib/acted-staging.ts";
import { NO_GRIN, noGrinFor } from "../app/lib/acted-picture.ts";
import { KLING_PROMPT_MAX, clipRules } from "../app/lib/clip-prompt.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ENG = fs.readFileSync(path.join(root, "app", "lib", "film-dialogue.server.ts"), "utf8").replace(/\r\n/g, "\n");
const OFF = { ACTED_HORROR_FACE: "off" };
const ON: Record<string, string> = {};
/** (RAISED ON PURPOSE — the owner, 2026-12-06: 'There can be grins in horror movies homie' / 'millions of films … all realms' —
 *  overfit audit §2.2; it was the default: a light horror line said "dry and tired". That rule now has its own switch,
 *  ACTED_HORROR_LIGHT, OFF unless "on" — round 13's light-line words are pinned below under it; the new default is pinned in
 *  "the new default" test.) */
const LIGHT_ON: Record<string, string> = { ACTED_HORROR_LIGHT: "on" };
/** the writer lab's light lines for JAMAL — tone, feel */
const LIGHT: Array<[string, string]> = [
  ["light, joking to break tension", "amused, a little nervous underneath"], // 13e (and the tenth film's own idea)
  ["light, joking to cut tension", "amused, trying to lighten the mood"], // 13d
  ["light, trying to joke through unease", "forcing humor, a little tired"], // 13f
  ["gently teasing, masking his own unease", "forcing calm, watching her closely"], // 13e
  ["warm, teasing, low voice", "playful, exhausted"], // 13
];
/** …and frightened or held ones */
const HELD: Array<[string, string]> = [
  ["hushed, unsettled", "cold dread creeping in"], // 13d, the note read
  ["low, disbelieving", "cold dread rising"], // 13c
  ["breathless, trying to stay calm", "shaken, forcing steadiness"], // 13e
  ["nervous", "spooked, trying to brush it off"], // 13g
  ["quiet, unsettled", "uneasy, trying to stay calm"], // 13d
];
const BAD = ["small smile", "joking", "teasing", "No smirk", "stay down", "eyes a little wider", "gaping", "grin", "laugh"];

test("the switch: ACTED_HORROR_FACE on unless off", () => {
  assert.equal(horrorFaceOn(ON), true);
  assert.equal(horrorFaceOn({ ACTED_HORROR_FACE: "off" }), false);
  assert.equal(horrorFaceOn({ ACTED_HORROR_FACE: " OFF " }), false);
});

test("the tone of a light line, its smiling parts out — said to the voice", () => {
  assert.equal(horrorTone("light, joking to break tension"), "light");
  assert.equal(horrorTone("gently teasing, masking his own unease"), "masking his own unease");
  assert.equal(horrorTone("light, trying to joke through unease"), "light");
  assert.equal(horrorTone("warm, teasing"), "dry and tired", "nothing left");
  assert.equal(deliverLine(horrorTone("light, joking to break tension")), "Deliver it light — that emotion in the VOICE, never flat or monotone.");
  // the engine: only a LIGHT line of a horror film, where horrorFace itself would say it (the repair — never a warm or a loud one,
  // never the scene's own smile), only with the switch on; otherwise the tone as written
  assert.ok(ENG.includes("const horrorLightHere = horror && horrorFaceOn() && !!speaker && horrorLight(shotFeeling, scene.tone) && !smilesIn(scene.visual, speaker) && !saidLoud(scene.tone, line);"));
  assert.ok(ENG.includes("? grammar.beats && !!speaker && !creatureNamed(speaker) ? deliverLine(horrorLightHere ? horrorTone(tone) : tone)"));
  assert.equal(saidLoud("terrified, shouting", "Get away."), true);
  assert.equal(saidLoud("afraid", "Get away from her!"), true);
  assert.equal(saidLoud("hushed", "Get away."), false);
});

test("a light line: dry and tired, at most a faint half-smile at one corner, gone by the last word — no bad face named", () => {
  for (const [tone, feel] of LIGHT) {
    const f = feelingOf({ feel, tone });
    assert.equal(f.smile, true, `${tone} / ${feel}`);
    const face = horrorFace({ name: "JAMAL", feel: f, eyes: "VALENTINA", tone, line: "She hasn't moved an inch in three hours, I timed her on my break.", env: LIGHT_ON });
    assert.ok(face.includes("half-smile at one corner") && face.includes("lips together") && face.includes("gone again by the last word"), face);
    for (const b of BAD) assert.ok(!face.includes(b), `${b}: ${face}`);
    // …and its delivery never jokes
    const said = deliverLine(horrorTone(tone));
    assert.ok(!/jok|teas|laugh|amused|playful|warm/i.test(said), said);
  }
  // the words whole — "gone again by the last word" follows the half-smile, never the eyes' target (the repair)
  assert.equal(horrorFace({ name: "JAMAL", feel: feelingOf({ tone: LIGHT[0][0], feel: LIGHT[0][1] }), eyes: "VALENTINA", tone: LIGHT[0][0], line: "Hold the fort, I'll be two minutes.", env: LIGHT_ON }),
    "JAMAL's face is UNDERPLAYED (a little nervous underneath). JAMAL says it dry and tired — the words are light, the face is not: at most a faint half-smile at one corner of the mouth, gone again by the last word; the lips together, the eyes serious and on VALENTINA.");
  // the tenth film's shot 2 — a SIGHTING, where he beamed: held, never offered a half-smile (the repair — `held`), its eyes on the one they see
  assert.equal(horrorFace({ name: "JAMAL", feel: feelingOf({ tone: LIGHT[0][0], feel: LIGHT[0][1] }), eyes: "her in the bed", tone: LIGHT[0][0], line: "I swear she hasn't blinked once since I checked on her an hour ago.", held: true, env: LIGHT_ON }),
    "JAMAL's face is UNDERPLAYED (a little nervous underneath). The brows stay drawn together, the eyes steady on her in the bed, never blank; the lips close between the sentences — a blink, a swallow — and the corners of the mouth stay level.");
  // A WARM LINE IS NOT A LIGHT ONE (the repair — the viewer's review: "You're okay. I've got you, you're safe now." was said dry and tired):
  // tender, fond, relieved keep the words before — no horrorFace, the tone as written
  for (const [tone, feel] of [["tender, relieved", "relief flooding in"], ["fond, nostalgic", "warm, calm"]] as Array<[string, string]>) {
    const w = feelingOf({ tone, feel });
    assert.equal(w.smile, true, tone);
    assert.equal(horrorLight(w, tone, LIGHT_ON), false, tone);
    assert.equal(horrorFace({ name: "VALENTINA", feel: w, eyes: "JAMAL", tone, line: "You're okay. I've got you, you're safe now.", env: LIGHT_ON }), "", tone);
  }
  for (const [tone, feel] of LIGHT) assert.equal(horrorLight(feelingOf({ tone, feel }), tone, LIGHT_ON), true, tone);
});

test("the new default (overfit audit §2.2 — the owner, 2026-12-06: 'There can be grins in horror movies homie'): a joking horror line keeps its tone and the ordinary face", () => {
  // ACTED_HORROR_LIGHT unset (or anything but "on"): no line is light — no "dry and tired", no horrorFace for a line the writer let smile
  for (const env of [{}, { ACTED_HORROR_LIGHT: "off" }, { ACTED_HORROR_LIGHT: "yes" }] as Array<Record<string, string>>) {
    for (const [tone, feel] of LIGHT) {
      const f = feelingOf({ feel, tone });
      assert.equal(horrorLight(f, tone, env), false, `${JSON.stringify(env)} ${tone}`);
      assert.equal(horrorFace({ name: "JAMAL", feel: f, eyes: "VALENTINA", tone, line: "Hold the fort, I'll be two minutes.", env }), "", tone);
    }
  }
  assert.equal(horrorLight(feelingOf({ tone: LIGHT[0][0], feel: LIGHT[0][1] }), LIGHT[0][0], { ACTED_HORROR_LIGHT: " ON " }), true, "on, read loosely");
  // …so the clip's old words carry it: "a small smile at most", and its voice keeps the writer's tone (horrorTone is never asked)
  const f = feelingOf({ tone: LIGHT[0][0], feel: LIGHT[0][1] });
  assert.ok(heldClip("JAMAL", f, { noSmileSaid: false }).includes("a small smile at most"));
  assert.equal(deliverLine(LIGHT[0][0]), "Deliver it light, joking to break tension — that emotion in the VOICE, never flat or monotone.");
  // frightened and held lines keep their held face whatever the switch says
  for (const [tone, feel] of HELD) assert.ok(horrorFace({ name: "JAMAL", feel: feelingOf({ feel, tone }), eyes: "the note", tone, line: "It says stop checking the corner.", env: ON }).includes("the corners of the mouth stay level."), tone);
});

test("a frightened or held line: brows drawn, eyes steady, a blink, a swallow, the mouth level — never the 'uh-oh' (eyes wider, corners down)", () => {
  for (const [tone, feel] of HELD) {
    const f = feelingOf({ feel, tone });
    const face = horrorFace({ name: "JAMAL", feel: f, eyes: "the note", tone, line: "It says stop checking the corner.", env: ON });
    // (the repair — the viewer's review: a frightened line keeps its fear in the eyes and "never blank", without the "a little wider")
    assert.ok(/ The brows stay drawn together, the eyes steady on the note(?:, the fear held in them)?, never blank; the lips close between the sentences — a blink, a swallow — and the corners of the mouth stay level\.$/.test(face), face);
    for (const b of BAD) assert.ok(!face.includes(b), `${b}: ${face}`);
  }
  assert.ok(horrorFace({ name: "JAMAL", feel: feelingOf({ tone: HELD[0][0], feel: HELD[0][1] }), eyes: "the note", tone: HELD[0][0], line: "It says stop checking the corner.", env: ON }).includes("the eyes steady on the note, the fear held in them, never blank;"));
  // the clip's face beside it keeps "Nobody smiles at any moment." (who does not smile) and nothing else
  // (RAISED ON PURPOSE — the owner, 2026-12-06: 'There can be grins in horror movies homie' — overfit audit §4.1; it was
  //  "Nobody smiles at any moment." for "hushed, unsettled" too — a spoken horror line whose tone is not afraid follows its tone:
  //  "Both faces fit this moment." A frightened tone keeps "Nobody smiles at any moment.")
  const said = faceNote({ horror: true, tone: "hushed, unsettled", visual: "Jamal lowers the note.", speaker: "JAMAL", other: "VALENTINA" });
  assert.equal(faceBeside(said), "Both faces fit this moment.");
  assert.equal(faceBeside(faceNote({ horror: true, tone: "hushed, frightened", visual: "Jamal lowers the note.", speaker: "JAMAL", other: "VALENTINA" })), "Nobody smiles at any moment.");
});

test("left as before: the switch off, a loud line (its tone or a '!'), no name — and every old piece unchanged", () => {
  const f = feelingOf({ tone: LIGHT[0][0], feel: LIGHT[0][1] });
  assert.equal(horrorFace({ name: "JAMAL", feel: f, tone: LIGHT[0][0], env: OFF }), "");
  assert.equal(horrorFace({ name: "JAMAL", feel: feelingOf({ tone: "screaming" }), tone: "screaming", env: ON }), "");
  assert.equal(horrorFace({ name: "JAMAL", feel: feelingOf({ tone: "terrified, shouting" }), tone: "terrified, shouting", env: ON }), "");
  assert.equal(horrorFace({ name: "VALENTINA", feel: feelingOf({ tone: "afraid" }), tone: "afraid", line: "Get away from her!", env: ON }), "");
  assert.equal(horrorFace({ name: "", feel: f, env: ON }), "");
  // the words the switch off says (the HEAD strings — grin.md's probe of af48be1a)
  assert.equal(heldClip("JAMAL", f, { noSmileSaid: false }), "JAMAL's face is UNDERPLAYED (amused, a little nervous underneath): in the eyes and the set of the mouth — a small smile at most, never blank.");
  const dread = feelingOf({ tone: "hushed, unsettled", feel: "cold dread creeping in" });
  // (RAISED ON PURPOSE — the owner, 2026-12-06: 'millions of films … all realms' — overfit audit §3.6; it was noGrinFor without
  //  `afraid`: NO_GRIN went on every horror line that may not smile — now a horror film's FRIGHTENED line, as this dread is)
  assert.equal(`${heldClip("JAMAL", dread, { noSmileSaid: true })} ${noGrinFor({ on: true, speaker: "JAMAL", smile: false, horror: true, afraid: true })}`, "JAMAL's face is UNDERPLAYED (cold dread creeping in): the eyes a little wider — never a gaping mouth, a gasp or a scream face. No smirk and no nervous laugh: the corners of the mouth stay down the whole shot, even on the last word.");
  assert.ok(NO_GRIN.includes("nervous laugh"));
  assert.equal(deliverLine("light, joking to break tension"), "Deliver it light, joking to break tension — that emotion in the VOICE, never flat or monotone.");
  // smilesIn: the script's own smile is left to it (the wrapper does not ask horrorFace then)
  assert.ok(smilesIn("Jamal grins at the empty bed.", "JAMAL"));
});

test("the still of a joking line in a horror film: capped at a closed-mouth half-smile (the tenth film's shot 4 single smiled on its first frame)", () => {
  const f = feelingOf({ tone: LIGHT[0][0], feel: LIGHT[0][1] });
  assert.equal(f.joke, true);
  assert.ok(heldFace("JAMAL", f).includes("At most a small, real smile — never a wide grin."), "off: as before");
  assert.ok(heldFace("JAMAL", { ...f, joke: false }).includes("At most a closed-mouth half-smile: the lips together, no teeth showing, no laugh — never a grin."));
  // (the repair: only a light line's still, and never "what JAMAL feels: amused" beside the cap — horrorStill)
  // (CHANGED ON PURPOSE — round 14 · S3, ACTED_STILL_LEVEL: the eleventh film's shot 4 still, told this half-smile, smirked, and its
  //  clip — told the level mouth — opened the smirk into a grin. With the switch on (the default) a light line's still may not
  //  smile at all: `smile` false. It was `smile: true`; round 13's value stays pinned under ACTED_STILL_LEVEL=off, as does the
  //  half-smile sentence the still was then told — tests/acted-round14-faces.test.ts pins the new still's words.)
  assert.deepEqual(horrorStill(f), { feel: "a little nervous underneath", smile: false, joke: false });
  const R13 = { ACTED_STILL_LEVEL: "off" };
  assert.deepEqual(horrorStill(f, R13), { feel: "a little nervous underneath", smile: true, joke: false });
  assert.ok(heldFace("JAMAL", horrorStill(f, R13)).startsWith("THE FACE — what JAMAL feels in this shot: a little nervous underneath. ") && heldFace("JAMAL", horrorStill(f, R13)).includes("At most a closed-mouth half-smile"));
  assert.ok(ENG.includes("const stillFeeling = horrorLightHere ? horrorStill(shotFeeling) : shotFeeling;"));
  assert.ok(ENG.includes("${grammar.beats ? ` ${heldFace(o.name, stillFeeling)}` : \"\"}") && ENG.includes("grammar.beats ? heldFace(speaker, stillFeeling) : \"\""));
});

test("where the eyes are: the SPEAKER's own look in the words, else what they read, else the one spoken to — never another's look, never guessed", () => {
  const J = "JAMAL", V = "VALENTINA";
  // the tenth film's own visuals
  const glance = "Jamal stands at the nurses' station, lifting a folded blanket from the desk's edge, glancing once toward room nine's open door before heading off.";
  assert.equal(faceEyes(glance, V, J), "room nine's open door");
  assert.equal(faceEyes(glance, J, V), "", "the repair: JAMAL's glance is never VALENTINA's eyes");
  assert.equal(faceEyes("Jamal lowers the note and stares past Valentina toward the room's dark corner, his jaw tightening.", V, J), "the room's dark corner");
  assert.equal(faceEyes("Valentina slides the closed chart to the edge of the desk, not looking away from room nine's open door.", J, V), "", "a look the words say but cannot be read: left to them");
  // (the repair: a thing only HELD is not where the eyes are — "just breathe" went to the note he took from her)
  assert.equal(faceEyes("Jamal hurries in to Valentina, who stands frozen in the doorway, and takes the folded note from her trembling hand.", V, J), V);
  // the writer lab's
  const turn = "Valentina lowers the note and turns her head slowly toward the dark corner by the window, Jamal watching her.";
  assert.equal(faceEyes(turn, J, V), "the dark corner by the window");
  assert.equal(faceEyes(turn, V, J), V, "\"Jamal watching her\": the one he speaks to");
  assert.equal(faceEyes("Valentina turns her whole body to face the dark corner, the note still in her hand.", J, V), "the dark corner", "a turn of the body is a look, over a thing held");
  assert.equal(faceEyes("Jamal lowers the note slowly, staring past Valentina at the bed's flat, undisturbed sheets, his voice dropping.", V, J), "the bed");
  assert.equal(faceEyes("Jamal leans close as Valentina unfolds the note fully, both of them reading it in room nine.", V, J), "the note");
  assert.equal(faceEyes("Goldie sits upright in the bed, eyes fixed on the corner, as Jamal checks the drip.", V, J), "", "another's eyes are never the speaker's");
  assert.equal(faceEyes("Jamal taps a pen twice on the counter, nodding toward the open door of room nine down the corridor.", V, J), V, "no look said: the one spoken to");
  // A SINGLE NEVER NAMES THE ONE OFF-FRAME (the repair — the render review: its prompt says "ONE person only")
  assert.equal(faceEyes("Jamal lifts the folded blanket and settles it over his arm.", V, J, true), "");
  assert.equal(faceEyes("Jamal lifts the folded blanket and settles it over his arm.", V, J, false), V);
  assert.equal(faceEyes(turn, V, J, true), "");
  assert.equal(faceEyes(glance, V, J, true), "room nine's open door");
  assert.ok(ENG.includes(": faceEyes(absentOut(scene.visual), String(o.other || \"\"), String(o.speaker || \"\"), single));"));
  // a sighting's eyes are the sighted one's — never the other speaker (the plan's correction B)
  const at = sightGazeAt({ who: "the old patient in bed nine", entry: "the old patient in bed nine, a frail elderly woman with thin white hair", words: "Through the open door, Valentina and Jamal both see the old patient in bed nine facing the dark corner, unmoving.", bed: true });
  assert.equal(at, "her in the bed");
  assert.ok(ENG.includes("const horrorEyes = (): string => (sighted\n        ? sightGazeAt({ who: sighted.who, entry: sighted.entry, words: sighted.words, bed: "));
  assert.ok(!/horrorFace\(\{[^)]*o\.other/.test(ENG.slice(ENG.indexOf("const horrorEyes"), ENG.indexOf("const horrorEyes") + 900)), "o.other only through faceEyes, never for a sighting");
});

test("the engine: alone first (inward, then a call), then horrorFace, then the old words; logged; a light line drops the 'nobody smiles' beside it", () => {
  const a = ENG.indexOf("if (inward) {\n        console.log(`[testmovie] shot ${i + 1}: alone — acted inward");
  const b = ENG.indexOf("const call = grammar.beats && \"tone\" in o && !!o.speaker");
  const c = ENG.indexOf("const held = grammar.beats && \"tone\" in o && !!o.horror && !!o.speaker && !creatureNamed(String(o.speaker)) && !smilesIn(scene.visual, String(o.speaker)) && horrorFaceOn() && !callAlone\n        ? horrorFace({ name: o.speaker, feel: shotFeeling, eyes: horrorEyes(), tone: o.tone, line, held: heldNow })");
  const d = ENG.indexOf("const noGrin = noGrinFor({");
  assert.ok(a > 0 && a < b && b < c && c < d, `${a} ${b} ${c} ${d}`);
  assert.ok(ENG.includes("console.log(`[testmovie] shot ${i + 1}: a horror line — one positive face ("));
  // (the repair: a line said ALONE that calls out is never given horrorFace; a light line in a sighting, or where the scene's own face
  //  note says nobody smiles, is held and keeps that note)
  assert.ok(ENG.includes("const callAlone = aloneHere && (!soloInwardOn() || callsOut(line, [absentHere, threat?.name || \"\", ...peopleNames]));"));
  assert.ok(ENG.includes("const heldNow = !!sighted || /\\bsmiles? at any moment\\b/.test(said);"));
  assert.ok(ENG.includes("const light = shotFeeling.smile && !heldNow;") && ENG.includes("return `${!light && said ? `${faceBeside(said)} ` : \"\"}${held}`;"));
  // the old words still there for everything else (acted-review.test.ts pins the same)
  assert.ok(ENG.includes("${heldClip(o.speaker, shotFeeling, { noSmileSaid: "));
});

test("a light horror line's whole clip still fits Kling's 2,500 (the tenth film's shot 2, its sighting words)", () => {
  const line = "I swear she hasn't blinked once since I checked on her an hour ago.";
  const visual = "Through the open door, Valentina and Jamal both see the old patient in bed nine facing the dark corner, unmoving.";
  const f = feelingOf({ tone: LIGHT[0][0], feel: LIGHT[0][1] });
  const face = horrorFace({ name: "JAMAL", feel: f, eyes: "her in the bed", tone: LIGHT[0][0], line, held: true, env: LIGHT_ON });
  assert.ok(face.length > 0, "(§2.2 — round 13's held light face, measured with ACTED_HORROR_LIGHT=on)");
  const talk = drawnTalk({ speaker: "JAMAL", side: "right", other: "VALENTINA", otherSide: "left", line, deliver: `${deliverLine(horrorTone(LIGHT[0][0]))} ${face}`, listen: "eyes on her" });
  const rules = clipRules({ cartoon: false, sing: false, horror: true });
  let play = stagedRules(rules, { staging: "apart", event: visual, others: [], sighted: true, sight: "the old patient in bed nine", hold: true });
  play = { ...play, steady: soundRule(`${play.steady} Both keep their eyes on her in the bed through the door at the LEFT of the picture as it is said — never each other, never down.`, { silent: false, words: [visual, line] }) };
  const fitted = fitSpoken({ lead: "", talk, voiceDesc: " JAMAL's voice, the SAME in every shot: a man in his early thirties, low, warm, unhurried; a neutral American accent.", spare: "", ...play });
  assert.ok(fitted.prompt.length <= KLING_PROMPT_MAX, `${fitted.prompt.length}`);
  assert.ok(fitted.prompt.includes(face), "the face rides whole in the talking directions");
});
