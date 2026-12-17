/* THE FILM'S GRAMMAR (acted-grammar.ts, 2026-12-01) — what an acted film can be cut from beyond two people talking:
 * inserts, silent close-ups, the long hold, the move, the button, a horror film's restraint, two people to a place.
 * The owner sent a two-minute horror short made on another tool: "easily the best AI movie I have ever seen. We need to
 * top this". Everything here is pure; how the engine and the writer use it is read off their source at the end. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  BEAT_SECONDS, BEAT_SHOT_SECONDS, BUTTON_BLACK_SECONDS, BUTTON_GENRES, BUTTON_RULE, FELT_BEFORE_SEEN, GRAMMAR_BEATS, GRAMMAR_BEATS_SHORT_HORROR, HORROR_RHYTHM, HORROR_RHYTHM_SHOTS, BUTTON_ENDS, SEED_PLAN, MAX_FILM_PEOPLE, TRUE_TO_THE_IDEA, LINE_SHORT_HORROR, shotPlanOf,
  beatOf, beatSeconds, beatWho, buttonArgs, buttonOf, capCast, grammarBrief, grammarFor, grammarOn, horrorLines, insertHasHand, insertPicture, insertRules,
  insertSafe, movePicture, moveRules, moveRuns, nobodySeen, nobodySeenAsk, pairsByPlace, pairsPart, pairsPlan, reactPicture, reactRules, readsOf, thingKey, tidyBeats, twoPerPlace,
  REACT_ONLY_THAT, SILENT_BY_BEATS,
} from "../app/lib/acted-grammar.ts";
import { CAMERA_IS_DEALT, LINE_IN_EVERY_SHOT, LINE_IN_EVERY_SHOT_BUT_THE_LAST, NOBODY_SPEAKS, ONE_TAKE, SOME_SHOTS_SILENT, TWO_ALWAYS, clipSilent } from "../app/lib/acted-staging.ts";
import { KLING_PROMPT_MAX, clipRules, fitClipPrompt } from "../app/lib/clip-prompt.ts";
import { SHOT_SECONDS } from "../app/lib/film-length.ts";

const read = (p: string) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const HORROR = { key: "horror", dialogue: true };
const QUOTES = /["“”«»„‟‹›‘‚‛`´]/;

/* ───────── the switch, and who gets what ───────── */

test("ONE switch: ACTED_GRAMMAR=off turns every piece off; unset, it is on", () => {
  assert.equal(grammarOn({}), true);
  assert.equal(grammarOn({ ACTED_GRAMMAR: "off" }), false);
  assert.equal(grammarOn({ ACTED_GRAMMAR: " OFF " }), false);
  assert.deepEqual(grammarFor(HORROR, { ACTED_GRAMMAR: "off" }), { on: false, beats: false, button: false, restraint: false, pairs: false });
  assert.deepEqual(grammarFor(HORROR, {}), { on: true, beats: true, button: true, restraint: true, pairs: true });
  // beats are filmed only in a staged film: with ACTED_STAGING=off the writer is not asked for them either
  assert.deepEqual(grammarFor(HORROR, { ACTED_STAGING: "off" }), { on: true, beats: false, button: true, restraint: true, pairs: true });
});

test("a kids' format gets none of it; a comedy gets no button; a drawn film gets no beats; a told story none", () => {
  const off = { on: false, beats: false, button: false, restraint: false, pairs: false };
  assert.deepEqual(grammarFor({ key: "kidstv", dialogue: true, childSafe: true, cartoon: true }, {}), off);
  assert.deepEqual(grammarFor({ key: "kidsmusicvideo", dialogue: true, childSafe: true, sing: true }, {}), off);
  assert.deepEqual(grammarFor({ key: "horror", dialogue: false }, {}), off, "not an acted film");
  assert.deepEqual(grammarFor(null, {}), off);
  const comedy = grammarFor({ key: "comedy", dialogue: true }, {});
  assert.equal(comedy.button, false, "never a comedy");
  assert.equal(comedy.restraint, false);
  assert.equal(comedy.beats, true);
  assert.deepEqual(BUTTON_GENRES, ["horror", "thriller"]);
  assert.equal(grammarFor({ key: "thriller", dialogue: true }, {}).button, true);
  assert.equal(grammarFor({ key: "romance", dialogue: true }, {}).button, false);
  const anime = grammarFor({ key: "anime", dialogue: true, drawn: true }, {});
  assert.equal(anime.beats, false, "none of this was drawn in an anime's style");
  assert.equal(anime.pairs, true);
});

/* ───────── the beats ───────── */

test("only a scene NOBODY SPEAKS IN is a beat — and an old scene, with none of the fields, is none", () => {
  assert.equal(beatOf({ visual: "OMAR pours the tea.", caption: "OMAR: Sit down, Mei, you look like you have seen something." }), null, "a script written before today");
  assert.equal(beatOf({ visual: "x", caption: "" }), null, "an ordinary wordless shot");
  assert.equal(beatOf({ visual: "The clock on the wall.", caption: "", beat: "insert", thing: "the red digital clock on the ward wall" }), "insert");
  assert.equal(beatOf({ visual: "The clock.", caption: "MEI: It is half past two.", beat: "insert", thing: "the clock" }), null, "a line makes it a spoken shot");
  assert.equal(beatOf({ visual: "The clock.", caption: "", beat: "insert" }), null, "an insert needs its thing");
  assert.equal(beatOf({ visual: "MEI's eyes widen.", caption: "MEI:", beat: "react", who: ["MEI"] }), "react", "an emptied line still names nobody speaking");
  assert.equal(beatOf({ visual: "x", caption: "", beat: "HOLD" }), "hold");
  assert.equal(beatOf({ visual: "x", caption: "", beat: "move" }), "move");
  assert.equal(beatOf({ visual: "x", caption: "", beat: "montage" }), null);
  assert.equal(beatOf(null), null);
});

test("NEVER GORY: an insert of blood, a wound or a body is not filmed; a weapon lying there is", () => {
  assert.equal(insertSafe("a kitchen knife lying on the counter"), true);
  assert.equal(insertSafe("the empty pillow"), true);
  for (const bad of ["a bloody knife", "the wound in his side", "her severed hand", "the corpse on the bed", "a knife stabbed into the door", "blood on the sheets"]) assert.equal(insertSafe(bad), false, bad);
  assert.equal(beatOf({ visual: "The knife.", caption: "", beat: "insert", thing: "a bloodstained knife" }), null);
  assert.equal(beatOf({ visual: "Blood drips from the knife.", caption: "", beat: "insert", thing: "the knife" }), null, "its VISUAL is held to it too");
});

test("what an insert READS is a few plain characters, never a quotation", () => {
  assert.equal(readsOf("2:30"), "2:30");
  assert.equal(readsOf('"2:31"'), "2:31");
  assert.equal(readsOf("ROOM 4"), "", "words are not proven by a draw: only a time or a short number is shown");
  assert.equal(readsOf("14"), "14");
  assert.equal(readsOf("she was never a nurse here"), "", "a sentence is not shown");
  assert.equal(readsOf(""), "");
  assert.equal(readsOf(230), "");
  // a clock time written with am/pm is still the time (it used to be thrown away whole, and the clock read nothing)
  assert.equal(readsOf("2:30 AM"), "2:30");
  assert.equal(readsOf("2:31am"), "2:31");
  assert.equal(readsOf("11:05 p.m."), "11:05");
  assert.equal(readsOf("PM"), "");
  assert.equal(tidyBeats([{ visual: "OMAR and MEI.", caption: "OMAR: Sit." }, { visual: "The clock.", caption: "", beat: "insert", thing: "the wall clock", reads: "2:30 AM" }, { visual: "x", caption: "" }], { beats: true, button: false }).scenes[1].reads, "2:30");
});

