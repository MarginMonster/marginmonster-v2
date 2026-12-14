import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { roleOutfit, storyWardrobe } from "../app/lib/story-wardrobe.ts";
import { castLinesAsk, takeCastLines, toldOnePlace } from "../app/lib/natural-lines.ts";
import { fillPlaceMarks, mainMarkOf, mainPlaceOf, pickedPlaceIn, placeTrace, recurringPlaces, signatureLine, storyCastPrompt } from "../app/lib/story-picture.ts";
import { placedIdea } from "../app/lib/film-genres.ts";
import { STORY_SHOTS } from "../app/lib/story-shots.ts";

/* 2026-12-14 — TEST: the owner's test avatar Daniel, the roster's The Keeper; live bd93e975 and 22d3a5c8. */
const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const HOSPITAL = "an empty hospital corridor at night, one fluorescent light flickering";
const IDEA = placedIdea("A night porter at St Agatha's hospital pushes his cart through the closed wing.", HOSPITAL);

test("a role's working clothes dress the idea's lead when the writer gave none — and only the lead's", () => {
  assert.equal(roleOutfit(IDEA)?.role, "porter");
  assert.equal(roleOutfit("Sam, a night guard at the mall, hears footsteps.")?.role, "guard");
  assert.equal(roleOutfit("She works as a dog groomer and the dogs stop barking.")?.worn, "the plain everyday work uniform of a dog groomer");
  assert.equal(roleOutfit("A woman waits for the doctor in an empty room."), null, "somebody else's job");
  assert.equal(roleOutfit("He hears a knock and calls the police."), null);
  const w = storyWardrobe({ name: "Daniel", entry: "", table: roleOutfit(IDEA)!.worn, scenes: [{ words: "Daniel pushes his cart", in: true }, { words: "Daniel in his uniform stops", in: true }] });
  assert.deepEqual(w.map((x) => x?.from), ["table", "table"], "the table's outfit holds, a re-wording is no new outfit");
  assert.equal(storyWardrobe({ name: "Daniel", entry: "a grey suit", table: "a porter tunic", scenes: [{ words: "Daniel", in: true }] })[0]?.from, "story", "the writer's own outfit wins");
  const n = src("../app/lib/narrated-story.server.ts");
  assert.ok(n.includes("const role = people.length === 1 && !o.tmpl.childSafe ? roleOutfit(o.idea) : null;"));
});

test("an empty cast is a fault: asked again once, else each picked character's own look", () => {
  const ask = castLinesAsk({ people: [{ name: "Daniel", look: "a heavyset bearded man" }], idea: "A night porter…", visuals: ["Daniel pushes his cart"] });
  assert.ok(ask.includes("- Daniel — a heavyset bearded man") && ask.includes("ONE EXACT OUTFIT A PERSON"));
  assert.deepEqual(takeCastLines({ cast: ["Daniel, a heavyset bearded man, wearing a navy tunic", "Somebody else"] }, ["Daniel"]), ["Daniel, a heavyset bearded man, wearing a navy tunic"]);
  assert.deepEqual(takeCastLines({ cast: [] }, ["Daniel"]), []);
  const f = src("../app/lib/film-engine.server.ts");
  assert.ok(f.includes("parsed.cast = [...have, ...missing.map((c) => got.find((e) => sameCharacter(entryName(e), c.name)) || `${c.name}, ${lookOf(c)}`)];"));
});

