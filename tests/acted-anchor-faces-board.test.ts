/* ROUND 9 — WHAT THE BOARD IS TOLD, AND WHAT A REDRAW BRINGS ALONG (film-seeds.ts — PlaceCheck, placeDoubt, carriedAlong,
 * withoutPlaces, seedsSkipOf; job-queue.server.ts — filmSeedsState, queueFilmSeedsNow, drawFilmSeeds, takeBoardSeeds).
 * 3a: each place's verdict on the row, the board told the engine's OWN doubt and an admin the whole verdict (never the Sonnet
 * face read, which says NO to every real JAMAL). 3b: redraws left per place; a place turned down past them never taken.
 * 3d: a redraw of the corridor brings room nine, carried from it, along (ACTED_ANCHOR_FACES). Pure halves run; the server
 * halves are pinned to their source (a test cannot draw — the owner's proof is a board through the app). */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {
  SEED_KEYS, SEED_NO_LIMIT, carriedAlong, placeChecksOf, placeDoubt, seedsSkipOf, seedsStateOf, seedsToTake, withoutPlaces, type PlaceCheck,
} from "../app/lib/film-seeds.ts";

const read = (p: string) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const CORRIDOR = "a dim hospital ward corridor at night";
const ROOM = "room nine, a dim hospital room with a single bed";
const STATION = "the nurses' station";
const ROW = {
  filmPrint: "fp", seedBuild: "1@abc",
  ckMasters: JSON.stringify({
    [CORRIDOR]: { url: "/renders/c.jpg", aOnLeft: true, a: "valentina", b: "jamal", staging: "walk" },
    [ROOM]: { url: "/renders/r.jpg", aOnLeft: false, a: "valentina", b: "jamal", staging: "depth", from: CORRIDOR },
    [STATION]: { url: "/renders/s.jpg", aOnLeft: true, a: "valentina", b: "jamal", from: ROOM },
  }),
  ckSeedPrints: JSON.stringify({ [CORRIDOR]: { words: "w1", drawn: "d1" }, [ROOM]: { words: "w2", drawn: "d2" }, [STATION]: { words: "w3", drawn: "d3" } }),
  ckPlaceChecks: JSON.stringify({
    [CORRIDOR]: { tries: 3, kept: "closest", headShare: 0.13, small: true, who: ["VALENTINA", "JAMAL"], faceSame: { VALENTINA: "not", JAMAL: "not" }, anchor: true },
    [ROOM]: { tries: 1, kept: "passed", headShare: 0.21, who: ["VALENTINA", "JAMAL"], faceSame: { VALENTINA: "not", JAMAL: "same" }, from: CORRIDOR, anchor: true },
    [STATION]: { tries: 1, kept: "passed", who: ["VALENTINA", "JAMAL"] },
  }),
};

test("3a · a verdict read back: only the right shapes; the doubt is the engine's own — never the face read", () => {
  const c = placeChecksOf(ROW.ckPlaceChecks);
  assert.deepEqual(c[CORRIDOR], { tries: 3, kept: "closest", who: ["VALENTINA", "JAMAL"], headShare: 0.13, small: true, faceSame: { VALENTINA: "not", JAMAL: "not" }, anchor: true });
  assert.equal(c[ROOM].from, CORRIDOR);
  assert.deepEqual(placeChecksOf(JSON.stringify({ x: { kept: "maybe", who: [] }, y: { tries: "2", kept: "last", who: ["A", 3, " "], faceSame: { A: "yes" }, small: "true" } })), { y: { tries: 2, kept: "last", who: ["A"] } }, "a forged or broken verdict says nothing it cannot");
  assert.deepEqual(placeChecksOf("not json"), {});
  // the doubt: strangers, small, kept as the closest or the last — the people in it; passed: none, WHATEVER the face read said
  assert.deepEqual(placeDoubt(c[CORRIDOR]), ["VALENTINA", "JAMAL"]);
  assert.deepEqual(placeDoubt(c[ROOM]), [], "the face read said NOT for VALENTINA: no badge — it says NO to every real JAMAL");
  const t = (o: Partial<PlaceCheck>): PlaceCheck => ({ tries: 1, kept: "passed", who: ["MEI"], ...o });
  assert.deepEqual(placeDoubt(t({ strangers: true })), ["MEI"]);
  assert.deepEqual(placeDoubt(t({ kept: "last" })), ["MEI"]);
  assert.deepEqual(placeDoubt(t({ kept: "closest" })), ["MEI"]);
  assert.deepEqual(placeDoubt(t({ small: true })), ["MEI"]);
  assert.deepEqual(placeDoubt(t({ faceSame: { MEI: "not" } })), []);
  assert.deepEqual(placeDoubt(null), []);
});

