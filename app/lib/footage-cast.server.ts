/* WHO'S IN IT — the roster found footage casts from, and an id read back against it (footage-cast.ts says why).
 *
 * The order the page shows them in: the horror figures and the legends first (the stock monsters every account has,
 * then — for the admin account alone until STOCK_PREVIEW_PUBLIC is flipped — the preview ones: stock-characters.ts →
 * stockCharactersFor, the gate kept as it is everywhere else), then the stock actors, then the shop's own registered
 * characters (READY ones only — nothing is made, registered or charged from here). Never a cartoon, never a child
 * (footage-cast.ts → castable). Read only. */

import { LIVE_AVATARS, avatarImg, stockCharactersFor } from "./avatars";
import { customSpin, stockSpin, type Spin } from "./presenter-kits";
import { lookWithMotion } from "./character-motion";
import { customCastFor } from "./custom-avatars.server";
import { CAST_LOOK_MAX, castable, cleanFootageCast, surprisePick, type FootageCast } from "./footage-cast";

/** One face of the sheet: who, their portrait, a word of what they are, and which shelf they are on. */
export type FootageCastFace = { id: string; name: string; img: string; vibe: string; group: "figures" | "actors" | "yours"; /** a stock face's turnaround frames — the lander's figure turns on them (none: it sways) */ spin?: Spin | null };

type Found = FootageCastFace & { look: string; moves?: string; behaviour?: string; kind?: string | null; legend?: boolean };

/** A shop's OWN character turns too (the owner, 2026-12-14: "Custom characters are not logging the 3D look"): the
 *  turnaround its row recorded, when one is ready — the same rule as the Movie Maker's hall (web.film.tsx → ownFigure). */
function ownSpin(c: { status: string; rowId: string; spins: Array<{ look: number; state: string; frames: number; frameW: number; frameH: number; dir: number; updatedAt: Date }> }): Spin | null {
  if (process.env.OWN_FIGURES === "off" || c.status !== "ready") return null;
  const t = c.spins.find((x) => x.look === 0);
  return t && t.state === "ready" ? customSpin(c.rowId, { n: t.frames, w: t.frameW, h: t.frameH, dir: t.dir }, 0, t.updatedAt.getTime()) : null;
}
async function rosterOf(shopId: string, admin: boolean): Promise<Found[]> {
  const out: Found[] = [];
  const stock = stockCharactersFor(admin).filter((a) => a.kind === "monster" || a.legend).filter(castable);
  for (const a of stock) out.push({ id: a.id, name: a.name, img: avatarImg(a.id, 0), vibe: a.vibe || "", group: "figures", look: a.desc, kind: a.kind, legend: !!a.legend, ...(a.moves ? { moves: a.moves } : {}), ...(a.behaviour ? { behaviour: a.behaviour } : {}) });
  for (const a of LIVE_AVATARS.filter(castable)) out.push({ id: a.id, name: a.name, img: avatarImg(a.id, 0), vibe: a.vibe || "", group: "actors", look: a.desc, kind: a.kind });
  try {
    for (const c of await customCastFor(shopId)) {
      if (c.status !== "ready" || !c.img || !castable(c)) continue;
      out.push({ id: c.id, name: c.name, img: c.img, vibe: c.vibe || "", group: "yours", spin: ownSpin(c), look: lookWithMotion(c.desc, null, CAST_LOOK_MAX), kind: c.kind, ...(c.motion ? { moves: c.motion } : {}) });
    }
  } catch (e) { console.error(`[footage-cast] the shop's own cast could not be read: ${e instanceof Error ? e.message.slice(0, 140) : e}`); }
  return out;
}

/** The sheet the page shows: figures and legends, actors, the shop's own — in that order. */
export async function footageCastRoster(shopId: string, admin: boolean): Promise<FootageCastFace[]> {
  return (await rosterOf(shopId, admin)).map(({ id, name, img, vibe, group, spin }) => ({ id, name, img, vibe, group, spin: group === "yours" ? spin || null : stockSpin(id) }));
}

/** THE ID THE PAGE SENT, read back against this shop's own roster — the cast the job carries, or null (nobody picked,
 *  or somebody this shop cannot cast — then SURPRISE ME: footageSurpriseFor). */
export async function footageCastFor(shopId: string, admin: boolean, id: unknown): Promise<FootageCast | null> {
  const want = String(id ?? "").trim();
  if (!want) return null;
  const f = (await rosterOf(shopId, admin)).find((x) => x.id === want);
  return f ? cleanFootageCast({ id: f.id, name: f.name, look: f.look, pic: f.img, moves: f.moves, behaviour: f.behaviour }) : null;
}

/** SURPRISE ME (2026-12-12 — the monster is always cast): nobody picked → one of the monsters this account may use, by
 *  seed (footage-cast.ts → surprisePick). The admin: the stock horror figures (preview ones too), the horror legends and
 *  the shop's own finished monsters; anyone else: the public monsters and their own. null only when there are none. */
export async function footageSurpriseFor(shopId: string, admin: boolean, seed: string): Promise<FootageCast | null> {
  const f = surprisePick(await rosterOf(shopId, admin), seed);
  return f ? cleanFootageCast({ id: f.id, name: f.name, look: f.look, pic: f.img, moves: f.moves, behaviour: f.behaviour, surprise: true }) : null;
}
