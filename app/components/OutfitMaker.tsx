/* ADD AN OUTFIT, from the presenter's own page (2026-12-21 — the owner: "I don't see add wardrobe features … in the presenters
 * hub for cast members"). The Movie Maker's wardrobe, where he looked for it: the same request (web.film.tsx → styleOutfit),
 * the same person in new clothes, kept on the presenter and offered wherever they are cast. */
import { useState } from "react";
import { HelpurrRun } from "./CastMaking";

type T = (source: string, params?: Record<string, string | number>) => string;
const IDEAS = ["A red leather jacket", "Pyjamas and slippers", "A firefighter's uniform", "A wool coat and scarf", "A black tuxedo", "Medieval traveller's cloak"];

export function OutfitMaker({ avatarId, img, name, drawn, onMade, onClose, t }: { avatarId: string; img: string; name: string; /** a character, a monster or a soap actor — not a photographed person */ drawn?: boolean; onMade: () => void; onClose: () => void; t: T }) {
  const [desc, setDesc] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const make = async () => {
    if (busy || desc.trim().length < 3) return;
    setBusy(true); setErr("");
    try {
      const fd = new FormData();
      fd.set("intent", "styleOutfit"); fd.set("outfitImg", img); fd.set("outfitDesc", desc.trim()); fd.set("outfitAvatarId", avatarId); if (drawn) fd.set("outfitDrawn", "1");
      const r = await fetch("/web/film?_data=routes%2Fweb.film", { method: "POST", body: fd, credentials: "include" });
      const j = (await r.json().catch(() => ({}))) as { img?: string; error?: string };
      if (j.img) { onMade(); return; }
      setErr(j.error || t("Couldn't make that outfit — try another."));
    } catch { setErr(t("Couldn't make that outfit — try another.")); }
    setBusy(false);
  };
  if (busy) return <div className="om" role="status"><b>{t("Dressing {name}…", { name })}</b><HelpurrRun secs={40} /><small>{t("About a minute. Keep this open.")}</small></div>;
  return (
    <div className="om">
      <label htmlFor="om-in"><b>{t("What should {name} wear?", { name })}</b></label>
      <div className="om-row">
        <input id="om-in" value={desc} maxLength={160} onChange={(e) => setDesc(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void make(); } }} placeholder={t("A red leather jacket and jeans")} />
        <button type="button" className="om-go" disabled={desc.trim().length < 3} onClick={() => void make()}>{t("Make it")}</button>
      </div>
      <div className="om-ideas">{IDEAS.map((x) => <button key={x} type="button" onClick={() => setDesc(t(x))}>{t(x)}</button>)}</div>
      {err ? <p role="alert">{err}</p> : null}
      <button type="button" className="om-x" onClick={onClose}>{t("Cancel")}</button>
    </div>
  );
}

export const OUTFIT_MAKER_CSS = `
.om{display:grid;gap:10px;margin-top:12px;padding:14px;border-radius:16px;background:#F0F7F2;border:1px solid #D4E8DC;font:500 13px/1.4 Inter,sans-serif;color:#14201A}
.om b{font:700 14px Poppins,sans-serif}
.om small{color:#4A554E;text-align:center}
.om-row{display:flex;gap:8px}
.om-row input{flex:1;min-width:0;min-height:44px;padding:0 12px;border:1px solid #CFE2D6;border-radius:12px;background:#fff;font:500 16px Inter,sans-serif;color:#14201A}
.om-go{min-height:44px;padding:0 18px;border:0;border-radius:12px;background:#0C7A46;color:#fff;font:700 14px Inter,sans-serif;cursor:pointer}
.om-go:disabled{opacity:.5;cursor:default}
.om-ideas{display:flex;flex-wrap:wrap;gap:6px}
.om-ideas button{min-height:34px;padding:0 12px;border:1px solid #CFE2D6;border-radius:999px;background:#fff;color:#14201A;font:600 12px Inter,sans-serif;cursor:pointer}
.om p{margin:0;color:#8A2B1E}
.om-x{justify-self:start;min-height:36px;padding:0;border:0;background:none;color:#4A554E;font:600 12.5px Inter,sans-serif;text-decoration:underline;cursor:pointer}
.pc-look-add .pc-look-img{display:grid;place-items:center;background:#F0F7F2;border:1.5px dashed #8CC3A6;border-radius:inherit;color:#0C7A46;font:800 26px Poppins,sans-serif}
`;
