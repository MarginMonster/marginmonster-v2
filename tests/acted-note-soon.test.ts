/* A FOUND NOTE IS READ AT ONCE (ACTED_NOTE_SOON) — the eleventh film, "The Woman Who Wouldn't Blink" (made through the app on build
 * 23410751, 2026-12-04; tests/fixtures/eleventh-script.json is its script as the writer gave it, word for word).
 *
 * The note is found in shot 8 and shown close in shot 9. Then "Maybe she only wandered off, confused…" (shot 10) and "There's nothing
 * in that corner…" (shot 11) are said over it, and only shot 12 tells what it says — "The note said we only stopped looking, so why
 * does the light not want to stay on" — in a line nobody could follow. Round 11's NOTE held only a note NEVER read; a note read three
 * lines late passed. Now the line that says what it says is the find's own or one of the first NOTE_SOON spoken shots after the note
 * is shown; else the first line of somebody who has it is asked to read it out. =off: as before, byte for byte. Pure. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { NOTE_SOON, noteFaults, noteSoonOn } from "../app/lib/acted-grammar.ts";

type Scene = { visual: string; caption?: string; where?: string; beat?: string; thing?: string; reads?: string; secs?: number; solo?: string; button?: string };
const here = path.dirname(fileURLToPath(import.meta.url));
const ELEVENTH = JSON.parse(fs.readFileSync(path.join(here, "fixtures", "eleventh-script.json"), "utf8")) as Scene[];
const PAIR = ["VALENTINA", "JAMAL"];
const withLine = (i: number, caption: string): Scene[] => ELEVENTH.map((s, k) => (k === i ? { ...s, caption } : s));

test("the switch: ACTED_NOTE_SOON on unless off; the reading may wait two spoken shots", () => {
  assert.equal(noteSoonOn({}), true);
  assert.equal(noteSoonOn({ ACTED_NOTE_SOON: "off" }), false);
  assert.equal(NOTE_SOON, 2);
});

test("the eleventh film's script: the note is read too late — shot 10 (the first line of the one who holds it) is asked to read it out", () => {
  assert.equal(ELEVENTH.length, 13);
  const f = noteFaults(ELEVENTH, { people: PAIR, plain: false, env: {} });
  assert.equal(f.length, 1);
  assert.equal(f[0].rule, "NOTE");
  assert.deepEqual(f[0].shots, [9, 11], "shot 10 reads it; shot 12 no longer has to");
  assert.equal(f[0].why, "the note found in shot 9 is read too late — only shot 12's line says what it says, 2 spoken shots after it is shown");
  assert.ok(f[0].ask!.startsWith("· THE NOTE IS READ TOO LATE — "));
  assert.ok(f[0].ask!.includes("REWRITE shot 10's line (VALENTINA's) — the same speaker, about as long — so that it SAYS WHAT THE NOTE SAYS, read out in a few plain words of the note's own (\"It says …\"): one whole thought a viewer follows with nothing else told."));
  assert.ok(f[0].ask!.includes("Shot 12's line then no longer reads it out — REWRITE it too, the same speaker, about as long, as what that moment is."));
  assert.ok(f[0].ask!.endsWith("Their VISUALS stay as they are, and so does every insert."));
});

test("=off: a note any later line reads counts as read, as before", () => {
  assert.deepEqual(noteFaults(ELEVENTH, { people: PAIR, plain: false, env: { ACTED_NOTE_SOON: "off" } }), []);
});

test("a film that is not horror (`plain`): a note read LATE is read — a mystery's letter at the twist, a love letter at the climax (THE OVERFIT AUDIT, 2026-12-06 — §3.3, the owner: 'millions of films … all realms')", () => {
  assert.deepEqual(noteFaults(ELEVENTH, { people: PAIR, plain: true, env: {} }), [], "read at any point is read");
  // a note NEVER read is still asked in every genre (ACTED_NOTE_READ stays on)
  const never = withLine(11, "VALENTINA: So why does the light not want to stay on.");
  assert.equal(noteFaults(never, { people: PAIR, plain: true, env: {} }).length, 1);
});

test("read in time: the first or the second spoken shot after it is shown — or the insert reads — is no fault", () => {
  // the first line after the close-up reads it
  assert.deepEqual(noteFaults(withLine(9, "VALENTINA: It says she never left this room, Jamal."), { people: PAIR, plain: false, env: {} }), []);
  // the second (the ninth film's shape: "Read it with me." / "It says stop checking the corner.")
  assert.deepEqual(noteFaults(withLine(10, "JAMAL: It says stop checking the corner."), { people: PAIR, plain: false, env: {} }), []);
  // the insert itself reads what the film can show
  assert.deepEqual(noteFaults(ELEVENTH.map((s, k) => (k === 8 ? { ...s, reads: "2:30" } : s)), { people: PAIR, plain: false, env: {} }), []);
});

test("never over a call: where the first line after the note calls the one who is away, the late reading is left as it is", () => {
  // (the tenth film's shape: alone with the note she calls him in — that line has its own work)
  const called = withLine(9, "VALENTINA: Jamal, come here, I need you in here right now.");
  assert.deepEqual(noteFaults(called, { people: PAIR, plain: false, env: {} }), []);
});

test("a note never read at all is still round 11's fault, its words unchanged", () => {
  const never = withLine(11, "VALENTINA: So why does the light not want to stay on.");
  const f = noteFaults(never, { people: PAIR, plain: false, env: {} });
  assert.equal(f.length, 1);
  assert.match(f[0].why, /^the note found in shot 9 is never read — no line says what it says/);
  assert.deepEqual(f[0].shots, [9]);
  assert.deepEqual(noteFaults(never, { people: PAIR, plain: false, env: { ACTED_NOTE_SOON: "off" } }), f);
});
