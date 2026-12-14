/* ---- THE JUMPSCARE, REWORKED IN POST (2026-12-14, the owner: "Jump scares need to be extreme, not just them running at the
 * camera. Extreme, fast, and appear as anomaly movement (like a real demon)"). The engine gives a person running at the lens;
 * only the RUSH is reworked, in one ffmpeg pass, BEFORE the camera is dressed (a phone's timer keeps counting over it).
 * His verdicts on the mocks, the same day:
 *  - the stuttered fast rush — "she moves amazingly": the run about 3x faster, shown at 12 pictures a second (jerks, never a
 *    blend), ~0.6 s across;
 *  - "until the end she goes slow motion" — NEVER slowed: the face ends on ONE sharp frame where it is whole (forehead to
 *    chin — the engine's last frame is often only a mouth), frozen, shaking a little, alive with grain, to the clip's end;
 *  - the sound: "no screech thats ass" / "the thud is bussin" — low only. The hit at the rush (a 48 Hz boom and a low slam:
 *    scare-dial.ts → stingSource, mixed when the camera is dressed) and a second ~62 Hz thud here, where the face lands;
 *    the room after the rush turned down; the mix held about -2 dB.
 *  - a CAMERA FAULT on the rush's first frames (IR flare, a phone's smear, a tape's tear): NOT yet approved by him — behind its
 *    own switch, off unless JUMP_FAULT=on.
 * The figure is still the cast member, one shot, the same room — only time is broken. ---- */

export type JumpLook = "house" | "phone" | "camcorder" | "vhs" | "pov" | "bare" | "bodycam";

export type JumpRework = {
  /** where the run starts (s) */
  rushFrom: number;
  /** where the face arrives (s) — the run's end */
  land: number;
  /** the ONE frame held (s): the face whole and sharp (jumpFaceQuestion). Unset: where it lands. */
  faceAt?: number;
  /** the clip's length (s) — kept */
  seconds: number;
  fps: number;
  /** the picture size (the frozen face is cut back to it exactly) */
  w: number;
  h: number;
  look: JumpLook;
  /** the camera's fault on the rush's first frames (unapproved: off unless asked) */
  fault?: boolean;
};

/** how much faster the run plays */
export const JUMP_RAMP = 3;
/** the run is shown at this many pictures a second: jerks, never a blend */
export const JUMP_PICTURES = 12;
/** the fault, when on, lasts this long (s) */
export const JUMP_FAULT_S = 0.13;
/** the frozen face shakes this many pixels, and is enlarged this much so the shake never shows an edge */
export const FACE_SHAKE_PX = 3;
export const FACE_ZOOM = 1.05;
/** the held face is never shorter than this (s) — the face holds, the room waits */
export const FACE_HOLD_MIN_S = 1.2;
/** the thud where the face lands, and the mix's ceiling (dB) */
export const JUMP_PEAK_DB = -2;
/** the room after the rush starts, against before (dB) */
export const JUMP_ROOM_AFTER_DB = -14;

/** is the camera fault on? (JUMP_FAULT=on — he has not said yes to it) */
export const jumpFaultOn = (env: string | undefined): boolean => String(env || "").trim().toLowerCase() === "on";
/** is the rework on at all? (JUMP_POST=off drops it: the take as the engine gave it, its sting as before) */
export const jumpPostOn = (env: string | undefined): boolean => String(env || "").trim().toLowerCase() !== "off";

/** the fault a camera shows on the rush's first frames — one filter */
export function faultOf(look: JumpLook): string {
  if (look === "house") return "eq=brightness=0.45:contrast=1.7,gblur=sigma=6";
  if (look === "vhs" || look === "camcorder") return "rgbashift=rh=-28:bh=28:gv=6,noise=alls=70:allf=t";
  // (a phone, a POV, a body cam: the sensor smears and the exposure dips)
  return "eq=brightness=-0.35:contrast=1.6,rgbashift=rh=14:bh=-14,noise=alls=40:allf=t";
}

const r3 = (n: number) => Math.round(n * 1000) / 1000;

