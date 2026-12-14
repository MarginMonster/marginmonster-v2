/* THE SCARY METER AND THE JUMPSCARE (2026-12-13 — the owner: "We need a Scary meter on these, and or Jumpscare toggle.
 * Where the creature speeds towards camera and inhuman rate").
 *
 * ONE control on every "More horror" maker — phone, camcorder, house camera, doorbell, VHS and POV — the same look and the
 * same words everywhere (the design is the coordinator's, not his words):
 *   the meter      three stops: Uneasy (wrong details only, the figure far and still, nothing sudden) · Scary (the default:
 *                  what the makers did before) · Terrifying (closer, moves wrong, a hard sound);
 *   the jumpscare  off unless switched on (or the idea's own words ask for one), at any stop: in the LAST 2–3 seconds the
 *                  cast figure rushes the camera at an inhuman rate — the whole distance in well under a second, from
 *                  where it already is — and fills the frame to the end; a fixed camera stays bolted, a held one jerks
 *                  back. A hard sting in the mix at the rush.
 * What always holds: the figure is the cast one (never invented); with children in the picture the rush goes at the
 * CAMERA only, nobody touched; the signature look held through it; one take, no cuts. Both ride as FIELDS — the writer,
 * the still and the take are told them — never left to the idea's words. Pure: no calls. */

export type FearLevel = "uneasy" | "scary" | "terrifying";
export const FEAR_LEVELS: readonly FearLevel[] = ["uneasy", "scary", "terrifying"];
export const FEAR_DEFAULT: FearLevel = "scary";
/** what each stop is called on the page (ui-i18n-dict.ts has each in five languages) */
export const FEAR_NAMES: Readonly<Record<FearLevel, string>> = { uneasy: "Uneasy", scary: "Scary", terrifying: "Terrifying" };
export type Fear = { level: FearLevel; jump: boolean };

/** a stop as a page or a record sent it — an old POV meter's 1–5 too (1–2 uneasy, 3 scary, 4–5 terrifying) */
export function fearLevelOf(v: unknown): FearLevel {
  const s = String(v ?? "").trim().toLowerCase();
  if ((FEAR_LEVELS as readonly string[]).includes(s)) return s as FearLevel;
  const n = Math.round(Number(s));
  if (s && Number.isFinite(n)) return n <= 2 ? "uneasy" : n >= 4 ? "terrifying" : "scary";
  return FEAR_DEFAULT;
}
/** the idea's own words asking for a jumpscare */
export const JUMP_WORDS = /\bjump[\s-]?scares?\b|\b(?:rushes|lunges|charges|sprints|races|darts|bolts|launches) (?:at|toward|towards|straight at|right at|into) (?:the )?(?:camera|lens|screen|us|you|viewer)\b/i;
const on = (v: unknown) => v === true || v === "1" || v === "on" || v === "true";
/** the meter and the switch, from a form or a record: the switch is on when asked, or when the idea's words ask for one */
export function fearOf(level: unknown, jump: unknown, idea = ""): Fear {
  return { level: fearLevelOf(level), jump: on(jump) || JUMP_WORDS.test(String(idea || "")) };
}
/** the cameras the control is on */
export const FEAR_CAMS: readonly string[] = ["phone", "camcorder", "house", "vhs", "pov"];
/** a camera nobody holds (its frame stays bolted through the rush) */
export const fixedCam = (camera: string): boolean => camera === "house";

/** WHAT THE WRITERS ARE TOLD of each stop */
const FEAR_WRITER: Readonly<Record<FearLevel, string>> = {
  uneasy: "HOW SCARY: UNEASY — only WRONG DETAILS. The figure stays far off and still; nothing sudden, nothing rushes, no loud sound. Something is simply wrong.",
  scary: "HOW SCARY: SCARY — the figure is there and wrong, and the one turn of the take lands plainly.",
  terrifying: "HOW SCARY: TERRIFYING — the figure is CLOSER than is comfortable and moves WRONG (too smooth, too fast, a joint bending the wrong way, a head turning too far); one hard, sudden sound at the turn.",
};
/** …and the jumpscare, for the writer */
export const JUMP_WRITER = "THE JUMPSCARE IS ON: the LAST 2–3 SECONDS are the rush — the cast figure, from exactly where it already is, comes straight at the camera at an inhuman speed and fills the frame to the end. Write the line so it ends on that rush. Nobody is grabbed or touched; with children there it goes at the camera only. The one filming may shout or swear once at it — the only place a shout is right.";
export const fearWriterLines = (f: Fear): string[] => [FEAR_WRITER[f.level], ...(f.jump ? [JUMP_WRITER] : [])];

