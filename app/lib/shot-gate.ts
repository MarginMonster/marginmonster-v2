/* ═══════════ THE SHOT GATE · S1 — THE GATE'S PURE POLICY (SHOT_GATE — shot-gate.server.ts reads and draws; this decides) ═══════════
 * The twelfth film, "The Pillow's Secret" (2026-12-05), shipped thirteen shots and its reviewers found the patient back in an
 * EMPTY bed (shot 12), time running backwards (shot 2 opened at the door shot 1 had walked away from), a seven-second frozen
 * tableau (shot 5), a stranger and his arm walking through (shots 6 and 9), a look into the lens (shot 10) and grins (shots 3,
 * 4, 7). Every start still, end frame and take is now held against the film's continuity sheet (shot-sheet.ts): four one-word
 * questions on single whole frames at 1280 px — only the ones calibrated on real frames may act (GATE_STATUS) — and five free
 * pixel checks. A failing still: a picture the engine already has, then ONE "change only this" edit, then a FLAG. A failing end
 * frame: dropped (a change picture gets one redraw first). A failing take: ONE retake, the better take kept. Whatever still fails
 * is FLAGGED on the shot's record, never shipped silently. Everything here is pure: the questions word for word, the parsers,
 * the kinds of start still, what each shot may hold, the free checks' thresholds, the decision rules, the budget, the repair
 * asks and the record strings. SHOT_GATE=off: nothing of this runs; =record: everything is read and recorded, nothing acts. */
import { TAKE_FRAME_ASK, figureByLook, holdFacesAsk, returnStatePicture, whoSeenAsk } from "./acted-picture.ts";
import { bedRuleOf, momentAt, sameMoment, type Moment, type ShotSheet } from "./shot-sheet.ts";

