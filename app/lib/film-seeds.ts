/* THE BOARD'S SEEDS — an acted film's REAL opening picture of each place, drawn before Generate, and the film shot from
 * exactly those (2026-12-02). The owner: "Remove the scribble bullshit" … "It needs to use the actual scene seeds" … "You
 * can also manually review the scene seeds and view what the editor is writing live before it generates a video".
 *
 * After Start, a seed job (DRAW_FILM_SEEDS, its own lane — job-lanes.ts) runs the film engine's OWN steps up to each place's
 * picture (film-dialogue.server.ts → generateTestMovie with `seedsOnly`: the same looks, wardrobe, figure, staging and
 * masterFor / soloMasterFor a render runs — never a second copy of them) and stops there. Each place's picture lands on
 * the job's row as it is drawn; the board shows it in the sheet's picture slot. Generate hands the film the seed job's id
 * (`seedsFrom`); when the film starts the worker stops the seed job, waits for a place in flight, and copies the seeds
 * into the film's own checkpoints (job-queue.server.ts → takeBoardSeeds) — so the render never draws them again, a
 * restart keeps them, and a seed whose place changed since it was drawn is dropped and drawn again by the render
 * (film-dialogue.server.ts → placeFor). FILM_BOARD_SEEDS=off: nothing is drawn, nothing is copied, the board is the
 * plain sheet and Generate renders exactly as before.
 *
 * PURE: no database, no node modules, nothing from React. The page, the action, the worker and the engine all import it,
 * so each side reads a seed the same way.
 *
 * EXPORTS
 *   the switch      filmBoardSeedsOn(env?)                       — FILM_BOARD_SEEDS (default on; "off" = none of this)
 *                   seedsAllowedFor(template, filmMode?)          — an acted film only: never told, sung or lip-synced
 *   the job         SEED_JOB = "DRAW_FILM_SEEDS"; SEED_INTENTS { draw: "drawFilmSeeds", state: "filmSeedsState" }
 *                   SeedJobFields                                 — what the seed job's payload carries beside the film's
 *                   FilmSeedFields { seedsFrom, boardPrint }      — what Generate's action adds to the FILM's payload
 *                   SEED_KEYS                                     — the checkpoints a seed job hands a film
 *   places          enginePlaceWheres(scenes, topic) · placeKeyOf(where) · placeKeys(scenes, topic) · placeOrder(keys)
 *                   — the ENGINE's place rule exactly (film-dialogue: whereAt / locKeyAt): a sheet looks its seed up by
 *                   placeKeys(scenes, topic)[loc.firstIdx], never by the board's own `where`
 *   prints          seedHash(text) · speakersIn(caption)
 *                   placePrint(scenes, key, { topic, solo })       — a place's OWN words: stale when they change
 *                   filmPrintOf(get)                              — the whole film's inputs, read off the Generate form
 *                   seedBuild(env?)                               — the deploy (RENDER_GIT_COMMIT) + SEED_RECIPE + the picture switches
 *                   drawnAsPrint({...})                           — what the engine drew a place AS (engine only)
 *                   SeedPrint { words, drawn, solo? } · seedPrintsOf(json)
 *   state           FilmSeedsState · SeedPlace · seedsStateOf(payload, status, { buildNow, jobId, budgetLeft })
 *                   SheetSeed · sheetSeed({ state, scenes, topic, firstIdx, filmPrintNow, on }) — what one sheet shows
 *                   staleSeeds(state, scenes, topic, filmPrintNow) — the keys a "Redraw" would draw again
 *   budget          SEED_PLACES_A_DAY · SEED_REDRAWS_A_PLACE · SEED_JOBS_A_DAY · SEED_NO_LIMIT · seedPlacesUsed(rows) · seedPlacesLeft(rows, admin)
 *                   redrawsUsed(rows, root, key) · seedRootOf(payload, id)
 *                   rewordedPlaces(scenes, keys, basePrints, topic) — redraws that are not counted: the place's words changed
 *   the hand-over   seedsToTake(seedPayload, { filmPrint, build, onDisk, except? }) — the checkpoints a film (or a redraw)
 *                   takes from a seed job: only places that have a print, only /renders files that exist
 *   round 9         PlaceCheck · placeChecksOf(json) · placeDoubt(check) — the engine's verdict on a place's picture (3a) and
 *                   the board's doubt (3c, never the face read) · carriedAlong(masters, redraw, order) — the places a redraw
 *                   brings along (3d) · seedsSkipOf(raw) — the places Generate leaves out (3b, past the redraws)
 *
 * SERVER SIDE (job-queue.server.ts — the page's action calls these; it never reads or writes a seed job's row itself):
 *   queueFilmSeeds({ shopId, film, filmPrint, redraw?, seedsBase?, admin? })
 *       → { jobId, left } | { refused: "switch-off" | "format" | "base" | "budget" | "redraws", left? }
 *       `film` is the payload Generate's action would queue the film with (parsed exactly as for Generate — the series too);
 *       a whole board stops this shop's earlier boards; a redraw names its base and the engine place keys to draw again.
 *       Never the daily film cap (a board is not a film).
 *   filmSeedsState(jobId, shopId, admin?) → FilmSeedsState | null      — this shop's own seed job only
 *   ownSeedJob(shopId, id) → boolean                                  — check Generate's `seedsFrom` before queuing the film
 *   (takeBoardSeeds — the worker's, when the film starts) */

import { nameTok } from "./character-prompts.ts";

/* ---- the switch ---------------------------------------------------------------------------------------------------- */

type Env = Record<string, string | undefined>;
const envOf = (env?: Env): Env => env ?? (typeof process !== "undefined" && process.env ? (process.env as Env) : {});

/** FILM_BOARD_SEEDS: on unless it says "off". Off: the board is the plain sheet, nothing is drawn or copied, and a film is
 *  rendered exactly as before. (The page has no process.env: its loader hands the answer down.) */
export function filmBoardSeedsOn(env?: Env): boolean {
  return String(envOf(env).FILM_BOARD_SEEDS ?? "").trim().toLowerCase() !== "off";
}

/** Which films get a board of seeds: an ACTED film — a dialogue template, never told by a narrator, never sung, never a
 *  lip-synced music video. (Kids Cartoon is an acted format: it gets seeds too, at the house's cost — said to the owner.) */
export function seedsAllowedFor(t: { dialogue?: boolean; sing?: boolean; sung?: boolean; lipSyncSinger?: boolean } | null | undefined, filmMode?: unknown): boolean {
  return !!t && !!t.dialogue && !t.sing && !t.sung && !t.lipSyncSinger && filmMode !== "narrated";
}

/* ---- the job ------------------------------------------------------------------------------------------------------- */

