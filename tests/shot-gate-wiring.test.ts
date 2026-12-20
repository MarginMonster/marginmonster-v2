/* THE SHOT GATE · S3 — THE WIRING (app/lib/film-dialogue.server.ts; SHOT_GATE). The twelfth film, "The Pillow's Secret"
 * (2026-12-05), shipped the patient back in an EMPTY bed (shot 12 opened on the board's picture of room nine), time running
 * backwards (shot 2 opened where shot 1 began), a 3.83 s frozen tableau (shot 5), strangers walking through (6, 9) and grins:
 * nothing held a still, an end frame or a take against what the shot was ALLOWED to show. The engine now makes ONE gate a film
 * (G0) and passes every start still (G1), end frame (G2) and finished take (G3) through it, and audits the take it keeps (G4);
 * the piece says what the gate flagged and spent (G5); its checkpoint goes with the shots' record (G6). Each block is found here
 * by its anchor text and its order is pinned, with the two unusual techniques it rests on: the takeLookNext SHADOW (the gate alone
 * pays for a second take while it is on) and the winner IN PLACE (a kept retake is copied over the take's own files, so every
 * pinned line after it runs unchanged). The count pins it keeps by construction, the one it raises on purpose, and SHOT_GATE=off:
 * the gate touches nothing. Also the board's CLOSED_BACK sentence (ACTED_CLOSED_BACK), the render minutes, and S0's tables. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { takeLookNext } from "../app/lib/acted-picture.ts";
import { clearAir } from "../app/lib/acted-staging.ts";
import { CLOSED_BACK, CLOSED_BACK_BEHIND, CLOSED_BACK_CORRIDOR, CLOSED_BACK_CORRIDOR_ACROSS, CLOSED_BACK_WALK, closedBackFor, closedBackWalk } from "../app/lib/acted-grammar.ts";
import { laneMinutes, renderMinutes } from "../app/lib/film-length.ts";
import { GATE_REPAIR, GATE_STATUS, LENS_OVER, NOOP_END_SSIM, REWIND_MARGIN, FREEZE_TOTAL, SAME_SEED_SSIM, shotGateMode } from "../app/lib/shot-gate.ts";
import { makeShotGate, type ShotGateDeps } from "../app/lib/shot-gate.server.ts";
import type { SheetScene } from "../app/lib/shot-sheet.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const ENG = fs.readFileSync(path.join(here, "..", "app", "lib", "film-dialogue.server.ts"), "utf8").replace(/\r\n/g, "\n");
const TWELFTH = JSON.parse(fs.readFileSync(path.join(here, "fixtures", "twelfth-script.json"), "utf8")) as SheetScene[];
const ELEVENTH = JSON.parse(fs.readFileSync(path.join(here, "fixtures", "eleventh-script.json"), "utf8")) as SheetScene[];
const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
const at = (needle: string, from = 0): number => ENG.indexOf(needle, from);
/** the shots' loop, from its first line */
const LOOP_TOP = "  for (let i = clips.length; i < treatment.scenes.length; i++) {\n";
const LOOP = ENG.slice(at(LOOP_TOP));
/** a gate block: from its head comment to the anchor it stands before */
const block = (head: string, before: string): string => { const a = at(head); const b = at(before, a); assert.ok(a > 0 && b > a, `${head} … ${before}`); return ENG.slice(a, b); };
const G0 = "  // THE SHOT GATE · G0 — ONE GATE A FILM";
const G1 = "    // THE SHOT GATE · G1 — THE START STILL";
const G2 = "    // THE SHOT GATE · G2 — THE END FRAME";
const G3 = "    // THE SHOT GATE · G3 — THE TAKE";
const G4 = "    // THE SHOT GATE · G4 — THE AUDIT";
const HELD = "    const heldShown = heldFig ? ((await whoSeen(seedAbs, heldAsk))?.figure ?? null) : null;\n";
const CONTINUE = "    // Does this shot CONTINUE the last one (seeded from its final frame)?";
const OUT = "    const outPath = soloVoice?.acting.chain ? await chainClipVoice(dry, soloVoice.acting.chain) : dry;\n";
const VOICED = "    if (outPath !== dry && soloVoice) { shotVoice[clips.length] = soloVoice.id; voicesLocked++; }\n";
const PUSH = "    if (talked.on) talkedAt.add(clips.length);\n    clips.push(outPath);\n";
const FINISHED = "    // (the shot is FINISHED, and is never paid for again";
const CKPT = "    await ckpt({ ckClips: clips, ckLastStill: prevFrameUrl, ckShots: shotsKept() });";

