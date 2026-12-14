/* THE CAMERA A FOUND-FOOTAGE TAKE WAS "SHOT ON".
 *
 * The owner, 2026-11-24: "Would be cool to also get a \"found Footage\" style pipeline, that would do blair
 * witch style creatives" — and then the brief:
 *   "For the found footage style there needs to be a crystal clear iPhone recording overlay ( phone layout
 *    9:16) and for the wider that could be cam corder style, or maybe it's selectable, with no actual overlay
 *    + found footage would need some slight shake to make it appear real, or graininess, idk experiment and
 *    run with it. You know what I want make it easymode and selectable good UI interface"
 *
 * So a finished take can be DRESSED as one of three cameras, and which one is the maker's pick:
 *
 *   phone      a phone's own recording screen, drawn sharp over a clean picture: the red timer counting
 *              up, the zoom dots, the stop button. A hand holds it — it sways a little. No grain: a phone
 *              in 2026 is crystal clear, and the overlay is what says "somebody filmed this".
 *   camcorder  a tape camcorder: REC with its blinking dot, the battery, the tape counter, the date burned
 *              into the corner; soft, grainy, the colours slipping a little, faint scan lines. It sways more.
 *   bare       no overlay at all — only the hand (the sway) and the grain. For when the picture should not
 *              explain itself.
 *
 * HOW. One ffmpeg filter graph per look, built here as plain text: the picture is enlarged by a small
 * margin, turned and slid inside that margin by a few slow sines that never line up (a hand, not a
 * machine), graded, and then the camera's own marks are drawn on top — every mark is drawn by ffmpeg
 * itself (boxes, discs made with geq, text), so there is no picture file to ship and nothing to go soft
 * when the frame is another size. Everything is sized from the frame's own width.
 *
 * Pure: no ffmpeg is run here (tests/camera-dress.test.ts reads the graphs; the looks themselves were
 * LOOKED at, frame by frame, on a real take — scratchpad t45/camera/). */

export type CameraLook = "phone" | "camcorder" | "bare" | "house" | "bodycam" | "vhs" | "pov";

export const CAMERA_LOOKS: ReadonlyArray<{ key: CameraLook; name: string; line: string }> = [
  { key: "phone", name: "Phone", line: "A phone's recording screen over a clear picture." },
  { key: "camcorder", name: "Camcorder", line: "Tape: REC, the date in the corner, grain." },
  { key: "bare", name: "No overlay", line: "Only a shaky hand and a little grain." },
  { key: "house", name: "House camera", line: "A camera high in the corner, its clock running." },
  { key: "bodycam", name: "Body cam", line: "Worn on a chest: it bobs with every step." },
  { key: "vhs", name: "Creepy VHS", line: "An old tape: 4:3, colours bleeding, tracking lines." },
  { key: "pov", name: "Horror POV", line: "Your own eyes: you walk in, step by step." },
];

export const cameraLookOf = (v: unknown): CameraLook | null => {
  const k = String(v ?? "").trim().toLowerCase();
  return k === "phone" || k === "camcorder" || k === "bare" || k === "house" || k === "bodycam" || k === "vhs" || k === "pov" ? k : null;
};

/** What every body-cam piece says it is, in its corner (see the body cam in dressFilter). */
export const BODYCAM_MARK = "AI DRAMATIZATION";

/** THE CHEST. A body camera is worn, not held: the picture rises and drops with every step (twice a stride,
 *  at a walking cadence) and rolls a little from side to side once a stride. Like the hand (handheld), the
 *  picture is enlarged by a margin and a window of the original size moves inside it, so the frame's edge
 *  never shows. */
export function chestBob(w: number, h: number): string {
  const margin = 0.035;
  const W = even(w * (1 + 2 * margin)), H = even(h * (1 + 2 * margin));
  const sx = (w * margin * 0.35).toFixed(2), sy = (h * margin * 0.8).toFixed(2);
  // (|sin| gives the step's drop-and-rise at 1.85 steps a second; a slower sway rides on it)
  const X = `(iw-ow)/2+${sx}*(sin(2*PI*0.925*t)+0.3*sin(2*PI*2.3*t+0.6))/1.3`;
  const Y = `(ih-oh)/2+${sy}*(abs(sin(PI*1.85*t))-0.5+0.25*sin(2*PI*0.41*t+1.1))/1.25`;
  return [
    `scale=${W}:${H}:flags=bicubic`,
    `rotate=a='0.006*sin(2*PI*0.925*t+0.4)':fillcolor=black`,
    `crop=${even(w)}:${even(h)}:x='${X}':y='${Y}'`,
  ].join(",");
}

/* ---- THE HOUSE CAMERA'S CLOCK ----
 * The owner, 2026-11-24: "Found footage from house camera POVs also" — "Like this overlay" (a home security
 * camera: a fixed, high, wide view of a room, the date and time burned into its top-left corner in a blocky
 * white face with a dark edge) — and: "Need designated editing tools for found footage (like time lapse) hours
 * go by on the counter in seconds and the creepy hero stands over someone sleeping … if we put it as a scene
 * setting it would maximize easiness". So the clock is the camera's own, and a TIME-LAPSE is a setting, not a
 * prompt: the first part of the take is played fast while its clock races through the hours, then the take
 * drops to real time — and the clock with it. */

/** The weekday a camera prints after its date (MON … SUN). */
export const CAM_DAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"] as const;

export type HouseClock = {
  /** the date as the camera prints it, e.g. "2026-11-16 MON" */
  date: string;
  /** the time on the clock when the take starts, in seconds after midnight */
  start: number;
};
/** A TIME-LAPSE: `fast` seconds of the take, starting `from` seconds in (0 when unset), are played `speed`
 *  times faster, and while they are, the clock races through `hours` hours; before and after, real time.
 *  (The owner, on a take where the thing appeared DURING the fast part: "he needs to walk into the room no
 *  time lapse, then time lapse, it appeared that he just spawned in instead of it being genuinely cinematic"
 *  — so the fast part can come after the thing has arrived: it walks in at real time, THEN the hours go by
 *  while it stands there.) */
export type TimeLapse = { fast: number; speed: number; hours: number; from?: number };

/** The date a camera prints for a day (the weekday is the day's own). */
export function camDate(y: number, m: number, d: number): string {
  const day = CAM_DAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  return `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")} ${day}`;
}

/** A time-lapse as it can safely be played: at least one second of the take stays fast, at least two stay
 *  real time, the speed is 2–24× and the clock passes between a minute and twelve hours. Null when there is
 *  not enough take for both parts. */
export function timeLapseOf(t: Partial<TimeLapse> | null | undefined, takeSeconds: number): TimeLapse | null {
  if (!t) return null;
  const fast = Number(t.fast), speed = Number(t.speed), hours = Number(t.hours);
  const from = Math.max(0, Number(t.from) || 0);
  // (the fast part must fit inside the take, and at least two seconds of it must stay real time)
  if (!(fast >= 1) || !(takeSeconds - from - fast >= 0) || !(takeSeconds - fast >= 2)) return null;
  return {
    fast: Math.round(fast * 100) / 100,
    speed: Math.max(2, Math.min(24, Number.isFinite(speed) ? speed : 8)),
    hours: Math.max(1 / 60, Math.min(12, Number.isFinite(hours) ? hours : 2)),
    ...(from > 0 ? { from: Math.round(from * 100) / 100 } : {}),
  };
}

/** The clock's seconds after midnight at the dressed take's time `t`, as an ffmpeg expression (and the same
 *  sum as a number, for tests): real time; or, in a time-lapse, racing while the fast part is being played. */
export function clockExpr(clock: HouseClock, lapse: TimeLapse | null): string {
  const s0 = Math.max(0, Math.round(clock.start));
  if (!lapse) return `(${s0}+t)`;
  const shown = lapse.fast / lapse.speed;                  // how long the fast part lasts once it is played fast
  const rate = (lapse.hours * 3600) / shown;               // clock seconds for every second shown
  const from = lapse.from || 0;
  if (!from) return `(${s0}+if(lt(t,${shown.toFixed(4)}),t*${rate.toFixed(3)},${(shown * rate).toFixed(3)}+t-${shown.toFixed(4)}))`;
  const end = from + shown;
  return `(${s0}+if(lt(t,${from.toFixed(4)}),t,if(lt(t,${end.toFixed(4)}),${from.toFixed(4)}+(t-${from.toFixed(4)})*${rate.toFixed(3)},${(from + shown * rate).toFixed(3)}+t-${end.toFixed(4)})))`;
}
export function clockAt(clock: HouseClock, lapse: TimeLapse | null, t: number): number {
  const s0 = Math.max(0, Math.round(clock.start));
  if (!lapse) return s0 + t;
  const shown = lapse.fast / lapse.speed, rate = (lapse.hours * 3600) / shown, from = lapse.from || 0;
  if (t < from) return s0 + t;
  if (t < from + shown) return s0 + from + (t - from) * rate;
  return s0 + from + shown * rate + (t - from - shown);
}
/** "HH:MM:SS" for seconds after midnight (a clock that passes midnight starts the day again). */
export const clockText = (secs: number): string => {
  const s = ((Math.floor(secs) % 86400) + 86400) % 86400;
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((n) => String(n).padStart(2, "0")).join(":");
};

/** A path as an ffmpeg FILTER wants it: forward slashes, and the drive's colon escaped. */
export const filterPath = (p: string): string => p.replace(/\\/g, "/").replace(/:/g, "\\:");

const r = (n: number) => Math.round(n);
/** even, so a crop or a scale never lands on a half pixel of chroma */
const even = (n: number) => Math.max(2, 2 * Math.round(n / 2));

/** THE HAND. The picture is enlarged by `margin` (a share of its size) and a window of the original size is
 *  moved inside it. Each axis is three sines whose periods share no factor, so the path does not repeat
 *  within any take; a small turn goes with it. `amount` 1 = a steady hand, 2 = somebody walking. */
