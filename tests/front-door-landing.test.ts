/* THE FRONT DOOR — the public landing (app/routes/_index.tsx + app/lib/landing-i18n.ts), 2026-12-02.
 *
 * Three fresh-eyes audits of easymodeapp.com at 390px (a customer, a phone/readability pass, an "alive details"
 * pass) found a handful of small things that were broken rather than designed. Each fix here is local — a word,
 * a size, a tap area — and the layout, the hero clip, the headline, the plan names and the prices are untouched.
 *
 * What must stay true, and is held here:
 *   · every feature tile draws its icon in every language (Urdu had translated the icon ids, so all 10 were empty)
 *   · "$0 forever" is in the visitor's language; the FAQ names the plans the price cards show (Legend, not Anthem)
 *   · the phone fetches only what it shows: the desktop-only wing clips are a <source media>, the two showcase
 *     clips load when their cards come near — and never play for "reduce motion"
 *   · a finger gets 44px: the FAQ card, the header pill + Log in, the footer links, Helpurr's chips; the chat
 *     field is 16px (an iPhone zooms the page into anything smaller)
 *   · Creator's filled button wears the gold rule its neighbours wear — and NO button grows a rosette back
 *     (3df3b2d2, 2026-09-01: the half-cut medallion "read as a printing artefact"; the hatch and rule stay)
 *   · the dark panels' rosettes render, their hollow centre never in the words; the one lit lamp under the
 *     hero clip stands still for "reduce motion"
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LANDING_I18N, type LangKey } from "../app/lib/landing-i18n.ts";
import { MARKETING_TIERS } from "../app/lib/plan-config.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (...p: string[]) => fs.readFileSync(path.join(root, ...p), "utf8").replace(/\r\n/g, "\n");
const page = read("app", "routes", "_index.tsx");
const CSS_OPEN = "const CSS = `";
const css = page.slice(page.indexOf(CSS_OPEN) + CSS_OPEN.length, page.lastIndexOf("`;"));
const markup = page.slice(0, page.indexOf(CSS_OPEN));
const LANGS = Object.keys(LANDING_I18N) as LangKey[];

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
/** Every declaration that a rule naming `sel` (exactly, as one item of its selector list) gives, outside @media. */
const decl = (sel: string, media = "") =>
  sheet.filter((r) => r.media === media && r.sel.split(",").map((s) => s.trim()).includes(sel)).map((r) => r.body).join(";");

test("every feature tile draws its icon, in every language", () => {
  const ids = [...page.slice(page.indexOf("const FEAT_ICONS"), page.indexOf("function FeatIcon")).matchAll(/^\s{2}(\w+): </gm)].map((m) => m[1]);
  assert.ok(ids.length >= 10, "FEAT_ICONS read from the page");
  const en = LANDING_I18N.en.features.map((f) => f.icon);
  for (const l of LANGS) {
    const icons = LANDING_I18N[l].features.map((f) => f.icon);
    for (const i of icons) assert.ok(ids.includes(i), `${l}: "${i}" is not an icon id — the tile would be empty`);
    assert.deepEqual(icons, en, `${l}: the same icons, in the same order, as English`);
  }
});

test("the Free card's word after $0 is in the visitor's language", () => {
  assert.ok(!markup.includes("<small>forever</small>"), "no hard-coded English");
  assert.ok(markup.includes('<small>{E.free.per || "forever"}</small>'));
  for (const l of LANGS) {
    const per = LANDING_I18N[l].entry?.free.per;
    assert.ok(per && per.trim(), `${l}: entry.free.per`);
    if (l !== "en") assert.notEqual(per, "forever", `${l}: still English`);
  }
});

test("the FAQ names the plans the price cards show (and Anthem stays the generator)", () => {
  const top = MARKETING_TIERS.find((t) => t.key === "ANTHEM");
  assert.ok(top);
  for (const l of LANGS) {
    const a = LANDING_I18N[l].faq.items[0].a;
    assert.ok(a.includes(top.name), `${l}: the first answer names the ${top.name} plan`);
    assert.ok(!/Studio\s*(&|y|et|与|اور)\s*Anthem/.test(a), `${l}: no "Studio & Anthem" plan that isn't on the page`);
  }
});

test("a phone fetches only the clips it shows", () => {
  // the wings are display:none under 1024px — they are a <source media>, never a src a phone would fetch
  const wings = [...markup.matchAll(/<video\s+className="lz-flank"[\s\S]*?<\/video>/g)].map((m) => m[0]);
  assert.equal(wings.length, 2);
  for (const w of wings) {
    assert.ok(!/\ssrc=/.test(w.slice(0, w.indexOf(">"))), "no src on the wing itself");
    assert.ok(/<source src="\/showcase\/flank-(left|right)\.mp4\?v=2" type="video\/mp4" media="\(min-width:1024px\)" \/>/.test(w), w);
  }
  assert.match(decl(".lz-flank", "@media (min-width:1024px)"), /display:block/, "the wings show from 1024px — the width their source is taken at");
  // the hero clip is still one plain src (its poster is now the clip's own "wall of finished ads" frame, and
  // the clip is the re-cut without the invented review tile — the owner's calls, 2026-12-02; held in
  // front-door-owner-calls.test.ts and front-door-review2.test.ts)
  assert.ok(markup.includes('src="/landing/hero-cut.mp4?v=1"') && markup.includes('poster="/landing/hero-wall.jpg?v=1"'));
  // the two showcase clips wait for their cards
  const show = [...markup.matchAll(/<video className="lz-show-vid"[^>]*\/>/g)].map((m) => m[0]);
  assert.equal(show.length, 2);
  for (const v of show) assert.ok(!v.includes("autoPlay") && v.includes('preload="none"') && v.includes("muted") && v.includes("playsInline"), v);
  assert.ok(markup.includes('<div className="lz-show-grid" ref={showRef}>'));
  assert.ok(markup.includes('matchMedia("(prefers-reduced-motion: reduce)").matches) return;'), "never for reduce motion");
  assert.ok(markup.includes("new IntersectionObserver(") && markup.includes("io.disconnect()"));
});

