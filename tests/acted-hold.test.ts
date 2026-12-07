/* THE THIRD FILM, WATCHED (2026-12-01, "The Stare in Bed Nine") — items 13 and 14 of the review (acted-grammar.ts, its last
 * block): a cut-in wears what the wide wears (pale green scrubs in every wide, a navy top in both of his singles), and
 * the same hair and face in every place (loose waves at the nurses' station, a tight ponytail in room nine). Pure pieces
 * first; how the engine uses them is read off its source at the end. Fixtures use the stock cast only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { ENDS_PLAN, ENDS_WHERE_IT_LIVES, FACE_IN_WORDS_ASK, FIGURE_FAR_AND_DARK, SAME_ROOM, faceHeld, hairHeld, insertPicture, insertRests, insertRestsAsk, lookSaysYes, reviewBrief, sameHairAsk, sameTopAsk, shoulderWears, storyRestyles, wearsExactly } from "../app/lib/acted-grammar.ts";

const read = (p: string) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const QUOTES = /["“”«»„‟‹›‘‚‛`´]/;

test("13 · a cut-in is told what its person wears, as a fixed sentence — and that the photo gives the face only", () => {
  const s = wearsExactly("TUNDE", "pale green hospital scrubs, a wristwatch.");
  assert.ok(s.startsWith("TUNDE is wearing exactly this: pale green hospital scrubs, a wristwatch — the same garments, in the same colour, as TUNDE wears in reference image 1;"));
  assert.ok(s.includes("never a different top, never another colour.") && s.endsWith("Reference image 2 gives TUNDE's FACE only — never its clothes."));
  // outfits kept (nothing asked of the story): the frame it is cut from says it
  const kept = wearsExactly("TUNDE", "");
  assert.ok(kept.startsWith("TUNDE is wearing exactly what TUNDE wears in reference image 1: the same garments in the same colour;") && kept.includes("FACE only"));
  // the same words every time, and never a quotation mark (a clip prompt quotes only the line)
  assert.equal(wearsExactly("TUNDE", "pale green scrubs"), wearsExactly("TUNDE", "pale green scrubs"));
  assert.ok(!QUOTES.test(wearsExactly("TUNDE", 'a "lucky" green top')));
  assert.equal(shoulderWears("VALENTINA", "navy scrubs"), "VALENTINA's shoulder is in navy scrubs, the same top, the same colour, as VALENTINA wears in reference image 1.");
  assert.equal(shoulderWears("VALENTINA", ""), "VALENTINA's shoulder is in the same top, the same colour, as VALENTINA wears in reference image 1.");
});

test("13 · the look after the draw: the cut-in beside the place's picture — one yes or no", () => {
  const q = sameTopAsk({ name: "TUNDE", side: "left" });
  assert.ok(q.startsWith("Image 1 is a close shot of one person") && q.includes("the one on the LEFT of image 2"));
  assert.ok(q.includes("the same COLOUR and the same KIND of garment") && q.endsWith("Answer YES or NO and nothing else."));
  assert.ok(!sameTopAsk({ name: "TUNDE", side: "" }).includes("of image 2 —"));
  // a look that cannot be made, or says anything but a plain no, never costs a shot
  assert.equal(lookSaysYes("NO"), false);
  assert.equal(lookSaysYes(" no."), false);
  assert.equal(lookSaysYes("YES"), true);
  assert.equal(lookSaysYes(""), true);
  assert.equal(lookSaysYes(null), true);
  assert.equal(lookSaysYes("Nothing to compare"), true);
});

test("14 · every place's picture is told each one's hair as their photo has it — unless the story's own words restyle it", () => {
  const s = hairHeld([{ name: "VALENTINA", hair: "long, loose dark brown waves, parted in the middle." }, { name: "TUNDE", hair: "short black curls, a full short beard" }]);
  assert.ok(s.startsWith("THE SAME HAIR AND FACE IN EVERY PLACE OF THIS FILM — VALENTINA's hair and face are exactly as in VALENTINA's photo: long, loose dark brown waves, parted in the middle; TUNDE's hair and face are exactly as in TUNDE's photo: short black curls, a full short beard."));
  assert.ok(s.includes("never tied back, never in a ponytail or a bun") && s.includes("not older"));
  // 17 — a beard AND a moustache, glasses, a mark: all held, in the place's picture and in every cut-in
  assert.ok(s.includes("a beard AND a moustache in the photo are both there, glasses are on") && s.includes("nothing shaved off, nothing added"));
  assert.equal(faceHeld("TUNDE", "short black curls; a short full beard and a moustache; no glasses."), "TUNDE's hair and face exactly as in TUNDE's photo: short black curls; a short full beard and a moustache; no glasses — the beard and moustache, the glasses and any mark of the photo all there, nothing shaved off, nothing added.");
  assert.equal(faceHeld("TUNDE", ""), "");
  assert.ok(FACE_IN_WORDS_ASK.includes("any beard AND any moustache") && FACE_IN_WORDS_ASK.includes("any glasses") && FACE_IN_WORDS_ASK.includes("worn loose or tied"));
  assert.ok(sameHairAsk(["VALENTINA", "TUNDE"]).includes("a beard, a moustache or glasses that one has in image 2 are gone in image 1"));
  // nothing read off a photo: nothing said
  assert.equal(hairHeld([{ name: "VALENTINA", hair: "" }, { name: "TUNDE" }]), "");
  assert.ok(hairHeld([{ name: "VALENTINA", hair: "" }, { name: "TUNDE", hair: "short black curls" }]).includes("TUNDE's hair") && !hairHeld([{ name: "VALENTINA", hair: "" }, { name: "TUNDE", hair: "short black curls" }]).includes("VALENTINA"));
  // the story's own words win
  assert.equal(storyRestyles("Two night nurses hear a call bell from an empty room.", "VALENTINA stirs her coffee at the nurses' station."), false);
  assert.equal(storyRestyles("VALENTINA ties her hair back and pushes the door."), true);
  assert.equal(storyRestyles("OMAR pulls his hood up against the rain."), true);
  assert.equal(storyRestyles("MEI, her hair in a tight ponytail, counts the pills."), true);
  assert.equal(storyRestyles("A firefighter's helmet lies on the bench."), true);
  // …and words that only look like them do not
  assert.equal(storyRestyles("They escape through the chapel; she bundles the letters."), false);
  assert.equal(storyRestyles(null, undefined, ""), false);
});

test("14 · a later place's picture is looked at beside the film's first place", () => {
  const q = sameHairAsk(["VALENTINA", "TUNDE"]);
  assert.ok(q.includes("(VALENTINA and TUNDE)") && q.includes("WORN THE SAME WAY") && q.includes("a ponytail or a bun") && q.includes("clearly older or younger"));
  assert.ok(q.endsWith("Answer YES or NO and nothing else."));
  assert.ok(!sameHairAsk([]).includes("the same two people ("));
});

test("15 · an insert's thing is on or against something real — said in its picture, and looked at", () => {
  const wall = insertPicture({ thing: "a wall clock above the door", where: "a hospital nurses' station at night", reads: "2:28", digital: true });
  assert.ok(wall.includes(insertRests(false)) && wall.includes("mounted flat on the wall") && wall.includes("a close shot OF THAT SURFACE") && wall.includes("never floats in the air"));
  const held = insertPicture({ thing: "a crumpled note in her hand", where: "a hospital room", hand: true, holder: "VALENTINA" });
  assert.ok(held.includes(insertRests(true)) && !held.includes("mounted flat on the wall"));
  assert.ok(insertRestsAsk.includes("floats in mid-air") && insertRestsAsk.endsWith("Answer YES or NO and nothing else."));
});

test("16 · a cut-in's room is the place's own room, from another angle", () => {
  for (const must of ["the SAME room as reference image 1", "desk, counters, doors, windows, lamps and screens", "nothing replaced, added, moved or invented", "never another room, never a new background"]) assert.ok(SAME_ROOM.includes(must), must);
});

test("18 · a horror film ends where its threat lives, on the answer to its question — said to the film, its last scene and its plan", () => {
  for (const must of ["THE LAST TWO SHOTS ARE WHERE THE STORY'S OWN THREAT LIVES", "with BOTH of the two there", "Never back where the film began", "A LINE NEVER POINTS AT WHAT IS NOT IN THE PICTURE", "literally true of that place", "Nothing after it, and no line over it."]) assert.ok(ENDS_WHERE_IT_LIVES.includes(must), must);
  const whole = reviewBrief({ beats: true, horror: true, ownFigure: true, names: true });
  assert.ok(whole.indexOf(ENDS_WHERE_IT_LIVES) > whole.indexOf(FIGURE_FAR_AND_DARK) && whole.indexOf(FIGURE_FAR_AND_DARK) > 0);
  // the last scene of a long film is told; a scene before it is not; nor a film that is not horror, nor one without the beats
  assert.ok(reviewBrief({ beats: true, horror: true, part: true, ends: true }).includes(ENDS_WHERE_IT_LIVES));
  assert.ok(!reviewBrief({ beats: true, horror: true, part: true, ends: false }).includes(ENDS_WHERE_IT_LIVES));
  assert.ok(!reviewBrief({ beats: true, horror: false }).includes(ENDS_WHERE_IT_LIVES) && !reviewBrief({ beats: false, horror: true }).includes(ENDS_WHERE_IT_LIVES));
  assert.ok(ENDS_PLAN.includes("the plan's last scene is set in the place the idea's own threat belongs to") && ENDS_PLAN.includes("BOTH of the two"));
});

test("the engine: read once and kept, said to every place and every cut-in, looked at, drawn once more, logged", () => {
  const eng = read("app/lib/film-dialogue.server.ts");
  // a photographed film with the grammar; one switch puts it all back
  assert.ok(eng.includes("const holdOn = grammar.beats && !cartoon && !castHasCreature && process.env.ACTED_HOLD !== \"off\";"));
  // 14 — hair read off each photo once, kept with the looks, said beside EVERY place's picture (the one-person place too)
  assert.ok(eng.includes("let h = castLooks[`@face:${k}`] || \"\";") && eng.includes("h = await faceInWords(photo);") && eng.includes("anthropicVision(FACE_IN_WORDS_ASK, [photo], { maxTokens: 90 })") && eng.includes("if (read) await ckpt({ ckCastLooks: JSON.stringify(castLooks) });"));
  const mf = eng.indexOf("const masterFor = async (");
  const said = eng.indexOf("const hairSaid = hairNoteFor(spkA, spkB);", mf);
  const drawnAt = eng.indexOf("renderSideBySideTwoShot({ roomRefUrl: roomRef,", mf);
  assert.ok(mf > 0 && said > mf && said < drawnAt, "said before the place is drawn");
  assert.ok(eng.includes("clearAir(where, moment, opts.topic), hairNoteFor(who)].filter(Boolean).join(\" \"),"), "the one-person place");
  // …and a LATER place is put beside the first, on every try but the last
  // (…the places BEFORE it once its places came from a board — film-seeds.ts, critique 18; every other film: every other place,
  //  as before — tests/film-seeds-engine.test.ts)
  assert.ok(eng.includes("const firstPlace = hairSaid ? placesBefore(locKey).map((k) => masters[k]).find((m) => !!m?.url) : undefined;"));
  assert.ok(eng.includes("const placesBefore = (locKey: string): string[] => (fromBoard ? locOrder.slice(0, Math.max(0, locOrder.indexOf(locKey))) : locOrder.filter((k) => k !== locKey));"));
  const look = eng.indexOf("lookSaysYes(await lookTwo(abs(tryUrl), abs(firstPlace.url), sameHairAsk([spkA, spkB])))", mf);
  assert.ok(look > drawnAt && look < eng.indexOf("if (castOk && facesOk) break;", mf), "looked at before the picture is taken");
  // (repair 2026-12-02, tests/acted-picture-round2-repair.test.ts: the try it sends back is marked, never the one kept first)
  assert.ok(eng.includes("if (!sameHair && !lastTry) { tried.rejected = true; continue; }") && eng.includes("KEPT (the last try): LOOK at this place's picture"));
  // the cast-match look itself is inside masterFor's loop — it runs on every place's picture, not the first only
  const castLook = eng.indexOf("await castIsIn(abs(tryUrl), castLooks[firstName(sp)] || \"\", false)", mf);
  assert.ok(castLook > drawnAt && castLook < look);
  // 13 — the single, the over-the-shoulder and the silent close-up are told the wardrobe line
  // (…with 17, their face details, and 16, the same room behind them)
  assert.ok(eng.includes("const wearNote = (n: string): string => (holdOn && n ? ` ${[wearsExactly(n, wornBy[nameKey(n)]), faceHeld(n, hairBy[nameKey(n)]), SAME_ROOM].filter(Boolean).join(\" \")}` : \"\");"));
  assert.ok(eng.includes("const filmOverShoulderPicture: typeof filmOverShoulderPictureOf = (o) => filmOverShoulderPictureOf(holdOn ? { ...o, kept: [o.kept, wearsExactly(o.speaker, wornBy[nameKey(o.speaker)]), shoulderWears(o.other, wornBy[nameKey(o.other)]), faceHeld(o.speaker, hairBy[nameKey(o.speaker)]), SAME_ROOM].filter(Boolean).join(\" \") } : o);"));
  // 15 — an insert that floats is drawn once more
  assert.ok(eng.includes("if (pic && holdOn && !lookSaysYes(await lookAt(abs(pic), insertRestsAsk))) {") && eng.includes("STILL floating — KEPT: LOOK at this insert") && eng.includes("if (usable) pic = next;"));
  // 18 — the log says where the film ends, and when that is back where it began
  assert.ok(eng.includes("console.log(`[testmovie] where it ends — ") && eng.includes("BACK IN THE FILM'S FIRST PLACE though the story went elsewhere"));
  const wr = read("app/lib/film-engine.server.ts");
  // (…the plan's list goes on since 2026-12-06 with SEEN_PLAINLY, BEHAVE_BY_RELATIONSHIP, PAYOFF_LANDS, CLOCKS_DIGITAL — natural-lines.ts)
  assert.ok(wr.includes("horrorFilm && grammar.beats ? ENDS_PLAN : \"\",") && wr.includes("!horrorFilm ? SEEN_PLAINLY : \"\", BEHAVE_BY_RELATIONSHIP, !horrorFilm ? PAYOFF_LANDS : \"\", CLOCKS_DIGITAL] });"));
  assert.ok(eng.includes("const reactPicture: typeof reactPictureOf = (o) => `${reactPictureOf(o)}${wearNote(o.name)}`;"));
  // …and the single and the over-the-shoulder are looked at beside the place's picture, and drawn once more
  assert.ok(eng.includes("const ask = sameTopAsk({ name: who, side: sideFor(who) });") && eng.includes("const place = abs(master?.url);"));
  // (…a redraw with a second face at its edge has that edge cut off first — ACTED_EDGE_TRIM, tests/acted-picture-round2.test.ts;
  //  edgeCut answers null with the switch off: as before)
  assert.ok(eng.includes("if (pic && !drawn) pic = await topHeld(pic, speaker, \"single\", async () => { const p = await removeLetterbox(await soloAsk()); return p && (await onlyOneSeen(abs(p))) ? p : p ? await edgeCut(p) : null; });"));
  assert.ok(eng.includes("if (pic) pic = await topHeld(pic, speaker, \"over-the-shoulder shot\", overAsk);"));
  assert.ok(eng.includes("STILL another top — NOT KEPT: the shot is made without this cut-in"));
});

test("A CUT-IN IS SHOWN THE HEAD OF A STOCK PORTRAIT ONLY — its sweater dressed him twice running — and a cut-in still in another top is not kept", async () => {
  const g = await import("../app/lib/acted-grammar.ts");
  assert.equal(g.HEAD_CROP, "crop=iw*0.76:ih*0.58:iw*0.12:0");
  for (const yes of ["/avatars/omar_0.jpg", "https://test.invalid/avatars/mei_3.jpg?v=2", "/avatars/raj_1.png"]) assert.ok(g.STOCK_PORTRAIT.test(yes), yes);
  for (const no of ["/uploads/test-face.jpg", "/renders/facecut-1-abcd.jpg", "/avatars/omar.jpg", ""]) assert.ok(!g.STOCK_PORTRAIT.test(no), no);
  const eng = fs.readFileSync(path.join(process.cwd(), "app", "lib", "film-dialogue.server.ts"), "utf8").replace(/\r\n/g, "\n");
  assert.ok(eng.includes("const soloFace = drawn ? faceFor(speaker) : await calmFaceFor(speaker);") && eng.includes("designUrls: [soloFace], aspect,"));
  assert.ok(eng.includes("const overFace = await calmFaceFor(speaker);") && eng.includes("designUrls: [overFace], aspect,"));
  assert.ok(eng.includes("designUrls: [await calmFaceFor(who)], aspect }));"), "the silent close-up too");
  assert.ok(eng.includes("if (!STOCK_PORTRAIT.test(src)) return src;"), "an upload is shown as its maker framed it");
  assert.ok(eng.includes("return ok ? next : \"\";"), "another top twice: the shot is made without the cut-in");
});
