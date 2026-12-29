/* VIRAL TEMPLATES (the owner, 2026-12-23, of the four tall cards on his phone: "need to be paginated similar to the main theme. These will be
 * very important"; "With cast and actors above the cards"). One card at a time, swiped like the genres above it, its own cast standing
 * behind it, its name and its one button on top — "combine them all into a singular slider", "just as attractive as acted films": the same card, gold rosette, dust and line-up
 * as FilmPremiere, on every screen. */
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { memeImg } from "../../lib/meme-story";

type T = (source: string, params?: Record<string, string | number>) => string;
const V = 5;
const art = (f: string): string => `/viral/${f}?v=${V}`;
type Item = { key: string; /** its picture and its loop, in public/viral */ media: string; to: string; name: string; /** on the card, after "Let's create a" */ one: string; tag: string; line: string; cast: ReadonlyArray<readonly [src: string, height: number]>; busts?: true };
export const VIRAL: readonly Item[] = [
  { key: "soaps", media: "cats", to: "/web/soaps", name: "Animal Soaps", one: "Animal Soap", tag: "They act. They cry. Next episode.", line: "Betrayal, secrets and revenge, played by cats, lions and wolves.", cast: [[art("mittens.webp"), 0.95], [art("tom.webp"), 0.98], [art("snow.webp"), 0.96], [art("oscar.webp"), 0.95]] },
  // (the owner, 12-23: "Fruit soaps needs to be an additional section")
  { key: "fruit", media: "fruit", to: "/web/soaps?world=food", name: "Fruit Soaps", one: "Fruit Soap", tag: "The pit isn't yours.", line: "A cheating lime, a scheming strawberry and one very angry tomato.", cast: [[art("scarlett.webp"), 0.95], [art("lorenzo.webp"), 0.9], [art("roma.webp"), 0.95], [art("romeo.webp"), 1]] },
  { key: "memes", media: "memes2", to: "/web/meme", name: "Meme Stories", one: "Meme Story", tag: "True story. Straight faces.", line: "Real stories, told by memes. Add a song and post it.", busts: true, cast: [[memeImg("stacy", "calm"), 1], [memeImg("raven", "calm"), 1], [memeImg("nia", "calm"), 1], [memeImg("chad", "calm"), 1]] },
  { key: "texts", media: "texts", to: "/web/texts", name: "Text Stories", one: "Text Story", tag: "Nobody can stop reading.", line: "A story told in messages. It types itself out, with sound.", cast: [["/kits/mei/o0.webp?v=1", 0.95], ["/kits/omar/o0.webp?v=1", 1]] },
  { key: "sticks", media: "sticks", to: "/web/stick", name: "Stick Figures", one: "Stick Figure", tag: "Smart facts, dumb drawings.", line: "Ask a question. We look it up, draw it badly and tell it well.", cast: [[art("stick.webp"), 0.96]] },
];

/** the dust in the light: where, how big, how far into its drift */
const DUST: ReadonlyArray<readonly [number, number, number, number]> = Array.from({ length: 26 }, (_, i) => [(i * 37 + 11) % 100, (i * 53 + 7) % 96, 3 + (i * 7) % 5, (i * 1.7) % 14]);

