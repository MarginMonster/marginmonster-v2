/* The pure half of acted-event-take.server.ts: whose pictures the horror ending is filmed from, and its switch. */
import { ELEMENT_CAST_IDS, ELEMENT_FIGURE_IDS, elementFileUrl, stockIdOfFace } from "./take-elements.ts";

export const actedEventTakeOn = (env: Record<string, string | undefined> = process.env): boolean =>
  (env.ACTED_HORROR_EVENT_TAKE || "").trim().toLowerCase() !== "off";

export type Actor = { name: string; faceUrl?: string | null; kind?: string | null; role?: string | null };

/** Each cast member's pictures for the take: a stock actor's or creature's front and one angle; anyone else's portrait. */
export function eventCastOf(actors: ReadonlyArray<Actor>, base: string, thingName?: string | null): Array<{ name: string; imgs: string[]; creature?: boolean }> {
  const out: Array<{ name: string; imgs: string[]; creature?: boolean }> = [];
  const thing = String(thingName || "").trim().toLowerCase();
  for (const a of actors) {
    const name = String(a?.name || "").trim();
    if (!name || !a.faceUrl) continue;
    const id = stockIdOfFace(a.faceUrl);
    const creature = a.kind === "monster" || a.role === "threat" || (!!thing && name.toLowerCase() === thing);
    const stock = !!id && (ELEMENT_CAST_IDS.includes(id) || ELEMENT_FIGURE_IDS.includes(id));
    const abs = (u: string) => (/^https?:\/\//.test(u) ? u : `${base}${u.startsWith("/") ? "" : "/"}${u}`);
    const imgs = stock ? [elementFileUrl(base, id, "front.jpg"), elementFileUrl(base, id, "q-left.jpg")] : [abs(String(a.faceUrl).split("?")[0])];
    out.push({ name, imgs, ...(creature ? { creature: true } : {}) });
  }
  return out;
}

