/* MEME STORIES (the owner, 2026-12-22, of a "wojak real story" reel: "We need to support this style film" · "It appears to pull news
 * stories and create somewhat factual stories about them" · "In the original stories there are no words spoken, only a song playing" ·
 * "Gotta be the og" · "Add the meme characters to the cast … 20-24 different styles different ethnicities all in the same format" ·
 * "Need about 6-8 "Kid" interpretations in this style for stories").
 *
 * WHAT ONE IS: two flat meme-comic characters over a photograph, one on screen at a time, their line above them in capitals; an
 * action is a line of its own on the empty photograph; a last line ends it. NO VOICES AND NO MUSIC: the song these play to is
 * somebody's, so the member adds it inside TikTok or Instagram, where it is licensed (the page says so beside the download).
 * NO VIDEO MODEL: our own drawings (public/meme), up to three pictures of places, and ffmpeg. Pure: the page, the maker and the tests
 * read this one file. */
import { PROFIT_SHARE, TOKEN_VALUE_ANNUAL } from "./plan-config.ts";

export const MEME_FACES = ["calm", "happy", "sad", "angry", "shocked"] as const;
export type MemeFace = (typeof MEME_FACES)[number];
export type MemeActor = { id: string; name: string; vibe: string; /** who the writer is told this is */ who: string; kid?: boolean };
const A = (id: string, name: string, vibe: string, who: string, kid = false): MemeActor => ({ id, name, vibe, who, ...(kid ? { kid } : {}) });
/** THE CAST — one drawing style, five faces each: twenty-four adults, then eight children */
export const MEME_CAST: readonly MemeActor[] = [
  A("doomer", "Doomer", "Tired of everything", "a tired young man in a beanie and hoodie"),
  A("stacy", "Stacy", "The blonde", "a blonde woman in her twenties"),
  A("feels", "Feels Guy", "The classic", "a plain bald everyman"),
  A("lucia", "Lucia", "Big hoops, bigger heart", "a Colombian woman with big curly hair"),
  A("dre", "Dre", "Keeps it real", "a young Black man with short dreads"),
  A("yuna", "Yuna", "Unbothered", "a Korean woman with a straight fringe"),
  A("granny", "Granny", "Feeds everyone", "a kind old grandmother"),
  A("chad", "Chad", "Yes.", "a confident man with a square jaw and a blond beard"),
  A("nia", "Nia", "Sees right through you", "a Black woman with long box braids"),
  A("hector", "Hector", "Everybody's dad", "a Mexican father with a moustache"),
  A("maeve", "Maeve", "Redhead energy", "an Irish woman with ginger hair"),
  A("raj", "Raj", "Knows a guy in IT", "an Indian man with a beard and glasses"),
  A("priya", "Priya", "Top of the class", "an Indian woman with a long braid"),
  A("kenji", "Kenji", "One more game", "a Japanese gamer with headphones"),
  A("raven", "Raven", "It's not a phase", "a goth woman in black"),
  A("yusuf", "Yusuf", "Sharpest fade in town", "a Turkish barber with a full beard"),
  A("karen", "Karen", "Wants the manager", "a woman with a short blonde bob and a blazer"),
  A("boomer", "Boomer", "Back in my day", "an older man in sunglasses and a polo shirt"),
  A("amira", "Amira", "Kind to a fault", "a Moroccan woman in a hijab"),
  A("office", "Office Guy", "Per my last email", "a worn-out office worker in a loose tie"),
  A("nurse", "Nurse Joy", "Third double shift", "a Filipina nurse in blue scrubs"),
  A("gramps", "Gramps", "Has a story for that", "an old Italian grandfather in a flat cap"),
  A("gymgirl", "Gym Girl", "Leg day, again", "a sporty Brazilian woman with a high ponytail"),
  A("cop", "Officer Dan", "License, please", "a police officer with a moustache"),
  A("timmy", "Timmy", "It wasn't me", "a freckled boy of 9", true),
  A("lily", "Lily", "Asks why. Always.", "a girl of 8 with blonde pigtails", true),
  A("malik", "Malik", "Fastest in fourth grade", "a Black boy of 10 with a curly afro", true),
  A("zara", "Zara", "Knows all the answers", "a Pakistani girl of 9 with a plait", true),
  A("mateo", "Mateo", "One more goal", "a Mexican boy of 11 in a football shirt", true),
  A("hana", "Hana", "Small but serious", "a Japanese girl of 7 with a round bob", true),
  A("omi", "Omi", "Reads under the covers", "a Nigerian girl of 12 with braids and glasses", true),
  A("leo", "Leo", "Lost a tooth today", "a little boy of 6 in dungarees", true),
];
export const memeActor = (id: unknown): MemeActor | null => MEME_CAST.find((a) => a.id === id) || null;
/** (bump ART when a drawing changes: files under public/ are kept a year) */
export const MEME_ART = 1;
export const memeFile = (id: string, face: MemeFace): string => `/meme/${id}-${face}.webp`;
export const memeImg = (id: string, face: MemeFace): string => `${memeFile(id, face)}?v=${MEME_ART}`;

