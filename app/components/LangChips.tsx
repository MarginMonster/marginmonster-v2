/* WHAT LANGUAGE THE FILM SPEAKS — asked in the open, every time (a tester in Pakistan, 2026-12-22, the second time he said it: "when we
 * make video they automatically select on urdu language video generation instead they show option whixh language you make video").
 * It was a small "EN ⌄" menu that quietly kept the last film's language; and with a script on the page the first pick only ASKED, in a
 * menu that had closed. Now each language is a card with its flag, in a row that slides (the owner, 2026-12-23: "needs to look better,
 * potentially with flags and a slider selector"): the one it will speak is lit and in view, and a second tap lands where the first did.
 * The flags are drawn: Windows shows a flag emoji as two letters. */
import { useEffect, useRef, type ReactNode } from "react";
import { CONTENT_LANG_NATIVE } from "../lib/content-lang";

/** each language as English names it, under its own name (somebody choosing for others may not read the script) */
const IN_ENGLISH: Record<string, string> = { es: "Spanish", fr: "French", de: "German", zh: "Chinese", hi: "Hindi", ur: "Urdu", pt: "Portuguese", pa: "Punjabi", ar: "Arabic", ko: "Korean", ja: "Japanese" };
const star = (x: number, y: number, r: number, fill: string, turn = 0): ReactNode => <polygon key={`${x}-${y}`} fill={fill} points={Array.from({ length: 10 }, (_, i) => { const a = ((i * 36 - 90 + turn) * Math.PI) / 180, k = i % 2 ? r * 0.4 : r; return `${(x + k * Math.cos(a)).toFixed(2)},${(y + k * Math.sin(a)).toFixed(2)}`; }).join(" ")} />;
const FLAGS: Record<string, ReactNode> = {
  en: <>{Array.from({ length: 7 }, (_, i) => <rect key={i} y={i * 5.14} width="36" height="2.6" fill="#B22234" />)}<rect width="19" height="18" fill="#3C3B6E" />{[4, 9.5, 15].flatMap((x) => [4, 9, 14].map((y) => star(x, y, 1.7, "#fff")))}</>,
  es: <><rect width="36" height="36" fill="#AA151B" /><rect y="9" width="36" height="18" fill="#F1BF00" /><rect x="9" y="14" width="6" height="8" rx="2" fill="#AA151B" /></>,
  fr: <><rect width="12" height="36" fill="#0055A4" /><rect x="24" width="12" height="36" fill="#EF4135" /></>,
  de: <><rect width="36" height="12" fill="#111" /><rect y="12" width="36" height="12" fill="#D00" /><rect y="24" width="36" height="12" fill="#FFCE00" /></>,
  zh: <><rect width="36" height="36" fill="#DE2910" />{star(13, 16, 6.4, "#FFDE00")}{star(23, 8.5, 2.2, "#FFDE00", 20)}{star(27, 13, 2.2, "#FFDE00", 40)}{star(27, 19.5, 2.2, "#FFDE00")}{star(23, 24.5, 2.2, "#FFDE00", 20)}</>,
  hi: <><rect width="36" height="12" fill="#FF9933" /><rect y="24" width="36" height="12" fill="#138808" /><circle cx="18" cy="18" r="4.4" fill="none" stroke="#000080" strokeWidth="1.1" /><circle cx="18" cy="18" r="1" fill="#000080" />{Array.from({ length: 12 }, (_, i) => <line key={i} x1="18" y1="18" x2={(18 + 4.2 * Math.cos((i * Math.PI) / 6)).toFixed(2)} y2={(18 + 4.2 * Math.sin((i * Math.PI) / 6)).toFixed(2)} stroke="#000080" strokeWidth=".45" />)}</>,
  ur: <><rect x="9" width="27" height="36" fill="#01411C" /><circle cx="22" cy="18" r="7.4" fill="#fff" /><circle cx="24.4" cy="15.9" r="6.5" fill="#01411C" />{star(26.6, 13.2, 2.9, "#fff", 25)}</>,
};
/* (a song is sung in more languages than a film is spoken in — mv-song.ts → SONG_LANGS. Arabic and Punjabi are many countries' own: a letter of
 *  theirs, never one country's flag) */
