/* Draw the portrait of a PREVIEW stock character (app/lib/stock-characters.ts → PREVIEW_STOCK_CHARACTERS)
 * into public/avatars/<id>_0.jpg — the picture the cast page shows and every film is cast from. Run on a
 * developer machine; the file is committed, so production never spends anything on the stock cast.
 *
 *   npx vite-node scripts/draw-stock-portraits.ts -- [--redo] [--from <picture>] id [id …]
 *
 *   --from <picture>  do not draw: install this picture as the ONE id's portrait (the owner's own pick)
 *   --redo            draw again over a portrait that is already there (otherwise it is skipped)
 *
 * One picture each on the everyday image model the character previews use (bytedance/seedream-4.5,
 * about 4 cents, 3:4), from the character's own `desc` — so the words in the roster ARE the picture.
 * A prompt the model's safety filter refuses is REPORTED and left alone: never reworded to get it through.
 * Then build the kit:  npx vite-node scripts/build-presenter-kits.ts -- <id>
 *
 * REPLICATE_API_TOKEN is read from the environment or .env and never printed. */

import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { PREVIEW_STOCK_CHARACTERS } from "../app/lib/stock-characters";

const root = process.cwd();
const env: Record<string, string> = {};
const envFile = path.join(root, ".env");
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, "utf8").split(/\r?\n/)) {
    const m = /^([A-Z0-9_]+)=(.*)$/.exec(line);
    if (m) env[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
  }
}
const token = process.env.REPLICATE_API_TOKEN || env.REPLICATE_API_TOKEN || "";

const argv = process.argv.slice(2).filter((a) => a !== "--");
const redo = argv.includes("--redo");
const fromAt = argv.indexOf("--from");
const from = fromAt >= 0 ? argv[fromAt + 1] : "";
const ids = argv.filter((a, i) => !a.startsWith("--") && argv[i - 1] !== "--from");

const MODEL = "bytedance/seedream-4.5";
/** The stock portraits' own canvas (public/avatars/mary_0.jpg and the rest). */
const W = 864, H = 1184;

const FRAME = "The whole figure is in frame from the top of the head to the feet, standing, facing the camera, arms at the sides, nothing in the hands, centred, with a little space above the head and below the feet.";
const REAL = "It is PHOTOGRAPHED, as real as a frame of a film, with fine film grain — never CGI, a 3D render, an illustration or concept art.";
// (what must not be there is never NAMED: told "No blood", Seedream put a drop of it on the floor of six pictures in nine
//  and down one zombie's chin — 2026-12-12; character-prompts.ts found the same of fangs. It is said as what IS there.)
const STUDIO = "Plain seamless mid-grey studio backdrop and a clean, bare, spotless floor, moody soft light. Nothing but the figure and the empty backdrop is in the picture.";

/** The words one portrait is drawn from. */
export function stockPortraitPrompt(a: { desc: string; kind?: string; legend?: boolean }): string {
  const who = `A full-body photograph of ${a.desc}.`;
  const what = a.kind !== "monster"
    ? "A real person, in exactly those clothes."
    : a.legend
      ? "It is real, as a film would build it in practical effects: real fur, hair, skin and cloth. Every detail in those words is shown exactly as written, and nothing is added that changes what it is."
      : "They look like a real human being, with an ordinary human body: the ONLY things wrong with them are the ones those words name — each shown plainly and unmistakably, never toned down — and nothing more monstrous is added. Their skin is whole, unbroken and dry, and the only marks on them and their clothes are dry earth and dust.";
  return [who, what, FRAME, REAL, STUDIO].join(" ");
}

/** Any picture → the stock portrait canvas (scaled to cover it, cropped about the centre). */
function install(src: string, out: string): void {
  const r = spawnSync("ffmpeg", ["-v", "error", "-y", "-i", src, "-vf", `scale=${W}:${H}:force_original_aspect_ratio=increase:flags=lanczos,crop=${W}:${H}`, "-frames:v", "1", "-q:v", "2", out], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`ffmpeg failed: ${(r.stderr || "").slice(-300)}`);
}

async function draw(prompt: string): Promise<string> {
  const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
  const res = await fetch(`https://api.replicate.com/v1/models/${MODEL}/predictions`, { method: "POST", headers, body: JSON.stringify({ input: { prompt, aspect_ratio: "3:4", size: "2K", max_images: 1 } }) });
  if (!res.ok) throw new Error(`create ${res.status}: ${(await res.text()).slice(0, 240)}`);
  let j = (await res.json()) as { id?: string; status?: string; output?: unknown; error?: unknown };
  const started = Date.now();
  while (j.status !== "succeeded") {
    if (j.status === "failed" || j.status === "canceled") throw new Error(String(j.error || j.status).slice(0, 300));
    if (Date.now() - started > 5 * 60_000) throw new Error("timed out");
    await new Promise((r) => setTimeout(r, 3000));
    const poll = await fetch(`https://api.replicate.com/v1/predictions/${j.id}`, { headers });
    if (poll.ok) j = (await poll.json()) as typeof j;
  }
  const out = Array.isArray(j.output) ? j.output[0] : j.output;
  if (typeof out !== "string" || !out) throw new Error("finished with no picture");
  return out;
}

if (!ids.length) { console.error("which character? (an id from PREVIEW_STOCK_CHARACTERS)"); process.exit(1); }
if (from && ids.length !== 1) { console.error("--from installs ONE character's portrait"); process.exit(1); }
if (!from && !token) { console.error("REPLICATE_API_TOKEN is not set (.env)"); process.exit(1); }

const failed: string[] = [];
for (const id of ids) {
  const a = PREVIEW_STOCK_CHARACTERS.find((x) => x.id === id);
  if (!a) { console.error(`[${id}] not a preview stock character`); failed.push(id); continue; }
  const out = path.join(root, "public", "avatars", `${id}_0.jpg`);
  if (fs.existsSync(out) && !redo) { console.log(`[${id}] portrait already there — skipping (--redo draws it again)`); continue; }
  try {
    if (from) {
      install(path.resolve(from), out);
      console.log(`[${id}] installed from ${path.basename(from)}`);
      continue;
    }
    const url = await draw(stockPortraitPrompt(a));
    const raw = path.join(root, "public", "avatars", `.${id}-${process.pid}.tmp.jpg`);
    try {
      const pic = await fetch(url);
      if (!pic.ok) throw new Error(`download ${pic.status}`);
      fs.writeFileSync(raw, Buffer.from(await pic.arrayBuffer()));
      install(raw, out);
    } finally { fs.rmSync(raw, { force: true }); }
    console.log(`[${id}] drawn (1 picture on ${MODEL.split("/")[1]})`);
  } catch (e) {
    failed.push(id);
    console.error(`[${id}] NOT drawn: ${e instanceof Error ? e.message : e}`);
  }
}
console.log(failed.length ? `done — FAILED: ${failed.join(", ")}` : "done");
process.exit(failed.length ? 1 : 0);
