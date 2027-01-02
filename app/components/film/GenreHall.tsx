/* EVERY ACTED ROOM IS HORROR'S ROOM, RESKINNED (the owner, 2026-12-22: "majority of the acted theme rooms are not up to par with the
 * horror theme room … They all basically need to be the horror room reskinned. Obviously without the creature character cards").
 *
 * The genre houses had taken Horror's STUDIO (12-16) but kept the older hall: on a phone nobody stood in it, and its hotspots' words
 * ran over the room's name. This is Horror's hall over the genre's own photograph (film-houses.ts → set.still): the name big across the
 * top in the genre's own colour, STEP 1 on its card, the cast standing at Horror's size on one line — a tap changes each — and the way
 * to the room's templates where Horror's is. No creature, no slide, and the feet on a floor instead of in water. */
import type { CSSProperties } from "react";
import type { GenreScene, SpecialItem } from "../../lib/film-houses";
import { HallCast, type StageItem } from "./HorrorHallV2";

type T = (source: string, params?: Record<string, string | number>) => string;
/** the cast evenly across the whole room: there is no creature's side to keep clear */
const SPOTS: Readonly<Record<number, ReadonlyArray<number>>> = { 1: [50], 2: [35, 65], 3: [20, 50, 80] };
/** A MUSIC VIDEO'S STAGE: the star in the middle, a feature either side (the owner, 2027-01-01: "Star should be center place features to the side") */
const LEAD_SPOTS: Readonly<Record<number, ReadonlyArray<number>>> = { 1: [50], 2: [50, 80], 3: [50, 20, 80] };
const hide = (e: { currentTarget: HTMLImageElement }) => { e.currentTarget.style.visibility = "hidden"; };

export function GenreHall({ scene, title, hint, step, lead, items, calm, onOpen, onTemplates, t }: {
  /** the first of them stands in the middle */ lead?: boolean; scene: GenreScene; title: string; /** the step line over the people standing there, where it is not "your cast" (the music room) */ step?: readonly [string, string]; /** what to do first, where nobody stands in the hall to be changed */ hint?: readonly [string, string]; items: ReadonlyArray<StageItem>; calm: boolean; onOpen: (it: StageItem) => void; onTemplates: (() => void) | null; t: T;
}) {
  const first = scene.special?.items.find((i) => i.still);
  return (
    <div className={`hv-sh is-genre${lead ? " is-lead" : ""}`} style={{ ["--glow" as string]: scene.glow } as CSSProperties}>
      <style dangerouslySetInnerHTML={{ __html: GENRE_HALL_CSS }} />
      <div className="hv-sh-plate">
        <img className="hv-sh-pic" src={scene.set.still} alt="" draggable={false} decoding="async" />
        <i className="hv-sh-glow" aria-hidden="true" />
        <HallCast items={items} calm={calm} onOpen={onOpen} xs={lead ? LEAD_SPOTS : SPOTS} bySlot={lead} words={step} t={t} />
        {!items.length && hint ? <p className="hv-step1"><b>{t(hint[0])}</b><span>{t(hint[1])}</span></p> : null}
      </div>
      {onTemplates && scene.special ? (
        <button type="button" className="hv-sh-hint" onClick={onTemplates}>{first ? <img src={first.still} alt="" draggable={false} onError={hide} /> : null}<span><b>{t("More templates")}</b><small>{t(scene.special.title)} ›</small></span></button>
      ) : null}
      <div className="hv-sh-title" aria-hidden="true" style={{ ["--n" as string]: Math.max(4, [...title].length) } as CSSProperties}><b>{title}</b></div>
    </div>
  );
}

/** ITS TEMPLATES UNDER THE HALL on a wide screen, as Horror's stand there: the room's own special, a card each, over its own picture */
export function GenreComb({ scene, title, onTake, onWing, t }: { scene: GenreScene; title: string; onTake: (item: SpecialItem) => void; onWing: () => void; t: T }) {
  const cards = (scene.special?.items || []).filter((i) => i.go.kind !== "teller").slice(0, 7);
  if (!scene.special || !cards.length) return null;
  const rows: SpecialItem[][] = cards.length <= 3 ? [cards] : cards.length === 4 ? [cards.slice(0, 2), cards.slice(2)] : cards.length === 7 ? [cards.slice(0, 2), cards.slice(2, 5), cards.slice(5)] : [cards.slice(0, 3), cards.slice(3)];
  return (
    <section className="hv-comb is-genre" aria-label={t("{name} templates", { name: title })} style={{ ["--hv-cb-room" as string]: `url(${scene.set.still})`, ["--glow" as string]: scene.glow } as CSSProperties}>
      <h2 className="hv-cb-h"><b>{t("{name} templates", { name: title })}</b> <span>{t(scene.special.line)}</span></h2>
      {rows.map((r, i) => (
        <div key={i} className="hv-cb-row">{r.map((c) => (
          <button type="button" key={c.key} data-item={c.key} className="hv-cb" onClick={() => onTake(c)}><span className="hv-cb-pic"><img src={c.still} alt="" loading="lazy" decoding="async" onError={hide} /><b>{t(c.name)}</b></span></button>
        ))}</div>
      ))}
      {scene.special.items.some((i) => i.go.kind === "teller") ? <button type="button" className="hv-cb-more" onClick={onWing}>{t(scene.special.pick)} ›</button> : null}
    </section>
  );
}

