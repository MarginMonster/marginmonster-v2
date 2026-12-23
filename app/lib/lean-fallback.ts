/* A FILM THAT WILL NOT BE MADE ON KLING 4 IS NOT QUOTED AT KLING 4'S PRICE (2026-12-14).
 *
 * An acted film is quoted at the lean engine's rate (Kling 4, 10 tokens a second), but lean-scenes.server.ts → leanFilmRun
 * sends some films to today's engine (Kling 3, ~$0.33 a film second — film-engine-costs.ts) before a single call: a drawn,
 * cartoon or sung film (leanRefusal), a cast member who is a cartoon, a creature or the film's thing, a face that is not one
 * of our stock actors with element pictures, a stock actor speaking in a voice the maker chose (leanCastOf), and every film
 * when ACTED_LEAN keeps the lean path to operators or off (leanAllowed). Those films were charged a third under their cost.
 *
 * leanFallbackWhy() predicts that, from the fields the JOB carries — the page calls it with the very cast it posts, the action
 * with the cast it put on the job — and priceEngineOfFilm() is the engine both price with: the quote is the charge. A film the
 * prediction sent to Kling 3 that the lean path made after all is given the difference back (film-engine-costs.ts →
 * engineRefundOwed); one that fell back for a reason nobody could see coming (no fal key, a refused call) keeps its quote —
 * a film is never charged more than the page showed.
 */
import { LEAN_ENGINES, leanAllowed, leanCastOf, leanCustomAllowed, leanEngineOf, turnsOf, type LeanCastIn, type LeanCustom, type LeanMode, takesMakerVoice } from "./lean-scenes.ts";
import { isPersonalVoice } from "./avatar-voice-catalog.ts";
import { isCharacterVoice } from "./character-voices.ts";
import { priceEngineOfJob, type PriceEngineKey, type StoryEngineId } from "./film-engine-costs.ts";

/** A cast row as the job carries it (web.film.tsx's action → `cast`; the page's hidden "cast" field). */
export type FallbackCastRow = { name?: string | null; faceUrl?: string | null; voiceId?: string | null; kind?: string | null; role?: string | null } | null | undefined;

/** A VOICE THE MAKER CHOSE — film-dialogue.server.ts → voiceIsTheirs, for a voice the job itself carries (the film's own
 *  pick for an actor with none, autoVoiced, is never on the job): a character voice, a shop's own clone, or a catalog voice
 *  the maker locked — never a designed ttv- voice. */
export const voiceIsMakers = (v: string | null | undefined, lockVoices?: boolean): boolean =>
  !!v && (isCharacterVoice(v) || (!v.startsWith("ttv-") && (!!lockVoices || isPersonalVoice(v))));

export type FilmEngineJob = {
  narrated: boolean;
  still?: boolean;
  filmEngine?: unknown;
  dialogueEngine?: unknown;
  filmTrialEngine?: unknown;
  /** a told story moved on a reference engine (film-engine-costs.ts → storyEngineOf) — read by priceEngineOfJob */
  filmStoryEngine?: unknown;
  /** not drawn, not a cartoon, not sung — film-dialogue.server.ts → photoreal: !drawn && !cartoon && !sing */
  photoreal: boolean;
  cast?: ReadonlyArray<FallbackCastRow> | null;
  lockVoices?: boolean;
  /** ACTED_LEAN (lean-scenes.ts → leanMode) and whether an operator starts it */
  leanMode: LeanMode;
  admin: boolean;
  /** LEAN_CUSTOM (lean-scenes.ts → leanCustomMode) — absent: off */
  leanCustom?: LeanCustom;
  /** the portraits of the maker's own avatars with a turnaround ready (take-elements.ts → ownFigureReady) */
  ownFigures?: ReadonlyArray<string> | null;
  /** the written script's scenes, when there is one — who speaks in it (a thing given lines stays on today's engine) */
  script?: ReadonlyArray<{ caption?: string | null } | null | undefined> | null;
};

/** WHY THIS ACTED FILM WILL BE MADE ON TODAY'S ENGINE AND NOT KLING 4 — "" when it will be made lean, or is not a lean film. */
export function leanFallbackWhy(o: FilmEngineJob): string {
  if (o.narrated) return "";
  const chosen = leanEngineOf(o.filmEngine);
  if (o.filmEngine && !chosen) return ""; // another engine picked: priced as itself
  if (o.filmTrialEngine) return "";
  if ((o.dialogueEngine || "kling3") !== "kling3") return "";
  if (!o.photoreal) return "not a photographed film (drawn, cartoon or sung)";
  if (!chosen && !leanAllowed(o.leanMode, o.admin)) return "the lean engine is not open to this film";
  const custom = leanCustomAllowed(o.leanCustom || "off", o.admin);
  const own = new Set((o.ownFigures || []).map((u) => String(u || "").split(/[?#]/)[0]).filter(Boolean));
  const cast = leanCastOf((o.cast || []).map((c): LeanCastIn => (c ? { voiceId: c.voiceId, name: c.name, faceUrl: c.faceUrl, kind: c.kind, role: c.role, ownVoice: voiceIsMakers(c.voiceId, o.lockVoices), charVoice: isCharacterVoice(c.voiceId || ""), figure: own.has(String(c.faceUrl || "").split(/[?#]/)[0]) } : c)), { custom, makerVoices: takesMakerVoice(chosen || LEAN_ENGINES.kling4), speakers: (o.script || []).flatMap((s) => turnsOf(s?.caption).map((t) => t.speaker)).filter(Boolean) });
  return cast.ok ? "" : cast.why;
}

/** THE ENGINE A FILM IS PRICED ON — page and action alike: the job's engine (priceEngineOfJob), and Kling 3 for a Kling 4
 *  film the lean path will not make. */
export function priceEngineOfFilm(o: FilmEngineJob): PriceEngineKey | StoryEngineId {
  const e = priceEngineOfJob(o);
  // (every engine of the lean path, not Kling's alone: a cartoon with Wan picked is made on Kling 3, and was priced as Wan — 2026-12-23)
  return madeLean(e) && leanFallbackWhy(o) ? "kling3" : e;
}
/** Is this one of the lean path's engines — a film written, timed and priced as ONE TAKE? (It was asked as "does its name start with
 *  kling4": a film with Wan or Seedance picked before its script was written got the old engine's script — found 2026-12-23.) */
export function madeLean(e: unknown): boolean {
  return !!leanEngineOf(e);
}
