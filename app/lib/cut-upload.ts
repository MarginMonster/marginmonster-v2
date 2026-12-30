/* A VIDEO OF THE MAKER'S OWN, INTO THE EDITOR (the owner, 2026-12-29: "Video in creator needs to look similar to how it does
 * now, unless the customer uploads a video, then it should mock the current video editor from archive and lay over for
 * precise video editing similar to editor"; and 12-26: "Nearly same concept honestly, just byo clip type of deal").
 * The editor (web.cut.$id.tsx) opens ANY video in the Archive, so an uploaded video becomes a piece in the Archive first:
 * web.cut.upload.tsx takes the file, makes one plain MP4 of it (upright, H.264, a size the editor plays) beside the
 * renders, records it, and answers with the piece's id; the Creator then opens the editor on it. The rules are here, pure.
 * CUT_UPLOAD = on (every member — the owner 12-30, once the editor had the Creator's Captions and Speed in it: "Make the creator editor
 *  edit section… integrated into the existing… video editor") | admin (his door only, as it first shipped) | off. */

type Env = Record<string, string | undefined>;
export type CutUpload = "off" | "admin" | "on";
export function cutUploadMode(env: Env = typeof process === "undefined" ? {} : process.env): CutUpload {
  const v = String(env.CUT_UPLOAD ?? "").trim().toLowerCase();
  return v === "admin" ? "admin" : v === "off" ? "off" : "on";
}
export const cutUploadOpen = (admin: boolean, env?: Env): boolean => { const m = cutUploadMode(env); return m === "on" || (m === "admin" && !!admin); };

/** The most a member may bring: the Creator's own ceiling for an uploaded video (web.studio.tsx, "videoedit"). */
export const CUT_UPLOAD_MAX_BYTES = 150 * 1024 * 1024;
/** …and the longest: the file is remade in the request that brings it, so it stays short enough to finish there. */
export const CUT_UPLOAD_MAX_S = 180;
/** how many videos one member brings in a day (each is kept on our disk beside their films) */
export const CUT_UPLOAD_PER_DAY = 20;
/** the kinds the picker offers */
export const CUT_UPLOAD_ACCEPT = "video/mp4,video/quicktime,video/webm";

/** The file's kind, from what the browser says it is and then from its name: mp4 | mov | webm, or "" — not a video we take. */
export function cutUploadExt(type: unknown, name: unknown): "mp4" | "mov" | "webm" | "" {
  const t = String(type || "").toLowerCase(), n = String(name || "").toLowerCase();
  if (t && !t.startsWith("video/")) return "";
  if (t === "video/webm" || n.endsWith(".webm")) return "webm";
  if (t === "video/quicktime" || n.endsWith(".mov")) return "mov";
  if (t === "video/mp4" || n.endsWith(".mp4") || n.endsWith(".m4v")) return "mp4";
  return t.startsWith("video/") ? "mp4" : "";
}

/** The name it is kept under beside the renders: one the editor's own rule reads (cut-edit.ts → altOk: letters, digits,
 *  _ and - and ".mp4"), never anything the member typed. `tag` says whose it is, `rand` makes it its own. */
export function cutUploadName(tag: string, rand: string): string {
  const clean = (s: string, n: number) => String(s || "").replace(/[^A-Za-z0-9]/g, "").slice(0, n);
  return `up-${clean(tag, 10) || "x"}-${clean(rand, 20) || "0"}.mp4`;
}

/** What the piece is called in the Archive: the file's own name without its ending, tidied; "My video" when it has none. */
export function cutUploadTitle(fileName: unknown, max = 60): string {
  // eslint-disable-next-line no-control-regex
  const base = String(fileName || "").replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim().replace(/\.[A-Za-z0-9]{2,5}$/, "").replace(/[_]+/g, " ").replace(/\s+/g, " ").trim();
  return (base || "My video").slice(0, max).trim();
}

/** Can the file be kept AS IT IS (a plain copy into an MP4, instant), or must it be remade? Only an upright H.264 picture
 *  with AAC sound (or none) is copied: a phone's sideways-flagged video would open on its side in the strip, and HEVC, VP9
 *  or ProRes do not play in every browser. Anything unsure is remade. */
export function cutUploadCopies(p: { vcodec?: string; acodec?: string; rotation?: number; w?: number; h?: number }): boolean {
  const rot = Math.abs(Math.round(Number(p.rotation) || 0)) % 360;
  const even = Number(p.w) > 0 && Number(p.h) > 0 && Number(p.w) % 2 === 0 && Number(p.h) % 2 === 0;
  return String(p.vcodec || "").toLowerCase() === "h264" && (!p.acodec || String(p.acodec).toLowerCase() === "aac") && rot === 0 && even && Math.max(Number(p.w), Number(p.h)) <= 1920;
}

/** The remake, when it is needed: upright (ffmpeg turns it as it reads), no larger than 1920 on its long side, even sides. */
export const CUT_UPLOAD_SCALE = "scale='if(gt(iw,ih),min(1920,iw),-2)':'if(gt(iw,ih),-2,min(1920,ih))':flags=bicubic,scale=trunc(iw/2)*2:trunc(ih/2)*2";
