/* A VIDEO OF THE MAKER'S OWN, BROUGHT TO THE EDITOR (cut-upload.ts says why and the rules). POST only: the file comes in,
 * one plain MP4 of it is kept beside the renders, a piece is recorded in the Archive, and the answer is that piece's id —
 * the page then opens /web/cut/<id>. Nothing is charged: saving a cut is what costs (web.cut.$id.tsx). */
import { json, type ActionFunctionArgs } from "@remix-run/node";
import { db } from "../db.server";
import { requireWebIdentity } from "../lib/web-auth.server";
import { readUiLang, tr } from "../lib/ui-i18n";
import { isAdminEmail } from "../lib/admin.server";
import { CUT_UPLOAD_MAX_BYTES, CUT_UPLOAD_MAX_S, CUT_UPLOAD_PER_DAY, CUT_UPLOAD_SCALE, cutUploadCopies, cutUploadExt, cutUploadName, cutUploadOpen, cutUploadTitle } from "../lib/cut-upload";

export async function loader() { throw new Response("Not found", { status: 404 }); }

export async function action({ request }: ActionFunctionArgs) {
  const { shop, account } = await requireWebIdentity(request);
  const lang = await readUiLang(request);
  if (request.method !== "POST") return json({ error: tr(lang, "Unknown edit.") }, { status: 405 });
  if (!cutUploadOpen(isAdminEmail(account.email))) return json({ error: tr(lang, "Unknown edit.") }, { status: 403 });
  // (open to every member since 12-30: a member on a plan, and a day's worth at most — each upload is kept on our disk)
  if (!isAdminEmail(account.email)) {
    const plan = await db.shop.findUnique({ where: { id: shop.id }, select: { activePlan: { select: { active: true } } } });
    if (!plan?.activePlan?.active) return json({ error: tr(lang, "Pick a plan to make this.") });
    const today = await db.asset.count({ where: { shopId: shop.id, type: "VIDEO_AD", createdAt: { gte: new Date(Date.now() - 24 * 3600 * 1000) }, metaJson: { contains: '"uploaded":true' } } });
    if (today >= CUT_UPLOAD_PER_DAY) return json({ error: tr(lang, "That is today's {n} uploads. Come back tomorrow for more.", { n: CUT_UPLOAD_PER_DAY }) });
  }
  // (said before the body is read, so a file far too large is not taken into memory first)
  if (Number(request.headers.get("content-length") || 0) > CUT_UPLOAD_MAX_BYTES + 2 * 1024 * 1024) return json({ error: tr(lang, "Video too large — keep it under 150 MB.") });
  let form: FormData;
  try { form = await request.formData(); } catch { return json({ error: tr(lang, "That upload didn't arrive whole. Try again.") }); }
  const vid = form.get("video");
  if (!vid || typeof vid === "string" || vid.size === 0) return json({ error: tr(lang, "Add a video to edit — upload an MP4, MOV or WebM.") });
  const ext = cutUploadExt(vid.type, vid.name);
  if (!ext) return json({ error: tr(lang, "That file isn't a video — use an MP4, MOV or WebM.") });
  if (vid.size > CUT_UPLOAD_MAX_BYTES) return json({ error: tr(lang, "Video too large — keep it under 150 MB.") });

  const [fs, path, os, crypto, cp] = await Promise.all([import("node:fs"), import("node:path"), import("node:os"), import("node:crypto"), import("node:child_process")]);
  const rendersDir = path.join(process.cwd(), "data", "renders");
  // THE DISK GUARD (disk-guard.ts): a video is never taken onto a disk too full to hold what is made from it
  {
    const { diskGuardWhy, diskMinFreeGb } = await import("../lib/disk-guard");
    let freeGb: number | null = null;
    try { const st = fs.statfsSync(rendersDir); freeGb = (st.bavail * st.bsize) / 1e9; } catch { freeGb = null; }
    if (diskGuardWhy(freeGb, diskMinFreeGb(process.env))) { console.error(`[cut-upload] not taken: ${freeGb === null ? "?" : freeGb.toFixed(2)} GB free on the renders disk`); return json({ error: tr(lang, "We couldn't take your video right now because our storage is full. Please try again a little later.") }); }
  }
  const { runFfmpeg, ffprobeBin, ffprobeDuration } = await import("../lib/ugc-ad-pipeline.server");
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "cutup-"));
  try {
    const src = path.join(tmp, `in.${ext}`), out = path.join(tmp, "out.mp4");
    fs.writeFileSync(src, Buffer.from(await vid.arrayBuffer()));
    let dur = 0;
    try { dur = ffprobeDuration(src); } catch { dur = 0; }
    if (!(dur > 0.5)) return json({ error: tr(lang, "We couldn't read that video. Try another file.") });
    if (dur > CUT_UPLOAD_MAX_S + 0.5) return json({ error: tr(lang, "Keep it under {n} minutes for now.", { n: Math.round(CUT_UPLOAD_MAX_S / 60) }) });
    // WHAT IT IS: its picture's kind and size, whether a phone flagged it sideways, its sound's kind
    const probe: { vcodec?: string; acodec?: string; rotation?: number; w?: number; h?: number } = {};
    try {
      const r = cp.spawnSync(ffprobeBin(), ["-v", "error", "-show_entries", "stream=codec_type,codec_name,width,height:stream_tags=rotate:stream_side_data=rotation", "-of", "json", src], { encoding: "utf8", timeout: 15_000 });
      const streams = (JSON.parse(String(r.stdout || "{}")).streams || []) as Array<Record<string, unknown>>;
      const v = streams.find((s) => s.codec_type === "video"), a = streams.find((s) => s.codec_type === "audio");
      if (v) {
        probe.vcodec = String(v.codec_name || ""); probe.w = Number(v.width) || 0; probe.h = Number(v.height) || 0;
        const tag = Number((v.tags as Record<string, unknown> | undefined)?.rotate);
        const side = ((v.side_data_list as Array<Record<string, unknown>> | undefined) || []).map((s) => Number(s.rotation)).find((n) => Number.isFinite(n));
        probe.rotation = Number.isFinite(side) ? (side as number) : Number.isFinite(tag) ? tag : 0;
      }
      if (a) probe.acodec = String(a.codec_name || "");
    } catch { /* unsure: remade below */ }
    if (!probe.vcodec) return json({ error: tr(lang, "We couldn't read that video. Try another file.") });
    const copies = ext !== "webm" && cutUploadCopies(probe);
    let run = copies ? await runFfmpeg(["-y", "-i", src, "-map", "0:v:0", "-map", "0:a:0?", "-c", "copy", "-movflags", "+faststart", out]) : { status: 1, stderr: "" };
    let okDur = 0;
    try { okDur = run.status === 0 ? ffprobeDuration(out) : 0; } catch { okDur = 0; }
    if (!(okDur > 0.5)) {
      run = await runFfmpeg(["-y", "-threads", "2", "-i", src, "-map", "0:v:0", "-map", "0:a:0?", "-vf", CUT_UPLOAD_SCALE, "-c:v", "libx264", "-preset", "superfast", "-crf", "20", "-pix_fmt", "yuv420p", "-r", "30", "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-movflags", "+faststart", out]);
      try { okDur = run.status === 0 ? ffprobeDuration(out) : 0; } catch { okDur = 0; }
    }
    if (!(okDur > 0.5)) { console.error(`[cut-upload] could not be made into an MP4: ${String(run.stderr || "").slice(-240)}`); return json({ error: tr(lang, "We couldn't read that video. Try another file.") }); }
    fs.mkdirSync(rendersDir, { recursive: true });
    const name = cutUploadName(crypto.createHash("sha1").update(shop.id).digest("hex"), crypto.randomBytes(10).toString("hex"));
    fs.copyFileSync(out, path.join(rendersDir, name));
    const videoUrl = `/renders/${name}`, title = cutUploadTitle(vid.name);
    const a = await db.asset.create({
      data: {
        shopId: shop.id, type: "VIDEO_AD", status: "PENDING", title,
        bodyJson: JSON.stringify({ style: "VIDEO_UPLOAD", videoUrl }),
        metaJson: JSON.stringify({ style: "VIDEO_UPLOAD", uploaded: true, section: "creator", seconds: Math.round(okDur * 10) / 10 }),
      },
      select: { id: true },
    });
    console.log(`[cut-upload] ${name}: ${okDur.toFixed(1)} s, ${copies && run.status === 0 ? "kept as it was" : "remade"} (${probe.vcodec} ${probe.w}x${probe.h}${probe.rotation ? ` turned ${probe.rotation}` : ""})`);
    return json({ ok: true, id: a.id });
  } catch (e) {
    console.error("[cut-upload] failed:", e instanceof Error ? e.message.slice(0, 300) : e);
    return json({ error: tr(lang, "We couldn't read that video. Try another file.") });
  } finally {
    try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* best-effort */ }
  }
}