export function handheld(w: number, h: number, amount: number, opts: { cheap?: boolean } = {}): string {
  const a = Math.max(0, Math.min(3, amount));
  const margin = 0.02 + 0.012 * a;                      // 3.2% … 5.6% of the frame all round
  const W = even(w * (1 + 2 * margin)), H = even(h * (1 + 2 * margin));
  const sx = (w * margin * 0.62).toFixed(2), sy = (h * margin * 0.62).toFixed(2);
  const turn = (0.0022 * a).toFixed(4);                 // radians: a degree-ish at most
  const X = `(iw-ow)/2+${sx}*(sin(2*PI*0.31*t)+0.55*sin(2*PI*0.83*t+1.3)+0.3*sin(2*PI*2.17*t+0.4))/1.85`;
  const Y = `(ih-oh)/2+${sy}*(sin(2*PI*0.27*t+0.7)+0.5*sin(2*PI*0.97*t+2.1)+0.35*sin(2*PI*2.61*t+1.1))/1.85`;
  // (cheap: no turn — at the tape's 352 lines the turn is under a pixel and rotate is the dearest step in its dress)
  return [
    `scale=${W}:${H}:flags=${opts.cheap ? "bilinear" : "bicubic"}`,
    ...(opts.cheap ? [] : [`rotate=a='${turn}*(sin(2*PI*0.23*t+0.5)+0.6*sin(2*PI*0.71*t+1.9))':fillcolor=black`]),
    `crop=${even(w)}:${even(h)}:x='${X}':y='${Y}'`,
  ].join(",");
}

/** A filled disc as a little picture of its own (for overlaying): a square source with an alpha that is
 *  255 inside the circle, feathered over one pixel. */
const disc = (d: number, rgb: [number, number, number], alpha = 255) =>
  `color=c=black@0:s=${d}x${d}:r=30,format=rgba,geq=r=${rgb[0]}:g=${rgb[1]}:b=${rgb[2]}:a='${alpha}*clip(${d / 2}-hypot(X-${d / 2}+0.5,Y-${d / 2}+0.5),0,1)'`;
/** A ring (a disc with a hole). */
const ring = (d: number, t: number, rgb: [number, number, number]) =>
  `color=c=black@0:s=${d}x${d}:r=30,format=rgba,geq=r=${rgb[0]}:g=${rgb[1]}:b=${rgb[2]}:a='255*clip(${d / 2}-hypot(X-${d / 2}+0.5,Y-${d / 2}+0.5),0,1)*clip(hypot(X-${d / 2}+0.5,Y-${d / 2}+0.5)-${d / 2 - t},0,1)'`;
/** A rounded rectangle. */
const pill = (w: number, h: number, rad: number, rgb: [number, number, number], alpha = 255) =>
  `color=c=black@0:s=${w}x${h}:r=30,format=rgba,geq=r=${rgb[0]}:g=${rgb[1]}:b=${rgb[2]}:a='${alpha}*clip(${rad}-hypot(max(abs(X-${w / 2}+0.5)-${w / 2 - rad},0),max(abs(Y-${h / 2}+0.5)-${h / 2 - rad},0)),0,1)'`;

/** What a take can be dressed as: a camera — or a place's own camera (house-cam.ts → PlaceCamera.look). */
export type DressLook = CameraLook | "doorbell";

/** How worn a VHS tape is: "worn" (an old tape, played often) or "chewed" (a tape the machine has eaten once). */
export type TapeWear = "worn" | "chewed";
export type DressOptions = {
  look: DressLook;
  w: number;
  h: number;
  /** a font file ffmpeg can open (the app's own bold face) */
  font: string;
  /** …and, for the phone's screen, a regular-weight face and a monospaced one (a phone's camera sets its
   *  labels light and its numbers in fixed-width figures). Each falls back to the one before it. */
  fontThin?: string;
  fontMono?: string;
  /** what a camcorder burns into the corner — the day and the hour the take says it was shot */
  stamp?: { date: string; time: string };
  /** THE COUNTER CARRIES ON (2026-12-12): the seconds already recorded before this take — a film's earlier moments —
   *  so the phone's red timer and the tape's SP counter keep counting across one film instead of starting again at
   *  zero on every moment (unset: 0) */
  counter?: number;
  /** 0…3: how unsteady the hand is. Unset = the look's own (phone 1, camcorder 1.6, bare 1.4). */
  shake?: number;
  /** THE HOUSE CAMERA: its clock (unset: a night in November, 03:12:00) … */
  clock?: HouseClock;
  /** …a time-lapse, when the scene is one (house camera only) … */
  timelapse?: TimeLapse | null;
  /** …the length of the take in seconds (needed for a time-lapse) … */
  seconds?: number;
  /** …the camera's own name in the corner (e.g. "CAM 2"), when there is more than one … */
  camName?: string;
  /** …and night vision: the picture in the camera's infrared grey. */
  ir?: boolean;
  /** THE PHONE, HELD (the owner, 2026-12-12: "it almost needs to be a POV watching a phone recording the clips
   *  as if seeing it from the eyes of the person recording"): a picture of a hand holding a phone, its screen
   *  and everything round it clear (public/overlays/phone-hand-<tone>.png, 1080 x 1920 — HAND_TONES). Given, on a tall frame, the
   *  phone's screen is shown ON that phone, in that hand, and the place itself stands behind it — bigger,
   *  darker and out of focus, as the eye has it at night. Unset: the screen fills the frame, as before. */
  held?: string;
  /** THE PHONE'S FAMILY (2026-12-13 — footage-options.ts): its stock camera app's own layout in video mode, in our own
   *  drawing (no maker's mark) — "apple" (unset) or "android". A frame wider than it is tall is the phone held sideways:
   *  the same screen, turned, its words upright. */
  phone?: "apple" | "android";
  /** THE CAMCORDER'S DISPLAY: a clean digital handycam's (white type, a timecode, no tape lines) instead of the tape's */
  digital?: boolean;
  /** THE VHS TAPE (2026-12-13): the year it was recorded (its date on the screen) and how worn it is */
  tape?: { year?: number; wear?: TapeWear };
  /** THE CAMCORDER CUT TO A SQUARE: the middle of the wide take, dressed at its own square size */
  square?: boolean;
  /** THE PLAIN DRESS (2026-12-13): the simple, long-proven version of a look — what take.server.ts → dressTake falls back to
   *  when the full one does not render (only the VHS tape has one: vhsPlainDress) */
  plain?: boolean;
  /** THE PHONE'S FOCUS SQUARE where the figure's face is (fractions of the picture, top-left) — unset: the middle, a
   *  little high, as before (2026-12-13, "The Hallway Light (6)": it sat on empty wall above her head) */
  focusAt?: { x: number; y: number };
};

/** Where the screen is in the hand's picture, in pixels of its 1080 x 1920. */
export const HELD_SCREEN = { x: 278, y: 289, w: 480, h: 1036 } as const;
/** THE HAND, IN FOUR SKIN TONES (the owner, 2026-12-12: "Hand would need to match skin color of who is recording"):
 *  the same hand, drawn four times with the same framing (public/overlays/phone-hand-<tone>.png) — every screen hole
 *  measured within two pixels of HELD_SCREEN, so one rect serves all four. */
export const HAND_TONES = ["light", "tan", "brown", "deep"] as const;
export type HandTone = (typeof HAND_TONES)[number];
/** The hand and phone as one layer, this much larger than the frame (so its roll never shows the arm's cut end). */
export const HELD_ZOOM = 1.04;
/** Its roll at most, in radians (~0.8°). */
export const HELD_ROLL = (0.8 * Math.PI) / 180;
/** The place behind: soft, darker than the screen, never black. */
export const HELD_BEHIND = "brightness=-0.04:gamma=1.25:saturation=0.8";
/** The footage's light on the hand: each channel of the 9 x 16 field becomes floor + val x gain (of 255) — a dark
 *  scene dims the hand to about half, a bright one leaves it nearly as drawn. */
export const HELD_LIGHT = { floor: 70, gain: 0.85 } as const;
/** The grain over the whole held frame (ffmpeg noise strength). */
export const HELD_GRAIN = 5;

export type Dress = {
  /** THE CHROME, when the look has one: a graph that draws every mark that does not move onto ONE clear
   *  frame and writes [c] — render it once to a PNG (ffmpeg -filter_complex <chrome> -map "[c]" -frames:v 1),
   *  and give that PNG to the main graph as its second input. */
  chrome?: string;
  /** an ffmpeg -filter_complex graph: reads [0:v] (and [1:v], the chrome, when there is one), writes [v] */
  filter: string;
  /** more pictures the graph reads, in order, after the chrome ([2:v] …) */
  extra?: string[];
  /** an -af chain for the take's sound, or null to leave it as it is */
  audio: string | null;
  /** true when the graph itself writes the sound as [a] (a time-lapse re-times the sound with the picture):
   *  the caller maps "[a]" instead of the take's own sound, and passes no -af. */
  audioInGraph?: boolean;
  /** the encoder's preset for this look (unset: "medium") — a soft, noisy picture loses nothing to a faster one */
  preset?: string;
  /** the size the graph writes, when it is not the w x h asked for (the VHS tape: VHS_OUT at most) */
  size?: { w: number; h: number };
};

/** THE PHONE IN A HAND: [a2] is the phone's whole screen, [wide] the take as it was shot, [2:v] the hand (one still).
 *  The place behind is the take itself, 1.7 times the size and soft (worked at half size: it is a blur) — darker
 *  than the screen but never black: the place has to read (the owner's first film was black behind the phone for
 *  seconds). The screen is fitted to the phone's own, which is taller than 9:16 — so the bands above and below it are
 *  a little deeper, as on a real one.
 *  WHAT MADE THE FIRST HAND READ AS PLASTIC (the owner, 2026-12-12: "the hand needs to appear real and not plastic
 *  just in place"), and what answers each:
 *   · lit differently from the scene → the hand is LIT BY THE FOOTAGE, every frame: the place behind shrunk to 9 x 16
 *     and spread again (a soft field of the scene's own light and tint), multiplied onto the hand — a dark corridor
 *     dims it, a lit room warms it, the screen's own brightness is in that field too;
 *   · razor-clean edges → the still is softened by half a pixel (its cut-out edge already is), and the whole frame
 *     carries the same light grain;
 *   · a frozen, perfectly smooth drift → three frequencies on each axis (the slow sway of an arm, a quicker
 *     correction, a small tremor) and up to ~0.8° of roll; the phone's picture is ON the phone, so it moves with it.
 *  The hand and the phone are one layer (the screen padded into the frame, the hand over it), a little larger than
 *  the frame so the roll never shows where the arm was cut; it never drifts back past the left or top edge. */
