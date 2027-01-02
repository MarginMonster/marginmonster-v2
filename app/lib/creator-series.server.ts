// Creator "Channels" — faceless video on autopilot.
//
// A CreatorSeries is a running channel: pick a vibe + format + voice + cadence
// once, and the worker picks a FRESH AI topic on schedule, renders a faceless
// video (the exact same pipeline the Studio uses), and — if autoPost — publishes
// it to the shop's linked socials via the same upload-post provider the
// marketing campaigns use. No product, no XP, no /go attribution: pure creator
// content. The expensive, risky parts (render pipeline, token prepay/refund,
// per-platform publish, not-double-posting) are all REUSED; this file is the
// thin scheduler + topic brain + a lean creator-flavoured poster on top.

import { db } from "../db.server";
import { TOKEN_COST, estimateFilmTokens } from "./plan-config";
import { dealFresh, freshAngle } from "./story-variety";
import { SHOW_SCENES, episodeIdeaPrompt, episodeTopic, parseStar, showOf, showTeller, signoffOf, tidyIdea, type Show, type ShowStar } from "./character-series";
import { spendTokens, refundTokens, tokensRemainingLive } from "./tokens.server";
import { enqueueJob } from "./job-queue.server";
import { anthropicText } from "./anthropic.server";
import { FACELESS_FORMATS } from "./faceless-video.server";
import { langDirective } from "./content-lang";
import { VIDEO_PLATFORMS } from "./social-networks";

const SOCIAL: readonly string[] = VIDEO_PLATFORMS; // a channel's drop is a video

/** Cadence presets, framed the way creators think ("videos per week"), not as a
 *  token meter. intervalHours drives the next-drop time. */
export const CADENCE: Record<string, { label: string; perWeek: number; intervalHours: number }> = {
  "3x_week": { label: "3× / week", perWeek: 3, intervalHours: 56 },
  daily: { label: "Daily", perWeek: 7, intervalHours: 24 },
  "2x_day": { label: "2× / day", perWeek: 14, intervalHours: 12 },
};
export function cadenceOf(key: string): { label: string; perWeek: number; intervalHours: number } {
  return CADENCE[key] || CADENCE["3x_week"];
}

export function parsePlatforms(json: string | null | undefined): string[] {
  try {
    const v = JSON.parse(json || "[]");
    return Array.isArray(v) ? v.filter((p) => (SOCIAL as readonly string[]).includes(p)) : [];
  } catch {
    return [];
  }
}
function parseTopics(json: string | null | undefined): string[] {
  try {
    const v = JSON.parse(json || "[]");
    return Array.isArray(v) ? v.filter((t) => typeof t === "string") : [];
  } catch {
    return [];
  }
}

/** One fresh topic for a channel's next drop — riffs on the niche in the chosen
 *  format, steering clear of the recent ones so a channel never repeats itself.
 *  Cheap (default Haiku); on any failure falls back to the niche itself so a
 *  drop is never blocked on the topic brain. */