export function ViralTemplates({ t }: { t: T }) {
  const [cur, setCur] = useState(0);
  const [narrow, setNarrow] = useState(false);
  const [calm, setCalm] = useState(false);
  const [ready, setReady] = useState(false);
  const from = useRef<{ x: number; y: number } | null>(null), swiped = useRef(false);
  const n = VIRAL.length, W = narrow ? 210 : 350, at = VIRAL[cur];
  const go = (i: number) => setCur(((i % n) + n) % n);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 760px)"), set = () => setNarrow(mq.matches);
    setCalm(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    setReady(true); set(); mq.addEventListener("change", set);
    return () => mq.removeEventListener("change", set);
  }, []);
  const down = (e: PointerEvent) => { from.current = { x: e.clientX, y: e.clientY }; swiped.current = false; };
  const up = (e: PointerEvent) => {
    const f = from.current; from.current = null;
    if (!f) return;
    const dx = e.clientX - f.x;
    if (Math.abs(dx) > 34 && Math.abs(dx) > Math.abs(e.clientY - f.y)) { swiped.current = true; go(cur + (dx < 0 ? 1 : -1)); }
  };
  return (
    <section className="vt" aria-label={t("Viral Templates")}>
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <span className="vt-dust" aria-hidden="true">{DUST.map(([x, y, r, d], k) => <i key={k} style={{ left: `${x}%`, top: `${y}%`, width: r, height: r, animationDelay: `-${d}s` }} />)}</span>
      <div className="vt-top">
      <p className="vt-k">{t("Viral Templates")}</p>
      <h2 key={at.key}>{t(at.name)}</h2>
      <p className="vt-l">{t(at.line)}</p>
      <a className="vt-go" href={at.to}>{t("Make one")}</a>
      </div>
      <div className={`vt-cast${at.busts ? " is-busts" : ""}`} key={`c-${at.key}`} aria-hidden="true">
        <span className="vt-rose" />
        {at.key === "texts" ? <><i className="vt-b is-in">Did you see him leave?</i><i className="vt-b is-me">who</i></> : null}
        {at.cast.map(([src, h], k) => <img key={src} src={src} alt="" style={{ height: `${h * 100}%`, animationDelay: `${k * 80}ms` }} draggable={false} />)}
      </div>
      <div className="vt-flow" onPointerDown={down} onPointerUp={up} onPointerCancel={() => { from.current = null; }}>
        {VIRAL.map((it, i) => {
          let o = ((i - cur) % n + n) % n; if (o > n / 2) o -= n;
          const a = Math.abs(o);
          return (
            <button key={it.key} type="button" className={o === 0 ? "is-on" : ""} aria-label={t(it.name)} aria-current={o === 0}
              style={{ transform: `translateX(${o * W}px) scale(${o === 0 ? 1 : 0.78})`, zIndex: 10 - a, opacity: a > 1 ? 0 : 1, pointerEvents: a > 1 ? "none" : "auto" }}
              onClick={() => { if (swiped.current) { swiped.current = false; return; } if (o === 0) window.location.assign(it.to); else go(i); }}>
              <img src={art(`${it.media}.jpg`)} alt="" loading="lazy" draggable={false} />
              {ready && !calm && o === 0 ? <video src={art(`${it.media}.mp4`)} autoPlay muted loop playsInline aria-hidden="true" onTimeUpdate={(e) => { if (e.currentTarget.currentTime > 0) e.currentTarget.classList.add("is-live"); }} /> : null}
              <b><small>{/^[aeiou]/i.test(it.one) ? t("Let's create an") : t("Let's create a")}</small>{t(it.one)}<em>{t(it.tag)}</em></b>
            </button>
          );
        })}
        <button type="button" className="vt-ar is-l" aria-label={t("Previous template")} onClick={() => go(cur - 1)}>‹</button>
        <button type="button" className="vt-ar is-r" aria-label={t("Next template")} onClick={() => go(cur + 1)}>›</button>
      </div>
      <p className="vt-at" role="status">{cur + 1} / {n}</p>
    </section>
  );
}