/** The light wrap's reach (its blur, in 1080-wide pixels) and strength. */
export const HELD_WRAP = { sigma: 3, gain: 1.6 } as const;
function heldGraph(w: number, h: number, texts: string, mirror = false): string[] {
  // (MIRROR: a phone held sideways is held in the other hand — the picture flipped, its screen hole with it)
  const k = w / 1080, Z = HELD_ZOOM, S = mirror ? { ...HELD_SCREEN, x: 1080 - HELD_SCREEN.x - HELD_SCREEN.w } : HELD_SCREEN;
  const hw = even(w * Z), hh = even(h * Z), ox = r((w - hw) / 2), oy = r((h - hh) / 2);
  const sw = even(S.w * k * Z), sh = even(S.h * k * Z), ph = even(sw * h / w);
  const sx = ox + r(S.x * k * Z), sy = oy + r(S.y * k * Z);
  const a = Math.max(2, r(8 * k)), b = Math.max(2, r(7 * k));
  const dx = `${a}+${a}*(0.62*sin(2*PI*t/3.1)+0.28*sin(2*PI*t/1.37+0.7)+0.1*sin(2*PI*t/0.53+2.1))`;
  const dy = `${b}+${b}*(0.6*sin(2*PI*t/2.3+1)+0.3*sin(2*PI*t/1.13+2.4)+0.1*sin(2*PI*t/0.61+0.3))`;
  const roll = `${HELD_ROLL.toFixed(5)}*(0.7*sin(2*PI*t/4.3+0.4)+0.3*sin(2*PI*t/1.9+1.3))`;
  const lift = (c: string) => `${c}='clip(${HELD_LIGHT.floor}+val*${HELD_LIGHT.gain},0,255)'`;
  return [
    // the place behind, and the light it throws (from the same half-size picture)
    `[wide]scale=${even(w * 0.85)}:${even(h * 0.85)},crop=${even(w / 2)}:${even(h / 2)},boxblur=7:2,eq=${HELD_BEHIND},split[bgh][lsrc]`,
    `[bgh]scale=${w}:${h}:flags=bilinear,split[bg][bgw]`,
    `[lsrc]scale=9:16:flags=area,scale=${hw}:${hh}:flags=bilinear,lutrgb=${lift("r")}:${lift("g")}:${lift("b")},format=gbrp[lit]`,
    // the screen, padded into a clear frame where the phone's screen is
    `[a2]${texts},scale=${sw}:${ph},pad=${sw}:${sh}:0:${even((sh - ph) * 0.36)}:black,format=rgba,pad=${w}:${h}:${sx}:${sy}:color=black@0[scr]`,
    // the hand: softened once (a still), then lit by every frame
    `[2:v]${mirror ? "hflip," : ""}scale=${hw}:${hh},format=gbrap,gblur=sigma=0.5,format=gbrap,split[hc][ha]`,
    // (its edge softened a pixel or two: never a cut-out pasted on)
    `[ha]alphaextract,gblur=sigma=${(1.1 * Math.max(1, k)).toFixed(2)}[hal]`,
    `[hc]format=gbrp[hrgb]`,
    `[lit][hrgb]blend=all_mode=multiply[hl]`,
    `[hl][hal]alphamerge[hand]`,
    // one layer, rolled a little, drifting over the place; the grain over all of it
    // (two frames blended: the faint smear of a hand that never quite stops)
    `[scr][hand]overlay=x=${ox}:y=${oy}:format=auto,rotate=a='${roll}':c=none:ow=iw:oh=ih,tmix=frames=2:weights='1 1',split[lay][lay2]`,
    // LIGHT WRAP (2026-12-13, "looks pasted on"): the room's own light bleeds a few pixels round the hand and the
    // phone's edges, the way a bright place spills over anything held in front of it — never a hard cut-out edge
    `[lay2]alphaextract,split[la][la2]`,
    `[la2]gblur=sigma=${(HELD_WRAP.sigma * Math.max(1, k)).toFixed(2)}[lab]`,
    `[la][lab]blend=all_mode=difference,lut=y='min(255,val*${HELD_WRAP.gain})'[ring]`,
    `[bgw]format=rgba,gblur=sigma=${(4 * Math.max(1, k)).toFixed(2)}[bgs]`,
    `[bgs][ring]alphamerge[wrap]`,
    `[bg][lay]overlay=x='${dx}':y='${dy}':format=auto[comp]`,
    `[comp][wrap]overlay=x='${dx}':y='${dy}':format=auto,noise=alls=${HELD_GRAIN}:allf=t,format=yuv420p[v]`,
  ];
}

