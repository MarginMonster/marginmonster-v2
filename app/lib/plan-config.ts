// Single source of truth for pricing, quotas, capabilities, and credits.
//
// THE TWO-CURRENCY RULE (do not break):
//   TIER  controls WHICH generators are unlocked (capabilities below).
//   TOKENS control HOW MUCH the merchant can generate.
//   Tokens must NEVER unlock a generator the tier doesn't include — a Starter
//   store with 10,000 purchased tokens still cannot generate video. Enforced
//   server-side in lib/capabilities.server.ts at every generation entry point.
//
// The ladder is strictly cumulative — each tier contains everything below it.

// STARTER/STUDIO/ANTHEM are the cumulative MARKETING ladder. CREATOR is a
// SEPARATE SECTION plan ($6.99) — not part of that ladder (it unlocks the
// casual/personal Creator section, not marketing generators). It's a PlanKey so
// the type system tracks it everywhere, but it's filtered out of the marketing
// plan ladder (see MARKETING_TIERS) and ranks 0 for marketing min-tier checks.
export type PlanKey = "STARTER" | "STUDIO" | "ANTHEM" | "CREATOR";

/** The flat monthly price of the Creator entitlement — sold standalone (the
 *  CREATOR tier) or as a +add-on on any marketing plan. Legend includes it. */
export const CREATOR_PRICE = 6.99;

// Pre-2026 ladder keys that may still exist on live Plan rows. They keep
// working forever: gating resolves them to the closest new tier.
export type LegacyPlanKey = "GROWTH" | "PRO" | "SCALE";
export const LEGACY_TIER_MAP: Record<LegacyPlanKey, PlanKey> = {
  GROWTH: "STARTER", // had images/blogs, no video
  PRO: "STUDIO", //     had video
  SCALE: "ANTHEM", //   had everything
};

export interface PlanTier {
  key: PlanKey;
  name: string;
  price: number; // USD / month
  tagline: string;
  highlight?: boolean; // renders the "Most popular" ribbon
  monthlyTokens: number; // included token allowance per billing period
  blogQuota: number; // legacy positioning fields — seeded onto the Plan row
  videoQuota: number;
  imageQuota: number;
  campaignAutopilot: boolean;
  features: string[];
  /** "marketing" (the $19/$39/$69 ladder, default) or "creator" (the $6.99
   *  side plan). The marketing plan grid filters to section "marketing". */
  section?: "marketing" | "creator";
}

export const PLAN_TIERS: PlanTier[] = [
  {
    key: "STARTER",
    name: "Starter",
    price: 19,
    tagline: "Scroll-stopping image ads, SEO blogs, and auto-posting — your store never goes quiet.",
    monthlyTokens: 300,
    blogQuota: 15,
    videoQuota: 0,
    imageQuota: 60,
    campaignAutopilot: false,
    features: [
      "AI image ads built on famous ad formats",
      "SEO blog posts, written for you and ready to paste",
      "Captions + hashtags, auto-posted to TikTok, IG & Facebook",
      "AI product listings & ad copy",
      "Creator section included — AI images, photo edits & music",
    ],
  },
  {
    key: "STUDIO",
    name: "Studio",
    price: 39,
    tagline: "Every generator unlocked: AI presenters, cinematic videos, cartoon styles and your own Anthem.",
    highlight: true,
    monthlyTokens: 900,
    blogQuota: 30,
    videoQuota: 6,
    imageQuota: 60,
    campaignAutopilot: true,
    features: [
      "Everything in Starter — plus EVERY video generator",
      "Avatar AI & Product Highlight — presenter or cinematic",
      "Anthem + all 8 Cartoon Avatar styles included",
      "Campaign Autopilot — a month of content, launched for you",
      "Creator section included — AI images, photo edits & music",
    ],
  },
  {
    key: "ANTHEM",
    name: "Legend",
    price: 69,
    tagline: "Everything in Studio at nearly double the volume — built for stores that post every day.",
    monthlyTokens: 1600,
    blogQuota: 60,
    videoQuota: 10,
    imageQuota: 100,
    campaignAutopilot: true,
    features: [
      "Every generator, nearly 2× the tokens (1,600/mo)",
      "Best price per generation — built for daily posting",
      "The biggest Campaign Autopilot mixes (Go Viral scale)",
      "Campaign discount on token costs",
      "Creator section included — AI images, photo edits & music",
    ],
  },
  {
    // The standalone Creator plan — for people who want ONLY the creative tools
    // and no marketing plan. (Creator is included free on every marketing plan,
    // so this is the no-marketing-plan path, not an add-on.) Unlocks images,
    // photo edits + music. 500 tokens = ~100 images/edits at 5 tokens; video is
    // NOT a Creator capability, so it can't run the expensive path — it stays
    // image-cheap and margin-safe. See CREATOR_PRICE.
    key: "CREATOR",
    name: "Creator",
    price: CREATOR_PRICE,
    tagline: "Make it all from a prompt — AI videos, images, faceless social clips and music. No store, no marketing plan needed.",
    section: "creator",
    monthlyTokens: 500,
    blogQuota: 0,
    videoQuota: 10,
    imageQuota: 100,
    campaignAutopilot: false,
    features: [
      "AI videos — short clips, faceless social videos & cartoon animations",
      "AI image generator + photo editor (restyle, cartoonize, swap bg)",
      "AI music — describe a track, get a song",
      "Run low? Top up with token packs anytime",
      "Helpurr, your AI helper, along for the ride",
    ],
  },
];

