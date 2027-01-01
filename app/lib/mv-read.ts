/* "DESCRIBE YOUR VIDEO" (the owner, 2027-01-01: "What about if a tough ass rapper wants a Chinese traditional beat / Or someone wants a clip
 * with 6 girls in baclavas" · "How can we not limit things for them, but also keep things within reason and simple to use?").
 *
 * One box, in their own words. What is plainly said in it fills the cards under it: the kind of song, the beat, the language, the place
 * and the other people. It only FILLS: the words themselves always go to the writer whole, so what is not caught here is not lost, and a
 * card the maker has set by hand is never changed by it (the page's own rule). Careful rather than clever: "a country road" is no genre. */
import { othersCount, othersPhrase } from "./mv-cast.ts";

export type VideoRead = { genre?: string; lang?: string; place?: string; sound?: string; /** the other people, to be shown back */ people?: string };
const NOUN = "(?:song|songs|track|music|anthem|ballad|banger|beat|video|tune|vibe|hit)";
const GENRES: ReadonlyArray<readonly [string, RegExp]> = [
  ["kpop", /\b(?:k|j)[- ]?pop\b/],
  ["rap", /\b(?:rap|raps|rapper|rapping|hip[- ]?hop|trap|drill|freestyle)\b/],
  ["latin", /\b(?:reggaet[oó]n|bachata|salsa|cumbia|dembow|latin (?:pop|trap)|corridos?)\b/],
  ["afro", /\b(?:afro[- ]?beats?|amapiano|afro[- ]?pop)\b/],
  ["reggae", /\b(?:reggae|dancehall)\b/],
  ["desi", /\b(?:bollywood|bhangra|punjabi (?:song|music|track|rap))\b/],
  ["rnb", /\b(?:r ?(?:&|n|and) ?b|rnb|neo[- ]?soul|slow jam|soul (?:song|music|track|ballad))\b/],
  ["electronic", new RegExp(`\\b(?:techno|edm|dubstep|drum (?:and|&) bass|(?:deep|tech|afro)[- ]house|house ${NOUN}|electronic(?: ${NOUN})?)\\b`)],
  ["country", new RegExp(`\\b(?:country ${NOUN}|country (?:singer|and western)|bluegrass|honky[- ]tonk|outlaw country)\\b`)],
  ["rock", new RegExp(`\\b(?:(?:punk|hard|alt|indie|classic|pop)[- ]rock|rock (?:${NOUN}|band|star|and roll|singer)|punk|heavy metal|metal (?:${NOUN}|band)|grunge)\\b`)],
  ["arabic", new RegExp(`\\b(?:arabic|khaleeji|shaabi) ${NOUN}\\b`)],
  ["pop", new RegExp(`\\b(?:pop (?:${NOUN}|star|singer)|dance[- ]pop|synth[- ]?pop)\\b`)],
];
const LANGS: ReadonlyArray<readonly [string, string]> = [["es", "spanish"], ["pt", "portuguese"], ["fr", "french"], ["de", "german"], ["hi", "hindi"], ["ur", "urdu"], ["pa", "punjabi"], ["ar", "arabic"], ["ko", "korean"], ["ja", "japanese"], ["zh", "chinese|mandarin"], ["en", "english"]];
const PLACES: ReadonlyArray<readonly [string, RegExp]> = [
  ["garage", /\b(?:parking (?:garage|deck|structure)|car park|multi-?stor(?:e?y) car park)\b/],
  ["studio", /\b(?:(?:recording|music) studio|in the (?:studio|booth)|vocal booth|studio session)\b/],
  ["mansion", /\b(?:mansion|pool party|poolside|by the pool)\b/],
  ["grocery", /\b(?:grocery|supermarket|corner store|bodega)\b/],
  ["laundromat", /\b(?:laundromat|launderette|laundry ?mat)\b/],
  ["carmeet", /\b(?:car meet|car show|lowriders?)\b/],
  ["court", /\b(?:basketball (?:court|gym)|school gym|on the court)\b/],
  ["barber", /\bbarber ?shop\b/],
  ["church", /\b(?:church|gospel choir)\b/],
  ["diner", /\bdiner\b/],
  ["warehouse", /\b(?:warehouse|underground rave)\b/],
  ["rooftop", /\broof ?tops?\b/],
  ["market", /\b(?:street|open[- ]air|night) market\b/],
  ["beach", /\bbeach\b/],
  ["wedding", /\bwedding\b/],
  ["desert", /\b(?:desert|sand dunes?)\b/],
  ["rock", /\b(?:rock club|dive bar|small club|mosh pit)\b/],
  ["pop", /\b(?:on stage|big stage|stadium|arena|concert)\b/],
  ["country", /\b(?:wheat field|corn ?field|hay ?field|golden field|open field|country road|dirt road|farm|ranch)\b/],
  ["block", /\b(?:on (?:the|my|our) block|in the hood|on the corner|in the streets?|neighbou?rhood)\b/],
];
/** the one said FIRST in the sentence, not the one first on the list */
const first = (s: string, list: ReadonlyArray<readonly [string, RegExp]>): string | undefined => {
  let best: string | undefined, at = Infinity;
  for (const [k, re] of list) { const m = re.exec(s); if (m && m.index < at) { at = m.index; best = k; } }
  return best;
};
const LANG_GENRE: Readonly<Record<string, string>> = { es: "latin", ko: "kpop", ja: "kpop", hi: "desi", pa: "desi", ur: "desi", ar: "arabic" };
const INSTRUMENT = "beats?|instrumental|drums|808s?|strings|guitars?|piano|violins?|trumpets?|horns|flute|banjo|synths?|bassline|choir vocals";

