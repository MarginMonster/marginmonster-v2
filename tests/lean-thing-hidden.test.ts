/* A CREATURE SEEN ONLY AS A SHADOW STAYS HIDDEN, AND EYES NEVER GLOW (2026-12-20, "Curtain Pulled Shut").
 * "Behind the blue cloth, a dark shape slowly sits up. The shadow of a head rises." was told "really there in this place, in its
 * light, with this room behind" Grey — and Kling sat him in plain sight in front of the curtain, glowing eyes and all, two shots
 * before his hand comes round it. A creature written as a shape or shadow behind a see-through covering now stays hidden behind
 * it; a horror take with a creature in it says "Eyes never glow." LEAN_THING_HIDDEN=off / LEAN_NO_GLOW=off: as before. */
import test from "node:test";
import assert from "node:assert/strict";
import { hiddenBehindCover, leanCalls, guidePrompt } from "../app/lib/lean-scenes.ts";

const WARD = "Hospital ward: two beds, a blue curtain around the far bed, one chair, a bright ceiling light, a wall clock";
const people = [
  { name: "Daniel", id: "daniel", look: "trucker cap, beard, plaid flannel shirt" },
  { name: "VALENTINA", id: "valentina", look: "dark green velvet blazer" },
  { name: "Grey", id: "grey", look: "a zombie", creature: true },
];
const scenes = [
  { visual: "Medium: VALENTINA stands from the chair and steps toward the curtain. DANIEL watches from the bed.", where: WARD, caption: "Daniel: Don't.", tone: "low" },
  { visual: "Close on the curtain. Behind the blue cloth, a dark shape slowly sits up. The shadow of a head rises.", where: WARD, secs: 3 },
  { visual: "Close on a grey hand with dull nails slowly sliding around the edge of the blue curtain.", where: WARD, secs: 3 },
  { visual: "Medium: GREY pulls the curtain aside and stands by his bed, ashen grey skin, milky eyes, facing the room.", where: WARD, secs: 3 },
];
const env = (k: string, v: string | undefined, fn: () => string): string => {
  const keep = process.env[k];
  if (v === undefined) delete process.env[k]; else process.env[k] = v;
  try { return fn(); } finally { if (keep === undefined) delete process.env[k]; else process.env[k] = keep; }
};
const sent = (genre = "horror", ss = scenes): string => leanCalls({ scenes: ss, people, genre, targetSeconds: 13 } as Parameters<typeof leanCalls>[0]).map((c) => guidePrompt(c, genre)).join("\n");
const lineOf = (t: string, re: RegExp): string => t.split("\n").find((l) => re.test(l)) || "";

process.env.LEAN_SAID_ONCE = "off"; // (12-23: these pin the per-shot notes; a take of four shots or more says them once)
test("the reader: a shape or shadow behind a see-through covering is hidden; a hand round it, a reveal, a person in front are seen", () => {
  assert.equal(hiddenBehindCover("Close on the curtain. Behind the blue cloth, a dark shape slowly sits up. The shadow of a head rises."), "the blue cloth");
  assert.equal(hiddenBehindCover("A tall silhouette stands behind the shower curtain, unmoving."), "the shower curtain");
  assert.equal(hiddenBehindCover("Wide: her shadow falls across the frosted glass of the bathroom door, perfectly still."), "the frosted glass");
  assert.equal(hiddenBehindCover("Close on a grey hand with dull nails slowly sliding around the edge of the blue curtain."), "");
  assert.equal(hiddenBehindCover("Medium: GREY pulls the curtain aside and stands by his bed."), "");
  assert.equal(hiddenBehindCover("MOURNING MARY stands behind DANIEL, inches from his neck."), "");
  assert.equal(hiddenBehindCover("Close on the curtain: more flies swarm along the bottom. The cloth bulges slightly from inside."), "");
  assert.equal(hiddenBehindCover("Through the side window: LULLABY stands on the porch in her brown dress."), "");
  assert.equal(hiddenBehindCover("A dark shape steps out from behind the curtain."), "");
  assert.equal(hiddenBehindCover("DANIEL peeks through the blinds at a dark figure in the yard."), "");
  assert.equal(hiddenBehindCover("Behind the curtain, a tall shape rises, then GREY pulls the curtain aside."), "");
  assert.equal(hiddenBehindCover("MEI turns. \"Is someone behind the curtain?\" The ward is silent."), "");
});

test("the shadow behind the curtain stays hidden — never told it stands in its light with the room behind it", () => {
  const shadow = lineOf(sent(), /shadow of a head rises/);
  assert.ok(shadow, "the shadow shot is sent");
  assert.match(shadow, /stays hidden behind the blue cloth: only a dark shadow of @Element\d shows through it — never the face, never in the open\./);
  assert.doesNotMatch(shadow, /in its light, with this room behind/);
});

test("the reveal, when the creature pulls the curtain aside, is still told it is really there in the room", () => {
  const reveal = lineOf(sent(), /pulls the curtain aside/);
  assert.ok(reveal, "the reveal shot is sent");
  assert.match(reveal, /is really there in this place/);
  assert.doesNotMatch(reveal, /stays hidden behind/);
});

test("LEAN_THING_HIDDEN=off: the shadow shot is told as before", () => {
  const shadow = lineOf(env("LEAN_THING_HIDDEN", "off", () => sent()), /shadow of a head rises/);
  assert.doesNotMatch(shadow, /stays hidden behind/);
  assert.match(shadow, /is really there in this place/);
});

test("eyes never glow: said in a horror take with a creature, never without one, never outside horror, off with LEAN_NO_GLOW=off", () => {
  assert.match(sent(), /Eyes never glow\./);
  const peopleOnly = [scenes[0], { visual: "Close on DANIEL's face, eyes wide.", where: WARD, secs: 3 }];
  assert.doesNotMatch(sent("horror", peopleOnly), /Eyes never glow\./);
  assert.doesNotMatch(sent("drama"), /Eyes never glow\./);
  assert.doesNotMatch(env("LEAN_NO_GLOW", "off", () => sent()), /Eyes never glow\./);
});
