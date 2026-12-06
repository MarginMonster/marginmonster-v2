/* A–F REPAIRED, AND THE FIFTH FILM'S REVIEW (2026-12-01) — MEI + OMAR, house-sitting, eight shots written in TWO PARTS:
 *   the repair of A–F: the calm face keeps the beard (calmSameAsk) · the absent one is not named (withoutAbsent) · a film
 *     that is not horror keeps its look-note too (SAID_IS_DONE, faceBeside, fitSpoken) · a solo-marked shot is never cut
 *     over the absent one's shoulder, and a picture that would not come is not drawn again (soloMarkedPlan, soloRunKept) ·
 *     the voice stays said (fitSpoken) · the early figure is never in the first shot of its place (takeFigureEarly,
 *     figureTwo);
 *   G · the ending is not lost (figureInScript, partsFigure); H · the dog is in the picture (alsoInPlace); I · the place
 *     is where they have arrived (onTheWay, placeShotOf); J · fear, underplayed (heldFace, heldClip); K · down the stairs,
 *     upright (stairsNote).
 * Fixtures use the stock cast only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  FEAR_HELD, FIGURE_PLAN, PLAN_SEEN, SAID_IS_DONE, SAID_IS_DONE_FRAME, SOUND_OFF, SOUND_OFF_PART, STAIRS_UPRIGHT,
  aliveRules, alsoInPlace, calmSameAsk, deliverLine, faceBeside, feelingOf, feelsFear, figureInScript, figureTwo, fitSpoken, heldClip, heldFace,
  onTheWay, partsFigure, placeShotOf, soloMarkedPlan, soloRunKept, soundRule, stairsNote, takeFigureEarly, talkOnce, voiceSentence, withoutAbsent,
} from "../app/lib/acted-grammar.ts";
import { ACTED_STAGINGS, actLead, drawnTalk, faceNote, heardTalk, pushInOf, stagedRules } from "../app/lib/acted-staging.ts";
import { KLING_PROMPT_MAX, clipRules, fitClipPrompt } from "../app/lib/clip-prompt.ts";

const read = (p: string) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const QUOTES = /["“”«»]/;
const eng = read("app/lib/film-dialogue.server.ts");
const writer = read("app/lib/film-engine.server.ts");

/* The fifth film, as its writer wrote it — shots 1, 2, 4, 5 and 8 in its own words (the task's record of the script);
 * shots 3, 6 and 7 carry their lines, with plain VISUALs of the kind the writer gives. */
const HALL = "the upstairs hallway of a big old house at night", STAIR = "the bottom of a basement stair";
const house = {
  pair: ["MEI", "OMAR"],
  places: [HALL, HALL, HALL, HALL, STAIR, STAIR, STAIR, STAIR],
  visuals: [
    "Mei and Omar walk slowly along the upstairs hallway, checking each door they pass.",
    "Mei stops dead and points: the basement door they locked an hour ago stands wide open.",
    "Omar stares at the open basement door, the key ring still in his hand.",
    "MEI crouches low in the hallway, reaching toward the shadow by the far wall where the dog presses flat.",
    "Omar steps down first, phone flashlight raking the walls.",
    "Omar sweeps the phone light across stacked cardboard boxes and an old iron furnace against the wall.",
    "Mei grips Omar's sleeve, staring past him at the far corner.",
    "A tall figure in a stained, torn housecoat stands facing the corner, its skin pale as old candle wax.",
  ],
  captions: [
    "", "MEI: Omar, that door was shut an hour ago, I watched you lock it myself.", "OMAR: I turned the key myself, I heard it catch, I swear on my life.",
    "MEI: Hey, come here, it's okay, nobody's going to hurt you, come on.", "", "OMAR: Nobody's down here, see, it's just boxes and that old furnace against the wall.",
    "MEI: There's someone standing there, in the corner, facing the wall.", "",
  ],
  cast: ["MEI, a young woman in her late twenties with long straight black hair", "OMAR, a man in his early thirties with a short dark beard"],
};

/* ───────── the repair of C · the calm face keeps the beard ───────── */

