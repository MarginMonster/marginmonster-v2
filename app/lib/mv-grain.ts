/* FILM GRAIN ON A MUSIC VIDEO — the owner, 2027-01-02: "can we add a grain over these so that it hides some of the pixel ai stuff?" and, of
 * two strengths laid over "Proof at Four": "2 looks better". Soft noise, a new pattern every frame, a little larger than a pixel, on the
 * light only (never the colors). Put on in the video's last pass, over every cut alike. Off: MV_GRAIN=off. */
export const GRAIN = 20;
/** (the grey that carries the noise reads a touch dark once it is mixed: three steps up, and the picture's brightness is what it was) */
const LIFT = 3;
export const grainOn = (env: Record<string, string | undefined> = process.env): boolean => (env.MV_GRAIN || "").trim().toLowerCase() !== "off";
/** one ffmpeg step may take ten minutes: three minutes at 720p and two in full HD are well inside it, more goes out without */
export const grainFits = (W: number, H: number, seconds: number): boolean => W * H * seconds <= 1080 * 1920 * 120;
const even = (n: number): number => Math.max(2, Math.round(n / 2) * 2);
/** A second and a half of it is drawn once and goes round: drawn fresh for every frame it was most of the pass, and three minutes of video
 *  came near the ten a step may take. Nobody sees noise repeat. */
const ROUND = 45;
/** [0:v] in, [grained] out */
export function grainGraph(W: number, H: number, strength = GRAIN, fps = 30): string {
  return `color=c=gray:s=${even(W * 0.75)}x${even(H * 0.75)}:r=${fps}:d=${(ROUND / fps).toFixed(2)},format=gray,noise=alls=${strength}:allf=t+u,gblur=sigma=0.55,scale=${W}:${H}:flags=bicubic,format=gray,lut=y='clip(val+${LIFT},0,255)',format=yuv420p,loop=loop=-1:size=${ROUND}:start=0,setpts=N/(${fps}*TB)[n];` +
    `[0:v]format=yuv420p[p];[p][n]blend=c0_mode=grainmerge:c1_mode=normal:c2_mode=normal:shortest=1[grained]`;
}
/** The last pass: the finished picture with its grain, and the song laid under it. */
export function grainArgs(o: { video: string; song: string; audio: string; seconds: number; W: number; H: number; output: string }): string[] {
  return ["-y", "-i", o.video, "-i", o.song, "-filter_complex", grainGraph(o.W, o.H), "-map", "[grained]", "-map", "1:a", "-af", o.audio, "-t", o.seconds.toFixed(2),
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "23", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", o.output];
}
