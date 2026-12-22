/* THE LOBBY — the room around the four doors (log in, sign up, forgot, reset): each keeps its own form, loader and action.
 *
 * What it was (2026-11-24): the front of a cinema — a board of bulbs, a screen, a wall of drifting posters, a playbill. The owner,
 * 2026-12-22: "This also needs totally redone to fit theme". It is the Movie Maker home's own look now (LobbyPremiere.tsx): the line,
 * the cast behind tonight's film, a shelf of covers.
 *
 * THE TICKET IS NOT TOUCHED: "the Admit one light cream card over the dark is extremely attractive".
 * TWO LIGHTS: cream by day (the default), the near-black green by night (the visitor's own switch — lib/use-theme): one class on the
 * lobby (.is-dark) and one extra <style> for the shell, drawn only then. The dark arrives with the screen and leaves with it.
 * With "reduce motion" or "save data" on, no clip is ever added and the stills stand. */

import { useEffect, useState, type ReactNode } from "react";
import { authLang } from "../lib/auth-i18n";
import { tr } from "../lib/ui-i18n";
import { themeOf } from "../lib/theme";
import { useTheme } from "../lib/use-theme";
import { LOBBY_PREMIERE_CSS, LobbyShelf, LobbyStage } from "./LobbyPremiere";

/** The page's own colour in each light — what a phone's browser bar should take (the doors' theme-color). */
export const LOBBY_PAGE = { light: "#F4F1E6", dark: "#08150E" } as const;
/** …as a door's meta() asks for it: `matches` is what Remix hands a route's meta, and the shell's loader
 *  (routes/web) is where the visitor's theme was read. Cream over the cream page, deep green over the dark. */
export const lobbyThemeColor = (matches: ReadonlyArray<{ id: string; data?: unknown }>): { name: string; content: string } => {
  const shell = matches.find((m) => m.id === "routes/web")?.data as { theme?: unknown } | undefined;
  return { name: "theme-color", content: LOBBY_PAGE[themeOf(shell?.theme)] };
};

/** What moves, for this visitor: the clips, unless they asked for less motion or are saving data. Nothing, until the page is in a browser. */
function useLobbyMotion(): boolean {
  const [live, setLive] = useState(false);
  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    // ("save data" is the visitor's own switch; a 2G line is the same wish, said by the network)
    const line = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    const saving = !!line?.saveData || /2g$/.test(line?.effectiveType || "");
    const decide = () => setLive(!calm.matches && !saving);
    decide();
    calm.addEventListener?.("change", decide);
    return () => calm.removeEventListener?.("change", decide);
  }, []);
  return live;
}

export function AuthLobby({ lang, children }: {
  /** The language the screen is being read in (the page's own `lang`: cookie, then the landing's pick, then the browser's). */
  lang: string;
  /** The door's own heading, form and links — unchanged. */
  children: ReactNode;
}) {
  const L = authLang(lang);
  const t = (source: string) => tr(L, source);
  const live = useLobbyMotion();
  // the line, and what it comes down to: one string, so each language can make its two halves agree
  const [lead, tail] = t("Films. Ads. Anything.|Just describe it.").split("|");
  // by day unless this browser chose the night (the shell's loader read the cookie: server and browser agree)
  const dark = useTheme() === "dark";
  return (
    <div className={dark ? "lb is-dark" : "lb"}>
      <style dangerouslySetInnerHTML={{ __html: AUTH_LOBBY_CSS + LOBBY_PREMIERE_CSS }} />
      {/* the night is put on the shell too — only when it is night */}
      {dark && <style dangerouslySetInnerHTML={{ __html: AUTH_LOBBY_DARK_CSS }} />}
      <LobbyStage lead={lead} tail={tail} live={live} t={t} />
      <div className="lb-booth">
        <div className="lb-ticket wb-auth wb-card">
          <span className="lb-wm" aria-hidden="true" />
          <div className="lb-stub" aria-hidden="true"><span>{t("Admit one")}</span><span className="lb-bars" /></div>
          {children}
        </div>
      </div>
      {/* not links: a visitor has nowhere to go yet — this is what is inside */}
      <LobbyShelf live={live} t={t} />
    </div>
  );
}

