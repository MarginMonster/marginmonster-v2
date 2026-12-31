/* THE CAST PAGE'S OTHER SHELVES: the soap stars, each with a card of their own that turns in 3D (the owner, 2026-12-23: "All will need 3D",
 * "Cast cards"), and the 2D cast of Meme Stories ("The only non 3D would be the Wojack style cast … a special 2D cast variant"). */
import { useState } from "react";
import { MEME_CAST, memeImg } from "../../lib/meme-story";
import { stockSpin } from "../../lib/presenter-kits";
import { SOAP_CAST, SOAP_FOODS, SOAP_KINDS, soapImg, type SoapActor } from "../../lib/soap-cast";
import { useModalA11y } from "../../lib/use-modal-a11y";
import { SPIN_STAGE_CSS } from "../SpinStage";
import { CastIdCard, CastFigure, CastHoverCard } from "../CastIdCard";

type T = (source: string, params?: Record<string, string | number>) => string;
/** a soap star's turn, once it has been made (public/kits/soap-<id>) */
export const soapSpin = (id: string) => stockSpin(`soap-${id}`);

export function StarCard({ star, onClose, onStep, t }: { star: SoapActor; onClose: () => void; onStep: (by: number) => void; t: T }) {
  const ref = useModalA11y<HTMLDivElement>(true, onClose), spin = soapSpin(star.id);
  return (
    <div className="sc-scrim" onClick={onClose}>
      <div ref={ref} className="sc" role="dialog" aria-modal="true" aria-label={star.name} onClick={(e) => e.stopPropagation()}>
        <button type="button" className="sc-x" onClick={onClose} aria-label={t("Close")}>×</button>
        {/* THE SAME CARD AS EVERY OTHER CAST MEMBER (the owner 12-29: "the soap cast both fruit and animal both needs the same
            style cards rotating same speed and direction as the others") — the Cast ID card, their figure turning on it */}
        <CastIdCard size="full" id={`soap-${star.id}`} name={star.name} kind={star.world === "animals" ? "monster" : "cartoon"} role={t(star.kind)} has3d={!!spin} mark={star.sex}
          figure={<CastFigure key={star.id} spin={spin} img={soapImg(star)} name={star.name} />}>
          <div className="sc-nav">
            <button type="button" className="sc-s" onClick={() => onStep(-1)} aria-label={t("Previous")}>‹</button>
            <a className="sc-go" href={`/web/soaps?with=${star.id}`}>{t("Put them in a soap")}</a>
            <button type="button" className="sc-s" onClick={() => onStep(1)} aria-label={t("Next")}>›</button>
          </div>
        </CastIdCard>
      </div>
    </div>
  );
}

/** the small Cast ID card that floats beside a soap actor's card in the cast grid — the same one the rest of the cast has */
export function SoapHover({ star, anchor, t }: { star: SoapActor; anchor: HTMLElement; t: T }) {
  return (
    <CastHoverCard anchor={anchor}>
      <CastIdCard size="mini" id={`soap-${star.id}`} name={star.name} kind={star.world === "animals" ? "monster" : "cartoon"} role={t(star.kind)} has3d={!!soapSpin(star.id)} mark={star.sex}
        figure={<CastFigure spin={soapSpin(star.id)} img={soapImg(star)} name={star.name} />} />
    </CastHoverCard>
  );
}

export function SoapCastShelf({ t }: { t: T }) {
  const [kind, setKind] = useState(SOAP_KINDS[0]);
  const [open, setOpen] = useState("");
  const shelf = SOAP_CAST.filter((c) => c.kind === kind), at = shelf.findIndex((c) => c.id === open);
  return (
    <section className="mcs is-soap" id="soap-cast">
      <style dangerouslySetInnerHTML={{ __html: SPIN_STAGE_CSS + CSS }} />
      <h2>{t("Soap cast")}</h2><p>{t("They act in Soaps, dressed for the scene. Tap one to meet them.")}</p>
      <nav aria-label={t("Which one?")}>{[...SOAP_KINDS, ...SOAP_FOODS].map((k) => <button key={k} type="button" className={kind === k ? "on" : ""} aria-pressed={kind === k} onClick={() => setKind(k)}>{t(k)}</button>)}</nav>
      {(["f", "m"] as const).map((sex) => { const of = shelf.filter((c) => c.sex === sex); return of.length ? <section key={sex} className="mcs-sex"><h3>{t(sex === "f" ? "Female" : "Male")}</h3><div>{of.map((c) => <button key={c.id} type="button" className="mcs-c" onClick={() => setOpen(c.id)}><img src={soapImg(c)} alt="" loading="lazy" />{soapSpin(c.id) ? <i className="mcs-3">3D</i> : null}<b>{c.name}</b></button>)}</div></section> : null; })}
      <div className="mcs-make"><a className="mcs-new" href="/web/presenters?forge=1&kind=monster"><i aria-hidden="true">+</i><b>{t("Create your own")}</b><small>{t("Any animal you can describe")}</small></a></div>
      {at >= 0 ? <StarCard star={shelf[at]} onClose={() => setOpen("")} onStep={(by) => setOpen(shelf[(at + by + shelf.length) % shelf.length].id)} t={t} /> : null}
    </section>
  );
}