test("THE FILM IS NEVER LONGER THAN ITS SLIDER SAID: all the beats together fit in that many ordinary shots", () => {
  assert.equal(BEAT_SHOT_SECONDS, SHOT_SECONDS.acted, "the Length card's own number for an acted shot");
  for (const k of Object.keys(BEAT_SECONDS) as Array<keyof typeof BEAT_SECONDS>) assert.ok(BEAT_SECONDS[k].min <= BEAT_SHOT_SECONDS && BEAT_SECONDS[k].min >= 3 && BEAT_SECONDS[k].max <= 12, `${k}: its least length is under a shot's, and the engine makes 3 to 15`);
  const line = { visual: "x", caption: "OMAR: This is a line of ordinary length said by one of the two people here." };
  const insert = (thing: string) => ({ visual: "x", caption: "", beat: "insert", thing });
  // one hold and nothing to pay for it: five seconds, whatever it asked
  assert.deepEqual(beatSeconds([{ visual: "x", caption: "", beat: "hold", secs: 12 }, line]), [5, 0]);
  // an insert buys the hold three more
  assert.deepEqual(beatSeconds([{ visual: "x", caption: "", beat: "hold", secs: 12 }, line, insert("the clock")]), [8, 0, 3]);
  // three inserts and a close-up: the hold gets its twelve
  const film = [{ visual: "x", caption: "", beat: "hold", secs: 12 }, line, insert("the clock"), { visual: "x", caption: "", beat: "react", who: ["MEI"] }, line, insert("the pillow"), insert("the note in her hand"), line];
  const secs = beatSeconds(film);
  assert.deepEqual(secs, [12, 0, 3, 5, 0, 3, 3, 0]);
  const beats = film.filter((s) => beatOf(s)).length;
  assert.ok(secs.reduce((a, b) => a + b, 0) <= beats * BEAT_SHOT_SECONDS);
  // asked for more than its kind may have, or less: held to the kind's limits
  assert.deepEqual(beatSeconds([insert("a"), insert("b"), { visual: "x", caption: "", beat: "move", secs: 30 }, { visual: "x", caption: "", beat: "react", secs: 1 }]), [3, 3, 8, 4]);
  // every combination a writer could send fits
  for (const kinds of [["hold", "hold", "hold"], ["move", "hold", "react", "react"], ["hold"], ["react", "react"]]) {
    const s = kinds.map((b) => ({ visual: "x", caption: "", beat: b, secs: 99 }));
    assert.ok(beatSeconds(s).reduce((a, b) => a + b, 0) <= Math.floor(s.length * BEAT_SHOT_SECONDS), kinds.join("+"));
  }
  assert.deepEqual(beatSeconds([line, line]), [0, 0], "a film with no beat is not touched");
});

test("the writer's beats are held to what is filmed", () => {
  const names = ["OMAR", "MEI"];
  const script = [
    { visual: "The ward at night.", caption: "", beat: "hold", secs: 40 },
    { visual: "MEI turns.", caption: "MEI: Did you hear the bed move just now, or was that only me?", beat: "react", who: ["MEI"] },
    { visual: "The red clock.", caption: "", beat: "insert", thing: 'the "red" digital clock on the wall', reads: "2:30", button: "blackout" },
    { visual: "OMAR's face.", caption: "", beat: "react", who: ["omar", "Somebody Else", "MEI"] },
    { visual: "MEI runs down the corridor.", caption: "", beat: "move", who: ["MEI"] },
    { visual: "OMAR walks off.", caption: "", beat: "move", who: ["OMAR"] },
    { visual: "A bloody sheet.", caption: "", beat: "insert", thing: "a bloody sheet" },
    { visual: "They freeze.", caption: "", beat: "hold", button: "blackout" },
  ];
  const { scenes, notes } = tidyBeats(script, { beats: true, button: true, names });
  assert.deepEqual(scenes[0], { visual: "The ward at night.", caption: "", beat: "hold", secs: 12 }, "a hold may open the film, held to twelve seconds");
  assert.equal(scenes[1].beat, undefined, "a beat with a line is a spoken shot");
  assert.ok(!("who" in scenes[1]));
  assert.deepEqual(scenes[2], { visual: "The red clock.", caption: "", beat: "insert", thing: "the red digital clock on the wall", reads: "2:30" }, "no quotation marks, and no button but on the last shot");
  assert.deepEqual(scenes[3].who, ["OMAR", "MEI"], "who is held to the film's own names");
  assert.equal(scenes[4].beat, "move");
  assert.equal(scenes[5].beat, "hold", "one move a film");
  assert.equal(scenes[6].beat, undefined, "never gory");
  assert.equal(scenes[7].beat, undefined, "the last shot is the film's ending, never a beat");
  assert.equal(scenes[7].button, "blackout");
  assert.ok(notes.length >= 4, notes.join(" | "));
  // an insert cannot open a film
  assert.equal(tidyBeats([{ visual: "x", caption: "", beat: "insert", thing: "a door handle" }, script[1]], { beats: true, button: false, names }).scenes[0].beat, undefined);
  // a format with no beats (a kids' cartoon, a drawn film) loses every field — and a comedy its button
  const none = tidyBeats(script, { beats: false, button: false, names }).scenes;
  for (const s of none) for (const k of ["beat", "who", "secs", "thing", "reads", "button"]) assert.ok(!(k in s), `${k} is gone`);
  assert.equal(none[1].caption, script[1].caption, "nothing else is touched");
  // a script written before today comes through as it was
  const old = [{ visual: "a", caption: "OMAR: one", where: "the ward", tone: "low" }, { visual: "b", caption: "" }];
  assert.deepEqual(tidyBeats(old, { beats: true, button: true, names }), { scenes: old, notes: [] });
});

test("THE WRITER SCHEDULES THE SEED: a spoken shot may say two, single or over — and an old scene says nothing", () => {
  const line = "MEI: She was in that bed an hour ago, Omar, I changed her drip myself.";
  assert.equal(shotPlanOf({ visual: "x", caption: line, beat: "single" }), "single");
  assert.equal(shotPlanOf({ visual: "x", caption: line, beat: "OVER" }), "over");
  assert.equal(shotPlanOf({ visual: "x", caption: line, beat: "two" }), "two");
  assert.equal(shotPlanOf({ visual: "x", caption: line }), null, "no plan: the engine deals the cut, as it always did");
  assert.equal(shotPlanOf({ visual: "x", caption: "", beat: "single" }), null, "a shot nobody speaks in is not a spoken shot");
  assert.equal(shotPlanOf({ visual: "x", caption: line, beat: "insert", thing: "the clock" }), null);
  assert.equal(beatOf({ visual: "x", caption: line, beat: "single" }), null, "…and a planned single is no silent beat");
  const kept = tidyBeats([{ visual: "a", caption: line, beat: "two" }, { visual: "b", caption: line, beat: "single", who: ["MEI"], secs: 9 }, { visual: "c", caption: line, beat: "over" }], { beats: true, button: false, names: ["MEI", "OMAR"] });
  assert.deepEqual(kept.scenes.map((s) => s.beat), ["two", "single", "over"]);
  assert.deepEqual(kept.scenes[1], { visual: "b", caption: line, beat: "single" }, "a spoken shot's length is its line's: nothing else rides along");
  assert.deepEqual(kept.notes, []);
  assert.equal(tidyBeats([{ visual: "a", caption: line, beat: "single" }], { beats: false, button: false }).scenes[0].beat, undefined, "a format with no beats plans nothing");
  for (const k of ['"two"', '"single"', '"over"']) assert.ok(SEED_PLAN.includes(k), k);
  assert.ok(SEED_PLAN.includes("The FIRST shot in a place is \"two\" (or a hold)") && SEED_PLAN.includes("Never three singles in a row"));
});

