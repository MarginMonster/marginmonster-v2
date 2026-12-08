/* THE SKETCH ROOM (2026-12-07 — the owner: "we need to make the writer understand what comedy is apparently. almost like a
 * skit maker, there has to be a punchline and funny stuff"). Five comedies in a row came back flat: a backstory nobody was told
 * ("Three Car Lengths"), a mix-up with no build ("Table For One Critic"). Rules added to one big writing brief were not enough —
 * the writer was asked to invent the joke AND write the film AND hold forty other rules in one breath.
 *
 * So a comedy is now found BEFORE it is written, the way a sketch room works:
 *   1. PITCH — several sketches for the idea, each as its parts: the GAME (the one funny rule), the opening line that makes the
 *      situation plain AS a joke, three beats that each make it worse, the PUNCHLINE, and the button.
 *   2. JUDGE — a separate reader, who did not write them, picks the one that would get the biggest laugh from a stranger.
 *   3. The writer is handed that sketch as the spine of the film (sketchBrief) — the shots are written FROM it.
 * Pure: the asks, the schemas, the taking. The model calls are the caller's. Any trouble: the idea as it was. */

export type Pitch = { title: string; game: string; opener: string; beats: string[]; punchline: string; button: string };

export const SKETCH_PITCHES = 4;
/** The most a chosen sketch adds to the idea (characters) — the writer is handed the idea plus this much (film-engine → ideaMax). */
export const SKETCH_MAX = 1600;

export function pitchAsk(o: { idea: string; cast: ReadonlyArray<string>; seconds?: number }): string {
  const secs = o.seconds && o.seconds > 0 ? Math.round(o.seconds) : 30;
  return [
    `You are in the writers' room of the best sketch-comedy show on TV. Pitch ${SKETCH_PITCHES} DIFFERENT sketches for this idea. Each will be filmed as a ${secs}-second live-action scene.`,
    `THE IDEA: ${o.idea || "(none given — pitch anything funny for this cast)"}`,
    `THE CAST (only these people appear; nobody else is seen or heard): ${o.cast.join(" | ") || "two adults"}`,
    `What a sketch is:`,
    `- ONE GAME: a single funny rule or absurd logic, stated in a sentence ("he is so decisive he commits to every wrong choice instantly"). Everything comes from it.`,
    `- THE OPENER: the first line makes the situation clear AND is already funny. No warm-up, no backstory nobody was told — if the joke needs something that happened before, the opener SAYS it.`,
    `- THREE BEATS: each one plays the game again, bigger and more specific than the last (the rule of three). Specific beats generic.`,
    `- THE PUNCHLINE: a surprise that is obvious the instant it's said — a reversal, a reveal, or the game taken one step too far. A stranger laughs without it being explained.`,
    `- THE BUTTON: one last short line or look that tops it.`,
    `- It can be FILMED: one place, only the cast, no screens or signs to read, no stunts, nothing that needs a third person. A physical gag is great when it is simple (a door that was never locked, a dropped fork).`,
    `- Words fit ${secs} seconds: about ${Math.round(secs * 2.2)} spoken words in all, lines short and punchy.`,
    `Make the ${SKETCH_PITCHES} pitches genuinely different games, not variations of one.`,
  ].join("\n");
}

export const PITCH_SCHEMA = {
  type: "object",
  properties: {
    pitches: {
      type: "array",
      items: {
        type: "object",
        properties: {
          title: { type: "string" }, game: { type: "string" }, opener: { type: "string" },
          beats: { type: "array", items: { type: "string" } }, punchline: { type: "string" }, button: { type: "string" },
        },
        required: ["title", "game", "opener", "beats", "punchline", "button"],
        additionalProperties: false,
      },
    },
  },
  required: ["pitches"],
  additionalProperties: false,
} as const;

export function takePitches(answer: unknown): Pitch[] {
  const a = (answer && typeof answer === "object" ? answer : {}) as { pitches?: unknown };
  const s = (v: unknown) => String(v ?? "").replace(/\s+/g, " ").trim();
  return (Array.isArray(a.pitches) ? a.pitches : []).map((p) => {
    const q = (p && typeof p === "object" ? p : {}) as Record<string, unknown>;
    // (each part capped: the writer's brief holds the idea to 1,200 characters — premise-rules.ts → IDEA_MAX — and the
    //  sketch rides inside it, so the whole of it must fit)
    const c = (v: unknown, n: number) => s(v).slice(0, n);
    return { title: c(q.title, 60), game: c(q.game, 160), opener: c(q.opener, 150), beats: (Array.isArray(q.beats) ? q.beats : []).map((b) => c(b, 110)).filter(Boolean).slice(0, 3), punchline: c(q.punchline, 150), button: c(q.button, 90) };
  }).filter((p) => p.game && p.opener && p.punchline).slice(0, 6);
}

const pitchText = (p: Pitch, i?: number): string =>
  `${i != null ? `${i + 1}. ` : ""}"${p.title}"\n   GAME: ${p.game}\n   OPENER: ${p.opener}\n   BEATS: ${p.beats.join(" → ")}\n   PUNCHLINE: ${p.punchline}\n   BUTTON: ${p.button}`;

export function judgeAsk(pitches: ReadonlyArray<Pitch>): string {
  return [
    `You are a tough comedy producer. You did not write these. Read each sketch as a stranger would SEE it filmed — no explanations, no backstory beyond what is said.`,
    pitches.map((p, i) => pitchText(p, i)).join("\n\n"),
    `Pick the ONE that gets the biggest real laugh: the punchline is a genuine surprise, it lands without being explained, the beats escalate, and a viewer understands the situation from the opener alone. Reject anything that needs backstory the film never says, anything generic, and anything that is only "mildly amusing".`,
    `Return "pick" (its number) and "why" (one sentence), and "sharpen": one concrete change that would make the punchline hit harder (or "" if none).`,
  ].join("\n\n");
}

export const JUDGE_SCHEMA = {
  type: "object",
  properties: { pick: { type: "integer" }, why: { type: "string" }, sharpen: { type: "string" } },
  required: ["pick", "why", "sharpen"],
  additionalProperties: false,
} as const;

export function takeJudge(pitches: ReadonlyArray<Pitch>, answer: unknown): { pitch: Pitch; sharpen: string } | null {
  if (!pitches.length) return null;
  const a = (answer && typeof answer === "object" ? answer : {}) as { pick?: unknown; sharpen?: unknown };
  const n = Math.round(Number(a.pick));
  const pitch = Number.isFinite(n) && n >= 1 && n <= pitches.length ? pitches[n - 1] : pitches[0];
  return { pitch, sharpen: String(a.sharpen ?? "").replace(/\s+/g, " ").trim() };
}

/** What the writer is handed: the member's idea, and the chosen sketch as the film's spine. */
export function sketchBrief(idea: string, chosen: { pitch: Pitch; sharpen: string }): string {
  const p = chosen.pitch;
  return [
    idea,
    ``,
    `THE SKETCH TO WRITE (the writers' room chose this — the film IS this sketch, beat for beat):`,
    pitchText(p),
    chosen.sharpen ? `   SHARPEN: ${chosen.sharpen.slice(0, 120)}` : "",
    `These are SPOKEN: the opener, the beats, the punchline and the button become the characters' LINES (CAPTION "NAME: words") — a comedy is talk; only a pure physical gag is silent. Shots in that order: opener first, a shot per beat, then the punchline — said clearly, a reaction after it — then the button. Keep the punchline's words.`,
  ].filter((l) => l !== "").join("\n");
}
