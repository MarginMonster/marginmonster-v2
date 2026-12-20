/* THE ROOM'S OWN SOUND UNDER A LEAN FILM (2026-12-06). The owner, of the first Kling 4 comedy: "its also potentially
 * because there was no ambient sound (they are in a office setting) the only audio is vocals". Measured: between its lines
 * the film sat at about -45 dB — near silence — while the voices sat at -20. Kling 4 gives voices and almost nothing else.
 *
 * So each clip (one call = one place: lean-scenes.ts) gets a BED of its place's sound, made from the place's own words
 * (the script's WHERE) by a text-to-sound model — Stable Audio Open on Replicate. Never from the picture: a video-to-sound
 * model (MMAudio) was tried first and, seeing mouths move, made mumbling (Whisper heard sentences in it; in plain noise it
 * hears only its usual credit line). The bed is looped with crossfades to the clip's length and laid AMBIENCE_BELOW_DB
 * under the clip's own level — the level the owner was sent to judge ("…WITH-ROOM-SOUND.mp4": voices -20, room -36).
 * The picture is copied untouched. Anything that goes wrong leaves the clip as it was.
 *
 *   LEAN_AMBIENCE — "off": no bed (as before). Anything else (unset included): on. */

type Env = Record<string, string | undefined>;

export const ambienceOn = (env: Env = process.env): boolean => String(env.LEAN_AMBIENCE ?? "").trim().toLowerCase() !== "off";

/** The model, pinned (stackadoc/stable-audio-open-1.0). */
export const AMBIENCE_VERSION = "9aff84a639f96d0f7e6081cdea002d15133d0043727f849c40abdd166b7c75a8";
/** Seconds asked for; the model's file runs longer, silent after these (measured: -13 dB to 20 s, then -60). */
export const AMBIENCE_SECONDS = 20;
/** …so only this much of it is used, looped. */
export const AMBIENCE_USE = 19.5;
/** Seconds each loop crossfades into the next. */
export const AMBIENCE_XFADE = 2;
/** How far under the clip's own mean level the bed sits. */
export const AMBIENCE_BELOW_DB = 16;

/** What the model is asked for: the place's own background sound, from its words — never voices or music. */
export function ambiencePrompt(where: unknown): string {
  const place = String(where ?? "").replace(/\s+/g, " ").replace(/["“”]/g, "").trim().slice(0, 220) || "a quiet room";
  return `Field recording of the real background sound of ${place}: its own steady natural ambience, close and realistic. No voices, no talking, no music.`;
}
export const AMBIENCE_NEGATIVE = "speech, talking, voices, words, singing, music, melody";

/** The gain (dB) that puts a bed of mean `bedMean` AMBIENCE_BELOW_DB under a clip of mean `clipMean`; null when either is
 *  unknown or the bed is silent. Never more than +12 or less than -50. */
export function ambienceGainDb(clipMean: number | null, bedMean: number | null): number | null {
  if (clipMean == null || bedMean == null || !Number.isFinite(clipMean) || !Number.isFinite(bedMean) || bedMean < -55) return null;
  const g = (clipMean - AMBIENCE_BELOW_DB) - bedMean;
  return Math.round(Math.max(-50, Math.min(12, g)) * 10) / 10;
}

/** How many copies of the bed cover `seconds` with crossfades between them. */
export function ambienceCopies(seconds: number): number {
  const step = AMBIENCE_USE - AMBIENCE_XFADE;
  return Math.max(1, Math.ceil((Math.max(0, seconds) - AMBIENCE_USE) / step) + 1);
}

/** ffmpeg: the clip's picture untouched, its sound with the bed (looped to cover it) laid under at `gainDb`. */
export function ambienceMixArgs(o: { clip: string; bed: string; seconds: number; gainDb: number; out: string; /** false: no fade-in — a take that goes on from the one before (ONE MINUTE IN TAKES) */ fadeIn?: boolean }): string[] {
  const n = ambienceCopies(o.seconds);
  const head = `[1:a]aresample=48000,atrim=0:${AMBIENCE_USE},asetpts=PTS-STARTPTS${n > 1 ? `,asplit=${n}${Array.from({ length: n }, (_, i) => `[s${i}]`).join("")}` : "[x0]"}`;
  const chain: string[] = [];
  if (n > 1) {
    let prev = "s0";
    for (let i = 1; i < n; i++) { chain.push(`[${prev}][s${i}]acrossfade=d=${AMBIENCE_XFADE}[x${i}]`); prev = `x${i}`; }
  }
  const last = n > 1 ? `x${n - 1}` : "x0";
  const tail = `[${last}]volume=${o.gainDb}dB${o.fadeIn === false ? "" : ",afade=t=in:d=0.5"}[bed];[0:a]aresample=48000[v];[v][bed]amix=inputs=2:duration=first:normalize=0[a]`;
  return ["-y", "-i", o.clip, "-i", o.bed, "-filter_complex", [head, ...chain, tail].join(";"), "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", o.out];
}
