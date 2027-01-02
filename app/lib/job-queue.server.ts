// DB-backed job queue. Worker calls processNextJob() in a loop.
// Jobs are claimed with status=IN_PROGRESS to prevent double-processing.

import type { BrandProfile, Job, Prisma } from "@prisma/client";
import { AsyncLocalStorage } from "node:async_hooks";
import fs from "node:fs";
import path from "node:path";
import { db } from "../db.server";
import { LANES, LANE_LOOKAHEAD, aheadInLine, claimNext, seatOf, laneOf, laneSlots, laneWhere, storyKindOf, type Lane } from "./job-lanes";
// THE BOARD'S SEEDS (film-seeds.ts): its job, its hand-over to the film, what the board is told
import { OWN_RENDER, SEED_JOB, SEED_JOBS_A_DAY, SEED_REDRAWS_A_PLACE, filmBoardSeedsOn, placeKeys, placeOrder, redrawsUsed, seedBuild, seedPlacesLeft, seedRootOf, seedsAllowedFor, seedsStateOf, seedsToTake, type FilmSeedsState, type SeedScene } from "./film-seeds";
import { SEED_NO_LIMIT, carriedAlong, hasPicture, seedsSkipOf, withoutPlaces } from "./film-seeds";
import { anchorFacesOn } from "./acted-picture";
import { asJob } from "./ffmpeg-turn";
import { STALLED_REASON, STOP_MARKS, onReclaim, stalledLog, withoutStallMarks } from "./job-stall";
import { STOP_MARK_DEADLINE_MS, jobsHere, markStopped, runBeating, settleWithin, splitOwn, stopSwitch } from "./job-beat";
import { generateBrandProfile } from "./brand-voice.server";
import { generateBlogPost } from "./blog-generation.server";
import { generateImageAd, editImage, isEditOp, createImage, tagAssetSection } from "./image-generation.server";
import { generateVideoAd } from "./video-generation.server";
import { generateMusic } from "./music-generation.server";
import { generateFacelessVideo } from "./faceless-video.server";
import { generateUgcAd } from "./ugc-ad-pipeline.server";
import { editVideo, type VideoEditOp } from "./video-edit.server";
import { awardXp, checkLevelAchievements, unlockAchievement, checkCreationAchievements } from "./xp.server";
import { XP_EVENTS } from "./achievements";
import { mvRefundOwed } from "./mv-engine";
import { refundTokens } from "./tokens.server";
import { TOKEN_COST } from "./plan-config";
import { engineRefundOwed, movedSecondsOnRecord, ranEngineOf, ranSecondsOf } from "./film-engine-costs";
import { tokensAt } from "./film-length";
import { launchCampaign } from "./campaign-launch.server";
import { runDecisioningPass } from "./decisioning-engine.server";

const MAX_ATTEMPTS = 3;

// A restart (deploy or OOM) that kills a render is NOT a genuine failure, so it
// must not consume the MAX_ATTEMPTS budget — reclaimOrphanJobs decrements the
// attempt it burned. But a job that can never finish must still terminate, so
// restart-reclaims are counted separately in the payload and capped here. A
// render legitimately spans a couple of deploys; six is well past that.
// (A job that takes the server down itself never gets that far: handed back twice in a row with no new
//  checkpoint, it is failed — job-stall.ts. Six is the backstop for one that keeps making a little progress.)
const MAX_RECLAIMS = 6;

// ONE heavy render at a time, PROCESS-WIDE. setInterval fires tick() every 8s
// and a tick awaits a full render, so past the tick deadline a *second* tick
// starts while the first is still rendering — and it used to claim the NEXT
// queued video and run two ffmpeg+model renders at once. That concurrent spike
// is what exceeded Render's memory limit and OOM-restarted the instance
// (killing BOTH renders). This lock makes an overlapping tick skip claiming
// instead. It is a TIMESTAMP, not a bool, so a render that somehow never
// settles still frees the slot to a fresh tick after the ceiling — a permanent
// block would be worse than a rare overlap. Every provider poll is already
// timeout-bounded (≤18 min), so a real render settles long before this.
// 70, not 40: the ceiling must sit ABOVE the longest legitimate render, and a
// max-length 8-scene avatar-dialogue is 8 sequential clips (~8 min each) ≈ 65
// min. Too low and a healthy long render expires the slot and re-opens the
// overlap this exists to prevent. Normal renders release early (finally), so a
// generous ceiling costs nothing; it only bounds a never-settling render.
const RENDER_SLOT_MS = 70 * 60_000;
// ONE SLOT PER LANE (job-lanes.ts). The rule above is about VIDEO renders, and it
// was being applied to everything: a picture, a catalogue import and a welcome
// email all waited behind whichever film was rendering. Each lane now has its
// own slot with the same time-bounded reservation — still never two renders at
// once, and never two pictures at once, but a picture no longer waits for a
// film. `token` says which reservation owns the slot: a job that overran the
// ceiling and is finally settling must not clear a NEWER tick's reservation —
// only the current owner releases, exactly like the worker tick's generation
// guard.
// SEVERAL SLOTS IN THE RENDER LANE (2026-12-07 — job-lanes.ts → laneSlots): films wait on the video model, not on this
// server, so up to RENDER_SLOTS run side by side; each slot keeps the reservation rules above. (Seeds: an acted film's
// board — film-seeds.ts: its own lane.)
type Slot = { until: number; token: number };
const slotsOf = (lane: Lane): Slot[] => Array.from({ length: laneSlots(lane) }, () => ({ until: 0, token: 0 }));
const slots: Record<Lane, Slot[]> = { render: slotsOf("render"), story: slotsOf("story"), picture: slotsOf("picture"), desk: slotsOf("desk"), seeds: slotsOf("seeds"), edits: slotsOf("edits") };
// Whose job each lane is running right now (seat → how many — job-lanes.ts → seatOf): a member never holds two slots of one
// lane for the same kind of work; a film and a Creator video run side by side.
const runningFor: Record<Lane, Map<string, number>> = { render: new Map(), story: new Map(), picture: new Map(), desk: new Map(), seeds: new Map(), edits: new Map() };
/** A SECOND (third…) FILM STARTS ONLY WITH ROOM FOR IT: under this much memory in use (MB; RENDER_SLOT_MEM_MB). One
 *  film measured ~600 MB of 2,048 — a film beside it adds its waiting, not its encode (encodes take turns). */
const SLOT_MEM_CEILING_MB = Number(process.env.RENDER_SLOT_MEM_MB) || 1100;
async function roomForAnother(): Promise<boolean> {
  try {
    const { memoryNow } = await import("./memwatch.server");
    const m = memoryNow();
    // (the ceiling follows the server's own limit — 55% of it: 2 GB → ~1,130 MB, 4 GB after an upgrade → ~2,250 MB —
    //  unless RENDER_SLOT_MEM_MB says otherwise)
    const ceiling = process.env.RENDER_SLOT_MEM_MB ? SLOT_MEM_CEILING_MB : m.limitMb ? Math.round(m.limitMb * 0.55) : SLOT_MEM_CEILING_MB;
    return (m.usedMb ?? m.nodeMb) < ceiling;
  } catch { return false; }
}
// When each member last had a job START in each lane — members take turns
// (job-lanes.ts → takeTurns). In memory: a restart only forgets whose turn it was.
const lastServed: Record<Lane, Map<string, number>> = { render: new Map(), story: new Map(), picture: new Map(), desk: new Map(), seeds: new Map(), edits: new Map() };

/** WHERE A WAITING JOB STANDS: how many jobs will start before it in its lane (job-lanes.ts →
 *  aheadInLine). A piece that has not begun was shown as "Rendering · ~3 min left", counting down an
 *  estimate for a render nobody had started — and then "still rendering" for as long as somebody else's
 *  film took. The Archive can now say what is true: "In line · 2 ahead of you". Asked only for jobs that
 *  are waiting; null = could not be worked out (the card then just says it is in line). */
export async function placesInLine(jobs: Array<{ id: string; type: string; payload?: string | null }>): Promise<Map<string, number | null>> {
  const out = new Map<string, number | null>();
  for (const lane of LANES) {
    const mine = jobs.filter((j) => laneOf(j.type, j.payload) === lane);
    if (!mine.length) continue;
    try {
      const inLane = laneWhere(lane) as Prisma.JobWhereInput;
      const [waiting, inHand] = await Promise.all([
        db.job.findMany({
          where: { status: "PENDING", attempts: { lt: MAX_ATTEMPTS }, OR: [{ runAt: null }, { runAt: { lte: new Date() } }], ...inLane },
          orderBy: { createdAt: "asc" },
          take: LANE_LOOKAHEAD,
          select: { id: true, shopId: true, createdAt: true },
        }),
        db.job.count({ where: { status: "IN_PROGRESS", ...inLane } }),
      ]);
      for (const j of mine) out.set(j.id, aheadInLine(j.id, waiting, lastServed[lane], inHand));
    } catch {
      for (const j of mine) out.set(j.id, null);
    }
  }
  return out;
}

/** Which lanes have a job in hand right now — for the status page. */
export function lanesHeld(): Record<Lane, boolean> {
  const now = Date.now();
  const held = (l: Lane) => slots[l].some((s) => now < s.until);
  return { render: held("render"), story: held("story"), picture: held("picture"), desk: held("desk"), seeds: held("seeds"), edits: held("edits") };
}
/** How many slots of each lane are in use right now, of how many — for the status page. */
export function laneSlotsInUse(): Record<Lane, string> {
  const now = Date.now();
  const use = (l: Lane) => `${slots[l].filter((s) => now < s.until).length}/${slots[l].length}`;
  return { render: use("render"), story: use("story"), picture: use("picture"), desk: use("desk"), seeds: use("seeds"), edits: use("edits") };
}

// Pre-paid generations (tokens spent at enqueue — Studio pieces AND questline
// drops, which are charged per-piece on accept) get their tokens BACK if the
// job burns through every retry — a server-side failure is never the
// merchant's bill. Retrying a refunded piece re-charges (Studio retry button
// and questline retrySlot both), so it's always one spend per piece.
export const REFUND_BY_TYPE: Record<string, number> = {
  GENERATE_VIDEO_AD: TOKEN_COST.video,
  EDIT_VIDEO: TOKEN_COST.videoEdit,
  GENERATE_IMAGE_AD: TOKEN_COST.image,
  GENERATE_SONG: TOKEN_COST.music,
  GENERATE_BLOG_POST: TOKEN_COST.blog,
  // The boost service fee is charged up front too, and a launch that burns
  // through its retries left the merchant 25 tokens down with no campaign to
  // show for it — refundPrepaidOnce bailed out because this type was missing.
  LAUNCH_CAMPAIGN: TOKEN_COST.boost,
  FORGE_CUSTOM_AVATAR: TOKEN_COST.avatarForge,
  // (the film editor's paid takes — film-edit-price.ts: what was charged rides in chargedTokens; this is its floor)
  REGEN_SHOT: 10,
};

/** Keep the merchant’s chosen product page ON the finished piece.
 *
 * The Studio says twice that "the product page rides along to the post, so
 * shoppers land straight on the buy page", and the /go turnstile needs it: its
 * only other route is matching the title against the mirrored catalogue, and
 * when that misses it falls back to the shop domain — which for a web account
 * is a synthetic host that does not resolve.
 *
 * Stamped here rather than threaded through seven generator signatures: this is
 * the one place that has both the payload and the new asset id, so every
 * pipeline is covered by one write. Conditional, like every other writer of
 * this blob. */
