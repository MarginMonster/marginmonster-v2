/* VOCALS OVER THE BEAT THEY MADE — the doing (beat-combine.ts is the measuring). The beat's recording is read for its tempo and key;
 * the voice is asked for ALONE at that tempo and in that key; a take that came with a backing is asked for once more, and if it still
 * has one the voice is lifted off it; then the voice is laid on the recording itself. What comes back is a song whose beat IS the
 * beat they made — not a fresh take of it. */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { ffprobeDuration, repCreate, repPoll, runFfmpeg } from "./ugc-ad-pipeline.server";
import { aloneSinger, aloneVoice, beatPlan, BREAK_REACH, chromaOf, fitPlan, KEY_GAIN, keyOf, keyShift, lastBreak, loopPlan, outroFade, phrasesOf, pulseFor, ridesOut, sheetFor, tempoOf, voiceAsk, type Tempo } from "./beat-combine";
import { beatFileOk } from "./beat-maker";

const RENDERS = () => path.join(process.cwd(), "data", "renders");
const rid = () => `${Date.now()}-${crypto.randomBytes(5).toString("hex")}`;
const SR = 11025;

/** a recording as numbers: one channel, 11 kHz */
async function pcmOf(file: string): Promise<Float32Array> {
  const raw = path.join(RENDERS(), `pcm-${rid()}.raw`);
  try {
    const r = await runFfmpeg(["-y", "-i", file, "-ac", "1", "-ar", String(SR), "-f", "s16le", raw]);
    if (r.status !== 0 || !fs.existsSync(raw)) throw new Error(`[combine] could not read ${path.basename(file)}`);
    const b = fs.readFileSync(raw), x = new Float32Array(b.length >> 1);
    for (let i = 0; i < x.length; i++) x[i] = b.readInt16LE(i * 2) / 32768;
    return x;
  } finally { try { fs.unlinkSync(raw); } catch { /* not made */ } }
}

const urlOf = (raw: unknown): string => {
  if (typeof raw === "string" && raw) return raw;
  if (Array.isArray(raw) && typeof raw[0] === "string") return raw[0];
  const o = raw as { url?: string; audio?: string | { url?: string } } | null;
  const u = o?.url || (typeof o?.audio === "string" ? o.audio : o?.audio?.url);
  if (u) return u;
  throw new Error("[combine] no audio in the answer");
};

/** The beat of theirs a song may be sung over: a beat file of ours, still on the disk. "" when there is none. */
export function beatToSingOver(sent: unknown): string {
  const name = path.basename(String(sent || "").split("?")[0]);
  return beatFileOk(name) && fs.existsSync(path.join(RENDERS(), name)) ? name : "";
}

/** The tempo of a beat of theirs, for the writer: the words are written to it (beat-combine.ts beatLines). 0 when it cannot be read. */
export async function beatTempo(sent: unknown): Promise<number> {
  const name = beatToSingOver(sent);
  if (!name) return 0;
  try { return beatPulse(await pcmOf(path.join(RENDERS(), name)), name).bpm; } catch { return 0; }
}

/** WHAT THE BEAT WAS ASKED TO BE, kept beside the recording when it is made ("fast rock"): the pulse its tempo is read at
 *  (beat-combine.ts pulseFor). A beat with no note — an older one — is read as it always was. */
const paceFile = (name: string) => path.join(RENDERS(), name.replace(/\.mp3$/, ".pace"));
export function notePace(file: unknown, speed: string, genre: string): void {
  const name = path.basename(String(file || "").split("?")[0]);
  if (!beatFileOk(name) || !/^[a-z]{2,12}$/.test(speed) || !/^[a-z]{2,16}$/.test(genre)) return;
  try { fs.writeFileSync(paceFile(name), `${speed} ${genre}`); } catch { /* read as it is, then */ }
}
const beatPulse = (x: Float32Array, name: string): Tempo => {
  const t = tempoOf(x, SR); let speed = "", genre = "";
  try { [speed = "", genre = ""] = fs.readFileSync(paceFile(name), "utf8").trim().split(" "); } catch { /* no note */ }
  const want = pulseFor(t.bpm, speed, genre);
  return want === t.bpm ? t : tempoOf(x, SR, want);
};

/** THE SONG: `lyrics` sung by a voice alone, laid over the beat in `beatFile`. Returns the song's path. Throws when no voice could be
 *  made (the caller then sings the song the usual way, so a song is always made). */
