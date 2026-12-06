/* OUR ACTORS, HANDED TO KLING AS ELEMENTS — the server part: which film a take belongs to, the take asked with its
 * actors, and each actor's Kling voice (the pure rules are take-elements.ts — read its header first).
 *
 * WHICH FILM A TAKE IS OF. A take is asked deep inside klingDialogueClip (film-dialogue.server.ts), whose every call line
 * is pinned word for word by tests and takes no new argument. The film's cast reaches it the way an encode learns it is a
 * job's (ffmpeg-turn.ts → asJob): an AsyncLocalStorage context, set around the film's own takes — generateTestMovie wraps
 * its take calls in it, and the shot editor's re-roll wraps its one (film-edit.server.ts). Four lanes make films in one
 * process, so it is never a module-wide value. Outside any context — the engine test, every other pipeline — nothing is
 * asked differently.
 *
 * THE TAKE, WITH ITS ACTORS (elementsTake). Asked FIRST, on fal's Omni reference endpoint for the host the take was going
 * to be made on (pro → pro, standard → standard; Replicate has no elements): the same start still, the end frame when the
 * shot has one, the actors in the shot as elements, the prompt with its identity sentence naming them, sound on, the
 * same length, the still's own frame. Anything that goes wrong — refused, failed, timed out, a fal key missing, a prompt
 * over 2,500 with the names in — is logged and the take is made exactly as today, by the same hosts in the same order:
 * a shot is never lost to this. Two failed in a row in one film and the film stops asking (a timed-out render is billed
 * and then bought again today's way — this bounds that). The take that was made with them says so on the log:
 * "[testmovie] <stage>: made with elements (VALENTINA, JAMAL)" — and, in a film, on the shot's own record (its `look`,
 * key "elements": take-elements.ts → elementsNote), so the piece's ?shots= record tells an element take from today's.
 * The film also tells the take who is NO face in it (`leaveOut`): the listener whose back is to us over the shoulder.
 *
 * THEIR VOICES (klingVoiceFor, ACTED_ELEMENT_VOICES, on unless "off"). The owner asked for the actors "with voice also".
 * Each actor's public/cast-elements/<id>/voice.mp3 is turned ONCE into a Kling voice id by fal's create-voice
 * ({ voice_url } → { voice_id }, $0.007) and bound to their element — in a two-shot too, which the after-the-take re-voice
 * (FreeVC, revoiceAt) never reaches. What is MEASURED of it, honestly: ONE bound take on the bench (the thirteenth film's
 * shot 10) said the line word for word, VALENTINA at 178 Hz against her sample's 195 (the unbound element takes 184–186,
 * today's 190); whether it SOUNDS like her is the owner's ear to judge (HANDOFF/films/elements-before-after.mp4) — until he
 * has, ACTED_ELEMENT_VOICES=off hands the pictures alone and keeps every voice sentence. Never bound for a cast member the
 * maker gave a voice of their own (TakeCastMember.ownVoice). Kept in the database's Setting table ("kling-voice:<id>" — no
 * schema change) and in memory, so a deploy never makes it twice; the two made on the bench are known in code
 * (take-elements.ts → KNOWN_KLING_VOICES). A voice that cannot be made is logged and the element goes without one. A take
 * that FAILS with bound voices sends the rest of that film's element takes without them; if the next one, voiceless, is
 * made, the voice ids it had are forgotten (refuseKlingVoice) and made afresh from voice.mp3 when next asked — so a voice
 * id Kling no longer takes never costs every film its elements. The re-voice after the take still runs where it ran. */
import { AsyncLocalStorage } from "node:async_hooks";
import {
  ELEMENT_CAST_IDS, ELEMENT_VOICE_FILE, KNOWN_KLING_VOICES, VOICE_SAMPLE_V, voiceFromCurrentSample, voiceSampleUrl, actedElementsOn, bindElements, elementFileUrl, elementOf, elementVoicesOn,
  elementsModelFor, elementsNote, inTake, seenFromBehind, voiceSentenceOut, type TakeCast, type TakeElement,
} from "./take-elements.ts";
import type { FalVideoOpts } from "./fal-video-body.ts";

