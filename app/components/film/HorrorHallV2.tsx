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
import type { ComponentType, CSSProperties } from "react";
import { spinFrame, type Spin } from "../../lib/presenter-kits";
import { MORE_HORROR, MORE_MAX, type MoreShelf, type MoreTile } from "../../lib/more-shelf";
import { HouseClip } from "./HorrorHouse";

type T = (source: string, params?: Record<string, string | number>) => string;

/** One turn, in milliseconds (the mock-up's: 60 frames, six seconds). */
export const TURN_MS = 6000;
/** Where the feed's clock starts (a camera's own clock — not the time of day: the server and the browser draw the same). */
export const FEED_START = "03:14:07";

/** A STOCK actor's kit id — their figure is ours, under /kits/<id>/ (presenter-kits.ts → stockSpin, the first outfit).
 *  A member's own character's kit lives under /renders/: null — it never turns here. */
export function stockKitId(spin?: Spin | null): string | null {
  const m = spin ? /^\/kits\/([a-z0-9-]+)\/$/.exec(spin.base) : null;
  return m ? m[1] : null;
}
/** A stock actor's voice: its sample, played only when tapped. */
export const voiceOf = (id: string): string => `/voices/${id}.mp3`;

const two = (n: number) => String(n).padStart(2, "0");
/** The feed's clock, one second on: "03:14:07" → "03:14:08" (24 h, wrapping). */
export function feedTick(s: string): string {
  const [h, m, x] = s.split(":").map((v) => Number(v) || 0);
  const t = (h * 3600 + m * 60 + x + 1) % 86400;
  return `${two(Math.floor(t / 3600))}:${two(Math.floor(t / 60) % 60)}:${two(t % 60)}`;
}

/** THE TURN: a stock actor's figure, turning by the clock. `look`: "hall" draws it as the house draws a figure (the
 *  same two pictures — in the hall's shadow, and in the bulb's light — so the hall's own grading lights it); "file"
 *  draws it once, for the cast file. `front`: looked at — it comes round to face you, and stops. */