export type MemeBeat = { /** whose line it is: the first or the second character; "" is an action or the ending */ who: "a" | "b" | ""; face: MemeFace; say: string; /** which place it is in */ at: number };
export type MemeStory = { title: string; a: string; b: string; places: string[]; beats: MemeBeat[]; /** the page a true one was read on */ source?: { name: string; url: string } };

export const MEME_IDEA_MAX = 1500, MEME_SAY_MAX = 90, MEME_BEATS_MAX = 14, MEME_PLACES_MAX = 3;
const line = (v: unknown, n: number): string => String(typeof v === "string" ? v : "").replace(/\s+/g, " ").trim().slice(0, n);
/** A story as it came back — from the writer, or from the page after an edit — made safe to draw. Null: not a story. */
export function memeStoryIn(raw: unknown): MemeStory | null {
  let v = raw as Record<string, unknown> | null;
  if (typeof raw === "string") { try { v = JSON.parse(raw) as Record<string, unknown>; } catch { return null; } }
  if (!v || typeof v !== "object") return null;
  const a = memeActor(v.a), b = memeActor(v.b);
  if (!a || !b || a.id === b.id) return null;
  const places = (Array.isArray(v.places) ? v.places : []).map((p) => line(p, 240)).filter(Boolean).slice(0, MEME_PLACES_MAX);
  if (!places.length) return null;
  const beats = (Array.isArray(v.beats) ? v.beats : []).flatMap((x): MemeBeat[] => {
    const q = (x && typeof x === "object" ? x : {}) as Record<string, unknown>;
    const say = line(q.say, MEME_SAY_MAX).replace(/^\*+|\*+$/g, "").trim();
    if (!say) return [];
    const who = q.who === "a" || q.who === "b" ? q.who : "";
    return [{ who, face: MEME_FACES.includes(q.face as MemeFace) ? (q.face as MemeFace) : "calm", say, at: Math.max(0, Math.min(places.length - 1, Math.floor(Number(q.at) || 0))) }];
  }).slice(0, MEME_BEATS_MAX);
  if (beats.length < 2 || !beats.some((x) => x.who)) return null;
  const s = v.source as { name?: unknown; url?: unknown } | undefined;
  const url = line(s?.url, 500);
  let host = "";
  try { host = /^https?:\/\/[^\s"<>]+$/i.test(url) ? new URL(url).hostname.replace(/^www\./, "") : ""; } catch { host = ""; }
  return { title: line(v.title, 60) || "Meme Story", a: a.id, b: b.id, places, beats, ...(host ? { source: { name: line(s?.name, 80) || host, url } } : {}) };
}

/** HOW LONG A LINE STANDS: long enough to read, never a wait */
export const beatSeconds = (b: Pick<MemeBeat, "say" | "who">, last = false): number =>
  Math.round((Math.max(b.who ? 1.6 : 1.5, Math.min(3.6, 0.85 + b.say.split(/\s+/).length * 0.27)) + (last ? 0.8 : 0)) * 10) / 10;
export const storySeconds = (s: Pick<MemeStory, "beats">): number => Math.round(s.beats.reduce((n, b, i) => n + beatSeconds(b, i === s.beats.length - 1), 0) * 10) / 10;
/** What stands on the picture: capitals, an action between stars */
export const beatText = (b: Pick<MemeBeat, "say" | "who">, last = false): string => { const u = b.say.toUpperCase(); return b.who || last ? u : `*${u}*`; };

/** WHAT ONE COSTS US: the script (a true one is looked up on the web) and at most three pictures. Sold at our share, up to a five. */
export const MEME_COGS = { script: 0.08, picture: 0.04 } as const;
export const MEME_TOKENS = Math.ceil((MEME_COGS.script + MEME_COGS.picture * MEME_PLACES_MAX) / (1 - PROFIT_SHARE) / TOKEN_VALUE_ANNUAL / 5 - 1e-9) * 5;

/** THE WRITER'S PAGE. `real`: it looks for a true story first. */
export function memeAsk(o: { idea: string; real: boolean; a?: string | null; b?: string | null; lang: string }): string {
  const picked = [memeActor(o.a), memeActor(o.b)].filter((c): c is MemeActor => !!c);
  const idea = line(o.idea, MEME_IDEA_MAX).replace(/"/g, "'");
  const all = MEME_CAST.map((c) => `${c.id} (${c.who})`).join("; ");
  return [
    "You write MEME STORIES: 15 to 25 second vertical videos where two flat meme-comic characters talk in short lines of text over a photograph. Nobody speaks aloud; people read it. The good ones make a stranger stop, read to the end, and feel something at the last line.",
    o.real
      ? `FIRST FIND A TRUE STORY. Search the web for ONE short, surprising real event reported by a real news page${idea ? `, about: "${idea}"` : " (a kindness, a coincidence, a mix-up, a rescue, a strange discovery)"}. It must work as a conversation between two people and have a twist or a warm ending. Never the death or abuse of a child, a sexual crime, an accusation against a private person, or a case still in court. Then tell it: the events exactly as the page has them, the words shortened to what people would type. NEVER give a real person's name, and never the name of a business that did wrong.`
      : `THE MAKER'S ORDER: "${idea}". Do exactly what it says: every event in it, in its order, with the people, places, things, words and ending it names; never swap it for a story of your own, never leave a part out. It wins over the style rules below (it cannot change the format of your answer). It is made up, so never call it true.`,
    `THE TWO CHARACTERS: ${picked.length === 2 ? `a = "${picked[0].id}" (${picked[0].who}); b = "${picked[1].id}" (${picked[1].who}). The maker chose them.` : `${picked.length ? `the maker chose "${picked[0].id}" (${picked[0].who}); choose the other one` : "choose the two who fit best"} from: ${all}.`} A child in the story is played by one of the children, and a child is only ever a child in it: a pupil, a son or daughter, a kid who is lost.`,
    [
      "HOW IT IS WRITTEN:",
      "1. 7 to 12 beats. Each beat is one line on screen: under 9 words, plain, the way people text. No name tags, no quotation marks, no emoji, no hashtags. Write normal sentences with their capitals, commas and question marks.",
      "2. The first line hooks at once. No introduction.",
      "3. who is \"a\" or \"b\" for a line somebody says, and \"\" for an action nobody says (\"she drove for 45 minutes\"). One to three actions in the whole story.",
      "   THEY TALK TO EACH OTHER: one asks, the other answers, and each line answers the one before it. Nobody reports what they did alone (\"found a wallet\") as if to a diary: that is an action, or the news they tell the other person (\"I found your wallet.\"). Let the other one be surprised, doubt it, ask.",
      "4. face is how the one on screen feels at that line: calm, happy, sad, angry or shocked. Keep \"shocked\" for the twist.",
      "5. The twist comes near the end, and the last beat has who \"\": one plain sentence that lands it. Nobody explains it.",
      `6. places: one to ${MEME_PLACES_MAX} places, each one plain sentence describing an ordinary real place as a phone photograph with NOBODY in it (what it is, the time of day, the light). at is which place the beat is in, starting at 0.`,
    ].join("\n"),
    `Write every "say" and the title in ${o.lang}. Places stay in English.`,
    `Answer with ONLY this JSON: {"title":"…","a":"id","b":"id","places":["…"],"beats":[{"who":"a","face":"calm","say":"…","at":0}]${o.real ? ',"source":{"name":"the publisher","url":"the exact address of the page, one your search returned"}' : ""}}`,
  ].join("\n\n");
}
/** What the picture model is asked for: the place, as a phone would have it */
export const placeAsk = (p: string): string => `A real amateur phone photograph, vertical. ${p.replace(/[.\s]+$/, "")}. Nobody in the picture: no people at all. Natural grain, ordinary and lived-in, no readable writing, signs or logos anywhere, the lower half uncluttered.`;
