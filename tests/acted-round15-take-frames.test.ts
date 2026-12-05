/* ROUND 15 · S2 — THE TAKE LOOK READS FRAMES, NOT SHEETS (ACTED_TAKE_FRAMES). The twelfth film, "The Pillow's Secret" (2026-12-05;
 * tests/fixtures/twelfth-script.json is its script).
 *
 * Its reviewers found grins round 14's take look had read NO: shot 4's RETAKE (a toothy grin of about a second at 0.3–1.15 s of the
 * cut clip), shot 7 (a soft pursed smile at 1.2–2.2 s, a closing smirk) — and shot 10, VALENTINA alone at the empty bed, grinned
 * into the lens and was never looked at: it is the SOLO STRETCH, whose spoken shot hands its own frame on as a shot of the two
 * does, so the look never saw it as a single. Replayed on the cut clips (scratchpad r15/calib/TAKE-LOOK.md): the engine's sheets —
 * six small face tiles to a picture — read every one NO; the same reader on ONE frame, whole, 1280 px wide, with the calibrated
 * still ask (SMILE-ASK.md, 31 of 31 stills) read shot 4's grin and shot 7's smile YES and ten serious talking frames NO.
 *   · the take: each time takeLookTimes gives (unchanged) is cut as one whole frame and read on its own (lookAt — Haiku, four
 *     tokens), in order, stopping at the first YES (its time said); the frames together read as the sheets were (takeLookRead);
 *   · the seed still (stillLooked): the whole still at 1280 px, lookAt, the same ask — the pinned read left word for word;
 *   · the solo stretch's spoken shots: looked at as a single, taken once more through the single's own retake.
 * ACTED_TAKE_FRAMES=off: the sheets, the tile and the read of round 14 — every word, read and step as before.
 * Pure pieces by their values; the engine by its source text. Nothing is read, drawn or filmed here. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  TAKE_FRAME_ASK, TAKE_FRAME_CUT, TAKE_FRAMES_DRY, TAKE_LOOK_ASK, TAKE_LOOK_TILE, TAKE_LOOK_TILE_OVER, parseTakeLook, takeFramesOn, takeFramesSaid, takeFramesStretch,
  takeLookFor, takeLookRead, takeLookTile, takeLookTimes,
} from "../app/lib/acted-picture.ts";
import { takeFramesAlone } from "../app/lib/acted-picture.ts";
import { feelingOf, horrorLight, saidLoud } from "../app/lib/acted-grammar.ts";
import { FILM_SOLO_LOOK, FILM_SOLO_LOOK_TIGHT, arrivalOut, deliverLine, faceBeside, faceEyes, firmAfraid, firmDeliver, fitSpoken, heldClip, soloCall, soloInward, soundRule, withoutAbsent } from "../app/lib/acted-grammar.ts";
import { smilesIn } from "../app/lib/acted-staging.ts";
import { clipEvent, faceNote, soloTalk } from "../app/lib/acted-staging.ts";
import { KLING_PROMPT_MAX, clipRules } from "../app/lib/clip-prompt.ts";

type Scene = { visual: string; caption?: string; where?: string; beat?: string; solo?: string; tone?: string; feel?: string };
const here = path.dirname(fileURLToPath(import.meta.url));
const TWELFTH = JSON.parse(fs.readFileSync(path.join(here, "fixtures", "twelfth-script.json"), "utf8")) as Scene[];
const ENG = fs.readFileSync(path.join(here, "..", "app", "lib", "film-dialogue.server.ts"), "utf8").replace(/\r\n/g, "\n");
const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
/** the shots' loop, from its first line */
const LOOP = ENG.slice(ENG.indexOf("for (let i = clips.length; i < treatment.scenes.length; i++) {"));
/** the take look's own block: from its gate to the shot's checkpoint (as tests/acted-round14-take-look.test.ts cuts it) */
const lookBlock = (): string => {
  const at = ENG.indexOf("    const lookAs = single ? lookGate(\"single\") : overShoulder ? lookGate(\"over\") : \"\";\n    if (lookAs) {\n");
  return at < 0 ? "" : ENG.slice(at, ENG.indexOf("    await ckpt({ ckClips: clips, ckLastStill: prevFrameUrl, ckShots: shotsKept() });", at));
};

/* ═════ THE READ ═════ */

test("the switch: ACTED_TAKE_FRAMES on unless off", () => {
  assert.equal(takeFramesOn({}), true);
  assert.equal(takeFramesOn({ ACTED_TAKE_FRAMES: "on" }), true);
  assert.equal(takeFramesOn({ ACTED_TAKE_FRAMES: "anything else" }), true);
  assert.equal(takeFramesOn({ ACTED_TAKE_FRAMES: "off" }), false);
  assert.equal(takeFramesOn({ ACTED_TAKE_FRAMES: " OFF " }), false);
});

