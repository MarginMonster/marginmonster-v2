/* A SOAP EPISODE, WRITTEN AND FILMED — what it is: soap-story.ts. One opening picture from the cast's portraits, one Kling 4 take that starts
 * on it, its lines captioned where they were heard. The picture and the take's request are kept on the job: a restart never pays for one twice. */
import fs from "node:fs";
import path from "node:path";
import { db } from "../db.server";
import { anthropicText, anthropicVision } from "./anthropic.server";
import { mirrorRender } from "./object-storage.server";
import { persistRemote, repRun } from "./image-generation.server";
import { checkpointJob, repPoll, runFfmpeg } from "./ugc-ad-pipeline.server";
import { createWhisperx, wordsFromWhisperx, type WordT } from "./faceless-video.server";
import { captionFilm } from "./film-captions.server";
import { CONTENT_LANGS } from "./content-lang";
import type { CaptionStyle } from "./narrated-core";
import { falVideoPoll } from "./fal-video.server";
import { liveDeps } from "./lean-scenes.server";
import { refTake, refWord } from "./ref-engines";
import { spokenWords } from "./narrated-core";
import { soapStopped, soapStillThere, SOAP_CAST, SOAP_CLOTHED_ASK, ownSoapActor, soapActor, soapAsk, soapCastOf, soapFolk, soapMakeAsk, soapShapeOf, soapStock, soapStyleOf, soapRan, soapDressAsk, soapGoesOn, soapImg, soapOpenAsk, soapStoryIn, soapEngineOf, soapTakeAsk, soapTrimAsk, soapWords, soapWhoAsk, soapWordsMax, SOAP_SCHEMA, type Own, type SoapLength, type SoapStory, type SoapWorld } from "./soap-story";

/** THE MAKER'S OWN CREATURES (made on the cast page): cartoons and creatures only — a person's face is not an animal's */
export async function ownSoapActors(shopId: string): Promise<Own> {
  const rows = await db.customAvatar.findMany({ where: { shopId, status: "ready", kind: { in: ["cartoon", "monster"] } }, orderBy: { createdAt: "desc" } });
  return rows.flatMap((r) => {
    let first = "";
    try { first = String((JSON.parse(r.files) as unknown[])[0] || ""); } catch { first = ""; }
    return /^[\w.-]+$/.test(first) ? [ownSoapActor({ rowId: r.id, name: r.name, desc: r.desc, gender: r.gender, img: `/renders/${first}` })] : [];
  });
}

