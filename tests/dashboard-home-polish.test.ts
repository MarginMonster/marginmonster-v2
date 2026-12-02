/* THE HOME AT PHONE WIDTH — ten small things, 2026-12-02.
 *
 * A walk down the signed-in Dashboard at 390px (light theme) by a merchant who has just paid. Nothing was
 * broken; each of these was a word, a size, a colour or a tap area that made the page say something twice,
 * read like unfinished work, or open the wrong maker. The owner's rule for this pass: small, local fixes —
 * nothing moved, no prices, plan names, token counts, billing buttons or Helpurr box behaviour touched.
 *
 * These read the route source as text and pin each fix where it was made. */

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// a Windows checkout has CRLF in some of these files and a Linux one never does — the snippets below are LF
const dash = fs.readFileSync(path.join(root, "app", "routes", "web._index.tsx"), "utf8").replace(/\r\n/g, "\n");
const count = (piece: string) => dash.split(piece).length - 1;
/** the declarations of one CSS rule, exactly as written in DASH_CSS */
const rule = (selector: string) => {
  const at = dash.indexOf(`\n${selector}{`);
  assert.ok(at >= 0, `the rule ${selector}`);
  return dash.slice(at + selector.length + 2, dash.indexOf("}", at));
};

test("1 · \"Your next move\" opens the Ad Maker on the tab it names", () => {
  // A bare /web/studio: the shell's mode picks the maker, so after a Creator session "Make a product video"
  // landed in Creator on "Make an image". The hero's Ad Maker door sets the mode the same way.
  assert.ok(dash.includes('<Link className="wd-next" to={d.nextMove.kind === "blog" ? "/web/studio" : `/web/studio?tab=${d.nextMove.kind}`} onClick={() => setMode("marketing")}>'));
  assert.ok(!dash.includes('<Link className="wd-next" to="/web/studio">'));
  // the kinds are tabs the maker reads (an article has no tab there, so it keeps the bare link)
  assert.ok(dash.includes('let nextMove: { kind: "video" | "image" | "blog"; reason: string; cost: number } | null = null;'));
  const studio = fs.readFileSync(path.join(root, "app", "routes", "web.studio.tsx"), "utf8");
  assert.match(studio, /\(\["video", "image",[^\]]*\] as const\)\.find\(\(t\) => t === searchParams\.get\("tab"\)\)/);
});

test("2 · the Archive count is said once, and not inside the This-week numbers", () => {
  // "545 TO REVIEW" (every un-kept piece ever) sat beside two this-week tiles, over "545 new pieces in your
  // Archive →". The link stays; the tile is gone.
  assert.ok(!dash.includes('{t("To review")}'));
  // (the Made / Posted tiles went too, on the owner's call: the sentence says both numbers — dashboard-owner-calls 3)
  assert.ok(!dash.includes('className="wdw-st"'));
  assert.equal(count("<span className=\"rv-n\">{d.week.toReview}</span>"), 1);
  assert.ok(dash.includes('{d.week.toReview === 1 ? t("new piece in your Archive") : t("new pieces in your Archive")} →'), "the Archive's own word for them");
  // the loader still counts them (dashboard-fixes 11 pins the week object)
  assert.ok(dash.includes("week: { made: madeThisWeek, posted: postedThisWeek, toReview: pendingCount },"));
});

test("3 · a saved brand voice folds its form behind one button; a new store still sees it open", () => {
  const fold = dash.slice(dash.indexOf("function VoiceFold("), dash.indexOf("function PathImg("));
  assert.ok(fold.includes("if (!done) return <>{children}</>;"), "not saved yet → the form, open, as before");
  assert.ok(fold.includes('<details className="wd-voice-edit" ref={foldRef} tabIndex={-1} onToggle={(e) => { if (e.currentTarget.open) e.currentTarget.focus({ preventScroll: true }); }}>'),
    "the button that opens it hides, so focus goes to the opened form (not a field — no phone keyboard), never to the page");
  assert.ok(fold.includes('<summary className="wb-btn ghost">{label}</summary>'));
  // "saved" means a voice is written (about OR tone, the brand action's own rule) — not merely a profile row:
  // a Brand Kit logo makes the row with voiceJson "{}" (brand-kit.server.ts), and that store still sees the form open
  assert.ok(dash.includes("const voiceSet = !!(d.brand?.about || d.brand?.tone);"));
  assert.ok(!dash.includes("<VoiceFold done={d.hasBrand}"));
  const kit = fs.readFileSync(path.join(root, "app", "lib", "brand-kit.server.ts"), "utf8");
  assert.ok(kit.includes('voiceJson: "{}"'), "the Kit's empty voice this guards against");
  assert.ok(dash.includes('if (!tone && !about) return json({ error: tr(lang, "Tell us a little about the brand so content sounds like you.") });'));
  // the same form inside it, untouched: intent, fields, button
  const card = dash.slice(dash.indexOf('<VoiceFold done={voiceSet} label={t("Update brand voice")} foldRef={voiceFoldRef}>'), dash.indexOf("</VoiceFold>"));
  assert.ok(card.length > 0, "the fold wraps the brand form");
  assert.ok(card.includes('<input type="hidden" name="intent" value="brand" />'));
  for (const name of ['name="about"', 'name="tone"', 'name="tagline"', 'name="contentLang"']) assert.ok(card.includes(name), name);
  // (named by the same rule as the fold — a Kit-only profile is not a saved voice: dashboard-owner-calls 6)
  assert.ok(card.includes('{voiceSet ? t("Update brand voice") : t("Save brand voice")}'));
  // the readout chips stay outside it, on show
  assert.ok(dash.indexOf('<div className="wd-voice">') < dash.indexOf("<VoiceFold "));
  // a save closes it again
  assert.ok(dash.includes('if ("voiceSaved" in actionData) voiceFoldRef.current?.removeAttribute("open");'));
  assert.ok(dash.includes('return json({ ok: tr(lang, "Voice updated ✓ — new content will speak it. The studio is open."), voiceSaved: true });'));
  // one button at a time: the fold's hides while the form (with its own) is open; no disclosure triangle
  assert.ok(dash.includes(".wd-voice-edit[open]>summary{display:none;}"));
  assert.ok(dash.includes(".wd-voice-edit>summary::-webkit-details-marker{display:none;}"));
  assert.ok(rule(".wd-voice-edit>summary").includes("list-style:none"));
  // the launch tracker's #brand step shows only before a voice is saved — so it always lands on an open form
  assert.ok(dash.includes('{ key: "brand", label: t("Set your brand voice"), hint: t("So content sounds like you"), done: d.launch.brand, href: "#brand" }'));
});

