/* A REFERENCE-TO-VIDEO TAKE, ASKED OF ANY REGISTRY ENGINE (2026-12-14). The registry (film-engine-costs.ts → REF_ENGINES)
 * says what each engine can do and what it costs; this file says how ONE take is asked of each — the request body its fal
 * endpoint takes, as read off that endpoint's page on REF_READ — and how its answer is read. Pure: the engine bench
 * (routes/web.lab.engines.tsx) and a told story's motion (story-motion.server.ts) both ask through refTake, so an engine
 * is asked the same way wherever it is used.
 *
 * A take that an engine cannot do is REFUSED here with the reason, before anything is bought: nothing is clamped, trimmed
 * or quietly changed to make it fit. And what a provider refuses is never asked again in other words: the caller is
 * handed the provider's own answer, as it came (the owner's rule: a safety refusal is never worked around). */
import { REF_ENGINES, refEngineCost, refEngineLacks, refEngineOf, refEngineRate, refListPrice, refResolution, type RefEngineKey, type RefResolution, type RefUse } from "./film-engine-costs.ts";

/** The engines whose request body was read off their page — the only ones a take can be asked of. */
export const REF_BODY_KNOWN: readonly RefEngineKey[] = ["kling4", "kling4flash", "seedance25flash", "seedance20mini", "wan30", "veo31ref", "seedance25", "seedance20fast"];

export type RefTakeIn = {
  engine: unknown;
  prompt: string;
  /** the cast's pictures (and anything else to hold), in the order the prompt names them */
  refs: ReadonlyArray<string>;
  /** a start still: the first frame where the engine can pin one, else the FIRST reference */
  start?: string;
  seconds: number;
  aspect: string;
  resolution?: unknown;
  /** sound and speech (the default); false for a told story's scene, where only the storyteller speaks */
  audio?: boolean;
};
export type RefTake = {
  engine: RefEngineKey;
  endpoint: string;
  input: Record<string, unknown>;
  seconds: number;
  resolution: RefResolution;
  /** the pictures as the engine counts them, in the order its prompt names them (a start still that is not pinned is first) */
  pictures: string[];
  /** what the take costs us at the table's price ($) */
  cost: number;
};

/** How the prompt names the n-th picture (1-based) on this engine ("" — it has no way to). */
export function refWord(key: RefEngineKey, n: number): string {
  if (key === "veo31ref") return "";
  if (key === "wan30") return `Image ${n}`;
  return `@Image${n}`;
}

/** ONE TAKE, as its endpoint takes it — or why this engine cannot make it. */
export function refTake(o: RefTakeIn): { ok: true; take: RefTake } | { ok: false; error: string } {
  const key = refEngineOf(o.engine);
  if (!key) return { ok: false, error: "not an engine of the registry" };
  if (!REF_BODY_KNOWN.includes(key)) return { ok: false, error: `${REF_ENGINES[key].name}: its request was not read off its page — it cannot be asked yet` };
  const e = REF_ENGINES[key];
  const prompt = String(o.prompt ?? "").trim();
  if (!prompt) return { ok: false, error: "a take needs its words" };
  const seconds = Math.round(Number(o.seconds));
  if (!Number.isFinite(seconds) || seconds <= 0) return { ok: false, error: "how many seconds?" };
  const refs = o.refs.map((r) => String(r || "").trim()).filter(Boolean);
  const start = String(o.start || "").trim();
  const pinned = !!start && e.caps.startFrame;
  // (Kling counts its first frame toward its picture limit too — its page: "Counts toward the image reference limit")
  const counted = refs.length + (start ? 1 : 0);
  if (!counted) return { ok: false, error: "a reference take needs at least one picture" };
  const lacks = refEngineLacks(key, { refs: counted, seconds, minSeconds: seconds, aspect: o.aspect });
  if (lacks) return { ok: false, error: `${e.name}: ${lacks}` };
  if (o.resolution !== undefined && o.resolution !== "" && refResolution(key, o.resolution) !== o.resolution) return { ok: false, error: `${e.name}: no ${String(o.resolution)} (it makes ${Object.keys(e.prices).join(", ")})` };
  const resolution = refResolution(key, o.resolution);
  const audio = o.audio !== false;
  const pictures = pinned || !start ? refs : [start, ...refs];
  let input: Record<string, unknown>;
  if (key === "kling4" || key === "kling4flash") {
    input = { prompt, duration: seconds, ...(pinned ? { start_image_url: start } : {}), ...(pictures.length ? { image_urls: pictures } : {}), resolution, aspect_ratio: o.aspect };
  } else if (key === "wan30") {
    input = { prompt, reference_image_urls: pictures, resolution, aspect_ratio: o.aspect, duration: seconds, audio };
  } else if (key === "veo31ref") {
    // (auto_fix would have the provider REWRITE words it refused: never — a refusal is the answer)
    input = { prompt, image_urls: pictures, duration: `${seconds}s`, aspect_ratio: o.aspect, resolution, generate_audio: audio, auto_fix: false };
  } else {
    // (the Seedance family: its length is a string, "4" to "30")
    input = { prompt, image_urls: pictures, resolution, duration: String(seconds), aspect_ratio: o.aspect, generate_audio: audio };
  }
  return { ok: true, take: { engine: key, endpoint: e.endpoint, input, seconds, resolution, pictures: pinned ? [start, ...refs] : pictures, cost: Math.round(refListPrice(key, resolution, audio) * seconds * 100) / 100 } };
}

