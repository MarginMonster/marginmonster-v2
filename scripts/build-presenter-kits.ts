/* Build the STOCK cast's character kits (see app/lib/presenter-kit-core.ts) into public/kits/<id>/ and
 * record them in app/lib/presenter-kits.json. Run on a developer machine — the files are committed, so
 * production never spends anything on the stock cast and every merchant sees them instantly.
 *
 *   npx vite-node scripts/build-presenter-kits.ts -- [--spin] [--cuts] [--look N] [--respin] [--rematte] [--reframe] [--asis] [--tmp <dir>] [--jobs 3] [id …]
 *
 *   --spin    only the full-body rotations       --cuts   only the portrait cut-outs   (default: both)
 *   --look N  only outfit N (0 = Casual … 3 = Street); default: every outfit the presenter has a portrait for
 *   --respin  throw away the turn (keep the still) and roll a new one — for a turn the check below says
 *             is not one full rotation, or one that looks wrong
 *   --rematte run the second matting pass (fillMatte) on the turn already saved in --tmp and cut the
 *             frames again — for kits built before that pass existed (a cent or two each; the one-way
 *             mask is kept beside it as matte-fwd.mp4, so it can be run again)
 *   --reframe cut the frames again from the turn already saved in --tmp (free — no generation), after a
 *             change to how frames are picked or cropped
 *   --asis    the portrait is ALREADY a head-to-toe studio picture (the preview stock characters' are): it is
 *             the still the turn starts from — no full-body still is drawn, so the figure that turns is the
 *             portrait itself, and a face the still model would refuse or "fix" is never shown to it
 *   --tmp     where the intermediate still / turn / mask / contact sheet are kept (default: the OS temp dir)
 *   no ids    = every live presenter, the private cast and the stock characters
 *
 * A step whose output is already there is skipped.
 *
 * Every rotation is MEASURED as it is built (measureTurn): a true full turn gets its direction written
 * to "dir" (1 / -1) in presenter-kits.json; one that turned half-way and came back gets "dir": 0 and is
 * not shown to anyone until it is re-rolled. Still LOOK at the contact sheet (<tmp>/<id>/sheet.jpg, or
 * <tmp>/<id>/look<N>/sheet.jpg) before committing — the measurement knows it is a full turn, not whether
 * the clothes stayed the same on the way round.
 *
 * REPLICATE_API_TOKEN is read from .env and never printed. About $0.43 a rotation (2026-11). */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { LIVE_AVATARS, PRIVATE_AVATARS, STOCK_CHARACTERS, PREVIEW_STOCK_CHARACTERS, AVATAR_BY_ID, OUTFITS, STYLE_SEP, baseAvatarId, styleId } from "../app/lib/avatars";
import { lookPrefix, type SpinMeta } from "../app/lib/presenter-kits";
import { buildSpin, cutOutPortrait, fillMatte, matteByFrames, measureTurn, spinFrames, spinSheet, type KitSpin, type KitTools } from "../app/lib/presenter-kit-core";

const root = process.cwd();
const envFile = path.join(root, ".env");
const env: Record<string, string> = {};
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, "utf8").split(/\r?\n/)) {
    const m = /^([A-Z0-9_]+)=(.*)$/.exec(line);
    if (m) env[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
  }
}
const token = process.env.REPLICATE_API_TOKEN || env.REPLICATE_API_TOKEN || "";

const argv = process.argv.slice(2).filter((a) => a !== "--");
const flag = (name: string) => argv.includes(name);
const value = (name: string) => { const i = argv.indexOf(name); return i >= 0 ? argv[i + 1] : undefined; };
const valued = new Set(["--tmp", "--jobs", "--look"]);
const ids = argv.filter((a, i) => !a.startsWith("--") && !valued.has(argv[i - 1]));
const rematte = flag("--rematte");
const reframe = flag("--reframe") || rematte;
const respin = flag("--respin");
const asIs = flag("--asis");
const doSpin = flag("--spin") || respin || reframe || !flag("--cuts");
const doCuts = flag("--cuts") || !(flag("--spin") || respin || reframe);
const onlyLook = value("--look") === undefined ? null : Math.max(0, Math.min(OUTFITS.length - 1, parseInt(value("--look") as string, 10) || 0));
const tmpRoot = path.resolve(value("--tmp") || path.join(os.tmpdir(), "easymode-kits"));
const jobs = Math.max(1, Math.min(6, parseInt(value("--jobs") || "3", 10) || 3));
if (!token && !(reframe && !rematte && !doCuts)) { console.error("REPLICATE_API_TOKEN is not set (.env)"); process.exit(1); }

