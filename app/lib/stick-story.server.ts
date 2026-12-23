/* A STICK-FIGURE EXPLAINER, WRITTEN AND MADE — what it is: stick-story.ts.
 *   writeStick     looked up with the hosted web search; ONLY A PAGE THE SEARCH RETURNED is its source, and with none nothing is written.
 *   generateStick  each line read and drawn (both kept on the job as they come: a restart never pays twice), the drawing nudged between two
 *                  poses four times a second, the words under it; one VIDEO_AD in the Archive. */
import fs from "node:fs";
import path from "node:path";
import { db } from "../db.server";
import { fetchRetry } from "./http-retry.server";
import { voiceLangOpts } from "./content-lang";
import { mirrorRender } from "./object-storage.server";
import { persistRemote, persistRemoteAudio, repRun } from "./image-generation.server";
import { checkpointJob, ffprobeDuration, repCreate, repPoll, runFfmpeg } from "./ugc-ad-pipeline.server";
import { pageKey } from "./story-facts.server";
import { stickAsk, stickCaptions, stickDrawAsk, stickStoryIn, type StickStory } from "./stick-story";

export class NoSource extends Error {}

export async function writeStick(o: { topic: string; lang: string }): Promise<StickStory> {
  const key = process.env.ANTHROPIC_API_KEY?.trim();
  if (!key) throw new Error("ANTHROPIC_API_KEY not set");
  const messages: Array<{ role: string; content: unknown }> = [{ role: "user", content: stickAsk(o) }];
  const seen: string[] = [];
  let text = "";
  for (let round = 0; round < 3; round++) {
    const res = await fetchRetry("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: process.env.MEME_MODEL || "claude-sonnet-5", max_tokens: 3000, thinking: { type: "disabled" }, tools: [{ type: "web_search_20250305", name: "web_search", max_uses: 4 }], messages }),
    }, { label: "stick", attempts: 3, totalCapMs: 85_000 });
    const body = await res.text();
    if (!res.ok) throw new Error(`stick ${res.status}: ${body.slice(0, 300)}`);
    const j = JSON.parse(body) as { stop_reason?: string; content?: Array<{ type: string; text?: string; content?: unknown }> };
    for (const b of j.content || []) {
      if (b.type === "text") text += b.text || "";
      if (b.type === "web_search_tool_result" && Array.isArray(b.content)) for (const r of b.content as Array<{ url?: string }>) if (r?.url) seen.push(pageKey(r.url));
    }
    if (j.stop_reason !== "pause_turn") break;
    messages.push({ role: "assistant", content: j.content });
  }
  const at = text.lastIndexOf('{"title"') >= 0 ? text.lastIndexOf('{"title"') : text.indexOf("{");
  const story = at < 0 ? null : stickStoryIn(text.slice(at, text.lastIndexOf("}") + 1));
  if (!story || !seen.includes(pageKey(story.source.url))) throw new NoSource("no page the search returned");
  return story;
}

