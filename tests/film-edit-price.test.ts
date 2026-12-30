/* The film editor's takes are sold: the seconds filmed again at the film's own rate (film-edit-price.ts, 2026-12-29). */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { TAKE_MIN_TOKENS, TAKE_UNKNOWN_SECONDS, filmEditTokens, regenShotTokens, takeRate, takeSeconds, takeTokens } from "../app/lib/film-edit-price.ts";
import { engineRate } from "../app/lib/film-engine-costs.ts";
import { cutFixMode, cutFixOpen, fixCharge, fixTokens } from "../app/lib/cut-edit.ts";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = (p: string) => fs.readFileSync(path.join(root, p), "utf8").replace(/\r\n/g, "\n");
const calls = [
  { scene: 0, part: 0, seconds: 10, people: [{ name: "OMAR", id: "omar" }] },
  { scene: 0, part: 1, seconds: 10, people: [{ name: "OMAR", id: "omar" }, { name: "MEI", id: "mei" }] },
  { scene: 1, part: 0, seconds: 8, people: [{ name: "MEI", id: "mei" }] },
];

test("a second filmed again costs what a second of that film cost", () => {
  assert.equal(takeRate({ lean: { engine: "kling4" } }), engineRate("kling4"));
  assert.equal(takeRate({ lean: { engine: "wan30720" } }), engineRate("wan30720"));
  assert.ok(engineRate("wan30720") < engineRate("kling4"), "a cheaper engine's film is cheaper to fix");
  assert.equal(takeRate({}), engineRate("kling4"), "a film that does not say: Kling 4's");
  assert.equal(takeTokens(10, 20), 200);
  assert.equal(takeTokens(10, 0.4), TAKE_MIN_TOKENS, "never under the floor");
  assert.equal(takeTokens(10, 0), 0);
  assert.equal(takeTokens(4.5, 7), 32, "rounded up to a whole token");
});

test("the seconds are the very calls the worker films again", () => {
  assert.equal(takeSeconds(calls, { scene: 0 }), 20, "a new take: the whole scene");
  assert.equal(takeSeconds(calls, { scene: 0, fromCall: 1 }), 10, "a redo from a part: that part to the end");
  assert.equal(takeSeconds(calls, { name: "Mei" }), 28, "a swap: every scene they are in, whole");
  assert.equal(takeSeconds(calls, { name: "Mei", scene: 1 }), 8);
  assert.equal(takeSeconds(calls, { name: "Nobody" }), 0);
  assert.equal(takeSeconds([{ scene: 0, part: 0 }], { scene: 0 }), TAKE_UNKNOWN_SECONDS, "a call with no length on record is a ten-second take");
});

test("what an ask costs — and an operator's engine test is not a sale", () => {
  const meta = { lean: { engine: "kling4", calls } };
  assert.equal(filmEditTokens(meta, { recast: { name: "", newId: "", scene: 0 } }), 200);
  assert.equal(filmEditTokens(meta, { recast: { name: "", newId: "", scene: 0, fromCall: 1 } }), 100);
  assert.equal(filmEditTokens(meta, { recast: { name: "MEI", newId: "omar" } }), 280);
  assert.equal(filmEditTokens(meta, { abHost: "fal", shotIndex: 0 }), 0);
  assert.equal(filmEditTokens({ engine: "kling3" }, { shotIndex: 2 }), regenShotTokens({ engine: "kling3" }));
  assert.equal(regenShotTokens({ engine: "kling3" }), 48);
  assert.ok(regenShotTokens({ engine: "veo" }) > regenShotTokens({ engine: "kling3" }), "the dearer engine's shot is dearer");
});

test("the 30% rule holds on a take: the price leaves at least 30% over the engine's cost", async () => {
  const { FILM_ENGINE_COSTS } = await import("../app/lib/film-engine-costs.ts");
  const { TOKEN_VALUE_ANNUAL } = await import("../app/lib/plan-config.ts");
  for (const k of ["kling4", "wan30", "wan30720"] as const) {
    const sold = takeTokens(takeRate({ lean: { engine: k } }), 20) * TOKEN_VALUE_ANNUAL, cost = FILM_ENGINE_COSTS[k].film * 20;
    assert.ok((sold - cost) / sold >= 0.3 - 1e-9, k);
  }
});

test("the editor charges through the price, shows it first, and gives it back", () => {
  const page = src("app/routes/web.filmedit.$id.tsx");
  assert.ok(page.includes('const enqueueJob: typeof jq.enqueueJob = (s, type, p, ...rest) => (type === "REGEN_SHOT" ? paidFilmEdit(s, p, (q) => jq.enqueueJob(s, type, q, ...rest)) : jq.enqueueJob(s, type, p, ...rest));'), "every REGEN_SHOT of the page is queued through its price");
  assert.ok(page.includes('catch (e) { if (e instanceof Error && e.name === "InsufficientTokensError") return json({ ok: false, error: e.message }); throw e; }'), "not enough tokens is said on the page");
  assert.ok(page.includes("↻ New take · {takeTokens(d.takeRate, s.seconds)} tokens</button>"));
  assert.ok(page.includes("✨ Regenerate shot · {d.regenTokens} tokens</button>"));
  assert.ok(page.includes("if (fx.state === \"idle\" && fx.data && fx.data.ok === false) job.stop();"), "a refused ask is not shown as being filmed");
  const paid = src("app/lib/film-edit-price.server.ts");
  assert.ok(paid.indexOf("const paid = await spendTokens(shopId, cost);") < paid.indexOf("const r = await run({ ...payload, prePaid: true, chargedTokens: cost, chargedFromExtra: paid.fromExtra });"), "taken before it is queued");
  assert.ok(paid.includes("if (!kept) { try { await refundTokens(shopId, cost, paid.fromExtra); }"), "given back when it cannot be queued");
  assert.ok(src("app/lib/job-queue.server.ts").includes("  REGEN_SHOT: 10,\n};"), "the queue gives a failed take's tokens back");
});

test("a failed film is made again for what it cost, not for a clip's price", () => {
  const arch = src("app/routes/web.archive.tsx");
  assert.ok(arch.includes('const OWN_PRICED = new Set(["film", "take", "soap", "meme", "stick", "textstory", "lyricvideo"]);'));
  assert.ok(arch.includes("const cost = retryOwnPriced(job.type, payload as Record<string, unknown>) ? storedCost : Math.min(storedCost, curCost);"));
});

test("Describe an edit: free at the owner's door, its price for a member the day it opens", () => {
  assert.equal(cutFixMode({}), "admin");
  assert.equal(cutFixMode({ CUT_FIX: " On " }), "on");
  assert.equal(cutFixOpen(true, {}), true);
  assert.equal(cutFixOpen(false, {}), false);
  assert.equal(cutFixOpen(false, { CUT_FIX: "on" }), true);
  assert.equal(fixCharge(true, 0, 6), 0);
  assert.equal(fixCharge(false, 0, 6), fixTokens(0, 6));
  assert.equal(fixTokens(0, 6), 60);
  const page = src("app/routes/web.cut.$id.tsx");
  assert.ok(page.includes("cost = fixCharge(admin, x, y);"));
  assert.ok(page.includes("return { shop, a, videoUrl, hasShots, canFix: cutFixOpen(admin), admin };"));
  assert.ok(page.includes('const waiting = await db.job.findMany({ where: { ...theirs, status: "PENDING", payload: { contains: \'"prePaid":true\' } }, select: { id: true, payload: true } });'), "a paid edit cancelled before it began is given back");
});
