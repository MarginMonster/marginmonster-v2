// 2026-12-20 — the review of the Room Nine rerun: the board drew Daniel in blue jeans, the later takes in dark trousers;
// Mei's cream blouse turned into a ribbed knit sweater. One whole outfit, decided at the casting read.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { withLegs, withoutChosenLegs, wearOf, LEGS_CHOSEN } from "../app/lib/lean-scenes.ts";

const DANIEL = "a man in his thirties with short brown hair and a light beard, wearing a tan and black baseball cap, a tan and green plaid flannel shirt over a grey crew-neck t-shirt";

test("a read with nothing for the legs gets one plain choice; one with legs, a dress or a uniform is left alone", () => {
  assert.equal(withLegs(DANIEL, {}), `${DANIEL} and ${LEGS_CHOSEN}`);
  assert.equal(withLegs("a woman in her twenties with long black hair, wearing a cream silky round-neck blouse", {}), "a woman in her twenties with long black hair, wearing a cream silky round-neck blouse and dark trousers");
  for (const kept of [
    "a woman in her twenties, wearing a cream blouse and light-wash blue jeans",
    "a woman in her fifties, wearing a long black dress",
    "a man in his forties, wearing a navy police uniform",
    "a man in his sixties with a grey beard",
  ]) assert.equal(withLegs(kept, {}), kept);
  assert.equal(withLegs(DANIEL, { ACTED_WHOLE_LOOK: "off" }), DANIEL);
});

test("the film's clothes line keeps the cap said first AND the legs", () => {
  const w = wearOf(withLegs(DANIEL, {}));
  assert.match(w, /^wearing a tan and black baseball cap/);
  assert.match(w, /and dark trousers$/);
});

test("the board's person check is not asked about legs a picture may hide", () => {
  assert.equal(withoutChosenLegs(withLegs(DANIEL, {})), DANIEL);
  assert.equal(withoutChosenLegs("a woman wearing a blouse and light-wash blue jeans"), "a woman wearing a blouse and light-wash blue jeans");
  const eng = fs.readFileSync(new URL("../app/lib/film-dialogue.server.ts", import.meta.url), "utf8");
  assert.ok(eng.includes("Is ONE of them ${withoutChosenLegs(look)}?"));
  assert.ok(eng.includes("if (!isCreature(c) && look.length > 12) look = withLegs(look).slice(0, 360);"));
  assert.ok(eng.includes("(process.env.ACTED_WHOLE_LOOK === \"off\" ? \"\" : WEAR_READ)"));
});