const letter = (ch: string, fill: string): ReactNode => <><rect width="36" height="36" fill={fill} /><text x="18" y="25" textAnchor="middle" fontSize="20" fontWeight="700" fill="#fff">{ch}</text></>;
Object.assign(FLAGS, {
  pt: <><rect width="36" height="36" fill="#009B3A" /><polygon points="18,5 33,18 18,31 3,18" fill="#FEDF00" /><circle cx="18" cy="18" r="6.6" fill="#002776" /></>,
  ja: <circle cx="18" cy="18" r="8.6" fill="#BC002D" />,
  ko: <><path d="M10 18a8 8 0 0 1 16 0z" fill="#CD2E3A" /><path d="M10 18a8 8 0 0 0 16 0z" fill="#0047A0" /><circle cx="14" cy="18" r="4" fill="#CD2E3A" /><circle cx="22" cy="18" r="4" fill="#0047A0" /></>,
  ar: letter("ع", "#0B6E4F"),
  pa: letter("ਪ", "#D9730D"),
});
const Flag = ({ code }: { code: string }) => <svg className="lgc-f" viewBox="0 0 36 36" aria-hidden="true"><rect width="36" height="36" fill="#fff" />{FLAGS[code]}</svg>;

export function LangChips({ value, armed = null, onPick, label, note = null, langs = CONTENT_LANG_NATIVE }: { value: string; /** the one tapped once, waiting for its second tap */ armed?: string | null; onPick: (code: string) => void; label: string; note?: string | null; /** the languages offered: code → its own name for itself (a film's, unless said) */ langs?: Record<string, string> }) {
  const row = useRef<HTMLDivElement>(null);
  // (the one it will speak is always in view — moved inside the row only, never the page)
  useEffect(() => {
    const r = row.current, on = r?.querySelector<HTMLElement>(`[data-lang="${armed || value}"]`);
    if (r && on) r.scrollLeft = on.offsetLeft - (r.clientWidth - on.offsetWidth) / 2;
  }, [value, armed]);
  const slide = (dir: 1 | -1) => { const r = row.current; if (r) r.scrollBy({ left: dir * (getComputedStyle(r).direction === "rtl" ? -1 : 1) * r.clientWidth * 0.7, behavior: "smooth" }); };
  return (
    <div className="lgc">
      <style dangerouslySetInnerHTML={{ __html: LANG_CHIPS_CSS }} />
      <b className="lgc-l" id="lgc-l">{label}</b>
      <div className="lgc-w">
        <button type="button" className="lgc-a is-prev" tabIndex={-1} aria-hidden="true" onClick={() => slide(-1)}>‹</button>
        <div className="lgc-r" role="group" aria-labelledby="lgc-l" ref={row}>
          {Object.entries(langs).map(([code, name]) => (
            <button key={code} type="button" data-lang={code} className={`${value === code ? "is-on" : ""}${armed === code ? " is-ask" : ""}`} aria-pressed={value === code} onClick={() => onPick(code)}>
              <span className="lgc-c"><Flag code={code} />{value === code ? <i aria-hidden="true">✓</i> : null}</span>
              <b lang={code}>{name}</b>{IN_ENGLISH[code] ? <small lang="en">{IN_ENGLISH[code]}</small> : null}
            </button>
          ))}
        </div>
        <button type="button" className="lgc-a is-next" tabIndex={-1} aria-hidden="true" onClick={() => slide(1)}>›</button>
      </div>
      {armed && note ? <p className="lgc-n" role="status">{note}</p> : null}
    </div>
  );
}

/** AUTOMATIC IS THE EASY WAY — the first card of every "Where", and the cast's "Auto-cast" (the owner, 2026-12-23: "lean into the Easy … Helpurr with big
 *  text inside saying Easy inferring it's the easy way … but it still needs to give auto vibes"): Helpurr on the job, a switch that is on */
