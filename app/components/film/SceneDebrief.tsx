/* THE SCENE DEBRIEF (2026-12-17 — the owner: "a slim scene debrief that informs users of content within the scene that built it,
 * can be expanded and editable for a regeneration… they want a third in scene, or… cut one. Change the place, change the action
 * descriptions" — "style it easy mode and have scene fully spelled out"). Under each scene's picture: who is in it, who is only
 * heard, and what happens — one slim line; open, the scene spelled out shot by shot, and every part of it changeable: tap a face
 * in or out, retype the place, retype what happens, then "Rewrite this scene" (only this scene changes — lib/scene-edit.ts). */
import { useEffect, useState } from "react";
import type { SceneDebrief as Debrief } from "../../lib/scene-edit";
import { SCENE_EDIT_WHAT_MAX } from "../../lib/scene-edit";

type T = (s: string, v?: Record<string, string | number>) => string;

const CSS = `
.sd{border-top:1px solid var(--fk-line,#E6DCC4);background:linear-gradient(180deg,#FBF6EA,#fff);font-family:Poppins,system-ui,sans-serif;color:#14201A}
.sd-bar{display:flex;align-items:center;gap:8px;padding:9px 12px;min-height:44px;width:100%;border:0;background:none;cursor:pointer;text-align:left;font:inherit;color:inherit}
.sd-faces{display:flex;flex:0 0 auto}
.sd-face{width:26px;height:26px;border-radius:50%;background:#dfe9e2 center/cover;border:2px solid #fff;margin-left:-7px;box-shadow:0 1px 2px rgba(20,32,26,.18);display:grid;place-items:center;font-size:11px;font-weight:700;color:#0C7A46}
.sd-face:first-child{margin-left:0}
.sd-face.heard{opacity:.55;filter:grayscale(.6)}
.sd-sum{flex:1;min-width:0;font-size:12.5px;line-height:1.35;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.sd-sum b{color:#0C7A46;font-weight:700}
.sd-open{flex:0 0 auto;display:inline-flex;align-items:center;gap:5px;min-height:32px;border:1.5px solid #0C7A46;color:#fff;background:#0C7A46;border-radius:999px;padding:6px 13px;font:700 12.5px Poppins,system-ui,sans-serif;box-shadow:0 1px 2px rgba(20,32,26,.18)}
.sd-bar:disabled .sd-open{opacity:.5}
.sd-body{display:grid;gap:12px;padding:4px 12px 14px}
.sd-k{font-size:10.5px;letter-spacing:.11em;text-transform:uppercase;color:#5f6b61;font-weight:700;margin:0 0 6px}
.sd-chips{display:flex;flex-wrap:wrap;gap:6px}
.sd-chip{display:inline-flex;align-items:center;gap:6px;min-height:36px;border:1.5px solid #E6DCC4;background:#fff;border-radius:999px;padding:3px 11px 3px 3px;font:600 12.5px Poppins,system-ui,sans-serif;color:#14201A;cursor:pointer}
.sd-chip .sd-face{margin:0;border:0;box-shadow:none}
.sd-chip.on{border-color:#0C7A46;background:#E7F3EC}
.sd-chip.on::after{content:"✓";color:#0C7A46;font-weight:800}
.sd-chip.heard::after{content:"heard";font-size:10px;font-weight:600;color:#8a6d00;background:#FFF4CC;border-radius:6px;padding:1px 5px}
.sd-in,.sd-what{width:100%;box-sizing:border-box;border:1.5px solid #E6DCC4;border-radius:12px;padding:9px 11px;font:13px/1.45 Poppins,system-ui,sans-serif;background:#fff;color:#14201A;resize:vertical}
.sd-in:focus,.sd-what:focus{outline:2px solid #0C7A46;outline-offset:1px;border-color:#0C7A46}
.sd-lines{display:grid;gap:4px;font-size:12.5px;line-height:1.4}
.sd-lines b{color:#0C7A46;font-weight:700;margin-right:4px}
.sd-go{border:0;border-radius:14px;background:#0C7A46;color:#fff;padding:12px;font:700 14px Poppins,system-ui,sans-serif;cursor:pointer;min-height:48px}
.sd-go small{display:block;font-weight:400;font-size:11px;opacity:.88}
.sd-go:disabled{opacity:.5;cursor:default}
[data-theme="dark"] .sd{background:linear-gradient(180deg,#14201A,#101a15);color:#EDE6D3;border-color:#2b3a31}
[data-theme="dark"] .sd-chip,[data-theme="dark"] .sd-in,[data-theme="dark"] .sd-what{background:#1b2a22;color:#EDE6D3;border-color:#2b3a31}
`;

