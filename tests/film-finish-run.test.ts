/* THE FINISH, RUN (app/lib/film-finish.server.ts) — every pass through ffmpeg on a small film made here: five shots in
 * two places (a wordless opening hold, a line, an insert, a line, a wordless reveal ending on the button's blackout),
 * joined the way the render joins them. Each switch alone and all together must come out whole (picture and sound one
 * length, the length expected), and do what it says; with nothing on, nothing is run and the file is untouched. Run on
 * the ffmpeg on PATH and on the app's own ffmpeg-static when it is installed (an older one, nearer production's 5.1). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { finishFilm, guardTakeCut, pauseCutJumps, gradeCube, roomToneArgsFor, type FinishDeps } from "../app/lib/film-finish.server.ts";
import { rateOf, roomToneFor, type FilmFinish, type ShotFinish } from "../app/lib/film-finish.ts";
import { buttonArgs, roomToneArgs } from "../app/lib/acted-grammar.ts";
import { joinCheck, joinGraph } from "../app/lib/acted-staging.ts";

const root = path.join(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");
const FONT = path.join(root, "public", "fonts", "Poppins-Bold.ttf");
const ok = (bin: string) => spawnSync(bin, ["-version"], { encoding: "utf8" }).status === 0;
const ffprobeOk = ok("ffprobe");
const BINS = [ok("ffmpeg") ? "ffmpeg" : "", path.join(root, "node_modules", "ffmpeg-static", process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg")].filter((b) => b && (b === "ffmpeg" || (fs.existsSync(b) && ok(b))));
const skip = !ffprobeOk || !BINS.length;

const probe = (file: string, args: string[]): { streams?: Array<Record<string, unknown>> } => { try { return JSON.parse(spawnSync("ffprobe", ["-v", "error", ...args, "-of", "json", file], { encoding: "utf8" }).stdout || "{}"); } catch { return {}; } };
function depsFor(bin: string, dir: string, calls: string[][] = []): FinishDeps {
  return {
    run: (args) => new Promise((res) => {
      calls.push(args);
      const p = spawn(bin, ["-hide_banner", ...args], { stdio: ["ignore", "ignore", "pipe"] });
      let err = "";
      p.stderr.on("data", (c: Buffer) => { err += c.toString(); if (err.length > 65536) err = err.slice(-32768); });
      p.on("close", (code) => res({ status: code ?? -1, stderr: err }));
    }),
    streams: (file) => {
      const s = probe(file, ["-show_entries", "stream=codec_type,duration"]).streams || [];
      const len = (k: string) => { const x = s.find((y) => y.codec_type === k); if (!x) return null; const d = parseFloat(String(x.duration)); return d > 0 ? d : NaN; };
      return { video: len("video"), audio: len("audio") };
    },
    pictureFrames: (file) => Math.max(1, Math.round(parseFloat(String(probe(file, ["-select_streams", "v:0", "-show_entries", "stream=duration"]).streams?.[0]?.duration)) * 30)),
    size: (file) => { const v = probe(file, ["-select_streams", "v:0", "-show_entries", "stream=width,height"]).streams?.[0]; return v?.width ? { width: Number(v.width), height: Number(v.height) } : null; },
    rate: (file) => rateOf(String(probe(file, ["-select_streams", "v:0", "-show_entries", "stream=r_frame_rate"]).streams?.[0]?.r_frame_rate ?? "")),
    font: async () => FONT,
    dir: path.join(dir, "grade"),
  };
}
const ff = (bin: string, args: string[]) => { const r = spawnSync(bin, ["-v", "error", "-y", ...args], { encoding: "utf8" }); assert.equal(r.status, 0, r.stderr.slice(-600)); };
const measure = (bin: string, file: string, af: string) => spawnSync(bin, ["-hide_banner", "-nostats", "-i", file, "-vn", "-af", af, "-f", "null", "-"], { encoding: "utf8" }).stderr;
const holesIn = (bin: string, file: string, upTo: number) => [...measure(bin, file, "silencedetect=n=-60dB:d=0.02").matchAll(/silence_end:\s*([\d.]+)/g)].map((m) => Number(m[1])).filter((t) => t < upTo);
const sha = (f: string) => crypto.createHash("sha1").update(fs.readFileSync(f)).digest("hex");

/** A take: `pic` a lavfi picture, `secs` long at 24 fps; its sound a low room plus, where given, a "line" (a tone in the
 *  speech band) — and, like a take whose sound ends early, `soundShort` seconds shorter than its picture. */
