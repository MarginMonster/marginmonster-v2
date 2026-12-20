// 2026-12-20 — the Room Nine rerun: the close on the chain turned the cream front door into honey-oak wood.
import { test } from "node:test";
import assert from "node:assert/strict";
import { roomThingNotes } from "../app/lib/lean-scenes.ts";

test("the first close on part of the room is told it is the room picture's own; a later one, a wide and a face are not", () => {
  const out = roomThingNotes([
    "Close on @Element1's hand yanking the chain on the front door. The chain holds.",
    "Medium: @Element2 pounds the front door with her fists.",
    "Close on the front door. It shudders.",
    "Close on @Element1's face, terrified.",
    "Close on @Element1's knuckles resting against the thin wall. Nobody speaks.",
  ], {});
  assert.equal(out[0], "Close on @Element1's hand yanking the chain on the front door. The front door looks exactly as it does in @Image1. The chain holds.");
  assert.equal(out[1], "Medium: @Element2 pounds the front door with her fists.");
  assert.equal(out[2], "Close on the front door. It shudders.");
  assert.equal(out[3], "Close on @Element1's face, terrified.");
  assert.equal(out[4], "Close on @Element1's knuckles resting against the thin wall. The wall looks exactly as it does in @Image1. Nobody speaks.");
  assert.deepEqual(roomThingNotes(["Close on the front door."], { LEAN_ROOM_THING: "off" }), ["Close on the front door."]);
  // (the thing must be what the shot is of — its first sentence — and a bare "the door" after "the front door" is that door)
  const two = roomThingNotes(["Close on @Element2's face. She listens toward the wall.", "Close on @Element1's hand on the front door.", "Close on @Element1's face as he falls back against the door."], {});
  assert.equal(two[0], "Close on @Element2's face. She listens toward the wall.");
  assert.equal(two[1], "Close on @Element1's hand on the front door. The front door looks exactly as it does in @Image1.");
  assert.equal(two[2], "Close on @Element1's face as he falls back against the door.");
  // (Chain Still On, 12-20: a face close that turns toward the wall is of the face; the hand flat on the wall gets the note)
  const three = roomThingNotes(["Close on @Element2's face, her brush stopping as she turns her head toward the wall.", "Close on @Element1's hand resting flat on the wall. The crying has stopped."], {});
  assert.equal(three[0], "Close on @Element2's face, her brush stopping as she turns her head toward the wall.");
  assert.equal(three[1], "Close on @Element1's hand resting flat on the wall. The wall looks exactly as it does in @Image1. The crying has stopped.");
  // (Chain Still On, 12-20: the door that opens keeps its look — said again in the shot that opens it, whatever its framing)
  const four = roomThingNotes(["Close on the front door. The chain is latched across it.", "Medium: @Element1 flings the front door open and pulls @Element2 out into the parking lot; they run.", "Medium: @Element2 pounds the front door with her fists."], {});
  assert.equal(four[0], "Close on the front door. The front door looks exactly as it does in @Image1. The chain is latched across it.");
  assert.equal(four[1], "Medium: @Element1 flings the front door open and pulls @Element2 out into the parking lot; they run. The front door looks exactly as it does in @Image1.");
  assert.equal(four[2], "Medium: @Element2 pounds the front door with her fists.");
});
