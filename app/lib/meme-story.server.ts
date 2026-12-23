/* A MEME STORY, WRITTEN AND MADE — what it is: meme-story.ts.
 *   writeMeme     the script. A true one is looked up with the hosted web search, and ONLY A PAGE THE SEARCH RETURNED is its source
 *                 (story-facts.server.ts's own rule): with none, nothing is written and the member is told.
 *   generateMeme  the places drawn (kept on the job as they come: a restart never draws one twice), each beat a still with its
 *                 character and its line, joined; one VIDEO_AD in the Archive, silent on purpose. */
import fs from "node:fs";
import path from "node:path";
import { db } from "../db.server";
import { fetchRetry } from "./http-retry.server";
import { mirrorRender } from "./object-storage.server";
import { persistRemote, repRun } from "./image-generation.server";
import { checkpointJob, runFfmpeg } from "./ugc-ad-pipeline.server";
import { beatSeconds, beatText, memeAsk, memeFile, memeStoryIn, placeAsk, storySeconds, type MemeStory } from "./meme-story";
import { pageKey } from "./story-facts.server";

export class NoRealStory extends Error {}

export async function writeMeme(o: { idea: string; real: boolean; a?: string | null; b?: string | null; lang: string }): Promise<MemeStory> {
  const key = process.env.ANTHROPIC_API_KEY?.trim();
  if (!key) throw new Error("ANTHROPIC_API_KEY not set");
  const messages: Array<{ role: string; content: unknown }> = [{ role: "user", content: memeAsk(o) }];
  const seen: string[] = [];
  let text = "";
  for (let round = 0; round < 3; round++) {
    const res = await fetchRetry("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": key, "anthropic-version": "2023-06-01" },
      body: JSON.stringify({ model: process.env.MEME_MODEL || "claude-sonnet-5", max_tokens: 3000, thinking: { type: "disabled" }, ...(o.real ? { tools: [{ type: "web_search_20250305", name: "web_search", max_uses: 4 }] } : {}), messages }),
    }, { label: "meme", attempts: 3, totalCapMs: 85_000 });
    const body = await res.text();
    if (!res.ok) throw new Error(`meme ${res.status}: ${body.slice(0, 300)}`);
    const j = JSON.parse(body) as { stop_reason?: string; content?: Array<{ type: string; text?: string; content?: unknown }> };
    for (const b of j.content || []) {
      if (b.type === "text") text += b.text || "";
      if (b.type === "web_search_tool_result" && Array.isArray(b.content)) for (const r of b.content as Array<{ url?: string }>) if (r?.url) seen.push(pageKey(r.url));
    }
    if (j.stop_reason !== "pause_turn") break;
    messages.push({ role: "assistant", content: j.content });
  }
  const at = text.lastIndexOf('{"title"') >= 0 ? text.lastIndexOf('{"title"') : text.indexOf("{");
  let raw: Record<string, unknown> | null = null;
  try { raw = at < 0 ? null : (JSON.parse(text.slice(at, text.lastIndexOf("}") + 1)) as Record<string, unknown>); } catch { raw = null; }
  // (the maker's two are the maker's two, whatever came back)
  if (raw && o.a && o.b) { raw.a = o.a; raw.b = o.b; }
  const story = memeStoryIn(raw);
  if (!story) { if (o.real) throw new NoRealStory("no story"); throw new Error("the story came back unreadable"); }
  if (!o.real) { delete story.source; return story; }
  if (!story.source || !seen.includes(pageKey(story.source.url))) throw new NoRealStory("no page the search returned");
  return story;
}

