/* A MEME STORY, PLAYED ON THE PAGE before it is made (lib/meme-story.ts) — the same beats, faces, words and seconds the finished video
 * has, over a plain dusk until its places are drawn; the card that opens the maker from the Movie Maker's home; the cast's shelf. */
import { useEffect, useState } from "react";
import { MEME_CAST, beatSeconds, beatText, memeImg, type MemeStory } from "../../lib/meme-story";
import { SOAP_CAST, SOAP_KINDS, soapImg } from "../../lib/soap-story";

type T = (source: string, params?: Record<string, string | number>) => string;

export function MemeStage({ story, playing, at, onAt }: { story: MemeStory; playing: boolean; at: number; onAt: (i: number) => void }) {
  const i = Math.min(at, story.beats.length - 1);
  const b = story.beats[i], last = i === story.beats.length - 1;
  useEffect(() => {
    if (!playing || !b) return;
    const id = window.setTimeout(() => onAt(last ? 0 : i + 1), beatSeconds(b, last) * 1000);
    return () => window.clearTimeout(id);
  }, [playing, i, b, last, onAt]);
  // (every face this story uses is asked for at once, so no line waits for its picture)
  useEffect(() => { for (const x of story.beats) if (x.who) new Image().src = memeImg(x.who === "a" ? story.a : story.b, x.face); }, [story]);
  if (!b) return null;
  return (
    <div className={`ms-stage p${b.at}`}>
      {b.who ? <img key={`${i}-${b.who}`} className={b.who === "b" ? "is-b" : "is-a"} src={memeImg(b.who === "a" ? story.a : story.b, b.face)} alt="" /> : null}
      <p className={b.who ? "" : "is-mid"} dir="auto">{beatText(b, last)}</p>
      {last && story.source ? <small>BASED ON A TRUE STORY</small> : null}
    </div>
  );
}

const SOAPS = ["ellie", "leo", "snow", "lorenzo"] as const;
const HOME = ["stacy", "doomer", "nia", "chad"] as const;
/** The home's card: four of the cast over a street at night */
export function MemeBanner({ onOpen, t }: { onOpen: () => void; t: T }) {
  return (<>
    <a className="mb" href="/web/meme" onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); onOpen(); }}>
      <span className="mb-t"><b>{t("Meme Stories")}</b><span>{t("Real stories, told by memes. Add a song and post it.")}</span><em>{t("Make one")} ›</em></span>
      <span className="mb-c" aria-hidden="true">{HOME.map((id, k) => <img key={id} src={memeImg(id, k === 1 ? "shocked" : "calm")} alt="" loading="lazy" />)}</span>
    </a>
    {/* …and the other styles beside it (2026-12-23) */}
    <a className="mb is-soap" href="/web/soaps"><span className="mb-t"><b>{t("Soaps")}</b><span>{t("Betrayal, secrets and revenge, played by cats, lions or toast.")}</span><em>{t("Make one")} ›</em></span><span className="mbs-c" aria-hidden="true">{SOAPS.map((id) => <img key={id} src={soapImg(id)} alt="" loading="lazy" />)}</span></a>
    <div className="mb2s">
    <a className="mb2" href="/web/texts"><span className="mb2-p" aria-hidden="true"><i>who was in my kitchen</i><i>Did you see him leave?</i></span><span><b>{t("Text Stories")}</b><small>{t("A story told in messages. It types itself out, with sound.")}</small></span><em>{t("Make one")} ›</em></a>
    <a className="mb2 is-stick" href="/web/stick"><img src="/stick/demo.jpg?v=1" alt="" loading="lazy" /><span><b>{t("Stick Figures")}</b><small>{t("Ask a question. We look it up, draw it badly and tell it well.")}</small></span><em>{t("Make one")} ›</em></a>
    </div>
  </>);
}
/** The cast page's shelf: all of them, each opening the maker with them picked */
export function MemeCastShelf({ t }: { t: T }) {
  return (
    <section className="mcs" id="meme-cast">
      <style dangerouslySetInnerHTML={{ __html: MEME_CSS }} />
      <h2>{t("Meme cast")}</h2><p>{t("Five faces each, for Meme Stories. Tap one to put them in a story.")}</p>
      <div>{MEME_CAST.map((c) => <a key={c.id} href={`/web/meme?a=${c.id}`}><img src={memeImg(c.id, "calm")} alt="" loading="lazy" /><b>{c.name}</b><small>{t(c.vibe)}</small></a>)}</div>
    </section>
  );
}

