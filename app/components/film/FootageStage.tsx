/* THROUGH THE VIEWFINDER — the found-footage lander (2026-12-12).
 *
 * The owner: "Make Tiny interactive landers with the 3D cast selection for the more cards. Monster should be
 * selectable." — and: "The tiny landers need to be simple and lively. With the rotating cast selection. Like the main
 * lander to keep the same flow - concept."
 *
 * The stage IS the camera's own live screen: its place (a backdrop of that camera's kind — reused film frames where one
 * fits, else a drawn one: public/landing/ff-stage-*.jpg, no people and no monsters in any of them), its dressing (REC,
 * the clock running, CAM / FRONT DOOR / PLAY), and — standing in the picture — WHO'S IN IT: the one picked, turning
 * as the Horror hall's cast turns (HorrorHallV2 → Turntable: slow at the front, quick at the back, faces you when
 * pointed at); a portrait with no turnaround frames sways instead; nobody picked is the dashed "Add cast" figure, tagged
 * "Surprise me" (one of the monsters is cast at random — the monster is always cast). A tap on the figure opens the picker (the page's own "Who's in it" sheet); the arrows either side
 * of the name step through the same list. Step 1 of the hall's 1-2-3: who → what → go.
 *
 * LIVELY, cheaply (CSS, once, never a shimmer; prefers-reduced-motion: nothing moves): picking somebody makes the camera
 * react — the doorbell flashes "Motion detected", the house camera's label flips CAM 1 → CAM 2, the tape's tracking band
 * jumps, the phone's timer starts, the camcorder's REC dot goes solid, the POV's torch flickers. */
import { useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import type { Spin } from "../../lib/presenter-kits";
import { camStamp } from "../../lib/footage-film";
import { FOOTAGE_SURPRISE } from "../../lib/footage-cast";
import type { HouseClock } from "../../lib/camera-dress";
import { Turntable } from "./HorrorHallV2";
import { stageBackdrop, stagePlate, type StageLook } from "../../lib/footage-stage";
import { HAND_TONE_PLATE, STAGE_TOD_PLATE, type StageOpts } from "../../lib/footage-stage";

type T = (source: string, params?: Record<string, string | number>) => string;

export { STAGE_LOOKS, STAGE_BACKDROP, POV_BACKDROP, stageBackdrop, stageLookOf, type StageLook } from "../../lib/footage-stage";

/** Who can stand on the stage: the roster's faces (footage-cast.server.ts → footageCastRoster). `spin`: a stock kit's
 *  turnaround frames — none: a portrait that sways. */
export type StageFace = { id: string; name: string; img: string; spin?: Spin | null };

/** ms the figure stands facing you: when it arrives (so a glance — or a photograph — catches a face), and each time round */
export const FACE_HOLD = 2200;

const hms = (sec: number): string => { const s = ((Math.floor(sec) % 86400) + 86400) % 86400; return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((n) => String(n).padStart(2, "0")).join(":"); };

/** AN EMPTY PLACE: a dashed outline of somebody standing there (the hall's own shape). */
const ADD_FIG = (
  <svg className="fs-add-fig" viewBox="0 0 100 200" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
    <circle cx="50" cy="25" r="12.5" />
    <path d="M50 42C38 42 31 48 30 58L26 112C25 118 29 121 33 120L36 120L38 196L62 196L64 120L67 120C71 121 75 118 74 112L70 58C69 48 62 42 50 42Z" />
  </svg>
);

export function FootageStage({ look, face, roster, onOpen, onPick, open, clock, povAt, camName, back, calm, below, t, opts = {}, place, optional = false, who = "" }: {
  look: StageLook;
  face: StageFace | null;
  roster: ReadonlyArray<StageFace>;
  onOpen: () => void;
  onPick: (id: string) => void;
  open: boolean;
  clock: HouseClock;
  povAt?: string;
  /** the doorbell's own camera name ("FRONT DOOR") */
  camName?: string;
  /** THE PLACE PICKED (round 4 — the doorbell's Where strip): its own picture, in place of the camera's */
  place?: string;
  back: { href: string; label: string };
  calm: boolean;
  /** under the screen: the POV's place and scary meter (its identity — kept in view) */
  below?: ReactNode;
  /** HORROR POV (2026-12-14): nobody is a choice — the empty figure is tagged "Optional", and Surprise me is one step on the
   *  arrows. `who` is the page's pick ("" nobody, FOOTAGE_SURPRISE Surprise me, else an id). */
  optional?: boolean;
  who?: string;
  t: T;
  /** THE OPTIONS, LIVE (2026-12-13 — footage-options.ts): the time of day, the phone's family / way up / hand, the
   *  camcorder's shape and look, the house's cameras, the length, the scary meter — every chip shows here at once */
  opts?: StageOpts;
}) {
  // THE CLOCK RUNS (a second at a time — still under reduced motion)
  const [s, setS] = useState(0);
  useEffect(() => {
    if (calm) return;
    const id = window.setInterval(() => setS((x) => x + 1), 1000);
    return () => window.clearInterval(id);
  }, [calm]);
  // THE OTHER LIGHTS AND HANDS, fetched ahead: a chip tapped shows its picture at once, never a black frame
  useEffect(() => {
    const urls = [...Object.values(STAGE_TOD_PLATE[look] || {}), ...(look === "phone" ? Object.values(HAND_TONE_PLATE) : [])];
    const t0 = window.setTimeout(() => { for (const u of urls) { const im = new Image(); im.decoding = "async"; im.src = u; } }, 600);
    return () => window.clearTimeout(t0);
  }, [look]);
  // THE CAMERA REACTS when somebody is picked — once (`ping` re-mounts the piece that reacts)
  const [ping, setPing] = useState(0);
  const first = useRef(true);
  const picked = face?.id || "";
  const [since, setSince] = useState(0);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    setPing((p) => p + 1);
    setSince(s);
  }, [picked]); // eslint-disable-line react-hooks/exhaustive-deps
  // pointed at: it comes round to face you
  const [hot, setHot] = useState(false);
  // the arrows: the writer's pick, then everybody on the list, round and round
  const ids = optional ? ["", FOOTAGE_SURPRISE, ...roster.map((f) => f.id)] : ["", ...roster.map((f) => f.id)];
  const step = (d: number) => { const i = Math.max(0, ids.indexOf(optional && !face ? who : picked)); onPick(ids[(i + d + ids.length) % ids.length]); };
  const stamp = camStamp({ ...clock, start: clock.start + s });
  const name = face ? face.name : optional && who !== FOOTAGE_SURPRISE ? t("Optional") : t("Surprise me");
  const rolling = !!face;
  // THE COUNTER RUNS TO THE LENGTH picked (8, 10, 12 — a house's 10 to 60), then starts again
  const len = Math.max(1, opts.seconds || 10);
  const run = s % (len + 1);
  const phoneT = hms(run);
  const tod = opts.tod || "night";
  // the infrared: a fixed camera's, at night only (footage-options.ts → todIr)
  const ir = (look === "house" || look === "doorbell") && tod === "night";
  const droid = look === "phone" && opts.phone === "android";
  const side = look === "phone" && opts.orient === "horizontal";
  const hand = look === "phone" && opts.view === "hand";
  const square = look === "camcorder" && opts.shape === "square";
  const digital = look === "camcorder" && opts.camLook === "digital";
  // (THE BOX TAKES THE SHAPE, 2026-12-13: an upright film — the phone upright, the POV — is a TALL box, a wide one a
  //  wide box, and it grows between them)
  const shape = look === "phone" ? (side ? "wide" : "tall") : look === "pov" ? "tall" : square ? "square" : "wide";
  const cams = look === "house" && opts.cams && opts.cams.length ? opts.cams : null;
  // the house's feeds: the camera on screen steps along the strip every few seconds (reduced motion: the first stays)
  const live = cams ? Math.floor(s / 3) % cams.length : 0;
  const plate = place || stagePlate(look, tod, povAt);
  const cls = ["fs", `fs-${look}`, `tod-${tod}`, `fs-shape-${shape}`, rolling ? "is-cast" : "", calm ? "is-calm" : "", ir ? "is-ir" : "", droid ? "is-droid" : "", hand ? "is-hand" : "", digital ? "is-digital" : "", opts.jump ? "is-jump" : ""].filter(Boolean).join(" ");
  const scary = Math.max(1, Math.min(5, opts.scary || 3));
  return (
    <section className={cls} aria-labelledby="fs-who-h" style={{ "--scary": scary } as CSSProperties}>
      <h2 className="ff-lbl fs-lbl" id="fs-who-h"><span className="ff-n">1</span> {t("Who's in it")}</h2>
      <div className="fs-screen">
        {/* THE PLACE BEHIND THE HAND: the same place, soft, when the phone is seen held */}
        {(hand || shape !== "wide") && <img className="fs-behind" src={plate} alt="" decoding="async" />}
        <div className="fs-frame">
        <div className="fs-scene">
        <img className="fs-bg" src={plate} alt="" decoding="async" />
        <i className="fs-grain" aria-hidden="true" />
        {look === "vhs" && <i key={`band${ping}`} className={`fs-track${ping ? " is-jump" : ""}`} aria-hidden="true" />}
        {look === "pov" && <i key={`torch${ping}`} className={`fs-torch${ping ? " is-flick" : ""}`} aria-hidden="true" />}
        {(look === "camcorder") && <i className="fs-corners" aria-hidden="true" />}
        {/* THE CAMERA'S OWN MARKS */}
        <span className="fs-hud" aria-hidden="true">
          {look === "camcorder" && <>
            <b className="tl"><i className={`fs-dot${rolling ? " is-solid" : ""}`} />REC</b>
            <b className="tr fs-batt"><i /><i /><i /></b>
            <b className="bl">{digital ? "" : "SP "}{hms(run)}</b>
            <b className="br fs-date">{stamp.date}<br />{stamp.time}</b>
          </>}
          {/* (the tape's own block letters, as the dress draws them — round 3: PLAY, SP, the counter, the hour and the date in the tape's year) */}
          {look === "vhs" && <><b className="tl fs-vcr">PLAY ▶</b><b className="tr fs-vcr">SP</b><b className="bl fs-vcr">{hms(run)}</b><b className="br fs-vcr">9:41 PM<br />OCT 14 {opts.tapeYear || 1991}</b><i className={`fs-headsw${opts.tapeWear === "chewed" ? " is-chewed" : ""}`} aria-hidden="true" /></>}
          {look === "house" && <>
            <b className="tl fs-mono">{clock.date} {hms(clock.start + s)}</b>
            <b key={`cam${live}`} className={`bl fs-mono${live ? " is-flip" : ""}`}>{cams ? cams[live].name : ping ? "CAM 2" : "CAM 1"}</b>
            <b className="br fs-mono fs-len"><i />{hms(run).slice(3)} / {hms(len).slice(3)}</b>
          </>}
          {look === "doorbell" && <>
            <b className="tl fs-mono">{clock.date} {hms(clock.start + s)}</b>
            {ping ? <b key={`motion${ping}`} className="tr fs-motion">Motion detected</b> : <b className="tr fs-mono fs-live"><i />LIVE</b>}
            <b className="bl fs-mono">{camName || "FRONT DOOR"}</b>
            <i className="fs-lens" />
          </>}
          {look === "phone" && <>
            {/* the family's own top: an island, or a punch-hole camera */}
            <i className={droid ? "fs-punch" : "fs-island"} />
            <b className="tc fs-timer is-on">{droid && <i className="fs-tdot" />}{phoneT}</b>
            <i className="fs-zoom"><b>{droid ? ".5" : "0.5"}</b><b className="on">{droid ? "1x" : "1×"}</b><b>{droid ? "2" : "2.5"}</b></i>
            <i className="fs-phone-stop" />
            {/* the focus square a phone shows where it set its light, for a moment */}
            <i key={`focus${shape}${droid}`} className="fs-focus" />
          </>}
          {look === "pov" && <><b className="tr fs-mono fs-eye">POV</b><b className="tl fs-mono fs-beat"><i />REC</b></>}
        </span>
        {/* WHO'S IN IT — standing in the picture: a tap is the picker */}
        <button type="button" className={`fs-who${face ? (face.spin ? " is-turn" : " is-bust") : " is-add"}`} aria-expanded={open} aria-controls="ff-who-sheet"
          aria-label={`${t("Who's in it")}: ${name} — ${t("Tap to change")}`} onClick={onOpen}
          onPointerEnter={() => setHot(true)} onPointerLeave={() => setHot(false)}>
          <span className="fs-fig" aria-hidden="true">
            <i className="fs-shadow" />
            {face?.spin ? <Turntable key={face.id} spin={face.spin} name="" start={0} wait={FACE_HOLD} rest={FACE_HOLD} calm={calm} front={hot} look="stage" />
              : face ? <img key={face.id} className="fs-bust" src={face.img} alt="" decoding="async" />
              : <>{ADD_FIG}<span className="fs-plus"><b>+</b></span></>}
          </span>
        </button>
        </div>
        {/* THE HOUSE'S FEEDS: every camera by the name typed, the one on screen lit */}
        {cams && cams.length > 1 && (
          <span className="fs-cams" aria-hidden="true">
            {cams.map((c, i) => <b key={i} className={i === live ? "on" : ""}>{c.name}</b>)}
          </span>
        )}
        </div>
        {/* THE HAND holding the phone (its picture's screen hole is where the frame sits) */}
        {hand && <img className="fs-hand" src={HAND_TONE_PLATE[opts.tone || "light"] || HAND_TONE_PLATE.light} alt="" decoding="async" />}
        <a className="fs-back" href={back.href} aria-label={back.label}><span aria-hidden="true">‹</span></a>
      </div>
      {/* THE NAME, with the hall's swap arrows — under the picture, half over its edge (the feet stay in view) */}
      <div className="fs-tag">
        <button type="button" className="fs-arrow" aria-label={t("Previous")} onClick={() => step(-1)}>‹</button>
        <button type="button" className="fs-name" onClick={onOpen} aria-label={`${name} — ${t("Tap to change")}`}><span>{name}</span></button>
        <button type="button" className="fs-arrow" aria-label={t("Next")} onClick={() => step(1)}>›</button>
      </div>
      {below}
    </section>
  );
}