test("a finger gets 44px; the chat field is 16px", () => {
  // the FAQ: the padding is on the question, so the whole card opens it
  assert.match(decl(".lz-faq details"), /padding:0;/);
  assert.match(decl(".lz-faq summary"), /padding:15px 18px;/);
  // the header's pill + Log in: an invisible hit area, nothing moved (the lobby's own rule)
  assert.ok(decl(".lz-nav .lt-btn::after").includes("inset:-7px -3px") && decl(".lz-navlink::after").includes("inset:-7px -3px"));
  assert.ok(decl(".lz-nav .lt-btn").includes("position:relative") && decl(".lz-navlink").includes("position:relative"));
  // footer links: a 45px row, full ink
  const foot = decl(".lz-footlinks a");
  assert.ok(foot.includes("padding:15px 5px") && foot.includes("display:inline-block") && !/opacity:\.\d/.test(foot), foot);
  // Helpurr's starter chips
  assert.match(decl(".lz-chat-chips button"), /min-height:44px/);
  // iOS zooms into any field under 16px
  assert.match(decl(".lz-chat-in textarea"), /font-size:16px/);
});

test("every green button wears the gold rule — and no button grows its rosette back", () => {
  // Creator's filled button has the gold rule its neighbours have; the ghost "Start free" stays plain
  assert.ok(decl(".lz-entry-cta:not(.ghost)").includes("overflow:hidden") && decl(".lz-entry-cta:not(.ghost)::before").includes("border:1px solid"));
  for (const sel of [".lz-navcta::before", ".lz-price-cta::before"]) assert.ok(decl(sel).includes("border:1px solid"), sel);
  // The half-cut rosette on buttons was taken off on purpose (3df3b2d2, 2026-09-01: "read as a printing
  // artefact rather than a medallion") — not lost. Nothing may give a button's ::after a size again.
  for (const sel of [".lz-cta::after", ".lz-price-cta::after", ".lz-navcta::after", ".lz-entry-cta:not(.ghost)::after", ".lz-entry-cta::after"]) {
    const d = sheet.filter((r) => r.sel.split(",").map((s) => s.trim()).includes(sel)).map((r) => r.body).join(";");
    assert.ok(!/(^|;)\s*(width|height|right):/.test(d), `${sel} is sized — the button medallion is back: ${d}`);
  }
  assert.ok(!css.includes(".lz-entry-cta:not(.ghost)::after"), "Creator's button carries the rule, not a medallion");
});

test("the dark panels' rosettes render — and stand clear of the words on a phone", () => {
  assert.ok(sheet.some((r) => r.sel === ".lz-band-in>*:not(.lz-rose)") && sheet.some((r) => r.sel === ".lz-vs-col.us>*:not(.lz-rose)"));
  assert.ok(!sheet.some((r) => r.sel === ".lz-band-in>*" || r.sel === ".lz-vs-col.us>*"), "a bare >* turns the rosettes into 0x0 inline spans");
  // the hollow centre stays out of the words: a corner flourish on a phone (both) and an upright tablet (the
  // band); wider, the vs one is centred on its own bottom corner
  assert.match(decl(".lz-rose-band", "@media(max-width:960px)"), /right:-150px;top:-150px;margin-top:0;width:300px;height:300px/);
  assert.match(decl(".lz-rose-vs", "@media(max-width:620px)"), /right:-150px;top:-150px;bottom:auto;width:300px;height:300px/);
  assert.match(decl(".lz-rose-vs"), /right:-155px;bottom:-155px;width:310px;height:310px/);
  assert.ok(sheet.some((r) => r.media.includes("prefers-reduced-motion") && r.sel === ".lz-rose" && r.body.includes("animation:none")));
});

test("one lit lamp under the hero clip, in every language, still for reduce motion", () => {
  assert.ok(markup.includes('<span className="lz-herotag"><i className="lz-lamp" aria-hidden="true" />{(t.heroTag || LANDING_I18N.en.heroTag || "").replace(/^▶\\s*/, "")}</span>'));
  for (const l of LANGS) {
    const tag = LANDING_I18N[l].heroTag;
    if (tag) assert.ok(/^▶\s/.test(tag), `${l}: the ▶ the page drops is still where it is dropped from`);
  }
  assert.ok(css.includes("@keyframes lz-lamp{"));
  assert.ok(sheet.some((r) => r.media.includes("prefers-reduced-motion") && r.sel === ".lz-lamp" && r.body.includes("animation:none")));
});

test("small things that looked broken", () => {
  // "Chat free. No signup." was the one section heading in Inter
  assert.ok(sheet.some((r) => r.sel.split(",").map((s) => s.trim()).includes(".lz-chat h2") && r.body.includes("font-family:Poppins")));
  // the auto-post note no longer touches the last pill
  assert.match(decl(".lz-ap-points"), /margin:16px 0 18px/);
  // the magazine square shows whole (cover cut it mid-word) — and does not tile
  const mag = decl('.lz-show-img[style*="format-magazine"]');
  assert.ok(mag.includes("background-size:contain") && mag.includes("background-repeat:no-repeat"), mag);
  // nothing here changed a price or a plan name
  assert.ok(markup.includes("{tier.name}") && markup.includes("${tier.price}") && markup.includes("${CREATOR_TIER.price}"));
});
