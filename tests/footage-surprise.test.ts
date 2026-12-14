/* SURPRISE ME — THE MONSTER IS ALWAYS CAST (the owner, 2026-12-12: "Remember the monster will always need casted
 * although. It's okay for it to random cast in them, but no created monsters (only casted).")
 *
 * Held here: nobody picked = one of the monsters this account may use, picked by seed (the same seed, the same one);
 * never a child, a cartoon, a stock human actor, or a legend that does not belong in a scare; the admin's pool and a
 * member's; an idea with no figure (a meteor, the dog at the fridge) casts nobody — decided from what the writer
 * answers, not from the idea's words; the invented thing is the last resort only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { HORROR_LEGENDS, NO_FIGURE_FIELD, NO_FIGURE_OUTLINE, castBrief, cleanFootageCast, castJob, figureSaid, seedIndex, surprisePick, surpriseable, withFigure, type SurpriseCandidate } from "../app/lib/footage-cast.ts";
import { castOutline, outlineCast, footageOutlineBrief } from "../app/lib/footage-film.ts";
import { TAKE_SCHEMA, takeWriterBrief } from "../app/lib/take.ts";
import { HOUSE_ROOMS, houseWriterBrief } from "../app/lib/house-cam.ts";
import { stockCharactersFor } from "../app/lib/stock-characters.ts";

const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

/** The roster as the server builds it (footage-cast.server.ts → rosterOf): figures + legends, the actors, the shop's own. */
const rosterFor = (admin: boolean): SurpriseCandidate[] => [
  ...stockCharactersFor(admin).filter((a) => a.kind === "monster" || a.legend).filter((a) => a.kind !== "cartoon").map((a) => ({ id: a.id, group: "figures" as const, kind: a.kind, legend: !!a.legend, look: a.desc })),
  { id: "omar", group: "actors", kind: "person", look: "a man in his thirties with short dark hair and a navy suit" },
  { id: "mei", group: "actors", kind: "person", look: "a young woman with long black hair in a cream blouse" },
  { id: "c1", group: "yours", kind: "monster", look: "a tall pale man in a wet grey raincoat whose eyes never blink" },
  { id: "c2", group: "yours", kind: "monster", look: "a little girl of about 8 years old in a white nightdress, barefoot" },
  { id: "c3", group: "yours", kind: "cartoon", look: "a round orange cartoon cat with big eyes" },
  { id: "c4", group: "yours", kind: "person", look: "a cheerful grandmother in a floral apron and glasses" },
];

test("the same seed always picks the same one; different seeds spread over the pool", () => {
  const r = rosterFor(true);
  assert.equal(surprisePick(r, "job-123")?.id, surprisePick(r, "job-123")?.id);
  assert.equal(seedIndex("abc", 7), seedIndex("abc", 7));
  const seen = new Set(Array.from({ length: 400 }, (_, i) => surprisePick(r, `seed-${i}`)?.id));
  assert.equal(seen.size, r.filter(surpriseable).length, "every one it may land on comes up");
});

test("never a child, a cartoon, a stock human actor, a person, or a legend that does not belong in a scare", () => {
  for (const admin of [true, false]) {
    const r = rosterFor(admin);
    for (let i = 0; i < 400; i++) {
      const p = surprisePick(r, `s${i}`);
      assert.ok(p, "there is always somebody");
      assert.equal(p.kind, "monster");
      assert.notEqual(p.group, "actors");
      assert.ok(!["c2", "c3", "c4", "santa", "bunny", "omar", "mei"].includes(p.id), p.id);
      if (p.legend) assert.ok(HORROR_LEGENDS.has(p.id), p.id);
    }
  }
  assert.deepEqual([...HORROR_LEGENDS].sort(), ["bigfoot", "count", "krampus", "mothman"]);
});

test("the admin's pool: stock horror figures (preview too) + horror legends + the shop's own; a member's: the public monsters + their own", () => {
  const ids = (admin: boolean) => rosterFor(admin).filter(surpriseable).map((c) => c.id).sort();
  // OPEN TO EVERY MEMBER (the owner, 2026-12-14: "Switch them to online not admin only"): a member's pool is the admin's
  assert.deepEqual(ids(false), ids(true));
  const admin = ids(true);
  for (const id of ["lullaby", "neighbour", "crook", "grey", "ash", "bigfoot", "mothman", "krampus", "count", "howl", "keeper", "mary", "c1"]) assert.ok(admin.includes(id), id);
  for (const id of ["santa", "bunny"]) assert.ok(!admin.includes(id), id);
});

test("an empty pool picks nobody — the only time the writer's invented thing is used", () => {
  assert.equal(surprisePick([], "x"), null);
  assert.equal(surprisePick(rosterFor(false).filter((c) => c.group === "actors"), "x"), null);
  assert.match(src("../app/lib/footage-cast.ts"), /LAST RESORT ONLY[^]*export const THING_PERSON = /);
});