/** What the film tells its takes beyond its cast, by the shot a take is of (its stage: "testmovie-<i>[-again|-firm|-gate<k>]",
 *  a re-roll's "regen-<i>"): `note` — the shot's record of what came of it (lookNote "elements"); `leaveOut` — who is in
 *  the frame with NO face to us (the listener over the shoulder); `only` — who a re-roll's original take was made with. */
export type TakeCastHooks = {
  note?: (shot: number, said: string) => void;
  leaveOut?: (shot: number) => ReadonlyArray<string>;
  only?: ReadonlyArray<string> | null;
};
/** A film's cast as its takes see it, and what its takes with elements have done so far (the breaker; the voices). */
export type TakeCastRun = TakeCast & {
  failedInARow: number;
  stopped: boolean;
  /** a take with bound voices failed: the rest of this film's element takes go without them */
  voicesOff: boolean;
  /** …the voices that take had, forgotten for good if the next take, without them, is made */
  doubted: Array<{ id: string; voiceId: string }>;
  hooks: TakeCastHooks;
};
const takeCast = new AsyncLocalStorage<TakeCastRun>();

/** Everything `work` does — every await, however deep — is a take of this film: its Kling takes are asked with its actors.
 *  `cast` null (nobody to hand over, or ACTED_ELEMENTS=off): `work` runs exactly as it would have. */
export function withTakeCast<T>(cast: TakeCast | TakeCastRun | null, work: () => Promise<T>): Promise<T> {
  if (!cast) return work();
  const run: TakeCastRun = "failedInARow" in cast ? cast : takeCastRun(cast)!;
  return takeCast.run(run, work);
}
/** The film whose take this is — null outside one. */
export const takeCastNow = (): TakeCastRun | null => takeCast.getStore() || null;
/** One run per film: its takes share the breaker. (withTakeCast called with this keeps the same run.) */
export const takeCastRun = (cast: TakeCast | null, hooks: TakeCastHooks = {}): TakeCastRun | null =>
  (cast ? { ...cast, failedInARow: 0, stopped: false, voicesOff: false, doubted: [], hooks } : null);
/** The shot a take is of, by its stage ("testmovie-5-firm" → 5, "regen-2" → 2); -1 for none. */
export const shotOfStage = (stage: string): number => { const m = /^(?:testmovie|regen)-(\d+)/.exec(String(stage || "")); return m ? Number(m[1]) : -1; };

/** Two failed takes with elements in a row, in one film: the rest of it is made today's way. */
export const ELEMENTS_STOP_AFTER = 2;

export type ElementsDeps = {
  falEnabled: () => boolean;
  submit: (model: string, opts: FalVideoOpts) => Promise<string>;
  poll: (model: string, requestId: string, maxMs?: number) => Promise<string>;
  /** the actor's Kling voice id, "" for none */
  voiceFor: (id: string) => Promise<string>;
  /** a voice id Kling is doubted to take any more: forgotten, made afresh when next asked (refuseKlingVoice) */
  refuse?: (id: string, voiceId: string) => void;
  base: () => string;
  env: () => Record<string, string | undefined>;
};
const liveDeps: ElementsDeps = {
  // (fal-video.server.ts → falEnabled, word for word: read here so this module loads without the fal client in a test)
  falEnabled: () => !!process.env.FAL_KEY,
  submit: async (model, opts) => (await import("./fal-video.server")).falVideoSubmit(model, opts),
  poll: async (model, id, maxMs) => (await import("./fal-video.server")).falVideoPoll(model, id, maxMs),
  voiceFor: (id) => klingVoiceFor(id),
  refuse: (id, voiceId) => refuseKlingVoice(id, voiceId),
  base: () => (process.env.SHOPIFY_APP_URL || "").replace(/\/$/, ""),
  env: () => process.env,
};

const why = (e: unknown): string => (e instanceof Error ? e.message : String(e)).replace(/\s+/g, " ").slice(0, 300);

/** THE TAKE WITH ITS ACTORS, or null — "make it today's way". Called first thing in klingDialogueClip's host order with
 *  what today's request would carry: the start still, the fitted prompt, the length, the end frame, the host. */
