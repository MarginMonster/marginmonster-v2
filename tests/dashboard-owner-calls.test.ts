/* THE HOME'S OWNER'S CALLS — built 2026-12-02, on the owner's "Fix all".
 *
 * The phone walk of the Dashboard (dashboard-home-polish) left eight things for the owner because they change how
 * the page looks or touch billing. He said "Fix all": each one is built as the plan recommended, and the three whose
 * recommendation was "leave it" are left. Display only — no plan, price, token or billing behaviour moved.
 *
 * Built: the hero wordmark is not drawn on a phone; the "Creator section — included" card is drawn only on the
 * standalone Creator plan; the Made / Posted tiles are gone; the "Ready to create?" last line is gone; the "Most
 * popular" ribbon is the deeper green. Left: Cancel plan, "You're on {plan} with N tokens ready.", "billed monthly".
 *
 * And a fault the earlier pass found: a store with a Brand Kit but no written voice (a logo upload makes the profile
 * with voiceJson "{}") still saw the ✓ by "Brand voice", "Set your brand voice" ticked in the launch tracker, and the
 * button "Update brand voice". All three now read the save's own rule: a voice is a description OR a tone.
 *
 * These read the route source as text and pin each change where it was made. */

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

test("1 · on a phone the hero does not say EasyMode under the header's EasyMode — it stays the page's h1", () => {
  // the heading is still in the page, word for word, for a screen reader and for every wider screen
  assert.equal(count('<h1 className="wd-hero-word">Easy<b>Mode</b></h1>'), 1);
  assert.ok(rule(".wd-hero-word").startsWith("font-family:Poppins,sans-serif;font-weight:800;font-size:clamp(28px,5.5vw,42px);"), "drawn as before above 680px");
  // hidden from sight only (not display:none, which would take it out of the accessibility tree too), 680px and under
  const phone = "@media(max-width:680px){.wd-hero-word{position:absolute;width:1px;height:1px;margin:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap;}.wd-hero-sub{margin-top:8px;}}";
  assert.equal(count(phone), 1);
  assert.ok(dash.indexOf(phone) > dash.indexOf("\n.wd-hero-sub{"), "after the base rules, so it is the one that applies");
  assert.doesNotMatch(dash, /\.wd-hero-word\{[^}]*display:none/);
  // the shell's header logo it repeated is still drawn on a phone (web.tsx is not this file — read only). A guard on
  // the REASON the hero's can go, not on the shell's markup: any header link that still says EasyMode passes.
  const shell = fs.readFileSync(path.join(root, "app", "routes", "web.tsx"), "utf8");
  const brandAt = shell.indexOf('className="wb-brand"');
  assert.ok(brandAt >= 0, "the header's brand link");
  assert.ok(shell.slice(brandAt, shell.indexOf("</Link>", brandAt)).includes("Easy<b>Mode</b>"), "it says EasyMode");
  assert.doesNotMatch(shell, /\.wb-brand[^{]*\{[^}]*display:none/);
});

test("2 · \"Creator section — included with your plan ✓\" is drawn only on the standalone Creator plan", () => {
  // A marketing subscriber was told Creator is theirs a third time (their plan's bullet, the first door, the nav).
  // The card stays for the plan it belongs to — the one place a Creator-only subscriber can cancel.
  assert.ok(dash.includes('{d.billingOn && (d.tier === "CREATOR" ? ('));
  assert.ok(!dash.includes("{d.billingOn && (d.hasCreator ? ("));
  assert.ok(!dash.includes("d.hasCreator"), "entitlement alone no longer draws it");
  const card = dash.slice(dash.indexOf('{d.billingOn && (d.tier === "CREATOR" ? ('), dash.indexOf(") : !d.tier ? ("));
  assert.ok(card.includes('<b>{t("Creator section — included with your plan")} ✓</b>'));
  assert.ok(card.includes('<Link to="/web/studio" className="wb-btn ghost wd-solo-cta" onClick={() => setMode("casual")}>{t("Open Creator")} →</Link>'));
  // its cancel / keep-my-plan controls are untouched (dashboard-fixes 1 pins them word for word)
  assert.ok(card.includes('{d.tier === "CREATOR" && d.billingOn && ('));
  assert.ok(card.includes('<input type="hidden" name="intent" value="cancelPlan" />'));
  assert.ok(card.includes('<input type="hidden" name="intent" value="resumePlan" />'));
  // no plan → the "Just want the creative tools?" offer, as before; a marketing plan → nothing
  assert.ok(dash.includes(') : !d.tier ? (\n        <div className="wb-card wd-solo">'));
  assert.ok(dash.includes('<b>{t("Just want the creative tools?")}</b>'));
  assert.match(dash, /<input type="hidden" name="tier" value="CREATOR" \/>[\s\S]*?\) : null\)\}/);
  // which card a store sees (a worked table for the reader — the source pins above are the guard)
  const drawn = (tier: string | null) => (tier === "CREATOR" ? "included" : !tier ? "offer" : null);
  assert.equal(drawn("CREATOR"), "included");
  assert.equal(drawn("STUDIO"), null, "Studio already includes Creator");
  assert.equal(drawn("ANTHEM"), null);
  assert.equal(drawn(null), "offer");
});