/* One stylesheet for the four doors, by day and by night. It also carries the small things each of them used
 * to repeat (the password eye, the "(optional)" dimmer, the hint line, the button's busy dot).
 *
 * A 390 x 760 phone, top to bottom, by night: the shell's header 56 · the sign 36 · the wall 188 · the line
 * 67 · then the ticket — its stub 52, heading 32, welcome line 26 (46 if it wraps) — so the email field ends
 * near 536 (556), the button near 681, and both links are on the first screen. By day the board takes 16px of
 * its own and the posters give 10 back: the ticket stands 6px lower. The playbill comes after the ticket.
 * (Photographed in both lights at 390 x 844 and 1280 x 800 — the TEST page, scratchpad mvfix/make-login-mock.cjs.) */
export const AUTH_LOBBY_CSS = `
/* ---- what the shell needs while a door is up, by day or by night (these rules leave with the screen).
   BY DAY the shell is the shell: its cream, its green rosettes, its own header. The night is put on it by
   AUTH_LOBBY_DARK_CSS, further down — a second sheet, drawn only at night. ---- */
.wb .wb-main{padding:0;}
/* the logo and the language pill are 30 and 32 tall: 44 to the finger, nothing moved (and the pill's list of
   languages, which opens over the page, gets 44px rows on a phone) */
.wb .wb-brand,.wb .lt-btn,.wb .wb-login{position:relative;}
.wb .wb-brand::after,.wb .lt-btn::after,.wb .wb-login::after{content:"";position:absolute;inset:-7px -3px;}
@media(max-width:640px){.lt-menu .lt-opt{min-height:44px;}}
/* Helpurr floats 97px up on a phone to clear a tab bar that a visitor does not have — over a full-width
   ticket that put it on the password's eye. Here it stands at the foot of the page, under the ticket.
   (Signed in, the tab bar is there, and Helpurr stays where the shell puts it.) */
@media(max-width:620px){
  .wb .mm-fab{position:absolute;bottom:calc(14px + env(safe-area-inset-bottom,0px));}
  .wb .wb-bottom ~ .mm-fab{position:fixed;bottom:calc(97px + env(safe-area-inset-bottom,0px));}
}

/* ---- the lobby ----
   ITS TWO LIGHTS. Every colour that differs between them has a name here: the day's first, and .is-dark —
   the one class the lobby takes from the visitor's theme — turns them for the night.
     page   what shows round the ticket (and through its two notches)
     ink / accent / soft / label / rule   the line, its second half, the playbill's print, label and hairlines
     chip   what a house's icon stands on · edge, drop   the ticket's gold edge and its shadow
   The sign, the wall and the screen are the same in both: they always stand on deep green — by day a
   BOARD across the cream page, by night the page itself. */
.lb{--pw:136px;--lb-top:0px;--lb-page:#F4F1E6;--lb-ink:#14201A;--lb-accent:#0A6A3D;--lb-soft:#4A554E;--lb-label:#6B4F0E;--lb-rule:rgba(107,79,14,.36);--lb-chip:#103C2A;--lb-edge:rgba(176,133,38,.8);--lb-drop:0 34px 60px -30px rgba(20,32,26,.62),0 12px 24px -16px rgba(20,32,26,.3);position:relative;padding:var(--lb-top) 0 40px;color:var(--lb-ink);}
.lb.is-dark{--lb-top:4px;--lb-page:#08150E;--lb-ink:#FFFDF7;--lb-accent:#E7C879;--lb-soft:#D8CFBA;--lb-label:#E7C879;--lb-rule:rgba(231,200,121,.36);--lb-chip:rgba(231,200,121,.1);--lb-edge:rgba(231,200,121,.6);--lb-drop:0 34px 60px -30px #000;}
/* a phone's posters are sized by the HEIGHT it has (the small viewport: its bars showing): 136 wide on a
   760-tall screen, down to 116 on a short one so the form's button is not pushed off it, up to 150 on a tall one */
@supports (height:1svh){@media(max-width:599px){.lb{--pw:clamp(116px,calc(20svh - 16px),150px);}}}
/* (by day the board takes 16px of its own, above and below the wall: the posters give most of it back, so
   the ticket stands where it stands at night) */
@supports (height:1svh){@media(max-width:599px){.lb:not(.is-dark){--pw:clamp(110px,calc(20svh - 24px),142px);}}}
@media(max-width:620px){.lb{padding-bottom:calc(86px + env(safe-area-inset-bottom,0px));}}
/* BY DAY: THE BOARD. The cinema's own front, across the cream page under the header — deep green, lighter
   where the sign's lamps fall on it, a gold line along its top and its foot. (By night there is no board:
   the whole page is that dark.) */

/* THE SIGN: two lamp rails, like the ones that run round a cinema's sign.
   A LAMP is tungsten behind glass: a hot centre a little off the middle, amber toward the rim, and a soft
   bloom round it (two shadows: a tight one, a wide faint one). It sits in a dark CHANNEL — a trough with a
   shadowed top lip and a thin gold line along its lower one.
   THE CHASE is a four-circuit chaser, the kind a real marquee has: every fourth lamp is on one circuit, and
   the circuits take the pulse in turn, .6s apart — so it runs left to right along one rail, through the
   words, and on along the other. No lamp ever goes out (a sign, not a casino): each burns at a little over
   half and swells to full — up fast, down slowly, as a filament does.
   Each rail's lamps are counted from the words outward, so none is cut in half beside them; the far end of
   a rail fades into the dark. */

/* (a lamp begun x seconds into the turn swells again 2.4 − x seconds on. Before the words the lamps are
   counted right to left, so the nearest swells last; after them, left to right, the nearest swells first.) */
/* (a phone's rails are never longer than fourteen lamps) */

/* THE WALL: the cards pass, right to left, and the strip fades out at both ends.
   Each card is ONE element (there is no second copy of the row): it stands at its own place — card k at
   k steps — and the same animation carries every card from the last place to one step off the left edge,
   each begun as far along as its place; arrived, it starts again from the last place, which is always out
   of sight to the right (the row is far longer than the strip). So nothing ever jumps where it can be seen,
   and a card's clip is one player, not two. */

/* a card's clip lies over its still, unseen until it is really playing (a clip that never starts is never seen) */
/* a card with no still light enough to send: its house's own icon, gold on the card's green, until its clip plays */
/* (the shade a name stands on: dark enough under three lines of it — 46% up — even where the picture is white) */

/* THE SCREEN is for wide screens (below): a phone shows the wall alone */

/* ---- the box office ---- */
.lb-booth{min-width:0;padding:0 16px;}
.lb-line{max-width:440px;margin:0 auto 12px;text-align:center;font-family:Poppins,sans-serif;font-weight:800;font-size:clamp(21px,6.2vw,26px);line-height:1.14;letter-spacing:-.02em;color:var(--lb-ink);overflow-wrap:anywhere;}
.lb-line em{display:block;font-style:normal;color:var(--lb-accent);}
[dir=rtl] .lb-line{letter-spacing:0;line-height:1.5;}

/* THE TICKET: cream paper under the marquee's light; the form on it is the form it always was.
   (Its paper is the same by day and by night. Its gold edge and its shadow have the light's own names: on
   the cream page the edge is the app's deeper gold and the shadow is doubled, so it still lifts off.) */
.lb .lb-ticket{position:relative;isolation:isolate;max-width:440px;margin:0 auto;padding:0 22px 12px;border:0;border-radius:18px;color:var(--ink,#14201A);background:linear-gradient(176deg,#FFFDF7,#F7F0DE);box-shadow:0 0 0 1px var(--lb-edge),var(--lb-drop);animation:lbTicketIn .55s cubic-bezier(.2,.7,.2,1) .05s backwards;}
@keyframes lbTicketIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}
/* the two notches where the stub tears off (the page's own colour, with the ticket's gold edge carried round) */
.lb .lb-ticket::before,.lb .lb-ticket::after{content:"";position:absolute;z-index:2;top:30px;width:18px;height:18px;border-radius:50%;background:var(--lb-page);}
.lb .lb-ticket::before{left:-9px;box-shadow:inset -1px 0 0 var(--lb-edge);}
.lb .lb-ticket::after{right:-9px;box-shadow:inset 1px 0 0 var(--lb-edge);}
.lb-stub{display:flex;align-items:center;justify-content:space-between;gap:12px;height:40px;margin:0 -22px 12px;padding:0 22px;border-bottom:2px dashed rgba(107,79,14,.5);border-radius:18px 18px 0 0;background:linear-gradient(180deg,rgba(231,200,121,.34),rgba(231,200,121,.14));font-family:Poppins,sans-serif;font-weight:800;font-size:10.5px;letter-spacing:.26em;text-transform:uppercase;color:#6B4F0E;}
.lb-stub span:first-child{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;line-height:1.7;}
[dir=rtl] .lb-stub{letter-spacing:0;font-size:12px;}
.lb-bars{flex:0 0 auto;width:66px;height:16px;opacity:.7;background:repeating-linear-gradient(90deg,#14201A 0,#14201A 2px,rgba(20,32,26,0) 2px,rgba(20,32,26,0) 3px,#14201A 3px,#14201A 4px,rgba(20,32,26,0) 4px,rgba(20,32,26,0) 7px,#14201A 7px,#14201A 10px,rgba(20,32,26,0) 10px,rgba(20,32,26,0) 11px,#14201A 11px,#14201A 12px,rgba(20,32,26,0) 12px,rgba(20,32,26,0) 15px);}
/* the paper's watermark: the brand's rosette, turning slowly in the corner, under the print */
.lb-wm{position:absolute;inset:0;z-index:-1;border-radius:18px;overflow:hidden;pointer-events:none;}
.lb-wm::after{content:"";position:absolute;right:-92px;bottom:-104px;width:260px;height:260px;background:#0C7A46;opacity:.16;-webkit-mask-image:url(/gstyle-rosette.svg);-webkit-mask-size:contain;-webkit-mask-position:center;-webkit-mask-repeat:no-repeat;mask-image:url(/gstyle-rosette.svg);mask-size:contain;mask-position:center;mask-repeat:no-repeat;animation:lbTurn 180s linear infinite;}
@keyframes lbTurn{to{transform:rotate(360deg)}}
.lb .lb-ticket .wb-h1{margin-bottom:4px;font-size:23px;line-height:1.2;}
.lb .lb-ticket .wb-sub{max-width:none;font-size:13.5px;line-height:1.5;}
.lb .lb-ticket .wb-lbl{margin:13px 0 5px;}
.lb .lb-ticket .wb-in{min-height:46px;}
.lb .lb-ticket form{margin-bottom:2px;}
.lb .lb-ticket .wb-btn{display:block;width:100%;min-height:48px;padding:13px 20px;font-size:15px;}
/* (full width, its words sit mid-button — where the shell's green is at its palest, 3.3:1 under white. Here
   the button starts from the brand's deep green instead: 5.4:1 at its lightest.) */
.lb .lb-ticket .wb-btn:not(.ghost){background:linear-gradient(100deg,#0C7A46 30%,#0A6A3D 72%,#075530);}
.lb .lb-ticket :focus-visible{outline-color:#0C7A46;}
/* a link under the form is a row of its own, 44px to the finger; the small print's links reach as far */
.lb .lb-row{display:flex;flex-wrap:wrap;align-items:center;column-gap:.32em;min-height:44px;margin:0;font-size:13.5px;}
.lb .lb-row a{display:inline-flex;align-items:center;min-height:44px;margin-block:0;padding-block:0;font-weight:600;}
.lb .lb-fine{margin:16px 0 14px;font-size:12.5px;line-height:1.6;}
@media(max-width:640px){.lb .lb-fine a{padding-block:14px;}}

/* what each door used to carry by itself */
.wb-opt{font-weight:600;font-size:11.5px;color:var(--ink2);}
.wb-pw{position:relative;}
.wb-pw .wb-in{padding-right:50px;}
.wb-pw-eye{position:absolute;top:0;right:0;height:100%;width:46px;display:grid;place-items:center;border:0;background:none;cursor:pointer;color:var(--ink2);border-radius:0 11px 11px 0;}
.wb-pw-eye:hover{color:var(--green);}
[dir=rtl] .wb-pw .wb-in{padding-right:13px;padding-left:50px;}
[dir=rtl] .wb-pw-eye{right:auto;left:0;border-radius:11px 0 0 11px;}
.wb-hint{margin-top:6px;font-size:12.5px;color:#7A2E1D;}
.wb-busy{display:inline-flex;align-items:center;gap:8px;}
.wb-busy-dot{width:13px;height:13px;border-radius:50%;border:2px solid rgba(255,255,255,.4);border-top-color:#fff;animation:wbBusySpin .7s linear infinite;}
.wb-busy-dot-dark{border-color:rgba(20,32,26,.25);border-top-color:var(--ink);}
@keyframes wbBusySpin{to{transform:rotate(360deg)}}

/* ---- THE PLAYBILL: the five houses, and what each one does. Not links. Under the ticket on a phone (the
   ticket keeps the first screen); across the foot of a wide screen. ---- */
/* (a house's icon: gold, on a chip of the board's own green — by night, on a breath of gold) */

/* ---- a tablet: the same column, with more room ---- */
@media(min-width:600px) and (max-width:959px){
  .lb{--pw:150px;}
  .lb.is-dark{--lb-top:10px;}
  .lb-line{margin-bottom:18px;font-size:28px;}
}
/* a phone on its side: smaller posters, so the form is not a screen away */
@media(max-height:520px) and (max-width:959px){.lb{--pw:104px;}}

/* ---- a wide screen: the art on one side, the box office on the other ---- */
@media(min-width:960px){
  /* (100px on the right keeps the ticket clear of Helpurr, who floats in that corner) */
  .lb{--pw:112px;display:grid;grid-template-columns:minmax(0,1fr) 420px;column-gap:clamp(36px,5vw,72px);row-gap:18px;align-items:center;align-content:center;max-width:1300px;min-height:calc(100vh - 68px);margin:0 auto;padding:8px 100px 24px clamp(24px,3vw,56px);}
  /* never taller than the window — the playbill under it included: the screen gives way first */
  /* (by day the board is a panel of its own, with the same screen inside it: 16px wider each side) */
  /* four clips, five seconds each: one fades up as the last one fades away */
  .lb-booth{padding:0;}
  .lb-line{max-width:none;margin:0 0 16px;text-align:start;font-size:28px;line-height:1.12;}
  .lb .lb-ticket{max-width:none;margin:0;}
  .lb .lb-row,.lb .lb-row a{min-height:36px;}
  /* the playbill: one row of five, under both columns */
  /* (five across — the two houses with the most to say get a little more of the row, so each line of print
     is two lines in English) */
}


/* ---- less motion: everything stands still — every lamp steadily lit, each card at its own place, the
   rosettes at rest, the screen on its first frame; and no clip is ever added (the component does not draw one) ---- */
@media(prefers-reduced-motion:reduce){
  .lb-wm::after,.lb .lb-ticket,.wb-busy-dot,html .wb::before,html .wb::after{animation:none;}
}
`;

