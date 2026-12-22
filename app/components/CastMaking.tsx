/* SOMEBODY NEW, BEING MADE (the owner, 2026-12-21: "Registering a new character the loading indicators need work, helpurr
 * walking animation. There is no indicator in the presenter hub that someone is being generated … it's not very cinematic").
 * One way of saying it, everywhere it is said: they stand in a dark studio as a silhouette, and light climbs up them as
 * the work gets done; Helpurr runs along the bar to where it is. Used by the Presenters page (the strip at the top, their
 * card in the grid, their own page) and by the maker's "Registering" screen. */
import { useEffect, useState } from "react";
import { HELPURR_CSS, HelpurrBar } from "./film/HelpurrBar";

/** About how long each part takes, in seconds — the bar's pace between the steps that are really known to be done. */
export const OUTFITS_SECS = 120;
export const FIGURES_SECS = 210;

/** How far along, 0–100: what is really finished (`done` of `total`), and between those a pace that slows and never arrives. */
export function castPct(elapsedSecs: number, secs: number, done: number, total: number): number {
  const real = total > 0 ? done / total : 0;
  const pace = 0.95 * (1 - Math.exp((-2 * Math.max(0, elapsedSecs)) / secs));
  return Math.round(Math.max(3, Math.min(97, Math.max(real, pace) * 100)));
}

/** The same, live. (The server draws the start of the bar: its clock is not the viewer's.) */
export function useCastPct(since: number, secs: number, done = 0, total = 0): number {
  const [pct, setPct] = useState(3);
  useEffect(() => {
    const look = () => setPct(castPct((Date.now() - since) / 1000, secs, done, total));
    look();
    const id = window.setInterval(look, 1500);
    return () => window.clearInterval(id);
  }, [since, secs, done, total]);
  return pct;
}

/** Them, in the dark, the light at `pct` of their height. `cut`: the picture has no background of its own. */
export function CastReveal({ img, cut, pct, alt = "" }: { img: string; cut: boolean; pct: number; alt?: string }) {
  return (
    <span className={`cm-rev${cut ? "" : " raw"}`}>
      <i className="cm-beam" aria-hidden="true" /><i className="cm-beam b" aria-hidden="true" /><i className="cm-floor" aria-hidden="true" />
      <img className="cm-dark" src={img} alt={alt} draggable={false} />
      <img className="cm-lit" src={img} alt="" aria-hidden="true" draggable={false} style={{ clipPath: `inset(${100 - pct}% 0 0 0)` }} />
      <i className="cm-edge" aria-hidden="true" style={{ bottom: `${pct}%` }} />
    </span>
  );
}

/** One of them in the strip at the top of the page: a stage, who they are, what is happening, Helpurr on his way. */
export function NowMaking({ name, img, cut, since, secs, done, total, line, top }: {
  name: string; img: string; cut: boolean; since: number; secs: number; done: number; total: number; line: string; top: string;
}) {
  const pct = useCastPct(since, secs, done, total);
  return (
    <span className="cm-now">
      <span className="cm-now-pic">{img ? <CastReveal img={img} cut={cut} pct={pct} /> : <span className="cm-rev"><i className="cm-beam" /><i className="cm-beam b" /><i className="cm-floor" /><img className="cm-cat" src="/helpurr-film.png?v=1" alt="" /></span>}</span>
      <span className="cm-now-txt" role="status">
        <small><i aria-hidden="true" />{top}</small>
        <b>{name}</b>
        <span>{line}</span>
        <HelpurrBar pct={pct} small />
      </span>
    </span>
  );
}

/** Helpurr running, for a wait of a few seconds that nobody can measure ("Registering …"). */
export function HelpurrRun({ secs = 14 }: { secs?: number }) {
  const [since] = useState(() => Date.now());
  const pct = useCastPct(since, secs);
  return <span className="cm-run"><HelpurrBar pct={pct} /></span>;
}

