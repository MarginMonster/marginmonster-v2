/* THE OPERATOR'S LOOK AT A SONG'S GESTURES (lib/mv-hands.ts) before a video is paid for: one of our own songs and its scenes in, the words
 * picked, their seconds and what the hands do out — and the very words the filming engine would be told. Two or three cents; nothing is filmed. */
import fs from "node:fs";
import path from "node:path";
import { json, type ActionFunctionArgs } from "@remix-run/node";
import { isAdminEmail } from "../lib/admin.server";
import { getWebIdentity } from "../lib/web-auth.server";

export const loader = () => json({ error: "Not found" }, { status: 404 });
export async function action({ request }: ActionFunctionArgs) {
  const who = await getWebIdentity(request);
  if (!who || !isAdminEmail(who.account.email)) return json({ error: "Not found" }, { status: 404 });
  const form = await request.formData();
  const file = path.basename(String(form.get("song") || "").split("?")[0]), full = path.join(process.cwd(), "data", "renders", file);
  if (!/^[\w.-]+\.mp3$/.test(file) || !fs.existsSync(full)) return json({ error: "No such song" }, { status: 400 });
  let scenes: Array<{ visual: string; caption?: string; kind?: string }> = [];
  try { scenes = JSON.parse(String(form.get("scenes") || "[]")); } catch { /* refused below */ }
  if (!Array.isArray(scenes) || !scenes.length || scenes.length > 40 || scenes.some((s) => typeof s?.visual !== "string")) return json({ error: "No scenes" }, { status: 400 });
  const D = Number(form.get("sceneSeconds")) === 10 ? 10 : 5;
  const { genreOrDefault, GENRES } = await import("../lib/film-engine.server");
  const { handsFor } = await import("../lib/mv-hands.server");
  const { handsPerform } = await import("../lib/mv-hands");
  const { publicWebUrl } = await import("../lib/public-url");
  const genre = genreOrDefault(String(form.get("genre") || "")), g = GENRES[genre], t0 = Date.now();
  const hits = await handsFor({ songPath: full, songUrl: `${publicWebUrl()}/renders/${file}`, captions: scenes.map((s) => s.caption || ""), shots: scenes.map((s, n) => ({ n, visual: s.visual, kind: s.kind })).filter((s) => s.kind !== "broll"), D, genre, genreLabel: g.label });
  return json({ hits, told: Object.fromEntries(Object.entries(hits).map(([n, h]) => [n, handsPerform({ genre, genreLabel: g.label, perform: g.perform, hits: h, bpm: 0 })])), tookSec: Math.round((Date.now() - t0) / 1000) });
}
