/* THE SCENE DEBRIEF (2026-12-17 — the owner: "We need a slim scene debrief that informs users of content within the scene that
 * built it, can be expanded and editable for a regeneration. More presise editing. Example scene it drafted with two actors, but
 * they want a third in scene, or if both are there - they can cut one. Change the place, change the action descriptions etch" …
 * "Should hold actors, place, etch" … "style it easy mode and have scene fully spelled out").
 *
 * What a scene IS, read off the script (who is in it, where, what happens, what is said) — and the edit a member makes to it,
 * handed to the writer as one scene to write again: the people in it, the place, and what happens. The writer returns the
 * scene's shots whole (what we see, who speaks, the line); the rest of the film is untouched. Pure: the call is
 * scene-edit.server.ts. */
import { flowOf, type FlowScene } from "./film-flow.ts";
import { PLACE_WORDS_MAX } from "./film-length.ts";

const tidy = (s: unknown, max: number): string => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, max);
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const named = (name: string, text: string): boolean => {
  const k = tidy(name, 40).toLowerCase();
  if (!k) return false;
  try { return new RegExp(`(?<![\\p{L}\\p{N}])${esc(k)}(?![\\p{L}\\p{N}])`, "iu").test(text); } catch { return false; }
};
/** "NAME: what they say" → [name, line]; a shot nobody speaks in → ["", ""]. */
export function lineOf(caption: string | undefined): [string, string] {
  const m = String(caption || "").match(/^\s*([^:\n]{1,40}):\s*([\s\S]*)$/);
  return m ? [m[1].trim(), m[2].trim()] : ["", ""];
}

/** One scene, spelled out. */
export type SceneDebrief = {
  /** the cast seen in it (named in what we see), in the cast's order */
  inScene: string[];
  /** the cast only HEARD in it (they speak there, but no shot shows them) */
  heard: string[];
  where: string;
  /** what happens, shot by shot */
  happens: string[];
  /** what is said, in order */
  lines: { who: string; line: string }[];
};

/** "Joan T" as she was cast and "JOAN" as the script says her are one person (2026-12-21: she was listed twice) — the cast's own spelling, first come. */
const onePerPerson = (names: ReadonlyArray<string>): string[] => names.filter((n, i) => !names.slice(0, i).some((m) => { const [a, b] = [m, n].map((x) => x.trim().toLowerCase().split(/\s+/)); return a.join(" ") === b.join(" ") || ((a.length === 1 || b.length === 1) && a[0] === b[0]); }));

export function debriefOf(scenes: ReadonlyArray<FlowScene>, placeIndex: number, castAll: ReadonlyArray<string>): SceneDebrief | null {
  const cast = onePerPerson(castAll);
  const loc = flowOf(scenes)[placeIndex];
  if (!loc) return null;
  const own = scenes.slice(loc.firstIdx, loc.lastIdx + 1);
  const seen = own.map((s) => tidy(s.visual, 600)).join(" ");
  const lines = own.map((s) => lineOf(s.caption)).filter(([w, l]) => w && l).map(([who, line]) => ({ who, line }));
  const inScene = cast.filter((c) => named(c, seen));
  const heard = cast.filter((c) => !inScene.includes(c) && lines.some((l) => l.who.toLowerCase() === c.toLowerCase()));
  const happens = own.map((s) => tidy(s.visual, 600)).filter(Boolean);
  // (a place's words may run to PLACE_WORDS_MAX — the review, 12-19: cut at 160, "Rewrite scene 1" cut a merged place mid-word)
  return { inScene, heard, where: tidy(loc.where, PLACE_WORDS_MAX), happens, lines };
}

/** The member's change: who is in the scene now, where it is, what happens (their words). */
export type SceneEdit = { people: string[]; where: string; what: string };

