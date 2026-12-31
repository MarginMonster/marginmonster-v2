/* Web dashboard — brand setup + plan/billing (Stripe). The wallet, tiers and
 * trial rules are IDENTICAL to the Shopify app; only the payer differs. */

import { json, redirect, type ActionFunctionArgs, type LoaderFunctionArgs } from "@remix-run/node";
import { Form, useActionData, useLoaderData, useNavigation, useSearchParams, useSubmit, useNavigate, useOutletContext, Link } from "@remix-run/react";
import { useEffect, useRef, useState, type ReactNode, type Ref } from "react";
import { requireWebIdentity } from "../lib/web-auth.server";
import { db } from "../db.server";
import { Ico } from "../lib/icons";
import { Familiar } from "../components/Familiar";
import { MEME_CSS, MemeBanner } from "../components/film/MemeStage";
import { INSTALL_CSS, InstallApp } from "../components/InstallApp";
import { useT } from "../lib/ui-lang";
import { readUiLang, tr } from "../lib/ui-i18n";
import {
  PLAN_TIERS, MARKETING_TIERS, PLAN_BY_KEY, CREATOR_PRICE, TOKEN_PACKS, TOKEN_COST, TRIAL_TOKEN_CAP,
  annualPrice, planCapacity, resolveTierKey, type PlanKey,
} from "../lib/plan-config";
import { tokensRemainingLive, planTrialing } from "../lib/tokens.server";
import { createPackCheckout, createPlanCheckout, resolvePendingCheckout, setSubscriptionCreatorAddon, stripeEnabled, trialAlreadyTaken } from "../lib/stripe.server";
import { capabilitiesFor } from "../lib/capabilities.server";
import { linkedFromCache } from "../lib/social-provider.server";
import { parseSocialStats, sumStats } from "../lib/social-insights.server";
import { externalOrigin } from "../lib/origin.server";
// "DON'T KNOW" (dont-know.ts, web.ideas.tsx): an operator's, behind its switch — the gold way in under the ask bar
import { isAdminEmail } from "../lib/admin.server";
import { switchOn } from "../lib/film-rooms";

// Merchants keep several of these open at once; an untitled tab is just a URL.
export const meta = ({ matches }: { matches: Array<{ id: string; data: unknown }> }) => {
  const uiLang = (matches.find((m) => m.id === "root")?.data as { uiLang?: string } | null)?.uiLang;
  return [{ title: tr((uiLang || "en") as Parameters<typeof tr>[0], "Dashboard") + " · EasyMode" }];
};

/** A tier change made mid-trial keeps the trial's end date only while MORE than this much of the trial is
 *  left. It is createPlanCheckout's own cut (stripe.server.ts: under it no trial is sent at all and Stripe
 *  bills today) — written out again here because that file does not export it. Keep the two in step. */
