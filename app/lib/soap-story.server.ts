/* A SOAP EPISODE, WRITTEN AND MADE — what it is: soap-story.ts. The scenes drawn from the cast's portraits (kept on the job as they come: a
 * restart never draws one twice), each moved slowly with its line under it, joined, one of our three pieces of music under all of it. */
import fs from "node:fs";
import path from "node:path";
import { db } from "../db.server";
import { anthropicText } from "./anthropic.server";
import { mirrorRender } from "./object-storage.server";
import { persistRemote, repRun } from "./image-generation.server";
import { checkpointJob, runFfmpeg } from "./ugc-ad-pipeline.server";
import { SOAP_ART, soapAsk, soapDrawAsk, soapLength, soapSeconds, soapStoryIn, type SoapStory, type SoapWorld } from "./soap-story";

export async function writeSoap(o: { world: SoapWorld; idea: string; cast: string[]; lang: string; after?: SoapStory | null }): Promise<SoapStory> {
  const said = await anthropicText(soapAsk(o), { maxTokens: 3500 });
  let raw: Record<string, unknown> | null = null;
  try { raw = JSON.parse(said.slice(said.indexOf("{"), said.lastIndexOf("}") + 1)) as Record<string, unknown>; } catch { raw = null; }
  const story = raw ? soapStoryIn({ ...raw, world: o.world, episode: o.after ? o.after.episode + 1 : 1, ...(o.after ? { title: o.after.title } : {}) }) : null;
  if (!story) throw new Error("the episode came back unreadable");
  return story;
}

