/* THE SHOT GATE · S2 — THE GATE AT WORK (app/lib/shot-gate.server.ts; SHOT_GATE). The twelfth film, "The Pillow's Secret"
 * (2026-12-05), shipped the patient back in an EMPTY bed (seed12 is seed01, byte for byte), time running backwards (shot 2 opened
 * where shot 1 began), a 3.83 s frozen tableau (shot 5), a stranger walking through (shots 6, 9), a look into the lens and grins.
 * Run here on scripted reads (a fake vision that answers per frame) and on the local ffmpeg, with the film's own pictures cut to
 * 640 px (tests/fixtures/gate) and takes made with lavfi: off touches nothing; the free checks (SAME-SEED, STATE, REWIND, FREEZE,
 * LETTERBOX); the skeptic's shot-2 trace ends in R-REWIND or a FLAG, never the place's own picture; a confirmed grin buys ONE
 * retake and the better take is put IN PLACE through a .gate.tmp (a copy that fails half way leaves the film's take as it was); an
 * unconfirmed YES spends nothing; COUNT needs two frames; the budget; a restart never buys twice; reads are cut off, the breaker
 * stops them, two tripped shots leave only the stills read, and read time counts in the time guard; a change picture is drawn
 * once more before it is dropped; G4 cuts the frames of the take the film keeps and stamps what it hands on with the moment the
 * shot ENDS in; record mode changes nothing; every entry point hands the shot back as it came when something throws. */
import test, { after } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { figureByLook, holdSaid, returnStatePicture } from "../app/lib/acted-picture.ts";
import { momentAt, sheetOf, stateAfter, type SheetScene, type ShotSheet } from "../app/lib/shot-sheet.ts";
import { GATE_ASK, GATE_CONFIRM_MODEL, GATE_REC_ASK, gateCkOf, type StillKind } from "../app/lib/shot-gate.ts";
import { barsCropArgs, barsOf, countFirst, freezeCutArgs, freezeKeep, makeShotGate, urlKey, type ShotGateDeps, type Talked } from "../app/lib/shot-gate.server.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "..");
const FX = path.join(here, "fixtures", "gate");
const fx = (n: string) => path.join(FX, n);
const TWELFTH = JSON.parse(fs.readFileSync(path.join(here, "fixtures", "twelfth-script.json"), "utf8")) as SheetScene[];
const PAIR = ["VALENTINA", "JAMAL"];
const FIG = "THE OLD PATIENT IN BED NINE";
const LOOK = "an elderly woman, thin and silver-haired, lying rigid in a hospital gown, her eyes never blinking as she stares at the dark corner of her room";
const CAST = ["VALENTINA, a glamorous Latina woman in her late twenties with voluminous dark waves", "JAMAL, a magnetic Black man in his early thirties", `${FIG}, ${LOOK}`];
/** the twelfth film's sheet, its place reads left to the gate (it reads the board's picture of each place itself) */
const twelfth = (): ShotSheet => sheetOf({ scenes: TWELFTH, figure: { who: FIG, look: LOOK }, names: PAIR, cast: CAST, restraint: true, photographed: true });

