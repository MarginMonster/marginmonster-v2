/* THE MUSIC ROOM'S OWN PIECES (the owner, 2027-01-01: "type of video makes no sense either here. It should be a flow - tapping music video
 * should prompt what type your trying to make. then it should direct you into that control room" · "should read as Cinematic Director or
 * Studio with description and picture example" · "we need the song builder from the other section here"). Everything else in the room is
 * the other movies' own: the Where strip, the language cards, the caption cards, the length card and its engines. */
import { useEffect, useRef, useState } from "react";
import { MUSIC_PIC as pic, MUSIC_SCENE } from "./MusicPage";

type T = (source: string, params?: Record<string, string | number>) => string;
export type MusicType = { key: string; name: string; line: string; clip: string; poster: string };

/** the first screen: what kind of music video it is — then its room */
export function MusicTypes({ types, onPick, onBack, t }: { types: ReadonlyArray<MusicType>; onPick: (key: string) => void; onBack: () => void; t: T }) {
  const [calm, setCalm] = useState(true); // (a clip only where things may move; its picture first, always)
  useEffect(() => { setCalm(!!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches); }, []);
  return (
    <section className="mk-types" id="fr-room" aria-labelledby="mk-h">
      <style dangerouslySetInnerHTML={{ __html: MUSIC_KIT_CSS }} />
      <a className="mk-back" href="/web/film" onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); onBack(); }}><span aria-hidden="true">‹</span> {t("Movies")}</a>
      <h1 id="mk-h">{t("What kind of music video?")}</h1>
      <div className="mk-row" data-n={types.length}>
        {types.map((x) => (
          <button type="button" key={x.key} className="mk-type" data-type={x.key} onClick={() => onPick(x.key)}>
            <span className="mk-pic"><img src={x.poster} alt="" decoding="async" />{calm ? null : <video src={x.clip} poster={x.poster} muted loop playsInline autoPlay preload="metadata" aria-hidden="true" ref={(v) => { if (v) { v.muted = true; v.play().catch(() => {}); } }} onError={(e) => { e.currentTarget.style.display = "none"; }} />}</span>
            <span className="mk-tx"><b>{t(x.name)}</b><small>{t(x.line)}</small></span>
            <i className="mk-go" aria-hidden="true">›</i>
          </button>
        ))}
      </div>
    </section>
  );
}

/** WHAT KIND OF SONG: the Where strip's own cards, each with a song of that kind our engine sang — a tap picks it and plays it */
export function SoundStrip({ genres, value, onPick, go, label, t }: { genres: ReadonlyArray<{ key: string; label: string }>; value: string; onPick: (key: string) => void; go: (e: { currentTarget: HTMLElement }, dir: -1 | 1) => void; label: string; t: T }) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [heard, setHeard] = useState<{ k: string; at: number } | null>(null);
  useEffect(() => () => { audio.current?.pause(); }, []);
  const hear = (k: string) => {
    audio.current?.pause();
    if (heard?.k === k) { setHeard(null); return; }
    const a = new Audio(`/music-page/s-${k}.mp3?v=2`);
    audio.current = a;
    a.ontimeupdate = () => { if (audio.current === a) setHeard({ k, at: a.duration ? a.currentTime / a.duration : 0 }); };
    a.onended = () => { if (audio.current === a) setHeard(null); };
    setHeard({ k, at: 0 });
    a.play().catch(() => { if (audio.current === a) setHeard(null); });
  };
  return (
    <div className="hv-sec-where"><div className="hv-where-wrap">
      <style dangerouslySetInnerHTML={{ __html: MUSIC_KIT_CSS }} />
      <button type="button" className="hv-where-arrow is-prev" aria-label={t("Previous")} onClick={(e) => go(e, -1)}>‹</button>
      <div className="hv-where" role="group" aria-label={label}>
        {genres.map((g) => { const on = value === g.key, at = heard?.k === g.key ? heard.at : -1; return (
          <button type="button" key={g.key} data-genre={g.key} className={`hv-place mk-sound${on ? " on" : ""}`} aria-pressed={on} onClick={() => { if (!on) onPick(g.key); hear(g.key); }}>
            <span className="hv-place-pic" aria-hidden="true" style={{ backgroundImage: `url(${pic(MUSIC_SCENE[g.key] || "block")})` }}>
              <i className="mk-play">{at >= 0 ? <svg viewBox="0 0 16 16"><path d="M4 3h3v10H4zM9 3h3v10H9z" /></svg> : <svg viewBox="0 0 16 16"><path d="M5 2.8v10.4l8-5.2z" /></svg>}</i>
              {at >= 0 ? <i className="mk-bar"><i style={{ width: `${Math.round(at * 100)}%` }} /></i> : null}
            </span><b>{t(g.label)}</b>
          </button>
        ); })}
      </div>
      <button type="button" className="hv-where-arrow is-next" aria-label={t("Next")} onClick={(e) => go(e, 1)}>›</button>
    </div></div>
  );
}

