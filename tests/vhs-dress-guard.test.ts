/* THE DRESS NEVER FAILS SILENTLY (2026-12-13). A Creepy VHS take, "The Hallway Watcher", reached a member as the RAW engine
 * file — clean HD, no tape, no sound treatment — and its record said only "dressed": false. The cause: ffmpeg's vibrato
 * (the tape's wow and flutter) now and then hands out NaN from an uninitialised delay line, and the AAC encoder refuses
 * it ("Input contains (near) NaN/+-Inf") — the whole dress failed at random, 4 runs in 10 here. Now:
 *   - the tape's sound is made sane after its vibrato (VHS_SANE);
 *   - a failed full tape falls back to the old plain tape (vhsPlainDress), a held phone to the unheld one;
 *   - every try is recorded (meta.dress, shown by the archive's ?timing), with ffmpeg's last words;
 *   - a take nothing would dress is never shipped: mustDress fails the job [NO-RETRY] (refunded);
 *   - the one-take direction says the time of day picked; the one-take writer adds no entrance the idea lacks. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { spawnSync } from "node:child_process";
import { VHS_SANE, dressFilter, filtersIn } from "../app/lib/camera-dress.ts";
import { heldFor, takePrompt, TAKE_IDEAS } from "../app/lib/take.ts";
import { ONE_TAKE_SHOT } from "../app/lib/footage-film.ts";

const read = (p: string) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const base = { w: 1920, h: 1080, font: "/f.ttf", seconds: 10, stamp: { date: "OCT 14", time: "9:41 PM" } } as const;

test("the tape's sound: every vibrato is followed by the sanitiser, before the mix", () => {
  const g = dressFilter({ look: "vhs", ...base }).filter;
  const sa = g.split(";").find((c) => c.endsWith("[sa]")) || "";
  assert.ok(sa.includes("vibrato") && sa.lastIndexOf(VHS_SANE) > sa.lastIndexOf("vibrato"), sa);
  assert.equal(VHS_SANE, "aeval=exprs='if(isnan(val(0))+isinf(val(0)),0,clip(val(0),-1,1))'");
  // (the chewed tape too)
  assert.ok(dressFilter({ look: "vhs", ...base, tape: { wear: "chewed", year: 1986 } }).filter.includes(VHS_SANE));
});

test("the plain tape: the old dress — 4:3, PLAY, the counter, no vibrato, its sound outside the graph", () => {
  const d = dressFilter({ look: "vhs", ...base, plain: true });
  assert.ok(d.filter.startsWith("[0:v]") && d.filter.endsWith("format=yuv420p[v]") && !d.audioInGraph);
  assert.ok(d.filter.includes("text='PLAY'") && d.filter.includes("pts\\:gmtime") && d.filter.includes("pad=854:480:"), "at the tape's 480 lines, as the full dress");
  assert.ok(!/vibrato|anoisesrc|aevalsrc/.test(d.filter + (d.audio || "")) && /highpass/.test(d.audio || ""));
  // (the full tape is untouched by the flag's absence)
  assert.notEqual(dressFilter({ look: "vhs", ...base }).filter, d.filter);
});

test("filtersIn names each filter once — what the server probe checks against `ffmpeg -filters`", () => {
  const names = filtersIn(dressFilter({ look: "vhs", ...base }).filter);
  for (const f of ["scale", "crop", "curves", "gblur", "blend", "drawtext", "chromashift", "noise", "vstack", "drawgrid", "vibrato", "aeval", "anoisesrc", "aevalsrc", "amix"]) assert.ok(names.includes(f), f);
  assert.equal(new Set(names).size, names.length);
  assert.deepEqual(filtersIn("[0:v]scale=2:2,drawtext=text='a,b=c'[v];[0:a]volume=1[a]"), ["scale", "drawtext", "volume"]);
});

test("dressTake: tries recorded, the tape falls back to plain, the phone to unheld; mustDress fails [NO-RETRY]", () => {
  const s = read("app/lib/take.server.ts");
  assert.ok(s.includes('export type DressTry = { look: string; variant: "full" | "plain" | "unheld"; ok: boolean; ms: number; err?: string; timedOut?: boolean };'));
  assert.ok(s.includes('if (look.look === "vhs") return dressOnce(inPath, look, "plain", tries, lim.plainMs ?? DRESS_PLAIN_MS, lim);'));
  assert.ok(s.includes('if (look.look === "phone" && heldHand(look)) return dressOnce(inPath, look, "unheld", tries, lim.plainMs ?? DRESS_PLAIN_MS, lim);'));
  assert.ok(s.includes("throw new Error(`[NO-RETRY] the ${look.look} look would not render"));
  // limits scaled to the server (2026-12-13): full 150 s, plain 90 s, then fail and refund — never 600 s; each try
  // logged with its wall time and checkpointed as it ends; a caller that goes away kills its ffmpeg
  assert.ok(s.includes("export const DRESS_FULL_MS = 150_000;") && s.includes("export const DRESS_PLAIN_MS = 90_000;") && !s.includes("600_000"));
  assert.ok(s.includes("export const DRESS_OTHER_FULL_MS = 300_000;") && s.includes('(look === "vhs" ? DRESS_FULL_MS : DRESS_OTHER_FULL_MS)') && s.includes("lim.fullMs ?? dressFullMs(look.look)"));
  assert.ok(s.includes('"-preset", d.preset || "medium"') && s.includes('"+faststart", out], left, lim.signal);'));
  assert.ok(s.includes("dressed in ${(ms / 1000).toFixed(1)} s") && s.includes("try { await lim.onTry?.(tries.slice()); }"));
  assert.ok(s.includes('signal?.addEventListener("abort", kill, { once: true });'));
  assert.ok(s.includes("dressTries, { onTry: (t) => ckpt({ ckDress: JSON.stringify(t) }) })"));
  assert.ok(read("app/lib/house-take.server.ts").includes("dressTries, { onTry: (t) => ckpt({ ckDress: JSON.stringify(t) }) })"));
  // the lab probe: its own hard cap, its ffmpeg killed when the request goes away
  const lab = read("app/routes/web.lab.ffmpeg.tsx");
  assert.ok(lab.includes("const LAB_CLIP_MS = 30_000, LAB_FULL_MS = 60_000, LAB_PLAIN_MS = 30_000;") && lab.includes("{ fullMs: LAB_FULL_MS, plainMs: LAB_PLAIN_MS, signal: request.signal }"));
  // ?timing reads a job still making (or failed) too
  assert.ok(read("app/routes/web.archive.tsx").includes("dress = typeof p.ckDress === \"string\" ? JSON.parse(p.ckDress) : null;"));
  assert.ok(!s.includes("shipping the take as it is"), "the raw take is never shipped as finished");
  assert.ok(s.includes("const dressed = await turn(() => mustDress(") && s.includes("        dress: dressTries,\n"));
  // the house camera, the doorbell and POV (house-take) too
  const h = read("app/lib/house-take.server.ts");
  assert.ok(h.includes("const dressed = await turn(() => mustDress(jumpRe?.path || soundPath,") && h.includes("        dress: m.dressTries,\n") && !/\bdressTake\(/.test(h));
  // a film's moment keeps its tries when one failed
  const f = read("app/lib/footage-film.server.ts");
  assert.equal((f.match(/\.\.\.\(m\.dressTries\.length \? \{ dress: m\.dressTries \} : \{\}\)/g) || []).length, 2);
  // …and the film's (a one take is a film of one moment) whole record has them, every moment's, at the top
  assert.ok(f.includes("dress: made.flatMap((x) => (x.m.dress || []).map((t) => ({ moment: x.i + 1, ...t }))),"));
  assert.ok(read("app/routes/web.archive.tsx").includes("left: x.left ?? null, dress: x.dress ?? null, castCheck: x.castCheck ?? null, steps: x.steps ?? null, rollLog: x.rollLog ?? null,"));
  // …and a moment that would not dress fails the whole film — never left out and rolled again as one take
  // (a house film's pictures, drawn first, and its rolls — and a handheld moment's: 2026-12-13)
  assert.equal((f.match(/if \(DRESS_FAILED\.test\(String\(\(e as Error\)\?\.message \?\? e\)\)\) throw e; await leave\(i, /g) || []).length, 3);
  assert.ok(new RegExp("\\[NO-RETRY\\] the \\w+ look would not render").test("[NO-RETRY] the vhs look would not render (2 tries)"));
  // [NO-RETRY] is terminal at once, and a terminal failure gives the tokens back
  const q = read("app/lib/job-queue.server.ts");
  assert.ok(q.includes("const noRetry = /\\[NO-RETRY\\]/.test(lastError || \"\");") && q.includes('noRetry || job.attempts + 1 >= MAX_ATTEMPTS ? "FAILED" : "PENDING"'));
  // ?timing shows it
  const a = read("app/routes/web.archive.tsx");
  assert.ok(a.includes("dress = m.dress ?? null;") && a.includes("timing, motion, take, dress, castCheck, steps, rollLog,"));
});

test("the server probe is admin-only and spends nothing", () => {
  const r = read("app/routes/web.lab.ffmpeg.tsx");
  assert.ok(r.includes('if (!isAdminEmail(account.email)) return json({ error: "Not found" }, { status: 404 });'));
  assert.ok(r.includes('"-filters"') && r.includes("testsrc2=") && r.includes("fs.rmSync(f, { force: true })"));
  assert.ok(!/replicate|fal\.|anthropic|spendTokens/i.test(r));
});

test("the direction says the time of day picked — never 'at night… its little lamp on' on an evening tape", () => {
  for (const c of ["vhs", "camcorder", "phone", "pov", "bare"] as const) {
    for (const tod of ["day", "evening"]) {
      const l = heldFor(c, tod);
      assert.ok(!/at night|little lamp/.test(l) && l.includes(tod === "day" ? "in the daytime" : "in the evening"), `${c} ${tod}: ${l}`);
    }
    assert.equal(heldFor(c, "night"), heldFor(c));
  }
  assert.ok(heldFor("vhs").includes("at night") && heldFor("house", "evening") === heldFor("house"));
  const p = takePrompt({ ...TAKE_IDEAS[1], tod: "evening" }, "vhs");
  assert.ok(p.startsWith("Shot on an old VHS camcorder held in one hand, in the evening") && !p.includes("at night"), p.slice(0, 200));
  assert.ok(read("app/lib/take.server.ts").includes("const lit: typeof take = opts.tod ? { ...stopped, tod: opts.tod } : stopped;"));
  assert.ok(read("app/lib/footage-film.server.ts").includes("shopId: opts.shopId, camera, aspect, ...(tod ? { tod } : {}),"));
});

test("the one-take writer adds no entrance the idea does not have", () => {
  assert.ok(ONE_TAKE_SHOT.includes("NO ENTRANCE THE IDEA DOES NOT HAVE") && ONE_TAKE_SHOT.includes("THERE IN THE FIRST FRAME") && ONE_TAKE_SHOT.includes("never written stepping, walking or coming in"));
});

// THE FAILURE ITSELF, on this machine's ffmpeg (skipped without one): the tape's sound chain, made five times, never
// hands the AAC encoder a NaN once the sanitiser is in it
const ff = spawnSync("ffmpeg", ["-version"], { encoding: "utf8" }).status === 0;
test("the tape's sound encodes every time (real ffmpeg)", { skip: !ff && "no ffmpeg" }, () => {
  const g = dressFilter({ look: "vhs", ...base }).filter.split(";").filter((c) => !c.includes(":v]") && !/^\[(?:p|p1|p2|ra|tk|hd|hl|m)\]|^color=/.test(c) && /\[(?:sa|hiss|fx|a)\]$/.test(c)).join(";");
  for (let i = 0; i < 5; i++) {
    const r = spawnSync("ffmpeg", ["-v", "error", "-f", "lavfi", "-i", "sine=f=300:d=10", "-filter_complex", g, "-map", "[a]", "-c:a", "aac", "-f", "null", "-"], { encoding: "utf8" });
    assert.ok(r.status === 0 && !/NaN/.test(r.stderr), r.stderr.slice(-300));
  }
});