export const SEED_JOB = "DRAW_FILM_SEEDS" as const;
/** The page's two intents (both board intents: the loader never re-runs for them). */
export const SEED_INTENTS = { draw: "drawFilmSeeds", state: "filmSeedsState" } as const;

/** What a seed job's payload carries BESIDE the film's own fields (the ones Generate's action would enqueue a film with —
 *  the engine reads them exactly as it reads a film's). Written by queueFilmSeeds; the ck* keys by the engine. */
export type SeedJobFields = {
  /** how many places it set out to draw (the budget holds them while it waits) */
  seedPlaces: number;
  /** filmPrintOf(the Generate form) when it was asked for — a film takes its seeds only with the same print */
  filmPrint: string;
  /** seedBuild() when it was asked for — a new deploy makes every seed stale */
  seedBuild: string;
  /** a REDRAW: the seed job whose other places it keeps (copied when it STARTS, never when it is queued) */
  seedsBase?: string;
  /** …and the places it draws again (engine place keys) */
  redraw?: string[];
  /** the first seed job of this script (a redraw's chain) — redraws are counted per place against it */
  seedsRoot?: string;
  /** set by a newer board, or by the film when it starts: draw nothing more */
  seedsStop?: boolean;
  /** the place being drawn now ("" / absent: none) — the board's "Drawing this scene…" */
  seedsAt?: string;
  /** why nothing will be drawn: not a film of two to a place, no script, the switch, a plan */
  seedsNone?: SeedNone;
  /** JSON: the place keys THIS job drew (not copied) — what the budget counts */
  ckSeedDrawn?: string;
  /** ROUND 9 (3d — ACTED_ANCHOR_FACES): the places a redraw draws ALONG with its own — each one carried from a place being
   *  drawn again (carriedAlong). Drawn in the same job, counted against the day's places, never against their own redraws. */
  seedsAlong?: string[];
};
export type SeedNone = "not-two" | "no-script" | "switch-off" | "plan";

/** What a FILM's payload (GENERATE_VIDEO_AD) carries when it is made from a board. Generate's action writes the first two —
 *  `seedsFrom`: the seed job's id, only after ownSeedJob(shop, id) said it is this shop's, and only for an acted film (the
 *  hidden input is rendered only with an acted script — critique 19); `boardPrint`: filmPrintOf(the posted form). The worker
 *  copies the seeds when the film STARTS, only when boardPrint equals the seed job's filmPrint and the deploy is the same,
 *  and writes `seedsTaken` (never twice). No seedsFrom, or no boardPrint: the film draws every place itself, as before. */
export type FilmSeedFields = { seedsFrom?: string; boardPrint?: string; seedsTaken?: boolean; /** ROUND 9 (3b): places the member turned down after their redraws were used — never taken from the board; the film draws them itself (with ACTED_ANCHOR_FACES on, the places carried from them too). Parsed by seedsSkipOf. */ seedsSkip?: string[] };
/** THE PLACES GENERATE LEAVES OUT (FilmSeedFields.seedsSkip) from the form's hidden JSON: at most 24 engine place keys, each a
 *  string of 1–60 characters, once each; anything else is no list ([]). */
export function seedsSkipOf(raw: unknown): string[] {
  let v: unknown = raw;
  if (typeof v === "string") { try { v = JSON.parse(v); } catch { return []; } }
  if (!Array.isArray(v)) return [];
  return [...new Set(v.filter((k): k is string => typeof k === "string" && k.length > 0 && k.length <= 60))].slice(0, 24);
}

/** The checkpoints a seed job hands a film (and a redraw hands on): the place pictures, the cast's looks (with the story's
 *  wardrobe, the anime drawings and the hair read — so every later picture wears what the seeds wear), the figure's
 *  portrait, the calm heads, the faces the story invented (cut from the first place), each place's print — and (round 9)
 *  the engine's verdict on each place's picture (ckPlaceChecks: PlaceCheck), which travels with its place. */
export const SEED_KEYS = ["ckMasters", "ckSoloMasters", "ckCastLooks", "ckThreat", "ckCalmFaces", "ckFirstFaces", "ckSeedPrints", "ckPlaceChecks"] as const;
export type SeedKey = (typeof SEED_KEYS)[number];

/* ---- places: the engine's rule ------------------------------------------------------------------------------------- */

/** What the print reads of a shot (the page's Scene and the engine's FilmScene both fit). */
export type SeedScene = { visual?: string | null; caption?: string | null; where?: string | null; beat?: string | null; solo?: unknown; tone?: string | null; feel?: string | null };

/** Each shot's place in WORDS, as the engine has it (film-dialogue.server.ts → whereAt): its own `where`; with none, the
 *  shot before it's; the first shot with none: its whole visual, else the idea, else "a cinematic interior". (The board's
 *  own grouping — film-flow.ts → whereOf — differs when the first shot names no place: a sheet never keys by it.) */
export function enginePlaceWheres(scenes: ReadonlyArray<SeedScene> | null | undefined, topic?: string | null): string[] {
  const list = scenes || [];
  const out: string[] = [];
  for (let i = 0; i < list.length; i++) out[i] = (list[i]?.where || "").trim() || (i > 0 ? out[i - 1] : ((list[0]?.visual || topic || "a cinematic interior")));
  return out;
}
/** A place's key (film-dialogue.server.ts → locKeyAt): its words lower-cased, spaces collapsed, the first 60 characters. */
export function placeKeyOf(where: string | null | undefined): string {
  return String(where || "").toLowerCase().replace(/\s+/g, " ").trim().slice(0, 60) || "loc";
}
/** Every shot's place key. A sheet's seed: placeKeys(scenes, topic)[loc.firstIdx] — a moved sheet keeps its picture, and two
 *  sheets of the same place show the same one, as the film does. */
export function placeKeys(scenes: ReadonlyArray<SeedScene> | null | undefined, topic?: string | null): string[] {
  return enginePlaceWheres(scenes, topic).map(placeKeyOf);
}
/** The places in the order the film first comes to them (film-dialogue.server.ts → locOrder) — the order seeds are drawn in. */
export function placeOrder(keys: ReadonlyArray<string>): string[] {
  const out: string[] = [];
  for (const k of keys) if (!out.includes(k)) out.push(k);
  return out;
}

/* ---- prints -------------------------------------------------------------------------------------------------------- */

const norm = (v: unknown): string => (typeof v === "string" ? v : v == null ? "" : String(v)).replace(/\s+/g, " ").trim();

/** A short, stable fingerprint of some text (53 bits, hex). Not a secret — a print. */
export function seedHash(text: string): string {
  let h1 = 0xdeadbeef ^ 0;
  let h2 = 0x41c6ce57 ^ 0;
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, "0") + (h1 >>> 0).toString(16).padStart(8, "0");
}