test("a short told story stays in one place; a picked place has its main place's sheet", () => {
  assert.ok(toldOnePlace(3).startsWith("ONE PLACE — this story is 3 scenes: list ONE place"));
  assert.ok(src("../app/lib/film-engine.server.ts").includes("(scenes <= 4 && !one ? `${toldOnePlace(scenes)}\\n` : \"\") +"));
  assert.equal(pickedPlaceIn(IDEA), HOSPITAL);
  assert.equal(pickedPlaceIn(placedIdea("", HOSPITAL)), HOSPITAL);
  assert.equal(pickedPlaceIn("A night porter."), "");
  assert.equal(mainMarkOf(["", "the corridor", "the corridor", "the ward"], ["the ward: a ward", "the corridor: a corridor"]), "the corridor");
  assert.deepEqual(fillPlaceMarks(["the ward", "", "the corridor"], "the ward"), ["the ward", "the ward", "the corridor"]);
  assert.deepEqual(fillPlaceMarks(["", ""], "the ward"), ["the ward", "the ward"]);
  const places = ["the closed ward: a long dark hospital ward of iron beds", "the linen room: a small room of shelves and folded sheets"];
  const visuals = ["At the closed ward: Daniel walks", "Daniel stops by a bed", "At the linen room: shelves"];
  assert.equal(mainPlaceOf(visuals, places), "the closed ward");
  assert.deepEqual(recurringPlaces(visuals, places), [], "no picked place: a place seen once has no sheet");
  assert.deepEqual(recurringPlaces(visuals, places, [], "the closed ward").map((p) => [p.name, p.scenes]), [["the closed ward", [0, 1]]], "picked: the main place, and the scene that names none");
  const t = placeTrace({ treatment: { places, scenes: visuals.map((visual) => ({ visual })) }, idea: IDEA });
  assert.equal(t.main, "the closed ward");
  assert.deepEqual(t.scenes.map((s) => s.sheeted), [true, true, false]);
});

test("the picture checks: a pasted-in head is nobody, a colour is part of a signature, a wide's person stands in light", () => {
  assert.ok(signatureLine(["a bone skull face with cold-blue flames in the eye sockets"]).includes("The COLOURS said are part of it: say the colour you see of each one, and the same part in another colour (orange or red flames where they are cold-blue) is NOT it (false)."));
  assert.ok(storyCastPrompt(2).includes("A character who is only a HEAD or a FACE with no body standing in the place — cut out and pasted in, inside a pane, a frame, a poster or a rectangle floating in the scene — is NOT in the picture (false)."));
  assert.ok(src("../app/lib/story-picture.ts").includes("But a pane, frame, poster or rectangle FLOATING in the scene with heads or faces inside it (heads with no bodies, cut out and pasted in), even one meant as glass, IS an inset (true)."));
  assert.ok(STORY_SHOTS.wide.camera.endsWith("Each person stands where a light in the place falls on them — a lamp, a lit doorway, a window — so they read plainly as themselves, never a black shape in an unlit stretch."));
});

test("each scene's goes and why are on the record and the storyboard", () => {
  const n = src("../app/lib/narrated-story.server.ts");
  assert.ok(n.includes("{ const g = goesOut[i] || (goesOut[i] = { goes: 0, why: [] }); g.goes++; if (!got) g.why.push(\"no picture came back\"); }"));
  assert.ok(n.includes("goesOut[i]?.why.push(whyNow.slice(0, 320));"));
  assert.ok(n.includes("if (sceneGoes) timing.goes = sceneGoes;"));
  assert.ok(src("../app/routes/web.film.tsx").includes("passed: r.placePassed || [], goes: r.sceneGoes || [] } : undefined;"));
});

test("his cap is NAMED in every picture of his face; the check's reading and the kept go are on the record (live 1cd3926d)", async () => {
  const { faceHeld, headwearOf } = await import("../app/lib/story-wardrobe.ts");
  const { parseStoryCastRead } = await import("../app/lib/story-picture.ts");
  assert.equal(headwearOf("a heavyset man with a full dark beard, in a black baseball cap, wearing a navy coverall"), "a black baseball cap");
  assert.equal(headwearOf("a woman wearing her red beanie and a grey hoodie"), "a red beanie");
  assert.equal(headwearOf("a man with short dark hair"), "");
  assert.ok(faceHeld("Daniel", 1, "a black baseball cap").includes("the same clean-shaven chin, a black baseball cap on Daniel's head exactly as in reference image 1 — never taken off, whatever Daniel wears — never older"));
  assert.ok(faceHeld("Daniel", 1).includes("the same cap or hat (or none)"), "no cap known: as before");
  assert.deepEqual(parseStoryCastRead('{"own": ["bearded man, black cap"], "inPicture": ["shaved head, no cap"], "seen": [false]}', 1), [{ own: "bearded man, black cap", here: "shaved head, no cap" }]);
  assert.deepEqual(parseStoryCastRead("nonsense", 1), []);
  const n = src("../app/lib/narrated-story.server.ts");
  assert.ok(n.includes("${castRead[n] ? ` — their picture: ${castRead[n].own}; here: ${castRead[n].here}` : \"\"}"));
  assert.ok(n.includes("if (best.img === got) bestGo = a + 1;"));
  assert.ok(n.includes("if (!img && best && goesOut[i]) { goesOut[i]!.kept = bestGo; goesOut[i]!.fault = best.faults; }"));
});