/** nobody picked: a dozen of them, different every time, and one child */
function somebody(world: SoapWorld, idea = ""): string[] {
  // (…and whoever of ours is the very kind the order names, first: "two cats" are two of our cats)
  const named = SOAP_CAST.filter((a) => a.world === world && a.look.toLowerCase().split(/[^a-z]+/).some((w) => w.length > 2 && !/^(?:the|and|with|her|his|big|one|two|long|dark|white|black|grey|brown|pink|red|green|hair|human|eyes|ears|small|tall|little|soft|woman|man)$/.test(w) && new RegExp(`\\b${w}s?\\b`, "i").test(idea))).map((a) => a.id);
  const all = SOAP_CAST.filter((a) => a.world === world), mix = (x: typeof all): typeof all => x.map((a) => [Math.random(), a] as const).sort((a, b) => a[0] - b[0]).map(([, a]) => a);
  return [...new Set([...named.slice(0, 12), ...[...mix(all.filter((a) => !a.kid)).slice(0, named.length ? 4 : 12), ...mix(all.filter((a) => a.kid)).slice(0, 1)].map((a) => a.id)])];
}
/** THE WRITER: the thinking one the films have (12-23: soaps were written by our smallest model, and it did not follow what people typed) */
const told = (ask: string, think: "low" | "high"): Promise<string> => anthropicText(ask, { maxTokens: think === "high" ? 16000 : 6000, think, ...(think === "high" ? { thinkModel: (process.env.FILM_WRITER_MODEL || "").trim() || "claude-fable-5-2" } : {}), jsonSchema: { name: "soap_episode", schema: SOAP_SCHEMA as unknown as Record<string, unknown> } });
const jsonIn = (said: string): Record<string, unknown> | null => { try { return JSON.parse(said.slice(said.indexOf("{"), said.lastIndexOf("}") + 1)) as Record<string, unknown>; } catch { return null; } };
export async function writeSoap(o: { world: SoapWorld; idea: string; cast: string[]; seconds: SoapLength; /** by code */ lang: string; captions?: CaptionStyle; place?: string; used?: string[]; after?: SoapStory | null; /** the cast keep the outfit of their own picture (an episode keeps what its show began with) */ keepLook?: boolean; own?: Own; /** the stage's own pair, when the order brought its people (soap-story.ts → soapAsk) */ shown?: string[] }): Promise<SoapStory> {
  const keepLook = o.after ? !!o.after.keepLook : !!o.keepLook;
  const own = o.own || [], fixed = { ...(keepLook ? { keepLook: true as const } : {}), world: o.world, seconds: o.seconds, episode: o.after ? o.after.episode + 1 : 1, ...(o.after ? { title: o.after.title } : {}), idea: o.idea, lang: o.after?.lang || o.lang, captions: o.after?.captions || o.captions || "bold" };
  const ask = soapAsk({ ...o, keepLook, lang: CONTENT_LANGS[fixed.lang] || "English", pool: o.cast.length ? [] : somebody(o.world, o.idea) });
  let story: SoapStory | null = null;
  for (let i = 0; i < 2 && !story; i++) {
    const said = await told(ask, "high"), raw = jsonIn(said);
    story = raw ? soapStoryIn({ ...soapStillThere(raw, o.after), ...fixed }, own) : null;
    // (a stock line all the same: written once more, and then what there is, is used)
    if (story && !i && soapStock(story, o.idea)) { const first: SoapStory = story, again = jsonIn(await told(`${ask}\n\nYour last try used a stock soap line. Write it again without one.`, "high").catch(() => "")); story = (again && soapStoryIn({ ...soapStillThere(again, o.after), ...fixed }, own)) || first; }
    if (!story) console.error(`[soap] the script could not be used (try ${i + 1}): ${said.replace(/\s+/g, " ").slice(0, 600)}`);
  }
  if (!story) throw new Error("the episode came back unreadable");
  // (ONE WRITER — 12-24: a second pass held the script against the order and wrote it again; the writer now does that itself, before it answers)
  story = soapGoesOn(story, o.after);
  if (soapWords(story) > soapWordsMax(story.seconds)) {
    try {
      const less = jsonIn(await told(soapTrimAsk(story), "low")), cut = less ? soapStoryIn({ ...soapStillThere(less, story), ...fixed, title: story.title }, own) : null;
      if (cut && cut.shots.length === story.shots.length && soapWords(cut) < soapWords(story)) story = cut;
    } catch (e) { console.error("[soap] not shortened:", e instanceof Error ? e.message.slice(0, 160) : e); }
  }
  return story;
}

/** how big each shape is finished */
const SIZE = { "9:16": [720, 1280], "16:9": [1280, 720], "1:1": [960, 960] } as const;