export const PLAN_BY_KEY: Record<PlanKey, PlanTier> = Object.fromEntries(
  PLAN_TIERS.map((t) => [t.key, t])
) as Record<PlanKey, PlanTier>;

/** The marketing plan ladder for the pricing grid — Creator is a separate
 *  product and shown on its own, never as a 4th marketing tier. */
export const MARKETING_TIERS: PlanTier[] = PLAN_TIERS.filter((t) => t.section !== "creator");
/** The standalone Creator plan. */
export const CREATOR_TIER: PlanTier = PLAN_BY_KEY.CREATOR;

// Annual billing — pay for 10 months, get 12 (2 months free). Billing keys are
// the tier key + "_ANNUAL"; the annual price is the monthly price × 10.
export const ANNUAL_SUFFIX = "_ANNUAL";
export const annualKey = (k: PlanKey): string => `${k}${ANNUAL_SUFFIX}`;
export const annualPrice = (t: PlanTier): number => t.price * 10;
export const ANNUAL_TO_TIER: Record<string, PlanKey> = Object.fromEntries(
  PLAN_TIERS.map((t) => [annualKey(t.key), t.key])
);
export const isAnnualKey = (k: string): boolean => k.endsWith(ANNUAL_SUFFIX);

/** Resolve ANY plan-type string (new tier, legacy tier, or annual variant of
 *  either) to the current 3-tier ladder. Null = unknown type. */
export function resolveTierKey(type: string | null | undefined): PlanKey | null {
  if (!type) return null;
  const base = type.endsWith(ANNUAL_SUFFIX) ? type.slice(0, -ANNUAL_SUFFIX.length) : type;
  if (PLAN_BY_KEY[base as PlanKey]) return base as PlanKey;
  return LEGACY_TIER_MAP[base as LegacyPlanKey] || null;
}

/** Ladder height (1-3) for min-tier comparisons; legacy keys rank where their
 *  capabilities land. Unknown types rank 0 (below everything). */
export function planRank(type: string | null | undefined): number {
  const tier = resolveTierKey(type);
  return tier === "ANTHEM" ? 3 : tier === "STUDIO" ? 2 : tier === "STARTER" ? 1 : 0;
}
/** Legacy min-tier strings in questline defs rank against the OLD ladder. */
export function minTierRank(minTier: string): number {
  return minTier === "SCALE" || minTier === "ANTHEM" ? 3 : minTier === "PRO" || minTier === "STUDIO" ? 2 : 1;
}

// ---- Capabilities: what each tier UNLOCKS (cumulative) ----
// "creatorvideo" is the CHEAP, token-metered video paths that belong to the
// Creator section — faceless social clips + single casual clips (highlight/asmr/
// cartoon, no presenter). Deliberately SEPARATE from "video": the standalone
// $6.99 Creator plan gets creatorvideo (so it can make video, burning tokens +
// top-up packs) but NOT "video", which unlocks the expensive marketing pipeline
// (presenter avatar ads, multi-scene commercials — $1-3.50 COGS) that would lose
// money on Creator's $0.014/token floor. The forge stays on "video" too.
export type Capability = "image" | "blog" | "autopost" | "video" | "cartoon" | "anthem" | "creator" | "music" | "creatorvideo";

