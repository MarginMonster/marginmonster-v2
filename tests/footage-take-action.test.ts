/* THE TAKE DOES THE ACTION AS WRITTEN (2026-12-13 — the first live one take, "Behind the Birthday Cake", camcorder,
 * The Neighbour: the format worked, but "at about 4 seconds a woman leans her head from the hallway doorway then snaps
 * back" came out as her walking out at ~1 s and STANDING to the last frame, and "kids blow out candles" left every
 * candle lit).
 *
 * Why, found that day: (1) the held opening's direction filled the engine's 2,500 characters with rules, and the
 * shrinker cut the ACTION to a few words ("The three children lean over the."); (2) a glimpse's direction sent NO beats
 * at all ("everyone carries on exactly as they were"), and the hold rule said the first frame's light stays; (3) her
 * portrait as the only reference: the engine keeps a reference in the picture. The proof take (Replicate, start + end
 * frame, her look in words): candles out by ~1.5 s, she leaned out and was gone at ~5 s, the doorway empty to the end.
 * Kling 3 Omni refuses reference pictures together with an end frame — so a thing that STAYS keeps its portrait and no
 * end frame; one that leaves gets the end frame and its look in words.
 *
 * Held here: the lean one-take direction keeps every beat whole, says the last frame and that what is changed stays
 * changed, and fits; the end frame is drawn only when it is wanted; the take with one goes to the image-to-video
 * endpoints, no reference; the writers ask for it and default to "arrives and stays"; the price carries the picture. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CHANGES_STAY, HOLD_STATE, TAKE_PROMPT_MAX, TAKE_REF, carriedPrompt, oneTakePrompt, type Take } from "../app/lib/take.ts";
import { ONE_TAKE_SHOT, footageDirectionBrief, footageDirectionSchema, footageLastPrompt, type FootageOutline } from "../app/lib/footage-film.ts";
import { footageTakeTokens, footageCogs, FOOTAGE_COGS, PROFIT_SHARE, TOKEN_VALUE_ANNUAL } from "../app/lib/plan-config.ts";

const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const LONG = "x".repeat(0);
const take = (over: Partial<Take> = {}): Take => ({
  who: "the woman", still: "A TEST family birthday at a kitchen table; OMAR's neighbour leans out of the doorway.", opens: "", first: "", finds: "",
  says: ["", ""], asks: "looking", sound: "children blowing, a little clapping", seconds: 10,
  beats: [
    "The three children lean over the cake, cheeks puffed, and blow hard; the mother in the apron leans in beside them, smiling down at them all.",
    "The candle flames go out and thin grey smoke curls up from every wick; behind them, at the dark hallway doorway, the woman's head and one shoulder lean out past the door frame and hold still.",
    "She pulls back behind the door frame and is gone; the children sit back in their chairs and clap, the mother smiling down at them." + LONG,
  ],
  last: "The children sit back clapping, every candle out with thin smoke rising; the hallway doorway behind them is dark and empty.",
  ...over,
});
const opening = { asIs: "A TEST family at a kitchen table at night: three children in paper hats round a cake with lit candles, the mother leaning over them; a dark hallway doorway behind them, empty.", opening: true, seen: true, noticed: "" };

test("the one-take direction keeps EVERY beat whole, says the last frame and that what changes stays changed — and fits", () => {
  const t = take();
  const p = carriedPrompt(t, "camcorder", TAKE_REF.fal, opening);
  assert.equal(p, oneTakePrompt(t, "camcorder", TAKE_REF.fal, opening), "a held opening is the lean one");
  for (const b of t.beats) assert.ok(p.includes(b), b.slice(0, 40));
  // (a figure that comes and goes has its OWN clock — 2026-12-13, "Behind the Cake" — and the beats ride along the way, whole)
  assert.ok(p.includes("HOW SHE COMES AND GOES, on this clock: 0 to 3.5 seconds, the hallway doorway stays EMPTY — held;") && p.includes("Along the way: The three children"));
  assert.ok(p.includes(`THE LAST FRAME: ${t.last}`));
  assert.ok(p.length <= TAKE_PROMPT_MAX, `${p.length}`);
  // (who it is: the portrait — or, with an end frame, in words, lit like the room)
  assert.ok(p.includes(`looks exactly as in ${TAKE_REF.fal}`));
  const worded = oneTakePrompt(t, "camcorder", TAKE_REF.fal, { ...opening, ends: true, looks: "a neat TEST woman in a grey cardigan" });
  assert.ok(!worded.includes(TAKE_REF.fal) && worded.includes("is a neat TEST woman in a grey cardigan") && worded.includes("lit ONLY by the room's own light, enough of it on them that their face and outline read at a glance"));
  assert.ok(worded.includes("THE LAST FRAME (the end picture given):"));
  // a glimpse leaves, and the place is empty again; anything else that comes in stays
  assert.ok(p.includes("she pulls back behind it and is gone") && p.includes("the hallway doorway is EMPTY to the end"));
  const stays = oneTakePrompt(take({ beats: ["The children blow out the candles.", "The woman steps into the doorway behind them.", "She stands there, still, watching."] }), "camcorder", TAKE_REF.fal, opening);
  assert.ok(stays.includes("stays where she stops, still, to the last frame") && !stays.includes("pull back"));
  // nobody in it: every doorway stays empty
  assert.ok(oneTakePrompt(take(), "phone", TAKE_REF.fal, { ...opening, seen: false }).includes("every doorway, window and dark place stays EMPTY"));
  // the hold rule no longer freezes what the words change
  assert.ok(HOLD_STATE.includes("stays as it is unless the words below change it"));
});

test("too long, the beats give way LAST and at a word — never cut to 'he watches the table f.'", () => {
  const beats: [string, string, string] = ["the family keeps clapping; behind them his head and one shoulder lean out past the hallway door frame", "he watches the table for a moment", "he pulls back out of sight into the dark hallway"];
  const p = carriedPrompt(take({ who: "the man", beats, seconds: 5, last: undefined }), "camcorder", TAKE_REF.replicate, { asIs: "The TEST kids round the cake, candles out, the mother clapping behind them in the warm kitchen light by the fridge.", seen: true });
  for (const b of beats) assert.ok(p.includes(b), b);
  assert.ok(p.length <= TAKE_PROMPT_MAX && p.endsWith("No voice at all. No music."));
  const huge = carriedPrompt(take({ beats: beats.map((b) => `${b} ${"and the TEST room stays warm and still ".repeat(6)}`) as [string, string, string] }), "camcorder", TAKE_REF.replicate, { asIs: "x ".repeat(150), seen: true });
  assert.ok(huge.length <= TAKE_PROMPT_MAX && huge.endsWith("No voice at all. No music."));
  assert.doesNotMatch(huge, /\b\w+ [a-z]\. THEN:/, "never cut mid-word");
});

test("the end frame: drawn FROM the first, the change said first, the framing kept; drawn only when the thing does not stay", async () => {
  const lp = footageLastPrompt({ aspect: "16:9" }, "Every TEST candle is out, smoke rising; the doorway is empty.", false);
  assert.ok(lp.startsWith("Edit this photograph to show a few seconds later. MAKE THIS CHANGE, clearly visible: Every TEST candle is out"));
  assert.ok(lp.includes("Keep the exact framing") && lp.includes("every doorway, window and dark place is EMPTY") && lp.includes("Nothing written anywhere."));
  const { lastFrameWanted } = await import("../app/lib/footage-film.ts");
  const base = { oneShot: true, first: true, last: "TEST", seen: true, glimpse: true };
  assert.equal(lastFrameWanted(base), true, "it leaves: the empty place is the end frame");
  assert.equal(lastFrameWanted({ ...base, seen: false }), true, "nobody comes in: the people's action is pinned");
  assert.equal(lastFrameWanted({ ...base, glimpse: false }), false, "it stays: its portrait, no end frame");
  for (const k of ["oneShot", "first", "last"] as const) assert.equal(lastFrameWanted({ ...base, [k]: k === "last" ? "" : false }), false, k);
  const srv = src("../app/lib/footage-film.server.ts");
  assert.ok(srv.includes('lastPic = await drawPicture({ prompt: footageLastPrompt(film, d.take.last || "", false), image_input: [imageRef(base, fromPic)], aspect_ratio: aspect, output_format: "jpg" }, true);'));
  assert.ok(srv.includes("await save(i, { ckLast: lastPic });") && srv.includes("ckLast: text(r.ckLast),"));
  assert.ok(srv.includes("...(hasLast(i) ? { ends: true, looks: pictured?.look || film.thing || undefined } : {})"));
  assert.ok(srv.includes('!== "off"'), "FOOTAGE_LAST_FRAME=off turns it off");
});

test("a take with an end frame goes to the O3 image-to-video endpoints with its first and last frame — never a reference picture", () => {
  const ts = src("../app/lib/take.server.ts");
  assert.ok(ts.includes('const FAL_OMNI_ENDS = "fal-ai/kling-video/o3/pro/image-to-video";') && ts.includes('const FAL_OMNI_ENDS_STD = "fal-ai/kling-video/o3/standard/image-to-video";'));
  assert.ok(ts.includes("...(o.last ? { endImage: o.last } : { referenceImages: o.who ? [o.scene, o.who] : [o.scene] })"));
  assert.ok(ts.includes("...(o.last ? { end_image: o.last } : { reference_images: o.who ? [o.scene, o.who] : [o.scene] })"));
  assert.ok(ts.includes('o.last ? FAL_OMNI_ENDS : FAL_OMNI') && ts.includes('o.last ? FAL_OMNI_ENDS_STD : FAL_OMNI_STD'));
  assert.ok(ts.includes('const ends = glimpseShort ? imageRef(base, firstFrame) : resume.ckLast && resume.ckLast !== "-" ? imageRef(base, resume.ckLast) : undefined;'));
});

test("the writers: a figure that comes in STAYS unless the idea says it goes; the one take's direction asks for its last frame", () => {
  assert.ok(ONE_TAKE_SHOT.includes("A figure that comes in STAYS where it stops") && ONE_TAKE_SHOT.includes("ONLY when THE IDEA says it goes"));
  assert.ok(ONE_TAKE_SHOT.includes("The line ends by saying what the LAST frame shows."));
  const o = { v: 1, title: "TEST Cake", camera: "camcorder", aspect: "16:9", kind: "scare", place: "A TEST kitchen.", thing: "a neat woman", filmer: "", noticed: "", moments: [{ when: "", line: "TEST: OMAR's kids blow out the candles.", seconds: 10 }] } as unknown as FootageOutline;
  assert.ok(footageDirectionBrief(o).includes('"last": THE LAST FRAME of the shot as a still'));
  assert.ok(!footageDirectionBrief({ ...o, moments: [...o.moments, ...o.moments] }).includes('"last": THE LAST FRAME'), "a film of moments is not asked");
  const s = footageDirectionSchema("camcorder").schema as { properties: { moments: { items: { properties: Record<string, unknown> } } } };
  assert.ok("last" in s.properties.moments.items.properties);
});

test("the price carries the end frame's picture on a held take — never the house camera's", () => {
  assert.equal(FOOTAGE_COGS.lastFrame, 0.15);
  assert.deepEqual([8, 10, 12].map((s) => footageTakeTokens(s, 1, true)), [85, 100, 115]);
  for (const s of [8, 10, 12]) assert.ok(footageTakeTokens(s, 1, true) * TOKEN_VALUE_ANNUAL * (1 - PROFIT_SHARE) >= footageCogs(s, 1, true) - 1e-9);
  assert.equal(footageTakeTokens(60, 4), 525);
  const ui = src("../app/routes/web.found-footage.tsx");
  assert.ok(ui.includes("const tokNow = footageTakeTokens(lenSecs, lenParts, !house);"));
  assert.ok(ui.includes('footageTakeTokens(seconds, parts, job.payload.takeCamera !== "house")'));
});
