/* THE BOARD'S SEEDS — the wiring (film-dialogue.server.ts, job-queue.server.ts, job-lanes.ts, art-throttle.server.ts, the
 * schema). A test cannot run it (it draws with paid models — the owner, 2026-12-02: the proof is the next film made through
 * the app), so it is pinned to its source: the seed job runs the film's OWN steps up to each place's picture and stops; the
 * film takes the seeds when it starts, before its options are built; a seed that no longer fits is dropped in one
 * checkpoint and drawn again; and with FILM_BOARD_SEEDS=off — or for any film not made from a board — every line a film
 * runs is the line it ran before. The pure half: tests/film-seeds.test.ts. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { SPEAKER_LABEL } from "../app/lib/film-seeds.ts";

const read = (p: string) => fs.readFileSync(new URL(`../${p}`, import.meta.url), "utf8").replace(/\r\n/g, "\n");
const eng = read("app/lib/film-dialogue.server.ts");
const q = read("app/lib/job-queue.server.ts");
const film = eng.slice(eng.indexOf("export async function generateTestMovie("));
const loop = film.indexOf("for (let i = clips.length; i < treatment.scenes.length; i++) {");
const placeForAt = film.indexOf("const placeFor = async (i: number)");
const seedPass = film.indexOf("if (opts.seedsOnly) {\n    if (!isTwoHander) {");

test("one rule for a place, one parser for a speaker: the board and the film key a seed alike", () => {
  assert.ok(eng.includes("const whereAt: string[] = enginePlaceWheres(scenesArr, opts.topic);"));
  assert.ok(eng.includes("const locKeyAt = (i: number) => placeKeyOf(whereAt[i]);"));
  assert.ok(!eng.includes(".trim().slice(0, 60) || \"loc\""), "no second copy of the rule left in the engine");
  // the engine's speaker labels and the print's are the same expression
  assert.ok(eng.includes(`const re = /${SPEAKER_LABEL.source}/${SPEAKER_LABEL.flags};`), "splitExchange and film-seeds.ts → speakersIn read labels alike");
});

test("placeFor: the lines that drew each place's picture, moved whole; the film and the seed job both run them", () => {
  assert.ok(placeForAt > 0 && placeForAt < seedPass && seedPass < loop, "defined, then the seed pass, then the shots");
  const pf = film.slice(placeForAt, seedPass);
  // the moved lines, word for word (each also pinned where it was first written — acted-sighting, acted-staging, upright…)
  for (const line of [
    "const tr = transitionAt(i);",
    "const lastReveal = staged && (horror || endsOnFigure) && i > 0 && i === treatment.scenes.length - 1 && !!eventAt(i);",
    "const thingHere = !masters[locKeyAt(i)]?.url && thingInMaster(i, lastReveal);",
    "const masterAt = masterSceneAt(i);",
    "uprightNow = castHasCreature ? \"\" : uprightNote(masterWords,",
    "postureGate = postureOn && !castHasCreature && !storyIsLow(whereAt[i],",
    "placeAlsoNow = beatsOn && !masters[locKeyAt(i)]?.url && masterAt >= 0",
    "const master = await masterFor(locKeyAt(i), whereAt[i], i === 0 ? abs(approvedFrames[0]) : undefined, (lastReveal && tr === \"location\") || masterAt < 0 ? undefined : withLooks(masterWords), thingHere);",
    "if (thingHere && master?.url && !firstShown) firstShown = { url: master.url, words: scene.visual || \"\" };",
    "return { tr, lastReveal, master, print };",
  ]) assert.ok(pf.includes(line), line);
  // it returns what the rest of the shot reads (critique 17), and the loop takes it from there
  assert.ok(film.slice(loop).includes("const { tr, lastReveal, master } = await placeFor(i);"));
  assert.equal(film.slice(loop).split("await masterFor(").length - 1, 0, "the shot loop draws no place itself any more");
  assert.equal(film.split("await masterFor(").length - 1, 1, "ONE call of masterFor: in placeFor");
  // the seed pass: every place, in the film's order, one after another, through placeFor — and nothing after it
  // (RAISED ON PURPOSE — the shot gate, 2026-12-05, the twelfth film "The Pillow's Secret": the gate is built once a film, between
  //  the seed pass and the shot loop — a seed job returns before it and never builds one. So the seed pass ends at the gate's G0
  //  anchor now; it was film.slice(seedPass, loop).)
  const g0 = film.indexOf("  // THE SHOT GATE · G0 — ONE GATE A FILM");
  const passReturns = film.indexOf("await ckpt({ seedsAt: undefined });\n    return \"\";\n  }", seedPass);
  assert.ok(passReturns > seedPass && g0 > passReturns && g0 < loop, "the gate comes after the seed pass's return and before the shots");
  const pass = film.slice(seedPass, g0);
  assert.ok(pass.includes("for (const k of locOrder) {"));
  assert.ok(pass.includes("const i = locFirst.get(k) ?? 0;"));
  assert.ok(pass.includes("if (pairMode) [spkA, spkB] = pairAt(i)!;"), "a film of four: each place's own two, as the shot loop sets them");
  assert.ok(pass.includes(": await placeFor(i);") && pass.includes("const shot = had ? null : await boardShotOf(i, k, locOrder[0]);"));
  assert.ok(pass.includes("if (only && !only.has(k)) continue;"), "a redraw draws only its own places (critique 6)");
  assert.ok(pass.includes("if (await seedsStopped()) break;"), "told to stop: before the next place");
  assert.ok(pass.includes("await ckpt({ ckSeedPrints: JSON.stringify(boardPrints), ckSeedDrawn: JSON.stringify(drew) });"), "each place kept the moment it lands, with its print; what it DREW counted (critique 5b)");
  assert.ok(pass.trimEnd().endsWith("return \"\";\n  }"), "then it ends: no clip, no voice, no piece");
  assert.ok(!pass.includes("dialogueClip(") && !pass.includes("db.asset.create"));
});

test("the seed job runs only what a place's picture needs: no script written, no group shot, no voice training — and it stops when told", () => {
  assert.ok(film.includes("if (opts.seedsOnly && !resume.ckTreatment && !opts.treatment?.scenes?.length) { await ckpt({ seedsNone: \"no-script\" }); return \"\"; }"));
  assert.ok(film.indexOf("if (opts.seedsOnly && !resume.ckTreatment") < film.indexOf("else treatment = await previewFilmTreatment("), "never the writer");
  assert.ok(film.includes("if (!castRefAbs && castBible && !opts.seedsOnly) {"));
  assert.ok(film.includes("if (!opts.seedsOnly) for (let i = 0; i < treatment.scenes.length; i++) { const v = clipVoiceAt(i); if (v) void voiceModelFor(v); }"));
  // a film that is not two to a place: stopped before anything more is read or drawn
  const notTwo = film.indexOf("if (opts.seedsOnly && !isTwoHander) {");
  assert.ok(notTwo > film.indexOf("pairMode = true;"), "once it is known whether it is two to a place (a film of four may be)");
  assert.ok(notTwo < film.indexOf("if (sightOn) {"), "before the figure's portrait");
  // told to stop — at the start, before the anime drawings, before the figure's portrait, before each place (critique 5a)
  assert.ok(film.split("await seedsStopped()").length - 1 >= 4);
  assert.ok(film.includes("await ckpt({ ckTreatment: JSON.stringify(treatment) });\n  // (a seed job stopped before it began draws nothing"));
  assert.ok(film.includes("if (drawn && (await seedsStopped())) return \"\";\n  if (drawn) {"));
  assert.ok(film.includes("if (!kept && (await seedsStopped())) return \"\";\n        for (const model of kept ? [] : STORY_LADDER) {"));
  assert.ok(film.includes("if (!opts.seedsOnly || !jobId) return false;"), "a film never asks");
});

test("a film made from a board: a seed that no longer fits is dropped in ONE checkpoint, before its place is drawn (critique 3, 9)", () => {
  const pf = film.slice(placeForAt, seedPass);
  const check = pf.indexOf("if (print && !opts.seedsOnly && boardPrints[placeKey]) {");
  assert.ok(check > 0 && check < pf.indexOf("await masterFor("), "inside placeFor, just before the picture");
  assert.ok(pf.includes("const print = fromBoard && firstHere ? seedPrintAt(i, placeKey, lastReveal, tr) : null;"), "at the place's first shot only");
  assert.ok(pf.includes("if (!pic || was.words !== print.words || was.drawn !== print.drawn) {"), "its words AND what it is drawn as");
  assert.ok(pf.includes("if (pic) { delete masters[placeKey]; delete soloMasters[placeKey]; }"));
  assert.ok(pf.includes("await ckpt({ ckMasters: JSON.stringify(masters), ckSoloMasters: JSON.stringify(soloMasters), ckSeedPrints: JSON.stringify(boardPrints) });"), "picture, one-person picture and print together: a restart never brings it back");
  // what it is drawn AS: the decisions of the whole film (critique 9)
  const at = film.slice(film.indexOf("const seedPrintAt = (i: number"), placeForAt);
  for (const s of ["words: placePrint(scenesArr, k, { topic: opts.topic, solo }),", "solo: solo ? soloBy[k] : null,", "pair: [spkA, spkB],", "first: locOrder[0] === k,", "reveal: lastReveal && tr === \"location\",", "room: (i === 0 && !!approvedFrames[0]) || !!roomFor(k),", "scene: at < 0 ? \"\" : scenesArr[at]?.visual || \"\","]) assert.ok(at.includes(s), s);
  // the thing's fallback picture: a seed that showed it is the picture that first showed it (critique 2)
  assert.ok(pf.includes("if (fromBoard && !thingHere && firstHere && master?.url && !firstShown && thingInMaster(i, lastReveal)) firstShown = { url: master.url, words: scene.visual || \"\" };"));
  // the prints the film checks against: what the worker handed over
  assert.ok(film.includes("const boardPrints: Record<string, SeedPrint> = fromBoard ? seedPrintsOf(resume.ckSeedPrints) : {};"));
  // (the review of 2026-12-02: a dropped seed's place is DEALT AGAIN from its words as they are now — its staging was dealt
  //  from the seed's picture — its neighbours as they were; inside the drop, before the checkpoint and the redraw below)
  const drop = pf.slice(pf.indexOf("if (!pic || was.words !== print.words || was.drawn !== print.drawn) {"), pf.indexOf("await masterFor("));
  const redeal = drop.indexOf("if (pic && stagingAt.size) {");
  assert.ok(redeal > drop.indexOf("if (pic) { delete masters[placeKey]; delete soloMasters[placeKey]; }") && redeal < drop.indexOf("await ckpt({ ckMasters: JSON.stringify(masters)"), "after the picture goes, before the checkpoint");
  assert.ok(drop.includes("...(m === n ? (approvedFrames[f] ? { has: null } : {}) : { has: stagingAt.get(k) ?? null })"), "this place dealt from its words; every other place keeps what it has");
  assert.ok(drop.includes("{ aspect, upright: postureOn })[n] ?? null;"), "nobody sits on nothing — as the first deal");
  assert.ok(drop.includes("stagingAt.set(placeKey, drawn && d === \"levels\" ? \"depth\" : d);"), "a drawn film is never dealt two levels — as the first deal");
  assert.ok(drop.includes("} catch { /* the staging it was dealt */ }"), "a film is never lost to it");
});

