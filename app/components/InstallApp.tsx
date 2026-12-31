/* SAVE IT TO THE HOME SCREEN — the owner, 2026-12-31: "would be cute if we could get a 'Click to save to Homescreen' with
 * an App Emoji within the dashboard as a shortcut in the meantime so customer doesnt have to follow the save a website
 * ordeal" (the app-store versions come later).
 *
 * One small button on the dashboard, shown ONLY when it can do something:
 *   • Android / desktop Chrome, Edge, Samsung: the browser hands the page an install prompt (`beforeinstallprompt`,
 *     caught in root.tsx before React is awake) — one tap opens the browser's own "Install app" sheet.
 *   • iPhone / iPad: no page can add itself there, so the tap opens the two steps (Share → Add to Home Screen).
 * Never shown when the page is already running from the home screen, and gone for good once dismissed or installed.
 * Nothing is drawn on the server or on the first client pass, so it can never trip hydration. */
import { useEffect, useState } from "react";
import { useT } from "../lib/ui-lang";
import { installWay } from "../lib/install-way";

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice?: Promise<{ outcome: "accepted" | "dismissed" }> };
declare global { interface Window { __emInstall?: InstallEvent | null } }

const GONE = "em-install-gone";

export function InstallApp() {
  const t = useT();
  const [way, setWay] = useState<"prompt" | "ios" | null>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const see = () => {
      let gone = false;
      try { gone = localStorage.getItem(GONE) === "1"; } catch { /* private mode: it just shows */ }
      const nav = navigator as Navigator & { standalone?: boolean };
      setWay(installWay({
        standalone: !!nav.standalone || window.matchMedia("(display-mode: standalone)").matches,
        gone, prompt: !!window.__emInstall, ua: nav.userAgent || "", touchMac: nav.platform === "MacIntel" && nav.maxTouchPoints > 1,
      }));
    };
    see();
    const done = () => { try { localStorage.setItem(GONE, "1"); } catch { /* fine */ } window.__emInstall = null; setWay(null); };
    window.addEventListener("em-install", see);
    window.addEventListener("appinstalled", done);
    return () => { window.removeEventListener("em-install", see); window.removeEventListener("appinstalled", done); };
  }, []);
  if (!way) return null;
  const dismiss = () => { try { localStorage.setItem(GONE, "1"); } catch { /* fine */ } setWay(null); };
  const tap = async () => {
    if (way === "ios") { setOpen((v) => !v); return; }
    const ev = window.__emInstall;
    if (!ev) return;
    try { await ev.prompt(); const c = await ev.userChoice; if (c && c.outcome === "accepted") dismiss(); } catch { /* the browser said no: nothing to do */ }
    window.__emInstall = null; // a prompt can be used once
    setWay(null);
  };
  return (
    <div className="em-inst">
      <div className="em-inst-row">
        <button type="button" className="em-inst-btn" onClick={tap} aria-expanded={way === "ios" ? open : undefined}>
          <img src="/app/icon-192.png?v=1" alt="" width={28} height={28} />
          <span>{t("Save to Home Screen")}</span>
        </button>
        <button type="button" className="em-inst-x" onClick={dismiss} aria-label={t("Dismiss")}>✕</button>
      </div>
      {way === "ios" && open ? (
        <ol className="em-inst-steps">
          <li><b>1</b><span>{t("Tap the Share button")}</span>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 3v12M12 3l-4 4M12 3l4 4M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </li>
          <li><b>2</b><span>{t("Choose “Add to Home Screen”")}</span>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M12 8.5v7M8.5 12h7" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
          </li>
        </ol>
      ) : null}
    </div>
  );
}

export const INSTALL_CSS = `
.em-inst{display:flex;flex-direction:column;align-items:center;gap:8px;margin-top:12px;}
.em-inst-row{display:inline-flex;align-items:center;gap:4px;}
.em-inst-btn{display:inline-flex;align-items:center;gap:10px;min-height:44px;white-space:nowrap;padding:6px 16px 6px 8px;border-radius:999px;border:1px solid var(--line2,#D7DCCB);background:var(--card,#fff);color:var(--ink,#14201A);font:inherit;font-weight:700;font-size:13.5px;cursor:pointer;box-shadow:0 6px 16px -12px rgba(20,32,26,.55);transition:border-color .14s,transform .14s;}
.em-inst-btn:hover{border-color:#0C7A46;}
.em-inst-btn:active{transform:scale(.98);}
.em-inst-btn img{width:28px;height:28px;border-radius:8px;display:block;box-shadow:0 0 0 1px rgba(20,32,26,.1);}
.em-inst-x{flex:0 0 44px;width:44px;height:44px;border:0;background:none;color:var(--ink2,#4A554E);font-size:13px;cursor:pointer;border-radius:999px;}
.em-inst-x:hover{color:var(--ink,#14201A);}
.em-inst-steps{list-style:none;margin:0;padding:10px 14px;display:flex;flex-direction:column;gap:8px;border-radius:14px;border:1px solid var(--line2,#D7DCCB);background:var(--card,#fff);color:var(--ink,#14201A);font-size:13.5px;text-align:left;}
.em-inst-steps li{display:flex;align-items:center;gap:10px;}
.em-inst-steps b{flex:0 0 22px;height:22px;border-radius:50%;background:#0C7A46;color:#fff;font-size:12px;display:grid;place-items:center;}
.em-inst-steps span{flex:1;}
.em-inst-steps svg{color:#0C7A46;flex:0 0 20px;}
@media(prefers-reduced-motion:reduce){.em-inst-btn{transition:none;}}
`;
