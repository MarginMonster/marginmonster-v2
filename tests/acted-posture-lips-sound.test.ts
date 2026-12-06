/* THE FIRST FILM, WATCHED — items 1, 8 and 9 (2026-12-01, "Nine, She Never Sleeps"; a Horror room film with VALENTINA and
 * another stock actor). The owner: "Realistically she wouldn't be crouching on the hallway floor"; then a man's lips
 * moving in the wordless opening hold ("lip syncing without words"), and a phone ringing that is in nobody's script.
 *   1 · NOBODY SITS ON NOTHING — acted-staging.ts (hasSeat, storyIsLow, postureNote, stagingsFor/dealStagings → upright)
 *       and the look at the place's picture (acted-grammar.ts → floorPoseAsk);
 *   8 · STILL LIPS — acted-grammar.ts → STILL_LIPS, unspoken, SILENT_IS_SILENT;
 *   9 · THE SOUND LINE — acted-grammar.ts → soundRule.
 * All pure; how the engine uses them is read off its source at the end. (Items 2–6 and 10–12 are another writer's.) */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { GRAMMAR_BEATS, SILENT_IS_SILENT, STILL_LIPS, floorPoseAsk, floorPoseSeen, grammarBrief, mouthBusy, moveRules, soundRule, unspoken } from "../app/lib/acted-grammar.ts";
import { CAMERA_IS_DEALT, NOBODY_SPEAKS, SEATED_NOTE, SOME_SHOTS_SILENT, STANDS_NOTE, clipSilent, dealStagings, drawnTalk, hasSeat, postureNote, silentRules, stagedRules, stagingsFor, storyIsLow } from "../app/lib/acted-staging.ts";
import { KLING_PROMPT_MAX, clipRules, fitClipPrompt } from "../app/lib/clip-prompt.ts";