/** …and the soap stars: animals, their kids, the food — no wardrobe: an episode dresses them */
export function SoapCastShelf({ t }: { t: T }) {
  const [kind, setKind] = useState(SOAP_KINDS[0]);
  return (
    <section className="mcs is-soap" id="soap-cast">
      <h2>{t("Soap cast")}</h2><p>{t("They act in Soaps, dressed for the scene. Tap one to put them in an episode.")}</p>
      <nav aria-label={t("Which animal?")}>{[...SOAP_KINDS, "Food"].map((k) => <button key={k} type="button" className={kind === k ? "on" : ""} aria-pressed={kind === k} onClick={() => setKind(k)}>{t(k)}</button>)}</nav>
      <div>{SOAP_CAST.filter((c) => c.kind === kind).map((c) => <a key={c.id} href={`/web/soaps?with=${c.id}`}><img src={soapImg(c.id)} alt="" loading="lazy" /><b>{c.name}</b><small>{t(c.role)}</small></a>)}
        <a className="mcs-new" href="/web/presenters?forge=1&kind=monster"><i aria-hidden="true">+</i><b>{t("Create your own")}</b><small>{t("Any animal you can describe")}</small></a></div>
    </section>
  );
}

export const MEME_CSS = `
.ms-stage{position:relative;overflow:hidden;width:100%;aspect-ratio:9/16;border-radius:26px;background:radial-gradient(90% 40% at 70% 16%,#5A6470,transparent),linear-gradient(#232A33,#0E1216 62%,#1B1F24);box-shadow:0 0 0 6px #14201A,0 26px 40px -24px rgba(20,32,26,.8)}
.ms-stage.p1{background:radial-gradient(80% 40% at 26% 14%,#C08A3E,transparent),linear-gradient(#4A3418,#1D140A 64%,#2A1E10)}.ms-stage.p2{background:radial-gradient(90% 44% at 50% 8%,#8FA7B8,transparent),linear-gradient(#4C5B66,#1B2126)}
.ms-stage>img{position:absolute;bottom:0;width:100%;animation:ms-in .14s ease-out}.ms-stage>.is-a{left:-12%}.ms-stage>.is-b{right:-12%;transform:scaleX(-1)}
@keyframes ms-in{from{translate:0 5%}}
.ms-stage>p{position:absolute;inset-inline:7%;top:11%;margin:0;text-align:center;font:800 clamp(17px,7.4cqw,25px)/1.22 Poppins,sans-serif;color:#fff;text-shadow:0 0 3px #000,0 2px 3px #000,1px 1px 0 #000,-1px -1px 0 #000;text-wrap:balance}.ms-stage>p.is-mid{top:44%}
.ms-stage>small{position:absolute;inset-inline:0;bottom:8%;text-align:center;font:700 11px Poppins,sans-serif;letter-spacing:.04em;color:#fff;text-shadow:0 1px 3px #000}
.mb{position:relative;display:flex;align-items:center;justify-content:space-between;gap:12px;overflow:hidden;min-height:210px;margin:20px 0 8px;border-radius:26px;background:radial-gradient(60% 90% at 78% 0,#3E6B55,transparent),linear-gradient(100deg,#10261B,#14201A);color:#fff;text-decoration:none;box-shadow:0 0 0 1.5px rgba(201,154,46,.6),0 20px 30px -24px rgba(20,32,26,.9)}
.mb:hover{color:#fff}.mb:focus-visible{outline:3px solid #C99A2E;outline-offset:3px}
.mb-t{position:relative;z-index:2;flex:none;max-width:min(46%,430px);padding:24px clamp(18px,3vw,38px)}.mb-t b{display:block;font:800 clamp(26px,3.2vw,42px)/1.04 Poppins,sans-serif;letter-spacing:-.03em}.mb-t>span{display:block;margin-top:8px;font:500 14.5px/1.4 Inter,sans-serif;color:#D9F0E2}
.mb-t em{display:inline-flex;align-items:center;min-height:44px;margin-top:14px;padding:0 18px;border-radius:99px;background:#C99A2E;color:#1E1604;font:normal 800 14px Inter,sans-serif}
.mb-c{position:absolute;inset-inline-end:0;bottom:0;display:flex;height:100%;align-items:flex-end}.mb-c img{height:112%;width:auto;margin-inline-start:-74px;margin-bottom:-6%}
@media(max-width:640px){.mb{min-height:350px;align-items:flex-start}.mb-t{flex:1;min-width:0;max-width:none;padding:20px 18px}.mb-c{height:50%;inset-inline:0;justify-content:center}.mb-c img{height:108%;margin-inline-start:-58px}.mb-c img:first-child{margin-inline-start:0}}
.mb.is-soap{margin-top:12px;background:linear-gradient(100deg,#3B1020,#7A1F35 60%,#A8453F)}.mbs-c{display:flex;gap:8px;align-self:stretch;padding:14px 16px 14px 0}.mbs-c img{display:block;flex:none;width:112px;height:182px;object-fit:cover;object-position:50% 15%;border-radius:16px;box-shadow:0 0 0 2px rgba(255,255,255,.75)}
@media(max-width:900px){.mbs-c img:first-child{display:none}}@media(max-width:640px){.mb.is-soap{flex-direction:column;align-items:stretch;min-height:0;gap:0}.mbs-c{padding:0 14px 16px}.mbs-c img,.mbs-c img:first-child{display:block;flex:1 1 0;min-width:0;width:0;height:116px}}
.mb2s{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:12px;margin:12px 0 8px}
.mb2.is-stick{background:#F6F5F0;color:#14201A;box-shadow:0 0 0 1.5px #14201A,0 18px 26px -22px #000}.mb2.is-stick:hover{color:#14201A}.mb2.is-stick small{color:#4A554E}.mb2.is-stick em{background:#14201A;color:#fff}.mb2.is-stick img{flex:none;width:132px;height:104px;object-fit:cover;object-position:50% 30%;border-radius:14px;mix-blend-mode:multiply}
.mb2{display:flex;align-items:center;gap:16px;padding:14px 18px;border-radius:22px;background:#101113;color:#fff;text-decoration:none;box-shadow:0 0 0 1.5px #3A3D42,0 18px 26px -22px #000}.mb2:hover{color:#fff}.mb2:focus-visible{outline:3px solid #C99A2E;outline-offset:3px}
.mb2-p{flex:none;display:grid;gap:4px;width:160px}.mb2-p i{justify-self:end;padding:7px 12px;border-radius:16px;background:#0A84FF;font:normal 400 13px/1.25 Inter,sans-serif}.mb2-p i+i{justify-self:start;background:#2C2D31}
.mb2 b{display:block;font:800 21px/1.15 Poppins,sans-serif}.mb2 small{display:block;margin-top:3px;font:500 13.5px/1.4 Inter,sans-serif;color:#C9CDD4}.mb2 em{margin-inline-start:auto;flex:none;display:inline-flex;align-items:center;min-height:44px;padding:0 16px;border-radius:99px;background:#fff;color:#101113;font:normal 800 13.5px Inter,sans-serif}
@media(max-width:640px){.mb2{flex-wrap:wrap}.mb2-p{width:100%}.mb2 em{margin-inline-start:0}}
.mcs{margin:34px 0 10px}.mcs h2{margin:0;font:800 clamp(20px,2vw,26px)/1.2 Poppins,sans-serif;color:#14201A}.mcs>p{margin:3px 0 14px;font:500 14px/1.4 Inter,sans-serif;color:#4A554E}
.mcs nav{display:flex;flex-wrap:wrap;gap:7px;margin-bottom:13px}.mcs nav button{min-height:40px;padding:0 14px;border:0;border-radius:99px;background:#EDEFEA;color:#14201A;font:600 13.5px Inter,sans-serif;cursor:pointer}.mcs nav .on{background:#0C7A46;color:#fff}.mcs nav button:focus-visible{outline:3px solid #C99A2E;outline-offset:2px}.mcs.is-soap img{aspect-ratio:3/4}
.mcs .mcs-new{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:190px;background:#F4FAF5;box-shadow:none;border:2px dashed #8FB39C;color:#0A5F38}.mcs-new i{font:normal 400 42px/1 Poppins,sans-serif}
.mcs>div{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:12px}
.mcs a{display:block;overflow:hidden;border-radius:18px;background:linear-gradient(#DCE9DF 62%,#fff 62%);box-shadow:0 0 0 1px #D7DCCB;text-align:center;text-decoration:none;color:#14201A;padding-bottom:10px}.mcs a:hover{box-shadow:0 0 0 2px #0C7A46;color:#14201A}.mcs a:focus-visible{outline:3px solid #C99A2E;outline-offset:2px}
.mcs img{display:block;width:100%;aspect-ratio:1/1.12;object-fit:cover;object-position:50% 0}.mcs b{display:block;margin-top:8px;font:700 14px Poppins,sans-serif}.mcs small{display:block;padding:0 6px;font:500 12px/1.3 Inter,sans-serif;color:#4A554E}
@media(prefers-reduced-motion:reduce){.ms-stage>img{animation:none}}
`;
