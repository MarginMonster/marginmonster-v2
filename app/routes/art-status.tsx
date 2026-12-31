/* Diagnostics for the self-forging art systems — open /art-status in a
 * browser to see exactly which style tiles / ad-template files exist on the
 * server's disk and why any render failed (the builders' recent activity
 * log). Read-only, no secrets: env vars are reported as present/absent only. */

import type { LoaderFunctionArgs } from "@remix-run/node";
import fs from "node:fs";
import path from "node:path";
import { artLogEntries } from "../lib/art-log.server";
import { emailEnabled } from "../lib/email-provider.server";
import { ffmpegTurns } from "../lib/ffmpeg-turn";
import { memoryReport } from "../lib/memwatch.server";
import { stripeWebhookReady } from "../lib/stripe.server";
import { isMotionClip } from "../lib/story-motion";

/** The renders disk: how full it is, and how much of it the kept story clips take (story-motion.ts — a
 *  story whose pictures move keeps a clip a scene for a week). Numbers only. Nobody can read the
 *  server's log, where the cleanup sweep prints the same figure a few times a day. */
function rendersDisk(): { totalGb: number; freeGb: number; usedPct: number; storyClips: number; storyClipsMb: number } | null {
  try {
    const dir = path.join(process.cwd(), "data", "renders");
    const st = fs.statfsSync(dir);
    const totalGb = (st.blocks * st.bsize) / 1e9, freeGb = (st.bavail * st.bsize) / 1e9;
    let storyClips = 0, bytes = 0;
    for (const n of fs.readdirSync(dir)) {
      if (!isMotionClip(n)) continue;
      storyClips++;
      try { bytes += fs.statSync(path.join(dir, n)).size; } catch { /* vanished */ }
    }
    const r1 = (x: number) => Math.round(x * 10) / 10;
    return { totalGb: r1(totalGb), freeGb: r1(freeGb), usedPct: totalGb > 0 ? Math.round((1 - freeGb / totalGb) * 100) : 0, storyClips, storyClipsMb: Math.round(bytes / 1e6) };
  } catch { return null; }
}

/** Upload-directory health WITHOUT naming the files. See the call site. */
function uploadHealth(dir: string): { count: number; emptyFiles: number; totalKb: number; newest: string | null } {
  try {
    const files = fs.readdirSync(dir).filter((f) => !f.startsWith("."));
    let totalKb = 0;
    let emptyFiles = 0;
    let newest = 0;
    for (const f of files) {
      const st = fs.statSync(path.join(dir, f));
      totalKb += Math.round(st.size / 1024);
      if (st.size === 0) emptyFiles++;
      newest = Math.max(newest, st.mtime.getTime());
    }
    return { count: files.length, emptyFiles, totalKb, newest: newest ? new Date(newest).toISOString() : null };
  } catch {
    return { count: 0, emptyFiles: 0, totalKb: 0, newest: null };
  }
}

/** File COUNT only — one readdir, and NO per-file stat. listDir below stats
 *  every entry, and these two directories hold ~1,000 of the app's own art
 *  files, so serving the full listing to anonymous callers meant ~968
 *  synchronous statSync calls per request on a single-instance web service.
 *  That is the same event-loop starvation that already got this instance
 *  killed once by Render's 5-second health check, except anyone who knows the
 *  URL can trigger it. The health question ("did the art build?") needs the
 *  count; only the names need the diagnostics key. */
function countDir(dir: string): { count: number } {
  try {
    return { count: fs.readdirSync(dir).filter((f) => !f.startsWith(".")).length };
  } catch {
    return { count: 0 };
  }
}

function listDir(dir: string): { name: string; kb: number; mtime: string }[] {
  try {
    return fs
      .readdirSync(dir)
      .filter((f) => !f.startsWith("."))
      .map((f) => {
        const st = fs.statSync(path.join(dir, f));
        return { name: f, kb: Math.round(st.size / 1024), mtime: st.mtime.toISOString() };
      })
      .sort((a, b) => (a.name < b.name ? -1 : 1));
  } catch {
    return [];
  }
}

