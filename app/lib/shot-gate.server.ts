/* ═══════════ THE SHOT GATE · S2 — THE GATE AT WORK (SHOT_GATE — shot-gate.ts decides, shot-sheet.ts is the answer key) ═══════════
 * The twelfth film, "The Pillow's Secret" (2026-12-05), shipped thirteen shots and its reviewers found the patient back in an
 * EMPTY bed (shot 12 opened on the board's picture of room nine — seed12 is seed01, byte for byte), time running backwards (shot
 * 2 opened at the door shot 1 had walked away from), a frozen tableau (shot 5, 3.83 s), a stranger walking through (shots 6, 9),
 * a look into the lens (shot 10) and grins (3, 4, 7). Nothing looked at a start still, an end frame or a finished take against
 * what the shot was ALLOWED to show. This module does, through one object the engine makes once a film (makeShotGate):
 *
 *   still(o)   G1 — every start still: the free checks (STATE by its moment stamp, SAME-SEED, REWIND against the previous take)
 *              and the four one-word questions; a fault is fixed with a picture the engine already has (each one put through the
 *              WHOLE check — the skeptic's shot-2 trace: the place's own picture is shot 1's first frame again, a worse rewind),
 *              then ONE "change only this" edit, else FLAGGED.
 *   end(o)     G2 — an end frame with a fault is dropped (free); a CHANGE picture is drawn once more first, and if that fails too
 *              the state it carried is said lost for the shots after it.
 *   take(o)    G3 — the finished take, cut ONCE into a 0.2 s grid and read; a fault gets ONE retake (the same seed, words and end
 *              frame), the better take kept IN PLACE (copied over the engine's own files through a .gate.tmp and a rename, so a
 *              copy that fails half way never touches the take the film will use); a frozen run in a wordless take is cut short,
 *              a letterbox cropped away; whatever still fails is FLAGGED.
 *   audit(i)   G4 — read-only: the take the film keeps, when it is no longer the one G3 passed (the sighting's retake), is read and
 *              flagged, never retaken; its first and last frames are cut again for the next shot's REWIND; the frames it hands on
 *              are stamped with the moment the shot ENDS in (stateAfter); the shot's background record reads land on its record.
 *
 * READS: each picture is cut HERE to 1280 px wide (ffmpeg scale=1280:-2) and sent inline (a data: URL) to Haiku 4.5; a fault
 * answer counts only when Sonnet 4.6 on the SAME frame agrees (S0, CALIB-RESULTS.md: a same-frame Haiku re-read repeated its own
 * false answers; Sonnet agreed with none of them — wasted retakes 1.0 a film → 0 measured). An unclear Haiku answer is read once
 * more, then "?"; an unclear Sonnet answer is "?". "?" never passes a candidate and never spends. A COUNT answer is a number only
 * when it is the answer's FIRST word (Sonnet sometimes answers with a list: "I can see: 1. The man…" is no 1). Eight reads at
 * once, each cut off at GATE_READ_TIMEOUT_MS (the engine's whoSeen too); three failed reads in a row stop the reads for that still
 * or take, and nothing more is spent on it — no repair, redraw or retake its own check could not read (the breaker; a retake
 * already bought is read on a breaker of its own); two such shots in a row, or the gate's time past n × 150 s, and only the start
 * stills are read for the rest of the film.
 * EVERY ENTRY POINT IS WRAPPED: anything that throws is logged, the step's record says "error", and the shot goes on exactly as it
 * came in. SHOT_GATE=off: makeShotGate hands back an object that touches nothing; =record: everything is read, checked, stamped
 * and flagged, nothing is swapped, drawn, dropped or retaken. ffmpeg, the reads, the downloads and the draws all come in through
 * `deps` (the FinishDeps pattern), so tests/shot-gate-server.test.ts runs the whole gate on fakes and on the local ffmpeg. */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { holdPresentAsk, holdPresentRead } from "./acted-picture.ts";
import { letterboxCrop, parseCropdetect, type CropBox } from "./letterbox.ts";
import {
  CROP_DETECT, FAULT_OF, FREEZE_CUT_TO, FREEZE_DETECT, FREEZE_KEEP_LIVE, GATE_ASK, GATE_CONFIRM_MODEL, GATE_FRAME_CUT, GATE_LOOK,
  GATE_PICTURE_CUT, GATE_QS, GATE_READ_MODEL, GATE_READ_TIMEOUT_MS, GATE_READ_TOKENS, GATE_READS_AT_ONCE, GATE_REC_ASK, GATE_REPAIR,
  GATE_SAID_MAX, GATE_SSIM_PREP, GATE_STATUS, LENS_OVER, OF_THE_TWO, ONE_KINDS, REWIND_KINDS, answerFault, candidateOk, endNext, factsAt, faultSaid,
  frameConfirmed, frameTime, freezeFault, gateBudget, gateCkOf, gateKeep, gateLog, gateReads, gateRecSaid, gateSpent,
  gateSpentSaid, holdLookOf, parseDoor, parseTime, parseYesNo, parseYesNoNone, prevOfTheTwo, readBreaker, recFrames, repairAsk,
  repairOf, repairWhyNot, retakeWhyNot, rewindFault, rewindRepairOk, sameSeedFault, shotGateMode, stateFault, stillLadder,
  takeFault, takeGrid, takeNext,
  type AltName, type FaultHit, type GateCk, type GateFault, type GateMode, type GateQ, type GateStatus, type GateStep,
  type RepairKind, type RepairPerson, type ShotFacts, type Stamp, type StillKind,
} from "./shot-gate.ts";
import { momentAt, placeBaseOf, sameMoment, sheetLine, sheetOf, stateAfter, withBase, type Moment, type SheetInput, type ShotSheet } from "./shot-sheet.ts";

/* ---- what the gate needs from the outside world ---- */

export type GateRun = (args: string[]) => Promise<{ status: number; stderr: string }>;
/** WHO IS SEEN (the engine's whoSeen: the two of the shot, each face in view — and, asked about one, the figure) */
export type GateWhoSeen = (u: string, figure?: string | null) => Promise<{ both: boolean | null; figure: boolean | null } | null>;
export type ShotGateDeps = {
  jobId?: string | null;
  /** the film's shots (the budget's n); unset: the sheet's */
  n?: number;
  /** the continuity sheet, or what it is made from (shot-sheet.ts → sheetOf) */
  sheet: ShotSheet | SheetInput;
  env?: Record<string, string | undefined>;
  /** unset: SHOT_GATE (shotGateMode) */
  mode?: GateMode;
  /** which questions may act, which repairs may be drawn, LENS over a shoulder — unset: shot-gate.ts's tables */
  status?: Partial<Record<GateQ, GateStatus>>;
  repair?: Partial<Record<RepairKind, boolean>>;
  lensOver?: GateStatus;
  /** the job's own row (ckGate is read back from it) and its checkpoint */
  keptOnJob?: (key: string) => Promise<string | undefined>;
  ckpt?: (patch: Record<string, unknown>) => Promise<unknown>;
  /** the shot's record (each gate step under its own key) and the live records (what was spent is counted off them) */
  lookNote?: (i: number, key: string, said: string) => void;
  shotLooks?: ReadonlyArray<Record<string, string> | null | undefined>;
  whoSeen?: GateWhoSeen;
  faceFor?: (name: string) => string | undefined;
  bibleFor?: (name: string) => string;
  abs?: (u: string | null | undefined) => string | undefined;
  onDisk?: (u: string | null | undefined) => boolean;
  /** a picture as ffmpeg reads it: a /renders file from the disk, else its web address ("" when neither) */
  localOf?: (u: string | null | undefined) => string;
  /** the renders folder (a retake is downloaded into it; the gate's frames go under <dir>/gate/<job>/) */
  dir?: string;
  /** ONE "change only this" edit through the engine's own ladder (nano-banana-pro, then Seedream 4.5, then persistRemote,
   *  removeLetterbox and clothedOrDropped) — the picture's address, or null */
  draw?: (prompt: string, images: string[]) => Promise<string | null | undefined>;
  /** ONE read of ONE local JPEG — unset: anthropicVision with the picture inline (a data: URL) */
  read?: (ask: string, file: string, model: string) => Promise<string>;
  /** ffmpeg, its arguments without the binary — unset: the app's runFfmpeg (one encode at a time, the thread cap) */
  run?: GateRun;
  /** a file's length in seconds (0: cannot be read) */
  seconds?: (file: string) => number;
  hasAudio?: (file: string) => boolean;
  download?: (url: string, file: string) => Promise<void>;
  /** the take's own cut guard (film-finish.server.ts → guardTakeCut) and a creature's voice chain (chainClipVoice) */
  guard?: (clip: string, o: unknown) => Promise<string>;
  chainVoice?: (clip: string, chain: unknown) => Promise<string>;
  copyFile?: (src: string, dst: string) => void;
  log?: (line: string) => void;
  now?: () => number;
  readTimeoutMs?: number;
  readsAtOnce?: number;
};

/** A take's `talked` — the engine's own (trimClip fills it). */
export type Talked = { on: boolean; [k: string]: unknown };
export type GateStillIn = {
  i: number;
  kind: StillKind;
  /** the start still the shot arrived at (the engine's seedAbs) */
  seed: string;
  /** the two of the shot (spkA, spkB) */
  names?: ReadonlyArray<string | null | undefined>;
  spoken?: boolean;
  /** the place's own picture (master.url): read once a place (COUNT, IN BED, FIGURE) and stamped "board" */
  master?: string | null;
  /** the previous take's real last frame (lastClipFrame) */
  lastFrame?: string | null;
  /** the pictures the engine already has (placeLeft(i), returnPicAt(i), shownAt(i), master.url) */
  alts?: Partial<Record<AltName, string | null | undefined>>;
  earlier?: ReadonlyArray<string | null | undefined>;
  /** the single's own still-smile read (shotLooks[i].still): SMILE is not asked again */
  stillRead?: string | null;
  /** the previous take as it is in the film (clips[i - 1]): its first and last frames are cut from it when the gate has none
   *  (a film picked up after a restart) */
  prevClip?: string | null;
  /** …or those two frames themselves */
  prevFrames?: { first: string; last: string } | null;
  /** who stands on which side (sideFor) — for the repair asks */
  sides?: Readonly<Record<string, string>>;
  /** what the place's words keep, said in the repair asks (a door open) */
  kept?: string | null;
};
export type GateStillOut = { seed: string; faults: GateFault[]; flagged: boolean; via: string };
export type GateEndIn = {
  i: number;
  end: string;
  seed: string;
  /** the end frame is the picture of a CHANGE to the place (S12 — a door shut), not a deed */
  change?: boolean;
  deed?: boolean;
  /** how the change picture is drawn once more (its own ask; images: the start still unless given) */
  redraw?: { ask: string; images?: string[] } | null;
  /** what the change was, for the line that says it is lost */
  words?: string | null;
};
export type GateEndOut = { ok: boolean; end: string | undefined; redrawn: boolean; faults: GateFault[]; lost?: string };
export type GateTakeIn<O = unknown, G = unknown> = {
  i: number;
  kind: StillKind;
  /** the take the film will use (outPath) and the trimmed, guarded file it was voiced from (dry; the same file when unvoiced) */
  path: string;
  dry: string;
  talked: Talked;
  /** the take's length as asked (the retake's cost) */
  secs?: number;
  silent: boolean;
  /** the faults its start still kept (G1): never a retake for those */
  stillFaults?: ReadonlyArray<GateFault>;
  /** a horror line's held look (the engine's holdBreath) */
  breath?: boolean;
  /** a creature's voice chain, laid over the retake as over the take */
  chain?: unknown;
  prompt: string;
  /** the start still (unset: the one G1 passed) */
  seed?: string;
  make: (k: number) => Promise<string>;
  trim: (raw: string, o: O) => Promise<string>;
  trimOpts: (p: string, t: Talked) => O;
  guardOpts: (p: string) => G;
};
export type GateTakeOut = { path: string; kept: "first" | "second"; faults: GateFault[]; flagged: boolean };
export type GateFlag = { shot: number; what: string };
export type GateSummary = {
  mode: GateMode;
  flagged: GateFlag[];
  spent: { repairs: number; retakes: number; reads: number; usd: number; secs: number };
  sheet: string[];
};
export type ShotGate = {
  mode: GateMode;
  on: boolean;
  record: boolean;
  still(o: GateStillIn): Promise<GateStillOut>;
  end(o: GateEndIn): Promise<GateEndOut>;
  take<O, G>(o: GateTakeIn<O, G>): Promise<GateTakeOut>;
  /** G4: `clip` — the take the film now keeps for shot i (clips[clips.length - 1]); `handed` — the frames it hands on
   *  (prevFrameUrl, lastClipFrame, twoFrame, placeLast[place].url); `cutOnly` — the clip is a cut of the take G3 passed (S5's
   *  hold cut): its frames are cut again, nothing is read */
  audit(i: number, clip?: string | null, handed?: ReadonlyArray<string | null | undefined>, o?: { cutOnly?: boolean }): Promise<void>;
  summary(): GateSummary | null;
  flags: GateFlag[];
  sheet(): ShotSheet | null;
  /** the gate's own frames, gone (the end of the film) */
  cleanup(): void;
};

