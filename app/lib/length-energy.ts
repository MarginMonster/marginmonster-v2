/* THE LENGTH SLIDER'S ENERGY — one colour per stop, and more life the farther it goes.
 *
 * The owner, 2026-11-30, of the Length slider: "it looks good but needs to be uniquely colored and 'energy'
 * feeling the farther it goes" — like an effort dial whose every stop has its own colour and whose top end
 * glows and shimmers.
 *
 * ONE RAMP (LENGTH_RAMP): calm brand green, a brighter lime green, gold, hot orange, then an electric
 * magenta into violet. A stop's colour is read off it by where the stop sits (0…1), so a strip of 3 stops
 * and a strip of 23 both run the whole ramp — nothing is written per stop.
 *
 * WORDS ARE NEVER SET IN THE RAMP COLOUR ITSELF (gold on cream cannot be read): `text` is the colour
 * darkened until it is 4.5:1 on the slider's cream card and on its own pale wash; `lite` is it lightened
 * until it is 4.5:1 on the dark room. Fills and glows take the colour as it is.
 *
 * Pure, no imports: the component (components/film/LengthSlider.tsx) and tests/length-energy.test.ts both
 * read it. LENGTH_ENERGY_CSS is the look, drawn over the film kit's own rules for the slider (which it
 * does not replace: sizes, the 44px thumb, the strip's direction all stay there). */

/** The ramp: [where along the strip 0…1, colour]. The first is the brand green. */
export const LENGTH_RAMP: ReadonlyArray<readonly [number, string]> = [
  [0, "#0C7A46"],
  [0.25, "#3DBF4E"],
  [0.5, "#F0B41C"],
  [0.72, "#FF6B1A"],
  [0.88, "#F0249B"],
  [1, "#9B4DFF"],
];

type Rgb = [number, number, number];
const rgbOf = (hex: string): Rgb => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as Rgb;
const hexOf = (c: Rgb) => "#" + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("").toUpperCase();
const mix = (a: Rgb, b: Rgb, k: number): Rgb => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];

/** The ramp's colour at a place along the strip (0…1), as #RRGGBB. */
export function rampAt(at: number): string {
  const x = Math.max(0, Math.min(1, Number.isFinite(at) ? at : 0));
  for (let i = 0; i < LENGTH_RAMP.length - 1; i++) {
    const [a, ca] = LENGTH_RAMP[i];
    const [b, cb] = LENGTH_RAMP[i + 1];
    if (x <= b) return hexOf(mix(rgbOf(ca), rgbOf(cb), b > a ? (x - a) / (b - a) : 0));
  }
  return LENGTH_RAMP[LENGTH_RAMP.length - 1][1];
}

/** One colour per stop, for a strip of `n` stops. */
export function lengthRamp(n: number): string[] {
  const count = Math.max(1, Math.floor(n) || 1);
  return Array.from({ length: count }, (_, i) => rampAt(count > 1 ? i / (count - 1) : 0));
}

