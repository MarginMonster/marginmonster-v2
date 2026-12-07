/* THE GENRE HOUSES' OWN SHEET (lib/film-houses.ts; components/film/GenreHouseParts.tsx). Mounted by the page only while
 * a genre house is open, AFTER Horror's (FILM_HOUSE_CSS, which it never changes): every rule here begins
 * `.fh[data-scene` — a genre house's root, and never Horror's (Horror has no scene) — so it is more particular than
 * Horror's `.fh .x` and wins only in a genre house. Its keyframes are its own (gh…), never one of Horror's.
 *
 * What a house's block says: its glow (the name, the markers, the light), the line of light under its special door and
 * where that door's edge is in its photograph, the grade on its cast, where its lamp hangs in front of its name, what is
 * ALWAYS alive in it (`gh-a`), its one MOMENT (`gh-m`, while the house carries `data-moment`), and its ENTRANCE — its
 * own, over Horror's elements, done by Horror's own clock (2.1 s): the hall's light comes on at ~1 s, the name and the
 * cast after it, as in Horror. Every rule's resting state is the finished room; under less motion nothing moves. */
import { GENRE_HOUSES } from "../../lib/film-houses";

const rgb = (hex: string): string => {
  const h = hex.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)).join(" ");
};

/** A house's look, in percent of its photograph (1600 × 1986, Horror's layout): `lamp` the light hanging in front of its
 *  name (where, and the size of the hole the name has for it, in cqw); `mark` the thing over the special door its marker
 *  sits on in a wide hall (null: on the door's own words); `edge` the door's lit edge (the line of light, and its spill);
 *  `grade` what the cast are graded into the light with; `alive` what is always alive in it; `moment`/`cast` its moment
 *  in the set's plane and the cast's; `keys` its keyframes; `arrive` its entrance. */
type Look = {
  lamp: readonly [number, number, number, number];
  mark: readonly [number, number] | null;
  edge: readonly [number, number];
  grade: string;
  alive: string;
  moment: string;
  cast?: string;
  keys: string;
  arrive: string;
};

/* (each `arrive` is the black over the hall — .fh-black — and the flash — .fh-flash — in this house's own rhythm, about
   1.05 s, then Horror's own: the lights come on at .99 s, the name at 1 s, the cast one-two from 1.13 s) */