export async function elementsTake(o: { host: string; seed: string; prompt: string; dur: number; endImage?: string; stage: string; alive?: () => unknown; wait?: number }, deps: ElementsDeps = liveDeps): Promise<string | null> {
  const run = takeCastNow();
  if (!run || run.stopped) return null;
  // (nothing in the asking may cost the shot: whatever throws before the request is a take made today's way)
  try { return await askWithElements(run, o, deps); }
  catch (e) { console.error(`[testmovie] ${o.stage}: elements not asked — made today's way: ${why(e)}`); return null; }
}
async function askWithElements(run: TakeCastRun, o: Parameters<typeof elementsTake>[0], deps: ElementsDeps): Promise<string | null> {
  const env = deps.env();
  if (!actedElementsOn(env)) return null;
  const model = elementsModelFor(o.host);
  const base = deps.base();
  if (!model || !base || !deps.falEnabled()) return null;
  const shot = shotOfStage(o.stage);
  const leaveOut = shot >= 0 && run.hooks.leaveOut ? run.hooks.leaveOut(shot) : [];
  const who = inTake(o.prompt, run.cast, { leaveOut, only: run.hooks.only });
  if (!who.length) {
    if (seenFromBehind(o.prompt)) console.log(`[testmovie] ${o.stage}: its people are seen from behind — no elements (a frontal picture could turn them to the lens); made today's way`);
    return null;
  }
  const names = who.map((w) => w.said);
  // (the shot's record: said through the film, never allowed to cost the take)
  const note = (outcome: string): void => { try { if (shot >= 0) run.hooks.note?.(shot, elementsNote(names, outcome)); } catch { /* the record is only a record */ } };
  // (somebody else is in the frame and NOT handed over — the listener's back: "everyone else" is kept as in the still too)
  const partial = leaveOut.length > 0 && inTake(o.prompt, run.cast, { only: run.hooks.only }).length > who.length;
  // (their voices — each made once; one that cannot be had leaves that element without a voice, never the take. Never for
  //  a cast member whose voice the maker chose — ownVoice — nor after a take with voices failed in this film)
  const voices = elementVoicesOn(env) && !run.voicesOff ? await Promise.all(who.map((w) => (w.ownVoice ? Promise.resolve("") : deps.voiceFor(w.id).catch(() => "")))) : who.map(() => "");
  // (a bound voice is not described again: that actor's voice sentence is taken out — Kling's own guide)
  let told = o.prompt;
  who.forEach((w, k) => { if (voices[k]) told = voiceSentenceOut(told, w.said); });
  const bound = bindElements(told, names, undefined, partial);
  if (!bound) {
    console.log(`[testmovie] ${o.stage}: elements (${names.join(", ")}) left out — with them named the prompt is over Kling's 2,500 characters; made today's way`);
    note("not asked: over 2,500 characters with the names in");
    return null;
  }
  const elements: TakeElement[] = who.map((w, k) => elementOf(base, w.id, voices[k] || undefined));
  const voiced = who.filter((_, k) => !!voices[k]).map((w) => w.said);
  const tier = model.includes("/standard/") ? "fal O3 standard" : "fal O3 pro";
  try {
    const rid = await deps.submit(model, { startImage: o.seed, prompt: bound, generateAudio: true, durationSec: o.dur, aspect: run.aspect, elements, ...(o.endImage ? { endImage: o.endImage } : {}) });
    const url = await deps.poll(model, rid, o.wait);
    run.failedInARow = 0;
    // (made WITHOUT the voices a failed take of this film had: those ids are doubted for good — made afresh when next asked)
    if (run.voicesOff && run.doubted.length && !voiced.length) {
      for (const d of run.doubted) { try { deps.refuse?.(d.id, d.voiceId); } catch { /* forgetting is best-effort */ } }
      console.log(`[testmovie] ${o.stage}: made without bound voices after a take with them failed — those Kling voices (${run.doubted.map((d) => d.id).join(", ")}) are made afresh when next asked`);
      run.doubted = [];
    }
    console.log(`[testmovie] ${o.stage}: made with elements (${names.join(", ")}) — ${tier} reference-to-video${voiced.length ? `, their own voice bound: ${voiced.join(", ")}` : ", no voice bound"}`);
    note(`made with elements, ${tier} reference${voiced.length ? ` · voice bound: ${voiced.join(", ")}` : ""}`);
    return url;
  } catch (e) {
    run.failedInARow++;
    if (run.failedInARow >= ELEMENTS_STOP_AFTER) run.stopped = true;
    // (it carried bound voices: the rest of this film's element takes go without them — a voice id Kling refuses must not
    //  cost the film every element take, which the breaker would; the next take tells whether the voices were the fault)
    const voiceFault = voiced.length > 0 && !run.voicesOff;
    if (voiceFault) { run.voicesOff = true; run.doubted = who.map((w, k) => ({ id: w.id, voiceId: voices[k] })).filter((d) => !!d.voiceId); }
    console.error(`[testmovie] ${o.stage}: the take with elements (${names.join(", ")}) failed — made today's way${run.stopped ? `; ${ELEMENTS_STOP_AFTER} in a row, so the rest of this film is too` : voiceFault ? "; the rest of this film's element takes go without bound voices" : ""}: ${why(e)}`);
    note(`fell back to today's take: ${why(e).slice(0, 120)}`);
    try { await o.alive?.(); } catch { /* a beat that fails is skipped */ }
    return null;
  }
}