test("the reference's rhythm is the horror writer's instruction", () => {
  assert.ok(HORROR_RHYTHM.includes("It OPENS on a \"hold\""));
  assert.ok(HORROR_RHYTHM.includes("About ONE SHOT IN THREE has no line"));
  assert.ok(HORROR_RHYTHM.includes("A film of EIGHT shots or more has at least TWO inserts, and one of them is a MOTIF that comes back CHANGED"));
  assert.ok(HORROR_RHYTHM.includes("that going is ONE \"move\" shot"));
  assert.ok(HORROR_RHYTHM.includes("the film MAY come back to a place it has left when the story does"));
  assert.ok(BUTTON_ENDS.includes("this film ENDS the way a horror short does") && BUTTON_ENDS.includes('"button": "blackout"'));
});

/* ───────── the insert ───────── */

test("an insert is drawn from its place's own picture, with nobody in it — and a thing named twice is the same thing", () => {
  const first = insertPicture({ thing: "the red digital clock on the ward wall", where: "a dark hospital ward at night", visual: "The red clock on the wall glows.", reads: "2:30" });
  // (the picture's words are the ones a test draw proved on a real frame, 2026-12-01 — acted-grammar.ts → insertPicture)
  assert.ok(first.includes("Reference image 1 is a frame of a film: it shows the film's place. Make ANOTHER SHOT OF THE SAME FILM in the SAME PLACE, the same light, the same colour grade"));
  assert.ok(first.includes("a tight INSERT close-up with NOBODY in it: no person, no face, no hand, no silhouette."));
  assert.ok(first.endsWith("The insert: the red digital clock on the ward wall, in a dark hospital ward at night."));
  assert.ok(first.includes("It reads exactly 2:30 — only those characters, nothing else written."));
  assert.ok(!first.includes("Reference image 2"), "its first picture has nothing to be matched to");
  const again = insertPicture({ thing: "the red digital clock on the ward wall", where: "a dark hospital ward at night", reads: "2:31", motif: true });
  assert.ok(again.includes("Reference image 2 is this SAME thing as the film already showed it: the identical object"));
  assert.ok(again.includes("only what it reads has changed") && again.includes("It reads exactly 2:31"));
  const plain = insertPicture({ thing: "the empty pillow", where: "the ward" });
  assert.ok(plain.includes("Nothing in the picture can be read"), "an insert that reads nothing shows no writing at all");
  assert.equal(thingKey("The red digital clock on the ward wall."), thingKey("the red  digital clock on the ward wall"), "the same words are the same thing");
  assert.notEqual(thingKey("the empty pillow"), thingKey("the clock"));
});

test("a thing in a hand has that one hand in the frame, and no more of anybody", () => {
  assert.equal(insertHasHand("a crumpled handwritten note in her hand"), true);
  assert.equal(insertHasHand("the note", "MEI's fingers close on the note."), true);
  assert.equal(insertHasHand("the empty pillow", "The pillow, still dented."), false);
  const p = insertPicture({ thing: "a crumpled note in her hand", where: "the corridor", hand: true, holder: "MEI" });
  assert.ok(p.includes("no more of anybody than the ONE hand and wrist that holds the thing (MEI's — only the hand and wrist, the same skin and sleeve as in reference image 1)"));
  assert.ok(!p.includes("no hand,"));
  assert.ok(nobodySeenAsk(true).includes("A single hand or forearm holding something does NOT count"));
  assert.ok(!nobodySeenAsk(false).includes("does NOT count"));
  assert.equal(nobodySeen("NO"), true);
  assert.equal(nobodySeen("Yes."), false);
  assert.equal(nobodySeen(""), true, "a look that cannot be made never costs a shot");
});

const RULES = clipRules({ cartoon: false, sing: false, horror: true });
const promptOf = (r: typeof RULES) => fitClipPrompt({ voice: NOBODY_SPEAKS, voiceDesc: "", ...r });

test("an insert's clip: nobody speaks, nobody comes in, the camera is locked, and what is written does not change", () => {
  const r = insertRules(RULES, { thing: 'the "red" digital clock on the ward wall', reads: "2:30" });
  const { prompt, gaveUp } = promptOf(r);
  assert.equal(gaveUp, "", "all of it fits");
  assert.ok(prompt.length <= KLING_PROMPT_MAX, String(prompt.length));
  assert.ok(prompt.startsWith("NOBODY SPEAKS in this shot") && clipSilent(prompt), "read back as a wordless shot: kept whole, and 3 to 12 s");
  assert.ok(!QUOTES.test(prompt), "no quotation mark anywhere — this engine speaks any quoted text");
  assert.ok(!prompt.includes("2:30"), "what it reads is in the picture, never in the words");
  assert.ok(prompt.includes("This is a close shot of ONE thing: the red digital clock on the ward wall."));
  assert.ok(prompt.includes("NOBODY comes into the frame"));
  assert.ok(prompt.includes("stays EXACTLY as it is in the starting image from the first frame to the last: no character changes"));
  assert.ok(prompt.includes("The camera stays LOCKED and level"));
  assert.ok(prompt.includes("No voice at all. No music.") && !prompt.includes("spoken"), "ambient sound only");
  assert.ok(prompt.includes("NO subtitles, captions or titles are added"));
  const hand = promptOf(insertRules(RULES, { thing: "a note in her hand", hand: true })).prompt;
  assert.ok(hand.includes("The hand that holds it stays where it is"));
  assert.ok(hand.includes("NO on-screen text"), "an insert that reads nothing keeps the film's own no-text rule");
});

/* ───────── the silent close-up, the move ───────── */

test("a silent close-up is the LISTENER's unless the scene says who — and its clip is one face, mouth closed, a slow push-in", () => {
  assert.equal(beatWho({ who: ["mei"], pair: ["OMAR", "MEI"], lastSpeaker: "MEI" }), "MEI", "the scene's own who");
  assert.equal(beatWho({ who: [], pair: ["OMAR", "MEI"], lastSpeaker: "OMAR" }), "MEI", "whoever did not speak the line before it");
  assert.equal(beatWho({ who: ["RAJ"], pair: ["OMAR", "MEI"], lastSpeaker: "MEI" }), "OMAR", "somebody who is not one of this place's two is not it");
  assert.equal(beatWho({ pair: ["OMAR", "MEI"] }), "OMAR");
  // (its picture is an EXTREME close-up, in the words a test draw proved — their own portrait always rides along)
  const pic = reactPicture({ name: "MEI", side: "right", now: "MEI's eyes widen." });
  assert.ok(pic.includes("an EXTREME CLOSE-UP of MEI's face only — from the eyebrows to the mouth filling the frame"));
  assert.ok(pic.includes("MEI is the one on the right side of reference image 1") && pic.includes("Reference image 2 is MEI's own photo: the same face, exactly"));
  assert.ok(pic.includes("Nobody else is in the frame."));
  const { prompt, gaveUp } = promptOf(reactRules(RULES, { name: "MEI", feeling: 'MEI\'s eyes widen as the old woman says "she never left".' }));
  assert.equal(gaveUp, "");
  assert.ok(prompt.length <= KLING_PROMPT_MAX);
  assert.ok(clipSilent(prompt) && !QUOTES.test(prompt));
  assert.ok(prompt.includes("ONE person only: nobody else comes into the frame."));
  assert.ok(prompt.includes("MEI's mouth stays CLOSED the whole time — the lips pressed together from the first frame to the last, never parting: no words, no voice. What we watch: MEI's eyes widen as the old woman says she never left."));
  assert.ok(prompt.includes("The camera pushes in very slowly toward the eyes") && !prompt.includes("The camera stays LOCKED"));
  assert.ok(prompt.includes("No voice at all. No music.") && prompt.includes("The lips never part."));
  // (the overfit audit, 2026-12-06 — §4.2, the owner: "millions of films … all realms": the startle is a frightened close-up's;
  //  one whose feeling is not fear is told only what its words say crosses the face; unset: as before)
  const calm = reactRules(RULES, { name: "MEI", feeling: "MEI watches him pour her coffee, a slow fond look", afraid: false }).look;
  assert.ok(calm.includes(`What we watch: MEI watches him pour her coffee, a slow fond look. ${REACT_ONLY_THAT} Nothing else moves.`) && !/breath catches|eyes widen a little/.test(calm));
  assert.ok(reactRules(RULES, { name: "MEI", feeling: "MEI stares at the open door", afraid: true }).look.includes("The eyes widen a little; a swallow; the breath catches. Nothing else moves."));
  assert.equal(reactRules(RULES, { name: "MEI", feeling: "MEI stares" }).look, reactRules(RULES, { name: "MEI", feeling: "MEI stares", afraid: true }).look, "unset: as before");
});