// Studio unlocks EVERY generator (video, cartoon, anthem included) — the
// Anthem tier differentiates on VOLUME (1,600 tokens vs 900) and price-per-
// token, not on locked features. Gating creativity behind the top tier read
// as too strict; volume is the honest upsell.
export const TIER_CAPABILITIES: Record<PlanKey, readonly Capability[]> = {
  // Creator (image/photo-edit + music) is INCLUDED FREE on every marketing plan.
  // It costs ~$0 to bundle: Creator has no video (the only real cost driver) and
  // every generation still spends the plan's own token wallet, so volume stays
  // metered and margin-safe — the capability unlock is pure value, not compute.
  // (Pricing analysis 2026-10-08: free-on-all beats a $6.99 add-on — the add-on
  // was a low-attach paywall with checkout friction on a shareable feature.)
  // creatorvideo tracks "creator": wherever the Creator SECTION is unlocked, its
  // cheap token-metered video (faceless + casual clips) works too — so the
  // included section is fully functional on every plan, and nobody sees casual
  // video locked behind a cheaper plan. The premium MARKETING video pipeline
  // stays "video" (Studio+), which is the real upsell.
  STARTER: ["image", "blog", "autopost", "creator", "music", "creatorvideo"],
  STUDIO: ["image", "blog", "autopost", "video", "cartoon", "anthem", "creator", "music", "creatorvideo"],
  ANTHEM: ["image", "blog", "autopost", "video", "cartoon", "anthem", "creator", "music", "creatorvideo"],
  // Standalone Creator: the section + image/photo-edit/music + CHEAP video
  // (creatorvideo = faceless + single casual clips, metered by tokens with
  // top-up packs as the upsell). It still does NOT get "video" (the expensive
  // marketing avatar/commercial pipeline) or the forge, so every path it can run
  // clears margin on the $6.99/500 floor. For many users this IS the flagship —
  // they just want to make things, no store required.
  CREATOR: ["image", "creator", "music", "creatorvideo"],
};

/** The cheapest tier that includes a capability (upgrade-prompt target). */
export const CAPABILITY_TIER: Record<Capability, PlanKey> = {
  image: "STARTER",
  blog: "STARTER",
  autopost: "STARTER",
  video: "STUDIO",
  cartoon: "STUDIO",
  anthem: "STUDIO",
  creator: "CREATOR",
  music: "CREATOR",
  creatorvideo: "CREATOR",
};

export const CAPABILITY_LABEL: Record<Capability, string> = {
  image: "Image ads",
  blog: "Blog posts",
  autopost: "Auto-posting",
  video: "Product videos",
  cartoon: "Cartoon Avatar styles",
  anthem: "Anthem singing videos",
  creator: "Creator mode",
  music: "Music tracks",
  creatorvideo: "Casual & faceless video",
};

// ---- Trial ----
// Shopify's trialDays delays the first charge; these are OUR guardrails.
// Trials run at Studio-level capabilities (merchants must SEE video) but under
// a hard token ceiling, and the top-shelf generators (anthem, cartoon) unlock
// on first payment. Enforced server-side in tokens.server / capabilities.server.
export const TRIAL_TOKEN_CAP = 400;