async function stampProductUrl(assetId: string | undefined, payload: Record<string, unknown>): Promise<void> {
  const url = typeof payload.productUrl === "string" ? payload.productUrl : "";
  if (!assetId || !/^https?:\/\//i.test(url)) return;
  try {
    for (let attempt = 0; attempt < 3; attempt++) {
      const fresh = await db.asset.findUnique({ where: { id: assetId }, select: { metaJson: true } });
      if (!fresh) return;
      let meta: Record<string, unknown> = {};
      try { meta = JSON.parse(fresh.metaJson || "{}"); } catch { /* fresh */ }
      if (meta.productUrl === url) return;
      meta.productUrl = url;
      const done = await db.asset.updateMany({
        where: { id: assetId, metaJson: fresh.metaJson },
        data: { metaJson: JSON.stringify(meta) },
      });
      if (done.count === 1) return;
    }
  } catch (e) {
    console.error("[queue] could not stamp the product url (non-fatal):", e);
  }
}

/** A forge job that dies terminally must not leave its card spinning.
 *
 * custom-avatars marks its own row failed from inside its catch, which covers
 * everything that throws in the forge — but not a process killed mid-render, and
 * not a failure of that very update. The row then keeps its default "forging"
 * status forever: the merchant sees "Forging… 4h elapsed", is never told it
 * failed (they were refunded, but nothing says so), and one of their twelve
 * presenter slots is gone with no way out.
 *
 * The status filter is load-bearing. Without it, orphan-reclaim racing a forge
 * that has just written "ready" would destroy a presenter that was delivered. */
async function markForgeFailed(job: { type: string; payload: string }, reason: string): Promise<void> {
  if (job.type !== "FORGE_CUSTOM_AVATAR") return;
  try {
    const id = (JSON.parse(job.payload) as { customAvatarId?: string }).customAvatarId;
    if (!id) return;
    await db.customAvatar.updateMany({
      where: { id, status: "forging" },
      data: { status: "failed", error: reason.slice(0, 500) },
    });
  } catch { /* never fatal */ }
}

/** Give back what a photo edit cost when the model did not make it (the asset is marked `declined` by
 *  editImage — edit-check.ts). The job itself SUCCEEDS: the result is shown, with the reason.
 *
 *  Same order as every other mid-job credit here (engine-reconcile.server.ts): CLAIM in the payload, then
 *  credit, then record the amount — so a crash between the steps can lose a refund (loud, recoverable) but
 *  can never pay one twice, and a later terminal failure subtracts what already went back. A free make has
 *  nothing to return. Never throws: a refund that fails must not fail an edit that was delivered. */
async function returnDeclinedEdit(o: { assetId: string; shopId: string; jobType: string; payload: Record<string, unknown> }): Promise<void> {
  try {
    const p = o.payload;
    if (p.freeGen || !p.prePaid || p.ckDeclinedRefunded) return;
    const asset = await db.asset.findUnique({ where: { id: o.assetId }, select: { metaJson: true } });
    let meta: Record<string, unknown> = {};
    try { meta = JSON.parse(asset?.metaJson || "{}") as Record<string, unknown>; } catch { /* not ours to judge */ }
    if (meta.declined !== true) return;
    const charged = typeof p.chargedTokens === "number" && p.chargedTokens > 0 ? p.chargedTokens : REFUND_BY_TYPE[o.jobType] || 0;
    const jobId = typeof p.__jobId === "string" ? p.__jobId : "";
    if (charged <= 0 || !jobId) return;
    const { checkpointJob } = await import("./ugc-ad-pipeline.server");
    await checkpointJob(jobId, { ckDeclinedRefunded: true }); // claim BEFORE crediting
    p.ckDeclinedRefunded = true;
    try {
      await refundTokens(o.shopId, charged, typeof p.chargedFromExtra === "number" ? p.chargedFromExtra : 0);
      await checkpointJob(jobId, { ckDeclinedRefundedAmount: charged });
      p.ckDeclinedRefundedAmount = charged;
      // The note on the piece ("tokens returned") is written against the blob it was READ from — the
      // standing rule (tests/no-blind-writes): a write that lost a race re-reads and tries again, it
      // never puts an old copy back over somebody else's change (a share link, a keep, a caption).
      let raw = asset?.metaJson ?? "{}";
      for (let k = 0; k < 3; k++) {
        let cur: Record<string, unknown> = {};
        try { cur = JSON.parse(raw || "{}") as Record<string, unknown>; } catch { /* a blob nobody can read is replaced */ }
        const noted = await db.asset.updateMany({ where: { id: o.assetId, metaJson: raw }, data: { metaJson: JSON.stringify({ ...cur, tokensReturned: charged }) } });
        if (noted.count > 0) break;
        const again = await db.asset.findUnique({ where: { id: o.assetId }, select: { metaJson: true } });
        if (!again) break; // the piece was deleted meanwhile: the tokens are back, there is nothing to note
        raw = again.metaJson;
      }
      console.log(`[photo-edit] edit not made by the model — ${charged} tokens returned to shop ${o.shopId}`);
    } catch (e) {
      console.error(`[photo-edit] DECLINED-EDIT REFUND FAILED after being claimed — shop ${o.shopId} is owed ${charged} tokens: `, e instanceof Error ? e.message.slice(0, 200) : e);
    }
  } catch (e) {
    console.error("[photo-edit] could not settle a declined edit:", e instanceof Error ? e.message.slice(0, 200) : e);
  }
}

/** A FILM MADE ON A CHEAPER ENGINE THAN IT WAS QUOTED ON gets the difference back (2026-12-14 — the owner: "Engine type
 *  will need to change the specific token costs"; film-engine-costs.ts → engineRefundOwed: the film's own quoted seconds at
 *  the rate of the engine that really ran — read off the finished piece's record, ranEngineOf). Made on a DEARER engine
 *  (a lean film that fell back to today's engine): nothing more is taken — a film is never charged above its quote.
 *  The same order as every mid-job credit here: CLAIM, credit, then record the amount — refundPrepaidOnce subtracts it.
 *  Never throws: a film that was delivered is not failed by its settling. */
async function settleFilmEngine(o: { assetId: string; shopId: string; payload: Record<string, unknown> }): Promise<void> {
  try {
    const p = o.payload;
    if (p.freeGen || !p.prePaid || p.ckFilmEngineRefunded || typeof p.quotedEngine !== "string") return;
    const jobId = typeof p.__jobId === "string" ? p.__jobId : "";
    const charged = typeof p.chargedTokens === "number" ? p.chargedTokens : 0;
    if (!jobId || !(charged > 0)) return;
    const asset = await db.asset.findUnique({ where: { id: o.assetId }, select: { metaJson: true } });
    let meta: Record<string, unknown> = {};
    try { meta = JSON.parse(asset?.metaJson || "{}") as Record<string, unknown>; } catch { /* a record nobody can read says nothing */ }
    const ran = ranEngineOf(meta);
    // (…and a story that came out shorter than its quote is worth the seconds it runs — film-engine-costs.ts → ranSecondsOf)
    // (a music video: the scenes its engine did not make, at the two rates' difference — mv-engine.ts)
    const owed = meta.kind === "musicvideo" ? mvRefundOwed({ engine: meta.mvEngine, backupSeconds: meta.backupSeconds, charged }) : engineRefundOwed({ charged, seconds: Number(p.quotedSeconds) || 0, quoted: p.quotedEngine, ran, delivered: ranSecondsOf(meta), moved: movedSecondsOnRecord(meta) }, tokensAt);
    // WHAT WAS SETTLED IS WRITTEN ON THE PIECE (2026-12-14): quoted on what for how long, what ran, how long it runs,
    // how much of it moved, what was charged and what went back — read by operators at /web/archive?timing=<id>.
    // Written against the blob it was READ from (tests/no-blind-writes): a write that lost a race re-reads and tries
    // again. A record that cannot be written costs the film nothing.
    const record = async (refunded: number) => {
      try {
        const settled = { quotedEngine: p.quotedEngine, quotedSeconds: Number(p.quotedSeconds) || 0, ran, ranSeconds: ranSecondsOf(meta), movedSeconds: movedSecondsOnRecord(meta), charged, refunded };
        for (let k = 0; k < 3; k++) {
          const now = await db.asset.findUnique({ where: { id: o.assetId }, select: { metaJson: true } });
          if (!now) return; // the piece was deleted meanwhile
          let m: Record<string, unknown> = {};
          try { m = JSON.parse(now.metaJson || "{}") as Record<string, unknown>; } catch { return; }
          const noted = await db.asset.updateMany({ where: { id: o.assetId, metaJson: now.metaJson }, data: { metaJson: JSON.stringify({ ...m, settled }) } });
          if (noted.count > 0) return;
        }
      } catch { /* the film is delivered either way */ }
    };
    if (!(owed > 0)) { await record(0); return; }
    const { checkpointJob } = await import("./ugc-ad-pipeline.server");
    await checkpointJob(jobId, { ckFilmEngineRefunded: true }); // claim BEFORE crediting
    p.ckFilmEngineRefunded = true;
    try {
      await refundTokens(o.shopId, owed, typeof p.chargedFromExtra === "number" ? p.chargedFromExtra : 0);
      await checkpointJob(jobId, { ckFilmEngineRefundedAmount: owed });
      p.ckFilmEngineRefundedAmount = owed;
      await record(owed);
      console.log(`[film] quoted on ${p.quotedEngine} for ${p.quotedSeconds}s, made on ${ran}${ranSecondsOf(meta) ? ` and runs ${ranSecondsOf(meta)}s` : ""} — ${owed} tokens returned to shop ${o.shopId}`);
    } catch (e) {
      console.error(`[film] ENGINE REFUND FAILED after being claimed — shop ${o.shopId} is owed ${owed} tokens: `, e instanceof Error ? e.message.slice(0, 200) : e);
    }
  } catch (e) {
    console.error("[film] could not settle a film's engine:", e instanceof Error ? e.message.slice(0, 200) : e);
  }
}

/** Refund a terminally-failed pre-paid job EXACTLY ONCE. The payload is
 *  rewritten first (prePaid→false, refunded→true) so a second terminal
 *  failure — or the archive's free retry failing again — can never mint
 *  tokens, and so the archive knows a re-run must be re-charged. */
async function refundPrepaidOnce(job: { id: string; shopId: string; type: string; payload: string }): Promise<void> {
  try {
    // Re-fetch: the claimed copy is stale — pipelines checkpoint ck* keys into
    // the payload mid-run, and rewriting from the stale copy would erase them.
    const fresh = await db.job.findUnique({ where: { id: job.id }, select: { payload: true } });
    const before = (fresh ?? job).payload;
    const p = JSON.parse(before) as Record<string, unknown>;
    // A FREE gen (Helpurr's free-tier taste) is prePaid with chargedTokens:0 — nothing
    // was spent, so there is nothing to refund. Without this, chargedTokens 0 would
    // fall through to REFUND_BY_TYPE and try to credit the real cost — harmless for a
    // truly planless shop (refundTokens no-ops with no Plan row) but wrong for a
    // lapsed (active:false) plan, where it would mint tokens onto the dead row.
    if (p.freeGen) return;
    if (!p.prePaid || !REFUND_BY_TYPE[job.type]) return;
    p.prePaid = false;
    p.refunded = true;

    // CLAIM THE REFUND — reading the flag is not holding it.
    //
    // TWO paths reach here for the same job. reclaimOrphanJobs refunds a row it
    // finds stuck past its ceiling with its retries spent, and
    // processNextJob's catch refunds when a run terminally fails — and both can
    // fire for one job, because "stuck past the ceiling" and "still genuinely
    // rendering" are the same state from outside. The prePaid flag was the
    // exactly-once guard, but it was READ and then written with two awaits in
    // between, on an event loop the worker and the routes share. Both readers
    // saw prePaid true, both wrote, both refunded: 150 tokens minted from one
    // failed video.
    //
    // Pinning the payload we decided from makes the flip a single atomic step,
    // so exactly one caller owns the refund and the other returns having done
    // nothing. It also correctly loses to a checkpoint written in between —
    // that payload is not the one we read, so we re-enter through the caller
    // rather than clobbering it.
    const claimed = await db.job.updateMany({
      where: { id: job.id, payload: before },
      data: { payload: JSON.stringify(p) },
    });
    if (claimed.count !== 1) return; // someone else is refunding this one
    // Refund what was ACTUALLY charged (engine surcharges ride in chargedTokens)
    // MINUS anything a mid-run engine-downgrade reconcile already paid back.
    // That reconcile records ckEngineRefundedAmount only after its credit
    // lands, so subtracting it here is exactly the amount still owed — without
    // it, a job that downgraded its engine and then failed terminally refunded
    // the surcharge a second time (chargedTokens AND the 75 already returned).
    const charged = typeof p.chargedTokens === "number" && p.chargedTokens > 0 ? p.chargedTokens : REFUND_BY_TYPE[job.type];
    const alreadyRefunded =
      (typeof p.ckEngineRefundedAmount === "number" && p.ckEngineRefundedAmount > 0 ? p.ckEngineRefundedAmount : 0) +
      // Same subtraction for the aspect-ratio reconcile (video-generation.ts):
      // it also records its amount only after the credit lands, so a video that
      // aspect-refunded and then terminal-failed must not refund it twice.
      (typeof p.ckAspectRefundedAmount === "number" && p.ckAspectRefundedAmount > 0 ? p.ckAspectRefundedAmount : 0) +
      // …and for a photo edit the model did not make (returnDeclinedEdit, above): already given back.
      (typeof p.ckDeclinedRefundedAmount === "number" && p.ckDeclinedRefundedAmount > 0 ? p.ckDeclinedRefundedAmount : 0) +
      // …and for a found-footage film that came back as one take (footage-film.server.ts → settle): the difference went back.
      (typeof p.ckShortRefundedAmount === "number" && p.ckShortRefundedAmount > 0 ? p.ckShortRefundedAmount : 0) +
      // …and for a film made on a cheaper engine than it was quoted on (settleFilmEngine, above): the difference went back.
      (typeof p.ckFilmEngineRefundedAmount === "number" && p.ckFilmEngineRefundedAmount > 0 ? p.ckFilmEngineRefundedAmount : 0);
    const amount = Math.max(0, charged - alreadyRefunded);
    try {
      // chargedFromExtra records which bucket the spend came out of, so the
      // refund lands back where the money actually was. Reduced by the engine
      // reconcile's share: refundTokens credits the purchased bucket first, so
      // whatever the reconcile already returned came out of this figure.
      const chargedFromExtra = typeof p.chargedFromExtra === "number" ? p.chargedFromExtra : 0;
      const backToExtra = Math.max(0, chargedFromExtra - alreadyRefunded);
      await refundTokens(job.shopId, amount, backToExtra);
    } catch (e) {
      // The flags are written BEFORE the refund on purpose (see above) so a
      // second terminal failure can't mint tokens. But that made a failed
      // refund invisible AND permanent: the job now claims it was refunded,
      // the merchant keeps the charge, and the Archive's retry button charges
      // them a second time for the same piece. Put the flags back so the state
      // matches reality and the next terminal failure can try again.
      try {
        // Restore onto the CURRENT payload, not the copy we parsed: a pipeline
        // may have checkpointed while the refund was in flight, and writing our
        // stale object back would erase it and re-run paid work on the retry.
        const now = await db.job.findUnique({ where: { id: job.id }, select: { payload: true } });
        const back = JSON.parse(now?.payload ?? JSON.stringify(p)) as Record<string, unknown>;
        back.prePaid = true;
        back.refunded = false;
        // Conditional even here: a pipeline stage can checkpoint between the
        // re-read above and this write, and clobbering that would re-run paid
        // work on the retry.
        await db.job.updateMany({ where: { id: job.id, payload: now?.payload }, data: { payload: JSON.stringify(back) } });
      } catch { /* leave the flags set rather than risk a double refund */ }
      throw e;
    }
    console.log(`[worker] refunded ${amount} tokens for failed ${job.type} (${job.id})`);
  } catch (e) {
    // Never fatal — but never silent either. A merchant is out of pocket here.
    console.error(`[worker] REFUND FAILED for ${job.type} (${job.id}) — merchant may have been charged for nothing:`, e);
  }
}

/** Advance the questline that spawned this job, if any. Lazy import avoids a
 *  circular dependency (questlines.server → job-queue for enqueueJob). */
async function maybeTickQuestline(payload: Record<string, unknown>, shopId: string, ok = true, assetId?: string): Promise<void> {
  const qid = payload.questlineId as string | undefined;
  const okey = payload.objectiveKey as string | undefined;
  if (!qid) return;
  const slotIdx = typeof payload.slotIdx === "number" ? (payload.slotIdx as number) : undefined;
  const { onQuestlineObjectiveDone } = await import("./questlines.server");
  await onQuestlineObjectiveDone(qid, okey, shopId, slotIdx, ok, assetId);
}

/** Jobs claimed by a process that died (deploy/restart) stay IN_PROGRESS
 *  forever and look "stuck rendering" to the merchant. Reclaim them: back to
 *  PENDING if they have attempts left, else FAILED with a clear reason.
 *  Called at worker boot (with a short grace) and every minute for anything
 *  stuck past the ceiling (worker.server.ts → STUCK_MS: five minutes, now that
 *  every running job's row is written once a minute — job-beat.ts). */
export async function reclaimOrphanJobs(olderThanMs = 0): Promise<void> {
  const cutoff = new Date(Date.now() - olderThanMs);
  const scanned = await db.job.findMany({
    where: { status: "IN_PROGRESS", updatedAt: { lt: cutoff } },
  });
  // A PROCESS NEVER REAPS ITS OWN LIVE JOB (job-beat.ts → jobsHere). Its row can only look this old if its beats
  // are not landing — the database is struggling — and bouncing a render this very process is paying for back to
  // the line would render it a second time beside itself. Said in the log: a beat that keeps failing is worth
  // seeing. (A job past its lane's ceiling no longer beats, and is kept only on the terms every job had before the
  // beat — twenty-five minutes unwritten (job-beat.ts → OVERRAN_STUCK_MS): the slot running out lets the next job
  // start beside it, it never said the job was dead. Past that, the reaper may have it.)
  const { orphans: stuck, ours, overran } = splitOwn(scanned);
  for (const j of ours) console.warn(`[worker] job ${j.id} (${j.type}) has not been written for ${Math.round((Date.now() - j.updatedAt.getTime()) / 60_000)} min, but this process is running it — its beat is not landing; left alone`);
  for (const j of overran) console.warn(`[worker] job ${j.id} (${j.type}) has run past its lane's slot and has not been written for ${Math.round((Date.now() - j.updatedAt.getTime()) / 60_000)} min — still running here; left alone until 25 min`);
  let reclaimed = 0;
  for (const j of stuck) {
    // Count restart-reclaims in the payload, SEPARATELY from attempts. A deploy
    // or OOM restart is not a genuine render failure and must not eat the
    // MAX_ATTEMPTS budget — three deploys during one render used to mark it
    // FAILED with the work checkpointed and perfectly fine. A job that truly
    // can never finish still terminates, via the reclaim cap.
    // (a payload that isn't JSON is left as it is, its count at 0)
    //
    // A CRASH LOOP ENDS AFTER TWO TRIES (job-stall.ts — 2026-11-25: one told story's cut ran the server out of
    // memory four times, 28 minutes apart, each restart killing every other member's render with it). Handed back
    // again with the very checkpoints it had when it was last handed back = no progress = a stall; the second stall
    // in a row is a loop, and the job is failed and refunded here instead of being tried a third time.
    const { payload: bumpedPayload, reclaims, stall } = onReclaim(j.payload);
    const looped = !!stall?.stuck;
    const dead = j.attempts >= MAX_ATTEMPTS || reclaims >= MAX_RECLAIMS || looped;
    const why = looped ? STALLED_REASON : "Interrupted by a server restart — hit ROLL CAMERA to try again.";
    // CONDITIONAL write, pinned to the SNAPSHOT updatedAt: the row is only ours
    // if it's STILL IN_PROGRESS *and* nothing has written since the scan. The
    // scan is a snapshot — a render that checkpointed (its heartbeat) or
    // finished a second later would otherwise be flipped to FAILED *and
    // refunded* while its asset shipped (free video), or bounced to PENDING and
    // re-rendered on our dime. A moved updatedAt means it's alive — hands off.
    // On a reclaim-to-PENDING we also hand back the attempt the dead process's
    // claim burned, so the resume doesn't count against the budget, and persist
    // the bumped reclaim counter. A row ended here leaves WITHOUT the stall rule's marks (job-stall.ts →
    // withoutStallMarks): a retry from the Archive keeps the payload, and must start its count afresh.
    const claimed = await db.job.updateMany({
      where: { id: j.id, status: "IN_PROGRESS", updatedAt: j.updatedAt },
      data: dead
        ? { status: "FAILED", lastError: why, payload: withoutStallMarks(j.payload) }
        : { status: "PENDING", attempts: Math.max(0, j.attempts - 1), payload: bumpedPayload },
    });
    if (claimed.count !== 1) continue; // completed, checkpointed, or taken by another instance — hands off
    reclaimed++;
    // (the operator's log says which job looped, what kind, and the step it could not get past)
    if (looped && stall) console.error(stalledLog({ id: j.id, type: j.type, after: stall.after, reclaims: reclaims + 1 }));
    // (…and which were handed back after their process said a deploy stopped them — job-stall.ts → A DEPLOY IS NOT A STALL)
    if (stall?.stopped && !dead) console.log(`[worker] job ${j.id} (${j.type}) handed back after a ${stall.stopped} stopped it — not counted as a stall (restart ${reclaims + 1})`);
    // Terminal death via orphan-reclaim refunds exactly like a terminal
    // failure inside processNextJob — the merchant never pays for a
    // restart-killed render (companion forges included).
    if (dead) {
      await refundPrepaidOnce(j);
      await markForgeFailed(j, looped ? "It stopped twice at the same step — forge it again." : "Interrupted by a server restart — forge it again.");
      // A questline slot must be told too. processNextJob's terminal path calls
      // this; the orphan-reclaim path did not, so a restart-killed drop left
      // its slot SCHEDULED forever — postDueSlots only ever publishes READY, so
      // the drop silently never posted, and a later abandonQuestline refunded
      // that same still-SCHEDULED slot a second time.
      try { await maybeTickQuestline(JSON.parse(j.payload), j.shopId, false); } catch { /* non-fatal */ }
      if (j.type === "FORGE_COMPANION") {
        try { await refundTokens(j.shopId, 1); } catch { /* non-fatal */ }
      }
    }
  }
  if (reclaimed) console.log(`[worker] reclaimed ${reclaimed} orphaned job(s)`);
}

export async function enqueueJob(
  shopId: string,
  type: string,
  payload: Record<string, unknown>,
  runAt?: Date // scheduled drip jobs (campaign calendar) wait until this time
): Promise<string> {
  const job = await db.job.create({
    data: {
      shopId,
      type: type as any,
      payload: JSON.stringify(await withLane(type, payload)),
      runAt: runAt ?? null,
    },
  });
  queuedHere.getStore()?.push(job.id);
  return job.id;
}

/** WHICH JOBS A REQUEST STARTED. A page that queues a piece and then waits for it has to know which job
 *  is its own — and the Studio's action has a dozen branches that queue, none of which said. Run the
 *  request's work inside this and every job queued by it, however deep, is on the list that comes
 *  back. (Guessing afterwards from "the newest job of that kind" was tried first and failed on the live
 *  site the same hour: the list the page held was still the one from before the action.) */
const queuedHere = new AsyncLocalStorage<string[]>();
export async function collectingJobs<T>(work: () => Promise<T>): Promise<{ result: T; jobIds: string[] }> {
  const jobIds: string[] = [];
  const result = await queuedHere.run(jobIds, work);
  return { result, jobIds };
}

/** WHICH LANE A VIDEO JOB RUNS IN IS DECIDED HERE, ONCE, WHEN IT IS QUEUED (job-lanes.ts → STORY_MARK).
 *  A narrated story or a faceless video gets `__lane: "story"`; anything else carries no mark, and a
 *  payload queued again (a retry from the Archive) is decided again rather than trusted. The test is
 *  storyKindOf — the same two conditions runJob dispatches on. */
async function withLane(type: string, payload: Record<string, unknown>): Promise<Record<string, unknown>> {
  if (type !== "GENERATE_VIDEO_AD") return payload;
  const { __lane: _decidedBefore, ...rest } = payload;
  try {
    const narrates = rest.contentType === "film" && rest.filmMode === "narrated"
      ? (await import("./film-engine.server")).canNarrate
      : () => false;
    return storyKindOf(rest, narrates) ? { ...rest, __lane: "story" } : rest;
  } catch {
    return rest; // could not tell: the careful lane
  }
}


/** A PROCESS TOLD TO STOP STARTS NOTHING NEW (2026-11-25). Called by the worker on SIGTERM — Render stops the old
 *  process that way on a deploy, then ends it 30 seconds later. From here on no job is claimed in this process (a
 *  paid step started now would be cut off mid-way and paid for again by the next process). The jobs it is running are
 *  let be — one may still finish in the time left — and each gets the stop mark (job-stall.ts → A DEPLOY IS NOT A
 *  STALL), written conditionally, its status untouched, given `deadlineMs` at most: it never holds the end up. */
export async function stopTakingJobs(by = "deploy", deadlineMs = STOP_MARK_DEADLINE_MS): Promise<{ running: string[]; marked: string[] | null }> {
  stopSwitch.stop(by);
  // (every job still running here — one past its lane's slot is stopped by this deploy all the same)
  const running = jobsHere.all();
  if (!running.length) return { running, marked: [] };
  const marked = await settleWithin(
    markStopped(
      running,
      {
        read: (id) => db.job.findUnique({ where: { id }, select: { status: true, payload: true } }),
        // conditional on the row as read: still IN_PROGRESS, its payload unchanged since — the status is never written
        write: async (id, before, next) => (await db.job.updateMany({ where: { id, status: "IN_PROGRESS", payload: before }, data: { payload: next } })).count,
      },
      by,
      new Date(),
    ),
    deadlineMs,
  ).catch(() => null);
  return { running, marked };
}

export async function processNextJob(lane: Lane): Promise<boolean> {
  // (a process told to stop claims nothing: stopTakingJobs, above)
  if (stopSwitch.stopped()) return false;
  // ONE job at a time IN THIS LANE, PROCESS-WIDE — and for the render lane that
  // is the original rule: the tick deadline can start a second tick while a
  // render is still going; without this guard that tick claimed the NEXT queued
  // video and ran two ffmpeg+model renders at once — the memory spike that
  // exceeded Render's limit and OOM-restarted the whole instance. Reserve the
  // slot SYNCHRONOUSLY, before the first await below, so two ticks interleaving
  // on that await cannot both pass this check. The slot is time-bounded (see
  // RENDER_SLOT_MS), so even a job that never settles frees it to a fresh tick
  // rather than wedging the lane forever.
  // (the lane's first free slot; none free → nothing to do here. A slot past the first only with memory to spare —
//  checked after the reservation, so two ticks can never both pass on the same free slot)
  const free = slots[lane].findIndex((s) => Date.now() >= s.until);
  if (free < 0) return false;
  const slot = slots[lane][free];
  const myToken = ++slot.token;
  slot.until = Date.now() + RENDER_SLOT_MS;
  if (free > 0 && !(await roomForAnother())) {
    if (slot.token === myToken) slot.until = 0;
    return false;
  }
  try {
    // (a job that legitimately runs longer than the ceiling holds the slot for as long as it may take — and only
    //  while this reservation is still the slot's own: claimAndRunOneJob → A LONG FILM HOLDS ITS LANE)
    // (…and the job beats, and is kept from the reaper, for exactly as long as the slot is its own: job-beat.ts)
    return await claimAndRunOneJob(lane, (ms) => { if (slot.token === myToken) slot.until = Math.max(slot.until, Date.now() + ms); }, () => slot.token === myToken && Date.now() < slot.until);
  } finally {
    // Release only if we still own the slot — a newer tick may have taken it
    // after ours expired, and clearing it then would let a third job overlap.
    if (slot.token === myToken) slot.until = 0;
  }
}

async function claimAndRunOneJob(lane: Lane, hold: (ms: number) => void = () => undefined, held: () => boolean = () => true): Promise<boolean> {
  // Candidates only — the read is NOT the claim. Two overlapping worker ticks
  // (or two instances mid-deploy) both selected the same PENDING row here and
  // both ran it: the same paid video rendered TWICE and created two assets.
  // Only this lane's kinds of job, enough of them to see past one member's
  // batch, tried in turn-taking order (job-lanes.ts → claimNext).
  //
  // Claim by CONDITIONAL update: only the caller whose updateMany reports
  // count === 1 flipped PENDING → IN_PROGRESS, so exactly one worker owns the
  // job. Losers move on to the next candidate.
  let job = await claimNext(
    lane,
    {
      waiting: (inLane, take) =>
        db.job.findMany({
          where: {
            status: "PENDING",
            attempts: { lt: MAX_ATTEMPTS },
            OR: [{ runAt: null }, { runAt: { lte: new Date() } }],
            ...(inLane as Prisma.JobWhereInput),
          },
          orderBy: { createdAt: "asc" },
          take,
        }),
      claim: async (id) =>
        (await db.job.updateMany({
          where: { id, status: "PENDING" },
          data: { status: "IN_PROGRESS", attempts: { increment: 1 } },
        })).count === 1,
    },
    lastServed[lane],
    Date.now(),
    new Set(runningFor[lane].keys()),
  );
  if (!job) return false; // nothing waiting, or everything visible was taken by someone else
  const shop = seatOf(job);
  runningFor[lane].set(shop, (runningFor[lane].get(shop) ?? 0) + 1);
  try {
    return await claimedRun(lane, job, hold, held);
  } finally {
    const n = (runningFor[lane].get(shop) ?? 1) - 1;
    if (n > 0) runningFor[lane].set(shop, n); else runningFor[lane].delete(shop);
  }
}

async function claimedRun(lane: Lane, job: Job, hold: (ms: number) => void, held: () => boolean): Promise<boolean> {

  // Claimed in the very moment the process was told to stop (the claim was in flight): handed straight back,
  // untouched, its try returned — the next process starts it.
  if (stopSwitch.stopped()) {
    await db.job.updateMany({ where: { id: job.id, status: "IN_PROGRESS", attempts: job.attempts + 1 }, data: { status: "PENDING", attempts: { decrement: 1 } } }).catch(() => undefined);
    return false;
  }

  // EVERY RUNNING JOB BEATS (job-beat.ts — 2026-11-25: a member's piece sat 25 minutes "in progress" with nothing
  // running after a crash, because a live job could go that long without writing its row). From the claim to the
  // last write about it, the worker writes this row's updatedAt once a minute — nothing else, and only while it is
  // IN_PROGRESS — so the reaper's ceiling can be five minutes; and this process keeps the job from its own reaper.
  // Both for as long as the lane's slot is this job's (`held`): past it the job counts as wedged, and is let go.
  // Ended in runBeating's finally on EVERY way out: done, failed, paused, handed to another lane.
  const claimed = job;
  const jobId = claimed.id;
  return await runBeating(jobId, () => runClaimedJob(lane, claimed, hold), {
    touch: () => db.job.updateMany({ where: { id: jobId, status: "IN_PROGRESS" }, data: { updatedAt: new Date() } }),
    alive: held,
    onFail: (e, inARow) => {
      if (inARow === 1 || inARow % 6 === 0) console.error(`[worker] job ${jobId}: its beat did not land (${inARow} in a row) — trying again every 10 s:`, e instanceof Error ? e.message.slice(0, 200) : e);
    },
  });
}

/** Everything after the claim: the job this process now owns, run to its end (claimAndRunOneJob beats meanwhile). */
async function runClaimedJob(lane: Lane, claimed: Job, hold: (ms: number) => void): Promise<boolean> {
  let job = claimed;

  // A LONG FILM HOLDS ITS LANE (2026-11-25, films up to five minutes — film-length.ts → laneMinutes). The slot is
  // given back after RENDER_SLOT_MS in case a render never settles, and the next tick then starts the next film
  // BESIDE it: two renders at once, the memory spike the slot exists to prevent. An acted film of 52 shots is two to
  // three hours of honest work (each shot also keeps its row written: reclaimOrphanJobs leaves it be), so such a
  // film holds the slot for as long as it may take. Any other job, and an acted film short enough for the ceiling,
  // as before. A process that dies takes its slot with it.
  try {
    const p = JSON.parse(job.payload) as Record<string, unknown>;
    if (job.type === "GENERATE_VIDEO_AD" && p.contentType === "film" && p.filmMode !== "narrated" && typeof p.filmScenes === "number") {
      const [{ filmTemplate }, { laneMinutes }] = await Promise.all([import("./film-engine.server"), import("./film-length")]);
      const t = filmTemplate(p.filmTemplate as string | undefined);
      if (t.dialogue && !t.sung && !t.lipSyncSinger) hold(laneMinutes("acted", p.filmScenes) * 60_000);
    }
  } catch { /* not a film we can read: the ceiling as before */ }

  // WHEN THIS ATTEMPT ACTUALLY STARTED.
  //
  // updatedAt cannot answer that. Every checkpoint a long pipeline writes
  // moves it — deliberately, since it doubles as the heartbeat that keeps
  // reclaimOrphanJobs from treating a live render as abandoned. But the
  // Archive read updatedAt as the render's start, so a merchant watching a
  // commercial saw the elapsed counter drop back to zero and the ETA climb
  // again every time it banked a finished beat.
  //
  // Stamped onto the payload AS IT IS NOW, not as it was when the line was read: between that read and
  // the claim a waiting job can be re-pointed (a corrected store address replaces a waiting import's —
  // web.studio), and writing the older copy back would undo the correction. Once claimed, nothing but
  // this run and its own checkpoints write the payload.
  try {
    const fresh = await db.job.findUnique({ where: { id: job.id }, select: { payload: true } });
    const p = JSON.parse(fresh?.payload ?? job.payload);
    p.__startedAt = new Date().toISOString();
    // A NEW RUN IS NOT LET OFF FOR AN OLD RUN'S DEPLOY: a stop mark still on the payload belongs to a run that ended
    // some other way after it was written (failed in the time it had left, paused, handed to another lane) — left on,
    // the reaper would forgive THIS run's first crash as a deploy (job-stall.ts → A DEPLOY IS NOT A STALL).
    for (const k of STOP_MARKS) delete p[k];
    const stamped = JSON.stringify(p);
    await db.job.update({ where: { id: job.id }, data: { payload: stamped } });
    job = { ...job, payload: stamped };
  } catch { /* payload is not JSON — nothing to stamp */ }

  try {
    const payload = JSON.parse(job.payload);
    payload.__jobId = job.id; // lets long pipelines checkpoint their progress

    // PAUSE HAS TO REACH THE QUEUE. Pausing a campaign only flipped the
    // questline's status; its already-queued drops kept their runAt and this
    // worker happily rendered every one of them — real render spend, on content
    // postDueSlots would then never publish, because it only scans ACTIVE. The
    // merchant pressed Pause and watched the machine carry on.
    //
    // Put the job back rather than failing it: a pause is temporary, and a
    // FAILED drop would refund and unravel a campaign the merchant intends to
    // resume. It re-checks on the next tick after the resume.
    if (typeof payload.questlineId === "string") {
      const owner = await db.questline.findUnique({
        where: { id: payload.questlineId },
        select: { status: true },
      });
      if (owner?.status === "PAUSED") {
        await db.job.update({
          where: { id: job.id },
          data: { status: "PENDING", attempts: { decrement: 1 }, runAt: new Date(Date.now() + 10 * 60_000) },
        });
        return true; // a tick was still spent; let the loop pull the next job
      }
    }

    // THE STORY LANE RUNS ONLY WHAT WILL BE RUN AS A STORY. The mark was written when the job was queued;
    // this asks the same question again with the payload in hand, so that a film can never run in the
    // story lane beside another film whatever was written. A job that fails the test loses its mark and
    // goes back to wait for the render lane (its try handed back).
    if (lane === "story") {
      const { canNarrate } = await import("./film-engine.server");
      if (!storyKindOf(payload, canNarrate)) {
        const { __lane: _mark, __jobId: _id, ...unmarked } = payload;
        await db.job.updateMany({
          where: { id: job.id, status: "IN_PROGRESS" },
          data: { status: "PENDING", attempts: { decrement: 1 }, payload: JSON.stringify(unmarked) },
        });
        console.warn(`[worker] job ${job.id} was marked a story but is not one — handed to the render lane`);
        return true;
      }
    }

    // EVERYTHING THIS JOB DOES IS A JOB'S WORK (ffmpeg-turn.ts → asJob): its encodes wait their turn with
    // the other lanes'. While one of them waits or runs, the row is touched once a minute — a job standing
    // in line to encode is alive, and the reaper (5 minutes untouched = abandoned) must leave it alone.
    // (The job's own beat — claimAndRunOneJob → startBeat — says the same for the whole of the job; this one is
    //  kept beside it, a second voice for the stretch that was once the longest silence.)
    const { id: jobId, type: jobType, shopId: jobShop } = job;
    await asJob(
      () => runJob(jobType, jobShop, payload),
      () => db.job.updateMany({ where: { id: jobId, status: "IN_PROGRESS" }, data: { updatedAt: new Date() } }),
    );

    // Terminal write, guarded: while we were rendering, orphan-reclaim may have
    // decided this row was a corpse (it can only do that past its ceiling, and
    // — since every running job beats and a process never reaps its own,
    // job-beat.ts — only from another process, or once this job had overrun its
    // lane's slot and then gone 25 minutes unwritten) and already refunded it. Don't silently un-refund a job it
    // marked FAILED — but DO force a row it bounced back to PENDING to
    // COMPLETED, otherwise the finished, fully-paid render gets bought again.
    // ATTEMPT-SCOPED, not status-only. A claim increments attempts, so this
    // run's row carries attempts = job.attempts + 1. Past the reaper's
    // ceiling a SECOND run can re-claim the row (incrementing again), and a
    // status-only guard let this stale run write over that newer attempt's
    // live row — the cascade that left a PENDING row at attempts = MAX, which
    // the candidate query (attempts < MAX) never picks up again: a zombie with
    // spent tokens, no render, no refund and no Retry. Pinning attempts means
    // only the run that currently owns the row can complete or fail it.
    const myAttempt = job.attempts + 1;
    const done = await db.job.updateMany({
      where: { id: job.id, status: "IN_PROGRESS", attempts: myAttempt },
      data: { status: "COMPLETED", processedAt: new Date() },
    });
    if (done.count !== 1) {
      const now = await db.job.findUnique({ where: { id: job.id }, select: { status: true } });
      console.warn(`[worker] job ${job.id} finished but was reclaimed (now ${now?.status}) — not re-running it`);
      // Force-complete the row if it is WAITING — never one a newer run has
      // already taken back to IN_PROGRESS (the status says which).
      //
      // This was also pinned to `attempts: myAttempt`, and since 2026-11-03 it
      // could not match: a reclaim hands the attempt BACK (attempts - 1), so the
      // bounced row never carried this run's number. A live job the reaper
      // bounced therefore finished, stayed PENDING, and was rendered again —
      // a second piece and a second provider bill (found by reading, 11-23).
      // A waiting row is being run by nobody, and this run has just delivered
      // its piece: whatever its attempt count, it is done.
      await db.job.updateMany({ where: { id: job.id, status: "PENDING" }, data: { status: "COMPLETED", processedAt: new Date() } });
    }
  } catch (e: unknown) {
    const lastError = e instanceof Error ? e.message : String(e);
    // A [NO-RETRY] error is terminal on the first attempt — retrying it just
    // burns the same COGS and (for a prePaid job) strands the refund behind the
    // attempt ceiling while the client's poll times out. Used by the Combine
    // presenter-hold: a product it can't reproduce won't reproduce on attempt 3.
    const noRetry = /\[NO-RETRY\]/.test(lastError || "");
    const nextStatus = noRetry || job.attempts + 1 >= MAX_ATTEMPTS ? "FAILED" : "PENDING";
    // STILL OURS? The success path ten lines above uses updateMany with a
    // status guard for exactly this hazard, and this branch was a bare
    // update. Once reclaimOrphanJobs has bounced a long render back to
    // PENDING — which it did on a 25-minute ceiling that a slow video could
    // genuinely cross, and can still do from another process, or to a job
    // that overran its lane's slot and then went 25 minutes unwritten — a second run picks the row up while the first is
    // still in flight. The first one then throws, walks in here, and marks
    // FAILED over the live attempt: the questline slot is stamped failed,
    // the merchant is refunded, and the render that is still going finishes
    // into an asset nobody paid for.
    const won =
      (await db.job.updateMany({
        where: { id: job.id, status: "IN_PROGRESS", attempts: job.attempts + 1 },
        data: { status: nextStatus, lastError },
      })).count === 1;
    if (!won) {
      const now = await db.job.findUnique({ where: { id: job.id }, select: { status: true } });
      console.warn(`[worker] job ${job.id} (${job.type}) failed but was already reclaimed (now ${now?.status}) — leaving it to the run that owns it: ${lastError}`);
      return true;
    }
    console.error(`Job ${job.id} (${job.type}) failed:`, lastError);
    // Out of retries → mark the questline slot FAILED (non-fatal), and refund
    // the token a custom companion cost so a server-busy failure is free.
    if (nextStatus === "FAILED") {
      try { await maybeTickQuestline(JSON.parse(job.payload), job.shopId, false); } catch { /* skip */ }
      if (job.type === "FORGE_COMPANION") {
        try { await refundTokens(job.shopId, 1); } catch { /* non-fatal */ }
      }
      await refundPrepaidOnce(job);
      await markForgeFailed(job, lastError);
    }
  }

  return true;
}

/** WHAT AN ACTED FILM IS MADE WITH — the options generateTestMovie gets, built from a job's payload. ONE builder: the film
 *  (GENERATE_VIDEO_AD) and its board of seeds (DRAW_FILM_SEEDS — film-seeds.ts) build theirs from these same lines, so a
 *  place's seed is drawn from exactly what the film would draw it from. */
type TestMovieOpts = Parameters<typeof import("./film-dialogue.server").generateTestMovie>[0];
async function testMovieOpts(shopId: string, payload: Record<string, unknown>): Promise<TestMovieOpts> {
  const ft = payload.filmTemplate as string | undefined;
  return {
    shopId,
    template: ft,
    topic: (payload.filmTopic as string) || (payload.topic as string) || "",
    sceneCount: typeof payload.filmScenes === "number" ? payload.filmScenes : undefined,
    section: (payload.section as string) || "creator",
    jobId: payload.__jobId as string | undefined,
    resume: {
      ckTreatment: (payload.ckTreatment as string | undefined) ?? (payload.approvedTreatment as string | undefined),
      ckCastRef: payload.ckCastRef as string | undefined,
      ckClips: payload.ckClips as string[] | undefined,
      ckLastStill: payload.ckLastStill as string | undefined,
      ckPanels: payload.ckPanels as string | undefined,
      ckMasters: payload.ckMasters as string | undefined,
      ckCastLooks: payload.ckCastLooks as string | undefined,
      // (THE BOARD'S SEEDS — film-seeds.ts: each place's print, and the faces the story invented as its first place
      //  showed them; absent on every film not made from a board, which is then made exactly as before)
      ckSeedPrints: payload.ckSeedPrints as string | undefined,
      ckFirstFaces: payload.ckFirstFaces as string | undefined,
    },
    // Per-scene storyboard frames the merchant generated + approved in the UI.
    approvedFrames: payload.approvedFrames as (string | null)[] | undefined,
    // Locked cast (face + voice per character) the merchant cast in the UI.
    cast: payload.cast as Array<{ name: string; faceUrl?: string | null; voiceId?: string | null; kind?: "person" | "cartoon" | "monster"; look?: string }> | undefined,
    // "Lock these voices": re-voice each line with the voice picked for that character.
    lockVoices: payload.filmLockVoices === true,
    castGenders: Array.isArray(payload.filmCastGenders) ? (payload.filmCastGenders as Array<{ name: string; gender: "m" | "f" }>) : undefined,
    // Captions on the finished film: "bold" / "subtitles" (unset = none).
    captions: typeof payload.filmCaptions === "string" ? payload.filmCaptions : undefined,
    // THE OUTFIT SWITCH (acted-staging.ts): "keep" their picture's clothes, or "story" — dressed for it
    outfits: typeof payload.filmOutfitMode === "string" ? payload.filmOutfitMode : undefined,
    // Swappable renderer: Kling 3 Omni is the DEFAULT (owner A/B win); "veo"
    // switches to premium Veo 3. Identical pipeline either way.
    dialogueEngine: payload.dialogueEngine === "veo" ? "veo" : "kling3",
    // (a cheaper engine on trial — set only for an operator's film: web.film.tsx)
    trialEngine: typeof payload.filmTrialEngine === "string" ? payload.filmTrialEngine : undefined,
    // (THE ENGINE, A REAL CHOICE — film-engine-choice.ts: the Engine step's pick; Kling 4 and its Flash are the lean path)
    filmEngine: typeof payload.filmEngine === "string" ? payload.filmEngine : undefined,
    // Output shape: 9:16 vertical (default) · 16:9 landscape (YouTube/TV/film) · 1:1.
    aspect: payload.filmAspect === "16:9" || payload.filmAspect === "1:1" ? payload.filmAspect : "9:16",
    // NEXT EPISODE: the series it continues (film-series.ts; checked again here)
    series: (await import("./film-series")).seriesFromPayload(payload.filmSeries),
  };
}

/* THE BOARD'S SEEDS (film-seeds.ts — FILM_BOARD_SEEDS): an acted film's real opening picture of each place, drawn by its own
 * job before Generate, and handed to the film when it starts. The rows are read and written HERE only, always by this
 * shop's id and this kind of job: a member is never shown another's pictures, and a picture address is never taken from a
 * page (critique 3, 7). */
// (the kind of job, as a filter — written loosely: a database client generated before the kind existed does not know it)
const SEED_ROW = { type: SEED_JOB } as unknown as Prisma.JobWhereInput;
const SEED_DAY_MS = 24 * 60 * 60_000;
/** How long a film waits, when it starts, for a place its board is drawing right then (critique 8: one place is 0.5–2.5
 *  minutes; past this it is drawn by the film, and the seed that lands later is not used). The film's row beats meanwhile. */
const SEED_WAIT_MS = 3 * 60_000;
/** A /renders file of ours that is on this server's disk (the engine's own test — film-dialogue.server.ts → onDisk). */
const renderHere = (rel: string): boolean => OWN_RENDER.test(rel || "") && fs.existsSync(path.join(process.cwd(), "data", "renders", path.basename(rel)));
const seedList = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && !!x) : []);

