/* THE WRITERS' ROOM (the owner 12-17: "this screen here while waiting on the dialogue and script to be written is incredibly
 * boring and feels broken entirely… if that is there it needs to stage all the other information about the video also (actors
 * prompt where what)"; then: "make it slightly more easymode… needs to look like it's within the same app… Need helpurr cat").
 * In the Horror hub's own look — cream, gold step label, green pills, the rosette button — the film as it was set up (the cast's
 * faces, the idea, the place, the format, the engine) and the button; while it is written, director Helpurr says what the writer
 * is doing now, the steps tick off, a script page types, and the running Helpurr rides the bar. */
import { useEffect, useState } from "react";
import { HELPURR_CSS, HelpurrBar, HelpurrSays } from "./HelpurrBar";

type T = (s: string, v?: Record<string, string | number>) => string;
export type WritersRoomIn = {
  t: T;
  faces?: Array<{ name: string; img: string }>;
  plot?: string;
  chips?: string[];
  writing: boolean;
  onWrite: () => void;
  error?: string | null;
  /** a TRUE format's script (narrated-formats.ts): its own steps */
  facts?: boolean;
  /** a horror: its fifth step is the scares — a drama was told "Building the scares" too (2026-12-22) */
  scary?: boolean;
  /** A MUSIC VIDEO'S waits: its words, its song (in a voice the singer has never sung in: longer), its scenes */ mode?: WaitMode;
  /** the seconds already gone, where the page knows them (a song picked up again after the page was left) */ at?: number;
  /** STEPS THAT ARE NOT HAPPENING THIS TIME, by their place in the list (a reviewer, 2027-01-02: with a beat of their own made, the wait
   *  still ticked "Designing the beat", "Laying down the drums" — "it reads as if my beat is being replaced") */ skip?: readonly number[];
};
export type WaitMode = "words" | "song" | "voice" | "scenes";
const SONG_STEPS = ["Setting the tempo", "Laying down the drums", "Bringing in the melody", "Recording the vocals", "Mixing it all together", "Playing it back loud"];
const SONG_SAYS = ["Tapping my paw to find the speed…", "Ooh, feel that kick?", "This is the part you'll hum tomorrow…", "Headphones on. We're recording…", "Turning it up until the windows shake…", "One last listen before you get it…"];
const WAITS: Record<WaitMode, { steps: string[]; says: string[]; secs: number }> = {
  words: { steps: ["Reading your idea", "Finding the hook", "Writing the verses", "Counting every beat", "Designing the beat", "Reading it out loud"], says: ["Ooh, I like this idea. Reading it twice…", "The line everybody sings back…", "Saying it the way you'd say it…", "Every line has to land on time…", "Picking the instruments for this one…", "Does it flow? It flows…"], secs: 60 },
  song: { steps: SONG_STEPS, says: SONG_SAYS, secs: 120 },
  voice: { steps: ["Learning this voice", ...SONG_STEPS.slice(1)], says: ["First song in this voice, so I'm learning it. About 8 minutes, just this once…", ...SONG_SAYS.slice(1)], secs: 560 },
  scenes: { steps: ["Listening to your song", "Dressing the cast", "Building the set", "Placing the cameras", "Drawing every scene", "Checking every face"], says: ["Playing it on repeat while I plan…", "Everybody looks sharp today…", "A little to the left. Perfect…", "Low angle here, close on the chorus…", "Your video, shot by shot…", "Making sure it's really them in every shot…"], secs: 75 },
};

const STEPS = ["Reading your idea", "Casting the parts", "Blocking every scene", "Writing the lines", "Building the scares", "Checking it plays"];
/** what Helpurr says at each step */
const SAYS = ["Ooh, I like this idea. Reading it twice…", "Finding the right part for everyone…", "Where everyone stands, shot by shot…", "Writing lines that sound like real people…", "Now the part that makes you jump…", "Reading it back like a viewer would…"];
const FACT_STEPS = ["Reading every fact", "Finding the opening line", "Writing for the ear", "Choosing every picture", "Checking each line against its source"];
const FACT_SAYS = ["I read every source, twice…", "Which one stops you scrolling…", "Reading it out loud as I write…", "One picture for every thought…", "If a source doesn't say it, it goes…"];
const WRITE_SECONDS = 50, FACT_SECONDS = 30;

