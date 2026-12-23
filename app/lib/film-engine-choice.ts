/* THE ENGINE, A REAL CHOICE (2026-12-06). The owner, of the lean Kling 4 films: "Needs to be selectable also afterwards for
 * customers (Kling options, and other populars)" — "Also do it, let's go". The acted builder's Engine step ("The lens ·
 * Engine", web.film.tsx) offered Kling 3 or Veo 3; with the choice on it offers every engine an acted film can be made on,
 * each with what it costs us a second:
 *   Kling 4        — the lean path (lean-scenes.server.ts): one Kling 4 call per scene, 1080p, voices bound. Recommended,
 *                    and what is picked when nothing else is.
 *   Kling 4 Flash  — the same lean path on Kling 4 Flash: faster, cheaper drafts, 720p, no bound voices.
 *   Kling 3        — today's engine (a take per shot on Kling 3 Omni, fal pro).
 *   Veo 3          — today's engine on Veo (the page's old second choice).
 *   PixVerse v6 · Wan 2.6 Flash — today's engine with a cheaper dialogue engine (fal-video-body.ts →
 *                    TRIAL_DIALOGUE_ENGINES, until now an operator's hand-posted trial only). (Seedance 1.5 Pro was a
 *                    third: fal removed it on 2026-11-11, so it is offered to nobody and a posted "seedance15" is no pick.)
 * FILM_ENGINE_CHOICE: "admin" (the default) — offered to ADMIN_EMAILS accounts only; "on" — to every customer; "off" — to
 * nobody (the page is as it was, and nothing new reaches the job). ACTED_LEAN=off still stops every lean film: a pick of
 * Kling 4 is then made on today's engine.
 *
 * PURE: the page, its action and the tests read it. What a pick puts on the film's job is engineJobFields — read by
 * job-queue.server.ts → testMovieOpts (filmEngine) and, as today, dialogueEngine / filmTrialEngine. */
import { TRIAL_DIALOGUE_ENGINES } from "./fal-video-body.ts";
import { LEAN_ENGINES } from "./lean-scenes.ts";
import { FILM_ENGINE_COSTS } from "./film-engine-costs.ts";

export type FilmEngineKey = "kling4" | "kling4720" | "seedance25" | "seedance25720" | "wan30" | "wan30720" | "kling4flash" | "kling3" | "veo" | "pixverse6" | "wan26f";
export type FilmEngineOption = {
  key: FilmEngineKey;
  name: string;
  blurb: string;
  /** the provider's list price for a second of it (fal's pages, read 2026-11-30 and 2026-12-06; Veo's NOT read — see below).
   *  What a FILM second on it costs us, and what it is sold for, is film-engine-costs.ts's table — the one source. */
  perSecond: number;
  tag?: "recommended" | "premium" | "draft";
};
/** The engines, in the order the page shows them. */
/* THE ONLY FOUR (the owner, 2026-12-20: "I thought we only had Kling 4 720/1080p and Seedance 720/1080p" — "Those should be the
 * only options"): every one on the lean path (lean-scenes.ts → LEAN_ENGINES). Kling 4 Flash, Kling 3, Veo, PixVerse and Wan are
 * no longer offered; their keys stay so a film already made or queued on one is still priced (film-engine-costs.ts), and
 * today's Kling 3 engine stays the automatic fallback for a film the lean path cannot make. */
