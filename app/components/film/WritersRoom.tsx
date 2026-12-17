/* THE WRITERS' ROOM (the owner 12-17: "this screen here while waiting on the dialogue and script to be written is incredibly
 * boring and feels broken entirely… if that is there it needs to stage all the other information about the video also (actors
 * prompt where what)"). Before the script: the film as it was set up — the cast's faces, the idea, the place, the format, the
 * engine — and the button. While it is written: the same slate, alive — what the writer is doing now, step by step, with the
 * seconds counting and lines of script being "typed". */
import { useEffect, useState } from "react";

type T = (s: string, v?: Record<string, string | number>) => string;
export type WritersRoomIn = {
  t: T;
  faces: Array<{ name: string; img: string }>;
  plot: string;
  chips: string[];
  writing: boolean;
  onWrite: () => void;
  error?: string | null;
};

const STEPS = ["Reading your idea", "Casting the parts", "Blocking every scene", "Writing the lines", "Building the scares", "Checking it plays"];
const WRITE_SECONDS = 50;

export function WritersRoom({ t, faces, plot, chips, writing, onWrite, error }: WritersRoomIn) {
  const [sec, setSec] = useState(0);
  useEffect(() => {
    if (!writing) { setSec(0); return; }
    const id = setInterval(() => setSec((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, [writing]);
  const at = Math.min(STEPS.length - 1, Math.floor(sec / (WRITE_SECONDS / STEPS.length)));
  const pct = Math.min(95, Math.round((sec / WRITE_SECONDS) * 100));
  return (
    <div className={`wr${writing ? " is-writing" : ""}`}>
      <div className="wr-slate">
        <div className="wr-faces">
          {faces.slice(0, 4).map((f) => (
            <figure key={f.name}><img src={f.img} alt="" loading="lazy" /><figcaption>{f.name}</figcaption></figure>
          ))}
          {!faces.length ? <figure><span className="wr-q">?</span><figcaption>{t("We cast it")}</figcaption></figure> : null}
        </div>
        <div className="wr-what">
          <span className="wr-kick">{t("Your film")}</span>
          {plot ? <q className="wr-plot" dir="auto">{plot}</q> : <span className="wr-plot wr-plot-none">{t("We'll invent the story")}</span>}
          <span className="wr-chips">{chips.filter(Boolean).map((c) => <i key={c}>{c}</i>)}</span>
        </div>
      </div>
      {writing ? (
        <div className="wr-room" role="status" aria-live="polite">
          <ol className="wr-steps">
            {STEPS.map((s, i) => (
              <li key={s} className={i < at ? "done" : i === at ? "now" : ""}>
                <span aria-hidden="true">{i < at ? "✓" : i === at ? "" : "·"}</span>{t(s)}{i === at ? "…" : ""}
              </li>
            ))}
          </ol>
          <div className="wr-page" aria-hidden="true">
            <b>FADE IN:</b>
            {[92, 70, 84, 58, 76, 66, 88].map((w, i) => <span key={i} className="wr-line" style={{ width: `${w}%`, animationDelay: `${i * 0.45}s` }} />)}
          </div>
          <div className="wr-bar" aria-hidden="true"><i style={{ width: `${pct}%` }} /></div>
          <small className="wr-time">{sec < WRITE_SECONDS ? t("Usually about {n} s · {s} s in", { n: WRITE_SECONDS, s: sec }) : t("Polishing the last lines… {s} s", { s: sec })}</small>
        </div>
      ) : (
        <button type="button" className="wr-go" onClick={onWrite}>{t("Write the script — free")}</button>
      )}
      {error ? <p className="fs-err">{error}</p> : null}
      <style>{WR_CSS}</style>
    </div>
  );
}

const WR_CSS = `
.wr{display:flex;flex-direction:column;gap:14px}
.wr-slate{display:flex;gap:16px;align-items:center;padding:16px 18px;border-radius:18px;background:#14201A;color:#F3EFE4;box-shadow:0 10px 30px rgba(20,32,26,.18);flex-wrap:wrap}
.wr-faces{display:flex;gap:10px}
.wr-faces figure{margin:0;display:flex;flex-direction:column;align-items:center;gap:5px}
.wr-faces img,.wr-q{width:58px;height:58px;border-radius:50%;object-fit:cover;object-position:50% 20%;border:2px solid #E7C879;background:#24332B;display:grid;place-items:center;font:800 22px Poppins,sans-serif;color:#E7C879}
.wr-faces figcaption{font:700 11px/1 Poppins,sans-serif;letter-spacing:.02em}
.wr-what{flex:1;min-width:200px;display:flex;flex-direction:column;gap:6px}
.wr-kick{font:800 10px/1 Poppins,sans-serif;letter-spacing:.14em;text-transform:uppercase;color:#E7C879}
.wr-plot{font:600 15px/1.4 Poppins,sans-serif;quotes:"“" "”"}
.wr-plot-none{opacity:.75;font-style:italic}
.wr-chips{display:flex;flex-wrap:wrap;gap:6px}
.wr-chips i{font:600 11px/1 Poppins,sans-serif;font-style:normal;padding:6px 10px;border-radius:999px;background:rgba(243,239,228,.1);border:1px solid rgba(243,239,228,.18)}
.wr-go{align-self:stretch;min-height:52px;border:0;border-radius:14px;background:#0C7A46;color:#fff;font:800 16px Poppins,sans-serif;cursor:pointer;box-shadow:0 8px 20px rgba(12,122,70,.28)}
.wr-go:hover{filter:brightness(1.07)}
.wr-room{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.2fr);gap:16px;padding:16px;border-radius:18px;background:#FBF8F0;border:1px solid rgba(20,32,26,.10)}
@media (max-width:640px){.wr-room{grid-template-columns:1fr}}
.wr-steps{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:8px}
.wr-steps li{display:flex;gap:9px;align-items:center;font:600 13px/1.2 Poppins,sans-serif;color:rgba(20,32,26,.45)}
.wr-steps li span{width:20px;height:20px;border-radius:50%;display:grid;place-items:center;font-size:11px;background:rgba(20,32,26,.06)}
.wr-steps li.done{color:#0C7A46}.wr-steps li.done span{background:#0C7A46;color:#fff}
.wr-steps li.now{color:#14201A;font-weight:800}.wr-steps li.now span{border:2.5px solid rgba(12,122,70,.2);border-top-color:#0C7A46;background:none;animation:wr-spin .9s linear infinite}
.wr-page{position:relative;padding:14px 16px;border-radius:10px;background:#fff;box-shadow:0 2px 10px rgba(20,32,26,.08);display:flex;flex-direction:column;gap:9px;font:700 11px "Courier New",monospace;color:#14201A;min-height:150px}
.wr-line{display:block;height:8px;border-radius:4px;background:linear-gradient(90deg,rgba(20,32,26,.16),rgba(20,32,26,.06));transform-origin:left;animation:wr-type 3.2s ease-in-out infinite both}
.wr-bar{grid-column:1/-1;height:6px;border-radius:6px;background:rgba(20,32,26,.08);overflow:hidden}
.wr-bar i{display:block;height:100%;background:linear-gradient(90deg,#0C7A46,#E7C879);transition:width 1s linear}
.wr-time{grid-column:1/-1;font:500 11px/1 Poppins,sans-serif;color:rgba(20,32,26,.6);font-variant-numeric:tabular-nums}
@keyframes wr-spin{to{transform:rotate(360deg)}}
@keyframes wr-type{0%{transform:scaleX(0);opacity:.3}40%,80%{transform:scaleX(1);opacity:1}100%{transform:scaleX(1);opacity:.35}}
@media (prefers-reduced-motion:reduce){.wr-line,.wr-steps li.now span{animation:none}.wr-bar i{transition:none}}
`;
