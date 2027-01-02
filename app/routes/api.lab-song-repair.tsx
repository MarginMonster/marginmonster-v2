/* THE OPERATOR'S BENCH FOR REPAIRING A SONG (lib/song-repair.server.ts): one of our own finished songs, one part sung again or a new beat
 * under it, to be HEARD before any customer sees a button for it. Spends real money (11¢ a part, 51¢ a beat), so it is the admin's only. */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { json, type ActionFunctionArgs, type LoaderFunctionArgs } from "@remix-run/node";
import { isAdminEmail } from "../lib/admin.server";
import { getWebIdentity } from "../lib/web-auth.server";

const DIR = () => path.join(process.cwd(), "data", "renders");
const fileOf = (id: string) => path.join(DIR(), `songrepair-${id}.json`);

async function notOperator(request: Request) {
  const id = await getWebIdentity(request);
  if (!id) return json({ error: "Sign in first." }, { status: 401 });
  return isAdminEmail(id.account.email) ? null : json({ error: "Not found" }, { status: 404 });
}

export async function loader({ request }: LoaderFunctionArgs) {
  const no = await notOperator(request);
  if (no) return no;
  const id = (new URL(request.url).searchParams.get("id") || "").trim();
  if (!/^[a-f0-9]{12}$/.test(id) || !fs.existsSync(fileOf(id))) return json({ error: "No such run" }, { status: 404 });
  return json(JSON.parse(fs.readFileSync(fileOf(id), "utf8")), { headers: { "Cache-Control": "no-store" } });
}

export async function action({ request }: ActionFunctionArgs) {
  const no = await notOperator(request);
  if (no) return no;
  const form = await request.formData();
  const song = path.basename(String(form.get("song") || "").split("?")[0]);
  if (!/^[\w.-]+\.mp3$/.test(song) || !fs.existsSync(path.join(DIR(), song))) return json({ error: "No such song" }, { status: 400 });
  const beat = String(form.get("beat") || "").trim(), words = String(form.get("words") || "").trim();
  const startMs = Number(form.get("startMs")), endMs = Number(form.get("endMs"));
  const { MIN_REPAIR_MS, remixBeat, repairPart } = await import("../lib/song-repair.server");
  if (!words) return json({ error: "No words" }, { status: 400 });
  if (!beat && !(Number.isFinite(startMs) && endMs - startMs >= MIN_REPAIR_MS)) return json({ error: "A part has to be three seconds or longer" }, { status: 400 });
  const { publicWebUrl } = await import("../lib/public-url");
  const songUrl = `${publicWebUrl()}/renders/${song}`;
  const id = crypto.randomBytes(6).toString("hex"), t0 = Date.now();
  const save = (o: Record<string, unknown>) => { try { fs.writeFileSync(fileOf(id), JSON.stringify({ id, song, ...(beat ? { beat } : { startMs, endMs }), words, ...o, tookSec: Math.round((Date.now() - t0) / 1000) })); } catch { /* a bench file */ } };
  save({ state: "working" });
  void (async () => {
    try { save({ state: "done", url: beat ? await remixBeat({ songUrl, beat, words }) : await repairPart({ songUrl, startMs, endMs, words }) }); }
    catch (e) { save({ state: "failed", error: (e instanceof Error ? e.message : String(e)).slice(0, 400) }); }
  })();
  return json({ id });
}
