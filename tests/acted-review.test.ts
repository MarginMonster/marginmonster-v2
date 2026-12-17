/* THE FIRST FILM MADE ON THE GRAMMAR, WATCHED (2026-12-01, "Nine, She Never Sleeps") — items 2–6 and 10–12 of its review
 * (acted-grammar.ts, below its "THREE SMALL PIECES"; film-length.ts → storySize): the feeling of a line, whose figure it
 * is and where it stands, a place where one of the two is alone, what is read, the story's size for its length, the
 * listener alive, one voice per person, names rarely spoken. Pure pieces first; how the engine and the writer use them
 * is read off their source at the end. Fixtures use the stock cast only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  FEEL_FIELD, FIGURE_FAR_AND_DARK, FIGURE_PLAN, FILM_SOLO_LOOK, FILM_SOLO_LOOK_TIGHT, NAMES_SPOKEN, OWN_FIGURE, PLAN_SEEN, READ_ON_DIGITAL, SOLO_PLACE_RULE, SOLO_PLAN, SOUND_OFF, SOUND_OFF_PART,
  accentOf, aliveRules, digitalRead, feelingOf, heldClip, heldFace, insertPicture, listenerAlive, namedFigure, noFigure, reviewBrief, soloPlacePicture, soloPlaces, soloScene, soloSceneOf, tidyReview, voiceSentence, withReview,
} from "../app/lib/acted-grammar.ts";
import { REVEAL_FAR_FACES, REVEAL_FAR_WHERE, REVEAL_PICTURE_MAX, drawnTalk, revealPicture, soloTalk, stagedRules } from "../app/lib/acted-staging.ts";
import { KLING_PROMPT_MAX, clipRules, fitClipPrompt } from "../app/lib/clip-prompt.ts";
import { storySize } from "../app/lib/film-length.ts";

const read = (p: string) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const QUOTES = /["“”«»„‟‹›‘‚‛`´]/;

/* ───────── 2 · the feeling of a line ───────── */

test("the feeling of a shot: the writer's own word for it, else its tone — and a smile only for a joke or a warm line", () => {
  assert.deepEqual(feelingOf({ feel: "annoyed, too tired to argue.", tone: "flatly" }), { feel: "annoyed, too tired to argue", smile: false, joke: false, from: "feel" });
  assert.deepEqual(feelingOf({ tone: "wearily, with a thin edge of irritation" }), { feel: "as somebody speaking wearily, with a thin edge of irritation", smile: false, joke: false, from: "tone" });
  assert.equal(feelingOf({ tone: "teasing, half a laugh in it" }).smile, true);
  assert.equal(feelingOf({ feel: "relieved", tone: "quietly" }).smile, true);
  assert.deepEqual(feelingOf({}), { feel: "", smile: false, joke: false, from: "" });
  assert.ok(!QUOTES.test(feelingOf({ feel: 'she says "no"' }).feel), "nothing quoted reaches a clip");
});