export async function singOverBeat(o: { beatFile: string; lyrics: string; genre: string; genreLabel: string; sex?: "m" | "f" | null; seconds: number }): Promise<string> {
  const beat = path.join(RENDERS(), path.basename(o.beatFile));
  if (!beatFileOk(path.basename(beat)) || !fs.existsSync(beat)) throw new Error("[combine] that beat is no longer here");
  const bx = await pcmOf(beat), bt: Tempo = beatPulse(bx, path.basename(beat)), key = keyOf(bx, SR), beatSeconds = ffprobeDuration(beat) || 30;
  const rap = o.genre === "rap";
  // (a sung song is handed as many lines as it holds: the captions' halves joined — beat-combine.ts sheetFor. A rap is a line a bar.)
  const lyrics = rap ? o.lyrics : sheetFor(o.lyrics, beatPlan(o.seconds, bt.bpm, false).lines);
  const ask = voiceAsk({ genreLabel: o.genreLabel, rap, singer: aloneSinger(o.genre, o.sex), bpm: bt.bpm, key: !rap && key.sure >= 0.5 ? key.key : "", seconds: o.seconds, lyrics });
  // (Google's engine: the short one holds thirty seconds, the long one the length it is told)
  const model = o.seconds <= 32 ? "google/lyria-3" : "google/lyria-3-pro";
  const total = o.seconds, loop = loopPlan(bt, beatSeconds, total);
  // THE TAKE THAT FITS IS THE ONE USED. Up to three are made: a voice alone beats one that came with a backing (the cleaner of
  // those, by its bass), and of the voices alone the one whose last line ends soonest — the first that is alone AND all in is kept
  // and no more are asked for (beat-combine.ts fitPlan: two takes of one pop lyric ran 20.7 s and 26 s).
  // (…and of two that are all in, the one whose rests had to be tightened LESS: on the pop walk a take with a stray sound after its
  // last line had 6.6 s taken out where about one was needed, and the voice was done five seconds before the song. A take that
  // needs more than two bars taken out is kept, and one more is asked for.)
  let voice = "", voiceUrl = "", alone = false, least = Infinity, over = Infinity, taken = Infinity;
  const twoBars = 2 * 4 * 60 / bt.bpm;
  for (let n = 0; n < 3; n++) {
    try {
      const url = urlOf(await repPoll(await repCreate(model, { prompt: ask }), 6 * 60_000, "combine-voice"));
      const file = path.join(RENDERS(), `vox-${rid()}.mp3`);
      const res = await fetch(url); if (!res.ok) throw new Error(`fetch ${res.status}`);
      fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
      const x = await pcmOf(file), a = aloneVoice(x, SR), fit = fitPlan(x, SR, bt, total, loop.loop);
      console.log(`[combine] take ${n + 1}: ${a.alone ? "a voice alone" : "came with a backing"} (quiet ${a.quiet} dB, low ${a.low}), ${fit.over ? `its last line runs ${fit.over}s past the end` : "every line is in"}${fit.saved ? `, ${fit.saved}s of rests to take out` : ""} · sung at ${phrasesOf(x, SR).slice(0, 16).map(([p, q]) => `${p.toFixed(1)}-${q.toFixed(1)}`).join(" ")}`);
      if (!voice || (a.alone && !alone) || (a.alone === alone && (a.alone ? fit.over < over - 0.05 || (fit.over <= 0.05 && over <= 0.05 && fit.saved < taken - 0.05) : a.low < least))) { voice = file; voiceUrl = url; alone = a.alone; least = a.low; over = fit.over; taken = fit.saved; }
      if (alone && over <= 0 && taken <= twoBars) break;
    } catch (e) { console.error(`[combine] take ${n + 1} failed: ${e instanceof Error ? e.message.slice(0, 140) : e}`); }
  }
  if (!voice) throw new Error("[combine] no voice was made");
  if (!alone) {
    // (lifted off what it came with: the same separation the video's lip-sync is timed by)
    const { vocalTrack } = await import("./vocal-track.server");
    voice = (await vocalTrack(voiceUrl)).file;
    console.log("[combine] the voice was lifted off its backing");
  }
  // THE SONG IS THE LENGTH THAT WAS PICKED, and the beat is never sped up or slowed to get there (the first live one was: the
  // usual fitting sped the whole mix 7% and cut it). The words were written to the beat, so they fit; the first word comes in
  // within the first bar, the rests are tightened when the last line would not fit, and a voice that still runs past the end
  // stops after its last finished line while the beat plays the song out (beat-combine.ts fitPlan, leadTrim, tightenRests).
  const vx = await pcmOf(voice), fit = fitPlan(vx, SR, bt, total, loop.loop), vt = fit.vt, lay = { ratio: fit.ratio }, slid = fit.slid, lead = fit.lead, shift = fit.shift, tight = { keep: fit.keep, saved: fit.saved };
  // INTO THE BEAT'S KEY (beat-combine.ts keyShift): a sung voice is moved the few semitones that sit it on the beat; a rap is not a tune
  const tune = !rap && key.key && key.sure >= 0.5 ? keyShift(chromaOf(vx, SR), key.key) : { by: 0, gain: 0 };
  const semis = tune.by !== 0 && tune.gain >= KEY_GAIN ? tune.by : 0, pitch = Math.pow(2, semis / 12), speed = lay.ratio / pitch;
  const bed = loop.loop
    ? `[0]aresample=44100,atrim=start=${loop.from}:end=${(loop.from + loop.length).toFixed(3)},asetpts=PTS-STARTPTS,aloop=loop=-1:size=${Math.round(loop.length * 44100)},atrim=0:${total.toFixed(2)},volume=0.9[b]`
    : `[0]aresample=44100,atrim=0:${total.toFixed(2)},volume=0.9[b]`;
  // (what is measured from here on is the take as it will be heard: the stretches kept, end to end)
  const heard = tight.keep.length ? (() => { const parts = tight.keep.map(([a, b]) => vx.subarray(Math.round(a * SR), Math.round(b * SR))); const y = new Float32Array(parts.reduce((p, q) => p + q.length, 0)); let at = 0; for (const p of parts) { y.set(p, at); at += p.length; } return y; })() : vx;
  const src = tight.keep.length ? `[1]aresample=44100,asplit=${tight.keep.length}${tight.keep.map((_, i) => `[k${i}]`).join("")};${tight.keep.map(([a, b], i) => `[k${i}]atrim=start=${a.toFixed(3)}:end=${b.toFixed(3)},asetpts=PTS-STARTPTS[s${i}]`).join(";")};${tight.keep.map((_, i) => `[s${i}]`).join("")}concat=n=${tight.keep.length}:v=0:a=1[vt];[vt]` : "[1]";
  // (where the voice is cut, in the song's own seconds: the take's time, stretched and slid)
  const stop = lastBreak(heard, SR, (total - 0.35 - shift) * lay.ratio), cut = stop == null ? null : Math.max(1, stop / lay.ratio + shift);
  // (a breath close to the end is where the voice stops; with none close, its last line goes out under a longer fade of the whole song)
  // (…but a last line that is nearly all in is heard out — beat-combine.ts ridesOut: the line being sung as the song ends)
  const across = phrasesOf(heard, SR).map(([p, q]) => [p / lay.ratio + shift, q / lay.ratio + shift]).find(([p, q]) => p < total - 0.35 && q > total - 0.35);
  const rides = !!across && ridesOut(across[0], across[1], total - 0.35);
  const stopAt = cut != null && !rides && cut >= total - BREAK_REACH ? cut : null, fade = rides ? 1.6 : stopAt != null ? outroFade(total, stopAt) : cut != null ? 2.4 : 1.2;
  // (moved in pitch by playing it faster or slower, then brought back to its own time — and on to the beat's, in one step)
  const vox = `${src}aresample=44100${semis ? `,asetrate=${Math.round(44100 * pitch)},aresample=44100` : ""}${Math.abs(speed - 1) > 0.0005 ? `,atempo=${speed.toFixed(5)}` : ""},${shift >= 0 ? `adelay=${Math.round(shift * 1000)}:all=1` : `atrim=start=${(-shift).toFixed(3)},asetpts=PTS-STARTPTS`},highpass=f=90,acompressor=threshold=-20dB:ratio=3:attack=5:release=80:makeup=3,aecho=0.8:0.5:38:0.12,volume=1.25${stopAt == null ? "" : `,afade=t=out:st=${stopAt.toFixed(2)}:d=0.15`}[v]`;
  const out = path.join(RENDERS(), `mvsong-cmb-${rid()}.mp3`);
  const mix = await runFfmpeg(["-y", "-i", beat, "-i", voice, "-filter_complex", `${bed};${vox};[b][v]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95,afade=t=out:st=${Math.max(0, total - fade).toFixed(2)}:d=${fade}[o]`, "-map", "[o]", "-c:a", "libmp3lame", "-b:a", "192k", out]);
  if (mix.status !== 0 || !fs.existsSync(out) || fs.statSync(out).size < 4_000) throw new Error(`[combine] the mix failed: ${(mix.stderr || "").slice(-200)}`);
  console.log(`[combine] ${path.basename(o.beatFile)} ${bt.bpm} bpm${key.key ? `, ${key.key} (${key.sure})` : ""} · voice ${vt.bpm} bpm, stretched ${lay.ratio}, slid ${slid}s${lead ? `, brought in ${lead}s sooner` : ""}${tight.saved ? `, rests tightened by ${tight.saved}s` : ""}${semis ? `, moved ${semis > 0 ? "up" : "down"} ${Math.abs(semis)} semitone${Math.abs(semis) === 1 ? "" : "s"} into the beat's key (sits ${tune.gain} better)` : ""} · ${total.toFixed(1)}s${stopAt != null ? `, the voice ran past the end and stops after its last whole line at ${stopAt.toFixed(1)}s` : cut != null ? ", the voice ran past the end and goes out with the fade" : ""}${loop.loop ? `, the beat played round every ${loop.length}s` : ""}`);
  return out;
}