test("the ask: SMILE-ASK.md's 'wording to SHIP', word for word — the one that caught the closed-mouth smirk — and its one-word answer", () => {
  assert.equal(TAKE_FRAME_ASK, "This is ONE frame of a horror film. Look closely at every person's face, one at a time. Is anyone SMILING in any way — a grin, a laugh, a smirk or a half-smile, even with the lips closed: the corners of the mouth turned up, the cheeks lifted? A mouth open in fear, or open to speak, is NOT a smile; a level, tense or frightened mouth is NOT a smile. Answer with ONE word: YES or NO.");
  // one frame, never "frames in order": the sheet's ask is round 14's and stays as it was
  assert.notEqual(TAKE_FRAME_ASK, TAKE_LOOK_ASK);
  assert.ok(!/frames|left to right|top row/.test(TAKE_FRAME_ASK));
  // nobody is named (a reader cannot know a name), no quotation mark, one word back — read by round 14's own parser
  assert.ok(!/JAMAL|VALENTINA|"/.test(TAKE_FRAME_ASK) && TAKE_FRAME_ASK.endsWith("Answer with ONE word: YES or NO."));
  assert.deepEqual(["YES", "Yes.", "NO", "No.", "", "I cannot tell", "**YES**"].map(parseTakeLook), [true, true, false, false, null, null, true]);
});

test("the picture: the WHOLE frame, 1280 px wide — never the face tile the sheets were cut to", () => {
  assert.equal(TAKE_FRAME_CUT, "scale=1280:-2");
  assert.ok(!/crop/.test(TAKE_FRAME_CUT));
  assert.notEqual(TAKE_FRAME_CUT, TAKE_LOOK_TILE);
  assert.notEqual(TAKE_FRAME_CUT, TAKE_LOOK_TILE_OVER);
  assert.equal(TAKE_FRAMES_DRY, 2);
});

test("the frames looked at are round 14's times, unchanged: a 7 s take has 17 (TAKE-LOOK.md: '≈ 17 reads ≈ 3–4 cents')", () => {
  const seven = takeLookTimes(7);
  assert.equal(seven.length, 17);
  assert.deepEqual(seven.slice(0, 4), [0.15, 0.55, 0.95, 1.35]);
  assert.equal(seven.at(-1), 6.55);
  // a held take of 5.8 s: 14; the cap: 18 (the third sheet's last frame, 6.95 s)
  assert.equal(takeLookTimes(5.8).length, 14);
  assert.equal(takeLookTimes(60).length, 18);
});

test("what a take's frames said: the FIRST YES and its time — reading stopped there; NO only when every frame read a clear NO", () => {
  const T = takeLookTimes(6);
  assert.equal(T.length, 15);
  // shot 4's retake, as the calibration read it: a grin at the third frame (0.95 s)
  const s4 = [false, false, true];
  assert.equal(takeFramesSaid(T, s4), "YES at 0.95 s - reading stopped (3 of 15 frames read)");
  assert.equal(takeLookRead(s4), true);
  // a serious take, read to its end
  const calm = T.map(() => false);
  assert.equal(takeFramesSaid(T, calm), "NO in all 15 frames");
  assert.equal(takeLookRead(calm), false);
  // an unclear answer is no verdict for that frame — and the take's read is no read, as a sheet's was (takeLookRead)
  const unclear = T.map((_, k) => (k === 4 ? null : false));
  assert.equal(takeFramesSaid(T, unclear), "no read - 1 of 15 frames read gave no clear answer");
  assert.equal(takeLookRead(unclear), null);
  // …but a YES after an unclear frame is a YES
  assert.equal(takeLookRead([false, null, true]), true);
  assert.equal(takeFramesSaid(T, [false, null, true]), "YES at 0.95 s - reading stopped (3 of 15 frames read)");
  // a reader that does not answer: TAKE_FRAMES_DRY frames, then no more asked — no read
  const dry = [null, null];
  assert.equal(takeFramesSaid(T, dry), "no read - 2 of 2 frames read gave no clear answer (13 not asked: the reader did not answer)");
  assert.equal(takeLookRead(dry), null);
  // a take too short to have a frame: no read, as before
  assert.deepEqual(takeLookTimes(0.1), []);
  assert.equal(takeFramesSaid([], []), "no read - the take is too short to have a frame");
  assert.equal(takeLookRead([]), null);
  // the record's words stay short (shotLookOf keeps 200 characters): both takes of a shot fit
  assert.ok(`take: ${takeFramesSaid(takeLookTimes(7), s4)} · second take: ${takeFramesSaid(takeLookTimes(7), takeLookTimes(7).map(() => false))}`.length < 200);
});

/* ═════ THE SOLO STRETCH ═════ */

test("the solo stretch's spoken shot is looked at as a single: shot 10 — and nothing else is", () => {
  const ON = { on: true, stretch: true, spoken: true, single: false, over: false };
  assert.equal(takeFramesStretch(ON), true);
  assert.equal(takeFramesStretch({ ...ON, on: false }), false, "off: never");
  assert.equal(takeFramesStretch({ ...ON, stretch: false }), false, "a shot of the two, or a one-person place that is no stretch");
  assert.equal(takeFramesStretch({ ...ON, spoken: false }), false, "a wordless shot of the one alone — shot 11's insert");
  assert.equal(takeFramesStretch({ ...ON, single: true }), false, "a cut-in single is looked at as itself");
  assert.equal(takeFramesStretch({ ...ON, over: true }), false);
  // shot 10 of the twelfth film: the one shot of its stretch with a line
  const solo = TWELFTH.map((s, i) => ({ i, s })).filter(({ s }) => !!s.solo);
  assert.deepEqual(solo.map(({ i }) => i + 1), [10, 11]);
  assert.deepEqual(solo.map(({ s }) => takeFramesStretch({ on: true, stretch: true, spoken: !!s.caption, single: false, over: false })), [true, false]);
  // …and it meets the SINGLE's gate (round 14's takeLookFor, as the engine hands it): a horror line, held — "retake"
  const s10 = TWELFTH[9];
  const line = String(s10.caption).replace(/^VALENTINA:\s*/, "");
  assert.equal(line, "The bed's empty, the sheets are cold, like nobody's even been lying here all night.");
  const feel = feelingOf({ feel: s10.feel, tone: s10.tone });
  const gate = (mode: "on" | "look" | "off") => takeLookFor({
    mode, horror: true, spoken: true, photographed: true, oneSpeaker: true, single: true, over: false, creature: false, sighted: false,
    smiles: smilesIn(s10.visual, "VALENTINA"), loud: saidLoud(s10.tone, line), light: feel.smile || horrorLight(feel, s10.tone),
  });
  assert.deepEqual([gate("on"), gate("look"), gate("off")], ["retake", "look", ""]);
});

/* ═════ THE ENGINE ═════ */

test("the engine · the pieces: one import, and a one-frame helper beside the sheet helper", () => {
  assert.ok(ENG.includes("import { TAKE_FRAME_ASK, TAKE_FRAME_CUT, TAKE_FRAMES_DRY, takeFramesOn, takeFramesSaid, takeFramesStretch, takeLookTimes } from \"./acted-picture\";\n"));
  const sheet = ENG.indexOf("  const takeSheet = async (clipPath: string, times: number[], over: boolean): Promise<string> => {");
  const frame = ENG.indexOf("  const takeFrame = async (clipPath: string, t: number): Promise<string> => {", sheet);
  const read = ENG.indexOf("  const readWith = async (picAbs: string | undefined, ask: string, maxTokens: number): Promise<string> => {", frame);
  assert.ok(sheet > 0 && frame > sheet && read > frame, "after the sheet helper, before readWith");
  const fn = ENG.slice(frame, read);
  // the take sought to the time, ONE frame, whole and 1280 px wide; kept with the renders; "" when it cannot be made
  assert.ok(fn.includes("const r = await runFfmpeg([\"-y\", \"-ss\", t.toFixed(2), \"-i\", clipPath, \"-vf\", TAKE_FRAME_CUT, \"-frames:v\", \"1\", \"-q:v\", \"3\", out]);"));
  assert.ok(fn.includes("if (!clipPath || !fs.existsSync(clipPath) || !(t >= 0)) return \"\";") && fn.includes("try { await mirrorRender(name, fs.readFileSync(out)); } catch { /* non-fatal */ }") && fn.includes("} catch { return \"\"; }"));
  assert.equal(count(ENG, "const takeFrame = async ("), 1, "defined once");
  assert.equal(count(ENG, "takeFrame("), 1, "called once — by the frames' read");
  // the switch read in four places, each a guard: the still's cut, the still's read, the stretch, the take's frames
  // (RAISED ON PURPOSE, round 15 · S2's repair — the review of S2: 4 → 6, the two that keep what the one alone was told, inward
  //  or a call, for a stretch shot taken again — stretchAlone; tested below)
  assert.equal(count(ENG, "takeFramesOn()"), 6);
  // …and its own import line beside the first (the first, pinned above, left word for word)
  assert.ok(ENG.includes("import { TAKE_FRAME_ASK, TAKE_FRAME_CUT, TAKE_FRAMES_DRY, takeFramesOn, takeFramesSaid, takeFramesStretch, takeLookTimes } from \"./acted-picture\";\n// (ROUND 15 · S2 — THE REPAIR, the review of S2: a solo stretch shot taken again keeps what its one alone was told — takeFramesAlone)\nimport { takeFramesAlone } from \"./acted-picture\";\n"));
});

test("the engine · the seed still: the pinned read is left word for word, and with the switch on it reaches the whole still and lookAt", async () => {
  const stillLooked = LOOP.indexOf("    const stillLooked = async (pic: string, gate: \"retake\" | \"look\", over: boolean, again: () => Promise<string | null>): Promise<string> => {");
  const defs = LOOP.indexOf("    const stillCut = (o?: boolean): string => (takeFramesOn() ? TAKE_FRAME_CUT : takeLookTile(o));\n    const stillRead = (picAbs: string | undefined, ask: string, maxTokens: number): Promise<string> => (takeFramesOn() ? lookAt(picAbs, TAKE_FRAME_ASK) : readWith(picAbs, ask, maxTokens));\n");
  const smirk = LOOP.indexOf("    let stillSmiled = false;\n");
  assert.ok(smirk > 0 && defs > smirk && stillLooked > defs, "beside the still look, before it");
  const fn = LOOP.slice(stillLooked, LOOP.indexOf("    if (!seedAbs && (drawn || photoCuts) && isTwoHander && master?.url && !silent && !turnB && !!speaker && !revealed && !sighted"));
  // the two names the pinned read calls, handed to it right before it — nothing else between
  assert.ok(fn.includes("      const takeLookTile = stillCut;\n      const readWith = stillRead;\n      const smiles = async (p: string): Promise<boolean | null> => { const tile = await ffPicture([p], takeLookTile(over), false, \"look\"); return tile ? parseTakeLook(await readWith(abs(tile), TAKE_LOOK_ASK, 8)) : null; };\n"));
  assert.equal(count(fn, "takeLookTile("), 1, "only the pinned read uses them");
  assert.equal(count(fn, "readWith("), 1);
  // the round-14 pins, as they were: the read, the redraw, the record
  assert.equal(count(ENG, "TAKE_LOOK_ASK, 8"), 2);
  assert.equal(count(ENG, "await stillLooked("), 2);
  assert.equal(count(ENG, "lookNote(i, \"still\","), 1);
  // what the two DO, run on stand-ins (the engine's own two lines, cut out of its source): off — the round-14 tile and readWith
  // themselves, handed the very arguments; on — the whole still at 1280 px, and lookAt with the calibrated ask
  const src = LOOP.slice(defs, LOOP.indexOf("    /** THE SEED STILL, LOOKED AT", defs));
  const { stripTypeScriptTypes } = await import("node:module") as unknown as { stripTypeScriptTypes: (s: string) => string };
  const calls: string[] = [];
  const two = (on: boolean) => new Function("takeFramesOn", "TAKE_FRAME_CUT", "TAKE_FRAME_ASK", "takeLookTile", "lookAt", "readWith", `${stripTypeScriptTypes(src)}\nreturn { stillCut, stillRead };`)(
    () => on, TAKE_FRAME_CUT, TAKE_FRAME_ASK, takeLookTile,
    async (pic: string, q: string) => { calls.push(`lookAt ${pic} | ${q === TAKE_FRAME_ASK ? "TAKE_FRAME_ASK" : q}`); return "NO"; },
    async (pic: string, q: string, m: number) => { calls.push(`readWith ${pic} | ${q === TAKE_LOOK_ASK ? "TAKE_LOOK_ASK" : q} | ${m}`); return "NO"; },
  ) as { stillCut: (o?: boolean) => string; stillRead: (p: string, a: string, m: number) => Promise<string> };
  const off = two(false), on = two(true);
  assert.deepEqual([off.stillCut(), off.stillCut(false), off.stillCut(true)], [TAKE_LOOK_TILE, TAKE_LOOK_TILE, TAKE_LOOK_TILE_OVER]);
  assert.deepEqual([takeLookTile(), takeLookTile(true)], [TAKE_LOOK_TILE, TAKE_LOOK_TILE_OVER]);
  assert.deepEqual([on.stillCut(), on.stillCut(true)], ["scale=1280:-2", "scale=1280:-2"], "on: the whole still, a single's and an over-the-shoulder's alike");
  await off.stillRead("https://x.test/renders/look-1.jpg", TAKE_LOOK_ASK, 8);
  await on.stillRead("https://x.test/renders/look-2.jpg", TAKE_LOOK_ASK, 8);
  assert.deepEqual(calls, ["readWith https://x.test/renders/look-1.jpg | TAKE_LOOK_ASK | 8", "lookAt https://x.test/renders/look-2.jpg | TAKE_FRAME_ASK"]);
});

test("the engine · the take: the same times, each frame read on its own by lookAt, stopping at the first YES — logged and on the record", () => {
  const block = lookBlock();
  assert.ok(block.length > 1000);
  const frames = block.indexOf("      const framesGrin = async (clip: string, dur: number): Promise<boolean | null> => {\n");
  const grin = block.indexOf("      const grinIn = async (clip: string): Promise<boolean | null> => {\n", frames);
  assert.ok(frames > 0 && grin > frames, "inside the block, before grinIn");
  const fn = block.slice(frames, grin);
  assert.ok(fn.includes("        const times = takeLookTimes(dur);\n"));
  assert.ok(fn.includes("          const frame = await takeFrame(clip, t);\n          const answer = frame ? await lookAt(abs(frame), TAKE_FRAME_ASK) : \"\";\n          const read = answer ? parseTakeLook(answer) : null;\n          reads.push(read);\n          if (read === true) break;\n"));
  assert.ok(fn.includes("          dry = frame && !answer.trim() ? dry + 1 : 0;\n          if (dry >= TAKE_FRAMES_DRY) break;\n"));
  assert.ok(fn.includes("        return takeLookRead(reads);\n"), "the frames together, as the sheets were");
  // one line, and the shot's record under its own key — the verdict itself stays `grin`
  assert.ok(fn.includes("        const said = takeFramesSaid(times, reads);\n"));
  assert.ok(fn.includes("        lookNote(i, \"frames\", framesRead.join(\" · \"));\n"));
  assert.ok(fn.includes("        console.log(`[testmovie] shot ${i + 1}: the ${framesRead.length > 1 ? \"second \" : \"\"}take's frames, each read on its own, whole at 1280 px — ${said}`);\n"));
  assert.equal(count(ENG, "lookNote(i, \"frames\","), 1);
  assert.equal(count(ENG, "lookNote(i, \"grin\","), 1);
  // lookAt — Haiku, four tokens — never the sheets' readWith; one read a frame
  assert.equal(count(fn, "await lookAt("), 1);
  assert.equal(count(fn, "readWith("), 0);
  assert.ok(ENG.includes("try { const { anthropicVision } = await import(\"./anthropic.server\"); return String((await anthropicVision(question, [picAbs], { maxTokens: 4 })) || \"\"); } catch { return \"\"; }"), "lookAt as it is: the reads' default model (Haiku), four tokens");
  // grinIn: measured as before — container, then picture — and only then the frames, in place of the sheets; off: the sheets
  const len = block.indexOf("        try { dur = ffprobeDuration(clip); } catch { dur = 0; }\n", grin);
  const cap = block.indexOf("        try { dur = takeLookWithin(dur, streamSeconds(clip).video); } catch { /* the container's length, as before */ }\n", len);
  const on = block.indexOf("        if (takeFramesOn()) return framesGrin(clip, dur);\n", cap);
  const sheets = block.indexOf("        for (const times of takeLookSheets(dur)) {\n          const sheet = await takeSheet(clip, times, overHere);\n", on);
  assert.ok(len > 0 && cap > len && on > cap && sheets > on, "in order");
  // nothing between the measure and the frames but a comment
  const gap = block.slice(cap, on).split("\n").slice(1).filter(Boolean);
  assert.ok(gap.every((l) => l.trimStart().startsWith("//")), gap.join("\n"));
  // the round-14 pins, as they were
  assert.equal(count(block, "await readWith("), 1, "one read a sheet — with the switch off");
  assert.equal(count(ENG, "takeSheet("), 1);
  assert.equal(count(ENG, "takeLookWithin("), 1);
  assert.ok(!/TAKE_LOOK_MOST|slice\(0, 2\)/.test(block));
  // both takes of a retake are read the same way: grinIn is the one door, for the first and the second
  assert.ok(block.includes("      const firstGrin = await grinIn(clips[clips.length - 1]);\n") && block.includes("          secondGrin = await grinIn(outFirm);\n"));
  assert.equal(count(block, "const framesGrin = async ("), 1, "defined once");
  assert.equal(count(ENG, "framesGrin("), 1, "reached once — from grinIn");
});

test("the engine · the frames' read, RUN on stand-ins: in order, the first YES ends it; a frame not cut is no verdict; a silent reader is left after two", async () => {
  // the engine's own framesGrin, cut out of its source and run with stand-ins for the cut, the read and the record
  const block = lookBlock();
  const from = block.indexOf("      const framesRead: string[] = [];\n");
  const to = block.indexOf("        return takeLookRead(reads);\n      };\n", from) + "        return takeLookRead(reads);\n      };\n".length;
  assert.ok(from > 0 && to > from);
  const { stripTypeScriptTypes } = await import("node:module") as unknown as { stripTypeScriptTypes: (s: string) => string };
  const js = stripTypeScriptTypes(block.slice(from, to));
  const run = async (answers: Record<string, string>, o: { uncut?: number[]; dur?: number } = {}) => {
    const cut: number[] = [], asked: string[] = [], notes: Array<[number, string, string]> = [], logs: string[] = [];
    const takeFrame = async (_clip: string, t: number): Promise<string> => { cut.push(t); return (o.uncut || []).includes(t) ? "" : `/renders/f-${t.toFixed(2)}.jpg`; };
    const lookAt = async (pic: string, q: string): Promise<string> => { assert.equal(q, TAKE_FRAME_ASK); asked.push(pic); const t = /f-([\d.]+)\.jpg/.exec(pic)![1]; return answers[t] ?? "NO"; };
    const make = new Function("takeFrame", "lookAt", "abs", "parseTakeLook", "takeLookTimes", "takeFramesSaid", "takeLookRead", "lookNote", "TAKE_FRAME_ASK", "TAKE_FRAMES_DRY", "i", "console", `${js}\nreturn { framesGrin, framesRead };`);
    const made = make(takeFrame, lookAt, (u: string) => `https://example.test${u}`, parseTakeLook, takeLookTimes, takeFramesSaid, takeLookRead, (i: number, k: string, s: string) => notes.push([i, k, s]), TAKE_FRAME_ASK, TAKE_FRAMES_DRY, 3, { log: (s: string) => logs.push(s) });
    const first = await made.framesGrin("take.mp4", o.dur ?? 6);
    return { first, cut, asked, notes, logs, made };
  };
  // shot 4's retake: the grin at the third frame — read YES there, and no frame after it is cut or asked
  const s4Answers: Record<string, string> = { "0.95": "YES" };
  const s4 = await run(s4Answers);
  assert.equal(s4.first, true);
  assert.deepEqual(s4.cut, [0.15, 0.55, 0.95]);
  assert.deepEqual(s4.asked, ["https://example.test/renders/f-0.15.jpg", "https://example.test/renders/f-0.55.jpg", "https://example.test/renders/f-0.95.jpg"]);
  assert.deepEqual(s4.notes, [[3, "frames", "take: YES at 0.95 s - reading stopped (3 of 15 frames read)"]]);
  assert.deepEqual(s4.logs, ["[testmovie] shot 4: the take's frames, each read on its own, whole at 1280 px — YES at 0.95 s - reading stopped (3 of 15 frames read)"]);
  // the same record, a second take read after it — serious this time: both on the record, in one key
  delete s4Answers["0.95"];
  const second = await s4.made.framesGrin("take2.mp4", 6);
  assert.equal(second, false);
  assert.deepEqual(s4.notes.at(-1), [3, "frames", "take: YES at 0.95 s - reading stopped (3 of 15 frames read) · second take: NO in all 15 frames"]);
  assert.match(s4.logs.at(-1)!, /^\[testmovie\] shot 4: the second take's frames, each read on its own, whole at 1280 px — NO in all 15 frames$/);
  // a serious take: every frame cut and read, NO
  const calm = await run({});
  assert.equal(calm.first, false);
  assert.equal(calm.cut.length, 15);
  assert.equal(calm.asked.length, 15);
  // a frame that cannot be cut: no read of it (nothing asked), the rest read — no verdict for the take, as a lost sheet gave
  const lost = await run({}, { uncut: [1.35] });
  assert.equal(lost.first, null);
  assert.equal(lost.cut.length, 15);
  assert.equal(lost.asked.length, 14);
  assert.equal(lost.notes[0][2], "take: no read - 1 of 15 frames read gave no clear answer");
  // …but a YES after it is a YES
  assert.equal((await run({ "2.15": "Yes." }, { uncut: [1.35] })).first, true);
  // an unclear answer is no verdict for its frame, and the reading goes on
  const unclear = await run({ "0.55": "I can't tell" });
  assert.equal(unclear.first, null);
  assert.equal(unclear.asked.length, 15);
  // a reader that answers NOTHING two frames running is not asked again for this take: no read
  const down: Record<string, string> = {};
  for (const t of takeLookTimes(6)) down[t.toFixed(2)] = "";
  const silent = await run(down);
  assert.equal(silent.first, null);
  assert.equal(silent.asked.length, TAKE_FRAMES_DRY);
  assert.equal(silent.notes[0][2], "take: no read - 2 of 2 frames read gave no clear answer (13 not asked: the reader did not answer)");
  // …once only: an answer between two silences starts the count again
  const gappy = await run({ "0.15": "", "0.55": "NO", "0.95": "", "1.35": "NO" });
  assert.equal(gappy.asked.length, 15);
  // a take too short for a frame: nothing cut or asked, no read
  const short = await run({}, { dur: 0.1 });
  assert.equal(short.first, null);
  assert.deepEqual([short.cut, short.asked], [[], []]);
});

test("the engine · the solo stretch: looked at as a single, by the single's gate and retake — the kept take's frame handed on, `single` set back", () => {
  const place = LOOP.indexOf("      placeLast[locKeyAt(i)] = { url: prevFrameUrl, at: i };\n");
  const taken = LOOP.indexOf("    const stretchTaken = takeFramesStretch({ on: takeFramesOn(), stretch: !!runSolo, spoken: soloSpoken, single, over: overShoulder });\n    if (stretchTaken) single = true;\n", place);
  const gate = LOOP.indexOf("    const lookAs = single ? lookGate(\"single\") : overShoulder ? lookGate(\"over\") : \"\";\n    if (lookAs) {\n", taken);
  const back = LOOP.indexOf("    if (stretchTaken) single = false;\n", gate);
  const ckpt = LOOP.indexOf("    await ckpt({ ckClips: clips, ckLastStill: prevFrameUrl, ckShots: shotsKept() });", back);
  assert.ok(place > 0 && taken > place && gate > taken && back > gate && ckpt > back, "after the frame it hands on is settled, around the look, before the shot is written down");
  // nothing but comment between `single = true` and the round-14 gate
  const gap = LOOP.slice(taken, gate).split("\n").slice(2).filter(Boolean);
  assert.ok(gap.every((l) => l.trimStart().startsWith("//")), gap.join("\n"));
  // …and `single` set back straight after the look's block closes (the block ends on its pinned record line)
  const block = lookBlock();
  assert.ok(block.includes(" — LOOK at ${speaker}'s mouth in this shot` : \"\"}`);\n    }\n    // (ROUND 15 · S2 — …the stretch shot looked at as a single is a stretch shot again: it handed its own frame on, above)\n    if (stretchTaken) single = false;\n"));
  // `soloSpoken` is the stretch's spoken line, set back to false where the chain is advanced — the stretch shot hands its OWN frame on
  assert.ok(LOOP.indexOf("    const soloSpoken = !!soloName && !silent && !!speaker && !single;\n") < LOOP.indexOf("    if (soloSpoken) single = false;\n"));
  assert.ok(LOOP.indexOf("    if (soloSpoken) single = false;\n") < taken);
  // the round-14 gate is the single's, untouched: lookGate is called where it always was
  assert.equal(count(ENG, "lookGate(\""), 4);
  assert.equal(count(ENG, "takeLookMode()"), 1);
  // one line says it is the stretch, looked at as a single
  assert.ok(block.includes("      if (stretchTaken) console.log(`[testmovie] shot ${i + 1}: in the SOLO stretch — ${speaker}'s take is looked at for a grin as a single's is (${lookAs === \"retake\" ? \"taken ONCE more on a grin, through the single's own retake\" : \"read and recorded only\"}) — ACTED_TAKE_FRAMES`);\n"));
  // the retake kept: the stretch shot's `twoFrame` (its own last frame — an insert later in the stretch is cut from it) is the kept take's
  assert.ok(block.includes("            if (prevFrameUrl === firstFrame) prevFrameUrl = frameFirm;\n            lastClipFrame = frameFirm;\n            secondKept = true;\n"), "the pinned lines, as they were");
  assert.ok(block.includes("            secondKept = true;\n            // (ROUND 15 · S2"));
  assert.ok(block.includes("            if (stretchTaken && twoFrame === firstFrame) twoFrame = frameFirm;\n          }\n"));
  // the single's retake itself, untouched: one retake a shot, the same three takes in the loop
  assert.equal(count(ENG, "`testmovie-${i}-firm`"), 1);
  assert.equal(count(LOOP, "await dialogueClip("), 3);
  // the stretch's own placeLast guard is as it was: a stretch frame is never the place's latest still
  assert.ok(ENG.includes("if (carryOn && master?.url && prevFrameUrl && !soloName && !runSolo && !single && !overShoulder && !twoLost && !(sightHold && sighted)) {\n      placeLast[locKeyAt(i)] = { url: prevFrameUrl, at: i };\n"));
});

/* ═════ THE REPAIR (the review of S2): A STRETCH SHOT TAKEN AGAIN KEEPS WHAT ITS ONE ALONE WAS TOLD ═════
 * The single's retake builds its prompt again with the firm face in place of the first take's face words — and in the stretch
 * those words held more than a face: shot 10's retake would have lost "VALENTINA is alone, thinking aloud — … the head turned
 * toward something in the room, the eyes on it" and been told "the eyes fixed;" on nothing (in a one-person close shot, the lens);
 * a call said alone (the tenth film's shot 9) would have lost the doorway and "stays inside the room, in the frame" — and a take
 * that walks out of its frame reads a clear NO for a smile, and is kept. */

/** the tenth film's shot 9, as the board read it (tests/acted-round13-alone.test.ts → S9) — a call said alone */
const S9 = { line: "I need you in here right now, something is wrong with this room.", visual: "Valentina backs toward the doorway clutching the note, eyes fixed on the dark corner behind the empty bed.", tone: "urgent, frightened", feel: "afraid and hiding it" };
const NINE = "room nine, a dim hospital room";
const CALLERS = ["JAMAL", "THE OLD PATIENT IN BED NINE"];
const VOICE = " VALENTINA's voice, the SAME in every shot: a woman in her late twenties, soft, unhurried; American English with a light, natural Latin American accent, never stronger, never gone.";
const LINE10 = (): string => String(TWELFTH[9].caption).replace(/^VALENTINA:\s*/, "");
/** what faceNote tells the one alone in shot 10 — the words without the one away (absentOut) */
const inward10 = (): string => {
  const s = TWELFTH[9];
  return soloInward({ name: "VALENTINA", words: withoutAbsent(s.visual, "JAMAL"), line: LINE10(), callers: CALLERS, horror: true, smile: feelingOf({ feel: s.feel, tone: s.tone }).smile, smiles: smilesIn(s.visual, "VALENTINA"), tone: s.tone, env: {} });
};
const call9 = (o: { line?: string; tone?: string } = {}) => soloCall({ name: "VALENTINA", words: withoutAbsent(S9.visual, "JAMAL"), line: o.line ?? S9.line, callers: CALLERS, horror: true, smiles: smilesIn(S9.visual, "VALENTINA"), feel: feelingOf({ feel: S9.feel, tone: o.tone ?? S9.tone }), where: NINE, tone: o.tone ?? S9.tone, absent: "JAMAL", env: {} });

test("the repair · what a stretch shot taken again keeps: the inward sentence whole; a call's way out, its voice and its frame — never its held face", () => {
  // shot 10: the inward sentence, as its first take was told it — kept whole (no feel in brackets, no mask)
  const inward = inward10();
  assert.equal(inward, "VALENTINA is alone, thinking aloud — quiet but clear, every word heard — the head turned toward something in the room, the eyes on it. The brows stay drawn together, the lips close between the sentences — a blink, a swallow — and the corners of the mouth stay level.");
  assert.equal(takeFramesAlone({ inward }), inward);
  // the tenth film's shot 9: a call — from "VALENTINA calls it out" on, its voice said beside the way out; never "UNDERPLAYED (…)",
  // the held face the firm one replaces, nor the brows and the mouth, which the firm face says in its own words
  const call = call9()!;
  assert.ok(call.face.startsWith("VALENTINA's face is UNDERPLAYED (afraid and hiding it): the fear held in the eyes, the voice raised just enough to carry — never blank. VALENTINA calls it out toward the doorway"), call.face);
  const kept = takeFramesAlone({ call });
  assert.equal(kept, "VALENTINA calls it out toward the doorway, the voice raised just enough to carry — the head turned to it, the eyes going back to the dark corner behind the empty bed between the words. VALENTINA stays inside the room, in the frame, to the end of the shot.");
  assert.ok(!/UNDERPLAYED|\(|never blank|brows|smil|grin/.test(kept), kept);
  // a whispered call keeps its low voice — never told it is raised
  assert.equal(takeFramesAlone({ call: call9({ line: "Jamal, come here. Come look at this.", tone: "a frightened whisper" })! }), "VALENTINA calls it out toward the doorway, the voice low, every word heard — the head turned to it, the eyes going back to the dark corner behind the empty bed between the words. VALENTINA stays inside the room, in the frame, to the end of the shot.");
  // a call in a corridor: down it, and "right there"
  const hall = soloCall({ name: "VALENTINA", words: "Valentina stops halfway down the corridor.", line: "Jamal? Are you there?", callers: ["JAMAL"], horror: true, feel: feelingOf({ tone: "afraid" }), where: "a dim hospital ward hallway at night", tone: "afraid", absent: "JAMAL", env: {} })!;
  assert.equal(takeFramesAlone({ call: hall }), "VALENTINA calls it out down the hallway, the voice raised just enough to carry — the head turned to it. VALENTINA stays right there, in the frame, to the end of the shot.");
  // the pieces: the inward words first; nothing told → nothing kept; a call in another shape → all of it; no voice in it → as it is
  assert.equal(takeFramesAlone({ inward: "  A  b. ", call }), "A b.");
  assert.equal(takeFramesAlone({}), "");
  assert.equal(takeFramesAlone({ inward: "", call: null }), "");
  assert.equal(takeFramesAlone({ inward: 7, call: { face: 7 } }), "");
  assert.equal(takeFramesAlone({ call: { face: "VALENTINA keeps calling for him.", toward: "" } }), "VALENTINA keeps calling for him.");
  assert.equal(takeFramesAlone({ call: { face: "Fine. VALENTINA calls it out to one side — the head turned to it. VALENTINA stays right there, in the frame, to the end of the shot.", toward: "to one side" } }), "VALENTINA calls it out to one side — the head turned to it. VALENTINA stays right there, in the frame, to the end of the shot.");
  // ACTED_SOLO_CALL / ACTED_SOLO_INWARD off: nothing alone was told, so nothing is kept
  assert.equal(soloCall({ name: "VALENTINA", words: S9.visual, line: S9.line, callers: CALLERS, horror: true, feel: feelingOf({ tone: S9.tone }), where: NINE, tone: S9.tone, absent: "JAMAL", env: { ACTED_SOLO_CALL: "off" } }), null);
  assert.equal(takeFramesAlone({ call: null }), "");
});

test("the repair · the engine: what faceNote tells the one alone is kept behind the switch, and told again to the stretch's retake beside the pinned fit", () => {
  // kept per shot — declared where faceNote is, so every shot starts with nothing kept
  assert.ok(LOOP.includes("    let stretchAlone = \"\";\n    const faceNote: typeof faceNoteOf = (o) => {\n"));
  // inward: after its pinned log line, before its pinned return — behind the switch
  const inLog = ENG.indexOf("        console.log(`[testmovie] shot ${i + 1}: alone — acted inward (said aloud to nobody, quiet but clear; no smile");
  const inKeep = ENG.indexOf("        if (takeFramesOn()) stretchAlone = takeFramesAlone({ inward });\n", inLog);
  const inRet = ENG.indexOf("        return `${said ? `${faceBeside(said)} ` : \"\"}${heldClip(o.speaker, { ...shotFeeling, smile: false }, { noSmileSaid: true, inward: true })} ${inward}`;", inKeep);
  assert.ok(inLog > 0 && inKeep > inLog && inRet > inKeep, "in order");
  assert.ok(ENG.slice(inLog, inRet).split("\n").slice(1).filter(Boolean).every((l) => l.trimStart().startsWith("//") || l.includes("stretchAlone = takeFramesAlone({ inward })")));
  // a call: the same, beside its own pinned lines
  const callLog = ENG.indexOf("        console.log(`[testmovie] shot ${i + 1}: alone — a call, ${call.toward}");
  const callKeep = ENG.indexOf("        if (takeFramesOn()) stretchAlone = takeFramesAlone({ call });\n", callLog);
  const callRet = ENG.indexOf("        return `${said ? `${faceBeside(said)} ` : \"\"}${call.face}`;", callKeep);
  assert.ok(callLog > 0 && callKeep > callLog && callRet > callKeep, "in order");
  assert.ok(ENG.slice(callLog, callRet).split("\n").slice(1).filter(Boolean).every((l) => l.trimStart().startsWith("//") || l.includes("stretchAlone = takeFramesAlone({ call })")));
  assert.equal(count(ENG, "takeFramesAlone("), 2);
  // the spoken shot's face is the one call of faceNote that has a tone — the only one that reaches those branches
  assert.equal(count(LOOP, "faceNote({ horror, tone,"), 1);
  // told again: inside the retake, after the firm face's wrapper, before the pinned fit — nothing but comment between
  const block = lookBlock();
  const wrap = block.indexOf("          const firmDeliver: typeof firmDeliverOf = (o) => firmDeliverOf({ ...o, afraid: firmAfraid(shotFeeling, tone) });\n");
  const use = block.indexOf("          if (stretchTaken && stretchAlone) { playRules = { ...playRules, steady: `${playRules.steady} ${stretchAlone}` }; console.log(`[testmovie] shot ${i + 1}: the solo stretch's second take is told again what ${speaker} alone was told: ${stretchAlone.slice(0, 200)}`); }\n", wrap);
  const fit = block.indexOf("          const firmFit = fitSpoken({ lead: opensOn, talk: soloTalk({ speaker, line, deliver: firmDeliver({ name: speaker, tone, eyes: faceEyes(absentOut(scene.visual), otherName, speaker, true) }) }), voiceDesc, spare: grammar.on && !!opensOn ? saidIsDone : \"\", ...playRules });\n", use);
  assert.ok(wrap > 0 && use > wrap && fit > use, "in order");
  const gap = block.slice(block.indexOf("\n", use) + 1, fit).split("\n").filter(Boolean);
  assert.ok(gap.every((l) => l.trimStart().startsWith("//")), gap.join("\n"));
  // after the first take's own fit nothing reads playRules but the retake: the line above, and the pinned fit
  const after = ENG.slice(ENG.indexOf("      : fitSpoken({ lead: opensOn, talk: voiceLine,")).split("\n").filter((l) => l.includes("playRules") && !l.trimStart().startsWith("//"));
  assert.equal(after.length, 3, after.join("\n"));
  assert.ok(after[0].startsWith("      : fitSpoken({ lead: opensOn, talk: voiceLine,") && after[1].startsWith("          if (stretchTaken && stretchAlone) {") && after[2].startsWith("          const firmFit = fitSpoken("));
});

test("the repair · the retake's prompt rebuilt — shot 10 and a call said alone keep their words, within Kling's 2,500, nothing given up", async () => {
  // the engine's own new line, cut out of its source and RUN with stand-ins
  const block = lookBlock();
  const at = block.indexOf("          if (stretchTaken && stretchAlone) {");
  const src = block.slice(at, block.indexOf("\n", at) + 1);
  const { stripTypeScriptTypes } = await import("node:module") as unknown as { stripTypeScriptTypes: (s: string) => string };
  type Rules = ReturnType<typeof clipRules>;
  const tell = (stretchTaken: boolean, stretchAlone: string, playRules: Rules) => {
    const logs: string[] = [];
    const rules = new Function("stretchTaken", "stretchAlone", "playRules", "speaker", "i", "console", `${stripTypeScriptTypes(src)}\nreturn playRules;`)(stretchTaken, stretchAlone, playRules, "VALENTINA", 9, { log: (s: string) => logs.push(s) }) as Rules;
    return { rules, logs };
  };
  /** the shot's rules as the engine builds a spoken shot in the stretch: the film's single look-note, "As the line is spoken", the sound line */
  const rulesOf = (words: string, heard: string[], first: boolean): Rules => {
    const rules = clipRules({ cartoon: false, sing: false, horror: true, noGlow: false });
    const does = clipEvent(words, 150);
    let play: Rules = { ...rules, look: `${FILM_SOLO_LOOK}${does ? ` As the line is spoken: ${does}` : ""}`, lookTight: `${FILM_SOLO_LOOK_TIGHT}${does ? ` As the line is spoken: ${does}` : ""}`, lookShort: FILM_SOLO_LOOK_TIGHT };
    // (the stretch's first shot, its picture already standing inside: its arrival is not told again — arrivalOut)
    const kept = first ? arrivalOut(does) : does;
    if (kept !== does) { const sw = (x: string) => x.split(` As the line is spoken: ${does}`).join(kept ? ` As the line is spoken: ${kept}` : ""); play = { ...play, look: sw(play.look), lookTight: sw(play.lookTight) }; }
    return { ...play, steady: soundRule(play.steady, { silent: false, words: ["Two night-shift nurses; the old patient in bed nine", ...heard] }) };
  };
  const firmOf = (words: string, tone: string, feel: string): string => firmDeliver({ name: "VALENTINA", tone, eyes: faceEyes(words, "", "VALENTINA", true), afraid: firmAfraid(feelingOf({ feel, tone }), tone) });
  const fitOf = (line: string, deliver: string, rules: Rules) => fitSpoken({ lead: "", talk: soloTalk({ speaker: "VALENTINA", line, deliver }), voiceDesc: VOICE, spare: "", ...rules });

  // ── the twelfth film's shot 10 (its first take rebuilt: 2,445 characters, the length on record — real-prompts.md)
  const s10 = TWELFTH[9];
  const words10 = withoutAbsent(s10.visual, "JAMAL");
  const feel10 = feelingOf({ feel: s10.feel, tone: s10.tone });
  const inward = inward10();
  const said10 = faceNote({ horror: true, tone: s10.tone, visual: s10.visual, speaker: "VALENTINA", other: "", mood: "" }).replace(/^Both faces fit this moment/, "The face fits this moment");
  const face10 = `${said10 ? `${faceBeside(said10)} ` : ""}${heldClip("VALENTINA", { ...feel10, smile: false }, { noSmileSaid: true, inward: true })} ${inward}`;
  const rules10 = rulesOf(words10, [s10.where || "", s10.visual, String(s10.caption)], true);
  const first10 = fitOf(LINE10(), `${deliverLine(s10.tone)} ${face10}`, rules10);
  assert.equal(first10.prompt.length, 2445, "the first take, rebuilt as the engine built it");
  assert.ok(first10.prompt.includes(inward));
  // the retake WITHOUT the repair (the switch off, or nothing kept): the inward words gone, the eyes fixed on nothing — the fault
  const firm10 = firmOf(words10, String(s10.tone), String(s10.feel));
  assert.ok(firm10.includes("VALENTINA is frightened and the face shows only that: the brows drawn together, the eyes fixed; the mouth"), firm10);
  const bare = tell(false, takeFramesAlone({ inward }), rules10);
  assert.equal(bare.rules, rules10, "off: the rules are the very same — nothing is said");
  assert.deepEqual(bare.logs, []);
  assert.equal(tell(true, "", rules10).rules, rules10, "nothing kept: the very same");
  assert.ok(!fitOf(LINE10(), firm10, rules10).prompt.includes("alone, thinking aloud"));
  // the retake WITH it: the firm face in the talking directions, the inward sentence whole in the rules the fitter keeps whole
  const told10 = tell(true, takeFramesAlone({ inward }), rules10);
  assert.equal(told10.rules.steady, `${rules10.steady} ${inward}`);
  assert.deepEqual([told10.rules.look, told10.rules.lookTight, told10.rules.style, told10.rules.noText], [rules10.look, rules10.lookTight, rules10.style, rules10.noText], "nothing else changed");
  assert.deepEqual(told10.logs, [`[testmovie] shot 10: the solo stretch's second take is told again what VALENTINA alone was told: ${inward.slice(0, 200)}`]);
  const retake10 = fitOf(LINE10(), firm10, told10.rules);
  assert.ok(retake10.prompt.length <= KLING_PROMPT_MAX, `${retake10.prompt.length}`);
  assert.equal(retake10.gaveUp, "", "nothing given up: the full look-note, the style tag and the voice stay");
  for (const w of [firm10, inward, "As the line is spoken: ", "ONE person only", LINE10()]) assert.ok(retake10.prompt.includes(w), w);
  // (no feel in brackets, nothing of the held face the firm one replaces)
  assert.ok(!/UNDERPLAYED|fighting panic/.test(retake10.prompt));

  // ── a call said alone in a stretch (the tenth film's shot 9): the single's gate passes it — "retake"
  const f9 = feelingOf({ feel: S9.feel, tone: S9.tone });
  assert.equal(takeLookFor({ mode: "on", horror: true, spoken: true, photographed: true, oneSpeaker: true, single: true, over: false, creature: false, sighted: false, smiles: smilesIn(S9.visual, "VALENTINA"), loud: saidLoud(S9.tone, S9.line), light: f9.smile || horrorLight(f9, S9.tone) }), "retake");
  const words9 = withoutAbsent(S9.visual, "JAMAL");
  const call = call9()!;
  const rules9 = rulesOf(words9, [NINE, S9.visual, `VALENTINA: ${S9.line}`], false);
  const firm9 = firmOf(words9, S9.tone, S9.feel);
  assert.ok(!fitOf(S9.line, firm9, rules9).prompt.includes("stays inside the room"), "without the repair: the frame and the doorway lost");
  const told9 = tell(true, takeFramesAlone({ call }), rules9);
  const retake9 = fitOf(S9.line, firm9, told9.rules);
  assert.ok(retake9.prompt.length <= KLING_PROMPT_MAX, `${retake9.prompt.length}`);
  assert.equal(retake9.gaveUp, "");
  for (const w of [firm9, "VALENTINA calls it out toward the doorway, the voice raised just enough to carry — the head turned to it", "VALENTINA stays inside the room, in the frame, to the end of the shot.", "As the line is spoken: Valentina backs toward the doorway"]) assert.ok(retake9.prompt.includes(w), w);
  assert.ok(!/UNDERPLAYED|afraid and hiding it/.test(retake9.prompt), "the held face is not told again");
});

test("the engine · switch off: every new statement stands behind the switch — no frame cut, no read, no variable another value", () => {
  // the four reads of the switch, each line whole
  for (const line of [
    "    const stillCut = (o?: boolean): string => (takeFramesOn() ? TAKE_FRAME_CUT : takeLookTile(o));\n",
    "    const stillRead = (picAbs: string | undefined, ask: string, maxTokens: number): Promise<string> => (takeFramesOn() ? lookAt(picAbs, TAKE_FRAME_ASK) : readWith(picAbs, ask, maxTokens));\n",
    "    const stretchTaken = takeFramesStretch({ on: takeFramesOn(), stretch: !!runSolo, spoken: soloSpoken, single, over: overShoulder });\n",
    "        if (takeFramesOn()) return framesGrin(clip, dur);\n",
  ]) assert.equal(count(ENG, line), 1, line);
  // stretchTaken is false with the switch off (takeFramesStretch `on: false`), and every use of it is a guard
  assert.equal(takeFramesStretch({ on: false, stretch: true, spoken: true }), false);
  const uses = ENG.split("\n").filter((l) => l.includes("stretchTaken") && !l.trimStart().startsWith("//") && !l.includes("const stretchTaken ="));
  // (RAISED ON PURPOSE, round 15 · S2's repair: 4 → 5 — the retake told again what the one alone was told)
  assert.equal(uses.length, 5);
  for (const l of uses) assert.match(l.trim(), /^if \(stretchTaken[ )&]/, l);
  // (the repair) what the one alone was told is set only behind the switch — and read only behind stretchTaken
  const sets = ENG.split("\n").filter((l) => /\bstretchAlone =/.test(l) && !l.trimStart().startsWith("//"));
  assert.deepEqual(sets.map((l) => l.trim()), ["let stretchAlone = \"\";", "if (takeFramesOn()) stretchAlone = takeFramesAlone({ inward });", "if (takeFramesOn()) stretchAlone = takeFramesAlone({ call });"]);
  const reads = ENG.split("\n").filter((l) => l.includes("stretchAlone") && !/\bstretchAlone =/.test(l) && !l.trimStart().startsWith("//"));
  assert.equal(reads.length, 1);
  assert.match(reads[0].trim(), /^if \(stretchTaken && stretchAlone\) \{/);
  // framesGrin and takeFrame are reached only through the guarded line; lookAt with the frame ask only through a guard
  assert.equal(count(ENG, "return framesGrin("), 1);
  assert.equal(count(lookBlock(), "TAKE_FRAME_ASK)"), 1, "the frame's read, behind the guarded line");
  assert.equal(count(LOOP.slice(LOOP.indexOf("    let stillSmiled = false;\n"), LOOP.indexOf("    const stillLooked = async (")), "TAKE_FRAME_ASK)"), 1, "the still's, behind takeFramesOn()");
});