// ---- Unified token wallet ----
// Every unlocked AI action spends tokens from one shared balance. Each plan
// includes a monthly allowance (monthlyTokens); top up for anything over
// budget. Video is the real cost driver, so it's the most expensive action.
export const TOKEN_COST = {
  description: 3, // AI product listing (The Listing Forge)
  adCopy: 3, // Meta/TikTok ad copy
  image: 5, // AI image ad (marketing) — cheap models (flux ~$0.025), 5 tok is fine
  // Avatar-video COMBINE (presenter holding the product). UNLIKE a normal image
  // ad this runs ONE nano-banana-pro compose (~$0.15), so the shared image price
  // sank it underwater at the CREATOR floor ($0.0140/tok → 5 tok = $0.07 < $0.15).
  // Priced for ≥30% on the floor: 16 tok = $0.224 vs $0.15 ≈ 33% (and far higher
  // on Studio+). Deterministic because the combine skips the auto-retry (merchant
  // reviews + Re-rolls). Every Re-roll / New outfit / Edit tweak is another
  // combine, so each carries this same self-funding price. Repriced 5 → 16 on
  // 2026-10-15 (combine postdated the 10-10 ≥30% sweep and was never re-checked).
  combine: 16,
  // Creator "Make an image" — text-to-image in an art style. Default engine
  // (Pro) COGS ~$0.039 (nano-banana), flagship (Ultra) ~$0.15 (nano-banana-pro
  // @2K, +surcharge). MUST profit on the standalone CREATOR plan, whose token
  // value is the FLOOR at $0.0140/token ($6.99/500) — far below the stale
  // $0.07-0.10 once assumed. At 5 tokens Pro = $0.070 vs $0.039 COGS ≈ 44%
  // margin on Creator (and ~81% on Studio); Ultra rides the +11 surcharge in
  // create-models.ts → 16 tokens = $0.224 vs $0.15 ≈ 33% on Creator. Repriced
  // 3 → 5 on 2026-10-10 (every-generation-profit sweep): at 3 tokens Pro was
  // only ~7% on Creator — positive but below real all-in profit.
  createImage: 5,
  // One-tap post-generation edit of a finished image (Enhance / Zoom / Remove
  // bg / Replace). COGS: upscale (real-esrgan) ~$0.002, but bgremove is
  // bria/remove-background at $0.018 an image (replicate.com/bria/remove-
  // background, read 2026-11-24 — not the ~$0.002-0.006 once written here),
  // REPLACE runs nano-banana ($0.039, replicate.com/google/nano-banana, same
  // day), and bgswap pays bria ON TOP of a flux-dev backdrop ($0.025, same day)
  // = $0.043 — the dearest op on the default (Pro) engine. At 2 tokens Replace was a LOSS on the Creator
  // floor ($0.028 < $0.039). Repriced 2 → 4 (2026-10-10): 4 tokens = $0.056 vs
  // the $0.043 worst-case op ≈ 23% on Creator (it was ≈ 30% against $0.039),
  // and the cheap ops stay high-margin.
  quickEdit: 4,
  // Creator "edit a video" — ONE ffmpeg re-encode (trim / caption / speed) via
  // video-edit.server.ts. No provider call, no token-burning model: COGS is the
  // compute for a single re-encode (cents), the same shape as quickEdit for
  // images. Priced like quickEdit — cheap and margin-safe on the Creator floor.
  videoEdit: 5,
  // Standalone AI music track (Creator). musicgen/minimax COGS ~$0.05-0.15 —
  // an order of magnitude under video. Priced for perceived value + wallet
  // pacing (~50 tracks on the 500-token Creator wallet), not cost recovery.
  music: 10,
  strategy: 6, // marketing plan
  blog: 10, // SEO blog post
  landing: 10, // landing page
  // Service fee to launch a paid boost. The merchant's own ad account pays the
  // ad spend; this is our fee for building and launching the campaign. It lives
  // here, not in a route, because the refund table has to know it too.
  boost: 25,
  // AI product video. DEFAULT-engine (Kling) COGS ~$1.2-3.5 (lip-sync + TTS +
  // image; anthem/jingle the priciest). On the default engine every tier stays
  // margin-positive at full utilization: Studio 900/150 = 6 videos ≈ 44-81%
  // gross on $39 (Stripe-billed), Legend 1600/150 ≈ 10 ≈ 48-82% on $69.
  // CAVEATS (econ analysis 2026-10-04 — prices are $39/$69 via Stripe, NOT the
  // old $59/$99 Shopify figures, so the real cushion is ~1.5-2x thinner than
  // once documented): (1) the +75 Veo surcharge UNDER-prices a true Veo-3 clip
  // ($3.5-$10) — a single premium Veo video can be break-even-to-loss; (2) a
  // Commercial rendered on a premium engine fires UP TO 5 clips for ONE flat
  // surcharge (commercial-ad-pipeline.server.ts:745) and can lose ~$7-24 per
  // video — cap clip count / charge per-clip / force the default engine before
  // scaling Commercial. The margin lever — raise if COGS climbs.
  video: 150,
  // Faceless social video (Creator): AI stills + Ken-Burns + TTS + word-synced
  // captions + music bed — NO AI clips by default. MEASURED COGS on a real
  // render ≈ $0.08 (script + MiniMax TTS + WhisperX + ~6 flux stills + musicgen)
  // — but that was measured on flux stills. The b-roll is nano-banana now
  // (brollStill, "pro" = google/nano-banana): $0.039 a still on Replicate
  // (replicate.com/google/nano-banana, read 2026-11-24), so the 6-7 stills
  // alone are ≈ $0.23-0.27 and the whole video is nearer $0.30 than $0.08
  // (re-measure). So the "~20× margin" below is now ≈ 1.4× at the Creator floor
  // (30 tokens = $0.42) and ≈ 6× on Starter ($1.90). Repriced 80 → 30 (2026-10-08): the budget
  // faceless market (faceless.video/AutoShorts/faceless.so) sells short clips at
  // ~$1-1.30 each, and 80 tokens was ~$5/video on Starter — over-packaged, not a
  // cost floor. 30 tokens keeps a ~20× margin and makes volume competitive
  // (Starter ~10/mo, Studio ~30, Creator ~16). Gated at "creatorvideo" (the
  // $6.99 Creator plan carries it); the Ultra b-roll surcharge is scaled to the
  // Creator floor via CREATOR_SURCHARGE_MULT so it stays margin-safe there.
  faceless: 30,
  // Casual (Creator) video — a single text/image-to-video clip via the chosen
  // engine, NO presenter/avatar lipsync and no multi-scene commercial (those are
  // what make the marketing `video` cost 150). A single clip's COGS is cents, so
  // the marketing price was wildly over-packaged for a creator making fun videos
  // (and absurd next to faceless, a full 30s video, at 30). Premium engines still
  // add their surcharge.
  //
  // THIS IS THE PRICE OF THE SHORTEST ONE: 5 seconds, with sound. A Creator video
  // is priced by the second (CREATOR_VIDEO_TOKENS_PER_SECOND below, where the
  // arithmetic is) and this entry is kept equal to five of them, so everything
  // that reads "what a Creator video costs" — plan cards, the Archive's remake
  // price — agrees with the Studio. It was 50, set when the clip was a silent
  // Kling 2.5 at $0.07 a second; tests/creator-video-price.test.ts holds the two
  // numbers together.
  casualVideo: 60,
  // Creating a custom presenter is priced to BREAK EVEN, not to earn (owner, 2026-11-17: "avatar
  // creation needs to be a break-even deal — we make the real money on the video and ad creation").
  // What one presenter costs us to make:
  //   4 outfit portraits    fal nano-banana-pro/edit, ~$0.15 each                              $0.60
  //   4 portrait cut-outs   background remover                                                 ~$0.001
  //   4 full-body 3D views  one per outfit: still $0.039 + a 6 s turntable clip $0.36 + its
  //                         matte ~$0.02 = $0.42, and about 1 turn in 7 has to be rolled again   $1.89
  //   the free previews     everyday image model (google/nano-banana), $0.039 each, say two        $0.08
  //   total ≈ $2.57  →  59 tokens at $0.0433 a token (Studio $39/900, Legend $69/1600 — the plans that
  //   can forge). 60 it is. (It was 20 before the 3D views existed — and nothing at all before that,
  //   while the UI said "the forge runs on tokens".) On an ANNUAL plan a token is worth ~$0.036, so 60
  //   there is about 40¢ under cost; 72 would cover it — the owner's call if annual becomes the norm.
  // (2026-12-21 — the owner: a 3D view only for the first, everyday outfit. Three of the four 3D views above are no longer in
  //  the price: 60 − 3 × avatarSpin = 30; each of the others is avatarSpin when it is asked for. Still break-even.)
  avatarForge: 30,
  // A CHARACTER that is not a person (a cartoon, a creature) keeps the one look its maker approved — no
  // outfits — so it costs us far less, and by the same break-even rule it is charged far less. Prices
  // read off the providers' own pages, 2026-11-17 (owner: "20 tokens sounds okay as long as we aren't
  // losing money"):
  //   1 full-body 3D view     still $0.039 + a 6 s 720p turntable $0.36 + the turn cut out frame by
  //                           frame (~145 × $0.00047) $0.07 = $0.47; 1 turn in 7 is rolled again     $0.53
  //   the free previews       everyday image model, $0.039 each — typically two                    $0.08
  //   total ≈ $0.61 against 20 tokens = $0.87 (monthly) / $0.72 (annual). Even a maker who uses all
  //   eight of a day's previews first costs $0.84 — still inside 20 tokens on a monthly plan.
  //   ⚠ This only holds while previews are drawn on the EVERYDAY model. On the premium one ($0.15) the
  //   third preview already puts the character under water — character-preview.server.ts keeps the
  //   premium model as the fallback only, and tests/character-prompts.test.ts pins that order.
  //   ⚠ 2026-11-24 (owner: "it's kind of difficult to make accurate generations from scratch… how can we
  //   improve?"): a look is now READ before it is drawn and CHECKED after (character-look.ts) — about $0.055
  //   a look instead of $0.039 (Seedream 4.5 $0.04 + ~1.5¢ of Claude); a look the check finds wrong is drawn
  //   once more on nano-banana-pro (+~$0.16), and an "Edit description" is drawn on it too (~$0.165). Two
  //   looks with one in four redrawn ≈ $0.19, not $0.08: $0.72 a creature — inside 20 tokens monthly, level
  //   on annual; a person ≈ $2.68 against 60 tokens ($2.60). The worst case (eight looks, every one redrawn)
  //   is no longer inside either price. NOT re-priced here — that is the owner's call; CHARACTER_LOOK=off
  //   turns the read and the check (and so the redraws) off.
  characterForge: 20,
  // A PORCH OF THEIR OWN, made from words (round 4, 2026-12-13 — the doorbell's "Create a porch"): break-even, as every
  // creation asset is — porches.ts → PORCH_CREATE_TOKENS has the sum (a day's six free previews on the everyday
  // model, $0.234, and the words' safety read, at the annual token). An uploaded porch draws nothing and is free.
  porchCreate: 7,
  // One outfit's 3D view bought on its own — for a presenter made before the 3D views existed. $0.47 is
  // 11 tokens; kept at the 10-an-outfit the price above works out to (60 − the 20 the portraits cost),
  // so "all four outfits" costs the same whether it came with the presenter or was added later.
  avatarSpin: 10,
  // A drafted marketing email. Cheap next to a render, but it is still an
  // Anthropic call and it was free and unlimited before this.
  email: 3,
} as const;
export type TokenAction = keyof typeof TOKEN_COST;

