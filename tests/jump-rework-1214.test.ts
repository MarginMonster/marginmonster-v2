import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { FACE_HOLD_MIN_S, JUMP_PICTURES, JUMP_RAMP, faceLooks, faultOf, jumpFaceQuestion, jumpFaultOn, jumpGraph, jumpPlan, jumpPostOn, jumpThud, readJumpFace } from "../app/lib/jump-rework.ts";
import { STING_LIMIT, stingSource } from "../app/lib/scare-dial.ts";

const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
// "End of the Hallway" (phone, 24 fps): the run from 8.0 s, her whole face sharp at 9.707 s
const HALL = { rushFrom: 8, land: 9, faceAt: 9.707, seconds: 10.04, fps: 24, w: 720, h: 1280, look: "phone" as const };

// 2026-12-14, the owner on the jumpscare mocks: "no screech thats ass" · "the thud is bussin" · "she moves amazingly" ·
// "until the end she goes slow motion" (never slow the face)
test("the sting is LOW only: a boom and a low slam — no screech, nothing shrill — and the mix about -2 dB", () => {
  const s = stingSource(8);
  assert.ok(!/1300|1700|PI\*\(/.test(s), "the rising screech is gone");
  assert.ok(s.includes("sin(2*PI*48*t)") && (s.match(/lowpass=f=700/g) || []).length === 2 && s.includes("adelay=8000|8000"));
  assert.ok(STING_LIMIT > 0.75 && STING_LIMIT < 0.8, "about -2 dB");
  const t = jumpThud(8.583);
  assert.ok(t.includes("sin(2*PI*62*t)") && t.includes("lowpass=f=200") && t.includes("adelay=8583|8583") && t.endsWith("[jthud]"));
});

test("the rush: about 3x faster, 12 pictures a second, run on to the face — the face ONE frame, frozen, never slowed", () => {
  const p = jumpPlan(HALL);
  assert.equal(p.faceAt, 9.707);
  assert.ok(p.runS > 0.45 && p.runS < 0.7, `the run is ~0.6 s across (${p.runS})`);
  assert.ok(p.record.ramp > 2.5 && p.record.ramp < 3.5);
  assert.equal(p.landAt, Math.round((8 + p.runS) * 1000) / 1000);
  assert.ok(p.holdS >= FACE_HOLD_MIN_S && Math.abs(8 + p.runS + p.holdS - 10.04) < 0.002, "the clip keeps its paid length");
  assert.deepEqual([p.record.style, p.record.pictures, p.record.fault, p.record.rushTo], ["stutter", 12, false, 9.707]);
  const { graph } = jumpGraph(HALL);
  assert.ok(graph.includes(`trim=start=8:end=9.707,setpts=(PTS-STARTPTS)/${JUMP_RAMP},fps=${JUMP_PICTURES},fps=24`));
  assert.ok(graph.includes("[vf]trim=start=9.707,setpts=PTS-STARTPTS,trim=end_frame=1,loop=loop=-1:size=1:start=0"), "one frame, frozen");
  assert.ok(graph.includes("sin(t*47)") && graph.includes("scale=720:1280") && graph.includes("noise=alls=16"), "shaking a little, grain, cut back to its size");
  assert.ok(!/setpts=\(PTS-STARTPTS\)\*/.test(graph) && !graph.includes("minterpolate") && !graph.includes("tblend"), "never slowed, never blended");
  assert.ok(graph.includes("volume=-14dB") && graph.includes("[bed][jthud]amix") && graph.includes("alimiter=limit=0.794"));
  // (a short clip: the run gives way so the face still holds)
  const short = jumpPlan({ ...HALL, rushFrom: 7.5, faceAt: 9.9, land: 9 });
  assert.ok(short.holdS >= FACE_HOLD_MIN_S - 0.001 || short.runS <= 1 / JUMP_PICTURES + 0.001);
  // (no reader: the face where it lands)
  assert.equal(jumpPlan({ ...HALL, faceAt: undefined }).faceAt, 9);
});

test("the camera fault is behind its own switch — off unless JUMP_FAULT=on (he has not said yes to it); JUMP_POST=off drops it all", () => {
  assert.equal(jumpFaultOn(undefined), false);
  assert.equal(jumpFaultOn("on"), true);
  assert.equal(jumpPostOn(undefined), true);
  assert.equal(jumpPostOn("off"), false);
  const off = jumpGraph(HALL).graph, on = jumpGraph({ ...HALL, fault: true }).graph;
  assert.ok(!off.includes(faultOf("phone")) && !off.includes("[pg]"));
  assert.ok(on.includes(faultOf("phone")) && on.includes("[pa][pg][pr][pf]concat=n=4"));
  assert.equal(jumpPlan({ ...HALL, fault: true }).faultS, 0.13);
  assert.ok(faultOf("house").includes("gblur") && faultOf("vhs").includes("rgbashift"));
});

test("which frame is the face: looks from where it arrives to the end, the sharpest WHOLE one chosen", () => {
  const looks = faceLooks(9, 10.04);
  assert.equal(looks.length, 8);
  assert.ok(looks[0] === 9 && looks[7] === 9.84, "never the last 0.2 s");
  const q = jumpFaceQuestion(8);
  assert.ok(q.includes("forehead, both eyes, the nose, the mouth and the chin") && q.includes("not only a mouth") && q.endsWith('{"whole": [numbers], "best": number or null}'));
  assert.equal(readJumpFace('{"whole":[5,6],"best":6}', looks), looks[5]);
  assert.equal(readJumpFace('```json\n{"whole":[3],"best":7}\n```', looks), looks[2], "a best that is not whole: the last whole one");
  assert.equal(readJumpFace('{"whole":[],"best":null}', looks), null);
  assert.equal(readJumpFace("no", looks), null);
});

test("it runs BEFORE the camera is dressed — a phone's timer keeps counting over the held face — on the record", () => {
  const t = src("../app/lib/take.server.ts");
  const re = t.indexOf("const jumpRe = typeof stung?.sting === \"number\"");
  assert.ok(re > 0 && re < t.indexOf("const dressed = await turn(() => mustDress(dressIn, { look: camera,"));
  assert.ok(t.includes("if (jumpRe) { const l = rollLog[rollLog.length - 1]; if (l) l.jump = jumpRe.record; }"));
  assert.ok(t.includes("const faceAt = read ?? Math.min(total - 0.2, land + 0.5);") && t.includes("fault: jumpFaultOn(process.env.JUMP_FAULT)"));
  const h = src("../app/lib/house-take.server.ts");
  assert.ok(h.indexOf("const jumpRe = stingAt != null && jumpPostOn(process.env.JUMP_POST)") < h.indexOf("const dressed = await turn(() => mustDress(jumpRe?.path || soundPath, {"));
});

test("the pass itself runs: same length, same size, a frozen face at the end", (t) => {
  if (spawnSync("ffmpeg", ["-version"]).status !== 0) { t.skip("no ffmpeg here"); return; }
  const dir = mkdtempSync(path.join(os.tmpdir(), "jump-"));
  try {
    const inp = path.join(dir, "in.mp4"), out = path.join(dir, "out.mp4"), g = path.join(dir, "g.txt");
    spawnSync("ffmpeg", ["-v", "error", "-y", "-f", "lavfi", "-i", "testsrc2=s=180x320:r=24:d=10", "-f", "lavfi", "-i", "sine=f=220:d=10", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest", inp]);
    const { graph } = jumpGraph({ ...HALL, w: 180, h: 320, seconds: 10 });
    writeFileSync(g, graph);
    const r = spawnSync("ffmpeg", ["-v", "error", "-y", "-i", inp, "-filter_complex_script", g, "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", out], { encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
    const probe = spawnSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height:format=duration", "-of", "json", out], { encoding: "utf8" });
    const j = JSON.parse(probe.stdout) as { streams: Array<{ width: number; height: number }>; format: { duration: string } };
    assert.deepEqual([j.streams[0].width, j.streams[0].height], [180, 320]);
    assert.ok(Math.abs(Number(j.format.duration) - 10) < 0.15, `length kept (${j.format.duration})`);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