/* THE NIGHT, put on the shell. A second sheet, drawn only when the visitor's theme is dark (the lobby's own
 * night is the .is-dark class, in the sheet above): the page a near-black GREEN — no brown anywhere —
 * lighter where the marquee's light falls from the top, the header's words turned to cream and gold, and
 * the shell's two rosettes in the gold cut. It leaves with the screen, as the first sheet does. */
export const AUTH_LOBBY_DARK_CSS = `
html,body{background:#08150E;}
html{scrollbar-color:#2A4A3A #08150E;}
html .wb{background:radial-gradient(120% 56% at 50% -12%,rgba(30,140,88,.38),rgba(30,140,88,0) 60%),radial-gradient(64% 42% at -6% 104%,rgba(12,122,70,.16),rgba(12,122,70,0) 70%),#08150E;}
/* THE GOLD SPINNERS. The shell already keeps two great rosettes — the app's own spinner — turning slowly
   behind every page (fixed, under everything, taking no tap; green on the cream). At night they are the
   gold cut, glowing faintly out of the dark: one behind the wall, one low in the far corner. They are
   BEHIND the page, so never over a word of the ticket; the shell stops them for "reduce motion", and so
   does the last rule of the first sheet. */
html .wb::before,html .wb::after{background-image:url(/gstyle-rosette.svg);}
html .wb::before{opacity:.2;}
html .wb::after{opacity:.15;}
.wb .wb-brand{position:relative;color:#FFFDF7;}
.wb .wb-brand b{color:#E7C879;}
.wb .wb-crest img{filter:drop-shadow(0 2px 3px rgba(0,0,0,.6));}
.wb .lt-btn,.wb .wb-login{position:relative;background:rgba(255,253,247,.07);border-color:rgba(231,200,121,.5);color:#FFFDF7;box-shadow:none;}
.wb .lt-btn:hover,.wb .lt-btn[aria-expanded="true"],.wb .wb-login:hover{border-color:#E7C879;color:#FFFDF7;box-shadow:0 0 0 3px rgba(231,200,121,.16);}
.wb .lt-btn .lt-glyph{color:#E7C879;}
.wb .lt-btn .lt-caret{color:#D8CFBA;}
.wb .wb-nav a:focus-visible,.wb .wb-nav button:focus-visible{outline-color:#E7C879;}
/* (a reset link can be opened by someone who is still signed in: their tabs must read on the dark too) */
.wb .wb-tab:not(.on){color:#D8CFBA;}
.wb .wb-tab:hover:not(.on){color:#FFFDF7;background:rgba(255,253,247,.08);}
.wb .wb-admin{color:#D8CFBA;opacity:.8;}
.wb .wb-admin:hover{background:rgba(255,253,247,.1);}
`;
