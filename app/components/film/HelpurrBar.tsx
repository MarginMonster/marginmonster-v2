/* HELPURR ON THE LOADERS (the owner 12-17: "Need helpurr cat somewhere. Potentially the walking animation from chat somewhere on
 * the loaders"). The chat's running Helpurr (public/helpurr-run.gif — web.tsx's thinking bubble) runs along a progress bar to
 * where the work is; and the director Helpurr (helpurr-film.png, beret + clapper — the Horror studio's tip cat) blinks beside a
 * speech bubble that says what is happening now. Shared by WritersRoom, DrawingNow (SceneBoard) and RenderRoom. */
import { useEffect, useState } from "react";

export function HelpurrBar({ pct, small }: { pct: number; small?: boolean }) {
  const p = Math.max(2, Math.min(98, pct));
  return (
    <span className={`hpb${small ? " is-small" : ""}`} aria-hidden="true">
      <span className="hpb-track"><i style={{ width: `${p}%` }} /></span>
      <img className="hpb-cat" src="/helpurr-run.gif?v=walk5" alt="" style={{ left: `${p}%` }} />
    </span>
  );
}

export function HelpurrSays({ text }: { text: string }) {
  const [blink, setBlink] = useState(false);
  useEffect(() => {
    let a = 0, b = 0, alive = true;
    const loop = () => { a = window.setTimeout(() => { if (!alive) return; setBlink(true); b = window.setTimeout(() => { if (alive) { setBlink(false); loop(); } }, 150); }, 2400 + Math.random() * 3000); };
    loop();
    return () => { alive = false; window.clearTimeout(a); window.clearTimeout(b); };
  }, []);
  return (
    <span className="hps">
      <img className="hps-pet" src={blink ? "/helpurr-film-blink.png?v=1" : "/helpurr-film.png?v=1"} alt="" aria-hidden="true" />
      <span className="hps-bub" key={text}>{text}</span>
    </span>
  );
}

export const HELPURR_CSS = `
.hpb{position:relative;display:block;width:100%;height:30px}
.hpb-track{position:absolute;left:0;right:0;bottom:4px;height:8px;border-radius:8px;background:rgba(20,32,26,.08);overflow:hidden;box-shadow:inset 0 1px 2px rgba(20,32,26,.08)}
.hpb-track i{display:block;height:100%;border-radius:8px;background:linear-gradient(90deg,#0C7A46,#15B165 60%,#E7C879);transition:width 1s linear}
.hpb-cat{position:absolute;bottom:8px;width:34px;height:auto;transform:translateX(-50%);transition:left 1s linear;filter:drop-shadow(0 2px 2px rgba(20,32,26,.18))}
.hpb.is-small{height:26px}.hpb.is-small .hpb-cat{width:28px}
.hps{display:flex;align-items:flex-end;gap:8px}
.hps-pet{width:58px;height:auto;flex:none;filter:drop-shadow(0 3px 4px rgba(20,32,26,.15))}
.hps-bub{position:relative;margin-bottom:14px;padding:9px 13px;border-radius:14px 14px 14px 4px;background:#fff;border:1px solid rgba(12,122,70,.18);box-shadow:0 6px 16px -10px rgba(20,32,26,.35);font:600 13px/1.35 Poppins,sans-serif;color:#14201A;animation:hps-in .35s cubic-bezier(.2,.9,.3,1.2)}
@keyframes hps-in{from{opacity:0;transform:translateY(4px) scale(.96)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.hps-bub{animation:none}.hpb-track i,.hpb-cat{transition:none}}
`;
