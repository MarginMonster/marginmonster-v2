/* THE FINISH (app/lib/film-finish.ts): the switches, what a film keeps of its finish, its shape, and every argument list
 * — pure. Each switch OFF is today's film byte for byte; that is pinned here. tests/film-finish-run.test.ts runs every
 * pass through ffmpeg on a film of its own. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import * as F from "../app/lib/film-finish.ts";
import { roomToneArgs, BUTTON_BLACK_SECONDS } from "../app/lib/acted-grammar.ts";

const read = (p: string) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const OFF = {} as Record<string, string | undefined>;

/* ── the switches ── */

test("the two fixes are ON unless set off; every look and sound switch is OFF unless set", () => {
  assert.equal(F.cutGuardOn(OFF), true);
  assert.equal(F.toneFullOn(OFF), true);
  assert.equal(F.cutGuardOn({ FILM_CUT_GUARD: "off" }), false);
  assert.equal(F.toneFullOn({ FILM_TONE_FULL: " OFF " }), false);
  assert.deepEqual(F.finishSwitches(OFF), { grade: null, halation: false, score: false, bed: false, titles: false, split: false, fps24: false });
  const on = F.finishSwitches({ FILM_GRADE: "strong", FILM_SCORE: "on", FILM_BED: "1", FILM_TITLES: "true", FILM_SPLIT: "yes", FILM_24P: "on" });
  assert.deepEqual(on, { grade: "strong", halation: true, score: true, bed: true, titles: true, split: true, fps24: true });
  assert.equal(F.finishSwitches({ FILM_GRADE: "normal" }).halation, false, "halation is strong's only");
  assert.equal(F.finishSwitches({ FILM_GRADE: "strong", FILM_HALATION: "off" }).halation, false);
  assert.equal(F.finishSwitches({ FILM_GRADE: "on" }).grade, "normal");
  assert.equal(F.finishSwitches({ FILM_GRADE: "off" }).grade, null);
});

test("one set of words for every switch: on · 1 · true · yes, off · 0 · false · no", () => {
  for (const off of ["off", "0", "false", "no", " No "]) {
    assert.equal(F.cutGuardOn({ FILM_CUT_GUARD: off }), false, `FILM_CUT_GUARD=${off}`);
    assert.equal(F.toneFullOn({ FILM_TONE_FULL: off }), false, `FILM_TONE_FULL=${off}`);
    assert.equal(F.finishOn({ FILM_FINISH: off }), false, `FILM_FINISH=${off}`);
    assert.equal(F.finishSwitches({ FILM_GRADE: off }).grade, null, `FILM_GRADE=${off}`);
    assert.equal(F.finishSwitches({ FILM_GRADE: "strong", FILM_HALATION: off }).halation, false, `FILM_HALATION=${off}`);
    assert.equal(F.finishSwitches({ FILM_SCORE: off }).score, false);
  }
  for (const on of ["on", "1", "true", "yes", "YES"]) {
    assert.equal(F.finishSwitches({ FILM_GRADE: on }).grade, "normal", `FILM_GRADE=${on}`);
    for (const k of ["FILM_SCORE", "FILM_BED", "FILM_TITLES", "FILM_SPLIT", "FILM_24P"]) assert.ok(Object.values(F.finishSwitches({ [k]: on })).some((v) => v === true), `${k}=${on}`);
    assert.equal(F.cutGuardOn({ FILM_CUT_GUARD: on }), true);
  }
  assert.equal(F.finishOn(OFF), true, "the finish is governed by its switches unless FILM_FINISH says off");
});

test("FILM_FINISH=off: no finish on a new film, and none on a RE-CUT of a film made with one", () => {
  const env = { FILM_GRADE: "normal", FILM_FINISH: "off" };
  assert.equal(F.filmFinishFor({ genre: "horror", beats: true, button: true, title: "T", shots: [{ place: "a" }] }, env), null);
  const meta = { finish: { v: 1, grade: "normal", halation: false, score: false, bed: false, titles: false, split: false, fps24: false, places: ["room"], title: "T", billing: [] } };
  assert.ok(F.finishOf(meta, [{ place: 0 }], {}), "kept, as it was made");
  assert.equal(F.finishOf(meta, [{ place: 0 }], { FILM_FINISH: "off" }), null, "the emergency stop reaches films already made with it");
});

test("a drawn film (kids cartoon, anime) or a sung one gets no finish at all — titles, splits and 24p included", () => {
  const env = { FILM_GRADE: "normal", FILM_SCORE: "on", FILM_BED: "on", FILM_TITLES: "on", FILM_SPLIT: "on", FILM_24P: "on" };
  const shotsA = [{ place: "a", wordless: true }, { place: "a" }];
  assert.ok(F.filmFinishFor({ genre: "horror", beats: true, button: true, title: "Night", shots: shotsA }, env), "a photographed horror film: yes");
  assert.equal(F.filmFinishFor({ genre: "kidstv", title: "Night", drawn: true, shots: shotsA }, env), null, "a kids cartoon: none");
  assert.equal(F.filmFinishFor({ genre: "animedream", title: "Night", drawn: true, shots: shotsA }, env), null, "an anime: none");
  assert.equal(F.filmFinishFor({ genre: "musicvideo", title: "Night", sing: true, shots: shotsA }, env), null, "a sung film: no split skips a song");
});