export const CAST_MAKING_CSS = `${HELPURR_CSS}
.cm-rev{position:absolute;inset:0;display:block;overflow:hidden;background:radial-gradient(75% 60% at 50% 36%,#1F5A3C 0,#0E3322 48%,#071A11 100%)}
.cm-rev img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:center 18%;transform:none}
.cm-rev .cm-dark{filter:brightness(.13) saturate(.4) drop-shadow(0 0 7px rgba(231,200,121,.5))}
.cm-rev.raw .cm-dark{filter:brightness(.22) saturate(.3) blur(1px)}
.cm-rev .cm-lit{transition:clip-path 1.4s linear}
.cm-edge{position:absolute;left:0;right:0;height:2px;margin-bottom:-1px;background:linear-gradient(90deg,transparent,#F6E3A8 25%,#fff 50%,#F6E3A8 75%,transparent);box-shadow:0 0 16px 5px rgba(231,200,121,.6);transition:bottom 1.4s linear;animation:cm-glow 1.8s ease-in-out infinite}
@keyframes cm-glow{50%{opacity:.45}}
.cm-beam{position:absolute;top:-12%;left:50%;width:64%;height:125%;margin-left:-32%;transform-origin:50% 0;background:linear-gradient(180deg,rgba(255,244,208,.34),rgba(255,244,208,.04) 72%,transparent);clip-path:polygon(44% 0,56% 0,100% 100%,0 100%);animation:cm-sweep 6s ease-in-out infinite alternate}
.cm-beam.b{animation-duration:7.5s;animation-direction:alternate-reverse;opacity:.6}
@keyframes cm-sweep{from{transform:rotate(-17deg)}to{transform:rotate(17deg)}}
.cm-floor{position:absolute;left:8%;right:8%;bottom:-5%;height:15%;border-radius:50%;background:radial-gradient(closest-side,rgba(231,200,121,.55),transparent)}
.cm-rev .cm-cat{inset:auto;left:50%;bottom:10%;width:58%;height:auto;transform:translateX(-50%);object-fit:contain}

.cm-strip{display:grid;gap:10px;margin:14px 0 4px}
.cm-strip>a,.cm-strip>div{display:block;color:inherit;text-decoration:none;border-radius:22px}
.cm-strip>a:focus-visible{outline:3px solid #E7C879;outline-offset:3px}
.cm-now{position:relative;display:flex;min-height:150px;border-radius:22px;overflow:hidden;color:#FBF6E6;background:linear-gradient(100deg,#071A11,#0F3B27 60%,#14533A);box-shadow:0 22px 40px -26px rgba(7,26,17,.8),inset 0 0 0 1px rgba(231,200,121,.35)}
.cm-now-pic{position:relative;flex:0 0 clamp(112px,27%,190px);-webkit-mask-image:linear-gradient(90deg,#000 76%,transparent);mask-image:linear-gradient(90deg,#000 76%,transparent)}
.cm-now-txt{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:center;gap:2px;padding:16px 18px 12px 8px}
.cm-now-txt small{display:flex;align-items:center;gap:7px;font:800 10.5px Inter,sans-serif;letter-spacing:.13em;text-transform:uppercase;color:#F3D98C}
.cm-now-txt small i{width:7px;height:7px;border-radius:50%;background:#FF5A4D;animation:cm-glow 1.4s infinite}
.cm-now-txt b{font:800 clamp(20px,3vw,27px)/1.15 Poppins,sans-serif;letter-spacing:-.02em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cm-now-txt>span:not(.hpb){font:500 13px/1.4 Inter,sans-serif;color:rgba(251,246,230,.8)}
.cm-now .hpb-track,.cm-panel .hpb-track{background:rgba(255,255,255,.16)}
.cm-pill{position:absolute;z-index:3;left:8px;right:8px;bottom:8px;padding:5px 8px;border-radius:11px;background:rgba(7,26,17,.74);color:#FBF6E6;font:700 11px/1.3 Inter,sans-serif;text-align:center}
.cm-pill i{display:block;height:4px;margin-top:4px;border-radius:4px;overflow:hidden;background:rgba(255,255,255,.18)}
.cm-pill i::before{content:"";display:block;height:100%;width:var(--p,3%);border-radius:4px;background:linear-gradient(90deg,#15B165,#E7C879);transition:width 1.4s linear}
.cm-panel{position:absolute;z-index:3;left:12px;right:12px;bottom:12px;max-width:440px;margin-inline:auto;padding:12px 16px 8px;border-radius:18px;background:rgba(7,26,17,.8);color:#FBF6E6;box-shadow:inset 0 0 0 1px rgba(231,200,121,.35)}
.cm-panel b{display:block;font:800 15px/1.25 Poppins,sans-serif}
.cm-panel>span:not(.hpb){display:block;margin-top:2px;font:500 12px/1.4 Inter,sans-serif;color:rgba(251,246,230,.8)}
.pc-stage .cm-rev:not(.raw) img{object-fit:contain;object-position:50% 100%}
.cm-run{display:block;width:min(100%,300px);margin:6px auto 0}
@media(prefers-reduced-motion:reduce){.cm-beam,.cm-edge,.cm-now-txt small i{animation:none}.cm-rev .cm-lit,.cm-edge{transition:none}}
`;
