/* SOAP ACTORS IN ACTED FILMS (2026-12-29 — the owner: "Animal cast is compatible with acted cast (if someone wants to cast an
 * animal inside of an acted film) I don't see it being an issue").
 *
 * A soap actor whose 3D turn is on disk (public/kits/soap-<id>/, presenter-kits.json) can be PICKED in an acted, photographed
 * film's room. Nothing new is built for it: the engine already carries "a maker's own avatar with a finished turnaround" into
 * a fast film as a FIGURE (lean-scenes.ts → leanCastOf, own-elements.server.ts) — the portrait in front, three frames of the
 * turn as its angles. A soap actor rides that same path: its face is listed with the shop's own figures and its four
 * pictures are cut from its own turn at first use, for $0.
 *
 * WHO SEES THEM — SOAP_IN_FILMS: "on" (the default since 2026-12-29 — the owner, after watching three test films: "Animal
 * cast in film"), "admin" (operators only), "off". A shelf soap actor rides the fast path for figures BY ITSELF
 * (lean-scenes.ts → leanCastOf, soapFigureOpen): LEAN_CUSTOM, which opens a maker's own avatars and the creatures there,
 * stays as it is. In a picker they stand under their OWN tab, never among the people (soapStarWorld — the owner, the same
 * day: "make sure the character selection is still segregated (they are not mixed together in the pickers)").
 * Never auto-cast: they are offered in the picker only — the room's recommended pair, Surprise me and the writer's own
 * casting stay people. Only the grown, shelf cast: no child, no maker's own creature (that one is already theirs to cast
 * from "Your cast"), nobody a soap invented. This file is pure: who has a turn is asked of the caller. */
import { SOAP_CAST, type SoapActor } from "./soap-cast.ts";

type Env = Record<string, string | undefined>;
export type SoapInFilms = "off" | "admin" | "on";
export function soapInFilmsMode(env: Env = typeof process === "undefined" ? {} : process.env): SoapInFilms {
  const v = String(env.SOAP_IN_FILMS ?? "").trim().toLowerCase();
  return v === "off" ? "off" : v === "admin" ? "admin" : "on";
}
export const soapInFilms = (admin: boolean, env?: Env): boolean => { const m = soapInFilmsMode(env); return m === "on" || (m === "admin" && !!admin); };

/** A soap actor's id on a film's roster — the id of its kit (presenter-kits.json), as the cast page names it. */
export const SOAP_STAR_PREFIX = "soap-";
export const soapStarId = (id: string): string => `${SOAP_STAR_PREFIX}${id}`;
export const isSoapStar = (r: { id?: string | null } | null | undefined): boolean => String(r?.id || "").startsWith(SOAP_STAR_PREFIX);

/** Which shelf a roster id stands on — "" for a person (anyone who is not a shelf soap actor). The picker's tabs. */
export function soapStarWorld(starId: string | null | undefined): SoapActor["world"] | "" {
  const s = String(starId || "");
  if (!s.startsWith(SOAP_STAR_PREFIX)) return "";
  return SOAP_CAST.find((a) => a.id === s.slice(SOAP_STAR_PREFIX.length) && !a.own && !a.made)?.world || "";
}

/** Their picture's path with no version on it — what a posted face is matched by. */
export const soapFilmFace = (id: string): string => `/soaps/${id}.jpg`;
const FACE = /^\/soaps\/([a-z0-9][a-z0-9-]{0,39})\.jpg$/;
/** Whose picture this face is ("" — not a shelf soap actor's): any address of ours, with or without its version. */
export function soapIdOfFace(face: string | null | undefined): string {
  const p = String(face || "").trim().split(/[?#]/)[0].replace(/^https?:\/\/[^/]+/i, "");
  const id = FACE.exec(p)?.[1] || "";
  return id && SOAP_CAST.some((a) => a.id === id && !a.own && !a.made) ? id : "";
}

/** A shelf soap actor's face, while they are open to everyone: taken as a figure on the fast path with no other switch
 *  (its four pictures are cut from its own turn — own-elements.server.ts → soapElementSet; one with no turn sends the film
 *  to today's engine, priced at no more than the page showed). "admin": operators have the figure path already. */
export const soapFigureOpen = (face: string | null | undefined, env?: Env): boolean => soapInFilmsMode(env) === "on" && !!soapIdOfFace(face);

/** The soap actors a film can cast: grown, off the shelf, with a turn. */
export const soapFilmStars = (hasTurn: (kitId: string) => boolean): SoapActor[] =>
  SOAP_CAST.filter((a) => !a.kid && !a.own && !a.made && hasTurn(soapStarId(a.id)));

/** WHAT THIS CAST MEMBER IS, said to the writer and to every picture: the kind of person first (so a cut at the length
 *  limit loses only the end of the look), then their own look as the soaps say it. */
export function soapFilmLook(a: Pick<SoapActor, "world" | "sex" | "look">, max = 220): string {
  // (an animal's body is SAID to be a person's — two arms, no tail: the second film filmed, 2026-12-29, gave a cat-headed bride
  //  a tail in every wide shot and a third arm in her close-up; none of her four reference pictures has either)
  const who = `${a.world === "food" ? "A food-headed" : "An animal-headed"} ${a.sex === "f" ? "woman" : "man"}, upright on a human body${a.world === "food" ? "" : " (two arms, no tail)"}, dressed, talking and acting as a person: `;
  const full = `${who}${String(a.look || "").replace(/\s+/g, " ").trim()}`;
  if (full.length <= max) return full;
  // (too long: cut at a word, and never inside an open bracket — one read "…behind her big ears (human h")
  let cut = full.slice(0, max);
  const sp = cut.lastIndexOf(" ");
  if (sp > max - 40) cut = cut.slice(0, sp);
  const open = cut.lastIndexOf("(");
  if (open > cut.lastIndexOf(")")) cut = cut.slice(0, open);
  return cut.replace(/[\s,;:(]+$/, "");
}

/** One of a soap actor's four element pictures, as /renders names it (one dot): by actor, by the kit's version, by how its
 *  frames were chosen (m — measured, c — counted), by file. */
export const soapElementName = (id: string, v: number, how: "m" | "c", file: string): string =>
  `el-soap-${String(id || "").replace(/[^a-z0-9-]/gi, "").slice(0, 40)}-${Math.max(1, Math.round(Number(v) || 1))}${how}-${file}`;
