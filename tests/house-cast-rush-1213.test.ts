import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { castSignature, signatureFeatures } from "../app/lib/figure-pose.ts";
import { HOUSE_SCARES, houseScarePrompt, irKeeps, wrongOf } from "../app/lib/house-cam.ts";
import { castRollQuestion } from "../app/lib/footage-cast.ts";
import { jumpClock, rushOnset, sceneScoresOf } from "../app/lib/scare-dial.ts";

/* "THE BACK DOOR" (2026-12-13, house camera + Grey + Jumpscare): Grey rolled as an ordinary long-haired man in a plaid shirt,
 * the finished-clip check said "none of the zombie makeup" and still recorded same:true; the kitchen camera's back-to-camera
 * beat was lost; the sting peaked ~1.5 s before the visible rush; the rush ended on a blown-white head. TEST — stock cast. */
const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const GREY = "He is a dead man walking who still looks like a real person: ashen grey human skin, clouded milky eyes, and his lips always drawn into a small, perfectly round open mouth, a dark O no bigger than a coin. Keep the torn dirt-stained checked shirt, the worn trousers and the one boot. No wounds, no blood, no bone showing.";
const NEIGHBOUR = "She looks like a real human woman, wrong ONLY in the faint waxy sheen of her skin and her fixed, unmoving smile: an ordinary human body, face and hands. Keep the short dark set hair, the grey cardigan, the polka-dot blouse, the long dark skirt and the flat shoes. Nothing more monstrous is added.";

test("a signature not said as 'wrong ONLY in' takes the first sentence's own look — Grey is his skin, eyes and mouth, not his shirt", () => {
  const g = castSignature(GREY);
  assert.ok(g.includes("ashen grey human skin, clouded milky eyes") && g.includes("a dark O no bigger than a coin") && g.includes("the torn dirt-stained checked shirt"));
  assert.ok(signatureFeatures(g).length >= 4);
  assert.ok(castSignature(NEIGHBOUR).includes("the faint waxy sheen of her skin and her fixed, unmoving smile"));
  assert.equal(wrongOf(g), "ashen grey human skin, clouded milky eyes, and his lips always drawn into a small, perfectly round open mouth, a dark O no bigger than a coin");
});

test("the house take says who they are; a jump says it up close, its card's end never cut, and an open mouth is never closed", () => {
  const g = castSignature(GREY);
  for (const s of HOUSE_SCARES) {
    const calm = houseScarePrompt(s, "<<<image_1>>>", { ir: true, seconds: 15, keeps: g });
    assert.ok(calm.includes(irKeeps(g)) && calm.endsWith("No music."), s.key);
    assert.ok(houseScarePrompt(s, "<<<image_1>>>", { ir: false, seconds: 15, keeps: g }).includes(`WHO THEY ARE, IN THIS LIGHT TOO: ${g}`), s.key);
    for (const seconds of [10, 15]) {
      const j = houseScarePrompt(s, "<<<image_1>>>", { ir: true, seconds, fear: { level: "terrifying", jump: true }, keeps: g });
      assert.ok(j.length <= 2400 && j.endsWith("No music."), `${s.key} ${seconds}: ${j.length}`);
      assert.ok(j.includes("up close still ashen grey human skin"), s.key);
      assert.ok(!/never opens his mouth|mouth closed/.test(j), s.key);
      assert.ok(!/very slowly,/.test(j), s.key);
    }
  }
  assert.ok(src("../app/lib/house-take.server.ts").includes("const houseKeeps = o.castFig ? castSignature(AVATAR_BY_ID[o.castFig.id]?.continuity) : \"\";"));
});

test("the jump holds the pose until the rush, and a face that fills the frame stays readable", () => {
  const l = jumpClock(10, { camera: "house", look: "her solid black eyes" }).line;
  assert.ok(l.includes("0 to 8 seconds exactly as written — every action in it done plainly, small ones too — where they stand and the way they face held;"));
  assert.ok(l.includes("held, the same room still behind them, the face readable, never blown white; up close still her solid black eyes, mouth closed"));
  assert.ok(!jumpClock(10, { camera: "house", look: "a jaw always hanging open" }).line.includes("mouth closed"));
});

test("the finished-clip look: clothes alone never pass, and half the signature missing is NOT them", () => {
  assert.ok(castRollQuestion("x").includes("The same clothes alone never make them the same"));
  assert.ok(src("../app/lib/take.server.ts").includes("const unlike = feats.length > 0 && seen.missing.length >= Math.ceil(feats.length / 2);"));
});

test("the sting goes where the clip's own rush starts — read on 'The Back Door' itself: 19.27 s, where the clock's sting had peaked ~17", () => {
  const scores = sceneScoresOf(src("./fixtures/rush-backdoor.txt"), 16.13);
  assert.equal(scores.length, 60);
  assert.equal(rushOnset(scores), 19.27);
  assert.equal(rushOnset(scores.map(([t]) => [t, 0.005] as [number, number])), null);
  const t = src("../app/lib/take.server.ts"), h = src("../app/lib/house-take.server.ts");
  assert.ok(t.includes("sting: await rushAt(path.join(dir, soundName), opts.look.sting)"));
  assert.ok(h.includes("const stingAt = o.fear?.jump ? await rushAt(soundPath, jumpClock("));
  assert.ok(src("../app/lib/footage-film.server.ts").includes("jumpLevel(joinedSting - 1)"));
});

// 2026-12-13, house "The Back Door (2)": the rush was a TELEPORT (table at 18.75 s, blur, a face on a plain wall at 19.25 s);
// the open mouth read as a flat black sticker under IR; the clip check counted skin colour as missing in black-and-white.
test("the rush is a crossing SEEN in the same frame, 2 s from the end; an open mouth has depth; IR never judges colour", async () => {
  const { jumpClock } = await import("../app/lib/scare-dial.ts");
  const { houseScarePrompt, HOUSE_SCARES } = await import("../app/lib/house-cam.ts");
  const { castRollQuestion } = await import("../app/lib/footage-cast.ts");
  const j = jumpClock(20, { camera: "house" });
  assert.deepEqual([j.at, j.hit], [18, 18.8]);
  assert.ok(j.line.includes("the crossing SEEN in this same frame — three or four quick strides, motion-blurred, larger with each, the same room behind them"));
  assert.ok(j.line.includes("never a cut, never just appearing at the lens"));
  const g = castSignature(GREY);
  for (const s of HOUSE_SCARES) {
    const calm = houseScarePrompt(s, "<<<image_1>>>", { ir: true, seconds: 10, keeps: g });
    assert.ok(calm.includes("The open mouth has depth — lips and shadow inside, the same shape in every frame, never a flat black disc."), s.key);
    for (const seconds of [10, 15]) {
      const p = houseScarePrompt(s, "<<<image_1>>>", { ir: true, seconds, fear: { level: "terrifying", jump: true }, keeps: g });
      assert.ok(p.length <= 2400 && p.endsWith("No music."), `${s.key} ${seconds}: ${p.length}`);
      assert.ok(p.includes("the mouth one part of the whole face") || p.includes("up close still all of who they are, as said above"), s.key);
    }
  }
  assert.ok(castRollQuestion("ashen grey skin", { lit: true, ir: true }).startsWith("The video frame is BLACK-AND-WHITE INFRARED: no skin, eye or clothes COLOUR can be judged in it — never list a colour as missing"));
  assert.ok(!castRollQuestion("ashen grey skin", { lit: true }).includes("INFRARED"));
});
