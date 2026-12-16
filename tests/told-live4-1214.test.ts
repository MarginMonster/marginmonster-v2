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
  assert.ok(srv.includes("const eyeNote = (stareHere || cam === \"walk\") && here.length ? eyelineNote(cam, written, here.map((c) => c.name)) : \"\";"));
  assert.ok(srv.includes("if (cam === \"depth\") notes.push(NEAR_STAYS);"));
  assert.ok(srv.includes("if ((stareHere || cam === \"walk\") && seenAs!.lens?.length) first = `${seenAs!.lens.map((n) => eyelineLine(n,"));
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
  assert.ok(srv.includes("const cut = trimToldLong(said, opts.toldSecs);"));
  assert.ok(srv.indexOf("const cut = trimToldLong(said, opts.toldSecs);") > srv.indexOf("if (toldUnnamed.length) {"), "after every caption pass");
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

test("A: a job the story gives a picked person dresses them — from the words, the idea's lead, or one more ask (live 12-14: the village postman in his plaid)", async () => {
  const { roleFor, leadRole, roleOutfit } = await import("../app/lib/story-wardrobe.ts");
  for (const job of ["postman", "mail carrier", "courier", "librarian", "shopkeeper", "bartender", "janitor", "detective", "fisherman", "miner", "lifeguard", "baker", "butcher", "barber", "taxi driver", "bus driver", "flight attendant", "scientist", "judge", "lawyer", "reporter", "photographer", "referee", "monk", "nun"])
    assert.ok(roleOutfit(`A ${job} finds a door`), job);
  assert.equal(roleFor("Omar", ["Omar, the village postman, stops at the gate."])?.role, "postman");
  assert.equal(roleFor("Omar", ["The postman Omar walks up the lane."])?.role, "postman");
  assert.equal(roleFor("Mei", ["The postman Omar walks up the lane past Mei."]), null);
  assert.equal(roleFor("Omar", ["Omar, a heavyset man"]), null);
  assert.equal(leadRole("A village postman notices one house gets a letter every day", ["Mei", "Omar"], ["WIDE: Omar at the cottage gate", "Mei at the window"])?.name, "Omar");
  const { castLinesAsk } = await import("../app/lib/natural-lines.ts");
  assert.ok(castLinesAsk({ people: [{ name: "Omar", look: "a heavyset man" }], idea: "x", visuals: ["v"], jobs: ["postman"] }).startsWith("A told story was written for these characters, but their cast entries came back with NO OUTFIT, though the story gives each a job (Omar: postman)"));
  assert.ok(castLinesAsk({ people: [{ name: "Omar", look: "a heavyset man" }], idea: "x", visuals: ["v"] }).startsWith("A told story was written for these characters, but its cast list came back without them:"));
  const f = src("../app/lib/film-engine.server.ts");
  assert.ok(f.includes("jobs: bare.map((b) => b.job)") && f.includes("...(outfitAsked.length ? { outfitAsked } : {}),"));
  const n = src("../app/lib/narrated-story.server.ts");
  assert.ok(n.includes("table: tableFor(name),") && n.includes("path: (o.treatment.outfitAsked || []).some((n) => sameCharacter(n, c.name)) ? \"asked\""));
});