test("C repaired: the calm face is looked at beside the head it was edited from — the beard, the moustache, the glasses, the hair", () => {
  for (const must of ["image 1 is an edit of that same photo", "the hair the same length, colour and style", "a beard, a moustache, stubble and glasses each present in both or absent in both", "Ignore the mouth and the expression", "Answer YES or NO and nothing else."]) assert.ok(calmSameAsk.includes(must), must);
  // kept only when all THREE looks say so — calm, the same person, the same hair and beard — and the log says which failed
  // (with ACTED_IDENTITY_READS on, the sixth film's repair reads each picture by itself instead — calmHeld,
  //  tests/acted-identity-reads.test.ts; with it off, the two-image question exactly as here)
  assert.ok(eng.includes("const same = theirs ? (readsOn ? await calmHeld(abs(pic), head, src, n.trim()) : lookSaysYes(await lookTwo(abs(pic), head, calmSameAsk))) : false;"));
  assert.ok(eng.includes("if (calm && theirs && same) made = pic;"));
  assert.ok(eng.includes("calm, but the hair, beard, moustache or glasses changed"));
});

/* ───────── the repair of A · the absent one is not named ───────── */

test("A repaired: a shot one of the two is alone in never names the other — not in its clip, not in its picture", () => {
  // the shot the solo rule allows — a line CALLED OUT to the other
  assert.equal(withoutAbsent("Valentina spins to the doorway and shouts down the corridor for Jamal", "JAMAL"), "Valentina spins to the doorway.");
  assert.equal(withoutAbsent("Valentina looks at the door Jamal left through. She sets the chart down.", "JAMAL"), "She sets the chart down.");
  assert.equal(withoutAbsent("Valentina and Jamal stare at the bed", "JAMAL"), "", "nothing left: a held, quiet beat");
  // words that do not name them come back as they came
  const plain = "Valentina pushes the door wider and stands over the single bed, its sheets flattened and cold beneath her hand";
  assert.equal(withoutAbsent(plain, "JAMAL"), plain);
  assert.equal(withoutAbsent(plain, ""), plain);
  assert.equal(withoutAbsent("Valentina, alone at the window, mouths his name: Jamal", "JAMAL"), "Valentina, alone at the window.");
  // the engine: the spoken shot's "As the line is spoken", the wordless one's words, the stretch's picture, a close-up, a
  // move and an insert in such a shot — and a move's picture no longer says "JAMAL is NOT in this shot"
  assert.ok(eng.includes("const absentHere = soloName ? [spkA, spkB].find((n) => !!n && fnm(n) !== fnm(soloName)) || \"\" : \"\";"));
  assert.ok(eng.includes("const does = soloSpoken ? clipEvent(absentOut(eventAt(i)), 150) : \"\";"));
  // (…its words are the shot's own — clipWords: eventAt(i), less the sighted one where its start picture does not show them,
  //  round 6: tests/acted-round6-picture.test.ts)
  assert.ok(eng.includes("const told = quietOn && !lastReveal && !sighted ? unspoken(absentOut(clipWords)) : clipWords;"));
  // (round 12's repair: …or a sighting not used because she could not be seen — sightUnseen)
  assert.ok(eng.includes("const clipWords = heldFig && heldShown === false ? withoutFigure(eventAt(i), heldFig.who) : sightUnseen ? withoutFigure(eventAt(i), sightUnseen) : eventAt(i);"));
  assert.ok(eng.includes("moment: beatOf(first) === \"insert\" ? \"\" : withoutAbsent(first?.visual, run.other)"));
  // (RAISED ON PURPOSE — the owner, 2026-12-06: 'millions of films … all realms' — overfit audit §4.2; it was
  //  "feeling: absentOut(scene.visual) });" — the close-up is now also told whether its feeling is fear (`afraid`), after the
  //  same absentOut words)
  assert.ok(eng.includes("now: absentOut(scene.visual) })") && eng.includes("feeling: absentOut(scene.visual), afraid: ") && eng.includes("event: absentOut(scene.visual) });") && eng.includes("visual: absentOut(scene.visual), reads: scene.reads,"));
  assert.ok(eng.includes("other: soloName ? \"\" : [spkA, spkB].find((n) => !!n && nameTok(n) !== nameTok(who)) || \"\""));
  assert.ok(eng.includes("its words named ${absentHere}, who is not in it"));
});

/* ───────── the repair of A · a solo-marked shot filmed with the two ───────── */

test("A repaired: a solo-marked shot whose picture did not come is never cut over the absent one's shoulder", () => {
  assert.equal(soloMarkedPlan("over", true), "single");
  assert.equal(soloMarkedPlan("two", true), "two");
  assert.equal(soloMarkedPlan("single", true), "single");
  assert.equal(soloMarkedPlan(null, true), null);
  assert.equal(soloMarkedPlan("over", false), "over", "a shot nobody marked: as the writer planned it");
  assert.ok(eng.includes("const soloMarked = beatsOn && !soloName && !!scene.solo;"));
  assert.ok(eng.includes("const shotPlanOf: typeof shotPlanOfIn = (s) => (soloName || afterRun ? \"two\" : soloMarkedPlan(shotPlanOfIn(s), soloMarked));"));
  // …and the engine's own over-the-shoulder rule (every other two-shot) is not dealt to it either
  assert.ok(eng.includes("(!cutDeed || ownDeed) && tr !== \"location\" && !soloMarked"));
});

