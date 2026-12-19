/* THE FOURTH FILM'S REVIEW (2026-12-01, "The Pillow's Last Word" — VALENTINA + JAMAL, 13 shots) — A to F, each held:
 *   A · alone in a room the other then walks into: a solo STRETCH inside a place of the two (soloRunOf, soloRunPicture);
 *   B · a cut-in is that actor: looked at against the photo, one redraw, else not kept (cutInVerdict);
 *   C · the portrait's grin: a calm-face reference (calmFacePicture) and the smile capped in words (smileCap);
 *   D · no dissolve between two angles (seamOf);
 *   E · the prompt in budget: a 16-word line keeps the WHOLE look-note and the style tag, in every staging;
 *   F · the story's own figure is seen early (figureShownEarly, figureEarlyAsk, takeFigureEarly) — and the engine
 *       films such a shot as a sighting (sightingOf).
 * Fixtures use the stock cast only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  ENDS_WHERE_IT_LIVES, FIGURE_EARLY_SHOTS, FIGURE_FAR_AND_DARK, FILM_SOLO_LOOK, FILM_SOLO_LOOK_TIGHT, SOLO_PLACE_RULE,
  aliveRules, calmFaceAsk, calmFacePicture, cutInLine, cutInVerdict, deliverLine, feelingOf, figureEarlyAsk, figureHead, figureShownEarly,
  heldClip, heldFace, sameRoomAsk, seamOf, smileCap, soloPlaces, soloRunLine, soloRunOf, soloRunPicture, soundRule, takeFigureEarly, talkOnce, voiceSentence,
  faceBeside, fitSpoken,
} from "../app/lib/acted-grammar.ts";
import { ACTED_STAGINGS, drawnTalk, faceNote, sightingOf, soloTalk, stagedRules } from "../app/lib/acted-staging.ts";
import { KLING_PROMPT_MAX, clipRules, fitClipPrompt } from "../app/lib/clip-prompt.ts";

const read = (p: string) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const QUOTES = /["“”«»]/;

/* The fourth film, as its writer wrote it (shot · place · speaker · solo · insert). */
const CORRIDOR = "the ward corridor", NINE = "room nine";
const pillow = {
  pair: ["VALENTINA", "JAMAL"],
  places: [CORRIDOR, CORRIDOR, CORRIDOR, CORRIDOR, CORRIDOR, NINE, NINE, NINE, NINE, NINE, NINE, NINE, NINE],
  leads: [null, "JAMAL", "VALENTINA", "JAMAL", null, null, "VALENTINA", null, "VALENTINA", "JAMAL", null, "VALENTINA", null],
  solos: ["", "", "", "", "", "VALENTINA", "VALENTINA", "VALENTINA", "VALENTINA", "", "", "", ""],
  empty: [false, false, false, false, true, false, false, true, false, false, true, false, false],
};

/* ───────── A · alone in a room the other then walks into ───────── */

test("A: the fourth film's shots 6–9 are a solo STRETCH inside room nine — the room keeps ONE picture of the two", () => {
  // (the whole-place rule cannot take it: room nine is the film's last place, and JAMAL speaks there)
  assert.deepEqual(soloPlaces(pillow), {});
  const { run, note } = soloRunOf({ ...pillow, whole: soloPlaces(pillow) });
  assert.deepEqual(run, { from: 5, to: 8, who: "VALENTINA", other: "JAMAL", place: NINE, master: 9 });
  assert.equal(note, "");
  assert.ok(soloRunLine(run!).includes("shots 6–9: VALENTINA ALONE") && soloRunLine(run!).includes("drawn from shot 10") && soloRunLine(run!).includes("shot 10 cuts straight to it — JAMAL has come in"));
});

