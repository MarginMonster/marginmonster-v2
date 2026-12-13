/* HOLD THE SHOT (2026-12-13). The first real film with carry, "Candles Out" (camcorder, The Neighbour, the birthday
 * idea): moment 1 was one good wide shot; moment 2 whipped off it into a close-up of the doorway; moment 3 whipped to a
 * DIFFERENT cake with its candles lit again, in a different kitchen, with different people — and its corner said
 * DEC 14 at 12:20 AM, a day on, fifteen seconds in.
 *
 * Held here: a carried moment's take keeps the camera where the first frame has it and says what that frame holds
 * (take.ts → carriedPrompt, footage-film.ts → carriedState); the writers and the scene picture hold the framing; and
 * the same hour on every card never rolls the date. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { straightClocks } from "../app/lib/camera-dress.ts";
import { FILMER_MOVES, ONE_RECORDING, camStamp, carriedState, footageClocks, footageScenePrompt } from "../app/lib/footage-film.ts";
import { HOLD_MOVES, HOLD_SHOT, HOLD_STATE, HOLD_STATE_SHORT, TAKE_REF, carriedPrompt, takePrompt, type Take } from "../app/lib/take.ts";

const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("the date never rolls on the same hour: 12:20 AM on every card, moments of 9, 6 and 11 seconds — one date, the clock running on", () => {
  for (let seed = 0; seed < 300; seed++) {
    for (const whens of [["12:20 AM", "12:20 AM", "12:20 AM"], ["NIGHT 1 · 12:20 AM", "NIGHT 1 · 12:20 AM", "NIGHT 1 · 12:20 AM"]]) {
      const c = straightClocks(footageClocks(whens, "2026-12-13", seed), [9, 6, 11]);
      const stamps = c.map(camStamp);
      assert.deepEqual(stamps.map((s) => s.date), ["DEC 13 2026", "DEC 13 2026", "DEC 13 2026"], `seed ${seed}`);
      assert.ok(stamps.every((s) => s.time === "12:20 AM" || s.time === "12:21 AM"), `seed ${seed}: ${stamps.map((s) => s.time)}`);
      assert.deepEqual([c[1].start - c[0].start, c[2].start - c[1].start], [9, 6], `seed ${seed}`);
    }
  }
  // the raw clocks agree too: the same hour is the same night, whatever seconds each was given
  for (let seed = 0; seed < 300; seed++) {
    const raw = footageClocks(["12:20 AM", "12:20 AM", "12:20 AM"], "2026-12-13", seed);
    assert.equal(new Set(raw.map((x) => x.date)).size, 1, `seed ${seed}`);
  }
  // an hour that HAS gone by is still the next night, as ever
  const later = footageClocks(["2:14 AM", "1:10 AM"], "2026-12-13", 3);
  assert.notEqual(later[0].date, later[1].date);
  // and a card a little before the one before is the same recording, run on (never printed earlier)
  const back = straightClocks([{ date: "2026-12-13 SUN", start: 1225 }, { date: "2026-12-13 SUN", start: 1210 }], [9, 6]);
  assert.deepEqual(back[1], { date: "2026-12-13 SUN", start: 1234 });
});

const take: Take & { title: string } = {
  title: "2", who: "the woman",
  still: "In the dark hallway doorway behind the table, a woman's head leans out past the door frame, smiling, while the family claps round the cake.",
  opens: "", first: "The camera is on the kids clapping round the cake.", finds: "swings to the hallway doorway",
  beats: ["the family keeps clapping; behind them, a woman's head leans slowly out past the hallway door frame", "she stays there with a fixed smile; nobody turns round", "she leans back out of sight into the dark hallway"],
  says: ["", ""], asks: "found", sound: "clapping", seconds: 6,
};
const before = { cam: "hand" as const, seen: false, take: { ...take, still: "The family and the kids in party hats round the cake at the kitchen table, the dark hallway doorway behind them.", beats: ["he leans over the cake", "he blows", "the candles go out in a puff of smoke and everyone claps"] as [string, string, string] } };

test("a carried take HOLDS the shot: no 'first two seconds' off the subject, no camera that finds anything — the frame as it stands, the event inside it", () => {
  const st = carriedState(before, "Behind the clapping family, a woman's head leans out of the hallway doorway.");
  assert.equal(st.moves, false, "something else moving never moves the camera");
  assert.match(st.asIs, /party hats round the cake at the kitchen table/);
  assert.match(st.asIs, /As it ended: the candles go out in a puff of smoke/);
  const p = carriedPrompt(take, "camcorder", TAKE_REF.fal, st);
  // (the hold rule may be its short self when the beats need the room — they are never cut first: footage-take-action.test.ts)
  assert.ok(p.includes(HOLD_SHOT) && (p.includes(HOLD_STATE) || p.includes(HOLD_STATE_SHORT)) && !p.includes(HOLD_MOVES));
  assert.match(HOLD_SHOT, /no pan, no whip, no tilt, no push-in, no zoom, no cut-away, no new angle, never a close-up/);
  assert.match(HOLD_STATE, /whatever was blown out stays out/);
  assert.ok(p.includes(`AS IT STANDS: ${st.asIs.slice(0, 120)}`));
  assert.ok(!p.includes("FIRST TWO SECONDS") && !p.includes("swings to the hallway doorway") && !/THEN the camera/.test(p));
  // (a GLIMPSE's beats are sent whole too — 2026-12-13, footage-take-action.test.ts)
  assert.match(p, /WHAT HAPPENS, in this same frame — and it really happens, on screen, in these 6 seconds: the family keeps clapping; behind them, a woman.s head leans slowly out past the hallway door frame\. THEN: she stays there/);
  assert.match(p, /The woman looks exactly as in @Image1 \(who, never the place\)\. At first, until about 2 seconds, she is NOT in the picture/);
  assert.doesNotMatch(p, /mouth stays closed/, "her beats give her a fixed smile: the idea's face is kept");
  assert.ok(p.length <= 2400);
  // the uncarried take is directed as it always was
  assert.match(takePrompt(take, "camcorder"), /FIRST TWO SECONDS: The camera is on the kids clapping/);
});

test("the one filming moves only when the moment's own line says so", () => {
  for (const s of ["I walk up the stairs toward the noise", "We follow her into the garden", "Dad turns the camera to the window", "the one filming backs away down the hall"]) assert.ok(FILMER_MOVES.test(s), s);
  for (const s of ["She walks in from the hallway", "A woman's head leans out of the doorway", "The dog runs past the table"]) assert.ok(!FILMER_MOVES.test(s), s);
  const p = carriedPrompt(take, "phone", TAKE_REF.replicate, carriedState(before, "I walk toward the doorway"));
  assert.ok(p.includes(HOLD_MOVES) && !p.includes(HOLD_SHOT));
  // nothing before it said in words: still held, on the frame as it stands
  assert.equal(carriedState(null, "x").asIs, "The same scene as the first frame, exactly as it stands.");
});

test("the film's carried moments are handed the held direction; the writers and the scene picture hold the framing", () => {
  const srv = src("../app/lib/footage-film.server.ts");
  assert.match(srv, /if \(from\) carriedOn\.set\(i, "on"\);/);
  assert.match(srv, /: \{ \.\.\.carriedState\(direction\[i - 1\], film\.moments\[i\]\?\.line, film\.filmer\), seen: d\.seen && !!film\.thing, noticed: film\.noticed, line: film\.moments\[i\]\?\.line \|\| "" \} \} : \{\}\),/);
  assert.match(src("../app/lib/take.server.ts"), /const direction = \(ref: string\) => \(carried \? carriedPrompt\(lit, camera, ref, keeps && carried\.seen !== false \? \{ \.\.\.carried, keeps \} : carried\) : takePrompt\(lit, camera, ref\)\);/);
  assert.match(ONE_RECORDING, /on the SAME framing/);
  assert.match(ONE_RECORDING, /never a new shot of the new thing/);
  const film = { kind: "scare" as const, camera: "camcorder" as const, aspect: "16:9" as const, place: "A kitchen at night.", thing: "a neat woman" };
  assert.match(footageScenePrompt(film, { still: take.still, seen: true }, 2, { carried: true }), /on the SAME framing \(the same distance and angle — never a closer view, never a new angle\)/);
});
