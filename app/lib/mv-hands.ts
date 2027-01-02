/* THE HANDS SAY THE WORDS — the owner, 2027-01-02, of a rap video: "when the rappers hands move they normally do it to make words more
 * important (body language) the rapper avatars we have kind just move there hands and not to the beat". A singing shot is filmed silent and
 * its mouth is matched to the song after, so the engine never knew what was sung or when. Filmed side by side (the same shot three times):
 * told "easy gestures to the beat" the movement fell on the stressed words less than chance would; given the song to hear, hardly better;
 * told each word, its second and its gesture — "A is fucking flame dude". This file is the plain half: which words, what is asked of the
 * writer, what is taken from its answer, and how the engine is told. Hearing the song and asking the writer: mv-hands.server.ts. */
export type SungWord = { word: string; start: number; end: number };
export type Hit = { /** seconds into the shot */ at: number; word: string; move: string };
export type HandShot = { n: number; visual: string; words: SungWord[] };

/** The words sung during a shot, at their seconds INTO it. One that starts in its last moments is the next shot's. */
export function shotWords(words: ReadonlyArray<SungWord>, scene: number, D: number): SungWord[] {
  const from = scene * D;
  return words.filter((w) => w.start >= from - 0.05 && w.start < from + D - 0.3).map((w) => ({ word: w.word, start: Math.max(0, w.start - from), end: Math.min(D, w.end - from) }));
}
/** FEW (the owner, 2027-01-02, of "Proof at Four": "he doesnt always have to move his hands, but when he does its gotta look right"):
 *  three in a five-second shot at the very most. */
export const mostHits = (D: number): number => Math.min(6, Math.max(2, Math.round(D * 0.6)));
const HIT_GAP = 0.9;

/** How each music carries its hands. */
const HANDS: Record<string, string> = {
  rap: "sharp and certain: chops, points, counts on fingers, a flat palm stacked on the other, a tap on the chest, each stopped dead on its word",
  rock: "raw and strong: a clenched fist pulled in, an open hand thrown down, a grip on the air, a hand flat on the heart",
  pop: "bright and open: a hand opening to camera, a finger swept across, a light tap on the heart, a small shrug",
  rnb: "slow and smooth: a palm turning over, fingers closing softly, a hand drawn to the chest, reaching and letting go",
  country: "few and honest: a hand to the heart, a thumb over the shoulder, an open palm, a slow shake of the head with a lowered hand",
  latin: "loose and warm: a wrist that rolls, a beckoning hand, two fingers to the heart, shoulders answering",
  afro: "light and joyful: open palms bouncing, a hand inviting the crew in, a brush off the shoulder",
  kpop: "clean and exact, like choreography: a finger raised beside the cheek, a precise cross of the wrist, a sharp open hand",
  desi: "big-hearted and expressive: a turning open hand, a hand lifted high, palms coming together, a hand on the heart",
  reggae: "easy and unhurried: a slow raised palm, a finger marking the offbeat, an open hand sinking",
  arabic: "proud and graceful: a slow sweeping hand, an open palm offered, a hand laid on the heart",
  electronic: "wide and free: an arm rising through the word, a palm pushing the air down, fingers opening",
};
const handsOf = (genre: string): string => HANDS[genre] || "natural to this music: an open hand, a hand to the heart, a point, a hand that closes on the word";

/** What the writer is asked: for each shot, the words that matter and what the hands do on them. */
export function handsAsk(o: { genre: string; genreLabel: string; shots: ReadonlyArray<HandShot>; D: number }): string {
  return `You direct how a ${o.genreLabel} artist performs to camera. Real artists use their hands to make a word matter: the gesture lands exactly ON the word and shows what it means, or punches it. Theirs is ${handsOf(o.genre)}.\n\n` +
    `For every shot below, pick only the one or two words that truly earn a gesture, at most ${mostHits(o.D)} a shot, never two closer than a second, and give each its gesture. Hands at rest look right: a whole line may pass without one. One that fits beats three that fill.\n` +
    `• "word" is the NUMBER of that word in the shot's list. Only words that mean something: never "the", "and", "I", "to" or their like.\n` +
    `• "move" is what the hands do on it, in 5 to 14 plain words a camera can see: which hand, what it does, where (chest height, inside the picture). Good ones: "one flat palm lands on top of the other" on "stacked"; "two fingers flick a signature in the air" on "signed"; "the palm hits their own chest and stays there" on "mine". An idea with no picture gets a punch: "one hand chops down in front of the chest".\n` +
    `• Never the same move twice in a shot. The shot's last one may be held.\n` +
    `• A hand that holds something in the shot (a microphone, a cup, a wheel, an instrument) keeps holding it: only the free hand moves (never a move that needs both), and no new thing appears in any hand. An empty hand is empty: say the shape it makes, never an "invisible" or "imaginary" thing in it.\n` +
    `• Hands stay clear of the mouth and face. Only the hands act: nothing about the body changes (no scars, no blood, no flour that was not there). No weapon or gun shapes, no gang signs, nothing rude or sexual.\n\n` +
    o.shots.map((s) => `SHOT ${s.n} — ${s.visual.replace(/\s+/g, " ").slice(0, 300)}\n${s.words.map((w, i) => `${i}:${w.word}`).join(" ")}`).join("\n\n");
}
export const HANDS_SCHEMA = { type: "object", properties: { shots: { type: "array", items: { type: "object", properties: { n: { type: "integer" }, hits: { type: "array", items: { type: "object", properties: { word: { type: "integer" }, move: { type: "string" } }, required: ["word", "move"], additionalProperties: false } } }, required: ["n", "hits"], additionalProperties: false } } }, required: ["shots"], additionalProperties: false } as const;

