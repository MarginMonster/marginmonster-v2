/* SCRIPT WRITING IS A BACKGROUND JOB — the owner, 2026-12-18: "Seriously note that we need to do this… we
 * cannot forget about this", and 2026-12-31: launch in a few days.
 *
 * A script used to be written inside ONE web request that stayed open until the writers were done (an
 * acted film is about ten thinking calls: 90 seconds and up; a music video's Start writes the song AND
 * draws its pictures). A locked phone, a dropped signal or a slow proxy lost the script; and nothing
 * stopped fifty people's scripts from being written at the very same moment, which is how the writer's
 * rate limit is hit (and then the old, weaker writer answers instead — silently).
 *
 * Now Start returns at once with a ticket. The work goes on here, on the server, a few at a time
 * (SCRIPT_SLOTS, 3 unless the environment says otherwise) and in the order asked; the page asks how it is
 * coming on every few seconds, and gets the very answer the open request would have returned. The answer
 * is kept on disk for a day, so a page that was closed finds it when it comes back.
 *
 * What it does NOT do: carry a half-written script across a restart. The work is a function in this
 * process's memory; after a deploy the ticket answers "lost" and the page — which still holds what was
 * asked — asks again by itself (components/film/useScriptJob.ts). A page that was closed at that moment is
 * told plainly to press Start again. */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export type ScriptJobState = "waiting" | "writing" | "done" | "failed" | "lost" | "none";
export type ScriptJobAnswer = { id: string; state: ScriptJobState; payload?: unknown; ahead?: number; secs?: number };
type Rec = { id: string; shopId: string; kind: string; state: "waiting" | "writing" | "done" | "failed"; at: number; doneAt?: number; payload?: unknown; /** a song on its way, as the Archive shows it */ song?: SongShown };
/** what of a song this job makes, and what it is called so far */
export type SongShown = { part: "words" | "song"; title: string };

const DIR = () => path.join(process.cwd(), "data", "script-jobs");
const KEEP_MS = 24 * 60 * 60 * 1000;
/** the most unfinished scripts one account may have in line: a fourth ask is answered with the newest ticket */
export const SCRIPTS_PER_SHOP = 3;
/** songs sung at once, across everybody (each is a handful of short jobs on the singer's side) */
export const SONG_SLOTS = 4;

const live = new Map<string, Rec>();
/** TWO LINES: scripts, and SONGS (api.mv-song.tsx — one is sung for two minutes and up, mostly waiting on the singer: it must
 *  not stand in the way of anybody's script). */
export type ScriptLane = "script" | "song";
const lanes: Record<ScriptLane, { line: Array<{ id: string; go: () => void }>; running: number }> = { script: { line: [], running: 0 }, song: { line: [], running: 0 } };

/** How many scripts are written at once. */
export function scriptSlots(env: Record<string, string | undefined> = process.env): number {
  const n = parseInt(env.SCRIPT_SLOTS || "", 10);
  return Number.isFinite(n) && n >= 1 ? Math.min(8, n) : 3;
}
/** A ticket is 24 hex characters and nothing else (it becomes a file name). */
export const cleanTicket = (id: unknown): string => (/^[a-f0-9]{24}$/.test(String(id || "")) ? String(id) : "");

const fileOf = (id: string) => path.join(DIR(), `${id}.json`);
function save(rec: Rec): void {
  try { fs.mkdirSync(DIR(), { recursive: true }); fs.writeFileSync(fileOf(rec.id), JSON.stringify(rec)); }
  catch (e) { console.error(`[script-job] could not keep ${rec.id}: ${e instanceof Error ? e.message.slice(0, 120) : e}`); }
}
function read(id: string): Rec | null {
  try { const r = JSON.parse(fs.readFileSync(fileOf(id), "utf8")) as Rec; return r && r.id === id ? r : null; } catch { return null; }
}
let pruned = 0;
function prune(): void {
  if (Date.now() - pruned < 60 * 60 * 1000) return;
  pruned = Date.now();
  try {
    for (const f of fs.readdirSync(DIR())) {
      const p = path.join(DIR(), f);
      try { if (Date.now() - fs.statSync(p).mtimeMs > KEEP_MS) fs.unlinkSync(p); } catch { /* next */ }
    }
  } catch { /* no folder yet */ }
}