/* ---- each actor's Kling voice ---- */

/** The Setting row an actor's Kling voice is kept in. */
export const klingVoiceKey = (id: string): string => `kling-voice:${id}`;
export type VoiceDeps = {
  read: (key: string) => Promise<string | null>;
  write: (key: string, value: string) => Promise<void>;
  create: (voiceUrl: string) => Promise<string>;
  base: () => string;
  now: () => number;
};
const made = new Map<string, Promise<string>>();
const failedAt = new Map<string, number>();
/** Voice ids a film's takes showed Kling no longer takes (refuseKlingVoice): never handed out again by this process — not
 *  from memory, the database row or the bench's two; the next voice is made afresh and its row written over. */
const refused = new Set<string>();
/** Forget an actor's Kling voice id — a take that failed with it was followed by one made without it. */
export function refuseKlingVoice(id: string, voiceId: string): void {
  if (!voiceId) return;
  refused.add(voiceId);
  made.delete(id);
  failedAt.delete(id);
  console.log(`[elements] ${id}'s Kling voice ${voiceId} is doubted — made afresh from their voice.mp3 when next asked`);
}
/** A voice that could not be made is tried again after this long — never once a shot. */
export const VOICE_RETRY_MS = 60 * 60_000;

const liveVoiceDeps: VoiceDeps = {
  read: async (key) => {
    const { db } = await import("../db.server");
    return (await db.setting.findUnique({ where: { key } }))?.value ?? null;
  },
  write: async (key, value) => {
    const { db } = await import("../db.server");
    await db.setting.upsert({ where: { key }, create: { key, value }, update: { value } });
  },
  create: (voiceUrl) => falCreateVoice(voiceUrl),
  base: () => (process.env.SHOPIFY_APP_URL || "").replace(/\/$/, ""),
  now: () => Date.now(),
};

/** The stock actor's Kling voice id — made once, kept for good: memory, then the database, then the ids made on the bench,
 *  then fal's create-voice from their voice.mp3 (and kept, over any row before it). A doubted id (refuseKlingVoice) is passed
 *  over wherever it is kept. "" when they have no voice sample or it cannot be made. */
