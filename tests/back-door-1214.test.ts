import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cutsBeforeRush, faceFillsFrame, jumpClock, RUSH_CUT_LEAD } from "../app/lib/scare-dial.ts";
import { HOUSE_EVERY_ACTION, HOUSE_SCARES, houseScarePrompt, irKeeps } from "../app/lib/house-cam.ts";
import { castSignature } from "../app/lib/figure-pose.ts";

const src = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const GREY = castSignature("He is a dead man walking who still looks like a real person: ashen grey human skin, clouded milky eyes, and his lips always drawn into a small, perfectly round open mouth, a dark O no bigger than a coin. Keep the torn dirt-stained checked shirt, the worn trousers and the one boot. No wounds.");
const BACK_DOOR = { ...HOUSE_SCARES[0], key: "", scene: "the back door of a kitchen", beats: ["The back door is black and shut.", "At about 2 seconds the back door opens and Grey steps in, pushes it shut behind him, and wipes his feet on the mat.", "He shuffles past the table and stops with his back to the camera at the table.", "At 18 seconds he whips round and lunges at the lens, his ashen grey face and small round dark-O mouth filling the frame."] };

// 2026-12-14, house "Back Door, 1:12 AM": the kitchen camera rolled twice (both ok, a 13.6-minute wait)
test("a jumpscare's own rush is never a cut that rolls the take again; why a roll went again is on the record", () => {
  const at = jumpClock(20, { camera: "house" }).at;
  assert.deepEqual(cutsBeforeRush([4.2, at - RUSH_CUT_LEAD - 0.1, at - 1, at + 0.5], 20, { jump: true, camera: "house" }), [4.2, at - RUSH_CUT_LEAD - 0.1]);
  assert.deepEqual(cutsBeforeRush([4.2, at + 0.5], 20, { jump: false, camera: "house" }), [4.2, at + 0.5]);
  const h = src("../app/lib/house-take.server.ts"), t = src("../app/lib/take.server.ts");
  assert.ok(h.includes("cuts = rushFree(await cutsIn(path.join(dir, rawName)));") && h.includes("const nextCuts = rushFree(await cutsIn(path.join(dir, next)));"));
  assert.ok(h.includes("if (l) l.again = cuts.length ? `it cut at"));
  assert.ok(t.includes("cuts = rushFree(await listened(() => cutsIn(path.join(dir, rawName))));"));
});

// …the last 2 s were lips and teeth — "his … mouth filling the frame" taken literally
test("the WHOLE FACE fills the frame — forehead to chin, both eyes — never one part of it", () => {
  assert.equal(faceFillsFrame("he lunges at the lens, his ashen grey face and small round dark-O mouth filling the frame."), "he lunges at the lens, his whole face filling the frame — forehead to chin, both eyes in view — his ashen grey face and small round dark-O mouth plain on it.");
  assert.equal(faceFillsFrame("Her eyes fill the screen."), "Her whole face fills the frame — forehead to chin, both eyes in view — her eyes plain on it.");
  assert.equal(faceFillsFrame("his face fills the frame"), "his face fills the frame");
  assert.equal(faceFillsFrame(faceFillsFrame("Her eyes fill the screen.")), faceFillsFrame("Her eyes fill the screen."));
  assert.ok(jumpClock(10, { camera: "house" }).line.includes("their WHOLE FACE FILLS THE FRAME, forehead to chin, both eyes, never closer, held, readable, never blown white"));
  const p = houseScarePrompt(BACK_DOOR, "<<<image_1>>>", { ir: true, seconds: 20, fear: { level: "terrifying", jump: true }, keeps: GREY });
  assert.ok(!/mouth filling the frame/.test(p) && p.includes("his whole face filling the frame"));
  assert.ok(src("../app/lib/take.ts").includes("const [t, c] = faceFirst(t0, c0);"));
});