const W = 720, H = 1280;
const esc = (s: string): string => s.replace(/\\/g, "/").replace(/[{}]/g, "").replace(/\n/g, "\\N");
const inFilter = (p: string): string => p.replace(/\\/g, "/").replace(/:/g, "\\:").replace(/'/g, "");
/** One beat's words as an .ass file (libass shapes every script the caption fonts have; drawtext does not) */
export function beatAss(said: string, o: { mid: boolean; urdu?: boolean; foot?: string }): string {
  // (Poppins fills two thirds of its line: these are ~46, 50 and 56 px letters — the first one made, "The Wallet Under the Floor", was too small to read)
  const size = said.length > 58 ? 68 : said.length > 34 ? 76 : 84;
  const style = (name: string, px: number, align: number, up: number): string => `Style: ${name},${o.urdu ? "Noto Nastaliq Urdu" : "Poppins"},${px},&H00FFFFFF,&H00FFFFFF,&H00101010,&H90000000,${o.urdu ? 0 : -1},0,0,0,100,100,0,0,1,4,2,${align},44,44,${up},1`;
  const say = (name: string, x: string): string => `Dialogue: 0,0:00:00.00,0:01:00.00,${name},,0,0,0,,${esc(x)}`;
  return ["[Script Info]", "ScriptType: v4.00+", `PlayResX: ${W}`, `PlayResY: ${H}`, "WrapStyle: 0", "", "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
    style("T", size, o.mid ? 5 : 8, o.mid ? 0 : 120), style("F", 40, 2, 110), "", "[Events]", "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
    say("T", said), ...(o.foot ? [say("F", o.foot)] : []), ""].join("\n");
}

/** One beat's filter graph: the place a little dark, the one who speaks (the first stands left; the second is turned round and stands
 *  right; each drops in), the words. PURE. */
export function beatGraph(o: { who: "a" | "b" | ""; ass: string; fonts: string }): string {
  const words = `ass=filename='${inFilter(o.ass)}':fontsdir='${inFilter(o.fonts)}'`;
  const bg = `[0:v]scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},eq=brightness=-0.11:saturation=0.78,setsar=1[bg]`;
  if (!o.who) return `${bg};[bg]${words},format=yuv420p[v]`;
  return `${bg};[1:v]scale=${W}:-2${o.who === "b" ? ",hflip" : ""}[p];[bg][p]overlay=x=${o.who === "b" ? 90 : -90}:y='H-h+45*max(0,1-t/0.12)'[c];[c]${words},format=yuv420p[v]`;
}

export async function generateMeme(o: { shopId: string; story: MemeStory; lang?: string; section?: string; jobId?: string; places?: string[] }): Promise<string> {
  const dir = path.join(process.cwd(), "data", "renders");
  fs.mkdirSync(dir, { recursive: true });
  const s = o.story;
  const pics: string[] = [];
  for (let i = 0; i < s.places.length; i++) {
    if (!s.beats.some((b) => b.at === i)) { pics.push(""); continue; }
    const kept = o.places?.[i] || "";
    const have = /^\/renders\/[\w.-]+$/.test(kept) && fs.existsSync(path.join(dir, path.basename(kept)));
    pics.push(have ? kept : await persistRemote(await repRun("google/nano-banana", { prompt: placeAsk(s.places[i]), aspect_ratio: "9:16", output_format: "jpg" }), "jpg"));
    if (!have && o.jobId) await checkpointJob(o.jobId, { ckMemePlaces: [...pics] });
  }
  const id = `meme-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
  const tmp = path.join(dir, `${id}-parts`);
  fs.mkdirSync(tmp, { recursive: true });
  const out = `${id}.mp4`;
  try {
    for (let i = 0; i < s.beats.length; i++) {
      const b = s.beats[i], last = i === s.beats.length - 1;
      const ass = path.join(tmp, `${i}.ass`);
      fs.writeFileSync(ass, beatAss(beatText(b, last), { mid: !b.who, urdu: o.lang === "ur", foot: last && s.source ? "BASED ON A TRUE STORY" : "" }));
      const actor = b.who ? path.join(process.cwd(), "public", memeFile(b.who === "a" ? s.a : s.b, b.face).slice(1)) : "";
      const r = await runFfmpeg(["-y", "-loop", "1", "-i", path.join(dir, path.basename(pics[b.at])), ...(actor ? ["-loop", "1", "-i", actor] : []),
        "-filter_complex", beatGraph({ who: b.who, ass, fonts: path.join(process.cwd(), "public", "fonts") }), "-map", "[v]", "-t", String(beatSeconds(b, last)), "-r", "30", "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", path.join(tmp, `${i}.mp4`)]);
      if (r.status !== 0) throw new Error(`[meme] beat ${i} would not cut: ${String(r.stderr || "").slice(-300)}`);
    }
    fs.writeFileSync(path.join(tmp, "list.txt"), s.beats.map((_, i) => `file '${i}.mp4'`).join("\n"));
    const j = await runFfmpeg(["-y", "-f", "concat", "-safe", "0", "-i", path.join(tmp, "list.txt"), "-c", "copy", "-movflags", "+faststart", path.join(dir, out)]);
    if (j.status !== 0) throw new Error(`[meme] would not join: ${String(j.stderr || "").slice(-300)}`);
  } finally { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* swept later */ } }
  try { await mirrorRender(out, fs.readFileSync(path.join(dir, out))); } catch { /* the disk copy is what is used */ }
  const asset = await db.asset.create({ data: {
    shopId: o.shopId, type: "VIDEO_AD", status: "PENDING", title: `Meme Story — ${s.title}`,
    bodyJson: JSON.stringify({ style: "MEME", videoUrl: `/renders/${out}`, prompt: s.beats.map((b) => b.say).join(" / ").slice(0, 900) }),
    metaJson: JSON.stringify({ kind: "meme", section: o.section || "creator", aspect: "9:16", seconds: storySeconds(s), silent: true, ...(o.jobId ? { jobId: o.jobId } : {}), meme: { ...s, pictures: pics } }),
  } });
  return asset.id;
}