test("B/C/D/E: a back view keeps build, cap and clothes; the place is checked against its sheet; one view a picture; no name on a badge; the legs said", async () => {
  const sp = await import("../app/lib/story-picture.ts");
  const sw = await import("../app/lib/story-wardrobe.ts");
  assert.ok(sp.backSeen("Omar", "OVER THE SHOULDER: over Omar's shoulder, Mei opens the door.") && !sp.backSeen("Mei", "OVER THE SHOULDER: over Omar's shoulder, Mei opens the door."));
  assert.equal(sp.buildOf("a man in his thirties, heavyset, full beard"), "heavyset");
  assert.ok(sp.backNote("Omar", { build: "heavyset", hat: "a trucker cap with a dark mesh back", worn: "a blue shirt" }).includes("the same heavyset build; the back of the same trucker cap with a dark mesh back; exactly the same clothes — a blue shirt"));
  assert.ok(sp.storyCastPrompt(1, [], [{ hat: "a trucker cap", build: "heavyset", worn: "a blue shirt" }]).includes("IN THIS SCENE — character 1 is heavyset in build, wearing a trucker cap, dressed in a blue shirt."));
  assert.ok(sp.storyCastPrompt(1, [], ["a trucker cap"]).includes("character 1's OWN image shows them wearing a trucker cap") && !sp.storyCastPrompt(1, [], ["a trucker cap"]).includes("IN THIS SCENE —"));
  assert.ok(sp.storyPlacePrompt("the cottage: a small mint gabled cottage").includes("its roofline (gabled, flat, hipped), the colour of its walls, its shutters and its door"));
  assert.deepEqual(sp.parseStoryPlace('{"sheet":"small mint cottage","here":"long low ranch house","same":false}'), { same: false, sheet: "small mint cottage", here: "long low ranch house" });
  assert.equal(sp.parseStoryPlace("{}"), null);
  assert.equal(sp.storyFaults({ seen: [true], panels: false, placeOff: true }), 3);
  assert.equal(sp.faultTier({ seen: [true], panels: false, placeOff: true }), "hard");
  assert.ok(sp.storyFix({ seen: [true], panels: false, placeOff: true }, ["Omar"]).includes("drew ANOTHER place"));
  assert.equal(sp.noInset("WIDE: the lane at dawn; CLOSE ON INSET: Omar slides an envelope through the slot."), "WIDE: the lane at dawn; Omar slides an envelope through the slot.");
  assert.equal(sp.noInset("Omar reads the letter."), "Omar reads the letter.");
  assert.ok(sw.badgeNote(["a navy shirt with a name badge"], ["Omar"]).endsWith("never \"Omar\"."));
  assert.equal(sw.badgeNote(["a navy shirt"], ["Omar"]), "");
  assert.equal(sw.withLegs("a navy short-sleeved clerk shirt"), "a navy short-sleeved clerk shirt, with plain dark trousers");
  assert.equal(sw.withLegs("navy scrubs"), "navy scrubs");
  assert.equal(sw.withLegs("a light blue postal uniform shirt"), "a light blue postal uniform shirt, with plain dark trousers");
  const { TOLD_ONE_VIEW } = await import("../app/lib/natural-lines.ts");
  assert.ok(TOLD_ONE_VIEW.startsWith("ONE VIEW A PICTURE"));
  const n = src("../app/lib/narrated-story.server.ts");
  assert.ok(n.includes("const lookAt = async (got: string): Promise<StoryCheck | null> => { const c = await lookAtAll(got);") && n.includes("...(placeMiss ? { placeOff: true } : {}), ...(markMiss ? { realMark: true } : {}), ...(studioMiss ? { studio: true } : {}), ...(walkStare.length && !c.lens?.length ? { lens: walkStare } : {}) } : c; };"));
  assert.ok(n.includes("anthropicVision(storyPlacePrompt(`${place.name}: ${place.look}`), [pic, placeUrl]"));
  assert.ok(n.includes("notes.push(backNote(c.name,") && n.includes("const badge = badgeNote("));
});