test("A: where a stretch begins and ends — and when there is none", () => {
  const base = { pair: ["MEI", "OMAR"], places: ["a", "a", "a", "a", "a", "a"], leads: ["MEI", "OMAR", "MEI", null, "MEI", "OMAR"] as (string | null)[], empty: [false, false, false, true, false, false] };
  // an unmarked insert between two marked shots stays in it; one after the last marked shot does not
  assert.deepEqual(soloRunOf({ ...base, solos: ["", "", "MEI", "", "MEI", ""] }).run, { from: 2, to: 4, who: "MEI", other: "OMAR", place: "a", master: 0 });
  assert.deepEqual(soloRunOf({ ...base, solos: ["", "", "MEI", "", "", ""] }).run, { from: 2, to: 2, who: "MEI", other: "OMAR", place: "a", master: 0 });
  // it ends where the other speaks, or where the place changes
  assert.equal(soloRunOf({ ...base, leads: ["MEI", "OMAR", "MEI", null, "OMAR", "OMAR"], solos: ["", "", "MEI", "MEI", "MEI", ""] }).run?.to, 3);
  assert.equal(soloRunOf({ ...base, places: ["a", "a", "a", "b", "b", "b"], solos: ["", "", "MEI", "MEI", "MEI", ""] }).run?.to, 2);
  // never the film's first shot, never its last
  assert.equal(soloRunOf({ ...base, solos: ["MEI", "", "", "", "", ""] }).run, null);
  assert.equal(soloRunOf({ ...base, leads: ["MEI", "OMAR", "MEI", null, "MEI", "MEI"], solos: ["", "", "", "", "MEI", "MEI"] }).run?.to, 4, "the last shot is the two's");
  // the other speaks in the first marked shot: no stretch, and the log is told why
  const spoke = soloRunOf({ ...base, solos: ["", "OMAR", "", "", "", ""], leads: ["MEI", "MEI", "MEI", null, "MEI", "OMAR"] });
  assert.equal(spoke.run, null);
  assert.ok(spoke.note.includes("shot 2 is marked solo for OMAR, and MEI speaks in it"));
  // (12-17) a place of one's own is never a stretch — but another place can still hold one
  assert.equal(soloRunOf({ ...base, solos: ["", "", "MEI", "", "MEI", ""], whole: { a: "MEI" } }).run, null);
  assert.equal(soloRunOf({ ...base, solos: ["", "", "MEI", "", "MEI", ""], whole: { b: "MEI" } }).run?.from, 2);
  // nobody marked: nothing — every film written before today
  assert.deepEqual(soloRunOf({ ...base, solos: [] }), { run: null, note: "" });
  assert.deepEqual(soloRunOf({ ...base }), { run: null, note: "" });
  // three speakers, or a film of two shots: nothing
  assert.equal(soloRunOf({ ...base, pair: ["MEI"], solos: ["", "", "MEI", "", "", ""] }).run, null);
  // the only two-person shot of the place is the film's LAST: its words are the ending's — the room is drawn from its WHERE
  assert.equal(soloRunOf({ pair: ["MEI", "OMAR"], places: ["a", "b", "b", "b"], leads: ["MEI", "MEI", "MEI", null], solos: ["", "MEI", "MEI", ""] }).run?.master, -1);
});

test("A: the stretch's picture is an EDIT of the room's own picture with the absent one taken out", () => {
  const p = soloRunPicture({ name: "VALENTINA", absent: "JAMAL", side: "right", moment: "Valentina pushes the door wider and stands over the single bed, its sheets flattened and cold beneath her hand", faceRef: true, face: heldFace("VALENTINA", feelingOf({ feel: "unsettled" })) });
  for (const must of [
    "Make THIS EXACT PICTURE again — the same room, its furniture and things in the same places, the same light, colour grade, lens and framing — with ONE change: JAMAL is NOT in it.",
    "The room where JAMAL stood is simply the room",
    "ONLY VALENTINA is here — the one on the right side of reference image 1",
    "in exactly the same clothes and hair",
    "At this moment: Valentina pushes the door wider and stands over the single bed",
    "Reference image 2 is VALENTINA's own photo",
    "ONE person in the picture and nobody else",
    "Nothing else in the room is added, removed or moved.",
    "what VALENTINA feels in this shot: unsettled",
  ]) assert.ok(p.includes(must), must);
  assert.ok(!QUOTES.test(p), "no quotation mark: a picture model writes what it is handed in quotes");
  assert.ok(!soloRunPicture({ name: "MEI", absent: "OMAR" }).includes("Reference image 2"));
  assert.ok(sameRoomAsk.includes("Is image 1 the SAME ROOM as image 2") && sameRoomAsk.includes("one of them may be missing from image 1") && sameRoomAsk.endsWith("Answer YES or NO and nothing else."));
});

test("A: the writer may have one of the two alone FIRST and the other then come in — the arrival SEEN", () => {
  for (const must of ["ALONE, THEN THE OTHER COMES IN", "The FIRST shot after the stretch has the same WHERE and no \"solo\", its \"beat\" is \"two\"", "its VISUAL SHOWS THE OTHER ARRIVE", "the arrival is SEEN, never skipped", "never \"over\" a shoulder", "CALLED OUT to the other, who is out of sight", "At most ONE such stretch in the film", "never the film's FIRST shot and never its LAST"]) assert.ok(SOLO_PLACE_RULE.includes(must), must);
  // …and the ending's rule no longer forbids what the solo rule now allows
  assert.ok(!ENDS_WHERE_IT_LIVES.includes("never a one-person place") && ENDS_WHERE_IT_LIVES.includes("been SEEN coming in"));
  assert.ok(ENDS_WHERE_IT_LIVES.includes("with BOTH of the two there"));
});

