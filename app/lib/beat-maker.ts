/* THE BEAT, IN EVERYDAY WORDS (the owner, 2027-01-02: "This needs to feel like a BEAT CREATOR, fully unique" · "can we make it to where a common
 * civilian understands"): a feeling, up to three instruments, a speed — no producer's terms on the page. What they tapped is said back as one
 * sentence, and said to the engine in its own terms here. Pure: the page and the server read the same lists. */
export type BeatPick = { feel: string; has: string[]; speed: string; own: string };
type Said = { key: string; label: string; /** in the sentence */ say: string; /** to the engine */ sound: string };

export const BEAT_FEELS: readonly Said[] = [
  { key: "scary", label: "Scary", say: "scary", sound: "dark, tense, minor key, menacing" },
  { key: "hype", label: "Hype", say: "hype", sound: "explosive, high-energy, built for a crowd to jump to" },
  { key: "sad", label: "Sad", say: "sad", sound: "sad and heavy-hearted, minor key, sparse" },
  { key: "chill", label: "Chill", say: "chill", sound: "laid-back, warm, unhurried" },
  { key: "happy", label: "Happy", say: "happy", sound: "bright, bouncy, major key, feel-good" },
  { key: "romantic", label: "Romantic", say: "romantic", sound: "warm, tender, smooth late-evening chords" },
];
export const BEAT_SPEEDS: readonly Said[] = [
  { key: "slow", label: "Slow", say: "Slow", sound: "a slow tempo for its style" },
  { key: "medium", label: "Medium", say: "Medium speed", sound: "a middle tempo for its style" },
  { key: "fast", label: "Fast", say: "Fast", sound: "a fast, driving tempo for its style" },
];
const th = (key: string, label: string, say: string, sound: string): Said => ({ key, label, say, sound });
export const BEAT_THINGS: readonly Said[] = [
  th("bass", "Big bass", "big bass", "huge deep sub bass that hits hard"),
  th("drums", "Drums", "heavy drums", "big live-sounding drums up front"),
  th("piano", "Piano", "piano", "an acoustic piano playing the main tune"),
  th("eguitar", "Electric guitar", "electric guitar", "an electric guitar riff"),
  th("guitar", "Acoustic guitar", "acoustic guitar", "a picked acoustic guitar"),
  th("violin", "Violin", "a violin", "a solo violin line"),
  th("trumpet", "Trumpet", "a trumpet", "a trumpet hook"),
  th("sax", "Saxophone", "a saxophone", "a saxophone line"),
  th("flute", "Flute", "a flute", "a breathy flute loop"),
  th("box", "Music box", "a music box", "an antique music box playing a four-note hook"),
  th("banjo", "Banjo", "a banjo", "a fast picked banjo"),
  th("keys", "Keyboard", "a keyboard", "a bright synthesizer keyboard hook"),
  th("guzheng", "Guzheng", "a guzheng", "a Chinese guzheng zither, plucked runs and bent notes, as the whole melody"),
  th("erhu", "Erhu", "an erhu", "a Chinese erhu fiddle, crying long sliding notes"),
  th("sitar", "Sitar", "a sitar", "an Indian sitar riff with long bends"),
  th("dhol", "Dhol", "a dhol", "a loud Punjabi dhol drum driving the rhythm"),
  th("tabla", "Tabla", "tabla", "quick tabla hand drums"),
  th("oud", "Oud", "an oud", "an Arabic oud playing the tune"),
  th("darbuka", "Darbuka", "a darbuka", "a sharp darbuka goblet drum rhythm"),
  th("accordion", "Accordion", "an accordion", "an accordion melody"),
  th("congas", "Congas", "congas", "rolling conga drums"),
  th("steelpan", "Steel pan", "a steel pan", "a Caribbean steel pan melody"),
  th("organ", "Organ", "an organ", "a church organ"),
  th("harp", "Harp", "a harp", "a rippling harp"),
];
export const BEAT_HAS_MAX = 3;
export const BEAT_OWN_MAX = 120;

