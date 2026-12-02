/* THE FRONT DOOR — THE OWNER'S CALLS (app/routes/_index.tsx + app/lib/landing-i18n.ts), 2026-12-02.
 *
 * The audit's "his call" list, and his answer: "Fix all". Truth first, then the rest:
 *   · no invented review shown as real — the "Social Proof" card (a quote signed "Jordan M, Verified Buyer") is gone,
 *     and the hero poster's wall had the same card in it, so that tile was replaced too
 *   · no absolute promise ("Product-true, guaranteed", "never ships", "unlimited" on a 500-token plan, "so ads don't
 *     get rejected") in any language
 *   · Free vs the 7-day trial says what the CODE gives (read below, from the code, not from the copy):
 *       signing up is free and asks for no card (web.signup.tsx → createWebAccount: an account with no plan);
 *       a plan-less account gets Helpurr chat and FREE_DAILY_MAKES (2) a day, images or photo edits, one pool;
 *       the 7-day trial belongs to a PAID plan, once per account, card collected (stripe.server.ts), capped at
 *       TRIAL_TOKEN_CAP (400) tokens
 *   · one "Most popular" (Creator's); the store plan is "Best for stores"
 *   · the auto-post pills no longer repeat the posting line or the price
 *   · Movie Maker is a main house: "short films" in the hero line and the Create card
 *   · the Viral Post example without its stray "i"; a new hero poster; tap for sound; two-up showcase on a
 *     phone with no orphan; one gold glint across "Market everything." (none for reduce motion)
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LANDING_I18N, type LangKey } from "../app/lib/landing-i18n.ts";
import { CREATOR_TIER, MARKETING_TIERS, TRIAL_TOKEN_CAP } from "../app/lib/plan-config.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (...p: string[]) => fs.readFileSync(path.join(root, ...p), "utf8").replace(/\r\n/g, "\n");
const page = read("app", "routes", "_index.tsx");
const CSS_OPEN = "const CSS = `";
const css = page.slice(page.indexOf(CSS_OPEN) + CSS_OPEN.length, page.lastIndexOf("`;"));
const markup = page.slice(0, page.indexOf(CSS_OPEN));
const LANGS = Object.keys(LANDING_I18N) as LangKey[];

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
const decl = (sel: string, media = "") =>
  sheet.filter((r) => r.media === media && r.sel.split(",").map((s) => s.trim()).includes(sel)).map((r) => r.body).join(";");
/** Every string a language pack puts on the page, flattened. */
const strings = (l: LangKey): string[] => {
  const out: string[] = [];
  const walk = (v: unknown) => { if (typeof v === "string") out.push(v); else if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === "object") Object.values(v).forEach(walk); };
  walk(LANDING_I18N[l]);
  return out;
};

test("no invented review shown as real: the Social Proof card is gone, everywhere", () => {
  assert.ok(!page.includes("format-review"), "the made-up 'Verified Buyer' review card is not on the page");
  const srcs = [...markup.matchAll(/^\s+"(\/[^"]+\.jpg\?v=\d+)",$/gm)].map((m) => m[1]);
  assert.equal(srcs.length, 6, "six stills after the two clips");
  for (const l of LANGS) {
    const cards = LANDING_I18N[l].show.cards;
    assert.equal(cards.length, srcs.length, `${l}: one label per still (they are matched by index)`);
    assert.ok(!cards.some((c) => /social proof|prueba social|preuve sociale|口碑|سوشل پروف|review|reseña|avis|bewertung/i.test(c.label + " " + c.sub)), `${l}: no review card label`);
  }
  // the labels still match their pictures: the last still is the Viral Post, the fifth the Product Highlight
  assert.equal(srcs[5], "/landing/viral-post.jpg?v=1");
  assert.equal(LANDING_I18N.en.show.cards[5].label, "Viral Post");
  assert.equal(LANDING_I18N.en.show.cards[4].label, "Product Highlight");
});