export const FILM_ENGINE_OPTIONS: readonly FilmEngineOption[] = [
  // (Wan first: the default — 2026-12-23)
  { key: "wan30720", name: "Wan 3.0 · 720p", blurb: "The best value. Keeps your cast's voices, and yours.", perSecond: LEAN_ENGINES.wan30720.perSecond, tag: "recommended" },
  { key: "wan30", name: "Wan 3.0 · 1080p", blurb: "Close to Kling 4 for less. Keeps your cast's voices, and yours.", perSecond: LEAN_ENGINES.wan30.perSecond },
  { key: "kling4", name: "Kling 4 · 1080p", blurb: "The best faces, voices and continuity.", perSecond: LEAN_ENGINES.kling4.perSecond },
  { key: "kling4720", name: "Kling 4 · 720p", blurb: "The same film, a smaller picture.", perSecond: LEAN_ENGINES.kling4720.perSecond },
  { key: "seedance25", name: "Seedance 2.5 · 1080p", blurb: "Seedance's own look and sound. Voices may change between takes.", perSecond: LEAN_ENGINES.seedance25.perSecond, tag: "premium" },
  { key: "seedance25720", name: "Seedance 2.5 · 720p", blurb: "Seedance's own look and sound, a smaller picture.", perSecond: LEAN_ENGINES.seedance25720.perSecond },
];
/** No longer offered (kept for the films already made on them). */
export const RETIRED_FILM_ENGINE_OPTIONS: readonly FilmEngineOption[] = [
  { key: "kling4flash", name: "Kling 4 Flash", blurb: "Faster, cheaper drafts at 720p. Voices are not held from scene to scene.", perSecond: LEAN_ENGINES.kling4flash.perSecond, tag: "draft" },
  { key: "kling3", name: "Kling 3", blurb: "A take for every shot, with natural lip-sync.", perSecond: FILM_ENGINE_COSTS.kling3.list },
  // (Veo 3.1 with sound on fal: $0.40 a second is fal's list price as remembered, NOT read from its page — check it. Until it
  //  is, film-engine-costs.ts counts the HIGHER plausible figure and offers Veo to operators only: engineOfferedTo)
  { key: "veo", name: "Veo 3", blurb: "Short, glossy, cinematic beats.", perSecond: FILM_ENGINE_COSTS.veo.list, tag: "premium" },
  { key: "pixverse6", name: TRIAL_DIALOGUE_ENGINES.pixverse6.name, blurb: "A cheaper engine with its own speech, 720p.", perSecond: TRIAL_DIALOGUE_ENGINES.pixverse6.perSecond },
  { key: "wan26f", name: TRIAL_DIALOGUE_ENGINES.wan26f.name, blurb: "The cheapest — 5, 10 or 15 second takes, 720p.", perSecond: TRIAL_DIALOGUE_ENGINES.wan26f.perSecond },
];
/** What is picked when nothing else is. */
/** (WAN since 2026-12-23 — the owner, once its fifth film held its cast, clothes, voices and things: "yes". Kling 4 is a tap away, and
 *  takes over by itself when Wan will not make a film: lean-scenes.server.ts → leanFilm.) */
export const DEFAULT_FILM_ENGINE: FilmEngineKey = "wan30720";

/** A posted engine key, or "" when it is none of ours. */
export function filmEngineOf(raw: unknown): FilmEngineKey | "" {
  const k = typeof raw === "string" ? raw.trim() : "";
  return FILM_ENGINE_OPTIONS.some((o) => o.key === k) ? (k as FilmEngineKey) : "";
}
export const filmEngineOption = (key: unknown): FilmEngineOption | null => FILM_ENGINE_OPTIONS.find((o) => o.key === filmEngineOf(key)) || null;

type Env = Record<string, string | undefined>;
export type EngineChoiceMode = "admin" | "on" | "off";
/** FILM_ENGINE_CHOICE: "off" — offered to nobody; "admin" — admins only; anything else (unset included) — "on", every customer
 *  (2026-12-21, the owner: "the engine is a selection inside the prompt for either seedance or kling… should be for everyone"). */
export function filmEngineChoiceMode(env: Env = process.env): EngineChoiceMode {
  const v = String(env.FILM_ENGINE_CHOICE ?? "").trim().toLowerCase();
  return v === "off" ? "off" : v === "admin" ? "admin" : "on";
}
/** Is the choice offered to this account? */
export const engineChoiceOffered = (mode: EngineChoiceMode, admin: boolean): boolean => mode === "on" || (mode === "admin" && admin);

/** What a pick puts on the film's job: `filmEngine` (the lean path reads it), the engine today's path is told
 *  (`dialogueEngine`: "veo" or "kling3"), and — for the cheaper engines — `filmTrialEngine`, which today's path already reads. */
export function engineJobFields(key: FilmEngineKey): { filmEngine: FilmEngineKey; dialogueEngine: "veo" | "kling3"; filmTrialEngine?: string } {
  if (key === "veo") return { filmEngine: key, dialogueEngine: "veo" };
  if (key === "pixverse6" || key === "wan26f") return { filmEngine: key, dialogueEngine: "kling3", filmTrialEngine: key };
  return { filmEngine: key, dialogueEngine: "kling3" };
}

/** A price a second as the page shows it: "$0.235/s", "$0.05/s". */
export const perSecondLabel = (n: number): string => `$${Number(n.toFixed(3))}/s`;