/* ── FILM_TONE_FULL ── */

test("FILM_TONE_FULL=off lays the room tone exactly as before — byte for byte the same arguments", () => {
  const o = { input: "/r/tm-a.mp4", output: "/r/tm-a-rt.mp4", seconds: 7.9 };
  assert.deepEqual(F.roomToneFor(o, { FILM_TONE_FULL: "off" }), roomToneArgs({ input: o.input, output: o.output }));
  // (and with no picture length to go by, as before too)
  assert.deepEqual(F.roomToneFor({ input: o.input, output: o.output }, OFF), roomToneArgs({ input: o.input, output: o.output }));
});

test("on, the tone runs the clip's PICTURE length and the mix the longer of the two — the same tone, level and encode", () => {
  const a = F.roomToneFor({ input: "/r/a.mp4", output: "/r/b.mp4", seconds: 8.0333333 }, OFF);
  const g = a[a.indexOf("-filter_complex") + 1];
  assert.match(g, /anoisesrc=color=brown:amplitude=0\.05:sample_rate=48000:duration=8\.033333,lowpass=f=500,highpass=f=50\[n\]/);
  assert.match(g, /\[0:a\]\[n\]amix=inputs=2:duration=longest:normalize=0\[a\]/);
  assert.ok(!/duration=first/.test(g), "never ends where the take's own sound ends");
  const old = roomToneArgs({ input: "/r/a.mp4", output: "/r/b.mp4" });
  assert.deepEqual(a.filter((x) => x !== g), old.filter((x) => !x.includes("anoisesrc")), "everything but the graph is the old call's");
  // MADE FROM roomToneArgs' own graph: exactly two edits — so a change to the tone there reaches this one
  const was = old[old.indexOf("-filter_complex") + 1];
  assert.equal(g.replace(":duration=8.033333", "").replace(":duration=longest", ":duration=first"), was, "the old graph, but for its two edits");
});

/* ── FILM_CUT_GUARD ── */

test("a take's own cut within a second of either end is cut off, to the side that holds the shot", () => {
  // the eighth film's sighting: its take cut away 0.47 s in (8.03 s long)
  const t = F.takeCutTrim({ cuts: [0.47], seconds: 8.033 })!;
  assert.equal(t.head, 0.47);
  assert.equal(t.tail, null);
  assert.ok(t.start > 0.46 && t.start < 0.47, "a hair before the new picture's first frame (cutsAt rounds to the hundredth)");
  assert.equal(t.end, 8.033);
  const tail = F.takeCutTrim({ cuts: [7.4], seconds: 8 })!;
  assert.ok(tail.end < 7.4 && tail.end > 7.39 && tail.start === 0);
  assert.equal(F.takeCutTrim({ cuts: [2.5, 5], seconds: 8 }), null, "a cut further in is left alone");
  assert.equal(F.takeCutTrim({ cuts: [0.05], seconds: 8 }), null, "nor on its very first frame");
  assert.equal(F.takeCutTrim({ cuts: [0.5], seconds: 8, keepHead: true }), null, "a shot that opens on a sound keeps its head");
  assert.equal(F.takeCutTrim({ cuts: [7.5], seconds: 8, keepTail: true }), null, "one that ends on a change of its place keeps its tail");
  assert.equal(F.takeCutTrim({ cuts: [0.9, 1.4], seconds: 2.2 }), null, "never so much that too little is left");
  assert.equal(F.takeCutTrim({ cuts: [0.3, 0.8], seconds: 8 })!.head, 0.8, "two cuts near the head: start after the later");
  const both = F.takeCutTrim({ cuts: [0.5, 7.6], seconds: 8 })!;
  assert.ok(both.head === 0.5 && both.tail === 7.6);
  const args = F.takeTrimArgs({ input: "in.mp4", output: "out.mp4", start: 0.464, end: 8.033 });
  assert.match(args.join(" "), /trim=start=0\.4640:end=8\.0330,setpts=PTS-STARTPTS\[v\];\[0:a\]atrim=start=0\.4640:end=8\.0330/);
  assert.ok(args.includes("12"), "a fine encode: it is joined and encoded again");
});

