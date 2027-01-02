/* HEAR THE BEAT YOU DESCRIBED — before a word is sung (the owner, 2027-01-02: "This needs to feel like a BEAT CREATOR, fully unique").
 * A RESOURCE route (no component). For the operator until he has used it and said it replaces the style picker.
 *
 *   POST  genre, style (optional), pick (JSON: feel, has[], speed, own — beat-maker.ts) → { job } — a ticket — or { error }
 *   POST  intent=edit, from (the beat being heard), ops (harder,softer,bass,faster,slower) and/or say (their words) + the three above
 *         → { job }: THE SAME BEAT, changed ("I edited it to be 'harder' … and it made a totally different beat")
 *   POST  intent=save, from, name, note, genre → { saved: true } — its spot in the Archive, under its name
 *   GET   ?id=<ticket> → { state, payload?: { beat: { url } } | { error } }
 *   GET   ?tempo=<beat file> → { bpm } — the recording's measured tempo
 *
 * What is heard is a thirty-second beat. The song is then written and sung to the same description (mv-songcraft.ts takes it as the
 * sound note): a fresh take of that beat, not this recording — the singing engines take no audio in. */
import { json, type ActionFunctionArgs, type LoaderFunctionArgs } from "@remix-run/node";
import { getWebIdentity } from "../lib/web-auth.server";
import { isAdminEmail } from "../lib/admin.server";
import { BEAT_NAME_MAX, beatFileOk, beatPrompt, cleanOps, cleanPick, cleanSay, editPrompt } from "../lib/beat-maker";

const FAILED = "We couldn't make that beat. Try again in a moment.";
const CHANGE_FAILED = "We couldn't change that beat. Try again in a moment.";

export async function loader({ request }: LoaderFunctionArgs) {
  const who = await getWebIdentity(request);
  if (!who) return json({ error: "Sign in first." }, { status: 401 });
  // (?tempo=<a beat file of ours>: its measured tempo, for the page's count of how many lines fit over it)
  const tempo = new URL(request.url).searchParams.get("tempo");
  if (tempo) {
    if (!isAdminEmail(who.account.email)) return json({ bpm: 0 });
    const { beatTempo } = await import("../lib/beat-combine.server");
    // (read at the pulse the beat was asked to be: beat-combine.ts pulseFor)
    return json({ bpm: Math.round(await beatTempo(tempo)) }, { headers: { "Cache-Control": "private, max-age=600" } });
  }
  const { scriptJobState } = await import("../lib/script-jobs.server");
  return json(scriptJobState(who.shop.id, new URL(request.url).searchParams.get("id")), { headers: { "Cache-Control": "no-store" } });
}

export async function action({ request }: ActionFunctionArgs) {
  const who = await getWebIdentity(request);
  if (!who) return json({ error: "Sign in first." }, { status: 401 });
  if (!isAdminEmail(who.account.email)) return json({ error: "The beat creator is not open yet." }, { status: 403 });
  const form = await request.formData();
  const intent = String(form.get("intent") || "make");
  const { genreOrDefault, GENRES } = await import("../lib/film-engine.server");
  const { subgenreOf } = await import("../lib/mv-songcraft");
  const genre = genreOrDefault(String(form.get("genre") || "").slice(0, 20));
  const from = String(form.get("from") || "").split("?")[0].split("/").pop() || "";
  const { beatToDisk, beatEditToDisk, saveBeat, mayMakeBeat, BEATS_A_DAY } = await import("../lib/beat-maker.server");
  if (intent === "save") {
    if (!beatFileOk(from)) return json({ error: "Make a beat first." }, { status: 400 });
    const name = String(form.get("name") || "").replace(/[\r\n\t<>]+/g, " ").replace(/\s+/g, " ").trim().slice(0, BEAT_NAME_MAX);
    if (!name) return json({ error: "Give your beat a name first." }, { status: 400 });
    try { await saveBeat({ shopId: who.shop.id, file: from, name, note: String(form.get("note") || "").slice(0, 500), genre }); }
    catch (e) { console.error(`[beat] not saved: ${e instanceof Error ? e.message.slice(0, 160) : e}`); return json({ error: "We couldn't save that beat. Try again in a moment." }, { status: 500 }); }
    return json({ saved: true, name });
  }
  let sent: unknown = {};
  try { sent = JSON.parse(String(form.get("pick") || "{}")); } catch { /* the kind's own start */ }
  const pick = cleanPick(sent, genre), style = subgenreOf(genre, String(form.get("style") || "").slice(0, 30))?.sound;
  const prompt = beatPrompt({ genreLabel: GENRES[genre].label, style, pick });
  if (!mayMakeBeat(who.shop.id)) return json({ error: `That's ${BEATS_A_DAY} beats today. More tomorrow.` }, { status: 429 });
  const { startScriptJob } = await import("../lib/script-jobs.server");
  // (what it was asked to be is kept beside the recording: the pulse its tempo is read at when a song is sung over it)
  const { notePace } = await import("../lib/beat-combine.server");
  const paced = (name: string): string => { notePace(name, pick.speed, genre); return name; };
  if (intent === "edit") {
    const ops = cleanOps(String(form.get("ops") || "").split(",")), say = cleanSay(form.get("say"));
    if (!beatFileOk(from)) return json({ error: "Make a beat first." }, { status: 400 });
    if (!ops.length && !say) return json({ error: "Say what to change first." }, { status: 400 });
    // (how much of the recording a change in their words keeps: the operator's to tune while it is his alone)
    const keep = Number(form.get("keep")) > 0 ? Math.min(0.8, Math.max(0.25, Number(form.get("keep")))) : undefined;
    const job = startScriptJob(who.shop.id, "beat", async () => json({ beat: { url: `/renders/${paced(await beatEditToDisk({ from, ops, say, prompt: say ? editPrompt({ genreLabel: GENRES[genre].label, style, pick, say }) : "", keep }))}` } }), { error: CHANGE_FAILED }, "song");
    return json({ job });
  }
  const job = startScriptJob(who.shop.id, "beat", async () => json({ beat: { url: `/renders/${paced(await beatToDisk(prompt))}` } }), { error: FAILED }, "song");
  return json({ job });
}