/** Generation health — why merchant renders fail, readable without shell
 * access. Public, so it carries NO merchant content: job type/status/age and
 * the error MESSAGE only, with URLs, emails and long tokens scrubbed. */
function scrub(s: string): string {
  return s
    .replace(/https?:\/\/\S+/g, "[url]")
    .replace(/[\w.+-]+@[\w.-]+\.\w+/g, "[email]")
    .replace(/\b[A-Za-z0-9_-]{32,}\b/g, "[token]")
    .slice(0, 300);
}

async function generationHealth(includeFailureText = false) {
  try {
    const { db } = await import("../db.server");
    const since = new Date(Date.now() - 24 * 3600_000);
    const jobs = await db.job.findMany({
      where: { type: { in: ["GENERATE_VIDEO_AD", "GENERATE_IMAGE_AD", "GENERATE_BLOG_POST"] }, updatedAt: { gte: since } },
      orderBy: { updatedAt: "desc" },
      take: 60,
      select: { type: true, status: true, attempts: true, updatedAt: true, lastError: true },
    });
    const counts: Record<string, number> = {};
    for (const j of jobs) counts[`${j.type.replace("GENERATE_", "").toLowerCase()}:${j.status}`] = (counts[`${j.type.replace("GENERATE_", "").toLowerCase()}:${j.status}`] || 0) + 1;
    const failures = jobs
      .filter((j) => j.lastError)
      .slice(0, 10)
      .map((j) => ({
        type: j.type.replace("GENERATE_", "").toLowerCase(),
        status: j.status,
        attempts: j.attempts,
        minsAgo: Math.round((Date.now() - j.updatedAt.getTime()) / 60000),
        error: scrub(j.lastError || ""),
      }));
    // IS ANYTHING BEING MADE RIGHT NOW — of ANY kind. `last24h` counts three kinds of job; a song, a video
    // edit, a re-rolled shot, a presenter forge and a catalogue import are not among them, so "nothing in
    // progress" there did not mean the site was idle (and a deploy restarts the server under whatever is
    // running). `running` is every job in hand; `waiting` is every job that could start this minute — a
    // drop scheduled for next week is not waiting. `lanes` says which lanes have a job in hand in THIS
    // process (lib/job-lanes.ts).
    const due = { status: "PENDING" as const, attempts: { lt: 3 }, OR: [{ runAt: null }, { runAt: { lte: new Date() } }] };
    const kits = (await import("../lib/presenter-kit.server")).spinsInHand();
    const [running, waiting] = await Promise.all([db.job.count({ where: { status: "IN_PROGRESS" } }), db.job.count({ where: due })]);
    let lanes: Record<string, boolean> | null = null;
    let slots: Record<string, string> | null = null;
    try { const q = await import("../lib/job-queue.server"); lanes = q.lanesHeld(); slots = q.laneSlotsInUse(); } catch { /* the counts above still answer the question */ }
    // (…and SCRIPTS being written — script-jobs.server.ts: they live in this process, so a deploy must wait for them too)
    const scripts = (await import("../lib/script-jobs.server")).scriptJobsBusy();
    return { last24h: counts, busy: { running: running + kits + scripts.running, waiting: waiting + scripts.waiting }, kits, scripts, lanes, slots, failures: includeFailureText ? failures : [] };
  } catch (e) {
    return { error: e instanceof Error ? e.message.slice(0, 160) : "unavailable" };
  }
}

/** The shared diagnostics key, exactly as api.diag.tsx checks it: unset in
 *  the environment means nobody has it. */
