/* THE LEAN SCENE ENGINE — the pure part (2026-12-06). The owner, of two bench clips made as ONE Kling call for three shots
 * with a plain short prompt and one clean start picture (HANDOFF/films/kling3-vs-kling4.mp4, multishot-test-mei-omar.mp4):
 * "Why do those both look so much better than the films were making in the app lol" — then "Fix our shit. Run it through
 * Kling 4." The app's films are 9–13 separate Kling 3 takes, each told ~2,500 characters of stacked rules, each from a
 * redrawn still, then trimmed, sped up, re-voiced and joined. This is LESS engine: one Kling 4 call per scene.
 *
 * What is decided here, and only here (no server, no fal, no database — the server part is lean-scenes.server.ts):
 *   - THE SWITCH: ACTED_LEAN — "admin" (the default: only a film an admin account started), "on" (everyone), "off" (none:
 *     today's engine, byte for byte).
 *   - WHO CAN BE MADE THIS WAY: a cast of our stock actors (each with element pictures) and people the story invented (no
 *     picture of their own) — never a shop's own face, a creature, a cartoon, the film's thing, or a voice the maker chose.
 *   - THE CALLS: a SCENE is a run of consecutive shots in one place (the engine's own place rule: film-seeds.ts). Each scene
 *     is ONE call to fal's `kling/v4/reference-to-video`, split into more when its shots pass Kling 4's 30 seconds. Each
 *     shot is told plainly and briefly: its framing, who is in it, the speaker as `@ElementN says: "<line>"`, what happens in
 *     one sentence; and the call is told ONE global line — the genre's look and the realism words. No rule stacks.
 *   - THE BODY of each call (leanRequestBody): the scene's place picture as the first frame, the stock actors in the call as
 *     elements (their bound Kling voice on at most three), 1080p, the still's own frame.
 *
 * Kling 4 on fal (schema kling_v4_reference-to-video.json, read 2026-12-06): `multi_prompt` shots of 1–30 s, each prompt
 * ≤ 512 characters, the video as long as the shots add up to; `duration` 3–30; `elements` ≤ 7, "Up to 3 elements may carry
 * a voice_id"; `resolution` 720p | 1080p | 4k; aspect 16:9 | 9:16 | 1:1 | 4:3 | 3:4 | 21:9 | auto. $0.235 a second at 1080p. */
import { soapFigureOpen } from "./soap-film-cast.ts";
import { enginePlaceWheres, placeKeyOf, SPEAKER_LABEL } from "./film-seeds.ts";
import { wordless } from "./acted-staging.ts";
import { feelingOf, lightDies, lightsOutShots, readsOf } from "./acted-grammar.ts";
import { ELEMENT_CAST_IDS, ELEMENT_FIGURE_IDS, asName, nameToken, stockIdOfFace } from "./take-elements.ts";
import { STOCK_CHARACTERS, PREVIEW_STOCK_CHARACTERS } from "./stock-characters.ts";
import { ACTED_CALL_MAX_SECONDS, lightIn } from "./film-length.ts";
import { AVATAR_VOICE_IDS, isPersonalVoice } from "./avatar-voice-catalog.ts";
import { namedAgain, placeChangeIn, placeStateAt, sameOpening } from "./place-state.ts";

/* ---- the switch ---------------------------------------------------------------------------------------------------- */

type Env = Record<string, string | undefined>;
/** THE SWITCHES, WHERE THERE IS NO SERVER (12-19, the review of the whole-shot repair). The film page prices a written script
 *  in the BROWSER (web.film.tsx → leanRunSeconds), and a browser has no `process`: a bare `process.env` there throws, and the
 *  page goes down with it. Everything the PRICE reads takes its switches from here; the page is handed the server's own values
 *  (priceEnvOf, in the loader) and passes them back in, so what it quotes is what the action takes. */
export const procEnv = (): Env => (typeof process !== "undefined" && process.env ? process.env : {});
/** The switches the price reads — on/off words, nothing secret — for the loader to send to the page. */
export const PRICE_SWITCHES = ["LEAN_PLAIN", "LEAN_WHOLE_SHOT", "LEAN_SHOT_FLOOR", "LEAN_QUICK_SHOTS", "LEAN_LAST_REACTION"] as const;
export const priceEnvOf = (env: Env = procEnv()): Record<string, string> => Object.fromEntries(PRICE_SWITCHES.filter((k) => typeof env[k] === "string" && env[k] !== "").map((k) => [k, String(env[k])]));
export type LeanMode = "admin" | "on" | "off";
/** ACTED_LEAN: "off" — none; "admin" — only a film an admin started; anything else (UNSET included) — "on": every film. */
export function leanMode(env: Env = process.env): LeanMode {
  const v = String(env.ACTED_LEAN ?? "").trim().toLowerCase();
  // (unset = ON for every customer — 2026-12-09, the owner: "Customers need to get the new engines… all changes we made
  //  need to go live". "admin" keeps it to operators; "off" is the kill switch)
  return v === "off" ? "off" : v === "admin" ? "admin" : "on";
}
/** A STOCK ACTOR'S VOICE on the lean engine (2026-12-06). The owner, hearing the same two lines with OMAR's bound clone and
 *  with Kling's own voices: "Klings own voices sound better honestly" — the clones copy their sample's reading, and some were
 *  read flat (OMAR's spans 4 semitones). His worry — "cartoon characters or uniquely casted voices that have lisp or desired
 *  sound that customer is trying to replicate" — never reaches this path: a voice the maker chose, a cartoon or a creature
 *  sends the film to today's engine (leanCastOf), which re-voices every line in that voice.
 *  …but unbound, Kling picks the voice afresh in every call, and a film is several calls: OMAR's calm lines came out at 97 Hz
 *  in one call and 126 Hz in another, and the owner, hearing the three: "his voice changes". So the clone STAYS bound — made
 *  from a sample of Kling's OWN lively reading of that actor (take-elements.ts → VOICE_SAMPLE_V): Kling's sound, the same
 *  voice in every call.
 *  LEAN_STOCK_VOICES: "kling" — no voice bound (Kling voices each actor from their picture, call by call); anything else
 *  (unset included) — "clone": each stock actor's Kling clone is bound. */
export function leanStockVoices(env: Env = process.env): "kling" | "clone" {
  return String(env.LEAN_STOCK_VOICES ?? "").trim().toLowerCase() === "kling" ? "kling" : "clone";
}
/** Whether this film may be made lean, by the switch and who started it. */
export const leanAllowed = (mode: LeanMode, startedByAdmin: boolean): boolean => mode === "on" || (mode === "admin" && startedByAdmin);

/* ---- the endpoint, its limits, its price --------------------------------------------------------------------------- */

export const LEAN_MODEL = "kling/v4/reference-to-video";
export const LEAN_RESOLUTION = "1080p";
/** fal's price for Kling 4 at 1080p with no video input, per second of output (read 2026-12-06). */
export const LEAN_PER_SECOND = 0.235;
/** THE TWO KLING 4 ENGINES THE LEAN PATH RUNS ON (fal's schemas, read 2026-12-06). Kling 4: shots as `multi_prompt`, 3–30 s a
 *  call, 1080p, voices bound to elements. Kling 4 FLASH — the faster, cheaper draft: ONE `prompt` (no multi_prompt in its
 *  schema: the shots are written "Shot 1 (3s): …" in it, as Kling's own guide writes them), 3–20 s a call, 720p only, and
 *  "Flash does not accept voices" — each call voices its people anew. */
export type LeanEngineKey = "kling4" | "kling4flash" | "kling4720" | "seedance25" | "seedance25720" | "wan30" | "wan30720";
export type LeanEngine = { key: LeanEngineKey; model: string; name: string; resolution: "1080p" | "720p"; maxSeconds: number; voices: boolean; multiPrompt: boolean; perSecond: number; /** "seedance": Seedance 2.5 reference-to-video (its own body: pictures only, @ImageN, no first-frame field) */ family?: "seedance" | "wan"; /** the longest take of a chained film ("" — ACTED_CALL_MAX_SECONDS) */ chainMax?: number };
export const LEAN_ENGINES: Readonly<Record<LeanEngineKey, LeanEngine>> = {
  kling4: { key: "kling4", model: LEAN_MODEL, name: "Kling 4", resolution: "1080p", maxSeconds: 30, voices: true, multiPrompt: true, perSecond: LEAN_PER_SECOND },
  kling4flash: { key: "kling4flash", model: "kling/v4/flash/reference-to-video", name: "Kling 4 Flash", resolution: "720p", maxSeconds: 20, voices: false, multiPrompt: false, perSecond: 0.094 },
  // (THE FOUR ACTED ENGINES — the owner, 2026-12-20: "Those should be the only options" (Kling 4 720/1080p, Seedance 720/1080p)
  //  "we need the acted to be setup similarly to our Kling. Run max allotted seconds per clip and join them for continuiety".
  //  Kling 4 at 720p: the same path at fal's 720p rate. Seedance 2.5 (fal's schema, read 2026-12-20): pictures only (up to 30),
  //  named @ImageN, a duration string "4"–"30", its own sound and voices (none bound: a voice may differ from take to take),
  //  NO first-frame field — the take is told its first picture is where it opens. Each take as long as one call may run: 30 s.)
  kling4720: { key: "kling4720", model: LEAN_MODEL, name: "Kling 4 · 720p", resolution: "720p", maxSeconds: 30, voices: true, multiPrompt: true, perSecond: 0.157 },
  seedance25: { key: "seedance25", model: "bytedance/seedance-2.5/reference-to-video", name: "Seedance 2.5", resolution: "1080p", maxSeconds: 30, voices: false, multiPrompt: false, perSecond: 1.164, family: "seedance", chainMax: 30 },
  seedance25720: { key: "seedance25720", model: "bytedance/seedance-2.5/reference-to-video", name: "Seedance 2.5 · 720p", resolution: "720p", maxSeconds: 30, voices: false, multiPrompt: false, perSecond: 0.473, family: "seedance", chainMax: 30 },
  // (WAN 3.0 — the owner, 2026-12-22: "Add wan as an option", after two scenes made on both: as good as Kling 4, a third cheaper.
  //  fal's schema and Alibaba's prompt guide, read that day: pictures (10 at most) called "Image N", VOICE SAMPLES called "Audio N"
  //  — wav or mp3, five at most, 15 s in all — no first-frame field: its first picture is where the take opens, as Seedance's is.)
  wan30: { key: "wan30", model: "alibaba/wan-3.0/reference-to-video", name: "Wan 3.0", resolution: "1080p", maxSeconds: 30, voices: false, multiPrompt: false, perSecond: 0.2, family: "wan", chainMax: 30 },
  wan30720: { key: "wan30720", model: "alibaba/wan-3.0/reference-to-video", name: "Wan 3.0 · 720p", resolution: "720p", maxSeconds: 30, voices: false, multiPrompt: false, perSecond: 0.1, family: "wan", chainMax: 30 },
};
export const leanEngineOf = (key: unknown): LeanEngine | null => (typeof key === "string" && Object.prototype.hasOwnProperty.call(LEAN_ENGINES, key) ? LEAN_ENGINES[key as LeanEngineKey] : null);
/** Can it speak in a voice the maker chose? Kling binds one; Wan is handed a few seconds of it (the owner, 2026-12-22, of the difference
 *  I had made between the cast's voices and a member's own: "What do you mean, we optimize it first anyway"). */
export const takesMakerVoice = (e: Pick<LeanEngine, "voices" | "family">): boolean => e.voices || e.family === "wan";
export const CALL_MAX_SECONDS = 30;
export const CALL_MIN_SECONDS = 3;
// (1 s, not 2: "some scenes will only be 1 second, some will be several" — the owner, 2026-12-06; Kling 4 takes shots of 1–30 s)
export const SHOT_MIN_SECONDS = 1;
export const SHOT_MAX_SECONDS = 8;
/** THE LENGTH (2026-12-06 — the owner: "FIX THE LENGTH FIRST"). The page counts a film in shots of the old engine's pace
 *  (film-length.ts → SHOT_SECONDS.acted, 5.8 s); a lean shot runs as long as its line — measured 4.2–4.8 s on the first four
 *  lean films. So a lean film's WRITER is asked for leanShotCount shots (52 s asked → 12, not 9), and the engine stretches
 *  the shots to the length asked when they still add up short (stretchToLength). */
// (3.5, was 4.5 — a shot is now its line and a breath, not a line and a second plus padding: "Hit It Again", 2026-12-07.
//  So the writer is asked for more lines to fill the length asked — talk, not dead air.)
export const LEAN_SHOT_SECONDS = 3.5;
export const OLD_SHOT_SECONDS = 5.8;
/** The shots a lean film's writer is asked for, for the page's count of `asked` shots at the old pace. */
export const leanShotCount = (asked: number): number => Math.max(1, Math.round((Math.max(0, Number(asked) || 0) * OLD_SHOT_SECONDS) / LEAN_SHOT_SECONDS));
/** The length a lean film is held to: its script's shots at the lean pace (= what the page asked, once leanShotCount wrote it). */
export const leanTargetSeconds = (shots: number): number => Math.round(Math.max(0, shots) * LEAN_SHOT_SECONDS);
/** Shot lengths stretched EVENLY toward `target` when they add up short (by more than 5 %): inserts keep theirs, none past
 *  SHOT_MAX_SECONDS, whole seconds. Never shortened; no target: as they were. */
/** (no shot is stretched more than this past its own length — the padding was dead air: "Hit It Again", 2026-12-07. A film
 *  still short of the length asked runs a little short; the writer is asked for enough lines to fill it.) */
export const STRETCH_MAX_ADD_SECONDS = 1;
/** …and in a one-minute film (12-24 — the owner, of one that ran 52: "it needs to be the full 60 seconds. Silence is okay and needed at times") */
export const STRETCH_LONG_ADD_SECONDS = 3;
export function stretchToLength(secs: ReadonlyArray<number>, insert: ReadonlyArray<boolean>, target?: number, /** the whole-shot engine (wholeShots): whole seconds that add up to what was stretched, never past the length asked — false: each shot rounded, as before */ exact = true): number[] {
  const out = secs.map((s) => Math.max(0, Number(s) || 0));
  const own = [...out];
  let add = STRETCH_MAX_ADD_SECONDS;
  const cap = (i: number) => Math.min(SHOT_MAX_SECONDS, own[i] + add);
  const total = out.reduce((a, b) => a + b, 0);
  // (a minute asked is sixty seconds, not "near enough": 57 was let through — 12-24, "it needs to be the full 60 seconds")
  if (!(Number(target) > 0) || total >= Number(target) * (Number(target) > CALL_MAX_SECONDS ? 1 : 0.95)) return out;
  for (let round = 0; round < 12; round++) {
    const now = out.reduce((a, b) => a + b, 0);
    // (a minute that is nearly there gets the rest in quiet looks; a script far too short is never padded out)
    if (round === 6) { if (Number(target) > CALL_MAX_SECONDS && now >= Number(target) * 0.8) add = STRETCH_LONG_ADD_SECONDS; else break; }
    const short = Number(target) - now;
    const open = out.map((s, i) => (!insert[i] && s < cap(i) ? i : -1)).filter((i) => i >= 0);
    if (short < 1) break;
    if (!open.length) { if (round < 6) { round = 5; continue; } break; }
    const each = short / open.length;
    for (const i of open) out[i] = Math.min(cap(i), out[i] + each);
  }
  if (!exact) return out.map((s, i) => (insert[i] ? s : Math.min(cap(i), Math.round(s))));
  // (WHOLE SECONDS THAT ADD UP TO WHAT WAS STRETCHED — the review, 12-19: each shot was rounded the same way, so 17 shots of 3 s
  //  stretched toward 60 came to 17 × 4 = 68 s — past the length asked, priced at 68, and the fit then cut the lines of a script
  //  that was not long. Each shot keeps its whole seconds; the seconds left over go to the shots nearest their next second.)
  const res = out.map((s, i) => (insert[i] ? s : Math.min(cap(i), Math.max(Math.round(own[i]), Math.floor(s + 1e-9)))));
  const want = Math.min(Number(target), Math.round(out.reduce((a, b) => a + b, 0)));
  let have = res.reduce((a, b) => a + b, 0);
  const order = out.map((_, i) => i).filter((i) => !insert[i]).sort((x, y) => (out[y] - Math.floor(out[y])) - (out[x] - Math.floor(out[x])) || x - y);
  for (const i of order) { if (have >= want) break; if (res[i] + 1 <= cap(i)) { res[i]++; have++; } }
  return res;
}

/** The silent reaction close-up after a film's last spoken line (leanCalls — the last line lands on a face). */
export const REACTION_SECONDS = 2;
/** THE CLOSING REACTION NOBODY WROTE (12-19): after a film's last SPOKEN line the engine added a silent close-up of the one it
 *  was said to — two seconds of its own invention, in every genre but horror. A film whose shots are sent whole (wholeShots)
 *  is the script and nothing more: how it ends is the writer's last shot. The film and its price read this one rule.
 *  LEAN_LAST_REACTION=on: added, as before. */
export function lastReactionOn(genre?: string | null, env: Record<string, string | undefined> = procEnv()): boolean {
  if (genre === "horror") return false;
  return env.LEAN_LAST_REACTION === "on" || env.LEAN_PLAIN === "off" || env.LEAN_WHOLE_SHOT === "off";
}
/** The longest a writer's silent "react" shot runs — and it is never stretched toward the length asked (stretchToLength). */
export const REACT_MAX_SECONDS = 3;
export const SHOT_PROMPT_MAX = 512;
export const ELEMENTS_MAX_K4 = 7;
export const VOICES_MAX_K4 = 3;
/** How fast a planned line is said, for its shot's length: ~2.6 words a second, and a second more. */
export const WORDS_PER_SECOND = 2.6;
export const SILENT_SECONDS = 3;

/* ---- who can be made this way -------------------------------------------------------------------------------------- */

export type LeanCastIn = { /** the voice they were cast with */ voiceId?: string | null; name?: string | null; faceUrl?: string | null; kind?: string | null; role?: string | null; ownVoice?: boolean | null; /** its voice is a CHARACTER voice (a creature's own) — a silent threat goes lean without it */ charVoice?: boolean | null; /** a maker's own avatar whose turnaround is ready (take-elements.ts → ownFigureReady): its element set is built from it */ figure?: boolean | null } | null | undefined;
/** One of the film's people as the calls see them: `id` — the stock actor's id (their element pictures and voice), "" for a
 *  person the story invented (no picture of their own: the place picture is all Kling has of them). */
export type LeanPerson = {
  /** the cast member's whole name, when it has more than one word of its own ("The Bent Woman") — said once, in WHO */
  /** a voice the maker chose, bound to them (maker-voice.server.ts) */
  voice?: string;
  full?: string; name: string; id: string; /** a maker's own avatar (LEAN_CUSTOM): its portrait's address — its element set is built from its turnaround at first use (lean-scenes.server.ts) */ own?: string; /** a person the WRITER cast (leanFiguresOf): their drawn portrait — handed to Kling as an element like our actors */ face?: string; /** …and their look in a few words, said at their first mention in every shot (tagger) */ look?: string; /** the film's CREATURE, not a person: guidePrompt names it and has it act (the owner 12-17) */ creature?: boolean; /** how the stock creature MOVES — its behaviour, said to Kling (the owner 12-17: "The keeper… walked") */ moves?: string };

/** THE WRITER'S OTHER PEOPLE GET A FACE (2026-12-06 — the owner: "after writing if there are characters assigned like 'boss or
 *  client' they generate the reference face of them before shipping to video"; "We need accuracy"). A person the writer adds to
 *  "cast" after the two (FIGURE_PRESENT — "the client, a silver-haired man in his sixties in a charcoal suit") was words only,
 *  drawn afresh by Kling in every shot, and was missing from the meeting the joke was about. Each such person — at most
 *  FIGURES_MAX, people only (never an animal, a creature or a thing), never in horror (whose figure is half-seen on purpose),
 *  never one of the maker's own cast — gets ONE portrait drawn from the writer's words (lean-scenes.server.ts), handed to
 *  Kling as an element: the same face in every shot and every call. */
/** (12-23, the owner: "Can create characters if mentioned to keep continuity": four, and in horror too — its thing never) */
export const FIGURES_MAX = 4;
const THREAT_SAID = /\b(?:figure|intruder|stalker|killer|entity|apparition|masked|hooded|faceless|pale thing|the thing|stranger)\b/i;
/** A WRITER-CAST PERSON PLAYED BY ONE OF OUR STOCK ACTORS (2026-12-07 — the owner: "make the client thing work being told the
 *  first time"). One drawn portrait was too weak a hold: the client of "Fluent In Trouble" and "Fluent By Friday" came out
 *  as a second OMAR, whatever the portrait showed. Our stock actors have four angles each and hold. So a person the writer
 *  cast is PLAYED by the stock actor nearest their words — the same sex, the nearest age, a shared hair word — never one of
 *  the film's own cast; "" when nobody fits (a child, an unknown sex): then the drawn portrait, as before. */
const AGE_WORDS: Array<[RegExp, number]> = [[/\bteen/i, 16], [/\btwent(?:y|ies)\b|\b20s\b/i, 25], [/\bthirt(?:y|ies)\b|\b30s\b/i, 35], [/\bfort(?:y|ies)\b|\b40s\b/i, 45], [/\bfift(?:y|ies)\b|\b50s\b/i, 55], [/\bsixt(?:y|ies)\b|\b60s\b/i, 65], [/\bsevent(?:y|ies)\b|\b70s\b/i, 75]];
// (A CHILD IS READ AS A CHILD — the review, 12-19: only a two-digit age was read, so "a seven-year-old girl" was cast with a
//  woman in her sixties and "a little girl" with MEI. A number in words, one digit, "a girl of seven", a little/young son or
//  daughter, a first-grader: a child, and a child is drawn — we have no child actors.)
const NUM_WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19 };
const NUM_WORD = Object.keys(NUM_WORDS).join("|");
const CHILD_WORDS = /\b(?:(?:little|small|young)\s+(?:girl|boy|kid|child|son|daughter)|toddler|baby|infant|preschooler|kindergartn?er|(?:first|second|third|fourth|fifth)[- ]grader|grade[- ]schooler|schoolgirl|schoolboy|child|kid)\b/i;
function ageOf(words: string): number | null {
  const n = /\b(\d{1,2})[-\s]?(?:year|yr)s?[-\s]?old\b/i.exec(words);
  if (n) return Number(n[1]);
  const w = new RegExp(`\\b(${NUM_WORD})[-\\s]?(?:year|yr)s?[-\\s]?old\\b`, "i").exec(words);
  if (w) return NUM_WORDS[w[1].toLowerCase()];
  const of = new RegExp(`\\b(?:girl|boy|child|kid|son|daughter)\\s+of\\s+(\\d{1,2}|${NUM_WORD})\\b`, "i").exec(words);
  if (of) return /^\d/.test(of[1]) ? Number(of[1]) : NUM_WORDS[of[1].toLowerCase()];
  for (const [re, a] of AGE_WORDS) if (re.test(words)) return a + (/\bearly\b/i.test(words) ? -3 : /\blate\b/i.test(words) ? 3 : 0);
  if (CHILD_WORDS.test(words)) return 7;
  if (/\b(?:elderly|old|grandfather|grandmother|retired)\b/i.test(words)) return 70;
  if (/\b(?:young|youthful)\b/i.test(words)) return 25;
  return null;
}
/** a writer-cast person who is a child — drawn, never played by one of our (adult) actors */
export const childLook = (look: string): boolean => {
  const a = ageOf(look);
  return a !== null ? a < 18 : /\b(?:child|kid|boy|girl|toddler|baby|teen(?:ager)?)\b/i.test(look);
};
const sexOf = (words: string): "m" | "f" | "" => (/\b(?:woman|lady|girl|female|mother|wife|she|her|grandmother|actress|businesswoman)\b/i.test(words) ? "f" : /\b(?:man|gentleman|guy|male|father|husband|he|his|grandfather|businessman)\b/i.test(words) ? "m" : "");
const HAIR = /\b(silver\w*|gr[ae]y\w*|white-haired|blonde?|red|ginger|bald\w*|curl\w*|bob|beard\w*|goatee)\b/gi;
/** WHERE A PERSON IS FROM, as the casting reads it (2026-12-07 — the owner: "keikos ethnicity wouldn't speak Italian lol": the
 *  Italian client went to KEIKO, "a poised East Asian woman", on sex, age and hair alone). Each group: the words a look may say,
 *  and the words our actors' descriptions use (avatars-data.json). A look that names where someone is from casts from those
 *  actors first; the next-nearest groups (`near`) before anyone else. */
const ORIGINS: ReadonlyArray<{ key: string; says: RegExp; actor: RegExp; near?: readonly string[] }> = [
  { key: "med", says: /\b(italian|spanish|portuguese|greek|mediterranean|sicilian|neapolitan|roman|latin[oa]?|hispanic|mexican|brazilian|argentin\w*|colombian|cuban|puerto rican|chilean|peruvian)\b/i, actor: /\blatin[oa]\b/i, near: ["white"] },
  { key: "white", says: /\b(white|caucasian|british|english|irish|scottish|welsh|german|french|dutch|swedish|norwegian|danish|finnish|nordic|scandinavian|russian|polish|ukrainian|american|canadian|australian)\b/i, actor: /\bwhite\b/i, near: ["med"] },
  { key: "east", says: /\b(east asian|japanese|chinese|korean|taiwanese|vietnamese|thai|filipin\w*)\b/i, actor: /\beast asian\b/i },
  { key: "south", says: /\b(south asian|indian|pakistani|bangladeshi|sri lankan|nepali|punjabi)\b/i, actor: /\bsouth asian\b/i },
  { key: "mideast", says: /\b(middle eastern|arab\w*|persian|iranian|turkish|lebanese|egyptian|syrian|iraqi|moroccan|emirati|saudi)\b/i, actor: /\bmiddle eastern\b/i },
  { key: "black", says: /\b(black|african|nigerian|ghanaian|kenyan|jamaican|haitian|ethiopian|somali)\b/i, actor: /\bblack\b/i },
];
const originOf = (words: string): string => ORIGINS.find((o) => o.says.test(words))?.key || "";
export function stockForLook(look: string, taken: ReadonlyArray<string>, roster: ReadonlyArray<{ id: string; desc: string }>): string {
  const sex = sexOf(look);
  if (!sex) return "";
  const age = ageOf(look);
  if (age !== null && age < 18) return "";
  const hair = new Set((look.match(HAIR) || []).map((h) => h.toLowerCase().slice(0, 4)));
  const from = ORIGINS.find((o) => o.key === originOf(look));
  let best = "", score = -Infinity;
  for (const r of roster) {
    if (taken.includes(r.id) || sexOf(r.desc) !== sex) continue;
    const a = ageOf(r.desc);
    let s = age !== null && a !== null ? -Math.abs(a - age) : 0;
    for (const h of r.desc.match(HAIR) || []) if (hair.has(h.toLowerCase().slice(0, 4))) s += 8;
    // (where they are from outweighs a few years and a hair word: an Italian is never cast as East Asian when a fit exists)
    if (from) { const theirs = ORIGINS.find((o) => o.actor.test(r.desc))?.key || ""; s += theirs === from.key ? 40 : from.near?.includes(theirs) ? 20 : -40; }
    // (never a LOOK-ALIKE of someone already in the film — Kling blends two similar faces in one shot: "two Omar's again")
    if (taken.some((t) => { const d = roster.find((x) => x.id === t)?.desc; return !!d && looksAlike(d, r.desc); })) s -= 80;
    if (s > score) { score = s; best = r.id; }
  }
  return best;
}

/** WHOEVER STOOD IN THE ROOM PLAYS IT WHERE THEY FIT (the owner, 2026-12-30: "If there is a singular person casted and the story is
 *  alone then that's what it is. If the story involves multiple people but they only cast one person then we create the others or
 *  add from cast to fill appropriately"). Found walking the rooms as a customer: MEI and OMAR stood on the stage, the idea said who
 *  was in it ("a night guard and his sister"), so the story was cast with its own people — and they were then played by COLE and
 *  ESTHER, two actors nobody had seen. Of the people who STOOD THERE, the one a written role fits: the same sex, an adult, and within
 *  twenty years of the role when both ages are said. "" when none of them fits — then anybody of ours, as before (stockForLook). */
export function shownForLook(look: string, taken: ReadonlyArray<string>, shown: ReadonlyArray<{ id: string; desc: string }>): string {
  const age = ageOf(look);
  return stockForLook(look, taken, shown.filter((r) => { const a = ageOf(r.desc); return age === null || a === null || Math.abs(a - age) <= 20; }));
}

/** TWO FACES KLING WILL BLEND (2026-12-07 — the owner: "there are two Omar's again": the client recast as COLE, "a rugged white man
 *  in his early thirties", came out as a second OMAR, "a warm Middle Eastern man in his late thirties with a groomed beard"):
 *  the same sex, fewer than 9 years apart, and the same kind of hair (dark, unless a description says silver, grey, blonde, red or
 *  bald). Andres — silver at fifty-five — stood beside OMAR and held. */
const hairKind = (desc: string): string => (/\b(silver|gr[ae]y|white-haired)/i.test(desc) ? "grey" : /\bblonde?\b/i.test(desc) ? "blonde" : /\b(red|ginger)\b/i.test(desc) ? "red" : /\bbald/i.test(desc) ? "bald" : "dark");
export function looksAlike(a: string, b: string): boolean {
  if (!a || !b || sexOf(a) !== sexOf(b)) return false;
  const x = ageOf(a), y = ageOf(b);
  if (x !== null && y !== null && Math.abs(x - y) >= 9) return false;
  return hairKind(a) === hairKind(b);
}

/** WHAT A PERSON WEARS IN THIS FILM, from their cast entry — "wearing a white button-down shirt and grey trousers" — or "" when
 *  the entry says nothing of clothes (2026-12-07, the owner: "mei attire change… from a white shirt to black shirt. that cant
 *  happen in an actual video"). Every call says it at the person's first mention, so every call dresses them the same. */
