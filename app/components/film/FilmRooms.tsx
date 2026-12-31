/* THE LOBBY AND THE ROOMS — the Movie Maker's front layer (lib/film-rooms.ts says what a room is and why).
 *
 * The owner, 2026-11-29, of the mock-up (public/_preview-hubs.html, variant A): "Run that mock up… Make it look
 * snazzy, sharp" and "horror's studio can run dark".
 *
 *   FilmLobby   "What are we making?" — one wide door per room (the first one taller): its picture on the right
 *               fading into the card, its name, one line, a round green arrow, "✦ Only on EasyMode" where it is.
 *   FilmRoom    the room behind a door: its picture and name; 1 What happens? (the idea, three starters);
 *               2 How it's told (an anime's drawing style, a camera); 3 Who's in it (a PREVIEW — the cast is picked
 *               in the builder, never here); ✦ Only in <room>; Start.
 *
 * NOTHING IS MADE OR SPENT HERE. This file draws and reports taps; the page (routes/web.film.tsx) owns the idea
 * (its own `topic`), the pick, and what Start does — the builder's own way in. It knows nothing of the route.
 *
 * THE LOOK IS ITS OWN (class prefix fr-, FILM_ROOMS_CSS): the light cream theme whatever the app's dark switch
 * says — and the dark deep-green one for a room that runs dark (`is-dark`: Horror's, Caught on Cam's). `framed`
 * is for a room (or the lobby) whose tone is not the page's around it: it stands as a panel of its own then.
 *
 * PHASE ONE (2026-11-29, the owner on his phone, of Horror's room — lib/film-rooms.ts → PHASE1_ROOMS): a room with
 * `phase1` does half the builder's work. Its tellings each say what a second comes to (`rates`); its "Who's in it" is
 * the CAST ITSELF — a slot each, tapped to swap who plays there (`casting`: the page's own cast state and its own
 * taps; this file still only draws and reports); a line above Start reads the choices back (`summary`); and the
 * cameras stand AFTER Start as what they are — another kind of film, with a maker of its own.
 *
 * PHASE ONE, THE FIVE (2026-11-30 — the owner: "Do all five ideas"; lib/film-rooms.ts says what each is). A phase-one
 * room reads top to bottom as ONE page: how it's told (each card three seconds of itself — `samples` — and what a second
 * comes to) → who's in it → what happens (the starters, and "Surprise me": `surprise`) → how long and what shape (the
 * builder's own Length slider, `length`; the builder's own three shapes, `shape`) → the choices read back → Start, which
 * says what the film as it stands comes to (`total`) → found footage. Every one of those is the PAGE'S: this file still
 * only draws and reports taps, and keeps nothing (a sample plays itself; that is all it does). A room that is not
 * phase one is drawn exactly as it was: what happens → how it's told → who's in it. */

import { useEffect, useRef, useState } from "react";
import type { CSSProperties, MouseEvent, ReactNode } from "react";
import type { FilmRoom as Room } from "../../lib/film-rooms";
// (the Length slider is the builder's own — the film kit's; the room hands it the builder's own props)
import { LengthSlider, type LengthSliderProps } from "./LengthSlider";
import { spinFrame, type Spin } from "../../lib/presenter-kits";
import { useFigureLife } from "./figure-life";

type T = (source: string, params?: Record<string, string | number>) => string;
/** One of the stock cast, with a turning figure. */
export type RoomFace = { id: string; name: string; spin: Spin };
/** One of the page's cast, as a phase-one room offers them: their portrait — and their turning figure where they have one. */
export type RoomPickFace = { id: string; name: string; img: string; spin?: Spin | null; /** which tab of the picker they stand under — "" or absent: the people (the page says it: soap-film-cast.ts → soapStarWorld) */ kind?: CastKind };
/** PHASE ONE's cast: the page's own cast state, as it stands, and its own taps (web.film.tsx — the Cast step's state,
 *  its roster, its "tap again" asking). Nothing is kept here but which slot's tray is open. */
export type RoomCasting = {
  /** a slot per place of this telling: who is in it, or null — nobody picked: we cast it (the story brings its own) */
  stars: ReadonlyArray<RoomPickFace | null>;
  /** who can be picked for a slot — the Cast step's own roster */
  roster: ReadonlyArray<RoomPickFace>;
  /** the film's monster, where this room's films have one: null = nobody picked: we cast the monster */
  monster?: { picked: RoomPickFace | null; roster: ReadonlyArray<RoomPickFace> } | null;
  /** the tap that is waiting for its second (it would start a written script over): a face's id, "" for "we cast
   *  it", "monster:<id>" / "monster:" in the monster's tray — or null */
  armed: string | null;
  /** the picker closed (Done, ✕, a tap outside): a tap waiting for its second is dropped, so the next one asks again — never a
   *  script thrown away by one tap, a while after its warning was closed (12-20) */
  disarm?: () => void;
  /** a slot takes a face (the same face again steps out) — or null: that place is ours to cast again */
  onStar: (slot: number, id: string | null) => void;
  onMonster: (id: string | null) => void;
  /** A HOUSE'S HALL ONLY (lib/film-rooms.ts → HALL_LIT, 2026-12-01): how many of the places are the LIT ones at the
   *  front — a place after them, with nobody picked for it, is a silhouette that says "Add someone" (and is simply left
   *  empty, not cast by us). Not given: every place is one we cast, as a plain room's are. */
  lit?: number;
  /** A HOUSE'S HALL ONLY — WHO WE CAST, STANDING IN THE LIT PLACES until the customer picks (lib/film-rooms.ts →
   *  hallStand, revolvePair): `stand[k]` is the one standing in lit place k while `stars[k]` is null — the film Start
   *  makes has them in it. `coming`: who steps in at the next turn (their picture is fetched ahead). `revolving`: the
   *  pair changes, one a turn (`onTurn`, the hall's own clock); `onHold`: the customer has touched the cast — it stops. */
  auto?: { stand: ReadonlyArray<RoomPickFace | null>; coming?: RoomPickFace | null; revolving: boolean; onTurn: () => void; onHold: () => void } | null;
  /** MAKING SOMEBODY NEW, from the picker (the Music Video's own "Create" and "Upload" — CastFaceRow): what the page
   *  wires them to. Not given: the picker offers only who is there. */
  maker?: CastMaker | null;
};

/** The picker's "Create" (describe somebody, the picture is made free) and "Upload" (a face of their own). */
export type CastMaker = {
  create?: { open: boolean; onToggle: () => void; desc: string; onDesc: (v: string) => void; onMake: () => void; busy: boolean; error?: string | null; placeholder: string; makeLabel: ReactNode } | null;
  upload?: { busy: boolean; onFile: (file?: File | null) => void } | null;
};
/** one face in CastFaceRow: who, whether they are the one picked, a small line under the name; `extra` — the page's
 *  own props on the tile (the Music Video's hold-for-their-card) */
export type CastFace = { key: string; img: string; name: string; on: boolean; note?: string; extra?: Record<string, unknown> };

/** THE CAST PICKER'S FACES — the Music Video's star picker, made one component (2026-12-10, the owner: "the cast picker
 *  from music video that has the create option also"), used by the Music Video and by a house's hall alike: "Auto-cast"
 *  (whoever the page casts), "Create" (describe somebody — free), "Upload" (a face), then the faces. `layout`: "strip" —
 *  the Music Video's swipe row; "grid" — every face on the screen at once, four across (a phone's sheet). The icons are
 *  the page's own (`icons`), so each page draws it in its own hand. */