export function SceneDebrief({ debrief, cast, faceOf, held, n, onEdit, t }: {
  debrief: Debrief; cast: ReadonlyArray<string>; faceOf: (name: string) => string | null; held: boolean; n: number;
  onEdit: (edit: { people: string[]; where: string; what: string }) => void; t: T;
}) {
  const [open, setOpen] = useState(false);
  const [people, setPeople] = useState<string[]>(debrief.inScene);
  const [where, setWhere] = useState(debrief.where);
  const [what, setWhat] = useState(debrief.happens.join("\n"));
  // (a new script, or this scene written again: the debrief shows what is there now)
  const sig = `${debrief.inScene.join("|")}#${debrief.where}#${debrief.happens.join("|")}`;
  useEffect(() => { setPeople(debrief.inScene); setWhere(debrief.where); setWhat(debrief.happens.join("\n")); }, [sig]); // eslint-disable-line react-hooks/exhaustive-deps
  const face = (name: string) => {
    const u = faceOf(name);
    return <span className="sd-face" style={u ? { backgroundImage: `url(${JSON.stringify(u)})` } : undefined} aria-hidden="true">{u ? "" : name.slice(0, 1)}</span>;
  };
  const changed = people.join("|") !== debrief.inScene.join("|") || where.trim() !== debrief.where || what.trim() !== debrief.happens.join("\n");
  const first = debrief.happens[0] || "";
  return (
    <div className="sd">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <button type="button" className="sd-bar" onClick={() => setOpen((o) => !o)} aria-expanded={open} disabled={held}>
        <span className="sd-faces">
          {debrief.inScene.map((p) => <span key={p}>{face(p)}</span>)}
          {debrief.heard.map((p) => <span key={`h-${p}`} className="sd-face heard" title={t("{name} is heard, not seen", { name: p })} style={faceOf(p) ? { backgroundImage: `url(${JSON.stringify(faceOf(p))})` } : undefined}>{faceOf(p) ? "" : p.slice(0, 1)}</span>)}
        </span>
        <span className="sd-sum" dir="auto"><b>{debrief.inScene.join(", ") || t("Nobody seen")}</b>{debrief.heard.length ? ` · ${t("heard: {names}", { names: debrief.heard.join(", ") })}` : ""} — {first}</span>
        <span className="sd-open">{open ? t("Close") : <><span aria-hidden="true">✎</span>{t("Edit scene")}</>}</span>
      </button>
      {open && (
        <div className="sd-body">
          <div>
            <p className="sd-k">{t("In this scene")}</p>
            <div className="sd-chips" role="group" aria-label={t("In this scene")}>
              {cast.map((c) => {
                const on = people.includes(c);
                const heard = !on && debrief.heard.includes(c);
                return (
                  <button type="button" key={c} className={`sd-chip${on ? " on" : ""}${heard ? " heard" : ""}`} aria-pressed={on} disabled={held}
                    onClick={() => setPeople((p) => (p.includes(c) ? p.filter((x) => x !== c) : cast.filter((x) => x === c || p.includes(x))))}>
                    {face(c)}{c}
                  </button>
                );
              })}
            </div>
          </div>
          <label>
            <p className="sd-k">{t("Where")}</p>
            <input className="sd-in" dir="auto" value={where} maxLength={220} onChange={(e) => setWhere(e.target.value)} disabled={held} />
          </label>
          <label>
            <p className="sd-k">{t("What happens, shot by shot")}</p>
            <textarea className="sd-what" dir="auto" rows={Math.min(10, Math.max(4, debrief.happens.length + 1))} value={what} maxLength={SCENE_EDIT_WHAT_MAX} onChange={(e) => setWhat(e.target.value)} disabled={held} />
          </label>
          {debrief.lines.length > 0 && (
            <div>
              <p className="sd-k">{t("What is said")}</p>
              <div className="sd-lines" dir="auto">{debrief.lines.map((l, i) => <div key={i}><b>{l.who}</b>{l.line}</div>)}</div>
            </div>
          )}
          <button type="button" className="sd-go" disabled={held || !changed} onClick={() => onEdit({ people, where: where.trim(), what: what.trim() })}>
            {t("Rewrite scene {n}", { n })}
            <small>{changed ? t("Only this scene changes — then redraw its picture") : t("Change who's in it, where, or what happens")}</small>
          </button>
        </div>
      )}
    </div>
  );
}