/** the opening picture of the episode before this one, when it was made here and is still on the disk */
async function lastEpisode(shopId: string, s: SoapStory, dir: string): Promise<{ picture: string; extras: NonNullable<SoapStory["extras"]> }> {
  try {
    const rows = await db.asset.findMany({ where: { shopId, type: "VIDEO_AD", title: `Soap — ${s.title}${s.episode > 2 ? ` · ${s.episode - 1}` : ""}` }, orderBy: { createdAt: "desc" }, take: 1, select: { metaJson: true } });
    const m = (JSON.parse(rows[0]?.metaJson || "{}") as { soap?: { picture?: unknown; extras?: NonNullable<SoapStory["extras"]> } }).soap, v = String(m?.picture || "");
    // (it stopped somewhere else than it opened: that place, off the film itself)
    const was = m && soapStoryIn(m), stop = was ? soapStopped(was) : null, clip = path.basename(String((m as { clip?: unknown })?.clip || ""));
    if (stop?.at != null) {
      const f = `${clip.replace(/\.mp4$/i, "")}-stopped.jpg`, there = /^[\w.-]+\.mp4$/.test(clip) && fs.existsSync(path.join(dir, clip)) && (await runFfmpeg(["-y", "-ss", stop.at.toFixed(2), "-i", path.join(dir, clip), "-frames:v", "1", "-q:v", "3", path.join(dir, f)])).status === 0;
      return { picture: there ? `/renders/${f}` : "", extras: Array.isArray(m?.extras) ? m.extras : [] };
    }
    return { picture: /^\/renders\/[\w.-]+$/.test(v) && fs.existsSync(path.join(dir, path.basename(v))) ? v : "", extras: Array.isArray(m?.extras) ? m.extras : [] };
  } catch { return { picture: "", extras: [] }; }
}

/** ARE THEY ALL DRESSED? false only when it was looked at and one is not (a check that could not be made stops nobody) */
async function lookedAt(urls: string[], more = ""): Promise<{ dressed: boolean; right: boolean }> {
  try {
    const m = (await anthropicVision(SOAP_CLOTHED_ASK + more, urls, { maxTokens: 80, model: "claude-sonnet-4-6" })).match(/\{[\s\S]*?\}/);
    const j = m ? (JSON.parse(m[0]) as { dressed?: boolean; right?: boolean }) : {};
    return { dressed: j.dressed !== false, right: j.right !== false };
  } catch (e) { console.error("[soap] not looked at:", e instanceof Error ? e.message.slice(0, 160) : e); return { dressed: true, right: true }; }
}
const clothed = async (urls: string[]): Promise<boolean> => (await lookedAt(urls)).dressed;
/** A picture drawn and looked at. Undressed is never used. WHO it is, is held LOOSELY (the owner, 12-23: "character check should be loose on animal and
 *  fruit… it's expected for variation"): a wrong one is drawn once more, and then what there is, is used — it never stops an episode. */
async function drawnDressed(draw: (attempt: number) => Promise<string>, base: string, who: Own): Promise<string> {
  let near = "";
  for (let i = 0; i < 3; i++) {
    const u = await draw(i), j = await lookedAt([`${base}${u}`], soapWhoAsk(who));
    if (j.dressed && (j.right || near)) return u;
    if (j.dressed) near = u;
    console.error(`[soap] ${j.dressed ? "not quite the character" : "undressed"} in ${u}: drawn again`);
  }
  if (near) return near;
  throw new Error("[soap] a character would not come out right");
}