test("a move starts from one figure seen from behind, going away from a camera that holds", () => {
  assert.equal(moveRuns("MEI runs down the corridor."), true);
  assert.equal(moveRuns("MEI walks out past the chair."), false);
  // (the words a test draw and a test take proved, 2026-12-01: she ran the corridor and the camera stayed put — a
  //  tracking camera is not promised)
  const pic = movePicture({ name: "MEI", where: "a long hospital corridor under green fluorescent light", side: "left", run: true, other: "OMAR" });
  assert.ok(pic.includes("MEI ALONE, seen from BEHIND at the near end of the way through a long hospital corridor under green fluorescent light, the whole figure in the frame from head to feet, mid-stride as they start to run away from the camera."));
  assert.ok(pic.includes("MEI is the one on the left side of reference image 1") && pic.includes("OMAR is NOT in this shot. NOBODY ELSE is in the frame"));
  const { prompt, gaveUp } = promptOf(moveRules(RULES, { name: "MEI", run: true, event: "MEI runs down the corridor toward the ward." }));
  assert.equal(gaveUp, "");
  assert.ok(prompt.length <= KLING_PROMPT_MAX && clipSilent(prompt) && !QUOTES.test(prompt));
  assert.ok(prompt.includes("MEI RUNS away from the camera, on through the place"));
  assert.ok(prompt.includes("The camera HOLDS where it is, steady and level, and MEI goes away from it") && !prompt.includes("The camera stays LOCKED"));
  assert.ok(prompt.includes("MEI does not speak."));
  assert.ok(promptOf(moveRules(RULES, { name: "OMAR" })).prompt.includes("OMAR walks away from the camera"));
});

/* ───────── the button ───────── */

test("the button is the treatment's call, and only a horror film's or a thriller's", () => {
  const scenes = [{ visual: "a", caption: "OMAR: one" }, { visual: "b", caption: "", button: "blackout" }];
  assert.equal(buttonOf({ scenes }, true), "blackout", "on the last scene");
  assert.equal(buttonOf({ button: "blackout", scenes: [scenes[0]] }, true), "blackout", "or on the treatment");
  assert.equal(buttonOf({ scenes }, false), null, "never where the format may not have one (a comedy, a kids' film, ACTED_GRAMMAR=off)");
  assert.equal(buttonOf({ scenes: [scenes[1], scenes[0]] }, true), null, "only the LAST scene's");
  assert.equal(buttonOf({ scenes: [scenes[0]] }, true), null, "a treatment that does not ask has none — every old treatment");
  assert.equal(buttonOf(null, true), null);
  assert.equal(buttonOf({ scenes }, grammarFor({ key: "comedy", dialogue: true }, {}).button), null);
  assert.equal(buttonOf({ scenes }, grammarFor({ key: "kidstv", dialogue: true, childSafe: true }, {}).button), null);
  assert.equal(buttonOf({ scenes }, grammarFor(HORROR, { ACTED_GRAMMAR: "off" }).button), null);
});

test("the blackout: the last 0.9 s goes black in two frames, the sound is cut with it, and the clip is no longer", () => {
  const args = buttonArgs({ input: "in.mp4", output: "out.mp4", seconds: 5, encode: ["-c:v", "libx264"] })!;
  assert.deepEqual(args, ["-y", "-i", "in.mp4", "-vf", "fade=t=out:st=4.100:d=0.067:color=black", "-af", "afade=t=out:st=4.100:d=0.040", "-c:v", "libx264", "out.mp4"]);
  assert.ok(!args.some((a) => /tpad|apad|concat/.test(a)), "nothing is added: the film is the length it was");
  assert.equal(BUTTON_BLACK_SECONDS, 0.9);
  assert.equal(buttonArgs({ input: "in.mp4", output: "out.mp4", seconds: 2, encode: [] }), null, "a clip too short to give up its end gets none");
  assert.equal(buttonArgs({ input: "", output: "out.mp4", seconds: 5, encode: [] }), null);
});

/* ───────── four people, two to a place ───────── */

test("a film of TWO people has the same two, in the same order, in every place", () => {
  const r = pairsByPlace({ leads: ["OMAR", "MEI", "MEI", "OMAR", null], places: ["ward", "ward", "corridor", "corridor", "corridor"], names: ["OMAR", "MEI"] });
  assert.deepEqual(r.pairs, { ward: ["OMAR", "MEI"], corridor: ["OMAR", "MEI"] });
  assert.deepEqual(r.extra, []);
  assert.deepEqual(r.unplaced, []);
});

test("FOUR people and a monster: each place has its own two, and nobody is silently dropped", () => {
  const names = ["OMAR", "MEI", "TUNDE", "VALENTINA"]; // (HOWL is the film's thing: never one of the people)
  const r = pairsByPlace({
    leads: ["OMAR", "MEI", "TUNDE", "VALENTINA", "TUNDE", "MEI", null],
    places: ["the ward", "the ward", "the station", "the station", "the station", "the ward", "the ward"],
    visuals: ["OMAR checks the chart.", "MEI turns.", "TUNDE sets the phone down.", "VALENTINA looks up.", "", "", "HOWL stands in the door."],
    names,
  });
  assert.deepEqual(r.order, ["the ward", "the station"]);
  assert.deepEqual(r.pairs["the ward"], ["OMAR", "MEI"]);
  assert.deepEqual(r.pairs["the station"], ["TUNDE", "VALENTINA"]);
  assert.deepEqual(r.extra, []);
  assert.deepEqual(r.unplaced, []);
  // a THIRD voice in a place is reported, by shot — never put in a mouth without a word
  const third = pairsByPlace({ leads: ["OMAR", "MEI", "TUNDE", "TUNDE", "VALENTINA"], places: ["ward", "ward", "ward", "station", "station"], names });
  assert.deepEqual(third.pairs.ward, ["OMAR", "MEI"]);
  assert.deepEqual(third.extra, [{ index: 2, name: "TUNDE", place: "ward" }]);
  // somebody chosen who is one of no place's two is NAMED
  const left = pairsByPlace({ leads: ["OMAR", "MEI", "TUNDE", "OMAR"], places: ["ward", "ward", "station", "station"], names });
  assert.deepEqual(left.pairs.station, ["OMAR", "TUNDE"]);
  assert.deepEqual(left.unplaced, ["VALENTINA"]);
  // a place where only ONE of them speaks: the other is whoever its VISUALs name
  const one = pairsByPlace({ leads: ["OMAR", "MEI", "TUNDE", "TUNDE"], places: ["ward", "ward", "station", "station"], visuals: ["", "", "TUNDE hands VALENTINA the keys.", ""], names });
  assert.deepEqual(one.pairs.station, ["TUNDE", "VALENTINA"]);
  // a place nobody speaks in keeps the two of the place before
  const quiet = pairsByPlace({ leads: ["OMAR", "MEI", "TUNDE", null], places: ["ward", "ward", "ward", "corridor"], names });
  assert.deepEqual(quiet.pairs.corridor, ["OMAR", "MEI"]);
  // a place with ONE speaker, who has been in no place's two: the other is the chosen person nobody has placed or heard
  // — never somebody from the place before (OMAR is in the ward), which left VALENTINA out of the film
  const lone = pairsByPlace({ leads: ["OMAR", "MEI", "TUNDE", null, "TUNDE"], places: ["ward", "ward", "corridor", "corridor", "corridor"], visuals: ["", "", "TUNDE waits by the lift.", "TUNDE looks back.", ""], names });
  assert.deepEqual(lone.pairs.ward, ["OMAR", "MEI"]);
  assert.deepEqual(lone.pairs.corridor, ["TUNDE", "VALENTINA"]);
  assert.deepEqual(lone.unplaced, []);
  // …but a lone speaker who HAS a partner from an earlier place keeps that partner (the same two walked on)
  const walked = pairsByPlace({ leads: ["OMAR", "MEI", "OMAR"], places: ["ward", "ward", "corridor"], names: ["OMAR", "MEI", "TUNDE"] });
  assert.deepEqual(walked.pairs.corridor, ["OMAR", "MEI"]);
});

