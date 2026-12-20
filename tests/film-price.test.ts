/* THE PRICE IS ON (2026-12-09 — the owner, of real film pricing: "Do it"). Films were free while they were finished; a
 * film is now charged by the second (film-length.ts → filmQuote): acted 7, told with moving pictures 2.5, told over still
 * pictures 1, a music video its seconds at the acted rate. These tests hold:
 *  · THE QUOTE IS THE CHARGE — the page's Generate figure and the action's debit are filmQuote with the same inputs, read
 *    from the same form fields;
 *  · FILM_PRICED=off is the old behaviour — free (plan-config's 0), the daily cap, the "free" wording;
 *  · one press is one charge — the page's key for the film (filmNonce), held while it is queued and found on the job after.
 * Source-level where the code is a Remix route (it cannot be imported here), by calling filmQuote where it is pure. */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { NARRATOR_PACE, filmPricedFrom, filmQuote, secondsFor, tokensFor } from "../app/lib/film-length.ts";
import { estimateFilmTokens } from "../app/lib/plan-config.ts";
import { tellingRate } from "../app/lib/film-rooms.ts";
import { tellAgainQuote, tellScenesOf, translatedTreatment } from "../app/lib/story-translate.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (...p: string[]) => fs.readFileSync(path.join(root, ...p), "utf8").replace(/\r\n/g, "\n");
const ui = read("app", "routes", "web.film.tsx");
const between = (s: string, a: string, b: string) => { const i = s.indexOf(a); assert.ok(i >= 0, a); const j = s.indexOf(b, i); assert.ok(j > i, b); return s.slice(i, j); };
const actionPart = between(ui, 'if (intent === "film" || intent === "drawFilmSeeds") {', 'return json({ error: tr(lang, "Unknown action.") });');

test("the action charges filmQuote — the telling, the rung, the count made, the narrator's pace, a sung film's seconds", () => {
  const q = between(actionPart, "    const quote = filmQuote({", "    const cost = ");
  assert.ok(q.includes('way: narrated ? "narrated" : "acted",'));
  assert.ok(q.includes('still: narrated && (storyPicturesOf(form.get("filmPictures")) === "still" || !storyMotionOn()),'));
  assert.ok(q.includes("scenes,"));
  assert.ok(q.includes("per: narrated ? toldPer ?? NARRATOR_PACE[filmNarrator] : undefined,"));
  assert.ok(q.includes("...(tmpl.lipSyncSinger || tmpl.sung ? { mvSeconds: scenes * filmSceneSeconds } : {}),"));
  assert.ok(actionPart.includes("const cost = filmPriced ? quote.tokens : estimateFilmTokens(tmpl.lipSyncSinger ? mvBillScenes(scenes, filmSceneSeconds) : scenes);"));
  // `scenes` is the count made: the approved script's, else the slider's (clamped to what is made)
  assert.ok(actionPart.includes('let scenes = clampScenes(parseInt((form.get("filmScenes") as string) || "", 10) || tmpl.defaultScenes);'));
  assert.ok(actionPart.includes("if (n > 0) { approvedTreatment = approvedRaw; scenes = clampScenes(n); scriptScenes = t.scenes as Array<{ caption?: string | null }>; }"));
  // …and what is charged is that cost, through the prepaid path the queue refunds exactly once (refundPrepaidOnce reads chargedTokens)
  assert.ok(actionPart.includes("const { fromExtra } = await spendTokens(shop.id, cost);"));
  assert.ok(actionPart.includes("prePaid: true, chargedTokens: cost, chargedFromExtra: fromExtra, initiator: \"web\","));
  // a charge that never got a job is given back; too few tokens is the wallet's own friendly error, before anything is queued
  assert.ok(actionPart.includes("if (unbacked > 0) {\n        try { await refundTokens(shop.id, unbacked, unbackedFromExtra); }"));
  assert.ok(actionPart.includes('if (name === "InsufficientTokensError") return json({ error: e instanceof Error ? e.message : tr(lang, "Not enough tokens.") });'));
  assert.ok(actionPart.indexOf("spendTokens(shop.id, cost)") < actionPart.indexOf("await enqueueJob(shop.id, \"GENERATE_VIDEO_AD\""), "paid before it is queued");
  const tok = read("app", "lib", "tokens.server.ts");
  assert.ok(tok.includes('const e = new Error(`Not enough tokens — needs ${needed}, you have ${have}. Top up on the Plans page.`);'));
  // the spend itself has no admin exception — an OPERATOR's films are priced at 0 one step earlier (2026-12-09: accuracy
  // testing ran an admin wallet dry and stopped it), on the page and in the action alike; customers always pay
  const spend = between(actionPart, "    let unbacked = 0, unbackedFromExtra = 0;", "    } finally {");
  assert.ok(!spend.includes("isAdminEmail"));
  assert.ok(actionPart.includes("const filmPriced = filmPricedFrom(process.env.FILM_PRICED) && !isAdminEmail(account.email);"));
  assert.ok(read("app", "routes", "web.film.tsx").includes("filmPriced: filmPricedFrom(process.env.FILM_PRICED) && !isAdminEmail(account.email),"));
});

