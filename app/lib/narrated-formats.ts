/* NARRATED — ITS OWN PATH (the owner, 2026-12-22: "narrated can get its own dedicated neutral flow … Documentary, Informational
 * facts compilations … the most popular narrated style clips" · "we need stories in there also. But we can make it more special"
 * · "Do it all"). The formats of /web/narrated, one cover each — and what the film page and the engine need to know of one.
 *
 * TWO KINDS. A TRUE format is written from facts that were LOOKED UP (story-facts.server.ts), each with its source; its script is
 * the fact-first writer's (story-true.server.ts) and never the story writer's. A STORY is made up from the member's idea, by the
 * story writer every narrated film has. Both are then drawn, voiced, cut and charged as any narrated film is: `hero` is the
 * told hero (film-heroes.ts) the film page opens. Pure: shared by the pages, the engine and the tests. */

export type TellKey = "documentary" | "facts" | "history" | "crime" | "explainer" | "countdown" | "scary" | "story" | "lesson" | "motivation";
export type TellFormat = {
  key: TellKey;
  name: string;
  /** what a finished one is called in the Archive */
  title: string;
  truth: boolean;
  /** the told hero whose engine makes it */
  hero: string;
  /** the cover's one line: an example of what it makes */
  line: string;
  /** the idea box's example */
  ask: string;
  ideas: readonly [string, string, string];
  /** the narrator it opens on (character-voices.ts → NARRATOR_VOICES) */
  narrator: string;
  /** what its writer is told it is */
  brief?: string;
};
const F = (f: TellFormat): TellFormat => f;
export const TELL_FORMATS: readonly TellFormat[] = [
  F({ key: "documentary", name: "Documentary", title: "Documentary", truth: true, hero: "shortstory", line: "The whale that came back", ask: "e.g. how humpback whales came back from the edge", ideas: ["How humpback whales came back", "The last lighthouse keepers", "Life at the bottom of the sea"], narrator: "char:nar-documentary",
    brief: "a short DOCUMENTARY: one true subject, told in order, with a clear beginning, a turn and where it stands today. Calm, exact and quietly moving; it lets a striking fact land without shouting" }),
  F({ key: "facts", name: "Facts", title: "Facts", truth: true, hero: "shortstory", line: "5 deep-sea facts you won't believe", ask: "e.g. facts about the deep sea", ideas: ["Facts about the deep sea", "Facts about your own body", "Facts about octopuses"], narrator: "char:nar-latenight",
    brief: "a FACTS COMPILATION: separate, surprising true facts about one subject, one fact to a scene. The FIRST scene is the single most jaw-dropping fact, said in one short sentence. The second most surprising is kept for last. Each opens straight on the fact; quick and conversational" }),
  F({ key: "history", name: "History", title: "History", truth: true, hero: "shortstory", line: "One day in ancient Rome", ask: "e.g. one day in ancient Rome", ideas: ["One day in ancient Rome", "The night the Titanic sank", "How the pyramids were built"], narrator: "char:nar-storyteller",
    brief: "a piece of HISTORY brought to life: what happened, where and when, told as it unfolded, with the small true details of how people lived. Every picture is of ITS time — the clothes, tools, streets and light of that place and year, nothing modern" }),
  F({ key: "crime", name: "True Crime", title: "True Crime", truth: true, hero: "shortstory", line: "The case nobody solved", ask: "e.g. the painting that vanished from a museum overnight", ideas: ["The painting that vanished overnight", "A famous bank heist", "The ship found with nobody aboard"], narrator: "char:nar-campfire",
    brief: "a TRUE CRIME or true mystery case, told low and careful: what was found, what was known, what never added up, and how it ended or why it never did. Restraint: no gore, nothing cruel, victims with dignity. Say \"police believed\" or \"was convicted of\" exactly as the facts do; never accuse anybody the facts do not, and never guess at an answer" }),
  F({ key: "explainer", name: "How It Works", title: "How It Works", truth: true, hero: "shortstory", line: "What's inside a black hole?", ask: "e.g. what's inside a black hole", ideas: ["What's inside a black hole", "How planes stay in the air", "Why we dream"], narrator: "char:nar-audiobook",
    brief: "an EXPLAINER: one question answered so a twelve-year-old gets it, a step at a time, each step resting on the last, with one everyday comparison that makes it click. It opens on the question and ends on the answer" }),
  F({ key: "countdown", name: "Top 5 Countdown", title: "Top 5", truth: true, hero: "shortstory", line: "The greatest comebacks ever", ask: "e.g. the five deepest places on Earth", ideas: ["The five deepest places on Earth", "The fastest animals alive", "The greatest comebacks in sport"], narrator: "char:nar-latenight",
    brief: "a COUNTDOWN from number five to number one. Each entry says its number and its name aloud (\"Number four: …\") and the one fact that earns its place; a short film counts down as many as it has room for. When the order is measured (deepest, fastest, tallest) it is in that measured order; when it is a matter of taste, say it is our pick" }),
  F({ key: "scary", name: "Scary Story", title: "Scary Story", truth: false, hero: "horror", line: "Somebody is upstairs", ask: "e.g. I live alone, and somebody is upstairs", ideas: ["I live alone, and somebody is upstairs", "The babysitter's phone rings from inside the house", "The neighbor who died last week waves at me"], narrator: "char:nar-campfire" }),
  F({ key: "story", name: "Any Story", title: "Story", truth: false, hero: "shortstory", line: "Fantasy, romance, comedy, you name it", ask: "e.g. a baker who finds a tiny dragon in her oven", ideas: ["A baker finds a tiny dragon in her oven", "Two strangers share the last train home", "A robot learns to garden"], narrator: "char:nar-storyteller" }),
  F({ key: "lesson", name: "Life Lesson", title: "Life Lesson", truth: false, hero: "moral", line: "The boat he never sold", ask: "e.g. a fisherman who won't sell his father's boat", ideas: ["A fisherman won't sell his father's boat", "The janitor everybody ignored", "The boy who gave away his shoes"], narrator: "char:nar-audiobook" }),
  F({ key: "motivation", name: "Motivation", title: "Motivation", truth: false, hero: "moral", line: "One more step", ask: "e.g. a runner who finishes last and keeps going", ideas: ["A runner finishes last and keeps going", "Starting over at fifty", "The first day nobody believed in her"], narrator: "char:nar-documentary",
    brief: "a short NARRATED MOTIVATION piece: one person, one hard thing, and the moment they go on anyway. Strong, plain, short sentences spoken close, building to one line worth remembering; no slogans piled up, no advice list, no real person's words" }),
];
export const tellFormat = (key: unknown): TellFormat | null => TELL_FORMATS.find((f) => f.key === key) || null;
/** what a finished film of a format is called, for whatever reads a format's name off a title (film-series.ts → isFormatName) */
export const TELL_TITLES: readonly string[] = TELL_FORMATS.map((f) => f.title);
/** ANY STORY's moods — the told heroes it may open */
export const STORY_MOODS: ReadonlyArray<{ hero: string; name: string }> = [
  { hero: "shortstory", name: "Drama" }, { hero: "comedy", name: "Comedy" }, { hero: "romance", name: "Romance" }, { hero: "fantasy", name: "Fantasy" },
  { hero: "scifi", name: "Sci-Fi" }, { hero: "thriller", name: "Thriller" }, { hero: "mystery", name: "Mystery" },
];

