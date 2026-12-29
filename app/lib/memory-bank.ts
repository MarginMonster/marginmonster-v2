/* THE MEMORY BANK — "Remember that time…" (the owner, 2026-12-29: "It will basically prompt you to describe a memory and who
 * who in it, then build it through ai and custom cast creation. Like a memory bank, inside easymode" — and: "Could even
 * potentially help dementia and memory patients"). A memory is TOLD here and kept; it is FILMED by the Movie Maker: the
 * words ride the tab to a room (idea-route.ts → the existing ten-minute, read-once handoff) and the people picked ride that
 * room's own cast memory (film-rooms.ts → ROOM_CAST_KEY). One engine, not two; nothing here writes, renders or spends.
 * Pure: what a memory may hold, and the words its film is made from. Never a medical claim, anywhere in this section. */
import { IDEA_MAX } from "./premise-rules.ts";

export const MEMORY_STORY_MIN = 12, MEMORY_STORY_MAX = 700, MEMORY_PEOPLE_MAX = 3, MEMORY_NAME_MAX = 40, MEMORY_WHO_MAX = 120;
export const MEMORY_WHEN_MAX = 40, MEMORY_PLACE_MAX = 60, MEMORY_TITLE_MAX = 60, MEMORY_KEEP_MAX = 200;
/** The room a memory is filmed in: people, a place, something that happened — a drama. */
export const MEMORY_ROOM = "drama";

/** HOW IT SHOULD LOOK: three, each a sentence the film's writer is given. */
export const MEMORY_LOOKS = [
  { key: "film", name: "Like a film", line: "Warm, clear and close", ask: "Filmed like a warm, intimate feature film: natural light, a gentle camera, real faces." },
  { key: "homevideo", name: "Like a home video", line: "A camcorder from back then", ask: "Filmed like a family home video of that time: a handheld consumer camcorder, a soft picture, nobody posing." },
  { key: "photo", name: "Like an old photo, moving", line: "Faded colour, one held moment", ask: "Filmed like an old family photograph come alive: faded colour, soft grain, one held moment that gently moves." },
] as const;
export type MemoryLook = (typeof MEMORY_LOOKS)[number]["key"];
export const memoryLook = (v: unknown): MemoryLook => (MEMORY_LOOKS.some((l) => l.key === v) ? (v as MemoryLook) : "film");

/** Somebody who was there: a name, who they are in a few words, and — where the member picked one of their own cast — that
 *  cast member's id (the film is made with THEIR face; nobody's likeness is invented from a name). */
export type MemoryPerson = { name: string; who: string; castId?: string; castName?: string };
export type MemoryIn = { title: string; story: string; people: MemoryPerson[]; whenText: string; place: string; look: MemoryLook };
export type MemoryRow = MemoryIn & { id: string; createdAt: string };

const one = (v: unknown, max: number): string => String(typeof v === "string" ? v : "").replace(/\s+/g, " ").trim().slice(0, max);