/** WHAT THE TAKE IS TOLD of each stop (short: the engine's direction is near its limit) */
export const FEAR_TAKE: Readonly<Record<FearLevel, string>> = {
  uneasy: "Quiet and wrong: the figure keeps its distance and stays still; nothing sudden.",
  scary: "",
  terrifying: "The figure moves WRONG — too smooth, too fast, the head turning too far.",
};

/** THE RUSH ON THE TAKE'S CLOCK: where it starts (2 s before the end), how long it takes, and the line that says it.
 *  (2026-12-13, house "The Back Door (2)": at the table at 18.75 s, a blur at 19.0, a face against a plain wall at 19.25 —
 *  a TELEPORT that read as a cut. The crossing is SEEN now, 0.8 s of it, in the same bolted frame, and the face holds ~1 s.) */
export const JUMP_RUSH_S = 0.8;
/** how long before a hand-held take's end its rush starts */
export const JUMP_HAND_LEAD_S = 2.5;
/* ---- HOW IT COMES — NEVER A RUN (2026-12-14, the owner: "Jump scares need to be extreme, not just them running at the camera.
 *  Extreme, fast, and appear as anomaly movement (like a real demon)"). Still the cast member, still one shot, the same room:
 *  a PERSON who moves wrong. An upright figure comes in sudden jerks, the head level and locked on the lens; a bent one,
 *  at the top of the meter, drops and scuttles. A small wrong thing comes first, ~0.7 s before. ---- */
export type JumpStyle = "jerk" | "crawl";
const BENT = /\b(?:bent|stoop\w*|hunch\w*|crooked|twisted|contorted|folded|crawl\w*|all fours)\b/i;
export const jumpStyle = (level: FearLevel, look = ""): JumpStyle => (level === "terrifying" && BENT.test(look) ? "crawl" : "jerk");
export const JUMP_MOVES: Readonly<Record<JumpStyle, string>> = {
  jerk: "does NOT run: head dead level, locked on the lens, the body lurching at it in sudden jerks, each one far closer, limbs snapping into place a beat late, elbows at wrong angles",
  crawl: "does NOT run: drops onto all fours, spine arched backward, joints bending the wrong way, scuttling at it impossibly fast, head twisted up to keep the lens in view",
};
/** the small wrong thing before it goes, this long before the rush */
export const JUMP_TELL_S = 0.7;
export function jumpClock(seconds: number, o: { camera: string; who?: string; kids?: boolean; style?: JumpStyle; /** what makes them wrong, held up close (2026-12-13, "The Hallway Light (5)": at 8.5–10 s the face filling the frame had ordinary eyes and no smile) */ look?: string }): { at: number; hit: number; line: string } {
  const secs = Math.max(6, Math.min(60, Math.round(seconds)));
  // (a HAND-HELD rush starts half a second earlier — 2026-12-14, phone "End of the Hallway": the rush down the hall took 8.0 →
  //  9.5 s and the face filled the frame for the last half second only; a fixed camera's crosses a room, 2 s is enough)
  const at = Math.max(3, secs - (fixedCam(o.camera) ? 2 : JUMP_HAND_LEAD_S)), hit = Math.round((at + JUMP_RUSH_S) * 10) / 10;
  const who = String(o.who || "the figure").trim() || "the figure";
  const tell = Math.round((at - JUMP_TELL_S) * 10) / 10;
  const cam = fixedCam(o.camera)
    ? "the camera stays bolted, the frame never moves"
    : o.camera === "pov" ? "the view jerks back" : "the camera jerks back in the hand, no cut";
  return {
    at, hit,
    // (ACTION FIRST, then what comes before it — 2026-12-14, the owner: short, the action first)
    line: `THE JUMPSCARE at ${at} seconds: ${who} ${JUMP_MOVES[o.kids ? "jerk" : o.style ?? "jerk"]}, from where they are, in this same frame, the same room behind — never a cut, never just appearing at the lens; ${hit} to ${secs} seconds their WHOLE FACE FILLS THE FRAME, forehead to chin, both eyes, never closer, held, readable, never blown white${o.look ? `; up close still ${o.look}${/\b(?:open mouth|mouth (?:open|wide|hangs)|jaw (?:always )?hang\w*|teeth|fangs?)\b/i.test(o.look) ? "" : ", mouth closed"}` : ""}; ${cam}. Before it: 0 to ${tell} seconds exactly as written, every action done plainly, where they stand and the way they face held; at ${tell} seconds DEAD still, and the head snaps to the other side.${o.kids ? " Only at the camera — nobody else is touched." : ""}${o.look ? "" : " The same look through the rush."}`,
  };
}

