/* THE FILM BEING MADE, ALIVE (the owner 12-17, of the "Rendering — it lands in your Archive" card: "this whole section here
 * appears to just be void of all things fun and intelligent"). The cast who are in it, the stages a film goes through with the
 * one it is most likely at now (by the time it has been rolling against the estimate), the minutes counting, and a way to the
 * Archive. The time is kept in the session so coming back to the page carries on where it was. */
import { useEffect, useState } from "react";

type T = (s: string, v?: Record<string, string | number>) => string;
const STAGES = ["Script locked", "Drawing every scene", "Filming the shots", "Recording the voices", "Mixing the sound", "The final cut"];

export function RenderRoom({ t, faces, title, minutes, archiveHref }: { t: T; faces: Array<{ name: string; img: string }>; title: string; minutes: number; archiveHref: string }) {
  const key = `rr:${title}`;
  const [start, setStart] = useState<number>(() => Date.now());
  const [now, setNow] = useState<number>(() => Date.now());
  useEffect(() => {
    try { const kept = Number(sessionStorage.getItem(key)); if (kept > 0) setStart(kept); else sessionStorage.setItem(key, String(Date.now())); } catch { /* none */ }
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [key]);
  const total = Math.max(1, minutes) * 60;
  const gone = Math.max(0, Math.round((now - start) / 1000));
  const frac = Math.min(0.96, gone / total);
  const at = Math.min(STAGES.length - 1, 1 + Math.floor(frac * (STAGES.length - 1)));
  const left = Math.max(1, Math.round((total - gone) / 60));
  const mm = `${Math.floor(gone / 60)}:${String(gone % 60).padStart(2, "0")}`;
  return (
    <div className="rr" role="status" aria-live="polite">
      <div className="rr-top">
        <span className="rr-rec" aria-hidden="true" /> <b>{t("Rolling")}</b> <span className="rr-clock">{mm}</span>
        <span className="rr-left">{gone < total ? t("about {n} min to go", { n: left }) : t("any minute now")}</span>
      </div>
      {faces.length ? (
        <div className="rr-cast">{faces.slice(0, 4).map((f) => <figure key={f.name}><img src={f.img} alt="" loading="lazy" /><figcaption>{f.name}</figcaption></figure>)}</div>
      ) : null}
      <ol className="rr-stages">
        {STAGES.map((s, i) => <li key={s} className={i < at ? "done" : i === at ? "now" : ""}><span aria-hidden="true">{i < at ? "✓" : ""}</span>{t(s)}</li>)}
      </ol>
      <div className="rr-bar" aria-hidden="true"><i style={{ width: `${Math.round(frac * 100)}%` }} /></div>
      <p className="rr-note">{t("You can close this page — your film keeps rolling and lands in your Archive.")} <a href={archiveHref}>{t("Open Archive")} →</a></p>
      <style>{RR_CSS}</style>
    </div>
  );
}

const RR_CSS = `
.rr{display:flex;flex-direction:column;gap:12px;padding:16px 18px;border-radius:18px;background:#14201A;color:#F3EFE4;box-shadow:0 10px 30px rgba(20,32,26,.18)}
.rr-top{display:flex;align-items:center;gap:8px;font:700 14px Poppins,sans-serif;flex-wrap:wrap}
.rr-rec{width:11px;height:11px;border-radius:50%;background:#E5484D;box-shadow:0 0 0 0 rgba(229,72,77,.6);animation:rr-pulse 1.4s ease-out infinite}
.rr-clock{font:700 14px "Courier New",monospace;font-variant-numeric:tabular-nums;color:#E7C879}
.rr-left{margin-left:auto;font:500 12px Poppins,sans-serif;opacity:.75}
.rr-cast{display:flex;gap:10px}
.rr-cast figure{margin:0;display:flex;flex-direction:column;align-items:center;gap:4px}
.rr-cast img{width:46px;height:46px;border-radius:50%;object-fit:cover;object-position:50% 20%;border:2px solid #E7C879}
.rr-cast figcaption{font:700 10px Poppins,sans-serif}
.rr-stages{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:7px}
.rr-stages li{display:flex;align-items:center;gap:8px;font:600 12px Poppins,sans-serif;opacity:.45}
.rr-stages li span{width:18px;height:18px;border-radius:50%;display:grid;place-items:center;font-size:10px;background:rgba(243,239,228,.1)}
.rr-stages li.done{opacity:.9}.rr-stages li.done span{background:#0C7A46;color:#fff}
.rr-stages li.now{opacity:1;font-weight:800;color:#E7C879}.rr-stages li.now span{border:2px solid rgba(231,200,121,.25);border-top-color:#E7C879;background:none;animation:rr-spin .9s linear infinite}
.rr-bar{height:6px;border-radius:6px;background:rgba(243,239,228,.12);overflow:hidden}
.rr-bar i{display:block;height:100%;background:linear-gradient(90deg,#0C7A46,#E7C879);transition:width 1s linear}
.rr-note{margin:0;font:500 12px/1.4 Poppins,sans-serif;opacity:.8}
.rr-note a{color:#E7C879;font-weight:700;text-decoration:none}
@keyframes rr-pulse{70%{box-shadow:0 0 0 8px rgba(229,72,77,0)}100%{box-shadow:0 0 0 0 rgba(229,72,77,0)}}
@keyframes rr-spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.rr-rec,.rr-stages li.now span{animation:none}}
`;