const LOOKS: Readonly<Record<string, Look>> = {
  drama: {
    lamp: [50, 24.6, 2.6, 4],
    mark: null,
    edge: [22.4, 56],
    grade: "sepia(.22) saturate(.92)",
    // THE GHOST LIGHT on the far stage: always burning — even when the work lamp goes out
    alive: "left:44%;top:41%;width:12%;height:12%;border-radius:50%;opacity:1;background:radial-gradient(circle,rgba(255,226,160,.75) 0,rgba(255,200,120,.28) 30%,transparent 70%);filter:brightness(calc(1 + (1 - var(--fh-lit)) * 7));animation:ghGhost 3.4s ease-in-out infinite;",
    moment: "left:30%;top:30%;width:40%;height:42%;background:radial-gradient(ellipse 50% 50% at 50% 40%,rgba(255,214,150,.35),transparent 70%);",
    keys: "@keyframes ghGhost{0%,100%{opacity:.85}40%{opacity:1}55%{opacity:.78}70%{opacity:.95}}@keyframes ghDramaM{0%{opacity:0}20%,80%{opacity:1}100%{opacity:0}}@keyframes ghDramaIn{0%,14%{opacity:1;-webkit-mask-image:none;mask-image:none}15%,44%{opacity:1;-webkit-mask-image:radial-gradient(ellipse 15% 24% at 35% 70%,transparent 0 55%,#000 100%);mask-image:radial-gradient(ellipse 15% 24% at 35% 70%,transparent 0 55%,#000 100%)}45%,74%{opacity:1;-webkit-mask-image:radial-gradient(ellipse 15% 24% at 65% 70%,transparent 0 55%,#000 100%);mask-image:radial-gradient(ellipse 15% 24% at 65% 70%,transparent 0 55%,#000 100%)}75%{opacity:.6;-webkit-mask-image:none;mask-image:none}100%{opacity:0;-webkit-mask-image:none;mask-image:none}}",
    arrive: ".fh[data-scene=drama].is-arriving .fh-black{animation:ghDramaIn 1.05s linear both;}",
  },
  comedy: {
    lamp: [50, 27.4, 5.2, 3.4],
    // (no marker on the camera over the door: in a wide hall the name stands over it, and the marker's line ran through
    //  the C of COMEDY — the review of 2026-12-06. The marker sits on the door's own words, as Drama's does)
    mark: null,
    edge: [22.4, 58],
    grade: "saturate(1.05) brightness(1.04)",
    // THE CAMERA'S BLUE LIGHT over the door — it keeps glowing while the hall's timer light is off
    alive: "left:13.6%;top:22.8%;width:2%;height:1.6%;border-radius:50%;opacity:1;background:radial-gradient(circle,rgba(120,190,255,1) 0,rgba(80,150,255,.5) 35%,transparent 70%);filter:brightness(calc(1 + (1 - var(--fh-lit)) * 7));animation:ghLed 2.2s ease-in-out infinite;",
    // THE LIFT ARRIVES: the light between its doors swells and settles — a ding (the owner, 2026-12-07: no flicker here)
    moment: "left:44%;top:37%;width:12%;height:32%;background:radial-gradient(ellipse 50% 50% at 50% 50%,rgba(235,248,255,.7),rgba(200,230,255,.22) 45%,transparent 75%);",
    keys: "@keyframes ghLed{0%,100%{opacity:.55}50%{opacity:1}}@keyframes ghDing{0%{opacity:0;scale:.9}18%{opacity:1;scale:1.06}40%{opacity:.75;scale:1}100%{opacity:0;scale:1}}@keyframes ghComedyIn{0%{opacity:1}100%{opacity:0}}@keyframes ghComedyName{0%{opacity:0;translate:0 -18%}55%{opacity:1;translate:0 4%}72%{translate:0 -2%;rotate:-1.2deg}86%{rotate:.8deg}100%{opacity:1;translate:0 0;rotate:0deg}}",
    arrive: ".fh[data-scene=comedy].is-arriving .fh-black{animation:ghComedyIn 1.05s cubic-bezier(.3,.7,.2,1) both;}.fh[data-scene=comedy].is-arriving .fh-title b{animation:ghComedyName .7s cubic-bezier(.2,.9,.3,1.2) 1s both;}",
  },
  thriller: {
    // (NO hole: the strip light is a bright tube behind the name, and its cage showed through the I's hole — "THR LLER".
    //  The name stands in front of it, edged dark — below — so all eight letters read)
    lamp: [50, 27, 0, 0],
    mark: [13.9, 25.6],
    edge: [17.8, 60],
    grade: "saturate(.72) hue-rotate(-8deg) brightness(.93)",
    // THE CAMERA'S RED LIGHT over the stairwell door
    alive: "left:13%;top:24.9%;width:1.8%;height:1.4%;border-radius:50%;opacity:1;background:radial-gradient(circle,rgba(255,80,60,1) 0,rgba(255,60,40,.45) 35%,transparent 70%);animation:ghBlinkRed 1.9s steps(1) infinite;",
    // HEADLIGHTS: a white band sweeps down the ramp and over the pillars (and over the cast, a step nearer)
    moment: "left:-30%;top:28%;width:60%;height:52%;background:linear-gradient(100deg,transparent 0,rgba(235,245,255,.0) 30%,rgba(235,245,255,.42) 50%,rgba(235,245,255,0) 70%,transparent 100%);",
    cast: "left:-30%;top:30%;width:60%;height:60%;background:linear-gradient(100deg,transparent 0,rgba(235,245,255,0) 32%,rgba(235,245,255,.3) 50%,rgba(235,245,255,0) 68%,transparent 100%);",
    keys: "@keyframes ghBlinkRed{0%{opacity:1}50%{opacity:.2}}@keyframes ghRB{0%,48%{filter:none}50%,98%{filter:hue-rotate(-140deg) saturate(1.5)}}@keyframes ghSweep{0%{opacity:0;translate:150% 0}15%{opacity:1}85%{opacity:1}100%{opacity:0;translate:-20% 0}}@keyframes ghThrillerIn{0%{opacity:1}14%{opacity:.45}22%{opacity:1}34%{opacity:.4}44%{opacity:1}58%{opacity:.15}63%{opacity:1}70%{opacity:.25}75%{opacity:.85}80%,100%{opacity:0}}@keyframes ghBeams{0%,10%{opacity:0}14%{opacity:.5}24%{opacity:0}31%{opacity:0}35%{opacity:.6}46%,100%{opacity:0}}@keyframes ghCut{0%,99%{opacity:0}100%{opacity:1}}",
    arrive: ".fh[data-scene=thriller].is-arriving .fh-black{animation:ghThrillerIn 1.05s linear both;}.fh[data-scene=thriller].is-arriving .fh-flash{background:radial-gradient(ellipse 30% 22% at 58% 46%,#fff,rgba(220,235,255,.4) 40%,transparent 75%);animation:ghBeams 1.05s linear both;}.fh[data-scene=thriller].is-arriving .fh-title b{animation:ghCut .02s linear 1s both;}",
  },
  romance: {
    lamp: [50, 23.8, 3, 3.8],
    mark: null,
    edge: [36.2, 50],
    grade: "sepia(.18) saturate(1.05)",
    // the rain on the big window catches the street's light
    alive: "left:40%;top:32%;width:24%;height:26%;opacity:1;background:radial-gradient(ellipse 50% 50% at 50% 50%,rgba(255,170,120,.14),transparent 70%);animation:ghRain 6s ease-in-out infinite;",
    // HEARTBEAT: the lamp pulses twice — ba-dum
    moment: "left:20%;top:4%;width:60%;height:48%;border-radius:50%;background:radial-gradient(circle,rgba(255,150,180,.5) 0,rgba(255,120,160,.18) 35%,transparent 68%);",
    keys: "@keyframes ghRain{0%,100%{opacity:.6}50%{opacity:1}}@keyframes ghBeat{0%{opacity:0;scale:.9}14%{opacity:1;scale:1.06}28%{opacity:.25;scale:.96}44%{opacity:.9;scale:1.04}70%,100%{opacity:0;scale:1}}@keyframes ghRomanceIn{0%{opacity:1}22%{opacity:.5}40%{opacity:.85}66%{opacity:.25}100%{opacity:0}}@keyframes ghBloom{0%{opacity:0;scale:.94;filter:blur(1.2cqw) brightness(1.8)}100%{opacity:1;scale:1;filter:brightness(1) blur(0) drop-shadow(0 0 max(1.5px,.2cqw) rgb(var(--gh-rgb) / .62)) drop-shadow(0 0 3.4cqw rgb(var(--gh-rgb) / .36))}}",
    arrive: ".fh[data-scene=romance].is-arriving .fh-black{animation:ghRomanceIn 1.05s ease-in-out both;}.fh[data-scene=romance].is-arriving .fh-title b{animation:ghBloom .8s ease-out .95s both;}",
  },
  fantasy: {
    lamp: [50, 25.4, 2.2, 3.2],
    mark: null,
    edge: [17.4, 62],
    grade: "sepia(.28) brightness(.95)",
    // the candles never quite hold still
    alive: "left:30%;top:6%;width:40%;height:32%;border-radius:50%;opacity:var(--fh-lit);background:radial-gradient(circle,rgba(255,200,120,.22) 0,rgba(255,170,90,.08) 40%,transparent 70%);animation:ghCandle 2.6s steps(6) infinite;",
    // THE DOOR BREATHES: the cold modern light under the old door brightens and stutters, like a tube waking up
    moment: "left:4%;top:40%;width:26%;height:52%;background:radial-gradient(ellipse 30% 50% at 52% 60%,rgba(235,246,255,.55),transparent 70%),radial-gradient(ellipse 60% 8% at 55% 96%,rgba(235,246,255,.5),transparent 100%);",
    keys: "@keyframes ghCandle{0%,100%{opacity:.8}20%{opacity:1}40%{opacity:.7}60%{opacity:.95}80%{opacity:.75}}@keyframes ghTube{0%{opacity:0}10%{opacity:.9}14%{opacity:.1}22%{opacity:1}26%{opacity:.3}34%,80%{opacity:1}100%{opacity:0}}@keyframes ghFantasyIn{0%,20%{opacity:1}26%{opacity:.86}30%{opacity:1}45%{opacity:.6}52%{opacity:.75}70%{opacity:.25}100%{opacity:0}}@keyframes ghSpark{0%,18%{opacity:0}22%{opacity:.5}30%{opacity:0}46%{opacity:.25}60%,100%{opacity:0}}",
    arrive: ".fh[data-scene=fantasy].is-arriving .fh-black{animation:ghFantasyIn 1.05s linear both;}.fh[data-scene=fantasy].is-arriving .fh-flash{background:radial-gradient(circle at 50% 22%,#ffd89a,rgba(255,190,110,.3) 10%,transparent 26%);animation:ghSpark 1.05s linear both;}",
  },
  scifi: {
    lamp: [50, 26.4, 4.2, 2.6],
    mark: [22.4, 29],
    edge: [29, 58],
    grade: "saturate(.82) hue-rotate(-12deg)",
    // the rack's little lights, blinking
    alive: "left:88%;top:34%;width:8%;height:36%;opacity:1;background:radial-gradient(circle at 20% 12%,rgba(90,255,150,.9) 0 .35%,transparent .8%),radial-gradient(circle at 60% 30%,rgba(255,200,80,.9) 0 .35%,transparent .8%),radial-gradient(circle at 35% 55%,rgba(90,255,150,.9) 0 .35%,transparent .8%),radial-gradient(circle at 70% 78%,rgba(90,255,150,.9) 0 .35%,transparent .8%);animation:ghRack 3.1s steps(1) infinite;",
    // SOMETHING IN THE SKY: a point of light crosses the stars in the door's porthole, stops, and blinks out
    moment: "left:18%;top:34.5%;width:5%;height:5%;border-radius:50%;overflow:hidden;background:radial-gradient(circle,rgba(220,255,250,1) 0 6%,rgba(120,255,240,.6) 12%,transparent 22%);",
    keys: "@keyframes ghRack{0%{opacity:1}33%{opacity:.4}66%{opacity:.85}}@keyframes ghUfo{0%{opacity:0;translate:-40% 30%}12%{opacity:1}55%{opacity:1;translate:10% -10%}70%{opacity:1;translate:10% -10%}74%{opacity:0}78%{opacity:1}82%,100%{opacity:0;translate:10% -10%}}@keyframes ghSciIn{0%,44%{opacity:1}45%,59%{opacity:.66}60%,74%{opacity:.33}75%,100%{opacity:0}}@keyframes ghRed{0%,8%{opacity:0}12%,44%{opacity:.2}60%,100%{opacity:0}}@keyframes ghScan{0%,74%{opacity:0;translate:0 -100%}76%{opacity:1}100%{opacity:0;translate:0 230%}}",
    arrive: ".fh[data-scene=scifi].is-arriving .fh-black{animation:ghSciIn 1.05s linear both;}.fh[data-scene=scifi].is-arriving .fh-flash{background:#ff2b22;animation:ghRed 1.05s linear both;}.fh[data-scene=scifi].is-arriving .gh-set .gh-m{display:block;left:0;top:0;width:100%;height:30%;border-radius:0;background:linear-gradient(180deg,transparent,rgba(80,255,240,.18) 80%,rgba(160,255,250,.6) 98%,transparent);animation:ghScan 1.3s linear both;}",
  },
  action: {
    lamp: [50, 24.4, 3, 3.6],
    mark: [15.2, 26.2],
    edge: [22.6, 58],
    grade: "contrast(1.08) saturate(1.1) sepia(.14)",
    // the drain's steam, in the lamp's light
    alive: "left:40%;top:62%;width:22%;height:22%;opacity:var(--fh-lit);background:radial-gradient(ellipse 50% 40% at 50% 70%,rgba(255,190,140,.12),transparent 70%);animation:ghSteam 7s ease-in-out infinite;",
    // SEARCHLIGHT: a beam sweeps the ground, and over the cast
    moment: "left:0;top:50%;width:46%;height:50%;border-radius:50%;background:radial-gradient(ellipse 50% 40% at 50% 50%,rgba(255,240,215,.38),transparent 72%);",
    cast: "left:0;top:46%;width:46%;height:54%;border-radius:50%;background:radial-gradient(ellipse 50% 40% at 50% 50%,rgba(255,240,215,.22),transparent 72%);",
    keys: "@keyframes ghSteam{0%,100%{opacity:.6;translate:0 0}50%{opacity:1;translate:0 -4%}}@keyframes ghSearch{0%{opacity:0;translate:-60% 0}12%{opacity:1}88%{opacity:1}100%{opacity:0;translate:180% 0}}@keyframes ghActionIn{0%,14%{opacity:1}20%,30%{opacity:.62}34%,47%{opacity:1}50%{opacity:0}55%{opacity:.4}62%,100%{opacity:0}}@keyframes ghWhip{0%,14%{opacity:0}18%{opacity:.35}30%{opacity:0}49%{opacity:0}50%{opacity:.7}62%,100%{opacity:0}}@keyframes ghShake{0%,49%{transform:none}50%{transform:translate(-2px,2px)}53%{transform:translate(2px,-2px)}56%{transform:translate(-1px,1px)}59%,100%{transform:none}}@keyframes ghPunch{0%{opacity:0;scale:1.15}40%{opacity:1;scale:.98}100%{opacity:1;scale:1}}",
    arrive: ".fh[data-scene=action].is-arriving .fh-black{animation:ghActionIn 1.05s linear both;}.fh[data-scene=action].is-arriving .fh-flash{animation:ghWhip 1.05s linear both;}.fh[data-scene=action].is-arriving .fh-view{animation:ghShake 1.05s linear both;}.fh[data-scene=action].is-arriving .fh-title b{animation:ghPunch .32s cubic-bezier(.2,.9,.2,1) 1s both;}",
  },
  mystery: {
    lamp: [50, 28.4, 3.4, 3.6],
    mark: [13.9, 29.6],
    edge: [20.6, 58],
    grade: "saturate(.76) brightness(.9)",
    // THE CAMCORDER'S RED LIGHT, still recording
    alive: "left:14.4%;top:29%;width:1.6%;height:1.3%;border-radius:50%;opacity:1;background:radial-gradient(circle,rgba(255,80,60,1) 0,rgba(255,60,40,.45) 35%,transparent 70%);animation:ghBlinkRed 1.7s steps(1) infinite;",
    // LIGHTNING: the far window flashes, and for a blink the whole corridor with it
    moment: "left:36%;top:28%;width:28%;height:34%;background:radial-gradient(ellipse 40% 50% at 50% 50%,rgba(230,225,255,.9),rgba(200,190,255,.3) 50%,transparent 80%);",
    cast: "left:0;top:0;width:100%;height:100%;background:radial-gradient(ellipse 60% 50% at 50% 42%,rgba(220,215,255,.24),transparent 75%);",
    keys: "@keyframes ghBlinkRed{0%{opacity:1}50%{opacity:.2}}@keyframes ghBolt{0%{opacity:0}6%{opacity:1}12%{opacity:.1}20%{opacity:.85}30%{opacity:.2}40%,100%{opacity:0}}@keyframes ghStormIn{0%,12%{opacity:1}15%{opacity:.4}19%,30%{opacity:1}33%{opacity:.35}37%,44%{opacity:1}100%{opacity:0}}@keyframes ghStorm{0%,12%{opacity:0}15%{opacity:.45}19%,30%{opacity:0}33%{opacity:.5}37%,100%{opacity:0}}@keyframes ghHaze{0%{opacity:0;translate:0 10%;filter:blur(1cqw) brightness(1.6) drop-shadow(0 0 3.4cqw rgb(var(--gh-rgb) / .9))}100%{opacity:1;translate:0 0;filter:brightness(1) blur(0) drop-shadow(0 0 max(1.5px,.2cqw) rgb(var(--gh-rgb) / .62)) drop-shadow(0 0 3.4cqw rgb(var(--gh-rgb) / .36))}}",
    arrive: ".fh[data-scene=mystery].is-arriving .fh-black{animation:ghStormIn 1.05s ease-in both;}.fh[data-scene=mystery].is-arriving .fh-flash{background:#e6e0ff;animation:ghStorm 1.05s linear both;}.fh[data-scene=mystery].is-arriving .fh-title b{animation:ghHaze .7s ease-out .98s both;}",
  },
  moral: {
    lamp: [50, 25.8, 2.8, 3.4],
    mark: null,
    edge: [34.6, 52],
    grade: "sepia(.2)",
    // the streetlight beyond the door
    alive: "left:44%;top:36%;width:18%;height:20%;opacity:1;background:radial-gradient(ellipse 50% 50% at 50% 50%,rgba(255,210,140,.16),transparent 70%);animation:ghRain 5s ease-in-out infinite;",
    // SOMEONE JUST LEFT: a wedge of streetlight opens across the floor from the far door, and closes
    moment: "left:20%;top:50%;width:60%;height:50%;background:linear-gradient(180deg,rgba(150,190,255,.32),rgba(150,190,255,.06));clip-path:polygon(46% 0,58% 0,100% 100%,10% 100%);",
    keys: "@keyframes ghRain{0%,100%{opacity:.6}50%{opacity:1}}@keyframes ghWedge{0%{opacity:0;clip-path:polygon(50% 0,52% 0,56% 100%,48% 100%)}25%,70%{opacity:1;clip-path:polygon(46% 0,58% 0,100% 100%,10% 100%)}100%{opacity:0;clip-path:polygon(50% 0,52% 0,56% 100%,48% 100%)}}@keyframes ghMoralIn{0%{opacity:1}60%{opacity:.82}69%{opacity:.82}70%,100%{opacity:0}}@keyframes ghDusk{0%,10%{opacity:0}30%,62%{opacity:.4}70%,100%{opacity:0}}",
    arrive: ".fh[data-scene=moral].is-arriving .fh-black{animation:ghMoralIn 1.05s linear both;}.fh[data-scene=moral].is-arriving .fh-flash{background:linear-gradient(180deg,rgba(90,130,220,.0) 30%,rgba(110,150,240,.7));clip-path:polygon(46% 34%,56% 34%,92% 100%,16% 100%);animation:ghDusk 1.05s linear both;}",
  },
};