/** How many are being written and how many wait — for the status page and the deploy gate. */
export const scriptJobsBusy = (): { running: number; waiting: number } => ({ running: lanes.script.running + lanes.song.running, waiting: lanes.script.line.length + lanes.song.line.length });

/** START a script. `run` is the very work the open request did, returning the very Response it returned;
 *  `failed` is what the page is told if it throws. Returns the ticket. */
export function startScriptJob(shopId: string, kind: string, run: () => Promise<Response>, failed: unknown, lane: ScriptLane = "script", song?: SongShown): string {
  const L = lanes[lane];
  const mine = [...live.values()].filter((r) => r.shopId === shopId && (r.kind === "song") === (lane === "song") && (r.state === "waiting" || r.state === "writing")).sort((a, b) => b.at - a.at);
  if (mine.length >= (lane === "song" ? 1 : SCRIPTS_PER_SHOP)) return mine[0].id;
  const rec: Rec = { id: crypto.randomBytes(12).toString("hex"), shopId, kind, state: "waiting", at: Date.now(), ...(song ? { song } : {}) };
  live.set(rec.id, rec);
  save(rec);
  prune();
  const go = () => {
    L.running++;
    rec.state = "writing";
    save(rec);
    void (async () => {
      try { rec.payload = await (await run()).json(); rec.state = "done"; }
      catch (e) {
        rec.payload = failed; rec.state = "failed";
        console.error(`[script-job] ${kind} ${rec.id} failed: ${e instanceof Error ? e.message.slice(0, 200) : e}`);
      } finally {
        rec.doneAt = Date.now();
        save(rec);
        L.running--;
        console.log(`[script-job] ${kind} ${rec.id} ${rec.state} in ${Math.round((rec.doneAt - rec.at) / 1000)}s (${L.running} writing, ${L.line.length} waiting)`);
        const next = L.line.shift();
        if (next) next.go();
        const t = setTimeout(() => live.delete(rec.id), 30 * 60 * 1000);
        if (typeof t.unref === "function") t.unref();
      }
    })();
  };
  if (L.running < (lane === "song" ? SONG_SLOTS : scriptSlots())) go(); else L.line.push({ id: rec.id, go });
  return rec.id;
}

/** THE SONGS BEING MADE for an account right now (the owner, 2027-01-01: "nothing in archive shows loading"). */
export function songsBeingMade(shopId: string): Array<{ id: string; part: "words" | "song"; title: string; secs: number; waiting: boolean }> {
  return [...live.values()].filter((r) => r.shopId === shopId && r.song && (r.state === "waiting" || r.state === "writing")).map((r) => ({ id: r.id, ...r.song!, secs: Math.round((Date.now() - r.at) / 1000), waiting: r.state === "waiting" }));
}

/** HOW IT IS COMING ON — for the account that asked, and nobody else. */
export function scriptJobState(shopId: string, ticket: unknown): ScriptJobAnswer {
  const id = cleanTicket(ticket);
  if (!id) return { id: "", state: "none" };
  const rec = live.get(id) || read(id);
  if (!rec || rec.shopId !== shopId) return { id, state: "none" };
  const secs = Math.round(((rec.doneAt || Date.now()) - rec.at) / 1000);
  if (rec.state === "done" || rec.state === "failed") return { id, state: rec.state, payload: rec.payload, secs };
  // on disk as unfinished, but not in this process: the server restarted under it
  if (!live.has(id)) return { id, state: "lost", secs };
  if (rec.state === "waiting") return { id, state: "waiting", ahead: Math.max(0, lanes[rec.kind === "song" ? "song" : "script"].line.findIndex((l) => l.id === id)) + 1, secs };
  return { id, state: "writing", secs };
}

/** (tests) */
export function _resetScriptJobs(): void { live.clear(); for (const l of Object.values(lanes)) { l.line.length = 0; l.running = 0; } }