/** ONE FACT, and the page it was read on */
export type Fact = { fact: string; source: string; url: string };
/** …and what a film of a format carries: on its script (FilmTreatment.tell), so a saved script, a finished film and its editor know it */
export type Tell = { format: TellKey; idea?: string; facts?: Fact[]; /** the seconds asked for: the reading is fitted to them (narrated-core.ts → readingTempo) */ secs?: number };
const line = (v: unknown, max: number): string => String(typeof v === "string" ? v : "").replace(/\s+/g, " ").trim().slice(0, max);
/** the formats that cut fast (film-length.ts → QUICK_SECONDS_EACH) */
export const tellQuick = (t: { format?: string } | string | null | undefined): boolean => ["facts", "countdown", "motivation"].includes(typeof t === "string" ? t : t?.format || "");
export function factsIn(raw: unknown, max = 16): Fact[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((x) => ({ fact: line((x as Fact)?.fact, 340), source: line((x as Fact)?.source, 80), url: line((x as Fact)?.url, 500) }))
    .filter((f) => f.fact.length > 8 && /^https?:\/\/[^\s]+$/i.test(f.url)).slice(0, max);
}
export function tellIn(raw: unknown): Tell | null {
  let v = raw;
  if (typeof v === "string") { try { v = JSON.parse(v); } catch { return null; } }
  const f = tellFormat((v as Tell)?.format);
  if (!f) return null;
  const facts = f.truth ? factsIn((v as Tell).facts) : [];
  const idea = line((v as Tell).idea, 400);
  const secs = Math.round(Number((v as Tell).secs)) || 0;
  return { format: f.key, ...(idea ? { idea } : {}), ...(facts.length ? { facts } : {}), ...(secs >= 8 && secs <= 300 ? { secs } : {}) };
}
/** the Archive's name for a film: its format's, when it has one */
export const tellTitle = (tell: unknown): string | null => tellFormat((tell as Tell | null)?.format)?.title || null;

/* THE HAND-OFF: what was chosen on /web/narrated, carried to the film page in this TAB's sessionStorage — never the address, which
 * says only `tell=1`. Read once, good for ten minutes (idea-route.ts → the same rule). */
export const TELL_HANDOFF_KEY = "mm-tell-handoff-v1";
const TELL_HANDOFF_MS = 10 * 60_000;
export type TellOrder = { tell: Tell; idea: string; hero: string; still: boolean; engine: string; narrator: string; secs: number; aspect: "9:16" | "16:9" | "1:1"; captions: "off" | "bold" | "highlight" | "subtitles" };
export const packTell = (o: TellOrder, now: number): string => JSON.stringify({ ...o, at: now });
export function readTell(raw: string | null, now: number): TellOrder | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as TellOrder & { at?: unknown };
    const at = Number(v.at);
    const tell = tellIn(v.tell);
    const idea = line(v.idea, 400);
    if (!tell || !idea || !Number.isFinite(at) || at > now + 60_000 || now - at > TELL_HANDOFF_MS) return null;
    const f = tellFormat(tell.format)!;
    const hero = f.key === "story" && STORY_MOODS.some((m) => m.hero === v.hero) ? v.hero : f.hero;
    return {
      tell, idea, hero, still: v.still === true, engine: line(v.engine, 40), narrator: line(v.narrator, 80) || f.narrator,
      secs: Math.max(8, Math.min(300, Math.round(Number(v.secs)) || 30)),
      aspect: v.aspect === "16:9" || v.aspect === "1:1" ? v.aspect : "9:16",
      captions: v.captions === "bold" || v.captions === "highlight" || v.captions === "subtitles" ? v.captions : "off",
    };
  } catch { return null; }
}
/** VIDEO's two qualities, as the story engines are named (film-engine-costs.ts → STORY_ENGINES): 720p the standard, 1080p the upgrade
 *  (the owner's yes, 2026-12-22). What each costs a second is that file's rate, never typed here. */
export const TELL_ENGINES = { hd: "story:kling4@720p", full: "story:kling4@1080p" } as const;
