/* SLIDE TO CONFIRM — the last step before anything is spent.
 *
 * The owner, 2026-12-30: "I like the make script button we have now, then a confirmation popup with a slider that customer has
 * to slide over to confirm, then it makes everything. The slider can send the total bill and charge the tokens for the video."
 *
 * One sheet for every maker: what is about to be made, the TOTAL, and a slider. Nothing is sent until the thumb reaches the end;
 * let go early and it springs back. Works by finger, mouse and keyboard (→ moves it, End or Enter finishes, Esc closes).
 * THE SLIDER ITSELF (the owner, the same day: "Make the slider look and feel premium, like a KALSHI slider"): one solid pill, a white
 * handle that follows the finger exactly, light sweeping across the words, a tick under the thumb when it lands, and the pill
 * closing into a drawn check. Let go early and it springs back with a little overshoot.
 * LIQUID (the owner, later that day: "Slider should start Cream and the green overtake it right? But make the slider liquid
 * feeling"): the track rests CREAM; the handle is a green drop and the green pours out behind it. The pour is on a spring, so it
 * lags a fast finger, surges a little past a sudden stop and drains back when let go; its front edge is a moving wave that gets
 * taller the faster it flows, and the words turn white where the green has reached them.
 * It knows nothing about films: the page hands it the rows of the bill and what to do on a yes. */
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useT } from "../lib/ui-lang";

export type SlideBillRow = { label: string; value: string };
/** how far along the track counts as "slid over" */
export const SLIDE_DONE_AT = 0.9;
/** the pour's spring is stepped at 60 a second whatever the screen refreshes at */
const SLIDE_STEP_MS = 1000 / 60;
/** the tokens line of a bill: a number, or free */
export const slideTotal = (tokens: number, t: (s: string, v?: Record<string, string | number>) => string): string => (tokens > 0 ? t("{n} tokens", { n: tokens.toLocaleString("en-US") }) : t("Free"));

