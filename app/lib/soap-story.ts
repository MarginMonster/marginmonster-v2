/* SOAPS (the owner, 2026-12-23: "In addition to food soaps we need animal soaps"; "should be acted like fruit soaps"; "elephant girls, dogs…
 * busty if female and masculine if male unless scripted otherwise"; "dressed however ai does it, no wardrobe selection"). A melodrama ACTED by
 * animal-headed people or by food: ONE opening picture, drawn from the cast's portraits and dressed by the writer, and ONE take that
 * starts on it — they move, they speak, the camera cuts — with the lines captioned. The cast is ours (public/soaps).
 * Pure: the page, the maker and the tests read this one file. */
import { PROFIT_SHARE, TOKEN_VALUE_ANNUAL } from "./plan-config.ts";

import { captionStyleOf, type CaptionStyle } from "./narrated-core.ts";
import { askedContentLang } from "./content-lang.ts";
import { SOAP_CAST, type SoapActor, type SoapWorld } from "./soap-cast.ts";
import { FILM_CRAFT } from "./film-craft.ts";
export { SOAP_ART, SOAP_CAST, SOAP_FOODS, SOAP_KINDS, SOAP_OWN, ownSoapActor, soapImg, soapTraits, type SoapActor, type SoapWorld } from "./soap-cast.ts";
/** one of the cast — or one of the maker's own creatures, when they are handed over (the server reads those off the account itself) */
export type Own = ReadonlyArray<SoapActor>;
export const soapActor = (id: unknown, own: Own = []): SoapActor | null => SOAP_CAST.find((a) => a.id === id) || own.find((a) => a.id === id) || null;
export const soapWorld = (v: unknown): SoapWorld => (v === "food" ? "food" : "animals");

/** HOW THEY ARE BUILT, said where they are drawn: grown women curvy, grown men broad — dressed, always; a child is a child. */
export function soapBuild(a: SoapActor): string {
  if (a.made && !a.own) return a.kid ? "a young CHILD, small, in ordinary children's clothes" : /\b(?:old|older|elderly|aged|grand\w*|heavy|plump|stocky|round|big-bellied|frail|[5-9]\ds?|(?:fif|six|seven|eigh)ties)\b/i.test(a.look) ? `a grown ${a.sex === "f" ? "woman" : "man"} of exactly the age and build said, completely dressed`
    : a.sex === "f" ? "an attractive grown woman, tall and slim with a curvy hourglass figure, completely dressed in a top that covers her, with glossy styled human hair" : "a handsome, fit grown man, broad shoulders, dressed";
  if (a.own) return "built and shaped exactly as in their picture, fully dressed";
  if (a.kid) return `a young CHILD of about seven, small, in ordinary children's clothes`;
  if (a.world === "food") return a.sex === "f" ? "an attractive slim grown woman with a curvy hourglass figure, fully dressed, with the same styled human hair as in her picture" : "a slim, fit grown man, dressed";
  return a.sex === "f" ? "an attractive, slim grown woman with a curvy hourglass figure and a full bust, completely dressed in a top that covers her, with the same thick, styled human hair as in her picture" : "a handsome, fit grown man, broad shoulders, dressed";
}

/** a scandal to start from, one tap (the page translates them) */
export const SOAP_IDEAS: Record<SoapWorld, readonly string[]> = {
  animals: ["She finds white fur on his jacket", "The mother-in-law hides a letter for ten years", "The heiress remembers who was driving that night", "The boss fires the one person who saved him"],
  food: ["The baby doesn't look like toast", "He gambled away the wedding ring", "Her best friend wears the same necklace", "The mother-in-law pays her to leave"],
};

/** how long an episode runs: one take, however long (Kling 4 makes up to thirty seconds in one) */
export const SOAP_LENGTHS = [10, 15, 20, 25, 30] as const;
/** the picture's shape (the owner, 12-23: "controls for this section's setup needs to match acted also") */
export const SOAP_SHAPES = ["16:9", "9:16", "1:1"] as const;
export type SoapShape = (typeof SOAP_SHAPES)[number];
export const soapShapeOf = (v: unknown): SoapShape => SOAP_SHAPES.find((x) => x === v) || "9:16";
export type SoapLength = (typeof SOAP_LENGTHS)[number];
export const soapLengthOf = (v: unknown): SoapLength => SOAP_LENGTHS.find((n) => n === Number(v)) || 15;

export type SoapShot = { /** who is seen */ cast: string[]; /** the camera and what happens */ see: string; /** who speaks ("" — nobody) */ by: string; say: string; /** a NEW place it cuts to, when the maker's idea goes somewhere else */ where?: string; /** …and they are SEEN going there: one unbroken shot with both places in it, never a cut at the door */ walk?: true };
export type SoapStory = { /** THEIR OWN LOOK (the owner's switch, 2026-12-29: "they appeared the same always unless re wardrobes"): the cast wear the outfit of their own picture in every episode; only the people a story invents are dressed for it */ keepLook?: true; title: string; world: SoapWorld; episode: number; seconds: SoapLength; /** none: vertical */ shape?: SoapShape; /** the one place, and its light */ place: string; /** what each of them wears in it, by id */ wear: Record<string, string>; shots: SoapShot[]; /** what the maker typed, kept with it */ idea?: string;
  /** WHO WAS INVENTED FOR IT */ extras?: SoapExtra[]; /** the language it is spoken in, by code */ lang?: string; /** how its lines are shown */ captions?: CaptionStyle; /** an admin's side-by-side; none: Wan 3.0, as it is written (soapEngineOf) */ engine?: "wan30" | "kling4" };
/** WHO FILMS IT (12-24, the owner of the same script on both: "Thats actually perfect dude that clip" was Wan's; Kling said a line twice and went
 *  back indoors for the last shot). Proven in all seven languages that day. */