const one = (s: unknown): string => (typeof s === "string" ? s : s == null ? "" : String(s)).replace(/\s+/g, " ").trim();
/** (never a quotation mark in an ask: the engine's rule for every picture and clip word) */
const unq = (s: unknown): string => one(s).replace(/["“”«»„‟‹›‘‚‛`´]/g, "");

/* ---- THE SWITCH ---- */

export type GateMode = "on" | "record" | "off";
/** SHOT_GATE: "off" — nothing read, nothing changed: every film exactly as before; "record" — every read, check and flag runs and
 *  is recorded, nothing is swapped, drawn, dropped or retaken; anything else — "on". The default is ON (the owner, 2026-12-05:
 *  "do whatever needed… even big changes"): a question the calibration has not cleared ships as "record" in GATE_STATUS, so only
 *  calibrated questions ever spend. */
/** WATCH, DON'T STEER — the default is "record" (2026-12-06). The owner, the day the gate went live: "There can be grins in
 *  horror movies homie" and "a patient back in bed is extremely specific yo, we plan to have millions of films made with all
 *  realms of generations and requests". The gate's acting questions came from ONE test story (the night nurse, room nine): it
 *  now reads and LOGS every still and take — the data on what goes wrong across every kind of film — and retakes or redraws
 *  nothing. SHOT_GATE unset or "record": watch; "off": nothing at all; any other value ("on"): it acts as built (retakes,
 *  repairs). */
export function shotGateMode(env: Record<string, string | undefined> = process.env): GateMode {
  const v = (env.SHOT_GATE || "").trim().toLowerCase();
  return v === "off" ? "off" : v === "" || v === "record" ? "record" : "on";
}

/* ---- THE QUESTIONS, word for word ---- */

export type GateQ = "smile" | "lens" | "count" | "bed";
export const GATE_QS: readonly GateQ[] = ["smile", "lens", "count", "bed"];
/** The four GATING questions — one image, whole, 1280 px wide, Haiku 4.5; the expected answer comes from the sheet. SMILE is the
 *  take look's own (acted-picture.ts → TAKE_FRAME_ASK, SMILE-ASK.md: 31/31 stills, 10/10 serious frames); LENS, COUNT and IN BED
 *  are GATE-CALIB.md's, verbatim (10/10, 11/11, 11/11). The reads manifest's own wordings for those three (gate-calib.json
 *  G2/G4/G5) are different and were never calibrated: never these. */
export const GATE_ASK: Readonly<Record<GateQ, string>> = {
  smile: TAKE_FRAME_ASK,
  lens: "This is ONE frame of a film. Is any person looking straight INTO THE CAMERA — the face turned to us and the eyes on the lens, as if meeting the viewer's eyes? Someone looking past the camera, at another person, or at something in the room is NOT. Answer with ONE word: YES or NO.",
  count: "This is ONE frame of a film. Count EVERY person you can see in it — people in front, in the background, in a doorway, lying in a bed, or seen only in part (a head, a body). Answer with ONE number only.",
  bed: "This is ONE frame of a film. Is any person LYING IN A BED in this picture — in it, under or on its covers, even far in the background? A person standing or sitting beside a bed is NOT lying in it. Answer with ONE word: YES or NO.",
};
/** BOTH — the engine's own whoSeenAsk, no-figure form (asked through the engine's whoSeen, Sonnet 4.6, memoised): used only to
 *  VET a picture offered in place of a two-shot's still, or a repair of one — never re-asked where speaker-seen already asked. */
export const gateBothAsk = (a: string, b: string): string => whoSeenAsk({ a, b });
/** The RECORD-ONLY questions (written to look.gateRec; never spend, never flag) — each promoted only at 100% on controls and ≥90%
 *  on faults, measured on the next films' records. FACE: GATE-CALIB "SAME WOMAN" (Sonnet 4.6; the portrait LEFT, the film's
 *  face RIGHT, one image) — 8/9, and NO for every twelfth-film VALENTINA, so it can never gate; the man's form is uncalibrated.
 *  WEAR, CLOCKS, TIME, DOOR, HAND: gate-calib.json G6, G8_CLOCKS, G8_TIME, G9, G12, verbatim. NEW THING: new (two frames side
 *  by side, 640 px each, a 20 px white bar). */
export const GATE_REC_ASK = {
  face: "The LEFT photo is a studio portrait of an actress. The RIGHT photo is from a film. Is the woman on the RIGHT the SAME woman as on the LEFT? Judge only the face itself — the shape of the face and jaw, the eyes, nose and lips, the skin tone — not the expression, the hair style, the light or the clothes. A different woman who merely has similar dark hair is NOT the same. Answer with ONE word: YES or NO.",
  faceMan: "The LEFT photo is a studio portrait of an actor. The RIGHT photo is from a film. Is the man on the RIGHT the SAME man as on the LEFT? Judge only the face itself — the shape of the face and jaw, the eyes, nose and lips, the skin tone — not the expression, the hair style, the light or the clothes. A different man who merely has similar dark hair is NOT the same. Answer with ONE word: YES or NO.",
  wear: (who: string, wear: string): string => `This is ONE frame of a film. Look only at ${unq(who)}. Is ${unq(wear)} worn OVER the top, on both shoulders — not missing, not hanging off one shoulder, not another colour and not another kind of garment? If that person or their upper body is not seen at all, answer NONE. Answer with ONE word: YES, NO or NONE.`,
  clocks: "This is ONE frame of a film. How many CLOCKS can be seen in it? Answer with ONE number.",
  time: "This is ONE frame of a film. Read the time on the digital clock in it, digit by digit. Answer with the time only, like 2:30 — or NONE if no clock's time can be read.",
  door: "This is ONE frame of a film. Look at the door of the room (the one nearest the camera if there are several). Is it OPEN — a gap at its edge, or the doorway seen through — or SHUT tight in its frame? Answer with ONE word: OPEN, SHUT, or NONE if no door is seen.",
  newThing: "This image holds TWO frames of the same film shot side by side, divided by a white bar: the LEFT is how the shot starts, the RIGHT how it ends. Has any THING or PERSON appeared on the RIGHT that is not on the LEFT — a new person, hand, screen, monitor, clock, sign, note or object? People moving, turning or changing their expression, and the camera moving, do NOT count. Answer with ONE word: YES or NO.",
  hand: "This is ONE frame of a film. Is there a hand or an arm in it that belongs to nobody we can see — reaching in from the edge of the frame or from behind someone, its body not in the picture? Answer with ONE word: YES or NO.",
} as const;

/* ---- WHICH QUESTIONS MAY ACT ---- */

export type GateStatus = "gate" | "record";
/** ONE LINE A QUESTION. "gate": it may redraw a still, drop an end frame, retake a take, flag; "record": read and recorded only.
 *  FINAL (S0, 2026-12-05 — scratchpad gate/final/CALIB-RESULTS.md; applied by S3, the shot gate): each named case read 3 times on
 *  Haiku 4.5, then every 0.2 s frame of the 22 non-insert takes of the eleventh and twelfth films (562 frames) scored with the
 *  production rules, a Haiku fault counting only when Sonnet 4.6 agrees on the same frame (shot-gate.server.ts):
 *    SMILE — controls 72/72 reads NO, faults 35/36; the sweep found 9 true faults, 0 false, 0 missed: GATE.
 *    IN BED — 20/20 on all 3 reads; the sweep found the twelfth's shot 12, 0 false, 0 missed: GATE.
 *    LENS — never a false alarm, but faults only 5/7 (a small frontal face, a glance over a shoulder; three looks the sweep
 *           missed): below the 90 % bar — RECORD.
 *    COUNT — faults only 3/4, and one false fault in the sweep (the eleventh's patient seen through her door, a figure the sheet
 *           cannot know): RECORD.
 *  Promoting one is this one line, once the next films' records clear the bar. */
/*  (THE OVERFIT AUDIT, 2026-12-06 — §2.5. The owner: "There can be grins in horror movies homie", and "a patient back in bed is
 *   extremely specific yo, we plan to have millions of films made with all realms of generations and requests". SMILE and IN
 *   BED were tuned only on the eleventh and twelfth nurse films — the bed question exists for "the patient back in bed" — so
 *   both are RECORD: still read and logged, never a redraw or a retake, even if SHOT_GATE=on is ever set.) */
export const GATE_STATUS: Readonly<Record<GateQ, GateStatus>> = {
  smile: "record",
  lens: "record",
  count: "record",
  bed: "record",
};
/** LENS ON AN OVER-THE-SHOULDER (the skeptic): there the speaker's eyes sit just off the lens BY DESIGN — the eleventh film's
 *  shot 4, JAMAL a hand's width right of it. S0 read the over-the-shoulder takes (eleventh 04, twelfth 03) as controls: 42 of 42
 *  reads and all 39 sweep frames NO — so an over-the-shoulder keeps the LENS ask as any shot does (moot while LENS is "record"). */
export const LENS_OVER: GateStatus = "gate";
export type RepairKind = "bed" | "rewind" | "count" | "lens" | "smile";
/** WHICH "CHANGE ONLY THIS" EDITS MAY BE DRAWN (~15¢ each). An edit can drift a face, the clothes or the layout, so each is on only
 *  once its test draws passed by eye (the bar: 5 of 6 right, every read passing). FINAL (S0's test draws, gate/final/draws/):
 *    R-BED 3/3 right, every read passing (and round 15's own 4/4) — on; R-REWIND 3/3 (a tighter two-shot of the same instant, both
 *    in) — on, only where rewindRepairOk allows; R-LENS 3/3 — on (moot while LENS is "record"); R-COUNT 4/5 (one draw turned both
 *    to the lens) — off; R-SMILE 1/6 ("nobody smiles" turned the faces to the camera, and changed a face) — off: a smiling still
 *    gets the engine's own pictures, or a FLAG. */
export const GATE_REPAIR: Readonly<Record<RepairKind, boolean>> = {
  bed: true,
  rewind: true,
  count: false,
  lens: true,
  smile: false,
};

/* ---- THE READS ---- */

/** Haiku 4.5 (anthropicVision's own default, named) reads every gating question; Sonnet 4.6 confirms a fault and reads FACE. */
export const GATE_READ_MODEL = "claude-haiku-4-5-20251001";
export const GATE_CONFIRM_MODEL = "claude-sonnet-4-6";
export const GATE_READ_TOKENS = 6;
/** (each picture is cut LOCALLY to the calibrated size and sent inline; a take is cut ONCE into a 0.2 s grid) */
export const GATE_PICTURE_CUT = "scale=1280:-2";
export const GATE_FRAME_STEP = 0.2;
export const GATE_FRAME_CUT = "fps=5,scale=1280:-2";
export const GATE_READS_AT_ONCE = 8;
/** A READ IS BOUNDED (the skeptic): anthropicVision retries five times inside a 90 s cap, and in a 429 storm a take's ~86 reads,
 *  8 at a time, would hold a shot ~16 minutes and the film past its lane hold (the next film starts beside it). Each read is cut
 *  off at this many ms; this many failed or empty reads IN A ROW stop all reads for that still or take ("?", nothing spent); after
 *  this many tripped shots in a row, only the start stills are read for the rest of the film. */
export const GATE_READ_TIMEOUT_MS = 20_000;
export const GATE_BREAKER = 3;
export const GATE_TRIPPED_SHOTS = 2;
/** The breaker: note each read (ok — a clear answer came back); `tripped` once GATE_BREAKER in a row failed. */
export function readBreaker(limit: number = GATE_BREAKER): { readonly tripped: boolean; readonly run: number; note(ok: boolean): void } {
  let run = 0, tripped = false;
  return {
    get tripped() { return tripped; },
    get run() { return run; },
    note(ok: boolean) { if (tripped) return; run = ok ? 0 : run + 1; if (run >= limit) tripped = true; },
  };
}

/* ---- PARSERS (strict: an answer that is not one of the words is no answer — null, "?", never a pass) ---- */

const firstWord = (text: unknown): string => one(text).replace(/[*_`#>.,!:;"'“”()[\]]+/g, " ").trim().split(/\s+/)[0]?.toUpperCase() || "";
/** YES or NO; null otherwise ("**YES**" and "Yes." are YES; "", "I cannot tell" — null). */
export function parseYesNo(text: unknown): boolean | null {
  const w = firstWord(text);
  return w === "YES" ? true : w === "NO" ? false : null;
}
/** YES, NO or NONE (WEAR). */
export function parseYesNoNone(text: unknown): boolean | "none" | null {
  const w = firstWord(text);
  return w === "YES" ? true : w === "NO" ? false : w === "NONE" ? "none" : null;
}
const NUMBER_WORDS: Readonly<Record<string, number>> = { zero: 0, none: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
/** The first whole number 0–20, or a number word zero to ten ("2 people" — 2, "three" — 3); null otherwise. */
export function parseCount(text: unknown): number | null {
  for (const tok of one(text).replace(/[*_`#>"'“”()[\]]+/g, " ").split(/[\s,.;:!?]+/)) {
    if (!tok) continue;
    if (/^\d+$/.test(tok)) { const n = Number(tok); return n >= 0 && n <= 20 ? n : null; }
    const w = NUMBER_WORDS[tok.toLowerCase()];
    if (w !== undefined) return w;
  }
  return null;
}
/** A clock's reading "h:mm" (TIME) — "none" when it says NONE; null otherwise. */
export function parseTime(text: unknown): string | "none" | null {
  const t = one(text);
  const m = /\b([0-2]?\d):([0-5]\d)\b/.exec(t);
  if (m) return `${Number(m[1])}:${m[2]}`;
  return firstWord(t) === "NONE" ? "none" : null;
}
/** OPEN, SHUT (or CLOSED) or NONE (DOOR); null otherwise. */
export function parseDoor(text: unknown): "open" | "shut" | "none" | null {
  const w = firstWord(text);
  return w === "OPEN" ? "open" : w === "SHUT" || w === "CLOSED" ? "shut" : w === "NONE" ? "none" : null;
}

/* ---- THE START STILL'S KIND (from the flags the engine has in scope where every start still passes) ---- */

export type StillKind = "approved" | "opened" | "reveal" | "sighting" | "insert" | "react" | "close" | "move" | "single" | "over" | "solo" | "return" | "chain" | "place" | "fresh";
export type StillFlags = {
  /** a frame the maker approved (approvedFrames[i]) */ approved?: boolean;
  /** the film's opening frame (opened) */ opened?: boolean;
  revealed?: boolean;
  /** a sighting (the engine's Sighting, or any truthy) */ sighted?: unknown;
  /** the beat whose picture came (beatOn ? beat : null) — "hold" is a shot of the two */ beat?: string | null;
  /** a close-up cut-in that is not a beat */ close?: boolean;
  single?: boolean;
  over?: boolean;
  /** one of the two alone (runSolo || soloName) */ solo?: unknown;
  /** the seed is the place as the story left it (returnSeed) */ returned?: boolean;
  /** the seed is the last frame (prevFrameUrl) */ chained?: boolean;
  /** the seed is the place's own picture (master.url) */ place?: boolean;
};
/** WHAT KIND OF START STILL IT IS — the first that applies: the maker's frame; the opening; the reveal; a sighting; an insert, a
 *  silent close-up, a move (a beat whose picture came); a close-up; over the shoulder; one of the two alone; a single; the place
 *  as the story left it; the place's own picture (before the chain: a last frame handed on that IS the place's picture is still
 *  the board's picture); the last frame; anything else — a fresh draw (a new angle, a re-anchor, a change picture). */
export function stillKindOf(f: StillFlags): StillKind {
  if (f.approved) return "approved";
  if (f.opened) return "opened";
  if (f.revealed) return "reveal";
  if (f.sighted) return "sighting";
  if (f.beat === "insert") return "insert";
  if (f.beat === "react") return "react";
  if (f.beat === "move") return "move";
  if (f.close) return "close";
  if (f.over) return "over";
  if (f.solo) return "solo";
  if (f.single) return "single";
  if (f.returned) return "return";
  if (f.place) return "place";
  if (f.chained) return "chain";
  return "fresh";
}
/** one person drawn by design */
export const ONE_KINDS: ReadonlySet<StillKind> = new Set<StillKind>(["single", "close", "react", "move", "solo"]);
/** the two and the thing */
export const THREE_KINDS: ReadonlySet<StillKind> = new Set<StillKind>(["reveal", "sighting"]);
/** a picture of the two, both faces meant to be seen — BOTH is required of anything offered in its place (the skeptic: spoken or
 *  wordless alike) */
export const OF_THE_TWO: ReadonlySet<StillKind> = new Set<StillKind>(["chain", "place", "fresh", "return", "approved", "opened"]);
/** a picture the engine already has may stand in for it (a straight cut) */
export const ALT_KINDS: ReadonlySet<StillKind> = new Set<StillKind>(["chain", "place", "fresh", "return", "opened"]);
/** REWIND is measured against the previous take */
export const REWIND_KINDS: ReadonlySet<StillKind> = new Set<StillKind>(["chain", "place", "fresh", "return"]);
/** no face read: nothing in it to smile or to meet the lens (the reveal's and the sighting's faces are the thing's) */
const NO_FACE_ASK: ReadonlySet<StillKind> = new Set<StillKind>(["reveal", "sighting", "insert"]);

/* ---- WHAT EACH SHOT MAY HOLD (the answer key) ---- */

export type ShotFacts = {
  i: number;
  kind: StillKind;
  /** how many people the picture may hold — COUNT's fault is a count ABOVE it */
  maxPeople: number;
  /** the question is asked (it has an expected answer) — and recorded */
  ask: Record<GateQ, boolean>;
  /** …and may act (GATE_STATUS, the mode, and the shot's own exceptions) */
  decide: Record<GateQ, boolean>;
  /** the figure may be in the picture (in its bed, or in view; or the place's picture showed it, in its first state) */
  figureMay: boolean;
  freeze: boolean;
  alternatives: boolean;
  needBoth: boolean;
  /** what may be redrawn: "any"; "state" — only for a STATE fault (the board's place picture); "none" — the maker's frame */
  repair: "any" | "state" | "none";
  /** why a question is not asked, or only recorded */
  notes: string[];
};
const NONE_ASKED: Record<GateQ, boolean> = { smile: false, lens: false, count: false, bed: false };
/** THE FACTS OF SHOT `i` STARTING ON A STILL OF `kind` (or, `end`, of its END frame — the moment after its own change). The
 *  skeptic's fixes are here: the head-count is the larger of the kind's own and the people the sheet places in the shot (a third
 *  speaker the pairs cannot split, a third person the words put in the room — never cut out of a correct picture); COUNT only
 *  records in a film that is not two to a place; SMILE is asked only of a PHOTOGRAPHED film (every calibration was photoreal);
 *  LENS only records over a shoulder (LENS_OVER). */
export function factsAt(sheet: ShotSheet, i: number, kind: StillKind, o: { mode?: GateMode; status?: Partial<Record<GateQ, GateStatus>>; lensOver?: GateStatus; end?: boolean } = {}): ShotFacts {
  const s = sheet.shots[i];
  const notes: string[] = [];
  if (!s || o.mode === "off") return { i, kind, maxPeople: 99, ask: { ...NONE_ASKED }, decide: { ...NONE_ASKED }, figureMay: false, freeze: false, alternatives: false, needBoth: false, repair: "none", notes: [s ? "the gate is off" : "no such shot"] };
  const p = sheet.places[s.place];
  const start = momentAt(sheet, i);
  const m: Moment | null = o.end ? s.after : start;
  const st = p?.states.find((x) => x.id === s.state);
  // (a figure not yet named here — "unknown", never compared — may show only where the place's picture showed it, as "none";
  //  an end frame whose shot changed nothing is still in the first state, though "unknown" against itself has no verdict)
  const firstState = s.stateNo === 1 && (!o.end || sameMoment(m, start) === true || (!!m && !!start && m.who === start.who && m.bed === start.bed));
  const figureMay = !!m && (m.who === "in_bed" || m.who === "here" || (firstState && p?.base?.figureSeen === true));
  const extras = p?.base?.extras ?? 0;
  const base = kind === "insert" ? 0 : ONE_KINDS.has(kind) ? 1 : THREE_KINDS.has(kind) ? 3 : 2;
  const kindMax = base + (figureMay && !THREE_KINDS.has(kind) && kind !== "insert" ? 1 : 0) + (kind === "insert" ? 0 : extras);
  const placed = ONE_KINDS.has(kind) || kind === "insert" ? 0 : s.named.length + s.others + (figureMay ? 1 : 0) + extras;
  const maxPeople = Math.max(kindMax, placed);
  const faceAsk = !NO_FACE_ASK.has(kind);
  const ask: Record<GateQ, boolean> = {
    smile: sheet.photographed && sheet.restraint && !s.smiles && faceAsk,
    lens: sheet.photographed && !s.lensSaid && faceAsk,
    count: sheet.photographed && !sheet.creature && kind !== "insert",
    bed: !!m && bedRuleOf(p) && m.bed === "empty" && m.who !== "here",
  };
  if (!sheet.photographed) notes.push("not photographed: SMILE, LENS and COUNT not asked");
  else {
    if (s.smiles) notes.push("the words let them smile: SMILE not asked");
    if (s.lensSaid) notes.push("the words look into the lens: LENS not asked");
    if (sheet.creature) notes.push("a creature in the cast: COUNT not asked");
  }
  if (!sheet.restraint) notes.push("not a horror film: SMILE not asked");
  if (!o.end && st?.figure === "gone" && !bedRuleOf(p)) notes.push("someone else may lie in a bed here: IN BED not asked");
  const status = { ...GATE_STATUS, ...(o.status || {}) };
  const live = o.mode !== "record";
  const decide: Record<GateQ, boolean> = {
    smile: live && ask.smile && status.smile === "gate",
    lens: live && ask.lens && status.lens === "gate" && !(kind === "over" && (o.lensOver ?? LENS_OVER) === "record"),
    count: live && ask.count && status.count === "gate" && sheet.twoHander,
    bed: live && ask.bed && status.bed === "gate",
  };
  if (ask.lens && kind === "over" && !decide.lens && live) notes.push("over the shoulder: LENS recorded only");
  if (ask.count && !sheet.twoHander) notes.push("not two to a place: COUNT recorded only");
  for (const q of GATE_QS) if (ask[q] && live && status[q] !== "gate") notes.push(`${q.toUpperCase()} recorded only (not calibrated)`);
  return {
    i, kind, maxPeople, ask, decide, figureMay,
    freeze: kind !== "insert",
    alternatives: ALT_KINDS.has(kind),
    needBoth: OF_THE_TWO.has(kind) && sheet.twoHander,
    repair: kind === "approved" ? "none" : kind === "place" ? "state" : "any",
    notes,
  };
}

/* ---- FAULTS ---- */

export type GateFault = "STATE" | "SAME-SEED" | "REWIND" | "BED" | "COUNT" | "LENS" | "SMILE" | "FREEZE" | "LETTERBOX";
/** How bad a fault is — the take with the lower worst fault is kept. (SAME-SEED and REWIND, the still's own free checks, rank with
 *  the state and the head-count they stand for.) */
export const FAULT_RANK: Readonly<Record<GateFault, number>> = { STATE: 5, "SAME-SEED": 5, BED: 5, COUNT: 4, REWIND: 4, LENS: 3, SMILE: 2, FREEZE: 1, LETTERBOX: 1 };
export const FAULT_OF: Readonly<Record<GateQ, GateFault>> = { smile: "SMILE", lens: "LENS", count: "COUNT", bed: "BED" };
const topRank = (f: ReadonlyArray<GateFault>): number => f.reduce((m, x) => Math.max(m, FAULT_RANK[x] ?? 0), 0);
export type TakeVerdict = { faults: ReadonlyArray<GateFault>; /** a gating question could not be read on it */ unread?: boolean };
/** WHICH TAKE IS KEPT: the lower worst fault, then fewer faults; a tie keeps the first. A second take that did not come, or whose
 *  reads could not be made, is never kept over the first. Never neither. */
export function gateKeep(a: TakeVerdict | null | undefined, b: TakeVerdict | null | undefined): "first" | "second" {
  if (!b || b.unread) return "first";
  if (!a) return "second";
  const fa = [...new Set(a.faults)], fb = [...new Set(b.faults)];
  const ra = topRank(fa), rb = topRank(fb);
  if (rb !== ra) return rb < ra ? "second" : "first";
  return fb.length < fa.length ? "second" : "first";
}

/* ---- THE FREE CHECKS (ffmpeg only; their thresholds) ---- */

/** SSIM, ONE method: the ssim filter's "All", both pictures scaled to 1280x720 and grey (S0 confirmed the margins with it). */
export const GATE_SSIM_PREP = "scale=1280:720,format=gray";
/** SAME-SEED: md5 equal, or SSIM at least this, to an earlier seed or master whose moment differs (seed12 ≡ seed01, md5
 *  be9c6640149b; S0: the next most alike pair in both films measured 0.911 — room to spare). */
export const SAME_SEED_SSIM = 0.98;
/** REWIND: SSIM(seed, the previous take's FIRST frame) above SSIM(seed, its LAST frame) by more than this (shot 2: 0.898 vs 0.494;
 *  S0: every other pair in both films within ±0.04 — confirmed). */
export const REWIND_MARGIN = 0.15;
/** FREEZE: frozen time on a non-insert take, in total, at least this (twelfth shot 5: 3.83 s; S0: the other 21 non-insert takes,
 *  the eleventh's 5 and 11 among them, 0.00 s — confirmed). */
export const FREEZE_DETECT = "freezedetect=n=-50dB:d=1.5";
export const FREEZE_TOTAL = 2.5;
/** …a silent take's frozen runs are cut to this, keeping at least FREEZE_KEEP_LIVE s of live picture (a spoken take: flagged). */
export const FREEZE_CUT_TO = 0.5;
export const FREEZE_KEEP_LIVE = 2.5;
/** LETTERBOX: black bars at least this share of the height on the middle frame (the eleventh film's bar). (S0: this 2 % bar caught
 *  NONE of the eleventh film's six barred takes — their bars are 0.7–1.5 % top and bottom; the gate fires on S0's own rule,
 *  shot-gate.server.ts → barsOf, which keeps this bar for the thick ones.) */
export const CROP_DETECT = "cropdetect=limit=24:round=2";
export const LETTERBOX_MIN = 0.02;
/** NO-OP END (record only): SSIM(end image, seed). S0 (2026-12-05): RECORD ONLY — the server's real end images were not fetched,
 *  and the stand-in (a seed against its take's own last frame) spans 0.48–0.93, no line to draw; the twelfth's shot 5 measures
 *  0.929, which cannot tell a no-op end frame from a frozen take. No threshold. */
export const NOOP_END_SSIM: number | null = null;

/** A MOMENT STAMP — what a picture the gate has seen shows of its place (shot-sheet.ts → Moment), and where it came from: the
 *  board's place picture on its first use ("board"), a picture of the place as the story left it ("return"), a still accepted
 *  at G1 ("start"), and the frames a finished take hands on, stamped at G4 on the very URLs handed on with stateAfter ("end"). */
export type Stamp = Moment & { phase: "board" | "return" | "start" | "end"; shot?: number };
/** STATE: the picture's stamp shows another moment than the shot wants — by content, never by id. Unstamped, or another place:
 *  no verdict (the md5, SSIM and read checks stand in). */
/*  (THE OVERFIT AUDIT, 2026-12-06 — §4.6, the owner: "millions of films made with all realms of generations and requests": the
 *   only "who" the sheet knew was the bed-nine patient's — gone, in bed — and somebody who COMES BACK IN ("here") was flagged, a
 *   picture without them being exactly where a shot of them walking in starts. A shot that wants the figure "here" is no fault
 *   of STATE or SAME-SEED.) */
export const stateFault = (stamp: Moment | null | undefined, want: Moment | null | undefined): boolean => want?.who !== "here" && sameMoment(stamp, want) === false;
/** SAME-SEED: the very picture (md5) or near enough (SSIM) of an earlier seed or master whose moment is not this shot's. */
export function sameSeedFault(o: { md5Same?: boolean | null; ssim?: number | null; earlier?: Moment | null; want?: Moment | null }): boolean {
  const same = !!o.md5Same || (typeof o.ssim === "number" && o.ssim >= SAME_SEED_SSIM);
  return same && o.want?.who !== "here" && sameMoment(o.earlier, o.want) === false;
}
/** WAS THE PREVIOUS SHOT A TAKE OF THE TWO, HERE? (never a single, an over-the-shoulder, an insert or one of them alone — their
 *  last frames are of one person, or of nobody) */
export const prevOfTheTwo = (o: { prevKind?: StillKind | null; samePlace?: boolean }): boolean => !!o.samePlace && !!o.prevKind && !ONE_KINDS.has(o.prevKind) && o.prevKind !== "over" && o.prevKind !== "insert";
/** REWIND: a start still that is the previous take's START rather than its end. */
export function rewindFault(o: { kind: StillKind; prevTwoHere: boolean; toFirst?: number | null; toLast?: number | null }): boolean {
  if (!REWIND_KINDS.has(o.kind) || !o.prevTwoHere) return false;
  if (typeof o.toFirst !== "number" || typeof o.toLast !== "number") return false;
  return o.toFirst > o.toLast + REWIND_MARGIN;
}
export const freezeFault = (frozenSecs: number | null | undefined, kind: StillKind): boolean => kind !== "insert" && typeof frozenSecs === "number" && frozenSecs >= FREEZE_TOTAL;
export const letterboxFault = (barShare: number | null | undefined): boolean => typeof barShare === "number" && barShare >= LETTERBOX_MIN;

/* ---- DECIDING FROM FRAMES ---- */

/** How many CONFIRMED frames decide a fault in a take: a grin or a figure back in bed in one frame is the fault; a look into the
 *  lens or one more person must hold for two. */
export const GATE_DECIDE: Readonly<Record<GateQ, number>> = { smile: 1, bed: 1, lens: 2, count: 2 };
/** Is this answer a fault for this shot? true / false; null — no answer (never a pass). */
export function answerFault(q: GateQ, answer: boolean | number | null | undefined, facts: Pick<ShotFacts, "maxPeople">): boolean | null {
  if (q === "count") return typeof answer === "number" && Number.isFinite(answer) ? answer > facts.maxPeople : null;
  return answer === true ? true : answer === false ? false : null;
}
/** A FAULT FRAME IS CONFIRMED BY AN INDEPENDENT READ (the skeptic: re-asking the same frame of the same model removes sampling
 *  noise, not a systematic misread — a mid-word "ee" mouth): the same frame read by Sonnet 4.6, and/or the neighbouring 0.2 s
 *  frame. `first`: the Haiku read's fault; `confirm`: the independent read's. Confirmed only when both say fault; a clear first
 *  read is no fault; an unread confirmation is no verdict ("?" — never spends). */
export function frameConfirmed(first: boolean | null | undefined, confirm: boolean | null | undefined): boolean | null {
  if (first !== true) return first === false ? false : null;
  return confirm === true ? true : confirm === false ? false : null;
}
/** A TAKE'S VERDICT ON ONE QUESTION, from its frames' confirmed faults (in time order). */
export function takeFault(q: GateQ, frames: ReadonlyArray<{ t: number; fault: boolean | null | undefined }>): { fault: boolean; at: number[]; read: number; unread: number } {
  const at = frames.filter((f) => f.fault === true).map((f) => f.t);
  return { fault: at.length >= GATE_DECIDE[q], at, read: frames.filter((f) => f.fault === true || f.fault === false).length, unread: frames.filter((f) => f.fault !== true && f.fault !== false).length };
}
/** WHICH FRAMES OF A TAKE ARE READ (indices into its 0.2 s grid; frame k is at k × 0.2 s): SMILE every frame on a spoken single,
 *  over-the-shoulder or one-alone shot of a horror film (it reaches shot 3's 0.2 s grin flash), every other frame otherwise;
 *  LENS and COUNT every third (0.6 s); IN BED every sixth (1.2 s) and the last. Reading stops once a fault is decided. */
export function takeGrid(o: { frames: number; kind: StillKind; spoken: boolean; restraint: boolean }): Record<GateQ, number[]> {
  const n = Math.max(0, Math.floor(o.frames));
  const every = (k: number): number[] => Array.from({ length: n }, (_, j) => j).filter((j) => j % k === 0);
  const close = o.spoken && o.restraint && (o.kind === "single" || o.kind === "over" || o.kind === "solo");
  const bed = every(6);
  if (n > 0 && !bed.includes(n - 1)) bed.push(n - 1);
  return { smile: every(close ? 1 : 2), lens: every(3), count: every(3), bed };
}
export const frameTime = (k: number): number => Math.round(k * GATE_FRAME_STEP * 100) / 100;
/** (the record-only questions are read on a take's first, middle and last frames) */
export const recFrames = (frames: number): number[] => { const n = Math.max(0, Math.floor(frames)); return n ? [...new Set([0, Math.floor((n - 1) / 2), n - 1])] : []; };

/* ---- THE BUDGET ---- */

/** A FILM'S BUDGET: ceil(n/2) repairs and max(2, ceil(n/3)) retakes; one retake held for the last third (from shot ⌊2n/3⌋ — the
 *  reveal is there); one repair a still and one retake a shot; and a TIME GUARD of n × 150 s of the gate's own time (reads
 *  included), past which no take is retaken nor read — only stills. For 13 shots: 7 repairs, 5 retakes, the last third from
 *  shot 9 (i 8), 32.5 minutes. These replace TAKE_LOOK_FILM_MAX as the retake cap whenever the gate is on. */
export type GateBudget = { repairs: number; retakes: number; reserveLast: number; lastThirdFrom: number; perStillRepairs: number; perShotRetakes: number; gateSecs: number };
export function gateBudget(n: number): GateBudget {
  const k = Math.max(0, Math.floor(Number(n) || 0));
  return { repairs: Math.ceil(k / 2), retakes: Math.max(2, Math.ceil(k / 3)), reserveLast: 1, lastThirdFrom: Math.floor((2 * k) / 3), perStillRepairs: 1, perShotRetakes: 1, gateSecs: k * 150 };
}
export type GateSpent = { repairs: number; retakes: number };
/** WHAT THE GATE HAS SPENT IN THIS FILM, counted off the shots' own records (look.gateSpent: "r1", "t1", "r1 t1") plus the gate's
 *  checkpoint for the shot in progress — the pattern of takeLookRetakes, so a film picked up after a restart counts the same and
 *  never gets a fresh budget. The shot in progress counts once: the larger of its record and its checkpoint. */
export function gateSpent(looks: ReadonlyArray<Record<string, string> | null | undefined>, ck?: Pick<GateCk, "i" | "repairs" | "retakes"> | null): GateSpent {
  const of = (said: unknown): GateSpent => {
    const out = { repairs: 0, retakes: 0 };
    for (const m of one(said).matchAll(/\b([rt])(\d{1,2})\b/g)) { if (m[1] === "r") out.repairs += Number(m[2]); else out.retakes += Number(m[2]); }
    return out;
  };
  const total = { repairs: 0, retakes: 0 };
  looks.forEach((l, k) => {
    if (ck && k === ck.i) return;
    const s = of(l?.gateSpent);
    total.repairs += s.repairs; total.retakes += s.retakes;
  });
  if (ck && Number.isInteger(ck.i) && ck.i >= 0) {
    const s = of(looks[ck.i]?.gateSpent);
    total.repairs += Math.max(s.repairs, Math.max(0, Math.floor(ck.repairs || 0)));
    total.retakes += Math.max(s.retakes, Math.max(0, Math.floor(ck.retakes || 0)));
  }
  return total;
}
/** …what a shot spent, for its record: "r1", "t1", "r1 t1"; "" for nothing. */
export const gateSpentSaid = (s: GateSpent): string => [s.repairs ? `r${s.repairs}` : "", s.retakes ? `t${s.retakes}` : ""].filter(Boolean).join(" ");
/** MAY THIS SHOT'S TAKE BE TAKEN AGAIN? "" — yes; else why not. */
export function retakeWhyNot(o: { budget: GateBudget; spent: GateSpent; i: number; secs: number; shotRetakes?: number }): string {
  if (o.secs >= o.budget.gateSecs) return "the gate's time is used up";
  if ((o.shotRetakes || 0) >= o.budget.perShotRetakes) return "this shot was already taken again";
  const left = o.budget.retakes - o.spent.retakes;
  if (left <= 0) return `${o.budget.retakes} takes were already made again in this film`;
  if (o.i < o.budget.lastThirdFrom && left <= o.budget.reserveLast) return "the last retake is held for the last third";
  return "";
}
/** MAY THIS STILL BE REPAIRED? "" — yes; else why not. (The time guard never stops a repair.) */
export function repairWhyNot(o: { budget: GateBudget; spent: GateSpent; stillRepairs?: number }): string {
  if ((o.stillRepairs || 0) >= o.budget.perStillRepairs) return "this still was already repaired once";
  if (o.spent.repairs >= o.budget.repairs) return `${o.budget.repairs} repairs were already drawn in this film`;
  return "";
}
/** WHAT IS READ NOW: "all"; "still" — only the start stills (the time guard is past, or GATE_TRIPPED_SHOTS shots in a row tripped
 *  their breaker). */
export function gateReads(o: { budget: GateBudget; secs: number; trippedInARow: number }): "all" | "still" {
  return o.secs >= o.budget.gateSecs || o.trippedInARow >= GATE_TRIPPED_SHOTS ? "still" : "all";
}

/* ---- THE FIX POLICY ---- */

export type AltName = "lastClipFrame" | "placeLeft" | "returnPicAt" | "shownAt" | "master";
/** THE PICTURES THE ENGINE ALREADY HAS, in the order they are tried in place of a failing start still (free, a straight cut) —
 *  only for a chain, the place's picture, a fresh draw, a return or the opening. The skeptic: the previous take's REAL last frame
 *  only for a REWIND, and only when that take was of the two, here (after a single its last frame is one person). Each is used
 *  only if it is another picture and passes the WHOLE start-still set — STATE, SAME-SEED, REWIND against the same previous take,
 *  every gating question, and BOTH for a shot of the two (candidateOk): the twelfth film's shot 2 would otherwise have been cut
 *  to the place's own picture, shot 1's first frame again (SSIM 0.969 — a worse rewind). */
export function stillLadder(o: { kind: StillKind; faults: ReadonlyArray<GateFault>; prevTwoHere: boolean }): AltName[] {
  if (!ALT_KINDS.has(o.kind)) return [];
  return [...(o.faults.includes("REWIND") && o.prevTwoHere ? (["lastClipFrame"] as AltName[]) : []), "placeLeft", "returnPicAt", "shownAt", "master"];
}
/** IS A PICTURE OFFERED IN PLACE OF THE STILL (or a repair of it) GOOD? No fault of any check, no gating question unread, and —
 *  for a shot of the two — BOTH read YES. Never a read that could not be made. */
export const candidateOk = (o: { faults: ReadonlyArray<GateFault>; unread?: boolean; both?: boolean | null; needBoth: boolean }): boolean =>
  !o.faults.length && !o.unread && (!o.needBoth || o.both === true);
/** WHAT THE PREVIOUS HOLD'S OWN HAND-ON DECIDED (round 15 S5 — acted-picture.ts → holdSaid, the record's `hold`): whether both were
 *  still in its picture (holdPresentRead) and whether its own "same instant, both faces in" draw was already tried. */
export function holdLookOf(hold: string | null | undefined): { present: boolean | null; tried: boolean } {
  const h = one(hold);
  if (/one of the two is out of the picture/i.test(h)) return { present: false, tried: false };
  if (/could not be read: nothing is drawn/i.test(h) || /not drawn again \(no portraits/i.test(h)) return { present: null, tried: false };
  if (/the same instant(?:,)? (?:drawn again|could not be drawn again)/i.test(h)) return { present: true, tried: true };
  return { present: null, tried: false };
}
/** R-REWIND (holdFacesAsk on the previous take's last frame) only when that hold read BOTH still IN the picture and its own draw
 *  was not already tried — it is the draw S5 refuses when someone left ("nobody is painted back in"). Otherwise: FLAG. */
export const rewindRepairOk = (o: { present?: boolean | null; tried?: boolean }): boolean => o.present === true && !o.tried;
/** WHICH ONE EDIT IS DRAWN for a still's faults: the worst fault's, when its repair is on and the still may be redrawn; null —
 *  none (alternatives only, else FLAG). R-BED only takes the figure OUT (the moment wanted has its bed empty and it gone — an
 *  edit never paints a person back in); R-REWIND only as rewindRepairOk allows; R-COUNT only where COUNT may act (never in a
 *  film that is not two to a place: it would cut out a cast member with a line). FREEZE and LETTERBOX are a take's. */
export function repairOf(faults: ReadonlyArray<GateFault>, facts: Pick<ShotFacts, "repair" | "decide">, o: { want?: Moment | null; rewindOk?: boolean; table?: Readonly<Record<RepairKind, boolean>> } = {}): RepairKind | null {
  if (facts.repair === "none" || !faults.length) return null;
  const table = o.table || GATE_REPAIR;
  const worst = [...new Set(faults)].sort((a, b) => (FAULT_RANK[b] ?? 0) - (FAULT_RANK[a] ?? 0))[0];
  const kind: RepairKind | null = worst === "STATE" || worst === "SAME-SEED" || worst === "BED" ? (o.want?.who === "none" && o.want.bed === "empty" ? "bed" : null)
    : worst === "REWIND" ? (o.rewindOk ? "rewind" : null)
    : worst === "COUNT" ? (facts.decide.count ? "count" : null)
    : worst === "LENS" ? "lens" : worst === "SMILE" ? "smile" : null;
  if (!kind || !table[kind]) return null;
  if (facts.repair === "state" && kind !== "bed") return null;
  return kind;
}
/** AN END FRAME (G2) with a gating fault: dropped (free — the take ends where the engine takes it); a CHANGE picture (a door
 *  shut — not a deed) is drawn once more first (a repair) and dropped only if that fails too, the lost state logged (the skeptic:
 *  dropped, shownAt forgets it and later re-anchors grow from the master with the door open again). Record mode: kept. */
export function endNext(o: { faults: ReadonlyArray<GateFault>; change?: boolean; deed?: boolean; redrawn?: boolean; repairOk?: boolean; mode?: GateMode }): "keep" | "redraw" | "drop" {
  if (!o.faults.length || o.mode === "record" || o.mode === "off") return "keep";
  if (o.change && !o.deed && !o.redrawn && o.repairOk !== false) return "redraw";
  return "drop";
}
/** A TAKE (G3) with faults: "retake" — ONE more, the same seed, prompt and end frame (grins, lens looks, walkers and a patient back
 *  in bed come up at random in the engine's output); "flag" — kept as it is and flagged: only FREEZE or LETTERBOX (fixed in place,
 *  never retaken), a fault its still already had and could not fix, record mode, or no retake left (`whyNot`); "keep" — clean. */
export function takeNext(o: { faults: ReadonlyArray<GateFault>; stillFaults?: ReadonlyArray<GateFault>; mode?: GateMode; whyNot?: string }): { next: "keep" | "retake" | "flag"; why: string } {
  if (!o.faults.length) return { next: "keep", why: "clean" };
  const own = o.faults.filter((f) => f !== "FREEZE" && f !== "LETTERBOX" && !(o.stillFaults || []).includes(f));
  if (!own.length) return { next: "flag", why: o.faults.every((f) => f === "FREEZE" || f === "LETTERBOX") ? "fixed in place, never retaken" : "its still already had it" };
  if (o.mode === "record") return { next: "flag", why: "record only" };
  if (o.whyNot) return { next: "flag", why: o.whyNot };
  return { next: "retake", why: own.join(" ") };
}

/* ---- THE REPAIR ASKS (one "change only this" edit; image_input: the still, then each named person's face) ---- */

export type RepairPerson = { name: string; look?: string | null; side?: string | null; wear?: string | null };
const listOf = (xs: ReadonlyArray<string>): string => (xs.length <= 1 ? xs[0] || "" : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`);
/** THE EXACT ASK for a repair. `people`: everyone the sheet places in the shot (for R-COUNT every one of them is KEPT — the
 *  skeptic: never cut out a cast member with a line); `figure` + `keepFigure`: the figure, kept lying in its bed; `single`: one
 *  person (R-LENS); `moment`/`kept`/`horror`: R-BED's (returnStatePicture's place shape, RETURN-DRAWS 4/4); `kept`: R-REWIND's
 *  (holdFacesAsk). "" — not enough to ask it. */
export function repairAsk(kind: RepairKind, o: { people: ReadonlyArray<RepairPerson>; figure?: { who: string; look?: string | null } | null; keepFigure?: boolean; single?: boolean; moment?: string | null; kept?: string | null; horror?: boolean }): string {
  const people = (o.people || []).map((p) => ({ name: unq(p.name), look: unq(p.look), side: one(p.side).toLowerCase(), wear: unq(p.wear) })).filter((p) => p.name);
  const sides = people.filter((p) => p.side === "left" || p.side === "right").map((p) => ({ name: p.name, side: p.side }));
  if (kind === "bed") {
    const gone = figureByLook(o.figure?.look);
    return gone ? returnStatePicture({ from: "place", bed: true, sides, gone, moment: o.moment || undefined, kept: o.kept || undefined, horror: o.horror }) : "";
  }
  if (kind === "rewind") {
    if (people.length < 2) return "";
    // (THE OVERFIT AUDIT, 2026-12-06 — §3.10, the owner: "There can be grins in horror movies homie": "Nobody smiles." is a horror
    //  film's only — acted-picture.ts → holdFacesAsk `horror`)
    return holdFacesAsk({ a: people[0].name, b: people[1].name, sides, wears: { a: people[0].wear || null, b: people[1].wear || null }, kept: o.kept || null, horror: o.horror });
  }
  if (!people.length) return "";
  const names = people.map((p) => p.name);
  if (kind === "count") {
    const fig = o.keepFigure && o.figure ? (figureByLook(o.figure.look) || unq(o.figure.who).toLowerCase()) : "";
    // (THE OVERFIT AUDIT, 2026-12-06 — §4.6, the owner: "a patient back in bed is extremely specific yo": the kept figure was
    //  always "lying in the bed" — said of one standing in a corner or at a window too. "Exactly as they are … pose" below keeps it.)
    const keep = [...people.map((p) => (p.look ? `${p.name} (${p.look})` : p.name)), ...(fig ? [fig] : [])];
    const keepNames = [...names, ...(fig ? [fig] : [])];
    return `Edit this picture. Change ONLY this: the only people in it are ${listOf(keep)}. Remove every other person — however small, far off, half hidden, in a doorway or seen only in part — and fill where they were with what is behind them: the same wall, floor, doorway or window. Keep ${listOf(keepNames)} exactly as they are: the same faces, hair, clothes, pose and place in the frame. Keep the camera, the framing and the light. Add nothing.`;
  }
  if (kind === "lens") {
    const gazes = o.single || people.length === 1
      ? `${names[0]}'s eyes are on something off to one side, out of the picture, the face turned a little away from us.`
      : `${names[0]} looks at ${names[1]}; ${names[1]} looks at ${names[0]}.`;
    return `Edit this picture. Change ONLY this: nobody in it looks at the camera. ${gazes} Keep each of them exactly the same person: the same face, hair, clothes and pose. Keep everything else exactly: the framing, the room and the light. Add nothing.`;
  }
  return `Edit this picture. Change ONLY this: nobody smiles. ${listOf(names)}: the mouth level and closed, or just parted, the face still and tense — a frightened, serious moment. Keep each of them exactly the same person: the same face, hair, clothes and pose. Keep everything else exactly: the framing, the room and the light. Add nothing.`;
}

/* ---- THE RECORD ---- */

/** Each gate step's own key on the shot's look (lookNote REPLACES a key said again — acted-picture.ts → shotLookWith — so a step
 *  never shares one: gateSpent would lose a repair an earlier step made). An entry point that throws writes "error" under its own
 *  key and hands the shot back as it was. */
export const GATE_LOOK = { still: "gateStill", end: "gateEnd", take: "gateTake", audit: "gateAudit", rec: "gateRec", spent: "gateSpent" } as const;
export type GateStep = keyof typeof GATE_LOOK;
/** (a shot's record holds at most this much of a string — acted-picture.ts → shotLookOf) */
export const GATE_SAID_MAX = 200;
export type FaultHit = { fault: GateFault; at?: ReadonlyArray<number> | null; got?: number | string | null; max?: number | null; note?: string | null };
const secs = (t: number): string => (Number.isInteger(Math.round(t * 100) / 10) ? t.toFixed(1) : t.toFixed(2));
/** ONE FAULT, said short: "COUNT 3>2 @0.0-1.8", "SMILE @0.95", "STATE (room nine#1 stamp, shot is #2)". */
export function faultSaid(h: FaultHit): string {
  const at = (h.at || []).filter((t) => typeof t === "number" && Number.isFinite(t));
  const when = at.length ? ` @${secs(Math.min(...at))}${at.length > 1 && Math.max(...at) !== Math.min(...at) ? `-${secs(Math.max(...at))}` : ""}` : "";
  const got = h.fault === "COUNT" && h.got != null && h.max != null ? ` ${h.got}>${h.max}` : h.got != null && h.fault !== "COUNT" ? ` ${h.got}` : "";
  return `${h.fault}${got}${when}${h.note ? ` (${one(h.note)})` : ""}`;
}
/** WHAT A GATE STEP DECIDED — the shot's record (≤ 200 characters): "COUNT 3>2 @0.0-1.8 - retake 1/5: clean, kept 2nd", "FLAG
 *  SMILE @0.95 - in both takes", "clean". */
export function gateSaid(o: { faults: ReadonlyArray<FaultHit>; did?: string | null; flag?: boolean }): string {
  const head = `${o.flag ? "FLAG " : ""}${o.faults.length ? o.faults.map(faultSaid).join(", ") : "clean"}`;
  return `${head}${one(o.did) ? ` - ${one(o.did)}` : ""}`.slice(0, GATE_SAID_MAX);
}
/** …and its one log line: "[testmovie] shot N: GATE still — …". */
export const gateLog = (i: number, step: GateStep | string, said: string): string => `[testmovie] shot ${i + 1}: GATE ${step} — ${one(said)}`;
/** THE RECORD-ONLY ANSWERS, compact (look.gateRec): "W:Y C:1 T:2:30 D:open N:N H:N F:?" — each only when it was asked; "?": no
 *  answer; "-": NONE (nothing to see). */
export function gateRecSaid(r: { wear?: boolean | "none" | null; clocks?: number | null; time?: string | null; door?: "open" | "shut" | "none" | null; newThing?: boolean | null; hand?: boolean | null; face?: boolean | null }): string {
  const yn = (v: boolean | "none" | null | undefined): string => (v === true ? "Y" : v === false ? "N" : v === "none" ? "-" : "?");
  const parts: string[] = [];
  if (r.wear !== undefined) parts.push(`W:${yn(r.wear)}`);
  if (r.clocks !== undefined) parts.push(`C:${typeof r.clocks === "number" ? r.clocks : "?"}`);
  if (r.time !== undefined) parts.push(`T:${r.time === "none" ? "-" : r.time || "?"}`);
  if (r.door !== undefined) parts.push(`D:${r.door === "none" ? "-" : r.door || "?"}`);
  if (r.newThing !== undefined) parts.push(`N:${yn(r.newThing)}`);
  if (r.hand !== undefined) parts.push(`H:${yn(r.hand)}`);
  if (r.face !== undefined) parts.push(`F:${yn(r.face)}`);
  return parts.join(" ").slice(0, GATE_SAID_MAX);
}

/* ---- THE CHECKPOINT (ckGate — a job-payload key, written after every paid gate step) ---- */

export type GateCk = {
  v: 1;
  /** the shot in progress */
  i: number;
  /** the still the shot arrived at before the gate (a kept repair is reused only when the shot arrives at it again) */
  seed0: string;
  kind: StillKind | "";
  still: { url: string; why: string } | null;
  /** each take made for it — a kept retake still on disk for the same (i, seed, prompt) is read, never bought again */
  takes: Array<{ path: string; prompt: string; seed: string; faults: GateFault[] }>;
  repairs: number;
  retakes: number;
  /** moment stamps by picture URL */
  moments: Record<string, Stamp>;
};
const FAULTS = new Set<string>(Object.keys(FAULT_RANK));
const KINDS = new Set<string>(["approved", "opened", "reveal", "sighting", "insert", "react", "close", "move", "single", "over", "solo", "return", "chain", "place", "fresh"]);
/** The checkpoint read back (a JSON string or an object): only what is well formed survives; null — none, or not this shape. */
export function gateCkOf(raw: unknown): GateCk | null {
  let o: unknown = raw;
  if (typeof raw === "string") { try { o = JSON.parse(raw); } catch { return null; } }
  if (!o || typeof o !== "object" || Array.isArray(o)) return null;
  const r = o as Record<string, unknown>;
  if (r.v !== 1 || !Number.isInteger(r.i) || (r.i as number) < 0) return null;
  const count = (v: unknown): number => (typeof v === "number" && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
  const still = r.still && typeof r.still === "object" && typeof (r.still as Record<string, unknown>).url === "string" ? { url: String((r.still as Record<string, unknown>).url), why: one((r.still as Record<string, unknown>).why) } : null;
  const takes = Array.isArray(r.takes) ? r.takes.filter((t): t is Record<string, unknown> => !!t && typeof t === "object" && typeof (t as Record<string, unknown>).path === "string").map((t) => ({
    path: String(t.path), prompt: typeof t.prompt === "string" ? t.prompt : "", seed: typeof t.seed === "string" ? t.seed : "",
    faults: Array.isArray(t.faults) ? (t.faults as unknown[]).filter((f): f is GateFault => typeof f === "string" && FAULTS.has(f)) : [],
  })) : [];
  const moments: Record<string, Stamp> = {};
  if (r.moments && typeof r.moments === "object" && !Array.isArray(r.moments)) {
    for (const [url, s] of Object.entries(r.moments as Record<string, unknown>)) {
      const m = s as Record<string, unknown> | null;
      if (!url || !m || typeof m.place !== "string") continue;
      const who = m.who === "in_bed" || m.who === "here" || m.who === "none" || m.who === "unknown" ? m.who : null;
      const phase = m.phase === "board" || m.phase === "return" || m.phase === "start" || m.phase === "end" ? m.phase : null;
      if (!who || !phase) continue;
      moments[url] = { place: m.place, who, bed: m.bed === "occupied" || m.bed === "empty" ? m.bed : null, phase, ...(Number.isInteger(m.shot) ? { shot: m.shot as number } : {}) };
    }
  }
  return { v: 1, i: r.i as number, seed0: typeof r.seed0 === "string" ? r.seed0 : "", kind: typeof r.kind === "string" && KINDS.has(r.kind) ? (r.kind as StillKind) : "", still, takes, repairs: count(r.repairs), retakes: count(r.retakes), moments };
}
