/* THE SIGN-IN SCREEN'S PREMIERE (the owner, 2026-12-22, of the old board of bulbs and posters: "This also needs totally redone to fit
 * theme"): the Movie Maker home's own look around the ticket — the line, the cast standing behind tonight's film under the gold
 * rosette, the film between its neighbours, and under it all a shelf of covers. The ticket itself is not touched (AuthLobby.tsx).
 * Only the app's own showcase art and stock cast; nothing here is a link (a visitor has nowhere to go yet). */
import { useEffect, useState, type CSSProperties } from "react";

type T = (source: string) => string;
type Reel = { key: string; name: string; still: string; clip: string; at?: string };
const L = "/landing/";
/** tonight's films, one after another — an ad among them: the app is not films alone */
export const LOBBY_REEL: readonly Reel[] = [
  { key: "comedy", name: "Comedy", still: `${L}lobby-comedy.jpg?v=2`, clip: `${L}film-loop-comedy-tall.mp4?v=6`, at: "50% 34%" },
  { key: "music", name: "Music Video", still: `${L}lobby-music.jpg`, clip: `${L}lobby-music.mp4` },
  { key: "ad", name: "Ad Maker", still: `${L}lobby-ad.jpg?v=1`, clip: `${L}lobby-ad.mp4?v=1`, at: "50% 30%" },
  { key: "horror", name: "Horror", still: `${L}lobby-horror.jpg`, clip: `${L}film-loop-horror2-tall.mp4?v=6`, at: "50% 42%" },
  { key: "kids", name: "Kids Cartoon", still: `${L}film-loop-kidstv.jpg?v=5`, clip: `${L}film-loop-kidstv.mp4?v=5` },
];
/** who stands behind it — stock cast only: [id, height as a share of the row] */
export const LOBBY_CAST: ReadonlyArray<readonly [string, number]> = [["omar", 97], ["mei", 91], ["pip", 60], ["rosa", 88], ["keeper", 102]];
/** WHAT PEOPLE COME FOR — five, big, each saying what it is (the owner, 2026-12-22, after his tester: "each person come on site clearly
 *  show what purpose of this app"; his list, in his order: Music Videos, Kids Cartoons, Acted films, Narrated clips, Ad Maker). Eight small
 *  covers stood here, half of them things nobody signs up for. */
export const LOBBY_SHELF: ReadonlyArray<{ name: string; line: string; pic: string; /** its living loop, over the still */ clip?: string; at?: string }> = [
  { name: "Music Videos", line: "Your artist sings on camera", pic: `${L}lobby-music.jpg`, clip: `${L}lobby-music.mp4`, at: "42% 30%" },
  { name: "Kids Cartoons", line: "Stories and sing-alongs", pic: `${L}lobby-kids.jpg`, clip: `${L}film-loop-kidstv.mp4?v=5`, at: "22% 50%" },
  { name: "Acted Films", line: "Our cast plays your story", pic: `${L}lobby-acted.jpg`, clip: `${L}lobby-acted.mp4`, at: "60% 30%" },
  { name: "Narrated Clips", line: "Facts, history, scary stories", pic: `${L}lobby-history.jpg`, clip: `${L}lobby-history.mp4`, at: "50% 40%" },
  { name: "Ad Maker", line: "Ads for what you sell", pic: `${L}lobby-ad.jpg?v=1`, clip: `${L}lobby-ad.mp4?v=1`, at: "50% 34%" },
];
const TURN_MS = 6000;