const W = 720, H = 1280;
const inFilter = (p: string): string => p.replace(/\\/g, "/").replace(/:/g, "\\:").replace(/'/g, "");
const T = (s: number): string => `0:00:${s.toFixed(2).padStart(5, "0")}`;
export function soapAss(say: string, seconds: number): string {
  return ["[Script Info]", "ScriptType: v4.00+", `PlayResX: ${W}`, `PlayResY: ${H}`, "WrapStyle: 0", "", "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
    `Style: T,Poppins,${say.length > 60 ? 62 : 70},&H00FFFFFF,&H00FFFFFF,&H00101010,&H90000000,-1,0,0,0,100,100,0,0,1,4,3,2,46,46,150,1`, "", "[Events]",
    "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
    `Dialogue: 0,${T(0.15)},${T(seconds)},T,,0,0,0,,{\\fad(160,0)}${say.replace(/[{}\\]/g, "")}`, ""].join("\n");
}
/** BLACK BARS the picture model sometimes draws above and below (the first episode's second scene): the crop that takes them off, or "".
 *  Only even bars across the whole width count — a dark night sky is not one. `log`: ffmpeg's own cropdetect lines. PURE. */
export function barsOff(log: string, w: number, h: number): string {
  const m = [...log.matchAll(/crop=(\d+):(\d+):(\d+):(\d+)/g)].pop();
  if (!m || !(w > 0 && h > 0)) return "";
  const [cw, ch, , y] = m.slice(1).map(Number), below = h - ch - y;
  return cw > w * 0.96 && ch > h * 0.5 && ch < h * 0.9 && y > h * 0.04 && Math.abs(y - below) < h * 0.03 ? `crop=iw:${ch}:0:${y},` : "";
}

export async function generateSoap(o: { shopId: string; story: SoapStory; section?: string; jobId?: string; have?: string[] }): Promise<string> {
  const base = (process.env.SHOPIFY_APP_URL || "").replace(/\/$/, "");
  const dir = path.join(process.cwd(), "data", "renders");
  fs.mkdirSync(dir, { recursive: true });
  const { scenes, world } = o.story, n = scenes.length;
  const pics = scenes.map((_, i) => { const k = o.have?.[i] || ""; return /^\/renders\/[\w.-]+$/.test(k) && fs.existsSync(path.join(dir, path.basename(k))) ? k : ""; });
  for (let i = 0; i < n; i += 3) {
    await Promise.all([i, i + 1, i + 2].filter((k) => k < n && !pics[k]).map(async (k) => {
      const refs = scenes[k].cast.map((id) => `${base}/soaps/${id}.jpg?v=${SOAP_ART}`);
      pics[k] = await persistRemote(await repRun("google/nano-banana", { prompt: soapDrawAsk(world, scenes[k]), ...(refs.length ? { image_input: refs } : {}), aspect_ratio: "9:16", output_format: "jpg" }), "jpg");
    }));
    if (o.jobId) await checkpointJob(o.jobId, { ckSoapPics: [...pics] });
  }
  const id = `soap-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`, out = `${id}.mp4`;
  const tmp = path.join(dir, `${id}-parts`);
  fs.mkdirSync(tmp, { recursive: true });
  const total = soapLength(o.story);
  try {
    for (let i = 0; i < n; i++) {
      const secs = soapSeconds(scenes[i], i === n - 1), frames = Math.round(secs * 30), pic = path.join(dir, path.basename(pics[i]));
      const ass = path.join(tmp, `${i}.ass`);
      fs.writeFileSync(ass, soapAss(scenes[i].say, secs));
      const seen = await runFfmpeg(["-loop", "1", "-i", pic, "-vf", "cropdetect=24:2:1", "-frames:v", "4", "-f", "null", "-"]);
      const size = /Video:.*?(\d{3,5})x(\d{3,5})/.exec(seen.stderr || "");
      const bars = size ? barsOff(seen.stderr, Number(size[1]), Number(size[2])) : "";
      // (every other scene is pushed into, the rest are pulled out of; 2x the frame, so the slow move does not step)
      const zoom = i % 2 ? `1.15-0.13*on/${frames}` : `1.02+0.13*on/${frames}`;
      const graph = `${bars}scale=${W * 2}:${H * 2}:force_original_aspect_ratio=increase,crop=${W * 2}:${H * 2},zoompan=z='${zoom}':x='(iw-iw/zoom)/2':y='(ih-ih/zoom)*0.35':d=${frames}:s=${W}x${H}:fps=30,ass=filename='${inFilter(ass)}':fontsdir='${inFilter(path.join(process.cwd(), "public", "fonts"))}',format=yuv420p`;
      const r = await runFfmpeg(["-y", "-i", pic, "-vf", graph, "-frames:v", String(frames), "-r", "30", "-c:v", "libx264", "-preset", "veryfast", "-crf", "21", path.join(tmp, `${i}.mp4`)]);
      if (r.status !== 0) throw new Error(`[soap] scene ${i} would not cut: ${String(r.stderr || "").slice(-300)}`);
    }
    fs.writeFileSync(path.join(tmp, "list.txt"), scenes.map((_, i) => `file '${i}.mp4'`).join("\n"));
    const j = await runFfmpeg(["-y", "-f", "concat", "-safe", "0", "-i", path.join(tmp, "list.txt"), "-stream_loop", "-1", "-i", path.join(process.cwd(), "public", "soaps", `${o.story.music}.mp3`),
      "-filter_complex", `[1:a]atrim=0:${total},afade=t=in:d=0.4,afade=t=out:st=${Math.max(0, total - 1.6).toFixed(2)}:d=1.6[a]`, "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "160k", "-t", String(total), "-movflags", "+faststart", path.join(dir, out)]);
    if (j.status !== 0) throw new Error(`[soap] would not join: ${String(j.stderr || "").slice(-300)}`);
  } finally { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* swept later */ } }
  try { await mirrorRender(out, fs.readFileSync(path.join(dir, out))); } catch { /* the disk copy is what is used */ }
  const asset = await db.asset.create({ data: {
    shopId: o.shopId, type: "VIDEO_AD", status: "PENDING", title: `Soap — ${o.story.title}${o.story.episode > 1 ? ` · ${o.story.episode}` : ""}`,
    bodyJson: JSON.stringify({ style: "SOAP", videoUrl: `/renders/${out}`, prompt: scenes.map((s) => s.say).join(" / ").slice(0, 900) }),
    metaJson: JSON.stringify({ kind: "soap", section: o.section || "creator", aspect: "9:16", seconds: total, ...(o.jobId ? { jobId: o.jobId } : {}), soap: { ...o.story, pictures: pics } }),
  } });
  return asset.id;
}