/** The stage's look: light page, the camera's screen dark; nothing shimmers; reduced motion: nothing moves. */
export const FS_CSS = `
.fs{margin:0 0 12px;order:0}
.fs-screen{position:relative;height:clamp(176px,24vh,300px);border-radius:18px;overflow:hidden;background:#0b0d0c;box-shadow:0 14px 30px -18px rgba(20,32,26,.55)}
.fs-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 45%;filter:saturate(.92)}
.fs-doorbell .fs-screen{border-radius:18px}
.fs-doorbell .fs-bg{transform:scale(1.04)}
.fs-grain{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at center,transparent 52%,rgba(0,0,0,.55) 100%),repeating-linear-gradient(0deg,rgba(255,255,255,.025) 0 1px,transparent 1px 3px)}
.fs-vhs .fs-grain{background:radial-gradient(ellipse at center,transparent 50%,rgba(0,0,0,.6) 100%),repeating-linear-gradient(0deg,rgba(255,255,255,.05) 0 1px,transparent 1px 2px)}
.fs-hud{position:absolute;inset:0;pointer-events:none;color:#fff;font:700 12px/1.15 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;text-shadow:0 1px 2px rgba(0,0,0,.7);letter-spacing:.02em}
.fs-hud b{position:absolute;display:flex;align-items:center;gap:6px;font-weight:700}
.fs-hud .tl{top:15px;left:62px}.fs-hud .tr{top:15px;right:14px}.fs-hud .bl{bottom:30px;left:14px}.fs-hud .br{bottom:28px;right:14px;text-align:right;display:block}
.fs-hud .tc{top:12px;left:50%;transform:translateX(-50%)}
.fs-camcorder .fs-hud{font:700 13px/1.15 Poppins,system-ui,sans-serif}
.fs-date{color:#f6d38b}
.fs-dot{width:10px;height:10px;border-radius:50%;border:2px solid #ff3b30;box-sizing:border-box;animation:fs-blink 1.1s steps(1) infinite}
.fs-dot.is-solid{background:#ff3b30;animation:none}
@keyframes fs-blink{50%{opacity:0}}
.fs-batt{gap:2px!important;padding:2px 3px;border:1.5px solid #fff;border-radius:3px}.fs-batt i{width:5px;height:8px;background:#fff}
.fs-corners{position:absolute;inset:8px;pointer-events:none;background:linear-gradient(#fff,#fff) top left/18px 2px,linear-gradient(#fff,#fff) top left/2px 18px,linear-gradient(#fff,#fff) top right/18px 2px,linear-gradient(#fff,#fff) top right/2px 18px,linear-gradient(#fff,#fff) bottom left/18px 2px,linear-gradient(#fff,#fff) bottom left/2px 18px,linear-gradient(#fff,#fff) bottom right/18px 2px,linear-gradient(#fff,#fff) bottom right/2px 18px;background-repeat:no-repeat;opacity:.85}
.fs-mono{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}
.fs-live i{width:7px;height:7px;border-radius:50%;background:#4ade80}
.fs-motion{background:rgba(229,72,58,.92);padding:3px 8px;border-radius:6px;animation:fs-flash .9s ease-out 1 both}
@keyframes fs-flash{0%{opacity:0;transform:scale(.9)}20%{opacity:1;transform:scale(1.06)}40%{opacity:.35}60%{opacity:1;transform:none}}
.fs-lens{position:absolute;top:10px;right:50%;width:0;height:0}
.fs-doorbell .fs-screen::after{content:"";position:absolute;inset:0;pointer-events:none;border-radius:18px;box-shadow:inset 0 0 60px 24px rgba(0,0,0,.75)}
.is-flip{animation:fs-flip .5s ease-out 1 both}
@keyframes fs-flip{0%{transform:rotateX(90deg);opacity:0}100%{transform:none;opacity:1}}
/* THE TAPE (round 3): the VCR's letters smeared red one way and blue the other, the head-switch band at the foot — still */
.fs-hud .fs-vcr{font:400 12px/1.2 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.06em;color:#eef2ff;text-shadow:1.5px 0 rgba(255,40,80,.65),-1.5px 0 rgba(40,220,255,.6),0 0 3px rgba(255,255,255,.35)}
.fs-headsw{position:absolute;left:0;right:0;bottom:0;height:6px;pointer-events:none;background:repeating-linear-gradient(90deg,rgba(220,220,220,.35) 0 3px,rgba(40,40,40,.5) 3px 5px,rgba(160,160,160,.3) 5px 9px);transform:translateX(6px)}
.fs-headsw.is-chewed{height:10px;opacity:.9}
.fs-track{position:absolute;left:0;right:0;top:64%;height:10px;pointer-events:none;background:linear-gradient(180deg,transparent,rgba(255,255,255,.22) 30%,rgba(255,255,255,.08) 70%,transparent);mix-blend-mode:screen}
.fs-track.is-jump{animation:fs-jump .7s steps(4) 1 both}
@keyframes fs-jump{0%{top:64%}25%{top:22%;height:26px}50%{top:48%;height:14px}75%{top:80%;height:6px}100%{top:64%;height:10px}}
.fs-timer{background:#ff3b30;color:#fff;border-radius:6px;padding:2px 7px;font-size:12px;opacity:.8}
.fs-timer:not(.is-on){background:rgba(0,0,0,.45);color:#fff}
.fs-phone-stop{position:absolute;right:14px;top:50%;width:22px;height:22px;margin-top:-11px;border-radius:50%;border:3px solid rgba(255,255,255,.85);box-sizing:border-box}
.fs-phone-stop::after{content:"";position:absolute;inset:5px;border-radius:2px;background:#ff3b30}
.fs-torch{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse 46% 40% at 50% 66%,rgba(255,240,200,.16),transparent 70%)}
.fs-torch.is-flick{animation:fs-flick .8s steps(1) 1 both}
@keyframes fs-flick{0%{opacity:1}12%{opacity:.15}24%{opacity:1}40%{opacity:.4}52%{opacity:1}}
.fs-lbl{margin:0 0 6px}
/* THE FIGURE: about three quarters of the picture, feet on the backdrop's own floor (--gx/--gy: where the floor is open at
   the stage's crop — measured on each backdrop; the stairs fill the camcorder's middle, the bed the tape's right) */
.fs{--gx:50%;--gy:6%}
.fs-camcorder{--gx:36%;--gy:4%}.fs-vhs{--gx:34%;--gy:4%}.fs-doorbell{--gx:50%;--gy:5%}.fs-house{--gy:7%}.fs-phone{--gy:5%}
.fs-who{position:absolute;left:var(--gx);bottom:var(--gy);transform:translateX(-50%);height:76%;aspect-ratio:1/2;min-width:44px;padding:0;border:0;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent}
.fs-who:focus-visible{outline:3px solid #7ee0a6;outline-offset:3px;border-radius:12px}
.fs-fig{position:absolute;inset:0;display:flex;align-items:flex-end;justify-content:center}
.fs-fig .hv-stage-fig{height:100%;width:auto;max-width:none;object-fit:contain;filter:drop-shadow(0 6px 10px rgba(0,0,0,.55)) brightness(.94)}
.fs-shadow{position:absolute;left:12%;right:12%;bottom:-4px;height:14px;border-radius:50%;background:radial-gradient(rgba(0,0,0,.6),transparent 70%)}
.fs-bust{height:82%;width:auto;aspect-ratio:3/4;object-fit:cover;border-radius:12px;border:2px solid rgba(255,255,255,.85);box-shadow:0 10px 20px -8px rgba(0,0,0,.7);transform-origin:50% 100%;animation:fs-sway 3.6s ease-in-out infinite alternate}
.fs-bust{animation:none!important;}
@keyframes fs-sway{0%{transform:perspective(500px) rotateY(-12deg)}100%{transform:perspective(500px) rotateY(12deg)}}
.fs-add-fig{height:100%;width:auto;fill:rgba(255,255,255,.08);stroke:rgba(255,255,255,.8);stroke-width:2.2;stroke-dasharray:6 5}
.fs-plus{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);width:38px;height:38px;border-radius:50%;background:#0C7A46;color:#fff;display:grid;place-items:center;box-shadow:0 6px 14px -4px rgba(0,0,0,.6)}
.fs-plus b{font:700 24px/1 Poppins,system-ui,sans-serif;margin-top:-2px}
.fs-tag{position:relative;z-index:2;display:flex;align-items:center;width:max-content;max-width:calc(100% - 24px);margin:-22px auto -4px;padding:0 2px;border-radius:99px;background:#fff;box-shadow:0 8px 20px -10px rgba(20,32,26,.55),0 0 0 1px rgba(20,32,26,.06)}
.fs-arrow{width:44px;height:44px;border:0;border-radius:50%;background:transparent;color:#0C7A46;font:700 24px/1 Poppins,system-ui,sans-serif;cursor:pointer}
.fs-name{min-height:44px;max-width:180px;padding:0 4px;border:0;border-radius:99px;background:transparent;color:#14201A;font:700 14px/1.1 Poppins,system-ui,sans-serif;cursor:pointer}
.fs-name span{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fs:not(.is-cast) .fs-name{color:#0C7A46}
.fs-back{position:absolute;top:4px;left:4px;width:44px;height:44px;display:grid;place-items:center;border-radius:50%;color:#fff;text-decoration:none;font:600 26px/1 Poppins,system-ui,sans-serif;text-shadow:0 1px 3px rgba(0,0,0,.8)}
.fs-back:focus-visible,.fs-arrow:focus-visible,.fs-name:focus-visible{outline:3px solid #7ee0a6;outline-offset:1px}
.fs-below{margin-top:8px}
.fs-pov .fs-screen{height:clamp(136px,17vh,300px)}
@media (min-width:768px){.fs-screen,.fs-pov .fs-screen{height:360px}}
/* THE OPTIONS, LIVE (2026-12-13): the frame takes the shape picked inside a box that never changes size (nothing below
   it moves); the place, the figure and its floor are graded together for the time of day */
.fs-frame{position:absolute;top:0;bottom:0;left:50%;width:100%;transform:translateX(-50%);overflow:hidden;background:#0b0d0c;transition:width .2s ease,border-radius .2s ease}
.fs-shape-tall .fs-frame{width:calc(var(--fs-h,195px) * 9 / 16);border-radius:14px}
.fs-shape-square .fs-frame{width:var(--fs-h,195px)}
.fs-screen{--fs-h:clamp(176px,24vh,300px)}
.fs-pov .fs-screen{--fs-h:clamp(136px,17vh,300px)}
@media (min-width:768px){.fs-screen,.fs-pov .fs-screen{--fs-h:360px}}
/* THE TALL BOX: an upright film's stage is tall, its frame 9:16 inside it, the figure smaller on the same floor */
.fs-screen{transition:height .25s ease}
.fs-shape-tall .fs-screen{--fs-h:clamp(300px,52vh,440px);height:var(--fs-h)}
@media (min-width:768px){.fs-shape-tall .fs-screen{--fs-h:460px;height:460px}}
.fs-shape-tall .fs-who{height:62%}
@media (prefers-reduced-motion:reduce){.fs-screen{transition:none}}
.fs-scene{position:absolute;inset:0}
.fs-shape-square .fs-hud,.fs-shape-square.fs-camcorder .fs-hud{font-size:10.5px}
.fs-shape-square .fs-hud .tl{left:30px}.fs-shape-square .fs-hud .bl{bottom:24px;left:12px}.fs-shape-square .fs-hud .br{bottom:22px;right:12px}
/* the grade: the place and whoever stands in it, together (the tap target itself — the + — stays bright) */
.fs{--grade:none}
.tod-day{--grade:brightness(1.06) saturate(1.04)}
.tod-evening{--grade:brightness(.92) saturate(.95) sepia(.1)}
.tod-night{--grade:brightness(.8) saturate(.75) contrast(1.06)}
.fs.is-ir{--grade:grayscale(1) brightness(1.04) contrast(1.12)}
.fs .fs-bg{filter:var(--grade);transition:filter .2s ease}
.fs .fs-fig .hv-stage-fig,.fs .fs-bust{filter:var(--grade) drop-shadow(0 6px 10px rgba(0,0,0,.55));transition:filter .2s ease}
.fs-grain{transition:box-shadow .2s ease}
.tod-night:not(.is-ir) .fs-grain{box-shadow:inset 0 0 0 999px rgba(14,28,64,.24)}
.tod-evening .fs-grain{box-shadow:inset 0 0 0 999px rgba(255,140,60,.07)}
.fs-camcorder.is-digital .fs-date{color:#fff}
.fs-camcorder.is-digital .fs-grain{background:radial-gradient(ellipse at center,transparent 62%,rgba(0,0,0,.35) 100%)}
.fs-len{gap:5px!important;font-size:11px}.fs-len i{width:7px;height:7px;border-radius:50%;background:#ff3b30}
.fs-cams{position:absolute;left:52px;right:12px;top:34px;display:flex;gap:4px;justify-content:flex-start;pointer-events:none}
.fs-cams b{min-width:0;max-width:25%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:2px 6px;border-radius:5px;background:rgba(0,0,0,.55);color:rgba(255,255,255,.7);font:700 10px/1.3 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;transition:background .2s,color .2s}
.fs-cams b.on{background:rgba(255,255,255,.92);color:#111}
/* the phone's two families */
.fs-island,.fs-punch{position:absolute;top:5px;left:50%;transform:translateX(-50%);background:#000;box-shadow:0 0 0 1px rgba(255,255,255,.12)}
.fs-island{width:48px;height:13px;border-radius:9px}
.fs-punch{width:10px;height:10px;border-radius:50%}
.fs-shape-wide .fs-island{top:50%;left:6px;transform:translateY(-50%);width:13px;height:48px}
.fs-shape-wide .fs-punch{top:50%;left:7px;transform:translateY(-50%)}
.fs-phone .fs-hud .tc{top:24px}
.fs-timer{font-size:11px;letter-spacing:.03em}
.fs.is-droid .fs-timer{background:rgba(30,30,32,.82);border-radius:99px;padding:2px 9px 2px 6px}
.fs-tdot{width:6px;height:6px;border-radius:50%;background:#ea4335;display:inline-block}
.fs-zoom{position:absolute;left:50%;bottom:56px;transform:translateX(-50%);display:flex;gap:4px;font:700 9px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-style:normal}
.fs-zoom b{position:static;display:grid;place-items:center;width:20px;height:20px;border-radius:50%;color:#fff}
.fs-zoom b.on{background:rgba(0,0,0,.5);color:#FFD60A}
.fs.is-droid .fs-zoom b{background:rgba(30,30,32,.45)}.fs.is-droid .fs-zoom b.on{background:rgba(80,80,86,.85);color:#fff}
.fs-shape-tall .fs-phone-stop{top:auto;bottom:6px;right:50%;margin:0 -11px 0 0}
.fs-shape-wide .fs-phone-stop{right:12px}
.fs-shape-wide .fs-zoom{left:auto;right:52px;bottom:50%;transform:translateY(50%);flex-direction:column}
.fs.is-droid .fs-phone-stop{border-color:#fff;background:#ea4335}
.fs.is-droid .fs-phone-stop::after{inset:6px;background:#fff;border-radius:2px}
.fs-focus{position:absolute;left:50%;top:40%;width:44px;height:44px;margin:-22px 0 0 -22px;border:1.5px solid #FFD60A;opacity:0;animation:fs-focus 1.6s ease-out 1 both}
@keyframes fs-focus{0%{opacity:0;transform:scale(1.35)}15%{opacity:1;transform:scale(1)}70%{opacity:.9}100%{opacity:0}}
/* THE HAND: the place soft behind, the hand over the frame — the frame sits in its screen */
.fs-behind{position:absolute;inset:-12px;width:calc(100% + 24px);height:calc(100% + 24px);object-fit:cover;filter:blur(7px) brightness(.55) saturate(.85)}
.fs:not(.is-hand) .fs-behind{filter:blur(10px) brightness(.32) saturate(.7)}
.fs-hand{position:absolute;top:50%;left:50%;height:var(--hh);width:auto;transform:translate(-47.96%,-42.03%);transform-origin:47.96% 42.03%;pointer-events:none;filter:drop-shadow(0 10px 16px rgba(0,0,0,.5))}
.fs.is-hand .fs-screen{--hh:calc(var(--fs-h,195px) * 1.5)}
.fs.is-hand.fs-shape-wide .fs-screen{--hh:calc(var(--fs-h,195px) * 1.9)}
.fs.is-hand .fs-frame{top:50%;bottom:auto;height:calc(var(--hh) * .5396);width:calc(var(--hh) * .25);transform:translate(-50%,-50%);border-radius:8px}
.fs.is-hand.fs-shape-wide .fs-hand{transform:translate(-47.96%,-42.03%) rotate(-90deg) scaleX(-1)}
.fs.is-hand.fs-shape-wide .fs-frame{width:calc(var(--hh) * .5396);height:calc(var(--hh) * .25)}
.fs.is-hand .fs-cams,.fs.is-hand .fs-zoom{display:none}
/* the POV's scary meter: a darker rim and a quicker heartbeat on the REC light */
.fs-pov .fs-scene{filter:brightness(calc(1 - var(--scary) * .07)) contrast(calc(1 + var(--scary) * .03))}
.fs-pov .fs-grain{background:radial-gradient(ellipse at center,transparent calc(62% - var(--scary) * 5%),rgba(0,0,0,calc(.35 + var(--scary) * .1)) 100%)}
/* THE SCARY METER on every camera's viewfinder (scare-dial.ts): the same darker rim, still — and the jumpscare a thin red
   edge, nothing moving */
.fs:not(.fs-pov) .fs-scene{filter:brightness(calc(1.12 - var(--scary) * .05))}
.fs.is-jump .fs-scene{box-shadow:inset 0 0 0 2px rgba(229,72,77,.7)}
.fs-beat i{width:8px;height:8px;border-radius:50%;background:#ff3b30;animation:fs-beat calc(1.5s - var(--scary) * .2s) ease-in-out infinite}
@keyframes fs-beat{0%,100%{transform:scale(1);opacity:.85}15%{transform:scale(1.45);opacity:1}30%{transform:scale(1)}45%{transform:scale(1.25)}}
@media (prefers-reduced-motion:reduce){.fs *,.fs *::before,.fs *::after{animation:none!important;transition:none!important}}
.fs.is-calm *{animation:none!important}
`;
