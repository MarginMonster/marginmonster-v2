/* THE CUT EDITOR's rules (web.cut.$id.tsx — the owner, 2026-12-26: "an actual video editor system… splits… so simple
 * that it's fun"). A video is a row of PIECES of itself: each piece is a stretch of the source [a, b), played at a
 * speed, heard or muted, and either cut straight to the next piece or BLENDED into it. Nothing here touches a file:
 * the page uses these to draw and to check, the worker (video-edit.server.ts → "cut") to plan its ffmpeg steps. */

export type CutPiece = { a: number; b: number; /** a clip ADDED from the maker's Archive (the owner 12-26: "add clips in between splits and before and after film"): alt is its file, a..b are on ITS clock, len is its whole length */ add?: boolean; name?: string; len?: number; speed?: number; mute?: boolean; /** WORDS ON SCREEN while this piece plays (the owner 12-30: the Creator's Captions, inside the editor) */ cap?: string; /** melts into the NEXT piece */ blend?: boolean; /** this stretch REMADE from the maker's words (a clip of ours, as long as the stretch): shown in its place */ alt?: string };
/** a remade clip is one of our own finished files, never an address from outside */
export const altOk = (u: unknown): u is string => typeof u === "string" && /^\/renders\/[A-Za-z0-9_-]+\.mp4$/.test(u);
export const altPath = (u: unknown): string => { const m = typeof u === "string" ? u.match(/\/renders\/[A-Za-z0-9_-]+\.mp4(?=$|[?#])/) : null; return m ? m[0] : ""; };

export const CUT_MAX_PIECES = 60;
/** the shortest piece worth keeping: under this a split is a slip of the thumb */
export const CUT_MIN_S = 0.3;
/** how long two pieces overlap when they are blended */
export const BLEND_S = 0.3;
export const CUT_SPEEDS = [0.5, 1, 1.5, 2] as const;
/** the longest video the editor opens (its picture strip is one image) */
export const CUT_MAX_SOURCE_S = 300;
/** the longest caption one piece carries */
export const CAP_MAX = 300;
export const capOf = (v: unknown): string => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, CAP_MAX) : "");
/** how a cut's captions are drawn (narrated-core.ts → CaptionStyle, without "off": a cut with no captions has no words to draw) */
export const CUT_CAP_STYLES = ["subtitles", "bold", "highlight"] as const;
export type CutCapStyle = (typeof CUT_CAP_STYLES)[number];
export const cutCapStyleOf = (v: unknown): CutCapStyle => ((CUT_CAP_STYLES as readonly string[]).includes(String(v)) ? (v as CutCapStyle) : "subtitles");
/** A saved cut is its pieces, or its pieces WITH how the captions are drawn and the language they are in: { pieces, caps, lang }. */
export function edlParts(raw: unknown): { list: unknown; caps: CutCapStyle; lang: string } {
  let v: unknown = raw;
  if (typeof raw === "string") { try { v = JSON.parse(raw); } catch { v = null; } }
  if (v && !Array.isArray(v) && typeof v === "object") { const o = v as Record<string, unknown>; return { list: o.pieces, caps: cutCapStyleOf(o.caps), lang: /^[a-z]{2}$/.test(String(o.lang || "")) ? String(o.lang) : "en" }; }
  return { list: v, caps: "subtitles", lang: "en" };
}

const r3 = (n: number) => Math.round(n * 1000) / 1000;
export const speedOf = (p: CutPiece): number => ((CUT_SPEEDS as readonly number[]).includes(Number(p.speed)) ? Number(p.speed) : 1);
/** a piece's length on screen (its stretch of the source, at its speed) */
export const pieceSeconds = (p: CutPiece): number => (p.b - p.a) / speedOf(p);
/** can this piece melt into the next? Both sides need room for the overlap and something left over. */
export function canBlend(p: CutPiece, next: CutPiece | undefined): boolean {
  return !!next && pieceSeconds(p) >= BLEND_S * 2 + 0.2 && pieceSeconds(next) >= BLEND_S * 2 + 0.2;
}
/** the finished cut's length: every piece, less the overlap of each blend */
export function cutSeconds(pieces: CutPiece[]): number {
  return r3(pieces.reduce((n, p, i) => n + pieceSeconds(p) - (p.blend && canBlend(p, pieces[i + 1]) ? BLEND_S : 0), 0));
}

/** What the page sent, made safe: numbers, inside the source, long enough, a known speed. An error is words for the maker. */
export function cleanEdl(raw: unknown, dur: number): CutPiece[] | { error: string } {
  if (typeof raw === "string") { try { JSON.parse(raw); } catch { return { error: "That cut could not be read. Try again." }; } }
  const list: unknown = edlParts(raw).list;
  if (!Array.isArray(list) || !list.length) return { error: "Keep at least one piece." };
  if (list.length > CUT_MAX_PIECES) return { error: `That is more than ${CUT_MAX_PIECES} pieces. Delete a few.` };
  if (!(dur > 0)) return { error: "That video could not be measured." };
  const out: CutPiece[] = [];
  for (const x of list as Array<Record<string, unknown>>) {
    const add = x?.add === true && altOk(altPath(x?.alt));
    const a = Math.max(0, Number(x?.a)), b = Math.min(add ? CUT_MAX_SOURCE_S : dur, Number(x?.b));
    if (!Number.isFinite(a) || !Number.isFinite(b)) return { error: "That cut could not be read. Try again." };
    if (b - a < CUT_MIN_S - 0.001) continue; // a sliver: dropped, never an error
    const p: CutPiece = { a: r3(a), b: r3(b) };
    const s = Number(x?.speed);
    if ((CUT_SPEEDS as readonly number[]).includes(s) && s !== 1) p.speed = s;
    if (x?.mute === true) p.mute = true;
    if (capOf(x?.cap)) p.cap = capOf(x?.cap);
    if (x?.blend === true) p.blend = true;
    if (altOk(altPath(x?.alt))) p.alt = altPath(x?.alt);
    if (add) { p.add = true; if (typeof x.name === "string") p.name = x.name.slice(0, 60); if (Number(x.len) > 0) p.len = r3(Number(x.len)); }
    out.push(p);
  }
  if (!out.length) return { error: "Keep at least one piece." };
  out.forEach((p, i) => { if (p.blend && !canBlend(p, out[i + 1])) delete p.blend; });
  return out;
}

/** Has anything been changed? One whole, plain piece is the video as it was: saving it would be a copy for nothing. */
export function isUntouched(pieces: CutPiece[], dur: number): boolean {
  let at = 0;
  for (const p of pieces) { if (Math.abs(p.a - at) > 0.05 || speedOf(p) !== 1 || p.mute || p.blend || p.alt || p.cap) return false; at = p.b; }
  return Math.abs(at - dur) <= 0.05;
}

/** The video's first pieces: its own cuts (scene changes), slivers folded into their neighbour. */
export function piecesFromCuts(cuts: number[], dur: number, min = 0.6): CutPiece[] {
  const marks = [0];
  for (const c of [...cuts].sort((x, y) => x - y)) if (c - marks[marks.length - 1] >= min && dur - c >= min) marks.push(r3(c));
  marks.push(r3(dur));
  const out: CutPiece[] = [];
  for (let i = 0; i < marks.length - 1 && out.length < CUT_MAX_PIECES; i++) out.push({ a: marks[i], b: marks[i + 1] });
  if (out.length) out[out.length - 1].b = r3(dur);
  return out;
}

/* ── SOUND: `levels` is the video's loudness, one number 0..1 for every LEVEL_STEP seconds ── */
export const LEVEL_STEP = 0.1;
/** under this a moment counts as quiet (nobody talking) */
export const QUIET = 0.16;
export const levelAt = (levels: number[], t: number): number => levels[Math.max(0, Math.min(levels.length - 1, Math.round(t / LEVEL_STEP)))] || 0;
/** The CLEAN PLACES TO CUT: the middle of every quiet stretch of at least `min` seconds. */
export function cleanSpots(levels: number[], min = 0.4): number[] {
  const out: number[] = [];
  let from = -1;
  for (let i = 0; i <= levels.length; i++) {
    const quiet = i < levels.length && levels[i] < QUIET;
    if (quiet && from < 0) from = i;
    if (!quiet && from >= 0) {
      const a = from * LEVEL_STEP, b = i * LEVEL_STEP;
      if (b - a >= min && from > 0 && i < levels.length) out.push(r3((a + b) / 2));
      from = -1;
    }
  }
  return out;
}
export type JoinKind = "smooth" | "bumpy" | "blend";
/** WHY a join is bumpy, as a key the page puts into words */
export type JoinWhy = "" | "jump" | "talk";
/** How two neighbouring pieces meet. Bumpy = something was taken out between them (the picture jumps), or the cut
 *  lands while somebody is talking. Blended is the maker's own fix. With no sound to read, a plain cut is smooth. */
export function joinOf(p: CutPiece, next: CutPiece, levels: number[]): { kind: JoinKind; why: JoinWhy } {
  if (p.blend && canBlend(p, next)) return { kind: "blend", why: "" };
  if (Math.abs(p.b - next.a) > 0.05) return { kind: "bumpy", why: "jump" };
  if (levels.length && !p.mute && !next.mute && levelAt(levels, p.b - LEVEL_STEP) >= QUIET * 1.6 && levelAt(levels, p.b + LEVEL_STEP) >= QUIET * 1.6) return { kind: "bumpy", why: "talk" };
  return { kind: "smooth", why: "" };
}

/* ── THE WORKER'S PLAN: the cut as steps one ffmpeg run each can do, in order ── */
/** `src` set = this part is read from a REMADE clip, whose own clock starts at the piece's start (a and b are already on that clock) */
export type CutPart = { a: number; b: number; speed: number; mute: boolean; src?: string };
export type CutStep = { kind: "part"; part: CutPart } | { kind: "blend"; tail: CutPart; head: CutPart };
/** Each piece becomes a PART; a blend becomes the end of one piece melted with the start of the next, and those
 *  two stretches come off the parts on either side, so no moment is shown twice. */
export function cutPlan(pieces: CutPiece[]): CutStep[] {
  const steps: CutStep[] = [];
  pieces.forEach((p, i) => {
    const s = speedOf(p), mute = !!p.mute;
    const blendIn = i > 0 && !!pieces[i - 1].blend && canBlend(pieces[i - 1], p);
    const blendOut = !!p.blend && canBlend(p, pieces[i + 1]);
    const a = r3(p.a + (blendIn ? BLEND_S * s : 0)), b = r3(p.b - (blendOut ? BLEND_S * s : 0));
    const on = (q: CutPiece, x: number, y: number, sp: number, m: boolean): CutPart => (q.alt ? { a: q.add ? x : r3(x - q.a), b: q.add ? y : r3(y - q.a), speed: sp, mute: m, src: q.alt } : { a: x, b: y, speed: sp, mute: m });
    steps.push({ kind: "part", part: on(p, a, b, s, mute) });
    if (blendOut) {
      const n = pieces[i + 1], ns = speedOf(n);
      steps.push({ kind: "blend", tail: on(p, b, r3(p.b), s, mute), head: on(n, r3(n.a), r3(n.a + BLEND_S * ns), ns, !!n.mute) });
    }
  });
  return steps;
}
/** atempo takes 0.5–2 a filter; our speeds sit inside that, so one is enough */
export const partAudioFilter = (p: CutPart): string => [p.speed !== 1 ? `atempo=${p.speed}` : "", p.mute ? "volume=0" : "", "aresample=44100", "aformat=channel_layouts=stereo"].filter(Boolean).join(",");
export const partVideoFilter = (p: CutPart, fps: number): string => [p.speed !== 1 ? `setpts=PTS/${p.speed}` : "", `fps=${fps}`, "format=yuv420p", "setsar=1"].filter(Boolean).join(",");

/* ── DESCRIBE AN EDIT (the owner 12-26: "Describe an edit and we will handle the rest… the clip returnable to the
 * video"): the grabbed stretch is sent to the video editor engine with the maker's words and comes back as a clip of
 * the same length that takes its place. The engine reads 3 to 30 seconds, so a short stretch is sent with what
 * follows it and the answer is cut back to the stretch. ── */
/** THE EDIT ENGINES (the owner 12-26: Wan first "just for cheapness", and the choice offered "extremely slim and simple… the
 *  feel of more control"). Each reads a stretch between its own shortest and longest; both keep the sound that was filmed. */
export type FixEngine = "wan" | "kling";
export const FIX_ENGINES: Readonly<Record<FixEngine, { name: string; min: number; max: number }>> = { wan: { name: "Wan", min: 2.05, max: 10 }, kling: { name: "Kling", min: 3.05, max: 15 } };
export const fixEngineOf = (x: unknown): FixEngine => (x === "kling" ? "kling" : "wan");
export const FIX_WORDS_MAX = 300;
/** what is sent: the stretch, widened to the engine's shortest read. `lead` = how far into the answer the stretch starts. */
export function fixWindow(a: number, b: number, dur: number, engine: FixEngine = "wan"): { a: number; b: number; lead: number } {
  const min = FIX_ENGINES[engine].min;
  let x = a, y = Math.max(b, a + min);
  if (y > dur) { y = dur; x = Math.max(0, Math.min(a, y - min)); }
  return { a: r3(x), b: r3(y), lead: r3(a - x) };
}
/** WHO HAS "DESCRIBE AN EDIT" — CUT_FIX: "admin" (the default: operators only, free while it is being proven), "on" (everyone:
 *  a member pays fixTokens as the edit is queued, given back if it fails; an operator's stay free). 2026-12-29 — the owner: "you
 *  know the cost margins, implement it": the price was set on 12-26 and is now what the action charges. */
export type CutFixMode = "admin" | "on";
export const cutFixMode = (env: Record<string, string | undefined> = typeof process === "undefined" ? {} : process.env): CutFixMode => (String(env.CUT_FIX ?? "").trim().toLowerCase() === "on" ? "on" : "admin");
export const cutFixOpen = (admin: boolean, env?: Record<string, string | undefined>): boolean => !!admin || cutFixMode(env) === "on";
/** what THIS account pays for an edit of [a, b]: nothing at the owner's door, fixTokens for a member */
export const fixCharge = (admin: boolean, a: number, b: number): number => (admin ? 0 : fixTokens(a, b));
/** tokens for one edit (his call 12-26): ten a second of the piece, the acted film's own rate, in fives, never under 25. The same on either engine. */
export const FIX_TOKENS_PER_S = 10;
export const fixTokens = (a: number, b: number): number => Math.max(25, Math.ceil(((b - a) * FIX_TOKENS_PER_S) / 5) * 5);
/** DOES THE EDIT ASK FOR WRITING? Video engines cannot spell (the owner's book page, 12-26, failed on both). Such an edit is first
 *  drawn as ONE picture by the model that can write, and that picture is handed to the video engine as what the result must look like. */
const FIX_WRITING = /\b(read|reads|reading|text|written|write|writes|writing|handwrit\w*|sign|label|title|caption|letters?|spell\w*|crayon)\b/i;
const FIX_SPEECH = /\b(say|says|said|saying|tell|tells|ask|asks|asking|answers?|repl(?:y|ies)|mutters?|whisper\w*|shout\w*|yell\w*|scream\w*|dialogue|dialog|lines?|voice\w*|sound\w*|audio|music|sing\w*|silen\w*|quiet\w*|loud\w*|mute\w*)\b/i;
/** An edit to what is HEARD (a line of dialogue, a voice, the music). The owner 12-26: "I tried to change dialogue in scene but it
 *  didn't change" — every edit was sent with the order to keep the original sound, so no engine could. Writing on a thing
 *  ("the sign says OPEN") is a picture edit and is not this. */
export const fixWantsSound = (words: string): boolean => FIX_SPEECH.test(words) && !FIX_WRITING.test(words);
export const fixWantsText = (words: string): boolean => FIX_WRITING.test(words) || (/["“”]/.test(words) && !fixWantsSound(words));
export const fixWords = (raw: unknown): string => String(raw || "").replace(/[\u0000-\u001f@]/g, " ").replace(/\s+/g, " ").trim().slice(0, FIX_WORDS_MAX);
/** the engine's instruction: the maker's words are the order; everything they did not name stays as filmed (Kling names the clip @Video1; Wan is simply told) */
/** TWO SIZES OF EDIT (the owner 12-26: "surgical scene adjustments or big scene alterations. Accurately"). A SMALL fix holds the
 *  whole scene still but the one thing named. A BIG change remakes the scene to the words — new action, framing and timing are
 *  allowed — and keeps only who is in it and where, unless the words change those too. The same order that makes a small fix
 *  exact ("change only that, keep everything else") is what stops a big one from happening, so they are not one prompt. */
/** What the edit reader made of a request: the size of the edit, whether sound or writing changes, and the literal instruction.
 *  `read` is false when this is only the word-matching fallback. */
export type EditPlan = { big: boolean; sound: boolean; text: boolean; change: string; read: boolean };
export const editPlanFallback = (words: string, big = false): EditPlan => ({ big, sound: big || fixWantsSound(words), text: fixWantsText(words), change: words, read: false });
/** The reader's answer, held to what can be trusted: an instruction that is missing, tiny or absurdly long is not used, and a
 *  spoken or written line the maker put in quotes must still be in it word for word — or their own words go to the engine. */
export function editPlanOf(raw: string, fallback: EditPlan): EditPlan {
  // THE MAKER'S WORDS ARE THE ORDER (the owner 12-27: "It seemed better without the writer"). The server log showed why: the reader
  // rewrote requests, called three small things a BIG remake (the scene came back "obvious ai"), and wrote the OLD line into the
  // order in quotes to say it was gone — and an engine speaks whatever is quoted. So it no longer writes the order. It answers
  // three yes/no questions and, only when speech is asked for with no quote marks, the ONE line to speak, added after their words.
  let j: { size?: unknown; sound?: unknown; writing?: unknown; speaker?: unknown; line?: unknown } = {};
  try { j = JSON.parse((String(raw).match(/\{[\s\S]*\}/) || ["{}"])[0]); } catch { return fallback; }
  if (j.size !== "small" && j.size !== "big") return fallback;
  const big = j.size === "big", sound = big || j.sound === true;
  const words = fallback.change.replace(/[.\s]+$/, "");
  const line = String(j.line || "").replace(/["“”]/g, "").replace(/\s+/g, " ").trim();
  const who = String(j.speaker || "").replace(/["“”.:]/g, "").replace(/\s+/g, " ").trim().slice(0, 60);
  const add = j.sound === true && !/["“]/.test(words) && line.length >= 2 && line.split(" ").length <= 45;
  return { big, sound, text: j.writing === true, change: add ? `${words}. ${who ? who[0].toUpperCase() + who.slice(1) : "The speaker"} says: "${line}"` : words, read: true };
}
/** WHAT IS SAID AROUND THE SCENE, for the edit reader: the heard words (seconds on the listened clip's clock) split into what
 *  comes before the scene, what is said in it now, and what comes after. A word belongs where its middle falls. */
export type EditHeard = { before: string; during: string; after: string };
export function editHeard(words: Array<{ word: string; start: number; end: number }>, a: number, b: number): EditHeard {
  const part = (f: (m: number) => boolean) => words.filter((w) => f((w.start + w.end) / 2)).map((w) => String(w.word).trim()).filter(Boolean).join(" ").replace(/\s+([,.!?;:])/g, "$1").slice(0, 600);
  return { before: part((m) => m < a), during: part((m) => m >= a && m < b), after: part((m) => m >= b) };
}
export const fixBig = (v: unknown): boolean => v === true || v === "1" || v === "big";
const fixAskBig = (words: string, engine: FixEngine): string => `${engine === "kling" ? "Remake @Video1 like this" : "Remake this scene like this"}: ${words}. Follow that fully and exactly, even where it means new action, new framing, new timing or new sound. Keep the same people with the same faces, hair and clothes, and the same place and light, except where the words above change them.`;
export const fixAsk = (words: string, engine: FixEngine = "wan", big = false): string => big ? fixAskBig(words, engine) : engine === "kling"
  ? `Edit @Video1: ${words}. Change only that. Keep everything else exactly as it is in @Video1: the same people with the same faces, hair and clothes, the same place and light, the same camera angle and movement, the same timing.`
  : `${words}. Change only that. Keep everything else in the video exactly as it is: the same people with the same faces, hair and clothes, the same place and light, the same camera angle and movement, the same timing.`;

/* ── CAPTIONS ── */
/** how long each piece runs in the finished cut (a blend's overlap comes off the piece that melts away) */
export function cutSpans(pieces: CutPiece[]): number[] {
  return pieces.map((p, i) => r3(Math.max(0.05, pieceSeconds(p) - (p.blend && canBlend(p, pieces[i + 1]) ? BLEND_S : 0))));
}
/** WHAT IS SAID IN EACH PIECE, from the words heard in the whole video (each with its time on the video's own clock). A piece
 *  that is muted, remade or added from another video says nothing we heard: its caption is left as the maker has it. */
export function capsFromHeard(pieces: CutPiece[], heard: ReadonlyArray<{ word: string; start: number; end: number }>): string[] {
  return pieces.map((p) => {
    if (p.mute || p.alt || p.add) return p.cap || "";
    return capOf(heard.filter((w) => { const m = (w.start + w.end) / 2; return m >= p.a && m < p.b; }).map((w) => String(w.word || "").trim()).filter(Boolean).join(" "));
  });
}