test("the guard trims only at a REAL change of angle (scene ≥ 0.2) — a pop-in or a slammed door stays", () => {
  assert.equal(F.GUARD_CUT_SCORE, 0.2);
  // the eighth film: the take's own cut 0.450; its same-set-up seams 0.107–0.110; take.ts's lamp going out 0.11–0.16
  const frames = [{ t: 0.4333, s: 0.004 }, { t: 0.4667, s: 0.45 }, { t: 0.5, s: 0.006 }, { t: 7.2, s: 0.001 }, { t: 7.2417, s: 0.167 }, { t: 7.2833, s: 0.002 }];
  assert.deepEqual(F.guardCuts([0.47, 7.24], frames), [0.47], "the 0.167 pop-in is no cut to trim at");
  assert.deepEqual(F.guardCuts([], frames), []);
});

test("never through a word: a raw take's speech band is read as loud as levelling will make it", () => {
  // the eighth film's spoken takes read −24…−26 LUFS before levelling (levelFilm then added +9.4), its wordless ones −44
  assert.ok(Math.abs(F.speechLift(-25.4)! - 10.3) < 1e-9, "lifted to the film it was calibrated on, and a dB more");
  assert.equal(F.speechLift(-44), F.SPEECH_LIFT_MAX + F.SPEECH_LIFT_MARGIN, "never more than levelFilm ever lifts a film");
  assert.equal(F.speechLift(-10), F.SPEECH_LIFT_MARGIN, "never pulled down");
  assert.equal(F.speechLift(null), null, "unread: the caller keeps the take");
  assert.equal(F.speechLift(Number.NaN), null);
  // a soft word 9 dB under the levelled film's threshold is speech once lifted
  const levels = [-50, -41, -40, -41, -50];
  assert.deepEqual(F.speechMask(levels), [false, false, false, false, false]);
  assert.deepEqual(F.speechMask(levels, 10.3), [false, true, true, true, false]);
});

test("a pause cut across a jump of more than 3 Y is not made (the eighth film: 64.6 → 69.1 at 68.27 s)", () => {
  assert.equal(F.brightnessJumps(64.57, 69.08), true);
  assert.equal(F.brightnessJumps(64.57, 66.0), false);
  assert.equal(F.brightnessJumps(null, 70), false, "brightness that cannot be read: the cut is made, as before");
  assert.equal(F.yOf("[Parsed_metadata_1] lavfi.signalstats.YAVG=69.0763\n"), 69.0763);
  assert.equal(F.yOf("nothing"), null);
  assert.deepEqual(F.frameYArgs("c.mp4", 2.5).slice(3, 8), ["-ss", "2.500", "-i", "c.mp4", "-frames:v"]);
});

test("the review list: a straight cut whose scene score is under 0.15 is the same set-up", () => {
  assert.equal(F.JUMP_CUT_SCORE, 0.15);
  const at = 8.0333;
  const frames = [{ t: 0.1667, s: 0.01, y: 60 }, { t: 0.2, s: 0.11, y: 61 }, { t: 0.2333, s: 0.005, y: 61 }, { t: 0.36, s: 0.9, y: 30 }];
  assert.equal(F.seamScore(frames, at), 0.11, "within a frame and a half of the seam; a later flash is not it");
  assert.match(F.seamLookArgs("f.mp4", at).join(" "), /-ss 7\.833 -t 0\.4 -i f\.mp4/);
});

test("speech: three 20 ms windows over −32 dB in the speech band; the quiet either side of a cut", () => {
  const levels = [-44, -43, -20, -21, -22, -45, -25, -44, -44, -44, -44, -44, -18, -19, -20, -44];
  const mask = F.speechMask(levels);
  assert.deepEqual(mask.map((m) => (m ? 1 : 0)), [0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 0], "a lone loud window is not a word");
  assert.equal(F.speechIn(mask, 0.12, 0.2), false);
  assert.equal(F.speechIn(mask, 0.05, 0.08), true);
  assert.ok(Math.abs(F.quietBefore(mask, 0.24) - 0.14) < 1e-9);
  assert.ok(Math.abs(F.quietAfter(mask, 0.12) - 0.12) < 1e-9);
  const pcm = new Uint8Array(640 * 2);
  const v = new DataView(pcm.buffer);
  for (let i = 0; i < 640; i++) v.setInt16(i * 2, i < 320 ? 0 : 3277, true);
  const lv = F.speechLevels(pcm);
  assert.equal(lv.length, 2);
  assert.ok(lv[0] < -100 && Math.abs(lv[1] - -20) < 0.1);
});

/* ── meta.finish ── */

const shots = [
  { place: "station", where: "the hospital ward's nurses' station", beat: "hold", wordless: true },
  { place: "station", where: "the hospital ward's nurses' station" },
  { place: "room 9", where: "room nine of the ward" },
  { place: "room 9", where: "room nine of the ward", beat: "insert", wordless: true },
  { place: "room 9", where: "room nine of the ward", wordless: true },
];
const cast = [{ name: "Valentina", faceUrl: "/renders/v.jpg" }, { name: "Jamal", faceUrl: "/renders/j.jpg" }, { name: "Nobody pictured", faceUrl: null }];

