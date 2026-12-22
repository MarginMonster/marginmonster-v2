/* THE LOBBY — the four doors' own room (app/components/AuthLobby.tsx), the Movie Maker home's look since 2026-12-22 (LobbyPremiere.tsx;
 * the owner, of the board of bulbs: "This also needs totally redone to fit theme"). Held here: the forms are the forms they were; the
 * ticket is exactly as it was; only the app's own art; less motion is kept; every word in all five languages. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs";
import * as nodeModule from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FILM_HEROES, LOOP_MEDIA } from "../app/lib/film-heroes.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// (a checkout with CRLF line endings must read the same as one with LF)
const read = (...p: string[]) => fs.readFileSync(path.join(root, ...p), "utf8").replace(/\r\n/g, "\n");
const exists = (...p: string[]) => fs.existsSync(path.join(root, ...p));
const sizeOf = (...p: string[]) => fs.statSync(path.join(root, ...p)).size;
const count = (hay: string, needle: string) => hay.split(needle).length - 1;

const lobby = read("app", "components", "AuthLobby.tsx");
const CSS_OPEN = "export const AUTH_LOBBY_CSS = `";
const DARK_OPEN = "export const AUTH_LOBBY_DARK_CSS = `";
const sheetText = (open: string) => { const at = lobby.indexOf(open); assert.ok(at > 0, open); return lobby.slice(at + open.length, lobby.indexOf("`;", at)); };
/** The lobby's own sheet — drawn by day and by night… */
const baseCss = sheetText(CSS_OPEN);
/** …and the night's, put on the shell only when the visitor's theme is dark. */
const darkCss = sheetText(DARK_OPEN);
/** Both, as a visitor has them at night (by day there is only the first). */
const css = baseCss + darkCss;
const component = lobby.slice(0, lobby.indexOf(CSS_OPEN));
const DOORS = ["web.login.tsx", "web.signup.tsx", "web.forgot.tsx", "web.reset.$token.tsx"];
const door = (f: string) => read("app", "routes", f);
/** A list the component declares, e.g. WALL_ORDER = ["a", "b"]. */
const list = (name: string) => {
  const m = new RegExp(`const ${name} = (?:new Set\\()?\\[([^\\]]+)\\]`).exec(lobby);
  assert.ok(m, name);
  return [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]);
};
const HOUSES = ["ad", "creator", "cast", "autopost"];
/* The films a card of the wall can show: the heroes that have a LOOP to play (film-heroes.ts → LOOP_MEDIA). Until
 * 2026-11-25 that was every hero; the movie categories added that day (Comedy, Thriller, Action, Romance, Sci-Fi,
 * Fantasy, Mystery) have a still and no loop yet, and a wall card is a clip — so they are not on the wall. */
const FILMS = FILM_HEROES.map((h) => h.media).filter((m) => LOOP_MEDIA.includes(m));

