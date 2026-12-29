/**
 * A MAKER'S OWN AVATAR, BUILT INTO A KLING ELEMENT AT FIRST USE (2026-12-14 — the owner: "get custom creatures and avatars on
 * there"; LEAN_CUSTOM, lean-scenes.ts → leanCastOf). Its portrait and three frames of its own turnaround, made by our ffmpeg
 * (take-elements.ts → elementPictureArgs) into /renders under the row and the turnaround's updatedAt — made once, kept, $0.
 * Read only from the lean path, when a film is made: never at Register, never on a page. Null when it cannot be built: the
 * lean path then makes the film today's way.
 */
import fs from "node:fs";
import path from "node:path";
import { customCastFor } from "./custom-avatars.server";
import { runFfmpeg } from "./ugc-ad-pipeline.server";
import { ELEMENT_PICTURES, TURN_ANGLES, elementPictureArgs, ownElementName, ownFigureReady, ownTurnFrame, turnFrameAt, turnFrameName } from "./take-elements";
import { stockSpin } from "./presenter-kits";
import SOAP_ANGLES from "./soap-film-angles.json";
import { soapElementName, soapFilmFace, soapFilmStars, soapIdOfFace, soapInFilmsMode, soapStarId } from "./soap-film-cast";

const RENDERS = () => path.join(process.cwd(), "data", "renders");
const bare = (u: string): string => String(u || "").split(/[?#]/)[0];

/** The portraits of this shop's own avatars with a turnaround ready — what leanCastOf's `figure` is read from. */
export async function ownFigureFaces(shopId: string): Promise<string[]> {
  return [...(await customCastFor(shopId)).filter((c) => c.img && ownFigureReady(c, process.env)).map((c) => bare(c.img)), ...soapFigureFaces()];
}

/* SOAP ACTORS AS FIGURES (soap-film-cast.ts — the owner, 2026-12-29: "Animal cast is compatible with acted cast"). A shelf
 * soap actor with a 3D turn on disk is listed with the shop's own figures, and its four pictures are cut from that turn the
 * first time a film needs them: all four from the turn (frame 0 is the front — the whole body, ears and all, on the actors'
 * grey), kept under /renders by the kit's version, so a re-made turn makes a new set. $0: our own ffmpeg. SOAP_IN_FILMS=off: none.
 * WHICH FRAME IS WHICH ANGLE is measured, not counted (soap-film-angles.json — [three-quarter, profile, the other three-quarter],
 * read off each turn's own shoulders 2026-12-29): these turns start fast and end slow, so "frame 8 of 60" was anything from
 * a quarter turn to a full profile. An actor with no entry, or a re-made turn it no longer fits, gets the counted frames. */
export const soapFigureFaces = (): string[] =>
  soapInFilmsMode(process.env) === "off" ? [] : soapFilmStars((kit) => !!stockSpin(kit)).map((a) => soapFilmFace(a.id));

export async function soapElementSet(id: string): Promise<{ front: string; refs: string[] } | null> {
  const spin = soapInFilmsMode(process.env) === "off" ? null : stockSpin(soapStarId(id));
  if (!spin) return null;
  const kit = path.join(process.cwd(), "public", "kits", soapStarId(id));
  const dir = RENDERS();
  const v = Number(/v=(\d+)/.exec(spin.q)?.[1]) || 1;
  const made: Record<string, string> = {};
  const said = (SOAP_ANGLES as Record<string, number[]>)[id];
  const measured = Array.isArray(said) && said.length === 3 && said.every((k) => Number.isInteger(k) && k > 0 && k < spin.n) ? said : null;
  // (the files in the engine's order: q-left, q-right, profile — the measured list is [three-quarter, profile, other three-quarter])
  const frames: Record<string, number> = measured
    ? { [ELEMENT_PICTURES.front]: 0, "q-left.jpg": measured[0], "profile.jpg": measured[1], "q-right.jpg": measured[2] }
    : Object.fromEntries([[ELEMENT_PICTURES.front, 0], ...TURN_ANGLES.map(([file, deg]): [string, number] => [file, turnFrameAt(spin.n, deg)])]);
  const jobs: Array<[string, number]> = [ELEMENT_PICTURES.front, ...ELEMENT_PICTURES.refs].map((file): [string, number] => [file, frames[file] ?? 0]);
  for (const [file, frame] of jobs) {
    const name = soapElementName(id, v, measured ? "m" : "c", file);
    const out = path.join(dir, name);
    if (!fs.existsSync(out)) {
      const src = path.join(kit, turnFrameName(frame));
      if (!fs.existsSync(src)) return null;
      try { fs.mkdirSync(dir, { recursive: true }); } catch { /* it is there */ }
      const r = await runFfmpeg(elementPictureArgs(src, out, "turn"));
      if (r.status !== 0 || !fs.existsSync(out)) { try { fs.rmSync(out, { force: true }); } catch { /* not there */ } return null; }
    }
    made[file] = `/renders/${name}`;
  }
  return { front: made[ELEMENT_PICTURES.front], refs: ELEMENT_PICTURES.refs.map((f) => made[f]).filter(Boolean) };
}

/** The element set of the avatar with this portrait: { front, refs } as /renders addresses, or null. */
export async function ownElementSet(shopId: string, face: string): Promise<{ front: string; refs: string[] } | null> {
  const soap = soapIdOfFace(face);
  if (soap) return soapElementSet(soap);
  const c = (await customCastFor(shopId)).find((x) => bare(x.img) === bare(face) && ownFigureReady(x, process.env));
  const spin = c?.spins.find((s) => s.look === 0 && s.state === "ready");
  if (!c || !spin) return null;
  const dir = RENDERS();
  const stamp = new Date(spin.updatedAt).getTime();
  const made: Record<string, string> = {};
  const jobs: Array<[string, string, "portrait" | "turn"]> = [
    [ELEMENT_PICTURES.front, path.join(dir, path.basename(bare(c.img))), "portrait"],
    ...TURN_ANGLES.map(([file, deg]): [string, string, "turn"] => [file, path.join(dir, ownTurnFrame(c.rowId, spin.frames, deg)), "turn"]),
  ];
  for (const [file, src, kind] of jobs) {
    const name = ownElementName(c.rowId, stamp, file);
    const out = path.join(dir, name);
    if (!fs.existsSync(out)) {
      if (!fs.existsSync(src)) return null;
      const r = await runFfmpeg(elementPictureArgs(src, out, kind));
      if (r.status !== 0 || !fs.existsSync(out)) { try { fs.rmSync(out, { force: true }); } catch { /* not there */ } return null; }
    }
    made[file] = `/renders/${name}`;
  }
  return { front: made[ELEMENT_PICTURES.front], refs: ELEMENT_PICTURES.refs.map((f) => made[f]).filter(Boolean) };
}