/** Is this one of this shop's own seed jobs? (Generate's `seedsFrom` — the action asks before it queues the film.) */
export async function ownSeedJob(shopId: string, id: string | null | undefined): Promise<boolean> {
  if (!id || typeof id !== "string" || id.length > 64) return false;
  try { return !!(await db.job.findFirst({ where: { id, shopId, ...SEED_ROW }, select: { id: true } })); } catch { return false; }
}

/** A seed job counts as ALIVE while its row was touched this recently (job-beat.ts: a running job's beat, once a minute). */
const SEED_ALIVE_MS = 90_000;

/** STOP A SEED JOB — a newer board was asked for, or the film it was drawn for has started. `seedsStop` is written onto its
 *  row (pinned to the payload read — never a blind write), a job still waiting is ended there and then, and with `wait` a
 *  job drawing a place is given SEED_WAIT_MS to land it (critique 8) — only while it is ALIVE (its beat touched it in the
 *  last SEED_ALIVE_MS) and has a PLACE in flight (`seedsAt`): a row left running by a process that died, or a board still
 *  reading its cast, has nothing coming, and the one film lane waited three minutes for it (the review of 2026-12-02).
 *  Its row as it then is; null: not this shop's seed job. */
async function stopSeedJob(id: string, shopId: string, why: string, wait: boolean): Promise<{ payload: string; status: string } | null> {
  const read = () => db.job.findFirst({ where: { id, shopId, ...SEED_ROW }, select: { payload: true, status: true, updatedAt: true } });
  let row = await read();
  for (let t = 0; t < 4 && row && (row.status === "PENDING" || row.status === "IN_PROGRESS"); t++) {
    let p: Record<string, unknown>;
    try { p = JSON.parse(row.payload) as Record<string, unknown>; } catch { break; }
    if (p.seedsStop) break;
    const stopped = await db.job.updateMany({ where: { id, payload: row.payload }, data: { payload: JSON.stringify({ ...p, seedsStop: true, seedsStopBy: why }) } });
    if (stopped.count === 1) break;
    row = await read();
  }
  // (a job that has not started never will: ended now, its try never spent — this shop's SEED job only, never a job of
  //  another kind that happens to have the id it was handed)
  if (row) await db.job.updateMany({ where: { id, shopId, ...SEED_ROW, status: "PENDING" }, data: { status: "COMPLETED", processedAt: new Date() } }).catch(() => undefined);
  row = await read();
  const until = Date.now() + SEED_WAIT_MS;
  const drawingAPlace = (r: { status: string; payload: string; updatedAt?: Date | string | null }): boolean =>
    r.status === "IN_PROGRESS" && Date.now() - new Date(r.updatedAt ?? 0).getTime() < SEED_ALIVE_MS && /"seedsAt":"[^"]/.test(r.payload);
  while (wait && row && drawingAPlace(row) && Date.now() < until) {
    await new Promise((r) => setTimeout(r, 5_000));
    row = await read();
  }
  return row;
}

