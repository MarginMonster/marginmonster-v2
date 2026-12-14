/* FOUND FOOTAGE IS ONE TAKE (2026-12-13 — the owner: "I'm thinking around 8-10 second shorts, 1 video, no cuts. All of
 * the 'More in horror' and other side engines for each category should behave this way except for each special inside
 * special. Like horror for example has the exorcism."). Every found-footage piece is ONE unbroken take of
 * FOOTAGE_ONE_TAKE_SECONDS, written as one scene and filmed held on it (footage-film.ts → ONE_TAKE_SHOT; the film's
 * maker, one moment long). The moments — a film of several takes cut together, and the next night of a series — stay
 * in the code for a special's own engine (the Exorcism): false here brings them back on the page, in the job and in
 * the Archive's "Make it a series".
 *
 * Its own small file: the Archive reads it without the footage writer. Pure: no imports. */

export const FOOTAGE_ONE_TAKE = true;
/** The one take's length: the engine's ten seconds, on every camera. */
export const FOOTAGE_ONE_TAKE_SECONDS = 10;

/** THE LENGTH RULE (2026-12-13, the owner: "All of the mini prompts need to be 8-12 seconds"): a found-footage piece is
 *  never shorter than FOOTAGE_LEAST_SECONDS nor longer than FOOTAGE_MOST_SECONDS — asked for, rolled, trimmed or kept
 *  from an old draft. The engine (Kling 3 Omni, fal and Replicate) takes any whole length from 3 to 15. */
export const FOOTAGE_LEAST_SECONDS = 8;
export const FOOTAGE_MOST_SECONDS = 12;
/** Any asked-for length, held to the rule: a whole number from 8 to 12; ten when it is not a number at all. */
export function oneTakeSeconds(v: unknown): number {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v) : NaN;
  if (!Number.isFinite(n)) return FOOTAGE_ONE_TAKE_SECONDS;
  return Math.max(FOOTAGE_LEAST_SECONDS, Math.min(FOOTAGE_MOST_SECONDS, Math.round(n)));
}

/** WHO MAY MAKE FOUND FOOTAGE — THE ONE SWITCH (FOUND_FOOTAGE_OPEN in the environment). OPEN TO EVERY MEMBER (the owner,
 *  2026-12-14: "Switch them to online not admin only" — "No one is on the site yet aside from testers"); only
 *  FOUND_FOOTAGE_OPEN=off closes it back to admins. Pure: the caller passes process.env.FOUND_FOOTAGE_OPEN. */
export const footageOpenFrom = (env: string | undefined | null): boolean => String(env ?? "").trim().toLowerCase() !== "off";