test("a placeholder is never a look: the portrait is read once instead (live c232e22f)", async () => {
  const { realLook, takePortraitLook, toldCastEntry, PORTRAIT_LOOK_ASK } = await import("../app/lib/story-wardrobe.ts");
  assert.equal(realLook("Daniel", "Daniel, the brand's own presenter character"), "");
  assert.equal(realLook("Daniel", "Daniel, a heavyset bearded man"), "a heavyset bearded man");
  assert.equal(realLook("Daniel", "a heavyset bearded man"), "a heavyset bearded man");
  assert.equal(toldCastEntry("Daniel", "Daniel, the brand's own presenter character", "Daniel, wearing a navy coverall"), "Daniel, wearing a navy coverall", "never the placeholder, never the name twice");
  assert.equal(takePortraitLook("a man in his thirties, heavyset, a full dark beard, a black baseball cap."), "a man in his thirties, heavyset, a full dark beard, a black baseball cap");
  assert.equal(takePortraitLook("I can't tell."), "");
  assert.ok(PORTRAIT_LOOK_ASK.includes("Say NOTHING of their other clothes"));
  const f = src("../app/lib/film-engine.server.ts");
  assert.ok(f.includes("const lookFor = await portraitLooks(opts.cast || [], opts.shopId);"));
  assert.ok(f.includes("const cut = scrubFranchise(lookFor(c).trim().replace(/\\s+/g, \" \"), keepNames).slice(0, 280);"));
  assert.ok(f.includes("if (!c?.name || (c.kind && c.kind !== \"person\") || (desc.trim() && !PLACEHOLDER_LOOK_TEST.test(desc))) continue;"), "every real look passes on as it was");
});

test("a DETAIL clip keeps its frame: nothing leans in from an edge", () => {
  assert.ok(STORY_SHOTS.detail.motion.endsWith("The frame stays exactly as it is: only what is in the picture is ever in it — no head, face or body leans or comes in from any edge."));
});

test("one more go for a picked person's likeness, at most one; nobody in a VISUAL looks at the camera (live c232e22f, Motel)", async () => {
  const { likenessFirst } = await import("../app/lib/story-wardrobe.ts");
  const { noCameraLook } = await import("../app/lib/story-picture.ts");
  const { TOLD_NO_CAMERA } = await import("../app/lib/natural-lines.ts");
  assert.ok(likenessFirst([{ name: "Daniel", ref: 1 }]).startsWith("FIRST, ABOVE ALL: Daniel is EXACTLY the person in reference image 1 — the same face, age, build, skin, hair and hairline, the same beard, and the same cap or hat (or none) as in that image"));
  assert.equal(likenessFirst([]), "");
  const n = src("../app/lib/narrated-story.server.ts");
  assert.ok(n.includes("n < chosen.length && (c.kind || \"person\") === \"person\" && best!.check.seen[n] === false"), "only the maker's people, only a likeness miss");
  assert.ok(n.includes("process.env.STORY_LIKENESS_GO !== \"off\""));
  assert.equal(n.split("ONE MORE GO FOR A LIKENESS").length - 1, 1, "one go, not a loop");
  assert.equal(noCameraLook("CLOSE: Daniel at the desk, eyes wide toward the camera, the phone ringing."), "CLOSE: Daniel at the desk, eyes wide, the phone ringing.");
  assert.equal(noCameraLook("Daniel looks straight into the camera."), "Daniel looks off to one side.");
  assert.equal(noCameraLook("Daniel stares at the phone."), "Daniel stares at the phone.");
  assert.ok(TOLD_NO_CAMERA.startsWith("NOBODY LOOKS AT THE CAMERA"));
  const f = src("../app/lib/film-engine.server.ts");
  assert.ok(f.includes("if (narrated) list = list.map((s) => ({ ...s, visual: noCameraLook(s.visual) }));"));
  assert.ok(f.includes("      `${TOLD_NO_CAMERA}\\n` +\n") || f.includes("      `${TOLD_NO_CAMERA}\\n` +\r\n"));
});

