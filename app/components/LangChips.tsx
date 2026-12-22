/* WHAT LANGUAGE THE FILM SPEAKS — asked in the open, every time (a tester in Pakistan, 2026-12-22, the second time he said it: "when we
 * make video they automatically select on urdu language video generation instead they show option whixh language you make video").
 * It was a small "EN ⌄" menu that quietly kept the last film's language; and with a script on the page the first pick only ASKED, in a
 * menu that had closed. Now each language is a button: the one it will speak is lit, and a second tap lands where the first did. */
import { CONTENT_LANG_NATIVE } from "../lib/content-lang";

export function LangChips({ value, armed = null, onPick, label, note = null }: { value: string; /** the one tapped once, waiting for its second tap */ armed?: string | null; onPick: (code: string) => void; label: string; note?: string | null }) {
  return (
    <div className="lgc">
      <style dangerouslySetInnerHTML={{ __html: LANG_CHIPS_CSS }} />
      <b className="lgc-l" id="lgc-l">{label}</b>
      <div className="lgc-r" role="group" aria-labelledby="lgc-l">
        {Object.entries(CONTENT_LANG_NATIVE).map(([code, name]) => (
          <button key={code} type="button" lang={code} data-lang={code} className={`${value === code ? "is-on" : ""}${armed === code ? " is-ask" : ""}`} aria-pressed={value === code} onClick={() => onPick(code)}>{value === code ? <span aria-hidden="true">✓ </span> : null}{name}</button>
        ))}
      </div>
      {armed && note ? <p className="lgc-n" role="status">{note}</p> : null}
    </div>
  );
}
const LANG_CHIPS_CSS = `
.lgc{margin-top:16px}
.lgc-l{display:block;margin-bottom:8px;font:800 14.5px/1.3 Poppins,system-ui,sans-serif;color:#14201A}
.lgc-r{display:flex;flex-wrap:wrap;gap:7px}
.lgc-r button{min-height:42px;padding:0 14px;border:0;border-radius:99px;background:#fff;box-shadow:0 0 0 1.5px #C9D3CC;color:#14201A;font:700 13.5px/1.4 Inter,system-ui,sans-serif;cursor:pointer}
.lgc-r .is-on{background:#0C7A46;color:#fff;box-shadow:none}
.lgc-r .is-ask{box-shadow:0 0 0 2.5px #C99A2E;background:#FFF6DC}
.lgc-r button:focus-visible{outline:3px solid #C99A2E;outline-offset:2px}
.lgc-n{margin:9px 0 0;padding:9px 12px;border-radius:12px;background:#FFF6DC;color:#5E450D;font:600 13px/1.4 Inter,system-ui,sans-serif}
.is-dark .lgc-l,[data-theme=dark] .lgc-l{color:#FFFDF7}
`;