test("3a/3c · the board: a member is told the doubt (and where a place was carried from); an admin the whole verdict; nothing new when there is nothing to say", () => {
  const member = seedsStateOf(ROW, "COMPLETED", { buildNow: "1@abc", jobId: "j" });
  // (repair of round 9: `who` — the people the engine drew, LEFT TO RIGHT: room nine has JAMAL on the left, aOnLeft false)
  assert.deepEqual(member.places[CORRIDOR], { url: "/renders/c.jpg", print: "w1", solo: false, doubt: ["VALENTINA", "JAMAL"], who: ["VALENTINA", "JAMAL"] });
  assert.deepEqual(member.places[ROOM], { url: "/renders/r.jpg", print: "w2", solo: false, from: CORRIDOR, who: ["JAMAL", "VALENTINA"] }, "no doubt: no badge");
  assert.equal(member.checks, undefined, "a member never sees the verdicts");
  assert.equal(JSON.stringify(member).includes("faceSame"), false);
  assert.equal(member.redrawsLeft, undefined, "only when the server counts them");
  const admin = seedsStateOf(ROW, "COMPLETED", { buildNow: "1@abc", jobId: "j", admin: true, redrawsLeft: { [CORRIDOR]: SEED_NO_LIMIT } });
  assert.deepEqual(Object.keys(admin.checks!).sort(), [CORRIDOR, ROOM, STATION].sort());
  assert.equal(admin.checks![CORRIDOR].headShare, 0.13);
  assert.deepEqual(admin.redrawsLeft, { [CORRIDOR]: SEED_NO_LIMIT });
  // a row from before this round: exactly the places it always had
  const old = seedsStateOf({ ...ROW, ckPlaceChecks: undefined, ckMasters: JSON.stringify({ [CORRIDOR]: { url: "/renders/c.jpg", aOnLeft: true, a: "valentina", b: "jamal" } }) }, "COMPLETED", { buildNow: "1@abc" });
  assert.deepEqual(old.places[CORRIDOR], { url: "/renders/c.jpg", print: "w1", solo: false });
  // a redraw's places carried ALONG are "wanted" too — their sheets say Next, as the tapped one's
  assert.deepEqual(seedsStateOf({ ...ROW, redraw: [CORRIDOR], seedsAlong: [ROOM, STATION] }, "IN_PROGRESS", { buildNow: "1@abc" }).wanted, [CORRIDOR, ROOM, STATION]);
});

test("3a · the verdicts travel with their places — to a redraw's board and to the film; a place left out takes its verdict with it", () => {
  assert.ok((SEED_KEYS as readonly string[]).includes("ckPlaceChecks"));
  const all = seedsToTake(ROW, { filmPrint: "fp", build: "1@abc", onDisk: () => true })!;
  assert.deepEqual(Object.keys(JSON.parse(all.ckPlaceChecks!)).sort(), [CORRIDOR, ROOM, STATION].sort());
  assert.equal(JSON.parse(all.ckMasters!)[ROOM].from, CORRIDOR, "where a place was carried from travels with its picture");
  const redraw = seedsToTake(ROW, { filmPrint: "fp", build: "1@abc", onDisk: () => true, except: [CORRIDOR] })!;
  assert.deepEqual(Object.keys(JSON.parse(redraw.ckPlaceChecks!)).sort(), [ROOM, STATION].sort());
  for (const k of Object.keys(all)) assert.ok((SEED_KEYS as readonly string[]).includes(k), k);
});

test("3d · a place drawn again brings along every place carried from it (and from those) — in the film's order, never one already asked", () => {
  const order = [CORRIDOR, ROOM, STATION];
  assert.deepEqual(carriedAlong(ROW.ckMasters, [CORRIDOR], order), [ROOM, STATION], "room nine from the corridor; the station from room nine");
  assert.deepEqual(carriedAlong(ROW.ckMasters, [ROOM], order), [STATION]);
  assert.deepEqual(carriedAlong(ROW.ckMasters, [CORRIDOR, ROOM], order), [STATION]);
  assert.deepEqual(carriedAlong(ROW.ckMasters, [STATION], order), []);
  assert.deepEqual(carriedAlong(JSON.stringify({ [ROOM]: { url: "/renders/r.jpg" } }), [CORRIDOR], order), [], "no `from` (the switch off, or a board from before): nothing along");
  assert.deepEqual(carriedAlong(null, [CORRIDOR], order), []);
});