const GENRE_HALL_CSS = `
/* the types as PICTURE CARDS, where they are not Horror's three ways (anime's styles, kids', music's) */
.fh.is-v2 .fh-tells.is-pics{display:grid !important;grid-template-columns:repeat(auto-fill,minmax(98px,1fr)) !important;gap:9px;overflow:visible;margin:8px 0 0;padding:0;}
.fh.is-v2 .fh-tells.is-pics .fh-tell{display:block;position:relative;width:auto;min-width:0;height:auto;min-height:0;padding:0 0 9px;border-radius:13px;overflow:hidden;text-align:start;}
.fh.is-v2 .fh-tells.is-pics .fh-vid{display:block !important;position:relative;width:100%;height:auto;aspect-ratio:4/3;margin:0;border-radius:0;overflow:hidden;}
.fh.is-v2 .fh-tells.is-pics .fh-vid img,.fh.is-v2 .fh-tells.is-pics .fh-vid video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;}
.fh.is-v2 .fh-tells.is-pics .fh-tell>b{display:block !important;margin:8px 9px 0;font-size:13px;line-height:1.2;}
.fh.is-v2 .fh-tells.is-pics .fh-tell>small,.fh.is-v2 .fh-tells.is-pics .fh-tell>em{display:none !important;}
.fh.is-v2[data-scene] .fh-hall{background:#0F1712;}
.fh.is-v2 .is-genre .hv-sh-pic{object-position:50% 60%;}
/* (the photographs are night rooms: the middle is lifted a little, so the people stand in light) */
.fh.is-v2 .is-genre .hv-sh-glow{position:absolute;z-index:1;inset:0;pointer-events:none;background:radial-gradient(ellipse 62% 46% at 50% 62%,color-mix(in srgb,var(--glow) 26%,rgba(255,250,235,.34)),transparent 100%);mix-blend-mode:soft-light;}
.fh.is-v2 .is-genre .hv-hc-refl{display:none !important;}
/* BIGGER PEOPLE on a computer (the owner, 2027-01-01: "on desktop we can definitely make the avatars bigger to be seen easier here") */
/* …and the "Step 1" note never stands on a face: an empty stage keeps its people below it, and once somebody is cast it has done its job */
.fh.is-v2 .is-lead .hv-hallcast:has(.hv-hc[data-slot="0"]:not(.is-add)) .hv-step1{display:none;}
@media(min-width:1024px){
.fh.is-v2 .is-genre .hv-hc{height:calc(var(--th)*1.18);}
.fh.is-v2 .is-genre .hv-hallcast:has(.hv-hc:not(.is-add)) .hv-hc{height:calc(var(--th)*1.38);}
.fh.is-v2 .is-genre .hv-hallcast:has(.hv-hc:not(.is-add)) .hv-step1{display:none;}
}
.fh.is-v2 .is-genre .hv-hc-ripple{border:0;background:radial-gradient(closest-side,rgba(0,0,0,.62),rgba(0,0,0,.28) 55%,transparent);box-shadow:none;animation:none;opacity:1;}
.fh.is-v2 .is-genre .hv-hc-ripple::before,.fh.is-v2 .is-genre .hv-hc-ripple::after{display:none;}
/* the name in the room's own colour, glossy as Horror's is */
.fh.is-v2 .is-genre .hv-sh-title b{background:linear-gradient(180deg,color-mix(in srgb,var(--glow) 38%,#fff) 0,var(--glow) 46%,color-mix(in srgb,var(--glow) 72%,#2A1A08) 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 1.5px 0 rgba(0,0,0,.6)) drop-shadow(0 4px 8px rgba(0,0,0,.5));}
.fh.is-v2 .is-genre .hv-step1 i{color:var(--glow);}
.fh.is-v2 .is-genre .hv-sh-hint{cursor:pointer;}
.fh.is-v2 .is-genre .hv-sh-hint img{width:30px;height:30px;border-radius:7px;object-fit:cover;}
.fh.is-v2 .is-genre .hv-sh-hint small{color:color-mix(in srgb,var(--glow) 60%,#fff);max-width:104px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;}
.fh.is-v2 .is-genre .hv-cb-h span{color:color-mix(in srgb,var(--glow) 45%,#fff);}
.fh.is-v2 .is-genre .hv-cb-pic>b{right:9%;}
.fh.is-v2 .is-genre .hv-cb-more{display:block;margin:16px auto 0;min-height:44px;padding:0 18px;border:0;border-radius:99px;background:rgba(255,255,255,.94);color:#14201A;font:800 14px Poppins,system-ui,sans-serif;cursor:pointer;}
`;