const read = (p: string) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const QUOTES = /["“”«»„‟‹›‘‚‛`´]/;
const CORRIDOR = { where: "a dim hospital ward corridor at night", scene: "VALENTINA and OMAR stop under the one working light as OMAR checks the chart." };
const WAITING = { where: "a hospital waiting room with a row of plastic chairs", scene: "MEI turns the visitor badge over in her hands while RAJ watches the doors." };
const dice = (seed: number) => { let s = seed; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; };

/* ───────── 1 · nobody sits on nothing ───────── */

test("a place has a seat only when its own words, or the scene's, name one", () => {
  assert.equal(hasSeat(CORRIDOR.where, CORRIDOR.scene), false, "a corridor has nothing to sit on");
  assert.equal(hasSeat(WAITING.where, WAITING.scene), true);
  assert.equal(hasSeat("a kitchen", "MEI sits down on the edge of the counter."), true, "the scene seats her");
  assert.equal(hasSeat("the back stairs of the old house", ""), true);
  assert.equal(hasSeat("an empty car park at night", "OMAR and RAJ stand by the barrier."), false);
  assert.equal(storyIsLow("VALENTINA crouches beside the bed and looks under it."), true);
  assert.equal(storyIsLow(CORRIDOR.scene, CORRIDOR.where), false);
});

test("TWO LEVELS is dealt only where there is something to sit on — or the story itself has somebody low", () => {
  for (const aspect of ["9:16", "16:9"]) {
    assert.ok(stagingsFor(CORRIDOR, aspect).includes("levels"), "without the option, every place as before");
    assert.ok(!stagingsFor(CORRIDOR, aspect, { upright: true }).includes("levels"), "a corridor is never dealt it");
    assert.ok(stagingsFor(CORRIDOR, aspect, { upright: true }).includes("depth"), "there is still a staging that fits");
    assert.ok(stagingsFor(WAITING, aspect, { upright: true }).includes("levels"), "a room with chairs may be");
    assert.ok(stagingsFor({ where: "a hallway", scene: "MEI kneels to look through the keyhole while OMAR waits." }, aspect, { upright: true }).includes("levels"), "the story said so");
  }
  for (let seed = 1; seed <= 60; seed++) {
    const dealt = dealStagings([CORRIDOR, { where: "a bare stairwell landing", scene: "RAJ and MEI listen at the fire door." }, CORRIDOR], { aspect: "9:16", rand: dice(seed), upright: true });
    assert.ok(!dealt.slice(0, 1).includes("levels") && dealt[2] !== "levels", `seed ${seed}: the corridor was dealt ${dealt.join(", ")}`);
    assert.ok(dealt.every(Boolean), "every place is still staged");
  }
  // (and what the option does not touch: the same dice deal the same film with or without it where no place is bare)
  for (let seed = 1; seed <= 20; seed++) assert.deepEqual(dealStagings([WAITING], { aspect: "9:16", rand: dice(seed), upright: true }), dealStagings([WAITING], { aspect: "9:16", rand: dice(seed) }));
});

test("the place's picture is told how its people are held up", () => {
  assert.equal(postureNote({ staging: "depth", ...CORRIDOR }), STANDS_NOTE);
  assert.ok(STANDS_NOTE.includes("nobody squats, crouches, kneels or sits on the floor"));
  assert.equal(postureNote({ staging: "levels", ...WAITING }), SEATED_NOTE);
  assert.ok(SEATED_NOTE.includes("SITS on a real seat that belongs in this place"));
  assert.equal(postureNote({ staging: "levels", ...WAITING, stand: true }), STANDS_NOTE, "after a picture came back with somebody on the floor, both stand");
  assert.equal(postureNote({ staging: "depth", where: "a hallway", scene: "MEI kneels to look through the keyhole." }), "", "the story has her low: nothing is said");
  assert.equal(postureNote({ staging: "walk", ...CORRIDOR }), "", "the two walking are on their feet already");
  assert.equal(postureNote({ staging: null, where: "inside a parked car at night", scene: "MEI grips the wheel while RAJ watches the mirror." }), "", "a place with no staging is drawn as it always was");
});

test("the look at the place's picture: only a clear YES sends it back", () => {
  assert.ok(floorPoseAsk.includes("squatting, crouching or kneeling") && floorPoseAsk.includes("any other real seat") && floorPoseAsk.endsWith("Answer YES or NO and nothing else."));
  assert.equal(floorPoseSeen("YES"), true);
  assert.equal(floorPoseSeen(" yes."), true);
  assert.equal(floorPoseSeen("NO"), false);
  assert.equal(floorPoseSeen(""), false, "a look that cannot be made never costs a picture");
  assert.equal(floorPoseSeen("I cannot tell"), false);
});

/* ───────── 8 · still lips ───────── */

test("a wordless shot's words have no talking in them", () => {
  assert.equal(unspoken("OMAR sets the chart down on the trolley."), "OMAR sets the chart down on the trolley.", "nothing to take out");
  assert.equal(unspoken("OMAR leans in and tells VALENTINA something, while she folds the blanket."), "OMAR leans in, while she folds the blanket.");
  assert.equal(unspoken("VALENTINA and OMAR talk quietly."), "", "all of it is talk: a held, quiet beat");
  assert.equal(unspoken("RAJ whispers to MEI; MEI turns to the door."), "MEI turns to the door.");
  assert.equal(unspoken(""), "");
  assert.ok(!QUOTES.test(STILL_LIPS), "no quotation mark: this engine speaks whatever is quoted");
  assert.ok(STILL_LIPS.includes("nobody talks, mouths words, whispers, murmurs or lip-syncs") && STILL_LIPS.includes("they listen, look, breathe"));
  assert.ok(SILENT_IS_SILENT.includes("never has anybody say, whisper, murmur, call, laugh or talk"));
});

test("a hold's clip: NOBODY SPEAKS, then still lips — whole, inside the clamp, still read as a wordless shot", () => {
  const rules = clipRules({ cartoon: false, sing: false, horror: true });
  const quiet = silentRules(rules, { staging: "depth", event: unspoken("VALENTINA and OMAR stand at the nurses' station; OMAR says something, and VALENTINA turns to look down the dark corridor."), sides: [{ name: "VALENTINA", side: "left" }, { name: "OMAR", side: "right" }], face: "Neither VALENTINA nor OMAR smiles at any moment: both faces show fear." });
  const steady = soundRule(quiet.steady, { silent: true, words: ["a dim hospital ward corridor at night"] });
  const { prompt, gaveUp } = fitClipPrompt({ voice: `${NOBODY_SPEAKS} ${STILL_LIPS}`, voiceDesc: "", ...quiet, steady });
  assert.equal(gaveUp, "", "nothing gave way");
  assert.ok(prompt.length <= KLING_PROMPT_MAX, String(prompt.length));
  assert.ok(prompt.startsWith(`${NOBODY_SPEAKS} ${STILL_LIPS}`) && clipSilent(prompt) && !QUOTES.test(prompt));
  assert.ok(!/OMAR says something/.test(prompt) && prompt.includes("VALENTINA turns to look down the dark corridor"));
  // (a move's own rules, with its words unspoken too)
  const move = moveRules(rules, { name: "VALENTINA", run: true, event: unspoken("VALENTINA calls out his name and runs down the corridor.") });
  assert.ok(!/calls out/.test(move.look) && move.look.includes("VALENTINA RUNS away from the camera"));
});

test("the writer is told a shot with no line has no talking in it — with the beats, before them", () => {
  const brief = `• CAPTION — … ${SOME_SHOTS_SILENT}\n${CAMERA_IS_DEALT}\n`;
  const b = grammarBrief(brief, { beats: true });
  assert.ok(b.includes(`${SILENT_IS_SILENT}\n${GRAMMAR_BEATS}`));
  assert.ok(!grammarBrief(brief, { beats: false }).includes(SILENT_IS_SILENT), "a format with no beats is told nothing");
});

/* ───────── 9 · the sound line ───────── */

test("every clip's ONE sound sentence says what may be heard, and rules out what nobody wrote", () => {
  const rules = clipRules({ cartoon: false, sing: false, horror: true });
  const spoken = soundRule(rules.steady, { words: ["a dim corridor at night", "OMAR sets the chart down."] });
  assert.ok(spoken.startsWith("The camera stays LOCKED and level — no rotation, tilt, flip or zoom. Heard: only the one voice, faint room sound and what is done in the shot — "));
  // (ONE "no" over the whole list since the fourth film's review, item E: 143 characters where it was 200)
  assert.ok(spoken.endsWith("no phone, alarm, beeping, music, announcement, other voices or crowd."));
  assert.ok(!spoken.includes("The ONLY audio is the spoken voice"), "it takes the old sentence's place: one sound sentence, not two");
  assert.ok(spoken.length - rules.steady.length < 120, `it costs ${spoken.length - rules.steady.length} characters`);
  // what the story's own words name is not ruled out
  assert.ok(!soundRule(rules.steady, { words: ["a ward bay with a heart monitor beside the bed"] }).includes("beeping"));
  assert.ok(!soundRule(rules.steady, { words: ["MEI's phone rings on the counter."] }).includes("phone"));
  assert.ok(soundRule(rules.steady, { words: ["MEI's phone rings on the counter."] }).includes("no alarm, beeping, music"));
  // a wordless shot: its own sentence, and still no voice at all
  const quiet = silentRules(rules, { staging: "depth", event: "OMAR sets the chart down." });
  const hush = soundRule(quiet.steady, { silent: true, words: [] });
  assert.ok(hush.includes("Heard: only the room's own steady sound and what is done in the shot. No voice — no phone, alarm, beeping, music, announcement, other voices or crowd."));
  assert.ok(!hush.includes("The only sound is the place itself") && !QUOTES.test(hush));
  // a cartoon, a sung shot, and a shot whose sound line is not the usual one keep what they had
  const sung = clipRules({ cartoon: false, sing: true });
  assert.equal(soundRule(sung.steady, {}), sung.steady);
  assert.equal(soundRule("The camera glides. A sound of its own.", {}), "The camera glides. A sound of its own.");
});

test("a long line's clip still fits the 2,500 clamp with the sound line in it — the camera-and-sound rules whole", () => {
  const rules = clipRules({ cartoon: false, sing: false, horror: true });
  const staged = stagedRules(rules, { staging: "depth", event: "VALENTINA holds the folded note out toward OMAR under the corridor light while he keeps his eyes on the far doors.", others: [{ name: "OMAR", side: "right" }] });
  const steady = soundRule(staged.steady, { words: ["a dim hospital ward corridor at night"] });
  const line = "She did not get up on her own, the sheets are flat and cold, and nobody could simply have vanished from a locked ward like this.";
  const voice = drawnTalk({ speaker: "VALENTINA", side: "left", other: "OMAR", otherSide: "right", line, deliver: "Deliver it quietly, barely holding it together — put that exact emotion and energy into the voice, expressively, NEVER flat or monotone. Neither VALENTINA nor OMAR smiles at any moment: both faces show fear." });
  const { prompt } = fitClipPrompt({ voice, voiceDesc: " VALENTINA's voice is warm and clear (a bright female voice); keep this exact voice in every shot.", ...staged, steady });
  assert.ok(prompt.length <= KLING_PROMPT_MAX, String(prompt.length));
  assert.ok(prompt.includes("Heard: only the one voice") && prompt.includes("other voices or crowd."), "the sound line is never what gives way");
  assert.ok(prompt.includes(`"${line}"`), "the line is whole");
});

/* ───────── how the engine uses them (read off its source) ───────── */

test("film-dialogue.server.ts: the posture deal, note and gate; still lips; the sound line — all behind the grammar's switch", () => {
  const eng = read("app/lib/film-dialogue.server.ts");
  assert.ok(eng.includes("const postureOn = grammar.on && !cartoon;") && eng.includes("const quietOn = grammar.on && !cartoon && !sing;"), "ACTED_GRAMMAR=off: none of it");
  assert.ok(eng.includes("}), { aspect, upright: postureOn });"), "TWO LEVELS is dealt only where there is a seat");
  // (its type written out since the seventh film's carried place — tests/acted-picture-round2.test.ts)
  assert.ok(eng.includes("const staging: ActedStaging | undefined = attempt === 2 && !url ? undefined : floored && dealt === \"levels\" ? \"depth\" : dealt;"), "a redraw after the gate stands both up");
  assert.ok(eng.includes("postureNote({ staging, where, scene: postureScene, stand: floored })"));
  assert.ok(eng.includes("floorPoseSeen(await lookAt(abs(tryUrl), floorPoseAsk))") && eng.includes("[testmovie] posture gate — "), "the gate, and its line in the log");
  assert.ok(eng.includes("postureGate = postureOn && !castHasCreature && !storyIsLow(whereAt[i],"), "never when the story's own words have somebody low");
  assert.ok(eng.includes("if (stillLips) playRules = { ...playRules, look: `${STILL_LIPS} ${playRules.look}`, lookTight: `${STILL_LIPS} ${playRules.lookTight}`, lookShort: `${STILL_LIPS} ${playRules.lookShort}` };"), "it leads the look-note in every size: read straight after NOBODY SPEAKS");
  assert.ok(eng.indexOf("if (stillLips) playRules") > 0 && eng.indexOf("if (stillLips) playRules") < eng.indexOf("? { ...fitClipPrompt({ voice: NOBODY_SPEAKS, voiceDesc: \"\", ...playRules })"));
  // (RAISED ON PURPOSE — the owner, 2026-12-06: 'There can be grins in horror movies homie' / 'millions of films … all realms' —
  //  overfit audit §4.2; it was `const stillLips = silent && quietOn && beat !== "insert" && beat !== "react";` — "lips
  //  TOGETHER" blocked a laugh, a sip, a bite or a kiss the shot's own words wrote)
  assert.ok(eng.includes("const stillLips = silent && quietOn && beat !== \"insert\" && beat !== \"react\" && !mouthBusy(scene.visual);"));
  for (const w of ["Mei laughs and shakes her head.", "Omar sips his coffee.", "She bites into the apple.", "They kiss under the umbrella.", "He chuckles to himself."]) assert.equal(mouthBusy(w), true, w);
  for (const w of ["Omar sets the cup down on the table.", "Valentina looks down the corridor.", ""]) assert.equal(mouthBusy(w), false, w);
  // (…and a laugh is no talk: unspoken keeps it — it was taken out as talk)
  assert.equal(unspoken("MEI laughs, and OMAR shakes his head."), "MEI laughs, and OMAR shakes his head.");
  assert.equal(unspoken("MEI laughs and RAJ whispers to OMAR."), "MEI laughs.");
  // (…and in a shot one of the two is alone in, nothing that names the other — tests/acted-fifth-review.test.ts)
  // (…of the shot's own words, clipWords — round 6: eventAt(i), less a held sighted one its start picture does not show)
  assert.ok(eng.includes("const told = quietOn && !lastReveal && !sighted ? unspoken(absentOut(clipWords)) : clipWords;"));
  assert.ok(eng.includes("soundRule(playRules.steady, { silent, words: [opts.topic, whereAt[i], scene.visual, scene.caption] })") && eng.includes("[testmovie] the sound line — "));
});