/** A few words for the card, from the telling itself: its first sentence, cut at a word. */
export function memoryTitle(story: string): string {
  const s = one(story, MEMORY_STORY_MAX);
  // (its first sentence — or its first two, where the first is only a word or two: "Oh no.", "1987.")
  const one1 = /^(.*?[.!?…])(\s|$)/.exec(s)?.[1] || s, two = /^(.*?[.!?…]\s+.*?[.!?…])(\s|$)/.exec(s)?.[1] || s;
  const first = (one1.length < 18 ? two : one1).replace(/[.!?…]+$/, "").trim();
  if (first.length <= MEMORY_TITLE_MAX) return first;
  const cut = first.slice(0, MEMORY_TITLE_MAX - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ") > 20 ? cut.lastIndexOf(" ") : cut.length).replace(/[,;:\-–—]+$/, "").trim()}…`;
}

/** What somebody sent, made safe to keep: or why it cannot be kept (said to them through t()). */
export function cleanMemory(raw: unknown): { ok: true; memory: MemoryIn } | { ok: false; error: string } {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const story = one(r.story, MEMORY_STORY_MAX);
  if (story.length < MEMORY_STORY_MIN) return { ok: false, error: "Tell us a little more about what happened." };
  const seen = new Set<string>();
  const people = (Array.isArray(r.people) ? r.people : []).map((p) => {
    const q = (p && typeof p === "object" ? p : {}) as Record<string, unknown>;
    const castId = one(q.castId, 120), castName = castId ? one(q.castName, MEMORY_NAME_MAX) : "";
    return { name: one(q.name, MEMORY_NAME_MAX), who: one(q.who, MEMORY_WHO_MAX), ...(castId ? { castId } : {}), ...(castName ? { castName } : {}) };
  }).filter((p) => { const k = p.name.toLowerCase(); if (!p.name || seen.has(k)) return false; seen.add(k); return true; }).slice(0, MEMORY_PEOPLE_MAX);
  return { ok: true, memory: { title: one(r.title, MEMORY_TITLE_MAX) || memoryTitle(story), story, people, whenText: one(r.whenText, MEMORY_WHEN_MAX), place: one(r.place, MEMORY_PLACE_MAX), look: memoryLook(r.look) } };
}

/** The people line of the film's words: everyone named, with who they are where it was said — and WHO PLAYS THEM, by the
 *  cast member's own name: the Movie Maker keeps a cast it was not handed by hand only when the idea names them (web.film.tsx
 *  → saidOurs; proven live 2026-12-29: unnamed, the two standing in the room gave way to the people the telling described). */
const peopleLine = (people: readonly MemoryPerson[]): string =>
  people.length ? `Who was there: ${people.map((p) => `${p.name}${p.castId && p.castName ? `, played by ${p.castName}` : ""}${p.who ? ` (${p.who})` : ""}`).join("; ")}.` : "";

/** THE WORDS THE FILM IS MADE FROM — what lands in the room's own idea box, to be read and changed before anything is
 *  written. The telling stays the member's, word for word; around it: when and where, who was there, how it should look,
 *  and the one rule of a memory — nothing is added that was not told. Never longer than a room's idea may be. */
export function memoryIdea(m: MemoryIn): string {
  const look = MEMORY_LOOKS.find((l) => l.key === m.look) || MEMORY_LOOKS[0];
  const when = m.whenText && m.place ? `${m.whenText}, ${m.place}.` : m.whenText ? `${m.whenText}.` : m.place ? `${m.place}.` : "";
  const era = m.whenText ? "Clothes, cars and rooms belong to that time." : "";
  const tail = [peopleLine(m.people), look.ask, era, "A true memory, shown gently and faithfully: nothing happens that was not told."].filter(Boolean).join(" ");
  const head = `Remember that time: ${when ? `${when} ` : ""}`;
  const room = Math.max(MEMORY_STORY_MIN, IDEA_MAX - head.length - tail.length - 1);
  const story = m.story.length <= room ? m.story : `${m.story.slice(0, room - 1).replace(/\s+\S*$/, "")}…`;
  return `${head}${story} ${tail}`.slice(0, IDEA_MAX);
}

/** The cast picked for it, as the room keeps a cast: their ids, in the order they were named. */
export const memoryCastIds = (m: Pick<MemoryIn, "people">): string[] => [...new Set(m.people.map((p) => p.castId || "").filter(Boolean))].slice(0, MEMORY_PEOPLE_MAX);

/** IS THIS FILM THAT MEMORY'S? A film keeps the words it was made from (Asset.bodyJson → prompt, as JSON text): it is the memory's
 *  when those words still hold the start of the telling. Changed past that in the room, it is simply a film in the Archive. */
export function filmIsOfMemory(bodyJson: string | null | undefined, m: Pick<MemoryIn, "story">): boolean {
  const mark = one(m.story, 56);
  if (mark.length < MEMORY_STORY_MIN || !bodyJson) return false;
  return bodyJson.includes(JSON.stringify(mark).slice(1, -1));
}