/** HOW A STEADY HOUSE'S PEOPLE CHANGE (lib/film-houses.ts → steady — the owner, 2026-12-07: "comedy needs a different
 *  feeling… same bones new layout to fit the themes"): no dip of the light hides the swap, so the one stepping in arrives
 *  in the house's own way. [keyframes name, length, easing, the keyframes]. */
const SWAPS: Readonly<Record<string, readonly [string, string, string, string]>> = {
  // a sitcom pop: up from a squash, a little overshoot, settle
  comedy: ["ghPop", ".62s", "cubic-bezier(.2,1.5,.4,1)", "@keyframes ghPop{0%{opacity:0;transform:translateY(6%) scale(.86,.8)}55%{opacity:1;transform:translateY(-2%) scale(1.04,1.06)}100%{opacity:1;transform:none}}"],
  // a stage: the spot finds them
  drama: ["ghSpot", "1s", "ease-out", "@keyframes ghSpot{0%{opacity:0;filter:brightness(2.2) contrast(.8)}60%{opacity:1}100%{opacity:1;filter:none}}"],
  // a warm bloom out of a soft blur
  romance: ["ghWarm", ".9s", "ease-out", "@keyframes ghWarm{0%{opacity:0;filter:blur(6px) brightness(1.4) sepia(.4)}100%{opacity:1;filter:none}}"],
  // a shimmer, as if conjured
  fantasy: ["ghConjure", ".9s", "ease-out", "@keyframes ghConjure{0%{opacity:0;filter:brightness(2.4) saturate(1.6) blur(3px);transform:scale(.96)}50%{opacity:.85}100%{opacity:1;filter:none;transform:none}}"],
  // a hologram resolving: stepped, a sideways jitter, cyan, then solid
  scifi: ["ghHolo", ".7s", "steps(7,end)", "@keyframes ghHolo{0%{opacity:0;transform:translateX(-3%);filter:hue-rotate(140deg) saturate(2)}30%{opacity:.5;transform:translateX(2%)}60%{opacity:.8;transform:translateX(-1%)}100%{opacity:1;transform:none;filter:none}}"],
  // a whip: in from the side, fast
  action: ["ghWhipIn", ".38s", "cubic-bezier(.2,.9,.2,1)", "@keyframes ghWhipIn{0%{opacity:0;transform:translateX(-14%) skewX(-8deg);filter:blur(4px)}100%{opacity:1;transform:none;filter:none}}"],
  // dusk: they come up from the street, gently
  moral: ["ghDusk2", ".9s", "ease-out", "@keyframes ghDusk2{0%{opacity:0;transform:translateY(4%)}100%{opacity:1;transform:none}}"],
};