export function MemeCastShelf({ t }: { t: T }) {
  return (
    <section className="mcs" id="meme-cast">
      <h2>{t("2D cast")}</h2><p>{t("Drawn flat, five faces each, for Meme Stories. Tap one to put them in a story.")}</p>
      <div>{MEME_CAST.map((c) => <a key={c.id} href={`/web/meme?a=${c.id}`}><img src={memeImg(c.id, "calm")} alt="" loading="lazy" /><i className="mcs-3 is-2">2D</i><b>{c.name}</b><small>{t(c.vibe)}</small></a>)}</div>
    </section>
  );
}

/** the star card's styles, for the cast grid that now opens it (web.presenters) */
export const STAR_CARD_CSS = (): string => SPIN_STAGE_CSS + CSS;
const CSS = `
.mcs{margin:34px 0 10px}.mcs h2{margin:0;font:800 clamp(20px,2vw,26px)/1.2 Poppins,sans-serif;color:#14201A}.mcs>p{margin:3px 0 14px;font:500 14px/1.4 Inter,sans-serif;color:#4A554E}
.mcs>div:not(.sc-scrim),.mcs-sex>div{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:12px}
.mcs a,.mcs .mcs-c{position:relative;display:block;width:100%;padding:0 0 10px;border:0;overflow:hidden;border-radius:18px;background:linear-gradient(#DCE9DF 62%,#fff 62%);box-shadow:0 0 0 1px #D7DCCB;text-align:center;text-decoration:none;color:#14201A;cursor:pointer}.mcs a:hover,.mcs .mcs-c:hover{box-shadow:0 0 0 2px #0C7A46;color:#14201A}
.mcs :is(a,button):focus-visible{outline:3px solid #C99A2E;outline-offset:2px}
.mcs>.mcs-make{margin-top:14px}.mcs-sex h3{display:flex;align-items:center;gap:10px;margin:14px 0 10px;font:800 15px Poppins,sans-serif;color:#0A5F38}.mcs-sex h3::after{content:"";flex:1;height:1.5px;background:#D7DCCB}
.mcs img{display:block;width:100%;aspect-ratio:1/1.12;object-fit:cover;object-position:50% 0}.mcs.is-soap .mcs-c img{aspect-ratio:3/4}.mcs b{display:block;margin-top:8px;font:700 14px Poppins,sans-serif}.mcs small{display:block;padding:0 6px;font:500 12px/1.3 Inter,sans-serif;color:#4A554E}
.mcs-3{position:absolute;top:8px;inset-inline-end:8px;padding:3px 8px;border-radius:99px;background:#0C7A46;color:#fff;font:normal 800 11px Inter,sans-serif}.mcs-3.is-2{background:#14201A}
.mcs nav{display:flex;flex-wrap:wrap;gap:7px;margin-bottom:13px}.mcs nav button{flex:none;min-height:40px;padding:0 14px;border:0;border-radius:99px;background:#EDEFEA;color:#14201A;font:600 13.5px Inter,sans-serif;cursor:pointer}.mcs nav .on{background:#0C7A46;color:#fff}
.mcs a.mcs-new{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:190px;background:#F4FAF5;box-shadow:none;border:2px dashed #8FB39C;color:#0A5F38}.mcs-new i{font:normal 400 42px/1 Poppins,sans-serif}
@media(max-width:640px){.mcs nav{flex-wrap:nowrap;overflow:auto hidden;margin:0 -14px 13px;padding:0 14px 4px}}
.sc-scrim{position:fixed;inset:0;z-index:10700;display:grid;place-items:center;padding:14px;background:rgba(20,32,26,.62)}
.sc{position:relative;width:min(560px,100%);max-height:calc(100dvh - 28px);overflow:auto;border-radius:28px;background:#FEFDF9;box-shadow:0 0 0 2px #E7C879,0 40px 70px -30px rgba(0,0,0,.7)}
.sc-stage{position:relative;height:min(56dvh,500px);background:radial-gradient(80% 60% at 50% 30%,#FEFDF9,#E6E9DC)}.sc-stage>img{display:block;width:100%;height:100%;object-fit:cover;object-position:50% 20%}
.sc-x{position:absolute;z-index:5;top:12px;inset-inline-end:12px;width:44px;height:44px;border:0;border-radius:50%;background:#fff;color:#14201A;font:700 24px/1 Inter,sans-serif;cursor:pointer;box-shadow:0 6px 14px -8px rgba(20,32,26,.6)}
.sc-nav{display:flex;align-items:center;gap:10px;margin-top:14px}.sc-nav .sc-go{flex:1;margin-top:0}.sc .pc-id{border:0;box-shadow:none;border-radius:28px}.sc .pc-id-top{padding-inline-end:64px}.sc .pc-id-fig{flex-basis:min(42%,230px)}.sc .pc-id-fig .spin{cursor:grab}.sc .pc-id-name{font-size:30px}
.sc-s{flex:0 0 auto;width:44px;height:44px;border:1px solid rgba(12,122,70,.25);border-radius:50%;background:#fff;color:#0C7A46;font:800 20px Inter,sans-serif;cursor:pointer}.sc-s.is-l{left:10px}.sc-s.is-r{right:10px}
.sc-t{padding:16px 20px 20px;text-align:center}.sc-t h3{margin:0;font:800 28px/1.1 Poppins,sans-serif}.sc-t p{margin:4px 0 0;font:500 15px/1.4 Inter,sans-serif;color:#4A554E}
.sc-go{display:flex;align-items:center;justify-content:center;min-height:54px;margin-top:14px;border-radius:99px;background:#0C7A46;color:#fff!important;font:800 16px Inter,sans-serif;text-decoration:none}.mcs .sc a{background:#0C7A46;border-radius:99px;display:flex;padding:0;box-shadow:none}
`;
