/* THE HORROR HALL, V2 — an operator's first (the owner, 2026-12-08: expand "the og one", the live Horror house, with
 * the best of the approved mock-ups — public/_preview-hub-vs-cctv.html, "the watch room", above all).
 *
 * BEHIND ONE SWITCH. The page hands these pieces to the house (HorrorHouse.tsx → FilmHouse's `v2`) only for an operator,
 * only in Horror, and only while HORROR_HALL_V2 is not "off" (routes/web.film.tsx → horrorHallV2). Not handed in, the
 * house is drawn exactly as it was, to the byte — so this file is never imported by the house itself (the genre pieces'
 * pattern: GenreHouseParts.tsx), and Horror's own sheet (FILM_HOUSE_CSS, hash-pinned) is not touched: what v2 changes
 * is in its own sheet below, every rule of which names `.fh.is-v2`.
 *
 * WHAT IT ADDS
 *   1 THE SCREEN FILLED: on a short wide screen (a 1366 × 768 laptop) the studio's slack goes to the tellings' own
 *     films instead of a dead strip above Start, and nothing runs off the right edge (the starters and the cast line
 *     wrap; the house clips sideways).
 *   2 THE CAST TURN: a stock actor standing in the hall turns a real 360° from their kit (/kits/<id>/s00–s59.webp),
 *     about six seconds a turn, by the clock — only the frames of the ones shown are fetched; looked at (pointer or
 *     keyboard) they come round to face you and stop; under less motion they simply stand. A member's own character
 *     never turns here (their figure is the house's own, as before).
 *   3 THE CAST FILE: a tap on one of them opens a small file — the turning figure, their name, their voice (played
 *     only on a tap, never by itself) and the house's own change.
 *   4 THE FEED: the hall is a security feed — a faint REC and a clock that ticks — and now and then the thing in the far
 *     doorway is gone, and then it is closer. The doorway itself has a camera's faint snow on it (never over words),
 *     and when a monster is picked the snow bursts once.
 *   (the tellings' own sample films already play on hover / focus — HouseClip, in the house; v2 only gives them room)
 * NOTHING HERE MAKES, SENDS, STORES OR SPENDS ANYTHING. No fight-game words (no "vs", no players). */

import { useEffect, useRef, useState } from "react";
import type { ComponentType, CSSProperties, MutableRefObject } from "react";
import { createPortal } from "react-dom";
import { spinFrame, type Spin } from "../../lib/presenter-kits";
import { MORE_HORROR, MORE_MAX, moreGroups, type MoreShelf, type MoreTile } from "../../lib/more-shelf";
import { HouseClip, MENU_EVENT } from "./HorrorHouse";
import { useFigureLife } from "./figure-life";

type T = (source: string, params?: Record<string, string | number>) => string;

/** A STOCK actor's kit id — their figure is ours, under /kits/<id>/ (presenter-kits.ts → stockSpin, the first outfit).
 *  A member's own character's kit lives under /renders/: null — it never turns here. */
export function stockKitId(spin?: Spin | null): string | null {
  const m = spin ? /^\/kits\/([a-z0-9-]+)\/$/.exec(spin.base) : null;
  return m ? m[1] : null;
}
/** A stock actor's voice: its sample, played only when tapped. */
export const voiceOf = (id: string): string => `/voices/${id}.mp3`;


/** A stock actor's figure, facing you: it drifts, and turns round once when asked. `look`: "hall" draws it as the house draws a figure (the
 *  same two pictures — in the hall's shadow, and in the bulb's light — so the hall's own grading lights it); "file"
 *  draws it once, for the cast file. `front`: looked at — it comes round to face you, and stops. */
export function Turntable({ spin, name, start, wait = 0, rest = 0, calm, asleep = false, front = false, sway = false, look = "hall" }: { spin: Spin; name: string; start: number; wait?: number; /** ms it stands facing you each time round (the found-footage stage: a face, not a back, is what a glance catches); 0 = never stops */ rest?: number; calm: boolean; asleep?: boolean; front?: boolean; sway?: boolean; look?: "hall" | "file" | "stage" | "water" }) {
  const pic = useRef<HTMLImageElement | null>(null);
  const lit = useRef<HTMLImageElement | null>(null);
  useFigureLife(spin, pic, lit, { start, wait, calm, asleep, front });
  const first = spinFrame(spin, start);
  if (look === "file") return <img ref={pic} className="hv-file-fig" src={first} alt={name} draggable={false} decoding="sync" />;
  // (decoded before it is painted, never after: a frame swapped in and decoded a moment later is a figure that blinks out)
  if (look === "stage") return <img ref={pic} className="hv-stage-fig" src={first} alt={name} draggable={false} decoding="sync" />;
  // (standing in the slide room's water: the figure, and the same frame again, upside down, as its reflection — the
  //  turn moves both, as the hall's two pictures move together)
  if (look === "water") return (
    <>
      <img ref={pic} className="hv-stage-fig" src={first} alt={name} draggable={false} decoding="sync" />
      <img ref={lit} className="hv-hc-refl" src={first} alt="" aria-hidden="true" draggable={false} decoding="sync" />
    </>
  );
  return (
    <>
      <img ref={pic} className="fh-fig-pic hv-turn" src={first} alt={name} draggable={false} decoding="sync" />
      <img ref={lit} className="fh-fig-lit hv-turn" src={first} alt="" aria-hidden="true" draggable={false} decoding="sync" />
    </>
  );
}

const SWAP = <svg className="fh-ico" viewBox="0 0 16 16" aria-hidden="true"><path fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" d="M13.5 6.5A5.6 5.6 0 0 0 3 5.5M2.5 9.5A5.6 5.6 0 0 0 13 10.5M13.5 2.5v4h-4M2.5 13.5v-4h4" /></svg>;
const PLAY = <svg className="fh-ico" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M3.5 1.8v12.4a.8.8 0 0 0 1.2.7l10-6.2a.8.8 0 0 0 0-1.4l-10-6.2a.8.8 0 0 0-1.2.7z" /></svg>;
const STOP = <svg className="fh-ico" viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="3" width="10" height="10" rx="1.5" fill="currentColor" /></svg>;

/** THE CAST FILE: who is standing there — turning — their name, their voice, and the house's own change. Escape or ×
 *  closes it; the voice plays only when tapped, and stops when the file closes. */
export function CastFile({ face, ours, calm, onChange, onRemove, armed, onClose, t }: { face: { id?: string; name: string; img?: string; spin?: Spin | null }; ours: boolean; calm: boolean; onChange: () => void; /** out of the film again (the owner, 12-23: "after selecting cast members theres no way to deselect them") */ onRemove?: () => void; /** a script would start over: the second tap does it */ armed?: boolean; onClose: () => void; t: T }) {
  const box = useRef<HTMLDivElement | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const id = stockKitId(face.spin);
  useEffect(() => {
    box.current?.querySelector<HTMLElement>(".hv-voice,.hv-change")?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); onClose(); } };
    window.addEventListener("keydown", key);
    return () => { window.removeEventListener("keydown", key); audio.current?.pause(); audio.current = null; };
  }, [face.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const voice = () => {
    if (!id) return;
    if (!audio.current) {
      const a = new Audio(voiceOf(id));
      a.preload = "auto";
      a.onended = () => setPlaying(false);
      a.onerror = () => setPlaying(false);
      audio.current = a;
    }
    const a = audio.current;
    if (playing) { a.pause(); a.currentTime = 0; setPlaying(false); return; }
    setPlaying(true);
    const p = a.play();
    if (p && typeof p.catch === "function") p.catch(() => setPlaying(false));
  };
  return (
    <div ref={box} className="hv-file" role="dialog" aria-label={face.name}>
      <span className="hv-file-stage" aria-hidden="true">
        {face.spin ? <Turntable spin={face.spin} name="" start={0} calm={calm} sway look="file" /> : face.img ? <img className="hv-file-fig is-flat" src={face.img} alt="" /> : null}
      </span>
      <div className="hv-file-txt">
        <span className="hv-file-tag">{ours ? t("Recommended — tap to change") : t("In your film")}</span>
        <b className="hv-file-name">{face.name}</b>
        {armed ? <p className="fr-note fr-warn" role="status">{t("That starts your script over — tap it again to go ahead.")}</p> : null}
        <div className="hv-file-acts">
          {id ? (
            <button type="button" className={`hv-voice${playing ? " on" : ""}`} aria-pressed={playing} onClick={voice}>
              {playing ? STOP : PLAY}{playing ? t("Stop") : t("Hear their voice")}
              {playing ? <i className="hv-bars" aria-hidden="true"><b /><b /><b /></i> : null}
            </button>
          ) : null}
          <button type="button" className="hv-change" onClick={onChange}>{SWAP}{t("Change")}</button>
          {onRemove ? <button type="button" className="hv-change hv-remove" onClick={onRemove}><span aria-hidden="true">×</span>{t("Remove")}</button> : null}
        </div>
      </div>
      <button type="button" className="hv-file-x" aria-label={t("Close")} onClick={onClose}><span aria-hidden="true">×</span></button>
    </div>
  );
}

/** One thing on the cast stage: a person in a place (their file), the place to add someone (the tray), or the monster. */
export type StageItem = { key: string; kind: "star" | "add" | "monster"; slot: number | "monster"; face: { id?: string; name: string; img?: string; spin?: Spin | null } | null; ours?: boolean; /** what this place IS, said on its tag (the music room: "Star", "Feat.", "Add your star") */ role?: string };

/** THE CAST ROW (a phone — the owner, 2026-12-09: "The Who is in it is too large on mobile" and "I'd like the idea of
 *  these being the rotating view giving it a futuristic vibe"): a character select — the whole cast side by side, the
 *  monster in the same row, the same size, each on a glowing pad. A stock actor (or a stock monster) turns on its own
 *  kit's frames; anybody else's portrait is a card that turns slowly in depth, with a crisp light rim and a reflection.
 *  More than three: the row scrolls (‹ ›). A place to add someone is a small button under the row. Less motion: all still.
 *  A tap is the house's: a person's file, the monster's tray, the tray for a place to add someone. */
export function CastStage({ lead, items, calm, active = null, monsterHint, onOpen, t }: { /** the first of three stands in the middle, every empty place shown (the music room's star and features) */ lead?: boolean; items: ReadonlyArray<StageItem>; calm: boolean; active?: number | null; /** the shelf's monster line */ monsterHint?: string; onOpen: (it: StageItem) => void; t: T }) {
  const row = useRef<HTMLDivElement | null>(null);
  // (the row — the owner, 2026-12-10: "we did have three cast slots + monster": up to THREE people — the ones in the
  //  film, and while there is room a "+ Add someone" tile as the next — and the monster, all four side by side)
  const people = items.filter((it) => it.kind === "star");
  const addSlot = items.find((it) => it.kind === "add") || null;
  const tiles = lead ? [...people, ...items.filter((it) => it.kind === "add")].slice(0, 3).sort((a, b) => Number(a.slot) - Number(b.slot)) : [...people.slice(0, 3), ...(addSlot && people.length < 3 ? [addSlot] : []), ...items.filter((it) => it.kind === "monster")];
  const n = tiles.length;
  // (more than four — more than three people: the row scrolls, a tile at a time, ‹ › for those who do not swipe)
  const many = n > 4;
  const go = (dir: 1 | -1) => {
    const el = row.current;
    if (!el) return;
    const rtl = getComputedStyle(el).direction === "rtl";
    const step = (el.firstElementChild as HTMLElement | null)?.offsetWidth || el.clientWidth / 3;
    el.scrollBy({ left: dir * (rtl ? -1 : 1) * (step + 8), behavior: calm ? "auto" : "smooth" });
  };
  if (!n) return null;
  return (
    <div className={`hv-stage${many ? " is-many" : ""}`} role="group" aria-label={t("Who's in it")} style={{ ["--n" as string]: Math.min(4, Math.max(1, n)) } as CSSProperties}>
      <div className="hv-stage-row" ref={row}>
        {tiles.map((it, i) => {
          const f = it.face;
          // (ANYBODY WITH A KIT TURNS — a stock actor's, or a member's own character's kit: the owner, 2026-12-10, "never
          //  a floating frame". Only somebody with no kit at all is their portrait, as a bust standing on a base.)
          const kit = f?.spin || null;
          const name = it.kind === "add" ? t("Add cast") : it.kind === "monster" ? (f ? f.name : t("Add anomaly")) : f?.name || "";
          const sub = it.kind === "add" ? t("Your avatars or ours") : it.kind === "monster" ? (f ? t("Tap to change") : monsterHint || t("Tap to change")) : it.ours ? t("Recommended — tap to change") : t("Tap to change");
          const pic = f?.img || "";
          return (
            <button type="button" key={it.key} data-slot={it.slot} className={`hv-slide is-${it.kind}${kit ? " is-turn" : pic ? " is-bust" : ""}`} aria-label={`${name} — ${sub}`} onClick={() => onOpen(it)} style={{ ["--i" as string]: i, ...(lead && tiles.length === 3 ? { order: [2, 1, 3][i] } : {}) } as CSSProperties}>
              <span className="hv-slide-frame" aria-hidden="true">
                <i className="hv-pad" />
                {/* anybody with a kit TURNS on its frames, full-body; somebody with none is their portrait as a bust on a base */}
                {kit ? <Turntable spin={kit} name="" start={0} wait={(i % 3) * 1700} calm={calm} front={active === it.slot} sway look="stage" />
                  : pic ? <span className="hv-bust"><img className="hv-bust-pic" src={pic} alt="" loading="lazy" decoding="async" /><i className="hv-standee-base" /></span>
                  : it.kind === "monster" ? <i className="hv-stage-eyes"><b /><b /></i>
                  : it.kind === "add" ? <i className="hv-stage-add">+</i>
                  : <i className="hv-stage-add">{[...(name || "?")][0]}</i>}
              </span>
              <span className="hv-slide-plate"><b>{name}</b><small>{sub}</small></span>
            </button>
          );
        })}
      </div>
      {many ? (<>
        <button type="button" className="hv-stage-go is-prev" aria-label={t("Previous")} onClick={() => go(-1)}><span aria-hidden="true">‹</span></button>
        <button type="button" className="hv-stage-go is-next" aria-label={t("Next")} onClick={() => go(1)}><span aria-hidden="true">›</span></button>
      </>) : null}
    </div>
  );
}

/** THE SWITCH at the top of the house (the owner, 2026-12-09 — "More" out of the flow, "We're going for premium here"):
 *  "Make a film | More in Horror", a segmented control. Make a film is the page as it is; More in … is the categories. */
export function ModeSwitch({ more, label, onFilm, onMore, t }: { more: boolean; label: string; onFilm: () => void; onMore: () => void; t: T }) {
  return (
    <div className="hv-mode" role="group" aria-label={t(label)}>
      <button type="button" className={more ? undefined : "on"} aria-pressed={!more} onClick={onFilm}>{t("Make a film")}</button>
      <button type="button" className={more ? "on" : undefined} aria-pressed={more} onClick={onMore}>{t(label)}</button>
    </div>
  );
}

/** "MORE IN …" (lib/more-shelf.ts): a calm two-column grid of poster cards — a still (or a quiet looping clip), the
 *  name, one plain line. A starting point goes into the idea box with its telling picked, back in "Make a film"; the
 *  cameras open their own page (each camera its link), where they are offered. */
/** WHERE A CARD OF THE ROOM GOES (2026-12-12, seven formats): a camera card is the found-footage maker with its look
 *  picked — the house's own camera link for it, which is there only for an operator (film-rooms.ts → cameras, behind
 *  isAdminEmail, as the maker itself is until it is priced); a format is its own page once it is built and only for an
 *  operator too; a card not built yet goes nowhere. Null: it is shown, marked, never tapped. */
type CamLink = { key: string; name: string; still: string; clip: string; href: string };
export function moreHref(x: MoreTile, cams: ReadonlyArray<CamLink>): string | null {
  if (x.soon || !cams.length) return null;
  const go = x.go;
  if (go.kind === "camera") return cams.find((c) => c.key === go.look)?.href || null;
  if (go.kind === "format") return go.href || null;
  return null;
}
/** WHICH SHELF A VIEW SHOWS (the coordinator, 2026-12-12: "a non-admin keeps the room exactly as it is live today"): the
 *  formats are an operator's — the camera links are handed in only for one (film-rooms.ts → cameras, isAdminEmail) —
 *  until the owner prices them; anybody else sees the shelf's member view (MoreShelf.memberShelf), today's room. */
export function shelfFor(offered: MoreShelf, cams: ReadonlyArray<unknown>): MoreShelf {
  return cams.length ? offered : offered.memberShelf ?? offered;
}
/** a card's picture: its clip, its still — or, where there is no real picture yet, a plainly marked empty frame (never
 *  stand-in art) */
/** EACH CARD'S LITTLE THING (2026-12-15, the owner: "a tiny Hypereal image of each thing that appears floating on the
 *  cards"): the phone, the camcorder, the head torch for POV, the house camera, the doorbell, the priest. */
const MORE_TOKENS: Record<string, string> = { vhs: "vhs", phone: "phone", camcorder: "camcorder", pov: "pov", house: "house", cameras: "house", doorbell: "doorbell", exorcism: "exorcism" };
export function moreToken(key: string): string | null { const k = MORE_TOKENS[key]; return k ? `/film-rooms/tokens/${k}.webp` : null; }
/** The card's own thing, drawn by the card — outside its picture, so it breaks out of the edge. */
function MoreThing({ x }: { x: MoreTile }) {
  const tok = moreToken(x.key);
  return tok ? <img className="hv-token" src={tok} alt="" loading="lazy" decoding="async" draggable={false} /> : null;
}
function MorePic({ x, calm, t }: { x: MoreTile; calm: boolean; t: T }) {
  if (x.clip) return <HouseClip src={x.clip} poster={x.still || ""} live={!calm} calm={calm} />;
  if (moreToken(x.key) && !x.still) return <span className="hv-ph" />;
  if (x.still) return <img src={x.still} alt="" loading="lazy" decoding="async" />;
  return <span className="hv-ph"><small>{t("Preview coming")}</small></span>;
}

/** EACH CARD A LITTLE OF ITS OWN FORMAT (the owner, 2026-12-12: "Each more in horror hub needs to be slightly themed
 *  towards what it's about") — one or two still marks over the picture, the device's own words (REC, CAM 02, PLAY) as a
 *  device prints them; nothing moves but the card's own clip. The rest is the card's CSS (data-more). */
function MoreMark({ x, t }: { x: MoreTile; t: T }) {
  switch (x.key) {
    case "phone": return <i className="hv-mk hv-mk-phone" aria-hidden="true"><b />0:14</i>;
    case "house": return <i className="hv-mk hv-mk-house" aria-hidden="true">CAM 02</i>;
    case "doorbell": return <><i className="hv-mk-lens" aria-hidden="true" /><i className="hv-mk hv-mk-door" aria-hidden="true">{t("Motion at front door")}</i></>;
    // (a card with the tape's own clip has its own PLAY and band burned in)
    case "vhs": return x.clip ? null : <><i className="hv-mk-track" aria-hidden="true" /><i className="hv-mk hv-mk-vhs" aria-hidden="true">PLAY ▶ <span>0:03:17</span></i></>;
    case "pov": return <><i className="hv-mk-lamp" aria-hidden="true" /><i className="hv-mk hv-mk-meter" aria-hidden="true"><b /><b /><b /><b /><b /></i></>;
    case "exorcism": return <><i className="hv-mk-candle" aria-hidden="true" /><i className="hv-mk-flame" aria-hidden="true"><b /></i></>;
    default: return null;
  }
}

