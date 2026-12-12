/* "HOW THEY MOVE" (the owner, 2026-12-12): one optional short line a maker writes under a character's description —
 * "crawls on walls, head twitching", "waddles, tail swishing" — kept with the character and carried into every film
 * they are cast in.
 *
 * WHERE IT IS KEPT: inside the character's existing `mark` JSON (CustomAvatar.mark, character-mark.ts → CharacterMark)
 * as `moves` — no new column (a schema change would regenerate the shared Prisma client). markOf reads only `has` and
 * `move`, so `moves` never becomes a told story's [always: … | move: …] tag; anything that writes `mark` again keeps it
 * with markWithMotion.
 *
 * WHERE IT RIDES: at the END of the character's LOOK (lookWithMotion), the one string that already goes everywhere a
 * cast member goes — the Film page's roster, the cast posted with a film, the writer's cast entry, the scene pictures
 * and the motion engine's cast line. The look is cut at 220 characters on the way (web.film.tsx), so the motion is
 * fitted INSIDE that, never cut off: the description gives way first.
 *
 * Pure: no imports. tests/character-motion.test.ts holds it. */

/** The longest "how they move" a maker can write. */
export const MOTION_MAX = 120;
/** How long a look is wherever it travels (web.film.tsx → roster and posted cast). */
export const LOOK_MAX = 220;
/** The words that lead the motion inside a look. */
export const MOTION_LEAD = "How they move:";

/** One line, ≤ MOTION_MAX, nothing that would break a cast entry's tag ([ ] |) or its name (a leading comma or colon),
 *  no full stop at the end. "" for nothing. */
export function cleanMotion(v: unknown): string {
  if (typeof v !== "string") return "";
  let s = v.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/[[\]|{}<>]/g, " ").replace(/\s+/g, " ").trim();
  s = s.replace(/^["“”'‘,;:.\-—–\s]+|["“”'’\s]+$/g, "").replace(/[\s.,;:—–-]+$/, "").trim();
  if (s.length > MOTION_MAX) {
    const cut = s.slice(0, MOTION_MAX + 1);
    const at = cut.lastIndexOf(" ");
    s = (at > 40 ? cut.slice(0, at) : s.slice(0, MOTION_MAX)).replace(/[\s,;:—–\-(/]+$/, "");
  }
  return s;
}

/** The motion kept in a character's `mark` (a JSON string or an object) — "" when it has none. */
export function motionOf(mark: unknown): string {
  let v: unknown = mark;
  if (typeof v === "string") {
    const t = v.trim();
    if (!t.startsWith("{")) return "";
    try { v = JSON.parse(t); } catch { return ""; }
  }
  if (!v || typeof v !== "object" || Array.isArray(v)) return "";
  return cleanMotion((v as { moves?: unknown }).moves);
}

/** `mark` (as stored — JSON or null) with its motion set to `motion` ("" takes it out); everything else in it is kept.
 *  Null when nothing is left. */
export function markWithMotion(mark: unknown, motion: string): string | null {
  let o: Record<string, unknown> = {};
  if (typeof mark === "string" && mark.trim().startsWith("{")) {
    try { const j = JSON.parse(mark); if (j && typeof j === "object" && !Array.isArray(j)) o = j as Record<string, unknown>; } catch { /* a broken mark is replaced */ }
  } else if (mark && typeof mark === "object" && !Array.isArray(mark)) o = { ...(mark as Record<string, unknown>) };
  const m = cleanMotion(motion);
  if (m) o.moves = m; else delete o.moves;
  return Object.keys(o).length ? JSON.stringify(o) : null;
}

/** A character's look as it travels: its description, then — when it has one — "How they move: …", the whole of it
 *  within `max`. The description is cut (at a word) to make room; the motion is never cut here. */
export function lookWithMotion(desc: string | null | undefined, motion: string | null | undefined, max = LOOK_MAX): string {
  const d = String(desc || "").replace(/\s+/g, " ").trim();
  const m = cleanMotion(motion);
  if (!m) return d.slice(0, max);
  const tail = `${MOTION_LEAD} ${m}.`;
  const room = max - tail.length - 2;
  if (room < 12 || !d) return tail.slice(0, max);
  let head = d;
  if (head.length > room) {
    const cut = head.slice(0, room + 1);
    const at = cut.lastIndexOf(" ");
    head = at > room / 2 ? cut.slice(0, at) : head.slice(0, room);
  }
  head = head.replace(/[\s,;:—–\-(/]+$/, "").replace(/\.+$/, "");
  return `${head}. ${tail}`;
}
