/* THE SIXTH FILM, WATCHED (2026-12-01, "The Quiet of Bed Nine") — items 4 and 5 of its review.
 * (4) Its last shot jumped back to the two SEATED at the nurses' station with their coffee cups, VALENTINA smiling, one
 *     shot after they stood, frightened, the cups set down: the reveal was an edit of the place's FIRST picture. Now each
 *     place keeps its latest still of the two, and the reveal (and every fresh picture drawn later in the same visit)
 *     starts from it, told it is the very next instant (acted-grammar.ts → placeStillAt, revealFromNow).
 * (5) The note under the pillow was a small, pale-yellow, handwritten note in its insert; held again it was a BLUE card,
 *     then a big yellow sheet. Now a later picture whose ask names it is handed the insert's own picture of it, and a
 *     second insert of it in other words is drawn from the first (thingSeenAgain, motifOf, withThingRef, sameThingNote).
 * Test-drawn from the film's own frames on nano-banana-pro and LOOKED at (scratchpad/picture-round/continuity):
 *   · the reveal drawn into the frame the film had just before it (70.75 s): both still STANDING, his paper in his hand,
 *     her cup on the desk, nobody smiling, the figure small and far off behind the monitors;
 *   · a deed from the station's return frame, "JAMAL holds out the note": asked the old way he held out a WHITE card;
 *     handed the insert, the same small pale-yellow handwritten note;
 *   · his single (twice) and his silent close-up handed it as their third picture, and a second insert of "the crumpled
 *     note in a trembling hand" drawn from the first: pale-yellow handwritten paper each time (asked the old way, his
 *     single held out a WHITE slip). One of the two singles drew another corner of the station — so the thing's picture
 *     goes only to an ask that names it.
 * ACTED_CONTINUITY=off: none of it. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { DRAWN_SHOT_REFS, FEAR_HELD, REVEAL_FROM_NOW, REVEAL_FROM_NOW_SHORT, REVEAL_NOW_FACES, continuityOn, motifOf, namesThing, placeStillAt, placeStillsKept, revealFromNow, sameThingNote, thingHead, thingKey, thingSeenAgain, withThingRef } from "../app/lib/acted-grammar.ts";
import { REVEAL_PICTURE_MAX, revealPicture } from "../app/lib/acted-staging.ts";

const read = (p: string) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const sides = [{ name: "VALENTINA", side: "left" }, { name: "JAMAL", side: "right" }];
const MOOD = "Every living person in it looks tense, wary or afraid — nobody smiles, grins or laughs.";
const MOMENT = "At the far end of the darkened ward behind the nurses' station, the old woman from bed nine stands motionless, watching them.";

test("the switch: on unless ACTED_CONTINUITY=off", () => {
  assert.equal(continuityOn({}), true);
  assert.equal(continuityOn({ ACTED_CONTINUITY: "on" }), true);
  for (const off of ["off", " OFF ", "Off"]) assert.equal(continuityOn({ ACTED_CONTINUITY: off }), false, off);
});

/* ───────── 4 · THE PLACE AS THE FILM LEFT IT ───────── */

test("the latest still of a place is used only in the same visit, before the shot, and newer than anything drawn there", () => {
  const still = { url: "/renders/station-shot-11.jpg", at: 10 };
  // the sixth film: the film came back to the station at shot 9 (index 8); the two stood in shot 11 (index 10); a silent
  // close-up of JAMAL (index 11) handed nothing on; the reveal is index 12
  assert.equal(placeStillAt(still, { i: 12, arrived: 8, drawnAt: -1 }), still.url, "the reveal starts from the frame they stood in");
  assert.equal(placeStillAt(still, { i: 10, arrived: 8, drawnAt: -1 }), "", "never the shot's own still");
  assert.equal(placeStillAt(still, { i: 12, arrived: 11, drawnAt: -1 }), "", "a still of an EARLIER visit: the visit starts from the place's picture, as before");
  assert.equal(placeStillAt(still, { i: 12, arrived: 8, drawnAt: 10 }), "", "a change or a sighting drawn in that same shot: the drawn picture is kept");
  assert.equal(placeStillAt(still, { i: 12, arrived: 8, drawnAt: 9 }), still.url, "…but a still taken AFTER it is newer");
  for (const nothing of [null, undefined, { url: "", at: 3 }, { url: "/x.jpg", at: Number.NaN }]) assert.equal(placeStillAt(nothing as never, { i: 12, arrived: 0, drawnAt: -1 }), "");
});

