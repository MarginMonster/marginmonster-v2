/* WHAT THE CREATURE IS KNOWN FOR (the owner 2026-12-17: "creature has the potential to do X, or X happens typically when creature
 * is around… im think like 3 things per creature - handed to the writer"; then "stock cast members have the abilities pre filled
 * out, custom monsters they need to prompt the Known for… also editable, limited characters to avoid cramming"). Three short
 * lines under the idea: a stock creature's filled in, a member's own creature's asked for; each one editable, KNOWN_FOR_MAX
 * characters. The writer is told to use one if it lifts the story, two at most (film-engine.server.ts → pickedAll). */
import { KNOWN_FOR_COUNT, KNOWN_FOR_MAX } from "../../lib/known-for";

type T = (s: string, v?: Record<string, string | number>) => string;

export function KnownForBox({ t, name, img, lines, own, onChange, onReset }: { t: T; name: string; img?: string; lines: string[]; own: boolean; onChange: (i: number, v: string) => void; onReset?: () => void }) {
  const rows = Array.from({ length: KNOWN_FOR_COUNT }, (_, i) => lines[i] || "");
  const empty = rows.every((r) => !r.trim());
  return (
    <div className={`kf${own && empty ? " is-ask" : ""}`}>
      <div className="kf-head">
        {img ? <img src={img} alt="" aria-hidden="true" /> : null}
        <span className="kf-ttl"><i className="kf-kick">{t("Known for")}</i><b>{t("{name} is known for", { name })}</b><small>{t("The writer uses one if it makes the story better — never all three.")}</small></span>
        {onReset && !own ? <button type="button" className="kf-reset" onClick={onReset}>{t("Reset")}</button> : null}
      </div>
      <div className="kf-rows">
        {rows.map((v, i) => (
          <label key={i} className="kf-row">
            <span aria-hidden="true">{i + 1}</span>
            <input type="text" value={v} maxLength={KNOWN_FOR_MAX} dir="auto"
              placeholder={t(i === 0 ? "e.g. lights flicker when it's near" : i === 1 ? "e.g. only moves when nobody looks" : "e.g. leaves wet footprints")}
              aria-label={t("Known for {n}", { n: i + 1 })} onChange={(e) => onChange(i, e.target.value)} />
            <small className="kf-n" aria-hidden="true">{KNOWN_FOR_MAX - v.length}</small>
          </label>
        ))}
      </div>
      {own && empty ? <p className="kf-ask" role="status">{t("Your creature is new — tell the writer what it's known for.")}</p> : null}
      <style dangerouslySetInnerHTML={{ __html: KF_CSS }} />
    </div>
  );
}

const KF_CSS = `
.kf{display:flex;flex-direction:column;gap:0;margin-top:12px;border-radius:18px;overflow:hidden;background:#FFFDF7;border:2px solid #D9B45A;box-shadow:0 10px 26px -14px rgba(20,32,26,.45),0 0 0 4px rgba(231,200,121,.18);font-family:Poppins,sans-serif;color:#14201A}
.kf.is-ask{animation:kf-ask 2.4s ease-in-out infinite}
@keyframes kf-ask{0%,100%{box-shadow:0 10px 26px -14px rgba(20,32,26,.45),0 0 0 4px rgba(231,200,121,.18)}50%{box-shadow:0 10px 26px -14px rgba(20,32,26,.45),0 0 0 8px rgba(231,200,121,.34)}}
.kf-head{display:flex;align-items:center;gap:12px;padding:12px 14px;background:linear-gradient(135deg,#0C7A46,#095A34);color:#fff}
.kf-head img{width:42px;height:42px;border-radius:50%;object-fit:cover;object-position:50% 20%;border:2px solid #E7C879}
.kf-ttl{flex:1;display:flex;flex-direction:column;gap:2px}
.kf-kick{font:800 10.5px/1 Poppins,sans-serif;font-style:normal;letter-spacing:.14em;text-transform:uppercase;color:#E7C879}
.kf-ttl b{font:700 15px/1.2 Poppins,sans-serif;color:#fff}
.kf-ttl small{font:500 11.5px/1.35 Poppins,sans-serif;color:rgba(255,255,255,.78)}
.kf-reset{border:1px solid rgba(231,200,121,.6);background:rgba(255,255,255,.08);color:#E7C879;font:700 12px Poppins,sans-serif;cursor:pointer;padding:6px 12px;border-radius:999px;min-height:32px}
.kf-rows{display:flex;flex-direction:column;gap:8px;padding:12px 14px 14px}
.kf-row{display:flex;align-items:center;gap:10px;padding:0 12px;min-height:48px;border-radius:14px;background:#fff;border:1px solid rgba(20,32,26,.10);box-shadow:0 1px 0 rgba(20,32,26,.04)}
.kf-row:focus-within{border-color:#0C7A46;box-shadow:0 0 0 3px rgba(12,122,70,.16)}
.kf-row>span{width:26px;height:26px;flex:none;border-radius:50%;display:grid;place-items:center;font:800 12px Poppins,sans-serif;color:#5A3E00;background:linear-gradient(180deg,#F3DB94,#D9B45A);box-shadow:inset 0 -1px 0 rgba(0,0,0,.12)}
.kf-row input{flex:1;min-width:0;border:0;background:none;outline:none;font:600 14.5px Poppins,sans-serif;color:#14201A;padding:12px 0}
.kf-row input::placeholder{color:rgba(20,32,26,.38);font-weight:500}
.kf-n{font:600 10.5px Poppins,sans-serif;color:rgba(20,32,26,.38);font-variant-numeric:tabular-nums}
.kf-ask{margin:0;padding:0 14px 14px;font:600 12.5px/1.35 Poppins,sans-serif;color:#8A5A00}
@media (prefers-reduced-motion:reduce){.kf.is-ask{animation:none}}
`;