export function readVideo(text: string): VideoRead {
  const raw = String(text || "").replace(/\s+/g, " ").trim();
  const s = raw.toLowerCase();
  const out: VideoRead = {};
  if (s.length < 3) return out;
  const genre = first(s, GENRES), place = first(s, PLACES);
  if (genre) out.genre = genre;
  if (place) out.place = place;
  // (a CHINESE BEAT is not a song in Chinese: a language counts where it is what is sung — "in Spanish", "a Spanish love song")
  for (const [k, w] of LANGS) if (new RegExp(`\\b(?:in|sung in|sings? in|raps? in|rapping in|singing in) (?:${w})\\b(?! (?:harlem|town|street|food|restaurant|class|market))|\\b(?:${w}) (?:love |rap |pop |rock |sad |party )?(?:song|ballad|lyrics|words|rap|verse)\\b`).test(s)) { out.lang = k; break; }
  // (a love song in Spanish and nothing else said: the music its own stars make)
  if (!out.genre && out.lang && LANG_GENRE[out.lang]) out.genre = LANG_GENRE[out.lang];
  const beat = new RegExp(`\\b(?:over|to|with|on)\\s+(?:an?\\s+|some\\s+|the\\s+)?((?:[\\w'&-]+ ){0,5}?(?:${INSTRUMENT})(?: (?:and|with) (?:[\\w'-]+ ){0,3}?(?:${INSTRUMENT}))?)\\b(?! up\\b)`, "i").exec(raw);
  const solo = /\bjust (?:me|him|her|one person|a voice|my voice)(?: and| with|,) (an? (?:[\w-]+ )?(?:guitar|piano|ukulele|violin))\b/i.exec(raw);
  if (solo) out.sound = `just ${solo[1]}`; else if (beat && !/^(?:beat|beats)$/i.test(beat[1])) out.sound = beat[1].trim();
  const n = othersCount(raw), who = n ? othersPhrase(raw) : "";
  if (n && who) out.people = `${n} ${who.replace(/\s+(?:in|on|at|inside|outside|near|by)\s+(?:an?|the|my|our|his|her)\s.*$/i, "").replace(/\s+around\b.*$/i, "").replace(/\s+(?:in|on|at|and|with|inside|near|by)(?:\s+(?:an?|the|my|our))?$/i, "")}`;
  return out;
}
