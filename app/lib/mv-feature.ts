/* A FEATURED VERSE — another cast member sings part of the song, in their own voice.
 *
 * The owner, 2026-11-21: "need a feature thing also (another cast member sings that part of the song in
 * their voice like real music)".
 *
 * How it is made:
 *   - the WRITER gives the featured co-star a verse of their own and marks those scenes ("singer": name);
 *   - the SONG is generated as one track, as always (the music engine has one singer);
 *   - the whole track is then RE-VOICED in the co-star's voice (the same re-voice "sing in my own voice"
 *     uses), giving two takes of one song — the same music, the same timing, two singers;
 *   - the takes are CROSS-FADED: the co-star's is heard while the co-star is SEEN singing — their own
 *     performance shot — and the lead's everywhere else, cut scenes included. The switch sits on the cut
 *     into and out of their shot, nudged to a breath between words when one is close by;
 *   - the PICTURE: in the co-star's performance scenes it is the co-star on camera, lip-synced to the
 *     finished track, which at that moment is their own voice.
 *
 * Pure and import-free (types aside): the pipeline does the audio, the page shows who sings what, the
 * tests hold the rules. */

import type { ShotRole } from "./mv-pace";

/** Who sings, or who is in a shot: -1 = the artist, 0… = a co-star, by their place in the cast. */
export type Who = number;
export const ARTIST: Who = -1;

/** The shortest music video a co-star can have a verse in: the artist needs a turn too. */
export const FEATURE_MIN_SECONDS = 20;

/** A stretch of the song a co-star sings. */
export type VoiceWindow = { who: Who; start: number; end: number };

/** A breath in the singing: a moment nobody is mid-word, where one voice can hand over to another. */
export type Gap = { t: number; gap: number };

/** The breaths in a song, from the words heard in it (each with when it starts and ends): the middle of
 *  every silence at least `minGap` seconds long between one word and the next. */
export function vocalGaps(words: Array<{ start: number; end: number }>, minGap = 0.28): Gap[] {
  const w = (words || []).filter((x) => x && Number.isFinite(x.start) && Number.isFinite(x.end) && x.end >= x.start).sort((a, b) => a.start - b.start);
  const out: Gap[] = [];
  for (let i = 0; i + 1 < w.length; i++) {
    const gap = w[i + 1].start - w[i].end;
    if (gap >= minGap) out.push({ t: (w[i].end + w[i + 1].start) / 2, gap });
  }
  return out;
}

/** Every place one sung word ends and the next begins — where a voice can change without splitting a
 *  word when there is no real breath close enough. */
export const wordJoins = (words: Array<{ start: number; end: number }>): Gap[] => vocalGaps(words, 0);

/** How far from a cut the hand-over may move to land in a breath (seconds) — on the side of the cut
 *  where NOBODY is seen singing. On a side where someone is, it may only move a hair. */
export const HANDOVER_REACH = 0.45;
const HANDOVER_HAIR = 0.12;

/** WHEN each co-star's voice is heard: while they are SEEN singing, and at no other time.
 *
 *  `singers[i]` is who sings scene i (the plan, or the maker's pick), `roles[i]` whether that scene is a
 *  performance, `D` the length of a scene. A co-star's voice is their PERFORMANCE shots — every cut scene
 *  is the artist's voice, whoever's verse it sits in. The voice changes at the cut into and out of their
 *  shot, moved to a breath when there is one within HANDOVER_REACH on the cut-scene side (so one singer
 *  does not hand over mid-word) and never further — and no more than a hair into a shot where the OTHER
 *  singer is seen singing. With no breath in reach it moves to the nearest place BETWEEN two words
 *  (`joins`) inside that same reach: a line may be shared, a word is not split between two voices.
 *
 *  It used to be wider: the voice changed anywhere in the cut scenes between the two singers'
 *  performances, aimed at where the co-star's written lines were sung, and the cut scene after their
 *  performance was theirs too. On a real song that ran a little behind its scenes, with few breaths in
 *  it, a co-star's voice came in at 11.7 s and went out at 27.8 s of a 30-second video — sixteen seconds,
 *  of which she was on screen singing for under five. For the rest the picture was the ARTIST, on a car
 *  and walking, his mouth moving: the owner's "the male singing some of the female lines" (2026-11-22).
 *  You hear a singer when you see them sing. */