export const editSceneSchema = {
  type: "object",
  properties: {
    shots: {
      type: "array",
      items: {
        type: "object",
        properties: { visual: { type: "string" }, speaker: { type: "string" }, line: { type: "string" } },
        required: ["visual", "speaker", "line"],
        additionalProperties: false,
      },
    },
  },
  required: ["shots"],
  additionalProperties: false,
} as const;

/** What the writer is told: the whole script for context, the scene to write again, and the member's change. */
export function editSceneBrief(o: { title?: string; genre?: string; scenes: ReadonlyArray<FlowScene>; placeIndex: number; edit: SceneEdit; cast: ReadonlyArray<string> }): string {
  const flow = flowOf(o.scenes);
  const loc = flow[o.placeIndex];
  if (!loc) return "";
  const had = loc.lastIdx - loc.firstIdx + 1;
  const sheet = flow.map((l, li) => {
    const body = o.scenes.slice(l.firstIdx, l.lastIdx + 1).map((s) => `  - ${tidy(s.visual, 400)}${s.caption ? ` | ${tidy(s.caption, 300)}` : ""}`).join("\n");
    return `SCENE ${li + 1} — ${tidy(l.where, PLACE_WORDS_MAX)}${li === o.placeIndex ? "   <<< THE SCENE TO WRITE AGAIN" : ""}\n${body}`;
  }).join("\n\n");
  const people = o.edit.people.map((p) => tidy(p, 40)).filter(Boolean);
  const out = o.cast.filter((c) => !people.some((p) => p.toLowerCase() === c.toLowerCase()));
  return [
    `You are the writer of a short ${tidy(o.genre, 40) || ""} film${o.title ? ` called "${tidy(o.title, 100)}"` : ""}. Its director has changed ONE scene. Write scene ${o.placeIndex + 1} again to match the change exactly; every other scene stays as it is.`,
    `THE WHOLE SCRIPT (what we see | the line):\n\n${sheet}`,
    `THE CHANGE TO SCENE ${o.placeIndex + 1}:`,
    `• WHO IS IN IT: ${people.length ? people.join(", ") : "nobody from the cast"}. Each of them is SEEN in it and named by name in what we see.${out.length ? ` ${out.join(", ")} ${out.length === 1 ? "is" : "are"} NOT in it — never seen there; they may be HEARD from somewhere else only if the story needs it.` : ""}`,
    `• WHERE: ${tidy(o.edit.where, PLACE_WORDS_MAX) || tidy(loc.where, PLACE_WORDS_MAX)}.`,
    `• WHAT HAPPENS (the director's words — every part of it happens on screen, in that order): ${tidy(o.edit.what, SCENE_EDIT_WHAT_MAX) || "as it was, with the people above"}`,
    `Rules: about ${had} shots (one fewer or one more is fine). Each shot: "visual" — what we see, one or two plain sentences naming everyone in it and what each does; "speaker" — who says the shot's line (one of the cast, exactly as spelled above) or "" for a shot nobody speaks in; "line" — the spoken words only, natural, under 20 words, or "". The scene still joins the one before and the one after it. Same language as the script.`,
    `Return "shots".`,
  ].join("\n\n");
}

/** The scene's new shots, read back — or null when they cannot be used. */
/** The most shots one rewritten scene may come back with. */
export const SCENE_EDIT_MAX_SHOTS = 40;
/** The most characters of "what happens" the member may send (2026-12-20: it was 1,200, and a one-place 1:00 film's
 *  scene is ~2,150 — a change in its second half never reached the writer, and the scene came back as it was). */