/** what each kind of song opens on, and the instruments shown first */
const STARTS: Record<string, { feel: string; has: string[]; speed: string; first: string[] }> = {
  rap: { feel: "scary", has: ["bass", "box"], speed: "medium", first: ["bass", "drums", "piano", "box", "violin", "flute", "guzheng", "keys"] },
  pop: { feel: "happy", has: ["keys", "drums"], speed: "medium", first: ["keys", "drums", "piano", "bass", "guitar", "violin", "eguitar", "harp"] },
  rock: { feel: "hype", has: ["eguitar", "drums"], speed: "fast", first: ["eguitar", "drums", "bass", "guitar", "piano", "organ", "violin", "keys"] },
  rnb: { feel: "chill", has: ["piano", "bass"], speed: "slow", first: ["piano", "bass", "sax", "guitar", "drums", "violin", "harp", "keys"] },
  country: { feel: "happy", has: ["guitar", "violin"], speed: "medium", first: ["guitar", "banjo", "violin", "eguitar", "drums", "piano", "accordion", "organ"] },
  latin: { feel: "happy", has: ["guitar", "trumpet"], speed: "medium", first: ["guitar", "trumpet", "congas", "accordion", "bass", "piano", "drums", "flute"] },
  afro: { feel: "happy", has: ["drums", "eguitar"], speed: "medium", first: ["drums", "eguitar", "congas", "bass", "sax", "trumpet", "piano", "keys"] },
  kpop: { feel: "hype", has: ["bass", "trumpet"], speed: "fast", first: ["bass", "keys", "drums", "trumpet", "eguitar", "piano", "violin", "harp"] },
  desi: { feel: "happy", has: ["dhol", "sitar"], speed: "medium", first: ["dhol", "sitar", "tabla", "flute", "violin", "bass", "accordion", "drums"] },
  reggae: { feel: "chill", has: ["bass", "organ"], speed: "slow", first: ["bass", "organ", "eguitar", "steelpan", "congas", "trumpet", "drums", "sax"] },
  arabic: { feel: "happy", has: ["darbuka", "oud"], speed: "medium", first: ["darbuka", "oud", "violin", "flute", "accordion", "bass", "trumpet", "keys"] },
  electronic: { feel: "hype", has: ["keys", "bass"], speed: "fast", first: ["keys", "bass", "drums", "piano", "sax", "flute", "harp", "violin"] },
};
const has = (list: readonly Said[], k: string) => list.find((x) => x.key === k) || null;
export const beatStart = (genre: string): BeatPick => { const s = STARTS[genre] || STARTS.pop; return { feel: s.feel, has: [...s.has], speed: s.speed, own: "" }; };
/** every instrument, this kind of song's own first */
export const beatThings = (genre: string): Said[] => { const f = (STARTS[genre] || STARTS.pop).first; return [...f.map((k) => has(BEAT_THINGS, k) as Said), ...BEAT_THINGS.filter((x) => !f.includes(x.key))]; };

/** What came from a page, put right: only what is on the lists, at most three instruments, one short line of their own. */
export function cleanPick(v: unknown, genre: string): BeatPick {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>, d = beatStart(genre);
  const things = (Array.isArray(o.has) ? o.has : d.has).map(String).filter((k, i, a) => has(BEAT_THINGS, k) && a.indexOf(k) === i).slice(0, BEAT_HAS_MAX);
  return { feel: has(BEAT_FEELS, String(o.feel))?.key || d.feel, has: things, speed: has(BEAT_SPEEDS, String(o.speed))?.key || d.speed, own: String(o.own == null ? "" : o.own).replace(/[\r\n\t"{}<>`]+/g, " ").replace(/\s+/g, " ").trim().slice(0, BEAT_OWN_MAX) };
}

/** What they picked, as the song's sound note (mv-songcraft.ts soundNoteOf keeps 200 characters): the writer and the singer's engine both read it. */
export function beatNote(p: BeatPick): string {
  const list = p.has.map((k) => has(BEAT_THINGS, k)?.say).filter(Boolean).join(", ");
  return [`${has(BEAT_FEELS, p.feel)?.say || ""} beat`.trim(), list ? `led by ${list}` : "", (has(BEAT_SPEEDS, p.speed)?.key || "") === "medium" ? "medium tempo" : `${p.speed} tempo`, p.own].filter(Boolean).join(", ").slice(0, 200);
}

/** THE BEAT ALONE, to be heard before anything is sung. `style` is the kind's own style line (SUBGENRES), its singing left out. */
export function beatPrompt(o: { genreLabel: string; style?: string; pick: BeatPick }): string {
  const p = o.pick, things = p.has.map((k) => has(BEAT_THINGS, k)?.sound).filter(Boolean);
  const style = (o.style || "").split(",").map((x) => x.trim()).filter((x) => x && !/vocal|sing|sung|voice|lead$|lead and|\brap\b|rapped|flow|hook|chorus|shout|chant|harmon|bars|coro|call-and|storytell|unison|ad-lib/i.test(x)).join(", ");
  return [`An original ${o.genreLabel} instrumental beat${style ? ` in this style: ${style}` : ""}.`, `The feeling: ${has(BEAT_FEELS, p.feel)?.sound}.`, things.length ? `The instruments you hear clearly in front: ${things.join("; ")}.` : "", `Speed: ${has(BEAT_SPEEDS, p.speed)?.sound}.`, p.own ? `Also: ${p.own}.` : "",
    "The full groove plays from the first second, no slow intro. Modern, punchy studio production, a strong memorable loop. Instrumental only: no vocals, no singing, no rapping, no voices, no spoken words, no humming, no choir."].filter(Boolean).join(" ");
}
