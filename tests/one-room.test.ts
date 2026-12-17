import { test } from "node:test";
import assert from "node:assert/strict";
import { oneRoomOneName, roomOf } from "../app/lib/film-length.ts";

test("the writer's names for corners of one room become that room's one name (rounds 8 and 9 of the Christmas basement)", () => {
  assert.equal(roomOf("the basement corner by the shelves"), "basement");
  assert.equal(roomOf("the basement among the boxes"), "basement");
  assert.equal(roomOf("the basement, rows of shelves and boxes in the dark"), "basement");
  assert.equal(roomOf("the basement corner where the shadows pool"), "basement");
  assert.equal(roomOf("the basement stairs"), "basement stairs");
  assert.equal(roomOf("the living room by the Christmas tree"), "living room");
  const wheres = ["the living room by the Christmas tree", "the basement stairs", "the basement among the boxes", "the basement stairs", "the basement corner by the shelves", "the basement among the boxes"];
  const r = oneRoomOneName(wheres.map((where) => ({ where })), {});
  assert.deepEqual(r.scenes.map((s) => s.where), ["the living room by the Christmas tree", "the basement stairs", "the basement among the boxes", "the basement stairs", "the basement among the boxes", "the basement among the boxes"]);
  assert.equal(r.merged.length, 1);
  assert.deepEqual(oneRoomOneName(wheres.map((where) => ({ where })), { FILM_ONE_ROOM: "off" }).scenes.map((s) => s.where), wheres);
  // different rooms stay apart
  assert.deepEqual(oneRoomOneName([{ where: "the kitchen" }, { where: "the hallway" }], {}).merged, []);
});
