/* THE MAKING SCREEN — what the page becomes the moment a video is sent to be made (the owner, 2027-01-02, of the storyboard that only
 * greyed its button: "just a boring broken screen. Should be better like the screen shifts into the making screen with link to archive
 * or make more etch explore easymode… it can't be this"). Helpurr walks while it is made; nobody has to wait here, and the three ways
 * on are said as buttons. Over the whole page; the scenes are still behind it, one tap away.
 *
 * DRAWN ON THE PAGE ITSELF, NOT INSIDE THE STORYBOARD (the first real one, 2027-01-02): the storyboard's own box moves as it comes in,
 * and a box that moves becomes the "screen" its fixed children are pinned to — so this covered the 1,300-pixel storyboard instead of
 * the window, and a customer who had just slid to confirm at the bottom of the page saw the lower half of the card over a black
 * void. It looked right on the test page, which has no such box. A portal to the body cannot be caught by any ancestor. */
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Ico } from "../../lib/icons";
import { HELPURR_CSS, HelpurrBar } from "./HelpurrBar";

type T = (s: string, p?: Record<string, string | number>) => string;

export function MakingScreen({ title, eta, minutes = 12, ready = "", failed = false, onBack, t }: {
  /** the video's name */ title: string; /** as the page says it: "~10–15 min" */ eta: string; /** the middle of that, for the walk */ minutes?: number;
  /** the finished video's address once it has landed: the screen becomes the video (the rock walk, 2027-01-02: it still said
   *  "Now filming… about 10–15 min" after the video was in the Archive) */ ready?: string; /** it stopped without a video */ failed?: boolean;
  /** back to the scenes */ onBack: () => void; t: T;
}) {
  const [pct, setPct] = useState(3);
  // (keyboard and screen-reader users land in the dialog, on its first way on)
  const main = useRef<HTMLAnchorElement>(null);
  useEffect(() => { main.current?.focus(); }, []);
  // (the walk follows the clock: most of the way in the usual time, then slowly on — it never claims to be done)
  useEffect(() => {
    if (ready || failed) return;
    const t0 = Date.now();
    const id = window.setInterval(() => { const m = (Date.now() - t0) / 60_000; setPct(m < minutes ? 3 + (m / minutes) * 85 : Math.min(97, 88 + (m - minutes) * 0.8)); }, 2000);
    return () => window.clearInterval(id);
  }, [minutes, ready, failed]);
  // (the page behind does not scroll under it)
  useEffect(() => {
    const root = document.documentElement, was = root.style.overflow;
    root.style.overflow = "hidden";
    return () => { root.style.overflow = was; };
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onBack(); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onBack]);
  const node = (
    <div className="mkg" role="dialog" aria-modal="true" aria-label={ready ? t("Your video is ready") : t("Your video is being made")}>
      <style dangerouslySetInnerHTML={{ __html: MAKING_CSS }} />
      <div className="mkg-card">
        <span className={`mkg-eye${ready ? " is-done" : failed ? " is-off" : ""}`} role="status"><i aria-hidden="true" />{ready ? t("Ready") : failed ? t("It didn't finish") : t("Now filming")}</span>
        <h2>{title}</h2>
        {ready ? (<>
          <video className="mkg-video" src={`${ready}#t=0.1`} controls playsInline preload="metadata" aria-label={title} />
          <p className="mkg-sub">{t("It's saved in your Archive.")}</p>
        </>) : failed ? (
          <p className="mkg-line">{t("It didn't finish — your tokens were refunded.")}</p>
        ) : (<>
          <p className="mkg-line">{t("Your video is being made. It takes about {eta}.", { eta: eta.replace(/^~/, "") })}</p>
          <div className="mkg-walk"><HelpurrBar pct={pct} /></div>
          <p className="mkg-sub">{t("You don't have to wait here. It lands in your Archive when it's ready.")}</p>
        </>)}
        <div className="mkg-acts">
          {failed
            // (nothing landed: the way on is back to the scenes, where the make button is back)
            ? <button type="button" className="mkg-btn is-main" onClick={onBack}><Ico n="film" size={19} /><span><b>{t("Back to my scenes")}</b><small>{t("Make it again from there")}</small></span></button>
            : <a ref={main} className="mkg-btn is-main" href="/web/archive"><Ico n="film" size={19} /><span><b>{t("Go to my Archive")}</b><small>{ready ? t("Share, download or edit it") : t("Your video lands there")}</small></span></a>}
          <a className="mkg-btn" href="/web/film?room=music"><Ico n="music" size={19} /><span><b>{t("Make another video")}</b><small>{t("A new song, a new look")}</small></span></a>
          {/* (the video is here: the third way on is to take it with them — "would be better if I could save it right now", the R&B walk) */}
          {ready
            ? <a className="mkg-btn" href={ready} download><Ico n="download" size={19} /><span><b>{t("Download")}</b><small>{t("Save the video to this device")}</small></span></a>
            : <a className="mkg-btn" href="/web"><Ico n="rocket" size={19} /><span><b>{t("Explore EasyMode")}</b><small>{t("Movies, ads, your cast")}</small></span></a>}
        </div>
        {failed ? null : <button type="button" className="mkg-back" onClick={onBack}>{t("Back to my scenes")}</button>}
      </div>
    </div>
  );
  return typeof document === "undefined" ? node : createPortal(node, document.body);
}

