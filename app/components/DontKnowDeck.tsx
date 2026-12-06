/* "DON'T KNOW" — THE DECK (lib/dont-know.ts says what the cards are, where each goes and who is shown which).
 *
 * The owner, 2026-12-06: "We also need a 'Don't Know' section, for people who don't know what the fuck they want to do,
 * and it will push and provide ideas for everything".
 *
 * WHAT IT IS: a deck that is ALREADY DEALT — no typing, nothing to answer first. Big picture cards, each one thing to
 * make, where it is made ("HORROR · NARRATED VIDEO"), and one gold button, "Make this". On a phone the cards are a swipe
 * deck (the one in the middle plays its clip); on a wide screen a fanned hand of five (the one pointed at lifts out of
 * the hand and plays). Above it one row of moods ("Make me laugh", "Scare me" …) narrows the deck; under it "Pitch me
 * more" deals again — nothing already seen this visit comes back — and "Pick for me" spins through the houses'
 * names, each in its own glow, lands on one, and walks you in. After three re-deals the page says it plainly: "Can't
 * pick? Let us choose", and the dice pulse once.
 *
 * NOTHING IS MADE OR SPENT HERE. This file draws and reports taps: "Make this" is the PAGE's (routes/web.ideas.tsx →
 * make: the handoff, the Studio's side, the link). It keeps only what is on show — the mood, the hand, what was seen.
 *
 * MOTION: the cards are dealt in (a few at a time, from below); the one in front breathes; the "?" of the name flickers
 * like a sign now and then; the spin. Under "reduce motion" — or `still`, for a photograph — none of it: no deal, no
 * clip, no spin (you go straight in), no flicker. Clips play only while their card is the one looked at, never fetched
 * before. The look is its own (dk-, DONT_KNOW_CSS): the Movie Maker's deep green, its cream cards and its gold. */
import { useEffect, useRef, useState } from "react";
import type { CSSProperties, MouseEvent } from "react";
import { MOODS, dealIdeas, glowOf, spinPool, type DeckCard, type Mood } from "../lib/dont-know";

type T = (source: string, params?: Record<string, string | number>) => string;
/** How many cards a hand is. */
export const HAND = 5;
const hide = (e: { currentTarget: HTMLImageElement }) => { e.currentTarget.style.visibility = "hidden"; };
const plainTap = (e: MouseEvent) => !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0);
const prefersLess = () => typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

const DICE = <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4" fill="none" stroke="currentColor" strokeWidth="2" /><circle cx="8.5" cy="8.5" r="1.6" fill="currentColor" /><circle cx="15.5" cy="15.5" r="1.6" fill="currentColor" /><circle cx="12" cy="12" r="1.6" fill="currentColor" /><circle cx="15.5" cy="8.5" r="1.6" fill="currentColor" /><circle cx="8.5" cy="15.5" r="1.6" fill="currentColor" /></svg>;
const SHUFFLE = <svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><path d="M4 7h3.5c2 0 3.2 1 4.4 3l1.2 2c1.2 2 2.4 3 4.4 3H20M4 17h3.5c1.5 0 2.5-.6 3.4-1.8M14.1 8.8c.9-1.2 1.9-1.8 3.4-1.8H20M17.5 4.5 20 7l-2.5 2.5M17.5 14.5 20 17l-2.5 2.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
const LOCK = <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" fill="none" stroke="currentColor" strokeWidth="2" /></svg>;

/** A card's clip: muted, looping, inline — fetched only when it first plays, paused the moment the card is not the one
 *  looked at. A picture, not a control. */
function DeckClip({ src, live, calm }: { src: string; live: boolean; calm: boolean }) {
  const ref = useRef<HTMLVideoElement | null>(null);
  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    if (!live || calm) { v.pause(); return; }
    v.muted = true;
    const p = v.play();
    if (p && typeof p.catch === "function") p.catch(() => { /* a browser that will not play it shows the picture */ });
    return () => v.pause();
  }, [live, calm, src]);
  if (calm) return null;
  return <video ref={ref} className="dk-clip" src={src} muted loop playsInline preload="none" tabIndex={-1} aria-hidden="true" disablePictureInPicture
    onPlaying={(e) => e.currentTarget.classList.add("is-live")} onPause={(e) => e.currentTarget.classList.remove("is-live")} onError={(e) => { e.currentTarget.style.display = "none"; }} />;
}