test("with every switch off a film gets NO finish — nothing written on it, nothing done to it", () => {
  assert.equal(F.filmFinishFor({ genre: "horror", beats: true, button: true, title: "The Note Under Nine", cast, shots }, OFF), null);
  assert.equal(F.finishOf({}, [{}]), null, "a film made before the finish existed is cut as it always was");
  assert.equal(F.finishOf({ finish: { v: 1, grade: null } }, [{}]), null, "a finish that changes nothing is none");
  assert.equal(F.finishOf({ finish: "garbage" }, [{}]), null);
});

test("what a film keeps: the switches it was made with, its places, its title and billing — and each shot its place", () => {
  const env = { FILM_GRADE: "normal", FILM_SCORE: "on", FILM_BED: "on", FILM_TITLES: "on" };
  const made = F.filmFinishFor({ genre: "horror", beats: true, button: true, title: "  The Note   Under Nine ", cast, shots }, env)!;
  assert.deepEqual(made.finish, { v: 1, grade: "normal", halation: false, score: true, bed: true, titles: true, split: false, fps24: false, places: ["hall", "room"], title: "The Note Under Nine", billing: ["Valentina", "Jamal"] });
  assert.deepEqual(made.shots, [{ place: 0, beat: "hold", wordless: true }, { place: 0 }, { place: 1 }, { place: 1, beat: "insert", wordless: true }, { place: 1, wordless: true }]);
  // a re-cut reads it back from the film and its shots as they are now (one deleted, one trimmed: the records move with them)
  const meta = JSON.parse(JSON.stringify({ captions: "off", finish: made.finish }));
  const now = [{ url: "/renders/a.mp4", ...made.shots[0] }, { url: "/renders/c-trim.mp4", ...made.shots[2] }, { url: "/renders/e.mp4", ...made.shots[4] }];
  assert.deepEqual(F.finishOf(meta, now), { finish: made.finish, shots: [made.shots[0], made.shots[2], made.shots[4]] });
});

test("the look and the score are horror's and thriller's; the bed needs the grammar's beats; a comedy gets neither", () => {
  const env = { FILM_GRADE: "strong", FILM_SCORE: "on", FILM_BED: "on" };
  const comedy = F.filmFinishFor({ genre: "comedy", beats: true, button: false, title: "x", shots }, env)!;
  assert.equal(comedy.finish.grade, null);
  assert.equal(comedy.finish.score, false);
  assert.equal(comedy.finish.bed, true);
  assert.equal(F.filmFinishFor({ genre: "kids", beats: false, button: false, title: "x", shots }, env), null, "a kids' format: nothing at all");
  assert.equal(F.filmFinishFor({ genre: "thriller", beats: true, button: false, title: "x", shots }, env)!.finish.score, false, "no button, no score");
  assert.equal(F.filmFinishFor({ genre: "thriller", beats: true, button: true, title: "x", shots }, env)!.finish.halation, true);
});

test("titles: never a shaped script, never a name nobody pictured, never the maker", () => {
  const env = { FILM_TITLES: "on" };
  assert.equal(F.filmFinishFor({ genre: "horror", title: "पुरानी हवेली", shots }, env), null, "Hindi cannot be drawn by drawtext");
  assert.equal(F.filmFinishFor({ genre: "horror", title: "", shots }, env), null);
  assert.deepEqual(F.filmFinishFor({ genre: "horror", title: "Night", cast, shots }, env)!.finish.billing, ["Valentina", "Jamal"]);
  const card = F.endCard({ title: "The Note Under Nine", billing: ["Valentina", "Jamal"], width: 1920, height: 1080, filmSeconds: 75.4 })!;
  assert.equal(card.cast, "VALENTINA  ·  JAMAL", "the poster's own billing");
  assert.equal(card.seconds, 3.5);
  assert.equal(F.endCard({ title: "Short", billing: [], width: 1080, height: 1920, filmSeconds: 28 })!.seconds, 2.5);
  for (const c of [card, F.endCard({ title: "A Very Long Title That Has To Be Broken Over Several Lines Somehow", billing: ["A", "B"], width: 1080, height: 1920, filmSeconds: 60 })!]) {
    assert.ok(Number.isInteger(c.seconds * 30) && Number.isInteger(c.seconds * 24), "a whole number of frames at 30 and at 24");
  }
  const g = F.endCardGraph(card, { font: "C:\\fonts\\Poppins-Bold.ttf", width: 1920, height: 1080, fps: 30, outL: "card" });
  assert.ok(g.includes("fontfile='C\\:/fonts/Poppins-Bold.ttf'"));
  assert.ok(!/made on|a film by/i.test(g));
  const t = F.openingTitle("The Note Under Nine", 1920, 1080)!;
  assert.equal(t.text, "T H E    N O T E    U N D E R    N I N E");
  assert.equal(t.size, 44);
  assert.ok(F.openingTitle("The Note Under Nine", 1080, 1920)!.size < 44, "a 9:16 film's title is set smaller to fit");
  assert.match(F.openingTitleFilter(t, "/f.ttf"), /alpha='if\(lt\(t,1\),0,if\(lt\(t,1\.6\),\(t-1\)\/0\.6,if\(lt\(t,4\.2\),1,if\(lt\(t,4\.8\),\(4\.8-t\)\/0\.6,0\)\)\)\)'/);
  assert.match(F.openingTitleFilter({ text: "IT'S: HERE", size: 40 }, "/f.ttf"), /text='IT’S\\: HERE'/);
});