test("A repaired: a stretch's picture that would not come is kept as that — a restart does not draw it again", () => {
  const run = { from: 5, who: "VALENTINA" };
  const disk = (u: string) => u === "/renders/solo.jpg";
  assert.deepEqual(soloRunKept({ url: "/renders/solo.jpg", who: "VALENTINA", from: 5 }, run, disk), { state: "picture", url: "/renders/solo.jpg" });
  assert.deepEqual(soloRunKept({ url: "", who: "VALENTINA", from: 5 }, run, disk), { state: "failed", url: "" });
  // another stretch, another person, a picture no longer on disk, nothing kept: drawn
  assert.equal(soloRunKept({ url: "", who: "VALENTINA", from: 6 }, run, disk).state, "");
  assert.equal(soloRunKept({ url: "", who: "JAMAL", from: 5 }, run, disk).state, "");
  assert.equal(soloRunKept({ url: "/renders/gone.jpg", who: "VALENTINA", from: 5 }, run, disk).state, "");
  assert.equal(soloRunKept(null, run, disk).state, "");
  assert.equal(soloRunKept({ url: "" }, null, disk).state, "");
  assert.ok(eng.includes("await ckpt({ ckSoloRun: JSON.stringify({ url: soloRunPic, who: runPlan.who, from: runPlan.from }) });\n        if (!soloRunPic)"), "kept either way");
  assert.ok(eng.includes("const k = soloRunKept(JSON.parse((await keptOnJob(\"ckSoloRun\")) ?? \"null\"), soloRunPlan, onDisk);"));
  assert.ok(eng.includes("did not come before the restart"));
});

/* ───────── the repair of E · a film that is not horror keeps its look-note ───────── */

const LINE = "She never spoke, never wrote one word in three years, so how does she know us?";
const EVENT = "Jamal hurries past the flattened empty bed to Valentina's side as she turns the folded note over in her hands and looks up at him";
const PLACE_LINE = "The door stays shut the whole shot — nothing opens it.";
/** A spoken staged two-shot's clip prompt, put together the way film-dialogue.server.ts does now. */
function twoShot(o: { horror: boolean; staging: string; tone: string; feel: string; place?: string }) {
  const rules = clipRules({ cartoon: false, sing: false, horror: o.horror });
  const f = feelingOf({ feel: o.feel, tone: o.tone });
  const said = faceNote({ horror: o.horror, tone: o.tone, visual: EVENT, speaker: "VALENTINA", other: "JAMAL" });
  const done = o.horror ? "" : SAID_IS_DONE;
  const deliver = `${deliverLine(o.tone)} ${said ? `${faceBeside(said)} ` : ""}${heldClip("VALENTINA", f, { noSmileSaid: /\bsmiles? at any moment\b/.test(said) })}${done ? ` ${done}` : ""}`;
  const talk = drawnTalk({ speaker: "VALENTINA", side: "right", other: "JAMAL", otherSide: "left", line: LINE, deliver });
  let play = aliveRules(stagedRules(rules, { staging: o.staging, event: EVENT, others: [] }), { listener: "JAMAL", speaker: "VALENTINA" });
  if (o.place) play = { ...play, steady: `${play.steady} ${o.place}` };
  play = { ...play, steady: soundRule(play.steady, { words: ["room nine, a small dim hospital room at night", EVENT, LINE] }) };
  const lead = o.horror ? "" : actLead(EVENT);
  if (lead) play = { ...play, steady: pushInOf(play.steady) };
  const voiceDesc = voiceSentence({ name: "VALENTINA", gender: "f", desc: "a glamorous Latina woman in her late twenties with long dark wavy hair" });
  return { ...fitSpoken({ lead, talk, voiceDesc, spare: lead ? done : "", ...play }), play };
}