/* ---- small pure helpers (exported: tests/shot-gate-server.test.ts) ---- */

const one = (s: unknown): string => (typeof s === "string" ? s : s == null ? "" : String(s)).replace(/\s+/g, " ").trim();
const msg = (e: unknown): string => (e instanceof Error ? e.message : String(e)).replace(/\s+/g, " ").slice(0, 160);
const COUNT_WORDS: Readonly<Record<string, number>> = { zero: 0, none: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
/** A COUNT ANSWER, read only from its FIRST word (S0: Sonnet answered "I can see: 1. The man in dark blue scrubs…" on the twelfth
 *  film's shot 6, where three were in the frame — a first-number-anywhere reader took it as 1). "3", "**3**", "Three." — 3;
 *  "2 people" — 2; anything that does not start with the number — null. */
export function countFirst(text: unknown): number | null {
  const m = /^[\s*_`#>"'“”(]*(\d{1,2}|zero|none|one|two|three|four|five|six|seven|eight|nine|ten)(?![\p{L}\p{N}])/iu.exec(typeof text === "string" ? text : "");
  if (!m) return null;
  const n = /^\d/.test(m[1]) ? Number(m[1]) : COUNT_WORDS[m[1].toLowerCase()];
  return typeof n === "number" && n >= 0 && n <= 20 ? n : null;
}
/** A picture's address as one key: no query, and a /renders file as "/renders/<name>" whatever host it was given with. */
export function urlKey(u: string | null | undefined): string {
  const s = String(u || "").split(/[?#]/)[0].trim();
  const m = /\/renders\/([^/]+)$/.exec(s);
  return m ? `/renders/${m[1]}` : s;
}
/** THE BLACK BARS OF A TAKE (cropdetect at limit 24, round 2, on its middle): top and bottom, or null. S0 (CALIB-RESULTS.md §4):
 *  the design's "≥ 2 % of the height" caught NONE of the eleventh film's six barred takes — their bars are 0.7–1.5 % and not pure
 *  black. A bar here is: top AND bottom each at least max(6 px, 0.5 %) and under 2 %, the two within max(4 px, 25 %) of each other
 *  (fires on exactly the review's list, on none of the other 20 takes); or a letterbox letterbox.ts → letterboxCrop already calls
 *  one (2 % and up). The sides are never bars (the eleventh film's shot 4 has a dark right edge). */
export function barsOf(frame: { w: number; h: number }, crop: CropBox): { top: number; bottom: number; share: number } | null {
  if (!(frame.w > 0) || !(frame.h > 0)) return null;
  const top = crop.y, bottom = frame.h - crop.h - crop.y;
  if (!(top >= 0) || !(bottom >= 0)) return null;
  const lo = Math.max(6, frame.h * 0.005), hi = frame.h * 0.02;
  const even = Math.abs(top - bottom) <= Math.max(4, 0.25 * Math.max(top, bottom));
  const thin = top >= lo && bottom >= lo && top < hi && bottom < hi && even;
  const box = letterboxCrop(frame, crop);
  const thick = box && box.h < frame.h ? box : null;
  if (!thin && !thick) return null;
  const t = thick ? thick.y : top, b = thick ? frame.h - thick.h - thick.y : bottom;
  return { top: t, bottom: b, share: Math.max(t, b) / frame.h };
}
/** …cropped away and the picture scaled back to its own size (the sound copied). */
// (THE OVERFIT AUDIT, 2026-12-06 — §4.6, the owner: "millions of films made with all realms of generations and requests": only the
//  HEIGHT was cropped, and the picture scaled back to its own size stretched every face tall. The sides are cropped by the same
//  share, centred, so the picture keeps its shape — then scaled back.)
export function barsCropArgs(o: { input: string; output: string; frame: { w: number; h: number }; top: number; bottom: number }): string[] {
  const w = o.frame.w - (o.frame.w % 2), h = o.frame.h - (o.frame.h % 2);
  const ch = Math.max(2, o.frame.h - o.top - o.bottom);
  const cw = Math.max(2, Math.min(o.frame.w, Math.round((o.frame.w * ch) / o.frame.h / 2) * 2));
  const x = Math.max(0, Math.floor((o.frame.w - cw) / 2));
  return ["-y", "-v", "error", "-i", o.input, "-map", "0:v:0", "-map", "0:a?", "-vf", `crop=${cw}:${ch}:${x}:${o.top},scale=${w}:${h},setsar=1`,
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "12", "-pix_fmt", "yuv420p", "-c:a", "copy", "-movflags", "+faststart", o.output];
}
/** WHAT OF A FROZEN TAKE IS KEPT (FREEZE — the twelfth film's shot 5 stood frozen 3.83 s): each frozen run cut to FREEZE_CUT_TO s
 *  from its start, but never below FREEZE_KEEP_LIVE s of take in all (a run then keeps more of itself). The spans kept, in order;
 *  null when there is nothing worth cutting (under 0.05 s). */
export function freezeKeep(dur: number, runs: ReadonlyArray<readonly [number, number]>, cutTo: number = FREEZE_CUT_TO, floor: number = FREEZE_KEEP_LIVE): Array<[number, number]> | null {
  if (!(dur > 0)) return null;
  const rs = runs.map(([s, e]) => [Math.max(0, Math.min(dur, s)), Math.max(0, Math.min(dur, e))] as [number, number]).filter(([s, e]) => e > s).sort((a, b) => a[0] - b[0]);
  const merged: Array<[number, number]> = [];
  for (const r of rs) { const last = merged[merged.length - 1]; if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]); else merged.push([r[0], r[1]]); }
  const keep = merged.map(([s, e]) => Math.min(e - s, cutTo));
  let total = dur - merged.reduce((sum, [s, e], k) => sum + (e - s - keep[k]), 0);
  for (let k = 0; k < merged.length && total < floor; k++) {
    const add = Math.min(merged[k][1] - merged[k][0] - keep[k], floor - total);
    keep[k] += add; total += add;
  }
  if (dur - total < 0.05) return null;
  const spans: Array<[number, number]> = [];
  let at = 0;
  merged.forEach(([s, e], k) => { if (s + keep[k] > at) spans.push([at, s + keep[k]]); at = e; });
  if (dur > at) spans.push([at, dur]);
  return spans.filter(([a, b]) => b - a > 0.01);
}
/** …the cut, in one encode: the picture's spans joined; the sound's spans joined with a 50 ms crossfade each (each span but the
 *  last runs 50 ms into what is cut, so the sound comes out exactly as long as the picture). */
export function freezeCutArgs(o: { input: string; output: string; spans: ReadonlyArray<readonly [number, number]>; audio: boolean; fade?: number }): string[] {
  const xf = o.fade ?? 0.05;
  const t = (x: number) => x.toFixed(4);
  const parts: string[] = [];
  o.spans.forEach(([a, b], k) => parts.push(`[0:v]trim=start=${t(a)}:end=${t(b)},setpts=PTS-STARTPTS[v${k}]`));
  parts.push(`${o.spans.map((_, k) => `[v${k}]`).join("")}concat=n=${o.spans.length}:v=1:a=0[v]`);
  if (o.audio) {
    const x = o.spans.map(([, b], k) => (k < o.spans.length - 1 ? Math.max(0, Math.min(xf, o.spans[k + 1][0] - b)) : 0));
    o.spans.forEach(([a, b], k) => parts.push(`[0:a]atrim=start=${t(a)}:end=${t(b + x[k])},asetpts=PTS-STARTPTS[a${k}]`));
    let cur = "[a0]";
    for (let k = 1; k < o.spans.length; k++) {
      const label = k === o.spans.length - 1 ? "[a]" : `[ax${k}]`;
      parts.push(x[k - 1] > 0.001 ? `${cur}[a${k}]acrossfade=d=${t(x[k - 1])}:c1=tri:c2=tri${label}` : `${cur}[a${k}]concat=n=2:v=0:a=1${label}`);
      cur = label;
    }
    if (o.spans.length === 1) parts.push("[a0]anull[a]");
  }
  return ["-y", "-v", "error", "-i", o.input, "-filter_complex", parts.join(";"), "-map", "[v]", ...(o.audio ? ["-map", "[a]"] : []),
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "12", "-pix_fmt", "yuv420p", ...(o.audio ? ["-c:a", "aac", "-b:a", "192k"] : []), "-movflags", "+faststart", o.output];
}
/** (a moment said short, for a record — the shot's own place: "in bed", "gone, bed empty", "in view", "unknown") */
const momentSaid = (m: Moment | null | undefined): string => (m ? (m.who === "in_bed" ? "in bed" : m.who === "here" ? "in view" : m.who === "none" ? `gone${m.bed === "empty" ? ", bed empty" : ""}` : "unknown") : "unstamped");
const yn = (v: boolean | null | undefined): string => (v === true ? "Y" : v === false ? "N" : "?");
/** shot-gate.ts → gateSaid's own words, UNCUT: the log line carries all of it; the shot's record keeps its first 200 characters
 *  (exactly what gateSaid would have kept) */
const saidFull = (o: { faults: ReadonlyArray<FaultHit>; did?: string | null; flag?: boolean }): string =>
  `${o.flag ? "FLAG " : ""}${o.faults.length ? o.faults.map(faultSaid).join(", ") : "clean"}${one(o.did) ? ` - ${one(o.did)}` : ""}`;

/* ---- the server's own pieces, loaded only when a gate that is on first needs one (never in a test, never when off) ---- */

type ServerPieces = Required<Pick<ShotGateDeps, "run" | "seconds" | "hasAudio" | "download" | "read" | "guard" | "chainVoice">>;
let serverPieces: Promise<ServerPieces> | null = null;
function serverDeps(): Promise<ServerPieces> {
  if (!serverPieces) {
    serverPieces = (async (): Promise<ServerPieces> => {
      const ugc = await import("./ugc-ad-pipeline.server");
      const { anthropicVision } = await import("./anthropic.server");
      const finish = await import("./film-finish.server");
      const voice = await import("./character-voice.server");
      return {
        run: ugc.runFfmpeg,
        seconds: (f: string) => { try { return ugc.ffprobeDuration(f); } catch { return 0; } },
        hasAudio: (f: string) => { try { return ugc.hasAudioStream(f); } catch { return true; } },
        download: ugc.download,
        read: (ask: string, file: string, model: string) => anthropicVision(ask, [`data:image/jpeg;base64,${fs.readFileSync(file).toString("base64")}`], { model, maxTokens: GATE_READ_TOKENS }),
        guard: (clip: string, o: unknown) => finish.guardTakeCut(clip, o as Parameters<typeof finish.guardTakeCut>[1]),
        chainVoice: (clip: string, chain: unknown) => voice.chainClipVoice(clip, chain as Parameters<typeof voice.chainClipVoice>[1]),
      };
    })().catch((e) => { serverPieces = null; throw e; });
  }
  return serverPieces;
}

/** THE GATE WHEN IT IS OFF: every step hands back what it was given; nothing is read, written or called. */
function offGate(): ShotGate {
  return {
    mode: "off", on: false, record: false,
    still: async (o) => ({ seed: o.seed, faults: [], flagged: false, via: "" }),
    end: async (o) => ({ ok: true, end: o.end, redrawn: false, faults: [] }),
    take: async (o) => ({ path: o.path, kept: "first", faults: [], flagged: false }),
    audit: async () => {},
    summary: () => null,
    flags: [],
    sheet: () => null,
    cleanup: () => {},
  };
}

const isSheet = (s: unknown): s is ShotSheet => !!s && typeof s === "object" && (s as ShotSheet).v === 1 && Array.isArray((s as ShotSheet).shots) && !!(s as ShotSheet).places;

/** THE GATE FOR ONE FILM — see the head of this file. Never throws: a sheet that cannot be made leaves the film as it is today. */
export async function makeShotGate(deps: ShotGateDeps): Promise<ShotGate> {
  const mode = deps.mode ?? shotGateMode(deps.env ?? process.env);
  if (mode === "off") return offGate();
  const log0 = deps.log ?? ((line: string) => console.log(line));
  const log = (line: string): void => { try { log0(line); } catch { /* a log that fails never stops a film */ } };
  try {
    const sheet = isSheet(deps.sheet) ? deps.sheet : sheetOf(deps.sheet as SheetInput);
    return gateFor(deps, mode, sheet, log);
  } catch (e) { log(`[testmovie] GATE — it could not be set up (its continuity sheet), so the film is made as it was: ${msg(e)}`); return offGate(); }
}

function gateFor(deps: ShotGateDeps, mode: Exclude<GateMode, "off">, sheet0: ShotSheet, log: (line: string) => void): ShotGate {
  let sheet = sheet0;
  const now = deps.now ?? (() => Date.now());
  const n = Math.max(0, Math.floor(deps.n ?? sheet.shots.length));
  const budget = gateBudget(n);
  const status = deps.status ?? {};
  const table: Readonly<Record<RepairKind, boolean>> = { ...GATE_REPAIR, ...(deps.repair || {}) };
  const lensOver = deps.lensOver ?? LENS_OVER;
  // (in record mode the facts are worked out as if ON — so the record says what WOULD have acted — and nothing ever acts)
  const live: GateMode = "on";
  const factsOf = (i: number, kind: StillKind, end = false): ShotFacts => factsAt(sheet, i, kind, { mode: live, status, lensOver, end });
  const timeoutMs = deps.readTimeoutMs ?? GATE_READ_TIMEOUT_MS;
  const rendersDir = deps.dir ?? path.join(process.cwd(), "data", "renders");
  const jobDir = path.join(rendersDir, "gate", (one(deps.jobId) || `run-${now()}-${crypto.randomBytes(3).toString("hex")}`).replace(/[^\w.-]+/g, "_"));
  const picsDir = path.join(jobDir, "pics"), keepDir = path.join(jobDir, "keep");
  const shotDir = (i: number) => path.join(jobDir, `s${i + 1}`);
  const abs = (u: string | null | undefined): string => (u ? (deps.abs ? deps.abs(u) || u : u) : "");
  const localOf = (u: string | null | undefined): string => {
    if (deps.localOf) return deps.localOf(u);
    const s = String(u || "").split(/[?#]/)[0];
    if (s && fs.existsSync(s)) return s;
    const m = /\/renders\/([^/]+)$/.exec(s);
    if (m && fs.existsSync(path.join(rendersDir, m[1]))) return path.join(rendersDir, m[1]);
    return /^https?:\/\//.test(s) ? String(u) : "";
  };
  const onDisk = (u: string | null | undefined): boolean => (deps.onDisk ? deps.onDisk(u) : !!localOf(u));
  const note = (i: number, key: string, said: string): void => { try { deps.lookNote?.(i, key, said.slice(0, GATE_SAID_MAX)); } catch { /* the record is the engine's */ } };
  const say = (i: number, step: GateStep, said: string): void => { log(gateLog(i, step, said)); note(i, GATE_LOOK[step], said); };
  const flags: GateFlag[] = [];
  const flag = (i: number, step: string, said: string): void => { flags.push({ shot: i + 1, what: `${step}: ${said}`.slice(0, GATE_SAID_MAX) }); };
  const pieces = async <K extends keyof ServerPieces>(k: K): Promise<ServerPieces[K]> => (deps[k] as ServerPieces[K] | undefined) ?? (await serverDeps())[k];
  const ff = async (args: string[]): Promise<{ status: number; stderr: string }> => {
    try { const run = await pieces("run"); return await run(args); } catch (e) { return { status: -1, stderr: msg(e) }; }
  };
  const secondsOf = async (file: string): Promise<number> => { try { return (await pieces("seconds"))(file) || 0; } catch { return 0; } };
  const mk = (d: string): void => { try { fs.mkdirSync(d, { recursive: true }); } catch { /* the cut that needs it will say so */ } };
  const rm = (...fsx: Array<string | null | undefined>): void => { for (const f of fsx) if (f) { try { fs.rmSync(f, { recursive: true, force: true }); } catch { /* best effort */ } } };
  const hex = () => crypto.randomBytes(5).toString("hex");

  /* ---- time, spend, restart ---- */
  let gateMs = 0;
  const gateSecs = () => gateMs / 1000;
  let trippedInARow = 0;
  const tripped = new Set<number>();
  const kinds: Array<StillKind | undefined> = [];
  const spentOf: Array<{ repairs: number; retakes: number }> = [];
  const stillRepairs: number[] = [];
  let drawnN = 0, retakeSecs = 0;
  const counts = { haiku: 0, sonnet: 0, failed: 0 };
  type Cur = { i: number; seed0: string; kind: StillKind | ""; still: { url: string; why: string } | null; takes: GateCk["takes"] };
  let cur: Cur | null = null;
  let prevCk: GateCk | null = null;
  const stamps = new Map<string, Stamp>();
  let loaded: Promise<void> | null = null;
  const ready = (): Promise<void> => (loaded ??= (async () => {
    try {
      const ck = gateCkOf(deps.keptOnJob ? await deps.keptOnJob("ckGate") : undefined);
      if (ck) { prevCk = ck; for (const [k, s] of Object.entries(ck.moments)) stamps.set(k, s); }
    } catch { /* a checkpoint that cannot be read: a fresh start */ }
    const ask = GATE_QS.map((q) => `${q.toUpperCase()} ${(status[q] ?? GATE_STATUS[q]) === "gate" ? "gates" : "records"}`).join(", ");
    log(`[testmovie] GATE — ${mode}${mode === "record" ? " (read and recorded, nothing changed)" : ""}: ${ask}; ${budget.repairs} repairs, ${budget.retakes} retakes, ${(budget.gateSecs / 60).toFixed(1)} min a film`);
  })());
  const spent = (i: number) => (spentOf[i] ??= (prevCk && prevCk.i === i ? { repairs: prevCk.repairs, retakes: prevCk.retakes } : gateSpent([deps.shotLooks?.[i] ?? null])));
  const spentNow = () => gateSpent(deps.shotLooks ?? [], cur ? { i: cur.i, repairs: spent(cur.i).repairs, retakes: spent(cur.i).retakes } : null);
  const noteSpent = (i: number) => note(i, GATE_LOOK.spent, gateSpentSaid(spent(i)));
  const shotOf = (i: number, seed: string, kind: StillKind): Cur => {
    if (cur && cur.i === i) return cur;
    const back = prevCk && prevCk.i === i ? prevCk : null;
    cur = back ? { i, seed0: back.seed0, kind: back.kind || kind, still: back.still, takes: back.takes.slice() } : { i, seed0: urlKey(seed), kind, still: null, takes: [] };
    spent(i);
    return cur;
  };
  const saveCk = async (): Promise<void> => {
    if (!deps.ckpt || !cur) return;
    const ck: GateCk = { v: 1, i: cur.i, seed0: cur.seed0, kind: cur.kind, still: cur.still, takes: cur.takes, repairs: spent(cur.i).repairs, retakes: spent(cur.i).retakes, moments: Object.fromEntries(stamps) };
    try { await deps.ckpt({ ckGate: JSON.stringify(ck) }); } catch (e) { log(`[testmovie] GATE — its checkpoint could not be written: ${msg(e)}`); }
  };

  /* ---- moment stamps (by content: shot-sheet.ts → sameMoment) ---- */
  const stampOf = (u: string | null | undefined): Stamp | null => stamps.get(urlKey(u)) ?? null;
  /** (a picture is stamped once; a stamp that could not tell who is in it is the only one ever replaced) */
  const stamp = (u: string | null | undefined, s: Stamp | null): void => {
    const k = urlKey(u);
    if (!k || !s) return;
    const had = stamps.get(k);
    if (!had || had.who === "unknown") stamps.set(k, s);
  };

  /* ---- pictures, frames, the free checks ---- */
  const cutMemo = new Map<string, Promise<string | null>>();
  /** A picture cut to the calibrated size (1280 px wide) — its local JPEG, or null. */
  const cutPic = (u: string | null | undefined): Promise<string | null> => {
    const k = urlKey(u);
    if (!k) return Promise.resolve(null);
    let p = cutMemo.get(k);
    if (!p) {
      p = (async () => {
        const src = localOf(u) || localOf(k);
        if (!src) return null;
        mk(picsDir);
        const stem = (path.basename(k).replace(/\.[a-z0-9]+$/i, "").replace(/[^\w-]+/g, "_").slice(0, 40)) || "pic";
        const out = path.join(picsDir, `${stem}-${crypto.createHash("md5").update(k).digest("hex").slice(0, 10)}.jpg`);
        if (fs.existsSync(out)) return out;
        const r = await ff(["-y", "-v", "error", "-i", src, "-vf", GATE_PICTURE_CUT, "-frames:v", "1", "-q:v", "3", out]);
        return r.status === 0 && fs.existsSync(out) ? out : null;
      })().catch(() => null);
      cutMemo.set(k, p);
      void p.then((f) => { if (!f) cutMemo.delete(k); });
    }
    return p;
  };
  const md5Memo = new Map<string, string>();
  const md5 = (file: string): string => {
    let h = md5Memo.get(file);
    if (!h) { try { h = crypto.createHash("md5").update(fs.readFileSync(file)).digest("hex"); } catch { h = `?${file}`; } md5Memo.set(file, h); }
    return h;
  };
  const ssimMemo = new Map<string, Promise<number | null>>();
  /** SSIM — ONE method (S0): the ssim filter's "All", both pictures 1280x720 and grey. */
  const ssimOf = (a: string, b: string): Promise<number | null> => {
    const k = [a, b].sort().join("|");
    let p = ssimMemo.get(k);
    if (!p) {
      p = ff(["-hide_banner", "-nostats", "-i", a, "-i", b, "-filter_complex", `[0:v]${GATE_SSIM_PREP}[a];[1:v]${GATE_SSIM_PREP}[b];[a][b]ssim`, "-f", "null", "-"])
        .then((r) => { const m = /All:\s*([\d.]+)/.exec(r.stderr || ""); return m ? Number(m[1]) : null; });
      ssimMemo.set(k, p);
    }
    return p;
  };
  /** A take cut ONCE into the 0.2 s grid (fps=5, 1280 px) — its frames in time order. */
  const gridOf = async (file: string, dir: string): Promise<string[]> => {
    rm(dir); mk(dir);
    await ff(["-y", "-v", "error", "-i", file, "-vf", GATE_FRAME_CUT, "-q:v", "3", path.join(dir, "f%04d.jpg")]);
    try { return fs.readdirSync(dir).filter((f) => /^f\d+\.jpg$/.test(f)).sort().map((f) => path.join(dir, f)); } catch { return []; }
  };
  /** One frame of a take at `t` s (or its last, `t` null) at 1280 px. */
  const frameAt = async (file: string, t: number | null, out: string): Promise<string | null> => {
    const r = await ff(["-y", "-v", "error", ...(t == null ? ["-sseof", "-0.25"] : ["-ss", t.toFixed(3)]), "-i", file, "-frames:v", "1", "-vf", GATE_PICTURE_CUT, "-q:v", "3", out]);
    return r.status === 0 && fs.existsSync(out) ? out : null;
  };
  /** The first and last frames of the take a shot hands on (kept for the next shot's REWIND). */
  const takeEnds: Array<{ first: string; last: string } | undefined> = [];
  const keepEnds = (i: number, first: string | null, last: string | null): { first: string; last: string } | undefined => {
    if (!first || !last) return undefined;
    mk(keepDir);
    const f = path.join(keepDir, `s${i + 1}-first.jpg`), l = path.join(keepDir, `s${i + 1}-last.jpg`);
    try {
      if (first !== f) fs.copyFileSync(first, f);
      if (last !== l) fs.copyFileSync(last, l);
      md5Memo.delete(f); md5Memo.delete(l);
      for (const k of [...ssimMemo.keys()]) if (k.includes(f) || k.includes(l)) ssimMemo.delete(k);
      return (takeEnds[i] = { first: f, last: l });
    } catch { return undefined; }
  };
  const cutEnds = async (clip: string, i: number): Promise<{ first: string; last: string } | undefined> => {
    const d = shotDir(i); mk(d);
    const first = await frameAt(clip, 0, path.join(d, `recut-first-${hex()}.jpg`));
    const last = await frameAt(clip, null, path.join(d, `recut-last-${hex()}.jpg`));
    return keepEnds(i, first, last);
  };
  /** FREEZE — the take's frozen runs (freezedetect n=-50dB d=1.5) and their total. */
  const freezeOf = async (file: string): Promise<{ total: number; runs: Array<[number, number]>; dur: number } | null> => {
    const r = await ff(["-hide_banner", "-nostats", "-i", file, "-vf", FREEZE_DETECT, "-map", "0:v:0", "-f", "null", "-"]);
    if (r.status !== 0) return null;
    const dur = await secondsOf(file);
    const starts = [...(r.stderr || "").matchAll(/freeze_start:\s*([\d.]+)/g)].map((m) => Number(m[1]));
    const ends = [...(r.stderr || "").matchAll(/freeze_end:\s*([\d.]+)/g)].map((m) => Number(m[1]));
    const runs = starts.map((s, k) => [s, ends[k] ?? dur] as [number, number]).filter(([s, e]) => e > s);
    return { total: runs.reduce((t, [s, e]) => t + (e - s), 0), runs, dur };
  };
  /** LETTERBOX — the take's bars on its middle frame (barsOf). */
  const barsAt = async (file: string): Promise<{ top: number; bottom: number; share: number; frame: { w: number; h: number } } | null> => {
    const dur = await secondsOf(file);
    const r = await ff(["-hide_banner", "-nostats", ...(dur > 0 ? ["-ss", (dur / 2).toFixed(2)] : []), "-i", file, "-frames:v", "3", "-vf", `${CROP_DETECT}:reset=0`, "-f", "null", "-"]);
    const p = r.status === 0 ? parseCropdetect(r.stderr || "") : null;
    const b = p ? barsOf(p.frame, p.crop) : null;
    return b && p ? { ...b, frame: p.frame } : null;
  };

  /* ---- THE READS ---- */
  const pool = limiter(Math.max(1, Math.floor(deps.readsAtOnce ?? GATE_READS_AT_ONCE)));
  const memo = new Map<string, string>();
  type Breaker = ReturnType<typeof readBreaker>;
  /** ONE read of ONE picture: bounded in time; a failed or empty answer is noted on the breaker (and is null); only a clear answer
   *  is remembered (by the picture's md5, the model and the ask) — an unclear one is asked afresh. */
  const readOnce = async (file: string, ask: string, model: string, br: Breaker | null, clear: (t: string) => boolean): Promise<string | null> => {
    if (br?.tripped) return null;
    const k = `${md5(file)}|${model}|${ask}`;
    const hit = memo.get(k);
    if (hit != null) return hit;
    // (the breaker is told BEFORE the slot is given up: a read waiting for it never starts once three in a row have failed)
    const text = await pool(async (): Promise<string | null> => {
      if (br?.tripped) return null;
      let got: string | null = null;
      try {
        const read = await pieces("read");
        if (model === GATE_CONFIRM_MODEL) counts.sonnet++; else counts.haiku++;
        got = await bounded(Promise.resolve().then(() => read(ask, file, model)), timeoutMs);
      } catch { got = null; }
      const ok = typeof got === "string" && got.trim() !== "";
      if (!ok) counts.failed++;
      br?.note(ok);
      return ok ? got : null;
    });
    if (text != null && clear(text)) memo.set(k, text);
    return text;
  };
  /** A read whose answer is parsed — an unclear one read once more; null — no answer ("?"). */
  const askRaw = async <T>(file: string, ask: string, parse: (t: unknown) => T | null, br: Breaker | null, model: string = GATE_READ_MODEL): Promise<T | null> => {
    const clear = (t: string) => parse(t) !== null;
    let got = parse(await readOnce(file, ask, model, br, clear));
    if (got === null && !br?.tripped) got = parse(await readOnce(file, ask, model, br, clear));
    return got;
  };
  type QRead = { q: GateQ; got: boolean | number | null; decided: boolean | null; short: string };
  /** ONE GATING QUESTION ON ONE FRAME: Haiku; a fault answer counts only when Sonnet 4.6 on the SAME frame agrees (S0). */
  const askQ = async (file: string, q: GateQ, facts: Pick<ShotFacts, "maxPeople">, br: Breaker | null): Promise<QRead> => {
    const parse: (t: unknown) => boolean | number | null = q === "count" ? countFirst : parseYesNo;
    const got = await askRaw(file, GATE_ASK[q], parse, br);
    const fault = answerFault(q, got as boolean | number | null, facts);
    let conf: boolean | null | undefined;
    let sonnet: boolean | number | null = null;
    if (fault === true) {
      sonnet = parse(await readOnce(file, GATE_ASK[q], GATE_CONFIRM_MODEL, br, (t) => parse(t) !== null));
      conf = answerFault(q, sonnet as boolean | number | null, facts);
    }
    const decided = frameConfirmed(fault, conf);
    const a = (v: boolean | number | null): string => (typeof v === "number" ? String(v) : yn(v as boolean | null));
    return { q, got: got as boolean | number | null, decided, short: `${a(got as boolean | number | null)}${fault === true ? `>${a(sonnet)}` : ""}` };
  };
  /** WHO IS SEEN through the engine's own whoSeen (Sonnet, five tries in a 90 s cap there) — bounded and told to the breaker like
   *  every other read, and never asked once it has tripped (the skeptic; the review's probe on the twelfth film's shot 12, every
   *  read failing, asked it four times after the trip — up to 90 s each in the engine). null: not read. */
  const seenOf = async (u: string, figure: string | undefined, br: Breaker | null): Promise<{ both: boolean | null; figure: boolean | null } | null> => {
    if (!deps.whoSeen || br?.tripped) return null;
    const got = await bounded(Promise.resolve().then(() => deps.whoSeen!(u, figure)), timeoutMs);
    br?.note(got != null);
    return got;
  };
  /** BOTH — the engine's own whoSeen (no figure): null when it cannot be read. */
  const bothOf = async (u: string, br: Breaker | null): Promise<boolean | null> => (await seenOf(u, undefined, br))?.both ?? null;

  /* ---- THE PLACE'S OWN PICTURE, READ ONCE (COUNT, IN BED, FIGURE) ---- */
  const based = new Map<string, Promise<void>>();
  const baseOf = (place: string, master: string | null | undefined, br: Breaker): Promise<void> => {
    if (!master || based.has(place)) return based.get(place) ?? Promise.resolve();
    const p = (async () => {
      const file = await cutPic(master);
      if (!file) return;
      const fig = sheet.figure;
      const figWho = fig ? `${fig.who}${fig.look ? ` (${fig.look})` : ""}` : null;
      // (THE OVERFIT AUDIT, 2026-12-06 — §4.6, the owner: "a patient back in bed is extremely specific yo": "is anyone lying in a
      //  bed" was asked of every place's picture — a beach, a car, a café. Only where the place has a bed; elsewhere: no.)
      const [count, bed, seen] = await Promise.all([
        askRaw(file, GATE_ASK.count, countFirst, br),
        sheet.places[place]?.hasBed ? askRaw(file, GATE_ASK.bed, parseYesNo, br) : Promise.resolve(false),
        figWho ? seenOf(master, figWho, br).then((r) => r?.figure ?? null) : Promise.resolve(null),
      ]);
      const here = (sheet.places[place]?.states || []).some((s) => s.figure !== null);
      const base = placeBaseOf(count, bed, seen, here);
      sheet = withBase(sheet, place, base);
      log(`[testmovie] GATE — the place's own picture (${place.slice(0, 32)}): count ${count ?? "?"}, someone in a bed ${yn(bed)}, the figure ${yn(seen)} → ${base.extras} more allowed, IN BED ${base.bedRule === null ? "by the words" : base.bedRule ? "asked once it is empty" : "never asked here"}`);
    })().catch(() => {});
    based.set(place, p);
    return p;
  };

  /* ---- ONE PICTURE, THE WHOLE START-STILL SET (G1; the skeptic: every candidate and every repair too) ---- */
  type Prev = { kind: StillKind | null; twoHere: boolean; ends: { first: string; last: string } | null };
  type Check = { faults: GateFault[]; hits: FaultHit[]; rec: FaultHit[]; unread: boolean; both: boolean | null | undefined; said: string[] };
  const checkPic = async (u: string, c: { i: number; kind: StillKind; facts: ShotFacts; want: Moment | null; prev: Prev; needBoth: boolean; skipSmile?: boolean; br: Breaker; /** a picture offered IN PLACE of the seed (the ladder's, a repair's): REWIND vets it, a chain seed's own end never — the overfit audit, §4.6 */ vet?: boolean }): Promise<Check> => {
    const out: Check = { faults: [], hits: [], rec: [], unread: false, both: undefined, said: [] };
    const file = await cutPic(u);
    if (!file) { out.unread = true; out.said.push("the picture could not be cut"); return out; }
    const add = (h: FaultHit, acts: boolean): void => { if (acts) { out.faults.push(h.fault); out.hits.push(h); } else out.rec.push(h); };
    // STATE — the picture's own stamp against the moment the shot starts in (by content)
    const st = stampOf(u);
    if (stateFault(st, c.want)) add({ fault: "STATE", note: `stamped ${momentSaid(st)}, the shot wants ${momentSaid(c.want)}` }, true);
    // SAME-SEED — the very picture (md5) or near enough (SSIM ≥ 0.98) of a stamped one whose moment is not this shot's
    if (c.want) {
      for (const [k, s] of [...stamps]) {
        if (k === urlKey(u) || s.place !== c.want.place || sameMoment(s, c.want) !== false) continue;
        const f2 = await cutPic(k);
        if (!f2) continue;
        const md5Same = md5(f2) === md5(file);
        const sim = md5Same ? null : await ssimOf(file, f2);
        if (sameSeedFault({ md5Same, ssim: sim, earlier: s, want: c.want })) { add({ fault: "SAME-SEED", note: `${md5Same ? "same bytes as" : `SSIM ${sim!.toFixed(3)} to`} a picture stamped ${momentSaid(s)}` }, true); break; }
      }
    }
    // REWIND — the previous take's START rather than its end (only after a take of the two, here)
    if (REWIND_KINDS.has(c.kind) && c.prev.twoHere && c.prev.ends) {
      const toFirst = await ssimOf(file, c.prev.ends.first), toLast = await ssimOf(file, c.prev.ends.last);
      out.said.push(`rewind ${toFirst == null ? "?" : toFirst.toFixed(3)}/${toLast == null ? "?" : toLast.toFixed(3)}`);
      // (THE OVERFIT AUDIT, 2026-12-06 — §4.6, the owner: "millions of films made with all realms of generations and requests": a
      //  take whose camera PUSHES IN ends closer than it began, and a CHAIN seed — that take's own end, as the film kept it — read
      //  nearer the take's wide start than its pushed-in last frame: "rewound", with nobody having moved. REWIND now vets only a
      //  STAND-IN picture: a seed that is not the take's own end (a fresh, place or return picture — the twelfth film's shot 2) or
      //  a picture offered in the seed's place (`vet`: the ladder's, a repair's). A chain seed's numbers are still said.)
      const standIn = !!c.vet || c.kind !== "chain";
      if (standIn && rewindFault({ kind: c.kind, prevTwoHere: true, toFirst, toLast })) add({ fault: "REWIND", note: `${toFirst!.toFixed(3)} to the last take's start, ${toLast!.toFixed(3)} to its end` }, true);
    }
    // THE FOUR QUESTIONS (SMILE not again on a single its own still-smile read already asked)
    const qs = GATE_QS.filter((q) => c.facts.ask[q] && !(q === "smile" && c.skipSmile));
    const reads = await Promise.all(qs.map((q) => askQ(file, q, c.facts, c.br)));
    for (const r of reads) {
      out.said.push(`${r.q} ${r.short}${r.q === "count" ? `/${c.facts.maxPeople}` : ""}`);
      if (r.decided === true) add({ fault: FAULT_OF[r.q], got: r.q === "count" ? (r.got as number) : null, max: r.q === "count" ? c.facts.maxPeople : null }, c.facts.decide[r.q]);
      else if (r.decided === null && c.facts.decide[r.q]) out.unread = true;
    }
    if (c.skipSmile && c.facts.ask.smile) out.said.push("smile (its own still-smile read)");
    // (BOTH only where it can still decide: never for a picture already failing or with a question unread, nor once the breaker has
    //  tripped — the review's probe on the twelfth film's shot 12 asked it of every candidate that could no longer pass)
    if (c.needBoth && !out.faults.length && !out.unread && !c.br.tripped) { out.both = await bothOf(u, c.br); out.said.push(`both ${yn(out.both)}`); }
    return out;
  };
  const recSaid = (rec: ReadonlyArray<FaultHit>): string => (rec.length ? `rec ${rec.map(faultSaid).join(", ")}` : "");
  /** (why a picture offered in place of the still failed: its faults, "?" for a question unread, BOTH as read — and "BOTH ?" when
   *  BOTH alone kept it out without being asked) */
  const failSaid = (c: Check, needBoth: boolean): string =>
    [...c.faults, ...(c.unread ? ["?"] : []), ...(needBoth && c.both !== true && (c.both !== undefined || (!c.faults.length && !c.unread)) ? [`BOTH ${yn(c.both)}`] : [])].join(" ");

  /** THE PREVIOUS TAKE, as REWIND and the ladder see it: its kind, whether it was of the two here, its first and last frames. */
  const prevOf = async (i: number, o: GateStillIn): Promise<Prev> => {
    if (i <= 0) return { kind: null, twoHere: false, ends: null };
    const said = deps.shotLooks?.[i - 1]?.[GATE_LOOK.still];
    const kind = kinds[i - 1] ?? ((/^(\w+):/.exec(one(said))?.[1] as StillKind | undefined) || null);
    const samePlace = sheet.shots[i - 1]?.place === sheet.shots[i]?.place;
    const twoHere = prevOfTheTwo({ prevKind: kind, samePlace });
    const kept = takeEnds[i - 1];
    let ends = o.prevFrames && fs.existsSync(o.prevFrames.first) && fs.existsSync(o.prevFrames.last) ? { ...o.prevFrames }
      : kept && fs.existsSync(kept.first) && fs.existsSync(kept.last) ? kept : null;
    if (!ends && twoHere && o.prevClip && fs.existsSync(o.prevClip)) ends = (await cutEnds(o.prevClip, i - 1)) ?? null;
    return { kind, twoHere, ends };
  };
  /** Everyone the sheet places in the shot, for a repair ask (R-COUNT keeps every one of them — the skeptic). */
  const peopleOf = (i: number, o: GateStillIn, kind: StillKind): RepairPerson[] => {
    const s = sheet.shots[i];
    const two = (o.names || []).map(one).filter(Boolean);
    const names = ONE_KINDS.has(kind) ? [one(s?.speaker) || two[0]].filter(Boolean) : [...new Set([...two, ...(s?.named || [])])];
    return names.map((name) => ({ name, look: sheet.people[name]?.look || null, side: o.sides?.[name] ?? null, wear: s?.wear[name] ?? sheet.people[name]?.wear ?? null }));
  };

  /* ---- the background record (record-only questions; never spend, never flag) ---- */
  const recOf: Array<{ s?: string; e?: string; t?: string; p: Array<Promise<void>> }> = [];
  const recLater = (i: number, part: "s" | "e" | "t", fn: () => Promise<string>): void => {
    const r = (recOf[i] ??= { p: [] });
    r.p.push(fn().then((said) => { if (said) r[part] = said; }, () => {}));
  };
  const pairOf = async (a: string, b: string, i: number, tag: string): Promise<string | null> => {
    const d = shotDir(i); mk(d);
    const out = path.join(d, `pair-${tag}-${hex()}.jpg`);
    const r = await ff(["-y", "-v", "error", "-i", a, "-i", b, "-filter_complex", "[0:v]scale=640:-2,pad=iw+20:ih:0:0:white[l];[1:v]scale=640:-2[r];[l][r]hstack=inputs=2", "-frames:v", "1", "-q:v", "3", out]);
    return r.status === 0 && fs.existsSync(out) ? out : null;
  };
  const recStill = (i: number, u: string): void => recLater(i, "s", async () => {
    const file = await cutPic(u);
    if (!file) return "";
    const br = readBreaker();
    const s = sheet.shots[i];
    const who = s?.named.find((nm) => s.wear[nm]);
    // (THE OVERFIT AUDIT, 2026-12-06 — §4.6, the owner: "millions of films made with all realms of generations and requests": the
    //  ward's clock and door were asked of EVERY still — a beach, a car — and their "?" and "0" filled the record. The clock and its
    //  time only where the place's picture is told of a clock (SheetPlace.clock); the door only where the words have set one.)
    const clockHere = !!s && !!sheet.places[s.place]?.clock;
    const doorHere = !!s && !!s.door;
    const [wear, clocks, time, door, hand] = await Promise.all([
      who && s ? askRaw(file, GATE_REC_ASK.wear(sheet.people[who]?.look || who, s.wear[who]), parseYesNoNone, br) : Promise.resolve(undefined),
      clockHere ? askRaw(file, GATE_REC_ASK.clocks, countFirst, br) : Promise.resolve(undefined),
      clockHere ? askRaw(file, GATE_REC_ASK.time, parseTime, br) : Promise.resolve(undefined),
      doorHere ? askRaw(file, GATE_REC_ASK.door, parseDoor, br) : Promise.resolve(undefined),
      askRaw(file, GATE_REC_ASK.hand, parseYesNo, br),
    ]);
    return gateRecSaid({ ...(wear !== undefined ? { wear } : {}), ...(clocks !== undefined ? { clocks } : {}), ...(time !== undefined ? { time } : {}), ...(door !== undefined ? { door } : {}), hand });
  });
  const recEnd = (i: number, endU: string, seedU: string): void => recLater(i, "e", async () => {
    const [e, s] = await Promise.all([cutPic(endU), cutPic(seedU)]);
    if (!e) return "";
    const br = readBreaker();
    const pair = s ? await pairOf(s, e, i, "end") : null;
    // (the clock only where the place has one — the overfit audit, §4.6, as recStill)
    const clockHere = !!sheet.shots[i] && !!sheet.places[sheet.shots[i].place]?.clock;
    const [newThing, clocks, hand, sim] = await Promise.all([
      pair ? askRaw(pair, GATE_REC_ASK.newThing, parseYesNo, br) : Promise.resolve(null),
      clockHere ? askRaw(e, GATE_REC_ASK.clocks, countFirst, br) : Promise.resolve(undefined),
      askRaw(e, GATE_REC_ASK.hand, parseYesNo, br),
      s ? ssimOf(e, s) : Promise.resolve(null),
    ]);
    return `${gateRecSaid({ newThing, ...(clocks !== undefined ? { clocks } : {}), hand })}${sim != null ? ` S:${sim.toFixed(2)}` : ""}`;
  });
  const recTake = (i: number, frames: ReadonlyArray<string>): void => recLater(i, "t", async () => {
    const at = recFrames(frames.length).map((k) => frames[k]).filter(Boolean);
    if (!at.length) return "";
    const br = readBreaker();
    const pair = at.length > 1 ? await pairOf(at[0], at[at.length - 1], i, "take") : null;
    // (the clock only where the place has one — the overfit audit, §4.6, as recStill)
    const clockHere = !!sheet.shots[i] && !!sheet.places[sheet.shots[i].place]?.clock;
    const [newThing, clocks, hands] = await Promise.all([
      pair ? askRaw(pair, GATE_REC_ASK.newThing, parseYesNo, br) : Promise.resolve(null),
      clockHere ? Promise.all(at.map((f) => askRaw(f, GATE_REC_ASK.clocks, countFirst, br))) : Promise.resolve(null),
      Promise.all(at.map((f) => askRaw(f, GATE_REC_ASK.hand, parseYesNo, br))),
    ]);
    const c = (clocks || []).filter((x): x is number => typeof x === "number");
    return gateRecSaid({ newThing, ...(clocks ? { clocks: c.length ? Math.max(...c) : null } : {}), hand: hands.some((h) => h === true) ? true : hands.every((h) => h === false) ? false : null });
  });

  /* ---- a wrapped entry point: whatever throws leaves the shot as it came ---- */
  const wrapped = async <T>(i: number, step: GateStep, same: T, fn: () => Promise<T>): Promise<T> => {
    const t0 = now();
    try { return await fn(); }
    catch (e) { try { say(i, step, `error - the shot goes on as it was: ${msg(e)}`); } catch { /* not even the log: the shot still goes on */ } return same; }
    finally { gateMs += Math.max(0, now() - t0); }
  };
  const readsNow = () => gateReads({ budget, secs: gateSecs(), trippedInARow });

  /* ════════ G1 — THE START STILL ════════ */
  const still = (o: GateStillIn): Promise<GateStillOut> => {
    const same: GateStillOut = { seed: o.seed, faults: [], flagged: false, via: "" };
    return wrapped(o.i, "still", same, async () => {
      await ready();
      const i = o.i, kind = o.kind;
      const s = sheet.shots[i];
      if (!s || !o.seed) return same;
      const c0 = shotOf(i, o.seed, kind);
      kinds[i] = kind;
      const br = readBreaker();
      const head = (said: string) => `${kind}: ${said}`;
      try {
        // (a film picked up after a restart: the repair this shot already drew is used again — the shot arrives at the same still)
        if (c0.still && c0.seed0 === urlKey(o.seed) && onDisk(c0.still.url)) {
          say(i, "still", head(`the repair drawn before the restart is used again (${c0.still.why}) - nothing drawn twice`));
          return { seed: abs(c0.still.url), faults: [], flagged: false, via: "repair (restart)" };
        }
        if (c0.seed0 !== urlKey(o.seed)) { c0.seed0 = urlKey(o.seed); c0.still = null; }
        c0.kind = kind;
        await baseOf(s.place, o.master, br);
        const want = momentAt(sheet, i);
        const p = sheet.places[s.place];
        // (the place's own picture is stamped the place's first moment, on its first use in that moment)
        const board = p ? momentAt(sheet, p.master) : null;
        if (o.master && board && sameMoment(want, board) !== false) stamp(o.master, { ...board, phase: "board" });
        if (o.alts?.returnPicAt && want) stamp(o.alts.returnPicAt, { ...want, phase: "return", shot: i });
        const facts = factsOf(i, kind);
        log(`[testmovie] shot ${i + 1}: ${sheetLine(sheet, i, facts)}`);
        const prev = await prevOf(i, o);
        const first = await checkPic(o.seed, { i, kind, facts, want, prev, needBoth: false, skipSmile: kind === "single" && !!one(o.stillRead), br });
        log(`[testmovie] shot ${i + 1}: GATE reads still — ${first.said.join(" · ") || "none asked"}`);
        if (!first.faults.length) {
          if (!first.unread && want) stamp(o.seed, { ...want, phase: "start", shot: i });
          if (readsNow() === "all") recStill(i, o.seed);
          say(i, "still", head(saidFull({ faults: [], did: [recSaid(first.rec), first.unread ? "a question could not be read (?)" : ""].filter(Boolean).join("; ") })));
          return same;
        }
        if (mode === "record") {
          const said = head(saidFull({ faults: first.hits, did: ["record only", recSaid(first.rec)].filter(Boolean).join("; "), flag: true }));
          say(i, "still", said); flag(i, "still", said);
          return { ...same, faults: first.faults, flagged: true };
        }
        const did: string[] = [];
        const seedFile = await cutPic(o.seed);
        // (a) A PICTURE THE ENGINE ALREADY HAS — each through the WHOLE set, and BOTH for a shot of the two
        const lastFrame = o.alts?.lastClipFrame ?? o.lastFrame ?? null;
        const tried = new Set<string>([urlKey(o.seed)]);
        for (const alt of stillLadder({ kind, faults: first.faults, prevTwoHere: prev.twoHere })) {
          const u = alt === "lastClipFrame" ? lastFrame : alt === "master" ? (o.alts?.master ?? o.master ?? null) : o.alts?.[alt] ?? null;
          if (!u || tried.has(urlKey(u))) continue;
          tried.add(urlKey(u));
          if (!onDisk(u)) { did.push(`${alt} not on disk`); continue; }
          const f = await cutPic(u);
          if (!f || (seedFile && md5(f) === md5(seedFile))) continue;
          const c = await checkPic(u, { i, kind, facts, want, prev, needBoth: facts.needBoth, br, vet: true });
          if (candidateOk({ faults: c.faults, unread: c.unread, both: c.both, needBoth: facts.needBoth })) {
            if (want) stamp(u, { ...want, phase: "start", shot: i });
            if (readsNow() === "all") recStill(i, u);
            const said = head(saidFull({ faults: first.hits, did: [...did, `${alt} kept (a straight cut)`].join("; ") }));
            say(i, "still", said);
            return { seed: abs(u), faults: [], flagged: false, via: alt };
          }
          did.push(`${alt} fails ${failSaid(c, facts.needBoth)}`);
        }
        // (b) ONE "CHANGE ONLY THIS" EDIT — R-REWIND only when the last hold read both still IN the picture and S5's own draw was
        //     not already tried (read here when the hold's record does not say)
        let rewindOk = false;
        if (first.faults.includes("REWIND") && prev.twoHere && lastFrame) {
          const hold = holdLookOf(deps.shotLooks?.[i - 1]?.hold);
          let present = hold.present;
          const names = (o.names || []).map(one).filter(Boolean);
          if (present === null && !hold.tried && names.length >= 2 && deps.bibleFor) {
            const lf = await cutPic(lastFrame);
            // (on Sonnet 4.6, as S5's own hold read is — film-dialogue.server.ts, IDENTITY_READ_MODEL: this read alone stands between
            //  R-REWIND's "both EXACTLY WHERE THEY STAND" and a person who walked out painted back in, and BOTH would pass that
            //  picture; Haiku was never calibrated on it. Anything but a clear YES draws nothing.)
            present = lf ? await askRaw(lf, holdPresentAsk({ a: deps.bibleFor(names[0]), b: deps.bibleFor(names[1]) }), holdPresentRead, br, GATE_CONFIRM_MODEL) : null;
            did.push(`both in last frame ${yn(present)}`);
          }
          rewindOk = rewindRepairOk({ present, tried: hold.tried });
          if (!rewindOk) did.push(hold.tried ? "R-REWIND: the hold's own redraw was already tried" : present === false ? "R-REWIND: one of them is gone - nobody painted back in" : "R-REWIND: not known both are still in it");
        }
        // (R-BED's ask — "keep … both people with the same faces" — was calibrated on a two-shot only (seed12). On a one-person
        //  still or an insert it may draw a second person in, and COUNT, only recorded, could not refuse it: the integration
        //  review, 2026-12-06. So R-BED repairs a picture OF THE TWO only; anything else is flagged, never redrawn.)
        const rk0 = repairOf(first.faults, facts, { want, rewindOk, table });
        const rk = rk0 === "bed" && !OF_THE_TWO.has(kind) ? null : rk0;
        if (rk0 && !rk) did.push("no R-BED: a picture of one person (R-BED was calibrated on a two-shot only)");
        if (rk) {
          // (a tripped breaker spends nothing — the skeptic: a repair its reads cannot vet is only paid for and refused)
          const why = br.tripped ? "its reads are failing" : repairWhyNot({ budget, spent: spentNow(), stillRepairs: stillRepairs[i] || 0 });
          const people = peopleOf(i, o, kind);
          const faces = people.map((pp) => deps.faceFor?.(pp.name)).filter((f): f is string => !!f).map((f) => abs(f));
          const ask = repairAsk(rk, { people, figure: sheet.figure, keepFigure: facts.figureMay, single: ONE_KINDS.has(kind), horror: sheet.restraint, kept: o.kept ?? null });
          const images = rk === "bed" ? [abs(o.seed)] : rk === "rewind" ? [abs(lastFrame), ...faces] : [abs(o.seed), ...faces];
          const R = `R-${rk.toUpperCase()}`;
          if (why) did.push(`no ${R}: ${why}`);
          else if (!ask || !deps.draw || (rk === "rewind" && faces.length < 2)) did.push(`no ${R}: ${!deps.draw ? "nothing to draw with" : !ask ? "not enough to ask it" : "no portraits for both faces"}`);
          else {
            // (counted BEFORE the draw is paid for: a worker that dies waiting for it never draws it twice)
            spent(i).repairs++; stillRepairs[i] = (stillRepairs[i] || 0) + 1; drawnN++; noteSpent(i); await saveCk();
            let drawn: string | null | undefined = null;
            try { drawn = await deps.draw(ask, images); } catch (e) { did.push(`${R} did not come: ${msg(e)}`); }
            if (drawn) {
              const c = await checkPic(drawn, { i, kind, facts, want, prev, needBoth: facts.needBoth, br, vet: true });
              if (candidateOk({ faults: c.faults, unread: c.unread, both: c.both, needBoth: facts.needBoth })) {
                c0.still = { url: urlKey(drawn), why: first.faults.join(" ") };
                if (want) stamp(drawn, { ...want, phase: "start", shot: i });
                await saveCk();
                if (readsNow() === "all") recStill(i, drawn);
                say(i, "still", head(saidFull({ faults: first.hits, did: [...did, `${R} drawn and kept`].join("; ") })));
                return { seed: abs(drawn), faults: [], flagged: false, via: R };
              }
              did.push(`${R} drawn, fails ${failSaid(c, facts.needBoth)}`);
              await saveCk();
            } else if (!did.some((d) => d.startsWith(`${R} did not come`))) did.push(`${R} did not come`);
          }
        } else if (first.faults.some((f) => f !== "FREEZE" && f !== "LETTERBOX")) did.push(facts.repair === "none" ? "the maker's frame: flagged only" : "no repair for it");
        // (c) FLAGGED — the still is kept as it is
        const said = head(saidFull({ faults: first.hits, did: [...did, recSaid(first.rec)].filter(Boolean).join("; "), flag: true }));
        say(i, "still", said); flag(i, "still", said);
        return { ...same, faults: first.faults, flagged: true };
      } finally { if (br.tripped) tripped.add(i); }
    });
  };

  /* ════════ G2 — THE END FRAME ════════ */
  const end = (o: GateEndIn): Promise<GateEndOut> => {
    const same: GateEndOut = { ok: true, end: o.end, redrawn: false, faults: [] };
    if (!o.end) return Promise.resolve(same);
    return wrapped(o.i, "end", same, async () => {
      await ready();
      const i = o.i, kind = kinds[i] ?? "fresh";
      if (!sheet.shots[i]) return same;
      if (readsNow() === "still") { say(i, "end", "not read - the gate reads only start stills now (its time, or its reads failing)"); return same; }
      const facts = factsOf(i, kind, true);
      const br = readBreaker();
      try {
        const check = async (u: string): Promise<{ faults: GateFault[]; hits: FaultHit[]; rec: FaultHit[]; unread: boolean; said: string[] }> => {
          const file = await cutPic(u);
          if (!file) return { faults: [], hits: [], rec: [], unread: true, said: ["the picture could not be cut"] };
          const out = { faults: [] as GateFault[], hits: [] as FaultHit[], rec: [] as FaultHit[], unread: false, said: [] as string[] };
          const reads = await Promise.all(GATE_QS.filter((q) => facts.ask[q]).map((q) => askQ(file, q, facts, br)));
          for (const r of reads) {
            out.said.push(`${r.q} ${r.short}${r.q === "count" ? `/${facts.maxPeople}` : ""}`);
            const h: FaultHit = { fault: FAULT_OF[r.q], got: r.q === "count" ? (r.got as number) : null, max: r.q === "count" ? facts.maxPeople : null };
            if (r.decided === true) { if (facts.decide[r.q]) { out.faults.push(h.fault); out.hits.push(h); } else out.rec.push(h); }
            else if (r.decided === null && facts.decide[r.q]) out.unread = true;
          }
          return out;
        };
        const c = await check(o.end);
        log(`[testmovie] shot ${i + 1}: GATE reads end — ${c.said.join(" · ") || "none asked"}`);
        recEnd(i, o.end, o.seed);
        if (!c.faults.length) { say(i, "end", saidFull({ faults: [], did: [recSaid(c.rec), c.unread ? "a question could not be read (?)" : ""].filter(Boolean).join("; ") })); return same; }
        // (a tripped breaker spends nothing: the redraw's own check could not be read — it is dropped as it is, its change said lost)
        const why = br.tripped ? "its reads are failing" : repairWhyNot({ budget, spent: spentNow() });
        const next = endNext({ faults: c.faults, change: !!o.change, deed: !!o.deed, redrawn: false, repairOk: !why && !!o.redraw?.ask && !!deps.draw, mode });
        if (next === "keep") {
          const said = saidFull({ faults: c.hits, did: "record only - kept", flag: true });
          say(i, "end", said); flag(i, "end", said);
          return { ...same, faults: c.faults };
        }
        const did: string[] = [];
        if (next === "redraw" && o.redraw?.ask && deps.draw) {
          spent(i).repairs++; drawnN++; noteSpent(i); await saveCk();
          let drawn: string | null | undefined = null;
          try { drawn = await deps.draw(o.redraw.ask, o.redraw.images?.length ? o.redraw.images : [abs(o.seed)]); } catch (e) { did.push(`the change picture did not come again: ${msg(e)}`); }
          if (drawn) {
            const c2 = await check(drawn);
            if (!c2.faults.length && !c2.unread) {
              say(i, "end", saidFull({ faults: c.hits, did: "the change picture drawn once more and kept" }));
              return { ok: true, end: abs(drawn), redrawn: true, faults: [] };
            }
            did.push(`drawn once more, fails ${[...c2.faults, ...(c2.unread ? ["?"] : [])].join(" ")}`);
          }
        } else if (o.change && !o.deed && why) did.push(`not drawn again: ${why}`);
        // DROPPED — free: the take ends where the engine takes it
        const lost = o.change && !o.deed ? `the change it makes (${one(o.words).slice(0, 80) || "its picture"}) is LOST for the shots after it: they grow from the place without it` : undefined;
        const said = saidFull({ faults: c.hits, did: [...did, "the end frame is dropped", lost ? "its change is lost for later shots" : ""].filter(Boolean).join("; "), flag: !!lost });
        say(i, "end", said);
        if (lost) { log(`[testmovie] shot ${i + 1}: GATE end — ${lost}`); flag(i, "end", said); }
        return { ok: false, end: undefined, redrawn: false, faults: c.faults, lost };
      } finally { if (br.tripped) tripped.add(i); }
    });
  };

  /* ════════ G3 — THE TAKE ════════ */
  type TakeRead = { frames: string[]; faults: GateFault[]; hits: FaultHit[]; rec: FaultHit[]; unread: boolean; freeze: { total: number; runs: Array<[number, number]>; dur: number } | null; bars: Awaited<ReturnType<typeof barsAt>>; said: string[] };
  const takeFacts = (i: number, kind: StillKind): ShotFacts => {
    const a = factsOf(i, kind), b = factsOf(i, kind, true);
    return { ...a, maxPeople: Math.max(a.maxPeople, b.maxPeople), ask: { ...a.ask, bed: a.ask.bed && b.ask.bed }, decide: { ...a.decide, bed: a.decide.bed && b.decide.bed } };
  };
  const readTake = async (file: string, i: number, k: number, kind: StillKind, facts: ShotFacts, spoken: boolean, reading: boolean, br: Breaker): Promise<TakeRead> => {
    const out: TakeRead = { frames: [], faults: [], hits: [], rec: [], unread: false, freeze: null, bars: null, said: [] };
    const add = (h: FaultHit, acts: boolean): void => { if (acts) { out.faults.push(h.fault); out.hits.push(h); } else out.rec.push(h); };
    out.frames = await gridOf(file, path.join(shotDir(i), `s${i + 1}-t${k}`));
    if (reading && out.frames.length) {
      const grid = takeGrid({ frames: out.frames.length, kind, spoken, restraint: sheet.restraint });
      const per = await Promise.all(GATE_QS.filter((q) => facts.ask[q]).map(async (q) => {
        const got: Array<{ t: number; fault: boolean | null; n: number | null }> = [];
        const said: string[] = [];
        const at = grid[q];
        for (let b = 0; b < at.length; b += GATE_READS_AT_ONCE) {
          if (takeFault(q, got).fault || br.tripped) break;
          const batch = at.slice(b, b + GATE_READS_AT_ONCE);
          const rs = await Promise.all(batch.map((j) => askQ(out.frames[j], q, facts, br)));
          rs.forEach((r, x) => { got.push({ t: frameTime(batch[x]), fault: r.decided, n: typeof r.got === "number" ? r.got : null }); said.push(`${frameTime(batch[x])}${r.short}`); });
        }
        return { q, tf: takeFault(q, got), got, said, n: at.length };
      }));
      for (const r of per) {
        out.said.push(`${r.q} ${r.said.join(" ") || "-"}`);
        if (r.tf.fault) {
          const ns = r.got.filter((g) => g.fault === true && g.n != null).map((g) => g.n as number);
          add({ fault: FAULT_OF[r.q], at: r.tf.at, got: r.q === "count" && ns.length ? Math.max(...ns) : null, max: r.q === "count" ? facts.maxPeople : null }, facts.decide[r.q]);
        } else if (facts.decide[r.q] && r.n > 0 && r.tf.read === 0) out.unread = true;
      }
    } else if (!reading) out.said.push("not read (only start stills are read now)");
    else { out.said.push("the take could not be cut into frames"); out.unread = GATE_QS.some((q) => facts.decide[q]); }
    if (facts.freeze) {
      out.freeze = await freezeOf(file);
      if (out.freeze && freezeFault(out.freeze.total, kind)) add({ fault: "FREEZE", got: `${out.freeze.total.toFixed(2)} s` }, true);
    }
    out.bars = await barsAt(file);
    if (out.bars) add({ fault: "LETTERBOX", got: `${out.bars.top}/${out.bars.bottom} px` }, true);
    return out;
  };
  /** THE WINNER IN PLACE: each file copied to "<file>.gate.tmp" beside it, and only when every copy came out whole, renamed over —
   *  a copy that fails half way (a full disk) never touches the take the film will use. */
  const inPlace = (pairs: ReadonlyArray<readonly [string, string]>): boolean => {
    const copy = deps.copyFile ?? ((s: string, d: string) => fs.copyFileSync(s, d));
    const tmps: string[] = [];
    try {
      for (const [src, dst] of pairs) { const t = `${dst}.gate.tmp`; tmps.push(t); copy(src, t); }
    } catch (e) { rm(...tmps); log(`[testmovie] GATE — the kept take could not be copied in place (${msg(e)}): the first take stays`); return false; }
    try { pairs.forEach(([, dst], k) => fs.renameSync(tmps[k], dst)); return true; }
    catch (e) { rm(...tmps); log(`[testmovie] GATE — the kept take could not be renamed in place (${msg(e)})`); return false; }
  };
  /** A file rewritten in place by one ffmpeg run (the freeze cut, the bars cropped): the run writes beside it, and only a whole
   *  result of the length expected is renamed over it. */
  const rewrite = async (file: string, tag: string, argsFor: (out: string) => string[], expect: number | null): Promise<boolean> => {
    const out = `${file.replace(/\.mp4$/i, "")}-${tag}${hex()}.mp4`;
    const r = await ff(argsFor(out));
    const got = r.status === 0 && fs.existsSync(out) ? await secondsOf(out) : 0;
    if (!got || (expect != null && Math.abs(got - expect) > 0.15)) { rm(out); return false; }
    try { fs.renameSync(out, file); return true; } catch { rm(out); return false; }
  };
  const accepted: Array<{ path: string; size: number; mtime: number } | undefined> = [];
  const sigOf = (f: string): { size: number; mtime: number } | null => { try { const s = fs.statSync(f); return { size: s.size, mtime: s.mtimeMs }; } catch { return null; } };

  const take = <O, G>(o: GateTakeIn<O, G>): Promise<GateTakeOut> => {
    const same: GateTakeOut = { path: o.path, kept: "first", faults: [], flagged: false };
    return wrapped(o.i, "take", same, async () => {
      await ready();
      const i = o.i, kind = o.kind;
      if (!sheet.shots[i] || !o.path || !fs.existsSync(o.path)) return same;
      const c0 = shotOf(i, o.seed ?? "", kind);
      const seedKey = urlKey(o.seed) || c0.seed0;
      const reading = readsNow() === "all";
      const facts = takeFacts(i, kind);
      const br = readBreaker();
      // (a retake is a NEW take: it is read on a breaker of its own — reads that came back during the engine's 3–4 minute wait
      //  judge it; on the first take's tripped breaker not one of its reads was made, and the ~$1 it cost was thrown away)
      const br2 = readBreaker();
      try {
        const v1 = await readTake(o.path, i, 1, kind, facts, !o.silent, reading, br);
        log(`[testmovie] shot ${i + 1}: GATE reads take — ${v1.said.join(" | ") || "none asked"}`);
        let v = v1, kept: "first" | "second" = "first";
        const did: string[] = reading ? [] : ["not read: only start stills are read now"];
        // (a film picked up after a restart: the retake already bought for this very still and these words is read, never bought
        //  again — it is paid for, so the budget it already counts in never stops it)
        const reuse = prevCk && prevCk.i === i ? c0.takes.find((t) => t.seed === seedKey && t.prompt === o.prompt && fs.existsSync(t.path)) : undefined;
        // (a tripped breaker buys nothing — the skeptic; the review's probe on the twelfth film's shot 4: a grin confirmed at 0.2 s,
        //  then every read failing — the retake was bought and never read)
        const whyNot = reuse ? "" : br.tripped ? "its reads are failing: not taken again" : retakeWhyNot({ budget, spent: spentNow(), i, secs: gateSecs(), shotRetakes: spent(i).retakes });
        const next = takeNext({ faults: v1.faults, stillFaults: o.stillFaults, mode, whyNot: whyNot || undefined });
        if (next.next === "retake") {
          try {
            let raw: string;
            if (reuse) { raw = reuse.path; did.push("the retake bought before the restart is read again"); }
            else {
              // (counted BEFORE it is paid for: a worker that dies while it is made never buys it twice)
              spent(i).retakes++; noteSpent(i); retakeSecs += Math.max(0, o.secs || 0); await saveCk();
              const url = await o.make(1);
              raw = path.join(rendersDir, `tm-${now()}-${hex()}.mp4`);
              await (await pieces("download"))(url, raw);
              if (!(fs.existsSync(raw) && (await secondsOf(raw)) > 1)) throw new Error("the retake did not download");
              c0.takes.push({ path: raw, prompt: o.prompt, seed: seedKey, faults: [] });
              await saveCk();
            }
            const talked2: Talked = { on: false };
            if (o.breath) talked2.breath = true;
            const trimmed2 = await o.trim(raw, o.trimOpts(o.prompt, talked2));
            const dry2 = await (await pieces("guard"))(trimmed2, o.guardOpts(o.prompt));
            const out2 = o.chain ? await (await pieces("chainVoice"))(dry2, o.chain) : dry2;
            const v2 = await readTake(out2, i, 2, kind, facts, !o.silent, reading, br2);
            log(`[testmovie] shot ${i + 1}: GATE reads retake — ${v2.said.join(" | ") || "none asked"}`);
            const ckTake = c0.takes.find((t) => t.path === raw);
            if (ckTake) { ckTake.faults = [...new Set(v2.faults)]; await saveCk(); }
            const pick = gateKeep({ faults: v1.faults, unread: v1.unread }, { faults: v2.faults, unread: v2.unread });
            const s = spentNow();
            did.push(`retake ${s.retakes}/${budget.retakes}: ${v2.faults.length ? [...new Set(v2.faults)].join(" ") : v2.unread ? "unread" : "clean"}`);
            if (pick === "second") {
              const pairs: Array<[string, string]> = o.path === o.dry ? [[out2, o.dry]] : [[dry2, o.dry], [out2, o.path]];
              if (inPlace(pairs)) {
                for (const key of Object.keys(o.talked)) delete o.talked[key];
                Object.assign(o.talked, talked2);
                v = v2; kept = "second";
                did.push("kept 2nd");
              } else did.push("the 2nd could not be put in place: kept 1st");
            } else did.push("kept 1st");
          } catch (e) { did.push(`the retake did not come (${msg(e)}): kept 1st`); }
        } else if (next.next === "flag") did.push(next.why);
        // FIXED IN PLACE on the take that is kept: a wordless take's frozen runs cut short; the bars cropped away
        if (v.faults.includes("FREEZE") && v.freeze) {
          if (!o.silent) did.push("frozen in a spoken take: flagged only");
          else if (mode === "record") did.push("frozen: record only");
          else {
            const spans = freezeKeep(v.freeze.dur, v.freeze.runs);
            const hasAudio = await (async () => { try { return (await pieces("hasAudio"))(o.path); } catch { return true; } })();
            const expect = spans ? spans.reduce((t, [a, b]) => t + (b - a), 0) : null;
            const files = [...new Set([o.path, o.dry])];
            let cut = !!spans;
            for (const f of files) if (spans && cut) cut = await rewrite(f, "gfz", (out) => freezeCutArgs({ input: f, output: out, spans, audio: hasAudio }), expect);
            did.push(cut && spans ? `frozen runs cut to ${FREEZE_CUT_TO} s: ${v.freeze.dur.toFixed(2)} → ${expect!.toFixed(2)} s` : "frozen: could not be cut");
          }
        }
        if (v.faults.includes("LETTERBOX") && v.bars) {
          if (mode === "record") did.push("bars: record only");
          else {
            const bars = v.bars;
            const files = [...new Set([o.path, o.dry])];
            const dur = await secondsOf(o.path);
            let ok = true;
            for (const f of files) if (ok) ok = await rewrite(f, "glb", (out) => barsCropArgs({ input: f, output: out, frame: bars.frame, top: bars.top, bottom: bars.bottom }), dur || null);
            did.push(ok ? `bars cropped (${bars.top}/${bars.bottom} px)` : "bars: could not be cropped");
          }
        }
        // (the take in place, as it now is: its first and last frames for the next shot's REWIND; its background record)
        const changed = kept === "second" || did.some((d) => d.startsWith("frozen runs cut") || d.startsWith("bars cropped"));
        if (changed) await cutEnds(o.path, i); else keepEnds(i, v.frames[0] ?? null, v.frames[v.frames.length - 1] ?? null);
        const sig = sigOf(o.path);
        accepted[i] = sig ? { path: o.path, ...sig } : undefined;
        if (reading) recTake(i, v.frames);
        const flagged = v.faults.length > 0;
        // (the record leads with what the FIRST take showed; what the retake showed, and which was kept, is what was done)
        const said = saidFull({ faults: v1.hits, did: [...did, recSaid(v.rec), v.unread ? "a question could not be read (?)" : ""].filter(Boolean).join("; "), flag: flagged });
        say(i, "take", said);
        if (flagged) flag(i, "take", said);
        return { path: o.path, kept, faults: [...new Set(v.faults)], flagged };
      } finally { if (br.tripped || br2.tripped) tripped.add(i); }
    });
  };

  /* ════════ G4 — THE AUDIT ════════ */
  const audit = (i: number, clip?: string | null, handed?: ReadonlyArray<string | null | undefined>, o: { cutOnly?: boolean } = {}): Promise<void> =>
    wrapped(i, "audit", undefined, async () => {
      await ready();
      if (!sheet.shots[i]) return;
      const kind = kinds[i] ?? "fresh";
      const acc = accepted[i];
      const sig = clip ? sigOf(clip) : null;
      const moved = !!clip && !!sig && (!acc || acc.path !== clip || acc.size !== sig.size || acc.mtime !== sig.mtime);
      if (clip && sig && (moved || !takeEnds[i])) {
        // (the take in the film is not the one G3 passed — the sighting's retake, S5's hold cut: the next shot's REWIND is measured
        //  against THIS one)
        await cutEnds(clip, i);
        if (moved && acc && acc.path !== clip && !o.cutOnly && readsNow() === "all") {
          const facts = takeFacts(i, kind);
          const br = readBreaker();
          const d = shotDir(i); mk(d);
          const dur = await secondsOf(clip);
          const mid = await frameAt(clip, dur > 0 ? dur / 2 : 0, path.join(d, `audit-mid-${hex()}.jpg`));
          const frames = [mid, takeEnds[i]?.last ?? null].filter((f): f is string => !!f);
          const hits: FaultHit[] = [], said: string[] = [];
          for (const q of GATE_QS.filter((x) => facts.ask[x])) {
            const rs = await Promise.all(frames.map((f) => askQ(f, q, facts, br)));
            said.push(`${q} ${rs.map((r) => r.short).join(" ")}`);
            const tf = takeFault(q, rs.map((r, k) => ({ t: k === 0 ? Math.round((dur / 2) * 100) / 100 : Math.round(dur * 100) / 100, fault: r.decided })));
            if (tf.fault && facts.decide[q]) hits.push({ fault: FAULT_OF[q], at: tf.at, got: q === "count" ? Math.max(...rs.map((r) => (typeof r.got === "number" ? r.got : 0))) : null, max: q === "count" ? facts.maxPeople : null });
          }
          if (br.tripped) tripped.add(i);
          log(`[testmovie] shot ${i + 1}: GATE reads audit — ${said.join(" · ") || "none asked"}`);
          const out = saidFull({ faults: hits, did: hits.length ? "the take in the film is not the one the gate passed - never taken again" : "the take in the film (not the one the gate passed) read clean", flag: hits.length > 0 });
          say(i, "audit", out);
          if (hits.length) flag(i, "audit", out);
        }
      }
      // THE MOMENT STAMPS, on the frames actually handed on — the moment the shot ENDS in (the skeptic: a start stamp on the frame
      // where the bed was just found empty faulted the shot that carried on from it)
      const after = stateAfter(sheet, i);
      if (after) for (const u of handed || []) if (u) stamp(u, { ...after, phase: "end", shot: i });
      // (the shot's background record, on its record before it is checkpointed)
      const rec = recOf[i];
      if (rec) {
        await Promise.all(rec.p);
        const said = [rec.s ? `s[${rec.s}]` : "", rec.e ? `e[${rec.e}]` : "", rec.t ? `t[${rec.t}]` : ""].filter(Boolean).join(" ");
        if (said) { note(i, GATE_LOOK.rec, said); log(gateLog(i, "rec", said)); }
      }
      trippedInARow = tripped.has(i) ? trippedInARow + 1 : 0;
      if (trippedInARow >= 2) log(`[testmovie] shot ${i + 1}: GATE — reads failed in ${trippedInARow} shots in a row: only the start stills are read from here on`);
      await saveCk();
      // (its frames are done with; the previous shot's ends too — this shot's are kept for the next one)
      rm(shotDir(i));
      if (i > 0) rm(path.join(keepDir, `s${i}-first.jpg`), path.join(keepDir, `s${i}-last.jpg`));
    });

  /** G5 — the piece's own record of the gate (wrapped: it goes into the finished piece, which must never fail for it) */
  const summary = (): GateSummary => {
    const reads = counts.haiku + counts.sonnet;
    const usd = Math.round((counts.haiku * 0.0015 + counts.sonnet * 0.004 + drawnN * 0.15 + retakeSecs * 0.14) * 100) / 100;
    try {
      const s = spentNow();
      return { mode, flagged: flags.slice(), spent: { repairs: s.repairs, retakes: s.retakes, reads, usd, secs: Math.round(gateSecs()) }, sheet: sheet.shots.map((_, i) => sheetLine(sheet, i)) };
    } catch { return { mode, flagged: flags.slice(), spent: { repairs: drawnN, retakes: 0, reads, usd, secs: Math.round(gateSecs()) }, sheet: [] }; }
  };
  return {
    mode, on: mode === "on", record: mode === "record",
    still, end, take, audit, summary, flags,
    sheet: () => sheet,
    cleanup: () => rm(jobDir),
  };
}

/** At most `n` at once. */
function limiter(n: number): <T>(fn: () => Promise<T>) => Promise<T> {
  let active = 0;
  const waiting: Array<() => void> = [];
  return async <T>(fn: () => Promise<T>): Promise<T> => {
    if (active >= n) await new Promise<void>((r) => waiting.push(r));
    active++;
    try { return await fn(); } finally { active--; waiting.shift()?.(); }
  };
}
/** A promise cut off after `ms` (null — no answer; the call itself is left to finish on its own). */
function bounded<T>(p: Promise<T>, ms: number): Promise<T | null> {
  return new Promise<T | null>((res) => {
    const t = setTimeout(() => res(null), ms);
    (t as { unref?: () => void }).unref?.();
    p.then((v) => { clearTimeout(t); res(v); }, () => { clearTimeout(t); res(null); });
  });
}