test("A: the engine — the stretch has one person in every picture and clip, and the cut back is to the room's own picture", () => {
  const eng = read("app/lib/film-dialogue.server.ts");
  // worked out before any place is drawn, in the films the one-person place is for; never where a frame was approved
  // (…and its shots' words — round 6, fix 6: the stretch ends before a shot where the other comes in; ACTED_SOLO_OWN=off: as before)
  assert.ok(eng.includes("const r = soloRunOf({ pair: [spkA, spkB], places: scenesArr.map((_, j) => locKeyAt(j)), leads, solos: scenesArr.map((s) => s.solo), empty: scenesArr.map((s) => beatOf(s) === \"insert\"), whole: soloWhole, visuals: scenesArr.map((s) => s.visual) });"));
  assert.ok(eng.indexOf("soloRunOf({ pair") < eng.indexOf("const dealt = dealStagings("), "the room's picture of the two is dealt its staging from the right shot");
  assert.ok(eng.includes("if (soloRunPlan && locKeyAt(i) === soloRunPlan.place) return soloRunPlan.master;"), "the room is drawn from its first two-person shot");
  // drawn ONCE, at its first shot, from the room's picture; kept on the job; a picture that will not come says so
  // (…the room AS THE FILM LEFT IT in this visit first, since the sixth film — placeLeft: tests/acted-continuity.test.ts)
  assert.ok(eng.includes("soloRunPic = await drawSoloRun(runPlan, master, abs(placeLeft(i) || shownAt(i) || master.url)!);") && eng.includes("await ckpt({ ckSoloRun: JSON.stringify({ url: soloRunPic, who: runPlan.who, from: runPlan.from }) });"));
  assert.ok(eng.includes("are filmed with the two in the room, as before"));
  assert.ok(eng.includes("await keptOnJob(\"ckSoloRun\")") && eng.includes("picked up after a restart with no picture of it kept"));
  // LOOKED at: one person, their face, the same room; once more
  assert.ok(eng.includes("const alone = !/^\\s*no\\b/i.test(await lookAt(abs(pic), oneFigureAsk));\n      const theirs = alone && photo ? await characterIsIn(abs(pic), photo) : alone;\n      const room = alone && theirs ? lookSaysYes(await lookTwo(abs(pic), base, sameRoomAsk)) : false;"));
  // its shots chain among themselves from that picture, and nobody has a side
  assert.ok(eng.includes("if (!seedAbs && runSolo) { seedAbs = (i > (runPlan?.from ?? i) ? abs(prevFrameUrl) : undefined) || abs(soloRunPic); sinceAnchor = 0; }"));
  assert.ok(eng.includes("const sideFor: ReturnType<typeof sideForMaster> = runSolo ? () => \"\" : sideForMaster(master);"));
  assert.ok(eng.includes("const soloName = runSolo || ("), "everything a one-person place is told, the stretch is told");
  assert.ok(eng.includes("if (runSolo) chainStaging = null;") && eng.includes("&& !lastReveal && !runSolo && master?.url && stagingOf(master)) {") && eng.includes("&& !single && !runSolo && !revealed"));
  assert.ok(eng.includes("const placePic = abs(runSolo ? soloRunPic : placeLeft(i) || shownAt(i) || master.url)!;"), "an insert in the stretch is cut from the stretch's own picture");
  // a cut planned for a solo shot, and for the shot the other arrives in, is the two's own picture — never over a shoulder
  assert.ok(eng.includes("(s) => (soloName || afterRun ? \"two\" : soloMarkedPlan(shotPlanOfIn(s), soloMarked));"));
  // …and that shot is a straight cut to the room's own picture
  assert.ok(eng.includes("prevFrameUrl = undefined; twoFrame = placeLeft(i) || shownAt(i) || master.url; sinceAnchor = 0;"));
});

/* ───────── B · a cut-in is that actor ───────── */

test("B: a cut-in that is not the actor is drawn once more, and one that is still not them is NOT kept", () => {
  assert.deepEqual(cutInVerdict(true), { keep: "first", again: false });
  assert.deepEqual(cutInVerdict(false), { keep: "none", again: true });
  assert.deepEqual(cutInVerdict(false, true), { keep: "second", again: false });
  assert.deepEqual(cutInVerdict(false, false), { keep: "none", again: false });
  assert.deepEqual(cutInVerdict(false, null), { keep: "none", again: false }, "the second did not come");
  assert.equal(cutInLine("single", "VALENTINA", true), "the single IS VALENTINA (looked at against their photo)");
  assert.equal(cutInLine("single", "VALENTINA", false), "the single is NOT clearly VALENTINA (looked at against their photo) — drawn again");
  assert.equal(cutInLine("single", "VALENTINA", false, true), "the single, drawn again — now it is VALENTINA");
  assert.equal(cutInLine("over-the-shoulder shot", "JAMAL", false, false), "the over-the-shoulder shot, drawn again — STILL not JAMAL: NOT KEPT, the shot is made without this cut-in");
  assert.ok(cutInLine("single", "MEI", false, null).includes("did not come: NOT KEPT"));
});

