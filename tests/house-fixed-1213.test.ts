// 2026-12-13, the house film "Home Late" (The Lodger, 2 cams Back door + Kitchen, Night, 20 s, 734 s to make): it followed
// the idea, but (1) from ~8 s the Back door camera pushed in to a close shot and then showed another angle — a camera
// screwed to the wall followed him; (2) ?timing had no figure, castCheck, steps or roll log for either moment; (3) "wipes
// his feet twice on the mat" was never done; (4) in infrared his legs glowed white; (5) the sound peaked at -1.3 dB; (6)
// the two cameras were drawn AND rolled one after another. Now: the frame is bolted and the exit is on a clock; small
// actions get their seconds; nobody glows in infrared unless the idea asks for a ghost; every house moment records its
// looks, steps, roll tries, figure and picture words; a house take and a house film are levelled as the room, the limiter
// holding peaks even when no gain is needed; the cameras' rolls go side by side, a moment that carries waiting for its own.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { GHOSTLY, HOUSE_BOLTED, HOUSE_EVERY_ACTION, HOUSE_IR_SOLID, HOUSE_SCARES as HOUSE_SCARES_ALL, houseExitLine, houseScarePrompt, parseHouseScare } from "../app/lib/house-cam.ts";
import { houseChains } from "../app/lib/footage-film.ts";
import { peakOver } from "../app/lib/narrated-core.ts";

const read = (...p: string[]) => fs.readFileSync(new URL(`../${p.join("/")}`, import.meta.url), "utf8");
const LODGER = { title: "Home Late", who: "he", thing: "a gaunt man in a long dark coat", set: "", door: "the back door", stands: "stands on the mat just inside the door", waits: "he wipes his feet twice on the mat", acts: "walks out of frame toward the hall", sound: "a quiet house at night, a clock ticking" };

test("the frame is bolted: never a push-in or another angle, whoever leaves walks out of its edge — and the exit is on a clock", () => {
  const s = parseHouseScare(LODGER, "kitchen", { seconds: 10, plain: true })!;
  const p = houseScarePrompt(s, "the scene picture", { ir: true, seconds: 10 });
  assert.ok(p.includes(HOUSE_BOLTED) && /no push-in, no closer shot, no new angle or room, never following anyone/.test(HOUSE_BOLTED));
  assert.ok(p.includes("THE EXIT, ON THIS CLOCK: by 9 seconds whoever leaves has walked out past the edge of the picture; 9 to 10 seconds the same room, EMPTY"));
  assert.ok(p.length <= 2400 && p.endsWith("No music."), "nothing cut off the end");
  // (the walk-in's LAST N SECONDS: out a second before the end; words with no second — three quarters in; nobody leaving — none)
  assert.match(houseExitLine(["LAST FOUR SECONDS: he walks out of frame."], 15), /by 14 seconds/);
  assert.match(houseExitLine(["Then she leaves the room."], 12), /by 9 seconds/);
  assert.equal(houseExitLine(["LAST THREE SECONDS: very slowly, she turns her head toward the camera."], 10), "");
  // (…without a length — one take's old callers — no exit clock, the bolt stays)
  assert.ok(!houseScarePrompt(s, "x", { ir: true }).includes("THE EXIT, ON THIS CLOCK") && houseScarePrompt(s, "x", { ir: true }).includes(HOUSE_BOLTED));
});

test("a small action the words name gets its own seconds, and every action is done on screen", () => {
  const s = parseHouseScare(LODGER, "kitchen", { seconds: 10, plain: true })!;
  assert.ok(s.beats.includes("FROM 5 TO 7 SECONDS, as its own plain movement the camera clearly sees: He wipes his feet twice on the mat."), s.beats.join(" | "));
  assert.ok(houseScarePrompt(s, "x", { ir: true, seconds: 10 }).includes(HOUSE_EVERY_ACTION));
  assert.match(HOUSE_EVERY_ACTION, /small ones too, as many times as said/);
});