export const AutoPic = () => (
  <svg viewBox="0 0 120 90" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style={{ display: "block", width: "100%", height: "100%", borderRadius: "inherit" }}>
    <defs><radialGradient id="easy-bg" cx=".72" cy=".62" r=".95"><stop offset="0" stopColor="#2FBF77" /><stop offset=".5" stopColor="#0C7A46" /><stop offset="1" stopColor="#06482A" /></radialGradient></defs>
    <rect width="120" height="90" fill="url(#easy-bg)" />
    {Array.from({ length: 12 }, (_, i) => <path key={i} d="M86 60 83 -40h6z" fill="#fff" opacity=".07" transform={`rotate(${i * 30} 86 60)`} />)}
    <text x="8" y="33" fontFamily="Poppins, system-ui, sans-serif" fontWeight="800" fontSize="31" letterSpacing="-1.2" fill="#FFD56B" stroke="#06361F" strokeWidth="4" paintOrder="stroke" strokeLinejoin="round">EASY</text>
    <image href="/helpurr-film.png" x="50" y="29" width="66" height="66" style={{ imageRendering: "pixelated" }} />
    <image href="/helpurr-film-blink.png" x="50" y="29" width="66" height="66" opacity="0" style={{ imageRendering: "pixelated" }}><animate attributeName="opacity" dur="5.2s" repeatCount="indefinite" calcMode="discrete" values="0;1;0" keyTimes="0;.94;.97" /></image>
    <g transform="translate(9 47)"><rect width="35" height="19" rx="9.500" fill="#FFF9E6" /><rect x="1.800" y="1.800" width="31.400" height="15.400" rx="7.700" fill="#19A862" /><circle cx="25.200" cy="9.500" r="6.200" fill="#fff" /><path d="M7.300 9.700l2.600 2.600 4.700-5.200" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></g>
    <text x="10" y="79.500" fontFamily="Inter, system-ui, sans-serif" fontWeight="800" fontSize="8.500" letterSpacing="1.400" fill="#EAF9EF">AUTO</text>
  </svg>
);

const LANG_CHIPS_CSS = `
.lgc{margin-top:16px;min-width:0}
.lgc-l{display:block;margin-bottom:9px;font:800 14.5px/1.3 Poppins,system-ui,sans-serif;color:#14201A}
.lgc-w{position:relative}
.lgc-r{position:relative;display:flex;gap:9px;margin:0 -4px;padding:4px 4px 8px;overflow-x:auto;scrollbar-width:none;overscroll-behavior-x:contain}.lgc-r::-webkit-scrollbar{display:none}
.lgc-r button{flex:0 0 96px;display:flex;flex-direction:column;align-items:center;gap:1px;min-height:104px;padding:11px 6px 9px;border:0;border-radius:18px;background:#fff;box-shadow:0 0 0 1.5px #D7DCCB;color:#14201A;cursor:pointer;transition:box-shadow .18s,background .18s,transform .18s}
.lgc-c{position:relative;display:block;width:44px;height:44px;margin-bottom:7px}.lgc-f{display:block;width:44px;height:44px;border-radius:50%;box-shadow:0 0 0 1px rgba(20,32,26,.16),0 5px 9px -4px rgba(20,32,26,.45)}
.lgc-c i{position:absolute;right:-6px;bottom:-3px;display:grid;place-items:center;width:20px;height:20px;border-radius:50%;background:#0C7A46;color:#fff;box-shadow:0 0 0 2px #fff;font:normal 800 11px/1 Inter,system-ui,sans-serif}
.lgc-r b{font:700 14px/1.35 Poppins,system-ui,sans-serif;white-space:nowrap}.lgc-r small{font:500 12px/1.3 Inter,system-ui,sans-serif;color:#5A655E}
.lgc-r .is-on{background:#EAF6EE;box-shadow:0 0 0 3px #0C7A46}.lgc-r .is-on b{color:#0A5F38}
.lgc-r .is-ask{box-shadow:0 0 0 3px #C99A2E;background:#FFF6DC}
.lgc-r button:focus-visible{outline:3px solid #C99A2E;outline-offset:2px}
.lgc-a{display:none}
@media(hover:hover) and (pointer:fine){.lgc-r button:hover{transform:translateY(-2px)}.lgc-w{padding-inline:42px}.lgc-a{position:absolute;top:50%;z-index:1;display:grid;place-items:center;width:34px;height:34px;margin-top:-19px;border:0;border-radius:50%;background:#0C7A46;color:#fff;font:700 20px/1 Poppins,sans-serif;cursor:pointer}.lgc-a.is-prev{inset-inline-start:0}.lgc-a.is-next{inset-inline-end:0}[dir=rtl] .lgc-a{transform:scaleX(-1)}}
@media(prefers-reduced-motion:reduce){.lgc-r button{transition:none}}
.lgc-n{margin:9px 0 0;padding:9px 12px;border-radius:12px;background:#FFF6DC;color:#5E450D;font:600 13px/1.4 Inter,system-ui,sans-serif}
.is-dark .lgc-l,[data-theme=dark] .lgc-l{color:#FFFDF7}
`;