test("B: the engine looks at every photographed single and over-the-shoulder against the actor's photo", () => {
  const eng = read("app/lib/film-dialogue.server.ts");
  assert.ok(eng.includes("const first = await characterIsIn(abs(pic), photo);") && eng.includes("return cutInVerdict(false, second).keep === \"second\" && next ? next : \"\";"));
  // the redraw is looked at for its top again: a cut-in is never kept in another top
  // (…told what it is — an over-the-shoulder's read looks at the face to us: the sixth film, acted-identity-reads.test.ts)
  assert.ok(eng.includes("const second = next ? (await characterIsIn(abs(next), photo)) && (await topSame(next, who, what)) : null;"));
  assert.ok(eng.includes("if (pic && !drawn) pic = await faceLooked(pic, speaker, \"single\","));
  assert.ok(eng.includes("if (pic) pic = await faceLooked(pic, speaker, \"over-the-shoulder shot\", overAsk);"));
  // …after the top's own look, before the shot takes the picture as its seed
  const single = eng.indexOf("pic = await faceLooked(pic, speaker, \"single\",");
  assert.ok(single > eng.indexOf("pic = await topHeld(pic, speaker, \"single\",") && single < eng.indexOf("a single of ${speaker} — cut from the place's own picture"));
  assert.ok(eng.includes("if (!holdOn || !photo) return pic;"), "ACTED_HOLD=off: not looked at");
});

/* ───────── C · the portrait's grin ───────── */

test("C: a smile that is allowed is a closed-mouth half-smile — unless the line itself is a joke said aloud", () => {
  // the fourth film's line: "playful, masking his own unease" — a small smile was allowed, and the single was a wide laugh
  const playful = feelingOf({ feel: "playful, masking his own unease" });
  assert.deepEqual({ smile: playful.smile, joke: playful.joke }, { smile: true, joke: false });
  assert.ok(heldFace("JAMAL", playful).includes("At most a closed-mouth half-smile: the lips together, no teeth showing, no laugh — never a grin."));
  assert.ok(heldClip("JAMAL", playful).includes("a closed-mouth half-smile at most, no teeth, no laugh"));
  for (const warm of ["relieved", "fond, a little proud", "warmly"]) assert.equal(smileCap(feelingOf({ feel: warm }), true), "a closed-mouth half-smile at most, no teeth, no laugh", warm);
  // a joke said aloud keeps the small real smile it had
  for (const joke of ["joking to cover it", "teasing", "laughing it off", "deadpan"]) assert.equal(feelingOf({ tone: joke }).joke, true, joke);
  assert.ok(heldFace("MEI", feelingOf({ tone: "teasing" })).includes("At most a small, real smile — never a wide grin."));
  // no smile allowed: none, as before
  assert.equal(smileCap(feelingOf({ feel: "afraid and hiding it" })), "No smile and no grin.");
  assert.equal(smileCap({ smile: false }, true), "no grin");
});

test("C: the calm-face reference — the same person, the mouth closed — and its look", () => {
  const p = calmFacePicture("JAMAL");
  for (const must of ["Reference image 1 is a photo of JAMAL.", "this same person exactly: the same face, skin, hair and beard", "a relaxed, neutral face: the mouth closed, the lips together, no smile, no teeth showing, the eyes open and at rest", "the same beard and moustache, the same glasses and marks"]) assert.ok(p.includes(must), must);
  assert.ok(!QUOTES.test(p));
  assert.ok(calmFaceAsk.includes("Is the mouth CLOSED") && calmFaceAsk.includes("Answer NO if the person is grinning, laughing or showing teeth."));
  const eng = read("app/lib/film-dialogue.server.ts");
  // once per stock actor per film, looked at (calm; the same person), kept on the job — "" for one that would not come
  assert.ok(eng.includes("if (!head || !n || !src || !holdOn || head === src || !STOCK_PORTRAIT.test(src)) return head;"));
  assert.ok(eng.includes("const calm = lookSaysYes(await lookAt(abs(pic), calmFaceAsk));\n      const theirs = calm ? await characterIsIn(abs(pic), src) : false;"));
  assert.ok(eng.includes("await ckpt({ ckCalmFaces: JSON.stringify(calmFaces) });") && eng.includes("await keptOnJob(\"ckCalmFaces\")"));
  assert.ok(eng.includes("if (k in calmFaces) return calmFaces[k] ? abs(calmFaces[k]) : head;"), "tried once: a restarted film neither draws it twice nor tries again");
  assert.ok(eng.includes("return made ? abs(made) : head;"), "one that will not come: the head crop, as before");
  // every cut-in is shown it: the single, over the shoulder, the silent close-up, the solo stretch's picture
  assert.ok(eng.includes("const soloFace = drawn ? faceFor(speaker) : await calmFaceFor(speaker);") && eng.includes("const overFace = await calmFaceFor(speaker);") && eng.includes("designUrls: [await calmFaceFor(who)], aspect }));") && eng.includes("const head = await calmFaceFor(run.who);"));
});

/* ───────── D · no dissolve between two angles ───────── */

