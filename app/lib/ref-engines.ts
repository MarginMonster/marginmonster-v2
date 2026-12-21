/* A REFERENCE-TO-VIDEO TAKE, ASKED OF ANY REGISTRY ENGINE (2026-12-14). The registry (film-engine-costs.ts → REF_ENGINES)
 * says what each engine can do and what it costs; this file says how ONE take is asked of each — the request body its fal
 * endpoint takes, as read off that endpoint's page on REF_READ — and how its answer is read. Pure: the engine bench
 * (routes/web.lab.engines.tsx) and a told story's motion (story-motion.server.ts) both ask through refTake, so an engine
 * is asked the same way wherever it is used.
 *
 * A take that an engine cannot do is REFUSED here with the reason, before anything is bought: nothing is clamped, trimmed
 * or quietly changed to make it fit. And what a provider refuses is never asked again in other words: the caller is
 * handed the provider's own answer, as it came (the owner's rule: a safety refusal is never worked around). */
import { heldNotes } from "./story-motion.ts";
import { REF_ENGINES, refEngineCost, refEngineLacks, refEngineOf, refEngineRate, refListPrice, refResolution, type RefEngineKey, type RefResolution, type RefUse } from "./film-engine-costs.ts";

/** The engines whose request body was read off their page — the only ones a take can be asked of. */
export const REF_BODY_KNOWN: readonly RefEngineKey[] = ["kling4", "kling4flash", "seedance25flash", "seedance20mini", "wan30", "veo31ref", "seedance25", "seedance20fast"];

/** A voice handed to a take, the engine's own way: a SAMPLE of ours (Seedance: an audio reference, named in the words as
 *  @Audio1) or a Kling voice id that ALREADY EXISTS (Kling 4: voice_ids, named @Voice1). Nothing here makes a voice. */