const WEAR_WORDS = /\b(shirt|blouse|suit|dress|jacket|sweater|jumper|hoodie|coat|uniform|t-shirt|tee|top|cardigan|blazer|scrubs|overalls|trousers|jeans|skirt|vest|gown|apron|hijab|robe|kimono|tunic)\b/i;
export function wearOf(entry: string | null | undefined): string {
  const s = String(entry || "").replace(/\s+/g, " ").replace(/["“”()]/g, "");
  // (the first "wearing …", else the first "in a/his/her …" whose first few words name a garment — "in his fifties" is not one)
  const said = /\b(?:wearing|dressed in)\s+([^.;]{3,170})/i.exec(s)?.[1];
  const inA = [...s.matchAll(/\bin (?:a|an|her|his|their) (?=([^.;,]{3,120}))/gi)].map((x) => x[1]).find((x) => WEAR_WORDS.test(x.split(/\s+/).slice(0, 5).join(" ")));
  // (…else a clause of the entry that is only clothes — "…in her fifties, trim navy blazer and a leather portfolio")
  const clause = s.split(/,|;/).map((x) => x.trim()).slice(1).find((x) => WEAR_WORDS.test(x.split(/\s+/).slice(0, 5).join(" ")) && !/\b(?:in|with) (?:her|his|their) (?:twenties|thirties|forties|fifties|sixties|seventies)/i.test(x));
  const got = said && WEAR_WORDS.test(said) ? said : inA || clause;
  if (!got) return "";
  const what = got.replace(/\s+(?:who|with (?:a|an|his|her) (?:smile|grin|frown|beard|look))\b.*$/i, "").trim();
  // (…cut at a whole piece of clothing, never mid-phrase: "…a white cotton t-shirt, a long flowing" lost the skirt it was about —
  //  the review of 12-19; up to 140 characters since 12-20, so the legs withLegs adds and a cap said first both survive)
  const cut = what.length <= 140 ? what : ((): string => { const s = what.slice(0, 140); const at = Math.max(s.lastIndexOf(", "), s.lastIndexOf(" and "), s.lastIndexOf(" with ")); return at > 20 ? s.slice(0, at) : s.replace(/[,\s]+\S*$/, ""); })();
  return cut ? `wearing ${cut.replace(/[,\s]+$/, "")}` : "";
}

/** ONE WHOLE OUTFIT (12-19, "Spin Cycle Visitor": MEI was told only "wearing a cream-colored top" in every take — the take that
 *  carried a frame kept the tan trousers the first take gave her, the takes filmed fresh gave her black ones). A wear line that
 *  names only what is worn on top is finished with one plain choice for the legs, the same in every take. LEAN_WHOLE_OUTFIT=off. */
// (anything that already dresses the legs or the whole body — a dress, a robe, armour, a habit, a sari, a tutu — is left alone. No
//  leading word edge, so a sundress, a miniskirt and a bathrobe count too: a word missed here puts trousers over a skirt — the
//  review, 12-19)
const LOWER_WEAR = /(?:jeans|trousers|pants|slacks|chinos|khakis|skirts?|skort|shorts|leggings|joggers|sweatpants|sweats|trackies|capris|culottes|cords|corduroys|cargos|dungarees|cut-?offs|bottoms|denims|boxers|breeches|breeks|trews|hose|kilt|sarong|tights|dress(?:es)?|gowns?|nightie|robes?|suits?|uniforms?|scrubs|overalls|coveralls|onesie|kimono|pajamas|pyjamas|apron|pinafore|leotard|bikini|tutu|armou?r|habit|cassock|sari|abaya|burqa|hanbok|qipao|cheongsam|toga|salwar|churidar|dhoti|lungi|longyi|lehenga|dirndl|hakama|lederhosen|tunic)\b/i;
// (…and only a line that is NOTHING BUT what is worn on top — "a cream-colored top", "a brown and green plaid shirt over a grey
//  t-shirt". A line with anything else in it — a comma, "with", a hat, "only", her hair, his hands — is left as written: the
//  review of 12-19 found "…her hair in a bun and dark trousers", "a t-shirt and a tutu and dark trousers", "a top hat and dark
//  trousers")
const TOP_WORDS = String.raw`(?:shirt|t-shirt|tee|top|blouse|sweater|jumper|hoodie|sweatshirt|cardigan|jacket|blazer|coat|vest|tank top|polo|polo shirt|turtleneck|flannel|knit|pullover|fleece|windbreaker|parka|anorak|henley|camisole)`;
const TOP_ONLY = new RegExp(String.raw`^wearing (?:an? |the |his |her |their )?(?:(?!(?:an?|the|with)\b)[\p{L}-]+ ){0,6}?${TOP_WORDS}(?: (?:over|under) (?:an? |the )?(?:(?!(?:an?|the|with)\b)[\p{L}-]+ ){0,4}?${TOP_WORDS})?$`, "iu");
/** `full`: everything the film says this person wears, uncut — the board's look and the script's cast entry (wearOf's line can be
 *  cut short, and a skirt cut off its end must still stop the trousers). */
export function wholeOutfit(wear: string, full = ""): string {
  const said = String(wear || "").trim();
  const w = said.replace(/[,.\s]+$/, "");
  if (!w || process.env.LEAN_WHOLE_OUTFIT === "off" || !TOP_ONLY.test(w) || /\b(?:only|nothing|just|bare|naked|topless|shirtless)\b/i.test(w) || LOWER_WEAR.test(w) || LOWER_WEAR.test(String(full || ""))) return said;
  // (dark TROUSERS, never jeans: the one choice that fits a laundromat, an office and an old-world story alike)
  return `${w} and dark trousers`;
}
/** ONE WHOLE OUTFIT FROM THE CASTING READ (2026-12-20 — the review of the Room Nine rerun: Daniel's read named a shirt and a cap
 *  and nothing for his legs, so the board drew blue jeans and the later takes dark trousers; Mei's "cream-colored top" became a
 *  ribbed knit sweater). The read now asks for the top's fabric and neckline, and for the legs only when the photo shows them
 *  (WEAR_READ). When it names nothing for the legs, ONE plain choice is added to the look here — before the board is drawn — so
 *  the board and every take dress them the same. ACTED_WHOLE_LOOK=off: the read as it came. */
export const LEGS_CHOSEN = "dark trousers";
export const WEAR_READ = ": the top's colour, fabric and neckline (a silky round-neck blouse, a ribbed knit sweater, a plaid flannel shirt over a grey t-shirt), and what is on their legs only if the photo shows their legs";
export function withLegs(look: string, env: Env = process.env): string {
  const s = String(look || "").replace(/\s+/g, " ").trim();
  if (env.ACTED_WHOLE_LOOK === "off") return s;
  const at = s.search(/\b(?:wearing|dressed in)\s/i);
  if (at < 0) return s;
  const wear = s.slice(at);
  // (already dressed below the waist or all over — jeans, a skirt, a dress, a robe, a uniform — or nothing on top: left alone)
  if (LOWER_WEAR.test(wear) || /\b(?:only|nothing|bare|naked|topless|shirtless)\b/i.test(wear)) return s;
  if (!new RegExp(String.raw`\b${TOP_WORDS}`, "i").test(wear)) return s;
  return `${s.replace(/[,.\s]+$/, "")} and ${LEGS_CHOSEN}`;
}
/** The look as the board's person check asks about it: without the legs withLegs chose (in a picture they may be hidden). */
export const withoutChosenLegs = (look: string): string => String(look || "").replace(new RegExp(`,? and ${LEGS_CHOSEN}$`, "i"), "");
/** A writer-cast person's look in a few words, for their first mention in every shot (tagger): "a silver-haired man in his
 *  fifties wearing a charcoal suit and open-collar shirt" → "a silver-haired man in his fifties wearing a charcoal suit". */
/** (WHO THEY ARE AND WHAT THEY WEAR — 12-23, Ali and Sara again: "a 9-year-old Pakistani boy with short black hair, wearing a blue school shirt …" was cut
 *  at 70 characters, before "wearing": the takes were never told his clothes, and the film chose its own.) */
export function lookWithWear(look: string): string {
  const s = String(look || "").replace(/\s+/g, " ").replace(/["“”()]/g, "").trim(), at = s.search(/\b(?:wearing|dressed in)\b/i);
  if (at < 0) return shortLook(s);
  const who = shortLook(s.slice(0, at).replace(/[,\s]+$/, "")), wear = s.slice(at).split(/[.;]/)[0].trim();
  const cut = wear.length <= 110 ? wear : wear.slice(0, 110).replace(/\s+\S*$/, "").replace(/(?:,|\s+(?:and|with|a|an|the|in|of))+$/i, "");
  return [who, cut].filter(Boolean).join(", ");
}
export function shortLook(look: string): string {
  const s = String(look || "").replace(/\s+/g, " ").replace(/["“”()]/g, "").trim();
  if (s.length <= 70) return s;
  const cut = s.slice(0, 70);
  const at = Math.max(cut.lastIndexOf(","), cut.lastIndexOf(" and "), cut.lastIndexOf(" with "));
  return (at > 30 ? cut.slice(0, at) : cut.slice(0, cut.lastIndexOf(" "))).trim();
}
/** THE IDEA'S OWN MONSTER, as it comes from anywhere (own-people.server.ts, a kept script, the last episode): safe, or none */
export function thingIn(v: unknown): { name: string; look: string } | null {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>, look = oneLine(String(o.look ?? "")).replace(/["“”<>]/g, "").slice(0, 240);
  const name = oneLine(String(o.name ?? "")).replace(/[^\p{L}\s'-]/gu, "").toUpperCase().trim().split(" ").slice(0, 3).join(" ").slice(0, 30);
  return name.replace(/^THE\s*/, "") && look.length >= 8 ? { name: /^THE /.test(name) ? name : `THE ${name}`, look } : null;
}
/** somebody in the cast who is no person: an animal, a dragon, a robot — drawn as what they are, never played by an actor */
const ANIMAL = /\b(?:dog|puppy|cat|kitten|horse|pony|donkey|cow|goat|sheep|lamb|pig|bird|parrot|crow|owl|eagle|duck|hen|rooster|wolf|fox|bear|lion|lioness|tiger|leopard|monkey|ape|gorilla|elephant|giraffe|zebra|deer|hare|rabbit|bunny|tortoise|turtle|mouse|rat|squirrel|snake|lizard|crocodile|frog|fish|shark|whale|dolphin|camel|dragon|unicorn|dinosaur|robot|alien|fairy|goblin|troll|creature|monster|ghost|spirit|demon)\b/i;
const HUMAN = /\b(?:man|woman|boy|girl|child|kid|baby|toddler|teen(?:ager)?|lady|guy|person|mother|father|son|daughter)\b/i;
const NOT_A_PERSON = /\b(?:dog|puppy|cat|kitten|horse|bird|parrot|wolf|bear|fox|snake|creature|monster|ghost|demon|spirit|thing|shape|shadow|robot|alien|animal|beast|doll|statue)s?\b/i;
export const figureId = (name: string): string => `fig-${nameToken(name).replace(/[^a-z0-9-]/gi, "").toLowerCase() || "x"}`;
export function leanFiguresOf(cast: unknown, people: ReadonlyArray<LeanPerson>, genre?: string | null, /** the idea's own monster, by name: in the cast to be drawn once, and the film's creature */ ownThing?: string | null): Array<{ name: string; look: string; id: string; /** not a person: drawn as what it is */ other?: true; /** …and it is the film's creature */ creature?: true }> {
  if (!Array.isArray(cast)) return [];
  const horror = String(genre || "") === "horror";
  const taken = new Set(people.map((p) => nameToken(p.name)).filter(Boolean));
  const out: Array<{ name: string; look: string; id: string; other?: true; creature?: true }> = [];
  const own = nameToken(String(ownThing || ""));
  for (const e of cast) {
    const x = (e && typeof e === "object" ? e : null) as Record<string, unknown> | null;
    const s = typeof e === "string" ? e : x ? `${String(x.name ?? "")}, ${String(x.desc ?? x.look ?? "")}` : "";
    // ("Ali — a 9-year-old Pakistani boy, short black hair": cut at the comma he lost his age, and MEI was to play him — 12-23)
    const at = s.search(/\s+[—–-]\s|[,:(]/);
    if (at <= 0) continue;
    const name = oneLine(s.slice(0, at)).replace(/["“”]/g, "");
    const look = oneLine(s.slice(at)).replace(/^[\s—–,:(-]+/, "").replace(/["“”]/g, "").slice(0, 300);
    const tok = nameToken(name);
    if (tok && own && tok === own && look.length >= 8 && !taken.has(tok)) { taken.add(tok); out.push({ name, look, id: figureId(name), other: true, creature: true }); continue; }
    // (12-23: his hare and tortoise, the boy's baby dragon: nobody's face was kept for them, and each shot drew another)
    const kind = `${name} ${look.split(",")[0]}`;
    if (tok && !taken.has(tok) && look.length >= 8 && !horror && ANIMAL.test(kind) && !HUMAN.test(kind) && !/\b(?:ghost|spirit|demon|monster|creature)\b/i.test(kind)) { taken.add(tok); out.push({ name, look, id: figureId(name), other: true }); if (out.length >= FIGURES_MAX) break; continue; }
    if (!tok || taken.has(tok) || look.length < 8 || (NOT_A_PERSON.test(`${name} ${look}`) && !(HUMAN.test(kind) && !/\b(?:creature|monster|ghost|demon|spirit|thing|shape|shadow|robot|alien|beast|doll|statue)s?\b/i.test(`${name} ${look}`))) || (horror && THREAT_SAID.test(`${name} ${look}`))) continue;
    taken.add(tok);
    out.push({ name, look, id: figureId(name) });
    if (out.length >= FIGURES_MAX) break;
  }
  return out;
}
/* CUSTOM CREATURES AND AVATARS ON KLING 4 (2026-12-14 — the owner: "get custom creatures and avatars on there. all systems
 * available"). Behind LEAN_CUSTOM ("admin", the default: operators only; "on"; "off"), leanCastOf takes three more kinds of
 * cast member to Kling 4 as elements, instead of sending the film to today's engine:
 *  · a stock creature or legend (ELEMENT_FIGURE_IDS — public/cast-elements/<id>, its portrait and its own turnaround);
 *  · the film's THING, when it is one of those and SILENT: a creature's own character voice is no reason to leave the lean
 *    path for a threat (Kling does not voice it; it is not given one) — any other voice the maker chose still is;
 *  · a maker's own avatar whose turnaround is ready (figure): its set is built from that turnaround at first use.
 * A cartoon still goes to today's engine, and so does anyone speaking in a voice the maker chose (no re-voice step here).
 * The page's price and the action's charge read this same rule (lean-fallback.ts → leanFallbackWhy). */
export type LeanCustom = "off" | "admin" | "on";
export function leanCustomMode(env: Env = process.env): LeanCustom {
  const v = String(env.LEAN_CUSTOM ?? "").trim().toLowerCase();
  return v === "on" ? "on" : v === "off" ? "off" : "admin";
}
export const leanCustomAllowed = (mode: LeanCustom, admin: boolean): boolean => mode === "on" || (mode === "admin" && !!admin);

/** A VOICE THE MAKER CHOSE that the fast engine can be given (2026-12-21 — maker-voice.server.ts): their own clone, or one of
 *  the catalog's. A designed voice or a character's is not one. LEAN_OWN_VOICES=off: none, as it was. */
export function leanMakerVoice(voiceId: string | null | undefined, env: Env = typeof process === "undefined" ? {} : process.env): boolean {
  return String(env.LEAN_OWN_VOICES ?? "").trim().toLowerCase() !== "off" && !!voiceId && (isPersonalVoice(voiceId) || AVATAR_VOICE_IDS.has(voiceId));
}

/** EVERY cast member a stock actor with element pictures, or a person the story invented — else why not. A stock actor whose
 *  voice the maker chose (ownVoice: their clone, a voice they locked) is not: the lean film has no re-voice step. */
export function leanCastOf(cast: ReadonlyArray<LeanCastIn> | null | undefined, o: { custom?: boolean; /** this engine can be given a voice the maker chose (Kling 4: yes; its Flash, Seedance: no) */ makerVoices?: boolean; /** who speaks in the written script (turnsOf) — a thing given LINES keeps its character voice: today's engine */ speakers?: ReadonlyArray<string> | null } = {}): { ok: true; people: LeanPerson[] } | { ok: false; why: string } {
  const people: LeanPerson[] = [];
  for (const c of cast || []) {
    const name = String(c?.name || "").replace(/\s+/g, " ").trim();
    if (!name) continue;
    const face = String(c?.faceUrl || "").trim();
    const stock = face ? stockIdOfFace(face) : "";
    const figure = !!o.custom && !!stock && ELEMENT_FIGURE_IDS.includes(stock);
    if (c?.kind === "cartoon") return { ok: false, why: `${name} is a cartoon` };
    if (c?.role === "threat" || c?.kind === "monster") {
      if (!figure) return { ok: false, why: c?.role === "threat" ? `${name} is the film's thing` : `${name} is a ${c?.kind}` };
      // (a silent thing: its own character voice is not used — any other voice the maker chose is a voice to keep)
      // (…but a thing the script gives LINES keeps its character voice — the coordinator, 2026-12-14: "character voice matters")
      const speaks = (o.speakers || []).some((s) => nameToken(s) && nameToken(s) === nameToken(name));
      if (c?.ownVoice && (speaks || !(c?.role === "threat" && c?.charVoice))) return { ok: false, why: `${name} speaks in a voice the maker chose` };
      if (!people.some((p) => nameToken(p.name) === nameToken(name))) { const sc = [...STOCK_CHARACTERS, ...PREVIEW_STOCK_CHARACTERS].find((x) => x.id === stock) as { behaviour?: string } | undefined; const moves = String(sc?.behaviour || "").split(";")[0].trim(); people.push({ name, id: stock, creature: true, ...(moves && process.env.LEAN_CREATURE_MOVES !== "off" ? { moves } : {}) }); }
      continue;
    }
    let id = "";
    let own = "";
    if (face) {
      id = stock;
      // (a shelf soap actor is a figure by itself, open to everyone — soap-film-cast.ts → soapFigureOpen, 2026-12-29)
      if (!id && ((o.custom && c?.figure) || soapFigureOpen(face))) { id = `own-${nameToken(name) || "x"}`; own = face; }
      else if (!id || !ELEMENT_CAST_IDS.includes(id)) return { ok: false, why: `${name}'s picture is not one of our stock actors with element pictures` };
      if (c?.ownVoice && !(o.makerVoices && leanMakerVoice(c.voiceId))) return { ok: false, why: `${name} speaks in a voice the maker chose` };
    }
    if (!people.some((p) => nameToken(p.name) === nameToken(name))) people.push({ name, id, ...(own ? { own } : {}), ...(face && c?.ownVoice && c.voiceId ? { voice: c.voiceId } : {}) });
  }
  return { ok: true, people };
}

/* ---- the script, read ------------------------------------------------------------------------------------------------ */

/** A shot of the film's script, as the writer gives it (film-engine.server.ts → FilmScene; the fixtures' shape). */
export type LeanScriptShot = { /** a wordless shot's or an insert's length, as the writer gave it */ secs?: unknown; visual?: string | null; caption?: string | null; where?: string | null; /** where its people are (natural-lines.ts → STAGING_FIELD) */ staging?: string | null; beat?: string | null; tone?: string | null; feel?: string | null; thing?: string | null; reads?: string | null; solo?: unknown };
export type LeanTurn = { speaker: string; line: string };
/** The spoken turns of a caption ("NAME: line", more than one when the writer ran two together) — the engine's own speaker
 *  label (film-seeds.ts → SPEAKER_LABEL, the same as film-dialogue.server.ts → splitExchange). [] when nobody speaks. */
export function turnsOf(caption: string | null | undefined): LeanTurn[] {
  const c = String(caption || "").replace(/\s+/g, " ").trim();
  if (!c || wordless(c)) return [];
  const re = new RegExp(SPEAKER_LABEL.source, SPEAKER_LABEL.flags);
  const marks: Array<{ name: string; idx: number; end: number }> = [];
  for (let m = re.exec(c); m; m = re.exec(c)) {
    // (after the first, a new speaker is only a name in CAPITALS — "Say: molto onorati…" inside MEI's line is her words, not
    //  a speaker called SAY: "The Italian Signal", 2026-12-07)
    if (marks.length && !/^[\p{Lu}'’-]+$/u.test(m[1])) continue;
    marks.push({ name: m[1], idx: m.index, end: re.lastIndex });
  }
  if (!marks.length) return [{ speaker: "", line: c }];
  const out: LeanTurn[] = [];
  for (let k = 0; k < marks.length; k++) {
    const line = c.slice(marks[k].end, k + 1 < marks.length ? marks[k + 1].idx : c.length).trim();
    if (line) out.push({ speaker: marks[k].name.trim(), line });
  }
  return out;
}
// (Chinese has no spaces: about 1.7 characters are said in the time of a word)
const wordsIn = (s: string): number => { const han = (s.match(/[\u3400-\u9fff]/g) || []).length; return han ? Math.ceil(han / 1.7) : s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length; };
/** A shot's length: a spoken one ≈ its words at 2.6 a second and one second more, 2–8; a silent one or an insert, 3. */
// (A BREATH, NOT A SECOND — the owner, of "Hit It Again", 2026-12-07: "It just doesn't feel very natural". Measured: the
//  speech ran at 2.5 words a second as planned, but every shot had a full second more, rounded UP, and was then stretched to
//  the length asked — 13 of its 35 seconds nobody spoke; each line waited 1–2 s after the cut and 1.5 s sat between lines.
//  Now a shot is its line and a breath, rounded up to the whole second Kling takes.)
export const LINE_BREATH_SECONDS = 0.3;
export function shotSeconds(turns: ReadonlyArray<LeanTurn>): number {
  if (!turns.length) return SILENT_SECONDS;
  const words = turns.reduce((n, t) => n + wordsIn(t.line), 0);
  return Math.max(SHOT_MIN_SECONDS, Math.min(SHOT_MAX_SECONDS, Math.ceil(words / WORDS_PER_SECOND + LINE_BREATH_SECONDS)));
}

/** A wordless shot's or an insert's length: the writer's own `secs` when it gave one (a one-second glance, a held beat),
 *  SHOT_MIN_SECONDS–SHOT_MAX_SECONDS; none: SILENT_SECONDS. */
/** THE LONGEST A WORDLESS SHOT RUNS (2026-12-09 — the owner: "Hitting the correct length needs fixed". "The Cheap One" asked
 *  23 s and ran 38: one silent beat alone was written at 12 s, and a held 12-second wide also dragged). A look, a hand, a
 *  reveal: four seconds says it. */
export const WORDLESS_MAX_SECONDS = 4;
export function wordlessSeconds(secs: unknown): number {
  const n = Number(secs);
  // (a fraction is still a length the writer gave — 0.4 s is the shortest shot, never the 3 s default: the test review)
  return Number.isFinite(n) && n > 0 ? Math.max(SHOT_MIN_SECONDS, Math.min(WORDLESS_MAX_SECONDS, Math.round(n))) : SILENT_SECONDS;
}

/** A SCENE LONGER THAN ONE CALL, SPLIT EVENLY (the test review, 2026-12-06: the greedy split cut a 35 s scene into 29 s and a
 *  lone 6 s part of one line). The fewest parts that each fit `cap`, cut so each is as near the average as the shots allow. */
export function evenParts(secs: ReadonlyArray<number>, cap: number): number[][] {
  const total = secs.reduce((a, b) => a + b, 0);
  const k = Math.max(1, Math.ceil(total / cap));
  if (k === 1) return [secs.map((_, i) => i)];
  const goal = total / k;
  const parts: number[][] = [[]];
  let run = 0;
  secs.forEach((s, i) => {
    const cur = parts[parts.length - 1];
    const left = k - parts.length;
    // (start the next part when this one has reached the average — or must, to stay within the cap)
    if (cur.length && left > 0 && (run + s > cap || run + s / 2 > goal)) { parts.push([i]); run = s; return; }
    if (cur.length && run + s > cap) { parts.push([i]); run = s; return; }
    cur.push(i); run += s;
  });
  return parts;
}

/* ---- the words a call is told -------------------------------------------------------------------------------------- */

/** The genre's LOOK in a few words — its light, colour and camera only (the movie categories: film-genres.ts; the acted
 *  formats: film-engine.server.ts). NEVER a mood: the owner, 2026-12-06 — "we may need some tweaks for emotion and context
 *  (horror, sad moment in horror, hopeful scene in horror, or in comedy - funny, sad etc)". A horror film's sad beat is not
 *  told everyone is afraid, nor a comedy's sad beat that it is funny: each shot carries its OWN feeling (shotWords). */
const GENRE_LOOK: Readonly<Record<string, string>> = {
  comedy: "bright, warm, even light, everything in focus",
  thriller: "night, one hard practical light, cold blue shadow, deep blacks",
  action: "hard low sun, dust in the air, a low camera close to the people",
  romance: "soft window light, warm tones, the background soft",
  scifi: "cool overcast light, clean real architecture a few years from now",
  fantasy: "real locations, firelight or grey daylight, earth colours",
  mystery: "pools of lamplight, muted greens and browns",
  horror: "low light and deep shadow, cold desaturated colour",
  moral: "natural daylight, real homes and streets",
  testmovie: "natural light, filmic composition",
};
// (…"Nobody looks into the camera; only the quoted lines are spoken": three shots of "Found In Translation Chaos" were played
//  to the lens, and a line nobody wrote — "What's he?" — was spoken; the review, 2026-12-06)
export const LEAN_REALISM = "Photorealistic live action, real places and real worn everyday objects, natural sound, no music, no on-screen text. Nobody looks into the camera; only the quoted lines are spoken.";
/** …its words kept when a first shot is too long for all of them (shotWords): what must never be lost. */
export const LEAN_REALISM_SHORT = "Photorealistic live action. Nobody looks into the camera; only the quoted lines are spoken.";
/** THE ONE GLOBAL LINE of a call: the genre's look, then the realism words — never one mood for every shot. */
export function leanGlobalLine(genre: string | null | undefined): string {
  const look = GENRE_LOOK[String(genre || "")] || "natural light, filmic composition";
  return `The look: ${look}. ${LEAN_REALISM}`;
}
/** NEVER TOLD TO READ FLAT (natural-lines.ts → NO_FLAT_TONE; the owner 2026-12-06: "its still kind of flat"): Kling acts
 *  "(flat, urgent)" flat. The word goes; what else the direction says stays ("quiet, flat with dread" → "quiet, with dread"). */
const FLAT_WORDS = /\b(?:flat(?:ly)?|monotone|monotonous(?:ly)?|deadpan|emotionless(?:ly)?|expressionless(?:ly)?|toneless(?:ly)?|affectless)\b/gi;
export function unflat(words: string): string {
  return String(words || "").replace(FLAT_WORDS, "").replace(/\s{2,}/g, " ").replace(/\s+,/g, ",").replace(/,(\s*,)+/g, ",").replace(/^[\s,;:-]+|[\s,;:-]+$/g, "").replace(/^(?:and|but)\s+/i, "").replace(/\b(?:and|but|with)$/i, "").trim().replace(/[\s,;:-]+$/g, "");
}

/** ANYONE SEEN IS A REAL PERSON (natural-lines.ts → SEEN_PLAINLY): "a man's silhouette steps through" was drawn by Kling as a
 *  flat black cut-out in a bright office. Outside horror (whose half-seen thing is on purpose) the silhouette goes and the
 *  person stays: "a man's silhouette" → "a man", "the silhouette of the client" → "the client", any other → "a person". */
export function plainPeople(visual: string, genre?: string | null): string {
  if (String(genre || "") === "horror") return visual;
  return String(visual || "")
    .replace(/\bsilhouetted\b/gi, "seen clearly")
    .replace(/\b(?:an?|the)\s+(?:dark\s+|black\s+|shadowy\s+)?silhouette\s+of\s+/gi, "")
    .replace(/\b((?:an?|the|his|her|their)\s+[^.,;:]{0,40}?)['’]s\s+(?:dark\s+|black\s+|shadowy\s+)?silhouette\b/gi, "$1")
    .replace(/\b(?:an?\s+)?(?:dark\s+|black\s+|shadowy\s+)?silhouettes?\b/gi, "a person");
}

const UNSMILING = /\b(?:panic\w*|afraid|fear\w*|frightened|scared|terrified|horrified|desperate|desperation|anxious|worried|cornered|alarmed|dread\w*|furious|angry|ashamed|embarrassed|humiliated|mortified|guilty|confessing|stunned|trapped)\b/i;

/** A shot's OWN feeling and delivery, from the writer's fields for that shot (acted-grammar.ts → feelingOf reads the same
 *  two): `feel` — what the one we look at feels ("quietly unsettled", "hopeful"); `tone` — how the line is said ("soft,
 *  puzzled"). A few plain words each, no quotation mark; the same words twice are said once. */
export function shotFeeling(s: { feel?: unknown; tone?: unknown }): { feel: string; tone: string } {
  const f = feelingOf({ feel: s.feel, tone: s.tone });
  const felt = unflat(f.from === "feel" ? f.feel.slice(0, 60) : "");
  // (NO GRIN ON A FRIGHTENED FACE — "Found In Translation Chaos" had OMAR grinning through "breathless, rising panic"; the
  //  review, 2026-12-06. Said only where the shot's own feeling is fear, panic, desperation or anger.)
  const feel = felt && UNSMILING.test(felt) && !/\bno smile\b/i.test(felt) ? `${felt}, no smile` : felt;
  const tone = unflat(oneLine(s.tone).replace(/["“”]/g, "").replace(/[\s.;,]+$/, "").slice(0, 60));
  return { feel, tone: tone && tone.toLowerCase() !== felt.toLowerCase() ? tone : "" };
}

export type LeanFrame = "wide" | "medium" | "close-up" | "over-the-shoulder" | "insert" | "own";
export type LeanShot = {
  /** the film is somewhere ELSE from this shot on (one take that goes from place to place): that place's words */
  newPlace?: string;
  /** …and its key (film-seeds.ts → placeKeyOf) */
  newPlaceKey?: string;
  /** the shot's index in the script */
  index: number;
  kind: "spoken" | "silent" | "insert";
  frame: LeanFrame;
  turns: LeanTurn[];
  seconds: number;
  /** the shot's words, as sent (≤ 512 characters) */
  prompt: string;
  /** THE WHOLE SHOT, as the plain guide sends it (wholeShots): every sentence the writer wrote for it, its line, and who of
   *  the take is not in it — nothing of the engine's own telling anyone what to do. Unset: the guide falls back to `prompt`
   *  (the locked first sight, and every shot with LEAN_WHOLE_SHOT=off). */
  plain?: string;
  /** THE WRITER'S SENTENCES THIS SHOT DOES NOT SEND — empty for every shot but a locked first sight, which shows the creature
   *  alone (the sentences about anybody else are left out of it). The server logs them: nothing is ever cut silently. */
  cut?: string[];
  /** THE LOCKED FIRST SIGHT, for the picture the server draws: what the writer put the creature behind or beside, and the
   *  writer's own sentence about it. (12-19: the server read "hidden behind X" off `prompt` — which keeps one sentence, never
   *  that one — so every first sight was drawn behind "the largest thing that stands there", whatever the script said.) */
  sight?: { behind: string; words: string };
  /** WHO THIS SHOT SHOWS, by name (shownIn; a locked first sight: the creature) — what a start frame is matched by (startsOn). */
  shows?: string[];
};
export type LeanCall = {
  /** the whole film is this one take */
  whole?: boolean;
  /** …and the writer's own prompt for it (filmTold) */
  story?: string;
  /** the storyboard's picture of each place it goes on to, in order — what the maker was shown is what is filmed */
  boards?: Array<{ place: string; image: string }>;
  /** its place picture IS the storyboard's */
  onBoard?: boolean;
  /** the place's key (film-seeds.ts → placeKeyOf) — its picture is the call's first frame */
  placeKey: string;
  /** set by the run (lean-scenes.server.ts) when this take really starts on the AT-WINDOW picture of its creature outside */
  atWindow?: boolean;
  /** set by the run when the take starts on a picture made for it alone (the view at a window, a close shot of a thing): that
   *  picture is its @Image1 too, never the room's wide */
  ownPicture?: boolean;
  /** set by the run: who joined this take because they are still in the frame it starts on (startsOn's "staying") */
  staying?: string[];
  /** set by the run: the take whose LAST FRAME this take starts on (startsOn) — a take that goes on from the one just before it
   *  in the same place is joined to it with a 5-frame dissolve in a film of several takes (chainOn) */
  carriedFrom?: number;
  /** set by leanCalls (peopleThere): a take of the creature alone, in the place where the people were last filmed — the take it
   *  starts on (its index), the second of that take's own frame of them, whether that is its last frame, and who is in it */
  there?: { take: number; at: number; last: boolean; names: string[] };
  where: string;
  /** which scene of the film (a run of shots in one place), from 0 */
  scene: number;
  /** which call of that scene, from 0 (a scene over 30 seconds is split) */
  part: number;
  shots: LeanShot[];
  seconds: number;
  /** the people handed to Kling as elements, in element order (@Element1 is the first) */
  elements: LeanPerson[];
  /** …the names among them whose element carries their Kling voice (at most three: the speakers first) */
  voiced: string[];
  /** the shots as fal's multi_prompt */
  multiPrompt: Array<{ prompt: string; duration: number }>;
  /** the place's time of day, when the film says it (its WHERE, else its shots, else the idea) — the place picture is drawn
   *  in it and every take is told it (timeSentence, guidePrompt) */
  light?: "night" | "day";
};

const escapeRe = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const oneLine = (s: unknown): string => String(s ?? "").replace(/\s+/g, " ").trim();
/** The first sentence of some words, at most `max` characters (cut at a word). */
function sentence(s: unknown, max: number): string {
  const t = oneLine(s);
  if (!t) return "";
  const first = (/^.*?[.!?](?=\s|$)/.exec(t)?.[0] || t).trim();
  if (first.length <= max) return first.replace(/[.!?]+$/, "");
  // (too long: cut at its last clause that fits — a comma, a semicolon, a dash — else at a word)
  const cut = first.slice(0, max);
  const clause = Math.max(cut.lastIndexOf(", "), cut.lastIndexOf("; "), cut.lastIndexOf(" — "), cut.lastIndexOf(" – "));
  return (clause >= Math.floor(max * 0.4) ? cut.slice(0, clause) : cut.replace(/\s+\S*$/, "")).replace(/[,;:—–-]+$/, "").trim();
}
/** A place's words, short: its first clause. */
const placeShort = (where: string): string => sentence(String(where || "").split(/[,;]/)[0], 90) || "the place";

/** The words that are a title, never a name: "Signora Conti" is CONTI, "Mr. Alvarez" ALVAREZ, "the client" CLIENT. */
const TITLE_WORDS = new Set(["the", "mr", "mrs", "ms", "miss", "dr", "sir", "madam", "signor", "signora", "signorina", "senor", "señor", "senora", "señora", "monsieur", "madame", "mademoiselle", "herr", "frau", "professor", "prof", "officer", "detective", "captain", "chef"]);
const titleRe = new RegExp(`\\b(?:${[...TITLE_WORDS].join("|")})\\.?\\s+(?=@Element\\d)`, "giu");
/** A name's own words, titles left out ("The Bent Woman" → Bent, Woman). */
export const realWords = (name: string): string[] => String(name || "").trim().split(/\s+/).filter(Boolean).filter((w) => !TITLE_WORDS.has(w.toLowerCase().replace(/[^\p{L}]/gu, "")));
/** A person's name as the script calls them on its own: the last word that is not a title ("SIGNORA CONTI" → "CONTI"). */
export function personName(name: string): string {
  const words = String(name || "").trim().split(/\s+/).filter(Boolean);
  const real = words.filter((w) => !TITLE_WORDS.has(w.toLowerCase().replace(/[^\p{L}]/gu, "")));
  return real.length ? real[real.length - 1] : String(name || "").trim();
}

/** Call-local names: each element person as "@ElementN", anyone else by their name as the script writes it. */
function tagger(elements: ReadonlyArray<LeanPerson>): { tag: (name: string) => string; swap: (text: string) => string; swapBare: (text: string) => string } {
  const tags = new Map<string, string>();
  const looks = new Map<string, string>();
  const named = new Map<string, string>();
  elements.forEach((p, k) => { named.set(nameToken(p.name), p.name); tags.set(nameToken(p.name), `@Element${k + 1}`); if (p.look) looks.set(nameToken(p.name), p.look); });
  const tag = (name: string): string => tags.get(nameToken(name)) || oneLine(name);
  // (a name in the words — "Valentina lifts…", "JAMAL's" — becomes its element's tag; nothing inside quotes is touched)
  // (…and a WRITER-CAST person's first mention carries their look — "@Element3 (a silver-haired man in his fifties, grey
  //  suit)": "Fluent In Trouble", 2026-12-07, had the client silver-haired at the lift and an OMAR lookalike after it — one
  //  portrait is a weaker hold than our actors' four angles, so the words hold him too)
  const swapWith = (text: string, withLook: boolean): string => {
    let out = oneLine(text);
    for (const [tok, t] of tags) {
      if (!tok) continue;
      const look = withLook ? looks.get(tok) : undefined;
      let first = true;
      out = out.replace(new RegExp(`(?<![\\p{L}\\p{N}_@])${escapeRe(tok)}(?![\\p{L}\\p{N}_])`, "giu"), (w: string, at: number, str: string) => { if (!asName(str, at, w, named.get(tok))) return w; const r = look && first ? `${t} (${look})` : t; first = false; return r; });
    }
    // (a person the story calls "the client": the words' own "the" before the tag goes — "shouts at the @Element2" read as a
    //  thing, not a person; "@Element2" alone is who it is. Only in the words outside the quotes: oneLine keeps no quotes here)
    return out.replace(titleRe, "");
  };
  const swap = (text: string): string => swapWith(text, true);
  // (the plain guide's WHO line gives each look once — the shots carry the tag alone)
  const swapBare = (text: string): string => swapWith(text, false);
  return { tag, swap, swapBare };
}

/** Who the words of some shots name (whole word, any case; never inside a spoken line), in the order they first come. */
export function namedIn(texts: ReadonlyArray<string>, people: ReadonlyArray<LeanPerson>): LeanPerson[] {
  const hits: Array<{ p: LeanPerson; at: number }> = [];
  const all = texts.map((t) => String(t || "").replace(/"[^"]*"|“[^”]*”/g, (q) => " ".repeat(q.length))).join(" \n ");
  for (const p of people) {
    const tok = nameToken(p.name);
    if (!tok) continue;
    // (a name that is also a word counts only where it is written as a name — take-elements.ts → asName)
    const re = new RegExp(`(?<![\\p{L}\\p{N}_])${escapeRe(tok)}(?![\\p{L}\\p{N}_])`, "giu");
    let m: RegExpExecArray | null = null;
    for (let x = re.exec(all); x; x = re.exec(all)) if (asName(all, x.index, x[0], p.name)) { m = x; break; }
    if (m) hits.push({ p, at: m.index });
  }
  return hits.sort((a, b) => a.at - b.at).map((h) => h.p);
}

/** A LINE ENDS WHERE IT ENDS (12-19, "Spin Cycle Visitor": "Mei, there's nothing out there..." came out "Mei! There's nothing out
 *  there! Mei!" — Kling filled the trailing dots with a word of its own). Trailing dots become a full stop; dots inside a line
 *  stay. LEAN_LINE_END=off: as written. */
export const lineForTake = (line: unknown): string => {
  const t = oneLine(line).replace(/["“”]/g, "'");
  if (process.env.LEAN_LINE_END === "off") return t;
  // (a "line" of dots alone is no line — the turn is dropped, a wordless beat: the review of 12-19 found Kling asked to say ".")
  if (!/\p{L}/u.test(t)) return "";
  const end = /\s*(?:\.{2,}|…)+\s*$/.exec(t);
  if (!end) return t;
  const body = t.slice(0, end.index).replace(/\s+$/, "");
  if (/[!?]$/.test(body)) return body;
  // (…a question that trails off stays a question: "Who is that..." → "Who is that?")
  // (…judged by its LAST sentence: "Where? There's nobody..." ends on no question, and came out "There's nobody?" — the free
  //  check of "Dryer Nine", 12-19. LEAN_LINE_LAST_SENTENCE=off: the whole line, as before.)
  const tail = process.env.LEAN_LINE_LAST_SENTENCE === "off" ? body : (body.split(/(?<=[.!?])\s+/).pop() || body);
  if (/^[^\p{L}]*(?:who|what|where|why|how|is|are|was|were|do|did|does|can|could|would|will|whose|which|have|has|had)(?![\p{L}])/iu.test(tail)) return `${body}?`;
  // (…a line that breaks off mid-thought keeps its break, as a dash: "I was going to tell you, but—", never "but.")
  const last = (/([\p{L}'’]+)[^\p{L}]*$/u.exec(body)?.[1] || "").toLowerCase();
  if (/^(?:and|but|or|so|because|cause|cuz|if|when|then|than|the|a|an|to|of|for|with|we|you|i|it|could|would|should|might|must|just|maybe|is|are|was|were|am|do|did|does|can|will|me|my|your|our|their|his|her|that|this|what|who|in|on|at|about|like|from|into)$/.test(last)) return `${body}—`;
  return `${body}.`;
};
/** A SCREAM IS HEARD (12-19, "Spin Cycle Visitor": "clutch each other and scream. Nobody speaks." — one thin voice, late, and
 *  DANIEL's wide-open mouth silent). A silent shot whose own words have someone scream, shriek, yell, gasp, wail or cry out is
 *  told that no words are spoken and that the sound IS heard — never "Nobody speaks". LEAN_CRY_HEARD=off: as before. */
// (…never a scream HELD IN — "a silent scream", "stifles a scream", "keeps from screaming", "about to scream", "screams without
//  a sound", "no one screams": those stay "Nobody speaks")
// (…only a PERSON screaming, in so many words — "DANIEL and MEI clutch each other and scream", "MEI screams", "MEI lets out a
//  scream". Never a scream held in or one that stops, never a creature's open-mouthed face, a kettle, a portrait or a headline:
//  the review of 12-19 found every one of those ordered "heard out loud". They stay "Nobody speaks".)
const HELD_IN = /\b(?:no sound|nothing comes? out|silent(?:ly)?|soundless(?:ly)?|mute(?:d)?|without|never|not|nobody|no one|cannot|unable|refus\w*|fail\w*|tries|trying|try|about to|almost|nearly|urge|wants?|wanting|stifl\w*|muffl\w*|smother\w*|swallow\w*|suppress\w*|catch(?:es)?|caught|dies|died|stops?|stopped|before|too|holds? back|bites? back|chokes? back|keeps? from|mid-scream|in a scream|frozen in)\b|n['’]t\b/i;
const NOT_A_VOICE = /\b(?:portraits?|posters?|paintings?|photo(?:graph)?s?|pictures?|headlines?|reads|signs?|kettles?|whistles?|sirens?|tires?|tyres?|brakes?|wind|engines?|alarms?|hinges?|floorboards?|gasp of)\b/i;
const SCREAM_VERB = String.raw`(?:screams?|shrieks?|yells?|wails?|cries out|cry out|gasps?|lets? out an? (?:[\p{L}-]+\s+){0,2}(?:scream|shriek|yell|wail|cry|gasp))`;
const SCREAM_SAID = new RegExp(String.raw`(?<![\p{L}\p{N}_'’@])(\p{Lu}{2,}|[Hh]e|[Ss]he|[Tt]hey|[Bb]oth(?: of them)?|[Ee]veryone|[Tt]he two)(?![\p{L}\p{N}_'’])(?:\s+and\s+(?:the\s+)?(\p{Lu}{2,})(?![\p{L}\p{N}_'’]))?(,[^,.!?;]{1,40},)?((?:[^.!?;]{0,50}?\s+(?:and|then)\s+)|(?:\s+(?:(?:\p{L}+ly|both|all|suddenly|finally|just)\s+){0,2}))(${SCREAM_VERB})(?![\p{L}])`, "u");
export function silentTail(visual: unknown, people: ReadonlyArray<LeanPerson> = []): string {
  if (process.env.LEAN_CRY_HEARD === "off") return " Nobody speaks.";
  const creatures = new Set(people.filter((p) => p.creature).map((p) => nameToken(p.name).toLowerCase()));
  for (const sentence of sentencesOf(oneLine(visual).replace(/"[^"]*"/g, " "))) {
    const m = SCREAM_SAID.exec(sentence);
    if (!m) continue;
    if ([m[1], m[2]].filter(Boolean).some((x) => creatures.has(String(x).toLowerCase()))) continue;
    // (the held-in words are looked for all around the scream — never in an aside between commas: "MEI, not moving, screams")
    const around = `${sentence.slice(0, m.index)} ${m[4] || ""} ${m[5]} ${sentence.slice(m.index + m[0].length)}`;
    if (HELD_IN.test(around) || NOT_A_VOICE.test(sentence)) continue;
    const v = m[5].toLowerCase();
    const noun = /cr(?:y|ies)/.test(v) ? "cry" : /gasp/.test(v) ? "gasp" : /shriek/.test(v) ? "shriek" : /yell/.test(v) ? "yell" : /wail/.test(v) ? "wail" : "scream";
    return ` No words — the ${noun} is heard out loud.`;
  }
  return " Nobody speaks.";
}
/** EYES ON THE THING (12-19, "Spin Cycle Visitor": "MEI … glances at the front window … MEI says to DANIEL: 'Oh my god, the
 *  window.'" — she said it to him, turned away from the window behind her). When a shot's own words have the speaker look at a
 *  THING, the line is said still looking at it — to no one. A person is never a thing. LEAN_LINE_EYES=off: as before. */
// (people by what they are — a waiter, a class, a crowd — and the camera: never a thing the eyes stay on)
const PERSON_WORDS = /\b(?:person|people|m[ae]n|wom[ae]n|girls?|boys?|guys?|kids?|child(?:ren)?|bab(?:y|ies)|toddlers?|teens?|teenagers?|him|her|them|others?|friends?|husband|wife|mother|father|mom|dad|sons?|daughters?|brothers?|sisters?|couple|crowd|group|family|class|students?|everyone|everybody|someone|somebody|waiters?|waitress(?:es)?|servers?|bartenders?|customers?|clients?|officers?|cops?|police|nurses?|doctors?|clerks?|cashiers?|drivers?|guards?|teachers?|strangers?|neighbou?rs?|visitors?|guests?|patients?|victims?|soldiers?|priests?|boss|managers?|camera|lens|viewer|audience|left|right|side)\b/i;
export function lookedAtThing(visual: unknown, speaker: string, people: ReadonlyArray<LeanPerson>): string {
  const tok = process.env.LEAN_LINE_EYES === "off" ? "" : nameToken(speaker || "");
  if (!tok) return "";
  // (the look as writers word it — "glances at the window", "stares past the camera at the front window", "looks over her
  //  shoulder at the door", "turns his head to the window", "facing the dryers", "eyes fixed on the door": 12-19, the free check
  //  of "Open Door Hours" found the first rule missed three of its three lines)
  const look = `(?:looks?|looking|looked|glances?|glancing|glanced|stares?|staring|stared|peers?|peering|peered|gazes?|gazing|gazed|squints?|squinting|squinted)(?:\\s+(?:up|back|over|out|round|around|slowly|again|sharply|quickly|straight|right))?(?:\\s+[\\p{L}'’-]+){0,3}?\\s+(?:at|toward|towards|into|through|to)`;
  // (a TURN is a look only when the person's own head, face or body turns — "turns the knob to the right" is not one)
  const turn = `(?:turns?|turning|turned)(?:\\s+(?:back|round|around|slowly|again|sharply|quickly))?(?:\\s+(?!(?:the|a|an)\\b)[\\p{L}'’-]+){0,3}?\\s+(?:to|toward|towards)`;
  const face = `(?:facing|faces|watching|watches|watched|(?:eyes|gaze)(?:\\s+(?:fixed|locked|still|glued|wide))?\\s+on)`;
  // (the speaker's OWN name — never "MEI's brother", never "VALENTINA's voice drifts down")
  const re = new RegExp(`(?<![\\p{L}\\p{N}_@])(?:the\\s+)?${escapeRe(tok)}(?![\\p{L}\\p{N}_'’])([^.!?;]{0,60}?)\\b(?:${look}|${turn}|${face})\\s+((?:the|a|an)\\s+[\\p{L}'’ -]{2,40}?)(?=\\s*(?:[,.;:!?—]|\\band\\b|\\bas\\b|\\bwhile\\b|\\bwhere\\b|$))`, "iu");
  const text = oneLine(visual).replace(/"[^"]*"/g, " ");
  const m = re.exec(text);
  if (!m) return "";
  const gap = m[1] || "";
  const what = (m[2] || "").trim();
  const others = people.map((p) => nameToken(p.name)).filter((n) => n && n.toLowerCase() !== tok.toLowerCase()).map(escapeRe);
  const otherName = others.length ? new RegExp(`(?<![\\p{L}\\p{N}_])(?:${others.join("|")})(?![\\p{L}\\p{N}_])`, "iu") : null;
  // (…the look is the SPEAKER'S: nobody else, and no new subject, between the name and the look — "MEI pours the tea while DANIEL
  //  stares at the window", "MEI watches OMAR stare at the door", "she grabs his hand and he turns to the river" were all given to
  //  MEI: the review of 12-19)
  if (/@Element\d|\b(?:while|as|who|which|whom|whose|he|she|they|him|them)\b/i.test(gap) || otherName?.test(gap)) return "";
  // (…never a look the words deny: "can't look at", "tries not to look", "refuses to look", "not daring to look at")
  if (/\b(?:can['’]?t|cannot|couldn['’]?t|doesn['’]?t|does not|don['’]?t|won['’]?t|wouldn['’]?t|not|never|refuses?|refusing|tries|trying|avoids?|avoiding|unable|daring|daren['’]?t|without|stops?)\b/i.test(gap)) return "";
  if (!what || PERSON_WORDS.test(what) || namedIn([what], people).length) return "";
  // (…never a back turned on it, never a look away: "turns his back to the window", "looks away toward the door")
  if (/\b(?:his|her|their|its)\s+back\b|\baway\b/i.test(m[0])) return "";
  // (…and only when the look STAYS there to the end of the shot. A later look, turn or "then at…" of the speaker's moves it: in the
  //  rest of the sentence before anybody else is its subject, or in a later sentence of the speaker's own — "She turns back to
  //  DANIEL". Said to the person, as before. "facing the dryers, DANIEL drops his shirt" stays on the dryers.)
  const after = text.slice(m.index + m[0].length);
  const [rest = "", ...later] = after.split(/(?<=[.!?])\s+/);
  const subjects = [...others, "he", "she", "they", "@Element\\d+"];
  const ownRest = rest.split(new RegExp(`(?<![\\p{L}\\p{N}_])(?:${subjects.join("|")})(?![\\p{L}\\p{N}_])`, "iu"))[0];
  const moves = /\b(?:looks?|looking|looked|glances?|glancing|glanced|stares?|staring|stared|peers?|peering|peered|gazes?|gazing|gazed|turns?|turning|turned|faces|facing|watch(?:es|ing|ed)?|eyes (?:go|dart|move|flick|snap|find|meet|search|return))\b|\bthen\s+(?:at|to|toward|towards|out|back|over)\b|\bback (?:at|to|toward|towards)\b/i;
  if (moves.test(ownRest)) return "";
  const speakerOpens = new RegExp(`^(?:then|now|finally|slowly|suddenly)?\\s*,?\\s*(?:the\\s+)?(?:${escapeRe(tok)}|he|she|they)(?![\\p{L}\\p{N}_'’])`, "iu");
  if (later.some((x) => speakerOpens.test(x.trim()) && moves.test(x))) return "";
  const onPerson = new RegExp(`\\b(?:at|to|toward|towards|into)\\s+(?:him|her|them|each other|one another${others.length ? `|(?:the\\s+)?(?:${others.join("|")})(?![\\p{L}\\p{N}_])` : ""})`, "iu");
  if (onPerson.test(rest)) return "";
  return what;
}
/** A LINE THAT CALLS THE PERSON IT IS SAID TO — "Mei, what? There's nothing.", "Dan... who's that out there?", "Oh my god, Dan, it's
 *  in here!", "Come here, Mei.": their name, or the start of it (three letters at least: "Dan" for DANIEL), where it is CALLED —
 *  followed by a comma, dots, "!", "?" or the end of the line. "Carl said the same thing", "Rosa was right", "Mark my words" do
 *  not call anybody; a short form that is also an everyday word ("And", "Will", "Max") counts only as the whole name. Such a line
 *  keeps "says to" that person even when the speaker's eyes stay on a thing (lookedAtThing). */
const COMMON_SHORT = /^(?:and|the|but|will|can|may|now|wait|yes|yeah|okay|hey|well|look|please|come|stop|what|who|why|how|max|art|pat|bill|ray|rob|sue|ken|jack|mark|grace|hope|joy|faith|rose|dawn|eve|ivy|lily|sky|rich|sunny|guy|man|son|sir|don|ali|ash|eli|kit|val|tom|ben|sam|ted|ray)$/i;
export function addressedIn(line: unknown, name: string): boolean {
  const tok = nameToken(name || "").toLowerCase();
  if (tok.length < 3) return false;
  const text = oneLine(line);
  for (const m of text.matchAll(/(?<![\p{L}\p{N}_'’])(\p{Lu}\p{L}{2,})(?![\p{L}\p{N}_'’])/gu)) {
    const w = m[1].toLowerCase();
    if (!tok.startsWith(w) || (w !== tok && COMMON_SHORT.test(w))) continue;
    const before = text.slice(0, m.index);
    const after = text.slice((m.index || 0) + m[1].length);
    if (/^\s*(?:,|\.{2,}|…|!|\?|$)/.test(after) || /^\s*\.\s*$/.test(after) || (/,\s*$/.test(before) && /^\s*\./.test(after))) return true;
  }
  return false;
}
/** One shot's words: framing, who, the action in one sentence, the line — and THIS shot's own feeling and delivery, from the
 *  writer's fields for it (shotFeeling): the speaker as `@Element1, close to tears, says (barely a whisper): "…"`, a silent
 *  shot's people with what they feel ("Medium shot of @Element1 and @Element2, hopeful."). Nothing is said of a feeling the
 *  shot's own words do not give. Kept within 512 characters — the action is shortened first, never the line. */
function shotWords(o: { frame: LeanFrame; kind: LeanShot["kind"]; turns: LeanTurn[]; visual: string; /** an insert's reading */ reads?: string; feel: string; tone: string; where: string; onScreen: string[]; listener: string; lead: string; sides?: { left: string; right: string } | null; tag: (n: string) => string; swap: (t: string) => string }): string {
  const speaker = o.turns[0]?.speaker ? o.tag(o.turns[0].speaker) : "";
  const who = o.onScreen.length ? (o.onScreen.length === 1 ? o.onScreen[0] : `${o.onScreen.slice(0, -1).join(", ")} and ${o.onScreen[o.onScreen.length - 1]}`) : "";
  const feel = oneLine(o.feel);
  const tone = oneLine(o.tone);
  // (a silent shot's feeling rides with its people in the framing; a line's rides with its speaker, below)
  const silentFeel = o.kind === "silent" && feel ? `, ${feel}` : "";
  // (who is where, in the wide: the sides the place's picture has them on, when both of the two are in it)
  const where2 = o.sides && o.onScreen.length === 2 && o.onScreen.includes(o.sides.left) && o.onScreen.includes(o.sides.right) ? `${o.sides.left} on the left, ${o.sides.right} on the right` : "";
  const head = (action: string): string => {
    switch (o.frame) {
      // (the wide says who is in frame unless its action already names every one of them)
      case "wide": return `Wide shot of ${placeShort(o.where)}${where2 ? `, ${where2}` : who && !o.onScreen.every((w) => action.includes(w)) ? `, ${who} in frame` : ""}${silentFeel}.`;
      case "close-up": return `Close-up of ${speaker || who || "the person"}${silentFeel}.`;
      // (the listener DRAWN: "Sì, sì" was sent as "from behind @Element2, on @Element1" — Kling never drew the one behind, so
      //  the camera sat where her head would be and OMAR spoke into the lens: the review of "Found In Translation Chaos")
      case "over-the-shoulder": return `Over-the-shoulder shot: ${o.listener}'s shoulder and the back of their head in the foreground, ${speaker} facing them.`;
      case "insert": return "Close-up insert, no faces:";
      // (the writer framed the shot itself — "Wide:", "Close on the bulb", "JAMAL's POV" — its own words lead, nothing added)
      case "own": return "";
      default: return `Medium shot${who ? ` of ${who}` : ""}${silentFeel}.`;
    }
  };
  // the line, with how it is said: the first speaker's feeling before "says", the delivery after it
  // (…said TO somebody: a line with nobody named to hear it was played into the lens, like an advert — the review of "Found In
  //  Translation Chaos", 2026-12-06; the listener is the shot's other person, whoever speaks)
  const to = (t: LeanTurn): string => { const s = t.speaker ? o.tag(t.speaker) : ""; const l = o.listener && o.listener !== s ? o.listener : ""; return l ? ` to ${l}` : ""; };
  const said = o.turns.filter((t) => lineForTake(t.line)).map((t, k) => `${t.speaker ? o.tag(t.speaker) : "Someone"}${k === 0 && feel ? `, ${feel},` : ""} says${to(t)}${k === 0 && tone ? ` (${tone})` : ""}: "${lineForTake(t.line)}"`).join(" ");
  // (…read from the words actually sent — sentence() keeps the action's first sentence only: the review of 12-19 found the
  //  couple's scream, cut away, told "heard" after the creature's open jaw)
  const tail = o.kind === "silent" ? silentTail(sentencesOf(o.visual)[0] || "") : "";
  // (what an insert READS goes after its action, never inside it — sentence() keeps the action's first sentence only, and the
  //  reading was cut away with the rest: the test review, 2026-12-06)
  const reads = o.reads ? ` It reads exactly ${o.reads}, in clear digits.` : "";
  const build = (actionMax: number, lead = o.lead): string => {
    const action = actionMax > 0 ? sentence(o.swap(o.visual), actionMax) : "";
    return oneLine(`${lead ? `${lead} ` : ""}${head(action)}${action ? ` ${action}.` : ""}${reads}${said ? ` ${said}` : ""}${tail}`);
  };
  // (TOO LONG: what goes first — the genre's look, then the realism words but their "nobody looks into the camera", and only
  //  then the action, down to nothing; the line never. A call's first shot carries the longest lead — the test review,
  //  2026-12-06: two of the twelfth film's three calls lost the whole realism line, "nobody looks into the camera" with it)
  // (order: the whole lead while the action keeps 180+; then the realism words without the look, the action shortened step
  //  by step; then the action gone; the bare place line only when nothing else fits — so "Nobody looks into the camera" is
  //  dropped last of all: the second test review, 2026-12-06)
  const first = o.lead.includes(PLACE_REF);
  const kept = first ? [`${LEAN_REALISM} ${PLACE_REF}`, `${LEAN_REALISM_SHORT} ${PLACE_REF}`] : [];
  const tries: Array<[number, string]> = [[240, o.lead], [180, o.lead], ...[240, 180, 120, 70].flatMap((m) => kept.map((l): [number, string] => [m, l])), ...(first ? [] : [[120, o.lead], [70, o.lead]] as Array<[number, string]>), [0, o.lead], ...kept.map((l): [number, string] => [0, l]), ...(first ? [[0, PLACE_REF]] as Array<[number, string]> : [])];
  for (const [max, lead] of tries) { const w = build(max, lead); if (w.length <= SHOT_PROMPT_MAX) return w; }
  return build(0, first ? PLACE_REF : o.lead).slice(0, SHOT_PROMPT_MAX);
}

/** THE CALLS FOR A FILM: each scene (a run of shots in one place) one call, split where its shots pass the engine's longest
 *  call (Kling 4: 30 seconds; Flash: 20). `present`: who the place's picture shows, by place key (the board's two, or its
 *  one) — handed over as elements with the people its shots name; `sides`: which of the two the picture has on the left. */
/** someone ARRIVING in the shot's words — "comes down off the bottom step into the basement", "walks in", "enters" */
/** Do a shot's words (its spoken line left out) say somebody ARRIVES in it? */
export const arrivalSaid = (words: string): boolean => { const said = String(words || "").replace(/"[^"]*"/g, " "); return ARRIVES.test(said) || ARRIVES_ALSO.test(said); };
const ARRIVES_ALSO = /\b(?:comes? (?:down|in|up|out|through)|walks? in|steps? (?:in|into|out|through)|enters?|appears?|rush(?:es)? in|runs? in|at the (?:door|top of the stairs))\b/i;
const ARRIVES = /\b(?:enters?|entering|arrives?|arriving|(?:comes?|coming|came|walks?|walking|steps?|stepping|runs?|running|hurries|hurrying|rushes|rushing|bursts?|creeps?|creeping|descends?|descending|appears?|appearing)\b[^.;]{0,40}?\b(?:in|into|down|through|onto|off|from))\b/i;
/** A SHAPE IS THE CREATURE (round 29: "a tall hooded shape sits half-resolved in the black" — never named, so THE KEEPER's
 *  pictures were not sent and Kling drew a strange patterned thing in the doorway). In a film with ONE creature, a shot that
 *  speaks of an unnamed shape, figure or silhouette and names no creature is told it is that creature, as a shape: its picture
 *  goes with the shot. LEAN_SHAPE_IS_THING=off: as before. */
export function shapesAreTheThing<T extends { visual?: unknown }>(scenes: ReadonlyArray<T>, people: ReadonlyArray<LeanPerson>): T[] {
  const things = people.filter((p) => p.creature);
  if (process.env.LEAN_SHAPE_IS_THING === "off" || things.length !== 1) return [...scenes];
  const t = things[0];
  const tok = nameToken(t.name);
  const re = /\b((?:a|an|the)\s+(?:(?:tall|thin|dark|pale|hooded|black|hunched|still|motionless|crooked|robed|faceless|human)[ ,-]+){0,3}(?:shape|figure|silhouette|form|outline))\b/i;
  return scenes.map((s) => {
    const v = String(s.visual || "");
    if (!re.test(v) || namedIn([v], [t]).length || !tok) return s;
    return { ...s, visual: v.replace(re, `$1 — ${t.name}, barely seen —`) };
  });
}

export function leanCalls(o: { /** its writer's own prompt is this script's (filmTold): one take, whatever our sums say */ told?: boolean; scenes: ReadonlyArray<LeanScriptShot>; people: ReadonlyArray<LeanPerson>; /** the length asked, in seconds (stretchToLength) */ targetSeconds?: number; genre?: string | null; topic?: string | null; present?: Readonly<Record<string, ReadonlyArray<string>>>; sides?: Readonly<Record<string, { left: string; right: string }>>; maxSeconds?: number; /** the longest take of a chained film (the engine's; unset — ACTED_CALL_MAX_SECONDS) */ chainMax?: number }): LeanCall[] {
  // (each person by the one word the script calls them — "SIGNORA CONTI" is CONTI: the lines' labels and the actions say
  //  "CONTI"/"Conti", and matched by her first word, "signora", she was never found — Kling was told of a faceless "CONTI" who
  //  spoke and patted shoulders, and made one up: the "second Omar". personName)
  // (A NAME OF SEVERAL WORDS IS MATCHED WHOLE — 12-19: a cast member is known to the calls by ONE word of their name, the last
  //  ("The Bent Woman" → WOMAN, "Santa Claus" → CLAUS), so the script's "THE BENT WOMAN" was sent as "THE BENT @Element1" and
  //  its "SANTA" matched nobody: no face sent, the shot called empty. The script's full name — and any one word of it written
  //  in capitals as a name — becomes that one word before anything reads it. LEAN_FULL_NAMES=off: as before.)
  if (process.env.LEAN_FULL_NAMES !== "off" && (wholeShots() || process.env.LEAN_FULL_NAMES === "on")) {
    const many = o.people.map((p) => ({ p, words: realWords(p.name) })).filter((x) => x.words.length >= 2);
    if (many.length) {
      // (the whole name as ONE token no sentence writes by accident — "BENT-WOMAN": matched by its last word alone, "a young
      //  woman" was the creature whenever the cast list gave the name in capitals)
      const joined = (words: string[]): string => words.join("-").toUpperCase();
      const taken = new Set(o.people.filter((p) => realWords(p.name).length < 2).map((p) => personName(p.name).toLowerCase()));
      // (…NEVER A WORD ON A SIGN — the review, 12-19: "HAPPY EASTER painted on it" sent The Easter Bunny's photo and wrote
      //  "HAPPY @Element1", and "MERRY CHRISTMAS FROM SANTA" put Santa in a shot of a banner. A capital word standing in a run
      //  of other capital words that are nobody's name, mid-sentence, or right after reads / says / written / painted, is
      //  lettering. A run that OPENS the sentence is framing ("CLOSE ON SANTA:") and the name still counts.)
      const castWords = new Set(o.people.flatMap((p) => [...realWords(p.name), personName(p.name)]).map((w) => String(w).toUpperCase()));
      const lettering = (w?: string): boolean => !!w && w.length >= 2 && !castWords.has(w.replace(/['’]S$/, "")) && !/^(?:POV|TV|PC|OK|ID|CCTV|SUV|ATM|DVD|VHS|USB|LED|AI|US|UK)$/.test(w);
      const signLike = (all: string, at: number, len: number): boolean => {
        const before = all.slice(0, at);
        if (/\b(?:reads?|reading|says|saying|written|painted|printed|spells?|labell?ed|marked|scrawled|lettered)\s*:?\s*["“'‘]?\s*$/i.test(before)) return true;
        const run = /(^|[^\p{L}\p{N}'’-])((?:[\p{Lu}][\p{Lu}'’-]*\s+)+)$/u.exec(before);
        if (run && run[2].trim().split(/\s+/).some(lettering) && !/(?:^|[.!?:—]\s*)$/.test(before.slice(0, run.index + run[1].length))) return true;
        return lettering((/^\s+([\p{Lu}][\p{Lu}'’-]+)(?![\p{Ll}])/u.exec(all.slice(at + len)) || [])[1]);
      };
      const whole = (text: unknown): string => {
        let t = String(text ?? "");
        for (const m of many) {
          const short = joined(m.words);
          t = t.replace(new RegExp(`(?<![\\p{L}\\p{N}_@-])(?:the\\s+)?${m.words.map(escapeRe).join("\\s+")}(?![\\p{L}\\p{N}_-])`, "giu"), short);
          // (one word of it, in capitals: "SANTA", "the WOMAN" — never a word that is somebody else's name, never the lowercase noun)
          for (const w of m.words) if (w.length > 2 && !taken.has(w.toLowerCase())) t = t.replace(new RegExp(`(?<![\\p{L}\\p{N}_@-])(?:THE\\s+|The\\s+|the\\s+)?${escapeRe(w.toUpperCase())}(?![\\p{L}\\p{N}_-])`, "gu"), (hit: string, at: number, all: string) => (signLike(all, at, hit.length) ? hit : short));
        }
        return t;
      };
      const label = (caption: unknown): string => String(caption ?? "").replace(/^([^:"“]{1,48}):/, (_m, who: string) => `${whole(who)}:`);
      o = { ...o, scenes: (o.scenes || []).map((x) => (x ? { ...x, ...(x.visual != null ? { visual: whole(x.visual) } : {}), ...(x.staging != null ? { staging: whole(x.staging) } : {}), ...(x.caption != null ? { caption: label(x.caption) } : {}) } : x)), people: o.people.map((p) => { const m = many.find((x) => x.p === p); return m ? { ...p, name: joined(m.words), full: String(p.name).trim() } : p; }) };
    }
  }
  o = { ...o, people: o.people.map((p) => ({ ...p, name: personName(p.name) })) };
  const scenes = shapesAreTheThing(o.scenes || [], o.people);
  const wheres = enginePlaceWheres(scenes, o.topic);
  const keys = wheres.map(placeKeyOf);
  // (THE TIME OF DAY REACHES THE PICTURE — 12-19, "Spin Cycle Visitor": the idea said "late at night" and the first shot "Night
  //  shows in the front window", but the WHERE was "Laundromat: …" — the room was drawn by day and Kling kept the daylit street in
  //  every take. A place's time is its WHERE's own words, else what its own shots say, else the idea's. LEAN_TIME_OF_DAY=off: none.)
  const lightOf = new Map<string, "night" | "day">();
  if (process.env.LEAN_TIME_OF_DAY !== "off") for (const k of new Set(keys)) {
    const at = keys.map((x, n) => (x === k ? n : -1)).filter((n) => n >= 0);
    const l = lightIn(at.map((n) => String(wheres[n] || "")).join(" ")) || lightIn(at.map((n) => String(scenes[n]?.visual || "")).join(" ")) || lightIn(String(o.topic || ""))
      // ("Late at night in their closed diner … she leaves in the morning" says both, so it said neither, and the diner was filmed by
      //  day: the idea's opening words are when it happens — "First Dollar, Framed", 2026-12-22)
      || lightIn(String(o.topic || "").split(/[.!?,;]/)[0]);
    if (l) lightOf.set(k, l);
  }
  // (the dark CARRIES on into the next place until a shot relights — the owner on round 14: "The light dimmed then came back on
  //  in next scene": the stair bulb died and the basement below was lit. LEAN_DARK_CARRY=off: one place at a time, as before)
  // (THE FIRST SIGHT IS BARELY A SIGHT — round 33, 12-18, the owner: "there was no build up to the keeper, he just spawned into a
  //  scene". The first shot of the film that names the creature shows it far back, half hidden, in the dark — it steps out later.
  //  LEAN_FIRST_SIGHT=off: as before.)
  const creatures = o.people.filter((p) => p.creature);
  // (…the first shot that SHOWS it: "the hallway is empty, no sign of THE KEEPER" is not a sighting — shownIn)
  const firstSight = process.env.LEAN_FIRST_SIGHT === "off" || !creatures.length || oneTake() ? -1 : scenes.findIndex((x) => (wholeShots() ? shownIn(String(x?.visual || ""), String(x?.where || ""), creatures) : namedIn([String(x?.visual || "")], creatures)).length > 0);
  // (SEEN THROUGH GLASS IS FILMED AS WRITTEN — 12-19, the laundromat: "beyond the glass on the sidewalk, THE KEEPER stands…" was
  //  swapped for the hidden-in-this-room first sight, and the film showed a dark laundromat instead of the window. The lock is
  //  for a creature hiding INSIDE the room. LEAN_SIGHT_OUTSIDE=lock: as before.)
  const sightOutside = firstSight >= 0 && process.env.LEAN_SIGHT_OUTSIDE !== "lock" && /\b(?:outside|beyond the (?:glass|window|door)|through the (?:glass|window|windshield|doorway)|on the (?:sidewalk|street|lawn|porch|road)|across the (?:street|road|lot))\b/i.test(String(scenes[firstSight]?.visual || ""));
  // (THE LOCK IS FOR A SIGHTING THE SCRIPT WROTE AS ONE — 12-19: the lock swaps the shot for "hidden, still, in this room's far
  //  corner". Right when the script says so ("stands in the dark far corner beside the water heater, half hidden"); wrong when the
  //  script has the creature step out, grab, or be somewhere else ("its face fills the round dryer window") — then the shot is
  //  filmed as written, in a take of its own. sightIsStill. LEAN_SIGHT_AS_WRITTEN=off: every first sight locked, as before.)
  const sightThing = firstSight >= 0 ? (wholeShots() ? shownIn(String(scenes[firstSight]?.visual || ""), String(scenes[firstSight]?.where || ""), creatures)[0] : namedIn([String(scenes[firstSight]?.visual || "")], creatures)[0]) : undefined;
  const firstSightOf = sightThing && !sightOutside && process.env.LEAN_FIRST_SIGHT_LOCK !== "off" && (!wholeShots() || process.env.LEAN_SIGHT_AS_WRITTEN === "off" || sightIsStill(String(scenes[firstSight]?.visual || ""), sightThing, o.people)) ? sightThing : undefined;
  // (…AND THE DARK BELONGS TO ITS PLACE when the whole shot is sent — 12-19: carried into "the film", one dead basement bulb made
  //  every later shot dark in every place: the lit living room upstairs got a darkened picture, a dark grade and "the lights are
  //  out". The brief's rule 6 has the writer open every dark shot "In the dark, lit only by …" — the place the writer says is
  //  dark is dark. LEAN_DARK_CARRY=on: the whole film, as before.)
  //  (…a place FIRST seen while the film is dark is dark too — round 14, the stair bulb died and the basement below was lit —
  //   but a place already seen lit keeps its light: the dark does not climb back up to the living room.)
  const darkFilm = lightsOutShots({ visuals: scenes.map((x) => x?.visual), places: keys.map(() => "the film") });
  const darkPlace = process.env.LEAN_DARK_CARRY === "off" || wholeShots() ? lightsOutShots({ visuals: scenes.map((x) => x?.visual), places: keys }) : darkFilm;
  const darkSet = process.env.LEAN_DARK_CARRY === "off" ? darkPlace
    : process.env.LEAN_DARK_CARRY === "on" || !wholeShots() ? darkFilm
    : new Set([...darkFilm].filter((n) => { if (darkPlace.has(n)) return true; let d = n; while (d > 0 && darkFilm.has(d - 1)) d--; return keys.indexOf(keys[n]) >= d; }));
  const global = leanGlobalLine(o.genre);
  const byTok = (n: string): LeanPerson | undefined => o.people.find((p) => nameToken(p.name) === nameToken(n));
  const CALL_MAX = Math.max(CALL_MIN_SECONDS + SHOT_MAX_SECONDS, Math.min(CALL_MAX_SECONDS, Math.floor(o.maxSeconds ?? CALL_MAX_SECONDS)));

  // 1) the scenes, then the calls: shots added while the call stays within 30 seconds
  type Draft = { placeKey: string; where: string; scene: number; part: number; idx: number[]; secs: number[] };
  const drafts: Draft[] = [];
  let scene = -1;
  // (THE LENGTH ASKED — the owner, 2026-12-06: "FIX THE LENGTH FIRST". A shot runs as long as its line, and lean films came out
  //  a quarter short: 38–45 s for 52 asked. With `targetSeconds` the shots are stretched EVENLY to it — never an insert, never
  //  past SHOT_MAX_SECONDS — before the calls are cut: stretchToLength)
  // (a silent REACTION is 3 s at most — "Fluent In Trouble" held one for 8 s of two people staring at nothing: the reviews)
  const shotSecs = stretchToLength(scenes.map((s) => scriptShotSeconds(s)), scenes.map((s) => (s?.beat === "insert" && !scriptTurns(s).length) || s?.beat === "react"), o.targetSeconds, wholeShots());
  // (a scene = a run of shots in one place; one longer than a call is cut into EVEN parts — evenParts)
  const placeSeen = new Map<string, Set<string>>();
  const lastAt = new Map<string, string>();
  const emptyAt = (n: number): boolean => wholeShots() && process.env.LEAN_EMPTY_TAKE !== "off" && n >= 0 && n < scenes.length && shotSecs[n] >= CALL_MIN_SECONDS && !scriptTurns(scenes[n]).length
    && !shownIn(String(scenes[n]?.visual || ""), String(scenes[n]?.where || ""), o.people).length && !unnamedSomeone(String(scenes[n]?.visual || ""));
  // (which creatures a shot SHOWS — by the same reading the take's cast is made from: shownIn, "gone" and "empty" understood)
  const peopleAt = (n: number): string[] => shownIn(String(scenes[n]?.visual || ""), String(scenes[n]?.where || ""), o.people).filter((p) => !p.creature).map((p) => nameToken(p.name));
  const creaturesAt = (n: number): string => shownIn(String(scenes[n]?.visual || ""), String(scenes[n]?.where || ""), o.people).filter((p) => p.creature).map((p) => nameToken(p.name)).sort().join("+");
  // (ONE MINUTE IN TAKES — chainOn: a long place is cut into takes of about 20 seconds, each cut where the next take starts
  //  cleanly on the last frame of the one before: after a shot that shows the people — never an insert, a close-up of a thing or
  //  of a hand, a POV, an empty shot or the creature's first sight — before a shot of the same people, no time passing, and no
  //  creature appearing or leaving across the cut. chainParts weighs these against an even split.)
  const chained = chainOn(o.targetSeconds);
  const shotHead = (n: number): string => String(scenes[n]?.visual || "").split(":")[0];
  const noFrame = (n: number): boolean => scenes[n]?.beat === "insert" || n === firstSight || !peopleAt(n).length || partClose(String(scenes[n]?.visual || "")) || /\bPOV\b/i.test(shotHead(n))
    // (…nor a close of a face: the next take cannot go on from it — startsOn, "Room Nine, Thin Walls")
    || (process.env.LEAN_CLOSE_CARRY !== "on" && closeFraming(String(scenes[n]?.visual || "")) && !closeFraming(String(scenes[n + 1]?.visual || "")));
  // (a take may OPEN on a close of a hand — startsOn's goesOn — though never end on one: a small price, as a close-up's)
  const noStart = (n: number): boolean => scenes[n]?.beat === "insert" || n === firstSight || !peopleAt(n).length || /\bPOV\b/i.test(shotHead(n));
  const saidAt = (n: number): string => String(scenes[n]?.visual || "").replace(/"[^"]*"/g, " ");
  const whoAt = (n: number): Set<string> => new Set(shownIn(String(scenes[n]?.visual || ""), String(scenes[n]?.where || ""), o.people).map((p) => nameToken(p.name)));
  const seamCost = (a: number, b: number): number => {
    let cost = 0;
    if (noFrame(a)) cost += 6;
    if (noStart(b) || TIME_PASSED.test(saidAt(b))) cost += 6;
    else if (partClose(String(scenes[b]?.visual || ""))) cost += 2;
    if (/^\s*(?:extreme\s+|tight\s+|big\s+)?close/i.test(shotHead(a))) cost += 2;
    const was = whoAt(a);
    const now = whoAt(b);
    if (was.size !== now.size || [...now].some((t) => !was.has(t))) {
      cost += 1.5;
      // (fewer: those left out stay in the frame — unless the words say they went; more: only someone said to arrive)
      if ([...now].every((t) => was.has(t))) { if (GONE_SAID.test(saidAt(b)) || GOES_SAID.test(saidAt(a))) cost += 6; }
      else if (!arrivalSaid(saidAt(b))) cost += 4;
    }
    return cost;
  };
  // (A FILM OF HALF A MINUTE IS ONE TAKE, ALWAYS — 12-24, the tailor's shop: our own sums made its nine shots 32 s where its writer had timed them to
  //  30, so it was cut in two, the writer's prompt was thrown away with its "he wears the grey jacket to the end", and the jacket came and went. `told`:
  //  there is such a prompt for this very script. The sums give way: a second off the longest shots until it fits.)
  const forOne = !!o.told && Number(o.targetSeconds) <= CALL_MAX;
  if (forOne) for (let over = shotSecs.reduce((a, b) => a + b, 0) - CALL_MAX; over > 0; over--) { const k = shotSecs.indexOf(Math.max(...shotSecs)); if (shotSecs[k] <= 2) break; shotSecs[k]--; }
  const wholeInOne = oneTake() && wholeShots() && process.env.LEAN_ONE_ROAD !== "off" && (forOne || !darkSet.size) && shotSecs.reduce((a, b) => a + b, 0) <= CALL_MAX;
  for (let i = 0; i < scenes.length; ) {
    let j = i + 1;
    // (SOMEONE WALKS IN, A NEW CALL — round 13: Valentina came down at the end of the basement stretch, and as one call's element
    //  she stood in the basement from its first shot. A shot naming someone the stretch has not shown yet starts a new scene,
    //  which starts on the frame the one before ended on — continuedFrom/returnedFrom. LEAN_ENTRANCE_SPLIT=off: as before.)
    const seenRun = placeSeen.get(keys[i]) || new Set<string>();
    placeSeen.set(keys[i], seenRun);
    namedIn([seenLean(String(scenes[i]?.visual || ""), String(scenes[i]?.where || ""))], o.people).forEach((p) => { seenRun.add(nameToken(p.name)); lastAt.set(nameToken(p.name), keys[i]); });
    // (ONE TAKE FROM PLACE TO PLACE — 12-23: a film that fits one take is one take, the road AND the market. LEAN_ONE_ROAD=off: a take a place, as before.)
    while (j < scenes.length && (keys[j] === keys[i] || wholeInOne)) {
      const here = namedIn([seenLean(String(scenes[j]?.visual || ""), String(scenes[j]?.where || ""))], o.people).map((p) => nameToken(p.name));
      // (ONE TAKE: nothing inside a place starts a new call — oneTake)
      if (oneTake()) { here.forEach((t) => { seenRun.add(t); lastAt.set(t, keys[i]); }); j++; continue; }
      // (only someone ARRIVING — last seen in another place: two people first named one shot apart in a talk are both there)
      // (THE LIGHT DIES, A NEW CALL — round 17: the bulb burst mid-call and Kling lit the room again two shots later; the shots
      //  after the death start from the burst's last frame, darkened. LEAN_DARK_SPLIT=off: as before.)
      if (process.env.LEAN_DARK_SPLIT !== "off" && darkSet.has(j) && !darkSet.has(j - 1)) break;
      // (THE FIRST SIGHT IS A TAKE OF ITS OWN — round 34, 12-18: in one call with the shots after it, the Keeper slid out of his
      //  corner into the open inside the very shot that should only glimpse him. Alone in its call, nothing after it pulls him forward.
      //  LEAN_FIRST_SIGHT=off: as before.)
      if (firstSight >= 0 && (j === firstSight || j - 1 === firstSight)) break;
      // (A SHOT WITH NOBODY IN IT IS A TAKE OF ITS OWN — 12-19: "the empty dark sidewalk beyond the front window" was filmed with
      //  both people standing in it, and "the gap between two parked cars, empty" as MEI looking into the lens. A take's cast
      //  photos belong to the whole request; no word keeps a face out of one shot of it. Alone, the take is sent NO faces — the
      //  model cannot film someone it was not handed. Only a shot of 3 s or more (Kling's shortest take); a shorter one stays
      //  in its take, told "Nobody is in this shot". LEAN_EMPTY_TAKE=off: as before.)
      // (…AND NEVER A CUT THAT LEAVES A TAKE UNDER KLING'S 3 SECONDS — the review, 12-19: a two-second line beside an object shot
      //  became a take of its own, padded to three; ten such shots rendered 30 s and were priced 22, since the price reads only
      //  the script's own seconds (leanRunSeconds). The shots before the cut and the run after it must each fill a take; where
      //  they do not, the empty shot stays in its take, told "Nobody is in this shot", as a shorter one always was.
      //  LEAN_EMPTY_PAD=on: cut regardless.)
      if (emptyAt(j) !== emptyAt(j - 1)) {
        let before = 0;
        for (let b = i; b < j; b++) before += shotSecs[b];
        let after = 0;
        for (let n = j; n < scenes.length && keys[n] === keys[i] && emptyAt(n) === emptyAt(j); n++) after += shotSecs[n];
        if (process.env.LEAN_EMPTY_PAD === "on" || (before >= CALL_MIN_SECONDS && after >= CALL_MIN_SECONDS)) break;
      }
      // (THE CREATURE'S PICTURE GOES ONLY TO THE TAKES THAT SHOW IT — 12-19. The laundromat: "the dark sidewalk outside is empty,
      //  the figure gone" sat in one take with the two shots after it, where the creature is inside — so that request carried the
      //  creature's photos, and a face a request carries can turn up in any shot of it. The owner, 12-17: "We only send the
      //  engine what it needs." A shot that shows a different set of creatures than the one before it starts a new take; the
      //  take without the creature is not sent its picture at all. Only between shots of 3 s or more (Kling's shortest take),
      //  so no take is padded and the price is unchanged. LEAN_CREATURE_TAKE=off: one take, as before.)
      if (wholeShots() && process.env.LEAN_CREATURE_TAKE !== "off" && shotSecs[j] >= CALL_MIN_SECONDS && shotSecs[j - 1] >= CALL_MIN_SECONDS && creaturesAt(j) !== creaturesAt(j - 1)) break;
      // (…AND A PERSON'S ONLY FROM THE SHOT THEY WALK IN — the same reason. A comedy: OMAR and MEI wait in a meeting room, "the
      //  chair across from them is empty and the door is shut", and in the third shot "the door opens and ANDRES walks in" — as
      //  one take the request carried ANDRES from its first second. A shot that shows somebody the take has not shown yet, and
      //  whose words say they ARRIVE, starts a new take; it begins on the frame the one before ended on (startsOn), so they
      //  walk into the room as it was left. Someone first NAMED later with no arrival written was there all along: one take.
      //  LEAN_ARRIVAL_TAKE=off: as before.)
      if (wholeShots() && process.env.LEAN_ARRIVAL_TAKE !== "off" && shotSecs[j] >= CALL_MIN_SECONDS) {
        const before = new Set<string>();
        let secsBefore = 0;
        for (let b = i; b < j; b++) { peopleAt(b).forEach((t) => before.add(t)); secsBefore += shotSecs[b]; }
        if (before.size && secsBefore >= CALL_MIN_SECONDS && peopleAt(j).some((t) => !before.has(t)) && arrivalSaid(String(scenes[j]?.visual || ""))) break;
      }
      // (ONLY WHO IS THERE GOES TO THE ENGINE — the owner, 2026-12-17: "we would have to be sending the images of them to the engine
      //  when we shouldn't". A call carries its people's pictures for every shot in it, so someone NEW in the picture starts a new
      //  call: the call before never had their picture. More cuts, each with only its own people. LEAN_CAST_SPLIT=off: arrivals only.)
      //  (a REVEAL — someone silent, never in the staging, first in the picture partway in: the creature in the corner — or someone
      //   last seen elsewhere. Two people talking, first named a shot apart, stay one call.)
      const talks = (t: string) => scenes.slice(i).some((x) => keys[scenes.indexOf(x)] === keys[i] && turnsOf(x?.caption).some((u) => nameToken(u.speaker) === t));
      const staged = (t: string) => scenes.slice(i, j).some((x) => namedIn([String(x?.staging || "")], o.people).some((p) => nameToken(p.name) === t));
      if (process.env.LEAN_CAST_SPLIT !== "off" && seenRun.size && j - i >= 2 && here.some((t) => !seenRun.has(t) && !staged(t) && (lastAt.get(t) ? lastAt.get(t) !== keys[i] : !talks(t)))) break;
      if (process.env.LEAN_ENTRANCE_SPLIT !== "off" && seenRun.size && ARRIVES.test(String(scenes[j]?.visual || "")) && here.some((t) => !seenRun.has(t) && !!lastAt.get(t) && lastAt.get(t) !== keys[i])) break;
      here.forEach((t) => { seenRun.add(t); lastAt.set(t, keys[i]); });
      j++;
    }
    scene++;
    const run = Array.from({ length: j - i }, (_, k) => i + k);
    // (THE WHOLE TEXT FITS — with every sentence sent a long take's text could pass what Kling reads (GUIDE_MAX): such a part is
    //  cut again, evenly by its words, into takes that each fit. Nothing is ever clipped to make it fit.)
    // (…a long place of a film of more than one take: takes of about 20 seconds, cut where the next starts cleanly — chainParts)
    const bySeconds = chained
      ? chainParts(run.map((x) => shotSecs[x]), run.map((x, k) => (k > 0 ? seamCost(run[k - 1], x) : 0)), o.chainMax && o.chainMax > 0 ? o.chainMax : ACTED_CALL_MAX_SECONDS, !!(o.chainMax && o.chainMax > 0))
      : evenParts(run.map((x) => shotSecs[x]), CALL_MAX);
    const parts = !wholeShots() ? bySeconds : bySeconds.flatMap((part) => {
      const chars = part.map((k) => guideShotChars(scenes[run[k]], darkSet.has(run[k])));
      return GUIDE_HEAD_CHARS + chars.reduce((a, b) => a + b, 0) <= guideMax() ? [part] : evenParts(chars, guideMax() - GUIDE_HEAD_CHARS).map((sub) => sub.map((n) => part[n]));
    });
    parts.forEach((part, p) => {
      const idx = part.map((k) => run[k]);
      drafts.push({ placeKey: keys[i], where: wheres[i], scene, part: p, idx, secs: idx.map((x) => shotSecs[x]) });
    });
    i = j;
  }

  // 2) each call's people and words
  return stillOpen(o.scenes, keepThere(drafts.map((d, dn) => {
    const shots = d.idx.map((i) => scenes[i] || {});
    const turnsAt = shots.map((s) => scriptTurns(s));
    // who is in it: the speakers and the people its shots' words name, in the order they come; then whoever the place's
    // picture shows. Only stock actors are elements — at most 7; the speakers' voices first, at most 3.
    // (ONLY THE PEOPLE IN THE PICTURE are elements — a speaker no shot of the scene shows is a voice from off screen, and their
    //  picture never goes to the engine: the owner, 2026-12-17. LEAN_SPEAKERS_ARE_ELEMENTS=on: as before.)
    const speakerTexts = true;
    const texts = shots.flatMap((s, k) => [...(speakerTexts ? turnsAt[k].map((t) => `${t.speaker}:`) : []), seenLean(String(s.visual || ""), String(s.where || ""))]);
    const seen: LeanPerson[] = [];
    for (const p of namedIn(texts, o.people)) if (!seen.includes(p)) seen.push(p);
    // (…and everybody of its whole SCENE — a part cut from a longer scene is the same people in the same place: VALENTINA was
    //  left out of the part that held only JAMAL's line — the test review, 2026-12-06)
    const sceneTexts = drafts.filter((x) => x.scene === d.scene && x !== d).flatMap((x) => x.idx.map((i) => scenes[i] || {})).flatMap((s) => [...(s.beat === "insert" || !speakerTexts ? [] : turnsOf(s.caption)).map((t) => `${t.speaker}:`), seenLean(String(s.visual || ""), String(s.where || ""))]);
    for (const p of namedIn(sceneTexts, o.people)) if (!seen.includes(p)) seen.push(p);
    for (const n of o.present?.[d.placeKey] || []) { const p = byTok(n); if (p && !seen.includes(p)) seen.push(p); }
    // (A VOICE FROM ANOTHER ROOM IS NOT SENT — round 22: "MEI: (from upstairs) Danny?" in the basement made her an element there,
    //  and an element is drawn. A speaker no shot of this place SHOWS is heard only: their picture stays home. LEAN_VOICE_ELEMENTS=on: as before.)
    if (process.env.LEAN_VOICE_ELEMENTS !== "on") {
      const sceneIdx = drafts.filter((x) => x.scene === d.scene).flatMap((x) => x.idx);
      // (…but someone whose FIRST shot in this scene is an ARRIVAL after this call is not here yet — round 30: VALENTINA came to
      //  the stairwell door in the basement's last shot, and the calls before it were sent her picture)
      const upTo = Math.max(...d.idx);
      const arrivesLater = (p: LeanPerson): boolean => { const first = sceneIdx.filter((n) => namedIn([seenLean(String(scenes[n]?.visual || ""), String(scenes[n]?.where || ""))], [p]).length).sort((x, y) => x - y)[0]; return first !== undefined && first > upTo && (ARRIVES.test(String(scenes[first]?.visual || "")) || /\b(?:leans? into|steps? into|appears?|comes? down|at the top of the stairs)\b/i.test(String(scenes[first]?.visual || ""))); }; // (THIS scene only — round 25: Valentina came down later, and counting the whole basement sent her picture from its first shot)
      const placeShown = new Set(namedIn(sceneIdx.map((n) => scenes[n] || {}).map((x) => seenLean(String(x?.visual || ""), String(x?.where || ""))), o.people).map((p) => nameToken(p.name)));
      for (let n = seen.length - 1; n >= 0; n--) if (!placeShown.has(nameToken(seen[n].name)) && !(o.present?.[d.placeKey] || []).some((m) => nameToken(m) === nameToken(seen[n].name))) seen.splice(n, 1);
      if (process.env.LEAN_ARRIVES_LATER !== "off") for (let n = seen.length - 1; n >= 0; n--) if (arrivesLater(seen[n])) seen.splice(n, 1);
    }
    // (ONLY WHO THIS TAKE SHOWS — 12-19, round 46: MEI, seen once at the basement door in the scene's last shot, was sent to the
    //  20 s take of DANIEL and Lullaby, and her bound voice spoke its own sample there. A person first seen or heard in a LATER shot of the scene stays
    //  home; a creature stays. LEAN_CALL_CAST=off: the whole scene's people, as before.)
    if (process.env.LEAN_CALL_CAST !== "off") {
      const upTo = Math.max(...d.idx);
      const soFar = drafts.filter((x) => x.scene === d.scene).flatMap((x) => x.idx).filter((n) => n <= upTo).map((n) => scenes[n] || {});
      const here = new Set(namedIn(soFar.flatMap((x) => [...scriptTurns(x).map((t) => `${t.speaker}:`), seenLean(String(x.visual || ""), String(x.where || ""))]), o.people).map((p) => nameToken(p.name)));
      for (const n of o.present?.[d.placeKey] || []) here.add(nameToken(n));
      if (here.size) for (let n = seen.length - 1; n >= 0; n--) if (!seen[n].creature && !here.has(nameToken(seen[n].name))) seen.splice(n, 1);
    }
    const speakers = new Set(turnsAt.flat().map((t) => nameToken(t.speaker)).filter(Boolean));
    // ONLY WHO THIS TAKE SHOWS OR HEARS IS SENT (12-19, with the whole shot sent — the owner: "we only send the engine what it
    //  needs"): a face in the request with no words about it is a face the model places where it likes — MEI in a basement take
    //  that never names her, the creature in a take after it has gone, DANIEL in the creature's own locked first sight. Kept:
    //  whoever one of THIS take's shots shows (shownIn) or has speak; and everyone as before when a shot speaks of somebody it
    //  does not name ("she backs away"). The locked first sight: the creature, and whoever speaks over it. LEAN_TAKE_CAST=off: as before.
    if (wholeShots() && process.env.LEAN_TAKE_CAST !== "off") {
      const lockedHere = !!firstSightOf && d.idx.includes(firstSight);
      // ("SHE backs into the wall" — a shot that names nobody but speaks of somebody: most likely whoever this place's last
      //  shot with people showed. They come with the take, so "she" has a face of ours and not one the model makes up.)
      shots.forEach((x, k) => {
        if ((lockedHere && d.idx[k] === firstSight) || !unnamedSomeone(String(x.visual || "")) || shownIn(String(x.visual || ""), String(x.where || ""), o.people).length) return;
        for (let n = d.idx[k] - 1; n >= 0; n--) {
          if (keys[n] !== d.placeKey) continue;
          const before = shownIn(String(scenes[n]?.visual || ""), String(scenes[n]?.where || ""), o.people).filter((p) => !p.creature);
          if (!before.length) continue;
          for (const p of before) if (!seen.includes(p)) seen.push(p);
          break;
        }
      });
      const shownHere = new Set(shots.flatMap((x, k) => (lockedHere && d.idx[k] === firstSight ? [firstSightOf!] : shownIn(String(x.visual || ""), String(x.where || ""), seen))));
      const vagueHere = shots.some((x, k) => !(lockedHere && d.idx[k] === firstSight) && unnamedSomeone(String(x.visual || "")));
      for (let n = seen.length - 1; n >= 0; n--) {
        const p = seen[n];
        if (shownHere.has(p) || speakers.has(nameToken(p.name))) continue;
        if (vagueHere && !p.creature) continue;
        // (…and whoever the place's own picture shows — the board's picture, when that is what the take is given)
        if (!lockedHere && (o.present?.[d.placeKey] || []).some((m) => nameToken(m) === nameToken(p.name))) continue;
        seen.splice(n, 1);
      }
      // (the creature leads the locked first sight — the server draws elements[0] into the room's picture)
      if (lockedHere) seen.sort((a, b) => (a === firstSightOf ? -1 : b === firstSightOf ? 1 : 0));
    }
    // (more than 7 of ours: whoever SPEAKS is kept first — in the order they come — then the rest as they come)
    const ours = seen.filter((p) => !!p.id);
    const keep = new Set([...new Set([...ours.filter((p) => speakers.has(nameToken(p.name))), ...ours])].slice(0, ELEMENTS_MAX_K4));
    const elements = ours.filter((p) => keep.has(p));
    // (A VOICE ONLY FOR WHO SPEAKS — 12-19: a clone bound to someone with no line in the take read its sample's own words aloud:
    //  "Simple. Effective. Your store on EasyMode" over Lullaby, in MEI's voice. LEAN_VOICE_SILENT=on: as before.)
    const voiced = [...elements.filter((p) => speakers.has(nameToken(p.name))), ...(process.env.LEAN_VOICE_SILENT === "on" ? elements.filter((p) => !speakers.has(nameToken(p.name))) : [])].slice(0, VOICES_MAX_K4).map((p) => p.name);
    const { tag, swap, swapBare } = tagger(elements);
    // (who the place's picture shows, as the call calls them — the wide names them when its own words name nobody)
    const presentHere = (o.present?.[d.placeKey] || []).map((n) => byTok(n)).filter((p): p is LeanPerson => !!p).map((p) => tag(p.name));
    const side = o.sides?.[d.placeKey];
    const sides = side && byTok(side.left) && byTok(side.right) ? { left: tag(byTok(side.left)!.name), right: tag(byTok(side.right)!.name) } : null;

    // a call of less than 3 seconds: its last shot is held longer (Kling 4 makes 3 to 30)
    const secs = [...d.secs];
    const short = CALL_MIN_SECONDS - secs.reduce((a, b) => a + b, 0);
    if (short > 0) secs[secs.length - 1] = Math.min(SHOT_MAX_SECONDS, secs[secs.length - 1] + short);

    let spoken = 0;
    let saidDark = false;
    // (who each shot's line is said to — the reaction after the last line is THEIR face)
    const listenersAt: Array<LeanPerson | undefined> = [];
    const leanShots: LeanShot[] = shots.map((s, k) => {
      const turns = turnsAt[k];
      // (a line written on an insert makes it a spoken shot when the whole shot is sent — scriptTurns)
      const kind: LeanShot["kind"] = s.beat === "insert" && !turns.length ? "insert" : turns.length ? "spoken" : "silent";
      // the framing, picked simply: the call's first shot wide; a line a close-up or over-the-shoulder, in turn (over the
      // shoulder only with somebody there to look past); a silent shot medium; an insert an insert
      // (the call's FIRST shot is always the wide — its first frame is the place's picture — even when the writer opened
      //  the scene on an insert: the thing is then what the wide's action shows)
      // (THE WRITER'S BEAT FRAMES THE SHOT — the review of "Found In Translation Chaos", 2026-12-06: the fixed alternation threw
      //  the writer's staging away. "single" a close-up, "over" over the shoulder, "two" both in a medium shot, "react" a
      //  close-up; no beat: the alternation as before. The wide only opens a SCENE — a part that carries one on starts on the
      //  frame the part before ended on, so it takes its own shot's beat.)
      const byBeat: LeanFrame | null = s.beat === "single" || s.beat === "react" ? "close-up" : s.beat === "over" ? "over-the-shoulder" : s.beat === "two" ? "medium" : null;
      let frame: LeanFrame;
      if (k === 0 && d.part === 0) frame = "wide";
      else if (kind === "insert") frame = "insert";
      else if (kind === "spoken") { frame = byBeat || (spoken % 2 === 1 ? "over-the-shoulder" : "close-up"); spoken++; }
      // (a silent REACTION — the writer's "react" beat — is a face: a close-up; any other silent shot medium)
      else frame = s.beat === "react" ? "close-up" : "medium";
      const speakerTok = nameToken(turns[0]?.speaker || "");
      const others = seen.filter((p) => nameToken(p.name) !== speakerTok);
      // (a VOICE is not a person in the room — "VALENTINA's voice from the stairs" never makes her the one talked to: round 12)
      const namedPeople = namedIn([seenLean(String(s.visual || ""), String(s.where || "")), ...turns.map((t) => `${t.speaker}:`)], o.people);
      const named = namedPeople.map((p) => tag(p.name));
      // (THE LISTENER IS THIS SHOT'S — the other person its own words name; else the call's other person, unless the shot has
      //  the speaker ALONE: "VALENTINA, alone at the bed, says to JAMAL" before he came in — the test review, 2026-12-06)
      const hereOther = namedPeople.find((p) => nameToken(p.name) !== speakerTok);
      const alone = /\balone\b/i.test(String(s.visual || ""));
      // (A LINE IS SAID TO WHOEVER THE SPEAKER IS TALKING WITH — the nearest OTHER speaker in this call, before it, else after.
      //  "The Italian Earpiece", 2026-12-07: Mei only fed lines through an earpiece from outside, but the shots' words named her,
      //  so the client's punchline "I loved your grandmother" was said to Mei, over Mei's shoulder — she appeared in a room she
      //  wasn't in. A conversation partner is someone who speaks here; someone only mentioned isn't the one being talked to.)
      const partnerTok = (() => {
        for (let b = k - 1; b >= 0; b--) for (const t of [...turnsAt[b]].reverse()) { const n = nameToken(t.speaker); if (n && n !== speakerTok) return n; }
        for (let a = k + 1; a < turnsAt.length; a++) for (const t of turnsAt[a]) { const n = nameToken(t.speaker); if (n && n !== speakerTok) return n; }
        return "";
      })();
      // (round 30: "muttering to himself" was sent as "says to @Element2" — a line said to oneself has no listener)
      const selfTalk = process.env.LEAN_SELF_TALK !== "off" && /\bto (?:himself|herself|themselves|themself)\b|\bunder (?:his|her|their) breath\b|\bmutter/i.test(`${String(s.tone || "")} ${String(s.feel || "")} ${String(s.caption || "")} ${String(s.visual || "")}`);
      const partner = speakerTok && partnerTok && !alone && !selfTalk ? elements.find((p) => nameToken(p.name) === partnerTok) : undefined;
      // (the shot's own words still choose when the one they name SPEAKS in this call — "hands Hana a cup, says…")
      const speaksHere = (p?: LeanPerson) => !!p && turnsAt.some((ts) => ts.some((t) => nameToken(t.speaker) === nameToken(p.name)));
      // (NOBODY SPEAKS TO THE CREATURE — 12-19, read off a real request: "@Element1 says to @Element2: 'What the fuck.'" with
      //  @Element2 the Keeper. That is why he stood facing it at arm's length as if in talk. LEAN_TALKS_TO_THING=on: as before.)
      const listenerP0 = (speaksHere(hereOther) ? hereOther : partner || hereOther) || (others.length && !alone && !selfTalk ? others[0] : undefined);
      const listenerP = listenerP0?.creature && process.env.LEAN_TALKS_TO_THING !== "on" ? undefined : listenerP0;
      const listener = listenerP ? tag(listenerP.name) : "";
      listenersAt[k] = listenerP;
      // (over the shoulder only with THIS shot's listener to look past — else a close-up)
      if (frame === "over-the-shoulder" && (!speakerTok || !listener)) frame = "close-up";
      // (THE CAMERA FITS THE SHOT — round 29: "Close-up of @Element1. The bulb bursts… @Element2 glides at @Element1" filmed only his
      //  face, so the burst and the charge were never seen; "Close-up of @Element1 walks down three steps" never showed the stairs;
      //  "Medium shot. Close on the bulb" gave two framings. The writer's own framing leads when it gives one; a shot whose
      //  subject is a THING ("The bulb bursts", "A silver ornament rolls") or that MOVES across the room is never a face's
      //  close-up. LEAN_WRITER_FRAME=off: as before.)
      if (process.env.LEAN_WRITER_FRAME !== "off" && kind !== "insert") {
        const v0 = String(s.visual || "");
        const art = /^\s*(the|a|an)\s+(\S+)/i.exec(v0);
        const thingLed = !!art && art[2] !== art[2].toUpperCase();
        const travels = /\b(?:walks?|walking|runs?|running|glides?|gliding|charges?|charging|lunges?|lunging|backs? (?:away|into|up|toward)|stumbles?|descends?|climbs?|crosses|crossing|rushes?|rushing|rolls?|rolling|bursts?|explodes?|shatters?|falls?|drags?)\b/i.test(v0);
        if (/^\s*(?:(?:extreme |very )?wide|medium|close(?:-up| on| up)|insert|low[- ]angle|high[- ]angle|overhead|from (?:behind|above|below)|over[- ]the[- ]shoulder|pov\b)/i.test(v0) || /^\s*\S+(?:\s\S+)?['’]s POV\b/i.test(v0)) frame = "own";
        else if (thingLed && (frame === "close-up" || frame === "medium")) frame = "wide";
        else if (frame === "close-up" && travels) frame = "medium";
      }
      // (THIS shot's own feeling and delivery — never the genre's: an insert is a thing, and has none)
      const feeling = kind === "insert" ? { feel: "", tone: "" } : shotFeeling(s);
      // (where its people are — names as their elements' tags; an insert has nobody, so none)
      // (THE SEATING NAMES ONLY WHO IS IN THIS CALL — round 32: "In @Image1: MEI on the bottom step on the left" went to a basement
      //  call that carried Daniel and Lullaby alone; MEI had no element there, so the engine stood a stranger on the stairs. A
      //  seating that still names a cast member after the swap — someone this call does not carry — is left out. LEAN_STAGED_HERE=off: as before.)
      const stagedAll = kind === "insert" ? "" : sentence(swap(plainPeople(String(s.staging || ""), o.genre)), 140);
      const staged = process.env.LEAN_STAGED_HERE !== "off" && stagedAll && namedIn([stagedAll], o.people).length ? "" : stagedAll;
      const prompt = shotWords({
        frame, kind, turns,
        // (an insert that READS something says what it reads — the clock insert came out at the wrong time: the review)
        // (THE FIRST SIGHT IS LOCKED — round 36, the owner: "fix the place pictures and first sight": told only at the END of the
        //  shot that he is barely seen, Kling stood the Keeper lit in the middle of the room. The shot is now these words alone.)
        visual: firstSightOf && d.idx[k] === firstSight ? firstSightWords(tag(firstSightOf.name), hidesBehind(s.visual)) : noBreath(kind === "insert" ? String(s.visual || s.thing || "") : plainPeople(String(s.visual || ""), o.genre)),
        reads: kind === "insert" ? readsOf(s.reads) : "",
        feel: feeling.feel,
        tone: kind === "spoken" ? feeling.tone : "",
        where: d.where,
        onScreen: frame === "wide" && !named.length ? presentHere : named,
        listener,
        // (THE SEATING — the writer's STAGING for this shot, in every shot of the call: "In @Image1: Mei and Omar side by side at
        //  his desk." — natural-lines.ts → STAGING_FIELD; no staging: as before)
        lead: k === 0 ? `${global} ${PLACE_REF}${staged ? ` ${staged}.` : ""}` : staged ? `In @Image1: ${staged}.` : PLACE_AGAIN,
        sides: frame === "wide" ? sides : null,
        tag, swap,
      });
      // (12-17, round 9 — VALENTINA only called and screamed from the stairs, and Kling put her IN the basement: a speaker
      //  this shot's own words never put in the room — "VALENTINA's scream from the stairs" is her voice, not her — is heard,
      //  not seen. Said in so many words, after the shot. LEAN_HEARD_OFF=off: as before.)
      const seenWords = String(s.visual || "").replace(/\b([\p{L}]+)['’]s\s+(?:voice|scream|screams|shout|shouts|cry|cries|call|calls|whisper|whispers|laugh|sob|sobs|gasp)\b/giu, "");
      const offScreen = process.env.LEAN_HEARD_OFF === "off" || kind === "insert" ? [] : [...new Set(turns.map((t) => byTok(t.speaker)).filter((p): p is LeanPerson => !!p && !namedIn([seenWords], [p]).length))];
      const heard = offScreen.length ? ` ${offScreen.map((p) => tag(p.name)).join(" and ")} ${offScreen.length > 1 ? "are" : "is"} NOT in this picture — only heard, from off screen, never walking into the frame.` : "";
      // (12-17, round 11 — the bulb burst and two shots later the basement was lit again: once the script kills the light, every
      //  shot after it in that place is told so. acted-grammar.ts → lightsOutShots; LEAN_LIGHTS_OUT=off: as before.)
      // (THE BURST IS SEEN — round 21: the shot where the light dies was told nothing and the bulb never visibly burst)
      // (THEY SEE IT — round 23: the shape stood behind JAMAL while he faced the lens, so he never saw it. A shot where a person
      //  looks at the creature keeps them FACING it. LEAN_FACES_IT=off: as before.)
      // (…and a creature the words say is GONE is not in the shot — shownIn)
      const thing = elements.find((p) => p.creature && namedPeople.some((q) => q === p) && shownIn(String(s.visual || ""), String(s.where || ""), [p]).length > 0);
      const looker = namedPeople.find((p) => !p.creature);
      const facesIt = process.env.LEAN_FACES_IT !== "off" && thing && looker && /\b(?:stares?|staring|looks?|looking|turns?|squints?|eyes|watch(?:es|ing)?|sees?|faces?|facing|backs?)\b/i.test(String(s.visual || ""))
        ? process.env.LEAN_PLAIN !== "off" ? (firstSightOf && d.idx[k] === firstSight ? "" : ` ${tag(looker.name)} looks at ${tag(thing.name)}.`) : ` ${tag(looker.name)} FACES ${tag(thing.name)} in this shot — seen past ${tag(looker.name)}'s shoulder or in profile, eyes on it; never with it behind ${tag(looker.name)}'s back unseen.` : "";
      // (round 28: JAMAL stood calmly beside THE KEEPER — a person in the same shot as the creature is never at ease with it)
      const reacts = process.env.LEAN_REACTS !== "off" && thing && looker ? process.env.LEAN_PLAIN !== "off" ? (firstSightOf && d.idx[k] === firstSight ? "" : ` ${tag(looker.name)} is terrified and backs away from ${tag(thing.name)}.`) : ` ${tag(looker.name)} is NEVER calm beside ${tag(thing.name)}: frozen rigid with fear, or recoiling — stumbling back, hands up, breath ragged — the fear in the whole body.` : "";
      const burst = process.env.LEAN_LIGHTS_OUT !== "off" && !darkSet.has(d.idx[k]) && (darkSet.has(d.idx[k] + 1) || (d.idx[k] === scenes.length - 1 && lightDies(String(s.visual || "")))) ? " We SEE it happen in this shot: the light bursts in a flash of sparks and falling glass, and the room drops dark before the shot ends." : "";
      const dark = process.env.LEAN_LIGHTS_OUT !== "off" && darkSet.has(d.idx[k]) ? " The light here is DEAD: no bulb or lamp in this room is lit — the room stays dark, the only light the spill from a doorway, a phone or a flashlight." : "";
      // (AN EMPTY SHOT STAYS EMPTY — 12-19, the garage: "the gap between two parked cars, empty" was filmed as MEI staring into the
      //  lens: the take had her as an element and nothing said she was not in this shot. LEAN_EMPTY_SHOT=off: as before.)
      const empty = process.env.LEAN_EMPTY_SHOT !== "off" && process.env.LEAN_PLAIN !== "off" && kind !== "insert" && !turns.length && elements.length > 0 && !namedIn([povPlain(String(s.visual || ""))], o.people).length && (!wholeShots() || !unnamedSomeone(String(s.visual || ""))) ? " No people in this shot." : "";
      // THE WHOLE SHOT (wholeShots): all the writer wrote for it, tags for names, its line, who of this take is not in it, the
      // light's state — and none of the engine's own "looks at", "backs away", "comes toward" or first-sight paragraph. The locked
      // first sight keeps its own words (firstSightWords: the take starts on a picture drawn for it).
      let plain: string | undefined;
      let cut: string[] = [];
      let sightWords = "";
      const lockedShot = !!firstSightOf && d.idx[k] === firstSight;
      if (wholeShots()) {
        const shown = lockedShot ? [firstSightOf!] : shownIn(String(s.visual || ""), String(s.where || ""), elements);
        // (the locked first sight: the take starts on a picture of the creature hiding in this room, and nobody else is in it —
        //  so its words are the writer's own sentences about the creature, and no sentence that brings somebody else in)
        const others = o.people.filter((p) => p !== firstSightOf);
        // (…every sentence of it: sightIsStill locks only a shot that names nobody else. `cut` stays empty — and is checked)
        const ownList = lockedShot ? sentencesOf(noBreath(povPlain(String(s.visual || "")))).filter((x) => !namedIn([x], others).length && !otherByPronoun(x)) : [];
        const ownWords = ownList.join(" ");
        sightWords = ownWords;
        cut = lockedShot ? sentencesOf(noBreath(povPlain(String(s.visual || "")))).filter((x) => !ownList.includes(x)) : [];
        let raw = lockedShot
          ? `Static locked camera, nobody else in the frame. ${ownWords || `${firstSightOf!.name} stands still, far back, half hidden, in shadow.`}`
          : oneLine(noBreath(kind === "insert" ? String(s.visual || s.thing || "") : plainPeople(povPlain(String(s.visual || "")), o.genre)));
        // (A CLOSE OF A BARE WALL IS FILMED WIDER — 12-20, "Room Nine, Thin Walls": a close of a wall, the wallpaper, the floor or
        //  the ceiling came out as a blur nobody could read; it is a medium shot with what stands beside it. LEAN_WALL_CLOSE=off.)
        if (!lockedShot && process.env.LEAN_WALL_CLOSE !== "off") raw = widenBareClose(raw);
        // (…and light moving on a wall is said as its source — lightAsSource. LEAN_LIGHT_SOURCE=off: as written.)
        if (!lockedShot && process.env.LEAN_LIGHT_SOURCE !== "off") raw = lightAsSource(raw);
        // (someone the words name only to say they are GONE is not tagged — a tag is a face: "the sidewalk is empty, the figure gone")
        for (const p of namedIn([raw], o.people)) if (!shown.includes(p) && !offScreen.includes(p) && shownIn(raw, "", [p]).length === 0) {
          raw = raw.replace(new RegExp(`(?<![\\p{L}\\p{N}_@])(?:the\\s+)?${escapeRe(nameToken(p.name))}(?![\\p{L}\\p{N}_])(?!['’]s\\s+(?!${OWN_PART}))`, "giu"), p.creature ? "the figure" : "the other person");
        }
        const words = swapBare(raw).replace(/\s+([.,;:!?])/g, "$1");
        const delivery = kind === "spoken" ? oneLine(feeling.tone || feeling.feel) : "";
        const saidP = turns.filter((t) => lineForTake(t.line)).map((t, n) => {
          const who = t.speaker ? tag(t.speaker) : "Someone";
          // (SAID TO THE ONE WHO IS THERE — the listener worked out above when they are in this shot; else, when the shot shows
          //  exactly ONE other person, that person: "Mei, what? There's nothing." lost its "to MEI" once the creature the words
          //  call gone was the first other name in them. Never the creature, never to oneself.)
          const rest = shown.filter((p) => !p.creature && tag(p.name) !== who);
          // (A LINE CALLED TO SOMEONE NOT SEEN — 12-20, "Room Nine, Thin Walls": "Hey. You okay in there?" said to the wall went to
          //  MEI as "says to @Element2". Said to no one here, unless it names someone in the shot. LEAN_CALLED_UNSEEN=off: as before.)
          const unseen = process.env.LEAN_CALLED_UNSEEN !== "off" && calledUnseen(t.line) && !shown.some((p) => addressedIn(t.line, p.name));
          const toP = unseen ? undefined : listenerP && !listenerP.creature && shown.includes(listenerP) && listener !== who ? listenerP : !alone && !selfTalk && rest.length === 1 ? rest[0] : undefined;
          // (…unless the shot has them look at a THING as they speak: said still looking at it, to no one — lookedAtThing)
          const eyes = n === 0 ? lookedAtThing(String(s.visual || ""), t.speaker || "", o.people) : "";
          // (…and still said TO them when the line names them: "Mei, what? There's nothing." — to her, eyes on the window)
          const to = toP && (!eyes || addressedIn(t.line, toP.name)) ? ` to ${tag(toP.name)}` : "";
          return `${who} says${to}${eyes ? `, still looking at ${eyes}` : ""}${n === 0 && delivery ? ` (${delivery})` : ""}: "${lineForTake(t.line)}"`;
        }).join(" ");
        const readsP = kind === "insert" && readsOf(s.reads) ? ` It reads exactly ${readsOf(s.reads)}, in clear digits.` : "";
        // WHO IS IN THE SHOT, said the positive way ("Only @Element1 is in this shot" — never a list of who is missing: a tag in
        // the words is a face the model reaches for). Said when the take carries somebody this shot does not show; never when
        // the shot's words speak of somebody they do not name — the engine cannot know who "she" is.
        const absent = elements.filter((p) => !shown.includes(p) && !offScreen.includes(p));
        // (a close-up ON one person is that person alone, whatever pronoun its words use: "his hand finding the shelf behind him")
        const written = oneLine(String(s.visual || ""));
        const closeOnOne = shown.length === 1 && /^\s*(?:extreme\s+|tight\s+)?close(?:-up|\s+up)?\s+on\b/i.test(written);
        // (one person named and a pronoun for another — "DANIEL turns to her" — or the creature by a word and no name — "back away
        //  from it", "the thing in the corner": somebody the engine cannot name is in the shot, so it says nothing)
        const byPronoun = !closeOnOne && shown.length === 1 && otherByPronoun(written);
        const thingByWord = absent.some((p) => p.creature) && /\b(?:the\s+(?:creature|thing|figure|shape|monster|intruder|stranger|woman|man|girl|boy|child)|(?:from|at|toward|towards|past|behind|beside|with|near|on|to)\s+it)\b/i.test(written.replace(/"[^"]*"/g, " "));
        const tags = shown.map((p) => tag(p.name));
        // (12-23: "Close on SARA's sandals … the glow of THE GHOST": she is in it, by her feet, and was told "Only the ghost is in this shot")
        const byTheirs = absent.some((p) => !p.creature && new RegExp(`\\b${escapeRe(nameToken(p.name))}['’]s\\b`, "i").test(written.replace(/"[^"]*"/g, " ")));
        const presence = lockedShot || !elements.length || !absent.length || byTheirs ? ""
          : !shown.length ? (unnamedSomeone(written) || thingByWord || /\b(?:nobody|no one|no people|no person)\b/i.test(written) ? "" : " Nobody is in this shot.")
          : byPronoun || thingByWord ? ""
          : ` Only ${tags.length > 1 ? `${tags.slice(0, -1).join(", ")} and ${tags[tags.length - 1]} are` : `${tags[0]} is`} in this shot.`;
        const shownThing = shown.find((p) => p.creature);
        // (THE CREATURE IS IN THE PLACE, NOT ITS PHOTO — 12-20, "Wrong Floor, Doors Closing": "Wide: THE BENT WOMAN alone at the
        //  far end of the dark hallway" came out as her reference photo, the same grey studio wall and pose: the hallway was in
        //  no picture the take had. Every creature portrait stands on a plain studio wall. LEAN_THING_IN_PLACE=off: as before.)
        const inPlace = process.env.LEAN_THING_IN_PLACE !== "off" && !lockedShot && !byTheirs && shownThing && shown.every((p) => p.creature)
          // (…IN THE DARK WHEN THE WORDS SAY SO — 12-20, "Room Nine, Thin Walls": "MOURNING MARY alone, standing in the dark
          //  bathroom doorway" after the door swung open "into total darkness", and Kling 4 lit her in a warm, tiled bathroom —
          //  "in its light" was read as light. LEAN_THING_DARK=off: as before.)
          // (…and OUTSIDE WHEN IT IS SEEN THROUGH A WINDOW — 12-20, "Humming at the Door": "Through the side window: LULLABY
          //  stands on the porch" was told "with this room behind" her — the room the story keeps her out of until the end. The
          //  shot is read as outsideSightOf reads a take's first shot. LEAN_THING_OUTSIDE=off: as before.)
          ? (process.env.LEAN_THING_OUTSIDE !== "off" && outsideSightOf({ elements: [shownThing], shots: [{ prompt: written, plain: written } as unknown as LeanShot], where: String(s.where || "") })
            ? ` ${tag(shownThing.name)} is really there outside, on the other side of the glass — never in front of a plain studio wall like in its photos.`
            // (…and HIDDEN WHEN IT IS ONLY A SHADOW BEHIND A COVERING — 12-20, "Curtain Pulled Shut": "Behind the blue cloth, a dark
            //  shape slowly sits up. The shadow of a head rises." was told "really there in this place, in its light, with this room
            //  behind" Grey — and Kling sat him in plain sight in front of the curtain, glowing eyes and all, two shots before his
            //  hand comes round it. LEAN_THING_HIDDEN=off: as before.)
            : process.env.LEAN_THING_HIDDEN !== "off" && hiddenBehindCover(written)
            ? ` ${tag(shownThing.name)} stays hidden behind ${hiddenBehindCover(written)}: only a dark shadow of ${tag(shownThing.name)} shows through it — never the face, never in the open.`
            : process.env.LEAN_THING_DARK !== "off" && darkPlaceSaid(written)
            ? ` ${tag(shownThing.name)} is really there in this place, in the dark: only a little light from the room reaches ${tag(shownThing.name)}, and behind ${tag(shownThing.name)} is black — never in front of a plain studio wall like in its photos.`
            // (…and IN THE ROOM WHEN IT IS LIT — 12-20, Room Nine: "MOURNING MARY, suddenly inches from the lens" came out as her
            //  portrait on a plain grey backdrop, nothing of the motel behind her; the room is named behind it — "this room", never
            //  "@Image1", which in a take that goes on from a frame shows the people too. LEAN_THING_ROOM_BEHIND=off: as before.)
            : process.env.LEAN_THING_ROOM_BEHIND !== "off"
              ? ` ${tag(shownThing.name)} is really there in this place, in its light, with this ${outdoorPlace(String(s.where || "")) ? "same place" : "room"} behind ${tag(shownThing.name)} — never a plain studio wall like in its photos.`
              : ` ${tag(shownThing.name)} is really there in this place, in its light, never in front of a plain studio wall like in its photos.`) : "";
        // (THEY TURN TO SEE IT — 12-20, "Level Five, Row Ten": "MOURNING MARY suddenly stands right behind them … MEI screams"
        //  said nothing of anyone looking at her, so the scream went to the lens with her behind them. A shot that shows the
        //  creature with people, where someone screams, freezes or backs away and nobody looks at anything, says who turns.)
        const unquoted = written.replace(/"[^"]*"/g, " ");
        const turnsToIt = process.env.LEAN_FACE_IT !== "off" && shownThing && !lockedShot && shown.some((p) => !p.creature)
          && /\b(?:screams?|screaming|shrieks?|shrieking|gasps?|freezes|frozen|backs? (?:up|away)|backing (?:up|away)|recoils?|recoiling|stumbles? back|stumbling back|flinch(?:es|ing)?)\b/i.test(unquoted)
          && !/\b(?:looks?|looking|stares?|staring|turns?|turning|spins?|spinning|whirls?|whirling|fac(?:es|ing)|sees?|seeing|watch(?:es|ing)?|glances?|glancing|peers?|peering)\b/i.test(unquoted)
          ? ` Whoever screams, freezes or backs away turns to face ${tag(shownThing.name)}.` : "";
        // (THE DROP IS A REAL DROP — 12-20, "he is dropping his keys from like two inches off of the ground": "Close on DANIEL's
        //  hand … the car keys slip out of his fingers and fall onto the concrete floor" was framed down by the tire. Not when
        //  the one who drops it crouches, kneels or sits.)
        const realDrop = process.env.LEAN_REAL_DROP !== "off" && /\b(?:hand|hands|fingers|grip)\b/i.test(unquoted)
          && /\b(?:slips?|slipping|falls?|falling|drops?|dropping|tumbles?|tumbling|clatters?|clattering)\b/i.test(unquoted)
          && /\b(?:floor|ground|concrete|pavement|asphalt|tiles?)\b/i.test(unquoted)
          && !/\b(?:crouch\w*|kneel\w*|knelt|squat\w*|sits?|sitting|seated|lying|lies)\b/i.test(unquoted)
          // (…and says where the camera is — 12-20, "Keys on the Roof Deck": "Close on DANIEL's hand beside his leg … DANIEL's
          //  boots stand beside them" framed the boots, and the hand came down to them over "from the hand at their side")
          ? " The camera shows the leg from the hip down to the floor: the hand hangs at hip height, and it falls from there all the way down to the floor." : "";
        // (THE DEAD LIGHT, ONCE: the long sentence went on every dark shot of a take, over the writer's own "In the dark, lit only
        //  by the moon:" — and argued with it: "the only light the spill from a doorway, a phone or a flashlight". Said once a
        //  take, short, and only on a shot whose own words do not already open in the dark. The dark START PICTURE carries it.)
        const darkP = dark && !/^\s*(?:[A-Za-z -]{0,24}:\s*)?in (?:the |near |total |complete |pitch )?dark/i.test(written) && !saidDark ? " The lights in this room are out and stay out." : "";
        if (darkP) saidDark = true;
        plain = oneLine(`${words && !/[.!?…]["'’]?$/.test(words) ? `${words}.` : words}${readsP}${saidP ? ` ${saidP}` : silentTail(written, o.people)}${heard}${presence}${process.env.LEAN_BURST === "on" ? burst : ""}${darkP}${shownThing && process.env.LEAN_ONE_THING !== "off" ? ` There is only ONE ${tag(shownThing.name)} in the picture.` : ""}${inPlace}${turnsToIt}${realDrop}`);
      }
      return { index: d.idx[k], kind, frame, turns, seconds: secs[k], ...(plain !== undefined ? { plain } : {}), ...(cut.length ? { cut } : {}), ...(lockedShot ? { sight: { behind: hidesBehind(s.visual), words: sightWords } } : {}), ...(wholeShots() ? { shows: (lockedShot ? [firstSightOf!] : shownIn(String(s.visual || ""), String(s.where || ""), elements)).map((p) => p.name) } : {}), prompt: prompt + empty + heard + facesIt + reacts + burst + dark + (thing && process.env.LEAN_ONE_THING !== "off" ? ` There is only ONE ${tag(thing.name)} in the picture.` : "") + (thing && d.idx[k] === firstSight && !firstSightOf && (!wholeShots() || !sightOutside) ? ` This is the FIRST time ${tag(thing.name)} is seen, and it is BARELY seen: far back in the darkest part of the room, half hidden behind what stands there, perfectly still, only its outline and a hint of its face — it was not there a moment ago, and it does not step forward or into the light in this shot.` : "") };
    });
    // THE LAST LINE LANDS ON A FACE (the review of "Found In Translation Chaos", 2026-12-06: the punchline played over hands on a
    // table and the one it was aimed at never reacted). When a film's last shot is spoken — never horror's, whose last shot is
    // what is SEEN — a silent close-up of the one it was said to is added after it, REACTION_SECONDS long.
    const last = leanShots[leanShots.length - 1];
    if (dn === drafts.length - 1 && last?.kind === "spoken" && lastReactionOn(o.genre) && secs.reduce((a, b) => a + b, 0) + REACTION_SECONDS <= CALL_MAX) {
      const them = listenersAt[leanShots.length - 1];
      if (them) {
        leanShots.push({ index: last.index, kind: "silent", frame: "close-up", turns: [], seconds: REACTION_SECONDS, prompt: `${PLACE_AGAIN} Close-up of ${tag(them.name)}, taking in what was just said, reacting without a word. Nobody speaks.` });
        secs.push(REACTION_SECONDS);
      }
    }
    leanShots.forEach((s, k) => { const was = k ? leanShots[k - 1].index : s.index; if (keys[s.index] !== keys[was]) { s.newPlace = placeSaid(wheres[s.index]); s.newPlaceKey = keys[s.index]; } });
    const seconds = secs.reduce((a, b) => a + b, 0);
    const light = lightOf.get(d.placeKey);
    return { ...(wholeInOne && drafts.length === 1 ? { whole: true } : {}), placeKey: d.placeKey, where: d.where, scene: d.scene, part: d.part, shots: leanShots, seconds, elements, voiced, multiPrompt: leanShots.map((s) => ({ prompt: s.prompt, duration: s.seconds })), ...(light ? { light } : {}) };
  }), o.people));
}

/* ---- the request ------------------------------------------------------------------------------------------------------- */

export type LeanAspect = "9:16" | "16:9" | "1:1" | "4:3" | "3:4";
/** The frame closest to a still's own width and height (Kling 4's own choices); `fallback` when it cannot be measured. */
export function aspectOfSize(w: number, h: number, fallback: LeanAspect = "9:16"): LeanAspect {
  if (!(w > 0 && h > 0)) return fallback;
  const r = w / h;
  const all: Array<[LeanAspect, number]> = [["9:16", 9 / 16], ["3:4", 3 / 4], ["1:1", 1], ["4:3", 4 / 3], ["16:9", 16 / 9]];
  return all.reduce((best, x) => (Math.abs(Math.log(x[1] / r)) < Math.abs(Math.log(best[1] / r)) ? x : best))[0];
}

/** THE PLACE IS A REFERENCE, NOT THE FIRST FRAME (2026-12-06). "Fluent Under Pressure" opened on a drawn place picture whose
 *  woman was NOT MEI — and Kling 4 holds a first frame as the truth, so MEI was a stranger for the whole scene, whatever her
 *  element said. Now the place picture goes in as `image_urls` (@Image1): Kling takes the room, its furniture and light from
 *  it, and every face from the elements. Only a part that CARRIES ON a scene (continuedFrom) starts on a frame — the last
 *  frame of the part before, which Kling itself made with the elements' faces. Said once, in the first shot of every call. */
// (…and NOT "its people are only the elements": told so, Kling had nobody to give the client's hand to but MEI — OMAR shook
//  her hand in the handshake meant for the client; the review of "Found In Translation Chaos". Every later shot of a call is
//  anchored too — PLACE_AGAIN — so the room holds from cut to cut.)
export const PLACE_REF = "Set in the place shown in @Image1.";
export const PLACE_AGAIN = "In @Image1.";

export type LeanElementFiles = { frontalImage: string; referenceImages: string[] };
/** A TAKE LOCKS ITS VOICES ONLY WHEN EVERYONE WHO SPEAKS IN IT HAS ONE (12-19 — "Top Floor, Late": Daniel, a maker's own
 *  avatar with no Kling voice, said "Where'd she go? Shit." in a woman's voice in the take where MEI's voice was locked; the
 *  first "Dryer Nine" did the same to his line). With one voice locked and one not, Kling may read both people with the one
 *  it has; with none locked it voices each from their own picture. LEAN_VOICES_ALL=off: each locks its own, as before. */
export function voicesLocked(call: Pick<LeanCall, "elements" | "voiced">, voiceFor?: (id: string) => string, env: Env = process.env): boolean {
  if (env.LEAN_VOICES_ALL === "off") return true;
  const speakers = call.elements.filter((p) => call.voiced.includes(p.name));
  return speakers.every((p) => !!String(voiceFor?.(p.id) || ""));
}
/** THE BODY OF ONE CALL, as fal's kling/v4/reference-to-video takes it: the shots (multi_prompt), their total length, the
 *  place picture as the first frame, the stock actors as elements — each one's Kling voice bound when it has one, at most
 *  three — 1080p, the frame. */
export function leanRequestBody(call: LeanCall, o: { /** (Wan) the film's recurring things */ things?: ReadonlyArray<{ name: string; image: string }>; /** (Wan) a stock actor's own short voice sample, a link */ sampleFor?: (id: string) => string; /** the place's picture — @Image1 (PLACE_REF) */ placeImage: string; /** the first frame: only a part that carries on a scene (its previous part's last frame); "" none */ startImage?: string; filesFor: (id: string) => LeanElementFiles; voiceFor?: (id: string) => string; aspect: LeanAspect; engine?: LeanEngine; /** send the call as ONE prompt in Kling's own structure (guidePrompt) */ guide?: boolean; genre?: string | null }): Record<string, unknown> {
  const engine = o.engine || LEAN_ENGINES.kling4;
  if (engine.family === "seedance") return seedanceRequestBody(call, { ...o, engine });
  if (engine.family === "wan") return wanRequestBody(call, { ...o, engine });
  let voices = 0;
  const locked = voicesLocked(call, o.voiceFor);
  const elements = call.elements.map((p) => {
    const f = o.filesFor(p.id);
    // (Flash takes no voices: never sent one)
    const v = engine.voices && locked && call.voiced.includes(p.name) && voices < VOICES_MAX_K4 ? String(o.voiceFor?.(p.id) || "") : "";
    if (v) voices++;
    return { frontal_image_url: f.frontalImage, reference_image_urls: f.referenceImages.filter(Boolean).slice(0, 3), ...(v ? { voice_id: v } : {}) };
  });
  return {
    ...(engine.multiPrompt && o.guide
      ? { prompt: guidePrompt(call, o.genre) }
      : engine.multiPrompt
        ? { multi_prompt: call.multiPrompt.map((s) => ({ prompt: s.prompt, duration: s.duration })) }
        : { prompt: flashPrompt(call) }),
    duration: call.story ? filmSeconds(call) : call.seconds,
    image_urls: [o.placeImage, ...(call.boards || []).map((b) => b.image)].slice(0, 6),
    ...(o.startImage ? { start_image_url: o.startImage } : {}),
    ...(elements.length ? { elements } : {}),
    resolution: engine.resolution,
    aspect_ratio: o.aspect,
  };
}
/** THE CALL A CALL CARRIES ON FROM (2026-12-06 — the owner: "i seen a bad transition in there"). A scene longer than one
 *  call is split into parts (leanCalls), and every call used to start on the place's FIRST picture — so part 2 of "Fluent
 *  Till Monday" opened on OMAR alone with his note and MEI back at her desk, then morphed in half a second into the two of
 *  them whispering together, where part 1 had left them. A part after the first starts on the LAST FRAME of the part before
 *  it (lean-scenes.server.ts). The index of that part, or -1: the first part of a scene, or a call in a place of its own. */
export function continuedFrom(calls: ReadonlyArray<Pick<LeanCall, "scene" | "part">>, i: number): number {
  const c = calls[i];
  if (!c || !(c.part > 0)) return -1;
  return calls.findIndex((d) => d.scene === c.scene && d.part === c.part - 1);
}

/* KLING'S OWN PROMPT STRUCTURE (2026-12-09 — research for the owner's "accuracy… perfect quality"). Kling's 4.0 user guide
 * (kling.ai/quickstart/kling-4-model-user-guide) writes a reference-to-video prompt as: ASSET ROLES ("without stated roles the
 * model will infer their intended use, making the results less predictable") → overall settings → TIMED EVENTS ("0–3 s: …")
 * → audio, with "no subtitles, no background music" the only exclusions it calls necessary. fal caps each multi_prompt SHOT
 * at 512 characters (KlingV4Shot.prompt maxLength 512 — fal's openapi), so the roles, the head count, the outfits and the
 * realism words never all fit; the call's single `prompt` has no such cap. LEAN_PROMPT picks how a call is sent:
 *   "shots" — multi_prompt, shot by shot (as before)
 *   "guide" — (unset) one prompt in Kling's structure. Only operators' films are lean today (ACTED_LEAN), so that is the A/B. */
export type LeanPromptMode = "shots" | "guide";
export const leanPromptMode = (env: Record<string, string | undefined> = process.env): LeanPromptMode =>
  String(env.LEAN_PROMPT ?? "").trim().toLowerCase() === "shots" ? "shots" : "guide";
/** The call in Kling's own structure: roles, cast count, look, timed shots, audio. */
/** THE TIME OF DAY, said to the place's picture — only when its own words do not already say it. */
export const timeSentence = (where: string, light?: "night" | "day" | ""): string =>
  !light || lightIn(where) ? "" : light === "night"
    ? "It is night: any window or glass door shows only the dark outside, a streetlight at most, and the place's own lights are on."
    : /\b(?:windows?|glass|skylights?|storefront)\b/i.test(where) ? "It is daytime: daylight outside the windows." : "It is daytime.";
/** A TAKE THAT IS SENT NOBODY NEVER CUTS (12-19, "Spin Cycle Visitor"): the dryer door's close-up — sent no one, rightly — ran
 *  4 s, and Kling filled it with a cut to the whole laundromat: empty, the two who were folding at the table gone. A one-shot
 *  take with nobody in it stays on its thing; a creature's own one-shot take never cuts away. LEAN_ONE_SHOT=off: as before. */
/** A TAKE THAT IS LOUD BY ITS OWN WORDS — an explosion, gunfire, thunder that booms, a door slammed — is never also told "No booms":
 *  the take would argue with itself (the review of 12-19). */
export const loudIn = (call: Pick<LeanCall, "shots">): boolean =>
  /\b(?:explo\w*|blasts?|blasting|blasted|guns?|gunshots?|gunfire|shoots|shooting|fires (?:at|his|her|their|a|the|twice|again)|firing|thunder\w*|booms?|booming|boomed|bangs?|banging|banged|slams?|slamming|slammed|crash(?:es|ing|ed)?|smash(?:es|ing|ed)?|shatter\w*)\b/i.test(call.shots.map((x) => String(x.plain ?? x.prompt ?? "")).join(" "));
export function oneShotLine(call: Pick<LeanCall, "elements" | "shots" | "atWindow">): string {
  if (process.env.LEAN_ONE_SHOT === "off" || call.shots.length !== 1) return "";
  if (!call.elements.length) return "One continuous shot, no cuts: the camera stays on it and never shows the rest of the room.";
  // (the creature outside: ONLY when the take really starts on the at-window picture — the run sets atWindow; a take whose picture
  //  could not be drawn, or that carries another frame, is told only "no cuts": the review, 12-19)
  if (call.atWindow) return "One continuous shot, no cuts: the camera stays at the window, looking out through the glass.";
  if (call.elements.every((p) => p.creature)) return "One continuous shot, no cuts.";
  return "";
}
/** THE CREATURE SEEN OUTSIDE, THROUGH GLASS (12-19, "Spin Cycle Visitor": told "through the front glass… stands alone on the empty
 *  sidewalk outside", Kling stood THE KEEPER inside the laundromat, in front of the window — the idea's "outside, then gone, then
 *  inside" was lost). Such a take starts on the room's own picture with the creature drawn beyond its glass (lean-scenes.server.ts):
 *  a take whose every element is a creature and whose first shot puts it outside, seen through a window or glass — never a face
 *  in a dryer's round window, never "the hallway outside the bedroom door". LEAN_OUTSIDE_FRAME=off: filmed as written, as before. */
/** Is the take's place OUTDOORS (its own label ends in a yard, a street, a lot…)? Then a creature "outside the window" is out there
 *  with the camera, never seen through glass from inside (the review of 12-19: a front-yard wide was drawn from inside a house).
 *  The label's LAST word decides: "Backyard shed" is a shed. */
export function outdoorPlace(where: string): boolean {
  const label = String(where || "").split(":")[0].replace(/\s+(?:at|by|in|on|during)\s+.*$/i, "").trim();
  return /(?:^|\s)(?:yard|backyard|street|sidewalk|lawn|porch|lot|garden|road|highway|field|woods|forest|park|beach|alley|alleyway|driveway|cemetery|graveyard|rooftop|campsite|lake|river|bridge|dock|pier|playground|trail|desert|farm|cornfield|orchard|clearing|forecourt|outside|outdoors|exterior)$/i.test(label);
}
/** Did the writer frame the shot THROUGH the glass (a POV, "through the front window", "close on the glass")? Then the creature
 *  outside is drawn from AT the window; a writer's wide of the room keeps the room's own camera (the review of 12-19). */
export const throughGlass = (words: string): boolean => /(?:\bPOV\b|\bthrough the (?:[a-z-]+\s+){0,2}(?:window|windowpane|glass|windshield|pane)\b|\b(?:close|tight) on the (?:[a-z-]+\s+){0,2}(?:window|windowpane|glass)\b)/i.test(String(words || ""));
/** THE ROOM SAID EMPTY (12-19, "Dryer Nine"): do the shot's own words say the PLACE itself is empty — "Wide on the whole
 *  empty laundromat", "the kitchen is empty", "nobody inside" — never an empty sidewalk, street or lot outside it? Only then is
 *  the creature outside seen from the room's own camera: that picture is the room with nobody in it. */
export function roomSaidEmpty(words: string, placeName = ""): boolean {
  const w = oneLine(words).replace(/["“”][^"“”]*["“”]/g, " ");
  const own = String(placeName || "").toLowerCase().split(/[^a-z]+/).filter((x) => x.length >= 3).pop() || "";
  const nouns = ["room", "place", "house", "home", "store", "shop", "building", "interior", ...(own ? [own] : [])].join("|");
  return new RegExp(`\\bempty\\s+(?:[a-z-]+\\s+)?(?:${nouns})\\b`, "i").test(w)
    || new RegExp(`\\b(?:${nouns})\\s+(?:is|stands|sits|lies)\\s+(?:completely\\s+|totally\\s+|still\\s+)?empty\\b`, "i").test(w)
    || /\b(?:nobody|no one|no-one)\s+(?:is\s+)?(?:inside|in here|in the room)\b/i.test(w);
}
export function outsideSightOf(call: Pick<LeanCall, "elements" | "shots"> & { where?: string }): { thing: LeanPerson; words: string } | null {
  if (process.env.LEAN_OUTSIDE_FRAME === "off" || !call.elements.length || !call.elements.every((p) => p.creature)) return null;
  const sh = call.shots[0];
  if (!sh || sh.sight) return null;
  // (…never when the place itself is outdoors: no window to see it through from inside)
  if (call.where && outdoorPlace(call.where)) return null;
  const words = oneLine(sh.plain !== undefined ? sh.plain : sh.prompt);
  if (!/\b(?:windows?|windowpane|glass|windshield)\b/i.test(words)) return null;
  // (…never when the writer put the CAMERA outside — "Wide from the street:", "Exterior:", "Wide, outside on the porch:" — and never
  //  glass that is no window to the outdoors: a dryer's, an oven's, a car's, a shower's, a tank's — the review of 12-19)
  const label = /^([^:]{0,80}):/.exec(words)?.[1] || "";
  if (/\b(?:from (?:the )?(?:street|sidewalk|road|porch|yard|lawn|driveway|parking lot|outside)|exterior|ext\.|outside on the|outside the (?:house|building|store|shop|diner|window|glass|door))\b|\boutside,/i.test(label)) return null;
  if (/\b(?:dryer|washer|washing machine|oven|microwave|freezer|fridge|refrigerator|shower|car|truck|van|bus|elevator|aquarium|fish tank|tank|cabinet|display case|drum)(?:['’]s)?\s+(?:door\s+)?(?:window|glass|windshield|pane)\b|\b(?:window|glass|windshield|pane) of the (?:[a-z-]+\s+){0,2}(?:dryer|washer|oven|microwave|freezer|fridge|shower|car|truck|van|bus|elevator|aquarium|tank|cabinet)\b|\binside the (?:[a-z-]+\s+){0,2}(?:drum|dryer|washer|oven|car|truck|van|tank|freezer|fridge)\b/i.test(words)) return null;
  // (…read in the CREATURE'S OWN clause and the one after it: "Wide from inside, through the front glass: @Element1 stands on the
  //  empty sidewalk" is outside; "@Element1 stands between the dryers; behind it, through the window, the street outside is
  //  empty" is not — the review of 12-19)
  const tags = [...call.elements.map((_, i) => `@Element${i + 1}`), ...call.elements.map((p) => nameToken(p.name)).filter(Boolean)];
  const clauses = words.split(/[.;:!?—]|,(?=\s)/).map((x) => x.trim()).filter(Boolean);
  const at = clauses.findIndex((x) => tags.some((t) => new RegExp(`(?<![\\p{L}\\p{N}_])${escapeRe(t)}(?![\\p{L}\\p{N}_])`, "iu").test(x)));
  if (at < 0) return null;
  const own = clauses[at];
  // (…never a creature its own clause puts INSIDE: inside, between the machines, by or against the window, its back to the glass)
  if (/\b(?:inside|indoors|in here|in the room|between the|by the (?:[a-z-]+\s+){0,2}(?:window|windowpane|glass)|against the (?:[a-z-]+\s+){0,2}(?:window|windowpane|glass)|(?:its|his|her|their) back (?:to|against) the)\b/i.test(own)) return null;
  // (…nor in a room of the building — "stands in the corridor outside" — nor a reflection, nor its back to the glass in the clause
  //  after: the review of 12-19)
  if (/\bin the (?:[a-z-]+\s+){0,2}(?:corridor|hallway|hall|room|kitchen|bathroom|basement|attic|closet|garage|cellar|stairwell|lobby|office|bedroom|aisle)\b/i.test(own)) return null;
  if (/\b(?:reflect\w*|mirrors?|rear-view|behind the camera|(?:its|his|her|their) back (?:to|against) the)\b/i.test(`${own}, ${clauses[at + 1] || ""}`)) return null;
  // (…as writers word it: "on the EMPTY sidewalk", "staring in", "on the far side of the window" — "Open Door Hours" said none of
  //  the first rule's words. A glass DOOR or partition is not a window to the outside: a bathroom, a shower, an office.)
  const near = `${own}, ${clauses[at + 1] || ""}`;
  const out = /\b(?:outside|out on the|on the (?:far|other) side of the (?:[a-z-]+\s+){0,2}(?:window|windowpane)|beyond the (?:[a-z-]+\s+){0,2}(?:window|windowpane)|(?:staring|peering|looking) in(?=\s*(?:[,.;!?]|at\b|through\b|$))|on the (?:[a-z-]+\s+){0,2}(?:sidewalk|street|lawn|porch|road|driveway|yard|pavement|parking lot|curb|kerb)|across the (?:[a-z-]+\s+){0,2}(?:street|road|lot|yard|parking lot)|in the (?:[a-z-]+\s+){0,2}(?:yard|street|driveway|parking lot|rain|snow))\b/i.test(near);
  return out ? { thing: call.elements[0], words } : null;
}
/** THE SAME THING LOOKS THE SAME (2026-12-20 — the Room Nine rerun: "Close on the bathroom door" at 6–9 s was an olive door
 *  with a round knob, and "Close on the bathroom door" at 12–17 s of the same take a white one with a lever). A close on a thing
 *  an earlier shot of the take already showed up close says so, with that shot's seconds, right after its first sentence.
 *  Only "Close on the <thing>" (never a person's hand or face: their element keeps them). LEAN_SAME_THING=off: as before. */
export function closeThingOf(text: string): string {
  const m = /\bclose(?:-up| up)?\s+(?:shot\s+)?on\s+(the\s+[a-z][a-z' -]*?)(?=\s+(?:in|on|at|by|beside|near|behind|under|over|of|with|as|that|which|where|while|and)\b|\s*[.,;:!?\u2014\u2013]|$)/i.exec(String(text || ""));
  return m ? m[1].toLowerCase().replace(/\s+/g, " ").trim() : "";
}
export function sameThingNotes(texts: ReadonlyArray<string>, spans: ReadonlyArray<readonly [number, number]>, env: Env = process.env): string[] {
  if (env.LEAN_SAME_THING === "off") return texts.slice();
  const seen = new Map<string, number>();
  return texts.map((t, i) => {
    const thing = closeThingOf(t);
    if (!thing) return t;
    const j = seen.get(thing);
    if (j === undefined) { seen.set(thing, i); return t; }
    if (/\bthe same\b/i.test(t) || !spans[j]) return t;
    const note = `It is the same ${thing.replace(/^the /, "")} as at ${spans[j][0]}\u2013${spans[j][1]} s, and looks exactly the same.`;
    const m = /[.!?](?=\s|$)/.exec(t);
    return m ? `${t.slice(0, m.index + 1)} ${note}${t.slice(m.index + 1)}` : `${t.replace(/\s+$/, "")}. ${note}`;
  });
}
/** A CLOSE ON PART OF THE ROOM IS THE ROOM'S OWN (2026-12-20 — the review of the Room Nine rerun: take 3 opened close on the
 *  chain, and the front door, cream-painted with a silver lever in the board, came out honey-oak wood). The first close shot in
 *  a take that shows a door, window, wall, lamp or mirror of the room is told, after its first sentence, that it looks exactly as
 *  it does in @Image1 — the room's picture. A later close on the same thing has sameThingNotes. LEAN_ROOM_THING=off: as before. */
const ROOM_THING = /\bthe ((?:(?:front|back|side|bathroom|closet|bedroom|kitchen|cellar|basement|hall|hallway|motel|hotel|apartment|thin|far|wooden|metal)\s+)?(?:door|window|wall|lamp|mirror|curtains?|headboard|wardrobe|cupboard|stairs|staircase))\b/i;
export function roomThingNotes(texts: ReadonlyArray<string>, env: Env = process.env): string[] {
  if (env.LEAN_ROOM_THING === "off") return texts.slice();
  const seen = new Set<string>();
  return texts.map((t) => {
    // (what the shot is OF: its first sentence — "Close on her face. She listens toward the wall." is a face, not the wall)
    const e1 = /[.!?](?=\s|$)/.exec(String(t || ""));
    const head = e1 ? String(t).slice(0, e1.index + 1) : String(t || "");
    const m = ROOM_THING.exec(head);
    // (a close on someone's face is of the face — the wall they turn toward is not what the camera is close on)
    // (…or a shot that OPENS or SHUTS it, whatever its framing — Chain Still On, 12-20: the front door was cream in both chain
    //  closes, and its leaf came out maroon as Daniel flung it open. Said again even when a close in the take already said it.)
    const moved = !!m && /^(?:door|window|curtains?|wardrobe|cupboard)$/.test((m[1].toLowerCase().trim().split(/\s+/).pop() || "")) && /\b(?:opens?|opened|opening|flings?|flung|swings?|swung|shuts?|slams?|slammed|closes|closed|closing|close (?:the|it|its|her|his)|yanks? open|pulls? open|pushes open|bursts? open|creaks? open)\b/i.test(head);
    if (!m || !(closeFraming(t) || moved) || /@Image1|\bthe same\b/i.test(t) || /^\s*close(?:-up| up)?(?: shot)? on \S+?(?:'s|\u2019s) (?:face|eyes|mouth)\b/i.test(head)) return t;
    const thing = m[1].toLowerCase().replace(/\s+/g, " ").replace(/^(?:thin|far|wooden|metal) /, "");
    // (a bare "the door" after "the front door" in the same take is that door)
    const noun = thing.split(" ").pop() || thing;
    if (!moved && (seen.has(thing) || (thing === noun && [...seen].some((x) => x.endsWith(` ${noun}`) || x === noun)))) return t;
    seen.add(thing);
    const note = `The ${thing} looks exactly as it does in @Image1.`;
    const e = /[.!?](?=\s|$)/.exec(t);
    return e ? `${t.slice(0, e.index + 1)} ${note}${t.slice(e.index + 1)}` : `${t.replace(/\s+$/, "")}. ${note}`;
  });
}
// A FACE CLOSE SAYS WHERE THE EYES GO (Chain Still On, 12-20: "Close on MEI's face as she flinches on the bed, hearing soft wet
//  crying from the closed bathroom door" named no look, and she stared into the lens for two seconds — "Nobody looks at the
//  camera" at the end of the take was not enough). A close on a face that names no look gets one plain line after its first sentence.
export const EYES_OFF_LENS = "looks off to the side, not into the camera.";
export function eyelineNotes(texts: ReadonlyArray<string>, env: Env = process.env): string[] {
  if (env.LEAN_EYELINE === "off") return texts.slice();
  return texts.map((t) => {
    const s = String(t || "");
    const m = /^\s*close(?:-up| up)?(?: shot)? on (@Element\d+)(?:'s|\u2019s) (?:face|eyes)\b/i.exec(s);
    if (!m) return s;
    if (/\b(?:looks?|looking|stares?|staring|glances?|glancing|peers?|peering|watch(?:es|ing)?|gaze|eyes (?:on|fixed|locked|dart|darting|flick|go)|turns?|turning)\b/i.test(s)) return s;
    const note = `${m[1]} ${EYES_OFF_LENS}`;
    const e = /[.!?](?=\s|$)/.exec(s);
    return e ? `${s.slice(0, e.index + 1)} ${note}${s.slice(e.index + 1)}` : `${s.replace(/\s+$/, "")}. ${note}`;
  });
}
/** THE SAME STREET IN EVERY SHOT (the owner, 12-23, on Ali and Sara: "It kept changing entirely"): outdoors "keep the ROOM as in the picture" said
 *  nothing, and every cut made up its own road: a lit street with houses, then dirt, then a black road with no lamps, then a stall. Said for a take of
 *  several shots whose place is outside. LEAN_SAME_STREET=off: as before. */
/** a place's own words, without the name before its colon */
const placeSaid = (where: string): string => oneLine(where).replace(/^[^:]{1,40}:\s*/, "").replace(/[.\s]+$/, "");
export function sameOutside(call: Pick<LeanCall, "where" | "shots">): string {
  if (!isOutside(call.where)) return "";
  if (call.shots.length < 2) return "Keep the place exactly as in the picture.";
  return `It is this ONE place in every shot${call.shots.some((x) => x.newPlace) ? " until a shot says it is somewhere else" : ""}, from every side: the same ground, the same buildings, trees and lamps as in the picture, just as close and just as brightly lit. Behind a face, behind the creature and down the road we still see them.`;
}
const isOutside = (where: string): boolean => {
  const label = oneLine(where).split(/[,:—]/)[0].trim();
  return process.env.LEAN_SAME_STREET !== "off" && (outdoorPlace(where) || outdoorPlace(label) || /\b(?:street|road|lane|alley|bazaar|market|path|highway|park|forest|woods|field|beach|graveyard|cemetery)\b/i.test(label));
};
const ONCE_SAID = /\s*(?:There is only ONE @Element\d+ in the picture\.|@Element\d+ is really there in this place, in its light[^.]*\.)/g;
export function guidePrompt(call: LeanCall, genre?: string | null): string {
  if (call.whole && call.story && process.env.LEAN_WRITER_PROMPT !== "off") {
    const tagged = call.elements.map((p, i) => ({ t: `@Element${i + 1}`, p })).sort((a, b) => b.p.name.length - a.p.name.length);
    let story = call.story;
    for (const { t, p } of tagged) for (const n of [...new Set([p.full, p.name].filter(Boolean) as string[])].sort((a, b) => b.length - a.length)) story = story.split(/("[^"]*")/).map((x, k) => (k % 2 ? x : x.replace(new RegExp(`(?<![\\p{L}@])(?:the\\s+)?${escapeRe(n)}(?![\\p{L}])`, "giu"), t))).join("");
    return [
      call.elements.map((p, i) => `@Element${i + 1} is ${p.full || p.name}${p.creature ? ", a creature" : p.look ? ` (${oneLine(p.look).replace(/[()]/g, "")})` : ""}.`).join(" "),
      `@Image1 is where it starts: ${placeSaid(call.where)}.${(call.boards || []).map((b, i) => ` @Image${i + 2} is how ${b.place.split(",")[0].trim()} looks as they reach it: the same people, never more of them. They get there only as the shots say.`).join("")}`, story,
      "A real, photographed film. Only the lines in quotes are spoken, each by the one named. No music, no text on screen.",
    ].join("\n");
  }
  // THE FIRST SIGHT IS NOT TOLD TO MOVE (12-19 — read off round 41's own request: the take that should show the creature still,
  //  hidden and in shadow also carried "in every shot it moves", "never a shadow", "moves with purpose toward the people" and
  //  JAMAL as a second cast member. The model obeyed the louder half: he walked out under the lamp, six rounds running.)
  const sight = process.env.LEAN_SIGHT_QUIET !== "off" && call.shots.length > 0 && call.shots.every((x) => /Static locked camera, wide, nobody else in the frame/.test(String(x.prompt || "")));
  const roles = call.elements.map((p, i) => sight
    ? (p.creature ? `@Element${i + 1} is ${p.name}, the creature — exactly as in its pictures. In this shot it does NOT move: it stands still, far back, partly hidden, in shadow.` : "")
    : p.creature
    ? `@Element${i + 1} is ${p.name}, the creature — keep its face and body exactly as in its pictures in every shot${p.moves ? `; HOW IT MOVES, in every shot it moves: ${p.moves}` : ""}${process.env.LEAN_CREATURE_LIT === "off" ? "" : "; whenever it is in the picture its FACE is seen — lit by whatever light the scene has, exactly the face in its pictures — never an empty hood, a faceless dark shape or a shadow"}.`
    : `@Element${i + 1} is ${p.name}${p.look ? ` (${oneLine(p.look).replace(/[()]/g, "")})` : ""} — keep the face, hair and outfit exactly the same in every shot.`);
  // (THE CREATURE IS NOT COUNTED AS A PERSON, AND IT ACTS — the owner 12-17: two acted horror films ended on the creature standing
  //  at the back. Whenever it is seen it moves on the people; eyes on them, never the lens; they flee AWAY from it, never through it)
  const tagged = call.elements.map((p, i) => ({ p, t: `@Element${i + 1}` }));
  const humans = tagged.filter((x) => !x.p.creature);
  const things = tagged.filter((x) => x.p.creature);
  const n = sight ? 0 : humans.length;
  const thingWords = things.length ? ` ${things.map((x) => x.t).join(" and ")} is the creature.` : "";
  const full = isCrowded(call.where, call.shots.map((x) => String(x.plain !== undefined ? x.plain : x.prompt || "")).join(" "));
  const others = full ? " Around and behind them the place is full of other people, small, busy with their own business, never in front and never looking at the camera." : " Nobody else is ever seen.";
  const who = !call.elements.length ? (full ? "The place is full of people, none of them close." : "Nobody is in this scene.") : n === 0 ? `No people in this scene.${thingWords}${others}` : `Exactly ${n === 1 ? "one person" : n === 2 ? "two people" : `${n} people`} in this scene: ${humans.map((x) => x.t).join(n === 2 ? " and " : ", ")}.${thingWords}${others}`;
  const acts = things.length && !sight ? `CREATURE: ${things.map((x) => x.t).join(" and ")} is never only standing still — whenever it is seen it moves with purpose toward the people (creeping, lurching, closing the distance), its eyes on them and never on the camera. The people react to it with real fear and flee AWAY from it, never through or past where it stands.` : "";
  const global = leanGlobalLine(genre);
  const strip = (p: string): string => {
    let s = p;
    for (const lead of [`${global} `, `${LEAN_REALISM} `, `${LEAN_REALISM_SHORT} `]) if (s.startsWith(lead)) { s = s.slice(lead.length); break; }
    return s.replace(/^Set in the place shown in @Image1\.\s*/, "");
  };
  let t = 0;
  const shots = call.shots.map((s) => { const a = t; t += s.seconds; return `${a}–${t} s: ${strip(s.prompt)}`; });
  // TALK TO THE VIDEO MODEL LIKE A CHILD (12-19 — the owner, on reading one take's real request: "Looks like we're sending a
  //  bunch of complicated shit… Simple, straight to point"). Who, where, the shots, the sound: one short plain sentence each,
  //  nothing that can argue with the shot. LEAN_PLAIN=off: the long form, as before.
  if (process.env.LEAN_PLAIN !== "off") {
    const label = oneLine(call.where).split(/[,:—]/)[0].trim();
    const later = call.shots.find((x) => x.newPlace && isCrowded(x.newPlace, "")), crowdLater = later && !isCrowded(call.where, "") ? later.newPlace!.split(/[,:—]/)[0].trim() : "";
    // (SAID ONCE, NOT IN EVERY SHOT — 12-23, the owner: "its likely just us doing too much": one take of many shots carried the same three notes nine times)
    const saidOnce = process.env.LEAN_SAID_ONCE !== "off" && call.shots.length >= 4;
    const plainRoles = call.elements.map((p, i) => sight && !p.creature ? "" : p.creature
      ? `@Element${i + 1} is ${p.full || p.name}, a creature.${sight ? " It stands still, far back, half hidden, in shadow, at its full height." : p.moves && process.env.LEAN_CREATURE_WORDS === "on" ? ` How it moves: ${oneLine(p.moves).split(";")[0].trim().slice(0, 160)}.` : ""}`
      : `@Element${i + 1} is ${p.full || p.name}${p.look ? ` (${oneLine(p.look).replace(/[()]/g, "")})` : ""}.`).filter(Boolean);
    return [
      `WHO: ${plainRoles.join(" ") || "Nobody."} ${crowdLater ? `Nobody else is seen, until ${crowdLater}: there the place is full of other people, small, busy with their own business.` : full ? others.trim() : "Nobody else is seen."}`,
      `WHERE: @Image1 is ${sameOutside(call) ? placeSaid(call.where) : label}${call.light && !lightIn(label) ? (call.light === "night" ? (sameOutside(call) && /\bnight\b/i.test(call.where) ? "" : " at night") : " by day") : ""}. ${sameOutside(call) || "Keep the room exactly as in the picture."}${process.env.LEAN_BEYOND !== "off" && beyondRoom(call.where) ? ` Beyond it: ${beyondRoom(call.where)}.` : ""}`,
      // (the engine's own "comes toward the people… back away" is gone with the whole shot sent: what the creature and the people
      //  do is what the writer wrote for each shot. LEAN_THING_ACTS=on: the line, as before.)
      ...(things.length && !sight && (!call.shots.some((x) => x.plain !== undefined) || process.env.LEAN_THING_ACTS === "on") ? [`${things.map((x) => x.t).join(" and ")} comes toward the people. The people are afraid and back away from it.`] : []),
      `SHOTS:`,
      ...(() => { let at = 0; const spans = call.shots.map((x) => { const a = at; at += x.seconds; return [a, at] as const; }); const texts = sideNotes(call, sameThingNotes(eyelineNotes(roomThingNotes(creepIn(call, call.shots.map((x) => (x.plain !== undefined ? x.plain : strip(x.prompt)))))), spans)); return texts.map((t0, k) => { const t = saidOnce ? t0.replace(ONCE_SAID, "") : t0; return `${spans[k][0]}–${spans[k][1]} s: ${call.shots[k].newPlace ? `NOW SOMEWHERE ELSE, until the end or the next change: ${call.shots[k].newPlace}. ` : ""}${t}`; }); })(),
      ...(saidOnce && things.length && call.shots.some((x) => /is really there in this place, in its light/.test(String(x.plain || x.prompt || ""))) ? [`There is only one ${things.map((x) => x.t).join(" and one ")}. It is always really in the place the shot is in, never in front of a plain studio wall like in its photos.`] : []),
      // (who joined the take because the frame it starts on shows them — the run's "staying": they stay where they stand)
      ...(call.staying?.length && process.env.LEAN_CARRY_STAYING !== "off" ? (() => {
        const tags = call.elements.map((p, i) => ({ p, t: `@Element${i + 1}` })).filter((x) => call.staying!.includes(x.p.name));
        const one = tags.length === 1;
        // (a creature kept from the frame before is there only until a shot of this take says it is gone — "Where'd she go?")
        const goes = process.env.LEAN_STAYING_GONE !== "off" && tags.every((x) => x.p.creature) && call.shots.slice(1).some((x) => /\b(?:empty|gone|vanish\w*|disappear\w*)\b|where['’]?d (?:she|he|it|they) go\b/i.test(String(x.plain !== undefined ? x.plain : x.prompt || "")));
        // (THEY TURN TO FACE IT — 12-19 "Keys on Concrete": the take began on them facing the camera, the creature kept far behind
        //  them, and they stared, froze and backed away from nothing. LEAN_FACE_IT=off: as before.)
        const facing = process.env.LEAN_FACE_IT !== "off" && tags.every((x) => x.p.creature) && call.shots.some((x) => /\b(?:stares?|staring|fac(?:e|es|ing)|looks? (?:at|toward|towards|over)|watch(?:es|ing)?|frozen|freez(?:e|es)|backs? (?:up|away)|screams?)\b/i.test(String(x.plain !== undefined ? x.plain : x.prompt || "")));
        // (A CREATURE KEEPS ITS SPOT IN THE ROOM — 12-20, "The one Mary was a cardboard cutout": "exactly where the first picture
        //  shows it" pinned her to the picture, so a re-framed shot set her flat beside them. People keep the picture's places.)
        const roomSpot = process.env.LEAN_THING_ROOM_SPOT !== "off" && tags.every((x) => x.p.creature);
        const spot = roomSpot ? "in the same spot in the room as in the first picture" : `exactly where the first picture shows ${one && tags[0].p.creature ? "it" : "them"}`;
        const solid = roomSpot ? ` ${one ? "It is" : "They are"} solid and real, lit by the room's own light.` : "";
        return tags.length ? [`${tags.map((x) => x.t).join(" and ")} ${one ? "is" : "are"} still there, ${spot}${goes ? ", until the shot where it is gone" : ""}.${solid}${facing ? ` Whoever stares at ${one ? "it" : "them"}, freezes or backs away turns to face ${one ? "it" : "them"} where ${one ? "it stands" : "they stand"}.` : ""}`] : [];
      })() : []),
      ...(oneShotLine(call) ? [oneShotLine(call)] : []),
      // (…and no trailer BOOM: the dryer door that "slowly swings open by itself and stops" landed with a deep impact and a long
      //  rumble, the loudest sound in "Spin Cycle Visitor". LEAN_NO_STINGER=off: as before.)
      // (A SCARED FACE SHOWS FEAR — 12-20, Room Nine: MEI's scream at the bride read as a giggle, eyes squeezed into crescents behind
      //  her hand, and her "That's... good, right?" ended in a broad grin: our actors' photos smile, and Kling drifts back to them.
      //  Horror only. LEAN_FEAR_FACE=off: as before.)
      // (EYES NEVER GLOW — 12-20, "Curtain Pulled Shut": Grey's clouded milky eyes came out glowing white, the AI-monster look the
      //  owner rules out — "a PERSON WHO IS WRONG, never AI-looking monsters". Horror takes with a creature in them. LEAN_NO_GLOW=off.)
      `Photorealistic, like real phone or film footage. Nobody looks at the camera.${String(genre || "") === "horror" && process.env.LEAN_FEAR_FACE !== "off" ? " When someone is scared, their face shows fear: eyes wide, brows up, never a smile or a laugh." : ""}${String(genre || "") === "horror" && process.env.LEAN_NO_GLOW !== "off" && call.elements.some((p) => p.creature) ? " Eyes never glow." : ""} Only the quoted lines are spoken.${process.env.LEAN_NO_STINGER === "off" || loudIn(call) ? "" : " No booms or stingers."} No music. No text on screen.`,
    ].join("\n");
  }
  return [
    `ASSETS: ${roles.filter(Boolean).join(" ")} @Image1 is the place: ${oneLine(call.where)}.`,
    `CAST: ${who}`,
    ...(acts ? [acts] : []),
    `LOOK: ${global} Real skin with natural texture and pores; anything held is real, sharp and in focus.`,
    `SHOTS (each line starts the moment its shot begins; one speaker at a time):`,
    ...shots,
    `AUDIO: only the quoted lines are spoken, in English; the natural room sound of the place under them. No subtitles, no background music.`,
  ].join("\n");
}

/** Kling 4 Flash's one prompt: the call's shots in order, each as Kling's guide writes a shot — "Shot 1 (3s): …". */
export const flashPrompt = (call: LeanCall): string => call.shots.map((s, k) => `Shot ${k + 1} (${s.seconds}s): ${s.prompt}`).join("\n");

/** What the calls cost at fal's 1080p price. */
export const leanSeconds = (calls: ReadonlyArray<LeanCall>): number => calls.reduce((n, c) => n + c.seconds, 0);

/** WHAT A WRITTEN LEAN SCRIPT RUNS, in seconds — for the PRICE (film-length.ts → filmQuote's runSeconds): each shot as the
 *  engine times it (leanCalls: its line and a breath, a wordless shot its own seconds, a react shot capped), stretched
 *  toward the length asked as the engine stretches it (stretchToLength), and the silent reaction close-up the engine adds
 *  after a film's last spoken line (not in horror). Needs no cast: only the script's words. */
export function leanRunSeconds(scenes: ReadonlyArray<{ caption?: string | null; beat?: string | null; secs?: unknown }>, targetSeconds?: number, genre?: string, /** the switches — the page passes the server's own (priceEnvOf): a browser has none */ env: Env = procEnv()): number {
  if (!scenes.length) return 0;
  const shots = stretchToLength(
    scenes.map((s) => scriptShotSeconds(s, env)),
    scenes.map((s) => (s?.beat === "insert" && !scriptTurns(s, env).length) || s?.beat === "react"),
    targetSeconds,
    wholeShots(env),
  );
  const last = scenes[scenes.length - 1];
  const endsSpoken = scriptTurns(last, env).length > 0;
  return shots.reduce((a, b) => a + b, 0) + (endsSpoken && lastReactionOn(genre, env) ? REACTION_SECONDS : 0);
}
export const leanCost = (calls: ReadonlyArray<LeanCall>, perSecond = LEAN_PER_SECOND): number => Math.round(leanSeconds(calls) * perSecond * 100) / 100;

/** BACK IN A ROOM, WHERE IT WAS LEFT (2026-12-17 — the owner: "If the writer does cut back and forth from different rooms maybe
 *  grab the last frame from the room as the new starting point after the cut"). A call that opens a scene in a place an EARLIER
 *  scene was set in starts on the last frame filmed there: the same room, the same light, people where they were. The index of
 *  that earlier call, or -1. LEAN_RETURN_FRAME=off: -1. */
// (…unless time has passed — the owner: "Unless it was days apart within the logic of the video it wouldn't make sense": a scene
//  whose words say the next morning, hours later, that night, days later starts from the room's own picture, as before)
const TIME_PASSED = /\b(?:next (?:morning|day|night|evening|week)|the following (?:morning|day|night)|(?:hours?|days?|weeks?|months?|years?) later|later that (?:night|day|evening)|that (?:night|evening|morning)|the morning after|at dawn|by morning|by nightfall|weeks pass|days pass)\b/i;
export function returnedFrom(calls: ReadonlyArray<Pick<LeanCall, "scene" | "part" | "placeKey"> & { shots?: ReadonlyArray<{ prompt?: string }> }>, i: number, env: Record<string, string | undefined> = process.env): number {
  const c = calls[i];
  if (!c || c.part > 0 || env.LEAN_RETURN_FRAME === "off") return -1;
  if ((c.shots || []).some((sh) => TIME_PASSED.test(String(sh.prompt || "")))) return -1;
  for (let k = i - 1; k >= 0; k--) if (calls[k].placeKey === c.placeKey && calls[k].scene !== c.scene) return k;
  return -1;
}

/** A CLOSE-UP OF A PART ("Close on HANA's hand: it turns the dial") is not a picture of the person — the review, 12-19: the
 *  take after it, "Medium: HANA takes the envelope", began on a hand filling the frame. Such a frame is never carried from, and
 *  nothing is carried into such a shot. */
export const partClose = (words: unknown): boolean => {
  const head = oneLine(words).split(":")[0];
  return /^\s*(?:extreme\s+|tight\s+|big\s+)?(?:close(?:-up|\s+up)?|insert|detail|macro)\b/i.test(head) && /\b(?:hands?|fingers?|fingertips?|fists?|palms?|thumbs?|wrists?|feet|foot|toes?|shoes?|boots?|heels?|knees?|legs?|ankles?|pockets?|sleeves?)\b/i.test(head);
};
/** A LINE CALLED TO SOMEONE NOT SEEN (12-20, "Room Nine, Thin Walls"): "Hey. You okay in there?", knocked on the wall, was
 *  sent as said "to @Element2" — MEI, on the bed behind him. "you … in there", "anyone out there", "who's there",
 *  "anybody home", a line that opens "Hello?" — never "What's in there?", which is asked of the person beside you. */
export const calledUnseen = (line: unknown): boolean => {
  const w = oneLine(line);
  return /\b(?:you|anyone|anybody|someone|somebody)\b[^.?!]{0,20}?\b(?:in|out) there\b/i.test(w)
    || /\bwho(?:'s|’s| is)\s+(?:there|in there|out there)\b/i.test(w)
    || /\b(?:any|some)(?:one|body)\s+(?:home|there)\b/i.test(w)
    || /^\W*hello\W*\?/i.test(w);
};
/** A CLOSE OF A BARE SURFACE (12-20, "Room Nine, Thin Walls"): "Close on the thin wall beside the bed… The lamp light trembles
 *  on the wallpaper" came out as four seconds of yellow blur a viewer could not read. A close of a wall, the wallpaper or the
 *  ceiling, with at most where it is ("beside the bed") — never a close of a thing on it ("the wall where the photo hangs"),
 *  never the floor (a dropped ring, a key, blood lie there), a door, a window or a hand. */
export const bareClose = (words: unknown): boolean => {
  const head = oneLine(words).split(/[.:;]/)[0].trim();
  return /^(?:extreme\s+|tight\s+|big\s+)?(?:close(?:-up|\s+up)?|insert|detail|macro)\s+(?:on|of)\s+(?:the\s+)?(?:[a-z-]+\s+){0,2}(?:walls?|wallpaper|ceiling|plaster)(?:\s+(?:beside|behind|next to|near|above|over|by|between|across from)\s+(?:the|a|an|his|her|their)\s+[a-z-]+(?:\s+[a-z-]+)?)?$/i.test(head);
};
/** …filmed as a medium shot with what stands beside it, so it reads as this room. Anything else: as written. */
export const widenBareClose = (words: string): string => {
  if (!bareClose(words)) return words;
  const wide = words.replace(/^\s*(?:extreme\s+|tight\s+|big\s+)?(?:close(?:-up|\s+up)?|insert|detail|macro)\s+(?:on|of)\s+/i, "Medium shot of ");
  return /^[^.]*\./.test(wide) ? wide.replace(/^([^.]*)\./, "$1, with the furniture beside it in frame.") : `${wide}, with the furniture beside it in frame.`;
};
/** LIGHT ON A WALL IS ITS SOURCE (12-20, "Room Nine, Thin Walls"): "The lamp light trembles on the wallpaper" was painted as a
 *  glowing orange patch on the wall, and the patch stayed on the wall in the next shot with nothing to throw it. Light that moves
 *  on a wall, the ceiling, the floor, a curtain or a door is said as its source — "The lamp flickers." — and, with no source
 *  named, left out. Any other sentence: as written. */
export function lightAsSource(words: string): string {
  const said = sentencesOf(words);
  let changed = false;
  const out = said.map((x) => {
    if (!/\b(?:light|glow|gleam|glare|reflection)\b[^.]{0,40}?\b(?:trembl\w*|flicker\w*|danc\w*|shiver\w*|waver\w*|puls\w*|play\w*|rippl\w*|crawl\w*|shift\w*|sweep\w*|pool\w*|spill\w*|quiver\w*)\b[^.]{0,25}?\b(?:on|across|over|along|up|down)\s+(?:the\s+)?(?:[a-z-]+\s+)?(?:walls?|wallpaper|ceiling|floor|carpet|curtains?|door)\b/i.test(x)) return x;
    changed = true;
    const src = /\b(lamp|candle|bulb|lantern|TV|television|screen|neon sign|streetlight|street lamp|flashlight|torch|fireplace|fire|monitor|phone)\b/i.exec(x)?.[1];
    return src ? `The ${/^tv$/i.test(src) ? "TV" : src.toLowerCase()} flickers.` : "";
  });
  return changed ? out.filter(Boolean).join(" ") : words;
}
/** THE EMPTY ROOM FROM THE BOARD'S PICTURE (12-20, "Room Nine, Thin Walls") — the ask that takes the board's people out of its
 *  picture and keeps everything else, so a take that does not go on from a frame is shown the SAME room the film opened on.
 *  Tried first on a real frame of that film: both draws kept the beds, bedspreads, lamp, curtains and open door exactly. */
export const EMPTY_THE_BOARD = "Keep picture 1 exactly: the same room, the same furniture, beds and bedding, lamps, walls, doors, windows, curtains, light and the same camera position and lens. Remove every person from it, and everything they carry. Nobody is left in the room; where they stood or sat now shows what was behind them. Change nothing else.";
/** THE PLACE IS DARK WHERE THIS SHOT IS — "standing in the dark bathroom doorway", "into total darkness", "the lights are out" —
 *  never a dark coat, dark hair or a black robe. */
export const darkPlaceSaid = (words: unknown): boolean => {
  const w = oneLine(words);
  return /\b(?:in|into|from|out of|through|toward|towards)\s+(?:the\s+)?(?:total\s+|pitch\s+|near\s+|complete\s+)?(?:dark(?:ness)?|black(?:ness)?|shadows?|gloom)\b/i.test(w)
    // (…and A PLACE NAMED BY ITS DARKNESS — 12-20, "Humming at the Door": "Close on the hallway darkness. LULLABY stands just
    //  inside it, head tilted" was told she stood in the room's light, with the room behind her.)
    || /\b(?:room|doorway|hall(?:way)?|corridor|bathroom|basement|stair(?:s|well|way)?|garage|kitchen|bedroom|closet|attic|house|landing|cellar|alley|woods|yard|porch|ward|barn|shed|tunnel)(?:'s)?\s+(?:darkness|blackness|shadows|gloom)\b/i.test(w)
    || /\bon\s+the\s+(?:[a-z-]+\s+)?(?:darkness|blackness)\b/i.test(w)
    || /\bdark\s+(?:room|doorway|door|hall(?:way)?|corridor|bathroom|basement|stairs?|stairwell|corner|end|window|garage|lot|car|kitchen|bedroom|closet|attic|space|interior|house|landing|cellar|street|alley|woods|yard)\b/i.test(w)
    || /\b(?:unlit|pitch[- ]black|(?:lights?|lamps?|bulbs?)\s+(?:are\s+|is\s+|go\s+|goes\s+)?(?:off|out|dead))\b/i.test(w);
};
/** A CLOSE OF ANYTHING — a face, a hand, a thing ("Close on MEI's face", "Extreme close-up of the lock"): a frame that shows
 *  little of the room. (partClose is the narrower close of a hand or a foot.) */
export const closeFraming = (words: unknown): boolean => /^\s*(?:extreme\s+|tight\s+|big\s+)?(?:close(?:-up|\s+up)?|insert|detail|macro)\b/i.test(oneLine(words).split(":")[0]);
/** WHAT A TAKE STARTS ON (12-19, with the whole shot sent). A start frame IS the take's first frame — the model holds it as the
 *  truth. It used to be the last frame of the nearest earlier take in that place, whatever it showed: the take whose first shot
 *  says "the sidewalk is empty, the figure gone" began on the frame with the creature standing there; a take of DANIEL and MEI
 *  began on a close-up of a dryer. Now a frame is carried only when it is a picture of THE SAME PEOPLE this take's first shot
 *  shows — or of some of them, when the rest ARRIVE in that shot. Looked for back through the takes of this place, past the
 *  ones that show nobody; never from an insert, an empty shot or the creature's locked first sight, never into one, and never
 *  when the words say time has passed. No such frame: none is sent, and the take starts from the place's picture and its own
 *  people, as the first take of a place does. The index of the take to carry from, or -1.
 *  LEAN_CARRY_SAME=off (or without whole shots): continuedFrom, else returnedFrom, as before. */
const GONE_SAID = /\b(?:gone|vanish\w*|disappear\w*|(?:has|have|had) left|left the (?:room|house|building|place)|leaves|leaving|walks? (?:out|off|away)|runs? (?:out|off|away)|is no longer|no longer there|nobody (?:is )?there|no one (?:is )?there|empty|alone|by (?:him|her|them)sel(?:f|ves)|on (?:his|her|their) own)\b/i;
/** …and the frame before is not kept from when its own words have someone go: "OMAR walks out the door" is in that shot, not in
 *  its last frame. */
/** (someone GOES somewhere in a shot — "walks to the door", "heads down the stairs": the frame from before it is no longer
 *  where they are — startsOn's look past a shot of only some of the people) */
const MOVES_TO_SAID = /\b(?:walks?|walking|goes|going|heads?|heading|moves?|moving|crosses|crossing|climbs?|climbing|runs?|running|hurries|hurrying|wanders?|wandering|steps?|stepping|creeps?|creeping|sneaks?|sneaking|drives?|driving)\s+(?:to|into|toward|towards|over|across|up|down|out|away|back|through|inside|outside|around|off)\b/i;
const GOES_SAID = /\b(?:walks? (?:out|off|away)|runs? (?:out|off|away)|storms? (?:out|off)|leaves|exits?|vanish\w*|disappear\w*|slips? (?:out|away)|steps? out|backs? out|(?:is|are) gone)\b/i;
/** THE CREATURE THIS TAKE REVEALS IN THE FRAME BEFORE (startsOn's "revealed"): the name of the ONE creature its first shot adds
 *  to the people the frame of take k already shows, when nothing says it walks in — or "". */
// (…never into a close-up of a face — "Close on MEI's face: she freezes", then the creature at the window: a creature drawn into
//  that frame would stand at her cheek; and never a creature OUTSIDE the glass — that take has its own picture: outsideSightOf)
/** HOW BIG THE CREATURE IS, FROM ITS OWN SHEET (12-19 — the owner, of "Dryer Nine": "cinematic genius all the way up until the
 *  last part where the keeper was child sized"). THE KEEPER is "a tall figure", and the drawing that put him into the frame was
 *  asked for "as tall as a person standing there would be" — it made him MEI's height, and the check let it through. The size
 *  a creature is drawn at and checked against, in words about the people beside it. "" — LEAN_CREATURE_HEIGHT=off. */
export function creatureHeight(id: string, env: Env = process.env): string {
  if (env.LEAN_CREATURE_HEIGHT === "off") return "";
  const s = [...STOCK_CHARACTERS, ...PREVIEW_STOCK_CHARACTERS].find((x) => x.id === id) as { desc?: string } | undefined;
  const d = String(s?.desc || "");
  if (/\b(?:eight|seven|nine|ten)[- ](?:foot|feet)\b|\bgiant\b/i.test(d)) return "a giant, far taller than any person — its head high above the tallest of the people";
  if (/\b(?:huge|towering|very tall)\b/i.test(d)) return "far taller than any of the people — its head far above the tallest of them";
  if (/\bas tall as a (?:man|person|grown man)\b|\bthe height of a man\b/i.test(d)) return "as tall as a grown man";
  if (/\btall\b/i.test(d)) return "a full head taller than the tallest of the people";
  return "a grown adult's full size, never child-sized";
}
export function revealOf(calls: ReadonlyArray<Pick<LeanCall, "shots"> & { elements?: ReadonlyArray<LeanPerson>; where?: string }>, i: number, k: number, env: Env = process.env): string {
  const c = calls[i], a = calls[k];
  if (!c || !a || env.LEAN_REVEAL_FRAME === "off") return "";
  const first = c.shots[0], last = a.shots[a.shots.length - 1];
  if (!first?.shows?.length || !last?.shows?.length || first.sight || first.kind === "insert") return "";
  if (/^\s*(?:extreme\s+|tight\s+|big\s+)?close(?:-up|\s+up)?\b/i.test(oneLine(last.plain ?? "").split(":")[0]) || outsideSightOf({ elements: [...(c.elements || [])], shots: c.shots, where: c.where })) return "";
  const had = new Set(last.shows.map((n) => nameToken(n)));
  const want = first.shows.map((n) => nameToken(n));
  if (![...had].every((n) => want.includes(n))) return "";
  const added = first.shows.filter((n) => !had.has(nameToken(n)));
  if (added.length !== 1) return "";
  const thing = (c.elements || []).find((p) => p.creature && nameToken(p.name) === nameToken(added[0]));
  return thing && !arrivalSaid(String(first.plain || "")) ? thing.name : "";
}
/** A CLOSE SHOT OF A THING, NOBODY IN IT (12-19, "Open Door Hours": "Close on one dryer door… It slowly swings open by itself",
 *  told "no cuts… never shows the rest of the room", and Kling cut to a wide of the EMPTY laundromat — DANIEL and MEI gone from
 *  it). Such a take starts on its own close picture, drawn from the room's (lean-scenes.server.ts), and that picture is its
 *  @Image1, so there is no wide to cut to. The take: nobody in any of its shots, and its first shot framed close. */
export const closeOnThing = (call: Pick<LeanCall, "elements" | "shots">): boolean =>
  !call.elements.length && call.shots.length > 0 && call.shots.every((x) => !(x.shows || []).length && !x.sight)
  && /^\s*(?:extreme\s+|tight\s+|big\s+)?(?:close(?:-up|\s+up)?|insert|detail|macro)\b/i.test(oneLine(call.shots[0].plain ?? "").split(":")[0]);
/** A POV SHOT IS WHAT SOMEONE SEES (12-19, "Dryer Nine": "DANIEL's POV: through the front glass window, the sidewalk is empty
 *  and dark. DANIEL's hand drops a towel…") — its frame is the view, never the people standing there, so it is no frame to
 *  carry them on. LEAN_POV_CARRY=off: as before. */
const povShot = (s: { plain?: string; prompt?: string }, env: Env): boolean =>
  env.LEAN_POV_CARRY !== "off" && /^\s*(?:[\p{L}]+(?:\s[\p{L}]+)?['’]s\s+)?POV\b/iu.test(String(s.plain !== undefined ? s.plain : s.prompt || ""));
/** THE PEOPLE WHO ARE THERE STAY THERE (12-19 — "Top Floor, Late" and "Pump Four": the creature's own take was filmed from the
 *  place's empty picture, from the same camera as the people's takes, so DANIEL and MEI vanished at 0:10 and stood there again at
 *  0:12 — the owner: "scene is good but the cast again teleported"; and his way: "used last frame of clip to start next scene and
 *  allow Kling to change the camera angles through the description… That way we know they won't lose position"). A take every
 *  shot of which shows only creatures, in the place where the people were last filmed, starts on the people's own frame there:
 *  the end of the last shot of an earlier take in this place that shows them — never an insert, a close-up or a POV. They join
 *  the take and stay where that frame shows them; the creature comes into it as the shot's words say (a still first sight is
 *  drawn into it — lean-scenes.server.ts). Not when they were filmed anywhere else since, were said to leave, or time passes; never
 *  the creature outside the glass (drawn on the room's own picture, as before). LEAN_KEEP_THERE=off: as before. */
export function peopleThere(
  calls: ReadonlyArray<Pick<LeanCall, "placeKey" | "shots" | "elements"> & { where?: string }>,
  i: number,
  env: Env = process.env,
): { take: number; at: number; last: boolean; names: string[] } | null {
  const c = calls[i];
  if (!c || env.LEAN_KEEP_THERE === "off" || !wholeShots(env) || !c.shots.length || c.shots.some((s) => s.shows === undefined)) return null;
  const things = new Set(calls.flatMap((x) => (x.elements || []).filter((p) => p.creature).map((p) => nameToken(p.name))));
  const isThing = (n: string): boolean => things.has(nameToken(n));
  const people = (s: LeanShot): string[] => (s.shows || []).filter((n) => !isThing(n));
  const words = (s: LeanShot): string => String(s.plain !== undefined ? s.plain : s.prompt || "");
  const closeUp = (s: LeanShot): boolean => /^\s*(?:extreme\s+|tight\s+|big\s+)?close(?:-up|\s+up|\s+on)?\b|^\s*tight on\b/i.test(oneLine(words(s)));
  // (every shot shows the creature alone — or a thing in close-up — and at least one shows it)
  if (!things.size || !c.shots.every((s) => s.kind === "insert" || s.shows!.every(isThing)) || !c.shots.some((s) => s.shows!.some(isThing))) return null;
  if (outsideSightOf(c as Pick<LeanCall, "elements" | "shots"> & { where?: string })) return null;
  if (c.shots.some((s) => TIME_PASSED.test(words(s).replace(/"[^"]*"/g, " ")))) return null;
  for (let k = i - 1; k >= 0; k--) {
    const a = calls[k];
    // (filmed anywhere else since: they are not here)
    if (a.placeKey !== c.placeKey) { if (a.shots.some((s) => people(s).length)) return null; continue; }
    let at = 0, best = -1, bestAt = 0;
    a.shots.forEach((s, j) => {
      at += s.seconds;
      if (s.kind === "insert" || !people(s).length || partClose(s.plain) || closeUp(s) || povShot(s, env)) return;
      best = j; bestAt = at;
    });
    if (best < 0) continue;
    const shot = a.shots[best];
    if (GOES_SAID.test(words(shot).replace(/"[^"]*"/g, " "))) return null;
    return { take: k, at: Math.round(bestAt * 100) / 100, last: best === a.shots.length - 1, names: people(shot) };
  }
  return null;
}
/** (leanCalls' half of peopleThere: who is still there joins the creature's take, tagged after its own, told to stay where the
 *  frame shows them — and the take's words lose "nobody else in the frame" and "alone") */
function keepThere<T extends LeanCall>(calls: T[], people: ReadonlyArray<LeanPerson>, env: Env = process.env): T[] {
  for (let i = 0; i < calls.length; i++) {
    const t = peopleThere(calls, i, env);
    if (!t) continue;
    const c = calls[i];
    const add = t.names.map((n) => people.find((p) => nameToken(p.name) === nameToken(n))).filter((p): p is LeanPerson => !!p && !!p.id && !c.elements.some((e) => nameToken(e.name) === nameToken(p.name)));
    const joined = add.slice(0, Math.max(0, ELEMENTS_MAX_K4 - c.elements.length));
    if (!joined.length) continue;
    c.elements = [...c.elements, ...joined];
    c.there = { ...t, names: joined.map((p) => p.name) };
    c.staying = joined.map((p) => p.name);
    const tidy = (w: string): string => w.replace(/,? nobody else in the frame(?=[:.,])/gi, "").replace(/\s*(?:No people in this (?:shot|scene)|Nobody is in this shot)\./gi, "").replace(/\s+alone\b/gi, "").replace(/\s+([.,:;])/g, "$1");
    for (const s of c.shots) {
      s.shows = [...(s.shows || []), ...c.there.names.filter((n) => !(s.shows || []).includes(n))];
      s.prompt = tidy(s.prompt);
      if (s.plain !== undefined) s.plain = tidy(s.plain);
    }
    c.multiPrompt = c.shots.map((s) => ({ prompt: s.prompt, duration: s.seconds }));
  }
  return calls;
}
/** WHAT OPENED STAYS OPEN (2026-12-20 — the Room Nine rerun: shot 10 swung the bathroom door open and MOURNING MARY stood in
 *  it, and one cut later shot 12, framed like shot 9, showed it shut again with nothing closing it. No shot after the opening
 *  said so, and every take is filmed from its words alone). A wide or medium shot after a shot that opened a door, a window or
 *  a curtain in the same place says it still stands open (place-state.ts → endOf), unless its own words already name it or
 *  it is the shot that changes it. Close shots are left alone. LEAN_STATE_CARRY=off: as before. */
export function stillOpen<T extends LeanCall>(scenes: ReadonlyArray<LeanScriptShot>, calls: T[], env: Env = process.env): T[] {
  if (env.LEAN_STATE_CARRY === "off") return calls;
  const keyAt = (j: number): string => placeKeyOf(scenes[j]?.where);
  // ("It slowly swings open" names its door again first — place-state.ts → namedAgain)
  const named = scenes.map((x) => ({ ...x, visual: namedAgain(x?.visual) }));
  for (const c of calls) {
    let changed = false;
    for (const s of c.shots) {
      const i = s.index;
      const sc = scenes[i];
      // (close by the writer's own words — the whole shot is sent, so its frame is "own"; "inches from the lens" is close too)
      if (!sc || closeFraming(sc.visual) || /\binches from (?:the )?(?:lens|camera)\b|\bfills? the (?:frame|screen)\b|\bclose[- ]?up\b|\bclose on\b/i.test(String(sc.visual || ""))) continue;
      const st = placeStateAt(named, i, (j) => keyAt(j) === keyAt(i));
      if (!st) continue;
      const own = placeChangeIn(named[i].visual, sc.caption, { where: sc.where });
      const words = String(s.plain !== undefined ? s.plain : s.prompt).toLowerCase();
      const lines = st.openings
        .filter((x) => x.now === "open" && !(own && sameOpening(own.what, x.what)))
        .filter((x) => !words.includes(x.what.toLowerCase().replace(/^(?:the|a|an)\s+/, "")))
        .map((x) => x.end);
      if (!lines.length) continue;
      if (s.plain !== undefined) s.plain = oneLine(`${s.plain} ${lines.join(" ")}`);
      else s.prompt = oneLine(`${s.prompt} ${lines.join(" ")}`);
      changed = true;
    }
    if (changed) c.multiPrompt = c.shots.map((x) => ({ prompt: x.prompt, duration: x.seconds }));
  }
  return calls;
}
/** A CLOSE SHOT IS NEVER A STILL PICTURE (2026-12-20 — the review of the Room Nine rerun: the wall, the knuckles and the
 *  bathroom door were three dead-still inserts, about 11 seconds of the first half; the first and last frames of each were the
 *  same). A silent close shot, or a silent shot of nobody, that says nothing of the camera gets one slow move in — the horror
 *  insert's own grammar.
 *  LEAN_CREEP_IN=off: as before. */
export const CREEP_IN = "The camera creeps slowly in.";
export function creepIn(call: Pick<LeanCall, "shots" | "elements">, texts: ReadonlyArray<string>, env: Env = process.env): string[] {
  // (said only in the words sent to the engine — guidePrompt — never in the shot's own words: the engine reads "creeps" in a
  //  shot as somebody moving, and a close's picture is drawn from them)
  if (env.LEAN_CREEP_IN === "off") return texts.slice();
  return texts.map((t, i) => {
    const s = call.shots[i];
    const words = String(t || "");
    if (!s) return t;
    // (a close, or a shot of nobody at all — the wall widened to a Medium so the furniture shows is still a picture of a wall; never
    //  a WIDE of nobody, nor a shot the writer keeps Still)
    const nobody = Array.isArray(s.shows) && s.shows.length === 0 && !/^\s*wide\b/i.test(words);
    // (…or the creature alone, standing — the Room Nine rerun: Mary stood dead still in the doorway for 3 s and read as a cut-out.
    //  Never a jump scare or a shot where it moves itself: there the camera stays with its move.)
    const thingAlone = Array.isArray(s.shows) && s.shows.length === 1 && call.elements.some((p) => p.creature && nameToken(p.name) === nameToken(s.shows![0])) &&
      !/\b(?:suddenly|lunges?|lunging|rush(?:es|ing)?|charges?|charging|bursts?|jumps?|grabs?|drags?|runs?|crawls?|crawling|leaps?|springs?|inches from)\b/i.test(words);
    if (s.kind === "spoken" || s.turns.length || !(closeFraming(words) || nobody || thingAlone) || /\bcamera\b|\bstatic\b|\blocked\b/i.test(words) || /(?:^|[.!?]\s+)Still\./.test(words)) return t;
    return oneLine(`${words} ${CREEP_IN}`);
  });
}
export function startsOn(calls: ReadonlyArray<Pick<LeanCall, "scene" | "part" | "placeKey" | "shots"> & { elements?: ReadonlyArray<LeanPerson> }>, i: number, env: Env = process.env): number {
  const c = calls[i];
  if (!c) return -1;
  const legacy = (): number => { const back = continuedFrom(calls, i) >= 0 ? -1 : returnedFrom(calls, i, env); return back >= 0 ? back : continuedFrom(calls, i); };
  const first = c.shots[0];
  if (env.LEAN_CARRY_SAME === "off" || !wholeShots(env) || !first || first.shows === undefined) return legacy();
  if (env.LEAN_RETURN_FRAME === "off" && continuedFrom(calls, i) < 0) return -1;
  // (…but a take of a long film that goes on from the take just before it — ONE MINUTE IN TAKES, chainOn, 12-20 — may open on a
  //  close of a hand: the frame it starts on is the people where they stand ("Close on DANIEL's hand yanking the chain" after
  //  "DANIEL pulls her toward the front door"), and Kling cuts in. Started from the room instead, it put them anywhere. A take is
  //  still never carried FROM such a close. LEAN_CHAIN=off: as before.)
  const goesOn = oneTake(env) && env.LEAN_CHAIN !== "off" && continuedFrom(calls, i) === i - 1;
  if (first.sight || first.kind === "insert" || !first.shows.length || (partClose(first.plain) && !goesOn) || povShot(first, env)) return -1;
  const said = String(first.plain || "").replace(/"[^"]*"/g, " ");
  if (TIME_PASSED.test(said)) return -1;
  const want = new Set(first.shows);
  // (A CUTAWAY TO THE CREATURE ALONE IS LOOKED PAST — 12-19, "Spin Cycle Visitor": after the take of THE KEEPER alone outside the
  //  glass, the take of DANIEL and MEI began from the empty room, and Kling stood MEI on the far side of the table, lunging across
  //  it. Their own last frame, from before the cutaway, is where they still stand. LEAN_CARRY_PAST_THING=off: as before.)
  const things = new Set(calls.flatMap((x) => (x.elements || []).filter((p) => p.creature).map((p) => nameToken(p.name))));
  const wantsThing = [...want].some((n) => things.has(nameToken(n)));
  let pastFew = 0;
  for (let k = i - 1; k >= 0; k--) {
    const a = calls[k];
    if (a.placeKey !== c.placeKey) continue;
    const last = a.shots[a.shots.length - 1];
    if (!last || last.shows === undefined) return -1;
    // (nobody in it — an empty shot, a thing in close-up — or the creature's own locked sight: look further back)
    if (last.kind === "insert" || (last.sight && !last.shows.some((n) => !things.has(nameToken(n)))) || !last.shows.length || partClose(last.plain) || povShot(last, env)) continue;
    // (NEVER FROM A CLOSE OF A FACE — 12-20, "Room Nine, Thin Walls": take 1 ended on "Close on MEI's face"; take 2 was sent that
    //  face as its first frame and as @Image1, the room, and Kling 4 built a NEW motel room from it — white sheets for the floral
    //  bedspread, another lamp — and opened on a medium of it, never on the face. A close is gone on from only by a take whose
    //  own first shot is a close too; else the take is shown the room's own picture. LEAN_CLOSE_CARRY=on: as before.)
    //  (…and never looked past, to a frame from before the close: in the take that ended on it the people may have moved)
    if (env.LEAN_CLOSE_CARRY !== "on" && closeFraming(last.plain) && !closeFraming(first.plain)) return -1;
    if (env.LEAN_CARRY_PAST_THING !== "off" && things.size && !wantsThing && last.shows.every((n) => things.has(nameToken(n)))) {
      // (…only a take NONE of whose shots shows our people, and in which no time passes: "they scramble behind the counter" in an
      //  earlier shot of it, or "hours later, grey dawn", and the frame from before it is out of date — the review of 12-19)
      const cutaway = a.shots.every((x) => x.shows !== undefined && (x.kind === "insert" || !!x.sight || !x.shows.length || x.shows.every((n) => things.has(nameToken(n)))));
      if (cutaway && !a.shots.some((x) => TIME_PASSED.test(String(x.plain || "").replace(/"[^"]*"/g, " ")))) continue;
      return -1;
    }
    // (THE CREATURE ALONE, THEN THE CREATURE WITH THE PEOPLE — 12-19, "Dryer Nine": THE KEEPER alone outside the glass, then
    //  DANIEL and MEI with the empty sidewalk, then THE KEEPER inside at the end of the dryers with the two pressed back against
    //  the table. The frame of the creature alone, at the window, is no frame of the people: it is looked past to their own last
    //  frame, where the creature is drawn in (revealOf) — never when the people arrive where it stands, nor when time passes in
    //  it. LEAN_REVEAL_PAST_THING=off: as before.)
    if (env.LEAN_REVEAL_PAST_THING !== "off" && wantsThing && things.size && last.shows.every((n) => things.has(nameToken(n)))
      && ![...want].every((n) => things.has(nameToken(n))) && !arrivalSaid(said)
      && a.shots.every((x) => x.shows !== undefined && (x.kind === "insert" || !!x.sight || !x.shows.length || x.shows.every((n) => things.has(nameToken(n)))))
      && !a.shots.some((x) => TIME_PASSED.test(String(x.plain || "").replace(/"[^"]*"/g, " ")))) continue;
    const had = new Set(last.shows);
    const same = had.size === want.size && [...had].every((n) => want.has(n));
    const arrives = had.size < want.size && [...had].every((n) => want.has(n)) && arrivalSaid(said);
    // (EVERYONE STILL THERE STAYS — 12-19, "Open Door Hours": the take after THE KEEPER stood inside, of DANIEL and MEI only, began
    //  from the room's picture, and Kling's wide showed the room without him as MEI cried "it's in here". When the frame before
    //  shows this take's people AND others, and this shot's words never say those others went, the take starts on that frame and
    //  the others stay in it — lean-scenes.server.ts adds them, told to stay where they are. LEAN_CARRY_STAYING=off: as before.)
    const staying = env.LEAN_CARRY_STAYING !== "off" && had.size > want.size && [...want].every((n) => had.has(n)) && !GONE_SAID.test(said)
      && !GOES_SAID.test(String(last.plain || "").replace(/"[^"]*"/g, " "));
    // (THE CREATURE REVEALED IN THE FRAME BEFORE — 12-19, "Open Door Hours": the take where THE KEEPER is suddenly inside began
    //  from the room's picture, and Kling stood DANIEL and MEI somewhere new, hugging by the window — the owner: "They are in the
    //  room, not in the room, changing positions in different scenes". When the only one this shot adds is a creature and nothing
    //  says it walks in, the take starts on the frame before, with the creature drawn into it where the words put it
    //  (lean-scenes.server.ts → revealOf). LEAN_REVEAL_FRAME=off: as before.)
    const revealed = revealOf(calls, i, k, env) !== "";
    if (same || arrives || staying || revealed) return k;
    // (SOMEONE STILL THERE, JUST NOT IN THE SHOT BEFORE — 12-20, "Pump Light Hours": the take of DANIEL alone turning at the pump
    //  stood between the medium of all three — MEI in the car, GREY behind DANIEL — and the close where GREY is inches from
    //  DANIEL as MEI screams; that close began from the empty station, and Kling stood MEI at the store's glass door. A frame
    //  that shows only SOME of this shot's people, in the one take just before, where no time passes and nobody leaves or goes
    //  somewhere, is looked past to the last frame that shows them all. Kling 4 keeps that frame's places and moves the camera
    //  to what the words ask (take 4 of that film: started on take 2's wide, filmed a medium, everyone where they were).
    //  LEAN_CARRY_PAST_FEW=off: as before.)
    // (…the frame looked back to shows them all once the people its take KEPT from the frame it started on are counted — MEI,
    //  still in the car in take 4 of that film, was kept from take 2's frame, never named in take 4's own words)
    if (pastFew > 0) {
      const seen = new Set([...had, ...keptIn(calls, k, env)]);
      if ([...want].every((n) => seen.has(n))) return k;
    }
    const goes = (x: { plain?: string }): boolean => { const w = String(x.plain || "").replace(/"[^"]*"/g, " "); return TIME_PASSED.test(w) || GOES_SAID.test(w) || MOVES_TO_SAID.test(w); };
    const few = env.LEAN_CARRY_PAST_FEW !== "off" && pastFew === 0 && had.size > 0 && had.size < want.size && [...had].every((n) => want.has(n))
      && !GONE_SAID.test(said) && !a.shots.some(goes);
    if (few) { pastFew++; continue; }
    return -1;
  }
  return -1;
}
/** (who a take KEEPS from the frame it starts on — lean-scenes.server.ts adds them, "still in the frame it starts on: kept in the
 *  take": the people in that frame's last shot whom the take's own shots do not name. startsOn counts them when it looks back.) */
function keptIn(calls: ReadonlyArray<Pick<LeanCall, "scene" | "part" | "placeKey" | "shots"> & { elements?: ReadonlyArray<LeanPerson> }>, k: number, env: Env): string[] {
  if (env.LEAN_CARRY_STAYING === "off") return [];
  const p = startsOn(calls, k, env);
  if (p < 0) return [];
  const before = calls[p].shots[calls[p].shots.length - 1];
  const mine = new Set(calls[k].shots.flatMap((x) => x.shows || []).map((n) => nameToken(n)));
  return (before?.shows || []).filter((n) => !mine.has(nameToken(n)));
}

/** THE SAME CALL, SOFTER (2026-12-17 — fal's content checker refused a basement scene once The Keeper's pictures were sent):
 *  every "prompt" in the request body with its harshest words eased — level 1 the violence (lunges, grabs, attacks, screams),
 *  level 2 also the body horror (skull, jaw, bone, teeth, blood). The story, the cast and the pictures are unchanged. */
export function leanSoften<T>(body: T, level: number): T {
  const L1: Array<[RegExp, string]> = [
    [/\b(?:lunges?|lunging|charges?|charging|rushes|rushing|lurches?|lurching)\b/gi, "moves fast"],
    [/\b(?:attacks?|attacking|grabs?|grabbing|seizes?|seizing|drags? him|drags? her|tackles?)\b/gi, "reaches for"],
    [/\b(?:screams?|screaming|shrieks?|shrieking)\b/gi, "cries out"],
    [/\b(?:kills?|killing|murders?|dead body|corpse|gore|gory|bloody|blood)\b/gi, "something wrong"],
    [/\b(?:violent(?:ly)?|savage(?:ly)?|brutal(?:ly)?)\b/gi, "sudden"],
    [/\b(?:terrified|terror|horrified)\b/gi, "afraid"],
  ];
  const L2: Array<[RegExp, string]> = [
    [/\b(?:skull|bone|bony|bones)\b/gi, "pale mask-like"],
    [/\b(?:jaw|jaws)\b[^.,;]{0,40}?\b(?:unhing\w*|stretch\w*|hang\w*|drop\w*|open\w*)\b/gi, "mouth open"],
    [/\b(?:unhinged?|unhinging)\b/gi, "open"],
    [/\b(?:teeth|fangs|claws?)\b/gi, "hands"],
    [/\bsockets?\b/gi, "eyes"],
  ];
  const rules = level >= 2 ? [...L1, ...L2] : L1;
  const walk = (v: unknown, key = ""): unknown => {
    if (typeof v === "string") return /prompt/i.test(key) ? rules.reduce((s, [re, to]) => s.replace(re, to), v) : v;
    if (Array.isArray(v)) return v.map((x) => walk(x, key));
    if (v && typeof v === "object") return Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([k, x]) => [k, walk(x, k)]));
    return v;
  };
  return walk(body) as T;
}

/** A SHOT'S WORDS, ONLY WHO IS IN IT (2026-12-17, rounds 12 and 16): "VALENTINA's voice from the stairs" is a voice, and "the lit
 *  doorway at the top of the stairs where VALENTINA stands" is someone in ANOTHER place — neither is a person in this picture.
 *  Both are taken out before the shot's people are read. */
/** THE WHOLE SHOT IS SENT (2026-12-19). The owner, of two films that "make no sense": "HOW ABOUT THE FUCKING ENTIRE THING
 *  PROPERLY SENT FOR SURE". Read off the take text: shotWords keeps only the FIRST SENTENCE of a shot (sentence()), so "MEI
 *  faces the window. Beyond the glass on the sidewalk, THE KEEPER stands…" reached Kling as "MEI faces the window", and the
 *  engine then told the creature to "come toward the people" on its own. With the plain guide every shot now carries all the
 *  writer wrote for it, in the writer's words and order, its line, and who of the take is NOT in it — and the engine adds no
 *  action of its own (LeanShot.plain; guidePrompt). LEAN_WHOLE_SHOT=off: the first sentence and the engine's lines, as before. */
export const wholeShots = (env: Env = procEnv()): boolean => env.LEAN_PLAIN !== "off" && env.LEAN_WHOLE_SHOT !== "off";
/** …and A SHOT IN WHICH SOMETHING HAPPENS HAS TIME FOR IT: a spoken shot ran as long as its LINE, so "THE KEEPER stands at the
 *  end of the row… DANIEL and MEI back against the folding table" with the one word "Daniel..." got ONE second — the reveal of
 *  the whole film. A shot whose own words are two sentences or more, or 16 words or more, runs at least shotFloor() seconds
 *  (3; LEAN_SHOT_FLOOR=1…5, 1 = off). "Mei nods." + "No." is still one second: quick talk keeps its pace. The price counts
 *  the same seconds (leanRunSeconds). */
export const shotFloor = (env: Env = procEnv()): number => (wholeShots(env) ? Math.max(SHOT_MIN_SECONDS, Math.min(5, Math.round(Number(env.LEAN_SHOT_FLOOR)) || 3)) : SHOT_MIN_SECONDS);
export function actionSeconds(visual: unknown, env: Env = procEnv()): number {
  const v = oneLine(visual).replace(/"[^"]*"/g, " ");
  if (!v) return SHOT_MIN_SECONDS;
  const sentences = v.split(/(?<=[.!?])\s+(?=[\p{Lu}@"'“])/u).filter((x) => /[\p{L}]{2}/u.test(x)).length;
  const words = (v.match(/[\p{L}\p{N}'’-]+/gu) || []).length;
  // (EVERY SHOT, with whole shots — the review, 12-19: a two-second line beside an object shot became a take of its own, padded
  //  to Kling's three seconds, and the price never counted the padding. A shot is a whole prompt now; three seconds is the
  //  shortest take Kling makes and what the writer's page says a shot runs. So no take is ever padded, every cut between who
  //  is shown can be made, and the price is the script's own seconds. LEAN_QUICK_SHOTS=on: only a shot of two sentences or
  //  sixteen words, as first written.)
  return sentences >= 2 || words >= 16 || (wholeShots(env) && env.LEAN_QUICK_SHOTS !== "on") ? shotFloor(env) : SHOT_MIN_SECONDS;
}
/** A script shot's spoken turns: an insert has none — but with the whole shot sent, a line written on an insert is still said
 *  ("the dryer door swings open" + "MEI: Hey, did you shut that one?" lost its line). */
export function scriptTurns(s: { caption?: string | null; beat?: string | null } | null | undefined, env: Env = procEnv()): LeanTurn[] {
  return s?.beat === "insert" && !wholeShots(env) ? [] : turnsOf(s?.caption);
}
/** A script shot's own seconds, before the film is stretched to the length asked: its line and a breath, a wordless shot its
 *  own seconds, a react shot capped — and time for what its words say happens (actionSeconds). ONE rule for the film
 *  (leanCalls) and its price (leanRunSeconds). */
export function scriptShotSeconds(s: { caption?: string | null; beat?: string | null; secs?: unknown; visual?: unknown } | null | undefined, env: Env = procEnv()): number {
  const t = scriptTurns(s, env);
  const own = t.length ? shotSeconds(t) : s?.beat === "react" ? Math.min(REACT_MAX_SECONDS, wordlessSeconds(s?.secs)) : wordlessSeconds(s?.secs);
  return Math.max(own, actionSeconds(s?.visual, env));
}
/** HOW LONG A TAKE'S TEXT MAY BE (the plain guide is ONE prompt): fal's limit for kling/v4/reference-to-video `prompt` is
 *  26,000 characters (its OpenAPI, read 2026-12-19; the 2,500 in take-elements.ts is Kling 3's). The largest real take with
 *  every sentence sent measured 4,358, so the limit is a guard, not a budget: 20,000. LEAN_GUIDE_MAX: another limit. A shot is
 *  counted as its words and line plus what the guide adds around them (the timing, "says", who is in it). */
export const PROMPT_MAX_K4 = 26000;
/** ONE TAKE (2026-12-20 — the owner: "First let's just try max of 20 get that shit working"; "Let Kling do all of the cuts within
 *  the 20 seconds"). Every film so far was cut into many separate Kling calls — a new call for each arrival, each creature, each
 *  new face, each first sight — and every join between two calls was a place for it to break: people jumping sides of the car,
 *  a car out of thin air, MEI out of the car. Now a place's shots are ONE call, up to Kling 4's 30 seconds, and Kling makes every
 *  cut inside it from the timed shots: it sees the whole film at once and keeps it together. A film of one take (0:20) in one
 *  place is one call; a longer one is cut into takes of about 20 seconds (chainOn). LEAN_ONE_TAKE=off: the calls as before. */
export const oneTake = (env: Env = process.env): boolean => env.LEAN_ONE_TAKE !== "off";

/** ONE MINUTE IN TAKES OF ABOUT 20 SECONDS (2026-12-20 — the owner, after the three one-take films he called "bangers": "we wire
 *  it in so that 1 minute works but it's 3 20 second Kling clips"). A one-take film asked longer than one take
 *  (film-length.ts → ACTED_CALL_MAX_SECONDS) has each place's shots cut into takes of about 20 seconds (chainParts); each take
 *  starts on the last frame of the one before (startsOn, lean-scenes.server.ts) and Kling makes every cut inside it. A film of
 *  one take is cut exactly as before. LEAN_CHAIN=off: one call a place, up to Kling 4's 30 seconds, as before. */
export const chainOn = (target: unknown, env: Env = process.env): boolean => oneTake(env) && env.LEAN_CHAIN !== "off" && Number(target) > ACTED_CALL_MAX_SECONDS;

/** WHERE A LONG PLACE IS CUT INTO TAKES (chainOn): the fewest takes that each fit `cap`, cut where the next take can start on
 *  the last frame of the one before — `seam[j]` is what a cut just before shot j costs (0: a clean carry; see leanCalls) — and
 *  as even as the shots allow. Never a take under Kling's 3 seconds. */
export function chainParts(secs: ReadonlyArray<number>, seam: ReadonlyArray<number>, cap: number, /** the fewest takes only (Seedance: "max allotted seconds per clip") */ fewestOnly = false): number[][] {
  const n = secs.length;
  const total = secs.reduce((a, b) => a + b, 0);
  if (n <= 1 || total <= cap) return [secs.map((_, i) => i)];
  const pre = [0];
  secs.forEach((x) => pre.push(pre[pre.length - 1] + x));
  // (…one take more than the fewest, when the fewest can only be cut where the next take cannot start on the frame before)
  const fewest = Math.max(2, Math.ceil(total / cap));
  let chosen: { cost: number; parts: number[][] } | null = null;
  // (Seedance — the fewest takes that can be cut cleanly, each as long as one call may run)
  if (fewestOnly) { for (let k = fewest; k <= n; k++) { const got = chainSplit(secs, seam, cap, k, pre, total); if (got) return got.parts; } return evenParts(secs, cap); }
  for (let k = fewest; k <= n && k <= fewest + 1; k++) {
    const got = chainSplit(secs, seam, cap, k, pre, total);
    if (got && (!chosen || got.cost + CHAIN_EXTRA_TAKE * (k - fewest) < chosen.cost)) chosen = { cost: got.cost + CHAIN_EXTRA_TAKE * (k - fewest), parts: got.parts };
  }
  if (chosen) return chosen.parts;
  for (let k = fewest + 2; k <= n; k++) {
    const got = chainSplit(secs, seam, cap, k, pre, total);
    if (got) return got.parts;
  }
  return evenParts(secs, cap);
}
/** What one take more than the fewest costs against a cut the next take cannot start cleanly from (chainParts). */
const CHAIN_EXTRA_TAKE = 4;
/** The best cut of `secs` into exactly `k` takes, each within `cap` and Kling's 3 seconds, and its cost; null when none fits. */
function chainSplit(secs: ReadonlyArray<number>, seam: ReadonlyArray<number>, cap: number, k: number, pre: number[], total: number): { cost: number; parts: number[][] } | null {
  const n = secs.length;
  {
    const goal = total / k;
    // (best[m][j]: the least cost of the first j shots in m takes; from[m][j]: the shot the last of those takes starts on)
    const best = Array.from({ length: k + 1 }, () => new Array<number>(n + 1).fill(Infinity));
    const from = Array.from({ length: k + 1 }, () => new Array<number>(n + 1).fill(-1));
    best[0][0] = 0;
    for (let m = 1; m <= k; m++) {
      for (let j = 1; j <= n; j++) {
        for (let st = m - 1; st < j; st++) {
          if (!Number.isFinite(best[m - 1][st])) continue;
          const len = pre[j] - pre[st];
          if (len > cap || len < CALL_MIN_SECONDS) continue;
          const cost = best[m - 1][st] + (st > 0 ? Number(seam[st]) || 0 : 0) + ((len - goal) / 4) ** 2;
          if (cost < best[m][j]) { best[m][j] = cost; from[m][j] = st; }
        }
      }
    }
    if (!Number.isFinite(best[k][n])) return null;
    const parts: number[][] = [];
    for (let m = k, j = n; m > 0; m--) {
      const st = from[m][j];
      parts.unshift(Array.from({ length: j - st }, (_, x) => st + x));
      j = st;
    }
    return { cost: best[k][n], parts };
  }
}

/** WHAT LIES BEYOND THE ROOM (12-20, "Wrong Floor, Doors Closing"): the WHERE line names the place by its first word
 *  ("Elevator"), so the place's own "a dark hallway outside" never reached Kling — and a shot out there had no place to be.
 *  The parts of the place's words that lie outside it ("… outside", "… beyond", "through the window …"), without the word. */
export function beyondRoom(where: string): string {
  const rest = String(where || "").replace(/\s+/g, " ").split(":").slice(1).join(":");
  return rest.split(",").map((x) => x.trim())
    .filter((x) => /\b(?:outside|beyond|out the window|through the (?:door|doors|window|windows|glass))\b/i.test(x))
    .map((x) => x.replace(/\s+(?:outside|beyond)$/i, "").replace(/[.;]+$/, "").trim())
    .filter(Boolean).join(", ");
}
export const guideMax = (env: Env = process.env): number => Math.max(900, Math.min(PROMPT_MAX_K4 - 1000, Math.round(Number(env.LEAN_GUIDE_MAX)) || 20000));
export const GUIDE_HEAD_CHARS = 420;
export const guideShotChars = (s: { visual?: unknown; caption?: unknown; thing?: unknown } | null | undefined, dark = false): number => oneLine(s?.visual || s?.thing).length + oneLine(s?.caption).length + 110 + (dark ? 170 : 0);
/** What the script puts the creature behind, beside or under at its first sight ("beside the water heater" → "the water heater"). */
export const hidesBehind = (visual: unknown): string => (oneLine(visual).match(/\b(?:behind|beside|by|next to|under|beneath)\s+(the\s+[a-z][a-z ]{2,28}?)(?=[,.;:]|\s+(?:where|as|in|and|while|stands?|is)\b|$)/i) || [])[1] || "";
/** WHAT A CREATURE SEEN ONLY AS A SHAPE OR SHADOW IS HIDDEN BEHIND (12-20, "Curtain Pulled Shut"): a see-through covering —
 *  a curtain, a cloth, a sheet, drapes, blinds, a screen, a tarp, plastic sheeting, a veil, frosted or fogged glass. Read
 *  sentence by sentence: a shape, shadow, silhouette, outline or figure close to "behind the <covering>" ("Behind the blue
 *  cloth, a dark shape slowly sits up"; "A tall silhouette stands behind the shower curtain"), or a shadow on, across or
 *  against one ("her shadow falls across the frosted glass"). "" when it is none — and never when it comes out from behind
 *  it, or the covering is pulled aside: a hand round the curtain's edge, the reveal, a person in front are seen. */
const COVER_SRC = "(?:shower\\s+)?(?:curtains?|cloth|sheets?|drapes?|blinds?|screen|tarp|plastic(?:\\s+sheeting)?|veil|(?:frosted|fogged|misted|steamed)\\s+(?:glass|window|pane))";
const HIDDEN_SHAPE_NEAR = new RegExp("\\b(?:shapes?|shadows?|silhouettes?|outlines?|figures?)\\b[^.;:]{0,40}?\\bbehind\\s+(the\\s+(?:[a-z-]+\\s+){0,2}?" + COVER_SRC + ")\\b", "i");
const HIDDEN_NEAR_SHAPE = new RegExp("\\bbehind\\s+(the\\s+(?:[a-z-]+\\s+){0,2}?" + COVER_SRC + ")\\b[^.;:]{0,40}?\\b(?:shapes?|shadows?|silhouettes?|outlines?|figures?)\\b", "i");
const SHADOW_ON_COVER = new RegExp("\\b(?:shadows?|silhouettes?|outlines?)\\b[^.;:]{0,50}?\\b(?:on|onto|across|against|through|behind)\\s+(the\\s+(?:[a-z-]+\\s+){0,2}?" + COVER_SRC + ")\\b", "i");
const COMES_OUT = /\bfrom\s+behind\b|\bout\s+(?:from|of)\b|\b(?:bursts?|rips?|tears?|lunges?|steps?|pushes?|crashes?|reaches?|slides?)\s+(?:out|through)\b|\bpulls?\s+(?:the\s+[a-z-]+\s+)?(?:[a-z-]+\s+)?(?:aside|back|open|away)\b/i;
export function hiddenBehindCover(words: unknown): string {
  for (const x of sentencesOf(oneLine(words).replace(/"[^"]*"/g, " "))) {
    if (COMES_OUT.test(x)) continue;
    const m = HIDDEN_SHAPE_NEAR.exec(x) || HIDDEN_NEAR_SHAPE.exec(x) || SHADOW_ON_COVER.exec(x);
    if (m) return m[1].toLowerCase();
  }
  return "";
}
/** A shot's words, sentence by sentence (a full stop, "!" or "?" before a capital, a tag or a quote). */
export const sentencesOf = (text: unknown): string[] => oneLine(text).split(/(?<=[.!?])\s+(?=[\p{Lu}@"'“])/u).map((x) => x.trim()).filter(Boolean);
/** The sentences of a shot that name this person. */
export function sentencesNaming(visual: unknown, p: LeanPerson): string[] {
  const tok = escapeRe(nameToken(p.name));
  if (!tok) return [];
  const re = new RegExp(`(?<![\\p{L}\\p{N}_@])${tok}(?![\\p{L}\\p{N}_])`, "iu");
  return sentencesOf(visual).filter((x) => re.test(x));
}
/** IS THE SCRIPT'S FIRST SIGHT A STILL ONE — the creature standing, waiting, half hidden, far off, in shadow — and not one in
 *  which it comes at somebody or is somewhere a corner of the room is not? Read off the creature's own sentences. */
export function sightIsStill(visual: unknown, creature: LeanPerson, others: ReadonlyArray<LeanPerson> = []): boolean {
  // (THE WHOLE SHOT IS THE CREATURE'S, or it is filmed as written: a sentence that names anybody else — "DANIEL stands frozen at
  //  the shelf, staring at her", "sits in the back seat behind HANA" — needs that person in the picture, and the locked take
  //  shows the creature alone. The lock never leaves a written sentence out.)
  const rest = others.filter((p) => p !== creature);
  if (sentencesOf(visual).some((x) => namedIn([x], rest).length > 0 || otherByPronoun(x))) return false;
  const own = sentencesNaming(visual, creature).join(" ").replace(/"[^"]*"/g, " ");
  if (!own) return false;
  const moves = /\b(?:steps?|stepping|walks?|walking|lunges?|lunging|charges?|charging|grabs?|grabbing|crawls?|crawling|runs?|running|rush(?:es|ing)?|comes?|coming|moves?\s+(?:toward|towards|to|at|in|out|closer|forward)|reach(?:es|ing)?|climbs?|climbing|bursts?|jumps?|leaps?|lurch(?:es|ing)?|creeps?|creeping|emerges?|emerging|glides?|gliding|drags?|dragging|drops?\s+(?:down|from)|falls?|slams?|attacks?|pounces?|snatch(?:es)?|scuttles?|slides?\s+(?:out|toward|towards|across)|rises?\s+(?:up|out|from))\b/i;
  const elsewhere = /\b(?:mirror|reflection|reflected|window|windshield|glass|screen|phone|tv|television|monitor|photo|photograph|back ?seat|rear-?view|in(?:side)? the (?:dryer|washer|oven|fridge|car|truck|van|closet|wardrobe|tub|bath|bed|box|trunk)|on the (?:ceiling|bed|roof|hood)|under the (?:bed|table|car|covers)|fills the frame|face fills|inches from|right behind|directly behind|over (?:his|her|their) shoulder)\b/i;
  const still = /\b(?:half[- ]hidden|hidden|hiding|hides|in (?:the |deep |a |its )?(?:dark|darkness|shadow|shadows|gloom)|far (?:back|corner|end|side|wall)|corner|behind|beside|stands?|standing|motionless|unmoving|not moving|still|silhouette|outline|shape|barely (?:seen|visible)|watch(?:es|ing)|star(?:es|ing)|waits?|waiting|sits?|sitting|crouch(?:es|ed|ing)?|at the (?:back|far end|end|top|bottom|foot))\b/i;
  return still.test(own) && !moves.test(own) && !elsewhere.test(own);
}
/** Words that speak of SOMEBODY without naming them ("she backs away", "a hand on the rail") — such a shot is never called
 *  empty, and nobody is said to be missing from it: the engine cannot know who "she" is. */
export const unnamedSomeone = (words: string): boolean => /\b(?:he|she|they|him|her|hers|his|their|them|man|men|woman|women|boy|girl|child|kid|person|people|someone|somebody|figure|shape|silhouette|hands?|fingers?|fist|face|faces|eyes?|feet|foot|boots?|shoes?|shoulders?|arms?|legs?)\b/i.test(String(words || "").replace(/"[^"]*"/g, " ").replace(/\b(?:nobody|no one|no people|no person|not a soul)\b[^.;]*/gi, " "));
/** …and words that point at ANOTHER person by a pronoun ("turns to her", "grabs him.") — then nobody is said to be missing. */
const otherByPronoun = (words: string): boolean => /\b(?:to|at|toward|towards|beside|behind|with|past|from|for|near|grabs?|pulls?|pushes|holds?|hugs?|shoves?|drags?|faces?|watch(?:es)?|follows?|shields?|catches|hands?)\s+(?:him|her|them)(?=\s*(?:[.,;:!?—]|$|\b(?:and|as|while|then|but|who|before|after|until|when|back|away|close|closer|down|up|out|in)\b))/i.test(String(words || "").replace(/"[^"]*"/g, " "));
/** WHO A SHOT SHOWS: the people its words name — never one the words say is GONE ("the sidewalk is empty, THE KEEPER gone",
 *  "no sign of MEI", "where JAMAL stood"): named as gone, the creature was still told to be looked at and backed away from,
 *  and walked into the very shot that says "There's nothing". LEAN_GONE=off: a name is always a presence, as before. */
export function shownIn(visual: string, where: string, people: ReadonlyArray<LeanPerson>): LeanPerson[] {
  let v = seenLean(String(visual || ""), String(where || ""));
  if (process.env.LEAN_GONE !== "off" && (wholeShots() || process.env.LEAN_GONE === "on")) for (const p of people) {
    const tok = escapeRe(nameToken(p.name));
    if (!tok) continue;
    const nm = `(?:the\\s+)?${tok}(?![\\p{L}\\p{N}_])(?:['’]s)?`;
    v = v
      .replace(new RegExp(`(?<![\\p{L}\\p{N}_@])${nm}\\s+(?:is\\s+|are\\s+|has\\s+|have\\s+|was\\s+)?(?:now\\s+|already\\s+|suddenly\\s+)?(?:gone|not\\s+there|nowhere|missing|absent|vanished|disappeared|no\\s+longer\\s+there)(?![\\p{L}])`, "giu"), " ")
      .replace(new RegExp(`(?<![\\p{L}])(?:no\\s+sign\\s+of|no\\s+trace\\s+of|without|instead\\s+of)\\s+${nm}`, "giu"), " ")
      .replace(new RegExp(`(?<![\\p{L}])where\\s+${nm}\\s+(?:stood|was|had\\s+been|had\\s+stood|used\\s+to\\s+be|just\\s+was)(?![\\p{L}])`, "giu"), " ");
  }
  return namedIn([v], people);
}
/** What of a person is the person in the picture: a part of them, their shape, or what they wear (two describing words may come first). */
const OWN_PART = "(?:[\\p{L}-]+\\s+){0,2}(?:hands?|fingers?|fingertips?|fingernails?|nails?|knuckles?|fists?|palms?|thumbs?|wrists?|forearms?|face|eyes?|mouth|lips|jaw|teeth|throat|head|hair|back|shoulders?|arms?|elbows?|legs?|knees?|ankles?|toes?|heels?|feet|foot|chest|neck|body|skin|cheeks?|ears?|nose|brow|forehead|chin|lap|side|profile|expression|smile|grin|frown|gaze|stare|silhouette|shadow|reflection|figure|shape|outline|grip|jacket|coat|shirt|sweater|hoodie|hood|sleeves?|collar|dress|skirt|pants|jeans|pockets?|shoes?|boots?|hat|cap|glasses|scarf|gloves?|uniform|apron|robe|costume|mask)(?![\\p{L}])";
const OWNED = new RegExp(`(?<![\\p{L}\\p{N}_@-])(?:the\\s+)?\\p{Lu}[\\p{L}\\p{N}-]*['’]s\\s+(?!${OWN_PART})`, "gu");

/** …and the WHOLE-SHOT engine's own reading (12-19, the review): the place is set on the stairs only by its NAME, and whose
 *  thing or room it is is not in the shot. Today's engine (film-dialogue.server.ts → soloPlaces) calls seenOnly and is left
 *  exactly as it was; without whole shots this is seenOnly too. */
export const seenLean = (visual: string, where = ""): string => seenOnly(visual, where, wholeShots());
/** WHOSE EYES IT IS, IN THE TAKE'S OWN WORDS TOO (12-19, the laundromat): seenOnly keeps the POV's owner out of the take's
 *  cast, but the words still went "@Element3's POV: down the row of dryers…" to a take that had him in its next shot, and the
 *  creature's locked first sight dropped a "MEI's POV: …" sentence whole for naming someone else. The take is told "POV:" —
 *  the shot is what they see, and they are not in it. LEAN_POV_OWNER=off: as before. */
export const povPlain = (v: string): string => (process.env.LEAN_POV_OWNER === "off" ? String(v || "") : String(v || "").replace(/^\s*[\p{L}]+(?:\s[\p{L}]+)?['’]s\s+POV\b\s*:?/iu, "POV:"));
/** WHOSE THING IT IS IS NOT IN IT — "Close on RAJ's desk", "eats OMAR's sandwich", "steps into RAJ's office" put the owner's
 *  face in the take, told the desk shot "Only @RAJ is in this shot", and hid his real entrance two shots later. A name with
 *  's counts as the person only before a part of them, their shape or something they wear. LEAN_OWNED=on: always. */
const notOwned = (v: string): string => (process.env.LEAN_OWNED === "on" ? v : v.replace(OWNED, " "));

export function seenOnly(visual: string, where = "", /** the whole-shot engine's reading — seenLean */ lean = false): string {
  // (WHOSE EYES IT IS IS NOT IN IT — round 36, 12-18: "JAMAL's POV: the dark corner…" carried JAMAL as an element, so his back
  //  filled the frame of the creature's first sight. LEAN_POV_OWNER=off: as before.)
  const v = String(visual || "").replace(process.env.LEAN_POV_OWNER === "off" ? /$^/ : /^\s*[\p{L}]+(?:\s[\p{L}]+)?['’]s\s+POV\b\s*:?/iu, "POV:").replace(/\b([\p{L}]+)['’]s\s+(?:voice|scream|screams|shout|shouts|cry|cries|call|calls|whisper|whispers|laugh|sob|sobs|gasp)\b/giu, "");
  // (a shot SET on the stairs or upstairs has its own people there — only elsewhere-placing words in another place count)
  // (…by the place's NAME — the review, 12-19: the page's own example lists "wooden stairs" among a basement's THINGS, and with
  //  that in the WHERE someone calling from upstairs was counted IN the basement shot and her photo sent. The words before the
  //  WHERE's first comma or colon decide. Without whole shots, or LEAN_STAIRS_ANY=on: any word of the WHERE, as before.)
  if (!lean || process.env.LEAN_STAIRS_ANY === "on" ? /stair|upstairs|landing|hall/i.test(where) : /\b(?:stairs?|staircase|stairwell|upstairs|landing|hall(?:way)?)\b/i.test(String(where).split(/[,:—]/)[0])) return lean ? notOwned(v) : v;
  const UP = "(?:at the top of the (?:stairs|steps|stairwell)|upstairs|far above|far up the stairs|in(?:to)? the (?:lit |open )?doorway (?:above|at the top|far up))";
  const out = v
    // (round 27: "toward the lit stairwell where VALENTINA calls down" — a NAME that CALLS/SHOUTS DOWN or FROM upstairs, or stands
    //  in the stairwell, is a voice from another floor, not a person in this room)
    .replace(/\b(?:up|top|above|lit)\b[^.;—]{0,30}?\b(?:stairwell|staircase|stairs|steps|doorway)\b[^.;—]{0,40}?\bwhere\s+\p{Lu}[\p{L}'’-]+/gu, " ")
    .replace(/\b\p{Lu}[\p{L}'’-]+\s+(?:calls?|calling|shouts?|shouting|yells?|yelling|cries|crying)\s+(?:out\s+)?(?:down|from (?:upstairs|above|the (?:top|stairs|kitchen|hall|living room)))\b/gu, " ")
    // ("…toward the doorway at the top of the stairs where VALENTINA stands" first; then a NAME whose own words put them up there —
    //  never one LOOKING up there: "JAMAL lifts his head toward the doorway at the top of the stairs" is Jamal in the basement)
    .replace(new RegExp(`\\b${UP}[^.;—]{0,60}?\\b(?:where|as)\\s+\\p{Lu}[\\p{L}'’-]+`, "giu"), " ")
    .replace(new RegExp(`\\b\\p{Lu}[\\p{L}'’-]+\\b([^.;—]{0,60}?)\\b${UP}`, "gu"), (m, gap: string) => (/\b(?:toward|towards|up at|looks?|looking|glances?|stares?|staring|calls?|shouts?|yells?|head|turns?|eyes|gaze)\b/i.test(gap) ? m : " "));
  return lean ? notOwned(out) : out;
}

/** NO VISIBLE BREATH (the owner, 2026-12-18: "the breath looks too ai"): breath that fogs, clouds or steams is taken out of what
 *  Kling is told. LEAN_NO_BREATH=off: as before. */
export function noBreath(text: string): string {
  if (process.env.LEAN_NO_BREATH === "off") return text;
  const src = String(text || "");
  // (A SHOT WITH NO BREATH IN IT IS NOT TOUCHED — 12-19: the tidying after a removal ran on every shot, and took the comma out
  //  of "MOTHMAN sits in the back seat behind HANA, two red eyes open" and "charges at DANIEL, jerking and twisting")
  if (wholeShots() && !/\bbreath/i.test(src)) return src;
  return src
    // (EVERY SPELLING — Room Nine, 12-20: "Cold breath-fog drifts out." reached Kling: the sentence, or the clause, where breath
    //  fogs, mists, clouds or steams goes — "breath-fog", "her breath comes out in white clouds", "a fog of breath")
    .replace(/,\s*[^,.;!?—]*?\b(?:breath[-\s]?(?:fog|mist|cloud|steam|vapou?r|smoke|plume|frost)\w*|(?:fog|mist|cloud|steam|vapou?r|plume|puff)s?\s+of\s+(?:\w+\s+)?breath\b|breath\b[^.;!?—,]{0,40}?\b(?:fog|mist|cloud|steam|vapou?r|plume)\w*)[^,.;!?—]*/giu, "")
    .replace(/(^|[.;!?—]\s*)[^.;!?—]*?\b(?:breath[-\s]?(?:fog|mist|cloud|steam|vapou?r|smoke|plume|frost)\w*|(?:fog|mist|cloud|steam|vapou?r|plume|puff)s?\s+of\s+(?:\w+\s+)?breath\b|breath\b[^.;!?—,]{0,40}?\b(?:fog|mist|cloud|steam|vapou?r|plume)\w*)[^.;!?—]*(?:[.;!?]|—)?/giu, "$1")
    .replace(/,?\s*(?:with\s+)?(?:(?:his|her|their|the)\s+)?breath(?:s)?\s+(?:already\s+|suddenly\s+|now\s+)?(?:fogging|fogs?|clouding|clouds?|steaming|steams?|misting|mists?|smoking|going|showing|shows?|hanging|hangs?|visible|white|grey|gray|pluming)[^,.;—]*/giu, "")
    .replace(/,?\s*(?:a\s+)?(?:cloud|puff|plume)s?\s+of\s+(?:white\s+|visible\s+)?breath[^,.;—]*/giu, "")
    .replace(/:\s*[,.;]\s*(?:and\s+)?/g, ": ")
    .replace(/\s*(?:huffs?|lets?|blows?|breathes?)\s+out\s+a\s+breath\s+that\s+(?:fogs|clouds|steams|mists|hangs)[^,.;—]*?(?=\s+and\b|[,.;—]|$)(?:\s+and(?=\s))?/giu, "")
    .replace(/\b(\p{Lu}[\p{L}]+),\s+(?=\p{Ll})(?![^,]*,)/gu, "$1 ")
    .replace(/,?\s*(?:as\s+)?(?:he|she|they)\s+(?:can\s+)?see(?:s)?\s+(?:his|her|their)\s+(?:own\s+)?breath[^,.;—]*/giu, "")
    .replace(/\s{2,}/g, " ").replace(/\s+([,.;])/g, "$1").replace(/^\s+/, "");
}

/** THE FIRST SIGHT, LOCKED: the whole shot, in the words a video model follows first. */
export const firstSightWords = (name: string, behind = ""): string =>
  `Static locked camera, wide, nobody else in the frame: the dimmest far corner of this room, away from the light. ${name} is far back and small in the frame, ${behind ? `more than half of the body hidden behind ${behind}` : "half hidden behind what stands in that corner"}, in deep shadow, never under the lamp and never in the open middle of the room, only the outline and a faint edge of the face caught by the light. ${name} stays exactly there, perfectly still, for the whole shot. The camera does not move and nothing else moves.`;

/** THE EMPTY PLACE, AS A REAL HOME (round 36, the owner 12-18: "fix the place pictures"; "basic rooms, ordinary, as a house would
 *  actually look"): the horror look ("deep shadows… a cool grade") drew the living room cold blue and the basement a warehouse
 *  aisle of identical tagged bins, with a second ceiling light that stayed lit after the cord bulb burst, and a "stairs" picture
 *  that was a room with a doorway. LEAN_PLACE_REAL=off: as before. */
export const PLACE_REAL_HINT = "a photograph of a real, ordinary, lived-in family home exactly as people live today, natural colour, lit only by its own lamps, shot on an 85mm lens with natural film grain; never an illustration, never a film set, never a warehouse or a showroom";
/** …and for any place that is not a room of a home (a laundromat, a parking garage, a road, a car): the same photograph, no "family home". */
export const PLACE_REAL_ANYWHERE = "a photograph of a real, ordinary, everyday place exactly as it is today, used and a little worn, natural colour, lit only by its own lights, shot on an 85mm lens with natural film grain; never an illustration, never a film set, never a showroom";
/** A ROOM OF A HOME, by the WHERE's own first words (the label before its first comma or colon). */
export const homeRoom = (where: unknown): boolean => {
  const label = (oneLine(where).split(/[,:—]/)[0] || "").toLowerCase();
  const room = /\b(?:basement|cellar|attic|loft|bedroom|kitchen|living room|lounge|family room|den|dining room|bathroom|nursery|study|pantry|laundry room|utility room|playroom|shed|home office|garage)\b/.exec(label);
  if (!room || /\b(?:parking|car park|level|public|hotel|hospital|school|store|shop|station|laundromat|laundrette)\b/.test(label)) return false;
  // (A GARAGE WITH FLOORS IS A CAR PARK — 12-19, "Top Floor, Late": "Garage top floor: concrete floor, a few parked cars…" was
  //  asked for as a lived-in family home's room with a low ceiling. A garage with a floor, deck or roof in its name, or parked
  //  cars in it, is not a home's. LEAN_GARAGE_PARKING=off: as before.)
  if (room[0] === "garage" && process.env.LEAN_GARAGE_PARKING !== "off" && (/\b(?:top|upper|lower|floor|deck|roof|rooftop|underground|multi-?stor(?:e)?y|stor(?:e)?y)\b/.test(label) || /\b(?:parked cars|cars parked|rows? of (?:parked )?cars|parking (?:spaces?|bays?|spots?|lines?))\b/i.test(oneLine(where)))) return false;
  if (process.env.LEAN_HOME_ROOM_ANY === "on") return true;
  // (…and only when the room IS the place — the review, 12-19: "Restaurant kitchen", "Church basement" and "Spaceship kitchen"
  //  were asked for as a lived-in family home's room with the evening lamps on. What may stand before the room word: an
  //  article, whose it is, and how a home's room is described.)
  const before = label.slice(0, room.index).replace(/\b(?:the|a|an|my|our|his|her|their|[\p{L}]+['’]s|small|big|little|large|old|dark|dim|cramped|narrow|low|upstairs|downstairs|back|front|main|master|spare|guest|kids?|child|children|family|home|house|apartment|flat|cabin|cottage|farmhouse|unfinished|finished|cluttered|tidy|messy|empty|quiet|cold|damp)\b/gu, " ");
  return !/[\p{L}\p{N}]/u.test(before);
};
/** THE PLACE'S PICTURE IS ASKED FOR IN THE ORDER THAT ARRIVES (12-19): the picture model was handed the first 500 characters —
 *  the WHERE, "the place EMPTY" and the room-shape sentence — and never the words after them: the real photograph, the 85mm
 *  lens, the lived-in things. So every room was drawn from its description alone ("obviously AI", "too clean"), and a road, a
 *  car and a laundromat were all told to be "ONE ordinary room… the back wall and both side walls". Now: the WHERE as written,
 *  nobody in it, THEN the photograph words, and the home-room sentences only for a room of a home. LEAN_PLACE_ORDER=off: as before. */
export const placeHint = (where: unknown): string => (homeRoom(where) ? PLACE_REAL_HINT : PLACE_REAL_ANYWHERE);
/** WHICH SIDE THE CREATURE IS ON (12-23 — the owner: "the monster will be behind them, then appear in front of them. Or they will see the monster in one
 *  direction and run towards it and monster will be behind them … it is rough to watch"). Read off each shot's own words, kept from shot to shot, and
 *  said outright in every shot of a take they share: behind — farther from the camera than they are; ahead — they face it and only move away.
 *  LEAN_SIDES=off: as before. */
const IT_BEHIND = /\bbehind (?:them|him|her|us|both|the (?:two|kids|children|boys|girls|couple|pair)|@Element\d+)|\b(?:chas(?:es?|ing)|pursu(?:es?|ing)|gaining|after them|after (?:him|her)|on their heels|follow(?:s|ing))\b|\b(?:run|runs|running|sprint(?:s|ing)?|flee(?:s|ing)?|race(?:s|d)?|racing|bolt(?:s|ing)?) (?:\w+ ){0,3}(?:away|ahead|from|off)\b|\bover (?:their|his|her) shoulders?\b/i;
const IT_AHEAD = /\b(?:in front of|ahead of|before) (?:them|him|her|both|@Element\d+)|\bblock(?:s|ing)? (?:their|his|her|the) (?:way|path|door|exit)|\b(?:their|his|her) path\b|\b(?:turns?|turning|spins?|whirls?)(?: \w+){0,3} (?:and |to )?(?:sees?|faces?|facing|finds?)\b|\bfac(?:e|es|ing) (?:it|@Element\d+)|\b(?:back|backs|backing) (?:up|away)\b|\bface to face\b/i;
/** (IT comes after them, never at us; THEY still run toward the camera — 12-23: "ALI and SARA sprint toward the camera" was sent as "sprint after them".)
 *  Sentence by sentence: only one whose first name is the creature's is turned. */
const itAfterThem = (t: string, tag: string): string => t.split(/(?<=[.!?])\s+/).map((x) => ((x.match(/@Element\d+/) || [])[0] === tag ? x.replace(/\b(?:towards?|at) (?:the (?:lens|camera)|us|the viewer)\b/gi, "after them") : x)).join(" ");
/** does a take's first shot show people running toward the camera? (its first frame is then their faces, never the backs the take before ended on) */
export const runsAtUs = (call: Pick<LeanCall, "elements" | "shots">): boolean => {
  const s = call.shots[0], t = s ? String(s.plain !== undefined ? s.plain : s.prompt || "") : "";
  return t.split(/(?<=[.!?])\s+/).some((x) => { const m = (x.match(/@Element(\d+)/) || [])[1], p = m ? call.elements[Number(m) - 1] : null; return !!p && !p.creature && /\b(?:run|runs|running|sprint\w*|flee\w*|rac(?:e|es|ing)|bolt\w*|dash\w*|burst\w*)\b[^.]*\btowards? (?:the (?:camera|lens)|us)\b/i.test(x); });
};
export function sideNotes(call: Pick<LeanCall, "elements">, texts: ReadonlyArray<string>, env: Env = process.env): string[] {
  if (env.LEAN_SIDES === "off") return [...texts];
  const tag = (i: number): string => `@Element${i + 1}`, has = (t: string, i: number): boolean => new RegExp(`${tag(i)}(?!\\d)`).test(t) || t.toLowerCase().includes(call.elements[i].name.toLowerCase());
  const it = call.elements.findIndex((p) => p.creature), people = call.elements.map((p, i) => ({ p, i })).filter((x) => !x.p.creature);
  if (it < 0 || !people.length) return [...texts];
  let side: "behind" | "ahead" | "" = "";
  // (THE CULPRIT — "Whoever screams, freezes or backs away turns to face @Element3", added to every frightened shot since 12-20 for people who
  //  stared at nothing: in a chase it turned the ones running AWAY round to face it. Read without it, and out where they run.)
  const TURN = /\s*Whoever [^.]*? turns? to face @Element\d+[^.]*\./gi;
  return texts.map((whole) => {
    let t = whole.replace(TURN, "");
    // (a shot that says both — "she spins round to face it" after running — is where it ends up: the last thing said)
    const last = (re: RegExp): number => { let at = -1; for (const m of t.matchAll(new RegExp(re.source, "gi"))) at = m.index ?? at; return at; };
    const b = last(IT_BEHIND), a = last(IT_AHEAD);
    // (…"X floats behind it" is the creature's own back, never read as behind the people)
    if (b >= 0 || a >= 0) side = b > a ? "behind" : "ahead";
    const seen = people.filter((x) => has(t, x.i)).map((x) => tag(x.i));
    // (only of people who RUN: it stands suddenly behind two who crouch still, she screams — she does turn to it)
    const runs = /\b(?:run|runs|running|sprint\w*|flee\w*|rac(?:e|es|ing)|bolt\w*|hurr(?:y|ies|ying)|dash\w*|chas(?:e|es|ing)|pursu\w*)\b/i.test(t);
    if (side !== "behind" || !runs) t = whole;
    if (side === "behind" && !runs) return t;
    if (!side || !has(t, it) || !seen.length || /Static locked camera/.test(t)) return t;
    const who = seen.length === 1 ? seen[0] : `${seen.slice(0, -1).join(", ")} and ${seen[seen.length - 1]}`, T = tag(it), is = seen.length === 1 ? "is" : "are";
    return side === "behind"
      ? `${itAfterThem(t, T).replace(/\s*$/, "")} ${T} stays BEHIND ${who}: ${who} ${is} nearer to the camera and ${seen.length === 1 ? "runs" : "run"} away from it, toward the camera.`
      : `${t.replace(/\s*$/, "")} ${T} is IN FRONT of ${who}, who ${seen.length === 1 ? "faces" : "face"} it and only ${seen.length === 1 ? "moves" : "move"} away from it, never toward it.`;
  });
}

/** A SCENE OPENS WITH EVERYBODY ALREADY IN IT (12-23 — the owner, of the second Ali and Sara: "that film literally makes zero sense"). A take that went on
 *  from nothing opened on its EMPTY place: the children ran in from behind the camera, so toward the ghost, and the ghost faded in out of the air —
 *  in both scenes. The first frame is drawn now: the place, with who its first shot shows standing where the shot puts them. Tried on those two
 *  scenes first: right at once, faces, clothes and sides. Null: a shot with nobody in it, or one that is meant to begin without them.
 *  LEAN_OPEN_FRAME=off: the empty place, as before. */
export function openingAsk(call: Pick<LeanCall, "elements" | "shots" | "where">, visual: string, env: Env = process.env): { ask: string; who: Array<{ id: string; name: string; look: string; creature: boolean }> } | null {
  const first = call.shots[0];
  if (env.LEAN_OPEN_FRAME === "off" || !first || first.sight) return null;
  const said = String(first.plain !== undefined ? first.plain : first.prompt || "");
  if (/Static locked camera|\bthe light here is DEAD\b/i.test(said)) return null;
  const here = call.elements.map((p, i) => ({ p, i })).filter((x) => new RegExp(`@Element${x.i + 1}(?!\\d)`).test(said));
  if (!here.some((x) => !x.p.creature)) return null;
  // (somebody who comes IN during the shot — "the door opens and MARY steps in" — is not standing there at its first frame)
  const comes = (name: string): boolean => new RegExp(`${escapeRe(nameToken(name))}[^.]{0,40}\\b(?:enters?|walks? in|steps? in(?:to|side)?|comes? in(?:to|side)?|bursts? in|appears?|emerges?|rises?|slides? in|crawls? out)\\b`, "i").test(visual) && !/\bburst(?:s|ing)? into\b/i.test(visual);
  const who = here.filter((x) => !comes(x.p.name));
  if (!who.some((x) => !x.p.creature)) return null;
  const noted = sideNotes(call, [said], env)[0], it = who.find((x) => x.p.creature), people = who.filter((x) => !x.p.creature).map((x) => x.p.name);
  const list = people.length > 1 ? `${people.slice(0, -1).join(", ")} and ${people[people.length - 1]}` : people[0];
  const side = it && / stays BEHIND /.test(noted) ? ` ${it.p.name} is behind ${list}: farther from the camera, smaller, farther back in the place. ${list} ${people.length > 1 ? "run" : "runs"} away from it, seen from the front, ${people.length > 1 ? "their faces and chests" : "face and chest"} toward us.`
    : it && / is IN FRONT of /.test(noted) ? ` ${it.p.name} is in front of ${list}, who ${people.length > 1 ? "face" : "faces"} it.` : "";
  return {
    who: who.map((x) => ({ id: x.p.id, name: x.p.name, look: oneLine(String(x.p.look || "")), creature: !!x.p.creature })),
    ask: [
      "The FIRST FRAME of a film shot: a photoreal live-action film still. Picture 1 is the place: keep it exactly, the same camera, the same light and everything in it.",
      `${who.map((x, k) => `Picture ${k + 2} is ${x.p.name}${x.p.look ? `, ${oneLine(x.p.look).replace(/[()]/g, "")}` : ""}.`).join(" ")} Each keeps their own face, hair and body from their picture${who.some((x) => !x.p.creature && x.p.look) ? "; and wears exactly the clothes in their own picture, the same garments in the same colours, unless other clothes are said here" : ""}. How each stands is THE SHOT's, never their picture's: exactly two arms and two hands each, doing what the shot says, no second pair at their sides.`,
      `THE SHOT: ${oneLine(visual).replace(/["“”][^"“”]*["“”]/g, "").replace(/^(?:wide|medium|close(?: on [^:]+)?|low angle|two[- ]shot)\s*:\s*/i, "")}${side}`,
      "It shows the moment the shot BEGINS. Everybody named is already in the picture, in the middle of doing it, solid and real, lit by the place's own light, the right size for where they are, whole, each of them once. A frightened face is frightened, never smiling. Nobody is posed and nobody looks at the camera. No writing.",
    ].join(" "),
  };
}

/** WHERE A FILM IS SET WHEN ITS IDEA DOES NOT SAY (12-23: told in Urdu, Ali and Sara ran down an English street to a German Christmas market): where its
 *  language is lived in, said in every place's own name. A language of many countries is left to the writer. */
const HOME: Readonly<Record<string, string>> = { ur: "Pakistan", hi: "India", zh: "China" };
export function placedAtHome<T extends { where?: string }>(scenes: ReadonlyArray<T>, lang: string | null | undefined, idea: string): T[] {
  const home = HOME[String(lang || "")], named = /\b(?:in|at|of|near|from|to)\s+(?:the\s+)?[A-Z][a-z]{2,}/.test(idea) || Object.values(HOME).some((c) => idea.includes(c));
  if (!home || named || process.env.LEAN_HOME === "off") return [...scenes];
  return scenes.map((x) => { const w = String(x.where || ""), at = w.indexOf(":"); return !w || new RegExp(`${home}|Lahore|Karachi|Delhi|Mumbai|Beijing`, "i").test(w) ? x : { ...x, where: at > 0 ? `${w.slice(0, at)} in ${home}${w.slice(at)}` : `${w.replace(/[.\s]+$/, "")}, in ${home}` }; });
}

/** IS THE PLACE FULL OF PEOPLE? (12-23, a tester's Ali and Sara: "they burst into the crowded, noisy market filled with people and lights. Confused by
 *  the … big crowd, the ghost vanished" — and the market was filmed empty, because every place was drawn empty and every take was told nobody else is
 *  ever seen.) Said by the place or by the shot, and never when it says the opposite. */
const CROWD = /\b(?:crowd(?:s|ed)?|packed|bustling|thronged|teeming|full of (?:people|shoppers|guests|customers|children|students|passengers|dancers|fans)|filled with (?:people|shoppers|guests|customers|children|students|passengers)|busy (?:\w+ )?(?:market|street|bazaar|station|restaurant|cafe|café|bar|mall|shop|square|airport|platform|classroom|playground|beach|party|hall|kitchen)|many (?:people|shoppers|guests|customers|strangers)|audience|shoppers|onlookers|wedding guests|party guests)\b/i;
const NO_CROWD = /\b(?:empty|deserted|abandoned|closed|no (?:people|one|crowd)|nobody)\b/i;
// (the shots' words can say it is full, and only the PLACE's own can say it is empty: a take's text is full of "Nobody speaks.")
export const isCrowded = (where: string, shots = ""): boolean => process.env.LEAN_CROWDS !== "off" && CROWD.test(`${where} ${shots}`) && !NO_CROWD.test(String(where).replace(/\bempty (?:cup|glass|plate|box|bag|crate|chair)s?\b/gi, ""));
export function emptyPlaceVisual(where: string, light?: "night" | "day" | "", /** its shots speak of a crowd there */ crowd = false): string {
  const w = String(where || "").replace(/\b(?:labell?ed|marked|lettered)\b/gi, "plain").trim().replace(/[.\s]+$/, "");
  const label = w.split(/[,:—-]/)[0] || "";
  const stairs = /\b(?:stairs?|staircase|stairwell|steps)\b/i.test(label);
  const oneBulb = /\bbulb\b/i.test(w);
  const living = /\b(?:living room|lounge|family room|den|bedroom|kitchen|dining)\b/i.test(label);
  // (A PLACE BY DAY IS LIT BY DAY — "Joan Already Knows", 2026-12-23: "bright morning light" and, in the same breath, "lit only by its
  //  own lamps … Evening, the lamps on and warm" — words written for a horror's basement, said to every home. It was filmed at night.)
  const byDay = (lightIn(w) || light) === "day";
  const lampsOn = byDay ? "Daytime: daylight comes in through the windows and lights the room, the sky outside is bright, the lamps are off." : "Evening, the lamps on and warm.";
  if (process.env.LEAN_PLACE_ORDER !== "off" && wholeShots()) {
    const home = homeRoom(where);
    const said = stairs || !home ? w : w.replace(/\b(?:plain,?\s+)?(?:clean|tidy|neat|spotless|pristine|immaculate|modern|minimal(?:ist)?|sterile|white-walled)\b,?\s*/gi, process.env.LEAN_ROOM_LIVED === "off" ? "$&" : "").replace(/\b(?:rows?|walls?|shelves|shelving|racks?|stacks?) of (?:plain |plastic |storage |identical )*(?:bins|boxes|totes|crates)\b/gi, "one old shelf with a few mismatched cardboard boxes").replace(/\b(metal|wooden|steel) one old shelf\b/gi, "one old $1 shelf");
    return [
      `${said}.`,
      crowd || isCrowded(w) ? "It is full of people: many different ordinary local people, men, women and children, small in the background and at the sides, busy with their own business, nobody posing, nobody looking at the camera. The middle of the foreground is clear, with nobody close to us." : "Nobody in the picture: the place is empty of people.",
      `It is ${byDay ? placeHint(where).replace(/lit only by its own (?:lamps|lights)/, "lit by the daylight") : placeHint(where)}.`,
      stairs
        ? (/\b(?:basement|cellar|down)\b/i.test(w)
          ? "The picture IS the staircase, seen from the TOP looking DOWN: one straight flight of plain wooden steps between two painted walls, going down to a concrete basement floor we can see at the bottom; a wooden handrail on the right."
          : "The picture IS the staircase: one straight flight of plain wooden steps between two painted walls, seen from the bottom looking up to an open door at the top.")
        : home && process.env.LEAN_ROOM_SQUARE !== "off" ? "One ordinary room with a normal low ceiling, its back wall and side walls in the picture — not a corridor or a passage. Its things are few, mismatched and a little untidy, the way a family leaves them." : "",
      oneBulb ? "The only light is one bare bulb hanging on its cord, switched on; the far corners are in shadow." : "",
      home && living ? lampsOn : "",
      timeSentence(w, light),
      "No clock. No readable writing anywhere.",
    ].filter(Boolean).join(" ");
  }
  return [
    `${stairs ? w : w.replace(/\b(?:plain,?\s+)?(?:clean|tidy|neat|spotless|pristine|immaculate|modern|minimal(?:ist)?|sterile|white-walled)\b,?\s*/gi, process.env.LEAN_ROOM_LIVED === "off" ? "    `${stairs ? w : w.replace(" : "").replace(/\b(?:rows?|walls?|shelves|shelving|racks?|stacks?) of (?:plain |plastic |storage |identical )*(?:bins|boxes|totes|crates)\b/gi, "one old shelf with a few mismatched cardboard boxes").replace(/\b(metal|wooden|steel) one old shelf\b/gi, "one old $1 shelf")}.`,
    "The place EMPTY — nobody in it, no people at all, no figures in the distance. No clock anywhere.",
    ...(stairs || process.env.LEAN_ROOM_SQUARE === "off" ? [] : ["ONE ordinary room, about as wide as it is deep, with a normal low ceiling: the back wall and both side walls are in the picture. Not a corridor, hallway, tunnel or passage; no long dark opening leading away."]),
    "Nothing written anywhere: no labels, tags, stickers, signs or lettering on any box, bin or wall.",
    stairs
      ? (/\b(?:basement|cellar|down)\b/i.test(w)
        ? "The picture IS the staircase, seen from the TOP looking DOWN: one straight flight of plain wooden steps between two painted walls, going down away from us to a concrete basement floor we can see at the bottom, lit by the basement light; every step sharp and in focus, a wooden handrail on the right; we stand at the open door at the top."
        : "The picture IS the staircase: one straight flight of plain wooden steps between two painted walls, seen from the bottom looking up to an open door at the top, light coming down from that door.")
      : "The things in it are few, mismatched and a little untidy, the way a family leaves them — different sizes, colours and ages; never rows or walls of identical bins, boxes or shelving.",
    oneBulb ? "The ONLY light in this room is one bare bulb hanging on its cord from the ceiling, switched on: no other ceiling fixture, no second lamp, no window. It lights the middle of the room; the walls dim away from it and the far corners are in deep shadow." : "",
    living ? lampsOn : "",
    timeSentence(w, light),
  ].filter(Boolean).join(" ");
}

/** THE WORDS FIT THE PICTURE (12-20, "Level Five, Row Ten (3)"): the look at the frame a take starts on gives small changes —
 *  {from, to} — for words that put someone beside a thing that is not beside them there. Each is applied only when it is safe:
 *  its words are in the shot exactly once and outside every quoted line, it is short, and it names nobody new (no @Element tag
 *  the words it replaces did not have) and puts no new quote in. At most three. Anything else is dropped. */
export function applyFitChanges(text: string, changes: ReadonlyArray<{ from?: unknown; to?: unknown }> | null | undefined): { text: string; applied: Array<{ from: string; to: string }> } {
  let out = String(text || "");
  const applied: Array<{ from: string; to: string }> = [];
  const tagsOf = (s: string) => new Set(s.match(/@Element\d+/g) || []);
  for (const c of (changes || []).slice(0, 3)) {
    const from = typeof c?.from === "string" ? c.from.trim() : "";
    const to = typeof c?.to === "string" ? c.to.trim() : "";
    if (!from || from.length > 140 || to.length > 140 || from === to || /["“”]/.test(from + to)) continue;
    const at = out.indexOf(from);
    if (at < 0 || out.indexOf(from, at + 1) >= 0) continue;
    // (never inside a quoted line: an even number of quote marks before it)
    if (((out.slice(0, at).match(/["“”]/g) || []).length) % 2 === 1) continue;
    const had = tagsOf(from);
    if ([...tagsOf(to)].some((t) => !had.has(t))) continue;
    out = out.slice(0, at) + to + out.slice(at + from.length);
    applied.push({ from, to });
  }
  return { text: out, applied };
}

/* ---- SEEDANCE 2.5 ON THE LEAN PATH (2026-12-20) ---------------------------------------------------------------------------
 * The owner: "we need the acted to be setup similarly to our Kling. Run max allotted seconds per clip and join them for
 * continuiety". The same script, the same take text (guidePrompt), the same chain of takes, each as long as one Seedance call
 * may run (30 s). What differs is only what fal's bytedance/seedance-2.5/reference-to-video takes (its schema, 2026-12-20):
 *  · pictures only — image_urls, up to 30 — named in the words as @Image1, @Image2, …; no elements, no bound voices;
 *  · no first-frame field: picture 1 is the take's opening picture (the board's, or the take before's last frame), and the
 *    words say so — the take opens exactly on it and goes on from it;
 *  · each person: their portrait and up to two more views, named once ("@Image2 is DANIEL; @Image3 and @Image4 are more
 *    views of him"), then called by their first picture everywhere Kling's words say @ElementN;
 *  · duration a string, its own sound (generate_audio), and its last frame handed back (return_last_frame). */
export const SEEDANCE_PICTURES_MAX = 30;
export function seedanceRequestBody(call: LeanCall, o: { placeImage: string; startImage?: string; filesFor: (id: string) => { frontalImage: string; referenceImages: string[] }; aspect: string; engine: LeanEngine; genre?: string | null }): Record<string, unknown> {
  const pictures: string[] = [o.placeImage];
  const roles: string[] = [];
  const tagOf = new Map<number, string>();
  call.elements.forEach((p, k) => {
    const f = o.filesFor(p.id);
    const views = [f.frontalImage, ...f.referenceImages.filter(Boolean).slice(0, 2)].filter(Boolean);
    const room = SEEDANCE_PICTURES_MAX - pictures.length;
    const mine = views.slice(0, Math.max(0, room));
    if (!mine.length) return;
    const first = pictures.length + 1;
    pictures.push(...mine);
    tagOf.set(k + 1, `@Image${first}`);
    if (mine.length > 1) roles.push(`${mine.slice(1).map((_, j) => `@Image${first + 1 + j}`).join(" and ")} ${mine.length > 2 ? "are" : "is"} more views of the same person as @Image${first}.`);
  });
  const words = guidePrompt(call, o.genre).replace(/@Element(\d+)/g, (m, n) => tagOf.get(Number(n)) || m);
  const opening = "@Image1 is the opening picture: the take begins exactly on it — the same room, the same people in the same places, the same light — and goes on from it.";
  return {
    prompt: [opening, ...roles, words].join("\n"),
    image_urls: pictures,
    duration: String(Math.max(4, Math.min(30, Math.round(call.seconds)))),
    resolution: o.engine.resolution,
    aspect_ratio: o.aspect,
    generate_audio: true,
    return_last_frame: true,
  };
}

/* ---- WAN 3.0 ON THE LEAN PATH (2026-12-22) — Seedance's shape in Wan's own words: "Image 1", never "@Image1"; and the cast's own
 * voices, a short sample each (public/cast-elements/<id>/voice-short.mp3, under five seconds: three fit Wan's fifteen). All of a
 * take's speakers have a sample or none does — one with and one without, and Wan lends the sample to both. */
export const WAN_PICTURES_MAX = 10;
export const WAN_VOICES_MAX = 3;
/** THE THING A FILM KEEPS COMING BACK TO ("Static in the Kitchen", 2026-12-23: a small white baby monitor on the table was a television by
 *  the last scene — each take is filmed on its own, and drew its own). What a shot goes CLOSE on, by its fullest name, when two takes or
 *  more speak of it: never a person, a part of one, or a thing they wear. Two at most. */
const NOT_A_THING = /^(?:hands?|face|eyes?|mouth|fingers?|feet|foot|lips|head|back|shoulders?|arms?|knuckles|door|doorway|window|hallway|corridor|stairs?|staircase|floor|wall|table|counter|sleeve|coat|jacket|dress|shoes?|man|woman|figure|creature|room|screen|speaker|light|lights)$/i;
export function recurringThings(calls: ReadonlyArray<Pick<LeanCall, "shots">>): string[] {
  const words = calls.map((c) => c.shots.map((s) => String(s.plain || s.prompt || "")).join(" ").toLowerCase());
  const found = new Map<string, string>();
  for (const w of words) for (const m of w.matchAll(/\bclose(?:-?up)? (?:shot )?(?:of|on) (?:the|a|an) ((?:[a-z][a-z-]*'?s? ){0,3}?[a-z][a-z-]*)(?:'s\b| (?:on|in|at|as|and|with|by|speaker|screen|lying|sitting|standing)\b|[.,;:])/g)) {
    const name = m[1].replace(/\b(?:small|little|old|dark|open)\s+/g, "").replace(/'s$/, "").trim(), head = name.split(" ").pop() || "";
    if (head.length < 3 || NOT_A_THING.test(head)) continue;
    if (words.filter((x) => new RegExp(`\\b${head}\\b`).test(x)).length < 2) continue;
    if (name.length > (found.get(head) || "").length) found.set(head, name);
  }
  return [...found.values()].slice(0, 2);
}
/** its one picture, taken from the room it stands in */
export const thingAsk = (name: string): string => `A clear photograph of the ${name} in picture 1: the very same one, the same shape, size, colour and markings, standing where it stands, filling most of the picture, with a little of what is around it so its real size can be seen. Switched off or blank if it has a screen. Nobody in the picture. If it is not in picture 1, one ordinary ${name} that belongs in that room. A real photograph.`;
/** The ask that puts an actor's portrait in the film's clothes. */
export const wanDressAsk = (look: string): string => `Keep this photograph exactly: the same person, the same face, hair, skin, pose and framing, the same light and plain background. Change ONLY the clothes: they are now ${oneLine(look).replace(/[()]/g, "")}. Anything worn below the waist is out of the picture. A real photograph, no text.`;
/** what a script says, for knowing whether it is still the one its film text was written for */
export const scriptPrint = (scenes: ReadonlyArray<{ visual?: string; caption?: string }>): string => { let h = 5381; for (const c of scenes.map((s) => `${oneLine(String(s?.visual || ""))}|${oneLine(String(s?.caption || ""))}`).join("\n")) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0; return h.toString(36); };
/** THE WRITER'S OWN PROMPT, kept only when it says every line of the script; null: the shots are told in order instead */
export function filmIn(v: unknown, scenes: ReadonlyArray<{ visual?: string; caption?: string }>): { text: string; of: string } | null {
  const text = String(typeof v === "string" ? v : "").replace(/[ \t]+/g, " ").trim(), plain = (x: string): string => x.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  if (text.length < 120 || text.length > 5600 || /@(?:Element|Image)/.test(text)) return null;
  const all = ` ${plain(text)} `;
  return scenes.every((s) => turnsOf(s?.caption).every((t) => all.includes(` ${plain(t.line)} `))) ? { text, of: scriptPrint(scenes) } : null;
}
/** the second its last shot ends ("Shot 8 [27-30s]"), when it gives its times: 0 when it does not */
export const storyEnd = (story: string | undefined): number => Math.max(0, ...[...String(story || "").matchAll(/\[?\(?\s*(?:\d+:)?\d+(?:\.\d+)?\s*s?\s*[-–]\s*(?:0*0:)?(\d+(?:\.\d+)?)\s*s?\s*[\])]/g)].map((m) => Number(m[1])).filter((n) => n <= 30));
const filmSeconds = (call: Pick<LeanCall, "story" | "seconds">): number => { const end = storyEnd(call.story); return Math.max(3, Math.min(30, Math.round(end && Math.abs(end - call.seconds) <= 4 ? end : call.seconds))); };
/** …and it is still this script's (a shot or a line changed since: null, and the shots are told in order) */
export const filmTold = (t: { film?: unknown; scenes?: ReadonlyArray<{ visual?: string; caption?: string }> } | null | undefined): string => { const f = t?.film as { text?: unknown; of?: unknown } | undefined; return f && typeof f.text === "string" && f.of === scriptPrint(t?.scenes || []) ? f.text : ""; };
/** THE STORY, TOLD PLAINLY (the owner, 12-23, of Wan given one paragraph and four lines: "that wan looks pretty good … the rest pretty fire"): what
 *  happens, in order, in ordinary sentences with the lines where they are said. No clock, no camera list, no rules shot by shot. */
export function plainStory(call: Pick<LeanCall, "shots" | "elements" | "where">): string {
  const name = (t: string): string => t.replace(/@Element(\d+)/g, (m, n) => { const p = call.elements[Number(n) - 1]; return p ? p.full || p.name : m; });
  const at = placeSaid(call.where);
  return [`It happens here: ${at}.`, ...call.shots.map((s) => {
    const t = String(s.plain !== undefined ? s.plain : s.prompt || "").replace(ONCE_SAID, "").replace(/\s*(?:Whoever [^.]*? turns? to face @Element\d+[^.]*|@Element\d+ (?:is really there|stays hidden) [^.]*)\./gi, "").replace(/\s*(?:The camera creeps slowly in|Nobody speaks|Only [^.]*? (?:is|are) in this shot|Nobody is in this shot|Nobody else is seen)\./g, "")
      .replace(/^\s*(?:extreme\s+|tight\s+|big\s+)?(?:wide|medium|close(?:-?up)?|two[- ]shot|low angle|high angle)(?:\s+shot)?\s*:\s*/i, "").replace(/^\s*(?:extreme\s+|tight\s+)?close(?:-?up)? on /i, "We are close on ").trim();
    return `${s.newPlace ? `Now they are here: ${s.newPlace}. ` : ""}${name(t)}`;
  })].filter(Boolean).join("\n");
}
/** one take that is the whole film, on Wan: who is in which picture, the story, nothing else (WAN_STORY=off: the long form, as before) */
/** OUR WORDS ARE FILMED, NOT WAN'S OWN VERSION OF THEM (12-24): fal's Wan 3.0 rewrites every prompt before it films it, unless told not to (enable_prompt_expansion,
 *  true by default). Filmed both ways from one seed, the same script: as written, MEI kept the keys and the cuts fell a third of a second from their times; rewritten, OMAR
 *  walked off with them. The owner, shown both: "Yes". WAN_EXPAND=on: rewritten, as before. */
export const wanAsWritten = (env: Env = procEnv()): { enable_prompt_expansion?: false } => (env.WAN_EXPAND === "on" ? {} : { enable_prompt_expansion: false });
function wanStoryBody(call: LeanCall, o: Parameters<typeof wanRequestBody>[1]): Record<string, unknown> | null {
  const pictures: string[] = [], roles: string[] = [];
  // (WHAT THE MAKER WAS SHOWN IS WHAT IS FILMED — 12-23: the storyboard's picture opens it, and each later place is the storyboard's too)
  if (call.onBoard && o.placeImage) { pictures.push(o.placeImage); roles.push("The film opens on Image 1, exactly as it is: the same place, light, people and clothes."); }
  const speakers = call.elements.filter((p) => call.voiced.includes(p.name)), samples = speakers.map((p) => String(o.sampleFor?.(p.id) || ""));
  const heard = speakers.length > 0 && speakers.length <= WAN_VOICES_MAX && samples.every(Boolean);
  for (const p of call.elements) {
    const f = o.filesFor(p.id); if (!f.frontalImage || pictures.length >= WAN_PICTURES_MAX) return null;
    pictures.push(f.frontalImage);
    const who = p.full || p.name, v = heard ? speakers.indexOf(p) : -1, look = p.look ? oneLine(p.look).replace(/[()]/g, "").replace(/[.\s]+$/, "") : "";
    roles.push(`${who} is ${p.creature ? "the creature" : "the person"} in Image ${pictures.length}${look && !p.creature ? `: ${look}, all through` : ""}.${v >= 0 ? ` ${who} speaks in the voice of Audio ${v + 1}.` : ""}`);
  }
  for (const b of call.boards || []) if (pictures.length < WAN_PICTURES_MAX) { pictures.push(b.image); roles.push(`Image ${pictures.length} is how ${b.place.split(",")[0].trim()} looks as they reach it: the same place, and the same people, never more of them. They get there only as the shots say.`); }
  for (const t of o.things || []) if (pictures.length < WAN_PICTURES_MAX) { pictures.push(t.image); roles.push(`The ${t.name} is the one in Image ${pictures.length}.`); }
  return {
    prompt: [roles.join(" "), call.story || plainStory(call), "A real, photographed film. Only the lines in quotes are spoken, each by the one named. No music, no text on screen."].join("\n"),
    reference_image_urls: pictures, ...(heard ? { reference_audio_urls: samples } : {}),
    duration: filmSeconds(call), resolution: o.engine.resolution, aspect_ratio: o.aspect, audio: true, ...wanAsWritten(),
  };
}
export function wanRequestBody(call: LeanCall, o: { placeImage: string; filesFor: (id: string) => { frontalImage: string; referenceImages: string[]; /** already drawn in the film's clothes */ dressed?: boolean }; /** the things the film keeps coming back to, each with its one picture */ things?: ReadonlyArray<{ name: string; image: string }>; sampleFor?: (id: string) => string; aspect: string; engine: LeanEngine; genre?: string | null }): Record<string, unknown> {
  if (call.whole && call.elements.length && process.env.WAN_STORY !== "off") { const b = wanStoryBody(call, o); if (b) return b; }
  const pictures: string[] = [o.placeImage];
  const roles: string[] = [], tagOf = new Map<number, string>();
  const each = Math.max(1, Math.min(3, Math.floor((WAN_PICTURES_MAX - 1) / Math.max(1, call.elements.length))));
  const speakers = call.elements.filter((p) => call.voiced.includes(p.name));
  const samples = speakers.map((p) => String(o.sampleFor?.(p.id) || ""));
  const heard = speakers.length > 0 && speakers.length <= WAN_VOICES_MAX && samples.every(Boolean);
  call.elements.forEach((p, k) => {
    const f = o.filesFor(p.id);
    const mine = [f.frontalImage, ...f.referenceImages].filter(Boolean).slice(0, each).slice(0, Math.max(0, WAN_PICTURES_MAX - pictures.length));
    if (!mine.length) return;
    const first = pictures.length + 1;
    pictures.push(...mine);
    tagOf.set(k + 1, `Image ${first}`);
    const more = mine.slice(1).map((_, m) => `Image ${first + 1 + m}`);
    const v = heard ? speakers.indexOf(p) : -1;
    // (THE PORTRAIT IS A FACE, NEVER A COSTUME — the first whole film on Wan, "First Dollar, Framed": in every close-up they wore the
    //  T-shirts of their portraits, in every wide the script's clothes. So the picture is said to be the face alone, the clothes are
    //  said outright, and the shots call people by NAME, which points at no picture.)
    const wear = p.creature ? "" : p.look ? ` In every shot, close or wide, ${p.name} is ${oneLine(p.look).replace(/[()]/g, "")}: the same clothes from the first second to the last.` : ` In every shot, close or wide, ${p.name} wears the same clothes as in Image 1.`;
    roles.push(`${p.creature ? `Image ${first} is ${p.name}` : f.dressed ? `Image ${first} is ${p.name}, in the clothes they wear all through` : `Image ${first} shows ${p.name}'s face and hair only: never the clothes in it`}${more.length ? `; ${more.join(" and ")} ${more.length > 1 ? "are more views" : "is another view"} of the same one` : ""}.${wear}${v >= 0 ? ` ${p.name} speaks every line in the voice timbre of Audio ${v + 1}.` : ""}`);
  });
  const text = call.shots.map((s) => String(s.plain || s.prompt || "")).join(" ").toLowerCase();
  for (const t of o.things || []) {
    if (pictures.length >= WAN_PICTURES_MAX || !new RegExp(`\\b${t.name.split(" ").pop()}\\b`).test(text)) continue;
    pictures.push(t.image);
    roles.push(`Image ${pictures.length} is the ${t.name}: whenever it is seen it is this very one, the same size, shape and colour, never a bigger or another one.`);
  }
  const words = guidePrompt(call, o.genre).replace(/^WHO: .*? (Nobody else is seen\.|Around and behind them the place is full of other people[^\n]*)/, "$1").replace(/@Element(\d+)/g, (m, n) => (tagOf.has(Number(n)) ? call.elements[Number(n) - 1].name : m)).replace(/@Image1\b/g, "Image 1");
  const opening = "Image 1 is the opening picture: the take begins exactly on it — the same room, the same people in the same places, the same light — and goes on from it.";
  return {
    prompt: [opening, ...roles, words].join("\n"),
    reference_image_urls: pictures,
    ...(heard ? { reference_audio_urls: samples } : {}),
    duration: Math.max(2, Math.min(30, Math.round(call.seconds))),
    resolution: o.engine.resolution,
    aspect_ratio: o.aspect,
    audio: true, ...wanAsWritten(),
  };
}
