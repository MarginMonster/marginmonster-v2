/* ROUND 9, ITS LAST SMALL STEP — THE FILM FINISHING PASS'S HOOKS IN THE RENDER (scratchpad finishing/HOOKS.md, H1–H8 with
 * H3b; the modules — app/lib/film-finish.ts, film-finish.server.ts — and film-edit's finishCut hook were committed in
 * bfdbc8bd). Each hook is one or two lines in film-dialogue.server.ts, found by its text in the file as rounds 6c and 9 left
 * it. With the defaults (FILM_CUT_GUARD and FILM_TONE_FULL on; FILM_GRADE / SCORE / BED / TITLES / SPLIT / 24P off) only H2,
 * H3, H3b and H4 change a film; H5–H8 write nothing (filmFinishFor gives null). Pinned to the source: a test cannot render a
 * film (tests/film-finish.test.ts and film-finish-run.test.ts run the passes themselves). */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (p: string) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const eng = read("app/lib/film-dialogue.server.ts");
const once = (s: string) => eng.split(s).length - 1;

test("H1 · the finish's own module, imported once beside the join", () => {
  assert.equal(once("import { filmFinishFor, finishFilm, guardTakeCut, pauseCutJumps, roomToneArgsFor } from \"./film-finish.server\";"), 1);
  assert.ok(eng.indexOf("from \"./film-finish.server\"") === eng.indexOf("import { joinWhole, pictureFrames, streamSeconds } from \"./film-join.server\";") + "import { joinWhole, pictureFrames, streamSeconds } from \"./film-join.server\";\n".length + "import { filmFinishFor, finishFilm, guardTakeCut, pauseCutJumps, roomToneArgsFor } ".length);
});

test("H2 · FILM_CUT_GUARD — no pause cut across a brightness jump (every dialogue film; it only ever KEEPS a pause)", () => {
  const at = eng.indexOf("    if (keep1 < 0.6 || dur - start2 < 0.6 || start2 - keep1 < 0.5) return inPath;\n    if (await pauseCutJumps(inPath, keep1, start2)) return inPath;");
  assert.ok(at > 0 && at < eng.indexOf("export async function generateTestMovie("), "inside collapseInteriorPause, after the halves are checked");
  assert.equal(once("pauseCutJumps("), 1);
});

test("H3 / H3b · FILM_CUT_GUARD — a take's own cut near an end, after the trim and before its last frame is read; never a drawn or sung film's", () => {
  // the trim's own line kept byte for byte (renamed) — tests/acted-picture-round2-repair.test.ts pins its ending
  assert.ok(eng.includes("    const trimmed = await trimClip(rawPath, { chained, last: i === treatment.scenes.length - 1, moves: clipMoves(prompt), silent, keepHead: clipHearsFirst(prompt), keepTail: clipEndsOnChange(prompt), sounds: namesSound(scene.visual), talked, ...(silent || sing || turnB ? {} : { line }) });\n    const dry = await guardTakeCut(trimmed, { shot: i + 1, keepHead: clipHearsFirst(prompt), keepTail: clipEndsOnChange(prompt), last: i === treatment.scenes.length - 1, skip: cartoon || sing, onHeadCut: () => { if (chained) { softSeams.add(i); hardSeams.add(i); } } });"));
  // (RAISED ON PURPOSE — the owner, 2026-12-06: "millions of films … all realms" — overfit audit §4.5; it was the sighting's second
  //  take guarded with NO onHeadCut ("it may not be the take kept") — and a kept retake whose head was cut lost the seam fix. Its
  //  onHeadCut now only NOTES the cut; the seam is fixed where the second take IS kept.)
  assert.ok(eng.includes("          const trimmedAgain = await trimClip(againRaw, { chained, last: i === treatment.scenes.length - 1, moves: clipMoves(prompt), silent, keepHead: clipHearsFirst(prompt), keepTail: clipEndsOnChange(prompt), sounds: namesSound(scene.visual), talked: talkedAgain, ...(silent || sing || turnB ? {} : { line }) });\n"), "the sighting's second take, trimmed as before");
  assert.ok(eng.includes("          let againHeadCut = false;\n          const dryAgain = await guardTakeCut(trimmedAgain, { shot: i + 1, keepHead: clipHearsFirst(prompt), keepTail: clipEndsOnChange(prompt), last: i === treatment.scenes.length - 1, skip: cartoon || sing, onHeadCut: () => { againHeadCut = true; } });"), "…its head cut only noted");
  const keptAgain = eng.indexOf("if (pick === \"second\" && frameAgain) {");
  assert.ok(keptAgain > 0 && eng.indexOf("if (againHeadCut && chained) { softSeams.add(i); hardSeams.add(i); }", keptAgain) > keptAgain, "…and its seam fixed only where it is the take kept");
  // (RAISED ON PURPOSE, round 14 · S3 — ACTED_TAKE_LOOK: a held horror line's single that grins is taken ONCE more, and that
  //  third take is trimmed and guarded as the other two are — `guardTakeCut(trimmedFirm, { …, skip: cartoon || sing })`, with no
  //  onHeadCut, as the sighting's second take has none. Both were 2. tests/acted-round14-take-look.test.ts pins the new lines.)
  assert.equal(once("guardTakeCut("), 3);
  // (RAISED ON PURPOSE — the shot gate, 2026-12-05: G3's one retake is guarded as the take is, through the gate's own pipeline —
  //  its guard options, built by the shot from ITS prompt, say `skip: cartoon || sing` once more; guardTakeCut itself is called
  //  inside shot-gate.server.ts, so its count stays 3. It was 3.)
  assert.equal(once("skip: cartoon || sing"), 4);
  // the guarded take is what the rest of the shot is made from — its voice and its last frame
  const g = eng.indexOf("const dry = await guardTakeCut(trimmed,");
  assert.ok(g > 0 && eng.indexOf("extractLastFrame(", g) > g);
  assert.ok(eng.indexOf("extractLastFrame(outAgain") > eng.indexOf("const dryAgain = await guardTakeCut(trimmedAgain,"));
});

