/* ROUND 9 — THE REPAIR (2026-12-02): what the two reviews of ACTED_ANCHOR_FACES found, fixed (review-render and
 * review-customer, scratchpad round9/review-*\/findings.json). Every one of these is behind the same switch; with it off
 * every ask, reference, try, keep and board is as before (tests/acted-anchor-faces.test.ts pins HEAD's words byte for byte;
 * tests/film-board-anchor.test.ts the board).
 *   R1 · the waist-up line was contradicted by the staging's own "knees up" in the same ask → the staging's framing said from
 *        the waist up too (acted-staging.ts → WAIST_UP); the close two-shot gets the binding alone (its own "CHEST UP").
 *   R2 · the 17% line on the SMALLER head had no margin and was out of reach for one a staging puts a few steps back → the
 *        NEARER head at 17%, the farther at 12% (still under the ninth corridor's 11%).
 *   R3 · on a two-place board "Not them? Redraw" on scene 1 handed nothing on (the second came along) → the cast's own
 *        checkpoints are still handed on (seedsToTake `castOnly`, a redraw only).
 *   R4 · a calm head that did not come is the photo's own head: it went in twice and was called the face AT REST (the grin)
 *        → the photos alone, [place, photo A, photo B, thing], the expression the moment's own (anchorRefs(false)).
 *   R5 · an unread last try won over measured ones with no badge; a posture-only "last" badged the faces → the measured
 *        try is kept; the posture is `floor` (an admin's), never a doubt.
 *   R6 · the size was read after the reads against the portraits → read before them (tests/acted-anchor-faces.test.ts).
 *   R8 · the reveal's two were still taken from a place marked small → not any more.
 *   C8 · a place's FIRST picture, drawn with a redraw, counted as one of its redraws → it goes along, uncounted.
 * The pictures themselves are proven through the app (the owner's rule), never here. Roster test names only. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { ACTED_STAGINGS, stagedTwoShot, stagingPicture, waistUpPicture, waistUpStaged, type ActedStaging } from "../app/lib/acted-staging.ts";
import {
  ANCHOR_FAR_MIN, ANCHOR_FRAME, ANCHOR_HEAD_MIN, CARRY_THING, STANDS_ANCHOR, TWO_DISTINCT,
  anchorRefs, carryLead, carryNotes, carryPerson, carryTwoPicture, headShare, headShares, headsTooSmall, keepTwoPicture,
} from "../app/lib/acted-picture.ts";
import { hasPicture, placeChecksOf, placeDoubt, seedsToTake } from "../app/lib/film-seeds.ts";

const read = (p: string) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const ROOM = "TEST room nine, a dim hospital room with a single bed";
const ACT = "OMAR looks up toward the doorway as MEI steps into room nine.";
const COMP = "wide cinematic landscape composition";
const ALL: ActedStaging[] = ["apart", "depth", "levels", "across", "walk", "doing"];

test("R1 · the staging's own framing, from the waist up — every distance and step back kept; off, its words as they were", () => {
  for (const s of ALL) {
    const up = stagingPicture(s, true);
    assert.ok(!/knees up|seen whole/.test(up), `${s}: nothing below the waist after "WAIST UP — no knees"`);
    assert.equal(stagingPicture(s), stagingPicture(s, false), `${s}: unset is false`);
    assert.ok(stagingPicture(s).startsWith(ACTED_STAGINGS[s].picture), `${s}: off, the staging's own words`);
    // only the framing changes: the place, the sides, the distance — every other word as it was
    if (s !== "across") assert.notEqual(waistUpPicture(s), ACTED_STAGINGS[s].picture, `${s}: a framing sentence was found and changed`);
  }
  assert.equal(waistUpPicture("across"), ACTED_STAGINGS.across.picture, "across: 'from the table top up' — nothing to change");
  assert.ok(waistUpPicture("depth").includes("two or three steps farther back — no more —"), "the step back is kept");
  assert.ok(waistUpPicture("apart").includes("at least an arm's length of clear space between them"), "the distance is kept (the owner's 11-24 'too close')");
  assert.ok(waistUpPicture("walk").includes("A MEDIUM shot: both seen from about the waist up,"));
  // stagedTwoShot says it only when told
  const o = { staging: "walk", setting: ROOM, personA: "OMAR", personB: "MEI", act: ACT, consistency: TWO_DISTINCT, comp: COMP };
  assert.ok(stagedTwoShot(o).includes("from about the knees up"), "off: as before");
  assert.ok(!stagedTwoShot({ ...o, waistUp: true }).includes("knees up"));
  // a carried place's anchor ask, every staging: the waist-up line and nothing that says otherwise
  for (const s of ALL) {
    const ask = carryTwoPicture({ staging: s, setting: ROOM, nameA: "OMAR", nameB: "MEI", act: ACT, comp: COMP, anchor: true });
    if (!ask) continue;
    assert.ok(ask.includes(ANCHOR_FRAME) && !/knees up|seen whole/.test(ask), s);
  }
  // the first place's ask (renderSideBySideTwoShot): staged → the binding, the frame, the waist-up staging; no staging → the
  // binding alone, the close two-shot's own "CHEST UP and fairly CLOSE" after it
  const img = read("app/lib/image-generation.server.ts");
  assert.ok(img.includes("? (staged ? anchorOpening : anchorLead)({ nameA, nameB, refA: refNo(opts.faceA), refB: refNo(opts.faceB), dressed })"));
  assert.ok(img.includes("const ask = photoFirst ? `${photoFirst} ${staged ? waistUpStaged(staged, opts.staging) : prompt}` : staged || prompt;"));
  // …whose staged call stays as it was (older tests pin it): waistUpStaged gives exactly stagedTwoShot's own waist-up words
  for (const s of ALL) {
    const base = { ...o, staging: s, faceNote: " WHO IS WHO: reference image 1 is OMAR.", thingNote: "" };
    assert.equal(waistUpStaged(stagedTwoShot(base), s), stagedTwoShot({ ...base, waistUp: true }), s);
  }
  assert.equal(waistUpStaged("a close two-shot", "sideways"), "a close two-shot", "not a staging: the ask as it is");
  assert.equal(waistUpStaged("words without the staging", "walk"), "words without the staging");
});

test("R2 · the NEARER head at 17%, the farther at 12% — the eighth film's station passes with room; the ninth's corridor never", () => {
  assert.equal(ANCHOR_HEAD_MIN, 0.17);
  assert.equal(ANCHOR_FAR_MIN, 0.12);
  // the ninth film's corridor: 11% and 15% — too small on both lines
  assert.equal(headsTooSmall(0.11, 0.15), true);
  // the eighth film's station, as measured (17% / 18%) — and its far head read one point shorter (16%): it was sent back
  assert.equal(headsTooSmall(0.17, 0.18), false);
  assert.equal(headsTooSmall(0.16, 0.18), false, "one point short on the far head no longer costs a draw");
  // a 'depth' place: the near one waist up (22%), the far one two steps back (13–16%) — reachable now
  assert.equal(headsTooSmall(0.13, 0.22), false);
  assert.equal(headsTooSmall(0.135, 0.276), false);
  // the near one too small, or the far one far too small
  assert.equal(headsTooSmall(0.15, 0.16), true);
  assert.equal(headsTooSmall(0.11, 0.3), true, "a far one as small as the corridor's");
  // the same size both (side by side): 17% each, as before
  assert.equal(headsTooSmall(0.16, 0.16), true);
  assert.equal(headsTooSmall(0.17, 0.17), false);
  // one head read alone (or `big` unsaid): held to the near line, as before — it may be the near one
  assert.equal(headsTooSmall(0.16), true);
  assert.equal(headsTooSmall(0.16, null), true);
  assert.equal(headsTooSmall(null, 0.3), false, "not read: it passes");
  // both heads, measured as headShare measures them
  const station = { left: { top: 20, chin: 37, left: 25, right: 35 }, right: { top: 18, chin: 36, left: 60, right: 72 } };
  assert.deepEqual(headShares(station, "16:9"), { small: 0.17, big: 0.18 });
  assert.equal(headShare(station, "16:9"), 0.17, "headShare is still the smaller (the verdict's headShare)");
  assert.deepEqual(headShares({ left: { top: 30, chin: 40, left: 10, right: 30 }, right: null }, 1), { small: 0.1, big: 0.1 });
  assert.deepEqual(headShares(null, "16:9"), { small: null, big: null });
  // the engine holds each try and the kept picture to both lines
  const eng = read("app/lib/film-dialogue.server.ts");
  assert.ok(eng.includes("const tooSmall = headsTooSmall(share, big);"));
  assert.ok(eng.includes("const small = anchorOn && headsTooSmall(keptShare, keptShares.big);"));
  assert.ok(eng.includes("...(typeof keptShares.big === \"number\" ? { nearShare: keptShares.big } : {}),"), "the nearer head in the verdict too: the owner reads the real sizes through the app");
});

test("R3 · a redraw that draws EVERY place again still takes the cast's own — wardrobe, figure, calm heads — never a place's", () => {
  const seed = {
    filmPrint: "fp", seedBuild: "1@test",
    ckMasters: JSON.stringify({ corridor: { url: "/renders/c.jpg", aOnLeft: true, a: "omar", b: "mei" }, room: { url: "/renders/r.jpg", aOnLeft: true, a: "omar", b: "mei", from: "corridor" } }),
    ckSeedPrints: JSON.stringify({ corridor: { words: "w1", drawn: "d" }, room: { words: "w2", drawn: "d" } }),
    ckCastLooks: JSON.stringify({ omar: "a man in navy scrubs", "@worn": "scrubs" }),
    ckThreat: JSON.stringify({ name: "THE PATIENT", img: "/renders/patient.jpg", from: "story" }),
    ckCalmFaces: JSON.stringify({ omar: "/renders/calm-omar.jpg", mei: "" }),
    ckFirstFaces: JSON.stringify({ tunde: "/renders/face-l.jpg" }),
    ckPlaceChecks: JSON.stringify({ corridor: { tries: 1, kept: "passed", who: ["OMAR", "MEI"] } }),
  };
  const o = { filmPrint: "fp", build: "1@test", onDisk: () => true, except: ["corridor", "room"] };
  assert.equal(seedsToTake(seed, o), null, "without castOnly: nothing, as before (the film's own hand-over is unchanged)");
  const cast = seedsToTake(seed, { ...o, castOnly: true })!;
  assert.deepEqual(Object.keys(cast).sort(), ["ckCalmFaces", "ckCastLooks", "ckThreat"]);
  assert.equal(JSON.parse(cast.ckCastLooks!)["@worn"], "scrubs", "the story's wardrobe: the clothes stay the clothes the member saw");
  assert.ok(!("ckFirstFaces" in cast), "never the faces cut from the first place — it is being drawn again");
  assert.equal(seedsToTake({ ...seed, filmPrint: "another" }, { ...o, castOnly: true }), null, "another script's inputs: nothing");
  assert.equal(seedsToTake({ filmPrint: "fp", seedBuild: "1@test" }, { ...o, castOnly: true }), null, "nothing to hand on: nothing");
  // a place kept: exactly as before, castOnly or not
  const one = { ...o, except: ["corridor"] };
  assert.deepEqual(seedsToTake(seed, { ...one, castOnly: true }), seedsToTake(seed, one));
  // the seed job asks for it only with the switch on
  const q = read("app/lib/job-queue.server.ts");
  const job = q.slice(q.indexOf("async function drawFilmSeeds("), q.indexOf("async function runJob("));
  assert.ok(job.includes("const patch = base ? seedsToTake(base.payload, { ...(anchorFacesOn() ? { castOnly: true } : {}), filmPrint:"));
  assert.equal(q.split("castOnly").length - 1, 1, "the film's own hand-over (takeBoardSeeds) never takes the cast alone");
});

test("R4 · no calm head: the photos alone — [place, photo A, photo B, thing] — never the same head twice, never 'at rest'", () => {
  assert.deepEqual(anchorRefs(true), { faceA: 4, faceB: 5, calmA: 2, calmB: 3, thing: 6 });
  assert.deepEqual(anchorRefs(false), { faceA: 2, faceB: 3, calmA: 0, calmB: 0, thing: CARRY_THING });
  const args = { staging: "depth", setting: ROOM, nameA: "OMAR", nameB: "MEI", sideA: "left" as const, sideB: "right" as const, act: ACT, comp: COMP, thingNote: " THE ONE THEY FEAR: reference image 4 is THE PATIENT." };
  const bare = carryTwoPicture({ ...args, anchor: true, noCalm: true });
  assert.ok(bare.startsWith(carryLead({ nameA: "OMAR", nameB: "MEI", sideA: "left", sideB: "right", setting: ROOM, anchor: true, noCalm: true })));
  assert.ok(bare.includes("OMAR is the person in reference image 2 and MEI the person in reference image 3"));
  assert.ok(bare.includes("with the FACE of reference image 2, OMAR's own photo") && bare.includes("with the FACE of reference image 3, MEI's own photo"));
  assert.ok(bare.includes("this moment's own expression, never the photo's smile"));
  assert.ok(!/at rest|EXPRESSION only|reference image [56]\b/.test(bare), "nothing is called the face at rest; no reference 5 or 6");
  assert.ok(bare.includes("reference image 4 is THE PATIENT"), "the thing is 4");
  assert.ok(bare.includes(ANCHOR_FRAME) && !/knees up/.test(bare));
  assert.ok(bare.includes("never the clothes and never the photo's smile."), carryNotes({ nameA: "OMAR", nameB: "MEI", setting: ROOM, anchor: true, noCalm: true }).faceNote);
  // with the calm heads (they came): exactly the words before this repair — noCalm without anchor changes nothing either
  assert.equal(carryTwoPicture({ ...args, anchor: true, noCalm: false }), carryTwoPicture({ ...args, anchor: true }));
  assert.equal(carryTwoPicture({ ...args, noCalm: true }), carryTwoPicture(args), "off: as before, whatever noCalm says");
  assert.equal(carryPerson({ name: "MEI", side: "right", head: 3, calm: 2 }).includes("the expression of reference image 2, MEI's face at rest"), true);
  // the last resort, the same way
  const keep = keepTwoPicture({ nameA: "OMAR", nameB: "MEI", sideA: "left", setting: ROOM, moment: ACT, posture: STANDS_ANCHOR, notes: "x", comp: COMP, anchor: true, noCalm: true });
  assert.ok(keep.includes("(OMAR: reference image 2; MEI: reference image 3)") && keep.includes("Reference images 2 and 3 are OMAR's and MEI's own photos — their FACES, never their clothes and never the photo's smile;"));
  assert.ok(!/at rest|EXPRESSION only/.test(keep));
  assert.equal(keepTwoPicture({ nameA: "OMAR", nameB: "MEI", sideA: "left", setting: ROOM, moment: ACT, posture: STANDS_ANCHOR, notes: "x", comp: COMP, noCalm: true }), keepTwoPicture({ nameA: "OMAR", nameB: "MEI", sideA: "left", setting: ROOM, moment: ACT, posture: STANDS_ANCHOR, notes: "x", comp: COMP }));
  // the engine: the calm heads only when BOTH came (calmFaceFor hands back the photo's head when one did not)
  const eng = read("app/lib/film-dialogue.server.ts");
  // (RAISED ON PURPOSE — the owner, 2026-12-06: 'millions of films … all realms' — overfit audit §3.9; it was
  //  "return hA !== fA && hB !== fB ? …" — the faces at rest in every genre; a held (horror) film's only now)
  assert.ok(eng.includes("return grammar.restraint && hA !== fA && hB !== fB ? [hA, hB, fA, fB] : [fA, fB];"));
  assert.ok(eng.includes("const bare = anchorOn && heads.length === 2;") && eng.includes("...(bare ? { noCalm: true } : {}),"));
  assert.ok(eng.includes("...(anchorOn && heads?.length === 2 ? { noCalm: true } : {}),"), "the last resort too");
  assert.ok(eng.includes("return made ? abs(made) : head;"), "calmFaceFor's fallback is the very head faceCutFor gives");
});

test("R5 · the kept try: a measured try is not passed over for one nobody could read; a posture is never a face doubt", () => {
  const eng = read("app/lib/film-dialogue.server.ts");
  // (A) the last try's faces unread while earlier tries WERE measured (too small): it joins them, and the biggest MEASURED is
  //     kept — small, so the board says so (biggestTry counts an unread share as 0)
  assert.ok(eng.includes("const unreadLast = share === null && lastTry && sized.length > 0;"));
  assert.ok(eng.includes("if (tooSmall || unreadLast) { sizedNow = { url: tryUrl, drawnAs: staging, share, heldWrong: false }; sized.push(sizedNow); }"));
  // (B) the posture look's last try is `floor`, not "last": "last" is written only for a likeness look (the same hair)
  assert.ok(eng.includes("if (onFloor) floorUrl = tryUrl;") && !eng.includes("if (onFloor) lastLookUrl = tryUrl;"));
  assert.ok(eng.includes("if (!sameHair) lastLookUrl = tryUrl;"));
  assert.ok(eng.includes("...(url === floorUrl ? { floor: true } : {}),"));
  const c = placeChecksOf(JSON.stringify({ k: { tries: 3, kept: "passed", headShare: 0.24, nearShare: 0.3, floor: true, who: ["OMAR", "MEI"] }, j: { tries: 1, kept: "passed", nearShare: "0.3", floor: "yes", who: [] } }));
  assert.deepEqual(c.k, { tries: 3, kept: "passed", who: ["OMAR", "MEI"], headShare: 0.24, nearShare: 0.3, floor: true });
  assert.deepEqual(c.j, { tries: 1, kept: "passed", who: [] }, "a broken verdict says nothing it cannot");
  assert.deepEqual(placeDoubt(c.k), [], "somebody on the floor is no doubt about whose faces they are: no badge");
  assert.deepEqual(placeDoubt({ ...c.k, kept: "last" }), ["OMAR", "MEI"], "a likeness look's last try still is");
});

test("R8 · the reveal's two are never taken from a place whose faces were too small", () => {
  const eng = read("app/lib/film-dialogue.server.ts");
  assert.ok(eng.includes("const firstTwo = towardOn ? locOrder.map((k) => masters[k]).find((m) => !!m?.url && !m.strangers && [m.a, m.b].sort().join(\"|\") === twoKeys && !m.small) : undefined;"));
  assert.ok(eng.includes("if (small) masters[locKey].small = true;") && eng.includes("const small = anchorOn && "), "`small` is only ever set with the switch on: off, the reveal as before");
});

test("C8 · a place's FIRST picture, drawn with a redraw, is not one of its redraws", () => {
  const masters = JSON.stringify({ corridor: { url: "/renders/c.jpg" }, room: { url: "https://elsewhere.example/r.jpg" } });
  assert.equal(hasPicture(masters, "corridor"), true);
  assert.equal(hasPicture(masters, "room"), false, "never an address that is not ours");
  assert.equal(hasPicture(masters, "station"), false);
  assert.equal(hasPicture(null, "corridor"), false);
  const q = read("app/lib/job-queue.server.ts");
  const ask = q.slice(q.indexOf("async function queueFilmSeedsNow("), q.indexOf("export async function filmSeedsState("));
  assert.ok(ask.includes("const pictured = (k: string): boolean => [baseMasters, baseSolos].some((m) => hasPicture(m, k));"));
  assert.ok(ask.includes("try { baseSolos = (JSON.parse(base.payload) as Record<string, unknown>).ckSoloMasters ?? null; } catch { baseSolos = null; }"));
});
