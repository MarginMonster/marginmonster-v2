/* HEAR THE BEAT YOU DESCRIBED — before a word is sung (the owner, 2027-01-02: "This needs to feel like a BEAT CREATOR, fully unique").
 * A RESOURCE route (no component). For the operator until he has used it and said it replaces the style picker.
 *
 *   POST  genre, style (optional), pick (JSON: feel, has[], speed, own — beat-maker.ts) → { job } — a ticket — or { error }
 *   GET   ?id=<ticket> → { state, payload?: { beat: { url } } | { error } }
 *
 * What is heard is a thirty-second beat with no voice. The song is then written and sung to the same description (mv-songcraft.ts takes
 * it as the sound note): a fresh take of that beat, not this recording — the singing engines take no audio in. */
import { json, type ActionFunctionArgs, type LoaderFunctionArgs } from "@remix-run/node";
import { getWebIdentity } from "../lib/web-auth.server";
import { isAdminEmail } from "../lib/admin.server";
import { beatPrompt, cleanPick } from "../lib/beat-maker";

const FAILED = "We couldn't make that beat. Try again in a moment.";

export async function loader({ request }: LoaderFunctionArgs) {
  const who = await getWebIdentity(request);
  if (!who) return json({ error: "Sign in first." }, { status: 401 });
  const { scriptJobState } = await import("../lib/script-jobs.server");
  return json(scriptJobState(who.shop.id, new URL(request.url).searchParams.get("id")), { headers: { "Cache-Control": "no-store" } });
}

export async function action({ request }: ActionFunctionArgs) {
  const who = await getWebIdentity(request);
  if (!who) return json({ error: "Sign in first." }, { status: 401 });
  if (!isAdminEmail(who.account.email)) return json({ error: "The beat creator is not open yet." }, { status: 403 });
  const form = await request.formData();
  const { genreOrDefault, GENRES } = await import("../lib/film-engine.server");
  const { subgenreOf } = await import("../lib/mv-songcraft");
  const genre = genreOrDefault(String(form.get("genre") || "").slice(0, 20));
  let sent: unknown = {};
  try { sent = JSON.parse(String(form.get("pick") || "{}")); } catch { /* the kind's own start */ }
  const prompt = beatPrompt({ genreLabel: GENRES[genre].label, style: subgenreOf(genre, String(form.get("style") || "").slice(0, 30))?.sound, pick: cleanPick(sent, genre) });
  const { beatToDisk, mayMakeBeat, BEATS_A_DAY } = await import("../lib/beat-maker.server");
  if (!mayMakeBeat(who.shop.id)) return json({ error: `That's ${BEATS_A_DAY} beats today. More tomorrow.` }, { status: 429 });
  const { startScriptJob } = await import("../lib/script-jobs.server");
  const job = startScriptJob(who.shop.id, "beat", async () => json({ beat: { url: `/renders/${await beatToDisk(prompt)}` } }), { error: FAILED }, "song");
  return json({ job });
}
