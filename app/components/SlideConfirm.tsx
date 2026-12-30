/* SLIDE TO CONFIRM — the last step before anything is spent.
 *
 * The owner, 2026-12-30: "I like the make script button we have now, then a confirmation popup with a slider that customer has
 * to slide over to confirm, then it makes everything. The slider can send the total bill and charge the tokens for the video."
 *
 * One sheet for every maker: what is about to be made, the TOTAL, and a slider. Nothing is sent until the thumb reaches the end;
 * let go early and it springs back. Works by finger, mouse and keyboard (→ moves it, End or Enter finishes, Esc closes).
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
  const finish = () => { if (done) return; setDone(true); setAt(1); window.setTimeout(p.onConfirm, 260); };
  const room = () => { const el = track.current; return el ? Math.max(1, el.clientWidth - 64) : 1; };
  const down = (e: React.PointerEvent) => { if (done) return; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); drag.current = { x0: e.clientX - at * room(), w: room() }; setHeld(true); };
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
        <div ref={track} className={`slc-track${done ? " done" : ""}${held ? " held" : ""}`} style={{ ["--at" as string]: String(at) }}>
          <span className="slc-fill" aria-hidden="true" />
          <span className="slc-say" aria-hidden="true">{done ? t("On its way!") : p.action || t("Slide to make it")}<i>›</i><i>›</i><i>›</i></span>
          <button type="button" className="slc-thumb" role="slider" aria-label={p.action || t("Slide to make it")} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(at * 100)} aria-valuetext={done ? t("On its way!") : t("Slide all the way to confirm")}
            onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key} autoFocus>
            {done ? "✓" : <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>}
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
.slc{position:fixed;inset:0;z-index:10700;display:grid;place-items:end center;font-family:Inter,system-ui,sans-serif;color:#14201A}
.slc-shade{position:absolute;inset:0;background:rgba(12,20,16,.58);backdrop-filter:blur(3px);animation:slc-in .18s ease-out}
.slc-card{position:relative;width:min(440px,100%);margin:0 auto;padding:26px 20px max(20px,env(safe-area-inset-bottom));border-radius:28px 28px 0 0;background:#FFFDF6;box-shadow:0 -18px 50px -20px rgba(0,0,0,.6);animation:slc-up .24s cubic-bezier(.2,.9,.3,1.1)}
.slc-x{position:absolute;top:10px;right:10px;width:44px;height:44px;border-radius:50%;border:0;background:rgba(20,32,26,.07);color:#14201A;font-size:16px;cursor:pointer}
.slc-cat{position:absolute;top:-34px;left:22px;width:62px;height:62px;image-rendering:pixelated;filter:drop-shadow(0 6px 6px rgba(0,0,0,.25))}
.slc h2{margin:14px 44px 12px 0;font:800 21px/1.2 Poppins,system-ui,sans-serif}
.slc-rows{margin:0 0 10px;display:grid;gap:6px}
.slc-rows div{display:flex;justify-content:space-between;gap:14px;font-size:15px}
.slc-rows dt{color:#5B6B62;font-weight:600}.slc-rows dd{margin:0;font-weight:700;text-align:right}
.slc-total{display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding:12px 0 4px;border-top:2px dashed rgba(20,32,26,.16)}
.slc-total span{font:800 15px Poppins,system-ui,sans-serif;text-transform:uppercase;letter-spacing:.06em;color:#5B6B62}
.slc-total b{font:900 30px/1 Poppins,system-ui,sans-serif;color:#0C7A46}
.slc-have{margin:2px 0 0;font-size:13.5px;font-weight:600;color:#5B6B62;text-align:right}.slc-have.short{color:#A3271C}
.slc-track{--at:0;position:relative;height:64px;margin:16px 0 8px;border-radius:999px;background:#E6EFE8;box-shadow:inset 0 0 0 2px rgba(12,122,70,.25);overflow:hidden;touch-action:none;user-select:none}
.slc-fill{position:absolute;inset:0 auto 0 0;width:calc(64px + (100% - 64px) * var(--at));border-radius:999px;background:linear-gradient(100deg,#12A85E,#0C7A46);opacity:calc(.25 + var(--at) * .75)}
.slc-say{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:2px;padding-left:56px;font:800 16px Poppins,system-ui,sans-serif;color:#0C7A46;opacity:calc(1 - var(--at) * 1.4);pointer-events:none;white-space:nowrap}
.slc-say i{font-style:normal;font-size:20px;margin-left:2px;animation:slc-chev 1.2s infinite}.slc-say i:nth-child(2){animation-delay:.15s}.slc-say i:nth-child(3){animation-delay:.3s}
.slc-thumb{position:absolute;top:4px;left:calc(4px + (100% - 64px) * var(--at));width:56px;height:56px;border-radius:50%;border:0;background:#fff;color:#0C7A46;display:grid;place-items:center;font:900 22px Poppins,system-ui,sans-serif;box-shadow:0 6px 14px -6px rgba(12,60,36,.8),0 0 0 2px #0C7A46;cursor:grab;touch-action:none}
.slc-track:not(.held) .slc-thumb,.slc-track:not(.held) .slc-fill{transition:left .22s cubic-bezier(.2,.9,.3,1.2),width .22s cubic-bezier(.2,.9,.3,1.2)}
.slc-track.held .slc-thumb{cursor:grabbing;transform:scale(1.06)}
.slc-thumb:focus-visible{outline:3px solid #D29A0B;outline-offset:3px}
.slc-track.done .slc-say{opacity:1;color:#fff;padding-left:0;padding-right:56px}.slc-track.done .slc-say i{display:none}
.slc-track.done .slc-thumb{background:#fff;animation:slc-pop .3s}
.slc-note{margin:0;text-align:center;font-size:13px;font-weight:600;color:#5B6B62}
@keyframes slc-in{from{opacity:0}}@keyframes slc-up{from{transform:translateY(30px);opacity:0}}
@keyframes slc-chev{0%,100%{opacity:.25}40%{opacity:1}}@keyframes slc-pop{50%{transform:scale(1.18)}}
@media(min-width:700px){.slc{place-items:center}.slc-card{border-radius:28px;padding-bottom:22px}}
@media(prefers-reduced-motion:reduce){.slc-shade,.slc-card,.slc-say i,.slc-thumb{animation:none!important;transition:none!important}}
`;