test("the portrait read says EXACTLY what is on their head, and the cap line and the cast check carry those words (live 12-14: a cream-fronted trucker cap)", async () => {
  const { PORTRAIT_LOOK_ASK, takePortraitLook, headwearOf, faceHeld } = await import("../app/lib/story-wardrobe.ts");
  const { storyCastPrompt, hatLine } = await import("../app/lib/story-picture.ts");
  assert.ok(PORTRAIT_LOOK_ASK.includes(" — on their head: ") && PORTRAIT_LOOK_ASK.includes("never call a capped head bald or shaved"));
  assert.ok(!PORTRAIT_LOOK_ASK.includes("black baseball cap"));
  const look = takePortraitLook("a man in his thirties, heavyset, full dark beard — on their head: a trucker cap with a cream front panel, a dark mesh back and a dark brim, sitting high.");
  const hat = headwearOf(look);
  assert.equal(hat, "a trucker cap with a cream front panel, a dark mesh back and a dark brim, sitting high");
  assert.ok(faceHeld("Omar", 1, hat).includes(hat));
  assert.equal(headwearOf(takePortraitLook("a woman in her twenties, long red hair — on their head: nothing")), "");
  assert.equal(hatLine(["", ""]), "");
  const ask = storyCastPrompt(2, [], [hat, ""]);
  assert.ok(ask.includes(`character 1's OWN image shows them wearing ${hat}`) && !ask.includes("character 2's OWN image shows"));
  assert.ok(ask.includes("NOT a bald or shaved head") && ask.includes("(present) or not (absent)"));
  assert.ok(!storyCastPrompt(2).includes("WHAT IS ON THEIR HEAD"));
  const srv = src("../app/lib/narrated-story.server.ts");
  assert.ok(srv.includes("storyCastPrompt(castPics.length, castSigs, castHats)") && srv.includes("const castHats = cam === \"detail\" ? [] :"));
});

test("a near face is told where its eyes go, harder after a stare; NEAR AND FAR keeps its near place; the check judges only people in the place (live 12-14, the motel)", async () => {
  const { eyelineNote, eyelineLine, eyeTarget, NEAR_STAYS, PRINTED_FACES, storyCastPrompt } = await import("../app/lib/story-picture.ts");
  const v = "NEAR AND FAR: Omar stands close behind the front desk, chest up, gripping a corded phone whose extension light glows red for room nine; far off down the shadowed walkway, a thin curtain glows orange.";
  assert.equal(eyelineNote("depth", v, ["Omar", "Mei"]), "WHERE OMAR LOOKS: Omar's eyes are ON the corded phone, head turned toward it, face seen three-quarter to the camera — never looking into the lens.");
  assert.ok(eyelineNote("close", "CLOSE: Mei, her eyes fixed on the pot of broth bubbling over.", ["Mei"]).includes("Mei's eyes are ON the pot of broth bubbling over"));
  assert.ok(eyelineNote("close", "CLOSE: Omar's face, sweat on his brow.", ["Omar"]).includes("looks off past the camera at something out of frame"));
  assert.equal(eyelineNote("wide", "WIDE: Omar small in the doorway.", ["Omar"]), "");
  assert.equal(eyelineNote("depth", "NEAR AND FAR: a door frame close at the edge; far off, Omar walks down the hall.", ["Omar"]), "");
  assert.equal(eyeTarget("staring into the camera"), "");
  assert.ok(eyelineLine("Omar", "the corded phone", true).startsWith("EYES FIRST: in the last try Omar stared straight into the camera"));
  assert.ok(NEAR_STAYS.includes("THROUGH a window, a door or an opening") && !/motel|front desk/i.test(NEAR_STAYS));
  assert.ok(storyCastPrompt(2).includes(PRINTED_FACES) && PRINTED_FACES.includes("name badge or ID card") && PRINTED_FACES.includes("character 1: …\" for the second image"));
  const srv = src("../app/lib/narrated-story.server.ts");
  assert.ok(srv.includes("const eyeNote = stareHere && here.length ? eyelineNote(cam, written, here.map((c) => c.name)) : \"\";"));
  assert.ok(srv.includes("if (cam === \"depth\") notes.push(NEAR_STAYS);"));
  assert.ok(srv.includes("if (stareHere && seenAs!.lens?.length) first = `${seenAs!.lens.map((n) => eyelineLine(n,"));
});