/** The graph that dresses a take as one camera. */
export function dressFilter(o: DressOptions): Dress {
  // A SQUARE CAMCORDER (2026-12-13): the middle of the wide take, then dressed as a square of its own
  if (o.square && o.look === "camcorder") {
    const side = even(Math.min(o.w, o.h));
    const d = dressFilter({ ...o, w: side, h: side, square: false });
    return { ...d, filter: d.filter.replace("[0:v]", `[0:v]crop=${side}:${side}:(iw-${side})/2:(ih-${side})/2,`) };
  }
  // THE PHONE HELD SIDEWAYS: its screen is the upright one, turned a quarter — drawn upright on the turned frame (its
  // controls along the right-hand edge, as a phone held sideways has them), turned back, and its words drawn again
  // upright where they now are
  if (o.look === "phone" && o.w > o.h) {
    const W = even(o.w), H = even(o.h);
    const d = dressFilter({ ...o, w: H, h: W, sideways: true } as DressOptions);
    return { ...d, filter: d.filter.replace("[0:v]", "[0:v]transpose=clock,").replace(/,format=yuv420p\[v\]$/, ",transpose=cclock,format=yuv420p[v]") };
  }
  const w = even(o.w), h = even(o.h);
  const u = w / 1080;                                   // every mark is sized from the frame's width
  const font = filterPath(o.font);
  const tall = h >= w;
  const text = (s: string, size: number, x: string, y: string, color = "white", extra = "") =>
    `drawtext=fontfile='${font}':text='${s}':fontsize=${r(size)}:fontcolor=${color}:x=${x}:y=${y}${extra}`;

  if (o.look === "bodycam") {
    // THE BODY CAM (the owner, 2026-11-24: "What about body cam footage police shot channel"). Worn on a
    // chest: it bobs with every step (chestBob); a small, hard sensor — over-sharpened, a little washed, noisy
    // in the dark; thirty frames a second; and in its top-right corner the date with a T before the time and
    // the zone after it, and under it the camera's own number. A generic camera on purpose: no maker's name
    // or mark is drawn.
    const clock = o.clock || { date: camDate(2026, 11, 24).slice(0, 10), start: 3 * 3600 + 12 * 60 + 44 };
    const day = clock.date.slice(0, 10).replace(/:/g, "");
    const mono = filterPath(o.fontMono || o.font);
    const fsz = r(0.025 * w), m = r(0.022 * w), edge = Math.max(2, r(fsz / 12));
    const C = clockExpr(clock, null);
    const part = (e: string) => `%{eif\\:${e}\\:d\\:2}`;
    const time = [part(`mod(floor(${C}/3600),24)`), part(`mod(floor(${C}/60),60)`), part(`mod(floor(${C}),60)`)].join("\\:");
    const face = `fontfile='${mono}':fontcolor=white:borderw=${edge}:bordercolor=0x0A0A0A`;
    const unit = (o.camName || "BODYCAM 412").replace(/['\\%:]/g, "").slice(0, 28);
    // THE MARK. Realistic police footage that is not real gets taken for real — and the platforms strike
    // realistic AI video posted without a label. So every body-cam piece carries, small in its bottom-left
    // corner, what it is. (The owner asked for traffic stops and arrests, not only horror: this is the line
    // that keeps those honest.)
    const mark = `drawtext=${face}:fontsize=${r(fsz * 0.62)}:fontcolor=white@0.72:x=${m}:y=h-th-${m}:expansion=none:text='${BODYCAM_MARK}'`;
    const look = [
      chestBob(w, h),
      "unsharp=5:5:0.9:5:5:0",
      "eq=contrast=1.1:saturation=0.82:gamma=0.97",
      "noise=alls=10:allf=t",
      "fps=30",
      `drawtext=${face}:fontsize=${fsz}:x=w-tw-${m}:y=${m}:text='${day} T${time} -0500'`,
      `drawtext=${face}:fontsize=${fsz}:x=w-tw-${m}:y=${m + r(fsz * 1.3)}:expansion=none:text='${unit}'`,
      mark,
    ].join(",");
    // a body camera's microphone: close, thin and a little crunchy
    return { filter: `[0:v]${look},format=yuv420p[v]`, audio: "highpass=f=220,lowpass=f=6000,acompressor=threshold=-22dB:ratio=4:attack=5:release=120" };
  }

  if (o.look === "house" || o.look === "doorbell") {
    // (THE DOORBELL, Phase B 2026-12-12, is a house camera of the porch's own: the same clock and steps, through a
    //  fisheye that bulges the middle, darker at its rim, and "Motion detected" for its first seconds)
    const bell = o.look === "doorbell";
    // THE HOUSE CAMERA. Nobody holds it: no sway, no hand. It records at a camera's own low frame rate (the
    // motion steps a little), its picture is a little soft and noisy, and its clock is burned into the top-left
    // corner the way the owner's reference shows it — a blocky white face with a dark edge, the date, the
    // weekday and the time — counting, or racing through the hours in a time-lapse.
    const lapse = timeLapseOf(o.timelapse, Number(o.seconds) || 0);
    const clock = o.clock || { date: camDate(2026, 11, 16), start: 3 * 3600 + 12 * 60 };
    const mono = filterPath(o.fontMono || o.font);
    const fsz = r(0.031 * w), m = r(0.019 * w), edge = Math.max(2, r(fsz / 14));
    const C = clockExpr(clock, lapse);
    // (the time is three numbers worked out from the clock, each two digits; the colons between them are the
    //  camera's own. Separators inside %{…} and every literal colon are escaped for the filter's own parser.)
    const part = (e: string) => `%{eif\\:${e}\\:d\\:2}`;
    const time = [part(`mod(floor(${C}/3600),24)`), part(`mod(floor(${C}/60),60)`), part(`mod(floor(${C}),60)`)].join("\\:");
    const face = `fontfile='${mono}':fontcolor=white:borderw=${edge}:bordercolor=0x101010`;
    const stamp = `drawtext=${face}:fontsize=${fsz}:x=${m}:y=${r(m * 1.15)}:text='${clock.date.replace(/'/g, "").replace(/:/g, "\\:")} ${time}'`;
    const name = (o.camName ? `,drawtext=${face}:fontsize=${r(fsz * 0.78)}:x=${m}:y=h-th-${r(m * 1.15)}:expansion=none:text='${o.camName.replace(/['\\%:]/g, "").slice(0, 24)}'` : "")
      + (bell ? `,drawtext=${face}:fontsize=${r(fsz * 0.78)}:x=w-tw-${m}:y=${r(m * 1.15)}:expansion=none:enable='lt(t,3)':text='Motion detected'` : "");
    const look = [
      // (the doorbell's lens: the middle bulges toward it, and its rim falls dark)
      ...(bell ? ["lenscorrection=k1=-0.22:k2=-0.04", "vignette=PI/4.2"] : []),
      // the camera's own picture: a little soft, a little noise that moves, its stepped frame rate
      // (A REAL DOOR CAMERA'S — the owner, 2026-12-12: "quality needs to match a real door cam": a small sensor sent
      //  over wifi — half the detail, sharpened back until edges ring, the near things blown out and the dark crushed)
      ...(bell ? [`scale=${even(w / 2)}:${even(h / 2)}:flags=bilinear`, `scale=${w}:${h}:flags=bilinear`, "unsharp=7:7:1.1:7:7:0"] : [`gblur=sigma=${(0.55 * Math.max(1, u)).toFixed(2)}`]),
      ...(o.ir ? ["hue=s=0", bell ? "eq=contrast=1.22:brightness=0.03:gamma=0.92" : "eq=contrast=1.08:brightness=0.02"] : [bell ? "eq=contrast=1.14:saturation=0.82" : "eq=contrast=1.03:saturation=0.9"]),
      `noise=alls=${bell ? 11 : 7}:allf=t`,
      "fps=15",
    ].join(",");
    if (!lapse) {
      // THE DOORBELL'S TONE (the owner, 2026-12-12: "Ring doorbell needs the tone when motion is detected"): two soft
      // falling notes as "Motion detected" comes up — a generic chime, nobody's own — over the camera's small, thin
      // microphone. The graph writes the sound itself ([a]).
      if (bell) {
        const fmt = "aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo";
        return {
          filter: [
            `[0:v]${look},${stamp}${name},format=yuv420p[v]`,
            `[0:a]${fmt},highpass=f=260,lowpass=f=3600,volume=0.9[mic]`,
            `sine=f=1175:r=48000:d=0.5,afade=t=in:d=0.01,afade=t=out:st=0.06:d=0.44,volume=0.5,${fmt},adelay=250:all=1[n1]`,
            `sine=f=880:r=48000:d=1.0,afade=t=in:d=0.01,afade=t=out:st=0.1:d=0.9,volume=0.5,${fmt},adelay=560:all=1[n2]`,
            `[mic][n1][n2]amix=inputs=3:duration=first:normalize=0[a]`,
          ].join(";"),
          audio: null, audioInGraph: true,
        };
      }
      return { filter: `[0:v]${look},${stamp}${name},format=yuv420p[v]`, audio: null };
    }
    // THE TIME-LAPSE: part of the take played fast (its sound dropped — a camera's time-lapse is silent), the
    // rest at real time with its own sound, joined at the cuts.
    const shown = lapse.fast / lapse.speed;
    const from = lapse.from || 0;
    if (from > 0) {
      // real time first (the thing walks in), THEN the hours go by, then real time again
      const to = from + lapse.fast;
      const fmt = "aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo";
      return {
        filter: [
          `[0:v]split=3[tl0][tl1][tl2]`,
          `[tl0]trim=end=${from},setpts=PTS-STARTPTS[tla]`,
          `[tl1]trim=start=${from}:end=${to},setpts=(PTS-STARTPTS)/${lapse.speed}[tlf]`,
          `[tl2]trim=start=${to},setpts=PTS-STARTPTS[tlr]`,
          `[tla][tlf][tlr]concat=n=3:v=1:a=0,${look},${stamp}${name},format=yuv420p[v]`,
          `[0:a]${fmt},asplit=2[sa][sb]`,
          `[sa]atrim=end=${from},asetpts=PTS-STARTPTS[a1]`,
          `anullsrc=r=48000:cl=stereo,atrim=duration=${shown.toFixed(4)},${fmt},asetpts=PTS-STARTPTS[a2]`,
          `[sb]atrim=start=${to},asetpts=PTS-STARTPTS[a3]`,
          `[a1][a2][a3]concat=n=3:v=0:a=1[a]`,
        ].join(";"),
        audio: null,
        audioInGraph: true,
      };
    }
    const ms = Math.round(shown * 1000);
    return {
      filter: [
        `[0:v]split=2[tl0][tl1]`,
        `[tl0]trim=end=${lapse.fast},setpts=(PTS-STARTPTS)/${lapse.speed}[tlf]`,
        `[tl1]trim=start=${lapse.fast},setpts=PTS-STARTPTS[tlr]`,
        `[tlf][tlr]concat=n=2:v=1:a=0,${look},${stamp}${name},format=yuv420p[v]`,
        `[0:a]atrim=start=${lapse.fast},asetpts=PTS-STARTPTS,adelay=${ms}|${ms},apad=pad_dur=0.1[a]`,
      ].join(";"),
      audio: null,
      audioInGraph: true,
    };
  }

  if (o.look === "pov") {
    // HORROR POV (Phase C, 2026-12-12): no device and no marks — the walk the body cam has (chestBob), a darker rim
    // where the eyes do not look, a little grain. Its sound is the room's own.
    return { filter: `[0:v]${chestBob(w, h)},vignette=PI/4.6,noise=alls=8:allf=t,eq=contrast=1.05:saturation=0.9,format=yuv420p[v]`, audio: null };
  }

  if (o.look === "bare") {
    const hand = handheld(w, h, o.shake ?? 1.4);
    return {
      filter: `[0:v]${hand},noise=alls=9:allf=t,eq=contrast=1.04:saturation=0.94,format=yuv420p[v]`,
      audio: null,
    };
  }

  if (o.look === "vhs") return o.plain ? vhsPlainDress(o, w, h) : vhsDress(o, w, h);

  if (o.look === "camcorder") {
    const hand = handheld(w, h, o.shake ?? 1.6);
    const m = r(46 * u);                                // the marks' margin from the frame's edge
    const fs = r(40 * u);
    const dot = even(30 * u);
    const stamp = o.stamp || { date: "NOV 24 2026", time: "11\\:47 PM" };
    const date = stamp.date.replace(/:/g, "\\:"), time = stamp.time.replace(/(?<!\\):/g, "\\:");
    const shadow = `:shadowcolor=black@0.6:shadowx=${Math.max(1, r(2 * u))}:shadowy=${Math.max(1, r(2 * u))}`;
    // battery: an outline, three bars, a nub
    const bw = r(74 * u), bh = r(34 * u), bx = w - m - bw, by = m;
    const bt = Math.max(2, r(3 * u));
    const bars = [0, 1, 2].map((i) => `drawbox=x=${bx + bt * 2 + i * r(21 * u)}:y=${by + bt * 2}:w=${r(16 * u)}:h=${bh - bt * 4}:color=white@0.9:t=fill`).join(",");
    // viewfinder corners
    const cl = r(64 * u), ct = Math.max(2, r(4 * u)), ci = r(26 * u);
    const corner = (x: number, y: number, dx: number, dy: number) =>
      `drawbox=x=${dx > 0 ? x : x - cl}:y=${dy > 0 ? y : y - ct}:w=${cl}:h=${ct}:color=white@0.75:t=fill,drawbox=x=${dx > 0 ? x : x - ct}:y=${dy > 0 ? y : y - cl}:w=${ct}:h=${cl}:color=white@0.75:t=fill`;
    const look = [
      hand,
      // tape: a little soft, the colours slipping sideways, less of them, a faint line every few rows — or (DIGITAL,
      // 2026-12-13) a small digital handycam's: clean and a touch over-sharpened, a fine noise, no tape in it
      ...(o.digital ? ["unsharp=5:5:0.55:5:5:0", "eq=saturation=0.96:contrast=1.05", "noise=alls=7:allf=t"] : [
        `gblur=sigma=${(0.7 * Math.max(1, u)).toFixed(2)}`,
        `chromashift=cbh=${r(3 * u)}:crh=${-r(3 * u)}`,
        "eq=saturation=0.82:contrast=1.07:gamma=0.96",
        "noise=alls=15:allf=t",
        `drawgrid=w=iw:h=${Math.max(3, r(4 * u))}:t=1:c=black@0.10`,
      ]),
      "vignette=PI/5",
      // the marks
      corner(ci, ci, 1, 1), corner(w - ci, ci, -1, 1), corner(ci, h - ci, 1, -1), corner(w - ci, h - ci, -1, -1),
      text("REC", fs, `${m + dot + r(14 * u)}`, `${m - r(3 * u)}`, "white", shadow),
      `drawbox=x=${bx}:y=${by}:w=${bw}:h=${bh}:color=white@0.9:t=${bt}`,
      `drawbox=x=${bx + bw}:y=${by + r(bh * 0.28)}:w=${r(6 * u)}:h=${r(bh * 0.44)}:color=white@0.9:t=fill`,
      bars,
      // the tape counter runs; the date does not
      text(`${o.digital ? "" : "SP  "}%{pts\\:gmtime\\:${counterOf(o)}\\:%H\\\\\\:%M\\\\\\:%S}`, fs * 0.9, `${m}`, `h-${m}-${r(fs * 0.9)}`, "white", shadow),
      text(date, fs * 0.9, `w-tw-${m}`, `h-${m}-${r(fs * 2.05)}`, o.digital ? "white" : "0xFFD27A", shadow),
      text(time, fs * 0.9, `w-tw-${m}`, `h-${m}-${r(fs * 0.9)}`, o.digital ? "white" : "0xFFD27A", shadow),
    ].join(",");
    // the REC dot blinks: on for 0.7 s of every 1.2
    return {
      filter: `[0:v]${look}[base];${disc(dot, [235, 38, 38])}[dot];[base][dot]overlay=x=${m}:y=${m + r(4 * u)}:enable='lt(mod(t,1.2),0.7)':shortest=1,format=yuv420p[v]`,
      // a small built-in microphone: no deep bass, no air
      audio: "highpass=f=170,lowpass=f=6800,acompressor=threshold=-20dB:ratio=3:attack=8:release=160",
    };
  }

  // PHONE — a phone's own camera screen, RECORDING. Laid out from a real one: the owner sent a screenshot of
  // his phone's camera beside ours (2026-11-24: "for reference here is the real iPhone video overlay and what
  // ours currently looks like"). What a real one has, and the first version did not: the picture is NOT the
  // whole screen — a black band stands above it and a taller one below, and the controls live in them; the
  // resolution pill (HD · 30) and the flash / more pill ride the picture's top corners; the zoom steps are
  // bare numbers with only the chosen one in a dot; the shutter is a soft ring, not a white line; and the
  // bottom band holds the last shot's thumbnail, VIDEO | PHOTO, and the flip button. Recording adds what
  // recording adds: the red time pill at the top, the red square in the ring.
  // Every length below is the reference screenshot's own, in pixels of its 924-px width.
  const s = w / 924;
  const thin = filterPath(o.fontThin || o.font), mono = filterPath(o.fontMono || o.fontThin || o.font);
  const px = (n: number) => r(n * s);
  const topH = even(125 * s), botH = even(190 * s);     // the bands (a 9:16 frame is shorter than a phone: a little less of each)
  const vh = even(h - topH - botH), vfB = topH + vh;    // the viewfinder, and its bottom edge
  const cy = r((h - vh) * 0.3);                         // the picture gives up more of its foot than of its head
  const hand = handheld(w, h, o.shake ?? 1);
  const pillH = even(75 * s), pillY = topH + px(35);
  const tlX = px(35), tlW = even(150 * s), trW = even(150 * s), trX = w - px(39) - trW;
  const tmW = even(190 * s), tmH = even(54 * s), tmY = r(topH * 0.62 - tmH / 2);
  // (SMALLER AND LOWER, the owner 2026-12-13: the shutter a quarter smaller, sitting IN the black band under the
  //  picture between the last shot and the flip button — as a real phone has it — the modes just above the band, the
  //  zoom steps just above them)
  const ctlY = vfB + r(botH / 2), thD = even(84 * s), thX = px(125);
  //  (sideways the band is too narrow for the modes AND the shutter: the modes stay in it, the shutter sits just inside
  //  the picture's edge — still lower than it was)
  const turned = !!(o as DressOptions & { sideways?: boolean }).sideways;
  const modeY = turned ? ctlY : vfB - px(62), zoomY = turned ? vfB - px(240) : modeY - px(100), zd = even(82 * s), zStep = px(85);
  // (REALISTIC, the owner 2026-12-13 — "I don't really like the red circle button" / "Make it realistic"; the reading is
  //  OURS, not his words: a phone mid-recording shows a THIN white ring round a SMALL red rounded square — the stop — so
  //  the control is a quarter smaller again, the ring ~2 px at 1080 wide, the red a touch softer (#E5484D at ~90%))
  const shY = turned ? vfB - px(95) : ctlY, ringD = even(97 * s), ringT = Math.max(2, r(2 * w / 1080)), sq = even(34 * s);
  const modeW = even(378 * s), modeH = even(100 * s), selW = even(190 * s), selH = even(86 * s), modeX = r((w - modeW) / 2);
  const flipD = even(84 * s), flipX = w - px(125), arcD = even(42 * s), arcT = Math.max(2, px(4));
  const boltW = even(26 * s), boltH = even(40 * s), gridW = even(40 * s), gridH = even(26 * s), dotD = even(12 * s);

  // a triangle's inside, as a geq alpha term (which side of each edge the third corner is on)
  const tri = (p: [number, number][]) => {
    const e = (a: [number, number], b: [number, number]) => `((X-${a[0]})*${b[1] - a[1]}-(Y-${a[1]})*${b[0] - a[0]})`;
    const sgn = ((p[2][0] - p[0][0]) * (p[1][1] - p[0][1]) - (p[2][1] - p[0][1]) * (p[1][0] - p[0][0])) >= 0 ? 1 : -1;
    return `gte(${sgn}*${e(p[0], p[1])},0)*gte(${sgn}*${e(p[1], p[2])},0)*gte(${sgn}*${e(p[2], p[0])},0)`;
  };
  const shape = (bw: number, bh: number, rgb: [number, number, number], alpha: string) =>
    `color=c=black@0:s=${bw}x${bh}:r=1:d=1,format=rgba,geq=r=${rgb[0]}:g=${rgb[1]}:b=${rgb[2]}:a='${alpha}'`;
  const one = (src: string) => src.replace(":r=30,", ":r=1:d=1,");   // the chrome is one still frame
  // the flash bolt: two triangles
  const bolt = shape(boltW, boltH, [255, 214, 10], `255*max(${tri([[boltW * 0.62, 0], [boltW * 0.12, boltH * 0.58], [boltW * 0.56, boltH * 0.58]])},${tri([[boltW * 0.44, boltH * 0.42], [boltW * 0.88, boltH * 0.42], [boltW * 0.38, boltH]])})`);
  // "more": six dots, three by two
  const dots: string[] = [];
  for (const gy of [0.25, 0.75]) for (const gx of [0.16, 0.5, 0.84]) dots.push(`clip(${(gridH * 0.2).toFixed(2)}-hypot(X-${(gridW * gx).toFixed(2)},Y-${(gridH * gy).toFixed(2)}),0,1)`);
  const grid = shape(gridW, gridH, [255, 255, 255], `255*${dots.reduce((a, b) => `max(${a},${b})`)}`);
  // "flip": a ring with two breaks
  const R = arcD / 2;
  const flip = shape(arcD, arcD, [255, 255, 255], `255*clip(${R}-hypot(X-${R}+0.5,Y-${R}+0.5),0,1)*clip(hypot(X-${R}+0.5,Y-${R}+0.5)-${R - arcT},0,1)*(1-clip(${(arcD * 0.2).toFixed(2)}-hypot(X-${(arcD * 0.86).toFixed(2)},Y-${(arcD * 0.2).toFixed(2)}),0,1))*(1-clip(${(arcD * 0.2).toFixed(2)}-hypot(X-${(arcD * 0.14).toFixed(2)},Y-${(arcD * 0.8).toFixed(2)}),0,1))`);
  // THE TWO FAMILIES (2026-12-13 — footage-options.ts): the phone's stock camera app in video mode, each in our own
  // drawing (no maker's name or mark). "apple": the island at the top, pills at the picture's top corners, the red
  // time pill, bare zoom numbers, a soft grey ring, VIDEO | PHOTO in a pill. "android": a punch-hole camera, round
  // buttons, the time in a dark chip with a red dot, zoom in round chips, a white ring with a red stop, the last shot
  // and the flip button either side of it, and the modes as words along the bottom.
  const droid = o.phone === "android";
  // (SIDEWAYS: the time's pill is drawn standing up here, so it lies flat once the screen is turned — and far enough
  //  down this edge to sit whole on the turned frame)
  const sideways = !!(o as DressOptions & { sideways?: boolean }).sideways;
  const tcy = sideways ? Math.max(tmY + tmH / 2, Math.max(tmW, even(236 * s)) / 2 + px(16)) : tmY + tmH / 2;
  const pillAt = (pw: number, ph: number): [number, number, number, number] => (sideways ? [ph, pw, r(w / 2 - ph / 2), r(tcy - pw / 2)] : [pw, ph, r((w - pw) / 2), r(tcy - ph / 2)]);
  const thumbY = droid ? shY : ctlY;
  const flipY = droid ? shY : ctlY;
  const btnD = even(64 * s), btnL = tlX, btnR = w - px(39) - btnD;
  // (chips over the picture are a dark glass — see-through — never flat grey discs)
  const GLASS: [number, number, number] = [18, 18, 20], STOP: [number, number, number] = [229, 72, 77];
  const chipW = even(236 * s), chipX = r((w - chipW) / 2), rdD = even(16 * s);
  const zc = even(70 * s);
  const ringW = even(100 * s), stopD = even(36 * s);
  // THE CHROME: every shape that does not move, drawn once onto a clear frame
  const layers: Array<[string, number, number]> = droid ? [
    // the punch-hole camera, a dark dot with a faint rim
    [one(ring(even(40 * s), Math.max(2, px(3)), [40, 40, 44])), r((w - even(40 * s)) / 2), px(8)],
    [one(disc(even(30 * s), [6, 6, 8])), r((w - even(30 * s)) / 2), px(13)],
    [one(disc(btnD, GLASS, 115)), btnL, pillY],
    [one(disc(btnD, GLASS, 115)), btnR, pillY],
    [bolt, btnL + r((btnD - boltW) / 2), pillY + r((btnD - boltH) / 2)],
    [grid, btnR + r((btnD - gridW) / 2), pillY + r((btnD - gridH) / 2)],
    ((): [string, number, number] => { const [a, b, x, y] = pillAt(chipW, tmH); return [one(pill(a, b, tmH / 2, GLASS, 150)), x, y]; })(),
    (sideways ? [one(disc(rdD, STOP, 235)), r(w / 2 - rdD / 2), r(tcy - chipW / 2 + px(22))] : [one(disc(rdD, STOP, 235)), chipX + px(22), r(tcy - rdD / 2)]) as [string, number, number],
    [one(disc(zc, GLASS, 100)), r(w / 2 - zStep - zc / 2), r(zoomY - zc / 2)],
    [one(disc(zc, GLASS, 165)), r((w - zc) / 2), r(zoomY - zc / 2)],
    [one(disc(zc, GLASS, 100)), r(w / 2 + zStep - zc / 2), r(zoomY - zc / 2)],
    // the stop: a thin white ring, a small red rounded square — no solid red disc
    [one(ring(ringW, ringT, [255, 255, 255])), r((w - ringW) / 2), r(shY - ringW / 2)],
    [one(pill(stopD, stopD, r(stopD * 0.22), STOP, 232)), r((w - stopD) / 2), r(shY - stopD / 2)],
    [one(disc(flipD, [38, 38, 40])), flipX - flipD / 2, flipY - flipD / 2],
    [flip, flipX - arcD / 2, flipY - arcD / 2],
    [one(pill(selW, selH, selH / 2, GLASS, 150)), r((w - selW) / 2), modeY - selH / 2],
    [one(disc(even(12 * s), [48, 209, 88])), r(w * 0.86), r(topH * 0.14)],
  ] : [
    // the island, a dark pill a little lighter than the band
    [one(pill(even(180 * s), even(44 * s), even(22 * s), [22, 22, 24])), r((w - even(180 * s)) / 2), px(4)],
    [one(pill(tlW, pillH, pillH / 2, GLASS, 115)), tlX, pillY],
    [one(pill(trW, pillH, pillH / 2, GLASS, 115)), trX, pillY],
    [bolt, trX + px(30), pillY + r((pillH - boltH) / 2)],
    [grid, trX + trW - px(28) - gridW, pillY + r((pillH - gridH) / 2)],
    ((): [string, number, number] => { const [a, b, x, y] = pillAt(tmW, tmH); return [one(pill(a, b, r(tmH * 0.28), STOP, 235)), x, y]; })(),
    [one(disc(zd, GLASS, 140)), r((w - zd) / 2), zoomY - zd / 2],
    [one(ring(ringD, ringT, [255, 255, 255])), r((w - ringD) / 2), shY - ringD / 2],
    [one(pill(sq, sq, r(sq * 0.22), STOP, 232)), r((w - sq) / 2), shY - sq / 2],
    [one(pill(modeW, modeH, modeH / 2, GLASS, 115)), modeX, modeY - modeH / 2],
    [one(pill(selW, selH, selH / 2, [255, 255, 255], 38)), modeX + px(7), modeY - selH / 2],
    [one(disc(flipD, [38, 38, 40])), flipX - flipD / 2, ctlY - flipD / 2],
    [flip, flipX - arcD / 2, ctlY - arcD / 2],
    // the little green light a phone shows while its camera is on
    [one(disc(even(12 * s), [48, 209, 88])), r(w * 0.766), r(topH * 0.14)],
  ];
  let chrome = `color=c=black@0:s=${w}x${h}:r=1:d=1,format=rgba[c0]`;
  layers.forEach(([src, x, y], i) => { chrome += `;${src}[l${i}];[c${i}][l${i}]overlay=x=${r(x)}:y=${r(y)}:format=auto[c${i + 1}]`; });
  chrome += `;[c${layers.length}]null[c]`;

  // THE WORDS: each placed by its middle, so a phone held sideways can draw them upright where they end up (the
  // screen is drawn upright on the turned frame; its words are drawn on the frame turned back — x = the middle's y,
  // y = the width less its x). A thin shadow keeps the small ones crisp over a bright picture.
  type Word = { f: string; str: string; size: number; cx: number; cy: number; color?: string; left?: number; top?: number; /** a running number: held at a fixed left edge (this many characters wide), so it never jiggles as its digits change */ fixed?: number };
  const counter = `%{pts\\:gmtime\\:${counterOf(o)}\\:%H\\\\\\:%M\\\\\\:%S}`;
  const wide = (str: string, size: number) => str.length * size * s * 0.56;
  const at = (str: string, size: number, left: number, cy: number, color?: string, top?: number): Word => ({ f: thin, str, size, cx: left + wide(str, size) / 2, cy, color, left, top });
  const words: Word[] = droid ? [
    { f: thin, str: counter, size: 29, cx: sideways ? w / 2 : chipX + chipW / 2 + px(12), cy: sideways ? tcy + px(12) : tcy, fixed: 8 },
    { f: thin, str: "0.5", size: 24, cx: w / 2 - zStep, cy: zoomY },
    { f: thin, str: "1x", size: 26, cx: w / 2, cy: zoomY, color: "0xFFFFFF" },
    { f: thin, str: "2", size: 24, cx: w / 2 + zStep, cy: zoomY },
    { f: thin, str: "Photo", size: 26, cx: w / 2 - px(176), cy: modeY, color: "0xC8C8CC" },
    { f: thin, str: "Video", size: 27, cx: w / 2, cy: modeY },
    { f: thin, str: "More", size: 26, cx: w / 2 + px(176), cy: modeY, color: "0xC8C8CC" },
  ] : [
    { f: thin, str: counter, size: 30, cx: w / 2, cy: tcy, fixed: 8 },
    { f: thin, str: "HD · 30", size: 28, cx: tlX + tlW / 2, cy: pillY + pillH / 2 },
    { f: thin, str: ".5", size: 26, cx: w / 2 - zStep, cy: zoomY },
    { f: thin, str: "1×", size: 27, cx: w / 2, cy: zoomY, color: "0xFFD60A" },
    { f: thin, str: "2", size: 26, cx: w / 2 + zStep, cy: zoomY },
    { f: thin, str: "VIDEO", size: 27, cx: modeX + px(7) + selW / 2, cy: modeY, color: "0xFFD60A" },
    { f: thin, str: "PHOTO", size: 27, cx: modeX + (modeW + selW) / 2 + px(3), cy: modeY },
  ];
  const crisp = `:shadowcolor=black@0.35:shadowx=${Math.max(1, px(1))}:shadowy=${Math.max(1, px(1))}`;
  const drawWord = (wd: Word) => {
    const X = sideways ? wd.cy : wd.cx, Y = sideways ? w - wd.cx : wd.cy;
    const x = !sideways && wd.left != null ? `${r(wd.left)}` : wd.fixed ? `${r(X - wd.fixed * wd.size * s * 0.24)}` : `${r(X)}-tw/2`;
    const y = !sideways && wd.top != null ? `${r(wd.top)}` : `${r(Y)}-th/2`;
    return `drawtext=fontfile='${wd.f}':text='${wd.str}':fontsize=${r(wd.size * s)}:fontcolor=${wd.color || "white"}:x=${x}:y=${y}${crisp}`;
  };
  // THE FOCUS: the yellow square a phone shows where it set its focus and light, for the first second and a half
  const fb = even(150 * s), ft = Math.max(2, px(3));
  const fAt = !sideways && o.focusAt && [o.focusAt.x, o.focusAt.y].every((n) => Number.isFinite(n) && n >= 0 && n <= 1) ? o.focusAt : null;
  const fcx = fAt ? Math.min(w - fb / 2 - px(4), Math.max(fb / 2 + px(4), w * fAt.x)) : w / 2;
  const fcy = fAt ? Math.min(topH + vh - fb / 2 - px(4), Math.max(topH + fb / 2 + px(4), topH + vh * fAt.y)) : topH + vh * 0.42;
  const focus = sideways
    ? `drawbox=x=${r(fcy - fb / 2)}:y=${r(w - fcx - fb / 2)}:w=${fb}:h=${fb}:color=0xFFD60A@0.85:t=${ft}:enable='lt(t,1.5)'`
    : `drawbox=x=${r(fcx - fb / 2)}:y=${r(fcy - fb / 2)}:w=${fb}:h=${fb}:color=0xFFD60A@0.85:t=${ft}:enable='lt(t,1.5)'`;
  const drawn = [...words.map(drawWord), focus].join(",");
  // (sideways: the screen is turned the right way up to have its words drawn, then turned back to be held)
  const texts = sideways ? `transpose=cclock,${drawn},transpose=clock` : drawn;
  const TH = thD / 2;
  const held = !!o.held && h / w >= 1.6;
  const filter = [
    `[0:v]split=${held ? 3 : 2}[pic][shot]${held ? "[wide]" : ""}`,
    // the picture: a hand holds it; clean and a little crisp ("crystal clear"); between the two bands
    `[pic]${hand},unsharp=5:5:0.45:5:5:0,eq=contrast=1.03:saturation=1.05,crop=${w}:${vh}:0:${cy},pad=${w}:${h}:0:${topH}:black,format=rgba[base]`,
    // the last shot's thumbnail: this take's own first frame, in a circle
    `[shot]select='eq(n,0)',scale=${thD}:${thD}:force_original_aspect_ratio=increase,crop=${thD}:${thD},format=rgba,geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='${droid ? `255*clip(${TH}-hypot(X-${TH}+0.5,Y-${TH}+0.5),0,1)` : `255*clip(${r(thD * 0.16)}-hypot(max(abs(X-${TH}+0.5)-${TH - r(thD * 0.16)},0),max(abs(Y-${TH}+0.5)-${TH - r(thD * 0.16)},0)),0,1)`}',loop=loop=-1:size=1:start=0,setpts=N/FRAME_RATE/TB[thumb]`,
    `[base][1:v]overlay=0:0:format=auto[a1]`,
    `[a1][thumb]overlay=x=${thX - TH}:y=${thumbY - TH}:shortest=1:format=auto[a2]`,
    ...(held ? heldGraph(w, h, texts, sideways) : [`[a2]${texts},format=yuv420p[v]`]),
  ].join(";");
  return { chrome, filter, audio: null, ...(held ? { extra: [o.held as string] } : {}) };
}

/** THE VHS TAPE (round 3, 2026-12-13 — "a tape someone shouldn't have"): a camcorder's take as it plays back years later
 *  off a worn tape — not a filter over a clean picture but the tape's own picture:
 *    the picture   cut to 4:3, brought DOWN to the tape's own 352 x 240 lines and back up, line-doubled (the interlaced
 *                  feel), the colour carried at a quarter of that (yuv411) and smeared sideways, blacks lifted, the
 *                  highlights blooming, uneven black edges either side;
 *    the faults    the head-switch band at the foot, a tracking tear drifting down now and then, line jitter, dropouts,
 *                  chroma noise — and the picture ROLLS once at the scare beat;
 *    the screen    the VCR's own block letters — PLAY with its triangle for the first seconds, SP, the tape counter and
 *                  the camcorder's date in the tape's year — drawn at the tape's size BEFORE all of it, so they smear too
 *    the sound     mono, band-limited, wow and flutter, hiss, a head-switch tick at the start, a thump at the roll.
 *  "chewed" is a tape the machine has eaten once: more dropouts, a wider tear, more jitter, less colour. */
export const VHS_LINES = { w: 352, h: 240 } as const;
/** The tape's picture is never written bigger than this many lines: its own 240, line-doubled (more is only a bigger file
 *  to encode — and a 480-line picture is exactly two of the tape's lines to each of its own, no second scaler). */
export const VHS_OUT_LINES = 480;
export const vhsOut = (w: number, h: number): { w: number; h: number } => { const k = Math.min(1, VHS_OUT_LINES / Math.min(w, h)); return { w: even(w * k), h: even(h * k) }; };
/** …and it is encoded fast: a soft, noisy 240-line picture gains nothing from a slower preset. */
export const VHS_PRESET = "veryfast";
/** A sound's every sample made a real number between -1 and 1 (a NaN or an infinity becomes silence) — after vibrato. */
export const VHS_SANE = "aeval=exprs='if(isnan(val(0))+isinf(val(0)),0,clip(val(0),-1,1))'";
export const VHS_YEARS = [1986, 1991, 1997] as const;
export const VHS_YEAR_DEFAULT = 1991;
export const vhsYearOf = (v: unknown): number => { const n = Math.round(Number(v)); return (VHS_YEARS as readonly number[]).includes(n) ? n : VHS_YEAR_DEFAULT; };
export const tapeWearOf = (v: unknown): TapeWear => (String(v ?? "").trim().toLowerCase() === "chewed" ? "chewed" : "worn");
/** The scare beat the picture rolls at: a little past the middle of the take. */
export const vhsBeat = (seconds?: number): number => Math.round(Math.max(3, (Number(seconds) || 10) * 0.58) * 10) / 10;
/** THE PLAIN TAPE (2026-12-13, kept from before the rebuild): the first Creepy VHS dress — 4:3, soft, colour bleeding,
 *  a tracking band, PLAY and the counter. Short and plain, every filter in it long proven on the server; it is what a tape
 *  falls back to when the full tape (vhsDress) does not render, so a "Creepy VHS" is never delivered as a clean HD clip. */
function vhsPlainDress(o: DressOptions, w0: number, h0: number): Dress {
  // (CHEAP too, 2026-12-13: it is the fallback, and a fallback that crawls is no fallback — written at the tape's
  //  VHS_OUT size, its hand held at the tape's own few lines, encoded fast)
  const { w, h } = vhsOut(w0, h0);
  const u = w / 1080;
  // CREEPY VHS (the owner, 2026-12-12: "an off-putting tape … a tape someone shouldn't have"). A camcorder's take,
  // played back years later off a worn tape: the picture cut to 4:3 in the middle of the frame (black either side),
  // low resolution, the colour bleeding sideways out of everything, crushed and a little too warm, a tracking band
  // rolling slowly down the picture and a thinner one now and then, PLAY in the corner for the first seconds and the
  // tape's counter running under it. Held like a camcorder.
  const mono = filterPath(o.fontMono || o.font);
  const cw = even(Math.min(w, (h * 4) / 3)), ch = even(Math.min(h, (cw * 3) / 4));
  const lo = even(cw / 2.6), loH = even((lo * 3) / 4);
  const hand = handheld(lo, loH, o.shake ?? 1.7, { cheap: true });                                 // the tape's own resolution, before it is shown big
  const fs4 = r(0.05 * ch), m = r(0.045 * ch), edge = Math.max(2, r(fs4 / 12));
  const face = `fontfile='${mono}':fontcolor=white@0.92:shadowcolor=black@0.7:shadowx=${edge}:shadowy=${edge}`;
  const look = [
    // 4:3 out of the middle, straight down to the tape's own few lines — the hand held there — and back up
    `crop='min(iw\\,ih*4/3)':'min(ih\\,iw*3/4)'`,
    `scale=${lo}:${loH}:flags=bilinear`, hand, `scale=${cw}:${ch}:flags=bilinear`,
    // the colour bleeds out sideways; crushed, warm, a little washed
    `chromashift=cbh=${r(7 * u)}:crh=${-r(5 * u)}:cbv=${r(1 * u)}`,
    "eq=contrast=1.12:saturation=1.18:gamma=0.92:brightness=-0.02",
    "colorbalance=rs=0.05:bs=-0.04:rh=0.04",
    "noise=alls=18:allf=t",
    // THE TRACKING BAND: a pale smear rolling down the picture every few seconds, and a thin line chasing it
    `drawbox=x=0:y='mod(t*${r(ch / 6)},${ch + 60})-30':w=iw:h=${Math.max(6, r(ch * 0.035))}:color=white@0.22:t=fill`,
    `drawbox=x=0:y='mod(t*${r(ch / 6)}+${r(ch * 0.07)},${ch + 60})-30':w=iw:h=${Math.max(2, r(ch * 0.006))}:color=white@0.32:t=fill`,
    "vignette=PI/4.2",
    // the tape's marks: PLAY for the first four seconds; the counter always
    `drawtext=${face}:fontsize=${fs4}:x=${m}:y=${m}:expansion=none:text='PLAY':enable='lt(t,4)'`,
    `drawtext=${face}:fontsize=${r(fs4 * 0.9)}:x=${m}:y=h-th-${m}:text='SP %{pts\\:gmtime\\:${counterOf(o)}\\:%H\\\\\\:%M\\\\\\:%S}'`,
    // black either side, back to the frame's own size
    `pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2:black`,
  ].join(",");
  return {
    filter: `[0:v]${look},format=yuv420p[v]`,
    // a worn tape's sound: no bass, no air, a little squeezed
    audio: "highpass=f=150,lowpass=f=5200,acompressor=threshold=-20dB:ratio=3.5:attack=8:release=160",
    preset: VHS_PRESET, size: { w, h },
  };
}

function vhsDress(o: DressOptions, w: number, h: number): Dress {
  // (CHEAP, 2026-12-13 — the first build did its heavy work at 704 x 480 and its hand at the frame's full size, then
  //  encoded 1080p: minutes a take on the server's shared CPU. Now EVERYTHING is done at the tape's own 352 x 240 —
  //  the hand, the bloom, the letters, the faults, the roll — and the picture is brought up ONCE at the end, to at most
  //  720 lines (the tape has 240: more is only a bigger file to encode). VHS_OUT, VHS_PRESET.)
  const mono = filterPath(o.fontMono || o.font);
  const chewed = o.tape?.wear === "chewed", year = vhsYearOf(o.tape?.year);
  const LW = VHS_LINES.w, LH = VHS_LINES.h;
  const out = vhsOut(w, h);
  const W = out.w, H = out.h;
  const cw = even(Math.min(W, (H * 4) / 3)), ch = even(Math.min(H, (cw * 3) / 4));
  const T = vhsBeat(o.seconds), secs = Math.max(4, Math.ceil(Number(o.seconds) || 15) + 1);
  // the camcorder's date, in the tape's year (its month and day the take's own, when it has them)
  const md = /^([A-Z]{3})\s+(\d{1,2})/.exec(String(o.stamp?.date || "").toUpperCase());
  const date = `${md ? md[1] : "OCT"} ${md ? md[2] : "14"} ${year}`;
  const time = String(o.stamp?.time || "9:41 PM").replace(/\\/g, "").replace(/:/g, "\\:");
  const F = `fontfile='${mono}':fontsize=13:fontcolor=white`;
  const osd = [
    `drawtext=${F}:x=18:y=14:expansion=none:text='PLAY':enable='lt(t,4)'`,
    ...[0, 1, 2, 3, 4].map((i) => `drawbox=x=${58 + i * 2}:y=${15 + i}:w=2:h=${11 - i * 2}:color=white:t=fill:enable='lt(t,4)'`),
    `drawtext=${F}:x=${LW - 40}:y=14:expansion=none:text='SP'`,
    `drawtext=${F}:x=18:y=${LH - 30}:text='%{pts\\:gmtime\\:${counterOf(o)}\\:%H\\\\\\:%M\\\\\\:%S}'`,
    `drawtext=${F}:x=${LW - 104}:y=${LH - 44}:expansion=none:text='${time}'`,
    `drawtext=${F}:x=${LW - 104}:y=${LH - 30}:expansion=none:text='${date}'`,
  ].join(",");
  const band = chewed ? 22 : 12, hs = 6, drop = chewed ? 16 : 6, jit = chewed ? 3 : 2;
  // the tear drifts down the picture and is gone a third of the time
  const trackY = `min(max(mod(t*${chewed ? 31 : 22}\\,${LH + 140})-70\\,0)\\,${LH - band})`;
  const trackOn = `between(mod(t*${chewed ? 31 : 22}\\,${LH + 140})\\,70\\,${LH + 70})`;
  // a dropout: a thin white streak, somewhere new on the few frames it shows (overlay's x and y move every frame)
  const dropOn = `lt(mod(floor(t*30)*37\\,100)\\,${drop})`;
  const C = (...a: string[]) => a.join(",");
  // the hand, at the tape's size (its shake in the tape's pixels — the same movement, a fraction of the work)
  const hand = handheld(LW, LH, o.shake ?? 1.7, { cheap: true });
  const filter = [
    // straight down to the tape: 4:3 out of the middle, to 352 x 240, at once — nothing is ever done at the frame's size
    `[0:v]crop='min(iw\\,ih*4/3)':'min(ih\\,iw*3/4)',scale=${LW}:${LH}:flags=bilinear,${hand},curves=all='0/0.07 0.5/0.52 1/0.93',format=gbrp,split[m][hl]`,
    // the highlights bloom (a small blur, at the tape's size)
    `[hl]curves=all='0/0 0.72/0 1/1',gblur=sigma=4[hg]`,
    C(`[m][hg]blend=all_mode=screen:all_opacity=0.55,format=yuv444p`, osd,
      `format=yuv411p,format=yuv444p,chromashift=cbh=2:crh=-1`, `eq=saturation=${chewed ? 0.85 : 1.12}:contrast=1.04`, "colorbalance=rs=0.04:bs=-0.03",
      `noise=c0s=7:c1s=${chewed ? 30 : 22}:c2s=${chewed ? 30 : 22}:allf=t,split=3[p][tk][hd]`),
    // the tracking tear: a strip of the picture slipped sideways, grey and snowy
    `[tk]crop=${LW}:${band}:0:'${trackY}',crop=${LW - 12}:${band}:0:0,pad=${LW}:${band}:12:0:color=0x8a8a8a,eq=brightness=0.1:saturation=0.3,noise=c0s=60:c1s=8:c2s=8:allf=t[tkb]`,
    // the head-switch band at the foot: its few lines pulled sideways, always
    `[hd]crop=${LW}:${hs}:0:${LH - hs},crop=${LW - 9}:${hs}:0:0,pad=${LW}:${hs}:9:0:color=0x707070,noise=alls=50:allf=t[hdb]`,
    `color=white@0.85:s=${chewed ? 56 : 40}x1,format=yuva444p[dw]`,
    `[p][tkb]overlay=0:'${trackY}':eval=frame:enable='${trackOn}'[p1]`,
    `[p1][hdb]overlay=0:${LH - hs}[p2]`,
    `[p2][dw]overlay=x='mod(floor(t*30)*71\\,${LW - 40})':y='mod(floor(t*30)*131\\,${LH})':eval=frame:shortest=1:enable='${dropOn}'[p3]`,
    C(// line jitter: the whole picture steps a pixel or two sideways now and then
      `[p3]pad=${LW + 2 * jit}:${LH}:${jit}:0,crop=${LW}:${LH}:'${jit}+${jit}*eq(mod(floor(t*30)*7\\,11)\\,0)-${jit}*eq(mod(floor(t*30)*5\\,13)\\,0)':0`,
      // the roll at the scare beat: the frame slips down once through its black bar (the picture over itself — no
      // second source, so no second frame rate)
      `split[ra][rb]`),
    C(`[ra]pad=${LW}:${LH + 10}:0:0:black[rp]`),
    C(`[rp][rb]vstack=inputs=2,crop=${LW}:${LH}:0:'if(between(t\\,${T}\\,${T + 0.7})\\,(t-${T})/0.7*${LH + 10}\\,0)'`,
      "vignette=PI/4.4",
      // up ONCE: line-doubled, a faint line between every two, then to the picture's size with a cheap scaler
      ...(ch === LH * 2 ? [`scale=${cw}:${LH}:flags=bilinear`, `scale=${cw}:${ch}:flags=neighbor`, `drawgrid=w=iw:h=2:t=1:c=black@0.12`]
        : [`scale=${LW * 2}:${LH * 2}:flags=neighbor`, `drawgrid=w=iw:h=2:t=1:c=black@0.12`, `scale=${cw}:${ch}:flags=bilinear`]),
      // black either side, its edges never straight
      `pad=${W}:${H}:(ow-iw)/2+${r(W * 0.004)}:(oh-ih)/2:black`,
      `drawbox=x=${r((W - cw) / 2 + W * 0.004 - 2)}:y=0:w=4:h=ih:color=black@0.7:t=fill`,
      `drawbox=x=${r((W + cw) / 2 + W * 0.004 - 3)}:y=0:w=4:h=ih:color=black@0.7:t=fill`,
      `format=yuv420p[v]`),
    // the sound: a worn tape's — mono, no bass, no air, wow and flutter, hiss, a tick, a thump at the roll
    // (THE LIVE FAILURE, 2026-12-13 — "The Hallway Watcher" shipped raw: ffmpeg's vibrato now and then starts from an
    //  uninitialised delay line and hands out NaN — the AAC encoder refuses it, "Input contains (near) NaN/+-Inf", and the
    //  whole dress fails at random, 4 runs in 10 here. Every sample after it is made a real number in -1…1: VHS_SANE)
    `[0:a]aformat=channel_layouts=mono,highpass=f=110,lowpass=f=4300,vibrato=f=0.6:d=0.12,vibrato=f=9:d=0.03,${VHS_SANE},volume=0.9[sa]`,
    `anoisesrc=color=pink:amplitude=0.035:duration=${secs},highpass=f=1200,lowpass=f=7000[hiss]`,
    `aevalsrc=exprs='0.5*sin(2*PI*2600*t)*between(t\\,0.30\\,0.315)+0.9*sin(2*PI*52*(t-${T}))*exp(-(t-${T})*8)*gte(t\\,${T})':duration=${secs}[fx]`,
    `[sa][hiss][fx]amix=inputs=3:duration=first:normalize=0,aformat=channel_layouts=stereo[a]`,
  ].join(";");
  return { filter, audio: null, audioInGraph: true, preset: VHS_PRESET, size: out };
}

/** A HELD PHONE'S HAND, as a form or a job sends it: one of HAND_TONES — else undefined (the screen fills the frame). */
export function handToneOf(v: unknown): HandTone | undefined {
  const k = String(v ?? "").trim().toLowerCase();
  return (HAND_TONES as readonly string[]).includes(k) ? (k as HandTone) : undefined;
}
/** The swatch each tone is picked by (the page's four dots). */
export const HAND_SWATCH: Record<HandTone, string> = { light: "#EBC3A4", tan: "#C38E62", brown: "#8A5536", deep: "#4B2E21" };
/** What a job carries for it: `takeHand`, the tone — only on the phone (no other camera is held this way). */
export function heldJob(camera: unknown, hand: unknown): { takeHand?: HandTone } {
  const tone = camera === "phone" ? handToneOf(hand) : undefined;
  return tone ? { takeHand: tone } : {};
}

/** The counter's head start, in whole seconds (0 unless given, never negative, at most a day). */
export const counterOf = (o: { counter?: number }): number => Math.max(0, Math.min(86_399, Math.round(Number(o.counter) || 0)));

/** THE DATE AND TIME ON THE CAMERA (the owner, 2026-12-12: "date timestamp if there is one needs pre selected by the
 *  person in the setup"): the cameras that PRINT one — the house camera (and its doorbell), the body cam's corner
 *  and the camcorder's stamp. The phone, POV, the bare hand and the VHS tape (only its counter) print none. */
export const PRINTS_DATE: readonly CameraLook[] = ["house", "bodycam", "camcorder"];
export const printsDate = (camera: unknown): boolean => (PRINTS_DATE as readonly unknown[]).includes(camera);
/** A date as the page's date box sends it, "YYYY-MM-DD" — a real day between 1980 and 2099 — else undefined. */
export function camDateOf(v: unknown): string | undefined {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(v ?? "").trim());
  if (!m) return undefined;
  const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
  if (y < 1980 || y > 2099) return undefined;
  const t = new Date(Date.UTC(y, mo - 1, d));
  return t.getUTCMonth() === mo - 1 && t.getUTCDate() === d ? m[0] : undefined;
}
/** A time as the page's time box sends it, "HH:MM" (24-hour), as seconds after midnight — else undefined. */
export function camTimeOf(v: unknown): number | undefined {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(String(v ?? "").trim());
  return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 : undefined;
}
/** What a job carries for it: `takeDate` / `takeTime`, each only when it is clean, and only on a camera that prints one. */
export function camWhenJob(camera: unknown, date: unknown, time: unknown): { takeDate?: string; takeTime?: string } {
  if (!printsDate(camera)) return {};
  const d = camDateOf(date), t = camTimeOf(time);
  return { ...(d ? { takeDate: d } : {}), ...(t != null ? { takeTime: String(time).trim() } : {}) };
}
const dayNumber = (date: string): number => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(date); return m ? Math.round(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) / 86_400_000) : 0; };
/** THE CLOCKS, AS CHOSEN: the date picked is the FIRST moment's date, the time picked its start (its seconds kept — a
 *  camera never starts on the minute); every later moment keeps its own distance from the first (a film is one event,
 *  minutes apart: they print the same date unless the night runs past midnight). Either may be missing or unclean —
 *  then that part stays as the clocks had it. */
