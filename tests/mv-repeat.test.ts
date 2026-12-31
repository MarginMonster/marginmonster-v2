/* A SONG THAT IS OVER EARLY SINGS ITS LAST BLOCK AGAIN (app/lib/mv-song.ts, part seven) — measured 2026-12-31 on a
 * country song whose best take stopped singing at 37 s of a 60 s video in a 44 s file: the exact-length fit LOOPED it
 * (ten seconds of music, then verse one again from the top, cut mid-word). */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (p: string) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const beatsAt = (bpm: number, secs: number, from = 0.55) => { const out: number[] = []; for (let t = from; t < secs; t += 60 / bpm) out.push(+t.toFixed(3)); return out; };

test("the country song as it was measured: 32 beats of its chorus are sung again, and the singing ends inside the minute", async () => {
  const m = await import("../app/lib/mv-song.ts");
  const phrases = [{ start: 3.5, end: 7.5 }, { start: 8.5, end: 16.5 }, { start: 18.3, end: 21.3 }, { start: 22.3, end: 33.3 }, { start: 34.3, end: 37.3 }];
  const beats = beatsAt(97.5, 44.3);
  const b = m.repeatBlock({ phrases, beats, sungEnd: 37.3, total: 44.3, target: 60 })!;
  assert.ok(b, "a block is found");
  assert.equal(b.beats % 4, 0, "whole bars");
  const len = b.to - b.from;
  assert.ok(len >= 15.7 && len <= 22.2, `long enough to fill the file, short enough to end inside the video (${len.toFixed(1)}s)`);
  assert.ok(phrases.some((p) => Math.abs(p.start - b.from) < 0.7), "it starts where a phrase starts — never inside a word");
  assert.ok(b.to >= 37.3 && b.to - 37.3 < 2.6, "it ends where the singing ends (rounded up to the bar)");
  assert.ok(37.3 + len <= 59.5, "the copy is over before the video is");
  assert.ok(44.3 + len >= 60, "and the file now covers the video — nothing is looped from the top");
  assert.equal(m.repeatFilter({ from: 17.79, to: 37.46 }), "[0:a]atrim=start=0:end=37.460,asetpts=N/SR/TB[x];[0:a]atrim=start=17.790,asetpts=N/SR/TB[y];[x][y]acrossfade=d=0.02:c1=tri:c2=tri[o]");
  assert.equal(m.afterRepeat(40, { from: 17.79, to: 37.46 }), 40 + 19.67);
  assert.equal(m.afterRepeat(20, { from: 17.79, to: 37.46 }), 20);
});

test("a song that fills its video is left alone — and so is one with no safe block", async () => {
  const m = await import("../app/lib/mv-song.ts");
  const beats = beatsAt(120, 60);
  const full = [{ start: 3.3, end: 28.3 }, { start: 31.3, end: 39 }, { start: 40.3, end: 59 }];
  assert.equal(m.repeatBlock({ phrases: full, beats, sungEnd: 59, total: 60, target: 60 }), null);
  // a natural outro of a few seconds is not a fault
  assert.equal(m.repeatBlock({ phrases: [{ start: 3, end: 30 }, { start: 31, end: 53 }], beats, sungEnd: 53, total: 60, target: 60 }), null, `under ${m.REPEAT_MIN_ROOM}s of room in a full-length file`);
  // the rock song as measured: its last phrase runs 15 s and only 12.7 s are left — nothing is cut into, nothing from the middle is said twice
  assert.equal(m.repeatBlock({ phrases: [{ start: 3.5, end: 8.3 }, { start: 10.3, end: 30.5 }, { start: 31.5, end: 46.8 }], beats, sungEnd: 46.8, total: 60, target: 60 }), null);
  // a full-length file whose singing stops very early does get its last block again
  const early = m.repeatBlock({ phrases: [{ start: 3, end: 20 }, { start: 22, end: 30 }, { start: 32, end: 40 }], beats, sungEnd: 40, total: 60, target: 60 })!;
  assert.ok(early && early.beats % 4 === 0 && early.to >= 40 && early.to - early.from <= 19.5);
  // nothing to measure with → nothing is done
  assert.equal(m.repeatBlock({ phrases: full, beats: beats.slice(0, 10), sungEnd: 30, total: 40, target: 60 }), null);
  assert.equal(m.repeatBlock({ phrases: full, beats, sungEnd: null, total: 40, target: 60 }), null);
  assert.equal(m.repeatBlock({ phrases: [{ start: 3, end: 30 }], beats, sungEnd: 30, total: 40, target: 60 }), null);
});

test("heard words are run together into phrases; and a join is measured, never trusted", async () => {
  const m = await import("../app/lib/mv-song.ts");
  assert.deepEqual(m.phraseRuns([{ start: 1, end: 1.4 }, { start: 1.5, end: 2 }, { start: 2.2, end: 3 }, { start: 5, end: 5.5 }, { start: 5.6, end: 6 }]), [{ start: 1, end: 3 }, { start: 5, end: 6 }]);
  assert.deepEqual(m.phraseRuns([{ start: 5, end: 6 }, { start: 1, end: 2 }, { start: NaN, end: 3 }]), [{ start: 1, end: 2 }, { start: 5, end: 6 }]);
  const steady = beatsAt(120, 40);
  assert.ok(m.joinDrift(steady, 20) < 0.002);
  const slipped = steady.map((t) => (t > 20 ? t + 0.2 : t));
  assert.ok(m.joinDrift(slipped, 20) > m.REPEAT_MAX_DRIFT, "a join that drops part of a beat is caught");
  assert.ok(m.joinDrift(slipped, 30) < 0.002, "…and only near the join");
  assert.equal(m.joinDrift([1, 2, 3], 2), Infinity);
});