test("in infrared nobody glows — unless the idea asks for a ghost; by day and at dusk it is not said", () => {
  const s = parseHouseScare(LODGER, "kitchen", { seconds: 10, plain: true })!;
  assert.ok(houseScarePrompt(s, "x", { ir: true, seconds: 10 }).includes(HOUSE_IR_SOLID));
  assert.ok(!houseScarePrompt(s, "x", { ir: true, seconds: 10, ghost: true }).includes(HOUSE_IR_SOLID));
  assert.ok(!houseScarePrompt(s, "x", { ir: true, tod: "day", seconds: 10 }).includes(HOUSE_IR_SOLID));
  assert.ok(!houseScarePrompt(s, "x", { ir: false, seconds: 10 }).includes(HOUSE_IR_SOLID));
  assert.match(HOUSE_IR_SOLID, /no glow, no light of their own/);
  assert.match(HOUSE_IR_SOLID, /from the first frame they are seen, even in a dark doorway: never a see-through or white outline\./);
  for (const w of ["a ghost in the hall", "her spirit returns", "a translucent figure", "his eyes glowing"]) assert.ok(GHOSTLY.test(w), w);
  for (const w of ["the lodger comes home late", "a man wipes his feet"]) assert.ok(!GHOSTLY.test(w), w);
  // (the house take reads the IDEA's words for a ghost — never the stock look's — and says it in the scene still too)
  const ht = read("app", "lib", "house-take.server.ts");
  assert.ok(ht.includes('const ghost = GHOSTLY.test(String(o.stopIdea ?? o.idea ?? ""));') && ht.includes('const solid = houseLightOf({ ir, tod: o.tod }) === "ir" && !GHOSTLY.test(String(o.stopIdea ?? o.idea ?? "")) ? ` ${HOUSE_IR_SOLID}` : "";'));
});

test("every house moment is on the record: its looks (scene + finished clip), steps, roll tries, figure and picture words", () => {
  const ht = read("app", "lib", "house-take.server.ts");
  assert.ok(ht.includes("const figCast = !castNow && o.castFig && known && known === o.castFig.pic ? o.castFig : null;"));
  assert.ok(ht.includes('scene = await drawDressed(prompts.scene, known ? [set, known] : [set], "the scene", !!castNow || !!figCast, castNow || figCast, !!pose?.hidesFace, pose, houseLightOf({ ir, tod: o.tod }) === "ir" ? irSignature(sig) : sig);'));
  assert.ok(ht.includes("const c = await castRollLook(path.join(dir, rawName), stockPortrait(fig) as string,") && ht.includes("lit: true, ...(houseLightOf({ ir, tod: o.tod }) === \"ir\" ? { ir: true } : {}) });"));
  assert.ok(ht.includes("onTry: (t) => { rollLog.push(t); }") && ht.includes('clock("pictures");') && ht.includes('clock("roll");') && ht.includes('clock("dress");'));
  assert.ok(ht.includes("steps, ...(rollLog.length ? { rollLog } : {}), figure, prompts: pictures.prompts,"));
  assert.ok(ht.includes("...(m.steps ? { steps: m.steps } : {}), ...(m.rollLog?.length ? { rollLog: m.rollLog } : {}), ...(m.figure ? { figure: m.figure } : {}), ...(m.prompts ? { prompts: m.prompts } : {}),"), "one take's record too");
  const srv = read("app", "lib", "footage-film.server.ts");
  assert.ok(srv.includes("...(pictured ? { castFig: pictured } : {}),"));
  assert.ok(srv.includes("...(m.rollLog?.length ? { rollLog: m.rollLog } : {}), ...(m.figure ? { figure: m.figure } : {}), ...(m.prompts ? { prompts: m.prompts } : {}),"));
  assert.ok(srv.includes("...(done.prompts ? { prompts: done.prompts } : {})"));
  const ar = read("app", "routes", "web.archive.tsx");
  assert.ok(ar.includes("rollLog: x.rollLog ?? null, widened: x.widened ?? null, prompts: x.prompts ?? null, cam: x.cam ?? null"));
});

test("the room alone is levelled on a house take and a house film — the limiter holds peaks even when no gain is needed", () => {
  assert.equal(peakOver(-1.3, 0.5), true, "Home Late: -1.3 dB over a -6 dB ceiling");
  assert.equal(peakOver(-6.2, 0.5), false);
  assert.equal(peakOver(-1.3, undefined), false, "no ceiling set: as before");
  const lv = read("app", "lib", "film-loudness.server.ts");
  assert.ok(lv.includes("if (!gain && !peakOver(m.tp, o.peak)) return { from: m.i, gain: 0 };"));
  assert.ok(read("app", "lib", "house-take.server.ts").includes("await levelFilm(outPath, TAKE_ROOM_LUFS, stingAt != null ? jumpLevel(Math.min(stingAt, jumpClock(houseTakeSeconds(o, HOUSE_TAKE_SECONDS), { camera: \"house\" }).at)) : ROOM_LEVEL);"));
  const srv = read("app", "lib", "footage-film.server.ts");
  assert.ok(srv.includes('try { if (camera !== "house" && made.some((x) => x.m.lines?.length)) await levelFilm(path.join(dir, j.name), -16, joinedSting != null ? { peak: jumpLevel(joinedSting - 1).peak, measureTo: jumpLevel(joinedSting - 1).measureTo } : {}); else await levelFilm(path.join(dir, j.name), TAKE_ROOM_LUFS, joinedSting != null ? jumpLevel(joinedSting - 1) : ROOM_LEVEL); }'));
});

