/* THERE FROM THE START vs ARRIVES (2026-12-13 — live POV "Crook": the scene said she stands at the corridor's far end
 * facing the wall and snaps round at ~5 s; the take had the corridor empty until ~6 s, then her simply there. Every
 * figure with a portrait was treated as ARRIVING: drawn out of the first frame and told it "comes in by moving".
 * And the phone's Lullaby lost her long wet hair, long sleeves and head tilt: with her in the first frame the engine
 * never saw her portrait — only a scene redrawn from it.)
 *
 * Now: the take's own words (or the direction's "there") decide; a thing there from the start is drawn IN the first
 * frame, and its portrait goes to the engine as the SECOND reference beside the scene. The likeness test (Replicate,
 * Lullaby in the phone hallway, portrait as the second reference) kept the hair, the sleeves and the tilt. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TAKE_REF, oneTakePrompt, secondRef, thereFromStart, type Take } from "../app/lib/take.ts";
import { footageDirectionBrief, footageDirectionSchema, type FootageOutline } from "../app/lib/footage-film.ts";

const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const take = (beats: string[], over: Partial<Take> = {}): Take => ({ who: "the woman", still: "A TEST corridor.", opens: "", first: "", finds: "", says: ["", ""], asks: "found", sound: "", seconds: 10, beats: beats as [string, string, string], ...over });

test("the take's own words decide: named in the first beat and doing something where she is → there; arriving → not", () => {
  for (const b of ["The woman stands at the far end of the corridor facing the wall.", "She stands with her back to the phone at the end of the hallway.", "The woman sits in the rocking chair, still."]) assert.equal(thereFromStart(take([b, "x", "y"])), true, b);
  for (const b of ["The woman comes in through the doorway.", "Her head leans out past the door frame.", "She appears at the end of the hall.", "The children blow out the candles.", "She steps out from behind the curtain."]) assert.equal(thereFromStart(take([b, "x", "y"])), false, b);
  // the direction's own answer outranks the words
  assert.equal(thereFromStart(take(["The children blow out the candles.", "x", "y"], { there: true })), true);
  assert.equal(thereFromStart(take(["The woman stands at the end.", "x", "y"], { there: false })), false);
});

test("THERE: she is in the first frame and never comes in; her portrait is the SECOND reference beside the scene", () => {
  const t = take(["The woman stands at the far end of the corridor facing the wall.", "At about 5 seconds she snaps round to face the camera.", "She stands still, staring, to the last frame."]);
  const base = { asIs: "A TEST corridor; at its far end the woman stands facing the wall.", opening: true, seen: true };
  for (const ref of [TAKE_REF.fal, TAKE_REF.replicate]) {
    const p = oneTakePrompt(t, "pov", ref, { ...base, there: true, two: true });
    assert.ok(p.includes(`looks exactly as in ${secondRef(ref)}`) && p.includes("IS IN THE FIRST FRAME already") && p.includes(`${ref} is the place, everyone in it and the light; ${secondRef(ref)} is only who she is — never her light, colours or background: she stays lit exactly as in ${ref}.`));
    assert.ok(!p.includes("NOT in the first frame") && !p.includes("comes in by moving"));
  }
  assert.equal(secondRef("@Image1"), "@Image2");
  assert.equal(secondRef("<<<image_1>>>"), "<<<image_2>>>");
  // ARRIVES: as it was
  assert.ok(oneTakePrompt(t, "pov", TAKE_REF.fal, base).includes("is NOT in the first frame"));
});

test("the opening: a thing there from the start is drawn IN, not parted out — and the portrait rides as the second reference, never with an end frame", () => {
  const srv = src("../app/lib/footage-film.server.ts");
  assert.ok(srv.includes("return !!d && d.cam === \"hand\" && !!d.seen && !!film.thing && thereFromStart(d.take, film.moments[i]?.line);"));
  assert.ok(srv.includes("&& !!givenThing && !present(i);"), "parted only when it arrives");
  assert.ok(srv.includes("...(present(i) ? { there: true, ...(givenThing && !hasLast(i) ? { two: true } : {}) } : {}),"));
  assert.ok(srv.includes("...(givenThing ? { who: givenThing } : {}),"));
  const ts = src("../app/lib/take.server.ts");
  assert.ok(ts.includes("{ referenceImages: o.who ? [o.scene, o.who] : [o.scene] }") && ts.includes("{ reference_images: o.who ? [o.scene, o.who] : [o.scene] }"));
  assert.ok(ts.includes("...(ends ? { last: ends } : opts.who && opts.carried?.two ? { who: imageRef(base, opts.who) } : {})"));
  // fal sends up to four reference pictures (fal-video-body.ts → image_urls)
  assert.ok(src("../app/lib/fal-video-body.ts").includes("const refs = (opts.referenceImages || []).filter(Boolean).slice(0, 4);"));
});

test("the one take's direction asks whether the thing is there from the first frame", () => {
  const o = { v: 1, title: "TEST", camera: "pov", aspect: "9:16", kind: "scare", place: "A TEST corridor.", thing: "a pale woman", filmer: "", noticed: "", moments: [{ when: "", line: "TEST: she stands at the end facing the wall, then snaps round.", seconds: 10 }] } as unknown as FootageOutline;
  assert.ok(footageDirectionBrief(o).includes('"there": true when THE THING is already in the picture in the FIRST frame'));
  const s = footageDirectionSchema("pov").schema as { properties: { moments: { items: { properties: Record<string, unknown> } } } };
  assert.ok("there" in s.properties.moments.items.properties);
});