test("THE CAP is said out loud: four people and one monster, and whoever is left out is named", () => {
  assert.equal(MAX_FILM_PEOPLE, 4);
  const cast = [{ name: "OMAR" }, { name: "MEI" }, { name: "TUNDE" }, { name: "VALENTINA" }, { name: "HOWL", kind: "monster" }, { name: "RAJ" }, { name: "KEEPER", kind: "monster" }];
  const { kept, dropped } = capCast(cast);
  assert.deepEqual(kept.map((c) => c.name), ["OMAR", "MEI", "TUNDE", "VALENTINA", "HOWL"], "the monster is not what gets cut");
  assert.deepEqual(dropped, ["RAJ", "KEEPER"]);
  assert.deepEqual(capCast([{ name: "OMAR" }, { name: "MEI" }]), { kept: [{ name: "OMAR" }, { name: "MEI" }], dropped: [] });
  // four picks or fewer: everybody, whatever they are — exactly what the old cut at four kept
  const four = [{ name: "HOWL", kind: "monster" }, { name: "KEEPER", kind: "monster" }, { name: "OMAR" }, { name: "MEI" }];
  assert.deepEqual(capCast(four), { kept: four, dropped: [] });
  // the monster first, then four people: all five
  assert.deepEqual(capCast([{ name: "HOWL", role: "threat" }, { name: "OMAR" }, { name: "MEI" }, { name: "TUNDE" }, { name: "VALENTINA" }]).dropped, []);
  // five people: the fifth is named
  assert.deepEqual(capCast([{ name: "OMAR" }, { name: "MEI" }, { name: "TUNDE" }, { name: "VALENTINA" }, { name: "RAJ" }]).dropped, ["RAJ"]);
  assert.deepEqual(capCast(null), { kept: [], dropped: [] });
});

/* ───────── what the writer is told ───────── */

const ACTED_BRIEF = (lines: string) =>
  `\nWrite it as a SHORT FILM SCENE.\n• CAPTION — one speaker per shot. ${lines}\n• TONE — how.\n${CAMERA_IS_DEALT}\n${ONE_TAKE}\n${TWO_ALWAYS}\nKeep the WHOLE conversation in ONE location unless the story genuinely moves.\nTHE LAST SHOT IS SEEN, NOT SAID — …\n`;

test("with no grammar a brief comes back exactly as it was written", () => {
  const b = ACTED_BRIEF(LINE_IN_EVERY_SHOT_BUT_THE_LAST);
  assert.equal(grammarBrief(b, {}), b);
  assert.equal(grammarBrief(b, { horror: true, ends: true, beats: false, restraint: false, button: false, people: ["OMAR", "MEI"] }), b);
  const told = "\nWrite it as a NARRATED STORY.\n";
  assert.equal(grammarBrief(told, { horror: true, ends: true, beats: true, restraint: true, button: true, people: ["OMAR", "MEI", "TUNDE"] }), told, "not an acted film's brief: nothing is said");
});

test("a horror film's writer: the quiet shots are its beats, the threat is felt before it is seen, and the ending may have its button", () => {
  const b = grammarBrief(ACTED_BRIEF(LINE_IN_EVERY_SHOT_BUT_THE_LAST), { horror: true, ends: true, beats: true, restraint: true, button: true, people: [], shots: 8 });
  assert.ok(!b.includes(LINE_IN_EVERY_SHOT_BUT_THE_LAST), "a horror film is no longer a line in every shot");
  assert.ok(b.includes(horrorLines(true)) && horrorLines(true).includes("the LAST shot of this film has none either"));
  assert.ok(b.indexOf(GRAMMAR_BEATS) > 0 && b.indexOf(GRAMMAR_BEATS) < b.indexOf(CAMERA_IS_DEALT), "the beats are said with the fields, before the camera");
  assert.ok(b.includes(TWO_ALWAYS), "two people: still the same two");
  assert.ok(b.endsWith(`${FELT_BEFORE_SEEN}\n${TRUE_TO_THE_IDEA}\n${HORROR_RHYTHM}\n${BUTTON_ENDS}\n`), "restraint, the idea's own facts, the rhythm and the button come after how the film ends");
  assert.ok(b.includes(`${GRAMMAR_BEATS}\n${SEED_PLAN}\n${CAMERA_IS_DEALT}`), "the writer plans every shot's picture");
  assert.ok(!b.includes("never comes BACK to a place it has left"), "a horror film goes back to the ward when its story does");
  assert.ok(!b.includes(BUTTON_RULE), "a horror film is not OFFERED the button: it ends on it");
  // a thriller is offered it, and is not given the horror film's rhythm
  const thriller = grammarBrief(ACTED_BRIEF(SOME_SHOTS_SILENT), { horror: false, ends: true, beats: true, restraint: false, button: true });
  assert.ok(thriller.endsWith(`${BUTTON_RULE}\n`) && !thriller.includes(HORROR_RHYTHM) && thriller.includes("never comes BACK to a place it has left"));
  // (it may not forbid the SECOND of the two: ALWAYS THE SAME TWO gives an idea with somebody alone a second person)
  // (RAISED ON PURPOSE — the owner, 2026-12-06: "millions of films … all realms" — overfit audit §4.3; it was "an empty bed is empty")
  assert.ok(TRUE_TO_THE_IDEA.includes("an empty room, seat or bed has nobody in it") && !TRUE_TO_THE_IDEA.includes("second bed") && TRUE_TO_THE_IDEA.includes("No VISUAL adds anybody beyond this film's own cast — the two (or each place's two) and the thing"));
  assert.ok(TRUE_TO_THE_IDEA.includes("when the idea has somebody ALONE, the second of the two is the one the rule about this film's two, above, brings in"));
  assert.ok(!TRUE_TO_THE_IDEA.includes("a person the idea does not have") && !TRUE_TO_THE_IDEA.includes("alone in has nobody else"), "the two sentences that wrote the second actor out");
  assert.ok(TWO_ALWAYS.includes("ALONE"), "the rule it points at is still the one that brings the second person in");
  // A SHORT horror film keeps a line in every shot: told the rhythm, a film of four came back with ONE speaker — and a
  // film one person speaks in is no two-hander (no picture of its place, no staging, no beats, no reveal)
  assert.equal(HORROR_RHYTHM_SHOTS, 6);
  for (const shots of [2, 4, 5, undefined]) {
    const short = grammarBrief(ACTED_BRIEF(LINE_IN_EVERY_SHOT_BUT_THE_LAST), { horror: true, ends: true, beats: true, restraint: true, button: true, people: [], shots });
    // (…every shot but the last has a line — and, the writer lab, round 2, ONE insert may be silent: LINE_SHORT_HORROR)
    assert.ok(short.includes(LINE_SHORT_HORROR) && !short.includes(LINE_IN_EVERY_SHOT_BUT_THE_LAST) && !short.includes(horrorLines(true)) && !short.includes(HORROR_RHYTHM), `${shots} shots: every shot but the last has a line, but one insert`);
    assert.ok(short.includes("never comes BACK to a place it has left"), "…and it stays where it is");
    assert.ok(short.endsWith(`${FELT_BEFORE_SEEN}\n${TRUE_TO_THE_IDEA}\n${BUTTON_ENDS}\n`), "restraint and the button stand");
    // (…and its beats are said to be ONE insert at most, matching its CAPTION rule: "one or none in a film of four" stood beside
    //  "No other CAPTION is ever left empty" — the writer lab, round 1 — and "NONE" beside "an object … seen being found, in a shot
    //  of its own" — round 2)
    assert.ok(short.includes(GRAMMAR_BEATS_SHORT_HORROR) && !short.includes(GRAMMAR_BEATS), `${shots} shots: the beats are said, as one insert at most`);
  }
  assert.ok(GRAMMAR_BEATS_SHORT_HORROR !== GRAMMAR_BEATS && GRAMMAR_BEATS_SHORT_HORROR.includes("A HORROR film this short has ONE of them at most: ONE \"insert\"") && GRAMMAR_BEATS_SHORT_HORROR.includes("BOTH of the two speak") && !GRAMMAR_BEATS_SHORT_HORROR.includes("one or none in a film of four"));
  assert.ok(LINE_SHORT_HORROR.includes("the LAST shot of this film has none (THE LAST SHOT, below)") && LINE_SHORT_HORROR.includes("No other CAPTION is ever left empty."));
  for (const k of ['"beat": "insert"', '"beat": "react"', '"beat": "hold"', "never the last shot"]) assert.ok(GRAMMAR_BEATS_SHORT_HORROR.includes(k), k);
  // a film long enough for the rhythm, and a film that is not horror: the beats as they were
  assert.ok(grammarBrief(ACTED_BRIEF(LINE_IN_EVERY_SHOT_BUT_THE_LAST), { horror: true, ends: true, beats: true, shots: 6 }).includes(GRAMMAR_BEATS));
  assert.ok(grammarBrief(ACTED_BRIEF(SOME_SHOTS_SILENT), { horror: false, ends: true, beats: true, shots: 4 }).includes(GRAMMAR_BEATS));
  assert.ok(grammarBrief(ACTED_BRIEF(LINE_IN_EVERY_SHOT_BUT_THE_LAST), { horror: true, ends: true, beats: true, shots: 6 }).includes(HORROR_RHYTHM));
  assert.ok(HORROR_RHYTHM.includes("A film of six or seven shots keeps the same shape, smaller") && HORROR_RHYTHM.includes("never fewer than THREE spoken shots, and BOTH of the two speak"));
  assert.ok(!/four to six shots/.test(HORROR_RHYTHM));
  // a scene of a long film that does not END it is offered no button, and has a line in every shot that is not a beat
  const mid = grammarBrief(ACTED_BRIEF(LINE_IN_EVERY_SHOT), { horror: true, ends: false, beats: true, restraint: true, button: true, shots: 24 });
  assert.ok(mid.includes(horrorLines(false)) && !mid.includes(LINE_IN_EVERY_SHOT) && !mid.includes(BUTTON_RULE) && mid.includes(FELT_BEFORE_SEEN));
  // a comedy: beats, and neither the restraint nor the button
  const comedy = grammarBrief(ACTED_BRIEF(SOME_SHOTS_SILENT), { horror: false, ends: true, beats: true, restraint: false, button: false });
  // (RAISED ON PURPOSE — the owner, 2026-12-06: "millions of films … all realms" — overfit audit §4.4; it was
  //  `comedy.includes(SOME_SHOTS_SILENT)`: "with both still in the picture … never the first shot" beside the beats — now SILENT_BY_BEATS)
  assert.ok(comedy.includes(GRAMMAR_BEATS) && !comedy.includes(SOME_SHOTS_SILENT) && comedy.includes(SILENT_BY_BEATS) && !comedy.includes(FELT_BEFORE_SEEN) && !comedy.includes(BUTTON_RULE));
  // (…and with no beats, a comedy keeps SOME_SHOTS_SILENT exactly)
  assert.ok(grammarBrief(ACTED_BRIEF(SOME_SHOTS_SILENT), { horror: false, ends: true, beats: false }).includes(SOME_SHOTS_SILENT));
});