/** Who speaks a line, by the engine's own labels (film-dialogue.server.ts → splitExchange: the SAME expression — one
 *  capitalised word and a colon; a label with no words after it is nobody). tests/film-seeds.test.ts pins the two alike. */
export const SPEAKER_LABEL = /(\p{Lu}[\p{L}'’-]{1,20})(?: \p{Lu}\.?)?:/gu;
export function speakersIn(caption: string | null | undefined): string[] {
  const c = (caption || "").replace(/\s+/g, " ").trim();
  if (!c) return [];
  const re = new RegExp(SPEAKER_LABEL.source, SPEAKER_LABEL.flags);
  const marks: Array<{ name: string; idx: number; end: number }> = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(c)) !== null) marks.push({ name: m[1], idx: m.index, end: re.lastIndex });
  const out: string[] = [];
  for (let k = 0; k < marks.length; k++) {
    const line = c.slice(marks[k].end, k + 1 < marks.length ? marks[k + 1].idx : c.length).trim();
    if (line) out.push(marks[k].name.trim());
  }
  return out;
}

/** The writer's wordless beats (acted-grammar.ts → BEATS) — the only part of a shot's `beat` a place's print reads. */
const WORDLESS_BEATS: readonly string[] = ["insert", "react", "hold", "move"];

/** A PLACE'S OWN WORDS, printed: where it is; for every shot set there, what is seen, whether it is a planned beat (an
 *  insert is never what the place is drawn from) and the writer's solo mark; WHO speaks there (the set of them — a tap that
 *  hands a line to the other of the two, or a director's note that rewrites the lines, changes nothing); whether it is the
 *  film's first place and whether it holds the film's last shot (the reveal's place is drawn with the two alone); and for a
 *  ONE-PERSON place, the first shot's feel and tone (its picture is drawn with that face). Not what is said, nor any other
 *  place, nor where the place stands in the order otherwise. "" for a key the script does not have. */
export function placePrint(scenes: ReadonlyArray<SeedScene> | null | undefined, key: string, o: { topic?: string | null; solo?: boolean } = {}): string {
  const list = scenes || [];
  const wheres = enginePlaceWheres(list, o.topic);
  const keys = wheres.map(placeKeyOf);
  const at = keys.map((k, j) => (k === key ? j : -1)).filter((j) => j >= 0);
  if (!at.length) return "";
  const first = at[0];
  const who = new Set<string>();
  // (each DIFFERENT shot once — "+ line", a close-up and a director's note's extra line copy the place's first shot, and
  //  a copy adds nothing that is seen; and of a shot's beat only the wordless beats — a spoken shot's camera plan, "two",
  //  "single" or "over", is how its line is filmed, never what the place's picture is drawn from. The review of 2026-12-02:
  //  the board's own edits faded the picture the member had reviewed, and the film drew it again.)
  const shots = [...new Set(at.map((j) => {
    const s = list[j] || {};
    for (const n of speakersIn(s.caption)) { const t = nameTok(n); if (t) who.add(t); }
    const solo = s.solo ? norm(typeof s.solo === "string" ? s.solo : "yes").toLowerCase() : "";
    const beat = norm(s.beat).toLowerCase();
    return `shot:${norm(s.visual)}¦${WORDLESS_BEATS.includes(beat) ? beat : ""}¦${solo}`;
  }))];
  const parts = [
    `where:${norm(wheres[first])}`,
    `first:${placeOrder(keys)[0] === key ? 1 : 0}`,
    `last:${keys[keys.length - 1] === key ? 1 : 0}`,
    `who:${[...who].sort().join("|")}`,
    ...shots,
    ...(o.solo ? [`feel:${norm(list[first]?.feel)}`, `tone:${norm(list[first]?.tone)}`] : []),
  ];
  return seedHash(parts.join("\n"));
}

/** The fields of the Generate form a film's pictures depend on (web.film.tsx — the same form the board's seeds are asked
 *  with, `new FormData(<the Generate form>)`). */
export const FILM_PRINT_FIELDS = ["template", "filmAspect", "filmOutfitMode", "filmTopic", "seriesFrom", "cast", "filmCast", "filmCastGenders", "approvedTreatment"] as const;

/** THE WHOLE FILM'S INPUTS, printed — read off the Generate form by NAME, so the page (its own form) and the action (the
 *  posted one) get the same answer: the format, the shape, the outfit switch, the idea, the series, every cast row's
 *  name, face, kind, look and role (never its voice: a voice is not in a picture), the picked cast, the cast's genders,
 *  and the script's cast lines, figure, title and whether it was written as things that happen. Not the scenes: each
 *  place is printed by itself (placePrint). The deploy is NOT in it — seedBuild is kept beside it. */
export function filmPrintOf(get: (name: string) => unknown): string {
  const str = (n: string): string => { const v = get(n); return typeof v === "string" ? v : ""; };
  const json = (n: string): unknown => { const s = str(n).trim(); if (!s) return null; try { return JSON.parse(s); } catch { return s; } };
  const rows = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
  const cast = rows(json("cast")).map((c) => {
    const r = (c && typeof c === "object" ? c : {}) as Record<string, unknown>;
    return [nameTok(norm(r.name)), norm(r.faceUrl), norm(r.kind), norm(r.look), norm(r.role)].join("~");
  });
  const picked = rows(json("filmCast")).map((c) => {
    const r = (c && typeof c === "object" ? c : { name: c }) as Record<string, unknown>;
    return [nameTok(norm(r.name)), norm(r.faceUrl ?? r.img ?? r.face), norm(r.kind), norm(r.look)].join("~");
  });
  const genders = rows(json("filmCastGenders")).map((g) => { const r = (g && typeof g === "object" ? g : {}) as Record<string, unknown>; return `${nameTok(norm(r.name))}:${norm(r.gender)}`; });
  const tr = json("approvedTreatment");
  const t = (tr && typeof tr === "object" ? tr : {}) as Record<string, unknown>;
  const lines = [
    `template:${norm(str("template"))}`,
    `aspect:${norm(str("filmAspect")) || "9:16"}`,
    `outfit:${norm(str("filmOutfitMode"))}`,
    `topic:${norm(str("filmTopic"))}`,
    `series:${norm(str("seriesFrom"))}`,
    `cast:${cast.join("|")}`,
    `picked:${picked.join("|")}`,
    `genders:${genders.join("|")}`,
    `castLines:${rows(t.cast).map(norm).join("|")}`,
    `figure:${norm(t.figure)}`,
    `title:${norm(t.title)}`,
    `events:${t.events ? 1 : 0}`,
  ];
  return seedHash(lines.join("\n"));
}

