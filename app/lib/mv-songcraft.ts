/* THE SONG IS THE WHOLE SECTION — how a Music Video's song is made ITS OWN (pure; no I/O).
 *
 * The owner, 2026-12-31, after hearing the songs the Music room wrote: "I've heard nearly the same identical song since
 * we have done these" · "bring a thinking capable writer in for this" · "Each song and lyrics need specifically crafted
 * and setup for what the request is and most importantly unique" · "Between each genre, I think we can have subgenres.
 * Rap for example has many different types … (Like trap, drill, freestyle etch etch)" · "Potentially a prompt to set up
 * before generating a song considering this is the whole basis of what the section does."
 *
 * What made them alike (read off the code and the first bench song the same day):
 *   · the WORDS were asked for in one line — "Write a catchy <genre> SONG" — of a writer that did not think first, so
 *     every rap came up from nothing under city lights;
 *   · the SOUND handed to the singer was ONE fixed sentence per genre (film-engine GENRES[g].song), with the writer's
 *     own few words about the mood cut off behind it at 300 characters.
 * So: the writer is the thinking one and is given a CRAFT brief (songCraft); it also writes the song's PRODUCTION
 * BRIEF, which leads what the singer is sent (soundLine); a SUBGENRE and the maker's own words about the sound steer
 * both; and the shop's last songs are named so the next one is not one of them (recentLine). */

export type Subgenre = { key: string; label: string; /** what it sounds like — said to the writer */ sound: string };

/** Under each beat of the Music room (the keys are film-engine GENRES'). The first is not a default: none picked means
 *  the writer chooses what fits the request. Labels are shown as they are (music's own words, not translated). */
export const SUBGENRES: Record<string, Subgenre[]> = {
  rap: [
    { key: "trap", label: "Trap", sound: "trap: 140 bpm half-time feel, rolling hi-hat triplets, deep sliding 808s, dark minor synths, melodic ad-libs" },
    { key: "drill", label: "Drill", sound: "drill: about 142 bpm, sliding 808 basslines, skittering syncopated hi-hats, cold dark piano or strings, menacing clipped flow" },
    { key: "boombap", label: "Boom bap", sound: "boom bap: about 90 bpm, dusty sampled drums with a hard snare, jazzy chopped samples, vinyl crackle, lyrical storytelling flow" },
    { key: "freestyle", label: "Freestyle", sound: "freestyle cypher: a stripped raw beat, the voice loud and up front, loose off-the-top bars, punchlines and wordplay, crowd energy" },
    { key: "melodic", label: "Melodic", sound: "melodic rap: sung-rapped auto-tuned hooks, lush atmospheric pads, bouncy 808s, emotional and catchy" },
    { key: "oldschool", label: "Old school", sound: "old-school hip-hop: funky breakbeats, scratching, party call-and-response, big simple rhymes, about 100 bpm" },
  ],
  pop: [
    { key: "dancepop", label: "Dance pop", sound: "dance-pop: about 120 bpm four-on-the-floor, bright synth hooks, a big sing-along chorus, glossy radio vocals" },
    { key: "edm", label: "EDM", sound: "EDM: a build and a festival drop, sidechained supersaw synths, about 128 bpm, a short euphoric vocal hook" },
    { key: "synthpop", label: "Synth pop", sound: "synth-pop: 80s analog synths and gated drums, a driving arpeggiated bass, cool nostalgic vocals" },
    { key: "ballad", label: "Ballad", sound: "pop ballad: slow, piano-led, the vocal close and bare, building to a big emotional last chorus with strings" },
    { key: "indiepop", label: "Indie pop", sound: "indie pop: jangly guitars, hand claps, warm lo-fi drums, a breezy off-hand vocal and a whistle-able hook" },
  ],
  rock: [
    { key: "punk", label: "Punk", sound: "punk rock: fast three-chord power chords, about 180 bpm, shouted gang vocals, raw and loud" },
    { key: "alt", label: "Alt rock", sound: "alternative rock: quiet verse and loud chorus, crunchy guitars, a brooding melodic vocal, live drums" },
    { key: "indie", label: "Indie", sound: "indie rock: clean chiming guitars, a driving bassline, loose live drums, a conversational vocal" },
    { key: "metal", label: "Metal", sound: "heavy metal: down-tuned palm-muted riffs, double-kick drums, a powerful soaring vocal, a guitar solo" },
    { key: "classic", label: "Classic rock", sound: "classic rock: a bluesy guitar riff, organ, a swaggering mid-tempo groove, a big-voiced singer and backing harmonies" },
  ],
  rnb: [
    { key: "slowjam", label: "Slow jam", sound: "R&B slow jam: about 65 bpm, warm electric piano, deep soft bass, finger snaps, a silky close vocal with stacked harmonies" },
    { key: "neosoul", label: "Neo-soul", sound: "neo-soul: a laid-back live band, jazzy chords, behind-the-beat drums, a warm conversational vocal" },
    { key: "afrobeats", label: "Afrobeats", sound: "Afrobeats: about 105 bpm, syncopated log drums and shakers, bright guitar licks, a sunny melodic call-and-response vocal" },
    { key: "soul", label: "Classic soul", sound: "classic soul: horns, a tambourine backbeat, a churchy organ, a big gritty lead vocal and answering backing singers" },
    { key: "trapsoul", label: "Trap soul", sound: "trap soul: moody pads, sparse trap drums and 808s, a hushed late-night half-sung vocal" },
  ],
  country: [
    { key: "modern", label: "Modern", sound: "modern country: polished guitars and a big drum sound, a stadium sing-along chorus, a warm twang in the vocal" },
    { key: "classic", label: "Classic", sound: "classic country: pedal steel and fiddle, a walking bass, a plain-spoken storytelling vocal, a two-step shuffle" },
    { key: "outlaw", label: "Outlaw", sound: "outlaw country: a gritty baritone, twangy telecaster, a loping road-song groove, rough around the edges" },
    { key: "bluegrass", label: "Bluegrass", sound: "bluegrass: banjo, mandolin, fiddle and upright bass, fast picking, tight high harmonies, no drums" },
    { key: "countrypop", label: "Country pop", sound: "country pop: acoustic guitar over a pop beat, a bright hooky chorus, a sweet clear vocal" },
  ],
};

