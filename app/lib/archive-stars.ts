/**
 * WHO IS IN A PIECE — the Archive's "Starring" row, for every family that had a cast (the owner, 2026-12-13: "Archive
 * things need to show cast also for research purposes also. 3D avatars small and rotating saying 'starring'").
 *
 * READ-ONLY: nothing here changes what a job records. Each family is read from what its piece already carries:
 *   a told story / an acted film   meta.cast — name + portrait (story-picture.ts → storyStars), then the invented ones
 *   an acted film's thing          meta.threat — { name, img } (the monster counts as cast)
 *   a lean acted film              meta.lean.calls[].people — { name, id }: the id its figure turns by
 *   found footage / a one take     meta.take.cast — { id, name } (footage-cast.ts → castRecord)
 *   an ad with a presenter         meta.avatarId (+ meta.avatarVariant)
 *   a music video, an avatar dialogue  meta.starring — [{ id, name }] (castRecordOf, below — 2026-12-13: their rows were
 *                                  empty); an own avatar with no id keeps its portrait. NOT meta.cast: the covers bill
 *                                  that list, and a film's editor reads it — this one is for the row alone.
 * A Short has nobody to record (its idea is words only): it shows no row.
 *
 * A star with a `spin` is drawn as a small turning figure; one without is today's portrait chip.
 *
 * Pure: who a stock id or one of the shop's own is comes in as `who` (the route has the roster; a test has its own).
 */
import { storyStars, type StoryStar } from "./story-picture.ts";
import type { Spin } from "./presenter-kits.ts";

export type PieceStar = StoryStar & { spin?: Spin | null };
/** Somebody an id stands for: a stock actor at an outfit, or one of the shop's own. null: nobody we know. */
export type CastFace = { name: string; img: string; spin: Spin | null };
export type WhoIs = (id: string, look?: number) => CastFace | null;