export function chosenClocks(clocks: readonly HouseClock[], date: unknown, time: unknown): HouseClock[] {
  const d = camDateOf(date), t = camTimeOf(time);
  if (!clocks.length || (d == null && t == null)) return [...clocks];
  const abs = clocks.map((c) => dayNumber(c.date) * 86_400 + Math.max(0, c.start));
  const first = (d ? dayNumber(d) : dayNumber(clocks[0].date)) * 86_400 + (t != null ? t + (Math.round(Math.max(0, clocks[0].start)) % 60) : Math.max(0, clocks[0].start));
  return clocks.map((_, i) => {
    const a = first + (abs[i] - abs[0]), day = Math.floor(a / 86_400), on = new Date(day * 86_400_000);
    return { date: camDate(on.getUTCFullYear(), on.getUTCMonth() + 1, on.getUTCDate()), start: a - day * 86_400 };
  });
}
/** THE COUNTERS ACROSS A FILM: each moment's head start — the seconds of the moments before it. */
/** ONE RECORDING, ONE CLOCK (2026-12-13 — the owner, of a birthday film whose corner went 12:20 → 12:23 → 12:27:
 *  "that reads as several videos jumbled together"): a moment on the SAME night as the one before it (its card within
 *  six hours of it) is the same unbroken recording — its clock starts where the one before stopped, seconds[i - 1]
 *  later, never minutes. A card that names another night or day keeps its own date and time (a doorbell's "she's
 *  back" a night later is a new recording, and says so). */