export function LobbyStage({ lead, tail, live, t }: { lead: string; tail?: string; /** clips may play (never under less motion, or while saving data) */ live: boolean; t: T }) {
  const [cur, setCur] = useState(0);
  const n = LOBBY_REEL.length;
  useEffect(() => {
    if (!live) return;
    const id = window.setInterval(() => { if (document.visibilityState === "visible") setCur((c) => (c + 1) % n); }, TURN_MS);
    return () => window.clearInterval(id);
  }, [live, n]);
  return (
    <div className="lp">
      <p className="lb-line">{tail ? `${lead} ` : lead}{tail ? <em>{tail}</em> : null}</p>
      <div className="lp-st" role="img" aria-label={`${t("Now showing")}: ${LOBBY_REEL.map((r) => t(r.name)).join(", ")}`}>
        <span className="lp-rose" />
        <span className="lp-cast">{LOBBY_CAST.map(([id, h], k) => <img key={id} src={`/kits/${id}/s00.webp`} alt="" decoding="async" style={{ ["--h" as string]: `${h}%`, ["--k" as string]: k } as CSSProperties} />)}</span>
        {LOBBY_REEL.map((r, i) => {
          const o = (i - cur + n) % n;
          return (
            <span key={r.key} className={`lp-cd${o === 0 ? " is-on" : o === 1 ? " is-r" : o === n - 1 ? " is-l" : ""}`}>
              <img src={r.still} alt="" loading={i < 2 ? "eager" : "lazy"} decoding="async" style={{ objectPosition: r.at }} />
              {/* (shown only once it is really running: an iPhone saving its battery plays nothing and lays its own button on it) */}
              {o === 0 && live ? <video key={`${r.key}-v`} src={r.clip} muted autoPlay loop playsInline preload="metadata" tabIndex={-1} style={{ objectPosition: r.at }} onTimeUpdate={(e) => { if (e.currentTarget.currentTime > 0) e.currentTarget.classList.add("is-live"); }} /> : null}
              <small>{t("Now showing")}</small><b>{t(r.name)}</b>
            </span>
          );
        })}
      </div>
    </div>
  );
}
export function LobbyShelf({ live, t }: { live: boolean; t: T }) {
  const [a, b] = t("All of this,|from one sentence").split("|");
  return (
    <section className="lp-sh" aria-labelledby="lp-sh-h">
      <h2 id="lp-sh-h">{a} {b ? <em>{b}</em> : null}</h2>
      <ul>{LOBBY_SHELF.map((c) => <li key={c.name}><img src={c.pic} alt="" loading="lazy" decoding="async" style={{ objectPosition: c.at }} />{c.clip && live ? <video src={c.clip} muted autoPlay loop playsInline preload="metadata" tabIndex={-1} aria-hidden="true" style={{ objectPosition: c.at }} onTimeUpdate={(e) => { if (e.currentTarget.currentTime > 0) e.currentTarget.classList.add("is-live"); }} /> : null}<span><b>{t(c.name)}</b><small>{t(c.line)}</small></span></li>)}</ul>
    </section>
  );
}