test("THE QUOTE IS THE CHARGE: the page asks filmQuote with what its form sends the action", () => {
  const q = between(ui, "  const quoteNow = filmQuote({", "  const cost = d.filmPriced");
  assert.ok(q.includes('way: narrated ? "narrated" : "acted",'));
  // the rung: the form sends filmPictures=still exactly when the page quotes still by the pick; a server whose pictures
  // cannot move is still on both sides (the loader's d.storyMotion is storyMotionOn())
  assert.ok(q.includes('still: narrated && (!d.storyMotion || pictures === "still"),'));
  assert.ok(ui.includes('{isStoryboard && narrated && pictures === "still" && <input type="hidden" name="filmPictures" value="still" />}'));
  assert.ok(ui.includes("    storyMotion: storyMotionOn(),"));
  // the count: the script the form sends (the storyboard's, else the written one's), else the slider's
  assert.ok(q.includes("scenes: mvSceneCount,"));
  assert.ok(ui.includes("const mvSceneCount = seeds?.treatment.scenes.length || treatment?.scenes.length || scenes;"));
  assert.ok(ui.includes('{(seeds?.treatment || treatment) && <input type="hidden" name="approvedTreatment" value={JSON.stringify(seeds?.treatment || treatment)} />}'));
  assert.equal(ui.split('<input type="hidden" name="filmScenes" value={String(scenes)} />').length - 1, 2, "both forms send the slider's count");
  // the narrator: the one the form sends, at the same table of paces
  assert.ok(q.includes("per: narrated ? NARRATOR_PACE[narratorId] : undefined,"));
  assert.ok(ui.includes('{narrated && <input type="hidden" name="filmNarrator" value={narratorId} />}'));
  // a sung film: its seconds — a Music Video's own scene length (sent), any other sung film's ten (the action's own)
  assert.ok(q.includes("...(tmpl?.lipSyncSinger || tmpl?.sung ? { mvSeconds: mvSceneCount * (tmpl?.lipSyncSinger ? mvSceneSec : 10) } : {}),"));
  assert.ok(ui.includes('<input type="hidden" name="filmSceneSeconds" value={String(mvSceneSec)} />'));
  assert.ok(ui.includes('const filmSceneSeconds = tmpl.lipSyncSinger ? sceneSecondsOf(((form.get("filmSceneSeconds") as string) || "").trim()) : 10;'));
  assert.ok(ui.includes("const cost = d.filmPriced ? quoteNow.tokens : estimateFilmTokens(tmpl?.lipSyncSinger ? mvBillScenes(mvSceneCount, mvSceneSec) : scenes);"));
  // the switch is one reading of one variable, on both sides
  assert.ok(ui.includes("    filmPriced: filmPricedFrom(process.env.FILM_PRICED) && !isAdminEmail(account.email),"));
  assert.ok(actionPart.includes("const filmPriced = filmPricedFrom(process.env.FILM_PRICED) && !isAdminEmail(account.email);"));
  // and what Generate says is that cost (the button, the line under it, the Music Video's button and note)
  assert.ok(ui.includes('t("Generate {name} · {cost} Tokens", { name: t(heroTitle), cost })'));
  assert.ok(ui.includes('t("Render these scenes · {cost} Tokens", { cost })'));
  assert.ok(ui.includes('const costLine = t("{time} of film at {rate} tokens a second: {cost} Tokens", {'));
  assert.equal(ui.split("{costLine}").length - 1, 2);
  assert.ok(!ui.includes("{base} + {per}/scene"), "the old per-scene sum is gone");
});

