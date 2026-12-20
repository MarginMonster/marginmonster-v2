/* THE DISK GUARD (2026-12-20). The renders disk (a 50 GB Render persistent disk at data/renders) filled to 100%: the
 * "Room Nine" minute paid Kling for its three takes, then could not write the finished film ("Conversion failed!"),
 * and every retry and another member's film failed the same way. A film that cannot be written must never be paid for:
 * a job that makes pictures, video or sound does not START while the disk has less than this free — it fails at once,
 * its tokens back, before any model is asked for anything. RENDER_MIN_FREE_GB sets the floor (0 or off: no guard). */

/** The least free space (GB) a media job starts with: a one-minute film's takes, their room-sound and end-fade copies and
 *  the joined, graded and captioned film come to well under 1 GB; three at once, with room to spare. */
export const DISK_MIN_FREE_GB = 3;

/** The jobs that write pictures, video or sound to the renders disk — every one is guarded. (Text, email, a catalog
 *  import and the like write nothing there and run as before.) */
export const MEDIA_JOB_TYPES: ReadonlySet<string> = new Set([
  "GENERATE_VIDEO_AD", "EDIT_VIDEO", "REGEN_SHOT", "DRAW_FILM_SEEDS", "GENERATE_IMAGE_AD", "GENERATE_SONG", "FORGE_CUSTOM_AVATAR", "FORGE_COMPANION",
]);

/** The floor, from the environment (RENDER_MIN_FREE_GB — "0" or "off" turns the guard off). */
export function diskMinFreeGb(env: Record<string, string | undefined>): number {
  const raw = String(env.RENDER_MIN_FREE_GB ?? "").trim().toLowerCase();
  if (raw === "off") return 0;
  const n = Number(raw);
  return raw !== "" && Number.isFinite(n) && n >= 0 ? n : DISK_MIN_FREE_GB;
}

/** What a member reads when a job is stopped by the guard (no numbers, nothing about servers). */
export const DISK_FULL_MESSAGE = "We couldn't start this right now because our storage is full. Nothing was made and your tokens are back. Please try again a little later.";

/** Why a media job must not start (DISK_FULL_MESSAGE), or "" — it may. Unknown free space never stops a job. */
export function diskGuardWhy(freeGb: number | null | undefined, minGb: number): string {
  if (!(minGb > 0) || freeGb == null || !Number.isFinite(freeGb)) return "";
  return freeGb < minGb ? DISK_FULL_MESSAGE : "";
}

/** THE ENGINE'S WORKING COPIES — the one kind of file the owner said may be cleared (12-20): a lean take's room-sound copy
 *  ("-amb.mp4"), its end-fade copies ("-end.mp4", "-amb-end.mp4"), and the sound model's raw file a room's bed is made from
 *  ("amb-…-raw.wav"). Never a take itself, never a film, never a picture. (Whether one is still NAMED by a film's record or a
 *  job is the caller's to check: web.lab.disk.tsx keeps every named one.) */
export function isWorkingCopy(name: string): boolean {
  return /^lean-.+-(?:amb|amb-end|end)\.mp4$/.test(name) || /^amb-.+-raw\.wav$/.test(name);
}

/** Every media file name in a stored text (a film's record, a job's checkpoints), added to `into`. */
export function namesIn(text: string | null | undefined, into: Set<string>): Set<string> {
  for (const m of String(text || "").matchAll(/[A-Za-z0-9_.{}-]+\.(?:mp4|mov|webm|jpe?g|png|webp|gif|wav|mp3|m4a|aac|zip)/g)) into.add(m[0]);
  return into;
}

/** A file name's KIND, for the admin disk report (web.lab.disk.tsx): a job id → {job}, a long hex id → *, a run of digits
 *  → #, any other long id → ~ — so "tm-1797729192130-b80599594a18.mp4" and every film like it read "tm-#-*.mp4". */
export function diskKindOf(name: string): string {
  const dot = name.lastIndexOf(".");
  const stem = dot > 0 ? name.slice(0, dot) : name, ext = dot > 0 ? name.slice(dot) : "";
  const tok = (t: string): string =>
    /^c[a-z0-9]{24}$/.test(t) ? "{job}"
    : /^\d+$/.test(t) ? "#"
    : /^[0-9a-f]{8,}$/i.test(t) ? "*"
    : t.length >= 16 && /^[A-Za-z0-9]+$/.test(t) ? "~"
    : t.replace(/\d+/g, "#");
  return stem.split(/([-_.])/).map((p, i) => (i % 2 ? p : tok(p))).join("") + ext;
}