export const LOBBY_PREMIERE_CSS = `
.lb{overflow-x:clip}
.lp{min-width:0;padding:0 16px}
.lp-st{position:relative;height:246px;margin:0 0 20px}
.lp-rose{position:absolute;left:50%;bottom:-40px;width:370px;height:370px;margin-left:-185px;background:#B08D3C;opacity:.28;-webkit-mask:url(/gstyle-rosette.svg) center/contain no-repeat;mask:url(/gstyle-rosette.svg) center/contain no-repeat;clip-path:inset(0 0 45% 0)}
.lb.is-dark .lp-rose{opacity:.42}
.lp-cast{position:absolute;inset-inline:0;bottom:130px;height:112px;display:flex;justify-content:center;align-items:flex-end;gap:3px}
.lp-cast img{height:var(--h);width:auto;filter:drop-shadow(0 6px 6px rgba(20,14,4,.3));animation:lpDrift 5s ease-in-out calc(var(--k) * -1.1s) infinite alternate}@keyframes lpDrift{to{transform:translateX(5px)}}
.lb.is-dark .lp-cast img{filter:drop-shadow(0 0 1px rgba(231,200,121,.55)) drop-shadow(0 6px 8px rgba(0,0,0,.6))}
.lp-cd{position:absolute;left:50%;bottom:0;width:256px;height:148px;margin-left:-128px;border-radius:18px;overflow:hidden;background:#0B120E;color:#fff;opacity:0;transform:scale(.72);transition:transform .7s cubic-bezier(.3,.8,.3,1),opacity .5s}
.lp-cd.is-on{z-index:3;opacity:1;transform:none;box-shadow:0 0 0 2.5px #D9B45A,0 22px 28px -18px rgba(30,20,6,.85)}
.lp-cd.is-l{z-index:1;opacity:1;transform:translateX(-52%) scale(.76)}.lp-cd.is-r{z-index:1;opacity:1;transform:translateX(52%) scale(.76)}
.lp-cd img,.lp-cd video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.lp-cd video{opacity:0;transition:opacity .4s}.lp-cd video.is-live{opacity:1}
.lp-cd::after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,rgba(4,12,8,.9),transparent 60%)}.lp-cd:not(.is-on)::after{background:rgba(4,12,8,.4)}
.lp-cd b,.lp-cd small{position:absolute;z-index:2;inset-inline-start:15px;opacity:0;transition:opacity .4s}.lp-cd.is-on b,.lp-cd.is-on small{opacity:1}
.lp-cd b{bottom:12px;font:800 22px/1.05 Poppins,sans-serif}.lp-cd small{bottom:38px;font:700 11px Inter,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#F3D98C}
.lp-sh{min-width:0;padding:30px 0 0}
.lp-sh h2{margin:0 16px 14px;font:800 26px/1.12 Poppins,sans-serif;letter-spacing:-.03em;color:var(--lb-ink)}.lp-sh h2 em{font-style:normal;color:#8F6A17}.lb.is-dark .lp-sh h2 em{color:#E7C879}
.lp-sh ul{list-style:none;display:grid;grid-template-columns:1fr 1fr;gap:11px;margin:0;padding:0 16px 26px}
.lp-sh li{position:relative;height:168px;border-radius:20px;overflow:hidden;background:#0B120E;box-shadow:0 0 0 2px #D9B45A,0 18px 24px -17px rgba(40,28,8,.85)}.lp-sh li:first-child{grid-column:1/-1;height:204px}
.lp-sh li img,.lp-sh li video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.lp-sh li video{opacity:0;transition:opacity .4s}.lp-sh li video.is-live{opacity:1}.lp-sh li::after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,rgba(4,12,8,.94),rgba(4,12,8,.5) 34%,transparent 66%)}
.lp-sh li span{position:absolute;z-index:2;inset-inline:14px 10px;bottom:13px;color:#fff}
.lp-sh li b{display:block;font:800 19px/1.08 Poppins,sans-serif;letter-spacing:-.02em}.lp-sh li small{display:block;margin-top:4px;font:600 12.5px/1.3 Inter,sans-serif;color:#F3E3B4}.lp-sh li:first-child b{font-size:27px}
@media(min-width:960px){
  .lp{padding:0}.lp .lb-line{font-size:clamp(34px,3.7vw,54px);line-height:1.04;letter-spacing:-.035em;margin:0}
  .lp-st{height:min(404px,46vh);margin:4px 0 0;--c:min(222px,25vh)}
  .lp-rose{width:620px;height:620px;margin-left:-310px;bottom:-60px}
  .lp-cast{bottom:calc(var(--c) - 14px);height:calc(100% - var(--c) + 8px)}
  .lp-cd{width:calc(var(--c) * 1.72);height:var(--c);margin-left:calc(var(--c) * -.86);border-radius:22px}.lp-cd b{font-size:29px;bottom:17px;inset-inline-start:20px}.lp-cd small{bottom:51px;inset-inline-start:20px;font-size:12px}
  .lp-sh{grid-column:1/-1;padding:16px 0 0}.lp-sh h2{margin:0 0 14px;font-size:32px}
  .lp-sh ul{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:16px;padding:0 0 32px}.lp-sh li,.lp-sh li:first-child{grid-column:auto;height:clamp(210px,20vw,300px)}.lp-sh li b,.lp-sh li:first-child b{font-size:clamp(20px,1.9vw,27px)}.lp-sh li small{font-size:13.5px}
}
@media(prefers-reduced-motion:reduce){.lp *{animation:none!important;transition:none!important}}
`;