test("E repaired: a 16-word line keeps the WHOLE look-note and the style tag in a film that is NOT horror, opening on what is done", () => {
  // (measured, 2026-12-01: 2,679–2,850 characters whole, "most of the look-note" given up in five stagings of six. Now
  //  2,449–2,529 whole — said-is-done is left out where it would not fit — and 2,449–2,498 sent, nothing given up.)
  for (const staging of Object.keys(ACTED_STAGINGS)) for (const [tone, feel] of [["terrified, voice shaking", "terrified, holding it down"], ["annoyed, too tired to argue", "annoyed, too tired to argue"], ["quietly", "frozen, breath caught"]]) {
    const p = twoShot({ horror: false, staging, tone, feel });
    assert.equal(p.gaveUp, "", `${staging} / ${tone}: ${p.gaveUp}`);
    assert.ok(p.prompt.length <= KLING_PROMPT_MAX, `${staging}: ${p.prompt.length}`);
    assert.ok(p.prompt.includes(p.play.look) && p.prompt.includes(p.play.style), `${staging}: the whole look-note and the style tag`);
    assert.ok(p.prompt.startsWith("From the FIRST frame, real body motion: Jamal hurries past"), "it still opens on what is done");
    assert.ok(!p.prompt.includes("whoever says they will stay stays"), "the 252-character sentence is gone");
  }
});

test("E repaired: a horror film's 16-word line with ONE place line keeps the whole look-note, with room", () => {
  for (const staging of Object.keys(ACTED_STAGINGS)) for (const [tone, feel] of [["terrified, voice shaking", "terrified, holding it down"], ["annoyed, too tired to argue", "annoyed, too tired to argue"]]) {
    const p = twoShot({ horror: true, staging, tone, feel, place: PLACE_LINE });
    assert.equal(p.gaveUp, "", `${staging}: ${p.gaveUp}`);
    assert.ok(p.prompt.length <= KLING_PROMPT_MAX - 35, `${staging}: ${p.prompt.length}`);
    assert.ok(p.prompt.includes(p.play.look) && p.prompt.includes(PLACE_LINE));
  }
});

test("E repaired: what is said is done, in fewer words — and the face note says only what heldClip does not", () => {
  assert.equal(SAID_IS_DONE, "Nobody does the opposite of what is said.");
  assert.ok(SAID_IS_DONE_FRAME.length <= 90 && SAID_IS_DONE_FRAME.includes("both stay in frame until the line ends"));
  // the tone is not said a third time; the fear is not ordered SHOWN (item J)
  assert.equal(faceBeside("Both faces fit this moment, which is annoyed, too tired to argue: nobody wears an expression that fights it."), "Both faces fit this moment.");
  assert.equal(faceBeside("The face fits this moment, which is wistful: nobody wears an expression that fights it."), "The face fits this moment.");
  assert.equal(faceBeside("Neither VALENTINA nor JAMAL smiles at any moment: both faces show fear."), "Nobody smiles at any moment.");
  assert.equal(faceBeside("MEI does not smile at any moment: the face shows fear."), "MEI does not smile at any moment.");
  assert.equal(faceBeside("Nobody smiles at any moment: every face shows fear."), "Nobody smiles at any moment.");
  assert.equal(faceBeside(""), "");
  assert.equal(faceBeside("Something else entirely."), "Something else entirely.");
  // the engine: the short sentence under the grammar (the old one with ACTED_GRAMMAR=off), left out where it does not fit
  assert.ok(eng.includes("const saidIsDone = !horror && !silent && !single ? (grammar.on ? (chainStaging ? SAID_IS_DONE : SAID_IS_DONE_FRAME) : DO_WHAT_IS_SAID) : \"\";"));
  assert.ok(eng.includes("const DO_WHAT_IS_SAID = \"Nobody does the opposite of what is being said: whoever says they will stay stays,"), "the old sentence is kept for ACTED_GRAMMAR=off");
  assert.ok(eng.includes("fitSpoken({ lead: opensOn, talk: voiceLine, voiceDesc, spare: grammar.on && !!opensOn ? saidIsDone : \"\", ...playRules })"));
  assert.ok(eng.includes("${said ? `${faceBeside(said)} ` : \"\"}${heldClip(o.speaker, shotFeeling, { noSmileSaid: /\\bsmiles? at any moment\\b/.test(said) })}"));
});

/* ───────── the repair of E · the voice stays said ───────── */