/** What the take is sold for, in tokens, as a maker's film second would be (the table's 30%) — for the bench's read-out. */
export const refTakeTokens = (take: Pick<RefTake, "engine" | "seconds" | "resolution">, use: RefUse): { rate: number; cost: number; tokens: number } => {
  const rate = refEngineRate(take.engine, use, take.resolution);
  return { rate, cost: Math.round(refEngineCost(take.engine, use, take.resolution) * take.seconds * 100) / 100, tokens: Math.ceil((rate * take.seconds) / 5 - 1e-9) * 5 };
};

/** The clip an engine's answer holds ("" — it holds none). Every endpoint read answers `video.url`. */
export function refVideoUrl(result: unknown): string {
  const r = (result && typeof result === "object" ? result : {}) as { video?: { url?: unknown } };
  const u = r.video && typeof r.video === "object" ? r.video.url : "";
  return typeof u === "string" && u.startsWith("https://") ? u : "";
}

/** Where a request's status and answer are asked for, when the submit's own addresses are not at hand: fal's queue keeps
 *  them under the endpoint's first two parts ("kling/v4", "bytedance/seedance-2.5", "alibaba/wan-3.0", "fal-ai/veo3.1"). */
export function refQueueUrls(endpoint: string, id: string): { status: string; response: string } {
  const app = endpoint.split("/").slice(0, 2).join("/");
  return { status: `https://queue.fal.run/${app}/requests/${id}/status`, response: `https://queue.fal.run/${app}/requests/${id}` };
}
/** An address fal's queue gave us for a request is used only when it IS fal's queue. */
export const falQueueUrl = (u: unknown): string => {
  if (typeof u !== "string") return "";
  try { const x = new URL(u); return x.protocol === "https:" && x.host === "queue.fal.run" ? u : ""; } catch { return ""; }
};

/* ---- A TOLD STORY'S SCENE, MOVED (2026-12-14) ------------------------------------------------------------------------
 * What failed on the live site with the pictures already holding the cast: MOTION from the still alone — a smile that
 * drifted as it moved and was dropped for a dead still; a flashlight swung into its holder's own face. So a scene is
 * asked for as: START = the scene's still, REFERENCES = each cast member's portrait, WORDS = the scene's action only. */

/** The longest a scene's words are sent (a scene is two or three sentences). */
export const SCENE_ACTION_MAX = 600;
/** No more portraits than this beside the still (a told scene has two or three people at most). */
export const SCENE_PORTRAITS_MAX = 3;

/** The length asked for a scene told in `need` seconds: whole seconds, within what the engine makes — never past
 *  `most` (a told scene's clip is twelve seconds at the longest: story-motion.ts → MOTION_MAX_S). */
export function refSceneSeconds(key: RefEngineKey, need: number, most = 12): number {
  const c = REF_ENGINES[key].caps;
  const n = Math.ceil(Number(need) - 1e-6);
  return Math.max(c.minSeconds, Math.min(c.maxSeconds, most, Number.isFinite(n) ? n : c.minSeconds));
}

/** THE WORDS OF A SCENE: which picture it begins on, whose face each portrait is, then the scene's own action and
 *  nothing else. Nobody speaks — it is a told story. `cast` in the order their portraits are sent. */
export function refScenePrompt(key: RefEngineKey, action: string, cast: ReadonlyArray<string>): string {
  const pinned = REF_ENGINES[key].caps.startFrame;
  const said = String(action || "").replace(/\s+/g, " ").trim().slice(0, SCENE_ACTION_MAX);
  // (an engine that pins its first frame numbers only the portraits; on the others the still is the first picture)
  const first = pinned ? 1 : 2;
  const begin = pinned ? "The shot begins on its first frame exactly as it is." : `The shot begins on ${refWord(key, 1)} exactly as it is: the same place, light, clothes and framing.`;
  const who = cast.slice(0, SCENE_PORTRAITS_MAX).map((n, i) => `${String(n).trim()} is the person in ${refWord(key, first + i)} and keeps that face for the whole shot.`).join(" ");
  return [begin, who, said, "One continuous shot, no cut. Nobody speaks; no words appear on screen."].filter(Boolean).join(" ");
}

/** ONE SCENE of a told story as a take: its still to begin on, the portraits of who is in it, its action, its length. */
export function refSceneTake(o: { engine: RefEngineKey; resolution?: unknown; still: string; cast: ReadonlyArray<{ name: string; img: string }>; action: string; told: number; aspect: string }): ReturnType<typeof refTake> {
  const cast = o.cast.filter((c) => c && c.name && c.img).slice(0, SCENE_PORTRAITS_MAX);
  return refTake({
    engine: o.engine, resolution: o.resolution, start: o.still, refs: cast.map((c) => c.img), aspect: o.aspect, audio: false,
    seconds: refSceneSeconds(o.engine, o.told), prompt: refScenePrompt(o.engine, o.action, cast.map((c) => c.name)),
  });
}