test("the face is said to the picture and to the clip — underplayed: no grin, no bulging eyes, never blank", () => {
  const f = feelingOf({ feel: "annoyed, too tired to argue" });
  const pic = heldFace("VALENTINA", f);
  assert.ok(pic.includes("what VALENTINA feels in this shot: annoyed, too tired to argue"));
  for (const must of ["UNDERPLAYED", "the eyes and the set of the mouth", "No smile and no grin.", "Never bulging or wide-staring eyes", "never a pout", "never a mugging or posed face", "never a blank one"]) assert.ok(pic.includes(must), must);
  assert.ok(heldFace("MEI", feelingOf({ tone: "teasing" })).includes("At most a small, real smile — never a wide grin."));
  assert.ok(heldFace("MEI", feelingOf({})).includes("what this moment is, quietly"), "a shot with nothing written still has a face that is not blank");
  const clip = heldClip("VALENTINA", f);
  // (said in fewer words since the fourth film's review, item E — tests/acted-fourth-review.test.ts holds the budget)
  assert.equal(clip, "VALENTINA's face is UNDERPLAYED (annoyed, too tired to argue): in the eyes and the set of the mouth — no grin, never blank.");
  assert.ok(heldClip("MEI", feelingOf({ tone: "teasing" })).includes("a small smile at most"));
  assert.ok(!QUOTES.test(clip) || !/["“”]/.test(clip));
});

test("a photographed single is told a film's look — never the anime character's", () => {
  assert.ok(!/anime/i.test(FILM_SOLO_LOOK) && !/anime/i.test(FILM_SOLO_LOOK_TIGHT));
  assert.ok(FILM_SOLO_LOOK.includes("ONE person only") && FILM_SOLO_LOOK.includes("never a mugging face, never frozen"));
});

test("a spoken shot's prompt with the feeling, the voice and the living listener still fits what Kling reads", () => {
  const rules = clipRules({ cartoon: false, sing: false, horror: true });
  const face = `Neither VALENTINA nor OMAR smiles at any moment: both faces show fear. ${heldClip("VALENTINA", feelingOf({ feel: "annoyed, too tired to argue" }))}`;
  const deliver = `Deliver it wearily, with a thin edge of irritation — put that exact emotion and energy into the voice, expressively, NEVER flat or monotone. ${face}`;
  const voice = drawnTalk({ speaker: "VALENTINA", side: "left", other: "OMAR", otherSide: "right", line: "I just want to get through rounds tonight without any of your long stories, okay?", deliver });
  const staged = aliveRules(stagedRules(rules, { staging: "depth", event: "VALENTINA sets the chart down on the counter and turns to OMAR.", others: [{ name: "OMAR", side: "right" }] }), { listener: "OMAR", speaker: "VALENTINA" });
  const voiceDesc = voiceSentence({ name: "VALENTINA", gender: "f", desc: "a glamorous Latina woman in her late twenties with voluminous dark waves" });
  const fitted = fitClipPrompt({ voice, voiceDesc, ...staged });
  assert.ok(fitted.prompt.length <= KLING_PROMPT_MAX, `${fitted.prompt.length}`);
  // (measured: this shot's prompt was 2,010 characters before the review and nothing gave way; the feeling, the voice
  //  sentence and the living listener add about 480 — at most the look-note's EXTRA wording steps down for them, and
  //  the tighter note still says what happens and that the listener lives)
  assert.ok(["", "the look-note's extra wording"].includes(fitted.gaveUp), fitted.gaveUp);
  assert.ok(fitted.prompt.includes("As the line is spoken, this happens once: VALENTINA sets the chart down on the counter"));
  assert.ok(fitted.prompt.includes("light, natural Latin American accent") && fitted.prompt.includes("OMAR listens ALIVE") && fitted.prompt.includes("UNDERPLAYED"));
  // …and the old long talking directions (a shot that is not staged): the look-note steps down first, the voice sentence stays
  const long = `In this two-shot BOTH people are visible, but the ONLY one who speaks is the person on the LEFT side of the frame — that is VALENTINA. ${"The person on the RIGHT does NOT speak. ".repeat(22)}${deliver}`;
  const tight = fitClipPrompt({ voice: long, voiceDesc, ...aliveRules(rules, { listener: "OMAR", speaker: "VALENTINA" }) });
  assert.ok(tight.prompt.length <= KLING_PROMPT_MAX);
  assert.ok(tight.gaveUp && !/voice timbre/.test(tight.gaveUp), `the look-note gives way before the voice sentence: ${tight.gaveUp}`);
  assert.ok(tight.prompt.includes("VALENTINA's voice, the SAME in every shot:"));
});

/* ───────── 10 · nobody in frame is a statue ───────── */

test("the listener is alive: the keep-note is about faces, clothes and place only, and one sentence says so", () => {
  const rules = clipRules({ cartoon: false, sing: false });
  const a = aliveRules(rules, { listener: "OMAR", speaker: "MEI" });
  assert.equal(listenerAlive("OMAR", "MEI"), "OMAR listens ALIVE — breathing, a shift of weight, eyes on MEI — never frozen.");
  for (const note of [a.look, a.lookTight]) {
    assert.ok(note.startsWith("As in the starting image —"), note.slice(0, 90));
    assert.ok(!note.includes("Keep EVERYONE and the setting EXACTLY") && note.endsWith(listenerAlive("OMAR", "MEI")));
    assert.ok(note.includes("never morphing") || note.includes("Do NOT morph"), "who they are is still held");
  }
  assert.ok(!/nobody moves except to talk/i.test(a.lookShort) && a.lookShort.endsWith("OMAR listens alive, never frozen."));
  assert.ok(aliveRules(rules, {}).look.includes("Whoever is not speaking listens ALIVE"), "an exchange: whoever is not speaking");
  assert.ok(a.look.length - rules.look.length < 175, `one short sentence: ${a.look.length - rules.look.length}`);
  assert.equal(a.steady, rules.steady);
  // run AFTER the staging's own rules, which find their place by the old words
  const staged = stagedRules(rules, { staging: "apart", event: "MEI folds the cloth." });
  assert.ok(aliveRules(staged, { listener: "OMAR", speaker: "MEI" }).look.includes("As the line is spoken, this happens once: MEI folds the cloth."));
});

/* ───────── 11 · one voice per person ───────── */

test("one sentence a speaker: who, pitch, warmth, pace — and the accent said outright, read only off their own words", () => {
  const v = voiceSentence({ name: "VALENTINA", gender: "f", desc: "a glamorous Latina woman in her late twenties with voluminous dark waves" });
  assert.equal(v, " VALENTINA's voice, the SAME in every shot: a woman in her late twenties, a clear, mid-pitched voice, bright and sure of itself, unhurried; American English with a light, natural Latin American accent, never stronger, never gone.");
  const o = voiceSentence({ name: "OMAR", gender: "m", desc: "a calm man in his forties with short dark hair and a trimmed beard" });
  assert.ok(o.includes("a man in his forties, a low, even voice, calm and level") && o.endsWith("unhurried; a neutral American accent."));
  assert.equal(voiceSentence({ name: "MEI", desc: "a woman in her thirties" }), voiceSentence({ name: "MEI", desc: "a woman in her thirties" }), "the same words every time");
  assert.ok(voiceSentence({ name: "RAJ", gender: "m", desc: "an elderly man with white hair" }).includes("a man in his seventies, a deep, slightly rough voice"));
  assert.ok(voiceSentence({ name: "MEI", gender: "f", desc: "", timbre: "Warm and friendly." }).includes("a woman, warm and friendly,"), "a catalog voice's own blurb is its timbre");
  assert.ok(!/accent/.test(voiceSentence({ name: "MEI", gender: "f", desc: "a Latina woman", english: false })), "a film not in English names no accent of English");
  assert.equal(voiceSentence({ name: "" }), "");
  // never from a name or a skin tone; nothing said → neutral; a heritage hyphenated with American is not an accent
  assert.equal(accentOf("VALENTINA, a woman with dark hair and brown skin"), "");
  assert.equal(accentOf("a Mexican-American man in his thirties"), "");
  assert.equal(accentOf("a Hispanic man in his fifties"), "a light, natural Latin American accent");
  assert.equal(accentOf("a British woman"), "a light, natural British accent");
  assert.ok(!/["“”]/.test(v));
});

/* ───────── 12 · names ───────── */

test("the writer is told names are rarely spoken, once at most, never last, and long ones in their short form", () => {
  for (const must of ["AT MOST ONCE in the whole film", "never as the LAST word of a line", "three or more syllables", "Valentina is called \"Val\"", "keep the full name exactly as it is"]) assert.ok(NAMES_SPOKEN.includes(must), must);
});

/* ───────── 3 · whose figure ───────── */

test("the story's own figure is the cast line its script names — a person stays a person; \"none\" is none", () => {
  const cast = ["VALENTINA, a nurse in her late twenties", "OMAR, a nurse in his forties", "the old patient in bed nine, a thin woman of about eighty with loose white hair, in a pale hospital gown, who never blinks"];
  const f = namedFigure({ figure: "The old patient in bed nine", cast, speakers: ["VALENTINA", "OMAR"] });
  assert.equal(f?.entry, cast[2]);
  assert.equal(f?.name, "the old patient in bed nine");
  assert.equal(f?.creature, false, "a patient is photographed as a person, never as a creature");
  assert.equal(namedFigure({ figure: "the old patient", cast, speakers: ["VALENTINA", "OMAR"] })?.entry, cast[2], "named a little shorter, it is still that line");
  assert.equal(namedFigure({ figure: "VALENTINA", cast, speakers: ["VALENTINA", "OMAR"] }), null, "never one of the two");
  assert.equal(namedFigure({ figure: "none", cast, speakers: ["VALENTINA", "OMAR"] }), null);
  assert.equal(namedFigure({ figure: "", cast }), null);
  assert.equal(namedFigure({ figure: "the ghost in the wall", cast: ["MEI, a girl", "RAJ, her uncle", "the ghost in the wall, a grey shape"], speakers: ["MEI", "RAJ"] })?.creature, true);
  assert.ok(noFigure("none") && noFigure(" None. ") && noFigure("nobody") && !noFigure("the old patient") && !noFigure(""));
  for (const must of ["THE IDEA'S OWN", "\"figure\"", "never a monster, a zombie or a corpse", "\"none\"", "Never invent a creature, a ghost or a stranger the idea did not have"]) assert.ok(OWN_FIGURE.includes(must), must);
  assert.ok(FIGURE_PLAN.includes("\"cast\" has a THIRD entry after the two") && FIGURE_PLAN.includes("NOBODY else"));
  // (RAISED ON PURPOSE — the owner, 2026-12-06: 'There can be grins in horror movies homie' — overfit audit §4.1; it was
  //  "nobody smiles" — which covered the figure too. Now the two do not smile; the figure itself may.)
  for (const must of ["FAR from the two", "DARK part of the place", "never in the light, never beside, between or right behind them", "neither of the two smiles (the figure itself may)", "plainly, in one of the first shots"]) assert.ok(FIGURE_FAR_AND_DARK.includes(must), must);
  assert.ok(!FIGURE_FAR_AND_DARK.includes("nobody smiles"));
});

test("a reveal's standing figure is moved far into the dark, and nobody smiles — a face in a wall stays where it is", () => {
  const sides = [{ name: "VALENTINA", side: "left" }, { name: "OMAR", side: "right" }];
  const was = revealPicture({ moment: "At the far end of the corridor the old patient stands barefoot in her gown, watching them.", sides, seen: "the old patient in bed nine, in a pale hospital gown", ref: "figure" });
  assert.ok(was.includes("In the dark close behind OMAR, the one on the right, well inside the picture, "), "as it was asked");
  // (ONE build of "far" since the review: the reveal's own — acted-staging.ts → revealPicture({ far }); the rest of it is
  //  held in tests/acted-review-fixes.test.ts)
  const far = revealPicture({ moment: "At the far end of the corridor the old patient stands barefoot in her gown, watching them.", sides, seen: "the old patient in bed nine, in a pale hospital gown", ref: "figure", far: true });
  assert.ok(far.includes(REVEAL_FAR_WHERE) && !far.includes("close behind OMAR") && !far.includes("now close behind them"));
  assert.ok(far.includes(`${REVEAL_FAR_FACES} No text anywhere.`) && far.length <= REVEAL_PICTURE_MAX, `${far.length}`);
  const wallAsk = { moment: "Three slow knocks from inside the bedroom wall; the plaster splits behind Mei.", sides: [{ name: "MEI", side: "left" }, { name: "RAJ", side: "right" }] };
  const kept = revealPicture({ ...wallAsk, far: true });
  assert.ok(kept.includes("In the wall close behind") && !kept.includes(REVEAL_FAR_WHERE));
  assert.equal(kept, revealPicture(wallAsk), "a face in a wall is asked for exactly as it was");
});

/* ───────── 4 · followed with the sound off — and one of the two alone ───────── */

test("the sound-off rules: facts seen early, a line never against its picture, a place's first shot, an object found", () => {
  for (const must of ["WATCHED WITH THE SOUND OFF", "FIRST THIRD of the film", "A LINE NEVER SAYS WHAT ITS OWN PICTURE CONTRADICTS", "THE FIRST SHOT IN EVERY PLACE", "SEEN BEING FOUND"]) assert.ok(SOUND_OFF.includes(must), must);
  assert.ok(!SOUND_OFF_PART.includes("FIRST THIRD") && SOUND_OFF_PART.includes("SEEN BEING FOUND"), "one scene of a long film is not asked what only a whole film can be");
  assert.ok(PLAN_SEEN.includes("scene 1 or 2"));
  // (since the fourth film's review, item A: alone FIRST and the other then comes in is allowed — a stretch, not only a place)
  for (const must of ["\"solo\": \"NAME\"", "ALONE, THEN THE OTHER COMES IN", "A PLACE OF THEIR OWN", "At most ONE such stretch", "never the film's FIRST shot and never its LAST", "no shot has \"solo\""]) assert.ok(SOLO_PLACE_RULE.includes(must), must);
  assert.ok(SOLO_PLAN.includes("\"NAME ALONE:\"") && SOLO_PLAN.includes("never the first and never the last"));
});

test("a one-person place: every line there is one of the two's and the writer marked it — never the first or the last place", () => {
  const places = ["corridor", "corridor", "room nine", "room nine", "room nine", "corridor", "corridor"];
  const leads = ["VALENTINA", "OMAR", "VALENTINA", null, "VALENTINA", "VALENTINA", null];
  const solos = ["", "", "VALENTINA", "VALENTINA", "VALENTINA", "", ""];
  assert.deepEqual(soloPlaces({ pair: ["VALENTINA", "OMAR"], places, leads, solos }), { "room nine": "VALENTINA" });
  // not every shot marked: nobody is alone
  assert.deepEqual(soloPlaces({ pair: ["VALENTINA", "OMAR"], places, leads, solos: ["", "", "VALENTINA", "", "VALENTINA", "", ""] }), {});
  // the other one is SEEN there: nobody is alone
  assert.deepEqual(soloPlaces({ pair: ["VALENTINA", "OMAR"], places, leads: ["VALENTINA", "OMAR", "VALENTINA", "OMAR", "VALENTINA", "VALENTINA", null], solos, visuals: ["", "", "", "OMAR leans in the doorway.", "", "", ""] }), {});
  // …but only HEARD there (calling down the stairs — 12-17), and every shot marked hers: she is alone
  assert.deepEqual(soloPlaces({ pair: ["VALENTINA", "OMAR"], places, leads: ["VALENTINA", "OMAR", "VALENTINA", "OMAR", "VALENTINA", "VALENTINA", null], solos }), { "room nine": "VALENTINA" });
  // unmarked, but its words name only her, alone
  const visuals = ["", "", "VALENTINA steps into room nine alone and stops at the foot of the bed.", "The empty bed, the sheets flat.", "VALENTINA lifts the pillow.", "", ""];
  assert.deepEqual(soloPlaces({ pair: ["VALENTINA", "OMAR"], places, leads, visuals }), { "room nine": "VALENTINA" });
  assert.deepEqual(soloPlaces({ pair: ["VALENTINA", "OMAR"], places, leads, visuals: visuals.map((v, k) => (k === 4 ? "VALENTINA lifts the pillow while OMAR watches from the door." : v)) }), {}, "the other is named there");
  // never the film's first place nor its last; never a film that is not two people; a writer who never does it changes nothing
  assert.deepEqual(soloPlaces({ pair: ["MEI", "RAJ"], places: ["a", "a", "b", "b"], leads: ["MEI", "MEI", "RAJ", "MEI"], solos: ["MEI", "MEI", "", ""] }), {});
  assert.deepEqual(soloPlaces({ pair: ["MEI", "RAJ"], places: ["a", "b", "b"], leads: ["MEI", "RAJ", "RAJ"], solos: ["", "RAJ", "RAJ"] }), { b: "RAJ" }, "(12-17: the LAST place may be one person's — the basement)");
  assert.deepEqual(soloPlaces({ pair: ["MEI"], places, leads, solos }), {});
  assert.deepEqual(soloPlaces({ pair: ["MEI", "RAJ"], places: ["a", "a", "b", "a"], leads: ["MEI", "RAJ", "MEI", "RAJ"] }), {});
});

test("a long film's plan marks the scene, and that scene's writer is told who is alone", () => {
  assert.equal(soloSceneOf("VALENTINA ALONE: she goes into room nine and finds the bed empty.", ["VALENTINA", "OMAR"]), "VALENTINA");
  assert.equal(soloSceneOf("Valentina alone — the bed is empty.", ["VALENTINA", "OMAR"]), "", "the plan's own capital word");
  assert.equal(soloSceneOf("The two argue at the desk.", ["VALENTINA", "OMAR"]), "");
  assert.equal(soloSceneOf("KEEPER ALONE: it waits.", ["VALENTINA", "OMAR"]), "", "only one of the two");
  const told = soloScene("VALENTINA", "OMAR");
  assert.ok(told.includes("\"solo\": \"VALENTINA\"") && told.includes("no VISUAL here names or shows OMAR") && told.includes("every line is VALENTINA's"));
});

test("the picture of a one-person place: one person, their own photo, the film's clothes, the moment's facts, nobody else", () => {
  const p = soloPlacePicture({ name: "VALENTINA", look: "a woman in her late twenties, dark hair tied back, in pale blue scrubs and a navy cardigan", setting: "room nine, a dim hospital room, in the middle of the night", moment: "VALENTINA steps in alone and stops: the bed is empty, the sheets flat", faceRef: true, clothes: { refNo: 2, side: "left" }, genreLook: "cold fluorescent night", comp: "wide cinematic landscape composition", face: heldFace("VALENTINA", feelingOf({ feel: "uneasy, hiding it" })) });
  for (const must of ["VALENTINA ALONE in room nine", "ONE person in the picture", "Reference image 1 is VALENTINA's own photo", "Reference image 2 is a frame of this same film: VALENTINA is the one on its left side", "NOT the other person", "what it says is empty is empty", "NOBODY ELSE is in the frame", "on their feet, upright", "uneasy, hiding it", "no on-screen text"]) assert.ok(p.includes(must), must);
  assert.ok(!p.includes("OMAR"), "the other one is not named: a picture told of somebody draws them");
  const withThing = soloPlacePicture({ name: "VALENTINA", setting: "room nine", moment: "the old patient sits up in her bed, staring at the corner", faceRef: true, thing: { refNo: 2, name: "the old patient", look: "a thin woman of eighty in a hospital gown" }, stands: true });
  assert.ok(withThing.includes("THE ONE THEY FEAR: reference image 2 is the old patient and ONLY the old patient") && withThing.includes("Nobody else is in the frame"));
  assert.ok(!soloPlacePicture({ name: "MEI", setting: "a cellar", moment: "MEI sits on the bottom step", stands: false }).includes("on their feet"));
});

test("a scene's solo and feel are held to what is filmed", () => {
  const out = tidyReview([{ visual: "a", solo: "valentina", feel: ' "afraid," hiding it. ' }, { visual: "b", solo: "KEEPER" }, { visual: "c" }], ["VALENTINA", "OMAR"]);
  assert.deepEqual(out, [{ visual: "a", solo: "VALENTINA", feel: "afraid, hiding it" }, { visual: "b" }, { visual: "c" }]);
});

/* ───────── 5 · what is read ───────── */

test("a clock that reads a time is drawn as a red-digit one — the same object when it comes back changed", () => {
  const d = digitalRead("the wall clock above the ward desk", "2:28");
  assert.ok(d && d.thing.startsWith("a DIGITAL clock with large red LED digits above the ward desk") && d.thing.includes("never a clock face with hands"));
  assert.equal(d?.says, "Its red digits read exactly 2:28 — only those digits and a colon, nothing else written.");
  assert.equal(digitalRead("the wall clock above the ward desk", "2:30")?.thing, d?.thing, "2:28 then 2:30: the same thing words");
  assert.equal(digitalRead("the red digital clock on the ward wall", "2:30"), null, "already a display: as written");
  assert.equal(digitalRead("her phone's lock screen", "2:30"), null);
  assert.equal(digitalRead("the wall clock", ""), null, "nothing is read: a clock is a clock");
  assert.equal(digitalRead("a folded note", "9"), null);
  const pic = insertPicture({ thing: "the wall clock above the ward desk", where: "a hospital ward at night", reads: "2:28", digital: true });
  assert.ok(pic.includes("Its red digits read exactly 2:28 — only those digits and a colon") && pic.includes("The insert: a DIGITAL clock with large red LED digits"));
  assert.ok(insertPicture({ thing: "the wall clock above the ward desk", reads: "2:28" }).includes("The insert: the wall clock above the ward desk"), "unasked, the thing as written");
  assert.ok(READ_ON_DIGITAL.includes("Never a clock with hands") && READ_ON_DIGITAL.includes("the SAME object"));
});

test("an old or a grand clock is drawn as written; the writer is told 'digital' in a horror film only (THE OVERFIT AUDIT, 2026-12-06 — §3.5, the owner: 'millions of films … all realms')", () => {
  for (const t of ["the grandfather clock in the hall", "the pendulum clock on the wall", "the church tower clock", "a cuckoo clock above the stove", "the mantel clock", "an antique clock on the shelf", "the brass clock on the desk", "his pocket watch", "the carriage clock", "the heirloom clock"]) {
    assert.equal(digitalRead(t, "6:15"), null, t);
  }
  // any other clock that reads a time: the red digits, as before
  assert.ok(digitalRead("the wall clock above the ward desk", "2:28")?.thing.startsWith("a DIGITAL clock with large red LED digits"));
  // READ_ON_DIGITAL: a horror film with the beats only
  assert.ok(reviewBrief({ beats: true, horror: true }).includes(READ_ON_DIGITAL));
  assert.ok(!reviewBrief({ beats: true }).includes(READ_ON_DIGITAL), "a comedy, a romance, a period drama are not told it");
  assert.ok(!reviewBrief({ beats: true, horror: false, names: true }).includes(READ_ON_DIGITAL));
});

/* ───────── 6 · the length is the story's size ───────── */

test("the writer is told the film's length and what a story of that size is — at four shots, eight, and more", () => {
  const four = storySize(4);
  assert.ok(four.startsWith("THE LENGTH IS THE STORY'S SIZE — this film runs about 23 seconds: 4 shots, and not one more."));
  for (const must of ["BEGINS, TURNS and LANDS ITS ENDING", "the punch line, the scare", "ONE situation, ONE turn and ONE landing", "Nothing is set up that is not paid off", "never the first act of a longer story"]) assert.ok(four.includes(must), must);
  const seven = storySize(7);
  assert.ok(seven.includes("about 41 seconds: 7 shots") && seven.includes("ONE story in three steps") && !seven.includes("ONE situation, ONE turn"));
  const long = storySize(13, { long: true });
  assert.ok(long.includes("13 shots") && long.includes("more BEATS, not more talk") && long.includes("The PLAN carries this"));
  assert.ok(!storySize(13).includes("The PLAN carries this"));
  assert.ok(storySize(1).includes("1 shot,"));
});

/* ───────── the brief ───────── */

test("what the review adds to a brief, and where: before its last asks; nothing for a film that gets none", () => {
  const brief = "Write a film.\nRULES.\nAlso give musicMood (a short phrase for the backing track) and a short title.\nSAFETY.";
  const whole = reviewBrief({ size: storySize(6), beats: true, solo: true, horror: true, ownFigure: true, names: true });
  const order = [storySize(6), SOUND_OFF, SOLO_PLACE_RULE, FEEL_FIELD, READ_ON_DIGITAL, NAMES_SPOKEN, OWN_FIGURE, FIGURE_FAR_AND_DARK].map((s) => whole.indexOf(s));
  assert.ok(order.every((at, k) => at >= 0 && (k === 0 || at > order[k - 1])), order.join(","));
  const put = withReview(brief, whole);
  assert.ok(put.startsWith("Write a film.\nRULES.\nTHE LENGTH IS THE STORY'S SIZE") && put.endsWith("Also give musicMood (a short phrase for the backing track) and a short title.\nSAFETY."));
  assert.equal(withReview(brief, ""), brief);
  // a kids' film: its size and the names, nothing else
  const kids = reviewBrief({ size: storySize(4), names: true });
  assert.ok(kids.includes("THE LENGTH") && kids.includes(NAMES_SPOKEN) && !kids.includes(SOUND_OFF) && !kids.includes(FEEL_FIELD) && !kids.includes(OWN_FIGURE));
  // a monster was picked: the figure is not the idea's to name; three people: nobody goes alone
  const picked = reviewBrief({ size: storySize(6), beats: true, solo: false, horror: true, ownFigure: false, names: true });
  assert.ok(!picked.includes(OWN_FIGURE) && !picked.includes(SOLO_PLACE_RULE) && picked.includes(FIGURE_FAR_AND_DARK));
  // one scene of a long film
  const part = reviewBrief({ beats: true, part: true, horror: true, ends: false, names: true, also: [soloScene("VALENTINA", "OMAR")] });
  assert.ok(part.includes(SOUND_OFF_PART) && !part.includes("FIRST THIRD") && part.includes("THIS SCENE IS VALENTINA ALONE") && !part.includes(FIGURE_FAR_AND_DARK) && !part.includes("THE LENGTH"));
  assert.equal(reviewBrief({}), "");
});

/* ───────── how the engine and the writer use them (read off the source) ───────── */

test("the writer: the review rides ACTED_GRAMMAR, the schema has its fields, the treatment says whose figure it is", () => {
  const eng = read("app/lib/film-engine.server.ts");
  assert.ok(eng.includes("if (!acted || !grammarOn()) return \"\";"), "ACTED_GRAMMAR=off: nothing is added");
  assert.ok(eng.includes("const promptFor = (scenes: number, camPlan: ReturnType<typeof planShots>, part: PartOf | \"plan\" | null): string => withReview(promptPaired(scenes, camPlan, part), reviewFor(part));"));
  // (…the idea's own animal said as "never a cast entry" only when the idea does not FEAR it — OWN_FIGURE makes a feared one the
  //  figure, with an entry: the repair pass, 2026-12-01)
  // (…the names said whole, THE CLOCK and UNSEEN_VOICE — the sixth review, tests/acted-writer-words.test.ts; and round 5's truthSaid)
  assert.ok(eng.includes("return reviewBrief({ size: storySize(filmShots), beats: grammar.beats, solo: twoOnly, horror: horrorFilm, ownFigure, names: true, nameForms, shots: filmShots, also: [horrorFilm && ownFigure && ideaAnimalFeared(topic) ? \"\" : animal, clock(null), unseenVoice, ...truthSaid(null)] });"));
  assert.ok(eng.includes("size: storySize(filmShots, { long: true })") && eng.includes("grammar.beats && twoOnly ? SOLO_PLAN : \"\"") && eng.includes("ownFigure ? FIGURE_PLAN : \"\""));
  assert.ok(eng.includes("const ownFigure = grammar.restraint && !actedThreat;"), "only when nobody picked a monster");
  assert.ok(eng.includes("feel: { type: \"string\" }, solo: { type: \"string\" }") && eng.includes("figure: { type: \"string\" },"));
  assert.ok(eng.includes("...(acted && grammar.beats ? { feel: s.feel, solo: s.solo } : {}),") && eng.includes("list = tidyReview(list, ["));
  assert.ok(eng.includes("...(figureSaid ? { figure: figureSaid } : {}),"));
});

test("the engine: one voice a person, the listener alive, the feeling in the seed pictures, the story's own figure, the solo place, the digital read", () => {
  const eng = read("app/lib/film-dialogue.server.ts");
  // 11 — built once, said in every shot, logged
  assert.ok(eng.includes("const filmVoices = new Map<string, string>();") && eng.includes("if (grammar.on && !sing) {") && eng.includes("if (filmVoices.has(key)) return filmVoices.get(key)!;"));
  assert.ok(eng.includes("console.log(`[testmovie] voices — "));
  // 10 — after the staging's rules; never a single, a solo place, a reveal or a sighting
  assert.ok(eng.includes("if (grammar.on && !cartoon && !sing && !silent && !single && !soloName && !revealed && !sighted && !lastReveal && isTwoHander) {"));
  assert.ok(eng.indexOf("playRules = aliveRules(playRules,") > eng.indexOf("playRules = stagedRules(rules,"));
  // 2 — the single, the over-the-shoulder and the clip carry the shot's feeling; a photographed single has a film's look
  // (RAISED ON PURPOSE — the owner, 2026-12-06: 'There can be grins in horror movies homie' / 'millions of films … all realms' —
  //  overfit audit §4.2; it was `const shotFeeling = feelingOf({ feel: scene.feel, tone: scene.tone });` — outside horror an
  //  allowed smile is now a real one (`joke`), and a loud line is never capped as fear (`loud`))
  assert.ok(eng.includes("const shotFeeling = ((f) => ({ ...(tmpl.key === \"horror\" || !f.smile ? f : { ...f, joke: true }), loud: saidLoud(scene.tone, line) }))(feelingOf({ feel: scene.feel, tone: scene.tone }));"));
  // (round 13 — ACTED_HORROR_FACE: the stills of a horror film's joking line are capped at a closed-mouth half-smile — stillFeeling)
  assert.ok(eng.includes("const stillFeeling = horrorLightHere ? horrorStill(shotFeeling) : shotFeeling;"));
  assert.ok(eng.includes("const filmSoloPicture: typeof filmSoloPictureOf = (o) => `${filmSoloPictureOf(o)}${grammar.beats ? ` ${heldFace(o.name, stillFeeling)}` : \"\"}${wearNote(o.name)}`;") && eng.includes("grammar.beats ? heldFace(speaker, stillFeeling) : \"\""));
  assert.ok(eng.includes("const faceNote: typeof faceNoteOf = (o) => {") && eng.includes("${heldClip(o.speaker, shotFeeling, { noSmileSaid: ") && eng.includes("look: `${FILM_SOLO_LOOK}"));
  assert.ok(eng.includes("const shotPlanOf: typeof shotPlanOfIn = (s) => (soloName || afterRun ? \"two\" : soloMarkedPlan(shotPlanOfIn(s), soloMarked));"), "no cut-in in a one-person place");
  assert.ok(eng.includes("console.log(`[testmovie] shot ${i + 1}: the feeling — "));
  // 3 — the story's own figure stands in front of the old ways of finding one; "none" asks for no reveal picture; far and dark
  assert.ok(eng.includes("const storyThreat: typeof storyThreatOf = (o) => (noThing ? null : storysOwn || storyThreatOf(o));"));
  assert.ok(eng.includes("const threatPortrait: typeof threatPortraitOf = (entry, hint) => (storysOwn && !storysOwn.creature ? figurePortrait(entry, hint) : threatPortraitOf(entry, hint));"));
  assert.ok(eng.includes("const figureSaid = grammar.restraint && !plain ? String(treatment.figure || \"\")"), "an old treatment says nothing, and is read as it was");
  // (round 12's repair: the wrapper also hands on `awayPosed` — a sighting there drew it lying or sitting; unset: the same object)
  // (RAISED ON PURPOSE — the owner, 2026-12-06: "millions of films … all realms" — overfit audit §4.5; it was
  //  `grammar.restraint && !o.plain ?` — a reveal its words put close, or a picked monster, is not made far: `revealNear`)
  assert.ok(eng.includes("const revealPicture: typeof revealPictureOf = (o) => (unseenEnding ? \"\" : revealPictureOf({ ...(grammar.restraint && !o.plain && !revealNear ? { ...o, far: true } : o), ...(revealAwayPosed && o.away ? { awayPosed: revealAwayPosed } : {}) }));"));
  assert.ok(!eng.includes("farReveal("), "one build of the far reveal");
  assert.ok(eng.includes("console.log(`[testmovie] whose figure — "));
  // 4 — the solo place: only a photographed two-hander with beats; its picture stands in for the place's; nobody else is told of
  // (worked out a little earlier since the fourth film's review, beside the solo STRETCH — the same call, the same films)
  assert.ok(eng.includes("const soloWhole: Record<string, string> = beatsOn && isTwoHander && !pairMode && !drawn && !cartoon" + "\n") || eng.includes("const soloWhole: Record<string, string> = beatsOn && isTwoHander && !pairMode && !drawn && !cartoon\r\n") && eng.includes("const soloBy: Record<string, string> = soloWhole;"));
  assert.ok(eng.includes("if (soloBy[locKey]) {") && eng.includes("delete soloBy[locKey];") && eng.includes("await ckpt({ ckSoloMasters: JSON.stringify(soloMasters) });"));
  assert.ok(eng.includes("const soloSpoken = !!soloName && !silent && !!speaker && !single;") && eng.includes("if (soloSpoken) single = false;\n    const twoBefore = twoFrame;\n    if (single || overShoulder) prevFrameUrl = twoFrame || master?.url || prevFrameUrl; else twoFrame = prevFrameUrl;"));
  // (the frame before it is kept for a sighting that lost one of the two — round 6, tests/acted-round6-picture.test.ts)
  assert.ok(eng.includes("faceNoteOf(soloName && !(\"tone\" in o) ? { ...o, speaker: soloName, other: \"\" } : o)"), "a wordless shot there names only the one who is there");
  assert.ok(eng.includes("const otherName = soloName ? \"\" : ") && eng.includes("const otherOf = soloName ? \"\" : "));
  assert.ok(eng.includes("console.log(`[testmovie] a SOLO place — "));
  // 5 — the digital read
  // (RAISED ON PURPOSE — the owner, 2026-12-06: 'millions of films … all realms' — overfit audit §3.5; it was
  //  `const digital = digitalRead(thing, scene.reads);` — a Fantasy film, set before electricity, had its clocks drawn as red LEDs)
  assert.ok(eng.includes("const digital = tmpl.ownWorld ? null : digitalRead(thing, scene.reads);") && eng.includes("console.log(`[testmovie] shot ${i + 1}: a DIGITAL read — "));
  // (RAISED ON PURPOSE — the owner, 2026-12-06: 'millions of films … all realms' — overfit audit §4.5, its review; it was
  //  `…, digital: !tmpl.ownWorld })` — a Fantasy or Sci-Fi insert whose words name a glow was told "nothing glows")
  assert.ok(eng.includes("holder: hand && named.length ? who : \"\", digital: !tmpl.ownWorld, glow: glowAllowed(tmpl.key, thing, scene.visual) })"), "an own-world genre's insert is drawn as its words say");
  // a one-person line is one voice in a one-person frame
  assert.ok(soloTalk({ speaker: "VALENTINA", line: "Just a quick check.", deliver: "Deliver it softly." }).startsWith("ONLY ONE person is in this shot — VALENTINA"));
});