test("a told story still more than a tenth long is cut last, by whole sentences, its ending kept (live 12-14: 36 s quoted, 43.3 s made)", async () => {
  const { trimToldLong, toldOff, toldWords } = await import("../app/lib/told-length.ts");
  const c = [
    "At three in the morning the phone at the front desk rang once. Omar picked it up and heard only breathing. The light for room nine glowed red on the old switchboard, steady and patient.",
    "Room nine had been empty since the summer. Omar took the flashlight and walked the length of the walkway. Behind the thin curtain a warm orange light was burning, and somebody was moving.",
    "He came back to the desk and the phone rang again. This time a woman's voice said his name, soft and close. Then the line went dead, and the red light kept glowing. Nobody ever checked in.",
  ];
  assert.equal(toldOff(c).words, 105);
  const t = trimToldLong(c);
  assert.ok(t.reduce((a, s) => a + toldWords(s), 0) <= 78 * 1.1);
  assert.ok(t[2].endsWith("Nobody ever checked in."), "the story's last words stay");
  assert.ok(t.every((s) => toldWords(s) >= 21));
  const fine = ["one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty twenty one two three four five six."];
  assert.deepEqual(trimToldLong(fine), fine);
  const srv = src("../app/lib/film-engine.server.ts");
  assert.ok(srv.includes("const cut = trimToldLong(said);"));
  assert.ok(srv.indexOf("const cut = trimToldLong(said);") > srv.indexOf("if (toldUnnamed.length) {"), "after every caption pass");
});

test("a told VISUAL asks for no readout: the clock stays, its digits go (live 12-14: 3:17, then 3:19, then garbled)", async () => {
  const { noReadout } = await import("../app/lib/story-picture.ts");
  const { TOLD_NO_READOUT } = await import("../app/lib/natural-lines.ts");
  assert.equal(noReadout("CLOSE: Omar's hand on the receiver, the digital clock beside it reading 3:17 in red, the light glowing."), "CLOSE: Omar's hand on the receiver, the digital clock beside it in red, the light glowing.");
  assert.equal(noReadout("A digital wall clock blinking 12:00 AM above the door."), "A digital wall clock above the door.");
  assert.equal(noReadout("Mei reads the note by the window."), "Mei reads the note by the window.");
  assert.ok(TOLD_NO_READOUT.startsWith("NOTHING TO READ IN A PICTURE") && TOLD_NO_READOUT.includes("unless the idea itself turns on that time or number"));
  const srv = src("../app/lib/film-engine.server.ts");
  assert.ok(srv.includes("      `${TOLD_NO_CAMERA}\\n` +\n      `${TOLD_NO_READOUT}\\n` +\n") || srv.includes("      `${TOLD_NO_CAMERA}\\n` +\r\n      `${TOLD_NO_READOUT}\\n` +\r\n"));
  assert.ok(srv.includes("some((m) => typedIdea.includes(m[0])) ? s.visual : noReadout(s.visual)"));
});