test("Mystery re-run 12-14: no real logo (words, picture, check), a walker looks where they go, an empty house may look run-down, age holds, the check counts profile, cap colours and this scene's clothes", async () => {
  const sw = await import("../app/lib/story-wardrobe.ts");
  const sp = await import("../app/lib/story-picture.ts");
  assert.equal(sw.noRealOrgs("a navy USPS uniform shirt with the U.S. Postal Service eagle"), "a navy postal uniform shirt");
  assert.equal(sw.noRealOrgs("a FedEx van and an NYPD cruiser"), "a delivery van and a police cruiser");
  assert.equal(sw.noRealOrgs("the Amazon rainforest and a subway platform"), "the Amazon rainforest and a subway platform");
  assert.equal(sw.storyWardrobe({ name: "Omar", entry: "a navy USPS uniform shirt", scenes: [{ words: "Omar", in: true }] })[0]?.worn, "a navy work shirt", "the organisation kind goes at the first draw too (run 4)");
  assert.ok(sp.NO_REAL_MARKS.includes("no real company's, service's, police force's"));
  assert.equal(sp.parseStoryMarks('{"marks":"an eagle emblem","real":true}'), true);
  assert.equal(sp.storyFaults({ seen: [true], panels: false, realMark: true }), 4);
  assert.equal(sp.faultTier({ seen: [true], panels: false, realMark: true }), "hard");
  assert.ok(sp.storyFix({ seen: [true], panels: false, realMark: true }, []).includes("REAL organisation's logo"));
  assert.ok(sp.eyelineNote("walk", "WALKING: Omar walks a quiet street carrying letters, pausing at the mailbox on the corner.", ["Omar"]).includes("Omar's eyes are ON the mailbox on the corner, where they are going"));
  assert.ok(sp.eyelineNote("walk", "WALKING: Omar strides toward the camera down the hall.", ["Omar"]).includes("looks ahead to where they are going, past the camera"));
  assert.ok(sp.wornAsked("WIDE: the yellow house at the end of the lane", "", "A postman notices one house gets a letter every day, though nobody has lived there for years."));
  assert.ok(!sp.wornAsked("WIDE: the yellow house at the end of the lane", "", "A postman delivers to a busy family home."));
  assert.equal(sw.ageHeld("Mei", sw.ageOf("a woman in her thirties, slim")), "Mei is in her thirties in this picture as in every other — near or far, small or large in the frame, never drawn younger or older.");
  const q = sp.storyCastPrompt(1, [], [{ hat: "a trucker cap", build: "heavyset", worn: "a blue shirt" }]);
  assert.ok(q.includes("a face in PROFILE counts as seen") && q.includes("So is a cap or hat of another kind or other colours.") && q.includes("a jacket for a shirt"));
  const n = src("../app/lib/narrated-story.server.ts");
  assert.ok(n.includes("const eyeNote = (stareHere || cam === \"walk\") && here.length ?") && n.includes("notes.push(NO_REAL_MARKS);") && n.includes("anthropicVision(storyMarksPrompt(), [pic]"));
  assert.ok(n.includes("if (g && castRead.length) g.read = (castRead.map("));
  assert.ok(src("../app/lib/film-engine.server.ts").includes("if (narrated) list = list.map((s) => ({ ...s, visual: genericWorn(noRealOrgs(s.visual)) }));"));
});

test("Mystery run 3 (12-14): the place is real and full size, never a model; inside an outside-sheeted place passes; a logo fault turns the outfit plain, then one edit; a habitual night is not this hour; TOGETHER shows both faces", async () => {
  const sp = await import("../app/lib/story-picture.ts");
  assert.ok(sp.PLACE_FULL_SIZE.startsWith("The sheet shows WHAT the place looks like, never HOW it is shown — never a model, a miniature, a print, a backdrop, a studio floor or a plain ground"));
  assert.ok(sp.PLACE_FULL_SIZE.includes("here it is the REAL place at full size") && !sp.PLACE_FULL_SIZE.includes("scale model on a table"));
  const sheet = sp.placeSheetPrompt({ name: "the house", look: "a small yellow house" }, "mystery");
  assert.ok(sheet.includes("not a photographed print or page, no desk, no table, no lamp") && !sheet.includes("scale model"));
  const q = sp.storyPlacePrompt("the house: a small yellow house");
  assert.ok(q.includes("INSIDE AND OUTSIDE: when the first image shows the place from INSIDE and the sheet shows its OUTSIDE (or the reverse), it is the same place — true") && q.includes("\"model\": true or false"));
  assert.deepEqual(sp.parseStoryPlace('{"sheet":"a yellow house","here":"a model on a white floor","same":true,"model":true}'), { model: true, same: true, sheet: "a yellow house", here: "a model on a white floor" });
  assert.equal(sp.storyFaults({ seen: [true], panels: false, studio: true }), 4);
  assert.ok(sp.storyFix({ seen: [true], panels: false, studio: true }, []).includes("draw the REAL place at full size in its real surroundings"));
  assert.equal(sp.plainWorn("a navy-blue postal uniform shirt, matching shorts, a brown leather satchel strap and black shoes"), "a navy-blue plain work shirt, matching shorts, a brown leather satchel strap and black shoes — the shirt's chest and sleeves completely plain fabric: no patch, badge, emblem, eagle or lettering anywhere");
  assert.ok(sp.plainWorn("a postal service shirt with an eagle patch, postal shorts").startsWith("a plain work shirt, plain work shorts"));
  assert.ok(sp.storyMarksEdit.startsWith("Edit this picture: take every logo") && sp.storyMarksEdit.includes("Change NOTHING else"));
  const { nightSetting } = await import("../app/lib/acted-staging.ts");
  const night = (said: string) => sp.storyNight({ words: "INSIDE: the front hallway of the yellow house, rain on the glass.", said }, nightSetting);
  assert.equal(night("He kept returning each night to the empty house."), false);
  assert.equal(night("That night he stood in the empty hall."), true, "this night is still night");
  assert.ok(sp.BOTH_FACES.startsWith("TOGETHER: BOTH of them are seen"));
  const n = src("../app/lib/narrated-story.server.ts");
  assert.ok(n.includes("if (cam === \"two\" && here.filter((c) => (c.kind || \"person\") === \"person\").length >= 2) notes.push(BOTH_FACES);"));
  assert.ok(n.includes("if (seenAs!.realMark && wardrobeOn) here.forEach((c) => { const w = wornIn(c.name, i).worn;"));
  assert.ok(n.includes("if (!img && best?.check.realMark && process.env.STORY_MARKS_EDIT !== \"off\") {") && n.includes("prompt: storyMarksEdit"));
});