test("E repaired: where even the voice sentence is given up, the talking directions keep their own — the voice is never left unsaid", () => {
  // a shot that opens on a sound, a long line, two place lines: the fitter's last step drops the voice timbre
  const words = "I heard it again just now, three slow knocks from inside the wall behind the bed, and then something dragging across the floor upstairs where nobody has lived for years and years and years".split(" ");
  const line = `${words.slice(0, 34).join(" ")}.`;
  const rules = clipRules({ cartoon: false, sing: false, horror: true });
  const deliver = `${deliverLine("terrified, voice shaking")} Nobody smiles at any moment. ${heldClip("MEI", feelingOf({ feel: "frozen, breath caught" }), { noSmileSaid: true })}`;
  const talk = heardTalk({ event: "A slow knock sounds from inside the wall behind them", unseen: true, speaker: "MEI", side: "left", line, other: "OMAR", otherSide: "right", deliver, reply: null });
  let play = aliveRules(stagedRules(rules, { staging: "apart", event: "A slow knock sounds from inside the wall behind them", others: [], heard: true }), { listener: "OMAR", speaker: "MEI" });
  play = { ...play, steady: `${play.steady} ${PLACE_LINE} The tent door stays zipped shut the whole shot — nothing opens it.` };
  const voiceDesc = voiceSentence({ name: "MEI", gender: "f", desc: "a quiet young woman in her late twenties" });
  const once = fitClipPrompt({ voice: talkOnce(talk, voiceDesc), voiceDesc, ...play });
  assert.ok(once.gaveUp.includes("the voice timbre") && !once.prompt.includes("voice the SAME") && !once.prompt.includes("voice, the SAME"), "before: nothing said the voice stays the same");
  const now = fitSpoken({ talk, voiceDesc, ...play });
  assert.equal(now.refit, true);
  assert.ok(now.prompt.includes("Keep MEI's voice the SAME as in every other shot.") && now.prompt.length <= KLING_PROMPT_MAX);
  // where the voice sentence fits, it is said once, as before
  const short = fitSpoken({ talk: drawnTalk({ speaker: "MEI", side: "left", other: "OMAR", otherSide: "right", line: "Stay close.", deliver: "" }), voiceDesc, ...play });
  assert.equal(short.refit, false);
  assert.ok(!short.prompt.includes("Keep MEI's voice the SAME") && short.prompt.includes("MEI's voice, the SAME in every shot"));
  // …and the log of the wordless sound line prints whole
  assert.ok(eng.includes("heardNow.match(/Heard: [^.]*(?:\\. No voice — [^.]*)?\\./)"));
  const silent = soundRule("The only sound is the place itself and what happens in it. No voice at all. No music.", { silent: true });
  assert.ok(/Heard: [^.]*(?:\. No voice — [^.]*)?\./.exec(silent)![0].endsWith("other voices or crowd."));
});

/* ───────── the repair of F · never the first shot of its place ───────── */

test("F repaired: a rewrite that shows the figure in shot 1, or in the first shot of a place, is NOT taken", () => {
  const FIGURE = "the old patient";
  const scenes = [
    { visual: "Valentina and Jamal push a supply cart down the corridor.", where: "the corridor", caption: "", beat: "hold" },
    { visual: "Jamal taps the chart.", where: "the corridor", caption: "JAMAL: You have checked that chart three times.", beat: "two" },
    { visual: "Valentina stands in the doorway of room nine.", where: "room nine", caption: "VALENTINA: She never sleeps.", beat: "two" },
    { visual: "Valentina looks back at Jamal.", where: "room nine", caption: "VALENTINA: She just stares.", beat: "two" },
    { visual: "Jamal shrugs.", where: "room nine", caption: "JAMAL: Every night.", beat: "two" },
    { visual: "The bed is empty.", where: "room nine", caption: "", beat: "two" },
    { visual: "Valentina lifts the pillow.", where: "room nine", caption: "VALENTINA: There is a note.", beat: "two" },
    { visual: "Jamal reads over her shoulder.", where: "room nine", caption: "JAMAL: Read it slow.", beat: "two" },
    { visual: "In the dark corner the old patient stands still.", where: "room nine", caption: "", beat: "" },
  ];
  const speakers = ["VALENTINA", "JAMAL"];
  const at = (i: number, v: string) => scenes.slice(0, 2).map((s, k) => ({ visual: k === i ? v : s.visual, caption: s.caption, beat: s.beat }));
  const seen = "Valentina and Jamal stop; far across the room the old patient sits upright in her bed, staring at the dark corner.";
  const first = takeFigureEarly(scenes, at(0, seen), { third: 2, figure: FIGURE, speakers });
  assert.equal(first.took, false);
  assert.ok(first.why.includes("the FIRST shot of its place"), first.why);
  assert.equal(takeFigureEarly(scenes, at(1, seen), { third: 2, figure: FIGURE, speakers }).took, true, "shot 2, in the corridor it shares with shot 1");
  // the first shot of ANOTHER place inside the first third: not taken either
  const back = scenes.slice(0, 3).map((s, k) => ({ visual: k === 2 ? seen : s.visual, caption: s.caption, beat: s.beat }));
  assert.ok(takeFigureEarly(scenes, back, { third: 3, figure: FIGURE, speakers }).why.includes("shot 3, the FIRST shot of its place"));
});

