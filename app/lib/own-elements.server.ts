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
import { ELEMENT_PICTURES, TURN_ANGLES, elementPictureArgs, ownElementName, ownFigureReady, ownTurnFrame } from "./take-elements";

const RENDERS = () => path.join(process.cwd(), "data", "renders");
const bare = (u: string): string => String(u || "").split(/[?#]/)[0];

/** The portraits of this shop's own avatars with a turnaround ready — what leanCastOf's `figure` is read from. */
export async function ownFigureFaces(shopId: string): Promise<string[]> {
  return (await customCastFor(shopId)).filter((c) => c.img && ownFigureReady(c, process.env)).map((c) => bare(c.img));
}

/** The element set of the avatar with this portrait: { front, refs } as /renders addresses, or null. */
export async function ownElementSet(shopId: string, face: string): Promise<{ front: string; refs: string[] } | null> {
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