// Premium surcharges (video engines in video-engines.ts, faceless Ultra in
// create-models.ts) were sized against the STUDIO token value (~$0.0433/tok).
// The "creatorvideo" capability lets the standalone $6.99 CREATOR plan
// (~$0.0140/tok) reach the SAME premium levers in casual video + faceless,
// where those tokens are worth ~1/3 as much — so a premium casual gen ran
// underwater. On the Creator floor we scale the SURCHARGE (never the base,
// which already clears margin) by this factor, so a premium gen costs about the
// same DOLLARS it does at Studio and stays ≥30%. Owner 2026-10-24: keep premium
// available on Creator, priced so the user tops up for it. 0.0433/0.0140 ≈ 3.1
// → 3 (whole-token surcharges; Studio margins have headroom).
export const CREATOR_SURCHARGE_MULT = 3;

// ---- What a Creator video costs: by the second, sound included -------------------------------------
//
// A Creator video is one clip that keeps the sound its engine makes with the picture (Kling 3 Omni,
// standard — see SOUND_ENGINE_KEY in ugc-ad-pipeline.server.ts). The engine bills by the second, so the
// price does too: twice as long costs twice as much, and there is nothing else to explain.
//
//   COGS, from fal's own price page (read 2026-11-23): $0.112 a second with sound, plus about $0.04
//   for the still the scene is animated from.
//       5 s  $0.60        10 s  $1.16        15 s  $1.72
//   At the binding floor — the standalone Creator plan, $6.99 for 500 tokens = $0.01398 a token — and
//   the owner's rule (every generation at least 20% profit; 30% is the working target):
//       5 s  60 tokens = $0.84  → 28%      10 s  120 = $1.68 → 31%      15 s  180 = $2.52 → 32%
//   (On Studio and Legend a token is worth three times as much, so the same prices clear 75%+.)
//
// WHY IT MOVED. It was 50 tokens for 5 s and 65 for 10 s, sized for a SILENT Kling 2.5 clip at $0.07
// a second. From 2026-11-06 the clip was really a Kling 3 Pro one WITH sound ($0.168 a second) — the
// engine adapter's default, never priced: $0.88 for a 50-token ($0.70) video and $1.72 for a 65-token
// ($0.91) one, a loss on every Creator-plan video. Sound stays, on the cheaper Omni engine, and the
// price follows the bill.
//
// LEVER: one number. Raise it if the per-second bill climbs; lower it only with a cheaper engine.
// The Ultra engine (Veo) makes one fixed short clip, so it is never priced by length: it costs the
// 5-second price plus its own surcharge, whatever length is picked.
export const CREATOR_VIDEO_TOKENS_PER_SECOND = 12;
export const CREATOR_VIDEO_SECONDS = [5, 10, 15] as const;
export type CreatorVideoSeconds = (typeof CREATOR_VIDEO_SECONDS)[number];
/** The length a request is really for: one of the three on offer, 5 for anything else. */
export function creatorVideoSeconds(v: unknown): CreatorVideoSeconds {
  const n = typeof v === "string" ? parseInt(v, 10) : Number(v);
  return n === 10 || n === 15 ? n : 5;
}
/** Tokens for a Creator video of this length on the default engine. */
export function creatorVideoTokens(sec: unknown): number {
  return CREATOR_VIDEO_TOKENS_PER_SECOND * creatorVideoSeconds(sec);
}