/* ── the shape ── */

test("the film's shape, as the join made it — dissolves, or the plain way when the film's own length says so", () => {
  const frames = [100, 60, 90, 45];
  const seams: Array<"soft" | "reframe" | "hard"> = ["soft", "reframe", "hard", "hard"];
  const s = F.shapeOf({ frames, seams, filmFrames: 100 + 60 + 90 + 45 - 10, blackout: true, shots: [{ place: 0 }, { place: 0 }, { place: 1 }, { place: 1, wordless: true }] });
  assert.deepEqual(s.starts.map((t) => Math.round(t * 30)), [0, 90, 150, 240]);
  const plain = F.shapeOf({ frames, seams, filmFrames: 295, blackout: false, shots: [] });
  assert.deepEqual(plain.starts.map((t) => Math.round(t * 30)), [0, 100, 160, 250], "joined the plain way: no dissolve took any frames");
  assert.deepEqual(F.straightCuts(s).map((c) => c.i), [2, 3]);
  assert.equal(F.revealAt(s), 8, "a straight cut into a wordless last shot");
  assert.equal(F.revealAt({ ...s, shots: [{ place: 0 }, { place: 0 }, { place: 1 }, { place: 1 }] }), null, "a last shot somebody speaks in is no reveal");
  assert.ok(Math.abs(F.blackoutAt(s)! - (s.seconds - BUTTON_BLACK_SECONDS + 1 / 30)) < 1e-9, "the middle of the two-frame drop");
  assert.equal(F.blackoutAt(plain), null);
  assert.deepEqual(F.placeSpans(s, ["hall", "room"]), [{ from: 0, to: 5, kind: "hall" }, { from: 5, to: s.seconds, kind: "room" }]);
});

test("a place's kind: whichever its words name first; out of doors as openAirPlace reads it", () => {
  assert.equal(F.placeKind("the hospital ward's nurses' station"), "hall");
  assert.equal(F.placeKind("room nine of the ward"), "room");
  assert.equal(F.placeKind("the corridor outside room nine"), "hall");
  assert.equal(F.placeKind("a campsite by the lake"), "outdoor");
  assert.equal(F.placeKind("their tent"), "outdoor");
  assert.equal(F.placeKind(""), "room");
});

/* ── splits ── */

test("sound crosses a cut only where no face can give it away, and never takes a word", () => {
  const plan = F.splitPlan([
    { at: 16.07, out: "wordless", into: "spoken", quietBefore: 1, quietAfter: 0.1 },  // who the sighting shows is not known here
    { at: 39.9, out: "spoken", into: "insert", quietBefore: 0.4, quietAfter: 1 },       // L into the insert
    { at: 43.93, out: "insert", into: "spoken", quietBefore: 1, quietAfter: 1 },        // J out of it
    { at: 70.37, out: "spoken", into: "reveal", quietBefore: 1.8, quietAfter: 0.3 },    // L into the reveal, as far as its quiet
    { at: 30, out: "insert", into: "spoken", quietBefore: 0.2, quietAfter: 1 },         // too little quiet for a J
  ]);
  assert.deepEqual(plan, [{ at: 39.9, frames: -15 }, { at: 43.93, frames: 15 }, { at: 70.37, frames: -5 }]);
  // the edit study's prototype: a J of 15 at 16.0667, an L of 18 at 39.9 (finishing/edit/proto.graph)
  const seg = F.splitSegments(75.4, [{ at: 16.0667, frames: 15 }, { at: 39.9, frames: -18 }]);
  const r = (a: Array<[number, number]>) => a.map(([x, y]) => [+x.toFixed(4), +y.toFixed(4)]);
  assert.deepEqual(r(seg.video), [[0, 16.0667], [16.5667, 39.3], [39.9, 75.4]]);
  assert.deepEqual(r(seg.audio), [[0, 15.5667], [16.0667, 39.9], [40.5, 75.4]]);
  assert.ok(Math.abs(seg.removed - 1.1) < 1e-9);
  const v = seg.video.reduce((s, [a, b]) => s + b - a, 0), a = seg.audio.reduce((s, [x, y]) => s + y - x, 0);
  assert.ok(Math.abs(v - a) < 1e-9, "picture and sound stay one length");
  assert.ok(Math.abs(seg.moved(39.9) - (39.3 - 0.5)) < 1e-9, "the L-cut's new picture begins where the outgoing picture now ends");
  assert.ok(Math.abs(seg.moved(482 / 30) - 482 / 30) < 1e-9, "a J-cut's picture cut stays where it was (on its frame: 16.0667 s is frame 482)");
  assert.ok(Math.abs(seg.moved(75.4) - (75.4 - 1.1)) < 1e-9);
  // 24 fps: every edge on the 24 fps picture's own frames (39.9 s is none of them), picture and sound still one length
  const s24 = F.splitSegments(75.4, [{ at: 39.9, frames: -15 }, { at: 43.9333, frames: 15 }], 24);
  for (const [a, b] of [...s24.video, ...s24.audio.slice(0, -1)]) for (const t of [a, b].filter((x) => x < 75.4)) assert.ok(Math.abs(t * 24 - Math.round(t * 24)) < 1e-6, `${t} on the 24 grid`);
  const v24 = s24.video.reduce((s, [a, b]) => s + b - a, 0), a24 = s24.audio.reduce((s, [x, y]) => s + y - x, 0);
  assert.ok(Math.abs(v24 - a24) < 1e-9 && Math.abs(s24.removed - 1) < 1e-9);
});