export function voiceWindows(o: {
  singers: Who[]; roles: ShotRole[]; D: number; gaps?: Gap[];
  /** every boundary between two sung words (wordJoins) — the fallback when no breath is in reach */
  joins?: Gap[];
  /** WHEN each scene's own clip is really on screen (mv-pace.ts shotTimes) — a paced edit moves its cuts
   *  onto the beat, so a performance dealt 15–20 s may run 15.0–19.75. Without it a scene is its slot. */
  shots?: Array<{ start: number; end: number } | null | undefined>;
}): VoiceWindow[] {
  const n = Math.min(o.singers.length, o.roles.length);
  const D = o.D;
  if (!n || !(D > 0)) return [];
  const total = n * D;
  const performs = (i: number): boolean => i >= 0 && i < n && o.roles[i] === "perform";
  // whose voice each scene is: a co-star's only in a performance that is theirs
  const voice: Who[] = Array.from({ length: n }, (_, i) => (performs(i) && Number.isInteger(o.singers[i]) && o.singers[i] >= 0 ? o.singers[i] : ARTIST));
  const tidy = (l?: Gap[]): Gap[] => (l || []).filter((g) => g && Number.isFinite(g.t)).sort((a, b) => a.t - b.t);
  const gaps = tidy(o.gaps), joins = tidy(o.joins);
  const shotOf = (i: number): { start: number; end: number } => {
    const s = o.shots ? o.shots[i] : null;
    return s && Number.isFinite(s.start) && Number.isFinite(s.end) && s.end > s.start ? { start: Math.max(0, s.start), end: Math.min(total, s.end) } : { start: i * D, end: (i + 1) * D };
  };
  const nearest = (list: Gap[], cut: number, lo: number, hi: number): number => {
    let best = -1;
    for (const g of list) {
      if (g.t < lo || g.t > hi) continue;
      if (best < 0 || Math.abs(g.t - cut) < Math.abs(best - cut)) best = g.t;
    }
    return best;
  };
  /** the breath nearest a cut, no further from it than [lo, hi] — else the nearest place between two
   *  words in that reach — else the cut itself */
  const nearBreath = (cut: number, lo: number, hi: number): number => {
    const breath = nearest(gaps, cut, lo, hi);
    if (breath >= 0) return breath;
    const join = nearest(joins, cut, lo, hi);
    return join >= 0 ? join : cut;
  };
  const out: VoiceWindow[] = [];
  for (let i = 0; i < n; i++) {
    if (voice[i] < 0) continue;
    let j = i;
    while (j + 1 < n && voice[j + 1] === voice[i]) j++;
    // their shot(s), from the cut in to the cut out — a hair inside it at most (their mouth is on
    // screen), and outside it only as far as a breath close by, less still if the shot next door is
    // somebody else singing
    const a = shotOf(i).start, b = shotOf(j).end;
    const start = a <= 0.05 ? 0 : nearBreath(a, Math.max(0.05, a - (performs(i - 1) ? HANDOVER_HAIR : HANDOVER_REACH)), a + HANDOVER_HAIR);
    const end = b >= total - 0.05 ? total : nearBreath(b, b - HANDOVER_HAIR, Math.min(total - 0.05, b + (performs(j + 1) ? HANDOVER_HAIR : HANDOVER_REACH)));
    if (end - start > 0.25) out.push({ who: voice[i], start, end });
    i = j;
  }
  return out;
}

const num = (x: number): string => (Math.round(x * 1000) / 1000).toString();

/** The ffmpeg volume expression that is 1 inside these stretches and 0 outside, with a straight ramp
 *  `fade` seconds long centred on each edge. Two takes of the same song faded this way against each
 *  other always add up to one song: the music under the voices never dips or doubles. An edge at the very
 *  start or end of the song has no ramp. "0" when there is nothing to hear. */
export function envelopeExpr(windows: Array<{ start: number; end: number }>, total: number, fade = 0.12): string {
  const ws = (windows || []).filter((w) => w && w.end > w.start);
  if (!ws.length) return "0";
  const f = Math.max(0.02, fade);
  const parts = ws.map((w) => {
    const rise = w.start <= 0.001 ? "" : `clip((t-${num(w.start - f / 2)})/${num(f)},0,1)`;
    const fall = w.end >= total - 0.001 ? "" : `clip((${num(w.end + f / 2)}-t)/${num(f)},0,1)`;
    return rise && fall ? `${rise}*${fall}` : rise || fall || "1";
  });
  return parts.length === 1 ? parts[0] : `min(1,${parts.join("+")})`;
}

/** The whole mix: input 0 is the lead's take of the song, inputs 1… the co-stars' takes (`voices[k]` =
 *  the stretches co-star take k is heard in). Every take is brought to one format, faded by its
 *  envelope, and summed — the lead's envelope is whatever the others leave. Ends in [a]. */
