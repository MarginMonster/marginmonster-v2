/* A QUICK CLIP IN PLAIN WORDS — the Movie Maker home's phone: one sentence in, one shot out.
 *
 * The owner, 2026-12-21, of the first ones: "That clip looked like ai slop". They were made the way a room's Short is made: a
 * drawn first frame, "the action is already under way", "real people … everyone in it is fully clothed" — so a cat and a cup
 * came back with a gasping stranger and a pair of hands nobody asked for, on the older engine. Tried side by side the same
 * night: Kling 4, no drawn frame, told the shot the way you would tell a child. That is this file.
 *
 * 1. THE WRITER (quickAsk) turns the sentence into a few plain ones: who is there, what they do, step by step, how it ends.
 *    It adds NOBODY and nothing that changes the idea.
 * 2. THE LOOK (QUICK_LOOK_LINE) is one line, left out where the member named a look of their own. */
import { shortIdea, shortSeconds } from "./film-shorts.ts";
import { PROFIT_SHARE, TOKEN_VALUE_ANNUAL } from "./plan-config.ts";

export const QUICK_MODEL = "kwaivgi/kling-v4.0";
/** What a second of it costs us (Replicate, 1080p from words alone, read 2026-12-22), and the few cents around a clip. */
export const QUICK_COGS = { perSecond: 0.235, fixed: 0.01 } as const;
/** WHAT A CLIP IS SOLD FOR, in tokens: cost / (1 - our share) / the annual token, rounded up to a five — a take's own sum. */
export const quickTokens = (seconds: number): number => Math.ceil((QUICK_COGS.perSecond * shortSeconds(seconds) + QUICK_COGS.fixed) / (1 - PROFIT_SHARE) / TOKEN_VALUE_ANNUAL / 5 - 1e-9) * 5;
/** Offered to everyone (2026-12-22: a tester could not see it), unless FILM_SHORTS says off. */
export const quickOn = (env: Record<string, string | undefined>): boolean => String(env.FILM_SHORTS ?? "").trim().toLowerCase() !== "off";

/** What the writer is told. */
export function quickAsk(idea: string, seconds: number): string {
  return `Someone typed one sentence. A video model will film it as ONE shot of ${seconds} seconds. Rewrite it as the shot, in plain short sentences a child could follow.

THEIR SENTENCE: ${shortIdea(idea)}

- Start just BEFORE the action. Then what happens, one small step at a time, in order. Then how it ends. It must fit in ${seconds} seconds.
- Only who and what they named. Never add a person, an animal, hands, a voice or a second event.
- Say what each thing looks like in a word or two (its colour, what it is made of) and where it stands, so nothing is left to guess.
- One ordinary, real place that fits. Say the light.
- Keep every word they used about the camera, the speed, the time of day or the style.
- Only what we SEE. No feelings, no "cinematic", no adjectives like epic or stunning.
- 40 to 80 words. Answer with the shot only.`;
}

/** They named a look or a camera of their own: ours stays out of the way. */
const OWN_LOOK = /\b(cartoon|anime|animat\w*|pixar|3d|claymation|stop.?motion|pixel|watercolou?r|painting|sketch|drone|aerial|gopro|pov|first.person|security cam\w*|cctv|dash ?cam|vhs|camcorder|phone (video|footage)|black and white|film noir|macro|fish.?eye)\b/i;

export const QUICK_LOOK_LINE = "Filmed on a real camera with an 85mm lens, shallow focus, natural light.";

/** What the engine is told: the shot, the look, and that it is one shot. */
export function quickPrompt(shot: string, idea: string): string {
  const said = shot.replace(/\s+/g, " ").trim().slice(0, 900) || shortIdea(idea);
  return [said, OWN_LOOK.test(idea) ? "" : QUICK_LOOK_LINE, "One continuous steady shot, no cuts. Natural sound only, nobody speaks, no text on screen."].filter(Boolean).join(" ");
}