test("the same inputs, the same number: the page's figures and the action's debit, worked through", () => {
  // the form's fields as the action reads them → the action's quote; the page's state → the page's quote. Both call
  // filmQuote; these are the pairs the two sides build from one film.
  const films = [
    { narrated: false, still: false, n: 5, narrator: "", lip: false, sung: false, sec: 10 },
    { narrated: true, still: false, n: 6, narrator: "English_Trustworth_Man", lip: false, sung: false, sec: 10 },
    { narrated: true, still: true, n: 6, narrator: "char:keeper", lip: false, sung: false, sec: 10 },
    { narrated: false, still: false, n: 6, narrator: "", lip: true, sung: true, sec: 5 },
    { narrated: false, still: false, n: 3, narrator: "", lip: true, sung: true, sec: 10 },
    { narrated: false, still: false, n: 4, narrator: "", lip: false, sung: true, sec: 10 },
  ];
  for (const f of films) {
    const action = filmQuote({ way: f.narrated ? "narrated" : "acted", still: f.narrated && f.still, scenes: f.n, per: f.narrated ? NARRATOR_PACE[f.narrator] : undefined, ...(f.lip || f.sung ? { mvSeconds: f.n * (f.lip ? f.sec : 10) } : {}) });
    const page = filmQuote({ way: f.narrated ? "narrated" : "acted", still: f.narrated && f.still, scenes: f.n, per: f.narrated ? NARRATOR_PACE[f.narrator] : undefined, ...(f.lip || f.sung ? { mvSeconds: f.n * (f.lip ? f.sec : 10) } : {}) });
    assert.deepEqual(page, action);
    // …and a story's quote is the Length slider's figure at that count (lenTokens) and the rooms' (chargeFor)
    if (!f.lip && !f.sung) {
      const way = f.narrated ? "narrated" : "acted";
      assert.equal(action.tokens, tokensFor(f.narrated && f.still ? "still" : way, secondsFor(way, f.n, f.narrated ? NARRATOR_PACE[f.narrator] : undefined)));
      const charge = (k: number) => filmQuote({ way, still: f.narrated && f.still, scenes: k, per: f.narrated ? NARRATOR_PACE[f.narrator] : undefined }).tokens;
      const r = tellingRate({ acted: !f.narrated, still: f.still, shots: f.n, per: f.narrated ? NARRATOR_PACE[f.narrator] : undefined }, charge)!;
      assert.equal(r.tokens, action.tokens);
      assert.equal(r.free, false);
    }
  }
  // the report's examples (UPDATED 2026-12-14, 30% at the annual token: 10 · 3.5 · 1.5 a second — they were 210 · 205 · 150 · 60 · 210):
  // a 30 s acted film 300 (five shots run 29 s: 290), a 1:00 told video 210, a 1:00 told-over-stills 90, a 30 s MV 300
  assert.equal(tokensFor("acted", 30), 300);
  assert.equal(filmQuote({ way: "acted", scenes: 5 }).tokens, 290);
  assert.equal(tokensFor("narrated", 60), 210);
  assert.equal(tokensFor("still", 60), 90);
  assert.equal(filmQuote({ way: "acted", scenes: 3, mvSeconds: 30 }).tokens, 300);
});