export function featureMixFilter(voices: Array<Array<{ start: number; end: number }>>, total: number, fade = 0.12): string {
  const exprs = voices.map((w) => envelopeExpr(w, total, fade));
  const lead = `max(0,1-(${exprs.join("+") || "0"}))`;
  // small audio frames, so a ramp a tenth of a second long is a ramp and not three steps
  const prep = "aresample=44100,aformat=sample_fmts=fltp:channel_layouts=stereo,asetnsamples=n=256:p=0";
  const f: string[] = [`[0:a]${prep},volume='${lead}':eval=frame[m0]`];
  exprs.forEach((e, k) => f.push(`[${k + 1}:a]${prep},volume='${e}':eval=frame[m${k + 1}]`));
  f.push(`${exprs.map((_, k) => `[m${k}]`).join("")}[m${exprs.length}]amix=inputs=${exprs.length + 1}:normalize=0:dropout_transition=0[a]`);
  return f.join(";");
}

/* ---- which octave the co-star sings in ----
 * The re-voice keeps whatever pitch the song was sung at, and can move the VOCAL (never the music) by an
 * octave — an octave keeps the song in key. The first cut of this moved it by the two singers' sexes: a
 * woman's verse on a man's song went UP an octave. Then the songs were measured (2026-11-22, six finished
 * videos): the music engine's lead sits at about 250–280 Hz WHATEVER its sex — a tenor's range, and a
 * comfortable one for a woman. An octave up from there is over 500 Hz. So the octave is chosen from where
 * the song actually is and where the co-star's voice naturally sits: it moves only when that is clearly
 * the better fit. */

/** Where a sung voice is comfortable, by the singer's sex (Hz — the middle of an everyday pop range). */
export const SING_CENTRE: Record<"m" | "f", number> = { f: 290, m: 165 };
/** Where the music engine's lead vocal has sat when measured (see above) — the stand-in when a song's
 *  own pitch cannot be read. */
export const TYPICAL_LEAD_HZ = 265;

/** A move must be better than staying by this much (in octaves) — a near-tie never moves the verse. Small
 *  enough that a man's verse comes down across the whole range the engine's leads were measured at
 *  (247–281 Hz), so two songs a few hertz apart are not treated differently. */
export const OCTAVE_MARGIN = 0.1;

/** How far to move the co-star's VOCAL, in semitones: -12, 0 or +12. `leadHz` is where the song's vocal
 *  sits (null = could not be read). The verse stays where the song is unless an octave away is closer to
 *  the singer's own range by OCTAVE_MARGIN. */
export function octaveShiftFor(leadHz: number | null | undefined, singer: "m" | "f" | undefined): -12 | 0 | 12 {
  if (singer !== "m" && singer !== "f") return 0;
  const f = leadHz && leadHz > 60 && leadHz < 900 ? leadHz : TYPICAL_LEAD_HZ;
  const off = (s: number): number => Math.abs(Math.log2((f * Math.pow(2, s / 12)) / SING_CENTRE[singer]));
  const down = off(-12), stay = off(0), up = off(12);
  if (down < up) return stay - down > OCTAVE_MARGIN ? -12 : 0;
  return stay - up > OCTAVE_MARGIN ? 12 : 0;
}

/** That move, in the words the re-voice model takes (its two settings are simply an octave up and an
 *  octave down, whoever is singing). */
export const pitchChangeOf = (shift: number): "no-change" | "male-to-female" | "female-to-male" => (shift > 0 ? "male-to-female" : shift < 0 ? "female-to-male" : "no-change");

/** HOW LOUD the co-star's vocal is asked for, against the re-voice model's own setting (dB).
 *
 *  The re-voice hands back the song with its vocal further FORWARD than it was. Measured 2026-11-22, each
 *  song split into its vocal and its music before and after: a custom-trained voice on a pop song — vocal
 *  5.6 dB down, music 7.4 dB down; the model's stand-in voice on a rap song — vocal 2.7 down, music 4.3
 *  down. Either way the vocal comes back 1.6–1.8 dB hotter against the music than the song had it. Once
 *  the take is brought back to the song's level, a co-star's verse is that much louder than the lead's
 *  either side of it (the first live featured verse: the guest about 2 dB over the lead where she handed
 *  back). Asked for 1.7 dB lower, the take came back with the song's own balance to 0.2 dB (vocal against
 *  music +1.0 dB, the song +0.8) — so across a hand-over neither the voice nor the music changes level.
 *  Only a featured take is asked for this way: a video sung whole in one voice has no other voice to be
 *  level with, and keeps the balance it was approved at. */