export type RefVoice = { sample?: string; klingVoiceId?: string };
export type RefTakeIn = {
  /** the voice of who speaks, when one is handed over (refVoiceWay says what this engine takes) */
  voice?: RefVoice;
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

/** How this engine is handed a voice ("" — it is not): Seedance 2.5 takes audio references (its page: "Reference audio to
 *  guide video generation", named @Audio1 — it does not say the speech takes that voice: the bench is how that is heard);
 *  Kling 4 takes voice ids made by create-voice ("voice_ids", named @Voice1; Flash takes none). Read 2026-12-14. */
export function refVoiceWay(key: RefEngineKey): "sample" | "klingVoice" | "" {
  if (key === "seedance25" || key === "seedance25flash") return "sample";
  return key === "kling4" ? "klingVoice" : "";
}
/** …and how the words name it. */
export const refVoiceWord = (key: RefEngineKey): string => (refVoiceWay(key) === "sample" ? "@Audio1" : refVoiceWay(key) === "klingVoice" ? "@Voice1" : "");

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
  // A VOICE, the engine's own way — and only what was handed over: a sample of ours, or a Kling voice that already exists
  const way = refVoiceWay(key);
  const sample = String(o.voice?.sample || "").trim(), klingVoice = String(o.voice?.klingVoiceId || "").trim();
  if ((sample || klingVoice) && !audio) return { ok: false, error: "a voice is for a take with sound" };
  if (sample && way !== "sample") return { ok: false, error: `${e.name}: takes no voice sample${way === "klingVoice" ? " (it binds a Kling voice id)" : ""}` };
  if (klingVoice && way !== "klingVoice") return { ok: false, error: `${e.name}: takes no Kling voice id${way === "sample" ? " (it takes a voice sample)" : ""}` };
  if (klingVoice && !/^\d{6,30}$/.test(klingVoice)) return { ok: false, error: "that is not a Kling voice id" };
  let input: Record<string, unknown>;
  if (key === "kling4" || key === "kling4flash") {
    input = { prompt, duration: seconds, ...(pinned ? { start_image_url: start } : {}), ...(pictures.length ? { image_urls: pictures } : {}), ...(klingVoice ? { voice_ids: [klingVoice] } : {}), resolution, aspect_ratio: o.aspect };
  } else if (key === "wan30") {
    input = { prompt, reference_image_urls: pictures, resolution, aspect_ratio: o.aspect, duration: seconds, audio };
  } else if (key === "veo31ref") {
    // (auto_fix would have the provider REWRITE words it refused: never — a refusal is the answer)
    input = { prompt, image_urls: pictures, duration: `${seconds}s`, aspect_ratio: o.aspect, resolution, generate_audio: audio, auto_fix: false };
  } else {
    // (the Seedance family: its length is a string, "4" to "30")
    input = { prompt, image_urls: pictures, ...(sample ? { audio_urls: [sample] } : {}), resolution, duration: String(seconds), aspect_ratio: o.aspect, generate_audio: audio };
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
export function refScenePrompt(key: RefEngineKey, action: string, cast: ReadonlyArray<string>, /** what is held in this scene, as today's engine is told it (story-motion.ts → heldNotes): the head count, what is on each person, a detail's locked camera */ held?: { people?: number | null; shot?: string | null; several?: boolean }): string {
  const pinned = REF_ENGINES[key].caps.startFrame;
  const said = String(action || "").replace(/\s+/g, " ").trim().slice(0, SCENE_ACTION_MAX);
  // (an engine that pins its first frame numbers only the portraits; on the others the still is the first picture)
  const first = pinned ? 1 : 2;
  const begin = pinned ? "The shot begins on its first frame exactly as it is." : `The shot begins on ${refWord(key, 1)} exactly as it is: the same place, light, clothes and framing.`;
  const who = cast.slice(0, SCENE_PORTRAITS_MAX).map((n, i) => `${String(n).trim()} is the person in ${refWord(key, first + i)} and keeps that face for the whole shot.`).join(" ");
  // (NOBODY LOOKS AT THE CAMERA: the first story moved this way ended two of its three scenes with its lead looking into
  //  the lens — live, 2026-12-14)
  // (WHAT TODAY'S ENGINE WAS TAUGHT, said here in the same words: Kling 4 has no fixed-camera switch, so a detail's lock is words alone)
  const notes = held ? heldNotes(held.people, held.shot, held.several).trim() : "";
  return [begin, who, said, notes, "One continuous shot, no cut. Nobody speaks and nobody looks at the camera; no words appear on screen."].filter(Boolean).join(" ");
}

/** ONE SCENE of a told story as a take: its still to begin on, the portraits of who is in it, its action, its length. */
export function refSceneTake(o: { engine: RefEngineKey; resolution?: unknown; still: string; cast: ReadonlyArray<{ name: string; img: string }>; action: string; told: number; aspect: string; held?: { people?: number | null; shot?: string | null; several?: boolean } }): ReturnType<typeof refTake> {
  // (A DETAIL holds no face: a portrait handed over beside a hand is an invitation to show whose hand it is — none is sent)
  const cast = String(o.held?.shot || "") === "detail" ? [] : o.cast.filter((c) => c && c.name && c.img).slice(0, SCENE_PORTRAITS_MAX);
  return refTake({
    engine: o.engine, resolution: o.resolution, start: o.still, refs: cast.map((c) => c.img), aspect: o.aspect, audio: false,
    seconds: refSceneSeconds(o.engine, o.told), prompt: refScenePrompt(o.engine, o.action, cast.map((c) => c.name), o.held),
  });
}

/* ---- A SCENE'S ACTION (2026-12-14) -------------------------------------------------------------------------------------
 * The first story moved this way held every face — and barely moved: nine seconds of a corridor, a kneel held for six.
 * The words sent were each scene's VISUAL, which describes a frozen picture ("Daniel kneels by the fourth bed, torch set
 * aside…"), with that picture as the first frame: the engine was told what it was already looking at. So each scene is
 * given an ACTION line — what CHANGES over the clip: who moves and how, what the camera does, where the beat ends — written
 * in one cheap call for the whole story, from each scene's own picture and narration and nothing else. A scene whose
 * line does not come back is sent its picture's words, as before. */

/** The longest an action line is kept. */
export const SCENE_ACTION_LINE_MAX = 320;
/** THINGS MOVE ONLY BY HANDS (2026-12-20, the hairenergy tester's narrated door story: the blanket lifted itself while both
 *  kept their palms pressed together) — in both briefs below. */
export const SCENE_ACTIONS_SCHEMA = { type: "object", properties: { actions: { type: "array", items: { type: "string" } } }, required: ["actions"] } as const;

/** What the writer of the action lines is asked. `seconds` = how long each scene is told. */
export function sceneActionsPrompt(scenes: ReadonlyArray<{ /** others are in the frame beside the named people (companyIn → "crowd") */ crowd?: boolean; visual: string; caption?: string; seconds: number; shot?: string | null; /** the cast creatures in this scene, each with how it behaves (stock-characters.ts → behaviour) */ creatures?: ReadonlyArray<SceneCreature>; /** how many of the cast are in this picture (headsIn; 0 or absent — not said) */ people?: number }>, cast: ReadonlyArray<string>, o: { filmed?: boolean; gore?: boolean } = {}): string {
  const list = scenes.map((s, i) => `SCENE ${i + 1} (${Math.max(1, Math.round(Number(s.seconds) || 0))} seconds)${FAR_SHOTS.has(String(s.shot || "")) ? "\nSHOT: WIDE — the people are small in the frame" : String(s.shot || "") === "detail" ? "\nSHOT: DETAIL — a hand or a thing fills the frame; no face is in it" : ""}${s.crowd ? "\nOTHERS IN FRAME: a crowd beside the named people" : ""}${Number(s.people) >= 2 ? `\nPEOPLE IN FRAME: ${Math.round(Number(s.people))}` : ""}${creatureLines(s.creatures)}\nPICTURE: ${String(s.visual || "").replace(/\s+/g, " ").trim().slice(0, 700)}\nNARRATION: ${String(s.caption || "").replace(/\s+/g, " ").trim().slice(0, 500) || "(none)"}`).join("\n\n");
  // SOMETHING HAPPENS (the owner, 2026-12-16: "we need to make an action or resolution in each video… like Picks up and
  // throws the person, or they run away"): a clip filmed from the cast's own pictures does not start on a still, so the
  // still-animation rules below (add no event, nobody leaves the frame, never toward the camera) do not hold it back. Its
  // brief is short — less is better — and every line ends on an event with a result.
  if (o.filmed) return [
    "You direct the action of short film clips, each one continuous take, while a storyteller reads the NARRATION over it.",
    "For each scene write ONE action line, present tense, at most 50 words: what happens, in order, and how it ENDS.",
    "Every line ENDS ON AN EVENT with a result — something physical that changes the situation: the creature lunges and drags someone out of the frame, a hand pulls someone into the dark, they turn and run, someone is lifted off their feet and thrown, a door slams and someone is gone. Never only a look, a stare or a reveal.",
    `People react like real people: fear, flight, freezing. EYELINES (the owner, 2026-12-17: \"making eye contact the entire time, and getting scared without looking at the creature\"): people look at what they are doing and where the sound comes from — never at each other for long — and whoever reacts first TURNS AND SEES the creature; the fear follows the look. They run, freeze, back away or shield each other — they fight the creature only if the words say so. WHERE THEY RUN (the owner 12-17: \"they ran right through him\"): they flee AWAY from the creature, by a way out it is not standing in — never toward it, past it or through it; if it blocks the only way out, they back into the room and the line says so. A creature behaves as its CREATURE line says until the event, and its eyes are ALWAYS on the people — it never looks into the camera (the owner 12-17: \"more concerned with the camera than with daniel and mei\"). Nobody speaks. ${o.gore ? "Blood and wounds may be shown plainly." : "No blood, wounds or gore are shown — the worst happens out of frame."}`,
    "THINGS MOVE ONLY BY HANDS: a blanket, door, curtain or anything else moves only when a named person's hands move it, and the line says whose hands. Nothing lifts, opens, slides or falls by itself unless the NARRATION says it does.",
    `Use only the people, creatures and place of that scene; call people by name${cast.length ? ` (${cast.join(", ")})` : ""}.`,
    `Answer with "actions": a list of exactly ${scenes.length} lines, one per scene, in order.`,
    "",
    list,
  ].join("\n");
  return [
    "You direct the motion of a narrated story. Each scene already has its PICTURE drawn: the clip BEGINS on that exact picture and plays for the seconds given, while a storyteller reads the NARRATION over it.",
    `For each scene write ONE action line: what CHANGES over the clip, in order. Who moves and how (a real, visible movement that fills the seconds — walks, turns, reaches, lifts, opens, backs away), what each person looks at, what the camera does (follows, pushes in, holds, tilts), and how the moment ends.${cast.length ? ` The people, by name: ${cast.join(", ")}.` : ""}`,
    "RULES:",
    "- Begin from the pose and place the PICTURE shows; do not describe the picture again. Describe the movement that follows from it.",
    "- Use ONLY the people, things and place the PICTURE and NARRATION of that scene name. Add nobody and nothing: no new object, creature, light, weather or event.",
    "- The movement is what the NARRATION says happens in that scene — not what happens later in the story.",
    "- THINGS MOVE ONLY BY HANDS: a blanket, door, curtain or anything else moves only when a named person's hands move it, and the line says whose hands. Nothing lifts, opens, slides or falls by itself unless the NARRATION says it does.",
    "- EYELINE, in the line itself: say what each person LOOKS AT, and it is always something IN the scene — the bed, the door, the floor, their own hands, the other person. Nobody looks at the camera, toward the viewer, or 'ahead' out of the picture; a person facing us looks down, aside, or at the thing they handle.",
    "- DIRECTION: people move ACROSS the frame, AWAY from the camera, or PAST it to one side — never toward the camera, never 'toward us', never up to the lens. The camera may follow, hold, or push in from behind or beside them.",
    "- A WIDE SHOT (marked SHOT: WIDE, or a PICTURE where the people are small and far off) needs a BIG movement, or nothing is seen to move: the person covers real ground — walks half the length of the corridor to a side door, crosses the whole room to the far wall, climbs most of the stairs. A step, a nudge or a turn of the head does not read from that far. Still ACROSS, AWAY or PAST — never toward the camera.",
    "- TWO OR MORE PEOPLE IN FRAME (marked PEOPLE IN FRAME, or a PICTURE with two people in it) is where the video engine goes wrong: it invents a second copy of somebody, an extra person, or a thing thrown or dropped. Keep that line SMALL and safe: ONE clear action by ONE person — a turn of the head, a hand, one step — while the other stays nearly still. Nobody enters, nobody leaves, nobody crosses in front of the other, and nothing is handed, passed, thrown or dropped between them. The camera holds or pushes in slowly.",
    "- A CROWD (marked OTHERS IN FRAME, or four or more PEOPLE IN FRAME): the line stays on the NAMED people only — one small action by one of them. Everyone else in the picture stands as they are, small shifts of weight only, and the line SAYS so in those words. Nobody in the crowd steps forward, reacts big, turns to the camera or does anything of their own.",
    "- EVERYONE STAYS IN THE FRAME FOR THE WHOLE CLIP: nobody walks out of the picture, leaves through a door or passes out of sight unless the PICTURE's own words say they leave. A clip that ends on an empty room is wrong.",
    "- FILL THE SECONDS: each scene says how many seconds it runs. Pace the action so it is still going at the END of them — spread it out (crosses slowly, stops, does the thing, stays there doing it) and never finish it in the first half. The person is on screen, doing something, in the last second.",
    "- A DETAIL SHOT (marked SHOT: DETAIL, or a PICTURE of only a hand or a thing) moves ONLY what the PICTURE shows: the hand, the object. Never bring a head, a face or a body into the frame, and never pull back, tilt up or pan to show whose hand it is. The camera is LOCKED: it does not move at all. Keep the action TINY — fingers closing, a card lifting an inch, a thumb moving across it — one small motion that lasts the seconds.",
    "- READABLE THINGS STAY AS DRAWN: any clock, sign, label, badge or screen in the PICTURE keeps the same digits, letters and marks in every frame. Never write it changing, counting, ticking over, flickering, lighting up or being rewritten, and never push in to read it; if it matters, leave it still and unread.",
    "- A CREATURE MOVES ONLY AS ITS OWN LINE ALLOWS: where a scene is marked CREATURE, that line is how the figure behaves, and the PICTURE is how it is right now. It keeps the pose and the expression the PICTURE shows — sitting stays sitting, standing stays standing, a smile stays that smile, stillness stays still — and does only what its line says it does; what the line says it never does, it never does. It does not get up, sit down, turn away, look elsewhere or change its expression on its own. Give the scene's movement to the other people and to the camera.",
    "- A CREATURE KEEPS ITS LOOK: anybody who is not an ordinary person (a creature, a ghost, a figure with a skull, fire or glow of its own) may move, lean, turn or reach — but never write it growing, changing shape, or its fire, glow or light flaring, spreading or changing colour. Those stay exactly as the PICTURE shows.",
    "- Nobody speaks or mouths words.",
    "- Present tense, plain words, one or two sentences, at most 50 words. Call people by the names given.",
    `Answer with "actions": a list of exactly ${scenes.length} lines, one per scene, in order.`,
    "",
    list,
  ].join("\n");
}

/* A CREATURE KEEPS WHAT MAKES IT THAT CREATURE (2026-12-14). A cast creature's close-up was moved on today's engine: across
 * the clip its skull grew, its small flames became a large ORANGE fire and their glow spread over the floor — and the look,
 * told that everything its action line asked for was expected, answered "only what was asked". Said to the look LAST, so
 * it stands over the line: for anything in the picture that is not an ordinary person, its size beside the people, the
 * shape of its head and body, and the colour, size and reach of any fire, glow or light of its own are its face — a
 * change in any of them is a drift whatever the line asked. Named by kind, never by one film's creature. */
export const CREATURE_DRIFT_NOTE = 'AND ONE RULE STANDS OVER EVERYTHING ABOVE: if the picture shows anybody or anything that is NOT an ordinary person — a creature, a monster, a ghost, a figure with a skull, fire, glow or light of its own — it must end the shot as the SAME creature it began as: the same size beside the people and the room, the same shape of head and body, and the same colour, size and reach of its fire, glow or light. It may move; it may not change. Answer "drifted": true if it grew or shrank, if its fire or glow changed colour, got larger or smaller, or spread onto the floor, the walls or a person, or if its head or body changed shape — even when the shot was asked to move, and even when everything else is as asked — and name that change in "different".';

/* A CAST CREATURE KEEPS ITS BEHAVIOUR IN MOTION (2026-12-14). A creature who "sits upright on the sagging bed… smiling at
 * him" STOOD UP in her clip, dropped her smile, looked down and turned to the bed — and the look answered "only what was
 * asked". Every stock creature has a line saying how it behaves (stock-characters.ts → behaviour: what it does, what it
 * never does). For any scene a cast creature is in, that line goes to the writer of the action lines (a creature moves
 * only as its line allows; the pose and expression its picture shows are kept) and to the look (its expression and its
 * posture are its signature: a change in either fails the clip, whatever the shot was asked). By kind — every creature's
 * own line, nobody's by name. */
export type SceneCreature = { name: string; behaviour: string };
const creatureLines = (list: ReadonlyArray<SceneCreature> | null | undefined): string =>
  (list || []).filter((c) => c && c.name && c.behaviour).slice(0, 3).map((c) => `\nCREATURE: ${String(c.name).trim()} — how it behaves: ${String(c.behaviour).replace(/\s+/g, " ").trim().slice(0, 320)}`).join("");
/** …said to the look, after what the shot was asked and before the rules that stand over everything ("" — no creature). */
export function creatureBehaviourNote(list: ReadonlyArray<SceneCreature> | null | undefined): string {
  const who = (list || []).filter((c) => c && c.name && c.behaviour).slice(0, 3).map((c) => `${String(c.name).trim()} — ${String(c.behaviour).replace(/\s+/g, " ").trim().slice(0, 320).replace(/"/g, "'")}`);
  if (!who.length) return "";
  return `THIS PICTURE HAS A CREATURE IN IT, AND THIS IS HOW IT BEHAVES: ${who.join(" | ")}. Its EXPRESSION and its POSTURE in the FIRST image are its signature. Answer "drifted": true if, in the later images, its expression changed (a fixed smile dropped, softened or became another expression), or its posture changed (sitting became standing, standing became sitting or crouching, upright became slumped), or it turned away or looked elsewhere when it was watching someone, or it does something its line says it never does — EVEN IF the shot was asked to do so, and even when everything else is as asked. Moving the way its line says it moves (drifting nearer, a tilt of the head) with the same expression and posture is not a change.`;
}

/* HOW MANY ARE IN THE PICTURE (2026-12-14). Six films on today's engine with action lines: eighteen clips, two dropped —
 * both the LAST scene, both two-person shots (a man threw down the envelope he was handed; "a second copy of the worker
 * figure appeared on the left"). So a scene with two or more of the cast in it is written small (sceneActionsPrompt), and
 * the engine is told the head count — the one thing it is told about what is in the picture (story-motion.ts →
 * actionMotionPrompt). Not counted — 0 — where the count cannot be trusted: a DETAIL (a hand is not a person to be drawn
 * whole), or words that put others in the room (a crowd, guests, nurses…): "exactly two" there would be a lie. */
const OTHERS_IN_IT = /\b(?:crowds?|people|others|strangers|guests|passers-?by|audience|onlookers|mourners|children|kids|men|women|nurses|doctors|soldiers|officers|figures|silhouettes|everyone|everybody|family|families|customers|patients|students|neighbou?rs)\b/i;
export function headsIn(visual: string | null | undefined, shot: string | null | undefined, present: number): number {
  const n = Math.max(0, Math.round(Number(present) || 0));
  if (!n || String(shot || "") === "detail" || OTHERS_IN_IT.test(String(visual || ""))) return 0;
  return n;
}

/** WHO ELSE IS IN THE PICTURE (2026-12-14). The tenth film with action lines lost its last scene — two of the cast and a
 *  crowd of coworkers: "frosting appears on Omar's nose/face in the later frames" (it was on the other man's beard). The
 *  head count is not said there (headsIn: a crowd makes it a lie), so nothing told the engine what was on whom.
 *    "several" — two or three of the cast, nobody else: what is ON each person stays on them (actionMotionPrompt);
 *    "crowd"   — words that put others in the room, or four or more of the cast: that, and the action line stays on the
 *                named people while everyone else stands as they are (sceneActionsPrompt).
 *  "" — one person, nobody, or a DETAIL (no whole person is in it). */
export function companyIn(visual: string | null | undefined, shot: string | null | undefined, present: number): "" | "several" | "crowd" {
  if (String(shot || "") === "detail") return "";
  const n = Math.max(0, Math.round(Number(present) || 0));
  if (OTHERS_IN_IT.test(String(visual || "")) || n >= 4) return "crowd";
  return n >= 2 ? "several" : "";
}

/* TWO MORE THINGS A CLIP MAY NOT DO (2026-12-14, live films): a DETAIL clip of a hand on a pillow had a capless head lean
 * into it; and a desk clock read 3:17, then 3:19, then nothing readable. Said to the look after the creature rule, by what
 * the FIRST image itself shows — the look is not told the shot's name: a picture with no face in it stays without one,
 * and anything written in it reads the same in every frame. */
export const HELD_THINGS_DRIFT_NOTE = 'TWO MORE, AND THEY STAND AS WELL: (1) if the FIRST image is a DETAIL — only a hand, an object, a part of a thing, with NO head or face in it — then a head, a face or a body coming into the later images is a change that should not have happened, and so is the view pulling back or tilting up to show whose hand it is: answer "drifted": true. (2) Any clock, sign, label, badge or screen in the FIRST image must read exactly the same in the later ones — the same digits, letters and marks: answer "drifted": true if what it shows changed, counted on, was rewritten or turned into marks that cannot be read. (Something too small or too blurred to read in the FIRST image is not judged.)';

/** Why a creature's close-up has no clip, as its story's record says it (story-motion.server.ts → outcomes). */
export const HELD_WHY = "a creature's face, seen close: kept as its picture by our own rule - the engine was not asked";

/** The shots a person is SMALL in (story-shots.ts → StoryShot): a move must cover ground to be seen at all. The first
 *  scene of a told story was a wide corridor and its nurse pushed a cart one metre — "barely reads as motion" (2026-12-14). */
export const FAR_SHOTS: ReadonlySet<string> = new Set(["wide"]);

/** The lines as they came back: one per scene, or null for a scene whose line is missing or empty. Never throws. */
export function parseSceneActions(raw: unknown, n: number): (string | null)[] {
  let list: unknown = null;
  try { const j = typeof raw === "string" ? JSON.parse(raw) : raw; list = j && typeof j === "object" ? (j as { actions?: unknown }).actions : null; } catch { list = null; }
  const got = Array.isArray(list) ? list : [];
  return Array.from({ length: Math.max(0, n) }, (_, i) => {
    const s = typeof got[i] === "string" ? (got[i] as string).replace(/\s+/g, " ").trim().slice(0, SCENE_ACTION_LINE_MAX) : "";
    return s.length >= 12 ? s : null;
  });
}

/* ---- THE LOOK AT A CLIP THAT WAS ASKED TO ACT (2026-12-14) ---------------------------------------------------------------
 * A clip is looked at beside the picture it was made from (story-motion.ts → driftPrompt), and a clip that changed what the
 * picture had settled is dropped. Asked of a clip that was TOLD to act, that question called the action itself a drift:
 * "pushing a metal cart that was not present in the original" — the cart its action line asked for — and the record said
 * drifted:true beside a clip that was rightly kept. So the look is told what the clip was asked to do: what the line asks
 * for is not a change; anything else that changed still is, and still drops the clip. Added AFTER the look's own question. */
export function actedDriftNote(action: string | null | undefined): string {
  const said = String(action || "").replace(/\s+/g, " ").trim().slice(0, SCENE_ACTION_LINE_MAX).replace(/"/g, "'");
  if (!said) return "";
  return `ONE MORE THING, AND IT DECIDES THE ANSWER: this shot was ASKED to do the following — "${said}". Everything that line asks for is EXPECTED and is NOT a change that should not have happened: the movement it describes, a new pose or place in the frame, where somebody ends up, a thing it names coming into the shot or being used. Answer "drifted": false when the only differences are what the line asks for. Answer "drifted": true ONLY for something the line did NOT ask for: a face that became a different person's or lost what made it what it was, somebody or something added that the line does not name, somebody the picture shows gone without the line saying so, a different place, different clothes. In "different", name only such an un-asked change — or say "only what was asked" when there is none.`;
}

/* ---- FILMED FROM THE ACTORS, NOT FROM A STILL (2026-12-16) -------------------------------------------------------------
 * The owner, of a seeded scene: the creature "looks like he isn't apart of the scene but just pasted in, and Cole doesnt
 * look right" — the still is drawn by a picture model from separately lit portraits, then pinned as the clip's first frame,
 * so every flaw of the still is filmed. The same scene asked of Kling 4 with NO first frame — only the actors' own pictures
 * and the words — held both faces and lit the creature by the room ("We're definitely in right direction" … "those are
 * pretty good lowkey"; scratchpad keeper/kling-h, -i). So a scene can be FILMED FROM THE CAST: no start still, the cast's
 * portraits (a stock actor's three-quarter view beside it), the scene's place and action, an 85 mm look ("tell it to film in
 * 85mm"), and the staging that made it frightening — the threat unseen until late, then a real reaction.
 * STORY_FROM_CAST: "off" — never (today's engine: the still is the first frame); "on" — every story on a reference engine;
 * anything else (unset included) — "admin": only a story an operator started. The tag engine-seeded-stills-1216 is the
 * engine as it ran before this. */
export type FromCastMode = "admin" | "on" | "off";
export function fromCastMode(env: Record<string, string | undefined> = process.env): FromCastMode {
  const v = String(env.STORY_FROM_CAST ?? "").trim().toLowerCase();
  return v === "off" ? "off" : v === "on" ? "on" : "admin";
}
export const fromCastAllowed = (mode: FromCastMode, byOperator: boolean): boolean => mode === "on" || (mode === "admin" && byOperator);

/** The look every filmed-from-the-cast scene is asked for — the owner's "85mm", and real film, not a render. */
export const FILM_85 = "Shot on a full-frame cinema camera with an 85mm lens: shallow depth of field, faces sharp, the background softly out of focus; natural motivated light from the scene's own sources, real shadows, fine film grain. Real people in a real place — not CGI, not a render, not an illustration.";
/** How a creature's photo is read: the figure, never the set it was photographed on — and never a glowing prop. */
export const FIGURE_ONLY = "take only the figure itself from that picture, never its background; lit only by this scene's light, dull real surfaces, no glow unless the words give it one";

/** Most pictures a filmed-from-the-cast scene hands over (Kling 4 takes seven). */
export const FROM_CAST_PICTURES_MAX = 6;

/** THE WORDS OF A SCENE FILMED FROM THE CAST: where it is, who is who (each by their picture), what happens, the look. */
export function fromCastPrompt(key: RefEngineKey, o: { place: string; action: string; cast: ReadonlyArray<{ name: string; pictures: number; creature?: boolean }>; held?: { people?: number | null; shot?: string | null; several?: boolean } }): string {
  let n = 1;
  const who = o.cast.map((c) => {
    const words = Array.from({ length: c.pictures }, (_, k) => refWord(key, n + k)).filter(Boolean);
    n += c.pictures;
    const named = words.length > 1 ? `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}` : words[0] || "";
    return c.creature ? `${c.name} is the figure in ${named} — ${FIGURE_ONLY}.` : `${c.name} is the person in ${named}: exactly that face, hair, beard and build for the whole shot.`;
  }).join(" ");
  const place = String(o.place || "").replace(/\s+/g, " ").trim().slice(0, SCENE_ACTION_MAX);
  const said = String(o.action || "").replace(/\s+/g, " ").trim().slice(0, SCENE_ACTION_MAX);
  const notes = o.held ? heldNotes(o.held.people, o.held.shot, o.held.several).trim() : "";
  // (THE BUILD-UP — live 2026-12-16: The Keeper stood beside COLE from the first frame; the stairs bench take, where he
  //  faded in behind Daniel only at the end, was the one that frightened)
  const thing = o.cast.find((c) => c.creature);
  const buildUp = thing ? `BUILD-UP: for most of this take ${thing.name} is not in the frame — or only a still, vague shape deep in the dark nobody has noticed; ${thing.name} is seen clearly only in the last three or four seconds — and then what the words above say happens, fast and for real. ${thing.name} watches and moves toward the people the whole time, never toward the camera; it never looks into the lens. The people never run through or past where ${thing.name} stands.` : "";
  return [`The scene: ${place}`, who, said, notes, buildUp, FILM_85, "One continuous shot, no cut. Nobody speaks and nobody looks at the camera; no words appear on screen."].filter(Boolean).join(" ");
}

/** ONE SCENE FILMED FROM THE CAST: no start still — the cast's pictures, the scene's place and action, its length. */
export function fromCastSceneTake(o: { engine: RefEngineKey; resolution?: unknown; place: string; cast: ReadonlyArray<{ name: string; imgs: ReadonlyArray<string>; creature?: boolean }>; action: string; told: number; aspect: string; held?: { people?: number | null; shot?: string | null; several?: boolean } }) {
  const refs: string[] = [];
  const cast: Array<{ name: string; pictures: number; creature?: boolean }> = [];
  for (const c of o.cast.filter((c) => c && c.name && c.imgs.length).slice(0, SCENE_PORTRAITS_MAX)) {
    const room = FROM_CAST_PICTURES_MAX - refs.length;
    const take = c.imgs.filter(Boolean).slice(0, Math.min(2, room));
    if (!take.length) break;
    refs.push(...take);
    cast.push({ name: c.name, pictures: take.length, creature: c.creature });
  }
  return refTake({
    engine: o.engine, resolution: o.resolution, refs, aspect: o.aspect, audio: false,
    seconds: refSceneSeconds(o.engine, o.told), prompt: fromCastPrompt(o.engine, { place: o.place, action: o.action, cast, held: o.held }),
  });
}
