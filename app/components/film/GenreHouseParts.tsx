/* THE GENRE HOUSES' OWN PIECES (lib/film-houses.ts — the owner, 2026-12-06: "We need interactive hubs similar to horror
 * for all of the themes and unique to the themes with a 'special' similar to caught on film section in horror").
 *
 * A genre house is Horror's house (HorrorHouse.tsx → FilmHouse), handed its scene and these three pieces by the page:
 *   SpecialDoor  the left door — the camera door's own place, hotspot and fold-out card (Horror's classes: fh-door
 *                fh-d-ff, fh-sign, fh-dot, fh-sign-t, fh-fold, fh-screen), in the house's own words
 *   SpecialWing  what that door opens: the special's cards. A card's tap is handed back — the house puts an idea into
 *                its own box, and everything else goes to the PAGE's handler (web.film.tsx → takeSpecial)
 *   SceneLights  the house's own light over the photograph (its sheet: genre-house-css.ts) and, now and then, its one
 *                living MOMENT — `data-moment` on the house for the moment's length, every so many seconds
 * Like the house, these draw and report taps — nothing here is made, priced, spent, stored or sent. No moment runs
 * while the tab is hidden, the hall is scrolled away, the way in is playing, or under less motion. */
import { GenreComb, GenreHall } from "./GenreHall";
import { useEffect, useRef } from "react";
import type { GenreScene, SpecialItem } from "../../lib/film-houses";
import { HouseClip, type HouseLit, type HouseTeller } from "./HorrorHouse";

type T = (source: string, params?: Record<string, string | number>) => string;
const hide = (e: { currentTarget: HTMLImageElement }) => { e.currentTarget.style.visibility = "hidden"; };

/** What a card's tap does, said plainly under it — by the names the customer is shown for those places (the lobby's
 *  "Caught on Cam"; "Channels", as the Don't Know deck's button says it). */
function goSaid(item: SpecialItem, t: T): string {
  const g = item.go;
  if (g.kind === "box") return t("Goes into your idea box");
  if (g.kind === "walk") return g.room === "anime" ? t("Opens the Anime room") : t("Opens the Music Video room");
  if (g.kind === "link") return g.href.startsWith("/web/channels") ? t("Opens Channels") : t("Opens Caught on Cam");
  return "";
}

/** A PITCH CUT FOR A SMALL CARD (its whole words go into the box on "Use this"): its first sentence, and — longer than the
 *  card holds — cut at a whole word, with no stray , . : ; before the "…". (A CJK idea has no spaces: cut at a character.) */