export const FEATURE_VOCAL_TRIM_DB = -1.7;

/** How far take `b` runs BEHIND take `a` of the same song, in seconds (negative = ahead): the shift at
 *  which they line up best. The re-voice hands back the same song, but re-encoded, and an encoder may add
 *  a few hundredths of a second at the front — enough to hear as a flutter while two takes are faded
 *  across each other. Both are mono samples at `sr` Hz; looks `maxLag` seconds either way. 0 when there
 *  is too little to compare or nothing lines up. */
export function bestLag(a: Float32Array, b: Float32Array, sr: number, maxLag = 0.25): number {
  const n = Math.min(a.length, b.length);
  const L = Math.round(maxLag * sr);
  if (!(sr > 0) || n < L * 4 || L < 1) return 0;
  let best = 0, bestScore = -Infinity, zero = 0;
  for (let lag = -L; lag <= L; lag++) {
    let s = 0;
    const from = Math.max(0, -lag), to = Math.min(n, n - lag);
    for (let i = from; i < to; i++) s += a[i] * b[i + lag];
    s /= Math.max(1, to - from);
    if (lag === 0) zero = s;
    if (s > bestScore) { bestScore = s; best = lag; }
  }
  // only a clear winner moves anything: an ambiguous match leaves the take where it was
  if (!(bestScore > 0) || bestScore < zero * 1.02) return 0;
  return best / sr;
}

/** The featured co-stars of a video, from its scenes: who sings at least one scene, in cast order. */
export function featuredIn(singers: Who[]): Who[] {
  return Array.from(new Set(singers.filter((w) => Number.isInteger(w) && w >= 0))).sort((x, y) => x - y);
}

/** The roles of a video that has a featured verse. A co-star with a verse must be SEEN singing it, so
 *  there have to be two performances — and, where the video is long enough, a cut scene between them for
 *  the voice to change in. Five scenes and up already are that (the director's cadence, passed in); a
 *  shorter video is dealt its own: two scenes = the artist's performance, then the co-star's; three or
 *  four = performance, cut scene, performance(, cut scene). */
export function featureRoles(cadence: ShotRole[]): ShotRole[] {
  const n = cadence.length;
  if (n >= 5 && cadence.filter((r) => r === "perform").length >= 2) return cadence.slice();
  if (n <= 1) return cadence.slice();
  if (n === 2) return ["perform", "perform"];
  return Array.from({ length: n }, (_, i) => (i % 2 === 0 ? "perform" : "broll")) as ShotRole[];
}

/** WHO SINGS EACH SCENE of a video with a featured verse. The artist opens. Each featured co-star takes
 *  one PERFORMANCE that is not the artist's first — the nearest to the middle of the song first — and
 *  everything else is the artist's. `roles` should already be featureRoles(). All the artist's (-1) when
 *  the video is too short to share.
 *  (The cut scene after their performance used to be dealt to them as well. A cut scene shows whoever it
 *  shows — usually the artist — so their voice played over somebody else's face: see voiceWindows.) */
export function defaultFeaturePlan(roles: ShotRole[], D: number, featured: Who[]): Who[] {
  const n = roles.length;
  const plan: Who[] = Array.from({ length: n }, () => ARTIST);
  if (n < 2 || n * D < FEATURE_MIN_SECONDS || !featured.length) return plan;
  const first = roles.findIndex((r) => r === "perform");
  const free = roles.map((r, i) => (r === "perform" && i !== first ? i : -1)).filter((i) => i >= 0);
  const mid = (n - 1) / 2;
  // A FEATURE HAS BARS (the owner, 2026-12-31: "give the features bars or lyrics to sing"): in a video of a
  // minute or more one five-second line is not a verse, so each featured singer takes more than one
  // performance — as many as leave the artist at least half of them (featureShare) — the nearest to the
  // middle first, then the ones nearest that, so their lines sit together.
  const each = featureShare(roles, D, featured.length);
  for (const who of featured) {
    if (!free.length) break;
    free.sort((x, y) => Math.abs(x - mid) - Math.abs(y - mid) || x - y);
    const anchor = free.shift() as number;
    plan[anchor] = who;
    for (let k = 1; k < each && free.length; k++) {
      free.sort((x, y) => Math.abs(x - anchor) - Math.abs(y - anchor) || x - y);
      plan[free.shift() as number] = who;
    }
  }
  return plan;
}

