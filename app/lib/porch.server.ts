/* A MEMBER'S OWN PORCHES (round 4, 2026-12-13 — the doorbell's "Where": "Create a porch" and "Upload your porch").
 *
 * Kept the way a character's previews are (character-preview.server.ts): the pictures beside the member's other uploads
 * (/uploads/<shop>-porch-<hex>.jpg — unguessable names, the uploads route's only door), and ONE small file per shop
 * that says which are theirs. No table: a porch is only ever a picture and a few words.
 *
 *   at     when each of the day's free previews was TAKEN — reserved before the picture is drawn, in the same tick as
 *          the check, so a burst of requests cannot all slip under the cap (the app's owner: no cap).
 *   made   previews not yet kept: the words each was drawn from. "Use it" reads the words from HERE, never the page.
 *   list   the member's porches: id, name, words (a made one's), the picture, when.
 *
 * PRIVATE: a porch is listed for its own shop only, and the server takes a porch key from the page only when it is a
 * stock porch or one of THIS shop's (ownPorchRoom). Deleted: the picture is removed from the disk with its entry. */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { isServableUploadName, shopSlug, uploadFileName } from "./upload-names.ts";
import { PORCH_OWN, isPorch, ownPorchId, porchSpotOf } from "./house-cam.ts";
import { PORCH_KEEP_MAX, PORCH_PREVIEWS_PER_DAY, porchCreatePrompt, porchNameOf, porchWordsOf } from "./porches.ts";

export type OwnPorch = { id: string; name: string; words: string; file: string; at: number; kind: "made" | "upload" };
type Ledger = { at: number[]; made: Record<string, { words: string; at: number }>; list: OwnPorch[] };

const uploadsDir = () => {
  const dir = path.join(process.cwd(), "data", "renders", "uploads");
  fs.mkdirSync(dir, { recursive: true });
  return dir;
};
const ledgerFile = (shopId: string) => path.join(uploadsDir(), `porches-${shopSlug(shopId)}.json`);
/** A picture of THIS shop's porches (made or uploaded), by its name — checked, never trusted. */
const ownsFile = (shopId: string, name: string): boolean => !!name && isServableUploadName(name) && name.startsWith(`${shopSlug(shopId)}-porch-`);
const removeFile = (name: string) => { if (isServableUploadName(name)) { try { fs.unlinkSync(path.join(uploadsDir(), name)); } catch { /* already gone */ } } };
/** A preview nobody kept is removed after this long. */
const KEEP_PREVIEW_MS = 2 * 24 * 60 * 60 * 1000;

function readLedger(shopId: string): Ledger {
  let raw: Record<string, unknown> = {};
  try { raw = JSON.parse(fs.readFileSync(ledgerFile(shopId), "utf8")) || {}; } catch { /* none yet */ }
  const since = Date.now() - 24 * 60 * 60 * 1000;
  const at = Array.isArray(raw.at) ? raw.at.filter((x): x is number => typeof x === "number" && x > since) : [];
  const made: Ledger["made"] = {};
  if (raw.made && typeof raw.made === "object") {
    for (const [file, r] of Object.entries(raw.made as Record<string, { words?: unknown; at?: unknown }>)) {
      if (ownsFile(shopId, file) && r && typeof r === "object") made[file] = { words: porchWordsOf(r.words), at: typeof r.at === "number" ? r.at : 0 };
    }
  }
  const list: OwnPorch[] = Array.isArray(raw.list)
    ? (raw.list as Array<Partial<OwnPorch>>).filter((p) => p && /^[a-z0-9]{6,40}$/.test(String(p.id)) && ownsFile(shopId, String(p.file)))
      .map((p) => ({ id: String(p.id), name: porchNameOf(p.name) || "My porch", words: porchWordsOf(p.words), file: String(p.file), at: typeof p.at === "number" ? p.at : 0, kind: p.kind === "made" ? "made" as const : "upload" as const }))
    : [];
  return { at, made, list };
}
function writeLedger(shopId: string, l: Ledger): void {
  try { fs.writeFileSync(ledgerFile(shopId), JSON.stringify(l)); } catch (e) { console.error(`[porch] the shop's porches could not be written: ${e instanceof Error ? e.message.slice(0, 120) : e}`); }
}

/** The member's porches, newest first, as the page shows them. */
export function ownPorches(shopId: string): Array<{ key: string; name: string; img: string; kind: OwnPorch["kind"] }> {
  return readLedger(shopId).list.slice().sort((a, b) => b.at - a.at).map((p) => ({ key: `${PORCH_OWN}${p.id}`, name: p.name, img: `/uploads/${p.file}`, kind: p.kind }));
}
/** One of THIS shop's porches, from its room key — undefined for anyone else's, or one that is gone. */
export function ownPorch(shopId: string, key: unknown): OwnPorch | undefined {
  const id = ownPorchId(key);
  return id ? readLedger(shopId).list.find((p) => p.id === id && fs.existsSync(path.join(uploadsDir(), p.file))) : undefined;
}
/** The picture a member's porch is filmed from (its /uploads address), or undefined. */
export const ownPorchPic = (shopId: string, key: unknown): string | undefined => { const p = ownPorch(shopId, key); return p ? `/uploads/${p.file}` : undefined; };
/** THE SERVER DECIDES THE PORCH (never the page): a stock porch's key as it is; one of THIS shop's own; anything else —
 *  another shop's, a deleted one, a made-up key — is the first porch. Not a porch at all: undefined. */
