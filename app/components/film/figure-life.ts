/* THE CAST, STANDING ABOUT — one behaviour for every full-body figure (the hub's line-up, the rooms, the houses):
 * they face you and drift a little from side to side; hovered or tapped, they turn round once. */
import { useEffect, useState, type RefObject } from "react";
import { spinFrame, type Spin } from "../../lib/presenter-kits";

/** THE DRIFT: how far to each side a figure moves (percent of its own width), and one way across. */
export const DRIFT_PCT = 1.8;
export const DRIFT_MS = 3200;
/** the one turn a hover or a tap asks for */
export const ONCE_MS = 2400;

/** THEY STAND STILL (the owner, 2026-12-29: "the 3D spin on hover (no want this) and the slight sway? No more. Its try
 *  hard. The simpler room like the soaps seems to be better"): no drift, no turn. Pointed at, a figure grows a little, in
 *  the room's own stylesheet — that is all. Both movements are kept below, off, so one word brings them back. */
export const FIGURES_MOVE: boolean = false;

/** (a viewer who asked for less motion: nobody moves, whatever the page says) */
const lessMotion = (): boolean => !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** `pic` is the figure; `lit`, where there is one, the same picture drawn again (a light on it, a reflection). */
export function useFigureLife(spin: Spin, pic: RefObject<HTMLImageElement | null>, lit: RefObject<HTMLImageElement | null> | null, o: { start: number; wait: number; calm: boolean; asleep?: boolean; front?: boolean }): void {
  const { start, wait, calm, asleep = false, front = false } = o;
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
    // (THE DRIFT — the owner, 2026-12-21: "the rotating cast in the hubs isn't looking good. Maybe just a subtle side to
    //  side movement": the front picture only, no frames swapped (they are 6° apart: a turn is a stutter). `translate` is
    //  its own property, so whatever `transform` places the figure is untouched; `wait` keeps two people out of step.)
    if (!FIGURES_MOVE) return;
    if (calm || asleep || front || !onScreen || lessMotion()) return;
    const moves = [pic.current, lit?.current].flatMap((el) => (el && typeof el.animate === "function"
      ? [el.animate([{ translate: `-${DRIFT_PCT}% 0` }, { translate: `${DRIFT_PCT}% 0` }], { duration: DRIFT_MS, delay: -(wait + DRIFT_MS / 2), direction: "alternate", iterations: Infinity, easing: "ease-in-out", composite: "add" })] : []));
    return () => moves.forEach((m) => m.cancel());
  }, [spin.base, wait, calm, asleep, front, onScreen]);
  // (ONE TURN WHEN ASKED — the same day: "Maybe on hover or tap they 360 once to keep it alive": the pointer coming on, or a
  //  tap, takes them round once and back to facing you. The turn's pictures are fetched then, and it starts only when all of
  //  them are decoded — never a stutter; asked again while turning, it is the same turn.)
  useEffect(() => {
    const el = pic.current;
    if (!FIGURES_MOVE) return;
    if (!el || calm || asleep || lessMotion()) return;
    const on: HTMLElement = el.closest<HTMLElement>("button,a,[role=button]") || el.parentElement || el;
    const n = spin.n;
    let alive = true, busy = false, raf = 0;
    let kept: HTMLImageElement[] | null = null;
    const show = (i: number) => { const src = spinFrame(spin, i); if (pic.current) pic.current.src = src; if (lit?.current) lit.current.src = src; };
    const turn = async () => {
      if (busy || n < 2) return;
      busy = true;
      if (!kept) {
        const got = Array.from({ length: n }, (_, i) => { const im = new Image(); im.decoding = "async"; im.src = spinFrame(spin, i); return im; });
        const ok = await Promise.all(got.map((im) => im.decode().then(() => true, () => false)));
        if (!alive) return;
        if (ok.includes(false)) { busy = false; return; }
        kept = got;
      }
      const t0 = performance.now();
      let was = 0;
      const tick = (now: number) => {
        const u = Math.min(1, Math.max(0, (now - t0) / ONCE_MS));
        const i = u >= 1 ? 0 : Math.floor((u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u)) * n) % n;
        if (i !== was) { was = i; show(start + i); }
        if (u < 1) raf = requestAnimationFrame(tick); else { show(start); busy = false; }
      };
      raf = requestAnimationFrame(tick);
    };
    const ask = () => { void turn(); };
    on.addEventListener("pointerenter", ask);
    on.addEventListener("click", ask);
    return () => { alive = false; cancelAnimationFrame(raf); on.removeEventListener("pointerenter", ask); on.removeEventListener("click", ask); };
  }, [spin.base, spin.q, spin.n, start, calm, asleep]); // eslint-disable-line react-hooks/exhaustive-deps
}