export type JumpPlan = {
  /** the fault's seconds (0 when off) */
  faultS: number;
  /** the run's new length (s) */
  runS: number;
  /** where the face now lands (s) — the thud */
  landAt: number;
  /** the frame held (s, on the source's clock) */
  faceAt: number;
  /** the held face's seconds */
  holdS: number;
  /** on the take's record: rollLog → jump */
  record: { style: "stutter"; rushFrom: number; rushTo: number; ramp: number; dropped: number; pictures: number; landAt: number; faceAt: number; holdS: number; fault: boolean };
};
/** on the take's record (rollLog → jump): the plan, and whether the reader chose the face (false: half a second after it arrives) */
export type JumpRecord = JumpPlan["record"] & { faceRead?: boolean };

export function jumpPlan(o: JumpRework): JumpPlan {
  const faultS = o.fault ? JUMP_FAULT_S : 0;
  // (the run goes on to the face held — it ends on it: never a jump back to an earlier frame)
  const faceAt = Math.min(Math.max(o.faceAt ?? o.land, o.land), o.seconds - 1 / o.fps);
  const rushS = Math.max(1 / o.fps, faceAt - o.rushFrom - faultS);
  // (the run 3x faster, then sampled at 12 a second: never longer than the clip leaves room for a held face)
  let runS = Math.max(1 / JUMP_PICTURES, Math.round((rushS / JUMP_RAMP) * JUMP_PICTURES) / JUMP_PICTURES);
  const room = o.seconds - o.rushFrom - faultS - FACE_HOLD_MIN_S;
  if (runS > room) runS = Math.max(1 / JUMP_PICTURES, Math.floor(room * JUMP_PICTURES) / JUMP_PICTURES);
  const landAt = o.rushFrom + faultS + runS;
  const holdS = Math.max(0, o.seconds - landAt);
  const srcFrames = Math.round(rushS * o.fps), shown = Math.round(runS * JUMP_PICTURES);
  return {
    faultS: r3(faultS), runS: r3(runS), landAt: r3(landAt), faceAt: r3(faceAt), holdS: r3(holdS),
    record: { style: "stutter", rushFrom: r3(o.rushFrom), rushTo: r3(faceAt), ramp: r3(rushS / runS), dropped: Math.max(0, srcFrames - shown), pictures: JUMP_PICTURES, landAt: r3(landAt), faceAt: r3(faceAt), holdS: r3(holdS), fault: !!o.fault },
  };
}

/** the thud where the face lands, as one ffmpeg audio source starting at 0 (stereo, 48 kHz) — low only */
export const jumpThud = (at: number): string => {
  const ms = Math.max(0, Math.round(at * 1000));
  return `aevalsrc='0.75*exp(-4*t)*sin(2*PI*62*t)':s=48000:d=0.9,lowpass=f=200,aformat=sample_fmts=fltp:channel_layouts=stereo,adelay=${ms}|${ms}[jthud]`;
};