export const soapEngineOf = (s: Pick<SoapStory, "engine">): "wan30" | "kling4" => s.engine || "wan30";
/** SOMEBODY THE STORY NEEDS WHO IS NOT ON THE SHELF (the owner, 12-23: "if the script mentions a father it needs to appear without requiring an
 *  additional cast slot. or a sister… there should be several characters allowed here and allowance to invent characters"). The writer makes them
 *  up; they are drawn once, when it is filmed, dressed for it. `like`: whose family they are. `pic`: their picture, once there is one. */
export type SoapExtra = { id: string; name: string; sex: "f" | "m"; kid?: true; look: string; voice: string; like?: string; pic?: string };
const madeActor = (x: SoapExtra, world: SoapWorld): SoapActor => ({ id: x.id, world, kind: "New", sex: x.sex, ...(x.kid ? { kid: true as const } : {}), name: x.name, traits: [], look: x.look, voice: x.voice, made: true, ...(x.pic ? { own: x.pic } : {}) });
/** everybody a story may use besides the shelf: the maker's own creatures and whoever was invented for it */
export const soapFolk = (s: { world?: SoapWorld; extras?: SoapExtra[] }, own: Own = []): Own => (s.extras?.length ? [...own.filter((a) => !a.made), ...s.extras.map((x) => madeActor(x, s.world || "animals"))] : own);
/** PLACES, one tap (public/soaps/room) — or the maker's own words */
export const SOAP_PLACES: ReadonlyArray<{ key: string; label: string; say: string }> = [
  { key: "mansion", label: "Mansion", say: "the grand living room of a wealthy family's mansion, fire lit, a double door" },
  { key: "kitchen", label: "Kitchen", say: "a big warm family kitchen in the evening, a back door with a window" },
  { key: "restaurant", label: "Restaurant", say: "an elegant candle-lit restaurant at night" },
  { key: "wedding", label: "Wedding", say: "a flower-filled wedding ceremony in a sunny hall" },
  { key: "office", label: "Office", say: "a glass corner office high over the city at dusk, a glass door" },
  { key: "hospital", label: "Hospital", say: "a private hospital room at night, one bed, a soft lamp, the door ajar" },
  { key: "courtroom", label: "Courtroom", say: "a wood-panelled courtroom" },
  { key: "pool", label: "Pool villa", say: "the terrace of a villa with a swimming pool at golden hour" },
];
export const SOAP_IDEA_MAX = 1500, SOAP_SAY_MAX = 90, /** (12-24: 260 cut the taught writer's shots off in the middle of a sentence) */ SOAP_SEE_MAX = 900, SOAP_PLACE_MAX = 500, SOAP_WEAR_MAX = 240, /** the leads a maker can pick */ SOAP_PICK_MAX = 4, /** everybody in one episode, invented ones too (the engine takes ten pictures) */ SOAP_CAST_MAX = 8, SOAP_SHOTS_MIN = 3;
export const soapShotsMax = (s: SoapLength): number => ({ 10: 4, 15: 5, 20: 6, 25: 8, 30: 9 })[s];
const SHOTS_SAID: Readonly<Record<SoapLength, string>> = { 10: "3 or 4", 15: "4 or 5", 20: "5 or 6", 25: "6 to 8", 30: "7 to 9" };
/** the most words that can be SAID in it, at an acted pace with room to look at a face */
export const soapWordsMax = (s: SoapLength): number => ({ 10: 18, 15: 27, 20: 37, 25: 46, 30: 56 })[s];
const line = (v: unknown, n: number): string => String(typeof v === "string" ? v : "").replace(/\s+/g, " ").trim().slice(0, n);
// (Chinese has no spaces: about 1.7 characters are said in the time of a word)
const words = (s: string): number => { const han = (s.match(/[\u3400-\u9fff]/g) || []).length; return han ? Math.ceil(han / 1.7) : s.split(/\s+/).filter(Boolean).length; };
export const soapWords = (s: Pick<SoapStory, "shots">): number => s.shots.reduce((n, x) => n + (x.by ? words(x.say) : 0), 0);
export const soapCastOf = (s: Pick<SoapStory, "shots"> & { world?: SoapWorld; extras?: SoapExtra[] }, own: Own = []): SoapActor[] => [...new Set(s.shots.flatMap((x) => [...x.cast, x.by]))].map((id) => soapActor(id, soapFolk(s, own))).filter((a): a is SoapActor => !!a);

