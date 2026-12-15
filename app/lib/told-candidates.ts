/* WHAT COULD MOVE A TOLD STORY NEXT — CANDIDATES, on the bench only (2026-12-14). fal's page for the engine every
 * member's Narrated Video moves on today (story-motion.ts → STORY_MOTION_MODEL) reads "This endpoint is deprecated — This
 * model is no longer supported." with no date and no successor named. These are the image-to-video takes that could stand
 * in for it — one start still, the scene's words, NO sound where the endpoint lets it be off — to be compared by eye on
 * /web/lab/engines beside today's engine, which stays here as the BASELINE.
 *
 * NOTHING HERE IS ON A MEMBER'S PATH: story-motion.server.ts does not read this file, and a test holds that. Wan is not
 * on the list (the owner ruled it out as a picked engine).
 *
 * Each request is the endpoint's own input schema, read off fal's API page on 2026-12-14 — no field is guessed:
 *   minimax/h3-max-turbo/image-to-video        prompt · image_url · duration (a number of seconds) · resolution "480P" |
 *        "768P" | "1080P" · prompt_expansion_mode (REQUIRED; "disabled" | "balanced" | "quality"). No sound switch: its
 *        only audio field is target_audio_url. No aspect field — the clip takes the picture's shape.
 *   minimax/h3/image-to-video                  prompt · image_url · duration (an integer) · resolution "480P" | "768P" |
 *        "2K" | "4K" · prompt_expansion_mode. No sound switch, no aspect field.
 *   kling/v4/flash/image-to-video              prompt · start_image_url (required) · duration (an integer, 3–20) ·
 *        resolution "720p" only. No end frame, no aspect, no sound field.
 *   fal-ai/kling-video/v3/standard/image-to-video   prompt · start_image_url (required) · duration ("3"…"15", a string) ·
 *        generate_audio (default true — sent false).
 * The MiniMax pages state no shortest or longest clip; the bench asks them only for what today's engine is asked for
 * (2–12 whole seconds) — its own bound, not theirs. A take outside an engine's range is refused with the reason, never
 * trimmed to fit (the bench's rule: ref-engines.ts → refTake).
 *
 * PRICES are each page's own, per second, read 2026-12-14 (told-video-successors report). What a told second would be
 * SOLD for is the table's own arithmetic (film-engine-costs.ts → toldCostOfList, tokensPerSecondFor): an ESTIMATE that
 * assumes everything beside the engine's second costs what it does today.
 *
 * PURE: the bench route and the tests read it. */
import { falVideoBody } from "./fal-video-body.ts";
import { STORY_MOTION_MODEL } from "./story-motion.ts";
import { toldCostOfList, toldFloorOf, tokensPerSecondFor } from "./film-engine-costs.ts";

export type ToldCandidateKey = "i2v:today" | "i2v:h3maxturbo" | "i2v:h3-480" | "i2v:h3-768" | "i2v:kling4flash" | "i2v:kling3std";
export type ToldCandidate = {
  key: ToldCandidateKey;
  name: string;
  endpoint: string;
  resolution: string;
  /** the page's own price for a second at that resolution, without sound where it has two prices ($) */
  perSecond: number;
  minSeconds: number;
  maxSeconds: number;
  /** whose bound the seconds are: the endpoint's own page, or ours because its page states none */
  secondsFrom: "its page" | "the bench (its page states none)";
  /** "off" — the request turns sound off; "none stated" — the schema has no switch for it */
  sound: "off" | "none stated";
  /** today's engine: what every candidate is compared with */
  baseline: boolean;
  /** what its own page says of it, when it says it is going */
  status: string;
};