const CSS = `
.vt{position:relative;overflow:hidden;margin:20px 0 10px;padding:26px clamp(18px,2.6vw,34px) 18px;border-radius:24px;background:radial-gradient(130% 90% at 50% 0,#FEFDF9,#F1EEE3 80%);box-shadow:0 6px 22px rgba(12,122,70,.08),inset 0 0 0 1px #D7DCCB;color:#14201A}
.vt-dust{position:absolute;inset:0;z-index:0;pointer-events:none}.vt-dust i{position:absolute;border-radius:50%;background:#C99A2E;opacity:.4;animation:vt-dr 14s linear infinite}.vt-dust i:nth-child(3n){background:#0C7A46;opacity:.28}
@keyframes vt-dr{0%{transform:translate(0,26px);opacity:0}20%{opacity:.5}80%{opacity:.4}100%{transform:translate(12px,-60px);opacity:0}}
.vt-top{position:relative;z-index:4;max-width:50%;min-height:236px}
.vt-k{margin:0;font:800 12.5px Inter,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#7D5C12}
.vt h2{margin:5px 0 0;font:800 clamp(33px,4.6vw,58px)/1.04 Poppins,sans-serif;letter-spacing:-.03em;color:#0A5F38;animation:vt-in .4s ease both}
.vt-l{margin:8px 0 0;max-width:440px;font:500 16px/1.45 Inter,sans-serif;color:#4A554E}
.vt-go{display:inline-flex;align-items:center;justify-content:center;min-height:52px;margin-top:16px;padding:0 34px;border-radius:99px;background:#0C7A46;color:#fff;font:800 16px Inter,sans-serif;text-decoration:none;box-shadow:0 14px 22px -14px rgba(12,122,70,.9)}.vt-go:hover{color:#fff;background:#0A6A3D}
.vt-cast{position:absolute;z-index:1;top:26px;inset-inline-end:clamp(10px,3vw,46px);width:46%;height:300px;display:flex;align-items:flex-end;justify-content:center;gap:4px;isolation:isolate}
.vt-rose{position:absolute;z-index:-1;left:50%;bottom:-280px;width:560px;height:560px;margin-left:-280px;background:#B08D3C;opacity:.26;-webkit-mask:url(/gstyle-rosette.svg) center/contain no-repeat;mask:url(/gstyle-rosette.svg) center/contain no-repeat;animation:vt-sp 90s linear infinite}@keyframes vt-sp{to{transform:rotate(1turn)}}
.vt-cast img{display:block;width:auto;max-width:none;margin:0 -4px;filter:drop-shadow(0 12px 14px rgba(40,30,10,.22));animation:vt-up .5s cubic-bezier(.2,.8,.2,1) both}
.vt-cast.is-busts img{margin:0 -42px}
.vt-b{position:absolute;z-index:2;top:26px;padding:9px 14px;border-radius:18px;font:normal 500 14px/1.25 Inter,sans-serif;box-shadow:0 8px 14px -8px rgba(20,32,26,.5);animation:vt-up .5s .3s both}.vt-b.is-in{left:0;background:#E9E9EB;color:#14201A;border-end-start-radius:5px}.vt-b.is-me{right:8%;top:74px;background:#0A84FF;color:#fff;border-end-end-radius:5px}
.vt-flow{position:relative;z-index:2;height:392px;margin:0 calc(-1*clamp(18px,2.6vw,34px));touch-action:pan-y;direction:ltr;user-select:none;-webkit-user-select:none}
.vt-flow>button:not(.vt-ar){position:absolute;left:50%;top:14px;width:470px;aspect-ratio:4/3;margin-left:-235px;padding:0;border:0;border-radius:20px;overflow:hidden;background:#14201A;cursor:pointer;box-shadow:0 24px 40px -24px rgba(60,40,10,.55),0 0 0 1px rgba(176,133,38,.35);filter:brightness(.9) saturate(.85);transition:transform .55s cubic-bezier(.22,.8,.24,1),opacity .4s,filter .4s}
.vt-flow>button.is-on:not(.vt-ar){filter:none;box-shadow:0 30px 50px -26px rgba(60,40,10,.6),0 0 0 2.5px #E7C879,0 0 40px -6px rgba(231,200,121,.65)}
.vt button:focus-visible,.vt-go:focus-visible{outline:3px solid #C99A2E;outline-offset:2px}
.vt-flow img,.vt-flow video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none}
/* (a phone saving its battery lays a grey play button on a clip it will not play: the clip is not shown until it runs) */
.vt-flow video{opacity:0}.vt-flow video.is-live{opacity:1}
.vt-flow>button:not(.vt-ar)::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(0,0,0,.6),rgba(0,0,0,.15) 55%,transparent 80%),linear-gradient(0deg,rgba(0,0,0,.6),transparent 55%)}
.vt-flow b{position:absolute;z-index:2;left:22px;right:16px;bottom:20px;font:900 38px/1 Poppins,sans-serif;letter-spacing:-.02em;text-transform:uppercase;color:#fff;text-align:left;text-shadow:0 2px 14px rgba(0,0,0,.5)}
.vt-flow b small{display:block;margin-bottom:6px;font:800 11px Inter,sans-serif;letter-spacing:.16em;color:#F3D98C}.vt-flow b em{display:block;margin-top:8px;font:normal 600 13.5px/1.3 Inter,sans-serif;letter-spacing:0;text-transform:none;color:rgba(255,255,255,.9)}
.vt-ar{position:absolute;z-index:20;top:50%;width:46px;height:46px;margin-top:-23px;border:1px solid rgba(12,122,70,.25);border-radius:50%;background:#fff;color:#0C7A46;font:800 22px Inter,sans-serif;cursor:pointer;box-shadow:0 10px 22px -12px rgba(60,40,10,.5)}.vt-ar.is-l{left:18px}.vt-ar.is-r{right:18px}
.vt-at{position:relative;z-index:2;margin:6px 0 0;text-align:center;font:800 15px Inter,sans-serif;letter-spacing:.1em;color:#7D5C12}
@media(max-width:760px){
.vt{padding:20px 18px 16px}.vt-top{max-width:none;min-height:0}.vt-l{min-height:42px;margin-top:6px;font-size:14.5px}.vt-go{display:flex;margin-top:12px}
.vt-cast{position:relative;top:auto;inset-inline-end:auto;width:auto;height:178px;margin:12px 0 -24px;gap:2px}.vt-cast img{margin:0 -3px}.vt-cast.is-busts img{margin:0 -26px}.vt-rose{width:330px;height:330px;margin-left:-165px;bottom:-131px}
.vt-b{top:14px;font-size:13px;padding:8px 13px}.vt-b.is-me{top:52px;right:18px}
.vt-flow{height:246px;margin:0 -18px}.vt-flow>button:not(.vt-ar){width:290px;margin-left:-145px;top:8px;border-radius:18px}.vt-flow b{left:16px;bottom:15px;font-size:27px}.vt-flow b small{font-size:10px;margin-bottom:4px}.vt-flow b em{margin-top:5px;font-size:12px}.vt-ar{display:none}
}
@keyframes vt-in{from{opacity:0;transform:translateY(8px)}}@keyframes vt-up{from{opacity:0;transform:translateY(24px)}}
@media(prefers-reduced-motion:reduce){.vt *{animation:none!important;transition:none!important}}
`;