export function CastFaceRow({ faces, onPick, auto, create, upload, layout = "strip", className = "", hint = null, icons, t }: {
  faces: ReadonlyArray<CastFace>;
  onPick: (f: CastFace) => void;
  auto?: { label: string; title: string; on: boolean; onPick: () => void } | null;
  create?: CastMaker["create"];
  upload?: CastMaker["upload"];
  layout?: "strip" | "grid";
  className?: string;
  /** a line between the faces and the maker (the Music Video's "Hold a face to see their card.") */
  hint?: ReactNode;
  icons: { auto: ReactNode; create: ReactNode; upload: ReactNode; check: ReactNode; spin: ReactNode };
  t: T;
}) {
  const file = useRef<HTMLInputElement | null>(null);
  return (
    <>
      {upload ? <input ref={file} type="file" accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp" hidden onChange={(e) => { upload.onFile(e.currentTarget.files?.[0]); e.currentTarget.value = ""; }} /> : null}
      <div className={`mm-artistpick${layout === "grid" ? " cfr-grid" : ""}${className ? ` ${className}` : ""}`}>
        {auto ? (
          <button type="button" className={`fs-rface mm-autoface${auto.on ? " on" : ""}`} onClick={auto.onPick} title={auto.title}>
            <span className="fs-rface-img mm-autoface-img" aria-hidden="true">{icons.auto}</span>
            {auto.on && <span className="fs-rface-chk" aria-hidden="true">{icons.check}</span>}
            <span className="fs-rface-name">{auto.label}</span>
          </button>
        ) : null}
        {create ? (
          <button type="button" className={`fs-rface mm-newface${create.open ? " on" : ""}`} onClick={create.onToggle} title={t("Create an avatar")}>
            <span className="fs-rface-img mm-newface-img" aria-hidden="true">{icons.create}</span>
            <span className="fs-rface-name">{t("Create")}</span>
          </button>
        ) : null}
        {upload ? (
          <button type="button" className="fs-rface mm-newface" onClick={() => file.current?.click()} title={t("Upload a face")}>
            <span className="fs-rface-img mm-newface-img" aria-hidden="true">{upload.busy ? icons.spin : icons.upload}</span>
            <span className="fs-rface-name">{upload.busy ? t("Adding…") : t("Upload")}</span>
          </button>
        ) : null}
        {faces.map((f) => (
          <button type="button" key={f.key} className={`fs-rface${f.on ? " on" : ""}`} title={f.name} aria-pressed={layout === "grid" ? f.on : undefined} onClick={() => onPick(f)} {...(f.extra || {})}>
            <span className="fs-rface-img" style={{ backgroundImage: `url(${f.img})` }} />
            {f.on && <span className="fs-rface-chk" aria-hidden="true">{icons.check}</span>}
            <span className="fs-rface-name">{f.name}</span>
            {f.note ? <small className="cfr-note">{f.note}</small> : null}
          </button>
        ))}
      </div>
      {hint}
      {create?.open ? (
        <div className="mm-propmaker">
          <input value={create.desc} onChange={(e) => create.onDesc(e.target.value)} maxLength={120} placeholder={create.placeholder}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); create.onMake(); } }} />
          <button type="button" onClick={create.onMake} disabled={!create.desc.trim() || create.busy}>{create.makeLabel}</button>
        </div>
      ) : null}
      {create?.error ? <p className="fs-err">{create.error}</p> : null}
    </>
  );
}
/** PHASE ONE — three seconds of a telling: the clip, and its poster (lib/film-rooms.ts → roomSamples). */
export type RoomSampleClip = { src: string; poster: string };
/** PHASE ONE — the shape: the builder's own options, its own pick, and its own "tap again" (`armed`: the shape a first
 *  tap is waiting on — it would draw a storyboard again — or null). */
export type RoomShape = { value: string; options: ReadonlyArray<{ key: string; name: string }>; armed: string | null; onPick: (key: string) => void };
/** the engines an acted film can be made on, each with what the length picked comes to on it */
export type RoomEngines = { value: string; options: ReadonlyArray<{ key: string; maker: string; res: string; blurb: string; tokens: number; best?: boolean }>; onPick: (key: string) => void };

/** A plain tap follows the page (no reload); a tap that asks for a new tab is the link it is. */
const plainTap = (e: MouseEvent) => !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0);
const roomImg = (r: Room, stillOf: (media: string) => string) => (r.media ? stillOf(r.media) : r.img || "");
const hide = (e: { currentTarget: HTMLImageElement }) => { e.currentTarget.style.visibility = "hidden"; };

export function FilmLobby({ rooms, ring, framed, away, stillOf, onOpen, dontKnow, t }: {
  rooms: ReadonlyArray<Room>;
  /** the door a link's way (?way=) rings */
  ring?: string | null;
  framed?: boolean;
  /** a builder is opening: the doors step back */
  away?: boolean;
  stillOf: (media: string) => string;
  onOpen: (key: string) => void;
  /** "DON'T KNOW" (lib/dont-know.ts — the owner, 2026-12-06: "a 'Don't Know' section, for people who don't know what …
   *  they want to do"): a card at the head of the doors — not a room — that flips through the houses' plates like
   *  changing channels, and opens the ideas page (the page's own way there). Not given: the lobby as it was. */
  dontKnow?: { pics: ReadonlyArray<string>; onOpen: () => void } | null;
  t: T;
}) {
  return (
    <div className={`fr fr-lobby${framed ? " is-framed" : ""}${away ? " is-away" : ""}`}>
      <header className="fr-head">
        <h1>{t("What are we making?")}</h1>
        <p>{t("Pick a room. Everything for it is inside.")}</p>
      </header>
      <nav className="fr-doors" aria-label={t("What are we making?")}>
        {dontKnow ? (
          <a href="/web/ideas" className="fr-door fr-dk" aria-label={`${t("Don't know?")} · ${t("We'll pitch you something")}`}
            onClick={(e) => { if (!plainTap(e)) return; e.preventDefault(); dontKnow.onOpen(); }}>
            <span className="fr-dk-pics" aria-hidden="true" style={{ ["--n" as string]: dontKnow.pics.length } as CSSProperties}>
              {dontKnow.pics.map((p, i) => <img key={p} src={p} alt="" loading={i < 2 ? "eager" : "lazy"} decoding="async" style={{ ["--i" as string]: i } as CSSProperties} onError={hide} />)}
              <i className="fr-dk-static" />
            </span>
            <i className="fr-door-bar" aria-hidden="true" />
            <span className="fr-door-t">
              <b>{t("Don't know?")}</b>
              <span className="fr-door-line">{t("We'll pitch you something")}</span>
            </span>
            <span className="fr-door-go" aria-hidden="true">›</span>
          </a>
        ) : null}
        {rooms.map((r, i) => (
          <a key={r.key} href={`/web/film?room=${r.key}`} data-room={r.key} className={`fr-door${i === 0 ? " is-first" : ""}${ring === r.key ? " is-ring" : ""}`}
            aria-label={[t(r.name), t(r.line), r.only ? t("Only on EasyMode") : ""].filter(Boolean).join(" · ")}
            onClick={(e) => { if (!plainTap(e)) return; e.preventDefault(); onOpen(r.key); }}>
            <img className="fr-door-pic" src={roomImg(r, stillOf)} alt="" loading={i < 3 ? "eager" : "lazy"} decoding="async" onError={hide} />
            <i className="fr-door-bar" aria-hidden="true" />
            <span className="fr-door-t">
              {r.only ? <span className="fr-pill"><span aria-hidden="true">✦</span> {t("Only on EasyMode")}</span> : null}
              <b>{t(r.name)}</b>
              <span className="fr-door-line">{t(r.line)}</span>
            </span>
            <span className="fr-door-go" aria-hidden="true">›</span>
          </a>
        ))}
      </nav>
    </div>
  );
}

/** One of the cast, full-body: faces you, drifts, turns round once on hover or tap (figure-life.ts). A viewer who
 *  asked for less motion sees them standing still. */
function RoomFigure({ spin, name, wait }: { spin: Spin; name: string; wait: number }) {
  const ref = useRef<HTMLImageElement | null>(null);
  useFigureLife(spin, ref, null, { start: 0, wait, calm: false });
  return <img ref={ref} src={spinFrame(spin, 0)} alt={name} draggable={false} decoding="async" onError={hide} />;
}

/** PHASE ONE — THREE SECONDS OF A TELLING, at the top of its card, over the card's own picture: the poster first (a
 *  poster that is not there is hidden, and the picture under it is what the card always showed), and the clip faded in
 *  once it is really playing. Muted, looping, inline; nothing is fetched until it plays (preload none), and it plays only
 *  while its card is on screen — where a browser cannot say what is on screen, only on the card that is picked. A viewer
 *  who asked for less motion gets the poster and no more. It is a picture, not a control: taps go to the card.
 *  (The poster is the <img> alone: a `poster` on the <video> would be fetched at once, card on screen or not, and never
 *  seen — the video is shown only once it is playing.) */
