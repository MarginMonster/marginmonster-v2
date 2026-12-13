/* THE OPERATOR'S RECORD OF A FILM'S SHOTS (?shots=<film>) — round 14, the eleventh film ("The Woman Who Wouldn't Blink", 2026-12-05).
 *
 * Four faults of that film were traced from clip prompts REBUILT by hand, because what each shot had really been told — its still,
 * its take's exact words, what the engine's reads decided — could not be read without the server's log. A finished film already
 * keeps all of it on the piece (film-dialogue.server.ts writes `shots` into the piece's record: url, caption, seed, prompt, dur,
 * chained, and from round 14 `look`). The Archive's loader now answers ?shots=<film> with exactly that, to the operator only, for
 * this shop's own film only, and nothing else of the page. Source-text pins (the loader needs the database). */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const arch = fs.readFileSync(path.join(root, "app", "routes", "web.archive.tsx"), "utf8").replace(/\r\n/g, "\n");
const eng = fs.readFileSync(path.join(root, "app", "lib", "film-dialogue.server.ts"), "utf8").replace(/\r\n/g, "\n");

test("?shots=<film>: the operator only, this shop's own piece only, before anything else of the page is read", () => {
  const at = arch.indexOf('const shotsOf = new URL(request.url).searchParams.get("shots");');
  assert.ok(at > 0);
  const block = arch.slice(at, arch.indexOf("// FOR THE OPERATOR ONLY: ?timing=<a piece>"));
  assert.ok(block.length > 0 && block.length < 1400, "one small block, placed before the timing record");
  assert.ok(block.includes("if (shotsOf && operator) {"), "nobody but the operator");
  assert.ok(arch.includes("const operator = isAdminEmail(account.email);") && arch.indexOf("const operator = isAdminEmail(account.email);") < at);
  assert.ok(block.includes("where: { id: shotsOf.slice(0, 64), shopId: shop.id }"), "this shop's own film, the id capped");
  assert.ok(block.includes("select: { id: true, title: true, metaJson: true }"), "nothing but the piece's own record is read");
  assert.ok(block.includes("return json({ shotsOf: film?.id || null, title: film?.title || null, shots }) as never;"));
});

test("what it answers: each shot's clip, words, still, exact prompt, length, whether it carried on, and what the reads decided — at most 80", () => {
  assert.ok(arch.includes("if (Array.isArray(m.shots)) shots = m.shots.slice(0, 80).map((s: Record<string, unknown>, k: number) => ({ n: k + 1, url: s?.url ?? null, caption: s?.caption ?? null, seed: s?.seed ?? null, prompt: s?.prompt ?? null, dur: s?.dur ?? null, chained: s?.chained ?? null, look: s?.look ?? null }));"));
  // a record that cannot be read answers with no shots, never an error page
  assert.ok(arch.includes("} catch { shots = null; }"));
});

test("the engine keeps what it answers with: a finished film's piece records each shot's seed, prompt and length", () => {
  const at = eng.indexOf("shots: clips.map((c, i) => ({");
  assert.ok(at > 0);
  const rec = eng.slice(at, at + 1600);
  assert.ok(rec.includes("url: `/renders/${path.basename(c)}`,"));
  assert.ok(rec.includes("seed: shotSeeds[i] || undefined,") && rec.includes("prompt: shotPrompts[i] || undefined,") && rec.includes("dur: shotDurs[i] || undefined,"));
});

test("the timing record beside it is untouched", () => {
  assert.ok(arch.includes("return json({ timingOf: piece?.id || null, title: piece?.title || null, timing, motion, take, dress, castCheck, steps, rollLog, widened, figure, voice, moments, threat, sightings, script }) as never;"));
});