test("no absolute promise, in any language", () => {
  const banned = [
    /guarantee/i, /garantiz/i, /garanti/i, /保证|保障/, /گارنٹی/,
    /never ships/i, /nunca se publica/i, /jamais de visuel/i, /gehen nie raus/i, /永远不会发布/, /کبھی جاری نہیں/,
    // (zh: the PLAN claims — "畅享无限", "无限 AI 图片" — not the footer's slogan "创意无限" = "create anything")
    /unlimited/i, /ilimitad/i, /illimit/i, /unbegrenzt/i, /畅享无限|无限畅享|无限 ?AI/, /لامحدود/,
    /don't get rejected/i, /anuncios rechazados/i, /pub rejetée/i, /abgelehnten Anzeigen/i, /不再被拒/, /مسترد نہ ہوں/,
  ];
  for (const l of LANGS) for (const s of strings(l)) for (const b of banned) assert.ok(!b.test(s), `${l}: "${s}" matches ${b}`);
  assert.equal(LANDING_I18N.en.features.find((f) => f.icon === "shield")?.title, "Checked against your product");
});

test("Free vs the 7-day trial says what the code gives", () => {
  // THE CODE: signup is free and cardless; it makes an account with no plan
  const signup = read("app", "routes", "web.signup.tsx");
  assert.ok(signup.includes("createWebAccount(") && !/card|stripe|checkout/i.test(signup.replace(/\/\/.*|\/\*[\s\S]*?\*\//g, "")), "signup asks for no card");
  const auth = read("app", "lib", "web-auth.server.ts");
  const create = auth.slice(auth.indexOf("export async function createWebAccount"), auth.indexOf("export async function loginWebAccount"));
  assert.ok(!/plan/i.test(create), "a new account has no plan — it is Free");
  // a plan-less account: chat + FREE_DAILY_MAKES a day, images or photo edits, one pool
  const buddy = read("app", "routes", "api.buddy.tsx");
  const daily = Number(/const FREE_DAILY_MAKES = (\d+);/.exec(buddy)?.[1]);
  assert.equal(daily, 2);
  assert.ok(buddy.includes('if (kind !== "edit" && kind !== "create")'), "free makes are images or photo edits only");
  // the trial: a PAID plan's, once per account, card collected, capped
  const stripe = read("app", "lib", "stripe.server.ts");
  assert.ok(stripe.includes('"subscription_data[trial_period_days]": "7"') && stripe.includes('payment_method_collection: "always"'));
  assert.ok(stripe.includes("if (!opts.trialUsedAt)"), "one trial per account");
  assert.equal(TRIAL_TOKEN_CAP, 400);

  // THE PAGE says exactly that
  for (const l of LANGS) {
    const t = LANDING_I18N[l];
    assert.ok(!/7/.test(t.hero.cta), `${l}: the hero button promises no trial — it opens a free account`);
    assert.ok(!/7/.test(t.nav.start), `${l}: nor the header button`);
    assert.notEqual(t.nav.start, "Essai gratuit", "fr: the header said 'free trial' for a free sign-up");
    assert.ok(t.price.note.includes("7"), `${l}: the trial is named where the paid plans are`);
    assert.ok(t.faq.items[1].a.includes(String(TRIAL_TOKEN_CAP)), `${l}: the trial's real cap`);
    for (const s of [t.price.note, t.faq.items[1].a]) assert.ok(!/^(Every plan|Todos los planes|Chaque formule|Jeder Plan|每个套餐|ہر پلان)/.test(s), `${l}: not "every plan" — Free has no trial`);
    const free = t.entry!.free.feats.join(" ");
    assert.ok(free.includes(String(daily)), `${l}: the Free card names the real daily count`);
    assert.ok(!t.entry!.creator.feats.some((f) => /unlimit|ilimit|illimit|unbegrenzt|无限|لامحدود/i.test(f)), `${l}: Creator is a token wallet, not unlimited`);
    assert.ok(t.entry!.creator.tagline.includes("{N}"), `${l}: Creator's tokens come from plan-config`);
  }
  // the card + no-card words, in English, where a visitor reads them
  assert.match(LANDING_I18N.en.hero.note, /No card needed/);
  assert.match(LANDING_I18N.en.price.note, /^Your first paid plan starts with a 7-day free trial \(card required\)\./);
  assert.match(LANDING_I18N.en.faq.items[1].a, /card required/);
  assert.ok(markup.includes('{E.creator.tagline.replace("{N}", CREATOR_TIER.monthlyTokens.toLocaleString())}'));
  assert.equal(CREATOR_TIER.monthlyTokens, 500);
});

test("one 'Most popular' — Creator's; the store plan is 'Best for stores'", () => {
  assert.equal(MARKETING_TIERS.filter((t) => t.highlight).length, 1);
  assert.equal((markup.match(/\{t\.price\.ribbon\}/g) || []).length, 1, "the ribbon text is used once (Creator)");
  assert.ok(markup.includes("{tier.highlight && <span className=\"lz-price-ribbon\">{t.price.storeRibbon || LANDING_I18N.en.price.storeRibbon}</span>}"));
  for (const l of LANGS) {
    const p = LANDING_I18N[l].price;
    assert.ok(p.storeRibbon && p.storeRibbon !== p.ribbon, `${l}: a different word for the store plan`);
  }
  assert.equal(LANDING_I18N.en.price.storeRibbon, "Best for stores");
});

test("the auto-post pills don't repeat the posting line or the price", () => {
  for (const l of LANGS) {
    const pts = LANDING_I18N[l].autopost!.points;
    assert.equal(pts.length, 2, `${l}: the posting pill is gone`);
    for (const p of pts) assert.ok(!/\$|19|TikTok/.test(p), `${l}: "${p}"`);
  }
  // no price changed
  assert.deepEqual(MARKETING_TIERS.map((t) => t.price), [19, 39, 69]);
});

test("Movie Maker is a main house: short films in the hero line and the Create card", () => {
  const word: Record<LangKey, string> = { en: "short films", es: "cortometrajes", fr: "courts-métrages", de: "Kurzfilme", zh: "微电影", ur: "مختصر فلموں" };
  for (const l of LANGS) {
    assert.ok(LANDING_I18N[l].hero.sub.includes(word[l]), `${l}: hero line`);
    assert.ok(LANDING_I18N[l].paths!.create.p.includes(word[l]), `${l}: Create card`);
  }
  assert.ok(page.includes("images, videos, short films, songs and faceless clips"), "the meta description is the hero line");
});

test("the Viral Post without its stray 'i'; a new hero poster — new files, the old ones untouched", () => {
  for (const f of ["viral-post.jpg", "hero-wall.jpg"]) assert.ok(fs.statSync(path.join(root, "public", "landing", f)).size > 20_000, f);
  // the app's own picker art is not repainted (it is shared with the ad-format pickers)
  assert.ok(fs.existsSync(path.join(root, "public", "ad-templates", "format-tweet.jpg")));
  const srcs = [...markup.matchAll(/^\s+"(\/[^"]+\.jpg\?v=\d+)",$/gm)].map((m) => m[1]);
  assert.ok(srcs.includes("/landing/viral-post.jpg?v=1") && !srcs.some((s) => s.includes("format-tweet")), "the page shows the repainted copy");
  // the poster: on the clip AND on the reduce-motion still
  assert.ok(markup.includes('poster="/landing/hero-wall.jpg?v=1"'));
  assert.ok(sheet.some((r) => r.media.includes("prefers-reduced-motion") && r.sel === ".lz-heroshow::after" && r.body.includes("/landing/hero-wall.jpg?v=1")));
  assert.ok(!page.includes("hero-cut-cover.jpg"), "the old candle cover is not used anywhere on the page");
});

test("tap for sound: unmuted only by a tap, and the caption says so", () => {
  // it still autoplays MUTED — the page never starts sound on its own
  const vid = /<video\s+ref=\{heroRef\}[\s\S]*?\/>/.exec(markup)?.[0] || "";
  assert.ok(vid.includes("autoPlay muted loop playsInline") && vid.includes("onClick={toggleHeroSound}") && vid.includes("onEnded={silenceHero}"), vid);
  // the only place that unmutes is the tap handler
  assert.equal((markup.match(/\.muted = false/g) || []).length, 1);
  const toggle = markup.slice(markup.indexOf("const toggleHeroSound"), markup.indexOf("const HS ="));
  assert.ok(toggle.includes("v.muted = false") && toggle.includes("v.loop = false") && toggle.includes("v.currentTime = 0"), "plays once from the top");
  // the button under the caption, in every language
  // (no aria-pressed: the label already flips on/off, and both together read "Sound on · tap to mute, pressed")
  assert.ok(markup.includes('<button type="button" className={heroSound ? "lz-sound on" : "lz-sound"} onClick={toggleHeroSound}>'));
  assert.ok(!markup.includes("aria-pressed={heroSound}"));
  assert.match(decl(".lz-sound.on"), /color:var\(--gold-deep\)/);
  assert.ok(markup.includes("{heroSound ? HS.off : HS.on}"));
  for (const l of LANGS) { const s = LANDING_I18N[l].heroSound; assert.ok(s && s.on && s.off && s.on !== s.off, l); }
  assert.equal(LANDING_I18N.en.heroSound!.on, "Tap for sound");
  // 44px to the finger; gone with the clip under reduce motion
  assert.match(decl(".lz-sound::after"), /inset:-4px -2px/);
  assert.match(decl(".lz-sound"), /min-height:36px/);
  assert.ok(sheet.some((r) => r.media.includes("prefers-reduced-motion") && r.sel === ".lz-sound" && r.body.includes("display:none")));
});

test("the showcase: two even rows of four; two-up on a phone, the two clips a full row each — no orphan", () => {
  const clips = [...markup.matchAll(/<figure className="lz-show-card( wide)?" key="[^"]+">\s*<video/g)];
  const stills = [...markup.matchAll(/^\s+"(\/[^"]+\.jpg\?v=\d+)",$/gm)].length;
  assert.equal(clips.length, 2);
  assert.ok(clips.every((m) => m[1] === " wide"), "the Commercial and the Faceless clip both span a phone's row");
  assert.ok(/<figure className="lz-show-card wide" key="commercial">/.test(markup));
  assert.equal((clips.length + stills) % 4, 0, `${clips.length + stills} pieces → full rows of four`);
  assert.equal(stills % 2, 0, "the stills pair up on a phone");
  assert.match(decl(".lz-show-grid"), /grid-template-columns:repeat\(4,minmax\(0,1fr\)\)/);
  // two-up from 860px down (four across was ~140px cards on a small tablet); the clips span a row only on a phone
  assert.match(decl(".lz-show-grid", "@media(max-width:860px)"), /grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  assert.equal(decl(".lz-show-card.wide", "@media(max-width:860px)"), "", "on a tablet the two clips sit side by side");
  assert.match(decl(".lz-show-card.wide", "@media(max-width:620px)"), /grid-column:1\/-1/);
  // the faceless clip's burnt-in captions sit above the card's own caption, not under it
  assert.match(decl('.lz-show-vid[src*="creator-faceless"]'), /object-position:center bottom/);
});

test("one gold glint across 'Market everything.' — once, and never for reduce motion", () => {
  assert.ok(markup.includes('<h1>{t.hero.h1a}<span className="lz-grad">{t.hero.h1b}</span></h1>'), "the headline is where it was");
  const g = decl(".lz-grad");
  assert.match(g, /animation:lz-glint [\d.]+s [^;]* 1 both/, "one pass");
  assert.match(g, /background-position:0 0,0 0/, "at rest the glint is parked off the words");
  assert.match(css, /@keyframes lz-glint\{from\{background-position:100% 0,0 0\}to\{background-position:0 0,0 0\}\}/);
  assert.ok(sheet.some((r) => r.media.includes("prefers-reduced-motion") && r.sel === ".lz-grad" && r.body.includes("animation:none")));
});

test("left alone, as the owner's list said: the button greens", () => {
  // the white-on-green contrast call was "leave unless he wants" — the green buttons keep their gradient
  // (the login hint and the ticket's cream disc live in the protected lobby, which this page does not touch)
  assert.ok(css.includes("linear-gradient(100deg,#12A85E 38%,#0A6A3D 78%,#075530)"));
  assert.match(decl(".lz-arr-w"), /color:#fff/);
});
