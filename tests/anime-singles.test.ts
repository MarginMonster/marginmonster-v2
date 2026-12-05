// AN ANIME IS CUT IN SINGLES (2026-11-29 — the owner, of the second acted anime: "that anime is fucked … properly fix it").
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import * as st from "../app/lib/acted-staging.ts";
import { KLING_PROMPT_MAX, clipRules, fitClipPrompt } from "../app/lib/clip-prompt.ts";

const read = (...p: string[]) => fs.readFileSync(path.join(process.cwd(), ...p), "utf8").replace(/\r\n/g, "\n");

test("which shots are singles: a line of its speaker's own — never a place's first shot, the last, or what passes between the two", () => {
  const base = { index: 1, last: 4, firstOfPlace: false, event: "she turns the wooden sword over in her hands", other: "OMAR", solosBefore: 0 };
  assert.equal(st.soloShot(base), true);
  assert.equal(st.soloShot({ ...base, firstOfPlace: true }), false);
  assert.equal(st.soloShot({ ...base, index: 4 }), false, "the film ends on both of them");
  assert.equal(st.soloShot({ ...base, solosBefore: 2 }), false, "the film comes back to the two");
  assert.equal(st.soloShot({ ...base, event: "she holds the sword out to Omar" }), false, "it passes to the other one");
  assert.equal(st.soloShot({ ...base, event: "Mei runs her thumb along the sword's edge while Omar folds the cloth" }), true, "naming the other is not passing something to them");
  assert.equal(st.soloShot({ ...base, event: "she hands it over, hilt first" }), false);
  assert.equal(st.soloShot({ ...base, event: "they lift the crate together" }), false);
  assert.equal(st.soloShot({ ...base, event: "" }), true);
});