test("the stills kept on the job are read back only for shots still finished and pictures still on disk", () => {
  const onDisk = (u: string) => u !== "/renders/gone.jpg";
  const raw = JSON.stringify({ station: { url: "/renders/a.jpg", at: 4 }, "room nine": { url: "/renders/b.jpg", at: 7 }, corridor: { url: "/renders/gone.jpg", at: 2 }, bad: { url: 5, at: 1 }, worse: null, odd: { url: "/renders/c.jpg", at: 1.5 } });
  assert.deepEqual(placeStillsKept(raw, { before: 6, onDisk }), { station: { url: "/renders/a.jpg", at: 4 } }, "shot 8 is being made again; the corridor's still is gone");
  assert.deepEqual(placeStillsKept(JSON.parse(raw), { before: 8, onDisk }), { station: { url: "/renders/a.jpg", at: 4 }, "room nine": { url: "/renders/b.jpg", at: 7 } });
  for (const nothing of [null, undefined, "", "not json", "[]", 42]) assert.deepEqual(placeStillsKept(nothing, { before: 9, onDisk }), {}, String(nothing));
});

test("the reveal drawn into that still is told it is the very next instant — right after 'keep both people as they are', inside what both editors read", () => {
  // the sixth film's reveal as the engine asks it (far, the story's own figure's portrait as the second picture)
  const withRef = revealPicture({ moment: MOMENT, mood: MOOD, sides, seen: "", ref: "figure", name: "the old woman from bed nine", far: true });
  const one = revealPicture({ moment: MOMENT, mood: MOOD, sides, seen: "", far: true });
  for (const ask of [withRef, one]) {
    const r = revealFromNow(ask, { afraid: true, max: REVEAL_PICTURE_MAX });
    assert.ok(r.said, "said in some form");
    assert.ok(r.prompt.length <= REVEAL_PICTURE_MAX, `${r.prompt.length} chars`);
    const keep = "with the same faces, hair and clothes.";
    const at = r.prompt.indexOf(keep) + keep.length;
    assert.ok(r.prompt.slice(at).startsWith(` ${r.said === "full" ? REVEAL_FROM_NOW : REVEAL_FROM_NOW_SHORT}`), "said where the editor reads what it keeps");
    assert.ok(r.prompt.replace(r.said === "full" ? ` ${REVEAL_FROM_NOW} ${REVEAL_NOW_FACES}` : ` ${REVEAL_FROM_NOW_SHORT} Nobody smiles.`, "") === ask, "nothing else of the ask changes");
  }
  // the test draw's ask: the one with the portrait is long, so the short words go in
  assert.equal(revealFromNow(withRef, { afraid: true, max: REVEAL_PICTURE_MAX }).said, "short");
  // a short ask takes the whole of it — the faces too (FEAR_HELD: the grammar's own words for a frightened face)
  const roomy = revealFromNow(one, { afraid: true, max: 4000 });
  assert.equal(roomy.said, "full");
  assert.ok(roomy.prompt.includes(REVEAL_FROM_NOW) && roomy.prompt.includes(`Nobody smiles — no grin, no teeth. ${FEAR_HELD}`));
  // a genre's FIGURE may come in to a smile: no faces said
  const plain = revealFromNow(revealPicture({ moment: "MARCUS steps into the kitchen doorway", sides, plain: true }), { afraid: false, max: 4000 });
  assert.ok(plain.prompt.includes(REVEAL_FROM_NOW) && !plain.prompt.includes("Nobody smiles"));
  // no room at all: the ask as it was (its picture is still the right one); the unseen ending asks for nothing
  const long = `${"x".repeat(REVEAL_PICTURE_MAX - 20)} with the same faces, hair and clothes.`;
  assert.deepEqual(revealFromNow(long, { afraid: true, max: REVEAL_PICTURE_MAX }), { prompt: long, said: "" });
  assert.deepEqual(revealFromNow("", { afraid: true, max: REVEAL_PICTURE_MAX }), { prompt: "", said: "" });
  // an ask with no keep-the-frame sentence: the words lead it
  assert.ok(revealFromNow("Draw it.", { max: 4000 }).prompt.startsWith(REVEAL_FROM_NOW));
  // never a quotation mark (the house rule for every ask)
  assert.ok(!/["“”]/.test(REVEAL_FROM_NOW + REVEAL_FROM_NOW_SHORT + REVEAL_NOW_FACES));
});

test("the engine: each place keeps its latest still of the two, and every fresh picture of the same visit starts from it", () => {
  const eng = read("app/lib/film-dialogue.server.ts");
  // the switch: a photographed, staged film with the beats — and ACTED_CONTINUITY
  assert.ok(eng.includes("const carryOn = beatsOn && !cartoon && continuityOn();"));
  assert.ok(eng.includes("const placeLeft = (i: number): string => (carryOn && i < scenesArr.length ? placeStillAt(placeLast[locKeyAt(i)], { i, arrived: arrivedAt(i), drawnAt: drawnAt(i) }) : \"\");"));
  assert.ok(eng.includes("const drawnAt = (i: number): number => { for (let j = i - 1; j >= arrivedAt(i); j--) if (changes[j]?.url || sightings[j]?.url) return j; return -1; };"), "the same span shownAt looks back over");
  // kept: the frame a shot OF THE TWO ended on — never a cut-in's, one alone, or a frame that lost one of them — and on the job
  // (…nor a sighting's last frame — round 6, ACTED_SIGHT_HOLD: tests/acted-round6-picture.test.ts)
  assert.ok(eng.includes("if (carryOn && master?.url && prevFrameUrl && !soloName && !runSolo && !single && !overShoulder && !twoLost && !(sightHold && sighted)) {\n      placeLast[locKeyAt(i)] = { url: prevFrameUrl, at: i };\n      await ckpt({ ckPlaceLast: JSON.stringify(placeLast) });"));
  assert.ok(eng.indexOf("placeLast[locKeyAt(i)] = { url: prevFrameUrl, at: i };") > eng.indexOf("if (single || overShoulder) prevFrameUrl = twoFrame || master?.url || prevFrameUrl; else twoFrame = prevFrameUrl;"), "after the cut-in hands its frame back");
  assert.ok(eng.includes("if (!both) { twoLost = true; prevFrameUrl = (carryOn && i + 1 < scenesArr.length ? placeLeft(i + 1) || shownAt(i + 1) : \"\") || master.url; }"));
  assert.ok(eng.includes("placeStillsKept((await keptOnJob(\"ckPlaceLast\")) ?? null, { before: clips.length, onDisk })"), "a restart reads back only finished shots' stills");
  // …and used: the reveal, a sighting, an insert's place, the stretch alone and the cut back from it, a re-anchor that would not come
  assert.ok(eng.includes("const revealNow = placeLeft(i);") && eng.includes("const revealBase = abs(revealNow || shownAt(i) || master.url);"));
  assert.ok(eng.includes("const fromNow = (p: string): { prompt: string; said: \"full\" | \"short\" | \"\" } => (revealNow ? revealFromNow(p, { afraid: !plain, max: REVEAL_PICTURE_MAX }) : { prompt: p, said: \"\" });"));
  for (const at of [
    "const base = abs(placeLeft(i) || shownAt(i) || master.url);",
    "const placePic = abs(runSolo ? soloRunPic : placeLeft(i) || shownAt(i) || master.url)!;",
    "soloRunPic = await drawSoloRun(runPlan, master, abs(placeLeft(i) || shownAt(i) || master.url)!);",
    "prevFrameUrl = undefined; twoFrame = placeLeft(i) || shownAt(i) || master.url; sinceAnchor = 0;",
    "seedAbs = abs(reangled) || abs(placeLeft(i) || shownAt(i) || master.url);",
  ]) assert.ok(eng.includes(at), at);
  // a return to a place starts from its own picture, as a visit always has (the first shot of a place is never seeded from a still)
  assert.ok(eng.includes("if (tr === \"location\") {\n        seedAbs = abs(master.url); sinceAnchor = 0; if (i > 0) softSeams.add(i);"));
});

/* ───────── 5 · THE SAME THING, EVERY TIME IT IS SEEN ───────── */

test("a thing is known by its key word — never a fixture of the place", () => {
  const cases: Array<[string, string]> = [
    ["a small folded note tucked under the pillow", "note"],
    ["the crumpled note in a trembling hand", "note"],
    ["wall clock reading 2:30", "clock"],
    ["the bed nine chart clipped to the foot rail", "chart"],
    ["a written note in her hand", "note"],
    ["her phone screen showing three missed calls", "screen"],
    ["the old patient's wristband", "wristband"],
    ["a Polaroid of a little girl", "polaroid"],
    ["a set of keys on the counter", "keys"],
    ["a scrap of paper with her name on it", "paper"],
    ["an empty bed, nobody in the frame", ""],
    ["the door of room nine", ""],
    ["the corridor", ""],
    ["", ""],
    ["2:30", ""],
  ];
  for (const [thing, head] of cases) assert.equal(thingHead(thing), head, thing);
});

test("words name the thing as a thing — never as a verb", () => {
  for (const yes of ["JAMAL stares down at the note in his hand", "VALENTINA holds out the crumpled yellow note", "a nurse's note lies on the desk", "She reads the notes again"]) assert.ok(namesThing(yes, "note"), yes);
  for (const no of ["She notes the time on the chart", "JAMAL watches the corridor", "Notebook open on the desk", "", "note"]) assert.ok(!namesThing(no, no.includes("watch") ? "watch" : "note"), no);
  assert.ok(namesThing("the two diaries on the shelf", "diary") && namesThing("one of the boxes", "box") && namesThing("the box", "boxes"));
  assert.ok(!namesThing("the note", ""));
});

test("the thing a later shot names is the insert's first picture of it; a second insert in other words is drawn from the first", () => {
  const shown = { [thingKey("a small folded note tucked under the pillow")]: "/renders/note.jpg", [thingKey("the wall clock reading 3:12")]: "/renders/clock.jpg" };
  assert.deepEqual(thingSeenAgain(shown, "JAMAL stares down at the note in his hand"), { key: "small folded note tucked under the pillow", head: "note", url: "/renders/note.jpg" });
  assert.equal(thingSeenAgain(shown, "The clock on the wall ticks on")?.url, "/renders/clock.jpg");
  assert.equal(thingSeenAgain(shown, "They stand at the station, listening"), null);
  assert.equal(thingSeenAgain({}, "the note"), null);
  // the motif: the same words first, else the same key word
  assert.equal(motifOf(shown, "the wall clock reading 3:12")?.url, "/renders/clock.jpg");
  assert.deepEqual(motifOf(shown, "the crumpled note in a trembling hand"), { key: "small folded note tucked under the pillow", head: "note", url: "/renders/note.jpg" });
  assert.equal(motifOf(shown, "an empty bed"), null);
  assert.equal(motifOf(shown, "a syringe on the tray"), null);
});

test("its picture goes after the ones a drawn shot already has, never pushing a face out — and the shot is told which one it is", () => {
  // image-generation.server.ts → renderDrawnShot keeps the scene and the next two: the limit this is held to
  const gen = read("app/lib/image-generation.server.ts");
  const fn = gen.slice(gen.indexOf("export async function renderDrawnShot("), gen.indexOf("export async function renderDrawnShot(") + 600);
  assert.ok(fn.includes(`const refs = [opts.sceneUrl, ...(opts.designUrls || [])].filter((u): u is string => !!u).slice(0, ${DRAWN_SHOT_REFS});`));
  assert.deepEqual(withThingRef(["/calm-jamal.jpg"], "/note.jpg"), { designUrls: ["/calm-jamal.jpg", "/note.jpg"], n: 3 }, "a single and a silent close-up: the scene, the calm face, the note");
  assert.deepEqual(withThingRef([], "/note.jpg"), { designUrls: ["/note.jpg"], n: 2 }, "a move");
  assert.deepEqual(withThingRef([undefined], "/note.jpg"), { designUrls: [undefined, "/note.jpg"], n: 2 }, "a face that did not come is not counted — renderDrawnShot drops it");
  assert.deepEqual(withThingRef(["/a.jpg", "/b.jpg"], "/note.jpg"), { designUrls: ["/a.jpg", "/b.jpg"], n: 0 }, "no room: the faces stay");
  assert.deepEqual(withThingRef(["/a.jpg"], ""), { designUrls: ["/a.jpg"], n: 0 });
  assert.equal(sameThingNote("note", "reference image 3"), "Where the note shows in this picture, it is the same note as in reference image 3 — the same colour, size and writing — never a different one; nothing else of reference image 3 comes into this picture.");
  assert.ok(sameThingNote("clock", "the SECOND image", { reads: true }).includes("the same colour, size and shape; only what it reads may differ"));
  assert.equal(sameThingNote("", "reference image 3"), "");
  assert.ok(!/["“”]/.test(sameThingNote("note", "reference image 3")));
});

test("the engine: every drawn shot whose ask names the thing is handed it; a deed takes it as its second image; the second insert is drawn from the first", () => {
  const eng = read("app/lib/film-dialogue.server.ts");
  assert.ok(eng.includes("const againRaw: ShownThing | null = carryOn && beatOf(scene) !== \"insert\" ? thingSeenAgain(inserts, scene.visual, headsOfInserts) : null;"));
  // (each thing's key word read off the script's own words — the repair, 2026-12-02: acted-grammar.ts → insertHeads)
  assert.ok(eng.includes("const headsOfInserts = insertHeads(scenesArr);"));
  // ONE wrapper of the drawn-shot editor inside each shot: no thing (or an ask that does not name it) → the very same call
  assert.ok(eng.includes("const renderDrawnShotOf = renderDrawnShot;"));
  assert.ok(eng.includes("const renderDrawnShot: typeof renderDrawnShotOf = (o) => {\n      if (!thingAgain || !namesThing(o.prompt, thingAgain.head)) return renderDrawnShotOf(o);"));
  assert.ok(eng.includes("return renderDrawnShotOf({ ...o, prompt: `${o.prompt}${r.note}`, designUrls: r.designUrls });"));
  // …declared before any drawn shot of the loop uses it (a block's const is not there before its line)
  const loop = eng.indexOf("for (let i = clips.length; i < treatment.scenes.length; i++) {");
  const wrap = eng.indexOf("const renderDrawnShot: typeof renderDrawnShotOf", loop);
  assert.ok(wrap > loop && eng.indexOf("renderDrawnShot(", loop) > wrap, "no drawn shot of the loop before the wrapper");
  // the deed: its second image only when its ask names the thing
  assert.ok(eng.includes("const deedThing = thingAgain && deedAsk && namesThing(deedAsk, thingAgain.head) ? [abs(thingAgain.url)!] : [];"));
  assert.ok(eng.includes("[\"google/nano-banana-pro\", { prompt: ask, image_input: [seedAbs, ...deedThing], aspect_ratio: aspect, output_format: \"jpg\", resolution: \"2K\" }],"));
  assert.ok(eng.includes("[\"bytedance/seedream-4.5\", { prompt: fitStoryPrompt(ask), image_input: [seedAbs, ...deedThing], aspect_ratio: aspect, size: \"2K\", max_images: 1 }],"));
  // the insert: the same words first (the motif, as before), else the same key word
  assert.ok(eng.includes("const sameHead = !sameWords && carryOn ? motifOf(inserts, thing, headsOfInserts) : null;") && eng.includes("const first = sameWords || (sameHead && onDisk(sameHead.url) ? sameHead.url : \"\");"));
});

test("with the switch off every request is as it was", () => {
  const eng = read("app/lib/film-dialogue.server.ts");
  // everything new hangs off carryOn: placeLeft is "", no thing is found, the reveal's ask passes through untouched
  assert.ok(eng.includes("(carryOn && i < scenesArr.length ? placeStillAt(") && eng.includes("carryOn && beatOf(scene) !== \"insert\" ? thingSeenAgain(") && eng.includes("const sameHead = !sameWords && carryOn ?"));
  assert.ok(eng.includes("(revealNow ? revealFromNow(p, { afraid: !plain, max: REVEAL_PICTURE_MAX }) : { prompt: p, said: \"\" })"));
  assert.ok(eng.includes("const placeLast: Record<string, PlaceStill> = carryOn && jobId ?") && eng.includes("if (carryOn && master?.url && prevFrameUrl && !soloName"), "nothing kept, nothing written to the job");
  // …and the deed's request body is byte for byte the old one
  const seedAbs = "https://x/renders/a.jpg";
  const deedThing: string[] = [];
  assert.equal(JSON.stringify({ image_input: [seedAbs, ...deedThing] }), JSON.stringify({ image_input: [seedAbs] }));
});
