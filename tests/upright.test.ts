/**
 * THE PLACE'S PICTURE STANDS UP (2026-11-30). "Three Knocks Past Midnight" (Horror, acted): the first shot's words had
 * a man crouch at a closet door; the place's picture was drawn from those words and every shot cut from it had him
 * crouched again. A low pose of the moment is the clip's to act; the place's picture shows them standing.
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { UPRIGHT_NOTE, uprightNote } from "../app/lib/acted-staging.ts";

const eng = readFileSync(new URL("../app/lib/film-dialogue.server.ts", import.meta.url), "utf8").split("\r\n").join("\n");

test("a crouch in the first shot's words is not drawn into the place's picture", () => {
  assert.equal(uprightNote("TUNDE crouches at the closet door, ear to the wood.", ["VALENTINA reaches for the handle.", "The door swings open."]), UPRIGHT_NOTE);
  assert.equal(uprightNote("She kneels to tie the boy's shoe.", []), UPRIGHT_NOTE);
  assert.ok(UPRIGHT_NOTE.includes("stand upright at their full height"));
});

test("no low pose, nothing said; sitting at a table is not a pose of the moment", () => {
  assert.equal(uprightNote("They stand in the hallway, listening.", ["He knocks back."]), "");
  assert.equal(uprightNote("They sit across the kitchen table.", ["She pours tea."]), "");
  assert.equal(uprightNote(null, ["x"]), "");
});

test("a place where they are low all through is left as written", () => {
  assert.equal(uprightNote("They crouch under the bed.", ["Still crouching, she holds her breath.", "He ducks lower as boots pass."]), "");
});

test("the engine says it beside the place's picture only — never to a creature cast", () => {
  assert.ok(eng.includes("if (action && uprightNow) action = `${action} ${uprightNow}`;"));
  assert.ok(eng.includes("uprightNow = castHasCreature ? \"\" : uprightNote(masterWords, treatment.scenes.filter((_, j) => j !== i && j !== masterAt && locKeyAt(j) === locKeyAt(i)).map((s) => s.visual));"));
});