test("a random cast is carried with its mark, so a resumed job keeps the same one", () => {
  const c = cleanFootageCast({ id: "lodger", name: "The Lodger", look: "a tall thin man in a black suit with no mouth at all", pic: "/avatars/lodger_0.jpg", surprise: true });
  assert.equal(c?.surprise, true);
  assert.equal(cleanFootageCast(JSON.parse(castJob(c).takeCast!))?.surprise, true);
  // (a picked one carries no mark; a child is never a random pick's thing)
  assert.equal(cleanFootageCast({ ...c, surprise: undefined })?.surprise, undefined);
});

const lodger = cleanFootageCast({ id: "lodger", name: "The Lodger", look: "a tall thin man in a black suit with no mouth at all", pic: "/avatars/lodger_0.jpg", surprise: true })!;

test("the writers are told: the random cast is the thing ONLY when the idea has a figure", () => {
  assert.match(castBrief(lodger), /IF THE IDEA'S SCARE IS SOMEBODY OR SOMETHING PERSON-SHAPED[^]*BUT IF THE IDEA HAS NO SUCH FIGURE — a meteor, an animal/);
  assert.ok(castBrief(lodger).endsWith(`${NO_FIGURE_OUTLINE}.`));
  assert.ok(castBrief(lodger, NO_FIGURE_FIELD).endsWith(`${NO_FIGURE_FIELD}.`));
  // (a cast the member picked is the thing, whatever the idea — as before)
  assert.doesNotMatch(castBrief({ ...lodger, surprise: undefined }), /NO SUCH FIGURE/);
  assert.match(footageOutlineBrief("A meteor streaks over the road and lands in a field.", "phone", 3, undefined, null, false, undefined, lodger), /NO SUCH FIGURE[^]*When they are used, they are in the film/);
  assert.match(takeWriterBrief("A meteor over the road.", "phone", undefined, lodger), /answer "figure": false/);
  assert.match(houseWriterBrief("The dog raids the fridge.", HOUSE_ROOMS[0], undefined, lodger), /answer "figure": false/);
});

test("CASE 4 — no figure: decided from the writer's own answer, and then nobody is cast or shown", () => {
  // the outline: THE THING left empty → the outline keeps no cast, and the page is told nobody
  const none = { thing: "", title: "Meteor" };
  assert.equal(castOutline(none, lodger).thing, "");
  assert.equal(outlineCast(none, lodger), null);
  // a figure: they are the thing, word for word, and shown
  const some = { thing: "a man at the end of the road", title: "Road" };
  assert.match(castOutline(some, lodger).thing, /no mouth at all/);
  assert.equal(outlineCast(some, lodger)?.id, "lodger");
  // a picked cast is never dropped
  assert.equal(outlineCast(none, { ...lodger, surprise: undefined })?.id, "lodger");
  // a take / house take: the writer answers "figure"
  assert.equal(figureSaid('{"figure":false,"who":"the meteor"}'), false);
  assert.equal(figureSaid('{"figure":true}'), true);
  assert.equal(figureSaid('{"who":"x"}'), true);
  assert.equal(figureSaid("not json"), true);
  const s = withFigure(TAKE_SCHEMA);
  assert.ok(s.schema.required.includes("figure"));
  assert.deepEqual((s.schema.properties as Record<string, unknown>).figure, { type: "boolean" });
  assert.ok(!TAKE_SCHEMA.schema.required.includes("figure"), "the ordinary schema is unchanged");
});

test("wired: the page's action casts at random when nobody is picked; the stage shows who; servers drop an uncast", () => {
  const page = src("../app/routes/web.found-footage.tsx");
  assert.match(page, /return \(await cast\.footageCastFor\(shop\.id, admin, form\.get\("cast"\)\)\) \|\| \(seed \? await cast\.footageSurpriseFor\(shop\.id, admin, seed\) : null\);/);
  assert.match(page, /const surprise = \(\): string \| undefined => \(form\.get\("next"\) \|\| nobodyPov \? undefined : crypto\.randomUUID\(\)\);/);
  assert.match(page, /const shown = outlineCast\(outline, cast\);/);
  assert.match(page, /cast: await castOf\(cleanFootageOutline\(form\.get\("outline"\)\)\?\.thing\.trim\(\) \? surprise\(\) : undefined\)/);
  assert.match(page, /if \(r\.cast && !castId && d\.castRoster\.some\(\(f\) => f\.id === r\.cast\?\.id\)\) setCastId\(r\.cast\.id\);/);
  assert.doesNotMatch(page + src("../app/components/film/FootageStage.tsx"), /The writer picks/);
  const server = src("../app/lib/footage-cast.server.ts");
  assert.match(server, /export async function footageSurpriseFor\(shopId: string, admin: boolean, seed: string\)/);
  assert.match(src("../app/lib/take.server.ts"), /if \(written && cast\?\.surprise && !drama && !figureSaid\(said\)\) written = \{ \.\.\.written, uncast: true \};/);
  assert.match(src("../app/lib/house-take.server.ts"), /if \(written && cast\?\.surprise && !figureSaid\(said\)\) written = \{ \.\.\.written, uncast: true \};/);
});