/** WHAT DRAWS A PLACE'S PICTURE, by version. Raise it when the place recipe changes in a way a deploy's commit would not
 *  say (it always would on Render); a seed of another recipe is stale. */
export const SEED_RECIPE = "1";
/** The engine's picture switches (ACTED_*, ANIME_*, STORY_*, CAST_*): read when a picture is drawn, and changed on Render
 *  by a restart on the SAME commit — so they are part of the build a seed was drawn on. */
export const SEED_SWITCHES = /^(ACTED_|ANIME_|STORY_|CAST_)/;
/** …but never one that no place's picture reads (THE OVERFIT AUDIT, 2026-12-06 — §4.7, the owner: "millions of films made with all
 *  realms of generations and requests"): turning the take look, a voice switch, the breath or the poster on or off marked EVERY
 *  saved board stale ("Redraw all") though not one place picture would come out different. The voice, the trim, the line's pace,
 *  the writer's cast words, the poster and the story's motion are left out of the print. (Keying boards on SEED_RECIPE instead of
 *  the commit — so a deploy that does not touch places stops staling them — is left for later.)
 *  (…and the two switches the audit itself added — its review, 2026-12-06: ACTED_HORROR_LIGHT is read only by a spoken line's own
 *  still, voice and clip (acted-grammar.ts → horrorLight), ACTED_PLAN_ENDS_HELD only by the writer's plan (film-engine.server.ts).
 *  Turning either "on" — the documented way back to round 13 — would have staled every saved board, the very fault of §4.7.) */
export const SEED_SWITCHES_NOT_PICTURE: ReadonlySet<string> = new Set([
  "ACTED_SLOW_LINES", "ACTED_HUSHED_LINES", "ACTED_SLOW_PAUSE", "ACTED_TAKE_LOOK", "ACTED_CAST_PLAIN", "ACTED_POSTER_CALM",
  "ACTED_VOICE_GATE", "ACTED_VOICE_PLAIN", "ACTED_ELEMENT_VOICES", "ACTED_STRAY_VOICE", "ACTED_BREATH", "ACTED_EDGE_TRIM",
  "ACTED_LENGTH_FIT", "STORY_POSTER", "STORY_MOTION", "CAST_VOICES",
  "ACTED_HORROR_LIGHT", "ACTED_PLAN_ENDS_HELD",
]);
/** The deploy a seed was drawn on: the recipe, Render's commit (art-status.tsx reads the same variable) and the engine's
 *  picture switches as they are set (a print of them — never their values). A board drawn before a deploy, or before the
 *  owner turned a picture recipe off, is stale after it — the owner judges engine fixes by films. Only the server calls it
 *  (the page and the worker are one process: render.yaml has one web service, so both read the same switches). */
export function seedBuild(env?: Env): string {
  const e = envOf(env);
  const commit = String(e.RENDER_GIT_COMMIT || "").trim().slice(0, 12) || "local";
  const flags = Object.entries(e).filter(([k]) => SEED_SWITCHES.test(k) && !SEED_SWITCHES_NOT_PICTURE.has(k)).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([k, v]) => `${k}=${v ?? ""}`).join(";");
  return `${SEED_RECIPE}@${commit}${flags ? `#${seedHash(flags)}` : ""}`;
}

/** WHAT THE ENGINE DREW A PLACE AS (film-dialogue.server.ts → placeFor; engine only — the decisions that depend on the
 *  whole film and that a place's own words do not show): two people or one alone, and who; whether the film's thing is
 *  bound into it, and which; first place; the reveal's place (drawn with no moment); a room it was drawn from (an
 *  approved frame, an episode's carried room); and the scene it was drawn from. The render compares this with what it
 *  would draw now, just before the place's picture, and draws again when it differs. */
export function drawnAsPrint(o: { solo?: string | null; pair?: ReadonlyArray<string | null | undefined>; thing?: string | null; first?: boolean; reveal?: boolean; room?: boolean; scene?: string | null }): string {
  const who = o.solo ? `solo:${nameTok(o.solo)}` : `two:${(o.pair || []).map((n) => nameTok(n || "")).sort().join("|")}`;
  return seedHash([who, `thing:${norm(o.thing)}`, `first:${o.first ? 1 : 0}`, `reveal:${o.reveal ? 1 : 0}`, `room:${o.room ? 1 : 0}`, `scene:${norm(o.scene)}`].join("\n"));
}

/** One place's print, as the seed job keeps it (ckSeedPrints[key]): its words (placePrint — the board compares this), what
 *  it was drawn as (drawnAsPrint — the render compares both), and whether placePrint was taken as a one-person place's. */
export type SeedPrint = { words: string; drawn: string; solo?: boolean };
/** ckSeedPrints read back — anything that is not a print is left out. */
export function seedPrintsOf(json: unknown): Record<string, SeedPrint> {
  let v: unknown = json;
  if (typeof v === "string") { try { v = JSON.parse(v); } catch { return {}; } }
  const out: Record<string, SeedPrint> = {};
  if (!v || typeof v !== "object") return out;
  for (const [k, p] of Object.entries(v as Record<string, unknown>)) {
    const r = (p && typeof p === "object" ? p : null) as Record<string, unknown> | null;
    if (r && typeof r.words === "string" && r.words && typeof r.drawn === "string" && r.drawn) out[k] = { words: r.words, drawn: r.drawn, ...(r.solo === true ? { solo: true } : {}) };
  }
  return out;
}

/* ---- state: what the board is told ---------------------------------------------------------------------------------- */

/** One place's seed, as the board gets it. `url` is a /renders address of this shop's own job row — never one the page sent.
 *  (Round 9: `doubt` — the names this picture might not look like, only when the engine's OWN verdict is unsure: placeDoubt;
 *  `from` — the place it was carried from, with ACTED_ANCHOR_FACES on. Both absent when there is nothing to say. `who` — the
 *  people the ENGINE drew in it, as the cast names them, left to right in the picture (its verdict's own, PlaceCheck.who,
 *  with the master's sides): the big view's photos are theirs, never guessed from the lines — repair of round 9.) */
export type SeedPlace = { url: string; print: string; solo: boolean; doubt?: string[]; from?: string; who?: string[] };

/* ---- ROUND 9: the engine's verdict on each place's picture (3a) ------------------------------------------------------- *
 * The ninth film's board drew strangers for VALENTINA and JAMAL and nothing on the page knew: the verdicts stayed in the
 * Render log. masterFor / soloMasterFor (film-dialogue.server.ts) now write each place's verdict on the job row
 * (ckPlaceChecks[key]); the board is told the engine's own doubt (placeDoubt — never the Sonnet face read, which says NO to
 * every real JAMAL), and an admin the whole verdict. No switch: it changes no picture. */