test("3b · past the redraws: Generate's list of places turned down — parsed strictly; the hand-over without them", () => {
  assert.deepEqual(seedsSkipOf(JSON.stringify([CORRIDOR, CORRIDOR, 3, "", "x".repeat(61)])), [CORRIDOR]);
  assert.deepEqual(seedsSkipOf("nope"), []);
  assert.deepEqual(seedsSkipOf({ a: 1 }), []);
  assert.equal(seedsSkipOf(JSON.stringify(Array.from({ length: 40 }, (_, i) => `p${i}`))).length, 24);
  const all = seedsToTake(ROW, { filmPrint: "fp", build: "1@abc", onDisk: () => true })!;
  const less = withoutPlaces(all, [CORRIDOR, ROOM])!;
  assert.deepEqual(Object.keys(JSON.parse(less.ckMasters!)), [STATION]);
  assert.deepEqual(Object.keys(JSON.parse(less.ckSeedPrints!)), [STATION]);
  assert.deepEqual(Object.keys(JSON.parse(less.ckPlaceChecks!)), [STATION]);
  assert.equal(less.ckCastLooks, all.ckCastLooks, "the rest as it was");
  assert.equal(withoutPlaces(all, [CORRIDOR, ROOM, STATION]), null, "no place left: nothing taken");
  assert.equal(withoutPlaces(all, []), all);
  assert.equal(withoutPlaces(null, [CORRIDOR]), null);
});

/* ───────── the server (read off its source) ───────── */

const q = read("app/lib/job-queue.server.ts");

test("job-queue 3d: the places carried along are drawn in the same job — counted against the day, never against their own redraws; only with the switch", () => {
  const ask = q.slice(q.indexOf("async function queueFilmSeedsNow("), q.indexOf("export async function filmSeedsState("));
  assert.ok(ask.includes("try { baseMasters = (JSON.parse(base.payload) as Record<string, unknown>).ckMasters ?? null; } catch { baseMasters = null; }"));
  // (repair of round 9, review-customer: a place with NO picture yet goes along too — its first picture is no redraw)
  assert.ok(ask.includes("const along = [...first, ...(root && redraw.length && anchorFacesOn() ? carriedAlong(baseMasters, redraw, keys).filter((k) => !first.includes(k)) : [])];"));
  // after the tapped place's limit is read, before the allowance: they count against the day's places
  assert.ok(ask.indexOf("const along =") > ask.indexOf("redraw = redraw.filter((k) => !capped.has(k));"));
  assert.ok(ask.indexOf("redraw.push(...along.filter((k) => !redraw.includes(k)));") < ask.indexOf("const want = redraw.length || keys.length;"));
  // …and never against their own two: the job's `redraw` (what redrawsUsed counts) is the asked places that HAD a picture
  assert.ok(ask.includes("...(root ? { seedsBase: o.seedsBase, redraw: own, seedsRoot: root, ...(along.length ? { seedsAlong: along } : {}) } : {}),"));
  assert.ok(ask.includes("const own = redraw.filter((k) => !first.includes(k));") && ask.indexOf("const own =") < ask.indexOf("redraw.push(...along"));
  assert.ok(ask.includes("const first = root && anchorFacesOn() ? redraw.filter((k) => !pictured(k)) : [];"), "switch off: every asked place counts, as before");
  // the seed job draws them, after the base's other places are copied without them
  const job = q.slice(q.indexOf("async function drawFilmSeeds("), q.indexOf("async function runJob("));
  assert.ok(job.includes("const redraw = [...seedList(payload.redraw), ...seedList(payload.seedsAlong).filter((k) => !seedList(payload.redraw).includes(k))];"));
});

test("job-queue 3a/3b: the board's state — redraws left per place, the verdicts for an admin only", () => {
  const state = q.slice(q.indexOf("export async function filmSeedsState("), q.indexOf("async function drawFilmSeeds("));
  assert.ok(state.includes("const st = seedsStateOf(row.payload, row.status, { buildNow: seedBuild(), jobId: row.id, budgetLeft: seedPlacesLeft(rows, admin), admin });"));
  assert.ok(state.includes("st.redrawsLeft = Object.fromEntries(keys.map((k) => [k, admin ? SEED_NO_LIMIT : Math.max(0, SEED_REDRAWS_A_PLACE - redrawsUsed(rows, root, k))]));"), "the count the ask refuses on");
  assert.ok(state.includes("const root = seedRootOf(row.payload, row.id);"));
});

test("job-queue 3b: a place turned down past its redraws is never taken — nor, with the switch, what was carried from it", () => {
  const tb = q.slice(q.indexOf("async function takeBoardSeeds("), q.indexOf("export type SeedsRefusal"));
  assert.ok(tb.includes("const dropped = [...skip, ...(anchorFacesOn() ? carriedAlong(patch.ckMasters, skip, Object.keys(JSON.parse(patch.ckMasters || \"{}\") as Record<string, unknown>)) : [])];"));
  assert.ok(tb.includes("patch = withoutPlaces(patch, dropped);"));
  assert.ok(tb.indexOf("patch = withoutPlaces(patch, dropped);") < tb.indexOf("if (patch) Object.assign(taken, patch);"));
  // (a redraw that never began: its places carried along are left to the film too)
  assert.ok(tb.includes("patch = withoutPlaces(patch, seedList(sp.seedsAlong));"));
  assert.ok(q.includes("skip: seedsSkipOf(payload.seedsSkip) }));"));
});