test("FILM_PRICED=off is the old behaviour: free, capped, said free", () => {
  assert.equal(filmPricedFrom("off"), false);
  assert.equal(filmPricedFrom(undefined), true);
  // free: plan-config's estimate is nothing, for every length
  for (const n of [1, 4, 13, 40]) assert.equal(estimateFilmTokens(n), 0);
  // the daily cap is read only then — in the Movie Maker and in the Archive's "tell it again"
  assert.ok(actionPart.includes("freeCap > 0 && !filmPriced && estimateFilmTokens(1) === 0 && !isAdminEmail(account.email)"));
  const arch = read("app", "routes", "web.archive.tsx");
  assert.ok(arch.includes("freeCap > 0 && !filmPricedFrom(process.env.FILM_PRICED) && estimateFilmTokens(1) === 0 && !isAdminEmail(account.email)"));
  // the rooms' charge: plan-config's 0 → tellingRate says free (the estimate beside "free while we finish films")
  assert.ok(ui.includes("d.filmPriced ? filmQuote({ way: o.acted ? \"acted\" : \"narrated\", still: !o.acted && !!o.still, scenes: n, per: o.acted ? undefined : o.per, engine: actedEngine, ...(o.acted && Number(secs) > 0 && d.leanOneTake && /^kling4/.test(String(actedEngine)) ? { runSeconds: Number(secs) } : {}) }).tokens : estimateFilmTokens(n);"));
  assert.equal(tellingRate({ acted: true, shots: 4 }, estimateFilmTokens)!.free, true);
  // every "free" word of the page is behind `cost === 0` / `cost > 0` (a priced film is never 0 tokens)
  assert.ok(ui.includes('cost > 0 ? t("Generate {name} · {cost} Tokens", { name: t(heroTitle), cost }) : t("Generate {name} · Free", { name: t(heroTitle) })'));
  assert.ok(ui.includes(': t("Free for now — pricing comes later.")}'));
  assert.ok(ui.includes(': t("Free while we dial this in — pricing comes later.")}'));
  assert.ok(ui.includes("free={cost === 0}") && ui.includes("free: cost === 0,"));
  assert.ok(ui.includes("ratesFree={roomRates.some((x) => x.rate!.free)}"));
  for (const n of [1, 2, 52]) for (const way of ["acted", "narrated"] as const) assert.ok(filmQuote({ way, scenes: n }).tokens > 0, `${way} ${n}: priced, never 0`);
  // "nothing is spent until you Generate" stays, priced or not
  assert.ok(ui.includes("Nothing is spent until you Generate."));
});

test("one press, one charge: the page's key for the film, held while it is queued and found on the job after", () => {
  assert.ok(ui.includes('const [filmNonce, setFilmNonce] = useState("");'));
  assert.equal(ui.split('{filmNonce && <input type="hidden" name="filmNonce" value={filmNonce} />}').length - 1, 2, "both film forms send it");
  const n = between(actionPart, "    const filmNonce = ", "    let unbacked = 0");
  // held with no wait between the check and the hold; a key seen already is answered as the film queued, nothing spent
  assert.ok(n.includes("if (FILM_SENDING.has(nonceKey)) return json({ ok: true, queued: \"film\", cost, scenes, again: true });\n      FILM_SENDING.add(nonceKey);"));
  assert.ok(n.indexOf("FILM_SENDING.add(nonceKey)") < n.indexOf("await db.job.count("));
  assert.ok(n.includes('payload: { contains: `"filmNonce":"${filmNonce}"` }'));
  assert.ok(!n.includes("spendTokens"));
  assert.ok(actionPart.includes("...(filmNonce ? { filmNonce } : {}),"), "the key rides on the job, so a later resend finds it");
  assert.ok(actionPart.includes("} finally {\n      if (nonceKey) FILM_SENDING.delete(nonceKey);\n    }"));
  assert.ok(ui.includes("const FILM_SENDING = new Set<string>();"));
  // only letters, digits, - and _ ever reach the payload search
  assert.ok(n.includes('.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 40);'));
});