export const subgenreOf = (genre: string | null | undefined, key: string | null | undefined): Subgenre | null =>
  (SUBGENRES[genre || ""] || []).find((s) => s.key === (key || "").trim().toLowerCase()) || null;

/** The maker's own words about the sound, as they may be handed on: one line, no quotes or braces, 200 characters. */
export const soundNoteOf = (v: unknown): string => String(v == null ? "" : v).replace(/[\r\n\t]+/g, " ").replace(/["{}<>`]/g, "").replace(/\s+/g, " ").trim().slice(0, 200);

/** Lines every generated song reaches for (the first bench song, 2026-12-31, had three of them). Said to the writer as
 *  what THIS song does not say. */
export const SONG_CLICHES = [
  "came up from nothing", "started from the bottom", "city lights", "screams my name", "own the night", "on top of the world",
  "shine like diamonds", "chasing dreams", "never give up", "sky's the limit", "ride or die", "heart on fire", "dancing all night",
  "this is my moment", "my name in lights", "against all odds",
] as const;

export type PastSong = { title?: string; hook?: string };

/** "The last songs written here" — so the next is not one of them. "" when there are none. */
export function recentLine(recent: ReadonlyArray<PastSong> | null | undefined): string {
  const seen = (recent || []).map((r) => [String(r?.title || "").trim().slice(0, 60), String(r?.hook || "").trim().slice(0, 90)] as const).filter(([t, h]) => t || h).slice(-8);
  if (!seen.length) return "";
  return `THE LAST SONGS WRITTEN HERE — this one shares nothing with them: not a title, not a hook, not their central image, not their story: ${seen.map(([t, h]) => `"${t || "untitled"}"${h ? ` (hook: "${h}")` : ""}`).join("; ")}.\n`;
}

/** A SONG IS BUILT FOR ITS LENGTH (the owner, 2026-12-31: "Needs to be able to write the song and lyrics around the time
 *  sent also"): ten seconds is one hook, not three minutes cut short — each length has its own form. */
export function songForm(videoSecs: number): string {
  const s = Math.round(Number(videoSecs) || 0);
  const len = s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : `${s} seconds`;
  const form =
    s <= 12 ? "ONE HOOK and nothing else: the single most quotable couplet of the idea, complete in itself — it lands on its last word as the video ends"
    : s <= 22 ? "a HOOK, one short set-up before it or one turn after it — two moves, no verse that needs a second verse"
    : s <= 40 ? "a short VERSE that sets the scene, then the HOOK, and the hook's last line closes the song — nothing is left hanging"
    : s <= 75 ? "VERSE 1 — HOOK — VERSE 2 (it moves the story on) — HOOK, the last hook with one line changed to land the ending"
    : s <= 135 ? "VERSE 1 — HOOK — VERSE 2 — HOOK — a BRIDGE that turns the idea over (new rhythm, new angle) — the last HOOK, bigger"
    : "a full song: a short opening line or two — VERSE 1 — HOOK — VERSE 2 — HOOK — VERSE 3 or a BRIDGE that turns the idea over — HOOK — an OUTRO that lets it go; every verse is new ground, never the first verse again";
  return `THE LENGTH IS ${len} AND THE SONG IS BUILT FOR IT — ${form}. It ends ON the video's last scene: no fade into a verse that never comes, no ending early.\n`;
}

/** THE CRAFT — what the song writer is told before the form of its answer. `genreLabel` is the beat's name. */
export function songCraft(o: { genreLabel: string; style?: Subgenre | null; note?: string; recent?: ReadonlyArray<PastSong> | null; featured?: number; seconds?: number }): string {
  const style = o.style ? `THE STYLE ASKED FOR — ${o.style.label} (${o.style.sound}). The flow, the phrasing, the slang and the production are THAT style's, not a general ${o.genreLabel} song's.\n` : "";
  const note = o.note ? `THE MAKER'S OWN WORDS ABOUT THE SOUND — "${o.note}". Build the song and its sound on them.\n` : "";
  return (
    `THIS SONG IS WRITTEN FOR THIS REQUEST AND COULD BELONG TO NO OTHER. Before you write a word, decide:\n` +
    `  1. THE ANGLE — the one specific story or point of view inside the request (who exactly, where, what just happened, what they want). A thin request is not a licence for a general song: invent the particulars — a named street, a time of night, one object, one thing somebody said.\n` +
    `  2. THE DETAILS — at least four concrete things you can see, hold or hear that only THIS story has. They are what the lines are made of; a line that could sit in any ${o.genreLabel} song is rewritten until it could not.\n` +
    `  3. THE HOOK — a phrase a listener has not heard as a hook before, short enough to shout back, that says this song's own idea. The title comes from it.\n` +
    `  4. THE FLOW — the rhyme pattern and rhythm of the lines, chosen for this ${o.style ? o.style.label : o.genreLabel} song (internal rhymes, where the stress falls, where a line is cut short) and held from verse to verse${o.featured ? `; a featured singer's verse changes the flow and the point of view — it is plainly a second person answering` : ""}.\n` +
    `  5. THE ARC — the last verse is somewhere the first was not: something has changed, been admitted or been decided.\n` +
    `NOT IN THIS SONG — the lines every generated song reaches for: ${SONG_CLICHES.map((c) => `"${c}"`).join(", ")}; and nothing that only says the artist is great, rich, winning or "up next" without a picture of it.\n` +
    (o.seconds ? songForm(o.seconds) : "") + style + note + recentLine(o.recent) +
    `THE SOUND — for this song "musicMood" is not a short phrase: it is the PRODUCTION BRIEF handed to the producer and the singer, in English, 30 to 45 words: the tempo in bpm, the drums, the two or three instruments that carry it, how the lead vocal is delivered (rapped or sung, the tone of voice, the energy — a sung lead is SUNG OUT in full voice: never whispered, half-whispered or hushed unless the style or the maker's words ask for it), and the feeling — all chosen for THIS song${o.style ? ` in the ${o.style.label} style` : ""}${o.note ? " and the maker's words" : ""}, so that two songs of the same genre never get the same brief. No artist or band names.\n`
  );
}

/** A production brief worth leading with (the writer's), against a few words about the mood. */
export const isSoundBrief = (mood: string | null | undefined): boolean => (mood || "").trim().split(/\s+/).filter(Boolean).length >= 14;

/** HOW A GENRE'S SINGER SINGS, when the song's own brief is not enough (the owner's ears, 2026-12-31). Two country songs
 *  were "extremely ai… bad bad". The same words were then sung four ways: as we asked that day ("warm and slightly gravelly,
 *  half-whispered") it was the one he did not pass; the SAME engine told the words below was "good". Country only: the
 *  rap, pop, rock and R&B of the same day he called fire, and they are asked for as they were. */
export const SINGER_LINES: Record<string, string> = {
  country: "The singer has a natural country drawl and sings out strong in full chest voice, natural vibrato at the ends of lines, close to the mic, recorded live in one room; no whispering, no autotune.",
};
const HUSHED = /\b(?:half[- ]|almost |barely |near[- ])?(?:whisper(?:ed|ing|y)?|murmur(?:ed|ing)?|hushed)\b/gi;

/** the long engine takes 2,000 characters of description; the one-minute one 300 (its own limit) */
export const SOUND_MAX_FULL = 900;

/** WHAT THE SINGER IS SENT (`max` characters at most, 300 unless told): the voice first (so it matches the artist), then the song's OWN
 *  production brief with the genre named before it — or, when the writer gave only a few words, the genre's standing
 *  description with those words after it, as it always was. `noIntro` is the short engine's "start singing at once". */
export function soundLine(o: { voiceSex?: string; genreLabel: string; fixed: string; mood?: string | null; noIntro?: string; /** SINGER_LINES for this genre */ singer?: string; max?: number }): string {
  const singer = (o.singer || "").trim();
  const max = Math.max(200, o.max || 300);
  // (a brief that asks for a whisper would undo the line that asks for the opposite)
  const mood = (o.mood || "").replace(/\s+/g, " ").trim().replace(HUSHED, (w) => (singer ? "sung out" : w));
  const voice = o.voiceSex || "";
  const tail = o.noIntro || "";
  const body = isSoundBrief(mood) ? `${o.genreLabel}. ${singer ? `${singer} ` : ""}${mood}` : `${o.fixed}.${tail} ${singer ? `${singer} ` : ""}${mood}`;
  if (!isSoundBrief(mood)) return `${voice}${body}`.trim().slice(0, max);
  // the brief is cut at a word, and the "no intro" ask is kept whole behind it
  const room = max - voice.length - tail.length;
  const cut = body.length <= room ? body : body.slice(0, room).replace(/\s+\S*$/, "");
  return `${voice}${cut}${tail}`.trim();
}

/** The hook of a written song: the line it repeats most (the first line when it repeats nothing). */
export function hookOf(captions: ReadonlyArray<string | null | undefined>): string {
  const norm = (l: string) => l.toLowerCase().replace(/[^\p{L}\p{N} ]+/gu, "").replace(/\s+/g, " ").trim();
  const lines = captions.flatMap((c) => (c || "").split(/\s*\/\s*/).map((l) => l.trim()).filter(Boolean));
  const seen = new Map<string, { n: number; line: string }>();
  for (const l of lines) { const k = norm(l); if (k) seen.set(k, { n: (seen.get(k)?.n || 0) + 1, line: seen.get(k)?.line || l }); }
  let best = { n: 0, line: "" };
  for (const v of seen.values()) if (v.n > best.n) best = v;
  return best.line || lines[0] || "";
}