test("what the writer is told keeps the bounds: one look at the thing, late; nothing gory; a weapon never used on anybody", () => {
  assert.ok(FELT_BEFORE_SEEN.includes("ONE clear look at the thing, and it comes LATE: its last shot"));
  assert.ok(FELT_BEFORE_SEEN.includes("that is ONE glimpse — far off, small, half in the dark — in ONE shot"));
  assert.ok(FELT_BEFORE_SEEN.includes("it is never used on anybody") && FELT_BEFORE_SEEN.includes("nothing in this film is gory"));
  assert.ok(GRAMMAR_BEATS.includes("Never a wound, blood or a body; a weapon is only ever seen lying there or carried — never used on anybody."));
  for (const k of ['"beat": "insert"', '"beat": "react"', '"beat": "hold"', '"beat": "move"', '"thing"', '"reads"', '"who"', '"secs"']) assert.ok(GRAMMAR_BEATS.includes(k), k);
  assert.ok(GRAMMAR_BEATS.includes("A hold MAY be the FIRST shot of the film"));
  assert.ok(GRAMMAR_BEATS.includes("THE FILM'S LENGTH IS FIXED: a long hold is paid for by inserts"));
  assert.ok(BUTTON_RULE.includes('"button": "blackout"') && BUTTON_RULE.includes("No other shot has one."));
});

test("more than two people chosen: two to a place, and the film may come back to a place", () => {
  const people = ["OMAR", "MEI", "TUNDE", "VALENTINA"];
  const b = grammarBrief(ACTED_BRIEF(SOME_SHOTS_SILENT), { beats: false, people });
  assert.ok(!b.includes(TWO_ALWAYS) && b.includes(twoPerPlace(people)));
  assert.ok(twoPerPlace(people).includes("this film has 4 people (OMAR, MEI, TUNDE, VALENTINA)"));
  assert.ok(twoPerPlace(people).includes("EVERY one of the 4 is one of the two in at least one place") && twoPerPlace(people).includes("at least 2 places"));
  assert.ok(!b.includes("never comes BACK to a place it has left"), "a film of four goes back to the ward");
  assert.ok(!b.includes("Keep the WHOLE conversation in ONE location"));
  assert.ok(b.includes("whoever crossed the room is still where they went."), "the rest of ONE PLACE, ONE TAKE stands");
  // two people: nothing of it
  const two = grammarBrief(ACTED_BRIEF(SOME_SHOTS_SILENT), { beats: false, people: ["OMAR", "MEI"] });
  assert.equal(two, ACTED_BRIEF(SOME_SHOTS_SILENT));
  // a long film: its plan is told, and each scene's "THE TWO…" line is said again as what it now is
  assert.equal(pairsPlan("PLAN", ["OMAR", "MEI"]), "PLAN");
  assert.ok(pairsPlan("PLAN", people).includes('In every scene\'s "what", NAME the two of them that scene has'));
  const part = `Write ONE SCENE.\nTHE TWO who carry the whole film are already chosen — OMAR, a; MEI, b; TUNDE, c; VALENTINA, d; the pale woman, e. Return them. Every shot's VISUAL has these same two in it.\nCAST GENDERS — …`;
  const now = pairsPart(part, { people, entries: ["OMAR, a", "MEI, b", "TUNDE, c", "VALENTINA, d", "the pale woman, e"], tail: " NO SLOP." });
  assert.ok(now.includes("THE PEOPLE of the whole film are already chosen — OMAR, a; MEI, b; TUNDE, c; VALENTINA, d."));
  assert.ok(now.includes("also exactly as here: the pale woman, e — not one of the people: they never speak"));
  assert.ok(now.includes("THIS SCENE is set in ONE place and has exactly TWO of the people in it") && now.includes(" NO SLOP.\nCAST GENDERS"));
  assert.ok(!now.includes("these same two"));
  assert.equal(pairsPart(part, { people: ["OMAR", "MEI"], entries: [] }), part);
});

/* ───────── how the engine and the writer use it (read off their source) ───────── */