test("a house film's rolls go side by side; only a moment that goes on from the one just before waits for it", () => {
  const room = (rooms: string[]) => (i: number) => rooms[i];
  assert.deepEqual(houseChains([0, 1], room(["back", "kitchen"]), true), [[0], [1]], "Home Late: two cameras, two rolls at once");
  assert.deepEqual(houseChains([0, 1, 2], room(["kitchen", "kitchen", "hall"]), true), [[0, 1], [2]]);
  assert.deepEqual(houseChains([0, 1, 2], room(["kitchen", "kitchen", "kitchen"]), false), [[0], [1], [2]], "no carrying: none waits");
  assert.deepEqual(houseChains([0, 2], room(["kitchen", "x", "kitchen"]), true), [[0], [2]], "the one before was left out: nothing to go on from");
  // (side by side, so its encodes take their turn with every other job's — the server has 2 GB)
  const ht = read("app", "lib", "house-take.server.ts");
  assert.ok(ht.includes("const roomed = await turn(() => roomTake(rawName));") && ht.includes("const dressed = await turn(() => mustDress(jumpRe?.path || soundPath,") && ht.includes("await levelFilm(outPath, TAKE_ROOM_LUFS, stingAt != null ? jumpLevel(Math.min(stingAt, jumpClock(houseTakeSeconds(o, HOUSE_TAKE_SECONDS), { camera: \"house\" }).at)) : ROOM_LEVEL);") && !ht.includes("turn(() => levelFilm("));
  assert.ok(read("app", "lib", "footage-film.server.ts").includes("...(pictured ? { castFig: pictured } : {}),\n          // (…its encodes in turn with every other job's: its rolls now go side by side)\n          turn: ffmpegTurn,"));
});

// ---- the coordinator's read of the real "Home Late" record (moment 1, the Back door): "…walks out of frame toward the hall
// exactly as in <<<image_1>>>. LAST THREE SECONDS: he moves on, out of the picture, further in. WHERE IT ENDS, as the idea
// says: the figure stops beside the kitchen table…" — the idea's stop-point on a camera with no kitchen table, after he left.
import { LEAVES, stopsHere, withStopPoint } from "../app/lib/stop-point.ts";
import { codeMoment } from "../app/lib/footage-film.ts";
import { FILMER_UNSEEN, filmerShown, peopleHeard, takeStillPrompt } from "../app/lib/take.ts";

const HOME_IDEA = "The lodger comes home late through the back door, wipes his feet, and stops beside the kitchen table.";

test("the idea's stop-point ends only the moment whose own line is there — never one where the figure leaves", () => {
  assert.equal(stopsHere(HOME_IDEA, "He comes in the back door, wipes his feet twice on the mat and walks out of frame toward the hall."), false, "the Back door camera");
  assert.equal(stopsHere(HOME_IDEA, "He comes into the kitchen and stops by the kitchen table."), true, "the Kitchen camera");
  assert.equal(stopsHere(HOME_IDEA, "The back door opens on its own."), false);
  assert.equal(stopsHere("A man walks past the window.", "He walks past."), false, "no stop-point at all");
  // (…and never said over a last beat that takes them out)
  const beats = ["FIRST TWO SECONDS: an ordinary night.", "LAST THREE SECONDS: he moves on, out of the picture, further in."];
  assert.deepEqual(withStopPoint(beats, HOME_IDEA), beats);
  assert.match(withStopPoint(["LAST THREE SECONDS: he turns his head."], HOME_IDEA)[0], /WHERE IT ENDS, as the idea says: the figure stops beside the kitchen table/);
  for (const w of ["walks out of frame", "goes back out the door", "is gone", "leaves the room"]) assert.ok(LEAVES.test(w), w);
  for (const w of ["stops beside the table", "autumn leaves on the floor"]) assert.ok(!LEAVES.test(w), w);
  // (the film hands it on per moment — a hand moment and a house moment alike)
  const srv = read("app", "lib", "footage-film.server.ts");
  assert.equal(srv.split("...(film.moments.length > 1 && !stopsHere(opts.idea, film.moments[i].line) ? { stopHere: false } : {}),").length - 1, 2);
  assert.ok(read("app", "lib", "house-take.server.ts").includes("beats: o.stopHere === false ? scare.beats : withStopPoint(scare.beats, o.stopIdea ?? o.idea) }"));
  assert.ok(read("app", "lib", "take.server.ts").includes("beats: (opts.stopHere === false ? take.beats : withStopPoint(take.beats, opts.stopIdea ?? opts.idea)) as typeof take.beats };"));
});