/* 2026-12-14 — Mystery run 4 leftovers (TEST: stock cast DANIEL). */
import { genericWorn } from "../app/lib/story-wardrobe.ts";
import { insideView, parseStoryNear, storyMarksPrompt } from "../app/lib/story-picture.ts";

test("an organisation's kind on a garment goes at the FIRST draw — the bag that says the job stays", () => {
  assert.equal(genericWorn("a navy-blue postal-service short-sleeved shirt"), "a navy-blue short-sleeved work shirt");
  assert.equal(genericWorn("a postal uniform, navy trousers and a brown leather mail satchel"), "a work uniform, navy trousers and a brown leather mail satchel");
  assert.equal(genericWorn("a grey courier jacket over a hoodie"), "a grey work jacket over a hoodie");
  assert.equal(genericWorn("a dark blue police uniform"), "a dark blue police uniform", "police, fire, security left as they are");
  assert.equal(genericWorn("a brown leather mail satchel over one shoulder"), "a brown leather mail satchel over one shoulder");
  const d = storyWardrobe({ name: "Daniel", entry: "Daniel: a navy-blue postal-service short-sleeved shirt, grey trousers", scenes: [{ words: "WALKING: Daniel strides up the path, letter held out", in: true }] });
  assert.ok(!/postal/i.test(d[0]?.worn || ""), d[0]?.worn);
  assert.equal(roleOutfit("Daniel, a postman, brings a letter to the empty house.")?.worn.includes("patch"), false, "the table's postman has no patch");
  assert.ok(src("../app/lib/film-engine.server.ts").includes("visual: genericWorn(noRealOrgs(s.visual))"));
});

test("the last-resort logo edit is on the page's record whatever happened, and runs past a spent purse", () => {
  const n = src("../app/lib/narrated-story.server.ts");
  const block = n.slice(n.indexOf("if (!img && best?.check.realMark && process.env.STORY_MARKS_EDIT !== \"off\")"));
  assert.ok(!/spendRedraw/.test(block.slice(0, block.indexOf("// A PICTURE STILL BANDED"))), "the edit never asks the purse");
  assert.ok(n.includes('goesOut[i]!.edited = !edited ? "no picture came back" : still === false ? "kept" : "still marked";'));
  assert.ok(n.includes('goesOut[i]!.edited = "failed";'));
  assert.ok(n.includes('goesOut[i]!.edited = "off — kept and flagged";'));
  assert.ok(n.includes("goesOut[i]!.then = then.slice(0, 200);"));
  assert.ok(src("../app/lib/narrated-core.ts").includes("edited?: string }"));
});

test("a WALKING figure NEAR the camera who stares counts; a small far walker does not", () => {
  assert.equal(parseStoryNear('{"marks": "none", "real": false, "near": true}'), true);
  assert.equal(parseStoryNear('{"marks": "none", "real": false, "near": false}'), false);
  assert.equal(parseStoryNear('{"marks": "none", "real": false}'), null, "an old answer: nothing counted");
  assert.ok(storyMarksPrompt().includes('"near": true or false'));
  const n = src("../app/lib/narrated-story.server.ts");
  assert.ok(n.includes('walkStare = cam === "walk" && parseStoryNear(String(marksRaw || "")) === true ? parseStoryLens(String(extrasRaw || "")) || [] : [];'));
  assert.ok(n.includes("...(walkStare.length && !c.lens?.length ? { lens: walkStare } : {})"));
});