test("4 · the Helpurr box's hint fits a phone and can be read", () => {
  // "Ask Helpurr anything — or tell it what to make…" was cut to "…— or te" in the ~217px box at 390.
  assert.ok(dash.includes('placeholder={t("Ask Helpurr anything…")} aria-label={t("Ask Helpurr")}'));
  assert.ok(!dash.includes('placeholder={t("Ask Helpurr anything — or tell it what to make…")}'));
  assert.equal(rule(".wd-hero-ask input::placeholder"), "color:#6B766F;", "4.6:1 on the card (it was #97a19a, 2.6:1)");
  // the box's behaviour is untouched
  assert.ok(dash.includes('<form className="wd-hero-ask" onSubmit={(e) => { e.preventDefault(); askHelpurr(); }}>'));
});

test("5 · no label on the page is under 11px", () => {
  for (const sel of [".wd-path-eyebrow", ".wdn-tag", ".wd-toggle button span", ".wd-ribbon"]) {
    const px = /font-size:([\d.]+)px/.exec(rule(sel));
    assert.ok(px, sel);
    assert.ok(Number(px[1]) >= 11, `${sel} is ${px[1]}px`);
  }
  assert.ok(!dash.includes("AA at 9.5px"), "the comment says the size it is now");
});

test("6 · the setup numbers go once both steps are done", () => {
  // (a voice written, not just a profile row — see 3)
  assert.ok(dash.includes("const setupDone = voiceSet && !!d.tier;"));
  assert.ok(dash.includes('{setupDone ? t("Brand voice") : t("1 · Brand voice")} {voiceSet && "✓"}'));
  assert.ok(dash.includes('{setupDone ? t("Your plan") : t("2 · Your plan")}'));
  // never a "2 ·" without its "1 ·": both headings read the same switch
  assert.equal(count("setupDone ?"), 2);
});

test("7–8 · the Brand Kit link is a full 44px tap (and the page's last link is gone)", () => {
  assert.ok(rule(".wd-kitlink").includes("min-height:44px;"));
  assert.ok(!rule(".wd-kitlink").includes("min-height:40px"));
  // "Ready to create? Start creating →" was made a 44px tap here, then deleted on the owner's call — dashboard-owner-calls 4
  assert.ok(!dash.includes('{t("Ready to create?")}'));
  assert.ok(!dash.includes("wd-endlink"));
});

test("9 · three small labels pass contrast — colour only", () => {
  assert.equal(rule(".wd-toggle button:not(.on) span"), "color:var(--gold-deep,#7E5E13);", "\"2 months free\" (was --gold, 3.4:1)");
  assert.ok(rule(".wdl-go").includes("color:var(--green);"), "the launch tracker's \"Start ›\" (was --green2, 3.1:1)");
  assert.ok(rule(".wdw-review .rv-n").includes("background:var(--green);"), "the Archive count chip (was --green2, 3.1:1)");
});

test("10 · the week's number pops in once, and holds still for anyone who asked for less motion", () => {
  assert.ok(dash.includes(".wdw-big b{display:inline-block;animation:wdPop .55s cubic-bezier(.2,1.5,.4,1) .25s both;}"));
  assert.ok(dash.includes("@keyframes wdPop{from{transform:scale(.4);opacity:0}to{transform:none;opacity:1}}"));
  assert.ok(dash.includes("@media(prefers-reduced-motion:reduce){.wdw-big b{animation:none;}}"));
  // (it is the sentence's own number — the sentence dashboard-fixes 11 pins)
  assert.ok(dash.includes('{t("This week you made")} <b>{d.week.made}</b>'));
});

test("what this pass did NOT touch: billing buttons, prices, the Creator card", () => {
  // the cancel controls are word for word what dashboard-fixes 1 pins
  assert.equal(count('<button className="wb-btn ghost" disabled={busy}>{t("Cancel plan")}</button>'), 2);
  assert.ok(dash.includes('{annual ? <>${tier.yearly.toLocaleString("en-US")}<small>{t("/yr")}</small></> : <>${tier.price}<small>{t("/mo")}</small></>}'));
  assert.ok(dash.includes('<b>{t("Creator section — included with your plan")} ✓</b>'));
  assert.ok(dash.includes('<h1 className="wd-hero-word">Easy<b>Mode</b></h1>'), "the hero wordmark stays the page's h1 (the owner's call hides it on a phone, in CSS only: dashboard-owner-calls 1)");
});
