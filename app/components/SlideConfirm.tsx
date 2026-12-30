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
 * It knows nothing about films: the page hands it the rows of the bill and what to do on a yes. */
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useT } from "../lib/ui-lang";

export type SlideBillRow = { label: string; value: string };
/** how far along the track counts as "slid over" */
export const SLIDE_DONE_AT = 0.9;
/** the tokens line of a bill: a number, or free */
export const slideTotal = (tokens: number, t: (s: string, v?: Record<string, string | number>) => string): string => (tokens > 0 ? t("{n} tokens", { n: tokens.toLocaleString("en-US") }) : t("Free"));

export function SlideConfirm(p: { open: boolean; title: string; rows?: SlideBillRow[]; /** tokens this takes (0 = free) */ tokens: number; /** tokens they have, when the page knows */ have?: number | null; note?: string; /** what the slider says */ action?: string; onConfirm: () => void; onClose: () => void }) {
  const t = useT();
  const track = useRef<HTMLDivElement>(null), drag = useRef<{ x0: number; w: number } | null>(null);
  const [at, setAt] = useState(0), [done, setDone] = useState(false), [held, setHeld] = useState(false);
  useEffect(() => { if (p.open) { setAt(0); setDone(false); setHeld(false); } }, [p.open]);
  useEffect(() => {
    if (!p.open) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape" && !done) p.onClose(); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.open, done]);
  if (!p.open || typeof document === "undefined") return null;
  const buzz = (ms: number) => { try { (navigator as Navigator & { vibrate?: (n: number) => boolean }).vibrate?.(ms); } catch { /* no haptics here */ } };
  const finish = () => { if (done) return; setDone(true); setAt(1); buzz(18); window.setTimeout(p.onConfirm, 560); };
  const room = () => { const el = track.current; return el ? Math.max(1, el.clientWidth - 68) : 1; };
  const down = (e: React.PointerEvent) => { if (done) return; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); drag.current = { x0: e.clientX - at * room(), w: room() }; setHeld(true); buzz(6); };
  const move = (e: React.PointerEvent) => { const d = drag.current; if (!d || done) return; setAt(Math.max(0, Math.min(1, (e.clientX - d.x0) / d.w))); };
  const up = () => { if (!drag.current) return; drag.current = null; setHeld(false); if (at >= SLIDE_DONE_AT) finish(); else setAt(0); };
  const key = (e: React.KeyboardEvent) => {
    if (done) return;
    if (e.key === "End" || e.key === "Enter") { e.preventDefault(); finish(); }
    else if (e.key === "ArrowRight" || e.key === "ArrowUp") { e.preventDefault(); const n = Math.min(1, at + 0.25); if (n >= 1) finish(); else setAt(n); }
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown" || e.key === "Home") { e.preventDefault(); setAt(e.key === "Home" ? 0 : Math.max(0, at - 0.25)); }
  };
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
          <span className="slc-fill" aria-hidden="true" />
          <span className="slc-say" aria-hidden="true"><b>{p.action || t("Slide to make it")}</b></span>
          <span className="slc-way" aria-hidden="true"><i /><i /><i /></span>
          <span className="slc-ok" aria-hidden="true"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M4.5 12.5l5 5L19.5 7" pathLength={1} /></svg>{t("On its way!")}</span>
          <button type="button" className="slc-thumb" role="slider" aria-label={p.action || t("Slide to make it")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(at * 100)} aria-valuetext={done ? t("On its way!") : t("Slide all the way to confirm")}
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
.slc-track{--at:0;position:relative;height:68px;margin:18px 0 10px;border-radius:999px;background:linear-gradient(180deg,#12965A 0%,#0C7A46 55%,#0A6A3D 100%);box-shadow:inset 0 1px 0 rgba(255,255,255,.28),inset 0 -2px 0 rgba(0,0,0,.14),0 14px 26px -14px rgba(12,122,70,.85),0 2px 4px rgba(10,60,36,.25);overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;transition:box-shadow .3s}
.slc-fill{position:absolute;inset:0 auto 0 0;width:calc(68px + (100% - 68px) * var(--at));border-radius:999px;background:linear-gradient(90deg,rgba(255,255,255,.10),rgba(255,255,255,.26));opacity:calc(var(--at) * 1.2)}
.slc-say{position:absolute;inset:0;display:grid;place-items:center;padding-left:52px;pointer-events:none;white-space:nowrap;opacity:calc(1 - var(--at) * 2.4);transform:translateX(calc(var(--at) * 26px))}
.slc-say b{font:700 17px/1 Poppins,system-ui,sans-serif;letter-spacing:.01em;color:transparent;background:linear-gradient(100deg,rgba(255,255,255,.72) 0%,rgba(255,255,255,.72) 38%,#fff 50%,rgba(255,255,255,.72) 62%,rgba(255,255,255,.72) 100%) 0 0/240% 100%;-webkit-background-clip:text;background-clip:text;animation:slc-sheen 2.4s linear infinite}
.slc-way{position:absolute;right:20px;top:50%;display:flex;gap:5px;transform:translateY(-50%);opacity:calc(.9 - var(--at) * 3);pointer-events:none}
.slc-way i{width:9px;height:9px;border:solid rgba(255,255,255,.9);border-width:2.5px 2.5px 0 0;border-radius:1px;transform:rotate(45deg);animation:slc-chev 1.5s infinite}.slc-way i:nth-child(1){animation-delay:0s;opacity:.3}.slc-way i:nth-child(2){animation-delay:.18s}.slc-way i:nth-child(3){animation-delay:.36s}
.slc-thumb{position:absolute;top:6px;left:calc(6px + (100% - 68px) * var(--at));width:56px;height:56px;border-radius:50%;border:0;padding:0;background:linear-gradient(180deg,#fff,#F1F6F2);color:#0C7A46;display:grid;place-items:center;box-shadow:0 1px 0 rgba(255,255,255,.9) inset,0 6px 14px -4px rgba(4,40,22,.55),0 1px 2px rgba(4,40,22,.35);cursor:grab;touch-action:none;-webkit-tap-highlight-color:transparent;transition:transform .16s,box-shadow .16s,opacity .2s}
.slc-thumb svg{transition:transform .2s}
.slc-track:not(.held) .slc-thumb,.slc-track:not(.held) .slc-fill{transition:left .46s cubic-bezier(.34,1.56,.64,1),width .46s cubic-bezier(.34,1.56,.64,1),transform .16s,box-shadow .16s,opacity .2s}
.slc-track:not(.held):not(.moved):not(.done) .slc-thumb{animation:slc-nudge 2.8s 1.1s ease-in-out infinite}
.slc-track.held .slc-thumb{cursor:grabbing;transform:scale(1.07);box-shadow:0 1px 0 rgba(255,255,255,.9) inset,0 10px 22px -6px rgba(4,40,22,.7),0 0 0 7px rgba(255,255,255,.2)}
.slc-track.held .slc-thumb svg{transform:translateX(2px)}
.slc-thumb:focus-visible{outline:3px solid #F4C542;outline-offset:3px}
.slc-ok{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:9px;font:700 17px/1 Poppins,system-ui,sans-serif;color:#fff;opacity:0;transform:scale(.92);pointer-events:none}
.slc-ok path{stroke-dasharray:1;stroke-dashoffset:1}
.slc-track.done{animation:slc-land .5s ease-out;box-shadow:inset 0 1px 0 rgba(255,255,255,.28),0 0 0 0 rgba(18,150,90,0),0 14px 26px -14px rgba(12,122,70,.85)}
.slc-track.done .slc-say,.slc-track.done .slc-way,.slc-track.done .slc-fill{opacity:0}
.slc-track.done .slc-thumb{opacity:0;transform:scale(.4);pointer-events:none}
.slc-track.done .slc-ok{opacity:1;transform:none;transition:opacity .2s .08s,transform .32s .08s cubic-bezier(.34,1.56,.64,1)}
.slc-track.done .slc-ok path{animation:slc-draw .34s .16s ease-out forwards}
.slc-note{margin:0;text-align:center;text-wrap:balance;font-size:13px;font-weight:600;color:#5B6B62}
@keyframes slc-in{from{opacity:0}}@keyframes slc-up{from{transform:translateY(30px);opacity:0}}
@keyframes slc-chev{0%,100%{opacity:.25}40%{opacity:1}}
@keyframes slc-sheen{from{background-position:120% 0}to{background-position:-120% 0}}
@keyframes slc-nudge{0%,72%,100%{transform:none}80%{transform:translateX(9px)}88%{transform:translateX(-2px)}94%{transform:translateX(3px)}}
@keyframes slc-land{0%{box-shadow:inset 0 1px 0 rgba(255,255,255,.28),0 0 0 0 rgba(18,150,90,.55)}100%{box-shadow:inset 0 1px 0 rgba(255,255,255,.28),0 0 0 16px rgba(18,150,90,0)}}
@keyframes slc-draw{to{stroke-dashoffset:0}}
@media(min-width:700px){.slc{place-items:center}.slc-card{border-radius:28px;padding-bottom:22px}}
@media(prefers-reduced-motion:reduce){.slc-shade,.slc-card,.slc-say b,.slc-way i,.slc-thumb,.slc-fill,.slc-track,.slc-ok,.slc-ok path{animation:none!important;transition:none!important}.slc-say b{background:none;color:#fff}.slc-track.done .slc-ok path{stroke-dashoffset:0}}
`;