// …no door shut, no feet wiped; and Grey an "ordinary person" on both IR cameras
test("a member's card keeps its actions under a jump, and in infrared the cast is said as SHAPES kept up the whole time", () => {
  const p = houseScarePrompt(BACK_DOOR, "<<<image_1>>>", { ir: true, seconds: 20, fear: { level: "terrifying", jump: true }, keeps: GREY });
  assert.ok(p.length <= 2400 && p.endsWith("No music."));
  assert.ok(p.includes("pushes it shut behind him, and wipes his feet on the mat"));
  assert.ok(p.includes("Before it: 0 to 17.3 seconds exactly as written, every action done plainly,") && !p.includes(HOUSE_EVERY_ACTION));
  assert.ok(p.includes(irKeeps(GREY)) && p.includes("up close still all of who they are, as said above"));
  assert.equal(irKeeps(GREY), "SEEN IN INFRARED, THEY KEEP THIS UP THE WHOLE TIME THEY MOVE — never relaxing into an ordinary person: his lips always drawn into a small, perfectly round open mouth, a dark O no bigger than a coin; the torn dirt-stained checked shirt; the worn trousers; the one boot. Also: ashen grey human skin, clouded milky eyes.");
  // (in daylight, as it was)
  const day = houseScarePrompt(BACK_DOOR, "<<<image_1>>>", { ir: false, seconds: 20, keeps: GREY });
  assert.ok(day.includes(`WHO THEY ARE, IN THIS LIGHT TOO: ${GREY}`) && day.includes(HOUSE_EVERY_ACTION));
});

// 2026-12-14, phone "End of the Hallway": sting at 9.25 (the face arriving) where the run began at 8.0; the room measured to
// 9.05 s with the run's own loud sound in it — the whole take went down 10 dB, the hit -11.4; all four features "lacking" on a
// still that had them, her face read as "a white mask"; the face held half a second
test("the sting goes where the run starts, the room is measured before it, and a face made unreal is never 'lacking'", async () => {
  const { stingPlace, RUSH_RUN_S, JUMP_HAND_LEAD_S } = await import("../app/lib/scare-dial.ts");
  const { signatureQuestion, cropSignedQuestion, FEATURE_NOT_REALISM } = await import("../app/lib/footage-cast.ts");
  assert.equal(stingPlace(9.25, 8), 8.25);
  assert.equal(stingPlace(17.0, 18), 17);
  assert.equal(stingPlace(null, 8), 8);
  assert.equal(stingPlace(12, 8), 11);
  assert.ok(RUSH_RUN_S === 1 && JUMP_HAND_LEAD_S === 2.5);
  assert.deepEqual([jumpClock(10, { camera: "phone" }).at, jumpClock(10, { camera: "house" }).at, jumpClock(10, { camera: "pov" }).at], [7.5, 8, 7.5]);
  const t = src("../app/lib/take.server.ts");
  assert.ok(t.includes("const placed = Math.min(Math.max(stingPlace(at, clockAt), from), Math.max(from, total - 0.3));"));
  assert.ok(t.includes("const roomTo = stingAt != null ? Math.min(stingAt, typeof opts.look?.sting === \"number\" ? opts.look.sting : stingAt) : null;"));
  assert.ok(src("../app/lib/house-take.server.ts").includes("jumpLevel(Math.min(stingAt, jumpClock(houseTakeSeconds(o, HOUSE_TAKE_SECONDS), { camera: \"house\" }).at))"));
  assert.ok(signatureQuestion("ALWAYS, EVERY FRAME, whatever they do: her solid black eyes; her too-wide smile — never straightened.").includes(FEATURE_NOT_REALISM));
  assert.ok(cropSignedQuestion("ALWAYS, EVERY FRAME, whatever they do: her solid black eyes — never straightened.").includes(FEATURE_NOT_REALISM));
  assert.ok(FEATURE_NOT_REALISM.includes("mask-like") && FEATURE_NOT_REALISM.includes("never whether it looks real"));
});
