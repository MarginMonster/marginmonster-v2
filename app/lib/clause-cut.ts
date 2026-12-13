/* NEVER CUT MID-WORD (2026-12-13 — "…as the camera n", "…motionl", "…the sho": lines and beats cut at a character count). */
/** CUT AT A CLAUSE, NEVER MID-WORD: words over `max` end at the last full stop, semicolon, dash or comma in the back half
 *  — else at the last space. Short enough already: as it is. */
export function clauseCut(s: string, max: number): string {
  const x = String(s ?? "").trim();
  if (x.length <= max) return x;
  const head = x.slice(0, max + 1);
  const ends = [...head.matchAll(/[.;!?](?=\s)|\s[—–]\s|,(?=\s)/g)].map((m) => m.index as number).filter((i) => i >= max * 0.5 && i < max);
  if (ends.length) return x.slice(0, ends[ends.length - 1] + 1).replace(/[\s,;—–]+$/, "").trim();
  const sp = head.lastIndexOf(" ", max);
  return (sp > 0 ? x.slice(0, sp) : x.slice(0, max)).replace(/[\s,;:—–]+$/, "").trim();
}