/** How many performances EACH featured singer takes: one in a short video; in a video of a minute or more,
 *  as many as leave the artist at least half of all the performances — never more than four. */
export const FEATURE_BARS_SECONDS = 60;
export function featureShare(roles: ShotRole[], D: number, featuredCount: number): number {
  if (!(featuredCount > 0) || roles.length * D < FEATURE_BARS_SECONDS) return 1;
  const performs = roles.filter((r) => r === "perform").length;
  return Math.min(4, Math.max(1, Math.floor(Math.floor(performs / 2) / featuredCount)));
}

/** Is a plan of who-sings-what worth making? A co-star's verse only counts if they have a PERFORMANCE in
 *  it (else they are heard and never seen), and the artist must keep a performance too. */
export function planIsSound(singers: Who[], roles: ShotRole[]): boolean {
  const feat = featuredIn(singers);
  if (!feat.length) return false;
  const seen = (w: Who) => singers.some((s, i) => s === w && roles[i] === "perform");
  return feat.every(seen) && singers.some((s, i) => (s < 0 || !Number.isInteger(s)) && roles[i] === "perform");
}

/* A SONG THE MAKER BROUGHT — WHERE THE FEATURE IS SEEN SINGING (the owner, 2026-12-31: "if customer brings song, it would
 * need to judge voices for the parts to make sure they are sang properly" — and, the same day: "remember a certain song
 * could have the same singer trying different octaves and tones also").
 *
 * So what is heard NEVER decides, on its own, that a song has two singers: one singer changes octave. The MAKER says it
 * has a second voice — by picking a feature for it — and the listening only answers WHERE: the song's lead vocal, scene by
 * scene (median Hz — music-video-pipeline.server.ts → sceneVoiceHz; null where too little is sung to tell), falls into two
 * groups a clear step apart (HEARD_SPLIT_SEMITONES) or it does not.
 *   · a clear step, and a feature picked: the feature is seen singing the OTHER group's stretches, and is given a
 *     performance in them. The artist's group is the one their gender says (a man's is the low one) when the two differ
 *     in gender — else the one heard first: the artist opens. The artist keeps a performance in a stretch of their own.
 *   · no clear step (two voices alike, or too little to tell): split false — the caller deals the feature the plan a
 *     song of ours gets (defaultFeaturePlan), and the maker switches who sings a scene on the storyboard.
 *   · NO FEATURE PICKED: split false, always. The artist sings it all, octave jumps and all.
 * Either way nothing of a brought song is ever re-voiced (the pipeline). */
export const HEARD_SPLIT_SEMITONES = 7;
/** A stretch counts as SUNG only when the tracker found a voice in a fair share of it: an instrumental break still reads
 *  as a pitch (the bass), off a handful of frames. Half the song's typical count, or it is "could not tell". */
export function voicedOnly(hz: ReadonlyArray<number | null | undefined>, frames: ReadonlyArray<number>): Array<number | null> {
  const counts = frames.filter((c) => c > 0).slice().sort((x, y) => x - y);
  const typical = counts.length ? counts[Math.floor(counts.length / 2)] : 0;
  return hz.map((v, i) => (typeof v === "number" && v > 0 && typical > 0 && (frames[i] || 0) >= typical * 0.5 ? v : null));
}
export function heardPlan(cadence: ShotRole[], hz: ReadonlyArray<number | null | undefined>, o: { artist?: "m" | "f"; feature?: Who | null; featureGender?: "m" | "f" } = {}): { roles: ShotRole[]; singers: Who[]; split: boolean; other: number[] } {
  const n = cadence.length;
  const roles = cadence.slice();
  const singers: Who[] = Array.from({ length: n }, () => ARTIST);
  const feat = typeof o.feature === "number" && Number.isInteger(o.feature) && o.feature >= 0 ? o.feature : null;
  const none = { roles: cadence.slice(), singers: singers.slice(), split: false, other: [] as number[] };
  if (feat === null) return none;
  const at = (i: number): number | null => { const v = hz[i]; return typeof v === "number" && Number.isFinite(v) && v > 0 ? Math.log2(v) * 12 : null; };
  const voiced = Array.from({ length: n }, (_, i) => i).filter((i) => at(i) !== null);
  if (voiced.length < 2) return none;
  const sorted = voiced.slice().sort((x, y) => (at(x) as number) - (at(y) as number) || x - y);
  let cut = -1, gap = 0;
  for (let k = 1; k < sorted.length; k++) { const g = (at(sorted[k]) as number) - (at(sorted[k - 1]) as number); if (g > gap) { gap = g; cut = k; } }
  if (!(cut > 0 && gap >= HEARD_SPLIT_SEMITONES)) return none;
  const low = sorted.slice(0, cut), high = sorted.slice(cut);
  const byGender = !!o.artist && !!o.featureGender && o.featureGender !== o.artist;
  const artistLow = byGender ? o.artist === "m" : low.includes(voiced[0]);
  const other = (artistLow ? high : low).slice().sort((x, y) => x - y);
  const mid = (n - 1) / 2;
  if (!other.some((i) => roles[i] === "perform")) roles[other.slice().sort((x, y) => Math.abs(x - mid) - Math.abs(y - mid) || x - y)[0]] = "perform";
  for (const i of other) if (roles[i] === "perform") singers[i] = feat;
  const mine = Array.from({ length: n }, (_, i) => i).filter((i) => !other.includes(i));
  if (mine.length && !mine.some((i) => roles[i] === "perform")) roles[mine.find((i) => at(i) !== null) ?? mine[0]] = "perform";
  return { roles, singers, split: true, other };
}