export type PlaceCheck = {
  /** pictures drawn for the place (every try that came back) */
  tries: number;
  /** passed every look · the closest of tries that failed a look · the last try, kept with a look failed */
  kept: "passed" | "closest" | "last";
  /** the smaller of the two heads, hair top to chin, as a share of the picture's shorter side (acted-picture.ts → headShare); null: not read */
  headShare?: number | null;
  /** …and the bigger (the nearer one) — acted-picture.ts → headShares; held to its own line (headsTooSmall). Repair of round 9 */
  nearShare?: number;
  /** kept with somebody on the floor (the posture look failed on the last try) — for an admin's eyes; never a doubt about
   *  whose faces they are, so never the board's badge. Repair of round 9 */
  floor?: boolean;
  /** every try's faces too small to recognise (ACTED_ANCHOR_FACES): the biggest was kept — never carried from */
  small?: boolean;
  /** kept with the two NOT both found as their photos — never carried from */
  strangers?: boolean;
  /** the LOG-ONLY face read of the kept picture, per person — for an admin's eyes; never a badge, never a decision */
  faceSame?: Record<string, "same" | "not" | "unread">;
  /** the place it was carried from */
  from?: string;
  /** a one-person place */
  solo?: boolean;
  /** the people in it, as the cast names them — what a doubt names */
  who: string[];
  /** drawn with ACTED_ANCHOR_FACES on */
  anchor?: boolean;
  /** ROUND 15 (ACTED_PLACE_SMILE): what the place's smile look read of the KEPT picture — "yes" smiling, "no", "unread" (not
   *  read: no clear answer, or a picture the look never reached) — for an admin's eyes; never a doubt about whose faces they
   *  are, so never the board's badge. Absent: not looked at. (The twelfth film, "The Pillow's Secret", 2026-12-05: its board
   *  kept a corridor with VALENTINA grinning, and nothing said so.) */
  smile?: PlaceSmile;
  /** …and how many of its tries were drawn again for a smile (absent: none) */
  grinsSent?: number;
};
/** ROUND 15 — the smile look's verdict on a place's KEPT picture: three states, so "not read" is never shown as "not smiling". */
export type PlaceSmile = "yes" | "no" | "unread";
/** …from the look's own read (acted-picture.ts → parseTakeLook): YES, NO, anything else — or no read at all — unread. */
export const placeSmileWord = (read: boolean | null | undefined): PlaceSmile => (read === true ? "yes" : read === false ? "no" : "unread");
const KEPT_AS: ReadonlyArray<PlaceCheck["kept"]> = ["passed", "closest", "last"];
const SAME_AS: ReadonlyArray<string> = ["same", "not", "unread"];
/** (round 15: the smile verdict's three words — anything else on a row is left out) */
const SMILE_AS: ReadonlyArray<PlaceSmile> = ["yes", "no", "unread"];
/** ckPlaceChecks read back — anything that is not a verdict is left out (a row is never trusted to hold the right shape). */
export function placeChecksOf(json: unknown): Record<string, PlaceCheck> {
  const v = jsonObj(json);
  const out: Record<string, PlaceCheck> = {};
  for (const [k, raw] of Object.entries(v)) {
    const r = jsonObj(raw);
    const kept = KEPT_AS.find((x) => x === r.kept);
    if (!kept || !k) continue;
    const who = Array.isArray(r.who) ? r.who.filter((x): x is string => typeof x === "string" && !!x.trim()).map((x) => x.trim().slice(0, 40)).slice(0, 4) : [];
    const share = typeof r.headShare === "number" && Number.isFinite(r.headShare) ? Math.round(r.headShare * 1000) / 1000 : r.headShare === null ? null : undefined;
    const same = jsonObj(r.faceSame);
    const faceSame: Record<string, "same" | "not" | "unread"> = {};
    for (const [n, a] of Object.entries(same)) if (typeof a === "string" && SAME_AS.includes(a)) faceSame[n.slice(0, 40)] = a as "same" | "not" | "unread";
    out[k] = {
      tries: Math.max(0, Math.floor(Number(r.tries) || 0)),
      kept,
      who,
      ...(share !== undefined ? { headShare: share } : {}),
      ...(typeof r.nearShare === "number" && Number.isFinite(r.nearShare) ? { nearShare: Math.round(r.nearShare * 1000) / 1000 } : {}),
      ...(r.floor === true ? { floor: true } : {}),
      ...(r.small === true ? { small: true } : {}),
      ...(r.strangers === true ? { strangers: true } : {}),
      ...(Object.keys(faceSame).length ? { faceSame } : {}),
      ...(typeof r.from === "string" && r.from ? { from: r.from } : {}),
      ...(r.solo === true ? { solo: true } : {}),
      ...(r.anchor === true ? { anchor: true } : {}),
      // (round 15 — ACTED_PLACE_SMILE: the smile look's verdict, when it ran; a row is never trusted to hold the right shape)
      ...(typeof r.smile === "string" && SMILE_AS.includes(r.smile as PlaceSmile) ? { smile: r.smile as PlaceSmile } : {}),
      ...(typeof r.grinsSent === "number" && Number.isFinite(r.grinsSent) && r.grinsSent >= 1 ? { grinsSent: Math.min(9, Math.floor(r.grinsSent)) } : {}),
    };
  }
  return out;
}
/** THE ENGINE'S OWN DOUBT about a place's picture (the board's badge, 3c): the people in it, when it was kept with strangers,
 *  as the closest or the last of its tries, or with faces too small to recognise; [] when it passed. NEVER the face read —
 *  and never the posture look (`floor`: somebody on the floor is no doubt about whose faces they are; "last" is written only
 *  for a likeness look — film-dialogue.server.ts → masterFor, repair of round 9). */
export function placeDoubt(c: PlaceCheck | null | undefined): string[] {
  if (!c) return [];
  return c.strangers || c.small || c.kept !== "passed" ? [...c.who] : [];
}
/** Has a seed job's ckMasters / ckSoloMasters (`json`) a picture of ours for place `key`? (round 9 repair: a place drawn for
 *  the FIRST time in a redraw is not one of its redraws — job-queue.server.ts → queueFilmSeedsNow) */
export function hasPicture(json: unknown, key: string): boolean {
  return !!ownRender(jsonObj(jsonObj(json)[key]).url);
}
/** ROUND 9 (3d): THE PLACES CARRIED FROM ONE BEING DRAWN AGAIN — every place (of `order`, the film's) whose picture says it
 *  was carried from a place in `redraw` (its master's `from`, ACTED_ANCHOR_FACES), and from those in turn; never one already
 *  in `redraw`. In the film's order (a redraw draws in the film's order: the new place before what is carried from it). */