test("F repaired: the two named in the ask are the place's two — not \"VALENTINA and the second\"", () => {
  const captions = ["", "VALENTINA: Bed nine never talks.", "VALENTINA: She just stares.", "", "JAMAL: Three years on this floor.", "VALENTINA: Read it slow."];
  // only one speaks in the first third: the chosen people fill it, written as the captions write them
  assert.deepEqual(figureTwo({ chosen: ["Valentina", "Jamal"], captions, third: 3 }), { two: ["VALENTINA", "JAMAL"], speakers: ["VALENTINA", "JAMAL"] });
  // nobody chosen: the film's later speakers
  assert.deepEqual(figureTwo({ chosen: [], captions, third: 3 }).two, ["VALENTINA", "JAMAL"]);
  // the first third's own two, when it has two
  assert.deepEqual(figureTwo({ chosen: ["RAJ", "MEI", "VALENTINA", "JAMAL"], captions: ["", "VALENTINA: a", "JAMAL: b", "RAJ: c", "MEI: d", ""], third: 3 }).two, ["VALENTINA", "JAMAL"]);
  assert.deepEqual(figureTwo({ chosen: ["RAJ", "MEI", "VALENTINA", "JAMAL"], captions: ["", "VALENTINA: a", "JAMAL: b", "RAJ: c", "MEI: d", ""], third: 3 }).speakers, ["RAJ", "MEI", "VALENTINA", "JAMAL"]);
  assert.ok(writer.includes("const { two, speakers: lineBy } = figureTwo({ chosen: castChosen.filter((c) => c.kind !== \"monster\").map((c) => c.name), captions: list.map((s) => s.caption), third: seen.third });"));
  // (the ask is held to them — since 2026-12-01 the one held ask of the whole script: acted-grammar.ts → takeHeld)
  // (round 6c: …and COUNT's added shots ride the same call)
  assert.ok(writer.includes("{ faults, speakers: lineBy, place, check, ...(counted ? { added: answer.added } : {}) }"));
});

/* ───────── G · the ending is not lost ───────── */

test("G: a film written in parts whose plan named nobody is \"none\" only when no VISUAL shows anybody — the fifth film's did", () => {
  const shown = figureInScript({ visuals: house.visuals, people: house.pair, cast: house.cast });
  assert.ok(shown && shown.at === 7 && /figure/i.test(shown.who), JSON.stringify(shown));
  assert.equal(partsFigure("", shown), "", "read off the script, as a film written in one answer has it");
  assert.equal(partsFigure("the woman in the cellar", shown), "the woman in the cellar", "a plan's third entry, as before");
  // the same film ending on what they FIND: nobody in any VISUAL — "none", as before
  const found = house.visuals.map((v, i) => (i === 7 ? "Mei and Omar freeze on the bottom step, staring at the empty corner." : v));
  assert.equal(figureInScript({ visuals: found, people: house.pair, cast: house.cast }), null);
  assert.equal(partsFigure("", null), "none");
  // the dog, the shadow by the wall, a sound: nobody
  assert.equal(figureInScript({ visuals: [house.visuals[3], "A slow scrape sounds from somewhere below them."], people: house.pair, cast: house.cast }), null);
  // the plan is told the third entry is REQUIRED when the ending shows somebody
  assert.ok(FIGURE_PLAN.includes("whenever the film's ENDING SHOWS somebody or something besides the two") && FIGURE_PLAN.includes("it is REQUIRED"));
  // the writer's engine: only a long film, only with no figure said and no third entry; the log says so
  assert.ok(writer.includes("const shownInParts = acted && grammar.restraint && !actedThreat && inParts && !saidFigure && !thirdName"));
  assert.ok(writer.includes(": inParts ? partsFigure(thirdName, shownInParts) : \"\";"));
  assert.ok(writer.includes("NOT \"none\" — the engine reads the figure off the script"));
});

/* ───────── H · the dog is in the picture ───────── */