// ---- Film engine (premium long-form video: music video, kids cartoon, short
// film) — METERED BY SCENE COUNT. Each scene = one AI seed still + one i2v CLIP
// (the "serious filmmaker" upgrade over faceless's cheap Ken-Burns stills), so
// cost scales with length. The film tier is available on ALL plans via the
// "creatorvideo" capability (owner: keep premium available, meter it, top up),
// so the BINDING floor is the standalone Creator plan's $0.0140/token — the
// per-scene rate is sized for THAT floor at a pessimistic ~$0.35-0.40 clip COGS
// so even a $6.99 user clears ≥30%; Studio+ wallets just buy more of them.
//
//   FILM_PER_SCENE 40 ≈ a Studio-floor-safe ~15 scaled ×~2.7 for the Creator
//   floor (the same shape as faceless's ×CREATOR_SURCHARGE_MULT surcharge).
//   40 × $0.0140 = $0.56/scene gross → ≥30% even at $0.39 COGS.
//   FILM_BASE 15 covers the song (musicgen ~$0.10) + assembly compute.
//
// ⚠ FREE WHILE WE BUILD (owner 11-01): Film is priced at ZERO until the whole
// section works + is verified. The plan is to charge DOLLARS per video
// (segregated from the token wallet) once real per-render COGS is measured — at
// that point these go to real numbers OR are retired for the dollar charge.
// FREE means anyone with the creatorvideo capability renders films at our COGS,
// so this is a BUILD-PHASE setting, NOT a launch one — restore a price before launch.
export const FILM_BASE = 0;
export const FILM_PER_SCENE = 0;
export const FILM_MIN_SCENES = 1;
export const FILM_MAX_SCENES = 40;