export function carriedAlong(masters: unknown, redraw: ReadonlyArray<string>, order: ReadonlyArray<string>): string[] {
  const m = jsonObj(masters);
  const going = new Set(redraw);
  const along: string[] = [];
  for (let grew = true; grew;) {
    grew = false;
    for (const k of order) {
      if (going.has(k)) continue;
      const from = jsonObj(m[k]).from;
      if (typeof from === "string" && going.has(from)) { going.add(k); along.push(k); grew = true; }
    }
  }
  return order.filter((k) => along.includes(k));
}
export type FilmSeedsState = {
  jobId: string;
  /** waiting: in line · drawing · done (finished, stopped or superseded) · failed */
  status: "waiting" | "drawing" | "done" | "failed";
  places: Record<string, SeedPlace>;
  /** the place being drawn now ("" none) */
  drawing: string;
  /** the places this job set out to draw: a redraw's own, a whole board's script's ([] = every place: a row with no script) */
  wanted: string[];
  /** why nothing will be drawn ("" — something may be) */
  none: SeedNone | "";
  filmPrint: string;
  /** drawn on this deploy's recipe (seedBuild) — false: every seed is stale */
  fresh: boolean;
  /** places this member may still have drawn today (SEED_NO_LIMIT for an admin) */
  budgetLeft: number;
  /** ROUND 9 (3b): redraws left for this script, per place key (SEED_REDRAWS_A_PLACE less those had; SEED_NO_LIMIT for an
   *  admin; a key not in it: none had) — only when the server says (filmSeedsState) */
  redrawsLeft?: Record<string, number>;
  /** ROUND 9 (3a): the engine's verdict per place — ADMINS ONLY (seedsStateOf's `admin`); a member is told `doubt` alone */
  checks?: Record<string, PlaceCheck>;
};

