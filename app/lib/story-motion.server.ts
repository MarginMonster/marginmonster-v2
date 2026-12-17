/* A STORY'S PICTURES MOVE — the doing part (story-motion.ts says what and why).
 *
 * One clip a scene, asked for from the picture the scene already has, as long as the scene is told. A few
 * at a time; each one by itself — a clip that cannot be made leaves its scene the still it had, and is
 * written down (the piece's own meta, for the operator) instead of failing the story.
 *
 * A clip is KEPT beside its picture, under the picture's name (motionName): the same pictures told again
 * — another language, a changed line — move without being paid for twice, and a job that starts again
 * finds what it had already made. What was still being made when a job stopped is picked up by its
 * request id (ckMotion), not asked for again. */
import fs from "node:fs";
import path from "node:path";
import { falEnabled, falVideoPoll, falVideoSubmit } from "./fal-video.server";
import { checkpointJob, download, ffprobeDuration, runFfmpeg } from "./ugc-ad-pipeline.server";
import { MOTION_MAX_SCENES, STORY_MOTION_MODEL, actionMotionPrompt, driftEnforced, driftPrompt, motionName, motionOn, motionPrompt, motionReusable, motionSeconds, parseDrift, servable } from "./story-motion";
import { REF_ENGINES, type StoryEngine } from "./film-engine-costs";
import { CREATURE_DRIFT_NOTE, HELD_THINGS_DRIFT_NOTE, HELD_WHY, actedDriftNote, creatureBehaviourNote, fromCastSceneTake, refSceneTake, type SceneCreature } from "./ref-engines";

/** WHO IS IN A SCENE'S PICTURE, for an engine that holds a cast from portraits: each one's name and portrait (a full
 *  address the engine can fetch), in the order the scene's words are told about them. */
export type ScenePeople = ReadonlyArray<{ name: string; img: string }>;
/** A story moved on a reference engine (film-engine-costs.ts → StoryEngine): the engine, the story's shape, and who is in
 *  each picture — by the picture's own file, as `seeds` names it. */
/** FILMED FROM THE CAST (ref-engines.ts → fromCastSceneTake): by the picture's file, the scene's place words and who is in it
 *  with their pictures. A scene with nobody here is moved from its still as before; a scene whose cast take fails falls
 *  back to its still (the owner, 2026-12-16: "Just incase the new shit breaks everything I want the fallback"). */
/** A provider REFUSING the words or pictures (content, safety, policy) — never worked around: that answer stands. */
const REFUSED = /\b(422|content|safety|policy|moderat|nsfw|prohibit)/i;
export type FromCast = { places: ReadonlyMap<string, string>; cast: ReadonlyMap<string, ReadonlyArray<{ name: string; imgs: ReadonlyArray<string>; creature?: boolean }>> };
export type RefMotion = { fromCast?: FromCast; engine: StoryEngine; aspect: string; people: ReadonlyMap<string, ScenePeople>; /** each picture's ACTION line (ref-engines.ts → sceneActionsPrompt), by the picture's file; a picture with none is sent its own words */ actions?: ReadonlyMap<string, string> };

/** One take asked of a reference engine: its request id. What the provider answers when it will not is thrown AS IT
 *  CAME — nothing is asked again in other words, and no other engine is tried in its place (a refusal is the answer). */
async function refSubmit(endpoint: string, input: Record<string, unknown>, name: string): Promise<string> {
  if (!falEnabled()) throw new Error("FAL_KEY not set");
  const res = await fetch(`https://queue.fal.run/${endpoint}`, { method: "POST", headers: { Authorization: `Key ${process.env.FAL_KEY}`, "Content-Type": "application/json" }, body: JSON.stringify(input) });
  const text = await res.text();
  if (!res.ok) throw new Error(`${name} answered ${res.status}: ${text.slice(0, 500)}`);
  let id = "";
  try { id = String((JSON.parse(text) as { request_id?: string }).request_id || ""); } catch { /* below */ }
  if (!id) throw new Error(`${name} gave no request id: ${text.slice(0, 200)}`);
  return id;
}

const RENDERS = () => path.join(process.cwd(), "data", "renders");
/** How many clips are asked for at once. */
const AT_ONCE = 3;
/** How long one clip is waited for (they take about a minute). */
const CLIP_WAIT_MS = 7 * 60_000;

