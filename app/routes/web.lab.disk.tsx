/* THE DISK REPORT — admin only, read only (2026-12-20). The renders disk (a 50 GB Render persistent disk at data/renders)
 * filled to 100%, and every film failed at its last step: ffmpeg had nowhere to write the film ("Conversion failed!").
 * This says what is on the disk without opening, moving or deleting anything:
 *
 *   GET /web/lab/disk → free space; each top folder's size; every file grouped by the shape of its name (a job id → {job},
 *                       a long hex id → *, digits → #), each group's count, size, oldest and newest day; the biggest files
 *
 * Every other account gets a 404. */

import type { LoaderFunctionArgs } from "@remix-run/node";
import { json } from "@remix-run/node";
import fs from "node:fs";
import path from "node:path";
import { isAdminEmail } from "../lib/admin.server";
import { requireWebIdentity } from "../lib/web-auth.server";
import { diskKindOf } from "../lib/disk-guard";

/** The walk stops at whichever comes first (and says so): 25 s, or 400,000 files. */
const WALK_MS = 25_000, WALK_MAX = 400_000;
const BIG_BYTES = 25e6, BIG_LIST = 40, KIND_LIST = 80;

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { account } = await requireWebIdentity(request);
  if (!isAdminEmail(account.email)) return json({ error: "Not found" }, { status: 404 });
  const root = path.join(process.cwd(), "data", "renders");
  const r1 = (x: number) => Math.round(x * 10) / 10;
  const day = (ms: number) => new Date(ms).toISOString().slice(0, 10);
  let freeGb: number | null = null, totalGb: number | null = null;
  try { const st = fs.statfsSync(root); freeGb = r1((st.bavail * st.bsize) / 1e9); totalGb = r1((st.blocks * st.bsize) / 1e9); } catch { /* no statfs here */ }

  const t0 = Date.now();
  const kinds = new Map<string, { n: number; bytes: number; oldest: number; newest: number; sample: string }>();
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
      const k = kinds.get(kind) || { n: 0, bytes: 0, oldest: st.mtimeMs, newest: st.mtimeMs, sample: d.name };
      k.n++; k.bytes += st.size; k.oldest = Math.min(k.oldest, st.mtimeMs); k.newest = Math.max(k.newest, st.mtimeMs);
      kinds.set(kind, k);
      if (st.size >= BIG_BYTES) big.push({ file: path.relative(root, full), bytes: st.size, at: st.mtimeMs });
    }
  };
  walk(root, "");

  return json({
    freeGb, totalGb, files, gb: r1(bytes / 1e9), seconds: r1((Date.now() - t0) / 1000), ...(cut ? { cut } : {}),
    folders: [...folders.entries()].sort((a, b) => b[1].bytes - a[1].bytes).map(([name, v]) => ({ name, n: v.n, gb: r1(v.bytes / 1e9) })),
    kinds: [...kinds.entries()].sort((a, b) => b[1].bytes - a[1].bytes).slice(0, KIND_LIST)
      .map(([kind, v]) => ({ kind, n: v.n, gb: Math.round((v.bytes / 1e9) * 100) / 100, oldest: day(v.oldest), newest: day(v.newest), sample: v.sample })),
    biggest: big.sort((a, b) => b.bytes - a.bytes).slice(0, BIG_LIST).map((b) => ({ file: b.file, mb: Math.round(b.bytes / 1e6), day: day(b.at) })),
  });
};