test("the engine: every piece rides the one switch, and an old treatment is filmed as it was", () => {
  const eng = read("app/lib/film-dialogue.server.ts");
  assert.ok(eng.includes("const grammar = grammarFor(tmpl);"));
  assert.ok(eng.includes(`const beatsOn = grammar.beats && process.env.ACTED_STAGING !== "off";`), "a staged film — of any engine: the writer is never told the engine");
  // …and every beat is filmed on KLING, the engine that takes its length (a Veo film's writer writes beats too; an
  // engine on trial would run a 3-second insert at 5) — kept on the shot, so a re-roll uses Kling again
  assert.ok(eng.includes(`const beatEngine = beatTake && dialogueEngine !== "kling3" ? "kling3" : dialogueEngine;`));
  assert.ok(eng.includes("const clipUrl = eventUrl || await dialogueClip(beatEngine, seedAbs, prompt, `testmovie-${i}`, clipSecs, aspect, undefined, alive, endImage);"), "(…or, a horror film's silent last shot, filmed from the cast — acted-event-take.server.ts, 12-17)");
  assert.ok(eng.includes("shotOnKling.push(beatEngine !== dialogueEngine);") && eng.includes(`...(shotOnKling[i] ? { engine: "kling3" } : {}),`) && eng.includes(`...(shotOnKling[i] ? { engine: "kling3" as const } : {}),`));
  assert.ok(read("app/lib/film-edit.server.ts").includes(`const engine: "veo" | "kling3" = film.meta.engine === "veo" && shot.engine !== "kling3" ? "veo" : "kling3";`));
  // A BEAT WHOSE PICTURE CAME KEEPS ITS BEAT. (`else { … beat = null }` hung off `if (pic && tr === "location")`: every
  // insert, close-up and move that was not the first shot of a new place was seeded from its picture and then told the
  // wordless two-shot's rules.)
  assert.ok(eng.includes(`      if (pic && tr === "location") twoFrame = runSolo ? soloRunPic : master.url;\n`));
  assert.ok(eng.includes("      if (!pic) { if (beat !== \"react\" || photoCuts) console.error(`[testmovie] shot ${i + 1}: the ${beat}'s picture did not come — the shot is a wordless shot of the two`); beat = null; }\n"));
  assert.ok(!/twoFrame = master\.url;\s*else\b/.test(eng), "no else hangs off the new-place line");
  // a place whose FIRST shot is an insert is drawn — and its staging dealt — from the first shot there that is not one
  // (…and, since the fifth film's review, a place whose first shot has the two still on the way down its stair is drawn from
  //  the shot where they have arrived — placeShotAt; tests/acted-fifth-review.test.ts)
  assert.ok(eng.includes(`if (!beatsOn) return i;\n    if (beatOf(scenesArr[i]) !== "insert") return (locFirst.get(locKeyAt(i)) ?? i) === i ? placeShotAt(i) : i;`));
  assert.ok(eng.includes(`return placeShotAt(scenesArr.findIndex((s, j) => j > i && locKeyAt(j) === locKeyAt(i) && beatOf(s) !== "insert"));`));
  assert.ok(eng.includes(`(lastReveal && tr === "location") || masterAt < 0 ? undefined : withLooks(masterWords), thingHere);`));
  assert.ok(eng.includes(`scene: scenesArr[masterSceneAt(first)]?.visual || "",`));
  assert.ok(eng.includes("const beatSecs = beatsOn ? fillBeats(beatSeconds(scenesArr), scenesArr) : [];"));
  // a beat is only ever a wordless shot with a picture of its place — never a reveal, a sighting, an approved frame
  assert.ok(eng.includes("let beat: Beat | null = beatsOn && silent && !seedAbs && !lastReveal && !revealed && !sighted && !approvedFrames[i] && !opened && !!master?.url ? beatOf(scene) : null;"));
  // its length is the script's, and with no beat the line is what it always was
  assert.ok(eng.includes("const beatTake = beatsOn && silent && !lastReveal ? beatSecs[i] || 0 : 0;"));
  assert.ok(eng.includes("const clipSecs = beatTake || (silent ? SILENT_SHOT_SECONDS : heard ? heardSeconds(line) : clipSecondsFor(line));"));
  // the engine's clamp: a wordless take 3 to 12 s with the grammar on, every other take 5 to 10 as before
  assert.ok(eng.includes("const quiet = grammarOn() && clipSilent(rawPrompt);"));
  assert.ok(eng.includes("const dur = quiet ? Math.max(3, Math.min(12, Math.round(durationSec) || 5)) : Math.max(5, Math.min(KLING_DUR, Math.round(durationSec) || KLING_DUR));"));
  // the insert is drawn from the place as it now is, looked at, and its first picture is kept (the motif)
  // (…as the film LEFT the place in this visit, since the sixth film — placeLeft: tests/acted-continuity.test.ts)
  assert.ok(eng.includes("const placePic = abs(runSolo ? soloRunPic : placeLeft(i) || shownAt(i) || master.url)!;"));
  assert.ok(eng.includes("sceneUrl: placePic, designUrls: first ? [abs(first)] : [], aspect"));
  assert.ok(eng.includes("if (pic && !nobodySeen(await lookAt(abs(pic), nobodySeenAsk(hand)))) {"));
  assert.ok(eng.includes("if (!first) { inserts[thingKey(thing)] = pic; await ckpt({ ckInserts: JSON.stringify(inserts) }); }"));
  assert.ok(eng.includes(`JSON.parse((await keptOnJob("ckInserts")) ?? "null")`), "a restarted film shows the same clock");
  // a beat's picture is a straight cut in, and a straight cut back
  assert.ok(eng.includes("if (pic) { seedAbs = abs(pic); beatOn = who; single = true; soloRun++; sinceAnchor = 0; softSeams.add(i); hardSeams.add(i); }"));
  assert.ok(eng.includes("if (i > 0 && cutBack) { softSeams.add(i); hardSeams.add(i); }"));
  // its rules replace the wordless shot's, and the prompt still opens on NOBODY SPEAKS
  assert.ok(eng.includes("if (beat === \"insert\" && insertOf) playRules = insertRules(rules, insertOf);"));
  // (the scene's words, with nothing in them that names one of the two who is not in the shot — absentOut, tests/acted-fifth-review.test.ts)
  // (RAISED ON PURPOSE — the owner, 2026-12-06: 'millions of films … all realms' — overfit audit §4.2; it was
  //  `reactRules(rules, { name: beatOn, feeling: absentOut(scene.visual) });` — the nurse film's startle on every close-up.
  //  `afraid` now says whether the close-up's feeling is fear.)
  // (RAISED ON PURPOSE AGAIN — the owner, 2026-12-06: 'millions of films … all realms' — overfit audit §4.2, its review; it was
  //  `afraid: feelsFear(shotFeeling) || feelsFear({ feel: scene.visual })` — a HORROR react close-up whose feel is "unsettled" or
  //  "stunned" lost the startle proven on a test take. In horror, every react that does not smile keeps it.)
  assert.ok(eng.includes("else if (beat === \"react\") playRules = reactRules(rules, { name: beatOn, feeling: absentOut(scene.visual), afraid: (horror && !shotFeeling.smile) || feelsFear(shotFeeling) || feelsFear({ feel: scene.visual }) });"));
  assert.ok(eng.includes("else if (beat === \"move\") playRules = moveRules(rules, { name: beatOn, run: moveRuns(scene.visual), event: absentOut(scene.visual) });"));
  assert.ok(eng.includes("const fitted = silent\n      ? { ...fitClipPrompt({ voice: NOBODY_SPEAKS, voiceDesc: \"\", ...playRules }), refit: false, spared: false }"));
  // the writer's planned seed for a spoken shot wins; with none, the engine's own rule deals the cut as before
  assert.ok(eng.includes("const planned = beatsOn && photoCuts && !silent ? shotPlanOf(scene) : null;"));
  assert.ok(eng.includes("&& (planned ? planned === \"single\" && tr !== \"location\" : soloShot({ index: i, last: treatment.scenes.length - 1, firstOfPlace: tr === \"location\", event: eventAt(i), other: otherOf, solosBefore: soloRun }))) {"));
  assert.ok(eng.includes("&& (planned ? planned === \"over\" : overCount++ % 2 === 0)) {"));
  // the button: the treatment's call, the format's leave, the whole script made, before the join
  const btn = eng.indexOf("const button = clips.length === treatment.scenes.length ? buttonOf(treatment, grammar.button, horror) : null;");
  assert.ok(btn > 0 && btn < eng.indexOf("filmFrames = await assembleTestMovie(clips, outPath, jobId, softSeams, aspect, hardSeams);"));
  // two to a place: only with more than two speakers, and said in the log and on the piece
  assert.ok(eng.includes("const spread = grammar.pairs && allSpeakers.length > 2"));
  assert.ok(eng.includes("if (pairMode) [spkA, spkB] = pairAt(i)!;"));
  assert.ok(eng.includes("NOT drawn into it (reported on the piece)") && eng.includes("so never on screen:"));
  assert.ok(eng.includes("this film is made as ONE chained take"), "the old path is no longer silent");
  assert.ok(eng.includes("const storyFigure: typeof storyFigureIn = (o) => storyFigureIn(pairMode ? { ...o, speakers: allSpeakers } : o);"), "one of the film's people is never its figure");
});

