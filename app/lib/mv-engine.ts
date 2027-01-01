/* THE ENGINE OF A MUSIC VIDEO (the owner, 2027-01-01: "Try adding the tri engine setup we have on the other films and send them to those
 * engines" · "the egnine control needs added still"). The same three makers at the same two sizes the other movies offer
 * (film-engine-choice.ts), here each filming a SCENE from its own still; the singer's mouth is then driven to the song by the lip-sync
 * model, as it always was. The engine the videos were made on until now (Kling 2.5 Turbo) is the backup: a scene the picked engine
 * will not make is made on that, and the difference goes back (mvRefundOwed).
 *
 * WHAT A SECOND COSTS US: the engine's own list price (fal's image-to-video pages, read 2027-01-01 — the same figures as
 * film-engine-costs.ts has for these engines) and MV_EXTRA beside it: the lip-sync ($5 a minute), a 2K still every scene, and the
 * song, the writing and the cast's pictures. Sold for that ÷ 0.70, as everything is. */
import { FILM_ENGINE_COSTS, tokensPerSecondFor, type PriceEngineKey } from "./film-engine-costs.ts";

export type MvEngineKey = "wan30720" | "wan30" | "kling4720" | "kling4" | "seedance25720" | "seedance25";
export type MvEngine = { model: string; resolution: "720p" | "1080p"; /** what the card says: a music video's words, not a film's */ blurb: string };
export const MV_ENGINES: Readonly<Record<MvEngineKey, MvEngine>> = {
  wan30720: { model: "alibaba/wan-3.0/image-to-video", resolution: "720p", blurb: "The best value." },
  wan30: { model: "alibaba/wan-3.0/image-to-video", resolution: "1080p", blurb: "The same look, a sharper picture." },
  kling4720: { model: "kling/v4/image-to-video", resolution: "720p", blurb: "Kling's own look and movement, a smaller picture." },
  kling4: { model: "kling/v4/image-to-video", resolution: "1080p", blurb: "Kling's own look and movement, in full HD." },
  seedance25720: { model: "bytedance/seedance-2.5/image-to-video", resolution: "720p", blurb: "Seedance's own look, a smaller picture." },
  seedance25: { model: "bytedance/seedance-2.5/image-to-video", resolution: "1080p", blurb: "Seedance's own look, in full HD. Costs the most." },
};
export const mvEngineOf = (v: unknown): MvEngineKey | "" => (typeof v === "string" && Object.prototype.hasOwnProperty.call(MV_ENGINES, v) ? (v as MvEngineKey) : "");

export const MV_EXTRA = 0.13;
/** Kling 2.5 Turbo Pro: $0.35 for five seconds, $0.07 for each one more */
export const MV_BACKUP_LIST = 0.07;
/** tokens a second */
export const mvEngineRate = (key: MvEngineKey): number => tokensPerSecondFor(FILM_ENGINE_COSTS[key as PriceEngineKey].list + MV_EXTRA);
export const MV_BACKUP_RATE = tokensPerSecondFor(MV_BACKUP_LIST + MV_EXTRA);

/** WHAT GOES BACK when scenes had to be made on the backup: those seconds at the two rates' difference. Never more than was charged. */
export function mvRefundOwed(o: { engine: unknown; backupSeconds: unknown; charged: number }): number {
  const key = mvEngineOf(o.engine), secs = Number(o.backupSeconds);
  if (!key || !(secs > 0) || !(o.charged > 0)) return 0;
  return Math.max(0, Math.min(o.charged, Math.floor((mvEngineRate(key) - MV_BACKUP_RATE) * secs)));
}