export type MotionResult = {
  /** one per scene: the clip on our own disk, or null where the scene keeps its still */
  clips: (string | null)[];
  /** clips made now, clips found already made, and the seconds that were asked (and paid) for now */
  made: number;
  reused: number;
  seconds: number;
  faults: Array<{ scene: number; error: string }>;
  /** what the look at each NEW clip's last frame said (story-motion.ts → driftPrompt): written down for the operator */
  looks: Array<{ scene: number; drifted: boolean; what: string }>;
  /** WHAT BECAME OF EACH SCENE (2026-12-14), one entry a scene that was reached: "made" or "reused" (it moves), "held"
   *  (a rule of ours kept it as its picture — nothing was asked of the engine), "drifted" (its clip was made, looked at and
   *  dropped) or "failed" (the engine refused it, errored or ran out of time: `why` is the provider's own words, as they
   *  came). A scene without a clip is never silent again: the third scene of a told story stayed a still and its record
   *  had no line for it. For operators: the piece's record, read at /web/archive?timing=<id>. */
  outcomes: SceneOutcome[];
};
/*  …AND THE LINE IT WAS ASKED WITH (`action`, 2026-12-14): a clip cannot be judged against a line nobody can read. A
 *  creature's close-up was made, its fire grew and turned orange, and the record did not say what had been asked of it. */
export type SceneOutcome = { scene: number; outcome: "made" | "reused" | "held" | "drifted" | "failed"; why?: string; action?: string };

/** THE CLIP IS LOOKED AT: its last frame beside the picture it was made from. Null when it cannot be looked at. */
async function lookAtClip(base: string, seed: string, clip: string, words?: string | null, /** what the clip was ASKED to do, when it was asked to act (ref-engines.ts → actedDriftNote) */ action?: string | null, /** the cast creatures in the picture and how each behaves (ref-engines.ts → creatureBehaviourNote) */ beings?: string | null): Promise<{ drifted: boolean; what: string } | null> {
  const seedName = path.basename(seed);
  const endName = `${seedName.replace(/\.(?:jpe?g|png|webp)$/i, "")}-end.jpg`;
  if (!servable(seedName) || !servable(endName)) return null;
  const end = path.join(RENDERS(), endName);
  const r = await runFfmpeg(["-y", "-sseof", "-0.25", "-i", clip, "-frames:v", "1", "-q:v", "3", end]);
  if (r.status !== 0 || !fs.existsSync(end)) return null;
  // (…and a frame from its MIDDLE: "Bed Fourteen" turned its flashlight onto his own face at 14–16 s and was back by the end)
  const midName = `${seedName.replace(/\.(?:jpe?g|png|webp)$/i, "")}-mid.jpg`;
  const mid = path.join(RENDERS(), midName);
  const half = seconds(clip) / 2;
  const middle = half > 0.5 && servable(midName) && (await runFfmpeg(["-y", "-ss", half.toFixed(2), "-i", clip, "-frames:v", "1", "-q:v", "3", mid])).status === 0 && fs.existsSync(mid);
  // (…and one just after its START, 0.6 s in: a man in a plaid shirt stood beside MEI in a one-person CLOSE for its first ~2 s
  //  and was gone by the middle — the look said "only what was asked". Live 2026-12-14, "The Umbrella He Forgot".)
  const earlyName = `${seedName.replace(/\.(?:jpe?g|png|webp)$/i, "")}-early.jpg`;
  const earlyAt = path.join(RENDERS(), earlyName);
  const early = middle && half > 1.2 && servable(earlyName) && (await runFfmpeg(["-y", "-ss", "0.6", "-i", clip, "-frames:v", "1", "-q:v", "3", earlyAt])).status === 0 && fs.existsSync(earlyAt);
  try {
    const { anthropicVision } = await import("./anthropic.server");
    return parseDrift(String(await anthropicVision(`${driftPrompt({ middle, early, words })}${action ? ` ${actedDriftNote(action)}` : ""}${beings ? ` ${beings}` : ""} ${CREATURE_DRIFT_NOTE} ${HELD_THINGS_DRIFT_NOTE}`, [`${base}/renders/${seedName}`, ...(early ? [`${base}/renders/${earlyName}`] : []), ...(middle ? [`${base}/renders/${midName}`] : []), `${base}/renders/${endName}`], { maxTokens: 300, model: "claude-sonnet-4-6" }) || ""));
  } catch { return null; }
}

export const storyMotionOn = (pictures?: unknown): boolean => motionOn(process.env, falEnabled(), pictures);

const seconds = (file: string): number => { try { return ffprobeDuration(file); } catch { return 0; } };