export async function nextTopic(niche: string, format: string, recent: string[], lang?: string | null): Promise<string> {
  const fmt = FACELESS_FORMATS[format] || FACELESS_FORMATS.facts;
  try {
    const prompt =
      `You run a faceless short-video channel about: "${niche}".\n` +
      `Style: ${fmt}.\n` +
      `Give ONE fresh, specific, scroll-stopping topic for the NEXT video — a single short line (max ~12 words). No quotes, no numbering, no hashtags.\n` +
      (recent.length ? `Do NOT repeat or closely overlap any of these recent topics:\n- ${recent.slice(-12).join("\n- ")}\n` : "") +
      `Keep it true and general — don't invent specific stats, prices or named people.\n` +
      // the topic is the video's title in the member's library: it is in the language their shop makes content in
      `Return ONLY the topic line.${langDirective(lang)}`;
    const raw = (await anthropicText(prompt, { maxTokens: 60 })).trim();
    const line = raw
      .split("\n")
      .map((s) => s.replace(/^["'`\-\d.)\s]+/, "").replace(/["'`]+$/, "").trim())
      .find(Boolean) || "";
    return line.slice(0, 120) || niche;
  } catch {
    return niche;
  }
}

/** One fresh premise for the next EPISODE of a character's show (character-series.ts) — never the same
 *  as a recent one. On any failure it falls back to what the show is about, so an episode is never blocked
 *  on the idea. */
export async function nextEpisodeIdea(o: { seriesName: string; about: string; show: Show; star: ShowStar; recent: string[]; episode: number; angle?: string }, lang?: string | null): Promise<string> {
  const fallback = o.about || o.show.line;
  try { return tidyIdea(await anthropicText(`${episodeIdeaPrompt(o)}${langDirective(lang)}`, { maxTokens: 90 }), fallback); }
  catch { return tidyIdea("", fallback); }
}

async function pause(id: string, reason: string): Promise<void> {
  try {
    await db.creatorSeries.update({ where: { id }, data: { status: "PAUSED", pauseReason: reason } });
  } catch {
    /* non-fatal */
  }
}

let lastScan = 0;
const SCAN_EVERY_MS = 2 * 60_000;
// Channels advanced per scan. One drop per channel per scan, and a hard cap
// across channels, so a backlog drains at a human pace instead of firing a
// burst of renders (and posts) the moment the worker catches up.
const PER_TICK_CAP = 4;

/** Worker-tick entry. Finds channels whose next drop is due, picks a fresh
 *  topic, prepays the render and enqueues it. Self-throttled; never throws. */
export async function tickDueSeries(): Promise<void> {
  const now = Date.now();
  if (now - lastScan < SCAN_EVERY_MS) return;
  lastScan = now;

  try {
    const due = await db.creatorSeries.findMany({
      where: { status: "ACTIVE", nextRunAt: { lte: new Date(now) } },
      orderBy: { nextRunAt: "asc" },
      take: PER_TICK_CAP,
    });
    if (due.length === 0) return;

    const { assertCapability } = await import("./capabilities.server");
    const { socialProviderEnabled, linkedFromCache } = await import("./social-provider.server");

    for (const s of due) {
      try {
        const shop = await db.shop.findUnique({
          where: { id: s.shopId },
          select: { id: true, socialsJson: true, activePlan: true, contentLang: true },
        });
        if (!shop?.activePlan) { await pause(s.id, "user"); continue; }

        // Faceless rides the "video" capability — a channel can't outrun its plan.
        try { assertCapability(shop.activePlan, "video"); } catch { await pause(s.id, "needs-plan"); continue; }

        // Never burn tokens we don't have: a short wallet pauses the channel with
        // a clear reason instead of failing renders one by one.
        // (a character's show makes a FILM an episode: it costs what a told story of that length costs —
        //  nothing while films are free, and their price the day they have one)
        const cost = s.sourceType === "character" ? estimateFilmTokens(SHOW_SCENES) : TOKEN_COST.faceless;
        if (tokensRemainingLive(shop.activePlan) < cost) { await pause(s.id, "out-of-tokens"); continue; }

        // Auto-post needs somewhere to post. If the accounts went away, pause
        // rather than render videos that can't go out.
        const wantPlatforms = parsePlatforms(s.platformsJson);
        if (s.autoPost) {
          const linked = socialProviderEnabled() ? linkedFromCache(shop.socialsJson) : [];
          const targets = wantPlatforms.length ? wantPlatforms.filter((p) => linked.includes(p)) : linked;
          if (targets.length === 0) { await pause(s.id, "no-accounts"); continue; }
        }

        // Decide what this drop is about, by source type.
        const recent = parseTopics(s.recentTopicsJson);
        let topic: string;
        let product: { title: string; imageUrl?: string; description?: string } | undefined;
        let productUrl: string | undefined;
        let nextCursor = s.productCursor;
        let star: ShowStar | null = null;
        let show: Show | null = null;
        // Product Channels are a MARKETING surface — their drops land in the
        // marketing Archive, not the creator Gallery.
        const section = s.sourceType === "product" ? "marketing" : "creator";

        if (s.sourceType === "product") {
          // Rotate the shop's catalogue — each drop sells the next product.
          const catalog = await db.catalogProduct.findMany({
            where: { shopId: s.shopId },
            orderBy: { position: "asc" },
            select: { title: true, url: true, imageUrl: true, description: true },
          });
          if (catalog.length === 0) { await pause(s.id, "no-products"); continue; }
          const pick = catalog[((s.productCursor % catalog.length) + catalog.length) % catalog.length];
          nextCursor = s.productCursor + 1;
          topic = pick.title;
          product = { title: pick.title, imageUrl: pick.imageUrl || undefined, description: pick.description || undefined };
          productUrl = pick.url || undefined;
        } else if (s.sourceType === "character") {
          // A CHARACTER'S SHOW: the next episode's premise, for this star, unlike the recent ones
          star = parseStar(s.characterJson);
          show = showOf(s.format);
          if (!star || !show) { await pause(s.id, "no-character"); continue; }
          // (dealt an angle of its own — story-variety.ts; the ENDING is dealt later, to the story's writer)
          const angle = freshAngle(show.template, { ...dealFresh(show.template), ending: undefined });
          topic = await nextEpisodeIdea({ seriesName: s.name, about: s.niche, show, star, recent, episode: s.dropsMade + 1, angle }, shop.contentLang);
        } else {
          topic = await nextTopic(s.niche, s.format, recent, shop.contentLang);
        }

        // CLAIM THE SLOT BEFORE SPENDING — the read above is NOT the claim.
        // Two overlapping worker ticks (or two instances mid-deploy — channels
        // resume with nextRunAt=now+60s, so they're immediately due) both
        // selected this row and, with a blind spend+enqueue+advance, BOTH spent
        // 30 tokens, BOTH enqueued a render, and with autoPost BOTH posted a
        // DUPLICATE video to the merchant's live socials. Mirror processNextJob:
        // flip the drop forward with a CONDITIONAL updateMany pinned on the
        // exact nextRunAt we read, advancing every field the drop consumes
        // (cursor + recent-topics included so a loser can't re-pick them). Only
        // the caller whose updateMany reports count === 1 owns this drop; losers
        // move on. The pure/idempotent bits (topic, nextCursor) are computed
        // above, so the claim is the first and only mutation of the slot.
        const interval = cadenceOf(s.cadence).intervalHours * 3600_000;
        const claim = await db.creatorSeries.updateMany({
          where: { id: s.id, status: "ACTIVE", nextRunAt: s.nextRunAt },
          data: {
            lastRunAt: new Date(now),
            nextRunAt: new Date(now + interval),
            dropsMade: { increment: 1 },
            productCursor: nextCursor,
            recentTopicsJson: JSON.stringify([...recent, topic].slice(-12)),
            pauseReason: null,
          },
        });
        if (claim.count !== 1) continue; // someone else claimed this drop

        // Spend at enqueue, like the Studio. A terminal render failure refunds
        // via refundPrepaidOnce (chargedTokens), same as a manual faceless.
        let fromExtra = 0;
        if (cost > 0) {
          try {
            const r = await spendTokens(s.shopId, cost);
            fromExtra = r.fromExtra;
          } catch { await pause(s.id, "out-of-tokens"); continue; }
        }

        // Refund on enqueue failure — we've already spent and already claimed the
        // slot, so a throw here would strand the 30 tokens. Credit them back into
        // the SAME buckets (fromExtra split) and move on.
        try {
          if (star && show) {
            // AN EPISODE: a told story starring the character — drawn from their own picture, told in their
            // own voice when they have one, ending on the show's sign-off; it keeps which episode it is
            const signoff = signoffOf(s.signoff);
            await enqueueJob(s.shopId, "GENERATE_VIDEO_AD", {
              contentType: "film", filmTemplate: show.template, filmMode: "narrated", section,
              filmTopic: episodeTopic({ idea: topic, seriesName: s.name, star }), filmScenes: SHOW_SCENES, filmCaptions: "bold", filmAspect: "9:16",
              cast: [{ name: star.name, faceUrl: star.faceUrl, voiceId: null, kind: star.kind, look: star.look }],
              // (told in the star's own voice → told BY the star, as "I": character-series.ts → showTeller)
              ...(star.voiceId ? { filmNarrator: star.voiceId, filmTeller: showTeller(star) } : {}),
              ...(signoff ? { filmSignoff: signoff } : {}),
              filmShow: { id: s.id, name: s.name, episode: s.dropsMade + 1, star: star.name },
              ...(cost > 0 ? { prePaid: true, chargedTokens: cost, chargedFromExtra: fromExtra } : {}),
              seriesId: s.id, seriesName: s.name, seriesAutoPost: s.autoPost, seriesPlatforms: wantPlatforms,
              initiator: "character-series",
            });
          } else {
          await enqueueJob(s.shopId, "GENERATE_VIDEO_AD", {
            contentType: "faceless", topic, facelessFormat: s.format, voiceKey: s.voiceKey,
            section, prePaid: true, chargedTokens: TOKEN_COST.faceless, chargedFromExtra: fromExtra,
            seriesId: s.id, seriesName: s.name, seriesAutoPost: s.autoPost, seriesPlatforms: wantPlatforms,
            ...(product ? { product, seriesProductUrl: productUrl } : {}),
            initiator: s.sourceType === "product" ? "product-channel" : "series",
          });
          }
        } catch (e) {
          if (cost > 0) await refundTokens(s.shopId, cost, fromExtra);
          // The claim already bumped dropsMade (+1) assuming this drop would land
          // in the Gallery. The enqueue just failed and we've refunded, so no
          // video will ever exist — roll the count back so the Channels card
          // doesn't overstate what's actually there. Mirrors the claim's
          // `{ dropsMade: { increment: 1 } }`; non-fatal like dropsPosted below.
          try { await db.creatorSeries.update({ where: { id: s.id }, data: { dropsMade: { decrement: 1 } } }); } catch { /* */ }
          console.error(`[series] enqueue failed for ${s.id}, refunded (non-fatal):`, e instanceof Error ? e.message : e);
          continue;
        }
      } catch (e) {
        console.error(`[series] drop failed for ${s.id} (non-fatal):`, e instanceof Error ? e.message : e);
      }
    }
  } catch (e) {
    console.error("[series] scan failed (non-fatal):", e);
  }
}

/** Publish a finished series drop to the shop's linked socials. Reuses the SAME
 *  provider + caption + title stack as the manual "Post to socials" button and
 *  the campaign scheduler, minus the product /go link. Records postedTo on the
 *  asset so a retry never double-posts, and bumps the channel's posted count.
 *  Called from the faceless job on completion; never throws (the video already
 *  exists in the Gallery whether or not the post lands). */
export async function postCreatorDrop(opts: {
  shopId: string;
  assetId: string;
  seriesId?: string;
  topic?: string;
  platforms?: string[];
  linkUrl?: string; // Product Channel: the product URL, appended to the caption as a shop link
}): Promise<void> {
  const { socialProviderEnabled, ensureProfile, refreshLinkedPlatforms, publishPost } = await import("./social-provider.server");
  if (!socialProviderEnabled()) return;

  const profileKey = await ensureProfile(opts.shopId);
  if (!profileKey) return;

  // A CHANNEL THAT CANNOT POST STOPS AND SAYS SO: it went on making (and charging for) a video a day that nobody saw
  const stop = async (why: string) => {
    if (!opts.seriesId) return;
    try { await db.creatorSeries.updateMany({ where: { id: opts.seriesId, status: "ACTIVE" }, data: { status: "PAUSED", pauseReason: why } }); } catch (e) { console.error("[series] could not pause a channel that cannot post:", e); }
  };
  let linked = (await refreshLinkedPlatforms(opts.shopId)).filter((p) => (SOCIAL as readonly string[]).includes(p));
  if (opts.platforms && opts.platforms.length) linked = linked.filter((p) => opts.platforms!.includes(p));
  if (linked.length === 0) { await stop("no-accounts"); return; }

  const asset = await db.asset.findUnique({ where: { id: opts.assetId }, select: { bodyJson: true, metaJson: true } });
  if (!asset) return;
  let mediaUrl = "";
  try { const b = JSON.parse(asset.bodyJson) as { videoUrl?: string; url?: string }; mediaUrl = b.videoUrl || b.url || ""; } catch { /* */ }
  if (!mediaUrl) return;

  let meta: Record<string, unknown> = {};
  try { meta = JSON.parse(asset.metaJson || "{}"); } catch { /* */ }
  const already: string[] = Array.isArray(meta.postedTo) ? (meta.postedTo as string[]) : [];
  const targets = linked.filter((p) => !already.includes(p));
  if (targets.length === 0) return;

  const { getOrMakeCaptions, buildPostTitle, fallbackCaption } = await import("./social-caption.server");
  const capInput = { productTitle: (opts.topic || "New video").slice(0, 120), isVideo: true, platforms: targets };
  const captions = await getOrMakeCaptions(opts.assetId, opts.shopId, capInput);
  const fbText = fallbackCaption(capInput).text;

  const posted: string[] = [];
  const urls: Record<string, string> = {};
  for (const p of targets) {
    const title = buildPostTitle(captions[p], opts.linkUrl || "", fbText, undefined, p); // product URL for Product Channels; empty for vibe drops
    const res = await publishPost(profileKey, { title, mediaUrl, isVideo: true, platforms: [p] });
    if (res.ok) {
      posted.push(p);
      if (res.urls) Object.assign(urls, res.urls);
    }
  }
  if (!posted.length) { await stop("post-failed"); return; }

  // Record what we just posted with a COMPARE-AND-SWAP, not a blind write.
  // Two Channel drops for the same asset can race here (worker reaper + drain,
  // or >1 instance); a blind `update({where:{id}})` lets the loser clobber the
  // winner's postedTo, and a clobbered record reads as "un-posted" on the next
  // drop — which re-posts to the merchant's live social account. Re-read the
  // current metaJson, UNION our posted platforms into it, and pin the write on
  // the exact value we merged from; on a miss someone else wrote first, so
  // re-read and merge again. Union is what makes this safe even if both racers
  // already fired: the durable record ends up as the superset, so no later
  // drop re-posts a platform that was in fact posted.
  for (let attempt = 0; attempt < 5; attempt++) {
    const cur = await db.asset.findUnique({ where: { id: opts.assetId }, select: { metaJson: true } });
    if (!cur) break;
    const pinned = cur.metaJson;
    let m: Record<string, unknown> = {};
    try { m = JSON.parse(pinned || "{}"); } catch { /* */ }
    const curPosted: string[] = Array.isArray(m.postedTo) ? (m.postedTo as string[]) : [];
    const curUrls = m.postedUrls && typeof m.postedUrls === "object" ? (m.postedUrls as Record<string, string>) : {};
    const mergedPosted = [...new Set([...curPosted, ...posted])];
    m.postedTo = mergedPosted;
    m.postedUrls = { ...curUrls, ...urls };
    const allLinkedDone = linked.every((p) => mergedPosted.includes(p));
    const r = await db.asset.updateMany({
      where: { id: opts.assetId, metaJson: pinned },
      data: { metaJson: JSON.stringify(m), ...(allLinkedDone ? { status: "PUBLISHED" as const } : {}) },
    });
    if (r.count > 0) break;
  }
  if (opts.seriesId) {
    try { await db.creatorSeries.update({ where: { id: opts.seriesId }, data: { dropsPosted: { increment: 1 } } }); } catch { /* */ }
  }
}