/** Where a card goes, said small over its idea: "HORROR · NARRATED VIDEO" — and an ad by its product: "TEST BLUE MUG ·
 *  VIDEO AD" (the kind of ad says it is the Ad Maker's). */
export const whereSaid = (c: DeckCard, t: T): string => (c.whose ? [c.whose, c.how ? t(c.how) : ""] : [t(c.where), c.how ? t(c.how) : ""]).filter(Boolean).join(" · ");

/** ONE CARD: its picture (its clip while it is the one looked at), where it goes, the idea, and "Make this". */
function IdeaCard({ c, i, live, calm, eager, onLook, onMake, t }: { c: DeckCard; i: number; live: boolean; calm: boolean; eager: boolean; onLook: (i: number | null) => void; onMake: (c: DeckCard) => void; t: T }) {
  return (
    <article className={`dk-card${live ? " is-live" : ""}${c.locked ? " is-locked" : ""}${c.own ? " is-own" : ""}`} data-card={c.key} data-maker={c.maker}
      onPointerEnter={(e) => { if (e.pointerType !== "touch") onLook(i); }} onPointerLeave={(e) => { if (e.pointerType !== "touch") onLook(null); }}>
      <span className={`dk-pic${c.look ? ` dk-look-${c.look}` : ""}`}>
        <img src={c.still} alt="" loading={eager ? "eager" : "lazy"} decoding="async" draggable={false} onError={hide} />
        {c.clip ? <DeckClip src={c.clip} live={live} calm={calm} /> : null}
        {c.locked ? <i className="dk-lock" aria-hidden="true">{LOCK}</i> : null}
      </span>
      <span className="dk-body">
        <span className="dk-where">{whereSaid(c, t)}</span>
        <b className="dk-idea">{c.own ? `“${c.idea}”` : t(c.idea)}</b>
        <span className="dk-stub">
          <button type="button" className="dk-make" onClick={() => onMake(c)} onFocus={() => onLook(i)}>{t(c.cta || "Make this")} <span aria-hidden="true">›</span></button>
        </span>
      </span>
    </article>
  );
}

type Spin = { names: Array<{ name: string; glow: string }>; at: number; land: DeckCard; landed: boolean };

/** THE PAGE'S BODY: the name, the moods, the hand, and the two ways on. `cards` is everything this viewer may be
 *  pitched (dont-know.ts → deckFor); `first` a card that leads the hand (the person's own kept draft); `seed` the deal
 *  the page opens on (the server's, so the server's page and the browser's are the same hand). */