const W = 720, H = 1280;
const inFilter = (p: string): string => p.replace(/\\/g, "/").replace(/:/g, "\\:").replace(/'/g, "");
const T = (s: number): string => `0:${String(Math.floor(s / 60)).padStart(2, "0")}:${(s % 60).toFixed(2).padStart(5, "0")}`;
/** the words of one line, each few of them popping in on the paper */
export function stickAss(say: string, seconds: number): string {
  return ["[Script Info]", "ScriptType: v4.00+", `PlayResX: ${W}`, `PlayResY: ${H}`, "WrapStyle: 0", "", "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
    "Style: T,Poppins,76,&H00141414,&H00141414,&H00F2F5F6,&H00000000,-1,0,0,0,100,100,-1,0,1,11,0,2,40,40,205,1", "", "[Events]",
    "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
    ...stickCaptions(say, seconds).map((c) => `Dialogue: 0,${T(c.from)},${T(c.to)},T,,0,0,0,,{\\fscx86\\fscy86\\t(0,80,\\fscx100\\fscy100)}${c.text.replace(/[{}\\]/g, "")}`), ""].join("\n");
}

export async function generateStick(o: { shopId: string; story: StickStory; voice: string; lang: string; section?: string; jobId?: string; have?: { pics?: string[]; reads?: string[] } }): Promise<string> {
  const base = (process.env.SHOPIFY_APP_URL || "").replace(/\/$/, "");
  const dir = path.join(process.cwd(), "data", "renders");
  fs.mkdirSync(dir, { recursive: true });
  const n = o.story.scenes.length;
  const kept = (list: string[] | undefined, i: number): string => { const k = list?.[i] || ""; return /^\/renders\/[\w.-]+$/.test(k) && fs.existsSync(path.join(dir, path.basename(k))) ? k : ""; };
  const pics = Array.from({ length: n }, (_, i) => kept(o.have?.pics, i)), reads = Array.from({ length: n }, (_, i) => kept(o.have?.reads, i));
  const keep = async (): Promise<void> => { if (o.jobId) await checkpointJob(o.jobId, { ckStickPics: [...pics], ckStickReads: [...reads] }); };
  for (let i = 0; i < n; i += 2) {
    await Promise.all([i, i + 1].filter((k) => k < n).map(async (k) => {
      const s = o.story.scenes[k];
      if (!reads[k]) reads[k] = await persistRemoteAudio(await repPoll(await repCreate("minimax/speech-02-turbo", { text: s.say, voice_id: o.voice, speed: 1.1, emotion: "happy", ...voiceLangOpts(o.lang) }), 3 * 60_000, "stick-voice"));
      if (!pics[k]) pics[k] = await persistRemote(await repRun("google/nano-banana", { prompt: stickDrawAsk(s.draw), image_input: [`${base}/stick/style2.jpg`], aspect_ratio: "9:16", output_format: "jpg" }), "jpg");
    }));
    await keep();
  }
  const id = `stick-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`, out = `${id}.mp4`;
  const tmp = path.join(dir, `${id}-parts`);
  fs.mkdirSync(tmp, { recursive: true });
  let seconds = 0;
  try {
    for (let i = 0; i < n; i++) {
      const read = path.join(dir, path.basename(reads[i]));
      const secs = Math.round((ffprobeDuration(read) + (i === n - 1 ? 0.7 : -0.08)) * 100) / 100;
      seconds += secs;
      const ass = path.join(tmp, `${i}.ass`);
      fs.writeFileSync(ass, stickAss(o.story.scenes[i].say, i === n - 1 ? secs - 0.7 : secs));
      // (IT "BOILS": nudged between two poses, and it pops up as it comes in)
      const graph = `[0:v]scale=930:-2,eq=contrast=1.12:brightness=0.05,rotate='0.010*(2*mod(floor(t*5),2)-1)':c=0xEFEEEA:ow=iw:oh=ih,crop=${W}:${H}:'105+3*mod(floor(t*5),2)':'235-40*max(0,1-t/0.14)',ass=filename='${inFilter(ass)}':fontsdir='${inFilter(path.join(process.cwd(), "public", "fonts"))}',format=yuv420p[v];[1:a]apad[a]`;
      const r = await runFfmpeg(["-y", "-loop", "1", "-r", "30", "-i", path.join(dir, path.basename(pics[i])), "-i", read, "-filter_complex", graph, "-map", "[v]", "-map", "[a]", "-t", String(secs), "-r", "30", "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-c:a", "pcm_s16le", "-ar", "44100", "-ac", "2", path.join(tmp, `${i}.mov`)]);
      if (r.status !== 0) throw new Error(`[stick] line ${i} would not cut: ${String(r.stderr || "").slice(-300)}`);
    }
    fs.writeFileSync(path.join(tmp, "list.txt"), o.story.scenes.map((_, i) => `file '${i}.mov'`).join("\n"));
    const j = await runFfmpeg(["-y", "-f", "concat", "-safe", "0", "-i", path.join(tmp, "list.txt"), "-c:v", "copy", "-af", "loudnorm=I=-15:TP=-1.5", "-ar", "44100", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", path.join(dir, out)]);
    if (j.status !== 0) throw new Error(`[stick] would not join: ${String(j.stderr || "").slice(-300)}`);
  } finally { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* swept later */ } }
  try { await mirrorRender(out, fs.readFileSync(path.join(dir, out))); } catch { /* the disk copy is what is used */ }
  const asset = await db.asset.create({ data: {
    shopId: o.shopId, type: "VIDEO_AD", status: "PENDING", title: `Stick Figures — ${o.story.title}`,
    bodyJson: JSON.stringify({ style: "STICK", videoUrl: `/renders/${out}`, prompt: o.story.scenes.map((s) => s.say).join(" ").slice(0, 900) }),
    metaJson: JSON.stringify({ kind: "stick", section: o.section || "creator", aspect: "9:16", seconds: Math.round(seconds * 10) / 10, ...(o.jobId ? { jobId: o.jobId } : {}), stick: { ...o.story, voice: o.voice, pictures: pics } }),
  } });
  return asset.id;
}
