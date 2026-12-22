/* STOP A FILM THAT IS RENDERING (2026-12-21 — the owner, of a film started on a bug that would run another half hour: "Stop it").
 * The row is closed as failed, in words the member reads as their own doing; the run itself finds out the next time it saves
 * where it is (ugc-ad-pipeline.server.ts → checkpointJob) and goes no further, so nothing more is asked of a video model.
 * What was already filmed was paid for: a film stopped part-way gives no tokens back, and the button says so. */
import { db } from "../db.server";
import { STOPPED_BY_MAKER } from "./ugc-ad-pipeline.server";

export async function stopJob(shopId: string, jobId: string): Promise<boolean> {
  if (!jobId) return false;
  const done = await db.job.updateMany({ where: { id: jobId, shopId, status: "IN_PROGRESS", type: "GENERATE_VIDEO_AD" }, data: { status: "FAILED", lastError: STOPPED_BY_MAKER } });
  if (done.count) console.log(`[worker] job ${jobId} stopped by its maker`);
  return done.count === 1;
}
