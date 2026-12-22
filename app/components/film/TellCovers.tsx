/* THE NARRATED COVERS (narrated-formats.ts; the owner, 2026-12-22 — his yes to the mock-up: "Do it all"). One cover a format, its title
 * in a lettering of its own, and at its foot what it costs a second and how long it may run. Drawn on /web/narrated and, as one row to
 * swipe, on the Movie Maker's home (FilmPremiere.tsx) in the place of the two cards and the genre pills. */
import { TELL_FORMATS, type TellFormat, type TellKey } from "../../lib/narrated-formats";

type T = (source: string, params?: Record<string, string | number>) => string;

export function TellCover({ f, rate, onPick, t }: { f: TellFormat; rate: number; onPick: (key: TellKey) => void; t: T }) {
  return (
    <a className={`tc is-${f.key}`} href={`/web/narrated?f=${f.key}`}
      onClick={(e) => { if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); onPick(f.key); }}>
      <img src={`/narrated/${f.key}.jpg`} alt="" loading="lazy" decoding="async" />
      <span className="tc-t"><b>{t(f.name)}</b><small>{t(f.line)}</small></span>
      <span className="tc-p"><span>{t("{n} tokens/sec", { n: rate })}</span><span>{t("Up to 5 min")}</span></span>
    </a>
  );
}
/** the home's row: a taste of both kinds, side by side */
const RAIL: readonly TellKey[] = ["facts", "scary", "documentary", "crime", "history", "story", "explainer", "countdown", "motivation", "lesson"];
export function TellRail({ rate, onPick, onAll, t }: { rate: number; onPick: (key: TellKey) => void; onAll: () => void; t: T }) {
  return (
    <div className="tr">
      <span className="mm-way"><b>{t("Narrated films")}</b><span>{t("One voice tells it over video or pictures. No actors.")}</span></span>
      <div className="tr-h">
        <h2>{t("Make a")} <em>{t("narrated film")}</em></h2>
        <a href="/web/narrated" onClick={(e) => { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); onAll(); }}>{t("See all {n}", { n: TELL_FORMATS.length })} ›</a>
      </div>
      <div className="tr-row">{RAIL.map((k) => TELL_FORMATS.find((f) => f.key === k)!).map((f) => <TellCover key={f.key} f={f} rate={rate} onPick={onPick} t={t} />)}</div>
    </div>
  );
}

export const TELL_FONTS = "https://fonts.googleapis.com/css2?family=Anton&family=Bebas+Neue&family=Caveat:wght@700&family=Cinzel:wght@700&family=Fraunces:ital,opsz,wght@1,9..144,700&family=IM+Fell+English+SC&family=Playfair+Display:wght@700&family=Special+Elite&family=Unbounded:wght@700&display=swap";

export const TELL_COVER_CSS = `
.tc{position:relative;display:block;aspect-ratio:3/4.35;border-radius:20px;overflow:hidden;background:#0B120E;color:#fff;text-align:start;text-decoration:none;box-shadow:0 0 0 1.5px rgba(201,154,46,.65),0 18px 24px -16px rgba(40,28,8,.75);transition:transform .25s,box-shadow .25s}
.tc>img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transition:transform 5s linear}
.tc::after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,rgba(4,12,8,.95) 9%,rgba(4,12,8,.58) 38%,transparent 64%)}
.tc:focus-visible{outline:3px solid #0C7A46;outline-offset:3px}
@media(hover:hover){.tc:hover{transform:translateY(-4px);color:#fff}.tc:hover>img{transform:scale(1.12)}}
.tc-t{position:absolute;z-index:2;inset-inline:13px 10px;bottom:50px}
.tc-t b{display:block;font:700 24px/1.05 Poppins,sans-serif;overflow-wrap:break-word}
.tc-t small{display:block;margin-top:5px;font:500 12px/1.35 Inter,sans-serif;color:rgba(255,255,255,.88)}
.tc-p{position:absolute;z-index:2;inset-inline:0;bottom:0;display:flex;justify-content:space-between;gap:4px;padding:10px 11px 11px;border-top:1px solid rgba(231,200,121,.35);font:700 11px/1.3 Inter,sans-serif;letter-spacing:-.01em;color:#F3D98C;white-space:nowrap}
.tc.is-documentary b{font:700 22px/1.05 "Playfair Display",serif}.tc.is-facts b{font:700 23px/1 Unbounded,sans-serif;letter-spacing:-.03em}
.tc.is-history b{font:700 23px/1.05 Cinzel,serif}.tc.is-crime b{font:400 25px/1 "Special Elite",monospace}.tc.is-explainer b{font:800 22px/1.02 Poppins,sans-serif;letter-spacing:-.02em}
.tc.is-countdown b{font:400 33px/.95 "Bebas Neue",sans-serif}.tc.is-scary b{font:400 29px/1 "IM Fell English SC",serif}.tc.is-motivation b{font:400 26px/1.1 Anton,sans-serif;text-transform:uppercase}
.tc.is-lesson b{font:700 33px/.9 Caveat,cursive}.tc.is-story b{font:italic 700 27px/1 Fraunces,serif}
/* (a script those letterings do not have is said in the app's own) */
:is(:lang(ur),:lang(zh)) .tc .tc-t b{font:800 22px/1.35 Poppins,sans-serif;letter-spacing:0;text-transform:none}
/* the two ways a film is told, each named at its own head */
.mm-way{display:grid;justify-items:start;gap:7px}
.mm-way>b{padding:7px 13px;border-radius:99px;background:#0C7A46;color:#FBF6E6;font:800 12.5px/1 Inter,sans-serif;letter-spacing:.02em}
.mm-way>span{font:500 14px/1.4 Inter,sans-serif;color:#4A554E}
.tr .mm-way{margin:0 clamp(14px,2.4vw,30px) 14px}.tr .mm-way>b{background:#C99A2E;color:#1E1604}
.tr{position:relative;z-index:4;margin:20px 0 8px;padding:24px 0 4px;border-radius:26px;background:linear-gradient(180deg,#FEFDF9,#F1EEE3);box-shadow:0 0 0 1px #D7DCCB,0 20px 30px -26px rgba(60,40,10,.5)}
.tr-h{display:flex;align-items:end;justify-content:space-between;gap:10px;padding:0 clamp(14px,2.4vw,30px)}
.tr-h h2{margin:0;font:800 clamp(20px,2vw,26px)/1.2 Poppins,sans-serif;letter-spacing:-.02em;color:#14201A}.tr-h em{font-style:normal;color:#9A741B}
.tr-h a{flex:none;display:inline-flex;align-items:center;min-height:44px;margin:-10px 0;font:700 13.5px Inter,sans-serif;color:#0C7A46;text-decoration:none}
.tr>p{margin:3px 0 0;padding:0 clamp(14px,2.4vw,30px);font:500 14px/1.4 Inter,sans-serif;color:#4A554E}
.tr-row{display:flex;gap:12px;overflow-x:auto;scrollbar-width:none;padding:12px clamp(14px,2.4vw,30px) 26px;scroll-snap-type:x proximity;scroll-padding-inline:16px}
.tr-row::-webkit-scrollbar{display:none}
.tr-row .tc{flex:none;width:170px;scroll-snap-align:start}
/* (a wide screen shows all ten at once: nothing to swipe, nothing cut off) */
@media(min-width:900px){.tr{padding:28px 0 10px}.tr-row{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:16px;overflow:visible}.tr-row .tc{width:auto;aspect-ratio:1/.86}.tr-row .tc>img{object-position:50% 38%}}
@media(prefers-reduced-motion:reduce){.tc,.tc>img{transition:none!important}}
`;