/** Metered film price in tokens. The SAME pure function is used to DISPLAY the
 *  estimate before Generate and to CHARGE on Generate, so the quote and the
 *  debit can never drift. scenes is clamped to the engine's bounds.
 *  ⚠ THE DAY A FILM PRICE IS SET (FILM_BASE/FILM_PER_SCENE > 0): this knows nothing of the RUNG — a told story over
 *  STILL pictures (the cheap base tier, 2026-11-26) would be quoted and charged the moving price, and the builder's
 *  two tiles (web.film.tsx → lenTokens / picTokens switch to this when cost > 0) would show the same number. Price by
 *  the rung then — film-length.ts → tokensFor(priceWay(way, still)) is the estimate the page shows today.
 *  …DONE THAT WAY (2026-12-09, the owner: "Do it"): the Movie Maker quotes and charges film-length.ts → filmQuote (by the
 *  second, at the rung), unless FILM_PRICED=off — then it is this, 0, as before. This stays 0 and is still what the
 *  admin-only creator-series shows and the Archive's "tell it again" (story-translate.server.ts) charge. */
export function estimateFilmTokens(scenes: number): number {
  const n = Math.max(FILM_MIN_SCENES, Math.min(FILM_MAX_SCENES, Math.round(scenes || 0)));
  return FILM_BASE + FILM_PER_SCENE * n;
}

export const TOKEN_ACTION_LABEL: Record<TokenAction, string> = {
  description: "Product description",
  adCopy: "Ad copy",
  image: "Image ad",
  combine: "Combined frame",
  createImage: "Image",
  quickEdit: "Quick edit",
  videoEdit: "Video edit",
  music: "Music track",
  strategy: "Marketing plan",
  blog: "Blog post",
  landing: "Landing page",
  video: "Product video",
  casualVideo: "Video",
  faceless: "Faceless video",
  boost: "Ad boost",
  avatarForge: "Custom presenter",
  characterForge: "Custom character",
  avatarSpin: "Presenter 3D view",
  porchCreate: "Custom porch",
  email: "Marketing email",
};

// Top-up packs — one currency, spend on anything YOUR TIER UNLOCKS. Priced
// ~$0.10-0.12/token so even the priciest generation path (anthem video ≈
// $3.50 COGS vs 150 tokens ≈ $15) holds well over 30% gross margin.
// The 50/$4.99 "budget top-up" is the cheapest ENTRY for a casual creator who
// runs low mid-month — ~10 premium images or a casual video. At $0.0998/token
// it is still the standard entry rate (small packs cost the most per token),
// and COGS is a few cents, so margin is huge. Decimal price → round the cents
// in createPackCheckout (4.99*100 floats to 498.999… in JS).
export const TOKEN_PACKS = [
  { tokens: 50, price: 4.99, label: "50 tokens" },
  { tokens: 250, price: 25, label: "250 tokens" },
  { tokens: 750, price: 60, label: "750 tokens", best: false },
  { tokens: 2000, price: 140, label: "2,000 tokens", best: true },
];

// ---- Truthful capacity copy ----
// One currency means we can DERIVE "what a plan makes" from its wallet instead
// of hand-writing counts that drift. Each tier showcases the actions that fit
// its positioning; counts are the wallet ÷ that action's cost (rounded).
const PLAN_SHOWCASE: Record<PlanKey, TokenAction[]> = {
  STARTER: ["image", "blog"],
  STUDIO: ["video", "image", "blog"],
  ANTHEM: ["video", "image", "blog"],
  CREATOR: ["casualVideo", "image"],
};
const CAPACITY_NOUN: Partial<Record<TokenAction, string>> = {
  video: "product videos",
  casualVideo: "videos",
  blog: "blog posts",
  image: "image ads",
  landing: "landing pages",
};
export function planCapacity(tier: PlanTier): { action: TokenAction; count: number; noun: string }[] {
  return PLAN_SHOWCASE[tier.key].map((action) => ({
    action,
    // FLOOR, not round: this answers "how many can I make", and a merchant on
    // Legend cannot make 11 videos with 1,600 tokens — the eleventh costs 150 and
    // they would have 100 left. round() advertised 11 on the plan card; the wallet
    // stops at 10. Every other tier/action pair divides evenly, so only that one
    // number was inflated — but it was the headline number on the top plan.
    count: Math.floor(tier.monthlyTokens / TOKEN_COST[action]),
    noun: CAPACITY_NOUN[action] || action,
  }));
}
/** e.g. "≈ 6 product videos, 180 image ads, or 90 blog posts" — always true,
 *  because it's computed from the same wallet the app actually spends. */
