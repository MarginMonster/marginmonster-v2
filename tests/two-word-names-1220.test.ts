// ONE PERSON, ONE NAME (2026-12-20 — the hairenergy beta tester's own avatar "Shahrukh Khan"): his label "SHAHRUKH KHAN:" was
// read as "KHAN", cast names were compared by their first word, so the man who spoke was taken for someone newly seen and
// drawn a second time into the room (the "reflection" at the fridge-film window).
import test from "node:test";
import assert from "node:assert/strict";
import { speaksAs, storyThreat, twoOnScreen } from "../app/lib/acted-staging.ts";

test("a two-word speaker is the two-word cast member — by his whole label or his last name; one-word names as before", () => {
  assert.equal(speaksAs(["SHAHRUKH KHAN"], "Shahrukh Khan"), true);
  assert.equal(speaksAs(["KHAN"], "Shahrukh Khan"), true);
  assert.equal(speaksAs(["MEI"], "MEI"), true);
  assert.equal(speaksAs(["MEI"], "Shahrukh Khan"), false);
  assert.equal(speaksAs(["DANIEL"], "MEI"), false);
  assert.equal(speaksAs(["THE KEEPER"], "The Keeper"), true);
  assert.equal(speaksAs(["OLD MAN"], "the old man"), true, "all filler: falls back to the first-word key");
  assert.equal(speaksAs(["MARIA LOPEZ"], "Maria"), false, "a longer label is not a shorter name");
});

test("the speaking avatar is never the film's threat or a figure newly seen", () => {
  const cast = ["Shahrukh Khan, a man in a grey t-shirt", "Lullaby, a creature"];
  const t = storyThreat({ cast, speakers: ["KHAN"], last: "Lullaby screams from the fridge" });
  assert.ok(!t || !/Khan/i.test(t.name), JSON.stringify(t));
  assert.deepEqual(twoOnScreen(["KHAN", null], ["Shahrukh Khan", "MEI"]), ["KHAN", "MEI"]);
});