export function MoreWing({ shelf: offered, cams, calm, camsFirst = false, onPrompt, onCamera, onFilm, t }: {
  shelf: MoreShelf;
  cams: ReadonlyArray<{ key: string; name: string; still: string; clip: string; href: string }>;
  calm: boolean;
  /** opened at the cameras */
  camsFirst?: boolean;
  onPrompt: (tile: MoreTile) => void;
  onCamera: () => void;
  /** back to "Make a film" */
  onFilm: () => void;
  t: T;
}) {
  const [camsOpen, setCamsOpen] = useState(camsFirst && cams.length > 0);
  const shelf = shelfFor(offered, cams);
  const tiles = shelf.tiles.filter((x) => x.go.kind !== "cameras" || cams.length > 0).slice(0, MORE_MAX);
  return (
    <div className="fh-pane hv-more" key="more">
      <ModeSwitch more label={shelf.label} onFilm={onFilm} onMore={() => setCamsOpen(false)} t={t} />
      {camsOpen ? <button type="button" className="fh-backroom" onClick={() => setCamsOpen(false)}><span aria-hidden="true">‹</span> {t(shelf.label)}</button> : null}
      <header className="hv-more-head"><h2>{camsOpen ? t("Caught on camera") : t(shelf.label)}</h2><p>{camsOpen ? t("Pick a camera") : t(shelf.line)}</p></header>
      {!shelf.groups ? (
      <div className="hv-more-grid">
        {camsOpen ? cams.map((c) => (
          <a key={c.key} className="hv-tile" href={c.href} data-cam={c.key} onClick={onCamera}>
            <span className="hv-tile-pic"><HouseClip src={c.clip} poster={c.still} live={!calm} calm={calm} /></span>
            <b>{t(c.name)}</b>
          </a>
        )) : tiles.map((x) => (
          <button type="button" key={x.key} data-more={x.key} className="hv-tile" onClick={() => (x.go.kind === "cameras" ? setCamsOpen(true) : onPrompt(x))}>
            <span className="hv-tile-pic">{x.clip ? <HouseClip src={x.clip} poster={x.still || ""} live={!calm} calm={calm} /> : <img src={x.still} alt="" loading="lazy" decoding="async" />}</span>
            <b>{t(x.name)}</b>
            <small>{t(x.line)}</small>
          </button>
        ))}
      </div>
      ) : camsOpen ? (
        <div className="hv-more-grid">
          {cams.map((c) => (
            <a key={c.key} className="hv-tile" href={c.href} data-cam={c.key} onClick={onCamera}>
              <span className="hv-tile-pic"><HouseClip src={c.clip} poster={c.still} live={!calm} calm={calm} /></span>
              <b>{t(c.name)}</b>
            </a>
          ))}
        </div>
      ) : moreGroups(shelf, tiles).map((g) => (
        <section key={g.key} className="hv-more-group" data-group={g.key}>
          {g.name ? <h3 className="hv-more-gname">{t(g.name)}</h3> : null}
          <div className="hv-more-grid">
            {g.tiles.map((x) => {
              const inner = <><span className="hv-tile-pic"><MorePic x={x} calm={calm} t={t} /><MoreMark x={x} t={t} />{moreHref(x, cams) || x.go.kind === "prompt" || x.go.kind === "cameras" ? null : <i className="hv-soon">{t("Coming soon")}</i>}</span><b>{t(x.name)}</b><small>{t(x.line)}</small></>;
              if (x.go.kind === "prompt" || x.go.kind === "cameras") return <button type="button" key={x.key} data-more={x.key} className="hv-tile" onClick={() => (x.go.kind === "cameras" ? setCamsOpen(true) : onPrompt(x))}>{inner}</button>;
              const href = moreHref(x, cams);
              return href ? <a key={x.key} data-more={x.key} className="hv-tile" href={href} onClick={onCamera}>{inner}</a>
                : <div key={x.key} data-more={x.key} className="hv-tile is-soon" aria-disabled="true">{inner}</div>;
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

/** THE CAST, STANDING IN THE HALL (a phone — the owner, 2026-12-09: "We need the avatar 3Ds in the top room", never
 *  circles): the people of the film as real figures on the hall's floor, beside the far doorway (its monster stays the
 *  real shape it is, in the doorway). A stock actor is their own kit's figure, turning; anybody else's portrait is a card
 *  standing in the scene that turns slowly in depth, a light rim and a reflection on the floor. Their name at their
 *  feet; a tap is theirs (the cast file). Less motion: all still. */
/** WHERE EACH STANDS IN THE SLIDE ROOM'S WATER (the owner, 2026-12-10: "I don't like how the characters are floating like
 *  that instead of on the ground" — and, of a phone recording: "all the people look clustered together"): x across the
 *  room's picture, b where their FEET are (up from the picture's foot), h how tall — the nearer, the lower and the
 *  bigger, by the picture's own perspective. SPREAD OUT and STAGGERED IN DEPTH: one near and large, one in the middle,
 *  one far back and small, across the water left of the slide (the slide's half of the room is its own), each body
 *  clear of the next but for a sliver. Percent of the PICTURE: `wide` is the wide room (the ride's own first frame,
 *  1600 × 906 — horror-slide-hall.jpg cut to it), `tall` the tall crop (900 × 1200 — the whole corridor's width). */
/** ONE LINE, ONE SCALE (the owner, 2026-12-10: "We don't need different depths, we need the monster on the right side,
 *  and the other three cast members on the left not bunched together" — "easy to tap each individually with good
 *  spacing"): everybody's feet on the same water line (`b`), everybody the same height (`h`); the cast evenly spaced
 *  in the LEFT zone (fewer of them: centred in it), the monster alone on the RIGHT, by the slide's lower end. */
// (TALLER — the owner, 2026-12-12: "noticeably taller", the anomaly in proportion; a phone draws them a step shorter
//  in CSS, `--hk`, so the heads stay under STEP 1)
export const HALL_LINE = { wide: { b: 6, h: 42 }, tall: { b: 17, h: 40 } } as const;
/** the left zone's cast centres (percent across the picture), for 1, 2 and 3 of them (wide: the picture stands on its
 *  RIGHT edge — the painted arrow is at it — so the left zone starts ~38% across) */
export const CAST_XS: Readonly<Record<"wide" | "tall", Readonly<Record<number, ReadonlyArray<number>>>>> = {
  // (the first stands well in from the card's edge, its tag ≥ 12 px in — the owner, of his iPhone, 2026-12-11)
  wide: { 1: [52], 2: [48, 56], 3: [44, 52, 60] },
  // (tall, 2026-12-12: taller figures — CLEAR AIR between every body, arms and all: from 2% in from the card's edge to
  //  across the corridor's left and middle, the third by the slide's low end in the water (never the hole, the arrow or
  //  STEP 1); the coordinator, of a 1536 × 730 draw: "Isla's arm is behind Cole, Cole's shoulder covers Mei")
  tall: { 1: [34], 2: [22.5, 45.5], 3: [12.5, 34, 55.5] },
};
const lined = (shape: "wide" | "tall") => Object.fromEntries(Object.entries(CAST_XS[shape]).map(([n, xs]) => [n, xs.map((x) => ({ x, ...HALL_LINE[shape] }))]));
export const HALL_SPOTS: Readonly<Record<"wide" | "tall", Readonly<Record<number, ReadonlyArray<{ x: number; b: number; h: number }>>>>> = {
  wide: lined("wide"),
  tall: lined("tall"),
};
/** THE MONSTER IN THE WATER: alone on the right, at the cast's scale and foot line — in front of the wall UNDER THE
 *  PAINTED ARROW, right of the chute (the owner, 2026-12-11, of his iPhone: it "stands right in front of the slide's
 *  chute and covers most of it"): its head below the hole's rim and the arrow, so the slide reads whole; its tap below
 *  the tunnel's. Percent of the picture. */
export const MONSTER_SPOT: Readonly<Record<"wide" | "tall", { x: number; b: number; h: number }>> = {
  wide: { x: 92, ...HALL_LINE.wide },
  tall: { x: 84, ...HALL_LINE.tall },
};
/** What the hall's monster is: the picked one (its kit turns; a portrait stands as a bust) — or, while none is picked, a
 *  dim silhouette with two glowing eyes; its words at its feet, as the cast's names; a tap opens the monster's tray. */
export type HallMonster = { face: { id?: string; name: string; img?: string; spin?: Spin | null } | null; label: string; sub: string; ready: boolean; on: boolean; onOpen: () => void };
/** NAME TAGS ON ONE BASELINE (the owner, 2026-12-11, of his iPhone: "THE GANVE" had climbed over its person's shins):
 *  every tag stays at its person's feet — never moved up or down. A tag wider than its place (half-way to each
 *  neighbour, 12 px in from the hall's edge) first steps its type down; still too wide, it ends in "…" at its place's
 *  width. Measured, so it holds at any size, in any language. */
export const TAG_INSET = 12;
export function fitTags(box: HTMLElement): void {
  const tags = [...box.querySelectorAll<HTMLElement>(".hv-hc-name")];
  const hall = (box.closest?.(".hv-sh") as HTMLElement | null) || box;
  const hr = hall.getBoundingClientRect();
  tags.forEach((el) => { el.classList.remove("is-tight"); el.style.maxWidth = ""; });
  const at = tags.map((el) => { const r = el.getBoundingClientRect(); return { el, cx: (r.left + r.right) / 2, w: r.width }; }).sort((a, b) => a.cx - b.cx);
  // (its half of the way to each neighbour — and the rest of that way too when the neighbour's own name is short)
  const half = (d: number, other: number) => (other / 2 < d / 2 ? d - other / 2 : d / 2) - 5;
  // (left to right: the one before is already fitted — its own width now; the one after, its natural width)
  at.forEach((tg, i) => {
    const { el, cx } = tg;
    const room = 2 * Math.min(i ? half(cx - at[i - 1].cx, at[i - 1].w) : Infinity, i < at.length - 1 ? half(at[i + 1].cx - cx, at[i + 1].w) : Infinity, cx - hr.left - TAG_INSET, hr.right - TAG_INSET - cx);
    if (el.getBoundingClientRect().width > room) {
      el.classList.add("is-tight");
      if (el.getBoundingClientRect().width > room) el.style.maxWidth = `${Math.max(36, Math.floor(room))}px`;
    }
    tg.w = el.getBoundingClientRect().width;
  });
}
/** AN EMPTY CAST PLACE: a dashed outline of somebody standing there (100 × 200, the figure box's own shape). */
const ADD_FIG = (
  <svg className="hv-add-fig" viewBox="0 0 100 200" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
    <circle cx="50" cy="25" r="12.5" />
    <path d="M50 42C38 42 31 48 30 58L26 112C25 118 29 121 33 120L36 120L38 196L62 196L64 120L67 120C71 121 75 118 74 112L70 58C69 48 62 42 50 42Z" />
  </svg>
);
/** THE WAY INTO THE MENU, SAID IN WORDS (the owner's FINAL call, 2026-12-11: no label drawn over the hall — the pill,
 *  the signs, the inlay, the decal, the chip and the words written on in marker all turned down; red hand-painted
 *  "MORE HORROR" is IN the hall's photo, at the slide's hole). This is the button's spoken name. */
export const GO_NAME = "More horror — ready-made starting points";
/** THE PAINTED HALL ACROSS THE HAND-OFF: the ride's films were made from the hall BEFORE "MORE HORROR" and its arrow were
 *  painted in, and the wide still was redrawn with the slide ~12 px off its film (measured
 *  2026-12-11) — so the whole still stays over the film as it starts and crossfades to it, 150 ms; Back: the same, in
 *  reverse, as it ends. */
export const INK_MS = { tall: 150, wide: 150 } as const;
/** (the way back's crossfade starts this long before the film's end — measured: a film that decodes in steps reached
 *  its end with a 150 ms fade a third done; begun 320 ms out, it is whole before home) */
export const INK_LEAD_MS = 320;
const inkMs = (tall: boolean) => (tall ? INK_MS.tall : INK_MS.wide);
function inkFade(rp: HTMLElement, tall: boolean, to: 0 | 1): Animation[] {
  return [...rp.querySelectorAll<HTMLElement>(".hv-rb-ink")].flatMap((el) =>
    typeof el.animate === "function" ? [el.animate([{ opacity: 1 - to }, { opacity: to }], { duration: inkMs(tall), easing: "linear", fill: "forwards" })] : []);
}
export function HallCast({ bySlot, items, monster = null, calm, onOpen, xs, words, t }: { /** each stands at their OWN place whoever else is there (the music room: place 0 is the star's, in the middle) */ bySlot?: boolean; /** the step line's own two sentences, where the hall is not a film's cast (the music room: an artist) */ words?: readonly [string, string]; /** where the 1, 2 or 3 of them stand across the picture (a genre's hall — GenreHall.tsx); none: Horror's own places */ xs?: Readonly<Record<number, ReadonlyArray<number>>>; items: ReadonlyArray<StageItem>; monster?: HallMonster | null; calm: boolean; onOpen: (it: StageItem) => void; t: T }) {
  // (UNDER THE POINTER — the owner, 2026-12-12: "on hover they spin fast and center to face camera": the one pointed at
  //  goes quickly round to its front and holds there; it turns on again when the pointer leaves)
  const [hot, setHot] = useState<string | null>(null);
  const hover = (k: string) => ({ onPointerEnter: () => setHot(k), onPointerLeave: () => setHot((h) => (h === k ? null : h)) });
  const people = items.filter((it) => it.kind === "star" && !!it.face).slice(0, 3);
  // (EVERY EMPTY PLACE, up to three — the owner, 2026-12-10: "doesn't really shout 'Pick your cast'": a dashed figure
  //  with "+ Add cast", standing in the line with the rest; its tap opens the same cast picker the studio uses)
  const adds = items.filter((it) => it.kind === "add").slice(0, Math.max(0, 3 - people.length));
  const n = people.length + adds.length;
  const looking = people.some((p) => typeof p.slot === "number" && p.slot < 0);
  const names = useRef<HTMLSpanElement | null>(null);
  const who = `${people.map((p) => p.face?.name).join("|")}|${adds.length}|${monster?.label || ""}`;
  useEffect(() => {
    const el = names.current;
    if (!el || typeof window === "undefined") return;
    const run = () => fitTags(el);
    run();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(run) : null;
    ro?.observe(el);
    return () => ro?.disconnect();
  }, [who]);
  if (!n && !monster) return null;
  const wide = xs ? (xs[n] || []).map((x) => ({ x, ...HALL_LINE.wide })) : HALL_SPOTS.wide[n] || [];
  const tall = xs ? (xs[n] || []).map((x) => ({ x, ...HALL_LINE.tall })) : HALL_SPOTS.tall[n] || [];
  const spot = (w: { x: number; b: number; h: number }, tl: { x: number; b: number; h: number }) => ({ ["--x" as string]: `${w.x}%`, ["--b" as string]: `${w.b}%`, ["--h" as string]: `${w.h}%`, ["--tx" as string]: `${tl.x}%`, ["--tb" as string]: `${tl.b}%`, ["--th" as string]: `${tl.h}%` });
  const at = (i: number) => spot(wide[i], tall[i]);
  const monAt = spot(MONSTER_SPOT.wide, MONSTER_SPOT.tall);
  const mk = monster?.face?.spin || null;
  const mpic = monster?.face?.img || "";
  // (none — the member chose to go without one: a subtle empty dashed outline and "+ Add anomaly", as "+ Add cast")
  const asking = !!monster && !mk && !mpic && monster.ready;
  return (
    <div className="hv-hallcast">
      {/* STEP 1 — A LINE, NOT A BUTTON (the owner, 2026-12-11: "'Pick your cast' must NOT be a button"): over the group,
          in the step labels' own hand — the green step number, small caps — and, dimmer, what comes after it */}
      {n && !looking ? (
        <p className="hv-step1">
          {words ? <b>{t(words[0])}</b> : <b><i>{t("Step 1")}</i> · {t("Tap an avatar to change your cast")}</b>}
          <span>{words ? t(words[1]) : t("They star in your story. We create anyone else it needs.")}</span>
        </p>
      ) : null}
      {people.map((it, i) => {
        const f = it.face!;
        // (anybody with a kit — stock or their own — stands full-body and turns; nobody is a floating frame)
        const kit = f.spin || null;
        const pic = f.img || "";
        const style = { ...at(bySlot && typeof it.slot === "number" && it.slot < n ? it.slot : i), ["--i" as string]: i, zIndex: 3 - i } as CSSProperties;
        // (the ride flies PAST them: the cast, all on the left, go off left — and come back in from there)
        const fly = { "data-fly": "l", "data-tfly": "l" };
        const body = (
          <span className="hv-hc-fig" aria-hidden="true">
            {/* (IN THE WATER: a soft ripple round the feet and their reflection under them — never a hard shadow;
                somebody with no kit stands as a bust on a base, in the water; facing you, swaying a little) */}
            <i className="hv-hc-ripple" />
            {kit ? <Turntable spin={kit} name="" start={0} wait={i * 1300} front={hot === it.key} calm={calm} look="water" />
              : pic ? <span className="hv-bust"><img className="hv-bust-pic" src={pic} alt="" loading="lazy" decoding="async" /><i className="hv-standee-base" /></span> : null}
          </span>
        );
        // (a look at the stock cast — no cast to pick yet: they simply stand there)
        if (typeof it.slot === "number" && it.slot < 0) return <span key={it.key} className={`hv-hc ${kit ? "is-turn" : "is-bust"}`} style={style} {...fly}>{body}</span>;
        return (
          <button type="button" key={it.key} data-slot={it.slot} className={`hv-hc ${kit ? "is-turn" : "is-bust"}`} style={style} {...fly} {...hover(it.key)}
            aria-label={`${f.name} — ${it.ours ? t("Recommended — tap to change") : t("Tap to change")}`} onClick={() => onOpen(it)}>{body}<i className="hv-hc-hit" aria-hidden="true" /></button>
        );
      })}
      {adds.map((it, j) => {
        const i = people.length + j;
        return (
          <button type="button" key={it.key} data-slot={it.slot} className={`hv-hc is-add${j ? " is-opt" : ""}`} style={{ ...at(bySlot && typeof it.slot === "number" && it.slot < n ? it.slot : i), ["--i" as string]: i, zIndex: 3 - i } as CSSProperties} data-fly="l" data-tfly="l"
            aria-label={it.role ? t(it.role) : j ? t("Add cast (optional)") : t("Add cast")} onClick={() => onOpen(it)}>
            <span className="hv-hc-fig" aria-hidden="true"><i className="hv-hc-ripple" />{ADD_FIG}</span>
            <i className="hv-hc-hit" aria-hidden="true" />
            <span className="hv-hc-pick" aria-hidden="true"><b>+</b></span>
          </button>
        );
      })}
      {/* THE MONSTER, in the water with them — its tap is the monster's tray */}
      {monster ? (
        <button type="button" data-slot="monster" {...hover("monster")} className={`hv-hc is-mon${mk ? " is-turn" : mpic ? " is-bust" : " is-add"}${monster.on ? " on" : ""}`} style={{ ...monAt, ["--i" as string]: 3, zIndex: 4 } as CSSProperties}
          data-fly="r" data-tfly="r" disabled={!monster.ready} aria-expanded={monster.on}
          aria-label={monster.sub ? `${monster.label} — ${monster.sub}` : monster.label} onClick={monster.onOpen}>
          <span className="hv-hc-fig" aria-hidden="true">
            <i className="hv-hc-ripple" />
            {mk ? <Turntable spin={mk} name="" start={0} wait={2700} front={hot === "monster"} calm={calm} look="water" />
              : mpic ? <span className="hv-bust"><img className="hv-bust-pic" src={mpic} alt="" loading="lazy" decoding="async" /><i className="hv-standee-base" /></span>
              : ADD_FIG}
          </span>
          <i className="hv-hc-hit" aria-hidden="true" />
          {asking ? <span className="hv-hc-pick" aria-hidden="true"><b>+</b>{monster.label}</span> : null}
        </button>
      ) : null}
      {/* THEIR NAMES, at their feet — a layer over everyone, so a nearer figure never hides a name behind it (the
          buttons say the names to a reader; these are for the eye) */}
      <span ref={names} className="hv-hc-names" aria-hidden="true">
        {people.map((it, i) => <b key={it.key} className="hv-hc-name" style={at(i) as CSSProperties}>{it.role ? <em className="hv-hc-role">{t(it.role)}</em> : <i className="hv-hc-swap">{SWAP}</i>}{it.face!.name}</b>)}
        {adds.map((it, j) => <b key={it.key} className={`hv-hc-name is-add${j ? " is-opt" : ""}`} style={at(people.length + j) as CSSProperties}>{it.role ? t(it.role) : j ? t("Optional") : t("Add cast")}</b>)}
        {monster && !asking ? <b className="hv-hc-name is-mon" style={monAt as CSSProperties}><i className="hv-hc-swap">{SWAP}</i>{monster.label}</b> : null}
      </span>
    </div>
  );
}

/* ───────── THE SLIDE ROOM (the owner, 2026-12-10: "What if we just made it travel into a page menu?") ─────────
 * The hall IS the slide room ("Pool room 4"): a flooded white-tile corridor in turquoise water, a green slide coming out
 * of a round hole in the right wall, a dark doorway at the far end. The cast stand in the water, and the monster with
 * them, between them and the slide; the SLIDE is the "View More Horror" button. A tap RIDES it: a 7.67 s drone shot that starts as the hall
 * itself, flies past the cast, climbs the slide — the picture growing from the hall to the whole screen on the way — goes
 * through the hole and the tube, and comes out into a bright white-tile POOL ROOM. That room IS the "More in …" menu:
 * its still is the page's background, placed exactly as the ride's last frame, and the categories fade in at its foot.
 * The ride plays on EVERY tap (the owner, 2026-12-10: "we need the dealio to play every click"); under less motion,
 * never (a quick fade to the room instead). */
export const SLIDE = {
  /** (?v=2: "MORE HORROR" painted on the wall, 2026-12-11 — /public is under an immutable cache, a redrawn still
   *  needs a new address) */
  hall: "/film-rooms/horror-house-hall.jpg?v=1",
  hallTall: "/film-rooms/horror-house-hall-tall.jpg?v=1",
  ride: "/film-rooms/horror-slide-ride.mp4",
  rideTall: "/film-rooms/horror-slide-ride-tall.mp4",
  /** the same ride, frame for frame backwards: from the room's still to the hall's — the way back */
  rideBack: "/film-rooms/horror-slide-ride-back.mp4",
  rideBackTall: "/film-rooms/horror-slide-ride-back-tall.mp4",
  room: "/film-rooms/horror-house-room.jpg?v=1",
  roomTall: "/film-rooms/horror-house-room-tall.jpg?v=1",
} as const;
/** THE TALL PICTURE EVERYWHERE (the owner, 2026-12-11: the wide desktop hall looked "right heavy" — every desktop is
 *  the 1280 × 800 view he approved, "Option 1"): the hall's still, the ride there and back, and the pool room are the
 *  tall ones (900 × 1200) on every screen; the wide files stay in the repo, unused. The sheet's tall block applies
 *  everywhere (@media all). */
export const SLIDE_TALL = true;
/** THE HOUSE STANDS STILL (the owner, 2026-12-29, of the flooded hall, its green slide and the ride through it: "far too try hard, should
 *  just look like … a regular off putting suburban house around dusk, also the more templates in horror room can be in a different room
 *  within the house no animation"). The hall is that house from the street; "More templates" is its living room, reached by a plain
 *  fade — the ride, the water and the pulsing rings are all off (the ride's code and films stay, behind this one switch). */
export const HOUSE_STILL: boolean = true;
/** The ride's frame, wide and tall (the wide room's picture is cut to it, so the first frame IS the still). */
export const RIDE_AR = { wide: 1600 / 906, tall: 900 / 1200 } as const;
/** The menu's own address on the page: a refresh, or a link with it, opens the pool room at rest (no ride). */
export const MENU_HASH = "#more-horror";
/** A tap on the slide RIDES it — every tap, never under less motion (and never for a held photograph) — otherwise,
 *  straight to the menu. (It was once a visit until 2026-12-10: the owner wants it every click.) */
export function rideFirst(o: { calm: boolean; reduced: boolean }): boolean {
  return !o.calm && !o.reduced;
}
/** The ride whose first frame IS the room on the screen: the phone's crop → the tall ride, the wide room → the wide one. */
/** A FILM FETCHED WHOLE: the file is read into memory and handed back as a local address, so its video never waits on
 *  the network mid-play. Returns an undo (stops the fetch, frees the copy). A fetch that fails changes nothing. */
export function wholeFilm(url: string, use: (src: string) => void): () => void {
  if (typeof window === "undefined" || typeof fetch !== "function" || typeof URL.createObjectURL !== "function") return () => {};
  const ctl = typeof AbortController === "function" ? new AbortController() : null;
  let made: string | null = null;
  fetch(url, ctl ? { signal: ctl.signal } : undefined)
    .then((r) => (r.ok ? r.blob() : null))
    .then((b) => { if (b && b.size > 0) { made = URL.createObjectURL(b); use(made); } })
    .catch(() => { /* the plain address stays */ });
  return () => { ctl?.abort(); if (made) URL.revokeObjectURL(made); };
}

export function rideClip(tallRoom: boolean): string {
  return tallRoom ? SLIDE.rideTall : SLIDE.ride;
}
/** THE ROOM'S STILL, FETCHED AND DECODED AHEAD (from the moment the ride starts): it must be on the screen before the
 *  film is taken away — never a black menu while it loads. One fetch per picture, remembered. */
const roomAhead = new Map<string, Promise<void>>();
export function preloadRoom(tallRoom: boolean): Promise<void> {
  const src = tallRoom ? SLIDE.roomTall : SLIDE.room;
  let p = roomAhead.get(src);
  if (!p && typeof Image !== "undefined") {
    p = new Promise<void>((done) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => { const d = typeof img.decode === "function" ? img.decode() : Promise.resolve(); d.then(() => done(), () => done()); };
      img.onerror = () => done();
      img.src = src;
    });
    roomAhead.set(src, p);
  }
  return p || Promise.resolve();
}
/** A film's speed, held: set before it plays — and again whenever a browser puts it back to 1 (on load, on play). */
function holdRate(v: HTMLVideoElement): void {
  const keep = () => { if (v.playbackRate !== RIDE_RATE) v.playbackRate = RIDE_RATE; };
  v.defaultPlaybackRate = RIDE_RATE;
  v.playbackRate = RIDE_RATE;
  for (const ev of ["loadedmetadata", "play", "playing"]) v.addEventListener(ev, keep, { once: true });
}
/** …and the way back, by the same rule. */
/** How long after the room opens the way back's film is fetched: after the ride in, never beside it. */
export const BACK_FETCH_MS = 3500;
export function rideBackClip(tallRoom: boolean): string {
  return tallRoom ? SLIDE.rideBackTall : SLIDE.rideBack;
}
/** The way back's last REAL seconds, in which the cast and the monster fly back in from the sides to their places. */
export const FLY_IN_S = 0.7;
/** How far (clip-seconds) the way back lets its film fall behind real time before it goes on without it. */
export const LAG_S = 0.35;
/** THE RIDE'S CLOCK (seconds of the clip — the owner's approved ride, 7.67 s, wide and tall alike: over the water and up
 *  the slide to ~2.3 s, through the hole ~2.3–2.6 s, inside the tube ~2.6–4.6 s, out into the white-tile pool room
 *  ~4.6 s, settling ~6.5 s to the end): the cast fly past over FLY_S; over the water and up the slide (GROW) the picture
 *  grows from the hall to the whole screen, so it fills it before the camera enters the hole; the menu is the room at
 *  the clip's own length less ARRIVE_EARLY — read from the film, never written here — or at its end; a ride that
 *  stalls goes to the menu at STALL_MS. */
export const FLY_S = 1.2;
/** …which, at RIDE_RATE, is the fly-past's real length in the sheet (0.48 s, its last 0.12 s a fade). */
export const FLY_REAL_S = FLY_S / 2.5;
/** THE RIDE PLAYS FASTER THAN IT WAS SHOT (the owner: "the animation needs to be faster" — "faster still" — and, again,
 *  "faster also", 2026-12-11): 2.5× — the 7.67 s clip runs ~3.1 s each way. Every ride time here is in the CLIP's seconds;
 *  real time is clip time ÷ RIDE_RATE. */
export const RIDE_RATE = 2.5;
/** The ride's last REAL seconds, in which the menu's cards are already in the room, coming up to meet the camera. */
export const APPROACH_S = 0.55;
/** How far down the screen the room's vanishing point is (the far archway, in both of the room's pictures). */
export const VANISH_Y = 0.44;
export const GROW = { wide: [0.6, 2.3], tall: [0.6, 2.3] } as const;
export const ARRIVE_EARLY = 0.05;
export const STALL_MS = 9000;
/** The moment the room takes over: the film's own length less a hair — or, before its length is known, never early. */
export function arriveAt(duration: number): number {
  return Number.isFinite(duration) && duration > 0 ? duration - ARRIVE_EARLY : Infinity;
}
/** Which way a figure standing x% across the room goes off as the camera flies past: the left side off left, the right
 *  off right, one in the centre off its nearer side and a little down. */
export function flyWay(x: number): "l" | "r" | "cl" | "cr" {
  if (x < 42) return "l";
  if (x > 58) return "r";
  return x < 50 ? "cl" : "cr";
}
/** Where a picture of shape `ar` stands to COVER a box `w` × `h`, centred (what object-fit: cover does) — the ride's last
 *  frame and the room's still are placed by the same rule, so the cut from one to the other is invisible. */
export function coverRect(w: number, h: number, ar: number): { left: number; top: number; width: number; height: number } {
  const width = Math.max(w, h * ar);
  const height = width / ar;
  return { left: (w - width) / 2, top: (h - height) / 2, width, height };
}
const reducedNow = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
/** How the menu comes: out of the ride (the room is already on the screen — only the cards fade in), or with a quick fade
 *  (a second tap this visit, a skip, less motion, a refresh or a link straight to it). */
export type MenuEntry = "ride" | "fade";

/** THE SLIDE ROOM: the picture (the phone's crop on a phone), the far doorway and what stands in it, the cast in the
 *  water, the slide — a button — and the house's shelf of films. Every place is a percent of the picture. */
export function SlideHall({ calm, title = "", items, onOpen, monsterFace, monsterReady, monsterOn, monsterLabel, monsterSub, onMonster, onRide, onApproach, onSlide, menuOpen = false, reverseRef, t }: {
  /** the house's name, big across the top of the hall (the owner, 2026-12-11: "bring back the HORROR text at the top") */
  title?: string;
  /** the menu is open: the way back (the ride reversed) is fetched now, never before */
  menuOpen?: boolean;
  /** the house's hold on the way back: () => true when the reversed ride has started under the menu (false: fade) */
  reverseRef?: MutableRefObject<(() => boolean) | null>;
  calm: boolean;
  items: ReadonlyArray<StageItem>;
  onOpen: (it: StageItem) => void;
  /** the PICKED monster, standing in the water with the cast — none picked: a dim silhouette with two eyes */
  monsterFace: { id?: string; name: string; img?: string; spin?: Spin | null } | null;
  monsterReady: boolean;
  monsterOn: boolean;
  monsterLabel: string;
  monsterSub: string;
  onMonster: () => void;
  /** the slide was tapped (the house closes what is open) */
  onRide?: () => void;
  /** the ride's last APPROACH_S: the menu's cards come into the room now — `ms` until the ride hands over */
  onApproach?: (ms: number) => void;
  /** the ride is over — or there is none: the menu */
  onSlide: (entry: MenuEntry) => void;
  t: T;
}) {
  calm = calm || HOUSE_STILL;
  const hallMonster: HallMonster | null = monsterReady || monsterFace ? { face: monsterFace, label: monsterLabel, sub: monsterSub, ready: monsterReady, on: monsterOn, onOpen: onMonster } : null;
  const box = useRef<HTMLDivElement | null>(null);
  const plate = useRef<HTMLDivElement | null>(null);
  const rbox = useRef<HTMLDivElement | null>(null);
  const rplate = useRef<HTMLDivElement | null>(null);
  const film = useRef<HTMLVideoElement | null>(null);
  const skip = useRef<() => void>(() => {});
  // THE RIDE'S FILM is the room's own: which one is asked of the browser once it is one (the first page drawn is the
  // same on the server), and it is fetched as soon as the room is up (preload) — so a tap plays at once. Never under less
  // motion; kept after a ride, so the next tap rides again.
  const [clip, setClip] = useState<{ src: string; tall: boolean } | null>(null);
  const [ride, setRide] = useState<"off" | "on" | "fly" | "back" | "flyin">("off");
  const rideNow = useRef(ride);
  rideNow.current = ride;
  const backFilm = useRef<HTMLVideoElement | null>(null);
  const [back, setBack] = useState<string | null>(null);
  /** the menu was opened straight from a link (or a refresh): its Back is the quick fade, never the ride */
  const byLink = useRef(false);
  /** the forward ride is playing; and, once it has handed over, its tidying-up (run by a Back pressed before it ran) */
  const riding = useRef(false);
  const settle = useRef<(() => void) | null>(null);
  useEffect(() => {
    if (calm || reducedNow() || typeof window === "undefined" || !window.matchMedia) return;
    // (every screen rides the TALL film — the room is the tall picture everywhere now)
    setClip({ src: rideClip(SLIDE_TALL), tall: SLIDE_TALL });
    // (2026-12-15, the owner: "the slide is still gltiching when click" — the live page showed the film WAITING 1.2 s a
    //  third of the way in: "preload" had not fetched it all. So the whole film is fetched into memory and played from
    //  there — a ride never stops for the network.)
    return wholeFilm(rideClip(SLIDE_TALL), (src) => { if (!riding.current) setClip({ src, tall: SLIDE_TALL }); });
  }, [calm]);
  // (a refresh, or a link straight to the menu: the pool room at rest — no ride)
  useEffect(() => {
    if (typeof window !== "undefined" && window.location.hash === MENU_HASH) { byLink.current = true; onSlide("fade"); }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // (the whole hall's words and controls step aside for the ride — a mark on the house, as its other marks are)
  useEffect(() => {
    const root = box.current?.closest<HTMLElement>(".fh");
    if (!root) return;
    root.toggleAttribute("data-v2ride", ride !== "off");
    return () => root.removeAttribute("data-v2ride");
  }, [ride]);
  // (the ride's own copy of the cast is never a control: nothing in it takes the keyboard or a reader's eye)
  // (its picture and cast are inert — a tap falls through them to the box, which skips the ride)
  useEffect(() => { rplate.current?.setAttribute("inert", ""); }, [clip]);
  // THE TAP: ride the slide (every tap, never under less motion) — otherwise, straight to the room
  const go = () => {
    const v = film.current;
    const rb = rbox.current;
    const rp = rplate.current;
    const hall = box.current;
    const pl = plate.current;
    byLink.current = false;
    if (!v || !rb || !rp || !hall || !pl || !clip || ride !== "off" || !rideFirst({ calm, reduced: reducedNow() })) { onSlide("fade"); return; }
    onRide?.();
    riding.current = true;
    // THE STILL BECOMES THE FILM WHERE IT STANDS: the ride's box is laid exactly over the hall (cut to it), its picture
    // exactly over the hall's picture — the cast copied in at the very turn they stand at, to fly past the camera
    const html = document.documentElement;
    const was = html.style.overflow;
    html.style.overflow = "hidden";
    const scr = rb.getBoundingClientRect();
    const h = hall.getBoundingClientRect();
    const p = pl.getBoundingClientRect();
    const inset = `inset(${h.top - scr.top}px ${scr.right - h.right}px ${scr.bottom - h.bottom}px ${h.left - scr.left}px)`;
    rb.style.clipPath = inset;
    Object.assign(rp.style, { left: `${p.left - scr.left}px`, top: `${p.top - scr.top}px`, width: `${p.width}px`, height: `${p.height}px` });
    const mine = [...hall.querySelectorAll<HTMLElement>(".hv-hc")];
    rp.querySelectorAll<HTMLElement>(".hv-hc").forEach((c, i) => {
      const fig = mine[i]?.querySelector<HTMLImageElement>(".hv-stage-fig");
      if (!fig) return;
      c.querySelectorAll<HTMLImageElement>(".hv-stage-fig,.hv-hc-refl").forEach((img) => { img.src = fig.currentSrc || fig.src; });
    });
    setRide("on");
    // (the room's still, fetched and decoded now — it is on the screen before the film is taken away)
    const roomReady = preloadRoom(clip.tall);
    const anims: Animation[] = [];
    let done = false, grown = false, raf = 0;
    const arrive = (entry: MenuEntry) => {
      if (done) return;
      done = true;
      window.clearTimeout(stall);
      cancelAnimationFrame(raf);
      v.removeEventListener("ended", ended);
      html.style.overflow = was;
      riding.current = false;
      onSlide(entry);
      // (under the menu, the hall is put back as it was — the still, the cast in their places — and the film rewound and
      // kept, so the next tap rides again at once; a Back pressed before then settles it on the spot). NOT before the
      // room's still is decoded: until then the film's last frame stays under the menu — never a black room.
      const settleFn = () => { v.pause(); try { v.currentTime = 0; } catch { /* not loaded */ } anims.forEach((a) => a.cancel()); rb.style.clipPath = ""; Object.assign(rp.style, { left: "", top: "", width: "", height: "" }); setRide("off"); };
      settle.current = settleFn;
      const t1 = Date.now();
      const settleWhenShown = () => {
        if (settle.current !== settleFn) return;
        // (the menu's own copy of the still, on the screen — or, a stuck line, after 6 s anyway)
        const shown = document.querySelector<HTMLImageElement>(".hv-trip .hv-room-pic");
        if (shown && !(shown.complete && shown.naturalWidth > 0) && Date.now() - t1 < 6000) { window.setTimeout(settleWhenShown, 100); return; }
        window.setTimeout(() => { if (settle.current === settleFn) { settle.current = null; settleFn(); } }, 350);
      };
      roomReady.then(settleWhenShown);
    };
    const ended = () => arrive("ride");
    skip.current = () => arrive("fade");
    // UP THE SLIDE AND INTO THE TUBE the picture grows from the hall to the whole screen — to exactly where the room's
    // still will stand
    const [growFrom, growTo] = clip.tall ? GROW.tall : GROW.wide;
    const grow = () => {
      grown = true;
      // (the film's own shape, read from it — a new clip of another size is placed right with no change here)
      const end = coverRect(scr.width, scr.height, v.videoWidth && v.videoHeight ? v.videoWidth / v.videoHeight : clip.tall ? RIDE_AR.tall : RIDE_AR.wide);
      const ms = ((growTo - growFrom) / RIDE_RATE) * 1000;
      const ease = "cubic-bezier(.45,0,.25,1)";
      if (typeof rb.animate !== "function") { rb.style.clipPath = "inset(0px 0px 0px 0px)"; Object.assign(rp.style, { left: `${end.left}px`, top: `${end.top}px`, width: `${end.width}px`, height: `${end.height}px` }); return; }
      anims.push(rb.animate([{ clipPath: inset }, { clipPath: "inset(0px 0px 0px 0px)" }], { duration: ms, easing: ease, fill: "forwards" }));
      anims.push(rp.animate([{ left: rp.style.left, top: rp.style.top, width: rp.style.width, height: rp.style.height }, { left: `${end.left}px`, top: `${end.top}px`, width: `${end.width}px`, height: `${end.height}px` }], { duration: ms, easing: ease, fill: "forwards" }));
    };
    let approached = false;
    const tick = () => {
      if (done) return;
      if (!grown && v.currentTime >= growFrom) grow();
      // (the ride's last APPROACH_S: the menu's cards are already in the room — far off — and come up to meet the camera)
      const end = arriveAt(v.duration);
      if (!approached && onApproach && Number.isFinite(end) && v.currentTime >= end - APPROACH_S * RIDE_RATE) {
        approached = true;
        onApproach(Math.max(200, ((end - v.currentTime) / RIDE_RATE) * 1000));
      }
      if (v.currentTime >= end) { arrive("ride"); return; }
      raf = requestAnimationFrame(tick);
    };
    // (a film that stalls: the menu at once — over the film's frame if it has already filled the screen, never a black room)
    const stall = window.setTimeout(() => arrive(grown ? "ride" : "fade"), STALL_MS);
    v.addEventListener("ended", ended);
    v.addEventListener("playing", () => { setRide((r) => (r === "on" ? "fly" : r)); anims.push(...inkFade(rp, !!clip.tall, 0)); raf = requestAnimationFrame(tick); }, { once: true });
    v.muted = true;
    holdRate(v);
    try { v.currentTime = 0; } catch { /* not loaded yet */ }
    const pr = v.play();
    if (pr && typeof pr.catch === "function") pr.catch(() => arrive("fade"));
  };
  // BACK REVERSES THE RIDE (the owner, approved): the ride backwards — its first frame IS the room's still, its last the
  // hall's. Fetched only once the menu is open (never with the hall), by the same rule as the ride's own film. Never
  // under less motion, never for a menu opened straight from a link; a film not ready yet: the quick fade, as before.
  useEffect(() => {
    if (!menuOpen || back || calm || reducedNow() || typeof window === "undefined" || !window.matchMedia) return;
    let undo: (() => void) | undefined;
    const id = window.setTimeout(() => { setBack(rideBackClip(SLIDE_TALL)); undo = wholeFilm(rideBackClip(SLIDE_TALL), (src) => { if (rideNow.current !== "back" && rideNow.current !== "flyin") setBack(src); }); }, BACK_FETCH_MS);
    return () => { window.clearTimeout(id); undo?.(); };
  }, [menuOpen]); // eslint-disable-line react-hooks/exhaustive-deps
  // (the room is up: everything under it rests — HorrorHouse → useMenuUp)
  useEffect(() => { if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent(MENU_EVENT, { detail: menuOpen })); }, [menuOpen]);
  const reverse = (): boolean => {
    const v = backFilm.current;
    const rb = rbox.current;
    const rp = rplate.current;
    const hall = box.current;
    const pl = plate.current;
    if (!v || !rb || !rp || !hall || !pl || !clip || byLink.current || riding.current || rideNow.current === "back" || rideNow.current === "flyin" || !rideFirst({ calm, reduced: reducedNow() }) || v.readyState < 2) return false;
    // (the forward ride not yet tidied away under the menu: tidied now)
    if (settle.current) { const s = settle.current; settle.current = null; s(); }
    const html = document.documentElement;
    html.style.overflow = "hidden";
    const scr = rb.getBoundingClientRect();
    const h = hall.getBoundingClientRect();
    const p = pl.getBoundingClientRect();
    const inset = `inset(${h.top - scr.top}px ${scr.right - h.right}px ${scr.bottom - h.bottom}px ${h.left - scr.left}px)`;
    // (it starts where the forward ride ended: the whole screen, the film's own shape covering it — exactly the room)
    const full = coverRect(scr.width, scr.height, v.videoWidth && v.videoHeight ? v.videoWidth / v.videoHeight : clip.tall ? RIDE_AR.tall : RIDE_AR.wide);
    rb.style.clipPath = "inset(0px 0px 0px 0px)";
    Object.assign(rp.style, { left: `${full.left}px`, top: `${full.top}px`, width: `${full.width}px`, height: `${full.height}px` });
    // (the cast, copied in at the very turn they stand at — to fly back in from the sides at the end)
    const mine = [...hall.querySelectorAll<HTMLElement>(".hv-hc")];
    rp.querySelectorAll<HTMLElement>(".hv-hc").forEach((c, i) => {
      const fig = mine[i]?.querySelector<HTMLImageElement>(".hv-stage-fig");
      if (!fig) return;
      c.querySelectorAll<HTMLImageElement>(".hv-stage-fig,.hv-hc-refl").forEach((img) => { img.src = fig.currentSrc || fig.src; });
    });
    setRide("back");
    const anims: Animation[] = [];
    let done = false, shrunk = false, raf = 0;
    const home = () => {
      if (done) return;
      done = true;
      window.clearTimeout(stall);
      cancelAnimationFrame(raf);
      v.removeEventListener("ended", home);
      // (the painted still not yet back over the film — a busy page, a film that ended early: it fades in now, and
      //  the box goes once it is whole — never a pop of the words)
      if (!inked && typeof rp.animate === "function") { inked = true; anims.push(...inkFade(rp, !!clip.tall, 1)); window.setTimeout(land, inkMs(!!clip.tall)); return; }
      land();
    };
    const land = () => {
      html.style.overflow = "";
      // (the hall's own still is under it, the very last frame: the box simply goes — and everything it moved is put
      // back exactly: its cut, its picture's place, its animations, its film rewound)
      setRide("off");
      anims.forEach((a) => a.cancel());
      rb.style.clipPath = "";
      Object.assign(rp.style, { left: "", top: "", width: "", height: "" });
      v.pause();
      try { v.currentTime = 0; } catch { /* not loaded */ }
      window.requestAnimationFrame(() => hall.querySelector<HTMLElement>(".hv-sh-go")?.focus({ preventScroll: true }));
    };
    skip.current = home;
    // INTO THE HALL'S BOX: the mirror of the forward grow, in the reversed film's own time
    const [growFrom, growTo] = clip.tall ? GROW.tall : GROW.wide;
    const shrink = () => {
      shrunk = true;
      const ms = ((growTo - growFrom) / RIDE_RATE) * 1000;
      const ease = "cubic-bezier(.45,0,.25,1)";
      const to = { left: `${p.left - scr.left}px`, top: `${p.top - scr.top}px`, width: `${p.width}px`, height: `${p.height}px` };
      if (typeof rb.animate !== "function") { rb.style.clipPath = inset; Object.assign(rp.style, to); return; }
      anims.push(rb.animate([{ clipPath: "inset(0px 0px 0px 0px)" }, { clipPath: inset }], { duration: ms, easing: ease, fill: "forwards" }));
      anims.push(rp.animate([{ left: rp.style.left, top: rp.style.top, width: rp.style.width, height: rp.style.height }, to], { duration: ms, easing: ease, fill: "forwards" }));
    };
    // THE WAY BACK'S CLOCK: the film's own time — but never far behind real time (a slow phone, a busy page: a film that
    // decodes late never strands the way back half-way; it keeps to its length, and comes home)
    let t0 = 0;
    const clipNow = () => Math.max(v.currentTime, t0 ? ((performance.now() - t0) / 1000) * RIDE_RATE - LAG_S : 0);
    let flying = false, inked = false;
    const tick = () => {
      if (done) return;
      const end = arriveAt(v.duration);
      const T = Number.isFinite(v.duration) ? v.duration : end;
      const now = clipNow();
      if (!shrunk && Number.isFinite(T) && now >= T - growTo) shrink();
      // (the last FLY_IN_S of real time: the cast and the monster fly back in from the sides to their places)
      if (!flying && Number.isFinite(end) && now >= end - FLY_IN_S * RIDE_RATE) { flying = true; setRide("flyin"); }
      // (the painted words come back over the film's last moment — the hall's own still is what it lands on; begun
      //  INK_LEAD_MS before the end, so a film that decodes in steps is never home before the still is whole)
      if (!inked && Number.isFinite(end) && now >= end - (INK_LEAD_MS / 1000) * RIDE_RATE) { inked = true; anims.push(...inkFade(rp, !!clip.tall, 1)); }
      if (now >= end) { home(); return; }
      raf = requestAnimationFrame(tick);
    };
    const stall = window.setTimeout(home, STALL_MS);
    v.addEventListener("ended", home);
    v.addEventListener("playing", () => { if (!t0) t0 = performance.now(); }, { once: true });
    v.muted = true;
    holdRate(v);
    try { v.currentTime = 0; } catch { /* loaded: readyState ≥ 2 */ }
    const pr = v.play();
    if (pr && typeof pr.catch === "function") pr.catch(home);
    raf = requestAnimationFrame(tick);
    return true;
  };
  if (reverseRef) reverseRef.current = reverse;
  // THE RIDE'S BOX — over the whole page (a portal), cut to the hall until the tube: the hall's picture, the film over
  // it (shown the moment it plays — its first frame IS the still), and the cast, flying past; on the way back, the
  // reversed film. A tap anywhere skips (to the room, or home to the hall).
  const rideBox = clip && typeof document !== "undefined" ? createPortal(
    <div ref={rbox} className={`fh is-v2 hv-ridebox${ride !== "off" ? " is-riding" : ""}${ride === "fly" ? " is-flying" : ""}${ride === "back" || ride === "flyin" ? " is-back" : ""}${ride === "flyin" ? " is-flyin" : ""}`} aria-hidden="true" onClick={() => skip.current()}>
      <div ref={rplate} className="hv-rb-plate">
        <img className="hv-rb-pic" src={SLIDE.hallTall} alt="" draggable={false} />
        <video ref={film} className="hv-rb-film" src={clip.src} muted playsInline preload="auto" tabIndex={-1} />
        {back ? <video ref={backFilm} className="hv-rb-back" src={back} muted playsInline preload="auto" tabIndex={-1} /> : null}
        {/* THE PAINTED HALL ACROSS THE HAND-OFF — the films were made before the words, the arrow and the props were
            painted in: the still stays over the film and fades as it starts, and comes back as the way back ends */}
        <img className="hv-rb-ink" src={SLIDE.hallTall} alt="" draggable={false} />
        <HallCast items={items} monster={hallMonster} calm onOpen={() => {}} t={t} />
      </div>
    </div>, document.body) : null;
  // THE WAY INTO THE MENU — "MORE HORROR" is painted on the wall IN the picture (the owner, 2026-12-11: every label
  // drawn over it turned down); this is a clear button over the painted words and the hole, the one stop for the
  // keyboard, its name said in words
  // (a finger going down on the way in: a quick brighten, ~120 ms, before the ride takes over — touch has no hover)
  const press = (e: { pointerType?: string }) => {
    const b = box.current;
    if (!b || e.pointerType === "mouse") return;
    b.classList.add("is-press");
    window.setTimeout(() => b.classList.remove("is-press"), 120);
  };
  const sign = <button type="button" className="hv-sh-go" aria-haspopup="dialog" aria-label={t(GO_NAME)} onClick={go} onPointerDown={press}><span className="hv-sh-cta" aria-hidden="true"><i />{t("Tap here")}</span></button>;
  return (
    <div ref={box} className={`hv-sh${ride !== "off" ? " is-riding" : ""}`}>
      <div ref={plate} className="hv-sh-plate">
        <img className="hv-sh-pic" src={SLIDE.hallTall} alt="" draggable={false} decoding="async" />
        {/* (the far doorway is the picture's own plain dark — the monster stands in the water, with the cast) */}
        <HallCast items={items} monster={hallMonster} calm={calm} onOpen={onOpen} t={t} />
        {/* THE SLIDE RIDES TOO — its upper chute and the painted arrow take a tap (the clear button over the words and
            the hole says it in words; these are more ways in for the finger, not more stops for the keyboard) */}
        {/* (nothing is drawn over the picture at rest; over the way in — a pointer, the keyboard, a finger going down —
            the tunnel, the painted words and the arrow brighten a touch: a lit copy of that patch of the picture) */}
        <img className="hv-sh-lit" src={SLIDE.hallTall} alt="" draggable={false} decoding="async" aria-hidden="true" />
        <button type="button" className="hv-sh-slide" tabIndex={-1} aria-hidden="true" onClick={go} onPointerDown={press} />
        <button type="button" className="hv-sh-arrow" tabIndex={-1} aria-hidden="true" onClick={go} onPointerDown={press} />
        {sign}
      </div>
      {/* (a phone's hint, high on the right of the hall: the slide is the way to the templates) */}
      <button type="button" className="hv-sh-hint" tabIndex={-1} aria-hidden="true" onClick={go} onPointerDown={press}><img src="/film-rooms/tokens/phone.webp" alt="" draggable={false} /><span><b>{t("More templates")}</b><small>{t(HOUSE_STILL ? "Go inside" : "Tap the slide")} ›</small></span></button>
      {title ? <div className="hv-sh-title" aria-hidden="true" style={{ ["--n" as string]: Math.max(4, [...title].length) } as CSSProperties}><b>{title}</b></div> : null}
      {/* (no "Your horror films" button in the hall — the owner, 2026-12-10: "doesn't need a tab button"; they are at the
          page's foot, and in the Archive) */}
      {rideBox}
    </div>
  );
}

/** THE POOL ROOM AT THE END OF THE SLIDE — the "More in …" menu, over the whole page: the room's still (placed exactly as
 *  the ride's last frame), a soft scrim, and the house's categories fading in at its foot, a card at a time; "‹ Back"
 *  to the hall (a quick fade — never the ride in reverse). A card does what the switch's view does — back to Make a film,
 *  its idea in the box and its telling picked; the cameras open their own list. Its own address (#more-horror) while it
 *  is open, so a refresh or a link opens it again, at rest. Escape goes back. */
export function SlideTrip({ calm, entry = "fade", approach = 0, shelf: offered, cams, onPrompt, onCamera, onClose, onReverse, t }: {
  calm: boolean;
  /** "ride": the room is already on the screen (the ride's last frame) — the cards are already standing in it; "fade": a
   *  quick fade, the cards rising out of the water */
  entry?: MenuEntry;
  /** (the ride's last seconds) ms until the ride hands over: the room is still the film — the cards stand far off in it,
   *  toward the room's vanishing point, and come up to meet the camera, landing as it hands over */
  approach?: number;
  shelf: MoreShelf;
  cams: ReadonlyArray<{ key: string; name: string; still: string; clip: string; href: string }>;
  onPrompt: (tile: MoreTile) => void;
  onCamera: () => void;
  onClose: () => void;
  /** Back: start the ride backwards under the menu — true when it has started (false: the quick fade) */
  onReverse?: () => boolean;
  t: T;
}) {
  calm = calm || HOUSE_STILL;
  const [camsOpen, setCamsOpen] = useState(false);
  const [leaving, setLeaving] = useState<false | "fade" | "reverse">(false);
  const back = useRef<HTMLButtonElement | null>(null);
  const grid = useRef<HTMLDivElement | null>(null);
  // THE TRAVEL: each card starts off toward the room's vanishing point (the far archway — the screen's middle, 44% down)
  // from wherever it will stand, so coming forward reads as the camera flying up to them (and going back, the reverse)
  const [travel] = useState(approach);
  // THE ROOM'S STILL, LOADED: until it is (a slow line), the room stays see-through — the ride's last frame is held under
  // it — never a black room
  const pic = useRef<HTMLImageElement | null>(null);
  const [roomOk, setRoomOk] = useState(false);
  useEffect(() => { const p = pic.current; if (p && p.complete && p.naturalWidth > 0) setRoomOk(true); }, []);
  const aim = () => {
    const g = grid.current;
    if (!g) return;
    const vx = window.innerWidth / 2, vy = window.innerHeight * VANISH_Y;
    g.querySelectorAll<HTMLElement>(".hv-mcard").forEach((c) => {
      const r = c.getBoundingClientRect();
      c.style.setProperty("--vx", `${Math.round((vx - (r.left + r.width / 2)) * 0.62)}px`);
      c.style.setProperty("--vy", `${Math.round((vy - (r.top + r.height / 2)) * 0.62)}px`);
    });
  };
  useEffect(() => { if (travel) aim(); }, [travel]); // eslint-disable-line react-hooks/exhaustive-deps
  const shelf = shelfFor(offered, cams);
  const tiles = shelf.tiles.filter((x) => x.go.kind !== "cameras" || cams.length > 0).slice(0, MORE_MAX);
  const unhash = () => { try { if (window.location.hash === MENU_HASH) window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search); } catch { /* the page keeps its address */ } };
  // BACK TO THE HALL: the ride backwards, where it can be (the cards fly back to the far end and fade, the room's still
  // gives way to the reversed film under it) — otherwise a quick fade; then gone
  const leave = () => {
    // (not while the ride is still flying in: it would only come round and open the menu again over a hall half-put-back)
    if (leaving || approach > 0) return;
    unhash();
    aim();
    const rev = !calm && !camsOpen && !!onReverse?.();
    setLeaving(rev ? "reverse" : "fade");
    window.setTimeout(onClose, calm ? 0 : rev ? 420 : 200);
  };
  const leaveNow = useRef(leave);
  leaveNow.current = leave;
  // the keyboard starts on "Back"; the page under it does not scroll; Escape goes back to the hall; its own address
  useEffect(() => { back.current?.focus({ preventScroll: true }); }, [camsOpen]);
  useEffect(() => {
    const html = document.documentElement;
    const was = html.style.overflow;
    html.style.overflow = "hidden";
    try { if (window.location.hash !== MENU_HASH) window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search + MENU_HASH); } catch { /* the page keeps its address */ }
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { e.stopPropagation(); leaveNow.current(); } };
    window.addEventListener("keydown", key, true);
    // (2026-12-15, the owner: "the screen locked on mobile… after traveling through the slide and back": the menu opened
    //  while the ride still held the page, so it kept that lock and put it BACK when it closed. Closing never locks: the page
    //  is freed, unless the ride home is still playing — and that ride frees it when it lands)
    return () => { html.style.overflow = was === "hidden" || !document.querySelector(".fh[data-v2ride]") ? "" : "hidden"; window.removeEventListener("keydown", key, true); };
  }, []);
  const node = (
    <div className={`fh is-v2 hv-trip is-${entry}${approach > 0 ? " is-approach" : ""}${travel > 0 ? " is-travel" : ""}${entry === "ride" && !roomOk ? " is-roomwait" : ""}${leaving === "fade" ? " is-leaving" : leaving === "reverse" ? " is-reversing" : ""}`} role="dialog" aria-modal="true" aria-label={t("More horror")}
      style={travel > 0 ? ({ ["--travel" as string]: `${Math.round(travel)}ms` } as CSSProperties) : undefined}>
      {/* THE ROOM: the ride's last frame, as a still — exactly where the ride left it */}
      <span className="hv-room" aria-hidden="true"><img ref={pic} className="hv-room-pic" src={SLIDE.roomTall} alt="" draggable={false} onLoad={() => setRoomOk(true)} />{calm ? null : <><span className="hv-room-water" /><span className="hv-room-sky" /></>}</span>
      <i className="hv-room-scrim" aria-hidden="true" />
      <div className="hv-menu">
        <div className={shelf.groups ? "hv-menu-in is-grouped" : "hv-menu-in"}>
          <button ref={back} type="button" className="hv-menu-back" onClick={() => (camsOpen ? setCamsOpen(false) : leave())}>
            <span aria-hidden="true">‹</span> {camsOpen ? t(shelf.label) : t("Back")}
          </button>
          <header className="hv-menu-head">
            {/* (the owner, 2026-12-10: "isn't very explanatory to what it is" — it says what it holds) */}
            <h2>{camsOpen ? t("Caught on camera") : t("More horror")}</h2>
            <p>{camsOpen ? t("Pick a camera") : shelf.groups ? <><span className="hv-line-wide">{t(shelf.line)}</span><span className="hv-line-ph">{t("Haunted cameras and cursed tapes.")}</span></> : t(shelf.line)}</p>
          </header>
          {shelf.groups ? (
            <div ref={grid} className="hv-menu-groups" key={camsOpen ? "cams" : "tiles"}>
              {camsOpen ? (
                <div className="hv-menu-grid">
                  {cams.map((c, k) => (
                    <a key={c.key} className="hv-mcard" href={c.href} data-cam={c.key} onClick={() => { unhash(); onCamera(); }} style={{ ["--k" as string]: k } as CSSProperties}>
                      <span className="hv-mcard-pic"><HouseClip src={c.clip} poster={c.still} live={!calm} calm={calm} /></span>
                      <span className="hv-mcard-txt"><b>{t(c.name)}</b></span>
                    </a>
                  ))}
                </div>
              ) : moreGroups(shelf, tiles).map((g, gi, all) => {
                // (each card's place in the whole room, for its rise)
                const k0 = all.slice(0, gi).reduce((n, x) => n + x.tiles.length, 0);
                return (
                  <section key={g.key} className="hv-menu-group" data-group={g.key}>
                    {g.name ? <h3 className="hv-menu-gname">{t(g.name)}</h3> : null}
                    <div className="hv-menu-grid">
                      {g.tiles.map((x, j) => {
                        const k = k0 + j;
                        const style = { ["--k" as string]: k } as CSSProperties;
                        const txt = <span className="hv-mcard-txt"><b>{t(x.name)}</b><small>{t(x.line)}</small></span>;
                        if (x.go.kind === "prompt" || x.go.kind === "cameras") {
                          return (
                            <button type="button" key={x.key} data-more={x.key} className="hv-mcard" style={style} onClick={() => { if (x.go.kind === "cameras") { setCamsOpen(true); return; } unhash(); onPrompt(x); }}>
                              <span className="hv-mcard-pic"><MorePic x={x} calm={calm} t={t} /><MoreMark x={x} t={t} /></span><MoreThing x={x} />{txt}
                            </button>
                          );
                        }
                        const href = moreHref(x, cams);
                        return href ? (
                          <a key={x.key} data-more={x.key} className="hv-mcard" href={href} style={style} onClick={() => { unhash(); onCamera(); }}>
                            <span className="hv-mcard-pic"><MorePic x={x} calm={calm} t={t} /><MoreMark x={x} t={t} /></span><MoreThing x={x} />{x.adult ? <i className="hv-adult">18+</i> : null}{txt}
                          </a>
                        ) : (
                          <div key={x.key} data-more={x.key} className="hv-mcard is-soon" aria-disabled="true" style={style}>
                            <span className="hv-mcard-pic"><MorePic x={x} calm={calm} t={t} /><MoreMark x={x} t={t} /></span><MoreThing x={x} /><i className="hv-soon">{t("Coming soon")}</i>{txt}
                          </div>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          ) : (
            <div ref={grid} className="hv-menu-grid" key={camsOpen ? "cams" : "tiles"}>
              {camsOpen ? cams.map((c, k) => (
                <a key={c.key} className="hv-mcard" href={c.href} data-cam={c.key} onClick={() => { unhash(); onCamera(); }} style={{ ["--k" as string]: k } as CSSProperties}>
                  <span className="hv-mcard-pic"><HouseClip src={c.clip} poster={c.still} live={!calm} calm={calm} /></span>
                  <span className="hv-mcard-txt"><b>{t(c.name)}</b></span>
                </a>
              )) : tiles.map((x, k) => (
                <button type="button" key={x.key} data-more={x.key} className="hv-mcard" style={{ ["--k" as string]: k } as CSSProperties} onClick={() => { if (x.go.kind === "cameras") { setCamsOpen(true); return; } unhash(); onPrompt(x); }}>
                  <span className="hv-mcard-pic">{x.clip ? <HouseClip src={x.clip} poster={x.still || ""} live={!calm} calm={calm} /> : <img src={x.still} alt="" loading="lazy" decoding="async" />}</span>
                  <span className="hv-mcard-txt"><b>{t(x.name)}</b><small>{t(x.line)}</small></span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
  return typeof document === "undefined" ? node : createPortal(node, document.body);
}

/** THE FEED: now and then the thing in the far doorway is GONE, and then CLOSER (`data-v2door` on the house: a mark of
 *  its own, never a class). Not under less motion, not in a hidden tab, not while the hall is off the screen, never
 *  during the way in or the blackout. (Its camera stamp and its clock are gone — the owner, 2026-12-12: "remove
 *  it entirely, every screen size"; what is drawn is only an empty, hidden mark the house is found from.) */

/** THE TEMPLATES ON THE PAGE (the owner, 2026-12-15: "we need to use the termonology Templates"; the honeycomb "under the
 *  live hubs on the left side utilizing space" — and on a phone "it looks destracting… mobile just has the animation"):
 *  on a desktop the room's templates stand under the hall, over the picture of the room they lead to, 2-3-2; a phone and
 *  a tablet keep the slide (the comb is not drawn below 1024 px). A card does what it does in the room: a camera opens
 *  its maker, a prompt fills the builder, "Coming soon" waits. */
const COMB_ROWS = [["phone", "camcorder"], ["house", "exorcism", "doorbell"], ["vhs", "pov"]];
export function TemplateComb({ shelf: offered, cams, calm, room, onPrompt, t }: {
  shelf: MoreShelf;
  cams: ReadonlyArray<{ key: string; name: string; still: string; clip: string; href: string }>;
  calm: boolean;
  /** the picture of the room the templates live in */
  room: string;
  onPrompt: (tile: MoreTile) => void;
  t: T;
}) {
  const shelf = shelfFor(offered, cams);
  const tiles = shelf.tiles.filter((x) => x.go.kind !== "cameras" || cams.length > 0).slice(0, MORE_MAX);
  const byKey = new Map(tiles.map((x) => [x.key, x]));
  const placed = new Set(COMB_ROWS.flat());
  const rows = COMB_ROWS.map((r) => r.map((k) => byKey.get(k)).filter((x): x is MoreTile => !!x)).filter((r) => r.length);
  const rest = tiles.filter((x) => !placed.has(x.key));
  for (let i = 0; i < rest.length; i += 3) rows.push(rest.slice(i, i + 3));
  if (!rows.length) return null;
  const card = (x: MoreTile) => {
    const inner = <><span className="hv-cb-pic"><MorePic x={x} calm={calm} t={t} /><MoreMark x={x} t={t} /><b>{t(x.name)}</b></span><MoreThing x={x} /></>;
    if (x.go.kind === "prompt") return <button type="button" key={x.key} data-more={x.key} className="hv-cb" onClick={() => onPrompt(x)}>{inner}</button>;
    const href = x.go.kind === "cameras" ? (cams[0]?.href ?? null) : moreHref(x, cams);
    return href
      ? <a key={x.key} data-more={x.key} className="hv-cb" href={href}>{inner}{x.adult ? <i className="hv-adult">18+</i> : null}</a>
      : <div key={x.key} data-more={x.key} className="hv-cb is-soon" aria-disabled="true">{inner}<i className="hv-soon">{t("Coming soon")}</i></div>;
  };
  return (
    <section className="hv-comb" aria-label={t("Horror templates")} style={{ ["--hv-cb-room" as string]: `url(${room})` } as CSSProperties}>
      <h2 className="hv-cb-h"><b>{t("Horror templates")}</b> <span>{t("Formats you can only make here")}</span></h2>
      {rows.map((r, i) => <div key={i} className="hv-cb-row">{r.map(card)}</div>)}
    </section>
  );
}

export function Feed({ calm, seen }: { calm: boolean; seen: boolean }) {
  const clock = useRef<HTMLElement | null>(null);
  const seenNow = useRef(seen);
  seenNow.current = seen;
  useEffect(() => {
    const root = clock.current?.closest<HTMLElement>(".fh");
    if (!root || calm) return;
    let ids: number[] = [];
    const again = () => {
      ids.push(window.setTimeout(() => {
        if (!document.hidden && seenNow.current && !root.classList.contains("is-arriving") && !root.hasAttribute("data-near") && !root.hasAttribute("data-cut")) {
          root.setAttribute("data-v2door", "gone");
          ids.push(window.setTimeout(() => root.setAttribute("data-v2door", "closer"), 1700));
          ids.push(window.setTimeout(() => root.removeAttribute("data-v2door"), 1700 + 2600));
        }
        ids = ids.slice(-4);
        again();
      }, 16000 + Math.random() * 14000));
    };
    again();
    return () => { ids.forEach((id) => window.clearTimeout(id)); root.removeAttribute("data-v2door"); };
  }, [calm]);
  return <i ref={clock} className="hv-feed" hidden aria-hidden="true" />;
}

/** THE DOORWAY'S SNOW: a camera's faint interference, inside the far doorway only (it is cut by the doorway, and every
 *  word in the hall stands over it). `k` is the picked monster: when it changes, the snow bursts once. */
export function DoorStatic({ calm, k }: { calm: boolean; k: string }) {
  const [burst, setBurst] = useState(false);
  const was = useRef(k);
  useEffect(() => {
    if (was.current === k) return;
    was.current = k;
    if (calm) return;
    setBurst(true);
    const id = window.setTimeout(() => setBurst(false), 480);
    return () => window.clearTimeout(id);
  }, [k, calm]);
  return <i className={`hv-door${burst ? " is-burst" : ""}`} aria-hidden="true"><i className="hv-snow" /></i>;
}

const NOISE = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .75  0 0 0 0 1  0 0 0 0 .82  0 0 0 1.6 -.35'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")`;

/** V2's own sheet: every rule names `.fh.is-v2` — the house's own sheet (FILM_HOUSE_CSS) is not touched. */
export const HALL_V2_CSS = `
/* A SPOT INSIDE THE PLACE (the owner, 2026-12-16) — a row of small chips under the places, wrapping */
.fh.is-v2 .hv-words{display:grid;grid-template-columns:1fr 1fr;gap:4px;margin:0 0 10px;padding:4px;border-radius:14px;background:rgba(20,32,26,.08);}
.fh.is-v2 .hv-words button{min-height:44px;border:0;border-radius:11px;background:transparent;color:inherit;font:600 14.5px/1.2 Poppins,sans-serif;cursor:pointer;}
.fh.is-v2 .hv-words button[aria-pressed="true"]{background:#fff;color:#14201A;box-shadow:0 1px 3px rgba(20,32,26,.18);}
.fh.is-v2 .hv-words-box{min-height:170px;line-height:1.6;}
.fh.is-v2 .hv-spots{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:10px;}
.fh.is-v2 .hv-mv-sound{display:grid;gap:6px;margin-top:12px;}
.fh.is-v2 .hv-mv-sound small{font-weight:600;color:#6B766F;margin-left:4px;}
.fh.is-v2 .hv-mv-sound input{width:100%;min-height:44px;padding:10px 12px;border-radius:12px;border:1px solid #C9D3CC;background:#fff;color:#14201A;font:500 14px/1.3 Inter,sans-serif;}
.fh.is-v2 .hv-mv-sound input:focus-visible{outline:2px solid var(--green2,#1EA85C);outline-offset:2px;}
.fh.is-v2 .hv-spots-h{width:100%;font:700 12.5px/1.3 Poppins,sans-serif;color:#4A554E;}
.fh.is-v2 .hv-spot{min-height:36px;padding:6px 12px;border-radius:999px;border:1px solid #C9D3CC;background:#fff;color:#14201A;font:600 13px/1.2 Poppins,sans-serif;cursor:pointer;}
.fh.is-v2 .hv-spot.on{background:#0C7A46;border-color:#0C7A46;color:#fff;}
/* ---- THE HORROR HALL, V2 (components/film/HorrorHallV2.tsx) — an operator's, behind HORROR_HALL_V2 ---- */
/* 1 · THE SCREEN FILLED. Nothing runs off the right edge: the house clips sideways, the starters and the cast line wrap
   inside the studio instead of running under its edge (and no "vs" between the people and the monster). */
.fh.is-v2{overflow-x:clip;}
.fh.is-v2 .fh-vs{display:none;}
.fh.is-v2 .fh-castrow{flex-wrap:wrap;overflow:visible;margin-inline-end:0;padding-inline-end:2px;row-gap:8px;}
/* (from a tablet up the starters stand side by side, each read whole, wrapped, instead of a row that runs under the
   studio's edge; a phone keeps its row to swipe, inside its own screen) */
@media(min-width:600px){
  .fh.is-v2 .fh-starters{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));overflow:visible;margin-inline-end:0;padding-inline-end:0;}
  .fh.is-v2 .fh-starters button{max-width:none;min-height:38px;padding:5px 12px;border-radius:12px;white-space:normal;text-align:start;line-height:1.25;}
}
/* (…and on a laptop whose browser leaves it under 700 px of height, one line each — the Length strip stays clear of Start) */
@media(min-width:1024px) and (max-height:699px){
  .fh.is-v2 .fh-starters button{display:block;min-height:30px;padding-block:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;border-radius:99px;}
}
/* …and on a short wide screen (a 1366 × 768 laptop) the slack above Start goes to the tellings' own films: each is a
   card again, its film as tall as the screen leaves — never under a strip of 56 px (under 700 px of height there is no
   slack to give: the rows stay as they are) */
@media(min-width:1024px) and (min-height:700px) and (max-height:820px){
  .fh.is-v2 .fh-sec-tells{flex:1 1 auto;display:flex;flex-direction:column;min-height:0;max-height:none;}
  .fh.is-v2 .fh-sec-tells .fh-tells{flex:1 1 auto;min-height:0;}
  .fh.is-v2 .fh-tell{display:flex;flex-direction:column;min-height:0;padding:6px 6px 8px;}
  .fh.is-v2 .fh-tell .fh-vid{flex:1 1 0;align-self:stretch;width:auto;min-height:56px;max-height:230px;aspect-ratio:auto;border-radius:9px;}
  .fh.is-v2 .fh-tell b{margin:6px 4px 0;}
  .fh.is-v2 .fh-tell em{margin:2px 4px 0;}
  .fh.is-v2 .fh-pop{left:11px;right:auto;top:11px;}
  .fh.is-v2 .fh-tick{left:auto;right:11px;top:11px;width:20px;height:20px;}
}

/* 2 · THE CAST TURN: the figure is the house's own picture (fh-fig-pic / fh-fig-lit) — only its frames move */
.fh.is-v2 .hv-turn{will-change:contents;}

/* 3 · THE CAST FILE — risen from the hall's floor, where the cast tray rises */
.fh.is-v2 .hv-file{position:absolute;z-index:9;left:12px;right:12px;bottom:12px;display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:14px;padding:12px 48px 12px 12px;border-radius:18px;color:var(--fh-cream);background:rgba(5,16,11,.95);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);box-shadow:0 0 0 1px rgba(243,217,140,.42),0 -18px 50px rgba(0,0,0,.7);animation:hvFileIn .26s cubic-bezier(.2,.8,.2,1) both;}
@media(min-width:1024px){.fh.is-v2 .hv-file{left:50%;right:auto;width:min(470px,calc(100% - 40px));translate:-50% 0;bottom:18px;}}
.fh.is-v2 .hv-file-stage{position:relative;display:block;width:112px;height:196px;border-radius:12px;overflow:hidden;background:radial-gradient(80% 46% at 50% 96%,rgba(63,224,140,.26),transparent 72%),linear-gradient(#08130d,#020604);box-shadow:inset 0 0 0 1px rgba(63,224,140,.28);}
.fh.is-v2 .hv-file-fig{position:absolute;left:50%;bottom:4px;height:95%;width:auto;max-width:none;translate:-50% 0;filter:brightness(.92) contrast(1.06) drop-shadow(0 0 10px rgba(63,224,140,.28));}
.fh.is-v2 .hv-file-fig.is-flat{left:0;bottom:0;width:100%;height:100%;translate:none;object-fit:cover;object-position:50% 14%;}
.fh.is-v2 .hv-file-txt{min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:4px;}
.fh.is-v2 .hv-file-tag{font-size:11px;font-weight:600;line-height:1.3;color:var(--fh-gold);}
.fh.is-v2 .hv-file-name{font-size:24px;font-weight:800;letter-spacing:-.01em;line-height:1.1;overflow-wrap:anywhere;}
.fh.is-v2 .hv-file-acts{display:flex;flex-wrap:wrap;gap:8px;margin-top:6px;}
.fh.is-v2 .hv-voice,.fh.is-v2 .hv-change{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 15px;border-radius:99px;font-size:13px;font-weight:600;white-space:nowrap;transition:background .2s,box-shadow .2s;}
.fh.is-v2 .hv-voice{color:#dff7e9;background:rgba(30,168,92,.16);box-shadow:inset 0 0 0 1px rgba(30,168,92,.6);}
.fh.is-v2 .hv-voice.on{background:rgba(30,168,92,.3);box-shadow:inset 0 0 0 2px var(--fh-green2);}
.fh.is-v2 .hv-change{color:var(--fh-gold);box-shadow:inset 0 0 0 1px rgba(243,217,140,.55);}
@media(hover:hover){.fh.is-v2 .hv-voice:hover{background:rgba(30,168,92,.28);}.fh.is-v2 .hv-change:hover{background:rgba(243,217,140,.12);}}
.fh.is-v2 .hv-file .fh-ico{width:13px;height:13px;flex:none;}
.fh.is-v2 .hv-bars{display:inline-flex;align-items:flex-end;gap:2px;height:12px;}
.fh.is-v2 .hv-bars b{display:block;width:3px;height:100%;border-radius:1px;background:currentColor;transform-origin:50% 100%;animation:hvBars .9s ease-in-out infinite;}
.fh.is-v2 .hv-bars b:nth-child(2){animation-delay:-.3s;}.fh.is-v2 .hv-bars b:nth-child(3){animation-delay:-.6s;}
.fh.is-v2 .hv-file-x{position:absolute;right:4px;top:4px;width:44px;height:44px;display:grid;place-items:center;border-radius:50%;font-size:22px;line-height:1;color:var(--fh-mute);}
@media(hover:hover){.fh.is-v2 .hv-file-x:hover{color:var(--fh-cream);background:rgba(244,241,230,.08);}}
.fh.is-v2 .hv-file button:focus-visible{outline:2px solid var(--fh-gold);outline-offset:2px;}
@media(max-width:420px){.fh.is-v2 .hv-file{gap:11px;padding-right:44px;}.fh.is-v2 .hv-file-stage{width:92px;height:168px;}.fh.is-v2 .hv-file-name{font-size:20px;}.fh.is-v2 .hv-voice,.fh.is-v2 .hv-change{padding:0 12px;font-size:12.5px;}}
@keyframes hvFileIn{from{opacity:0;scale:.96;}to{opacity:1;scale:1;}}
@keyframes hvBars{0%,100%{transform:scaleY(.3);}50%{transform:scaleY(1);}}

/* …the far doorway's snow: inside the doorway only, under every word */
.fh.is-v2 .hv-door{position:absolute;inset:0;overflow:hidden;pointer-events:none;}
.fh.is-v2 .hv-snow{position:absolute;inset:-50%;background-image:${NOISE};background-size:150px 150px;opacity:.09;mix-blend-mode:screen;animation:hvSnow .34s steps(4) infinite,hvCreep 13s ease-in-out infinite;}
.fh.is-v2 .hv-door.is-burst .hv-snow{opacity:.75;animation:hvSnow .18s steps(4) infinite;}
@keyframes hvSnow{0%{transform:translate(0,0);}25%{transform:translate(-37px,21px);}50%{transform:translate(23px,-41px);}75%{transform:translate(-11px,-17px);}100%{transform:translate(31px,9px);}}
@keyframes hvCreep{0%,100%{opacity:.07;}55%{opacity:.2;}62%{opacity:.1;}}
/* …and the thing in it: now and then GONE — and when it is back, it is CLOSER; it sinks back into the dark slowly */
.fh.is-v2 .fh-mon,.fh.is-v2 .fh-lurk{transition:transform .16s cubic-bezier(.3,1.6,.5,1),scale 1.8s cubic-bezier(.3,.7,.2,1),translate 1.8s cubic-bezier(.3,.7,.2,1);}
.fh.is-v2[data-v2door] .fh-mon,.fh.is-v2[data-v2door] .fh-lurk{scale:1.24;translate:0 8%;transition:transform .16s cubic-bezier(.3,1.6,.5,1),scale 0s,translate 0s;}
.fh.is-v2[data-v2door=gone] .fh-mon,.fh.is-v2[data-v2door=gone] .fh-lurk,.fh.is-v2[data-v2door=gone] .fh-eyes{opacity:0;}

/* 5 · THE LOBBY LOOK (the owner, 2026-12-08: "PREMIUM and Crisp. Zero slack … strictly polished and crispy", "Minimalistically
   dope"). Our own look — one accent (#3fe08c) on near-black, 1px lines, ONE small radius (6px), short tracked uppercase
   labels, snappy ease-out (120–200 ms), a picked thing that pops (a bright line and a touch of scale), and a console-menu
   cursor for the keyboard. No heavy blur, no soft glow pools. */
.fh.is-v2{--hv-acc:#3fe08c;--hv-acc-d:rgba(63,224,140,.5);--hv-ink:#eafff2;--hv-ink2:#a9c9b6;--hv-line:rgba(234,255,242,.12);--hv-fill:rgba(234,255,242,.035);--hv-r:6px;--hv-ease:cubic-bezier(.2,.9,.3,1);}
.fh.is-v2 .fh-room{background:#050807;}
.fh.is-v2 .fh-room::after{opacity:0;}
.fh.is-v2 .fh-room::before{background:var(--hv-line);}
.fh.is-v2 .fh-startbar{background:linear-gradient(to top,#050807 0,#050807 86%,rgba(5,8,7,0));}
.fh.is-v2 .fh-eyebrow{color:var(--hv-acc);letter-spacing:.22em;}
.fh.is-v2 .fh-head h2{font-weight:800;letter-spacing:-.025em;color:var(--hv-ink);}
.fh.is-v2 .fh-lab{font-size:11px;letter-spacing:.2em;color:var(--hv-ink);}
.fh.is-v2 .fh-lab>i{color:var(--hv-acc);font-weight:700;}
/* (the owner, 2026-12-15: "the text beside step numbers are relatively bland and don't segregate things too much"): each step opens
   with a filled number badge and a bold title, and a soft rule above it parts it from the step before */
.fh.is-v2 .fh-pane .fh-sec+.fh-sec,.fh.is-v2 .hv-top-steps .fh-sec,.fh.is-v2 .hv-sec-extras,.fh.is-v2 .hv-sec-len{border-top:1px solid rgba(20,32,26,.09);padding-top:18px;margin-top:18px;}
.fh.is-v2 .fh-lab{align-items:baseline;gap:8px;font:800 14px/1.3 Poppins,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#14201A;}
.fh.is-v2 .fh-lab>i{display:inline;flex:none;width:auto;height:auto;border-radius:0;background:none !important;box-shadow:none;color:#1E9E58 !important;font:800 13px/1 Poppins,sans-serif;font-style:normal;letter-spacing:.14em;text-transform:uppercase;}
.fh.is-v2 .fh-lab>i::before{content:"Step ";}
.fh.is-v2:lang(es) .fh-lab>i::before{content:"Paso ";}
.fh.is-v2:lang(fr) .fh-lab>i::before{content:"Étape ";}
.fh.is-v2:lang(de) .fh-lab>i::before{content:"Schritt ";}
.fh.is-v2:lang(zh) .fh-lab>i::before{content:"步骤 ";}
.fh.is-v2:lang(ur) .fh-lab>i::before{content:"مرحلہ ";}
.fh.is-v2 .fh-lab>i::after{content:" ·";color:#14201A;}
.fh.is-v2 .fh-lab .hv-how{flex-basis:100%;margin-top:4px;font-size:12.5px;font-weight:600;letter-spacing:0;text-transform:none;color:#4A554E;}
.fh.is-v2 .fh-rule{color:var(--hv-ink2);}
/* every control: the same fill, the same 1px line, the same corner, the same quick ease */
.fh.is-v2 .fh-idea,.fh.is-v2 .fh-tell,.fh.is-v2 .fh-chip,.fh.is-v2 .fh-shape,.fh.is-v2 .fh-starters button,.fh.is-v2 .fk-len,.fh.is-v2 .fh-camt{border-radius:var(--hv-r);background:var(--hv-fill);box-shadow:inset 0 0 0 1px var(--hv-line);transition:box-shadow .14s ease-out,background .14s ease-out,color .14s ease-out,scale .16s var(--hv-ease),transform .16s var(--hv-ease);}
.fh.is-v2 .fh-starters button{color:var(--hv-ink2);}
/* (a starter is two lines at most — its line is an outline, and its top and bottom air a transparent border, so a third
   line is cut cleanly at the padding and never shows a sliver) */
@media(min-width:600px){
  .fh.is-v2 .fh-starters button{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;padding-block:0;border-block:5px solid transparent;max-height:calc(2.5em + 10px);min-height:0;box-shadow:none;outline:1px solid var(--hv-line);outline-offset:-1px;}
  .fh.is-v2 .fh-starters button:hover{outline-color:var(--hv-acc-d);box-shadow:none;}
  .fh.is-v2 .fh-starters button:focus-visible{outline:2px solid var(--hv-acc);outline-offset:2px;}
}
@media(min-width:1024px) and (max-height:699px){.fh.is-v2 .fh-starters button{display:block;max-height:none;min-height:30px;border-block-width:7px;line-height:16px;white-space:nowrap;text-overflow:ellipsis;}}
.fh.is-v2 .fh-tell .fh-vid,.fh.is-v2 .fh-camt .fh-vid{border-radius:calc(var(--hv-r) - 2px);}
.fh.is-v2 .fh-chip-pic{border-radius:4px;}
.fh.is-v2 .fh-chip.is-open{outline:0;box-shadow:inset 0 0 0 1px var(--hv-line);background:none;}
.fh.is-v2 .fh-chip.is-add ~ .fh-chip.is-add{display:none;} /* (one + is enough: a second empty place does not get a second button) */
.fh.is-v2 .fh-idea:focus{background:rgba(234,255,242,.05);box-shadow:inset 0 0 0 1px var(--hv-acc);}
@media(hover:hover){
  .fh.is-v2 .fh-tell:hover,.fh.is-v2 .fh-chip:hover,.fh.is-v2 .fh-shape:hover,.fh.is-v2 .fh-starters button:hover{background:rgba(63,224,140,.07);box-shadow:inset 0 0 0 1px var(--hv-acc-d);color:var(--hv-ink);}
}
/* PICKED: a bright line and a touch of scale — it pops */
.fh.is-v2 .fh-tell.on,.fh.is-v2 .fh-chip.on,.fh.is-v2 .fh-shape.on{background:rgba(63,224,140,.1);box-shadow:inset 0 0 0 1px var(--hv-acc),0 0 0 1px var(--hv-acc),0 0 16px -6px var(--hv-acc);}
.fh.is-v2 .fh-tell.on{scale:1.02;}
.fh.is-v2 .fh-film.is-live{transform:none;}
.fh.is-v2 .fh-film.is-live .fh-vid{box-shadow:0 0 0 1px var(--hv-acc-d);}
.fh.is-v2 .fh-tick{background:var(--hv-acc);}
.fh.is-v2 .fh-tick .fh-ico path{stroke:#04110a;}
.fh.is-v2 .fh-pop{border-radius:3px;background:var(--hv-acc);color:#04110a;letter-spacing:.1em;}
.fh.is-v2 .fh-tell em{color:var(--hv-acc);}
.fh.is-v2 .fh-free{border-radius:99px;background:#0C7A46;color:#fff;}
.fh.is-v2 .fh-surprise{border-radius:var(--hv-r);color:var(--hv-acc);box-shadow:inset 0 0 0 1px var(--hv-acc-d);transition:background .14s ease-out;}
/* THE CURSOR: the keyboard's place, like a console menu's — a bright frame, nothing soft */
.fh.is-v2 a:focus-visible,.fh.is-v2 button:focus-visible,.fh.is-v2 textarea:focus-visible{outline:2px solid var(--hv-acc);outline-offset:2px;border-radius:var(--hv-r);}
/* START: the one solid thing — the accent, square-cornered, a word like a menu's */
.fh.is-v2 .fh-start{border-radius:var(--hv-r);background:var(--hv-acc);color:#04110a;box-shadow:none;transition:filter .12s ease-out,scale .16s var(--hv-ease);}
.fh.is-v2 .fh-start-go{text-transform:uppercase;letter-spacing:.16em;font-weight:800;}
.fh.is-v2 .fh-start small{border-color:rgba(4,17,10,.28);}
@media(hover:hover){.fh.is-v2 .fh-start:hover{transform:none;filter:brightness(1.08);box-shadow:0 0 0 1px var(--hv-acc),0 0 22px -6px var(--hv-acc);}}
.fh.is-v2 .fh-start:active{transform:none;scale:.985;}
.fh.is-v2 .fh-sum{color:var(--hv-ink2);}
/* the hall's own pieces, squared to the same corner */
.fh.is-v2 .fh-back{border-radius:var(--hv-r);}
.fh.is-v2 .fh-plate{border-radius:4px;}
.fh.is-v2 button.fh-fig:hover .fh-plate,.fh.is-v2 button.fh-fig:focus-visible .fh-plate,.fh.is-v2 button.fh-fig.on .fh-plate{box-shadow:0 0 0 1px var(--hv-acc);color:var(--hv-ink);}
.fh.is-v2 button.fh-fig:focus-visible{outline:0;}
/* …and the cast file: solid, crisp, no blur */
.fh.is-v2 .hv-file{border-radius:8px;background:#050a07;-webkit-backdrop-filter:none;backdrop-filter:none;box-shadow:0 0 0 1px var(--hv-acc-d),0 18px 40px rgba(0,0,0,.75);}
.fh.is-v2 .hv-file-stage{border-radius:var(--hv-r);}
.fh.is-v2 .hv-file-tag{color:var(--hv-acc);text-transform:uppercase;letter-spacing:.14em;font-size:10.5px;}
.fh.is-v2 .hv-voice,.fh.is-v2 .hv-change{border-radius:var(--hv-r);transition:background .14s ease-out,box-shadow .14s ease-out;}
.fh.is-v2 .hv-voice{color:#04110a;background:var(--hv-acc);box-shadow:none;}
.fh.is-v2 .hv-voice.on{background:var(--hv-acc);box-shadow:0 0 0 1px var(--hv-acc),0 0 16px -4px var(--hv-acc);}
.fh.is-v2 .hv-change{color:var(--hv-ink);box-shadow:inset 0 0 0 1px var(--hv-line);}
@media(hover:hover){.fh.is-v2 .hv-voice:hover{background:#5ff0a4;}.fh.is-v2 .hv-change:hover{background:rgba(63,224,140,.08);box-shadow:inset 0 0 0 1px var(--hv-acc-d);}}
.fh.is-v2 .hv-file-x{border-radius:var(--hv-r);}

/* 6 · THE TELLINGS' PICTURES, CLEAN (the owner, 2026-12-09: "I don't like the white Line that goes from top to bottom
   on the cards"): the line is in the samples themselves — a door's bright edge (Narrated Pictures, 23–33% across), a
   door frame (Narrated Video, 58–64%), a frame at the right edge (Acted Film, 92–96%). Each card is framed past it:
   made WIDER than its card (so it is cut at the side, whatever the card's shape) and slid so the line is outside the
   card, and held on the face. (The film over it is framed the same.) */
.fh.is-v2 .fh-tell[data-pick=still] .fh-vid>img,.fh.is-v2 .fh-tell[data-pick=still] .fh-vid>video{width:148%;left:-48%;right:auto;object-position:50% 36%;}
.fh.is-v2 .fh-tell[data-pick=told] .fh-vid>img,.fh.is-v2 .fh-tell[data-pick=told] .fh-vid>video{width:182%;left:0;right:auto;object-position:50% 44%;}
.fh.is-v2 .fh-tell[data-pick=acted] .fh-vid>img,.fh.is-v2 .fh-tell[data-pick=acted] .fh-vid>video{width:116%;left:0;right:auto;object-position:50% 40%;}

/* 7 · THE STAGE (a phone only — see 8): hidden on a wide screen, where the hall is the stage */
.fh.is-v2 .hv-stage{display:none;}
/* THE CAST PICKER — the Music Video's own (CastFaceRow, FilmRooms.tsx), on the house's dark sheet: every face on the
   screen at once, four across (five on a wide screen), "We cast it for you", Create and Upload first; the chosen one
   ringed and ticked; Create's describe-and-make under the grid. Only the grid scrolls. */
.fh.is-v2 .hv-pick{display:flex;flex-direction:column;min-height:0;}
/* (the hall's "‹ Movies" sat ON the open picker's title — 12-29: while the picker is open over the hall, Done is the way out) */
.fh.is-v2 .fh-hall:has(> .fh-drawer) > .fh-back{display:none;}
/* (its tabs — People · Animals · Fruit, FilmRooms.tsx → CastKindTabs: the soap cast is never among the people) */
.fh.is-v2 .fh-tray .cfr-kinds{flex:none;background:rgba(255,255,255,.05);box-shadow:inset 0 0 0 1px rgba(255,255,255,.1);}
.fh.is-v2 .fh-tray .cfr-kind{min-height:44px;color:var(--hv-ink2);}
.fh.is-v2 .fh-tray .cfr-kind.on{color:#04110a;background:var(--hv-acc);}
.fh.is-v2 .hv-pick .mm-artistpick.cfr-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));grid-auto-rows:max-content;align-content:start;gap:8px;min-height:0;margin:0;padding:3px 2px 6px;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;scroll-snap-type:none;scrollbar-width:thin;}
@media(min-width:601px){.fh.is-v2 .hv-pick .mm-artistpick.cfr-grid{grid-template-columns:repeat(5,minmax(0,1fr));max-height:min(46vh,420px);}}
.fh.is-v2 .hv-pick .fs-rface{position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;flex:none;min-width:0;min-height:44px;margin:0;padding:4px 4px 6px;border:0;border-radius:10px;cursor:pointer;font:inherit;text-align:center;color:var(--hv-ink);background:rgba(255,255,255,.04);box-shadow:inset 0 0 0 1px var(--hv-line);transition:box-shadow .14s ease-out,background .14s ease-out;}
@media(hover:hover){.fh.is-v2 .hv-pick .fs-rface:hover{box-shadow:inset 0 0 0 1px var(--hv-acc-d);}}
.fh.is-v2 .hv-pick .fs-rface:focus-visible{outline:2px solid var(--hv-acc);outline-offset:2px;}
.fh.is-v2 .hv-pick .fs-rface>*{flex-shrink:0;}
.fh.is-v2 .hv-pick .fs-rface-img{display:block;width:100%;aspect-ratio:1;border-radius:8px;background:#0c1712 50% 0%/cover no-repeat;}
.fh.is-v2 .hv-pick .mm-autoface-img,.fh.is-v2 .hv-pick .mm-newface-img{display:grid;place-items:center;color:var(--hv-acc);background:rgba(63,224,140,.08);}
.fh.is-v2 .hv-pick .mm-newface{box-shadow:none;outline:1.5px dashed rgba(63,224,140,.6);outline-offset:-1.5px;}
.fh.is-v2 .hv-pick .mm-newface .fs-rface-name{color:var(--hv-acc);}
.fh.is-v2 .hv-pick .fs-rface-name{display:block;max-width:100%;font-size:11px;font-weight:700;line-height:1.2;color:var(--hv-ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.fh.is-v2 .hv-pick .cfr-note{display:block;max-width:100%;margin-top:-2px;font-size:9.5px;line-height:1.2;color:var(--hv-ink2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.fh.is-v2 .hv-pick .fs-rface-chk{display:none;}
.fh.is-v2 .hv-pick .fs-rface.on{background:rgba(63,224,140,.1);box-shadow:0 0 0 2px var(--hv-acc);}
.fh.is-v2 .hv-pick .fs-rface.on:not(.mm-newface)::after{content:"✓";position:absolute;top:-5px;right:-5px;display:grid;place-items:center;width:20px;height:20px;border-radius:50%;font-size:12px;font-weight:800;line-height:1;color:#04110a;background:var(--hv-acc);box-shadow:0 0 0 2px #050a07;}
.fh.is-v2 .hv-pick .mm-propmaker{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 0;}
.fh.is-v2 .hv-pick .mm-propmaker input{flex:1 1 180px;min-width:0;min-height:44px;padding:0 12px;border:0;border-radius:10px;font:inherit;font-size:14px;color:var(--hv-ink);background:rgba(255,255,255,.06);box-shadow:inset 0 0 0 1px var(--hv-line);}
.fh.is-v2 .hv-pick .mm-propmaker input:focus{outline:0;box-shadow:inset 0 0 0 1.5px var(--hv-acc);}
.fh.is-v2 .hv-pick .mm-propmaker>button{flex:none;display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 16px;border:0;border-radius:10px;font:inherit;font-size:13px;font-weight:800;color:#04110a;background:var(--hv-acc);cursor:pointer;}
.fh.is-v2 .hv-pick .mm-propmaker>button:disabled{opacity:.5;cursor:default;}
.fh.is-v2 .hv-pick .mm-propmaker>button svg{width:14px;height:14px;}
.fh.is-v2 .hv-pick .fs-err{margin:6px 0 0;font-size:12px;color:#ff9a90;}
.fh.is-v2 .hv-pick-spin{display:block;width:18px;height:18px;border-radius:50%;border:2px solid rgba(63,224,140,.3);border-top-color:var(--hv-acc);animation:hvSpin .8s linear infinite;}
@keyframes hvSpin{to{rotate:360deg;}}
/* THEIR HORROR FILMS, at the page's foot — the Creator's "Your creations" shelf, in the house's dark: a strip of small
   covers (112 × 150; a phone 96 × 128), each one's kind on it and its title under it; "See all in Archive ›" */
.fh.is-v2 .hv-films{margin-top:22px;padding-bottom:8px;}
.fh.is-v2 .hv-films-h{display:flex;align-items:baseline;gap:12px;margin:0 2px 11px;}
.fh.is-v2 .hv-films-h b{font-size:15px;font-weight:800;letter-spacing:-.01em;color:var(--hv-ink);}
.fh.is-v2 .hv-films-all{margin-left:auto;padding-block:12px;margin-block:-12px;font-size:12.5px;font-weight:700;color:var(--hv-acc);text-decoration:none;}
.fh.is-v2 .hv-films-strip{display:flex;gap:12px;overflow-x:auto;padding:4px 2px 12px;scrollbar-width:thin;}
.fh.is-v2 .hv-films-piece{flex:0 0 auto;width:112px;display:block;color:inherit;text-decoration:none;}
.fh.is-v2 .hv-films-thumb{position:relative;display:block;width:112px;height:150px;border-radius:12px;overflow:hidden;background:#0b1410 center/cover no-repeat;box-shadow:inset 0 0 0 1px var(--hv-line);transition:transform .14s,box-shadow .14s;}
@media(hover:hover){.fh.is-v2 .hv-films-piece:hover .hv-films-thumb{transform:translateY(-4px);box-shadow:inset 0 0 0 1px var(--hv-acc-d),0 14px 28px -14px rgba(0,0,0,.6);}}
.fh.is-v2 .hv-films-piece:focus-visible{outline:2px solid var(--hv-acc);outline-offset:3px;border-radius:12px;}
.fh.is-v2 .hv-films-tag{position:absolute;left:7px;bottom:7px;padding:2px 8px;border-radius:999px;font-size:9.5px;font-weight:700;color:#fff;background:rgba(12,18,14,.6);}
.fh.is-v2 .hv-films-pt{display:block;margin-top:7px;font-size:11px;font-weight:600;line-height:1.25;color:var(--hv-ink2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
@media(max-width:600px){.fh.is-v2 .hv-films-strip{gap:9px;}.fh.is-v2 .hv-films-piece,.fh.is-v2 .hv-films-thumb{width:96px;}.fh.is-v2 .hv-films-thumb{height:128px;}}
/* (a wide screen keeps its picture cards for "How it's told": the phone's chip names and one line are the phone's) */
.fh.is-v2 .hv-chip-n,.fh.is-v2 .hv-tell-line{display:none;}

/* 8 · A PHONE (≤ 600 px — the owner, 2026-12-09, "Do it"): the lobby first, the cast on a stage, the tellings a swipe
   row, Start one slim pill at the foot — and the app's tab bar steps away while the studio is on the screen. */
@media(max-width:600px){
  /* LOBBY FIRST: the hall is a shorter backdrop — its name, its doorway — and the idea box is right under it */
  /* (2026-12-11: smaller figures, lower in the water, the step line over them — the hall a little shorter, so on a 667
     phone "What happens?" stands above Start on the first screen) */
  .fh.is-v2 .fh-hall{height:max(46svh,calc((100vw - 32px) * .9 + 62px));}
  .fh.is-v2 .fh-cast .fh-fig{display:none;}
  /* (the monster's sign stands on the name in a hall this short: its words are on the stage's monster card below —
     the doorway itself is still the door to its tray) */
  .fh.is-v2 .fh-d-mon .fh-sign{display:none;}
  /* (…and in a hall this short the name would be sized out of it — between the way back and the bulb there is no
     room: here it is the name across the hall's width, under the way back, and the bulb hangs where it hangs) */
  .fh.is-v2 .fh-title{--top:calc((100cqh - var(--fh-hh)) * .36 + 60px);--tf:min(calc(var(--fh-hw) * 1.04 / var(--fh-n,6)),54px);}
  .fh.is-v2 .fh-title b{top:var(--top);}
  .fh.is-v2 .fh-room{padding-top:12px;min-height:0;}
  .fh.is-v2 .fh-pane{animation:none;}
  .fh.is-v2 .fh-head-studio{display:flex;flex-wrap:nowrap;align-items:baseline;justify-content:space-between;gap:10px;margin-bottom:6px;}
  .fh.is-v2 .fh-head-studio h2{order:-1;flex-basis:auto;font-size:19px;}
  .fh.is-v2 .fh-head-studio .fh-eyebrow{font-size:10px;}
  /* THE CAST: a compact character select — the whole cast and the monster in ONE row, each on a glowing pad */
  .fh.is-v2 .fh-castrow{display:none;}
  .fh.is-v2 .fh-rule{display:none;}
  .fh.is-v2 .hv-stage{display:block;position:relative;margin-top:4px;}
  .fh.is-v2 .hv-stage-row{display:grid;grid-template-columns:repeat(var(--n,3),minmax(0,1fr));gap:8px;}
  .fh.is-v2 .hv-stage.is-many .hv-stage-row{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;overscroll-behavior-x:contain;}
  .fh.is-v2 .hv-stage.is-many .hv-stage-row::-webkit-scrollbar{display:none;}
  .fh.is-v2 .hv-stage.is-many .hv-slide{flex:0 0 calc((100% - 24px) / 4);scroll-snap-align:start;}
  .fh.is-v2 .hv-slide{min-width:0;display:flex;flex-direction:column;align-items:center;gap:6px;padding:0;border-radius:var(--hv-r);transition:scale .16s var(--hv-ease);}
  .fh.is-v2 .hv-slide:active{scale:.97;}
  .fh.is-v2 .hv-slide-frame{position:relative;display:block;width:100%;height:min(230px,30svh);border-radius:var(--hv-r);overflow:hidden;perspective:520px;background:linear-gradient(#0a1510,#030605);box-shadow:inset 0 0 0 1px var(--hv-line);transition:box-shadow .14s ease-out;}
  @media(hover:hover){.fh.is-v2 .hv-slide:hover .hv-slide-frame{box-shadow:inset 0 0 0 1px var(--hv-acc);}}
  .fh.is-v2 .hv-slide:focus-visible{outline:2px solid var(--hv-acc);outline-offset:2px;}
  /* the pad: a glowing ring on the floor, under each one */
  .fh.is-v2 .hv-pad{position:absolute;left:12%;right:12%;bottom:5px;height:16px;border-radius:50%;background:radial-gradient(closest-side,rgba(63,224,140,.45),rgba(63,224,140,.08) 70%,transparent);box-shadow:0 0 0 1px rgba(63,224,140,.55),0 0 14px rgba(63,224,140,.35);}
  .fh.is-v2 .hv-slide.is-monster .hv-pad{background:radial-gradient(closest-side,rgba(255,74,61,.42),rgba(255,74,61,.08) 70%,transparent);box-shadow:0 0 0 1px rgba(255,74,61,.55),0 0 14px rgba(255,74,61,.32);}
  .fh.is-v2 .hv-stage-fig{position:absolute;left:50%;bottom:11px;height:calc(100% - 18px);width:auto;max-width:none;translate:-50% 0;filter:drop-shadow(0 0 10px rgba(63,224,140,.22));}
  .fh.is-v2 .hv-slide.is-monster .hv-stage-fig{filter:brightness(.8) contrast(1.08) drop-shadow(0 0 12px rgba(255,74,61,.3));}
  /* A PORTRAIT: a card that turns slowly in depth — a crisp light rim, a soft reflection on the floor */
  .fh.is-v2 .hv-stage-eyes{position:absolute;left:50%;top:36%;translate:-50% 0;display:flex;gap:10px;}
  .fh.is-v2 .hv-stage-eyes b{display:block;width:8px;height:8px;border-radius:50%;background:radial-gradient(circle,#ffe6dc 0 24%,var(--fh-red) 55%);box-shadow:0 0 14px 3px rgba(255,74,61,.7);}
  .fh.is-v2 .hv-stage-add{position:absolute;left:50%;top:44%;translate:-50% -50%;display:grid;place-items:center;width:52px;height:52px;border-radius:var(--hv-r);font-style:normal;font-size:24px;font-weight:700;color:var(--hv-acc);box-shadow:inset 0 0 0 1px var(--hv-acc-d);}
  .fh.is-v2 .hv-slide-plate{display:flex;flex-direction:column;align-items:center;gap:1px;max-width:100%;text-align:center;}
  .fh.is-v2 .hv-slide-plate b{max-width:100%;font-size:13.5px;font-weight:800;line-height:1.2;color:var(--hv-ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
  .fh.is-v2 .hv-slide-plate small{font-size:10.5px;font-weight:600;line-height:1.25;color:var(--hv-acc);}
  /* (four across — three people and the monster: the words a size smaller, so names read whole) */
  .fh.is-v2 .hv-stage[style*="--n:4"] .hv-slide-plate b{font-size:12px;}
  .fh.is-v2 .hv-stage[style*="--n:4"] .hv-slide-plate small{font-size:9.5px;}
  .fh.is-v2 .hv-stage-go{position:absolute;top:calc(min(230px,30svh) / 2 - 22px);z-index:2;display:grid;place-items:center;width:44px;height:44px;border-radius:var(--hv-r);font-size:24px;line-height:1;color:var(--hv-ink);background:rgba(5,8,7,.86);box-shadow:inset 0 0 0 1px var(--hv-line);}
  .fh.is-v2 .hv-stage-go.is-prev{left:-6px;}
  .fh.is-v2 .hv-stage-go.is-next{right:-6px;}
  .fh.is-v2 .hv-stage-add-btn{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:44px;margin-top:10px;border-radius:var(--hv-r);font-size:13px;font-weight:700;color:var(--hv-acc);box-shadow:inset 0 0 0 1px var(--hv-acc-d);}
  .fh.is-v2 .hv-stage-add-btn span{font-size:18px;font-weight:400;line-height:1;}
  /* HOW IT'S TOLD (the owner, 2026-12-10: "the big cards… are hard to understand and not easy to tell there is more.
     Needs simplified now"): THREE PLAIN CHIPS, all on the screen — "Pictures | Video | Acted", the chosen one lit —
     and, under them, the chosen one said once: what it is, and its price a second */
  .fh.is-v2 .fh-tells{display:grid;grid-template-columns:repeat(var(--n,3),minmax(0,1fr));gap:6px;overflow:visible;margin:4px 0 0;padding:0;}
  .fh.is-v2 .fh-tell{position:relative;display:flex;align-items:center;justify-content:center;min-width:0;min-height:44px;padding:0 6px;scale:1;}
  .fh.is-v2 .fh-tell.on{scale:1;background:rgba(63,224,140,.14);box-shadow:inset 0 0 0 2px var(--hv-acc);}
  .fh.is-v2 .fh-tell>b,.fh.is-v2 .fh-tell>small,.fh.is-v2 .fh-tell>em,.fh.is-v2 .fh-tell .fh-vid,.fh.is-v2 .fh-tick{display:none;}
  .fh.is-v2 .fh-tell .hv-chip-n{display:block;font-size:14px;font-weight:800;line-height:1.1;color:var(--hv-ink2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
  .fh.is-v2 .fh-tell.on .hv-chip-n{color:var(--hv-ink);}
  .fh.is-v2 .fh-tell.on .hv-chip-n::before{content:"✓ ";color:var(--hv-acc);}
  /* (the "most popular" signal: a tiny tag riding the chip's top edge) */
  .fh.is-v2 .fh-tell .fh-pop{position:absolute;top:-7px;left:50%;right:auto;translate:-50% 0;margin:0;padding:1px 5px;font-size:8px;line-height:1.3;letter-spacing:.06em;white-space:nowrap;border-radius:4px;}
  .fh.is-v2 .hv-tell-line{display:block;margin:8px 2px 0;font-size:12.5px;line-height:1.4;color:var(--hv-ink2);}
  .fh.is-v2 .hv-tell-line b{font-weight:700;color:var(--hv-ink);}
  .fh.is-v2 .hv-tell-line em{display:block;margin-top:1px;font-style:normal;font-weight:700;color:var(--hv-acc);}
  /* WHAT HAPPENS: the three starting ideas one under another, each one line — none hidden off the screen's edge */
  .fh.is-v2 .fh-starters{display:flex;flex-direction:column;gap:6px;overflow:visible;margin-inline-end:0;padding-inline-end:0;}
  .fh.is-v2 .fh-starters button{display:block;max-width:none;width:100%;min-height:40px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:start;}
  /* THE FILE and THE TRAYS: sheets over the page, at its foot — just above the app's tab bar (it stays now), never
     taller than the screen allows (the owner, 2026-12-10: the picker was "blown out and too big for mobile") */
  .fh.is-v2 .hv-file{position:fixed;z-index:80;left:8px;right:8px;bottom:calc(89px + env(safe-area-inset-bottom,0px));translate:none;width:auto;}
  .fh.is-v2 .fh-sec>.fh-tray{position:fixed;z-index:80;left:8px;right:8px;bottom:calc(89px + env(safe-area-inset-bottom,0px));display:flex;flex-direction:column;margin:0;max-height:min(72svh,calc(100svh - 170px));overflow:hidden;border-radius:12px;box-shadow:0 0 0 1px var(--hv-acc-d),0 -18px 50px rgba(0,0,0,.8);background:#050a07;}
  /* the picker: its title and how many are in, then who is swapped and "Done" (in thumb's reach), then a tidy grid —
     four across, a portrait each, the name under it, the chosen ones ringed and ticked; only the grid scrolls */
  .fh.is-v2 .fh-tray .hv-tray-top{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin:0;padding:12px 14px 0;}
  .fh.is-v2 .fh-tray .hv-tray-top b{font-size:16px;font-weight:800;letter-spacing:-.01em;color:var(--hv-ink);}
  .fh.is-v2 .fh-tray .hv-tray-top small{font-size:12px;font-weight:700;color:var(--hv-acc);white-space:nowrap;}
  .fh.is-v2 .fh-tray .fr-tray{display:flex;flex-direction:column;min-height:0;flex:1 1 auto;padding:6px 12px 12px;border-radius:0;background:transparent;box-shadow:none;animation:none;}
  .fh.is-v2 .fh-tray .fr-tray-h{margin:0 0 8px;}
  .fh.is-v2 .fh-tray .fr-tray-h b{font-size:12.5px;font-weight:600;color:var(--hv-ink2);}
  .fh.is-v2 .fh-tray .fr-tray-x{min-height:44px;min-width:76px;border-radius:99px;font-size:13.5px;font-weight:800;color:#04110a;background:var(--hv-acc);}
  .fh.is-v2 .fh-tray .fr-faces{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;min-height:0;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;margin:0;padding:3px 2px 4px;}
  .fh.is-v2 .fh-tray .fr-face{position:relative;flex:none;min-width:0;min-height:44px;padding:4px 4px 6px;border-radius:10px;}
  .fh.is-v2 .fh-tray .fr-face-pic{border-radius:8px;font-size:18px;}
  .fh.is-v2 .fh-tray .fr-face b{margin-top:4px;font-size:11px;line-height:1.2;}
  .fh.is-v2 .fh-tray .fr-face small{font-size:9.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
  .fh.is-v2 .fh-tray .fr-face.is-auto b{font-size:10px;white-space:normal;}
  .fh.is-v2 .fh-tray .fr-face.on{box-shadow:0 0 0 2px var(--hv-acc);background:rgba(63,224,140,.1);}
  .fh.is-v2 .fh-tray .fr-face.on::after{content:"✓";position:absolute;top:-5px;right:-5px;display:grid;place-items:center;width:20px;height:20px;border-radius:50%;font-size:12px;font-weight:800;line-height:1;color:#04110a;background:var(--hv-acc);box-shadow:0 0 0 2px #050a07;}
  .fh.is-v2 .fh-tray .fr-tray.is-mon .fr-face.on{box-shadow:0 0 0 2px #d23a2e;background:rgba(210,58,46,.12);}
  .fh.is-v2 .fh-tray .fr-tray.is-mon .fr-face.on::after{color:#fff;background:#d23a2e;}
  /* START: one slim pill — "▶ START ≈ 145 tokens" and, under it, what pressing it does; who is in it, one line above */
  .fh.is-v2 .fh-startbar{display:flex;flex-direction:column;bottom:calc(81px + env(safe-area-inset-bottom,0px));margin:auto -16px 0;padding:12px 12px 8px;background:linear-gradient(to top,#050807 calc(100% - 8px),rgba(5,8,7,0));}
  /* (the hall's shelf door: its words and its "Open" — the film count is the shelf's own business) */
  .fh.is-v2 .fh-d-films .fh-sign small{display:none;}
  .fh.is-v2 .fh-d-films .hv-open{margin-top:5px;}
  .fh.is-v2[data-v2dock] .fh-startbar{bottom:calc(81px + env(safe-area-inset-bottom,0px));padding-bottom:8px;}
  .fh.is-v2[data-hero][data-v2dock] .fh-startbar{transform:none;opacity:1;pointer-events:auto;}
  .fh.is-v2 .fh-sum{margin:0 0 5px;padding:0 6px;display:block;font-size:11px;line-height:14px;font-weight:600;color:var(--hv-ink2);text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
  .fh.is-v2 .fh-start{height:56px;min-height:56px;flex-wrap:wrap;align-content:center;gap:1px 10px;padding:0 14px;}
  .fh.is-v2 .fh-start-go{font-size:15px;gap:8px;}
  .fh.is-v2 .fh-start-go .fh-ico{width:12px;height:12px;}
  .fh.is-v2 .fh-total{font-size:13px;font-weight:700;white-space:nowrap;}
  .fh.is-v2 .fh-start small{flex-basis:100%;font-size:11px;font-weight:600;line-height:13px;opacity:.78;padding:0;border:0;}
}
/* (THE APP'S TAB BAR STAYS — the owner, 2026-12-10: "The phone task bar at bottom disappears in horror now also": it
   used to step away while the studio was on a phone's screen; now START sits just above it. Only the helper cat steps
   away then — it would float over START's right end — and comes back as the studio is scrolled away.) */
@media(max-width:600px){body:has(.fh.is-v2[data-v2dock]) .mm-fab{display:none;}}

/* 9 · EVERY STEP SAYS WHAT TO DO (the owner, 2026-12-09: "we need to stupid proof everything"): one plain line under its
   heading — a phone, a tablet, and a wide screen tall enough to have the room (on a short laptop the studio fits one
   screen without them) */
.fh.is-v2 .hv-how{display:none;}
@media(max-width:1023px),(min-height:900px){
  .fh.is-v2 .fh-lab:has(.hv-how){flex-wrap:wrap;row-gap:0;}
  .fh.is-v2 .hv-how{display:block;order:9;flex-basis:100%;margin:-2px 0 2px;font-size:12.5px;font-weight:500;letter-spacing:0;line-height:1.35;text-transform:none;color:var(--hv-ink2);}
}
/* THE HALL'S DOORS ARE BUTTONS: "Open ›", a small crisp pill under their words */
.fh.is-v2 .hv-open{grid-column:2;display:inline-flex;align-items:center;gap:5px;width:max-content;margin-top:7px;padding:4px 10px 4px 11px;border-radius:var(--hv-r);font-size:10.5px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#04110a;background:var(--hv-acc);box-shadow:0 2px 10px rgba(0,0,0,.6);text-shadow:none;}
.fh.is-v2 .hv-open b{font-size:13px;line-height:1;}
/* (a bust — somebody with no kit: their portrait masked into a soft head-and-shoulders bust on a slim base, in the
   hall's water and on the phone's cast row alike — never a frame, never floating) */
.fh.is-v2 .hv-bust{position:absolute;left:50%;bottom:0;width:84%;translate:-50% 0;display:flex;flex-direction:column;align-items:center;}
.fh.is-v2 .hv-slide-frame .hv-bust{bottom:12px;width:74%;}
.fh.is-v2 .hv-bust-pic{display:block;width:100%;aspect-ratio:3 / 4;object-fit:cover;object-position:50% 18%;-webkit-mask-image:linear-gradient(to right,transparent,#000 16%,#000 84%,transparent),linear-gradient(to bottom,transparent,#000 14%);-webkit-mask-composite:source-in;mask-image:linear-gradient(to right,transparent,#000 16%,#000 84%,transparent),linear-gradient(to bottom,transparent,#000 14%);mask-composite:intersect;border-radius:46% 46% 0 0 / 30% 30% 0 0;}
.fh.is-v2 .hv-standee-base{position:relative;display:block;width:96%;height:6px;margin-top:0;border-radius:2px;background:linear-gradient(#26332c,#0a100d);box-shadow:0 1px 0 rgba(63,224,140,.35) inset,0 2px 6px rgba(0,0,0,.8);}

/* 10 · THE SLIDE ROOM (the owner, 2026-12-10: "What if we just made it travel into a page menu?") — the hall IS the
   picture: a flooded yellow corridor, a blue tube slide down into the water on the right, a dark doorway at the far end.
   ONE BOX in the picture's own shape (the wide room 1920 × 1156; the phone's crop 900 × 1200), COVERING the hall,
   placed so what matters stays in it (--ax/--ay: where the cut falls). Everything in it is a percent of the PICTURE. */
.fh.is-v2 .fh-hall{background:#17494b;}
/* (EVERY DESKTOP — the tall picture, as the 1280 × 800 view the owner approved: the hall's column a little narrower
   than tall (.94), so the tall picture's cut keeps the title, the painted wall, the cast and the tags in frame; the
   studio keeps its 520 px at least) */
@media(min-width:1024px){
  .fh.is-v2{grid-template-columns:minmax(0,calc(max(560px,100vh - var(--fh-top)) * .94)) minmax(520px,1fr);}
  @supports (height:100dvh){.fh.is-v2{grid-template-columns:minmax(0,calc(max(560px,100dvh - var(--fh-top)) * .94)) minmax(520px,1fr);}}
}
.fh.is-v2 .fh-hall>.fh-fx{display:none;}
.fh.is-v2 .hv-sh{position:absolute;inset:0;overflow:hidden;}
.fh.is-v2 .hv-sh-plate{position:absolute;--ar:1.766;--ax:1;--ay:.5;--pw:max(100cqw,calc(100cqh * var(--ar)));width:var(--pw);height:calc(var(--pw) / var(--ar));left:calc((100cqw - var(--pw)) * var(--ax));top:calc((100cqh - var(--pw) / var(--ar)) * var(--ay));}
.fh.is-v2 .hv-sh-pic{position:absolute;inset:0;width:100%;height:100%;display:block;object-fit:cover;user-select:none;-webkit-user-drag:none;}
/* (light for the words: a breath of shade along the top, where the way back and the switch stand, and the room's foot
   sinks into the studio's dark below it on a phone) */
/* (NO HARD LINE AT THE TOP — the owner, 2026-12-10: "There is a hard cut at the top where our immersive page ends": the
   picture comes up out of the page's own dark green, #0A1C13, the colour the site's top bar stands on) */
.fh.is-v2 .hv-sh::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(to bottom,#0A1C13 0,rgba(10,28,19,.82) 14px,rgba(10,28,19,.5) 44px,rgba(10,28,19,.2) 92px,rgba(10,28,19,0) 150px);}
/* THE MONSTER, IN THE WATER WITH THE CAST (the owner, 2026-12-10: "too far away to see"): the far doorway is the
   picture's own plain dark; the monster stands at the cast's scale and foot line, just right of them and left of the
   slide — a little darker than the people, the room's light on it. None picked: the BACKLIT SILHOUETTE (the owner,
   2026-12-10: "The monster placeholder is weak") — a stock monster's front frame filled near-black, a cold rim light
   round it, fog at its feet, two eyes pulsing — and "+ Pick a monster" under it, a button. */
.fh.is-v2 .hv-hc.is-mon:disabled{cursor:default;}
.fh.is-v2 .hv-hc.is-mon .hv-stage-fig{filter:brightness(.8) contrast(1.1) saturate(.85) drop-shadow(0 0 1px rgba(4,40,44,.5));}
.fh.is-v2 .hv-hc.is-mon .hv-bust-pic{filter:brightness(.82) contrast(1.08);}
/* "+ PICK A MONSTER" / "+ ADD CAST": a button at the feet — never a name tag (the figure's tap, carried down to it) */
.fh.is-v2 .hv-hc-pick{position:absolute;left:50%;top:calc(100% + 5px);translate:-50% 0;display:inline-flex;align-items:center;gap:3px;min-height:26px;padding:0 9px 0 7px;border-radius:99px;white-space:nowrap;font-size:10.5px;font-weight:800;letter-spacing:.02em;line-height:1;color:#04110a;background:var(--hv-acc);box-shadow:0 4px 12px rgba(0,0,0,.35),inset 0 0 0 1px rgba(255,255,255,.25);pointer-events:auto;cursor:pointer;}
.fh.is-v2 .hv-hc-pick b{font-size:15px;font-weight:700;line-height:1;margin-top:-1px;}
.fh.is-v2 .hv-hc-pick.is-mon{color:#fff;background:#d23a2e;}
@media(hover:hover){.fh.is-v2 button.hv-hc:hover .hv-hc-pick{filter:brightness(1.1);}}
/* AN EMPTY PLACE: a dashed outline of somebody, standing in the line */
.fh.is-v2 .hv-add-fig{position:absolute;left:0;bottom:-3.5%;width:100%;height:100%;fill:rgba(255,255,255,.1);stroke:rgba(255,255,255,.9);stroke-width:1.6;stroke-dasharray:5 4;vector-effect:non-scaling-stroke;filter:drop-shadow(0 1px 2px rgba(0,30,34,.45));}
@media(hover:hover){.fh.is-v2 button.hv-hc.is-add:hover .hv-add-fig{fill:rgba(63,224,140,.16);stroke:var(--hv-acc);}}
/* (an empty place's "+ Add cast": a round "+" on its chest, the words under it — in the outline, off the names' row) */
.fh.is-v2 .hv-hc.is-add .hv-hc-pick{top:34%;flex-direction:column;gap:3px;min-height:0;padding:0;background:none;box-shadow:none;color:#fff;font-size:10px;text-shadow:0 1px 3px rgba(0,20,24,.9);}
.fh.is-v2 .hv-hc.is-add .hv-hc-pick b{display:grid;place-items:center;width:30px;height:30px;margin:0;border-radius:50%;font-size:20px;color:#04110a;background:var(--hv-acc);box-shadow:0 4px 12px rgba(0,0,0,.35),0 0 0 3px rgba(63,224,140,.25);text-shadow:none;}
/* STEP 1 — a line, not a button, ON THE WALL again (the owner, 2026-12-11, of the r5 shot: "I like this placement of
   the step 1 text better"): top-left of the hall — under "‹ Movies" and the HORROR title, over the cast's heads, the
   left half only (clear of the painted "MORE HORROR") — short lines, left-aligned; white small caps, the green step
   number, and dimmer what comes after; a soft dark scrim behind just the text, so it reads on the white tile. Its place
   is said in the HALL's measure (the plate's own offset given back), so the picture's crop never moves it. Never a
   control: a tap falls through. */
.fh.is-v2 .hv-step1{position:absolute;z-index:5;left:calc(14px - (100cqw - var(--pw)) * var(--ax));top:calc(var(--tt) + var(--tf) * .82 + 10px - (100cqh - var(--pw) / var(--ar)) * var(--ay));width:max-content;max-width:min(44cqw,300px);margin:0;padding:7px 11px 8px;border-radius:12px;pointer-events:none;background:rgba(8,22,16,.48);box-shadow:0 0 22px 8px rgba(8,22,16,.26);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);}
.fh.is-v2 .hv-step1 b{display:block;font-size:9.5px;font-weight:800;letter-spacing:.11em;line-height:1.45;text-transform:uppercase;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.55);}
.fh.is-v2 .hv-step1 i{font-style:normal;color:#5BE39A;}
.fh.is-v2 .hv-step1 span{display:block;margin-top:3px;font-size:10.5px;font-weight:600;line-height:1.3;color:rgba(255,255,255,.78);text-shadow:0 1px 3px rgba(0,0,0,.55);}
.fh.is-v2.hv-ridebox .hv-step1,.fh.is-v2.hv-ridebox .hv-hc-pick{display:none;}
@media(hover:hover){.fh.is-v2 button.hv-hc.is-mon:not(:disabled):hover .hv-hc-fig{filter:drop-shadow(0 0 10px rgba(255,74,61,.45));}}
.fh.is-v2 .hv-hc.is-mon.on .hv-hc-fig{filter:drop-shadow(0 0 10px rgba(255,74,61,.55));}
.fh.is-v2 .hv-hc-name.is-mon{color:#ffe2dc;background:rgba(46,8,8,.72);box-shadow:inset 0 0 0 1px rgba(255,120,110,.3);}
/* "MORE HORROR" AND ITS ARROW ARE PAINTED IN THE PICTURE — nothing is drawn over it. Places are a percent of the picture
   (the ride's frame). Wide: the words 69–78% across, 12–39% down; the hole 79–91%, 10–52%; the arrow 91–99%, 24–51%;
   the chute down to 52%, 72%. Tall (the block below): the words 69–98%, 14–40%; the hole 78–89%, 29–48%; the arrow
   89–98%, 41–54%. THE WAY IN (the owner, 2026-12-11: "make the tunnel clickable"): one clear button over the words, the
   hole (and, on a phone, the arrow and the upper chute); the wide room's upper chute and arrow take a tap too. */
.fh.is-v2 .hv-sh-go{position:absolute;z-index:5;left:68%;top:9%;width:24%;height:38%;display:block;margin:0;padding:0;border:0;border-radius:18px;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:opacity .18s ease-out;}
.fh.is-v2 .hv-sh-go:focus-visible{outline:2px solid var(--hv-acc);outline-offset:-3px;}
/* (the chute — the wide room's upper chute; its lower end stands behind the cast, so it takes no tap there; on a phone
   the clear button reaches down the upper chute, and the lower chute is behind the anomaly) */
.fh.is-v2 .hv-sh-slide{position:absolute;z-index:4;left:61%;top:36%;width:17%;height:11%;padding:0;border-radius:18px;cursor:pointer;-webkit-tap-highlight-color:transparent;}
/* (the painted arrow, right of the hole, is a way in too — its own patch, clear of the anomaly's tap below it) */
.fh.is-v2 .hv-sh-arrow{position:absolute;z-index:4;left:90%;top:24%;width:10%;height:29%;padding:0;border-radius:14px;cursor:pointer;-webkit-tap-highlight-color:transparent;}
/* OVER THE WAY IN (the owner, 2026-12-11: "on hover it needs to be enhanced" — and of the ring round the hole: "looks
   poop, remove it"): NOTHING is drawn over the picture at rest — no ring, no halo; a pointer over the tunnel, the
   keyboard on it, or a finger going down (~120 ms) brightens a touch the tunnel, the painted words and the arrow — a lit
   copy of that patch of the picture, soft-edged. Only light, never motion, so less motion changes nothing. */
.fh.is-v2 .hv-sh-lit{position:absolute;inset:0;z-index:2;width:100%;height:100%;display:block;object-fit:cover;pointer-events:none;user-select:none;opacity:0;--lit:radial-gradient(ellipse 24% 32% at 83% 33%,#000 62%,transparent 100%);-webkit-mask-image:var(--lit);mask-image:var(--lit);filter:brightness(1.1) saturate(1.1);transition:opacity .16s ease-out;}
.fh.is-v2 .hv-sh:has(.hv-sh-go:focus-visible) .hv-sh-lit,.fh.is-v2 .hv-sh.is-press .hv-sh-lit{opacity:1;}
@media(hover:hover){.fh.is-v2 .hv-sh:has(.hv-sh-go:hover) .hv-sh-lit,.fh.is-v2 .hv-sh:has(.hv-sh-slide:hover) .hv-sh-lit,.fh.is-v2 .hv-sh:has(.hv-sh-arrow:hover) .hv-sh-lit{opacity:1;}}
.fh.is-v2[data-v2ride] .hv-sh-lit{opacity:0;}
/* THE HOUSE'S NAME, BACK ACROSS THE TOP (the owner, 2026-12-11: "bring back the HORROR text at the top") — the old
   hall's own lettering (heavy, tight, cream lit from below with a red glow), centred over the ceiling, between the way
   back and the painted wall; a soft dark scrim behind it so it reads on the bright ceiling. It goes with the ride. */
/* (BIGGER — the owner, 2026-12-11: "Top HORROR needs to be bigger": ~1.7× — --tf, the title's size, is the hall's,
   so the STEP 1 panel stands just under it; a longer word in another language steps its size down to fit the title's
   width — --n is its letter count. A wide hall: across the top, between the way back and CAM/REC, over the painted
   words. A phone (the tall block): on its own line under "‹ Movies", centred, clear of the painted wall.) */
.fh.is-v2 .hv-sh{--tf:clamp(34px,11cqw,88px);--tt:12px;--tw:min(56cqw,520px);}
.fh.is-v2 .hv-sh-title{position:absolute;z-index:6;left:50%;top:0;translate:-50% 0;width:var(--tw);padding:var(--tt) 0 22px;text-align:center;pointer-events:none;transition:opacity .18s ease-out;}
/* (the title's shade is a layer of its own, bigger than the title's box and faded to nothing at EVERY side — closest-side —
   so it never ends on a straight line: the owner's "dark/light line" down the hall's left was this box's own edge) */
.fh.is-v2 .hv-sh-title::before{content:"";position:absolute;z-index:-1;inset:-30px -22% -55% -22%;pointer-events:none;background:radial-gradient(closest-side ellipse at 50% 42%,rgba(10,28,19,.6),rgba(10,28,19,.28) 55%,rgba(10,28,19,0) 100%);}
.fh.is-v2 .hv-sh-title b{display:inline-block;font-weight:900;font-size:min(var(--tf),calc(var(--tw) / (var(--n,6) * .74)));line-height:.74;letter-spacing:-.045em;white-space:nowrap;text-transform:uppercase;color:transparent;background:radial-gradient(ellipse 64% 140% at 50% 122%,#FFFDF0 0,#F8F2DD 30%,#d0d1bc 60%,#8b9683 100%);-webkit-background-clip:text;background-clip:text;filter:drop-shadow(0 0 1.5px rgba(255,74,61,.6)) drop-shadow(0 0 14px rgba(255,74,61,.34));padding-top:.08em;}
.fh.is-v2[data-v2ride] .hv-sh-title{opacity:0;}
/* the shelf of their films — a small dark pill under the way back */
.fh.is-v2 .hv-sh-films{position:absolute;z-index:8;left:14px;top:64px;display:inline-flex;align-items:baseline;gap:7px;min-height:44px;max-width:calc(100% - 28px);padding:0 13px 0 14px;border-radius:99px;align-items:center;white-space:nowrap;font-size:12.5px;font-weight:700;color:#fff;background:rgba(14,18,10,.62);box-shadow:inset 0 0 0 1px rgba(255,255,255,.14);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);transition:background .14s ease-out;}
.fh.is-v2 .hv-sh-films small{font-size:11px;font-weight:600;color:rgba(255,255,255,.7);overflow:hidden;text-overflow:ellipsis;}
.fh.is-v2 .hv-sh-films b{font-size:16px;font-weight:600;line-height:1;margin-top:-2px;}
.fh.is-v2 .hv-sh-films.on{background:var(--hv-acc);color:#04110a;}
.fh.is-v2 .hv-sh-films.on small{color:rgba(4,17,10,.7);}
@media(hover:hover){.fh.is-v2 .hv-sh-films:not(.on):hover{background:rgba(14,18,10,.82);}}
/* the way back, re-lit for a bright room */
.fh.is-v2 .fh-back{background:rgba(14,18,10,.62);box-shadow:inset 0 0 0 1px rgba(255,255,255,.14);color:#fff;}

/* THE CAST, STANDING IN THE WATER — left and centre, never over the slide or the doorway: each one's feet on the water
   (where its spot says, a percent of the picture), a soft ripple round them and their reflection under them; the
   nearer, lower and bigger. Their name just under their feet. */
.fh.is-v2 .hv-hallcast{position:absolute;z-index:3;inset:0;pointer-events:none;}
.fh.is-v2 .hv-hc{position:absolute;left:var(--x);bottom:var(--b);height:var(--h);aspect-ratio:1 / 2;translate:-50% 0;display:block;padding:0;pointer-events:none;transition:scale .16s var(--hv-ease);transform-origin:50% 100%;}
/* (EACH ONE'S OWN TAP: their body — 44 px wide at the least, from their feet to their head — never the empty air of the
   figure's box, so neighbours' taps never overlap) */
.fh.is-v2 .hv-hc-hit{position:absolute;left:50%;bottom:0;width:max(44px,46%);height:88%;translate:-50% 0;display:block;pointer-events:auto;cursor:pointer;}
.fh.is-v2 .hv-hc.is-mon:disabled .hv-hc-hit{cursor:default;}
/* (a flat one — a portrait on a base, or the monster's silhouette — sways about its feet instead: a degree, a few px) */
@media(prefers-reduced-motion:no-preference){
  .fh.is-v2 .hv-sh .hv-hc.is-bust .hv-hc-fig,.fh.is-v2 .hv-sh .hv-hc.is-shade .hv-hc-fig{transform-origin:50% 100%;animation:hvSway 3.6s ease-in-out calc(var(--i,0) * -1.3s) infinite;}
}
@keyframes hvSway{0%,100%{rotate:-1.2deg;translate:-2px 0;}50%{rotate:1.2deg;translate:2px 0;}}
/* NOBODY SWAYS OR TURNS ANY MORE (the owner, 2026-12-29: "its try hard… the simpler room like the soaps seems to be better"):
   pointed at, a figure grows a little, as the soap room's cast does. */
.fh.is-v2 .hv-sh .hv-hc.is-bust .hv-hc-fig,.fh.is-v2 .hv-sh .hv-hc.is-shade .hv-hc-fig{animation:none;}
.fh.is-v2 .hv-stage-fig,.fh.is-v2 .hv-hc-fig{transform-origin:50% 100%;transition:scale .2s ease;}
@media(hover:hover){.fh.is-v2 .hv-hc:not(:disabled):hover .hv-stage-fig,.fh.is-v2 .hv-hc.is-bust:hover .hv-hc-fig,.fh.is-v2 .hv-slide:hover .hv-stage-fig{scale:1.05;}}
.fh.is-v2 button.hv-hc:active{scale:.97;}
.fh.is-v2 .hv-hc:focus-visible{outline:2px solid #fff;outline-offset:2px;border-radius:var(--hv-r);}
.fh.is-v2 .hv-hc-fig{position:absolute;inset:0;display:block;}
/* a stock actor (or their own kit): its feet (3.5% above the picture's foot) on the water line, in the room's light */
.fh.is-v2 .hv-hc .hv-stage-fig{bottom:-3.5%;height:100%;filter:brightness(.98) contrast(1.04) saturate(.95) drop-shadow(0 0 1px rgba(4,40,44,.45));}
/* …and upside down under it, its reflection: the legs only, soft, sinking into the water */
.fh.is-v2 .hv-hc-refl{position:absolute;left:50%;top:100%;height:100%;width:auto;max-width:none;translate:-50% -3.5%;scale:1 -1;opacity:.3;filter:blur(1.2px) brightness(.75) saturate(.7) contrast(.9);mix-blend-mode:multiply;-webkit-mask-image:linear-gradient(to top,#000 0,rgba(0,0,0,.45) 22%,transparent 42%);mask-image:linear-gradient(to top,#000 0,rgba(0,0,0,.45) 22%,transparent 42%);pointer-events:none;}
/* the ripple: two soft light rings on the water round the feet — the outer one drifts out, slowly */
.fh.is-v2 .hv-hc-ripple{position:absolute;left:50%;bottom:-2.6%;width:66%;height:5.2%;translate:-50% 0;border-radius:50%;background:radial-gradient(closest-side,rgba(0,74,80,.22),rgba(0,74,80,.07) 60%,transparent);box-shadow:inset 0 0 0 1px rgba(236,255,255,.5);}
.fh.is-v2 .hv-hc-ripple::after{content:"";position:absolute;inset:-28% -22%;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(236,255,255,.34);animation:hvRipple 5.5s ease-out calc(var(--i,0) * 1.3s) infinite;}
@keyframes hvRipple{0%{opacity:0;scale:.7;}25%{opacity:1;}100%{opacity:0;scale:1.35;}}
/* a bust in the water: its base at the water line */
.fh.is-v2 .hv-hc .hv-bust{bottom:0;width:58%;}
/* (their names: a layer of their own over everyone, each at its person's feet — never behind somebody nearer) */
.fh.is-v2 .hv-hc-names{position:absolute;z-index:4;inset:0;pointer-events:none;}
.fh.is-v2 .hv-hc-name{position:absolute;left:var(--x);top:calc(100% - var(--b) + 6px);translate:-50% 0;max-width:140px;padding:3px 8px;border-radius:4px;font-size:10px;font-weight:700;letter-spacing:.08em;line-height:1.35;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#fff;background:rgba(14,18,10,.66);box-shadow:inset 0 0 0 1px rgba(255,255,255,.14);}
/* (a name too wide for its place: a step smaller and tighter first — fitTags — then "…"; never moved off the line) */
.fh.is-v2 .hv-hc-name.is-tight{padding:3px 6px;font-size:9px;letter-spacing:.03em;}
/* (the tag says it can be changed: the swap arrows before the name, in the hall's green — "a 6 year old" must see it) */
.fh.is-v2 .hv-hc-swap{display:inline-block;vertical-align:-2px;margin-inline-end:4px;color:var(--hv-acc);}
.fh.is-v2 .hv-hc-swap svg{display:block;width:11px;height:11px;}
/* (what the place is — the music room's STAR and FEAT.: a small gold chip before the name) */
.fh.is-v2 .hv-hc-role{font-style:normal;margin-inline-end:5px;padding:1px 5px;border-radius:3px;background:#F3D98C;color:#14201A;font-weight:800;letter-spacing:.06em;}
.fh.is-v2 .hv-hc-name.is-mon .hv-hc-swap{color:#ff9a8f;}

/* THE PHONE'S PICTURE (the tall crop, cut to the ride's 900 × 1200 — and a desktop window whose hall is taller than
   wide): the doorway at the far end, centre (42.2–52.6% across, 38.2–50.7% down), the slide out of its hole on the right
   wall; the cut falls a little below the middle (more ceiling given up than water) */
@media all{
  .fh.is-v2 .hv-sh-plate{--ar:.75;--ax:.5;--ay:.44;}
  .fh.is-v2 .hv-sh-slide{display:none;}
  .fh.is-v2 .hv-step1{max-width:min(58cqw,300px);}
  /* (a phone: the title on its own line under "‹ Movies", from the card's left — the painted "MORE HORROR" climbs the
     right wall at that height, so it never reaches across to it) */
  .fh.is-v2 .hv-sh{--tf:clamp(36px,14cqw,72px);--tt:60px;--tw:min(62cqw,420px);}
  .fh.is-v2 .hv-sh-title{left:14px;translate:none;text-align:start;padding-left:2px;}
  .fh.is-v2 .hv-sh-title::before{inset:-40px -30% -60% -70px;background:radial-gradient(closest-side ellipse at 46% 44%,rgba(10,28,19,.55),rgba(10,28,19,.26) 55%,rgba(10,28,19,0) 100%);}
  .fh.is-v2 .hv-sh-arrow{display:none;}
  /* (on a phone the painted words run up the right wall over the hole: the way in covers them and the hole) */
  .fh.is-v2 .hv-sh-go{left:66%;top:12%;width:33%;height:40%;}
  .fh.is-v2 .hv-sh-lit{--lit:radial-gradient(ellipse 22% 26% at 83% 35%,#000 62%,transparent 100%);}
  .fh.is-v2 .hv-hc-name{left:var(--tx);top:calc(100% - var(--tb) + 6px);}
  .fh.is-v2 .hv-hc{left:var(--tx);bottom:var(--tb);height:var(--th);}
}
/* (a phone: the doorway's words are on the cast row's monster tile; the films' pill stands on the water, bottom right,
   off the cast and the slide) */
@media(max-width:600px){
  /* (the pill a size smaller on a phone — still 44 px to the finger) */
  /* (the films' pill: top right, where the old switch stood — or, with "View More Horror" there, under the way back) */
  .fh.is-v2 .hv-sh-films{min-height:36px;padding:0 11px 0 12px;font-size:11.5px;}
  .fh.is-v2 .hv-sh-films small{display:none;}
}

/* 11 · THE RIDE: its box over the whole page, cut to the hall — the hall's picture, the film over it (shown the moment it
   plays: its first frame IS the still), the cast flying past the camera (each one bigger, off its own side, gone by
   1.2 s). Inside the tube the box opens to the whole screen (the page's script grows it). Every word and control of the
   hall steps aside within 200 ms. A tap anywhere skips to the room. */
.fh.is-v2.hv-ridebox{position:fixed;inset:0;z-index:2147482999;margin:0;display:block;overflow:hidden;background:transparent;visibility:hidden;pointer-events:none;}
.fh.is-v2.hv-ridebox.is-riding{visibility:visible;pointer-events:auto;cursor:pointer;}
.fh.is-v2.hv-ridebox .hv-rb-plate{position:absolute;left:0;top:0;width:0;height:0;}
.fh.is-v2.hv-ridebox .hv-rb-pic,.fh.is-v2.hv-ridebox .hv-rb-film{position:absolute;inset:0;width:100%;height:100%;display:block;object-fit:cover;}
.fh.is-v2.hv-ridebox .hv-rb-film{opacity:0;}
.fh.is-v2.hv-ridebox.is-flying .hv-rb-film{opacity:1;}
.fh.is-v2.hv-ridebox .hv-hc-name{display:none;}
.fh.is-v2 .fh-back,.fh.is-v2 .hv-mode,.fh.is-v2 .hv-sh-films,.fh.is-v2 .hv-sh-door,.fh.is-v2 .hv-sh-slide,.fh.is-v2 .hv-sh-go,.fh.is-v2 .hv-hc-name,.fh.is-v2 .hv-hc-pick{transition:opacity .18s ease-out;}
.fh.is-v2[data-v2ride] .fh-back,.fh.is-v2[data-v2ride] .fh-hall .hv-mode,.fh.is-v2[data-v2ride] .hv-sh-films,.fh.is-v2[data-v2ride] .hv-sh-door,.fh.is-v2[data-v2ride] .hv-sh-slide,.fh.is-v2[data-v2ride] .hv-sh-go,.fh.is-v2[data-v2ride] .hv-step1,.fh.is-v2[data-v2ride] .hv-hc-pick,.fh.is-v2[data-v2ride] .hv-hc-name,.fh.is-v2[data-v2ride] .fh-hall .fh-drawer,.fh.is-v2[data-v2ride] .fh-hall .hv-file{opacity:0;pointer-events:none;}
.fh.is-v2[data-v2ride] .hv-sh::after{opacity:0;transition:opacity .18s ease-out;}
.fh.is-v2[data-v2ride] .hv-hallcast,.fh.is-v2[data-v2ride] .hv-hc,.fh.is-v2[data-v2ride] .hv-hc-hit{pointer-events:none;}
.fh.is-v2.hv-ridebox.is-flying .hv-hc{transform-origin:50% 72%;}
.fh.is-v2.hv-ridebox.is-flying .hv-hc[data-fly=l]{animation:hvFlyL .48s ease-in both,hvFlyOut .12s linear .36s both;}
.fh.is-v2.hv-ridebox.is-flying .hv-hc[data-fly=r]{animation:hvFlyR .48s ease-in both,hvFlyOut .12s linear .36s both;}
.fh.is-v2.hv-ridebox.is-flying .hv-hc[data-fly=cl]{animation:hvFlyCL .48s ease-in both,hvFlyOut .12s linear .36s both;}
.fh.is-v2.hv-ridebox.is-flying .hv-hc[data-fly=cr]{animation:hvFlyCR .48s ease-in both,hvFlyOut .12s linear .36s both;}
@media all{
  .fh.is-v2.hv-ridebox.is-flying .hv-hc[data-tfly=l]{animation:hvFlyL .48s ease-in both,hvFlyOut .12s linear .36s both;}
  .fh.is-v2.hv-ridebox.is-flying .hv-hc[data-tfly=r]{animation:hvFlyR .48s ease-in both,hvFlyOut .12s linear .36s both;}
  .fh.is-v2.hv-ridebox.is-flying .hv-hc[data-tfly=cl]{animation:hvFlyCL .48s ease-in both,hvFlyOut .12s linear .36s both;}
  .fh.is-v2.hv-ridebox.is-flying .hv-hc[data-tfly=cr]{animation:hvFlyCR .48s ease-in both,hvFlyOut .12s linear .36s both;}
}
@keyframes hvFlyL{from{translate:-50% 0;scale:1;}to{translate:-290% 6%;scale:2.2;}}
@keyframes hvFlyR{from{translate:-50% 0;scale:1;}to{translate:190% 6%;scale:2.2;}}
@keyframes hvFlyCL{from{translate:-50% 0;scale:1;}to{translate:-200% 24%;scale:2.2;}}
@keyframes hvFlyCR{from{translate:-50% 0;scale:1;}to{translate:100% 24%;scale:2.2;}}
@keyframes hvFlyOut{from{opacity:1;}to{opacity:0;}}
/* THE WAY BACK: the reversed film over the room (its first frame IS the room's still), shrinking back into the hall's
   box; over its last FLY_IN_S the cast and the monster fly back in from the sides to their places — the fly-past,
   backwards — and the hall's words come back as the box goes */
.fh.is-v2.hv-ridebox .hv-rb-back{position:absolute;inset:0;width:100%;height:100%;display:block;object-fit:cover;opacity:0;}
.fh.is-v2.hv-ridebox.is-back .hv-rb-back{opacity:1;}
/* the painted hall over the hand-off: the whole still, crossfading to the film */
.fh.is-v2.hv-ridebox .hv-rb-ink{position:absolute;inset:0;width:100%;height:100%;display:block;object-fit:cover;pointer-events:none;}
.fh.is-v2.hv-ridebox.is-back .hv-rb-ink{opacity:0;}
.fh.is-v2.hv-ridebox.is-back .hv-hallcast{opacity:0;}
.fh.is-v2.hv-ridebox.is-flyin .hv-hallcast{opacity:1;}
.fh.is-v2.hv-ridebox.is-flyin .hv-hc{transform-origin:50% 72%;}
.fh.is-v2.hv-ridebox.is-flyin .hv-hc[data-fly=l]{animation:hvFlyL .7s ease-in reverse both,hvFlyOut .25s linear reverse both;}
.fh.is-v2.hv-ridebox.is-flyin .hv-hc[data-fly=r]{animation:hvFlyR .7s ease-in reverse both,hvFlyOut .25s linear reverse both;}
.fh.is-v2.hv-ridebox.is-flyin .hv-hc[data-fly=cl]{animation:hvFlyCL .7s ease-in reverse both,hvFlyOut .25s linear reverse both;}
.fh.is-v2.hv-ridebox.is-flyin .hv-hc[data-fly=cr]{animation:hvFlyCR .7s ease-in reverse both,hvFlyOut .25s linear reverse both;}
@media all{
  .fh.is-v2.hv-ridebox.is-flyin .hv-hc[data-tfly=l]{animation:hvFlyL .7s ease-in reverse both,hvFlyOut .25s linear reverse both;}
  .fh.is-v2.hv-ridebox.is-flyin .hv-hc[data-tfly=r]{animation:hvFlyR .7s ease-in reverse both,hvFlyOut .25s linear reverse both;}
  .fh.is-v2.hv-ridebox.is-flyin .hv-hc[data-tfly=cl]{animation:hvFlyCL .7s ease-in reverse both,hvFlyOut .25s linear reverse both;}
  .fh.is-v2.hv-ridebox.is-flyin .hv-hc[data-tfly=cr]{animation:hvFlyCR .7s ease-in reverse both,hvFlyOut .25s linear reverse both;}
}

/* 12 · THE POOL ROOM AT THE END OF THE SLIDE — the menu, over the whole page: the room's still exactly where the ride
   left its last frame (object-fit cover, centred — the ride's own rule), a soft scrim that comes up with the words, and
   the categories as light poster cards at the room's foot, clear of the far archway and the pool's vanishing point.
   (The owner, 2026-12-10: "looks rough … there needs to be an entry animation for the cards — like they are already
   there and you travel to them, or they manifest in after arriving." No shimmer, no sweep, ever.) */
.fh.is-v2.hv-trip{position:fixed;inset:0;z-index:2147483000;margin:0;display:block;overflow:hidden;background:#04070d;color:#eef2fa;font-family:Poppins,system-ui,sans-serif;--d0:120ms;}
.fh.is-v2.hv-trip.is-fade{animation:hvMenuIn .3s ease-out both;--d0:60ms;}
.fh.is-v2.hv-trip.is-leaving{animation:hvTripOut .2s ease-in both;}
@keyframes hvMenuIn{from{opacity:0;}to{opacity:1;}}
@keyframes hvTripOut{from{opacity:1;}to{opacity:0;}}
/* (the room's still IS the ride's last frame, whatever its size: it COVERS the screen, centred — the very rule the ride's
   growth ends on, measured from the film itself — so the cut from one to the other is invisible) */
.fh.is-v2.hv-trip .hv-room{position:absolute;inset:0;overflow:hidden;}
.fh.is-v2.hv-trip .hv-room-pic{position:absolute;inset:0;width:100%;height:100%;display:block;object-fit:cover;user-select:none;}
/* THE ROOM BREATHES (2026-12-15, the owner: "the background is not alive like it needs to be"): light dances on the
   pool's water — two soft shimmer layers drifting against each other over its lower half — and the skylight's glow
   swells and settles. Subtle; nothing over the cards; none of it under less motion. */
.fh.is-v2.hv-trip .hv-room-water{position:absolute;left:-10%;right:-10%;top:50%;bottom:0;pointer-events:none;mix-blend-mode:soft-light;opacity:.55;
  -webkit-mask-image:linear-gradient(to bottom,transparent,#000 22%,#000);mask-image:linear-gradient(to bottom,transparent,#000 22%,#000);
  background:
    radial-gradient(ellipse 18px 7px at 20% 30%,rgba(255,255,255,.9),transparent 70%) 0 0/90px 46px,
    radial-gradient(ellipse 26px 9px at 70% 60%,rgba(255,255,255,.8),transparent 70%) 0 0/130px 64px,
    radial-gradient(ellipse 14px 5px at 40% 80%,rgba(220,255,255,.85),transparent 70%) 0 0/70px 38px;
  animation:hvWater 9s linear infinite;}
.fh.is-v2.hv-trip .hv-room-water::after{content:"";position:absolute;inset:0;
  background:
    radial-gradient(ellipse 22px 8px at 60% 40%,rgba(255,255,255,.85),transparent 70%) 0 0/110px 54px,
    radial-gradient(ellipse 16px 6px at 30% 70%,rgba(230,255,255,.8),transparent 70%) 0 0/80px 42px;
  animation:hvWater2 7s linear infinite;}
@keyframes hvWater{from{background-position:0 0,0 0,0 0;}to{background-position:90px 46px,-130px 64px,70px -38px;}}
@keyframes hvWater2{from{background-position:0 0,0 0;}to{background-position:-110px 54px,80px 42px;}}
.fh.is-v2.hv-trip .hv-room-sky{position:absolute;left:25%;right:25%;top:22%;height:16%;pointer-events:none;mix-blend-mode:screen;
  background:radial-gradient(ellipse at 50% 40%,rgba(255,255,250,.55),transparent 65%);animation:hvSky 6s ease-in-out infinite alternate;}
@keyframes hvSky{from{opacity:.25;}to{opacity:.75;}}
@media (prefers-reduced-motion:reduce){.fh.is-v2.hv-trip .hv-room-water,.fh.is-v2.hv-trip .hv-room-water::after,.fh.is-v2.hv-trip .hv-room-sky{animation:none;}}
.fh.is-v2.hv-trip .hv-room-scrim{position:absolute;inset:0;pointer-events:none;background:linear-gradient(to bottom,rgba(2,8,14,.42),rgba(2,8,14,0) 22%,rgba(2,8,14,0) 52%,rgba(2,8,14,.5) 100%);animation:hvMenuIn .6s ease-out both;}
/* THE APPROACH (the ride's last seconds): the room is still the film under it — nothing of the page but the cards, far
   off in the room and coming up to meet the camera; the words and the scrim come up as it arrives; nothing takes a tap */
.fh.is-v2.hv-trip.is-approach{background:transparent;pointer-events:none;}
.fh.is-v2.hv-trip.is-approach .hv-room{opacity:0;}
.fh.is-v2.hv-trip.is-roomwait{background:transparent;}
.fh.is-v2.hv-trip.is-roomwait .hv-room{opacity:0;}
.fh.is-v2.hv-trip.is-approach .hv-menu,.fh.is-v2.hv-trip.is-approach .hv-menu-grid{overflow:visible;}
.fh.is-v2.hv-trip .hv-menu{position:absolute;inset:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;}
/* (CENTRED — the owner, 2026-12-10: "the selection cards are still bottom heavy, center them": the words and the grid are
   one block, in the screen's middle, as much room above it as below; "‹ Back" keeps the top-left corner) */
.fh.is-v2.hv-trip .hv-menu-in{display:flex;flex-direction:column;justify-content:center;min-height:100%;max-width:1040px;margin:0 auto;padding:calc(64px + env(safe-area-inset-top,0px)) 16px calc(64px + env(safe-area-inset-bottom,0px));}
.fh.is-v2.hv-trip .hv-menu-back{position:absolute;z-index:2;top:calc(10px + env(safe-area-inset-top,0px));left:10px;display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 14px 0 10px;border-radius:99px;font-size:13.5px;font-weight:700;color:#eef2fa;background:rgba(3,8,14,.5);box-shadow:inset 0 0 0 1px rgba(255,255,255,.1);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);transition:background .14s ease-out;}
.fh.is-v2.hv-trip .hv-menu-back span{font-size:20px;line-height:1;margin-top:-2px;}
@media(hover:hover){.fh.is-v2.hv-trip .hv-menu-back:hover{background:rgba(3,8,14,.72);}}
/* (a modest title — a soft dark scrim of its own behind it, so it reads on the bright room) */
.fh.is-v2.hv-trip .hv-menu-head{position:relative;margin:0 0 14px;max-width:min(100%,360px);}
.fh.is-v2.hv-trip .hv-menu-head::before{content:"";position:absolute;z-index:-1;inset:-22px -44px -20px -30px;pointer-events:none;background:radial-gradient(closest-side,rgba(3,8,14,.5),rgba(3,8,14,.24) 60%,transparent);}
.fh.is-v2.hv-trip .hv-menu-head h2{font-size:clamp(19px,2.1vw,26px);font-weight:800;letter-spacing:-.02em;line-height:1.1;color:#fff;text-shadow:0 1px 12px rgba(0,0,0,.45);}
.fh.is-v2.hv-trip .hv-menu-head h2::after{content:"";display:block;width:22px;height:2px;margin-top:8px;border-radius:2px;background:linear-gradient(90deg,#ffd38a,rgba(255,211,138,.2));}
.fh.is-v2.hv-trip .hv-menu-head p{margin-top:7px;font-size:12px;line-height:1.4;color:rgba(230,236,246,.62);}
/* THE CARDS — posters: the picture fills the card, the name and one short line over a soft fall of dark at its foot.
   A GRID (the owner: "the cards need to be a grid view after animation"): 3 × 2 everywhere, centred with its words —
   all six on the screen, no scrolling; wider on a tablet and a desktop, never taller than the screen allows. */
.fh.is-v2.hv-trip .hv-menu-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;}
.fh.is-v2.hv-trip .hv-mcard{position:relative;display:block;min-width:0;aspect-ratio:3 / 4;padding:0;border-radius:10px;overflow:hidden;text-align:start;color:#fff;text-decoration:none;background:#0b1117;box-shadow:inset 0 0 0 1px rgba(255,255,255,.14),0 12px 26px -14px rgba(0,10,16,.7);transition:scale .16s var(--hv-ease),box-shadow .16s ease-out;}
.fh.is-v2.hv-trip .hv-mcard-pic{position:absolute;inset:0;display:block;overflow:hidden;}
.fh.is-v2.hv-trip .hv-mcard-pic>img,.fh.is-v2.hv-trip .hv-mcard-pic>video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 30%;}
/* (the camera's own picture has its clock burned in at its top-left: framed past it) */
.fh.is-v2.hv-trip .hv-mcard[data-more=cameras] .hv-mcard-pic>img,.fh.is-v2.hv-trip .hv-mcard[data-more=cameras] .hv-mcard-pic>video{object-position:80% 50%;scale:1.12;transform-origin:80% 90%;}
.fh.is-v2.hv-trip .hv-mcard-txt{position:absolute;left:0;right:0;bottom:0;display:flex;flex-direction:column;gap:1px;padding:26px 7px 7px;background:linear-gradient(to top,rgba(2,7,12,.9),rgba(2,7,12,.6) 48%,rgba(2,7,12,0));}
.fh.is-v2.hv-trip .hv-mcard b{font-size:11.5px;font-weight:700;letter-spacing:-.005em;line-height:1.2;color:#fff;}
.fh.is-v2.hv-trip .hv-mcard small{font-size:9.5px;line-height:1.3;color:rgba(255,255,255,.72);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
@media(min-width:720px){.fh.is-v2.hv-trip .hv-menu-in{padding:72px 32px 72px;}.fh.is-v2.hv-trip .hv-menu-back{top:20px;left:20px;}.fh.is-v2.hv-trip .hv-menu-grid,.fh.is-v2.hv-trip .hv-menu-head{width:100%;max-width:min(560px,calc((100vh - 290px) * 1.1));margin-inline:auto;}.fh.is-v2.hv-trip .hv-menu-grid{gap:12px;}.fh.is-v2.hv-trip .hv-mcard-txt{padding:30px 10px 10px;}.fh.is-v2.hv-trip .hv-mcard b{font-size:13.5px;}.fh.is-v2.hv-trip .hv-mcard small{font-size:11px;}}
@media(hover:hover){.fh.is-v2.hv-trip .hv-mcard:hover{scale:1.03;box-shadow:inset 0 0 0 1px rgba(255,211,138,.5),0 18px 36px -16px rgba(0,10,16,.8);}}
.fh.is-v2.hv-trip .hv-mcard:active{scale:.98;}
.fh.is-v2.hv-trip .hv-mcard:focus-visible,.fh.is-v2.hv-trip .hv-menu-back:focus-visible{outline:2px solid #ffd38a;outline-offset:3px;}
/* ENTRY, WITHOUT THE RIDE (a fade, a skip, a link straight to it): the cards MANIFEST — each rises a little out of the
   water, blurred to sharp, a card after a card (~350 ms) */
.fh.is-v2.hv-trip .hv-menu-back,.fh.is-v2.hv-trip .hv-menu-head{animation:hvRise .3s cubic-bezier(.2,.7,.2,1) var(--d0) both;}
.fh.is-v2.hv-trip .hv-mcard{animation:hvRise .3s cubic-bezier(.2,.7,.2,1) calc(var(--d0) + 35ms + var(--k,0) * 40ms) both;}
@keyframes hvRise{from{opacity:0;translate:0 14px;filter:blur(5px);}to{opacity:1;translate:0 0;filter:blur(0);}}
/* ENTRY, OUT OF THE RIDE ("you travel to them" — "make them more visible on the way"): the six posters are already in
   the room, clearly there — small, far off toward its vanishing point (--vx/--vy, measured), a soft shadow on the water
   under each — and come up to their cells as the camera arrives, a little apart, every one landing exactly as the ride
   hands over (--travel: the ms left); the words and the scrim come up with the arrival */
.fh.is-v2.hv-trip.is-travel .hv-mcard{animation:hvTravel calc(var(--travel) - var(--k,0) * 60ms) cubic-bezier(.3,.4,.2,1) calc(var(--k,0) * 60ms) both;}
.fh.is-v2.hv-trip.is-travel .hv-menu-back,.fh.is-v2.hv-trip.is-travel .hv-menu-head{animation:hvMenuIn .35s ease-out calc(var(--travel) - 350ms) both;}
.fh.is-v2.hv-trip.is-travel .hv-room-scrim{animation:hvMenuIn .5s ease-out calc(var(--travel) - 500ms) both;}
@keyframes hvTravel{from{opacity:.8;scale:.55;filter:blur(1.5px) drop-shadow(0 22px 14px rgba(0,36,44,.42));translate:var(--vx,0px) var(--vy,0px);}16%{opacity:1;}50%{filter:blur(0px) drop-shadow(0 18px 14px rgba(0,36,44,.36));}to{opacity:1;scale:1;filter:blur(0px) drop-shadow(0 12px 12px rgba(0,36,44,.26));translate:0 0;}}
/* BACK, REVERSING THE RIDE: the cards fly back toward the far end of the pool and fade (their arrival, backwards), the
   words and the room's still go — and under them the ride plays backwards from that very still */
.fh.is-v2.hv-trip.is-reversing{background:transparent;pointer-events:none;}
.fh.is-v2.hv-trip.is-reversing .hv-room{animation:hvTripOut .3s ease-in .1s both;}
.fh.is-v2.hv-trip.is-reversing .hv-menu-back,.fh.is-v2.hv-trip.is-reversing .hv-menu-head,.fh.is-v2.hv-trip.is-reversing .hv-room-scrim{animation:hvTripOut .2s ease-in both;}
.fh.is-v2.hv-trip.is-reversing .hv-mcard{animation:hvTravelBack .4s cubic-bezier(.5,0,.75,.3) calc((5 - var(--k,0)) * 25ms) both;}
@keyframes hvTravelBack{from{opacity:1;scale:1;translate:0 0;}to{opacity:0;scale:.55;translate:var(--vx,0px) var(--vy,0px);}}
/* (Surprise me: the new idea lands with a tiny crisp swap) */
.fh.is-v2 .fh-idea.hv-swap{animation:hvSwap .2s cubic-bezier(.2,.9,.3,1);}
@keyframes hvSwap{from{opacity:.15;translate:0 5px;}to{opacity:1;translate:0 0;}}

/* THE SWITCH — "Make a film | More in Horror": a quiet segmented control, the one accent on the side that is on.
   On a wide screen it stands at the top of the studio column (beside the heading, where "The studio" was); on a phone,
   in the hall's top bar, opposite the way back (the hall's camera marks give it the room). */
.fh.is-v2 .hv-mode{display:inline-flex;flex:none;gap:2px;padding:3px;border-radius:8px;background:rgba(5,8,7,.78);box-shadow:inset 0 0 0 1px var(--hv-line);}
.fh.is-v2 .hv-mode button{min-height:36px;padding:0 14px;border-radius:6px;font-size:12.5px;font-weight:700;letter-spacing:.01em;line-height:1;white-space:nowrap;color:var(--hv-ink2);transition:background .14s ease-out,color .14s ease-out;}
.fh.is-v2 .hv-mode button.on{background:var(--hv-acc);color:#04110a;}
@media(hover:hover){.fh.is-v2 .hv-mode button:not(.on):hover{color:var(--hv-ink);}}
.fh.is-v2 .hv-mode button:focus-visible{outline:2px solid var(--hv-acc);outline-offset:2px;}
.fh.is-v2 .fh-hall .hv-mode{display:none;}
@media(min-width:601px){
  .fh.is-v2 .fh-head-studio{flex-wrap:nowrap;flex-direction:row;justify-content:space-between;align-items:center;gap:12px;}
  .fh.is-v2 .fh-head-studio h2{order:-1;flex:0 1 auto;min-width:0;}
  .fh.is-v2 .fh-head-studio .fh-eyebrow{display:none;}
}
@media(min-width:601px) and (max-height:820px){.fh.is-v2 .fh-head-studio .hv-mode button{min-height:28px;font-size:12px;}}
@media(max-width:600px){
  .fh.is-v2 .fh-head-studio .hv-mode,.fh.is-v2 .hv-more>.hv-mode{display:none;}
  .fh.is-v2 .fh-hall .hv-mode{display:inline-flex;position:absolute;z-index:7;top:14px;right:12px;}
  .fh.is-v2 .fh-hall .hv-mode button{min-height:38px;padding:0 12px;font-size:12px;}
}
/* (the hall's left door: no words of its own any more — the switch says it; the door still opens it on a wide screen) */
.fh.is-v2 .fh-d-ff .fh-sign{display:none;}

/* "MORE IN …": a calm two-column grid of poster cards — a picture, the name, one plain line. Generous air. */
.fh.is-v2 .hv-more>.hv-mode{align-self:flex-start;margin-bottom:18px;}
.fh.is-v2 .hv-more-head{margin-bottom:16px;}
.fh.is-v2 .hv-more-head h2{font-size:clamp(22px,2.4vw,30px);font-weight:800;letter-spacing:-.025em;line-height:1.1;color:var(--hv-ink);}
.fh.is-v2 .hv-more-head p{margin-top:5px;font-size:13.5px;line-height:1.4;color:var(--hv-ink2);}
.fh.is-v2 .hv-more-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px 12px;margin:0 0 24px;}
.fh.is-v2 .hv-tile{display:flex;flex-direction:column;align-items:flex-start;gap:3px;min-width:0;padding:0;text-align:start;color:var(--hv-ink);text-decoration:none;transition:scale .16s var(--hv-ease);}
.fh.is-v2 .hv-tile:active{scale:.98;}
.fh.is-v2 .hv-tile-pic{position:relative;display:block;width:100%;aspect-ratio:4 / 5;margin-bottom:8px;border-radius:var(--hv-r);overflow:hidden;background:#000;box-shadow:inset 0 0 0 1px var(--hv-line);transition:box-shadow .14s ease-out;}
@media(min-width:601px){.fh.is-v2 .hv-tile-pic{aspect-ratio:16 / 10;}}
.fh.is-v2 .hv-tile-pic>img,.fh.is-v2 .hv-tile-pic>video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;}
@media(hover:hover){.fh.is-v2 .hv-tile:hover .hv-tile-pic{box-shadow:inset 0 0 0 1px var(--hv-acc);}}
.fh.is-v2 .hv-tile:focus-visible{outline:2px solid var(--hv-acc);outline-offset:3px;}
.fh.is-v2 .hv-tile b{font-size:15px;font-weight:800;letter-spacing:-.01em;line-height:1.2;}
.fh.is-v2 .hv-tile small{font-size:12px;line-height:1.35;color:var(--hv-ink2);}


/* NO SHIMMER, NO SWEEP, NO SCANLINE (the owner: "needs dropped"): the house's sweep over a playing card goes in v2 */
.fh.is-v2 .fh-scan{display:none;}

/* LESS MOTION: nothing of v2 moves (the house's own rule stills every animation in it too; this says so for v2's own) */
@media(prefers-reduced-motion:reduce){.fh.is-v2 .hv-snow,.fh.is-v2 .hv-bars b,.fh.is-v2 .hv-file,.fh.is-v2 .hv-hc-ripple::after,.fh.is-v2 .hv-hc{animation:none !important;}
  /* (no ride and no fly-past — the room comes with a quick fade, and goes with one: a fade is no motion; the cards
     simply stand there) */
  .fh.is-v2.hv-trip.is-fade{animation:hvMenuIn .22s ease-out both !important;}
  .fh.is-v2.hv-trip.is-leaving{animation:hvTripOut .2s ease-in both !important;}}

/* ───────── 2026-12-11 · A PAGE IN THE SITE, NOT HORROR PASTED OVER IT (the owner: "Top and bottom of the screen read as
   'horror pasted over the website'") ─────────
   The house sits inside the page's own margins: the hall and the studio ONE rounded card — the hall its top (the
   picture's foot fading into the studio's surface), the studio under it — the site's own background round it. */
.fh.is-v2{margin:0;background:transparent;}
.fh.is-v2 .hv-sh::after{background:linear-gradient(to bottom,rgba(10,12,6,.34),transparent 16%);}
.fh.is-v2 .fh-hall{border-radius:18px 18px 0 0;box-shadow:0 0 0 1px var(--hv-card-line);}
/* (the picture's foot fades into the studio's surface: one place, not two) */
.fh.is-v2 .fh-hall::after{content:"";position:absolute;z-index:2;left:0;right:0;bottom:0;height:34px;pointer-events:none;background:linear-gradient(to bottom,transparent,var(--hv-surface-top));}
.fh.is-v2 .fh-room{min-height:0;padding:0;background:var(--hv-surface);border-radius:0 0 18px 18px;box-shadow:0 0 0 1px var(--hv-card-line);}
.fh.is-v2 .fh-pane{padding:16px 16px 18px;}
@media(min-width:1024px){
  .fh.is-v2{column-gap:0;margin-bottom:0;align-items:start;}
  .fh.is-v2 .fh-hall{border-radius:18px 0 0 18px;}
  .fh.is-v2 .fh-hall::after{display:none;}
  .fh.is-v2 .fh-room{border-radius:0 18px 18px 0;min-height:calc(100vh - var(--fh-top));min-height:calc(100dvh - var(--fh-top));}
  .fh.is-v2 .fh-pane{padding:16px 22px 20px;}
}
/* START — our standard primary action, the Music Video's own: a full-width rounded green button, "▶ START", and under
   it the "free script first" pill and the cost; not stuck to the screen (the Music Video's isn't) — at the studio's
   end, before the site's own foot and its tab bar */
.fh.is-v2 .fh-startbar,.fh.is-v2[data-v2dock] .fh-startbar,.fh.is-v2[data-hero][data-v2dock] .fh-startbar{position:static;bottom:auto;margin:20px 0 0;padding:0;background:none;transform:none;opacity:1;pointer-events:auto;}
.fh.is-v2 .fh-sum{display:block;margin:0 0 8px;padding:0 4px;font-size:11.5px;line-height:1.3;font-weight:600;text-align:center;color:var(--hv-ink2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
.fh.is-v2 .fh-start{width:100%;height:auto;min-height:60px;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:6px 10px;padding:12px 16px;border:0;border-radius:15px;color:#fff;background:linear-gradient(135deg,#0C7A46,#15B165 55%,#1EA85C);box-shadow:0 12px 26px -14px rgba(12,122,70,.75);}
@media(hover:hover){.fh.is-v2 .fh-start:hover{filter:brightness(1.06);box-shadow:0 14px 30px -14px rgba(12,122,70,.85);}}
.fh.is-v2 .fh-start:focus-visible{outline:3px solid var(--hv-focus);outline-offset:3px;}
.fh.is-v2 .fh-start-go{flex-basis:100%;display:inline-flex;align-items:center;justify-content:center;gap:9px;font-size:16px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:#fff;}
.fh.is-v2 .fh-start-go .fh-ico{width:13px;height:13px;}
.fh.is-v2 .fh-start small,.fh.is-v2 .fh-start small[class]{order:2;flex-basis:auto;margin:0;padding:3px 10px;border:0;border-radius:99px;font-size:11px;font-weight:700;line-height:1.25;color:#fff;background:rgba(255,255,255,.2);opacity:1;}
.fh.is-v2 .fh-total{order:3;font-size:12px;font-weight:700;color:rgba(255,255,255,.92);white-space:nowrap;}
/* (the studio ends before the site's foot: room for the tab bar under it on a phone) */
@media(max-width:600px){.fh.is-v2{margin-bottom:calc(90px + env(safe-area-inset-bottom,0px));}}
/* (a short phone: the step line says only its step — the room is the cast's) */
/* "TYPE OF VIDEO" — three LIVE cards on a phone too, all on the screen: each plays its own sample, muted, looping, while
   the row is on the screen (HouseClip; under less motion, its still); the chosen one ringed; "Most popular" a tiny tag */
@media(max-width:600px){
  .fh.is-v2 .fh-tell{flex-direction:column;align-items:stretch;justify-content:flex-start;gap:6px;min-height:0;padding:4px 4px 8px;}
  .fh.is-v2 .fh-tell .fh-vid{display:block;position:relative;aspect-ratio:4 / 5;overflow:hidden;border-radius:8px;}
  .fh.is-v2 .fh-tell .hv-chip-n{text-align:center;font-size:13px;}
  .fh.is-v2 .fh-tell .fh-pop{z-index:2;}
}
/* STEP 03's row: its names whole — two lines rather than "Add someo…" */
.fh.is-v2 .hv-slide-plate b{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;text-align:center;}
/* THEIR FILMS: the kind's tag at the cover's top — never over its title — and no second caption under it */
.fh.is-v2 .hv-films-tag{top:7px;bottom:auto;}

/* ───────── THE STUDIO IN THE POOL ROOM'S LOOK (the owner, 2026-12-11: "the backrooms pools vibe doesn't really match the dark
   theme… a makeover"; he chose the light one, "Tile"): a pale pool-tile surface, ink text, the slide's green, the water's
   turquoise — tokens and surfaces only. The anomaly's red stays the one danger accent. ───────── */
.fh.is-v2{--hv-surface:#081710;--hv-surface-top:#081710;--hv-card-line:rgba(231,200,121,.28);--hv-focus:#fff;--hv-water:#39B8B4;}
/* ── LOOK 1 · TILE ── */
.fh.is-v2.hv-look-tile{--hv-surface:#F3F7F6;--hv-surface-top:#F3F7F6;--hv-card-line:rgba(26,74,74,.16);--hv-focus:#0C7A46;}
.fh.is-v2.hv-look-tile .fh-room{background:#F3F7F6;background-image:linear-gradient(rgba(26,74,74,.075) 1px,transparent 1px),linear-gradient(90deg,rgba(26,74,74,.075) 1px,transparent 1px);background-size:26px 26px;}
.fh.is-v2.hv-look-tile .fh-room,.fh.is-v2.hv-look-tile .fh-tray{--hv-acc:#0C7A46;--hv-acc-d:rgba(12,122,70,.42);--hv-ink:#14201A;--hv-ink2:#46564E;--hv-line:rgba(26,60,60,.16);--hv-fill:#ffffff;--fh-cream:#14201A;--fh-mute:#55655D;--fh-line:rgba(26,60,60,.16);color:#14201A;}
.fh.is-v2.hv-look-tile .fh-room .fh-head-studio h2,.fh.is-v2.hv-look-tile .fh-room .fh-lab,.fh.is-v2.hv-look-tile .fh-room .fh-lab>span,.fh.is-v2.hv-look-tile .fh-room .fh-lab>label{color:#14201A;}
.fh.is-v2.hv-look-tile .fh-room .fh-lab i,.fh.is-v2.hv-look-tile .fh-room .fh-eyebrow{color:#0C7A46;}
.fh.is-v2.hv-look-tile .fh-room .hv-how{color:#46564E;}
/* white enamel cards: a thin cool-grey edge, a soft shadow; chosen — the water's turquoise ring */
.fh.is-v2.hv-look-tile .fh-idea,.fh.is-v2.hv-look-tile .fh-tell,.fh.is-v2.hv-look-tile .fh-chip,.fh.is-v2.hv-look-tile .fh-shape,.fh.is-v2.hv-look-tile .fk-len,.fh.is-v2.hv-look-tile .hv-slide-frame,.fh.is-v2.hv-look-tile .fh-tray .fs-rface{background:#fff;color:#14201A;box-shadow:inset 0 0 0 1px rgba(26,60,60,.16),0 2px 8px -4px rgba(20,60,60,.22);}
.fh.is-v2.hv-look-tile .fh-idea::placeholder{color:#7B8A83;}
.fh.is-v2.hv-look-tile .fh-tell.on,.fh.is-v2.hv-look-tile .fh-shape.on,.fh.is-v2.hv-look-tile .fh-chip.on,.fh.is-v2.hv-look-tile .fh-tray .fs-rface.on{background:#ECF8F7;box-shadow:inset 0 0 0 2px #1E9C98,0 4px 12px -6px rgba(30,156,152,.55);}
.fh.is-v2.hv-look-tile .fh-tell .hv-chip-n,.fh.is-v2.hv-look-tile .fh-tell.on .hv-chip-n{color:#14201A;}
.fh.is-v2.hv-look-tile .fh-tell.on .hv-chip-n::before{color:#0C7A46;}
.fh.is-v2.hv-look-tile .hv-tell-line{color:#46564E;}
.fh.is-v2.hv-look-tile .hv-tell-line b{color:#14201A;}
.fh.is-v2.hv-look-tile .hv-tell-line em{color:#0C7A46;}
.fh.is-v2.hv-look-tile .fh-surprise{color:#0C7A46;background:#fff;box-shadow:inset 0 0 0 1.5px rgba(12,122,70,.55);}
.fh.is-v2.hv-look-tile .hv-slide-frame{background:linear-gradient(#fff,#EAF3F2);}
.fh.is-v2.hv-look-tile .hv-slide-plate b{color:#14201A;}
.fh.is-v2.hv-look-tile .hv-slide-plate small{color:#0C7A46;}
.fh.is-v2.hv-look-tile .hv-pad{background:radial-gradient(closest-side,rgba(30,156,152,.4),rgba(30,156,152,.08) 70%,transparent);box-shadow:0 0 0 1px rgba(30,156,152,.6);}
.fh.is-v2.hv-look-tile .hv-films-h b{color:#14201A;}
.fh.is-v2.hv-look-tile .hv-films-all{color:#0C7A46;}
.fh.is-v2.hv-look-tile .fh-sum{color:#46564E;}
/* the pickers, on the same surface */
.fh.is-v2.hv-look-tile .fh-sec>.fh-tray,.fh.is-v2.hv-look-tile .fh-tray.fh-drawer .fr-tray{background:#F7FAF9;box-shadow:0 0 0 1px rgba(26,60,60,.18),0 -18px 50px rgba(10,40,40,.35);}
.fh.is-v2.hv-look-tile .fh-tray .hv-tray-top b,.fh.is-v2.hv-look-tile .fh-tray .fs-rface-name{color:#14201A;}
.fh.is-v2.hv-look-tile .fh-tray .hv-tray-top small{color:#0C7A46;}
.fh.is-v2.hv-look-tile .fh-tray .fr-tray-h b,.fh.is-v2.hv-look-tile .fh-tray .cfr-note{color:#46564E;}
.fh.is-v2.hv-look-tile .fh-tray .mm-autoface-img,.fh.is-v2.hv-look-tile .fh-tray .mm-newface-img{color:#0C7A46;background:#E6F4EE;}
.fh.is-v2.hv-look-tile .fh-tray .fr-tray-x{color:#fff;background:#0C7A46;}
.fh.is-v2.hv-look-tile .fh-tray .cfr-kinds{background:#EFEBDD;box-shadow:inset 0 0 0 1px #E4DFCF;}
.fh.is-v2.hv-look-tile .fh-tray .cfr-kind{color:#46564E;}
.fh.is-v2.hv-look-tile .fh-tray .cfr-kind.on{color:#fff;background:#0C7A46;}
.fh.is-v2 .fh-tray .fr-tray-h{gap:8px;}.fh.is-v2 .fh-tray .fr-tray-h>b{flex:1;min-width:0;}
.fh.is-v2.hv-look-tile .fh-tray .fr-tray-x.is-out,.fh.is-v2 .fh-tray .fr-tray-x.is-out{color:#8E1F17;background:#fff;box-shadow:inset 0 0 0 1.5px #D9A6A0;}.fh.is-v2 .hv-remove span{font-size:18px;line-height:1;}
.fh.is-v2.hv-look-tile .fh-tray .fs-rface.on:not(.mm-newface)::after{color:#fff;background:#1E9C98;box-shadow:0 0 0 2px #F7FAF9;}
.fh.is-v2.hv-look-tile .fh-tray .mm-propmaker input{color:#14201A;background:#fff;box-shadow:inset 0 0 0 1px rgba(26,60,60,.2);}
/* ───────── THE LIVE REVIEW, 2026-12-11 (a 390 phone and a 1536 × 730 laptop): cosmetic fixes ───────── */
/* THE PICKER, a wide screen: ONE sheet, as a phone's — its title left and the count right, inside it */
@media(min-width:601px){
  .fh.is-v2 .fh-tray.fh-drawer{display:flex;flex-direction:column;border-radius:12px;overflow:hidden;background:#050a07;box-shadow:0 0 0 1px var(--hv-acc-d),0 -18px 50px rgba(0,0,0,.7);}
  .fh.is-v2 .fh-tray.fh-drawer .hv-tray-top{display:flex;align-items:baseline;justify-content:space-between;gap:12px;margin:0;padding:14px 16px 0;}
  .fh.is-v2 .fh-tray.fh-drawer .hv-tray-top b{font-size:16px;font-weight:800;letter-spacing:-.01em;color:var(--hv-ink);}
  .fh.is-v2 .fh-tray.fh-drawer .hv-tray-top small{font-size:12px;font-weight:700;color:var(--hv-acc);white-space:nowrap;}
  .fh.is-v2 .fh-tray.fh-drawer .fr-tray{border-radius:0;background:transparent;box-shadow:none;}
  /* (never past the screen's foot: no taller than the hall, nor than the screen left under the page's header — the grid
     scrolls inside it, the sheet's bottom corners always in view) */
  .fh.is-v2 .fh-tray.fh-drawer{top:auto;max-height:calc(min(100%,100vh - var(--fh-top,0px)) - 36px);}
  @supports (height:100dvh){.fh.is-v2 .fh-tray.fh-drawer{max-height:calc(min(100%,100dvh - var(--fh-top,0px)) - 36px);}}
  .fh.is-v2 .fh-tray.fh-drawer .fr-tray{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;}
  .fh.is-v2 .fh-tray.fh-drawer .hv-pick .mm-artistpick.cfr-grid{flex:1 1 auto;min-height:0;max-height:none;}
}
.fh.is-v2.hv-look-tile .fh-tray.fh-drawer{background:#F7FAF9;box-shadow:0 0 0 1px rgba(26,60,60,.18),0 -18px 50px rgba(10,40,40,.35);}
.fh.is-v2.hv-look-tile .fh-tray.fh-drawer .fr-tray{background:transparent;box-shadow:none;}
/* (its grid scrolls, with no bar on its edge; a face not in yet is a soft, quiet tile — the sheet's own tone, no shimmer) */
.fh.is-v2 .hv-pick .mm-artistpick.cfr-grid{scrollbar-width:none;}
.fh.is-v2 .hv-pick .mm-artistpick.cfr-grid::-webkit-scrollbar{display:none;}
.fh.is-v2 .fh-tray{--hv-ph:#16221c;}
.fh.is-v2.hv-look-tile .fh-tray{--hv-ph:#E3EBE7;}
.fh.is-v2 .hv-pick .fs-rface-img{background-color:var(--hv-ph);}
/* (a long "Auto-cast" in another language takes two short lines rather than an ellipsis) */
.fh.is-v2 .hv-pick .mm-autoface .fs-rface-name{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;text-overflow:clip;font-size:10.5px;line-height:1.15;}
/* "MORE HORROR": every card read whole — a two-line subtitle held for all six (the titles stand level), a title one line */
.fh.is-v2.hv-trip .hv-menu{overflow-x:hidden;scrollbar-width:none;}
.fh.is-v2.hv-trip .hv-menu::-webkit-scrollbar{display:none;}
.fh.is-v2.hv-trip .hv-mcard b{font-size:min(11.5px,2.7vw);letter-spacing:-.015em;text-wrap:balance;}
.fh.is-v2.hv-trip .hv-mcard-txt{padding-inline:5px;}
.fh.is-v2.hv-trip .hv-mcard small{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;min-height:2.6em;white-space:normal;text-overflow:clip;}
.fh.is-v2.hv-trip .hv-menu-head p{font-weight:600;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.75),0 0 14px rgba(0,0,0,.55);}
/* (a phone: the slide's rail pokes in at the room's left edge, beside the first card — there the wall's own grey is laid
   softly over it, so no stray green blob. The picture's frame is the ride's last frame and is NOT moved: a new frame would
   jump at the hand-off, and the ride would drift sideways as it grows. The rail is 34–49 % down the picture, which a phone
   shows at its full height) */
@media(max-width:600px){
  .fh.is-v2.hv-trip .hv-room-scrim{background:radial-gradient(38px 13% at 0 41.5%,rgba(166,176,176,.97) 60%,rgba(166,176,176,0)),linear-gradient(to bottom,rgba(2,8,14,.42),rgba(2,8,14,0) 22%,rgba(2,8,14,0) 52%,rgba(2,8,14,.5) 100%);}
}
/* (a wide screen: the cards grow — a centred 3 × 2 that still fits a 730 px screen — and "‹ Back" a comfortable size) */
@media(min-width:720px){
  .fh.is-v2.hv-trip .hv-menu-in{padding:56px 32px 48px;}
  .fh.is-v2.hv-trip .hv-menu-grid,.fh.is-v2.hv-trip .hv-menu-head{max-width:min(880px,calc((100vh - 200px) * 1.2));}
  .fh.is-v2.hv-trip .hv-menu-grid{gap:14px;}
  .fh.is-v2.hv-trip .hv-mcard{aspect-ratio:4 / 5;}
  .fh.is-v2.hv-trip .hv-mcard-txt{padding:36px 12px 12px;}
  .fh.is-v2.hv-trip .hv-mcard b{text-wrap:wrap;}
  .fh.is-v2.hv-trip .hv-mcard b{font-size:16px;}
  .fh.is-v2.hv-trip .hv-mcard small{min-height:0;font-size:12.5px;}
  .fh.is-v2.hv-trip .hv-menu-head h2{font-size:clamp(24px,2.4vw,32px);}
  .fh.is-v2.hv-trip .hv-menu-head p{font-size:14px;}
  .fh.is-v2.hv-trip .hv-menu-back{top:20px;left:20px;min-height:52px;padding:0 24px 0 16px;gap:8px;font-size:17px;}
  .fh.is-v2.hv-trip .hv-menu-back span{font-size:26px;}
}
/* THE STUDIO. Free, said the same in both places: the slider's price struck through beside its "free" badge (Start says
   "Free right now") — only while the page's own flag says free (the badge is drawn only then) */
.fh.is-v2 .fk-len:has(.fk-len-free) .fk-len-cost{text-decoration:line-through;text-decoration-thickness:1.5px;opacity:.6;}
/* (the helper lines: small and quiet, under their labels — never louder than the labels) */
@media(max-width:1023px),(min-height:900px){
  .fh.is-v2 .hv-how{margin:1px 0 2px;font-size:11.5px;font-weight:400;line-height:1.3;color:var(--hv-ink2);opacity:.85;}
}
.fh.is-v2.hv-look-tile .fh-room .hv-how{color:#5F6F67;}
/* (the cast's row: no number of its own — the hall is Step 1) */
.fh.is-v2 .hv-castlab{margin-bottom:6px;}
/* (a phone: the cast as the wide screen has it — the compact chips, face and name, "+" to add, the anomaly; one tidy row
   that wraps — not four tall figures repeating the hall) */
@media(max-width:600px){
  .fh.is-v2 .fh-castrow{display:flex;flex-wrap:wrap;gap:8px;}
  .fh.is-v2 .hv-stage{display:none;}
  .fh.is-v2 .fh-chip{min-height:44px;}
  .fh.is-v2 .fh-chip.is-add{min-width:44px;padding-inline:5px;justify-content:center;}
}
/* (a 1366 × 768 laptop: "Type of video"'s films tall enough to read a face — the room for it from tighter steps, so Start
   still stands on the first screen) */
@media(min-width:1024px) and (min-height:700px) and (max-height:820px){
  .fh.is-v2 .fh-tell .fh-vid{min-height:92px;}
  .fh.is-v2 .fh-sec{margin-bottom:6px;}
  .fh.is-v2 .fh-pane .fh-startbar{margin-top:8px;}
}
/* (a wide screen whose hall is taller than the screen left under the header — its 560 px floor: the picker stands up from
   the screen's foot, not the hall's, so its bottom corners are in view) */
@media(min-width:1024px){
  .fh.is-v2 .fh-tray.fh-drawer{bottom:calc(18px + max(0px,560px - 100vh + var(--fh-top,0px)));}
  @supports (height:100dvh){.fh.is-v2 .fh-tray.fh-drawer{bottom:calc(18px + max(0px,560px - 100dvh + var(--fh-top,0px)));}}
}
/* (a wide screen: the cast's words and its chips on one line where they fit) */
@media(min-width:1024px){
  .fh.is-v2 .fh-sec:has(>.hv-castlab){display:flex;flex-wrap:wrap;align-items:center;column-gap:10px;row-gap:6px;}
  .fh.is-v2 .fh-sec>.hv-castlab{margin:0;letter-spacing:.1em;}
  .fh.is-v2 .fh-sec:has(>.hv-castlab)>.fh-tray{flex-basis:100%;}
}
/* (their films' row: swiped, with no bar under it) */
.fh.is-v2 .hv-films-strip{scrollbar-width:none;}
.fh.is-v2 .hv-films-strip::-webkit-scrollbar{display:none;}
/* THE HALL'S "+ Add cast": its words on a small dark pill, as the names' tags — readable on the pale water */
.fh.is-v2 .hv-hc.is-add .hv-hc-pick-t{padding:3px 8px;border-radius:4px;letter-spacing:.04em;text-shadow:none;color:#fff;background:rgba(14,18,10,.7);box-shadow:inset 0 0 0 1px rgba(255,255,255,.16);}
/* ───────── 2026-12-12 · THE LAPTOP REVIEW (the owner, on a 1536 × 730 laptop) ─────────
   (2) A TALLER CAST: one foot line, the heights from HALL_LINE — on a phone a step shorter (--hk), so the heads stay
   under STEP 1's box. */
.fh.is-v2 .hv-hc{height:calc(var(--th) * var(--hk,1));}
@media(max-width:600px){.fh.is-v2 .hv-sh{--hk:.84;}}
/* (the anomaly's tap: the lower three quarters of it — its hood stands under the way in, whose tap that is) */
.fh.is-v2 .hv-hc.is-mon .hv-hc-hit{height:74%;}
/* (3) an empty place: its + on the body, "Add cast" on the dark tag at its feet, on the names' line */
.fh.is-v2 .hv-hc.is-add .hv-hc-pick{top:30%;}
.fh.is-v2 .hv-hc-name.is-add,.fh.is-v2 .hv-hc-name.is-add.is-tight{padding-inline:4px;text-transform:none;letter-spacing:0;}
/* (4) NO SEAM DOWN THE EDGE: the picture runs 2 px past every edge of the hall (it was cut exactly at it — on a laptop
   that scales the page, the last column of pixels mixed with the dark under it into a darker line), and the hall has
   no outline of its own: the photograph is its own edge. */
.fh.is-v2 .hv-sh-plate{--pw:calc(max(100cqw,calc(100cqh * var(--ar))) + 4px);}
.fh.is-v2 .fh-hall{box-shadow:none;}
/* (5) A WIDE SCREEN: ONE NORMAL PAGE — nothing sticks, nothing scrolls on its own; the hall and the studio two cards
   side by side, a clean gap between, the same rounded corners, their tops level; the whole page scrolls as one */
@media(min-width:1024px){
  .fh.is-v2{column-gap:16px;}
  .fh.is-v2 .fh-hall{position:relative;top:auto;border-radius:18px;}
  .fh.is-v2 .fh-room{border-radius:18px;}
}
/* ───────── 2026-12-12, the owner's round on his phone ───────── */
/* THE TITLE is the slide's own green, like slime (the owner, 2026-12-12: "match slide green, like slime" — he turned the pale
   letters and a blood-red down the same day): glossy top to deep foot, a dark-green edge under it, no shade behind it */
.fh.is-v2 .hv-sh-title::before{display:none;}
.fh.is-v2 .hv-sh-title b{background:linear-gradient(180deg,#8CF04E 0,#4CCB2C 38%,#2FA51F 70%,#1C7A17 100%);-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 1.5px 0 #0E4A12) drop-shadow(0 4px 6px rgba(8,50,14,.45));}
/* THE SLIDE says it can be pressed, and NOTHING covers it (the owner, 2026-12-12: the gold tag "looks poopy"; a dark tag "takes
   so much away from the slide"): the slide itself breathes brighter, and two thin rings ripple out of the tunnel's mouth — a
   tap spot. Still under less motion: the slide lit, one ring. The words stay in the button's name for a screen reader. */
/* (BEHIND THE SLIDE — the owner, 2026-12-12: "the ring [must] pulse behind the slide or it looks cheap on the spot where the slide
   exits": the rings' box is cut away where the chute leaves the hole, down and to the left, so they pass behind it; and cut away below the rim too, where the anomaly stands in front of the tunnel on a wide screen — the owner: "pulsing ring overlaps the monster avatar") */
.fh.is-v2 .hv-sh-cta{position:absolute;left:52.7%;top:65%;width:40cqw;height:60cqw;translate:-50% -50%;font-size:0;line-height:0;pointer-events:none;-webkit-mask-image:conic-gradient(from 0deg at 50% 50%,#000 0 var(--cut0,98deg),transparent var(--cut1,112deg) var(--cut2,262deg),#000 var(--cut3,270deg));mask-image:conic-gradient(from 0deg at 50% 50%,#000 0 var(--cut0,98deg),transparent var(--cut1,112deg) var(--cut2,262deg),#000 var(--cut3,270deg));}
.fh.is-v2 .hv-sh-cta i{display:none;}
.fh.is-v2 .hv-sh-cta::before,.fh.is-v2 .hv-sh-cta::after{content:"";position:absolute;left:50%;top:50%;width:var(--mw,11.8cqw);height:var(--mh,26.2cqw);translate:-50% -50%;rotate:var(--mr,3deg);border-radius:50%;border:2.5px solid rgba(214,255,170,.95);box-shadow:0 0 12px rgba(140,240,78,.7),inset 0 0 10px rgba(140,240,78,.45);opacity:0;animation:hvPing 2.6s cubic-bezier(.2,.6,.3,1) infinite;}
.fh.is-v2 .hv-sh-cta::after{animation-delay:1.3s;}
/* (the rings are the tunnel's own entry hole — its oval, its lean — starting ON the rim and rippling a little way out) */
@keyframes hvPing{0%{scale:1;opacity:0;}15%{opacity:.95;}100%{scale:1.38;opacity:0;}}
.fh.is-v2 .hv-sh-lit{animation:hvLit 2.6s ease-in-out infinite;filter:brightness(1.24) saturate(1.2);}
@keyframes hvLit{0%,100%{opacity:0;}45%,60%{opacity:1;}}
.fh.is-v2[data-v2ride] .hv-sh-lit,.fh.is-v2.hv-ridebox .hv-sh-lit{animation:none;}
@media(prefers-reduced-motion:reduce){.fh.is-v2 .hv-sh-cta::before{animation:none;scale:1;opacity:.85;}.fh.is-v2 .hv-sh-cta::after{display:none;}.fh.is-v2 .hv-sh-lit{animation:none;opacity:1;}}
.fh.is-v2[data-v2ride] .hv-sh-cta,.fh.is-v2.hv-ridebox .hv-sh-cta{display:none;}
/* THE SECOND CAST ROW is gone: the cast is chosen in the hall, once */
.fh.is-v2 .hv-castlab,.fh.is-v2 .fh-castrow{display:none !important;}
.fh.is-v2 .fh-sec:has(>.hv-castlab):not(:has(>.fh-tray)){display:none;}
/* THE IDEA BOX shows the whole plot (it grows with its words) */
.fh.is-v2 .fh-idea{overflow-y:auto;max-height:260px;}
/* TYPE OF VIDEO: every card says what it is and what it costs — its name, one plain line, its rate — under a wider picture */
.fh.is-v2 .hv-tell-line{display:none !important;}
.fh.is-v2 .fh-tell>small{display:block !important;margin:3px 4px 0;font-size:11px;font-weight:500;line-height:1.3;color:var(--hv-ink2);text-align:start;}
.fh.is-v2 .fh-tell>em{display:block !important;margin:4px 4px 0;font-size:11px;line-height:1.25;text-align:start;}
@media(max-width:600px){
  .fh.is-v2 .fh-tell .fh-vid{aspect-ratio:1 / 1;}
  .fh.is-v2 .fh-tell .hv-chip-n{text-align:start;margin:0 4px;font-size:14px;white-space:normal;overflow:visible;text-overflow:clip;}
  .fh.is-v2 .fh-tell>small{font-size:10.5px;}
  .fh.is-v2 .fh-tell>em{font-size:10.5px;}
}
/* START carries the app's green-button treatment: the gold hairline inside the edge and the gold rosette turning off its right */
.fh.is-v2 .fh-start{position:relative;isolation:isolate;overflow:hidden;background:linear-gradient(100deg,#12A85E 38%,#0A6A3D 78%,#075530),linear-gradient(165deg,#12A85E,#0B6B3E);box-shadow:0 12px 26px -14px rgba(12,122,70,.8),inset 0 0 0 1px rgba(231,200,121,.34);}
.fh.is-v2 .fh-start::before{content:"";position:absolute;inset:4px;border:1px solid rgba(255,210,74,.42);border-radius:11px;pointer-events:none;}
.fh.is-v2 .fh-start::after{content:"";position:absolute;z-index:-1;top:50%;right:-112px;width:190px;height:190px;margin-top:-95px;opacity:.55;pointer-events:none;background:#FFD24A;-webkit-mask-image:url(/gstyle-rosette.svg);-webkit-mask-size:contain;-webkit-mask-position:center;-webkit-mask-repeat:no-repeat;mask-image:url(/gstyle-rosette.svg);mask-size:contain;mask-position:center;mask-repeat:no-repeat;animation:wbDrift 60s linear infinite;}
@media(prefers-reduced-motion:reduce){.fh.is-v2 .fh-start::after{animation:none;}}
/* SHAPE: what the chosen one is for */
.fh.is-v2 .hv-shape-hint{margin:8px 2px 0;font-size:12.5px;font-weight:600;line-height:1.35;color:#0C7A46;}
/* THEIR FILMS: each cover is a frame of that film, wider than the old portrait card, its title on a dark foot */
.fh.is-v2 .hv-films-thumb{width:168px;height:150px;background-size:cover,cover;background-position:center,center;}
.fh.is-v2 .hv-films-thumb::after{content:"";position:absolute;inset:45% 0 0 0;background:linear-gradient(to top,rgba(6,10,8,.92),rgba(6,10,8,0));pointer-events:none;}
.fh.is-v2 .hv-films-name{position:absolute;z-index:1;left:9px;right:9px;bottom:8px;font-size:12.5px;font-weight:700;line-height:1.2;color:#fff;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;text-shadow:0 1px 3px rgba(0,0,0,.7);}
@media(max-width:600px){.fh.is-v2 .hv-films-piece,.fh.is-v2 .hv-films-thumb{width:150px;}.fh.is-v2 .hv-films-thumb{height:128px;}}
/* THE STUDIO ON THE APP'S OWN BACKGROUND (the owner, 2026-12-12: "the tile here reads as blueprint, make it just EasyMode
   background"): no grid, no panel colour — the page shows through; under the dark switch it keeps a plain pale panel, since
   its words are ink */
.fh.is-v2.hv-look-tile .fh-room{background:transparent;background-image:none;}
/* THE REST OF THE OPTIONS, IN THE ROOM (2026-12-12, the owner: "the options at least" on page one): captions as chips,
   the narrator as one native list with a button to hear it. */
.fh.is-v2 .hv-where{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 2px;}.fh.is-v2 .hv-place{min-height:44px;padding:0 16px;border:0;border-radius:999px;background:#fff;box-shadow:inset 0 0 0 1px var(--fh-line);cursor:pointer;font:600 14px Poppins,sans-serif;color:#14201A;}.fh.is-v2 .hv-place.on{box-shadow:inset 0 0 0 2px #0C7A46;background:#EAF6EF;color:#0C7A46;}/* WHERE AS PICTURES (the owner, 2026-12-15: "images that slide to the right"): a row to swipe; the picture is only for choosing */
.fh.is-v2 .hv-sec-where .hv-where{flex-wrap:nowrap;overflow-x:auto;scroll-snap-type:x proximity;scrollbar-width:none;padding:4px 2px 8px;margin-inline:-2px;overscroll-behavior-x:contain;}
.fh.is-v2 .hv-sec-where .hv-where::-webkit-scrollbar{display:none;}
.fh.is-v2 .hv-where-wrap{position:relative;}.fh.is-v2 .hv-where-arrow{display:none;}
@media (hover:hover) and (pointer:fine){.fh.is-v2 .hv-where-wrap{padding-inline:40px;}.fh.is-v2 .hv-where-arrow{display:grid;place-items:center;position:absolute;top:50%;translate:0 -50%;z-index:2;width:34px;height:34px;border-radius:50%;border:0;background:#0C7A46;color:#fff;font:700 20px/1 Poppins,sans-serif;cursor:pointer;box-shadow:0 4px 12px -4px rgba(12,122,70,.6);}.fh.is-v2 .hv-where-arrow:hover{background:#095A34;}.fh.is-v2 .hv-where-arrow.is-prev{left:0;}.fh.is-v2 .hv-where-arrow.is-next{right:0;}}
.fh.is-v2 .hv-sec-where .hv-place{flex:0 0 auto;width:124px;min-height:0;padding:4px 4px 7px;display:flex;flex-direction:column;align-items:stretch;gap:6px;border-radius:14px;scroll-snap-align:start;font-size:12.5px;text-align:center;}
.fh.is-v2 .hv-place-pic{display:block;aspect-ratio:4 / 3;border-radius:10px;background:#1b2520 center/cover no-repeat;}
.fh.is-v2 .hv-place-own .hv-place-pic{display:grid;place-items:center;background:linear-gradient(135deg,#0C7A46,#064d2b);color:#fff;font:700 28px Poppins,sans-serif;}
.fh.is-v2 .hv-place-box{display:block;width:100%;box-sizing:border-box;margin:6px 0 2px;padding:10px 12px;border:0;border-radius:12px;background:#fff;box-shadow:inset 0 0 0 2px #0C7A46;font:500 14px/1.4 Poppins,sans-serif;color:#14201A;resize:vertical;}
.fh.is-v2 .hv-easy{display:block;width:100%;height:100%;border-radius:inherit;overflow:hidden;}
/* THE SONG'S TWO WAYS IN (the owner, 2026-12-31: "more human and cool, not two robot gag tabs") — two cards, each with what happens next */
.fh.is-v2 .hv-songsrc{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:10px;}
.fh.is-v2 .hv-src{position:relative;display:flex;align-items:center;gap:12px;min-height:78px;padding:12px 14px;border:0;border-radius:16px;background:#fff;box-shadow:inset 0 0 0 1px #C9D3CC;text-align:start;cursor:pointer;font-family:Poppins,sans-serif;color:#14201A;transition:transform .14s,box-shadow .14s,background .14s;}
.fh.is-v2 .hv-src:hover{transform:translateY(-1px);box-shadow:inset 0 0 0 1px #0C7A46,0 6px 14px rgba(12,122,70,.12);}
.fh.is-v2 .hv-src.on{background:#EAF6EF;box-shadow:inset 0 0 0 2px #0C7A46;}
.fh.is-v2 .hv-src-ico{flex:0 0 auto;display:grid;place-items:center;width:46px;height:46px;border-radius:14px;background:#E3ECE6;color:#0C7A46;}
.fh.is-v2 .hv-src.on .hv-src-ico{background:#0C7A46;color:#fff;}
.fh.is-v2 .hv-src-tx{display:flex;flex-direction:column;gap:2px;min-width:0;}
.fh.is-v2 .hv-src-tx b{font:700 15px/1.2 Poppins,sans-serif;}
.fh.is-v2 .hv-src-tx small{font:500 12.5px/1.35 Inter,sans-serif;color:#4A554E;}
.fh.is-v2 .hv-src em{position:absolute;top:8px;inset-inline-end:10px;padding:2px 8px;border-radius:999px;background:#F3D98C;color:#5B4300;font:700 10.5px/1.4 Poppins,sans-serif;font-style:normal;text-transform:uppercase;letter-spacing:.04em;}
/* WHO SINGS: a row for each feature on the stage — hand them a verse, by name */
.fh.is-v2 .hv-verse{display:flex;flex-direction:column;gap:8px;margin-top:16px;}
.fh.is-v2 .hv-verse .hv-place-auto{margin-top:0;}
.fh.is-v2 .hv-verse-row{display:flex;align-items:center;gap:12px;padding:10px 12px;border:0;border-radius:14px;background:#fff;box-shadow:inset 0 0 0 1px #C9D3CC;text-align:start;cursor:pointer;font-family:Poppins,sans-serif;color:#14201A;}
.fh.is-v2 .hv-verse-row.on{background:#EAF6EF;box-shadow:inset 0 0 0 2px #0C7A46;}
.fh.is-v2 .hv-verse-row:disabled{opacity:.6;cursor:not-allowed;}
.fh.is-v2 .hv-verse-face{flex:0 0 auto;width:44px;height:44px;border-radius:50%;object-fit:cover;object-position:50% 18%;background:#E3ECE6;}
.fh.is-v2 .hv-verse-tx{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1 1 auto;}
.fh.is-v2 .hv-verse-tx b{font:700 14px/1.25 Poppins,sans-serif;}
.fh.is-v2 .hv-verse-tx small{font:500 12.5px/1.35 Inter,sans-serif;color:#4A554E;}
.fh.is-v2 .hv-vsw{flex:0 0 auto;position:relative;width:42px;height:24px;border-radius:999px;background:#C9D3CC;transition:background .15s;}
.fh.is-v2 .hv-vsw::after{content:"";position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.25);transition:transform .15s;}
.fh.is-v2 .hv-verse-row.on .hv-vsw{background:#0C7A46;}
.fh.is-v2 .hv-verse-row.on .hv-vsw::after{transform:translateX(18px);}
@media (max-width:560px){.fh.is-v2 .hv-songsrc{grid-template-columns:1fr;}}
.fh.is-v2 .hv-place-auto{margin:7px 2px 0;font:600 13px/1.4 Inter,sans-serif;color:var(--hv-dim,#4A554E);}
.fh.is-v2 .hv-place-auto a{display:inline-block;padding:6px 2px;margin:-6px 0;color:#0C7A46;font-weight:700;text-decoration:underline;text-underline-offset:2px;}
.fh.is-v2 .hv-place-any .hv-place-pic{display:grid;place-items:center;background:linear-gradient(135deg,#2a3a30,#0e1612);color:#9fe0b8;font:800 26px Poppins,sans-serif;}
/* THE ENGINE, four ways, two by two */
.fh.is-v2 .hv-sec-engine .mm-eng{margin:6px 0 0;}
.fh.is-v2 .hv-sec-engine .mm-pics-h{display:none;}
/* THE RECAP: one slim line above Start — faces, then the picks */
.fh.is-v2 .hv-picked{display:flex;align-items:center;gap:10px;margin:14px 0 6px;padding:6px 12px 6px 6px;border-radius:999px;background:#fff;box-shadow:inset 0 0 0 1px var(--fh-line);}
.fh.is-v2 .hv-picked-faces{display:flex;flex:0 0 auto;}
.fh.is-v2 .hv-picked-faces img,.fh.is-v2 .hv-picked-faces i{width:30px;height:30px;border-radius:50%;object-fit:cover;object-position:50% 15%;background:#dfe9e2;border:2px solid #fff;margin-left:-8px;}
.fh.is-v2 .hv-picked-faces>:first-child{margin-left:0;}
.fh.is-v2 .hv-picked-faces i{display:grid;place-items:center;font:700 13px Poppins,sans-serif;color:#0C7A46;font-style:normal;}
.fh.is-v2 .hv-picked.is-missing{flex-wrap:wrap;border-radius:18px !important;border:2px solid #C8372D !important;box-shadow:0 0 0 3px rgba(200,55,45,.14) !important;}
.fh.is-v2 .hv-picked-miss{flex:1 0 100%;font:600 12px/1.35 Poppins,sans-serif;color:#B0291F;padding-left:2px;}
.fh.is-v2 .fh-tell[data-pick=still] .fh-pop{background:#F2C94C !important;color:#3D2C00 !important;}
.fh.is-v2 .fh-tell[data-pick=acted] .fh-pop{background:#6B3FA8 !important;color:#fff !important;}
/* (the owner, 2026-12-15: "Type of video should be #2… Shape step should be directly after type"): the studio reads
   Type → Shape → What happens (+ Narrator & captions) → the rest */
.fh.is-v2 .fh-pane>.fh-sec-tells{order:1;border-top:0 !important;margin-top:4px !important;padding-top:0 !important;}
.fh.is-v2 .fh-pane>.fh-sec-tells~*{order:5;}
.fh.is-v2 .fh-pane>.hv-sec-shape{order:2;}
.fh.is-v2 .fh-pane>.fh-sec:has(>#fr-idea){order:3;border-top:1px solid rgba(20,32,26,.09);padding-top:18px;margin-top:18px;}
/* (2026-12-23 — the shape and the engine, in the length card: HorrorHouse.tsx → LengthFoot) */
.fh.is-v2 .fk-len .fk-len-foot{grid-column:1/-1;margin-top:14px;}
.fh.is-v2 .hv-lx{display:grid;grid-template-columns:1fr auto;align-items:center;gap:8px;padding-top:12px;border-top:1px solid rgba(20,32,26,.1);}.fh.is-v2 .hv-lx+.hv-lx{margin-top:14px;}
.fh.is-v2 .hv-lx-h{font:700 12px/1.2 Poppins,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:rgba(20,32,26,.66);min-height:32px;display:flex;align-items:center;}
.fh.is-v2 .hv-lx .fh-shapes,.fh.is-v2 .hv-lx-eng{grid-column:1/-1;margin:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;}
.fh.is-v2 .hv-lx .fh-shape{min-height:46px;}
.fh.is-v2 .hv-lx-eng .fh-shape{flex-direction:column;gap:2px;min-height:56px;padding:7px 4px;text-align:center;}.fh.is-v2 .hv-lx-eng .fh-shape b{font-size:13px;font-weight:700;white-space:normal;line-height:1.15;}.fh.is-v2 .hv-lx-eng .fh-shape small{font:600 11px/1.2 Poppins,sans-serif;color:#4A554E;font-variant-numeric:tabular-nums;}
.fh.is-v2 .hv-lx-res{display:inline-flex;padding:3px;border-radius:999px;background:rgba(20,32,26,.07);}.fh.is-v2 .hv-lx-res button{min-height:32px;min-width:58px;padding:0 12px;border:0;border-radius:999px;background:none;font:700 12px Poppins,sans-serif;color:#4A554E;cursor:pointer;position:relative;}.fh.is-v2 .hv-lx-res button::before{content:"";position:absolute;inset:-7px 0;}.fh.is-v2 .hv-lx-res button.on{background:#0C7A46;color:#fff;}
.fh.is-v2 .hv-lx-hint{grid-column:1/-1;margin:0;font:600 12.5px/1.4 Inter,sans-serif;color:#0C7A46;}.fh.is-v2 .hv-lx .fh-warn{grid-column:1/-1;}
.fh.is-v2 .fh-pane:not(:has(>.fh-sec-tells))>.fh-sec:has(>#fr-idea){order:0;border-top:0;margin-top:4px;padding-top:0;}
.fh.is-v2 .hv-cap-h{display:block;margin:16px 0 8px;font:800 12px/1.2 Poppins,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:#4A554E;}
.fh.is-v2 .hv-tell-best{display:block;margin:6px 4px 0;padding:5px 8px;border-radius:9px;font:700 11px/1.3 Poppins,sans-serif;text-align:start;}
.fh.is-v2 .fh-tell[data-pick=still] .hv-tell-best{background:#FFF4CC;color:#8A6400;}
.fh.is-v2 .fh-tell[data-pick=told] .hv-tell-best{background:#E5F4EC;color:#0C7A46;}
.fh.is-v2 .fh-tell[data-pick=acted] .hv-tell-best{background:#F0E8FB;color:#6B3FA8;}
/* (the owner 12-17: the type cards' films "slightly larger on desktop… to show all video" — the whole square frame, no zoom) */
@media (min-width:1024px){.fh.is-v2 .fh-tells .fh-tell .fh-vid{flex:none;aspect-ratio:1 / 1;max-height:none;min-height:0;width:100%;}.fh.is-v2 .fh-tells .fh-tell[data-pick] .fh-vid>img,.fh.is-v2 .fh-tells .fh-tell[data-pick] .fh-vid>video{width:100%;left:0;right:0;object-fit:cover;object-position:50% 50%;}}
.fh.is-v2 .fh-tell .fh-vid>.hv-tell-cap{position:absolute;left:6%;right:6%;bottom:9%;z-index:3;font:800 12px/1.15 Poppins,sans-serif;color:#fff;text-align:center;text-shadow:0 1px 2px #000,0 0 6px rgba(0,0,0,.85);pointer-events:none;}
.fh.is-v2 .fh-tell>em{white-space:nowrap !important;}
.fh.is-v2 .hv-tell-cc{display:block;margin:6px 0 0;font:600 11.5px/1.3 Poppins,sans-serif;color:#4A554E;}
.fh.is-v2 .hv-picked-plot{display:block;margin-bottom:3px;font:700 13px/1.35 Poppins,sans-serif;color:#0C7A46;quotes:"“" "”";overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;}
.fh.is-v2 .hv-picked-tx{min-width:0;font:600 12.5px/1.3 Poppins,sans-serif;color:#14201A;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;}
.fh.is-v2 .hv-top-steps{margin-top:18px;}
.fh.is-v2 .hv-caps{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin:8px 0 2px;}
.fh.is-v2 .hv-cap{display:flex;flex-direction:column;align-items:stretch;gap:6px;padding:5px 5px 8px;border:0;border-radius:14px;background:#fff;box-shadow:inset 0 0 0 1px var(--fh-line);cursor:pointer;font-family:Poppins,sans-serif;transition:transform .14s,box-shadow .14s,background .14s;}
.fh.is-v2 .hv-cap:hover{transform:translateY(-1px);}
.fh.is-v2 .hv-cap.on{background:#EAF6EF;box-shadow:inset 0 0 0 2px #0C7A46,0 10px 20px -14px rgba(12,122,70,.7);}
.fh.is-v2 .hv-cap-demo{position:relative;aspect-ratio:4/3;border-radius:10px;overflow:hidden;background:radial-gradient(120% 90% at 50% 20%,#2A5A41 0%,#0F2A1C 55%,#0A1C13 100%);display:flex;align-items:center;justify-content:center;}
.fh.is-v2 .hv-cap-demo.is-shot{background-color:#111;background-size:cover;background-position:50% 40%;}
.fh.is-v2 .hv-cap-demo i{font-style:normal;font-weight:800;font-size:11px;line-height:1.05;text-align:center;text-transform:uppercase;color:#fff;text-shadow:0 1px 0 #000,0 0 8px rgba(0,0,0,.7);padding:0 4px;}
.fh.is-v2 .hv-cap-demo i b{color:#E7C879;}
.fh.is-v2 .hv-cap-demo i.sub{position:absolute;left:0;right:0;bottom:6px;font-weight:600;font-size:8px;text-transform:none;}
.fh.is-v2 .hv-cap>b{font-size:11.5px;font-weight:700;color:#14201A;text-align:center;}
/* HELPURR'S TIP (2026-12-15, the owner: "get eyes on the other one and make it match"): Creator's cat and speech bubble */
.fh.is-v2 .fh-head-studio .fh-tip{order:9;flex:1 0 100%;display:flex;align-items:center;gap:8px;margin:4px 0 6px;}
.fh.is-v2 .fh-head-studio:has(.fh-tip){flex-wrap:wrap !important;}
.fh.is-v2 .fh-tip-pet{flex:0 0 auto;width:56px;height:56px;display:block;}
.fh.is-v2 .fh-tip-pet img{width:100%;height:100%;object-fit:contain;filter:drop-shadow(0 2px 4px rgba(12,122,70,.16));transform-origin:50% 92%;animation:hvTipBob 5s ease-in-out infinite;}
.fh.is-v2 .fh-tip-bub{position:relative;flex:1 1 auto;min-width:0;max-width:420px;background:#F0F7F2;border:1px solid #D4E8DC;border-radius:12px;border-bottom-left-radius:3px;padding:8px 12px;font:500 12.5px/1.4 Poppins,system-ui,sans-serif;color:#38473E;}
.fh.is-v2 .fh-tip-bub::before{content:"";position:absolute;left:-7px;bottom:7px;border:7px solid transparent;border-right-color:#D4E8DC;border-left:0;}
.fh.is-v2 .fh-tip-bub::after{content:"";position:absolute;left:-6px;bottom:8px;border:6px solid transparent;border-right-color:#F0F7F2;border-left:0;}
.fh.is-v2 .fh-tip-tx{display:block;animation:hvTipIn .3s ease-out;}
.fh.is-v2 .fh-tip-nav{display:flex;align-items:center;gap:7px;margin-top:7px;}
.fh.is-v2 .fh-tip-arw{position:relative;width:22px;height:22px;padding:0;display:grid;place-items:center;border:1px solid #CFE2D6;border-radius:6px;background:#fff;color:#0C7A46;font-size:14px;line-height:1;cursor:pointer;transition:background .14s,border-color .14s;}
.fh.is-v2 .fh-tip-arw::after{content:"";position:absolute;inset:-8px;}
.fh.is-v2 .fh-tip-arw:hover{background:#E6F3EC;border-color:#9CC3AC;}
.fh.is-v2 .fh-tip-pg{min-width:26px;text-align:center;font-size:10.5px;font-weight:700;color:#6D8578;font-variant-numeric:tabular-nums;}
@keyframes hvTipBob{0%,100%{transform:rotate(0) translateY(0)}50%{transform:rotate(-2deg) translateY(-2px)}}
@keyframes hvTipIn{from{opacity:.2;transform:translateY(3px)}to{opacity:1;transform:none}}
@media(max-width:560px){.fh.is-v2 .fh-tip-pet{width:48px;height:48px;}.fh.is-v2 .fh-tip-arw{width:30px;height:30px;}}
@media(prefers-reduced-motion:reduce){.fh.is-v2 .fh-tip-pet img,.fh.is-v2 .fh-tip-tx{animation:none;}}
.fh.is-v2 .hv-cap>small.hv-cap-where{margin-top:-4px;font-size:10px;font-weight:600;line-height:1.2;color:#4B5E53;text-align:center;}
.fh.is-v2 .hv-voices{overflow-anchor:none;display:flex;gap:8px;overflow-x:auto;scroll-snap-type:x proximity;padding:8px 26px 6px 2px;margin:0 -2px;scrollbar-width:none;-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 30px),transparent);mask-image:linear-gradient(90deg,#000 calc(100% - 30px),transparent);}
.fh.is-v2 .hv-voices::-webkit-scrollbar{display:none;}
.fh.is-v2 .hv-vo{flex:none;scroll-snap-align:start;display:flex;align-items:stretch;min-height:52px;border-radius:14px;overflow:hidden;background:#fff;box-shadow:inset 0 0 0 1px var(--fh-line);transition:box-shadow .14s,background .14s;}
.fh.is-v2 .hv-vo.on{background:#EAF6EF;box-shadow:inset 0 0 0 2px #0C7A46,0 10px 20px -14px rgba(12,122,70,.7);}
.fh.is-v2 .hv-vo-pick{display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:1px;border:0;background:transparent;padding:6px 4px 6px 13px;cursor:pointer;font-family:Poppins,sans-serif;text-align:left;}
.fh.is-v2 .hv-vo-pick b{font-size:12.5px;font-weight:700;color:#14201A;white-space:nowrap;}
.fh.is-v2 .hv-vo-pick small{font-size:10.5px;font-weight:500;color:#4A554E;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:132px;}
.fh.is-v2 .hv-vo.on .hv-vo-pick small{color:#0C7A46;font-weight:700;}
.fh.is-v2 .hv-vo-play{flex:none;width:46px;border:0;background:transparent;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;}
.fh.is-v2 .hv-vo-play span{width:30px;height:30px;border-radius:50%;background:#0C7A46;color:#fff;display:inline-flex;align-items:center;justify-content:center;box-shadow:0 4px 10px -6px rgba(12,122,70,.9);}
/* ONE PLACE ASKS, THE REST ONLY OFFER (the owner, 2026-12-12: three outlines "looks like we require three members of cast,
   even though we can just have one"): the first empty place is the bright one; any further empty place is a faint ghost
   whose tag says Optional */
.fh.is-v2 .hv-hc.is-add.is-opt .hv-hc-fig{opacity:.34;}
.fh.is-v2 .hv-hc.is-add.is-opt:hover .hv-hc-fig,.fh.is-v2 .hv-hc.is-add.is-opt:focus-visible .hv-hc-fig{opacity:.8;}
.fh.is-v2 .hv-hc-name.is-add.is-opt{opacity:.62;font-weight:600;}
/* ───────── 2026-12-12 · SEVEN FORMATS (the owner: "unique, hard to achieve through the main prompt outcomes") ─────────
   The room in two groups — "Found footage" (the four cameras) and "Only here" (VHS, POV, Exorcism) — each a small
   heading and a grid of the same cards: 2 across on a phone, 4 across on a wide screen, landscape pictures. A card not
   built yet (or not the member's yet) is dimmed and marked "Coming soon" and takes no tap; a card with no real picture is
   a plainly marked empty frame. */
.fh.is-v2.hv-trip .hv-menu-groups{display:flex;flex-direction:column;gap:14px;width:100%;}
.fh.is-v2.hv-trip .hv-menu-gname{margin:0 0 7px;font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.75),0 0 12px rgba(0,0,0,.5);}
.fh.is-v2.hv-trip .hv-menu-group .hv-menu-grid{grid-template-columns:repeat(2,minmax(0,1fr));}
.fh.is-v2.hv-trip .hv-menu-group .hv-mcard{aspect-ratio:4 / 3;}
.fh.is-v2.hv-trip .hv-menu-group .hv-mcard[data-more] .hv-mcard-pic>img,.fh.is-v2.hv-trip .hv-menu-group .hv-mcard[data-more] .hv-mcard-pic>video{object-position:50% 45%;scale:1;}
.fh.is-v2.hv-trip .hv-mcard.is-soon{cursor:default;}
.fh.is-v2.hv-trip .hv-mcard.is-soon .hv-mcard-pic{opacity:.72;}
@media(hover:hover){.fh.is-v2.hv-trip .hv-mcard.is-soon:hover{scale:1;box-shadow:inset 0 0 0 1px rgba(255,255,255,.14),0 12px 26px -14px rgba(0,10,16,.7);}}
.fh.is-v2.hv-trip .hv-mcard.is-soon:active{scale:1;}
.fh.is-v2 .hv-ph{position:absolute;inset:6px;display:flex;align-items:flex-start;justify-content:flex-end;padding:6px 8px;border-radius:6px;background:#171e25;border:1px dashed rgba(255,255,255,.2);}
.fh.is-v2 .hv-ph small{font-size:9.5px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:rgba(255,255,255,.55);}
.fh.is-v2 .hv-soon,.fh.is-v2 .hv-adult{position:absolute;z-index:2;top:8px;left:8px;padding:3px 7px;border-radius:99px;font-size:9.5px;font-style:normal;font-weight:800;letter-spacing:.04em;line-height:1.2;color:#14201A;background:#ffd38a;}
.fh.is-v2 .hv-adult{left:auto;right:8px;color:#fff;background:#b3261e;}
/* THE FLOATING THING over each card's film: small, lit, gently bobbing; still under less motion */
.fh.is-v2 .hv-mcard-pic>.hv-token{position:absolute;z-index:1;top:9%;right:8%;left:auto;bottom:auto;inset-inline-start:auto;width:30%;height:auto;max-height:42%;object-fit:contain;scale:1;pointer-events:none;
  filter:drop-shadow(0 8px 10px rgba(0,0,0,.55)) drop-shadow(0 0 10px rgba(180,255,220,.18));animation:hvToken 3.6s ease-in-out infinite alternate;}
.fh.is-v2 .hv-mcard:nth-child(2n) .hv-mcard-pic>.hv-token{animation-delay:-1.7s;}
@keyframes hvToken{from{translate:0 0;rotate:-4deg;}to{translate:0 -7px;rotate:3deg;}}
@media (prefers-reduced-motion:reduce){.fh.is-v2 .hv-mcard-pic>.hv-token{animation:none;}}
/* THE HONEYCOMB (2026-12-15, the owner's pick): seven hexagons — the four cameras and VHS / POV round EXORCISM in the
   middle, 2 · 3 · 2. The two groups' sections step aside (display:contents) so all seven share one grid. */
.fh.is-v2.hv-trip .hv-menu-in.is-grouped .hv-menu-groups{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));column-gap:14px;row-gap:0;width:100%;max-width:min(600px,calc((100vh - 270px) * 1.05));margin-inline:auto;}
.fh.is-v2.hv-trip .hv-menu-in.is-grouped .hv-menu-group .hv-mcard[data-more] .hv-mcard-txt{z-index:2;}
/* (THE TEMPLATES ON THE PAGE — a desktop only; the comb sits under the hall in its column, the studio beside both) */
.fh.is-v2 .hv-comb{display:none;}
@media screen and (min-width:1024px){
  .fh.is-v2 .fh-hall{grid-column:1;grid-row:1;}
  .fh.is-v2 .fh-room{grid-column:2;grid-row:1 / span 2;}
  .fh.is-v2 .hv-comb{display:block;grid-column:1;grid-row:2;align-self:start;margin:18px 0 90px;padding:20px 22px 30px;border-radius:22px;
    background:linear-gradient(180deg,rgba(8,20,16,.4),rgba(8,20,16,.15) 40%,rgba(8,20,16,.5)),var(--hv-cb-room) center/cover #17494b;box-shadow:0 18px 40px -22px rgba(0,0,0,.6);}
  .fh.is-v2 .hv-cb-h{margin:0 0 14px;display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 10px;font-family:Poppins,system-ui,sans-serif;}
  .fh.is-v2 .hv-cb-h b{font-size:22px;font-weight:800;color:#fff;text-shadow:0 2px 6px rgba(0,0,0,.6);}
  .fh.is-v2 .hv-cb-h span{font-size:14px;font-weight:600;color:#c9ffe0;text-shadow:0 1px 4px rgba(0,0,0,.7);}
  .fh.is-v2 .hv-cb-row{display:flex;justify-content:center;gap:14px;}
  .fh.is-v2 .hv-cb-row+.hv-cb-row{margin-top:14px;}
  .fh.is-v2 .hv-cb{position:relative;display:block;flex:0 0 auto;width:min(210px,31%);aspect-ratio:4 / 3;padding:0;border:0;background:none;color:inherit;text-decoration:none;cursor:pointer;transition:transform .18s var(--hv-ease);}
  .fh.is-v2 .hv-cb:hover,.fh.is-v2 .hv-cb:focus-visible{transform:translateY(-4px) scale(1.03);}
  .fh.is-v2 .hv-cb.is-soon{cursor:default;}
  .fh.is-v2 .hv-cb-pic{position:absolute;inset:0;overflow:hidden;border-radius:16px;background:radial-gradient(circle at 50% 40%,#3a2a14,#0d0a06);box-shadow:0 10px 22px -12px rgba(0,0,0,.7),inset 0 0 0 1px rgba(255,255,255,.14);}
  .fh.is-v2 .hv-cb-pic>video,.fh.is-v2 .hv-cb-pic>img,.fh.is-v2 .hv-cb-pic .fh-vid,.fh.is-v2 .hv-cb-pic>span:not(.hv-ph){position:absolute;inset:0;width:100%;height:100%;object-fit:cover;}
  .fh.is-v2 .hv-cb-pic::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,transparent 45%,rgba(0,0,0,.78));pointer-events:none;}
  .fh.is-v2 .hv-cb-pic>b{position:absolute;z-index:2;left:9%;right:34%;bottom:9%;font:800 clamp(13px,1.25vw,17px)/1.1 Poppins,system-ui,sans-serif;color:#fff;text-align:left;text-shadow:0 1px 3px #000;}
  .fh.is-v2 .hv-cb>.hv-token{position:absolute;z-index:4;bottom:-10%;right:-8%;width:42%;height:auto;max-height:56%;object-fit:contain;pointer-events:none;filter:drop-shadow(0 8px 8px rgba(0,0,0,.5));animation:hvToken 3.6s ease-in-out infinite alternate;}
  .fh.is-v2 .hv-cb .hv-soon{position:absolute;z-index:5;top:8px;left:8px;translate:none;}
  .fh.is-v2 .hv-cb .hv-adult{position:absolute;z-index:5;top:8px;left:8px;translate:none;}
  @media(prefers-reduced-motion:reduce){.fh.is-v2 .hv-cb>.hv-token{animation:none;}.fh.is-v2 .hv-cb{transition:none;}}
}
/* (THE PHONE'S HINT — the owner, 2026-12-15: "put it high and right heavy on the hub itself for mobile": below a
   desktop a slim dark card high on the right of the hall; a tap rides the slide) */
.fh.is-v2 .hv-sh-hint{display:none;}
@media(max-width:1023.98px){
  .fh.is-v2 .hv-sh-hint{display:flex;align-items:center;gap:7px;position:absolute;z-index:8;top:14px;right:12px;padding:6px 11px 6px 7px;border-radius:12px;
    border:1px solid rgba(214,255,170,.55);background:rgba(10,24,18,.78);box-shadow:0 6px 16px -8px rgba(0,0,0,.7);font-family:Poppins,system-ui,sans-serif;cursor:pointer;}
  .fh.is-v2 .hv-sh-hint img{width:26px;height:26px;object-fit:contain;}
  .fh.is-v2 .hv-sh-hint span{display:flex;flex-direction:column;align-items:flex-start;line-height:1.15;}
  .fh.is-v2 .hv-sh-hint b{font-size:12px;font-weight:800;color:#fff;}
  .fh.is-v2 .hv-sh-hint small{font-size:10.5px;font-weight:700;color:#d6ffaa;}
  .fh.is-v2[data-v2ride] .hv-sh-hint,.fh.is-v2.hv-ridebox .hv-sh-hint{display:none;}
}
.fh.is-v2.hv-trip .hv-menu-in.is-grouped>.hv-menu-head{padding-top:44px;}
.fh.is-v2.hv-trip .hv-menu-in.is-grouped .hv-menu-group,.fh.is-v2.hv-trip .hv-menu-in.is-grouped .hv-menu-group .hv-menu-grid{display:contents;}
.fh.is-v2.hv-trip .hv-menu-in.is-grouped .hv-menu-gname{display:none;}
.fh.is-v2.hv-trip .hv-menu-in.is-grouped .hv-menu-group .hv-mcard[data-more]{grid-column:span 2;aspect-ratio:4 / 3;border-radius:0;box-shadow:none;overflow:visible;background:transparent;}
.fh.is-v2.hv-trip .hv-menu-in.is-grouped .hv-menu-group .hv-mcard[data-more] .hv-mcard-pic{border-radius:16px;box-shadow:0 10px 22px -12px rgba(0,0,0,.7),inset 0 0 0 1px rgba(255,255,255,.14);}
.fh.is-v2.hv-trip .hv-menu-in.is-grouped .hv-menu-group .hv-mcard[data-more=phone]{grid-row:1;grid-column:2 / 4;}
.fh.is-v2.hv-trip .hv-menu-in.is-grouped .hv-menu-group .hv-mcard[data-more=camcorder]{grid-row:1;grid-column:4 / 6;}
.fh.is-v2.hv-trip .hv-menu-in.is-grouped .hv-menu-group .hv-mcard[data-more=house]{grid-row:2;grid-column:1 / 3;margin-top:12px;}
.fh.is-v2.hv-trip .hv-menu-in.is-grouped .hv-menu-group .hv-mcard[data-more=exorcism]{grid-row:2;grid-column:3 / 5;margin-top:12px;}
.fh.is-v2.hv-trip .hv-menu-in.is-grouped .hv-menu-group .hv-mcard[data-more=doorbell]{grid-row:2;grid-column:5 / 7;margin-top:12px;}
.fh.is-v2.hv-trip .hv-menu-in.is-grouped .hv-menu-group .hv-mcard[data-more=vhs]{grid-row:3;grid-column:2 / 4;margin-top:12px;}
.fh.is-v2.hv-trip .hv-menu-in.is-grouped .hv-menu-group .hv-mcard[data-more=pov]{grid-row:3;grid-column:4 / 6;margin-top:12px;}
/* (THE PHONE — the owner, 2026-12-15: "this page needs to cover more screen on mobile, top and bottom are empty"): two big columns,
   Exorcism a wide card across the middle, the cards fill the screen */
@media(max-width:600px){
  .fh.is-v2.hv-trip .hv-menu-in.is-grouped .hv-menu-groups{grid-template-columns:repeat(2,minmax(0,1fr));column-gap:12px;row-gap:12px;max-width:none;}
  .fh.is-v2.hv-trip .hv-menu-in.is-grouped .hv-menu-group .hv-mcard[data-more]{grid-column:auto !important;grid-row:auto !important;margin-top:0 !important;aspect-ratio:1 / 1;}
  .fh.is-v2.hv-trip .hv-menu-in.is-grouped .hv-menu-group .hv-mcard[data-more=phone]{order:1;}.fh.is-v2.hv-trip .hv-menu-in.is-grouped .hv-menu-group .hv-mcard[data-more=camcorder]{order:2;}.fh.is-v2.hv-trip .hv-menu-in.is-grouped .hv-menu-group .hv-mcard[data-more=house]{order:3;}.fh.is-v2.hv-trip .hv-menu-in.is-grouped .hv-menu-group .hv-mcard[data-more=doorbell]{order:4;}
  .fh.is-v2.hv-trip .hv-menu-in.is-grouped .hv-menu-group .hv-mcard[data-more=exorcism]{order:5;grid-column:1 / -1 !important;aspect-ratio:2.4 / 1;}
  .fh.is-v2.hv-trip .hv-menu-in.is-grouped .hv-menu-group .hv-mcard[data-more=vhs]{order:6;}.fh.is-v2.hv-trip .hv-menu-in.is-grouped .hv-menu-group .hv-mcard[data-more=pov]{order:7;}
  .fh.is-v2.hv-trip .hv-menu-in.is-grouped>.hv-menu-head{padding-top:64px;}
  .fh.is-v2.hv-trip .hv-menu-in.is-grouped .hv-menu-group .hv-mcard[data-more] .hv-mcard-txt b{font-size:17px;}
}
.fh.is-v2.hv-trip .hv-menu-in.is-grouped .hv-menu-group .hv-mcard[data-more] .hv-mcard-txt{left:8%;right:34%;bottom:7%;padding:18px 4px 4px;align-items:flex-start;text-align:left;background:none;text-shadow:0 1px 3px rgba(0,0,0,.95),0 0 12px rgba(0,0,0,.8);}
.fh.is-v2.hv-trip .hv-menu-in.is-grouped .hv-menu-group .hv-mcard[data-more] .hv-mcard-pic::before{content:"";position:absolute;inset:0;z-index:1;pointer-events:none;background:linear-gradient(to top,rgba(2,7,12,.88) 8%,rgba(2,7,12,0) 55%);}
.fh.is-v2.hv-trip .hv-menu-in.is-grouped .hv-menu-group .hv-mcard[data-more] .hv-mcard-txt small{display:none;}
.fh.is-v2 .hv-mcard>.hv-token{position:absolute;z-index:4;bottom:-10%;right:-8%;width:42%;height:auto;max-height:56%;object-fit:contain;pointer-events:none;
  filter:drop-shadow(0 10px 10px rgba(0,0,0,.55)) drop-shadow(0 0 10px rgba(180,255,220,.18));animation:hvToken 3.6s ease-in-out infinite alternate;}
.fh.is-v2 .hv-mcard:nth-child(2n)>.hv-token{animation-delay:-1.7s;}
@media (prefers-reduced-motion:reduce){.fh.is-v2 .hv-mcard>.hv-token{animation:none;}}
@keyframes hvTokenC{from{translate:-50% 0;rotate:-4deg;}to{translate:-50% -7px;rotate:3deg;}}
.fh.is-v2.hv-trip .hv-menu-in.is-grouped .hv-mcard[data-more] .hv-soon,.fh.is-v2.hv-trip .hv-menu-in.is-grouped .hv-mcard[data-more] .hv-adult{top:auto;bottom:9%;left:50%;right:auto;translate:-50% 0;}
.fh.is-v2.hv-trip .hv-menu-in.is-grouped .hv-menu-group .hv-mcard[data-more=exorcism] .hv-soon{top:7%;bottom:auto;}
.fh.is-v2.hv-trip .hv-menu-in.is-grouped .hv-menu-group .hv-mcard[data-more] .hv-mcard-txt b{color:#fff;font-size:12.5px;line-height:1.15;}
.fh.is-v2.hv-trip .hv-menu-in.is-grouped .hv-menu-group .hv-mcard.is-soon .hv-mcard-txt{opacity:1;}
.fh.is-v2.hv-trip .hv-menu-in.is-grouped .hv-menu-group .hv-mcard[data-more=exorcism]{filter:drop-shadow(0 0 14px rgba(255,90,60,.45));}
.fh.is-v2.hv-trip .hv-menu-in.is-grouped .hv-menu-group .hv-mcard[data-more=exorcism] .hv-adult{top:auto;bottom:9%;}
.fh.is-v2.hv-trip .hv-mcard.is-soon .hv-ph small{display:none;}
.fh.is-v2.hv-trip .hv-menu-group .hv-mcard small{min-height:0;}
@media(min-width:720px){
  .fh.is-v2.hv-trip .hv-menu-groups,.fh.is-v2.hv-trip .hv-menu-in.is-grouped>.hv-menu-head{max-width:min(880px,calc((100vh - 230px) * 2.05));margin-inline:auto;}
  .fh.is-v2.hv-trip .hv-menu-groups{gap:16px;}
  .fh.is-v2.hv-trip .hv-menu-group .hv-menu-grid{grid-template-columns:repeat(4,minmax(0,1fr));max-width:none;gap:12px;}
  .fh.is-v2.hv-trip .hv-menu-group .hv-mcard{aspect-ratio:4 / 3.3;}
  .fh.is-v2.hv-trip .hv-menu-gname{font-size:12px;margin-bottom:8px;}
  .fh.is-v2.hv-trip .hv-menu-group .hv-mcard b{font-size:14px;}
  .fh.is-v2.hv-trip .hv-menu-group .hv-mcard small{font-size:11.5px;}
  .fh.is-v2.hv-trip .hv-menu-group .hv-mcard-txt{padding:26px 10px 9px;}
}
/* (the wing's own cards: the same groups) */
.fh.is-v2 .hv-more-gname{margin:0 0 8px;font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--hv-ink2);}
.fh.is-v2 .hv-tile.is-soon{cursor:default;}
.fh.is-v2 .hv-tile.is-soon .hv-tile-pic{opacity:.72;}
.fh.is-v2 .hv-tile.is-soon .hv-ph small{display:none;}
/* ───────── 2026-12-12 · EACH CARD SLIGHTLY ITS OWN (the owner: "slightly themed towards what it's about") ─────────
   One or two still marks a card, the same card shape and size for all seven so the room reads as one set. The marks sit
   top-right ("Coming soon" keeps top-left); nothing moves but a card's own clip; no symbol of any faith. */
.fh.is-v2 .hv-mk{position:absolute;z-index:2;top:8px;right:8px;display:inline-flex;align-items:center;gap:4px;padding:2px 6px;border-radius:4px;font:700 9.5px/1.3 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-style:normal;letter-spacing:.04em;color:#fff;background:rgba(0,0,0,.5);pointer-events:none;}
/* iPhone: the red recording dot and its timer; the phone's rounder corners */
.fh.is-v2 .hv-mk-phone b{width:6px;height:6px;border-radius:50%;background:#ff3b30;}
.fh.is-v2.hv-trip .hv-mcard[data-more=phone],.fh.is-v2 .hv-tile[data-more=phone] .hv-tile-pic{border-radius:18px;}
/* camcorder: its corners bracketed, its name in the date stamp's amber type */
.fh.is-v2.hv-trip .hv-mcard[data-more=camcorder] .hv-mcard-pic::after{content:"";position:absolute;inset:7px;pointer-events:none;background:linear-gradient(#fff,#fff) 0 0/10px 1.5px,linear-gradient(#fff,#fff) 0 0/1.5px 10px,linear-gradient(#fff,#fff) 100% 0/10px 1.5px,linear-gradient(#fff,#fff) 100% 0/1.5px 10px,linear-gradient(#fff,#fff) 0 100%/10px 1.5px,linear-gradient(#fff,#fff) 0 100%/1.5px 10px,linear-gradient(#fff,#fff) 100% 100%/10px 1.5px,linear-gradient(#fff,#fff) 100% 100%/1.5px 10px;background-repeat:no-repeat;opacity:.8;}
.fh.is-v2 [data-more=camcorder]>b,.fh.is-v2.hv-trip .hv-mcard[data-more=camcorder] .hv-mcard-txt>b{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.02em;color:#ffcf6b;}
/* house camera: the camera's number; a grey-green night tint */
.fh.is-v2 .hv-mk-house{background:rgba(20,32,26,.6);color:#d9f2dc;}
.fh.is-v2 [data-more=house] .hv-mcard-pic>video,.fh.is-v2 [data-more=house] .hv-mcard-pic>img,.fh.is-v2 [data-more=house] .hv-tile-pic>video,.fh.is-v2 [data-more=house] .hv-tile-pic>img{filter:grayscale(.7) sepia(.25) hue-rotate(60deg) brightness(.95);}
/* doorbell: a round fisheye lens, darkening to its rim; the alert chip */
.fh.is-v2 .hv-mk-lens{position:absolute;z-index:1;left:50%;top:44%;width:62%;aspect-ratio:1;translate:-50% -50%;border-radius:50%;pointer-events:none;background:radial-gradient(circle,rgba(120,150,170,.16),rgba(0,0,0,0) 55%,rgba(0,0,0,.55) 100%);box-shadow:0 0 0 1.5px rgba(255,255,255,.22),0 0 0 6px rgba(0,0,0,.28);}
.fh.is-v2 .hv-mk-door{top:auto;right:auto;left:50%;top:44%;translate:-50% -50%;white-space:nowrap;font-family:inherit;letter-spacing:0;background:rgba(18,110,180,.85);}
/* VHS: one tracking strip, the title fringed, PLAY and the tape counter */
.fh.is-v2 .hv-mk-track{position:absolute;z-index:1;left:0;right:0;top:30%;height:7px;pointer-events:none;background:linear-gradient(rgba(255,255,255,0),rgba(255,255,255,.22) 40%,rgba(180,200,255,.12) 70%,rgba(255,255,255,0));}
.fh.is-v2 .hv-mk-vhs{background:none;padding:0;font-size:10px;color:#e8f0ff;text-shadow:1px 0 rgba(255,40,80,.7),-1px 0 rgba(40,220,255,.7);}
.fh.is-v2 .hv-mk-vhs span{opacity:.8;}
@media(max-width:600px){.fh.is-v2 .hv-mk-vhs span{display:none;}}
.fh.is-v2 [data-more=vhs] .hv-mcard-txt>b,.fh.is-v2 [data-more=vhs]>b{text-shadow:1.5px 0 rgba(255,40,80,.55),-1.5px 0 rgba(40,220,255,.55);}
/* POV: a headlamp's pool of light in the dark, and the scary meter (three of five) */
.fh.is-v2 .hv-mk-lamp{position:absolute;z-index:1;inset:0;pointer-events:none;background:radial-gradient(34% 30% at 50% 42%,rgba(255,240,205,.42),rgba(255,236,190,.16) 55%,rgba(255,236,190,0) 80%),radial-gradient(120% 90% at 50% 42%,rgba(0,0,0,0) 40%,rgba(0,0,0,.55) 100%);}
.fh.is-v2 .hv-mk-meter{gap:3px;padding:5px 7px;align-items:flex-end;}
.fh.is-v2 .hv-mk-meter b{width:5px;border-radius:1px;background:rgba(255,255,255,.3);}
.fh.is-v2 .hv-mk-meter b:nth-child(1){height:4px;background:#8fd16a;}
.fh.is-v2 .hv-mk-meter b:nth-child(2){height:6px;background:#e8c547;}
.fh.is-v2 .hv-mk-meter b:nth-child(3){height:8px;background:#f08a3c;}
.fh.is-v2 .hv-mk-meter b:nth-child(4){height:10px;}
.fh.is-v2 .hv-mk-meter b:nth-child(5){height:12px;}
.fh.is-v2 .hv-mk-meter b:nth-child(1){height:5px;}.fh.is-v2 .hv-mk-meter b:nth-child(2){height:8px;}.fh.is-v2 .hv-mk-meter b:nth-child(3){height:11px;}
.fh.is-v2 .hv-mk-meter b:nth-child(4){height:14px;}.fh.is-v2 .hv-mk-meter b:nth-child(5){height:17px;}
/* exorcism: candle-warm, a thin gold rule, a serif name */
.fh.is-v2 .hv-mk-candle{position:absolute;z-index:1;inset:0;pointer-events:none;background:radial-gradient(38% 34% at 50% 40%,rgba(255,170,80,.4),rgba(255,140,50,.12) 55%,rgba(255,140,50,0) 80%),linear-gradient(to top,rgba(60,24,6,.45),rgba(60,24,6,0) 60%);}
/* (one plain candle — no faith's own object: a flame on a short wax stick, still) */
.fh.is-v2 .hv-mk-flame{position:absolute;z-index:1;left:50%;top:40%;width:9px;height:15px;translate:-50% -50%;border-radius:50% 50% 50% 50% / 62% 62% 38% 38%;pointer-events:none;background:radial-gradient(circle at 50% 70%,#fff6d6,#ffc865 45%,#ff8a2a 100%);box-shadow:0 0 14px 4px rgba(255,160,60,.45);}
.fh.is-v2 .hv-mk-flame b{position:absolute;left:50%;top:calc(100% + 3px);width:12px;height:24px;translate:-50% 0;border-radius:2px;background:linear-gradient(90deg,#d8cbb0,#f2e8d2 50%,#cdbfa3);}
.fh.is-v2 [data-more=exorcism] .hv-mcard-txt>b,.fh.is-v2 [data-more=exorcism]>b{font-family:Georgia,"Times New Roman",serif;font-weight:700;letter-spacing:.01em;}
.fh.is-v2 [data-more=exorcism] .hv-mcard-txt>b::before,.fh.is-v2 [data-more=exorcism]>b::before{content:"";display:block;width:24px;height:1px;margin-bottom:5px;background:#d9b46a;}
/* ── THE COSMETIC PASS (the owner, 2026-12-21: "Cosmetic pass everything … with improvements in mind") ── */
/* what is still to fill in is a nudge, not an alarm: nobody has done anything wrong yet */
.fh.is-v2 .hv-picked.is-missing{border-color:#D9B45A !important;box-shadow:0 0 0 3px rgba(231,200,121,.22) !important;background:#FFFBEF;}
.fh.is-v2 .hv-picked .hv-picked-miss{color:#7D5C12;}
.fh.is-v2 .hv-cap-where{font-size:11px;}
/* the hall and the templates under it stand together: the row was stretched to share the taller column beside it */
@media screen and (min-width:1024px){.fh.is-v2{grid-template-rows:auto 1fr;}}
@media(max-width:600px){
  /* "Suggest a plot" stands beside the line that says what to type, not alone on a row of its own */
  .fh.is-v2 .fh-lab:has(.fh-surprise){row-gap:6px;}
  .fh.is-v2 .fh-lab:has(.fh-surprise) .hv-how{flex:1 1 0;min-width:120px;align-self:center;margin-top:0;}
  .fh.is-v2 .fh-lab .fh-surprise{order:10;}
}
/* (2026-12-23 — the owner, of this page on his phone: "too much padding at the top, and the text doesn't look exciting enough"; of the
   neon title: "Make it green") */
.fh.is-v2.hv-trip .hv-line-ph{display:none;}
@keyframes hvNeon{0%,93%,97%,100%{opacity:1;}95%{opacity:.82;}}
@media(max-width:719px){
  .fh.is-v2.hv-trip .hv-line-ph{display:inline;}.fh.is-v2.hv-trip .hv-line-wide{display:none;}
  .fh.is-v2.hv-trip .hv-menu-in.is-grouped{justify-content:flex-start;padding-top:calc(66px + env(safe-area-inset-top,0px));}
  .fh.is-v2.hv-trip .hv-menu-in.is-grouped>.hv-menu-head{padding-top:0;margin:0 0 16px;max-width:none;text-align:center;}
  .fh.is-v2.hv-trip .hv-menu-in.is-grouped>.hv-menu-head::before{inset:-70px -40px -26px;background:radial-gradient(closest-side,rgba(1,16,9,.84),rgba(1,16,9,.52) 60%,transparent);}
  .fh.is-v2.hv-trip .hv-menu-in.is-grouped>.hv-menu-head h2{font-size:min(13vw,56px);line-height:.95;letter-spacing:-.035em;text-transform:uppercase;text-wrap:balance;color:#D9FFE8;text-shadow:0 0 10px rgba(40,240,130,.42),0 0 26px rgba(20,210,110,.24),0 2px 0 rgba(0,70,36,.7);animation:hvNeon 11s linear 3s infinite;}
  .fh.is-v2.hv-trip .hv-menu-in.is-grouped>.hv-menu-head h2::after{display:none;}
  .fh.is-v2.hv-trip .hv-menu-in.is-grouped>.hv-menu-head p{margin-top:10px;font:700 14px/1.35 Poppins,sans-serif;}
}
/* (a computer — the owner, the same day: "that desktop room they need enlarged bigger to fill the page more": four over three) */
@media(min-width:900px){
  .fh.is-v2.hv-trip .hv-line-ph{display:inline;}.fh.is-v2.hv-trip .hv-line-wide{display:none;}
  .fh.is-v2.hv-trip .hv-menu-in.is-grouped{max-width:min(1720px,96vw);padding:clamp(28px,5vh,60px) 24px 28px;}
  .fh.is-v2.hv-trip .hv-menu-in.is-grouped .hv-menu-groups,.fh.is-v2.hv-trip .hv-menu-in.is-grouped>.hv-menu-head{max-width:min(1640px,calc((100vh - 235px) * 2.36));}
  .fh.is-v2.hv-trip .hv-menu-in.is-grouped .hv-menu-groups{grid-template-columns:repeat(8,minmax(0,1fr));gap:18px;}
  .fh.is-v2.hv-trip .hv-menu-in.is-grouped>.hv-menu-head{padding-top:0;margin-bottom:22px;text-align:center;}
  .fh.is-v2.hv-trip .hv-menu-in.is-grouped>.hv-menu-head h2{font-size:clamp(46px,5.4vw,82px);line-height:.95;letter-spacing:-.035em;text-transform:uppercase;color:#D9FFE8;text-shadow:0 0 10px rgba(40,240,130,.42),0 0 26px rgba(20,210,110,.24),0 2px 0 rgba(0,70,36,.7);animation:hvNeon 11s linear 3s infinite;}
  .fh.is-v2.hv-trip .hv-menu-in.is-grouped>.hv-menu-head h2::after{display:none;}
  .fh.is-v2.hv-trip .hv-menu-in.is-grouped>.hv-menu-head::before{inset:-60px 12% -20px;background:radial-gradient(closest-side,rgba(1,16,9,.8),rgba(1,16,9,.45) 60%,transparent);}
  .fh.is-v2.hv-trip .hv-menu-in.is-grouped>.hv-menu-head p{margin-top:10px;font:700 17px/1.35 Poppins,sans-serif;}
  .fh.is-v2.hv-trip .hv-menu-in.is-grouped .hv-menu-group .hv-mcard[data-more]{margin-top:0;}
  .fh.is-v2.hv-trip .hv-menu-in.is-grouped .hv-menu-group .hv-mcard[data-more=phone]{grid-row:1 !important;grid-column:1 / 3 !important;}
  .fh.is-v2.hv-trip .hv-menu-in.is-grouped .hv-menu-group .hv-mcard[data-more=camcorder]{grid-row:1 !important;grid-column:3 / 5 !important;}
  .fh.is-v2.hv-trip .hv-menu-in.is-grouped .hv-menu-group .hv-mcard[data-more=house]{grid-row:1 !important;grid-column:5 / 7 !important;}
  .fh.is-v2.hv-trip .hv-menu-in.is-grouped .hv-menu-group .hv-mcard[data-more=doorbell]{grid-row:1 !important;grid-column:7 / 9 !important;}
  .fh.is-v2.hv-trip .hv-menu-in.is-grouped .hv-menu-group .hv-mcard[data-more=vhs]{grid-row:2 !important;grid-column:2 / 4 !important;}
  .fh.is-v2.hv-trip .hv-menu-in.is-grouped .hv-menu-group .hv-mcard[data-more=exorcism]{grid-row:2 !important;grid-column:4 / 6 !important;}
  .fh.is-v2.hv-trip .hv-menu-in.is-grouped .hv-menu-group .hv-mcard[data-more=pov]{grid-row:2 !important;grid-column:6 / 8 !important;}
  .fh.is-v2.hv-trip .hv-menu-in.is-grouped .hv-menu-group .hv-mcard[data-more] .hv-mcard-txt b{font-size:clamp(16px,1.55vw,23px);}
}
@media(prefers-reduced-motion:reduce){.fh.is-v2.hv-trip .hv-menu-in.is-grouped>.hv-menu-head h2{animation:none;}}
/* ───────── THE HOUSE AT DUSK (2026-12-29) — see HOUSE_STILL: the street is dry ground, the way in is the front door ───────── */
.fh.is-v2 .hv-hc-refl,.fh.is-v2 .hv-hc-ripple,.fh.is-v2 .hv-sh-cta,.fh.is-v2 .hv-sh-slide,.fh.is-v2 .hv-sh-arrow{display:none!important;}
.fh.is-v2 .hv-hc-fig::after{content:"";position:absolute;left:50%;bottom:-1.2%;width:74%;height:4.4%;translate:-50% 0;border-radius:50%;background:radial-gradient(closest-side,rgba(0,0,0,.5),rgba(0,0,0,.18) 60%,transparent);pointer-events:none;z-index:-1;}
.fh.is-v2 .hv-sh-go{left:34%!important;top:33%!important;width:30%!important;height:18%!important;}
.fh.is-v2 .hv-sh-lit{animation:none!important;--lit:radial-gradient(ellipse 17% 11% at 49% 43%,#000 55%,transparent 100%)!important;filter:brightness(1.35) saturate(1.15)!important;}
.fh.is-v2 .hv-sh-hint{display:flex;align-items:center;gap:7px;position:absolute;z-index:8;top:14px;right:12px;padding:6px 11px 6px 7px;border:0;border-radius:12px;background:rgba(14,22,18,.78);box-shadow:inset 0 0 0 1px rgba(255,236,190,.45);cursor:pointer;font-family:inherit;text-align:start;}
.fh.is-v2 .hv-sh-hint img{width:26px;height:26px;object-fit:contain;}
.fh.is-v2 .hv-sh-hint span{display:flex;flex-direction:column;align-items:flex-start;line-height:1.15;}
.fh.is-v2 .hv-sh-hint b{font-size:12px;font-weight:800;color:#fff;}
.fh.is-v2 .hv-sh-hint small{font-size:10.5px;font-weight:700;color:#FFE2A6;}
.fh.is-v2.hv-trip .hv-room-water{display:none!important;}
`;

/** v2's sheet, drawn inside the house (only when v2 is handed in) — and the two things v2 does to the page around it:
 *  `data-v2dock` on the house while the studio is on the screen (a phone's tab bar steps away then, and Start sits at
 *  the foot; the sheet says so, and it leaves with the sheet), and a 10 ms tick under a finger that picks a card, an
 *  actor or a monster (a phone only — a coarse pointer on a narrow screen; never on a desktop). */
export function Sheet() {
  const ref = useRef<HTMLStyleElement | null>(null);
  useEffect(() => {
    const root = ref.current?.closest<HTMLElement>(".fh");
    if (!root) return;
    const studio = root.querySelector(".fh-room");
    const io = studio && typeof IntersectionObserver !== "undefined" ? new IntersectionObserver((seen) => root.toggleAttribute("data-v2dock", !!seen[seen.length - 1]?.isIntersecting)) : null;
    if (studio) io?.observe(studio);
    const tick = (e: Event) => {
      if (!window.matchMedia?.("(pointer: coarse) and (max-width: 600px)").matches) return;
      const hit = (e.target as Element | null)?.closest?.(".fh-tell,.hv-slide,.fh-chip,.fh-shape,.fr-tray button");
      if (hit && typeof navigator !== "undefined") navigator.vibrate?.(10);
    };
    // (Surprise me: the new idea lands with a tiny crisp swap — only when the words really changed, never under less motion)
    const swap = (e: Event) => {
      if (!(e.target as Element | null)?.closest?.(".fh-surprise")) return;
      const box = root.querySelector<HTMLTextAreaElement>("#fr-idea");
      if (!box) return;
      const was = box.value;
      window.setTimeout(() => {
        if (box.value === was || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
        box.classList.remove("hv-swap");
        void box.offsetWidth;
        box.classList.add("hv-swap");
      }, 40);
    };
    root.addEventListener("click", tick);
    root.addEventListener("click", swap);
    return () => { io?.disconnect(); root.removeAttribute("data-v2dock"); root.removeEventListener("click", tick); root.removeEventListener("click", swap); };
  }, []);
  return <style ref={ref} dangerouslySetInnerHTML={{ __html: HALL_V2_CSS }} />;
}

/** What the house is handed (FilmHouse's `v2`): the pieces, and how it tells a stock actor. */
export type HallV2 = {
  Sheet: ComponentType;
  Feed: ComponentType<{ calm: boolean; seen: boolean }>;
  DoorStatic: ComponentType<{ calm: boolean; k: string }>;
  Turntable: typeof Turntable;
  CastFile: typeof CastFile;
  CastStage: typeof CastStage;
  HallCast: typeof HallCast;
  MoreWing: typeof MoreWing;
  ModeSwitch: typeof ModeSwitch;
  /** the slide room (the hall itself) and the trip down its slide into the menu */
  SlideHall: typeof SlideHall;
  SlideTrip: typeof SlideTrip;
  /** the templates on the page (a desktop) and the picture of the room they live in */
  TemplateComb: typeof TemplateComb;
  roomStill: string;
  /** THIS HOUSE'S shelf and step lines (lib/more-shelf.ts) — another house hands in its own: { ...HALL_V2, shelf } */
  shelf: MoreShelf;
  stockId: (spin?: Spin | null) => string | null;
  /** HOW IT'S TOLD, on a phone: each way's plain chip name, by its key */
  tellChip: Readonly<Record<string, string>>;
  /** what each way of telling is BEST FOR, and the line shown on its picture (the owner, 2026-12-15) */
  tellBest: Readonly<Record<string, string>>;
  tellCap: Readonly<Record<string, string>>;
  /** a ribbon for the cards that have none (the owner, 2026-12-15: "the others need corresponding highlights as Premium and Budget") */
  tellTag: Readonly<Record<string, string>>;
};
export const TELL_TAG: Readonly<Record<string, string>> = { still: "Best value", acted: "Premium" };
/** (the owner, 2026-12-15: "highlights for 'Best suitable when making X content' like acted would be best used for making Movies or Tv Shows…
 *  Maybe different color highlights on the cards") */
export const TELL_BEST: Readonly<Record<string, string>> = { still: "Best for story channels and quick posts", told: "Best for TikTok, Reels and YouTube stories", acted: "Best for movies and TV shows" };
/** the caption drawn ON the card's picture (in the page, so no crop can cut it) — "Available with or without captions" */
export const TELL_CAP: Readonly<Record<string, string>> = { still: "She was alone.", told: "Then came a knock." };
/** (the owner, 2026-12-10: "the big cards for video type are hard to understand… Needs simplified now": on a phone,
 *  three plain chips — the selected one's line and price said once, under them) */
export const TELL_CHIP: Readonly<Record<string, string>> = { still: "Narrated Pictures", told: "Narrated Video", acted: "Acted" }; // (the owner, 2026-12-15: "make sure Narrated Video, Narrated pictures is mentioned on first two cards")
export const HALL_V2: HallV2 = { Sheet, Feed, DoorStatic, Turntable, CastFile, CastStage, HallCast, MoreWing, ModeSwitch, SlideHall, SlideTrip, TemplateComb, roomStill: SLIDE.roomTall, shelf: MORE_HORROR, stockId: stockKitId, tellChip: TELL_CHIP, tellBest: TELL_BEST, tellCap: TELL_CAP, tellTag: TELL_TAG };

/** THE LINE UNDER START, v2's words (the owner, 2026-12-09: "VALENTINA & JAMAL vs. a monster we pick" → "Valentina &
 *  Jamal and a monster"): the people standing in the hall as they are named, then "and" the monster — no "vs", no "we
 *  pick", no "we cast … for you". `words` are the page's, translated. */
/** A name as a person writes it: one stored ALL IN CAPITALS is said in normal capitals ("THE GANVE" → "The Ganve");
 *  anything with a small letter in it is left exactly as it is. */
export function nameCase(s: string): string {
  const v = String(s || "").trim();
  if (/[a-z]/.test(v) || !/[A-Z]/.test(v)) return v;
  return v.toLowerCase().replace(/(^|[\s'’.-])(\p{L})/gu, (_m, a: string, b: string) => a + b.toUpperCase());
}
export function v2CastLine(o: { stars: ReadonlyArray<string>; monster?: string | null }, words: { open: string; and: (name: string) => string; andOpen: string }): string {
  const names = o.stars.map((s) => String(s || "").trim()).filter(Boolean);
  const people = names.length ? names.join(" & ") : words.open;
  if (o.monster === undefined) return people;
  const m = String(o.monster || "").trim();
  return `${people} ${m ? words.and(m) : words.andOpen}`;
}