test("H4 · FILM_TONE_FULL — the room tone runs the picture (off: roomToneArgs byte for byte, nothing probed)", () => {
  assert.ok(eng.includes("const r = await runFfmpeg(await roomToneArgsFor({ input: clips[k], output: out }));"));
  assert.ok(!eng.includes("runFfmpeg(roomToneArgs({"), "no tone laid the old way beside it");
});

test("H5–H8 · the finish this film is made with: the join, the pass after the loudness, meta.finish, each shot's place and beat", () => {
  // H5 — the writer's title only, never the typed idea; a drawn or a sung film: no finish
  // (RAISED ON PURPOSE — the owner, 2026-12-06: 'millions of films … all realms' — overfit audit §3.12; it was
  //  `button: grammar.button` — the score's drone under every thriller. Now `buttoned`: only a film that really ends on the blackout.)
  assert.ok(eng.includes("  const finishing = filmFinishFor({ genre: tmpl.key, beats: grammar.beats, button: buttoned, title: treatment.title || \"\", drawn: cartoon, sing, cast: opts.cast, shots: clips.map((_, i) => ({ place: locKeyAt(i), where: whereAt[i] || \"\", beat: filmedBeats[i] || \"\", wordless: wordless(treatment.scenes[i]?.caption) })) });\n  let filmFrames = await assembleTestMovie(clips, outPath, jobId, softSeams, aspect, hardSeams);"));
  assert.ok(!/title: [^,]*opts\.topic/.test(eng.slice(eng.indexOf("const finishing = filmFinishFor("), eng.indexOf("let filmFrames = await assembleTestMovie("))));
  // H6 — join → level → finish → captions; the heartbeat around each pass; a captioned or sung film gets no splits
  const lvl = eng.indexOf("await levelFilm(outPath); } catch (e) { console.error(`[testmovie] loudness not levelled:");
  const fin = eng.indexOf("  filmFrames = await finishFilm(outPath, finishing, { clips, soft: softSeams, hard: hardSeams, frames: filmFrames, review: true, captions: captionStyleOf(opts.captions, \"off\") !== \"off\" && !sing, beat: alive });");
  assert.ok(lvl > 0 && fin > lvl && fin < eng.indexOf("const wantCaptions = captionStyleOf(opts.captions, \"off\");"), "after the loudness, before the captions");
  assert.ok(fin < eng.indexOf("const finished = joinCheck({ ...streamSeconds(outPath), frames: filmFrames });"), "the last measure is made against what the finish returns");
  // H7 — what was APPLIED, so a re-cut keeps it (film-edit.server.ts → finishCut → finishOf)
  assert.ok(eng.includes("        ...nextPart,\n        ...(finishing ? { finish: finishing.finish } : {}),"));
  // H8 — kept on the shot, so a delete or a trim in the editor moves it with its shot
  assert.ok(eng.includes("          ...(hardSeams.has(i) ? { cut: \"hard\" } : {}),\n          ...(finishing?.shots[i] || {}),"));
  assert.equal(once("finishing"), 5, "made once; the pass, meta.finish and the shots read it");
});

test("the finish's defaults: the cut guard and the full room tone on; every look and sound switch off; FILM_FINISH=off stops it all", async () => {
  const f = await import("../app/lib/film-finish.ts");
  const keys = Object.keys(f);
  assert.ok(keys.includes("filmFinishFor") && keys.includes("finishOf"));
  // (the switches are film-finish.ts's own, tested in tests/film-finish.test.ts — here only that the defaults leave H5–H8 writing nothing)
  const film = { genre: "horror", beats: true, button: true, title: "The Stare in Bed Nine", drawn: false, sing: false, cast: [], shots: [{ place: "corridor", where: "a dim hospital ward corridor" }, { place: "room nine", where: "room nine" }] };
  assert.equal(f.filmFinishFor(film, {}), null, "with every look and sound switch at its default, no finish is written (H5–H8 write nothing)");
  assert.ok(f.filmFinishFor(film, { FILM_GRADE: "on" }), "a look switch on: a finish is written");
  assert.equal(f.filmFinishFor({ ...film, drawn: true }, { FILM_GRADE: "on" }), null, "never a drawn film's");
  assert.equal(f.filmFinishFor({ ...film, sing: true }, { FILM_GRADE: "on" }), null, "never a sung film's");
  assert.equal(f.filmFinishFor(film, { FILM_GRADE: "on", FILM_FINISH: "off" }), null, "FILM_FINISH=off: none at all");
});