/* THE THREE FORMAT HOUSES (2026-12-07 — "Anime, needs a hub", "Kids cartoons and music also need hubs"): their plates are
   the Comedy plate redrawn in their theme, so its lamp, door edge and far opening are where Comedy's are. */
const FORMAT_LOOKS: Readonly<Record<string, Look>> = {
  anime: {
    lamp: [50, 27.4, 5.2, 3.4], mark: null, edge: [22.4, 58],
    grade: "saturate(1.1) hue-rotate(-6deg)",
    // the city beyond the far opening glows and breathes
    alive: "left:42%;top:36%;width:16%;height:34%;opacity:1;background:radial-gradient(ellipse 50% 50% at 50% 50%,rgba(255,110,220,.24),transparent 70%);animation:ghRain 4s ease-in-out infinite;",
    // THE CITY FLICKERS ON: a neon sign out there stutters awake (out there only — the hall's light never moves)
    moment: "left:44%;top:37%;width:12%;height:30%;background:radial-gradient(ellipse 45% 40% at 50% 45%,rgba(120,230,255,.55),transparent 75%);",
    keys: "@keyframes ghNeon{0%{opacity:0}8%{opacity:.9}12%{opacity:.2}20%{opacity:1}24%{opacity:.4}32%,75%{opacity:1}100%{opacity:0}}",
    arrive: ".fh[data-scene=anime].is-arriving .fh-black{animation:ghComedyIn 1.05s cubic-bezier(.3,.7,.2,1) both;}",
  },
  kids: {
    lamp: [50, 27.4, 5.2, 3.4], mark: null, edge: [22.4, 58],
    grade: "saturate(1.12) brightness(1.06)",
    // the sunny garden through the far door
    alive: "left:42%;top:36%;width:16%;height:34%;opacity:1;background:radial-gradient(ellipse 50% 50% at 50% 60%,rgba(255,240,170,.26),transparent 70%);animation:ghRain 6s ease-in-out infinite;",
    // A BUBBLE FLOATS BY, up from the floor and out of the picture
    moment: "left:28%;top:62%;width:4.4%;height:3.6%;border-radius:50%;background:radial-gradient(circle at 34% 32%,rgba(255,255,255,.95) 0 8%,rgba(190,225,255,.35) 30%,rgba(255,200,240,.18) 62%,rgba(255,255,255,.55) 70%,transparent 73%);",
    keys: "@keyframes ghBubble{0%{opacity:0;translate:0 0}10%{opacity:1}85%{opacity:1}100%{opacity:0;translate:180% -1100%}}",
    arrive: ".fh[data-scene=kids].is-arriving .fh-black{animation:ghComedyIn .9s ease-out both;}.fh[data-scene=kids].is-arriving .fh-title b{animation:ghComedyName .7s cubic-bezier(.2,.9,.3,1.2) 1s both;}",
  },
  music: {
    lamp: [50, 27.4, 5.2, 3.4], mark: null, edge: [22.4, 58],
    grade: "saturate(1.05) sepia(.08)",
    // the stage at the end of the hall, warm
    alive: "left:42%;top:38%;width:16%;height:32%;opacity:1;background:radial-gradient(ellipse 50% 50% at 50% 60%,rgba(255,190,110,.24),transparent 70%);animation:ghRain 5s ease-in-out infinite;",
    // THE STAGE LIGHTS SWELL, as if the band just walked on
    moment: "left:38%;top:34%;width:24%;height:40%;background:radial-gradient(ellipse 50% 50% at 50% 55%,rgba(255,200,120,.5),rgba(200,140,255,.18) 50%,transparent 75%);",
    keys: "",
    arrive: ".fh[data-scene=music].is-arriving .fh-black{animation:ghComedyIn 1.05s ease-in-out both;}.fh[data-scene=music].is-arriving .fh-title b{animation:ghBloom .8s ease-out .95s both;}",
  },
};
Object.assign(LOOKS as Record<string, Look>, FORMAT_LOOKS);
Object.assign(SWAPS as Record<string, readonly [string, string, string, string]>, {
  // a speed-line whoosh in from the side
  anime: ["ghWhoosh", ".45s", "cubic-bezier(.2,.9,.2,1)", "@keyframes ghWhoosh{0%{opacity:0;transform:translateX(12%);filter:blur(5px) brightness(1.4)}100%{opacity:1;transform:none;filter:none}}"],
  // a bounce, like a cartoon landing
  kids: ["ghPop", ".62s", "cubic-bezier(.2,1.5,.4,1)", ""],
  // on the beat: a pulse in
  music: ["ghBeatIn", ".6s", "ease-out", "@keyframes ghBeatIn{0%{opacity:0;transform:scale(.92)}40%{opacity:1;transform:scale(1.04)}70%{transform:scale(.99)}100%{opacity:1;transform:none}}"],
});

