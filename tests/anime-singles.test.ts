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
  assert.equal(st.soloShot({ ...base, event: "she holds the sword out to Omar" }), false, "it names the other one");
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

test("the engine: a single is drawn first, cut straight, told what a single is told — and the place is always cut from a frame that has both", () => {
  const eng = read("app", "lib", "film-dialogue.server.ts");
  const at = eng.indexOf("if (!seedAbs && drawn && isTwoHander && master?.url && !silent && !turnB && !!speaker && !revealed && !sighted");
  assert.ok(at > 0 && at < eng.indexOf("if (tr === \"location\") {\n        seedAbs = abs(master.url); sinceAnchor = 0;"));
  assert.ok(eng.includes("seedAbs = abs(pic); single = true; soloRun++; sinceAnchor = 0; softSeams.add(i); hardSeams.add(i);"));
  assert.ok(eng.includes("sceneUrl: abs(twoFrame || prevFrameUrl || shownAt(i) || master.url)!, designUrls: [faceFor(speaker)], aspect,"));
  assert.ok(eng.includes("if (single) prevFrameUrl = twoFrame || master?.url || prevFrameUrl; else twoFrame = prevFrameUrl;"));
  assert.ok(eng.includes("if (single) chainStaging = null;"));
  assert.ok(eng.includes("playRules = { ...rules, look: SOLO_LOOK, lookTight: SOLO_LOOK_TIGHT, lookShort: SOLO_LOOK_TIGHT };"));
  // a drawn two-shot from a new camera is asked whole, of the good model; a photographed film's is as it was
  assert.ok(eng.includes("const reangled = await removeLetterbox(drawn ? await renderDrawnShot({\n          prompt: drawnTwoShotPicture({"));
  const img = read("app", "lib", "image-generation.server.ts");
  const fn = img.slice(img.indexOf("export async function renderDrawnShot("), img.indexOf("// SIDE-BY-SIDE TWO-SHOT"));
  assert.ok(fn.includes("for (const m of [STORY_MODEL, STORY_LAST_MODEL])") && !fn.includes(".slice(0, 440)"));
});