const TRIAL_CARRY_MIN_MS = 49 * 3_600_000;

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const lang = readUiLang(request);
  const { account, shop } = await requireWebIdentity(request);
  const tierKey = shop.activePlan?.active ? resolveTierKey(shop.activePlan.type) : null;
  const { CONTENT_LANGS, normalizeContentLang } = await import("../lib/content-lang");

  // ── Real progress numbers (drive the launch tracker + "this week" block) ──
  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const [contentCount, madeThisWeek, postedThisWeek, pendingCount] = await Promise.all([
    db.asset.count({ where: { shopId: shop.id } }),
    db.asset.count({ where: { shopId: shop.id, createdAt: { gte: weekAgo } } }),
    // Posted THIS WEEK, on the same boundary as the count above. This was every piece the shop had ever
    // published, so the This-week block could read "made 2 pieces and posted 14". (An asset keeps no
    // published-at time; the last change to a published piece is the nearest thing to one.)
    db.asset.count({ where: { shopId: shop.id, status: "PUBLISHED", updatedAt: { gte: weekAgo } } }),
    db.asset.count({ where: { shopId: shop.id, status: "PENDING" } }),
  ]);

  const brandVoice = shop.brandProfile
    ? (() => { try { return JSON.parse(shop.brandProfile.voiceJson || "{}") as { tone?: string; tagline?: string; about?: string }; } catch { return null; } })()
    : null;

  const linked = linkedFromCache(shop.socialsJson);
  const launch = {
    // "Set your brand voice" is done when a voice is written — the brand action's own rule (about OR tone), the
    // same one the page's voiceSet reads. A profile row is not that: a Brand Kit logo makes one with voiceJson "{}".
    brand: !!(brandVoice?.about || brandVoice?.tone),
    plan: !!shop.activePlan?.active,
    social: linked.length > 0,
    content: contentCount > 0,
  };

  // Real organic results (from linked socials) → the "it's working" moment.
  const totals = sumStats(parseSocialStats(shop.socialStatsJson));
  const wins = {
    reach: totals.reach,
    views: totals.views,
    followers: totals.followers,
    engagement: totals.likes + totals.comments + totals.shares + totals.saves,
    hasData: totals.reach + totals.views + totals.followers + totals.likes > 0,
  };

  // REFERRAL CODES COULD NEVER BE REDEEMED.
  //
  // This whole block — including the “Got a code from someone?” input, the
  // only place in the app a code can be entered — was built solely when
  // shop.activePlan?.active. applyReferralCode refuses EXACTLY that state,
  // and for a good reason spelled out in referral.server.ts: the reward buys
  // a conversion, and there is none to buy from someone already paying. So
  // the box was shown only to people it would reject, and never to the new
  // stores the programme exists for. Every code handed out was dead on
  // arrival, and the invite copy promises both wallets 150 tokens.
  //
  // Built for everyone now; the two halves are gated separately below.
  let referral: { code: string; reward: number; referredBy: boolean; canEarn: boolean } | null = null;
  try {
    const { ensureReferralCode, REFERRAL_REWARD_TOKENS } = await import("../lib/referral.server");
    referral = {
      code: await ensureReferralCode(shop.id),
      reward: REFERRAL_REWARD_TOKENS,
      referredBy: !!shop.referredBy,
      // Sharing a code only pays once THIS store is on a plan.
      canEarn: !!shop.activePlan?.active,
    };
  } catch { /* non-fatal */ }

  // ── Next best move: highest-value action the plan features AND the wallet
  // affords right now. Kills the blank-page moment. ──
  let nextMove: { kind: "video" | "image" | "blog"; reason: string; cost: number } | null = null;
  if (shop.brandProfile && shop.activePlan?.active) {
    try {
      const caps = capabilitiesFor(shop.activePlan);
      const balance = tokensRemainingLive(shop.activePlan);
      if (caps.has("video") && balance >= TOKEN_COST.video) {
        nextMove = { kind: "video", reason: tr(lang, "Video is what stops the scroll — pick a presenter, a cartoon style or a cinematic highlight."), cost: TOKEN_COST.video };
      } else if (caps.has("image") && balance >= TOKEN_COST.image) {
        nextMove = { kind: "image", reason: tr(lang, "A scroll-stopping image ad built on a famous ad format — done in about a minute."), cost: TOKEN_COST.image };
      } else if (caps.has("blog") && balance >= TOKEN_COST.blog) {
        nextMove = { kind: "blog", reason: tr(lang, "An SEO article pulls in free Google traffic that keeps working long after you post it."), cost: TOKEN_COST.blog };
      }
    } catch { /* non-fatal — the card just won't render */ }
  }

  return json({
    // Local-part, not the whole address, when no name is set — "Welcome,
    // daniel." reads better than a full email, and a long email with no space
    // to wrap pushed the dashboard H1 into horizontal scroll at phone width.
    // (The HUD in web.tsx already greets this way.) The H1 also gets
    // overflow-wrap as a belt-and-braces guard for a very long display name.
    name: account.name?.trim() || account.email.split("@")[0],
    hasBrand: !!shop.brandProfile,
    brand: brandVoice,
    contentLang: normalizeContentLang(shop.contentLang),
    langs: CONTENT_LANGS,
    tier: tierKey,
    tierName: tierKey ? PLAN_BY_KEY[tierKey].name : null,
    // Creator section entitlement + how it was granted, for the Creator add-on
    // card on the plans page.
    hasCreator: capabilitiesFor(shop.activePlan).has("creator"),
    creatorAddon: !!shop.activePlan?.creatorAddon,
    trialing: planTrialing(shop.activePlan),
    // A trial is once per ACCOUNT. The plan cards promised a free one to
    // everybody, including merchants who had already spent theirs — and
    // createPlanCheckout correctly does not attach one, so Stripe charged in
    // full on a page that had just said “7-day free trial”.
    trialAvailable: !trialAlreadyTaken(account),
    // …and a tier change mid-trial was told "Keeps your current trial end date" right up to the trial's last
    // minute, when with under 49 h left the checkout charges the card today. True only while the checkout
    // would really carry the date over — read off the same field the subscribe action hands it.
    trialCarries: !!shop.activePlan?.trialEndsAt
      && new Date(shop.activePlan.trialEndsAt).getTime() - Date.now() > TRIAL_CARRY_MIN_MS,
    tokens: tokensRemainingLive(shop.activePlan),
    billingOn: stripeEnabled(),
    launch,
    week: { made: madeThisWeek, posted: postedThisWeek, toReview: pendingCount },
    wins,
    referral,
    nextMove,
    tiers: MARKETING_TIERS.map((t) => ({
      key: t.key, name: t.name, price: t.price, yearly: annualPrice(t), tagline: t.tagline,
      tokens: t.monthlyTokens, capacity: planCapacity(t).map((c) => ({ count: c.count, noun: c.noun })), features: t.features, highlight: !!t.highlight,
    })),
    packs: TOKEN_PACKS.map((p) => ({ tokens: p.tokens, price: p.price, best: !!(p as { best?: boolean }).best })),
    // Cancelled but still inside the period they paid for.
    cancelPending: !!shop.activePlan?.cancelAtPeriodEnd,
    // "DON'T KNOW" (the owner, 2026-12-06: "a 'Don't Know' section, for people who don't know what … they want to do"):
    // the way into its page, under the ask bar — an operator's, behind DONT_KNOW, as the page is (web.ideas.tsx)
    dontKnow: switchOn(process.env.DONT_KNOW),
  });
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const lang = readUiLang(request);
  const { account, shop } = await requireWebIdentity(request);
  const form = await request.formData();
  const intent = form.get("intent") as string;
  // Not `new URL(request.url).origin` — behind Render’s TLS-terminating edge
  // that reads http://, which Stripe then uses for the checkout product image
  // (dropped as mixed content on their https page) and for success_url.
  const baseUrl = externalOrigin(request);

  if (intent === "brand") {
    const tone = ((form.get("tone") as string) || "").trim();
    const tagline = ((form.get("tagline") as string) || "").trim();
    const about = ((form.get("about") as string) || "").trim();
    if (!tone && !about) return json({ error: tr(lang, "Tell us a little about the brand so content sounds like you.") });
    const voiceJson = JSON.stringify({ tone: tone || "friendly, confident, modern", tagline, about, vocabulary: [], values: [] });
    // "{}" here meant every prompt that reads productJson.positioning got the
    // literal string "undefined" for a web merchant. What the merchant typed
    // in "about" IS their positioning, so carry it across — merged into any
    // existing profile rather than replacing it, because a store that also
    // connected Shopify has real categories, avgPrice and storeName in there
    // that this form knows nothing about and must not wipe.
    const prior = await db.brandProfile.findUnique({
      where: { shopId: shop.id },
      select: { productJson: true },
    });
    let productMeta: Record<string, unknown> = {};
    try {
      const parsed = JSON.parse(prior?.productJson || "{}");
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) productMeta = parsed;
    } catch { /* a corrupt blob is worth less than what the merchant just typed */ }
    if (about) productMeta.positioning = about.slice(0, 600);
    // Shop rows for the web have a synthetic domain and no display name, so
    // the store name comes off the account. Never overwritten — a Shopify
    // import knows the real storefront name.
    if (!productMeta.storeName && account.name) productMeta.storeName = account.name;
    const productJson = JSON.stringify(productMeta);
    await db.brandProfile.upsert({
      where: { shopId: shop.id },
      create: { shopId: shop.id, voiceJson, visualJson: "{}", productJson },
      update: { voiceJson, productJson },
    });
    // Content language rides the brand form — it's part of the brand's voice.
    const { normalizeContentLang } = await import("../lib/content-lang");
    const contentLang = (form.get("contentLang") as string) || "";
    if (contentLang) await db.shop.update({ where: { id: shop.id }, data: { contentLang: normalizeContentLang(contentLang) } });
    try { const { unlockAchievement } = await import("../lib/xp.server"); await unlockAchievement(shop.id, "SCANNER"); } catch { /* non-fatal */ }
    return json({ ok: tr(lang, "Voice updated ✓ — new content will speak it. The studio is open."), voiceSaved: true });
  }

  // Referral: a new account enters someone's code (paid out on conversion).
  if (intent === "applyReferral") {
    const { applyReferralCode } = await import("../lib/referral.server");
    const r = await applyReferralCode(shop.id, (form.get("code") as string) || "");
    return json(r.ok ? { referralApplied: true } : { error: r.error });
  }

  if (intent === "subscribe") {
    if (!stripeEnabled()) return json({ error: tr(lang, "Billing is coming online — check back shortly.") });
    const tierKey = form.get("tier") as PlanKey;
    if (!PLAN_BY_KEY[tierKey]) return json({ error: tr(lang, "Unknown plan.") });
    // Bolt the $6.99 Creator section onto this plan (ignored on CREATOR itself,
    // and on Legend which already includes it). The per-plan toggle sends an
    // EXPLICIT withCreator ("1" or "0") — honour it so the add-on can be removed,
    // not just added. Only when a form is SILENT on it (e.g. a legacy/other path)
    // do we carry the existing add-on FORWARD, so a tier change never silently
    // drops (and stops billing) a Creator entitlement the merchant pays for.
    const creatorField = form.get("withCreator");
    const withCreator = (creatorField != null ? creatorField === "1" : !!shop.activePlan?.creatorAddon)
      && tierKey !== "CREATOR" && tierKey !== "ANTHEM";
    // Don't let an active subscriber buy the plan they are already on. `pack`
    // has always guarded this; `subscribe` did not, so a re-post (or a stale
    // tab) opened a second Stripe subscription for the same tier and billed
    // twice. A DIFFERENT tier is a legitimate upgrade/downgrade and still goes
    // through — this only blocks the pure duplicate. Toggling the Creator add-on
    // on the SAME tier is a real change, so it is NOT a duplicate.
    if (shop.activePlan?.active && resolveTierKey(shop.activePlan.type) === tierKey && !!shop.activePlan.creatorAddon === withCreator) {
      return json({ error: tr(lang, withCreator ? "You're already on {name} with Creator." : "You're already on {name}.", { name: PLAN_BY_KEY[tierKey].name }) });
    }
    // SAME tier, only the Creator add-on is changing → modify the LIVE
    // subscription in place (prorated). Re-running checkout here would open a
    // fresh full-price subscription and cancel the current one with no refund.
    if (shop.activePlan?.active && account.stripeSubId
        && resolveTierKey(shop.activePlan.type) === tierKey
        && tierKey !== "CREATOR" && tierKey !== "ANTHEM"
        && !!shop.activePlan.creatorAddon !== withCreator) {
      const r = await setSubscriptionCreatorAddon({ subId: account.stripeSubId, on: withCreator });
      if (!r.ok) return json({ error: r.error });
      // Mirror locally for an instant UI update; the subscription.updated webhook
      // re-affirms it from the subscription metadata (the source of truth).
      await db.plan.updateMany({ where: { shopId: shop.id }, data: { creatorAddon: withCreator } }).catch(() => { /* non-fatal */ });
      // "Creator section": the nav and the plan cards call it Creator — "Create" was its old name.
      return json({ ok: withCreator ? tr(lang, "Creator added to your plan — your Creator section is unlocked.") : tr(lang, "Creator removed from your plan.") });
    }
    // ...but that guard can only read what the WEBHOOK writes, and Stripe
    // redirects the merchant back the instant checkout completes. For the first
    // seconds after paying, plan.active is still false, the HUD still says "No
    // plan", and the success modal above is drawn from the ?welcome= parameter
    // alone — so re-reading that screen and clicking again passed this check
    // and opened a SECOND full-price subscription. activateStripePlan then
    // cancels the superseded one, but Stripe has already raised its invoice and
    // nothing refunds it.
    //
    // So ask Stripe about the checkout we know is in flight before opening
    // another. An abandoned or expired session is cleared and we fall straight
    // through, so nobody is locked out of subscribing; a PAID one activates
    // here and tells the merchant the truth instead of charging them twice.
    try {
      const pending = await resolvePendingCheckout(account.id);
      if (pending.state === "paid") {
        const name = PLAN_BY_KEY[(pending.tierKey || tierKey) as PlanKey]?.name || tr(lang, "Your plan");
        return json({ error: tr(lang, "{name} is already active — that last payment just took a moment to land. Reload to see it.", { name }) });
      }
    } catch (e) {
      // Never block a checkout on the guard itself failing: the window this
      // closes is narrow, and refusing to sell is worse than re-opening it.
      console.error("[web] pending-checkout resolve failed (continuing):", e instanceof Error ? e.message : e);
    }
    const annual = form.get("annual") === "1";
    try {
      const url = await createPlanCheckout({
        accountId: account.id,
        email: account.email,
        tierKey,
        annual,
        baseUrl,
        withCreator,
        // One trial per account, and a tier change mid-trial keeps the
        // original end date rather than minting seven more free days.
        trialUsedAt: trialAlreadyTaken(account) ? (account.trialUsedAt ?? account.createdAt) : null,
        trialEndsAt: shop.activePlan?.trialEndsAt ?? null,
        customerId: account.stripeCustomerId,
      });
      return redirect(url);
    } catch (e) {
      return json({ error: e instanceof Error ? e.message : tr(lang, "Checkout couldn't start.") });
    }
  }

  // "Cancel anytime" is printed on the Stripe checkout page and in the terms.
  // Until now it was not true anywhere in the product.
  if (intent === "cancelPlan" || intent === "resumePlan") {
    const { setPlanCancellation } = await import("../lib/stripe.server");
    const r = await setPlanCancellation(account.id, intent === "cancelPlan");
    if (!r.ok) return json({ error: r.error || tr(lang, "Couldn't update your plan just now.") });
    return json({
      ok:
        intent === "cancelPlan"
          ? tr(lang, "Your plan won't renew. You keep everything until the end of the period you've already paid for.")
          : tr(lang, "Your plan is back on — it'll renew as normal."),
    });
  }

  // MANAGE BILLING (stripe.server.ts → createBillingPortal): the member's own Stripe page — card, invoices, cancel.
  if (intent === "billingPortal") {
    const { createBillingPortal } = await import("../lib/stripe.server");
    const r = await createBillingPortal(account.id, `${baseUrl}/web`);
    return r.ok && r.url ? redirect(r.url) : json({ error: r.error ? tr(lang, r.error) : tr(lang, "Couldn't open billing just now.") });
  }

  // A TRIALIST WHO WANTS TO PAY HAD NOTHING TO TAP.
  //
  // The note under the plans (and the pack error below) sent them to start the plan "from the Studio" —
  // there is no Studio tab, and the one button that does it is drawn there only after a spend has already
  // failed on the trial cap. Same call as web.studio.tsx's own endTrial: Stripe closes the trial and
  // raises the first invoice, and endTrialNow refuses anyone who is not on a trial.
  if (intent === "endTrial") {
    const { endTrialNow } = await import("../lib/stripe.server");
    const r = await endTrialNow(account.id);
    return r.ok
      ? json({ ok: tr(lang, "You're on the full plan — your whole allowance just unlocked.") })
      : json({ error: r.error || tr(lang, "Couldn't update your plan just now.") });
  }

  if (intent === "pack") {
    if (!stripeEnabled()) return json({ error: tr(lang, "Billing is coming online — check back shortly.") });
    if (!shop.activePlan?.active) return json({ error: tr(lang, "Pick a plan first — packs top up a plan's balance.") });
    // A TRIAL WILL NOT LET THEM SPEND THIS.
    //
    // Purchased tokens land in tokensExtra, and for the whole trial both the
    // spend path and the balance display deliberately exclude that bucket —
    // the ceiling is the point of a trial. So a merchant who hit the cap on
    // day one could be shown "Top up tokens", pay $140 for two thousand of
    // them, and watch the balance not move: no error, no explanation, nothing
    // to spend. Ending the trial is what actually unlocks them — the
    // "Start my plan now" button in the note under the plans (endTrial, above).
    // (This said "from the Studio": no tab has that name, and the button there
    // shows only after a spend has failed.)
    if (planTrialing(shop.activePlan)) {
      return json({
        error: tr(
          lang,
          "Top-ups unlock when your trial converts — they can't be spent before then. " +
            "Start your plan now and your balance opens up straight away.",
        ),
      });
    }
    const tokens = parseInt((form.get("tokens") as string) || "0", 10);
    try {
      const url = await createPackCheckout({ accountId: account.id, email: account.email, tokens, baseUrl });
      return redirect(url);
    } catch (e) {
      return json({ error: e instanceof Error ? e.message : tr(lang, "Checkout couldn't start.") });
    }
  }

  return json({});
};