/** THE WHOLE PASS: the ffmpeg -filter_complex for one input (video [0:v], sound [0:a] when `audio`) → [v] and [a] */
export function jumpGraph(o: JumpRework, audio = true): { graph: string; plan: JumpPlan } {
  const p = jumpPlan(o);
  const f = o.fps;
  const runFrom = o.rushFrom + p.faultS;
  const shakeX = `(iw-ow)/2+${FACE_SHAKE_PX}*sin(t*47)`, shakeY = `(ih-oh)/2+${FACE_SHAKE_PX}*sin(t*39)`;
  const parts = ["[pa]", ...(p.faultS ? ["[pg]"] : []), "[pr]", "[pf]"];
  const v = [
    `[0:v]split=${p.faultS ? 4 : 3}[va]${p.faultS ? "[vg]" : ""}[vr][vf]`,
    `[va]trim=end=${r3(o.rushFrom)},setpts=PTS-STARTPTS,fps=${f},setsar=1[pa]`,
    ...(p.faultS ? [`[vg]trim=start=${r3(o.rushFrom)}:end=${r3(runFrom)},setpts=PTS-STARTPTS,fps=${f},${faultOf(o.look)},setsar=1[pg]`] : []),
    // (the run: 3x faster, 12 pictures a second, each held — jerks, never a blend)
    `[vr]trim=start=${r3(runFrom)}:end=${p.faceAt},setpts=(PTS-STARTPTS)/${JUMP_RAMP},fps=${JUMP_PICTURES},fps=${f},trim=duration=${p.runS},noise=alls=18:allf=t,setsar=1[pr]`,
    // (the face: ONE frame, frozen, shaking a little, grain — never slowed)
    `[vf]trim=start=${p.faceAt},setpts=PTS-STARTPTS,trim=end_frame=1,loop=loop=-1:size=1:start=0,setpts=N/(${f}*TB),trim=duration=${r3(p.holdS + 0.2)},crop=w=iw/${FACE_ZOOM}:h=ih/${FACE_ZOOM}:x='${shakeX}':y='${shakeY}',scale=${o.w}:${o.h},setsar=1,noise=alls=16:allf=t[pf]`,
    `${parts.join("")}concat=n=${parts.length}:v=1:a=0,trim=duration=${r3(o.seconds)},setpts=PTS-STARTPTS,format=yuv420p[v]`,
  ];
  const graph = audio
    ? [
        ...v,
        `[0:a]asplit=2[aa][ab]`,
        `[aa]atrim=end=${r3(o.rushFrom)},asetpts=PTS-STARTPTS[ba]`,
        `[ab]atrim=start=${r3(o.rushFrom)},asetpts=PTS-STARTPTS,volume=${JUMP_ROOM_AFTER_DB}dB[bb]`,
        `[ba][bb]concat=n=2:v=0:a=1,aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo[bed]`,
        jumpThud(p.landAt),
        `[bed][jthud]amix=inputs=2:duration=first:normalize=0,alimiter=limit=${r3(Math.pow(10, JUMP_PEAK_DB / 20))}:level=false,atrim=duration=${r3(o.seconds)}[a]`,
      ].join(";")
    : v.join(";");
  return { graph, plan: p };
}

/* ---- WHICH FRAME IS THE FACE (the reader, one look): up to JUMP_FACE_LOOKS frames from where the face arrives to the end,
 *  tiled in one picture, numbered left to right — the ones with the WHOLE face, and the sharpest of those. ---- */
export const JUMP_FACE_LOOKS = 8;
/** the seconds looked at, from `land` to the end (never the last 0.2 s) */
export function faceLooks(land: number, seconds: number, n = JUMP_FACE_LOOKS): number[] {
  const end = Math.max(land, seconds - 0.2);
  if (end - land < 0.05) return [r3(land)];
  return Array.from({ length: n }, (_, i) => r3(land + ((end - land) * i) / (n - 1)));
}
export const jumpFaceQuestion = (n: number): string =>
  `These are ${n} frames from the end of one video clip, side by side left to right, numbered 1 to ${n} in that order. In each, a figure's face comes close to the camera. Which frames show the figure's WHOLE face — the forehead, both eyes, the nose, the mouth and the chin all in the frame, nothing cut off by an edge, not only a mouth or one eye, not hidden by blur? Of those, which ONE is the sharpest — the clearest face, the least motion blur? Answer with JSON only: {"whole": [numbers], "best": number or null}`;
/** the reader's answer → the second held, or null (nothing whole: the caller keeps where the face lands) */
export function readJumpFace(text: string, looks: number[]): number | null {
  try {
    const m = /\{[\s\S]*\}/.exec(String(text || ""));
    if (!m) return null;
    const j = JSON.parse(m[0]) as { whole?: unknown; best?: unknown };
    const whole = Array.isArray(j.whole) ? j.whole.map(Number).filter((k) => Number.isInteger(k) && k >= 1 && k <= looks.length) : [];
    const best = Number(j.best);
    if (Number.isInteger(best) && whole.includes(best)) return looks[best - 1];
    return whole.length ? looks[whole[whole.length - 1] - 1] : null;
  } catch { return null; }
}
