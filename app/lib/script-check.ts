/* THE SCRIPT CHECK — shown above Generate on an acted film's storyboard (2026-12-07 — the owner: "think of UI improvements
 * also. simplification and accuracy buffs"; "We need accuracy"). The script "The Interpreter Favor" came back with MEI's lines
 * all labelled OMAR, and nothing on the page said so before Kling was paid. This reads the script the member is about to send
 * and says, plainly, what is right and what is not — before a token is spent:
 *   · who speaks, and how many lines each — and any line by somebody who is not in the cast;
 *   · a person of the cast who never speaks (in a film where two were chosen);
 *   · the writer's own extra people (they get a face of their own — lean-scenes.ts → leanFiguresOf);
 *   · how long it runs against the length asked (the lean pace — lean-scenes.ts → shotSeconds / wordlessSeconds;
 *     the engine then holds it to the length asked);
 *   · shots with no seating (natural-lines.ts → STAGING_FIELD), when the script was asked for it.
 * Pure: the page shows what it returns. Nothing here blocks Generate — a flag is something to look at, never a lock. */

import { nameToken } from "./take-elements.ts";
import { leanRunSeconds, turnsOf } from "./lean-scenes.ts";

export type CheckShot = { caption?: string | null; beat?: string | null; secs?: unknown; staging?: string | null; visual?: string | null };
export type CheckItem = { ok: boolean; text: string };

/** "MEI, a gentle woman…" → "MEI". */
const entryName = (e: unknown): string => String(e ?? "").split(/[,:—–(]/)[0].trim();

export function scriptCheck(o: { scenes: ReadonlyArray<CheckShot>; cast?: ReadonlyArray<string> | null; chosen?: ReadonlyArray<string> | null; targetSeconds?: number | null; /** the film's genre key and the price's switches — the run is timed as the price times it */ genre?: string | null; env?: Record<string, string | undefined> }): CheckItem[] {
  const scenes = o.scenes || [];
  if (!scenes.length) return [];
  const castNames = (o.cast || []).map(entryName).filter(Boolean);
  const chosen = (o.chosen && o.chosen.length ? [...o.chosen] : castNames.slice(0, 2)).filter(Boolean);
  const chosenToks = chosen.map((n) => nameToken(n));
  const out: CheckItem[] = [];

  // 1) who speaks — and anybody who is not one of the cast
  const lines = new Map<string, number>();
  const strangers = new Set<string>();
  let spoken = 0;
  for (const s of scenes) {
    if (s.beat === "insert") continue;
    for (const t of turnsOf(s.caption)) {
      spoken++;
      const tok = nameToken(t.speaker);
      const at = chosenToks.indexOf(tok);
      // (the script's own third person — "THE CLIENT" — is in the cast: their lines are theirs, never a stranger's)
      const last = (n: string) => String(n).toLowerCase().replace(/[^\p{L}\p{N} ]/gu, " ").trim().split(/\s+/).pop() || "";
      const extra = at < 0 ? castNames.find((n) => last(n) === last(t.speaker)) : undefined;
      if (at >= 0) lines.set(chosen[at], (lines.get(chosen[at]) || 0) + 1);
      else if (extra) lines.set(extra, (lines.get(extra) || 0) + 1);
      else strangers.add(t.speaker.trim());
    }
  }
  if (chosen.length) {
    out.push({ ok: strangers.size === 0, text: [...chosen, ...[...lines.keys()].filter((n) => !chosen.includes(n))].map((n) => `${n} ${lines.get(n) || 0} line${(lines.get(n) || 0) === 1 ? "" : "s"}`).join(" · ") });
    if (strangers.size) out.push({ ok: false, text: `Lines by someone not in the cast: ${[...strangers].join(", ")}` });
    const silent = chosen.filter((n) => !(lines.get(n) || 0));
    if (silent.length && chosen.length > 1 && spoken > 0) out.push({ ok: false, text: `${silent.join(" and ")} ${silent.length > 1 ? "never speak" : "never speaks"}` });
  }

  // 2) the writer's own extra people — each gets a face of their own
  const extras = castNames.filter((n) => !chosenToks.includes(nameToken(n)));
  if (extras.length) out.push({ ok: true, text: `Also in it: ${extras.join(", ")} (gets a face of their own)` });

  // 3) how long it runs
  // (THE ONE RULE THE FILM AND ITS PRICE ARE TIMED BY — lean-scenes.ts → leanRunSeconds; the review, 12-19: this check added the
  //  shots up its own way and ticked "Runs about 60 s" above a price for 68)
  const want = Number(o.targetSeconds) || 0;
  if (want > 0) {
    const own = leanRunSeconds(scenes, undefined, o.genre || undefined, o.env);
    const runs = leanRunSeconds(scenes, want, o.genre || undefined, o.env);
    // (…and "held to the length asked" only when it is: a script too short to be stretched that far runs short, in red)
    const near = Math.abs(runs - want) <= Math.max(4, want * 0.1);
    // (…and only when the run is IN the length asked — the review, 12-19: today's-engine timing overshoots and was called held)
    out.push({ ok: near, text: `Runs about ${runs} s of the ${want} s asked${near && own < runs && runs <= want ? " (held to the length asked)" : ""}` });
  }

  // 4) seating — only when the script was asked for it (it carries a length asked: a lean film's)
  // (…and only for a script that was asked for it — the review, 12-19: a script written as it will be filmed has no seating, and
  //  every one showed "7 of 7 shots have no seating" in red)
  if (want > 0 && scenes.some((s) => String(s.staging || "").trim())) {
    const peopled = scenes.filter((s) => s.beat !== "insert");
    const missing = peopled.filter((s) => !String(s.staging || "").trim()).length;
    if (peopled.length) out.push({ ok: missing === 0, text: missing === 0 ? "Seating set for every shot" : `${missing} of ${peopled.length} shots have no seating` });
  }
  return out;
}
