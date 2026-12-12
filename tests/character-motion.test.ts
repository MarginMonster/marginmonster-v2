/* "HOW THEY MOVE" (the owner, 2026-12-12): one optional short line under a character's description, kept with the
 * character and carried into every film it is cast in — at the end of its look, inside the 220 the look is cut to. */

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LOOK_MAX, MOTION_LEAD, MOTION_MAX, cleanMotion, lookWithMotion, markWithMotion, motionOf } from "../app/lib/character-motion.ts";
import { markOf } from "../app/lib/character-mark.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (...p: string[]) => fs.readFileSync(path.join(root, ...p), "utf8").replace(/\r\n/g, "\n");

test("a motion is one clean line of at most 120, nothing that breaks a cast entry", () => {
  assert.equal(MOTION_MAX, 120);
  assert.equal(cleanMotion("  crawls on walls,\n head   twitching. "), "crawls on walls, head twitching");
  assert.equal(cleanMotion("[always: a hat] | move"), "always: a hat move");
  assert.equal(cleanMotion(", : creeps"), "creeps");
  assert.equal(cleanMotion(42), "");
  const long = cleanMotion("drags one foot ".repeat(20));
  assert.ok(long.length <= MOTION_MAX && !/\s$/.test(long), "cut on a word");
});

test("kept inside the character's existing mark JSON — never as a told story's tag", () => {
  const m = markWithMotion(null, "crawls on walls, head twitching");
  assert.equal(m, JSON.stringify({ moves: "crawls on walls, head twitching" }));
  assert.equal(motionOf(m), "crawls on walls, head twitching");
  assert.equal(markOf(m), null, "markOf reads only has/move — no [always: …] tag from a motion");
  // whatever else the mark has is kept; "" takes the motion out
  const both = markWithMotion(JSON.stringify({ has: "a red scarf" }), "waddles");
  assert.deepEqual(JSON.parse(both!), { has: "a red scarf", moves: "waddles" });
  assert.deepEqual(markOf(both), { has: "a red scarf" });
  assert.equal(markWithMotion(JSON.stringify({ moves: "waddles" }), ""), null);
  assert.equal(motionOf("not json"), "");
  assert.equal(motionOf(null), "");
});

test("it rides at the END of the look, the whole of it inside 220 — the description gives way, never the motion", () => {
  assert.equal(LOOK_MAX, 220);
  assert.equal(lookWithMotion("a pale woman in a grey nightgown", "crawls on walls, head twitching"), `a pale woman in a grey nightgown. ${MOTION_LEAD} crawls on walls, head twitching.`);
  assert.equal(lookWithMotion("a pale woman", ""), "a pale woman", "no motion, the look as it always was");
  const desc = `a towering pale figure with ${"very ".repeat(80)}long arms`;
  const mv = "m".repeat(10) + " drags itself along the ceiling on its fingertips, then drops without a sound, head turning all the way round";
  const look = lookWithMotion(desc, mv);
  assert.ok(look.length <= LOOK_MAX, `${look.length}`);
  assert.ok(look.endsWith(`${MOTION_LEAD} ${cleanMotion(mv)}.`), look);
  assert.ok(look.startsWith("a towering pale figure"), "the description still leads (a name is read from an entry's start)");
  assert.equal(lookWithMotion("", "waddles"), `${MOTION_LEAD} waddles.`);
});

test("wired: the dialog sends it, Register screens and keeps it, the character carries it, the film rosters put it in the look", () => {
  const forge = read("app", "components", "CharacterForge.tsx");
  assert.match(forge, /<input id="cf-move" className="wb-in cf-move" maxLength=\{MOTION_MAX\}/);
  assert.match(forge, /if \(motion\.trim\(\)\) fd\.set\("avatarMotion", motion\.trim\(\)\.slice\(0, MOTION_MAX\)\);/);
  const api = read("app", "routes", "api.character.tsx");
  assert.match(api, /const motion = cleanMotion\(form\.get\("avatarMotion"\)\);/);
  assert.ok(api.indexOf("screenCreatePrompt(motion)") > 0 && api.indexOf("screenCreatePrompt(motion)") < api.indexOf("pv.claimPreview(shop.id, fileName)"), "screened before anything is claimed or charged");
  assert.match(api, /\.\.\.\(motion \? \{ mark: markWithMotion\(null, motion\) \} : \{\}\),/);
  const cav = read("app", "lib", "custom-avatars.server.ts");
  assert.match(cav, /\.\.\.\(motionOf\(r\.mark\) \? \{ motion: motionOf\(r\.mark\) \} : \{\}\),/);
  for (const f of ["web.film.tsx", "web.channels.tsx"]) assert.match(read("app", "routes", f), /look: lookWithMotion\(c\.desc, c\.motion, 220\)/, f);
});
