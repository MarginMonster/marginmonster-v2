/* Build the STOCK creatures' and legends' ELEMENT pictures (app/lib/take-elements.ts → ELEMENT_FIGURE_IDS) into
 * public/cast-elements/<id>/{front,q-left,q-right,profile}.jpg — from what is already on disk: the portrait they are cast
 * with (public/avatars/<id>_0.jpg) and their measured turnaround (public/kits/<id>/sNN.webp, presenter-kits.json). Nothing is
 * generated and nothing is spent; the files are committed, as the actors' are.
 *
 *   node --experimental-strip-types scripts/build-figure-elements.ts [--force] [id …]
 *
 * A set already there is skipped (--force builds it again). LOOK at the sheet it writes beside each set before committing:
 * <id>/sheet.jpg is NOT kept — it is written to the OS temp dir. */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { ELEMENT_FIGURE_IDS, ELEMENT_PICTURES, TURN_ANGLES, elementPictureArgs, turnFrameAt, turnFrameName } from "../app/lib/take-elements.ts";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");
const kits = JSON.parse(fs.readFileSync(path.join(root, "app/lib/presenter-kits.json"), "utf8")) as Record<string, { spins?: Array<{ n: number; dir: number } | null> }>;
const args = process.argv.slice(2);
const force = args.includes("--force");
const ids = args.filter((a) => !a.startsWith("--"));
const ffmpeg = process.env.FFMPEG || "ffmpeg";
const run = (a: string[]) => { const r = spawnSync(ffmpeg, a, { encoding: "utf8" }); if (r.status !== 0) throw new Error(`ffmpeg: ${(r.stderr || "").slice(0, 300)}`); };
const sheets = fs.mkdtempSync(path.join(os.tmpdir(), "figure-elements-"));

for (const id of ids.length ? ids : ELEMENT_FIGURE_IDS) {
  if (!ELEMENT_FIGURE_IDS.includes(id)) throw new Error(`${id} is not in ELEMENT_FIGURE_IDS`);
  const spin = kits[id]?.spins?.[0];
  // (a turnaround that did not measure as one full turn — dir 0 — is used only when asked for by name with --unmeasured, after
  //  its frames were looked at: half a turn and back can still hold the three angles)
  if (!spin || !spin.n || (spin.dir !== 1 && spin.dir !== -1 && !(args.includes("--unmeasured") && ids.includes(id)))) { console.log(`${id}: SKIPPED — no measured turnaround in presenter-kits.json`); continue; }
  const out = path.join(root, "public/cast-elements", id);
  const files = [ELEMENT_PICTURES.front, ...ELEMENT_PICTURES.refs].map((f) => path.join(out, f));
  if (!force && files.every((f) => fs.existsSync(f))) { console.log(`${id}: there already`); continue; }
  fs.mkdirSync(out, { recursive: true });
  run(elementPictureArgs(path.join(root, "public/avatars", `${id}_0.jpg`), path.join(out, ELEMENT_PICTURES.front), "portrait"));
  for (const [file, deg] of TURN_ANGLES) {
    const k = turnFrameAt(spin.n, deg);
    run(elementPictureArgs(path.join(root, "public/kits", id, turnFrameName(k)), path.join(out, file), "turn"));
  }
  run(["-y", "-v", "error", ...files.flatMap((f) => ["-i", f]), "-filter_complex", "[0]scale=-2:400[a];[1]scale=-2:400[b];[2]scale=-2:400[c];[3]scale=-2:400[d];[a][b][c][d]hstack=4", "-frames:v", "1", path.join(sheets, `${id}.jpg`)]);
  console.log(`${id}: built (frames ${TURN_ANGLES.map(([, d]) => turnFrameAt(spin.n, d)).join(", ")} of ${spin.n})`);
}
console.log(`sheets: ${sheets}`);