test("the pipeline sings the block again BEFORE the exact-length fit, checks the join, and keeps the timings true", () => {
  const p = read("app/lib/music-video-pipeline.server.ts");
  const again = p.indexOf("    await repeatToFill(opened, N * D);"), speed = p.indexOf("    songPath = await speedSongToFit(opened.path, opened.sungEnd, N * D);"), fit = p.indexOf("songPath = await fitSongToLength(songPath, targetLen)");
  assert.ok(again > 0 && again < speed && speed < fit);
  assert.ok(p.includes("const drift = joinDrift(await songBeats(out), block.to);"));
  assert.ok(p.includes("if (!(drift <= REPEAT_MAX_DRIFT)) {"), "a join off the beat leaves the song as it came");
  assert.ok(p.includes("take.sungEnd = take.sungEnd! + len;"));
  assert.ok(p.includes("takeWords.set(out, [...phrases.filter((p) => p.start < block.to), ...phrases.filter((p) => p.end > block.from).map((p) => ({ start: Math.max(block.from, p.start) + len, end: p.end + len }))]);"));
  assert.ok(p.includes("for (let pass = 0; pass < 2; pass++) {"), "at most twice");
});

test("a last phrase longer than the room left is entered at one of its own breaths", async () => {
  // the rock song as measured (2026-12-31): phrases 3.5–8.3, 10.3–30.5, 31.5–46.8; the singing over at 46.8 s of 60
  const m = await import("../app/lib/mv-song.ts");
  const phrases = [{ start: 3.5, end: 8.3 }, { start: 10.3, end: 30.5 }, { start: 31.5, end: 46.8 }];
  const beats = beatsAt(133, 60, 0.4);
  assert.equal(m.repeatBlock({ phrases, beats, sungEnd: 46.8, total: 60, target: 60 }), null, "no whole phrase fits");
  const b = m.repeatBlock({ phrases, beats, sungEnd: 46.8, total: 60, target: 60, breaths: [3.5, 6.3, 10.3, 17.5, 19, 22.8, 25, 31.5, 36.5, 44] })!;
  assert.ok(b, "a breath inside the last phrase is where the block starts");
  assert.ok(Math.abs(b.from - 36.5) < 0.6, `from the breath at 36.5 s (${b.from.toFixed(2)})`);
  assert.equal(b.beats % 4, 0);
  assert.ok(b.to >= 46.8 && 46.8 + (b.to - b.from) <= 59.5, "it still ends where the singing ends, and the copy is over before the video is");
  // a whole phrase that fits is still preferred to a breath
  const country = [{ start: 3.5, end: 7.5 }, { start: 8.5, end: 16.5 }, { start: 18.3, end: 21.3 }, { start: 22.3, end: 33.3 }, { start: 34.3, end: 37.3 }];
  const cb = beatsAt(97.5, 44.3);
  assert.deepEqual(m.repeatBlock({ phrases: country, beats: cb, sungEnd: 37.3, total: 44.3, target: 60, breaths: [3.5, 8.5, 12, 18.3, 22.3, 26, 30, 34.3] }), m.repeatBlock({ phrases: country, beats: cb, sungEnd: 37.3, total: 44.3, target: 60 }));
});

test("where the singing picks up after a breath", async () => {
  const m = await import("../app/lib/mv-song.ts");
  const rms = [0, 0, 1, 1, 1, 0, 1, 1, 0, 0, 0, 1, 0, 1, 1, 1];   // one value every 0.25 s
  assert.deepEqual(m.breathStarts(rms), [0.5, 1.5, 3.25], "a lone blip (2.75 s) is not a line starting");
  assert.deepEqual(m.breathStarts([0, 0, 0]), []);
  const p = read("app/lib/music-video-pipeline.server.ts");
  assert.ok(p.includes("takeBreaths.set(out, breaths.filter((t) => t - cut > 0.2).map((t) => t - cut));"), "they move with the take when its opening is cut");
  assert.ok(p.includes("takeBreaths.set(out, (takeBreaths.get(take.path) || []).map((t) => afterCuts(t, cuts)));"), "…and when a break is taken in");
});

test("a rap in one unbroken run is entered at a breath too", async () => {
  // the three-singer rap on the bench, 2026-12-31: one phrase 3.5–49.5 s of a 60 s song, and nothing was repeated
  const m = await import("../app/lib/mv-song.ts");
  const phrases = [{ start: 3.5, end: 49.5 }];
  const beats = beatsAt(96, 60, 0.3);
  assert.equal(m.repeatBlock({ phrases, beats, sungEnd: 49.5, total: 60, target: 60 }), null, "no breath known: nothing safe to cut at");
  const b = m.repeatBlock({ phrases, beats, sungEnd: 49.5, total: 60, target: 60, breaths: [4, 8.3, 18.3, 26, 35.5, 39.8, 41.8, 45, 46.3] })!;
  assert.ok(b && b.beats % 4 === 0);
  assert.ok(b.from > 39 && b.to >= 49.5 && 49.5 + (b.to - b.from) <= 59.5, `${b.from.toFixed(1)}–${b.to.toFixed(1)}`);
  const p = read("app/lib/music-video-pipeline.server.ts");
  assert.ok(p.includes("if (!sung || !sung.length || (sung.length < 2 && !breaths.length)) return;"));
});