test("3 · the This-week box says its numbers once: the sentence, no Made / Posted tiles", () => {
  // "This week you made 73 pieces…" sat over a MADE 73 tile and a POSTED tile with the same two numbers.
  assert.ok(!dash.includes('className="wdw-row"'));
  assert.ok(!dash.includes('className="wdw-st"'));
  assert.ok(!dash.includes('<div className="k">{t("Made")}</div>'));
  assert.ok(!dash.includes('<div className="k">{t("Posted")}</div>'));
  // their styles went with them
  for (const sel of [".wdw-row{", ".wdw-st{", ".wdw-st .n{", ".wdw-st .k{"]) assert.ok(!dash.includes(`\n${sel}`), sel);
  // WHEN the sentence speaks is unchanged (only the tiles went): it needs something made this week, so a week with
  // nothing new keeps its "Start creating" nudge and never pops a "0" like a score
  assert.ok(dash.includes("{d.week.made > 0\n              ? <>{t(\"This week you made\")} <b>{d.week.made}</b>"));
  assert.ok(!dash.includes("d.week.made > 0 || d.week.posted > 0"));
  assert.ok(dash.includes('{d.week.posted > 0 ? <> {t("and posted")} <b>{d.week.posted}</b></> : null}.'));
  assert.ok(dash.includes('{t("Nothing made this week yet — your next piece is one click away.")}{" "}<Link className="wdw-review" to="/web/studio">{t("Start creating")} →</Link>'), "an empty week still says so, with its nudge");
  // the Archive link under it stays, and nothing is left hanging under the sentence
  assert.ok(dash.includes('<Link className="wdw-review" to="/web/archive">'));
  assert.ok(!rule(".wdw-big").includes("margin-bottom"), "its gap to the tiles is not left as empty space in the card");
  assert.ok(rule(".wdw-review").includes("margin-top:12px;"), "the link keeps its own gap");
});

test("4 · the page no longer ends on \"Ready to create? Start creating →\"", () => {
  // the hero's Ask box and doors and the dock already say it — it was the third way to the same maker
  assert.ok(!dash.includes('{t("Ready to create?")}'));
  assert.ok(!dash.includes('className="wd-endlink"'));
  assert.ok(!dash.includes(".wd-endlink{"));
  // the other two "Start creating" links stay: the purchase modal's and an empty week's
  assert.equal(count('{t("Start creating")} →</Link>'), 2);
  // the page ends on the referral block
  const end = dash.slice(dash.indexOf("{/* ── Referral ─"), dash.indexOf("/* Route-local dashboard styles"));
  assert.match(end, /\n {6}\)\}\n {6}\{\/\* \(no "Ready to create\? Start creating →" line[^]*?\*\/\}\n {4}<\/div>\n {2}\);\n\}/);
});