/* ═════ WHERE EACH BLOCK STANDS ═════ */

test("I0 · the imports: the gate, its pure policy, the take look's own retake rule under a second name, and CLOSED_BACK", () => {
  assert.ok(ENG.includes("import { makeShotGate, type ShotGateDeps } from \"./shot-gate.server\";\nimport { shotGateMode, stillKindOf } from \"./shot-gate\";\nimport { takeLookNext as takeLookNextOf } from \"./acted-picture\";\n"));
  assert.ok(ENG.includes("import { closedBackFor } from \"./acted-grammar\";\n"));
  // (the long take-look import is left word for word: tests/acted-round14-take-look.test.ts pins it)
  assert.ok(ENG.includes("import { TAKE_LOOK_ASK, parseTakeLook, stillLookAgain, stillLookKeep, stillLookSaid, takeLookFor, takeLookKeep, takeLookMode, takeLookNext, takeLookRead, takeLookRetakes, takeLookSaid, takeLookSheetFilter, takeLookSheets, takeLookTile } from \"./acted-picture\";\n"));
  // (…and the slow lines' imports still run straight into their aliases: tests/acted-round15-slow.test.ts)
  assert.ok(ENG.includes("import { paceOf, slowPauseCut, slowPauseOn } from \"./clip-trim\";\nconst firmDeliverOf = firmDeliver;\n"));
});

test("G0 · ONE gate a film: after the board's seed job has gone home, right before the shot loop — nothing built when it is off or the film is sung", () => {
  const g0 = block(G0, LOOP_TOP);
  // (the seed job's own `return "";` comes first: a board never makes a gate)
  assert.ok(ENG.lastIndexOf("    await ckpt({ seedsAt: undefined });\n    return \"\";\n  }\n", at(G0)) > 0 && ENG.slice(ENG.lastIndexOf("    return \"\";\n  }\n", at(G0)), at(G0)) === "    return \"\";\n  }\n");
  assert.ok(ENG.slice(at(G0), at(LOOP_TOP)) === g0, "nothing between it and the loop");
  assert.ok(g0.includes("  const gateOff: ShotGateDeps = { mode: \"off\", sheet: { scenes: [] } };\n"));
  assert.ok(g0.includes("    if (shotGateMode() === \"off\" || sing) return gateOff;\n"), "SHOT_GATE=off, and a sung film: nothing built");
  assert.ok(g0.includes("...(cartoon ? { mode: \"record\" as const } : {})"), "a drawn film: read and recorded only");
  assert.ok(g0.includes("      return gateOff;\n    }\n  })());\n"), "anything that throws while it is set up: the film as it was");
  // the sheet from the engine's own values (S1's open item: the engine's figure and inView, the cast, the places, the masters)
  for (const s of ["placeAt: treatment.scenes.map((_, k) => locKeyAt(k))", "figure: returnFigure ? { who: returnFigure, look: returnLook } : null", "isTheThing(f.entry, f.who)",
    "masterAt: Object.fromEntries(locOrder.map((k) => [k, masterSceneAt(locFirst.get(k) ?? 0)]))", "restraint: grammar.restraint, photographed: !drawn && !cartoon, twoHander: isTwoHander, creature: castHasCreature",
    "keptOnJob, ckpt, lookNote, shotLooks, whoSeen, faceFor, bibleFor, abs, onDisk, localOf, dir: RENDERS()"]) assert.ok(g0.includes(s), s);
  // the ONE edit is the engine's own ladder: nano-banana-pro, then Seedream 4.5, persisted, its bars off, looked at for clothes
  const pro = g0.indexOf("[\"google/nano-banana-pro\", { prompt: gateAsk, image_input: images, aspect_ratio: aspect, output_format: \"jpg\", resolution: \"2K\" }],");
  const sd = g0.indexOf("[\"bytedance/seedream-4.5\", { prompt: fitStoryPrompt(gateAsk), image_input: images, aspect_ratio: aspect, size: \"2K\", max_images: 1 }],");
  const got = g0.indexOf("const got = await removeLetterbox(await persistRemote(await repRun(model, input, 180_000), \"jpg\"));\n              pic = got ? (await clothedOrDropped(got, aspect)) || \"\" : \"\";");
  assert.ok(pro > 0 && sd > pro && got > sd);
  // (named gateAsk, never ask: tests/story-picture.test.ts counts the engine's own `fitStoryPrompt(ask)` Seedream asks — 4)
  assert.equal(count(ENG, "[\"bytedance/seedream-4.5\", { prompt: fitStoryPrompt(ask),"), 4);
  assert.equal(count(ENG, "await makeShotGate("), 1);
});

