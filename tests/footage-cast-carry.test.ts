/* THE CAST MUST CARRY (2026-12-13, the owner on the bedroom "CAM 4" clip: "Cast needs to carry"). Every path from a picked
 * cast id to pixels: the portrait rides as a reference, or the stock look rides word for word — else the job fails loudly
 * (and refunds), never a stranger under their name. Test cast: our stock roster (The Lodger, Lullaby, The Neighbour). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LIKENESS_CUT, castCarried, castWords, cleanFootageCast, stockPortrait, type FootageCast } from "../app/lib/footage-cast.ts";
import { footageJob } from "../app/lib/take.ts";

const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const LODGER = cleanFootageCast({ id: "lodger", name: "The Lodger", pic: "/avatars/lodger_0.jpg", look: "the ghost of a pale, thin man in an old-fashioned dark three-piece suit with a high stiff collar, with a hollow dark-eyed stare and no mouth at all" }) as FootageCast;
const KID = { ...cleanFootageCast({ id: "test-kid", name: "TEST Kid", pic: "/avatars/testkid_0.jpg", look: "a TEST boy of about eight in a yellow raincoat" }), child: true as const } as FootageCast;
const BASE = "https://example.test";

test("THE GUARD, path by path: portrait among the references, or the look word for word — else it throws", () => {
  const words = `A TEST bedroom at night. WHO IT IS — exactly this, word for word: ${castWords(LODGER)}.`;
  const rows: Array<[string, FootageCast | null, { prompt: string; refs: string[]; drawnWith?: boolean }, boolean]> = [
    ["one take · arrives · still with the portrait", LODGER, { prompt: "A TEST hallway.", refs: [`${BASE}/avatars/lodger_0.jpg`] }, true],
    ["one take · the roll · its still was drawn with them", LODGER, { prompt: "the camera finds him", refs: [], drawnWith: true }, true],
    ["there-from-start · the portrait rides as the second reference", LODGER, { prompt: "x", refs: [`${BASE}/avatars/lodger_0.jpg`] }, true],
    ["leaves · ends on a frame · the look in the direction", LODGER, { prompt: `He ${castWords(LODGER)} and IS IN THE FIRST FRAME`, refs: [] }, true],
    ["leaves · ends on a frame · words missing → DROP", LODGER, { prompt: "a pale man stands there", refs: [] }, false],
    ["house · scene drawn with the portrait", LODGER, { prompt: "A TEST bedroom.", refs: [`${BASE}/renders/set.jpg`, `${BASE}/avatars/lodger_0.jpg`] }, true],
    ["house · scene drawn from the house's own thing, no portrait → DROP", LODGER, { prompt: "a bald masked man", refs: [`${BASE}/renders/set.jpg`, `${BASE}/renders/thing.jpg`] }, false],
    ["film moment · from words alone, with the look", LODGER, { prompt: words, refs: [] }, true],
    ["film moment · from words alone, no look → DROP", LODGER, { prompt: "A TEST bedroom; a man stands at the foot of the bed.", refs: [] }, false],
    ["re-roll · same still, drawn with them", LODGER, { prompt: "", refs: [], drawnWith: true }, true],
    ["a child · never a photo · own words", KID, { prompt: `WHO IT IS — exactly this, word for word: ${castWords(KID)}.`, refs: [] }, true],
    ["a child · the portrait alone is NOT enough (never drawn from a photo)", KID, { prompt: "x", refs: [`${BASE}/avatars/testkid_0.jpg`] }, false],
    ["nobody cast (Surprise me found no figure)", null, { prompt: "", refs: [] }, true],
  ];
  for (const [path, c, o, ok] of rows) {
    if (ok) assert.doesNotThrow(() => castCarried(c, { ...o, where: path }), path);
    else assert.throws(() => castCarried(c, { ...o, where: path }), /is cast but in neither/, path);
  }
});

test("THE GUARD sits at the last step: every still drawn with somebody cast, the roll, a film's word-only moment", () => {
  const take = src("../app/lib/take.server.ts"), house = src("../app/lib/house-take.server.ts"), film = src("../app/lib/footage-film.server.ts");
  const fn = take.slice(take.indexOf("export async function drawClothed("), take.indexOf("/** THE LOOK FOR A FIGURE PASTED IN"));
  assert.ok(fn.indexOf("castCarried(look.cast") > 0 && fn.indexOf("castCarried(look.cast") < fn.indexOf("await drawPicture(input, best)"), "before the draw");
  assert.ok(take.includes("castCarried(g, { prompt: direction(TAKE_REF.replicate),") && take.indexOf("castCarried(g,") < take.indexOf("const rolled = await rollTake({ ...flying(), onTry: (t) => { rollLog.push(t); }, first: imageRef(base, firstFrame)"), "before the roll");
  assert.ok(take.includes("{ castIn: !!castFig, cast: castFig, record: (c) => castCheck.push(c), seen: { look: camera }, marks: true, ...(pose?.hidesFace ? { backView: true } : {}), ...(pose ? { pose } : {}), ...(castFig && pictured && AVATAR_BY_ID[castFig.id]?.continuity ? { signature: castSignature(AVATAR_BY_ID[castFig.id]?.continuity, !!pose?.hidesFace) } : {}) }"), "one take's still");
  assert.ok(house.includes("\"the scene\", !!castNow || !!figCast, castNow || figCast, !!pose?.hidesFace, pose, houseLightOf({ ir, tod: o.tod }) === \"ir\" ? irSignature(sig) : sig);"), "the house's scene");
  assert.ok(film.includes("if (pictured && !as && d.seen && !refs.length) castCarried(pictured,") && film.includes("{ castIn, cast: pictured, record:"), "a film's moments");
  assert.ok(film.includes("...(pictured && d.seen ? { guardCast: pictured, castDrawn: true } : {}),"), "a film's rolls");
  // a child's own words ride where no photo may
  assert.ok(take.includes("const castWordsLine = castFig && !pictured ? ` WHO IT IS — exactly this, word for word: ${castWords(castFig)}.` : \"\";"));
});

test("THE LIKENESS LOOK: stock actors only, the owner's Facenet cut, one redraw, the closer face kept, never a loop", () => {
  assert.equal(stockPortrait(LODGER), "/avatars/lodger_0.jpg");
  assert.equal(stockPortrait(KID), null, "never a child");
  assert.equal(stockPortrait(cleanFootageCast({ id: "own:1", name: "TEST Own", pic: "/renders/own-1.jpg", look: "a TEST member's own actor in a grey coat" })), null, "never a member's own photo");
  assert.equal(LIKENESS_CUT, 0.59);
  const take = src("../app/lib/take.server.ts");
  const fn = take.slice(take.indexOf("export async function drawClothed("), take.indexOf("/** THE LOOK FOR A FIGURE PASTED IN"));
  assert.equal(fn.split("stockLikeness(").length - 1, 2, "the first draw, and the one redraw");
  assert.equal(fn.slice(0, fn.indexOf("} else if (look.marks || look.entrance)")).split("await drawPicture(").length - 1, 3, "drawn at most three times — the third for a pose alone");
  // (nobody cast: the place look's one redraw — 2026-12-13, "Behind the Cake" — the other branch, never both)
  assert.equal(fn.slice(fn.indexOf("} else if (look.marks || look.entrance)")).split("await drawPicture(").length - 1, 2, "the redraw, and a third for the way in alone");
  assert.ok(fn.includes("if (!unlike || (d2 !== null && (d2 <= (dist as number) || (forLight && d2 - (dist as number) <= LIGHT_OVER_LIKENESS)))) { check.first = drawn; drawn = again; check.kept = \"again\"; keptLit = null; }"), "the closer face — or, redrawn for its light, one not much further (glimpse-line-1213)");
  const lk = src("../app/lib/footage-likeness.server.ts");
  assert.ok(lk.includes('FACEMATCH_VERSION = "adf1446079e66b6f800017f63b53e49bfa581ab6df761fb3f52a6f94da68ba17"') && lk.includes('recognition_model: "Facenet512"') && lk.includes('path.join(process.cwd(), "public"'));
  // recorded for the admin: meta.castCheck on every camera
  assert.ok(take.includes("...(castCheck.length ? { castCheck } : {}),") && src("../app/lib/house-take.server.ts").includes("...(m.castCheck?.length ? { castCheck: m.castCheck } : {}),") && src("../app/lib/footage-film.server.ts").includes("...((): { castCheck?: CastCheck[] } => { const all = [...castChecks, ...made.flatMap((x) => (x.m.castCheck || []).map((c) => ({ ...c, what: `moment ${x.i + 1}: ${c.what}` })))]; return all.length ? { castCheck: all } : {}; })(),"));
});

test("TYPED WORDS BEAT A CARD KEY: no card key rides with their own words; a writer that fails them fails the job", () => {
  const mine = footageJob({ scare: "overbed", own: "My TEST roommate stands in the hall at 3am and stares", camera: "house" });
  assert.ok(mine.ok && !("takeFrom" in mine.payload) && !("takeIdea" in mine.payload));
  const take = src("../app/lib/take.server.ts"), house = src("../app/lib/house-take.server.ts"), q = src("../app/lib/job-queue.server.ts");
  assert.ok(take.includes("const ready = cast || typed ? undefined : takeIdea(opts.ideaKey);") && take.includes("if (!written && typed && !from) throw new Error("));
  assert.ok(house.includes("const ready = cast || typed ? undefined : houseScare(o.scareKey);") && house.includes("if (!written && typed && !from) throw new Error("));
  assert.ok(take.includes("for (let ask = 0; ask < (typed ? 2 : 1) && !written; ask++) try {") && house.includes("for (let ask = 0; ask < (typed ? 2 : 1) && !written; ask++) try {"), "asked twice");
  assert.ok(q.includes('from: ck("takeFrom") || (ck("takeOwn") ? undefined : ck("takeIdea")),'));
});

test("ONE FIELD for who was cast, on every camera: meta.take.cast { id, name }", () => {
  for (const f of ["../app/lib/take.server.ts", "../app/lib/house-take.server.ts", "../app/lib/footage-film.server.ts"]) assert.ok(/castRecord\(/.test(src(f)), f);
  assert.ok(src("../app/lib/archive-stars.ts").includes("m.take.cast"));
});
