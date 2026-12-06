/* THE OWNER'S BACK OFFICE — one look for every /admin page.
 *
 * His ask, 2026-12-05: make the admin view where he sees members' posts "actually look good and
 * understandable for me personally … where I can see testers and users things in a stylish manner simply".
 *
 * So the three owner pages (dashboard, members, one member's things) share this: the app's deep-green dark
 * (the Movie Maker's own wall, components/film/film-kit-style.ts), brand green #0C7A46, ink #14201A, cream,
 * Poppins for headings, phone-first. Presentation only — the pages' loaders and owner gates are their own.
 *
 * WHO IS WHO. A beta TESTER is an account made at /admin/seed-beta: it is named "Beta Tester" when that page
 * creates it, and it is given an active Legend plan with no Stripe subscription and no trial. A real Legend
 * member always has a Stripe subscription (it is never cleared), so that plan without one is only ever a
 * granted one. The owner's own login (ADMIN_EMAILS) is "You". Everyone else is a real USER. */

import { Link } from "@remix-run/react";

export type Who = "user" | "tester" | "you";

export const WHO_WORD: Record<Who, string> = { user: "User", tester: "Tester", you: "You" };

/** The plain tag beside a person: green User, gold Tester, outlined You. */
export function WhoTag({ who }: { who: Who }) {
  return <span className={`adm-who adm-who-${who}`}>{WHO_WORD[who]}</span>;
}

/** The bar at the top of every owner page: the cat, "Back office", and the two places to go. */
export function AdminBar({ here }: { here: "dashboard" | "members" | "member" }) {
  return (
    <nav className="adm-bar" aria-label="Back office">
      <span className="adm-brand">
        <img src="/helpurr-icon.png?v=3" alt="" width={28} height={28} />
        <span>Back office</span>
      </span>
      <span className="adm-nav">
        <Link to="/admin/dashboard" aria-current={here === "dashboard" ? "page" : undefined}>Dashboard</Link>
        <Link to="/admin/members" aria-current={here === "members" || here === "member" ? "page" : undefined}>Members</Link>
      </span>
    </nav>
  );
}

/** "Lisbon" from "Europe/Lisbon", "New York" from "America/New_York". */
export function placeOfTz(tz: string): string {
  return (tz.split("/").pop() || tz).replace(/_/g, " ");
}

/** "example.com" from a URL, falling back to the raw string. */
export function hostOf(url: string): string {
  try { return new URL(url).host.replace(/^www\./, ""); } catch { return url; }
}

export const ADMIN_CSS = `
html,body{margin:0;background:#0C2217}
body{color-scheme:dark}
.adm{--bg:#0C2217;--card:#11301F;--card2:#163A28;--line:rgba(255,253,247,.09);--line2:rgba(231,200,121,.30);--tx:#FFFDF7;--tx2:#C9C2AE;--tx3:#8FA698;--green:#0C7A46;--green2:#1FA463;--mint:#74D6A2;--gold:#E7C879;--ink:#14201A;--cream:#FDFCF7;--warm:#F2B36B;--red:#F0907F;
  min-height:100vh;background:radial-gradient(900px 380px at 50% -150px,rgba(36,120,78,.36),rgba(36,120,78,0) 70%) no-repeat,var(--bg);color:var(--tx);
  font-family:Inter,system-ui,-apple-system,"Segoe UI",sans-serif;-webkit-font-smoothing:antialiased;line-height:1.45}
.adm *{box-sizing:border-box}
.adm :focus-visible{outline:2px solid var(--gold);outline-offset:2px}
.adm-in{max-width:1160px;margin:0 auto;padding:0 16px 72px}
.adm-bar{display:flex;align-items:center;gap:10px;padding:14px 0 6px}
.adm-brand{display:flex;align-items:center;gap:9px;font-family:Poppins,system-ui,sans-serif;font-weight:700;font-size:14px;color:var(--tx);white-space:nowrap}
.adm-brand img{width:28px;height:28px;border-radius:9px;background:#fff;padding:2px;display:block}
.adm-nav{margin-left:auto;display:flex;gap:2px;background:rgba(255,253,247,.05);border:1px solid var(--line);border-radius:999px;padding:3px}
.adm-nav a{min-height:38px;display:inline-flex;align-items:center;padding:0 14px;border-radius:999px;font-family:Poppins,system-ui,sans-serif;font-weight:600;font-size:13px;text-decoration:none;color:var(--tx2)}
.adm-nav a:hover{color:var(--tx)}
.adm-nav a[aria-current=page]{background:var(--green);color:#fff}
.adm-h1{font-family:Poppins,system-ui,sans-serif;font-weight:800;font-size:28px;letter-spacing:-.015em;margin:18px 0 4px;line-height:1.15}
.adm-sub{color:var(--tx2);font-size:14px;margin:0}
.adm-h2{font-family:Poppins,system-ui,sans-serif;font-weight:700;font-size:17px;margin:0 0 12px;letter-spacing:-.005em}
.adm-who{display:inline-flex;align-items:center;height:24px;padding:0 10px;border-radius:999px;font-family:Poppins,system-ui,sans-serif;font-weight:700;font-size:11.5px;letter-spacing:.02em;white-space:nowrap;flex:none}
.adm-who-user{background:var(--green);color:#fff}
.adm-who-tester{background:var(--gold);color:var(--ink)}
.adm-who-you{background:transparent;color:var(--cream);box-shadow:inset 0 0 0 1.5px rgba(253,252,247,.55)}
.adm-chip{display:inline-flex;align-items:center;height:24px;padding:0 9px;border-radius:999px;font-size:12px;font-weight:500;color:var(--tx2);background:rgba(255,253,247,.06);border:1px solid var(--line);white-space:nowrap}
.adm-chip-paid{color:#fff;background:rgba(31,164,99,.22);border-color:rgba(31,164,99,.55)}
.adm-chip-trial{color:var(--warm);background:rgba(242,179,107,.12);border-color:rgba(242,179,107,.4)}
.adm-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(104px,1fr));gap:8px;margin:18px 0 20px}
.adm-stat{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px 13px}
.adm-stat b{display:block;font-family:Poppins,system-ui,sans-serif;font-weight:700;font-size:24px;line-height:1.05;letter-spacing:-.01em;font-variant-numeric:tabular-nums}
.adm-stat span{display:block;margin-top:5px;font-size:12px;color:var(--tx2)}
.adm-stat-green{background:var(--green);border-color:var(--green)}
.adm-stat-green span{color:rgba(255,255,255,.85)}
.adm-stat-gold b{color:var(--gold)}
.adm-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:44px;padding:0 16px;border-radius:12px;background:var(--green);color:#fff !important;font-family:Poppins,system-ui,sans-serif;font-weight:700;font-size:14px;text-decoration:none;border:0;cursor:pointer}
.adm-btn:hover{background:#0E8A50}
.adm-empty{color:var(--tx2);font-size:15px;padding:48px 12px;text-align:center;background:var(--card);border:1px dashed var(--line);border-radius:16px}
.adm-note{color:var(--tx3);font-size:12px;margin:22px 0 0}
`;