test("G1 · the start still: after speaker-seen, before heldShown — the one place every start still passes; a fix is a straight cut", () => {
  const g1 = block(G1, HELD);
  assert.ok(ENG.slice(at(G1), at(HELD)) === g1, "it runs straight into heldShown");
  // (after the speaker-seen block's own closing — tests/acted-round6-picture.test.ts slices that block up to heldShown)
  const seen = at("    if (speakerSeenOn() && photoCuts && isTwoHander && !silent && !!speaker && master?.url");
  assert.ok(seen > 0 && seen < at(G1) && ENG.slice(at(G1) - 14, at(G1)) === "      }\n    }\n");
  assert.ok(g1.includes("    const gateKind = gate.mode === \"off\" ? null : stillKindOf({ approved: !!approvedFrames[i], opened, revealed, sighted, beat: beatOn ? beat : null, single, over: overShoulder, solo: runSolo || !!soloName, returned: !!returnSeed && seedAbs === abs(returnSeed), chained: !!prevFrameUrl && seedAbs === abs(prevFrameUrl), place: !!master?.url && seedAbs === abs(master.url) });\n"));
  assert.ok(g1.includes("    const gateStill = !gateKind ? null : await gate.still({\n"));
  assert.ok(g1.includes("alts: { lastClipFrame, placeLeft: placeLeft(i), returnPicAt: returnPicAt(i), shownAt: shownAt(i), master: master?.url }"), "the pictures the engine already has, in the ladder's names");
  assert.ok(g1.includes("prevClip: i > 0 ? clips[i - 1] : null"), "REWIND after a restart: the previous take as it is in the film");
  assert.ok(g1.includes("{ seedAbs = gateStill.seed; sinceAnchor = 0; softSeams.add(i); hardSeams.add(i);"), "what it starts on instead is a straight cut");
  // EVERY seed is settled before it: no `seedAbs =` after heldShown in the loop, and every take is rendered after it from seedAbs
  const loopEnd = LOOP.indexOf(CKPT);
  const lines = LOOP.slice(0, loopEnd).split("\n");
  const held = lines.findIndex((l) => l === HELD.trimEnd());
  assert.ok(held > 0);
  const late = lines.slice(held).filter((l) => /\bseedAbs\s*=(?!=)/.test(l) && !/^\s*\/\//.test(l));
  assert.deepEqual(late, [], "no start still reaches a take unchecked");
  const renders = lines.map((l, k) => [l, k] as const).filter(([l]) => /\bdialogueClip\(/.test(l));
  assert.equal(renders.length, 4, "the take, the gate's retake, the sighting's, the grin's");
  for (const [l, k] of renders) { assert.ok(k > held, l.trim().slice(0, 80)); assert.ok(/dialogueClip\(beatEngine, seedAbs, /.test(l), l.trim().slice(0, 80)); }
});

test("G2 · the end frame: after THE DEED, right before the CONTINUE comment — it names no image editor; a dropped end takes its deed's words with it", () => {
  const g2 = block(G2, CONTINUE);
  assert.ok(ENG.slice(at(G2), at(CONTINUE)) === g2);
  assert.ok(at("const deedFound = deedOf(eventAt(i), [spkA, spkB]);") < at(G2), "after the change and the deed have their pictures");
  // (tests/place-state-film.test.ts and tests/deed.test.ts slice up to the CONTINUE comment and forbid flux-kontext-pro)
  for (const editor of ["nano-banana", "flux", "seedream", "repRun("]) assert.ok(!g2.includes(editor), editor);
  assert.ok(g2.includes("    if (gate.mode !== \"off\" && endImage) {\n"));
  assert.ok(g2.includes("        if (gateChange) { delete changes[i]; await ckpt({ ckChanges: JSON.stringify(changes) }); }\n        endImage = undefined; deedLine = \"\";\n"), "dropped: free; the change forgotten by shownAt, and checkpointed");
  assert.ok(g2.includes("redraw: gateChange && placeChange ? { ask: changePicture({ change: placeChange,"), "a change of the place is drawn once more first (the skeptic)");
  assert.ok(g2.includes("if (gateChange) { changes[i] = { ...changes[i], url: gateEnd.end }; await ckpt({ ckChanges: JSON.stringify(changes) }); }"), "…kept, it is the change later shots grow out of");
  // the end frame is settled before the take is asked for: nothing sets it after this block
  const after = ENG.slice(at(CONTINUE), at(CKPT, at(CONTINUE)));
  assert.ok(!/\bendImage\s*=(?!=)/.test(after.split("\n").filter((l) => !/^\s*\/\//.test(l)).join("\n")));
  assert.equal(count(ENG, "endImage = abs(pic);"), 2, "the change's and the deed's own lines, as they were (tests/acted-round6-picture.test.ts)");
});

test("G3 · the take: between outPath and its voice lock, before clips.push — the retake built by the shot's own prompt `p`, the winner put IN PLACE", () => {
  const g3 = block(G3, VOICED);
  assert.ok(ENG.includes(OUT + g3 + VOICED), "straight after outPath, straight before the voice lock");
  assert.ok(at(VOICED) < at(PUSH, at(G3)), "before the take is pushed");
  assert.ok(ENG.includes(PUSH), "the push adjacency stays (tests/acted-round14-take-look.test.ts)");
  assert.ok(g3.includes("    if (gateStill && gateKind) {\n      await gate.take({\n"));
  // THE WINNER IN PLACE: the take is handed over by the very files and record the lines after it read
  assert.ok(g3.includes("i, kind: gateKind, path: outPath, dry, talked, secs: clipSecs, silent, stillFaults: gateStill.faults, breath: breathHere, chain: soloVoice?.acting.chain || null, seed: seedAbs, prompt,"));
  assert.ok(ENG.includes("    const dry = await guardTakeCut(trimmed, { shot: i + 1, keepHead: clipHearsFirst(prompt), keepTail: clipEndsOnChange(prompt), last: i === treatment.scenes.length - 1, skip: cartoon || sing, onHeadCut: () => { if (chained) { softSeams.add(i); hardSeams.add(i); } } });\n"), "`const dry` as pinned");
  // the retake: the same still, words, length and end frame, made but never awaited here; trimmed and guarded by ITS prompt
  assert.ok(g3.includes("make: (k: number) => say(alive).then(() => dialogueClip(beatEngine, seedAbs, prompt, `testmovie-${i}-gate${k}`, clipSecs, aspect, undefined, alive, endImage)),"));
  assert.ok(g3.includes("trim: trimClip,"), "the shot's own trim (it marks a slow line — round 15 S6)");
  assert.ok(g3.includes("trimOpts: (p: string, t: typeof talked) => ({ chained, last: i === treatment.scenes.length - 1, moves: clipMoves(p), silent, keepHead: clipHearsFirst(p), keepTail: clipEndsOnChange(p), sounds: namesSound(scene.visual), talked: t, ...(silent || sing || turnB ? {} : { line }) }),"));
  assert.ok(g3.includes("guardOpts: (p: string) => ({ shot: i + 1, keepHead: clipHearsFirst(p), keepTail: clipEndsOnChange(p), last: i === treatment.scenes.length - 1, skip: cartoon || sing, onHeadCut: () => { if (chained) { softSeams.add(i); hardSeams.add(i); } } }),"));
  assert.ok(!g3.includes("await dialogueClip(") && !g3.includes("guardTakeCut(") && !g3.includes("holdBreath("), "the retake pipeline lives in shot-gate.server.ts");
});

test("G3 · THE SHADOW: declared in the shot before the take look's ONE call, it turns that look's retake into a look while the gate is on", () => {
  const g3 = block(G3, VOICED);
  const line = "    const takeLookNext: typeof takeLookNextOf = (f, o) => { const r = takeLookNextOf(f, o); return gate.on && r === \"retake\" ? \"look\" : r; };\n";
  assert.ok(g3.includes(line));
  const call = "      const grinNext = takeLookNext(firstGrin, { gate: lookAs, stillSmiled, retakes: takeLookRetakes(shotLooks) });\n";
  assert.equal(count(ENG, call), 1);
  assert.equal(count(ENG, "takeLookNext("), 1, "its only call — the round-14 grin look's (the comment at the still-smile read names it without a call)");
  assert.equal(count(ENG, "takeLookNextOf("), 1, "the shadow's own");
  assert.ok(at(line) < at(call) && at(G3) > at(LOOP_TOP), "in the loop, before its call — never in the temporal dead zone");
  // nothing in the loop reads takeLookNext before the shadow is declared
  const before = LOOP.slice(0, LOOP.indexOf(line)).split("\n").filter((l) => !/^\s*(\/\/|\/\*\*|\*)/.test(l));
  assert.ok(!before.some((l) => /\btakeLookNext\b/.test(l)));
  // its behaviour, evaluated from its own source: gate on — never "retake"; record and off — exactly the take look's rule
  const src = /= (\(f, o\) => \{ const r = takeLookNextOf\(f, o\); return gate\.on && r === "retake" \? "look" : r; \});\n/.exec(line)![1];
  const shadow = (on: boolean) => new Function("takeLookNextOf", "gate", `return ${src};`)(takeLookNext, { on }) as typeof takeLookNext;
  for (const first of [true, false, null, undefined]) for (const gate of ["retake", "look", ""] as const) for (const stillSmiled of [false, true]) for (const retakes of [0, 1, 2, 5]) {
    const o = { gate, stillSmiled, retakes };
    const was = takeLookNext(first, o);
    assert.equal(shadow(false)(first, o), was, JSON.stringify({ first, o }));
    assert.equal(shadow(true)(first, o), was === "retake" ? "look" : was, JSON.stringify({ first, o }));
  }
});

test("G4 · the audit: after the stretch is set back, before the FINISHED comment and the shot's checkpoint — read-only, the frames handed on stamped", () => {
  const g4 = block(G4, FINISHED);
  assert.ok(ENG.includes("    if (stretchTaken) single = false;\n" + g4 + FINISHED), "between the two");
  assert.ok(at(FINISHED) < at(CKPT, at(G4)) && ENG.slice(at(FINISHED), at(CKPT, at(G4))).split("\n").slice(0, -1).every((l) => l.trimStart().startsWith("//")), "the comment stays on the checkpoint");
  assert.ok(g4.includes("    if (gate.mode !== \"off\") {\n"));
  assert.ok(g4.includes("await gate.audit(i, clips[clips.length - 1], gateHanded, { cutOnly: !sighted && shotPrompts[clips.length - 1] === prompt });"), "S5's hold cut (never a sighting, the prompt as it was): its frames cut again, nothing read");
  assert.ok(g4.includes("const gateHanded = [lastClipFrame, prevFrameUrl, twoFrame, placeLast[locKeyAt(i)]?.at === i ? placeLast[locKeyAt(i)].url : \"\"]"), "the URLs actually handed on");
  assert.ok(g4.includes("const gateBefore = [master?.url, returnPicAt(i), twoBefore]"), "never the place's own picture, its return picture, or a frame handed on before this shot");
  // (the take look's block, from its gate to the checkpoint, is sliced by round 14 and 15's tests — nothing they count is added)
  const look = ENG.slice(at("    const lookAs = single ? lookGate(\"single\") : overShoulder ? lookGate(\"over\") : \"\";\n    if (lookAs) {\n"), at(CKPT));
  assert.equal(count(look, "await readWith("), 1);
  assert.equal(count(look, "if (grinNext === \"retake\") {"), 1);
  assert.equal(count(look, "TAKE_FRAME_ASK)"), 1);
});

test("G5 · G6 · the piece says what the gate flagged and spent; its checkpoint goes with the shots' record", () => {
  assert.ok(ENG.includes("        ...(Object.keys(changes).length ? { changes: Object.keys(changes).map(Number).sort((a, b) => a - b) } : {}),\n        // THE SHOT GATE · G5"));
  assert.ok(ENG.includes("        ...(gate.mode !== \"off\" ? { gate: gate.summary() } : {}),\n"));
  assert.ok(ENG.includes("  await ckpt({ ckShots: undefined });\n  // THE SHOT GATE · G6"));
  assert.ok(ENG.includes("  if (gate.mode !== \"off\") { await ckpt({ ckGate: undefined }); gate.cleanup(); }\n  return asset.id;\n}"));
});

/* ═════ THE COUNT PINS ═════ */

test("the count pins: kept by construction — and the one raised on purpose", () => {
  assert.equal(count(ENG, "guardTakeCut("), 3);
  assert.equal(count(LOOP, "await dialogueClip("), 3);
  assert.equal(count(ENG, "holdBreath("), 3);
  assert.equal(count(ENG, "keepHead: clipHearsFirst(prompt)"), 5);
  assert.equal(count(ENG, "keepTail: clipEndsOnChange(prompt)"), 5);
  assert.equal(count(ENG, "moves: clipMoves(prompt)"), 3);
  assert.equal(count(ENG, "`testmovie-${i}-again`"), 1);
  assert.equal(count(ENG, "`testmovie-${i}-firm`"), 1);
  assert.equal(count(ENG, "`testmovie-${i}-gate${k}`"), 1);
  // (RAISED ON PURPOSE — G3's retake is guarded as the take is: tests/acted-anchor-faces-finish-hooks.test.ts and
  //  tests/acted-round14-take-look.test.ts say 4 too)
  assert.equal(count(ENG, "skip: cartoon || sing"), 4);
});

/* ═════ SHOT_GATE=off: THE GATE TOUCHES NOTHING ═════ */

test("SHOT_GATE: on unless off; record reads; off — every block guarded, and the gate itself hands back what it is given, touching nothing", async () => {
  // (RAISED ON PURPOSE — the owner, 2026-12-06: "There can be grins in horror movies" and "a patient back in bed is extremely
  //  specific … millions of films … all realms of generations and requests": the default only WATCHES. It was "on".)
  assert.equal(shotGateMode({}), "record");
  assert.equal(shotGateMode({ SHOT_GATE: "on" }), "on");
  assert.equal(shotGateMode({ SHOT_GATE: " Record " }), "record");
  assert.equal(shotGateMode({ SHOT_GATE: "off" }), "off");
  // every block is behind the gate's mode
  assert.ok(block(G1, HELD).includes("gate.mode === \"off\" ? null"));
  assert.ok(block(G2, CONTINUE).includes("if (gate.mode !== \"off\" && endImage) {"));
  assert.ok(block(G3, VOICED).includes("if (gateStill && gateKind) {") && block(G3, VOICED).includes("gate.on && r === \"retake\""));
  assert.ok(block(G4, FINISHED).includes("if (gate.mode !== \"off\") {"));
  // …and the gate made off touches none of what it is handed: not the job's row, not a read, not a draw, not ffmpeg
  const touched: string[] = [];
  const spy = (name: string) => (..._: unknown[]): never => { touched.push(name); throw new Error(`${name} touched`); };
  const deps = {
    sheet: { scenes: TWELFTH }, env: { SHOT_GATE: "off" }, jobId: "job-off", dir: "/nowhere",
    keptOnJob: spy("keptOnJob"), ckpt: spy("ckpt"), lookNote: spy("lookNote"), whoSeen: spy("whoSeen"), faceFor: spy("faceFor"), bibleFor: spy("bibleFor"),
    abs: spy("abs"), onDisk: spy("onDisk"), localOf: spy("localOf"), draw: spy("draw"), read: spy("read"), run: spy("run"), seconds: spy("seconds"),
    hasAudio: spy("hasAudio"), download: spy("download"), guard: spy("guard"), chainVoice: spy("chainVoice"), copyFile: spy("copyFile"), log: spy("log"), now: spy("now"),
  } as unknown as ShotGateDeps;
  for (const d of [deps, { mode: "off", sheet: { scenes: [] } } as ShotGateDeps]) {
    const gate = await makeShotGate(d);
    assert.deepEqual([gate.mode, gate.on, gate.record], ["off", false, false]);
    assert.deepEqual(await gate.still({ i: 0, kind: "place", seed: "seed.jpg", master: "m.jpg", alts: { master: "m.jpg" } }), { seed: "seed.jpg", faults: [], flagged: false, via: "" });
    assert.deepEqual(await gate.end({ i: 0, end: "end.jpg", seed: "seed.jpg", change: true, redraw: { ask: "x" } }), { ok: true, end: "end.jpg", redrawn: false, faults: [] });
    const talked = { on: false, breath: true };
    const took = await gate.take({ i: 0, kind: "place", path: "out.mp4", dry: "dry.mp4", talked, silent: true, prompt: "p", make: spy("make"), trim: spy("trim"), trimOpts: spy("trimOpts"), guardOpts: spy("guardOpts") });
    assert.deepEqual(took, { path: "out.mp4", kept: "first", faults: [], flagged: false });
    assert.deepEqual(talked, { on: false, breath: true });
    await gate.audit(0, "out.mp4", ["last.jpg"], { cutOnly: false });
    assert.equal(gate.summary(), null);
    assert.deepEqual(gate.flags, []);
    assert.equal(gate.sheet(), null);
    gate.cleanup();
  }
  assert.deepEqual(touched, []);
});

/* ═════ THE BOARD: CLOSED_BACK (ACTED_CLOSED_BACK) ═════ */

test("CLOSED_BACK · said with the place's notes where airSaid is set — the notes line itself as pinned; ACTED_CLOSED_BACK=off: clearAir's words alone, byte for byte", () => {
  // (RAISED ON PURPOSE — the owner, 2026-12-06: 'millions of films … all realms' — overfit audit §3.2; it was
  //  `closedBackFor(where, process.env, { scene: action || "", others: thingIn })` in every genre and every staging — the twelfth
  //  nurse film's corridor strangers read as ghosts, but a café or an office came out empty and a hallway walk-and-talk
  //  contradicted its own walking staging. Now a horror film's only, and never where the place was dealt "walk".)
  // (RAISED ON PURPOSE AGAIN — the owner, 2026-12-06: 'millions of films … all realms' — overfit audit §3.2, its review; it was
  //  `tmpl.key === "horror" && stagingAt.get(locKey) !== "walk" ? closedBackFor(…) : ""` on the one airSaid line — a horror walk
  //  lost "nobody else" too, the very picture of the twelfth film's walker behind shot 6. Now a horror walk keeps "nobody
  //  else" only (closedBackWalk); the wall half stays off a walk.)
  const back = "    const backSaid = tmpl.key === \"horror\" ? closedBackFor(where, process.env, { scene: action || \"\", others: thingIn }) : \"\";\n";
  const line = "    const airSaid = [clearAir(where, action, opts.topic), stagingAt.get(locKey) === \"walk\" ? closedBackWalk(backSaid) : backSaid].filter(Boolean).join(\" \");\n";
  assert.equal(count(ENG, back + line), 1);
  assert.ok(ENG.includes("import { closedBackWalk } from \"./acted-grammar\";\n"));
  // (UPDATED 2026-12-20, Room Nine: the head's last item is what a LATER shot there opens, said shut in this picture —
  //  place-state.ts → shutTillOpened, "" with ACTED_SHUT_TILL_OPENED=off or nothing opened: tests/board-cap-door.test.ts)
  assert.ok(ENG.includes("placeMoment({ head: [idSay, factsSaid, postureShort(posture, anchorOn), sceneParts.whoElse, clockSaid, shutNow], scene: sceneParts.scene, notes: [madeOf, airSaid, hairSaid], budget: staging ? MOMENT_STAGED : MOMENT_CLOSE })"), "the notes line, as pinned");
  assert.ok(ENG.includes("action = [action, madeOf, clearAir(where, action, opts.topic)].filter(Boolean).join(\" \") || undefined;"), "the place's own words, as pinned");
  // evaluated from its own source: off — exactly what it was; on — the closed background after it (a horror film, not a walk)
  const backExpr = /const backSaid = (.*);\n$/.exec(back)![1];
  const expr = /const airSaid = (.*);\n$/.exec(line)![1];
  const airSaid = (where: string, action: string | undefined, env: Record<string, string>, thingIn?: boolean, key = "horror", staging: string | null = null): string =>
    new Function("clearAir", "closedBackFor", "closedBackWalk", "where", "action", "opts", "thingIn", "process", "tmpl", "stagingAt", "locKey", `const backSaid = ${backExpr}; return ${expr};`)(clearAir, closedBackFor, closedBackWalk, where, action, { topic: "a hospital at night" }, thingIn, { env }, { key }, new Map([["here", staging]]), "here");
  for (const s of [...TWELFTH, ...ELEVENTH]) for (const action of [s.visual || "", undefined, `${s.visual} (Who else is in it, as the story describes them: a night porter.)`]) {
    const where = s.where || "";
    assert.equal(airSaid(where, action, { ACTED_CLOSED_BACK: "off" }), clearAir(where, action, "a hospital at night"), `${where} | ${action}`);
    const on = airSaid(where, action, {});
    const back = closedBackFor(where, {}, { scene: action || "", others: undefined });
    assert.equal(on, [clearAir(where, action, "a hospital at night"), back].filter(Boolean).join(" "));
    // (§3.2 — any other genre: clearAir's words alone, a walk too; a horror place dealt "walk": "nobody else" only, where the
    //  closed background would have said it)
    for (const key of ["comedy", "romance", "drama", "thriller"]) for (const st of [null, "walk"]) assert.equal(airSaid(where, action, {}, undefined, key, st), clearAir(where, action, "a hospital at night"), `${key}: ${where} | ${action}`);
    const walk = airSaid(where, action, {}, undefined, "horror", "walk");
    assert.equal(walk, [clearAir(where, action, "a hospital at night"), back === CLOSED_BACK || back === CLOSED_BACK_CORRIDOR ? CLOSED_BACK_WALK : ""].filter(Boolean).join(" "), `walk: ${where} | ${action}`);
    assert.ok(!walk.includes(CLOSED_BACK_BEHIND) && !walk.includes(CLOSED_BACK_CORRIDOR_ACROSS), "a walk is never told the wall");
  }
  // the twelfth film's shot 6 — "Valentina and Jamal walk together down the corridor", dealt "walk": nobody else, still
  const six = airSaid("the corridor outside room nine", "Valentina and Jamal walk together down the corridor.", {}, undefined, "horror", "walk");
  assert.ok(six.includes(CLOSED_BACK_WALK) && /nobody else is anywhere/i.test(six), six);
  assert.ok(!airSaid("the corridor outside room nine", "Valentina and Jamal walk together down the corridor.", {}, undefined, "comedy", "walk").includes(CLOSED_BACK_WALK));
  // the twelfth film's room nine keeps its patient: the wall, never "nobody else"
  const room = airSaid(TWELFTH[0].where || "", `${TWELFTH[0].visual} (Who else is in it, as the story describes them: THE OLD PATIENT IN BED NINE.)`, {});
  assert.ok(room.endsWith(CLOSED_BACK_BEHIND) && !room.includes(CLOSED_BACK));
});

/* ═════ HOW LONG, AND S0's TABLES ═════ */

test("the render minutes a gated film is said to take: 3 + 4.0 a shot to 8 + 8.7 a shot; its lane half again the top", () => {
  assert.deepEqual(renderMinutes("acted", 13), [55, 121]);
  assert.deepEqual(renderMinutes("acted", 4), [19, 43]);
  assert.equal(laneMinutes("acted", 13), 182);
  assert.deepEqual(renderMinutes("narrated", 6), [4, 6], "a told story, as it was");
});

test("S0's final calibration, applied: SMILE and IN BED record (overfit audit §2.5), LENS and COUNT record; R-BED, R-REWIND, R-LENS drawn; the free checks' lines confirmed", () => {
  // (RAISED ON PURPOSE — the owner, 2026-12-06: 'There can be grins in horror movies homie' / 'a patient back in bed is extremely
  //  specific yo … millions of films … all realms' — overfit audit §2.5; it was smile: "gate", bed: "gate" — both tuned only on the
  //  eleventh and twelfth nurse films. Every question now records; nothing is redrawn or retaken for them even with SHOT_GATE=on.)
  assert.deepEqual({ ...GATE_STATUS }, { smile: "record", lens: "record", count: "record", bed: "record" });
  assert.equal(LENS_OVER, "gate");
  assert.deepEqual({ ...GATE_REPAIR }, { bed: true, rewind: true, count: false, lens: true, smile: false });
  assert.deepEqual([REWIND_MARGIN, FREEZE_TOTAL, SAME_SEED_SSIM, NOOP_END_SSIM], [0.15, 2.5, 0.98, null]);
});
