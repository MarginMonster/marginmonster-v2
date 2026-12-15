import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { TOLD_WARDROBE } from "../app/lib/natural-lines.ts";
import { STORY_SHOTS, shotListBrief } from "../app/lib/story-shots.ts";
import { takeToldMatch, toldMatchAsk, toldMatchOn } from "../app/lib/told-truth.ts";
import { driftPrompt } from "../app/lib/story-motion.ts";

/* 2026-12-14 — the coordinator's live told story "Bed Fourteen" (TEST — stock cast + the owner's test avatar Daniel). */
const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("(1) a role the idea gives is dressed for — the portrait's everyday clothes are not the story's", () => {
  assert.ok(TOLD_WARDROBE.includes("a night porter, a nurse, a guard, a chef, a police officer, a soldier"));
  assert.ok(TOLD_WARDROBE.includes("never the everyday clothes their description gives them; their face, hair, beard and any cap or hat stay their own."));
  assert.ok(src("../app/lib/film-engine.server.ts").includes("That fixed look fixes their FACE, HAIR and BUILD — not their clothes"));
});

test("(2)+(5) the caption comes first; a near figure stands in the room, never a floating head", () => {
  assert.ok(!STORY_SHOTS.depth.write.includes("perhaps only a shoulder, or half a face"));
  assert.ok(STORY_SHOTS.depth.write.includes("seen from the chest up and standing IN the room"));
  assert.ok(STORY_SHOTS.depth.write.includes("with ONE person, they are the far one and the near edge is a thing of the place"));
  assert.ok(STORY_SHOTS.depth.camera.includes("never a head or a bust cut out and floating at the edge of the picture."));
  assert.ok(shotListBrief(["wide", "depth"]).includes("THE CAPTION COMES FIRST"));
});

test("(2) every VISUAL is checked against its CAPTION once, and a rewrite is taken only when it is safe", () => {
  const scenes = [
    { visual: "WIDE: the long ward corridor at night, Daniel small under one flickering tube.", caption: "Every porter on nights learns the rule." },
    { visual: "NEAR AND FAR: Daniel close at the frame's edge, flashlight raised, staring at bed fourteen far off.", caption: "The sheet on bed fourteen is warm, and the pillow still holds somebody's head." },
  ];
  const q = toldMatchAsk(scenes);
  assert.ok(q.includes("2. VISUAL: NEAR AND FAR: Daniel close") && q.includes("CAPTION: The sheet on bed fourteen is warm"));
  assert.ok(q.includes('exactly 2 entries'));
  const good = "A DETAIL: Daniel's hand rests on the warm white sheet of bed fourteen, beside a pillow still pressed with the hollow of a head.";
  assert.deepEqual(takeToldMatch(scenes, [{ fits: true, visual: "" }, { fits: false, visual: good }], ["Daniel"]), [scenes[0].visual, good]);
  // (a rewrite that drops a person the caption and the old VISUAL both name is not taken)
  const s2 = [{ visual: "CLOSE: Daniel stares at the bed.", caption: "Daniel finds the bed warm." }];
  assert.deepEqual(takeToldMatch(s2, [{ fits: false, visual: "A DETAIL: a hand on a warm sheet of the hospital bed, the pillow dented." }], ["Daniel"]), [s2[0].visual]);
  // (nor one that loses its way of seeing, nor a scrap, nor a fit)
  assert.deepEqual(takeToldMatch(s2, [{ fits: false, visual: "Daniel stands by the warm hospital bed in the dim ward, looking at it." }], ["Daniel"]), [s2[0].visual]);
  assert.deepEqual(takeToldMatch(s2, [{ fits: false, visual: "CLOSE: Daniel." }], ["Daniel"]), [s2[0].visual]);
  assert.deepEqual(takeToldMatch(s2, "nonsense", ["Daniel"]), [s2[0].visual]);
  assert.equal(toldMatchOn({}), true);
  assert.equal(toldMatchOn({ STORY_MATCH: "off" }), false);
  const fe = src("../app/lib/film-engine.server.ts");
  assert.ok(fe.includes("if (narrated && storyFormat && (toldMatchOn(process.env) || nameSaid) && list.length) {"));
  assert.ok(fe.indexOf("toldMatchAsk(list, nameSaid") > fe.indexOf("toldFitAsk(written"), "checked after the captions are settled");
});

test("(3) the drift look sees the middle of the clip and the scene's words, and fails actions nobody asked for", () => {
  const q = driftPrompt({ middle: true, words: "A DETAIL: Daniel's hand on the warm sheet." });
  assert.ok(q.startsWith("The FIRST image is a still picture from a film. The SECOND image is a frame from the MIDDLE of the same shot, and the THIRD its LAST frame"));
  assert.ok(q.includes(`The scene, as its writer described it: "A DETAIL: Daniel's hand on the warm sheet."`));
  for (const p of [driftPrompt(), q]) {
    assert.ok(p.includes("somebody doing something the scene does not describe"));
    assert.ok(p.includes("a light, a torch or a phone turned onto the person's own face"));
    assert.ok(p.includes("the person turning their back to us, or away from what they were looking at"));
  }
  const srv = src("../app/lib/story-motion.server.ts");
  assert.ok(srv.includes(`driftPrompt({ middle, early, words })`) && srv.includes("...(middle ? [`${base}/renders/${midName}`] : [])"));
  assert.ok(srv.includes("lookAtClip(o.base, seed, file, o.visuals[i])"));
});
