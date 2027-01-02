/* THE MUSIC ROOM'S OWN PIECES (the owner, 2027-01-01: "type of video makes no sense either here. It should be a flow - tapping music video
 * should prompt what type your trying to make. then it should direct you into that control room" · "should read as Cinematic Director or
 * Studio with description and picture example" · "we need the song builder from the other section here"). Everything else in the room is
 * the other movies' own: the Where strip, the language cards, the caption cards, the length card and its engines. */
import { useEffect, useState } from "react";
import { MUSIC_PIC as pic, MUSIC_SCENE } from "./MusicPage";

type T = (source: string, params?: Record<string, string | number>) => string;
export type MusicType = { key: string; name: string; line: string; clip: string; poster: string };

/** the first screen: what kind of music video it is — then its room */
export function MusicTypes({ kept, types, onPick, onBack, t }: { /** the song they left being made, or made and not used: one tap back to it */ kept?: { title: string; line: string; href: string; live: boolean; onOpen?: () => void } | null; types: ReadonlyArray<MusicType>; onPick: (key: string) => void; onBack: () => void; t: T }) {
  const [calm, setCalm] = useState(true); // (a clip only where things may move; its picture first, always)
  useEffect(() => { setCalm(!!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches); }, []);
  return (
    <section className="mk-types" id="fr-room" aria-labelledby="mk-h">
      <style dangerouslySetInnerHTML={{ __html: MUSIC_KIT_CSS }} />
      <a className="mk-back" href="/web/film" onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); onBack(); }}><span aria-hidden="true">‹</span> {t("Movies")}</a>
      {kept ? <a className={`mk-kept${kept.live ? " is-live" : ""}`} href={kept.href} onClick={(e) => { if (!kept.onOpen || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); kept.onOpen(); }}><span className="mk-eq" aria-hidden="true"><i /><i /><i /><i /></span><span><b>{kept.title}</b><small>{kept.line}</small></span><em>{t("Open")}</em></a> : null}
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