test("a seed job told to stop leaves the place at its NEXT TRY — never drawn twice, never in a film (the review of 2026-12-02)", () => {
  const master = film.slice(film.indexOf("const masterFor = async (locKey: string"), film.indexOf("const soloMasterFor = async ("));
  const loop = master.indexOf("for (let attempt = 0; attempt < (drawn ? 4 : 3); attempt++) {");
  assert.ok(loop > 0 && master.slice(loop, loop + 600).includes("if (opts.seedsOnly && attempt > 0 && (await seedsStopped())) return undefined;"), "masterFor's tries");
  assert.ok(master.includes("if (solo) return solo;\n      // (…a seed job that left it because it was told to stop does not go on to draw the two there instead)\n      if (opts.seedsOnly && (await seedsStopped())) return undefined;"), "a stopped one-person place is not drawn with the two instead");
  const solo = film.slice(film.indexOf("const soloMasterFor = async ("));
  const sloop = solo.indexOf("for (let attempt = 0; attempt < 2; attempt++) {");
  assert.ok(sloop > 0 && solo.slice(sloop, sloop + 300).includes("if (opts.seedsOnly && attempt > 0 && (await seedsStopped())) return undefined;"), "soloMasterFor's tries");
  // every new stop check asks `opts.seedsOnly` first: a film never reads its row for it
  for (const at of [...film.matchAll(/await seedsStopped\(\)/g)].map((m) => m.index!)) {
    const line = film.slice(film.lastIndexOf("\n", at), at);
    assert.ok(/opts\.seedsOnly|drawn && \($|!kept && \($|if \($/.test(line), line);
  }
  assert.ok(film.includes("if (!opts.seedsOnly || !jobId) return false;"), "and seedsStopped itself answers no in a film, reading nothing");
});

test("the faces the story invented travel with the seeds — as /renders addresses, read from what the worker hands over (critique 1, 20)", () => {
  assert.ok(film.includes("if (opts.seedsOnly && Object.keys(firstFaces).length) await ckpt({ ckFirstFaces: JSON.stringify(Object.fromEntries(Object.entries(firstFaces).map(([k, v]) => [k, base && v.startsWith(base) ? v.slice(base.length) : v]))) });"));
  const load = film.slice(film.indexOf("if (fromBoard && resume.ckFirstFaces) {"));
  assert.ok(load.startsWith("if (fromBoard && resume.ckFirstFaces) {"));
  assert.ok(load.slice(0, 600).includes("OWN_RENDER.test(v) && fs.existsSync(path.join(RENDERS(), path.basename(v)))"), "ours, and still on disk");
  assert.ok(film.indexOf("if (fromBoard && resume.ckFirstFaces) {") < film.indexOf("const keptOnJob = async"), "never through keptOnJob — not there yet at that line");
  // …and cut from the board's first place when they did not come
  assert.ok(film.includes("} else if (fromBoard && masters[locKeyAt(0)]?.url) {"));
});

test("a seed drawn again never takes after a LATER place (critique 18) — and a film not from a board looks where it always looked", () => {
  assert.ok(film.includes("const placesBefore = (locKey: string): string[] => (fromBoard ? locOrder.slice(0, Math.max(0, locOrder.indexOf(locKey))) : locOrder.filter((k) => k !== locKey));"));
  assert.ok(film.includes("const firstPlace = hairSaid ? placesBefore(locKey).map((k) => masters[k]).find((m) => !!m?.url) : undefined;"));
  // (UPDATED 2026-12-02, round 9: …nor a place kept with faces too small to recognise — `small`, set only with
  //  ACTED_ANCHOR_FACES (tests/acted-anchor-faces.test.ts); it was `… === pairKeys)`)
  assert.ok(film.includes("? placesBefore(locKey).map((k) => masters[k]).find((m) => !!m?.url && !m.strangers && [m.a, m.b].sort().join(\"|\") === pairKeys && !m.small)"));
  assert.ok(film.includes("const before = [...(fromBoard ? placesBefore(locKey) : locOrder)].reverse().map((k) => masters[k]).find((m) => !!m?.url);"));
});

test("FILM_BOARD_SEEDS=off, or a film not made from a board: every new line is behind `fromBoard` or `seedsOnly` — the film is made as before", () => {
  // what turns it on: a seed job with the switch on, or a film that took a board's seeds (its prints ride in its row)
  assert.ok(film.includes("const fromBoard = (!!opts.seedsOnly && filmBoardSeedsOn()) || !!resume.ckSeedPrints;"));
  // each new step, and its gate
  for (const gated of [
    "const print = fromBoard && firstHere ?",
    "if (print && !opts.seedsOnly && boardPrints[placeKey]) {",
    "if (fromBoard && !thingHere && firstHere && master?.url",
    "} else if (fromBoard && masters[locKeyAt(0)]?.url) {",
    "if (fromBoard && resume.ckFirstFaces) {",
    "if (opts.seedsOnly && Object.keys(firstFaces).length) await ckpt({ ckFirstFaces:",
    "if (opts.seedsOnly && !isTwoHander) {",
    "if (opts.seedsOnly && !resume.ckTreatment",
    "if (!castRefAbs && castBible && !opts.seedsOnly) {",
    "if (!opts.seedsOnly) for (let i = 0; i < treatment.scenes.length; i++)",
    "if (opts.seedsOnly) {\n    if (!isTwoHander) {",
  ]) assert.ok(film.includes(gated), gated);
  // every use of the board's prints sits in placeFor's gated check or the seed pass — nowhere in the shots
  let at = film.indexOf("boardPrints[");
  assert.ok(at > 0);
  for (; at >= 0; at = film.indexOf("boardPrints[", at + 1)) assert.ok(at > placeForAt && at < loop, `boardPrints[ at ${at}`);
  // the worker copies nothing unless the switch is on, the film is acted, it names a board, and has not taken it yet
  const branch = q.slice(q.indexOf("} else if (ft === \"testprocess\" || isDialogueFilm) {"), q.indexOf("} else if ((payload.filmTemplate as string | undefined) === \"avatardialogue\") {"));
  assert.ok(branch.includes("if (ft !== \"testprocess\" && seedsAllowedFor(ftLookup(ft), payload.filmMode) && typeof payload.seedsFrom === \"string\" && payload.seedsFrom && !payload.seedsTaken && filmBoardSeedsOn() && typeof payload.__jobId === \"string\") {"));
  // …and the options are the very lines they were (two keys added that are absent from every such film)
  const opts = q.slice(q.indexOf("async function testMovieOpts("), q.indexOf("/* THE BOARD'S SEEDS (film-seeds.ts — FILM_BOARD_SEEDS): an acted film's real opening picture"));
  for (const s of ["ckMasters: payload.ckMasters as string | undefined,", "ckCastLooks: payload.ckCastLooks as string | undefined,", "ckSeedPrints: payload.ckSeedPrints as string | undefined,", "ckFirstFaces: payload.ckFirstFaces as string | undefined,", "outfits: typeof payload.filmOutfitMode === \"string\" ? payload.filmOutfitMode : undefined,", "series: (await import(\"./film-series\")).seriesFromPayload(payload.filmSeries),"]) assert.ok(opts.includes(s), s);
});

test("the worker: a film takes its board's seeds when it STARTS, into its own payload before its options are built (critique 1, 8, 19)", () => {
  const branch = q.slice(q.indexOf("} else if (ft === \"testprocess\" || isDialogueFilm) {"), q.indexOf("} else if ((payload.filmTemplate as string | undefined) === \"avatardialogue\") {"));
  // (UPDATED 2026-12-02, round 9 — 3b: the places the member turned down past their redraws ride along, parsed — seedsSkipOf;
  //  it was `…filmPrint: typeof payload.boardPrint === "string" ? payload.boardPrint : "" }));`)
  const take = branch.indexOf("Object.assign(payload, await takeBoardSeeds({ jobId: payload.__jobId, shopId, from: payload.seedsFrom, filmPrint: typeof payload.boardPrint === \"string\" ? payload.boardPrint : \"\", skip: seedsSkipOf(payload.seedsSkip) }));");
  const opts = branch.indexOf("filmAssetId = await generateTestMovie(await testMovieOpts(shopId, payload));");
  assert.ok(take > 0 && opts > take, "copied, THEN the options are built from the payload");
  assert.equal(q.split("takeBoardSeeds({").length - 1, 1, "only the acted film's branch (never a told, sung or lip-synced one)");
  const tb = q.slice(q.indexOf("async function takeBoardSeeds("), q.indexOf("export type SeedsRefusal"));
  // (UPDATED 2026-12-02, the review: stopped, and a place in flight waited for ONLY when the board could be taken — its print
  //  and build looked at first; it was `…, true)` — the film held the lane three minutes for a board it then refused)
  assert.ok(tb.includes("const peek = await db.job.findFirst({ where: { id: o.from, shopId: o.shopId, ...SEED_ROW }, select: { payload: true } });"), "looked at first — this shop's own seed job");
  assert.ok(tb.includes("fits = !!o.filmPrint && p.filmPrint === o.filmPrint && p.seedBuild === seedBuild();"));
  assert.ok(tb.includes("const seed = await stopSeedJob(o.from, o.shopId, \"the film started\", fits);"), "stopped; a place in flight waited for only when it could be taken");
  assert.ok(tb.indexOf("const peek =") < tb.indexOf("const seed = await stopSeedJob("));
  assert.ok(tb.includes("seedsToTake(seed.payload, { filmPrint: o.filmPrint, build: seedBuild(), onDisk: renderHere })"), "this film's inputs, this deploy, our own files on disk");
  assert.ok(tb.includes("await checkpointJob(o.jobId, taken);"), "into the film's row — a restart keeps them, seedsTaken: never twice");
  const stop = q.slice(q.indexOf("async function stopSeedJob("), q.indexOf("async function takeBoardSeeds("));
  // (UPDATED 2026-12-02: the row's updatedAt is read too — a job is waited for only while it is alive)
  assert.ok(stop.includes("db.job.findFirst({ where: { id, shopId, ...SEED_ROW }, select: { payload: true, status: true, updatedAt: true } })"), "this shop's own seed job — never another's (critique 7)");
  assert.ok(stop.includes("await db.job.updateMany({ where: { id, payload: row.payload }, data: { payload: JSON.stringify({ ...p, seedsStop: true, seedsStopBy: why }) } });"), "pinned to what was read");
  // (UPDATED 2026-12-02: waited for only while ALIVE and drawing a PLACE — it was `row.status === "IN_PROGRESS" && Date.now() < until`)
  assert.ok(stop.includes("while (wait && row && drawingAPlace(row) && Date.now() < until) {"));
  assert.ok(stop.includes("r.status === \"IN_PROGRESS\" && Date.now() - new Date(r.updatedAt ?? 0).getTime() < SEED_ALIVE_MS && /\"seedsAt\":\"[^\"]/.test(r.payload);"), "a dead row, or one with no place in flight, holds nothing");
  assert.ok(q.includes("const SEED_ALIVE_MS = 90_000;"), "past one beat (job-beat.ts: once a minute)");
  // (a job that has not started is ended only when it IS this shop's seed job — never a job of another kind by that id)
  assert.ok(stop.includes("if (row) await db.job.updateMany({ where: { id, shopId, ...SEED_ROW, status: \"PENDING\" }, data: { status: \"COMPLETED\", processedAt: new Date() } })"));
  assert.ok(!/updateMany\(\{ where: \{ id, shopId, status: "PENDING" \}/.test(stop));
  assert.ok(q.includes("const SEED_WAIT_MS = 3 * 60_000;"));
  assert.ok(q.includes("const SEED_ROW = { type: SEED_JOB } as unknown as Prisma.JobWhereInput;"));
});

test("a redraw still WAITING when the film starts: the film takes the places the board showed — its base's, all but the redraw's own (the review of 2026-12-02)", () => {
  const tb = q.slice(q.indexOf("async function takeBoardSeeds("), q.indexOf("export type SeedsRefusal"));
  const fall = tb.slice(tb.indexOf("if (!patch && seed) {"));
  assert.ok(fall.length > 0 && tb.indexOf("if (!patch && seed) {") > tb.indexOf("let patch = seed ? seedsToTake("), "only when the redraw's own row gave nothing");
  assert.ok(fall.includes("if (typeof sp.seedsBase === \"string\" && sp.seedsBase && !sp.seedsCopied) {"), "a redraw that never copied");
  assert.ok(fall.includes("const base = await stopSeedJob(sp.seedsBase, o.shopId, \"the film started\", false);"), "its base, by THIS shop's id — never waited for");
  assert.ok(fall.includes("patch = base ? seedsToTake(base.payload, { filmPrint: o.filmPrint, build: seedBuild(), onDisk: renderHere, except: seedList(sp.redraw) }) : null;"), "the film's own print and this deploy; never the redraw's own places");
});

test("the seed job: its own steps, the film's own options; a redraw copies its board when it starts and draws only its places (critique 6)", () => {
  assert.ok(q.includes("case \"DRAW_FILM_SEEDS\": {\n      // AN ACTED FILM'S BOARD (film-seeds.ts)"));
  const job = q.slice(q.indexOf("async function drawFilmSeeds("), q.indexOf("async function runJob("));
  assert.ok(job.includes("if (!filmBoardSeedsOn()) { await checkpointJob(jobId, { seedsNone: \"switch-off\" }); return; }"));
  assert.ok(job.includes("if (payload.seedsStop) {"), "a board superseded before it began draws nothing");
  // (the review of 2026-12-02: a board asked for on another build — through a deploy, a restart, a picture switch — draws nothing)
  assert.ok(job.includes("if (payload.seedBuild !== seedBuild()) {\n    await checkpointJob(jobId, { seedsStop: true, seedsStopBy: \"a new deploy\" });"));
  assert.ok(job.indexOf("if (payload.seedBuild !== seedBuild()) {") < job.indexOf("const base = await stopSeedJob(payload.seedsBase"), "before a redraw copies anything");
  assert.ok(job.indexOf("if (payload.seedBuild !== seedBuild()) {") < job.indexOf("await generateTestMovie("));
  assert.ok(job.includes("if (!seedsAllowedFor(filmTemplate("), "an acted film only (critique 4)");
  assert.ok(job.includes("assertCapability(shop.activePlan as Parameters<typeof assertCapability>[0], \"creatorvideo\");"), "the plan a film needs");
  assert.ok(job.includes("const base = await stopSeedJob(payload.seedsBase, shopId, \"a redraw of it began\", true);"));
  assert.ok(job.includes("except: redraw })"));
  assert.ok(job.includes("await generateTestMovie({ ...(await testMovieOpts(shopId, payload)), seedsOnly: true, ...(redraw.length ? { seedsRedraw: redraw } : {}) });"), "the film's own options — the same lines");
  assert.equal(q.split("await testMovieOpts(shopId, payload)").length - 1, 2, "ONE builder: the film and its board");
});

test("asking for a board: this shop's base, the allowance, a newer board stops the old ones, never the film cap (critique 5, 7, 22)", () => {
  // (UPDATED 2026-12-02, the review: the body is queueFilmSeedsNow, run one ask at a time per shop by queueFilmSeeds — it
  //  was sliced from "export async function queueFilmSeeds(")
  const ask = q.slice(q.indexOf("async function queueFilmSeedsNow("), q.indexOf("export async function filmSeedsState("));
  assert.ok(ask.length > 0 && q.indexOf("async function queueFilmSeedsNow(") > 0);
  assert.ok(ask.includes("if (!filmBoardSeedsOn()) return { refused: \"switch-off\" };"));
  assert.ok(ask.includes("const base = await db.job.findFirst({ where: { id: o.seedsBase, shopId: o.shopId, ...SEED_ROW }, select: { id: true, payload: true } });"));
  assert.ok(ask.includes("for (const j of live) await stopSeedJob(j.id, o.shopId, \"a newer board\", false);"));
  assert.ok(ask.includes("const left = seedPlacesLeft(rows, !!o.admin);") && ask.includes("if (want > left) return { refused: \"budget\", left };"));
  // (UPDATED 2026-12-02: only the TAPPED place's limit refuses the ask; any other place at its limit is left out of it —
  //  it was `if (redraw.some((k) => redrawsUsed(chain, root, k) >= SEED_REDRAWS_A_PLACE)) return { refused: "redraws", left };`)
  assert.ok(ask.includes("const capped = new Set(redraw.filter((k) => redrawsUsed(chain, root, k) >= SEED_REDRAWS_A_PLACE));"));
  assert.ok(ask.includes("if (capped.has(redraw[0])) return { refused: \"redraws\", left };"));
  assert.ok(ask.includes("redraw = redraw.filter((k) => !capped.has(k));"));
  assert.ok(ask.indexOf("redraw = redraw.filter((k) => !capped.has(k));") < ask.indexOf("const want = redraw.length || keys.length;"), "the allowance counts the places it will draw");
  assert.ok(ask.indexOf("const want = redraw.length || keys.length;") < ask.indexOf("if (want > left) return { refused: \"budget\", left };"));
  assert.ok(ask.includes("createdAt: { gte: since }, payload: { contains: `\"seedsRoot\":${JSON.stringify(root)}` }"), "the chain read is a day's, as the allowance is");
  // (the review of 2026-12-02: boards ASKED for in a day — read before an earlier board is stopped)
  assert.ok(ask.includes("if (!o.admin && (await db.job.count({ where: { shopId: o.shopId, ...SEED_ROW, createdAt: { gte: since } } })) >= SEED_JOBS_A_DAY) return { refused: \"budget\", left: 0 };"));
  assert.ok(ask.indexOf("SEED_JOBS_A_DAY) return") < ask.indexOf("for (const j of live) await stopSeedJob("));
  // (…and ONE ASK AT A TIME PER SHOP: the allowance is never read by two asks at once)
  const wrap = q.slice(q.indexOf("export function queueFilmSeeds("), q.indexOf("async function queueFilmSeedsNow("));
  assert.ok(wrap.includes("const run = (seedAsks.get(o.shopId) ?? Promise.resolve()).then(() => queueFilmSeedsNow(o));"));
  assert.ok(wrap.includes("seedAsks.set(o.shopId, done);") && wrap.includes("if (seedAsks.get(o.shopId) === done) seedAsks.delete(o.shopId);"), "the chain holds nothing once it is done");
  assert.equal(q.split("queueFilmSeedsNow(").length - 1, 2, "called only through the chain");
  assert.ok(ask.includes("const keys = placeOrder(placeKeys(scenes as SeedScene[],"), "the places are counted off the script, never a number the page sends");
  assert.ok(ask.includes("const film = Object.fromEntries(Object.entries(o.film).filter(([k]) => SEED_FILM_FIELDS.includes(k)));"));
  assert.ok(!ask.includes("FILM_FREE_DAILY_CAP"));
  const fields = q.slice(q.indexOf("const SEED_FILM_FIELDS"), q.indexOf("\n", q.indexOf("const SEED_FILM_FIELDS")));
  for (const k of ["prePaid", "chargedTokens", "questlineId", "ckMasters", "__jobId"]) assert.ok(!fields.includes(`"${k}"`), `${k} never rides into a board`);
  const state = q.slice(q.indexOf("export async function filmSeedsState("), q.indexOf("async function drawFilmSeeds("));
  assert.ok(state.includes("const row = await db.job.findFirst({ where: { id: jobId, shopId, ...SEED_ROW }, select: { id: true, status: true, payload: true } });"), "a member is never shown another's pictures");
  assert.ok(q.includes("export async function ownSeedJob(shopId: string, id: string | null | undefined): Promise<boolean> {"));
});

test("its own lane, the app's art waits for it, the database knows the kind", () => {
  const lanes = read("app/lib/job-lanes.ts");
  assert.ok(lanes.includes("export const SEED_TYPES: readonly string[] = [\"DRAW_FILM_SEEDS\"];"));
  assert.ok(q.includes('seeds: slotsOf("seeds") };') && q.includes("desk: new Map(), seeds: new Map() };") && q.includes('seeds: held("seeds")'));
  assert.ok(!lanes.slice(lanes.indexOf("export const PICTURE_TYPES"), lanes.indexOf("\n", lanes.indexOf("export const PICTURE_TYPES"))).includes("DRAW_FILM_SEEDS"), "never in the picture lane (critique 5d)");
  assert.ok(read("app/lib/art-throttle.server.ts").includes("\"FORGE_COMPANION\", \"DRAW_FILM_SEEDS\"]"), "critique 21");
  const schema = read("prisma/schema.prisma");
  const en = schema.slice(schema.indexOf("enum JobType {"), schema.indexOf("}", schema.indexOf("enum JobType {")));
  assert.ok(en.includes("\n  DRAW_FILM_SEEDS\n"));
});