export async function animateScenes(o: {
  /** each scene's picture, on our own disk under data/renders (the engine fetches it by its /renders address) */
  seeds: string[];
  /** each scene as its writer described it */
  visuals: string[];
  /** how each scene is SEEN (story-shots.ts) — the motion follows it; absent for a story with no shot plan */
  cams?: Array<string | null | undefined>;
  /** how long each scene is told, in seconds */
  told: number[];
  /** this app's own origin */
  base: string;
  W: number; H: number;
  jobId?: string;
  /** request ids of clips a stopped job was still waiting for: picture name → id (JSON) */
  ckMotion?: string;
  /** scenes that stay STILL (their picture's slow push-in): a creature's face seen close — the engine softened the
   *  lake woman's too-wide smile into an ordinary face as her close-up moved (2026-11-25); the still is the scare */
  still?: ReadonlyArray<boolean>;
  /** MOVED ON A REFERENCE ENGINE (operators only today): each scene from its still, the portraits of who is in it and
   *  its own action. Absent: as ever — the picture alone, on STORY_MOTION_MODEL. */
  ref?: RefMotion;
  /** ON TODAY'S ENGINE: each picture's ACTION line, by its picture (story-motion.ts → actionMotionPrompt). A scene
   *  without one is asked for as ever: its picture, held. */
  actions?: ReadonlyMap<string, string>;
  /** THE CAST CREATURES in each picture, each with how it behaves (stock-characters.ts → behaviour), by its picture: the
   *  look fails a clip where one's expression or posture changed. On every engine. */
  creatures?: ReadonlyMap<string, ReadonlyArray<SceneCreature>>;
  /** HOW MANY OF THE CAST are in each picture, by its picture (ref-engines.ts → headsIn): said to today's engine with a
   *  scene's action line. A picture not in it is not given a count. */
  heads?: ReadonlyMap<string, number>;
  /** THE PICTURES TWO OR MORE PEOPLE SHARE, a crowd included (ref-engines.ts → companyIn): today's engine is told that
   *  what is on each person stays on them. */
  several?: ReadonlySet<string>;
}): Promise<MotionResult> {
  const N = o.seeds.length;
  const out: MotionResult = { clips: new Array(N).fill(null), made: 0, reused: 0, seconds: 0, faults: [], looks: [], outcomes: [] };
  if (!N || !o.base) return out;
  let ids: Record<string, string> = {};
  try { const j = JSON.parse(o.ckMotion || "{}"); if (j && typeof j === "object") ids = j as Record<string, string>; } catch { ids = {}; }
  const saveIds = async () => { if (o.jobId) await checkpointJob(o.jobId, { ckMotion: JSON.stringify(ids) }); };
  // the job says it is alive while clips are waited for (a story lane job is watched like any other)
  const alive = o.jobId ? setInterval(() => { void checkpointJob(o.jobId!, { ckBeat: Date.now() }).catch(() => undefined); }, 45_000) : null;

  // one clip per PICTURE: a scene that borrowed its neighbour's picture shares its neighbour's clip
  const making = new Map<string, Promise<string>>();
  const found = new Set<string>(); // the clips that were already there (the rest were made now)
  const clipFor = (i: number): Promise<string> => {
    const seed = o.seeds[i];
    // (a clip made on a reference engine is kept under that engine's name: the same picture moved on two engines is two clips)
    const name = o.ref ? motionName(seed).replace(/\.mv\.mp4$/, `-${o.ref.engine.key}.mv.mp4`) : motionName(seed);
    const file = path.join(RENDERS(), name);
    const model = o.ref ? REF_ENGINES[o.ref.engine.key].endpoint : STORY_MOTION_MODEL;
    const had = making.get(name);
    if (had) return had;
    const p = (async (): Promise<string> => {
      const need = o.told[i];
      if (fs.existsSync(file)) found.add(file); // (taken back below if it is made again after all)
      if (fs.existsSync(file) && motionReusable(seconds(file), need)) { out.reused++; return file; }
      let ask = motionSeconds(need);
      // (what a reference engine is asked to DO in this scene: its action line, else its picture's own words)
      const asked = o.ref ? o.ref.actions?.get(seed) || o.visuals[i] || "" : o.actions?.get(seed) || "";
      // FILMED FROM THE CAST when this scene has its cast's pictures — else, and on any failure, from its still as before
      const castHere = o.ref?.fromCast?.cast.get(seed) || [];
      let castWay = castHere.length > 0 && !ids[`${name}#still`];
      const submitRef = async (): Promise<string> => {
        const held = { people: o.heads?.get(seed), shot: o.cams?.[i], several: o.several?.has(seed) };
        if (castWay) {
          const take = fromCastSceneTake({ engine: o.ref!.engine.key, resolution: o.ref!.engine.resolution, place: o.ref!.fromCast!.places.get(seed) || o.visuals[i] || "", cast: castHere, action: asked, told: need, aspect: o.ref!.aspect, held });
          if (take.ok) {
            try { ask = take.take.seconds; console.log(`[story-motion] scene ${i + 1}: filmed from the cast (${castHere.map((c) => c.name).join(", ")})`); return await refSubmit(take.take.endpoint, take.take.input, REF_ENGINES[o.ref!.engine.key].name); }
            catch (e) { if (REFUSED.test(e instanceof Error ? e.message : String(e))) throw e; console.error(`[story-motion] scene ${i + 1}: the cast take was refused — from its still instead: ${e instanceof Error ? e.message.slice(0, 160) : e}`); }
          } else console.error(`[story-motion] scene ${i + 1}: no cast take (${take.error}) — from its still instead`);
          castWay = false; ids[`${name}#still`] = "1";
        }
        const made = refSceneTake({ engine: o.ref!.engine.key, resolution: o.ref!.engine.resolution, still: `${o.base}/renders/${path.basename(seed)}`, cast: o.ref!.people.get(seed) || [], action: asked, told: need, aspect: o.ref!.aspect, held });
        if (!made.ok) throw new Error(made.error);
        ask = made.take.seconds;
        return refSubmit(made.take.endpoint, made.take.input, REF_ENGINES[o.ref!.engine.key].name);
      };
      let id = ids[name];
      if (!id) {
        // the engine fetches the picture from this app's own address — a name that address will not serve
        // is a clip that cannot be made, and is said so here rather than by the provider a minute later
        if (!servable(path.basename(seed)) || !fs.existsSync(seed)) throw new Error(`the picture cannot be fetched (${path.basename(seed)})`);
        if (o.ref) {
          // START = the scene's still, REFERENCES = each portrait, WORDS = the scene's action only (ref-engines.ts)
          id = await submitRef();
        } else if (asked) {
          // (today's engine, ASKED TO ACT: the line and what is held — never the scene's own words)
          id = await falVideoSubmit(STORY_MOTION_MODEL, { startImage: `${o.base}/renders/${path.basename(seed)}`, prompt: actionMotionPrompt(asked, o.heads?.get(seed), o.cams?.[i], o.several?.has(seed)), durationSec: ask, ...(o.cams?.[i] === "detail" ? { cameraFixed: true } : {}) });
        } else {
          id = await falVideoSubmit(STORY_MOTION_MODEL, { startImage: `${o.base}/renders/${path.basename(seed)}`, prompt: motionPrompt(o.visuals[i] || "", o.cams?.[i]), durationSec: ask });
        }
        ids[name] = id;
        await saveIds();
      }
      let url: string;
      try { url = await falVideoPoll(model, id, CLIP_WAIT_MS); }
      catch (e) {
        // (THE FALLBACK: a cast take that failed in the queue is made once more from the scene's still)
        if (castWay && !/still running/.test(e instanceof Error ? e.message : "") && !REFUSED.test(e instanceof Error ? e.message : "")) {
          console.error(`[story-motion] scene ${i + 1}: the cast take failed — from its still instead: ${e instanceof Error ? e.message.slice(0, 160) : e}`);
          castWay = false; ids[`${name}#still`] = "1";
          id = await submitRef(); ids[name] = id; await saveIds();
          url = await falVideoPoll(model, id, CLIP_WAIT_MS);
        } else {
        // a clip that failed in the queue is not waited for again by a job that starts over
        if (!/still running/.test(e instanceof Error ? e.message : "")) { delete ids[name]; await saveIds().catch(() => undefined); }
        throw e;
        }
      }
      const raw = `${file}.raw.mp4`, tmp = `${file}.part.mp4`;
      try {
        await download(url, raw);
        if (!(seconds(raw) > 1)) throw new Error("the clip that came back does not play");
        // the story's own size and nothing more — a clip is kept for days, and six of them a story add up. (At
        // CRF 18, "fast": it was CRF 24 "veryfast", and the story is encoded once more after this — the night's
        // shadows went to blocks twice over; the owner, 2026-11-25: "quality looks rough".)
        const r = await runFfmpeg(["-y", "-i", raw, "-an", "-vf", `scale=${o.W}:${o.H}:force_original_aspect_ratio=increase,crop=${o.W}:${o.H},setsar=1`,
          "-c:v", "libx264", "-preset", "fast", "-tune", "film", "-crf", "18", "-pix_fmt", "yuv420p", "-movflags", "+faststart", tmp]);
        if (r.status === 0 && seconds(tmp) > 1) fs.renameSync(tmp, file);
        else fs.renameSync(raw, file); // as it came: larger, and it plays
      } finally {
        for (const f of [raw, tmp]) { try { fs.rmSync(f, { force: true }); } catch { /* not there */ } }
      }
      delete ids[name];
      await saveIds().catch(() => undefined);
      found.delete(file);
      out.made++;
      out.seconds += ask; // counted when the clip is MADE: a request the provider refuses is not paid for
      // THE CLIP IS LOOKED AT (story-motion.ts → driftPrompt): written down on the piece; dropped only when enforced
      // (a clip that was ASKED to act is judged against its picture AND what it was asked: what the line asked for is not a
      //  drift — so "drifted" on the record means a change nobody asked for, and such a clip is dropped like any other)
      // (…and a cast creature in the picture is judged by its own behaviour line: its expression and posture are kept)
      const beings = creatureBehaviourNote(o.creatures?.get(seed));
      // (a clip FILMED FROM THE CAST is not its still — it is never judged against it)
      const look = castWay ? null : await (asked || beings ? lookAtClip(o.base, seed, file, o.visuals[i], asked, beings) : lookAtClip(o.base, seed, file, o.visuals[i])).catch(() => null);
      if (look) {
        out.looks.push({ scene: i + 1, ...look });
        if (look.drifted && driftEnforced(process.env)) {
          try { fs.rmSync(file, { force: true }); } catch { /* gone */ }
          throw new Error(`the clip drifted from its picture: ${look.what}`);
        }
      }
      return file;
    })();
    making.set(name, p);
    return p;
  };

  try {
    let next = 0;
    const worker = async () => {
      while (next < Math.min(N, MOTION_MAX_SCENES)) {
        const i = next++;
        // (THE HOLD IS FOR A STILL BEING MOVED — a scene FILMED FROM THE CAST is a new take of the creature itself, so it is never
        //  held: live 2026-12-17, 'Water at Three' came out as its still because a CLOSE shot had The Keeper in it)
        const held = !!o.still?.[i] && !((o.ref?.fromCast?.cast.get(o.seeds[i]) || []).length);
        if (held) out.outcomes.push({ scene: i + 1, outcome: "held", why: HELD_WHY });
        if (held) { console.log(`[story-motion] scene ${i + 1} stays still: a creature's face, seen close`); continue; }
        try { out.clips[i] = await clipFor(i); }
        catch (e) { out.faults.push({ scene: i + 1, error: (e instanceof Error ? e.message : String(e)).replace(/\s+/g, " ").slice(0, o.ref ? 600 : 180) }); }
        // (…and what became of it is written down either way: the provider's own words when it has no clip)
        const clip = out.clips[i], fault = clip ? undefined : out.faults.find((f) => f.scene === i + 1);
        // (the ACTION LINE the scene was asked with, word for word — none: it was asked as its picture, held)
        const line = (o.ref ? o.ref.actions : o.actions)?.get(o.seeds[i]) || "";
        out.outcomes.push({ ...(clip ? { scene: i + 1, outcome: found.has(clip) ? "reused" as const : "made" as const } : { scene: i + 1, outcome: /^the clip drifted from its picture/.test(fault?.error || "") ? "drifted" as const : "failed" as const, why: fault?.error || "no reason was given" }), ...(line ? { action: line } : {}) });
      }
    };
    await Promise.all(Array.from({ length: Math.min(AT_ONCE, N) }, () => worker()));
  } finally {
    if (alive) clearInterval(alive);
  }
  out.faults.sort((a, b) => a.scene - b.scene);
  out.outcomes.sort((a, b) => a.scene - b.scene);
  if (out.faults.length) console.error(`[story-motion] ${out.faults.length} of ${N} scenes keep their still: ${out.faults.map((f) => `#${f.scene} ${f.error}`).join(" | ").slice(0, 400)}`);
  console.log(`[story-motion] ${out.made} made, ${out.reused} already there, ${out.seconds}s asked for`);
  return out;
}