export function SlideConfirm(p: { open: boolean; title: string; rows?: SlideBillRow[]; /** tokens this takes (0 = free) */ tokens: number; /** tokens they have, when the page knows */ have?: number | null; note?: string; /** what the slider says */ action?: string; onConfirm: () => void; onClose: () => void }) {
  const t = useT();
  const track = useRef<HTMLDivElement>(null), drag = useRef<{ x0: number; w: number } | null>(null);
  const [at, setAt] = useState(0), [done, setDone] = useState(false), [held, setHeld] = useState(false);
  useEffect(() => { if (p.open) { setAt(0); setDone(false); setHeld(false); } }, [p.open]);
  // THE POUR: the green follows the handle on a spring, written straight onto the track (no render per frame)
  const atNow = useRef(0), doneNow = useRef(false);
  atNow.current = at; doneNow.current = done;
  useEffect(() => {
    if (!p.open) return;
    const calm = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let liq = 0, v = 0, was = 0, sq = 0, acc = 0, prev = 0, raf = 0;
    const tick = (now: number) => {
      const el = track.current;
      if (el) {
        acc += prev ? Math.min(50, now - prev) : SLIDE_STEP_MS;
        prev = now;
        const to = doneNow.current ? 1 : atNow.current;
        for (; acc >= SLIDE_STEP_MS; acc -= SLIDE_STEP_MS) {
          if (calm) { liq = to; v = 0; sq = 0; } else {
            v = (v + (to - liq) * 0.14) * 0.66; liq = Math.max(-0.08, Math.min(1.08, liq + v));
            sq += (Math.max(-0.14, Math.min(0.14, (to - was) * 5)) - sq) * 0.3;
          }
          was = to;
        }
        el.style.setProperty("--liq", liq.toFixed(4));
        el.style.setProperty("--amp", (1 + Math.min(1.9, Math.abs(v) * 70)).toFixed(3));
        el.style.setProperty("--sq", Math.abs(sq).toFixed(3));
        el.style.setProperty("--tw", `${el.clientWidth}px`);
      }
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [p.open]);
  useEffect(() => {
    if (!p.open) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape" && !done) p.onClose(); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.open, done]);
  // (the Enter that pressed "Make my video", held a moment too long or pressed twice, landed on the thumb as the sheet opened and
  //  confirmed with no slide: the video was sent — review 2027-01-02. A key that is still held, or comes in the first moment, is not a yes.)
  const openedAt = useRef(0);
  useEffect(() => { if (p.open) openedAt.current = Date.now(); }, [p.open]);
  if (!p.open || typeof document === "undefined") return null;
  const buzz = (ms: number) => { try { (navigator as Navigator & { vibrate?: (n: number) => boolean }).vibrate?.(ms); } catch { /* no haptics here */ } };
  const finish = () => { if (done) return; setDone(true); setAt(1); buzz(18); window.setTimeout(p.onConfirm, 560); };
  const room = () => { const el = track.current; return el ? Math.max(1, el.clientWidth - 68) : 1; };
  const down = (e: React.PointerEvent) => { if (done) return; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); drag.current = { x0: e.clientX - at * room(), w: room() }; setHeld(true); buzz(6); };
  const move = (e: React.PointerEvent) => { const d = drag.current; if (!d || done) return; setAt(Math.max(0, Math.min(1, (e.clientX - d.x0) / d.w))); };
  const up = () => { if (!drag.current) return; drag.current = null; setHeld(false); if (at >= SLIDE_DONE_AT) finish(); else setAt(0); };
  const key = (e: React.KeyboardEvent) => {
    if (done) return;
    if (e.key === "End" || e.key === "Enter") { e.preventDefault(); if (e.repeat || Date.now() - openedAt.current < 600) return; finish(); }
    else if (e.key === "ArrowRight" || e.key === "ArrowUp") { e.preventDefault(); const n = Math.min(1, at + 0.25); if (n >= 1) finish(); else setAt(n); }
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown" || e.key === "Home") { e.preventDefault(); setAt(e.key === "Home" ? 0 : Math.max(0, at - 0.25)); }
  };
  const say = p.action || t("Slide to make it");
  const short = typeof p.have === "number" && p.tokens > 0 && p.have < p.tokens;
  return createPortal(
    <div className="slc" role="dialog" aria-modal="true" aria-label={p.title}>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <div className="slc-shade" onClick={() => { if (!done) p.onClose(); }} />
      <div className="slc-card">
        <button type="button" className="slc-x" onClick={p.onClose} disabled={done} aria-label={t("Close")}>✕</button>
        <img className="slc-cat" src="/familiar-px.png" alt="" />
        <h2>{p.title}</h2>
        {p.rows?.length ? <dl className="slc-rows">{p.rows.map((r) => <div key={r.label}><dt>{r.label}</dt><dd>{r.value}</dd></div>)}</dl> : null}
        <div className="slc-total"><span>{t("Total")}</span><b>{slideTotal(p.tokens, t)}</b></div>
        {typeof p.have === "number" && p.tokens > 0 ? <p className={`slc-have${short ? " short" : ""}`}>{short ? t("You have {n} tokens. That is not enough for this one.", { n: p.have.toLocaleString("en-US") }) : t("You have {n} tokens.", { n: p.have.toLocaleString("en-US") })}</p> : null}
        <div ref={track} className={`slc-track${done ? " done" : ""}${held ? " held" : ""}${at > 0 ? " moved" : ""}`} style={{ ["--at" as string]: String(at) }}>
          <span className="slc-say" aria-hidden="true"><b>{say}</b></span>
          <span className="slc-way" aria-hidden="true"><i /><i /><i /></span>
          <span className="slc-liq" aria-hidden="true"><span className="slc-say"><b>{say}</b></span></span>
          <span className="slc-front" aria-hidden="true"><i /><i /></span>
          <span className="slc-ok" aria-hidden="true"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M4.5 12.5l5 5L19.5 7" pathLength={1} /></svg>{t("On its way!")}</span>
          <button type="button" className="slc-thumb" role="slider" aria-label={say} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(at * 100)} aria-valuetext={done ? t("On its way!") : t("Slide all the way to confirm")}
            onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key} autoFocus>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 6l6 6-6 6M13 6l6 6-6 6" /></svg>
          </button>
        </div>
        <p className="slc-note">{p.note || (p.tokens > 0 ? t("Nothing is spent until you slide. Tokens come back if it fails.") : t("Nothing is spent. Slide to start it."))}</p>
      </div>
    </div>,
    document.body,
  );
}

const CSS = `
/* above the floating Helpurr (10600): on a phone it sat on the Total */
.slc,.slc *{box-sizing:border-box}
.slc{position:fixed;inset:0;z-index:10700;display:grid;place-items:end center;font-family:Inter,system-ui,sans-serif;color:#14201A}
.slc-shade{position:absolute;inset:0;background:rgba(12,20,16,.58);backdrop-filter:blur(3px);animation:slc-in .18s ease-out}
.slc-card{position:relative;width:min(440px,100%);margin:0 auto;padding:26px 20px max(20px,env(safe-area-inset-bottom));border-radius:28px 28px 0 0;background:#FFFDF6;box-shadow:0 -18px 50px -20px rgba(0,0,0,.6);animation:slc-up .24s cubic-bezier(.2,.9,.3,1.1)}
.slc-x{position:absolute;top:10px;right:10px;width:44px;height:44px;border-radius:50%;border:0;background:rgba(20,32,26,.07);color:#14201A;font-size:16px;cursor:pointer}
.slc-cat{position:absolute;top:-34px;left:22px;width:62px;height:62px;image-rendering:pixelated;filter:drop-shadow(0 6px 6px rgba(0,0,0,.25))}
.slc h2{margin:14px 44px 12px 0;font:800 21px/1.2 Poppins,system-ui,sans-serif}
.slc-rows{margin:0;display:grid}
.slc-rows div{display:flex;justify-content:space-between;gap:14px;font-size:15px;padding:9px 0;border-bottom:1px solid rgba(20,32,26,.08)}
.slc-rows dt{color:#5B6B62;font-weight:500}.slc-rows dd{margin:0;font-weight:600;text-align:right;font-variant-numeric:tabular-nums}
.slc-total{display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding:14px 0 2px}
.slc-total span{font:600 15px Poppins,system-ui,sans-serif;color:#5B6B62}
.slc-total b{font:800 32px/1 Poppins,system-ui,sans-serif;letter-spacing:-.02em;font-variant-numeric:tabular-nums;color:#14201A}
.slc-have{margin:2px 0 0;font-size:13.5px;font-weight:600;color:#5B6B62;text-align:right}.slc-have.short{color:#A3271C}
.slc-track{--at:0;--liq:0;--amp:1;--sq:0;--tw:320px;--g:linear-gradient(180deg,#17A565 0%,#0C7A46 52%,#096238 100%);position:relative;height:68px;margin:18px 0 10px;border-radius:999px;background:linear-gradient(180deg,#EADFC6 0%,#F4ECD9 60%,#F8F2E3 100%);box-shadow:inset 0 2px 6px rgba(60,44,12,.22),inset 0 -1px 0 rgba(255,255,255,.9),0 0 0 1px rgba(20,32,26,.06);overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none}
/* the green: a body that ends just past the handle, and a wave for its front edge */
.slc-liq{position:absolute;inset:0 auto 0 0;width:calc(66px + (100% - 68px) * var(--liq));overflow:hidden;background:var(--g);pointer-events:none}
/* the shine on the green fades out before the front edge, so it never ends in a square corner */
.slc-liq::after{content:"";position:absolute;inset:5px 0 auto 0;height:15px;border-radius:999px 0 0 999px;background:linear-gradient(180deg,rgba(255,255,255,.34),rgba(255,255,255,0));-webkit-mask:linear-gradient(90deg,#000 0,#000 calc(100% - 120px),transparent calc(100% - 58px));mask:linear-gradient(90deg,#000 0,#000 calc(100% - 120px),transparent calc(100% - 58px))}
.slc-front{position:absolute;top:0;bottom:0;left:calc(65px + (100% - 68px) * var(--liq));width:18px;transform-origin:0 50%;transform:scaleX(var(--amp));pointer-events:none}
.slc-front i{position:absolute;inset:0;background:var(--g);-webkit-mask:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='18' height='68'%3E%3Cpath d='M0 0H9C16 11.3 16 22.7 9 34C2 45.3 2 56.7 9 68H0Z'/%3E%3C/svg%3E\") 0 0/18px 68px repeat-y;mask:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='18' height='68'%3E%3Cpath d='M0 0H9C16 11.3 16 22.7 9 34C2 45.3 2 56.7 9 68H0Z'/%3E%3C/svg%3E\") 0 0/18px 68px repeat-y;animation:slc-flow 1.5s linear infinite}
.slc-front i:first-child{left:4px;opacity:.42;animation-duration:2.3s;animation-direction:reverse}
.slc-say{position:absolute;inset:0;display:grid;place-items:center;padding-left:52px;pointer-events:none;white-space:nowrap;opacity:calc(1 - var(--at) * 1.5);transform:translateX(calc(var(--at) * 26px))}
.slc-liq .slc-say{inset:0 auto 0 0;width:var(--tw)}
.slc-say b{font:700 17px/1 Poppins,system-ui,sans-serif;letter-spacing:.01em;color:transparent;background:linear-gradient(100deg,rgba(20,32,26,.58) 0%,rgba(20,32,26,.58) 38%,#0C7A46 50%,rgba(20,32,26,.58) 62%,rgba(20,32,26,.58) 100%) 0 0/240% 100%;-webkit-background-clip:text;background-clip:text;animation:slc-sheen 2.4s linear infinite}
.slc-liq .slc-say b{background-image:linear-gradient(100deg,rgba(255,255,255,.8) 0%,rgba(255,255,255,.8) 38%,#fff 50%,rgba(255,255,255,.8) 62%,rgba(255,255,255,.8) 100%)}
.slc-way{position:absolute;right:20px;top:50%;display:flex;gap:5px;transform:translateY(-50%);opacity:calc(.9 - var(--at) * 3);pointer-events:none}
.slc-way i{width:9px;height:9px;border:solid rgba(12,122,70,.85);border-width:2.5px 2.5px 0 0;border-radius:1px;transform:rotate(45deg);animation:slc-chev 1.5s infinite}.slc-way i:nth-child(1){animation-delay:0s;opacity:.3}.slc-way i:nth-child(2){animation-delay:.18s}.slc-way i:nth-child(3){animation-delay:.36s}
/* the handle: a green drop, squeezed a little in the direction it is moving */
.slc-thumb{position:absolute;z-index:2;top:6px;left:calc(6px + (100% - 68px) * var(--at));width:56px;height:56px;border-radius:50%;border:0;padding:0;background:radial-gradient(circle at 34% 26%,#5FE0A4 0%,#1FAE6C 30%,#0C7A46 68%,#085A33 100%);color:#fff;display:grid;place-items:center;box-shadow:inset 0 2px 1px rgba(255,255,255,.5),inset 0 -5px 9px rgba(3,40,22,.38),0 0 0 2px rgba(255,255,255,.62),0 7px 14px -5px rgba(4,40,22,.6);cursor:grab;touch-action:none;-webkit-tap-highlight-color:transparent;transform:scale(calc(1 + var(--sq)),calc(1 - var(--sq) * .7));transition:box-shadow .16s,opacity .2s}
.slc-thumb::before{content:"";position:absolute;top:8px;left:13px;width:17px;height:9px;border-radius:50%;background:rgba(255,255,255,.55);filter:blur(1.5px);transform:rotate(-22deg);pointer-events:none}
.slc-thumb svg{position:relative;transition:transform .2s;filter:drop-shadow(0 1px 1px rgba(3,40,22,.4))}
.slc-track:not(.held) .slc-thumb{transition:left .46s cubic-bezier(.34,1.56,.64,1),box-shadow .16s,opacity .2s}
.slc-track:not(.held):not(.moved):not(.done) .slc-thumb{animation:slc-nudge 2.8s 1.1s ease-in-out infinite}
.slc-track.held .slc-thumb{cursor:grabbing;transform:scale(calc(1.07 + var(--sq)),calc(1.07 - var(--sq) * .7));box-shadow:inset 0 2px 1px rgba(255,255,255,.5),inset 0 -5px 9px rgba(3,40,22,.38),0 0 0 2px rgba(255,255,255,.8),0 0 0 8px rgba(18,150,90,.2),0 10px 20px -6px rgba(4,40,22,.7)}
.slc-track.held .slc-thumb svg{transform:translateX(2px)}
.slc-thumb:focus-visible{outline:3px solid #F4C542;outline-offset:3px}
.slc-ok{position:absolute;z-index:1;inset:0;display:flex;align-items:center;justify-content:center;gap:9px;font:700 17px/1 Poppins,system-ui,sans-serif;color:#fff;opacity:0;transform:scale(.92);pointer-events:none}
.slc-ok path{stroke-dasharray:1;stroke-dashoffset:1}
.slc-track.done{animation:slc-land .5s ease-out}
.slc-track.done .slc-say,.slc-track.done .slc-way{opacity:0}
.slc-track.done .slc-thumb{opacity:0;transform:scale(.4);pointer-events:none;transition:opacity .2s,transform .2s}
.slc-track.done .slc-ok{opacity:1;transform:none;transition:opacity .2s .08s,transform .32s .08s cubic-bezier(.34,1.56,.64,1)}
.slc-track.done .slc-ok path{animation:slc-draw .34s .16s ease-out forwards}
.slc-note{margin:0;text-align:center;text-wrap:balance;font-size:13px;font-weight:600;color:#5B6B62}
@keyframes slc-in{from{opacity:0}}@keyframes slc-up{from{transform:translateY(30px);opacity:0}}
@keyframes slc-chev{0%,100%{opacity:.25}40%{opacity:1}}
@keyframes slc-sheen{from{background-position:120% 0}to{background-position:-120% 0}}
@keyframes slc-nudge{0%,72%,100%{transform:none}80%{transform:translateX(9px)}88%{transform:translateX(-2px)}94%{transform:translateX(3px)}}
@keyframes slc-land{0%{box-shadow:0 0 0 0 rgba(18,150,90,.55)}100%{box-shadow:0 0 0 16px rgba(18,150,90,0)}}
@keyframes slc-flow{from{-webkit-mask-position:0 0;mask-position:0 0}to{-webkit-mask-position:0 -68px;mask-position:0 -68px}}
@keyframes slc-draw{to{stroke-dashoffset:0}}
@media(min-width:700px){.slc{place-items:center}.slc-card{border-radius:28px;padding-bottom:22px}}
@media(prefers-reduced-motion:reduce){.slc-shade,.slc-card,.slc-say b,.slc-way i,.slc-thumb,.slc-front i,.slc-track,.slc-ok,.slc-ok path{animation:none!important;transition:none!important}.slc-say b{background:none;color:#14201A}.slc-liq .slc-say b{background:none;color:#fff}.slc-track.done .slc-ok path{stroke-dashoffset:0}}
`;