test("H: an animal a place's later shot shows is in the place's picture — the fifth film's dog", () => {
  const places = house.places;
  assert.equal(alsoInPlace({ visuals: house.visuals, places, at: 0, names: house.pair }), "Also in this place, in this very picture: the dog presses flat by the far wall.");
  // the picture's own shot names it already: nothing
  assert.equal(alsoInPlace({ visuals: house.visuals, places, at: 3, names: house.pair }), "");
  // another place: nothing; an animal that is gone, dead or only owned: nothing
  assert.equal(alsoInPlace({ visuals: house.visuals, places, at: 4, names: house.pair }), "");
  for (const not of ["The dog is gone from its basket.", "Omar fills the dog's bowl.", "There is no sign of the dog."]) assert.equal(alsoInPlace({ visuals: ["Mei and Omar in the kitchen.", not], places: ["k", "k"], at: 0, names: house.pair }), "", not);
  // a person in its clause is left out of it
  assert.equal(alsoInPlace({ visuals: ["Mei and Omar in the kitchen.", "Omar kneels by the old grey cat, stroking it."], places: ["k", "k"], at: 0, names: house.pair }), "Also in this place, in this very picture: the old grey cat.");
  assert.ok(!QUOTES.test(alsoInPlace({ visuals: house.visuals, places, at: 0 })));
  // the writer is told too — for a whole film and for one part of a long one
  for (const brief of [SOUND_OFF, SOUND_OFF_PART]) for (const must of ["the two have ARRIVED", "never still on the way there", "the dog pressed flat by the far wall, the boxes, the old furnace", "is named in that FIRST shot's VISUAL too"]) assert.ok(brief.includes(must), must);
  // the engine: said beside a picture about to be drawn, after its upright note
  assert.ok(eng.includes("if (action && placeAlsoNow) action = `${action} ${placeAlsoNow}`;"));
  assert.ok(eng.includes("alsoInPlace({ visuals: scenesArr.map((s) => s.visual), places: scenesArr.map((_, j) => locKeyAt(j)), at: masterAt, names: [spkA, spkB, ...peopleNames] })"));
});

/* ───────── I · the place is where they have arrived ───────── */

test("I: a place whose first shot has them still on the stairs is drawn from the shot where they have arrived", () => {
  assert.equal(onTheWay(house.visuals[4], STAIR), true, "Omar steps down first");
  assert.equal(onTheWay(house.visuals[5], STAIR), false);
  assert.equal(onTheWay("They creep down the cellar steps, one at a time.", "the cellar"), true);
  assert.equal(onTheWay("Mei and Omar stand on the stairs, listening.", "the basement"), true);
  // a corridor walked down is the corridor; going down a hill is no stair
  assert.equal(onTheWay("Valentina and Jamal walk down the corridor, past room nine.", "the ward corridor"), false);
  assert.equal(onTheWay("Raj heads down the path to the lake.", "the lake shore"), false);
  const wheres = house.places;
  assert.equal(placeShotOf({ at: 4, visuals: house.visuals, wheres, places: house.places }), 5, "the basement is drawn from shot 6: boxes, the furnace");
  assert.equal(placeShotOf({ at: 0, visuals: house.visuals, wheres, places: house.places }), 0, "a first shot that has arrived: as always");
  // a later shot that may not be the place's picture is passed over; none: the first shot, as before
  assert.equal(placeShotOf({ at: 4, visuals: house.visuals, wheres, places: house.places, usable: (j) => j !== 5 }), 6);
  assert.equal(placeShotOf({ at: 4, visuals: house.visuals, wheres, places: house.places, usable: () => false }), 4);
  // the writer is told the same, and a long film's plan
  assert.ok(PLAN_SEEN.includes("never the way between two places (the stairs down to it)"));
  // the engine: only with the beats; never a shot that puts a figure in view, an insert, the last shot, a solo shot
  assert.ok(eng.includes("if (beatOf(scenesArr[i]) !== \"insert\") return (locFirst.get(locKeyAt(i)) ?? i) === i ? placeShotAt(i) : i;"));
  assert.ok(eng.includes("usable: (k) => beatOf(scenesArr[k]) !== \"insert\" && k !== scenesArr.length - 1 && !scenesArr[k].solo && !figureSeenAt(k)"));
  assert.ok(eng.includes("if (!beatsOn) return i;"), "ACTED_GRAMMAR=off: its first shot, as before");
  assert.ok(eng.includes("has the two still ON THE WAY there: the place's picture is drawn from shot"));
});

/* ───────── J · fear, underplayed ───────── */