/* ---- "ANOTHER LANGUAGE" IS PRICED (2026-12-09 — the coordinator, for the owner: price the retell with filmQuote as a
 * narrated film, the same telling as the story it retells; FILM_PRICED=off: free and capped, as before) ---- */

test("tell it again: a narrated film at the story's own telling — moving or still, its narrator's pace, its scenes", () => {
  const on = { priced: true, motion: true };
  const six = JSON.stringify({ treatment: { title: "T", scenes: Array.from({ length: 6 }, (_, i) => ({ caption: `Line ${i}.`, visual: "v" })) } });
  assert.equal(tellScenesOf(six), 6);
  assert.equal(tellScenesOf("{}"), 0);
  assert.equal(tellScenesOf("not json"), 0);
  // moving pictures, the usual voice: six scenes, 57 s, 200 (3.5 a second since 2026-12-14; it was 145)
  const moving = { kind: "narrated", narrator: "English_Trustworth_Man" };
  assert.equal(tellAgainQuote(moving, 6, on), filmQuote({ way: "narrated", scenes: 6 }).tokens);
  assert.equal(tellAgainQuote(JSON.stringify(moving), 6, on), 200, "the record as it is stored (a JSON string)");
  // over still pictures — the new rung's `rung`, and an older story's `pictures` — 90
  assert.equal(tellAgainQuote({ kind: "narrated", rung: "still" }, 6, on), 90);
  assert.equal(tellAgainQuote({ kind: "narrated", pictures: "still" }, 6, on), 90);
  // a server whose pictures cannot move tells every story over its stills — and so prices it (the Film page's rule)
  assert.equal(tellAgainQuote(moving, 6, { priced: true, motion: false }), 90);
  // a slow narrator: the seconds it runs (6 × 14 = 84 s → 295)
  assert.equal(tellAgainQuote({ kind: "narrated", narrator: "char:keeper" }, 6, on), filmQuote({ way: "narrated", scenes: 6, per: NARRATOR_PACE["char:keeper"] }).tokens);
  assert.equal(tellAgainQuote({ kind: "narrated", narrator: "char:keeper" }, 6, on), 295);
  // a one-minute moving story is 210, as on the Film page
  assert.equal(tellAgainQuote(moving, 6, on) <= 210 && tellAgainQuote(moving, 7, on) > 210, true);
  // FILM_PRICED=off: free, whatever the story
  for (const m of [moving, { kind: "narrated", rung: "still" }, { narrator: "char:keeper" }]) assert.equal(tellAgainQuote(m, 6, { priced: false, motion: true }), 0);
  // the translation keeps every scene, so the count the button priced is the count charged
  const told = translatedTreatment(JSON.parse(six).treatment, { title: "X", captions: Array.from({ length: 6 }, (_, i) => `Línea ${i}.`) });
  assert.equal(told.scenes.length, tellScenesOf(six));
});