function RoomSample({ clip, on }: { clip: RoomSampleClip; on: boolean }) {
  const ref = useRef<HTMLVideoElement | null>(null);
  // (a browser that can say what is on screen: the card being picked or not changes nothing, so it is not restarted)
  const watches = typeof IntersectionObserver !== "undefined";
  useEffect(() => {
    const v = ref.current;
    if (!v || typeof window === "undefined" || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const run = (go: boolean) => {
      if (!go) { v.pause(); return; }
      v.muted = true;
      const p = v.play();
      if (p && typeof p.catch === "function") p.catch(() => { /* a browser that will not play it shows the poster */ });
    };
    if (!watches) { run(on); return () => v.pause(); }
    const io = new IntersectionObserver((seen) => run(!!seen[seen.length - 1]?.isIntersecting), { threshold: 0.35 });
    io.observe(v);
    return () => { io.disconnect(); v.pause(); };
  }, [clip.src, watches || on]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <img className="fr-sample-still" src={clip.poster} alt="" loading="lazy" decoding="async" onError={hide} />
      <video ref={ref} className="fr-sample" src={clip.src} muted loop playsInline preload="none" tabIndex={-1} aria-hidden="true" disablePictureInPicture
        onPlaying={(e) => e.currentTarget.classList.add("is-live")} onError={(e) => { e.currentTarget.style.display = "none"; }} />
    </>
  );
}

/** PHASE ONE'S CAST ROW: a slot per place — the one in it turning (their kit's figure; their portrait where they have
 *  none), or "We cast it for you" — and, in a room whose films have one, the monster's own row. A tap on a slot opens
 *  its tray under the row (RoomCastTray). Every tap is reported to the page; a tap that would start a written script
 *  over is asked for twice, the page's own way (`armed`).
 *  THE CAST RULE (2026-11-30 — the owner: "Cast it from your avatars or we cast it for you … same for monsters"): a
 *  place nobody is picked for is never "invented" in words — we cast it. What the engine does with it is unchanged. */
function RoomCastPick({ casting, t }: { casting: RoomCasting; t: T }) {
  const [open, setOpen] = useState<number | "monster" | null>(null);
  // (a closed tray asks again: its waiting tap is dropped — RoomCasting.disarm)
  useEffect(() => { if (open === null) casting.disarm?.(); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const { stars, monster } = casting;
  const cols = { ["--n" as string]: Math.min(3, Math.max(1, stars.length)) } as CSSProperties;
  return (
    <>
      <div className="fr-cast fr-slots" style={cols}>
        {stars.map((c, i) => (
          <button type="button" key={i} data-slot={i} className={`fr-fig fr-slot${open === i ? " on" : ""}${c ? "" : " is-open"}`} aria-expanded={open === i}
            aria-label={c ? t("{name} — tap to change", { name: c.name }) : t("Recommended — tap to change")} onClick={() => setOpen(open === i ? null : i)}>
            {c ? (<>
              {c.spin ? <span className="fr-fig-turn" aria-hidden="true">↻</span> : null}
              <span className={`fr-fig-pic${c.spin ? "" : " is-flat"}`}>
                {c.spin ? <RoomFigure spin={c.spin} name={c.name} wait={i * 900} /> : <img src={c.img} alt={c.name} decoding="async" onError={hide} />}
              </span>
              <b>{c.name}</b>
            </>) : (<>
              <span className="fr-fig-pic fr-slot-auto" aria-hidden="true"><i>✦</i></span>
              <b>{t("We cast it for you")}</b>
            </>)}
            <small>{t("Tap to change")}</small>
          </button>
        ))}
      </div>
      {monster ? (
        <button type="button" data-slot="monster" className={`fr-mon${open === "monster" ? " on" : ""}`} aria-expanded={open === "monster"} onClick={() => setOpen(open === "monster" ? null : "monster")}>
          <i className="fr-mon-pic" aria-hidden="true">{monster.picked ? <img src={monster.picked.img} alt="" decoding="async" onError={hide} /> : "✦"}</i>
          <span className="fr-mon-t"><small>{t("The monster")}</small><b>{monster.picked ? monster.picked.name : t("We pick one for you")}</b></span>
          <span className="fr-mon-go">{t("Tap to change")}</span>
        </button>
      ) : null}
      <RoomCastTray casting={casting} open={open} onClose={() => setOpen(null)} t={t} />
      <p className="fr-note fr-cast-note">{t("Cast it from your avatars, or we cast it for you.")}</p>
    </>
  );
}

/* THE PICKER'S TABS — PEOPLE · ANIMALS · FRUIT (2026-12-29 — the owner, opening the soap cast to films: "make sure the
 * character selection is still segregated (they are not mixed together in the pickers)"). A roster with soap actors on it
 * is shown ONE KIND AT A TIME: the people (and "We cast it for you", Create, Upload) under People, the animal-headed cast
 * under Animals, the food-headed under Fruit — the cast page's own three words. A roster of people only has no tabs. */
export type CastKind = "" | "animals" | "food";
export const castKindOf = (f: { kind?: CastKind } | null | undefined): CastKind => f?.kind || "";
const CAST_KINDS: readonly CastKind[] = ["", "animals", "food"];
export function castKindsOf(roster: ReadonlyArray<{ kind?: CastKind }>): CastKind[] {
  const has = new Set(roster.map(castKindOf));
  return has.has("animals") || has.has("food") ? CAST_KINDS.filter((k) => k === "" || has.has(k)) : [];
}
/** Which tab a slot's picker opens on: the one the member tapped for THIS slot, else the kind of whoever stands in it. */
export function castKindFor(kinds: readonly CastKind[], tapped: { slot: number; kind: CastKind } | null, slot: number, inSlot: { kind?: CastKind } | null | undefined): CastKind {
  const k = tapped && tapped.slot === slot ? tapped.kind : castKindOf(inSlot);
  return kinds.includes(k) ? k : "";
}
export function CastKindTabs({ kinds, kind, roster, onKind, t }: { kinds: readonly CastKind[]; kind: CastKind; roster: ReadonlyArray<{ kind?: CastKind }>; onKind: (k: CastKind) => void; t: T }) {
  if (!kinds.length) return null;
  return (
    <div className="cfr-kinds" role="tablist" aria-label={t("Kind of cast")}>
      {kinds.map((k) => (
        <button type="button" key={k || "people"} role="tab" aria-selected={k === kind} className={`cfr-kind${k === kind ? " on" : ""}`} onClick={() => onKind(k)}>
          {k === "animals" ? t("Animals") : k === "food" ? t("Fruit") : t("People")}<small>{roster.filter((f) => castKindOf(f) === k).length}</small>
        </button>
      ))}
    </div>
  );
}

/** A TAP ON SOMEBODY WHO IS ALREADY CAST IN ANOTHER PLACE SAYS SO (the owner, 2026-12-31: "if you try to put the same
 *  character into a different slot you can click on them but nothing happens (there needs to be at least something like
 *  'Daniel is already selected in slot x')"). Some such taps move them and some do nothing — it is the page's call —
 *  so the picker says where they stand whenever the tap changed nobody's place: `mark` before the tap; the note is
 *  dropped as soon as the places change, another place's picker opens, or a tap is waiting for its second. */
export function useAlreadyCast(stars: ReadonlyArray<RoomPickFace | null>, open: number | null, armed: string | null) {
  const [dup, setDup] = useState<{ id: string; slot: number } | null>(null);
  const sig = stars.map((s) => s?.id || "").join("|");
  useEffect(() => { setDup(null); }, [sig, open]);
  useEffect(() => { if (armed !== null) setDup(null); }, [armed]);
  const mark = (id: string, at: number) => { const where = stars.findIndex((s) => s?.id === id); setDup(where >= 0 && where !== at ? { id, slot: where } : null); };
  return { dup, mark };
}

/** THE CAST TRAY — who can stand in a slot, and the monsters: "We cast it for you" first, then the cast. It keeps
 *  nothing: which tray is open is its caller's (`open`: a slot's number, "monster", or null), and every tap is the
 *  page's (`casting`). ONE tray for the page: a phase-one room's cast row opens it, and so does a house's hall
 *  (HorrorHouse.tsx) — the people standing there are the picker. */
export function RoomCastTray({ casting, open, onClose, t }: { casting: RoomCasting; open: number | "monster" | null; onClose: () => void; t: T }) {
  const { stars, roster, monster, armed } = casting;
  const at = typeof open === "number" && open < stars.length ? open : null;
  const [tapped, setTapped] = useState<{ slot: number; kind: CastKind } | null>(null);
  const kinds = castKindsOf(roster);
  const kind = at !== null ? castKindFor(kinds, tapped, at, stars[at]) : "";
  const inSlot = at === null ? null : stars[at];
  // (a house's place behind the lit ones: nobody is cast there by us — it is added to, or left empty)
  const extra = at !== null && typeof casting.lit === "number" && at >= casting.lit;
  const already = useAlreadyCast(stars, at, armed);
  const dupFace = already.dup && armed === null ? roster.find((f) => f.id === already.dup!.id) || null : null;
  const face =(f: RoomPickFace, o: { on: boolean; arm: boolean; dup?: boolean; note?: string; tap: () => void }) => (
    <button type="button" key={f.id} data-face={f.id} data-dup={o.dup ? "" : undefined} className={`fr-face${o.on ? " on" : ""}${o.arm ? " is-arm" : ""}`} aria-pressed={o.on} onClick={o.tap}>
      <i className="fr-face-pic"><img src={f.img} alt="" loading="lazy" decoding="async" onError={hide} /></i>
      <b>{f.name}</b>
      {o.note ? <small>{o.note}</small> : null}
    </button>
  );
  const invent = (o: { on: boolean; arm: boolean; label: string; tap: () => void }) => (
    <button type="button" data-face="" className={`fr-face is-auto${o.on ? " on" : ""}${o.arm ? " is-arm" : ""}`} aria-pressed={o.on} onClick={o.tap}>
      <i className="fr-face-pic" aria-hidden="true">✦</i>
      <b>{o.label}</b>
    </button>
  );
  return (
    <>
      {at !== null ? (
        <div className="fr-tray" role="group" aria-label={t("Who's in it")}>
          <div className="fr-tray-h"><b>{inSlot ? t("Swap {name}", { name: inSlot.name }) : extra ? t("Add someone") : t("Pick who plays them")}</b><button type="button" className="fr-tray-x" onClick={onClose}>{t("Done")}</button></div>
          <CastKindTabs kinds={kinds} kind={kind} roster={roster} onKind={(k) => setTapped({ slot: at, kind: k })} t={t} />
          {dupFace ? <p className="fr-note fr-warn" data-dup="" role="status">{t("{name} is already cast, in spot {n}.", { name: dupFace.name, n: already.dup!.slot + 1 })} {t("Tap their spot to change that.")}</p> : null}
          <div className="fr-faces">
            {kind ? null : invent({ on: !inSlot, arm: !!inSlot && armed === inSlot.id, label: extra ? t("Leave it empty") : t("We cast it for you"), tap: () => casting.onStar(at, null) })}
            {roster.filter((f) => !kinds.length || castKindOf(f) === kind).map((f) => {
              const where = stars.findIndex((s) => s?.id === f.id);
              const told = !!dupFace && dupFace.id === f.id;
              return face(f, { on: where === at, arm: where !== at && armed === f.id, dup: told, note: where >= 0 && where !== at ? (told ? t("Already in spot {n}", { n: where + 1 }) : t("in the film")) : undefined, tap: () => { already.mark(f.id, at); casting.onStar(at, f.id); } });
            })}
          </div>
          {armed !== null && !armed.startsWith("monster:") ? <p className="fr-note fr-warn" role="status">{t("That starts your script over — tap it again to go ahead.")}</p> : null}
        </div>
      ) : null}
      {open === "monster" && monster ? (
        <div className="fr-tray is-mon" role="group" aria-label={t("The monster")}>
          {/* (in a customer's words — the owner, 2026-11-30, of "We cast the monster for you" beside the monsters' names:
              "doesn't make sense". The tray asks what its door asks, "Choose your monster"; its first tile is the other
              half of that sentence, "We pick one for you"; what the monster IS in the film is the small line under.) */}
          <div className="fr-tray-h"><b>{t("Choose your monster")}<small>{t("It never speaks — the story is about it.")}</small></b><button type="button" className="fr-tray-x" onClick={onClose}>{t("Done")}</button></div>
          <div className="fr-faces">
            {invent({ on: !monster.picked, arm: armed === "monster:", label: t("We pick one for you"), tap: () => casting.onMonster(null) })}
            {monster.roster.map((f) => face(f, { on: monster.picked?.id === f.id, arm: armed === `monster:${f.id}`, tap: () => casting.onMonster(f.id) }))}
          </div>
          {armed !== null && armed.startsWith("monster:") ? <p className="fr-note fr-warn" role="status">{t("That starts your script over — tap it again to go ahead.")}</p> : null}
        </div>
      ) : null}
    </>
  );
}

export function FilmRoom({ room, framed, away, topic, ideaMax, onTopic, pick, onPick, starters, cast, drawn, stillOf, onBack, onStart, onCamera, rates, ratesFree, samples, length, lengthNote, shape, total, surprise, casting, summary, t }: {
  room: Room;
  framed?: boolean;
  away?: boolean;
  /** the idea — the page's own, the very one the builder's box shows */
  topic: string;
  ideaMax: number;
  onTopic: (v: string) => void;
  /** the pick of step 2: an option's key, or (Caught on Cam) a camera's */
  pick: string | null;
  onPick: (key: string) => void;
  starters: ReadonlyArray<string>;
  cast: ReadonlyArray<RoomFace>;
  /** THE KIDS HALL with no stock cartoon to show (lib/film-rooms.ts → kidsHallFaces, KIDS_HALL_CAST): "Who's in it" shows
   *  no faces, and says the characters are drawn for them. Not given: as it was. */
  drawn?: boolean;
  stillOf: (media: string) => string;
  onBack: () => void;
  onStart: () => void;
  /** a camera's link is being followed: hand the idea over (the page's own handoff) */
  onCamera: () => void;
  /** PHASE ONE — what a second of each telling comes to, in tokens, by the option's key (the page's own estimate) */
  rates?: Readonly<Record<string, number>> | null;
  /** …and nothing is charged for a film today: the figures are said beside the page's own word for that */
  ratesFree?: boolean;
  /** PHASE ONE — three seconds of each telling, by the option's key; none for a card → its picture, as before */
  samples?: Readonly<Record<string, RoomSampleClip>> | null;
  /** PHASE ONE — how long: the builder's own Length slider on the builder's own length (its props, as the builder
   *  hands them to it); none → the step is not here, and the length is set in the builder as before */
  length?: Omit<LengthSliderProps, "t"> | null;
  /** …and the one line under it, when the page has one (a script is already written at this length) */
  lengthNote?: string;
  /** PHASE ONE — the shape: the builder's own three, on the builder's own pick */
  shape?: RoomShape | null;
  /** PHASE ONE — what the film as it stands comes to, said on Start ("≈ 115 tokens · 23 seconds") */
  total?: string;
  /** PHASE ONE — "Surprise me": the page fills the idea and deals a cast (`armed`: it would start a written script
   *  over, and is waiting for its second tap) */
  surprise?: { armed: boolean; onTap: () => void } | null;
  /** PHASE ONE — the cast, picked here (the page's own cast state); none → the look at the stock cast, as before */
  casting?: RoomCasting | null;
  /** PHASE ONE — the choices read back above Start ("Horror · Acted Film · 23 seconds · Mei & Omar") */
  summary?: string;
  t: T;
}) {
  const round = room.kind === "anime";
  const cams = room.kind === "cam";
  const phase1 = !!room.phase1;
  /** the cameras — found footage: each a link to its own maker */
  const camCards = () => (
    <div className="fr-only">
      {room.cameras.map((c) => (
        <a key={c.key} className="fr-ocard" href={c.href} data-cam={c.key} onClick={onCamera}>
          <i className="fr-pic"><img src={c.still} alt="" loading="lazy" decoding="async" onError={hide} /></i>
          <span className="fr-ocard-t"><b>{t(c.name)}</b><small>{t("Caught on Cam")}</small></span>
        </a>
      ))}
    </div>
  );
  const picks = cams
    ? room.cameras.map((c) => ({ key: c.key, name: c.name, short: "", tag: "", pic: c.still }))
    : room.options.map((op) => ({ key: op.key, name: op.name, short: op.short, tag: op.key === "told" ? op.tag || "" : "", pic: stillOf(op.media) }));
  const cols = { ["--n" as string]: Math.min(3, Math.max(1, picks.length)) } as CSSProperties;
  /* THE ORDER OF THE STEPS, and the number each one wears. A room: what happens → how it's told → who's in it — as it
     always was. A PHASE-ONE room leads with what is seen (the tellings, each playing three seconds of itself), then who
     is in it, then the idea, then how long and what shape; a step that is not there (no cast to show, no slider handed
     in) takes no number, so the ones that are count 1, 2, 3 … with no gap. */
  const hasCast = !cams && ((phase1 && !!casting) || cast.length > 0 || (!phase1 && !!drawn));
  const steps = (phase1 ? ["pick", "cast", "idea", "len"] : ["idea", "pick", "cast"]).filter((k) => (k === "pick" ? picks.length > 0 : k === "cast" ? hasCast : k === "len" ? !!length : true));
  const no = (k: string) => steps.indexOf(k) + 1;

  const ideaStep = (
      <section aria-labelledby="fr-h-idea">
        <h2 className="fr-h" id="fr-h-idea"><em aria-hidden="true">{no("idea")}</em> {t("What happens?")}</h2>
        <textarea id="fr-idea" className="fr-box" rows={3} value={topic} maxLength={ideaMax} aria-labelledby="fr-h-idea"
          placeholder={t("Describe your movie in a sentence…")} onChange={(e) => onTopic(e.target.value.replace(/[\r\n]+/g, " "))} />
        {starters.length || (phase1 && surprise) ? (
          <div className="fr-starters">
            {/* (PHASE ONE — "Surprise me", first in the row so it is never scrolled away: one of these starters, and a cast dealt) */}
            {phase1 && surprise ? <button type="button" data-surprise="" className={`fr-surprise${surprise.armed ? " is-arm" : ""}`} onClick={surprise.onTap}><span aria-hidden="true">✦</span> {t("Surprise me")}</button> : null}
            {starters.map((s) => <button type="button" key={s} onClick={() => onTopic(t(s))}>{t(s)}</button>)}
          </div>
        ) : null}
        {phase1 && surprise?.armed ? <p className="fr-note fr-warn" role="status">{t("That starts your script over — tap it again to go ahead.")}</p> : null}
      </section>
  );

  const pickStep = picks.length ? (
        <section aria-labelledby="fr-h-pick">
          <h2 className="fr-h" id="fr-h-pick"><em aria-hidden="true">{no("pick")}</em> {t(room.pick)}</h2>
          <div className={round ? "fr-styles" : `fr-rungs${picks.length === 1 ? " is-one" : ""}`} style={round ? undefined : cols} role="group" aria-labelledby="fr-h-pick">
            {picks.map((p) => {
              // (PHASE ONE — three seconds of this telling, over the card's own picture; no clip named → the picture, as before)
              const clip = phase1 && !round ? samples?.[p.key] : undefined;
              return (
              <button type="button" key={p.key} data-pick={p.key} className={`${round ? "fr-sty" : "fr-rung"}${pick === p.key ? " on" : ""}`} aria-pressed={pick === p.key} onClick={() => onPick(p.key)}>
                {p.tag ? <span className="fr-tag">{t(p.tag)}</span> : null}
                <i className={clip ? "fr-pic has-sample" : "fr-pic"}><img src={p.pic} alt="" loading="lazy" decoding="async" onError={hide} />{clip ? <RoomSample clip={clip} on={pick === p.key} /> : null}</i>
                <b>{t(p.name)}</b>
                {p.short ? <small>{t(p.short)}</small> : null}
                {phase1 && rates?.[p.key] ? <small className="fr-rate">{t("≈ {n} tokens / second", { n: String(rates[p.key]) })}</small> : null}
              </button>
              );
            })}
          </div>
          {/* (said ONCE: where the room's Length slider is on the page and says it beside its estimate, it is not said here too) */}
          {phase1 && ratesFree && !length?.free && rates && picks.some((p) => rates[p.key]) ? <p className="fr-note fr-free"><span aria-hidden="true">✦</span> {t("free while we finish films")}</p> : null}
        </section>
  ) : null;

  const castStep = !cams && phase1 && casting ? (
        <section aria-labelledby="fr-h-cast">
          <h2 className="fr-h" id="fr-h-cast"><em aria-hidden="true">{no("cast")}</em> {t("Who's in it")}</h2>
          <RoomCastPick casting={casting} t={t} />
        </section>
      ) : !cams && cast.length ? (
        <section aria-labelledby="fr-h-cast">
          <h2 className="fr-h" id="fr-h-cast"><em aria-hidden="true">{no("cast")}</em> {t("Who's in it")}</h2>
          <div className="fr-cast">
            {cast.slice(0, 3).map((c, i) => (
              <div className="fr-fig" key={c.id}>
                <span className="fr-fig-turn" aria-hidden="true">↻</span>
                <span className="fr-fig-pic"><RoomFigure spin={c.spin} name={c.name} wait={i * 900} /></span>
                <b>{c.name}</b>
              </div>
            ))}
          </div>
          <p className="fr-note">{t("You pick the cast in the next step.")}</p>
        </section>
      ) : !cams && !phase1 && drawn ? (
        /* (THE KIDS HALL with no stock cartoon for the telling picked: no faces at all — never a grown-up over a cartoon) */
        <section aria-labelledby="fr-h-cast">
          <h2 className="fr-h" id="fr-h-cast"><em aria-hidden="true">{no("cast")}</em> {t("Who's in it")}</h2>
          <p className="fr-note" data-drawn="">{t("We draw the characters for you.")}</p>
        </section>
      ) : null;

  /* PHASE ONE — HOW LONG, AND WHAT SHAPE: one block. The slider is the builder's own (the film kit's LengthSlider, on the
     builder's own stops and length — it says the length, the estimate and the render time itself); under it the builder's
     three shapes, a chip each. Both are the page's state: this draws them and reports the taps. */
  const lenStep = phase1 && length ? (
        <section aria-labelledby="fr-h-len">
          <h2 className="fr-h" id="fr-h-len"><em aria-hidden="true">{no("len")}</em> {t("How long?")}</h2>
          <LengthSlider {...length} t={t} />
          {lengthNote ? <p className="fr-note fr-len-note">{lengthNote}</p> : null}
          {shape ? (
            <div className="fr-shapes" role="group" aria-label={t("Shape")}>
              {shape.options.map((s) => (
                <button type="button" key={s.key} data-shape={s.key} className={`fr-chip${shape.value === s.key ? " on" : ""}${shape.armed === s.key ? " is-arm" : ""}`} aria-pressed={shape.value === s.key} onClick={() => shape.onPick(s.key)}>
                  <i className={`fr-chip-ico s${s.key.replace(":", "x")}`} aria-hidden="true" />
                  <b>{t(s.name)}</b>
                </button>
              ))}
            </div>
          ) : null}
          {shape?.armed ? <p className="fr-note fr-warn" role="status">{t("A new shape draws every scene again, and your scene edits start over.")}</p> : null}
        </section>
  ) : null;

  return (
    <div id="fr-room" className={`fr fr-room${room.dark ? " is-dark" : ""}${framed ? " is-framed" : ""}${away ? " is-away" : ""}`} data-room={room.key}>
      <div className="fr-hero">
        <img src={roomImg(room, stillOf)} alt="" decoding="async" onError={hide} />
        <a className="fr-back" href="/web/film" onClick={(e) => { if (!plainTap(e)) return; e.preventDefault(); onBack(); }}><span aria-hidden="true">‹</span> {t("Movies")}</a>
        <div className="fr-hero-t">
          {room.only ? <span className="fr-pill"><span aria-hidden="true">✦</span> {t("Only on EasyMode")}</span> : null}
          <h1>{t(room.name)}</h1>
          <p>{t(room.line)}</p>
        </div>
      </div>

      {phase1 ? <>{pickStep}{castStep}{ideaStep}{lenStep}</> : <>{ideaStep}{pickStep}{castStep}</>}

      {!cams && !phase1 && room.cameras.length ? (
        <section aria-labelledby="fr-h-only">
          <h2 className="fr-h" id="fr-h-only"><em aria-hidden="true">✦</em> {t("Only in {room}", { room: t(room.name) })}</h2>
          {camCards()}
        </section>
      ) : null}

      {phase1 && summary ? <p className="fr-sum" id="fr-sum">{summary}</p> : null}
      {/* (PHASE ONE: Start says what the film as it stands comes to — the page's own figure, the slider's above — and still
          says that pressing it spends nothing) */}
      <button type="button" className="fr-start" data-total={phase1 && total ? "" : undefined} aria-describedby={phase1 && summary ? "fr-sum" : undefined} onClick={onStart}>{t("Start")} <span aria-hidden="true">▶</span>{phase1 && total ? <> <small className="fr-total">{total}</small></> : null} <small>{t("nothing is spent yet")}</small></button>

      {/* (PHASE ONE: the cameras are not a step of THIS film — they are another kind of horror film, found footage, with
          a maker of its own. So they stand after Start, quieter, and say that a tap leaves the room.) */}
      {!cams && phase1 && room.cameras.length ? (
        <section className="fr-alt" aria-labelledby="fr-h-alt">
          <h2 className="fr-h fr-h-alt" id="fr-h-alt">{t("Or film it as found footage")}</h2>
          <p className="fr-note fr-alt-line">{t("Looks caught on a real camera. Opens its own maker.")}</p>
          {camCards()}
        </section>
      ) : null}
    </div>
  );
}

export const FILM_ROOMS_CSS = `
/* ---- THE LOBBY AND THE ROOMS (components/film/FilmRooms.tsx) — the mock-up's look, its own palette ---- */
.fr{--fr-page:#F3F0E4;--fr-page-rgb:243,240,228;--fr-card:#FBF8EE;--fr-card-rgb:251,248,238;--fr-pop:#fff;--fr-line:#E4DFCF;--fr-ink:#14201A;--fr-dim:#55605A;--fr-mute:#8A938B;--fr-green:#0C7A46;--fr-accent:#0C7A46;--fr-mint:#EAF6EF;--fr-gold:#F3D98C;--fr-goldink:#7A5A12;--fr-floor:#DCEFE4;--fr-shadow:rgba(20,32,26,.45);
  box-sizing:border-box;max-width:1080px;margin:0 auto;color:var(--fr-ink);font-family:Poppins,system-ui,sans-serif;text-align:start;animation:frin .32s ease both;}
.fr.is-dark{--fr-page:#0A1C13;--fr-page-rgb:10,28,19;--fr-card:#102A1D;--fr-card-rgb:16,42,29;--fr-pop:#16382A;--fr-line:#24503A;--fr-ink:#F0EBDD;--fr-dim:#B7C1B5;--fr-mute:#7F8E84;--fr-accent:#E7C879;--fr-mint:rgba(231,200,121,.13);--fr-gold:#E7C879;--fr-goldink:#33260A;--fr-floor:#1C4732;--fr-shadow:rgba(0,0,0,.7);}
.fr *,.fr *::before,.fr *::after{box-sizing:border-box;}
.fr.is-framed,.fr.fr-room{background:var(--fr-page);}
.fr.is-framed{border-radius:22px;box-shadow:0 0 0 1px var(--fr-line),0 26px 50px -34px rgba(0,0,0,.6);}
.fr.fr-lobby.is-framed{padding:6px 14px 18px;}
.fr.fr-room{border-radius:22px;overflow:hidden;padding-bottom:18px;scroll-margin-top:84px;}
.fr.is-away{opacity:0;transform:scale(.985);transition:opacity .3s ease,transform .3s ease;pointer-events:none;}
@keyframes frin{from{opacity:0;transform:translateY(10px);}}
.fr h1,.fr h2{margin:0;}
/* (every paragraph of the room's — but not one of the film kit's inside it: the Length slider's own line keeps the kit's margin) */
.fr p:where(:not([class^="fk-"])){margin:0;}
.fr img{display:block;width:100%;height:100%;object-fit:cover;}
.fr .fr-pill{display:inline-block;font-size:10px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;line-height:1.3;padding:3px 9px;border-radius:99px;background:var(--fr-gold);color:var(--fr-goldink);white-space:nowrap;}
.fr a:focus-visible,.fr button:focus-visible,.fr textarea:focus-visible{outline:3px solid var(--fr-accent);outline-offset:3px;}

/* the lobby: the heading, the doors */
.fr .fr-head{padding:10px 0 14px;}
.fr .fr-head h1{font-size:30px;font-weight:800;letter-spacing:-.02em;line-height:1.02;color:var(--fr-ink);}
.fr .fr-head p{color:var(--fr-dim);font-size:13px;margin-top:5px;}
.fr .fr-doors{display:flex;flex-direction:column;gap:10px;}
.fr .fr-door{position:relative;display:block;height:104px;border-radius:18px;overflow:hidden;background:var(--fr-card);color:var(--fr-ink);text-decoration:none;box-shadow:0 0 0 1px var(--fr-line),0 10px 22px -16px var(--fr-shadow);transition:transform .18s ease,box-shadow .18s ease;-webkit-tap-highlight-color:transparent;}
.fr .fr-door-pic{position:absolute;inset-inline-end:0;top:0;width:58%;height:100%;transition:transform .5s ease;}
.fr .fr-door::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,var(--fr-card) 40%,rgba(var(--fr-card-rgb),.85) 50%,rgba(var(--fr-card-rgb),0) 72%);}
[dir="rtl"] .fr .fr-door::after{background:linear-gradient(270deg,var(--fr-card) 40%,rgba(var(--fr-card-rgb),.85) 50%,rgba(var(--fr-card-rgb),0) 72%);}
.fr .fr-door-t{position:absolute;z-index:2;inset-inline-start:18px;top:50%;transform:translateY(-50%);max-width:54%;display:flex;flex-direction:column;align-items:flex-start;}
.fr .fr-door-t .fr-pill{margin-bottom:5px;}
.fr .fr-door-t b{font-weight:800;font-size:21px;letter-spacing:-.01em;line-height:1.05;}
.fr .fr-door-line{font-size:12px;color:var(--fr-dim);margin-top:3px;line-height:1.3;}
.fr .fr-door-bar{position:absolute;z-index:2;inset-inline-start:0;top:0;bottom:0;width:5px;background:var(--fr-green);}
.fr .fr-door-go{position:absolute;z-index:2;inset-inline-end:12px;bottom:10px;width:30px;height:30px;border-radius:50%;background:var(--fr-green);color:#fff;display:grid;place-items:center;font-size:17px;font-weight:700;line-height:1;padding-bottom:2px;box-shadow:0 6px 14px -6px var(--fr-green);transition:transform .18s ease;}
[dir="rtl"] .fr .fr-door-go{transform:scaleX(-1);}
.fr .fr-door.is-first{height:176px;}
.fr .fr-door.is-first .fr-door-pic{width:100%;}
.fr .fr-door.is-first::after,[dir="rtl"] .fr .fr-door.is-first::after{background:linear-gradient(0deg,var(--fr-card) 26%,rgba(var(--fr-card-rgb),.7) 44%,rgba(var(--fr-card-rgb),0) 66%);}
.fr .fr-door.is-first .fr-door-t{top:auto;bottom:12px;transform:none;max-width:80%;}
.fr .fr-door.is-first .fr-door-t b{font-size:28px;}
.fr .fr-door.is-ring{box-shadow:0 0 0 3px var(--fr-green),0 14px 28px -16px var(--fr-green);}
@media(hover:hover){
  .fr .fr-door:hover{transform:translateY(-2px);box-shadow:0 0 0 1px var(--fr-green),0 18px 30px -18px var(--fr-shadow);}
  .fr .fr-door:hover .fr-door-pic{transform:scale(1.04);}
  .fr .fr-door:hover .fr-door-go{transform:translateX(3px);}
  [dir="rtl"] .fr .fr-door:hover .fr-door-go{transform:scaleX(-1) translateX(3px);}
}
.fr .fr-door:active{transform:scale(.99);}
@media(min-width:760px){
  .fr .fr-head h1{font-size:40px;}
  .fr .fr-head p{font-size:15px;}
  .fr .fr-doors{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;}
  .fr .fr-door{height:132px;}
  .fr .fr-door.is-first{grid-column:1 / -1;height:260px;}
  .fr .fr-door.is-first .fr-door-t b{font-size:40px;}
  .fr .fr-door.is-first .fr-door-t{inset-inline-start:26px;bottom:20px;}
  .fr .fr-door.is-first::after,[dir="rtl"] .fr .fr-door.is-first::after{background:linear-gradient(0deg,var(--fr-card) 12%,rgba(var(--fr-card-rgb),.7) 32%,rgba(var(--fr-card-rgb),0) 60%);}
}
/* "DON'T KNOW" at the head of the doors (an operator's, behind DONT_KNOW): the Movie Maker's own dark green with a gold
   edge, among the cream doors — and on its right the houses' plates, one after another every 1.5 seconds with a blink of
   static between, like flipping channels (the first stands under them all; under less motion it is the one picture) */
.fr .fr-door.fr-dk{height:112px;background:#0A1C13;color:#F4F1E6;box-shadow:0 0 0 1px rgba(231,200,121,.55),0 12px 26px -16px rgba(10,28,19,.85);}
.fr .fr-door.fr-dk::after{background:linear-gradient(90deg,#0A1C13 36%,rgba(10,28,19,.8) 52%,rgba(10,28,19,0) 78%);}
[dir="rtl"] .fr .fr-door.fr-dk::after{background:linear-gradient(270deg,#0A1C13 36%,rgba(10,28,19,.8) 52%,rgba(10,28,19,0) 78%);}
.fr .fr-dk-pics{position:absolute;inset-inline-end:0;top:0;width:60%;height:100%;overflow:hidden;}
.fr .fr-dk-pics img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 38%;opacity:0;animation:frDkFlip 15s steps(1) infinite;animation-delay:calc(var(--i) * 1.5s);}
.fr .fr-dk-pics img:first-child{opacity:1;animation:none;}
.fr .fr-dk-static{position:absolute;inset:0;z-index:1;opacity:0;background:repeating-linear-gradient(0deg,rgba(244,241,230,.22) 0 1px,transparent 1px 3px),linear-gradient(90deg,rgba(231,200,121,.18),rgba(12,122,70,.18));animation:frDkStatic 1.5s linear infinite;}
.fr .fr-dk .fr-door-bar{background:#E7C879;}
.fr .fr-dk .fr-door-t b{color:#F3D98C;text-shadow:0 0 16px rgba(231,200,121,.45);}
.fr .fr-dk .fr-door-line{color:#D8CFBA;}
.fr .fr-dk .fr-door-go{background:#E7C879;color:#14201A;box-shadow:0 6px 14px -6px rgba(231,200,121,.9);}
@keyframes frDkFlip{0%{opacity:1}10%{opacity:0}100%{opacity:0}}
@keyframes frDkStatic{0%{opacity:.6}7%{opacity:.15}12%{opacity:0}100%{opacity:0}}
@media(min-width:760px){
  .fr .fr-door.fr-dk{grid-column:1 / -1;height:132px;}
  .fr .fr-dk .fr-door-t b{font-size:28px;}
  .fr .fr-dk-pics{width:56%;}
}

/* the room */
.fr .fr-hero{position:relative;height:270px;overflow:hidden;}
.fr .fr-hero::after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,var(--fr-page) 3%,rgba(var(--fr-page-rgb),.55) 26%,rgba(var(--fr-page-rgb),0) 55%);}
.fr .fr-back{position:absolute;z-index:3;top:12px;inset-inline-start:12px;display:inline-flex;align-items:center;gap:5px;min-height:44px;padding:0 16px 0 12px;border-radius:99px;background:rgba(10,20,15,.5);border:1px solid rgba(255,255,255,.2);color:#fff;font-size:13px;font-weight:600;text-decoration:none;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);}
.fr .fr-back span{font-size:17px;line-height:1;margin-top:-2px;}
[dir="rtl"] .fr .fr-back span{transform:scaleX(-1);}
.fr .fr-hero-t{position:absolute;z-index:3;inset-inline:16px;bottom:4px;}
.fr .fr-hero-t .fr-pill{margin-bottom:6px;}
.fr .fr-hero-t h1{font-size:44px;font-weight:800;letter-spacing:-.02em;line-height:1.02;color:var(--fr-ink);}
.fr .fr-hero-t p{font-size:14px;color:var(--fr-dim);font-weight:500;margin-top:2px;}
.fr.fr-room>section{padding:18px 16px 0;}
.fr .fr-h{font-size:12px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--fr-dim);margin-bottom:10px;display:flex;align-items:center;gap:8px;line-height:1.3;}
.fr .fr-h em{font-style:normal;flex:none;width:20px;height:20px;border-radius:50%;background:var(--fr-green);color:#fff;display:grid;place-items:center;font-size:11px;letter-spacing:0;}
.fr .fr-box{display:block;width:100%;min-height:84px;resize:vertical;border:0;background:var(--fr-card);box-shadow:0 0 0 1px var(--fr-line);border-radius:16px;padding:14px;font:inherit;font-size:16px;line-height:1.45;color:var(--fr-ink);}
.fr .fr-box::placeholder{color:var(--fr-mute);opacity:1;}
.fr .fr-box:focus{outline:none;box-shadow:0 0 0 2px var(--fr-accent);}
.fr .fr-starters{display:flex;gap:8px;overflow-x:auto;margin:10px -16px 0;padding:2px 16px 4px;scrollbar-width:none;-webkit-overflow-scrolling:touch;}
.fr .fr-starters::-webkit-scrollbar{display:none;}
.fr .fr-starters button{flex:0 0 auto;max-width:min(78vw,340px);min-height:44px;border:0;cursor:pointer;font:inherit;font-size:12px;font-weight:500;line-height:1.35;text-align:start;padding:8px 13px;border-radius:16px;background:var(--fr-mint);color:var(--fr-accent);}
.fr .fr-rungs{display:grid;grid-template-columns:repeat(var(--n,3),minmax(0,1fr));gap:8px;padding-top:8px;}
.fr .fr-rungs.is-one{grid-template-columns:minmax(0,220px);}
.fr .fr-rung{position:relative;display:block;min-height:44px;border:0;cursor:pointer;font:inherit;color:var(--fr-ink);background:var(--fr-card);box-shadow:0 0 0 1px var(--fr-line);border-radius:14px;padding:10px 8px;text-align:center;transition:box-shadow .16s ease,background .16s ease,transform .16s ease;}
.fr .fr-rung.on{box-shadow:0 0 0 2px var(--fr-accent),0 10px 22px -14px var(--fr-accent);background:var(--fr-pop);}
.fr .fr-rung:active,.fr .fr-sty:active{transform:scale(.98);}
.fr .fr-rung .fr-pic{display:block;height:62px;border-radius:9px;overflow:hidden;margin-bottom:8px;}
.fr .fr-rung b{display:block;font-size:12.5px;font-weight:700;line-height:1.15;}
.fr .fr-rung small{display:block;font-size:10.5px;color:var(--fr-dim);margin-top:3px;line-height:1.2;}
.fr .fr-tag{position:absolute;z-index:1;top:-8px;left:50%;transform:translateX(-50%);font-size:9px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;background:var(--fr-gold);color:var(--fr-goldink);padding:2px 7px;border-radius:99px;white-space:nowrap;}
.fr .fr-styles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;}
.fr .fr-sty{display:block;min-height:44px;border:0;background:none;cursor:pointer;font:inherit;color:var(--fr-ink);padding:2px;text-align:center;font-size:11px;font-weight:600;line-height:1.2;transition:transform .16s ease;}
.fr .fr-sty .fr-pic{display:block;aspect-ratio:1;border-radius:50%;overflow:hidden;margin-bottom:5px;box-shadow:0 0 0 2px var(--fr-line);}
.fr .fr-sty.on .fr-pic{box-shadow:0 0 0 3px var(--fr-accent);}
.fr .fr-sty b{font-weight:600;}
.fr .fr-sty small{display:none;}
.fr .fr-cast{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;}
.fr .fr-fig{position:relative;background:radial-gradient(80% 60% at 50% 88%,var(--fr-floor) 0%,var(--fr-card) 70%);box-shadow:0 0 0 1px var(--fr-line);border-radius:14px;padding:6px 4px 8px;text-align:center;}
.fr .fr-fig-pic{display:grid;place-items:end center;height:150px;}
.fr .fr-fig-pic img{transform-origin:50% 100%;transition:scale .25s ease;}@media(hover:hover){.fr .fr-fig:hover .fr-fig-pic img{scale:1.05;}}
.fr .fr-fig-pic img{height:150px;width:auto;max-width:100%;object-fit:contain;}
.fr .fr-fig b{font-size:12px;font-weight:700;}
.fr .fr-fig-turn{position:absolute;top:7px;inset-inline-end:8px;font-size:11px;color:var(--fr-accent);}
.fr .fr-note{margin-top:8px;font-size:12px;color:var(--fr-dim);}
.fr .fr-only{display:flex;gap:10px;overflow-x:auto;margin:0 -16px;padding:2px 16px 4px;scrollbar-width:none;}
.fr .fr-only::-webkit-scrollbar{display:none;}
.fr .fr-ocard{flex:0 0 138px;display:block;border-radius:14px;overflow:hidden;background:var(--fr-card);box-shadow:0 0 0 1px var(--fr-line);color:var(--fr-ink);text-decoration:none;}
.fr .fr-ocard .fr-pic{display:block;height:92px;}
.fr .fr-ocard-t{display:block;padding:8px 10px 10px;}
.fr .fr-ocard b{font-size:12.5px;display:block;font-weight:700;}
.fr .fr-ocard small{display:block;font-size:10.5px;line-height:1.25;color:var(--fr-dim);}
.fr .fr-start{display:flex;align-items:center;justify-content:center;gap:10px;width:calc(100% - 32px);margin:22px 16px 0;min-height:56px;border:0;cursor:pointer;border-radius:16px;background:var(--fr-green);color:#fff;font:inherit;font-weight:700;font-size:17px;box-shadow:0 14px 26px -14px var(--fr-green);transition:transform .16s ease,filter .16s ease;}
.fr .fr-start small{font-weight:500;opacity:.9;font-size:12px;}
.fr .fr-start:active{transform:scale(.985);}
@media(hover:hover){.fr .fr-start:hover{filter:brightness(1.07);}.fr .fr-rung:hover{box-shadow:0 0 0 2px var(--fr-accent);}}

/* PHASE ONE (a room with phase1): what a second of each telling comes to; the cast, a slot each, and its tray; the
   choices read back above Start; found footage after it, quieter */
.fr .fr-rung .fr-rate{margin-top:7px;padding-top:6px;border-top:1px dashed var(--fr-line);font-size:10.5px;font-weight:700;line-height:1.25;color:var(--fr-accent);}
.fr .fr-free{margin-top:9px;font-size:11.5px;}
.fr .fr-free span{color:var(--fr-accent);}
.fr .fr-slots{grid-template-columns:repeat(var(--n,3),minmax(0,1fr));}
.fr .fr-slot{display:block;width:100%;min-height:44px;border:0;cursor:pointer;font:inherit;color:var(--fr-ink);transition:box-shadow .16s ease,transform .16s ease;-webkit-tap-highlight-color:transparent;}
.fr .fr-slot.on{box-shadow:0 0 0 2px var(--fr-accent),0 12px 22px -16px var(--fr-accent);}
.fr .fr-slot:active,.fr .fr-mon:active,.fr .fr-face:active{transform:scale(.98);}
.fr .fr-slot b{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.fr .fr-slot small{display:block;margin-top:1px;font-size:10px;font-weight:600;color:var(--fr-accent);}
.fr .fr-fig-pic.is-flat{place-items:center;}
.fr .fr-fig-pic.is-flat img{width:min(100%,132px);height:132px;object-fit:cover;object-position:center top;border-radius:12px;}
.fr .fr-slot-auto{place-items:center;}
.fr .fr-slot-auto i{display:grid;place-items:center;width:64px;height:64px;border-radius:50%;border:2px dashed var(--fr-accent);color:var(--fr-accent);font-style:normal;font-size:24px;}
.fr .fr-mon{display:flex;align-items:center;gap:12px;width:100%;min-height:64px;margin-top:8px;padding:8px 12px;border:0;cursor:pointer;font:inherit;text-align:start;color:var(--fr-ink);background:var(--fr-card);box-shadow:0 0 0 1px var(--fr-line);border-radius:14px;transition:box-shadow .16s ease,transform .16s ease;}
.fr .fr-mon.on{box-shadow:0 0 0 2px #C0392B,0 12px 22px -16px #C0392B;}
.fr .fr-mon-pic{flex:none;display:grid;place-items:center;width:48px;height:48px;border-radius:12px;overflow:hidden;background:radial-gradient(circle at 50% 38%,#3A2220,#120B0A 72%);color:#E9A79C;font-style:normal;font-size:19px;}
.fr .fr-mon-t{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px;}
.fr .fr-mon-t small{font-size:10px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--fr-dim);}
.fr .fr-mon-t b{font-size:14px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.fr .fr-mon-go{flex:none;font-size:10.5px;font-weight:600;color:var(--fr-accent);}
.fr .fr-tray{margin-top:10px;padding:8px 12px 12px;background:var(--fr-pop);box-shadow:0 0 0 1px var(--fr-line),0 18px 30px -22px var(--fr-shadow);border-radius:16px;animation:frin .22s ease both;}
.fr .fr-tray-h{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:4px;}
.fr .fr-tray-h b{min-width:0;font-size:13px;font-weight:700;line-height:1.3;}
.fr .fr-tray-h b small{display:block;margin-top:1px;font-size:11px;font-weight:500;color:var(--fr-dim);}
.fr .fr-tray-x{flex:none;min-height:44px;min-width:64px;padding:0 16px;border:0;border-radius:99px;cursor:pointer;font:inherit;font-size:12.5px;font-weight:700;background:var(--fr-mint);color:var(--fr-accent);}
.fr .cfr-kinds{display:flex;gap:4px;margin:0 0 8px;padding:3px;border-radius:99px;background:rgba(var(--fr-card-rgb),.9);box-shadow:inset 0 0 0 1px var(--fr-line);}
.fr .cfr-kind{flex:1 1 0;min-width:0;min-height:40px;display:inline-flex;align-items:center;justify-content:center;gap:6px;margin:0;padding:0 8px;border:0;border-radius:99px;background:transparent;color:var(--fr-dim);font:700 13px/1 Poppins,system-ui,sans-serif;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:background .15s ease,color .15s ease;}
.fr .cfr-kind small{font-size:10.5px;font-weight:700;opacity:.7;}
.fr .cfr-kind.on{background:var(--fr-accent);color:var(--fr-page);}
.fr .cfr-kind.on small{opacity:.85;}
@media(hover:hover){.fr .cfr-kind:not(.on):hover{color:var(--fr-ink);}}
@media(prefers-reduced-motion:reduce){.fr .cfr-kind{transition:none;}}
.fr .fr-faces{display:flex;gap:8px;overflow-x:auto;margin:0 -12px;padding:4px 12px 6px;scrollbar-width:none;-webkit-overflow-scrolling:touch;}
.fr .fr-faces::-webkit-scrollbar{display:none;}
.fr .fr-face{flex:0 0 78px;min-height:44px;padding:5px 5px 7px;border:0;cursor:pointer;font:inherit;text-align:center;color:var(--fr-ink);background:var(--fr-card);box-shadow:0 0 0 1px var(--fr-line);border-radius:12px;transition:box-shadow .16s ease,transform .16s ease;}
.fr .fr-face.on{box-shadow:0 0 0 2px var(--fr-accent),0 10px 18px -12px var(--fr-accent);}
.fr .fr-tray.is-mon .fr-face.on{box-shadow:0 0 0 2px #C0392B,0 10px 18px -12px #C0392B;}
.fr .fr-face.is-arm,.fr .fr-tray.is-mon .fr-face.is-arm{box-shadow:0 0 0 2px #D9A53A;}
.fr .fr-face-pic{display:grid;place-items:center;aspect-ratio:1;border-radius:9px;overflow:hidden;background:var(--fr-mint);color:var(--fr-accent);font-style:normal;font-size:20px;}
.fr .fr-tray.is-mon .fr-face.is-auto .fr-face-pic{background:radial-gradient(circle at 50% 38%,#3A2220,#120B0A 72%);color:#E9A79C;}
.fr .fr-face b{display:block;margin-top:5px;font-size:10.5px;font-weight:700;line-height:1.15;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.fr .fr-face small{display:block;margin-top:1px;font-size:9.5px;color:var(--fr-dim);}
/* ("We cast it for you" / "We pick one for you" are sentences, not names: they take the lines they need) */
.fr .fr-face.is-auto{flex-basis:94px;}
.fr .fr-face.is-auto b,.fr .fr-slot.is-open b{white-space:normal;overflow:visible;text-overflow:clip;}
/* (somebody tapped who is already cast in another place: their tile nudges once, and its line says where) */
.fr .fr-face[data-dup],.fr .fs-rface[data-dup]{animation:fr-dup .45s ease;}
.fr .fr-tray .fr-face[data-dup] small,.fr .fr-tray .fs-rface[data-dup] .cfr-note{display:inline-block;max-width:100%;margin-top:2px;padding:1px 5px;border-radius:6px;background:var(--fr-gold);color:var(--fr-goldink);font-weight:700;line-height:1.25;white-space:normal;overflow:visible;text-overflow:clip;}
@keyframes fr-dup{0%,100%{transform:translateX(0)}25%{transform:translateX(-4px)}60%{transform:translateX(4px)}}
@media(prefers-reduced-motion:reduce){.fr .fr-face[data-dup],.fr .fs-rface[data-dup]{animation:none;}}
.fr .fr-warn{display:inline-block;margin-top:8px;padding:6px 10px;border-radius:10px;background:var(--fr-gold);color:var(--fr-goldink);font-weight:600;}
.fr .fr-sum{margin:20px 16px 0;font-size:13px;font-weight:600;line-height:1.4;color:var(--fr-ink);}
.fr .fr-sum + .fr-start{margin-top:10px;}
.fr.fr-room>section.fr-alt{margin-top:22px;padding-top:16px;border-top:1px dashed var(--fr-line);}
.fr .fr-h-alt{margin-bottom:4px;}
.fr .fr-alt-line{margin:0 0 10px;}
.fr .fr-alt .fr-ocard{flex-basis:124px;}
.fr .fr-alt .fr-ocard .fr-pic{height:74px;}
@media(hover:hover){.fr .fr-slot:hover,.fr .fr-mon:hover,.fr .fr-face:hover{box-shadow:0 0 0 2px var(--fr-accent);}}
@media(min-width:760px){
  .fr .fr-mon,.fr .fr-tray{max-width:560px;}
  .fr .fr-sum{margin:24px 28px 0;font-size:14px;}
}

/* PHASE ONE, THE FIVE: three seconds of each telling on its card; "Surprise me" beside the starters; the Length slider
   (the film kit's own look, fk-: only how wide it runs on a wide screen is said here) and the three shapes under it; the
   total on Start */
.fr .fr-rung .fr-pic.has-sample{position:relative;height:auto;min-height:62px;aspect-ratio:4 / 5;background:var(--fr-floor);}
.fr .fr-rung .fr-pic.has-sample>*{position:absolute;inset:0;}
.fr .fr-sample{display:block;width:100%;height:100%;object-fit:cover;opacity:0;pointer-events:none;transition:opacity .3s ease;}
.fr .fr-sample.is-live{opacity:1;}
.fr .fr-starters .fr-surprise{display:inline-flex;align-items:center;gap:6px;background:var(--fr-gold);color:var(--fr-goldink);font-size:12.5px;font-weight:700;white-space:nowrap;}
.fr .fr-starters .fr-surprise.is-arm{box-shadow:0 0 0 2px #D9A53A;}
.fr .fr-starters .fr-surprise:active{transform:scale(.97);}
.fr .fr-len-note{margin-top:8px;}
.fr .fr-shapes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-top:10px;}
/* (a phone: the shape's little picture OVER its name, so the name has the chip's whole width — "Panorámico" and
   "Quadratisch" are 79 and 81px of Poppins Bold, and beside the picture a 390px screen leaves a name 58 to 75; side by
   side from 760px, below, where a chip is wide enough for both) */
.fr .fr-chip{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-width:0;min-height:44px;padding:7px 6px;border:0;cursor:pointer;font:inherit;color:var(--fr-ink);background:var(--fr-card);box-shadow:0 0 0 1px var(--fr-line);border-radius:12px;transition:box-shadow .16s ease,background .16s ease,transform .16s ease;-webkit-tap-highlight-color:transparent;}
.fr .fr-chip.on{box-shadow:0 0 0 2px var(--fr-accent),0 10px 18px -14px var(--fr-accent);background:var(--fr-pop);}
.fr .fr-chip.is-arm{box-shadow:0 0 0 2px #D9A53A;}
.fr .fr-chip:active{transform:scale(.98);}
.fr .fr-chip b{min-width:0;max-width:100%;font-size:12.5px;font-weight:700;line-height:1.2;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.fr .fr-chip-ico{flex:none;display:block;border:2px solid var(--fr-dim);border-radius:3px;}
.fr .fr-chip.on .fr-chip-ico{border-color:var(--fr-accent);background:var(--fr-mint);}
/* (each picture stands in the tallest one's 19px, so the three names sit on one line) */
.fr .fr-chip-ico.s16x9{width:21px;height:12px;margin-block:3.5px;}
.fr .fr-chip-ico.s9x16{width:11px;height:19px;}
.fr .fr-chip-ico.s1x1{width:15px;height:15px;margin-block:2px;}
.fr .fr-start[data-total]{flex-wrap:wrap;gap:1px 10px;padding:9px 14px;}
.fr .fr-start[data-total] .fr-total{font-size:13px;font-weight:700;opacity:1;font-variant-numeric:tabular-nums;}
.fr .fr-start[data-total] small:last-child{flex-basis:100%;text-align:center;}
@media(hover:hover){.fr .fr-chip:hover{box-shadow:0 0 0 2px var(--fr-accent);}}
@media(min-width:760px){
  .fr .fr-rung .fr-pic.has-sample{aspect-ratio:1;}
  .fr .fr-shapes{max-width:420px;}
  .fr .fr-chip{flex-direction:row;gap:8px;padding:6px 8px;}
  .fr.fr-room>section>.fk-len{max-width:560px;}
}
@media(min-width:760px){
  .fr .fr-hero{height:340px;}
  .fr .fr-hero-t{inset-inline:28px;bottom:10px;}
  .fr .fr-hero-t h1{font-size:60px;}
  .fr .fr-hero-t p{font-size:16px;}
  .fr.fr-room>section{padding:24px 28px 0;}
  .fr .fr-starters{flex-wrap:wrap;overflow:visible;margin:10px 0 0;padding:2px 0 4px;}
  .fr .fr-rungs{gap:12px;max-width:720px;}
  .fr .fr-rung .fr-pic{height:110px;}
  .fr .fr-rung b{font-size:14px;}
  .fr .fr-rung small{font-size:12px;}
  .fr .fr-styles{grid-template-columns:repeat(8,minmax(0,1fr));max-width:860px;}
  .fr .fr-cast{max-width:560px;}
  .fr .fr-only{margin:0;padding:2px 0 4px;}
  .fr .fr-ocard{flex-basis:180px;}
  .fr .fr-start{width:auto;min-width:320px;margin:26px 28px 0;}
}
@media(prefers-reduced-motion:reduce){.fr,.fr *{animation:none !important;transition:none !important;}}
`;
