/* THE DISK REPORT — admin only (2026-12-20). The renders disk (a Render persistent disk at data/renders) filled to 100%,
 * and every film failed at its last step: ffmpeg had nowhere to write the film ("Conversion failed!"). This says what is
 * on the disk, and clears the one kind of file the owner said may go:
 *
 *   GET  /web/lab/disk            → free space; each top folder's size; every file grouped by the shape of its name (a job
 *                                   id → {job}, a long hex id → *, digits → #), each group's count, size, oldest and newest
 *                                   day; the biggest files. Reads only.
 *   GET  /web/lab/disk?refs=1     → …and, per group, how much of it a film's record or a recent job still names
 *   POST /web/lab/disk  intent=clean [confirm=yes]
 *                                 → the engine's leftover WORKING COPIES (disk-guard.ts → isWorkingCopy: a take's room-sound
 *                                   and end-fade copies, the sound model's raw files) that nothing names and that are over
 *                                   6 h old. Without confirm=yes it only counts them. Nothing else is ever touched.
 *
 * Every other account gets a 404. */

import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import fs from "node:fs";
import path from "node:path";
import { db } from "../db.server";
import { isAdminEmail } from "../lib/admin.server";
import { requireWebIdentity } from "../lib/web-auth.server";
import { diskKindOf, isWorkingCopy, namesIn } from "../lib/disk-guard";

/** The walk stops at whichever comes first (and says so): 25 s, or 400,000 files. */
const WALK_MS = 25_000, WALK_MAX = 400_000;
const BIG_BYTES = 25e6, BIG_LIST = 40, KIND_LIST = 80;
/** A working copy younger than this is never cleared (a film may still be finishing with it). */
const COPY_MIN_AGE_MS = 6 * 3_600_000;
/** Every job this young, whatever its state, keeps the files it names (a retry may still want them). */
const JOB_KEEP_DAYS = 14;

const rendersDir = () => path.join(process.cwd(), "data", "renders");
const r1 = (x: number) => Math.round(x * 10) / 10;
const day = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Every file name a film's record (any asset, any state) or a recent or unfinished job names. */
async function namedFiles(): Promise<Set<string>> {
  const names = new Set<string>();
  let cursor: string | undefined;
  for (;;) {
    const rows = await db.asset.findMany({ select: { id: true, bodyJson: true, metaJson: true }, orderBy: { id: "asc" }, take: 1000, ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}) });
    for (const r of rows) { namesIn(r.bodyJson, names); namesIn(r.metaJson, names); }
    if (rows.length < 1000) break;
    cursor = rows[rows.length - 1].id;
  }
  const since = new Date(Date.now() - JOB_KEEP_DAYS * 86_400_000);
  const jobs = await db.job.findMany({ where: { OR: [{ createdAt: { gte: since } }, { status: { in: ["PENDING", "IN_PROGRESS"] } }] }, select: { payload: true } });
  for (const j of jobs) namesIn(j.payload, names);
  return names;
}

async function guard(request: Request): Promise<boolean> {
  const { account } = await requireWebIdentity(request);
  return isAdminEmail(account.email);
}

