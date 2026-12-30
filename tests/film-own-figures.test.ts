/* THE SHOP'S OWN FACES STAND AS THEMSELVES IN A ROOM'S HALL.
 *
 * The owner, 2026-12-03, of one of his own avatars shown in the Horror hall as its portrait over a stock figure's
 * body: "The image of avatar face over Omar and Valentina not good, it needs to cycle through avatars foreal when
 * you change them."
 *
 * A presenter the shop made has a kit of its own (the full-body turn its creation paid for — presenter-kit.server.ts).
 * The Presenters section stood that figure; the Movie Maker's rooms read only the stock cast's kits, so every face of
 * the shop's own fell through to the no-kit stand-in. Now the film page's roster carries the shop's own figure and a
 * hall stands it, exactly as it stands the stock cast's. Read only: nothing is built or charged from the film page.
 * `OWN_FIGURES=off` is the hall as it was. */

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (p: string) => fs.readFileSync(path.join(here, "..", p), "utf8");
const page = read("app/routes/web.film.tsx");
const hall = read("app/components/film/HorrorHouse.tsx");

test("the film page's roster carries the shop's own full-body figure — from the kit row, ready ones only", () => {
  assert.ok(page.includes('import { customSpin, stockCut, stockLooks, stockSpin, type Spin } from "../lib/presenter-kits";'));
  const own = page.slice(page.indexOf("const ownFigure = ("), page.indexOf("const roster = favouritesFirst(["));
  assert.ok(own.length > 0);
  // the first outfit's turn, and only one that finished building
  assert.ok(own.includes("const s = c.spins.find((x) => x.look === 0);"));
  assert.ok(own.includes('return s && s.state === "ready" ? customSpin(c.rowId, { n: s.frames, w: s.frameW, h: s.frameH, dir: s.dir }, 0, s.updatedAt.getTime()) : null;'));
  // the switch back, and never a presenter still being made
  assert.ok(own.includes('if (process.env.OWN_FIGURES === "off" || c.status !== "ready") return null;'));
  // read only: the film page starts no build and takes no tokens for a figure
  assert.ok(!/buySpin|ensureKits|startSpin/.test(page), "nothing is built or charged from the film page");
  // every roster entry has the field (the stock cast's figure is its card's)
  assert.ok(page.includes("img: c.img, figure: ownFigure(c), custom: true,"));
  assert.equal(page.split("figure: null as Spin | null, custom: false,").length - 1, 2);
});

test("a room's hall stands that figure: the picked face's kit is its card's, or its own", () => {
  assert.ok(page.includes('const roomFace = (r: RosterFace): RoomPickFace => ({ id: r.id, name: r.name, img: r.img, spin: ((r.card?.spin || r.figure) as RoomPickFace["spin"]) || null, kind: soapStarWorld(r.id) });'));
  // the hall draws a turning figure for ANY face with a kit — the no-kit stand-in is only for a face without one
  const body = hall.slice(hall.indexOf("const figureBody = ("), hall.indexOf("const coverOf = "));
  assert.ok(body.indexOf("if (f.face.spin) return <HallFigure spin={f.face.spin}") > 0);
  assert.ok(body.indexOf("if (f.face.spin) return <HallFigure spin={f.face.spin}") < body.indexOf('<span className="fh-fig-flat">'));
});

test("a shop's own kit is read where it is kept: /renders/kit<row>-sNN.webp, stamped so a rebuilt turn is not a cached one", () => {
  // (the kit module reads a JSON file, which this runner will not import: its own lines are read instead)
  const kits = read("app/lib/presenter-kits.ts");
  assert.ok(kits.includes("export function customSpin(rowId: string, meta: SpinMeta | null | undefined, look: number, stamp: number): Spin | null {"));
  assert.ok(kits.includes("if (!meta || !meta.n || !meta.w || !meta.h) return null;"), "a row that never measured is no figure");
  assert.ok(kits.includes("return { base: `/renders/kit${rowId}-${lookPrefix(look)}`, q: stamp ? `?v=${stamp}` : \"\", n: meta.n, w: meta.w, h: meta.h, dir: meta.dir === -1 ? -1 : 1 };"));
  assert.ok(kits.includes("export const lookPrefix = (look: number): string => (look > 0 ? `${look}-` : \"\");"), "the first outfit's frames carry no number");
  assert.ok(kits.includes("export const spinFrame = (s: Spin, i: number): string => `${s.base}s${String(((i % s.n) + s.n) % s.n).padStart(2, \"0\")}.webp${s.q}`;"));
});
