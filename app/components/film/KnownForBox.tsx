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
        <span className="kf-ttl"><b>{t("{name} is known for", { name })}</b><small>{t("The writer uses one if it makes the story better — never all three.")}</small></span>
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
.kf{display:flex;flex-direction:column;gap:8px;margin-top:10px;padding:12px 14px;border-radius:16px;background:linear-gradient(180deg,#FFFDF7,#F8F2E3);border:1px solid rgba(12,122,70,.16);font-family:Poppins,sans-serif;color:#14201A}
.kf.is-ask{border-color:#B8892B;box-shadow:0 0 0 3px rgba(231,200,121,.28)}
.kf-head{display:flex;align-items:center;gap:10px}
.kf-head img{width:38px;height:38px;border-radius:50%;object-fit:cover;object-position:50% 20%;border:2px solid #fff;box-shadow:0 0 0 2px #0C7A46}
.kf-ttl{flex:1;display:flex;flex-direction:column;gap:2px}
.kf-ttl b{font:700 13.5px/1.2 Poppins,sans-serif}
.kf-ttl small{font:500 11.5px/1.3 Poppins,sans-serif;color:rgba(20,32,26,.62)}
.kf-reset{border:0;background:none;color:#0C7A46;font:700 12px Poppins,sans-serif;cursor:pointer;padding:6px}
.kf-rows{display:flex;flex-direction:column;gap:6px}
.kf-row{display:flex;align-items:center;gap:8px;padding:0 10px;min-height:44px;border-radius:12px;background:#fff;border:1px solid rgba(20,32,26,.10)}
.kf-row:focus-within{border-color:#0C7A46;box-shadow:0 0 0 3px rgba(12,122,70,.14)}
.kf-row>span{width:20px;height:20px;flex:none;border-radius:50%;display:grid;place-items:center;font:700 11px Poppins,sans-serif;color:#B8892B;background:rgba(231,200,121,.22)}
.kf-row input{flex:1;min-width:0;border:0;background:none;outline:none;font:500 14px Poppins,sans-serif;color:#14201A;padding:10px 0}
.kf-row input::placeholder{color:rgba(20,32,26,.38)}
.kf-n{font:600 10.5px Poppins,sans-serif;color:rgba(20,32,26,.38);font-variant-numeric:tabular-nums}
.kf-ask{margin:0;font:600 12px/1.35 Poppins,sans-serif;color:#8A5A00}
`;