export function WritersRoom({ t, faces = [], plot = "", chips = [], writing, onWrite, error, facts, scary = false, mode, at: gone = 0, skip }: WritersRoomIn) {
  const w0 = mode ? WAITS[mode] : null, keep = (xs: string[]) => (skip?.length ? xs.filter((_, i) => !skip.includes(i)) : xs);
  const w = w0 ? { ...w0, steps: keep(w0.steps), says: keep(w0.says) } : null;
  const steps = w ? w.steps : facts ? FACT_STEPS : scary ? STEPS : STEPS.map((x, i) => (i === 4 ? "Building the big moment" : x)), says = w ? w.says : facts ? FACT_SAYS : scary ? SAYS : SAYS.map((x, i) => (i === 4 ? "Now the part you'll remember…" : x)), usual = w ? w.secs : facts ? FACT_SECONDS : WRITE_SECONDS;
  const [ticks, setTicks] = useState(0);
  useEffect(() => {
    if (!writing) { setTicks(0); return; }
    setTicks(0);
    const id = setInterval(() => setTicks((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, [writing, mode]);
  const sec = Math.max(ticks, gone);
  const at = Math.min(steps.length - 1, Math.floor(sec / (usual / steps.length)));
  const pct = Math.min(95, Math.round((sec / usual) * 100));
  return (
    <div className={`wr${writing ? " is-writing" : ""}`}>
      {writing ? (
        <div className="wr-room" role="status" aria-live="polite">
          <div className="wr-left">
            <HelpurrSays text={t(says[at])} />
            <ol className="wr-steps">
              {steps.map((s, i) => (
                <li key={s} className={i < at ? "done" : i === at ? "now" : ""}>
                  <span aria-hidden="true">{i < at ? "✓" : i === at ? "" : ""}</span>{t(s)}
                </li>
              ))}
            </ol>
          </div>
          {mode && mode !== "words" ? (
            <div className={`wr-page wr-show is-${mode}`} aria-hidden="true">{mode === "scenes"
              ? Array.from({ length: 6 }, (_, i) => <i key={i} className={i < (sec / usual) * 6 ? "on" : ""} style={{ animationDelay: `${i * 0.25}s` }} />)
              : Array.from({ length: 22 }, (_, i) => <i key={i} style={{ animationDelay: `${((i * 37) % 11) * 0.11}s`, animationDuration: `${0.8 + ((i * 17) % 7) * 0.12}s` }} />)}</div>
          ) : <div className="wr-page" aria-hidden="true">
            <b>{mode ? "VERSE 1" : facts ? "NARRATOR:" : "FADE IN:"}</b>
            {[92, 70, 84, 58, 76, 66, 88].map((w, i) => <span key={i} className="wr-line" style={{ width: `${w}%`, animationDelay: `${i * 0.45}s` }} />)}
          </div>}
          <div className="wr-foot">
            <HelpurrBar pct={pct} />
            <small className="wr-time">{usual >= 60 && (sec < usual || usual >= 120) ? t("Usually about {n} min · {s} in", { n: Math.round(usual / 60), s: `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}` }) : sec < usual ? t("Usually about {n} s · {s} s in", { n: usual, s: sec }) : mode ? t("Almost there… {s} s", { s: sec }) : t("Polishing the last lines… {s} s", { s: sec })}</small>
          </div>
        </div>
      ) : (
        <>
          <div className="wr-slate">
            <span className="wr-kick">{t("Your film")}</span>
            <div className="wr-row">
              <div className="wr-faces">
                {faces.slice(0, 4).map((f) => (
                  <figure key={f.name}><img src={f.img} alt="" loading="lazy" /><figcaption>{f.name}</figcaption></figure>
                ))}
                {!faces.length ? <figure><span className="wr-q">?</span><figcaption>{t("We cast it")}</figcaption></figure> : null}
              </div>
              <div className="wr-what">
                {plot ? <q className="wr-plot" dir="auto">{plot}</q> : <span className="wr-plot wr-plot-none">{t("We'll invent the story")}</span>}
                <span className="wr-chips">{chips.filter(Boolean).map((c) => <i key={c}>{c}</i>)}</span>
              </div>
            </div>
          </div>
          {/* (no Write button — the owner 12-17: "the script starts being written when it's confirmed on the hub… that button is removed";
              Start writes it. A writer that failed is asked again here, and only then) */}
          {error || !plot ? <button type="button" className="wr-go" onClick={onWrite}>{t(error ? "Try again" : "Write the script — free")}</button> : null}
        </>
      )}
      {error ? <p className="fs-err">{error}</p> : null}
      <style dangerouslySetInnerHTML={{ __html: WR_CSS + HELPURR_CSS }} />
    </div>
  );
}

const WR_CSS = `
.wr{display:flex;flex-direction:column;gap:14px;font-family:Poppins,sans-serif;color:#14201A}
.wr-slate{display:flex;flex-direction:column;gap:10px;padding:14px 16px 16px;border-radius:18px;background:linear-gradient(180deg,#FFFDF7,#F8F2E3);border:1px solid rgba(12,122,70,.14);box-shadow:0 8px 22px -16px rgba(20,32,26,.4)}
.wr-kick{display:flex;align-items:center;gap:10px;font:600 12px/1 Poppins,sans-serif;letter-spacing:.14em;text-transform:uppercase}
.wr-kick i{font-style:normal;color:#B8892B;font-variant-numeric:tabular-nums}
.wr-row{display:flex;gap:16px;align-items:center;flex-wrap:wrap}
.wr-faces{display:flex;gap:10px}
.wr-faces figure{margin:0;display:flex;flex-direction:column;align-items:center;gap:5px}
.wr-faces img,.wr-q{width:60px;height:60px;border-radius:50%;object-fit:cover;object-position:50% 20%;border:3px solid #fff;box-shadow:0 0 0 2px #0C7A46,0 6px 14px -8px rgba(20,32,26,.5);background:#EEF5EF;display:grid;place-items:center;font:800 22px Poppins,sans-serif;color:#0C7A46}
.wr-faces figcaption{font:700 11px/1 Poppins,sans-serif}
.wr-what{flex:1;min-width:200px;display:flex;flex-direction:column;gap:8px}
.wr-plot{font:600 15px/1.45 Poppins,sans-serif;quotes:"“" "”"}
.wr-plot-none{opacity:.7;font-style:italic}
.wr-chips{display:flex;flex-wrap:wrap;gap:6px}
.wr-chips i{font:600 12px/1 Poppins,sans-serif;font-style:normal;padding:7px 11px;border-radius:999px;background:#EAF4EE;color:#0C7A46;border:1px solid rgba(12,122,70,.22)}
.wr-go{position:relative;isolation:isolate;overflow:hidden;min-height:60px;border:0;border-radius:15px;color:#fff;font:800 17px Poppins,sans-serif;cursor:pointer;background:linear-gradient(100deg,#12A85E 38%,#0A6A3D 78%,#075530),linear-gradient(165deg,#12A85E,#0B6B3E);box-shadow:0 12px 26px -14px rgba(12,122,70,.8),inset 0 0 0 1px rgba(231,200,121,.34);transition:filter .12s,scale .16s}
.wr-go::before{content:"";position:absolute;inset:4px;border:1px solid rgba(255,210,74,.42);border-radius:11px;pointer-events:none}
.wr-go::after{content:"";position:absolute;z-index:-1;top:50%;right:-112px;width:190px;height:190px;margin-top:-95px;opacity:.55;pointer-events:none;background:#FFD24A;-webkit-mask:url(/gstyle-rosette.svg) center/contain no-repeat;mask:url(/gstyle-rosette.svg) center/contain no-repeat}
.wr-go-quiet{min-height:48px;font-size:15px}
.wr-go:hover{filter:brightness(1.06)}.wr-go:active{scale:.98}
.wr-room{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);gap:16px;padding:16px;border-radius:18px;background:#fff;border:1px solid rgba(12,122,70,.14)}
@media (max-width:640px){.wr-room{grid-template-columns:1fr}}
.wr-left{display:flex;flex-direction:column;gap:12px}
.wr-steps{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:7px}
.wr-steps li{display:flex;gap:9px;align-items:center;font:600 13px/1.2 Poppins,sans-serif;color:rgba(20,32,26,.4)}
.wr-steps li span{width:20px;height:20px;flex:none;border-radius:50%;display:grid;place-items:center;font-size:11px;background:rgba(20,32,26,.06)}
.wr-steps li.done{color:#0C7A46}.wr-steps li.done span{background:#0C7A46;color:#fff}
.wr-steps li.now{color:#14201A;font-weight:800}.wr-steps li.now span{border:2.5px solid rgba(12,122,70,.2);border-top-color:#0C7A46;background:none;animation:wr-spin .9s linear infinite}
.wr-page{position:relative;padding:14px 16px;border-radius:12px;background:#FFFDF7;border:1px solid rgba(20,32,26,.08);box-shadow:0 2px 10px rgba(20,32,26,.06);display:flex;flex-direction:column;gap:9px;font:700 11px "Courier New",monospace;min-height:150px}
.wr-line{display:block;height:8px;border-radius:4px;background:linear-gradient(90deg,rgba(20,32,26,.16),rgba(20,32,26,.06));transform-origin:left;animation:wr-type 3.2s ease-in-out infinite both}
.wr-foot{grid-column:1/-1;display:flex;flex-direction:column;gap:4px}
.wr-time{font:500 11px/1 Poppins,sans-serif;color:rgba(20,32,26,.6);font-variant-numeric:tabular-nums}
.wr-show{flex-direction:row;align-items:center;justify-content:center;gap:5px;background:#14201A;border-color:#14201A;min-height:150px}
.wr-show i{flex:1;max-width:9px;height:78%;border-radius:6px;background:linear-gradient(#FFD24A,#12A85E);transform-origin:50% 50%;animation:wr-eq 1s ease-in-out infinite alternate}
.wr-show.is-scenes{display:grid;grid-template-columns:repeat(3,1fr);gap:9px;padding:14px}
.wr-show.is-scenes i{max-width:none;height:auto;min-height:58px;border-radius:9px;background:linear-gradient(110deg,#26352c 30%,#3a4d41 48%,#26352c 66%) 0 0/220% 100%;animation:wr-sheen 1.7s linear infinite}
.wr-show.is-scenes i.on{background:linear-gradient(150deg,#12A85E,#0A6A3D);animation:none}
@keyframes wr-eq{from{transform:scaleY(.14)}to{transform:scaleY(1)}}
@keyframes wr-sheen{to{background-position:-220% 0}}
@keyframes wr-spin{to{transform:rotate(360deg)}}
@keyframes wr-type{0%{transform:scaleX(0);opacity:.3}40%,80%{transform:scaleX(1);opacity:1}100%{transform:scaleX(1);opacity:.35}}
@media (prefers-reduced-motion:reduce){.wr-line,.wr-steps li.now span,.wr-show i{animation:none}}
`;