test("D: with the grammar a dissolve is only between a shot and the one that continues its last frame", () => {
  // every seam into or out of another picture is a straight cut
  assert.equal(seamOf({ grammar: true, continues: false }), "hard");
  assert.equal(seamOf({ grammar: true, continues: false, reframe: true }), "hard", "a new angle, a re-anchor, the shot after an over-the-shoulder");
  assert.equal(seamOf({ grammar: true, continues: true }), "soft", "the small invisible dissolve");
  assert.equal(seamOf({ grammar: true, continues: true, hard: true }), "hard", "a cut the engine already made straight stays straight");
  // without the grammar: exactly as it was
  assert.equal(seamOf({ grammar: false, continues: false }), "soft");
  assert.equal(seamOf({ grammar: false, continues: false, reframe: true }), "reframe");
  assert.equal(seamOf({ grammar: false, continues: true, hard: true }), "hard");
  const eng = read("app/lib/film-dialogue.server.ts");
  // `continues` is the REAL last frame of the clip before — never the frame handed on in its place after a cut-in
  assert.ok(eng.includes("const continues = i > 0 && !!lastClipFrame && seedAbs === abs(lastClipFrame);"));
  assert.ok(eng.includes("prevFrameUrl = (await extractLastFrame(outPath)) || undefined;\n    // (…kept as it is for the JOIN — item D: only a shot seeded from THIS frame continues this clip)\n    lastClipFrame = prevFrameUrl;"));
  assert.ok(eng.includes("if (i > 0 && grammar.on && seamOf({ grammar: true, continues, hard: hardSeams.has(i), reframe: softSeams.has(i) }) === \"hard\") { softSeams.add(i); hardSeams.add(i); }"));
  // the join reads the two sets as it always did, and a re-cut keeps a straight cut (`cut: "hard"` on the piece)
  assert.ok(eng.includes("const seams: SeamKind[] = clips.map((_, i) => (hardSeams?.has(i) ? \"hard\" : softSeams?.has(i) ? \"reframe\" : \"soft\"));"));
  assert.ok(read("app/lib/film-edit.server.ts").includes("if (i > 0 && p.shot.cut === \"hard\") hard.add(i);"));
});

/* ───────── E · the prompt in budget ───────── */

/** A spoken shot's clip prompt, put together the way the engine does (film-dialogue.server.ts): a horror film's
 *  16-word line, its tone and feeling, the film's one voice sentence, the staging's look-note with what happens,
 *  the listener alive, the sound line. */
const LINE = "She never spoke, never wrote one word in three years, so how does she know us?";
const EVENT = "Jamal hurries past the flattened empty bed to Valentina's side as she turns the folded note over in her hands and looks up at him";
function spokenPrompt(kind: "two" | "single", staging = "apart") {
  const rules = clipRules({ cartoon: false, sing: false, horror: true });
  const tone = "terrified, voice shaking";
  const f = feelingOf({ feel: "terrified, holding it down", tone });
  const fear = faceNote({ horror: true, tone, visual: EVENT, speaker: "VALENTINA", other: kind === "single" ? "" : "JAMAL" });
  // (beside heldClip the face note keeps only what it adds — acted-grammar.ts → faceBeside, the repair of 2026-12-01)
  const deliver = `${deliverLine(tone)} ${fear ? `${faceBeside(fear)} ` : ""}${heldClip("VALENTINA", f, { noSmileSaid: /\bsmiles? at any moment\b/.test(fear) })}`;
  const talk = kind === "single" ? soloTalk({ speaker: "VALENTINA", line: LINE, deliver }) : drawnTalk({ speaker: "VALENTINA", side: "right", other: "JAMAL", otherSide: "left", line: LINE, deliver });
  let play = kind === "single"
    ? { ...rules, look: FILM_SOLO_LOOK, lookTight: FILM_SOLO_LOOK_TIGHT, lookShort: FILM_SOLO_LOOK_TIGHT }
    : aliveRules(stagedRules(rules, { staging, event: EVENT, others: [] }), { listener: "JAMAL", speaker: "VALENTINA" });
  play = { ...play, steady: soundRule(play.steady, { words: ["room nine, a small dim hospital room at night", EVENT, LINE] }) };
  const voiceDesc = voiceSentence({ name: "VALENTINA", gender: "f", desc: "a glamorous Latina woman in her late twenties with long dark wavy hair" });
  return { ...fitSpoken({ talk, voiceDesc, ...play }), play, voiceDesc };
}