test("seen from inside a sheeted place, its windows show its surroundings, never itself", () => {
  const p = "the pale green house";
  assert.match(insideView(p, "Inside the hallway, Daniel turns the letter over by the window"), /never the pale green house itself/);
  assert.match(insideView(p, "In the kitchen, MEI listens at the back door"), /SURROUNDINGS/);
  assert.equal(insideView(p, "WALKING: Daniel strides up the path to the pale green house"), "", "outside: nothing said");
  assert.equal(insideView(p, "Inside, MEI watches from the house across the street"), "", "the camera in another building looking at it");
  assert.ok(src("../app/lib/narrated-story.server.ts").includes("const iv = insideView(place.name, written); if (iv) notes.push(iv);"));
});

/* 2026-12-14 — the library Mystery (TEST: stock cast MEI + DANIEL). */
import { AGE_BAND, ageOf, ageYears } from "../app/lib/story-wardrobe.ts";
import { agesOff, eachOther, eyelineNote, overOnce, parseStoryAges, shoulderOf, storyCastPrompt as castAsk, storyFix } from "../app/lib/story-picture.ts";

test("one age per person: read from their look (or the first portrait read), and a picture more than 8 years off fails", () => {
  const mei = "a gentle East Asian woman in her mid twenties with sleek dark hair and a soft smile";
  assert.equal(ageOf(mei), "in her mid twenties", "was bare \"twenties\"");
  assert.equal(ageYears(ageOf(mei)), 25);
  assert.equal(ageYears("in his early thirties"), 32);
  assert.equal(ageYears("middle-aged"), 50);
  assert.equal(ageYears("a 34-year-old"), 34);
  assert.equal(ageYears(""), null);
  assert.equal(AGE_BAND, 8);
  const ages = parseStoryAges('{"seen":[true,true],"ageOwn":[26,41],"ageHere":[40,"44"]}', 2);
  assert.deepEqual(ages, { own: [26, 41], here: [40, 44] });
  assert.deepEqual(agesOff(ages.here, [25, 40], ["MEI", "Daniel"]), [{ k: 0, line: "MEI drawn about 40, not about 25" }]);
  assert.deepEqual(agesOff([20, null], [25, null], ["MEI", "Daniel"]), [], "within the band, or unknown: never judged");
  assert.ok(castAsk(2).includes('"ageHere": [a number or null for each]'));
  assert.match(storyFix({ seen: [false], panels: false, aged: ["MEI drawn about 40, not about 25"] }, ["MEI"]), /AGE: MEI drawn about 40, not about 25/);
  const n = src("../app/lib/narrated-story.server.ts");
  assert.ok(n.includes("const ageAnchor = new Map<string, number>();"));
  assert.ok(n.includes("const own = ageYears(ageOf(h.look)) ?? ages.own[k]; if (own != null) ageAnchor.set(h.name, own);"), "set ONCE per story");
  assert.ok(n.includes("const offK = [...agedWrong, ...builtWrong];") && n.includes("...(offK.length ? { seen: c.seen.map((v, k) => v && !offK.some((x) => x.k === k)) } : {}), ...(agedWrong.length ? { aged: agedWrong.map((x) => x.line) } : {})"));
});

test("over the shoulder: whose shoulder it is is in the picture once; a back plus a front copy is twice", () => {
  const w = "OVER THE SHOULDER: over MEI's shoulder, a woman with pale grey hair returns a book; MEI watches her hands";
  assert.equal(shoulderOf(w, ["MEI", "Daniel"]), "MEI");
  assert.equal(shoulderOf("over the librarian's shoulder", ["MEI"]), "");
  assert.match(overOnce("MEI"), /MEI is in this picture ONCE — from BEHIND/);
  assert.match(overOnce("MEI"), /the one facing us is the OTHER person/);
  assert.ok(castAsk(1).includes("One of them seen from BEHIND (a back and shoulder at the frame's edge) AND a person facing the camera with the same hair and the same clothes is that character TWICE."));
  assert.ok(src("../app/lib/narrated-story.server.ts").includes('if (cam === "over") { const sh = shoulderOf(written, here.map((c) => c.name)); if (sh) notes.push(overOnce(sh)); }'));
});

