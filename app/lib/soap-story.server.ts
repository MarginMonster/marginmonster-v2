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
import { falVideoPoll } from "./fal-video.server";
import { liveDeps } from "./lean-scenes.server";
import { refTake, refWord } from "./ref-engines";
import { SOAP_CAST, SOAP_CLOTHED_ASK, ownSoapActor, soapActor, soapAsk, soapCaptions, soapCastOf, soapCheckAsk, soapDressAsk, soapGoesOn, soapImg, soapOpenAsk, soapStoryIn, soapTakeAsk, soapTrimAsk, soapWords, soapWhoAsk, soapWordsMax, SOAP_SCHEMA, type Own, type SoapLength, type SoapStory, type SoapWorld } from "./soap-story";

/** THE MAKER'S OWN CREATURES (made on the cast page): cartoons and creatures only — a person's face is not an animal's */
export async function ownSoapActors(shopId: string): Promise<Own> {
  const rows = await db.customAvatar.findMany({ where: { shopId, status: "ready", kind: { in: ["cartoon", "monster"] } }, orderBy: { createdAt: "desc" }, take: 40 });
  return rows.flatMap((r) => {
    let first = "";
    try { first = String((JSON.parse(r.files) as unknown[])[0] || ""); } catch { first = ""; }
    return /^[\w.-]+$/.test(first) ? [ownSoapActor({ rowId: r.id, name: r.name, desc: r.desc, gender: r.gender, img: `/renders/${first}` })] : [];
  });
}

/** nobody picked: a dozen of them, different every time, and one child */
function somebody(world: SoapWorld): string[] {
  const all = SOAP_CAST.filter((a) => a.world === world), mix = (x: typeof all): typeof all => x.map((a) => [Math.random(), a] as const).sort((a, b) => a[0] - b[0]).map(([, a]) => a);
  return [...mix(all.filter((a) => !a.kid)).slice(0, 12), ...mix(all.filter((a) => a.kid)).slice(0, 1)].map((a) => a.id);
}
/** THE WRITER: the thinking one the films have (12-23: soaps were written by our smallest model, and it did not follow what people typed) */
const told = (ask: string, think: "low" | "medium"): Promise<string> => anthropicText(ask, { maxTokens: 6000, think, jsonSchema: { name: "soap_episode", schema: SOAP_SCHEMA as unknown as Record<string, unknown> } });
const jsonIn = (said: string): Record<string, unknown> | null => { try { return JSON.parse(said.slice(said.indexOf("{"), said.lastIndexOf("}") + 1)) as Record<string, unknown>; } catch { return null; } };
export async function writeSoap(o: { world: SoapWorld; idea: string; cast: string[]; seconds: SoapLength; lang: string; after?: SoapStory | null; own?: Own }): Promise<SoapStory> {
  const own = o.own || [], fixed = { world: o.world, seconds: o.seconds, episode: o.after ? o.after.episode + 1 : 1, ...(o.after ? { title: o.after.title } : {}), idea: o.idea };
  const ask = soapAsk({ ...o, pool: o.cast.length ? [] : somebody(o.world) });
  let story: SoapStory | null = null;
  for (let i = 0; i < 2 && !story; i++) {
    const said = await told(ask, "medium"), raw = jsonIn(said);
    story = raw ? soapStoryIn({ ...raw, ...fixed }, own) : null;
    if (!story) console.error(`[soap] the script could not be used (try ${i + 1}): ${said.replace(/\s+/g, " ").slice(0, 600)}`);
  }
  if (!story) throw new Error("the episode came back unreadable");
  // WHAT WAS ORDERED IS THERE? held against the maker's words once, and put right
  if (o.idea.trim()) {
    try {
      const held = jsonIn(await told(soapCheckAsk(story, o.idea), "low")), right = held ? soapStoryIn({ ...held, ...fixed }, own) : null;
      if (right) story = right;
    } catch (e) { console.error("[soap] not held against the order:", e instanceof Error ? e.message.slice(0, 160) : e); }
  }
  story = soapGoesOn(story, o.after);
  if (soapWords(story) > soapWordsMax(story.seconds)) {
    try {
      const less = jsonIn(await told(soapTrimAsk(story), "low")), cut = less ? soapStoryIn({ ...less, ...fixed, title: story.title }, own) : null;
      if (cut && cut.shots.length === story.shots.length && soapWords(cut) < soapWords(story)) story = cut;
    } catch (e) { console.error("[soap] not shortened:", e instanceof Error ? e.message.slice(0, 160) : e); }
  }
  return story;
}