function hasDiagKey(request: Request): boolean {
  const key = process.env.PURGE_KEY;
  if (!key) return false;
  return new URL(request.url).searchParams.get("key") === key;
}

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const cwd = process.cwd();
  const keyed = hasDiagKey(request);
  const body = {
    now: new Date().toISOString(),
    // WHICH BUILD IS RUNNING, and since when: the commit the host deployed (Render sets it) and when this
    // process started. A deploy that changes only server code leaves the page's own fingerprint (its
    // asset manifest) exactly as it was, so there was no way to tell from outside that it had landed —
    // 2026-11-22, a lyric fix had to be confirmed by writing a song and counting its words. A commit id
    // says nothing to anyone without the repository.
    build: (process.env.RENDER_GIT_COMMIT || "").slice(0, 8) || null,
    startedAt: new Date(Date.now() - Math.round(process.uptime() * 1000)).toISOString(),
    env: {
      REPLICATE_API_TOKEN: !!process.env.REPLICATE_API_TOKEN,
      ANTHROPIC_API_KEY: !!process.env.ANTHROPIC_API_KEY,
      FAL_KEY: !!process.env.FAL_KEY,
      SHOPIFY_APP_URL: !!process.env.SHOPIFY_APP_URL,
      // Web front-door readiness (booleans only — never values)
      STRIPE_SECRET_KEY: !!process.env.STRIPE_SECRET_KEY,
      // True when the self-provisioned (or env-set) webhook signing secret exists.
      STRIPE_WEBHOOK: await stripeWebhookReady().catch(() => false),
      SESSION_SECRET: !!process.env.SESSION_SECRET,
      UPLOADPOST_API_KEY: !!process.env.UPLOADPOST_API_KEY,
      // Was RESEND_API_KEY — a variable NO code in the app reads, so it
      // answered a question nobody asked while the one that matters went
      // unreported. Email is gated on EMAIL_API_KEY *and* EMAIL_FROM
      // (email-provider.server.ts), and when it is off /web/forgot renders no
      // form at all, so this flag is the difference between "a locked-out
      // merchant can reset" and "a locked-out merchant is gone".
      EMAIL_READY: emailEnabled(),
      // DEV_GRANT_KEY is deliberately NOT reported. This route is public — no
      // authentication anywhere in it — and that flag answers "is the
      // token-granting route armed right now?" for anyone who asks. Knowing
      // when a backdoor is open is most of the work of using one, and the key
      // itself travels in a query string, which lands in access logs. The
      // answer belongs in the Render dashboard, next to the variable.
    },
    // Merchant photo uploads. This route has no authentication — the header
    // above says to open it in a browser — and /uploads/:file is protected by
    // nothing but the unguessability of its random filenames. Listing those
    // names here handed out the key: it turned a private store of merchants'
    // own product and mascot photographs into a public directory, readable by
    // anyone, across every shop on the instance.
    //
    // The diagnostic this was for — "are uploads present and non-empty, or is
    // the upload path broken" — needs counts, not names.
    uploads: uploadHealth(path.join(cwd, "data", "renders", "uploads")),
    // Names (and the ~968 stat calls it takes to size them) only for a keyed
    // caller — see countDir. Anonymous callers still get the count, which is
    // what answers "are the tiles on disk at all?".
    styleTiles: keyed
      ? listDir(path.join(cwd, "data", "renders", "style-tiles"))
      : countDir(path.join(cwd, "data", "renders", "style-tiles")),
    adTemplates: keyed
      ? listDir(path.join(cwd, "data", "renders", "ad-templates"))
      : countDir(path.join(cwd, "data", "renders", "ad-templates")),
    // FAILURE TEXT NAMES FILES. A pipeline error carries the render it was
    // working on, and /renders is public by necessity — so an anonymous
    // caller could read a failure here, lift the filename out of it, and
    // fetch another merchant's forged presenter or paid video. The aggregate
    // counts are safe and stay public; the messages need the same diagnostics
    // key the activity log already requires.
    generation: await generationHealth(keyed),
    // What the server is really using, sampled (lib/memwatch.server.ts): the container's memory — this
    // process and its ffmpeg children — against the platform's limit, the highest of each of the last 30
    // minutes, and how many encodes are running / waiting their turn (lib/ffmpeg-turn.ts). Numbers only.
    memory: memoryReport(),
    encodes: ffmpegTurns(),
    // …and the renders disk (how full; what the kept story clips take)
    disk: rendersDisk(),
    // Merchant-specific render activity only with the diagnostics key — the
    // same PURGE_KEY gate api.diag.tsx uses. Without it this page still
    // answers the question it exists for ("did the app's own art build?")
    // but stops publishing other shops' product names and ad copy.
    activity: artLogEntries(keyed),
  };
  return new Response(JSON.stringify(body, null, 2), {
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
};