const fmtK = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1).replace(/\.0$/, "")}K` : String(n));

const PACK_FRAMING: Record<number, string> = {
  50: "The budget top-up — about ten more images or a video, for when you run low.",
  250: "A quick refill — a handful of extra videos or a full image campaign.",
  750: "The workhorse pack — a whole campaign with room to spare.",
  2000: "The best rate per token in the shop — go all-in.",
};

export default function WebDashboard() {
  const d = useLoaderData<typeof loader>();
  const actionData = useActionData<typeof action>();
  const nav = useNavigation();
  const submit = useSubmit();
  const [params] = useSearchParams();
  const busy = nav.state !== "idle";
  const t = useT();
  // The capacity line ("≈ 6 product videos, 180 image ads, or 90 blog posts") is
  // COMPOSED from the wallet, so it can't be a single dict key — translate the
  // nouns + a shape template instead, and reassemble in the viewer's language.
  const capacityText = (parts: { count: number; noun: string }[]) => {
    const items = parts.map((c) => `${c.count.toLocaleString("en-US")} ${t(c.noun)}`);
    if (items.length <= 1) return t("≈ {a} a month", { a: items[0] || "" });
    if (items.length === 2) return t("≈ {a}, or {b}", { a: items[0], b: items[1] });
    return t("≈ {a}, {b}, or {c}", { a: items[0], b: items[1], c: items[2] });
  };
  const navigate = useNavigate();
  const { setMode } = useOutletContext<{ mode: "marketing" | "casual"; setMode: (m: "marketing" | "casual") => void }>();
  // The Helpurr "Google-style" landing hero at the top of the home: ask Helpurr to
  // drive, or take the Creator/Social/Studio path to drive it yourself.
  const [ask, setAsk] = useState("");
  const firstName = (d.name || "").split(" ")[0];
  const openHelpurr = (text?: string) => { window.dispatchEvent(new CustomEvent("helpurr:open", { detail: { max: true, text: text || undefined, send: !!(text && text.trim()) } })); };
  const askHelpurr = () => { const text = ask.trim(); openHelpurr(text || undefined); if (text) setAsk(""); };
  // Unified home — one set of chips spanning both creative and social making,
  // since there's no Creator/Social mode to switch between anymore.
  const heroChips = [t("Make me an ad"), t("Make an image"), t("Make a video"), t("What's working best?")];

  // ── Purchase-success celebration modal (replaces the old flat banners).
  // Initialized from ?welcome= / ?topped=; the params are scrubbed on dismiss.
  const [success, setSuccess] = useState<null | { kind: "plan"; key: PlanKey } | { kind: "tokens"; n: number }>(() => {
    const welcome = params.get("welcome");
    const topped = params.get("topped");
    return welcome && PLAN_BY_KEY[welcome as PlanKey]
      ? { kind: "plan", key: welcome as PlanKey }
      : topped
        ? { kind: "tokens", n: Number(topped) || 0 }
        : null;
  });
  const closeSuccess = () => {
    setSuccess(null);
    try {
      const u = new URL(window.location.href);
      u.searchParams.delete("welcome");
      u.searchParams.delete("topped");
      window.history.replaceState({}, "", u.toString());
    } catch { /* cosmetic */ }
  };
  // Make the celebration modal keyboard-complete: Escape closes it, the primary
  // CTA takes focus on open, a Tab focus-trap keeps focus inside while it's up,
  // and focus returns to wherever it was on close.
  const successCtaRef = useRef<HTMLAnchorElement | null>(null);
  const successModalRef = useRef<HTMLDivElement | null>(null);
  const cardsRef = useRef<HTMLDivElement | null>(null);
  // Mobile studio cards render as a swipe-loop carousel: 3 clones of the 6 cards
  // so the scroll wraps endlessly, and the card nearest centre "floats" (scaled
  // up). Auto-detects carousel vs the desktop grid by whether it overflows, so
  // nothing fires on desktop.
  useEffect(() => {
    const el = cardsRef.current;
    if (!el) return;
    let raf = 0;
    let settle = 0;
    let rz = 0;
    const isCar = () => el.scrollWidth > el.clientWidth + 8;
    const kids = () => Array.from(el.children) as HTMLElement[];
    const setW = () => {
      const a = el.children[0] as HTMLElement | undefined;
      const b = el.children[1] as HTMLElement | undefined;
      return (a && b ? b.offsetLeft - a.offsetLeft : el.clientWidth) * TILES;
    };
    let reduceMo = false;
    try { reduceMo = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch { /* ignore */ }
    const floatCentre = () => {
      if (!isCar()) {
        for (const c of kids()) { c.classList.remove("is-float"); const v = c.querySelector("video"); if (v && !v.paused) v.pause(); }
        return;
      }
      const mid = el.scrollLeft + el.clientWidth / 2;
      let best: HTMLElement | null = null;
      let bestD = Infinity;
      for (const c of kids()) { const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid); if (d < bestD) { bestD = d; best = c; } }
      for (const c of kids()) {
        const on = c === best;
        c.classList.toggle("is-float", on);
        // Front card plays its clip automatically (touch has no hover); the rest rest.
        // Guard on paused-state so we never interrupt a play() with a pause() (and so a
        // stray blur that paused the front card self-heals on the next scroll frame).
        const v = c.querySelector("video");
        if (v) {
          if (on && !reduceMo) { if (v.paused) v.play().catch(() => { /* autoplay blocked; fine */ }); }
          else if (!v.paused) v.pause();
        }
      }
    };
    const onScroll = () => {
      if (!isCar()) return;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(floatCentre);
      window.clearTimeout(settle);
      settle = window.setTimeout(() => {
        const w = setW();
        if (el.scrollLeft < w * 0.5) el.scrollLeft += w;
        else if (el.scrollLeft > w * 1.5) el.scrollLeft -= w;
      }, 150);
    };
    const init = () => {
      if (isCar()) { el.scrollLeft = setW(); floatCentre(); }
      else { el.scrollLeft = 0; for (const c of kids()) c.classList.remove("is-float"); }
    };
    const onResize = () => { window.clearTimeout(rz); rz = window.setTimeout(init, 120); };
    el.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    const boot = window.setTimeout(init, 60);
    return () => {
      el.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.clearTimeout(boot); window.clearTimeout(settle); window.clearTimeout(rz);
      cancelAnimationFrame(raf);
    };
  }, []);
  useEffect(() => {
    if (!success) return;
    const prev = document.activeElement as HTMLElement | null;
    successCtaRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { closeSuccess(); return; }
      if (e.key !== "Tab") return;
      const node = successModalRef.current;
      if (!node) return;
      const items = Array.from(node.querySelectorAll<HTMLElement>('a[href],button:not([disabled])'));
      if (items.length === 0) return;
      const firstEl = items[0];
      const lastEl = items[items.length - 1];
      const activeEl = document.activeElement;
      if (e.shiftKey && (activeEl === firstEl || !node.contains(activeEl))) { e.preventDefault(); lastEl.focus(); }
      else if (!e.shiftKey && activeEl === lastEl) { e.preventDefault(); firstEl.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("keydown", onKey); prev?.focus?.(); };
  }, [success]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Launch tracker: auto-hides once every step is done; dismissible (per
  // browser) once you've seen it through.
  const [launchHidden, setLaunchHidden] = useState(false);
  useEffect(() => { try { if (localStorage.getItem("emWebLaunchDone") === "1") setLaunchHidden(true); } catch { /* ignore */ } }, []);
  const dismissLaunch = () => { try { localStorage.setItem("emWebLaunchDone", "1"); } catch { /* ignore */ } setLaunchHidden(true); };

  // ── Billing period toggle + referral input.
  const [annual, setAnnual] = useState(false);
  // Brand "about" is silently truncated server-side at 600 — mirror that cap in
  // the field and show a live counter so nothing the merchant types is quietly lost.
  const ABOUT_MAX = 600;
  const [aboutLen, setAboutLen] = useState((d.brand?.about || "").length);
  const [refInput, setRefInput] = useState("");
  const [refCopied, setRefCopied] = useState(false);
  const referralApplied = !!(actionData && "referralApplied" in actionData);
  const copyReferral = () => {
    if (!d.referral) return;
    const msg = t("Try EasyMode — AI videos, image ads & articles for your store, made and posted for you. Use my code {code} when you pick a plan and we both get {reward} free tokens. https://easymodeapp.com", { code: d.referral.code, reward: d.referral.reward });
    navigator.clipboard?.writeText(msg).then(() => { setRefCopied(true); setTimeout(() => setRefCopied(false), 1800); }).catch(() => { /* blocked */ });
  };

  const err = actionData && "error" in actionData ? (actionData.error as string) : null;
  const ok = actionData && "ok" in actionData ? (actionData.ok as string) : null;

  // Action feedback (voice, referral, plan change, pack) is triggered from
  // controls spread down the page, but the banner used to render at the top of
  // the body — so after, say, cancelling a plan far down, the confirmation
  // landed off-screen and the click looked like it did nothing. Lift it into a
  // fixed top-center toast that's always visible: success auto-clears after a
  // few seconds, errors stay until dismissed.
  const [toast, setToast] = useState<{ kind: "err" | "ok"; msg: string } | null>(null);
  // A saved voice folds its form away (VoiceFold); saving an update folds it again.
  const voiceFoldRef = useRef<HTMLDetailsElement | null>(null);
  useEffect(() => {
    if (!actionData) return;
    if ("voiceSaved" in actionData) voiceFoldRef.current?.removeAttribute("open");
    if (err) setToast({ kind: "err", msg: err });
    else if (ok) setToast({ kind: "ok", msg: ok });
    else if (referralApplied) setToast({ kind: "ok", msg: t("Code applied ✓ — your bonus tokens land when your paid plan starts.") });
  }, [actionData]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (toast?.kind !== "ok") return;
    const tm = setTimeout(() => setToast(null), 6000);
    return () => clearTimeout(tm);
  }, [toast]);

  const steps = [
    { key: "brand", label: t("Set your brand voice"), hint: t("So content sounds like you"), done: d.launch.brand, href: "#brand" },
    // The trial is promised only to an account that still has one (see trialAvailable in the loader) — an
    // account whose trial is spent read "Start your 7-day free trial" here and "billed today" on the cards.
    { key: "plan", label: t("Pick your plan"), hint: d.trialAvailable ? t("Start your 7-day free trial") : t("See plans"), done: d.launch.plan, href: "#plans" },
    { key: "social", label: t("Link your socials"), hint: t("So pieces can post themselves"), done: d.launch.social, href: "/web/connect" },
    // No "or article": the maker this opens has Video and Image tabs, and no Article tab.
    { key: "content", label: t("Make your first piece"), hint: t("A video or image ad"), done: d.launch.content, href: "/web/ads" },
  ];
  // A voice is saved when it has what the brand form requires (about OR tone). hasBrand alone is not that: a Brand
  // Kit logo or an empty Kit save makes the profile with voiceJson "{}", and that store must still see the form open.
  // The same rule draws the heading's ✓ and names the form's button (Save / Update); the loader's launch.brand
  // reads it off the same voice for the tracker's "Set your brand voice" step.
  const voiceSet = !!(d.brand?.about || d.brand?.tone);
  // Both numbered steps done → the headings drop their "1 ·" / "2 ·" together (never a "2" on its own).
  const setupDone = voiceSet && !!d.tier;
  // THE PLAN CARDS FOLD AWAY once you are on a plan (they were two screens in the middle of a phone's dashboard);
  // a link to #plans, from anywhere, opens them
  const [plansOpen, setPlansOpen] = useState(false);
  useEffect(() => { const see = () => { if (window.location.hash === "#plans") setPlansOpen(true); }; see(); window.addEventListener("hashchange", see); return () => window.removeEventListener("hashchange", see); }, []);
  const doneCount = steps.filter((s) => s.done).length;
  const allDone = doneCount === steps.length;
  const nextKey = steps.find((s) => !s.done)?.key;

  return (
    <div>
      <style dangerouslySetInnerHTML={{ __html: DASH_CSS }} />
      {/* ── Helpurr landing hero — the Google-style front door: ask Helpurr to
           drive it, or take the Creator / Social / Studio path yourself. ── */}
      <section className="wd-hero">
        <span className="wd-hero-crest"><Familiar /></span>
        <h1 className="wd-hero-word">Easy<b>Mode</b></h1>
        <p className="wd-hero-sub">{firstName ? t("Hey {name} — what are we making today?", { name: firstName }) : t("What are we making today?")}</p>
        <form className="wd-hero-ask" onSubmit={(e) => { e.preventDefault(); askHelpurr(); }}>
          <span className="wd-hero-spark" aria-hidden="true"><Ico n="sparkle" size={17} /></span>
          <input value={ask} onChange={(e) => setAsk(e.target.value)} placeholder={t("Ask Helpurr anything…")} aria-label={t("Ask Helpurr")} />
          <button type="submit" className="wd-hero-send" aria-label={t("Ask Helpurr")}><Ico n="bolt" size={18} /></button>
        </form>
        <div className="wd-hero-chips">
          {heroChips.map((c) => <button key={c} type="button" onClick={() => openHelpurr(c)}>{c}</button>)}
        </div>
        {/* "DON'T KNOW" — one gold pill, its own page (not a seventh card, not Helpurr's): an operator's, behind its switch */}
        {d.dontKnow ? <Link className="wd-dk" to="/web/ideas"><span className="wd-dk-spark" aria-hidden="true">✦</span>{t("Don't know what to make? Get ideas")}<span className="wd-dk-go" aria-hidden="true">›</span></Link> : null}
        {/* SAVE IT TO THE HOME SCREEN — shown only where a tap can do it (components/InstallApp.tsx) */}
        <InstallApp />
        <div className="wd-hero-paths">
          <span className="wd-hero-paths-h">{t("…or drive it yourself")}</span>
          <div className="wd-hero-cards" ref={cardsRef}>
            {/* The first door's cue said "Open Create" — the section is "Creator" in the nav and on every other door. */}
            {[0, 1, 2].flatMap((set) => [
              <PathImg key={`${set}-creator`} idx={1} img="creator" v={3} eyebrow={t("Free roam")} title={t("Create anything")} sub={t("Generate images, video & music from a prompt")} cue={t("Open Creator")} onClick={() => { setMode("casual"); navigate("/web/studio"); }} />,
              <PathImg key={`${set}-marketing`} idx={2} img="marketing" v={2} cv={6} eyebrow={t("Product ads")} title={t("Ad Maker")} sub={t("Turn your product into a ready-to-post ad")} cue={t("Open Ad Maker")} onClick={() => { setMode("marketing"); navigate("/web/ads"); }} />,
              <PathImg key={`${set}-film`} idx={3} img="film" v={3} eyebrow={t("Entertainment")} title={t("Movie Maker")} sub={t("Films, cartoons, music videos & episodes")} cue={t("Open Movie Maker")} onClick={() => navigate("/web/film")} />,
              <PathImg key={`${set}-presenter`} idx={4} img="presenter" v={3} eyebrow={t("Your AI cast")} title={t("Presenters")} sub={t("Craft avatars, costumes & wardrobes")} cue={t("Open Presenters")} onClick={() => navigate("/web/presenters")} />,
              <PathImg key={`${set}-autopost`} idx={5} img="autopost" v={2} cv={6} eyebrow={t("Hands off")} title={t("Auto-post")} sub={t("Link your socials, run channels & campaigns that post themselves")} cue={t("Open Auto-post")} onClick={() => navigate("/web/autopost")} />,
              <PathImg key={`${set}-archive`} idx={6} img="archive" v={4} eyebrow={t("Your library")} title={t("Archive")} sub={t("Every piece you've made, ready to post")} cue={t("Open Archive")} onClick={() => navigate("/web/archive")} />,
            ])}
          </div>
        </div>
      </section>
      {/* MEME STORIES on the app's own first page (the owner, 2026-12-23: "a viral styling also and needs focus on the apps main pages") */}
      <style dangerouslySetInnerHTML={{ __html: MEME_CSS }} />
      <style dangerouslySetInnerHTML={{ __html: INSTALL_CSS }} />
      <MemeBanner t={t} />
      {/* One trial per account. This line promised a "free 7-day trial" to everybody without a plan —
          including an account whose trial is spent, on the page whose plan cards tell that same account
          "billed today · your free trial is already used". Without a trial left it just points at the plans. */}
      <p className="wb-sub wd-plan-line">
        {d.tierName
          ? <>{t("You're on")} <b>{d.tierName}</b>{d.trialing ? ` ${t("(free trial)")}` : ""} {t("with")} <b>{d.tokens.toLocaleString("en-US")}</b> {t("tokens ready.")}</>
          : d.trialAvailable
            ? <>{t("Heads up — making anything runs on a plan. Start your ")}<Link to="/web#plans">{t("free 7-day trial")}</Link>{t(" to make your first piece.")}</>
            : <>{t("Heads up — making anything runs on a plan — ")}<Link to="/web#plans">{t("see plans")}</Link>{t(" to make your first piece.")}</>}
      </p>

      {success && (
        <div className="ws-scrim" role="dialog" aria-modal="true" aria-label={t("Purchase confirmed")} onClick={closeSuccess}>
          <div className="ws-modal" ref={successModalRef} onClick={(e) => e.stopPropagation()}>
            <span className="ws-mrose" aria-hidden="true" />
            <div className="ws-mi"><Ico n={success.kind === "plan" ? "check" : "coin"} size={30} /></div>
            {success.kind === "plan" ? (
              <>
                <b className="ws-mh">{PLAN_BY_KEY[success.key]?.name ?? t("Your plan")} {t("is live")}</b>
                {/* Only the FIRST subscription gets a trial. Someone changing tier,
                    or coming back after a lapse, is charged in full at Stripe —
                    and was then told on landing that their free trial had just
                    started. */}
                <p className="ws-mp">
                  {t("Your social just leveled up —")}{" "}
                  {d.trialing
                    ? <>{t("your 7-day free trial starts now, with ")}</>
                    : <>{t("you're on")} {PLAN_BY_KEY[success.key]?.name}{t(", with ")}</>}
                  {PLAN_BY_KEY[success.key]?.monthlyTokens.toLocaleString("en-US")} <Ico n="coin" /> {t("tokens loading every month.")}
                </p>
              </>
            ) : (
              <>
                <b className="ws-mh">+{success.n.toLocaleString("en-US")} {t("tokens")}</b>
                <p className="ws-mp">{t("They're landing on your balance now — spend them on anything your plan unlocks.")}</p>
              </>
            )}
            <Link ref={successCtaRef} className="wb-btn ws-mcta" to="/web/studio" onClick={closeSuccess}>{t("Start creating")} →</Link>
            <button type="button" className="ws-mclose" onClick={closeSuccess}>{t("Not now")}</button>
          </div>
        </div>
      )}

      {toast && (
        <div className={`wd-toast ${toast.kind === "err" ? "wb-err" : "wb-ok"}`} role="status" aria-live="polite">
          <span>{toast.msg}</span>
          <button type="button" className="wd-toast-x" onClick={() => setToast(null)} aria-label={t("Dismiss")}>✕</button>
        </div>
      )}

      {/* ── Launch tracker ─────────────────────────────────────────────── */}
      {!allDone && !launchHidden && (
        <div className="wd-launch">
          <div className="wdl-top">
            <div className="wdl-title"><Ico n="rocket" /> {t("Launch tracker")} <span>{doneCount}/{steps.length}</span></div>
            <button type="button" className="wdl-x" onClick={dismissLaunch} aria-label={t("Dismiss")}>✕</button>
          </div>
          <div className="wdl-bar"><i style={{ width: `${(doneCount / steps.length) * 100}%` }} /></div>
          <div className="wdl-steps">
            {steps.map((s) => {
              const isNext = s.key === nextKey;
              const inner = (
                <>
                  <span className={`wdl-tick${s.done ? " on" : ""}`}>{s.done ? "✓" : ""}</span>
                  <span className="wdl-lab"><b>{s.label}</b><em>{s.hint}</em></span>
                  {isNext && <span className="wdl-go">{t("Start")} ›</span>}
                </>
              );
              const cls = `wdl-step${s.done ? " done" : ""}${isNext ? " next" : ""}`;
              if (s.done) return <div className={cls} key={s.key}>{inner}</div>;
              if (s.href.startsWith("#")) return <a className={cls} key={s.key} href={s.href}>{inner}</a>;
              return <Link className={cls} key={s.key} to={s.href}>{inner}</Link>;
            })}
          </div>
        </div>
      )}

      {/* ── This week ──────────────────────────────────────────────────── */}
      {d.launch.plan && (
        <div className="wd-week">
          {/* The sentence carries the week on its own. A "Made" and a "Posted" tile under it said its two numbers a
              second time, and a "To review" tile said the Archive link's (every un-kept piece ever, not this week's).
              When it speaks is unchanged: a week with nothing new made keeps its nudge, never a score of "0". */}
          <div className="wdw-big">
            {d.week.made > 0
              ? <>{t("This week you made")} <b>{d.week.made}</b> {d.week.made === 1 ? t("piece") : t("pieces")}{d.week.posted > 0 ? <> {t("and posted")} <b>{d.week.posted}</b></> : null}.</>
              : <>{t("Nothing made this week yet — your next piece is one click away.")}{" "}<Link className="wdw-review" to="/web/studio">{t("Start creating")} →</Link></>}
          </div>
          {d.week.toReview > 0 && (
            <Link className="wdw-review" to="/web/archive">
              <span className="rv-n">{d.week.toReview}</span>
              {d.week.toReview === 1 ? t("new piece in your Archive") : t("new pieces in your Archive")} →
            </Link>
          )}
        </div>
      )}

      {/* ── Results tiles (only when real numbers exist) ───────────────── */}
      {d.wins.hasData && (() => {
        const tiles = [
          d.wins.reach > 0 && { n: d.wins.reach, k: t("reached") },
          d.wins.views > 0 && { n: d.wins.views, k: t("views") },
          d.wins.engagement > 0 && { n: d.wins.engagement, k: t("engagements") },
          d.wins.followers > 0 && { n: d.wins.followers, k: t("followers") },
        ].filter(Boolean).slice(0, 4) as { n: number; k: string }[];
        return (
          <div className="wd-wins">
            {/* Profile totals of the linked accounts (followers, reach…), not results of pieces made here —
                so the label says whose numbers they are. */}
            <div className="wdn-tag" style={{ marginBottom: 8 }}><Ico n="trend" /> {t("Your linked accounts")}</div>
            <div className="wdw-grid">
              {tiles.map((t) => (
                <div className="wdw-tile" key={t.k}><b>{fmtK(t.n)}</b><span>{t.k}</span></div>
              ))}
            </div>
          </div>
        );
      })()}

      {/* ── Next best move ─────────────────────────────────────────────── */}
      {/* Creator and the Ad Maker share /web/studio and the shell's mode picks one, so this bare link opened
          whichever was used last: "Make a product video" could land in Creator on "Make an image". It sets the
          Ad Maker the way the hero door does, and asks for its tab (an article has no tab there — bare link). */}
      {d.nextMove && (
        <Link className="wd-next" to={d.nextMove.kind === "blog" ? "/web/ads" : `/web/ads?tab=${d.nextMove.kind}`} onClick={() => setMode("marketing")}>
          <div className="wdn-tag">{t("Your next move")}</div>
          <div className="wdn-row">
            <span className="wdn-kind"><Ico n={d.nextMove.kind === "video" ? "video" : d.nextMove.kind === "image" ? "image" : "article"} size={22} /></span>
            <div className="wdn-body">
              <b>{d.nextMove.kind === "video" ? t("Make a product video") : d.nextMove.kind === "image" ? t("Make an image ad") : t("Make an article")}</b>
              <p>{d.nextMove.reason}</p>
            </div>
          </div>
          <span className="wdn-cta">{t("Create it — {cost} tokens", { cost: d.nextMove.cost })} →</span>
        </Link>
      )}

      {/* ── Brand voice ────────────────────────────────────────────────── */}
      <div id="brand" className="wb-card" style={{ marginBottom: 22, scrollMarginTop: 80 }}>
        {/* "1 ·" and "2 ·" are setup steps: with both done (voice saved, plan on) they read like a wizard still running */}
        <div className="wb-price-name" role="heading" aria-level={2}>{setupDone ? t("Brand voice") : t("1 · Brand voice")} {voiceSet && "✓"}</div>
        <p className="wb-note" style={{ margin: "6px 0 0" }}>{t("Every script, caption and article is written in your voice.")}</p>
        {/* the whole kit — logo, colours, fonts, read off the store in seconds — lives on its own page */}
        <Link to="/web/brand" className="wd-kitlink"><Ico n="palette" size={14} /> {t("Open your Brand Kit — logo, colours and fonts from your store")} →</Link>
        {d.hasBrand && d.brand && (d.brand.tagline || d.brand.tone || d.brand.about) && (
          <div className="wd-voice">
            {d.brand.tagline && <div className="wdv-quote">“{d.brand.tagline}”</div>}
            <div className="wdv-chips">
              {d.brand.tone && <span className="wdv-chip tone" title={d.brand.tone}>{d.brand.tone}</span>}
              {d.brand.about && <span className="wdv-chip">{d.brand.about.length > 90 ? `${d.brand.about.slice(0, 90)}…` : d.brand.about}</span>}
            </div>
          </div>
        )}
        <VoiceFold done={voiceSet} label={t("Update brand voice")} foldRef={voiceFoldRef}>
        <Form method="post">
          <input type="hidden" name="intent" value="brand" />
          {/* The server accepts "about" OR "tone", but an empty form trips a
              generic error — so name the one field that satisfies it as required
              (tone/tagline stay marked "(optional)" to match). */}
          <label className="wb-lbl">{t("What do you sell, and to whom?")} <span className="wb-req">{t("(required)")}</span></label>
          <textarea className="wb-ta" name="about" maxLength={ABOUT_MAX} placeholder={t("Handmade ceramic mugs for coffee people who like slow mornings…")} defaultValue={d.brand?.about || ""} onChange={(e) => setAboutLen(e.target.value.length)} />
          <div className="wb-count" aria-live="polite">{t("{n}/{max}", { n: aboutLen, max: ABOUT_MAX })}</div>
          <label className="wb-lbl">{t("Tone (optional)")}</label>
          <input className="wb-in" name="tone" placeholder={t("warm, playful, a little cheeky")} defaultValue={d.brand?.tone || ""} />
          <label className="wb-lbl">{t("Tagline (optional)")}</label>
          <input className="wb-in" name="tagline" placeholder={t("Slow mornings, served hot.")} defaultValue={d.brand?.tagline || ""} />
          <label className="wb-lbl">{t("Content language — everything generates in this language")}</label>
          <select className="wb-sel" name="contentLang" defaultValue={d.contentLang}>
            {/* (a name is shown without the script note the writer is given — "Urdu", not "Urdu (… in Urdu script)") */}
            {Object.entries(d.langs).map(([code, name]) => <option key={code} value={code}>{String(name).replace(/ \(.*\)$/, "")}</option>)}
          </select>
          <div style={{ marginTop: 14 }}>
            <button className="wb-btn ghost" disabled={busy}>{voiceSet ? t("Update brand voice") : t("Save brand voice")}</button>
          </div>
        </Form>
        </VoiceFold>
      </div>

      {/* ── Plans ──────────────────────────────────────────────────────── */}
      <div id="plans" className="wb-price-name" role="heading" aria-level={2} style={{ marginBottom: 10, scrollMarginTop: 80 }}>{setupDone ? t("Your plan") : t("2 · Your plan")}</div>
      {setupDone && <button type="button" className="wd-plansfold" aria-expanded={plansOpen} onClick={() => setPlansOpen((o) => !o)}>{plansOpen ? t("Hide plans and billing") : t("See plans and billing")} <span aria-hidden="true">{plansOpen ? "▴" : "▾"}</span></button>}
      <div hidden={setupDone && !plansOpen}>
      {!d.billingOn && <div className="wb-err">{t("Billing is coming online — plans can't be purchased on the web quite yet.")}</div>}
      <div className="wd-toggle" role="group" aria-label={t("Billing period")}>
        <button type="button" className={annual ? "" : "on"} onClick={() => setAnnual(false)}>{t("Monthly")}</button>
        <button type="button" className={annual ? "on" : ""} onClick={() => setAnnual(true)}>{t("Annual")} <span>{t("2 months free")}</span></button>
      </div>
      <div className="wb-grid" style={{ marginBottom: 22 }}>
        {d.tiers.map((tier) => {
          const isCurrent = d.tier === tier.key;
          return (
          <div className={`wb-card wd-plancard${tier.highlight ? " hot" : ""}`} key={tier.key}>
            {tier.highlight && !isCurrent && <div className="wd-ribbon">{t("Most popular")}</div>}
            <div className="wb-price-name">{tier.name} {isCurrent && t("· your plan ✓")}</div>
            <div className="wd-tagline">{t(tier.tagline)}</div>
            <div className="wb-price-amt">
              {annual ? <>${tier.yearly.toLocaleString("en-US")}<small>{t("/yr")}</small></> : <>${tier.price}<small>{t("/mo")}</small></>}
            </div>
            <div className="wb-note">{annual ? t("Just ${price}/mo, billed yearly · 2 months free", { price: Math.round((tier.price * 10) / 12) }) : t("billed monthly")}</div>
            <div className="wb-note"><Ico n="coin" /> {t("{tokens} tokens/mo", { tokens: tier.tokens.toLocaleString("en-US") })}</div>
            <div className="wb-note">{capacityText(tier.capacity)}</div>
            <ul className="wb-feats">{tier.features.map((f) => <li key={f}>{t(f)}</li>)}</ul>

            {/* Flipping to Annual re-prices every card, including the one the
                merchant is already on — which had no buy button, because the
                subscribe form only renders for OTHER tiers. Say the path. */}
            {isCurrent && annual && (
              <>
                <p className="wb-note" style={{ marginTop: 8 }}>
                  {t("Already on this plan — we'll move it to annual billing without you losing the period you've paid for.")}
                </p>
                <a className="wb-btn ghost" style={{ marginTop: 8, display: "inline-block" }} href="mailto:hello@easymodeapp.com?subject=Switch%20me%20to%20annual%20billing">{t("Request annual switch")}</a>
              </>
            )}
            {isCurrent && d.billingOn && (
              d.cancelPending ? (
                <>
                  <p className="wb-note" style={{ marginTop: 8 }}>
                    {t("Cancelled — this plan won't renew. You keep every generator and every token until the period you've paid for ends.")}
                  </p>
                  <Form method="post">
                    <input type="hidden" name="intent" value="resumePlan" />
                    <button className="wb-btn" disabled={busy}>{t("Keep my plan")}</button>
                  </Form>
                </>
              ) : (
                <Form
                  method="post"
                  onSubmit={(e) => {
                    if (!confirm(t("Cancel your plan? It stays active — with all your tokens — until the end of the period you've already paid for, then stops renewing."))) e.preventDefault();
                  }}
                >
                  <input type="hidden" name="intent" value="cancelPlan" />
                  <button className="wb-btn ghost" disabled={busy}>{t("Cancel plan")}</button>
                </Form>
              )
            )}
            {/* (card, invoices, receipts — Stripe's own billing page: launch blocker B4) */}
            {isCurrent && d.billingOn && (
              <Form method="post" style={{ marginTop: 8 }}>
                <input type="hidden" name="intent" value="billingPortal" />
                <button className="wb-btn ghost" disabled={busy}>{t("Manage billing — card & invoices")}</button>
              </Form>
            )}
            {!isCurrent && (
              <>
                <Form method="post">
                  <input type="hidden" name="intent" value="subscribe" />
                  <input type="hidden" name="tier" value={tier.key} />
                  {annual && <input type="hidden" name="annual" value="1" />}
                  {/* Say what will happen. A merchant already inside their one
                      trial is CHANGING tier and keeps the original end date;
                      one who has spent it is charged today. Neither is
                      “Start free trial”. */}
                  <button className="wb-btn" disabled={busy || !d.billingOn}>
                    {d.trialAvailable ? t("Start free trial") : d.trialing ? t("Switch to {name}", { name: tier.name }) : t("Get {name}", { name: tier.name })}
                  </button>
                </Form>
                {/* The trial ceiling is a CAP, not a grant: what a trialist can
                    actually spend is min(the tier’s own allowance, the cap). */}
                {/* "Keeps your current trial end date" was shown to every trialist. With under 49 h of the
                    trial left the checkout sends Stripe no trial at all and charges today, so in those
                    last two days the line was untrue: it shows only while the date really carries over
                    (trialCarries, from the loader), and otherwise they are told it bills today. */}
                <div className="wd-trial">
                  {d.trialAvailable
                    ? <>{t("7-day free trial ({tokens} tokens to play) · then {price}", { tokens: Math.min(tier.tokens, TRIAL_TOKEN_CAP).toLocaleString("en-US"), price: annual ? `$${tier.yearly.toLocaleString("en-US")}/yr` : `$${tier.price}/mo` })}</>
                    : d.trialCarries
                      ? <>{t("Keeps your current trial end date · then {price}", { price: annual ? `$${tier.yearly.toLocaleString("en-US")}/yr` : `$${tier.price}/mo` })}</>
                      : <>{t("{price}, billed today · your free trial is already used", { price: annual ? `$${tier.yearly.toLocaleString("en-US")}/yr` : `$${tier.price}/mo` })}</>}
                </div>
              </>
            )}
          </div>
          );
        })}
      </div>

      {/* Creator is now INCLUDED FREE on every marketing plan (see the feature
          lists above). This card is the STANDALONE path — the creative tools on
          their own, for people who want no marketing plan. Drawn as "included ✓"
          only for the standalone Creator plan itself, where its Cancel lives: a
          marketing subscriber was told Creator is theirs a third time here (their
          plan's bullet, the first door, the nav already say it). */}
      {d.billingOn && (d.tier === "CREATOR" ? (
        <div className="wb-card wd-solo">
          <span className="wd-solo-emoji" aria-hidden="true"><Ico n="palette" size={28} /></span>
          <div className="wd-solo-txt">
            <b>{t("Creator section — included with your plan")} ✓</b>
            <p>{t("Make AI images, edit your photos and generate music with Helpurr.")}</p>
          </div>
          {/* Creator and the Ad Maker share /web/studio; the shell's mode says which one opens. Without
              setting it, "Open Creator" opened the Ad Maker unless Creator was the last one used — the
              nav tabs and the hero door above set it the same way. */}
          <Link to="/web/studio" className="wb-btn ghost wd-solo-cta" onClick={() => setMode("casual")}>{t("Open Creator")} →</Link>
          {/* A subscriber on the STANDALONE Creator plan had no way to cancel anywhere in the app. The
              cancel / keep-my-plan controls are drawn only inside the marketing-tier card that is the
              current plan, and Creator is never one of those cards — it is this one. Same controls, same
              words, same two intents: "Cancel anytime" has to be true on this plan too. */}
          {d.tier === "CREATOR" && d.billingOn && (
            <div style={{ flex: "1 1 100%" }}>
              {d.cancelPending ? (
                <>
                  <p className="wb-note" style={{ marginTop: 8 }}>
                    {t("Cancelled — this plan won't renew. You keep every generator and every token until the period you've paid for ends.")}
                  </p>
                  <Form method="post">
                    <input type="hidden" name="intent" value="resumePlan" />
                    <button className="wb-btn" disabled={busy}>{t("Keep my plan")}</button>
                  </Form>
                </>
              ) : (
                <Form
                  method="post"
                  onSubmit={(e) => {
                    if (!confirm(t("Cancel your plan? It stays active — with all your tokens — until the end of the period you've already paid for, then stops renewing."))) e.preventDefault();
                  }}
                >
                  <input type="hidden" name="intent" value="cancelPlan" />
                  <button className="wb-btn ghost" disabled={busy}>{t("Cancel plan")}</button>
                </Form>
              )}
              <Form method="post" style={{ marginTop: 8 }}>
                <input type="hidden" name="intent" value="billingPortal" />
                <button className="wb-btn ghost" disabled={busy}>{t("Manage billing — card & invoices")}</button>
              </Form>
            </div>
          )}
        </div>
      ) : !d.tier ? (
        <div className="wb-card wd-solo">
          <span className="wd-solo-emoji" aria-hidden="true"><Ico n="palette" size={28} /></span>
          <div className="wd-solo-txt">
            <b>{t("Just want the creative tools?")}</b>
            <p>{t("Skip the social plans — get Creator on its own: AI images, photo editing & music with Helpurr.")} <b>${CREATOR_PRICE}{t("/mo")}</b>{t(", no social plan needed.")}</p>
          </div>
          <Form method="post" className="wd-solo-cta">
            <input type="hidden" name="intent" value="subscribe" />
            <input type="hidden" name="tier" value="CREATOR" />
            <button className="wb-btn" disabled={busy || !d.billingOn}>{t("Get Creator — ${price}/mo", { price: CREATOR_PRICE })}</button>
          </Form>
        </div>
      ) : null)}

      {/* One balance, one currency — the concept in a single quiet line; the
          actual costs live on each Make button now, not in a standalone grid. */}
      <p className="wb-note" style={{ margin: "0 0 26px" }}>
        {t("Your plan unlocks which generators you can use; tokens meter how much you make — every Make button shows its cost.")}
      </p>

      {/* This sent a trialist who wants to pay to start the plan "from the Studio". No tab is called that,
          and the only button that did it sits in the maker and is drawn after a spend has already failed
          on the trial cap — so there was nothing to tap. The button is here now (endTrial in the action).
          It charges the card today, so it asks first, in the sentence the maker's own button sits under. */}
      {d.tier && d.trialing && (
        <div className="wb-note" style={{ marginBottom: 22 }}>
          <b>{t("Top-ups unlock when your trial converts.")}</b> {t("Extra tokens can't be spent during the trial, so we don't sell them yet — start your plan whenever you're ready and your full balance opens up.")}
          <Form
            method="post"
            style={{ marginTop: 10 }}
            onSubmit={(e) => {
              if (!confirm(t("Start your plan now and your full monthly allowance unlocks immediately — your card is charged today instead of on day 7."))) e.preventDefault();
            }}
          >
            <input type="hidden" name="intent" value="endTrial" />
            <button className="wb-btn" disabled={busy || !d.billingOn}>{t("Start my plan now")}</button>
          </Form>
        </div>
      )}

      {/* ── Top-ups ────────────────────────────────────────────────────── */}
      {/* Not during a trial: purchased tokens sit in a bucket the trial does
          not let anyone spend, so offering the shop here sells something that
          cannot be used and does not even show up in the balance. The action
          refuses it too — this only stops us asking. */}
      {d.tier && !d.trialing && (
        <>
          <div className="wb-price-name" role="heading" aria-level={2} style={{ marginBottom: 10 }}>{t("Top up tokens")}</div>
          <div className="wb-grid">
            {d.packs.map((p) => (
              <div className={`wb-card wd-plancard${p.best ? " hot" : ""}`} key={p.tokens}>
                {p.best && <div className="wd-ribbon gold">{t("Best value")}</div>}
                <div className="wb-price-name">+{p.tokens.toLocaleString("en-US")} {t("tokens")}</div>
                <p className="wb-note" style={{ margin: "6px 0 4px" }}>{PACK_FRAMING[p.tokens] ? t(PACK_FRAMING[p.tokens]) : t("Extra fuel for anything your plan unlocks.")}</p>
                <div className="wb-note" style={{ margin: "0 0 12px" }}>{t("One-time · they never expire")}</div>
                <Form method="post">
                  <input type="hidden" name="intent" value="pack" />
                  <input type="hidden" name="tokens" value={p.tokens} />
                  <button className="wb-btn gold" disabled={busy || !d.billingOn}>{t("Buy for ${price}", { price: p.price })}</button>
                </Form>
              </div>
            ))}
          </div>
        </>
      )}

      </div>

      {/* ── Referral ───────────────────────────────────────────────────── */}
      {d.referral && (
        <div className="wd-refer">
          {/* Sharing pays only once this store is itself on a plan. */}
          {d.referral.canEarn && (
            <div className="wdr-main">
              <b>{t("Refer a friend — you both get {reward}", { reward: d.referral.reward })} <Ico n="coin" /></b>
              <span>{t("Share your code; tokens land in both wallets when they start a paid plan.")}</span>
              <div className="wdr-act">
                <span className="wdr-code">{d.referral.code}</span>
                <button type="button" className="wb-btn" onClick={copyReferral}>{refCopied ? t("Copied ✓") : t("Copy invite")}</button>
              </div>
            </div>
          )}
          {/* Entering one is for a store that has NOT started a plan yet —
              the same condition applyReferralCode enforces. */}
          {!d.referral.canEarn && !d.referral.referredBy && !referralApplied && (
            <div className="wdr-enter">
              <label className="wb-lbl" htmlFor="wd-refcode" style={{ margin: "0 0 6px" }}>{t("Got a code from someone?")}</label>
              <div className="wdr-row">
                <input id="wd-refcode" className="wb-in" value={refInput} maxLength={12} placeholder={t("ENTER CODE")} onChange={(e) => setRefInput(e.target.value.toUpperCase())} />
                <button
                  type="button"
                  className="wb-btn ghost"
                  disabled={busy || refInput.trim().length < 5}
                  onClick={() => submit({ intent: "applyReferral", code: refInput.trim() }, { method: "post" })}
                >{t("Apply")}</button>
              </div>
            </div>
          )}
          {d.referral.referredBy && (
            <div className="wdr-enter"><div className="wb-note">{t("You joined with a referral — enjoy your bonus tokens.")}</div></div>
          )}
        </div>
      )}
      {/* (no "Ready to create? Start creating →" line to end on: the hero's Ask box and doors and the dock's own
          buttons already say it, and it was the third way to the same maker on one page) */}
    </div>
  );
}

/* Route-local dashboard styles — GStyle palette (paper #F4F1E6, card #FDFCF7,
 * ink #14201A, green #12A85E, gold #B08526/#E7C879). */
/** How many tiles the front door has — the phone carousel's loop length and its "2/6" chip read it. */
const TILES = 6;

/** Brand voice, once saved, is a finished step: the readout chips above say what it is, and the whole filled
 *  form under them (every value a second time, and a live button) read like something still to do — ~450px of a
 *  phone page on every visit. Done → the same form behind one "Update brand voice" button, which hides while it
 *  is open so the form's own button is the only one. Not done → the form, open, exactly as before.
 *  (The button that opens it hides, so focus moves to the opened form rather than falling to the page — the form
 *  itself, not its first field, so a phone does not pop its keyboard.) */
function VoiceFold({ done, label, foldRef, children }: { done: boolean; label: string; foldRef: Ref<HTMLDetailsElement>; children: ReactNode }) {
  if (!done) return <>{children}</>;
  return (
    <details className="wd-voice-edit" ref={foldRef} tabIndex={-1} onToggle={(e) => { if (e.currentTarget.open) e.currentTarget.focus({ preventScroll: true }); }}>
      <summary className="wb-btn ghost">{label}</summary>
      {children}
    </details>
  );
}

/* (`v` is the still's cache version and `cv` the clip's: both files are served "immutable" for a year, so a
   picture that is replaced must change its number — here, on its section's own header, and in the sign-in
   lobby's wall (AuthLobby), which shows the same files at the same addresses.) */
function PathImg({ img, v, cv = 5, eyebrow, title, sub, cue, idx, onClick }: { img: string; v: number; cv?: number; eyebrow: string; title: string; sub: string; cue: string; idx: number; onClick: () => void }) {
  const play = (e: { currentTarget: HTMLElement }) => {
    try { if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return; } catch { /* ignore */ }
    const el = e.currentTarget.querySelector("video");
    if (el) el.play().catch(() => { /* autoplay may be blocked; fine */ });
  };
  const stop = (e: { currentTarget: HTMLElement }) => {
    const el = e.currentTarget.querySelector("video");
    if (el) el.pause();
  };
  return (
    <button type="button" className="wd-path wd-path-img" onClick={onClick} onMouseEnter={play} onMouseLeave={stop} onFocus={play} onBlur={stop}>
      <span className="wd-path-count" aria-hidden="true">{idx}/{TILES}</span>
      <span className="wd-path-hero" style={{ backgroundImage: `url(/landing/${img}-hero.jpg?v=${v})` }} aria-hidden="true">
        <video className="wd-path-vid" muted loop playsInline preload="none" poster={`/landing/${img}-hero.jpg?v=${v}`} aria-hidden="true">
          <source src={`/landing/${img}-hero.mp4?v=${cv}`} type="video/mp4" />
        </video>
      </span>
      <span className="wd-path-body">
        <span className="wd-path-eyebrow">{eyebrow}</span>
        <b>{title}</b>
        <i>{sub}</i>
        <span className="wd-path-cue">{cue} <Ico n="arrow" size={15} /></span>
      </span>
    </button>
  );
}

const DASH_CSS = `
/* Helpurr landing hero — the Google-style front door at the top of the home. */
.wd-hero{display:flex;flex-direction:column;align-items:center;text-align:center;
  background:radial-gradient(130% 90% at 50% 0,#FEFDF9,#F1EEE3 80%);border:1px solid var(--line2,#D7DCCB);
  border-radius:24px;padding:clamp(22px,4vw,40px) clamp(16px,5%,40px) clamp(20px,3vw,30px);margin:0 0 14px;
  box-shadow:0 6px 22px rgba(12,122,70,.08);}
.wd-hero-crest{width:72px;height:72px;display:grid;place-items:center;filter:drop-shadow(0 6px 13px rgba(12,122,70,.22));}
.wd-hero-word{font-family:Poppins,sans-serif;font-weight:800;font-size:clamp(28px,5.5vw,42px);color:var(--ink);margin:6px 0 2px;letter-spacing:-.01em;line-height:1;}
.wd-hero-word b{color:var(--gold);font-weight:800;}
.wd-hero-sub{font-size:14.5px;color:var(--ink2);margin:0 0 18px;}
/* A phone's header already shows the EasyMode logo, so the wordmark said it twice, one above the other. On a phone
   it stays the page's h1 for a screen reader and is not drawn; Helpurr's greeting sits under the crest instead. */
@media(max-width:680px){.wd-hero-word{position:absolute;width:1px;height:1px;margin:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap;}.wd-hero-sub{margin-top:8px;}}
.wd-hero-ask{display:flex;align-items:center;gap:8px;width:min(620px,100%);background:var(--card);
  border:1.5px solid var(--line2,#D7DCCB);border-radius:999px;padding:7px 8px 7px 16px;
  box-shadow:0 8px 26px rgba(12,122,70,.1),0 2px 6px rgba(20,32,26,.05);transition:border-color .14s,box-shadow .14s;}
.wd-hero-ask:focus-within{border-color:var(--green);box-shadow:0 10px 30px rgba(12,122,70,.18);}
.wd-hero-spark{flex:0 0 auto;display:grid;place-items:center;color:var(--gold,#B08526);}
.wd-hero-ask input{flex:1;border:0;background:none;outline:none;font:inherit;font-size:16px;color:var(--ink);min-width:0;}
/* (The hint was "Ask Helpurr anything — or tell it what to make…", cut to "…— or te" in a phone's ~217px box; the
   chips under it say the "what to make" half. #97a19a on the card was 2.6:1 — this is 4.6:1.) */
.wd-hero-ask input::placeholder{color:#6B766F;}
.wd-hero-send{flex:0 0 auto;width:44px;height:44px;border-radius:50%;border:0;cursor:pointer;color:#fff;display:grid;place-items:center;
  background:linear-gradient(135deg,var(--green2,#12A85E) 40%,var(--green));box-shadow:0 3px 10px rgba(12,122,70,.3);transition:filter .12s,transform .12s;}
.wd-hero-send:hover{filter:brightness(1.07);transform:translateY(-1px);}
.wd-hero-chips{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-top:14px;}
.wd-hero-chips button{border:1px solid var(--line2,#D7DCCB);background:var(--card);color:var(--ink2);font:inherit;font-weight:700;font-size:12.5px;cursor:pointer;padding:7px 14px;border-radius:999px;transition:border-color .14s,color .14s;}
.wd-hero-chips button:hover{border-color:var(--green);color:var(--ink);}
/* "DON'T KNOW" (an operator's, behind DONT_KNOW): one gold pill under the ask bar — a light runs across it now and then */
.wd-dk{position:relative;overflow:hidden;display:inline-flex;align-items:center;gap:8px;min-height:44px;margin-top:12px;padding:0 18px 0 14px;border-radius:999px;text-decoration:none;font-weight:700;font-size:13.5px;color:#14201A;background:linear-gradient(180deg,#F3D98C,#E7C879);box-shadow:inset 0 -2px 0 rgba(20,32,26,.12),0 8px 20px -10px rgba(176,133,38,.85);}
.wd-dk::after{content:"";position:absolute;inset:0;background:linear-gradient(100deg,transparent 30%,rgba(255,255,255,.55) 48%,transparent 66%);translate:-120% 0;animation:wdDkSheen 7s ease-in-out 1.2s infinite;pointer-events:none;}
.wd-dk-spark{color:#7E5E13;font-size:14px;}
.wd-dk-go{font-size:18px;line-height:1;margin-top:-2px;}
.wd-dk:hover{filter:brightness(1.05);}
@keyframes wdDkSheen{0%,70%{translate:-120% 0}100%{translate:120% 0}}
@media(prefers-reduced-motion:reduce){.wd-dk::after{animation:none;display:none;}}
.wd-hero-paths{width:min(900px,100%);margin-top:22px;}
.wd-hero-paths-h{display:block;font-weight:800;font-size:11.5px;letter-spacing:.05em;text-transform:uppercase;color:var(--ink2);margin-bottom:9px;}
/* Six doors, three across — every one the same size, none hidden. (The grid was built for five: two wide
   and three narrow, with everything after the fifth switched off — so the sixth tile, Auto-post, was in
   the page and invisible.) Only the first set shows here; the other two are the phone carousel's clones. */
.wd-hero-cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;}
.wd-hero-cards>:nth-child(n+7){display:none;}
.wd-path{display:flex;align-items:center;gap:9px;min-width:0;text-align:left;cursor:pointer;
  background:var(--card);border:1px solid var(--line2,#D7DCCB);border-radius:15px;padding:11px 12px;transition:border-color .14s,transform .12s,box-shadow .14s;}
.wd-path:hover{border-color:var(--green);transform:translateY(-2px);box-shadow:0 8px 18px rgba(12,122,70,.12);}
.wd-path-ic{flex:0 0 auto;width:34px;height:34px;display:grid;place-items:center;border-radius:10px;color:var(--green,#0C7A46);background:linear-gradient(140deg,rgba(18,168,94,.14),rgba(176,133,38,.14));}
.wd-path-tx{display:flex;flex-direction:column;gap:1px;min-width:0;}
.wd-path-tx b{font-weight:800;font-size:13px;color:var(--ink);}
.wd-path-tx i{font-style:normal;font-size:11px;color:var(--ink2);overflow:hidden;text-overflow:ellipsis;}
/* Image-rich mode cards — the gorgeous Creator/Social art from the old mode gate,
   pulled into the hero so it's one flowing lander instead of a splash + a hero. */
.wd-path-img{flex-direction:column;align-items:stretch;gap:0;padding:0;overflow:hidden;}
.wd-path-hero{display:block;height:112px;background-size:cover;background-position:center;border-bottom:1px solid var(--line2,#D7DCCB);transition:transform .25s ease;}
.wd-path-img:hover .wd-path-hero{transform:scale(1.04);}
.wd-path-img{overflow:hidden;}
.wd-path-body{display:flex;flex-direction:column;gap:3px;padding:13px 15px 14px;min-width:0;}
/* (11.5px, the smallest label on the page: at 10px "FREE ROAM" was the hardest word to read on a phone) */
.wd-path-eyebrow{font-weight:800;font-size:11.5px;letter-spacing:.07em;text-transform:uppercase;color:var(--green);margin-bottom:1px;}
/* Creator card keeps its gold identity (its art is warm/gold); --gold-deep passes
   AA at this size where --gold would not. Social stays green. */
.wd-hero-cards>:nth-child(6n+1) .wd-path-eyebrow{color:var(--gold-deep,#7E5E13);}
.wd-path-body b{font-weight:800;font-size:16px;line-height:1.2;color:var(--ink);font-family:Poppins,sans-serif;}
.wd-path-body i{font-style:normal;font-size:12.5px;color:var(--ink2);line-height:1.4;}
.wd-path-cost{font-size:11.5px;font-weight:700;color:var(--ink);margin-top:2px;}
.wd-path-img:first-child .wd-path-cost{color:var(--gold-deep,#7E5E13);}
/* Subtle cue that these cards FLIP the app's mode — shows "Current mode" with a
   dot when already active, or a "Switch to …" hint (with a swap glyph) otherwise. */
.wd-path-cue{display:inline-flex;align-items:center;gap:6px;margin-top:9px;font-weight:800;font-size:12px;letter-spacing:.01em;color:var(--green);}
.wd-path-cue svg{transition:transform .15s ease;}
.wd-path:hover .wd-path-cue svg{transform:translateX(3px);}
.wd-path-img:first-child .wd-path-cue{color:var(--gold-deep,#7E5E13);}
.wd-path-dot{width:7px;height:7px;border-radius:50%;background:currentColor;box-shadow:0 0 0 3px rgba(18,168,94,.16);}
.wd-path-img:first-child .wd-path-dot{box-shadow:0 0 0 3px rgba(176,133,38,.16);}
.wd-path-studio{width:100%;margin-top:10px;}
.wd-plan-line{text-align:center;margin:0 0 20px;}
/* All five studios as full-bleed image cards — 2 primary on top, 3 below — so
   Movie Maker / Presenters / Archive read as rich as Create / Ad Maker. */
.wd-hero-paths-trio{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:10px;}
/* Alive on hover — the hero photo becomes a looping video, with a slight zoom
   and a lift. preload=none so clips load only on hover. */
.wd-path-img{position:relative;}
.wd-path-img .wd-path-hero{position:relative;}
/* Position chip (e.g. "2/6") — only shown on the front card of the mobile carousel. */
.wd-path-count{display:none;position:absolute;top:10px;left:10px;z-index:4;padding:3px 9px;border-radius:999px;background:rgba(20,32,26,.62);color:#fff;font-size:12px;font-weight:700;line-height:1;letter-spacing:.02em;align-items:center;font-variant-numeric:tabular-nums;backdrop-filter:blur(4px);-webkit-backdrop-filter:blur(4px);pointer-events:none;}
.wd-path-vid{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .35s ease;pointer-events:none;}
.wd-path-img:hover .wd-path-vid,.wd-path-img:focus-visible .wd-path-vid{opacity:1;}
.wd-path-img:hover,.wd-path-img:focus-visible{transform:translateY(-5px);border-color:var(--green);box-shadow:0 16px 34px rgba(12,122,70,.18);}
@media(prefers-reduced-motion:reduce){.wd-path-vid{transition:none;}.wd-path-img:hover{transform:none;}}
/* Mobile = floating swipe-loop deck: side cards sit smaller and tuck UNDER the
   front card (negative margins + z-index), the front card pops and auto-plays its
   clip, and a position chip shows which of the six you're on. */
@media(max-width:680px){.wd-hero-cards{display:flex;grid-template-columns:none;overflow-x:auto;scroll-snap-type:x mandatory;overscroll-behavior-x:contain;gap:0;padding:16px 0 32px;-webkit-overflow-scrolling:touch;scrollbar-width:none;}.wd-hero-cards::-webkit-scrollbar{display:none;}.wd-hero-cards>*{display:block!important;flex:0 0 80%;scroll-snap-align:center;grid-column:auto!important;margin:0 -8%;transform:scale(.82);opacity:.78;z-index:1;transition:transform .35s ease,opacity .35s ease,box-shadow .35s ease;box-shadow:0 4px 14px rgba(20,32,26,.07);}.wd-hero-cards>.is-float{transform:scale(1.06);opacity:1;z-index:3;box-shadow:0 3px 8px rgba(20,32,26,.05),0 16px 34px rgba(20,32,26,.13);}.wd-hero-cards>.is-float .wd-path-vid{opacity:1;}.wd-hero-cards>.is-float .wd-path-count{display:inline-flex;}.wd-path-tx i,.wd-path-body i{white-space:normal;}.wd-hero-chips button{min-height:44px;display:inline-flex;align-items:center;}}
@media(max-width:680px) and (prefers-reduced-motion:reduce){.wd-hero-cards{gap:12px;}.wd-hero-cards>*{margin:0;transform:none;opacity:1;transition:none;z-index:auto;}.wd-hero-cards>.is-float{transform:none;}.wd-hero-cards>.is-float .wd-path-vid{opacity:0;}}
/* launch tracker */
.wd-launch{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:18px 20px;margin:0 0 22px;box-shadow:0 2px 8px rgba(20,32,26,.05);}
.wdl-top{display:flex;align-items:center;justify-content:space-between;gap:10px;}
.wdl-title{font-family:Poppins,sans-serif;font-weight:800;font-size:15px;color:var(--ink);}
.wdl-title span{margin-left:8px;font-size:12px;color:var(--ink2);font-weight:700;}
.wdl-x{border:0;background:none;cursor:pointer;color:var(--ink2);font-size:14px;padding:4px;}
.wdl-x:hover{color:var(--ink)}
.wdl-bar{height:7px;border-radius:99px;background:#EAE6D8;margin:10px 0 14px;overflow:hidden;}
.wdl-bar i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#12A85E,#E7C879);transition:width .4s ease;}
.wdl-steps{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:8px;}
.wdl-step{display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:13px;border:1px solid var(--line);background:#fff;
  text-decoration:none;color:var(--ink);text-align:left;font:inherit;cursor:default;}
.wdl-step.next{border-color:rgba(18,168,94,.55);box-shadow:0 0 0 1px rgba(18,168,94,.25);cursor:pointer;}
.wdl-step.next:hover{background:#F6FBF7;}
.wdl-step.done{opacity:.62;}
.wdl-tick{flex:0 0 auto;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;border:1.5px solid var(--line);
  font-size:12px;font-weight:900;color:#fff;background:#fff;}
.wdl-tick.on{background:var(--green2);border-color:var(--green2);}
.wdl-lab{display:flex;flex-direction:column;min-width:0;}
.wdl-lab b{font-size:12.5px;font-weight:700;color:var(--ink);}
.wdl-lab em{font-style:normal;font-size:11px;color:var(--ink2);}
.wdl-go{margin-left:auto;flex:0 0 auto;font-family:Poppins,sans-serif;font-weight:800;font-size:12px;color:var(--green);white-space:nowrap;}
/* this-week block */
.wd-week{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:18px 20px;margin:0 0 22px;box-shadow:0 2px 8px rgba(20,32,26,.05);}
.wdw-big{font-family:Poppins,sans-serif;font-weight:700;font-size:16px;color:var(--ink);}
.wdw-big b{color:var(--green);}
/* the week's number lands like a score — once, as the page opens */
.wdw-big b{display:inline-block;animation:wdPop .55s cubic-bezier(.2,1.5,.4,1) .25s both;}
@keyframes wdPop{from{transform:scale(.4);opacity:0}to{transform:none;opacity:1}}
@media(prefers-reduced-motion:reduce){.wdw-big b{animation:none;}}
.wdw-review{display:inline-flex;align-items:center;gap:8px;margin-top:12px;font-weight:700;font-size:13px;color:var(--green);text-decoration:none;}
.wdw-review:hover{text-decoration:underline}
.wdw-review .rv-n{display:inline-grid;place-items:center;min-width:22px;height:22px;padding:0 6px;border-radius:999px;background:var(--green);color:#fff;font-size:12px;font-weight:800;}
/* results tiles */
.wd-wins{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:16px 20px;margin:0 0 22px;box-shadow:0 2px 8px rgba(20,32,26,.05);}
.wdw-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:10px;}
.wdw-tile{background:#fff;border:1px solid var(--line);border-radius:13px;padding:12px;text-align:center;}
.wdw-tile b{display:block;font-family:Poppins,sans-serif;font-weight:800;font-size:20px;color:var(--green);}
.wdw-tile span{font-size:11px;color:var(--ink2);font-weight:600;letter-spacing:.03em;text-transform:uppercase;}
/* next-move card */
.wd-next{display:block;background:linear-gradient(165deg,#FDFCF7,#F3F8F1);border:1px solid rgba(18,168,94,.4);border-radius:18px;
  padding:16px 20px;margin:0 0 22px;text-decoration:none;color:var(--ink);box-shadow:0 2px 10px rgba(12,122,70,.08);transition:transform .12s,box-shadow .12s;}
.wd-next:hover{transform:translateY(-2px);box-shadow:0 10px 26px rgba(12,122,70,.14);}
.wdn-tag{display:inline-block;font-family:Poppins,sans-serif;font-weight:800;font-size:11.5px;letter-spacing:.08em;text-transform:uppercase;
  color:var(--gold-deep);background:rgba(231,200,121,.28);border:1px solid rgba(176,133,38,.3);border-radius:999px;padding:3px 10px;}
.wdn-row{display:flex;align-items:center;gap:14px;margin:10px 0;}
.wdn-kind{flex:0 0 auto;width:48px;height:48px;border-radius:14px;display:grid;place-items:center;font-size:24px;background:#fff;border:1px solid var(--line);}
.wdn-body b{display:block;font-family:Poppins,sans-serif;font-weight:800;font-size:15px;color:var(--ink);}
.wdn-body p{margin:3px 0 0;font-size:12.5px;color:var(--ink2);line-height:1.45;}
.wdn-cta{font-family:Poppins,sans-serif;font-weight:800;font-size:13px;color:var(--green);}
/* plans: toggle, ribbon, tagline, trial line */
.wd-plansfold{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;min-height:48px;margin:0 0 12px;padding:0 16px;border-radius:14px;border:1px solid var(--line,#E1DECD);background:#fff;font:700 14px Poppins,system-ui,sans-serif;color:var(--ink,#14201A);cursor:pointer}.wd-plansfold:hover{border-color:#9CCBB1}
.wd-toggle{display:inline-flex;gap:4px;background:#fff;border:1px solid var(--line);border-radius:999px;padding:4px;margin:0 0 16px;}
.wd-toggle button{border:0;background:none;cursor:pointer;font-family:Poppins,sans-serif;font-weight:700;font-size:13px;color:var(--ink2);
  padding:7px 16px;border-radius:999px;}
.wd-toggle button.on{background:linear-gradient(165deg,#12A85E,#0B6B3E);color:#fff;box-shadow:0 2px 8px rgba(12,122,70,.25);}
.wd-toggle button span{font-size:11.5px;font-weight:800;color:#E7C879;margin-left:5px;}
/* gold-deep: --gold on white was 3.4:1 for this small bold note, gold-deep is 6.0:1 */
.wd-toggle button:not(.on) span{color:var(--gold-deep,#7E5E13);}
.wd-plancard{position:relative;}
.wd-plancard.hot{border-color:rgba(18,168,94,.5);box-shadow:0 6px 18px rgba(12,122,70,.12);}
.wd-ribbon{position:absolute;top:-11px;left:50%;transform:translateX(-50%);white-space:nowrap;font-family:Poppins,sans-serif;
  font-weight:800;font-size:11.5px;letter-spacing:.06em;text-transform:uppercase;color:#fff;padding:4px 14px;border-radius:999px;
  background:linear-gradient(165deg,#0C7A46,#0A5C35);box-shadow:0 3px 8px rgba(12,122,70,.3);}
/* ("Most popular": white on the brand green is 5.4:1 and 8.1:1 at the deep end — from #12A85E it was 3.1:1. The gold
   "Best value" below keeps its colours: it matches the gold "Buy for $…" button under it, which the shell styles.) */
.wd-ribbon.gold{background:linear-gradient(165deg,#C98F12,#8a6207);box-shadow:0 3px 8px rgba(176,133,38,.35);}
.wd-tagline{font-size:12.5px;color:var(--ink2);line-height:1.45;margin:4px 0 2px;}
.wd-trial{margin-top:8px;font-size:11.5px;color:var(--ink2);}
/* Standalone Creator card (no marketing plan) + "active" quick-open. */
.wd-solo{display:flex;align-items:center;gap:16px;flex-wrap:wrap;margin:0 0 24px;background:linear-gradient(135deg,#F0FAF4,#FBFAF2);}
.wd-solo-emoji{font-size:30px;line-height:1;flex:0 0 auto;filter:drop-shadow(0 1px 1px rgba(20,32,26,.15));}
.wd-solo-txt{flex:1 1 240px;min-width:0;}
.wd-solo-txt b{font-family:Poppins,sans-serif;font-size:16px;color:var(--ink);}
.wd-solo-txt p{margin:3px 0 0;font-size:13px;color:var(--ink2);}
.wd-solo-cta{flex:0 0 auto;}
@media(max-width:620px){.wd-solo-cta{flex:1 1 100%;}.wd-solo-cta .wb-btn{width:100%;}}
/* token-cost legend */
.wd-legend{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:18px 20px;margin:0 0 26px;box-shadow:0 2px 8px rgba(20,32,26,.05);}
.wdg-h{font-family:Poppins,sans-serif;font-weight:800;font-size:15px;color:var(--ink);margin-bottom:10px;}
.wdg-row{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:10px;}
.wdg-item{flex:1;min-width:110px;display:flex;align-items:baseline;gap:7px;background:#fff;border:1px solid var(--line);border-radius:12px;padding:9px 13px;}
.wdg-item b{font-family:Poppins,sans-serif;font-weight:800;font-size:17px;color:var(--gold-deep);}
.wdg-item span{font-size:12px;color:var(--ink2);font-weight:600;}
.wdg-note{font-size:12px;color:var(--ink2);line-height:1.5;}
/* referral */
.wd-refer{display:flex;gap:20px;flex-wrap:wrap;align-items:flex-start;background:var(--card);border:1px solid var(--line);
  border-radius:18px;padding:18px 20px;margin:26px 0 0;box-shadow:0 2px 8px rgba(20,32,26,.05);}
.wdr-main{flex:1 1 300px;}
.wdr-main b{display:block;font-family:Poppins,sans-serif;font-weight:800;font-size:15px;color:var(--ink);}
.wdr-main span{display:block;font-size:12.5px;color:var(--ink2);margin:4px 0 12px;}
.wdr-act{display:flex;align-items:center;gap:10px;flex-wrap:wrap;}
.wdr-code{font-family:Poppins,sans-serif;font-weight:800;font-size:17px;letter-spacing:.14em;color:var(--gold-deep);
  background:rgba(231,200,121,.24);border:1.5px dashed rgba(176,133,38,.5);border-radius:12px;padding:8px 16px;}
.wdr-enter{flex:1 1 240px;}
.wdr-row{display:flex;gap:8px;}
.wdr-row input{flex:1;letter-spacing:.12em;font-weight:700;text-transform:uppercase;}
/* brand "about" live char counter — sits flush-right under the textarea */
.wb-count{text-align:right;font-size:11px;color:var(--ink2);margin:4px 2px 0;font-variant-numeric:tabular-nums;}
/* "(required)" marker on the one brand field the server insists on */
.wb-req{font-weight:700;font-size:11px;color:var(--green);letter-spacing:.01em;}
/* brand voice readout */
.wd-voice{margin:12px 0 2px;}
.wdv-quote{font-family:Poppins,sans-serif;font-weight:700;font-size:15px;color:var(--ink);margin-bottom:8px;}
.wd-kitlink{display:inline-flex;align-items:center;gap:6px;margin:10px 0 2px;min-height:44px;padding:6px 14px;border-radius:999px;background:#EAF6EF;border:1px solid #BFE2CD;color:var(--green,#0C7A46);font:700 13px/1.2 Poppins,sans-serif;text-decoration:none;}
.wd-kitlink:hover{background:#DDF0E5;}
.wdv-chips{display:flex;gap:8px;flex-wrap:wrap;}
.wdv-chip{font-size:12px;color:var(--ink2);background:#fff;border:1px solid var(--line);border-radius:999px;padding:5px 12px;font-weight:600;
  max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.wdv-chip.tone{color:#0A3D26;background:#EAF6EF;border-color:#BFE2CD;max-width:min(260px,100%);}
/* the saved voice's form, folded behind one button (VoiceFold) */
.wd-voice-edit>summary{list-style:none;margin-top:14px;}
.wd-voice-edit>summary::-webkit-details-marker{display:none;}
.wd-voice-edit[open]>summary{display:none;}
/* Action-feedback toast — fixed top-center so confirmation/errors from any
   control on the page are seen, not stranded at the body top. Reuses the
   .wb-ok/.wb-err colours; this only repositions + adds the dismiss ✕. */
.wd-toast{position:fixed;top:calc(14px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);z-index:400;margin:0;width:max-content;max-width:min(520px,calc(100vw - 24px));display:flex;align-items:center;gap:10px;box-shadow:0 14px 36px rgba(20,32,26,.2);animation:wdToastIn .22s ease both}
@keyframes wdToastIn{from{opacity:0;transform:translate(-50%,-10px)}to{opacity:1;transform:translate(-50%,0)}}
.wd-toast>span{flex:1 1 auto}
/* 44px, the floor every other tap target here keeps: this ✕ is the ONLY way to close an error toast (errors
   stay until dismissed) and it was a 32px box. The negative margin lets the bigger box sit in the toast's
   own padding, so the toast is no taller than it was. */
.wd-toast-x{flex:0 0 auto;border:0;background:none;cursor:pointer;color:inherit;opacity:.55;font-size:13px;line-height:1;padding:0;min-width:44px;min-height:44px;margin-block:-6px;margin-inline-end:-6px;display:grid;place-items:center;border-radius:8px}
.wd-toast-x:hover{opacity:1}
@media(prefers-reduced-motion:reduce){.wd-toast{animation:none}}
/* ── 44px tap-target floor (mobile touch) ── */
.wdw-review{min-height:44px}
@media(max-width:620px){
  .wdl-x{min-width:44px;min-height:44px;display:grid;place-items:center;padding:0}
  .wd-toggle button{min-height:44px}
}
.wd-plan-line{max-width:none;margin-inline:auto}

@media(max-width:680px){.wd-hero-sub{margin-top:14px;font-size:15.5px}}
`;