/** How far apart two colours are to the eye (WCAG contrast, 1…21). */
export function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bl] = rgbOf(hex).map((v) => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** What the slider's card is made of (film-kit-style.ts, .fk-len), and the dark room round it. */
export const LENGTH_CREAM = "#FBF8EF";
export const LENGTH_DARK = "#0C2217";
const INK = "#14201A";
const PAPER = "#FFFDF7";

/** `from`, moved toward `to` only as far as it takes to read (4.5:1) on every one of `on`. */
function readable(from: string, to: string, on: string[]): string {
  for (let k = 0; k <= 1.0001; k += 0.04) {
    const c = hexOf(mix(rgbOf(from), rgbOf(to), Math.min(1, k)));
    if (on.every((bg) => contrast(c, bg) >= 4.5)) return c;
  }
  return to;
}

export type LengthEnergy = {
  /** The stop's own colour: fills, the thumb, glows. */
  color: string;
  /** That colour for WORDS on the cream card (4.5:1 or better). */
  text: string;
  /** That colour for words on the dark room (4.5:1 or better). */
  lite: string;
  /** A pale wash of it, for the pill behind the count. */
  wash: string;
  /** 0 at the first stop … 1 at the last. */
  energy: number;
  /** The upper third: a slow sheen runs along the fill. */
  hot: boolean;
  /** The last stop: a livelier shimmer, and the thumb breathes. */
  max: boolean;
};

/** Everything the look needs for stop `i` of `n`. */
export function lengthEnergy(i: number, n: number): LengthEnergy {
  const count = Math.max(1, Math.floor(n) || 1);
  const at = Math.max(0, Math.min(count - 1, Math.floor(i) || 0));
  const energy = count > 1 ? at / (count - 1) : 0;
  const color = rampAt(energy);
  const wash = hexOf(mix(rgbOf("#FFFFFF"), rgbOf(color), 0.13));
  return {
    color,
    text: readable(color, INK, ["#FFFFFF", LENGTH_CREAM, wash]),
    lite: readable(color, PAPER, [LENGTH_DARK, INK]),
    wash,
    energy,
    hot: count > 1 && energy >= 2 / 3,
    max: count > 1 && at === count - 1,
  };
}

/** The ramp laid along the WHOLE strip (22px in from either end, where the first and last thumbs sit), so
 *  the lit part shows it from the first stop's colour to the stop it has reached. */
const RAMP_STOPS = LENGTH_RAMP.map(([at, c]) => `${c} calc(22px + (100% - 44px) * ${at})`).join(",");

/** The look. Every rule starts with .fk-len, one class heavier than the kit's own, so it wins wherever
 *  the two sheets land on the page. Motion is transforms and opacity only, and all of it stops under
 *  prefers-reduced-motion (the colours and the still glow stay). */
export const LENGTH_ENERGY_CSS = `
.fk-len{--len-c:#0C7A46;--len-t:#0C7A46;--len-w:#EAF6EF;--len-e:0;}
.fk-len .fk-len-time{color:var(--len-t);--len-pop:1.05;transform-origin:0 70%;animation:fk-len-pop .18s ease-out 1;}
.fk-len .fk-len-count{background:var(--len-w);border-color:var(--len-c);color:var(--len-t);}
.fk-len .fk-len-lit{overflow:hidden;
  background:linear-gradient(90deg,#0C7A46,var(--len-c));
  background:repeating-linear-gradient(90deg,rgba(0,0,0,.22) 0 1.5px,transparent 1.5px 32px),linear-gradient(180deg,rgba(255,255,255,.3),rgba(255,255,255,0) 55%,rgba(0,0,0,.14)),linear-gradient(90deg,${RAMP_STOPS}) 0 0 / 100cqw 100% no-repeat;
  box-shadow:0 0 calc(7px + 13px * var(--len-e)) calc(-1px + 3px * var(--len-e)) var(--len-c);}
.fk-len .fk-len-lit::before{content:"";position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0 21px,rgba(255,255,255,.55) 21px 23px,transparent 23px 44px);opacity:0;}
.fk-len .fk-len-lit::after{content:"";position:absolute;top:0;bottom:0;left:0;width:64px;background:linear-gradient(100deg,transparent,rgba(255,255,255,.7),transparent);transform:translateX(-70px);opacity:0;}
.fk-len.is-hot .fk-len-lit::after{opacity:calc(.3 + .5 * var(--len-e));animation:fk-len-sheen 3.6s linear infinite;}
.fk-len.is-max .fk-len-lit::after{opacity:.95;animation-duration:1.9s;}
.fk-len.is-max .fk-len-lit::before{opacity:.3;animation:fk-len-twinkle 1.3s ease-in-out infinite alternate;}
.fk-len .fk-len-thumb{border:0;background:none;box-shadow:none;}
.fk-len .fk-len-knob{position:absolute;inset:0;border:3px solid #FFFDF7;border-radius:9px;--len-pop:1.12;
  background:linear-gradient(180deg,rgba(64,214,142,.5),rgba(12,122,70,.5));
  background:linear-gradient(180deg,color-mix(in srgb,var(--len-c) 42%,transparent),color-mix(in srgb,var(--len-c) 70%,transparent));
  box-shadow:0 0 0 1.5px var(--len-c),0 8px 16px -4px rgba(20,32,26,.55),0 0 calc(3px + 19px * var(--len-e)) calc(3.5px * var(--len-e)) var(--len-c);
  animation:fk-len-pop .18s ease-out 1;}
.fk-len .fk-len-knob::after{content:"";position:absolute;inset:-8px;border:2px solid var(--len-c);border-radius:15px;opacity:0;}
.fk-len.is-max .fk-len-knob::after{animation:fk-len-pulse 1.7s ease-out infinite;}
.fk-len .fk-len-ticks span.is-on{color:var(--fk-ink2);}
.fk-len .fk-len-ticks span.is-on::before{top:-9px;width:3px;height:7px;margin-left:-1.5px;border-radius:2px;background:var(--len-k,#0C7A46);}
.fk-len.is-off .fk-len-lit::before,.fk-len.is-off .fk-len-lit::after,.fk-len.is-off .fk-len-knob::after{animation:none;opacity:0;}
@keyframes fk-len-pop{0%{transform:scale(1);}45%{transform:scale(var(--len-pop,1.1));}100%{transform:scale(1);}}
@keyframes fk-len-sheen{0%{transform:translateX(-70px);}75%,100%{transform:translateX(100cqw);}}
@keyframes fk-len-twinkle{0%{opacity:.12;}100%{opacity:.55;}}
@keyframes fk-len-pulse{0%{opacity:.75;transform:scale(.9);}100%{opacity:0;transform:scale(1.16);}}
@media (prefers-reduced-motion:reduce){
  .fk-len .fk-len-time,.fk-len .fk-len-knob,.fk-len .fk-len-knob::after,.fk-len .fk-len-lit::before,.fk-len .fk-len-lit::after{animation:none !important;transition:none !important;}
  .fk-len .fk-len-lit::after,.fk-len .fk-len-knob::after{opacity:0 !important;}
}
`;