test("E: a 16-word line keeps the WHOLE look-note and the style tag in every staging, with room to spare", () => {
  assert.equal(LINE.split(/\s+/).length, 16);
  // (measured before, 2026-12-01: 2,797–2,839 characters whole — "fitted by giving up: most of the look-note" in every
  //  staging; a single 2,353. Now 2,385–2,427 and 2,095, nothing given up — and since the repair (faceBeside, the fear
  //  capped in heldClip) 2,363–2,405. A film that is not horror, and a horror film with a place line: acted-fifth-review.)
  for (const staging of Object.keys(ACTED_STAGINGS)) {
    const p = spokenPrompt("two", staging);
    assert.equal(p.gaveUp, "", `${staging}: ${p.gaveUp}`);
    assert.ok(p.prompt.length <= KLING_PROMPT_MAX - 60, `${staging}: ${p.prompt.length}`);
    assert.ok(p.prompt.includes(p.play.look) && p.prompt.includes(p.play.style), `${staging}: the whole look-note and the style tag`);
    assert.ok(p.prompt.includes(`"${LINE}"`) && p.prompt.includes("As the line is spoken, this happens once: Jamal hurries past the flattened empty bed"));
  }
  const single = spokenPrompt("single");
  assert.equal(single.gaveUp, "");
  assert.ok(single.prompt.length <= 2150, String(single.prompt.length));
});

test("E: each thing is said once — the voice, the smile, the listener's side, the sound", () => {
  const p = spokenPrompt("two").prompt;
  const count = (re: RegExp) => (p.match(re) || []).length;
  assert.equal(count(/voice,? the SAME/g), 1, "the film's one voice sentence — the talking directions' own is not said beside it");
  assert.ok(!p.includes("Keep VALENTINA's voice the SAME as in every other shot."));
  assert.equal(count(/\bno grin\b/g), 0, "the face note already says neither of them smiles");
  assert.equal(count(/on the left/gi), 1, "the listener is placed once, by the talking directions");
  assert.equal(count(/\bHeard:/g), 1);
  assert.ok(!p.includes("put that exact emotion and energy into the voice"));
  assert.ok(p.includes("Deliver it terrified, voice shaking — that emotion in the VOICE, never flat or monotone."));
  assert.ok(p.includes("JAMAL listens ALIVE — breathing, a shift of weight, eyes on VALENTINA — never frozen."));
  assert.ok(p.includes("As in the starting image — identical faces, hair, skin tone, clothing, lighting and place throughout; every beard, mustache and bit of stubble stays exactly as it is"));
  assert.ok(p.includes("Heard: only the one voice, faint room sound and what is done in the shot — no phone, alarm, beeping, music, announcement, other voices or crowd."));
  // talkOnce touches nothing where the film's voice sentence does not ride (a creature's designed voice, an old film)
  const talk = drawnTalk({ speaker: "HOWL", side: "left", other: "MEI", otherSide: "right", line: "Stay.", deliver: "" });
  assert.equal(talkOnce(talk, " HOWL's voice is a low growl; keep this exact voice in every shot."), talk);
  assert.equal(talkOnce(talk, ""), talk);
  assert.equal(deliverLine(""), "");
  // the engine: the short delivery where the face is told its feeling; the voice once; the listener's side once
  const eng = read("app/lib/film-dialogue.server.ts");
  // (round 13 — ACTED_HORROR_FACE: a light line in a horror film is said with its smiling parts out — acted-grammar.ts → horrorTone)
  assert.ok(eng.includes("? grammar.beats && !!speaker && !creatureNamed(speaker) ? deliverLine(horrorLightHere ? horrorTone(tone) : tone)"));
  // (talkOnce rides inside acted-grammar.ts → fitSpoken since the repair: the voice said once, and never left unsaid)
  assert.ok(eng.includes("fitSpoken({ lead: opensOn, talk: voiceLine, voiceDesc, spare: grammar.on && !!opensOn ? saidIsDone : \"\", ...playRules })"));
  assert.ok(eng.includes("others: !turnB && otherName && oSide && !(grammar.on && !heard && !!sSide && isTwoHander) ? [{ name: otherName, side: oSide }] : [],"));
  assert.ok(eng.includes("heldClip(o.speaker, shotFeeling, { noSmileSaid: /\\bsmiles? at any moment\\b/.test(said) })"));
});

/* ───────── F · the story's own figure is seen early ───────── */

const FIGURE = "the old patient";
const visuals = [
  "Valentina and Jamal push a wheeled supply cart slowly down the corridor, past room nine's half-open door.",
  "Jamal taps the chart in Valentina's hands.",
  "Valentina glances back at the half-open door of room nine.",
  "Jamal leans on the cart, looking down the corridor.",
  "A digital wall clock above the nurses station reads 2:30.",
  "Valentina pushes the door wider and stands over the single bed, its sheets flattened and cold beneath her hand.",
  "Valentina looks around the empty room.", "A folded note tucked under the pillow.", "Valentina turns to the door.",
  "Jamal hurries past the flattened empty bed to Valentina's side.", "The note in Valentina's hand.", "Valentina lowers the note.",
  "In the dark corner the old woman stands silent and still.",
];

