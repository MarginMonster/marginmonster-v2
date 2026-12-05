/* ROUND 15 · S3 (C) — THE PLACE'S VERDICT RECORDS THE SMILE LOOK, AND NOTHING IN THE UI. The twelfth film, "The Pillow's Secret"
 * (2026-12-05): its board kept a corridor with VALENTINA grinning, and nothing said so anywhere.
 *
 * film-seeds.ts → PlaceCheck gains `smile` ("yes" | "no" | "unread" — what the smile look read of the KEPT picture; absent: not
 * looked at) and `grinsSent` (tries a smile sent back; absent: none). placeChecksOf whitelists both — it strips any field it
 * does not know, and the row is read through it on the first write after a restart, by seedsToTake and by the page. Three
 * states, so "not read" is never shown as "not smiling"; never a likeness doubt (the floor's precedent), so never the board's
 * badge: placeDoubt, seedsStateOf, the page and the board are untouched — an admin sees it in `checks`. No switch of its own:
 * it writes only what ACTED_PLACE_SMILE read; with it off the row is byte-identical. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { placeChecksOf, placeDoubt, placeSmileWord, seedsStateOf, seedsToTake, type PlaceCheck } from "../app/lib/film-seeds.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (...p: string[]) => fs.readFileSync(path.join(here, "..", ...p), "utf8").replace(/\r\n/g, "\n");
const ENG = read("app", "lib", "film-dialogue.server.ts");
const MF = ENG.slice(ENG.indexOf("const masterFor = async ("), ENG.indexOf("const sideForMaster = "));
const count = (hay: string, needle: string): number => hay.split(needle).length - 1;
const row = (v: unknown) => JSON.stringify({ corridor: v });
const base = { tries: 3, kept: "passed", who: ["VALENTINA", "JAMAL"], headShare: 0.2 };

test("placeChecksOf: the smile verdict and the count round-trip; anything else on a row is left out", () => {
  for (const smile of ["yes", "no", "unread"]) assert.deepEqual(placeChecksOf(row({ ...base, smile })).corridor, { tries: 3, kept: "passed", who: ["VALENTINA", "JAMAL"], headShare: 0.2, smile });
  for (const grinsSent of [1, 2]) assert.equal(placeChecksOf(row({ ...base, grinsSent })).corridor.grinsSent, grinsSent);
  assert.equal(placeChecksOf(row({ ...base, grinsSent: 2.7 })).corridor.grinsSent, 2);
  assert.equal(placeChecksOf(row({ ...base, grinsSent: 40 })).corridor.grinsSent, 9);
  for (const smile of [true, "maybe", 1, "YES", null]) assert.equal("smile" in placeChecksOf(row({ ...base, smile })).corridor, false, String(smile));
  for (const grinsSent of [0, -1, "2", Number.NaN, Number.POSITIVE_INFINITY, null]) assert.equal("grinsSent" in placeChecksOf(row({ ...base, grinsSent })).corridor, false, String(grinsSent));
  // both at once, and beside every other field — the order the engine writes them in
  const c = placeChecksOf(row({ ...base, floor: true, smile: "yes", grinsSent: 2, anchor: true })).corridor;
  assert.deepEqual(c, { tries: 3, kept: "passed", who: ["VALENTINA", "JAMAL"], headShare: 0.2, floor: true, anchor: true, smile: "yes", grinsSent: 2 });
  // a row from before this round: exactly as it was (tests/acted-anchor-faces-board.test.ts's forged row, the same deepEqual)
  assert.deepEqual(placeChecksOf(JSON.stringify({ x: { kept: "maybe", who: [] }, y: { tries: "2", kept: "last", who: ["A", 3, " "], faceSame: { A: "yes" }, small: "true" } })), { y: { tries: 2, kept: "last", who: ["A"] } });
  assert.deepEqual(placeChecksOf(row(base)).corridor, { tries: 3, kept: "passed", who: ["VALENTINA", "JAMAL"], headShare: 0.2 });
});

test("placeDoubt: a smile is no doubt about whose faces they are — never the board's badge; a stranger still is", () => {
  const smiling: PlaceCheck = { tries: 3, kept: "passed", smile: "yes", grinsSent: 2, who: ["VALENTINA", "JAMAL"] };
  assert.deepEqual(placeDoubt(smiling), []);
  assert.deepEqual(placeDoubt({ ...smiling, smile: "unread" }), []);
  assert.deepEqual(placeDoubt({ ...smiling, strangers: true }), ["VALENTINA", "JAMAL"]);
  assert.deepEqual(placeDoubt({ ...smiling, kept: "closest" }), ["VALENTINA", "JAMAL"]);
});

test("placeSmileWord: YES, NO — and no read is never 'not smiling'", () => {
  assert.equal(placeSmileWord(true), "yes");
  assert.equal(placeSmileWord(false), "no");
  assert.equal(placeSmileWord(null), "unread");
  assert.equal(placeSmileWord(undefined), "unread");
});

const CORRIDOR = "a quiet hospital ward corridor at night", ROOM = "a dim hospital patient room, bed nine";
const ROW = {
  filmPrint: "fp", seedBuild: "1@abc",
  ckMasters: JSON.stringify({ [CORRIDOR]: { url: "/renders/c.jpg", aOnLeft: true, a: "valentina", b: "jamal", staging: "walk" }, [ROOM]: { url: "/renders/r.jpg", aOnLeft: true, a: "valentina", b: "jamal" } }),
  ckSeedPrints: JSON.stringify({ [CORRIDOR]: { words: "w1", drawn: "d1" }, [ROOM]: { words: "w2", drawn: "d2" } }),
  ckPlaceChecks: JSON.stringify({
    [CORRIDOR]: { tries: 3, kept: "passed", who: ["VALENTINA", "JAMAL"], smile: "yes", grinsSent: 2, anchor: true },
    [ROOM]: { tries: 1, kept: "passed", who: ["VALENTINA", "JAMAL"], smile: "no", anchor: true },
  }),
};

test("the verdict travels with its place — to a redraw's board and to the film (seedsToTake reads it through placeChecksOf)", () => {
  const all = seedsToTake(ROW, { filmPrint: "fp", build: "1@abc", onDisk: () => true })!;
  const checks = JSON.parse(all.ckPlaceChecks!);
  assert.equal(checks[CORRIDOR].smile, "yes");
  assert.equal(checks[CORRIDOR].grinsSent, 2);
  assert.equal(checks[ROOM].smile, "no");
  const redraw = seedsToTake(ROW, { filmPrint: "fp", build: "1@abc", onDisk: () => true, except: [ROOM] })!;
  assert.deepEqual(JSON.parse(redraw.ckPlaceChecks!), { [CORRIDOR]: { tries: 3, kept: "passed", who: ["VALENTINA", "JAMAL"], anchor: true, smile: "yes", grinsSent: 2 } });
  // a member's board: no badge, no word of it; an admin's: the whole verdict
  const member = seedsStateOf(ROW, "COMPLETED", { buildNow: "1@abc", jobId: "j" });
  assert.equal(member.places[CORRIDOR].doubt, undefined);
  assert.equal(JSON.stringify(member).includes("smile"), false);
  assert.equal(JSON.stringify(member).includes("grinsSent"), false);
  const admin = seedsStateOf(ROW, "COMPLETED", { buildNow: "1@abc", jobId: "j", admin: true });
  assert.equal(admin.checks![CORRIDOR].smile, "yes");
  assert.equal(admin.checks![CORRIDOR].grinsSent, 2);
});

test("engine: the two verdict lines right after the floor line (unchanged), behind the switch; the import on its own line", () => {
  assert.ok(ENG.includes("import { placeSmileWord } from \"./film-seeds\";\n"));
  assert.ok(MF.includes("      ...(url === floorUrl ? { floor: true } : {}),\n      ...(smileLook ? { smile: placeSmileWord(smileReads.get(url)) } : {}),\n      ...(grinsSent ? { grinsSent } : {}),\n"));
  assert.equal(count(MF, "placeSmileWord("), 1);
  assert.equal(count(MF, "...(anchorOn ? { anchor: true } : {})"), 3);
  // inside the notePlace call — the verdict of THIS place's kept picture
  const note = MF.indexOf("await notePlace(locKey, {");
  assert.ok(note > 0 && MF.indexOf("smile: placeSmileWord(", note) > note && MF.indexOf("smile: placeSmileWord(", note) < MF.indexOf("who: [nameOf(spkA), nameOf(spkB)],", note));
});

test("the page and the board never read the smile verdict", () => {
  for (const f of [["app", "routes", "web.film.tsx"], ["app", "components", "film", "SceneBoard.tsx"]]) {
    const src = read(...f);
    for (const s of ["grinsSent", "placeSmileWord", "PlaceSmile"]) assert.equal(src.includes(s), false, `${f.join("/")}: ${s}`);
  }
});