test("the reference is who it is, never glued to what it does; a moment's own line gets its seconds, and a line that leaves is its end", () => {
  const s = parseHouseScare(LODGER, "kitchen", { seconds: 10, plain: true })!;
  assert.ok(s.beats.includes("BY THE FIFTH SECOND he, exactly as he looks in {ref}, stands on the mat just inside the door."), s.beats.join(" | "));
  const line = "He comes in the back door, wipes his feet twice on the mat and walks out of frame toward the hall.";
  const o = { camera: "house", kind: "plain", place: "A TEST house.", thing: "a TEST gaunt man in a long dark coat", moments: [{ n: 1, line, seconds: 10, room: "kitchen" }, { n: 2, line: "He stands by the kitchen table.", seconds: 10, room: "kitchen" }] } as never;
  const m = codeMoment(o, 0) as Record<string, string>;
  assert.equal(m.stands, "stands in full view of the camera");
  assert.equal(m.waits, line.replace(/\.$/, ""));
  assert.match(m.acts, /is gone out of the picture, as the words say/);
  const last = codeMoment(o, 1) as Record<string, string>;
  assert.match(last.acts, /stays exactly there/);
});

test("the one filming is never in the first frame — no arm at the edge — unless the idea puts their hand in it; a singing family is no re-roll", () => {
  const t = { still: "A TEST family round a birthday cake in a lit kitchen, dad's hand on the table edge.", genre: "plain" } as never;
  assert.ok(takeStillPrompt(t, "16:9").includes(FILMER_UNSEEN));
  assert.ok(!takeStillPrompt({ ...(t as object), filmerSeen: true } as never, "16:9").includes(FILMER_UNSEEN));
  assert.ok(!takeStillPrompt({ ...(t as object), genre: "drama" } as never, "16:9").includes(FILMER_UNSEEN), "the officer wears the body camera");
  assert.ok(filmerShown("my hand reaches for the door") && !filmerShown("a family sings to grandma"));
  // (THE BIRTHDAY: 605 s to roll — the family singing was heard as the engine speaking, and rolled again)
  assert.ok(peopleHeard("The family sings happy birthday") && peopleHeard("a party in the garden") && !peopleHeard("a quiet hallway at night"));
});

// 2026-12-13, the house film "Back Door, Late" stood still ~25 minutes: each moment's level was wrapped in an encode turn
// and levelFilm's own runner asked for a turn too — it waited on the turn it was inside until the 12-minute bound let it
// go. A turn asked for from inside one now runs at once; and the level is never wrapped.
import { asJob, ffmpegTurn, ffmpegTurns } from "../app/lib/ffmpeg-turn.ts";
test("an encode turn asked for from inside a turn runs at once — never waits on itself", async () => {
  const t0 = Date.now();
  const order: string[] = [];
  const r = await asJob(() => ffmpegTurn(async () => {
    order.push("outer");
    // (the inner one's bound is 5 s: before the fix it waited the whole bound)
    const inner = await ffmpegTurn(async () => { order.push("inner"); return 7; }, 5_000);
    const inner2 = await ffmpegTurn(async () => { order.push("inner2"); return 8; }, 5_000);
    return inner + inner2;
  }));
  assert.equal(r, 15);
  assert.deepEqual(order, ["outer", "inner", "inner2"]);
  assert.ok(Date.now() - t0 < 1_000, `${Date.now() - t0} ms`);
  // (…and turns outside it still go one after another)
  const seen: string[] = [];
  const sleep = (ms: number) => new Promise((r2) => setTimeout(r2, ms));
  await Promise.all([asJob(() => ffmpegTurn(async () => { seen.push("a+"); await sleep(30); seen.push("a-"); })), asJob(() => ffmpegTurn(async () => { seen.push("b+"); await sleep(5); seen.push("b-"); }))]);
  assert.deepEqual(seen, ["a+", "a-", "b+", "b-"]);
  assert.equal(ffmpegTurns().running, 0);
});

test("the rules beside a house take never cut its own end — the ready-made cards keep their never and their sound", () => {
  for (const s of HOUSE_SCARES_ALL) for (const ir of [true, false]) {
    const p = houseScarePrompt(s, "<<<image_1>>>", { ir, seconds: 15 });
    assert.ok(p.length <= 2400 && p.endsWith("No voice at all. No music."), `${s.key}: ${p.length}`);
    assert.ok(p.includes(HOUSE_BOLTED));
  }
  const src = read("app", "lib", "house-cam.ts");
  assert.ok(src.includes("const fits = [build(true, true), build(true, true, true, true, true, false), build(true, true, true, false, true, false), build(false, true, true, false, true, false), build(false, false, true, false, true, false), build(false, false, false, false, true, false)") && src.includes(".slice(0, 2400)"));
});
