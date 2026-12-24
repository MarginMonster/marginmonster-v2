/* The hands of join-match.ts: measures both sides of the join and makes the matched take. Never fatal: anything wrong, the take as it came. */
import fs from "node:fs";
import { lightFilter, lightGap, openingEnds, punchFilter, quietAt, roomFilter, roomLevel, yuvIn } from "./join-match.ts";

const RATE = 16000, ROOM = 0.6;
type Run = (args: string[]) => Promise<{ status: number | null; stderr?: string }>;
export async function matchJoin(o: { run: Run; before: string; after: string; out: string; fps: number; /** how long the script gave its opening shot */ opening: number; seconds: (p: string) => number }): Promise<{ file: string; /** it opens on a closer framing: a straight cut into it */ cut: boolean; said: string }> {
  const tmp: string[] = [];
  const pcm = async (args: string[], tag: string): Promise<Float32Array> => {
    const f = o.out.replace(/\.mp4$/i, `-${tag}.f32`); tmp.push(f);
    const r = await o.run(["-y", "-v", "error", ...args, "-vn", "-ac", "1", "-ar", String(RATE), "-f", "f32le", f]);
    if (r.status !== 0 || !fs.existsSync(f)) return new Float32Array(0);
    const b = fs.readFileSync(f); return new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length - (b.length % 4)));
  };
  try {
    const d = o.seconds(o.before), stats = async (args: string[]): Promise<string> => String((await o.run(["-hide_banner", ...args, "-an", "-vf", "signalstats,metadata=print", "-f", "null", "-"])).stderr || "");
    const gap = lightGap(yuvIn(await stats(["-ss", Math.max(0, d - 0.3).toFixed(2), "-i", o.before])).slice(-6), yuvIn(await stats(["-i", o.after, "-frames:v", "9"])).slice(3));
    const tail = await pcm(["-ss", Math.max(0, d - 5).toFixed(2), "-i", o.before], "a"), head = await pcm(["-t", "5", "-i", o.after], "b");
    const drop = tail.length > RATE && head.length > RATE ? roomLevel(tail, RATE) - roomLevel(head, RATE) : 0, room = drop > 3 && drop < 40;
    const seen = await o.run(["-hide_banner", "-t", "14", "-i", o.after, "-an", "-vf", "select='gt(scene,0.1)',showinfo", "-f", "null", "-"]), log = String(seen.stderr || ""), size = log.match(/Video:[^\n]*?\b(\d{3,4})x(\d{3,4})\b/), len = o.seconds(o.after);
    if (!size || len < 3) return { file: o.after, cut: false, said: "left as it was (its size could not be read)" };
    const until = openingEnds([...log.matchAll(/pts_time:([\d.]+)/g)].map((m) => Number(m[1])), o.opening, len);
    const at = Math.max(0, d - 5) + (room ? quietAt(tail, RATE, ROOM) : 0);
    const r = await o.run(["-y", "-v", "error", "-i", o.after, ...(room ? ["-i", o.before] : []), "-filter_complex", [gap ? lightFilter(gap, o.fps).replace(/\[v\]$/, "[lit]") : `[0:v]fps=${o.fps},settb=AVTB,format=yuv420p[lit]`, punchFilter("[lit]", until, Number(size[1]), Number(size[2])), room ? roomFilter(at, ROOM) : ""].filter(Boolean).join(";"),
      "-map", "[v]", "-map", room ? "[a]" : "0:a?", "-c:v", "libx264", "-preset", "fast", "-crf", "16", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", o.out]);
    if (r.status !== 0 || !fs.existsSync(o.out) || Math.abs(o.seconds(o.out) - o.seconds(o.after)) > 0.15) return { file: o.after, cut: false, said: `left as it was (${String(r.stderr || "").trim().slice(-160)})` };
    return { file: o.out, cut: true, said: `a cut to a closer framing for ${until.toFixed(1)} s; ${gap ? `light ${gap.y.toFixed(1)}, colour ${gap.u.toFixed(1)}/${gap.v.toFixed(1)}` : "light as it was"}; ${room ? `the room carried on (it fell ${drop.toFixed(0)} dB)` : "room as it was"}` };
  } catch (e) { return { file: o.after, cut: false, said: `left as it was (${e instanceof Error ? e.message.slice(0, 120) : e})` }; }
  finally { for (const f of tmp) { try { fs.unlinkSync(f); } catch { /* never made */ } } }
}