export async function generateSoap(o: { shopId: string; story: SoapStory; own?: Own; section?: string; jobId?: string; have?: { picture?: string; take?: string; dressed?: unknown } }): Promise<string> {
  const base = (process.env.SHOPIFY_APP_URL || "").replace(/\/$/, ""), dir = path.join(process.cwd(), "data", "renders"), shape = soapShapeOf(o.story.shape), [W, H] = SIZE[shape];
  fs.mkdirSync(dir, { recursive: true });
  const worn: Record<string, string> = {}, kept = (o.have?.dressed && typeof o.have.dressed === "object" ? o.have.dressed : {}) as Record<string, unknown>;
  const onDisk = (v: unknown): string => { const k = String(v || ""); return /^\/renders\/[\w.-]+$/.test(k) && fs.existsSync(path.join(dir, path.basename(k))) ? k : ""; };
  const own = soapFolk(o.story, o.own || []), last = o.story.episode > 1 ? await lastEpisode(o.shopId, o.story, dir) : null;
  const face = (id: string): string => `${base}${worn[id] || soapImg(soapActor(id, own) || id)}`;
  if (soapCastOf(o.story, own).some((a) => a.own && !a.made && !fs.existsSync(path.join(dir, path.basename(a.own))))) throw new Error("[soap] a character's picture is gone");
  // WHO WAS INVENTED FOR IT, drawn first, in this episode's clothes: the same person as last time when they were in the last one
  if (!o.have?.take) for (const x of o.story.extras || []) {
    const a = soapActor(x.id, own)!, was = last?.extras.find((y) => y.id === x.id && y.look === x.look)?.pic, family = x.like && x.like !== x.id ? soapActor(x.like, own) : null;
    worn[x.id] = onDisk(kept[x.id]) || onDisk(x.pic) || onDisk(was) || (await drawnDressed(async () => persistRemote(await repRun("google/nano-banana", { prompt: soapMakeAsk(o.story, a, !!family && !!(worn[family.id] || !family.made)), image_input: [`${base}${soapImg(soapStyleOf(a))}`, ...(family && (worn[family.id] || !family.made) ? [face(family.id)] : [])], aspect_ratio: "3:4", output_format: "jpg" }), "jpg"), base, [a]));
    if (o.jobId) await checkpointJob(o.jobId, { ckSoapDressed: { ...worn } });
  }
  // THE OPENING PICTURE
  let picture = o.have?.picture || "";
  if (!/^\/renders\/[\w.-]+$/.test(picture) || !fs.existsSync(path.join(dir, path.basename(picture)))) {
    const before = last?.picture || "";
    picture = await drawnDressed(async (attempt) => {
    // (the last try goes without the last episode's picture: the room in words, and the right people)
    const room = attempt < 2 ? before : "", p = soapOpenAsk(o.story, own, !!room);
    const ask = { prompt: p.ask, image_input: [...p.refs.map(face), ...(room ? [`${base}${room}`] : [])], aspect_ratio: shape, output_format: "jpg" };
    let drawn: string;
    try { drawn = await repRun("google/nano-banana-pro", { ...ask, resolution: "1K" }, 240_000); }
    // (its filter now and then turns down an ordinary dressed character: asked of its sister once)
    catch (e) { console.error("[soap] opening picture asked again:", e instanceof Error ? e.message.slice(0, 160) : e); drawn = await repRun("google/nano-banana", ask); }
    return persistRemote(drawn, "jpg");
    }, base, o.story.shots[0].cast.map((id) => soapActor(id, own)!).filter(Boolean));
    if (o.jobId) await checkpointJob(o.jobId, { ckSoapPicture: picture });
  }
  // THE TAKE
  const engine = soapEngineOf(o.story), t = soapTakeAsk(o.story, (n) => refWord(engine, n), own);
  // WHO COMES IN LATER, dressed for it (kept on the job as they are drawn)
  if (!o.have?.take) for (const id of t.refs) {
    if (worn[id]) continue;
    const a = soapActor(id, own)!;
    worn[id] = onDisk(kept[id]) || await drawnDressed(async () => persistRemote(await repRun("google/nano-banana", { prompt: soapDressAsk(o.story, a), image_input: [face(id)], aspect_ratio: "3:4", output_format: "jpg" }), "jpg"), base, [a]);
    if (o.jobId) await checkpointJob(o.jobId, { ckSoapDressed: { ...worn } });
  }
  const made = refTake({ engine, prompt: t.ask, start: engine === "kling4" ? `${base}${picture}` : "", refs: [`${base}${picture}`, ...t.refs.map((id) => (worn[id] ? `${base}${worn[id]}` : face(id)))], seconds: o.story.seconds, aspect: shape, resolution: "720p" });
  if (!made.ok) throw new Error(`[soap] ${made.error}`);
  // (Wan films our words, never its own rewriting of them — lean-scenes.ts → wanAsWritten)
  if (engine === "wan30") made.take.input.enable_prompt_expansion = false;
  let take = o.have?.take || "";
  if (!take) {
    take = await liveDeps.submit(made.take.endpoint, made.take.input);
    if (o.jobId) await checkpointJob(o.jobId, { ckSoapTake: take });
  }
  let clip = "";
  try { clip = await liveDeps.fetchClip(await falVideoPoll(made.take.endpoint, take, 30 * 60_000), "soap"); }
  // (a take that FAILED is asked for anew when the job is tried again; one still being made is waited for)
  catch (e) { if (o.jobId && !/tim(e|ed) ?out|still/i.test(e instanceof Error ? e.message : "")) await checkpointJob(o.jobId, { ckSoapTake: "" }); throw e; }
  // THE FINISHED TAKE IS LOOKED AT TOO: six moments of it. Somebody undressed in it: it is nobody's episode (the job fails, the tokens go back)
  const looks: string[] = [];
  for (let i = 0; i < 6; i++) {
    const f = `${path.basename(clip).replace(/\.mp4$/i, "")}-look${i}.jpg`;
    if ((await runFfmpeg(["-y", "-ss", (((i + 0.5) / 6) * o.story.seconds).toFixed(2), "-i", clip, "-frames:v", "1", "-vf", "scale=540:-2", "-q:v", "4", path.join(dir, f)])).status === 0) looks.push(f);
  }
  const fine = !looks.length || (await clothed(looks.map((f) => `${base}/renders/${f}`)));
  for (const f of looks) { try { fs.rmSync(path.join(dir, f), { force: true }); } catch { /* swept later */ } }
  if (!fine) { if (o.jobId) await checkpointJob(o.jobId, { ckSoapTake: "", ckSoapPicture: "", ckSoapDressed: null }); throw new Error("[soap] somebody was filmed undressed"); }
  const id = `soap-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`, out = `${id}.mp4`, style = o.story.captions || "bold", lang = o.story.lang || "en";
  const r = await runFfmpeg(["-y", "-i", clip, "-vf", `scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},format=yuv420p`,
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", path.join(dir, out)]);
  if (r.status !== 0) throw new Error(`[soap] the episode would not be put together: ${String(r.stderr || "").slice(-300)}`);
  // ITS LINES, WHERE THEY WERE HEARD (not heard: where the script put them), by the rooms' own caption maker, in the style that was picked
  if (style !== "off") {
    let heard: WordT[] = [];
    try { heard = spokenWords(wordsFromWhisperx(await repPoll(await createWhisperx(`${base}/renders/${path.basename(clip)}`, lang), 4 * 60_000, "soap-words"))); }
    catch (e) { console.error("[soap] not listened to:", e instanceof Error ? e.message.slice(0, 160) : e); }
    await captionFilm({ filmPath: path.join(dir, out), lines: o.story.shots.map((x) => (x.by ? x.say : "")), clipDurs: soapRan(o.story, heard), style, lang, jobId: o.jobId });
  }
  try { await mirrorRender(out, fs.readFileSync(path.join(dir, out))); } catch { /* the disk copy is what is used */ }
  const asset = await db.asset.create({ data: {
    shopId: o.shopId, type: "VIDEO_AD", status: "PENDING", title: `Soap — ${o.story.title}${o.story.episode > 1 ? ` · ${o.story.episode}` : ""}`,
    bodyJson: JSON.stringify({ style: "SOAP", videoUrl: `/renders/${out}`, prompt: o.story.shots.filter((s) => s.by).map((s) => s.say).join(" / ").slice(0, 900) }),
    metaJson: JSON.stringify({ kind: "soap", section: o.section || "creator", aspect: shape, seconds: o.story.seconds, ...(o.jobId ? { jobId: o.jobId } : {}), soap: { ...o.story, ...(o.story.extras ? { extras: o.story.extras.map((x) => ({ ...x, ...(worn[x.id] ? { pic: worn[x.id] } : {}) })) } : {}), picture, clip: `/renders/${path.basename(clip)}` } }),
  } });
  return asset.id;
}