export const MAKING_CSS = `${HELPURR_CSS}
.mkg{position:fixed;inset:0;z-index:2147482000;display:grid;place-items:center;padding:max(16px,env(safe-area-inset-top,0px)) 16px max(16px,env(safe-area-inset-bottom,0px));background:radial-gradient(120% 90% at 50% 0,#14201A 0,#0B1310 70%);overflow-y:auto;overscroll-behavior:contain;animation:mkgIn .35s ease-out;}
.mkg-card{width:min(620px,100%);display:grid;justify-items:center;gap:12px;padding:30px 24px 22px;border-radius:26px;background:#FFFDF7;color:#14201A;text-align:center;box-shadow:0 40px 90px -30px rgba(0,0,0,.7);animation:mkgUp .45s cubic-bezier(.2,.9,.3,1.1);}
.mkg-eye{display:inline-flex;align-items:center;gap:8px;padding:6px 12px;border-radius:99px;background:#EAF6EF;color:#0A6A3C;font:800 12px/1 Poppins,system-ui,sans-serif;letter-spacing:.08em;text-transform:uppercase;}
.mkg-eye i{width:9px;height:9px;border-radius:50%;background:#E5484D;animation:mkgRec 1.4s ease-in-out infinite;}
.mkg-eye.is-done i{background:#0C7A46;animation:none;}.mkg-eye.is-off{background:#FDECEC;color:#A3262B;}.mkg-eye.is-off i{animation:none;}
.mkg-video{display:block;max-width:100%;max-height:min(46vh,460px);margin:4px 0 0;border-radius:16px;background:#0B1310;box-shadow:0 18px 40px -18px rgba(0,0,0,.55);}
.mkg-card h2{margin:2px 0 0;font:800 clamp(24px,5vw,34px)/1.12 Poppins,system-ui,sans-serif;text-wrap:balance;overflow-wrap:anywhere;}
.mkg-line{margin:0;font:600 16px/1.4 Inter,system-ui,sans-serif;color:#2C3A32;}
.mkg-walk{width:100%;margin:6px 0 0;}
.mkg-sub{margin:0;font:500 14px/1.45 Inter,system-ui,sans-serif;color:#4A554E;}
.mkg-acts{width:100%;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:8px;}
.mkg-btn{display:flex;align-items:center;gap:10px;min-height:64px;padding:10px 12px;border:0;border-radius:16px;font:inherit;cursor:pointer;background:#fff;box-shadow:inset 0 0 0 1.5px #DDD5BF;color:#14201A;text-decoration:none;text-align:start;transition:transform .15s,box-shadow .15s;}
.mkg-btn:hover{transform:translateY(-2px);box-shadow:inset 0 0 0 2px #0C7A46;}
.mkg-btn:focus-visible{outline:3px solid #F5C518;outline-offset:2px;}
.mkg-btn.is-main{background:#0C7A46;color:#fff;box-shadow:0 10px 24px -10px rgba(12,122,70,.7);}
.mkg-btn span{display:block;min-width:0;}
.mkg-btn b{display:block;font:700 14.5px/1.2 Poppins,system-ui,sans-serif;}
.mkg-btn small{display:block;margin-top:2px;font:500 12px/1.3 Inter,system-ui,sans-serif;opacity:.8;}
.mkg-back{margin-top:4px;min-height:44px;padding:0 14px;border:0;background:none;color:#4A554E;font:600 14px Inter,system-ui,sans-serif;text-decoration:underline;text-underline-offset:3px;cursor:pointer;}
@media(max-width:600px){.mkg-acts{grid-template-columns:1fr;}.mkg-card{padding:24px 16px 16px;}}
@keyframes mkgIn{from{opacity:0}to{opacity:1}}
@keyframes mkgUp{from{opacity:0;transform:translateY(18px) scale(.98)}to{opacity:1;transform:none}}
@keyframes mkgRec{0%,100%{opacity:1}50%{opacity:.25}}
@media(prefers-reduced-motion:reduce){.mkg,.mkg-card,.mkg-eye i{animation:none;}.mkg-btn{transition:none;}}
`;