/** THE FILM TAKES ITS BOARD'S SEEDS, when it starts (runJob → the acted film): the seed job is stopped and waited for, read
 *  again by this shop's id, and what it drew for THIS film's inputs on THIS deploy is copied (film-seeds.ts → seedsToTake:
 *  only places with a print, only our own files that exist) — into the film's row, with `seedsTaken`, so a restart neither
 *  copies again nor loses them. What it returns is merged into the payload the film is built from. Anything that goes
 *  wrong: nothing copied, and the film draws every place as it always has. */
async function takeBoardSeeds(o: { jobId: string; shopId: string; from: string; filmPrint: string; /** ROUND 9 (3b — FilmSeedFields.seedsSkip): places the member turned down past their redraws: never taken */ skip?: string[] }): Promise<Record<string, unknown>> {
  const taken: Record<string, unknown> = { seedsTaken: true };
  try {
    // (a place in flight is waited for only when the board could be TAKEN — this film's inputs, this deploy: one drawn for
    //  another script, or before a deploy, is stopped and the film goes on at once, never holding the lane for a picture it
    //  would refuse — the review of 2026-12-02)
    const peek = await db.job.findFirst({ where: { id: o.from, shopId: o.shopId, ...SEED_ROW }, select: { payload: true } });
    let fits = false;
    try { const p = JSON.parse(peek?.payload || "{}") as Record<string, unknown>; fits = !!o.filmPrint && p.filmPrint === o.filmPrint && p.seedBuild === seedBuild(); } catch { /* not a board */ }
    const seed = await stopSeedJob(o.from, o.shopId, "the film started", fits);
    let patch = seed ? seedsToTake(seed.payload, { filmPrint: o.filmPrint, build: seedBuild(), onDisk: renderHere }) : null;
    // (A REDRAW THAT NEVER BEGAN: it copies its board's other places only when it STARTS — critique 6 — and the film has just
    //  ended it, or it stopped before it copied. The board showed those places from the board it was asked from; the film
    //  takes them from there, as the redraw would have: all but the redraw's own, read by this shop's id.)
    let fromBase = false;
    if (!patch && seed) {
      let sp: Record<string, unknown> = {};
      try { sp = JSON.parse(seed.payload) as Record<string, unknown>; } catch { sp = {}; }
      if (typeof sp.seedsBase === "string" && sp.seedsBase && !sp.seedsCopied) {
        const base = await stopSeedJob(sp.seedsBase, o.shopId, "the film started", false);
        patch = base ? seedsToTake(base.payload, { filmPrint: o.filmPrint, build: seedBuild(), onDisk: renderHere, except: seedList(sp.redraw) }) : null;
        // (round 9, 3d: …and never the places that redraw was to draw ALONG with its own — carried from them)
        patch = withoutPlaces(patch, seedList(sp.seedsAlong));
        fromBase = !!patch;
      }
    }
    // ROUND 9 (3b): A PLACE TURNED DOWN PAST ITS REDRAWS ("Drawn fresh when you press Generate") is never taken — the film
    // draws it itself; with ACTED_ANCHOR_FACES on, so is every place carried from it (its people were copied from the
    // picture turned down). No list: the hand-over as it was.
    const skip = o.skip || [];
    if (patch && skip.length) {
      const dropped = [...skip, ...(anchorFacesOn() ? carriedAlong(patch.ckMasters, skip, Object.keys(JSON.parse(patch.ckMasters || "{}") as Record<string, unknown>)) : [])];
      patch = withoutPlaces(patch, dropped);
      console.log(`[seeds] film ${o.jobId}: turned down on the board — drawn by the film: ${dropped.map((k) => `"${k.slice(0, 40)}"`).join(", ")}`);
    }
    if (patch) Object.assign(taken, patch);
    const places = patch?.ckSeedPrints ? Object.keys(JSON.parse(patch.ckSeedPrints) as Record<string, unknown>) : [];
    console.log(`[seeds] film ${o.jobId}: ${!seed ? "its board is not this shop's seed job — every place drawn by the film" : places.length ? `takes its board's picture of ${places.length} place(s)${fromBase ? " (kept from the board its waiting redraw was asked from)" : ""} — ${places.map((k) => `"${k.slice(0, 40)}"`).join(", ")}${seed.status === "IN_PROGRESS" ? " (a place still being drawn there is drawn by the film)" : ""}` : "its board's seeds do not fit it (another script's inputs, another deploy, or none drawn) — every place drawn by the film"}`);
  } catch (e) {
    console.error(`[seeds] film ${o.jobId}: its board's seeds could not be taken — every place drawn by the film: ${e instanceof Error ? e.message.slice(0, 160) : e}`);
  }
  try { const { checkpointJob } = await import("./ugc-ad-pipeline.server"); await checkpointJob(o.jobId, taken); } catch { /* the copy rides in memory; a restart takes it again */ }
  return taken;
}

export type SeedsRefusal = "switch-off" | "format" | "base" | "budget" | "redraws";
/** ASK FOR A BOARD OF SEEDS (the page's drawFilmSeeds — film-seeds.ts). `film` is the payload Generate's action would queue
 *  the film with (parsed exactly as Generate parses it); `filmPrint` is filmPrintOf(the posted form). A whole board stops
 *  every earlier board of this shop still waiting or drawing (critique 5a); a REDRAW names its base (this shop's own seed
 *  job — critique 7) and the places to draw again, and keeps the base's others — copied when it starts (critique 6).
 *  Refused: the switch is off; not an acted film; a base that is not this shop's; today's places used (admins: no limit);
 *  a place already drawn again twice for this script. Never the daily film cap — a board is not a film (critique 22).
 *  ONE ASK AT A TIME PER SHOP (the review of 2026-12-02): the allowance is read, then the job queued — ten asks sent at once
 *  all read "24 left" and all ten boards were drawn. The app runs as one process (render.yaml: one web service), so a
 *  chain of promises per shop holds them in line. */
type SeedsAsk = { shopId: string; film: Record<string, unknown>; filmPrint: string; redraw?: string[]; seedsBase?: string; admin?: boolean };
type SeedsAnswer = { jobId: string; left: number; /** round 9 (3d): the places drawn along with a redraw's own */ along?: string[] } | { refused: SeedsRefusal; left?: number };
const seedAsks = new Map<string, Promise<unknown>>();
export function queueFilmSeeds(o: SeedsAsk): Promise<SeedsAnswer> {
  const run = (seedAsks.get(o.shopId) ?? Promise.resolve()).then(() => queueFilmSeedsNow(o));
  const done = run.catch(() => undefined);
  seedAsks.set(o.shopId, done);
  void done.then(() => { if (seedAsks.get(o.shopId) === done) seedAsks.delete(o.shopId); });
  return run;
}
async function queueFilmSeedsNow(o: SeedsAsk): Promise<SeedsAnswer> {
  if (!filmBoardSeedsOn()) return { refused: "switch-off" };
  const { filmTemplate } = await import("./film-engine.server");
  if (o.film.contentType !== "film" || !seedsAllowedFor(filmTemplate(typeof o.film.filmTemplate === "string" ? o.film.filmTemplate : undefined), o.film.filmMode)) return { refused: "format" };
  // the script's own places, counted here (never a number the page sends)
  let scenes: Array<Record<string, unknown>> = [];
  try { const t = typeof o.film.approvedTreatment === "string" ? JSON.parse(o.film.approvedTreatment) : o.film.approvedTreatment; scenes = Array.isArray(t?.scenes) ? t.scenes : []; } catch { scenes = []; }
  const keys = placeOrder(placeKeys(scenes as SeedScene[], typeof o.film.filmTopic === "string" ? o.film.filmTopic : ""));
  if (!keys.length) return { refused: "format" };
  let redraw = [...new Set((o.redraw || []).filter((k) => typeof k === "string" && keys.includes(k)))];
  let root = "";
  // (round 9, 3d: the base's places as it drew or kept them — which of them were carried from which; and which have a picture)
  let baseMasters: unknown = null;
  let baseSolos: unknown = null;
  const since = new Date(Date.now() - SEED_DAY_MS);
  // (boards ASKED for today, drawn or not — SEED_JOBS_A_DAY (film-seeds.ts); asked before an earlier board is stopped, so
  //  an ask refused here leaves the board on the page drawing)
  if (!o.admin && (await db.job.count({ where: { shopId: o.shopId, ...SEED_ROW, createdAt: { gte: since } } })) >= SEED_JOBS_A_DAY) return { refused: "budget", left: 0 };
  if (o.seedsBase || (o.redraw && o.redraw.length)) {
    if (!o.seedsBase || !redraw.length) return { refused: "base" };
    const base = await db.job.findFirst({ where: { id: o.seedsBase, shopId: o.shopId, ...SEED_ROW }, select: { id: true, payload: true } });
    if (!base) return { refused: "base" };
    root = seedRootOf(base.payload, base.id);
    try { baseMasters = (JSON.parse(base.payload) as Record<string, unknown>).ckMasters ?? null; } catch { baseMasters = null; }
    try { baseSolos = (JSON.parse(base.payload) as Record<string, unknown>).ckSoloMasters ?? null; } catch { baseSolos = null; }
  } else {
    const live = await db.job.findMany({ where: { shopId: o.shopId, ...SEED_ROW, status: { in: ["PENDING", "IN_PROGRESS"] } }, select: { id: true } });
    for (const j of live) await stopSeedJob(j.id, o.shopId, "a newer board", false);
  }
  const rows = await db.job.findMany({ where: { shopId: o.shopId, ...SEED_ROW, createdAt: { gte: since } }, select: { id: true, status: true, payload: true } });
  const left = seedPlacesLeft(rows, !!o.admin);
  if (root && !o.admin) {
    const chain = await db.job.findMany({ where: { shopId: o.shopId, ...SEED_ROW, createdAt: { gte: since }, payload: { contains: `"seedsRoot":${JSON.stringify(root)}` } }, select: { status: true, payload: true } });
    // (only the place TAPPED refuses the ask — the page sends it first; another place already drawn again twice is left out
    //  of this one, so one scene at its limit never stops every other scene being redrawn: the review of 2026-12-02)
    const capped = new Set(redraw.filter((k) => redrawsUsed(chain, root, k) >= SEED_REDRAWS_A_PLACE));
    if (capped.has(redraw[0])) return { refused: "redraws", left };
    redraw = redraw.filter((k) => !capped.has(k));
  }
  // ROUND 9 (3d — ACTED_ANCHOR_FACES): A PLACE DRAWN AGAIN BRINGS ALONG EVERY PLACE CARRIED FROM IT. Room nine was drawn from
  // the corridor's two (acted-picture.ts → carryTwoPicture): the corridor drawn again with the right faces would have left
  // room nine with the old strangers, their hair and their clothes. Those places are drawn in the same job, after it (the
  // film's order), counted against the day's places — never against their own two redraws (`seedsAlong`, not `redraw`).
  // (…and a place the board has NO picture of yet — new, renamed, or never come — is drawn with them, but it is its FIRST
  //  picture, not a redraw: it goes beside the carried places, so its own count still says "2 left" — repair of round 9,
  //  review-customer. ACTED_ANCHOR_FACES=off: every asked place counts, as before.)
  const pictured = (k: string): boolean => [baseMasters, baseSolos].some((m) => hasPicture(m, k));
  const first = root && anchorFacesOn() ? redraw.filter((k) => !pictured(k)) : [];
  const own = redraw.filter((k) => !first.includes(k));
  const along = [...first, ...(root && redraw.length && anchorFacesOn() ? carriedAlong(baseMasters, redraw, keys).filter((k) => !first.includes(k)) : [])];
  redraw.push(...along.filter((k) => !redraw.includes(k)));
  const want = redraw.length || keys.length;
  if (want > left) return { refused: "budget", left };
  // (only what the film's pictures are drawn from — testMovieOpts reads no more. Nothing of a checkpoint rides in from a
  //  request, and nothing of a film's billing or campaign: a board that fails is never a refund nor a campaign's drop)
  const film = Object.fromEntries(Object.entries(o.film).filter(([k]) => SEED_FILM_FIELDS.includes(k)));
  const jobId = await enqueueJob(o.shopId, "DRAW_FILM_SEEDS", {
    ...film,
    seedPlaces: want,
    filmPrint: o.filmPrint,
    seedBuild: seedBuild(),
    ...(root ? { seedsBase: o.seedsBase, redraw: own, seedsRoot: root, ...(along.length ? { seedsAlong: along } : {}) } : {}),
  });
  return { jobId, left: left - want, ...(along.length ? { along } : {}) };
}
/** (the fields of a film's payload a board is drawn from: what testMovieOpts reads, and what says it is an acted film) */
const SEED_FILM_FIELDS: readonly string[] = ["contentType", "section", "filmTemplate", "filmMode", "filmTopic", "topic", "filmScenes", "approvedTreatment", "approvedFrames", "cast", "filmLockVoices", "filmCastGenders", "filmCaptions", "filmOutfitMode", "dialogueEngine", "filmTrialEngine", "filmAspect", "filmSeries"];

/** WHAT THE BOARD IS TOLD (the page's filmSeedsState — film-seeds.ts → seedsStateOf): this shop's own seed job only. */
export async function filmSeedsState(jobId: string | null | undefined, shopId: string, admin = false): Promise<FilmSeedsState | null> {
  if (!jobId || typeof jobId !== "string" || jobId.length > 64) return null;
  const row = await db.job.findFirst({ where: { id: jobId, shopId, ...SEED_ROW }, select: { id: true, status: true, payload: true } });
  if (!row) return null;
  const rows = admin ? [] : await db.job.findMany({ where: { shopId, ...SEED_ROW, createdAt: { gte: new Date(Date.now() - SEED_DAY_MS) } }, select: { id: true, status: true, payload: true } });
  // ROUND 9: each place's redraws left for this script (3b — "2 left"; the same count queueFilmSeeds refuses on: a day's
  // asks of this script's chain), and — an ADMIN only — the engine's verdict on each place (3a: `checks`). A member is told
  // only the engine's own doubt (`doubt` on the place — film-seeds.ts → placeDoubt).
  const st = seedsStateOf(row.payload, row.status, { buildNow: seedBuild(), jobId: row.id, budgetLeft: seedPlacesLeft(rows, admin), admin });
  const root = seedRootOf(row.payload, row.id);
  const keys = [...new Set([...Object.keys(st.places), ...st.wanted])];
  st.redrawsLeft = Object.fromEntries(keys.map((k) => [k, admin ? SEED_NO_LIMIT : Math.max(0, SEED_REDRAWS_A_PLACE - redrawsUsed(rows, root, k))]));
  return st;
}

/** THE SEED JOB ITSELF (runJob → DRAW_FILM_SEEDS): the film engine's own steps up to each place's picture, and no further
 *  (film-dialogue.server.ts → generateTestMovie, `seedsOnly`). A redraw first takes its base's other places (critique 6 —
 *  when it STARTS: the base, in this same lane, has finished by then; one still drawing elsewhere is stopped and waited for). */
async function drawFilmSeeds(shopId: string, shop: { activePlan: unknown } | null, payload: Record<string, unknown>): Promise<void> {
  const jobId = typeof payload.__jobId === "string" ? payload.__jobId : "";
  if (!jobId) return;
  const { checkpointJob } = await import("./ugc-ad-pipeline.server");
  if (!filmBoardSeedsOn()) { await checkpointJob(jobId, { seedsNone: "switch-off" }); return; }
  if (payload.seedsStop) { console.log(`[seeds] ${jobId}: stopped before it began (${String(payload.seedsStopBy || "a newer board")})`); return; }
  // (ASKED FOR ON ANOTHER BUILD — it waited in line through a deploy, or is picked up again after the restart, or the owner
  //  changed a picture switch: a seed of another build is never taken (film-seeds.ts → seedsToTake), so every place would
  //  be drawn, and counted against the member's day, for nothing. Stopped; the board shows "Redraw all". A restart runs this
  //  from the top, so this one line catches both — the review of 2026-12-02.)
  if (payload.seedBuild !== seedBuild()) {
    await checkpointJob(jobId, { seedsStop: true, seedsStopBy: "a new deploy" });
    console.log(`[seeds] ${jobId}: asked for on another build — nothing drawn`);
    return;
  }
  const { filmTemplate } = await import("./film-engine.server");
  if (!seedsAllowedFor(filmTemplate(typeof payload.filmTemplate === "string" ? payload.filmTemplate : undefined), payload.filmMode)) { await checkpointJob(jobId, { seedsNone: "not-two" }); return; }
  try {
    if (!shop?.activePlan) throw new Error("no plan");
    const { assertCapability } = await import("./capabilities.server");
    assertCapability(shop.activePlan as Parameters<typeof assertCapability>[0], "creatorvideo");
  } catch {
    await checkpointJob(jobId, { seedsNone: "plan" });
    return;
  }
  // (…and the places it draws ALONG with its own — round 9, 3d: carried from one of them; never copied from the base)
  const redraw = [...seedList(payload.redraw), ...seedList(payload.seedsAlong).filter((k) => !seedList(payload.redraw).includes(k))];
  if (typeof payload.seedsBase === "string" && payload.seedsBase && !payload.seedsCopied) {
    const base = await stopSeedJob(payload.seedsBase, shopId, "a redraw of it began", true);
    // (round 9 repair: every place drawn again — a two-place board's "Not them?" on its first, the second along — still takes
    //  the CAST's own from the board: its wardrobe, the figure's portrait, the calm heads; ACTED_ANCHOR_FACES only)
    const patch = base ? seedsToTake(base.payload, { ...(anchorFacesOn() ? { castOnly: true } : {}), filmPrint: typeof payload.filmPrint === "string" ? payload.filmPrint : "", build: typeof payload.seedBuild === "string" ? payload.seedBuild : "", onDisk: renderHere, except: redraw }) : null;
    const got: Record<string, unknown> = { ...(patch || {}), seedsCopied: true };
    await checkpointJob(jobId, got);
    Object.assign(payload, got);
    console.log(`[seeds] ${jobId}: a redraw of ${redraw.map((k) => `"${k.slice(0, 40)}"`).join(", ")} — ${patch?.ckSeedPrints ? "the board's other places kept" : patch ? "every place drawn again — the cast's own looks, figure and calm heads kept from the board" : "nothing kept from the board it redraws (another script's inputs or another deploy)"}`);
  }
  const { generateTestMovie } = await import("./film-dialogue.server");
  await generateTestMovie({ ...(await testMovieOpts(shopId, payload)), seedsOnly: true, ...(redraw.length ? { seedsRedraw: redraw } : {}) });
}

async function runJob(
  type: string,
  shopId: string,
  payload: Record<string, unknown>
): Promise<void> {
  const shop = await db.shop.findUnique({
    where: { id: shopId },
    include: { brandProfile: true, activePlan: true },
  });

  // THE DISK GUARD (disk-guard.ts, 12-20 — the renders disk at 100%: "Room Nine" paid Kling for three takes and could not
  // write the film): a job that writes pictures, video or sound never STARTS on a disk too full to hold what it makes. It
  // fails here, at once, before any model is asked — and the worker gives the tokens back. RENDER_MIN_FREE_GB sets the floor.
  {
    const { MEDIA_JOB_TYPES, diskGuardWhy, diskMinFreeGb } = await import("./disk-guard");
    if (MEDIA_JOB_TYPES.has(type)) {
      let freeGb: number | null = null;
      try { const st = fs.statfsSync(path.join(process.cwd(), "data", "renders")); freeGb = (st.bavail * st.bsize) / 1e9; } catch { freeGb = null; }
      const stop = diskGuardWhy(freeGb, diskMinFreeGb(process.env));
      if (stop) { console.error(`[disk-guard] ${type} for ${shopId} not started: ${freeGb === null ? "?" : freeGb.toFixed(2)} GB free on the renders disk`); throw new Error(stop); }
    }
  }

  switch (type) {
    case "GENERATE_BRAND_PROFILE": {
      if (!shop) throw new Error("Shop not found");
      // Use the SDK's session-managed admin client (token exchange) instead of
      // the raw stored offline token — Shopify now 403-rejects deprecated
      // offline tokens. Lazy import avoids a circular dependency with the worker.
      const { unauthenticated } = await import("../shopify.server");
      const { admin } = await unauthenticated.admin(shop.domain);
      const graphql = async (query: string) => {
        const res = await admin.graphql(query);
        const j = (await res.json()) as { data?: unknown; errors?: unknown };
        if (j.errors) throw new Error("Shopify API: " + JSON.stringify(j.errors));
        return j.data;
      };
      await generateBrandProfile(shopId, graphql);
      break;
    }

    // A catalogue import can be hundreds of fetches against the merchant's own
    // storefront, so it runs here rather than inside a request. Costs nothing:
    // no tokens, no models — it's their own data coming home.
    case "IMPORT_CATALOG": {
      const { importCatalog } = await import("./catalog-import.server");
      const r = await importCatalog(shopId, payload.storeUrl as string, payload.cap as number | undefined);
      console.log(`[catalog] ${shopId}: imported ${r.imported} via ${r.source}, ${r.swept ? `swept ${r.removed}` : "sweep SKIPPED (partial sync — existing catalogue kept)"}${r.truncated ? ` — TRUNCATED at the ${r.imported}-product ceiling` : ""}`);
      break;
    }

    // Section editor Phase 3: re-roll ONE shot of a finished film via the dialogue engine,
    // then re-stitch. Free (no tokens) during the build; updates the asset in place.
    case "REGEN_SHOT": {
      // ENGINE TEST (admin): the same shot on another Kling host, saved as its own piece — the film
      // is left exactly as it is.
      // SWAP AN ACTOR (film-recast.server.ts): the scenes that person is in, filmed again with another of our actors
      if (payload.recast && typeof payload.recast === "object") {
        const rc = payload.recast as { name?: unknown; newId?: unknown; scene?: unknown };
        const { recastFilm } = await import("./film-recast.server");
        const t = await recastFilm({ assetId: String(payload.assetId || ""), shopId, name: String(rc.name || ""), newId: String(rc.newId || ""), ...(typeof rc.scene === "number" ? { scene: rc.scene } : {}), ...(typeof (rc as { fromCall?: unknown }).fromCall === "number" ? { fromCall: (rc as { fromCall: number }).fromCall } : {}) });
        if (!t.ok) throw new Error(`[NO-RETRY] ${t.error || "The swap failed"}`);
        break;
      }
      const abHost = payload.abHost === "fal" || payload.abHost === "fal-std" || payload.abHost === "replicate" ? payload.abHost : null;
      if (abHost && payload.whole === true) {
        // …or the WHOLE film on that host, cut and finished like a render, kept as its own film
        const { engineTestFilm } = await import("./film-edit.server");
        const t = await engineTestFilm({ assetId: String(payload.assetId || ""), shopId, host: abHost });
        if (!t.ok) throw new Error(`[NO-RETRY] ${t.error || "Engine test failed"}`);
        break;
      }
      if (abHost) {
        const { engineTestFilmShot } = await import("./film-edit.server");
        const t = await engineTestFilmShot({
          assetId: String(payload.assetId || ""),
          shopId,
          shotIndex: typeof payload.shotIndex === "number" ? payload.shotIndex : parseInt(String(payload.shotIndex ?? "-1"), 10),
          host: abHost,
        });
        if (!t.ok) throw new Error(`[NO-RETRY] ${t.error || "Engine test failed"}`);
        break;
      }
      const { regenerateFilmShot } = await import("./film-edit.server");
      const r = await regenerateFilmShot({
        assetId: String(payload.assetId || ""),
        shopId,
        shotIndex: typeof payload.shotIndex === "number" ? payload.shotIndex : parseInt(String(payload.shotIndex ?? "-1"), 10),
      });
      if (!r.ok) throw new Error(r.error || "Shot regenerate failed");
      break;
    }

    case "GENERATE_BLOG_POST": {
      if (!shop?.brandProfile || !shop?.activePlan) {
        throw new Error("Shop missing brand profile or active plan");
      }
      const blogAssetId = await generateBlogPost(
        shopId,
        shop.brandProfile,
        shop.activePlan,
        payload.productTitle as string,
        payload.productDescription as string
      );
      if (payload.prePaid) await maybeTickQuestline(payload, shopId, true, typeof blogAssetId === "string" ? blogAssetId : undefined);
      try {
        const posts = await db.asset.count({ where: { shopId, type: "BLOG_POST" } });
        if (posts >= 1) await unlockAchievement(shopId, "BLOG_FIRST");
        if (posts >= 10) await unlockAchievement(shopId, "BLOG_TEN");
        await checkCreationAchievements(shopId);
      } catch { /* non-fatal */ }
      break;
    }

    case "GENERATE_IMAGE_AD": {
      // Casual "edit a photo" rides this job (so the TOKEN_COST.image refund is
      // inherited) but is a different pipeline: it transforms the user's OWN
      // photo and needs neither a brand profile nor the ad ladder, so it branches
      // BEFORE the guard below. Token already spent + prePaid, same as an ad.
      if (payload.editOp) {
        if (!isEditOp(payload.editOp)) throw new Error("Unknown photo-edit operation");
        // Belt-and-braces tier gate, like the video/song cases: a downgrade
        // between enqueue and run must not slip the image generator through. The
        // enqueue side (web.studio photo-edit actions) asserts "image"; a throw
        // here terminal-fails the job → refundPrepaidOnce returns the tokens.
        // The advertised FREE daily makes (freeGen, planless by design) are
        // intentionally gate-free — only assert the tier on a PAID/charged gen,
        // or this belt-and-braces check would terminal-fail the free images and
        // photo edits we promise "on the house".
        if (!payload.freeGen) {
          const { assertCapability } = await import("./capabilities.server");
          assertCapability(shop?.activePlan, "image");
        }
        const editedId = await editImage({
          shopId,
          sourceImageUrl: payload.sourceImageUrl as string,
          sourceImageUrl2: typeof payload.sourceImageUrl2 === "string" ? payload.sourceImageUrl2 : undefined,
          editOp: payload.editOp,
          prompt: typeof payload.editPrompt === "string" ? payload.editPrompt : undefined,
          model: typeof payload.editModel === "string" ? payload.editModel : undefined,
        });
        // which job made it (the pipeline tags its own section; nothing said which request it answered)
        await tagAssetSection(editedId, undefined, payload.__jobId as string | undefined);
        // AN EDIT THE MODEL DID NOT MAKE IS NOT CHARGED (edit-check.ts). The result is kept and shown — it
        // is what the model gave — and the tokens go back, once.
        await returnDeclinedEdit({ assetId: editedId, shopId, jobType: type, payload });
        break;
      }
      // Creator "Make an image" — a text-to-image generation (no brand/ad ladder).
      if (payload.createImage) {
        // Belt-and-braces tier gate, like the video/song cases: a downgrade
        // between enqueue and run must not slip the image generator through. The
        // enqueue side (web.studio "Make an image") asserts "image"; a throw here
        // terminal-fails the job → refundPrepaidOnce returns the tokens.
        // The advertised FREE daily makes (freeGen, planless by design) are
        // intentionally gate-free — only assert the tier on a PAID/charged gen,
        // or this belt-and-braces check would terminal-fail the free images and
        // photo edits we promise "on the house".
        if (!payload.freeGen) {
          const { assertCapability } = await import("./capabilities.server");
          assertCapability(shop?.activePlan, "image");
        }
        const createdAssetId = await createImage({
          shopId,
          prompt: payload.createPrompt as string,
          style: typeof payload.createStyle === "string" ? payload.createStyle : undefined,
          model: typeof payload.createModel === "string" ? payload.createModel : undefined,
          aspectRatio: typeof payload.createAspect === "string" ? payload.createAspect : undefined,
          permissive: payload.createPermissive === true,
        });
        // which job made it
        await tagAssetSection(createdAssetId, undefined, payload.__jobId as string | undefined);
        // "Create a background": remember the generated scene as a reusable
        // Backdrop (shows as a "Created" card, feeds the backdrop-compose combine).
        // Non-fatal — the image still generated even if the bookkeeping fails.
        if (payload.saveAsBackdrop) {
          // PAID FOR A BACKGROUND, GOT NONE. The save used to be "non-fatal": when it failed — or the
          // picture's address could not be read — the job still COMPLETED, the tokens stayed spent, and no
          // background card ever appeared (the page waited, then said "That didn't finish"). A background
          // that is not saved was not delivered: the job now fails, which is what returns the tokens
          // (refundPrepaidOnce) and what the page reports ("…Your tokens were refunded; try again.").
          // Found in the Studio audit, 2026-11-22. Only the SAVE decides it: trimming the older cards and
          // tagging the picture can still fail quietly.
          let saved = false;
          if (typeof createdAssetId === "string") {
            try {
              const a = await db.asset.findUnique({ where: { id: createdAssetId }, select: { bodyJson: true } });
              let u = "";
              try { const b = JSON.parse(a?.bodyJson || "{}") as { imageUrl?: string; url?: string }; u = b.imageUrl || b.url || ""; } catch { /* */ }
              const base = (process.env.SHOPIFY_APP_URL || "").replace(/\/$/, "");
              const abs = u.startsWith("/") && base ? base + u : u;
              if (/^https?:\/\//.test(abs)) {
                await db.backdrop.create({ data: { shopId, url: abs, label: "Created" } });
                saved = true;
                const extra = await db.backdrop.findMany({ where: { shopId }, orderBy: { createdAt: "desc" }, skip: 12, select: { id: true } });
                if (extra.length) await db.backdrop.deleteMany({ where: { id: { in: extra.map((e) => e.id) } } });
              }
              // Keep the raw scene out of the creator gallery — it's a backdrop, not
              // a deliverable the merchant asked to post.
              await tagAssetSection(createdAssetId, "backdrop", payload.__jobId as string | undefined);
            } catch (e) {
              console.error(`[createBackdrop] ${saved ? "tidying after the save failed (the background is saved)" : "backdrop save failed"}:`, e instanceof Error ? e.message : String(e));
            }
          }
          if (!saved) throw new Error("The background was made but could not be saved, so it was not charged — try again.");
        }
        break;
      }
      // CARTOON COMBINE → the styled "presenter holding product" keyframe. Runs
      // the cartoon pipeline in keyframeOnly mode (compose → cartoonize in the
      // chosen style → product-in-hand vision gate), saved as a LOCAL IMAGE_AD
      // asset the Studio Combine step shows; the video later re-animates it.
      // Charged as a Combine (TOKEN_COST.combine, prePaid) at the enqueue site.
      if (payload.cartoonKeyframe) {
        if (!shop?.brandProfile || !shop?.activePlan) throw new Error("Shop missing brand profile or active plan");
        if (!payload.freeGen) {
          const { assertCapability } = await import("./capabilities.server");
          assertCapability(shop.activePlan, "image");
        }
        const { generateCartoonAd } = await import("./cartoon-ad-pipeline.server");
        const kfId = await generateCartoonAd({
          shopId,
          brandProfile: shop.brandProfile,
          productTitle: (payload.productTitle as string) || "product",
          productImageUrl: payload.productImageUrl as string | undefined,
          styleKey: (payload.cartoonStyle as string) || "dreamanime",
          avatarId: payload.avatarId as string | undefined,
          avatarVariant: payload.avatarVariant != null ? Number(payload.avatarVariant) : 0,
          productSize: payload.productSize as string | undefined,
          // The Combine's SETTING rides the payload as `scene`; feed it as the
          // keyframe's scene direction (was MISSING — the setting was ignored).
          direction: payload.scene as string | undefined,
          jobId: payload.__jobId as string | undefined,
          keyframeOnly: true,
          // "No product" toggle → compose the presenter ALONE in the setting
          // and cartoonize that (no product-in-hand gate).
          noProductCompose: payload.noProductCompose === true,
          // Custom Background upload → drop the presenter into the merchant's
          // place photo before cartoonizing (backdrop compose).
          noProductBgUrl: typeof payload.noProductBgUrl === "string" ? payload.noProductBgUrl : undefined,
        });
        // Marketing-tag the intermediate frame so it never clutters the creator
        // gallery (same as the photoreal Combine presenter image).
        await tagAssetSection(typeof kfId === "string" ? kfId : undefined, payload.section as string | undefined, payload.__jobId as string | undefined);
        break;
      }
      if (!shop?.brandProfile || !shop?.activePlan) {
        throw new Error("Shop missing brand profile or active plan");
      }
      const imgAssetId = await generateImageAd(
        shopId,
        shop.brandProfile,
        shop.activePlan,
        payload.productTitle as string,
        payload.productImageUrl as string | undefined,
        payload.stylePrompt as string | undefined,
        payload.avatarId as string | undefined,
        payload.avatarVariant as number | undefined,
        payload.wear === true,
        payload.scene as string | undefined,
        payload.serviceMode === true,
        payload.styleMode === "scene" || payload.styleMode === "backdrop" ? payload.styleMode : undefined,
        typeof payload.templateKey === "string" ? payload.templateKey : undefined,
        typeof payload.formatKey === "string" ? payload.formatKey : undefined,
        typeof payload.merchantOffer === "string" ? payload.merchantOffer : undefined,
        typeof payload.productSize === "string" ? payload.productSize : undefined,
        payload.freshShot === true,
        payload.presenterOnly === true,
        payload.noCopy === true,
        payload.noProductCompose === true,
        typeof payload.noProductBgUrl === "string" ? payload.noProductBgUrl : undefined
      );
      // The Studio deliberately puts productUrl on the image payload so the
      // caption can deep-link the buy page, and stampProductUrl was called
      // from exactly one place: the end of the VIDEO case. Every image ad
      // dropped the link, and /go/a then fell back to the storefront.
      await stampProductUrl(typeof imgAssetId === "string" ? imgAssetId : undefined, payload);
      await tagAssetSection(typeof imgAssetId === "string" ? imgAssetId : undefined, payload.section as string | undefined, payload.__jobId as string | undefined);
      if (payload.prePaid) await maybeTickQuestline(payload, shopId, true, typeof imgAssetId === "string" ? imgAssetId : undefined);
      // still-count achievements
      try {
        const stills = await db.asset.count({ where: { shopId, type: "IMAGE_AD" } });
        if (stills >= 1) await unlockAchievement(shopId, "STILL_LIFE");
        if (stills >= 15) await unlockAchievement(shopId, "GALLERY_WALL");
        await checkCreationAchievements(shopId);
      } catch { /* non-fatal */ }
      break;
    }

    case "GENERATE_VIDEO_AD": {
      // LYRIC VIDEO (lyric-video.server.ts) — a member's song in; its words, timed and alive, over pictures cut on
      // its beat. Queued only for an operator until the owner sets a price (api.lyric-video.tsx), and no tokens
      // are charged — so there is nothing to refund. A restart resumes from its own checkpoints (ckLv…): the heard
      // words, the plan, the direction, each picture as it is drawn.
      if (payload.contentType === "lyricvideo") {
        const { generateLyricVideo } = await import("./lyric-video.server");
        await generateLyricVideo({
          shopId,
          songUrl: typeof payload.lyricSongUrl === "string" ? payload.lyricSongUrl : "",
          songName: typeof payload.lyricSongName === "string" ? payload.lyricSongName : undefined,
          title: typeof payload.lyricTitle === "string" ? payload.lyricTitle : undefined,
          lyrics: typeof payload.lyricText === "string" ? payload.lyricText : "",
          look: payload.lyricLook,
          shape: payload.lyricShape,
          section: (payload.section as string) || "creator",
          jobId: payload.__jobId as string | undefined,
          // the member's "I own this song, or I have permission from its owner" — kept on the piece
          songRights: payload.songRights,
          resume: {
            ckLvHeard: payload.ckLvHeard as string | undefined,
            ckLvPlan: payload.ckLvPlan as string | undefined,
            ckLvDirection: payload.ckLvDirection as string | undefined,
            ckLvStills: payload.ckLvStills as string | undefined,
          },
        });
        // (the piece is created carrying its section and this job — lyric-video.server.ts → generateLyricVideo)
        try {
          const takes = await db.asset.count({ where: { shopId, type: "VIDEO_AD" } });
          if (takes >= 1) await unlockAchievement(shopId, "FIRST_TAKE");
          await checkCreationAchievements(shopId);
        } catch { /* non-fatal */ }
        break;
      }
      // Faceless social video (Creator) — no brand profile, no product. Handled
      // before the product-ad plumbing below; gated at the "video" capability.
      if (payload.contentType === "faceless") {
        if (!shop?.activePlan) throw new Error("Shop missing active plan");
        {
          // Faceless is the cheap token-metered Creator path — "creatorvideo",
          // not "video" (which would wrongly demand a Studio+ marketing plan).
          const { assertCapability } = await import("./capabilities.server");
          assertCapability(shop.activePlan, "creatorvideo");
        }
        const facelessAssetId = await generateFacelessVideo({
          shopId,
          topic: (payload.topic as string) || (payload.productTitle as string) || "",
          format: payload.facelessFormat as string | undefined,
          voiceKey: payload.voiceKey as string | undefined,
          quality: payload.facelessQuality === "ultra" ? "ultra" : "pro",
          jobId: payload.__jobId as string | undefined,
          // Land it in the right Archive section (creator vs marketing/Product).
          section: payload.section as string | undefined,
          // Product Channel: a real catalogue product to sell (grounded script +
          // its photo as the opening b-roll).
          product: payload.product as { title: string; imageUrl?: string; description?: string } | undefined,
          resume: {
            ckScript: payload.ckScript as string | undefined,
            ckAudioUrl: payload.ckAudioUrl as string | undefined,
            ckVoPath: payload.ckVoPath as string | undefined,
            ckTimings: payload.ckTimings as string | undefined,
            ckImages: payload.ckImages as string[] | undefined,
            ckMusic: payload.ckMusic as string | undefined,
          },
        });
        await stampProductUrl(facelessAssetId, payload);
        await tagAssetSection(facelessAssetId, payload.section as string | undefined, payload.__jobId as string | undefined);
        // Achievements — a faceless reel is a VIDEO_AD (counts as a take) + its
        // own Faceless badge + the shared creation-count checks. Non-fatal.
        try {
          await unlockAchievement(shopId, "FACELESS_FIRST");
          const takes = await db.asset.count({ where: { shopId, type: "VIDEO_AD" } });
          if (takes >= 1) await unlockAchievement(shopId, "FIRST_TAKE");
          if (takes >= 10) await unlockAchievement(shopId, "SHOW_RUNNER");
          await checkCreationAchievements(shopId);
        } catch { /* non-fatal */ }
        // Creator "Channel" drop: publish it to the shop's linked socials right
        // after it renders (if the channel is on auto-post). Non-fatal — the
        // video is already in the Gallery whether or not the post lands.
        if (payload.seriesId && payload.seriesAutoPost) {
          try {
            const { postCreatorDrop } = await import("./creator-series.server");
            await postCreatorDrop({
              shopId,
              assetId: facelessAssetId,
              seriesId: payload.seriesId as string,
              topic: payload.topic as string | undefined,
              platforms: payload.seriesPlatforms as string[] | undefined,
              linkUrl: payload.seriesProductUrl as string | undefined,
            });
          } catch (e) {
            console.error("[series] auto-post failed (non-fatal):", e);
          }
        }
        if (payload.prePaid) {
          try { await maybeTickQuestline(payload, shopId, true, facelessAssetId); }
          catch (e) { console.error("[job] faceless accounting failed (non-fatal):", e); }
        }
        break;
      }
      // A SHORT (2026-12-06, film-shorts.ts — an operator's, FILM_SHORTS): one picture and ONE Kling 3 Omni roll with
      // its own sound, from a Movie Maker room. A take's own steps without the found footage (film-shorts.server.ts).
      // Resume-safe through its ck… fields; gated like the films, at "creatorvideo".
      if (payload.contentType === "short") {
        if (!shop?.activePlan) throw new Error("Shop missing active plan");
        {
          const { assertCapability } = await import("./capabilities.server");
          assertCapability(shop.activePlan, "creatorvideo");
        }
        const { shortJob } = await import("./film-shorts");
        const asked = shortJob({ idea: payload.shortIdea, room: payload.shortRoom, seconds: payload.shortSeconds, aspect: payload.shortAspect });
        if (!asked.ok) throw new Error(`[short] ${asked.error}`);
        const ck = (k: string) => (typeof payload[k] === "string" ? (payload[k] as string) : undefined);
        const shortAssetId = await (await import("./film-shorts.server")).generateShort({
          ...asked.ask, shopId, section: (payload.section as string) || "creator", jobId: payload.__jobId as string | undefined,
          resume: { ckShortStill: ck("ckShortStill"), ckRoll: ck("ckRoll"), ckRaw: ck("ckRaw"), ckHost: ck("ckHost") },
        });
        try {
          const takes = await db.asset.count({ where: { shopId, type: "VIDEO_AD" } });
          if (takes >= 1) await unlockAchievement(shopId, "FIRST_TAKE");
          await checkCreationAchievements(shopId);
        } catch { /* non-fatal */ }
        if (payload.prePaid) {
          try { await maybeTickQuestline(payload, shopId, true, shortAssetId); }
          catch (e) { console.error("[job] short accounting failed (non-fatal):", e); }
        }
        break;
      }
      // A SOAP EPISODE (2026-12-23, soap-story.ts): one opening picture and one Kling 4 take that acts it, captioned.
      if (payload.contentType === "soap") {
        if (!shop?.activePlan) throw new Error("Shop missing active plan");
        {
          const { assertCapability } = await import("./capabilities.server");
          assertCapability(shop.activePlan, "creatorvideo");
        }
        const { generateSoap, ownSoapActors } = await import("./soap-story.server");
        const own = await ownSoapActors(shopId);
        const told = (await import("./soap-story")).soapStoryIn(payload.soapStory, own);
        if (!told) throw new Error("[soap] no story on the job");
        const soapAssetId = await generateSoap({
          shopId, story: told, own, section: (payload.section as string) || "creator", jobId: payload.__jobId as string | undefined,
          have: { picture: typeof payload.ckSoapPicture === "string" ? payload.ckSoapPicture : undefined, take: typeof payload.ckSoapTake === "string" ? payload.ckSoapTake : undefined, dressed: payload.ckSoapDressed },
        });
        try { await checkCreationAchievements(shopId); } catch { /* non-fatal */ }
        if (payload.prePaid) {
          try { await maybeTickQuestline(payload, shopId, true, soapAssetId); }
          catch (e) { console.error("[job] soap accounting failed (non-fatal):", e); }
        }
        break;
      }
      // A STICK-FIGURE EXPLAINER (2026-12-23, stick-story.ts): a picture and a reading a line, ffmpeg — no video model.
      if (payload.contentType === "stick") {
        if (!shop?.activePlan) throw new Error("Shop missing active plan");
        {
          const { assertCapability } = await import("./capabilities.server");
          assertCapability(shop.activePlan, "creatorvideo");
        }
        const { stickStoryIn, stickVoice } = await import("./stick-story");
        const told = stickStoryIn(payload.stickStory);
        if (!told) throw new Error("[stick] no story on the job");
        const list = (k: string): string[] | undefined => (Array.isArray(payload[k]) ? (payload[k] as string[]) : undefined);
        const stickAssetId = await (await import("./stick-story.server")).generateStick({
          shopId, story: told, voice: stickVoice(payload.stickVoice), lang: typeof payload.stickLang === "string" ? payload.stickLang : "en", section: (payload.section as string) || "creator", jobId: payload.__jobId as string | undefined,
          have: { pics: list("ckStickPics"), reads: list("ckStickReads") },
        });
        try { await checkCreationAchievements(shopId); } catch { /* non-fatal */ }
        if (payload.prePaid) {
          try { await maybeTickQuestline(payload, shopId, true, stickAssetId); }
          catch (e) { console.error("[job] stick figures accounting failed (non-fatal):", e); }
        }
        break;
      }
      // A TEXT STORY (2026-12-23, text-story.ts): a phone drawn by one .ass file and its own sounds — no model at all.
      if (payload.contentType === "textstory") {
        if (!shop?.activePlan) throw new Error("Shop missing active plan");
        {
          const { assertCapability } = await import("./capabilities.server");
          assertCapability(shop.activePlan, "creatorvideo");
        }
        const { textMood, textStoryIn } = await import("./text-story");
        const chat = textStoryIn(payload.textStory);
        if (!chat) throw new Error("[text] no story on the job");
        const textAssetId = await (await import("./text-story.server")).generateText({ shopId, story: chat, mood: textMood(payload.textMood), section: (payload.section as string) || "creator", jobId: payload.__jobId as string | undefined });
        try { await checkCreationAchievements(shopId); } catch { /* non-fatal */ }
        if (payload.prePaid) {
          try { await maybeTickQuestline(payload, shopId, true, textAssetId); }
          catch (e) { console.error("[job] text story accounting failed (non-fatal):", e); }
        }
        break;
      }
      // A MEME STORY (2026-12-23, meme-story.ts): our drawings, up to three pictures of places, ffmpeg — no video model.
      if (payload.contentType === "meme") {
        if (!shop?.activePlan) throw new Error("Shop missing active plan");
        {
          const { assertCapability } = await import("./capabilities.server");
          assertCapability(shop.activePlan, "creatorvideo");
        }
        const { memeStoryIn } = await import("./meme-story");
        const story = memeStoryIn(payload.memeStory);
        if (!story) throw new Error("[meme] no story on the job");
        const memeAssetId = await (await import("./meme-story.server")).generateMeme({
          shopId, story, lang: typeof payload.memeLang === "string" ? payload.memeLang : "en", section: (payload.section as string) || "creator", jobId: payload.__jobId as string | undefined,
          places: Array.isArray(payload.ckMemePlaces) ? (payload.ckMemePlaces as string[]) : undefined,
        });
        try { await checkCreationAchievements(shopId); } catch { /* non-fatal */ }
        if (payload.prePaid) {
          try { await maybeTickQuestline(payload, shopId, true, memeAssetId); }
          catch (e) { console.error("[job] meme accounting failed (non-fatal):", e); }
        }
        break;
      }
      // FOUND FOOTAGE (2026-11-24) — ONE TAKE, from the found-footage builder (routes/web.found-footage.tsx):
      // a scare caught on a phone, a camcorder, no overlay or a body cam (take.server.ts), or on a house's own
      // camera (house-take.server.ts — the shop's house is kept on its takes). A render-lane job like a film's:
      // one Kling 3 Omni roll and its encodes. Resume-safe: every step a take has made comes back as ck…
      // and is not made again. Gated like the films, at "creatorvideo".
      if (payload.contentType === "take") {
        if (!shop?.activePlan) throw new Error("Shop missing active plan");
        {
          const { assertCapability } = await import("./capabilities.server");
          assertCapability(shop.activePlan, "creatorvideo");
        }
        const takeJob = payload.__jobId as string | undefined;
        const ck = (k: string) => (typeof payload[k] === "string" ? (payload[k] as string) : undefined);
        // A FILM (2026-11-25, the owner: "It currently appears to pipeline singular events But needs to be more like
        // \"Found Footage\" … with describe events flow like the others"): several moments from one camera, a card
        // before each (footage-film.server.ts) — when the builder sent the outline the member approved
        // (`takeOutline`) or asked for more than one moment (`takeMoments`). Its own checkpoints (ckFo, ckFm0 …)
        // and the one take's it falls back to are all read through `ck`. ANYTHING ELSE IS ONE TAKE, exactly as below.
        const takeFilm = !!ck("takeOutline") || (typeof payload.takeMoments === "number" && payload.takeMoments > 1)
          // (ONE TAKE — footage-mode.ts: a press of one moment is the film's maker's one held shot, at the rule's length)
          || payload.takeMoments === 1;
        const takeAssetId = takeFilm
          ? await (await import("./footage-film.server")).generateFootageFilm({
            shopId,
            outline: (await import("./footage-film")).cleanFootageOutline(ck("takeOutline")) || undefined,
            idea: ck("takeOwn"),
            from: ck("takeFrom") || (ck("takeOwn") ? undefined : ck("takeIdea")),
            camera: ck("takeCamera"),
            aspect: ck("takeAspect"),
            moments: typeof payload.takeMoments === "number" ? payload.takeMoments : undefined,
            lapse: typeof payload.takeLapse === "boolean" ? payload.takeLapse : undefined,
            ir: typeof payload.takeIr === "boolean" ? payload.takeIr : undefined,
            // (the phone, seen in a hand: the tone of the hand — checked again where it is used)
            hand: ck("takeHand"),
            // (the date and time the camera prints — cleaned again where they are used)
            date: ck("takeDate"), time: ck("takeTime"),
            // (THE OPTIONS — footage-options.ts: the time of day, the phone's kind, the camcorder's shape and look, the
            //  length, a house's named cameras — cleaned again where they are used)
            tod: ck("takeTod"), phone: ck("takePhone"), shape: ck("takeShape"), camLook: ck("takeCamLook"), cams: ck("takeCams"),
            // (WHERE — porches.ts: a hand-held camera's place, cleaned again where it is used)
            where: ck("takeWhere"),
            // (THE SCARY METER AND THE JUMPSCARE — scare-dial.ts, cleaned again where they are used)
            fear: ck("takeFear"), jump: payload.takeJump === true,
            tapeYear: typeof payload.takeTapeYear === "number" ? payload.takeTapeYear : undefined,
            seconds: typeof payload.takeSeconds === "number" ? payload.takeSeconds : undefined,
            // (WHO'S IN IT: the one cast as the thing — checked again where it is used: footage-cast.ts)
            cast: ck("takeCast"),
            section: (payload.section as string) || "creator",
            jobId: takeJob,
            // (what the member paid: a film that falls back to one take gives back the difference — footage-film.server.ts)
            ...(payload.prePaid && typeof payload.chargedTokens === "number" && !payload.freeGen ? { charged: { tokens: payload.chargedTokens, fromExtra: typeof payload.chargedFromExtra === "number" ? payload.chargedFromExtra : 0, refunded: payload.ckShortRefunded === true } } : {}),
            resume: ck,
          })
          : payload.takeCamera === "house"
          ? await (await import("./house-take.server")).generateHouseTake({
            shopId,
            scareKey: ck("takeIdea"),
            idea: ck("takeOwn"),
            // (the card the member's own words started from — its direction is where the writer starts)
            from: ck("takeFrom"),
            room: ck("takeRoom"),
            // (ONE TAKE, 2026-12-13: the time of day the member picked, the length they chose — never longer than the rule)
            tod: ck("takeTod"), seconds: typeof payload.takeSeconds === "number" ? payload.takeSeconds : undefined, most: (await import("./footage-options")).ONE_TAKE_MOST,
            lapse: typeof payload.takeLapse === "boolean" ? payload.takeLapse : undefined,
            ir: typeof payload.takeIr === "boolean" ? payload.takeIr : undefined,
            date: ck("takeDate"), time: ck("takeTime"),
            cast: ck("takeCast"),
            section: (payload.section as string) || "creator",
            jobId: takeJob,
            // (ckRoll: a roll asked for and still in the air when the job stopped is waited for, not paid for again;
            //  ckHost: where the kept roll came from — take.server.ts → rollTake)
            resume: { ckScare: ck("ckScare"), ckHouse: ck("ckHouse"), ckSet: ck("ckSet"), ckScene: ck("ckScene"), ckRoll: ck("ckRoll"), ckRaw: ck("ckRaw"), ckHost: ck("ckHost"), ckSpoke: ck("ckSpoke"), ckCut: ck("ckCut") },
          })
          : await (await import("./take.server")).generateTake({
            shopId,
            ideaKey: ck("takeIdea"),
            idea: ck("takeOwn"),
            from: ck("takeFrom"),
            camera: ck("takeCamera"),
            aspect: ck("takeAspect"),
            hand: ck("takeHand"),
            // (the date and time the camera prints — cleaned again where they are used)
            date: ck("takeDate"), time: ck("takeTime"),
            cast: ck("takeCast"),
            section: (payload.section as string) || "creator",
            jobId: takeJob,
            resume: { ckTake: ck("ckTake"), ckStill: ck("ckStill"), ckOpens: ck("ckOpens"), ckRoll: ck("ckRoll"), ckRaw: ck("ckRaw"), ckHost: ck("ckHost"), ckSpoke: ck("ckSpoke"), ckCuts: ck("ckCuts"), ckTrim: ck("ckTrim") },
          });
        // (the piece is created carrying its section and this job — take.server.ts / house-take.server.ts)
        try {
          const takes = await db.asset.count({ where: { shopId, type: "VIDEO_AD" } });
          if (takes >= 1) await unlockAchievement(shopId, "FIRST_TAKE");
          if (takes >= 10) await unlockAchievement(shopId, "SHOW_RUNNER");
          await checkCreationAchievements(shopId);
        } catch { /* non-fatal */ }
        if (payload.prePaid) {
          try { await maybeTickQuestline(payload, shopId, true, takeAssetId); }
          catch (e) { console.error("[job] take accounting failed (non-fatal):", e); }
        }
        break;
      }
      // FILM (Creator) — premium long-form: music video / kids cartoon / short
      // film. Handled before the marketing plumbing, gated at the cheap
      // "creatorvideo" cap (available on all plans, metered by scene count in the
      // route). Its engine generalizes faceless with real i2v CLIPS, not stills.
      if (payload.contentType === "film") {
        if (!shop?.activePlan) throw new Error("Shop missing active plan");
        {
          const { assertCapability } = await import("./capabilities.server");
          assertCapability(shop.activePlan, "creatorvideo");
        }
        let filmAssetId: string;
        const ft = payload.filmTemplate as string | undefined;
        // Any DIALOGUE-pipeline template routes to generateTestMovie (the validated engine):
        // testmovie (Short Film), moral, horror, kidstv (Kids Cartoon · talk), and the sung
        // ports musicvideo + kidsmusic. The cartoon/sing switches live inside the engine, so
        // generateFilm only still serves legacy narrated/sung-over-stills (non-dialogue) ones.
        const { filmTemplate: ftLookup, canNarrate } = await import("./film-engine.server");
        const isDialogueFilm = !!ft && !!ftLookup(ft).dialogue;
        const isLipSyncMusicVideo = !!ft && !!ftLookup(ft).lipSyncSinger;
        if (payload.filmMode === "narrated" && canNarrate(ft)) {
          // NARRATED: one storyteller over illustrated scenes, words on screen — the story formats'
          // second way of being told (the first is acted, below). Its own pipeline.
          const { generateNarratedStory } = await import("./narrated-story.server");
          filmAssetId = await generateNarratedStory({
            shopId,
            template: ft,
            topic: (payload.filmTopic as string) || (payload.topic as string) || "",
            sceneCount: typeof payload.filmScenes === "number" ? payload.filmScenes : undefined,
            narrator: typeof payload.filmNarrator === "string" ? payload.filmNarrator : undefined,
            captions: typeof payload.filmCaptions === "string" ? payload.filmCaptions : undefined,
            gore: payload.filmGore === true,
            aspect: (payload.filmAspect as string | undefined) || undefined,
            cast: Array.isArray(payload.cast) ? (payload.cast as Array<{ name: string; faceUrl?: string | null; kind?: "person" | "cartoon" | "monster"; look?: string }>) : undefined,
            castGenders: Array.isArray(payload.filmCastGenders) ? (payload.filmCastGenders as Array<{ name: string; gender: "m" | "f" }>) : undefined,
            approvedSceneImgs: Array.isArray(payload.approvedSceneImgs) ? (payload.approvedSceneImgs as (string | null)[]) : undefined,
            section: (payload.section as string) || "creator",
            jobId: payload.__jobId as string | undefined,
            // NEXT EPISODE: the series it continues (film-series.ts; checked again here)
            series: (await import("./film-series")).seriesFromPayload(payload.filmSeries),
            // TOLD AGAIN IN ANOTHER LANGUAGE (story-translate.ts): the language, and the story it re-tells.
            // Its translated words arrive as the approved treatment and its pictures as ckImages, below.
            lang: typeof payload.filmLang === "string" ? payload.filmLang : undefined,
            translatedFrom: typeof payload.filmTranslatedFrom === "string" ? payload.filmTranslatedFrom : undefined,
            // THE STORY'S OWN CAST as the storyboard drew it (story-picture.ts)
            castRef: typeof payload.filmCastRef === "string" ? payload.filmCastRef : undefined,
            // THE LADDER (story-motion.ts): told over still pictures, when its maker chose that
            pictures: typeof payload.filmPictures === "string" ? payload.filmPictures : undefined,
            // …and, over its stills, how they move (story-motion.ts → StillCamera — checked again there)
            stillCamera: typeof payload.filmStillCamera === "string" ? payload.filmStillCamera : undefined,
            // MOVED ON A REFERENCE ENGINE (film-engine-costs.ts → storyEngineOf — checked again there): the one word the
            // action wrote on an operator's story, which it was quoted and charged by
            storyEngine: typeof payload.filmStoryEngine === "string" ? payload.filmStoryEngine : undefined,
            // (an operator's own story: today's engine's action lines are theirs alone by default — story-motion.ts → storyActionsMode)
            byOperator: payload.__operator === true,
            // A CHARACTER'S SHOW (character-series.ts): the line it ends on, and which episode this is
            signoff: typeof payload.filmSignoff === "string" ? payload.filmSignoff : undefined,
            show: (await import("./character-series")).showMeta(payload.filmShow),
            // …and who tells it, when the star's own voice does: it is then written as theirs, as "I"
            teller: typeof payload.filmTeller === "string" ? payload.filmTeller : undefined,
            resume: {
              ckTreatment: (payload.ckTreatment as string | undefined) ?? (payload.approvedTreatment as string | undefined),
              ckApproved: payload.ckApproved as string | undefined,
              ckVoPath: payload.ckVoPath as string | undefined,
              ckVoUrl: payload.ckVoUrl as string | undefined,
              ckWords: payload.ckWords as string | undefined,
              ckImages: payload.ckImages as string | undefined,
              ckMusic: payload.ckMusic as string | undefined,
              // (story-motion: the clips a stopped job was still waiting for)
              ckMotion: payload.ckMotion as string | undefined,
              ckCast: payload.ckCast as string | undefined,
              ckPictureFaults: payload.ckPictureFaults as string | undefined,
            },
          });
        } else if (isLipSyncMusicVideo) {
          // ISOLATED lip-sync Music Video engine: full genre song + OmniHuman singer.
          const { generateMusicVideo } = await import("./music-video-pipeline.server");
          filmAssetId = await generateMusicVideo({
            shopId,
            topic: (payload.filmTopic as string) || (payload.topic as string) || "",
            genre: payload.filmGenre as string | undefined,
            sceneCount: typeof payload.filmScenes === "number" ? payload.filmScenes : undefined,
            section: (payload.section as string) || "creator",
            jobId: payload.__jobId as string | undefined,
            songUrl: (payload.filmSongUrl as string | undefined) || undefined, // BYO-song (uploaded track)
            beatFile: typeof payload.filmBeatFile === "string" && payload.filmBeatFile ? payload.filmBeatFile : undefined, // the beat they made, sung over when the job sings
            props: Array.isArray(payload.filmProps) ? (payload.filmProps as string[]) : undefined, // cool-shit props
            customProps: Array.isArray(payload.filmCustomProps) ? (payload.filmCustomProps as Array<{ key: string; label: string; img: string }>) : undefined, // merchant's own props (AI / photo)
            heroUrl: (payload.filmHeroUrl as string | undefined) || undefined, // merchant PICKED an avatar to be the artist
            castExtra: Array.isArray(payload.filmCastExtra) ? (payload.filmCastExtra as Array<{ img: string; name: string }>) : undefined, // extra named cast beyond the lead
            castForScene: (payload.filmCastForScene && typeof payload.filmCastForScene === "object") ? (payload.filmCastForScene as Record<number, string[]>) : undefined, // per-scene cast (owner edit)
            outfits: (payload.filmOutfits && typeof payload.filmOutfits === "object") ? (payload.filmOutfits as Record<string, string>) : undefined, // wardrobe (owner edit)
            outfitImgs: (payload.filmOutfitImgs && typeof payload.filmOutfitImgs === "object") ? (payload.filmOutfitImgs as Record<string, string>) : undefined, // …and the approved picture of each outfit
            artistName: (payload.filmArtistName as string | undefined) || undefined, // picked avatar name (no AI-slop names)
            castNames: Array.isArray(payload.filmCastNames) ? (payload.filmCastNames as string[]) : undefined,
            artistGender: payload.filmArtistGender === "f" ? "f" : payload.filmArtistGender === "m" ? "m" : undefined, // drives the sung VOICE + casting
            castGenders: Array.isArray(payload.filmCastGenders) ? (payload.filmCastGenders as Array<{ name: string; gender: "m" | "f" }>) : undefined,
            aspect: (payload.filmAspect as string | undefined) || undefined, // output shape 9:16 / 16:9 / 1:1
            engine: typeof payload.filmEngine === "string" ? payload.filmEngine : undefined, // the engine its scenes are filmed on (mv-engine.ts; a job from before the choice has none)
            pace: typeof payload.filmPace === "string" ? payload.filmPace : undefined, // how fast it is cut (unset = the genre's pace)
            // how long each scene is (5 or 10): the length is picked in seconds and the pace decides this.
            // A job queued before this existed has none → 10, which is what it was made of.
            sceneSeconds: payload.filmSceneSeconds === 5 ? 5 : 10,
            // lyrics on screen (the maker's pick; a job queued before this existed has none → off)
            captions: payload.filmCaptions === "bold" || payload.filmCaptions === "subtitles" ? payload.filmCaptions : "off",
            approvedSceneImgs: Array.isArray(payload.approvedSceneImgs) ? (payload.approvedSceneImgs as (string | null)[]) : undefined, // storyboard-approved stills
            singVoice: payload.filmSingVoice === true, // opt-in: sing in the avatar's OWN voice (seed-vc)
            artistVoiceId: typeof payload.filmArtistVoiceId === "string" ? payload.filmArtistVoiceId : undefined,
            // a featured verse: the voice of each co-star who sings one (validated when the job was queued)
            featureVoices: Array.isArray(payload.filmFeatureVoices) ? (payload.filmFeatureVoices as Array<{ name: string; voiceId: string; pitch?: number; gender?: "m" | "f" }>) : undefined,

            resume: {
              ckTreatment: (payload.ckTreatment as string | undefined) ?? (payload.approvedTreatment as string | undefined),
              ckSong: payload.ckSong as string | undefined,
              ckSongFit: payload.ckSongFit as string | undefined,
              ckSongKept: payload.ckSongKept as string | undefined, // (the scenes whose lines are sung, when there was no time for all)
              ckSongVoice: payload.ckSongVoice as string | undefined,
              // the song with the featured verse already mixed in, and who sings it
              ckSongFeat: payload.ckSongFeat as string | undefined,
              ckFeatNames: payload.ckFeatNames as string | undefined,
              ckArtist: payload.ckArtist as string | undefined,
            },
          });
        } else if (ft === "testprocess" || isDialogueFilm) {
          // ISOLATED dialogue experiments — their own engine; generateFilm untouched.
          // "testprocess" = the hybrid lip-sync pipeline (silent performed shot + cast-voice
          // TTS + sync-3 on the speaker); "testmovie" = the Veo-native path, unchanged.
          const { generateTestMovie } = await import("./film-dialogue.server");
          // THE BOARD'S SEEDS (film-seeds.ts — FILM_BOARD_SEEDS): an acted film made from a board whose places were drawn
          // takes those pictures NOW, when it starts — not when it was queued, so seeds that landed while it waited in line
          // come too. Copied into ITS OWN payload, here, before its options are built (critique 1: the engine reads the
          // places and the looks from what it is handed), and into its row (a restart keeps them; `seedsTaken` — never
          // twice). Only the acted film: never a told, sung or lip-synced one (critique 19). Off: nothing is copied.
          if (ft !== "testprocess" && seedsAllowedFor(ftLookup(ft), payload.filmMode) && typeof payload.seedsFrom === "string" && payload.seedsFrom && !payload.seedsTaken && filmBoardSeedsOn() && typeof payload.__jobId === "string") {
            Object.assign(payload, await takeBoardSeeds({ jobId: payload.__jobId, shopId, from: payload.seedsFrom, filmPrint: typeof payload.boardPrint === "string" ? payload.boardPrint : "", skip: seedsSkipOf(payload.seedsSkip) }));
          }
          filmAssetId = await generateTestMovie(await testMovieOpts(shopId, payload));
        } else if ((payload.filmTemplate as string | undefined) === "avatardialogue") {
          // ISOLATED audio-driven pipeline — locked actors + fixed voices (HeyGen).
          const { generateAvatarDialogue } = await import("./film-dialogue-avatar.server");
          filmAssetId = await generateAvatarDialogue({
            shopId,
            template: "avatardialogue",
            topic: (payload.filmTopic as string) || (payload.topic as string) || "",
            sceneCount: typeof payload.filmScenes === "number" ? payload.filmScenes : undefined,
            section: (payload.section as string) || "creator",
            jobId: payload.__jobId as string | undefined,
            resume: {
              ckTreatment: (payload.ckTreatment as string | undefined) ?? (payload.approvedTreatment as string | undefined),
              ckVoices: payload.ckVoices as string | undefined,
              ckImage: payload.ckImage as string | undefined,
              ckMasks: payload.ckMasks as string | undefined,
              ckClips: payload.ckClips as string[] | undefined,
            },
          });
        } else {
          const { generateFilm } = await import("./film-engine.server");
          filmAssetId = await generateFilm({
            shopId,
            template: payload.filmTemplate as string | undefined,
            topic: (payload.filmTopic as string) || (payload.topic as string) || "",
            sceneCount: typeof payload.filmScenes === "number" ? payload.filmScenes : undefined,
            // Skit: the real product kept pin-sharp in every scene.
            product: payload.filmProductImageUrl ? { title: payload.filmProductTitle as string | undefined, imageUrl: payload.filmProductImageUrl as string, description: payload.filmProductDescription as string | undefined } : undefined,
            section: (payload.section as string) || "creator",
            jobId: payload.__jobId as string | undefined,
            approvedSceneImgs: Array.isArray(payload.approvedSceneImgs) ? (payload.approvedSceneImgs as (string | null)[]) : undefined, // storyboard-approved stills
            resume: {
              // Merchant-approved treatment from the free preview wins on the first
              // run (checkpoint wins on resume) — rendered verbatim, no re-write.
              ckTreatment: (payload.ckTreatment as string | undefined) ?? (payload.approvedTreatment as string | undefined),
              ckCastRef: payload.ckCastRef as string | undefined,
              ckClips: payload.ckClips as string[] | undefined,
              ckMusic: payload.ckMusic as string | undefined,
            },
          });
        }
        await tagAssetSection(filmAssetId, payload.section as string | undefined, payload.__jobId as string | undefined);
        // (made on a cheaper engine than it was quoted on: the difference goes back — never the other way)
        await settleFilmEngine({ assetId: filmAssetId, shopId, payload });
        // A CHARACTER'S SHOW: an episode a channel made is posted the way any channel's drop is (when the
        // show is on auto-post). Non-fatal — the episode is in the Archive whether or not the post lands.
        if (payload.seriesId && payload.seriesAutoPost) {
          try {
            const { postCreatorDrop } = await import("./creator-series.server");
            await postCreatorDrop({ shopId, assetId: filmAssetId, seriesId: payload.seriesId as string, topic: (payload.seriesName as string | undefined) || undefined, platforms: payload.seriesPlatforms as string[] | undefined });
          } catch (e) {
            console.error("[series] an episode's auto-post failed (non-fatal):", e);
          }
        }
        try {
          await unlockAchievement(shopId, "FACELESS_FIRST");
          const takes = await db.asset.count({ where: { shopId, type: "VIDEO_AD" } });
          if (takes >= 1) await unlockAchievement(shopId, "FIRST_TAKE");
          if (takes >= 10) await unlockAchievement(shopId, "SHOW_RUNNER");
          await checkCreationAchievements(shopId);
        } catch { /* non-fatal */ }
        if (payload.prePaid) {
          try { await maybeTickQuestline(payload, shopId, true, filmAssetId); }
          catch (e) { console.error("[job] film accounting failed (non-fatal):", e); }
        }
        break;
      }
      if (!shop?.activePlan) throw new Error("Shop missing active plan");
      // Marketing video needs a brand voice; creator-section video does NOT — a
      // standalone Creator plan has no brand profile. (Faceless was handled
      // above; casual clips are below.) Synthesize a neutral default so the
      // pipelines fall back to the merchant's own direction/prompt — both read
      // brand JSON with a `|| "{}"` guard, so empty is safe.
      if (!shop.brandProfile && payload.section !== "creator") {
        throw new Error("Shop missing brand profile or active plan");
      }
      const bp: BrandProfile = shop.brandProfile ?? {
        id: `creator-${shopId}`, shopId, createdAt: new Date(), updatedAt: new Date(),
        voiceJson: "{}", visualJson: "{}", productJson: "{}",
      };
      // Belt-and-braces tier gate: the route already checked, but a downgrade
      // between enqueue and run must not slip a locked generator through. A throw
      // here terminal-fails the job → refundPrepaidOnce returns tokens.
      // videoCapabilityForSection routes creator-section video to the cheap
      // "creatorvideo" cap and marketing video to its full video/cartoon/anthem.
      {
        const { assertCapability, videoCapabilityForSection } = await import("./capabilities.server");
        assertCapability(shop.activePlan, videoCapabilityForSection((payload.section as string) || undefined, (payload.contentType as string) || undefined));
      }
      // GROUND THE SCRIPT IN REAL FACTS — the same win generateImageAd gets.
      // Every video script/VO/lyric writer takes productDescription as its
      // source of product specifics, but the Studio/Archive/Questline payloads
      // set it to the merchant's free-text DIRECTION (also carried as
      // customPrompt), so the writers were told the direction was product fact.
      // Resolve the merchant's own catalogue description by title — the same
      // single lookup generateImageAd uses, so grounding reaches every entry
      // point and all five pipelines without threading a new payload field — and
      // prefer it. This runs on an ALREADY-PAID job, so the lookup must NEVER
      // throw (a DB hiccup must not terminal-fail a paid render); on any miss it
      // falls back to whatever the payload carried.
      const groundedDescription =
        (await (async () => {
          try {
            const row = await db.catalogProduct.findFirst({
              where: { shopId, title: payload.productTitle as string },
              select: { description: true },
            });
            return (row?.description || "").trim() || null;
          } catch { return null; }
        })()) ?? (payload.productDescription as string | undefined);
      // Provenance label for the finished take's card in the Studio.
      let origin: string | undefined;
      if (payload.questlineId) {
        try {
          const ql = await db.questline.findUnique({ where: { id: payload.questlineId as string }, select: { name: true } });
          origin = `⚔ QUEST · ${(ql?.name || "CAMPAIGN").toUpperCase()}`;
        } catch { origin = "⚔ QUEST"; }
      } else if (payload.initiator) {
        origin = `🎬 BY ${(payload.initiator as string).toUpperCase()}`;
      }
      let forgedAssetId: string | undefined;
      if (payload.contentType === "cartoon") {
        // CARTOON → illustrated keyframe (style-locked) animated by kling,
        // with a style-cast narrator. Lazy import keeps the pipeline cold
        // until the first cartoon job.
        const { generateCartoonAd } = await import("./cartoon-ad-pipeline.server");
        forgedAssetId = await generateCartoonAd({
          shopId,
          brandProfile: bp,
          productTitle: payload.productTitle as string,
          productDescription: groundedDescription,
          productImageUrl: payload.productImageUrl as string | undefined,
          styleKey: (payload.cartoonStyle as string) || "dreamanime",
          avatarId: payload.avatarId as string | undefined,
          avatarVariant: payload.avatarVariant != null ? Number(payload.avatarVariant) : 0,
          direction: payload.customPrompt as string | undefined,
          serviceMode: payload.serviceMode === true,
          videoEngine: payload.videoEngine as string | undefined,
          // So an engine-downgrade refund credits the bucket the spend came
          // out of, rather than turning purchased tokens into expiring ones.
          chargedFromExtra: typeof payload.chargedFromExtra === "number" ? payload.chargedFromExtra : undefined,
          productSize: payload.productSize as string | undefined,
          origin,
          jobId: payload.__jobId as string | undefined,
          resume: {
            script: payload.ckScript as string | undefined,
            // Seed from the Studio-approved Combine frame when present (cartoon
            // rejoined the hub 2026-10-26: its Combine renders the STYLED keyframe
            // and the merchant approves it), else the checkpointed keyframe. A
            // local /renders URL survives the approve→generate gap + the expiry probe.
            keyframeUrl: (payload.composedFrameUrl as string | undefined) || (payload.ckKeyframeUrl as string | undefined),
            klingPredictionId: payload.ckKlingId as string | undefined,
            animUrl: payload.ckAnimUrl as string | undefined,
            // Which MODEL animated it, so a resumed run can still reconcile a
            // premium-engine surcharge, plus the claim flag so it cannot pay
            // that refund twice.
            animModel: payload.ckAnimModel as string | undefined,
            engineRefunded: payload.ckEngineRefunded === true,
            // Which engine made that clip — a baked lip-sync must not be
            // reassembled as if it were silent motion after a restart.
            animLipSynced: payload.ckAnimLipSynced as boolean | undefined,
            audioUrl: payload.ckAudioUrl as string | undefined,
          },
        });
      } else if (payload.contentType === "commercial") {
        // COMMERCIAL → cinematic multi-scene story ad with a real-photo
        // packshot finale, on OUR stack (shot list → scene keyframes →
        // kling → VO → letterboxed assembly). Lazy import, same as the rest.
        const { generateCommercialAd } = await import("./commercial-ad-pipeline.server");
        forgedAssetId = await generateCommercialAd({
          shopId,
          brandProfile: bp,
          productTitle: payload.productTitle as string,
          productDescription: groundedDescription,
          productImageUrl: payload.productImageUrl as string | undefined,
          serviceMode: payload.serviceMode === true,
          videoEngine: payload.videoEngine as string | undefined,
          chargedFromExtra: typeof payload.chargedFromExtra === "number" ? payload.chargedFromExtra : undefined,
          direction: payload.customPrompt as string | undefined,
          origin,
          jobId: payload.__jobId as string | undefined,
          resume: {
            // Merchant-approved shot-plan from the step-2 preview wins on the
            // first run (checkpoint wins on resume) → no regeneration, the words
            // the merchant read are the words that render.
            plan: (payload.ckCommercialPlan as string | undefined) ?? (payload.approvedPlan as string | undefined),
            keyframeUrls: payload.ckCommercialKeyframes as string | undefined,
            clipUrls: payload.ckCommercialClips as string | undefined,
            clipModels: payload.ckCommercialClipModels as string | undefined,
            engineRefunded: payload.ckEngineRefunded === true,
            audioUrl: payload.ckCommercialAudio as string | undefined,
            endcardUrl: payload.ckCommercialEndcard as string | undefined,
          },
        });
      } else if (payload.contentType === "jingle") {
        // ANTHEM → sung theme song, lipsynced by the cast singer (photoreal
        // or cartoon-styled), or played over a hero product clip.
        const { generateJingleAd } = await import("./jingle-ad-pipeline.server");
        forgedAssetId = await generateJingleAd({
          shopId,
          brandProfile: bp,
          productTitle: payload.productTitle as string,
          productDescription: groundedDescription,
          productImageUrl: payload.productImageUrl as string | undefined,
          composedFrameUrl: typeof payload.composedFrameUrl === "string" ? payload.composedFrameUrl : undefined,
          avatarId: payload.avatarId as string | undefined,
          avatarVariant: payload.avatarVariant != null ? Number(payload.avatarVariant) : 0,
          cartoonStyle: payload.cartoonStyle as string | undefined,
          direction: payload.customPrompt as string | undefined,
          serviceMode: payload.serviceMode === true,
          jingleStyle: (payload.jingleStyle as string | undefined) || undefined, // step-2 musical-style pick
          captions: payload.captions !== false, // step-2 captions toggle (default on)
          videoEngine: payload.videoEngine as string | undefined,
          chargedFromExtra: typeof payload.chargedFromExtra === "number" ? payload.chargedFromExtra : undefined,
          origin,
          jobId: payload.__jobId as string | undefined,
          resume: {
            // Merchant-approved jingle lyrics from the step-2 preview (checkpoint
            // wins on resume) — sung verbatim, no re-write.
            lyrics: (payload.ckLyrics as string | undefined) ?? (payload.approvedLyrics as string | undefined),
            songUrl: payload.ckSongUrl as string | undefined,
            engine: payload.ckEngine as string | undefined,
            styledUrl: payload.ckStyledUrl as string | undefined,
            omniPredictionId: payload.ckOmniId as string | undefined,
            talkingUrl: payload.ckTalkingUrl as string | undefined,
            singEngine: payload.ckSingEngine as string | undefined,
            keyframeUrl: payload.ckKeyframeUrl as string | undefined,
            klingPredictionId: payload.ckKlingId as string | undefined,
            animModel: payload.ckAnimModel as string | undefined,
            engineRefunded: payload.ckEngineRefunded === true,
            animUrl: payload.ckAnimUrl as string | undefined,
          },
        });
      } else if (payload.avatarId) {
        // Presenter cast → full UGC ad pipeline (script → voice → talking
        // performance → captioned assembly). Zeely-class output.
        forgedAssetId = await generateUgcAd({
          shopId,
          brandProfile: bp,
          productTitle: payload.productTitle as string,
          productDescription: groundedDescription,
          productImageUrl: payload.productImageUrl as string | undefined,
          avatarId: payload.avatarId as string,
          avatarVariant: payload.avatarVariant != null ? Number(payload.avatarVariant) : 0,
          direction: payload.customPrompt as string | undefined,
          captions: payload.captions !== false,
          origin,
          jobId: payload.__jobId as string | undefined,
          composedFrameUrl: payload.composedFrameUrl as string | undefined,
          holdProduct: payload.holdProduct === true,
          wearProduct: payload.wearProduct === true,
          serviceMode: payload.serviceMode === true,
          scene: payload.scene as string | undefined,
          // The Studio's size control was reaching the payload and stopping
          // here: generateUgcAd reads productSize and this dispatch never sent
          // it, so "Large" fell through to inference and a case came out
          // palm-sized. A control the merchant sets has to arrive.
          productSize: payload.productSize as string | undefined,
          resume: {
            // Merchant-approved spoken script from the step-2 preview (checkpoint
            // wins on resume) — performed verbatim, no re-write.
            script: (payload.ckScript as string | undefined) ?? (payload.approvedScript as string | undefined),
            audioUrl: payload.ckAudioUrl as string | undefined,
            composedUrl: payload.ckComposedUrl as string | undefined,
            omniPredictionId: payload.ckOmniId as string | undefined,
            // kling keeps its OWN key: a silent clip resumed as "omni-human"
            // makes assembly map an audio stream that isn't there
            klingPredictionId: payload.ckKlingId as string | undefined,
            falRequestId: payload.ckFalRequestId as string | undefined,
            falError: payload.ckFalError as string | undefined,
            talkingUrl: payload.ckTalkingUrl as string | undefined,
            engine: payload.ckEngine as string | undefined,
          },
        });
      } else {
        // PRODUCT ONLY → showcase reel (minimax i2v seeded with product image)
        forgedAssetId = await generateVideoAd({
          shopId,
          brandProfile: bp,
          plan: shop.activePlan,
          productTitle: payload.productTitle as string,
          productDescription: groundedDescription,
          productImageUrl: payload.productImageUrl as string | undefined,
          style: "PRODUCT_HIGHLIGHT",
          serviceMode: payload.serviceMode === true,
          customPrompt: payload.customPrompt as string | undefined,
          videoEngine: payload.videoEngine as string | undefined,
          commercial: payload.commercial === true,
          breakout: payload.breakout === true,
          // Creator (casual) video is a CREATIVE SCENE the user described, not a
          // product showcase — flip the prompt builder to scene mode. Marketing
          // (section !== "creator") stays on the product-showcase brief.
          creative: payload.section === "creator" && payload.serviceMode !== true && payload.commercial !== true && payload.breakout !== true,
          // Casual creative Frame + Length (ignored unless `creative`); chargedTokens
          // lets the aspect-refund repay the ACTUAL casual price, not 150.
          aspect: typeof payload.videoAspect === "string" ? payload.videoAspect : undefined,
          durationSec: typeof payload.videoDurationSec === "number" ? payload.videoDurationSec : (payload.videoDurationSec ? Number(payload.videoDurationSec) : undefined),
          chargedTokens: typeof payload.chargedTokens === "number" ? payload.chargedTokens : undefined,
          // jobId + resume: without these the prediction id is never
          // checkpointed, so each of the 3 attempts bought a BRAND-NEW video
          jobId: payload.__jobId as string | undefined,
          // The engine-downgrade refund needs the bucket split, exactly as the
          // terminal-failure refund above already uses it.
          chargedFromExtra: typeof payload.chargedFromExtra === "number" ? payload.chargedFromExtra : undefined,
          resume: {
            predictionId: payload.ckVideoPredId as string | undefined,
            engineRefunded: payload.ckEngineRefunded === true,
            aspectRefunded: payload.ckAspectRefunded === true,
          },
        });
      }
      await stampProductUrl(forgedAssetId, payload);
      await tagAssetSection(forgedAssetId, payload.section as string | undefined, payload.__jobId as string | undefined);

      // Accounting. Questline videos were pre-paid on accept (tokens) and don't
      // touch the manual video quota; standalone Studio videos burn a take.
      try {
        if (payload.prePaid) {
          await maybeTickQuestline(payload, shopId, true, forgedAssetId);
        } else {
          await db.plan.update({
            where: { id: shop.activePlan.id },
            data: { videoUsed: { increment: 1 } },
          });
          const xp = await awardXp(shopId, XP_EVENTS.videoGenerated);
          if (xp?.leveledUp) await checkLevelAchievements(shopId, xp.level);
        }
      } catch (e) {
        console.error("[job] video accounting failed (non-fatal):", e);
      }
      // take-count achievements (campaign + studio takes both count)
      try {
        const takes = await db.asset.count({ where: { shopId, type: "VIDEO_AD" } });
        if (takes >= 1) await unlockAchievement(shopId, "FIRST_TAKE");
        if (takes >= 10) await unlockAchievement(shopId, "SHOW_RUNNER");
        await checkCreationAchievements(shopId);
      } catch { /* non-fatal */ }
      break;
    }

    case "EDIT_VIDEO": {
      // Creator "edit a video" — ONE ffmpeg op (trim / caption / speed) on an
      // uploaded clip. No provider, no quota counter; token-metered like the
      // other cheap Creator paths. The ffmpeg half (video-edit.server.ts) reads
      // the uploaded source, runs the single re-encode, stores the result under
      // data/renders and hands back a /renders/<name> URL — so all we do here is
      // create the Asset on that URL, exactly like a casual video.
      if (!shop?.activePlan) throw new Error("Shop missing active plan");
      // Belt-and-braces tier gate, mirroring the casual video case above: a
      // downgrade between enqueue and run must not slip a locked path through.
      // The enqueue side (web.studio videoedit) asserts "creatorvideo"; a throw
      // here terminal-fails the job → refundPrepaidOnce returns the tokens.
      // (a CUT of a video they already made, web.cut.$id.tsx, is open to every plan: it is their own piece, trimmed)
      // (so is an edit they DESCRIBE of a stretch of it, "fix": the same editor, admin-only at its door until it is proven)
      if (payload.editOp !== "cut" && payload.editOp !== "fix") {
        const { assertCapability } = await import("./capabilities.server");
        assertCapability(shop.activePlan, "creatorvideo");
      }
      // Field-for-field with the payload written in web.studio's videoedit action.
      const storedUrl = await editVideo({
        sourceVideoUrl: payload.sourceVideoUrl as string,
        op: payload.editOp as VideoEditOp,
        startSec: typeof payload.startSec === "number" ? payload.startSec : undefined,
        endSec: typeof payload.endSec === "number" ? payload.endSec : undefined,
        captionText: typeof payload.captionText === "string" ? payload.captionText : undefined,
        speed: typeof payload.speed === "number" ? payload.speed : undefined,
        edl: typeof payload.edl === "string" ? payload.edl : undefined,
      });
      // Same Asset shape a casual video gets (video-generation.server.ts): a
      // VIDEO_AD with videoUrl in bodyJson so the Gallery + remix read it like
      // any other clip. metaJson records how it was made so the card/remix know.
      const editTitle =
        (typeof payload.title === "string" && payload.title.trim()) ||
        `Edited video — ${String(payload.editOp || "edit")}`;
      const editAsset = await db.asset.create({
        data: {
          shopId,
          type: "VIDEO_AD",
          status: "PENDING",
          title: editTitle,
          bodyJson: JSON.stringify({ style: "VIDEO_EDIT", videoUrl: storedUrl, sourceUrl: payload.sourceVideoUrl || null }),
          metaJson: JSON.stringify({
            style: "VIDEO_EDIT",
            editOp: payload.editOp || null,
            startSec: typeof payload.startSec === "number" ? payload.startSec : null,
            endSec: typeof payload.endSec === "number" ? payload.endSec : null,
            captionText: typeof payload.captionText === "string" ? payload.captionText : null,
            speed: typeof payload.speed === "number" ? payload.speed : null,
            sourceVideoUrl: payload.sourceVideoUrl || null,
          }),
        },
      });
      // Land it in the Creator gallery (same tagger the casual video uses).
      await tagAssetSection(editAsset.id, payload.section as string | undefined, payload.__jobId as string | undefined);
      // take-count achievements — an edited clip is still a VIDEO_AD take.
      try {
        const takes = await db.asset.count({ where: { shopId, type: "VIDEO_AD" } });
        if (takes >= 1) await unlockAchievement(shopId, "FIRST_TAKE");
        if (takes >= 10) await unlockAchievement(shopId, "SHOW_RUNNER");
        await checkCreationAchievements(shopId);
      } catch { /* non-fatal */ }
      break;
    }

    case "GENERATE_SONG": {
      // Creator "Make music" — standalone AI audio track. Token-only (no quota
      // counter like video). Prompt rides payload.musicPrompt. The generator
      // writes the AUDIO asset; we just stamp + tag it into the Creator gallery.
      if (!shop?.activePlan) throw new Error("Shop missing active plan");
      // Belt-and-braces tier gate, like the video case: a downgrade between
      // enqueue and run must not slip a locked generator through. A throw here
      // terminal-fails the job → refundPrepaidOnce returns the tokens.
      {
        const { assertCapability } = await import("./capabilities.server");
        assertCapability(shop.activePlan, "music");
      }
      const musicAssetId = await generateMusic({
        shopId,
        prompt: (payload.musicPrompt as string) || (payload.direction as string) || "",
        title: payload.productTitle as string | undefined,
      });
      await stampProductUrl(musicAssetId, payload);
      await tagAssetSection(musicAssetId, payload.section as string | undefined, payload.__jobId as string | undefined);
      try {
        const tracks = await db.asset.count({ where: { shopId, type: "AUDIO" } });
        if (tracks >= 1) await unlockAchievement(shopId, "MUSIC_FIRST");
        if (tracks >= 10) await unlockAchievement(shopId, "MUSIC_TEN");
        await checkCreationAchievements(shopId);
      } catch { /* non-fatal */ }
      if (payload.prePaid) {
        try { await maybeTickQuestline(payload, shopId, true, musicAssetId); }
        catch (e) { console.error("[job] song accounting failed (non-fatal):", e); }
      }
      break;
    }

    case "SEND_ABANDONED_CART": {
      // Fires ~1h after a checkout was abandoned. Send only if still pending
      // (no order came through), we have an email, and email is connected.
      const id = payload.abandonedCheckoutId as string;
      const ac = await db.abandonedCheckout.findUnique({ where: { id } });
      if (!ac || ac.status !== "pending") break; // recovered / already handled
      if (!ac.email) {
        await db.abandonedCheckout.update({ where: { id }, data: { status: "skipped" } });
        break;
      }
      let items: { title?: string }[] = [];
      try { items = JSON.parse(ac.itemsJson); } catch { /* empty */ }
      // WIN THE SEND BEFORE SENDING. A worker retry (or two overlapping ticks)
      // both passed the pending read above and both mailed the shopper twice —
      // the read is not the claim. Flip pending→emailed with a CONDITIONAL
      // updateMany, exactly like the claim in processNextJob and the recovery
      // flip in the ORDERS_CREATE webhook: only the caller whose count === 1
      // owns the send; everyone else bails having done nothing.
      const claim = await db.abandonedCheckout.updateMany({
        where: { id, status: "pending" },
        data: { status: "emailed" },
      });
      if (claim.count !== 1) break; // someone else is sending (or it recovered)
      // Route through the shared brand-email path — NOT writeMarketingEmail +
      // sendEmail directly. sendBrandEmail is the one place that attaches a
      // working unsubscribe link + List-Unsubscribe header (CAN-SPAM), honours
      // opt-outs, and — because an automated email is a metered generation —
      // gates on activePlan.active and spends TOKEN_COST.email (refunding on a
      // failed send). The direct path did none of that: a dead "Unsubscribe"
      // footer, and free unmetered AI emails from a cancelled shop.
      const { sendBrandEmail } = await import("./email-flows.server");
      const r = await sendBrandEmail(shopId, {
        to: ac.email,
        kind: "abandoned_cart",
        productTitle: items[0]?.title,
        ctaUrl: ac.recoveryUrl || undefined,
      });
      // Nothing was delivered → record it as skipped so the merchant's reporting
      // reflects reality (sendBrandEmail already refunded any tokens it spent).
      if (!r.ok) await db.abandonedCheckout.update({ where: { id }, data: { status: "skipped" } });
      break;
    }

    case "SEND_WELCOME": {
      const { sendBrandEmail } = await import("./email-flows.server");
      await sendBrandEmail(shopId, { to: payload.email as string, kind: "welcome" });
      break;
    }

    case "SEND_POST_PURCHASE": {
      const { sendBrandEmail } = await import("./email-flows.server");
      await sendBrandEmail(shopId, { to: payload.email as string, kind: "post_purchase", productTitle: payload.productTitle as string | undefined });
      break;
    }

    case "SEND_WINBACK": {
      // fires +45d after an order — but only if they haven't ordered AGAIN since
      // (a newer order advances lastOrderAt past this timer's snapshot → skip).
      const email = payload.email as string;
      const orderAt = payload.orderAt as string;
      const lc = await db.customerLifecycle.findUnique({ where: { shopId_email: { shopId, email } } });
      if (!lc || (orderAt && lc.lastOrderAt.getTime() > new Date(orderAt).getTime())) break;
      const { sendBrandEmail } = await import("./email-flows.server");
      await sendBrandEmail(shopId, { to: email, kind: "winback" });
      break;
    }

    case "FORGE_COMPANION": {
      // Free custom companion: base + blink + cheer frames, cut out, stored
      // in the DB, installed as the shop's active partner. Lazy import keeps
      // the replicate helpers out of the hot path.
      const { forgeCompanion } = await import("./companion.server");
      await forgeCompanion(shopId, payload.prompt as string, payload.name as string);
      break;
    }


    case "FORGE_CUSTOM_AVATAR": {
      // "Turn your brand mascot into a marketing tool" — four wardrobe
      // portraits forged from the merchant's uploaded reference.
      const { forgeCustomAvatar } = await import("./custom-avatars.server");
      await forgeCustomAvatar(payload.customAvatarId as string);
      // The portraits exist — start the rest of the presenter's kit (the cut-outs, and the 3D view
      // of each outfit that the creation price paid for). In the background and never fatal: the
      // presenter is delivered either way, and the Presenters page starts anything left undone.
      void import("./presenter-kit.server")
        .then((m) => m.ensureKits(shopId))
        .catch((e) => console.error(`[kit] could not start the kit after forging: ${e instanceof Error ? e.message : e}`));
      break;
    }

    case "LAUNCH_CAMPAIGN": {
      await launchCampaign({
        assetId: payload.assetId as string,
        shopId,
        platform: payload.platform as "META" | "TIKTOK",
        weeklyBudgetCents: payload.weeklyBudgetCents as number,
        // Makes the launch idempotent across THIS job's retries — without it a
        // failure after the platform call created a second real campaign.
        jobId: payload.__jobId as string | undefined,
      });
      break;
    }

    case "DECISIONING_PASS": {
      await runDecisioningPass();
      break;
    }

    case "DRAW_FILM_SEEDS": {
      // AN ACTED FILM'S BOARD (film-seeds.ts): the film's real opening picture of each place, drawn before Generate — the
      // engine's own steps up to each place's picture, and nothing after (no clip, no voice, no piece).
      await drawFilmSeeds(shopId, shop, payload);
      break;
    }

    default:
      throw new Error(`Unknown job type: ${type}`);
  }
}