export const MUSIC_KIT_CSS = `
.mk-types{--ink:#14201A;position:relative;max-width:1180px;margin:0 auto;padding:18px 24px 40px;border-radius:20px;background:#FAF7F0;color:var(--ink);font-family:Poppins,system-ui,sans-serif;box-shadow:0 0 0 1px rgba(20,32,26,.1);}
.mk-types .mk-back{display:inline-flex;align-items:center;gap:7px;min-height:44px;font-weight:600;font-size:14.5px;color:#0C7A46;text-decoration:none;}
.mk-types h1{margin:2px 0 18px;font-weight:700;font-size:clamp(25px,3.2vw,34px);line-height:1.12;letter-spacing:-.03em;text-wrap:balance;color:var(--ink);}
.mk-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;}.mk-row[data-n="3"]{grid-template-columns:repeat(3,minmax(0,1fr));}
.mk-types .mk-type{position:relative;display:flex;flex-direction:column;padding:0;border:0;border-radius:18px;overflow:hidden;background:#fff;color:var(--ink);text-align:start;cursor:pointer;box-shadow:0 0 0 1.5px #D7DCCB;transition:transform .16s,box-shadow .16s;font-family:inherit;}
.mk-types .mk-type:hover{transform:translateY(-2px);box-shadow:0 0 0 2px #0C7A46,0 14px 28px -14px rgba(12,122,70,.5);}
.mk-types .mk-type:focus-visible{outline:3px solid #C99A2E;outline-offset:3px;}
.mk-pic{position:relative;display:block;aspect-ratio:16/10;background:#1b2520;overflow:hidden;}
.mk-pic img,.mk-pic video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 26%;}
.mk-type[data-type=studio] .mk-pic img,.mk-type[data-type=studio] .mk-pic video{object-position:50% 6%;}
.mk-tx{display:block;padding:14px 52px 16px 16px;}[dir=rtl] .mk-tx{padding:14px 16px 16px 52px;}
.mk-tx b{display:block;font-weight:700;font-size:19px;line-height:1.2;letter-spacing:-.02em;}
.mk-tx small{display:block;margin-top:4px;font:500 14px/1.4 Inter,system-ui,sans-serif;color:#4A554E;}
.mk-go{position:absolute;inset-inline-end:14px;bottom:18px;display:grid;place-items:center;width:32px;height:32px;border-radius:50%;background:#0C7A46;color:#fff;font:600 19px/1 Poppins,sans-serif;font-style:normal;}[dir=rtl] .mk-go{transform:scaleX(-1);}
.fh.is-v2 .mk-sound .hv-place-pic{position:relative;overflow:hidden;background-position:50% 22%;}
.mk-play{position:absolute;right:6px;bottom:6px;display:grid;place-items:center;width:28px;height:28px;border-radius:50%;background:rgba(10,14,12,.72);}.mk-play svg{width:13px;height:13px;fill:#F0C23B;}
.mk-bar{position:absolute;inset:auto 0 0;height:4px;background:rgba(0,0,0,.45);}.mk-bar i{display:block;height:100%;background:#F0C23B;}
.fh.is-v2 .hv-sec-song .mk-sub{display:block;margin:20px 0 8px;font:800 14.5px/1.3 Poppins,system-ui,sans-serif;color:#14201A;}
.fh.is-v2 .hv-sec-song .hv-songsrc{grid-template-columns:repeat(3,minmax(0,1fr));}
.fh.is-v2 .hv-sec-song .hv-src{flex-direction:column;align-items:flex-start;gap:9px;padding:13px;}.fh.is-v2 .hv-sec-song .hv-src-ico{width:38px;height:38px;border-radius:12px;}
.fh.is-v2 .hv-sec-song .fh-idea{margin-top:12px;min-height:76px;}.fh.is-v2 .hv-sec-song .hv-words-box{min-height:170px;}
.fh.is-v2 .mk-styles{gap:8px;margin-top:12px;}
.fh.is-v2 .hv-sec-song input.hv-mv-beatbox{min-height:52px;font-weight:500;}
.fh.is-v2 .mk-styles .hv-spots-h{flex:0 0 auto;width:auto;margin-inline-end:2px;font-weight:800;font-size:14px;color:#14201A;}
.fh.is-v2 .mk-styles .hv-spot{flex:0 0 auto;min-height:44px;padding:0 16px;font-size:14px;white-space:nowrap;}
.fh.is-v2 .mk-typeline{display:flex;align-items:center;gap:12px;margin:0 0 14px;padding:8px 14px 8px 8px;border-radius:14px;background:#fff;box-shadow:inset 0 0 0 1px #D7DCCB;color:#14201A;font-family:Poppins,sans-serif;}
.mk-typeline img{flex:0 0 auto;width:64px;height:44px;border-radius:9px;object-fit:cover;object-position:50% 24%;}.mk-typeline span{flex:1 1 auto;min-width:0;}.mk-typeline b{display:block;font-size:15px;line-height:1.25;}.mk-typeline small{display:block;font:500 12.5px/1.35 Inter,sans-serif;color:#4A554E;}
.fh.is-v2 .mk-typeline button{flex:0 0 auto;min-height:44px;padding:0 6px;border:0;background:none;color:#0C7A46;font:600 14px Poppins,sans-serif;cursor:pointer;text-decoration:underline;text-underline-offset:4px;text-decoration-color:rgba(12,122,70,.35);}
@media(max-width:700px){.mk-types{padding:10px 16px 28px;border-radius:16px;}.mk-row,.mk-row[data-n="3"]{grid-template-columns:1fr;gap:12px;}.mk-types .mk-type{flex-direction:row;align-items:stretch;min-height:128px;}.mk-pic{flex:0 0 42%;aspect-ratio:auto;}.mk-tx{padding:14px 14px 44px;}.mk-tx b{font-size:17.5px;}.mk-tx small{font-size:13.5px;}.mk-go{bottom:10px;width:28px;height:28px;font-size:17px;}
.fh.is-v2 .hv-sec-song .hv-songsrc{grid-template-columns:1fr;gap:8px;}.fh.is-v2 .hv-sec-song .hv-src{flex-direction:row;align-items:center;min-height:64px;padding:10px 12px;}.mk-typeline small{display:none;}}
@media(prefers-reduced-motion:reduce){.mk-types .mk-type{transition:none;}}
`;