/* ── the grade ── */

test("the night look is made here, never shipped: black stays black, a lamp is not squashed, skin is kept", () => {
  const cube = F.nightCube(F.GRADES.normal.tint, F.GRADES.normal.curve);
  const lines = cube.trimEnd().split("\n");
  assert.equal(lines[0], 'TITLE "night-v2-1"');
  assert.equal(lines[1], "LUT_3D_SIZE 33");
  assert.equal(lines.length, 4 + 33 ** 3);
  assert.equal(lines[4], "0.000000 0.000000 0.000000", "a black frame stays Y 16 (the study's first LUT lifted it to 18)");
  const at = (r: number, g: number, b: number) => lines[4 + r + 33 * g + 33 * 33 * b].split(" ").map(Number);
  assert.equal(at(32, 32, 32).join(" "), "1 1 1", "white stays white");
  const grey9 = at(29, 29, 29);  // 0.906 in
  assert.ok(grey9.every((v) => v > 0.9), "a lamp at 0.9 is lifted, not rolled off");
  const mid = at(13, 13, 13);    // 0.406 grey: darker, and teal-green (red down, blue up)
  assert.ok(mid[0] < mid[2] && mid[1] > mid[0] && mid[0] < 0.406);
  assert.equal(F.cubeName("normal"), "night-v2-1-0_5.cube");
  assert.equal(F.cubeName("strong").split(".").length, 2, "one dot");
  const g = F.gradeGraph("in", "out", { cube: "C:\\data\\film-grade\\n.cube", level: "normal", halation: false, width: 1920, height: 1080 });
  assert.equal(g, "[in]scale=in_color_matrix=bt709:in_range=tv,format=gbrp,lut3d=file='C\\:/data/film-grade/n.cube',vignette=angle=PI/11,scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[out]");
  const s = F.gradeGraph("in", "out", { cube: "/n.cube", level: "strong", halation: true, width: 1080, height: 1920 });
  assert.match(s, /blend=all_mode=screen:all_opacity=0\.28,vignette=angle=PI\/8/);
  assert.match(s, /scale=1080:1920\[outh\]/);
});

test("THE DON'TS: no grain, no burns or scratches, no letterbox, no interpolation, no sharpening, one hit — never louder than −14", () => {
  const card = F.endCard({ title: "The Note", billing: ["A"], width: 1920, height: 1080, filmSeconds: 60 })!;
  const everything = F.picturePassArgs({ input: "i.mp4", output: "o.mp4", seconds: 60, width: 1920, height: 1080, fps24: true, splits: [{ at: 20, frames: 15 }, { at: 40, frames: -10 }], grade: { cube: "/n.cube", level: "strong", halation: true }, opening: { text: "T H E", size: 44 }, card, font: "/f.ttf" }).join(" ");
  for (const bad of [/\bnoise=/, /grain/, /minterpolate/, /framerate=/, /unsharp|smartblur|cas=|sharpen/, /\bpad=/, /letterbox|crop=/, /tblend|framestep/]) assert.ok(!bad.test(everything), `no ${bad}`);
  assert.match(everything, /decimate=cycle=5/, "24p by keeping the engine's own frames");
  const sound = F.soundMixArgs({ input: "i.mp4", output: "o.wav", seconds: 75.4, end: 74.53, offsetDb: 0, bed: true, spans: [{ from: 0, to: 35.6, kind: "hall" }, { from: 35.6, to: 75.4, kind: "room" }], score: true, revealAt: 70.37, blackout: true }).join(" ");
  assert.equal((sound.match(/\[hit\]/g) || []).length, 2, "one hit: made once, mixed once");
  assert.equal((sound.match(/adelay=70370:all=1/g) || []).length, 1, "on the reveal only");
  assert.ok(F.SCORE_LUFS <= -14 && F.BED_LUFS <= -14);
  assert.equal(F.MASTER_LIMIT, 0.75, "a −2.5 dBFS limiter: the AAC is under −1.5 dBTP");
  assert.ok(!/aecho/.test(sound), "no echo on every line");
});