/* ---- ffmpeg (the local one) ---- */
const ok = (bin: string) => { try { return spawnSync(bin, ["-version"], { encoding: "utf8" }).status === 0; } catch { return false; } };
const STATIC = path.join(root, "node_modules", "ffmpeg-static", process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg");
const FF = ok("ffmpeg") ? "ffmpeg" : fs.existsSync(STATIC) && ok(STATIC) ? STATIC : "";
const skip = !FF || !ok("ffprobe");
const run = (args: string[]) => new Promise<{ status: number; stderr: string }>((res) => {
  const p = spawn(FF, args, { stdio: ["ignore", "ignore", "pipe"] });
  let err = "";
  p.stderr.on("data", (c: Buffer) => { err += c.toString(); if (err.length > 400_000) err = err.slice(-200_000); });
  p.on("close", (code) => res({ status: code ?? -1, stderr: err }));
  p.on("error", (e) => res({ status: -1, stderr: String(e) }));
});
const probe = (file: string, args: string[]): string => spawnSync("ffprobe", ["-v", "error", ...args, "-of", "csv=p=0", file], { encoding: "utf8" }).stdout.trim();
const seconds = (file: string): number => parseFloat(probe(file, ["-show_entries", "format=duration"])) || 0;
const streamSecs = (file: string, kind: "v" | "a"): number => parseFloat(probe(file, ["-select_streams", `${kind}:0`, "-show_entries", "stream=duration"])) || 0;
const hasAudio = (file: string): boolean => /audio/.test(probe(file, ["-select_streams", "a", "-show_entries", "stream=codec_type"]));
const sizeOf = (file: string): string => probe(file, ["-select_streams", "v:0", "-show_entries", "stream=width,height"]).replace(",", "x");
const ff = (args: string[]) => { const r = spawnSync(FF, ["-v", "error", "-y", ...args], { encoding: "utf8" }); assert.equal(r.status, 0, (r.stderr || "").slice(-600)); };
const md5 = (f: string) => crypto.createHash("md5").update(fs.readFileSync(f)).digest("hex");
const made: string[] = [];
const tmpDir = (tag: string) => { const d = fs.mkdtempSync(path.join(os.tmpdir(), `gate-${tag}-`)); made.push(d); return d; };
after(() => { for (const d of made) { try { fs.rmSync(d, { recursive: true, force: true }); } catch { /* best effort */ } } });
/** a take: `pic` a lavfi picture, `secs` long at 24 fps, a continuous tone under it; `freeze` [first, last] frames frozen;
 *  `bars` px of black top and bottom; `then` a second picture for the second half */
function clip(file: string, o: { pic?: string; secs?: number; size?: string; freeze?: [number, number]; bars?: number; then?: string } = {}): string {
  const secs = o.secs ?? 3, size = o.size ?? "320x180";
  const [w, h] = size.split("x").map(Number);
  const audio = ["-f", "lavfi", "-i", `sine=frequency=440:sample_rate=44100:duration=${secs}`];
  const enc = ["-c:v", "libx264", "-preset", "ultrafast", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "128k", file];
  if (o.then) ff(["-f", "lavfi", "-i", `${o.pic ?? "smptebars"}=s=${size}:r=24:d=${secs / 2}`, "-f", "lavfi", "-i", `${o.then}=s=${size}:r=24:d=${secs / 2}`, ...audio, "-filter_complex", "[0:v][1:v]concat=n=2:v=1:a=0[v]", "-map", "[v]", "-map", "2:a", ...enc]);
  else if (o.freeze) ff(["-f", "lavfi", "-i", `${o.pic ?? "testsrc2"}=s=${size}:r=24:d=${secs}`, ...audio, "-filter_complex", `[0:v]split[a][b];[a][b]freezeframes=first=${o.freeze[0]}:last=${o.freeze[1]}:replace=${o.freeze[0]}[v]`, "-map", "[v]", "-map", "1:a", ...enc]);
  else if (o.bars) ff(["-f", "lavfi", "-i", `${o.pic ?? "testsrc2"}=s=${w}x${h - 2 * o.bars}:r=24:d=${secs}`, ...audio, "-vf", `pad=${w}:${h}:0:${o.bars}:black`, "-map", "0:v", "-map", "1:a", ...enc]);
  else ff(["-f", "lavfi", "-i", `${o.pic ?? "testsrc2"}=s=${size}:r=24:d=${secs}`, ...audio, "-map", "0:v", "-map", "1:a", ...enc]);
  return file;
}

/* ---- the scripted reads ---- */
type Ask = { q: string; file: string; base: string; model: string; sonnet: boolean; take: { shot: number; k: number; f: number } | null };
type Script = (a: Ask) => string | undefined | Promise<string | undefined>;
const DEFAULT: Record<string, string> = { smile: "NO", lens: "NO", count: "2", bed: "NO", clocks: "1", time: "NONE", door: "NONE", hand: "NO", newThing: "NO", wear: "YES", present: "YES", other: "NO" };
function qOf(ask: string): string {
  for (const [q, v] of Object.entries(GATE_ASK)) if (v === ask) return q;
  for (const q of ["clocks", "time", "door", "hand", "newThing"] as const) if (GATE_REC_ASK[q] === ask) return q;
  if (ask.startsWith("This is ONE frame of a film. Look only at")) return "wear";
  if (ask.includes("Faces aside")) return "present";
  return "other";
}
function reader(script: Script = () => undefined, calls: Ask[] = []) {
  return async (ask: string, file: string, model: string): Promise<string> => {
    const m = /[\\/]s(\d+)-t(\d+)[\\/]f(\d+)\.jpg$/.exec(file);
    const a: Ask = { q: qOf(ask), file, base: path.basename(file), model, sonnet: model === GATE_CONFIRM_MODEL, take: m ? { shot: +m[1], k: +m[2], f: +m[3] - 1 } : null };
    calls.push(a);
    return (await script(a)) ?? DEFAULT[a.q] ?? "NO";
  };
}
/** a read in a 529 storm: anthropicVision's 90 s of tries, then an error — the gate's own timeout cuts it off long before */
const hang529 = (): Promise<never> => new Promise<never>((_res, rej) => { const t = setTimeout(() => rej(new Error("90 s, then a 529")), 90_000); t.unref(); });
/** the board's picture of room nine (seed01, and seed12 — the same bytes) holds the two and the patient lying in her bed */
const roomNine: Script = (a) => (/^seed(01|12)-/.test(a.base) ? (a.q === "count" ? "3" : a.q === "bed" ? "YES" : undefined) : undefined);
const whoSeen = (lost: RegExp = /^shot01-last/): NonNullable<ShotGateDeps["whoSeen"]> => async (u, figure) => {
  const b = path.basename(String(u));
  return figure ? { both: true, figure: /^seed(01|12)/.test(b) } : { both: !lost.test(b), figure: null };
};

/** A gate on the twelfth film, every outside piece a fake or the local ffmpeg; what it wrote is kept to look at. */
function rig(o: { script?: Script; over?: Partial<ShotGateDeps>; looks?: Array<Record<string, string> | null> } = {}) {
  const dir = tmpDir("rig");
  const looks: Array<Record<string, string> | null> = o.looks ?? [];
  const notes: Array<[number, string, string]> = [];
  const cks: Array<Record<string, unknown>> = [];
  const logs: string[] = [];
  const calls: Ask[] = [];
  const draws: Array<{ prompt: string; images: string[] }> = [];
  const deps: ShotGateDeps = {
    jobId: "job1", sheet: twelfth(), mode: "on", dir,
    status: { smile: "gate", lens: "gate", count: "gate", bed: "gate" },
    keptOnJob: async () => undefined,
    ckpt: async (p) => { cks.push(p); },
    lookNote: (i, k, s) => { notes.push([i, k, s]); looks[i] = { ...(looks[i] || {}), [k]: s }; },
    shotLooks: looks,
    whoSeen: whoSeen(),
    faceFor: (n) => `face-${n}.jpg`,
    bibleFor: (n) => `${n}, one of the two nurses`,
    read: reader((a) => o.script?.(a) ?? roomNine(a), calls),
    run, seconds, hasAudio,
    download: async (url, file) => { fs.copyFileSync(url, file); },
    guard: async (c) => c,
    chainVoice: async (c) => { const out = c.replace(/\.mp4$/, "-vo.mp4"); fs.copyFileSync(c, out); return out; },
    log: (l) => { logs.push(l); },
    readTimeoutMs: 10_000,
    ...(o.over || {}),
  };
  const lastCk = () => gateCkOf((cks.filter((c) => typeof c.ckGate === "string").pop() || {}).ckGate);
  return { dir, deps, looks, notes, cks, logs, calls, draws, lastCk };
}
/** a take, set up the way the engine hands it to G3: trimmed (the fake trim fills talked as trimClip does), guarded, maybe voiced */
function takeIn(dir: string, i: number, kind: StillKind, first: string, retake: string, o: { silent?: boolean; voiced?: boolean; prompt?: string; seed?: string; made?: string[]; breath?: boolean } = {}) {
  const dry = path.join(dir, `dry-${i}.mp4`);
  fs.copyFileSync(first, dry);
  const out = o.voiced ? path.join(dir, `out-${i}.mp4`) : dry;
  if (o.voiced) fs.copyFileSync(first, out);
  const talked: Talked = { on: false, first: true };
  const made = o.made ?? [];
  return {
    talked, made,
    take: {
      i, kind, path: out, dry, talked, silent: !!o.silent, secs: 3, prompt: o.prompt ?? "the take's words", seed: o.seed, breath: o.breath,
      chain: o.voiced ? { creature: true } : null,
      make: async (k: number) => { made.push(`gate${k}`); return retake; },
      trim: async (raw: string, opts: { talked: Talked }) => { opts.talked.on = true; opts.talked.held = true; const t = raw.replace(/\.mp4$/, "-tr.mp4"); fs.copyFileSync(raw, t); return t; },
      trimOpts: (_p: string, t: Talked) => ({ talked: t }),
      guardOpts: (p: string) => ({ shot: i + 1, prompt: p }),
    },
  };
}
const gateTmpLeft = (dir: string): string[] => fs.readdirSync(dir).filter((f) => f.endsWith(".gate.tmp"));

/* ════════ the small pure pieces ════════ */

test("a COUNT answer is read only from its first word — Sonnet's list answer is no number (S0: twelfth shot 6 read as 1 where 3 stood)", () => {
  for (const [t, v] of [["3", 3], ["**3**", 3], ["Three.", 3], ["2 people", 2], ["  1", 1], ["none", 0], ["I can see: 1. The man in dark blue scrubs (fore", null], ["I can see the woman and there appears to be a", null], ["There are 4 people", null], ["", null], [null, null], ["21", null]] as Array<[unknown, number | null]>) {
    assert.equal(countFirst(t), v, String(t));
  }
});

test("a picture's key: a /renders file whatever host it came with, no query", () => {
  assert.equal(urlKey("https://app.example/renders/tmf-1.jpg?x=1"), "/renders/tmf-1.jpg");
  assert.equal(urlKey("/renders/tmf-1.jpg"), "/renders/tmf-1.jpg");
  assert.equal(urlKey("https://cdn.example/a/b.jpg#f"), "https://cdn.example/a/b.jpg");
  assert.equal(urlKey(null), "");
});

test("the bars of a take (S0): thin top AND bottom bars of 0.5–2 % are bars, a letterbox of 2 % and more is too; one dark edge or a side never is", () => {
  const f = { w: 1928, h: 1072 };
  // the eleventh film's bars: 16/14 px and 10/8 px of 1072, top and bottom
  assert.ok(barsOf(f, { w: 1928, h: 1072 - 30, x: 0, y: 16 }));
  assert.ok(barsOf(f, { w: 1928, h: 1072 - 18, x: 0, y: 10 }));
  assert.equal(barsOf(f, { w: 1928, h: 1072 - 24, x: 0, y: 24 }), null, "one dark edge (top only) is no bar");
  assert.equal(barsOf(f, { w: 1928 - 140, h: 1072, x: 0, y: 0 }), null, "the eleventh film's shot 4: a dark right edge, no bar");
  assert.equal(barsOf(f, { w: 1928, h: 1072 - 8, x: 0, y: 4 }), null, "4 px is under the least");
  assert.equal(barsOf(f, { w: 1928, h: 1072 - 40, x: 0, y: 30 }), null, "30 and 10: not the same size");
  assert.deepEqual(barsOf({ w: 640, h: 360 }, { w: 640, h: 320, x: 0, y: 20 }), { top: 20, bottom: 20, share: 20 / 360 }, "a letterbox (letterboxCrop's)");
  assert.equal(barsOf({ w: 0, h: 0 }, { w: 1, h: 1, x: 0, y: 0 }), null);
  // (RAISED ON PURPOSE — the owner, 2026-12-06: "millions of films … all realms" — overfit audit §4.6; it was
  //  "crop=iw:ih-20:0:10,…": the height alone was cropped and scaled back, every face stretched tall. The sides go by the same
  //  share, centred: 1244 × 700 is 1280 × 720's shape.)
  assert.ok(barsCropArgs({ input: "a.mp4", output: "b.mp4", frame: { w: 1280, h: 720 }, top: 10, bottom: 10 }).includes("crop=1244:700:18:10,scale=1280:720,setsar=1"));
  assert.ok(Math.abs(1244 / 700 - 1280 / 720) < 0.002, "the picture keeps its shape");
});

test("what of a frozen take is kept: each run cut to 0.5 s, never under 2.5 s of take in all", () => {
  assert.deepEqual(freezeKeep(6, [[1.5, 4.5]]), [[0, 2], [4.5, 6]]);
  // the twelfth film's shot 5: 0.83-2.88 and 2.88-4.67 (one run, merged), a 7 s take
  assert.deepEqual(freezeKeep(7, [[0.83, 2.88], [2.88, 4.67]]), [[0, 1.33], [4.67, 7]]);
  // 0.5 s moving, 3 s frozen, 0.5 s moving: cut to 0.5 would leave 1.5 s — the run keeps 1.5 s, the take 2.5 s
  const kept = freezeKeep(4, [[0.5, 3.5]])!;
  assert.deepEqual(kept, [[0, 2], [3.5, 4]]);
  assert.ok(Math.abs(kept.reduce((t, [a, b]) => t + b - a, 0) - 2.5) < 1e-9);
  assert.equal(freezeKeep(3, [[0.5, 1.0]]), null, "nothing worth cutting");
  assert.equal(freezeKeep(0, [[0, 1]]), null);
  const args = freezeCutArgs({ input: "in.mp4", output: "out.mp4", spans: [[0, 2], [4.5, 6]], audio: true });
  const g = args[args.indexOf("-filter_complex") + 1];
  assert.ok(g.includes("[0:a]atrim=start=0.0000:end=2.0500") && g.includes("acrossfade=d=0.0500"), g);
  assert.ok(!freezeCutArgs({ input: "in.mp4", output: "out.mp4", spans: [[0, 2], [4.5, 6]], audio: false }).includes("[a]"));
});

/* ════════ OFF ════════ */

test("SHOT_GATE=off: nothing is read, written or called — every step hands back what it was given", async () => {
  const touched: string[] = [];
  const spy = (name: string) => (..._a: unknown[]) => { touched.push(name); throw new Error(`${name} was called`); };
  const deps = {
    sheet: twelfth(), env: { SHOT_GATE: "off" },
    keptOnJob: spy("keptOnJob"), ckpt: spy("ckpt"), lookNote: spy("lookNote"), whoSeen: spy("whoSeen"), read: spy("read"), run: spy("run"),
    draw: spy("draw"), download: spy("download"), guard: spy("guard"), chainVoice: spy("chainVoice"), seconds: spy("seconds"), log: spy("log"),
  } as unknown as ShotGateDeps;
  const gate = await makeShotGate(deps);
  assert.equal(gate.mode, "off");
  assert.equal(gate.on, false);
  assert.deepEqual(await gate.still({ i: 11, kind: "return", seed: "/renders/seed12.jpg", master: "/renders/seed01.jpg" }), { seed: "/renders/seed12.jpg", faults: [], flagged: false, via: "" });
  assert.deepEqual(await gate.end({ i: 1, end: "/renders/e.jpg", seed: "/renders/s.jpg", change: true }), { ok: true, end: "/renders/e.jpg", redrawn: false, faults: [] });
  const made: string[] = [];
  const t = await gate.take({ i: 3, kind: "single", path: "/x/out.mp4", dry: "/x/dry.mp4", talked: { on: false }, silent: false, prompt: "p", make: async () => { made.push("x"); return ""; }, trim: async (r: string) => r, trimOpts: () => ({}), guardOpts: () => ({}) });
  assert.deepEqual(t, { path: "/x/out.mp4", kept: "first", faults: [], flagged: false });
  await gate.audit(3, "/x/out.mp4", ["/renders/f.jpg"]);
  assert.equal(gate.summary(), null);
  assert.deepEqual(touched, []);
  assert.deepEqual(made, []);
  // …and a sheet that cannot be made leaves the film as it is today
  const broken = await makeShotGate({ sheet: { get scenes(): never { throw new Error("no script"); } } as unknown as ShotGateDeps["sheet"], mode: "on", log: () => {} });
  assert.equal(broken.mode, "off");
});

/* ════════ G1 — THE START STILL (real ffmpeg on the film's own pictures) ════════ */

test("SAME-SEED and STATE: seed12 is seed01, byte for byte — shot 12 starts on the picture of the place as the story left it, never the board's", { skip }, async () => {
  assert.equal(md5(fx("seed12.jpg")), md5(fx("seed01.jpg")));
  const r = rig({ script: (a) => roomNine(a) ?? (a.base.startsWith("seed02-") && a.q === "count" ? "2" : undefined) });
  const gate = await makeShotGate(r.deps);
  // shot 1 opens on the board's picture of room nine: read once a place, stamped with the place's first moment
  const s1 = await gate.still({ i: 0, kind: "place", seed: fx("seed01.jpg"), master: fx("seed01.jpg"), names: PAIR });
  assert.deepEqual([s1.seed, s1.faults, s1.flagged], [fx("seed01.jpg"), [], false]);
  // shot 12: seed12 under its own name — the same bytes as a picture stamped "in bed", where the sheet has her gone
  const s12 = await gate.still({ i: 11, kind: "return", seed: fx("seed12.jpg"), master: fx("seed01.jpg"), names: PAIR, alts: { placeLeft: "", returnPicAt: fx("seed02.jpg"), master: fx("seed01.jpg") } });
  assert.ok(s12.faults.length === 0 && !s12.flagged, JSON.stringify(s12));
  assert.equal(s12.seed, fx("seed02.jpg"));
  assert.equal(s12.via, "returnPicAt");
  const said = r.looks[11]!.gateStill;
  assert.ok(said.startsWith("return: SAME-SEED (same bytes as a picture stamped in bed)") && said.includes("BED") && said.includes("returnPicAt kept"), said);
  // the board's picture was read once for the place (COUNT, IN BED), never again
  assert.equal(r.calls.filter((c) => c.base.startsWith("seed01-") && !c.sonnet && (c.q === "count" || c.q === "bed")).length, 2);
  assert.ok(r.logs.some((l) => l.includes("GATE — the place's own picture") && l.includes("count 3")), r.logs.join("\n"));
  // …and the board's own picture as shot 12's seed is a STATE fault by its stamp
  const s12b = await gate.still({ i: 11, kind: "place", seed: fx("seed01.jpg"), master: fx("seed01.jpg"), names: PAIR, alts: { returnPicAt: fx("seed02.jpg") } });
  assert.ok(r.looks[11]!.gateStill.startsWith("place: STATE (stamped in bed, the shot wants gone, bed empty)"), r.looks[11]!.gateStill);
  assert.equal(s12b.seed, fx("seed02.jpg"));
  gate.cleanup();
});

test("BED YES once she is gone and no picture to stand in: ONE R-BED edit (round 15's own place draw), kept only when every read passes", { skip }, async () => {
  const drawn = path.join(tmpDir("rbed"), "rbed-drawn.jpg");
  fs.copyFileSync(fx("seed02.jpg"), drawn);
  const r = rig({ over: { draw: async (prompt, images) => { r.draws.push({ prompt, images }); return drawn; } } });
  const gate = await makeShotGate(r.deps);
  await gate.still({ i: 0, kind: "place", seed: fx("seed01.jpg"), master: fx("seed01.jpg"), names: PAIR });
  const s = await gate.still({ i: 11, kind: "return", seed: fx("seed12.jpg"), master: fx("seed01.jpg"), names: PAIR, alts: {} });
  // (the board's picture is no stand-in: it is the very picture the shot arrived at)
  assert.equal(s.seed, drawn);
  assert.equal(s.via, "R-BED");
  assert.equal(r.draws.length, 1);
  assert.equal(r.draws[0].prompt, returnStatePicture({ from: "place", bed: true, sides: [], gone: figureByLook(LOOK), horror: true }));
  assert.deepEqual(r.draws[0].images, [fx("seed12.jpg")], "the place's picture alone, as RETURN-DRAWS (a) and S0 drew it");
  assert.equal(r.looks[11]!.gateSpent, "r1");
  assert.ok(r.looks[11]!.gateStill.startsWith("return: SAME-SEED") && r.looks[11]!.gateStill.endsWith("R-BED drawn and kept"), r.looks[11]!.gateStill);
  // the repair is checkpointed (counted before it was drawn, its picture after it passed)
  const ck = r.lastCk()!;
  assert.deepEqual([ck.i, ck.repairs, ck.still?.url], [11, 1, urlKey(drawn)]);
  // a film picked up after a restart arrives at seed12 again: the repair is used, never drawn twice
  const r2 = rig({ over: { keptOnJob: async (k) => (k === "ckGate" ? JSON.stringify(ck) : undefined), draw: async () => { throw new Error("drawn twice"); } } });
  const again = await (await makeShotGate(r2.deps)).still({ i: 11, kind: "return", seed: fx("seed12.jpg"), master: fx("seed01.jpg"), names: PAIR });
  assert.equal(again.seed, urlKey(drawn));
  assert.equal(again.via, "repair (restart)");
  // a repair whose picture still shows her in the bed is refused: the still is FLAGGED as it is
  const r3 = rig({ script: (a) => roomNine(a) ?? (a.base.startsWith("rbed-drawn-") && a.q === "bed" ? "YES" : undefined), over: { draw: async () => drawn } });
  const g3 = await makeShotGate(r3.deps);
  await g3.still({ i: 0, kind: "place", seed: fx("seed01.jpg"), master: fx("seed01.jpg"), names: PAIR });
  const f = await g3.still({ i: 11, kind: "return", seed: fx("seed12.jpg"), master: fx("seed01.jpg"), names: PAIR });
  assert.deepEqual([f.seed, f.flagged], [fx("seed12.jpg"), true]);
  assert.ok(f.faults.includes("BED") && f.faults.includes("SAME-SEED"));
  assert.ok(r3.looks[11]!.gateStill.includes("FLAG") && r3.looks[11]!.gateStill.includes("R-BED drawn, fails BED"), r3.looks[11]!.gateStill);
  assert.ok(g3.flags.some((x) => x.shot === 12));
});

test("the skeptic's shot-2 trace: REWIND (0.9 vs 0.5) — the real last frame fails BOTH, the place's own picture fails REWIND; it ends in R-REWIND or a FLAG, never master.url", { skip }, async () => {
  const shot2 = (o: { looks?: Array<Record<string, string> | null>; repair?: ShotGateDeps["repair"]; present?: string | ((a: Ask) => string); drawn?: string } = {}) => {
    const r = rig({ looks: o.looks, script: (a) => roomNine(a) ?? (a.q === "present" ? (typeof o.present === "function" ? o.present(a) : o.present) : undefined), over: { repair: o.repair, draw: async (prompt, images) => { r.draws.push({ prompt, images }); return o.drawn ?? null; } } });
    return r;
  };
  const go = async (r: ReturnType<typeof rig>) => {
    const gate = await makeShotGate(r.deps);
    await gate.still({ i: 0, kind: "place", seed: fx("seed01.jpg"), master: fx("seed01.jpg"), names: PAIR });
    // shot 2's seed: the change picture drawn from shot 1's own START (shownAt(1) is the seed itself); no placeLeft, no returnPicAt
    return gate.still({ i: 1, kind: "fresh", seed: fx("seed02.jpg"), master: fx("seed01.jpg"), names: PAIR, lastFrame: fx("shot01-last.jpg"),
      alts: { placeLeft: "", returnPicAt: "", shownAt: fx("seed02.jpg"), master: fx("seed01.jpg") },
      prevFrames: { first: fx("shot01-first.jpg"), last: fx("shot01-last.jpg") } });
  };
  // (a) R-REWIND off: FLAG (RAISED ON PURPOSE — the shot gate, S3: S0's draws turned R-REWIND ON in GATE_REPAIR, 3/3 — so the off
  //     case is now asked for, where it was the table's own default)
  const a = shot2({ repair: { rewind: false } });
  const sa = await go(a);
  assert.deepEqual([sa.seed, sa.flagged, sa.faults], [fx("seed02.jpg"), true, ["REWIND"]]);
  const said = a.looks[1]!.gateStill;
  assert.ok(/^fresh: FLAG REWIND \(0\.9\d\d to the last take's start, 0\.5\d\d to its end\)/.test(said), said);
  assert.ok(said.includes("lastClipFrame fails BOTH N") && said.includes("master fails REWIND"), said);
  assert.equal(a.draws.length, 0);
  // (b) R-REWIND on, but shot 1's hold already drew the same instant (S5): FLAG — never drawn again
  const tried = holdSaid({ read: { both: false, figure: null }, back: 3, present: true, drawn: "not both" });
  const b = shot2({ looks: [{ gateStill: "place: clean", hold: tried }], repair: { rewind: true } });
  const sb = await go(b);
  assert.deepEqual([sb.seed, sb.flagged], [fx("seed02.jpg"), true]);
  assert.ok(b.looks[1]!.gateStill.includes("the hold's own redraw was already tried"), b.looks[1]!.gateStill);
  assert.equal(b.draws.length, 0);
  // (c) R-REWIND on, no hold record, both read still IN the last frame: drawn from the real last frame and the two faces, kept on BOTH YES
  const drawn = path.join(tmpDir("rrw"), "rewind-drawn.jpg");
  fs.copyFileSync(fx("shot01-last.jpg"), drawn);
  const c = shot2({ repair: { rewind: true }, present: "YES", drawn });
  const sc = await go(c);
  assert.deepEqual([sc.seed, sc.flagged, sc.via], [drawn, false, "R-REWIND"]);
  assert.deepEqual(c.draws[0].images, [fx("shot01-last.jpg"), "face-VALENTINA.jpg", "face-JAMAL.jpg"]);
  assert.ok(c.draws[0].prompt.startsWith("Edit the FIRST photo, the last frame of a take"), c.draws[0].prompt.slice(0, 80));
  // (d) one of the two is out of the last frame: nobody is painted back in — FLAG
  const d = shot2({ repair: { rewind: true }, present: "NO", drawn });
  const sd = await go(d);
  assert.deepEqual([sd.seed, sd.flagged], [fx("seed02.jpg"), true]);
  assert.ok(d.looks[1]!.gateStill.includes("one of them is gone - nobody painted back in"), d.looks[1]!.gateStill);
  assert.ok(d.logs.some((l) => l.startsWith("[testmovie] shot 2: GATE still — fresh: FLAG REWIND")), "one log line, uncut");
  for (const s of [sa, sb, sc, sd]) assert.notEqual(s.seed, fx("seed01.jpg"), "never the place's own picture");
  // (the review: the read that guards R-REWIND is read on Sonnet 4.6, as S5's own hold read is — never on Haiku)
  const present = (r: ReturnType<typeof rig>) => r.calls.filter((x) => x.q === "present");
  assert.ok(present(c).length > 0 && present(c).every((x) => x.sonnet), JSON.stringify(present(c).map((x) => x.model)));
  // (e) Haiku would say both are still in it, Sonnet sees one of them gone: nothing is drawn, nobody painted back in
  const e = shot2({ repair: { rewind: true }, present: (x) => (x.sonnet ? "NO" : "YES"), drawn });
  const se = await go(e);
  assert.deepEqual([se.seed, se.flagged, e.draws.length], [fx("seed02.jpg"), true, 0]);
  assert.ok(e.logs.some((l) => l.includes("both in last frame N") && l.includes("one of them is gone - nobody painted back in")), e.logs.join("\n"));
  // (f) an answer that is not a clear YES (read once more, still unclear) draws nothing
  const f = shot2({ repair: { rewind: true }, present: "Probably both", drawn });
  const sf = await go(f);
  assert.deepEqual([sf.seed, sf.flagged, f.draws.length], [fx("seed02.jpg"), true, 0]);
  assert.equal(present(f).length, 2, "an unclear answer is read once more, then it is no answer");
  assert.ok(f.logs.some((l) => l.includes("both in last frame ?") && l.includes("R-REWIND: not known both are still in it")), f.logs.join("\n"));
  for (const s of [se, sf]) assert.notEqual(s.seed, fx("seed01.jpg"), "never the place's own picture");
});

/* ════════ G3 — THE TAKE ════════ */

let clips: Record<string, string> | null = null;
const takes = (): Record<string, string> => {
  if (clips) return clips;
  const d = tmpDir("clips");
  clips = {
    a: clip(path.join(d, "take-a.mp4"), { pic: "testsrc2" }),
    // (a picture that MOVES: rgbtestsrc and smptebars stand still, and a still take is rightly a FREEZE)
    b: clip(path.join(d, "take-b.mp4"), { pic: "testsrc" }),
    frozen: clip(path.join(d, "frozen.mp4"), { secs: 6, freeze: [36, 107] }),
    bars: clip(path.join(d, "bars.mp4"), { secs: 2, size: "1280x720", bars: 10 }),
    turn: clip(path.join(d, "turn.mp4"), { pic: "smptebars", then: "testsrc2" }),
  };
  return clips;
};
const grin = (shot: number, k: number, f: number): Script => (a) => (a.take && a.take.shot === shot && a.take.k === k && a.take.f === f && a.q === "smile" ? "YES" : undefined);

test("a confirmed grin at 1.0 s buys ONE retake; the better take is kept IN PLACE — dry and outPath are the retake's bytes, talked is the retake's", { skip }, async () => {
  const c = takes();
  const r = rig({ script: grin(4, 1, 5) });
  const gate = await makeShotGate(r.deps);
  const t = takeIn(r.dir, 3, "single", c.a, c.b, { breath: true });
  const out = await gate.take(t.take);
  assert.deepEqual(out, { path: t.take.path, kept: "second", faults: [], flagged: false });
  assert.deepEqual(t.made, ["gate1"]);
  assert.equal(md5(t.take.dry), md5(c.b), "the retake's bytes, in place");
  assert.deepEqual({ ...t.talked }, { on: true, held: true, breath: true }, "the retake's talked (its look held, as asked)");
  assert.equal(r.looks[3]!.gateTake, "SMILE @1.0 - retake 1/5: clean; kept 2nd");
  assert.equal(r.looks[3]!.gateSpent, "t1");
  assert.deepEqual(gateTmpLeft(r.dir), []);
  // (the grin was confirmed by Sonnet on the SAME frame before anything was spent)
  assert.ok(r.calls.some((x) => x.sonnet && x.q === "smile" && x.take?.f === 5));
  assert.ok(r.logs.some((l) => l.includes("shot 4: GATE take — SMILE @1.0 - retake 1/5")), r.logs.join("\n"));
  const sum = gate.summary()!;
  assert.deepEqual([sum.spent.retakes, sum.spent.repairs, sum.flagged.length], [1, 0, 0]);
  assert.ok(sum.spent.reads > 0 && sum.spent.usd > 0.4, JSON.stringify(sum.spent));
  // …a creature's voiced take: the unvoiced retake over dry, the voiced one over outPath
  const v = rig({ script: grin(4, 1, 5) });
  const tv = takeIn(v.dir, 3, "single", c.a, c.b, { voiced: true });
  await (await makeShotGate(v.deps)).take(tv.take);
  assert.equal(md5(tv.take.dry), md5(c.b));
  assert.equal(md5(tv.take.path), md5(c.b), "(the fake voice chain copies the picture and the sound as they are)");
  assert.notEqual(tv.take.path, tv.take.dry);
});

test("an unconfirmed YES spends nothing: Haiku's grin that Sonnet does not see is no fault", { skip }, async () => {
  const c = takes();
  const r = rig({ script: (a) => (a.take?.f === 5 && a.q === "smile" ? (a.sonnet ? "NO" : "YES") : undefined) });
  const t = takeIn(r.dir, 3, "single", c.a, c.b);
  const out = await (await makeShotGate(r.deps)).take(t.take);
  assert.deepEqual([out.kept, out.flagged, t.made.length], ["first", false, 0]);
  assert.equal(r.looks[3]!.gateTake, "clean");
  assert.equal(r.looks[3]!.gateSpent, undefined);
  assert.equal(md5(t.take.dry), md5(c.a));
});

test("COUNT 3 > 2 on one frame decides nothing; on two frames it is a fault (a stranger in the corridor)", { skip }, async () => {
  const c = takes();
  const at = (fs_: number[]): Script => (a) => (a.take?.k === 1 && fs_.includes(a.take.f) && a.q === "count" ? "3" : undefined);
  const one1 = rig({ script: at([0]) });
  const t1 = takeIn(one1.dir, 5, "chain", c.a, c.b, { silent: true });
  const o1 = await (await makeShotGate(one1.deps)).take(t1.take);
  assert.deepEqual([o1.kept, t1.made.length], ["first", 0]);
  const two = rig({ script: at([0, 3]) });
  const t2 = takeIn(two.dir, 5, "chain", c.a, c.b, { silent: true });
  const o2 = await (await makeShotGate(two.deps)).take(t2.take);
  assert.deepEqual([o2.kept, t2.made.length], ["second", 1]);
  assert.ok(two.looks[5]!.gateTake.startsWith("COUNT 3>2 @0.0-0.6 - retake 1/5"), two.looks[5]!.gateTake);
  // …a COUNT that is only recorded (S0's table) never buys one
  const rec = rig({ script: at([0, 3]), over: { status: { smile: "gate", bed: "gate", lens: "record", count: "record" } } });
  const t3 = takeIn(rec.dir, 5, "chain", c.a, c.b, { silent: true });
  await (await makeShotGate(rec.deps)).take(t3.take);
  assert.equal(t3.made.length, 0);
  assert.ok(rec.looks[5]!.gateTake.includes("rec COUNT 3>2"), rec.looks[5]!.gateTake);
});

test("the budget: the last retake is held for the last third; once the film's retakes are spent a grin is flagged, never bought", { skip }, async () => {
  const c = takes();
  const spentN = (n: number) => Array.from({ length: n }, () => ({ gateSpent: "t1" }));
  const held = rig({ script: grin(4, 1, 5), looks: spentN(3) });
  const th = takeIn(held.dir, 3, "single", c.a, c.b);
  // (shot 4 is i 3: 3 spent before it, 1 more may be spent before the last third (from shot 9), and that one is held)
  held.looks.push(null);
  const g = await makeShotGate(held.deps);
  const out = await g.take(th.take);
  assert.equal(out.kept, "second", "the fourth retake of five is still free before the last third");
  const full = rig({ script: grin(10, 1, 5), looks: spentN(5) });
  const tf = takeIn(full.dir, 9, "solo", c.a, c.b);
  const o = await (await makeShotGate(full.deps)).take(tf.take);
  assert.deepEqual([o.kept, o.flagged, tf.made.length], ["first", true, 0]);
  assert.equal(full.looks[9]!.gateTake, "FLAG SMILE @1.0 - 5 takes were already made again in this film");
  const four = rig({ script: grin(6, 1, 4), looks: spentN(4) });
  const t4 = takeIn(four.dir, 5, "chain", c.a, c.b);
  await (await makeShotGate(four.deps)).take(t4.take);
  assert.equal(t4.made.length, 0);
  assert.ok(four.looks[5]!.gateTake.endsWith("the last retake is held for the last third"), four.looks[5]!.gateTake);
});

test("a restart: the retake already bought for this very still and these words is read again — never bought twice, never counted twice", { skip }, async () => {
  const c = takes();
  const raw = path.join(tmpDir("restart"), "tm-1-bought.mp4");
  fs.copyFileSync(c.b, raw);
  const ck = { v: 1, i: 3, seed0: "/renders/s4.jpg", kind: "single", still: null, takes: [{ path: raw, prompt: "the take's words", seed: "/renders/s4.jpg", faults: [] }], repairs: 0, retakes: 1, moments: {} };
  const r = rig({ script: grin(4, 1, 5), over: { keptOnJob: async (k) => (k === "ckGate" ? JSON.stringify(ck) : undefined) } });
  const t = takeIn(r.dir, 3, "single", c.a, c.b, { seed: "https://host/renders/s4.jpg" });
  const gate = await makeShotGate(r.deps);
  const out = await gate.take(t.take);
  assert.deepEqual([out.kept, t.made.length], ["second", 0]);
  assert.equal(md5(t.take.dry), md5(c.b));
  assert.ok(r.looks[3]!.gateTake.includes("the retake bought before the restart is read again"), r.looks[3]!.gateTake);
  assert.equal(gate.summary()!.spent.retakes, 1);
  // another still or other words: that take is not this shot's — and this shot already had its one retake
  const r2 = rig({ script: grin(4, 1, 5), over: { keptOnJob: async () => JSON.stringify(ck) } });
  const t2 = takeIn(r2.dir, 3, "single", c.a, c.b, { seed: "/renders/another.jpg" });
  await (await makeShotGate(r2.deps)).take(t2.take);
  assert.equal(t2.made.length, 0);
  assert.ok(r2.looks[3]!.gateTake.endsWith("this shot was already taken again"), r2.looks[3]!.gateTake);
});

test("FREEZE: a wordless take's 3 s frozen middle is cut to 0.5 s — the sound whole and as long as the picture; a spoken one is flagged only; never retaken", { skip }, async () => {
  const c = takes();
  const r = rig();
  const t = takeIn(r.dir, 4, "chain", c.frozen, c.b, { silent: true });
  const out = await (await makeShotGate(r.deps)).take(t.take);
  assert.deepEqual([out.flagged, out.faults, t.made.length], [true, ["FREEZE"], 0]);
  const v = streamSecs(t.take.path, "v"), a = streamSecs(t.take.path, "a");
  assert.ok(Math.abs(v - 3.5) < 0.12, `picture ${v}`);
  assert.ok(Math.abs(a - v) < 0.1, `sound ${a} against picture ${v}`);
  const silence = spawnSync(FF, ["-hide_banner", "-nostats", "-i", t.take.path, "-vn", "-af", "silencedetect=n=-40dB:d=0.03", "-f", "null", "-"], { encoding: "utf8" }).stderr;
  assert.ok(!/silence_start/.test(silence), "no hole in the sound");
  const frozen = spawnSync(FF, ["-hide_banner", "-nostats", "-i", t.take.path, "-vf", "freezedetect=n=-50dB:d=1.5", "-map", "0:v:0", "-f", "null", "-"], { encoding: "utf8" }).stderr;
  assert.ok(!/freeze_start/.test(frozen));
  assert.ok(r.looks[4]!.gateTake.startsWith("FLAG FREEZE 3.") && r.looks[4]!.gateTake.includes("frozen runs cut to 0.5 s"), r.looks[4]!.gateTake);
  // spoken: flagged only, the take untouched
  const s = rig();
  const ts = takeIn(s.dir, 4, "chain", c.frozen, c.b, { silent: false });
  const before = md5(ts.take.path);
  await (await makeShotGate(s.deps)).take(ts.take);
  assert.equal(md5(ts.take.path), before);
  assert.ok(s.looks[4]!.gateTake.includes("frozen in a spoken take: flagged only"), s.looks[4]!.gateTake);
});

test("LETTERBOX: thin bars (10 px of 720, top and bottom) are cropped away and the picture scaled back; a clean take is untouched", { skip }, async () => {
  const c = takes();
  const r = rig();
  const t = takeIn(r.dir, 4, "chain", c.bars, c.b, { silent: true });
  const out = await (await makeShotGate(r.deps)).take(t.take);
  assert.deepEqual([out.flagged, out.faults], [true, ["LETTERBOX"]]);
  assert.equal(sizeOf(t.take.path), "1280x720");
  const crop = spawnSync(FF, ["-hide_banner", "-nostats", "-ss", "1", "-i", t.take.path, "-frames:v", "3", "-vf", "cropdetect=limit=24:round=2:reset=0", "-f", "null", "-"], { encoding: "utf8" }).stderr;
  assert.ok(/crop=1280:720:0:0/.test(crop), "no bars left");
  assert.ok(Math.abs(streamSecs(t.take.path, "v") - 2) < 0.1);
  assert.ok(r.looks[4]!.gateTake.includes("bars cropped (10/10 px)"), r.looks[4]!.gateTake);
  const clean = rig();
  const tc = takeIn(clean.dir, 4, "chain", c.a, c.b, { silent: true });
  await (await makeShotGate(clean.deps)).take(tc.take);
  assert.equal(md5(tc.take.path), md5(c.a));
  assert.equal(clean.looks[4]!.gateTake, "clean");
});

test("the winner goes through a .gate.tmp: a copy that fails half way (a full disk) leaves the take the film uses exactly as it was", { skip }, async () => {
  const c = takes();
  const r = rig({ script: grin(4, 1, 5), over: { copyFile: (_s, d) => { fs.writeFileSync(d, "half a file"); throw new Error("ENOSPC: no space left on device"); } } });
  const t = takeIn(r.dir, 3, "single", c.a, c.b);
  const out = await (await makeShotGate(r.deps)).take(t.take);
  assert.equal(out.kept, "first");
  assert.equal(md5(t.take.dry), md5(c.a));
  assert.deepEqual({ ...t.talked }, { on: false, first: true });
  assert.deepEqual(gateTmpLeft(r.dir), []);
  assert.ok(r.looks[3]!.gateTake.includes("the 2nd could not be put in place: kept 1st"), r.looks[3]!.gateTake);
});

/* ════════ BOUNDED READS ════════ */

test("reads are bounded: one that hangs is cut off; three failed in a row stop the reads for that take; two such shots and only stills are read", { skip }, async () => {
  const c = takes();
  let hung = 0;
  const hang = async (): Promise<string> => { hung++; return new Promise<string>((_res, rej) => { const t = setTimeout(() => rej(new Error("90 s, then a 529")), 90_000); t.unref(); }); };
  const reads: Ask[] = [];
  const r = rig({ over: { readTimeoutMs: 40, read: async (ask, file, model) => { reads.push({ q: qOf(ask), file, base: path.basename(file), model, sonnet: false, take: null }); return hang(); } } });
  const gate = await makeShotGate(r.deps);
  const started = Date.now();
  const t1 = takeIn(r.dir, 5, "chain", c.a, c.b, { silent: true });
  const o1 = await gate.take(t1.take);
  // (the hung read would take 90 s: anything well under that is "cut off". 8 s tripped twice on 2026-12-13 with the
  //  machine busy — the take's own frame work ran 9.4 s — and held a deploy back each time)
  assert.ok(Date.now() - started < 45_000, "cut off, not waited for");
  assert.deepEqual([o1.kept, o1.flagged, t1.made.length], ["first", false, 0], "an unread take spends nothing");
  assert.ok(r.looks[5]!.gateTake.includes("a question could not be read (?)"), r.looks[5]!.gateTake);
  // (eight in flight; as the first two fail, two more may start — the third failure trips it, and nothing waiting starts again)
  assert.ok(hung <= 8 + 2, `the breaker stopped the reads after the first wave (${hung} made)`);
  await gate.audit(5, t1.take.path);
  const t2 = takeIn(r.dir, 6, "single", c.a, c.b);
  await gate.take(t2.take);
  await gate.audit(6, t2.take.path);
  assert.ok(r.logs.some((l) => l.includes("reads failed in 2 shots in a row: only the start stills are read")), r.logs.join("\n"));
  const before = reads.length;
  const t3 = takeIn(r.dir, 8, "chain", c.a, c.b, { silent: true });
  await gate.take(t3.take);
  assert.equal(reads.length, before, "the take is not read");
  assert.equal(r.looks[8]!.gateTake, "clean - not read: only start stills are read now");
  await gate.still({ i: 8, kind: "chain", seed: fx("seed02.jpg") });
  assert.ok(reads.length > before, "…its start still is");
});

test("the time guard counts the reads' own time: past n × 150 s no take is read nor taken again", { skip }, async () => {
  const c = takes();
  let clock = 0;
  const r = rig({ script: (a) => { clock += 700_000; return grin(4, 1, 5)(a) ?? roomNine(a); }, over: { now: () => clock } });
  const gate = await makeShotGate(r.deps);
  await gate.still({ i: 0, kind: "place", seed: fx("seed01.jpg"), master: fx("seed01.jpg"), names: PAIR });
  assert.ok(gate.summary()!.spent.secs >= 1950, `${gate.summary()!.spent.secs} s`);
  const t = takeIn(r.dir, 3, "single", c.a, c.b);
  await gate.take(t.take);
  assert.equal(t.made.length, 0);
  assert.equal(r.looks[3]!.gateTake, "clean - not read: only start stills are read now");
});

test("a tripped breaker buys no retake: a grin confirmed just before every read failed is flagged, nothing spent; a retake already bought is read on its own breaker", { skip }, async () => {
  const c = takes();
  // (the review's probe on shot 4: the grin at 0.2 s read YES by Haiku and confirmed by Sonnet; every other read of the take hangs)
  const storm: Script = (a) => (a.take?.k === 1 && a.q !== "smile" ? hang529() : grin(4, 1, 1)(a));
  const r = rig({ script: storm, over: { readTimeoutMs: 60, readsAtOnce: 64 } });
  const gate = await makeShotGate(r.deps);
  const t = takeIn(r.dir, 3, "single", c.a, c.b);
  const out = await gate.take(t.take);
  assert.ok(r.calls.some((x) => x.sonnet && x.q === "smile" && x.take?.f === 1), "the grin was confirmed before the reads failed");
  assert.deepEqual([out.kept, out.flagged, out.faults, t.made.length], ["first", true, ["SMILE"], 0]);
  assert.ok(r.looks[3]!.gateTake.startsWith("FLAG SMILE @0.2 - its reads are failing: not taken again"), r.looks[3]!.gateTake);
  assert.equal(r.looks[3]!.gateSpent, undefined, "nothing spent");
  assert.equal(gate.summary()!.spent.retakes, 0);
  assert.equal(md5(t.take.dry), md5(c.a));
  // …a retake bought before a restart costs nothing more: it is read on a breaker of its own, and kept
  const raw = path.join(tmpDir("storm"), "tm-1-bought.mp4");
  fs.copyFileSync(c.b, raw);
  const ck = { v: 1, i: 3, seed0: "/renders/s4.jpg", kind: "single", still: null, takes: [{ path: raw, prompt: "the take's words", seed: "/renders/s4.jpg", faults: [] }], repairs: 0, retakes: 1, moments: {} };
  const r2 = rig({ script: storm, over: { readTimeoutMs: 60, readsAtOnce: 64, keptOnJob: async (k) => (k === "ckGate" ? JSON.stringify(ck) : undefined) } });
  const t2 = takeIn(r2.dir, 3, "single", c.a, c.b, { seed: "https://host/renders/s4.jpg" });
  const o2 = await (await makeShotGate(r2.deps)).take(t2.take);
  assert.deepEqual([o2.kept, o2.flagged, t2.made.length], ["second", false, 0]);
  assert.ok(r2.calls.some((x) => x.take?.k === 2), "the retake was read");
  assert.equal(md5(t2.take.dry), md5(c.b));
  assert.ok(r2.looks[3]!.gateTake.includes("retake 1/5: clean; kept 2nd"), r2.looks[3]!.gateTake);
});

test("a still whose reads fail draws no repair and asks no BOTH; the engine's whoSeen (BOTH, the place's FIGURE) is cut off like any read", { skip }, async () => {
  // (the review's probe: shot 12 on seed12 — a free SAME-SEED fault — with every read failing: R-BED was paid for, then refused unread)
  const both: string[] = [];
  const seen = whoSeen();
  const a = rig({ script: () => "", over: { whoSeen: async (u, figure) => { if (!figure) both.push(path.basename(String(u))); return seen(u, figure); }, draw: async (prompt, images) => { a.draws.push({ prompt, images }); return fx("seed02.jpg"); } } });
  const ga = await makeShotGate(a.deps);
  await ga.still({ i: 0, kind: "place", seed: fx("seed01.jpg"), master: fx("seed01.jpg"), names: PAIR });
  const s = await ga.still({ i: 11, kind: "return", seed: fx("seed12.jpg"), master: fx("seed01.jpg"), names: PAIR, alts: { returnPicAt: fx("seed02.jpg") } });
  assert.deepEqual([s.seed, s.flagged], [fx("seed12.jpg"), true]);
  assert.ok(s.faults.includes("SAME-SEED"), JSON.stringify(s));
  assert.equal(a.draws.length, 0, "no R-BED its reads could not vet");
  assert.deepEqual(both, [], "BOTH is never asked of a picture that can no longer pass");
  assert.equal(a.looks[11]!.gateSpent, undefined);
  assert.ok(a.logs.some((l) => l.startsWith("[testmovie] shot 12: GATE still — return: FLAG SAME-SEED") && l.includes("returnPicAt fails ?;") && l.includes("no R-BED: its reads are failing")), a.logs.join("\n"));
  // …a whoSeen that hangs (five tries in 90 s, in the engine) is cut off at the read timeout: the place's FIGURE, then BOTH
  let hung = 0;
  const b = rig({ over: { readTimeoutMs: 50, whoSeen: () => { hung++; return hang529(); } } });
  const gb = await makeShotGate(b.deps);
  const started = Date.now();
  await gb.still({ i: 0, kind: "place", seed: fx("seed01.jpg"), master: fx("seed01.jpg"), names: PAIR });
  const s2 = await gb.still({ i: 1, kind: "fresh", seed: fx("seed02.jpg"), master: fx("seed01.jpg"), names: PAIR, lastFrame: fx("shot01-last.jpg"),
    alts: { placeLeft: "", returnPicAt: "", shownAt: fx("seed02.jpg"), master: fx("seed01.jpg") }, prevFrames: { first: fx("shot01-first.jpg"), last: fx("shot01-last.jpg") } });
  // (the hung read would take 90 s: anything well under that is "cut off". 8 s tripped twice on 2026-12-13 with the
  //  machine busy — the take's own frame work ran 9.4 s — and held a deploy back each time)
  assert.ok(Date.now() - started < 45_000, "cut off, not waited for");
  assert.deepEqual([s2.seed, s2.flagged], [fx("seed02.jpg"), true]);
  assert.ok(b.logs.some((l) => l.includes("GATE — the place's own picture") && l.includes("the figure ?")), b.logs.join("\n"));
  assert.ok(b.looks[1]!.gateStill.includes("lastClipFrame fails BOTH ?; master fails REWIND;"), b.looks[1]!.gateStill);
  assert.equal(hung, 2, "the place's FIGURE once, BOTH once (the place's own picture fails REWIND: BOTH is not asked of it)");
});

test("a change picture whose reads fail after its fault was confirmed is not drawn again: dropped as it is (free), its change said lost", { skip }, async () => {
  const d = tmpDir("endstorm");
  const change = path.join(d, "change.jpg");
  fs.copyFileSync(fx("seed02.jpg"), change);
  // COUNT 4 > 3 read and confirmed at once; every other question's read hangs — the breaker trips after the fault is decided
  const r = rig({ script: (a) => (a.base.startsWith("change-") ? (a.q === "count" ? "4" : hang529()) : roomNine(a)), over: { readTimeoutMs: 60, readsAtOnce: 64, draw: async (prompt, images) => { r.draws.push({ prompt, images }); return fx("seed01.jpg"); } } });
  const g = await makeShotGate(r.deps);
  const e = await g.end({ i: 1, end: change, seed: fx("seed01.jpg"), change: true, redraw: { ask: "the door shut, her hand still on it" }, words: "the door is shut" });
  assert.ok(r.calls.some((x) => x.sonnet && x.q === "count" && x.base.startsWith("change-")), "the fault was confirmed");
  assert.deepEqual([e.ok, e.end, e.redrawn, e.faults], [false, undefined, false, ["COUNT"]]);
  assert.equal(r.draws.length, 0, "no redraw its reads could not vet");
  assert.equal(r.looks[1]!.gateSpent, undefined);
  assert.ok(r.looks[1]!.gateEnd.startsWith("FLAG COUNT 4>3 - not drawn again: its reads are failing; the end frame is dropped"), r.looks[1]!.gateEnd);
  assert.ok(e.lost?.includes("(the door is shut) is LOST for the shots after it"), e.lost);
});

/* ════════ G2 — THE END FRAME ════════ */

test("an end frame with a fault is dropped (free); a CHANGE picture is drawn once more first, and dropped only if that fails too — its lost state said", { skip }, async () => {
  const d = tmpDir("end");
  const change = path.join(d, "change.jpg"), redrawn = path.join(d, "redrawn.jpg");
  fs.copyFileSync(fx("seed02.jpg"), change); fs.copyFileSync(fx("seed01.jpg"), redrawn);
  const four: Script = (a) => (a.base.startsWith("change-") && a.q === "count" ? "4" : roomNine(a));
  // a change picture (the door shut) with one too many in it: drawn once more, the redraw clean — kept
  const r = rig({ script: four, over: { draw: async (prompt, images) => { r.draws.push({ prompt, images }); return redrawn; } } });
  const g = await makeShotGate(r.deps);
  const e = await g.end({ i: 1, end: change, seed: fx("seed01.jpg"), change: true, redraw: { ask: "the door shut, her hand still on it" }, words: "the door is shut" });
  assert.deepEqual(e, { ok: true, end: redrawn, redrawn: true, faults: [] });
  assert.deepEqual(r.draws, [{ prompt: "the door shut, her hand still on it", images: [fx("seed01.jpg")] }]);
  assert.equal(r.looks[1]!.gateEnd, "COUNT 4>3 - the change picture drawn once more and kept");
  assert.equal(r.looks[1]!.gateSpent, "r1");
  // …the redraw fails too: dropped, and the change is said LOST for the shots after it
  const r2 = rig({ script: (a) => (a.base.startsWith("redrawn-") && a.q === "count" ? "4" : four(a)), over: { draw: async () => redrawn } });
  const g2 = await makeShotGate(r2.deps);
  const e2 = await g2.end({ i: 1, end: change, seed: fx("seed01.jpg"), change: true, redraw: { ask: "x" }, words: "the door is shut" });
  assert.deepEqual([e2.ok, e2.end, e2.redrawn], [false, undefined, false]);
  assert.ok(e2.lost?.includes("(the door is shut) is LOST for the shots after it"), e2.lost);
  assert.ok(r2.logs.some((l) => l.includes("is LOST for the shots after it")));
  assert.ok(g2.flags.some((f) => f.shot === 2 && f.what.startsWith("end:")));
  // a deed's end frame (or a change with no repair left) is simply dropped — never drawn again
  const r3 = rig({ script: four, over: { draw: async () => { throw new Error("drawn"); } } });
  const e3 = await (await makeShotGate(r3.deps)).end({ i: 1, end: change, seed: fx("seed01.jpg"), deed: true });
  assert.deepEqual([e3.ok, e3.lost], [false, undefined]);
  assert.equal(r3.looks[1]!.gateEnd, "COUNT 4>3 - the end frame is dropped");
  // a clean end frame stays
  const r4 = rig();
  assert.deepEqual(await (await makeShotGate(r4.deps)).end({ i: 1, end: change, seed: fx("seed01.jpg") }), { ok: true, end: change, redrawn: false, faults: [] });
});

/* ════════ G4 — THE AUDIT ════════ */

test("G4: the take the film keeps is not the one G3 passed — its frames are cut again (the next REWIND is measured on it), it is read and flagged, never retaken", { skip }, async () => {
  const c = takes();
  const r = rig({ script: (a) => (/^audit-mid-/.test(a.base) && a.q === "smile" ? "YES" : roomNine(a)) });
  const gate = await makeShotGate(r.deps);
  await gate.still({ i: 0, kind: "place", seed: fx("seed01.jpg"), master: fx("seed01.jpg"), names: PAIR });
  const t = takeIn(r.dir, 0, "place", c.a, c.b, { silent: true });
  await gate.take(t.take);
  assert.equal(r.looks[0]!.gateTake, "clean");
  // the sighting's retake replaced it: smptebars that turns into testsrc2 half way
  const replaced = path.join(r.dir, "again.mp4");
  fs.copyFileSync(c.turn, replaced);
  await gate.audit(0, replaced, []);
  assert.ok(r.looks[0]!.gateAudit.startsWith("FLAG SMILE @1.5 - the take in the film is not the one the gate passed"), r.looks[0]!.gateAudit);
  assert.deepEqual(t.made, []);
  // shot 2 opens on that take's FIRST frame: REWIND — measured against the take in the film, not the one G3 read
  const first = path.join(r.dir, "again-first.jpg");
  ff(["-i", replaced, "-frames:v", "1", first]);
  const s2 = await gate.still({ i: 1, kind: "fresh", seed: first, master: fx("seed01.jpg"), names: PAIR, alts: { master: "" } });
  assert.ok(s2.faults.includes("REWIND"), r.looks[1]!.gateStill);
});

test("G4 stamps the frames a shot hands on with the moment it ENDS in: the shot chained from the frame where the bed was just found empty is no STATE", { skip }, async () => {
  const c = takes();
  const r = rig();
  const gate = await makeShotGate(r.deps);
  await gate.still({ i: 0, kind: "place", seed: fx("seed01.jpg"), master: fx("seed01.jpg"), names: PAIR });
  // shot 10 (i 9) pulls back the blanket: the bed is empty — its last frame handed on
  const handed = path.join(r.dir, "tmf-shot10-last.jpg");
  fs.copyFileSync(fx("seed02.jpg"), handed);
  await gate.audit(9, c.a, [handed]);
  const ck = r.lastCk()!;
  assert.deepEqual(ck.moments[urlKey(handed)], { ...stateAfter(r.deps.sheet as ShotSheet, 9)!, phase: "end", shot: 9 });
  assert.deepEqual({ who: ck.moments[urlKey(handed)].who, bed: ck.moments[urlKey(handed)].bed }, { who: "none", bed: "empty" });
  const s11 = await gate.still({ i: 10, kind: "chain", seed: handed, master: fx("seed01.jpg"), names: PAIR });
  assert.ok(!s11.faults.includes("STATE") && !s11.flagged, r.looks[10]!.gateStill);
  assert.deepEqual(momentAt(r.deps.sheet as ShotSheet, 10), { place: ck.moments[urlKey(handed)].place, who: "none", bed: "empty" });
  // …the shot's background record reads landed on its record before its checkpoint
  await gate.audit(0, null, []);
  // (RAISED ON PURPOSE — the owner, 2026-12-06: "millions of films … all realms" — overfit audit §4.6; it was "s[C:1 T:- D:- H:N]":
  //  the clock, its time and the door were asked of every still. Room nine's first shot sets up no clock (its clock insert is
  //  none of this place's) and no door in its words: only the hand is asked.)
  assert.ok(/^s\[H:N\]$/.test(r.looks[0]!.gateRec ?? ""), r.looks[0]?.gateRec);
});

/* ════════ RECORD MODE, AND A GATE THAT THROWS ════════ */

test("SHOT_GATE=record: everything is read and flagged — nothing is swapped, drawn, dropped or retaken", { skip }, async () => {
  const c = takes();
  const r = rig({ script: (a) => grin(4, 1, 5)(a) ?? (a.base.startsWith("change-") && a.q === "count" ? "4" : roomNine(a)), over: { mode: "record", draw: async () => { throw new Error("drawn in record mode"); } } });
  const gate = await makeShotGate(r.deps);
  assert.deepEqual([gate.mode, gate.on, gate.record], ["record", false, true]);
  await gate.still({ i: 0, kind: "place", seed: fx("seed01.jpg"), master: fx("seed01.jpg"), names: PAIR });
  const s = await gate.still({ i: 11, kind: "return", seed: fx("seed12.jpg"), master: fx("seed01.jpg"), names: PAIR, alts: { returnPicAt: fx("seed02.jpg") } });
  assert.deepEqual([s.seed, s.flagged], [fx("seed12.jpg"), true]);
  assert.ok(r.looks[11]!.gateStill.includes("record only"), r.looks[11]!.gateStill);
  const t = takeIn(r.dir, 3, "single", c.a, c.b);
  const o = await gate.take(t.take);
  assert.deepEqual([o.kept, o.flagged, t.made.length, md5(t.take.dry)], ["first", true, 0, md5(c.a)]);
  assert.equal(r.looks[3]!.gateTake, "FLAG SMILE @1.0 - record only");
  const change = path.join(r.dir, "change.jpg");
  fs.copyFileSync(fx("seed02.jpg"), change);
  const e = await gate.end({ i: 1, end: change, seed: fx("seed01.jpg"), change: true, redraw: { ask: "x" } });
  assert.deepEqual([e.ok, e.end], [true, change]);
  assert.ok(gate.summary()!.flagged.length >= 3);
  assert.equal(gate.summary()!.spent.repairs + gate.summary()!.spent.retakes, 0);
});

test("every entry point is wrapped: something that throws inside leaves the shot as it came, and its record says error", { skip }, async () => {
  const c = takes();
  const looks = new Proxy([] as Array<Record<string, string> | null>, { get(t, k) { if (typeof k === "string" && /^\d+$/.test(k)) throw new Error("the records could not be read"); return Reflect.get(t, k); } });
  const notes: Array<[number, string, string]> = [];
  const r = rig({ script: grin(4, 1, 5), over: { shotLooks: looks, lookNote: (i, k, s) => { notes.push([i, k, s]); } } });
  const gate = await makeShotGate(r.deps);
  const s = await gate.still({ i: 1, kind: "fresh", seed: fx("seed02.jpg"), master: fx("seed01.jpg"), names: PAIR });
  assert.deepEqual(s, { seed: fx("seed02.jpg"), faults: [], flagged: false, via: "" });
  assert.ok(notes.some(([i, k, said]) => i === 1 && k === "gateStill" && said.startsWith("error - the shot goes on as it was: the records could not be read")), JSON.stringify(notes));
  const t = takeIn(r.dir, 3, "single", c.a, c.b);
  const o = await gate.take(t.take);
  assert.deepEqual(o, { path: t.take.path, kept: "first", faults: [], flagged: false });
  assert.equal(md5(t.take.dry), md5(c.a));
  assert.deepEqual(t.made, []);
  assert.ok(notes.some(([i, k, said]) => i === 3 && k === "gateTake" && said.startsWith("error")), JSON.stringify(notes));
  // (the piece's own record of the gate goes into the finished film: it never throws)
  assert.equal(gate.summary()!.mode, "on");
  // …nor does a log that fails
  const quiet = await makeShotGate({ ...r.deps, shotLooks: [], log: () => { throw new Error("no log"); } });
  assert.equal((await quiet.still({ i: 0, kind: "place", seed: fx("seed01.jpg"), master: fx("seed01.jpg"), names: PAIR })).seed, fx("seed01.jpg"));
});