export const SCENE_EDIT_WHAT_MAX = 8000;
export function parseSceneEdit(raw: unknown, cast: ReadonlyArray<string>): { visual: string; caption: string }[] | null {
  let a: unknown = raw;
  if (typeof raw === "string") { try { a = JSON.parse(raw); } catch { return null; } }
  const shots = (a as { shots?: unknown })?.shots;
  // (2026-12-20: a one-place 1:00 film is ONE scene of ~17 shots; the old cap of 12 threw away every rewrite of it)
  if (!Array.isArray(shots) || !shots.length || shots.length > SCENE_EDIT_MAX_SHOTS) return null;
  const out: { visual: string; caption: string }[] = [];
  for (const s of shots as { visual?: unknown; speaker?: unknown; line?: unknown }[]) {
    const visual = tidy(s?.visual, 600);
    if (!visual) return null;
    const line = tidy(s?.line, 300).replace(/^["“”]+|["“”]+$/g, "");
    const sp = tidy(s?.speaker, 40);
    const who = sp ? cast.find((c) => c.toLowerCase() === sp.toLowerCase()) : "";
    if (line && !who) return null;
    out.push({ visual, caption: line && who ? `${who}: ${line}` : "" });
  }
  return out;
}

/** KEPT LINES KEEP HOW THEY ARE SAID (2026-12-19 — "Top Floor, Late": adding one sound to one shot came back with every
 *  line's delivery wiped — "tired, half joking", "frightened whisper" — and every shot the FIRST shot's seconds, so the film
 *  grew 5 s). The writer hands back only what we see, who speaks and the line; a new shot that is plainly an old one — the
 *  same line, or most of the same words — keeps that shot's delivery and seconds. A shot that is new takes neither: its
 *  line is timed by its words, a wordless shot by the flow's own default. Which old shot a new one is: -1 for none. */
const wordsOf = (s: string): Set<string> => new Set(String(s || "").toLowerCase().match(/[\p{L}\p{N}']{3,}/gu) || []);
const overlap = (a: Set<string>, b: Set<string>): number => {
  if (!a.size || !b.size) return 0;
  let both = 0;
  for (const w of a) if (b.has(w)) both++;
  return both / (a.size + b.size - both);
};
export function keptShot(old: ReadonlyArray<{ visual?: string; caption?: string }>, shot: { visual: string; caption: string }, used: ReadonlySet<number>): number {
  const [who, line] = lineOf(shot.caption);
  const plain = (x: string) => x.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  let best = -1, score = 0;
  old.forEach((o, i) => {
    if (used.has(i)) return;
    const [ow, ol] = lineOf(o.caption);
    if (!!line !== !!ol) return;
    if (line && ow.toLowerCase() !== who.toLowerCase()) return;
    const j = line ? (plain(line) === plain(ol) ? 1 : overlap(wordsOf(line), wordsOf(ol))) : overlap(wordsOf(shot.visual), wordsOf(String(o.visual || "")));
    if (j > score) { score = j; best = i; }
  });
  return score >= (line ? 0.6 : 0.5) ? best : -1;
}

/** The script with scene `placeIndex` replaced by its new shots, all set in `where`. */
export function applySceneEdit<S extends FlowScene>(scenes: ReadonlyArray<S>, placeIndex: number, shots: ReadonlyArray<{ visual: string; caption: string }>, where: string): S[] {
  const loc = flowOf(scenes)[placeIndex];
  if (!loc || !shots.length) return scenes.slice();
  const base = scenes[loc.firstIdx];
  const at = tidy(where, PLACE_WORDS_MAX) || loc.where;
  const old = scenes.slice(loc.firstIdx, loc.lastIdx + 1) as ReadonlyArray<S & { tone?: string; secs?: number; caption?: string; visual?: string }>;
  const used = new Set<number>();
  const next = shots.map((s) => {
    const o = { ...base, visual: s.visual, caption: s.caption, where: at } as S & { tone?: string; shot?: string; beat?: string; secs?: number };
    delete o.tone; delete o.shot; delete o.beat; delete o.secs;
    const k = keptShot(old, s, used);
    if (k >= 0) {
      used.add(k);
      const was = old[k];
      if (was.tone && lineOf(s.caption)[1]) o.tone = was.tone;
      if (typeof was.secs === "number") o.secs = was.secs;
    }
    return o as S;
  });
  return [...scenes.slice(0, loc.firstIdx), ...next, ...scenes.slice(loc.lastIdx + 1)];
}