test("J: fear is capped the way the smile is — a little wider in the eyes, never a gasp or a scream face", () => {
  const frozen = feelingOf({ feel: "frozen, breath caught" });
  assert.equal(feelsFear(frozen), true);
  for (const f of ["terrified, holding it down", "spooked, covering with humor", "afraid and hiding it"]) assert.equal(feelsFear(feelingOf({ feel: f })), true, f);
  for (const f of ["annoyed, too tired to argue", "playful, masking his own unease", "relieved"]) assert.equal(feelsFear(feelingOf({ feel: f })), false, f);
  assert.equal(heldClip("MEI", frozen, { noSmileSaid: true }), "MEI's face is UNDERPLAYED (frozen, breath caught): the eyes a little wider — never a gaping mouth, a gasp or a scream face.");
  assert.ok(heldClip("MEI", frozen).includes("no grin, never a gaping mouth"));
  assert.ok(heldFace("MEI", frozen).includes(FEAR_HELD) && FEAR_HELD.includes("the mouth stays nearly closed — never an open-mouthed gasp, a scream face or bulging eyes"));
  // a feeling that is not fear: as it was
  assert.equal(heldClip("VALENTINA", feelingOf({ feel: "annoyed, too tired to argue" })), "VALENTINA's face is UNDERPLAYED (annoyed, too tired to argue): in the eyes and the set of the mouth — no grin, never blank.");
  assert.ok(!heldFace("VALENTINA", feelingOf({ feel: "annoyed" })).includes(FEAR_HELD));
  assert.ok(!QUOTES.test(heldClip("MEI", frozen)) && !QUOTES.test(FEAR_HELD));
});

/* ───────── K · down the stairs, upright ───────── */

test("K: whoever is on the stairs is upright, a hand on the rail — unless the story has them crouch", () => {
  assert.equal(stairsNote(STAIR, house.visuals[4]), STAIRS_UPRIGHT);
  assert.ok(STAIRS_UPRIGHT.includes("UPRIGHT, a hand on the rail, stepping carefully — never hunched or crouched forward"));
  assert.equal(stairsNote(HALL, house.visuals[0]), "");
  assert.equal(stairsNote("the cellar stairs", "Mei crouches on the bottom step, peering into the dark."), "", "the story said so");
  // (the overfit audit, 2026-12-06 — §3.7, the owner: "millions of films … all realms": somebody who sits, runs, rushes, falls,
  //  tumbles, slides or jumps on the stairs is told no careful step — a thing that "runs" or "falls" there is no person)
  for (const v of ["Mei and Omar sit on the stairs, sharing a sandwich.", "Omar races down the stairwell two steps at a time.", "Mei rushes up the staircase.", "Omar trips and tumbles down the last three stairs.", "Mei slides down the banister.", "Omar jumps the last four steps.", "They are sitting on the stairs, talking."]) assert.equal(stairsNote(STAIR, v), "", v);
  for (const v of ["Moonlight falls across the stairs as Omar steps down.", "The staircase runs up into the dark; Mei climbs it slowly."]) assert.equal(stairsNote(STAIR, v), STAIRS_UPRIGHT, v);
  // (…and only when a PERSON does it — the review of §3.7, the owner, 2026-12-06: 'millions of films … all realms': a racing
  //  heart, a chill, a torch beam, a silent house or a startle is no person running, falling, sitting or jumping down the stairs)
  for (const v of ["MEI and OMAR creep down the basement stairs, hearts racing.", "OMAR goes down the cellar stairs first, a chill running down his back.", "MEI climbs the attic stairs as her torch beam falls across the dusty steps.", "The old house sits silent as MEI and OMAR go down the stairs.", "MEI jumps as the door slams at the top of the stairs.", "OMAR jumps at the sound and starts down the stairs."]) assert.equal(stairsNote(STAIR, v), STAIRS_UPRIGHT, v);
  for (const v of ["MEI and OMAR run down the stairs.", "OMAR, terrified, runs down the stairs.", "Racing down the stairs, MEI looks back.", "The two quickly race up the stairs.", "MEI turns and runs up the stairs.", "OMAR flees down the stairwell.", "MEI chases the thief down the stairs."]) assert.equal(stairsNote(STAIR, v), "", v);
  // the engine: the place's picture and the clip (the fullest look-note; the tighter one too in a shot nobody speaks in)
  // (RAISED ON PURPOSE — the owner, 2026-12-06: 'millions of films … all realms' — overfit audit §3.7, its review; it was
  //  `drawn || castHasCreature ? "" : stairsNote(whereAt[i], masterWords)` in every genre — the place picture every clip there
  //  starts from still told an action chase down a stairwell to step carefully, a hand on the rail. A horror film's only now.)
  assert.ok(eng.includes("drawn || castHasCreature || !horror ? \"\" : stairsNote(whereAt[i], masterWords)"));
  // (RAISED ON PURPOSE — the owner, 2026-12-06: 'millions of films … all realms' — overfit audit §3.7; it was
  //  `const stairsHere = beatsOn && …` in every genre — an action chase down a stairwell was told to step carefully, a hand on
  //  the rail. The clip's note is a horror film's only now.)
  assert.ok(eng.includes("const stairsHere = horror && beatsOn && !drawn && !cartoon && !lastReveal && !revealed && beat !== \"insert\" && beat !== \"react\" ? stairsNote(whereAt[i], eventAt(i)) : \"\";"));
});