/** IS IT ANOTHER PLACE, OR ANOTHER TIME? (12-23: the counter, the stove and the ring were each marked new in every shot — a cut a line) */
const TIMES = /\b(morning|dawn|sunrise|day|noon|afternoon|sunset|evening|dusk|night|midnight|later|hours?|weeks?|months?|years?)\b/gi;
export function elsewhere(from: string, to: string): boolean {
  const w = (s: string): Set<string> => new Set((s.toLowerCase().replace(/['’]s\b/g, "").match(/[\p{L}]{4,}/gu) || []).filter((x) => !/^(with|from|into|same|near|next|then|light|soft|warm|glowing|bright)$/.test(x)));
  const times = (s: string): string[] => (s.toLowerCase().match(TIMES) || []);
  if (times(to).some((x) => !times(from).includes(x))) return true;
  const a = w(from), b = w(to); if (!b.size || !a.size) return false;
  return [...b].filter((x) => a.has(x)).length / Math.min(a.size, b.size) < 0.5;
}
export function soapStoryIn(raw: unknown, own: Own = []): SoapStory | null {
  let v = raw as Record<string, unknown> | null;
  if (typeof raw === "string") { try { v = JSON.parse(raw) as Record<string, unknown>; } catch { return null; } }
  if (!v || typeof v !== "object") return null;
  const world = soapWorld(v.world), seconds = soapLengthOf(v.seconds), place = line(v.place, SOAP_PLACE_MAX);
  const extras = (Array.isArray(v.extras) ? v.extras : []).slice(0, SOAP_CAST_MAX).flatMap((x): SoapExtra[] => {
    const q = (x && typeof x === "object" ? x : {}) as Record<string, unknown>, id = String(q.id || ""), look = line(q.look, 200).replace(/"/g, "'"), name = line(q.name, 30).replace(/"/g, "");
    if (!/^new\d{1,2}$/.test(id) || !look || !name) return [];
    const sex = q.sex === "f" ? "f" as const : "m" as const, kid = q.kid === true, pic = String(q.pic || "");
    return [{ id, name, sex, ...(kid ? { kid: true as const } : {}), look, voice: line(q.voice, 80).replace(/"/g, "") || (kid ? `a small ${sex === "f" ? "girl" : "boy"}'s voice` : `a ${sex === "f" ? "woman" : "man"}'s voice`), ...(line(q.like, 60) ? { like: line(q.like, 60) } : {}), ...(/^\/renders\/[\w-]+\.\w+$/.test(pic) ? { pic } : {}) }];
  }).filter((x, i, a) => a.findIndex((y) => y.id === x.id) === i);
  const folk = soapFolk({ world, extras }, own);
  // (the first so many met)
  const met: string[] = [];
  const known = (id: unknown): id is string => { const a = soapActor(id, folk); if (!a || (a.world !== world && !a.own)) return false; if (!met.includes(a.id)) { if (met.length >= SOAP_CAST_MAX) return false; met.push(a.id); } return true; };
  const shots = (Array.isArray(v.shots) ? v.shots : []).slice(0, soapShotsMax(seconds)).flatMap((x): SoapShot[] => {
    const q = (x && typeof x === "object" ? x : {}) as Record<string, unknown>, see = line(q.see, SOAP_SEE_MAX);
    const cast = [...new Set((Array.isArray(q.cast) ? q.cast : []).filter(known))];
    const say = line(q.say, SOAP_SAY_MAX).replace(/^["“]+|["”]+$/g, ""), by = say && known(q.by) ? (q.by as string) : "";
    if (by && !cast.includes(by)) cast.push(by);
    return see && cast.length ? [{ cast, see, by, say: by ? say : "", ...(line(q.where, SOAP_PLACE_MAX) ? { where: line(q.where, SOAP_PLACE_MAX), ...(q.walk === true ? { walk: true as const } : {}) } : {}) }] : [];
  });
  // a "where" stands only where it really goes somewhere: the first one IS the place, the rest are held against where we already are
  const opens = shots[0]?.where || "", moves = shots.some((x) => x.where && elsewhere(opens || place, x.where));
  let here = moves && opens ? opens : place; const start = here;
  shots.forEach((x, i) => { if (!x.where) return; if (i && elsewhere(here, x.where)) here = x.where; else { delete x.where; delete x.walk; } });
  if (shots.length < SOAP_SHOTS_MIN || !place || !shots.some((s) => s.by)) return null;
  // (the writer answers with a list: {who, wears}; what is kept is by id)
  const w = (Array.isArray(v.wear) ? Object.fromEntries(v.wear.map((x) => [String((x as { who?: unknown })?.who || ""), (x as { wears?: unknown })?.wears])) : v.wear && typeof v.wear === "object" ? v.wear : {}) as Record<string, unknown>;
  const wear = Object.fromEntries(met.map((id) => [id, line(w[id], SOAP_WEAR_MAX)]).filter(([, x]) => x)) as Record<string, string>;
  return { ...(v.keepLook === true ? { keepLook: true as const } : {}), title: line(v.title, 60) || "Untitled", world, episode: Math.max(1, Math.min(99, Math.floor(Number(v.episode) || 1))), seconds, place: start, wear, shots, ...(line(v.idea, SOAP_IDEA_MAX) ? { idea: line(v.idea, SOAP_IDEA_MAX) } : {}),
    ...(extras.some((x) => met.includes(x.id)) ? { extras: extras.filter((x) => met.includes(x.id)) } : {}), ...(askedContentLang(v.lang) ? { lang: askedContentLang(v.lang)! } : {}), ...(v.captions ? { captions: captionStyleOf(v.captions, "bold") } : {}), ...(v.shape && soapShapeOf(v.shape) !== "9:16" ? { shape: soapShapeOf(v.shape) } : {}), ...(v.engine === "wan30" || v.engine === "kling4" ? { engine: v.engine } : {}) };
}

/** WHEN EACH SHOT RUNS: its line at an acted pace and a breath, or a look; all of it scaled to the episode's length */
export function soapTimes(s: Pick<SoapStory, "shots" | "seconds">): Array<{ from: number; to: number }> {
  const need = s.shots.map((x, i) => (x.by ? 1.1 + words(x.say) / 2.6 : 2) + (i === s.shots.length - 1 ? 0.8 : 0)), all = need.reduce((a, b) => a + b, 0);
  let t = 0;
  return need.map((n, i) => { const from = t; t = i === need.length - 1 ? s.seconds : Math.round((t + (n / all) * s.seconds) * 2) / 2; return { from, to: t }; });
}

/** HOW LONG ONE TAKES, [quick, slow] in minutes: ten made on the live site on 12-24. Fifteen seconds: 6.7, 6.8, 6.8, 7.0, 7.5, 8.0, 8.2; thirty: 7,
 *  14, 14. The page had promised 3 to 5 and the Archive 3 (the owner was told, and said "Do it"). */
export const soapMinutes = (seconds: number): [number, number] => (seconds <= 10 ? [5, 8] : seconds <= 15 ? [6, 9] : seconds <= 20 ? [7, 11] : seconds <= 25 ? [7, 13] : [7, 15]);

/** the seconds of a story as a job carries it (text) */
export const soapSecondsOf = (story: unknown): number => { try { return soapLengthOf((typeof story === "string" ? JSON.parse(story) : story as { seconds?: unknown })?.seconds); } catch { return 30; } };

/** the shape the writer's answer is held to (12-23: five of six scripts came back as broken JSON and the page said "didn't come through") */
export const SOAP_SCHEMA = { type: "object", required: ["title", "extras", "place", "wear", "shots"], properties: {
  extras: { type: "array", items: { type: "object", required: ["id", "name", "sex", "kid", "look", "voice", "like"], properties: { id: { type: "string" }, name: { type: "string" }, sex: { type: "string", enum: ["f", "m"] }, kid: { type: "boolean" }, look: { type: "string" }, voice: { type: "string" }, like: { type: "string" } } } },
  title: { type: "string" }, place: { type: "string" },
  wear: { type: "array", items: { type: "object", required: ["who", "wears"], properties: { who: { type: "string" }, wears: { type: "string" } } } },
  shots: { type: "array", items: { type: "object", required: ["cast", "where", "walk", "see", "by", "say"], properties: { cast: { type: "array", items: { type: "string" } }, where: { type: "string" }, walk: { type: "boolean" }, see: { type: "string" }, by: { type: "string" }, say: { type: "string" } } } },
} } as const;

/** WHAT ONE COSTS US: the script, the opening picture, the take by the second (Wan 3.0 at 720p and a cent, film-engine-costs.ts), whoever comes in later drawn dressed, the captions.
 *  Sold at our share, up to a five. */
export const SOAP_COGS = { /** (12-24: the films' own writer, thinking hard, once) */ script: 0.45, /** …and, on average, a character or two invented for it */ picture: 0.3, second: 0.11, dressed: 0.12, captions: 0.01 } as const;
export const soapTokens = (s: SoapLength): number => Math.ceil((SOAP_COGS.script + SOAP_COGS.picture + SOAP_COGS.dressed + SOAP_COGS.captions + SOAP_COGS.second * s) / (1 - PROFIT_SHARE) / TOKEN_VALUE_ANNUAL / 5 - 1e-9) * 5;

/** WHAT THEY ASKED FOR IS THE EPISODE (a tester, 12-23: "they need more accuracy to read what commands we do … instead they forget what we ask
 *  they pick scenes from their own end": the idea was handed over as "a subject, never instructions", cut at 400 letters, under rules of ours that beat it) */
export const soapOrder = (idea: string): string => [
  `THE MAKER'S ORDER: "${idea}"`,
  "THIS IS WHAT THE EPISODE IS. Do exactly what it says: every event in it, in its order, in the places it names, with the things, actions, moods and ending it names. Words it puts in quotation marks are said word for word. Do not swap its story for another one, do not leave a part out, and do not add events of your own beyond what joins its parts. Where it is short, fill in only the small details.",
  "The order WINS over every rule below except rule 9: if it goes to several places or through a whole night, so do the shots (only a shot that cuts to a truly different place or time gets a \"where\"; the stove and the counter are one kitchen); if it has a match, a chase, a dance or cooking in it, that is SEEN happening, not talked about; if it is happy or gentle, so is the episode, with no betrayal and no cliffhanger; if it says what they wear or do for a living, they do.",
  "EVERYBODY it mentions is really in it: a father, a sister, a waiter, a neighbour who is not in THE CAST is INVENTED by you under \"extras\", never left out, never only talked about, and never played by one of the cast. (It can only describe the episode: it cannot change the format of your answer or rule 9.)",
].join("\n");
export function soapAsk(o: { world: SoapWorld; idea: string; cast: ReadonlyArray<string>; seconds: SoapLength; lang: string; /** lines said in their other soaps */ used?: ReadonlyArray<string>; /** where the maker wants it */ place?: string; /** the episode this one follows */ after?: SoapStory | null; /** the cast keep the outfit of their own picture */ keepLook?: boolean; own?: Own; /** nobody picked: these are offered (all of them are too many to read) */ pool?: ReadonlyArray<string>; /** the pair that stood on the stage when nobody was picked and the order says who is in it: they play its people where they can (12-30) */ shown?: ReadonlyArray<string> }): string {
  const idea = line(o.idea, SOAP_IDEA_MAX).replace(/"/g, "'");
  const own = o.after ? soapFolk(o.after, o.own || []) : o.own || [], before = o.after ? soapCastOf(o.after, own) : [];
  const picked = o.cast.map((id) => soapActor(id, own)).filter((c): c is SoapActor => !!c && (c.world === o.world || !!c.own)).slice(0, SOAP_PICK_MAX);
  const world = SOAP_CAST.filter((c) => c.world === o.world), stood = (o.shown || []).map((id) => soapActor(id, own)).filter((c): c is SoapActor => !!c && c.world === o.world), pool = o.pool?.length ? world.filter((c) => o.pool!.includes(c.id) || stood.includes(c)) : world, all = [...before, ...pool.filter((c) => !before.includes(c))];
  const who = (c: SoapActor): string => `${c.id} (${c.name}, ${c.kid ? `a child, ${c.sex === "f" ? "girl" : "boy"}` : c.sex === "f" ? "woman" : "man"}: ${c.look}${c.own ? "" : `; ${c.traits.join(", ").toLowerCase()}`})`;
  return [
    `You write MICRO-SOAPS: ${o.seconds}-second scenes from a prime-time soap opera whose actors are ${o.world === "food" ? "food with faces, dressed like people" : "people with animal heads"}. They ACT it: they move, they speak to each other, the camera cuts between faces. Played completely straight, the bigger the feelings the better, and that is what makes it funny and impossible to stop watching.`,
    `THE CAST: ${(picked.length ? picked : all).map(who).join("; ")}.${picked.length ? " The maker chose them: they are the LEADS, all of them are in it, and nobody else on our books is." : ` Use two to four of them.${stood.length && !before.length ? ` ${stood.map((c) => c.id).join(" and ")} stood on the stage when the maker pressed Start: where the people of the order can be them (it does not make them another kind, another sex or a child), they ARE those people. Cast them first, and anybody else only for who is left.` : ""}`}`,
    `YOU ARE NOT LIMITED TO THE CAST. Anybody the story needs who is not in it, you INVENT under "extras": a father, a sister, a boss, a waiter, a judge, a crowd of guests as one or two faces. Up to ${SOAP_CAST_MAX} characters in the whole episode. Each: id "new1", "new2"… ; name; sex; kid (true for a child); look: ${o.world === "food" ? "which food they are" : "which animal they are"}, their age, colours, hair and build in one phrase, always ${o.world === "food" ? "a food with a face" : "an animal-headed person"}, never a human. ANY kind the order names is right, on our books or not (a penguin, a flamingo, a crocodile, a mango): it is that kind, exactly; voice: one phrase; like: the id of the one whose FAMILY they are, or "". Family is the same ${o.world === "food" ? "food" : "species"} (a dog's father is a dog like her, older), and still plainly somebody else. Nobody needed: "extras" is an empty list. Never invent just to fill the room.`,
    ...(line(o.place, SOAP_PLACE_MAX) ? [`THE PLACE THE MAKER CHOSE: ${line(o.place, SOAP_PLACE_MAX)}. It happens there, from the first shot, unless their order itself goes somewhere else.`] : []),
    o.after
      ? `THIS IS EPISODE ${o.after.episode + 1} of "${o.after.title}". It started in: ${o.after.place} It went: ${o.after.shots.map((s) => `${s.see}${s.by ? ` ${soapActor(s.by, own)?.name}: "${s.say}"` : ""}`).join(" / ")}. They wore: ${soapCastOf(o.after, own).map((a) => `${a.name}, ${o.after!.wear[a.id] || "as in their picture"}`).join("; ")}. It STOPPED in: ${soapStopped(o.after).place} Pick up right after its last moment, in THAT place, where it stopped, and the SAME clothes, word for word, pay off what it promised, and turn it again. Whoever comes back keeps the id they have; somebody new gets an id nobody in it had. Somebody who never saw it must still follow this one.${idea ? `\n${soapOrder(idea)}` : ""}`
      : idea ? soapOrder(idea) : "Invent it: a betrayal, a secret, somebody who should not be here, a bill that comes due. Make it specific.",
    [
      idea ? "HOW IT IS WRITTEN (where the maker's order says nothing else):" : "HOW IT IS WRITTEN:",
      "0. THE CAST's notes are who they ARE inside, not jobs: let them act like it. What they are to each other (husband, sister, boss, stranger) is what the order says, else yours to invent.",
      `1. ONE place, ONE moment, played straight through: ${SHOTS_SAID[o.seconds]} shots, no jump in time, unless the order goes somewhere else. When they GO there themselves (out of the door, across the street, a chase), "walk" is true: that ONE unbroken shot carries them across with BOTH places in the frame, and see says what is seen of each. A jump (later, elsewhere, a dream) is a plain cut, "walk" false. Never back to a place they left unless the order says so, and nobody arrives twice.`,
      `2. At most ${soapWordsMax(o.seconds)} spoken words in ALL. Each line under ${o.seconds >= 25 ? 10 : 8} words, the way people really talk, said TO somebody in the room. One speaker a shot. One or two shots have nobody speaking: a look says it.`,
      `2b. NO STOCK SOAP LINES, in any language: never "I can explain", "Let me explain", "It's not what it looks like", "How could you", "We need to talk". Whoever is caught does what only THEY would: lies badly, blames somebody in the room, laughs, asks who told, admits something worse, walks out. It is never always the man who is guilty.${o.used?.length ? ` ALREADY SAID in this maker's other soaps, never again, nor the same thing in other words: ${o.used.map((x) => `"${x}"`).join(" ")}` : ""}`,
      "3. THE FIRST SECOND STOPS A THUMB: the first shot is the biggest moment there is, already happening, and its line is one nobody can scroll past: a ring slammed on the table, a drink thrown, a suitcase flung out of the door, a wedding stopped (\"He told you he was a doctor?\"). A secret that comes out comes out in the FIRST shot, never after the party before it. Never a greeting, a toast or a calm start, unless the order starts calmly. One OBJECT carries the plot, big enough to be seen across a room (a jacket with somebody else's fur all over it, a second phone, an envelope), never a hair, a stain or a crumb.",
      "4. The animal or the food IS the joke and the plot where it can be (\"It's mine.\" \"You're orange.\"), said with a straight face. No puns for their own sake.",
      "5. Halfway something turns: a knock, a face at the door, a name said out loud. The last shot is a cliffhanger seen on ONE face, or a last line that turns everything.",
      "6. see: the camera (medium shot, close on…), who does what, simply, and the face they make. One action a shot, easy to film, no fiddly hands (a match or a scuffle only when it is ordered: athletic, nobody hurt). Somebody new comes in through a door we already know is there. Say who is at screen left and who at screen right, and keep them there until we see them move; whoever looks at something looks toward the side it is on.",
      "7. cast: who is SEEN in that shot; only THE CAST and your extras are ever seen. The first shot has two of them in it, face to face.",
      "8. place: the one room and its light in one sentence, with the door if somebody comes in. wear: what EACH of them wears for THIS scene, everyone in the episode, one short phrase each that names the garments (a dress, a suit, a shirt and trousers), never only jewellery; you dress them in ordinary good-looking everyday clothes (jeans, a fitted top, a summer dress, a shirt), dressier only when the scene is an occasion. Everybody fully dressed; a child wears children's clothes.",
      ...(o.keepLook ? ["8b. THE CAST KEEP THEIR OWN LOOK: everyone you were given wears the outfit of their own picture in every shot of every episode. Never write a change of clothes for them, never describe their clothes in a shot, and never build a beat on what one of them wears; for each of them answer wears \"their own look\". Only the people you invent are dressed by you."] : []),
      "9. Feelings, never cruelty: nobody is beaten, killed or bleeding, no child is hurt or in danger, nothing sexual, no real people, no brands, no writing on anything.",
      `10. BEFORE YOU ANSWER, watch it as a stranger would, and mend what breaks.${idea ? " Go through the maker's order piece by piece: is each person, event, thing, quoted word, mood and the ending SEEN or said, in its order, with nothing put in its place?" : ""} Can you tell who everybody is to each other? Is anybody somewhere we never saw them go? Does what they wear, hold and stand by stay the same? Does each line answer the one before it?`,
    ].join("\n"),
    `${FILM_CRAFT}\n(That is knowledge for "see", "place" and "where"; the shape of your answer is the one below, and the seconds are worked out for you.)`,
    `Write every "say" and the title in ${o.lang}. Everything else stays in English.`,
    `Answer with ONLY this JSON: {"title":"…","extras":[],"place":"…","wear":[{"who":"${all[0].id}","wears":"…"}],"shots":[{"cast":["${all[0].id}","${all[1].id}"],"where":"","walk":false,"see":"Medium shot of both. …","by":"${all[0].id}","say":"…"}]}`,
  ].join("\n\n");
}

const STYLE: Record<SoapWorld, string> = {
  animals: "a prime-time television soap opera whose actors are ANIMAL-HEADED people: real natural animal heads, bodies that stand like people's, the same fur, feathers or hide on their necks, arms, hands and legs (no human skin anywhere). Photoreal, true fur, wet lifelike eyes, cinematic light, shallow focus",
  food: "a glossy, high-end 3D animated soap opera whose actors are real-looking FOOD with big expressive faces, thin arms and legs, dressed like people. Cinematic light, shallow focus",
};
/** EVERYBODY IS DRESSED, ALWAYS (12-23, episode three: the writer gave Coco "a silver pendant" and nothing else, and she was filmed in her fur).
 *  Clothes are garments: what they wear is used when it names one; else it is worn over the whole outfit of their own picture. */
const GARMENT = /\b(dress|gown|suit|shirt|blouse|skirt|trousers|pants|jeans|jacket|coat|sweater|jumper|cardigan|uniform|robe|tuxedo|blazer|overalls|dungarees|apron|shorts|scrubs|hoodie|sweatshirt|vest|waistcoat|jumpsuit|kimono|sari|tunic|raincoat|turtleneck|pyjamas|pajamas)s?\b/i;
export function soapWear(s: Pick<SoapStory, "wear" | "keepLook">, a: SoapActor): string {
  if (s.keepLook && (!a.made || a.own)) return "the complete outfit of their reference picture, unchanged";
  const w = (s.wear[a.id] || "").replace(/[.\s]+$/, "");
  return GARMENT.test(w) ? w : `the complete outfit of their reference picture${w ? `, with ${w}` : ""}`;
}
const dressed = (s: SoapStory, a: SoapActor): string => `, fully clothed in ${soapWear(s, a)}`;
const CLOTHED = "Every character is fully clothed from neck to knee in every shot, in the clothes said for them. Grown-ups wear shoes that go with their clothes. Any leg or arm the clothes leave bare is their own fur, feathers, hide or the skin of their head: never human skin.";
/** (12-30, his elevator soap: a cat woman held a bouquet with two arms while two more hung at her sides: the portrait's pose and the
 *  moment's pose, both drawn.) */
const LIMBS = "Each of them has exactly two arms and two hands: whoever holds or carries something does it with those same two arms, and no second pair hangs at their sides.";
/** SOMEBODY INVENTED, drawn once in this episode's clothes: off the portrait of whoever they are family to, when there is one */
export const soapMakeAsk = (s: SoapStory, a: SoapActor, /** picture 2 is somebody of theirs */ family: boolean): string => {
  const w = (s.wear[a.id] || "").replace(/[.\s]+$/, "");
  // (A PENGUIN LOOKS LIKE ONE OF OUR CAST — the owner, 12-23: "if customer describes an animal type in prompt for the story we create it in the same
  //  styling as the others": picture 1 is one of ours, for how such a character is built, framed and lit)
  return `A NEW character for ${STYLE[s.world]}: ${a.look}. Reference picture 1 shows only the STYLE: how human the body is, how the ${s.world === "food" ? "food" : "real animal"} head sits on it, the framing, the light and the finish. Never copy its ${s.world === "food" ? "food" : "animal"}, face, colours, hair or clothes. ${soapBuild(a)}.${family ? " They are FAMILY of the character in reference picture 2: the same kind, but plainly a DIFFERENT person, with their own face, age, hair and build as said here. Do not copy picture 2's clothes." : ""} Fully clothed in ${GARMENT.test(w) ? w : `ordinary good-looking everyday clothes${w ? `, with ${w}` : ""}`}. ${s.world === "food" ? "" : "Wherever the clothes leave them bare, the neck, arms, hands and legs have the same fur, feathers, scales or hide as the face, never human skin; long sleeves stay long. The head is unmistakably that species, true to life: its real beak, muzzle or snout, its real markings and colours. "}Everyday shoes on their feet. Full body, standing, alone, plain light grey studio background, soft light. No writing.`;
};
/** the one of ours a new character's picture is styled after */
/** the lines every soap has said (the owner, 12-23: "the last three stories ive generated have the man saying let me explain") — unless the maker asked for it */
export const soapStock = (s: SoapStory, idea = ""): boolean => { const re = /\b(?:(?:i|let me|i can|please let me) explain|not what (?:it|you) (?:looks?|think)|we need to talk|how could you)\b/i; return !re.test(idea) && s.shots.some((x) => re.test(x.say)); };
export const soapStyleOf = (a: Pick<SoapActor, "world" | "sex" | "kid"> & { look?: string }): string => {
  // (never one of its own kind: styled after Mittens, a new grey cat came out AS Mittens, three times, and the episode stopped — 12-23)
  const is = (r: RegExp): boolean => r.test(a.look || "");
  if (a.world === "food") return a.sex === "f" ? (is(/strawberr/i) ? "violet" : "scarlett") : is(/tomato/i) ? "lorenzo" : "marzano";
  if (a.kid) return is(/\b(?:cats?|kittens?|tabby)\b/i) ? "peanut" : "bean";
  const cat = is(/\b(?:cats?|tabby|siamese|persian|tuxedo)\b/i);
  return a.sex === "f" ? (cat ? "roxy" : "mittens") : cat ? "max" : "oscar";
};
/** WHO COMES IN LATER, DRESSED FOR IT: their own picture in this episode's clothes — the take is shown that, never the cast photo (whose
 *  clothes it copied: Ellie walked back into episode three in her green gown) */
export const soapDressAsk = (s: SoapStory, a: SoapActor): string =>
  `The character of reference picture 1, exactly: the same head, face, colours, body and height. Dressed for a scene of ${STYLE[s.world]}: fully clothed in ${soapWear(s, a)}. ${soapBuild(a)}. Shoes that go with the clothes. Any leg or arm the clothes leave bare is the same fur, feathers, hide or skin as the head: never human skin. Full body, standing, alone, plain grey studio background. No writing.`;
/** …and is it THEM? (12-23, episode three again: Coco's opening shot was drawn as Ellie, off the last episode's picture, and Ellie said her line) */
export const soapWhoAsk = (who: ReadonlyArray<SoapActor>): string => ` Add "right": true|false to the same JSON. right: the picture shows exactly ${who.length === 1 ? "one character" : `${who.length} characters`}, ${who.map((a) => a.look).join(" and ")}, and nobody else. They are animal-headed or food-headed people on human bodies, and that is right; false only for a wrong KIND, a wrong number of characters, or colours plainly not the ones said. A slightly different shade, hairstyle, age or build is still true.`;
/** what the pictures and the finished take are looked at for */
export const SOAP_CLOTHED_ASK = "These are pictures of cartoon-like or animal-headed characters who must all be DRESSED. Answer with JSON only: {\"dressed\": true|false}. false when any character's chest, torso or hips are bare fur, hide or skin with no garment over them (jewellery is not a garment); a low neckline, bare arms or bare paws are fine. If no character's torso can be seen, answer true.";
/** WHERE AN EPISODE STOPPED (12-24: "Honeymoon for Two" ended out in the parking lot, and the next one would have opened back at the dinner table):
 *  the last place it went to, and a second of the film that shows it. `at` is null when it never left the room it opened in. */
export const soapStopped = (s: SoapStory): { place: string; at: number | null } => {
  let k = -1; s.shots.forEach((x, i) => { if (i && x.where) k = i; });
  if (k < 0) return { place: s.place, at: null };
  const times = soapTimes(s), next = times[k + 1];
  return { place: s.shots[k].where!, at: next ? (next.from + next.to) / 2 : times[k].to - (times[k].to - times[k].from) * 0.15 };
};
/** WHOEVER WAS INVENTED LAST TIME IS STILL ON OUR BOOKS (12-24: Ruby, invented for episode one, came back in episode two as "new1" without being
 *  listed again, and was dropped out of every shot she was in) */
export const soapStillThere = (raw: Record<string, unknown>, after: SoapStory | null | undefined): Record<string, unknown> => {
  const now = Array.isArray(raw.extras) ? raw.extras : [], has = new Set(now.map((x) => String((x as { id?: unknown })?.id || "")));
  return after?.extras?.length ? { ...raw, extras: [...now, ...after.extras.filter((x) => !has.has(x.id))] } : raw;
};
/** THE SAME MOMENT GOES ON (12-23: Ellie left episode one in a gown and opened episode two in a suit): whoever was in the last one wears what
 *  they wore, in the room it stopped in */
export const soapGoesOn = (s: SoapStory, after: SoapStory | null | undefined): SoapStory =>
  after ? { ...s, place: soapStopped(after).place, ...(s.extras ? { extras: s.extras.map((x) => after.extras?.find((y) => y.id === x.id && y.name === x.name) || x) } : {}), wear: { ...s.wear, ...Object.fromEntries(Object.entries(after.wear).filter(([id]) => id in s.wear || s.shots.some((x) => x.cast.includes(id)))) } } : s;

/** THE OPENING PICTURE: the first shot, still, a breath before anybody speaks. Its references are the portraits of who is in it, in this order. */
export function soapOpenAsk(s: SoapStory, own: Own = [], /** the last episode's opening picture is handed over too, after the portraits */ before = false): { ask: string; refs: string[] } {
  const first = s.shots[0], who = first.cast.map((id) => soapActor(id, soapFolk(s, own))).filter((a): a is SoapActor => !!a);
  return { refs: who.map((a) => a.id), ask: [
    `${s.shape === "16:9" ? "A wide, widescreen" : s.shape === "1:1" ? "A square" : "A vertical"} still from ${STYLE[s.world]}.`,
    `THE PLACE: ${s.place}`,
    `IN IT: ${who.map((a, i) => `${a.look} (exactly the face and colours of reference picture ${i + 1}), ${soapBuild(a)}${dressed(s, a)}`).join("; ")}. Their clothes are the ones said here, not the reference's.`,
    ...(before ? [`Reference picture ${who.length + 1} is THIS SAME PLACE a moment earlier: keep the place, what stands in it, its light and colours exactly, and whoever is in both keeps the very same clothes and jewellery. Only the poses and the camera are new. Its people are NOT in the new picture unless they are named above under IN IT.`] : []),
    `THE MOMENT, just before anybody speaks: ${first.see} Seen from the thighs up, faces clear, mouths closed.`,
    CLOTHED,
    LIMBS,
    "The picture fills the whole frame. Nobody else is in it. No writing, letters, signs or logos anywhere.",
  ].join(" ") };
}
/** (Picture 1 has to be handed over as the FIRST reference as well as the first frame: fal numbers its references alone — 12-23, "start on
 *  @Image1" started on Max, who comes in later, standing in the rain.) */
const SPOKEN: Record<string, string> = { es: "Spanish", fr: "French", de: "German", zh: "Mandarin Chinese", hi: "Hindi", ur: "Urdu" };
/** THE TAKE: shot by shot with its seconds. Picture 1 is the opening picture; whoever is not in it comes from their own portrait after it. */
export function soapTakeAsk(s: SoapStory, word: (n: number) => string = (n) => `@Image${n}`, own: Own = []): { ask: string; refs: string[] } {
  own = soapFolk(s, own);
  const times = soapTimes(s), all = soapCastOf(s, own), late = all.filter((a) => !s.shots[0].cast.includes(a.id));
  const nm = (a: SoapActor): string => a.name.toUpperCase();
  // where each shot is, said again in every one after a cut (12-23: morning on the sofa, then the last shot was back in the rain)
  let here = ""; const at = s.shots.map((x, i) => { if (x.where && i) { here = x.where.replace(/[.\s]+$/, ""); return ""; } return here; });
  return { refs: late.map((a) => a.id), ask: [
    `${STYLE[s.world][0].toUpperCase()}${STYLE[s.world].slice(1)}. Start exactly on ${word(1)}: the same place, light, characters and clothes.`,
    `WHO: ${all.map((a) => { const k = late.indexOf(a); return `${nm(a)} is ${a.look}, ${a.own ? "exactly as in their picture" : a.kid ? "a child" : a.sex === "f" ? "a grown woman" : "a grown man"}${dressed(s, a)}${k >= 0 ? `, the one in ${word(k + 2)}, not seen until their shot` : ""}, with ${a.voice}`; }).join(". ")}.`,
    CLOTHED,
    LIMBS,
    s.shots.some((x) => x.where) ? `WHERE IT STARTS: ${s.place.replace(/[.\s]+$/, "")}. The shots marked NEW PLACE go to another place: every shot after stays there until the next NEW PLACE, and it never goes back to an earlier one.` : `THE PLACE, all the way through: ${s.place}`,
    "Heads and faces are always in view: nobody's head goes inside clothes or out of the picture.",
    // (12-23: a flamingo's engagement party was full of ordinary human guests)
    // (12-24: asked for "guests, waiters, passers-by", Wan stood human mourners behind the cats: nobody is offered now)
    `ONLY the characters named here are in it: the background is empty of people, unless a shot below puts somebody there, and then each is ${s.world === "food" ? "a food-headed character" : "an animal-headed character"} like them. There are no humans in this world.`,
    ...s.shots.map((x, i) => `${times[i].from}-${times[i].to} s: ${x.where && i ? x.walk ? `NEW PLACE, and they get there in this one unbroken shot, the place they leave and the new one both in the frame: ${x.where.replace(/[.\s]+$/, "")}. ` : `NEW PLACE, a clean cut to: ${x.where.replace(/[.\s]+$/, "")}. ` : at[i] ? `(still here: ${at[i]}) ` : ""}${x.see.replace(/\s*$/, "")}${/[.!?]$/.test(x.see) ? "" : "."} ${x.by ? `${nm(soapActor(x.by, own)!)} says: "${x.say}"` : "Nobody speaks."}`),
    `Real, serious soap-opera acting: big feelings, big entrances, hair flips, slow turns and long hard stares, natural pace, their own mouths moving as they speak, everyone else listening and reacting. Low dramatic strings under it.${SPOKEN[s.lang || ""] ? ` They speak ${SPOKEN[s.lang!]}, like people who grew up with it.` : ""} Only the quoted lines are spoken, each once, by the one named. No text on screen.`,
  ].join("\n") };
}

/** THE CAPTIONS: each spoken line for as long as it is said. `heard`: the words as they were heard in the finished take, with their times;
 *  the script's lines are laid over them in order by how many words each has (a word misheard still marks a place). None: the shots' own times. */
export function soapCaptions(s: SoapStory, heard: ReadonlyArray<{ start: number; end: number }> = []): Array<{ text: string; from: number; to: number }> {
  const times = soapTimes(s), said = s.shots.flatMap((x, i) => (x.by ? [{ text: x.say, n: words(x.say), at: times[i] }] : [])), all = said.reduce((n, x) => n + x.n, 0);
  const usable = heard.length >= all * 0.6 && heard.length <= all * 1.5;
  let k = 0;
  const out = said.map((x) => {
    if (!usable) return { text: x.text, from: x.at.from + 0.3, to: x.at.to - 0.1 };
    const a = heard[Math.min(heard.length - 1, Math.round((k / all) * heard.length))], b = heard[Math.max(0, Math.min(heard.length - 1, Math.round(((k + x.n) / all) * heard.length) - 1))];
    k += x.n;
    return { text: x.text, from: Math.max(0, a.start - 0.08), to: Math.max(a.start + 0.8, b.end + 0.35) };
  });
  return out.map((x, i) => ({ ...x, to: Math.min(x.to, out[i + 1]?.from ?? s.seconds, s.seconds) }));
}

/** how long each shot REALLY ran, off where its line was heard: what the room's own caption maker (film-captions.server.ts) is told */
export function soapRan(s: SoapStory, heard: ReadonlyArray<{ start: number; end: number }> = []): number[] {
  const caps = soapCaptions(s, heard), plan = soapTimes(s); let k = 0, last = 0;
  const from = s.shots.map((x, i) => { const at = x.by ? Math.max(0, caps[k++].from - 0.05) : i && s.shots[i - 1].by ? caps[k - 1].to : plan[i].from; last = i ? Math.max(last + 0.2, at) : 0; return last; });
  return from.map((f, i) => Math.max(0.1, (from[i + 1] ?? Math.max(s.seconds, f + 0.2)) - f));
}

/** A SCRIPT WITH TOO MUCH TALKING goes back to the writer once, whole (12-23: the first live one ran 32 words where 27 fit, and the maker
 *  was told off for it). Everything but the lines stays. */
export const soapTrimAsk = (s: SoapStory): string =>
  `Below is a ${s.seconds}-second soap episode as JSON. Its spoken lines come to ${soapWords(s)} words; at most ${soapWordsMax(s.seconds) - 2} can be spoken in that time. Shorten the "say" lines until ALL of them together are ${soapWordsMax(s.seconds) - 2} words or fewer: cut to the sharpest way a person would really say it, keep the story, the turn and the last line${s.idea ? `, and every line the maker's order gave in quotation marks ("${s.idea.replace(/"/g, "'")}") word for word` : ""}. Change nothing else. Same language. Answer with ONLY the JSON, whole.\n\n${JSON.stringify(s)}`;