test("F: is the figure SHOWN in the first third? — only a VISUAL counts, and a thing of hers is not her", () => {
  assert.equal(FIGURE_EARLY_SHOTS, 6);
  assert.equal(figureHead("the old patient in bed nine"), "patient");
  assert.equal(figureHead("the woman in the lake"), "woman");
  assert.equal(figureHead("The neighbour who never leaves his window"), "neighbour");
  // the fourth film: thirteen shots, a first third of five, and she is in none of them
  assert.deepEqual(figureShownEarly({ visuals, figure: FIGURE }), { third: 5, at: -1 });
  const shown = visuals.map((v, i) => (i === 2 ? "Valentina and Jamal stop at room nine's open door; far across the room the old patient sits upright in her bed, staring at the dark corner." : v));
  assert.deepEqual(figureShownEarly({ visuals: shown, figure: FIGURE }), { third: 5, at: 2 });
  // her bed, her chart, an empty bed, a shot she is gone from, an insert: none of them shows her
  for (const not of ["Jamal nods at the old patient's chart on the cart.", "The old patient's bed is empty.", "The patient is gone from room nine.", "Valentina walks past the patient's door."]) assert.equal(figureShownEarly({ visuals: visuals.map((v, i) => (i === 1 ? not : v)), figure: FIGURE }).at, -1, not);
  assert.equal(figureShownEarly({ visuals: shown, figure: FIGURE, beats: ["hold", "two", "insert", "two", "insert"] }).at, -1, "nobody is in an insert");
  // past the first third does not count; a film with no figure asks nothing
  assert.equal(figureShownEarly({ visuals: visuals.map((v, i) => (i === 6 ? "The old patient stands by the window." : v)), figure: FIGURE }).at, -1);
  assert.equal(figureShownEarly({ visuals, figure: "none" }).at, -1);
  assert.equal(figureShownEarly({ visuals: ["a", "b", "c", "d", "e", "f"], figure: FIGURE }).third, 2);
});

test("F: the one ask that sends the first third back — the same shots, places and speakers; one shot SHOWS her", () => {
  const scenes = visuals.map((v, i) => ({ visual: v, where: i < 5 ? "a dim hospital ward corridor at night" : "room nine", caption: [1, 3].includes(i) ? "JAMAL: You have checked that chart three times now." : i === 2 ? "VALENTINA: Bed nine never talks, she just stares at that one dark corner." : "", beat: i === 0 ? "hold" : i === 4 ? "insert" : "two" }));
  const ask = figureEarlyAsk({ idea: "Two night-shift nurses on a quiet hospital ward: the old patient in bed nine never speaks, she only stares at the dark corner of her room.", figure: FIGURE, entry: "the old patient, a frail woman in her eighties in a pale hospital gown", two: ["VALENTINA", "JAMAL"], scenes, third: 5 });
  for (const must of [
    "These are the first 5 shots of a 13-shot horror short film.",
    "the old patient is never SEEN before the film's last shot",
    "exactly ONE of them — never shot 1 — SHOWS the old patient",
    "SEEN BY THE TWO from where they stand",
    "names VALENTINA and JAMAL AND the old patient — by exactly that name",
    "far from the two, through the open door or across the room, small in the frame",
    "has no \"solo\"", "it is never an \"insert\" and never a \"react\"",
    "exactly 5 shots, in the same order, each with the WHERE it has; every line keeps its speaker",
    "What comes after is not yours to change — shot 6 is: Valentina pushes the door wider",
    "Return \"scenes\": exactly 5 objects",
  ]) assert.ok(ask.includes(must), must);
  assert.ok(ask.includes("3. WHERE: a dim hospital ward corridor at night | BEAT: two | CAPTION: VALENTINA: Bed nine never talks"));
  // the writer is told the same up front (so the ask is seldom needed)
  assert.ok(FIGURE_FAR_AND_DARK.includes("in the FIRST THIRD of the film, never shot 1 — as the two SEEING it from where they stand") && FIGURE_FAR_AND_DARK.includes("never an \"insert\" (nobody is in an insert) and never \"solo\""));
});

