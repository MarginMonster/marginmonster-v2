import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { JUMP_PEAK, ROOM_LEVEL, TAKE_ROOM_LUFS, jumpLevel } from "../app/lib/take.ts";

/* A JUMPSCARE IS ALLOWED ITS HIT (2026-12-13, phone + Lullaby + Jumpscare, "The Hallway Light (5)": whole-clip peak -13.0 dB,
 * the rush window the same). The room leveller measured the clip with the sting in it, turned the whole take DOWN and held the
 * peaks at -6 dB. Measured locally on a room at -39.5 LUFS with the sting mixed at 7 s (raw hit -1.3 dB): the old levelling
 * left the room at -49.7 LUFS and the hit at -10.8 dB; jumpLevel leaves the room at -30.1 LUFS and the hit at -2.5 dB. */
const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("jumpLevel: the room measured before the hit, peaks held at about -3 dB, everything else the room's", () => {
  assert.ok(Math.abs(20 * Math.log10(JUMP_PEAK) + 3) < 0.05);
  const j = jumpLevel(7);
  assert.equal(j.measureTo, 6.8);
  assert.equal(j.peak, JUMP_PEAK);
  assert.equal(j.maxBoost, ROOM_LEVEL.maxBoost);
  assert.equal(j.quietUnder, ROOM_LEVEL.quietUnder);
  assert.equal(jumpLevel(0.5).measureTo, 1);
  assert.equal(TAKE_ROOM_LUFS, -30);
});

test("levelFilm measures only up to measureTo; every jump path levels with jumpLevel", () => {
  assert.ok(src("../app/lib/film-loudness.server.ts").includes('const probe = await runFfmpeg([...(o.measureTo && o.measureTo > 0 ? ["-t", String(o.measureTo)] : []), "-i", filmPath,'));
  assert.ok(src("../app/lib/take.server.ts").includes("await levelFilm(outPath, TAKE_ROOM_LUFS, roomTo != null ? jumpLevel(roomTo) : ROOM_LEVEL)"));
  const house = src("../app/lib/house-take.server.ts");
  assert.ok(house.includes("await levelFilm(outPath, TAKE_ROOM_LUFS, stingAt != null ? jumpLevel(Math.min(stingAt, jumpClock(houseTakeSeconds(o, HOUSE_TAKE_SECONDS), { camera: \"house\" }).at)) : ROOM_LEVEL)"));
  assert.ok(house.includes("...(stingAt != null ? { sting: stingAt } : {})"));
  const film = src("../app/lib/footage-film.server.ts");
  assert.ok(film.includes("jumpLevel(joinedSting - 1)"));
  assert.ok(film.includes("j.starts[lastAt] + jumpClock("));
});