const W = 720, H = 1280;
const inFilter = (p: string): string => p.replace(/\\/g, "/").replace(/:/g, "\\:").replace(/'/g, "");
const T = (s: number): string => `0:00:${s.toFixed(2).padStart(5, "0")}`;
export function soapAss(caps: ReadonlyArray<{ text: string; from: number; to: number }>): string {
  return ["[Script Info]", "ScriptType: v4.00+", `PlayResX: ${W}`, `PlayResY: ${H}`, "WrapStyle: 0", "", "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
    "Style: T,Poppins,72,&H00FFFFFF,&H00FFFFFF,&H00101010,&H90000000,-1,0,0,0,100,100,0,0,1,4,3,2,46,46,190,1", "", "[Events]",
    "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
    ...caps.filter((c) => c.to - c.from > 0.1).map((c) => `Dialogue: 0,${T(c.from)},${T(c.to)},T,,0,0,0,,${c.text.replace(/[{}\\]/g, "")}`), ""].join("\n");
}

/** the opening picture of the episode before this one, when it was made here and is still on the disk */
async function lastPicture(shopId: string, s: SoapStory, dir: string): Promise<string> {
  try {
    const rows = await db.asset.findMany({ where: { shopId, type: "VIDEO_AD", title: `Soap — ${s.title}${s.episode > 2 ? ` · ${s.episode - 1}` : ""}` }, orderBy: { createdAt: "desc" }, take: 1, select: { metaJson: true } });
    const v = String((JSON.parse(rows[0]?.metaJson || "{}") as { soap?: { picture?: unknown } }).soap?.picture || "");
    return /^\/renders\/[\w.-]+$/.test(v) && fs.existsSync(path.join(dir, path.basename(v))) ? v : "";
  } catch { return ""; }
}

/** ARE THEY ALL DRESSED? false only when it was looked at and one is not (a check that could not be made stops nobody) */
async function clothed(urls: string[], more = ""): Promise<boolean> {
  try {
    const m = (await anthropicVision(SOAP_CLOTHED_ASK + more, urls, { maxTokens: 80, model: "claude-sonnet-4-6" })).match(/\{[\s\S]*?\}/);
    const j = m ? (JSON.parse(m[0]) as { dressed?: boolean; right?: boolean }) : {};
    return j.dressed !== false && j.right !== false;
  } catch (e) { console.error("[soap] not looked at:", e instanceof Error ? e.message.slice(0, 160) : e); return true; }
}
/** a picture drawn and looked at; one with somebody undressed, or with the wrong character in it, is drawn again, and never used */
async function drawnDressed(draw: (attempt: number) => Promise<string>, base: string, who: Own): Promise<string> {
  for (let i = 0; i < 3; i++) { const u = await draw(i); if (await clothed([`${base}${u}`], soapWhoAsk(who))) return u; console.error(`[soap] undressed or the wrong character in ${u}: drawn again`); }
  throw new Error("[soap] a character would not come out right");
}

export async function generateSoap(o: { shopId: string; story: SoapStory; own?: Own; section?: string; jobId?: string; have?: { picture?: string; take?: string; dressed?: unknown } }): Promise<string> {
  const base = (process.env.SHOPIFY_APP_URL || "").replace(/\/$/, ""), dir = path.join(process.cwd(), "data", "renders");
  fs.mkdirSync(dir, { recursive: true });
  const own = o.own || [], face = (id: string): string => `${base}${soapImg(soapActor(id, own) || id)}`;
  if (soapCastOf(o.story, own).some((a) => a.own && !fs.existsSync(path.join(dir, path.basename(a.own))))) throw new Error("[soap] a character's picture is gone");
  // THE OPENING PICTURE
  let picture = o.have?.picture || "";
  if (!/^\/renders\/[\w.-]+$/.test(picture) || !fs.existsSync(path.join(dir, path.basename(picture)))) {
    const before = o.story.episode > 1 ? await lastPicture(o.shopId, o.story, dir) : "";
    picture = await drawnDressed(async (attempt) => {
    // (the last try goes without the last episode's picture: the room in words, and the right people)
    const room = attempt < 2 ? before : "", p = soapOpenAsk(o.story, own, !!room);
    const ask = { prompt: p.ask, image_input: [...p.refs.map(face), ...(room ? [`${base}${room}`] : [])], aspect_ratio: "9:16", output_format: "jpg" };
    let drawn: string;
    try { drawn = await repRun("google/nano-banana-pro", { ...ask, resolution: "1K" }, 240_000); }
    // (its filter now and then turns down an ordinary dressed character: asked of its sister once)
    catch (e) { console.error("[soap] opening picture asked again:", e instanceof Error ? e.message.slice(0, 160) : e); drawn = await repRun("google/nano-banana", ask); }
    return persistRemote(drawn, "jpg");
    }, base, o.story.shots[0].cast.map((id) => soapActor(id, own)!).filter(Boolean));
    if (o.jobId) await checkpointJob(o.jobId, { ckSoapPicture: picture });
  }
  // THE TAKE
  const t = soapTakeAsk(o.story, (n) => refWord("kling4", n), own);
  // WHO COMES IN LATER, dressed for it (kept on the job as they are drawn)
  const kept = (o.have?.dressed && typeof o.have.dressed === "object" ? o.have.dressed : {}) as Record<string, unknown>, worn: Record<string, string> = {};
  if (!o.have?.take) for (const id of t.refs) {
    const k = String(kept[id] || ""), a = soapActor(id, own)!;
    worn[id] = /^\/renders\/[\w.-]+$/.test(k) && fs.existsSync(path.join(dir, path.basename(k))) ? k
      : await drawnDressed(async () => persistRemote(await repRun("google/nano-banana", { prompt: soapDressAsk(o.story, a), image_input: [face(id)], aspect_ratio: "3:4", output_format: "jpg" }), "jpg"), base, [a]);
    if (o.jobId) await checkpointJob(o.jobId, { ckSoapDressed: { ...worn } });
  }
  const made = refTake({ engine: "kling4", prompt: t.ask, start: `${base}${picture}`, refs: [`${base}${picture}`, ...t.refs.map((id) => (worn[id] ? `${base}${worn[id]}` : face(id)))], seconds: o.story.seconds, aspect: "9:16", resolution: "720p" });
  if (!made.ok) throw new Error(`[soap] ${made.error}`);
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
  // ITS LINES, WHERE THEY WERE HEARD (not heard: where the script put them)
  let heard: WordT[] = [];
  try { heard = wordsFromWhisperx(await repPoll(await createWhisperx(`${base}/renders/${path.basename(clip)}`, null), 4 * 60_000, "soap-words")); }
  catch (e) { console.error("[soap] not listened to:", e instanceof Error ? e.message.slice(0, 160) : e); }
  const id = `soap-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`, out = `${id}.mp4`, ass = path.join(dir, `${id}.ass`);
  try {
    fs.writeFileSync(ass, soapAss(soapCaptions(o.story, heard)));
    const r = await runFfmpeg(["-y", "-i", clip, "-vf", `scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},ass=filename='${inFilter(ass)}':fontsdir='${inFilter(path.join(process.cwd(), "public", "fonts"))}',format=yuv420p`,
      "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", path.join(dir, out)]);
    if (r.status !== 0) throw new Error(`[soap] the captions would not go on: ${String(r.stderr || "").slice(-300)}`);
  } finally { try { fs.rmSync(ass, { force: true }); } catch { /* swept later */ } }
  try { await mirrorRender(out, fs.readFileSync(path.join(dir, out))); } catch { /* the disk copy is what is used */ }
  const asset = await db.asset.create({ data: {
    shopId: o.shopId, type: "VIDEO_AD", status: "PENDING", title: `Soap — ${o.story.title}${o.story.episode > 1 ? ` · ${o.story.episode}` : ""}`,
    bodyJson: JSON.stringify({ style: "SOAP", videoUrl: `/renders/${out}`, prompt: o.story.shots.filter((s) => s.by).map((s) => s.say).join(" / ").slice(0, 900) }),
    metaJson: JSON.stringify({ kind: "soap", section: o.section || "creator", aspect: "9:16", seconds: o.story.seconds, ...(o.jobId ? { jobId: o.jobId } : {}), soap: { ...o.story, picture, clip: `/renders/${path.basename(clip)}` } }),
  } });
  return asset.id;
}
