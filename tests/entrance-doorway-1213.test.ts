import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { entranceIn, entranceOf, figureClock } from "../app/lib/figure-entrance.ts";
import { placeQuestion, readPlaceLook } from "../app/lib/footage-cast.ts";

/* SHE CAME UP AMONG THE FAMILY (2026-12-13, camcorder birthday "Behind the Cake (2)", The Neighbour): the dark hallway
 * doorway sat in the centre of the frame, black and empty the whole clip, and she faded up at the RIGHT edge beside the
 * mother and the children for ~5 s. The words had been read as "the counter" (the first place named — the family
 * "stand around the counter"), the still's check never found a counter-doorway and kept the redraw anyway, and the take
 * never said WHERE in the frame the doorway was. Held here: the place said with the figure's own movement wins; the
 * still is read for where the way in is, and that is said in the clock; she leans out in its opening only; a third draw
 * for the way in alone; and a little warm light on its edge. */
const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const WORDS = "The TEST family stand around the counter singing, the dark hallway doorway open behind them; for a second a woman leans her head out past the door frame into the light, then pulls back into the dark.";

test("where she comes from is the place said with HER movement — the hallway door frame, never the counter", () => {
  assert.equal(entranceOf(WORDS), "the hallway door frame");
  assert.equal(entranceOf("They sit at the table; she peeks out of the wardrobe."), "the wardrobe");
  assert.equal(entranceOf("She comes out from behind the curtain."), "the curtain");
  assert.equal(entranceOf("nothing here"), null);
});

test("the still is asked where in the frame the way in is, and the clock says it — she is in its opening ONLY", () => {
  assert.match(placeQuestion("the hallway doorway"), /A counter, a table or furniture is not it\. And where in the frame is it: "left", "centre" or "right"\?/);
  assert.deepEqual(readPlaceLook('{"marked": false, "entrance": true, "where": "center", "why": "ok"}'), { marked: false, entrance: true, why: "ok", where: "centre" });
  assert.equal(readPlaceLook('{"marked": false, "entrance": true, "where": "none"}')?.where, undefined);
  const c = figureClock({ seconds: 10, glimpse: true, at: 4, hold: 1.5, entrance: "the hallway door frame", side: "centre", pron: "she", her: "her", obj: "her" });
  assert.match(c.line, /0 to 3\.5 seconds, the hallway doorway in the centre of the frame stays EMPTY — held;/);
  assert.match(c.line, /in its opening only — never among the people, never more of her;/);
  assert.match(c.line, /she pulls back behind it and is gone;/);
});

test("the way in carries a little warm light on its edge — 'into the light' can't happen at a black rectangle", () => {
  assert.match(entranceIn("the hallway door frame"), /a little of the room's warm light falling on that edge, dim and EMPTY beyond/);
});

test("still no way in after the redraw: a third and last draw for it alone, kept only if it has it; where it is goes to the take", () => {
  const t = src("../app/lib/take.server.ts");
  assert.ok(t.includes("if (look.entrance && check.entrance === false) {"));
  assert.ok(t.includes("const third = `THE WAY IN, FIRST: ${entranceIn(look.entrance)} ${input.prompt}`;"));
  assert.ok(t.includes("if (pl3?.entrance && !pl3.marked) { check.second = drawn; drawn = d3; check.kept = \"third\";"));
  assert.ok(t.includes("const entranceAt = opts.carried?.entranceAt || [...castCheck].reverse().find((c) => c.entranceAt)?.entranceAt;"));
  const f = src("../app/lib/footage-film.server.ts");
  assert.ok(f.includes("if (c.entranceAt) void save(i, { ckEntranceAt: c.entranceAt });"));
  assert.ok(f.includes("...(text(records[i].ckEntranceAt) ? { entranceAt: text(records[i].ckEntranceAt) } : {}),"));
  assert.ok(src("../app/lib/take.ts").includes("...(c.entranceAt ? { side: c.entranceAt } : {}),"));
});