const jsonObj = (v: unknown): Record<string, unknown> => {
  if (v && typeof v === "object") return v as Record<string, unknown>;
  if (typeof v !== "string" || !v) return {};
  try { const p = JSON.parse(v); return p && typeof p === "object" ? (p as Record<string, unknown>) : {}; } catch { return {}; }
};
const strList = (v: unknown): string[] => {
  let a: unknown = v;
  if (typeof a === "string") { try { a = JSON.parse(a); } catch { return []; } }
  return Array.isArray(a) ? a.filter((x): x is string => typeof x === "string" && !!x) : [];
};
/** A /renders file name of ours: one plain name, never one that starts with a dot (no "..", no hidden file). */
export const OWN_RENDER = /^\/renders\/[A-Za-z0-9_-][A-Za-z0-9._-]*$/;
/** a /renders address of ours ("" anything else — an outside address is never shown or taken) */
const ownRender = (u: unknown): string => (typeof u === "string" && OWN_RENDER.test(u.split(/[?#]/)[0]) ? u.split(/[?#]/)[0] : "");

/** A seed job's row → what the board is told. Only places that have a print AND a picture of ours. (Round 9: each place's
 *  `doubt` from the engine's own verdict; `admin` — the verdicts themselves; `redrawsLeft` — as the server counted them.) */
export function seedsStateOf(payload: unknown, status: string, o: { buildNow: string; jobId?: string; budgetLeft?: number; admin?: boolean; redrawsLeft?: Record<string, number> }): FilmSeedsState {
  const p = jsonObj(payload);
  const prints = seedPrintsOf(p.ckSeedPrints);
  const masters = jsonObj(p.ckMasters);
  const solos = jsonObj(p.ckSoloMasters);
  const checksAll = placeChecksOf(p.ckPlaceChecks);
  const places: Record<string, SeedPlace> = {};
  const checks: Record<string, PlaceCheck> = {};
  for (const [k, pr] of Object.entries(prints)) {
    const s = jsonObj(solos[k]);
    const m = jsonObj(masters[k]);
    const url = ownRender(s.url) || ownRender(m.url);
    if (!url) continue;
    const doubt = placeDoubt(checksAll[k]);
    const from = !ownRender(s.url) && typeof m.from === "string" && m.from ? m.from : "";
    // (who is in it, left to right: the verdict's two as the engine named them [A, B], turned round when B stood on the left)
    const said = checksAll[k]?.who || [];
    const who = !ownRender(s.url) && m.aOnLeft === false && said.length === 2 ? [said[1], said[0]] : said;
    places[k] = { url, print: pr.words, solo: !!pr.solo, ...(doubt.length ? { doubt } : {}), ...(from ? { from } : {}), ...(who.length ? { who: [...who] } : {}) };
    if (checksAll[k]) checks[k] = checksAll[k];
  }
  const st = String(status || "").toUpperCase();
  const none = (["not-two", "no-script", "switch-off", "plan"] as const).find((x) => x === p.seedsNone) || "";
  // (what it set out to draw: a redraw, its places; a whole board, the places of the script IT was asked with — a place
  //  renamed or added on the page since is never drawn by it, so it is not "Up next" there: the review of 2026-12-02)
  // (…and a redraw's places carried along with its own — round 9, 3d: their sheets say "Next" as the tapped one's does)
  const redraw = [...strList(p.redraw), ...strList(p.seedsAlong).filter((k) => !strList(p.redraw).includes(k))];
  const own = jsonObj(p.ckTreatment ?? p.approvedTreatment);
  const wanted = redraw.length ? redraw : placeOrder(placeKeys(Array.isArray(own.scenes) ? (own.scenes as SeedScene[]) : [], typeof p.filmTopic === "string" && p.filmTopic ? p.filmTopic : typeof p.topic === "string" ? p.topic : ""));
  return {
    jobId: o.jobId || "",
    status: st === "PENDING" ? "waiting" : st === "IN_PROGRESS" ? (p.seedsStop ? "done" : "drawing") : st === "FAILED" ? "failed" : "done",
    places,
    drawing: st === "IN_PROGRESS" && !p.seedsStop && typeof p.seedsAt === "string" ? p.seedsAt : "",
    wanted,
    none,
    filmPrint: typeof p.filmPrint === "string" ? p.filmPrint : "",
    fresh: typeof p.seedBuild === "string" && p.seedBuild === o.buildNow,
    budgetLeft: Number.isFinite(o.budgetLeft) ? Math.max(0, Math.floor(o.budgetLeft as number)) : SEED_NO_LIMIT,
    ...(o.redrawsLeft ? { redrawsLeft: { ...o.redrawsLeft } } : {}),
    ...(o.admin ? { checks } : {}),
  };
}

/** What ONE sheet's picture slot shows:
 *   seed        the place's picture (tap: see it big); `stale` → faded, with "Redraw"
 *   drawing     "Drawing this scene…"   (the place being drawn now)
 *   next        "Next"                  (still to come in a job that is running or waiting)
 *   missing     no seed, but one can be drawn — a place renamed or added since, or one that did not come ("Draw")
 *   atGenerate  "Drawn when you press Generate" — a film of two with no seed and none to be had (today's allowance used)
 *   plain       the plain sheet, promising nothing (the switch, no job, a film that is not two to a place) */
export type SheetSeed = { kind: "seed"; url: string; stale: boolean; key: string } | { kind: "drawing"; key: string } | { kind: "next"; key: string } | { kind: "missing"; key: string } | { kind: "atGenerate"; key: string } | { kind: "plain" };

export function sheetSeed(o: { state: FilmSeedsState | null | undefined; scenes: ReadonlyArray<SeedScene> | null | undefined; topic?: string | null; firstIdx: number; filmPrintNow: string; on: boolean }): SheetSeed {
  const st = o.state;
  if (!o.on || !st || st.none) return { kind: "plain" };
  const key = placeKeys(o.scenes, o.topic)[o.firstIdx];
  if (!key) return { kind: "plain" };
  const seed = st.places[key];
  if (seed) return { kind: "seed", url: seed.url, key, stale: !st.fresh || st.filmPrint !== o.filmPrintNow || placePrint(o.scenes, key, { topic: o.topic, solo: seed.solo }) !== seed.print };
  const active = st.status === "waiting" || st.status === "drawing";
  const mine = (k: string): boolean => !st.wanted.length || st.wanted.includes(k);
  // (the place being drawn NOW: the one the job says — and while it is still getting ready (the wardrobe, the faces, the
  //  staging, a figure's portrait: no place named yet), the first place it will draw, so one sheet says so and none looks
  //  stuck — the review of 2026-12-02)
  const now = st.drawing || (st.status === "drawing" ? placeOrder(placeKeys(o.scenes, o.topic)).find((k) => !st.places[k] && mine(k)) || "" : "");
  if (active && mine(key)) return now === key ? { kind: "drawing", key } : { kind: "next", key };
  return st.budgetLeft > 0 ? { kind: "missing", key } : { kind: "atGenerate", key };
}

/** The places whose seed is stale now (a "Redraw" draws them again — every place when the film's inputs or the deploy
 *  changed: "Redraw all"). */
export function staleSeeds(state: FilmSeedsState | null | undefined, scenes: ReadonlyArray<SeedScene> | null | undefined, topic: string | null | undefined, filmPrintNow: string): string[] {
  if (!state) return [];
  const all = !state.fresh || state.filmPrint !== filmPrintNow;
  return Object.entries(state.places).filter(([k, s]) => all || placePrint(scenes, k, { topic, solo: s.solo }) !== s.print).map(([k]) => k);
}

/* ---- budget (the numbers are the owner's call) ---------------------------------------------------------------------- */

/** Places a member may have drawn in a day (admins: no limit). A place a film is then made from costs nothing more — the
 *  render skips it. */
export const SEED_PLACES_A_DAY = 24;
/** Redraws of one place for one script (after its first drawing). */
export const SEED_REDRAWS_A_PLACE = 2;
/** Boards (and redraws) a member may ASK for in a day, whatever they drew (admins: no limit). A board stopped before it drew
 *  anything costs no place — so Start pressed over and over, or a hand-made loop, made a row each time, each one read on
 *  every later ask and every poll, and each paid for its cast's looks (the review of 2026-12-02). */
export const SEED_JOBS_A_DAY = 30;
/** An admin's allowance — a plain number, not Infinity: the state travels to the page as JSON, where Infinity is null. */
export const SEED_NO_LIMIT = 9999;
export type SeedJobRow = { id?: string; status: string; payload: unknown };

/** What a member's seed jobs of the last day have used: every place a job DREW (copied ones are free), and for a job
 *  still waiting or drawing, at least what it set out to draw. */
export function seedPlacesUsed(rows: ReadonlyArray<SeedJobRow>): number {
  let n = 0;
  for (const r of rows) {
    const p = jsonObj(r.payload);
    const drew = strList(p.ckSeedDrawn).length;
    const st = String(r.status || "").toUpperCase();
    const active = (st === "PENDING" || st === "IN_PROGRESS") && !p.seedsStop;
    const planned = Math.max(0, Math.floor(Number(p.seedPlaces) || 0));
    n += active ? Math.max(drew, planned) : drew;
  }
  return n;
}
export function seedPlacesLeft(rows: ReadonlyArray<SeedJobRow>, admin = false): number {
  return admin ? SEED_NO_LIMIT : Math.max(0, SEED_PLACES_A_DAY - seedPlacesUsed(rows));
}
/** The first seed job of a script: a redraw's root, else the job itself. */
export function seedRootOf(payload: unknown, id: string): string {
  const p = jsonObj(payload);
  return typeof p.seedsRoot === "string" && p.seedsRoot ? p.seedsRoot : id;
}
/** How many times `key` was asked to be drawn again for the script `root` — never counting a redraw of it after its words
 *  were changed (`seedsReworded`, below). */
export function redrawsUsed(rows: ReadonlyArray<SeedJobRow>, root: string, key: string, env?: Env): number {
  const free = seedRewordedFreeOn(env);
  return rows.filter((r) => { const p = jsonObj(r.payload); return p.seedsRoot === root && strList(p.redraw).includes(key) && !(free && strList(p.seedsReworded).includes(key)); }).length;
}

/* A MEMBER'S OWN EDIT NEVER USES UP A PLACE'S REDRAWS (2026-12-20 — the editor review, P6). A place gets two redraws a script
 * (SEED_REDRAWS_A_PLACE), and every redraw counted: the debrief's "then redraw its picture" after a change of people or of
 * what happens used one up, and the third edit's redraw was refused — the film was paid for with a picture the member never
 * saw. A redraw counts now only when the place's own words (placePrint) are the words it was last drawn with (the base
 * job's ckSeedPrints): one more go at the same picture. A place redrawn after its words changed is drawn from new words, so
 * its job lists it in `seedsReworded` beside `redraw` (as `seedsAlong` lists the places carried along), and redrawsUsed
 * passes it by. Still inside the day's places and boards (SEED_PLACES_A_DAY, SEED_JOBS_A_DAY). SEED_REWORDED_FREE=off:
 * every redraw counts, as before. */
export function seedRewordedFreeOn(env?: Env): boolean {
  return String(envOf(env).SEED_REWORDED_FREE ?? "").trim().toLowerCase() !== "off";
}
/** The places of `keys` whose own words are no longer the words they were last drawn with (`basePrints`: the base job's
 *  ckSeedPrints; `topic`: the film's, as the engine printed them — filmTopic, else topic). A place with no print kept is not
 *  one of them. [] with the switch off. */
export function rewordedPlaces(scenes: ReadonlyArray<SeedScene> | null | undefined, keys: ReadonlyArray<string>, basePrints: unknown, topic?: string | null, env?: Env): string[] {
  if (!seedRewordedFreeOn(env)) return [];
  const prints = seedPrintsOf(basePrints);
  return keys.filter((k) => { const p = prints[k]; return !!p && placePrint(scenes, k, { topic, solo: !!p.solo }) !== p.words; });
}

/* ---- the hand-over --------------------------------------------------------------------------------------------------- */

/** A HAND-OVER (seedsToTake's) WITHOUT SOME PLACES (round 9 — 3b's seedsSkip, 3d's places carried along): their pictures,
 *  prints and verdicts left out, the rest as it was; null when no place is left (nothing is then taken, as seedsToTake). */
export function withoutPlaces(patch: Partial<Record<SeedKey, string>> | null, keys: ReadonlyArray<string>): Partial<Record<SeedKey, string>> | null {
  if (!patch || !keys.length) return patch;
  const drop = new Set(keys);
  const out: Partial<Record<SeedKey, string>> = { ...patch };
  for (const ck of ["ckMasters", "ckSoloMasters", "ckSeedPrints", "ckPlaceChecks"] as const) {
    if (out[ck] === undefined) continue;
    const kept = Object.fromEntries(Object.entries(jsonObj(out[ck])).filter(([k]) => !drop.has(k)));
    if (Object.keys(kept).length) out[ck] = JSON.stringify(kept);
    else delete out[ck];
  }
  return out.ckSeedPrints ? out : null;
}

/** WHAT A FILM (OR A REDRAW) TAKES FROM A SEED JOB — its checkpoints, as strings, ready to be merged into the taker's payload.
 *  Nothing (null) when the seed job was drawn for other inputs (`filmPrint`) or on another deploy (`build`), or has no place
 *  to give. Only places with a print (critique 3: a picture with no print is never trusted), whose picture is a /renders
 *  file of ours that exists (`onDisk`); `except`: places left out (a redraw's own). The looks, the figure, the calm heads and
 *  the invented faces travel only with at least one place — they are what the places were drawn with. */
export function seedsToTake(seed: unknown, o: { filmPrint: string; build: string; onDisk: (rel: string) => boolean; except?: ReadonlyArray<string>; /** ROUND 9 repair (a REDRAW only — job-queue.server.ts → drawFilmSeeds): when every place is drawn again (on a two-place board, "Not them? Redraw" on the first place brings the second along), still hand on what is the CAST's, not a place's — the story's wardrobe and the looks (ckCastLooks), the figure's portrait (ckThreat), the calm heads (ckCalmFaces) — so one tap is not a new board with new clothes, a new patient and new calm heads (review-render, round 9). Never the faces cut from the first place (ckFirstFaces): it is being drawn again. */ castOnly?: boolean }): Partial<Record<SeedKey, string>> | null {
  const p = jsonObj(seed);
  if (!o.filmPrint || p.filmPrint !== o.filmPrint || p.seedBuild !== o.build) return null;
  const skip = new Set(o.except || []);
  const prints = seedPrintsOf(p.ckSeedPrints);
  const masters = jsonObj(p.ckMasters);
  const solos = jsonObj(p.ckSoloMasters);
  const there = (u: unknown): string => { const r = ownRender(u); return r && o.onDisk(r) ? r : ""; };
  const keptMasters: Record<string, unknown> = {};
  const keptSolos: Record<string, unknown> = {};
  const keptPrints: Record<string, SeedPrint> = {};
  for (const [k, pr] of Object.entries(prints)) {
    if (skip.has(k)) continue;
    const m = jsonObj(masters[k]);
    const s = jsonObj(solos[k]);
    const mu = there(m.url);
    const su = there(s.url);
    if (!mu && !su) continue;
    if (mu) keptMasters[k] = { ...m, url: mu };
    if (su) keptSolos[k] = { url: su, who: typeof s.who === "string" ? s.who : "" };
    keptPrints[k] = pr;
  }
  const noPlace = !Object.keys(keptPrints).length;
  if (noPlace && !o.castOnly) return null;
  const out: Partial<Record<SeedKey, string>> = noPlace ? {} : {
    ckMasters: JSON.stringify(keptMasters),
    ckSeedPrints: JSON.stringify(keptPrints),
  };
  if (Object.keys(keptSolos).length) out.ckSoloMasters = JSON.stringify(keptSolos);
  // the looks: words, plus an anime actor's drawing (@drawn:) — which is their face from then on, so it must still be ours
  const looks = jsonObj(p.ckCastLooks);
  const keptLooks: Record<string, string> = {};
  for (const [k, v] of Object.entries(looks)) {
    if (typeof v !== "string") continue;
    if (k.startsWith("@drawn:") && !there(v) && !/^https?:\/\//.test(v)) continue;
    keptLooks[k] = v;
  }
  if (Object.keys(keptLooks).length) out.ckCastLooks = JSON.stringify(keptLooks);
  const threat = jsonObj(p.ckThreat);
  if (typeof threat.img === "string" && (there(threat.img) || /^https?:\/\//.test(threat.img))) out.ckThreat = JSON.stringify(threat);
  const calm = jsonObj(p.ckCalmFaces);
  const keptCalm: Record<string, string> = {};
  for (const [k, v] of Object.entries(calm)) if (typeof v === "string" && (v === "" || there(v) || /^https?:\/\//.test(v))) keptCalm[k] = v;
  if (Object.keys(keptCalm).length) out.ckCalmFaces = JSON.stringify(keptCalm);
  // (no place kept — `castOnly`: the cast's own and nothing of a place's; nothing at all: nothing taken)
  if (noPlace) return Object.keys(out).length ? out : null;
  const faces = jsonObj(p.ckFirstFaces);
  const keptFaces: Record<string, string> = {};
  for (const [k, v] of Object.entries(faces)) { const r = there(v); if (r) keptFaces[k] = r; }
  if (Object.keys(keptFaces).length) out.ckFirstFaces = JSON.stringify(keptFaces);
  // (round 9 — each kept place's verdict travels with it: a redraw's board, and the film, still say what it went through)
  const verdicts = placeChecksOf(p.ckPlaceChecks);
  const keptChecks: Record<string, PlaceCheck> = {};
  for (const k of Object.keys(keptPrints)) if (verdicts[k]) keptChecks[k] = verdicts[k];
  if (Object.keys(keptChecks).length) out.ckPlaceChecks = JSON.stringify(keptChecks);
  return out;
}