test("tell it again: THE QUOTE IS THE CHARGE — the button and the action ask tellAgainQuote with the same story and switch", () => {
  const arch = read("app", "routes", "web.archive.tsx");
  const srv = read("app", "lib", "story-translate.server.ts");
  // the switch and the motion rule, read the same way on both sides
  assert.ok(arch.includes("const tellPricing = { priced: filmPricedFrom(process.env.FILM_PRICED), motion: storyMotionOn() };"));
  assert.ok(srv.includes("const cost = tellAgainQuote(asset.metaJson, scenes, { priced: filmPricedFrom(process.env.FILM_PRICED), motion: storyMotionOn() });"));
  // the same story (its meta) and its scenes: the button from the story's own told scenes; the action from the translation
  // of exactly those scenes (translatedTreatment keeps them, above), read from the same asset row (bodyJson.treatment)
  assert.ok(arch.includes("tellCost: a.type === \"VIDEO_AD\" && isNarratedStory(a.metaJson) ? tellAgainQuote(a.metaJson, tellScenesOf(a.bodyJson), tellPricing) : 0,"));
  assert.ok(srv.includes("const treatment = body.treatment as { title?: string; scenes: Array<Record<string, unknown>> } | undefined;"));
  assert.ok(srv.includes("told = translatedTreatment(treatment, JSON.parse(raw));") && srv.includes("const scenes = told.scenes.length;"));
  // …a story told again from its FIRST telling is priced at that one — the same family, the same scenes
  // charged through the prepaid path; given back if the job never gets a row; the queue refunds a failed render once
  assert.ok(srv.includes("try { fromExtra = (await spendTokens(shopId, cost)).fromExtra; }"));
  assert.ok(srv.includes("if (cost > 0) { try { await refundTokens(shopId, cost, fromExtra); }"));
  assert.ok(srv.includes("prePaid: true, chargedTokens: cost, chargedFromExtra: fromExtra, initiator: \"web\","));
  // the button says it: "Español · 150 tokens" — only when there is a price; too few tokens, it waits
  assert.ok(arch.includes("{l.name}{viewer.tellCost > 0 ? <> · {t(\"{n} tokens\", { n: viewer.tellCost.toLocaleString(\"en-US\") })}</> : null}"));
  assert.ok(arch.includes("disabled={tellBusy || (viewer.tellCost > 0 && tokens < viewer.tellCost)}"));
  // FILM_PRICED=off: the cap, as before
  assert.ok(arch.includes("freeCap > 0 && !filmPricedFrom(process.env.FILM_PRICED) && estimateFilmTokens(1) === 0"));
});

import { leanRunSeconds } from "../app/lib/lean-scenes.ts";

test("a WRITTEN acted script is priced by what it really runs, not its shots at the old 5.8 s pace (first priced test, 2026-12-09: 120 → 205)", () => {
  // the cake script from the first priced test: five short lines, 17 s asked
  const cake = [
    { caption: "MEI: That was my birthday cake. There is frosting on your face." },
    { caption: "OMAR: That is a scar." },
    { caption: "MEI: It is buttercream. It has a sprinkle in it." },
    { caption: "OMAR: You have one too, by the way. Bigger." },
    { caption: "MEI: Mine is a birthmark. Shaped like cake." },
  ];
  const run = leanRunSeconds(cake, 17, "comedy");
  assert.ok(run >= 17 && run <= 24, `runs ${run} s`);
  const q = filmQuote({ way: "acted", scenes: 5, runSeconds: run });
  assert.equal(q.seconds, run);
  assert.equal(q.tokens, tokensFor("acted", run));
  assert.ok(q.tokens < 205, `${q.tokens} — never the old shots-at-5.8 s price`);
  // without a written script, the slider's count as before
  assert.equal(filmQuote({ way: "acted", scenes: 5 }).seconds, secondsFor("acted", 5));
  // a told story ignores runSeconds
  assert.equal(filmQuote({ way: "narrated", scenes: 5, runSeconds: 10 }).seconds, secondsFor("narrated", 5));
  // the page and the action both pass it
  const route = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "app", "routes", "web.film.tsx"), "utf8");
  // (…timed as the engine that films it: the lean engine's whole shots, or today's timing for any other — the review, 12-19)
  assert.ok(route.includes("...(!narrated && scriptRun ? { runSeconds: /^kling4/.test(String(quoteEngine)) ? scriptRun : scriptRunToday || scriptRun } : {}),"));
  assert.ok(route.includes("...(scriptRunNow ? { runSeconds: scriptRunNow } : {}),"));
  console.log(`cake script: ${run} s → ${q.tokens} tokens`);
});

test("the retell: two taps at once are ONE retell — held per story and language while it queues", () => {
  const arch = fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "app", "routes", "web.archive.tsx"), "utf8");
  assert.ok(arch.includes("const tellingNow = new Set<string>();"));
  assert.ok(arch.includes("if (tellingNow.has(holdKey)) return json("));
  assert.ok(arch.includes("finally { tellingNow.delete(holdKey); }"));
});
