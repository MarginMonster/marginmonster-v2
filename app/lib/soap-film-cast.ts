/* SOAP ACTORS IN ACTED FILMS (2026-12-29 — the owner: "Animal cast is compatible with acted cast (if someone wants to cast an
 * animal inside of an acted film) I don't see it being an issue").
 *
 * A soap actor whose 3D turn is on disk (public/kits/soap-<id>/, presenter-kits.json) can be PICKED in an acted, photographed
 * film's room. Nothing new is built for it: the engine already carries "a maker's own avatar with a finished turnaround" into
 * a fast film as a FIGURE (lean-scenes.ts → leanCastOf, own-elements.server.ts) — the portrait in front, three frames of the
 * turn as its angles. A soap actor rides that same path: its face is listed with the shop's own figures and its four
 * pictures are cut from its own turn at first use, for $0.
 *
 * WHO SEES THEM — SOAP_IN_FILMS: "admin" (the default: operators only, as every new thing starts), "on" (everyone), "off".
 * The fast path for figures has its own switch (LEAN_CUSTOM, operators only by default), so the two open together.
 * Never auto-cast: they are offered in the picker only — the room's recommended pair, Surprise me and the writer's own
 * casting stay people. Only the grown, shelf cast: no child, no maker's own creature (that one is already theirs to cast
 * from "Your cast"), nobody a soap invented. This file is pure: who has a turn is asked of the caller. */
import { SOAP_CAST, type SoapActor } from "./soap-cast.ts";

type Env = Record<string, string | undefined>;
export type SoapInFilms = "off" | "admin" | "on";
export function soapInFilmsMode(env: Env = typeof process === "undefined" ? {} : process.env): SoapInFilms {
  const v = String(env.SOAP_IN_FILMS ?? "").trim().toLowerCase();
  return v === "on" ? "on" : v === "off" ? "off" : "admin";
}
export const soapInFilms = (admin: boolean, env?: Env): boolean => { const m = soapInFilmsMode(env); return m === "on" || (m === "admin" && !!admin); };

/** A soap actor's id on a film's roster — the id of its kit (presenter-kits.json), as the cast page names it. */
export const SOAP_STAR_PREFIX = "soap-";
export const soapStarId = (id: string): string => `${SOAP_STAR_PREFIX}${id}`;
export const isSoapStar = (r: { id?: string | null } | null | undefined): boolean => String(r?.id || "").startsWith(SOAP_STAR_PREFIX);

/** Their picture's path with no version on it — what a posted face is matched by. */
export const soapFilmFace = (id: string): string => `/soaps/${id}.jpg`;
const FACE = /^\/soaps\/([a-z0-9][a-z0-9-]{0,39})\.jpg$/;
/** Whose picture this face is ("" — not a shelf soap actor's): any address of ours, with or without its version. */
export function soapIdOfFace(face: string | null | undefined): string {
  const p = String(face || "").trim().split(/[?#]/)[0].replace(/^https?:\/\/[^/]+/i, "");
  const id = FACE.exec(p)?.[1] || "";
  return id && SOAP_CAST.some((a) => a.id === id && !a.own && !a.made) ? id : "";
}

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