export function cardWords(text: string): string {
  const s = text.trim();
  const cjk = /[　-鿿가-힯]/.test(s);
  const max = cjk ? 40 : 82;
  // (a sentence ends where the next one starts with a capital — "at 3 a.m." is not an end)
  const end = cjk ? /^[\s\S]+?[。！？]/ : /^[\s\S]+?[.!?؟۔](?=\s+["“'‘(¿¡]?[A-ZÀ-ÖØ-Þ؀-ۿ]|$)/u;
  const first = (end.exec(s)?.[0] || s).trim();
  if (first.length <= max) return first;
  const room = first.slice(0, max);
  const cut = cjk ? room : room.slice(0, Math.max(room.lastIndexOf(" "), Math.floor(max / 2)));
  return `${cut.replace(/[\s,.:;!?—–-]+$/u, "")}…`;
}

/** THE LEFT DOOR: the special, as a hotspot on the photograph — its marker, its title, its one line, and (looked at, in a
 *  wide hall) a small card of what it makes. Not made through the app yet: a small "Soon" (it still opens). */
export function SpecialDoor({ scene, on, hot, calm, lit, onOpen, t }: { scene: GenreScene; on: boolean; hot: boolean; calm: boolean; lit: HouseLit; onOpen: () => void; t: T }) {
  const sp = scene.special;
  if (!sp) return null;
  const first = sp.items.find((i) => !!i.clip) || sp.items[0] || null;
  return (
    <button type="button" className={`fh-door fh-d-ff gh-door${on ? " on" : ""}`} data-wing="ff" data-special={scene.key} aria-pressed={on} onClick={onOpen} {...lit}>
      <span className="fh-sign">
        <i className="fh-dot" aria-hidden="true" />
        <span className="fh-sign-t">{t(sp.title)}</span>
        <small>{t(sp.line)}</small>
        {sp.ready ? null : <em className="gh-soon">{t("Soon")}</em>}
        {first ? (
          <span className="fh-fold" aria-hidden="true"><span className={`fh-screen gh-screen${first.look ? ` gh-look-${first.look}` : ""}`}>
            {first.clip ? <HouseClip src={first.clip} poster={first.still} live={hot || on} calm={calm} /> : <img className="fh-clip-still" src={first.still} alt="" loading="lazy" decoding="async" onError={hide} />}
            <i className="fh-scan" />
          </span></span>
        ) : null}
      </span>
    </button>
  );
}

/** THE SPECIAL'S WING: its heading and line, and a card per thing it makes — each one an idea, and where it goes. With
 *  words already in the box, the first card is "Your idea" (a special that takes an idea). Drama's: who of the hall's
 *  cast tells it. */
export function SpecialWing({ scene, topic, hot, hovers, calm, lit, teller, onTake, onBack, t }: {
  scene: GenreScene; topic: string; hot: string | null; hovers: boolean; calm: boolean; lit: (id: string) => HouseLit;
  teller?: HouseTeller | null; onTake: (item: SpecialItem) => void; onBack: () => void; t: T;
}) {
  const sp = scene.special;
  if (!sp) return null;
  const cards = sp.items.filter((i) => i.go.kind !== "teller");
  const tell = sp.items.find((i) => i.go.kind === "teller") || null;
  const mine = topic.trim();
  // (your own words go where a card with an idea would: handed to a camera's maker, carried to another room — never over a set premise)
  const takesIdea = cards.find((i) => (i.go.kind === "link" && i.go.handoff) || i.go.kind === "walk") || null;
  const told = teller?.id ? teller.faces.find((f) => f.id === teller.id) || null : null;
  return (
    <div className="fh-pane gh-wing" key="special">
      <button type="button" className="fh-backroom" onClick={onBack}><span aria-hidden="true">‹</span> {t("Back to the studio")}</button>
      <header className="fh-head">
        <span className="fh-eyebrow"><i className="gh-mark" aria-hidden="true" />{t(sp.title)}{sp.ready ? null : <em className="gh-soon">{t("Soon")}</em>}</span>
        <h2>{t(sp.pick)}</h2><p>{t(sp.line)}</p>
      </header>
      {tell && teller ? (
        <div className="fh-sec gh-tell">
          <div className="fh-lab"><span>{t(tell.name)}</span></div>
          {teller.faces.length ? (
            <div className="fh-castrow" role="group">
              {teller.faces.map((f) => (
                <button type="button" key={f.id} data-teller={f.id} className={`fh-chip${teller.id === f.id ? " on" : ""}`} aria-pressed={teller.id === f.id} onClick={() => teller.onPick(teller.id === f.id ? null : f.id)}>
                  <i className="fh-chip-pic" aria-hidden="true"><img src={f.img} alt="" loading="lazy" decoding="async" onError={hide} /></i><b>{f.name}</b>
                </button>
              ))}
            </div>
          ) : <p className="gh-note">{t("Nobody here has a voice yet. Add someone who does.")}</p>}
          {told ? <p className="gh-told" role="status">{t("Told by {name}", { name: told.name })}</p> : null}
        </div>
      ) : null}
      <div className="gh-cards">
        {mine && takesIdea ? (
          <button type="button" key="own" data-item="own" className={`gh-card gh-own fh-film${hot === "sp:own" ? " is-live" : ""}`} onClick={() => onTake({ ...takesIdea, key: "own", name: "", idea: undefined })} {...lit("sp:own")}>
            <span className="fh-vid gh-own-pic"><span className="gh-quote">“{mine}”</span></span>
            <b>{t("Your idea")}</b>
            <small>{goSaid(takesIdea, t)}</small>
          </button>
        ) : null}
        {cards.map((c, i) => {
          const live = hot === `sp:${c.key}` || (!hovers && i === 0 && !(mine && takesIdea));
          return (
            <button type="button" key={c.key} data-item={c.key} className={`gh-card fh-film${live ? " is-live" : ""}`} onClick={() => onTake(c)} {...lit(`sp:${c.key}`)}>
              <span className={`fh-vid${c.look ? ` gh-look-${c.look}` : ""}`}>
                {c.clip ? <HouseClip src={c.clip} poster={c.still} live={live} calm={calm} /> : <img className="fh-vid-pic" src={c.still} alt="" loading="lazy" decoding="async" onError={hide} />}
                <i className="fh-scan" aria-hidden="true" />
              </span>
              <b>{t(c.name)}</b>
              <small>{goSaid(c, t)}</small>
            </button>
          );
        })}
      </div>
      {sp.note ? <p className="gh-note">{t(sp.note)}</p> : null}
    </div>
  );
}

/** THE SCENE'S LIGHT: two layers in the plane it is drawn in (the set's, and the cast's a step nearer) — `gh-a`, what is
 *  always alive in this house; `gh-m`, its moment — and the clock of the moment (in the set's plane only). */
export function SceneLights({ scene, plane, calm, seen, flick }: { scene: GenreScene; plane: "set" | "cast"; calm: boolean; seen: boolean; flick: { current: (seq: ReadonlyArray<readonly [number, number]>) => void } }) {
  const ref = useRef<HTMLElement | null>(null);
  const seenNow = useRef(seen);
  seenNow.current = seen;
  useEffect(() => {
    if (plane !== "set" || calm || typeof window === "undefined") return;
    const root = ref.current?.closest<HTMLElement>(".fh");
    if (!root) return;
    const m = scene.moment;
    let next = 0, off = 0;
    const again = () => {
      next = window.setTimeout(() => {
        if (!document.hidden && seenNow.current && !root.classList.contains("is-arriving")) {
          root.setAttribute("data-moment", m.name.replace(/\s+/g, "-"));
          if (m.dip) flick.current(m.dip);
          off = window.setTimeout(() => root.removeAttribute("data-moment"), m.ms);
        }
        again();
      }, (m.every[0] + Math.random() * Math.max(0, m.every[1] - m.every[0])) * 1000);
    };
    again();
    return () => { window.clearTimeout(next); window.clearTimeout(off); root.removeAttribute("data-moment"); };
  }, [calm, plane, scene.key]); // eslint-disable-line react-hooks/exhaustive-deps
  return <i ref={ref} className={`gh-lights gh-${plane}`} aria-hidden="true"><b className="gh-a" /><b className="gh-m" /></i>;
}

/* ---- "STUCK FOR AN IDEA?" — the far door ("DON'T KNOW", lib/dont-know.ts — the owner, 2026-12-06: "a 'Don't Know'
 * section, for people who don't know what the fuck they want to do, and it will push and provide ideas for everything").
 * Where Horror's monster stands in the far doorway, a genre house has its ideas: a hotspot (Horror's dress, the far
 * door's own place — fh-door, fh-sign, fh-dot, fh-sign-t; its box is the sheet's fh-d-ideas) and the wing it opens —
 * four ideas, each with "Use this" (the house's own hands take it: an idea into the box, the rest to the page), and at
 * its foot the way to ideas for everything. Like the rest of the house: drawn, and taps reported — nothing kept. ---- */
type WingIdea = SpecialItem & { from?: { name: string; line: string } };

/** THE FAR DOOR: "Stuck for an idea?" — "We'll pitch you some". */
export function IdeasDoor({ on, lit, onOpen, t }: { on: boolean; lit: HouseLit; onOpen: () => void; t: T }) {
  return (
    <button type="button" className={`fh-door fh-d-ideas${on ? " on" : ""}`} data-wing="ideas" aria-pressed={on} onClick={onOpen} {...lit}>
      <span className="fh-sign">
        <i className="fh-dot" aria-hidden="true" />
        <span className="fh-sign-t">{t("Stuck for an idea?")}</span>
        <small>{t("We'll pitch you some")}</small>
      </span>
    </button>
  );
}

/** THE IDEAS WING: four cards — the house's own ideas, one of its special's, one from another house ("Or try …") — each
 *  "Use this"; and at its foot, ideas for everything (the ideas page). A card says where it is from only where that is
 *  not this house (its special, another house — "Make a drama" in Drama's own wing said nothing), and its pitch is cut
 *  for the card at a whole word (cardWords): the whole idea goes into the box. */
export function IdeasWing({ scene, ideas, hot, hovers, calm, lit, onTake, onBack, t }: {
  scene: GenreScene; ideas: ReadonlyArray<WingIdea>; hot: string | null; hovers: boolean; calm: boolean; lit: (id: string) => HouseLit;
  onTake: (item: SpecialItem) => void; onBack: () => void; t: T;
}) {
  const sp = scene.special;
  return (
    <div className="fh-pane gh-wing gh-ideas" key="ideas">
      <button type="button" className="fh-backroom" onClick={onBack}><span aria-hidden="true">‹</span> {t("Back to the studio")}</button>
      <header className="fh-head">
        <span className="fh-eyebrow"><i className="gh-mark" aria-hidden="true" />{t("Stuck for an idea?")}</span>
        <h2>{t("Here's what we'd make")}</h2><p>{t("Tap one and it's yours. Nothing is made yet.")}</p>
      </header>
      <div className="gh-cards">
        {ideas.map((c, i) => {
          const live = hot === `id:${c.key}` || (!hovers && i === 0);
          const ofSpecial = !c.from && !!sp?.items.some((x) => x.key === c.key);
          const from = c.from ? t("Or try {room}", { room: t(c.from.name) }) : ofSpecial && sp ? t(sp.title) : "";
          return (
            <button type="button" key={c.key} data-idea={c.key} className={`gh-card gh-idea fh-film${live ? " is-live" : ""}`} onClick={() => onTake(c)} {...lit(`id:${c.key}`)}>
              <span className={`fh-vid${c.look ? ` gh-look-${c.look}` : ""}`}>
                {c.clip ? <HouseClip src={c.clip} poster={c.still} live={live} calm={calm} /> : <img className="fh-vid-pic" src={c.still} alt="" loading="lazy" decoding="async" onError={hide} />}
                <i className="fh-scan" aria-hidden="true" />
              </span>
              {from ? <em className="gh-from">{from}</em> : null}
              <b>{cardWords(t(c.name))}</b>
              <small>{c.from ? t(c.from.line) : goSaid(c, t)}</small>
              <span className="gh-use" aria-hidden="true">{t("Use this")} ›</span>
            </button>
          );
        })}
      </div>
      <a className="fh-more gh-every" href="/web/ideas">{t("Ideas for everything")} <span aria-hidden="true">›</span></a>
    </div>
  );
}

/** The pieces, as the page hands them to the house (HorrorHouse.tsx → HouseParts). */
export const GENRE_PARTS = { GenreHall, GenreComb, SpecialDoor, SpecialWing, SceneLights, IdeasDoor, IdeasWing };