export function Turntable({ spin, name, start, wait = 0, calm, asleep = false, front = false, look = "hall" }: { spin: Spin; name: string; start: number; wait?: number; calm: boolean; asleep?: boolean; front?: boolean; look?: "hall" | "file" | "stage" }) {
  const pic = useRef<HTMLImageElement | null>(null);
  const lit = useRef<HTMLImageElement | null>(null);
  const toFront = useRef(front);
  toFront.current = front;
  // (ON SCREEN: a figure's frames are fetched only while it is on the screen — a hidden one, one scrolled away, or one
  //  swiped off the stage fetches nothing and stands still)
  const [onScreen, setOnScreen] = useState(false);
  useEffect(() => {
    const el = pic.current;
    if (!el || calm || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((seen) => setOnScreen(!!seen[seen.length - 1]?.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, [calm]);
  useEffect(() => {
    if (calm || asleep || !onScreen || typeof window === "undefined") return;
    const n = spin.n;
    const wrap = (i: number) => ((Math.round(i) % n) + n) % n;
    let alive = true;
    // (every frame of THIS one's turn — and only theirs — the nearest first; a frame is shown only once it is decoded,
    //  so a slow line is a figure that turns in steps, never one that blinks out)
    const ready: boolean[] = new Array(n).fill(false);
    const order: number[] = [];
    for (let d = 0; d < n; d++) order.push(wrap(start + d));
    let next = 0;
    const pump = () => {
      if (!alive || next >= order.length) return;
      const i = order[next++];
      const img = new Image();
      img.decoding = "async";
      const done = () => { if (alive && img.naturalWidth) ready[i] = true; pump(); };
      img.onload = () => { if (typeof img.decode === "function") img.decode().then(done, done); else done(); };
      img.onerror = () => pump();
      img.src = spinFrame(spin, i);
    };
    for (let k = 0; k < 4; k++) pump();
    const perMs = n / TURN_MS;
    let pos = start;
    let shown = wrap(start);
    let last = performance.now();
    // (`wait`: the second of a pair starts its turn a moment later — two people never turn in step)
    let held = wait;
    let raf = 0;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(100, now - last);
      last = now;
      if (held > 0 && !toFront.current) { held -= dt; return; }
      if (toFront.current) {
        // (on round the way it turns, three times as quick, to the next time it faces you — and it stays there)
        const goal = Math.ceil(pos / n - 0.001) * n;
        pos = Math.min(goal, pos + dt * perMs * 3);
      } else pos += dt * perMs;
      const i = wrap(pos);
      if (i !== shown && ready[i]) {
        shown = i;
        const src = spinFrame(spin, i);
        if (pic.current) pic.current.src = src;
        if (lit.current) lit.current.src = src;
      }
    };
    raf = requestAnimationFrame(tick);
    return () => { alive = false; cancelAnimationFrame(raf); };
  }, [spin.base, spin.q, spin.n, start, wait, calm, asleep, onScreen]); // eslint-disable-line react-hooks/exhaustive-deps
  const first = spinFrame(spin, start);
  if (look === "file") return <img ref={pic} className="hv-file-fig" src={first} alt={name} draggable={false} decoding="sync" />;
  if (look === "stage") return <img ref={pic} className="hv-stage-fig" src={first} alt={name} draggable={false} loading="lazy" decoding="async" />;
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
export function CastFile({ face, ours, calm, onChange, onClose, t }: { face: { id?: string; name: string; img?: string; spin?: Spin | null }; ours: boolean; calm: boolean; onChange: () => void; onClose: () => void; t: T }) {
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
        {face.spin && id ? <Turntable spin={face.spin} name="" start={0} calm={calm} look="file" /> : face.img ? <img className="hv-file-fig is-flat" src={face.img} alt="" /> : null}
      </span>
      <div className="hv-file-txt">
        <span className="hv-file-tag">{ours ? t("Recommended — tap to change") : t("In your film")}</span>
        <b className="hv-file-name">{face.name}</b>
        <div className="hv-file-acts">
          {id ? (
            <button type="button" className={`hv-voice${playing ? " on" : ""}`} aria-pressed={playing} onClick={voice}>
              {playing ? STOP : PLAY}{playing ? t("Stop") : t("Hear their voice")}
              {playing ? <i className="hv-bars" aria-hidden="true"><b /><b /><b /></i> : null}
            </button>
          ) : null}
          <button type="button" className="hv-change" onClick={onChange}>{SWAP}{t("Change")}</button>
        </div>
      </div>
      <button type="button" className="hv-file-x" aria-label={t("Close")} onClick={onClose}><span aria-hidden="true">×</span></button>
    </div>
  );
}

/** One thing on the cast stage: a person in a place (their file), the place to add someone (the tray), or the monster. */
export type StageItem = { key: string; kind: "star" | "add" | "monster"; slot: number | "monster"; face: { id?: string; name: string; img?: string; spin?: Spin | null } | null; ours?: boolean };

/** THE CAST ROW (a phone — the owner, 2026-12-09: "The Who is in it is too large on mobile" and "I'd like the idea of
 *  these being the rotating view giving it a futuristic vibe"): a character select — the whole cast side by side, the
 *  monster in the same row, the same size, each on a glowing pad. A stock actor (or a stock monster) turns on its own
 *  kit's frames; anybody else's portrait is a card that turns slowly in depth, with a crisp light rim and a reflection.
 *  More than three: the row scrolls (‹ ›). A place to add someone is a small button under the row. Less motion: all still.
 *  A tap is the house's: a person's file, the monster's tray, the tray for a place to add someone. */
export function CastStage({ items, calm, active = null, monsterHint, onOpen, t }: { items: ReadonlyArray<StageItem>; calm: boolean; active?: number | null; /** the shelf's monster line */ monsterHint?: string; onOpen: (it: StageItem) => void; t: T }) {
  const row = useRef<HTMLDivElement | null>(null);
  // (the row: the people and the monster, side by side; a place to add someone is a small button under it)
  const tiles = items.filter((it) => it.kind !== "add");
  const add = items.find((it) => it.kind === "add") || null;
  const n = tiles.length;
  // (more than three: the row scrolls, a tile at a time, ‹ › for those who do not swipe)
  const many = n > 3;
  const go = (dir: 1 | -1) => {
    const el = row.current;
    if (!el) return;
    const rtl = getComputedStyle(el).direction === "rtl";
    const step = (el.firstElementChild as HTMLElement | null)?.offsetWidth || el.clientWidth / 3;
    el.scrollBy({ left: dir * (rtl ? -1 : 1) * (step + 8), behavior: calm ? "auto" : "smooth" });
  };
  if (!n && !add) return null;
  return (
    <div className={`hv-stage${many ? " is-many" : ""}`} role="group" aria-label={t("Who's in it")} style={{ ["--n" as string]: Math.min(3, Math.max(1, n)) } as CSSProperties}>
      <div className="hv-stage-row" ref={row}>
        {tiles.map((it, i) => {
          const f = it.face;
          const stock = f ? stockKitId(f.spin) : null;
          const name = it.kind === "monster" ? (f ? f.name : t("Pick a monster")) : f?.name || "";
          const sub = it.kind === "monster" ? (f ? t("Tap to change") : monsterHint || t("Tap to change")) : it.ours ? t("Recommended — tap to change") : t("Tap to change");
          const pic = f ? f.img || (f.spin ? spinFrame(f.spin, 0) : "") : "";
          return (
            <button type="button" key={it.key} data-slot={it.slot} className={`hv-slide is-${it.kind}${stock ? " is-turn" : pic ? " is-card" : ""}`} aria-label={`${name} — ${sub}`} onClick={() => onOpen(it)} style={{ ["--i" as string]: i } as CSSProperties}>
              <span className="hv-slide-frame" aria-hidden="true">
                <i className="hv-pad" />
                {/* a stock actor (or monster) TURNS on their own frames; anybody else's portrait is a card that turns in depth */}
                {stock && f?.spin ? <Turntable spin={f.spin} name="" start={0} wait={(i % 3) * 1700} calm={calm} front={active === it.slot} look="stage" />
                  : pic ? <span className="hv-holo"><img className="hv-holo-pic" src={pic} alt="" loading="lazy" decoding="async" /></span>
                  : it.kind === "monster" ? <i className="hv-stage-eyes"><b /><b /></i>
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
      {add ? <button type="button" className="hv-stage-add-btn" data-slot={add.slot} onClick={() => onOpen(add)}><span aria-hidden="true">+</span>{t("Add someone")}</button> : null}
    </div>
  );
}

/** THE "MORE" WING (the hall's left door, in v2 — lib/more-shelf.ts): a calm shelf of at most six tiles, each a picture
 *  (and its clip, looping, where it has one), a short name and one line. A prompt tile puts its ready-made idea in the
 *  box and picks its telling (the house's own hands); the cameras tile opens the house's own cameras, each its link. */
export function MoreWing({ shelf, cams, calm, camsFirst = false, onPrompt, onCamera, onBack, t }: {
  shelf: MoreShelf;
  cams: ReadonlyArray<{ key: string; name: string; still: string; clip: string; href: string }>;
  calm: boolean;
  /** opened from the cameras' own channel: straight to the cameras */
  camsFirst?: boolean;
  onPrompt: (tile: MoreTile) => void;
  onCamera: () => void;
  onBack: () => void;
  t: T;
}) {
  const [camsOpen, setCamsOpen] = useState(camsFirst && cams.length > 0);
  const tiles = shelf.tiles.filter((x) => x.go.kind !== "cameras" || cams.length > 0).slice(0, MORE_MAX);
  return (
    <div className="fh-pane hv-more" key="more">
      <button type="button" className="fh-backroom" onClick={camsOpen ? () => setCamsOpen(false) : onBack}><span aria-hidden="true">‹</span> {camsOpen ? t(shelf.heading) : t("Back to the studio")}</button>
      <header className="fh-head"><span className="fh-eyebrow">{t(camsOpen ? "Caught on camera" : shelf.heading)}</span><h2>{camsOpen ? t("Pick a camera") : t(shelf.door.line)}</h2></header>
      {camsOpen ? (
        <div className="hv-more-grid">
          {cams.map((c) => (
            <a key={c.key} className="hv-tile" href={c.href} data-cam={c.key} onClick={onCamera}>
              <span className="hv-tile-pic"><HouseClip src={c.clip} poster={c.still} live={!calm} calm={calm} /></span>
              <b>{t(c.name)}</b>
            </a>
          ))}
        </div>
      ) : (
        <div className="hv-more-grid">
          {tiles.map((x) => (
            <button type="button" key={x.key} data-more={x.key} className="hv-tile" onClick={() => (x.go.kind === "cameras" ? setCamsOpen(true) : onPrompt(x))}>
              <span className="hv-tile-pic">{x.clip ? <HouseClip src={x.clip} poster={x.still} live={!calm} calm={calm} /> : <img src={x.still} alt="" loading="lazy" decoding="async" />}</span>
              <b>{t(x.name)}</b>
              <small>{t(x.line)}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** MORE, AS CHANNELS (a phone, right under the hall — the owner, 2026-12-09: "add the More in Horror categories as
 *  selectable cards that navigate also… it has to be simple, and it has to be boom bang"): one row of live mini-screens,
 *  a channel each ("CH 01"), its picture or its looping clip and its two or three words. A tap is a hard burst of static
 *  (a quarter of a second), then the channel is open: a prompt into the box with its telling picked, scrolled to — or
 *  the cameras. Less motion: no burst, it simply goes. */
export function MoreRow({ shelf, hasCams, calm, onTake, t }: { shelf: MoreShelf; hasCams: boolean; calm: boolean; onTake: (tile: MoreTile) => void; t: T }) {
  const [flip, setFlip] = useState<string | null>(null);
  const tiles = shelf.tiles.filter((x) => x.go.kind !== "cameras" || hasCams).slice(0, MORE_MAX);
  useEffect(() => {
    if (!flip) return;
    const x = tiles.find((y) => y.key === flip);
    const id = window.setTimeout(() => { setFlip(null); if (x) onTake(x); }, 250);
    return () => window.clearTimeout(id);
  }, [flip]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!tiles.length) return null;
  return (
    <nav className="hv-chan" aria-label={t(shelf.heading)}>
      <span className="hv-chan-h">{t(shelf.heading)}</span>
      <div className="hv-chan-row">
        {tiles.map((x, i) => (
          <button type="button" key={x.key} data-more={x.key} className={`hv-ch${flip === x.key ? " is-flip" : ""}`} onClick={() => (calm ? onTake(x) : setFlip(x.key))}>
            <span className="hv-ch-scr" aria-hidden="true">
              {x.clip ? <HouseClip src={x.clip} poster={x.still} live={!calm} calm={calm} /> : <img src={x.still} alt="" loading="lazy" decoding="async" />}
              <i className="hv-ch-tag">CH {two(i + 1)}</i>
              <i className="hv-ch-static" />
            </span>
            <b>{t(x.name)}</b>
          </button>
        ))}
      </div>
    </nav>
  );
}

/** STARRING (a phone, in the hall — the owner, 2026-12-09: "on mobile at least the cast members are gone… we need to
 *  stupid proof everything"): the first screen says who is in the film — each one's face, small, and their name; the
 *  monster's last (its face once picked, two eyes until then). A tap is the stage's own tap. */
export function Starring({ items, onOpen, t }: { items: ReadonlyArray<StageItem>; onOpen: (it: StageItem) => void; t: T }) {
  const shown = items.filter((it) => it.kind !== "add");
  if (!shown.length) return null;
  return (
    <div className="hv-starring" role="group" aria-label={t("Starring")}>
      <span className="hv-starring-h" aria-hidden="true">{t("Starring")}</span>
      <span className="hv-starring-row">
        {shown.map((it) => {
          const f = it.face;
          const pic = f ? f.img || (f.spin ? spinFrame(f.spin, 0) : "") : "";
          const name = f ? f.name : t("Pick a monster");
          return (
            <button type="button" key={it.key} data-slot={it.slot} className={`hv-face is-${it.kind}${f ? "" : " is-open"}`} aria-label={it.kind === "monster" && !f ? t("Pick the monster, or we’ll make one for you") : `${name} — ${t("Tap to change")}`} onClick={() => onOpen(it)}>
              <i className="hv-face-pic" aria-hidden="true">{pic ? <img src={pic} alt="" loading="lazy" decoding="async" /> : <><b /><b /></>}</i>
              <b className="hv-face-name">{it.kind === "monster" && !f ? t("The monster") : name}</b>
            </button>
          );
        })}
      </span>
    </div>
  );
}

/** THE FEED: a faint REC and a clock that ticks, on the hall like a security camera's — and now and then the thing in
 *  the far doorway is GONE, and then CLOSER (`data-v2door` on the house: a mark of its own, never a class). Not under
 *  less motion, not in a hidden tab, not while the hall is off the screen, never during the way in or the blackout. */
export function Feed({ calm, seen }: { calm: boolean; seen: boolean }) {
  const clock = useRef<HTMLSpanElement | null>(null);
  const seenNow = useRef(seen);
  seenNow.current = seen;
  useEffect(() => {
    const el = clock.current;
    if (!el || calm) return;
    const id = window.setInterval(() => { if (!document.hidden) el.textContent = feedTick(el.textContent || FEED_START); }, 1000);
    return () => window.clearInterval(id);
  }, [calm]);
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
  // ("CAM 01" and "REC" are the marks a camera burns into its own picture, as the house's own "REC" — not translated)
  return (
    <div className="hv-osd" aria-hidden="true">
      <span className="hv-cam">CAM 01</span>
      <span className="hv-rec"><i />REC</span>
      <span ref={clock} className="hv-ts">{FEED_START}</span>
    </div>
  );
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

/* 4 · THE FEED: a faint REC and its clock, in the hall's corner (the way back has the other) — lit whatever the bulb does */
.fh.is-v2 .hv-osd{position:absolute;z-index:6;right:14px;top:16px;display:flex;align-items:center;gap:10px;pointer-events:none;font:500 12.5px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;letter-spacing:.08em;font-variant-numeric:tabular-nums;color:rgba(226,255,236,.8);text-shadow:0 0 6px rgba(63,224,140,.45),0 1px 2px #000;}
.fh.is-v2 .hv-cam{opacity:.7;}
.fh.is-v2 .hv-rec{display:inline-flex;align-items:center;gap:5px;color:#ff9a90;text-shadow:0 0 6px rgba(255,59,59,.6),0 1px 2px #000;}
.fh.is-v2 .hv-rec i{display:block;width:7px;height:7px;border-radius:50%;background:var(--fh-red);box-shadow:0 0 8px var(--fh-red);animation:hvRec 1.2s steps(1) infinite;}
@media(max-width:420px){.fh.is-v2 .hv-osd{top:20px;right:12px;gap:8px;font-size:11px;}.fh.is-v2 .hv-cam{display:none;}}
@keyframes hvRec{50%{opacity:.12;}}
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
.fh.is-v2 .fh-free{border-radius:3px;background:var(--hv-acc);color:#04110a;}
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

/* 8 · A PHONE (≤ 600 px — the owner, 2026-12-09, "Do it"): the lobby first, the cast on a stage, the tellings a swipe
   row, Start one slim pill at the foot — and the app's tab bar steps away while the studio is on the screen. */
@media(max-width:600px){
  /* LOBBY FIRST: the hall is a shorter backdrop — its name, its doorway — and the idea box is right under it */
  .fh.is-v2 .fh-hall{height:max(40svh,256px);}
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
  .fh.is-v2 .hv-stage.is-many .hv-slide{flex:0 0 calc((100% - 16px) / 3);scroll-snap-align:start;}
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
  .fh.is-v2 .hv-holo{position:absolute;left:50%;bottom:24px;width:68%;aspect-ratio:3 / 4;translate:-50% 0;border-radius:6px;transform-style:preserve-3d;animation:hvHolo 7s ease-in-out infinite;animation-delay:calc(var(--i,0) * -2.3s);box-shadow:0 0 0 1px rgba(63,224,140,.75),0 0 18px -4px rgba(63,224,140,.7);-webkit-box-reflect:below 6px linear-gradient(transparent 62%,rgba(255,255,255,.16));}
  .fh.is-v2 .hv-holo-pic{display:block;width:100%;height:100%;border-radius:6px;object-fit:cover;object-position:50% 20%;backface-visibility:hidden;}
  @keyframes hvHolo{0%,100%{transform:rotateY(-26deg);}50%{transform:rotateY(26deg);}}
  .fh.is-v2 .hv-stage-eyes{position:absolute;left:50%;top:36%;translate:-50% 0;display:flex;gap:10px;}
  .fh.is-v2 .hv-stage-eyes b{display:block;width:8px;height:8px;border-radius:50%;background:radial-gradient(circle,#ffe6dc 0 24%,var(--fh-red) 55%);box-shadow:0 0 14px 3px rgba(255,74,61,.7);}
  .fh.is-v2 .hv-stage-add{position:absolute;left:50%;top:44%;translate:-50% -50%;display:grid;place-items:center;width:52px;height:52px;border-radius:var(--hv-r);font-style:normal;font-size:24px;font-weight:700;color:var(--hv-acc);box-shadow:inset 0 0 0 1px var(--hv-acc-d);}
  .fh.is-v2 .hv-slide-plate{display:flex;flex-direction:column;align-items:center;gap:1px;max-width:100%;text-align:center;}
  .fh.is-v2 .hv-slide-plate b{max-width:100%;font-size:13.5px;font-weight:800;line-height:1.2;color:var(--hv-ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
  .fh.is-v2 .hv-slide-plate small{font-size:10.5px;font-weight:600;line-height:1.25;color:var(--hv-acc);}
  .fh.is-v2 .hv-stage-go{position:absolute;top:calc(min(230px,30svh) / 2 - 22px);z-index:2;display:grid;place-items:center;width:44px;height:44px;border-radius:var(--hv-r);font-size:24px;line-height:1;color:var(--hv-ink);background:rgba(5,8,7,.86);box-shadow:inset 0 0 0 1px var(--hv-line);}
  .fh.is-v2 .hv-stage-go.is-prev{left:-6px;}
  .fh.is-v2 .hv-stage-go.is-next{right:-6px;}
  .fh.is-v2 .hv-stage-add-btn{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:44px;margin-top:10px;border-radius:var(--hv-r);font-size:13px;font-weight:700;color:var(--hv-acc);box-shadow:inset 0 0 0 1px var(--hv-acc-d);}
  .fh.is-v2 .hv-stage-add-btn span{font-size:18px;font-weight:400;line-height:1;}
  /* HOW IT'S TOLD: a swipe row — every card plays its film */
  .fh.is-v2 .fh-tells{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;gap:10px;margin-inline:-16px;padding:2px 16px 6px;scroll-padding-inline:16px;}
  .fh.is-v2 .fh-tells::-webkit-scrollbar{display:none;}
  .fh.is-v2 .fh-tell{flex:0 0 72%;min-width:0;scroll-snap-align:center;padding:6px 6px 10px;}
  .fh.is-v2 .fh-tell.on{scale:1;}
  .fh.is-v2 .fh-tell .fh-vid{aspect-ratio:16 / 11;}
  .fh.is-v2 .fh-tell b{font-size:14px;margin:9px 4px 0;}
  .fh.is-v2 .fh-tell small{display:block;}
  .fh.is-v2 .fh-tick{display:grid;}
  /* THE FILE and THE TRAYS: sheets over the page, at its foot */
  .fh.is-v2 .hv-file{position:fixed;z-index:80;left:8px;right:8px;bottom:calc(8px + env(safe-area-inset-bottom,0px));translate:none;width:auto;}
  .fh.is-v2 .fh-sec>.fh-tray{position:fixed;z-index:80;left:8px;right:8px;bottom:calc(8px + env(safe-area-inset-bottom,0px));margin:0;max-height:72svh;overflow:auto;border-radius:8px;box-shadow:0 0 0 1px var(--hv-acc-d),0 -18px 50px rgba(0,0,0,.8);background:#050a07;}
  /* START: one slim pill — "▶ START ≈ 145 tokens" and, under it, what pressing it does; who is in it, one line above */
  .fh.is-v2 .fh-startbar{display:flex;flex-direction:column;bottom:calc(81px + env(safe-area-inset-bottom,0px));margin:auto -16px 0;padding:12px 12px 8px;background:linear-gradient(to top,#050807 calc(100% - 8px),rgba(5,8,7,0));}
  /* (the hall's shelf door: its words and its "Open" — the film count is the shelf's own business) */
  .fh.is-v2 .fh-d-films .fh-sign small{display:none;}
  .fh.is-v2 .fh-d-films .hv-open{margin-top:5px;}
  .fh.is-v2[data-v2dock] .fh-startbar{bottom:0;padding-bottom:calc(8px + env(safe-area-inset-bottom,0px));}
  .fh.is-v2[data-hero][data-v2dock] .fh-startbar{transform:none;opacity:1;pointer-events:auto;}
  .fh.is-v2 .fh-sum{margin:0 0 5px;padding:0 6px;display:block;font-size:11px;line-height:14px;font-weight:600;color:var(--hv-ink2);text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
  .fh.is-v2 .fh-start{height:56px;min-height:56px;flex-wrap:wrap;align-content:center;gap:1px 10px;padding:0 14px;}
  .fh.is-v2 .fh-start-go{font-size:15px;gap:8px;}
  .fh.is-v2 .fh-start-go .fh-ico{width:12px;height:12px;}
  .fh.is-v2 .fh-total{font-size:13px;font-weight:700;white-space:nowrap;}
  .fh.is-v2 .fh-start small{flex-basis:100%;font-size:11px;font-weight:600;line-height:13px;opacity:.78;padding:0;border:0;}
}
/* (…and the app's own tab bar and its helper cat step away while the studio is on a phone's screen — this page only,
   v2 only: they come back as soon as the studio is scrolled away, and the moment the house is left, with this sheet.
   Nothing floats over a card, a figure, an arrow or a shape button.) */
@media(max-width:600px){body:has(.fh.is-v2[data-v2dock]) .wb-bottom,body:has(.fh.is-v2[data-v2dock]) .mm-fab{display:none;}}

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
/* STARRING (a phone): who is in it, on the first screen — small faces, named, at the foot of the hall */
.fh.is-v2 .hv-starring{display:none;}
@media(max-width:600px){
  .fh.is-v2 .hv-starring{position:absolute;z-index:6;left:12px;bottom:12px;display:flex;flex-direction:column;gap:5px;max-width:calc(56% - 12px);}
  .fh.is-v2 .hv-starring-h{font-size:9.5px;font-weight:700;letter-spacing:.2em;text-transform:uppercase;color:var(--hv-acc);text-shadow:0 1px 2px #000;}
  .fh.is-v2 .hv-starring-row{display:flex;gap:6px;}
  .fh.is-v2 .hv-face{display:flex;flex-direction:column;align-items:center;gap:3px;width:56px;min-height:44px;padding:0;}
  .fh.is-v2 .hv-face-pic{display:grid;place-items:center;gap:4px;grid-auto-flow:column;width:38px;height:38px;border-radius:50%;overflow:hidden;background:#0a1510;box-shadow:0 0 0 1.5px var(--hv-acc),0 2px 10px rgba(0,0,0,.7);}
  .fh.is-v2 .hv-face.is-monster .hv-face-pic{box-shadow:0 0 0 1.5px var(--fh-red),0 2px 10px rgba(0,0,0,.7);}
  .fh.is-v2 .hv-face-pic img{width:100%;height:100%;object-fit:cover;object-position:50% 16%;}
  .fh.is-v2 .hv-face-pic b{display:block;width:5px;height:5px;border-radius:50%;background:var(--fh-red);box-shadow:0 0 6px var(--fh-red);}
  .fh.is-v2 .hv-face-name{max-width:56px;font-size:10px;font-weight:700;line-height:1.15;color:var(--hv-ink);text-shadow:0 1px 2px #000;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
}
/* THE "MORE" WING: a calm shelf — two tiles a row on a phone, three on a wide screen; generous air, one line each */
.fh.is-v2 .hv-more-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 10px;margin:4px 0 20px;}
@media(min-width:900px){.fh.is-v2 .hv-more-grid{grid-template-columns:repeat(3,minmax(0,1fr));}}
.fh.is-v2 .hv-tile{display:flex;flex-direction:column;align-items:flex-start;gap:2px;min-width:0;padding:0;text-align:start;color:var(--hv-ink);text-decoration:none;transition:scale .16s var(--hv-ease);}
.fh.is-v2 .hv-tile:active{scale:.97;}
.fh.is-v2 .hv-tile-pic{position:relative;display:block;width:100%;aspect-ratio:4 / 3;margin-bottom:6px;border-radius:var(--hv-r);overflow:hidden;background:#000;box-shadow:inset 0 0 0 1px var(--hv-line);transition:box-shadow .14s ease-out;}
.fh.is-v2 .hv-tile-pic>img,.fh.is-v2 .hv-tile-pic>video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;}
@media(hover:hover){.fh.is-v2 .hv-tile:hover .hv-tile-pic{box-shadow:0 0 0 1px var(--hv-acc),0 0 16px -6px var(--hv-acc);}}
.fh.is-v2 .hv-tile b{font-size:13.5px;font-weight:800;line-height:1.2;}
.fh.is-v2 .hv-tile small{font-size:11.5px;line-height:1.3;color:var(--hv-ink2);}
/* MORE, AS CHANNELS (a phone): one row of live mini-screens right under the hall — a tap is a burst of static, then go */
.fh.is-v2 .hv-chan{display:none;}
@media(max-width:600px){
  .fh.is-v2 .fh-head-studio{flex-wrap:wrap;row-gap:0;}
  .fh.is-v2 .hv-chan{display:block;order:-2;flex-basis:100%;min-width:0;margin:0 0 14px;}
  .fh.is-v2 .hv-chan-h{display:block;margin-bottom:7px;font-size:10px;font-weight:700;letter-spacing:.22em;text-transform:uppercase;color:var(--hv-acc);}
  .fh.is-v2 .hv-chan-row{display:flex;gap:8px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;margin-inline:-16px;padding:2px 16px;scroll-padding-inline:16px;}
  .fh.is-v2 .hv-chan-row::-webkit-scrollbar{display:none;}
  .fh.is-v2 .hv-ch{flex:0 0 104px;min-width:0;min-height:44px;scroll-snap-align:start;display:flex;flex-direction:column;gap:5px;padding:0;text-align:start;color:var(--hv-ink);transition:scale .16s var(--hv-ease);}
  .fh.is-v2 .hv-ch:active{scale:.96;}
  .fh.is-v2 .hv-ch-scr{position:relative;display:block;width:100%;aspect-ratio:4 / 3;border-radius:var(--hv-r);overflow:hidden;background:#000;box-shadow:inset 0 0 0 1px var(--hv-line);transition:box-shadow .12s ease-out;}
  .fh.is-v2 .hv-ch-scr>img,.fh.is-v2 .hv-ch-scr>video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;}
  .fh.is-v2 .hv-ch-tag{position:absolute;z-index:2;left:5px;top:5px;padding:1px 4px;border-radius:3px;font:600 9.5px/1.3 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-style:normal;letter-spacing:.08em;color:#e2ffec;background:rgba(0,0,0,.6);}
  .fh.is-v2 .hv-ch-static{position:absolute;z-index:3;inset:-50%;background-image:${NOISE};background-size:120px 120px;opacity:0;pointer-events:none;}
  .fh.is-v2 .hv-ch.is-flip .hv-ch-scr{box-shadow:0 0 0 2px var(--hv-acc);}
  .fh.is-v2 .hv-ch.is-flip .hv-ch-static{opacity:.95;animation:hvSnow .12s steps(4) infinite;}
  .fh.is-v2 .hv-ch b{font-size:12px;font-weight:700;line-height:1.2;}
  .fh.is-v2 .hv-ch:focus-visible{outline:2px solid var(--hv-acc);outline-offset:2px;}
}
/* (a short phone — a 667: the hall already says HORROR; the studio's own heading steps aside so "What happens?" and its
   box stand above Start on the first screen) */
@media(max-width:600px) and (max-height:740px){
  .fh.is-v2 .fh-head-studio>h2,.fh.is-v2 .fh-head-studio>.fh-eyebrow{display:none;}
  .fh.is-v2 .fh-hall{height:max(36svh,232px);}
  /* (in a hall this short the "More" door's words would stand on the name and the cast: its channels are right under
     the hall; the shelf's words come up into the hall) */
  .fh.is-v2 .fh-d-ff .fh-sign{display:none;}
  .fh.is-v2 .fh-d-films .fh-sign{translate:-86px -56px;}
  .fh.is-v2 .hv-ch{flex-basis:92px;}
  .fh.is-v2 .hv-chan{margin-bottom:10px;}
}

/* NO SHIMMER, NO SWEEP, NO SCANLINE (the owner: "needs dropped"): the house's sweep over a playing card goes in v2 */
.fh.is-v2 .fh-scan{display:none;}

/* LESS MOTION: nothing of v2 moves (the house's own rule stills every animation in it too; this says so for v2's own) */
@media(prefers-reduced-motion:reduce){.fh.is-v2 .hv-snow,.fh.is-v2 .hv-rec i,.fh.is-v2 .hv-bars b,.fh.is-v2 .hv-file,.fh.is-v2 .hv-holo{animation:none !important;}.fh.is-v2 .hv-holo{transform:none;}}
.fh.is-v2.is-still .hv-holo{animation:none;}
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
    root.addEventListener("click", tick);
    return () => { io?.disconnect(); root.removeAttribute("data-v2dock"); root.removeEventListener("click", tick); };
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
  Starring: typeof Starring;
  MoreWing: typeof MoreWing;
  MoreRow: typeof MoreRow;
  /** THIS HOUSE'S shelf and step lines (lib/more-shelf.ts) — another house hands in its own: { ...HALL_V2, shelf } */
  shelf: MoreShelf;
  stockId: (spin?: Spin | null) => string | null;
};
export const HALL_V2: HallV2 = { Sheet, Feed, DoorStatic, Turntable, CastFile, CastStage, Starring, MoreWing, MoreRow, shelf: MORE_HORROR, stockId: stockKitId };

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