/* WHERE A FEATURED LINE IS REALLY SUNG (2026-12-31 — heard on the bench songs of a minute: the full-length
 * engine put a twelve-second break in a rock song and ran a rap a scene late, so a featured singer's voice —
 * which goes with her PICTURE, the scene she was dealt — landed on the line before hers, or on a guitar
 * break, and her own written line was sung by the artist. Two of three featured songs.)
 *
 * The voice still goes with the picture. What moves is the PICTURE: once the song is sung, her written line
 * is found among the words that were heard, and her performance scene changes places with the artist's
 * scene that is on screen while that line is sung. Voice, face and words are then in the same five seconds.
 * A line that cannot be found for sure (the listener mishears sung words) moves nothing. */

const lineTokens = (s: string): string[] => (s || "").toLowerCase().replace(/[^\p{L}\p{N}' ]+/gu, " ").split(/\s+/).filter(Boolean);

/** How much of a line must be heard in one place for the place to be believed. */
export const FEATURE_LINE_MATCH = 0.6;

/** Where a written line is sung, among the heard words: the stretch that holds most of its words (`score` =
 *  the share of them found there). Sung twice — a hook — the stretch nearest `near` seconds is taken. */
export function lineSpan(heard: ReadonlyArray<{ word: string; start: number; end: number }>, caption: string, near = 0): { start: number; end: number; score: number } | null {
  const want = lineTokens((caption || "").replace(/\s*\/\s*/g, " "));
  const words = heard.map((w) => ({ t: lineTokens(w.word).join(""), start: w.start, end: w.end })).filter((w) => w.t);
  if (want.length < 3 || words.length < 3) return null;
  const sizes = [...new Set([want.length, Math.max(2, Math.round(want.length * 0.75)), Math.round(want.length * 1.3)])];
  let best: { start: number; end: number; score: number } | null = null;
  for (let a = 0; a < words.length; a++) {
    for (const L of sizes) {
      const b = Math.min(words.length, a + L);
      if (b - a < 2) continue;
      const bag = new Map<string, number>();
      for (let k = a; k < b; k++) bag.set(words[k].t, (bag.get(words[k].t) || 0) + 1);
      let hit = 0;
      for (const w of want) { const n = bag.get(w) || 0; if (n > 0) { hit++; bag.set(w, n - 1); } }
      const score = hit / want.length - Math.max(0, b - a - want.length) * 0.01;
      const cand = { start: words[a].start, end: words[b - 1].end, score };
      const mid = (c: { start: number; end: number }) => Math.abs((c.start + c.end) / 2 - near);
      // (the fuller match wins; two as full as each other — a hook sung twice — the nearer one)
      if (!best || score > best.score + 0.02 || (Math.abs(score - best.score) <= 0.02 && mid(cand) < mid(best))) best = cand;
    }
  }
  return best;
}

/** Which featured performances change places with which of the artist's scenes: `from` the scene she was
 *  dealt, `to` the scene on screen while her line is sung. Never the artist's opening performance, never
 *  another featured singer's scene, and nothing when the line is not found for sure. */
export function featureMoves(o: {
  captions: ReadonlyArray<string | null | undefined>; singers: Who[]; roles: ShotRole[]; D: number;
  heard: ReadonlyArray<{ word: string; start: number; end: number }>;
}): Array<{ who: Who; from: number; to: number; at: number; score: number }> {
  const n = o.singers.length;
  const first = o.roles.findIndex((r) => r === "perform");
  const taken = new Set<number>();
  const moves: Array<{ who: Who; from: number; to: number; at: number; score: number }> = [];
  for (let i = 0; i < n; i++) {
    if (!(o.singers[i] >= 0) || o.roles[i] !== "perform") continue;
    const span = lineSpan(o.heard, o.captions[i] || "", (i + 0.5) * o.D);
    if (!span || span.score < FEATURE_LINE_MATCH) continue;
    const to = Math.min(n - 1, Math.max(0, Math.floor((span.start + span.end) / 2 / o.D)));
    if (to === i) { taken.add(i); continue; }
    if (to === first || o.singers[to] >= 0 || taken.has(to)) continue;
    moves.push({ who: o.singers[i], from: i, to, at: Math.round(span.start * 10) / 10, score: Math.round(span.score * 100) / 100 });
    taken.add(to);
  }
  return moves;
}

/* THE STAR IS FITTED TO THEIR OWN OCTAVE TOO. Owner, 2026-12-31, of a rock song sung "in the cast's own voices": "Rock
 * had me thinking it wasn't using the cast voices." Measured on that song's vocal track: the star, a man, sang at 304 Hz
 * — the same register as the woman featured beside him (334 Hz) and nearly an octave over where a man's voice sits —
 * while the man featured on it had been brought down to 167 Hz by the rule above. A voice model learned from someone's
 * speaking voice and made to sing an octave over it does not sound like them. The star's vocal now moves the same way,
 * but only when it is CLEARLY in the wrong octave (a wider margin than a co-star's: the star carries the whole song,
 * and the rap at 199 Hz and the R&B at 235–275 Hz he raised nothing about stay where they are):
 *   a man's lead over ~263 Hz comes down an octave; a woman's under ~182 Hz goes up one. */
export const STAR_OCTAVE_MARGIN = 0.35;
export function starOctaveShift(leadHz: number | null | undefined, singer: "m" | "f" | undefined): -12 | 0 | 12 {
  if (singer !== "m" && singer !== "f") return 0;
  if (!(leadHz && leadHz > 60 && leadHz < 900)) return 0; // (unlike a co-star's verse: a pitch that could not be read moves nothing)
  const off = (s: number): number => Math.abs(Math.log2((leadHz * Math.pow(2, s / 12)) / SING_CENTRE[singer]));
  const down = off(-12), stay = off(0), up = off(12);
  if (down < up) return stay - down > STAR_OCTAVE_MARGIN ? -12 : 0;
  return stay - up > STAR_OCTAVE_MARGIN ? 12 : 0;
}

/* THE STAR'S OCTAVE, STRETCH BY STRETCH (the owner's ears, 2026-12-31: of five songs in cast voices, "Fire accept for the
 * country one"). Measured on that song: the star, a man, sang at 150–185 Hz — and from 0:22 to 0:42 at 280–360 Hz. The
 * engine's singer took the chorus up an octave, the cast voice was put on it up there too, and the whole-song rule above
 * read a median of 147 Hz and moved nothing. So the vocal is also read in half-second slices, and a stretch is sung an
 * octave off the rest of the song when ALL of this holds:
 *   - it is clearly in the wrong octave for the star (the whole-song test, after the whole-song move);
 *   - it is a LEAP: seven semitones or more from where the rest of the song sits. A rap that hovers at 240–270 Hz is one
 *     voice near a line, not two octaves — flipping slices of it would be worse than leaving it (those songs he called fire);
 *   - it lasts two seconds or more (one high note, a shout, an ad-lib is singing);
 *   - a breath or a beat nobody could be read in (up to a second) does not end it.
 * When most of the song is "wrong" there is no rest to leap from, and that is the whole-song rule's to decide.
 * `hz[i]` = the lead vocal's median pitch in slice i (null = could not tell). */
export const STRETCH_STEP_SECONDS = 0.5;
export const STRETCH_MIN_SECONDS = 2;
export const STRETCH_LEAP_SEMITONES = 7;
export function starOctaveStretches(hz: ReadonlyArray<number | null | undefined>, singer: "m" | "f" | undefined, base: -12 | 0 | 12 = 0, step = STRETCH_STEP_SECONDS, total?: number): Array<{ start: number; end: number; shift: -12 | 12 }> {
  if (singer !== "m" && singer !== "f") return [];
  const k = Math.pow(2, base / 12);
  const at = hz.map((v) => (typeof v === "number" && v > 60 && v < 900 ? v * k : null));
  const first = at.map((v) => (v === null ? null : starOctaveShift(v, singer)));
  const rest = at.filter((v, i): v is number => v !== null && first[i] === 0).sort((p, q) => p - q);
  const read = at.filter((v) => v !== null).length;
  if (!rest.length || rest.length < read * 0.4) return [];
  const ref = rest[Math.floor(rest.length / 2)];
  const s = at.map((v, i) => (v === null ? null : first[i] !== 0 && Math.abs(12 * Math.log2(v / ref)) >= STRETCH_LEAP_SEMITONES ? first[i] : 0));
  const out: Array<{ start: number; end: number; shift: -12 | 12 }> = [];
  for (let i = 0; i < s.length; ) {
    const sh = s[i];
    if (sh !== -12 && sh !== 12) { i++; continue; }
    let last = i;
    for (;;) {
      let g = last + 1;
      while (g < s.length && s[g] === null) g++;
      if (g < s.length && s[g] === sh && (g - last - 1) * step <= 1 + 1e-9) last = g; else break;
    }
    const start = i * step, end = Math.min(typeof total === "number" && total > 0 ? total : Infinity, (last + 1) * step);
    if (end - start >= STRETCH_MIN_SECONDS - 1e-9) out.push({ start, end, shift: sh });
    i = last + 1;
  }
  return out;
}

/** …and each stretch is cut AT A BREATH where there is one near: the slices are half a second wide, and a join in the middle
 *  of a held note is heard as the note dropping an octave. `starts` = where singing picks up (mv-song.ts breathStarts),
 *  `ends` = where sung phrases end; an edge moves to the nearest within `reach` seconds, else stays. */
export function snapStretches<T extends { start: number; end: number }>(stretches: ReadonlyArray<T>, starts: ReadonlyArray<number>, ends: ReadonlyArray<number>, reach = 0.6): T[] {
  const near = (t: number, list: ReadonlyArray<number>): number => {
    let best = t, far = reach + 1e-9;
    for (const x of list) { const d = Math.abs(x - t); if (Number.isFinite(x) && d <= far) { far = d; best = x; } }
    return best;
  };
  return stretches.map((s) => {
    const start = Math.max(0, near(s.start, starts) - 0.06), end = near(s.end, ends) + 0.06;   // (a hair of room: the ramp sits in the quiet)
    return end - start > 0.5 ? { ...s, start, end } : { ...s };
  });
}

/* THE SINGER'S GRIT, KEPT UNDER A CAST VOICE (the owner's ears, 2026-12-31). A cast member's singing voice is their
 * SPEAKING voice put on the song's vocal, and a speaking voice has no rasp and no belt: of a rock song he said "the first
 * sample the voice has rasp and passion, raj version does not sound good". Measured on the same take, the re-voiced
 * vocal was 2–3 dB duller above 4 kHz and 8 kHz than the engine's singer. Five versions of that take were sent; his pick —
 * "Rock 5 much better" — was the cast voice with the ORIGINAL SINGER'S vocal layered back on top above 2.5 kHz: the
 * rasp, the breath and the bite live up there, the identity of a voice below it.
 *
 * So wherever a cast voice is put on the song (the star's whole vocal, a featured singer's windows), the top of the
 * singer's own vocal track is laid over it. EVERY genre, at the strength he picked: pop and R&B were sent both ways
 * (the air alone above 6.5 kHz, and this) and of this he said "Definitely better that way". */
export type Grit = { hz: number; gain: number };
export function gritLayer(_genre?: string | null): Grit {
  return { hz: 2500, gain: 0.8 };
}
/** The ffmpeg filter: input 0 = the re-voiced song, input 1 = the original singer's vocal track (the same song to the
 *  sample). With `windows`, the layer is heard only inside them (a featured singer's stretches). */
export function gritFilter(g: Grit, windows?: ReadonlyArray<{ start: number; end: number }> | null): string {
  const w = (windows || []).filter((x) => Number.isFinite(x.start) && Number.isFinite(x.end) && x.end > x.start);
  const gain = w.length
    ? `volume=volume='if(${w.map((x) => `between(t,${x.start.toFixed(2)},${x.end.toFixed(2)})`).join("+")},${g.gain},0)':eval=frame`
    : `volume=${g.gain}`;
  return `[1:a]highpass=f=${g.hz}:poles=2,${gain}[g];[0:a][g]amix=inputs=2:normalize=0:duration=first,alimiter=limit=0.97[o]`;
}