test("the picture pass: only what is asked; the sound copied unless the picture's length changes; BT.709 said with the grade", () => {
  const only24 = F.picturePassArgs({ input: "i.mp4", output: "o.mp4", seconds: 10, width: 640, height: 360, fps24: true });
  assert.equal(only24[only24.indexOf("-filter_complex") + 1], "[0:v]decimate=cycle=5[d24];[d24]format=yuv420p[v]");
  assert.ok(only24.join(" ").includes("-map 0:a? ") && only24.join(" ").includes("-c:a copy"));
  assert.ok(!only24.includes("-colorspace"));
  const graded = F.picturePassArgs({ input: "i.mp4", output: "o.mp4", seconds: 10, width: 640, height: 360, grade: { cube: "/n.cube", level: "normal", halation: false } });
  for (const t of F.COLOR_TAGS) assert.ok(graded.includes(t));
  assert.deepEqual(graded.slice(graded.indexOf("-c:v"), graded.indexOf("-c:v") + 10), [...F.FINISH_VIDEO], "the join's own encode");
  const split = F.picturePassArgs({ input: "i.mp4", output: "o.mp4", seconds: 10, width: 640, height: 360, splits: [{ at: 5, frames: -5 }] }).join(" ");
  assert.match(split, /atrim=start=0\.000000:end=5\.000000,asetpts=PTS-STARTPTS,afade=t=out:st=4\.988000:d=0\.012\[ap0\]/, "two 12 ms fades where the sound is cut");
  assert.match(split, /atrim=start=5\.166667:end=10\.000000,asetpts=PTS-STARTPTS,afade=t=in:d=0\.012\[ap1\]/);
  assert.ok(Math.abs(F.pictureSeconds(10, [{ at: 5, frames: -5 }], null) - (10 - 5 / 30)) < 1e-9);
});

test("24p only when every shot was made at 24; a pass stopped at ten minutes is not run again", () => {
  assert.equal(F.rateOf("24/1"), 24);
  assert.ok(Math.abs(F.rateOf("24000/1001")! - 23.976) < 0.001);
  assert.equal(F.rateOf(""), null);
  assert.equal(F.allAt24([24, 24, 24]), true);
  assert.equal(F.allAt24([24, 30, 24]), false, "an avatar shot at 30 would lose a real frame in five");
  assert.equal(F.allAt24([24, null]), false, "unread: no 24p");
  assert.equal(F.allAt24([23.976]), true, "film's own 24000/1001 is 24 too");
  assert.equal(F.allAt24([25]), false);
  assert.equal(F.allAt24([]), false);
  assert.equal(F.timedOut({ status: -1, stderr: "…\n[ugc:assemble] ffmpeg killed after 10 min (wedged)" }), true);
  assert.equal(F.timedOut({ status: 1, stderr: "lut3d: no such file" }), false);
  assert.equal(F.MASTER_GAIN_MAX, 12, "the master never lifts a mix more than levelFilm ever lifts a film");
});