export function straightClocks(clocks: readonly HouseClock[], seconds: readonly number[]): HouseClock[] {
  const out: HouseClock[] = [];
  clocks.forEach((c, i) => {
    const prev = out[i - 1], was = clocks[i - 1];
    if (!prev || !was) { out.push(c); return; }
    const gap = (dayNumber(c.date) - dayNumber(was.date)) * 86_400 + (c.start - was.start);
    // (a card a little BEFORE the one before is the same night too: one recording only runs forward)
    if (Math.abs(gap) > 6 * 3600) { out.push(c); return; }
    const a = dayNumber(prev.date) * 86_400 + prev.start + Math.max(0, Number(seconds[i - 1]) || 0);
    const day = Math.floor(a / 86_400), on = new Date(day * 86_400_000);
    out.push({ date: camDate(on.getUTCFullYear(), on.getUTCMonth() + 1, on.getUTCDate()), start: a - day * 86_400 });
  });
  return out;
}
export const footageCounters = (seconds: readonly number[]): number[] => seconds.map((_, i) => seconds.slice(0, i).reduce((n, s) => n + Math.max(0, Number(s) || 0), 0));

/** Every filter a graph names, once each, in order (2026-12-13 — the server probe, /web/lab/ffmpeg, checks each against
 *  the server's own `ffmpeg -filters`): the name before the first "=" of every link, labels and quoted text skipped. */
export function filtersIn(graph: string): string[] {
  const names: string[] = [];
  for (const chain of String(graph || "").split(";")) {
    let q = false, cur = "";
    const parts: string[] = [];
    for (const c of chain.replace(/\[[^\]]*\]/g, "")) {
      if (c === "'") q = !q;
      if (c === "," && !q) { parts.push(cur); cur = ""; } else cur += c;
    }
    parts.push(cur);
    for (const p of parts) { const n = p.split("=")[0].trim(); if (/^[a-z0-9_]+$/.test(n) && !names.includes(n)) names.push(n); }
  }
  return names;
}
