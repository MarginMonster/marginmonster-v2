/* A TEXT STORY, WRITTEN AND MADE — what it is: text-story.ts. One writer's call; then one .ass file, one .wav and one encode. */
import fs from "node:fs";
import path from "node:path";
import { db } from "../db.server";
import { anthropicText } from "./anthropic.server";
import { mirrorRender } from "./object-storage.server";
import { runFfmpeg } from "./ugc-ad-pipeline.server";
import { TEXT_H, TEXT_W, textAsk, textFilm, textSound, textStoryIn, type TextMood, type TextStory } from "./text-story";

export async function writeText(o: { idea: string; mood: TextMood; lang: string }): Promise<TextStory> {
  const said = await anthropicText(textAsk(o), { maxTokens: 3000, think: "low" });
  const story = textStoryIn(said.slice(said.indexOf("{"), said.lastIndexOf("}") + 1));
  if (!story) throw new Error("the chat came back unreadable");
  return story;
}

const inFilter = (p: string): string => p.replace(/\\/g, "/").replace(/:/g, "\\:").replace(/'/g, "");

export async function generateText(o: { shopId: string; story: TextStory; mood: TextMood; section?: string; jobId?: string }): Promise<string> {
  const dir = path.join(process.cwd(), "data", "renders");
  const id = `text-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`, out = `${id}.mp4`;
  const tmp = path.join(dir, `${id}-parts`);
  fs.mkdirSync(tmp, { recursive: true });
  const { ass, clock } = textFilm(o.story);
  try {
    const words = path.join(tmp, "phone.ass"), sound = path.join(tmp, "phone.wav");
    fs.writeFileSync(words, ass);
    fs.writeFileSync(sound, textSound(o.story, clock, o.mood));
    const r = await runFfmpeg(["-y", "-f", "lavfi", "-i", `color=c=black:s=${TEXT_W}x${TEXT_H}:r=30:d=${clock.end.toFixed(2)}`, "-i", sound,
      "-vf", `ass=filename='${inFilter(words)}':fontsdir='${inFilter(path.join(process.cwd(), "public", "fonts"))}',format=yuv420p`,
      "-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-c:a", "aac", "-b:a", "128k", "-shortest", "-movflags", "+faststart", path.join(dir, out)]);
    if (r.status !== 0) throw new Error(`[text] would not cut: ${String(r.stderr || "").slice(-300)}`);
  } finally { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* swept later */ } }
  try { await mirrorRender(out, fs.readFileSync(path.join(dir, out))); } catch { /* the disk copy is what is used */ }
  const asset = await db.asset.create({ data: {
    shopId: o.shopId, type: "VIDEO_AD", status: "PENDING", title: `Text Story — ${o.story.title}`,
    bodyJson: JSON.stringify({ style: "TEXT", videoUrl: `/renders/${out}`, prompt: o.story.msgs.map((m) => m.say).join(" / ").slice(0, 900) }),
    metaJson: JSON.stringify({ kind: "text", section: o.section || "creator", aspect: "9:16", seconds: clock.end, ...(o.jobId ? { jobId: o.jobId } : {}), text: { ...o.story, mood: o.mood } }),
  } });
  return asset.id;
}