test("the writer: the brief's source is untouched, the grammar is laid over the finished words, and the cap is said", () => {
  const eng = read("app/lib/film-engine.server.ts");
  assert.ok(eng.includes("const grammar = grammarFor(narrated ? null : tmpl);"), "never a told story");
  assert.ok(eng.includes("const pickedCap = grammar.pairs ? capCast(pickedAll) : { kept: pickedAll.slice(0, 4), dropped: [] as string[] };"), "off: the list cut at four, as it was");
  // (…and ONE SCENE of a long film is told its own rhythm — `part`, 2026-12-01: tests/acted-parts-held.test.ts)
  assert.ok(eng.includes("const captionLine = acted && grammar.on\n    ? grammarBrief(captionWritten, { horror: tmpl.key === \"horror\", ends, beats: grammar.beats, restraint: grammar.restraint, button: grammar.button, people: grammarPeople, shots: filmShots, part: one ? { opens, ends, shots: scenes, ...(ends && noFigureIn(one) ? { none: true } : {}) } : null })\n    : captionWritten;"));
  assert.ok(eng.includes("  const filmShots = scenes;\n"), "the WHOLE film's shots — the horror rhythm is not said to a film of four");
  // (…a lean film's: the same grammar format, its seating required — TREATMENT_SCHEMA_STAGED, 2026-12-07)
  assert.ok(eng.includes("const TREATMENT_SCHEMA = acted && grammar.on ? (freeLines ? TREATMENT_SCHEMA_STAGED : TREATMENT_SCHEMA_GRAMMAR) : TREATMENT_SCHEMA_PLAIN;"));
  assert.ok(eng.includes("...(acted && grammar.on ? { beat: s.beat, who: s.who, secs: s.secs, thing: s.thing, reads: s.reads, button: s.button } : {}),"));
  // (the words grammarBrief, pairsPlan and pairsPart look for are the brief's own — if the brief is reworded, this says so)
  assert.ok(eng.includes("`Keep the WHOLE conversation in ONE location unless the story genuinely moves the SAME characters somewhere else"));
  assert.ok(eng.includes("`\\nTHE TWO who carry the whole film are already chosen — ${two}."));
  assert.ok(eng.includes("`${CAMERA_IS_DEALT}\\n` +") && eng.includes("`${TWO_ALWAYS}\\n` +"));
  assert.ok(eng.includes("return part === \"plan\" ? pairsPlan(written, grammarPeople) : pairsPart(written, { people: grammarPeople, entries: part.plan.cast, tail: noSlop });"));
  assert.ok(eng.includes("const held = tidyBeats(list, { beats: grammar.beats, button: grammar.button, names:"));
  assert.ok(eng.includes("...(pickedCap.dropped.length ? { castSpread: { dropped: pickedCap.dropped } } : {}),"), "who was left out rides back on the treatment");
});

test("THE FILM LANDS ON ITS LENGTH, never digital silence, and a horror film ends on the lights going out — what the first one made this way lacked", async () => {
  const g = await import("../app/lib/acted-grammar.ts");
  // the film as it was written: 13 shots, five beats (hold 8, insert 3, insert 3, react 5, react 5), eight spoken
  const sc = (beat?: string, secs?: number) => ({ visual: "x", caption: beat ? "" : "OMAR: A test line.", ...(beat ? { beat } : {}), ...(secs ? { secs } : {}), ...(beat === "insert" ? { thing: "a test clock" } : {}) });
  const film = [sc("hold", 8), sc(), sc(), sc("insert"), sc(), sc(), sc("insert"), sc(), sc("react"), sc(), sc(), sc("react"), sc()];
  const base = g.beatSeconds(film);
  assert.deepEqual(base.filter((x) => x > 0), [8, 3, 3, 5, 5]);
  // (as this fill was made — ACTED_LENGTH_FIT=off, `fit: false`: every spoken shot counted as 5 s. With the switch, the default,
  //  each is counted as it is cut and the beats also give seconds back — fitBeats, tests/acted-writer-words.test.ts)
  const off = { fit: false };
  const filled = g.fillBeats(base, film, undefined, off);
  // 8 spoken × 5 = 40, the slider said 13 × 5.8 = 75: the beats may take 35 — and take what their limits allow (12+4+4+8+8 = 36 → 35)
  assert.equal(filled.reduce((a, b) => a + b, 0), 35);
  assert.equal(filled[0], 11, "a second at a time, the hold first each round");
  for (let i = 0; i < film.length; i++) { const k = g.beatOf(film[i]); assert.ok(k ? filled[i] <= g.BEAT_SECONDS[k].max && filled[i] >= base[i] : filled[i] === 0, `shot ${i + 1}`); }
  assert.deepEqual(g.fillBeats([0, 0], [sc(), sc()], undefined, off), [0, 0], "a film with no beats is left alone");
  assert.deepEqual(g.fillBeats(base, film, 40, off), base, "one already long enough is left alone");
  assert.deepEqual(g.fillBeats([0, 0], [sc(), sc()]), [0, 0], "…with the switch too");
  // the room tone: the picture copied, the clip no longer, a low bed under its own sound
  const args = g.roomToneArgs({ input: "in.mp4", output: "out.mp4" });
  const fc = args[args.indexOf("-filter_complex") + 1];
  assert.ok(fc.includes("anoisesrc=color=brown") && fc.includes("lowpass=f=500") && fc.includes("amix=inputs=2:duration=first:normalize=0"));
  assert.ok(args.join(" ").includes("-map 0:v -map [a] -c:v copy") && args[args.length - 1] === "out.mp4");
  // the button: a horror film ends on it unmarked; "none" is the writer's no; elsewhere only when asked
  assert.equal(g.buttonOf({ scenes: film }, true, true), "blackout");
  assert.equal(g.buttonOf({ button: "none", scenes: film }, true, true), null);
  assert.equal(g.buttonOf({ scenes: film }, true, false), null);
  assert.equal(g.buttonOf({ scenes: film }, false, true), null, "never in a format that has none");
  const eng = fs.readFileSync(path.join(process.cwd(), "app/lib/film-dialogue.server.ts"), "utf8");
  assert.ok(eng.includes("fillBeats(beatSeconds(scenesArr), scenesArr)") && eng.includes("buttonOf(treatment, grammar.button, horror)") && eng.includes("room tone — laid under"));
  assert.ok(eng.includes("(await onlyOneSeen(abs(p))) && (await characterIsIn(abs(p), faceFor(who)))"), "a close-up is looked at against the portrait");
  assert.ok(g.reactPicture({ name: "MEI" }).includes("the SAME wall and the SAME light as reference image 1"));
});