export const TOLD_CANDIDATES_READ = "2026-12-14";
/** The baseline first, then the candidates from the cheapest second up. */
export const TOLD_CANDIDATES: readonly ToldCandidate[] = [
  { key: "i2v:today", name: "Seedance 1 Pro Fast (today)", endpoint: STORY_MOTION_MODEL, resolution: "1080p", perSecond: 0.0486, minSeconds: 2, maxSeconds: 12, secondsFrom: "its page", sound: "none stated", baseline: true, status: "deprecated on fal's page - no date, no successor named" },
  { key: "i2v:h3maxturbo", name: "MiniMax H3 Max Turbo", endpoint: "minimax/h3-max-turbo/image-to-video", resolution: "768P", perSecond: 0.04, minSeconds: 2, maxSeconds: 12, secondsFrom: "the bench (its page states none)", sound: "none stated", baseline: false, status: "" },
  { key: "i2v:h3-480", name: "MiniMax H3", endpoint: "minimax/h3/image-to-video", resolution: "480P", perSecond: 0.05, minSeconds: 2, maxSeconds: 12, secondsFrom: "the bench (its page states none)", sound: "none stated", baseline: false, status: "" },
  { key: "i2v:h3-768", name: "MiniMax H3", endpoint: "minimax/h3/image-to-video", resolution: "768P", perSecond: 0.06, minSeconds: 2, maxSeconds: 12, secondsFrom: "the bench (its page states none)", sound: "none stated", baseline: false, status: "" },
  { key: "i2v:kling3std", name: "Kling 3 Standard", endpoint: "fal-ai/kling-video/v3/standard/image-to-video", resolution: "its own (the page names none)", perSecond: 0.084, minSeconds: 3, maxSeconds: 15, secondsFrom: "its page", sound: "off", baseline: false, status: "" },
  { key: "i2v:kling4flash", name: "Kling 4 Flash", endpoint: "kling/v4/flash/image-to-video", resolution: "720p", perSecond: 0.094, minSeconds: 3, maxSeconds: 20, secondsFrom: "its page", sound: "none stated", baseline: false, status: "" },
];
export const toldCandidateOf = (raw: unknown): ToldCandidate | null => TOLD_CANDIDATES.find((c) => c.key === (typeof raw === "string" ? raw.trim() : "")) || null;

/** The longest prompt the bench hands any of them (Kling's own limit, the shortest read). */
export const TOLD_CANDIDATE_PROMPT_MAX = 2500;

export type ToldCandidateTake = { engine: ToldCandidateKey; endpoint: string; input: Record<string, unknown>; seconds: number; resolution: string; cost: number };
/** ONE TAKE — a start still and the words — as its endpoint takes it, or why it is not sent. */
export function toldCandidateTake(o: { engine: unknown; prompt: unknown; start: unknown; seconds: unknown }): { ok: true; take: ToldCandidateTake } | { ok: false; error: string } {
  const c = toldCandidateOf(o.engine);
  if (!c) return { ok: false, error: "not a told-video candidate" };
  const prompt = String(o.prompt ?? "").trim();
  if (!prompt) return { ok: false, error: "a take needs its words" };
  if (prompt.length > TOLD_CANDIDATE_PROMPT_MAX) return { ok: false, error: `the words are ${prompt.length} characters - the bench sends at most ${TOLD_CANDIDATE_PROMPT_MAX}` };
  const start = String(o.start ?? "").trim();
  if (!start) return { ok: false, error: "an image-to-video take needs its start still" };
  const seconds = Number(o.seconds);
  if (!Number.isInteger(seconds)) return { ok: false, error: "whole seconds only" };
  if (seconds < c.minSeconds || seconds > c.maxSeconds) return { ok: false, error: `${c.name} is asked for ${c.minSeconds}-${c.maxSeconds} seconds here (${c.secondsFrom}) - ${seconds} was not sent` };
  let input: Record<string, unknown>;
  // (today's engine: the very request a member's scene makes — fal-video-body.ts)
  if (c.key === "i2v:today") input = falVideoBody(c.endpoint, { startImage: start, prompt, durationSec: seconds });
  // (the words go as written — "disabled": the scene's action line is already the direction)
  else if (c.key === "i2v:h3maxturbo" || c.key === "i2v:h3-480" || c.key === "i2v:h3-768") input = { prompt, image_url: start, duration: seconds, resolution: c.resolution, prompt_expansion_mode: "disabled" };
  else if (c.key === "i2v:kling4flash") input = { prompt, start_image_url: start, duration: seconds, resolution: "720p" };
  else input = { prompt, start_image_url: start, duration: String(seconds), generate_audio: false };
  return { ok: true, take: { engine: c.key, endpoint: c.endpoint, input, seconds, resolution: c.resolution, cost: Math.round(c.perSecond * seconds * 100) / 100 } };
}

/** What a told film second on it would cost us and be sold for (30%), were it the members' engine — an estimate. */
export const toldCandidateCost = (key: ToldCandidateKey): number => toldCostOfList(toldCandidateOf(key)?.perSecond || 0);
export const toldCandidateRate = (key: ToldCandidateKey): number => tokensPerSecondFor(toldCandidateCost(key));
const up5 = (n: number): number => Math.ceil(n / 5 - 1e-9) * 5;
/** …and a story of this many seconds on it: its rate, or the told-story floor when that is more (film-length.ts → filmQuote). */
export const toldCandidateStory = (key: ToldCandidateKey, seconds: number): number =>
  Math.max(up5(toldCandidateRate(key) * seconds), up5(toldFloorOf(toldCandidateCost(key) * seconds)));
/** One bench take's read-out: what its seconds would be sold for as a told film second. */
export const toldCandidateTokens = (key: ToldCandidateKey, seconds: number): { rate: number; tokens: number } => ({ rate: toldCandidateRate(key), tokens: up5(toldCandidateRate(key) * seconds) });