export function klingVoiceFor(id: string, deps: VoiceDeps = liveVoiceDeps): Promise<string> {
  if (!ELEMENT_CAST_IDS.includes(id)) return Promise.resolve("");
  const failed = failedAt.get(id);
  if (failed !== undefined && deps.now() - failed >= VOICE_RETRY_MS) { made.delete(id); failedAt.delete(id); }
  let p = made.get(id);
  if (!p) {
    p = (async () => {
      try {
        const kept = await deps.read(klingVoiceKey(id)).catch(() => null);
        const keptId = kept ? voiceIdOf(kept) : "";
        // (a voice made from an OLDER sample of theirs is passed over — VOICE_SAMPLE_V: the sample was recorded again)
        const keptCurrent = !!kept && voiceFromCurrentSample(id, srcOf(kept));
        if (keptId && !refused.has(keptId) && keptCurrent) return keptId;
        if (!VOICE_SAMPLE_V[id] && KNOWN_KLING_VOICES[id] && !refused.has(KNOWN_KLING_VOICES[id])) return KNOWN_KLING_VOICES[id];
        const base = deps.base();
        if (!base) return "";
        const src = voiceSampleUrl(base, id);
        const voiceId = await deps.create(src);
        if (!/^\d{6,30}$/.test(voiceId)) throw new Error(`create-voice gave no voice id (${voiceId.slice(0, 40)})`);
        try { await deps.write(klingVoiceKey(id), JSON.stringify({ voiceId, src, madeAt: new Date(deps.now()).toISOString() })); }
        catch (e) { console.error(`[elements] ${id}'s Kling voice ${voiceId} could not be kept in the database — made again after a restart: ${why(e)}`); }
        console.log(`[elements] ${id}'s Kling voice made from ${src}: ${voiceId}`);
        return voiceId;
      } catch (e) {
        failedAt.set(id, deps.now());
        console.error(`[elements] ${id}'s Kling voice could not be made — their element goes without one: ${why(e)}`);
        return "";
      }
    })();
    made.set(id, p);
  }
  return p;
}
/** (a kept row: the JSON written above, or a bare id) */
function voiceIdOf(value: string): string {
  try { const v = JSON.parse(value) as { voiceId?: unknown }; if (v && typeof v === "object" && typeof v.voiceId === "string") return /^\d{6,30}$/.test(v.voiceId) ? v.voiceId : ""; } catch { /* a bare id */ }
  return /^\d{6,30}$/.test(value.trim()) ? value.trim() : "";
}
/** (the sample a kept row's voice was made from — "" for a bare id) */
function srcOf(value: string): string {
  try { const v = JSON.parse(value) as { src?: unknown }; return v && typeof v === "object" && typeof v.src === "string" ? v.src : ""; } catch { return ""; }
}
/** (for a test: forget every voice this process made or failed to make) */
export function forgetKlingVoices(): void { made.clear(); failedAt.clear(); refused.clear(); }

/** fal's Kling create-voice: { voice_url } → { voice_id } — "Duration must be 5-30 seconds with clean, single-voice audio"
 *  (fal's schema, read 2026-12-05). Waited for at most three minutes. */
export async function falCreateVoice(voiceUrl: string, maxMs = 3 * 60_000): Promise<string> {
  const key = process.env.FAL_KEY;
  if (!key) throw new Error("FAL_KEY not set");
  const model = "fal-ai/kling-video/create-voice";
  const auth = { Authorization: `Key ${key}` };
  const res = await fetch(`https://queue.fal.run/${model}`, { method: "POST", headers: { ...auth, "Content-Type": "application/json" }, body: JSON.stringify({ voice_url: voiceUrl }) });
  if (!res.ok) throw new Error(`create-voice submit ${res.status}: ${(await res.text().catch(() => "")).slice(0, 200)}`);
  const rid = String(((await res.json()) as { request_id?: string }).request_id || "");
  if (!rid) throw new Error("create-voice: no request id");
  const app = model.split("/").slice(0, 2).join("/");
  const start = Date.now();
  while (Date.now() - start < maxMs) {
    await new Promise((r) => setTimeout(r, 3000));
    let status = "";
    try { const s = await fetch(`https://queue.fal.run/${app}/requests/${rid}/status`, { headers: auth }); if (s.ok) status = String(((await s.json()) as { status?: string }).status || ""); } catch { /* a blip: asked again */ }
    if (status === "FAILED" || status === "ERROR") throw new Error(`create-voice ${rid}: failed in queue`);
    if (status !== "COMPLETED") continue;
    const r = await fetch(`https://queue.fal.run/${app}/requests/${rid}`, { headers: auth });
    if (!r.ok) throw new Error(`create-voice result ${r.status}: ${(await r.text().catch(() => "")).slice(0, 200)}`);
    return String(((await r.json()) as { voice_id?: unknown }).voice_id || "");
  }
  throw new Error(`create-voice ${rid}: not done in ${Math.round(maxMs / 1000)} s`);
}
