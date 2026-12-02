/**
 * WHAT A THING IS MADE OF, AND WHOSE HAIR IT IS (2026-11-29).
 *
 * "The Hour She Named" (Blade acted anime), watched frame by frame: the story was about a WOODEN practice sword and the
 * closer pictures drew a real sheathed blade; Mei's straight hair was drawn wavy; and the opening picture stood her with
 * her back to the camera. The story's own material words are said beside every picture, the drawn portrait is looked at
 * against the photo, and a drawn film's opening picture gets one more look.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { drawnCastDesign, CLEAR_AIR, FILM_PUSH_IN, actLead, clearAir, pushInOf, FILM_CUT_LOOK, drawnCastPortrait, drawnOverShoulderPicture, filmOverShoulderPicture, filmSoloPicture, madeOfNote, parseWorldWardrobe, worldWardrobeAsk } from "../app/lib/acted-staging.ts";

const eng = readFileSync(new URL("../app/lib/film-dialogue.server.ts", import.meta.url), "utf8").split("\r\n").join("\n");

test("the story's own material words become one plain note", () => {
  const n = madeOfNote(["A teacher hands her student a wooden sword at the shrine."]);
  assert.ok(n.includes("The wooden sword is plainly a WOODEN one"));
  assert.ok(n.includes("never a real, metal or finer one"));
});

test("a story that names no material says nothing; a place is not a thing", () => {
  assert.equal(madeOfNote(["Two friends fold laundry at night."]), "");
  assert.equal(madeOfNote(["They meet on the wooden bridge by the practice hall, in the training yard."]), "");
  assert.equal(madeOfNote([null, undefined, ""]), "");
});

test("a thing is named once, and no more than two things", () => {
  const n = madeOfNote(["a wooden sword", "the practice sword", "a paper lantern", "a toy boat"]);
  assert.equal(n.split("is plainly").length - 1, 2);
  assert.ok(n.includes("wooden sword") && n.includes("paper lantern"));
});

test("the drawn portrait keeps the hair's texture", () => {
  const p = drawnCastPortrait({ lead: "L ", look: "look" });
  assert.ok(p.includes("straight hair stays straight, wavy stays wavy, curls stay curls"));
});

test("a wardrobe names garments only — never feet, a floor, or what a hand does", () => {
  const w = parseWorldWardrobe("Mei: black cotton gi top, grey practice pants, bare feet gripping the floor\nOmar: grey linen shirt, faded indigo trousers, bare feet on worn wooden boards", ["MEI", "OMAR"], true);
  assert.equal(w.mei, "black cotton gi top, grey practice pants");
  assert.equal(w.omar, "grey linen shirt, faded indigo trousers");
});

test("the portrait is told the hair in words, waist-up, with true proportions", () => {
  const p = drawnCastPortrait({ lead: "L ", look: "look", hair: "long straight black hair, parted in the middle." });
  assert.ok(p.includes("Their hair, exactly: long straight black hair, parted in the middle. ONE character only"));
  assert.ok(p.includes("no legs, no feet and no floor in the picture"));
  assert.ok(p.includes("never chibi, never super-deformed"));
  assert.ok(!drawnCastPortrait({ lead: "L ", look: "look" }).includes("Their hair, exactly"));
  assert.ok(eng.includes("const hair = photo ? await hairInWords(photo) : \"\";"));
});

test("a single is looked at — one person — and a drawn film's new angle is drawn the drawn way", () => {
  assert.ok(eng.includes("if (pic && !(await onlyOneSeen(abs(pic)))) {"));
  assert.ok(eng.includes("still not alone — the shot is the two of them"));
  assert.ok(eng.includes("} else if (tr === \"angle\" && !(drawn && i > 0)) {"));
  assert.ok(eng.includes("(drawn && i > 0 && (!!prevFrameUrl || tr === \"angle\"))"));
});

test("over the shoulder: the speaker faces us, the listener is a shoulder at their own edge, sides kept", () => {
  const p = drawnOverShoulderPicture({ where: "a dojo", speaker: "OMAR", speakerSide: "left", other: "MEI", comp: "c" });
  assert.ok(p.includes("of MEI we see only the back of the head and one shoulder"));
  assert.ok(p.includes("at the RIGHT edge of the frame. OMAR is on the LEFT, turned to FACE the camera"));
  assert.ok(eng.includes("i < treatment.scenes.length - 1 && overCount++ % 2 === 0;"), "never the last shot; every other one");
});

test("a photoreal film is cut too: a single and an over-the-shoulder, as frames of the same live-action film", () => {
  const s = filmSoloPicture({ name: "VALENTINA", angle: "a close-up of {N} alone, from the chest up", side: "left", face: true });
  assert.ok(s.startsWith("A frame from the SAME live-action film as reference image 1: a close-up of VALENTINA alone"));
  assert.ok(s.includes("not the photo's smile") && s.includes("NOBODY ELSE is in the frame") && s.endsWith(FILM_CUT_LOOK));
  assert.ok(s.includes("looking off toward the right edge"));
  const o = filmOverShoulderPicture({ where: "a laundromat", speaker: "TUNDE", speakerSide: "right", other: "VALENTINA", face: true });
  assert.ok(o.includes("at the LEFT edge of the frame. TUNDE is on the RIGHT, turned to FACE the camera"));
  assert.ok(!/drawn|anime|cel/i.test(s + o), "nothing drawn is asked of a photographed film");
  assert.ok(eng.includes("const photoCuts = !drawn && process.env.ACTED_CUTS !== \"off\" && isTwoHander && !castHasCreature && /photoreal/i.test(tmpl.sceneHint || \"\")"));
  assert.ok(eng.includes("castActors.every((c) => !c.kind || c.kind === \"person\")"), "never a cartoon cast");
  assert.ok(eng.includes("if (!seedAbs && (drawn || photoCuts) && isTwoHander && master?.url"));
  assert.ok(eng.includes("!!speaker && !revealed && !sighted\n"), "a single is cut whatever is done in the shot — a rule against it left three films in a row as one wide take");
  assert.ok(filmSoloPicture({ name: "TUNDE", angle: "a close-up of {N} alone", side: "left", face: true, now: "TUNDE taps the dented handle of dryer seven twice." }).includes("At this moment: TUNDE taps the dented handle of dryer seven twice. NOBODY ELSE"));
  assert.ok(eng.includes("overShoulder = drawn && (!cutDeed || ownDeed) &&") && eng.includes("!sighted && (!cutDeed || ownDeed) && tr !== \"location\""), "over a shoulder takes a shot with no deed, or the speaker's own");
});

test("alive: clear air unless the story names it; a staged shot opens on what is done; a slow push-in when asked (never horror)", () => {
  assert.equal(clearAir("a 24-hour laundromat at night", "she drags a bag in"), CLEAR_AIR);
  assert.equal(clearAir("a kitchen, steam rising from a pot"), "");
  assert.equal(clearAir("a pier before dawn, fog on the water"), "");
  assert.equal(actLead(""), "");
  assert.ok(actLead("TUNDE taps the dented handle of dryer seven twice.").startsWith("From the FIRST frame, real body motion: TUNDE taps"));
  assert.ok(actLead("X ".repeat(200)).length < 200, "short: it must never cost the talking directions their end");
  assert.ok(actLead("TUNDE taps the handle.").includes("never a still pose with only a mouth moving"));
  assert.ok(FILM_PUSH_IN.includes("ONE slow, slight push-in"));
  assert.ok(eng.includes("if (opensOn) playRules = { ...playRules, steady: pushInOf(playRules.steady) };") && eng.includes("const opensOn = !drawn && !horror && !silent && !single"));
  const locked = "The camera stays LOCKED and level — no rotation, tilt, flip or zoom. The ONLY audio is the spoken voice.";
  assert.ok(pushInOf(locked).startsWith(FILM_PUSH_IN) && pushInOf(locked).endsWith("The ONLY audio is the spoken voice."));
  assert.equal(pushInOf("The camera travels backward. Audio."), "The camera travels backward. Audio.");
});

test("the engine says it beside every picture, looks at the portrait, and gives a drawn opening one more try", () => {
  assert.ok(eng.includes("const madeOf = madeOfNote([opts.topic, ...scenesArr.map((s) => s.visual)]);"));
  assert.ok(eng.includes("action = [action, madeOf, clearAir(where, action, opts.topic)].filter(Boolean).join(\" \") || undefined;"), "the place's picture");
  assert.ok(eng.includes("face: !!faceFor(speaker), now: ownDeed ? cutDeed!.words : \"\" })) + (madeOf ? ` ${madeOf}` : \"\"),"), "a single");
  assert.ok(eng.includes("kept: [keptSo, madeOf].filter(Boolean).join(\" \"), comp }),"), "the two from a new camera");
  // (round 6's repair: a sighted one held in the deed's start picture is said FIRST — deedKeeps; "" otherwise, as before)
  assert.ok(eng.includes("kept: [deedKeeps, placeNow, madeOf].filter(Boolean).join(\" \"), outdoors });"), "the deed's picture");
  assert.ok(eng.includes("if (img && photo && !(await drawnHairIsTheirs(photo, abs(img)))) {"));
  assert.ok(eng.includes("look: tmpl.sceneHint, hair, who, wear: wornBy[k] })"));
  assert.ok(eng.includes("for (let attempt = 0; attempt < (drawn ? 4 : 3); attempt++) {"));
  assert.ok(eng.includes("attempt >= (drawn ? 3 : 2)"));
});

test("a story set today is dressed for today — and one that names another time, for that time", () => {
  const ask = worldWardrobeAsk({ names: ["OMAR", "MEI"], logline: "In a mountain dojo long ago…", today: true });
  assert.ok(ask.includes("unless the story itself names another time or place"));
  assert.ok(ask.includes("OF THE STORY’S OWN TIME AND PLACE"));
  assert.ok(ask.includes("NAMED AS THAT AGE MADE IT") && ask.includes("never a buttoned shirt, a collar, a zip, jeans, a belt with a buckle"), "a dojo of long ago came out in a buttoned shirt and a belt");
});

test("a character of the style, not a drawn person: designed from words, with no photo", () => {
  const p = drawnCastDesign({ lead: "L ", look: "look", who: "A slim woman in her late twenties with long straight black hair, wearing a cream blouse.", wear: "an indigo gi" });
  assert.ok(p.includes("never a portrait or a likeness of a real person: A slim woman in her late twenties with long straight black hair — in this film DRESSED in an indigo gi"));
  assert.ok(p.includes("built the way THIS STYLE builds faces") && p.includes("never chibi"));
  assert.ok(!/reference image|the photo|their photo/i.test(p), "no photo is spoken of: none is given");
  const img = readFileSync(new URL("../app/lib/image-generation.server.ts", import.meta.url), "utf8");
  assert.ok(img.includes("refs: who ? [] : [opts.photoUrl]") && img.includes("process.env.ANIME_LIKENESS === \"photo\""));
});

test("dressed for the film, a designed character is never told the photo's clothes", () => {
  const p = drawnCastDesign({ lead: "L ", look: "look", who: "A slim woman in her twenties with long straight black hair, wearing a dark green zip jacket and black trousers.", wear: "an indigo gi" });
  assert.ok(!p.includes("zip jacket") && p.includes("long straight black hair") && p.includes("DRESSED in an indigo gi"));
  assert.ok(drawnCastDesign({ lead: "L ", look: "look", who: "A man with a beard, wearing a navy blazer." }).includes("navy blazer"), "kept when the film does not dress them");
});
