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
 * "The writer picks". A tap on the figure opens the picker (the page's own "Who's in it" sheet); the arrows either side
 * of the name step through the same list. Step 1 of the hall's 1-2-3: who → what → go.
 *
 * LIVELY, cheaply (CSS, once, never a shimmer; prefers-reduced-motion: nothing moves): picking somebody makes the camera
 * react — the doorbell flashes "Motion detected", the house camera's label flips CAM 1 → CAM 2, the tape's tracking band
 * jumps, the phone's timer starts, the camcorder's REC dot goes solid, the POV's torch flickers. */
import { useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import type { Spin } from "../../lib/presenter-kits";
import { camStamp } from "../../lib/footage-film";
import type { HouseClock } from "../../lib/camera-dress";
import { Turntable } from "./HorrorHallV2";
import { stageBackdrop, type StageLook } from "../../lib/footage-stage";

type T = (source: string, params?: Record<string, string | number>) => string;

export { STAGE_LOOKS, STAGE_BACKDROP, POV_BACKDROP, stageBackdrop, stageLookOf, type StageLook } from "../../lib/footage-stage";

/** Who can stand on the stage: the roster's faces (footage-cast.server.ts → footageCastRoster). `spin`: a stock kit's
 *  turnaround frames — none: a portrait that sways. */
export type StageFace = { id: string; name: string; img: string; spin?: Spin | null };

const hms = (sec: number): string => { const s = ((Math.floor(sec) % 86400) + 86400) % 86400; return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((n) => String(n).padStart(2, "0")).join(":"); };

/** AN EMPTY PLACE: a dashed outline of somebody standing there (the hall's own shape). */
const ADD_FIG = (
  <svg className="fs-add-fig" viewBox="0 0 100 200" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
    <circle cx="50" cy="25" r="12.5" />
    <path d="M50 42C38 42 31 48 30 58L26 112C25 118 29 121 33 120L36 120L38 196L62 196L64 120L67 120C71 121 75 118 74 112L70 58C69 48 62 42 50 42Z" />
  </svg>
);

export function FootageStage({ look, face, roster, onOpen, onPick, open, clock, povAt, camName, back, calm, below, t }: {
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
  back: { href: string; label: string };
  calm: boolean;
  /** under the screen: the POV's place and scary meter (its identity — kept in view) */
  below?: ReactNode;
  t: T;
}) {
  // THE CLOCK RUNS (a second at a time — still under reduced motion)
  const [s, setS] = useState(0);
  useEffect(() => {
    if (calm) return;
    const id = window.setInterval(() => setS((x) => x + 1), 1000);
    return () => window.clearInterval(id);
  }, [calm]);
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
  const ids = ["", ...roster.map((f) => f.id)];
  const step = (d: number) => { const i = Math.max(0, ids.indexOf(picked)); onPick(ids[(i + d + ids.length) % ids.length]); };
  const stamp = camStamp({ ...clock, start: clock.start + s });
  const name = face ? face.name : t("The writer picks");
  const rolling = !!face;
  // the phone's timer: it starts when somebody is picked
  const phoneT = rolling ? hms(Math.max(0, s - since)) : "00:00:00";
  return (
    <section className={`fs fs-${look}${rolling ? " is-cast" : ""}${calm ? " is-calm" : ""}`} aria-label={t("Who's in it")}>
      <div className="fs-screen">
        <img className="fs-bg" src={stageBackdrop(look, povAt)} alt="" decoding="async" />
        <i className="fs-grain" aria-hidden="true" />
        {look === "vhs" && <i key={`band${ping}`} className={`fs-track${ping ? " is-jump" : ""}`} aria-hidden="true" />}
        {look === "pov" && <i key={`torch${ping}`} className={`fs-torch${ping ? " is-flick" : ""}`} aria-hidden="true" />}
        {(look === "camcorder") && <i className="fs-corners" aria-hidden="true" />}
        {/* THE CAMERA'S OWN MARKS */}
        <span className="fs-hud" aria-hidden="true">
          {look === "camcorder" && <>
            <b className="tl"><i className={`fs-dot${rolling ? " is-solid" : ""}`} />REC</b>
            <b className="tr fs-batt"><i /><i /><i /></b>
            <b className="bl">SP {hms(s)}</b>
            <b className="br fs-date">{stamp.date}<br />{stamp.time}</b>
          </>}
          {look === "vhs" && <><b className="tl">PLAY ▶</b><b className="bl">SP {hms(s)}</b></>}
          {look === "house" && <><b className="tl fs-mono">{clock.date} {hms(clock.start + s)}</b><b key={`cam${ping}`} className={`bl fs-mono${ping ? " is-flip" : ""}`}>{ping ? "CAM 2" : "CAM 1"}</b></>}
          {look === "doorbell" && <>
            <b className="tl fs-mono">{clock.date} {hms(clock.start + s)}</b>
            {ping ? <b key={`motion${ping}`} className="tr fs-motion">Motion detected</b> : <b className="tr fs-mono fs-live"><i />LIVE</b>}
            <b className="bl fs-mono">{camName || "FRONT DOOR"}</b>
            <i className="fs-lens" />
          </>}
          {look === "phone" && <><b className={`tc fs-timer${rolling ? " is-on" : ""}`}>{phoneT}</b><i className="fs-phone-stop" /></>}
          {look === "pov" && <b className="tr fs-mono fs-eye">POV</b>}
        </span>
        {/* STEP 1, on the picture, in the hall's hand (never the hall's own box) */}
        <p className="fs-step"><b><i>{t("Step 1")}</i> · {t("Who's in it")}</b></p>
        {/* WHO'S IN IT — standing in the picture: a tap is the picker */}
        <button type="button" className={`fs-who${face ? (face.spin ? " is-turn" : " is-bust") : " is-add"}`} aria-expanded={open} aria-controls="ff-who-sheet"
          aria-label={`${t("Who's in it")}: ${name} — ${t("Tap to change")}`} onClick={onOpen}
          onPointerEnter={() => setHot(true)} onPointerLeave={() => setHot(false)}>
          <span className="fs-fig" aria-hidden="true">
            <i className="fs-shadow" />
            {face?.spin ? <Turntable key={face.id} spin={face.spin} name="" start={0} calm={calm} front={hot} look="stage" />
              : face ? <img key={face.id} className="fs-bust" src={face.img} alt="" decoding="async" />
              : <>{ADD_FIG}<span className="fs-plus"><b>+</b></span></>}
          </span>
        </button>
        {/* THE NAME, with the hall's swap arrows */}
        <div className="fs-tag">
          <button type="button" className="fs-arrow" aria-label={t("Previous")} onClick={() => step(-1)}>‹</button>
          <button type="button" className="fs-name" onClick={onOpen} aria-label={`${name} — ${t("Tap to change")}`}><span>{name}</span></button>
          <button type="button" className="fs-arrow" aria-label={t("Next")} onClick={() => step(1)}>›</button>
        </div>
        <a className="fs-back" href={back.href} aria-label={back.label}><span aria-hidden="true">‹</span></a>
      </div>
      {below}
    </section>
  );
}

/** The stage's look: light page, the camera's screen dark; nothing shimmers; reduced motion: nothing moves. */
export const FS_CSS = `
.fs{margin:0 0 12px;order:0}
.fs-screen{position:relative;height:clamp(236px,34vh,300px);border-radius:18px;overflow:hidden;background:#0b0d0c;box-shadow:0 14px 30px -18px rgba(20,32,26,.55)}
.fs-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 45%;filter:saturate(.92)}
.fs-house .fs-bg,.fs-doorbell .fs-bg{filter:grayscale(1) contrast(1.06)}
.fs-doorbell .fs-screen{border-radius:18px}
.fs-doorbell .fs-bg{transform:scale(1.04)}
.fs-grain{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at center,transparent 52%,rgba(0,0,0,.55) 100%),repeating-linear-gradient(0deg,rgba(255,255,255,.025) 0 1px,transparent 1px 3px)}
.fs-vhs .fs-grain{background:radial-gradient(ellipse at center,transparent 50%,rgba(0,0,0,.6) 100%),repeating-linear-gradient(0deg,rgba(255,255,255,.05) 0 1px,transparent 1px 2px)}
.fs-hud{position:absolute;inset:0;pointer-events:none;color:#fff;font:700 12px/1.15 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;text-shadow:0 1px 2px rgba(0,0,0,.7);letter-spacing:.02em}
.fs-hud b{position:absolute;display:flex;align-items:center;gap:6px;font-weight:700}
.fs-hud .tl{top:15px;left:62px}.fs-hud .tr{top:15px;right:14px}.fs-hud .bl{bottom:58px;left:14px}.fs-hud .br{bottom:56px;right:14px;text-align:right;display:block}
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
.fs-track{position:absolute;left:0;right:0;top:64%;height:10px;pointer-events:none;background:linear-gradient(180deg,transparent,rgba(255,255,255,.22) 30%,rgba(255,255,255,.08) 70%,transparent);mix-blend-mode:screen}
.fs-track.is-jump{animation:fs-jump .7s steps(4) 1 both}
@keyframes fs-jump{0%{top:64%}25%{top:22%;height:26px}50%{top:48%;height:14px}75%{top:80%;height:6px}100%{top:64%;height:10px}}
.fs-timer{background:#ff3b30;color:#fff;border-radius:6px;padding:2px 7px;font-size:12px;opacity:.8}
.fs-timer:not(.is-on){background:rgba(0,0,0,.45);color:#fff}
.fs-phone-stop{position:absolute;right:14px;top:50%;width:30px;height:30px;margin-top:-15px;border-radius:50%;border:3px solid rgba(255,255,255,.85);box-sizing:border-box}
.fs-phone-stop::after{content:"";position:absolute;inset:6px;border-radius:3px;background:#ff3b30}
.fs-torch{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse 46% 40% at 50% 66%,rgba(255,240,200,.16),transparent 70%)}
.fs-torch.is-flick{animation:fs-flick .8s steps(1) 1 both}
@keyframes fs-flick{0%{opacity:1}12%{opacity:.15}24%{opacity:1}40%{opacity:.4}52%{opacity:1}}
.fs-step{position:absolute;left:0;right:0;top:44px;margin:0;text-align:center;pointer-events:none}
.fs-step b{display:inline-block;padding:4px 11px;border-radius:99px;background:rgba(12,18,15,.58);color:#fff;font:600 11.5px/1.2 Poppins,system-ui,sans-serif;letter-spacing:.04em;text-transform:uppercase;backdrop-filter:blur(2px)}
.fs-step i{font-style:normal;color:#7ee0a6}
.fs-who{position:absolute;left:50%;bottom:44px;transform:translateX(-50%);height:58%;aspect-ratio:1/2;min-width:44px;padding:0;border:0;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent}
.fs-who:focus-visible{outline:3px solid #7ee0a6;outline-offset:3px;border-radius:12px}
.fs-fig{position:absolute;inset:0;display:flex;align-items:flex-end;justify-content:center}
.fs-fig .hv-stage-fig{height:100%;width:auto;max-width:none;object-fit:contain;filter:drop-shadow(0 6px 10px rgba(0,0,0,.55)) brightness(.94)}
.fs-house .fs-fig .hv-stage-fig,.fs-doorbell .fs-fig .hv-stage-fig,.fs-house .fs-bust,.fs-doorbell .fs-bust{filter:grayscale(1) contrast(1.05) drop-shadow(0 6px 10px rgba(0,0,0,.55))}
.fs-shadow{position:absolute;left:12%;right:12%;bottom:-4px;height:14px;border-radius:50%;background:radial-gradient(rgba(0,0,0,.6),transparent 70%)}
.fs-bust{height:62%;width:auto;aspect-ratio:3/4;object-fit:cover;border-radius:12px;border:2px solid rgba(255,255,255,.85);box-shadow:0 10px 20px -8px rgba(0,0,0,.7);transform-origin:50% 100%;animation:fs-sway 3.6s ease-in-out infinite alternate}
@keyframes fs-sway{0%{transform:perspective(500px) rotateY(-12deg)}100%{transform:perspective(500px) rotateY(12deg)}}
.fs-add-fig{height:100%;width:auto;fill:rgba(255,255,255,.08);stroke:rgba(255,255,255,.8);stroke-width:2.2;stroke-dasharray:6 5}
.fs-plus{position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);width:38px;height:38px;border-radius:50%;background:#0C7A46;color:#fff;display:grid;place-items:center;box-shadow:0 6px 14px -4px rgba(0,0,0,.6)}
.fs-plus b{font:700 24px/1 Poppins,system-ui,sans-serif;margin-top:-2px}
.fs-tag{position:absolute;left:50%;bottom:6px;transform:translateX(-50%);display:flex;align-items:center;gap:2px;max-width:calc(100% - 24px)}
.fs-arrow{width:44px;height:44px;border:0;border-radius:50%;background:transparent;color:#fff;font:600 26px/1 Poppins,system-ui,sans-serif;text-shadow:0 1px 3px rgba(0,0,0,.8);cursor:pointer}
.fs-name{min-height:36px;max-width:200px;padding:6px 14px;border:0;border-radius:99px;background:rgba(255,255,255,.94);color:#14201A;font:700 13.5px/1.1 Poppins,system-ui,sans-serif;cursor:pointer;box-shadow:0 6px 16px -8px rgba(0,0,0,.7)}
.fs-name span{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.fs:not(.is-cast) .fs-name{background:rgba(255,255,255,.86);color:#0C7A46}
.fs-back{position:absolute;top:4px;left:4px;width:44px;height:44px;display:grid;place-items:center;border-radius:50%;color:#fff;text-decoration:none;font:600 26px/1 Poppins,system-ui,sans-serif;text-shadow:0 1px 3px rgba(0,0,0,.8)}
.fs-back:focus-visible,.fs-arrow:focus-visible,.fs-name:focus-visible{outline:3px solid #7ee0a6;outline-offset:1px}
.fs-below{margin-top:10px}
@media (min-width:768px){.fs-screen{height:340px}.fs-who{height:62%}}
@media (prefers-reduced-motion:reduce){.fs *,.fs *::before,.fs *::after{animation:none!important;transition:none!important}}
.fs.is-calm *{animation:none!important}
`;