test("the sound pass: the layers move with the film's own loudness, the beds lead their cut by 0.4 s, all stop at the blackout", () => {
  const a = F.soundMixArgs({ input: "i.mp4", output: "o.wav", seconds: 75.4, end: 74.533, offsetDb: -2, bed: true, spans: [{ from: 0, to: 35.6, kind: "hall" }, { from: 35.6, to: 75.4, kind: "room" }], score: false, revealAt: null, blackout: true });
  const g = a[a.indexOf("-filter_complex") + 1];
  assert.match(g, /seed=11:d=36\.200/, "the station runs 0.6 s past its cut and fades over 0.4");
  assert.match(g, /afade=t=out:st=35\.600:d=0\.4/);
  assert.match(g, /seed=41:d=39\.333/, "room nine: from 0.4 s before its cut to the blackout");
  assert.match(g, /afade=t=in:d=0\.4,afade=t=out:st=39\.328:d=0\.005,adelay=35200:all=1/);
  assert.match(g, /volume=-15\.00dB/, "−13 dB, moved by the film's own −2");
  assert.ok(!/acompressor|sidechaincompress/.test(g), "a bed alone touches nothing of the film's own sound");
  assert.match(g, /\[film\]\[bed0\]\[bed1\]amix=inputs=3:normalize=0:duration=first\[mix\]/);
  // (the overfit audit, 2026-12-06 — §3.12, the owner: "millions of films … all realms": the 120 Hz light hum is the hospital
  //  ward's — laid only under a SCORE (a horror or thriller film with its button); a bed alone is the place's air)
  assert.ok(!/2\*PI\*120\*t/.test(g) && !/hum\]/.test(g), "no light hum under a bed alone");
  const withScore = F.soundMixArgs({ input: "i.mp4", output: "o.wav", seconds: 75.4, end: 74.533, offsetDb: -2, bed: true, spans: [{ from: 0, to: 35.6, kind: "hall" }, { from: 35.6, to: 75.4, kind: "room" }], score: true, revealAt: null, blackout: true });
  const gs = withScore[withScore.indexOf("-filter_complex") + 1];
  assert.equal((gs.match(/hum\]amix=inputs=2/g) || []).length, 2, "the hall's and the room's hum, under the score");
  const s = F.soundMixArgs({ input: "i.mp4", output: "o.wav", seconds: 75.4, end: 74.533, offsetDb: 0, bed: false, spans: [], score: true, revealAt: 70.367, blackout: true });
  const sg = s[s.indexOf("-filter_complex") + 1];
  assert.match(sg, /volume=-14\.00dB,volume='if\(lt\(t,70\.367\),1,1\+2\.16\*\(t-70\.367\)\/\(74\.533-70\.367\)\)':eval=frame/);
  assert.match(sg, /\[k\]highpass=f=700,highpass=f=700,volume=6dB\[key\]/);
  assert.match(sg, /\[drone\]\[key\]sidechaincompress=threshold=0\.02:ratio=10:attack=15:release=650:knee=3\[ducked\]/);
  assert.match(sg, /adelay=74533:all=1/, "the clunk as the lights go");
  assert.equal(F.integratedOf("  Integrated loudness:\n    I:         -16.1 LUFS\n    Threshold: -26.4 LUFS\n"), -16.1);
  assert.equal(F.integratedOf("nothing"), null);
  assert.match(F.masterArgs({ video: "v.mp4", mix: "m.wav", output: "o.mp4", gainDb: 6.8 }).join(" "), /volume=6\.80dB,alimiter=limit=0\.75:attack=1:release=60:level=disabled/);
});

/* ── where it is hooked ── */

test("the editor's re-cut is finished the way the render was: finishFilm after the loudness, before the captions", () => {
  const src = read("app/lib/film-edit.server.ts");
  const fin = src.slice(src.indexOf("async function finishCut"), src.indexOf("async function saveCut"));
  const level = fin.indexOf("levelFilm(outPath)"), finish = fin.indexOf("finishFilm(outPath, finishOf(film.meta, parts.map((p) => p.shot))"), caption = fin.indexOf("captionFilm(");
  assert.ok(level > 0 && finish > level && caption > finish, "join → level → finish → captions");
  assert.ok(fin.includes("captions: captionStyleOf(film.meta.captions, \"off\") !== \"off\""), "a captioned film gets no splits");
  assert.match(src, /import \{ finishFilm, finishOf \} from "\.\/film-finish\.server";/);
  // saveCut keeps meta.finish: it writes the meta back with only its shots replaced
  // (…or with what a recast changes beside them — film-recast.server.ts: who plays whom)
  assert.ok(src.includes("metaJson: JSON.stringify({ ...(opts.meta ? opts.meta(film.meta, film.body) : film.meta), shots: next })"));
});

test("the server side never throws to its caller and never runs a pass with nothing on", () => {
  const src = read("app/lib/film-finish.server.ts");
  const fin = src.slice(src.indexOf("export async function finishFilm"));
  assert.ok(fin.indexOf("if (!review && !active) return frames;") < fin.indexOf("serverDeps()"), "nothing on: not even ffmpeg is loaded");
  assert.match(fin, /catch \(e\) \{\n\s+console\.error\(`\[finish\] stopped — the film is left as it was at that point/);
  assert.match(src, /if \(!ok && graded\) \{\n\s+forgetCube\(cube!\);\n\s+graded = false;/, "a grade that fails is tried once more without it, its .cube not trusted again");
  assert.match(src, /ok = !stopped && \(opening \|\| card \|\| fps24 \|\| splits\.length\) \? await pass\(false\) : false;/, "…unless the runner stopped it at its ten minutes");
  assert.match(src, /if \(f\.grade && picture && !cube\) console\.error/, "no .cube, no grade");
  assert.ok(src.includes("const picture = shape.seconds <= PICTURE_PASS_MAX_SECONDS;"), "a film too long for one encode keeps its picture as joined");
  assert.ok(F.PICTURE_PASS_MAX_SECONDS <= 150, "well inside the runner's ten minutes");
  assert.ok(src.includes("if (finished && active) Object.assign(finished.finish, applied);"), "what the film keeps is what was applied");
  assert.ok(src.includes("if (!toneFullOn()) return roomToneArgs({ input: o.input, output: o.output });"), "FILM_TONE_FULL=off: roomToneArgs, and nothing probed");
});
