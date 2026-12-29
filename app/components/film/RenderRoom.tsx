/* THE FILM BEING MADE, ALIVE (the owner 12-17, of the "Rendering — it lands in your Archive" card: "this whole section here
 * appears to just be void of all things fun and intelligent"; then "more easymode… Need helpurr cat"). In the hub's look: a REC
 * light and the clock, director Helpurr saying what is happening, the cast in it, the stages with the one it is most likely at
 * now (by the time rolling against the estimate), the running Helpurr on the bar, and a way to the Archive. The start time is
 * kept in the session so coming back carries on where it was. */
import { useEffect, useState } from "react";
import { HELPURR_CSS, HelpurrBar, HelpurrSays } from "./HelpurrBar";

type T = (s: string, v?: Record<string, string | number>) => string;
const STAGES = ["Script locked", "Drawing every scene", "Filming the shots", "Recording the voices", "Mixing the sound", "The final cut"];
const SAYS = ["Script's locked. No more rewrites!", "Drawing every scene, one by one…", "Cameras rolling. This is the long part — grab a snack.", "Getting everyone's voice just right…", "Turning up the creaks and the quiet…", "Last cut. Almost ready for you!"];

/** (…and any film that is not a horror: "Turning up the creaks and the quiet…" was said over soaps and comedies) */
const SOUND_SAY = "Mixing the sound so every word lands…";
export function RenderRoom({ t, faces, title, minutes, archiveHref, sentAt, scary = false }: { t: T; /** a horror film: its sound line speaks of creaks */ scary?: boolean; faces: Array<{ name: string; img: string }>; title: string; minutes: number; archiveHref: string; sentAt?: number }) {
  // (THE CLOCK IS THIS SEND'S — 12-20: it was kept per TITLE, so "Humming at the Door", sent an hour after a panel with that
  //  title had first shown in the tab, opened at 77:48, "any minute now", "Last cut. Almost ready for you!". The page passes
  //  the moment its send came back; without it, the old per-title clock.)
  const key = `rr:${title}${sentAt ? `@${sentAt}` : ""}`;
  const [start, setStart] = useState<number>(() => sentAt || Date.now());
  const [now, setNow] = useState<number>(() => Date.now());
  useEffect(() => {
    try { const kept = Number(sessionStorage.getItem(key)); if (kept > 0) setStart(kept); else sessionStorage.setItem(key, String(sentAt || Date.now())); } catch { /* none */ }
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
      <div className="rr-mid">
        <HelpurrSays text={t(!scary && at === 4 ? SOUND_SAY : SAYS[at])} />
        {faces.length ? <div className="rr-cast">{faces.slice(0, 4).map((f) => <figure key={f.name}><img src={f.img} alt="" loading="lazy" /><figcaption>{f.name}</figcaption></figure>)}</div> : null}
      </div>
      <ol className="rr-stages">
        {STAGES.map((s, i) => <li key={s} className={i < at ? "done" : i === at ? "now" : ""}><span aria-hidden="true">{i < at ? "✓" : ""}</span>{t(s)}</li>)}
      </ol>
      <HelpurrBar pct={Math.round(frac * 100)} />
      <p className="rr-note">{t("You can close this page — your film keeps rolling and lands in your Archive.")} <a href={archiveHref}>{t("Open Archive")} →</a></p>
      <style dangerouslySetInnerHTML={{ __html: RR_CSS + HELPURR_CSS }} />
    </div>
  );
}

const RR_CSS = `
.rr{display:flex;flex-direction:column;gap:12px;padding:16px 18px;border-radius:18px;background:linear-gradient(180deg,#FFFDF7,#F8F2E3);border:1px solid rgba(12,122,70,.14);box-shadow:0 8px 22px -16px rgba(20,32,26,.4);font-family:Poppins,sans-serif;color:#14201A}
.rr-top{display:flex;align-items:center;gap:8px;font:700 14px Poppins,sans-serif;flex-wrap:wrap}
.rr-rec{width:11px;height:11px;border-radius:50%;background:#E5484D;box-shadow:0 0 0 0 rgba(229,72,77,.6);animation:rr-pulse 1.4s ease-out infinite}
.rr-clock{font:700 14px "Courier New",monospace;font-variant-numeric:tabular-nums;color:#B8892B}
.rr-left{margin-left:auto;font:600 12px Poppins,sans-serif;color:#0C7A46}
.rr-mid{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;flex-wrap:wrap}
.rr-cast{display:flex;gap:10px}
.rr-cast figure{margin:0;display:flex;flex-direction:column;align-items:center;gap:4px}
.rr-cast img{width:46px;height:46px;border-radius:50%;object-fit:cover;object-position:50% 20%;border:3px solid #fff;box-shadow:0 0 0 2px #0C7A46}
.rr-cast figcaption{font:700 10px Poppins,sans-serif}
.rr-stages{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:7px}
.rr-stages li{display:flex;align-items:center;gap:8px;font:600 12px Poppins,sans-serif;color:rgba(20,32,26,.4)}
.rr-stages li span{width:18px;height:18px;flex:none;border-radius:50%;display:grid;place-items:center;font-size:10px;background:rgba(20,32,26,.06)}
.rr-stages li.done{color:#0C7A46}.rr-stages li.done span{background:#0C7A46;color:#fff}
.rr-stages li.now{color:#14201A;font-weight:800}.rr-stages li.now span{border:2px solid rgba(12,122,70,.2);border-top-color:#0C7A46;background:none;animation:rr-spin .9s linear infinite}
.rr-note{margin:0;font:500 12px/1.4 Poppins,sans-serif;color:rgba(20,32,26,.7)}
.rr-note a{color:#0C7A46;font-weight:700;text-decoration:none}
@keyframes rr-pulse{70%{box-shadow:0 0 0 8px rgba(229,72,77,0)}100%{box-shadow:0 0 0 0 rgba(229,72,77,0)}}
@keyframes rr-spin{to{transform:rotate(360deg)}}
@media (prefers-reduced-motion:reduce){.rr-rec,.rr-stages li.now span{animation:none}}
`;