export function planCapacityLine(tier: PlanTier): string {
  const parts = planCapacity(tier).map((c) => `${c.count.toLocaleString()} ${c.noun}`);
  if (parts.length === 1) return `≈ ${parts[0]} a month`;
  return `≈ ${parts.slice(0, -1).join(", ")}, or ${parts[parts.length - 1]}`;
}

/** Per-action token costs as a compact legend for the "one balance" explainer. */
export const TOKEN_COST_LEGEND: { action: TokenAction; label: string; cost: number }[] = [
  { action: "video", label: "Product video", cost: TOKEN_COST.video },
  { action: "blog", label: "Blog post", cost: TOKEN_COST.blog },
  { action: "image", label: "Image ad", cost: TOKEN_COST.image },
  { action: "description", label: "Listing / ad copy", cost: TOKEN_COST.description },
];

// ---- FOUND FOOTAGE: ONE TAKE, PRICED BY THE SECOND (2026-12-13) ----
// The owner's rule: "our target profit of 30% … on all things" → price = verified COGS ÷ 0.70, the token valued at the
// ANNUAL figure (~$0.036 — the cheapest a token is ever sold, so no plan is underwater).
// The COGS of one take, from the code's own engines and the providers' own pages (fetched 2026-12-13):
//   THE ROLL — fal "fal-ai/kling-video/o3/pro/reference-to-video", sound on (take.server.ts → rollTake asks
//     generateAudio: true): "$0.14 (audio on)" a second of video (its standard tier, the fallback, $0.112; Replicate's
//     Kling 3 Omni pro the same family). A take that comes back with a cut or silent is rolled once more
//     (TAKE_REROLLS = 1): allowed for at one roll in three → $0.14 × 4/3 = $0.1867 a second.
//   THE PICTURES — the scene still and the one take's opening frame, google/nano-banana-pro at 2K on Replicate,
//     $0.15 each, one in three drawn again by the clothed look: 2 × $0.15 × 4/3 = $0.40.
//   THE REST — the writer and the direction (claude-sonnet-5, two calls, a "write it again" allowed: ~$0.06), the
//     vision looks at the pictures (~$0.02), the one filming's voice and the listen (~$0.01): $0.09.
//   → COGS = $0.1867 × seconds + $0.49.   10 s: $2.357 → ÷ 0.70 = $3.367 → ÷ $0.036 = 93.5 → 95 tokens.
//   (8 s: $1.98 → 80 tokens · 12 s: $2.73 → 110.) The dress (phone, hand, VHS, stamps, clock) is our own ffmpeg: no
//   surcharge. Rounded UP to a five, as films are.
export const TOKEN_VALUE_ANNUAL = 0.036;
export const PROFIT_SHARE = 0.3;
//  A HELD ONE TAKE also draws its LAST frame (2026-12-13 — footage-film.server.ts → ckLast): one more 2K picture,
//  $0.15, drawn once (a reroll re-rolls the video, never the pictures) — never on the house camera.
export const FOOTAGE_COGS = { perSecond: 0.14 * (4 / 3), fixed: 2 * 0.15 * (4 / 3) + 0.09, lastFrame: 0.15 } as const;
/** What a found-footage take of these seconds costs us, in dollars. */
//  A HOUSE FILM OF SEVERAL PARTS (2026-12-13 — footage-options.ts → houseParts) draws its pair of pictures for every
//  part: fixed × parts. A minute on four cameras: 0.1867 × 60 + 4 × 0.49 = $13.16 → 525 tokens.
export const footageCogs = (seconds: number, parts = 1, lastFrame = false): number => FOOTAGE_COGS.perSecond * Math.max(0, Number(seconds) || 0) + FOOTAGE_COGS.fixed * Math.max(1, Math.round(Number(parts) || 1)) + (lastFrame === true ? FOOTAGE_COGS.lastFrame : 0);
/** Its price in tokens: COGS ÷ (1 − PROFIT_SHARE) ÷ the annual token, rounded UP to a five. */
export function footageTakeTokens(seconds: number, parts = 1, lastFrame = false): number {
  const s = Number(seconds) || 0;
  if (!(s > 0)) return 0;
  return Math.ceil(footageCogs(s, parts, lastFrame) / (1 - PROFIT_SHARE) / TOKEN_VALUE_ANNUAL / 5 - 1e-9) * 5;
}