export function IdeasBoard({ cards, seed, first = null, look = "plain", still = false, onHome, onMake, t }: {
  cards: ReadonlyArray<DeckCard>;
  seed: number;
  first?: DeckCard | null;
  look?: "plain" | "ticket";
  /** hold the resting state: nothing moves (a photograph; it is also what "reduce motion" gets) */
  still?: boolean;
  onHome: () => void;
  onMake: (c: DeckCard) => void;
  t: T;
}) {
  const [mood, setMood] = useState<Mood>("all");
  const [deal, setDeal] = useState(() => ({ no: 0, seed, hand: dealIdeas(cards, { seed, mood: "all", n: HAND }) }));
  const seen = useRef<Set<string>>(new Set());
  const [pitches, setPitches] = useState(0);
  const [again, setAgain] = useState(false);
  const [live, setLive] = useState(0);
  const [pointed, setPointed] = useState<number | null>(null);
  const [hovers, setHovers] = useState(false);
  const [less, setLess] = useState(false);
  const [spin, setSpin] = useState<Spin | null>(null);
  const timers = useRef<number[]>([]);
  const deck = useRef<HTMLDivElement | null>(null);
  const calm = still || less;
  useEffect(() => {
    setLess(prefersLess());
    setHovers(!!window.matchMedia?.("(hover: hover) and (pointer: fine)").matches);
    return () => timers.current.forEach((id) => window.clearTimeout(id));
  }, []);
  // (the person's own draft leads the opening hand on "Everything" — the hand stays five; once dealt past, it is seen)
  const shown = first && mood === "all" && deal.no === 0 ? [first, ...deal.hand.filter((c) => c.key !== first.key)].slice(0, HAND) : deal.hand;

  // THE ONE IN THE MIDDLE (a phone's swipe deck): the card nearest the deck's centre is the one looked at
  useEffect(() => {
    const el = deck.current;
    if (!el) return;
    let raf = 0;
    const find = () => {
      const mid = el.scrollLeft + el.clientWidth / 2;
      let best = 0, bestD = Infinity;
      Array.from(el.children).forEach((k, i) => { const c = k as HTMLElement; const dd = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid); if (dd < bestD) { bestD = dd; best = i; } });
      setLive(best);
    };
    const onScroll = () => { window.cancelAnimationFrame(raf); raf = window.requestAnimationFrame(find); };
    el.addEventListener("scroll", onScroll, { passive: true });
    el.scrollLeft = 0;
    find();
    return () => { el.removeEventListener("scroll", onScroll); window.cancelAnimationFrame(raf); };
  }, [deal.no, mood, first?.key]);
  // (a mouse: the card pointed at is the one looked at; a finger: the one in the middle)
  const lookedAt = hovers ? pointed : (pointed ?? live);

  /** A NEW HAND: of this mood, with nothing already seen this visit — and, once the mood's deck has been seen whole, from
   *  the top again (and it says so). */
  const dealNew = (m: Mood, nextSeed: number) => {
    for (const c of shown) seen.current.add(c.key);
    let hand = dealIdeas(cards, { seed: nextSeed, mood: m, seen: seen.current, n: HAND });
    let over = false;
    if (!hand.length) { seen.current.clear(); over = true; hand = dealIdeas(cards, { seed: nextSeed, mood: m, n: HAND }); }
    setAgain(over);
    setPointed(null);
    setDeal((cur) => ({ no: cur.no + 1, seed: nextSeed, hand }));
  };
  const pickMood = (m: Mood) => { if (m === mood) return; setMood(m); dealNew(m, deal.seed + 1); };
  const pitch = () => { setPitches((p) => p + 1); dealNew(mood, deal.seed + 1); };

  /** JUST PICK ONE FOR ME: the names flick past, each in its own glow, slow, and land; the card it landed on is shown big
   *  for a beat — and you are walked in. Under less motion: straight in. */
  const pickOne = () => {
    const pool = spinPool(cards, mood);
    if (!pool.length || spin) return;
    const land = pool[Math.floor(Math.random() * pool.length)];
    if (calm) { onMake(land); return; }
    const nameOf = (c: DeckCard) => (c.whose || t(c.where));
    const all = pool.map((c) => ({ name: nameOf(c), glow: glowOf(c.house) })).filter((x, i, list) => list.findIndex((y) => y.name === x.name) === i);
    const order = [...all].sort(() => Math.random() - 0.5);
    const steps = [60, 60, 65, 70, 75, 85, 95, 110, 130, 155, 190, 240];
    const names = [...steps.slice(1).map((_, k) => order[k % order.length]), { name: nameOf(land), glow: glowOf(land.house) }];
    setSpin({ names, at: 0, land, landed: false });
    let at = 0;
    let wait = 0;
    steps.forEach((ms, k) => {
      wait += ms;
      if (k === steps.length - 1) return;
      timers.current.push(window.setTimeout(() => { at += 1; setSpin((s) => (s ? { ...s, at } : s)); }, wait));
    });
    timers.current.push(window.setTimeout(() => setSpin((s) => (s ? { ...s, landed: true } : s)), wait + 120));
    timers.current.push(window.setTimeout(() => { onMake(land); }, wait + 1300));
  };
  const stopSpin = () => { timers.current.forEach((id) => window.clearTimeout(id)); timers.current = []; setSpin(null); };
  useEffect(() => {
    if (!spin) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") stopSpin(); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [!!spin]); // eslint-disable-line react-hooks/exhaustive-deps

  const nudge = pitches >= 3;
  const spinName = spin ? spin.names[Math.min(spin.at, spin.names.length - 1)] : null;
  // (the name, its "?" drawn apart — "¿No sabes?", "不知道？" — so the mark can flicker like a sign)
  const named = t("Don't know?").trim();
  const mark = /[?？؟]$/.test(named) ? named.slice(-1) : "";
  return (
    <div className={`dk${look === "ticket" ? " is-ticket" : ""}${calm ? " is-still" : ""}`}>
      <header className="dk-head">
        <a className="dk-back" href="/web" onClick={(e) => { if (!plainTap(e)) return; e.preventDefault(); onHome(); }}><span aria-hidden="true">‹</span> {t("Home")}</a>
        {/* (the name is said whole for a screen reader; the "?" is drawn apart, to flicker like a sign) */}
        <h1 className="dk-title" aria-label={named}><span aria-hidden="true">{mark ? named.slice(0, -1) : named}{mark ? <i className="dk-q">{mark}</i> : null}</span></h1>
        <p className="dk-line">{t("We'll pitch you something. Tap one and you're in.")}</p>
      </header>

      <div className="dk-moods" role="group" aria-label={t("What are you in the mood for?")}>
        {MOODS.map((m) => (
          <button type="button" key={m.key} data-mood={m.key} className={`dk-mood${mood === m.key ? " on" : ""}`} aria-pressed={mood === m.key}
            onClick={(e) => { e.currentTarget.scrollIntoView?.({ block: "nearest", inline: "nearest", behavior: calm ? "auto" : "smooth" }); pickMood(m.key); }}>{t(m.name)}</button>
        ))}
      </div>

      <div className="dk-table">
        <div ref={deck} key={`${deal.no}:${mood}`} className="dk-deck" role="list" aria-label={t("Ideas")} data-n={shown.length}>
          {shown.map((c, i) => {
            // (its place in a wide screen's fanned hand: how far from the middle, and that squared — the arc)
            const d = i - (shown.length - 1) / 2;
            return (
              <div key={c.key} role="listitem" className="dk-slot" style={{ ["--i" as string]: i, ["--d" as string]: d, ["--dd" as string]: d * d } as CSSProperties}>
                <IdeaCard c={c} i={i} live={lookedAt === i} calm={calm} eager={i < 2} onLook={setPointed} onMake={onMake} t={t} />
              </div>
            );
          })}
        </div>
        <div className="dk-dots" aria-hidden="true">{shown.map((c, i) => <i key={c.key} className={live === i ? "on" : undefined} />)}</div>
      </div>
      {again ? <p className="dk-again" role="status">{t("That's every idea — here they come again.")}</p> : null}

      {/* (the two ways on stay in a phone's first screen — and the push after three re-deals is said ON them, a bubble over
          the dice, so it never lands below the fold) */}
      <div className="dk-acts">
        <button type="button" className="dk-more" onClick={pitch}><span className="dk-shuf">{SHUFFLE}</span>{t("Pitch me more")}</button>
        <button type="button" key={nudge ? "nudge" : "calm"} className={`dk-pick${nudge ? " is-nudge" : ""}`} onClick={pickOne}><span className="dk-die">{DICE}</span>{t("Pick for me")}</button>
        {nudge ? <p className="dk-push" role="status">{t("Can't pick? Let us choose")}</p> : null}
      </div>
      <p className="dk-fine">{t("Nothing is made or spent until you press Start or Generate in there.")}</p>

      {/* THE SPIN: the names flick past in their own glow, and land */}
      {spin && spinName ? (
        <div className={`dk-spin${spin.landed ? " is-land" : ""}`} role="dialog" aria-modal="true" aria-label={t("Pick for me")} onClick={spin.landed ? () => { stopSpin(); onMake(spin.land); } : stopSpin}>
          <div className="dk-spin-in">
            <span className="dk-spin-eyebrow">{spin.landed ? t("Here we go") : t("Picking one for you…")}</span>
            <b key={spin.at} className="dk-spin-name" style={{ ["--g" as string]: spinName.glow } as CSSProperties}>{spinName.name}</b>
            {spin.landed ? (
              <span className="dk-spin-card">
                <span className="dk-pic"><img src={spin.land.still} alt="" decoding="async" onError={hide} /></span>
                <b className="dk-idea">{spin.land.own ? spin.land.idea : t(spin.land.idea)}</b>
              </span>
            ) : null}
            <span className="dk-sr" aria-live="assertive">{spin.landed ? `${spinName.name}: ${spin.land.own ? spin.land.idea : t(spin.land.idea)}` : ""}</span>
          </div>
        </div>
      ) : null}
    </div>
  );
}

/* THE DECK'S OWN SHEET. Every rule names the deck (.dk) — it restyles nothing of the app's — and its resting state is the
 * finished page. Phone first: one column, 16px in from each side, a swipe deck that bleeds to the screen's edges and
 * scrolls inside itself (the page never scrolls sideways); taps 44px and up; nothing smaller than 10.5px. */
export const DONT_KNOW_CSS = `
.dk{--dk-ink:#14201A;--dk-cream:#F6F1E2;--dk-cream2:#EFE7D2;--dk-gold:#E7C879;--dk-gold2:#F3D98C;--dk-green:#0C7A46;--dk-mute:#A9B8AE;--dk-night:#0A1C13;
  position:relative;max-width:1180px;margin:0 auto;padding:6px 0 28px;color:#F4F1E6;font-family:Poppins,system-ui,sans-serif;}
.dk *{box-sizing:border-box;}
.dk a:focus-visible,.dk button:focus-visible{outline:3px solid var(--dk-gold);outline-offset:3px;}
.dk .dk-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;}
/* the head: the way home, the name — cream with a gold glow, like a house's — and one line */
.dk .dk-head{display:flex;flex-direction:column;align-items:flex-start;gap:2px;}
.dk .dk-back{display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:0 14px 0 10px;margin-inline-start:-10px;border-radius:99px;color:#D8CFBA;text-decoration:none;font:600 14px/1 Poppins,system-ui,sans-serif;}
.dk .dk-back span{font-size:20px;line-height:1;margin-top:-2px;}
.dk .dk-title{margin:2px 0 0;font:900 clamp(40px,11vw,84px)/.95 Poppins,system-ui,sans-serif;letter-spacing:-.01em;text-transform:uppercase;
  background:linear-gradient(180deg,#FFF8E4 18%,#F3D98C 62%,#C9A24E);-webkit-background-clip:text;background-clip:text;color:transparent;
  filter:drop-shadow(0 0 1.5px rgba(231,200,121,.7)) drop-shadow(0 0 22px rgba(231,200,121,.38));}
.dk .dk-q{display:inline-block;font-style:normal;margin-inline-start:.04em;background:linear-gradient(180deg,#FFF8E4 18%,#F3D98C 62%,#C9A24E);-webkit-background-clip:text;background-clip:text;color:transparent;animation:dkSign 7s steps(1) infinite;}
.dk .dk-line{margin:8px 0 0;font:500 15px/1.4 Poppins,system-ui,sans-serif;color:#D8CFBA;max-width:34em;text-wrap:balance;}
/* the moods: one row that scrolls inside itself */
.dk .dk-moods{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;margin:16px -16px 0;padding:2px 16px 6px;scroll-padding-inline:16px;}
.dk .dk-moods::-webkit-scrollbar{display:none;}
.dk .dk-mood{flex:none;min-height:44px;padding:0 16px;border:0;border-radius:99px;cursor:pointer;white-space:nowrap;font:600 14px/1 Poppins,system-ui,sans-serif;color:#E9E3D2;background:rgba(244,241,230,.07);box-shadow:inset 0 0 0 1px rgba(231,200,121,.28);transition:background .2s ease,color .2s ease,box-shadow .2s ease;}
.dk .dk-mood.on{color:var(--dk-ink);background:var(--dk-cream);box-shadow:0 0 0 1px var(--dk-cream),0 6px 18px -8px rgba(231,200,121,.8);}
/* THE TABLE: a pool of light the cards lie in */
.dk .dk-table{position:relative;margin-top:14px;}
.dk .dk-table::before{content:"";position:absolute;z-index:0;left:4%;top:4%;width:92%;height:86%;border-radius:50%;background:radial-gradient(ellipse 50% 50% at 50% 50%,rgba(231,200,121,.16),rgba(12,122,70,.1) 45%,transparent 70%);pointer-events:none;animation:dkPool 9s ease-in-out infinite alternate;}
/* a PHONE: a swipe deck, bleeding to the screen's edges, the card in the middle in front */
.dk .dk-deck{--cw:min(76vw,300px);position:relative;z-index:1;display:flex;gap:14px;overflow-x:auto;overscroll-behavior-x:contain;scroll-snap-type:x mandatory;scrollbar-width:none;padding:10px calc(50% - var(--cw) / 2) 18px;}
.dk .dk-deck::-webkit-scrollbar{display:none;}
@media(max-width:760px){.dk .dk-deck{margin-inline:calc(50% - 50vw);padding-inline:calc(50vw - var(--cw) / 2);}}
.dk .dk-slot{flex:none;scroll-snap-align:center;scroll-snap-stop:always;}
.dk .dk-card{position:relative;display:flex;flex-direction:column;width:var(--cw);padding:8px 8px 12px;border-radius:22px;background:linear-gradient(180deg,var(--dk-cream),var(--dk-cream2));color:var(--dk-ink);
  box-shadow:0 22px 44px -22px rgba(0,0,0,.85),0 0 0 1px rgba(231,200,121,.3);transition:transform .35s cubic-bezier(.2,.8,.2,1),opacity .35s ease,box-shadow .35s ease;opacity:.7;transform:scale(.94);
  animation:dkDeal .62s cubic-bezier(.2,.9,.25,1.05) both;animation-delay:calc(var(--i) * 75ms);}
.dk .dk-card.is-live{opacity:1;transform:none;box-shadow:0 26px 50px -20px rgba(0,0,0,.9),0 0 0 1px rgba(231,200,121,.65),0 0 34px -6px rgba(231,200,121,.45);}
.dk .dk-pic{position:relative;display:block;aspect-ratio:4 / 5;max-height:min(375px,38svh);width:100%;border-radius:15px;overflow:hidden;background:#0E2A1C;}
/* (a phone: the picture gives way, so the whole pitch AND both ways on — "Pitch me more", "Pick for me" — are in the first
   screen of a 390 x 844 phone) */
@media(max-width:479px){.dk .dk-pic{max-height:min(375px,25svh);}}
.dk .dk-pic img,.dk .dk-pic video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;}
.dk .dk-card.is-live .dk-pic img{animation:dkBreathe 9s ease-in-out infinite alternate;}
.dk .dk-clip{opacity:0;transition:opacity .4s ease;}
.dk .dk-clip.is-live{opacity:1;}
.dk .dk-lock{position:absolute;inset:0;display:grid;place-items:center;color:var(--dk-cream);background:rgba(10,28,19,.55);}
.dk .dk-lock svg{width:34px;height:34px;}
/* the camera a special is filmed on, over its picture */
.dk .dk-look-cctv img{filter:grayscale(.75) contrast(1.2) brightness(1.05);}
.dk .dk-look-vhs img{filter:sepia(.35) saturate(1.35) contrast(1.1) hue-rotate(-8deg);}
.dk .dk-look-cctv::after,.dk .dk-look-vhs::after{content:"";position:absolute;z-index:2;inset:0;background:repeating-linear-gradient(0deg,rgba(0,0,0,.18) 0 1px,transparent 1px 3px);pointer-events:none;}
.dk .dk-look-phone::after{content:"";position:absolute;z-index:2;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 2px rgba(255,255,255,.12),inset 0 0 30px rgba(0,0,0,.55);pointer-events:none;}
.dk .dk-body{display:flex;flex:1;flex-direction:column;gap:6px;padding:12px 6px 0;}
.dk .dk-where{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;font:700 10.5px/1.35 Inter,system-ui,sans-serif;letter-spacing:.11em;text-transform:uppercase;color:var(--dk-green);}
/* (the WHOLE pitch, never cut mid-sentence: the hook is often its last words) */
.dk .dk-idea{display:block;min-height:calc(1.32em * 3);font:600 16px/1.32 Poppins,system-ui,sans-serif;color:var(--dk-ink);text-wrap:pretty;}
.dk .dk-idea::first-letter{text-transform:uppercase;}
.dk .dk-stub{display:block;margin-top:auto;padding-top:8px;}
.dk .dk-make{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:48px;border:0;border-radius:14px;cursor:pointer;font:800 15.5px/1 Poppins,system-ui,sans-serif;color:var(--dk-ink);
  background:linear-gradient(180deg,var(--dk-gold2),var(--dk-gold));box-shadow:inset 0 -2px 0 rgba(20,32,26,.14),0 8px 18px -10px rgba(176,133,38,.9);transition:filter .15s ease,transform .15s ease;}
.dk .dk-make span{font-size:20px;margin-top:-2px;}
.dk .dk-make:active{transform:scale(.98);}
.dk .dk-card.is-locked .dk-make{background:transparent;box-shadow:inset 0 0 0 2px var(--dk-ink);}
/* THE TICKET (his pick between the two looks): the button is the ticket's stub, torn along a perforation */
.dk.is-ticket .dk-card{padding-bottom:0;-webkit-mask:radial-gradient(circle 11px at 0 calc(100% - 74px),transparent 98%,#000) left / 51% 100% no-repeat,radial-gradient(circle 11px at 100% calc(100% - 74px),transparent 98%,#000) right / 51% 100% no-repeat;mask:radial-gradient(circle 11px at 0 calc(100% - 74px),transparent 98%,#000) left / 51% 100% no-repeat,radial-gradient(circle 11px at 100% calc(100% - 74px),transparent 98%,#000) right / 51% 100% no-repeat;}
.dk.is-ticket .dk-stub{margin:auto -8px 0;padding:12px 14px 13px;border-top:2px dashed rgba(20,32,26,.22);background:linear-gradient(180deg,#F1E6C6,#EADBB2);border-radius:0 0 22px 22px;}
.dk.is-ticket .dk-body{padding-bottom:0;}
/* the dots under a phone's deck */
.dk .dk-dots{display:flex;justify-content:center;gap:8px;margin-top:2px;}
.dk .dk-dots i{width:7px;height:7px;border-radius:50%;background:rgba(244,241,230,.28);transition:background .25s ease,transform .25s ease;}
.dk .dk-dots i.on{background:var(--dk-gold);transform:scale(1.25);box-shadow:0 0 8px rgba(231,200,121,.8);}
.dk .dk-again{margin:12px 0 0;text-align:center;font:600 13.5px/1.4 Poppins,system-ui,sans-serif;color:var(--dk-gold);}
/* the two ways on */
.dk .dk-acts{position:relative;display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px;}
/* (after three re-deals: a gold bubble over the dice, pointing at them — it covers nothing that can be tapped) */
.dk .dk-push{position:absolute;z-index:2;right:0;bottom:calc(100% + 9px);margin:0;padding:7px 12px;border-radius:12px;white-space:nowrap;font:700 13px/1.2 Poppins,system-ui,sans-serif;color:var(--dk-ink);background:var(--dk-gold2);box-shadow:0 10px 24px -10px rgba(0,0,0,.8);pointer-events:none;animation:dkRise .45s ease-out both;}
.dk .dk-push::after{content:"";position:absolute;right:28%;top:100%;border:7px solid transparent;border-top-color:var(--dk-gold2);border-bottom:0;}
.dk .dk-more,.dk .dk-pick{display:flex;align-items:center;justify-content:center;gap:8px;min-height:52px;padding:0 12px;border:0;border-radius:16px;cursor:pointer;font:700 14.5px/1.15 Poppins,system-ui,sans-serif;text-align:center;}
.dk .dk-more{color:var(--dk-cream);background:rgba(244,241,230,.06);box-shadow:inset 0 0 0 1.5px rgba(244,241,230,.4);}
.dk .dk-pick{color:#FFF8E4;background:linear-gradient(180deg,#12A85E,var(--dk-green));box-shadow:inset 0 -2px 0 rgba(0,0,0,.18),0 10px 22px -12px rgba(18,168,94,.9);}
.dk .dk-more svg,.dk .dk-pick svg{flex:none;}
.dk .dk-more:active .dk-shuf{display:inline-flex;animation:dkFlip .35s ease;}
.dk .dk-pick.is-nudge{animation:dkNudge 1.1s ease-in-out 1 both;}
.dk .dk-pick.is-nudge .dk-die{display:inline-flex;animation:dkRoll 1.1s ease-in-out 1 both;}
.dk .dk-fine{margin:14px 0 0;text-align:center;font:500 12px/1.45 Inter,system-ui,sans-serif;color:var(--dk-mute);}
/* THE SPIN */
.dk .dk-spin{position:fixed;inset:0;z-index:90;display:grid;place-items:center;padding:24px 16px;background:radial-gradient(circle at 50% 42%,rgba(12,122,70,.38),rgba(4,10,7,.95) 72%);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);animation:dkFade .2s ease-out both;cursor:pointer;}
.dk .dk-spin-in{display:flex;flex-direction:column;align-items:center;gap:14px;text-align:center;max-width:100%;}
.dk .dk-spin-eyebrow{font:700 12px/1 Inter,system-ui,sans-serif;letter-spacing:.18em;text-transform:uppercase;color:var(--dk-mute);}
.dk .dk-spin-name{display:block;max-width:92vw;overflow-wrap:anywhere;font:900 clamp(40px,13vw,104px)/1 Poppins,system-ui,sans-serif;text-transform:uppercase;color:#FFF6DC;text-shadow:0 0 2px var(--g),0 0 18px var(--g),0 0 46px var(--g);animation:dkTick .09s ease-out both;}
.dk .dk-spin.is-land .dk-spin-name{animation:dkLand .5s cubic-bezier(.2,.9,.25,1.2) both;}
.dk .dk-spin-card{display:flex;flex-direction:column;gap:10px;width:min(78vw,300px);padding:8px 8px 14px;border-radius:22px;background:var(--dk-cream);color:var(--dk-ink);box-shadow:0 30px 60px -20px #000,0 0 40px -6px rgba(231,200,121,.6);animation:dkLand .55s cubic-bezier(.2,.9,.25,1.15) .08s both;}
.dk .dk-spin-card .dk-pic{aspect-ratio:16 / 11;}
.dk .dk-spin-card .dk-idea{min-height:0;padding:0 6px;font-size:15.5px;text-align:start;}
/* A WIDE SCREEN: a fanned hand of five — the one pointed at lifts out of the hand and plays */
@media(min-width:1024px){
  /* (the name on the left and the two ways on beside it, on the right; the moods under them; the hand under all — so a
     laptop's screen holds the whole of it) */
  .dk{display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"head acts" "moods moods" "table table" "again again" "fine fine";column-gap:28px;padding-top:10px;}
  .dk .dk-head{grid-area:head;}
  .dk .dk-title{font-size:clamp(48px,5.4vw,72px);}
  .dk .dk-acts{grid-area:acts;align-self:end;display:flex;flex-direction:column;gap:10px;margin:0 0 4px;}
  .dk .dk-more,.dk .dk-pick{min-width:250px;padding:0 22px;}
  .dk .dk-push{position:static;align-self:flex-end;white-space:normal;}
  .dk .dk-push::after{display:none;}
  .dk .dk-moods{grid-area:moods;flex-wrap:wrap;overflow:visible;margin:18px 0 0;padding:0;}
  .dk .dk-table{grid-area:table;margin-top:6px;}
  .dk .dk-again{grid-area:again;}
  .dk .dk-fine{grid-area:fine;margin-top:6px;}
  /* (a laptop of 800px holds the whole hand: a shorter picture, a gentler arc — every card's button above the fold) */
  .dk .dk-deck{--cw:228px;display:block;height:468px;overflow:visible;padding:0;margin:0 auto;max-width:1100px;scroll-snap-type:none;}
  .dk .dk-slot{position:absolute;left:50%;top:26px;width:var(--cw);translate:-50% 0;z-index:calc(10 - var(--dd));}
  .dk .dk-pic{max-height:200px;}
  .dk .dk-idea{font-size:15px;}
  .dk .dk-card{opacity:1;transform-origin:50% 120%;transform:translateX(calc(var(--d) * 212px)) translateY(calc(var(--dd) * 5px)) rotate(calc(var(--d) * 4deg));}
  .dk .dk-card.is-live{transform:translateX(calc(var(--d) * 212px)) translateY(-22px) rotate(0deg) scale(1.05);}
  .dk .dk-slot:has(.is-live){z-index:20;}
  .dk .dk-dots{display:none;}
}
@media(hover:hover){
  .dk .dk-mood:not(.on):hover{background:rgba(244,241,230,.13);}
  .dk .dk-make:hover{filter:brightness(1.05);}
  .dk .dk-more:hover{background:rgba(244,241,230,.12);}
  .dk .dk-pick:hover{filter:brightness(1.07);}
  .dk .dk-back:hover{background:rgba(244,241,230,.08);}
}
@keyframes dkDeal{0%{opacity:0;translate:0 70px;rotate:-6deg}60%{opacity:1}100%{opacity:1;translate:0 0;rotate:0deg}}
@keyframes dkBreathe{0%{scale:1}100%{scale:1.07}}
@keyframes dkPool{0%{translate:-4% 0;opacity:.8}100%{translate:4% 3%;opacity:1}}
@keyframes dkSign{0%,91%,100%{opacity:1}92%{opacity:.25}93%{opacity:1}95%{opacity:.4}96%{opacity:1}}
@keyframes dkRise{0%{opacity:0;translate:0 6px}100%{opacity:1;translate:0 0}}
@keyframes dkFlip{0%{rotate:0deg}100%{rotate:180deg}}
@keyframes dkNudge{0%,100%{scale:1}20%{scale:1.06}40%{scale:.98}60%{scale:1.04}80%{scale:1}}
@keyframes dkRoll{0%{rotate:0deg}100%{rotate:360deg}}
@keyframes dkFade{0%{opacity:0}100%{opacity:1}}
@keyframes dkTick{0%{opacity:.2;translate:0 30%;filter:blur(2px)}100%{opacity:1;translate:0 0;filter:none}}
@keyframes dkLand{0%{opacity:0;scale:.7}100%{opacity:1;scale:1}}
/* less motion (or a photograph): the finished page — nothing dealt, breathing, flickering or spinning */
.dk.is-still *,.dk.is-still *::before,.dk.is-still *::after{animation:none !important;transition:none !important;}
@media(prefers-reduced-motion:reduce){.dk *,.dk *::before,.dk *::after{animation:none !important;transition:none !important;}}
`;
