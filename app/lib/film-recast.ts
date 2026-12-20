/* SWAP AN ACTOR IN A FINISHED FILM (2026-12-07 — the owner: "the scene would have who is in it - then be able to
 * individually swap that character out with a different within the same video").
 *
 * A Kling 4 film (lean-scenes.server.ts) keeps, per call, the request it sent (meta.lean.calls[i].body) and who its
 * elements are (…people, in element order: @Element1 is people[0]). A swap re-sends the calls that person is in with
 * that one element's pictures changed to another stock actor's four angles — the words, the place, the other people
 * and the length are left exactly as they were. A part of a scene after the first starts on the last frame of the part
 * before it (lean-scenes.ts → continuedFrom), and that frame shows the OLD actor — so a swap takes every part of a
 * scene it touches, in order, each part starting on the new part before it.
 *
 * The pure half (what to re-film, the new request); film-recast.server.ts films and re-cuts. */

import { stagingNotesOnPrompt } from "./take-notes.ts";
import { ELEMENT_CAST_IDS, ELEMENT_PICTURES, elementFileUrl, elementRefsFor, nameToken } from "./take-elements.ts";

export type SavedCall = {
  scene: number; part: number; place?: string; where?: string; seconds?: number; requestId?: string;
  people?: Array<{ name: string; id: string }>;
  script?: Array<{ secs?: number; caption?: string; visual?: string; staging?: string }>;
  body?: Record<string, unknown> | null;
};

/** The calls a swap of `name` re-films, in film order: every part of each scene `name` is in (only `scene`, when given). */
export function recastTargets(calls: ReadonlyArray<SavedCall>, name: string, scene?: number): number[] {
  const tok = nameToken(name);
  const scenes = new Set<number>();
  calls.forEach((c) => { if ((scene === undefined || c.scene === scene) && (c.people || []).some((p) => nameToken(p.name) === tok)) scenes.add(c.scene); });
  return calls.map((c, i) => (scenes.has(c.scene) ? i : -1)).filter((i) => i >= 0)
    .sort((a, b) => (calls[a].scene - calls[b].scene) || (calls[a].part - calls[b].part));
}

/** A stock actor who can be swapped in. */
export const canPlay = (id: string): boolean => ELEMENT_CAST_IDS.includes(id);

/** The call's request with `name`'s element swapped for stock actor `newId` (and, when the words described the old
 *  person — a writer-cast "@Element3 (a silver-haired man…)" — that description swapped for the new actor's look).
 *  `startImage`: a part after the first starts on the new part before it; null keeps none. Null when `name` is not in it. */
export function recastBody(call: SavedCall, o: { name: string; newId: string; base: string; look?: string; startImage?: string | null }): Record<string, unknown> | null {
  const body = call.body;
  if (!body) return null;
  const k = (call.people || []).findIndex((p) => nameToken(p.name) === nameToken(o.name));
  const out: Record<string, unknown> = JSON.parse(JSON.stringify(body));
  if (k >= 0) {
    const els = Array.isArray(out.elements) ? (out.elements as Array<Record<string, unknown>>) : [];
    if (!els[k]) return null;
    // (no voice_id: Kling gives the new face its own voice — the owner, "Klings own voices sound better honestly")
    els[k] = { frontal_image_url: elementFileUrl(o.base, o.newId, ELEMENT_PICTURES.front), reference_image_urls: elementRefsFor(o.newId).map((f) => elementFileUrl(o.base, o.newId, f)) };
    const tag = new RegExp(`@Element${k + 1} \\([^)]*\\)`, "g");
    const swapLook = (p: string): string => p.replace(tag, o.look ? `@Element${k + 1} (${o.look})` : `@Element${k + 1}`);
    if (Array.isArray(out.multi_prompt)) out.multi_prompt = (out.multi_prompt as Array<Record<string, unknown>>).map((s) => ({ ...s, prompt: swapLook(String(s.prompt || "")) }));
    if (typeof out.prompt === "string") out.prompt = swapLook(out.prompt);
  }
  // (a new take is sent its saved words again — with the staging notes those words left unsaid: who is at the wheel,
  //  a face at the window stays outside the glass. take-notes.ts, "Closer Each Time", 2026-12-20)
  if (typeof out.prompt === "string") out.prompt = stagingNotesOnPrompt(out.prompt);
  delete out.start_image_url;
  if (o.startImage) out.start_image_url = o.startImage;
  return out;
}