/** The most stars a row shows. */
export const STARS_MAX = 8;

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => !!v && typeof v === "object" && !Array.isArray(v);
const str = (v: unknown): string => (typeof v === "string" ? v.replace(/\s+/g, " ").trim() : "");
const key = (name: string): string => name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const ID = /^[A-Za-z0-9_-]{1,64}$/;
// (a picture the page may show: one of ours by path, or https — as story-picture.ts has it)
const SHOWABLE = /^(?:\/[\w./-]+(?:\?[\w.=&-]*)?|https:\/\/[^\s"'<>]+)$/;
const showable = (img: string): boolean => SHOWABLE.test(img) && !img.includes("..");

/** A stock portrait's address says who it is and in which outfit: "/avatars/omar_1.jpg?v=3" → omar, 1. */
export function stockOfPortrait(img: string): { id: string; look: number } | null {
  const m = /^\/avatars\/([a-z0-9-]+)_(\d)\.(?:jpg|png|webp)(?:\?|$)/.exec(img || "");
  return m ? { id: m[1], look: Number(m[2]) } : null;
}

function parse(meta: unknown): Obj | null {
  let m: unknown = meta;
  if (typeof m === "string") { try { m = JSON.parse(m); } catch { return null; } }
  return isObj(m) ? m : null;
}

/** The ids a piece's cast is recorded by — so the route can ask for the shop's own cast only when one is needed. */
export function starIds(meta: unknown): string[] {
  const m = parse(meta);
  if (!m) return [];
  const out: string[] = [];
  const add = (v: unknown) => { const id = str(v); if (ID.test(id) && !out.includes(id)) out.push(id); };
  add(m.avatarId);
  if (Array.isArray(m.starring)) for (const s of m.starring) if (isObj(s)) add(s.id);
  if (isObj(m.take) && isObj(m.take.cast)) add(m.take.cast.id);
  if (isObj(m.lean) && Array.isArray(m.lean.calls)) for (const c of m.lean.calls) if (isObj(c) && Array.isArray(c.people)) for (const p of c.people) if (isObj(p)) add(p.id);
  return out;
}

/** WHO WAS CAST, as a job records it for the row (meta.starring): each person by the id we know them by — given, read
 *  off a stock portrait's address, or a stock actor's name — and their name; one of the shop's own with no id keeps
 *  its portrait. `roster`: stock id → who (avatars.ts → AVATAR_BY_ID). Nobody we can show: left out. Eight at most. */
export function castRecordOf(people: ReadonlyArray<{ id?: string | null; img?: string | null; name?: string | null } | null | undefined>, roster: Record<string, { name: string }>): Array<{ id?: string; name: string; img?: string }> {
  const byName = new Map(Object.entries(roster).map(([id, a]) => [key(a.name), id]));
  const out: Array<{ id?: string; name: string; img?: string }> = [];
  for (const p of people) {
    if (!p) continue;
    const img = str(p.img), named = str(p.name).slice(0, 40);
    const given = str(p.id);
    const id = (ID.test(given) && roster[given] ? given : "") || (stockOfPortrait(img)?.id && roster[stockOfPortrait(img)!.id] ? stockOfPortrait(img)!.id : "")
      || byName.get(key(named)) || byName.get(key(named.split(/[\s,:—–(]/)[0] || "")) || (ID.test(given) ? given : "");
    const name = named || (id && roster[id] ? roster[id].name : "");
    if (!name || (!id && !showable(img))) continue;
    if (out.some((x) => (id && x.id === id) || key(x.name) === key(name))) continue;
    out.push({ ...(id ? { id } : {}), name, ...(!id && showable(img) ? { img } : {}) });
  }
  return out.slice(0, STARS_MAX);
}

/** WHO IS IN IT, in the order they are shown: the people, then the thing. Nobody recorded: an empty list. */
export function pieceStars(meta: unknown, who: WhoIs): PieceStar[] {
  const m = parse(meta);
  if (!m) return [];
  const out: PieceStar[] = [];
  const has = (name: string) => out.some((s) => key(s.name) === key(name));
  const push = (s: PieceStar) => { if (s.name && showable(s.img) && !has(s.name)) out.push(s); };
  // (a lean film names its people with their ids)
  const leanId = new Map<string, string>();
  if (isObj(m.lean) && Array.isArray(m.lean.calls)) {
    for (const c of m.lean.calls) for (const p of isObj(c) && Array.isArray(c.people) ? c.people : []) {
      if (isObj(p) && str(p.name) && ID.test(str(p.id)) && !leanId.has(key(str(p.name)))) leanId.set(key(str(p.name)), str(p.id));
    }
  }
  // the figure a portrait turns as: by the id the film recorded for that name, else by the stock portrait's own address
  const spinFor = (name: string, img: string): Spin | null => {
    const by = stockOfPortrait(img);
    const id = leanId.get(key(name));
    return (id ? who(id, by && by.id === id ? by.look : 0)?.spin : null) || (by ? who(by.id, by.look)?.spin || who(by.id, 0)?.spin : null) || null;
  };
  // 1 · a story's and an acted film's cast (the invented ones keep their "keep in your cast" tap, and never turn)
  for (const s of storyStars(m)) push(s.own ? s : { ...s, spin: spinFor(s.name, s.img) });
  // 2 · a lean film's people whose portrait the cast list did not carry
  for (const [, id] of leanId) { const f = who(id); if (f) push({ name: f.name, img: f.img, spin: f.spin }); }
  // 3 · found footage / a one take: who was cast as the thing
  if (isObj(m.take) && isObj(m.take.cast)) {
    const id = str(m.take.cast.id);
    const f = ID.test(id) ? who(id) : null;
    if (f) push({ name: str(m.take.cast.name).slice(0, 40) || f.name, img: f.img, spin: f.spin });
  }
  // 4 · an ad's presenter
  const av = str(m.avatarId);
  if (ID.test(av)) {
    const look = typeof m.avatarVariant === "number" && m.avatarVariant >= 0 && m.avatarVariant <= 9 ? Math.floor(m.avatarVariant) : 0;
    const f = who(av, look) || who(av);
    if (f) push({ name: f.name, img: f.img, spin: f.spin });
  }
  // 4b · a music video's or an avatar dialogue's cast, as the job recorded it (castRecordOf)
  if (Array.isArray(m.starring)) for (const s of m.starring) {
    if (!isObj(s)) continue;
    const id = str(s.id), name = str(s.name).slice(0, 40), img = str(s.img);
    const f = ID.test(id) ? who(id) : null;
    if (f) push({ name: name || f.name, img: f.img, spin: f.spin });
    else if (name && showable(img)) push({ name, img, spin: spinFor(name, img) });
  }
  // 5 · an acted film's thing — the monster is cast too, and comes last
  if (isObj(m.threat)) {
    const name = str(m.threat.name).slice(0, 40);
    const img = str(m.threat.img);
    if (name && showable(img)) push({ name, img, spin: spinFor(name, img) });
  }
  return out.slice(0, STARS_MAX);
}

/** HOW ONE STAR IS DRAWN: a figure that turns, the same figure standing still (less motion asked for), or — no
 *  figure to turn, or one of the story's own that is tapped to be kept — the portrait chip. */
export function starView(star: PieceStar, calm: boolean): "turn" | "still" | "chip" {
  const s = star.spin;
  if (star.own || !s || !s.base || !(s.n > 0)) return "chip";
  return calm ? "still" : "turn";
}