test("5 · \"Most popular\" is the deeper green; \"Best value\" keeps its gold", () => {
  const L = (hex: string) => {
    const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const onWhite = (hex: string) => 1.05 / (L(hex) + 0.05);
  const ribbon = rule(".wd-ribbon");
  assert.ok(ribbon.includes("color:#fff;"));
  const g = /background:linear-gradient\(165deg,(#[0-9A-Fa-f]{6}),(#[0-9A-Fa-f]{6})\);/.exec(ribbon);
  assert.ok(g, "a two-stop gradient");
  assert.deepEqual([g[1], g[2]], ["#0C7A46", "#0A5C35"], "the brand green, deepening");
  for (const stop of [g[1], g[2]]) assert.ok(onWhite(stop) >= 4.5, `${stop}: ${onWhite(stop).toFixed(2)}:1`);
  assert.ok(onWhite("#12A85E") < 4.5, "(what it was: 3.1:1)");
  assert.ok(!ribbon.includes("#12A85E"));
  // the gold ribbon is left as it is — it matches the gold Buy button under it, which the shell styles
  assert.equal(rule(".wd-ribbon.gold"), "background:linear-gradient(165deg,#C98F12,#8a6207);box-shadow:0 3px 8px rgba(176,133,38,.35);");
  assert.ok(dash.includes('<button className="wb-btn gold" disabled={busy || !d.billingOn}>{t("Buy for ${price}", { price: p.price })}</button>'));
  // the "Most popular" ribbon is still the one on the highlighted tier, and "Best value" on the best pack
  assert.ok(dash.includes('{tier.highlight && !isCurrent && <div className="wd-ribbon">{t("Most popular")}</div>}'));
  assert.ok(dash.includes('{p.best && <div className="wd-ribbon gold">{t("Best value")}</div>}'));
});

test("6 · a Brand Kit with no written voice is not a saved voice — the ✓, the tracker step and the button agree", () => {
  // the brand action's rule: it refuses a save with neither, and writes a tone whenever it saves
  assert.ok(dash.includes('if (!tone && !about) return json({ error: tr(lang, "Tell us a little about the brand so content sounds like you.") });'));
  // the page's one rule, and the three places that read it
  assert.ok(dash.includes("const voiceSet = !!(d.brand?.about || d.brand?.tone);"));
  assert.ok(dash.includes('{setupDone ? t("Brand voice") : t("1 · Brand voice")} {voiceSet && "✓"}'), "the heading's ✓");
  assert.ok(dash.includes('{voiceSet ? t("Update brand voice") : t("Save brand voice")}'), "the form's own button");
  assert.ok(!dash.includes('{d.hasBrand && "✓"}'));
  assert.ok(!dash.includes('{d.hasBrand ? t("Update brand voice")'));
  // …and the launch tracker, worked out in the loader off the same voice the page gets as d.brand
  assert.ok(dash.includes("brand: !!(brandVoice?.about || brandVoice?.tone),"));
  assert.ok(!dash.includes("brand: !!shop.brandProfile,"));
  assert.ok(dash.includes("brand: brandVoice,"), "d.brand IS the loader's brandVoice");
  assert.ok(dash.indexOf("const brandVoice = shop.brandProfile") < dash.indexOf("const launch = {"), "parsed before the tracker reads it");
  assert.equal(count("const brandVoice = shop.brandProfile"), 1);
  assert.ok(dash.includes('{ key: "brand", label: t("Set your brand voice"), hint: t("So content sounds like you"), done: d.launch.brand, href: "#brand" }'));
  // the profile the Kit makes on a logo upload
  const kit = fs.readFileSync(path.join(root, "app", "lib", "brand-kit.server.ts"), "utf8");
  assert.ok(kit.includes('voiceJson: "{}"'));
  // what the rule decides, on the voiceJson a profile can hold (parsed as the loader parses it) — a worked table for
  // the reader; the source pins above are the guard
  const parse = (voiceJson: string | null) => { try { return JSON.parse(voiceJson || "{}") as { tone?: string; about?: string } | null; } catch { return null; } };
  const set = (voiceJson: string | null) => { const v = parse(voiceJson); return !!(v?.about || v?.tone); };
  assert.equal(set("{}"), false, "a logo upload");
  assert.equal(set(null), false);
  assert.equal(set('{"tone":"","tagline":"","about":""}'), false, "an empty Kit save");
  assert.equal(set('{"tagline":"Slow mornings, served hot."}'), false, "a tagline alone is not what the save asks for");
  assert.equal(set("not json"), false);
  assert.equal(set("null"), false);
  assert.equal(set('{"tone":"friendly, confident, modern","tagline":"","about":"Handmade mugs"}'), true, "what the brand form writes");
  assert.equal(set('{"tone":"warm"}'), true);
  assert.equal(set('{"about":"Handmade mugs"}'), true);
});

test("what the owner's calls left as they are: Cancel plan, the plan line, \"billed monthly\"", () => {
  // Cancel plan — on the plan card and on the Creator card, word for word (dashboard-fixes 1)
  assert.equal(count('<button className="wb-btn ghost" disabled={busy}>{t("Cancel plan")}</button>'), 2);
  // "You're on Studio with 175 tokens ready." — the page's one status line, which carries the trial note
  assert.ok(dash.includes('? <>{t("You\'re on")} <b>{d.tierName}</b>{d.trialing ? ` ${t("(free trial)")}` : ""} {t("with")} <b>{d.tokens.toLocaleString("en-US")}</b> {t("tokens ready.")}</>'));
  // "billed monthly" under the monthly price
  assert.ok(dash.includes(': t("billed monthly")}</div>'));
});