export const loader = async ({ request }: LoaderFunctionArgs) => {
  if (!(await guard(request))) return json({ error: "Not found" }, { status: 404 });
  const root = rendersDir();
  const withRefs = new URL(request.url).searchParams.get("refs") === "1";
  const named = withRefs ? await namedFiles() : null;
  let freeGb: number | null = null, totalGb: number | null = null;
  try { const st = fs.statfsSync(root); freeGb = r1((st.bavail * st.bsize) / 1e9); totalGb = r1((st.blocks * st.bsize) / 1e9); } catch { /* no statfs here */ }

  const t0 = Date.now();
  const kinds = new Map<string, { n: number; bytes: number; oldest: number; newest: number; sample: string; namedN: number; namedBytes: number }>();
  const folders = new Map<string, { n: number; bytes: number }>();
  const big: Array<{ file: string; bytes: number; at: number }> = [];
  let files = 0, bytes = 0, cut = "";
  const walk = (dir: string, top: string): void => {
    let entries: fs.Dirent[];
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const d of entries) {
      if (cut) return;
      if (files >= WALK_MAX) { cut = `stopped at ${WALK_MAX} files`; return; }
      if (Date.now() - t0 > WALK_MS) { cut = `stopped after ${WALK_MS / 1000} s`; return; }
      const full = path.join(dir, d.name);
      if (d.isDirectory()) { walk(full, top || d.name); continue; }
      if (!d.isFile()) continue;
      let st: fs.Stats;
      try { st = fs.statSync(full); } catch { continue; }
      files++; bytes += st.size;
      const folder = top || "(top)";
      const f = folders.get(folder) || { n: 0, bytes: 0 };
      f.n++; f.bytes += st.size; folders.set(folder, f);
      const kind = (top ? `${top}/` : "") + diskKindOf(d.name);
      const k = kinds.get(kind) || { n: 0, bytes: 0, oldest: st.mtimeMs, newest: st.mtimeMs, sample: d.name, namedN: 0, namedBytes: 0 };
      k.n++; k.bytes += st.size; k.oldest = Math.min(k.oldest, st.mtimeMs); k.newest = Math.max(k.newest, st.mtimeMs);
      if (named?.has(d.name)) { k.namedN++; k.namedBytes += st.size; }
      kinds.set(kind, k);
      if (st.size >= BIG_BYTES) big.push({ file: path.relative(root, full), bytes: st.size, at: st.mtimeMs });
    }
  };
  walk(root, "");

  const gb2 = (b: number) => Math.round((b / 1e9) * 100) / 100;
  return json({
    freeGb, totalGb, files, gb: r1(bytes / 1e9), seconds: r1((Date.now() - t0) / 1000), ...(cut ? { cut } : {}),
    folders: [...folders.entries()].sort((a, b) => b[1].bytes - a[1].bytes).map(([name, v]) => ({ name, n: v.n, gb: r1(v.bytes / 1e9) })),
    kinds: [...kinds.entries()].sort((a, b) => b[1].bytes - a[1].bytes).slice(0, KIND_LIST)
      .map(([kind, v]) => ({ kind, n: v.n, gb: gb2(v.bytes), oldest: day(v.oldest), newest: day(v.newest), sample: v.sample, ...(named ? { namedN: v.namedN, namedGb: gb2(v.namedBytes) } : {}) })),
    biggest: big.sort((a, b) => b.bytes - a.bytes).slice(0, BIG_LIST).map((b) => ({ file: b.file, mb: Math.round(b.bytes / 1e6), day: day(b.at) })),
  });
};

export const action = async ({ request }: ActionFunctionArgs) => {
  if (!(await guard(request))) return json({ error: "Not found" }, { status: 404 });
  const form = await request.formData();
  if (form.get("intent") !== "clean") return json({ error: "unknown intent" }, { status: 400 });
  const really = form.get("confirm") === "yes";
  const root = rendersDir();
  const named = await namedFiles();
  const cutoff = Date.now() - COPY_MIN_AGE_MS;
  let n = 0, bytes = 0, keptNamed = 0, keptYoung = 0;
  const sample: string[] = [];
  for (const d of fs.readdirSync(root, { withFileTypes: true })) {
    if (!d.isFile() || !isWorkingCopy(d.name)) continue;
    const full = path.join(root, d.name);
    let st: fs.Stats;
    try { st = fs.statSync(full); } catch { continue; }
    if (named.has(d.name)) { keptNamed++; continue; }
    if (st.mtimeMs > cutoff) { keptYoung++; continue; }
    if (really) { try { fs.rmSync(full, { force: true }); } catch { continue; } }
    n++; bytes += st.size;
    if (sample.length < 12) sample.push(d.name);
  }
  console.log(`[disk] ${really ? "cleared" : "would clear"} ${n} working cop${n === 1 ? "y" : "ies"} (${(bytes / 1e9).toFixed(2)} GB); kept ${keptNamed} a film or job names, ${keptYoung} under 6 h old`);
  let freeGb: number | null = null;
  try { const st = fs.statfsSync(root); freeGb = r1((st.bavail * st.bsize) / 1e9); } catch { /* no statfs here */ }
  return json({ really, files: n, gb: Math.round((bytes / 1e9) * 100) / 100, keptNamed, keptYoung, freeGb, sample });
};