/** The stylesheet as its rules: the selector, the declarations, and the @media it stands in ("" for none). */
function rules(sheet: string): { media: string; sel: string; body: string }[] {
  const out: { media: string; sel: string; body: string }[] = [];
  const walk = (s: string, media: string) => {
    let pos = 0;
    for (;;) {
      const open = s.indexOf("{", pos);
      if (open < 0) break;
      const head = s.slice(pos, open).trim();
      let depth = 1;
      let j = open + 1;
      while (j < s.length && depth > 0) { if (s[j] === "{") depth++; else if (s[j] === "}") depth--; j++; }
      const body = s.slice(open + 1, j - 1);
      if (head.startsWith("@media") || head.startsWith("@supports")) walk(body, head);
      else if (!head.startsWith("@keyframes")) out.push({ media, sel: head, body });
      pos = j;
    }
  };
  walk(sheet.replace(/\/\*[\s\S]*?\*\//g, ""), "");
  return out;
}
const sheet = rules(css);

test("all four doors stand in the lobby — and each form is the form it was", () => {
  for (const f of DOORS) {
    const src = door(f);
    assert.ok(src.includes('import { AuthLobby, lobbyThemeColor } from "../components/AuthLobby";'), f);
    assert.ok(src.includes("<AuthLobby lang={lang}>"), `${f}: read in the page's own language`);
    // the room is the lobby's: no door keeps a card or a stylesheet of its own
    assert.ok(!src.includes('className="wb-auth wb-card"') && !src.includes("AUTH_FX") && !src.includes("<style"), f);
    // …and none of them draws a picture or a film itself
    assert.ok(!/<img|<video|\/landing\/|\/showcase\//.test(src), f);
    // every form still posts back to its own door
    const forms = count(src, "<Form ");
    assert.ok(forms >= 1 && forms === count(src, '<Form method="post">'), `${f}: every form posts to its own door`);
    assert.ok(src.includes('<input type="hidden" name="lang" value={lang} />'), `${f}: the language is still posted`);
    // a phone's own bar takes a colour from the door (WHICH colour is the door's to say: it must follow the
    // visitor's theme — the lobby names both, LOBBY_PAGE — and that is wired in the routes, not here)
    assert.ok(src.includes("lobbyThemeColor(matches)") && !/theme-color|#130E0B/i.test(src.replace(/\/\/[^\n]*/g, "")), `${f}: the bar's colour is the lobby's, in the visitor's light`);
  }
  assert.ok(component.includes('export const LOBBY_PAGE = { light: "#F4F1E6", dark: "#08150E" } as const;'));
  assert.equal(count(lobby, '<div className="lb-ticket wb-auth wb-card">'), 1, "one ticket, and it is still the shell's card");
  assert.ok(lobby.includes("{children}"));

  const login = door("web.login.tsx");
  assert.ok(login.includes('{ title: "Log in · EasyMode" }'));
  assert.ok(login.includes('if (await getWebIdentity(request)) throw redirect("/web");'));
  assert.ok(login.includes("{error && <div className=\"wb-err\" role=\"alert\" tabIndex={-1} ref={errRef}>{error}</div>}"));
  assert.ok(login.includes('<input type="hidden" name="tz" value={tz} />'));
  assert.ok(login.includes('<input className="wb-in" id="li-email" name="email" type="email" required autoComplete="email" placeholder={c.emailPlaceholder} autoFocus={!error} />'));
  assert.ok(login.includes('<input className="wb-in" id="li-pw" name="password" type={showPw ? "text" : "password"} required autoComplete="current-password" placeholder={c.passwordPlaceholder} />'));
  assert.ok(login.includes('<button type="button" className="wb-pw-eye" aria-label={showPw ? c.hidePw : c.showPw} aria-pressed={showPw} onClick={() => setShowPw((v) => !v)}>'));
  assert.ok(login.includes('<button className="wb-btn" type="submit" disabled={busy} aria-busy={busy}>'));
  assert.ok(login.includes('<Link to="/web/forgot">{c.forgot}</Link>'));
  assert.ok(login.includes('{c.newHere}<Link to="/web/signup">{c.createLink}</Link>'));
  assert.ok(login.includes("return webSessionRedirect(account);"));

  const signup = door("web.signup.tsx");
  assert.ok(signup.includes('<input type="hidden" name="tz" value={tz} />'));
  assert.ok(signup.includes('<input className="wb-in" id="su-name" name="name" autoComplete="organization" placeholder={c.namePlaceholder} autoFocus={!error} />'));
  assert.ok(signup.includes('className="wb-in" id="su-email" name="email" type="email" required autoComplete="email" placeholder={c.emailPlaceholder}'));
  assert.ok(signup.includes('className="wb-in" id="su-pw" name="password" type={showPw ? "text" : "password"} required minLength={8} autoComplete="new-password" placeholder={c.passwordPlaceholder}'));
  assert.ok(signup.includes('{emailHint && <div className="wb-hint" id="su-email-hint">{emailHint}</div>}'));
  assert.ok(signup.includes('{pwHint && <div className="wb-hint" id="su-pw-hint">{pwHint}</div>}'));
  assert.ok(signup.includes('<a href="/terms" target="_blank" rel="noreferrer">{c.consentTerms}</a>'));
  assert.ok(signup.includes('<a href="/privacy" target="_blank" rel="noreferrer">{c.consentPrivacy}</a>.'));
  assert.ok(signup.includes('{c.haveOne}<Link to="/web/login">{c.logInLink}</Link>'));
  assert.ok(signup.includes("const account = await createWebAccount(email, password, name || undefined, lang, timezone);"));

  const forgot = door("web.forgot.tsx");
  assert.equal(count(forgot, '<Form method="post">'), 2, "ask for the link, and ask again");
  assert.ok(forgot.includes('<input type="hidden" name="email" value={email} />'), "the resend still carries the address");
  assert.ok(forgot.includes('<input className="wb-in" id="fg-email" name="email" type="email" required autoComplete="email" placeholder={c.emailPlaceholder} value={email} onChange={(e) => setEmail(e.currentTarget.value)} autoFocus />'));
  assert.ok(forgot.includes('{error && <div className="wb-err" role="alert">{error}</div>}'));
  assert.ok(forgot.includes('<p className="wb-sub">{c.forgotOff.replace("{contact}", CONTACT)}</p>'), "email not switched on: still said, still no form");
  assert.ok(forgot.includes('<Link to="/web/login">{c.backToLogin}</Link>'));
  assert.ok(forgot.includes("return json({ sent: NEUTRAL });"));

  const reset = door("web.reset.$token.tsx");
  assert.equal(count(reset, "<AuthLobby lang={lang}>"), 3, "the form, the dead link and the unlinked account: the same room");
  assert.ok(reset.includes('name="password"') && reset.includes('autoComplete="new-password"') && reset.includes("minLength={8}"));
  assert.ok(reset.includes('{pwShort && <div className="wb-hint" id="rp-pw-hint">{c.resetShortPw}</div>}'));
  assert.ok(reset.includes('{error && <div className="wb-err" role="alert">{error}</div>}'));
  assert.ok(reset.includes('<Link to="/web/forgot">{c.resetNewLink}</Link>') && reset.includes('<Link to="/web/login">{c.backToLogin}</Link>'));
  assert.ok(reset.includes("return webSessionRedirect({ id: account.id, passwordHash: newHash });"));
});

test("gold spinners (\"we still need some gold spinners in there\"): the app's own rosettes turn slowly in the dark, behind everything", () => {
  const shell = read("app", "routes", "web.tsx");
  // the shell's two ambient rosettes — the app's spinner, kept behind every page: fixed, under the page,
  // taking no tap, turning once in 210 and 260 seconds, wider than a phone
  assert.ok(shell.includes('.wb::before,.wb::after{content:"";position:fixed;z-index:0;pointer-events:none;'));
  assert.ok(shell.includes(".wb::before{top:-190px;right:-240px;width:660px;height:660px;opacity:.075;"));
  assert.ok(shell.includes(".wb::after{bottom:-290px;left:-270px;width:620px;height:620px;opacity:.05;"));
  assert.ok(shell.includes("animation:wbDrift 210s linear infinite;}") && shell.includes("animation:wbDriftBack 260s linear infinite;}"));
  // the page — the ticket with it — is above them: they are never over a word of the form
  assert.ok(shell.includes(".wb-hud,.wb-main{position:relative;z-index:1;}"));
  assert.ok(css.includes("color:var(--ink,#14201A);background:linear-gradient(176deg,#FFFDF7,#F7F0DE);"), "and the ticket's paper is solid");
  // at NIGHT they are the GOLD cut (the file the green button already has), low but seen — by day they stay
  // the shell's own green cut, as everywhere in the app: the day's sheet does not touch them
  assert.ok(darkCss.includes("html .wb::before,html .wb::after{background-image:url(/gstyle-rosette.svg);}"));
  assert.ok(!/html \.wb::(before|after)\{[^}]*(background|opacity)/.test(baseCss));
  assert.ok(read("public", "gstyle-rosette.svg").includes("stroke='#FFD24A'"));
  const seen = [...css.matchAll(/html \.wb::(before|after)\{opacity:(\.\d+);\}/g)].map((m) => [m[1], Number(m[2])]);
  assert.deepEqual(seen, [["before", 0.2], ["after", 0.15]]);
  // the lobby neither hides them nor adds a third
  assert.ok(!/\.wb::(?:before|after)\{[^}]*display:none/.test(css));
  assert.equal(count(css, "gstyle-rosette.svg"), 3, "the two spinners share one rule; the other two are the ticket's watermark");
});

test("a field stays 16px (a phone must not zoom), and a finger gets 44px", () => {
  const shell = read("app", "routes", "web.tsx");
  assert.ok(shell.includes(".wb-in,.wb-sel,.wb-ta{width:100%;padding:12px 13px;border-radius:11px;border:1px solid var(--line);background:#fff;font:inherit;font-size:16px;color:var(--ink);}"));
  // the lobby never makes a field's type smaller
  for (const r of sheet.filter((x) => /\.wb-in\b/.test(x.sel))) assert.ok(!/font(-size)?:/.test(r.body), r.sel);
  assert.ok(css.includes(".lb .lb-ticket .wb-in{min-height:46px;}"));
  assert.ok(css.includes(".lb .lb-ticket .wb-btn{display:block;width:100%;min-height:48px;"));
  assert.ok(css.includes(".wb-pw-eye{position:absolute;top:0;right:0;height:100%;width:46px;"));
  // a link under the form is a row of its own: two links can never share a finger
  assert.ok(css.includes(".lb .lb-row{display:flex;flex-wrap:wrap;align-items:center;column-gap:.32em;min-height:44px;margin:0;font-size:13.5px;}"));
  assert.ok(css.includes(".lb .lb-row a{display:inline-flex;align-items:center;min-height:44px;margin-block:0;padding-block:0;font-weight:600;}"));
  const rows = sheet.filter((r) => r.sel === ".lb .lb-row,.lb .lb-row a");
  assert.ok(rows.length === 1 && rows[0].media === "@media(min-width:960px)", "shorter rows only where there is a pointer's width");
  for (const f of DOORS) assert.ok(!/className="wb-note" style=/.test(door(f)), `${f}: a link's row is spaced by the lobby, not by hand`);
  assert.ok(count(door("web.login.tsx"), 'className="wb-note lb-row"') === 2 && door("web.signup.tsx").includes('<p className="wb-note lb-fine">'));
  assert.ok(css.includes("@media(max-width:640px){.lb .lb-fine a{padding-block:14px;}}"), "the small print's two links reach 44px");
  // the logo (30 tall) and the language pill (32) are reached from 44, without moving — and so is each
  // language in the pill's list (it opens over the page, outside the shell: reached by its own class)
  assert.ok(css.includes(".wb .wb-brand::after,.wb .lt-btn::after,.wb .wb-login::after{content:\"\";position:absolute;inset:-7px -3px;}"));
  assert.ok(css.includes("@media(max-width:640px){.lt-menu .lt-opt{min-height:44px;}}"));
  assert.ok(read("app", "components", "LangToggle.tsx").includes(".lt-opt{display:flex;align-items:center;gap:9px;width:100%;padding:9px 10px;"), "a flex row: taller, its words stay centred");
  // a card is a picture, not a button: nothing on the wall or the screen can be tapped or tabbed to
  const stage = component.slice(component.indexOf('<div className="lb-stage"'), component.indexOf('<div className="lb-booth">'));
  assert.ok(!/<a |<button|<Link|onClick|role="button"|tabIndex=\{0\}/.test(stage));
});

test("the ticket is exactly as it was (\"the Admit one light cream card over the dark is extremely attractive\")", () => {
  assert.ok(component.includes('<span className="lb-wm" aria-hidden="true" />'));
  assert.ok(component.includes('<div className="lb-stub" aria-hidden="true"><span>{t("Admit one")}</span><span className="lb-bars" /></div>'));
  // its paper, its gold edge, the way it comes up — once
  // (its edge and its shadow are named, so the day can have its own: at NIGHT they are what they always were)
  assert.ok(css.includes(".lb .lb-ticket{position:relative;isolation:isolate;max-width:440px;margin:0 auto;padding:0 22px 12px;border:0;border-radius:18px;color:var(--ink,#14201A);background:linear-gradient(176deg,#FFFDF7,#F7F0DE);box-shadow:0 0 0 1px var(--lb-edge),var(--lb-drop);animation:lbTicketIn .55s cubic-bezier(.2,.7,.2,1) .05s backwards;}"));
  assert.ok(baseCss.includes("--lb-edge:rgba(231,200,121,.6);--lb-drop:0 34px 60px -30px #000;}"), "the night's edge and shadow: 0 0 0 1px rgba(231,200,121,.6), 0 34px 60px -30px #000 — as before");
  assert.ok(!/lbTicketIn[^;}]*infinite/.test(css));
  // the stub, its perforation, its bars
  assert.ok(css.includes(".lb-stub{display:flex;align-items:center;justify-content:space-between;gap:12px;height:40px;margin:0 -22px 12px;padding:0 22px;border-bottom:2px dashed rgba(107,79,14,.5);border-radius:18px 18px 0 0;background:linear-gradient(180deg,rgba(231,200,121,.34),rgba(231,200,121,.14));font-family:Poppins,sans-serif;font-weight:800;font-size:10.5px;letter-spacing:.26em;text-transform:uppercase;color:#6B4F0E;}"));
  assert.ok(css.includes(".lb-bars{flex:0 0 auto;width:66px;height:16px;opacity:.7;background:repeating-linear-gradient(90deg,#14201A 0,"));
  // the notches sit on the perforation (the stub is 40 tall, its dashed line the last 2: centre 39, an 18px notch from 30)
  assert.ok(css.includes(".lb .lb-ticket::before,.lb .lb-ticket::after{content:\"\";position:absolute;z-index:2;top:30px;width:18px;height:18px;border-radius:50%;background:var(--lb-page);}"), "cut out in the page's own colour — the night's green, the day's cream");
  assert.ok(css.includes(".lb .lb-ticket::before{left:-9px;box-shadow:inset -1px 0 0 var(--lb-edge);}") && css.includes(".lb .lb-ticket::after{right:-9px;box-shadow:inset 1px 0 0 var(--lb-edge);}"));
  // the watermark is under the print, and takes no tap
  assert.ok(css.includes(".lb-wm{position:absolute;inset:0;z-index:-1;border-radius:18px;overflow:hidden;pointer-events:none;}"));
  assert.ok(css.includes("background:#0C7A46;opacity:.16;-webkit-mask-image:url(/gstyle-rosette.svg);"));
});

const prem = read("app", "components", "LobbyPremiere.tsx");
test("the premiere shows only the app's own art and stock cast, every file is there, and none is heavy for a phone", () => {
  const files = [...prem.matchAll(/\$\{L\}([a-z0-9-]+\.(?:jpg|mp4))|"\/(narrated\/[a-z]+\.jpg)/g)].map((m) => (m[1] ? `landing/${m[1]}` : m[2]));
  assert.ok(files.length >= 14, String(files.length));
  for (const f of files) { assert.ok(exists("public", f), f); if (f.endsWith(".jpg")) assert.ok(sizeOf("public", f) < 70_000, `${f} ${sizeOf("public", f)}`); }
  const cast = [...(/LOBBY_CAST[^=]*= \[(.+)\];/.exec(prem)![1]).matchAll(/\["([a-z]+)"/g)].map((m) => m[1]);
  assert.deepEqual(cast, ["omar", "mei", "pip", "rosa", "keeper"]);
  for (const id of cast) assert.ok(exists("public", "kits", id, "s00.webp"), id);
  assert.ok(!/<a |<Link/.test(prem), "not a link among it");
});
test("the shelf is what people come for: five big cards, each saying what it is", () => {
  assert.equal(count(prem, 'name: "Ad Maker"'), 2);
  const shelf = prem.slice(prem.indexOf("export const LOBBY_SHELF"), prem.indexOf("const TURN_MS"));
  assert.deepEqual([...shelf.matchAll(/name: "([^"]+)", line: "[^"]+"/g)].map((m) => m[1]), ["Music Videos", "Kids Cartoons", "Acted Films", "Narrated Clips", "Ad Maker"]);
});
test("less motion, or saving data: no clip is ever added, and nothing drifts", () => {
  assert.ok(component.includes("setLive(!calm.matches && !saving)") && prem.includes("o === 0 && live ? <video"));
  assert.ok(prem.includes("@media(prefers-reduced-motion:reduce){.lp *{animation:none!important;transition:none!important}}"));
});
test("every word of it is in all five languages", () => {
  const dict = read("app", "lib", "ui-i18n-dict.ts") + read("app", "lib", "auth-i18n.ts");
  const words = new Set([...prem.matchAll(/(?:name|line): "([^"]+)"/g)].map((m) => m[1]).concat(["Now showing", "Admit one", "Films. Ads. Anything.|Just describe it.", "All of this,|from one sentence"]));
  for (const w of words) assert.ok(count(dict, `\n  ${JSON.stringify(w)}:`) >= 5, w);
});