test("the single's picture: one character, face to us, cut from the place's own picture — and nobody else", () => {
  const p = st.drawnSoloPicture({ name: "MEI", angle: st.SOLO_ANGLES[0], side: "left", design: true, comp: "vertical composition" });
  assert.ok(p.startsWith(`${st.DRAWN_FRAME}: a close-up of MEI alone, from the chest up — a SINGLE`));
  assert.ok(/MEI is the one on its left side/.test(p) && /looking off toward the right edge of the frame/.test(p));
  assert.ok(/Reference image 2 is MEI's own character design/.test(p));
  assert.ok(/turned three-quarters toward us, the whole face clearly seen/.test(p));
  assert.ok(/NOBODY ELSE is in the frame/.test(p) && /still in the same hand/.test(p));
  assert.ok(p.includes(st.DRAWN_FLAT) && p.includes(st.DRAWN_FILM) && p.includes(st.DRAWN_NO_WRITING));
  // (a speaker whose side was never read looks past the camera; one with no design is cut from the scene alone)
  const q = st.drawnSoloPicture({ name: "OMAR", angle: st.SOLO_ANGLES[2], side: "", design: false, comp: "vertical composition" });
  assert.ok(/looking a little past the camera/.test(q) && !/Reference image 2/.test(q));
  for (const a of st.SOLO_ANGLES) assert.ok(a.includes("{N}") && !/over-the-shoulder|from behind|profile/.test(a));
});

test("the same two from a new camera: the whole ask — nobody re-posed, nobody cut by the edge, both faces seen", () => {
  const p = st.drawnTwoShotPicture({ where: "a rooftop at dusk", angle: "a wider shot of the same two from farther back", left: "MEI", right: "OMAR", comp: "vertical composition" });
  assert.ok(/MEI is on the LEFT and OMAR on the RIGHT/.test(p));
  assert.ok(/ONLY the camera changes/.test(p) && /Nobody has knelt, crouched, sat down, stood up, stepped away or changed sides/.test(p));
  assert.ok(/nobody is cut by the edge/.test(p) && /never two flat side profiles/.test(p));
  assert.ok(!/poses change/.test(p), "the everyday editor was told the characters' poses change — and drew a standing man kneeling");
  assert.ok(p.length > 440, "the ask is longer than the 440 characters the everyday editor read");
});

test("a single's clip: one person, one voice — and it still fits what the engine reads", () => {
  const talk = st.soloTalk({ speaker: "MEI", line: "I kept it because you never came back for it.", deliver: "Deliver it quietly." });
  assert.ok(talk.startsWith("ONLY ONE person is in this shot — MEI"));
  assert.ok(talk.includes('"I kept it because you never came back for it."') && !/two-shot|BOTH people|on the LEFT|on the RIGHT/.test(talk));
  assert.ok(/ONE character only: nobody else ever comes into the frame/.test(st.SOLO_LOOK));
  const rules = clipRules({ cartoon: true, sing: false, drawn: "soft cel anime" });
  const { prompt } = fitClipPrompt({ voice: st.soloTalk({ speaker: "MEI", line: "x ".repeat(120).trim(), deliver: "Deliver it quietly." }), voiceDesc: "", ...rules, look: st.SOLO_LOOK, lookTight: st.SOLO_LOOK_TIGHT, lookShort: st.SOLO_LOOK_TIGHT });
  assert.ok(prompt.length <= KLING_PROMPT_MAX);
});

test("a drawn two-shot's prompt FITS with its acting and its style in it (the live log: both were the first words given up)", () => {
  const rules = clipRules({ cartoon: true, sing: false, drawn: "soft cel anime" });
  const staged = st.stagedRules(rules, { staging: "levels", event: "Omar runs his thumb along the worn wooden sword's edge while Mei folds the loosened cloth into a square.", others: [{ name: "MEI", side: "right" }] });
  const deliver = "Deliver it with the REAL emotion the words carry — an angry line sounds angry, a threat sounds menacing, hurt shows as hurt — with natural intonation and emphasis, NEVER flat or monotone. Nobody does the opposite of what is being said: whoever says they will stay stays, whoever is seated stays seated unless the scene has them rise. Both stay in the picture until the line is finished: nobody leaves the frame while it is being said.";
  const voice = st.drawnTalk({ speaker: "OMAR", side: "left", other: "MEI", otherSide: "right", line: "You still keep things in order, folding corners even when nobody's watching you do it.", deliver });
  assert.ok(/BOTH are in the shot and ONLY OMAR, on the LEFT of the frame, speaks/.test(voice) && /MEI, on the RIGHT, stays SILENT/.test(voice) && /only OMAR's mouth moves/.test(voice));
  const f = fitClipPrompt({ voice, voiceDesc: " OMAR's voice is warm and steady (a trustworthy male voice); keep this exact voice in every shot.", ...staged });
  assert.ok(f.prompt.length <= KLING_PROMPT_MAX);
  assert.ok(["", "the look-note's extra wording"].includes(f.gaveUp), `at most the look-note's extra wording is given up: ${f.gaveUp}`);
  assert.ok(f.prompt.includes("anime mouth shapes") && f.prompt.includes("this happens once"));
  const eng = read("app", "lib", "film-dialogue.server.ts");
  // (…and so does a photographed film's staged shot: its log said the same words)
  // (round 13 — ACTED_SIGHT_GAZE: in a spoken sighting the listener's eyes are on the one they see — drawnTalk `listen`)
  assert.ok(eng.includes("      : speaker && isTwoHander && (drawn || (!!sSide && !!chainStaging))\n      ? drawnTalk({ speaker, side: sSide, other: otherName, otherSide: oSide, line, deliver, ...(sightGaze ? { listen: `eyes on ${sightGaze.them}` } : {}) })"));
  const real = clipRules({ cartoon: false, sing: false });
  const realStaged = st.stagedRules(real, { staging: "depth", event: "Tunde presses the shirt flat against the folding counter, smoothing a crease that will not come out.", others: [{ name: "VALENTINA", side: "right" }] });
  const rv = st.drawnTalk({ speaker: "TUNDE", side: "left", other: "VALENTINA", otherSide: "right", line: "So if I keep it, tomorrow is already decided and I can't bend it anymore?", deliver });
  const rf = fitClipPrompt({ voice: rv, voiceDesc: " TUNDE's voice is warm and steady (a trustworthy male voice); keep this exact voice in every shot.", ...realStaged, steady: `${realStaged.steady} ${st.deedEndLine("Tunde presses the shirt flat against the folding counter, smoothing a crease that will not come out.")}` });
  assert.ok(rf.prompt.length <= KLING_PROMPT_MAX && rf.prompt.includes("this happens once") && rf.prompt.includes("By the end of the shot this is DONE"), `a photographed staged shot keeps what happens in it: gave up "${rf.gaveUp}"`);
  assert.ok(rf.prompt.includes("VALENTINA, on the RIGHT, stays SILENT"));
});

test("the engine: a single is drawn first, cut straight, told what a single is told — and the place is always cut from a frame that has both", () => {
  const eng = read("app", "lib", "film-dialogue.server.ts");
  const at = eng.indexOf("if (!seedAbs && (drawn || photoCuts) && isTwoHander && master?.url && !silent && !turnB && !!speaker && !revealed && !sighted");
  assert.ok(at > 0 && at < eng.indexOf("if (tr === \"location\") {\n        seedAbs = abs(master.url); sinceAnchor = 0;"));
  assert.ok(eng.includes("seedAbs = abs(pic); single = true; soloRun++; sinceAnchor = 0; softSeams.add(i); hardSeams.add(i);"));
  assert.ok(eng.includes("sceneUrl: abs(twoFrame || prevFrameUrl || shownAt(i) || master.url)!, designUrls: [soloFace], aspect,"));
  assert.ok(eng.includes("if (single || overShoulder) prevFrameUrl = twoFrame || master?.url || prevFrameUrl; else twoFrame = prevFrameUrl;"));
  assert.ok(eng.includes("if (single) chainStaging = null;"));
  assert.ok(eng.includes("playRules = { ...rules, look: SOLO_LOOK, lookTight: SOLO_LOOK_TIGHT, lookShort: SOLO_LOOK_TIGHT };"));
  // a drawn two-shot from a new camera is asked whole, of the good model; a photographed film's is as it was
  assert.ok(eng.includes("}) : drawn ? await renderDrawnShot({\n          prompt: drawnTwoShotPicture({"));
  const img = read("app", "lib", "image-generation.server.ts");
  const fn = img.slice(img.indexOf("export async function renderDrawnShot("), img.indexOf("// SIDE-BY-SIDE TWO-SHOT"));
  assert.ok(fn.includes("for (const m of [STORY_MODEL, STORY_LAST_MODEL])") && !fn.includes(".slice(0, 440)"));
});