const NOT_THESE = /\b(?:gun|pistol|trigger|weapon|knife|shoot(?:ing|s)?|gang|middle finger|crotch|groin|breasts?|butt|throat|slit|mouth|lips|invisible|imaginary|pretend|scars?|scarred|blood\w*|wounds?)\b/i;
/** (small words carry nothing: seen live, a chop on "the") */
const SMALL = new Set("a an the and or but of to in on at by for from with as is am are was were be been it its i i'm im me my you your he she we they them that this so if then than just do did".split(" "));
const small = (w: string): boolean => SMALL.has(w.toLowerCase().replace(/[^a-z']/g, ""));
const clean = (s: unknown, max: number): string => String(typeof s === "string" ? s : "").replace(/["“”`]/g, "").replace(/\s+/g, " ").trim().replace(/[.;,]+$/, "").slice(0, max);
const asList = (v: unknown): unknown => { if (typeof v !== "string") return v; try { const j = JSON.parse(v) as unknown; return Array.isArray(j) ? j : (j as { shots?: unknown } | null)?.shots; } catch { return v; } };
/** What is taken of the answer: real words of that shot, at OUR times, in order, with room between them. */
export function readHits(raw: unknown, shots: ReadonlyArray<HandShot>, D: number): Record<number, Hit[]> {
  const out: Record<number, Hit[]> = {};
  // (asked for a list, the writer now and then hands back the list written out as text)
  const list = asList((raw as { shots?: unknown } | null)?.shots);
  for (const s of Array.isArray(list) ? (list as Array<{ n?: unknown; hits?: unknown }>) : []) {
    // (one shot asked for, one shot answered: it is that one, whatever number it was given)
    const shot = shots.find((x) => x.n === Number(s?.n)) || (shots.length === 1 ? shots[0] : undefined), said = asList(s?.hits);
    if (!shot || !Array.isArray(said) || out[shot.n]) continue;
    const hits = (said as Array<{ word?: unknown; move?: unknown }>).map((h) => ({ w: shot.words[Number(h?.word)], move: clean(h?.move, 110) })).filter((h) => h.w && !small(h.w.word) && h.move.length > 6 && !NOT_THESE.test(h.move))
      .map((h) => ({ at: Math.round(h.w.start * 10) / 10, word: clean(h.w.word, 30).replace(/[^\p{L}\p{N}' -]+/gu, ""), move: h.move })).sort((a, b) => a.at - b.at);
    const kept: Hit[] = [];
    for (const h of hits) if (kept.length < mostHits(D) && (!kept.length || h.at - kept[kept.length - 1].at >= HIT_GAP)) kept.push(h);
    if (kept.length) out[shot.n] = kept;
  }
  return out;
}
/** beats a minute, off the song's own beats; 0 when it has no steady ones */
export function bpmOf(beats: ReadonlyArray<number>): number {
  const gaps = beats.slice(1).map((b, i) => b - beats[i]).filter((g) => g > 0.2 && g < 2).sort((a, b) => a - b);
  return gaps.length < 4 ? 0 : Math.round(60 / gaps[Math.floor(gaps.length / 2)]);
}
/** A SHOT WHOSE HANDS CAN BE SEEN AND ARE FREE: not a close-up of a face, not somebody in a moving car. (A MEDIUM close-up shows them:
 *  it is drawn from the waist up with the hands at the chest — "Proof at Four", 2027-01-02, whose kitchen verse was left to wave.) */
export const handsShown = (frame: string, ride: boolean): boolean => !ride && (/medium close-?up/i.test(frame) || !/close-?up|closer|face/i.test(frame));

/** The performance, as the engine is told it — the words of the shot he liked. */
export function handsPerform(o: { genre: string; genreLabel: string; perform: string; hits: ReadonlyArray<Hit>; bpm: number }): string {
  const sharp = o.genre === "rap" || o.genre === "rock" || o.genre === "kpop";
  return `The artist ${o.perform.split(" — ")[0]}. They talk with their hands the way a real ${o.genreLabel} artist does: each gesture is there to drive ONE word home. The hand ${sharp ? "snaps" : "comes"} to its point exactly on that word, holds a moment, then drops low and rests until the next one. Between them the hands are quiet, and the shoulders and head ride the beat${o.bpm ? `, about ${o.bpm} beats a minute` : ""}. ` +
    `${o.hits.map((h) => `At ${h.at.toFixed(1)} s, on '${h.word}', ${h.move.charAt(0).toLowerCase()}${h.move.slice(1)}.`).join(" ")} Controlled and natural, never frantic`;
}