test("TOGETHER, facing each other: each one's eyes are on the other, first time and after a stare", () => {
  const w = "TOGETHER: Daniel and Mei facing each other across the returns desk";
  assert.equal(eyelineNote("two", w, ["Daniel", "MEI"]), "WHERE THEY LOOK: Daniel's eyes are ON MEI; MEI's eyes are ON Daniel — they look at EACH OTHER, each face three-quarter toward the camera's side, never into the lens.");
  assert.equal(eachOther("two", w, ["Daniel", "MEI"], "MEI"), "Daniel");
  assert.equal(eachOther("close", "CLOSE: MEI reads the folded page", ["Daniel", "MEI"], "MEI"), "");
  assert.match(eyelineNote("close", "CLOSE: MEI's eyes on the folded page", ["Daniel", "MEI"]), /MEI's eyes are ON the folded page/);
  assert.ok(src("../app/lib/narrated-story.server.ts").includes("eyelineLine(n, eachOther(cam, written, here.map((c) => c.name), n) || eyeTarget("));
});

/* 2026-12-14 — the Comedy run (TEST: stock cast DANIEL + OMAR): one key object, one description. */
import { keyObjectOf, objectIn, objectNote, TOLD_KEY_OBJECT, TOLD_WORDS_HEARD, TOLD_NO_READOUT as NO_READOUT } from "../app/lib/natural-lines.ts";
import { faultTier, parseStoryObject, storyExtrasPrompt, storyFaults, storyPlacePrompt } from "../app/lib/story-picture.ts";

test("the story's one key object: asked of the writer, said word for word where it is shown, looked for — a SOFT fault, once", () => {
  const k = keyObjectOf("the cake slice — one slice of white birthday cake with blue icing in a small clear plastic takeaway box with a snap lid");
  assert.deepEqual(k, { name: "the cake slice", look: "one slice of white birthday cake with blue icing in a small clear plastic takeaway box with a snap lid" });
  assert.equal(keyObjectOf(""), null);
  assert.equal(keyObjectOf("KEY OBJECT: the letter: a cream envelope sealed with red wax")?.name, "the letter");
  assert.equal(objectIn(k!.name, "CLOSE: OMAR lifts the lid off the cake slice"), true);
  assert.equal(objectIn(k!.name, "WIDE: the office kitchen, Daniel at the fridge with two slices"), true);
  assert.equal(objectIn(k!.name, "WIDE: the office kitchen at noon"), false);
  assert.match(objectNote(k!), /^THE KEY OBJECT, THE SAME OBJECT IN EVERY SCENE: the cake slice is one slice of white birthday cake .* only its state may differ here/);
  assert.match(TOLD_KEY_OBJECT, /"keyObject"/);
  assert.match(TOLD_WORDS_HEARD, /the CAPTION says them; the VISUAL shows the thing they are on/);
  assert.match(NO_READOUT, /what it says is told by the CAPTION, never drawn/);
  // the look: one more field in the extras answer only when the scene shows it
  const plain = storyExtrasPrompt("WIDE: the office kitchen", ["Daniel: a man"]);
  const asked = storyExtrasPrompt("CLOSE: OMAR opens the cake slice", ["OMAR: a man"], "the cake slice: one slice of white cake in a clear box");
  assert.ok(!plain.includes('"object"'));
  assert.ok(asked.endsWith(', "object": true, false or null}.') && asked.includes("Then, about THE KEY OBJECT — the cake slice: one slice of white cake in a clear box"));
  assert.equal(parseStoryObject('{"people": [], "object": false}'), false);
  assert.equal(parseStoryObject('{"people": []}'), null);
  // SOFT: one point, redrawn only while the purse lasts — and only on its first finding (narrated-story → objectFlags)
  assert.equal(storyFaults({ seen: [true], panels: false, objectOff: true }), 1);
  assert.equal(faultTier({ seen: [true], panels: false, objectOff: true }), "soft");
  const n = src("../app/lib/narrated-story.server.ts");
  assert.ok(n.includes("const objNow = !!c && objectMiss && objectFlags++ === 0;"));
  assert.ok(n.includes("if (objHere) notes.push(objectNote(objHere));"));
  const f = src("../app/lib/film-engine.server.ts");
  assert.ok(f.includes("`${TOLD_KEY_OBJECT}\\n` + `${TOLD_WORDS_HEARD}\\n` +") && f.includes("keyObject: { type: \"string\" },") && f.includes("...(ageNote ? { ageFit: ageNote } : {}), ...(keyObject ? { keyObject } : {}), musicMood:"));
});

test("the place check: a tint is not another place when layout and fixtures match", () => {
  const q = storyPlacePrompt("the office kitchen: a small white office kitchen");
  assert.ok(q.includes("So is a small difference of TINT — beige against white"));
  assert.ok(q.includes("clearly other colours of walls, shutters or door (green against white, red against blue)"));
});

/* 2026-12-14 — the Romance run (TEST: stock cast DANIEL + MEI): build at any distance, hair worn one way, a reflection is the person. */
import { buildClass, buildHeld, buildsOff, hairHeld, parseStoryBuilds, storyPeopleSeen } from "../app/lib/story-picture.ts";

test("build: said first and plain at any distance, answered by the check for each, and a lean drawing of a heavy-set man fails", () => {
  const daniel = "a man in his mid-thirties, heavy-set build, fair skin, short brown hair, a full brown beard — on their head: a cream-fronted trucker cap";
  assert.equal(buildClass("heavy-set"), "heavy");
  assert.equal(buildClass("slim"), "lean");
  assert.equal(buildClass("average build"), "");
  assert.equal(buildHeld("Daniel", daniel), "Daniel is a heavy-set, broad, thick-waisted man — draw his full weight at any distance, near or far, small or large in the frame, never slimmer.");
  assert.equal(buildHeld("MEI", "a gentle East Asian woman in her mid twenties with sleek dark hair"), "", "no build said: nothing");
  assert.deepEqual(parseStoryBuilds('{"buildHere": ["lean", "unclear"]}', 2), ["lean", null]);
  assert.deepEqual(buildsOff(["lean", "lean"], [daniel, "a slim woman"], ["Daniel", "MEI"]), [{ k: 0, line: "Daniel drawn lean, not heavy-set" }]);
  assert.deepEqual(buildsOff(["average", null], [daniel, ""], ["Daniel", "MEI"]), [], "average or unclear: never judged");
  const q = castAsk(2);
  assert.ok(q.includes("A clearly different BUILD — a heavy-set, broad person drawn lean or slim, or a slim one drawn heavy — is false at ANY distance, small or large in the frame, face seen or not."));
  assert.ok(q.includes('"buildHere": ["heavy", "average", "lean" or "unclear" for each]'));
  assert.match(storyFix({ seen: [false], panels: false, built: ["Daniel drawn lean, not heavy-set"] }, ["Daniel"]), /BUILD: Daniel drawn lean, not heavy-set/);
  const n = src("../app/lib/narrated-story.server.ts");
  assert.ok(n.includes("const b = buildHeld(c.name, c.look); if (b) notes.push(b);"));
  // the best of the goes is kept — the lowest weight, an earlier go on a tie (never simply the last)
  assert.ok(n.includes("if (!best || faults < best.faults) best = { img: got, faults, check: seenAs! };"));
});

test("hair is worn one way in every scene unless the words change it; a reflection is the person again; the key object is on the trace", () => {
  assert.equal(hairHeld("MEI", "a gentle East Asian woman", "WIDE: MEI wipes the café counter"), "MEI's hair is worn exactly as in her own reference picture — the same style (loose, tied back, a ponytail, a bun, braids), length and parting in every scene.");
  assert.equal(hairHeld("MEI", "a woman", "CLOSE: MEI lets her hair down in the rain"), "");
  assert.ok(castAsk(1).includes("say how their hair is WORN (loose, a ponytail, a bun, braids)"));
  assert.ok(storyExtrasPrompt("OVER THE SHOULDER: over MEI's shoulder, Daniel at the glass door").includes("a person's reflection in a glass door, a window or a mirror is THAT person again, never somebody else, and never counts"));
  assert.equal(storyPeopleSeen('{"people": ["a man at the door", "  his reflection in the glass "], "uninvited": true}'), "a man at the door; his reflection in the glass");
  const n = src("../app/lib/narrated-story.server.ts");
  assert.ok(n.includes("if (c?.extra && extraSaw) goesOut[i]?.why.push(`the extras look saw: ${extraSaw}`);"));
  assert.ok(n.includes('timing.key = String(treatment.keyObject || "");'));
  assert.ok(src("../app/lib/film-engine.server.ts").includes('required: [...TREATMENT_SCHEMA.required, "places", "keyObject"]'));
  assert.ok(src("../app/routes/web.film.tsx").includes('if (places) (places as Record<string, unknown>).key = tr0?.keyObject || "";'));
});

/* 2026-12-14 — the Romance's scene 2: a person only SPOKEN OF is not asked for. */
import { presentIn as presentInScene, sceneCast as castOfScene } from "../app/lib/narrated-core.ts";

test("a scene's cast is who its words put in it — never somebody only spoken of by a thing of theirs", () => {
  const v = "CLOSE: MEI, behind the tiled counter, holds up the red umbrella Daniel keeps leaving";
  assert.deepEqual(castOfScene(v, ["Daniel", "MEI"], []).picked, [1], "MEI alone");
  assert.equal(presentInScene("Daniel", "CLOSE: MEI holds up the umbrella left behind by Daniel"), false);
  assert.equal(presentInScene("Daniel", "CLOSE: MEI holds Daniel's red umbrella"), false);
  assert.equal(presentInScene("Daniel", "CLOSE: MEI hands the umbrella to Daniel"), true);
  assert.equal(presentInScene("Daniel", "At the door Daniel smiles"), true);
  assert.equal(presentInScene("Daniel", "WALKING: Daniel strides in out of the rain"), true);
});

test("a room's sheet is photographed from inside it, and a cut-away room in a scene is a model", () => {
  const sp = src("../app/lib/story-picture.ts");
  assert.ok(sp.includes("A ROOM, or the inside of a building, is never cut open: each of its views is a photograph taken from INSIDE the real room"));
  assert.ok(sp.includes("never a floor or wall that ENDS in an edge inside the frame with pavement, a backdrop or empty ground beyond it."));
  assert.ok(storyPlacePrompt("the café: a small corner café").includes("A room drawn CUT AWAY counts as a model too"));
});

import { driftPrompt } from "../app/lib/story-motion.ts";
test("the look at a clip sees a frame just after its start too — somebody there only for its first seconds counts", () => {
  const srv = src("../app/lib/story-motion.server.ts");
  assert.ok(srv.includes('(await runFfmpeg(["-y", "-ss", "0.6", "-i", clip, "-frames:v", "1", "-q:v", "3", earlyAt])).status === 0'));
  assert.ok(srv.includes("...(early ? [`${base}/renders/${earlyName}`] : []), ...(middle ? [`${base}/renders/${midName}`] : [])"));
  const q = driftPrompt({ middle: true, early: true });
  assert.ok(q.startsWith("The FIRST image is a still picture from a film. The SECOND image is a frame from just after the START of the same shot, the THIRD a frame from its MIDDLE, and the FOURTH its LAST frame"));
  assert.ok(q.includes("even when they are gone again by the last"));
  assert.ok(driftPrompt({ middle: true }).startsWith("The FIRST image is a still picture from a film. The SECOND image is a frame from the MIDDLE"), "a short clip: as before");
});

/* 2026-12-14 — Start said "≈ 105 tokens" and the story then cost 335: the page quoted a told story on no engine. */
import { filmQuote } from "../app/lib/film-length.ts";
import { storyEngineFor } from "../app/lib/film-engine-costs.ts";

test("the page's told quote with nothing picked is the loader's default (storyEngineFor's) — never the engine-less one", () => {
  const f = src("../app/routes/web.film.tsx");
  assert.ok(f.includes('const toldEngine = toldPicked ?? (storyEngine === "today" && d.storyEngines.length ? undefined : d.storyEngineDefault || undefined);'));
  assert.equal(filmQuote({ way: "narrated", scenes: 3 }).tokens, 105, "what an engine-less quote says — what Start showed");
  assert.equal(filmQuote({ way: "narrated", scenes: 3, engine: storyEngineFor({ admin: false, env: {} })?.id }).tokens, 335, "what the action charges");
});
