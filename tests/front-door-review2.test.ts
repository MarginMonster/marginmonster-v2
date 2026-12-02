/* THE FRONT DOOR — the second review of the owner's calls (app/routes/_index.tsx + app/lib/landing-i18n.ts), 2026-12-02.
 *
 * What the review found still open, and what was done:
 *   · the hero CLIP still showed the invented "Jordan M, Verified Buyer" review tile in its wall (6.3–9.6 s of every
 *     15 s loop) → the page plays a re-cut, /landing/hero-cut.mp4: that tile is covered by the same green-bottle
 *     still the poster uses; audio and every other frame as they were; /showcase/hero-cut.mp4 untouched
 *   · the Viral Post card sold its invented customer post as "doesn't look like an ad" → it says what it is
 *   · "EVERY ad is checked against your real product photo" was an absolute the code does not keep (a gate that
 *     can't judge ships the frame UNVERIFIED) → "Ads are checked…", in the shield card and the AI strip
 *   · French header: "Inscription gratuite" pushed the Helpurr crest out of the header at 360 px → "Accès gratuit"
 *   · Chinese said 信用卡 (credit card) on the Free side and 银行卡 (bank card) on the trial side → 银行卡 throughout
 *   · the showcase two-up from 860 px (held in front-door-owner-calls.test.ts); no aria-pressed on the sound pill
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LANDING_I18N, type LangKey } from "../app/lib/landing-i18n.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const page = fs.readFileSync(path.join(root, "app", "routes", "_index.tsx"), "utf8").replace(/\r\n/g, "\n");
const markup = page.slice(0, page.indexOf("const CSS = `"));
const LANGS = Object.keys(LANDING_I18N) as LangKey[];
const strings = (l: LangKey): string[] => {
  const out: string[] = [];
  const walk = (v: unknown) => { if (typeof v === "string") out.push(v); else if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === "object") Object.values(v).forEach(walk); };
  walk(LANDING_I18N[l]);
  return out;
};

test("the hero clip is the re-cut without the invented review tile — a new file, the original untouched", () => {
  const vid = /<video\s+ref=\{heroRef\}[\s\S]*?\/>/.exec(markup)?.[0] || "";
  assert.ok(vid.includes('src="/landing/hero-cut.mp4?v=1"'), vid);
  assert.ok(!/src="\/showcase\/hero-cut\.mp4/.test(page), "the page no longer plays the clip with the review in it");
  const recut = fs.readFileSync(path.join(root, "public", "landing", "hero-cut.mp4"));
  const original = fs.statSync(path.join(root, "public", "showcase", "hero-cut.mp4"));
  // same clip, re-encoded: within 15% of the original's weight (it races the fold on a phone)
  assert.ok(Math.abs(recut.length - original.size) / original.size < 0.15, `${recut.length} vs ${original.size}`);
  // faststart, like the original: the moov atom comes before the media, so the first frame shows early
  const moov = recut.indexOf("moov"), mdat = recut.indexOf("mdat");
  assert.ok(moov > 0 && moov < mdat, `moov ${moov}, mdat ${mdat}`);
});

test("the Viral Post says what it is — not 'doesn't look like an ad'", () => {
  const disguise = /look like an ad|no parece anuncio|ne ressemble pas|wirkt nicht wie Werbung|不像广告|اشتہار جیسا نہیں/i;
  for (const l of LANGS) {
    const card = LANDING_I18N[l].show.cards[5];
    assert.ok(!disguise.test(card.sub), `${l}: "${card.sub}"`);
    for (const s of strings(l)) assert.ok(!disguise.test(s), `${l}: "${s}"`);
  }
  assert.equal(LANDING_I18N.en.show.cards[5].sub, "A post-style ad, made for the feed");
});

test("no 'EVERY ad is checked' — the checks are real, the 'every' was not", () => {
  const every = /^(Every ad|Cada anuncio|Chaque publicité|Jede Anzeige|每条广告|ہر اشتہار|ہر ایڈ)|\. (Every ad|Cada anuncio|Chaque publicité|Jede Anzeige) |。每条广告|۔ ہر ایڈ/;
  for (const l of LANGS) {
    const t = LANDING_I18N[l];
    const shield = t.features.find((f) => f.icon === "shield")!.body;
    assert.ok(!every.test(shield), `${l}: "${shield}"`);
    assert.ok(!every.test(t.powered!.note), `${l}: "${t.powered!.note}"`);
  }
  assert.equal(LANDING_I18N.en.features.find((f) => f.icon === "shield")!.body,
    "Ads are checked against your real product photo, looking for wrong artwork, wrong text or the wrong size.");
});

test("French header: a free sign-up, short enough to keep the Helpurr crest", () => {
  // "Inscription gratuite" (145 px) squeezed the crest to 1 px at 360; "Accès gratuit" is 108 px and the crest
  // keeps its 34 px at 360 and 390 (measured in a hydrated local page). Not "Essai gratuit": Free has no trial.
  assert.equal(LANDING_I18N.fr.nav.start, "Accès gratuit");
  for (const l of LANGS) assert.ok(LANDING_I18N[l].nav.start.length <= 17, `${l}: "${LANDING_I18N[l].nav.start}"`);
});

test("Chinese uses one word for the card: 银行卡", () => {
  for (const s of strings("zh")) assert.ok(!s.includes("信用卡"), s);
  const zh = LANDING_I18N.zh;
  assert.ok(zh.hero.note.includes("无需银行卡") && zh.price.note.includes("需绑定银行卡") && zh.faq.items[1].a.includes("需绑定银行卡"));
  assert.ok(zh.entry!.free.feats.some((f) => f.includes("无需银行卡")));
});