/** Which moment's keyframes play, by house, while it carries `data-moment`. */
const MOMENT_ANIM: Readonly<Record<string, string>> = {
  anime: "ghNeon", kids: "ghBubble", music: "ghDing",
  drama: "ghDramaM", comedy: "ghDing", thriller: "ghSweep", romance: "ghBeat", fantasy: "ghTube", scifi: "ghUfo", action: "ghSearch", mystery: "ghBolt", moral: "ghWedge",
};

function houseBlock(key: string): string {
  const s = GENRE_HOUSES[key];
  const k = LOOKS[key];
  if (!s || !k) return "";
  const at = `.fh[data-scene=${key}]`;
  const leak = typeof s.leak === "string" ? s.leak : s.leak[0];
  const [, ly, rx, ry] = k.lamp;
  const ms = s.moment.ms;
  const out = [
    `${at}{--gh-rgb:${rgb(s.glow)};--gh-leak:${rgb(leak)};--gh-grade:${k.grade};--gh-dx:${(k.edge[0] - 19.9).toFixed(1)}%;--gh-dy:${(k.edge[1] - 55.6).toFixed(1)}%;}`,
    rx > 0 && ry > 0
      ? `${at} .fh-title{--blb:radial-gradient(ellipse ${rx}cqw ${ry}cqw at var(--bx) calc(${ly}% - var(--fh-py,0) * 2px),transparent 0,transparent 86%,#000 100%);}`
      : `${at} .fh-title{--blb:linear-gradient(#000,#000);}`,
    `${at} .gh-a{${k.alive}}`,
    `${at} .gh-set .gh-m{${k.moment}}`,
    k.cast ? `${at} .gh-cast .gh-m{${k.cast}}` : `${at} .gh-cast .gh-m{display:none;}`,
    MOMENT_ANIM[key] ? `${at}[data-moment] .gh-m{animation:${MOMENT_ANIM[key]} ${ms}ms ease-out both;}` : "",
    k.arrive,
  ];
  if (k.mark) {
    // (a wide hall: the special door's marker sits ON its thing — as Horror's sits on its camera — and its hairline runs
    //  down from there to the door's words, which stand where Horror's do: 30% down the photograph)
    const [mx, my] = k.mark;
    out.push(`@container fhhall (min-aspect-ratio:1600/1986){${at} .fh-d-ff .fh-dot{translate:calc(${(mx - 8.6).toFixed(1)}cqw - max(5.2cqw,calc((100cqw - var(--fh-hw)) / 2 - 8.6cqw + 16px + var(--sw) / 2))) -${(29.97 - my).toFixed(2)}cqh;}${at} .fh-d-ff .fh-dot::before{height:calc(var(--lead) + ${(29.97 - my).toFixed(2)}cqh);}}`);
  } else {
    out.push(`@container fhhall (min-aspect-ratio:1600/1986){${at} .fh-d-ff .fh-dot{translate:none;}${at} .fh-d-ff .fh-dot::before{height:var(--lead);width:1px;margin-left:-.5px;border:0;}}`);
  }
  if (typeof s.leak !== "string") out.push(`${at} .fh-recpool{animation:ghRB 2.8s steps(1) infinite;}`);
  return out.filter(Boolean).join("\n");
}