/** THE FACE FILLS THE FRAME, NEVER ONE PART OF IT (2026-12-13, house "Back Door, 1:12 AM": the writer's "his ashen grey face
 *  and small round dark-O mouth filling the frame" was taken literally — the last 2 s were lips and teeth, no eyes, no face).
 *  "<his/her> … <mouth|eyes|teeth…> filling the frame" is said as the whole face filling it, the feature plain on it. */
const PART_FILLS = /\b(his|her|their|its)\s+((?:[\w'-]+,?\s+){0,8}?)(mouth|eyes?|teeth|lips|jaw|grin|smile|maw)\s+(fill(?:s|ing)?)\s+the\s+(?:frame|screen|lens|shot|picture)\b/gi;
export const faceFillsFrame = (s: string): string => String(s ?? "").replace(PART_FILLS, (_m, p: string, mid: string, part: string, fill: string) => `${p} whole face ${/ing$/i.test(fill) ? "filling" : "fills"} the frame — forehead to chin, both eyes in view — ${p.toLowerCase()} ${mid}${part} plain on it`);

/** A JUMPSCARE'S RUSH IS NOT A CUT (2026-12-13, house "Back Door, 1:12 AM": the kitchen camera rolled TWICE, both ok — a
 *  13.6-minute wait. The rush — a whip round, a lunge that fills the frame — reads as a scene change to the cut finder, and
 *  a cut rolls again). Changes from RUSH_CUT_LEAD seconds before the rush's clock on are the rush's own, never a cut. */
export const RUSH_CUT_LEAD = 1.5;
export function cutsBeforeRush(cuts: readonly number[], seconds: number, o: { jump?: boolean; camera: string }): number[] {
  if (!o.jump) return [...cuts];
  const from = jumpClock(seconds, { camera: o.camera }).at - RUSH_CUT_LEAD;
  return cuts.filter((c) => c < from);
}

/** WHERE THE RUSH REALLY STARTS (2026-12-13, house "The Back Door": the sting by the clock peaked ~1.5 s before the visible
 *  rush). The last seconds' frame-to-frame change (ffmpeg's scene score), read for the first frame where it jumps: at
 *  least a fifth of the biggest change and 0.015, with two of three frames from there over it. null: no clear rush. */
export function rushOnset(scores: ReadonlyArray<readonly [number, number]>): number | null {
  if (scores.length < 4) return null;
  const max = Math.max(...scores.map((s) => s[1]));
  if (!(max >= 0.03)) return null;
  const thr = Math.max(0.015, 0.2 * max);
  for (let i = 0; i + 2 < scores.length; i++) {
    if (scores[i][1] >= thr && [0, 1, 2].filter((k) => scores[i + k][1] >= thr).length >= 2) return Math.round(scores[i][0] * 100) / 100;
  }
  return null;
}
/** ffmpeg's metadata print ("frame:… pts_time:12.3" / "lavfi.scene_score=0.02"), `from` added back to each time */
export function sceneScoresOf(text: string, from = 0): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  let t: number | null = null;
  for (const line of String(text).split(/\r?\n/)) {
    const pt = /pts_time:([\d.]+)/.exec(line);
    if (pt) { t = Number(pt[1]) + from; continue; }
    const sc = /lavfi\.scene_score=([\d.]+)/.exec(line);
    if (sc && t != null) { out.push([Math.round(t * 1000) / 1000, Number(sc[1])]); t = null; }
  }
  return out;
}
/** WHERE THE STING GOES, from the clip's first big change and the clock (2026-12-14, phone "End of the Hallway": the change
 *  read at 9.25 s was the FACE ARRIVING — the run down the hall began at 8.0, where the clock said, and barely changes a frame).
 *  A change at or before the clock is the rush: there. One after it is its end: the run began about RUSH_RUN_S before it —
 *  never before the clock. */
export const RUSH_RUN_S = 1;
export const stingPlace = (onset: number | null, clockAt: number): number => (onset == null ? clockAt : onset <= clockAt ? onset : Math.round(Math.max(clockAt, onset - RUSH_RUN_S) * 100) / 100);
/** the sting goes where the clip's own rush starts — within its last four seconds — else where the clock said */
export const RUSH_LOOK_S = 4;

/** THE STING at the rush: LOW ONLY — a 48 Hz boom and a slam of noise with everything above 700 Hz taken out, mixed under
 *  the take's own sound, the mix held about -2 dB. An ffmpeg audio source, delayed to the second it lands.
 *  (2026-12-14, the owner on the mocks: "no screech thats ass. foreal ass" — the rising screech is gone, and the noise
 *  burst's top end with it: nothing shrill anywhere in it; "the thud is bussin" — a second thud where the face lands:
 *  jump-rework.ts → jumpThud) */
export const STING_LIMIT = 0.79;
export const stingSource = (at: number): string => {
  const ms = Math.max(0, Math.round(at * 1000));
  return `aevalsrc='0.8*exp(-2.2*t)*sin(2*PI*48*t)+0.9*(random(0)*2-1)*exp(-7*t)':s=48000:d=1.6,lowpass=f=700,lowpass=f=700,aformat=sample_fmts=fltp:channel_layouts=stereo,adelay=${ms}|${ms}`;
};
/* ---- THE STING, MEASURED WHERE IT LANDS (2026-12-13, phone "The Hallway Light (6)": per-second peaks -17.7 / -14.2 / -12.4 dB
 *  over the rush, and NO sting in the file at all — its 52 Hz hit absent, the low band at -66 dB where a mixed sting reads
 *  ~-18). The finished take is read at its sting: the low band and the peak; under STING_HEARD_LOW_DB it was lost on the
 *  way, and is mixed in again. ---- */
export const STING_HEARD_LOW_DB = -35;
/** the window read: the sting's first half second, its low band (the hit) — and its first second's peak */
export const STING_LOW_FILTER = "lowpass=f=90,astats=metadata=0";
/** ffmpeg astats' Overall block → its peak and RMS (dB); null when it printed none */
export function astatsOf(stderr: string): { peak: number; rms: number } | null {
  const all = String(stderr || "");
  const i = all.lastIndexOf("Overall");
  if (i < 0) return null;
  const s = all.slice(i);
  const num = (re: RegExp) => { const m = re.exec(s); if (!m) return NaN; const v = m[1] === "-inf" ? -120 : Number(m[1]); return Number.isFinite(v) ? Math.round(v * 10) / 10 : NaN; };
  const peak = num(/Peak level dB:\s*(-inf|-?[\d.]+)/), rms = num(/RMS level dB:\s*(-inf|-?[\d.]+)/);
  return Number.isFinite(peak) && Number.isFinite(rms) ? { peak, rms } : null;
}

/** the take's sound with the sting mixed in: `[in]` → `[out]` (both labels the caller's) */
export const stingMix = (inLabel: string, at: number, outLabel: string): string =>
  `${stingSource(at)}[sting];[${inLabel}]aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo[stbed];[stbed][sting]amix=inputs=2:duration=first:normalize=0,alimiter=limit=${STING_LIMIT}:level=false[${outLabel}]`;