export function ownPorchRoom(shopId: string, key: unknown): string | undefined {
  const k = String(key ?? "").trim().toLowerCase();
  if (!isPorch(k)) return undefined;
  if (porchSpotOf(k)) return k;
  return ownPorch(shopId, k) ? k : "porch";
}

/** How many free previews this shop has left today. */
export const porchPreviewsLeft = (shopId: string): number => Math.max(0, PORCH_PREVIEWS_PER_DAY - readLedger(shopId).at.length);
/** TAKE one of today's previews (counted before anything is awaited); a function that gives it back, or null. */
export function reservePorchPreview(shopId: string, unlimited = false): (() => void) | null {
  const l = readLedger(shopId);
  // (previews nobody kept, after two days: their pictures go)
  const old = Date.now() - KEEP_PREVIEW_MS;
  for (const [file, r] of Object.entries(l.made)) if (r.at < old) { removeFile(file); delete l.made[file]; }
  if (!unlimited && l.at.length >= PORCH_PREVIEWS_PER_DAY) { writeLedger(shopId, l); return null; }
  const stamp = Date.now() + Math.random();
  l.at.push(stamp);
  writeLedger(shopId, l);
  let done = false;
  return () => {
    if (done) return;
    done = true;
    const cur = readLedger(shopId);
    writeLedger(shopId, { ...cur, at: cur.at.filter((x) => x !== stamp) });
  };
}

const newFile = (shopId: string) => uploadFileName(shopId, crypto.randomBytes(8).toString("hex"), "jpg", "porch");

/** A FREE PREVIEW of a porch from the member's words: one picture on the everyday model (about 4¢). Returns its name. */
export async function makePorchPreview(shopId: string, words: string): Promise<string> {
  const { repRun } = await import("./image-generation.server");
  const url = await repRun("google/nano-banana", { prompt: porchCreatePrompt(words), aspect_ratio: "16:9", output_format: "jpg" }, 150_000);
  const r = await fetch(url);
  if (!r.ok) throw new Error(`[porch] the preview could not be fetched (${r.status})`);
  const buf = Buffer.from(await r.arrayBuffer());
  if (buf.length < 1000 || buf[0] !== 0xff || buf[1] !== 0xd8) throw new Error("[porch] the preview is not a picture");
  const file = newFile(shopId);
  fs.writeFileSync(path.join(uploadsDir(), file), buf);
  const l = readLedger(shopId);
  l.made[file] = { words: porchWordsOf(words), at: Date.now() };
  writeLedger(shopId, l);
  return file;
}
/** A preview of THIS shop's that has not been kept yet: its words, else undefined. */
export const porchPreviewWords = (shopId: string, file: string): string | undefined => (ownsFile(shopId, file) ? readLedger(shopId).made[file]?.words : undefined);

/** Too many kept: the member deletes one first. */
export const porchesFull = (shopId: string): boolean => readLedger(shopId).list.length >= PORCH_KEEP_MAX;

/** KEEP a preview as one of their porches ("Use it"). Its words are the ledger's, never the page's. */
export function keepPorchPreview(shopId: string, file: string, name: unknown): OwnPorch | null {
  const l = readLedger(shopId);
  const rec = ownsFile(shopId, file) ? l.made[file] : undefined;
  if (!rec || !fs.existsSync(path.join(uploadsDir(), file)) || l.list.length >= PORCH_KEEP_MAX) return null;
  delete l.made[file];
  const p: OwnPorch = { id: crypto.randomBytes(6).toString("hex"), name: porchNameOf(name) || "My porch", words: rec.words, file, at: Date.now(), kind: "made" };
  l.list.push(p);
  writeLedger(shopId, l);
  return p;
}
/** KEEP an uploaded photo, already drawn again with nothing carried over (upright-photo.server.ts → reencodeStill). */
export function keepPorchUpload(shopId: string, jpg: Buffer, name: unknown): OwnPorch | null {
  const l = readLedger(shopId);
  if (l.list.length >= PORCH_KEEP_MAX) return null;
  const file = newFile(shopId);
  fs.writeFileSync(path.join(uploadsDir(), file), jpg);
  const p: OwnPorch = { id: crypto.randomBytes(6).toString("hex"), name: porchNameOf(name) || "My porch", words: "", file, at: Date.now(), kind: "upload" };
  l.list.push(p);
  writeLedger(shopId, l);
  return p;
}
/** DELETE one of their porches: its entry and its picture. False when it is not theirs (or already gone). */
export function deleteOwnPorch(shopId: string, key: unknown): boolean {
  const id = ownPorchId(key);
  const l = readLedger(shopId);
  const p = id ? l.list.find((x) => x.id === id) : undefined;
  if (!p) return false;
  removeFile(p.file);
  writeLedger(shopId, { ...l, list: l.list.filter((x) => x.id !== p.id) });
  return true;
}