const keyframes = (): string => {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const k of [...Object.values(LOOKS), ...Object.values(SWAPS).map((s) => ({ keys: s[3] }))]) for (const m of k.keys.match(/@keyframes [A-Za-z]+\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g) || []) {
    const name = /@keyframes ([A-Za-z]+)/.exec(m)![1];
    if (!seen.has(name)) { seen.add(name); out.push(m); }
  }
  return out.join("\n");
};

export const GENRE_HOUSE_CSS = `
/* ---- THE GENRE HOUSES (components/film/genre-house-css.ts): every rule begins .fh[data-scene ---- */
/* the house's light, in its own colour; the name glows in it; the markers are it */
.fh[data-scene]{--fh-glow:color-mix(in srgb,rgb(var(--gh-rgb)) 55%,#FFF1D2);}
.fh[data-scene] .fh-title b{filter:brightness(1) blur(0) drop-shadow(0 0 max(1.5px,.2cqw) rgb(var(--gh-rgb) / .62)) drop-shadow(0 0 3.4cqw rgb(var(--gh-rgb) / .36));}
/* (no camera hangs in front of a genre house's name: its second hole is closed; its lamp's hole is its own, below) */
.fh[data-scene] .fh-title{--cam:linear-gradient(#000,#000);}
.fh[data-scene] .fh-d-ff .fh-sign{--dot:var(--gh-rgb-c);}
.fh[data-scene] .fh-door.on .fh-sign{--dot:243,217,140;}
/* the line of light under the special door — its colour, at its own door's edge */
.fh[data-scene] .fh-recpool{left:calc(6% + var(--gh-dx,0%));top:calc(22% + var(--gh-dy,0%));background:radial-gradient(ellipse 7% 44% at 31.6% 48%,rgb(var(--gh-leak) / .5),transparent 100%),radial-gradient(ellipse 42% 6% at 60% 85%,rgb(var(--gh-leak) / .32),transparent 100%),radial-gradient(ellipse 20% 12% at 30% 84%,rgb(var(--gh-leak) / .36),transparent 100%);}
/* the cast, graded into this house's light (Horror's green shadow is Horror's) */
.fh[data-scene] .fh-fig-pic{filter:brightness(.46) contrast(1.1) saturate(.66) var(--gh-grade);}
.fh[data-scene] .fh-fig-lit{filter:brightness(.95) contrast(1.04) saturate(.88) var(--gh-grade);}
/* the house's own light: what is always alive in it, and its moment */
.fh[data-scene] .gh-lights{position:absolute;inset:0;display:block;pointer-events:none;z-index:1;}
.fh[data-scene] .gh-cast{z-index:7;}
.fh[data-scene] .gh-lights b{position:absolute;display:block;pointer-events:none;mix-blend-mode:screen;}
.fh[data-scene] .gh-m{opacity:0;}
.fh[data-scene] .fh-near,.fh[data-scene] .fh-gap,.fh[data-scene] .fh-eyes{display:none;}
/* THE WAY IN: the house's own (its block, below) — Horror's strobes, shake and flash are Horror's */
.fh[data-scene].is-arriving .fh-view,.fh[data-scene].is-arriving .fh-set{animation:none;}
.fh[data-scene].is-arriving .fh-flash{animation:none;opacity:0;}
.fh[data-scene].is-arriving .fh-title b{animation:ghName .5s cubic-bezier(.2,.9,.2,1) 1s both;}
/* "Soon": not made through the app yet (it still opens) */
.fh[data-scene] .gh-soon{display:inline-block;margin-inline-start:.6em;padding:2px 6px 1px;border-radius:99px;font:700 10.5px/1.2 Poppins,system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;font-style:normal;color:var(--fh-ink);background:var(--fh-gold);vertical-align:.15em;text-shadow:none;}
/* (on the photograph it is said only in a wide hall: at a phone's foot of the hall the door's words fill their 68px —
   the wing says it there) */
.fh[data-scene] .fh-sign .gh-soon{display:none;margin:.5em 0 0;}
@container fhhall (min-aspect-ratio:1600/1986){.fh[data-scene] .fh-sign .gh-soon{display:inline-block;}}
/* THE SPECIAL'S WING */
.fh[data-scene] .gh-mark{display:inline-block;width:8px;height:8px;border-radius:50%;background:rgb(var(--gh-rgb));box-shadow:0 0 8px 1px rgb(var(--gh-rgb) / .8);flex:none;}
.fh[data-scene] .gh-cards{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-bottom:14px;}
.fh[data-scene] .gh-card{padding:6px 6px 10px;border-radius:14px;background:rgba(244,241,230,.04);box-shadow:inset 0 0 0 1px var(--fh-line);text-align:start;min-height:44px;}
.fh[data-scene] .gh-card .fh-vid{aspect-ratio:16 / 10;border-radius:9px;}
.fh[data-scene] .gh-card b{display:block;font-size:13px;font-weight:700;line-height:1.25;margin:8px 4px 0;}
.fh[data-scene] .gh-card small{display:block;font-size:11px;line-height:1.3;color:var(--fh-mute);margin:3px 4px 0;}
.fh[data-scene] .gh-card.is-live{background:rgb(var(--gh-rgb) / .08);box-shadow:inset 0 0 0 2px rgb(var(--gh-rgb) / .85);}
.fh[data-scene] .gh-card.is-live .fh-vid{box-shadow:0 0 0 1px rgb(var(--gh-rgb) / .5),0 14px 34px -12px rgb(var(--gh-rgb) / .6);}
.fh[data-scene] .gh-own-pic{display:grid !important;place-items:center;padding:10px 12px;background:radial-gradient(ellipse 90% 80% at 30% 20%,rgb(var(--gh-rgb) / .3),rgba(4,8,6,.95) 80%);}
.fh[data-scene] .gh-quote{font-size:12.5px;line-height:1.35;font-style:italic;color:var(--fh-cream);display:-webkit-box;-webkit-line-clamp:4;-webkit-box-orient:vertical;overflow:hidden;}
.fh[data-scene] .gh-note{margin:0 0 18px;font-size:12px;line-height:1.4;color:var(--fh-mute);}
/* THE CAMERA A SPECIAL IS FILMED ON, over its card's picture (its marks — CAM 2, REC, PLAY — are the camera's own,
   burnt into its picture, not words of ours: not translated, as Horror's REC is not) */
.fh[data-scene] .gh-look-cctv>img{filter:grayscale(.75) contrast(1.22) brightness(1.06);}
.fh[data-scene] .gh-look-phone>img{filter:saturate(1.1) contrast(1.05);}
.fh[data-scene] .gh-look-vhs>img{filter:sepia(.35) saturate(1.35) contrast(1.1) hue-rotate(-8deg) blur(.3px);}
.fh[data-scene] .gh-look-cctv::after,.fh[data-scene] .gh-look-vhs::after{content:"";position:absolute;z-index:2;inset:0;pointer-events:none;background:repeating-linear-gradient(0deg,rgba(0,0,0,.18) 0 1px,transparent 1px 3px);}
.fh[data-scene] .gh-look-phone::after{content:"";position:absolute;z-index:2;inset:0;pointer-events:none;border-radius:inherit;box-shadow:inset 0 0 0 2px rgba(255,255,255,.12),inset 0 0 30px rgba(0,0,0,.55);}
.fh[data-scene] .gh-look-cctv::before,.fh[data-scene] .gh-look-phone::before,.fh[data-scene] .gh-look-vhs::before{position:absolute;z-index:3;left:7px;top:6px;font:700 10.5px/1 Inter,system-ui,sans-serif;letter-spacing:.06em;color:#fff;text-shadow:0 1px 2px #000;pointer-events:none;}
.fh[data-scene] .gh-look-cctv::before{content:"CAM 2 · REC";}
.fh[data-scene] .gh-look-phone::before{content:"● REC";color:#ff5a4a;}
.fh[data-scene] .gh-look-vhs::before{content:"PLAY ▶";font-family:ui-monospace,Menlo,monospace;}
.fh[data-scene] .gh-tell .fh-castrow{margin-bottom:4px;}
.fh[data-scene] .gh-told{margin:6px 0 0;font-size:12.5px;font-weight:600;color:var(--fh-gold);}
/* "STUCK FOR AN IDEA?" — THE FAR DOOR ("DON'T KNOW", lib/dont-know.ts — an operator's): where Horror's monster stands, in
   the far opening every plate keeps dead centre and small. Its box, its hotspot and its hairline are Horror's far door's
   own measures (FILM_HOUSE_CSS → .fh-d-mon), the marker in the house's glow; its words on the wall above the opening. */
.fh[data-scene] .fh-d-ideas{left:41%;top:28.4%;width:18.4%;height:42%;}
.fh[data-scene] .fh-d-ideas .fh-sign{--dot:var(--gh-rgb-c);left:62%;bottom:calc(73.3% - 5px);translate:-50% 0;width:max-content;max-width:clamp(188px,23cqw,236px);--lead:clamp(2px,11.3cqh - 56px,16px);}
.fh[data-scene] .fh-d-ideas .fh-sign::before{inset:-6px -10px calc(var(--lead) + 15px);}
.fh[data-scene] .fh-d-ideas .fh-dot{order:3;margin:calc(var(--lead) + 16px) 0 0;}
.fh[data-scene] .fh-d-ideas .fh-dot::before{top:auto;bottom:calc(100% + 5px);background:linear-gradient(0deg,rgba(var(--dot),.9),rgba(244,241,230,.42));}
.fh[data-scene] .fh-d-ideas.on .fh-sign{--dot:243,217,140;}
@container fhhall (min-aspect-ratio:1600/1986){.fh[data-scene] .fh-d-ideas .fh-sign{bottom:calc(75.7% - 5px);--lead:18px;}}
.fh[data-scene] .fh-hall[data-hot=ideas] .fh-d-ideas .fh-sign,.fh[data-scene] .fh-hall[data-hot=ideas] .fh-d-ideas .fh-sign small{color:#fff;}
.fh[data-scene] .fh-hall[data-hot=ideas] .fh-d-ideas .fh-dot{box-shadow:0 0 0 1px rgba(0,0,0,.4),0 0 14px 3px rgba(var(--dot),.85);}
.fh[data-scene] .fh-hall[data-hot=ideas] .fh-d-ideas .fh-dot::after{animation-duration:1s;}
.fh[data-scene].is-arriving .fh-d-ideas .fh-sign{animation-delay:1.44s;}
/* (a drawer of the cast open over the hall's foot: the far door's words step back with the others') */
.fh[data-scene].has-drawer .fh-d-ideas .fh-sign{opacity:0;pointer-events:none;}
/* (Sci-Fi's ring hangs lower than any other house's lamp: on a phone its far-door words stand under the ring, not on it) */
@container fhhall not (min-aspect-ratio:1600/1986){.fh[data-scene=scifi] .fh-d-ideas .fh-sign{bottom:calc(73.3% - 27px);--lead:2px;}}
/* ITS WING: a card per idea — where it comes from over it (another house, its special: two lines at the most, never cut),
   "Use this" under it — and the way to ideas for everything. The pitch is cut in code at a whole word (cardWords). */
.fh[data-scene] .gh-idea{display:flex;flex-direction:column;}
.fh[data-scene] .gh-from{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;margin:8px 4px 0;font:700 10.5px/1.3 Inter,system-ui,sans-serif;font-style:normal;letter-spacing:.08em;text-transform:uppercase;color:rgb(var(--gh-rgb));}
.fh[data-scene] .gh-idea b{margin-top:4px;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:5;overflow:hidden;}
.fh[data-scene] .gh-use{display:block;margin:auto 4px 0;padding-top:8px;font-size:12px;font-weight:700;color:var(--fh-gold);}
.fh[data-scene] .gh-every{margin-bottom:12px;}
/* (an idea put into the box — "Use this" — is seen whole: the box grows with it, up to five lines, where the browser can) */
.fh[data-scene] .fh-idea{field-sizing:content;max-height:7.5em;overflow-y:auto;}
/* (the cord drawn over the name is the photograph's own: Comedy's is white; Thriller's tube hangs on two chains, none in the
   middle; Sci-Fi's ring hangs below the name on its own wires — a cord through the name stopped in mid-air: "SCI|-FI") */
.fh[data-scene=comedy] .fh-title::after{background:#ece6d4;}
.fh[data-scene=thriller] .fh-title::after,.fh[data-scene=scifi] .fh-title::after{display:none;}
/* (in a wide hall Comedy's name stands in front of its door camera: the camera's blue light is not lit through the C) */
@container fhhall (min-aspect-ratio:1600/1986){.fh[data-scene=comedy] .gh-lights .gh-a{display:none;}}
/* (Thriller's name stands in front of its strip light: a dark edge first, then the glow — the I never melts into the tube) */
.fh[data-scene=thriller] .fh-title b{filter:drop-shadow(0 0 max(1px,.12cqw) rgba(2,7,12,.95)) drop-shadow(0 max(1px,.1cqw) max(1px,.1cqw) rgba(2,7,12,.75)) drop-shadow(0 0 max(1.5px,.2cqw) rgb(var(--gh-rgb) / .62)) drop-shadow(0 0 3.4cqw rgb(var(--gh-rgb) / .36));}
@media(min-width:1024px){.fh[data-scene] .gh-cards{grid-template-columns:repeat(3,minmax(0,1fr));}}
@media(hover:hover){.fh[data-scene] .gh-card:hover{background:rgba(244,241,230,.07);}}
${Object.keys(GENRE_HOUSES).map(houseBlock).join("\n")}
${Object.keys(GENRE_HOUSES).map((key) => `.fh[data-scene=${key}]{--gh-rgb-c:${rgb(GENRE_HOUSES[key].glow).split(" ").join(",")};}`).join("\n")}
@keyframes ghName{0%{opacity:0;scale:1.18;filter:brightness(2.6) blur(.3cqw) drop-shadow(0 0 max(1.5px,.2cqw) rgb(var(--gh-rgb) / .9)) drop-shadow(0 0 3.4cqw rgb(var(--gh-rgb) / .8))}14%{opacity:1}44%{scale:.99}100%{opacity:1;scale:1;filter:brightness(1) blur(0) drop-shadow(0 0 max(1.5px,.2cqw) rgb(var(--gh-rgb) / .62)) drop-shadow(0 0 3.4cqw rgb(var(--gh-rgb) / .36))}}
${keyframes()}
/* a STEADY house's people change in its own way (SWAPS) — never under a dip of the light */
${Object.entries(SWAPS).map(([key, [name, len, ease]]) => `.fh[data-scene=${key}] .fh-fig-swap.is-in{animation:${name} ${len} ${ease} both;}`).join("\n")}
/* less motion: the finished room — no moment, nothing alive that moves */
@media(prefers-reduced-motion:reduce){
  .fh[data-scene] .gh-lights b{animation:none !important;}
  .fh[data-scene] .gh-m{display:none;}
  .fh[data-scene] .fh-fig-swap.is-in{animation:none !important;}
}
.fh[data-scene].is-still .gh-m{display:none;}
`;