const cast = ids.length ? ids : [
  ...[...LIVE_AVATARS, ...PRIVATE_AVATARS, ...STOCK_CHARACTERS, ...PREVIEW_STOCK_CHARACTERS].map((a) => a.id),
  // …and every STYLE of a stock character, each a kit of its own ("howl~film")
  ...STOCK_CHARACTERS.flatMap((a) => (a.styles || []).map((s) => styleId(a.id, s.key))),
];
const manifestFile = path.join(root, "app", "lib", "presenter-kits.json");
type Entry = { cuts?: number; v?: number; spins?: Array<SpinMeta | null> };
const pause = (ms: number) => { Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms); };
/** Windows refuses to open a file for a moment after something else touched it (a virus scanner, the
 *  type-checker, git). Try again for a second before believing it. */
function patiently<T>(what: () => T): T {
  for (let i = 0; ; i++) {
    try { return what(); } catch (e) { if (i >= 20) throw e; pause(60); }
  }
}
/** The manifest as it is on disk. No file = no kits yet; a file that can't be READ is an error, never
 *  "empty" — the next write would then keep one presenter's entry and silently drop everyone else's. */
const readManifest = (): Record<string, Entry> => {
  if (!fs.existsSync(manifestFile)) return {};
  return patiently(() => JSON.parse(fs.readFileSync(manifestFile, "utf8")) as Record<string, Entry>);
};
// Several rotations build at once; each re-reads the file before writing its own part so none is lost.
// Written beside the file and moved over it, so nothing ever reads half a manifest.
const record = (id: string, change: (e: Entry) => Entry) => {
  const all = readManifest();
  all[id] = change(all[id] || {});
  const sorted = Object.fromEntries(Object.keys(all).sort().map((k) => [k, all[k]]));
  const tmp = `${manifestFile}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(sorted, null, 2) + "\n");
  try { patiently(() => fs.renameSync(tmp, manifestFile)); } catch (e) { fs.rmSync(tmp, { force: true }); throw e; }
};
const pct = (x: number) => `${x >= 0 ? "+" : ""}${(x * 100).toFixed(2)}%`;

/** A STYLE of a stock character ("howl~film" — stock-characters.ts) has a kit of its own, under its own id:
 *  one portrait (the style's picture), so one cut-out and one rotation, made from the style's own words.
 *  The owner, 2026-11-24, on Howl's film look the day it shipped: "No 3D option for Howl new style". */
const styleOf = (id: string) => {
  const base = id.includes(STYLE_SEP) ? AVATAR_BY_ID[baseAvatarId(id)] : undefined;
  const style = base?.styles?.find((s) => styleId(base.id, s.key) === id);
  return base && style ? { base, style } : null;
};
/** Where a presenter's portrait in one outfit is — a style has only its one. */
const portraitOf = (id: string, v: number): string => {
  const st = styleOf(id);
  if (st) return v === 0 ? path.join(root, "public", ...st.style.img.split("?")[0].split("/").filter(Boolean)) : "";
  return path.join(root, "public", "avatars", `${id}_${v}.jpg`);
};

async function one(id: string, look: number | null): Promise<void> {
  const st = styleOf(id);
  const avatar = st ? { ...st.base, continuity: st.style.continuity || st.base.continuity } : AVATAR_BY_ID[id];
  if (!avatar) throw new Error(`unknown presenter "${id}"`);
  const tag = look === null ? id : `${id} ${st ? st.style.label.toLowerCase() : OUTFITS[look].label.toLowerCase()}`;
  const tools: KitTools = { token, ffmpeg: "ffmpeg", ffprobe: "ffprobe", log: (m) => console.log(`  [${tag}] ${m}`) };
  const outDir = path.join(root, "public", "kits", id);
  const portrait = (v: number) => portraitOf(id, v);
  if (look === null) {
    // the cut-outs: one job per presenter
    let made = 0;
    for (let v = 0; v < OUTFITS.length; v++) {
      const out = path.join(outDir, `o${v}.webp`);
      if (fs.existsSync(out)) { made++; continue; }
      if (!fs.existsSync(portrait(v))) continue;
      await cutOutPortrait(tools, portrait(v), out, path.join(tmpRoot, id));
      made++;
    }
    record(id, (e) => ({ ...e, cuts: made, v: e.v || 1, spins: e.spins || [] }));
    console.log(`[${id}] ${made} portrait cut-outs`);
    return;
  }
  // one rotation: this presenter in this outfit
  const prefix = lookPrefix(look);
  const tmpDir = look === 0 ? path.join(tmpRoot, id) : path.join(tmpRoot, id, `look${look}`);
  const turn = path.join(tmpDir, "turn.mp4");
  const matte = path.join(tmpDir, "matte.mp4");
  const built = fs.existsSync(path.join(outDir, `${prefix}s00.webp`)) && !!readManifest()[id]?.spins?.[look]?.n;
  if (built && !respin && !reframe) { console.log(`[${tag}] rotation already built — skipping`); return; }
  let spin: KitSpin;
  if (reframe) {
    if (!fs.existsSync(turn) || (!fs.existsSync(matte) && !rematte)) { console.log(`[${tag}] no saved turn in ${tmpDir} to cut again — skipping`); return; }
    if (rematte && (avatar.kind === "cartoon" || avatar.kind === "monster")) {
      // not a person: the mask is made again from nothing, frame by frame
      await matteByFrames(tools, turn, matte, tmpDir);
    } else if (rematte) {
      // always start from the one-way mask, so running this twice doesn't fill a mask that is already filled
      const oneWay = path.join(tmpDir, "matte-fwd.mp4");
      if (fs.existsSync(oneWay)) fs.copyFileSync(oneWay, matte); else fs.copyFileSync(matte, oneWay);
      await fillMatte(tools, turn, matte, tmpDir);
    }
    spin = await spinFrames(tools, turn, matte, outDir, prefix);
  } else {
    if (respin) for (const f of [turn, matte, path.join(tmpDir, "sheet.jpg")]) fs.rmSync(f, { force: true });
    if (asIs && !fs.existsSync(path.join(tmpDir, "still.jpg"))) { fs.mkdirSync(tmpDir, { recursive: true }); fs.copyFileSync(portrait(look), path.join(tmpDir, "still.jpg")); }
    spin = await buildSpin(tools, { portrait: portrait(look), outDir, prefix, tmpDir, look: { continuity: avatar.continuity, kind: avatar.kind } });
  }
  await spinSheet(tools, outDir, prefix, spin, path.join(tmpDir, "sheet.jpg"), 12);
  const shape = await measureTurn(tools, outDir, prefix, spin);
  record(id, (e) => {
    const spins = [...(e.spins || [])];
    while (spins.length <= look) spins.push(null);
    spins[look] = { n: spin.frames, w: spin.w, h: spin.h, dir: shape.full ? shape.dir : 0 };
    // frames replaced under the same names → a new version, so no browser keeps the old ones
    return { ...e, cuts: e.cuts || 0, v: built ? (e.v || 1) + 1 : e.v || 1, spins };
  });
  console.log(`[${tag}] rotation: ${spin.frames} frames ${spin.w}x${spin.h}, slides ${pct(shape.first)} then ${pct(shape.second)} of its width a frame, back ${shape.back.toFixed(2)}× the front → ${shape.full ? `a full turn (dir ${shape.dir})` : "NOT a full turn — re-roll it with --respin"}`);
}

// the work list: a presenter's cut-outs, then one entry per outfit that has a portrait
const queue: Array<{ id: string; look: number | null }> = [];
for (const id of cast) {
  if (doCuts) queue.push({ id, look: null });
  if (doSpin) {
    for (let v = 0; v < OUTFITS.length; v++) {
      if (onlyLook !== null && v !== onlyLook) continue;
      if (fs.existsSync(portraitOf(id, v))) queue.push({ id, look: v });
    }
  }
}
const failed: string[] = [];
await Promise.all(Array.from({ length: Math.min(jobs, queue.length) }, async () => {
  for (;;) {
    const job = queue.shift();
    if (!job) return;
    try { await one(job.id, job.look); }
    catch (e) { failed.push(`${job.id}${job.look === null ? "" : `/${job.look}`}`); console.error(`[${job.id}${job.look === null ? "" : ` look ${job.look}`}] FAILED: ${e instanceof Error ? e.message : e}`); }
  }
}));
const kits = readManifest();
const notFull = cast.flatMap((id) => (kits[id]?.spins || []).map((m, v) => (m && m.n && m.dir !== 1 && m.dir !== -1 ? `${id}/${v}` : "")).filter(Boolean));
if (notFull.length) console.log(`not a full turn yet: ${notFull.join(" ")}`);
console.log(failed.length ? `done — FAILED: ${failed.join(", ")}` : "done");
process.exit(failed.length ? 1 : 0);
