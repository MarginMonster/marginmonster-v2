/* THE REVIEW OF THE REVIEW (2026-12-01) — what an adversarial read of the "Nine, She Never Sleeps" fixes found that would
 * have made a paid film come out wrong, each held here:
 *   · a story that HAS its people on the ground (a campfire, somebody lying on the floor) was stood up by the posture gate;
 *   · the writer's unmarked insert inside a one-person place cost the place its "solo";
 *   · "the fire alarm panel" that reads a number was drawn as a clock, and a wristwatch as a wall clock;
 *   · a small child's cartoon was told one of its endings is "the scare";
 *   · a writer was told one of the two may go off alone in a film the engine never films that way (a creature chosen);
 *   · a long horror film with three people chosen made the third PERSON the film's thing;
 *   · a one-person place could be re-anchored with both photos, be drawn anew after a restart, and be told "Both faces".
 * Fixtures use the stock cast only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { digitalRead, figureEntryOf, namedFigure, soloPlaces } from "../app/lib/acted-grammar.ts";
import { REVEAL_FAR_FACES, REVEAL_FAR_SAME, REVEAL_FAR_WHERE, REVEAL_PICTURE_MAX, SEATED_NOTE, STANDS_NOTE, postureNote, revealPicture, storyIsLow, storyOnGround } from "../app/lib/acted-staging.ts";
import { storySize } from "../app/lib/film-length.ts";

const read = (p: string) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");

test("posture: a story that has somebody ON THE GROUND is not stood up, and its picture is not sent back", () => {
  const camp = { where: "a small campsite by a lake at night", scene: "MEI and OMAR sit cross-legged on the ground by the campfire, a kettle between them." };
  assert.equal(storyIsLow(camp.where, camp.scene), false, "LOW_POSE has no sitting in it — which is why this needed saying");
  assert.equal(storyOnGround(camp.where, camp.scene), true);
  assert.equal(storyOnGround("a motel room", "RAJ lies on the floor beside the bed, one arm over his eyes."), true);
  assert.equal(storyOnGround("a beach at dusk", "VALENTINA sits down on the sand and pulls her knees up."), true);
  assert.equal(storyOnGround("a clearing in the woods", "OMAR feeds a branch to the fire while MEI watches the trees, both close around the campfire."), true);
  // …and a seat is a seat: none of these is "on the ground"
  assert.equal(storyOnGround("a dim hospital ward corridor at night", "VALENTINA stops at the door of room nine while OMAR checks a chart."), false);
  assert.equal(storyOnGround("a hospital waiting room", "MEI sits on the bench by the window while RAJ stands at the desk."), false);
  assert.equal(storyOnGround("a ward room", "VALENTINA sits down on the edge of the bed."), false);
  // …and a THING on the floor is nobody: none of these may switch the look off for a corridor (the repair pass, 2026-12-01)
  assert.equal(storyOnGround("a dim hospital ward corridor at night", "The chart drops to the floor and OMAR does not pick it up."), false);
  assert.equal(storyOnGround("a ward room", "A folded note lies on the floor beside the bed."), false);
  assert.equal(storyOnGround("a child's bedroom", "A doll sits on the rug, facing the door."), false);
  assert.equal(storyOnGround("a ward room", "VALENTINA lays the blanket on the floor."), false);
  assert.equal(storyOnGround("an old house, the front room", "MEI stands by the fire while RAJ locks the door."), false, "a hearth is stood at");
  assert.equal(storyOnGround("a motel room", "Lying on the floor, RAJ stares up at the ceiling."), true, "a sentence that opens on the verb is read whole");
  assert.equal(storyOnGround("a beach at dusk", "The two sit on the sand, shoes off."), true);
  assert.equal(postureNote({ staging: "depth", where: "a dim hospital ward corridor at night", scene: "The chart drops to the floor and OMAR does not pick it up." }), STANDS_NOTE);
  // the note said to the place's picture: nothing where the story has them on the ground — never "SITS on a real seat"
  assert.equal(postureNote({ staging: "levels", ...camp }), "");
  assert.equal(postureNote({ staging: "depth", ...camp, stand: true }), "", "…and never stood up after a look");
  assert.equal(postureNote({ staging: "levels", where: "a hospital waiting room", scene: "MEI sits on the bench by the window while RAJ stands at the desk." }), SEATED_NOTE);
  assert.equal(postureNote({ staging: "depth", where: "a dim hospital ward corridor at night", scene: "VALENTINA stops at the door of room nine." }), STANDS_NOTE);
  // the gate itself is off for such a place
  const eng = read("app/lib/film-dialogue.server.ts");
  assert.ok(eng.includes("&& !storyOnGround(whereAt[i], ...treatment.scenes.filter((_, j) => locKeyAt(j) === locKeyAt(i)).map((s) => s.visual));"));
});

test("a one-person place: an unmarked INSERT inside it does not cost it its solo — and nothing else is loosened", () => {
  const places = ["corridor", "corridor", "room nine", "room nine", "room nine", "corridor", "corridor"];
  const leads = ["VALENTINA", "OMAR", "VALENTINA", null, "VALENTINA", "OMAR", null];
  const solos = ["", "", "VALENTINA", "", "VALENTINA", "", ""];
  const empty = [false, false, false, true, false, false, false];
  assert.deepEqual(soloPlaces({ pair: ["VALENTINA", "OMAR"], places, leads, solos }), {}, "an unmarked shot with somebody in it: not a solo place");
  assert.deepEqual(soloPlaces({ pair: ["VALENTINA", "OMAR"], places, leads, solos, empty }), { "room nine": "VALENTINA" }, "the unmarked shot is an insert: nobody is in it");
  // an insert marked for the OTHER one still says no
  assert.deepEqual(soloPlaces({ pair: ["VALENTINA", "OMAR"], places, leads, solos: ["", "", "VALENTINA", "OMAR", "VALENTINA", "", ""], empty }), {});
  // a place of nothing but unmarked inserts is nobody's
  assert.deepEqual(soloPlaces({ pair: ["VALENTINA", "OMAR"], places: ["a", "b", "c"], leads: ["VALENTINA", null, "OMAR"], solos: ["", "", ""], empty: [false, true, false] }), {});
  const eng = read("app/lib/film-dialogue.server.ts");
  assert.ok(eng.includes("empty: scenesArr.map((s) => beatOf(s) === \"insert\") })"));
});

test("what is read: an alarm PANEL is no clock; a watch stays a watch; a wall clock is the red-digit clock as before", () => {
  assert.equal(digitalRead("the fire alarm panel by the door", "9"), null);
  const clock = digitalRead("the wall clock above the ward desk", "2:28");
  assert.ok(clock?.thing.startsWith("a DIGITAL clock with large red LED digits above the ward desk") && clock.says.includes("read exactly 2:28"));
  assert.ok(digitalRead("the alarm clock on the nightstand", "3:07")?.thing.startsWith("a DIGITAL clock with large red LED digits on the nightstand"));
  const watch = digitalRead("the watch on her wrist", "2:30");
  assert.ok(watch?.thing.startsWith("a DIGITAL wristwatch on her wrist") && watch.thing.includes("never a watch face with hands") && !watch.thing.includes("clock"));
  assert.ok(watch?.says.includes("read exactly 2:30") && watch.says.includes("and a colon"));
  assert.equal(digitalRead("the watch on her wrist", "2:31")?.thing, watch?.thing, "a motif that comes back changed is the same object");
});

test("a film for small children is told its size with no scare in the words", () => {
  for (const n of [4, 7, 13]) {
    const small = storySize(n, { small: true });
    assert.ok(small.startsWith("THE LENGTH IS THE STORY'S SIZE") && !/scare/i.test(small), `${n} shots`);
    assert.ok(small.includes("BEGINS, TURNS and LANDS ITS ENDING"));
  }
  assert.ok(storySize(4, { small: true }).includes("one happy surprise"));
  assert.ok(storySize(4).includes("the punch line, the scare"), "every other film: as it was");
  assert.ok(storySize(13, { small: true, long: true }).includes("The PLAN carries this"));
  const eng = read("app/lib/film-engine.server.ts");
  // (…and each SCENE of a long one its scene's size, in the same words with no scare — film-length.ts → sceneSize, the writer lab, round 3)
  // (…its names said whole with ACTED_NAME_FORMS — the sixth review, tests/acted-writer-words.test.ts)
  // (RAISED ON PURPOSE — the owner, 2026-12-06: 'millions of films … all realms' — overfit audit §3.8; it was `names: part !== "plan"`
  //  — a kids' cartoon was told names are rarely spoken, where toddlers learn who is who by hearing them)
  assert.ok(eng.includes("if (tmpl.childSafe) return reviewBrief({ size: part === \"plan\" || !part ? storySize(filmShots, { small: true, long: part === \"plan\" }) : sizeOfScene(part, true), names: false, nameForms });"));
});

test("the writer is told one may go off alone only in a film the engine films that way; a chosen person is never the figure", () => {
  const eng = read("app/lib/film-engine.server.ts");
  assert.ok(eng.includes("const twoOnly = grammarPeople.length <= 2 && !picked.some((c) => c.kind === \"cartoon\");"), "(12-17: a creature film may send one somewhere alone)");
  // (the rule — after the two; with more than two chosen, the first that is none of them; never an animal — is one function
  //  since 2026-12-01, read the same way by a long film's scenes and its held ending: acted-grammar.ts → figureEntryOf)
  // (…an animal only when the idea fears it and the last shot shows it: the repair pass, 2026-12-01)
  assert.ok(eng.includes("const thirdName = headOf(figureEntryOf(cast || [], castChosen.map((c) => c.name), { ending: list[list.length - 1]?.visual, idea: topic }));"));
  assert.equal(figureEntryOf(["OMAR, a night porter", "VALENTINA, a nurse", "RAJ, a doctor", "the old patient in bed nine, a thin woman"], ["OMAR", "VALENTINA", "RAJ"]), "the old patient in bed nine, a thin woman");
  assert.equal(figureEntryOf(["OMAR, a night porter", "VALENTINA, a nurse", "RAJ, a doctor"], ["OMAR", "VALENTINA", "RAJ"]), "", "nobody the maker chose");
  // the engine's side of the same: nobody the maker chose is the story's own figure
  const cast = ["OMAR, a night porter", "VALENTINA, a nurse", "RAJ, a doctor", "the old patient in bed nine, a thin woman in a hospital gown"];
  assert.equal(namedFigure({ figure: "RAJ", cast, speakers: ["OMAR", "VALENTINA", "RAJ"] }), null);
  assert.equal(namedFigure({ figure: "the old patient in bed nine", cast, speakers: ["OMAR", "VALENTINA", "RAJ"] })?.entry, cast[3]);
  const film = read("app/lib/film-dialogue.server.ts");
  // (…the people with a PHOTO — round 6, fix 7: a faceless row of the script's own figure never hides it; ACTED_NAMED_FIGURE=old: as before)
  assert.ok(film.includes("namedFigure({ figure: figureSaid, cast: treatment.cast, speakers: namedFigureOn() ? [spkA, spkB, ...allSpeakers, ...castActors.filter((c) => c.role !== \"threat\" && !!c.faceUrl).map((c) => c.name)] : [spkA, spkB, ...allSpeakers, ...peopleNames] })"));
});

test("the far reveal is ONE build — the reveal's own: coherent, inside what both editors read, a chosen creature too", () => {
  const sides = [{ name: "VALENTINA", side: "left" }, { name: "OMAR", side: "right" }];
  const state = "The door of room nine stands open. The bed in room nine is empty, its sheets flat. A folded note lies on the desk. The corridor light at the far end is out. The chart hangs from its hook by the door.";
  const mood = "Faces tense, tired, lit by the cold ceiling strip; nobody is at ease in this place, and every look goes to the dark.";
  const own = { moment: "At the far end of the corridor the old patient stands barefoot in her gown, watching them.", sides, seen: "the old patient in bed nine, in a pale hospital gown", ref: "figure" as const, mood, state };
  const far = revealPicture({ ...own, far: true });
  assert.ok(far.includes(REVEAL_FAR_WHERE) && far.includes(REVEAL_FAR_FACES));
  // the sentences the old second build left beside "FAR": the dimmed light around the two, the close figure, the drained faces
  for (const not of ["deep shadow has crept in around them", "close behind", "Both have frozen where they stand", "now close behind them"]) assert.ok(!far.includes(not), not);
  assert.ok(far.includes("that exact figure, the same face, hair and clothes — far off;"), "its picture is bound as a far-off one");
  assert.ok(far.length <= REVEAL_PICTURE_MAX, `${far.length}`);
  // the place's picture already has it far off: it IS that one — never "gone from there … now close behind them"
  const away = revealPicture({ ...own, ref: "scene", away: true, far: true });
  assert.ok(away.includes(REVEAL_FAR_SAME) && !away.includes("is gone from there") && away.length <= REVEAL_PICTURE_MAX);
  // a creature the maker chose: far too, its own picture said last and never cut off
  const howl = revealPicture({ moment: "HOWL stands at the far end of the corridor, head lowered, watching them.", sides, creature: true, ref: "creature", name: "HOWL", mood, state, far: true });
  assert.ok(howl.includes(REVEAL_FAR_WHERE) && howl.length <= REVEAL_PICTURE_MAX, `${howl.length}`);
  assert.ok(howl.endsWith("drawn INTO the first picture the way this says, far off; everything else in the first picture stays exactly as it is."));
  // without `far` (ACTED_GRAMMAR=off, every film before): word for word as it was
  assert.ok(revealPicture(own).includes("In the dark close behind OMAR, the one on the right, well inside the picture, ") && !revealPicture(own).includes(REVEAL_FAR_WHERE));
  // the engine asks for it that way, and the grammar's own rewrite is gone
  const eng = read("app/lib/film-dialogue.server.ts");
  // (round 12's repair: …with `awayPosed` handed on beside it — unset, the same object as before)
  // (RAISED ON PURPOSE — the owner, 2026-12-06: "millions of films … all realms" — overfit audit §4.5; it was
  //  `grammar.restraint && !o.plain ?` — every horror ending far, small and pale, "right behind her" and a picked monster too)
  assert.ok(eng.includes("(unseenEnding ? \"\" : revealPictureOf({ ...(grammar.restraint && !o.plain && !revealNear ? { ...o, far: true } : o), ...(revealAwayPosed && o.away ? { awayPosed: revealAwayPosed } : {}) }));"));
  assert.ok(!eng.includes("farReveal(") && !read("app/lib/acted-grammar.ts").includes("export function farReveal"));
});

test("a one-person place in the engine: never re-anchored with both photos, never redrawn over the two's picture, one face told", () => {
  const eng = read("app/lib/film-dialogue.server.ts");
  // carried on from the last frame there — decided BEFORE the new-angle / re-anchor block, which hands over both faces
  const carry = "if (!seedAbs && soloName && master?.url && tr !== \"location\") { seedAbs = abs(prevFrameUrl) || abs(master.url); sinceAnchor++; }";
  assert.ok(eng.includes(carry) && eng.indexOf(carry) < eng.indexOf("} else if (sinceAnchor >= ANCHOR_EVERY || (drawn && i > 0 && (!!prevFrameUrl || tr === \"angle\"))) {"));
  // a restart: the place this film already drew with the two stays theirs (checked before the one-person picture is asked for)
  const kept = "if (soloBy[locKey] && masters[locKey]?.url && !soloMasters[locKey]?.url) {";
  // (UPDATED 2026-12-20, Room Nine: the one-person place's moment is told what a later shot there opens, said shut —
  //  place-state.ts → shutTillOpened; it was `soloMasterFor(locKey, where, action)`: tests/board-cap-door.test.ts)
  assert.ok(eng.includes(kept) && eng.indexOf(kept) < eng.indexOf("const solo = await soloMasterFor(locKey, where, shutNow ? [action, shutNow].filter(Boolean).join(\" \") : action);"));
  // its picture is never "the picture that first showed the thing" when no picture of the thing was bound into it
  assert.ok(eng.includes("if (soloName && !runSolo && !threat && firstShown?.url === master?.url) firstShown = null;"));
  // "Both faces fit this moment" is one face there
  assert.ok(eng.includes(".replace(/^Both faces fit this moment/, (m) => (soloName ? \"The face fits this moment\" : m));"));
});
