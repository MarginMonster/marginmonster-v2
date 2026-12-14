/* ROUND 13 · 1b — A HORROR SCRIPT'S STOCK ACTOR IS NOT WRITTEN AS THE JOKER (ACTED_CAST_PLAIN). The tenth film's writer was handed
 * JAMAL's roster line, "a magnetic Black man in his early thirties with a big joyful laugh" (avatars-data.json — an ad persona's),
 * and made him the joker: 8 of his 33 lines in the writer lab's nurse scripts were tagged to smile, against 3 of VALENTINA's 54
 * (scratchpad tenth-film/diag/grin.md). Only the words the writer of an ACTED horror film is handed — never the portrait, never
 * another genre or a told story. =off: every look as the roster has it. Pure: the roster is read off its own file. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { castPlain, castPlainOn } from "../app/lib/acted-grammar.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ROSTER = (JSON.parse(fs.readFileSync(path.join(root, "app", "lib", "avatars-data.json"), "utf8")) as string[][]).map((r) => r[3]);
const WRITER = fs.readFileSync(path.join(root, "app", "lib", "film-engine.server.ts"), "utf8").replace(/\r\n/g, "\n");
const JAMAL = "a magnetic Black man in his early thirties with a big joyful laugh";
const SMILE = /\b(?:smil\w*|grin\w*|laugh\w*|smirk\w*|beam\w*)\b/i;

test("the switch: ACTED_CAST_PLAIN on unless off", () => {
  assert.equal(castPlainOn({}), true);
  assert.equal(castPlainOn({ ACTED_CAST_PLAIN: "off" }), false);
});

test("JAMAL's look, told to a horror film's writer, without the laugh — every other part of it kept", () => {
  assert.ok(ROSTER.includes(JAMAL), "the roster's own line");
  assert.equal(castPlain(JAMAL, { horror: true, stock: ROSTER, env: {} }), "a magnetic Black man in his early thirties");
  assert.equal(castPlain("an athletic man in his late twenties with short hair and a confident grin", { horror: true, stock: ROSTER, env: {} }), "an athletic man in his late twenties with short hair");
  assert.equal(castPlain("an energetic young woman in her early twenties with a bright smile and wavy dark hair", { horror: true, stock: ROSTER, env: {} }), "an energetic young woman in her early twenties with wavy dark hair");
  // (the repair — both reviews: a look detail tied to the smile is KEPT — laugh lines are an age mark, a freckled smile keeps its freckles)
  assert.equal(castPlain("a warm Latino man in his mid fifties with laugh lines and silvering temples", { horror: true, stock: ROSTER, env: {} }), "a warm Latino man in his mid fifties with fine lines at the eyes and silvering temples");
  assert.equal(castPlain("a cheerful white woman in her early twenties with a sunny freckled smile", { horror: true, stock: ROSTER, env: {} }), "a cheerful white woman in her early twenties with freckles");
  assert.equal(castPlain("a witty East Asian woman in her late twenties with an arched brow and knowing smile", { horror: true, stock: ROSTER, env: {} }), "a witty East Asian woman in her late twenties with an arched brow");
  // a look with more after the roster's line (an outfit said by the maker) keeps it
  assert.equal(castPlain(`${JAMAL}, in navy scrubs`, { horror: true, stock: ROSTER, env: {} }), "a magnetic Black man in his early thirties, in navy scrubs");
  // every stock look on the roster, told to a horror writer, smiles no more — and keeps its age words
  for (const d of ROSTER) {
    const out = castPlain(d, { horror: true, stock: ROSTER, env: {} });
    assert.ok(!SMILE.test(out), `${d} → ${out}`);
    const age = /\b(?:early|mid|late)\s+\w+/.exec(d)?.[0];
    if (age) assert.ok(out.includes(age), `${d} → ${out}`);
  }
});

test("left exactly as it came: not horror, the switch off, a look that is not the roster's, a look with no smile", () => {
  assert.equal(castPlain(JAMAL, { horror: false, stock: ROSTER, env: {} }), JAMAL);
  assert.equal(castPlain(JAMAL, { horror: true, stock: ROSTER, env: { ACTED_CAST_PLAIN: "off" } }), JAMAL);
  assert.equal(castPlain("a retired clown with a painted grin that never washes off", { horror: true, stock: ROSTER, env: {} }), "a retired clown with a painted grin that never washes off", "a member's own character keeps its words");
  const val = "a glamorous Latina woman in her late twenties with voluminous dark waves";
  assert.equal(castPlain(val, { horror: true, stock: ROSTER, env: {} }), val);
  assert.equal(castPlain(undefined, { horror: true, stock: ROSTER }), "");
});

test("the writer: only the acted film's cast line is told it — 'THE CAST IS ALREADY CHOSEN' — never the portrait", () => {
  assert.ok(WRITER.includes("const castPlainFor = (desc: string): string => (acted ? castPlain(desc, { horror: tmpl.key === \"horror\", stock: AVATARS.map((a) => a.desc) }) : narrated ? lookWithoutWear(desc) || desc : desc);"));
  assert.ok(WRITER.includes("THE CAST IS ALREADY CHOSEN — write the story for exactly these characters: ${castChosen.map((c) => `${c.name}${c.desc ? ` — ${castPlainFor(c.desc)}` : \"\"}`).join(\"; \")}."));
  assert.equal(WRITER.split("castPlainFor(").length - 1, 2, "used twice — the writer's cast line, and the told cast repair (a missing entry falls back to the picked look, 12-14)");
});
