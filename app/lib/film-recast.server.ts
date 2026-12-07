/* Swap an actor in a finished Kling 4 film — the filming half (film-recast.ts has the why). Runs on the worker (a
 * REGEN_SHOT job with `recast`): each scene the person is in is filmed again, its parts in order; then the film is cut
 * again from its clips the way an edit cuts it (film-edit.server.ts → saveCut: levelled, captions drawn again), and the
 * film's record says who plays the part now. The cut before the swap is kept on the record — one tap puts it back. */

import { db } from "../db.server";
import { recastBody, recastTargets, canPlay, type SavedCall } from "./film-recast";
import { nameToken } from "./take-elements.ts";

const why = (e: unknown): string => (e instanceof Error ? e.message : String(e)).replace(/\s+/g, " ").slice(0, 200);
const parse = (s: string | null | undefined): Record<string, unknown> => { try { const v = JSON.parse(String(s || "{}")); return v && typeof v === "object" ? v : {}; } catch { return {}; } };
const absOf = (base: string, u: string): string => (/^https?:\/\//.test(u) ? u : `${base}${u.startsWith("/") ? "" : "/"}${u}`);

/** `name` + `newId`: swap that person; neither (and a `scene`): A NEW TAKE of that scene with everyone as they are (2026-12-07 —
 *  the swap test's take put the client's punchline on Mei's face: a customer needs to roll a scene again). */
export type RecastIn = { assetId: string; shopId: string; name: string; newId: string; scene?: number; /** a new take FROM this call of the scene to its end (the editor's "redo from here": "The Client Arrives Monday" went wrong only in its last part) */ fromCall?: number };

export async function recastFilm(o: RecastIn): Promise<{ ok: boolean; error?: string }> {
  const retake = !o.name && !o.newId && typeof o.scene === "number";
  if (!retake && !canPlay(o.newId)) return { ok: false, error: "Pick one of our actors." };
  const a = await db.asset.findFirst({ where: { id: o.assetId, shopId: o.shopId }, select: { metaJson: true } });
  if (!a) return { ok: false, error: "Film not found." };
  const meta = parse(a.metaJson);
  const lean = (meta.lean || {}) as { model?: string; calls?: SavedCall[] };
  const calls = Array.isArray(lean.calls) ? lean.calls : [];
  const shots = Array.isArray(meta.shots) ? (meta.shots as Array<{ url: string }>) : [];
  const fromPart = retake && typeof o.fromCall === "number" && calls[o.fromCall]?.scene === o.scene ? calls[o.fromCall].part : 0;
  const targets = retake ? calls.map((c, i) => (c.scene === o.scene && c.part >= fromPart ? i : -1)).filter((i) => i >= 0).sort((a, b) => calls[a].part - calls[b].part) : recastTargets(calls, o.name, o.scene);
  if (!targets.length) return { ok: false, error: retake ? "That scene is not in this film." : `${o.name} is not in that scene.` };
  if (targets.some((i) => !calls[i].body) || shots.length !== calls.length) return { ok: false, error: "This film was made before actor swaps — make it again to swap actors." };
  const { liveDeps: deps } = await import("./lean-scenes.server");
  const { AVATARS } = await import("./avatars");
  const { shortLook } = await import("./lean-scenes");
  const actor = AVATARS.find((x) => x.id === o.newId);
  const look = actor ? shortLook(actor.desc) : "";
  const base = deps.base();
  const model = String(lean.model || "fal-ai/kling-video/v4/reference-to-video");

  // each touched scene in order of its parts; scenes side by side
  const byScene = new Map<number, number[]>();
  for (const i of targets) byScene.set(calls[i].scene, [...(byScene.get(calls[i].scene) || []), i]);
  const fresh: Record<number, { clip: string; body: Record<string, unknown>; rid: string }> = {};
  const pathMod = await import("node:path");
  const fsMod = await import("node:fs");
  const filmScene = async (idx: number[]): Promise<void> => {
    // (a take from a later part on: it starts where the part before it — kept as it was — ends)
    const first = calls[idx[0]];
    const before = first && first.part > 0 ? calls.findIndex((c) => c.scene === first.scene && c.part === first.part - 1) : -1;
    const keptClip = before >= 0 && shots[before]?.url ? pathMod.join(process.cwd(), "data", "renders", pathMod.basename(String(shots[before].url).split(/[?#]/)[0])) : "";
    let prevClip = keptClip && fsMod.existsSync(keptClip) ? keptClip : "";
    for (const i of idx) {
      const c = calls[i];
      const start = c.part > 0 && prevClip && deps.lastFrame ? absOf(base, await deps.lastFrame(prevClip)) : null;
      const body = recastBody(c, { name: o.name, newId: o.newId, base, look, startImage: start });
      if (!body) throw new Error(`scene ${c.scene + 1} could not be asked again`);
      const rid = await deps.submit(model, body);
      deps.log(`[recast] ${o.assetId} scene ${c.scene + 1}.${c.part + 1}: ${o.name} → ${o.newId} (${rid})`);
      const url = await deps.poll(model, rid, 30 * 60_000);
      let clip = await deps.fetchClip(url, `rc-${c.scene}-${c.part}`);
      try { const { withAmbience } = await import("./lean-ambience.server"); clip = (await withAmbience({ clips: [clip], calls: [{ where: String(c.where || c.place || ""), placeKey: String(c.place || "") }] }))[0]; }
      catch (e) { console.error(`[recast] room sound not laid: ${why(e)}`); }
      fresh[i] = { clip, body, rid };
      prevClip = clip;
    }
  };
  try { await Promise.all([...byScene.values()].map(filmScene)); }
  catch (e) { return { ok: false, error: `The new take could not be made: ${why(e)}` }; }

  const path = await import("node:path");
  const { saveCut } = await import("./film-edit.server");
  const oldUrls = targets.map((i) => shots[i].url);
  const r = await saveCut(o.assetId, o.shopId, (cur) => {
    // (made from those exact clips: a shot changed since then is not written over)
    if (targets.some((i, k) => cur[i]?.url !== oldUrls[k])) return { error: "The film was changed while the new take was made — try again." };
    const next = cur.slice();
    for (const i of targets) next[i] = { ...cur[i], url: `/renders/${path.basename(fresh[i].clip)}` };
    return next;
  }, {
    meta: (m, body) => {
      const l = (m.lean || {}) as { calls?: SavedCall[] };
      const cs = (l.calls || []).map((c, i) => (fresh[i]
        ? { ...c, body: fresh[i].body, requestId: fresh[i].rid, people: (c.people || []).map((p) => (!retake && nameToken(p.name) === nameToken(o.name) ? { ...p, id: o.newId } : p)) }
        : c));
      return { ...m, lean: { ...l, calls: cs }, recastUndo: { videoUrl: body.videoUrl, shots: m.shots, calls: l.calls, what: retake ? `a new take of scene ${(o.scene ?? 0) + 1}` : `${o.name} → ${actor?.name || o.newId}` } };
    },
  });
  return r.ok ? { ok: true } : { ok: false, error: r.error };
}

/** Put the cut from before the last swap back (no render: its clips and film are still on disk). */
export async function undoRecast(assetId: string, shopId: string): Promise<{ ok: boolean; error?: string }> {
  const a = await db.asset.findFirst({ where: { id: assetId, shopId }, select: { bodyJson: true, metaJson: true } });
  if (!a) return { ok: false, error: "Film not found." };
  const meta = parse(a.metaJson);
  const u = meta.recastUndo as { videoUrl?: string; shots?: unknown; calls?: unknown } | undefined;
  if (!u?.videoUrl || !Array.isArray(u.shots)) return { ok: false, error: "Nothing to undo." };
  const body = parse(a.bodyJson);
  const { recastUndo: _drop, ...rest } = meta;
  void _drop;
  const lean = (meta.lean || {}) as Record<string, unknown>;
  const saved = await db.asset.updateMany({
    where: { id: assetId, bodyJson: a.bodyJson, metaJson: a.metaJson },
    data: { bodyJson: JSON.stringify({ ...body, videoUrl: u.videoUrl }), metaJson: JSON.stringify({ ...rest, shots: u.shots, lean: { ...lean, calls: u.calls } }) },
  });
  return saved.count === 1 ? { ok: true } : { ok: false, error: "The film changed meanwhile — try again." };
}
