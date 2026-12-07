/* THE HEAD WRITER'S PASS (2026-12-07 — the owner, after "Fluent Through Omar" and "Fluent In Front Of Her": "makes no actual
 * sense", "It's not even funny", "Why in the fuck can't you figure this shit out"). Rules told to the writer one at a time
 * fixed one fault per film and the next fault came through. So every lean (English) script now gets ONE more read before it
 * reaches the storyboard: a head writer who checks the whole script against the IDEA — does every line keep the premise, does
 * a viewer follow it start to finish, does it land for its genre (a comedy is FUNNY), clocks and screens — and rewrites the
 * lines (and a shot's VISUAL where it must) that fail. The shape stays: the same shots, the same speaker on each, no line
 * much longer than it was — so the seating, the board and the length still hold.
 *
 * Pure: the ask and the taking. The model call is the caller's (film-engine.server.ts). Any trouble: the script as written. */

export type ReviewShot = { caption?: string | null; visual?: string | null; beat?: string | null };

const LABEL = /^\s*([^:]{1,40}):\s*([\s\S]*)$/;
const wordsIn = (s: string): number => String(s || "").split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

/** The one request. */
export function headWriterAsk(o: { idea: string; genre: string; cast: ReadonlyArray<string>; scenes: ReadonlyArray<ReviewShot>; seconds?: number }): string {
  const sheet = o.scenes.map((s, i) => {
    const m = LABEL.exec(String(s.caption || ""));
    const said = m ? `${m[1].trim()}: "${m[2].trim()}"` : "(nobody speaks)";
    return `${i + 1}. VISUAL: ${String(s.visual || "").replace(/\s+/g, " ").trim()}\n   LINE: ${said}`;
  }).join("\n");
  return [
    `You are the HEAD WRITER of a hit ${o.genre} show, giving a short film's script its last pass before it is filmed. Be ruthless and specific.`,
    `THE IDEA (the film must BE this idea): ${o.idea}`,
    `THE CAST: ${o.cast.join(" | ")}`,
    o.seconds ? `THE LENGTH: about ${o.seconds} seconds — lines are short; never make one longer than it is.` : "",
    `THE SCRIPT:\n${sheet}`,
    `Check every shot for these, and FIX every one you find:`,
    `1. THE PREMISE HOLDS: whatever the idea says a character can't do, they never do in any line (a man who speaks no Italian never says a correct Italian sentence — his attempts come out mangled). Each person speaks only the languages the story gives them, all film long. A whisper meant to be repeated is in the language that has to be repeated.`,
    `2. A VIEWER FOLLOWS IT: from the lines and what is seen, a first-time viewer understands who wants what, the plan, and the turn. Nothing happens that the story did not set up; nobody acts against what they want.`,
    `3. IT LANDS: ${/comedy/i.test(o.genre) ? "it is GENUINELY FUNNY — write like a top sketch-show room, not a sitcom pilot. The first laugh comes within the first two lines (no slow setup: the situation is clear from a joke, not an explanation). Every line after it is either a laugh or makes the next one bigger: escalate — each attempt goes worse in a more specific, surprising way. Specific beats generic (\"your company smells like old cheese\" beats \"I said something wrong\"). Use a CALLBACK — something set up early pays off late. The funniest line is the turn; the last line tops it or lands a final sting, and nobody explains a joke. Cut every line that only moves the plot." : "it lands for its genre — the turn surprises and is felt; the last moment stays with the viewer."} The turn comes no later than the second-to-last shot.`,
    `4. NOTHING IMPOSSIBLE TO FILM: no clock except in one close-up insert; nothing is read off a screen, note or sign — what matters is said aloud. Every person a VISUAL shows is one of THE CAST — rewrite any VISUAL that brings in anyone else (a boss walking over, a colleague patting a shoulder): the video invents a face for them, and it comes out as a copy of the cast.`,
    `Keep the SHAPE: exactly ${o.scenes.length} shots, in order; each shot keeps its SPEAKER (a shot where nobody speaks stays silent); a line is as long as it is now or shorter. You may rewrite a VISUAL only when the story needs it to match a changed line.`,
    `Return "problems" (each fault you found, in a few words — empty if none) and "shots": one entry per shot, in order, each { "line": the line's words WITHOUT the speaker's name ("" for a silent shot), "visual": the shot's VISUAL (as it was, unless you changed it) }.`,
  ].filter(Boolean).join("\n\n");
}

export const HEAD_WRITER_SCHEMA = {
  type: "object",
  properties: {
    problems: { type: "array", items: { type: "string" } },
    shots: { type: "array", items: { type: "object", properties: { line: { type: "string" }, visual: { type: "string" } }, required: ["line", "visual"], additionalProperties: false } },
  },
  required: ["problems", "shots"],
  additionalProperties: false,
} as const;

/** The pass taken, shot by shot, only where it keeps the shape: the same count, each speaker kept, a silent shot silent, no
 *  line more than a few words longer than it was. Anything else: that shot as written. */
export function takeHeadWriter<T extends ReviewShot>(scenes: ReadonlyArray<T>, answer: unknown): { scenes: T[]; problems: string[]; changed: number } {
  const a = (answer && typeof answer === "object" ? answer : {}) as { problems?: unknown; shots?: unknown };
  const problems = Array.isArray(a.problems) ? a.problems.map((p) => String(p).replace(/\s+/g, " ").trim()).filter(Boolean).slice(0, 12) : [];
  const shots = Array.isArray(a.shots) ? a.shots : [];
  if (shots.length !== scenes.length) return { scenes: [...scenes], problems, changed: 0 };
  let changed = 0;
  const out = scenes.map((s, i) => {
    const sh = (shots[i] && typeof shots[i] === "object" ? shots[i] : {}) as { line?: unknown; visual?: unknown };
    const m = LABEL.exec(String(s.caption || ""));
    const line = String(sh.line ?? "").replace(/^\s*[^:]{1,40}:\s*/, (x) => (m && x.trim().toLowerCase().startsWith(m[1].trim().toLowerCase()) ? "" : x)).replace(/\s+/g, " ").trim();
    const visual = String(sh.visual ?? "").replace(/\s+/g, " ").trim();
    let next: T = s;
    if (m && line && wordsIn(line) <= wordsIn(m[2]) + 4 && line !== m[2].trim()) next = { ...next, caption: `${m[1].trim()}: ${line}` };
    if (visual && visual.length <= 400 && visual !== String(s.visual || "").trim()) next = { ...next, visual };
    if (next !== s) changed++;
    return next;
  });
  return { scenes: out, problems, changed };
}