test("F: what comes back is held — and anything that does not hold leaves the script as written", () => {
  const scenes = visuals.map((v, i) => ({ visual: v, where: i < 5 ? "the corridor" : "room nine", caption: i === 1 ? "JAMAL: You have checked that chart three times." : i === 2 ? "VALENTINA: She just stares at that one dark corner." : "", beat: i === 0 ? "hold" : i === 4 ? "insert" : "two", ...(i === 4 ? { thing: "a digital wall clock", reads: "2:30" } : {}), ...(i >= 5 && i <= 8 ? { solo: "VALENTINA" } : {}), feel: "uneasy" }));
  const back = scenes.slice(0, 5).map((s) => ({ visual: s.visual, caption: s.caption, beat: s.beat, ...(s.thing ? { thing: s.thing, reads: s.reads } : {}) }));
  back[3] = { visual: "Valentina and Jamal stand at room nine's open door; far across the room the old patient sits upright in her bed, staring at the dark corner.", caption: "", beat: "hold", secs: 7 } as typeof back[number];
  const took = takeFigureEarly(scenes, back, { third: 5, figure: FIGURE, speakers: ["VALENTINA", "JAMAL"] });
  assert.equal(took.took, true, took.why);
  assert.equal(took.at, 3);
  assert.equal(took.scenes.length, 13);
  assert.deepEqual(took.scenes.slice(5), scenes.slice(5), "everything after the first third is untouched — the same ending");
  assert.equal(took.scenes[3].where, "the corridor", "each shot keeps its own WHERE: the two do not go in");
  assert.equal(took.scenes[3].beat, "hold");
  assert.equal((took.scenes[3] as { secs?: number }).secs, 7);
  assert.equal(took.scenes[4].beat, "insert");
  assert.equal((took.scenes[4] as { thing?: string }).thing, "a digital wall clock");
  // not held: a shot short, a line by somebody else, no VISUAL, the figure still unseen, the figure in a solo shot
  assert.equal(takeFigureEarly(scenes, back.slice(0, 4), { third: 5, figure: FIGURE, speakers: ["VALENTINA", "JAMAL"] }).took, false);
  assert.equal(takeFigureEarly(scenes, back.map((b, i) => (i === 1 ? { ...b, caption: "KEEPER: Go home." } : b)), { third: 5, figure: FIGURE, speakers: ["VALENTINA", "JAMAL"] }).took, false);
  assert.equal(takeFigureEarly(scenes, back.map((b, i) => (i === 1 ? { ...b, visual: "" } : b)), { third: 5, figure: FIGURE, speakers: ["VALENTINA", "JAMAL"] }).took, false);
  const unseen = takeFigureEarly(scenes, scenes.slice(0, 5).map((s) => ({ visual: s.visual, caption: s.caption, beat: s.beat })), { third: 5, figure: FIGURE, speakers: ["VALENTINA", "JAMAL"] });
  assert.equal(unseen.took, false);
  assert.ok(unseen.why.includes("still does not show the figure"));
  assert.deepEqual(unseen.scenes, scenes);
  assert.equal(takeFigureEarly(scenes, "nonsense", { third: 5, figure: FIGURE, speakers: [] }).took, false);
  const soloed = scenes.map((s, i) => (i === 3 ? { ...s, solo: "VALENTINA" } : s));
  assert.ok(takeFigureEarly(soloed, back, { third: 5, figure: FIGURE, speakers: ["VALENTINA", "JAMAL"] }).why.includes("alone in"));
});

test("F: the engine films such a shot as a SIGHTING — her own portrait drawn far off into the place's picture", () => {
  const cast = ["VALENTINA, a nurse in her late twenties", "JAMAL, a nurse in his thirties", "the old patient, a frail woman in her eighties in a pale hospital gown"];
  const s = sightingOf({
    moment: "Valentina and Jamal stand at room nine's open door; far across the room the old patient sits upright in her bed, staring at the dark corner.",
    startedFrom: ["Valentina and Jamal push a wheeled supply cart slowly down the corridor, past room nine's half-open door."],
    speakers: ["VALENTINA", "JAMAL"], cast, names: ["VALENTINA", "JAMAL"],
  });
  assert.ok(s, "the shot's words put the film's own figure in view: it is drawn into the place's picture");
  assert.ok(/patient/i.test(`${s!.who} ${s!.entry}`), `${s!.who} | ${s!.entry}`);
  // …and the writer's side is wired where a line too long is sent back: once, before the beats are tidied
  const eng = read("app/lib/film-engine.server.ts");
  const at = eng.indexOf("const seen = figureShownEarly({ visuals: list.map((s) => s.visual), figure: fig, beats: beatsSaid });");
  assert.ok(at > 0 && at < eng.indexOf("const held = tidyBeats(list,"));
  // (since the thirteen-shot nurse film, 2026-12-01: held on the WHOLE script whichever way it was written — a film written in
  //  parts too — with the ending's rules beside it, in ONE ask: acted-grammar.ts → heldFaults/heldAsk/takeHeld,
  //  tests/acted-parts-held.test.ts. The figure-early rule itself is heldFaults' R2, at FIGURE_EARLY_SHOTS and up.)
  // (round 6c: every acted genre is held there — horror's own rules horror's alone: tests/acted-writer-round6c.test.ts)
  assert.ok(eng.includes("if (acted && grammar.beats && list.length >= 2 && (horrorHeld || everyHeld) && !asWritten) {") && eng.includes("const horrorHeld = !!grammar.restraint;"));
  assert.ok(!eng.includes("!actedThreat && !inParts && list.length >= FIGURE_EARLY_SHOTS"), "a film written in parts is held too");
  // (…held to every one of the film's own people — figureTwo, tests/acted-fifth-review.test.ts)
  assert.ok(eng.includes("const took = takeHeld(list, answer.scenes, { faults, speakers: lineBy, place, check, ...(counted ? { added: answer.added } : {}) });"));
  assert.ok(eng.includes("the script stays as written"));
});
