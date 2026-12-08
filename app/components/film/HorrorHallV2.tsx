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
import type { ComponentType } from "react";
import { spinFrame, type Spin } from "../../lib/presenter-kits";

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
export function Turntable({ spin, name, start, wait = 0, calm, asleep = false, front = false, look = "hall" }: { spin: Spin; name: string; start: number; wait?: number; calm: boolean; asleep?: boolean; front?: boolean; look?: "hall" | "file" }) {
  const pic = useRef<HTMLImageElement | null>(null);
  const lit = useRef<HTMLImageElement | null>(null);
  const toFront = useRef(front);
  toFront.current = front;
  useEffect(() => {
    if (calm || asleep || typeof window === "undefined") return;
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
  }, [spin.base, spin.q, spin.n, start, wait, calm, asleep]); // eslint-disable-line react-hooks/exhaustive-deps
  const first = spinFrame(spin, start);
  if (look === "file") return <img ref={pic} className="hv-file-fig" src={first} alt={name} draggable={false} decoding="sync" />;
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
  return <i className={`hv-door${burst ? " is-burst" : ""}`} aria-hidden="true"><i className="hv-snow" /><i className="hv-roll" /></i>;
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
.fh.is-v2 .hv-file-stage::after{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(to bottom,rgba(0,0,0,.2) 0 1px,transparent 1px 3px);}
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
.fh.is-v2 .hv-file-x{position:absolute;right:8px;top:8px;width:36px;height:36px;display:grid;place-items:center;border-radius:50%;font-size:22px;line-height:1;color:var(--fh-mute);}
.fh.is-v2 .hv-file-x::before{content:"";position:absolute;inset:-4px;}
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
.fh.is-v2 .hv-roll{position:absolute;left:0;right:0;top:-24%;height:18%;background:linear-gradient(transparent,rgba(190,255,220,.1) 45%,rgba(255,255,255,.13) 50%,rgba(190,255,220,.07) 58%,transparent);mix-blend-mode:screen;animation:hvRoll 6.5s linear infinite;}
.fh.is-v2 .hv-door.is-burst .hv-snow{opacity:.75;animation:hvSnow .18s steps(4) infinite;}
@keyframes hvSnow{0%{transform:translate(0,0);}25%{transform:translate(-37px,21px);}50%{transform:translate(23px,-41px);}75%{transform:translate(-11px,-17px);}100%{transform:translate(31px,9px);}}
@keyframes hvCreep{0%,100%{opacity:.07;}55%{opacity:.2;}62%{opacity:.1;}}
@keyframes hvRoll{0%{top:-24%;}100%{top:110%;}}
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

/* LESS MOTION: nothing of v2 moves (the house's own rule stills every animation in it too; this says so for v2's own) */
@media(prefers-reduced-motion:reduce){.fh.is-v2 .hv-snow,.fh.is-v2 .hv-roll,.fh.is-v2 .hv-rec i,.fh.is-v2 .hv-bars b,.fh.is-v2 .hv-file{animation:none !important;}.fh.is-v2 .hv-roll{display:none;}}
.fh.is-v2.is-still .hv-roll{display:none;}
`;

/** v2's sheet, drawn inside the house (only when v2 is handed in). */
export function Sheet() {
  return <style dangerouslySetInnerHTML={{ __html: HALL_V2_CSS }} />;
}

/** What the house is handed (FilmHouse's `v2`): the pieces, and how it tells a stock actor. */
export type HallV2 = {
  Sheet: ComponentType;
  Feed: ComponentType<{ calm: boolean; seen: boolean }>;
  DoorStatic: ComponentType<{ calm: boolean; k: string }>;
  Turntable: typeof Turntable;
  CastFile: typeof CastFile;
  stockId: (spin?: Spin | null) => string | null;
};
export const HALL_V2: HallV2 = { Sheet, Feed, DoorStatic, Turntable, CastFile, stockId: stockKitId };