function take(bin: string, file: string, o: { pic: string; secs: number; line?: [number, number]; soundShort?: number }) {
  const a = (o.secs - (o.soundShort || 0)).toFixed(3);
  const line = o.line ? `+0.25*sin(2*PI*700*t)*between(t,${o.line[0]},${o.line[1]})` : "";
  ff(bin, ["-f", "lavfi", "-i", `${o.pic}=s=320x180:r=24:d=${o.secs}`, "-f", "lavfi", "-i", `aevalsrc=exprs='0.004*sin(2*PI*90*t)${line}|0.004*sin(2*PI*90*t)${line}':s=44100:d=${a}`, "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k", file]);
}

/** The small film, made as the render makes one: room tone to the picture, the button on the last shot, the join. */
function makeFilm(bin: string, dir: string) {
  const d = depsFor(bin, dir);
  const raw = [
    { pic: "testsrc2", secs: 6, soundShort: 0.1 },                 // 1 the station: a wordless opening hold
    { pic: "testsrc", secs: 3, line: [0.4, 2.1] as [number, number], soundShort: 0.08 }, // 2 the station: a line
    { pic: "smptebars", secs: 2.5 },                                // 3 room nine: an insert
    { pic: "rgbtestsrc", secs: 3, line: [0.5, 1.9] as [number, number], soundShort: 0.1 }, // 4 room nine: a line
    { pic: "smptehdbars", secs: 3.5 },                              // 5 room nine: the reveal
  ];
  const clips = raw.map((r, i) => {
    const f = path.join(dir, `take${i}.mp4`); take(bin, f, r);
    const t = path.join(dir, `take${i}-rt.mp4`);
    ff(bin, roomToneFor({ input: f, output: t, seconds: d.pictureFrames(f) / 30 }, {}).slice(1));
    return t;
  });
  const last = clips[4], btn = last.replace(".mp4", "-btn.mp4");
  ff(bin, buttonArgs({ input: last, output: btn, seconds: d.streams(last).video!, encode: ["-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k"] })!.slice(1));
  clips[4] = btn;
  const seams = ["soft", "soft", "hard", "hard", "hard"] as const;
  const plan = joinGraph({ frames: clips.map((c) => d.pictureFrames(c)), seams, prep: "scale=320:180,setsar=1,fps=30", silent: clips.map(() => false), hold: 3 });
  const film = path.join(dir, "film.mp4");
  ff(bin, [...clips.flatMap((c) => ["-i", c]), "-filter_complex", plan.graph, "-map", "[vc]", "-map", "[ac]", "-c:v", "libx264", "-preset", "ultrafast", "-crf", "18", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", film]);
  return { film, clips, frames: plan.frames, hard: new Set([2, 3, 4]), soft: new Set<number>() };
}
const SHOTS: ShotFinish[] = [{ place: 0, beat: "hold", wordless: true }, { place: 0 }, { place: 1, beat: "insert", wordless: true }, { place: 1 }, { place: 1, wordless: true }];
const BASE: FilmFinish = { v: 1, grade: null, halation: false, score: false, bed: false, titles: false, split: false, fps24: false, places: ["hall", "room"], title: "The Note Under Nine", billing: ["Valentina", "Jamal"] };

for (const bin of BINS) {
  const who = bin === "ffmpeg" ? "ffmpeg on PATH" : "ffmpeg-static";
  test(`EVERY PASS RUNS (${who}): each switch alone and all together come out whole, and do what they say`, { skip }, async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "finish-run-"));
    try {
      const made = makeFilm(bin, dir);
      const secs = made.frames / 30;
      assert.equal(holesIn(bin, made.film, secs - 1).length, 0, "the room tone ran each shot's picture: no hole at any cut");
      const finishOn = async (name: string, f: Partial<FilmFinish>, captions = false) => {
        const out = path.join(dir, `${name}.mp4`);
        fs.copyFileSync(made.film, out);
        const d = depsFor(bin, dir);
        const frames = await finishFilm(out, { finish: { ...BASE, ...f }, shots: SHOTS }, { clips: made.clips, hard: made.hard, soft: made.soft, frames: made.frames, captions }, d);
        const st = d.streams(out);
        assert.ok(joinCheck({ ...st, frames }).ok, `${name}: whole — ${JSON.stringify(st)} against ${frames} frames`);
        return { out, frames, d };
      };

      // nothing on: nothing is run, the file untouched
      const calls: string[][] = [];
      const before = sha(made.film);
      assert.equal(await finishFilm(made.film, null, { clips: made.clips, frames: made.frames }, depsFor(bin, dir, calls)), made.frames);
      assert.equal(calls.length, 0);
      assert.equal(sha(made.film), before);

      // the grade: the .cube written once, the film tagged BT.709, the blackout still true black
      const normal = await finishOn("normal", { grade: "normal" });
      assert.equal(normal.frames, made.frames);
      assert.ok(fs.existsSync(path.join(dir, "grade", "night-v2-1-0_5.cube")));
      assert.match(spawnSync("ffprobe", ["-v", "error", "-show_entries", "stream=color_space,color_primaries,color_transfer", "-of", "csv=p=0", normal.out], { encoding: "utf8" }).stdout, /bt709,bt709,bt709/);
      const lastY = Number(/YAVG=([\d.]+)/.exec(spawnSync(bin, ["-hide_banner", "-nostats", "-sseof", "-0.2", "-i", normal.out, "-frames:v", "1", "-vf", "signalstats,metadata=print", "-f", "null", "-"], { encoding: "utf8" }).stderr)![1]);
      assert.ok(lastY <= 16.5, `the blackout stays Y 16 (${lastY})`);
      await finishOn("strong", { grade: "strong", halation: true });

      // the titles: the end card makes the film 3.5 s… no — 2.5 s longer (a film under 30 s), silent
      const titled = await finishOn("titles", { titles: true });
      assert.equal(titled.frames, made.frames + 75);
      const cardMax = Number(/YMAX=([\d.]+)/.exec(spawnSync(bin, ["-hide_banner", "-nostats", "-ss", (secs + 1.25).toFixed(2), "-i", titled.out, "-frames:v", "1", "-vf", "signalstats,metadata=print", "-f", "null", "-"], { encoding: "utf8" }).stderr)![1]);
      assert.ok(cardMax > 200, "the card has its words on it");

      // 24 fps: the picture is 24 frames a second and the film as long as it was
      const p24 = await finishOn("fps24", { fps24: true });
      assert.equal(probe(p24.out, ["-select_streams", "v:0", "-show_entries", "stream=r_frame_rate"]).streams?.[0]?.r_frame_rate, "24/1");
      // …but not when one shot was made at 30 (an avatar shot): it would lose a real frame in five — the film stays at 30
      const mixed = path.join(dir, "fps24-mixed.mp4"); fs.copyFileSync(made.film, mixed);
      const d30 = { ...depsFor(bin, dir), rate: (f: string) => (f === made.clips[3] ? 30 : 24) };
      const mixedF = { finish: { ...BASE, fps24: true }, shots: SHOTS };
      const before30 = sha(mixed);
      assert.equal(await finishFilm(mixed, mixedF, { clips: made.clips, hard: made.hard, soft: made.soft, frames: made.frames }, d30), made.frames);
      assert.equal(sha(mixed), before30, "nothing else asked: the film untouched");
      assert.equal(mixedF.finish.fps24, false, "and it keeps no 24p as its finish");

      // splits: an L into the insert and into the reveal, a J out of the insert — the film shorter by what they took
      const split = await finishOn("split", { split: true });
      assert.ok(split.frames < made.frames && made.frames - split.frames <= 45, `split: ${made.frames} → ${split.frames}`);
      const captioned = await finishOn("split-captioned", { split: true }, true);
      assert.equal(captioned.frames, made.frames, "a captioned film gets no splits");

      // the bed: no hole anywhere before the blackout, stereo, at the catalogue's loudness
      const bed = await finishOn("bed", { bed: true });
      assert.equal(holesIn(bin, bed.out, secs - 1.2).length, 0);
      const bedI = Number(/I:\s*(-?[\d.]+) LUFS/.exec(measure(bin, bed.out, "ebur128").split("Summary")[1])![1]);
      assert.ok(Math.abs(bedI - -16) < 1.5, `bed master ${bedI}`);

      // the score: −14 at most, peaks under −1.5 dBTP-ish
      const score = await finishOn("score", { bed: true, score: true });
      const sum = measure(bin, score.out, "ebur128=peak=true").split("Summary")[1];
      const I = Number(/I:\s*(-?[\d.]+) LUFS/.exec(sum)![1]), TP = Number(/Peak:\s*(-?[\d.]+) dBFS/.exec(sum)![1]);
      assert.ok(I <= -13.5 && I >= -16, `score master ${I} LUFS`);
      assert.ok(TP <= -1.2, `true peak ${TP}`);

      // the master's second try (the limiter took some back) goes to a file of its own: when it fails, the first is kept
      const second = path.join(dir, "second.mp4"); fs.copyFileSync(made.film, second);
      let masters = 0, fakedShort = false;
      const base2 = depsFor(bin, dir);
      const d2: FinishDeps = { ...base2, run: async (args) => {
        if (args.some((a) => a.includes("alimiter"))) { masters++; if (masters === 2) return { status: 1, stderr: "the second master failed" }; }
        const r = await base2.run(args);
        // (the first master's loudness reads 3 LU short, so a second try is made)
        if (!fakedShort && args.includes("ebur128=peak=true") && args.some((a) => /-fins\.mp4$/.test(a))) { fakedShort = true; return { status: r.status, stderr: `${r.stderr}\n  Integrated loudness:\n    I:         -17.0 LUFS\n` }; }
        return r;
      } };
      const secondF = { finish: { ...BASE, bed: true }, shots: SHOTS };
      const sf = await finishFilm(second, secondF, { clips: made.clips, hard: made.hard, soft: made.soft, frames: made.frames }, d2);
      assert.equal(masters, 2, "a second master was tried");
      assert.ok(joinCheck({ ...d2.streams(second), frames: sf }).ok, "the first master is the film");
      assert.equal(holesIn(bin, second, secs - 1.2).length, 0, "with its bed");
      assert.equal(secondF.finish.bed, true);

      // all together — and every beat of the job beaten around each pass
      let beats = 0;
      const allOut = path.join(dir, "all.mp4"); fs.copyFileSync(made.film, allOut);
      const allF = { finish: { ...BASE, grade: "normal" as const, titles: true, fps24: true, split: true, bed: true, score: true }, shots: SHOTS };
      const allFrames = await finishFilm(allOut, allF, { clips: made.clips, hard: made.hard, soft: made.soft, frames: made.frames, beat: () => { beats++; } }, depsFor(bin, dir));
      assert.ok(joinCheck({ ...depsFor(bin, dir).streams(allOut), frames: allFrames }).ok);
      assert.ok(allFrames > split.frames, "the card and the splits both");
      assert.ok(beats >= 4, `the job's heartbeat around each pass (${beats})`);
      assert.deepEqual([allF.finish.grade, allF.finish.titles, allF.finish.fps24, allF.finish.split, allF.finish.bed, allF.finish.score], ["normal", true, true, true, true, true], "every part applied, and kept as applied");
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  });

  test(`A GRADE THAT FAILS never fails the film (${who}): tried once without it, else the film left as it was`, { skip }, async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "finish-grade-"));
    try {
      const made = makeFilm(bin, dir);
      const failing = (d: FinishDeps): FinishDeps => ({ ...d, run: (args) => (args.some((a) => a.includes("lut3d")) ? Promise.resolve({ status: 1, stderr: "no such cube" }) : d.run(args)) });
      // the grade alone: the film is left exactly as it was
      const a = path.join(dir, "a.mp4"); fs.copyFileSync(made.film, a);
      const before = sha(a);
      assert.equal(await finishFilm(a, { finish: { ...BASE, grade: "normal" }, shots: SHOTS }, { clips: made.clips, hard: made.hard, frames: made.frames }, failing(depsFor(bin, dir))), made.frames);
      assert.equal(sha(a), before);
      // the grade with titles: the titles are made without it — and the film keeps titles, no look, as its finish
      const b = path.join(dir, "b.mp4"); fs.copyFileSync(made.film, b);
      const bF = { finish: { ...BASE, grade: "normal" as const, titles: true }, shots: SHOTS };
      const frames = await finishFilm(b, bF, { clips: made.clips, hard: made.hard, frames: made.frames }, failing(depsFor(bin, dir)));
      assert.equal(frames, made.frames + 75);
      assert.equal(bF.finish.grade, null, "a look that failed is not kept: a later trim never puts it on");
      assert.equal(bF.finish.titles, true);
      // a pass the runner STOPPED at its ten minutes is not run a second time without the look
      const c = path.join(dir, "c.mp4"); fs.copyFileSync(made.film, c);
      let passes = 0;
      const base = depsFor(bin, dir);
      const stopping: FinishDeps = { ...base, run: (args) => { if (args.includes("-filter_complex") && args.some((a) => a.includes("lut3d") || a.includes("drawtext"))) { passes++; return Promise.resolve({ status: -1, stderr: "\n[ugc:assemble] ffmpeg killed after 10 min (wedged)" }); } return base.run(args); } };
      const cBefore = sha(c);
      assert.equal(await finishFilm(c, { finish: { ...BASE, grade: "normal", titles: true }, shots: SHOTS }, { clips: made.clips, hard: made.hard, frames: made.frames }, stopping), made.frames);
      assert.equal(passes, 1, "one pass, not two");
      assert.equal(sha(c), cBefore, "the film left as it was joined");
      // a stale or broken .cube of the right name is written again, never trusted
      const gdir = path.join(dir, "grade2"); fs.mkdirSync(gdir, { recursive: true });
      const stale = path.join(gdir, "night-v2-1-0_5.cube");
      fs.writeFileSync(stale, `TITLE "broken"\n${"0 0 0\n".repeat(120_000)}`);
      assert.equal(gradeCube("normal", gdir), stale);
      assert.ok(fs.readFileSync(stale, "utf8").startsWith('TITLE "night-v2-1"'), "rewritten from nightCube");
      // a .cube that cannot be written anywhere (its folder and the OS temp folder both under a FILE): no grade, the film as it was
      const blocker = path.join(dir, "not-a-folder"); fs.writeFileSync(blocker, "x");
      const saved = { TEMP: process.env.TEMP, TMP: process.env.TMP, TMPDIR: process.env.TMPDIR };
      const e = path.join(dir, "e.mp4"); fs.copyFileSync(made.film, e);
      const eBefore = sha(e);
      try {
        for (const k of ["TEMP", "TMP", "TMPDIR"]) process.env[k] = path.join(blocker, "tmp");
        assert.equal(gradeCube("normal", path.join(blocker, "grade")), null);
        const eF = { finish: { ...BASE, grade: "normal" as const }, shots: SHOTS };
        assert.equal(await finishFilm(e, eF, { clips: made.clips, hard: made.hard, frames: made.frames }, { ...depsFor(bin, dir), dir: path.join(blocker, "grade") }), made.frames);
        assert.equal(eF.finish.grade, null);
      } finally { for (const [k, v] of Object.entries(saved)) { if (v === undefined) delete process.env[k]; else process.env[k] = v; } }
      assert.equal(sha(e), eBefore, "no look, and nothing else asked: untouched");
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  });

  test(`THE CUT GUARD (${who}): a take's own cut near its head is cut off — never through a word; a pause cut across a jump is not made`, { skip }, async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "finish-guard-"));
    try {
      const d = depsFor(bin, dir);
      // a take that cuts away 0.5 s in, as the engine's do: one still picture, then another of the same brightness (a
      // change of light is not a cut — take.ts → CUT_LIGHT — and a camera swung fast is several unlike frames, not one)
      const cutTake = (name: string, line: string) => {
        const f = path.join(dir, `${name}.mp4`);
        ff(bin, ["-f", "lavfi", "-i", "color=c=0x707070:s=320x180:r=24:d=0.5,drawbox=x=20:y=20:w=120:h=120:color=white:t=fill", "-f", "lavfi", "-i", "color=c=0x707070:s=320x180:r=24:d=3,drawbox=x=180:y=40:w=120:h=120:color=white:t=fill", "-f", "lavfi", "-i", `aevalsrc=exprs='0.004*sin(2*PI*90*t)${line}':s=44100:d=3.5`, "-filter_complex", "[0:v][1:v]concat=n=2:v=1:a=0[v]", "-map", "[v]", "-map", "2:a", "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p", "-c:a", "aac", f]);
        return f;
      };
      const plain = cutTake("cut", "");
      let headCut = 0;
      const got = await guardTakeCut(plain, { shot: 2, onHeadCut: () => { headCut++; } }, d);
      assert.notEqual(got, plain);
      assert.ok(Math.abs(d.streams(got).video! - 3) < 0.05, `trimmed to the side that holds the shot: ${d.streams(got).video}`);
      assert.equal(headCut, 1, "the caller is told its head went (a continuing shot is then joined by a straight cut)");
      const worded = cutTake("worded", "+0.25*sin(2*PI*700*t)*between(t,0.2,0.9)");
      assert.equal(await guardTakeCut(worded, { shot: 3 }, d), worded, "a word is said across it: kept");
      // a SOFT word, as a take is before levelling: under the levelled film's threshold as it is, heard once lifted
      const soft = cutTake("soft", "+0.02*sin(2*PI*700*t)*between(t,0.2,0.9)");
      assert.equal(await guardTakeCut(soft, { shot: 3 }, d), soft, "a soft word across it: kept");
      assert.equal(await guardTakeCut(plain, { shot: 2, keepHead: true }, d), plain, "a shot that opens on a sound keeps its head");
      // its words cannot be read (the speech band, or its loudness): taken for words — kept
      const deaf: FinishDeps = { ...d, run: (args) => (args.includes("s16le") ? Promise.resolve({ status: 1, stderr: "no" }) : d.run(args)) };
      assert.equal(await guardTakeCut(plain, { shot: 2 }, deaf), plain, "the speech band unread: kept");
      const numb: FinishDeps = { ...d, run: (args) => (args.includes("ebur128=peak=true") ? Promise.resolve({ status: 1, stderr: "" }) : d.run(args)) };
      assert.equal(await guardTakeCut(plain, { shot: 2 }, numb), plain, "its loudness unread: kept");
      // a FIGURE POPPING IN in a shot's last second (a fifth of the picture, the light steady): no change of angle — it stays
      const pop = path.join(dir, "pop.mp4");
      ff(bin, ["-f", "lavfi", "-i", "color=c=0x707070:s=320x180:r=24:d=2.6", "-f", "lavfi", "-i", "color=c=0x707070:s=320x180:r=24:d=0.9,drawbox=x=200:y=40:w=50:h=100:color=black:t=fill,drawbox=x=250:y=40:w=50:h=100:color=0xE0E0E0:t=fill", "-f", "lavfi", "-i", "aevalsrc=exprs='0.004*sin(2*PI*90*t)':s=44100:d=3.5", "-filter_complex", "[0:v][1:v]concat=n=2:v=1:a=0[v]", "-map", "[v]", "-map", "2:a", "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p", "-c:a", "aac", pop]);
      assert.equal(await guardTakeCut(pop, { shot: 4 }, d), pop, "a pop-in is not a cut to trim at");
      // the film's LAST shot keeps its tail (its last scare; its blackout) — and a drawn or sung film's take is left alone
      const tailCut = path.join(dir, "tailcut.mp4");
      ff(bin, ["-i", plain, "-vf", "reverse", "-af", "areverse", "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p", "-c:a", "aac", tailCut]);
      assert.notEqual(await guardTakeCut(tailCut, { shot: 5 }, d), tailCut, "a cut 0.5 s before its end is trimmed…");
      assert.equal(await guardTakeCut(tailCut, { shot: 5, last: true }, d), tailCut, "…but not on the film's last shot");
      const skipped: string[][] = [];
      assert.equal(await guardTakeCut(plain, { shot: 2, skip: true }, depsFor(bin, dir, skipped)), plain);
      assert.equal(skipped.length, 0, "a drawn or sung film's take: not even looked at");
      const calls: string[][] = [];
      process.env.FILM_CUT_GUARD = "off";
      try {
        assert.equal(await guardTakeCut(plain, { shot: 2 }, depsFor(bin, dir, calls)), plain);
        assert.equal(await pauseCutJumps(plain, 1, 1, depsFor(bin, dir, calls)), false);
        assert.equal(calls.length, 0, "off: nothing is even looked at");
      } finally { delete process.env.FILM_CUT_GUARD; }
      // the room tone the render lays: off = roomToneArgs and nothing probed; a picture that cannot be read = roomToneArgs
      const probed: string[] = [];
      const counting: FinishDeps = { ...d, pictureFrames: (f) => { probed.push(f); return d.pictureFrames(f); } };
      process.env.FILM_TONE_FULL = "off";
      try { assert.deepEqual(await roomToneArgsFor({ input: plain, output: "o.mp4" }, counting), roomToneArgs({ input: plain, output: "o.mp4" })); }
      finally { delete process.env.FILM_TONE_FULL; }
      assert.equal(probed.length, 0, "off: not even probed");
      assert.deepEqual(await roomToneArgsFor({ input: plain, output: "o.mp4" }, { ...d, pictureFrames: () => { throw new Error("unreadable"); } }), roomToneArgs({ input: plain, output: "o.mp4" }), "unreadable: the tone the old way");
      assert.match((await roomToneArgsFor({ input: plain, output: "o.mp4" }, d)).join(" "), /duration=3\.5\d+.*duration=longest/, "on: to the picture");
      // a take whose exposure jumps at 1.0 s
      const step = path.join(dir, "step.mp4");
      ff(bin, ["-f", "lavfi", "-i", "color=c=0x505050:s=320x180:r=24:d=1", "-f", "lavfi", "-i", "color=c=0x606060:s=320x180:r=24:d=2", "-filter_complex", "[0:v][1:v]concat=n=2:v=1:a=0[v]", "-map", "[v]", "-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p", step]);
      assert.equal(await pauseCutJumps(step, 1.0, 1.0, d), true);
      assert.equal(await pauseCutJumps(step, 2.0, 2.4, d), false);
    } finally { fs.rmSync(dir, { recursive: true, force: true }); }
  });
}