/** WHAT KIND OF SONG: the Where strip's own cards, a tap picks it and its styles open under it, to be heard (StyleDeck.tsx: beats, so never in another language — the owner, 2027-01-02) */
export function SoundStrip({ genres, value, onPick, go, label, t }: { genres: ReadonlyArray<{ key: string; label: string }>; value: string; onPick: (key: string) => void; go: (e: { currentTarget: HTMLElement }, dir: -1 | 1) => void; label: string; t: T }) {
  return (
    <div className="hv-sec-where"><div className="hv-where-wrap">
      <style dangerouslySetInnerHTML={{ __html: MUSIC_KIT_CSS }} />
      <button type="button" className="hv-where-arrow is-prev" aria-label={t("Previous")} onClick={(e) => go(e, -1)}>‹</button>
      <div className="hv-where" role="group" aria-label={label}>
        {genres.map((g) => { const on = value === g.key; return (
          <button type="button" key={g.key} data-genre={g.key} className={`hv-place mk-sound${on ? " on" : ""}`} aria-pressed={on} onClick={() => { if (!on) onPick(g.key); }}>
            <span className="hv-place-pic" aria-hidden="true" style={{ backgroundImage: `url(${pic(MUSIC_SCENE[g.key] || "block")})` }} /><b>{t(g.label)}</b>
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
.mk-kept{display:flex;align-items:center;gap:14px;margin:4px 0 18px;padding:13px 14px 13px 18px;border-radius:16px;background:#14201A;color:#FFFDF7;text-decoration:none;}.mk-kept>span:nth-child(2){flex:1 1 auto;min-width:0;}.mk-kept b{display:block;font-size:16.5px;line-height:1.3;overflow-wrap:anywhere;}.mk-kept small{display:block;margin-top:2px;font:500 13.5px/1.35 Inter,system-ui,sans-serif;color:#C9D2CB;}.mk-kept em{flex:0 0 auto;display:grid;place-items:center;min-height:44px;padding:0 18px;border-radius:12px;background:#F5C518;color:#14201A;font-style:normal;font-weight:700;font-size:14.5px;}.mk-kept:focus-visible{outline:3px solid #C99A2E;outline-offset:3px;}
.mk-eq{display:flex;align-items:center;gap:3px;height:28px;}.mk-eq i{width:4px;height:45%;border-radius:3px;background:#F5C518;}.mk-eq i:nth-child(2){height:90%;}.mk-eq i:nth-child(3){height:60%;}.mk-kept.is-live .mk-eq i{height:100%;animation:mkEq .9s ease-in-out infinite alternate;}.mk-kept.is-live .mk-eq i:nth-child(2){animation-delay:.25s;}.mk-kept.is-live .mk-eq i:nth-child(3){animation-delay:.5s;}.mk-kept.is-live .mk-eq i:nth-child(4){animation-delay:.12s;}@keyframes mkEq{from{transform:scaleY(.2)}to{transform:scaleY(1)}}@media (prefers-reduced-motion:reduce){.mk-kept.is-live .mk-eq i{animation:none;}}
.fh.is-v2 .mk-make{display:flex;align-items:center;justify-content:center;gap:12px;width:100%;min-height:56px;margin-top:18px;padding:8px 16px;border:0;border-radius:14px;background:#0C7A46;color:#fff;font-family:Poppins,system-ui,sans-serif;text-align:start;cursor:pointer;box-shadow:0 10px 22px -14px rgba(12,122,70,.75);}.fh.is-v2 .mk-make:hover:not(:disabled):not([aria-disabled="true"]){background:#0A6A3C;}.fh.is-v2 .mk-make:active{transform:scale(.985);}
.fh.is-v2 .mk-make b{display:block;font-size:16.5px;line-height:1.2;font-weight:700;}.fh.is-v2 .mk-make small{display:block;font:500 12.5px/1.3 Inter,system-ui,sans-serif;color:rgba(255,255,255,.86);}
.fh.is-v2 .mk-make:disabled,.fh.is-v2 .mk-make[aria-disabled="true"]{background:#E3E7DC;color:#4A554E;box-shadow:none;cursor:not-allowed;}
.fh.is-v2 .mk-make[aria-disabled="true"]:not(:disabled){cursor:pointer;}.fh.is-v2 .mk-make:disabled small,.fh.is-v2 .mk-make[aria-disabled="true"] small{color:#4A554E;}
.fh.is-v2 .mk-need{margin:18px 0 0;}.fh.is-v2 .mk-need+.mk-make{margin-top:12px;}.fh.is-v2 .mk-need .hv-picked-tx{flex:1 1 0;min-width:0;font-size:14px;}
.fh.is-v2 .mk-need .mk-miss{min-height:44px;padding:0 8px;border:0;background:none;text-align:start;font:600 14.5px/1.35 Poppins,sans-serif;cursor:pointer;}.fh.is-v2 .mk-need .mk-miss:focus-visible{outline:3px solid #C99A2E;outline-offset:2px;border-radius:10px;}
.fh.is-v2 .mk-make:focus-visible{outline:3px solid #C99A2E;outline-offset:3px;}
.fh.is-v2 .mk-len .fk-len-est{display:none;}.fh.is-v2 .mk-len .fk-len .fk-len-time{color:#14201A;}
.fh.is-v2 .mk-foot .fk-len-foot{margin-top:0;}.fh.is-v2 .mk-foot .hv-lx:first-child{margin-top:0;padding-top:0;border-top:0;}
.fh.is-v2 .mk-cost{margin:14px 0 0;font:500 14px/1.5 Inter,system-ui,sans-serif;color:#4A554E;}.fh.is-v2 .mk-cost b{color:#14201A;}.fh.is-v2 .mk-cost em{display:inline-block;margin-inline-start:8px;padding:3px 10px;border-radius:99px;background:#EAF6EF;color:#0A5F37;font:700 12.5px/1.4 Inter,system-ui,sans-serif;font-style:normal;}
.fh.is-v2 .mk-next{display:flex;align-items:flex-start;gap:9px;margin:20px 0 0;color:#4A554E;font:500 13.5px/1.45 Inter,system-ui,sans-serif;}.fh.is-v2 .mk-next svg{flex:0 0 auto;margin-top:2px;}
.mk-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;}.mk-row[data-n="3"]{grid-template-columns:repeat(3,minmax(0,1fr));}
.mk-types .mk-type{position:relative;display:flex;flex-direction:column;padding:0;border:0;border-radius:18px;overflow:hidden;background:#fff;color:var(--ink);text-align:start;cursor:pointer;box-shadow:0 0 0 1.5px #D7DCCB;transition:transform .16s,box-shadow .16s;font-family:inherit;}
.mk-types .mk-type:hover{transform:translateY(-2px);box-shadow:0 0 0 2px #0C7A46,0 14px 28px -14px rgba(12,122,70,.5);}
.mk-types .mk-type:focus-visible{outline:3px solid #C99A2E;outline-offset:3px;}
.mk-pic{position:relative;display:block;aspect-ratio:16/10;background:#1b2520;overflow:hidden;}
.mk-pic img,.mk-pic video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 34%;}
.mk-tx{display:block;padding:14px 52px 16px 16px;}[dir=rtl] .mk-tx{padding:14px 16px 16px 52px;}
.mk-tx b{display:block;font-weight:700;font-size:19px;line-height:1.2;letter-spacing:-.02em;}
.mk-tx small{display:block;margin-top:4px;font:500 14px/1.4 Inter,system-ui,sans-serif;color:#4A554E;}
.mk-go{position:absolute;inset-inline-end:14px;bottom:18px;display:grid;place-items:center;width:32px;height:32px;border-radius:50%;background:#0C7A46;color:#fff;font:600 19px/1 Poppins,sans-serif;font-style:normal;}[dir=rtl] .mk-go{transform:scaleX(-1);}
.fh.is-v2 .mk-sound .hv-place-pic{position:relative;overflow:hidden;background-position:50% 22%;}
.fh.is-v2 .mk-deck{display:grid;grid-template-columns:minmax(150px,33%) minmax(0,1fr);margin-top:10px;border-radius:20px;overflow:hidden;background:#101A15;color:#FFFDF7;font-family:Poppins,system-ui,sans-serif;text-align:start;box-shadow:0 22px 40px -24px rgba(16,26,21,.9);}
.mk-cov{position:relative;min-height:190px;overflow:hidden;background:#1B2822;}.mk-cov img,.mk-cov video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 24%;}.mk-cov::after{content:"";position:absolute;inset:0;background:linear-gradient(rgba(16,26,21,0) 38%,rgba(16,26,21,.94));}
.fh.is-v2 .mk-cov>span{position:absolute;z-index:1;left:16px;right:12px;bottom:16px;}.mk-cov em{display:block;font:600 13px/1.3 Poppins,sans-serif;color:#F2D27A;}.mk-cov b{display:block;margin-top:2px;font-weight:700;font-size:clamp(23px,2.5vw,31px);line-height:1.08;letter-spacing:-.03em;color:#fff;overflow-wrap:anywhere;}.mk-cov small{display:block;margin-top:5px;font:500 13px/1.35 Inter,sans-serif;color:#DDE5DF;}
.mk-tracks{padding:8px;min-width:0;}
.fh.is-v2 .mk-deck .mk-track{display:grid;grid-template-columns:36px minmax(0,1fr) 72px 58px;align-items:center;gap:12px;width:100%;min-height:52px;padding:7px 10px;border:0;border-radius:12px;background:none;box-shadow:none;color:#FFFDF7;text-align:start;cursor:pointer;font-family:inherit;transition:background .15s;}
.fh.is-v2 .mk-deck .mk-track.is-any{grid-template-columns:36px minmax(0,1fr);}.fh.is-v2 .mk-deck .mk-track:hover{background:#18251E;}.fh.is-v2 .mk-deck .mk-track.on{background:#1F3027;}
.fh.is-v2 .mk-deck .mk-track:focus-visible{outline:3px solid #F2D27A;outline-offset:-2px;}
.mk-dot{display:grid;place-items:center;width:36px;height:36px;border-radius:50%;background:#26352D;color:#FFFDF7;}.mk-dot svg{display:block;width:16px;height:16px;fill:currentColor;}.mk-dot .mk-mix{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;}.mk-track.on .mk-dot{background:#F2D27A;color:#14201A;}
.mk-track b{display:block;font-weight:600;font-size:15px;line-height:1.25;color:inherit;}.mk-track.on b{color:#F2D27A;}.mk-track small{display:block;font:500 12.5px/1.35 Inter,sans-serif;color:#B4C0B8;}.mk-track u{text-decoration:none;font:500 12.5px/1 Inter,sans-serif;color:#B4C0B8;text-align:end;white-space:nowrap;}
.mk-wv{display:flex;align-items:center;gap:1.5px;height:26px;}.mk-wv i{flex:1;min-width:0;border-radius:2px;background:#52625A;}.mk-wv i.on{background:#F2D27A;}
.fh.is-v2 .mk-deck .mk-say{grid-column:1/-1;display:flex;align-items:center;gap:10px;margin:0;padding:4px 16px;border-top:1px solid #24332B;}.mk-say svg{flex:0 0 auto;width:20px;height:20px;fill:none;stroke:#F2D27A;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round;}
.fh.is-v2 .mk-deck .mk-say input.hv-mv-beatbox{flex:1 1 auto;min-width:0;min-height:50px;margin:0;padding:0;border:0;background:none;box-shadow:none;outline:0;color:#FFFDF7;font:500 16px/1.3 Inter,sans-serif;text-overflow:ellipsis;}.fh.is-v2 .mk-deck .mk-say input::placeholder{color:#B4C0B8;opacity:1;}.fh.is-v2 .mk-deck .mk-say:focus-within{box-shadow:inset 0 0 0 2px #F2D27A;border-radius:0 0 20px 20px;}
.fh.is-v2 .mk-sheet{padding:16px 18px 12px;border-radius:18px;background:#fff;box-shadow:inset 0 0 0 1.5px #DDD5BF;text-align:start;}.mk-sheet>b{display:block;font-weight:700;font-size:19px;line-height:1.25;letter-spacing:-.02em;color:#14201A;}
.fh.is-v2 .mk-sheet textarea{display:block;width:100%;margin:8px 0 0;padding:0;border:0;background:none;box-shadow:none;color:#14201A;font:500 16px/1.75 Poppins,system-ui,sans-serif;resize:vertical;field-sizing:content;min-height:170px;max-height:70svh;}.fh.is-v2 .mk-sheet textarea:focus-visible{outline:3px solid rgba(12,122,70,.4);outline-offset:6px;border-radius:8px;}
.mk-sheet-ft{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:8px;border-top:1px solid #EAE4D4;}.mk-sheet-ft small{font:500 13px/1.4 Inter,sans-serif;color:#4A554E;}
.fh.is-v2 .mk-sheet .mk-again{flex:0 0 auto;min-height:46px;padding:0 4px;border:0;background:none;color:#0C7A46;font:600 14.5px Poppins,sans-serif;cursor:pointer;text-decoration:underline;text-underline-offset:4px;}
.mk-ask{display:flex;gap:8px;padding:2px 0 6px;}.fh.is-v2 .mk-ask input{flex:1 1 auto;min-width:0;min-height:48px;margin:0;padding:0 13px;border:1.5px solid #DDD5BF;border-radius:14px;background:#FFFDF7;color:#14201A;font:500 16px Inter,sans-serif;}.fh.is-v2 .mk-ask button{flex:0 0 auto;min-height:48px;padding:0 20px;border:0;border-radius:14px;background:#fff;box-shadow:inset 0 0 0 1.5px #DDD5BF;color:#14201A;font:700 14.5px/1.2 Poppins,system-ui,sans-serif;cursor:pointer;}
.fh.is-v2 .mk-h3{margin:24px 0 12px;font:700 17px/1.25 Poppins,system-ui,sans-serif;letter-spacing:-.01em;color:#14201A;}.mk-h3 small{display:block;margin:2px 0 0;font:500 13.5px/1.45 Inter,system-ui,sans-serif;color:#4A554E;}
@media(max-width:700px){.fh.is-v2 .mk-deck{grid-template-columns:1fr;}.mk-cov{min-height:0;height:172px;}.mk-cov b{font-size:27px;}.fh.is-v2 .mk-deck .mk-track{grid-template-columns:36px minmax(0,1fr) auto;gap:11px;}.mk-wv{display:none;}.fh.is-v2 .mk-sheet{padding:14px 14px 8px;}}
.fh.is-v2 .hv-sec-song .mk-sub{display:block;margin:20px 0 8px;font:800 14.5px/1.3 Poppins,system-ui,sans-serif;color:#14201A;}
.fh.is-v2 .hv-sec-song .hv-songsrc{grid-template-columns:repeat(3,minmax(0,1fr));}
.fh.is-v2 .hv-sec-song .hv-src{flex-direction:column;align-items:flex-start;gap:9px;padding:13px;}.fh.is-v2 .hv-sec-song .hv-src-ico{width:38px;height:38px;border-radius:12px;}
.fh.is-v2 .hv-sec-song .fh-idea{margin-top:12px;min-height:76px;}.fh.is-v2 .hv-sec-song .hv-words-box{min-height:170px;}
.fh.is-v2 .mk-typeline{display:flex;align-items:center;gap:12px;margin:0 0 10px;padding:0;background:none;box-shadow:none;border-radius:0;color:#14201A;font-family:Poppins,system-ui,sans-serif;}
.mk-typeline img{flex:0 0 auto;width:48px;height:34px;border-radius:8px;object-fit:cover;object-position:50% 24%;}.mk-typeline span{flex:1 1 auto;min-width:0;}.mk-typeline b{display:block;font-size:15px;line-height:1.25;}.mk-typeline small{display:none;}.mk-typeline em{display:block;margin-bottom:1px;font:700 12px/1.2 Poppins,system-ui,sans-serif;font-style:normal;letter-spacing:.06em;text-transform:uppercase;color:#4A554E;}
.fh.is-v2 .mk-typeline button{position:relative;flex:0 0 auto;display:inline-flex;align-items:center;min-height:36px;padding:0 14px;border:0;border-radius:999px;background:#EAF6EF;color:#0A5F37;font:700 13px/1 Poppins,system-ui,sans-serif;cursor:pointer;}.fh.is-v2 .mk-typeline button::after{content:"";position:absolute;inset:-4px;}.fh.is-v2 .mk-typeline button:focus-visible{outline:3px solid #C99A2E;outline-offset:2px;}
@media(max-width:700px){.mk-types{padding:10px 16px 28px;border-radius:16px;}.mk-row,.mk-row[data-n="3"]{grid-template-columns:1fr;gap:12px;}.mk-types .mk-type{flex-direction:row;align-items:stretch;min-height:128px;}.mk-pic{flex:0 0 42%;aspect-ratio:auto;}.mk-tx{padding:14px 14px 44px;}.mk-tx b{font-size:17.5px;}.mk-tx small{font-size:13.5px;}.mk-go{bottom:10px;width:28px;height:28px;font-size:17px;}
.fh.is-v2 .hv-sec-song .hv-songsrc{grid-template-columns:1fr;gap:8px;}.fh.is-v2 .hv-sec-song .hv-src{flex-direction:row;align-items:center;min-height:64px;padding:10px 12px;}.mk-typeline small{display:none;}}
@media(prefers-reduced-motion:reduce){.mk-types .mk-type{transition:none;}}
/* ───────── THE MUSIC ROOM, DRESSED (the owner, 2027-01-02: "Make it look good, and function" · "I want to be blown away") — this room only:
   every step a card with a plain heading, one way of showing what is picked, the two parts on one dark rail. ───────── */
.fh.is-v2 .mvp-tabs{position:relative;isolation:isolate;display:grid;grid-template-columns:1fr 1fr;gap:0;margin:6px 0 4px;padding:6px;border-radius:20px;background:#14201A;box-shadow:0 18px 30px -22px rgba(20,32,26,.95);scroll-margin-top:84px;}
.fh.is-v2 .mvp-tabs::before{content:"";position:absolute;z-index:-1;top:6px;bottom:6px;inset-inline-start:6px;width:calc(50% - 6px);border-radius:15px;background:#FFFDF7;box-shadow:0 6px 14px -6px rgba(0,0,0,.55);transition:transform .36s cubic-bezier(.3,1.35,.5,1);}
.fh.is-v2 .mvp-tabs[data-part="video"]::before{transform:translateX(100%);}
:root[dir="rtl"] .fh.is-v2 .mvp-tabs[data-part="video"]::before{transform:translateX(-100%);}
.fh.is-v2 .mvp-tabs button{display:flex;align-items:center;justify-content:flex-start;gap:12px;min-width:0;min-height:60px;padding:8px 14px;border:0;border-radius:15px;background:none;box-shadow:none;color:#E3EAE4;text-align:start;font-family:Poppins,system-ui,sans-serif;cursor:pointer;transition:color .2s;}
.fh.is-v2 .mvp-tabs button>span{min-width:0;}
.fh.is-v2 .mvp-tabs b{display:block;font-weight:700;font-size:17px;line-height:1.2;color:inherit;}
.fh.is-v2 .mvp-tabs small{display:block;margin-top:2px;font:500 12.5px/1.25 Inter,system-ui,sans-serif;color:inherit;opacity:.82;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.fh.is-v2 .mvp-tabs i{flex:0 0 auto;display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:rgba(255,253,247,.14);color:#FFFDF7;font:700 15px/1 Poppins,sans-serif;font-style:normal;transition:background .2s,color .2s;}
.fh.is-v2 .mvp-tabs button.on{background:none;box-shadow:none;color:#14201A;}.fh.is-v2 .mvp-tabs button.on i{background:#0C7A46;color:#fff;}
.fh.is-v2 .mvp-tabs i.is-in,.fh.is-v2 .mvp-tabs button.on i.is-in{background:#5BE49B;color:#0B1310;}
.fh.is-v2 .mvp-tabs button[aria-disabled="true"]{color:#94A099;}.fh.is-v2 .mvp-tabs button:not(.on):not([aria-disabled="true"]):hover{background:rgba(255,253,247,.07);}
@keyframes mvpIn{0%{transform:scale(.6)}60%{transform:scale(1.18)}100%{transform:scale(1)}}.fh.is-v2 .mvp-tabs i.is-in{animation:mvpIn .42s cubic-bezier(.3,1.35,.5,1);}
.fh.is-v2 .mvp-tabs button:focus-visible,.fh.is-v2 .mvp-change:focus-visible{outline:3px solid #E7C879;outline-offset:2px;}
:root .fh.is-v2[data-room="music"] .fh-room .fh-head-studio h2,:root .fh.is-v2[data-room="music"] .fh-room .fh-head-studio .fh-eyebrow{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;}
:root .fh.is-v2[data-room="music"] .fh-room .fh-head-studio{margin-bottom:2px;}
:root .fh.is-v2[data-room="music"] .fh-room .fh-pane>.fh-sec,:root .fh.is-v2[data-room="music"] .fh-room .fh-pane>.hv-sec-extras,:root .fh.is-v2[data-room="music"] .fh-room .fh-pane>.hv-sec-len{margin:12px 0 0;padding:20px;border:0;border-radius:20px;background:#FFFDF7;box-shadow:0 0 0 1px rgba(20,32,26,.05),0 16px 30px -26px rgba(20,32,26,.6);animation:mvpRise .42s cubic-bezier(.2,.8,.2,1) both;}
:root .fh.is-v2[data-room="music"] .fh-room .fh-pane>.hv-mv-dress,:root .fh.is-v2[data-room="music"] .fh-room .fh-pane>.hv-mv-lyrics,:root .fh.is-v2[data-room="music"] .fh-room .fh-pane>.hv-mv-cut{animation-delay:.06s;}:root .fh.is-v2[data-room="music"] .fh-room .fh-pane>.hv-mv-foot{animation-delay:.12s;}
@keyframes mvpRise{from{opacity:0;transform:translateY(12px);}}
:root .fh.is-v2[data-room="music"] .fh-room .hv-sec-song>.fh-lab{display:none;}
:root .fh.is-v2[data-room="music"] .fh-room .fh-pane>.hv-sec-song{order:0;margin:12px 0 0 !important;padding:0 !important;border-radius:0;background:none;box-shadow:none;animation:none;}
:root .fh.is-v2[data-room="music"] .fh-room .fh-pane>.hv-sec-song:has(>.mvp-song){padding:0 !important;background:none;box-shadow:none;}
:root .fh.is-v2[data-room="music"] .fh-room .hv-sec-song .sgs.is-room{margin:0;padding:20px;border-radius:20px;background:#FFFDF7;box-shadow:0 0 0 1px rgba(20,32,26,.05),0 16px 30px -26px rgba(20,32,26,.6);}:root .fh.is-v2[data-room="music"] .fh-room .hv-sec-song .sgs.is-room.is-yes{padding:14px;box-shadow:0 0 0 2px #0C7A46;}
:root .fh.is-v2[data-room="music"] .fh-room .hv-sec-song .hv-songsrc{margin-top:0;}
:root .fh.is-v2[data-room="music"] .fh-room .fh-lab{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin:0 0 12px;font:700 17px/1.25 Poppins,system-ui,sans-serif;letter-spacing:-.01em;text-transform:none;color:#14201A;}
:root .fh.is-v2[data-room="music"] .fh-room .fh-lab>i{display:none !important;}
:root .fh.is-v2[data-room="music"] .fh-room .hv-sec-song .mk-sub{margin:24px 0 12px;font:700 17px/1.25 Poppins,system-ui,sans-serif;letter-spacing:-.01em;}
:root .fh.is-v2[data-room="music"] .fh-room .hv-place-auto{margin:10px 0 0;font:500 13.5px/1.45 Inter,system-ui,sans-serif;color:#4A554E;}
/* ONE WAY OF SAYING "PICKED": a green edge on mint, and a tick */
:root .fh.is-v2[data-room="music"] .fh-room .hv-mv-dress .mm-outfit-seg{max-width:none;gap:10px;}
:root .fh.is-v2[data-room="music"] .fh-room .mm-outfit-seg button{position:relative;min-height:52px;font-size:14.5px;border:0;border-radius:14px;background:#fff;box-shadow:inset 0 0 0 1.5px #DDD5BF;}
:root .fh.is-v2[data-room="music"] .fh-room .mm-outfit-seg button.on,:root .fh.is-v2[data-room="music"] .fh-room .hv-mv-cut .hv-spot.on,:root .fh.is-v2[data-room="music"] .fh-room .fh-shape.on{background:#EAF6EF;box-shadow:inset 0 0 0 2px #0C7A46;color:#0A5F37;}:root .fh.is-v2[data-room="music"] .fh-room .hv-cap.on{box-shadow:inset 0 0 0 2px #0C7A46;}
:root .fh.is-v2[data-room="music"] .fh-room .hv-caps{grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:0;}
:root .fh.is-v2[data-room="music"] .fh-room .hv-cap{position:relative;padding:6px 6px 10px;border-radius:16px;}
:root .fh.is-v2[data-room="music"] .fh-room .hv-cap b{font-size:14.5px;}:root .fh.is-v2[data-room="music"] .fh-room .hv-cap>small.hv-cap-where{margin-top:-3px;font-size:12.5px;color:#4A554E;}
:root .fh.is-v2[data-room="music"] .fh-room .hv-sec-where .hv-place{position:relative;width:132px;border-radius:16px;font-size:13px;}
:root .fh.is-v2[data-room="music"] .fh-room .hv-cap.on::after,:root .fh.is-v2[data-room="music"] .fh-room .hv-sec-where .hv-place.on::after,:root .fh.is-v2[data-room="music"] .fh-room .mk-sound.on::after{content:"";position:absolute;top:10px;inset-inline-end:10px;width:24px;height:24px;border-radius:50%;background:#0C7A46 url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%225.5 5.75 13 13%22 fill=%22none%22 stroke=%22%23fff%22 stroke-width=%222.4%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22m8 12.2 2.7 2.7L16 9.6%22/%3E%3C/svg%3E') center/15px no-repeat;box-shadow:0 0 0 2px #FFFDF7,0 4px 10px -2px rgba(0,0,0,.45);animation:mvpPop .3s cubic-bezier(.3,1.5,.5,1);}
@keyframes mvpPop{from{transform:scale(.4);opacity:0;}}
:root .fh.is-v2[data-room="music"] .fh-room .hv-mv-cut .hv-spots{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:10px;margin:0;}
:root .fh.is-v2[data-room="music"] .fh-room .hv-mv-cut .hv-spot{min-height:52px;padding:8px 10px;border:0;border-radius:14px;background:#fff;box-shadow:inset 0 0 0 1.5px #DDD5BF;font-size:14.5px;line-height:1.25;text-align:center;justify-content:center;}
:root .fh.is-v2[data-room="music"] .fh-room .hv-mv-foot .fk.fk-len,:root .fh.is-v2[data-room="music"] .fh-room .hv-sec-len .fk-len{padding:0;border:0;border-radius:0;background:none;box-shadow:none;}
:root .fh.is-v2[data-room="music"] .fh-room .mk-foot .fh-shape{min-height:52px;border-radius:14px;}
:root .fh.is-v2[data-room="music"] .fh-room .mk-cost{margin-top:16px;padding-top:14px;border-top:1px solid rgba(20,32,26,.09);font-size:14.5px;}
:root .fh.is-v2[data-room="music"] .fh-room .mk-next{margin:16px 2px 0;}
:root .fh.is-v2[data-room="music"] .fh-room .hv-picked{margin:16px 0 0;padding:10px 14px 10px 10px;border-radius:16px;background:#fff;box-shadow:inset 0 0 0 1.5px #DDD5BF;align-items:center;}:root .fh.is-v2[data-room="music"] .fh-room .hv-picked.is-missing{border:0 !important;border-radius:16px !important;background:#FFF6DC;box-shadow:inset 0 0 0 1.5px #D9B45A !important;}:root .fh.is-v2[data-room="music"] .fh-room .hv-picked .hv-picked-miss{color:#5E450D;}:root .fh.is-v2[data-room="music"] .fh-room .hv-picked-plot{font:700 14.5px/1.35 Poppins,system-ui,sans-serif;}:root .fh.is-v2[data-room="music"] .fh-room .hv-picked-tx{font:500 13.5px/1.4 Inter,system-ui,sans-serif;color:#4A554E;}
/* ONE VOICE (a reviewer, 2027-01-02): every button here is sentence case, so the last one does not shout; the stage does not say
   "Step 1" beside the switch's own 1; the line that repeated the pill above it is gone; what an engine is, said once */
:root .fh.is-v2[data-room="music"] .fh-start-go{text-transform:none;letter-spacing:0;font-size:18px;}
:root .fh.is-v2[data-room="music"] .hv-lx-h{text-transform:none;letter-spacing:0;font:700 14.5px/1.3 Poppins,system-ui,sans-serif;color:#14201A;}
:root .fh.is-v2[data-room="music"] .hv-step1 b{text-transform:none;letter-spacing:0;font-size:13px;}
:root .fh.is-v2[data-room="music"] .hv-step1 span{font-size:12px;}
:root .fh.is-v2[data-room="music"] .fh-startbar .fh-sum{display:none;}
:root .fh.is-v2[data-room="music"] .hv-lx-note{grid-column:1/-1;margin:6px 0 0;font:500 13.5px/1.45 Inter,system-ui,sans-serif;color:#4A554E;}
@media(max-width:600px){
  .fh.is-v2 .mvp-tabs button{gap:9px;min-height:56px;padding:6px 9px;}.fh.is-v2 .mvp-tabs i{width:30px;height:30px;font-size:14px;}.fh.is-v2 .mvp-tabs b{font-size:15px;}.fh.is-v2 .mvp-tabs small{font-size:12px;}
  /* (the switch never cuts its own words: only a song's name is held to one line) */
  .fh.is-v2 .mvp-tabs small:not(.is-title){white-space:normal;overflow:visible;text-overflow:clip;}
  :root .fh.is-v2[data-room="music"] .fh-room .fh-pane>.fh-sec,:root .fh.is-v2[data-room="music"] .fh-room .fh-pane>.hv-sec-extras,:root .fh.is-v2[data-room="music"] .fh-room .fh-pane>.hv-sec-len{margin-top:12px;padding:16px 14px 18px;border-radius:18px;}
  :root .fh.is-v2[data-room="music"] .fh-room .hv-caps{gap:8px;}:root .fh.is-v2[data-room="music"] .fh-room .hv-mv-cut .hv-spots{grid-auto-flow:row;grid-template-columns:repeat(2,minmax(0,1fr));}:root .fh.is-v2[data-room="music"] .fh-room .hv-mv-cut .hv-spots>.hv-spot:first-child:nth-last-child(odd){grid-column:1/-1;}
}
@media(prefers-reduced-motion:reduce){.fh.is-v2 .mvp-tabs::before{transition:none;}:root .fh.is-v2[data-room="music"] .fh-room .fh-pane>.fh-sec,:root .fh.is-v2[data-room="music"] .fh-room .fh-pane>.hv-sec-extras,:root .fh.is-v2[data-room="music"] .fh-room .hv-cap.on::after,:root .fh.is-v2[data-room="music"] .fh-room .hv-place.on::after,:root .fh.is-v2[data-room="music"] .fh-room .mk-sound.on::after{animation:none;}}
/* THE SET-UP, SAID PLAINLY (the owner, 2027-01-02): two choices, a real upload box, what a length is for, whose words */
@media(min-width:561px){:root .fh.is-v2[data-room="music"] .fh-room .hv-sec-song .hv-songsrc.is-two{grid-template-columns:repeat(2,minmax(0,1fr));}}
:root .fh.is-v2[data-room="music"] .fh-room .mk-drop{display:grid;justify-items:center;gap:6px;margin-top:12px;padding:24px 16px;border:2px dashed #BFB69B;border-radius:18px;background:#FFFDF7;text-align:center;}
:root .fh.is-v2[data-room="music"] .fh-room .mk-drop.is-in{border-style:solid;border-color:#0C7A46;background:#EAF6EF;}
:root .fh.is-v2[data-room="music"] .fh-room .mk-drop-ico{display:grid;place-items:center;width:56px;height:56px;border-radius:50%;background:#EAF6EF;color:#0A6A3C;}
:root .fh.is-v2[data-room="music"] .fh-room .mk-drop.is-in .mk-drop-ico{background:#0C7A46;color:#fff;}
:root .fh.is-v2[data-room="music"] .fh-room .mk-drop b{font:800 17px/1.25 Poppins,system-ui,sans-serif;color:#14201A;overflow-wrap:anywhere;}
:root .fh.is-v2[data-room="music"] .fh-room .mk-drop small{font:500 13.5px/1.4 Inter,system-ui,sans-serif;color:#4A554E;}
:root .fh.is-v2[data-room="music"] .fh-room .mk-drop-btn{margin-top:8px;min-height:48px;padding:0 24px;border:0;border-radius:14px;background:#0C7A46;color:#fff;font:700 14.5px Poppins,system-ui,sans-serif;cursor:pointer;}:root .fh.is-v2[data-room="music"] .fh-room .mk-drop.is-in .mk-drop-btn{background:#fff;box-shadow:inset 0 0 0 1.5px #DDD5BF;color:#14201A;}
:root .fh.is-v2[data-room="music"] .fh-room .mk-drop-btn:disabled{opacity:.6;cursor:default;}
:root .fh.is-v2[data-room="music"] .fh-room .mk-drop.is-over{border-color:#0C7A46;background:#EAF6EF;}
:root .fh.is-v2[data-room="music"] .fh-room .mk-drop.is-busy .mk-drop-ico{animation:mkUp 1s ease-in-out infinite alternate;}
@keyframes mkUp{from{transform:translateY(3px);opacity:.55}to{transform:translateY(-3px);opacity:1}}
:root .fh.is-v2[data-room="music"] .fh-room .mk-drop .fs-err{margin:4px 0 0;font:600 14px/1.4 Inter,system-ui,sans-serif;color:#A33A1E;}
.fh.is-v2[data-room="music"] .wr-time{font:600 13px/1.2 Inter,system-ui,sans-serif;}
@media(prefers-reduced-motion:reduce){:root .fh.is-v2[data-room="music"] .fh-room .mk-drop.is-busy .mk-drop-ico,.fh.is-v2 .mvp-tabs i.is-in{animation:none;}}
:root .fh.is-v2[data-room="music"] .fh-room .mk-len-use{margin:8px 2px 0;font:500 13.5px/1.45 Inter,system-ui,sans-serif;color:#4A554E;}
:root .fh.is-v2[data-room="music"] .fh-room .mk-box{min-height:88px;padding:12px 14px;border-radius:14px;background:#fff;box-shadow:inset 0 0 0 1.5px #DDD5BF;font-size:16px;line-height:1.45;}:root .fh.is-v2[data-room="music"] .fh-room .mk-box:focus{box-shadow:inset 0 0 0 2px #0C7A46;}
:root .fh.is-v2[data-room="music"] .fh-room .mk-box-hint{margin:6px 2px 10px;font:500 13.5px/1.45 Inter,system-ui,sans-serif;color:#4A554E;}
:root .fh.is-v2[data-room="music"] .fh-room .mk-box + .mk-words{margin-top:10px;}
:root .fh.is-v2[data-room="music"] .fh-room .mk-words{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:0 0 10px;}
:root .fh.is-v2[data-room="music"] .fh-room .mk-words button{display:block;min-height:66px;padding:10px 13px;border:0;border-radius:14px;background:#fff;box-shadow:inset 0 0 0 1.5px #DDD5BF;color:#14201A;text-align:start;cursor:pointer;}
:root .fh.is-v2[data-room="music"] .fh-room .mk-words button b{display:block;font:700 15px/1.25 Poppins,system-ui,sans-serif;}
:root .fh.is-v2[data-room="music"] .fh-room .mk-words button small{display:block;margin-top:3px;font:500 12.5px/1.35 Inter,system-ui,sans-serif;color:#4A554E;}
:root .fh.is-v2[data-room="music"] .fh-room .mk-words button[aria-pressed=true]{background:#EAF6EF;box-shadow:inset 0 0 0 2px #0C7A46;}
@media(max-width:480px){:root .fh.is-v2[data-room="music"] .fh-room .mk-words{grid-template-columns:1fr;}}
/* the tips, under the stage: a strip of the page's cream with the cat whole and his words beside him. (It is drawn last in the house;
   below the desktop layout the house is one column in this order: the stage, the tips, the controls.) */
@media(max-width:1023.98px){
  .fh.is-v2[data-room="music"]{display:grid;grid-template-columns:minmax(0,1fr);}
  .fh.is-v2[data-room="music"]>.fh-hall{grid-row:1;}
  .fh.is-v2[data-room="music"]>.fh-undertip{grid-row:2;}
  .fh.is-v2[data-room="music"]>.fh-room{grid-row:3;}
}
.fh.is-v2>.fh-undertip{background:#F6F2E6;padding:10px 16px;border-bottom:1px solid #E6DFCB;}
.fh.is-v2>.fh-undertip .fh-tip{display:flex;align-items:center;gap:10px;margin:0;max-width:640px;margin-inline:auto;}
.fh.is-v2>.fh-undertip .fh-tip-pet{width:64px;height:64px;}
.fh.is-v2>.fh-undertip .fh-tip-bub{max-width:none;background:#fff;}
.fh.is-v2>.fh-undertip .fh-tip-bub::after{border-right-color:#fff;}
@media(min-width:1024px){
  /* (the stage gives up the strip's height and both stay in view together while the controls scroll) */
  /* (the stage is drawn to its width: the column narrows with the height it gave up, so the name plates at its foot stay in view — measured 2027-01-02: at 1.05 wide for its height they were cut off, at .94 they were in) */
  .fh.is-v2[data-room="music"]{--fh-tiph:92px;grid-template-columns:minmax(0,calc(max(468px,100vh - var(--fh-top) - var(--fh-tiph)) * .92)) minmax(clamp(520px,42vw,640px),1fr);}
  @supports (height:100dvh){.fh.is-v2[data-room="music"]{grid-template-columns:minmax(0,calc(max(468px,100dvh - var(--fh-top) - var(--fh-tiph)) * .92)) minmax(clamp(520px,42vw,640px),1fr);}}
  .fh.is-v2[data-room="music"]>.fh-hall{grid-column:1;grid-row:1;height:calc(100vh - var(--fh-top) - var(--fh-tiph));height:calc(100dvh - var(--fh-top) - var(--fh-tiph));min-height:468px;}
  .fh.is-v2[data-room="music"]>.fh-room{grid-column:2;grid-row:1;}
  .fh.is-v2>.fh-undertip{grid-column:1;grid-row:1;align-self:start;position:sticky;top:max(468px,calc(100vh - var(--fh-top) - var(--fh-tiph)));top:max(468px,calc(100dvh - var(--fh-top) - var(--fh-tiph)));margin-top:max(468px,calc(100vh - var(--fh-top) - var(--fh-tiph)));margin-top:max(468px,calc(100dvh - var(--fh-top) - var(--fh-tiph)));height:var(--fh-tiph);box-sizing:border-box;display:flex;align-items:center;border-bottom:0;border-top:1px solid #E6DFCB;}
  .fh.is-v2>.fh-undertip .fh-tip{flex:1;}
}
.fh.is-v2 .mvp-song{position:relative;}.fh.is-v2 .mvp-song .sgs-pl.is-slim{max-width:none;margin:0;}:root .fh.is-v2 .mvp-song .sgs-pl-tx{padding-inline-end:122px;}
@media(max-width:480px){:root .fh.is-v2 .mvp-song .sgs-pl-tx{padding-inline-end:120px;}:root .fh.is-v2 .mvp-song .sgs-pl-tx small{display:none;}:root .fh.is-v2 .mvp-song .sgs-pl-tx b{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;white-space:normal;overflow:hidden;line-height:1.25;}.fh.is-v2 .mvp-change{padding:0 11px;font-size:13px;}}
.fh.is-v2 .mvp-change{position:absolute;top:12px;inset-inline-end:12px;min-height:44px;padding:0 14px;border:0;border-radius:99px;background:rgba(255,253,247,.14);color:#FFFDF7;font:700 13.5px Poppins,sans-serif;cursor:pointer;}
.fh.is-v2 .mk-len .fk-len-est{display:none;}
@media(min-width:1024px){.fh.is-v2[data-room="music"] .fh-hall{grid-row:1 / span 2;align-self:start;position:sticky;top:10px;}}
/* ───────── ONE SYSTEM (eight reviewers, 2027-01-02, every fix checked against the code): green is go and picked, ink is text and playback,
   gold is the play button, one pale green; 14 for what is tapped or typed in, 16 for pictures, 20 for cards; one line round a white control;
   a step is a card; what already has an answer is one row ───────── */
:root{--mk-green:#0C7A46;--mk-green-d:#0A5F37;--mk-mint:#EAF6EF;--mk-ink:#14201A;--mk-ink2:#4A554E;--mk-cream:#FFFDF7;--mk-page:#F4F1E6;--mk-line:#DDD5BF;--mk-gold:#F5C518;--mk-warn-bg:#FFF6DC;--mk-warn:#5E450D;--mk-r-ctl:14px;--mk-r-tile:16px;--mk-r-card:20px;--mk-e1:0 0 0 1px rgba(20,32,26,.05),0 16px 30px -26px rgba(20,32,26,.6);--mk-e2:0 30px 80px -20px rgba(0,0,0,.6);}
.fh.is-v2 .mk-card{margin:12px 0 0;padding:20px;border-radius:20px;background:#FFFDF7;box-shadow:0 0 0 1px rgba(20,32,26,.05),0 16px 30px -26px rgba(20,32,26,.6);animation:mvpRise .42s cubic-bezier(.2,.8,.2,1) both;}
.fh.is-v2 .mk-card:empty,.fh.is-v2 .mk-card[hidden]{display:none;}
:root .fh.is-v2[data-room="music"] .fh-room .hv-sec-song .mk-card>:first-child{margin-top:0;}
:root .fh.is-v2[data-room="music"] .fh-room .mk-fold{display:flex;align-items:center;gap:12px;width:100%;min-height:60px;margin:14px 0 0;padding:8px 14px;border:0;border-radius:16px;background:#fff;box-shadow:inset 0 0 0 1.5px #DDD5BF;color:#14201A;text-align:start;font-family:Poppins,system-ui,sans-serif;cursor:pointer;}
:root .fh.is-v2[data-room="music"] .fh-room .mk-fold>svg{flex:0 0 auto;color:#0C7A46;}
:root .fh.is-v2[data-room="music"] .fh-room .mk-fold>span{flex:1 1 auto;min-width:0;}
:root .fh.is-v2[data-room="music"] .fh-room .mk-fold b{display:block;font-weight:700;font-size:15.5px;line-height:1.25;}
:root .fh.is-v2[data-room="music"] .fh-room .mk-fold small{display:block;margin-top:2px;font:500 13.5px/1.4 Inter,system-ui,sans-serif;color:#4A554E;overflow-wrap:anywhere;}
:root .fh.is-v2[data-room="music"] .fh-room .mk-fold em{flex:0 0 auto;display:inline-flex;align-items:center;min-height:36px;padding:0 14px;border-radius:999px;background:#EAF6EF;color:#0A5F37;font:700 13px/1 Poppins,system-ui,sans-serif;font-style:normal;}
:root .fh.is-v2[data-room="music"] .fh-room .mk-fold:hover em{background:#DCF0E4;}
:root .fh.is-v2[data-room="music"] .fh-room .mk-fold:focus-visible{outline:3px solid #C99A2E;outline-offset:2px;}
:root .fh.is-v2[data-room="music"] .fh-room .hv-sec-song>.mk-fold{min-height:68px;margin-top:12px;padding:10px 16px;border-radius:20px;background:#FFFDF7;box-shadow:0 0 0 1px rgba(20,32,26,.05),0 16px 30px -26px rgba(20,32,26,.6);}
:root .fh.is-v2[data-room="music"] .fh-room .sgs .mk-fold{margin-top:16px;}
@media(max-width:480px){:root .fh.is-v2[data-room="music"] .fh-room .mk-fold.is-long{flex-wrap:wrap;row-gap:6px;padding:10px 14px;}:root .fh.is-v2[data-room="music"] .fh-room .mk-fold.is-long>span{flex:1 1 calc(100% - 32px);}:root .fh.is-v2[data-room="music"] .fh-room .mk-fold.is-long>em{margin-inline-start:32px;}}
:root .fh.is-v2[data-room="music"] .fh-room .fh-pane>.hv-sec-extras.mk-folded{padding:4px 16px;}
:root .fh.is-v2[data-room="music"] .fh-room .fh-pane>.hv-sec-extras.mk-folded.is-open{padding-bottom:18px;}
:root .fh.is-v2[data-room="music"] .fh-room .mk-folded>.mk-fold{margin:0;padding:0;min-height:56px;background:none;box-shadow:none;border-radius:0;}
:root .fh.is-v2[data-room="music"] .fh-room .mk-folded>.mk-fold+*{margin-top:8px;}
:root .fh.is-v2[data-room="music"] .fh-room .fh-pane>.mk-folded+.mk-folded{margin-top:0;border-top-left-radius:0;border-top-right-radius:0;box-shadow:inset 0 1px 0 rgba(20,32,26,.08),0 0 0 1px rgba(20,32,26,.05),0 16px 30px -26px rgba(20,32,26,.6);}
:root .fh.is-v2[data-room="music"] .fh-room .fh-pane>.mk-folded:has(+.mk-folded:not([style])){border-bottom-left-radius:0;border-bottom-right-radius:0;}
:root .fh.is-v2[data-room="music"] .fh-room .hv-sec-song>.mk-typeline{margin:12px 2px 0;}
:root .fh.is-v2[data-room="music"] .fh-room .mk-foot .fh-shapes .fh-shape b{font:700 14.5px/1.2 Poppins,system-ui,sans-serif;}
:root .fh.is-v2[data-room="music"] .fh-room .mk-foot .hv-lx-eng .fh-shape small{font:500 12.5px/1.2 Inter,system-ui,sans-serif;color:#4A554E;}
@media(min-width:601px){:root .fh.is-v2[data-room="music"] .fh-room .mk-foot .hv-lx-eng .fh-shape b{font:700 14.5px/1.15 Poppins,system-ui,sans-serif;}}
:root .fh.is-v2[data-room="music"] .fh-room .hv-lx-res{padding:0;gap:8px;border-radius:0;background:none;}
:root .fh.is-v2[data-room="music"] .fh-room .hv-lx-res button{min-height:44px;padding:0 14px;border-radius:14px;background:#fff;box-shadow:inset 0 0 0 1.5px #DDD5BF;color:#14201A;font:700 13.5px/1 Poppins,system-ui,sans-serif;}
:root .fh.is-v2[data-room="music"] .fh-room .hv-lx-res button.on{background:#EAF6EF;box-shadow:inset 0 0 0 2px #0C7A46;color:#0A5F37;}
:root .fh.is-v2[data-room="music"] .fh-room .lgc-r button{border-radius:16px;box-shadow:inset 0 0 0 1.5px #DDD5BF;}
:root .fh.is-v2[data-room="music"] .fh-room .lgc-r .is-on{background:#EAF6EF;box-shadow:inset 0 0 0 2px #0C7A46;}
:root .fh.is-v2[data-room="music"] .fh-room .lgc-r .is-ask{background:#FFF6DC;box-shadow:inset 0 0 0 2px #C99A2E;}
:root .fh.is-v2[data-room="music"] .fh-room .lgc-c i{font-size:0;background:#0C7A46 url('data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%225.5 5.75 13 13%22 fill=%22none%22 stroke=%22%23fff%22 stroke-width=%222.4%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22%3E%3Cpath d=%22m8 12.2 2.7 2.7L16 9.6%22/%3E%3C/svg%3E') center/12px no-repeat;}
:root .fh.is-v2[data-room="music"] .fh-room .lgc{margin-top:24px;}
:root .fh.is-v2[data-room="music"] .fh-room .lgc-l{margin:0 0 12px;font:700 17px/1.25 Poppins,system-ui,sans-serif;letter-spacing:-.01em;}
:root .fh.is-v2[data-room="music"] .fh-room .hv-lx-hint{font:500 13.5px/1.45 Inter,system-ui,sans-serif;color:#4A554E;}
:root .fh.is-v2[data-room="music"] .fh-room .mk-foot .mk-cost{grid-column:1/-1;}
:root .fh.is-v2[data-room="music"] .fh-room .mk-len .fk-len{padding:14px 16px 12px;border-radius:16px;background:#fff;box-shadow:inset 0 0 0 1.5px #DDD5BF;}
:root .fh.is-v2[data-room="music"] .fh-room .hv-place-box{font-size:16px;}
:root .fh.is-v2[data-room="music"] .fh-start small{padding:0;border:0;border-radius:0;background:none;font:500 12.5px/1.3 Inter,system-ui,sans-serif;color:rgba(255,255,255,.9);white-space:normal;}
:root .fh.is-v2[data-room="music"] .fh-tray .fs-rface.on{background:#EAF6EF;box-shadow:inset 0 0 0 2px #0C7A46;}
:root .fh.is-v2[data-room="music"] .fh-tray .fs-rface.on:not(.mm-newface)::after{background:#0C7A46;box-shadow:0 0 0 2px #FFFDF7;}
:root .fh.is-v2[data-room="music"] .fh-tray.fh-drawer,:root .fh.is-v2[data-room="music"] .fh-sec>.fh-tray{background:#FFFDF7;box-shadow:0 0 0 1px rgba(20,32,26,.08),0 -18px 50px rgba(20,32,26,.35);}
:root .fh.is-v2[data-room="music"] .fh-room .mk-drop-t{display:none;}
@media(pointer:coarse){:root .fh.is-v2[data-room="music"] .fh-room .mk-drop-d{display:none;}:root .fh.is-v2[data-room="music"] .fh-room .mk-drop-t{display:inline;}}
@media(max-width:1023px){:root .fh.is-v2[data-room="music"] .fh-room .mk-len .fk-len-time{font-size:30px;}}
@media(min-width:1024px){
  :root .fh.is-v2[data-room="music"] .fh-room .hv-sec-where .hv-place.mk-sound{width:164px;padding:5px 5px 10px;border-radius:16px;}
  :root .fh.is-v2[data-room="music"] .fh-room .mk-sound .hv-place-pic{aspect-ratio:1/1;border-radius:12px;}
  :root .fh.is-v2[data-room="music"] .fh-room .mk-sound>b{font:700 14.5px/1.25 Poppins,system-ui,sans-serif;}
  :root .fh.is-v2[data-room="music"] .fh-room .mvp-song .sgs-pl.is-slim{display:flex;align-items:center;gap:16px;padding-block:12px;padding-inline:14px 140px;}
  :root .fh.is-v2[data-room="music"] .fh-room .mvp-song .sgs-pl-r{flex:1 1 auto;min-width:0;}
  :root .fh.is-v2[data-room="music"] .fh-room .mvp-song .sgs-pl-tx{padding-inline-end:0;}
  :root .fh.is-v2[data-room="music"] .fh-room .mvp-song .sgs-wave{flex:0 0 160px;margin-top:0;}
  :root .fh.is-v2[data-room="music"] .fh-room .mvp-song .sgs-tm{display:none;}
}
@media(hover:hover) and (pointer:fine){:root .fh.is-v2[data-room="music"] .fh-room .lgc-w{padding-inline:40px;}:root .fh.is-v2[data-room="music"] .fh-room .lgc-a{background:#0C7A46;color:#fff;font:700 20px/1 Poppins,sans-serif;box-shadow:0 4px 12px -4px rgba(12,122,70,.6);}:root .fh.is-v2[data-room="music"] .fh-room .lgc-a:hover{background:#095A34;}}
@media(max-width:600px){
  .fh.is-v2 .mk-card,:root .fh.is-v2[data-room="music"] .fh-room .hv-sec-song .sgs.is-room{padding:16px 14px 18px;border-radius:18px;}
  :root .fh.is-v2[data-room="music"] .fh-room .fh-pane{padding:12px 8px 16px;}
  .fh.is-v2[data-room="music"]>.fh-undertip{padding:6px 12px;}
  .fh.is-v2[data-room="music"]>.fh-undertip .fh-tip-pet{width:44px;height:44px;}
  .fh.is-v2[data-room="music"]>.fh-undertip .fh-tip-bub{display:flex;align-items:center;gap:8px;padding:8px 10px;}
  .fh.is-v2[data-room="music"]>.fh-undertip .fh-tip-tx{flex:1 1 auto;min-width:0;}
  .fh.is-v2[data-room="music"]>.fh-undertip .fh-tip-nav{flex:none;margin:0;gap:4px;}
  .fh.is-v2[data-room="music"]>.fh-undertip .fh-tip-pg{display:none;}
  :root .fh.is-v2[data-room="music"] .fh-room .mk-foot .fh-shapes .fh-shape{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-height:56px;padding:6px 4px;}
  :root .fh.is-v2[data-room="music"] .fh-room .mk-foot .fh-shapes .fh-shape b{font-size:13.5px;white-space:normal;text-align:center;}
  :root .fh.is-v2[data-room="music"] .fh-start small{flex-basis:100%;text-align:center;text-wrap:balance;}
  :root .fh.is-v2[data-room="music"] .fh-room .hv-lx-eng .fh-shape small{font-size:12px;color:#14201A;}
}
@media(max-width:600px) and (pointer:coarse){
  :root .fh.is-v2[data-room="music"] .fh-room .hv-sec-song .hv-where,:root .fh.is-v2[data-room="music"] .fh-room .hv-sec-song .lgc-r,:root .fh.is-v2[data-room="music"] .fh-room .fh-pane>.hv-sec-where .hv-where{margin-inline:-14px;padding-inline:14px;scroll-padding-inline:14px;}
}
@supports (field-sizing:content){.fh.is-v2 .mk-sheet textarea{resize:none;}}
/* A ROOM READ BY A NEWCOMER (the eight-angle review, checked fixes, 2027-01-02) */
.fh.is-v2 .mk-plan{display:flex;align-items:center;gap:10px;margin:10px 0 0;padding:8px;padding-inline-start:14px;border-radius:16px;background:#FFF6DC;color:#14201A;font:600 14.5px/1.4 Inter,system-ui,sans-serif;}.fh.is-v2 .mk-plan svg{flex:none;color:#8A6A12;}.fh.is-v2 .mk-plan span{flex:1 1 auto;min-width:0;}.fh.is-v2 .mk-plan a{flex:none;display:inline-flex;align-items:center;min-height:44px;padding:0 16px;border-radius:999px;background:#0C7A46;color:#fff;font:700 14px Poppins,system-ui,sans-serif;text-decoration:none;}.fh.is-v2 .fs-err .mk-plan-go{display:inline-flex;align-items:center;min-height:44px;padding:0 4px;font-weight:700;text-decoration:underline;text-underline-offset:3px;}.fh.is-v2 .mk-plan a:focus-visible,.fh.is-v2 .fs-err .mk-plan-go:focus-visible{outline:3px solid #C99A2E;outline-offset:2px;}
.fh.is-v2 .mk-cost s{color:#6B756E;text-decoration-thickness:1.5px;}
.fh.is-v2[data-room="music"]>.fh-undertip{scroll-margin-top:84px;}
.fh.is-v2[data-room="music"] .hv-lx-best{position:absolute;top:-10px;left:50%;transform:translateX(-50%);box-sizing:border-box;max-width:calc(100% + 8px);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:1px 8px;border-radius:999px;background:#0C7A46;color:#fff;box-shadow:0 0 0 2px #FFFDF7;font:700 10.5px/1.4 Poppins,system-ui,sans-serif;font-style:normal;pointer-events:none;}
.fh.is-v2[data-room="music"] .hv-pick .mm-autoface-img{aspect-ratio:4/3;margin:12.5% 0;}
/* (an uploaded song: the length it reads out is dark on the cream card — it was cream on cream, the film kit's colour for its dark strip) */
:root .fh.is-v2[data-room="music"] .fh-room .hv-mv-foot #fh-len .fk-len-time{color:#14201A;font-size:30px;}
@media(prefers-reduced-motion:reduce){.fh.is-v2 .mk-card{animation:none;}.fh.is-v2 .mk-make:active{transform:none;}}
/* THE REVIEW'S FINAL SPEC (eight angles, three plans, two judges — 2027-01-02): the stragglers join the room's one system */
/* the first screen on a short laptop: the two ways in are rows at every width; a short window gets the Where strip's own tile size */
@media(min-width:701px){
:root .fh.is-v2[data-room="music"] .fh-room .hv-sec-song .hv-src{flex-direction:row;align-items:center;gap:12px;min-height:72px;padding:12px 14px;}
:root .fh.is-v2[data-room="music"] .fh-room .hv-sec-song .hv-src-ico{width:44px;height:44px;border-radius:14px;}
}
@media(min-width:1024px) and (max-height:760px){
:root .fh.is-v2[data-room="music"] .fh-room .hv-sec-where .hv-place.mk-sound{width:132px;}
:root .fh.is-v2[data-room="music"] .fh-room .mk-sound .hv-place-pic{aspect-ratio:4/3;}
}
/* one line round a white control, one look for picked */
:root .fh.is-v2[data-room="music"] .fh-room .hv-src{box-shadow:inset 0 0 0 1.5px #DDD5BF;transition:background-color .15s ease,box-shadow .15s ease;}
:root .fh.is-v2[data-room="music"] .fh-room .hv-src:hover{transform:none;box-shadow:inset 0 0 0 1.5px #BFB69B;}
:root .fh.is-v2[data-room="music"] .fh-room .hv-src.on,:root .fh.is-v2[data-room="music"] .fh-room .hv-src.on:hover{background:#EAF6EF;box-shadow:inset 0 0 0 2px #0C7A46;}
:root .fh.is-v2[data-room="music"] .fh-room .hv-src-ico{background:#EAF6EF;}
:root .fh.is-v2[data-room="music"] .fh-room .hv-src.on .hv-src-ico{background:#0C7A46;color:#fff;}
:root .fh.is-v2[data-room="music"] .fh-room .hv-src:focus-visible,:root .fh.is-v2[data-room="music"] .fh-room .hv-verse-row:focus-visible{outline:3px solid #C99A2E;outline-offset:2px;}
:root .fh.is-v2[data-room="music"] .fh-room .hv-verse-row{box-shadow:inset 0 0 0 1.5px #DDD5BF;}
:root .fh.is-v2[data-room="music"] .fh-room .hv-verse-row.on{box-shadow:inset 0 0 0 2px #0C7A46;}
:root .fh.is-v2[data-room="music"] .fh-room .hv-vsw{background:#DDD5BF;}
:root .fh.is-v2[data-room="music"] .fh-room .hv-verse-row.on .hv-vsw{background:#0C7A46;}
/* "Describe a setting" is a thing you add: cream with a dashed edge, like the upload box */
:root .fh.is-v2[data-room="music"] .fh-room .hv-sec-where .hv-place-pic{border-radius:12px;}
:root .fh.is-v2[data-room="music"] .fh-room .hv-place-own .hv-place-pic{background:#FFFDF7;color:#0C7A46;outline:2px dashed #BFB69B;outline-offset:-2px;}
/* the small label over the video style, in the room's own voice */
:root .fh.is-v2[data-room="music"] .mk-typeline em{font:500 12.5px/1.3 Inter,system-ui,sans-serif;letter-spacing:0;text-transform:none;}
/* the plan notice joins the one notice style */
:root .fh.is-v2[data-room="music"] .mk-plan{box-shadow:inset 0 0 0 1.5px #D9B45A;}
/* under the lyrics box: the hint, then only what is missing (kind and length stand one card above and are said again before "Draw my scenes") */
:root .fh.is-v2[data-room="music"] .fh-room .mk-need:not(.is-missing){display:none;}
:root .fh.is-v2[data-room="music"] .fh-room .mk-need .hv-picked-faces,:root .fh.is-v2[data-room="music"] .fh-room .mk-need .hv-picked-tx{display:none;}
:root .fh.is-v2[data-room="music"] .fh-room .mk-need.is-missing{margin:12px 0 0;padding:2px 6px;}
:root .fh.is-v2[data-room="music"] .fh-room .mk-need:not(.is-missing)+.mk-make{margin-top:16px;}
:root .fh.is-v2[data-room="music"] .fh-room .mk-card>.fs-err{margin:12px 0 0;font:600 13.5px/1.45 Inter,system-ui,sans-serif;color:#A33A1E;}
/* the last button is the room's green button: flat, 14 round, no gold edge, no rosette */
:root .fh.is-v2[data-room="music"] .fh-start{min-height:56px;border-radius:14px;background:#0C7A46;box-shadow:0 10px 22px -14px rgba(12,122,70,.75);transition:background-color .15s ease,scale .16s ease;}
:root .fh.is-v2[data-room="music"] .fh-start::before,:root .fh.is-v2[data-room="music"] .fh-start::after{display:none;}
@media(hover:hover){:root .fh.is-v2[data-room="music"] .fh-start:hover{filter:none;background:#0A6A3C;box-shadow:0 10px 22px -14px rgba(12,122,70,.75);}}
:root .fh.is-v2[data-room="music"] .fh-start:focus-visible{outline:3px solid #C99A2E;outline-offset:3px;}
:root .fh.is-v2[data-room="music"] .fh-start-go{font-size:16.5px;font-weight:700;}
/* one focus ring on the lyric sheet */
.fh.is-v2 .mk-sheet textarea:focus-visible{outline-color:#C99A2E;}
/* less motion where the device asks for it */
@media(prefers-reduced-motion:reduce){
:root .fh.is-v2[data-room="music"] .fh-room .hv-sec-where .hv-place.on::after{animation:none;}
:root .fh.is-v2[data-room="music"] .fh-room .hv-src,:root .fh.is-v2[data-room="music"] .fh-room .hv-vsw,:root .fh.is-v2[data-room="music"] .fh-room .hv-vsw::after,:root .fh.is-v2[data-room="music"] .fh-start{transition:none;}
}
`;
